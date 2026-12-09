(function (global) {
  'use strict';

  class PlayerState {
    constructor() {
      this.reset(1);
    }

    reset(levelId) {
      this.levelId = levelId;
      this.selectedTowerIndex = 0;
      this.score = 0;
      this.combo = 0;
      this.bestCombo = 0;
      this.totalAttempts = 0;
      this.successfulAdjustments = 0;
      this.perfectCount = 0;
      this.goodCount = 0;
      this.missCount = 0;
      this.inkCollisions = 0;
      this.inkBlotted = 0;
      this.elapsedTime = 0;
      this.stabilityTimer = 0;
      this.lastJudgment = '—';
      this.lastJudgmentTimer = 0;
    }

    addScore(delta) {
      this.score = Math.max(0, Math.round(this.score + delta));
    }

    recordRhythmResult(grade, basePoints) {
      this.totalAttempts += 1;
      this.lastJudgment = grade;
      this.lastJudgmentTimer = 1.0;

      if (grade === 'PERFECT') {
        this.combo += 1;
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        this.successfulAdjustments += 1;
        this.perfectCount += 1;
        const mult = 1 + Math.min(2.5, (this.combo - 1) * 0.15);
        this.addScore(basePoints * mult);
      } else if (grade === 'GOOD') {
        this.combo += 1;
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        this.successfulAdjustments += 1;
        this.goodCount += 1;
        const mult = 1 + Math.min(2.0, (this.combo - 1) * 0.1);
        this.addScore(basePoints * 0.65 * mult);
      } else {
        this.combo = 0;
        this.missCount += 1;
        this.addScore(-25);
      }
    }

    getAccuracyPercent() {
      if (this.totalAttempts === 0) return 100;
      return Math.round((this.successfulAdjustments / this.totalAttempts) * 100);
    }

    getRhythmSummary() {
      return `${this.perfectCount}P / ${this.goodCount}G / ${this.missCount}M`;
    }
  }

  global.Inkstorm = global.Inkstorm || {};
  global.Inkstorm.PlayerState = PlayerState;
})(window);
