import React from 'react';
import { HiOutlineLockClosed } from 'react-icons/hi2';
import { HiOutlineTrophy } from 'react-icons/hi2';

const ALL_MILESTONES = [
  { id: 'first_session',       icon: '🌱', title: 'First Step',         desc: 'Completed your very first therapy session.',                    color: '#00E676' },
  { id: 'five_sessions',       icon: '⭐', title: 'Committed',          desc: 'Completed 5 therapy sessions.',                                 color: '#FFB300' },
  { id: 'ten_sessions',        icon: '🌟', title: 'Dedicated',          desc: 'Reached 10 total sessions — remarkable consistency.',           color: '#FFD700' },
  { id: 'safe_zone_used',      icon: '🛡️', title: 'Self-Aware',         desc: 'Used the Safe Zone — showing great self-awareness.',            color: '#00BFA5' },
  { id: 'zero_safe_zone',      icon: '💪', title: 'Resilient',          desc: 'Completed a full session without needing the Safe Zone.',       color: '#6C63FF' },
  { id: 'low_stress_achieved', icon: '🟢', title: 'Calm Under Pressure', desc: 'Finished a session with a LOW final stress level.',            color: '#00E676' },
  { id: 'high_intensity',      icon: '🔥', title: 'Intensity Master',   desc: 'Completed a session at 70%+ intensity.',                       color: '#FF6E40' },
  { id: 'scenario_explorer',   icon: '🌍', title: 'Explorer',           desc: 'Tried therapy in at least 2 different environments.',           color: '#00D9FF' },
  { id: 'medium_achieved',     icon: '🟡', title: 'In the Zone',        desc: 'Reached the therapeutic stress zone (MEDIUM level).',          color: '#FFB300' },
];

export default function Milestones({ user }) {
  const earned = new Set((user.milestones ?? []).map(m => m.id));
  const earnedMap = Object.fromEntries((user.milestones ?? []).map(m => [m.id, m.unlockedAt]));

  const earnedList = ALL_MILESTONES.filter(m => earned.has(m.id));
  const lockedList = ALL_MILESTONES.filter(m => !earned.has(m.id));
  const pct = Math.round((earnedList.length / ALL_MILESTONES.length) * 100);

  return (
    <div className="db-milestones">
      {/* Earned */}
      <div className="card">
        <h3 className="db-section-title">
          <HiOutlineTrophy size={18} />
          Earned Milestones
          <span className="db-milestone-count">{earnedList.length}/{ALL_MILESTONES.length}</span>
        </h3>

        {earnedList.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', padding: '20px 0' }}>
            Complete your first session to earn milestones!
          </p>
        ) : (
          <div className="db-milestone-grid">
            {earnedList.map(m => (
              <div key={m.id} className="db-milestone-card earned">
                <div
                  className="db-milestone-icon"
                  style={{ background: `${m.color}22`, boxShadow: `0 0 20px ${m.color}33` }}
                >
                  {m.icon}
                </div>
                <div className="db-milestone-title" style={{ color: m.color }}>{m.title}</div>
                <div className="db-milestone-desc">{m.desc}</div>
                <div className="db-milestone-date">
                  Unlocked {new Date(earnedMap[m.id]).toLocaleDateString('en-US', {
                    month: 'short', day: 'numeric', year: 'numeric',
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Locked */}
      {lockedList.length > 0 && (
        <div className="card">
          <h3 className="db-section-title">
            <HiOutlineLockClosed size={18} />
            Milestones to Unlock
          </h3>
          <div className="db-milestone-grid">
            {lockedList.map(m => (
              <div key={m.id} className="db-milestone-card locked">
                <div className="db-milestone-icon db-milestone-locked-icon">{m.icon}</div>
                <div className="db-milestone-title">{m.title}</div>
                <div className="db-milestone-desc">{m.desc}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Overall progress bar */}
      <div className="card db-milestone-progress-card">
        <h3 className="db-section-title">Overall Achievement Progress</h3>
        <div className="db-milestone-bar-bg">
          <div className="db-milestone-bar-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="db-milestone-bar-label">
          {earnedList.length} of {ALL_MILESTONES.length} milestones unlocked ({pct}%)
        </div>
      </div>
    </div>
  );
}
