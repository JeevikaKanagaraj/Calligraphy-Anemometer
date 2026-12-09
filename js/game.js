(function (global) {
  'use strict';

  class InkstormGame {
    constructor() {
      const ns = global.Inkstorm;
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');

      this.storage = new ns.StorageManager();
      this.sound = new ns.SoundEngine(this.storage.getSettings());
      this.particles = new ns.ParticleSystem();
      this.pressureGauge = new ns.CentralPressureGauge();
      this.inkSpills = new ns.InkSpillManager();
      this.player = new ns.PlayerState();

      this.state = 'MAIN_MENU';
      this.previousPlayState = 'LEVEL_1_PLAY';
      this.currentLevel = ns.LEVELS[1];
      this.towers = [];

      this.tutorialStep = 0;
      this.beatPhase = 0;
      this.beatCount = 0;
      this.warningCooldown = 0;
      this.lastTimestamp = 0;
      this.canvasWidth = 1000;
      this.canvasHeight = 520;
      this.dpr = 1;

      this.ui = new ns.UIManager({
        onButtonClick: () => {
          this.sound.unlock();
          this.sound.playClick();
        },
        onPlayGame: () => {
          const runTutorial = !this.storage.hasCompletedTutorial();
          this.startLevel(1, runTutorial);
        },
        onOpenLevelSelect: () => this.setState('LEVEL_SELECT'),
        onOpenHowToPlay: () => this.setState('HOW_TO_PLAY'),
        onOpenSettings: () => this.setState('SETTINGS'),
        onReturnToMenu: () => this.setState('MAIN_MENU'),
        onStartLevel: (lvlId, forceTutorial) => this.startLevel(lvlId, forceTutorial),
        onRestartLevel: () => this.restartCurrentLevel(),
        onTogglePause: () => this.togglePause(),
        onToggleSound: () => this.toggleSound(),
        onToggleMetronome: () => this.toggleMetronome(),
        onChangeVolume: (vol) => this.changeVolume(vol),
        onResetScores: () => {
          this.storage.resetScores();
          this.ui.refreshLedger(this.storage);
        },
        onSelectTower: (idx) => this.selectTower(idx),
        onAdjustAngle: (dir) => this.adjustSelectedTowerAngle(dir),
        onRhythmPulse: () => this.triggerRhythmPulse(),
        onSkipTutorial: () => this.skipTutorial()
      });

      this.controls = new ns.InputController({
        canvas: this.canvas,
        isGameplayActive: () => this.isPlayingState(),
        onSelectTower: (idx) => this.selectTower(idx),
        onAdjustAngle: (dir) => this.adjustSelectedTowerAngle(dir),
        onRhythmPulse: () => this.triggerRhythmPulse(),
        onTogglePause: () => this.togglePause(),
        onRestartLevel: () => this.restartCurrentLevel(),
        onToggleSound: () => this.toggleSound(),
        onCanvasClick: (x, y) => this.handleCanvasClick(x, y)
      });
    }

    init() {
      this.controls.attach();
      this.ui.syncSettings(this.storage.getSettings());
      this.ui.refreshLedger(this.storage);
      this.setState('MAIN_MENU');

      this.resizeCanvas();
      global.addEventListener('resize', () => this.resizeCanvas());
      if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
        const ro = new ResizeObserver(() => this.resizeCanvas());
        ro.observe(this.canvas.parentElement);
      }

      this.lastTimestamp = performance.now();
      requestAnimationFrame((ts) => this.loop(ts));
    }

    isPlayingState() {
      return (
        this.state === 'LEVEL_1_TUTORIAL' ||
        this.state === 'LEVEL_1_PLAY' ||
        this.state === 'LEVEL_2_PLAY'
      );
    }

    setState(nextState) {
      this.state = nextState;
      this.ui.showState(nextState);
      if (nextState === 'MAIN_MENU' || nextState === 'LEVEL_SELECT') {
        this.ui.refreshLedger(this.storage);
      }
      if (nextState === 'LEVEL_1_TUTORIAL') {
        const step = this.currentLevel.tutorialSteps[this.tutorialStep];
        this.ui.updateTutorialCallout(
          true,
          step,
          this.tutorialStep,
          this.currentLevel.tutorialSteps.length
        );
      } else {
        this.ui.updateTutorialCallout(false, null, 0, 0);
      }
    }

    toggleSound() {
      this.sound.unlock();
      const next = !this.sound.enabled;
      this.sound.setEnabled(next);
      const saved = this.storage.updateSettings({ soundEnabled: next });
      this.ui.syncSettings(saved);
    }

    toggleMetronome() {
      this.sound.unlock();
      const next = !this.sound.metronomeEnabled;
      this.sound.setMetronomeEnabled(next);
      const saved = this.storage.updateSettings({ metronomeEnabled: next });
      this.ui.syncSettings(saved);
    }

    changeVolume(vol) {
      this.sound.unlock();
      this.sound.setVolume(vol);
      const saved = this.storage.updateSettings({ volume: vol });
      this.ui.syncSettings(saved);
    }

    startLevel(levelId, forceTutorial = false) {
      const ns = global.Inkstorm;
      const lvl = ns.LEVELS[levelId] || ns.LEVELS[1];
      this.currentLevel = lvl;
      this.player.reset(lvl.id);
      this.particles.clear();

      this.towers = lvl.towers.map((cfg) => new ns.AnemometerTower(cfg));
      this.pressureGauge.reset(lvl.initialPressure, lvl.redline);
      this.inkSpills.configure(lvl);

      this.beatPhase = 0;
      this.beatCount = 0;
      this.warningCooldown = 0;

      const useTutorial = lvl.id === 1 && (forceTutorial || !this.storage.hasCompletedTutorial());
      this.tutorialStep = 0;
      // Start on Tower II in tutorial so Step 1 ("Select Tower I") is an interactive action
      this.player.selectedTowerIndex = useTutorial ? 1 : 0;

      this.ui.buildTowerButtons(this.towers);
      this.setState(useTutorial ? 'LEVEL_1_TUTORIAL' : lvl.id === 1 ? 'LEVEL_1_PLAY' : 'LEVEL_2_PLAY');
      this.resizeCanvas();
      this.ui.updateHUD(this.currentLevel, this.player, this.towers, this.pressureGauge, this.beatPhase);
    }

    restartCurrentLevel() {
      const keepTutorial = this.state === 'LEVEL_1_TUTORIAL';
      this.startLevel(this.currentLevel.id, keepTutorial);
    }

    skipTutorial() {
      if (this.state === 'LEVEL_1_TUTORIAL') {
        this.storage.markTutorialCompleted();
        this.setState('LEVEL_1_PLAY');
      }
    }

    togglePause() {
      if (this.isPlayingState()) {
        this.previousPlayState = this.state;
        this.setState('PAUSED');
      } else if (this.state === 'PAUSED') {
        this.setState(this.previousPlayState);
      }
    }

    selectTower(index) {
      if (!this.isPlayingState()) return;
      if (index < 0 || index >= this.towers.length) return;
      this.sound.unlock();
      this.player.selectedTowerIndex = index;
      this.sound.playSelectTower(index);

      if (this.state === 'LEVEL_1_TUTORIAL' && this.tutorialStep === 0 && index === 0) {
        this._advanceTutorialStep();
      }
    }

    evaluateRhythmGrade() {
      const beatDuration = 60 / this.currentLevel.bpm;
      const distPhase = Math.min(this.beatPhase, 1 - this.beatPhase);
      const dtBeat = distPhase * beatDuration;
      if (dtBeat <= 0.125) return 'PERFECT';
      if (dtBeat <= 0.23) return 'GOOD';
      return 'MISS';
    }

    adjustSelectedTowerAngle(direction) {
      if (!this.isPlayingState()) return;
      this.sound.unlock();
      const tower = this.towers[this.player.selectedTowerIndex];
      if (!tower) return;

      const stepDeg = 7 * direction;
      const result = tower.adjustAngle(stepDeg);

      if (result.fouled) {
        this.sound.playInkSplash();
        this.particles.spawnFloatingText(tower.rotorCenter.x, tower.rotorCenter.y - 36, 'JAMMED!', '#A83232', 16);
        this.pressureGauge.addPressure(2);
        return;
      }

      this.sound.playRotorStep(direction);
      const grade = this.evaluateRhythmGrade();

      if (!result.towardTarget && Math.abs(tower.windSpeed - tower.targetSpeed) > tower.tolerance) {
        // Incorrect adjustment moving away from target raises pressure & resets combo
        this.pressureGauge.addPressure(2.4);
        this.player.recordRhythmResult('MISS', 0);
        this.particles.spawnFloatingText(tower.rotorCenter.x, tower.rotorCenter.y - 38, 'OFF COURSE', '#A83232', 15);
      } else if (grade === 'PERFECT' || grade === 'GOOD') {
        this.player.recordRhythmResult(grade, 75);
        this.pressureGauge.addPressure(grade === 'PERFECT' ? -2.2 : -1.1);
        tower.triggerFlash(grade === 'PERFECT' ? '#C5A46D' : '#4B6B47');
        this.particles.spawnGoldenSparks(tower.rotorCenter.x, tower.rotorCenter.y, grade === 'PERFECT' ? 10 : 6);
        this.particles.spawnFloatingText(
          tower.rotorCenter.x,
          tower.rotorCenter.y - 38,
          grade === 'PERFECT' ? 'PERFECT!' : 'GOOD',
          grade === 'PERFECT' ? '#7C5815' : '#4B6B47',
          17
        );
      } else {
        // Neutral manual step (only slight pressure if pushing limits)
        if (!result.moved) {
          this.pressureGauge.addPressure(1.5);
        }
      }

      if (this.state === 'LEVEL_1_TUTORIAL' && this.tutorialStep === 1 && this.towers[0].isBalanced()) {
        this._advanceTutorialStep();
      }
    }

    triggerRhythmPulse() {
      if (!this.isPlayingState()) return;
      this.sound.unlock();
      const tower = this.towers[this.player.selectedTowerIndex];
      if (!tower) return;

      const grade = this.evaluateRhythmGrade();
      this.sound.playRhythmResult(grade, this.player.combo);

      if (grade === 'PERFECT' || grade === 'GOOD') {
        const nudge = grade === 'PERFECT' ? 9 : 4.5;
        const nudgeRes = tower.applyRhythmNudge(nudge, grade);
        this.player.recordRhythmResult(grade, 140);
        this.pressureGauge.addPressure(grade === 'PERFECT' ? -5.5 : -3.0);

        // In Level 2, a PERFECT pulse also disperses an approaching ink spill targeting this tower!
        if (grade === 'PERFECT' && this.inkSpills.active) {
          const cleared = this.inkSpills.disperseTargetingTower(tower.index);
          if (cleared) {
            this.player.inkBlotted += 1;
            this.player.addScore(60);
            this.sound.playInkBlot();
            this.particles.spawnInkBurst(cleared.x, cleared.y, 14, '#25221E', 130);
            this.particles.spawnFloatingText(cleared.x, cleared.y - 16, 'DISPERSED +60', '#C5A46D', 15);
          }
        }

        if (nudgeRes.clearedFoul) {
          this.particles.spawnFloatingText(tower.rotorCenter.x, tower.rotorCenter.y - 42, 'CLEANSED!', '#C5A46D', 18);
        } else {
          this.particles.spawnGoldenSparks(tower.rotorCenter.x, tower.rotorCenter.y, grade === 'PERFECT' ? 16 : 9);
          this.particles.spawnFloatingText(
            tower.rotorCenter.x,
            tower.rotorCenter.y - 40,
            grade === 'PERFECT' ? 'PERFECT!' : 'GOOD!',
            grade === 'PERFECT' ? '#7C5815' : '#4B6B47',
            grade === 'PERFECT' ? 21 : 18
          );
        }

        if (this.state === 'LEVEL_1_TUTORIAL' && this.tutorialStep === 2) {
          this._advanceTutorialStep();
        }
      } else {
        this.player.recordRhythmResult('MISS', 0);
        this.pressureGauge.addPressure(5.0);
        tower.errorShake = 0.25;
        this.particles.spawnInkBurst(tower.rotorCenter.x, tower.rotorCenter.y, 8, '#A83232', 80);
        this.particles.spawnFloatingText(tower.rotorCenter.x, tower.rotorCenter.y - 38, 'MISS!', '#A83232', 18);
      }
    }

    handleCanvasClick(x, y) {
      this.sound.unlock();

      // Priority 1: check ink spills so player can blot them cleanly
      if (this.inkSpills.active) {
        const blotted = this.inkSpills.blotAtPoint(x, y);
        if (blotted) {
          this.player.inkBlotted += 1;
          this.player.addScore(50);
          this.sound.playInkBlot();
          this.particles.spawnInkBurst(blotted.x, blotted.y, 16, '#25221E', 135);
          this.particles.spawnFloatingText(blotted.x, blotted.y - 14, 'BLOTTED +50', '#4B6B47', 16);
          return;
        }
      }

      // Priority 2: check tower selection
      for (const tower of this.towers) {
        if (tower.containsPoint(x, y)) {
          this.selectTower(tower.index);
          return;
        }
      }
    }

    _advanceTutorialStep() {
      const steps = this.currentLevel.tutorialSteps;
      if (this.tutorialStep < steps.length - 1) {
        this.tutorialStep += 1;
        this.ui.updateTutorialCallout(true, steps[this.tutorialStep], this.tutorialStep, steps.length);
      } else {
        this.storage.markTutorialCompleted();
        this.setState('LEVEL_1_PLAY');
      }
    }

    resizeCanvas() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      this.dpr = Math.min(2, global.devicePixelRatio || 1);
      this.canvasWidth = rect.width;
      this.canvasHeight = rect.height;
      this.canvas.width = Math.round(rect.width * this.dpr);
      this.canvas.height = Math.round(rect.height * this.dpr);

      this.particles.resize(this.canvasWidth, this.canvasHeight);
      this._layoutLaboratory();
    }

    _layoutLaboratory() {
      const w = this.canvasWidth;
      const h = this.canvasHeight;
      const count = this.towers.length;
      if (!count) return;

      const gaugeRadius = Math.max(54, Math.min(76, Math.min(w * 0.085, h * 0.17)));
      const topSafe = this.state === 'LEVEL_1_TUTORIAL' ? Math.min(115, h * 0.24) : 18;
      const towerH = Math.max(190, Math.min(280, h - topSafe - 24));

      if (count === 3) {
        // Place Central Pressure Gauge slightly below center, 3 towers arranged symmetrically
        this.pressureGauge.setLayout(w * 0.5, h * 0.67, gaugeRadius);
        const towerW = Math.max(150, Math.min(210, (w - gaugeRadius * 2.8) / 3.4));
        const positions = [
          { cx: w * 0.18, cy: topSafe + towerH * 0.5 },
          { cx: w * 0.50, cy: Math.max(topSafe + towerH * 0.36, h * 0.27) },
          { cx: w * 0.82, cy: topSafe + towerH * 0.5 }
        ];
        const compactH = Math.min(towerH, h * 0.56);
        this.towers.forEach((t, idx) => {
          const p = positions[idx];
          const hUsed = idx === 1 ? Math.min(towerH * 0.88, h * 0.43) : compactH;
          const topY = idx === 1 ? Math.max(12, topSafe * 0.5) : Math.max(18, (h - hUsed) * 0.5);
          t.setLayout(p.cx - towerW / 2, topY, towerW, hUsed);
        });
      } else {
        // 4 Towers: 2 on left, Central Gauge in middle, 2 on right
        this.pressureGauge.setLayout(w * 0.5, h * 0.5, gaugeRadius);
        const sideSpace = (w - gaugeRadius * 2.9) / 2;
        const towerW = Math.max(138, Math.min(198, sideSpace * 0.45));
        const hUsed = Math.max(180, Math.min(270, h - 36));
        const topY = (h - hUsed) / 2;

        const leftStart = Math.max(14, (w * 0.5 - gaugeRadius - 24 - towerW * 2) * 0.5);
        const rightStart = w * 0.5 + gaugeRadius + 24 + Math.max(0, (w * 0.5 - gaugeRadius - 24 - towerW * 2 - 14) * 0.5);

        const xs = [
          leftStart,
          leftStart + towerW + 16,
          rightStart,
          rightStart + towerW + 16
        ];

        this.towers.forEach((t, idx) => {
          t.setLayout(xs[idx], topY, towerW, hUsed);
        });
      }
    }

    loop(timestamp) {
      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      const dt = Math.min(0.05, Math.max(0, rawDt));

      if (this.state === 'MAIN_MENU') {
        this.ui.updateMenuAnimation(dt);
      } else if (this.isPlayingState()) {
        this.updateGameplay(dt, timestamp / 1000);
        this.renderGameplay(timestamp / 1000);
      } else if (this.state === 'PAUSED') {
        this.renderGameplay(timestamp / 1000);
      }

      requestAnimationFrame((ts) => this.loop(ts));
    }

    updateGameplay(dt, timeSec) {
      const lvl = this.currentLevel;
      this.player.elapsedTime += dt;
      if (this.player.lastJudgmentTimer > 0) {
        this.player.lastJudgmentTimer = Math.max(0, this.player.lastJudgmentTimer - dt);
      }

      // Rhythm Metronome Phase
      const beatsPerSec = lvl.bpm / 60;
      const prevPhase = this.beatPhase;
      this.beatPhase = (this.beatPhase + dt * beatsPerSec) % 1;
      if (this.beatPhase < prevPhase) {
        this.beatCount += 1;
        this.sound.playMetronomeBeat(this.beatCount % 4 === 0);
      }

      // Update Towers & compute net pressure drift
      let totalImbalance = 0;
      let balancedCount = 0;
      for (const tower of this.towers) {
        tower.update(dt, this.player.elapsedTime);
        if (tower.isBalanced()) {
          balancedCount += 1;
        } else {
          totalImbalance += tower.getImbalanceMagnitude();
        }
      }

      // Update Central Pressure
      const pressureIncrease = totalImbalance * lvl.pressureSensitivity * dt;
      const pressureRelief =
        balancedCount === this.towers.length
          ? lvl.pressureReliefRate * 2.2 * dt
          : balancedCount * lvl.pressureReliefRate * 0.45 * dt;

      // Keep tutorial calm during first 3 guided steps so player isn't rushed
      const inEarlyTutorial = this.state === 'LEVEL_1_TUTORIAL' && this.tutorialStep < 3;
      if (inEarlyTutorial) {
        this.pressureGauge.pressure = Math.min(48, Math.max(15, this.pressureGauge.pressure + (pressureIncrease - pressureRelief) * 0.35));
      } else {
        this.pressureGauge.addPressure(pressureIncrease - pressureRelief);
      }
      this.pressureGauge.update(dt);

      // Warning chime when over redline
      if (this.warningCooldown > 0) this.warningCooldown -= dt;
      if (this.pressureGauge.isOverRedline() && this.warningCooldown <= 0) {
        this.sound.playWarning();
        this.warningCooldown = 1.4;
      }

      // Update Ink Spills (Level 2)
      this.inkSpills.update(dt, this.towers, this.canvasWidth, this.canvasHeight, (hitTower, spill) => {
        hitTower.foul(2.6);
        this.player.inkCollisions += 1;
        this.player.addScore(-50);
        this.player.combo = 0;
        this.pressureGauge.addPressure(9);
        this.sound.playInkSplash();
        this.particles.spawnInkBurst(spill.x, spill.y, 24, '#25221E', 180);
        this.particles.spawnFloatingText(hitTower.rotorCenter.x, hitTower.rotorCenter.y - 44, 'INK HIT -50', '#A83232', 17);
      });

      this.particles.update(dt, lvl.windVisualMultiplier);

      // Stability Check & Win/Lose Conditions
      const allBalanced = balancedCount === this.towers.length;
      const safePressure = !this.pressureGauge.isOverRedline();

      if (allBalanced && safePressure && !inEarlyTutorial) {
        this.player.stabilityTimer += dt;
        this.player.addScore(18 * dt);
      } else {
        this.player.stabilityTimer = Math.max(0, this.player.stabilityTimer - dt * 1.4);
      }

      this.ui.updateHUD(lvl, this.player, this.towers, this.pressureGauge, this.beatPhase);

      if (this.pressureGauge.isRuptured()) {
        this._handleGameOver();
        return;
      }

      if (this.player.stabilityTimer >= lvl.requiredStability) {
        this._handleLevelComplete();
      }
    }

    _buildRunSummary(won) {
      const lvl = this.currentLevel;
      const prevBest = this.storage.getLevelBest(lvl.id);
      const bestScore = Math.max(this.player.score, prevBest ? prevBest.score : 0);
      return {
        level: lvl.id,
        levelName: lvl.title,
        score: this.player.score,
        bestScore,
        accuracy: this.player.getAccuracyPercent(),
        successfulAdjustments: this.player.successfulAdjustments,
        totalAttempts: this.player.totalAttempts,
        rhythmSummary: this.player.getRhythmSummary(),
        bestCombo: this.player.bestCombo,
        timeSec: this.player.elapsedTime,
        inkBlotted: this.player.inkBlotted,
        inkCollisions: this.player.inkCollisions,
        won
      };
    }

    _handleLevelComplete() {
      const lvl = this.currentLevel;
      // Completion & clean-chamber bonuses
      const timeBonus = Math.max(100, Math.round(650 - this.player.elapsedTime * 6));
      const cleanBonus = this.player.inkCollisions === 0 ? 300 : Math.max(0, 200 - this.player.inkCollisions * 50);
      this.player.addScore(timeBonus + cleanBonus);

      if (lvl.id === 1) {
        this.storage.markTutorialCompleted();
      }

      const summary = this._buildRunSummary(true);
      this.storage.recordRun(summary);
      this.sound.playLevelComplete();
      this.particles.spawnGoldenSparks(this.pressureGauge.cx, this.pressureGauge.cy, 32);

      if (lvl.id === 1) {
        this.ui.populateResults('complete-stats', summary);
        this.setState('LEVEL_COMPLETE');
      } else {
        const rank =
          summary.accuracy >= 88 && summary.inkCollisions <= 1
            ? 'Grand Aeromancer (S-Rank)'
            : summary.accuracy >= 70
              ? 'Master of Brass & Gale (A-Rank)'
              : 'Observatory Apprentice (B-Rank)';
        const rankEl = document.getElementById('final-rank-badge');
        if (rankEl) rankEl.textContent = `Rank: ${rank}`;
        this.ui.populateResults('final-stats', summary);
        this.setState('FINAL_RESULTS');
      }
    }

    _handleGameOver() {
      const summary = this._buildRunSummary(false);
      this.storage.recordRun(summary);
      this.sound.playGameOver();
      this.particles.spawnInkBurst(this.pressureGauge.cx, this.pressureGauge.cy, 44, '#25221E', 240);
      this.ui.populateResults('gameover-stats', summary);
      this.setState('GAME_OVER');
    }

    renderGameplay(timeSec) {
      const ctx = this.ctx;
      const w = this.canvasWidth;
      const h = this.canvasHeight;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, w, h);

      // Manuscript background grid & compass markings
      this._drawLaboratoryBackdrop(ctx, w, h);

      // Flowing wind ribbons
      this.particles.drawWindStreams(ctx);

      // Ink conduits linking each tower to the Central Pressure Gauge
      this._drawConduits(ctx);

      // Towers
      this.towers.forEach((tower) => {
        tower.draw(ctx, tower.index === this.player.selectedTowerIndex, this.beatPhase);
      });

      // Central Pressure Gauge
      this.pressureGauge.draw(
        ctx,
        this.player.stabilityTimer,
        this.currentLevel.requiredStability,
        timeSec
      );

      // Moving Ink Spills (Level 2)
      this.inkSpills.draw(ctx, this.towers);

      // Foreground ink particles & floating feedback
      this.particles.drawForeground(ctx);

      ctx.restore();
    }

    _drawLaboratoryBackdrop(ctx, w, h) {
      ctx.save();
      // Subtle sepia blueprint grid
      ctx.strokeStyle = 'rgba(121, 92, 59, 0.11)';
      ctx.lineWidth = 1;
      const step = 48;
      for (let gx = step; gx < w; gx += step) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = step; gy < h; gy += step) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Faint compass rose behind central gauge
      const cx = this.pressureGauge.cx;
      const cy = this.pressureGauge.cy;
      const roseR = this.pressureGauge.radius + 46;
      ctx.beginPath();
      ctx.arc(cx, cy, roseR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(121, 92, 59, 0.22)';
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    _drawConduits(ctx) {
      const gx = this.pressureGauge.cx;
      const gy = this.pressureGauge.cy;

      ctx.save();
      for (const tower of this.towers) {
        const ax = tower.x + tower.width * 0.5;
        const ay = tower.y + tower.height * 0.5;
        const balanced = tower.isBalanced();

        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo((ax + gx) * 0.5, gy, gx, gy);
        ctx.strokeStyle = balanced ? 'rgba(75, 107, 71, 0.45)' : 'rgba(168, 50, 50, 0.45)';
        ctx.lineWidth = balanced ? 3 : 4;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo((ax + gx) * 0.5, gy, gx, gy);
        ctx.strokeStyle = '#25221E';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  global.Inkstorm = global.Inkstorm || {};
  global.Inkstorm.InkstormGame = InkstormGame;
})(window);
