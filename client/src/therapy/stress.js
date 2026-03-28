/**
 * HealSpace VR — Stress Engine
 * Real-time simulated behavioral analysis system
 *
 * Computes dynamic stress score based on:
 * - Time spent in session (gradual increase)
 * - Camera movement / head rotation (anxiety indicator)
 * - Interaction intensity
 * - Random fluctuations (simulating real biometric variance)
 */

export class StressEngine {
  constructor(initialIntensity = 50) {
    this.baseIntensity = initialIntensity / 100; // 0-1
    this.stressScore = 0; // 0-100
    this.cameraMovementBuffer = [];
    this.cameraMovementAvg = 0;
    this.totalElapsed = 0;
    this.smoothedScore = 0;

    // Parameters
    this.timeWeight = 0.15;      // How much time affects stress
    this.movementWeight = 0.35;  // How much camera movement affects stress
    this.baseWeight = 0.3;       // Base intensity influence
    this.noiseWeight = 0.2;      // Random variation
    this.smoothingFactor = 0.05; // Smoothing speed (lower = smoother)

    // Thresholds
    this.lowThreshold = 33;
    this.highThreshold = 66;
  }

  /**
   * Record camera movement for analysis
   */
  addCameraMovement(amount) {
    this.cameraMovementBuffer.push({
      amount,
      time: Date.now(),
    });

    // Keep last 3 seconds of data
    const cutoff = Date.now() - 3000;
    this.cameraMovementBuffer = this.cameraMovementBuffer.filter(m => m.time > cutoff);
  }

  /**
   * Update stress computation
   * @param {number} delta - Time since last frame in seconds
   * @returns {{ score: number, level: string, cameraMovement: number }}
   */
  update(delta) {
    this.totalElapsed += delta;

    // 1. Time component: gradual increase over session
    const timeNormalized = Math.min(1, this.totalElapsed / 300); // caps at 5 min
    const timeFactor = timeNormalized * 100;

    // 2. Camera movement component
    const totalMovement = this.cameraMovementBuffer.reduce((sum, m) => sum + m.amount, 0);
    const movementNormalized = Math.min(1, totalMovement / 500);
    const movementFactor = movementNormalized * 100;
    this.cameraMovementAvg = movementFactor;

    // 3. Base intensity component
    const baseFactor = this.baseIntensity * 100;

    // 4. Noise component (Perlin-like smooth randomness)
    const noise = this.smoothNoise(this.totalElapsed) * 100;

    // Weighted combination
    const rawScore = (
      timeFactor * this.timeWeight +
      movementFactor * this.movementWeight +
      baseFactor * this.baseWeight +
      noise * this.noiseWeight
    );

    // Clamp to 0-100
    const clampedScore = Math.max(0, Math.min(100, rawScore));

    // Smooth the score to prevent jitter
    this.smoothedScore += (clampedScore - this.smoothedScore) * this.smoothingFactor;
    this.stressScore = Math.round(this.smoothedScore);

    // Determine level
    const level = this.getLevel(this.stressScore);

    return {
      score: this.stressScore,
      level,
      cameraMovement: Math.round(this.cameraMovementAvg),
    };
  }

  /**
   * Map score to level with hysteresis to prevent flickering
   */
  getLevel(score) {
    if (score < this.lowThreshold - 3) return 'LOW';
    if (score > this.highThreshold + 3) return 'HIGH';
    if (score >= this.lowThreshold && score <= this.highThreshold) return 'MEDIUM';
    // In hysteresis zone, keep previous level
    if (score < this.lowThreshold) return 'LOW';
    return 'HIGH';
  }

  /**
   * Smooth noise function (sine-based approximation)
   */
  smoothNoise(t) {
    return (
      Math.sin(t * 0.7) * 0.3 +
      Math.sin(t * 1.3 + 1.2) * 0.2 +
      Math.sin(t * 2.1 + 3.4) * 0.15 +
      Math.sin(t * 0.3 + 0.8) * 0.35
    ) * 0.5 + 0.5; // normalize to 0-1
  }

  /**
   * Reset stress (e.g., after safe zone)
   */
  resetStress() {
    this.smoothedScore = 0;
    this.stressScore = 0;
    this.cameraMovementBuffer = [];
    this.cameraMovementAvg = 0;
    this.totalElapsed = Math.max(0, this.totalElapsed - 30); // reduce time pressure
  }

  /**
   * Adjust base intensity
   */
  setBaseIntensity(intensity) {
    this.baseIntensity = intensity / 100;
  }
}
