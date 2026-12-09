(function (global) {
  'use strict';

  const STORAGE_KEY = 'inkstorm_observatory_v1';

  const DEFAULT_DATA = {
    settings: {
      soundEnabled: true,
      volume: 0.75,
      metronomeEnabled: true
    },
    highScores: [],
    levelBest: {
      1: null,
      2: null
    },
    bestCombo: 0,
    tutorialCompleted: false
  };

  class StorageManager {
    constructor() {
      this.data = this._load();
    }

    _cloneDefault() {
      return JSON.parse(JSON.stringify(DEFAULT_DATA));
    }

    _load() {
      try {
        const raw = global.localStorage.getItem(STORAGE_KEY);
        if (!raw) return this._cloneDefault();
        const parsed = JSON.parse(raw);
        const base = this._cloneDefault();
        return {
          settings: { ...base.settings, ...(parsed.settings || {}) },
          highScores: Array.isArray(parsed.highScores) ? parsed.highScores : [],
          levelBest: { ...base.levelBest, ...(parsed.levelBest || {}) },
          bestCombo: typeof parsed.bestCombo === 'number' ? parsed.bestCombo : 0,
          tutorialCompleted: Boolean(parsed.tutorialCompleted)
        };
      } catch (_err) {
        return this._cloneDefault();
      }
    }

    _save() {
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      } catch (_err) {
        // Ignore storage quota / privacy mode errors gracefully
      }
    }

    getSettings() {
      return { ...this.data.settings };
    }

    updateSettings(partial) {
      this.data.settings = { ...this.data.settings, ...partial };
      this._save();
      return this.getSettings();
    }

    getHighScores() {
      return [...this.data.highScores];
    }

    getLevelBest(levelId) {
      return this.data.levelBest[levelId] ? { ...this.data.levelBest[levelId] } : null;
    }

    getBestCombo() {
      return this.data.bestCombo;
    }

    getBestTotalScore() {
      if (!this.data.highScores.length) return 0;
      return this.data.highScores[0].score || 0;
    }

    hasCompletedTutorial() {
      return this.data.tutorialCompleted;
    }

    markTutorialCompleted() {
      this.data.tutorialCompleted = true;
      this._save();
    }

    recordRun(run) {
      const entry = {
        level: run.level,
        levelName: run.levelName,
        score: Math.max(0, Math.round(run.score)),
        accuracy: Math.round(run.accuracy),
        bestCombo: run.bestCombo || 0,
        timeSec: Number(run.timeSec.toFixed(1)),
        won: Boolean(run.won),
        date: new Date().toLocaleDateString()
      };

      if (entry.bestCombo > this.data.bestCombo) {
        this.data.bestCombo = entry.bestCombo;
      }

      if (entry.won) {
        const prev = this.data.levelBest[entry.level];
        if (!prev || entry.score > prev.score) {
          this.data.levelBest[entry.level] = {
            score: entry.score,
            timeSec: entry.timeSec,
            accuracy: entry.accuracy,
            completed: true
          };
        } else if (entry.timeSec < prev.timeSec) {
          this.data.levelBest[entry.level].timeSec = entry.timeSec;
        }
      }

      if (entry.score > 0) {
        this.data.highScores.push(entry);
        this.data.highScores.sort((a, b) => b.score - a.score);
        this.data.highScores = this.data.highScores.slice(0, 6);
      }

      this._save();
      return entry;
    }

    resetScores() {
      this.data.highScores = [];
      this.data.levelBest = { 1: null, 2: null };
      this.data.bestCombo = 0;
      this._save();
    }
  }

  global.Inkstorm = global.Inkstorm || {};
  global.Inkstorm.StorageManager = StorageManager;
})(window);
