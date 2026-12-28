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
      overlayActions: document.getElementById("overlay-actions"),
      btnPrimary: document.getElementById("btn-primary"),
      btnSecondary: document.getElementById("btn-secondary"),
      menuMain: document.getElementById("menu-main"),
      menuLevels: document.getElementById("menu-levels"),
      menuControls: document.getElementById("menu-controls"),
      menuSettings: document.getElementById("menu-settings"),
      menuCredits: document.getElementById("menu-credits"),
      btnStart: document.getElementById("btn-start"),
      btnLevels: document.getElementById("btn-levels"),
      btnControls: document.getElementById("btn-controls"),
      btnSettings: document.getElementById("btn-settings"),
      btnCredits: document.getElementById("btn-credits"),
      btnLevel1: document.getElementById("btn-level-1"),
      btnLevel2: document.getElementById("btn-level-2"),
      settingVolume: document.getElementById("setting-volume"),
      btnSettingMute: document.getElementById("btn-setting-mute"),
      menuBackBtns: document.querySelectorAll(".menu-back"),
    };

    const game = new window.ObsidianGame.Game(canvas, ui);
    game.start();
  });
})();
