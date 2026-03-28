import React, { useState } from 'react';
import {
  HiOutlineArrowLeft, HiOutlineArrowRight,
  HiOutlineUsers, HiOutlineTruck, HiOutlineSpeakerWave,
  HiOutlineExclamationTriangle, HiOutlineHeart,
  HiOutlineBolt, HiOutlineBeaker, HiOutlineEllipsisHorizontal,
} from 'react-icons/hi2';
import { useApp } from '../context/AppContext.jsx';

const STEPS = [
  { id: 'trigger',     title: 'What triggers your anxiety?',          subtitle: 'Select the environment that feels most challenging for you.' },
  { id: 'sensitivity', title: 'How sensitive are you to this trigger?', subtitle: 'This calibrates therapy intensity to your comfort level.' },
  { id: 'trauma',      title: 'Nature of your experience',             subtitle: 'Select the category that best describes your situation. This stays completely private.' },
  { id: 'duration',    title: 'Preferred session duration',            subtitle: 'Shorter sessions work great for beginners. You can always extend later.' },
  { id: 'comfort',     title: 'Current comfort level',                 subtitle: 'How comfortable do you feel right now, on a general scale?' },
];

const TRIGGERS = [
  { val: 'crowd',   Icon: HiOutlineUsers,       label: 'Crowds',  desc: 'Busy places, gatherings, public spaces' },
  { val: 'traffic', Icon: HiOutlineTruck,        label: 'Traffic', desc: 'Roads, vehicles, driving situations' },
  { val: 'noise',   Icon: HiOutlineSpeakerWave,  label: 'Noise',   desc: 'Loud sounds, sudden noises, chaos' },
];

const TRAUMAS = [
  { val: 'accident', Icon: HiOutlineTruck,               label: 'Accident or Injury',  desc: 'Vehicle, workplace, or physical' },
  { val: 'violence', Icon: HiOutlineExclamationTriangle,  label: 'Violent Experience',  desc: 'Assault, conflict, or threat' },
  { val: 'loss',     Icon: HiOutlineHeart,                label: 'Sudden Loss',         desc: 'Unexpected loss of a loved one' },
  { val: 'disaster', Icon: HiOutlineBolt,            label: 'Natural Disaster',    desc: 'Earthquake, flood, or fire' },
  { val: 'medical',  Icon: HiOutlineBeaker,               label: 'Medical Trauma',      desc: 'Hospitalisation or diagnosis' },
  { val: 'other',    Icon: HiOutlineEllipsisHorizontal,   label: 'Other',               desc: 'Prefer not to specify' },
];

const DURATIONS = [2, 3, 5, 8, 10];

const sensitivityLabel = v => v < 33 ? 'Low Sensitivity' : v < 66 ? 'Medium Sensitivity' : 'High Sensitivity';
const comfortLabel     = v => v < 33 ? 'Uneasy' : v < 66 ? 'Neutral' : 'Comfortable';

export default function Assessment() {
  const { state, navigate, updateAssessment, updateConfig } = useApp();
  const { assessment } = state;
  const [step, setStep] = useState(0);
  const [shaking, setShaking] = useState(false);

  const shake = () => { setShaking(true); setTimeout(() => setShaking(false), 500); };

  const handleNext = () => {
    if (step === 0 && !assessment.triggerType) { shake(); return; }
    if (step === 2 && !assessment.traumaType)  { shake(); return; }

    if (step < STEPS.length - 1) {
      setStep(s => s + 1);
    } else {
      updateConfig({
        environment: assessment.triggerType,
        intensity: assessment.sensitivity,
        duration: assessment.sessionDuration,
      });
      navigate('config');
    }
  };

  const handleBack = () => {
    if (step === 0) navigate('landing');
    else setStep(s => s - 1);
  };

  return (
    <div className="assessment page-enter">
      <div className="landing-bg" />
      <div className="landing-grid" />
      <div className="assessment-container">

        <button className="btn btn-secondary btn-sm" onClick={handleBack} style={{ marginBottom: 24 }}>
          <HiOutlineArrowLeft size={16} />
          {step === 0 ? 'Back to Home' : 'Previous'}
        </button>

        <div className="assessment-progress">
          {STEPS.map((_, i) => (
            <div key={i} className={`assessment-progress-dot ${i < step ? 'completed' : ''} ${i === step ? 'active' : ''}`} />
          ))}
        </div>

        {/* Step 0 — Trigger */}
        {step === 0 && (
          <div className="assessment-step active">
            <h2>{STEPS[0].title}</h2>
            <p>{STEPS[0].subtitle}</p>
            <div className="option-grid">
              {TRIGGERS.map(({ val, Icon, label, desc }) => (
                <div
                  key={val}
                  role="button"
                  tabIndex={0}
                  className={`option-card ${assessment.triggerType === val ? 'selected' : ''}`}
                  onClick={() => updateAssessment({ triggerType: val })}
                  onKeyDown={e => e.key === 'Enter' && updateAssessment({ triggerType: val })}
                >
                  <div className="option-card-icon"><Icon size={32} /></div>
                  <div className="option-card-title">{label}</div>
                  <div className="option-card-desc">{desc}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 1 — Sensitivity */}
        {step === 1 && (
          <div className="assessment-step active">
            <h2>{STEPS[1].title}</h2>
            <p>{STEPS[1].subtitle}</p>
            <div className="slider-container">
              <div className="slider-labels">
                <span>Low</span><span>Medium</span><span>High</span>
              </div>
              <input
                type="range" className="slider-input" min="0" max="100"
                value={assessment.sensitivity}
                onChange={e => updateAssessment({ sensitivity: parseInt(e.target.value) })}
              />
              <div className="slider-value">{assessment.sensitivity}% — {sensitivityLabel(assessment.sensitivity)}</div>
            </div>
          </div>
        )}

        {/* Step 2 — Trauma type */}
        {step === 2 && (
          <div className="assessment-step active">
            <h2>{STEPS[2].title}</h2>
            <p>{STEPS[2].subtitle}</p>
            <div className="option-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
              {TRAUMAS.map(({ val, Icon, label, desc }) => (
                <div
                  key={val}
                  role="button"
                  tabIndex={0}
                  className={`option-card ${assessment.traumaType === val ? 'selected' : ''}`}
                  onClick={() => updateAssessment({ traumaType: val })}
                  onKeyDown={e => e.key === 'Enter' && updateAssessment({ traumaType: val })}
                >
                  <div className="option-card-icon"><Icon size={28} /></div>
                  <div className="option-card-title">{label}</div>
                  <div className="option-card-desc">{desc}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 3 — Duration */}
        {step === 3 && (
          <div className="assessment-step active">
            <h2>{STEPS[3].title}</h2>
            <p>{STEPS[3].subtitle}</p>
            <div className="duration-pills">
              {DURATIONS.map(d => (
                <button
                  key={d}
                  className={`duration-pill ${assessment.sessionDuration === d ? 'selected' : ''}`}
                  onClick={() => updateAssessment({ sessionDuration: d })}
                >
                  {d} min
                </button>
              ))}
            </div>
            <p className="text-small text-muted" style={{ marginTop: 12 }}>
              Recommended for first sessions: 3–5 minutes
            </p>
          </div>
        )}

        {/* Step 4 — Comfort */}
        {step === 4 && (
          <div className="assessment-step active">
            <h2>{STEPS[4].title}</h2>
            <p>{STEPS[4].subtitle}</p>
            <div className="slider-container">
              <div className="slider-labels">
                <span>Uneasy</span><span>Neutral</span><span>Comfortable</span>
              </div>
              <input
                type="range" className="slider-input" min="0" max="100"
                value={assessment.comfortLevel}
                onChange={e => updateAssessment({ comfortLevel: parseInt(e.target.value) })}
                style={{ background: 'linear-gradient(90deg, #FF6E40, #FFB300, #00E676)' }}
              />
              <div className="slider-value">{comfortLabel(assessment.comfortLevel)}</div>
            </div>
          </div>
        )}

        {/* Nav */}
        <div className="assessment-nav">
          <div style={{ visibility: 'hidden' }} />
          <button
            className="btn btn-primary"
            onClick={handleNext}
            style={shaking ? { animation: 'shake 0.4s ease' } : {}}
          >
            {step === STEPS.length - 1 ? 'Continue to Configuration' : 'Next'}
            <HiOutlineArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
