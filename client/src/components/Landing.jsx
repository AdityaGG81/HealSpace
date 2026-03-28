import React, { useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext.jsx';

export default function Landing() {
  const { navigate } = useApp();

  useEffect(() => {
    const nav = document.getElementById('main-nav');
    const handleScroll = () => {
      if (nav) nav.classList.toggle('scrolled', window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const particles = useMemo(() => {
    return Array.from({ length: 25 }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 8,
      size: 2 + Math.random() * 3,
      opacity: 0.3 + Math.random() * 0.4,
      key: i,
    }));
  }, []);

  const goToAssessment = () => navigate('assessment');

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="landing">
      <div className="landing-bg" />
      <div className="landing-grid" />
      {particles.map(p => (
        <div
          key={p.key}
          className="particle"
          style={{
            left: `${p.left}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            animationDelay: `${p.delay}s`,
            opacity: p.opacity,
          }}
        />
      ))}

      {/* Navigation */}
      <nav className="nav" id="main-nav">
        <div className="nav-inner">
          <div className="nav-logo">
            <div className="nav-logo-icon">🧠</div>
            <span>HealSpace<span className="text-accent"> VR</span></span>
          </div>
          <ul className="nav-links">
            <li><a href="#problem" onClick={(e) => { e.preventDefault(); scrollTo('problem'); }}>Problem</a></li>
            <li><a href="#solution" onClick={(e) => { e.preventDefault(); scrollTo('solution'); }}>Solution</a></li>
            <li><a href="#features" onClick={(e) => { e.preventDefault(); scrollTo('features'); }}>Features</a></li>
            <li><button className="btn btn-sm btn-primary" onClick={goToAssessment}>Enter VR Therapy</button></li>
          </ul>
        </div>
      </nav>

      {/* Hero */}
      <section className="hero" id="hero">
        <div className="hero-content">
          <div className="hero-badge">
            <span className="hero-badge-dot" />
            WebXR Powered — Browser Based
          </div>
          <h1 className="heading-xl">
            Adaptive <span className="text-gradient">VR Therapy</span> for Real-World Trauma Recovery
          </h1>
          <p className="hero-subtitle">
            HealSpace VR uses immersive environments and simulated AI to deliver personalized
            exposure therapy for PTSD — safely, accessibly, and entirely in your browser.
          </p>
          <div className="hero-actions">
            <button className="btn btn-primary btn-lg" onClick={goToAssessment}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M2 8a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4h-2l-2 3-2-3H6a4 4 0 0 1-4-4V8z"/>
                <circle cx="9" cy="10" r="1.5"/>
                <circle cx="15" cy="10" r="1.5"/>
              </svg>
              Enter VR Therapy
            </button>
            <button className="btn btn-secondary btn-lg" onClick={goToAssessment}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
              Try Simulation
            </button>
          </div>
        </div>
      </section>

      {/* Problem */}
      <section className="section problem-section" id="problem">
        <div className="container">
          <span className="section-label">⚡ The Problem</span>
          <h2 className="section-title">PTSD Affects Millions — Treatment Hasn't Kept Up</h2>
          <p className="section-description">
            Traditional therapy faces barriers of accessibility, stigma, and scalability.
            Millions suffer in silence while effective treatment remains out of reach.
          </p>
          <div className="problem-stats">
            {[
              { num: '13M+', label: 'People with PTSD in the US alone' },
              { num: '53%', label: 'Never receive treatment' },
              { num: '68%', label: 'Report stigma as barrier' },
              { num: '3-6mo', label: 'Average wait for specialist' },
            ].map((s, i) => (
              <div className="card stat-card" key={i}>
                <div className="stat-number">{s.num}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Solution */}
      <section className="section" id="solution">
        <div className="container">
          <span className="section-label">💡 Our Solution</span>
          <h2 className="section-title">Immersive, Adaptive, Accessible Therapy</h2>
          <p className="section-description">
            HealSpace VR brings evidence-based exposure therapy into an immersive virtual environment
            that adapts in real-time to each patient's stress response.
          </p>
          <div className="grid-2">
            <div className="card">
              <h3 className="heading-sm" style={{ marginBottom: 12 }}>🎯 Personalized Assessment</h3>
              <p className="text-body">
                Every session begins with an intelligent assessment that identifies triggers,
                sensitivity levels, and comfort boundaries — driving a fully personalized experience.
              </p>
            </div>
            <div className="card">
              <h3 className="heading-sm" style={{ marginBottom: 12 }}>🔄 Real-Time Adaptation</h3>
              <p className="text-body">
                Our simulated AI continuously monitors behavioral signals and dynamically adjusts
                the therapy environment — intensity, visuals, and audio — in real time.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="section features-section" id="features">
        <div className="container">
          <span className="section-label">✨ Key Features</span>
          <h2 className="section-title">Built for Safety, Designed for Recovery</h2>
          <div className="grid-3">
            {[
              { icon: '🌍', title: 'Immersive Environments', desc: 'WebXR-powered 3D worlds that simulate crowds, traffic, and noise scenarios with stunning realism.' },
              { icon: '🧠', title: 'Stress Engine', desc: 'Continuous behavioral analysis computes a real-time stress score driving adaptive environment responses.' },
              { icon: '🛡️', title: 'Safety System', desc: 'Ever-present panic button with instant safe zone transition, breathing guidance, and full stimulus override.' },
              { icon: '📊', title: 'Analytics Dashboard', desc: 'Post-session insights with stress progression graphs, behavioral summaries, and actionable recommendations.' },
              { icon: '🎧', title: 'Spatial Audio', desc: 'Adaptive soundscapes that respond to stress levels — from calming ambience to controlled exposure triggers.' },
              { icon: '🔮', title: 'WebXR Ready', desc: 'Full VR headset support with stereoscopic rendering, plus seamless fallback for desktop and mobile browsers.' },
            ].map((f, i) => (
              <div className="card feature-card" key={i}>
                <div className="feature-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <div className="cta-box">
          <h2 className="heading-lg" style={{ marginBottom: 16 }}>
            Ready to <span className="text-gradient">Begin Your Journey</span>?
          </h2>
          <p className="text-body" style={{ marginBottom: 32, maxWidth: 500, marginLeft: 'auto', marginRight: 'auto' }}>
            Start with a personalized assessment. Your healing path begins with understanding.
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-accent btn-lg" onClick={goToAssessment}>Start Assessment →</button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)', fontSize: '0.8rem', position: 'relative', zIndex: 1 }}>
        <p>HealSpace VR — Prototype Demonstration</p>
        <p style={{ marginTop: 4 }}>Built with React, Three.js, WebXR & Web Audio API</p>
      </footer>
    </div>
  );
}
