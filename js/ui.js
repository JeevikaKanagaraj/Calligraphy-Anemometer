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

  }

  global.Inkstorm = global.Inkstorm || {};
  global.Inkstorm.UIManager = UIManager;
})(window);
