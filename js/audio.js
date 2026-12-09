(function (global) {
  'use strict';

  class SoundEngine {
    constructor(settings) {
      this.enabled = settings?.soundEnabled ?? true;
      this.volume = settings?.volume ?? 0.75;
      this.metronomeEnabled = settings?.metronomeEnabled ?? true;
      this.ctx = null;
      this.masterGain = null;
      this.noiseBuffer = null;
    }

    _ensureContext() {
      if (!this.enabled) return false;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return false;

      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume;
        this.masterGain.connect(this.ctx.destination);
        this.noiseBuffer = this._createNoiseBuffer();
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    _createNoiseBuffer() {
      const length = this.ctx.sampleRate * 0.5;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    unlock() {
      this._ensureContext();
    }

    setEnabled(val) {
      this.enabled = Boolean(val);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime, 0.02);
      }
    }

    setVolume(val) {
      this.volume = Math.max(0, Math.min(1, val));
      if (this.masterGain && this.ctx && this.enabled) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
      }
    }

    setMetronomeEnabled(val) {
      this.metronomeEnabled = Boolean(val);
    }

    _playTone(freq, duration, type = 'sine', gainPeak = 0.2, delay = 0, freqEnd = null) {
      if (!this._ensureContext()) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    _playNoise(duration, filterFreq, q, gainPeak = 0.16) {
      if (!this._ensureContext() || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, now);
      filter.Q.setValueAtTime(q, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(gainPeak, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
      src.stop(now + duration + 0.02);
    }

    playClick() {
      this._playTone(520, 0.055, 'triangle', 0.12, 0, 320);
    }

    playSelectTower(index) {
      const notes = [330, 392, 440, 523.25];
      this._playTone(notes[index % notes.length], 0.09, 'triangle', 0.14);
    }

    playRotorStep(direction) {
      const base = direction > 0 ? 440 : 370;
      this._playTone(base, 0.06, 'triangle', 0.11, 0, direction > 0 ? base * 1.12 : base * 0.88);
      this._playNoise(0.05, 1100, 1.8, 0.05);
    }

  }

  global.Inkstorm = global.Inkstorm || {};
  global.Inkstorm.SoundEngine = SoundEngine;
})(window);
