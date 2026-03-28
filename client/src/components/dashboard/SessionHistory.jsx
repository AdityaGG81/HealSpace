import React, { useState } from 'react';
import {
  HiOutlineChevronDown,
  HiOutlineChevronUp,
  HiOutlinePencilSquare,
  HiOutlineWrenchScrewdriver,
  HiOutlineBolt,
  HiOutlineCalendarDays,
  HiOutlineAdjustmentsHorizontal,
} from 'react-icons/hi2';

const SCENARIO_LABELS = { crowd: 'Crowds', traffic: 'Traffic', noise: 'Noise' };
const LEVEL_COLOR = {
  LOW: 'var(--stress-low)',
  MEDIUM: 'var(--stress-medium)',
  HIGH: 'var(--stress-high)',
};

function formatDuration(secs) {
  const m = Math.floor(secs / 60), s = Math.floor(secs % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export default function SessionHistory({ user }) {
  const [expanded, setExpanded] = useState(null);
  const sessions = [...(user.sessions ?? [])].reverse();

  const totalTime = sessions.reduce((a, s) => a + s.duration, 0);
  const avgStress = sessions.length
    ? Math.round(sessions.reduce((a, s) => a + s.avgStress, 0) / sessions.length)
    : 0;
  const totalSafeZone = sessions.reduce((a, s) => a + s.safeZoneUses, 0);

  return (
    <div className="db-history">
      <div className="card" style={{ overflow: 'hidden' }}>
        {/* Table header */}
        <div className="db-table-header">
          <div className="db-th">Date</div>
          <div className="db-th">Scenario</div>
          <div className="db-th">Duration</div>
          <div className="db-th">Avg Stress</div>
          <div className="db-th">Peak</div>
          <div className="db-th">Level</div>
          <div className="db-th">Safe Zone</div>
          <div className="db-th" />
        </div>

        {sessions.length === 0 ? (
          <div className="db-empty">No sessions recorded yet.</div>
        ) : (
          sessions.map(s => (
            <React.Fragment key={s.id}>
              <div className={`db-table-row ${expanded === s.id ? 'expanded' : ''}`}>
                <div className="db-td">
                  <div>{new Date(s.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    {new Date(s.date).getFullYear()}
                  </div>
                </div>
                <div className="db-td">{SCENARIO_LABELS[s.scenario] ?? s.scenario}</div>
                <div className="db-td">{formatDuration(s.duration)}</div>
                <div className="db-td">
                  <span style={{ color: LEVEL_COLOR[s.finalLevel], fontWeight: 600 }}>{s.avgStress}%</span>
                </div>
                <div className="db-td" style={{ color: 'var(--stress-high)' }}>{s.peakStress}%</div>
                <div className="db-td">
                  <span
                    className="db-stress-badge"
                    style={{ color: LEVEL_COLOR[s.finalLevel], background: `${LEVEL_COLOR[s.finalLevel]}18` }}
                  >
                    {s.finalLevel}
                  </span>
                </div>
                <div className="db-td">{s.safeZoneUses}</div>
                <div className="db-td">
                  <button
                    className="db-expand-btn"
                    onClick={() => setExpanded(expanded === s.id ? null : s.id)}
                    aria-label="Toggle details"
                  >
                    {expanded === s.id
                      ? <HiOutlineChevronUp size={14} />
                      : <HiOutlineChevronDown size={14} />}
                  </button>
                </div>
              </div>

              {expanded === s.id && (
                <div className="db-session-detail">
                  <div className="db-detail-grid">
                    {s.journalEntry && (
                      <div className="db-detail-block" style={{ gridColumn: '1 / -1' }}>
                        <div className="db-detail-label">
                          <HiOutlinePencilSquare size={13} style={{ display: 'inline', marginRight: 4 }} />
                          Journal Entry
                        </div>
                        <blockquote className="db-journal-entry" style={{ fontSize: '0.9rem' }}>
                          "{s.journalEntry}"
                        </blockquote>
                      </div>
                    )}
                    {s.reflectionAnswers?.managementTechnique && (
                      <div className="db-detail-block">
                        <div className="db-detail-label">
                          <HiOutlineWrenchScrewdriver size={13} style={{ display: 'inline', marginRight: 4 }} />
                          Coping Technique
                        </div>
                        <div className="db-detail-value">
                          {s.reflectionAnswers.managementTechnique.replace(/_/g, ' ')}
                        </div>
                      </div>
                    )}
                    {s.reflectionAnswers?.triggerMoment && s.reflectionAnswers.triggerMoment !== 'none' && (
                      <div className="db-detail-block">
                        <div className="db-detail-label">
                          <HiOutlineBolt size={13} style={{ display: 'inline', marginRight: 4 }} />
                          Peak Trigger
                        </div>
                        <div className="db-detail-value">
                          {s.reflectionAnswers.triggerMoment.replace(/_/g, ' ')}
                        </div>
                      </div>
                    )}
                    {s.reflectionAnswers?.readinessNextSession && (
                      <div className="db-detail-block">
                        <div className="db-detail-label">
                          <HiOutlineCalendarDays size={13} style={{ display: 'inline', marginRight: 4 }} />
                          Readiness (next)
                        </div>
                        <div className="db-detail-value" style={{ color: 'var(--accent)' }}>
                          {s.reflectionAnswers.readinessNextSession} / 5
                        </div>
                      </div>
                    )}
                    <div className="db-detail-block">
                      <div className="db-detail-label">
                        <HiOutlineAdjustmentsHorizontal size={13} style={{ display: 'inline', marginRight: 4 }} />
                        Intensity Used
                      </div>
                      <div className="db-detail-value">{s.intensity}%</div>
                    </div>
                  </div>
                </div>
              )}
            </React.Fragment>
          ))
        )}
      </div>

      {/* Summary row */}
      {sessions.length > 0 && (
        <div className="card">
          <div className="db-summary-row">
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total sessions</div>
              <div style={{ fontWeight: 800, fontSize: '1.6rem', color: 'var(--primary-light)' }}>
                {sessions.length}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total therapy time</div>
              <div style={{ fontWeight: 800, fontSize: '1.6rem', color: 'var(--accent)' }}>
                {formatDuration(totalTime)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Avg stress (all)</div>
              <div style={{ fontWeight: 800, fontSize: '1.6rem', color: 'var(--stress-medium)' }}>
                {avgStress}%
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total safe zone uses</div>
              <div style={{ fontWeight: 800, fontSize: '1.6rem', color: 'var(--safe)' }}>
                {totalSafeZone}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
