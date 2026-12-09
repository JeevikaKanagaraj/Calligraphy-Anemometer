(function (global) {
  'use strict';

  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.floatingTexts = [];
      this.windLines = [];
      this.width = 1000;
      this.height = 600;
    }

    resize(width, height) {
      this.width = width;
      this.height = height;
      if (this.windLines.length === 0) {
        this.initWindLines(18);
      }
    }

    initWindLines(count) {
      this.windLines = [];
      for (let i = 0; i < count; i++) {
        this.windLines.push({
          x: Math.random() * this.width,
          y: 40 + Math.random() * Math.max(120, this.height - 80),
          len: 50 + Math.random() * 90,
          speed: 45 + Math.random() * 75,
          amp: 4 + Math.random() * 8,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.08 + Math.random() * 0.12
        });
      }
    }

    clear() {
      this.particles = [];
      this.floatingTexts = [];
    }

    update(dt, windMultiplier = 1) {
      for (const line of this.windLines) {
        line.x += line.speed * windMultiplier * dt;
        line.phase += dt * 2.2 * windMultiplier;
        if (line.x - line.len > this.width) {
          line.x = -line.len;
          line.y = 40 + Math.random() * Math.max(120, this.height - 80);
        }
      }
    }

    drawWindStreams(ctx) {
      ctx.save();
      ctx.lineWidth = 1.4;
      for (const line of this.windLines) {
        ctx.strokeStyle = `rgba(121, 92, 59, ${line.alpha})`;
        ctx.beginPath();
        const segs = 12;
        for (let s = 0; s <= segs; s++) {
          const t = s / segs;
          const px = line.x + t * line.len;
          const py = line.y + Math.sin(line.phase + t * Math.PI * 2) * line.amp;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

  }

  global.Inkstorm = global.Inkstorm || {};
  global.Inkstorm.ParticleSystem = ParticleSystem;
})(window);
