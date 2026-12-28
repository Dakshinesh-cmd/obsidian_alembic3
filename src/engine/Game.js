/**
 * Game.js - Core game loop, state machine, level loading, collision & HUD sync.
 */
(function (global) {
  "use strict";

  const STATE = {
    TITLE: "TITLE",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    GAME_OVER: "GAME_OVER",
    VICTORY: "VICTORY",
  };

  class Game {
    constructor(canvas, ui) {
      const { Input, AudioManager, Renderer, QuarryEnvironment, LEVELS } = global.ObsidianGame;
      this.canvas = canvas;
      this.ui = ui;
      this.levels = LEVELS;

      this.input = new Input(canvas);
      this.audio = new AudioManager();
      this.renderer = new Renderer(canvas, 960, 600);
      this.environment = new QuarryEnvironment(960, 600);

      this.state = STATE.TITLE;
      this.levelIndex = 0;
      this.lastTime = 0;
      this.rafId = null;

      // Active level entities
      this.player = null;
      this.walls = [];
      this.crystals = [];
      this.alembics = [];
      this.enemies = [];
      this.fissures = [];
      this.polarityBlocks = [];
      this.draggedBlock = null;
      this.portal = null;
      this.essenceHeld = 0;
      this.totalCrystals = 0;
      this.levelTime = 0;
      this.tutorialStage = 0;
      this.level2Unlocked = false;
      this.score = 0;

      this._bindUI();
      this._showMenuPanel(this.ui.menuMain);
    }

    _showMenuPanel(panel) {
      [
        this.ui.menuMain,
        this.ui.menuLevels,
        this.ui.menuControls,
        this.ui.menuSettings,
        this.ui.menuCredits,
        this.ui.overlayActions,
      ].forEach((el) => el && el.classList.add("hidden"));
      if (panel) panel.classList.remove("hidden");
      this.ui.overlay.classList.remove("hidden");
    }

    _bindUI() {
      // Main Menu navigation
      this.ui.btnStart?.addEventListener("click", () => {
        this.audio.startAmbience();
        this.levelIndex = 0;
        this.loadLevel(0);
        this.setState(STATE.PLAYING);
      });

      this.ui.btnLevels?.addEventListener("click", () => {
        if (this.ui.btnLevel2) {
          this.ui.btnLevel2.disabled = !this.level2Unlocked;
          this.ui.btnLevel2.textContent = this.level2Unlocked
            ? "Level 2: Shattered Crucible"
            : "🔒 Level 2: Shattered Crucible";
        }
        this._showMenuPanel(this.ui.menuLevels);
      });

      this.ui.btnControls?.addEventListener("click", () => this._showMenuPanel(this.ui.menuControls));
      this.ui.btnSettings?.addEventListener("click", () => this._showMenuPanel(this.ui.menuSettings));
      this.ui.btnCredits?.addEventListener("click", () => this._showMenuPanel(this.ui.menuCredits));

      this.ui.menuBackBtns?.forEach((btn) =>
        btn.addEventListener("click", () => this._showMenuPanel(this.ui.menuMain))
      );

      this.ui.btnLevel1?.addEventListener("click", () => {
        this.audio.startAmbience();
        this.levelIndex = 0;
        this.loadLevel(0);
        this.setState(STATE.PLAYING);
      });

      this.ui.btnLevel2?.addEventListener("click", () => {
        if (!this.level2Unlocked) return;
        this.audio.startAmbience();
        this.levelIndex = 1;
        this.loadLevel(1);
        this.setState(STATE.PLAYING);
      });

      this.ui.settingVolume?.addEventListener("input", (e) => {
        this.audio.setVolume(Number(e.target.value) / 100);
      });

      this.ui.btnSettingMute?.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.ui.btnSettingMute.textContent = muted ? "Sound: OFF" : "Sound: ON";
        this.ui.btnMute.textContent = muted ? "🔇" : "🔊";
      });

      // Gameplay overlay actions
      this.ui.btnPrimary.addEventListener("click", () => {
        if (this.state === STATE.TITLE || this.state === STATE.VICTORY) {
          this.levelIndex = 0;
          this.loadLevel(0);
          this.setState(STATE.PLAYING);
        } else if (this.state === STATE.PAUSED) {
          this.setState(STATE.PLAYING);
        } else if (this.state === STATE.LEVEL_COMPLETE) {
          this.levelIndex += 1;
          this.loadLevel(this.levelIndex);
          this.setState(STATE.PLAYING);
        } else if (this.state === STATE.GAME_OVER) {
          this.loadLevel(this.levelIndex);
          this.setState(STATE.PLAYING);
        }
      });

      this.ui.btnSecondary.addEventListener("click", () => {
        this.loadLevel(this.levelIndex);
        this.setState(STATE.PLAYING);
      });

      this.ui.btnPause.addEventListener("click", () => {
        if (this.state === STATE.PLAYING) this.setState(STATE.PAUSED);
        else if (this.state === STATE.PAUSED) this.setState(STATE.PLAYING);
      });

      this.ui.btnRestart.addEventListener("click", () => {
        this.loadLevel(this.levelIndex);
        this.setState(STATE.PLAYING);
      });

      this.ui.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.ui.btnMute.textContent = muted ? "🔇" : "🔊";
      });
    }

    loadLevel(index) {
      const { Player, EssenceCrystal, ObsidianAlembic, Enemy, LeyFissure, Portal, PolarityBlock } =
        global.ObsidianGame.Entities;
      const data = this.levels[index];

      this.player = new Player(data.spawn.x, data.spawn.y);
      this.walls = data.walls.map((w) => ({ ...w }));
      this.crystals = data.crystals.map((c) => new EssenceCrystal(c.x, c.y, c.color));
      this.alembics = data.alembics.map(
        (a) => new ObsidianAlembic(a.x, a.y, a.required, a.label)
      );
      this.enemies = data.enemies.map((e) => new Enemy(e.waypoints, e.speed, e.color));
      this.fissures = data.fissures.map(
        (f) => new LeyFissure(f.x, f.y, f.radius, f.period, f.phase)
      );
      this.polarityBlocks = (data.polarityBlocks || []).map(
        (b) => new PolarityBlock(b.x, b.y, b.polarity, b.angle)
      );
      this.draggedBlock = null;
      this.portal = new Portal(data.portal.x, data.portal.y);

      this.essenceHeld = 0;
      this.totalCrystals = this.crystals.length;
      this.levelTime = 0;
      this.levelTimeLimit = index === 1 ? 120 : 0; // Level 2 has a 2:00 countdown challenge
      this.environment.setIntensity(index === 1 ? 1.5 : 1.0);
      this.tutorialStage = index === 0 ? 1 : 0;
      this.renderer.particles = [];
      this._updateTutorial();
      this._updateHUD();
    }

    setState(newState) {
      this.state = newState;
      if (newState === STATE.PLAYING) {
        this.ui.overlay.classList.add("hidden");
        this.ui.hud.classList.remove("hidden");
      } else if (newState === STATE.PAUSED) {
        this._showOverlay("Distillation Paused", "Take a breath, Alchemist.", "Resume", true, true);
      } else if (newState === STATE.LEVEL_COMPLETE) {
        this.level2Unlocked = true;
        this.audio.playVictory();
        const avgPurity = this.alembics.length
          ? Math.round(this.alembics.reduce((s, a) => s + a.purity, 0) / this.alembics.length)
          : 100;
        const levelScore =
          500 +
          avgPurity * 5 +
          Math.max(0, Math.round(120 - this.levelTime)) * 3 +
          Math.round(this.player.hp * 2);
        this.score += levelScore;
        const nextName = this.levels[this.levelIndex + 1]?.name || "Next Chamber";
        this._showOverlay(
          "Chamber Stabilized!",
          `Purity: ${avgPurity}% | Score: +${levelScore} (Total: ${this.score}). ${nextName} unlocked!`,
          "Enter Level 2",
          true,
          false
        );
      } else if (newState === STATE.GAME_OVER) {
        this._showOverlay(
          "Stability Shattered",
          `The Sanctum's hazards overwhelmed your alchemical ward. Final Score: ${this.score}`,
          "Retry Chamber",
          false,
          false
        );
      } else if (newState === STATE.VICTORY) {
        this.audio.playVictory();
        const avgPurity = this.alembics.length
          ? Math.round(this.alembics.reduce((s, a) => s + a.purity, 0) / this.alembics.length)
          : 100;
        this.score += 1000 + avgPurity * 5;
        this._showOverlay(
          "Master of the Obsidian Alembic",
          `Both chambers stabilized! Final Purity: ${avgPurity}% | Total Score: ${this.score}`,
          "Play Again",
          false,
          true
        );
      }
    }

    _showOverlay(title, subtitle, primaryText, showSecondary, showControls) {
      this.ui.overlayTitle.textContent = title;
      this.ui.overlaySubtitle.textContent = subtitle;
      this.ui.btnPrimary.textContent = primaryText;
      this.ui.btnSecondary.classList.toggle("hidden", !showSecondary);
      this._showMenuPanel(this.ui.overlayActions);
    }

    start() {
      this.lastTime = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;
        this.update(dt);
        this.render();
        this.input.endFrame();
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    update(dt) {
      if (this.input.wasPressed("KeyM")) {
        const muted = this.audio.toggleMute();
        this.ui.btnMute.textContent = muted ? "🔇" : "🔊";
      }

      if (this.input.wasPressed("KeyP") || this.input.wasPressed("Escape")) {
        if (this.state === STATE.PLAYING) this.setState(STATE.PAUSED);
        else if (this.state === STATE.PAUSED) this.setState(STATE.PLAYING);
      }

      if (this.input.wasPressed("KeyR") && this.state === STATE.PLAYING) {
        this.loadLevel(this.levelIndex);
        return;
      }

      if (this.state !== STATE.PLAYING) {
        this.environment.update(dt * 0.4);
        return;
      }

      this.levelTime += dt;
      if (this.levelTimeLimit > 0 && this.levelTime >= this.levelTimeLimit) {
        this.audio.playHit();
        this.setState(STATE.GAME_OVER);
        this.ui.overlaySubtitle.textContent =
          "Time Expired! The Shattered Crucible collapsed before both targets stabilized.";
        return;
      }

      const { dist } = global.ObsidianGame.Entities;

      this.environment.update(dt);
      this.player.update(dt, this.input, this.walls, this.renderer, this.audio);
      this.renderer.updateParticles(dt);

      // Polarity Block drag, drop, rotation (Q), and magnetic bridge locking
      this._updatePolarityBlocks(dt);

      // Coolant Vent (C) to cool nearby alembic
      if (this.input.wasPressed("KeyC")) {
        for (const alembic of this.alembics) {
          if (dist(this.player.x, this.player.y, alembic.x, alembic.y) < 95) {
            alembic.cool(28);
            this.audio.playDash();
            this.renderer.spawnParticles(alembic.x, alembic.y, "#38e8ff", 14, 110, 0.45);
          }
        }
      }

      // Toggle Alembic Vapor Routing Valve (F)
      if (this.input.wasPressed("KeyF")) {
        for (const alembic of this.alembics) {
          if (dist(this.player.x, this.player.y, alembic.x, alembic.y) < 85) {
            alembic.toggleValve();
            this.audio.playCrystal();
          }
        }
      }

      // Alchemical Pulse / Interact (E or Click)
      if ((this.input.wasPressed("KeyE") || this.input.pointer.clicked) && this.player.pulseCooldown <= 0) {
        this.player.triggerInteract();
        this.audio.playPulse();

        // Stun nearby enemies
        for (const enemy of this.enemies) {
          if (dist(this.player.x, this.player.y, enemy.x, enemy.y) < 95) {
            enemy.stunTimer = 2.0;
            this.renderer.spawnParticles(enemy.x, enemy.y, "#38e8ff", 10, 90, 0.35);
          }
        }

        // Ignite nearby alembic if enough essence
        for (const alembic of this.alembics) {
          if (!alembic.ignited && dist(this.player.x, this.player.y, alembic.x, alembic.y) < 75) {
            if (this.essenceHeld >= alembic.requiredEssence) {
              this.essenceHeld -= alembic.requiredEssence;
              alembic.ignited = true;
              this.audio.playAlembic();
              this.renderer.triggerShake(5, 0.22);
              this.renderer.spawnParticles(alembic.x, alembic.y, "#ff9d3b", 24, 160, 0.6);
            }
          }
        }
      }

      // Collect crystals
      for (const c of this.crystals) {
        c.update(dt);
        if (!c.collected && dist(this.player.x, this.player.y, c.x, c.y) < this.player.radius + 14) {
          c.collected = true;
          this.essenceHeld += 1;
          this.audio.playCrystal();
          this.renderer.spawnParticles(c.x, c.y, c.color, 14, 120, 0.4);
        }
      }

      // Update alembics & check portal unlock or overheating failure
      let ignitedCount = 0;
      let completedCount = 0;
      for (const a of this.alembics) {
        a.update(dt);
        if (a.ignited) ignitedCount++;
        if (a.targetCompleted) completedCount++;
        if (a.overheated) {
          this.audio.playHit();
          this.renderer.triggerShake(10, 0.35);
          this.setState(STATE.GAME_OVER);
          this.ui.overlaySubtitle.textContent =
            "Thermal Runaway! The Vitric-Edge Alembic overheated past 100°C.";
          return;
        }
      }
      if (!this.portal.open && completedCount === this.alembics.length) {
        this.portal.open = true;
        this.audio.playPortal();
        this.renderer.spawnParticles(this.portal.x, this.portal.y, "#38e8ff", 28, 150, 0.65);
      }

      // Update enemies & collision
      for (const enemy of this.enemies) {
        enemy.update(dt);
        if (
          enemy.stunTimer <= 0 &&
          dist(this.player.x, this.player.y, enemy.x, enemy.y) < this.player.radius + enemy.radius
        ) {
          this.player.damage(25, this.renderer, this.audio);
        }
      }

      // Check if player is physically supported by a locked Glass Bridge
      const onBridge = this.polarityBlocks.some(
        (b) => b.locked && b.containsPoint(this.player.x, this.player.y)
      );

      // Update fissures & collision (jumping over z > 10 or standing on a Glass Bridge avoids ground fissures)
      for (const f of this.fissures) {
        f.update(dt);
        if (
          f.active &&
          !onBridge &&
          this.player.z <= 10 &&
          dist(this.player.x, this.player.y, f.x, f.y) < this.player.radius + f.radius - 4
        ) {
          this.player.damage(20, this.renderer, this.audio);
        }
      }

      // Portal exit
      this.portal.update(dt);
      if (this.portal.open && dist(this.player.x, this.player.y, this.portal.x, this.portal.y) < this.player.radius + 18) {
        if (this.levelIndex + 1 < this.levels.length) {
          this.setState(STATE.LEVEL_COMPLETE);
        } else {
          this.setState(STATE.VICTORY);
        }
      }

      if (this.player.hp <= 0) {
        this.setState(STATE.GAME_OVER);
      }

      this._updateHUD(ignitedCount);
      this._updateTutorial();
    }

    _updateTutorial() {
      if (!this.ui.tutorialBanner) return;
      if (this.levelIndex !== 0 || this.state !== STATE.PLAYING || this.tutorialStage === 0) {
        this.ui.tutorialBanner.classList.add("hidden");
        return;
      }

      const { dist } = global.ObsidianGame.Entities;
      const spawn = this.levels[0].spawn;
      const hasBridge = this.polarityBlocks.some((b) => b.locked);
      const ignited = this.alembics.some((a) => a.ignited);

      if (this.tutorialStage === 1 && dist(this.player.x, this.player.y, spawn.x, spawn.y) > 45) {
        this.tutorialStage = 2;
      } else if (this.tutorialStage === 2 && hasBridge) {
        this.tutorialStage = 3;
      } else if (this.tutorialStage === 3 && (this.essenceHeld >= 3 || ignited)) {
        this.tutorialStage = 4;
      } else if (this.tutorialStage === 4 && ignited) {
        this.tutorialStage = 5;
      }

      const messages = {
        1: ["Tutorial 1/5:", "Use WASD or Arrow keys to move (Shift to Run, Space to Jump)."],
        2: ["Tutorial 2/5:", "Drag + and - Polarity Blocks together (Q to rotate) to build a Glass Bridge."],
        3: ["Tutorial 3/5:", "Collect all 3 glowing Essence Crystals."],
        4: ["Tutorial 4/5:", "Press E or Click near the Alembic to ignite it (F: Valve, C: Cool)."],
        5: ["Tutorial 5/5:", "Enter the unlocked Portal on the right to complete Calm Quarry!"],
      };

      const [step, text] = messages[this.tutorialStage];
      this.ui.tutorialStep.textContent = step;
      this.ui.tutorialText.textContent = text;
      this.ui.tutorialBanner.classList.remove("hidden");
    }

    _updatePolarityBlocks(dt) {
      const { dist } = global.ObsidianGame.Entities;
      const ptr = this.input.pointer;

      if (ptr.clicked && !this.draggedBlock) {
        for (const b of this.polarityBlocks) {
          if (!b.locked && b.containsPoint(ptr.x, ptr.y)) {
            this.draggedBlock = b;
            b.dragging = true;
            break;
          }
        }
      }

      if (this.draggedBlock) {
        if (ptr.down) {
          this.draggedBlock.x = Math.max(48, Math.min(912, ptr.x));
          this.draggedBlock.y = Math.max(48, Math.min(552, ptr.y));
          if (this.input.wasPressed("KeyQ")) {
            this.draggedBlock.rotate();
          }
        } else {
          // Drop & check for opposite-polarity bridge connection
          const dropped = this.draggedBlock;
          dropped.dragging = false;
          this.draggedBlock = null;

          for (const other of this.polarityBlocks) {
            if (other === dropped || other.locked || other.polarity === dropped.polarity) continue;
            if (dist(dropped.x, dropped.y, other.x, other.y) < 58) {
              // Snap together into a stable bridge
              const vertical = Math.abs(Math.sin(other.angle)) > 0.5;
              dropped.angle = other.angle;
              dropped.x = vertical ? other.x : other.x + other.w;
              dropped.y = vertical ? other.y + other.w : other.y;
              dropped.locked = true;
              other.locked = true;
              dropped.partner = other;
              other.partner = dropped;
              dropped.connectAnim = 1;
              other.connectAnim = 1;
              this.audio.playGlassLock();
              this.renderer.spawnParticles((dropped.x + other.x) / 2, (dropped.y + other.y) / 2, "#ffd166", 18, 130, 0.5);
              break;
            }
          }
        }
      }

      for (const b of this.polarityBlocks) {
        b.update(dt);
      }
    }

    _updateHUD(ignitedCount = 0) {
      const level = this.levels[this.levelIndex];
      this.ui.hudLevel.textContent = level.name;
      this.ui.hudHpFill.style.width = `${(this.player.hp / this.player.maxHp) * 100}%`;
      const dashReady = 1 - this.player.dashCooldown / this.player.dashMaxCooldown;
      this.ui.hudDashFill.style.width = `${Math.max(0, Math.min(1, dashReady)) * 100}%`;
      this.ui.hudEssence.textContent = `Essence: ${this.essenceHeld}`;
      this.ui.hudAlembics.textContent = `Alembics: ${ignitedCount} / ${this.alembics.length}`;
      const avgPurity = this.alembics.length
        ? Math.round(this.alembics.reduce((s, a) => s + a.purity, 0) / this.alembics.length)
        : 100;
      this.ui.hudPurity.textContent = `Purity: ${avgPurity}%`;
      const maxTemp = this.alembics.length
        ? Math.round(Math.max(...this.alembics.map((a) => a.temperature)))
        : 20;
      this.ui.hudTemp.textContent = `Temp: ${maxTemp}°C`;
      this.ui.hudTemp.style.color = maxTemp >= 75 ? "#ff5c7a" : "#f1eefc";

      const displaySec = this.levelTimeLimit > 0
        ? Math.max(0, this.levelTimeLimit - this.levelTime)
        : this.levelTime;
      const mins = String(Math.floor(displaySec / 60)).padStart(2, "0");
      const secs = String(Math.floor(displaySec % 60)).padStart(2, "0");
      this.ui.hudTimer.textContent = this.levelTimeLimit > 0 ? `⏳ ${mins}:${secs}` : `${mins}:${secs}`;
      this.ui.hudTimer.style.color = this.levelTimeLimit > 0 && displaySec <= 25 ? "#ff5c7a" : "#f1eefc";
    }

    render() {
      this.renderer.beginFrame(this.player);
      const ctx = this.renderer.ctx;

      // Volcanic glass quarry parallax backdrop
      this.environment.drawBackdrop(ctx, this.player);

      // Subtle floor grid
      ctx.strokeStyle = "rgba(155, 109, 255, 0.05)";
      ctx.lineWidth = 1;
      for (let x = 24; x < 936; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 24);
        ctx.lineTo(x, 576);
        ctx.stroke();
      }
      for (let y = 24; y < 576; y += 48) {
        ctx.beginPath();
        ctx.moveTo(24, y);
        ctx.lineTo(936, y);
        ctx.stroke();
      }

      if (this.player) {
        for (const f of this.fissures) f.draw(ctx);
        for (const b of this.polarityBlocks) b.draw(ctx);
        this.portal.draw(ctx);

        // Soft ground shadows
        this.environment.drawEntityShadows(ctx, [
          this.player,
          ...this.alembics,
          ...this.enemies,
        ]);

        for (const a of this.alembics) a.draw(ctx, this.essenceHeld);
        for (const c of this.crystals) c.draw(ctx);
        for (const e of this.enemies) e.draw(ctx);

        // Pseudo-3D obsidian walls with beveled glass top & drop shadows
        this.environment.drawPseudo3DWalls(ctx, this.walls);

        this.player.draw(ctx);

        // Dynamic lighting, rising smoke, embers, and vignette
        this.environment.drawAtmosphereAndLighting(
          ctx,
          this.player,
          this.alembics,
          this.crystals,
          this.fissures
        );
      }

      this.renderer.endFrame();
    }
  }

  global.ObsidianGame = global.ObsidianGame || {};
  global.ObsidianGame.Game = Game;
})(window);
