/**
 * HealSpace — Session Service
 *
 * All business logic for session persistence:
 *   - Input validation
 *   - Session object construction
 *   - Milestone detection
 *   - Adaptive profile updates
 *   - Trend-based progress score calculation
 *
 * Controllers remain thin — they call into this service and handle HTTP I/O only.
 */

// ── Validation ─────────────────────────────────────────────────────────────

/**
 * Validate an incoming session payload.
 * Throws a structured error (with .status) on failure so the error handler
 * sends the right HTTP status code.
 *
 * @param {object} payload - req.body from the POST /sessions route
 */
export function validateSessionPayload(payload) {
  const errors = [];

  if (!payload.scenario || typeof payload.scenario !== 'string' || !payload.scenario.trim()) {
    errors.push('scenario is required');
  }

  if (payload.avgStress === undefined || payload.avgStress === null) {
    errors.push('avgStress is required');
  } else if (typeof payload.avgStress !== 'number' || payload.avgStress < 0 || payload.avgStress > 100) {
    errors.push('avgStress must be a number between 0 and 100');
  }

  if (payload.intensity === undefined || payload.intensity === null) {
    errors.push('intensity is required');
  } else if (typeof payload.intensity !== 'number' || payload.intensity < 0 || payload.intensity > 100) {
    errors.push('intensity must be a number between 0 and 100');
  }

  if (errors.length > 0) {
    const err = new Error(errors.join('; '));
    err.status = 422;
    throw err;
  }
}

// ── Session Builder ─────────────────────────────────────────────────────────

/**
 * Construct a new session object from the raw payload.
 *
 * @param {object} user    - The existing user document
 * @param {object} payload - Validated req.body
 * @returns {object}       - The new session record
 */
export function buildSession(user, payload) {
  const id = `sess_${String(user.sessions.length + 1).padStart(3, '0')}`;
  return {
    id,
    date: new Date().toISOString(),
    ...payload,
  };
}

// ── Milestones ──────────────────────────────────────────────────────────────

const MILESTONE_RULES = [
  { id: 'first_session',  check: (_u, _s, total) => total === 1 },
  { id: 'five_sessions',  check: (_u, _s, total) => total === 5 },
  { id: 'ten_sessions',   check: (_u, _s, total) => total === 10 },
  { id: 'safe_zone_used', check: (_u, s)          => s.safeZoneUses > 0 },
  { id: 'zero_safe_zone', check: (_u, s, total)   => s.safeZoneUses === 0 && total > 1 },
  { id: 'low_stress_achieved', check: (_u, s)     => s.finalLevel === 'LOW' },
  { id: 'high_intensity',      check: (_u, s)     => s.intensity >= 70 },
  {
    id: 'scenario_explorer',
    check: (u, s) => {
      const allScenarios = new Set([...u.sessions.map(x => x.scenario), s.scenario]);
      return allScenarios.size >= 2;
    },
  },
  { id: 'medium_achieved', check: (_u, s) => s.finalLevel === 'MEDIUM' },
];

/**
 * Return any milestones newly earned by this session.
 *
 * @param {object} user       - User document (before session is appended)
 * @param {object} newSession - The freshly built session object
 * @param {number} newTotal   - Total sessions after this one
 * @returns {Array<{ id: string, unlockedAt: string }>}
 */
export function checkNewMilestones(user, newSession, newTotal) {
  const existing = new Set(user.milestones.map(m => m.id));
  const today    = new Date().toISOString().split('T')[0];
  return MILESTONE_RULES
    .filter(rule => !existing.has(rule.id) && rule.check(user, newSession, newTotal))
    .map(rule => ({ id: rule.id, unlockedAt: today }));
}

// ── Adaptive Profile ────────────────────────────────────────────────────────

/**
 * Compute updated adaptive profile fields for the user after a new session.
 * Handles deduplication of calming techniques and known triggers.
 *
 * @param {object} user       - User document (before session is appended)
 * @param {object} newSession - The freshly built session object
 * @returns {object}          - Partial adaptiveProfile update (spread-ready)
 */
export function buildAdaptiveProfileUpdate(user, newSession) {
  const technique = newSession.reflectionAnswers?.managementTechnique;
  const trigger   = newSession.reflectionAnswers?.triggerMoment;

  const techniques = user.adaptiveProfile.calmingTechniques ?? [];
  const triggers   = user.adaptiveProfile.knownTriggerDetails ?? [];

  const updatedTechniques =
    technique && technique !== 'none' && !techniques.includes(technique)
      ? [...techniques, technique]
      : techniques;

  const updatedTriggers =
    trigger && trigger !== 'none' && !triggers.includes(trigger)
      ? [...triggers, trigger]
      : triggers;

  return {
    calmingTechniques:   updatedTechniques,
    knownTriggerDetails: updatedTriggers,
  };
}

// ── Progress Score ──────────────────────────────────────────────────────────

/**
 * Trend-based progress score (0–100).
 *
 * Strategy:
 *   - Take the last 5 sessions (including the new one).
 *   - Weight recent sessions more heavily (3× for the two most recent, 1× for older).
 *   - Score is higher when weighted average stress is lower.
 *   - Bonus: add a slope bonus if stress is clearly declining across recent sessions.
 *
 * @param {object} user          - User document (before session is appended)
 * @param {object} newSession    - The freshly built session object
 * @returns {number}             - Rounded score 0–100
 */
export function computeProgressScore(user, newSession) {
  const allSessions = [...user.sessions, newSession]; // include new session
  if (allSessions.length === 0) return 0;

  // Use up to the last 5 sessions
  const window = allSessions.slice(-5);

  // Weighted average: last 2 sessions get weight 3, rest get weight 1
  let weightedSum   = 0;
  let weightedCount = 0;
  window.forEach((s, i) => {
    const weight = i >= window.length - 2 ? 3 : 1;
    weightedSum   += s.avgStress * weight;
    weightedCount += weight;
  });
  const weightedAvgStress = weightedSum / weightedCount;

  // Base score: lower stress → higher score (0% stress → 100 pts, 100% stress → 0 pts)
  const baseScore = Math.max(0, (70 - weightedAvgStress) / 70) * 100;

  // Slope bonus: compare first half vs second half of window
  let slopeBonus = 0;
  if (window.length >= 3) {
    const midpoint   = Math.floor(window.length / 2);
    const firstHalf  = window.slice(0, midpoint);
    const secondHalf = window.slice(midpoint);
    const avgFirst   = firstHalf.reduce((s, x) => s + x.avgStress, 0)  / firstHalf.length;
    const avgSecond  = secondHalf.reduce((s, x) => s + x.avgStress, 0) / secondHalf.length;
    // Stress went down → positive slope bonus (up to +10)
    slopeBonus = Math.min(10, Math.max(-10, (avgFirst - avgSecond) / 5));
  }

  return Math.min(100, Math.round(baseScore + slopeBonus));
}
