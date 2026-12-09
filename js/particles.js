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

    spawnInkBurst(x, y, count = 14, color = '#25221E', spread = 140) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 30 + Math.random() * spread;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          radius: 2 + Math.random() * 4.5,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.45,
          color,
          gravity: 160
        });
      }
    }

    spawnGoldenSparks(x, y, count = 12) {
      this.spawnInkBurst(x, y, count, '#C5A46D', 110);
    }

    spawnFloatingText(x, y, text, color = '#25221E', size = 20) {
      this.floatingTexts.push({
        x,
        y,
        vy: -36,
        text,
        color,
        size,
        life: 0,
        maxLife: 0.95
      });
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

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.life += dt;
        if (ft.life >= ft.maxLife) {
          this.floatingTexts.splice(i, 1);
          continue;
        }
        ft.y += ft.vy * dt;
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

    drawForeground(ctx) {
      ctx.save();
      for (const p of this.particles) {
        const alpha = 1 - p.life / p.maxLife;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const ft of this.floatingTexts) {
        const alpha = 1 - Math.pow(ft.life / ft.maxLife, 1.5);
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.font = `700 ${ft.size}px Cinzel, Georgia, serif`;
        ctx.strokeStyle = '#F5EBD5';
        ctx.lineWidth = 3.5;
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.restore();
    }
  }

  global.Inkstorm = global.Inkstorm || {};
  global.Inkstorm.ParticleSystem = ParticleSystem;
})(window);
