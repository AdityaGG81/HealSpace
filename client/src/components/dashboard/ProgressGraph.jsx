import React, { useEffect, useRef, useState } from 'react';
import { Chart, registerables } from 'chart.js';
import {
  HiOutlineChartBar,
  HiOutlineXMark,
  HiOutlinePresentationChartLine,
} from 'react-icons/hi2';
import { HiOutlineArrowTrendingDown, HiOutlineArrowTrendingUp } from 'react-icons/hi2';

Chart.register(...registerables);

const LEVEL_COLOR = { LOW: '#00E676', MEDIUM: '#FFB300', HIGH: '#FF3D00' };
const SCENARIO_LABELS = { crowd: 'Crowds', traffic: 'Traffic', noise: 'Noise' };

const CHART_OPTS_BASE = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: 'rgba(10,10,30,0.95)',
      titleColor: '#EAEAFF',
      bodyColor: '#EAEAFF',
      borderColor: 'rgba(108,99,255,0.3)',
      borderWidth: 1,
      padding: 12,
      cornerRadius: 8,
    },
  },
  scales: {
    x: {
      grid: { color: 'rgba(255,255,255,0.04)' },
      ticks: { color: 'rgba(234,234,255,0.5)', font: { size: 11 } },
      title: { display: true, text: 'Session', color: 'rgba(234,234,255,0.4)' },
    },
    y: {
      min: 0, max: 100,
      grid: { color: 'rgba(255,255,255,0.04)' },
      ticks: { color: 'rgba(234,234,255,0.5)', font: { size: 11 } },
      title: { display: true, text: 'Stress %', color: 'rgba(234,234,255,0.4)' },
    },
  },
};

export default function ProgressGraph({ user }) {
  const avgRef = useRef(null);
  const peakRef = useRef(null);
  const deepRef = useRef(null);
  const avgChart = useRef(null);
  const peakChart = useRef(null);
  const deepChart = useRef(null);
  const [selected, setSelected] = useState(null);

  const sessions = user.sessions ?? [];

  // Avg + Peak charts
  useEffect(() => {
    if (!avgRef.current || sessions.length === 0) return;

    const labels = sessions.map((_, i) => `#${i + 1}`);
    const avgData = sessions.map(s => s.avgStress);
    const peakData = sessions.map(s => s.peakStress);
    const pointColors = sessions.map(s => LEVEL_COLOR[s.finalLevel]);

    const clickHandler = (_, elements) => {
      if (elements.length > 0) setSelected(p => p === elements[0].index ? null : elements[0].index);
    };

    avgChart.current?.destroy();
    const avgCtx = avgRef.current.getContext('2d');
    const avgGrad = avgCtx.createLinearGradient(0, 0, 0, 220);
    avgGrad.addColorStop(0, 'rgba(108,99,255,0.35)');
    avgGrad.addColorStop(1, 'rgba(108,99,255,0.02)');

    avgChart.current = new Chart(avgCtx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          data: avgData,
          borderColor: '#6C63FF',
          backgroundColor: avgGrad,
          borderWidth: 2.5,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: pointColors,
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          pointRadius: 6,
          pointHoverRadius: 9,
        }],
      },
      options: {
        ...CHART_OPTS_BASE,
        onClick: clickHandler,
        plugins: {
          ...CHART_OPTS_BASE.plugins,
          tooltip: {
            ...CHART_OPTS_BASE.plugins.tooltip,
            callbacks: {
              title: items => `Session ${items[0].label}`,
              afterLabel: item => `${SCENARIO_LABELS[sessions[item.dataIndex]?.scenario]} · ${sessions[item.dataIndex]?.finalLevel}`,
            },
          },
        },
      },
    });

    peakChart.current?.destroy();
    const peakCtx = peakRef.current.getContext('2d');
    peakChart.current = new Chart(peakCtx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          data: peakData,
          backgroundColor: pointColors.map(c => c + 'AA'),
          borderColor: pointColors,
          borderWidth: 2,
          borderRadius: 6,
        }],
      },
      options: { ...CHART_OPTS_BASE, onClick: clickHandler },
    });

    return () => { avgChart.current?.destroy(); peakChart.current?.destroy(); };
  }, [user.id, sessions.length]);

  // Deep dive
  useEffect(() => {
    deepChart.current?.destroy();
    deepChart.current = null;
    if (selected === null || !deepRef.current) return;

    const s = sessions[selected];
    if (!s?.stressProgression?.length) return;

    const labels = s.stressProgression.map(p => {
      const m = Math.floor(p.time / 60), sec = Math.floor(p.time % 60);
      return `${m}:${String(sec).padStart(2, '0')}`;
    });

    const ctx = deepRef.current.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 200);
    grad.addColorStop(0, 'rgba(0,217,255,0.3)');
    grad.addColorStop(1, 'rgba(0,217,255,0.02)');

    deepChart.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          data: s.stressProgression.map(p => p.score),
          borderColor: '#00D9FF',
          backgroundColor: grad,
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 3,
          pointHoverRadius: 6,
          pointBackgroundColor: '#00D9FF',
        }],
      },
      options: {
        ...CHART_OPTS_BASE,
        plugins: {
          ...CHART_OPTS_BASE.plugins,
          tooltip: { ...CHART_OPTS_BASE.plugins.tooltip, callbacks: { label: c => `Stress: ${c.raw}%` } },
        },
      },
    });

    return () => { deepChart.current?.destroy(); };
  }, [selected]);

  if (sessions.length === 0) {
    return (
      <div className="card db-empty" style={{ textAlign: 'center', padding: 60 }}>
        <HiOutlinePresentationChartLine size={48} style={{ color: 'var(--text-muted)', marginBottom: 16 }} />
        <h3>No sessions yet</h3>
        <p style={{ color: 'var(--text-muted)' }}>Complete your first therapy session to see progress graphs.</p>
      </div>
    );
  }

  const avgStressAll = Math.round(sessions.reduce((a, s) => a + s.avgStress, 0) / sessions.length);
  const latestAvg = sessions.at(-1)?.avgStress ?? 0;
  const prevAvg = sessions.at(-2)?.avgStress ?? latestAvg;
  const trend = latestAvg - prevAvg;

  return (
    <div className="db-progress">
      {/* Trend banner */}
      <div className="db-trend-banner card">
        <div className="db-trend-item">
          <div className="db-trend-val" style={{ color: 'var(--primary-light)' }}>{sessions.length}</div>
          <div className="db-trend-label">Sessions completed</div>
        </div>
        <div className="db-trend-divider" />
        <div className="db-trend-item">
          <div className="db-trend-val" style={{ color: avgStressAll > 60 ? '#FF3D00' : avgStressAll > 30 ? '#FFB300' : '#00E676' }}>
            {avgStressAll}%
          </div>
          <div className="db-trend-label">All-time avg stress</div>
        </div>
        <div className="db-trend-divider" />
        <div className="db-trend-item">
          <div className="db-trend-val" style={{ color: trend < 0 ? '#00E676' : trend > 0 ? '#FF3D00' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
            {trend < 0
              ? <><HiOutlineArrowTrendingDown size={20} /> {Math.abs(trend)}%</>
              : trend > 0
                ? <><HiOutlineArrowTrendingUp size={20} /> {trend}%</>
                : 'Stable'}
          </div>
          <div className="db-trend-label">Trend (last vs prev)</div>
        </div>
        <div className="db-trend-divider" />
        <div className="db-trend-item">
          <div className="db-trend-val" style={{ color: user.color }}>{user.adaptiveProfile?.progressScore ?? 0}%</div>
          <div className="db-trend-label">Recovery score</div>
        </div>
      </div>

      {/* Avg stress */}
      <div className="card">
        <h3 className="db-section-title">
          <HiOutlinePresentationChartLine size={18} />
          Average Stress Per Session
        </h3>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 12 }}>
          Click a session point to see its full stress timeline below
        </p>
        <div style={{ height: 220 }}><canvas ref={avgRef} /></div>
        <div className="db-chart-legend">
          <span style={{ color: '#00E676' }}>● LOW</span>
          <span style={{ color: '#FFB300' }}>● MEDIUM</span>
          <span style={{ color: '#FF3D00' }}>● HIGH</span>
          <span style={{ color: 'var(--text-muted)', marginLeft: 16, fontSize: '0.78rem' }}>
            Point colour = final stress level
          </span>
        </div>
      </div>

      {/* Peak stress */}
      <div className="card">
        <h3 className="db-section-title">
          <HiOutlineChartBar size={18} />
          Peak Stress Per Session
        </h3>
        <div style={{ height: 200 }}><canvas ref={peakRef} /></div>
      </div>

      {/* Deep dive */}
      {selected !== null && (
        <div className="card db-deep-card">
          <div className="db-deep-header">
            <h3 className="db-section-title">
              Session #{selected + 1} — Stress Timeline
            </h3>
            <button className="db-close-btn" onClick={() => setSelected(null)} aria-label="Close">
              <HiOutlineXMark size={16} />
            </button>
          </div>
          <div className="db-deep-meta">
            {new Date(sessions[selected].date).toLocaleDateString('en-US', {
              weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
            })}
            {' · '}{SCENARIO_LABELS[sessions[selected].scenario]}
            {' · '}Avg {sessions[selected].avgStress}% · Peak {sessions[selected].peakStress}%
          </div>
          <div style={{ height: 200 }}><canvas ref={deepRef} /></div>
          {sessions[selected].journalEntry && (
            <blockquote className="db-journal-entry" style={{ marginTop: 16, fontSize: '0.875rem' }}>
              "{sessions[selected].journalEntry}"
            </blockquote>
          )}
        </div>
      )}
    </div>
  );
}
