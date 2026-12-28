/**
 * Input.js - Keyboard and pointer input manager.
 * Tracks held keys and single-frame edge presses.
 */
(function (global) {
  "use strict";

  class Input {
    constructor(canvas) {
      this.canvas = canvas;
      this.keysDown = new Set();
      this.keysPressed = new Set();
      this.pointer = { x: 0, y: 0, down: false, clicked: false };

      this._onKeyDown = (e) => {
        const code = e.code;
        if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
          e.preventDefault();
        }
        if (!this.keysDown.has(code)) {
          this.keysPressed.add(code);
        }
        this.keysDown.add(code);
      };

      this._onKeyUp = (e) => {
        this.keysDown.delete(e.code);
      };

      this._onPointerDown = (e) => {
        this._updatePointerPos(e);
        this.pointer.down = true;
        this.pointer.clicked = true;
      };

      this._onPointerMove = (e) => {
        this._updatePointerPos(e);
      };

      this._onPointerUp = () => {
        this.pointer.down = false;
      };

      window.addEventListener("keydown", this._onKeyDown);
      window.addEventListener("keyup", this._onKeyUp);
      canvas.addEventListener("pointerdown", this._onPointerDown);
      window.addEventListener("pointermove", this._onPointerMove);
      window.addEventListener("pointerup", this._onPointerUp);
    }

    _updatePointerPos(e) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * this.canvas.logicalWidth;
      this.pointer.y = ((e.clientY - rect.top) / rect.height) * this.canvas.logicalHeight;
    }

    isDown(code) {
      return this.keysDown.has(code);
    }

    wasPressed(code) {
      return this.keysPressed.has(code);
    }

    getMoveVector() {
      let dx = 0;
      let dy = 0;
      if (this.isDown("KeyW") || this.isDown("ArrowUp")) dy -= 1;
      if (this.isDown("KeyS") || this.isDown("ArrowDown")) dy += 1;
      if (this.isDown("KeyA") || this.isDown("ArrowLeft")) dx -= 1;
      if (this.isDown("KeyD") || this.isDown("ArrowRight")) dx += 1;

      if (dx !== 0 && dy !== 0) {
        const inv = 1 / Math.SQRT2;
        dx *= inv;
        dy *= inv;
      }
      return { x: dx, y: dy };
    }

    endFrame() {
      this.keysPressed.clear();
      this.pointer.clicked = false;
    }

    destroy() {
      window.removeEventListener("keydown", this._onKeyDown);
      window.removeEventListener("keyup", this._onKeyUp);
      this.canvas.removeEventListener("pointerdown", this._onPointerDown);
      window.removeEventListener("pointermove", this._onPointerMove);
      window.removeEventListener("pointerup", this._onPointerUp);
    }
  }

  global.ObsidianGame = global.ObsidianGame || {};
  global.ObsidianGame.Input = Input;
})(window);
