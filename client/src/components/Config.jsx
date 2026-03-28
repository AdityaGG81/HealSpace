import React from 'react';
import {
  HiOutlineArrowLeft,
  HiOutlinePlay,
  HiOutlineShieldCheck,
  HiOutlineCog6Tooth,
} from 'react-icons/hi2';
import { useApp } from '../context/AppContext.jsx';

const ENV_META = {
  crowd:   { label: 'Urban Crowd',      desc: 'A busy city square with pedestrians and activity' },
  traffic: { label: 'Traffic Scene',    desc: 'An intersection with vehicles and movement' },
  noise:   { label: 'Noise Environment',desc: 'A space with varying sound sources and intensity' },
};

const DURATIONS = [1, 2, 3, 5, 8, 10];
const intensityLabel = v => v < 33 ? 'Low' : v < 66 ? 'Medium' : 'High';

export default function Config() {
  const { state, navigate, updateConfig } = useApp();
  const { config, assessment } = state;
  const env = ENV_META[config.environment] ?? ENV_META.crowd;

  return (
    <div className="config-page page-enter">
      <div className="landing-bg" />
      <div className="landing-grid" />
      <div className="config-container">

        <button className="btn btn-secondary btn-sm" onClick={() => navigate('assessment')} style={{ marginBottom: 24 }}>
          <HiOutlineArrowLeft size={16} /> Back to Assessment
        </button>

        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <span className="section-label">
            <HiOutlineCog6Tooth size={14} style={{ display: 'inline', marginRight: 6 }} />
            Session Configuration
          </span>
          <h1 className="heading-lg" style={{ marginTop: 8 }}>Your Therapy Session</h1>
          <p className="text-body" style={{ marginTop: 8 }}>Review and adjust your session parameters before entering.</p>
        </div>

        {/* Summary */}
        <div className="card config-summary">
          <h3 className="heading-sm" style={{ marginBottom: 16 }}>Session Overview</h3>
          {[
            { label: 'Environment',        value: env.label },
            { label: 'Description',        value: env.desc,            small: true },
            { label: 'Trigger Sensitivity',value: `${assessment.sensitivity}% — ${intensityLabel(assessment.sensitivity)}` },
            { label: 'Trauma Category',    value: assessment.traumaType || 'Not specified', cap: true },
            { label: 'Duration',           value: `${config.duration} minutes` },
          ].map(item => (
            <div className="config-item" key={item.label}>
              <span className="config-label">{item.label}</span>
              <span
                className="config-value"
                style={{
                  fontSize: item.small ? '0.9rem' : undefined,
                  fontWeight: item.small ? 400 : undefined,
                  color: item.small ? 'var(--text-secondary)' : undefined,
                  textTransform: item.cap ? 'capitalize' : undefined,
                }}
              >
                {item.value}
              </span>
            </div>
          ))}
        </div>

        {/* Fine-tune */}
        <div className="card config-adjust">
          <h3 className="heading-sm" style={{ marginBottom: 20 }}>Fine-tune Parameters</h3>

          <div style={{ marginBottom: 24 }}>
            <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
              Starting Intensity
            </label>
            <div className="slider-container" style={{ marginBottom: 0 }}>
              <div className="slider-labels">
                <span>Gentle</span><span>Moderate</span><span>Challenging</span>
              </div>
              <input
                type="range" className="slider-input" min="0" max="100"
                value={config.intensity}
                onChange={e => updateConfig({ intensity: parseInt(e.target.value) })}
              />
              <div className="slider-value">{config.intensity}% — {intensityLabel(config.intensity)}</div>
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
              Session Duration
            </label>
            <div className="duration-pills">
              {DURATIONS.map(d => (
                <button
                  key={d}
                  className={`duration-pill ${config.duration === d ? 'selected' : ''}`}
                  onClick={() => updateConfig({ duration: d })}
                >
                  {d} min
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Safety notice */}
        <div className="card" style={{ marginTop: 24, borderColor: 'rgba(0,191,165,0.3)', background: 'rgba(0,191,165,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
            <HiOutlineShieldCheck size={24} style={{ color: '#00BFA5', flexShrink: 0, marginTop: 2 }} />
            <div>
              <h4 style={{ fontWeight: 600, color: '#00BFA5', marginBottom: 4 }}>Safety First</h4>
              <p className="text-small">
                A <strong style={{ color: '#FF6E40' }}>SAFE MODE</strong> button is always visible during therapy.
                Press it anytime to exit to a calming environment. You are always in control.
              </p>
            </div>
          </div>
        </div>

        {/* Single start button */}
        <div className="config-actions" style={{ marginTop: 32 }}>
          <button className="btn btn-accent btn-lg" onClick={() => navigate('therapy')}>
            <HiOutlinePlay size={18} />
            Start Therapy Session
          </button>
        </div>
      </div>
    </div>
  );
}
