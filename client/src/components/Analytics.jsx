import React, { useEffect, useRef } from 'react';
import { Chart, registerables } from 'chart.js';
import {
  HiOutlineChartBar,
  HiOutlineClock,
  HiOutlineShieldCheck,
  HiOutlineArrowPath,
  HiOutlineGlobeAlt,
  HiOutlineHome,
  HiOutlineArrowTrendingUp,
} from 'react-icons/hi2';
import { useApp } from '../context/AppContext.jsx';

Chart.register(...registerables);

function buildSummary(analytics, config) {
  const dur = analytics.totalDuration || 0;
  const items = [];

  items.push({
    Icon: HiOutlineClock,
    color: 'rgba(108,99,255,0.15)',
    iconColor: 'var(--primary-light)',
    text: dur > 120
      ? `<strong>Strong endurance.</strong> You completed ${Math.floor(dur / 60)} minutes of exposure therapy. Longer sessions indicate growing resilience.`
      : `<strong>Session completed.</strong> You completed ${Math.floor(dur)} seconds of therapy. Even short sessions contribute to desensitization.`,
  });

  if (analytics.avgStress < 30) {
    items.push({ Icon: HiOutlineArrowTrendingUp, color: 'rgba(0,230,118,0.15)', iconColor: 'var(--stress-low)', text: `<strong>Low stress maintained.</strong> Your average stress was ${analytics.avgStress}%. Consider increasing intensity for greater therapeutic impact.` });
  } else if (analytics.avgStress < 60) {
    items.push({ Icon: HiOutlineArrowTrendingUp, color: 'rgba(255,179,0,0.15)', iconColor: 'var(--stress-medium)', text: `<strong>Moderate stress response.</strong> Average stress of ${analytics.avgStress}% indicates therapeutic-range exposure — the optimal zone for recovery.` });
  } else {
    items.push({ Icon: HiOutlineArrowTrendingUp, color: 'rgba(255,61,0,0.15)', iconColor: 'var(--stress-high)', text: `<strong>High stress detected.</strong> Average stress reached ${analytics.avgStress}%. Consider reducing intensity or using shorter sessions.` });
  }

  items.push({
    Icon: HiOutlineShieldCheck,
    color: 'rgba(0,191,165,0.15)',
    iconColor: 'var(--safe)',
    text: analytics.safeZoneActivations > 0
      ? `<strong>Safe zone used ${analytics.safeZoneActivations} time(s).</strong> Using the safe zone is a healthy coping strategy showing self-awareness.`
      : `<strong>No safe zone activations needed.</strong> You managed the entire session without needing to exit. This demonstrates strong coping capacity.`,
  });

  const envName = config.environment === 'crowd' ? 'Urban Crowd' : config.environment === 'traffic' ? 'Traffic' : 'Noise';
  items.push({ Icon: HiOutlineGlobeAlt, color: 'rgba(0,217,255,0.15)', iconColor: 'var(--accent)', text: `<strong>${envName} environment completed.</strong> Progressive exposure to varied scenarios builds broader resilience across different trigger types.` });

  return items;
}

const LEVEL_TEXT = {
  LOW: 'Your stress remained well-managed throughout the session. You may be ready for higher intensity exposure.',
  MEDIUM: 'You experienced moderate stress — the therapeutic sweet spot where brain rewiring occurs. Continue at this level.',
  HIGH: 'This session was challenging. Consider reducing intensity and building up gradually.',
};

export default function Analytics() {
  const { state, navigate, resetSession, updateConfig } = useApp();
  const { analytics, config } = state;
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  const duration = analytics.totalDuration || 0;
  const durationStr = `${Math.floor(duration / 60)}m ${Math.floor(duration % 60)}s`;
  const stressColor = analytics.finalStressLevel === 'LOW'
    ? 'var(--stress-low)'
    : analytics.finalStressLevel === 'MEDIUM'
      ? 'var(--stress-medium)'
      : 'var(--stress-high)';

  const summary = buildSummary(analytics, config);

  useEffect(() => {
    if (!chartRef.current) return;
    const data = analytics.stressProgression ?? [];
    const labels = data.map(d => {
      const m = Math.floor(d.time / 60), s = Math.floor(d.time % 60);
      return `${m}:${String(s).padStart(2, '0')}`;
    });

    chartInstance.current?.destroy();
    const ctx = chartRef.current.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 280);
    gradient.addColorStop(0, 'rgba(108,99,255,0.4)');
    gradient.addColorStop(1, 'rgba(108,99,255,0.02)');

    chartInstance.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels.length ? labels : ['0:00'],
        datasets: [{
          label: 'Stress Score',
          data: data.length ? data.map(d => d.score) : [0],
          borderColor: '#6C63FF',
          backgroundColor: gradient,
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#6C63FF',
          pointBorderColor: '#fff',
          pointBorderWidth: 1,
          pointRadius: 3,
          pointHoverRadius: 6,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(15,15,46,0.95)',
            titleColor: '#EAEAFF',
            bodyColor: '#EAEAFF',
            borderColor: 'rgba(108,99,255,0.3)',
            borderWidth: 1,
            padding: 12,
            cornerRadius: 8,
            callbacks: { label: c => `Stress: ${c.raw}%` },
          },
        },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: 'rgba(234,234,255,0.5)', font: { size: 11 } }, title: { display: true, text: 'Time', color: 'rgba(234,234,255,0.4)' } },
          y: { min: 0, max: 100, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: 'rgba(234,234,255,0.5)', font: { size: 11 } }, title: { display: true, text: 'Stress %', color: 'rgba(234,234,255,0.4)' } },
        },
      },
    });

    return () => chartInstance.current?.destroy();
  }, [analytics.stressProgression]);

  return (
    <div className="analytics page-enter">
      <div className="landing-bg" />
      <div className="landing-grid" />
      <div className="analytics-container">

        <div className="analytics-header">
          <span className="section-label">Session Complete</span>
          <h1>Therapy Session Report</h1>
          <p>Here's a detailed breakdown of your session performance and progress.</p>
        </div>

        <div className="analytics-stats">
          {[
            { label: 'Session Duration', value: durationStr, color: 'var(--primary-light)' },
            { label: 'Average Stress',   value: `${analytics.avgStress || 0}%`, color: stressColor },
            { label: 'Peak Stress',      value: `${analytics.maxStress || 0}%`, color: 'var(--stress-high)' },
            { label: 'Safe Zone Uses',   value: analytics.safeZoneActivations || 0, color: 'var(--safe)' },
          ].map(s => (
            <div key={s.label} className="card analytics-stat">
              <div className="analytics-stat-value" style={{ color: s.color }}>{s.value}</div>
              <div className="analytics-stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="card analytics-chart-card">
          <h3>Stress Progression Over Time</h3>
          <div className="analytics-chart-container"><canvas ref={chartRef} /></div>
        </div>

        <div className="card analytics-summary">
          <h3>Behavioural Summary</h3>
          <div className="summary-items">
            {summary.map((item, i) => (
              <div className="summary-item" key={i}>
                <div className="summary-icon" style={{ background: item.color }}>
                  <item.Icon size={20} style={{ color: item.iconColor }} />
                </div>
                <div className="summary-text" dangerouslySetInnerHTML={{ __html: item.text }} />
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ textAlign: 'center', padding: 32 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 8 }}>Final Stress Level</h3>
          <div style={{ fontSize: '3rem', fontWeight: 800, color: stressColor, margin: '16px 0', fontFamily: 'var(--font-display)' }}>
            {analytics.finalStressLevel || 'LOW'}
          </div>
          <p className="text-secondary" style={{ maxWidth: 400, margin: '0 auto' }}>
            {LEVEL_TEXT[analytics.finalStressLevel] ?? LEVEL_TEXT.LOW}
          </p>
        </div>

        {/* Actions — clean, no duplicates */}
        <div className="analytics-actions">
          <button className="btn btn-accent btn-lg" onClick={() => navigate('reflection')}>
            <HiOutlineArrowTrendingUp size={18} />
            Continue to Reflection
          </button>
          <button className="btn btn-primary" onClick={() => { resetSession(); navigate('therapy'); }}>
            <HiOutlineArrowPath size={16} />
            Retry Session
          </button>
          <button className="btn btn-secondary" onClick={() => { resetSession(); navigate('assessment'); }}>
            <HiOutlineGlobeAlt size={16} />
            Change Scenario
          </button>
          <button className="btn btn-secondary" onClick={() => { resetSession(); navigate('landing'); }}>
            <HiOutlineHome size={16} />
            Return Home
          </button>
        </div>
      </div>
    </div>
  );
}
