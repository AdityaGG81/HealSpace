import React from 'react';
import {
  HiOutlineClock,
  HiOutlineChartBar,
  HiOutlineShieldCheck,
  HiOutlineTrophy,
  HiOutlineCalendar,
  HiOutlineArrowTrendingUp,
  HiOutlinePencilSquare,
  HiOutlineUserCircle,
} from 'react-icons/hi2';

const SCENARIO_LABELS = { crowd: 'Crowds', traffic: 'Traffic', noise: 'Noise' };
const LEVEL_COLOR = {
  LOW: 'var(--stress-low)',
  MEDIUM: 'var(--stress-medium)',
  HIGH: 'var(--stress-high)',
};

function formatDuration(secs) {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function StatCard({ Icon, label, value, color }) {
  return (
    <div className="card db-stat-card">
      <Icon size={24} style={{ color, marginBottom: 8 }} />
      <div className="db-stat-value" style={{ color }}>{value}</div>
      <div className="db-stat-label">{label}</div>
    </div>
  );
}

export default function Overview({ user }) {
  if (!user) return null;

  const sessions = user.sessions ?? [];
  const totalSessions = sessions.length;
  const totalTime = sessions.reduce((a, s) => a + s.duration, 0);
  const avgStressAll = totalSessions
    ? Math.round(sessions.reduce((a, s) => a + s.avgStress, 0) / totalSessions)
    : 0;
  const safeZoneTotal = sessions.reduce((a, s) => a + s.safeZoneUses, 0);
  const recentSessions = sessions.slice(-3).reverse();
  const lastSession = sessions[sessions.length - 1];
  const progressScore = Math.round(user.adaptiveProfile?.progressScore ?? 0);

  const stressColor = avgStressAll > 60
    ? 'var(--stress-high)'
    : avgStressAll > 30
      ? 'var(--stress-medium)'
      : 'var(--stress-low)';

  return (
    <div className="db-overview">
      {/* Profile card */}
      <div className="card db-profile-card">
        <div className="db-profile-left">
          <div className="db-profile-avatar" style={{ background: user.color }}>
            {user.avatar}
          </div>
          <div className="db-profile-info">
            <h2 className="db-profile-name">{user.name}</h2>
            <div className="db-profile-tags">
              <span className="db-tag">{user.traumaType} trauma</span>
              <span className="db-tag">{SCENARIO_LABELS[user.triggerType] ?? user.triggerType}</span>
              <span className="db-tag">Age {user.age}</span>
              <span className="db-tag">
                Since {new Date(user.therapyStartDate).toLocaleDateString('en-US', {
                  month: 'short', year: 'numeric',
                })}
              </span>
            </div>
            {user.adaptiveProfile?.calmingTechniques?.length > 0 && (
              <div className="db-profile-techniques">
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Coping: </span>
                {user.adaptiveProfile.calmingTechniques.map(t => (
                  <span key={t} className="db-technique-tag">{t.replace(/_/g, ' ')}</span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recovery ring */}
        <div className="db-profile-right">
          <div className="db-recovery-ring">
            <svg width="90" height="90" viewBox="0 0 90 90">
              <circle cx="45" cy="45" r="38" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
              <circle
                cx="45" cy="45" r="38"
                fill="none"
                stroke={user.color}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 38}`}
                strokeDashoffset={`${2 * Math.PI * 38 * (1 - progressScore / 100)}`}
                transform="rotate(-90 45 45)"
                style={{ transition: 'stroke-dashoffset 1s ease' }}
              />
              <text x="45" y="50" textAnchor="middle" fill="white" fontSize="16" fontWeight="700">
                {progressScore}%
              </text>
            </svg>
            <div style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
              Recovery Score
            </div>
          </div>
        </div>
      </div>

      {/* Therapist note */}
      {user.therapistNotes && (
        <div className="card db-therapist-note">
          <div className="db-therapist-note-header">
            <HiOutlineUserCircle size={16} />
            <span>Therapist Notes</span>
          </div>
          <p>{user.therapistNotes}</p>
        </div>
      )}

      {/* Quick stats — NO extra buttons here */}
      <div className="db-stats-grid">
        <StatCard Icon={HiOutlineCalendar}         label="Total Sessions"  value={totalSessions}          color="var(--primary-light)" />
        <StatCard Icon={HiOutlineClock}            label="Total Time"      value={formatDuration(totalTime)} color="var(--accent)" />
        <StatCard Icon={HiOutlineChartBar}         label="Avg Stress"      value={`${avgStressAll}%`}     color={stressColor} />
        <StatCard Icon={HiOutlineShieldCheck}      label="Safe Zone Uses"  value={safeZoneTotal}          color="var(--safe)" />
        <StatCard Icon={HiOutlineTrophy}           label="Milestones"      value={user.milestones?.length ?? 0} color="#FFB300" />
        <StatCard Icon={HiOutlineArrowTrendingUp}  label="Progress"        value={`${progressScore}%`}   color={user.color} />
      </div>

      {/* Last session journal */}
      {lastSession?.journalEntry && (
        <div className="card db-journal-card">
          <h3 className="db-section-title">
            <HiOutlinePencilSquare size={18} />
            Last Session Journal
          </h3>
          <div className="db-journal-meta">
            {new Date(lastSession.date).toLocaleDateString('en-US', {
              weekday: 'long', month: 'long', day: 'numeric',
            })}
            {' · '}
            {SCENARIO_LABELS[lastSession.scenario] ?? lastSession.scenario}
          </div>
          <blockquote className="db-journal-entry">
            "{lastSession.journalEntry}"
          </blockquote>
          {lastSession.reflectionAnswers?.managementTechnique &&
            lastSession.reflectionAnswers.managementTechnique !== 'none' && (
              <div className="db-journal-footer">
                Technique used:{' '}
                <strong>{lastSession.reflectionAnswers.managementTechnique.replace(/_/g, ' ')}</strong>
              </div>
            )}
        </div>
      )}

      {/* Recent sessions list */}
      {recentSessions.length > 0 && (
        <div className="card">
          <h3 className="db-section-title">
            <HiOutlineClock size={18} />
            Recent Sessions
          </h3>
          <div className="db-recent-list">
            {recentSessions.map(s => (
              <div key={s.id} className="db-recent-item">
                <div className="db-recent-scenario">{SCENARIO_LABELS[s.scenario] ?? s.scenario}</div>
                <div className="db-recent-date">{new Date(s.date).toLocaleDateString()}</div>
                <div className="db-recent-duration">{formatDuration(s.duration)}</div>
                <div
                  className="db-stress-badge"
                  style={{ color: LEVEL_COLOR[s.finalLevel], background: `${LEVEL_COLOR[s.finalLevel]}18` }}
                >
                  {s.finalLevel}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Avg {s.avgStress}% stress
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
