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

    draw(ctx, isSelected, beatPhase) {
      const shakeX = this.errorShake > 0 ? Math.sin(this.errorShake * 70) * 4 : 0;
      const x = this.x + shakeX;
      const y = this.y;
      const w = this.width;
      const h = this.height;
      const balanced = this.isBalanced();
      const fouled = this.fouledTimer > 0;

      ctx.save();

      // Tower shadow
      ctx.fillStyle = 'rgba(37, 34, 30, 0.14)';
      ctx.fillRect(x + 6, y + 7, w, h);

      // Scroll-parchment tower body
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, '#F5EBD5');
      grad.addColorStop(0.55, '#E8D9B5');
      grad.addColorStop(1, '#DAC394');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      // Selection highlight glow
      if (isSelected) {
        ctx.save();
        ctx.strokeStyle = '#C5A46D';
        ctx.lineWidth = 5;
        ctx.strokeRect(x - 4, y - 4, w + 8, h + 8);
        ctx.restore();
      }

      // Outer ink frame & inner manuscript border
      ctx.strokeStyle = fouled ? '#A83232' : '#25221E';
      ctx.lineWidth = isSelected ? 2.8 : 2;
      ctx.strokeRect(x, y, w, h);

      ctx.strokeStyle = '#795C3B';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);

      // Pulse flash overlay
      if (this.pulseFlash > 0) {
        ctx.save();
        ctx.globalAlpha = this.pulseFlash * 0.25;
        ctx.fillStyle = this.pulseColor;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
      }

      // Header Banner: Tower Roman numeral & Status Lamp
      ctx.fillStyle = '#25221E';
      ctx.font = `700 ${Math.max(12, Math.round(w * 0.088))}px Cinzel, Georgia, serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`TOWER ${this.roman}`, x + 12, y + 19);

      // Status Lamp
      const lampX = x + w - 18;
      const lampY = y + 19;
      ctx.beginPath();
      ctx.arc(lampX, lampY, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = fouled ? '#A83232' : balanced ? '#4B6B47' : '#C5A46D';
      ctx.fill();
      ctx.strokeStyle = '#25221E';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Divider
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 32);
      ctx.lineTo(x + w - 10, y + 32);
      ctx.strokeStyle = 'rgba(121, 92, 59, 0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // --- 1. Rotating Cup Anemometer & Angle Protractor ---
      const rx = x + w * 0.5;
      const ry = y + h * 0.32;
      const armLen = Math.min(w * 0.27, h * 0.16);

      // If selected, draw contracting rhythm ring around the rotor!
      if (isSelected) {
        const beatProximity = 1 - Math.abs(beatPhase - 0.5) * 2; // peaks near 0/1
        const ringScale = 1.05 + (1 - beatPhase) * 0.45;
        ctx.save();
        ctx.beginPath();
        ctx.arc(rx, ry, armLen * ringScale, 0, Math.PI * 2);
        ctx.strokeStyle = beatProximity < 0.25 ? 'rgba(197, 164, 109, 0.9)' : 'rgba(121, 92, 59, 0.38)';
        ctx.lineWidth = beatProximity < 0.25 ? 2.5 : 1.4;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.restore();
      }

      // Angle Protractor Arc (0° to 180°)
      const arcR = armLen + 11;
      ctx.beginPath();
      ctx.arc(rx, ry, arcR, Math.PI, 0, false);
      ctx.strokeStyle = 'rgba(121, 92, 59, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Rotor Intake Angle Pointer on protractor
      const pointerRad = Math.PI + (this.displayAngle / 180) * Math.PI;
      const px1 = rx + Math.cos(pointerRad) * (arcR - 5);
      const py1 = ry + Math.sin(pointerRad) * (arcR - 5);
      const px2 = rx + Math.cos(pointerRad) * (arcR + 7);
      const py2 = ry + Math.sin(pointerRad) * (arcR + 7);
      ctx.beginPath();
      ctx.moveTo(px1, py1);
      ctx.lineTo(px2, py2);
      ctx.strokeStyle = '#A83232';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // 4-Cup Anemometer Arms
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(this.cupRotation);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(armLen, 0);
        ctx.strokeStyle = '#25221E';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Hand-drawn cup hemisphere
        ctx.beginPath();
        ctx.arc(armLen, 0, 6.5, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? '#25221E' : '#795C3B';
        ctx.fill();
        ctx.strokeStyle = '#25221E';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Center brass hub
      ctx.beginPath();
      ctx.arc(rx, ry, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#C5A46D';
      ctx.fill();
      ctx.strokeStyle = '#25221E';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Angle label beneath rotor
      ctx.fillStyle = '#795C3B';
      ctx.font = `700 ${Math.max(11, Math.round(w * 0.072))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(`∠ ${Math.round(this.angle)}°`, rx, ry + armLen + 20);

      // --- 2. Wind-Speed Gauge Dial ---
      const gx = x + w * 0.5;
      const gy = y + h * 0.77;
      const gr = Math.min(w * 0.34, h * 0.175);

      // Dial Face
      ctx.beginPath();
      ctx.arc(gx, gy, gr, Math.PI, 0, false);
      ctx.closePath();
      ctx.fillStyle = '#F5EBD5';
      ctx.fill();
      ctx.strokeStyle = '#25221E';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Target acceptable band in green/gold
      const minT = Math.max(0, this.targetSpeed - this.tolerance) / this.maxGaugeSpeed;
      const maxT = Math.min(1, (this.targetSpeed + this.tolerance) / this.maxGaugeSpeed);
      ctx.beginPath();
      ctx.arc(gx, gy, gr - 5, Math.PI + minT * Math.PI, Math.PI + maxT * Math.PI, false);
      ctx.strokeStyle = 'rgba(75, 107, 71, 0.58)';
      ctx.lineWidth = 7;
      ctx.stroke();

      // Target tick mark
      const targetRatio = Math.min(1, Math.max(0, this.targetSpeed / this.maxGaugeSpeed));
      const targetAngle = Math.PI + targetRatio * Math.PI;
      ctx.beginPath();
      ctx.moveTo(gx + Math.cos(targetAngle) * (gr - 11), gy + Math.sin(targetAngle) * (gr - 11));
      ctx.lineTo(gx + Math.cos(targetAngle) * (gr + 2), gy + Math.sin(targetAngle) * (gr + 2));
      ctx.strokeStyle = '#C5A46D';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Live Wind Speed Needle
      const speedRatio = Math.min(1, Math.max(0, this.displayWindSpeed / this.maxGaugeSpeed));
      const needleAngle = Math.PI + speedRatio * Math.PI;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + Math.cos(needleAngle) * (gr - 4), gy + Math.sin(needleAngle) * (gr - 4));
      ctx.strokeStyle = balanced ? '#4B6B47' : '#A83232';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(gx, gy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#25221E';
      ctx.fill();

      // Numeric Speed & Target Readouts
      ctx.fillStyle = '#25221E';
      ctx.font = `700 ${Math.max(11, Math.round(w * 0.078))}px "JetBrains Mono", monospace`;
      ctx.fillText(`${this.displayWindSpeed.toFixed(1)} kn`, gx, gy + 15);

      ctx.fillStyle = balanced ? '#4B6B47' : '#795C3B';
      ctx.font = `600 ${Math.max(10, Math.round(w * 0.068))}px Cinzel, Georgia, serif`;
      ctx.fillText(
        fouled ? 'INK FOULED!' : balanced ? 'BALANCED ✓' : `TARGET ${this.targetSpeed.toFixed(0)} kn`,
        gx,
        gy + 31
      );

      // Ink Fouled Overlay if hit by Ink Spill
      if (fouled) {
        ctx.save();
        ctx.fillStyle = 'rgba(37, 34, 30, 0.72)';
        ctx.beginPath();
        ctx.arc(rx - 10, ry + 6, 18, 0, Math.PI * 2);
        ctx.arc(rx + 12, ry - 4, 15, 0, Math.PI * 2);
        ctx.arc(rx + 2, ry + 14, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F5EBD5';
        ctx.font = '700 11px Cinzel, Georgia, serif';
        ctx.fillText(`JAMMED ${this.fouledTimer.toFixed(1)}s`, rx, ry);
        ctx.restore();
      }

      ctx.restore();
    }
  }

  global.Inkstorm = global.Inkstorm || {};
  global.Inkstorm.AnemometerTower = AnemometerTower;
})(window);
