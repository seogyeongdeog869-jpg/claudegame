// Keyboard + mouse input with pointer lock.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mx = 0; this.my = 0;         // accumulated mouse delta (decays in player)
    this.fire = false;                // cannons held
    this.firePressed = false;         // missile edge
    this.locked = false;
    this.enabled = false;

    addEventListener('keydown', (e) => {
      if (!this.enabled) return;
      this.keys.add(e.code);
      if (e.code === 'KeyF') this.firePressed = true;
      if (e.code === 'Space') { this.fire = true; e.preventDefault(); }
      if (['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Space') this.fire = false;
    });

    canvas.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      if (e.button === 0) this.fire = true;
      if (e.button === 2) this.firePressed = true;
    });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.fire = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    document.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      this.mx += e.movementX;
      this.my += e.movementY;
    });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
    });
  }

  key(code) { return this.keys.has(code); }
  requestLock() { if (this.canvas.requestPointerLock) this.canvas.requestPointerLock(); }
  exitLock() { if (document.exitPointerLock) document.exitPointerLock(); }

  // arrow-key steering fallback (added to mouse deltas)
  poll() {
    if (this.key('ArrowLeft')) this.mx -= 8;
    if (this.key('ArrowRight')) this.mx += 8;
    if (this.key('ArrowUp')) this.my -= 8;
    if (this.key('ArrowDown')) this.my += 8;
  }
  consumeMissile() { const p = this.firePressed; this.firePressed = false; return p; }
}
