(function (global) {
  'use strict';

  class InkSpillManager {
    constructor() {
      this.spills = [];
      this.spawnTimer = 2.5;
      this.active = false;
      this.spawnInterval = 4.2;
      this.speedMultiplier = 1;
      this.totalSpawned = 0;
      this.totalBlotted = 0;
      this.totalHits = 0;
    }

    configure(levelConfig) {
      this.spills = [];
      this.active = Boolean(levelConfig.inkSpillsActive);
      this.spawnInterval = levelConfig.inkSpawnInterval ?? 4.2;
      this.speedMultiplier = levelConfig.inkSpeedMultiplier ?? 1.0;
      this.spawnTimer = 2.2;
      this.totalSpawned = 0;
      this.totalBlotted = 0;
      this.totalHits = 0;
    }

    spawnSpill(towers, width, height) {
      if (!towers.length) return;
      const target = towers[Math.floor(Math.random() * towers.length)];
      const fromLeft = Math.random() < 0.5;
      const startX = fromLeft ? -34 : width + 34;
      const startY = Math.max(40, Math.min(height - 40, target.rotorCenter.y + (Math.random() * 140 - 70)));

      const dx = target.rotorCenter.x - startX;
      const dy = target.rotorCenter.y - startY;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const speed = (68 + Math.random() * 28) * this.speedMultiplier;

      this.spills.push({
        x: startX,
        y: startY,
        vx: (dx / dist) * speed,
        vy: (dy / dist) * speed,
        targetIndex: target.index,
        radius: 21,
        wobblePhase: Math.random() * Math.PI * 2,
        trail: []
      });
      this.totalSpawned += 1;
    }

    blotAtPoint(px, py) {
      for (let i = this.spills.length - 1; i >= 0; i--) {
        const s = this.spills[i];
        const dist = Math.hypot(px - s.x, py - s.y);
        if (dist <= s.radius + 14) {
          this.spills.splice(i, 1);
          this.totalBlotted += 1;
          return s;
        }
      }
      return null;
    }

    disperseTargetingTower(towerIndex) {
      let cleared = null;
      for (let i = this.spills.length - 1; i >= 0; i--) {
        if (this.spills[i].targetIndex === towerIndex) {
          cleared = this.spills.splice(i, 1)[0];
          this.totalBlotted += 1;
          break;
        }
      }
      return cleared;
    }

    update(dt, towers, width, height, onCollide) {
      if (!this.active) return;

      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnSpill(towers, width, height);
        this.spawnTimer = Math.max(2.6, this.spawnInterval - Math.min(1.2, this.totalSpawned * 0.06));
      }

      for (let i = this.spills.length - 1; i >= 0; i--) {
        const s = this.spills[i];
        const target = towers[s.targetIndex];
        if (!target) {
          this.spills.splice(i, 1);
          continue;
        }

        // Gently home toward updated tower center so resizing never breaks tracking
        const dx = target.rotorCenter.x - s.x;
        const dy = target.rotorCenter.y - s.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const speed = Math.hypot(s.vx, s.vy);
        s.vx = (dx / dist) * speed;
        s.vy = (dy / dist) * speed;

        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.wobblePhase += dt * 7;

        s.trail.push({ x: s.x, y: s.y, r: s.radius * 0.45 });
        if (s.trail.length > 7) s.trail.shift();

        if (dist <= s.radius + 20) {
          this.spills.splice(i, 1);
          this.totalHits += 1;
          if (onCollide) onCollide(target, s);
        }
      }
    }

    draw(ctx, towers) {
      if (!this.active || !this.spills.length) return;
      ctx.save();

      for (const s of this.spills) {
        const target = towers[s.targetIndex];
        if (target) {
          // Subtle dashed hazard trajectory line
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(target.rotorCenter.x, target.rotorCenter.y);
          ctx.strokeStyle = 'rgba(168, 50, 50, 0.25)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 6]);
          ctx.stroke();
          ctx.restore();
        }

        // Ink droplet trail
        for (let t = 0; t < s.trail.length; t++) {
          const tr = s.trail[t];
          const alpha = ((t + 1) / s.trail.length) * 0.35;
          ctx.beginPath();
          ctx.arc(tr.x, tr.y, tr.r * ((t + 1) / s.trail.length), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(37, 34, 30, ${alpha})`;
          ctx.fill();
        }

        // Organic wobbling ink blob
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.beginPath();
        const lobes = 10;
        for (let i = 0; i <= lobes; i++) {
          const a = (i / lobes) * Math.PI * 2;
          const rMod = s.radius + Math.sin(a * 3 + s.wobblePhase) * 3.5;
          const px = Math.cos(a) * rMod;
          const py = Math.sin(a) * rMod;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = '#25221E';
        ctx.fill();
        ctx.strokeStyle = '#A83232';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Clickable hint glyph
        ctx.fillStyle = '#F5EBD5';
        ctx.font = '700 10px Cinzel, Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('BLOT', 0, 0);
        ctx.restore();
      }

      ctx.restore();
    }
  }

  global.Inkstorm = global.Inkstorm || {};
  global.Inkstorm.InkSpillManager = InkSpillManager;
})(window);
