/**
 * DeviceOrientationControls
 * Converts phone gyroscope data (alpha/beta/gamma) into camera quaternion.
 * Works on Android (automatic) and iOS 13+ (requires permission).
 */

import * as THREE from 'three';

const DEG2RAD = Math.PI / 180;

// Converts device orientation Euler angles to a camera quaternion
// using the standard WebXR / Three.js convention.
function orientationToQuaternion(alpha, beta, gamma, screenOrientation) {
  const q = new THREE.Quaternion();
  const euler = new THREE.Euler();

  // Device euler (ZXY order for device orientation)
  euler.set(
    beta  * DEG2RAD,
    alpha * DEG2RAD,
    -gamma * DEG2RAD,
    'YXZ'
  );
  q.setFromEuler(euler);

  // Rotate to align with the camera space (screen facing forward)
  const correction = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));
  q.multiply(correction);

  // Account for screen orientation (landscape/portrait)
  const screenQ = new THREE.Quaternion();
  screenQ.setFromAxisAngle(new THREE.Vector3(0, 0, 1), -screenOrientation * DEG2RAD);
  q.multiply(screenQ);

  return q;
}

export class DeviceOrientationControls {
  constructor(camera) {
    this.camera = camera;
    this.enabled = false;
    this._alpha = 0;
    this._beta = 0;
    this._gamma = 0;
    this._screenOrientation = 0;
    this._onOrientation = this._onOrientation.bind(this);
    this._onScreenOrientation = this._onScreenOrientation.bind(this);
  }

  _onOrientation(e) {
    this._alpha = e.alpha || 0;
    this._beta  = e.beta  || 0;
    this._gamma = e.gamma || 0;
  }

  _onScreenOrientation() {
    this._screenOrientation = window.orientation || 0;
  }

  /**
   * Call this to start listening. On iOS 13+ you must have already
   * called DeviceOrientationEvent.requestPermission() and got 'granted'.
   */
  connect() {
    this._screenOrientation = window.orientation || 0;
    window.addEventListener('deviceorientation', this._onOrientation, true);
    window.addEventListener('orientationchange', this._onScreenOrientation);
    this.enabled = true;
  }

  disconnect() {
    window.removeEventListener('deviceorientation', this._onOrientation, true);
    window.removeEventListener('orientationchange', this._onScreenOrientation);
    this.enabled = false;
  }

  /** Call once per animation frame to update the camera quaternion */
  update() {
    if (!this.enabled) return;
    const q = orientationToQuaternion(
      this._alpha, this._beta, this._gamma, this._screenOrientation
    );
    this.camera.quaternion.copy(q);
  }

  dispose() {
    this.disconnect();
  }
}

/**
 * Request device orientation permission (required on iOS 13+).
 * Returns Promise<'granted' | 'denied' | 'not-required'>
 */
export async function requestDeviceOrientationPermission() {
  if (typeof DeviceOrientationEvent !== 'undefined' &&
      typeof DeviceOrientationEvent.requestPermission === 'function') {
    try {
      const result = await DeviceOrientationEvent.requestPermission();
      return result; // 'granted' or 'denied'
    } catch {
      return 'denied';
    }
  }
  // Android / desktop — no permission needed
  return 'not-required';
}
