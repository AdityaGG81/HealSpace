import React, { useState } from 'react';
import {
  HiOutlineArrowLeft,
  HiOutlineArrowRight,
  HiOutlineCheckCircle,
  HiOutlineWrenchScrewdriver,
  HiOutlineBolt,
  HiOutlineCalendarDays,
  HiOutlinePencilSquare,
} from 'react-icons/hi2';
import { useApp } from '../context/AppContext.jsx';

const TECHNIQUES = [
  { val: 'breathing',          label: 'Breathing exercises' },
  { val: 'grounding',          label: 'Grounding (5-4-3-2-1)' },
  { val: 'cognitive_reframing',label: 'Cognitive reframing' },
  { val: 'mindfulness',        label: 'Mindfulness / body scan' },
  { val: 'none',               label: 'None this session' },
];

const TRIGGER_MOMENTS = [
  { val: 'none',           label: 'No specific moment' },
  { val: 'loud_horns',     label: 'Loud horns / alarm' },
  { val: 'sudden_braking', label: 'Sudden braking / movement' },
  { val: 'crowd_surge',    label: 'Crowd surge / pressure' },
  { val: 'loud_chanting',  label: 'Loud chanting / shouting' },
  { val: 'rumbling_bass',  label: 'Rumbling / bass sounds' },
  { val: 'family_sounds',  label: 'Familiar emotional sounds' },
  { val: 'other',          label: 'Other / not sure' },
];

const READINESS_LABELS = {
  1: 'Not ready yet', 2: 'Maybe next week',
  3: 'Yes, soon', 4: 'Definitely', 5: 'Increase intensity!',
};

export default function PostSessionReflection() {
  const { saveSessionToUser, navigate } = useApp();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    journalEntry: '',
    managementTechnique: '',
    triggerMoment: '',
    readinessNextSession: 3,
  });

  const set = (key, val) => setForm(p => ({ ...p, [key]: val }));

  const handleFinish = async () => {
    await saveSessionToUser(form);
    navigate('dashboard');
  };

  const handleSkip = async () => {
    await saveSessionToUser(form);
    navigate('dashboard');
  };

  const canNext0 = form.journalEntry.trim().length > 0;
  const canNext1 = form.managementTechnique !== '';
  const canFinish = form.triggerMoment !== '';

  const STEPS = [
    {
      Icon: HiOutlinePencilSquare,
      question: 'How did this session feel for you?',
      hint: 'Write freely — what emotions came up, what helped, what was hard...',
    },
    {
      Icon: HiOutlineWrenchScrewdriver,
      question: 'Which coping technique did you use?',
    },
    {
      Icon: HiOutlineBolt,
      question: 'What triggered the most stress?',
    },
  ];

  return (
    <div className="reflection-overlay">
      <div className="reflection-modal">
        <div className="reflection-header">
          <span className="reflection-badge">
            <HiOutlineCheckCircle size={14} />
            Session Reflection
          </span>
          <h2>Great work! Take a moment to reflect.</h2>
          <p>Your answers help us personalise your next session.</p>
          <div className="reflection-progress">
            {[0, 1, 2].map(i => (
              <div key={i} className={`reflection-pip ${i <= step ? 'active' : ''}`} />
            ))}
          </div>
        </div>

        {/* Step 0 — Journal */}
        {step === 0 && (
          <div className="reflection-step">
            <label className="reflection-label">
              <HiOutlinePencilSquare size={18} style={{ display: 'inline', marginRight: 6 }} />
              {STEPS[0].question}
            </label>
            <textarea
              className="reflection-textarea"
              placeholder={STEPS[0].hint}
              rows={5}
              value={form.journalEntry}
              onChange={e => set('journalEntry', e.target.value)}
              maxLength={500}
            />
            <p className="reflection-hint">{form.journalEntry.length}/500</p>
          </div>
        )}

        {/* Step 1 — Coping technique */}
        {step === 1 && (
          <div className="reflection-step">
            <label className="reflection-label">
              <HiOutlineWrenchScrewdriver size={18} style={{ display: 'inline', marginRight: 6 }} />
              {STEPS[1].question}
            </label>
            <div className="reflection-options">
              {TECHNIQUES.map(t => (
                <button
                  key={t.val}
                  className={`reflection-option ${form.managementTechnique === t.val ? 'selected' : ''}`}
                  onClick={() => set('managementTechnique', t.val)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2 — Trigger + readiness */}
        {step === 2 && (
          <div className="reflection-step">
            <label className="reflection-label">
              <HiOutlineBolt size={18} style={{ display: 'inline', marginRight: 6 }} />
              {STEPS[2].question}
            </label>
            <div className="reflection-options">
              {TRIGGER_MOMENTS.map(t => (
                <button
                  key={t.val}
                  className={`reflection-option ${form.triggerMoment === t.val ? 'selected' : ''}`}
                  onClick={() => set('triggerMoment', t.val)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <label className="reflection-label" style={{ marginTop: 24 }}>
              <HiOutlineCalendarDays size={18} style={{ display: 'inline', marginRight: 6 }} />
              Ready for your next session?
            </label>
            <div className="readiness-slider-container">
              <input
                type="range"
                className="slider-input"
                min={1} max={5}
                value={form.readinessNextSession}
                onChange={e => set('readinessNextSession', parseInt(e.target.value))}
              />
              <div className="readiness-value">
                {form.readinessNextSession} / 5 — {READINESS_LABELS[form.readinessNextSession]}
              </div>
            </div>
          </div>
        )}

        <div className="reflection-actions">
          {step > 0 && (
            <button className="btn btn-secondary" onClick={() => setStep(s => s - 1)}>
              <HiOutlineArrowLeft size={16} /> Back
            </button>
          )}
          {step < 2 ? (
            <button
              className="btn btn-primary"
              disabled={step === 0 ? !canNext0 : !canNext1}
              onClick={() => setStep(s => s + 1)}
            >
              Next <HiOutlineArrowRight size={16} />
            </button>
          ) : (
            <button className="btn btn-accent btn-lg" disabled={!canFinish} onClick={handleFinish}>
              Save &amp; View Dashboard <HiOutlineArrowRight size={16} />
            </button>
          )}
        </div>

        <button className="reflection-skip" onClick={handleSkip}>
          Skip for now
        </button>
      </div>
    </div>
  );
}
