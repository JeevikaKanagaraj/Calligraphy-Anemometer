(function (global) {
  'use strict';

  class InputController {
    constructor(handlers) {
      this.handlers = handlers;
      this.canvas = handlers.canvas;
      this._onKeyDown = this._handleKeyDown.bind(this);
      this._onCanvasPointerDown = this._handleCanvasPointerDown.bind(this);
    }

    attach() {
      global.addEventListener('keydown', this._onKeyDown, { passive: false });
      this.canvas.addEventListener('pointerdown', this._onCanvasPointerDown);
    }

    detach() {
      global.removeEventListener('keydown', this._onKeyDown);
      this.canvas.removeEventListener('pointerdown', this._onCanvasPointerDown);
    }

    _handleKeyDown(e) {
      const code = e.code;
      const key = e.key;

      // Prevent page scroll on gameplay navigation keys
      if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(code)) {
        e.preventDefault();
      }

      if (key === 'm' || key === 'M') {
        this.handlers.onToggleSound();
        return;
      }

      if (key === 'p' || key === 'P' || code === 'Escape') {
        this.handlers.onTogglePause();
        return;
      }

      if (!this.handlers.isGameplayActive()) return;

      if (key === 'r' || key === 'R') {
        this.handlers.onRestartLevel();
        return;
      }

      if (['1', '2', '3', '4'].includes(key)) {
        this.handlers.onSelectTower(Number(key) - 1);
        return;
      }

      if (code === 'ArrowLeft' || key === 'a' || key === 'A') {
        this.handlers.onAdjustAngle(-1);
        return;
      }

      if (code === 'ArrowRight' || key === 'd' || key === 'D') {
        this.handlers.onAdjustAngle(1);
        return;
      }

      if (code === 'Space') {
        if (!e.repeat) {
          this.handlers.onRhythmPulse();
        }
      }
    }

    _handleCanvasPointerDown(e) {
      if (!this.handlers.isGameplayActive()) return;
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      this.handlers.onCanvasClick(x, y);
    }
  }

  global.Inkstorm = global.Inkstorm || {};
  global.Inkstorm.InputController = InputController;
})(window);
