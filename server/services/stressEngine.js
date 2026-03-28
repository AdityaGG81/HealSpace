/**
 * HealSpace — Backend Stress Utilities
 *
 * Pure, stateless helpers for stress classification and clamping.
 * These are the server-side counterparts to the browser StressEngine class.
 * No Three.js, no stateful objects — safe to import anywhere on the server.
 */

const LOW_THRESHOLD  = 33;
const HIGH_THRESHOLD = 66;

/**
 * Map a 0-100 stress score to a level label.
 * Uses the same thresholds as the frontend StressEngine.
 *
 * @param {number} score
 * @returns {'LOW' | 'MEDIUM' | 'HIGH'}
 */
export function getStressLevel(score) {
  if (score < LOW_THRESHOLD)  return 'LOW';
  if (score > HIGH_THRESHOLD) return 'HIGH';
  return 'MEDIUM';
}

/**
 * Clamp a numeric value between min and max (inclusive).
 *
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Ensure a value is within 0-100 and round to integer.
 *
 * @param {number} value
 * @returns {number}
 */
export function normalizeToPercent(value) {
  return Math.round(clamp(value, 0, 100));
}
