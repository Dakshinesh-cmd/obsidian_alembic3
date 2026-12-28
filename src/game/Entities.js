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
      this.z = 0; // Jump height above ground
      this.vz = 0;
      this.radius = 14;
      this.walkSpeed = 200;
      this.runSpeed = 310;
      this.hp = 100;
      this.maxHp = 100;
      this.invulnTimer = 0;

      // Animation state: "idle" | "walk" | "run" | "jump" | "interact"
      this.animState = "idle";
      this.animTime = 0;
      this.interactTimer = 0;

      // Stamina / Dash-Run
      this.dashCooldown = 0;
      this.dashMaxCooldown = 1.2;

      // Pulse / Interact
      this.pulseCooldown = 0;
      this.pulseWave = 0;
      this.facing = { x: 1, y: 0 };
    }

    update(dt, input, walls, renderer, audio) {
      this.animTime += dt;
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
      if (this.pulseCooldown > 0) this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);
      if (this.pulseWave > 0) this.pulseWave = Math.max(0, this.pulseWave - dt * 3.2);
      if (this.interactTimer > 0) this.interactTimer = Math.max(0, this.interactTimer - dt);

      const move = input.getMoveVector();
      const isMoving = move.x !== 0 || move.y !== 0;
      const isRunning = isMoving && (input.isDown("ShiftLeft") || input.isDown("ShiftRight"));

      // Aim toward mouse when clicking, or toward movement direction
      if (input.pointer.clicked) {
        const dx = input.pointer.x - this.x;
        const dy = input.pointer.y - this.y;
        const d = Math.hypot(dx, dy);
        if (d > 1) this.facing = { x: dx / d, y: dy / d };
      } else if (isMoving) {
        this.facing = { x: move.x, y: move.y };
      }

      // Jump (Space)
      if (input.wasPressed("Space") && this.z === 0) {
        this.vz = 290;
        audio.playDash();
        renderer.spawnParticles(this.x, this.y, "#c8b6ff", 8, 80, 0.3);
      }

      // Vertical jump physics
      if (this.z > 0 || this.vz !== 0) {
        this.z += this.vz * dt;
        this.vz -= 780 * dt;
        if (this.z <= 0) {
          this.z = 0;
          this.vz = 0;
          renderer.spawnParticles(this.x, this.y, "#9b6dff", 6, 65, 0.25);
        }
      }

      const speed = isRunning ? this.runSpeed : this.walkSpeed;
      const vx = move.x * speed;
      const vy = move.y * speed;

      if (isRunning && Math.random() < 0.35 && this.z === 0) {
        renderer.spawnParticles(this.x, this.y + 8, "#38e8ff", 1, 35, 0.22);
      }

      // Smooth X then Y wall collision resolution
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

      // Determine animation state
      if (this.interactTimer > 0) this.animState = "interact";
      else if (this.z > 0) this.animState = "jump";
      else if (isRunning) this.animState = "run";
      else if (isMoving) this.animState = "walk";
      else this.animState = "idle";
    }

    triggerInteract() {
      this.interactTimer = 0.28;
      this.pulseCooldown = 0.4;
      this.pulseWave = 1;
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
        ctx.arc(this.x, this.y - this.z, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 18) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Animation offsets
      let bobY = 0;
      let leanX = 0;
      if (this.animState === "idle") {
        bobY = Math.sin(this.animTime * 2.6) * 2;
      } else if (this.animState === "walk") {
        bobY = Math.abs(Math.sin(this.animTime * 9)) * -3.5;
      } else if (this.animState === "run") {
        bobY = Math.abs(Math.sin(this.animTime * 15)) * -5;
        leanX = this.facing.x * 3;
      } else if (this.animState === "interact") {
        bobY = -4;
      }

      const drawX = this.x + leanX;
      const drawY = this.y - this.z + bobY;

      // Outer aether glow
      const grad = ctx.createRadialGradient(drawX, drawY, 4, drawX, drawY, 26);
      grad.addColorStop(0, this.animState === "interact" ? "rgba(255, 157, 59, 0.55)" : "rgba(56, 232, 255, 0.45)");
      grad.addColorStop(1, "rgba(56, 232, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(drawX, drawY, 26, 0, Math.PI * 2);
      ctx.fill();

      // Animated feet/stride
      if (this.animState === "walk" || this.animState === "run") {
        const stride = Math.sin(this.animTime * (this.animState === "run" ? 15 : 9)) * 6;
        ctx.fillStyle = "#38e8ff";
        ctx.beginPath();
        ctx.arc(drawX - 5, drawY + 11 + stride * 0.5, 3.2, 0, Math.PI * 2);
        ctx.arc(drawX + 5, drawY + 11 - stride * 0.5, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Alchemist cloak body
      ctx.fillStyle = "#1f1a38";
      ctx.strokeStyle = this.animState === "interact" ? "#ff9d3b" : "#38e8ff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(drawX, drawY, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Alchemical hood/visor sigil
      ctx.fillStyle = "#c8b6ff";
      ctx.beginPath();
      ctx.arc(drawX + this.facing.x * 5, drawY + this.facing.y * 5, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Staff orb in facing direction
      const orbDist = this.animState === "interact" ? 19 : 15;
      ctx.fillStyle = this.animState === "interact" ? "#ff9d3b" : "#38e8ff";
      ctx.beginPath();
      ctx.arc(drawX + this.facing.x * orbDist, drawY + this.facing.y * orbDist, 3.5, 0, Math.PI * 2);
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
      this.spin = Math.random() * Math.PI * 2;
    }

    update(dt) {
      this.bob += dt * 3.2;
      this.spin += dt * 2.2;
    }

    draw(ctx) {
      if (this.collected) return;
      const yOff = Math.sin(this.bob) * 4;
      const widthScale = 0.55 + Math.abs(Math.cos(this.spin)) * 0.45;
      ctx.save();
      ctx.translate(this.x, this.y + yOff);
      ctx.scale(widthScale, 1);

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
    constructor(x, y, requiredEssence = 3, label = "Alembic") {
      this.x = x;
      this.y = y;
      this.radius = 28;
      this.requiredEssence = requiredEssence;
      this.label = label;
      this.ignited = false;
      this.targetCompleted = false;
      this.pulse = 0;
      this.gearAngle = 0;
      this.fillLevel = 0; // 0..1 for collection flasks
      this.condensationProgress = 0; // 0..1
      this.vaporParticles = [];
      this.routePureTo = "left"; // "left" | "right"
      this.purity = 100; // 0..100%
      this.contamination = 0;
      this.temperature = 20; // °C (Safe <= 75, Critical >= 100)
      this.overheated = false;
    }

    cool(amount = 28) {
      this.temperature = Math.max(20, this.temperature - amount);
    }

    addHeat(amount = 12) {
      this.temperature = Math.min(100, this.temperature + amount);
      if (this.temperature >= 100) this.overheated = true;
    }

    toggleValve() {
      this.routePureTo = this.routePureTo === "left" ? "right" : "left";
    }

    update(dt) {
      this.pulse += dt * (this.ignited ? 4.5 : 1.8);
      this.gearAngle += dt * (this.ignited ? 3.2 : 0.6);

      if (this.ignited) {
        if (this.condensationProgress < 1) {
          this.condensationProgress = Math.min(1, this.condensationProgress + dt * 0.45);
          this.fillLevel = this.condensationProgress;
        } else {
          this.targetCompleted = true;
        }
        // Temperature rises during active distillation
        this.temperature = Math.min(100, this.temperature + dt * 5.5);
        if (this.temperature >= 100) {
          this.overheated = true;
        }
        // Spawn pure (cyan) and impure (crimson) vapor droplets
        if (Math.random() < 0.45) {
          const pure = Math.random() < 0.72;
          const targetSide = pure
            ? this.routePureTo === "left" ? -1 : 1
            : this.routePureTo === "left" ? 1 : -1;
          this.vaporParticles.push({
            side: targetSide,
            pure,
            t: 0,
            speed: 0.9 + Math.random() * 0.5,
          });
        }
      }

      for (let i = this.vaporParticles.length - 1; i >= 0; i--) {
        const vp = this.vaporParticles[i];
        vp.t += vp.speed * dt;
        if (vp.t >= 1) {
          if (!vp.pure && vp.side === (this.routePureTo === "left" ? -1 : 1)) {
            this.contamination = Math.min(100, this.contamination + 5);
            this.purity = Math.max(0, 100 - this.contamination);
          }
          this.vaporParticles.splice(i, 1);
        }
      }
    }

    draw(ctx, playerEssence) {
      ctx.save();
      const x = this.x;
      const y = this.y;

      // Ambient glow
      const glowRadius = this.ignited ? 56 + Math.sin(this.pulse) * 6 : 36;
      const grad = ctx.createRadialGradient(x, y, 6, x, y, glowRadius);
      if (this.ignited) {
        grad.addColorStop(0, "rgba(255, 157, 59, 0.65)");
        grad.addColorStop(1, "rgba(155, 109, 255, 0)");
      } else {
        grad.addColorStop(0, "rgba(155, 109, 255, 0.3)");
        grad.addColorStop(1, "rgba(155, 109, 255, 0)");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // Vapor pipes connecting to left & right collection flasks
      ctx.strokeStyle = this.ignited ? "#ff9d3b" : "#5e5085";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - 16, y - 10);
      ctx.quadraticCurveTo(x - 32, y - 24, x - 34, y + 4);
      ctx.moveTo(x + 16, y - 10);
      ctx.quadraticCurveTo(x + 32, y - 24, x + 34, y + 4);
      ctx.stroke();

      // Animated vapor particles flowing along the pipes
      for (const vp of this.vaporParticles) {
        const t = vp.t;
        const p0x = x + vp.side * 16;
        const p0y = y - 10;
        const p1x = x + vp.side * 32;
        const p1y = y - 24;
        const p2x = x + vp.side * 34;
        const p2y = y + 4;
        const vx = (1 - t) * (1 - t) * p0x + 2 * (1 - t) * t * p1x + t * t * p2x;
        const vy = (1 - t) * (1 - t) * p0y + 2 * (1 - t) * t * p1y + t * t * p2y;

        ctx.fillStyle = vp.pure ? "#38e8ff" : "#ff5c7a";
        ctx.beginPath();
        ctx.arc(vx, vy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Left & Right Collection Flasks (pseudo-3D glass bulbs)
      [-34, 34].forEach((fx) => {
        const fy = y + 10;
        ctx.fillStyle = "rgba(22, 19, 36, 0.9)";
        ctx.strokeStyle = "#8d7ab8";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(x + fx, fy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Liquid inside flask
        if (this.fillLevel > 0) {
          ctx.fillStyle = this.ignited ? "#38e8ff" : "#9b6dff";
          ctx.beginPath();
          ctx.arc(x + fx, fy + 2, 6 * this.fillLevel, 0, Math.PI * 2);
          ctx.fill();
        }
        // Specular highlight
        ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
        ctx.beginPath();
        ctx.arc(x + fx - 3, fy - 3, 2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Pseudo-3D Obsidian Pedestal Base
      ctx.fillStyle = "#120f1e";
      ctx.strokeStyle = "#4b3e70";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y + 14, 26, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotating Alchemical Gear Ring
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(this.gearAngle);
      ctx.strokeStyle = this.ignited ? "#ff9d3b" : "#9b6dff";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Main Vitric Glass Chamber
      const chamberGrad = ctx.createRadialGradient(x - 6, y - 6, 3, x, y, 20);
      chamberGrad.addColorStop(0, "rgba(180, 235, 255, 0.35)");
      chamberGrad.addColorStop(0.6, "rgba(30, 24, 52, 0.85)");
      chamberGrad.addColorStop(1, "rgba(15, 12, 26, 0.95)");
      ctx.fillStyle = chamberGrad;
      ctx.strokeStyle = this.ignited ? "#ff9d3b" : "#a88cff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner distillate core + rising bubble
      const ready = playerEssence >= this.requiredEssence;
      ctx.fillStyle = this.ignited ? "#ff9d3b" : ready ? "#38e8ff" : "#4b426b";
      ctx.beginPath();
      ctx.arc(x, y, 7 + Math.sin(this.pulse) * 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Glass specular highlight
      ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
      ctx.beginPath();
      ctx.ellipse(x - 7, y - 7, 4, 2, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();

      if (this.temperature >= 75) {
        ctx.fillStyle = this.temperature >= 90 ? "#ff4d6d" : "#ff9d3b";
        ctx.font = "bold 11px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`⚠ OVERHEATING (${Math.round(this.temperature)}°C) [C] Cool`, x, y - 36);
      } else if (!this.ignited) {
        ctx.fillStyle = ready ? "#38e8ff" : "#dcd6f7";
        ctx.font = "bold 11px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          ready ? `[E / Click] Ignite ${this.label}` : `${this.label}: ${this.requiredEssence} Essence`,
          x,
          y - 34
        );
      }

      // Independent target purity & completion indicator below vessel
      if (this.ignited) {
        ctx.fillStyle = this.targetCompleted ? "#38e8ff" : "#ffd166";
        ctx.font = "bold 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        const status = this.targetCompleted ? "✓" : `${Math.round(this.condensationProgress * 100)}%`;
        ctx.fillText(`${this.label} ${status} | P:${Math.round(this.purity)}%`, x, y + 36);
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

  class PolarityBlock {
    constructor(x, y, polarity = "+", angle = 0) {
      this.x = x;
      this.y = y;
      this.w = 48;
      this.h = 28;
      this.polarity = polarity; // "+" or "-"
      this.angle = angle; // 0 or Math.PI / 2
      this.dragging = false;
      this.locked = false;
      this.partner = null;
      this.connectAnim = 0;
    }

    getBounds() {
      const vertical = Math.abs(Math.sin(this.angle)) > 0.5;
      const bw = vertical ? this.h : this.w;
      const bh = vertical ? this.w : this.h;
      return { x: this.x - bw / 2, y: this.y - bh / 2, w: bw, h: bh };
    }

    containsPoint(px, py) {
      const b = this.getBounds();
      return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
    }

    rotate() {
      if (this.locked) return;
      this.angle = this.angle === 0 ? Math.PI / 2 : 0;
    }

    update(dt) {
      if (this.connectAnim > 0) {
        this.connectAnim = Math.max(0, this.connectAnim - dt * 1.8);
      }
    }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);

      const isPos = this.polarity === "+";
      const baseColor = isPos ? "#ff5c7a" : "#38e8ff";
      const fillBg = isPos ? "#2b1322" : "#112433";

      // Connection lock pulse
      if (this.connectAnim > 0) {
        ctx.strokeStyle = `rgba(255, 220, 120, ${this.connectAnim})`;
        ctx.lineWidth = 4;
        ctx.strokeRect(-this.w / 2 - 5, -this.h / 2 - 5, this.w + 10, this.h + 10);
      }

      // Shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fillRect(-this.w / 2 + 4, -this.h / 2 + 5, this.w, this.h);

      // Block body
      if (this.locked) {
        // Vitric glass bridge deck with glowing edges & reflection
        ctx.shadowColor = "#38e8ff";
        ctx.shadowBlur = 12;
        ctx.fillStyle = "rgba(56, 232, 255, 0.22)";
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 2.5;
        ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);
        ctx.strokeRect(-this.w / 2, -this.h / 2, this.w, this.h);

        // Diagonal glass reflection sheen
        ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
        ctx.beginPath();
        ctx.moveTo(-this.w / 2 + 6, -this.h / 2 + 2);
        ctx.lineTo(-this.w / 2 + 18, -this.h / 2 + 2);
        ctx.lineTo(-this.w / 2 + 8, this.h / 2 - 2);
        ctx.lineTo(-this.w / 2 + 2, this.h / 2 - 2);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = fillBg;
        ctx.strokeStyle = baseColor;
        ctx.lineWidth = this.dragging ? 3 : 2;
        ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);
        ctx.strokeRect(-this.w / 2, -this.h / 2, this.w, this.h);
      }

      // Polarity symbol (+ or -)
      ctx.fillStyle = this.locked ? "#ffd166" : baseColor;
      ctx.font = "bold 16px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.polarity, 0, 1);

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
    PolarityBlock,
    circleRectCollide,
    dist,
  };
})(window);
