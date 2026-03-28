/**
 * HealSpace — Decision Engine
 *
 * Produces a final recommendedIntensity for the next session by combining:
 *   1. ML prediction  (from mlService — may fall back to session.intensity)
 *   2. Rule-based adjustments  (stress, safe zone, readiness, sensitivity)
 *   3. Final clamp to 10–100
 *
 * Single responsibility: given a completed session + user context, return a number.
 */

import { getMLPrediction } from './mlService.js';

/**
 * Get a recommended intensity for the next session.
 *
 * @param {object} session - The newly saved session object
 * @param {object} user    - The full user document (used for sensitivityLevel)
 * @returns {Promise<number>} - Recommended intensity in [10, 100]
 */
export async function getRecommendedIntensity(session, user) {
  // ── Step 1: ML baseline ───────────────────────────────────────────────────
  // mlService already handles its own fallback; if the Python service is down
  // it returns session.intensity — rule adjustments still apply below.
  const ml = await getMLPrediction(session);

  let adjusted = ml;

  // ── Step 2: Rule-based adjustments ───────────────────────────────────────

  // High stress this session → reduce intensity to avoid overwhelming the user
  if (session.avgStress > 75) adjusted -= 10;

  // Frequent safe-zone escapes → user is struggling, ease off
  if (session.safeZoneUses >= 3) adjusted -= 5;

  // Self-reported readiness for next session
  const readiness = session.reflectionAnswers?.readinessNextSession ?? 3;
  if (readiness >= 4) adjusted += 3;  // feeling good → can push slightly harder
  if (readiness <= 1) adjusted -= 5;  // not ready   → pull back

  // User sensitivity guard — high-sensitivity users should not exceed intensity 60
  const sensitivityLevel = user.sensitivityLevel ?? 50;
  if (sensitivityLevel > 70) {
    adjusted = Math.min(adjusted, 60);
  }

  // ── Step 3: Final clamp ───────────────────────────────────────────────────
  adjusted = Math.max(10, Math.min(100, adjusted));

  return Math.round(adjusted);
}
