(function (global) {
  'use strict';

  const ROMAN = ['I', 'II', 'III', 'IV'];

  class AnemometerTower {
    constructor(config) {
      this.index = config.index;
      this.roman = ROMAN[config.index] || String(config.index + 1);
      this.label = `Tower ${this.roman}`;

      this.angle = config.initialAngle ?? 90;
      this.displayAngle = this.angle;
      this.minAngle = 0;
      this.maxAngle = 180;

      this.ambientBaseWind = config.ambientWind ?? 56;
      this.gustAmp = config.gustAmp ?? 0;
      this.gustFreq = config.gustFreq ?? 0.35;
      this.gustPhase = config.gustPhase ?? (config.index * 1.4);
      this.ambientWind = this.ambientBaseWind;

      this.targetSpeed = config.targetSpeed ?? 32;
      this.tolerance = config.tolerance ?? 4.5;
      this.maxGaugeSpeed = 72;

      this.windSpeed = this.computeWindSpeed(this.angle, this.ambientWind);
      this.displayWindSpeed = this.windSpeed;
      this.cupRotation = Math.random() * Math.PI * 2;

      this.fouledTimer = 0;
      this.pulseFlash = 0;
      this.pulseColor = '#C5A46D';
      this.errorShake = 0;

      // Layout bounds (updated dynamically on canvas resize)
      this.x = 0;
      this.y = 0;
      this.width = 180;
      this.height = 280;
      this.rotorCenter = { x: 0, y: 0 };
      this.conduitAnchor = { x: 0, y: 0 };
    }

    static intakeFactor(angleDeg) {
      const clamped = Math.max(0, Math.min(180, angleDeg));
      const rad = (clamped * Math.PI) / 180;
      return 0.15 + 0.85 * ((1 - Math.cos(rad)) * 0.5);
    }

    computeWindSpeed(angleDeg, ambient) {
      const factor = AnemometerTower.intakeFactor(angleDeg);
      const foulDrag = this.fouledTimer > 0 ? 0.68 : 1;
      return ambient * factor * foulDrag;
    }

    solveIdealAngle() {
      const effectiveAmbient = Math.max(1, this.ambientWind);
      const desiredFactor = this.targetSpeed / effectiveAmbient;
      const normalized = Math.max(0, Math.min(1, (desiredFactor - 0.15) / 0.85));
      const cosVal = Math.max(-1, Math.min(1, 1 - 2 * normalized));
      return (Math.acos(cosVal) * 180) / Math.PI;
    }

    setLayout(x, y, width, height) {
      this.x = x;
      this.y = y;
      this.width = width;
      this.height = height;
      this.rotorCenter = {
        x: x + width * 0.5,
        y: y + height * 0.30
      };
      this.conduitAnchor = {
        x: x + width * 0.5,
        y: y + height
      };
    }

    containsPoint(px, py) {
      return px >= this.x && px <= this.x + this.width && py >= this.y && py <= this.y + this.height;
    }

    isBalanced() {
      return this.fouledTimer <= 0 && Math.abs(this.windSpeed - this.targetSpeed) <= this.tolerance;
    }

    getImbalanceMagnitude() {
      const diff = Math.abs(this.windSpeed - this.targetSpeed);
      return Math.max(0, diff - this.tolerance);
    }

    adjustAngle(deltaDeg) {
      if (this.fouledTimer > 0) {
        this.errorShake = 0.28;
        return { moved: false, fouled: true, towardTarget: false };
      }
      const prevDiff = Math.abs(this.windSpeed - this.targetSpeed);
      const nextAngle = Math.max(this.minAngle, Math.min(this.maxAngle, this.angle + deltaDeg));
      const moved = Math.abs(nextAngle - this.angle) > 0.01;
      this.angle = nextAngle;
      this.windSpeed = this.computeWindSpeed(this.angle, this.ambientWind);
      const nextDiff = Math.abs(this.windSpeed - this.targetSpeed);
      return {
        moved,
        fouled: false,
        towardTarget: nextDiff < prevDiff - 0.05
      };
    }

    applyRhythmNudge(maxStepDeg, grade) {
      if (this.fouledTimer > 0) {
        if (grade === 'PERFECT') {
          this.fouledTimer = 0;
          this.triggerFlash('#C5A46D');
          return { clearedFoul: true, delta: 0 };
        }
        this.errorShake = 0.3;
        return { clearedFoul: false, delta: 0 };
      }

      const ideal = this.solveIdealAngle();
      const diff = ideal - this.angle;
      const step = Math.sign(diff) * Math.min(Math.abs(diff), maxStepDeg);
      this.angle = Math.max(this.minAngle, Math.min(this.maxAngle, this.angle + step));
      this.windSpeed = this.computeWindSpeed(this.angle, this.ambientWind);
      this.triggerFlash(grade === 'PERFECT' ? '#C5A46D' : '#4B6B47');
      return { clearedFoul: false, delta: step };
    }

    foul(duration = 2.6) {
      this.fouledTimer = Math.max(this.fouledTimer, duration);
      this.errorShake = 0.38;
      this.triggerFlash('#A83232');
    }

    triggerFlash(color) {
      this.pulseFlash = 1;
      this.pulseColor = color;
    }

    update(dt, elapsedTime) {
      if (this.gustAmp > 0) {
        this.ambientWind =
          this.ambientBaseWind +
          Math.sin(elapsedTime * this.gustFreq + this.gustPhase) * this.gustAmp +
          Math.cos(elapsedTime * this.gustFreq * 0.55 + this.gustPhase) * (this.gustAmp * 0.45);
      } else {
        this.ambientWind = this.ambientBaseWind;
      }

      if (this.fouledTimer > 0) {
        this.fouledTimer = Math.max(0, this.fouledTimer - dt);
      }

      this.windSpeed = this.computeWindSpeed(this.angle, this.ambientWind);
      this.displayWindSpeed += (this.windSpeed - this.displayWindSpeed) * Math.min(1, dt * 11);
      this.displayAngle += (this.angle - this.displayAngle) * Math.min(1, dt * 14);

      const spinRate = 0.6 + (this.displayWindSpeed / 12) * 1.45;
      this.cupRotation = (this.cupRotation + spinRate * dt) % (Math.PI * 2);

      if (this.pulseFlash > 0) {
        this.pulseFlash = Math.max(0, this.pulseFlash - dt * 2.4);
      }
      if (this.errorShake > 0) {
        this.errorShake = Math.max(0, this.errorShake - dt);
      }
    }

  }

  global.Inkstorm = global.Inkstorm || {};
  global.Inkstorm.AnemometerTower = AnemometerTower;
})(window);
