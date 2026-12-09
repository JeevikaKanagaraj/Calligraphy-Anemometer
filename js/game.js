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


  }

  global.Inkstorm = global.Inkstorm || {};
  global.Inkstorm.InkstormGame = InkstormGame;
})(window);
