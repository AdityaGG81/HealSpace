/**
 * HealSpace VR — Therapy Engine
 * Three.js based immersive 3D/VR environment with WebXR support
 */
import * as THREE from 'three';
import store from '../utils/state.js';
import audioEngine from '../utils/audio.js';
import { createCrowdEnvironment, createTrafficEnvironment, createNoiseEnvironment, createForestEnvironment } from './environments.js';
import { StressEngine } from './stress.js';
import { AdaptiveEngine } from './adaptive.js';

let renderer, scene, camera, clock, animationId;
let vrSession = null;
let isVR = false;
let stressEngine, adaptiveEngine;
let envObjects = { entities: [], lights: [], ground: null, sky: null };
let mouseState = { x: 0, y: 0, prevX: 0, prevY: 0, isDown: false };
let sessionTimer = null;
let overlayUpdateInterval = null;
let disposed = false;

export async function startTherapy() {
  disposed = false;
  const state = store.getState();
  const config = state.config;

  // Init audio
  await audioEngine.init();
  audioEngine.startAmbient('calm');

  // Create renderer
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // WebXR support
  if ('xr' in navigator) {
    renderer.xr.enabled = true;
  }

  // Create scene
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x1a1a2e, 0.015);

  // Create camera
  camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 1.6, 5);

  // Clock
  clock = new THREE.Clock();

  // Build environment based on selected scenario
  buildEnvironment(config.environment);

  // Initialize stress engine
  stressEngine = new StressEngine(config.intensity);

  // Initialize adaptive engine
  adaptiveEngine = new AdaptiveEngine(scene, envObjects);

  // Mount canvas
  const container = document.getElementById('therapy-canvas-container');
  if (container) {
    container.appendChild(renderer.domElement);
    renderer.domElement.classList.add('therapy-canvas');
  }

  // Set up mouse/touch controls
  setupControls();

  // Start session state
  store.updateState('session', {
    active: true,
    startTime: Date.now(),
    elapsed: 0,
    stressScore: 0,
    stressLevel: 'LOW',
    exposureLevel: config.intensity * 0.3,
    stressHistory: [],
    inSafeZone: false,
    completed: false,
  });

  // Start session timer
  startSessionTimer(config.duration);

  // Start overlay updates
  startOverlayUpdates();

  // Resize handler
  window.addEventListener('resize', onResize);

  // Start animation loop
  animate();
}

function buildEnvironment(type) {
  // Clear existing
  clearEnvironment();

  // Add ambient light
  const ambientLight = new THREE.AmbientLight(0x6C63FF, 0.3);
  scene.add(ambientLight);
  envObjects.lights.push(ambientLight);

  // Add directional light
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
  dirLight.position.set(10, 20, 10);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 1024;
  dirLight.shadow.mapSize.height = 1024;
  dirLight.shadow.camera.near = 0.5;
  dirLight.shadow.camera.far = 100;
  dirLight.shadow.camera.left = -30;
  dirLight.shadow.camera.right = 30;
  dirLight.shadow.camera.top = 30;
  dirLight.shadow.camera.bottom = -30;
  scene.add(dirLight);
  envObjects.lights.push(dirLight);

  // Hemisphere light for sky color
  const hemiLight = new THREE.HemisphereLight(0x87CEEB, 0x362D59, 0.5);
  scene.add(hemiLight);
  envObjects.lights.push(hemiLight);

  // Build type-specific environment
  switch (type) {
    case 'traffic':
      createTrafficEnvironment(scene, envObjects);
      break;
    case 'noise':
      createNoiseEnvironment(scene, envObjects);
      break;
    case 'forest':
      createForestEnvironment(scene, envObjects);
      break;
    case 'crowd':
    default:
      createCrowdEnvironment(scene, envObjects);
      break;
  }
}

function clearEnvironment() {
  envObjects.entities.forEach(obj => {
    scene.remove(obj);
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
      else obj.material.dispose();
    }
  });
  envObjects.lights.forEach(l => scene.remove(l));
  if (envObjects.ground) {
    scene.remove(envObjects.ground);
    envObjects.ground.geometry?.dispose();
    envObjects.ground.material?.dispose();
  }
  if (envObjects.sky) {
    scene.remove(envObjects.sky);
  }
  envObjects = { entities: [], lights: [], ground: null, sky: null };
}

function setupControls() {
  const canvas = renderer.domElement;

  // Mouse look
  canvas.addEventListener('mousedown', (e) => {
    mouseState.isDown = true;
    mouseState.prevX = e.clientX;
    mouseState.prevY = e.clientY;
  });

  window.addEventListener('mouseup', () => {
    mouseState.isDown = false;
  });

  window.addEventListener('mousemove', (e) => {
    mouseState.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouseState.y = (e.clientY / window.innerHeight) * 2 - 1;

    if (mouseState.isDown) {
      const dx = e.clientX - mouseState.prevX;
      const dy = e.clientY - mouseState.prevY;

      camera.rotation.y -= dx * 0.003;
      camera.rotation.x -= dy * 0.003;
      camera.rotation.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, camera.rotation.x));

      // Track movement for stress engine
      const movement = Math.sqrt(dx * dx + dy * dy);
      if (stressEngine) stressEngine.addCameraMovement(movement);

      mouseState.prevX = e.clientX;
      mouseState.prevY = e.clientY;
    }
  });

  // Touch controls
  let touchStartX = 0, touchStartY = 0;
  canvas.addEventListener('touchstart', (e) => {
    const touch = e.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
  }, { passive: true });

  canvas.addEventListener('touchmove', (e) => {
    const touch = e.touches[0];
    const dx = touch.clientX - touchStartX;
    const dy = touch.clientY - touchStartY;

    camera.rotation.y -= dx * 0.004;
    camera.rotation.x -= dy * 0.004;
    camera.rotation.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, camera.rotation.x));

    if (stressEngine) stressEngine.addCameraMovement(Math.sqrt(dx * dx + dy * dy));

    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
  }, { passive: true });

  // Device orientation for mobile
  if (window.DeviceOrientationEvent) {
    window.addEventListener('deviceorientation', (e) => {
      if (e.gamma != null && e.beta != null) {
        camera.rotation.y = THREE.MathUtils.degToRad(-e.gamma);
        camera.rotation.x = THREE.MathUtils.degToRad(e.beta - 60);
        camera.rotation.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, camera.rotation.x));
      }
    });
  }
}

function animate() {
  if (disposed) return;
  animationId = requestAnimationFrame(animate);

  const delta = clock.getDelta();
  const elapsed = clock.getElapsedTime();

  // Update entities (movement, animation)
  envObjects.entities.forEach(entity => {
    if (entity.userData && entity.userData.update) {
      entity.userData.update(delta, elapsed);
    }
  });

  // Update stress engine
  if (stressEngine) {
    const stressData = stressEngine.update(delta);
    store.updateState('session', {
      stressScore: stressData.score,
      stressLevel: stressData.level,
      cameraMovement: stressData.cameraMovement,
    });

    // Record history every 2 seconds
    const session = store.getState().session;
    if (Math.floor(session.elapsed) % 2 === 0 && session.stressHistory.length < session.elapsed / 2 + 1) {
      const history = [...session.stressHistory, { time: session.elapsed, score: stressData.score }];
      store.setState('session.stressHistory', history);
    }
  }

  // Update adaptive engine
  if (adaptiveEngine) {
    const session = store.getState().session;
    adaptiveEngine.update(session.stressLevel, session.stressScore, delta);
  }

  // Render
  renderer.render(scene, camera);
}

function startSessionTimer(durationMin) {
  const durationMs = durationMin * 60 * 1000;
  const startTime = Date.now();

  sessionTimer = setInterval(() => {
    if (disposed) { clearInterval(sessionTimer); return; }
    const elapsed = (Date.now() - startTime) / 1000;
    store.setState('session.elapsed', elapsed);

    // Check if session is over
    if (elapsed >= durationMin * 60) {
      endSession();
    }
  }, 200);
}

function startOverlayUpdates() {
  overlayUpdateInterval = setInterval(() => {
    if (disposed) { clearInterval(overlayUpdateInterval); return; }
    updateOverlayUI();
  }, 250);
}

function updateOverlayUI() {
  const session = store.getState().session;

  // Update stress indicator
  const stressDot = document.getElementById('stress-dot');
  const stressLabel = document.getElementById('stress-label');
  if (stressDot && stressLabel) {
    stressDot.className = `stress-dot ${session.stressLevel.toLowerCase()}`;
    stressLabel.textContent = `${session.stressLevel} (${Math.round(session.stressScore)}%)`;
  }

  // Update timer
  const timer = document.getElementById('session-timer');
  if (timer) {
    const mins = Math.floor(session.elapsed / 60);
    const secs = Math.floor(session.elapsed % 60);
    timer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  // Update exposure bar
  const exposureBar = document.getElementById('exposure-fill');
  if (exposureBar) {
    exposureBar.style.width = `${Math.min(100, session.stressScore)}%`;
  }
}

export function endSession() {
  const session = store.getState().session;

  // Compute analytics
  const history = session.stressHistory;
  const avgStress = history.length > 0
    ? history.reduce((a, b) => a + b.score, 0) / history.length
    : session.stressScore;
  const maxStress = history.length > 0
    ? Math.max(...history.map(h => h.score))
    : session.stressScore;

  store.updateState('analytics', {
    totalDuration: session.elapsed,
    avgStress: Math.round(avgStress),
    maxStress: Math.round(maxStress),
    finalStressLevel: session.stressLevel,
    stressProgression: [...history],
    safeZoneActivations: store.getState().analytics.safeZoneActivations,
  });

  store.updateState('session', {
    active: false,
    completed: true,
  });

  disposeTherapy();
  store.setState('currentPage', 'analytics');
}

export function enterSafeZone() {
  store.setState('session.inSafeZone', true);
  const count = store.getState().analytics.safeZoneActivations + 1;
  store.setState('analytics.safeZoneActivations', count);

  // Transition audio
  audioEngine.stopAll();
  audioEngine.startSafeZoneAudio();

  // Reset stress
  if (stressEngine) stressEngine.resetStress();

  store.updateState('session', {
    stressScore: 0,
    stressLevel: 'LOW',
  });
}

export function exitSafeZone() {
  store.setState('session.inSafeZone', false);
  audioEngine.stopAll();
  audioEngine.startAmbient('calm');
}

export async function enterVR() {
  if (!renderer || !renderer.xr) return;
  try {
    if (navigator.xr) {
      const supported = await navigator.xr.isSessionSupported('immersive-vr');
      if (supported) {
        vrSession = await navigator.xr.requestSession('immersive-vr');
        renderer.xr.setSession(vrSession);
        isVR = true;
      } else {
        alert('VR not supported on this device. Using 3D mode.');
      }
    }
  } catch (e) {
    console.warn('Could not enter VR:', e);
    alert('VR mode unavailable. Continuing in 3D mode.');
  }
}

function onResize() {
  if (disposed || !camera || !renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

export function disposeTherapy() {
  disposed = true;

  if (animationId) cancelAnimationFrame(animationId);
  if (sessionTimer) clearInterval(sessionTimer);
  if (overlayUpdateInterval) clearInterval(overlayUpdateInterval);

  window.removeEventListener('resize', onResize);

  audioEngine.stopAll();

  if (renderer) {
    renderer.domElement?.remove();
    renderer.dispose();
    renderer = null;
  }

  clearEnvironment();

  scene = null;
  camera = null;
  clock = null;
  stressEngine = null;
  adaptiveEngine = null;
}

export function renderTherapyUI() {
  return `
    <div class="therapy-container" id="therapy-container">
      <div id="therapy-canvas-container"></div>

      <!-- Overlay UI -->
      <div class="therapy-overlay">
        <div class="overlay-top">
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
            <div class="stress-indicator">
              <div class="stress-dot low" id="stress-dot"></div>
              <span class="stress-label" id="stress-label">LOW (0%)</span>
            </div>
            <div class="session-timer" id="session-timer">00:00</div>
            <div class="exposure-indicator">
              <span>Exposure</span>
              <div class="exposure-bar-bg">
                <div class="exposure-bar-fill" id="exposure-fill" style="width: 0%;"></div>
              </div>
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <button class="vr-enter-btn" id="vr-enter-btn" title="Enter VR Mode">🥽 VR Mode</button>
            <button class="end-session-btn" id="end-session-btn" title="End Session">End</button>
          </div>
        </div>

        <div class="overlay-bottom">
          <button class="safe-mode-btn" id="safe-mode-btn">
            🛡️ SAFE MODE
          </button>
        </div>
      </div>
    </div>
  `;
}

export function initTherapyUI() {
  // Safe mode button
  document.getElementById('safe-mode-btn')?.addEventListener('click', () => {
    enterSafeZone();
    store.setState('currentPage', 'safezone');
  });

  // VR enter
  document.getElementById('vr-enter-btn')?.addEventListener('click', enterVR);

  // End session
  document.getElementById('end-session-btn')?.addEventListener('click', endSession);
}
