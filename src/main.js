/**
 * main.js - Entry point for G1332 Obsidian Alembic.
 */
(function () {
  "use strict";

  window.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("game-canvas");
    const ui = {
      hud: document.getElementById("hud"),
      hudLevel: document.getElementById("hud-level"),
      hudHpFill: document.getElementById("hud-hp-fill"),
      hudDashFill: document.getElementById("hud-dash-fill"),
      hudEssence: document.getElementById("hud-essence"),
      hudAlembics: document.getElementById("hud-alembics"),
      hudPurity: document.getElementById("hud-purity"),
      hudTemp: document.getElementById("hud-temp"),
      hudTimer: document.getElementById("hud-timer"),
      btnRestart: document.getElementById("btn-restart"),
      btnMute: document.getElementById("btn-mute"),
      btnPause: document.getElementById("btn-pause"),
      tutorialBanner: document.getElementById("tutorial-banner"),
      tutorialStep: document.getElementById("tutorial-step"),
      tutorialText: document.getElementById("tutorial-text"),
      overlay: document.getElementById("overlay"),
      overlayTitle: document.getElementById("overlay-title"),
      overlaySubtitle: document.getElementById("overlay-subtitle"),
      controls: document.getElementById("overlay-controls"),
      btnPrimary: document.getElementById("btn-primary"),
      btnSecondary: document.getElementById("btn-secondary"),
    };

    const game = new window.ObsidianGame.Game(canvas, ui);
    game.start();
  });
})();
