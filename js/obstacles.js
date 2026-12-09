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

  }

  global.Inkstorm = global.Inkstorm || {};
  global.Inkstorm.InkSpillManager = InkSpillManager;
})(window);
