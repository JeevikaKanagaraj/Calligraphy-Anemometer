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

    playMetronomeBeat(isAccent) {
      if (!this.metronomeEnabled) return;
      this._playTone(isAccent ? 760 : 560, 0.045, 'sine', isAccent ? 0.11 : 0.065, 0, 260);
    }

    playRhythmResult(grade, combo = 0) {
      if (grade === 'PERFECT') {
        const lift = Math.min(12, combo) * 14;
        this._playTone(523.25 + lift, 0.18, 'triangle', 0.18, 0);
        this._playTone(659.25 + lift, 0.22, 'sine', 0.14, 0.04);
      } else if (grade === 'GOOD') {
        this._playTone(440, 0.14, 'triangle', 0.13, 0);
      } else {
        this._playTone(155, 0.16, 'sawtooth', 0.11, 0, 110);
      }
    }

    playWarning() {
      this._playTone(680, 0.14, 'square', 0.09, 0, 620);
      this._playTone(540, 0.16, 'triangle', 0.1, 0.09, 480);
    }

    playInkSplash() {
      this._playNoise(0.24, 420, 0.9, 0.24);
      this._playTone(130, 0.22, 'sawtooth', 0.12, 0, 72);
    }

    playInkBlot() {
      this._playNoise(0.1, 1800, 1.4, 0.14);
      this._playTone(620, 0.08, 'sine', 0.1, 0, 880);
    }

    playLevelComplete() {
      const notes = [392, 493.88, 587.33, 783.99];
      notes.forEach((n, idx) => {
        this._playTone(n, 0.34, 'triangle', 0.16, idx * 0.09);
      });
    }

    playGameOver() {
      this._playNoise(0.45, 280, 0.8, 0.28);
      [260, 210, 155, 105].forEach((n, idx) => {
        this._playTone(n, 0.32, 'sawtooth', 0.14, idx * 0.11, n * 0.8);
      });
    }
  }

  global.Inkstorm = global.Inkstorm || {};
  global.Inkstorm.SoundEngine = SoundEngine;
})(window);
