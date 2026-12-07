// Audio system using Web Audio API
import { CONFIG } from './config.js';

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sounds = new Map();
    this.enabled = CONFIG.audio.enabled;
    this.init();
  }

  async init() {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = CONFIG.audio.masterVolume;
      this.masterGain.connect(this.ctx.destination);

      // Generate procedural sounds
      this.generateSounds();
    } catch (e) {
      console.warn('Audio init failed:', e);
      this.enabled = false;
    }
  }

  generateSounds() {
    // Kick sound - short percussive
    this.sounds.set('kick', () => this.playTone(120, 0.08, 'square', 0.3));

    // Goal sound - ascending chord
    this.sounds.set('goal', () => {
      this.playTone(440, 0.15, 'sine', 0.4);
      setTimeout(() => this.playTone(554, 0.15, 'sine', 0.4), 50);
      setTimeout(() => this.playTone(659, 0.25, 'sine', 0.5), 100);
    });

    // Whistle - sharp tone
    this.sounds.set('whistle', () => this.playTone(880, 0.3, 'sine', 0.6));

    // Crowd cheer - noise burst
    this.sounds.set('cheer', () => this.playNoise(0.5, 0.3));

    // Tackle - thud
    this.sounds.set('tackle', () => this.playTone(80, 0.1, 'square', 0.4));

    // Ball bounce
    this.sounds.set('bounce', () => this.playTone(200, 0.05, 'sine', 0.2));

    // Menu select
    this.sounds.set('select', () => this.playTone(660, 0.06, 'sine', 0.2));
  }

  playTone(freq, duration, type = 'sine', volume = 1) {
    if (!this.enabled || !this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.value = freq;

    gain.gain.value = volume;
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playNoise(duration, volume = 1) {
    if (!this.enabled || !this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    filter.type = 'bandpass';
    filter.frequency.value = 1000;
    filter.Q.value = 2;

    source.buffer = buffer;
    gain.gain.value = volume;
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    source.start();
    source.stop(this.ctx.currentTime + duration);
  }

  play(name) {
    const sound = this.sounds.get(name);
    if (sound) sound();
  }

  setVolume(vol) {
    if (this.masterGain) this.masterGain.gain.value = vol;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
  }
}

export const audio = new AudioManager();