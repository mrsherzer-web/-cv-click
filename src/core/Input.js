

const BIND = {
  forward: ["KeyW", "ArrowUp"],
  back: ["KeyS", "ArrowDown"],
  left: ["KeyA", "ArrowLeft"],
  right: ["KeyD", "ArrowRight"],
  sprint: ["ShiftLeft", "ShiftRight", "pad10", "pad6"],
  crouch: ["KeyC", "ControlLeft", "pad1"],
  jump: ["Space", "pad0"],
  interact: ["KeyE", "pad2"],
  flashlight: ["KeyF", "pad12"],
  nightvision: ["KeyN", "pad4"],
  flash: ["KeyR", "mouse2", "pad7", "pad5"],
  time: ["KeyQ", "pad3"],
  view: ["KeyV", "pad11"],
  selfie: ["KeyT", "pad13"],
  phone: ["Tab", "KeyP", "pad8"],
  map: ["KeyM", "pad14"],
  pause: ["Escape", "pad9"],
  next: ["Space", "Enter", "KeyE", "mouse0", "pad0", "pad2"],
  skip: ["Escape", "Backspace"],
  brake: ["Space", "pad1"]
};

const GAME_KEYS = new Set(["Space", "Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ControlLeft", "KeyQ", "KeyF", "KeyR", "KeyE"]);

export class Input {
  constructor(e) {
    this.canvas = e, this.keys = new Set(), this.pressedSet = new Set(), this.mdx = 0, this.mdy = 0, this.locked = !1, this.enabled = !0, this.capture = !1, this.virtual = {
      mx: 0,
      my: 0,
      ldx: 0,
      ldy: 0,
      held: new Set(),
      pressed: new Set()
    }, this.pad = {
      held: new Set(),
      prev: new Set(),
      lx: 0,
      ly: 0,
      rx: 0,
      ry: 0
    }, this.sensitivity = 1, this.invertY = !1, this.onLockChange = null, this.lastDevice = "keyboard", window.addEventListener("keydown", e => {
      if (e.repeat) {
        this.capture && GAME_KEYS.has(e.code) && e.preventDefault();
        return;
      }
      this.keys.add(e.code), this.pressedSet.add(e.code), this.lastDevice = "keyboard", this.capture && (GAME_KEYS.has(e.code) || e.code === "Tab") && e.preventDefault();
    }), window.addEventListener("keyup", e => this.keys.delete(e.code)), window.addEventListener("blur", () => this.keys.clear()), this.dragLook = !0, this.lockFailed = !1, window.addEventListener("mousemove", e => {
      (this.locked || this.dragLook && this.capture && e.buttons & 1) && (this.mdx += e.movementX || 0, this.mdy += e.movementY || 0);
    }), window.addEventListener("mousedown", e => {
      let t = "mouse" + e.button;
      this.keys.add(t), this.pressedSet.add(t);
    }), window.addEventListener("mouseup", e => this.keys.delete("mouse" + e.button)), window.addEventListener("contextmenu", e => {
      this.capture && e.preventDefault();
    }), document.addEventListener("pointerlockchange", () => {
      this.locked = document.pointerLockElement === this.canvas, this.onLockChange && this.onLockChange(this.locked);
    }), document.addEventListener("pointerlockerror", () => {
      this._gestureReq && this.lockFail();
    });
  }
  requestLock(e = !1) {
    if (this.locked || !this.canvas.requestPointerLock) return;
    this._gestureReq = e;
    let t = () => {
      e && this.lockFail();
    };
    try {
      let e = this.canvas.requestPointerLock({
        unadjustedMovement: !0
      });
      e && e.catch && e.catch(() => {
        try {
          let e = this.canvas.requestPointerLock();
          e && e.catch && e.catch(t);
        } catch {
          t();
        }
      });
    } catch {
      t();
    }
  }
  lockFail() {
    this.lockFailed || (this.lockFailed = !0, this.onLockFail?.());
  }
  exitLock() {
    document.pointerLockElement && document.exitPointerLock();
  }
  pollGamepad() {
    let e = navigator.getGamepads ? navigator.getGamepads() : [],
      t = e && [...e].find(e => e && e.connected),
      n = this.pad;
    if (n.prev = n.held, n.held = new Set(), !t) {
      n.lx = n.ly = n.rx = n.ry = 0;
      return;
    }
    let r = e => Math.abs(e) < .15 ? 0 : (e - Math.sign(e) * .15) / .85;
    n.lx = r(t.axes[0] || 0), n.ly = r(t.axes[1] || 0), n.rx = r(t.axes[2] || 0), n.ry = r(t.axes[3] || 0), t.buttons.forEach((e, t) => {
      (e.pressed || e.value > .5) && n.held.add("pad" + t);
    }), (n.held.size || Math.abs(n.lx) + Math.abs(n.ly) + Math.abs(n.rx) + Math.abs(n.ry) > 0) && (this.lastDevice = "gamepad"), this.gamepad = t;
  }
  down(e) {
    if (!this.enabled) return !1;
    let t = BIND[e];
    for (let e of t) if (this.keys.has(e) || this.pad.held.has(e)) return !0;
    return this.virtual.held.has(e);
  }
  pressed(e) {
    if (!this.enabled) return !1;
    let t = BIND[e];
    for (let e of t) if (this.pressedSet.has(e) || e.startsWith("pad") && this.pad.held.has(e) && !this.pad.prev.has(e)) return !0;
    return this.virtual.pressed.has(e);
  }
  move() {
    if (!this.enabled) return {
      x: 0,
      y: 0
    };
    let e = 0,
      t = 0;
    this.down("forward") && (t += 1), this.down("back") && --t, this.down("right") && (e += 1), this.down("left") && --e, e += this.virtual.mx + this.pad.lx, t += this.virtual.my - this.pad.ly;
    let n = Math.hypot(e, t);
    return n > 1 && (e /= n, t /= n), {
      x: e,
      y: t
    };
  }
  look(e) {
    if (!this.enabled) return {
      dx: 0,
      dy: 0
    };
    let t = .0022 * this.sensitivity,
      n = this.mdx * t + this.virtual.ldx * .0052 * this.sensitivity,
      r = this.mdy * t + this.virtual.ldy * .0052 * this.sensitivity;
    return n += this.pad.rx * 2.6 * e * this.sensitivity, r += this.pad.ry * 2 * e * this.sensitivity, this.invertY && (r = -r), {
      dx: n,
      dy: r
    };
  }
  endFrame() {
    this.pressedSet.clear(), this.mdx = this.mdy = 0, this.virtual.ldx = this.virtual.ldy = 0, this.virtual.pressed.clear();
  }
}
