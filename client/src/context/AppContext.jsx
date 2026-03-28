import React, { createContext, useContext, useReducer, useCallback, useEffect, useRef } from 'react';
import { api } from '../services/api.js';

// Pages that should NOT persist across refreshes (transient session states)
const TRANSIENT_PAGES = new Set(['therapy', 'safezone', 'reflection', 'analytics']);

// ── Initial state ─────────────────────────────────────────
const initialState = {
  currentPage: (() => {
    const saved = sessionStorage.getItem('healspace_page');
    if (saved && !TRANSIENT_PAGES.has(saved)) return saved;
    return 'landing';
  })(),

  // User system
  users: [],
  activeUserId: null,
  usersLoading: true,
  usersError: null,

  // Assessment
  assessment: {
    triggerType: null,
    sensitivity: 50,
    traumaType: null,
    sessionDuration: 5,
    comfortLevel: 50,
  },

  // Session config
  config: {
    environment: null,
    intensity: 50,
    duration: 5,
  },

  // Live session
  session: {
    active: false,
    startTime: null,
    elapsed: 0,
    stressScore: 0,
    stressLevel: 'LOW',
    stressHistory: [],
    inSafeZone: false,
    completed: false,
  },

  // Post-session analytics snapshot
  analytics: {
    totalDuration: 0,
    avgStress: 0,
    maxStress: 0,
    finalStressLevel: 'LOW',
    stressProgression: [],
    safeZoneActivations: 0,
  },

  // Post-session reflection
  reflection: {
    journalEntry: '',
    managementTechnique: '',
    triggerMoment: '',
    readinessNextSession: 3,
    submitted: false,
  },

  // Dashboard tab
  dashboardTab: 'overview',
};

// ── Reducer ───────────────────────────────────────────────
function appReducer(state, action) {
  switch (action.type) {
    case 'SET_PAGE':
      if (!TRANSIENT_PAGES.has(action.payload)) {
        sessionStorage.setItem('healspace_page', action.payload);
      } else {
        sessionStorage.removeItem('healspace_page');
      }
      return { ...state, currentPage: action.payload };

    case 'SET_USERS':
      return {
        ...state,
        users: action.payload,
        activeUserId: action.payload[0]?.id ?? null,
        usersLoading: false,
        usersError: null,
      };

    case 'SET_USERS_ERROR':
      return { ...state, usersLoading: false, usersError: action.payload };

    case 'SET_ACTIVE_USER':
      return { ...state, activeUserId: action.payload };

    case 'UPDATE_USER_IN_LIST': {
      const updated = state.users.map(u =>
        u.id === action.payload.id ? action.payload : u
      );
      return { ...state, users: updated };
    }

    case 'UPDATE_ASSESSMENT':
      return { ...state, assessment: { ...state.assessment, ...action.payload } };

    case 'UPDATE_CONFIG':
      return { ...state, config: { ...state.config, ...action.payload } };

    case 'UPDATE_SESSION':
      return { ...state, session: { ...state.session, ...action.payload } };

    case 'UPDATE_ANALYTICS':
      return { ...state, analytics: { ...state.analytics, ...action.payload } };

    case 'UPDATE_REFLECTION':
      return { ...state, reflection: { ...state.reflection, ...action.payload } };

    case 'RESET_SESSION':
      return {
        ...state,
        session: { ...initialState.session },
        analytics: { ...initialState.analytics },
        reflection: { ...initialState.reflection },
      };

    case 'SET_DASHBOARD_TAB':
      return { ...state, dashboardTab: action.payload };

    default:
      return state;
  }
}

// ── Context ───────────────────────────────────────────────
const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Load users from API on mount
  useEffect(() => {
    api.getUsers()
      .then(res => dispatch({ type: 'SET_USERS', payload: res.data }))
      .catch(err => {
        console.warn('[AppContext] API unavailable, falling back to empty state:', err.message);
        dispatch({ type: 'SET_USERS_ERROR', payload: err.message });
      });
  }, []);

  // ── Actions ───────────────────────────────────────────────
  const navigate = useCallback((page) =>
    dispatch({ type: 'SET_PAGE', payload: page }), []);

  const setActiveUser = useCallback((id) =>
    dispatch({ type: 'SET_ACTIVE_USER', payload: id }), []);

  const updateAssessment = useCallback((data) =>
    dispatch({ type: 'UPDATE_ASSESSMENT', payload: data }), []);

  const updateConfig = useCallback((data) =>
    dispatch({ type: 'UPDATE_CONFIG', payload: data }), []);

  const updateSession = useCallback((data) =>
    dispatch({ type: 'UPDATE_SESSION', payload: data }), []);

  const updateAnalytics = useCallback((data) =>
    dispatch({ type: 'UPDATE_ANALYTICS', payload: data }), []);

  const updateReflection = useCallback((data) =>
    dispatch({ type: 'UPDATE_REFLECTION', payload: data }), []);

  const resetSession = useCallback(() =>
    dispatch({ type: 'RESET_SESSION' }), []);

  const setDashboardTab = useCallback((tab) =>
    dispatch({ type: 'SET_DASHBOARD_TAB', payload: tab }), []);

  /**
   * Persist a completed session to the server.
   * On success, updates the user in local state too.
   */
  const saveSessionToUser = useCallback(async (reflectionData) => {
    const { analytics, config, activeUserId } = stateRef.current;
    if (!activeUserId) return;

    const sessionPayload = {
      scenario: config.environment || 'crowd',
      duration: analytics.totalDuration,
      avgStress: analytics.avgStress,
      peakStress: analytics.maxStress,
      finalLevel: analytics.finalStressLevel,
      safeZoneUses: analytics.safeZoneActivations,
      intensity: config.intensity,
      stressProgression: analytics.stressProgression,
      journalEntry: reflectionData.journalEntry || '',
      reflectionAnswers: {
        managementTechnique: reflectionData.managementTechnique || '',
        triggerMoment: reflectionData.triggerMoment || '',
        readinessNextSession: reflectionData.readinessNextSession || 3,
      },
    };

    try {
      const res = await api.addSession(activeUserId, sessionPayload);
      dispatch({ type: 'UPDATE_USER_IN_LIST', payload: res.data });

      // 🔥 APPLY ML RESULT
      if (res.recommendedIntensity) {
        dispatch({
          type: 'UPDATE_CONFIG',
          payload: { intensity: res.recommendedIntensity },
        });
      }
    } catch (err) {
      console.error('[AppContext] Failed to save session:', err.message);
    }
  }, []);

  // Derived: active user object
  const activeUser = state.users.find(u => u.id === state.activeUserId) ?? null;

  const value = {
    state,
    dispatch,
    navigate,
    setActiveUser,
    updateAssessment,
    updateConfig,
    updateSession,
    updateAnalytics,
    updateReflection,
    saveSessionToUser,
    resetSession,
    setDashboardTab,
    activeUser,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

export default AppContext;
