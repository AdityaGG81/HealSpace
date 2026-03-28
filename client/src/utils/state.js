/**
 * HealSpace VR — Global State Management
 * Reactive store with subscriber notifications
 */

const initialState = {
  // Current page
  currentPage: 'landing', // landing | assessment | config | therapy | safezone | analytics

  // Assessment data
  assessment: {
    triggerType: null,      // crowd | traffic | noise
    sensitivity: 50,        // 0-100
    traumaType: null,       // nature of trauma
    sessionDuration: 5,     // minutes
    comfortLevel: 50,       // 0-100
  },

  // Session config (derived from assessment)
  config: {
    environment: null,      // crowd | traffic | noise
    intensity: 50,          // 0-100
    duration: 5,            // minutes
  },

  // Therapy session state
  session: {
    active: false,
    startTime: null,
    elapsed: 0,             // seconds
    stressScore: 0,         // 0-100
    stressLevel: 'LOW',     // LOW | MEDIUM | HIGH
    exposureLevel: 0,       // 0-100
    stressHistory: [],      // { time, score }
    inSafeZone: false,
    cameraMovement: 0,
    completed: false,
  },

  // Analytics
  analytics: {
    totalDuration: 0,
    avgStress: 0,
    maxStress: 0,
    finalStressLevel: 'LOW',
    stressProgression: [],
    safeZoneActivations: 0,
    environmentChanges: 0,
  }
};

class Store {
  constructor() {
    this.state = JSON.parse(JSON.stringify(initialState));
    this.subscribers = new Map();
    this.nextId = 0;
  }

  getState() {
    return this.state;
  }

  setState(path, value) {
    const keys = path.split('.');
    let obj = this.state;
    for (let i = 0; i < keys.length - 1; i++) {
      obj = obj[keys[i]];
    }
    obj[keys[keys.length - 1]] = value;
    this._notify(path);
  }

  updateState(path, updates) {
    const keys = path.split('.');
    let obj = this.state;
    for (const key of keys) {
      obj = obj[key];
    }
    Object.assign(obj, updates);
    this._notify(path);
  }

  subscribe(callback) {
    const id = this.nextId++;
    this.subscribers.set(id, callback);
    return () => this.subscribers.delete(id);
  }

  _notify(path) {
    this.subscribers.forEach(cb => {
      try { cb(this.state, path); } catch(e) { console.error('Store subscriber error:', e); }
    });
  }

  resetSession() {
    this.state.session = JSON.parse(JSON.stringify(initialState.session));
    this._notify('session');
  }

  resetAll() {
    this.state = JSON.parse(JSON.stringify(initialState));
    this._notify('*');
  }
}

export const store = new Store();
export default store;
