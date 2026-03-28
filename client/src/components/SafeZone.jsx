import React, { useEffect, useRef, useState } from 'react';
import { HiOutlineShieldCheck, HiOutlineArrowRight } from 'react-icons/hi2';
import { useApp } from '../context/AppContext.jsx';

export default function SafeZone() {
  const { navigate, updateSession } = useApp();
  const [phase, setPhase] = useState('inhale');
  const [seconds, setSeconds] = useState(0);
  const intervalRef = useRef(null);
  const breatheRef = useRef(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    const cycle = ['inhale', 'hold', 'exhale', 'rest'];
    const durations = { inhale: 4000, hold: 4000, exhale: 6000, rest: 2000 };
    let i = 0;
    const next = () => {
      i = (i + 1) % cycle.length;
      setPhase(cycle[i]);
      timeout = setTimeout(next, durations[cycle[i]]);
    };
    let timeout = setTimeout(next, durations[cycle[0]]);
    return () => clearTimeout(timeout);
  }, []);

  const handleReturn = () => {
    updateSession({ inSafeZone: false });
    navigate('therapy');
  };

  const phaseText = {
    inhale: 'Breathe in slowly...',
    hold: 'Hold gently...',
    exhale: 'Breathe out slowly...',
    rest: 'Rest...',
  };

  return (
    <div className="safe-zone-overlay">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
        <HiOutlineShieldCheck size={32} style={{ color: 'var(--safe)' }} />
      </div>

      <div className="safe-zone-message">
        <h2>You're in your Safe Space</h2>
        <p>Take your time. There's no rush. Breathe with the guide below.</p>
      </div>

      <div className={`breathing-circle ${phase}`} ref={breatheRef}>
        <span className="breathing-text">{phaseText[phase]}</span>
      </div>

      <div style={{
        fontFamily: 'var(--font-display)',
        fontSize: '1.1rem',
        fontWeight: 600,
        color: 'rgba(0, 191, 165, 0.9)',
        fontVariantNumeric: 'tabular-nums',
        marginTop: 16,
      }}>
        {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
      </div>

      <div className="safe-zone-actions">
        <button className="safe-zone-btn safe-zone-resume" onClick={handleReturn}>
          Return to Session <HiOutlineArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
