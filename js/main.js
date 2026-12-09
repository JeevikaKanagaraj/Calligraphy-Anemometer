(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const game = new global.Inkstorm.InkstormGame();
    game.init();
    // Expose instance for debugging/inspection if needed
    global.inkstormGame = game;
  });
})(window);
