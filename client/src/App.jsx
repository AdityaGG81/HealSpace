import React, { useEffect } from 'react';
import { useApp } from './context/AppContext.jsx';
import Landing from './components/Landing.jsx';
import Assessment from './components/Assessment.jsx';
import Config from './components/Config.jsx';
import TherapyView from './components/TherapyView.jsx';
import SafeZone from './components/SafeZone.jsx';
import Analytics from './components/Analytics.jsx';
import PostSessionReflection from './components/PostSessionReflection.jsx';
import Dashboard from './components/Dashboard.jsx';

export default function App() {
  const { state } = useApp();
  const { currentPage, usersLoading } = state;

  useEffect(() => {
    if (currentPage !== 'safezone') window.scrollTo(0, 0);
  }, [currentPage]);

  if (usersLoading) {
    return (
        <div className="loading-screen">
          <div className="loading-spinner" />
          <p className="loading-text">Connecting to HealSpace...</p>
        </div>
    );
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'landing':    return <Landing />;
      case 'assessment': return <Assessment />;
      case 'config':     return <Config />;
      case 'therapy':    return <TherapyView />;
      case 'analytics':  return <Analytics />;
      case 'reflection': return <Dashboard />;
      case 'dashboard':  return <Dashboard />;
      default:           return <Landing />;
    }
  };

  return (
    <>
      <div id="app">{renderPage()}</div>
      {currentPage === 'safezone' && <SafeZone />}
      {currentPage === 'reflection' && <PostSessionReflection />}
    </>
  );
}
