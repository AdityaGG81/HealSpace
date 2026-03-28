/**
 * HealSpace VR — Audio Engine
 * Web Audio API based spatial and ambient sound system
 */

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambient = null;
    this.activeOscillators = [];
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
      this.masterGain.gain.value = 0.3;
      this.initialized = true;
    } catch (e) {
      console.warn('AudioEngine: Web Audio not available', e);
    }
  }

  /**
   * Create an ambient drone sound
   * @param {string} type - 'calm' | 'moderate' | 'intense'
   */
  startAmbient(type = 'calm') {
    if (!this.initialized) return;
    this.stopAmbient();

    const params = {
      calm: { freq: 110, detune: 5, gain: 0.08, filterFreq: 400 },
      moderate: { freq: 150, detune: 15, gain: 0.12, filterFreq: 800 },
      intense: { freq: 200, detune: 30, gain: 0.18, filterFreq: 1500 },
    };

    const p = params[type] || params.calm;

    // Create oscillator pad
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = p.freq;

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = p.freq * 1.5;
    osc2.detune.value = p.detune;

    const osc3 = this.ctx.createOscillator();
    osc3.type = 'triangle';
    osc3.frequency.value = p.freq * 0.5;

    // Filter
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = p.filterFreq;
    filter.Q.value = 1;

    // Gain
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(p.gain, this.ctx.currentTime + 2);

    // LFO for movement
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.1;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = p.detune;
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfo.start();

    // Connect
    osc1.connect(filter);
    osc2.connect(filter);
    osc3.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start();
    osc2.start();
    osc3.start();

    this.ambient = { oscs: [osc1, osc2, osc3, lfo], gain, filter };
  }

  stopAmbient() {
    if (!this.ambient) return;
    const now = this.ctx.currentTime;
    this.ambient.gain.gain.linearRampToValueAtTime(0, now + 1);
    const oscs = this.ambient.oscs;
    setTimeout(() => {
      oscs.forEach(o => { try { o.stop(); } catch(e) {} });
    }, 1200);
    this.ambient = null;
  }

  /**
   * Transition ambient sound smoothly
   */
  transitionAmbient(type) {
    if (!this.initialized) return;
    this.stopAmbient();
    setTimeout(() => this.startAmbient(type), 300);
  }

  /**
   * Play a short notification/alert sound
   */
  playTone(freq = 440, duration = 0.3, type = 'sine') {
    if (!this.initialized) return;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.15;
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  /**
   * Play calming safe zone sound
   */
  startSafeZoneAudio() {
    if (!this.initialized) return;
    this.stopAll();

    // Calming binaural-ish beat
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 174; // Solfeggio frequency

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = 178;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 300;

    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(0.1, this.ctx.currentTime + 3);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start();
    osc2.start();

    this.ambient = { oscs: [osc1, osc2], gain, filter };
  }

  /**
   * Set master volume
   */
  setVolume(v) {
    if (this.masterGain) {
      this.masterGain.gain.linearRampToValueAtTime(
        Math.max(0, Math.min(1, v)),
        this.ctx.currentTime + 0.1
      );
    }
  }

  stopAll() {
    this.stopAmbient();
  }

  dispose() {
    this.stopAll();
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
    this.initialized = false;
  }
}

export const audioEngine = new AudioEngine();
export default audioEngine;
