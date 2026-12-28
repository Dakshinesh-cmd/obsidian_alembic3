/**
 * Renderer.js - Responsive HiDPI Canvas 2D renderer with camera shake & particles.
 */
(function (global) {
  "use strict";

  class Renderer {
    constructor(canvas, logicalWidth = 960, logicalHeight = 600) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.logicalWidth = logicalWidth;
      this.logicalHeight = logicalHeight;
      this.canvas.logicalWidth = logicalWidth;
      this.canvas.logicalHeight = logicalHeight;

      this.shakeTime = 0;
      this.shakeIntensity = 0;
      this.camX = 0;
      this.camY = 0;
      this.zoom = 1;
      this.targetZoom = 1;
      this.particles = [];

      this._onResize = () => this.resize();
      window.addEventListener("resize", this._onResize);
      this.resize();
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pad = 24;
      const availW = Math.max(320, window.innerWidth - pad);
      const availH = Math.max(240, window.innerHeight - pad);
      const aspect = this.logicalWidth / this.logicalHeight;

      let displayW = availW;
      let displayH = displayW / aspect;
      if (displayH > availH) {
        displayH = availH;
        displayW = displayH * aspect;
      }

      this.canvas.style.width = `${Math.floor(displayW)}px`;
      this.canvas.style.height = `${Math.floor(displayH)}px`;
      this.canvas.width = Math.floor(this.logicalWidth * dpr);
      this.canvas.height = Math.floor(this.logicalHeight * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    triggerShake(intensity = 6, duration = 0.18) {
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
      this.shakeTime = Math.max(this.shakeTime, duration);
    }

    spawnParticles(x, y, color, count = 12, speed = 110, life = 0.45) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const mag = (0.3 + Math.random() * 0.7) * speed;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag,
          radius: 2 + Math.random() * 3,
          color,
          life,
          maxLife: life,
        });
      }
    }

    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        if (this.shakeTime === 0) this.shakeIntensity = 0;
      }
    }

    beginFrame(player = null) {
      const ctx = this.ctx;
      ctx.save();
      ctx.fillStyle = "#0d0c14";
      ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);

      // Subtle cinematic camera easing & zoom toward player
      if (player) {
        this.zoom += (this.targetZoom - this.zoom) * 0.06;
        const targetX = (this.logicalWidth / 2 - player.x) * 0.04;
        const targetY = (this.logicalHeight / 2 - player.y) * 0.04;
        this.camX += (targetX - this.camX) * 0.08;
        this.camY += (targetY - this.camY) * 0.08;
        ctx.translate(this.logicalWidth / 2, this.logicalHeight / 2);
        ctx.scale(this.zoom, this.zoom);
        ctx.translate(-this.logicalWidth / 2 + this.camX, -this.logicalHeight / 2 + this.camY);
      }

      if (this.shakeTime > 0) {
        const ox = (Math.random() - 0.5) * 2 * this.shakeIntensity;
        const oy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
        ctx.translate(ox, oy);
      }
    }

    drawParticles() {
      const ctx = this.ctx;
      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    endFrame() {
      this.drawParticles();
      this.ctx.restore();
    }

    destroy() {
      window.removeEventListener("resize", this._onResize);
    }
  }

  global.ObsidianGame = global.ObsidianGame || {};
  global.ObsidianGame.Renderer = Renderer;
})(window);
