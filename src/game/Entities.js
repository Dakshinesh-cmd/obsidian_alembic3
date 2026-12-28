/**
 * Entities.js - Player, EssenceCrystal, ObsidianAlembic, Enemy, Hazard, and Portal.
 */
(function (global) {
  "use strict";

  function circleRectCollide(cx, cy, cr, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < cr * cr;
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  class Player {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.radius = 14;
      this.speed = 235;
      this.hp = 100;
      this.maxHp = 100;
      this.invulnTimer = 0;

      // Dash
      this.dashCooldown = 0;
      this.dashMaxCooldown = 1.6;
      this.dashTimer = 0;
      this.dashDir = { x: 0, y: 0 };

      // Pulse
      this.pulseCooldown = 0;
      this.pulseWave = 0;
      this.facing = { x: 1, y: 0 };
    }

    update(dt, input, walls, renderer, audio) {
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
      if (this.pulseCooldown > 0) this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);
      if (this.pulseWave > 0) this.pulseWave = Math.max(0, this.pulseWave - dt * 3.2);

      const move = input.getMoveVector();
      if (move.x !== 0 || move.y !== 0) {
        this.facing = { x: move.x, y: move.y };
      }

      // Trigger Dash
      if ((input.wasPressed("Space") || input.wasPressed("ShiftLeft")) && this.dashCooldown <= 0) {
        this.dashTimer = 0.16;
        this.dashCooldown = this.dashMaxCooldown;
        this.invulnTimer = Math.max(this.invulnTimer, 0.2);
        this.dashDir = move.x !== 0 || move.y !== 0 ? move : this.facing;
        audio.playDash();
        renderer.spawnParticles(this.x, this.y, "#38e8ff", 10, 130, 0.35);
      }

      let vx = move.x * this.speed;
      let vy = move.y * this.speed;

      if (this.dashTimer > 0) {
        this.dashTimer -= dt;
        vx = this.dashDir.x * 620;
        vy = this.dashDir.y * 620;
        if (Math.random() < 0.7) {
          renderer.spawnParticles(this.x, this.y, "#9b6dff", 2, 40, 0.25);
        }
      }

      // Move X then Y with wall resolution
      this.x += vx * dt;
      for (const w of walls) {
        if (circleRectCollide(this.x, this.y, this.radius, w.x, w.y, w.w, w.h)) {
          this.x -= vx * dt;
          break;
        }
      }

      this.y += vy * dt;
      for (const w of walls) {
        if (circleRectCollide(this.x, this.y, this.radius, w.x, w.y, w.w, w.h)) {
          this.y -= vy * dt;
          break;
        }
      }
    }

    damage(amount, renderer, audio) {
      if (this.invulnTimer > 0) return false;
      this.hp = Math.max(0, this.hp - amount);
      this.invulnTimer = 0.85;
      audio.playHit();
      renderer.triggerShake(7, 0.2);
      renderer.spawnParticles(this.x, this.y, "#ff4d6d", 14, 150, 0.45);
      return true;
    }

    draw(ctx) {
      ctx.save();
      if (this.pulseWave > 0) {
        const r = 20 + (1 - this.pulseWave) * 75;
        ctx.strokeStyle = `rgba(56, 232, 255, ${this.pulseWave * 0.8})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 18) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Outer aether glow
      const grad = ctx.createRadialGradient(this.x, this.y, 4, this.x, this.y, 24);
      grad.addColorStop(0, "rgba(56, 232, 255, 0.45)");
      grad.addColorStop(1, "rgba(56, 232, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 24, 0, Math.PI * 2);
      ctx.fill();

      // Alchemist cloak body
      ctx.fillStyle = "#1f1a38";
      ctx.strokeStyle = "#38e8ff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Core sigil
      ctx.fillStyle = "#c8b6ff";
      ctx.beginPath();
      ctx.arc(this.x + this.facing.x * 4, this.y + this.facing.y * 4, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  class EssenceCrystal {
    constructor(x, y, color = "#38e8ff") {
      this.x = x;
      this.y = y;
      this.color = color;
      this.collected = false;
      this.bob = Math.random() * Math.PI * 2;
    }

    update(dt) {
      this.bob += dt * 3.2;
    }

    draw(ctx) {
      if (this.collected) return;
      const yOff = Math.sin(this.bob) * 4;
      ctx.save();
      ctx.translate(this.x, this.y + yOff);

      ctx.shadowColor = this.color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 13);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(4, 0);
      ctx.lineTo(0, 6);
      ctx.lineTo(-4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  class ObsidianAlembic {
    constructor(x, y, requiredEssence = 3) {
      this.x = x;
      this.y = y;
      this.radius = 24;
      this.requiredEssence = requiredEssence;
      this.ignited = false;
      this.pulse = 0;
    }

    update(dt) {
      this.pulse += dt * (this.ignited ? 4 : 1.8);
    }

    draw(ctx, playerEssence) {
      ctx.save();
      const glowRadius = this.ignited ? 44 + Math.sin(this.pulse) * 6 : 32;
      const grad = ctx.createRadialGradient(this.x, this.y, 6, this.x, this.y, glowRadius);
      if (this.ignited) {
        grad.addColorStop(0, "rgba(255, 157, 59, 0.7)");
        grad.addColorStop(1, "rgba(155, 109, 255, 0)");
      } else {
        grad.addColorStop(0, "rgba(155, 109, 255, 0.35)");
        grad.addColorStop(1, "rgba(155, 109, 255, 0)");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(this.x, this.y, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // Obsidian vessel
      ctx.fillStyle = "#161324";
      ctx.strokeStyle = this.ignited ? "#ff9d3b" : "#9b6dff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner core
      ctx.fillStyle = this.ignited ? "#ff9d3b" : playerEssence >= this.requiredEssence ? "#38e8ff" : "#4b426b";
      ctx.beginPath();
      ctx.arc(this.x, this.y, 9, 0, Math.PI * 2);
      ctx.fill();

      if (!this.ignited) {
        ctx.fillStyle = "#dcd6f7";
        ctx.font = "bold 11px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`Press E (${this.requiredEssence} Essence)`, this.x, this.y - 32);
      }
      ctx.restore();
    }
  }

  class Enemy {
    constructor(waypoints, speed = 105, color = "#ff5c7a") {
      this.waypoints = waypoints;
      this.x = waypoints[0].x;
      this.y = waypoints[0].y;
      this.targetIdx = 1 % waypoints.length;
      this.speed = speed;
      this.radius = 13;
      this.color = color;
      this.stunTimer = 0;
    }

    update(dt) {
      if (this.stunTimer > 0) {
        this.stunTimer = Math.max(0, this.stunTimer - dt);
        return;
      }
      const target = this.waypoints[this.targetIdx];
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const d = Math.hypot(dx, dy);
      if (d < 4) {
        this.targetIdx = (this.targetIdx + 1) % this.waypoints.length;
      } else {
        this.x += (dx / d) * this.speed * dt;
        this.y += (dy / d) * this.speed * dt;
      }
    }

    draw(ctx) {
      ctx.save();
      ctx.shadowColor = this.stunTimer > 0 ? "#38e8ff" : this.color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = this.stunTimer > 0 ? "#4f7a94" : this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#160d18";
      ctx.beginPath();
      ctx.arc(this.x, this.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  class LeyFissure {
    constructor(x, y, radius = 26, period = 3.0, phase = 0) {
      this.x = x;
      this.y = y;
      this.radius = radius;
      this.period = period;
      this.timer = phase;
      this.active = false;
    }

    update(dt) {
      this.timer = (this.timer + dt) % this.period;
      this.active = this.timer > this.period * 0.58;
    }

    draw(ctx) {
      ctx.save();
      if (this.active) {
        ctx.fillStyle = "rgba(255, 92, 58, 0.38)";
        ctx.strokeStyle = "#ff7b3b";
        ctx.lineWidth = 2.5;
      } else {
        ctx.fillStyle = "rgba(255, 157, 59, 0.1)";
        ctx.strokeStyle = "rgba(255, 157, 59, 0.35)";
        ctx.lineWidth = 1.5;
      }
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  class Portal {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.radius = 24;
      this.open = false;
      this.spin = 0;
    }

    update(dt) {
      this.spin += dt * 2.5;
    }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.spin);
      ctx.strokeStyle = this.open ? "#38e8ff" : "#3a3552";
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.stroke();

      if (this.open) {
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(56, 232, 255, 0.28)";
        ctx.beginPath();
        ctx.arc(0, 0, this.radius - 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  global.ObsidianGame = global.ObsidianGame || {};
  global.ObsidianGame.Entities = {
    Player,
    EssenceCrystal,
    ObsidianAlembic,
    Enemy,
    LeyFissure,
    Portal,
    circleRectCollide,
    dist,
  };
})(window);
