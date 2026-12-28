/**
 * Environment.js - Volcanic glass quarry backdrop, parallax obsidian mountains,
 * glowing lava, rising smoke/embers, pseudo-3D wall depth, shadows, and lighting.
 */
(function (global) {
  "use strict";

  class QuarryEnvironment {
    constructor(width = 960, height = 600) {
      this.width = width;
      this.height = height;
      this.time = 0;
      this.intensity = 1; // 1.0 = calm (Level 1), 1.5 = intense (Level 2)

      // Smoke plumes
      this.smoke = Array.from({ length: 18 }, () => this._makeSmoke(true));
      // Floating embers
      this.embers = Array.from({ length: 34 }, () => this._makeEmber(true));

      // Precomputed obsidian mountain silhouettes for 2 parallax layers
      this.farMountains = [
        { x: -60, w: 240, h: 210, peak: 0.45 },
        { x: 140, w: 280, h: 260, peak: 0.55 },
        { x: 380, w: 260, h: 230, peak: 0.4 },
        { x: 600, w: 300, h: 275, peak: 0.6 },
        { x: 840, w: 240, h: 205, peak: 0.5 },
      ];

      this.midRidges = [
        { x: -40, w: 210, h: 135, peak: 0.35 },
        { x: 150, w: 230, h: 155, peak: 0.65 },
        { x: 360, w: 220, h: 140, peak: 0.5 },
        { x: 560, w: 250, h: 165, peak: 0.4 },
        { x: 790, w: 230, h: 145, peak: 0.55 },
      ];
    }

    _makeSmoke(randomY = false) {
      return {
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : this.height + 40,
        radius: 26 + Math.random() * 44,
        vy: 14 + Math.random() * 20,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.6 + Math.random() * 0.8,
        alpha: 0.04 + Math.random() * 0.06,
      };
    }

    _makeEmber(randomY = false) {
      return {
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : this.height + 10,
        size: 1.2 + Math.random() * 2.2,
        vy: 28 + Math.random() * 42,
        vx: (Math.random() - 0.5) * 18,
        life: Math.random() * Math.PI * 2,
      };
    }

    setIntensity(value = 1) {
      this.intensity = value;
    }

    update(dt) {
      this.time += dt * this.intensity;

      for (const s of this.smoke) {
        s.y -= s.vy * dt;
        s.swayPhase += s.swaySpeed * dt;
        s.x += Math.sin(s.swayPhase) * 10 * dt;
        if (s.y < -s.radius * 2) {
          Object.assign(s, this._makeSmoke(false));
        }
      }

      for (const e of this.embers) {
        e.y -= e.vy * dt;
        e.x += e.vx * dt + Math.sin(this.time * 2 + e.life) * 8 * dt;
        if (e.y < -10) {
          Object.assign(e, this._makeEmber(false));
        }
      }
    }

    drawBackdrop(ctx, player) {
      // Parallax offset based on player position relative to center
      const px = player ? (player.x - this.width / 2) / (this.width / 2) : 0;
      const py = player ? (player.y - this.height / 2) / (this.height / 2) : 0;

      // 1. Volcanic sky & magma horizon gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, this.height);
      skyGrad.addColorStop(0, "#090712");
      skyGrad.addColorStop(0.55, "#151024");
      skyGrad.addColorStop(1, "#2a1218");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, this.width, this.height);

      // 2. Far Parallax Obsidian Mountains (0.12x)
      this._drawMountainLayer(ctx, this.farMountains, -px * 14, -py * 8, "#110e1d", "#2b2147", 0.65);

      // 3. Mid Parallax Quarry Ridges + Distant Lava Veins (0.28x)
      this._drawMountainLayer(ctx, this.midRidges, -px * 28, -py * 14, "#171226", "#422b5c", 0.8);

      // 4. Quarry Floor Plate with subtle volcanic glass sheen
      const floorGrad = ctx.createRadialGradient(
        this.width / 2 - px * 20,
        this.height / 2 - py * 12,
        40,
        this.width / 2,
        this.height / 2,
        540
      );
      floorGrad.addColorStop(0, "rgba(30, 25, 48, 0.86)");
      floorGrad.addColorStop(1, "rgba(12, 10, 18, 0.94)");
      ctx.fillStyle = floorGrad;
      ctx.fillRect(24, 24, this.width - 48, this.height - 48);

      // Subtle glowing lava cracks in the quarry floor
      this._drawLavaCracks(ctx);
    }

    _drawMountainLayer(ctx, peaks, ox, oy, fillColor, rimColor, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const baseY = this.height;
      for (const m of peaks) {
        const x0 = m.x + ox;
        const peakX = x0 + m.w * m.peak;
        const peakY = baseY - m.h + oy;
        const x1 = x0 + m.w;

        ctx.fillStyle = fillColor;
        ctx.beginPath();
        ctx.moveTo(x0, baseY);
        ctx.lineTo(peakX, peakY);
        ctx.lineTo(x1, baseY);
        ctx.closePath();
        ctx.fill();

        // Sharp obsidian glass rim highlight
        ctx.strokeStyle = rimColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x0, baseY);
        ctx.lineTo(peakX, peakY);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawLavaCracks(ctx) {
      ctx.save();
      const pulse = 0.45 + Math.sin(this.time * 2.2) * 0.2;
      ctx.strokeStyle = `rgba(255, 94, 43, ${pulse * 0.35})`;
      ctx.lineWidth = 2;
      ctx.shadowColor = "#ff5e2b";
      ctx.shadowBlur = 10;

      const cracks = [
        [
          [80, 160],
          [145, 205],
          [190, 195],
        ],
        [
          [740, 420],
          [805, 455],
          [870, 430],
        ],
        [
          [420, 480],
          [475, 515],
          [530, 495],
        ],
      ];

      for (const pts of cracks) {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i][0], pts[i][1]);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    drawPseudo3DWalls(ctx, walls) {
      const depth = 10;
      ctx.save();

      // Drop shadows first
      ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
      for (const w of walls) {
        ctx.fillRect(w.x + 6, w.y + 8, w.w, w.h);
      }

      // Extruded obsidian front face + glass top face
      for (const w of walls) {
        // Side/front shadow face
        ctx.fillStyle = "#0e0b18";
        ctx.fillRect(w.x, w.y, w.w, w.h);

        // Top beveled obsidian glass face
        const topH = Math.max(4, w.h - depth);
        const grad = ctx.createLinearGradient(w.x, w.y, w.x + w.w, w.y + topH);
        grad.addColorStop(0, "#261f3d");
        grad.addColorStop(0.5, "#19152b");
        grad.addColorStop(1, "#120f20");
        ctx.fillStyle = grad;
        ctx.fillRect(w.x, w.y, w.w, topH);

        // Specular obsidian rim
        ctx.strokeStyle = "rgba(164, 128, 255, 0.38)";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, topH - 1);
      }

      ctx.restore();
    }

    drawEntityShadows(ctx, entities) {
      ctx.save();
      ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
      for (const e of entities) {
        if (!e) continue;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + (e.radius || 12) * 0.75, (e.radius || 12) * 0.9, (e.radius || 12) * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawAtmosphereAndLighting(ctx, player, alembics, crystals, fissures) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      // Player aether light
      if (player) {
        this._drawLightPool(ctx, player.x, player.y, 110, "rgba(56, 232, 255, 0.12)");
      }

      // Alembic glow
      for (const a of alembics) {
        const color = a.ignited ? "rgba(255, 157, 59, 0.22)" : "rgba(155, 109, 255, 0.12)";
        this._drawLightPool(ctx, a.x, a.y, a.ignited ? 130 : 80, color);
      }

      // Crystal glow
      for (const c of crystals) {
        if (!c.collected) {
          this._drawLightPool(ctx, c.x, c.y, 55, "rgba(56, 232, 255, 0.14)");
        }
      }

      // Active lava fissures
      for (const f of fissures) {
        if (f.active) {
          this._drawLightPool(ctx, f.x, f.y, 75, "rgba(255, 90, 40, 0.2)");
        }
      }

      ctx.restore();

      // Rising smoke plumes
      ctx.save();
      for (const s of this.smoke) {
        const grad = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, s.radius);
        grad.addColorStop(0, `rgba(140, 125, 175, ${s.alpha})`);
        grad.addColorStop(1, "rgba(20, 16, 30, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing embers
      for (const e of this.embers) {
        ctx.fillStyle = this.intensity > 1.2 ? "rgba(255, 110, 55, 0.9)" : "rgba(255, 157, 59, 0.72)";
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * (this.intensity > 1.2 ? 1.25 : 1), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Subtle vignette
      const vig = ctx.createRadialGradient(
        this.width / 2,
        this.height / 2,
        this.height * 0.38,
        this.width / 2,
        this.height / 2,
        this.width * 0.65
      );
      vig.addColorStop(0, "rgba(0, 0, 0, 0)");
      vig.addColorStop(1, "rgba(4, 3, 8, 0.55)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    _drawLightPool(ctx, x, y, radius, color) {
      const grad = ctx.createRadialGradient(x, y, 2, x, y, radius);
      grad.addColorStop(0, color);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  global.ObsidianGame = global.ObsidianGame || {};
  global.ObsidianGame.QuarryEnvironment = QuarryEnvironment;
})(window);
