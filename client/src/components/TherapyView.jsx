import React, { useEffect, useRef, useCallback, useState } from 'react';
import * as THREE from 'three';
import { HiOutlineShieldCheck, HiOutlineStop, HiOutlineDevicePhoneMobile } from 'react-icons/hi2';
import { useApp } from '../context/AppContext.jsx';
import { createCrowdEnvironment, createTrafficEnvironment, createNoiseEnvironment } from '../therapy/environments.js';
import { StressEngine } from '../therapy/stress.js';
import { AdaptiveEngine } from '../therapy/adaptive.js';
import audioEngine from '../utils/audio.js';
import { CardboardVR, enterFullscreen, exitFullscreen } from '../utils/cardboardVR.js';
import { DeviceOrientationControls, requestDeviceOrientationPermission } from '../utils/deviceOrientation.js';

export default function TherapyView() {
  const { state, navigate, updateAnalytics } = useApp();
  const { config } = state;

  // Three.js refs
  const containerRef      = useRef(null);
  const rendererRef       = useRef(null);
  const sceneRef          = useRef(null);
  const cameraRef         = useRef(null);
  const clockRef          = useRef(null);
  const stressEngineRef   = useRef(null);
  const adaptiveEngineRef = useRef(null);
  const envObjectsRef     = useRef({ entities: [], lights: [], ground: null, sky: null });
  const animFrameRef      = useRef(null);
  const sessionTimerRef   = useRef(null);
  const startTimeRef      = useRef(null);
  const disposedRef       = useRef(false);
  const mouseRef          = useRef({ isDown: false, prevX: 0, prevY: 0 });
  const sessionDataRef    = useRef({ stressHistory: [], elapsed: 0, lastLevel: 'LOW' });

  // Cardboard VR refs
  const cardboardRef      = useRef(null);
  const orientationRef    = useRef(null);

  // Direct DOM refs (avoid React re-renders inside animation loop)
  const stressDotRef     = useRef(null);
  const stressLabelRef   = useRef(null);
  const timerRef         = useRef(null);      // normal mode timer
  const vrTimerRightRef  = useRef(null);      // right-eye duplicate in VR
  const exposureFillRef  = useRef(null);
  const vrStressDotRRef  = useRef(null);      // right-eye stress dot

  // React state — only for UI that needs re-render
  const [vrMode, setVrMode]       = useState(false);   // cardboard active
  const [vrStatus, setVrStatus]   = useState('');      // status message
  const [showVrHint, setShowVrHint] = useState(false);

  // ── Session end ─────────────────────────────────────────────────────────────
  const endSession = useCallback(() => {
    if (disposedRef.current) return;
    disposedRef.current = true;

    const data    = sessionDataRef.current;
    const history = data.stressHistory;
    const avgStress = history.length > 0
      ? history.reduce((a, b) => a + b.score, 0) / history.length : 0;
    const maxStress = history.length > 0
      ? Math.max(...history.map(h => h.score)) : 0;

    updateAnalytics({
      totalDuration:       data.elapsed,
      avgStress:           Math.round(avgStress),
      maxStress:           Math.round(maxStress),
      finalStressLevel:    data.lastLevel || 'LOW',
      stressProgression:   [...history],
      safeZoneActivations: state.analytics?.safeZoneActivations || 0,
    });

    cleanup();
    navigate('analytics');
  }, [navigate, updateAnalytics, state.analytics]);

  // ── Cleanup ──────────────────────────────────────────────────────────────────
  const cleanup = useCallback(() => {
    if (animFrameRef.current)   cancelAnimationFrame(animFrameRef.current);
    if (sessionTimerRef.current) clearInterval(sessionTimerRef.current);

    orientationRef.current?.dispose();
    cardboardRef.current?.dispose();
    audioEngine.stopAll();
    exitFullscreen();

    const env = envObjectsRef.current;
    env.entities.forEach(obj => {
      sceneRef.current?.remove(obj);
      obj.geometry?.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
      else obj.material?.dispose();
    });
    env.lights.forEach(l => sceneRef.current?.remove(l));
    if (env.ground) { sceneRef.current?.remove(env.ground); env.ground.geometry?.dispose(); env.ground.material?.dispose(); }
    if (env.sky)     sceneRef.current?.remove(env.sky);
    envObjectsRef.current = { entities: [], lights: [], ground: null, sky: null };

    if (rendererRef.current) {
      rendererRef.current.dispose();
      rendererRef.current.domElement?.remove();
      rendererRef.current = null;
    }
    sceneRef.current = null;
    cameraRef.current = null;
  }, []);

  // ── Safe mode ────────────────────────────────────────────────────────────────
  const handleSafeMode = useCallback(() => {
    stressEngineRef.current?.resetStress();
    const count = (state.analytics?.safeZoneActivations || 0) + 1;
    updateAnalytics({ safeZoneActivations: count });
    audioEngine.stopAll();
    audioEngine.startSafeZoneAudio?.();
    navigate('safezone');
  }, [navigate, updateAnalytics, state.analytics]);

  // ── Cardboard VR toggle ──────────────────────────────────────────────────────
  const handleEnterCardboard = useCallback(async () => {
    if (!rendererRef.current || !cameraRef.current) return;

    setVrStatus('Requesting permissions…');

    // 1. Request gyroscope permission (iOS 13+)
    const perm = await requestDeviceOrientationPermission();
    if (perm === 'denied') {
      setVrStatus('Gyroscope permission denied. Enable in Settings > Safari > Motion & Orientation Access.');
      setTimeout(() => setVrStatus(''), 4000);
      return;
    }

    // 2. Enter fullscreen landscape
    await enterFullscreen(document.documentElement);

    // 3. Enable CardboardVR stereo renderer
    if (!cardboardRef.current) {
      cardboardRef.current = new CardboardVR(rendererRef.current, 0.064, true);
    }
    cardboardRef.current.enabled = true;

    // Resize renderer for the full screen
    rendererRef.current.setSize(window.innerWidth, window.innerHeight);
    cardboardRef.current.setSize(window.innerWidth, window.innerHeight);
    if (cameraRef.current) {
      cameraRef.current.aspect = window.innerWidth / window.innerHeight;
      cameraRef.current.updateProjectionMatrix();
    }

    // 4. Enable device orientation head tracking
    if (!orientationRef.current) {
      orientationRef.current = new DeviceOrientationControls(cameraRef.current);
    }
    orientationRef.current.connect();

    setVrMode(true);
    setVrStatus('');
    setShowVrHint(true);
    setTimeout(() => setShowVrHint(false), 4000);
  }, []);

  const handleExitCardboard = useCallback(() => {
    cardboardRef.current && (cardboardRef.current.enabled = false);
    orientationRef.current?.disconnect();
    exitFullscreen();
    setVrMode(false);

    // Restore normal renderer size
    if (rendererRef.current) {
      rendererRef.current.setSize(window.innerWidth, window.innerHeight);
    }
  }, []);

  // ── Main init ────────────────────────────────────────────────────────────────
  useEffect(() => {
    disposedRef.current = false;
    sessionDataRef.current = { stressHistory: [], elapsed: 0, lastLevel: 'LOW' };

    const init = async () => {
      await audioEngine.init?.();
      audioEngine.startAmbient?.('calm');

      // Renderer
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      rendererRef.current = renderer;

      // Scene
      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x1a1a2e, 0.015);
      sceneRef.current = scene;

      // Camera — wider FOV helps in cardboard
      const camera = new THREE.PerspectiveCamera(80, window.innerWidth / window.innerHeight, 0.1, 1000);
      camera.position.set(0, 1.6, 5);
      cameraRef.current = camera;

      clockRef.current = new THREE.Clock();

      // Lights
      const envObj = envObjectsRef.current;
      const ambient = new THREE.AmbientLight(0x6C63FF, 0.3);
      scene.add(ambient); envObj.lights.push(ambient);
      const dir = new THREE.DirectionalLight(0xffffff, 0.8);
      dir.position.set(10, 20, 10); dir.castShadow = true;
      dir.shadow.mapSize.width = dir.shadow.mapSize.height = 1024;
      scene.add(dir); envObj.lights.push(dir);
      const hemi = new THREE.HemisphereLight(0x87CEEB, 0x362D59, 0.5);
      scene.add(hemi); envObj.lights.push(hemi);

      // Environment
      switch (config.environment) {
        case 'traffic': createTrafficEnvironment(scene, envObj); break;
        case 'noise':   createNoiseEnvironment(scene, envObj);   break;
        default:        createCrowdEnvironment(scene, envObj);   break;
      }

      stressEngineRef.current   = new StressEngine(config.intensity);
      adaptiveEngineRef.current = new AdaptiveEngine(scene, envObj);

      // Mount canvas
      if (containerRef.current) {
        containerRef.current.appendChild(renderer.domElement);
        renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;';
      }

      // ── Mouse/touch controls (desktop / non-VR) ──
      const canvas = renderer.domElement;
      const mouse = mouseRef.current;
      const onMouseDown  = e  => { mouse.isDown = true; mouse.prevX = e.clientX; mouse.prevY = e.clientY; };
      const onMouseUp    = () => { mouse.isDown = false; };
      const onMouseMove  = e  => {
        if (!mouse.isDown || !cameraRef.current || orientationRef.current?.enabled) return;
        const dx = e.clientX - mouse.prevX, dy = e.clientY - mouse.prevY;
        cameraRef.current.rotation.y -= dx * 0.003;
        cameraRef.current.rotation.x  = Math.max(-Math.PI/3, Math.min(Math.PI/3, cameraRef.current.rotation.x - dy * 0.003));
        stressEngineRef.current?.addCameraMovement(Math.sqrt(dx*dx + dy*dy));
        mouse.prevX = e.clientX; mouse.prevY = e.clientY;
      };

      let tx = 0, ty = 0;
      const onTouchStart = e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; };
      const onTouchMove  = e => {
        if (!cameraRef.current || orientationRef.current?.enabled) return;
        const dx = e.touches[0].clientX - tx, dy = e.touches[0].clientY - ty;
        cameraRef.current.rotation.y -= dx * 0.004;
        cameraRef.current.rotation.x  = Math.max(-Math.PI/3, Math.min(Math.PI/3, cameraRef.current.rotation.x - dy * 0.004));
        stressEngineRef.current?.addCameraMovement(Math.sqrt(dx*dx + dy*dy));
        tx = e.touches[0].clientX; ty = e.touches[0].clientY;
      };

      canvas.addEventListener('mousedown', onMouseDown);
      window.addEventListener('mouseup', onMouseUp);
      window.addEventListener('mousemove', onMouseMove);
      canvas.addEventListener('touchstart', onTouchStart, { passive: true });
      canvas.addEventListener('touchmove', onTouchMove,  { passive: true });

      const onResize = () => {
        if (!cameraRef.current || !rendererRef.current) return;
        cameraRef.current.aspect = window.innerWidth / window.innerHeight;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(window.innerWidth, window.innerHeight);
        cardboardRef.current?.setSize(window.innerWidth, window.innerHeight);
      };
      window.addEventListener('resize', onResize);

      // ── Animation loop ──
      const animate = () => {
        if (disposedRef.current) return;
        animFrameRef.current = requestAnimationFrame(animate);
        const delta   = clockRef.current.getDelta();

        // Update gyroscope if active
        orientationRef.current?.update();

        // Animate entities
        const elapsed = clockRef.current.getElapsedTime();
        envObj.entities.forEach(e => e.userData?.update?.(delta, elapsed));

        // Stress engine — update DOM directly to avoid React re-render lag
        if (stressEngineRef.current) {
          const data = stressEngineRef.current.update(delta);
          sessionDataRef.current.lastLevel = data.level;
          const cls  = `stress-dot ${data.level.toLowerCase()}`;
          const label = `${data.level} (${Math.round(data.score)}%)`;
          if (stressDotRef.current)    stressDotRef.current.className    = cls;
          if (vrStressDotRRef.current) vrStressDotRRef.current.className  = cls;  // right eye mirror
          if (stressLabelRef.current)  stressLabelRef.current.textContent = label;
          if (exposureFillRef.current) exposureFillRef.current.style.width = `${Math.min(100, data.score)}%`;
        }

        adaptiveEngineRef.current?.update(sessionDataRef.current.lastLevel, stressEngineRef.current?.stressScore || 0, delta);

        // ── Render ── (cardboard stereo OR normal)
        if (cardboardRef.current?.enabled) {
          cardboardRef.current.render(scene, camera);
        } else {
          renderer.render(scene, camera);
        }
      };

      // ── Session timer ──
      startTimeRef.current = Date.now();
      sessionTimerRef.current = setInterval(() => {
        if (disposedRef.current) { clearInterval(sessionTimerRef.current); return; }
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        sessionDataRef.current.elapsed = elapsed;

        if (timerRef.current || vrTimerRightRef.current) {
          const m = Math.floor(elapsed / 60);
          const s = Math.floor(elapsed % 60);
          const txt = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
          if (timerRef.current)        timerRef.current.textContent        = txt;
          if (vrTimerRightRef.current) vrTimerRightRef.current.textContent = txt;
        }

        if (stressEngineRef.current && Math.floor(elapsed) % 2 === 0) {
          const h = sessionDataRef.current.stressHistory;
          if (h.length < elapsed / 2 + 1) h.push({ time: elapsed, score: stressEngineRef.current.stressScore });
        }

        if (elapsed >= config.duration * 60) endSession();
      }, 200);

      animate();

      return () => {
        canvas.removeEventListener('mousedown', onMouseDown);
        window.removeEventListener('mouseup', onMouseUp);
        window.removeEventListener('mousemove', onMouseMove);
        canvas.removeEventListener('touchstart', onTouchStart);
        canvas.removeEventListener('touchmove', onTouchMove);
        window.removeEventListener('resize', onResize);
      };
    };

    const cleanupPromise = init();
    return () => {
      disposedRef.current = true;
      cleanupPromise.then(fn => fn && fn());
      cleanup();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Render ───────────────────────────────────────────────────────────────────
  // Aggressive cleanup on unmount — remove any orphaned Three.js canvases
  useEffect(() => {
    return () => {
      cleanup();
      // Remove any leftover canvas from the container
      if (containerRef.current) {
        containerRef.current.querySelectorAll('canvas').forEach(c => c.remove());
      }
    };
  }, [cleanup]);

  return (
    <div className="therapy-container">
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

      {/* Normal mode overlay */}
      {!vrMode && (
        <div className="therapy-overlay">
          <div className="overlay-top">
            <div className="overlay-left">
              <div className="stress-indicator">
                <div className="stress-dot low" ref={stressDotRef} />
                <span className="stress-label" ref={stressLabelRef}>LOW (0%)</span>
              </div>
              <div className="session-timer" ref={timerRef}>00:00</div>
              <div className="exposure-indicator">
                <span>Exposure</span>
                <div className="exposure-bar-bg">
                  <div className="exposure-bar-fill" ref={exposureFillRef} style={{ width: '0%' }} />
                </div>
              </div>
            </div>
            <div className="overlay-right">
              <button
                className="cardboard-btn"
                onClick={handleEnterCardboard}
                title="Phone VR — split screen for Google Cardboard headset"
              >
                <HiOutlineDevicePhoneMobile size={16} />
                Phone VR
              </button>
              <button className="end-session-btn" onClick={endSession}>
                <HiOutlineStop size={14} /> End
              </button>
            </div>
          </div>

          {vrStatus && <div className="vr-status-banner">{vrStatus}</div>}

          <div className="overlay-bottom">
            <button className="safe-mode-btn" onClick={handleSafeMode}>
              <HiOutlineShieldCheck size={20} /> SAFE MODE
            </button>
          </div>
        </div>
      )}

      {/* ── Cardboard VR overlay — minimal, non-distracting ── */}
      {vrMode && (
        <div className="vr-mode-overlay">

          {/* Hard black centre divider between the two eye views */}
          <div className="vr-divider" />

          {/* "Place in headset" hint fades in then out */}
          {showVrHint && (
            <div className="vr-hint">
              <p>📱 Place phone in VR headset</p>
              <p style={{ fontSize: '0.8rem', opacity: 0.7, marginTop: 4 }}>
                Tap left half = Safe Mode &nbsp;|&nbsp; Tap right half = Exit VR
              </p>
            </div>
          )}

          {/*
            Invisible tap zones across each half.
            Left  → Safe Mode   (emergency exit from stressful scene)
            Right → Exit VR     (back to normal 3D view)
          */}
          <div className="vr-tap-zone vr-tap-left"  onClick={handleSafeMode}      />
          <div className="vr-tap-zone vr-tap-right" onClick={handleExitCardboard} />

          {/* ── Per-eye HUD elements ── */}

          {/* Left eye: stress dot + timer */}
          <div className="vr-hud vr-hud-left">
            <div className="stress-dot low" ref={stressDotRef} />
            <span className="vr-hud-timer" ref={timerRef}>00:00</span>
          </div>

          {/* Right eye: mirror (uses separate refs synced by animation loop) */}
          <div className="vr-hud vr-hud-right">
            <div className="stress-dot low" ref={vrStressDotRRef} />
            <span className="vr-hud-timer" ref={vrTimerRightRef}>00:00</span>
          </div>
        </div>
      )}
    </div>
  );
}
