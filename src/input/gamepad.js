// A game controller (an Xbox pad, a PlayStation pad, or any pad the browser reports in the standard layout), read
// through the browser's Gamepad API once a frame. The keyboard, the mouse and the touch buttons keep working
// beside it: the pad only adds to them.
//
//   in the game      left stick walks and steers, right stick looks. The buttons go through the same door as the
//                    keyboard (Controls.key), so every rule about when an action is allowed stays in one place:
//                      A / cross        the action button (E); held, it runs
//                      B / circle       dodge (L)
//                      X / square       punch (J); with a paintball marker in hand, reload (R); in the car, handbrake
//                      Y / triangle     heavy punch (U); in the car, get out (F)
//                      LB / L1          shove (I)
//                      RB / R1          the special attack (O); in the car, handbrake
//                      LT / L2          block or mark (K, held); in the car, brake and reverse
//                      RT / R2          punch or fire (J, held); in the car, gas
//                      left stick press run on and off
//                      Menu / Options   pause (Esc)
//                      View / Share     answer a call, or open the phone
//                      d-pad up         the order to the team, when its button shows; d-pad right: the car radio
//   in a menu        (the start screen, pause, the phone, the garage, a question, the keypad, the hack, the end)
//                    the stick or the d-pad moves a highlight between the buttons that are on the screen,
//                    A presses the highlighted one, B goes back where a menu has a way back
//
// The setting ("device") is which names the screen shows: the keyboard's keys, Xbox letters or PlayStation shapes.
// The names are plain letters and plain shapes, drawn with text. A pad that connects before anything was chosen
// picks its own kind; a choice made in the settings stays.

const DEAD = 0.18;
const LOOK_X = 520, LOOK_Y = 330;     // right stick fully over, in the "pixels of drag" a second the cameras take
const FIRST_REPEAT = 0.38, REPEAT = 0.13;

export const GLYPHS = {
  xbox: { A: 'A', B: 'B', X: 'X', Y: 'Y', LB: 'LB', RB: 'RB', LT: 'LT', RT: 'RT', L3: 'L3', start: 'Menu', select: 'View', up: '↑', right: '→' },
  ps: { A: '✕', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', L3: 'L3', start: 'Options', select: 'Share', up: '↑', right: '→' },
};

// which button of the screen is which key and which pad button (the small tag on it)
const HINTS = {
  btnInteract: ['E', 'A'], btnRun: ['Shift', 'L3'], btnPunch: ['J', 'X'], btnBlock: ['K', 'LT'], btnDodge: ['L', 'B'],
  btnHeavy: ['U', 'Y'], btnShove: ['I', 'LB'], btnSpecial: ['O', 'RB'], btnFire: ['J', 'RT'], btnReload: ['R', 'X'],
  btnMark: ['K', 'LT'], btnSquad: ['', 'up'], btnExit: ['F', 'Y'], btnHandbrake: ['רווח', 'X'], btnGas: ['W', 'RT'],
  btnBrake: ['S', 'LT'], pauseBtn: ['Esc', 'start'], phoneBtn: ['', 'select'], callAnswer: ['', 'select'], radio: ['', 'right'],
};

export function padKind(id = '') {
  return /054c|dualsense|dualshock|playstation|ps[345]|sony|wireless controller/i.test(id) ? 'ps' : 'xbox';
}

const axis = (v = 0) => { const a = Math.abs(v); return a < DEAD ? 0 : Math.sign(v) * (a - DEAD) / (1 - DEAD); };
const shown = (el) => !!el && el.getClientRects().length > 0;
const UI_ROOTS = '.overlay:not([hidden]), #choice:not([hidden]), #keypad:not([hidden]), #hack:not([hidden])';
const FOCUSABLE = 'button:not(:disabled), a[href], a[data-room], #hack svg g';

export class Pad {
  // controls: the game's Controls; hud: for a toast; settings/save: the saved settings; isStarted(): past the start
  // screen; isPaused(): the pause menu is up; pause(): open it
  constructor({ controls, hud, settings, save, desktop = false, isStarted = () => true, isPaused = () => false, pause = () => {} }) {
    Object.assign(this, { controls, hud, settings, save, desktop, isStarted, isPaused, pause });
    this.prev = [];           // the buttons as they were a frame ago
    this.connected = false; this.kind = null; this.name = '';
    this.ui = false;          // a menu has the pad
    this.focus = null;
    this.nav = { dir: null, t: 0 };
    this.heldA = 0;
    this.scan = 0; this.items = [];
    this.keysDown = new Set();
    this.device = ['keys', 'xbox', 'ps'].includes(settings.device) ? settings.device : 'keys';
    this.howtoTouch = document.querySelector('#startScreen .howto')?.innerHTML ?? '';
    this.buildHints();
    for (const b of document.querySelectorAll('[data-device]')) {
      if (b.dataset.device === 'keys' && !desktop) b.textContent = 'מגע';
      b.addEventListener('click', () => this.setDevice(b.dataset.device, true));
    }
    this.showDevice();
  }

  // ---------- the setting: which names the screen shows ----------
  setDevice(device, chosen) {
    this.device = device;
    if (chosen) { this.settings.device = device; this.settings.deviceChosen = true; this.save(this.settings); }
    this.showDevice();
  }

  showDevice() {
    const d = this.device;
    document.documentElement.dataset.device = d;
    for (const b of document.querySelectorAll('[data-device]')) b.setAttribute('aria-pressed', String(b.dataset.device === d));
    for (const [id, [key, padKey]] of Object.entries(HINTS)) {
      const tag = this.tags[id]; if (!tag) continue;
      const text = d === 'keys' ? (this.desktop ? key : '') : GLYPHS[d][padKey];
      tag.textContent = text; tag.hidden = !text;
    }
    const status = this.connected ? `שלט מחובר: ${this.kind === 'ps' ? 'PlayStation' : 'Xbox או תואם'}` : 'אין שלט מחובר. מחברים שלט למחשב ולוחצים בו על כפתור כלשהו.';
    for (const s of document.querySelectorAll('.pad-status')) s.textContent = status;
    const list = document.querySelector('#startScreen .howto');
    if (list) {
      if (d === 'keys') { if (!this.desktop) { list.innerHTML = this.howtoTouch; list.classList.remove('keys'); } else this.onKeysHowto?.(list); }
      else { list.innerHTML = padHowto(GLYPHS[d]).map(([name, text]) => `<li><b>${name}:</b> ${text}</li>`).join(''); list.classList.add('keys'); }
    }
  }

  buildHints() {
    this.tags = {};
    for (const id of Object.keys(HINTS)) {
      const el = document.getElementById(id); if (!el) continue;
      const tag = document.createElement('span');
      tag.className = 'keyhint'; tag.setAttribute('aria-hidden', 'true'); tag.dir = 'ltr'; tag.hidden = true;
      el.append(tag);
      this.tags[id] = tag;
    }
  }

  // ---------- the pad itself ----------
  // a short shake in the hands, for a hit taken or a crash. Only when the player left it on, and only on
  // pads and browsers that can; strength 0..1
  rumble(strength = 0.5, ms = 140) {
    if (this.settings.rumble === false) return false;
    const gp = this.read(), s = Math.min(1, Math.max(0, strength));
    if (!gp || s <= 0) return false;
    try {
      const a = gp.vibrationActuator;
      if (a?.playEffect) { a.playEffect('dual-rumble', { startDelay: 0, duration: ms, weakMagnitude: s, strongMagnitude: s * 0.7 }).catch?.(() => {}); return true; }
      if (a?.pulse) { a.pulse(s, ms); return true; }
    } catch { /* a pad without it */ }
    return false;
  }

  read() {
    let list = [];
    try { list = navigator.getGamepads?.() || []; } catch { /* a page that may not read pads */ }
    let best = null;
    for (const p of list) if (p && p.connected !== false && p.buttons?.length) { if (!best || (p.mapping === 'standard' && best.mapping !== 'standard')) best = p; }
    return best;
  }

  poll(dt) {
    const gp = this.read();
    if (!gp) { if (this.connected) this.lost(); return; }
    if (!this.connected) this.found(gp);
    const B = gp.buttons.map((b) => (typeof b === 'number' ? b : (b.value || (b.pressed ? 1 : 0))));
    const on = (i) => (B[i] || 0) > 0.5;
    const edge = (i) => on(i) && !this.prev[i];
    const lx = axis(gp.axes[0]), ly = axis(gp.axes[1]), rx = axis(gp.axes[2]), ry = axis(gp.axes[3]);
    const C = this.controls, P = C.pad;

    this.scan -= dt;
    if (this.scan <= 0) { this.scan = 0.2; this.items = this.focusables(); }
    const ui = this.items.length > 0;
    if (ui !== this.ui) { this.ui = ui; this.release(); this.nav.dir = null; if (!ui) this.setFocus(null); }

    if (edge(9)) this.key('Escape', true); // (the game decides whether a pause menu may open now)
    // the characters room of the computer version (a page inside the page: the pad's menus do not reach into it): B leaves it
    if (edge(1) && window.__hfRoom?.shown) { window.__hfRoom.close(); this.prev = B.map((v) => v > 0.5); return; }
    if (ui) this.menu(dt, { lx, ly, on, edge });
    else if (C.enabled) this.play(dt, { lx, ly, rx, ry, on, edge, B });
    else this.release();
    if (ui || !C.enabled) { P.x = P.y = P.gas = P.brake = 0; P.handbrake = P.run = false; }
    this.prev = B.map((v) => v > 0.5);
  }

  found(gp) {
    this.connected = true; this.kind = padKind(gp.id); this.name = gp.id || '';
    this.controls.pad.on = true;
    if (!this.settings.deviceChosen) this.setDevice(this.kind, false); else this.showDevice();
    if (this.isStarted()) this.hud?.toast?.('שלט מחובר');
  }

  lost() {
    this.connected = false;
    this.release();
    const P = this.controls.pad; P.on = false; P.x = P.y = P.gas = P.brake = 0; P.handbrake = P.run = false;
    this.prev = []; this.ui = false; this.setFocus(null);
    if (!this.settings.deviceChosen) this.setDevice('keys', false); else this.showDevice();
    if (this.isStarted()) { this.hud?.toast?.('השלט התנתק'); if (!this.isPaused()) this.pause(); }
  }

  // a key of the keyboard, pressed or let go for the pad (the keys still held are let go when the pad leaves the game)
  key(code, down) {
    if (down) this.keysDown.add(code); else if (!this.keysDown.delete(code)) return;
    this.controls.key({ code, key: /^Key[A-Z]$/.test(code) ? code[3].toLowerCase() : code, repeat: false, preventDefault() {} }, down);
    if (code === 'Escape') this.keysDown.delete(code);
  }

  release() { for (const code of [...this.keysDown]) this.key(code, false); this.heldA = 0; }

  // ---------- in the game ----------
  play(dt, { lx, ly, rx, ry, on, edge, B }) {
    const C = this.controls, P = C.pad, E = C.els, car = C.mode === 'car';
    if (car !== this.wasCar) { this.wasCar = car; this.release(); }
    P.x = lx; P.y = -ly;
    // the right stick turns the view: a small push turns slowly, a full one fast
    C.lookDX += rx * Math.abs(rx) * LOOK_X * dt;
    C.lookDY += ry * Math.abs(ry) * LOOK_Y * dt;

    const hold = (i, code) => { if (edge(i)) this.key(code, true); else if (!on(i) && this.keysDown.has(code)) this.key(code, false); };
    const tap = (i, code) => { if (edge(i)) { this.key(code, true); this.key(code, false); } };
    const click = (i, el) => { if (edge(i) && shown(el) && !el.disabled) el.click(); };

    tap(0, 'KeyE');
    this.heldA = on(0) ? this.heldA + dt : 0;
    P.run = this.heldA > 0.25;
    if (edge(10)) C.setRun(!C.run);
    click(8, shown(document.getElementById('callAnswer')) ? document.getElementById('callAnswer') : document.getElementById('phoneBtn'));
    click(12, E.squad);
    click(15, document.getElementById('radio'));

    if (car) {
      P.gas = B[7] || 0; P.brake = B[6] || 0;
      P.handbrake = on(2) || on(5);
      tap(3, 'KeyF');
      return;
    }
    P.gas = P.brake = 0; P.handbrake = false;
    const fists = E.punch && !E.punch.closest('[hidden]'), gun = E.fire && !E.fire.closest('[hidden]');
    tap(1, 'KeyL');
    if (gun && !fists) tap(2, 'KeyR'); else tap(2, 'KeyJ');
    tap(3, 'KeyU');
    tap(4, 'KeyI');
    tap(5, 'KeyO');
    hold(6, 'KeyK');
    hold(7, 'KeyJ');
  }

  // ---------- in a menu ----------
  // what the pad can press now: the buttons of the menus that are up and on top
  focusables() {
    const roots = [...document.querySelectorAll(UI_ROOTS)];
    for (const el of document.body.children) if (el.id !== 'game' && !/^(SCRIPT|STYLE|LINK)$/.test(el.tagName)) roots.push(el);
    for (const el of document.querySelectorAll('#game > :not(#hud):not(canvas):not(.overlay)')) roots.push(el);
    const out = [];
    for (const root of roots) {
      if (!shown(root)) continue;
      const items = [...root.querySelectorAll(FOCUSABLE)].filter((el) => shown(el) && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).pointerEvents !== 'none');
      if (!items.length) continue;
      // the menu must be the thing on top where one of its buttons is (another sheet may lie over it)
      const top = items.some((el) => {
        const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
        const hit = document.elementFromPoint(x, y);
        return !!hit && (el.contains(hit) || hit.contains(el) && root.contains(hit));
      });
      if (top) out.push(...items);
    }
    return out;
  }

  setFocus(el) {
    if (this.focus === el) return;
    this.focus?.classList.remove('pad-focus');
    this.focus = el;
    if (!el) return;
    el.classList.add('pad-focus');
    try { el.focus?.({ preventScroll: true }); el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); } catch { /* an element that takes no focus */ }
  }

  menu(dt, { lx, ly, on, edge }) {
    const items = this.items;
    // the highlight starts on the menu's main button; until the player moves it, it goes there as soon as there
    // is one (the start button is not pressable while the town loads)
    const main = items.find((el) => el.matches('.primary'));
    if (!this.focus || !items.includes(this.focus)) { this.moved = false; this.setFocus(main || items[0]); }
    else if (!this.moved && main && this.focus !== main && !this.focus.matches('.primary')) this.setFocus(main);
    // a direction: the d-pad, or the stick pushed well over
    let dir = null;
    if (on(12) || ly < -0.6) dir = 'up'; else if (on(13) || ly > 0.6) dir = 'down';
    else if (on(14) || lx < -0.6) dir = 'left'; else if (on(15) || lx > 0.6) dir = 'right';
    if (dir !== this.nav.dir) { this.nav.dir = dir; this.nav.t = FIRST_REPEAT; if (dir) this.step(dir); }
    else if (dir) { this.nav.t -= dt; if (this.nav.t <= 0) { this.nav.t = REPEAT; this.step(dir); } }

    if (edge(0) && this.focus) this.press(this.focus);
    if (edge(1)) this.back();
  }

  step(dir) {
    const from = this.focus; if (!from) return;
    const a = from.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    const [ux, uy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
    let best = null, score = Infinity;
    for (const el of this.items) {
      if (el === from) continue;
      const r = el.getBoundingClientRect(), dx = r.left + r.width / 2 - ax, dy = r.top + r.height / 2 - ay;
      const along = dx * ux + dy * uy, across = Math.abs(dx * uy) + Math.abs(dy * ux);
      if (along < 4) continue;
      const s = along + across * 2.5;
      if (s < score) { score = s; best = el; }
    }
    if (best) { this.moved = true; this.setFocus(best); }
  }

  press(el) {
    if (!shown(el) || el.disabled) return;
    // the keypad and the hack listen for the press itself; every other button for its click
    if (el.closest('#keypad, #hack')) el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 1, pointerType: 'mouse' }));
    else el.click();
    this.scan = 0; // the menu may have changed under the press
  }

  // B: the way back, where the menu on top has one
  back() {
    const ids = ['settingsClose', 'savesClose', 'resumeBtn', 'phoneClose', 'garageClose', 'resetNo'];
    for (const id of ids) { const el = document.getElementById(id); if (el && this.items.includes(el)) { this.press(el); return; } }
    const x = document.querySelector('#keypad:not([hidden]) button[data-d="x"]');
    if (x && this.items.includes(x)) this.press(x);
  }
}

// the start screen's how-to, in the pad's own names
export function padHowto(g) {
  const k = (name) => `<kbd>${g[name]}</kbd>`;
  return [
    ['תנועה', 'המקל השמאלי'],
    ['מצלמה', 'המקל הימני'],
    ['ריצה', `להחזיק ${k('A')}, או לחיצה על המקל השמאלי (${k('L3')})`],
    ['פעולה', `${k('A')} כשמופיע כפתור הפעולה`],
    ['נהיגה', `${k('RT')} גז, ${k('LT')} ברקס ורוורס, המקל השמאלי להיגוי, ${k('X')} או ${k('RB')} בלם יד, ${k('Y')} ליציאה מהרכב`],
    ['קרב', `${k('X')} או ${k('RT')} אגרוף, ${k('LT')} הגנה (להחזיק), ${k('B')} התחמקות; בקרבות של פרק 9 גם ${k('Y')} מכה חזקה ו־${k('LB')} דחיפה, ובקרב האחרון ${k('RB')} מכה מיוחדת`],
    ['פיינטבול', `${k('RT')} ירי, ${k('X')} טעינה, ${k('LT')} סימון`],
    ['השהיה', `${k('start')}`],
    ['תפריטים', `המקל השמאלי או החצים לבחירה, ${k('A')} אישור, ${k('B')} חזרה`],
    ['טלפון', `${k('select')} עונה לשיחה או פותח את הטלפון`],
  ];
}
