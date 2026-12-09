(function (global) {
  'use strict';

  class CentralPressureGauge {
    constructor() {
      this.pressure = 22;
      this.displayPressure = 22;
      this.redline = 75;
      this.maxPressure = 100;

      this.cx = 500;
      this.cy = 300;
      this.radius = 74;
    }

    reset(initialPressure = 20, redline = 75) {
      this.pressure = initialPressure;
      this.displayPressure = initialPressure;
      this.redline = redline;
    }

    setLayout(cx, cy, radius) {
      this.cx = cx;
      this.cy = cy;
      this.radius = radius;
    }

    addPressure(delta) {
      this.pressure = Math.max(0, Math.min(this.maxPressure, this.pressure + delta));
    }

    isOverRedline() {
      return this.pressure >= this.redline;
    }

    isRuptured() {
      return this.pressure >= this.maxPressure;
    }

    update(dt) {
      this.displayPressure += (this.pressure - this.displayPressure) * Math.min(1, dt * 10);
    }

    draw(ctx, stabilityProgress, requiredStability, time) {
      const cx = this.cx;
      const cy = this.cy;
      const r = this.radius;
      const overRedline = this.isOverRedline();

      ctx.save();

      // Stability Hold Halo outside the central pressure gauge
      ctx.beginPath();
      ctx.arc(cx, cy, r + 15, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(121, 92, 59, 0.25)';
      ctx.lineWidth = 7;
      ctx.stroke();

      if (stabilityProgress > 0) {
        const pct = Math.min(1, stabilityProgress / Math.max(0.1, requiredStability));
        ctx.beginPath();
        ctx.arc(cx, cy, r + 15, -Math.PI * 0.5, -Math.PI * 0.5 + pct * Math.PI * 2);
        ctx.strokeStyle = '#C5A46D';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Brass Bezel Shadow & Body
      ctx.beginPath();
      ctx.arc(cx + 3, cy + 4, r + 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(37, 34, 30, 0.2)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
      ctx.fillStyle = '#C5A46D';
      ctx.fill();
      ctx.strokeStyle = '#25221E';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Dial Parchment Face
      ctx.beginPath();
      ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
      ctx.fillStyle = overRedline
        ? `rgba(245, 222, 212, ${0.85 + 0.15 * Math.sin(time * 12)})`
        : '#F5EBD5';
      ctx.fill();
      ctx.strokeStyle = '#795C3B';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Gauge scale from 135° (0.75π) to 405° (2.25π) -> 270° sweep
      const startA = Math.PI * 0.75;
      const sweep = Math.PI * 1.5;
      const redRatio = this.redline / this.maxPressure;

      // Safe zone arc
      ctx.beginPath();
      ctx.arc(cx, cy, r - 11, startA, startA + redRatio * sweep);
      ctx.strokeStyle = 'rgba(75, 107, 71, 0.45)';
      ctx.lineWidth = 6;
      ctx.stroke();

      // Critical Redline zone arc
      ctx.beginPath();
      ctx.arc(cx, cy, r - 11, startA + redRatio * sweep, startA + sweep);
      ctx.strokeStyle = '#A83232';
      ctx.lineWidth = 7;
      ctx.stroke();

      // Tick marks
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        const a = startA + t * sweep;
        const inner = i % 2 === 0 ? r - 19 : r - 15;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a) * (r - 7), cy + Math.sin(a) * (r - 7));
        ctx.strokeStyle = t >= redRatio ? '#A83232' : '#25221E';
        ctx.lineWidth = i % 2 === 0 ? 2 : 1;
        ctx.stroke();
      }

      // Redline flag marker
      const redA = startA + redRatio * sweep;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(redA) * (r - 24), cy + Math.sin(redA) * (r - 24));
      ctx.lineTo(cx + Math.cos(redA) * (r - 3), cy + Math.sin(redA) * (r - 3));
      ctx.strokeStyle = '#A83232';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Trembling Needle
      const jitter = overRedline ? Math.sin(time * 36) * 0.035 : Math.sin(time * 8) * 0.008;
      const ratio = Math.max(0, Math.min(1, this.displayPressure / this.maxPressure));
      const needleA = startA + ratio * sweep + jitter;

      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(needleA) * 10, cy - Math.sin(needleA) * 10);
      ctx.lineTo(cx + Math.cos(needleA) * (r - 14), cy + Math.sin(needleA) * (r - 14));
      ctx.strokeStyle = overRedline ? '#A83232' : '#25221E';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Hub
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#25221E';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#C5A46D';
      ctx.fill();

      // Labels
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#795C3B';
      ctx.font = '700 10px Cinzel, Georgia, serif';
      ctx.fillText('PRESSURE', cx, cy - r * 0.34);

      ctx.fillStyle = overRedline ? '#A83232' : '#25221E';
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.fillText(`${Math.round(this.displayPressure)} kPa`, cx, cy + r * 0.44);

      ctx.fillStyle = '#A83232';
      ctx.font = '700 9px Cinzel, Georgia, serif';
      ctx.fillText(`REDLINE ${this.redline}`, cx, cy + r * 0.66);

      if (stabilityProgress > 0) {
        ctx.fillStyle = '#25221E';
        ctx.font = '700 11px Cinzel, Georgia, serif';
        ctx.fillText(
          `HOLD: ${stabilityProgress.toFixed(1)}s / ${requiredStability.toFixed(1)}s`,
          cx,
          cy + r + 29
        );
      }

      ctx.restore();
    }
  }

  global.Inkstorm = global.Inkstorm || {};
  global.Inkstorm.CentralPressureGauge = CentralPressureGauge;
})(window);
