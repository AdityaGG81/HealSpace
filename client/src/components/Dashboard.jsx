import React, { useState } from 'react';
import {
  HiOutlineHome,
  HiOutlineClipboardDocumentList,
  HiOutlineChartBar,
  HiOutlineTrophy,
  HiOutlineUsers,
  HiOutlinePlay,
  HiOutlineArrowLeft,
  HiOutlineChevronDown,
} from 'react-icons/hi2';
import { RiBrainLine } from 'react-icons/ri';
import { useApp } from '../context/AppContext.jsx';
import Overview from './dashboard/Overview.jsx';
import SessionHistory from './dashboard/SessionHistory.jsx';
import ProgressGraph from './dashboard/ProgressGraph.jsx';
import Milestones from './dashboard/Milestones.jsx';

const NAV_ITEMS = [
  { id: 'overview',   Icon: HiOutlineHome,                   label: 'Overview' },
  { id: 'history',    Icon: HiOutlineClipboardDocumentList,   label: 'Session History' },
  { id: 'progress',   Icon: HiOutlineChartBar,               label: 'Progress' },
  { id: 'milestones', Icon: HiOutlineTrophy,                 label: 'Milestones' },
];

export default function Dashboard() {
  const { state, activeUser, setActiveUser, navigate } = useApp();
  const { users, usersLoading, usersError } = state;
  const [tab, setTab] = useState('overview');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  if (usersLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
        <p className="loading-text">Loading dashboard...</p>
      </div>
    );
  }

  if (!activeUser) {
    return (
      <div className="loading-screen">
        <div style={{ textAlign: 'center', maxWidth: 420 }}>
          <RiBrainLine size={48} style={{ color: 'var(--primary)', marginBottom: 16 }} />
          <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: 8 }}>No Data Available</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 20, fontSize: '0.9rem' }}>
            {usersError
              ? `Could not connect to the server. Please start the backend with "npm run dev:server" or "npm run dev" from the project root.`
              : 'No patient records found. Start a therapy session to create your first record.'}
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => navigate('assessment')}>
              Start New Session
            </button>
            <button className="btn btn-secondary" onClick={() => navigate('landing')}>
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const progressScore = activeUser.adaptiveProfile?.progressScore ?? 0;

  const renderContent = () => {
    switch (tab) {
      case 'overview':   return <Overview user={activeUser} />;
      case 'history':    return <SessionHistory user={activeUser} />;
      case 'progress':   return <ProgressGraph user={activeUser} />;
      case 'milestones': return <Milestones user={activeUser} />;
      default:           return <Overview user={activeUser} />;
    }
  };

  const currentNav = NAV_ITEMS.find(n => n.id === tab);

  return (
    <div className="dashboard-shell">
      {/* ── Sidebar ─────────────────────────── */}
      <aside className="dashboard-sidebar">
        {/* Logo */}
        <div className="sidebar-logo">
          <RiBrainLine size={22} />
          <span>HealSpace<span className="text-accent"> VR</span></span>
        </div>

        {/* Active user card */}
        <div className="sidebar-user-card">
          <div className="sidebar-avatar" style={{ background: activeUser.color }}>
            {activeUser.avatar}
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{activeUser.name}</div>
            <div className="sidebar-user-sub">{activeUser.sessions.length} sessions</div>
          </div>
        </div>

        {/* Recovery progress bar */}
        <div className="sidebar-progress">
          <div className="sidebar-progress-label">
            <span>Recovery Progress</span>
            <span style={{ color: activeUser.color, fontWeight: 700 }}>
              {Math.round(progressScore)}%
            </span>
          </div>
          <div className="sidebar-progress-bar">
            <div
              className="sidebar-progress-fill"
              style={{ width: `${progressScore}%`, background: activeUser.color }}
            />
          </div>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ id, Icon, label }) => (
            <button
              key={id}
              className={`sidebar-nav-item ${tab === id ? 'active' : ''}`}
              onClick={() => setTab(id)}
              style={tab === id ? { borderLeftColor: activeUser.color } : {}}
            >
              <Icon size={18} className="sidebar-nav-icon" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div style={{ flex: 1 }} />

        {/* Switch Patient */}
        <div style={{ position: 'relative' }}>
          <button
            className="switch-user-btn"
            onClick={() => setDropdownOpen(o => !o)}
          >
            <HiOutlineUsers size={16} />
            <span style={{ flex: 1, textAlign: 'left' }}>Switch Patient</span>
            <HiOutlineChevronDown size={14} />
          </button>

          {dropdownOpen && (
            <div className="user-dropdown">
              {users.map(u => (
                <button
                  key={u.id}
                  className={`user-dropdown-item ${u.id === activeUser.id ? 'active' : ''}`}
                  onClick={() => { setActiveUser(u.id); setDropdownOpen(false); setTab('overview'); }}
                >
                  <div className="user-dropdown-avatar" style={{ background: u.color }}>
                    {u.avatar}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{u.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {u.sessions.length} sessions · {u.adaptiveProfile.progressScore}% progress
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Single CTA — only here, not repeated in content area */}
        <button className="sidebar-start-btn" onClick={() => navigate('assessment')}>
          <HiOutlinePlay size={16} />
          New Session
        </button>

        <button
          className="sidebar-nav-item"
          style={{ color: 'var(--text-muted)' }}
          onClick={() => navigate('landing')}
        >
          <HiOutlineArrowLeft size={18} className="sidebar-nav-icon" />
          <span>Back to Home</span>
        </button>
      </aside>

      {/* ── Main content ────────────────────── */}
      <main className="dashboard-main">
        {/* Topbar — NO duplicate action buttons here */}
        <header className="dashboard-topbar">
          <div>
            <h1 className="dashboard-page-title">
              {currentNav && <currentNav.Icon size={20} />}
              {currentNav?.label}
            </h1>
            <p className="dashboard-page-sub">
              {activeUser.name} · {activeUser.traumaType} trauma ·
              since {new Date(activeUser.therapyStartDate).toLocaleDateString('en-US', {
                month: 'short', day: 'numeric', year: 'numeric',
              })}
            </p>
          </div>
        </header>

        <div className="dashboard-content">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
