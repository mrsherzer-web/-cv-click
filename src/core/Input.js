const BIND = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight', 'pad10', 'pad6'],
  crouch: ['KeyC', 'ControlLeft', 'pad1'],
  jump: ['Space', 'pad0'],
  interact: ['KeyE', 'pad2'],
  flashlight: ['KeyF', 'pad12'],
  nightvision: ['KeyN', 'pad4'],
  flash: ['KeyR', 'mouse2', 'pad7', 'pad5'],
  time: ['KeyQ', 'pad3'],
  view: ['KeyV', 'pad11'],
  selfie: ['KeyT', 'pad13'],
  phone: ['Tab', 'KeyP', 'pad8'],
  map: ['KeyM', 'pad14'],
  pause: ['Escape', 'pad9'],
  next: ['Space', 'Enter', 'KeyE', 'mouse0', 'pad0', 'pad2'],
  skip: ['Escape', 'Backspace'],
  brake: ['Space', 'pad1'],
};
const GAME_KEYS = new Set(['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ControlLeft', 'KeyQ', 'KeyF', 'KeyR', 'KeyE']);
export class Input {
  constructor(e) {
    this.canvas = e;
    this.keys = new Set();
    this.pressedSet = new Set();
    this.mdx = 0;
    this.mdy = 0;
    this.locked = false;
    this.enabled = true;
    this.capture = false;
    this.virtual = {
      mx: 0,
      my: 0,
      ldx: 0,
      ldy: 0,
      held: new Set(),
      pressed: new Set(),
    };
    this.pad = {
      held: new Set(),
      prev: new Set(),
      lx: 0,
      ly: 0,
      rx: 0,
      ry: 0,
    };
    this.sensitivity = 1;
    this.invertY = false;
    this.onLockChange = null;
    this.lastDevice = 'keyboard';
    window.addEventListener('keydown', (e) => {
      if (e.repeat) {
        if (this.capture && GAME_KEYS.has(e.code)) {
          e.preventDefault();
        }
        return;
      }
      this.keys.add(e.code);
      this.pressedSet.add(e.code);
      this.lastDevice = 'keyboard';
      if (this.capture && (GAME_KEYS.has(e.code) || e.code === 'Tab')) {
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    this.dragLook = true;
    this.lockFailed = false;
    window.addEventListener('mousemove', (e) => {
      if (this.locked || (this.dragLook && this.capture && e.buttons & 1)) {
        this.mdx += e.movementX || 0;
        this.mdy += e.movementY || 0;
      }
    });
    window.addEventListener('mousedown', (e) => {
      let t = 'mouse' + e.button;
      this.keys.add(t);
      this.pressedSet.add(t);
    });
    window.addEventListener('mouseup', (e) => this.keys.delete('mouse' + e.button));
    window.addEventListener('contextmenu', (e) => {
      if (this.capture) {
        e.preventDefault();
      }
    });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
      if (this.onLockChange) {
        this.onLockChange(this.locked);
      }
    });
    document.addEventListener('pointerlockerror', () => {
      if (this._gestureReq) {
        this.lockFail();
      }
    });
  }
  requestLock(e = false) {
    if (this.locked || !this.canvas.requestPointerLock) {
      return;
    }
    this._gestureReq = e;
    let t = () => {
      if (e) {
        this.lockFail();
      }
    };
    try {
      let e = this.canvas.requestPointerLock({
        unadjustedMovement: true,
      });
      if (e && e.catch) {
        e.catch(() => {
          try {
            let e = this.canvas.requestPointerLock();
            if (e && e.catch) {
              e.catch(t);
            }
          } catch {
            t();
          }
        });
      }
    } catch {
      t();
    }
  }
  lockFail() {
    if (!this.lockFailed) {
      this.lockFailed = true;
      this.onLockFail?.();
    }
  }
  exitLock() {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
  }
  pollGamepad() {
    let e = navigator.getGamepads ? navigator.getGamepads() : [];
    let t = e && [...e].find((e) => e && e.connected);
    let n = this.pad;
    n.prev = n.held;
    n.held = new Set();
    if (!t) {
      n.lx = n.ly = n.rx = n.ry = 0;
      return;
    }
    let r = (e) => (Math.abs(e) < 0.15 ? 0 : (e - Math.sign(e) * 0.15) / 0.85);
    n.lx = r(t.axes[0] || 0);
    n.ly = r(t.axes[1] || 0);
    n.rx = r(t.axes[2] || 0);
    n.ry = r(t.axes[3] || 0);
    t.buttons.forEach((e, t) => {
      if (e.pressed || e.value > 0.5) {
        n.held.add('pad' + t);
      }
    });
    if (n.held.size || Math.abs(n.lx) + Math.abs(n.ly) + Math.abs(n.rx) + Math.abs(n.ry) > 0) {
      this.lastDevice = 'gamepad';
    }
    this.gamepad = t;
  }
  down(e) {
    if (!this.enabled) {
      return false;
    }
    let t = BIND[e];
    for (let e of t) {
      if (this.keys.has(e) || this.pad.held.has(e)) {
        return true;
      }
    }
    return this.virtual.held.has(e);
  }
  pressed(e) {
    if (!this.enabled) {
      return false;
    }
    let t = BIND[e];
    for (let e of t) {
      if (this.pressedSet.has(e) || (e.startsWith('pad') && this.pad.held.has(e) && !this.pad.prev.has(e))) {
        return true;
      }
    }
    return this.virtual.pressed.has(e);
  }
  move() {
    if (!this.enabled) {
      return {
        x: 0,
        y: 0,
      };
    }
    let e = 0;
    let t = 0;
    if (this.down('forward')) {
      t += 1;
    }
    if (this.down('back')) {
      --t;
    }
    if (this.down('right')) {
      e += 1;
    }
    if (this.down('left')) {
      --e;
    }
    e += this.virtual.mx + this.pad.lx;
    t += this.virtual.my - this.pad.ly;
    let n = Math.hypot(e, t);
    if (n > 1) {
      e /= n;
      t /= n;
    }
    return {
      x: e,
      y: t,
    };
  }
  look(e) {
    if (!this.enabled) {
      return {
        dx: 0,
        dy: 0,
      };
    }
    let t = this.sensitivity * 0.0022;
    let n = this.mdx * t + this.virtual.ldx * 0.0052 * this.sensitivity;
    let r = this.mdy * t + this.virtual.ldy * 0.0052 * this.sensitivity;
    n += this.pad.rx * 2.6 * e * this.sensitivity;
    r += this.pad.ry * 2 * e * this.sensitivity;
    if (this.invertY) {
      r = -r;
    }
    return {
      dx: n,
      dy: r,
    };
  }
  endFrame() {
    this.pressedSet.clear();
    this.mdx = this.mdy = 0;
    this.virtual.ldx = this.virtual.ldy = 0;
    this.virtual.pressed.clear();
  }
}
