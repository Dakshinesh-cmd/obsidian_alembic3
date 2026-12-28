/**
 * Audio.js - Procedural Web Audio API synthesizer for alchemical SFX.
 */
(function (global) {
  "use strict";

  class AudioManager {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.volume = 0.7;
      this.ambienceTimer = null;
    }

    setVolume(v) {
      this.volume = Math.max(0, Math.min(1, v));
    }

    startAmbience() {
      if (this.ambienceTimer) return;
      const notes = [110, 130.81, 146.83, 164.81, 130.81, 110, 98, 123.47];
      let step = 0;
      this.ambienceTimer = setInterval(() => {
        if (this.muted || !this.ctx || this.ctx.state !== "running") return;
        const freq = notes[step % notes.length];
        this.playTone(freq, 1.4, "sine", 0.035 * this.volume);
        this.playTone(freq * 1.5, 1.1, "triangle", 0.015 * this.volume);
        step++;
      }, 1500);
    }

    stopAmbience() {
      if (this.ambienceTimer) {
        clearInterval(this.ambienceTimer);
        this.ambienceTimer = null;
      }
    }

    playGlassLock() {
      this.playTone(1046.5, 0.14, "sine", 0.1 * this.volume, 1567.98);
      setTimeout(() => this.playTone(1318.5, 0.18, "triangle", 0.08 * this.volume), 55);
    }

    playCondense() {
      this.playTone(680, 0.09, "sine", 0.05 * this.volume, 920);
    }

    playVictory() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 0.35, "triangle", 0.12 * this.volume), i * 110);
      });
    }

    _ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    playTone(freq, duration = 0.15, type = "sine", volume = 0.12, slideTo = null) {
      if (this.muted) return;
      this._ensureContext();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }

      gain.gain.setValueAtTime(volume * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + duration);
    }

    playCrystal() {
      this.playTone(587.33, 0.12, "triangle", 0.14, 880);
      setTimeout(() => this.playTone(880, 0.18, "sine", 0.1, 1174.66), 60);
    }

    playAlembic() {
      this.playTone(220, 0.25, "sawtooth", 0.08, 440);
      setTimeout(() => this.playTone(440, 0.3, "triangle", 0.12, 660), 90);
      setTimeout(() => this.playTone(660, 0.35, "sine", 0.12, 880), 180);
    }

    playDash() {
      this.playTone(320, 0.14, "sine", 0.1, 140);
    }

    playPulse() {
      this.playTone(480, 0.18, "triangle", 0.11, 240);
    }

    playHit() {
      this.playTone(130, 0.22, "sawtooth", 0.15, 55);
    }

    playPortal() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 0.22, "sine", 0.11), i * 70);
      });
    }
  }

  global.ObsidianGame = global.ObsidianGame || {};
  global.ObsidianGame.AudioManager = AudioManager;
})(window);
