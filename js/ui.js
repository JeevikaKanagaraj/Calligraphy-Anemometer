(function (global) {
  'use strict';

  const ROMAN = ['I', 'II', 'III', 'IV'];

  class UIManager {
    constructor(callbacks) {
      this.cb = callbacks;
      this.screens = {
        MAIN_MENU: document.getElementById('menu-screen'),
        LEVEL_SELECT: document.getElementById('level-select-screen'),
        HOW_TO_PLAY: document.getElementById('how-to-play-screen'),
        SETTINGS: document.getElementById('settings-screen'),
        GAME: document.getElementById('game-screen')
      };

      this.overlayBackdrop = document.getElementById('overlay-backdrop');
      this.overlays = {
        PAUSED: document.getElementById('pause-screen'),
        LEVEL_COMPLETE: document.getElementById('level-complete-screen'),
        GAME_OVER: document.getElementById('game-over-screen'),
        FINAL_RESULTS: document.getElementById('final-results-screen')
      };

      this.menuCanvas = document.getElementById('menu-anemometer-canvas');
      this.menuCtx = this.menuCanvas ? this.menuCanvas.getContext('2d') : null;
      this.menuRotation = 0;

      this._bindButtons();
    }

    _bindButtons() {
      const click = (id, fn) => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener('click', () => {
            this.cb.onButtonClick();
            fn();
          });
        }
      };

      // Main Menu
      click('btn-play-game', () => this.cb.onPlayGame());
      click('btn-level-select', () => this.cb.onOpenLevelSelect());
      click('btn-how-to-play', () => this.cb.onOpenHowToPlay());
      click('btn-settings', () => this.cb.onOpenSettings());
      click('btn-menu-sound', () => this.cb.onToggleSound());

      // Level Select
      click('btn-start-lvl1', () => this.cb.onStartLevel(1, false));
      click('btn-replay-tutorial', () => this.cb.onStartLevel(1, true));
      click('btn-start-lvl2', () => this.cb.onStartLevel(2, false));
      click('btn-level-back', () => this.cb.onReturnToMenu());

      // How to Play
      click('btn-howto-play-now', () => this.cb.onPlayGame());
      click('btn-howto-back', () => this.cb.onReturnToMenu());

      // Settings
      click('btn-setting-sound', () => this.cb.onToggleSound());
      click('btn-setting-metronome', () => this.cb.onToggleMetronome());
      click('btn-settings-back', () => this.cb.onReturnToMenu());

      const resetBtn = document.getElementById('btn-setting-reset-scores');
      if (resetBtn) {
        let confirmArmed = false;
        let resetTimer = null;
        resetBtn.addEventListener('click', () => {
          this.cb.onButtonClick();
          if (!confirmArmed) {
            confirmArmed = true;
            resetBtn.textContent = 'Click Again to Confirm';
            clearTimeout(resetTimer);
            resetTimer = setTimeout(() => {
              confirmArmed = false;
              resetBtn.textContent = 'Clear Ledger';
            }, 3000);
          } else {
            confirmArmed = false;
            clearTimeout(resetTimer);
            resetBtn.textContent = 'Ledger Cleared';
            this.cb.onResetScores();
            setTimeout(() => {
              resetBtn.textContent = 'Clear Ledger';
            }, 1400);
          }
        });
      }

      const bindSlider = (id) => {
        const slider = document.getElementById(id);
        if (slider) {
          slider.addEventListener('input', (e) => {
            this.cb.onChangeVolume(Number(e.target.value) / 100);
          });
        }
      };
      bindSlider('setting-volume-slider');
      bindSlider('pause-volume-slider');

      // Gameplay HUD controls
      click('btn-hud-sound', () => this.cb.onToggleSound());
      click('btn-hud-restart', () => this.cb.onRestartLevel());
      click('btn-hud-pause', () => this.cb.onTogglePause());
      click('btn-rotate-left', () => this.cb.onAdjustAngle(-1));
      click('btn-rotate-right', () => this.cb.onAdjustAngle(1));
      click('btn-rhythm-pulse', () => this.cb.onRhythmPulse());
      click('btn-skip-tutorial', () => this.cb.onSkipTutorial());

      // Overlays
      click('btn-resume', () => this.cb.onTogglePause());
      click('btn-pause-sound', () => this.cb.onToggleSound());
      click('btn-pause-metronome', () => this.cb.onToggleMetronome());
      click('btn-pause-restart', () => this.cb.onRestartLevel());
      click('btn-pause-menu', () => this.cb.onReturnToMenu());

      click('btn-next-level', () => this.cb.onStartLevel(2, false));
      click('btn-complete-restart', () => this.cb.onRestartLevel());
      click('btn-complete-menu', () => this.cb.onReturnToMenu());

      click('btn-gameover-restart', () => this.cb.onRestartLevel());
      click('btn-gameover-menu', () => this.cb.onReturnToMenu());

      click('btn-play-again', () => this.cb.onStartLevel(1, false));
      click('btn-final-levels', () => this.cb.onOpenLevelSelect());
      click('btn-final-menu', () => this.cb.onReturnToMenu());
    }

    showState(stateName) {
      const isGameView = [
        'LEVEL_1_TUTORIAL',
        'LEVEL_1_PLAY',
        'LEVEL_2_PLAY',
        'PAUSED',
        'LEVEL_COMPLETE',
        'GAME_OVER',
        'FINAL_RESULTS'
      ].includes(stateName);

      Object.entries(this.screens).forEach(([key, el]) => {
        if (!el) return;
        const active = isGameView ? key === 'GAME' : key === stateName;
        el.classList.toggle('screen--active', active);
      });

      const activeOverlay = ['PAUSED', 'LEVEL_COMPLETE', 'GAME_OVER', 'FINAL_RESULTS'].includes(stateName)
        ? stateName
        : null;

      if (this.overlayBackdrop) {
        this.overlayBackdrop.classList.toggle('hidden', !activeOverlay);
      }

      Object.entries(this.overlays).forEach(([key, el]) => {
        if (!el) return;
        el.classList.toggle('hidden', key !== activeOverlay);
      });
    }

    syncSettings(settings) {
      const onOff = settings.soundEnabled ? 'ON' : 'OFF';
      const metOnOff = settings.metronomeEnabled ? 'ON' : 'OFF';
      const pct = Math.round(settings.volume * 100);

      const menuSoundLabel = document.getElementById('menu-sound-label');
      if (menuSoundLabel) menuSoundLabel.textContent = onOff;
      const menuBtn = document.getElementById('btn-menu-sound');
      if (menuBtn) menuBtn.setAttribute('aria-pressed', String(settings.soundEnabled));

      ['btn-setting-sound', 'btn-pause-sound'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = onOff;
      });

      ['btn-setting-metronome', 'btn-pause-metronome'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = metOnOff;
      });

      const hudSound = document.getElementById('btn-hud-sound');
      if (hudSound) hudSound.textContent = settings.soundEnabled ? '🔊' : '🔇';

      const volVal = document.getElementById('setting-volume-value');
      if (volVal) volVal.textContent = `${pct}%`;

      ['setting-volume-slider', 'pause-volume-slider'].forEach((id) => {
        const sl = document.getElementById(id);
        if (sl) sl.value = String(pct);
      });
    }

    refreshLedger(storage) {
      const list = document.getElementById('menu-highscore-list');
      if (list) {
        const scores = storage.getHighScores();
        list.innerHTML = '';
        if (!scores.length) {
          const li = document.createElement('li');
          li.className = 'ledger-empty';
          li.textContent = 'No laboratory experiments recorded yet.';
          list.appendChild(li);
        } else {
          scores.forEach((entry, idx) => {
            const li = document.createElement('li');
            const left = document.createElement('span');
            left.textContent = `#${idx + 1} Chamber ${ROMAN[entry.level - 1] || entry.level} (${entry.accuracy}% · ${entry.bestCombo}×)`;
            const right = document.createElement('span');
            right.className = 'ledger-score';
            right.textContent = `${entry.score.toLocaleString()} pts`;
            li.appendChild(left);
            li.appendChild(right);
            list.appendChild(li);
          });
        }
      }

      const bestTotal = document.getElementById('menu-best-total');
      if (bestTotal) bestTotal.textContent = storage.getBestTotalScore().toLocaleString();

      const bestCombo = document.getElementById('menu-best-combo');
      if (bestCombo) bestCombo.textContent = `${storage.getBestCombo()}×`;

      [1, 2].forEach((lvl) => {
        const best = storage.getLevelBest(lvl);
        const sEl = document.getElementById(`lvl${lvl}-best-score`);
        const tEl = document.getElementById(`lvl${lvl}-best-time`);
        if (sEl) sEl.textContent = best ? `${best.score.toLocaleString()} pts` : '—';
        if (tEl) tEl.textContent = best ? `${best.timeSec.toFixed(1)}s` : '—';
      });
    }

    buildTowerButtons(towers) {
      const container = document.getElementById('hud-tower-buttons');
      if (!container) return;
      container.innerHTML = '';
      towers.forEach((t, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tower-chip';
        btn.textContent = `[${idx + 1}] ${t.label}`;
        btn.dataset.index = String(idx);
        btn.addEventListener('click', () => {
          this.cb.onButtonClick();
          this.cb.onSelectTower(idx);
        });
        container.appendChild(btn);
      });
    }

    updateHUD(level, player, towers, pressureGauge, beatPhase) {
      const lvlEl = document.getElementById('hud-level-name');
      if (lvlEl) lvlEl.textContent = level.shortTitle;

      const scoreEl = document.getElementById('hud-score');
      if (scoreEl) scoreEl.textContent = player.score.toLocaleString();

      const timerEl = document.getElementById('hud-timer');
      if (timerEl) {
        const totalSec = Math.floor(player.elapsedTime);
        const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
        const secs = String(totalSec % 60).padStart(2, '0');
        timerEl.textContent = `${mins}:${secs}`;
      }

      const comboEl = document.getElementById('hud-combo');
      if (comboEl) comboEl.textContent = `${player.combo}× COMBO`;

      const jEl = document.getElementById('hud-judgment');
      if (jEl) {
        jEl.textContent = player.lastJudgmentTimer > 0 ? player.lastJudgment : 'ON BEAT';
        jEl.className = 'judgment-tag';
        if (player.lastJudgmentTimer > 0) {
          if (player.lastJudgment === 'PERFECT') jEl.classList.add('is-perfect');
          else if (player.lastJudgment === 'GOOD') jEl.classList.add('is-good');
          else if (player.lastJudgment === 'MISS') jEl.classList.add('is-miss');
        }
      }

      const pulseEl = document.getElementById('hud-beat-pulse');
      if (pulseEl) {
        const scale = 1.48 - beatPhase * 0.48;
        const opacity = 0.25 + (1 - beatPhase) * 0.7;
        pulseEl.style.transform = `scale(${scale.toFixed(3)})`;
        pulseEl.style.opacity = opacity.toFixed(2);
      }

      const pEl = document.getElementById('hud-pressure');
      const pPill = document.getElementById('hud-pressure-pill');
      if (pEl) pEl.textContent = `${Math.round(pressureGauge.pressure)} / 100`;
      if (pPill) pPill.classList.toggle('is-warning', pressureGauge.isOverRedline());

      const stabEl = document.getElementById('hud-stability');
      const stabPill = stabEl ? stabEl.closest('.hud-pill') : null;
      if (stabEl) {
        stabEl.textContent = `${player.stabilityTimer.toFixed(1)}s / ${level.requiredStability.toFixed(1)}s`;
      }
      if (stabPill) {
        stabPill.classList.toggle('is-active', player.stabilityTimer > 0.05);
      }

      // Selected tower readout
      const sel = towers[player.selectedTowerIndex];
      if (sel) {
        const selEl = document.getElementById('hud-selected-tower');
        const angEl = document.getElementById('hud-rotor-angle');
        const windEl = document.getElementById('hud-wind-readout');
        if (selEl) selEl.textContent = sel.label;
        if (angEl) angEl.textContent = `${Math.round(sel.angle)}°`;
        if (windEl) windEl.textContent = `${sel.windSpeed.toFixed(1)} / ${sel.targetSpeed.toFixed(0)} kn`;
      }

      // Update tower chips
      const chips = document.querySelectorAll('#hud-tower-buttons .tower-chip');
      chips.forEach((chip, idx) => {
        const t = towers[idx];
        if (!t) return;
        chip.classList.toggle('is-selected', idx === player.selectedTowerIndex);
        chip.classList.toggle('is-balanced', t.isBalanced());
        chip.classList.toggle('is-fouled', t.fouledTimer > 0);
      });
    }

    updateTutorialCallout(visible, stepData, stepIndex, totalSteps) {
      const box = document.getElementById('tutorial-callout');
      if (!box) return;
      box.classList.toggle('hidden', !visible || !stepData);
      if (!visible || !stepData) return;

      document.getElementById('tutorial-step-badge').textContent = stepData.badge;
      document.getElementById('tutorial-title').textContent = stepData.title;
      document.getElementById('tutorial-body').textContent = stepData.body;

      const dots = document.getElementById('tutorial-progress-dots');
      if (dots) {
        dots.innerHTML = '';
        for (let i = 0; i < totalSteps; i++) {
          const d = document.createElement('span');
          d.className = 'tutorial-dot';
          if (i < stepIndex) d.classList.add('is-done');
          else if (i === stepIndex) d.classList.add('is-current');
          dots.appendChild(d);
        }
      }
    }

    populateResults(targetId, runSummary) {
      const grid = document.getElementById(targetId);
      if (!grid) return;

      const cells = [
        ['Final Score', `${runSummary.score.toLocaleString()} pts`],
        ['Best Score', `${runSummary.bestScore.toLocaleString()} pts`],
        ['Rhythm Accuracy', `${runSummary.accuracy}%`],
        ['Successful Tunes', `${runSummary.successfulAdjustments} / ${runSummary.totalAttempts}`],
        ['Rhythm Breakdown', runSummary.rhythmSummary],
        ['Best Combo', `${runSummary.bestCombo}×`],
        ['Completion Time', `${runSummary.timeSec.toFixed(1)}s`],
        ['Ink Spills Avoided / Blotted', `${runSummary.inkBlotted} blotted · ${runSummary.inkCollisions} hits`]
      ];

      grid.innerHTML = cells
        .map(
          ([label, val]) => `
          <div class="result-cell">
            <span class="stat-label">${label}</span>
            <span class="stat-value">${val}</span>
          </div>`
        )
        .join('');
    }

    updateMenuAnimation(dt) {
      if (!this.menuCtx || !this.menuCanvas) return;
      const ctx = this.menuCtx;
      const w = this.menuCanvas.width;
      const h = this.menuCanvas.height;
      const cx = w / 2;
      const cy = h / 2;

      this.menuRotation = (this.menuRotation + dt * 1.45) % (Math.PI * 2);

      ctx.clearRect(0, 0, w, h);

      // Outer antique compass ring
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 88, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(245, 235, 213, 0.85)';
      ctx.fill();
      ctx.strokeStyle = '#25221E';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 78, 0, Math.PI * 2);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#795C3B';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.setLineDash([]);

      // Cardinal ticks
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const inner = i % 3 === 0 ? 70 : 74;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a) * 84, cy + Math.sin(a) * 84);
        ctx.strokeStyle = '#25221E';
        ctx.lineWidth = i % 3 === 0 ? 2 : 1;
        ctx.stroke();
      }

      // Rotating 4-cup ink anemometer
      ctx.translate(cx, cy);
      ctx.rotate(this.menuRotation);
      const arm = 54;
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(arm, 0);
        ctx.strokeStyle = '#25221E';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(arm, 0, 12, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? '#25221E' : '#795C3B';
        ctx.fill();
        ctx.strokeStyle = '#25221E';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }

      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#C5A46D';
      ctx.fill();
      ctx.strokeStyle = '#25221E';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  global.Inkstorm = global.Inkstorm || {};
  global.Inkstorm.UIManager = UIManager;
})(window);
