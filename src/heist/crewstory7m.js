/* Stage 7: the city map (src/heist/crewstory7m.js), mixed into HCrewStory7.
   M, or a tap on the round minimap, opens the map of Los Angeles over any drive on the big map and in the base. Drag moves it, the
   wheel / a pinch / + and - zoom, a click or a tap marks a point on the nearest street. In the open city the mark is the destination
   itself (the yellow line and the distance chip follow it, and a tap on a place's badge picks that place); in a story drive the mission
   keeps its own yellow line and the mark gets a second, pink one on the minimap. The mark goes when the car reaches it.
   The game stands still while the map is open (H.paused, without the pause card; the 3D scene is not redrawn under it); M / Esc / P or
   the button close it. M is the sound key everywhere else, so it is taken only while a map can open (the sound button stays on the
   pause card).
   A step that owns the destination gives the map an api: this.mapApi = { places() -> [{ id, n, x, z }], cur() -> id | 'pin',
   back() -> a place's id, can() -> bool, set(id, pin) -> bool }. Without one the mark is the story drive's pink mark (this.pin7).
   A story drive can offer its goal on the map as well: this.mapPick = { x, z, n (the name, as text), can() -> bool, hint() -> text,
   ask() -> { title, text, opts: [{ id, label, sub, fn }] } }. A click or a tap on the goal (or G, or the goal's button at the side)
   opens a card with those options inside the map; an option closes the map and runs its fn on the story's own clock, a press
   beside the card, Esc or M only puts the card away. Nothing changes while the card is only looked at. */
(function () {
  'use strict';
  const S7 = window.HCrewStory7; if (!S7) return;
  const clamp = S7.clamp, hyp = Math.hypot, PI = Math.PI, TAU = PI * 2;
  const stop = e => { e.stopPropagation(); e.preventDefault(); };
  const RTL = () => document.dir === 'rtl';
  C7_TEXT({
    c7_m_t: ['מפת העיר', 'CITY MAP'],
    c7_m_h: ['לחיצה מסמנת יעד · גרירה מזיזה · גלגלת מגדילה · M סוגר', 'Click marks a destination · drag moves · wheel zooms · M closes'],
    c7_m_hT: ['הקשה מסמנת יעד · גרירה מזיזה · שתי אצבעות מגדילות', 'Tap marks a destination · drag moves · two fingers zoom'],
    c7_m_close: ['סגירה', 'Close'], c7_m_me: ['אליי', 'Me'], c7_m_del: ['למחוק', 'Remove'], c7_m_btn: ['מפה', 'Map'], c7_m_badge: ['מפה', 'MAP'],
    c7_m_pin: ['סימון במפה', 'Map mark'], c7_m_you: ['אתם כאן', 'You are here'], c7_m_goal: ['יעד המשימה', 'Mission goal'],
    c7_m_to: ['היעד: {n} · {d}', 'Destination: {n} · {d}'], c7_m_mk: ['סימנתם יעד · {d}', 'Marked · {d}'], c7_m_none: ['הקישו על המפה כדי לסמן יעד', 'Tap the map to mark a destination'], c7_m_noneK: ['לחצו על המפה כדי לסמן יעד', 'Click the map to mark a destination'],
    c7_m_far: ['אין שם כביש', 'No road there'], c7_m_off: ['הסימון נמחק', 'Mark removed'], c7_m_here: ['הגעתם לנקודה שסימנתם', 'You reached your mark'],
    c7_m_busy: ['אי אפשר להחליף יעד באמצע מרדף', 'The destination cannot change in the middle of a chase'], c7_m_gate: ['היעד מחכה ביציאה מהשער', 'The destination waits past the gate'],
    c7_m_km: ['{n} ק״מ', '{n} km'], c7_m_m: ['{n} מ׳', '{n} m'], c7_m_back: ['חזרה למפה', 'Back to the map'], c7_m_goalB: ['היעד', 'Goal'],
    c7_m_hills: ['הוליווד הילס', 'HOLLYWOOD HILLS'], c7_m_sm: ['סנטה מוניקה', 'SANTA MONICA'], c7_m_ven: ['וניס', 'VENICE'], c7_m_south: ['דרום לוס אנג׳לס', 'SOUTH L.A.'],
  });
  const CSS = `
  #c7-map { position:absolute; inset:0; z-index:9; display:none; background:#0b1317; color:#fff; font-family:var(--body, system-ui); user-select:none; -webkit-user-select:none; touch-action:none; overflow:hidden; --m:clamp(1, var(--px, 1), 2.1); }
  #c7-map.on { display:block; } #c7-map.out { display:block; opacity:0; }
  #c7-map canvas { position:absolute; inset:0; width:100%; height:100%; display:block; touch-action:none; cursor:crosshair; }
  #c7-map .top { position:absolute; left:0; right:0; top:0; padding:calc(12px * var(--m)) calc(20px * var(--m)) calc(26px * var(--m)); background:linear-gradient(180deg, rgba(6,10,14,.92), rgba(6,10,14,0)); pointer-events:none; display:flex; align-items:baseline; gap:calc(14px * var(--m)); }
  #c7-map .top b { font:400 calc(30px * var(--m))/1 'Secular One','Bebas Neue',sans-serif; letter-spacing:2px; color:#ffc94a; white-space:nowrap; }
  #c7-map .top span { font:600 calc(14px * var(--m))/1.25 var(--body, system-ui); opacity:.85; }
  #c7-map .info { position:absolute; left:50%; bottom:calc(16px * var(--m)); transform:translateX(-50%); max-width:72%; padding:calc(8px * var(--m)) calc(16px * var(--m)); border-radius:calc(12px * var(--m)); background:rgba(8,12,16,.88); border:1px solid rgba(255,201,74,.55); font:700 calc(16px * var(--m))/1.25 var(--body, system-ui); text-align:center; pointer-events:none; white-space:nowrap; }
  #c7-map .info:empty { display:none; } #c7-map .info.bad { border-color:rgba(255,107,92,.75); color:#ffb4aa; }
  #c7-map .side { position:absolute; inset-inline-end:calc(14px * var(--m)); top:50%; transform:translateY(-50%); display:flex; flex-direction:column; gap:calc(8px * var(--m)); }
  #c7-map .side button { pointer-events:auto; width:calc(52px * var(--m)); height:calc(52px * var(--m)); border-radius:calc(13px * var(--m)); border:1px solid rgba(255,255,255,.42); background:rgba(8,12,16,.88); color:#fff; font:800 calc(22px * var(--m))/1 var(--body, system-ui); padding:0; margin:0; cursor:pointer; touch-action:none; -webkit-tap-highlight-color:transparent; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:calc(2px * var(--m)); }
  #c7-map .side button small { font:700 calc(9.5px * var(--m))/1 var(--body, system-ui); opacity:.9; white-space:nowrap; }
  #c7-map .side button.x { background:#ffc94a; color:#1a1208; border-color:#ffc94a; } #c7-map .side button[hidden] { display:none; }
  #c7-map .side.many { gap:calc(6px * var(--m)); } #c7-map .side.many button { width:calc(46px * var(--m)); height:calc(46px * var(--m)); }
  #c7-map .ask { position:absolute; inset:0; z-index:2; display:none; align-items:center; justify-content:center; background:rgba(4,8,12,.66); touch-action:none; }
  #c7-map .ask.on { display:flex; }
  #c7-map .ask .bx { box-sizing:border-box; width:calc(600px * var(--m)); max-width:94%; padding:calc(18px * var(--m)) calc(20px * var(--m)) calc(12px * var(--m)); border-radius:calc(16px * var(--m)); background:#0e171d; border:1px solid rgba(255,201,74,.65); box-shadow:0 18px 60px rgba(0,0,0,.6); text-align:center; }
  #c7-map .ask h3 { margin:0; font:400 calc(34px * var(--m))/1.05 'Secular One','Bebas Neue',sans-serif; letter-spacing:1px; color:#ffc94a; }
  #c7-map .ask p { margin:calc(6px * var(--m)) 0 calc(14px * var(--m)); font:600 calc(15px * var(--m))/1.3 var(--body, system-ui); opacity:.9; }
  #c7-map .ask .ops { display:flex; gap:calc(12px * var(--m)); }
  #c7-map .ask .ops button { flex:1 1 0; min-width:0; min-height:calc(78px * var(--m)); padding:calc(8px * var(--m)) calc(10px * var(--m)); border-radius:calc(13px * var(--m)); border:2px solid rgba(255,255,255,.4); background:rgba(255,255,255,.08); color:#fff; cursor:pointer; touch-action:none; -webkit-tap-highlight-color:transparent; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:calc(5px * var(--m)); font-family:var(--body, system-ui); }
  #c7-map .ask .ops button b { font:800 calc(21px * var(--m))/1.1 var(--body, system-ui); } #c7-map .ask .ops button small { font:600 calc(12.5px * var(--m))/1.25 var(--body, system-ui); opacity:.85; }
  #c7-map .ask .ops button kbd { display:inline-block; margin-inline-end:calc(7px * var(--m)); padding:0 calc(6px * var(--m)); border-radius:calc(5px * var(--m)); border:1px solid currentColor; font:700 calc(13px * var(--m))/1.5 var(--body, system-ui); opacity:.8; vertical-align:calc(2px * var(--m)); }
  #c7-map .ask .ops button.hot { border-color:#ffc94a; background:rgba(255,201,74,.2); box-shadow:0 0 0 calc(3px * var(--m)) rgba(255,201,74,.28); }
  #c7-map .ask .bk { margin-top:calc(8px * var(--m)); min-height:calc(44px * var(--m)); padding:0 calc(18px * var(--m)); border:0; background:none; color:#cfe3ee; font:700 calc(14px * var(--m))/1 var(--body, system-ui); text-decoration:underline; cursor:pointer; touch-action:none; -webkit-tap-highlight-color:transparent; }
  #c7-map.touch .ask .ops button kbd { display:none; }
  #rd-ui .rd-map.c7m { pointer-events:auto; cursor:pointer; touch-action:none; }
  #rd-ui .rd-map .c7m-b { position:absolute; left:50%; bottom:8px; transform:translateX(-50%); padding:3px 8px; border-radius:9px; background:rgba(8,12,16,.8); border:1px solid rgba(255,255,255,.5); font:800 11px/1 var(--body, sans-serif); letter-spacing:.5px; white-space:nowrap; pointer-events:none; color:#fff; direction:ltr; }
  #rd-ui .rd-map .c7m-b i { font-style:normal; color:#ffc94a; margin-inline-end:5px; } #rd-ui.touch .rd-map .c7m-b i { display:none; }
  `;
  const SMIN = 720 / 7500, SMAX = 1.1, PINK = '#ff7ad1', GOLD = '#ffd23a';
  // the places a map names by itself (the world's own invented names), and the four districts the story talks about
  const MARKS = [['la_obs', 'observatory'], ['la_wheel', 'sunwheel'], ['la_port', 'port'], ['la_air', 'airport'], ['la_stadium', 'stadium']];
  const AREAS = [['la_downtown', 140, -430], ['c8_m_bh', -1500, -1350], ['c7_m_hills', -1900, -2650], ['c7_m_sm', -2380, -620], ['c7_m_ven', -2380, 1250], ['c7_m_south', 1560, 2230]];

  Object.assign(S7, {
    /* ---- can a map open right now? */
    mapWorld() { const R = window.HRide; if (R && R.active) { const W = R.debug().world; return W && (W.la || W.il) && W.minimap && W.roads ? W : null; } return this.step === 'world' || this.mapFoot ? this.world() : null; },
    mapCan() {
      const H = this.H; if (!this.active || !H || H.paused || this.failing || this.contOn || this.chO) return false;
      if (H.state !== 'interior' || (window.HHud && HHud.cutActive && HHud.cutActive()) || (window.HHack && HHack.active)) return false;
      if (this.$ && this.$.root.classList.contains('cine')) return false;
      const fd = window.HHud && HHud.$ && HHud.$.fade; if (fd && +fd.style.opacity > 0.5) return false;
      const W = this.mapWorld(); if (!W) return false; const api = this.mapApi; if (api && api.can && !api.can()) return false;
      const R = window.HRide; if (R && R.active) { const RS = R.debug(); if (RS.mode !== 'cruise' || RS.finished || RS.dead || (RS.frozen && !api)) return false; } else if (!api) return false;
      return true;
    },
    mapMe() { const c = this.car(); if (c) return { x: c.x, z: c.z, h: c.h }; if (this.mapFoot) { const f = this.mapFoot(); if (f) return f; } const b = this.BASE; return { x: b.x, z: b.z, h: null }; },
    mapDist(d) { return d >= 950 ? t('c7_m_km', { n: (d / 1000).toFixed(1) }) : t('c7_m_m', { n: Math.max(10, Math.round(d / 10) * 10) }); },
    // the streets' own way from a to b: [[x, z], ...] with both ends on it
    mapRoute(W, a, b) {
      let r = []; try { if (hyp(b.x - a.x, b.z - a.z) > 120) r = W.roads.route(a.x, a.z, b.x, b.z).map(v => [v[0], v[2]]); } catch (e) { r = []; }
      if (r.length > 1 && ((r[0][0] - a.x) * (r[1][0] - r[0][0]) + (r[0][1] - a.z) * (r[1][1] - r[0][1]) < 0 || hyp(r[0][0] - a.x, r[0][1] - a.z) < 4)) r.shift();
      let n = r.length; if (n > 1 && (r[n - 1][0] - r[n - 2][0]) * (b.x - r[n - 1][0]) + (r[n - 1][1] - r[n - 2][1]) * (b.z - r[n - 1][1]) < 0) { r.pop(); n--; }
      return [[a.x, a.z]].concat(r, [[b.x, b.z]]);
    },
    mapLen(L) { let d = 0; for (let i = 1; i < L.length; i++) d += hyp(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); return d; },
    // the nearest point of a street or a boulevard
    mapSnap(W, x, z) {
      if (W.il) { const n = HIL.nearest(x, z, { drive: true }); return n ? { x: n.x, z: n.z, d: n.d } : { x, z, d: 1e9 }; }
      let bd = 1e18, bx = x, bz = z; const N = W.roads.nodes;
      for (const e of W.roads.edges) { if (e.kind !== 'street' && e.kind !== 'boulevard') continue; const a = N[e.a], b = N[e.b], dx = b.x - a.x, dz = b.z - a.z, u = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1), px = a.x + dx * u, pz = a.z + dz * u, d = (px - x) * (px - x) + (pz - z) * (pz - z); if (d < bd) { bd = d; bx = px; bz = pz; } }
      return { x: bx, z: bz, d: Math.sqrt(bd) };
    },

    /* ---- the screen */
    mapBuild() {
      let M = this.map; const H = this.H; if (M && M.el && M.el.isConnected) return M; if (!H || !H.stage) return null;
      if (!document.getElementById('c7m-css')) { const s = document.createElement('style'); s.id = 'c7m-css'; s.textContent = CSS; document.head.appendChild(s); }
      const el = document.createElement('div'); el.id = 'c7-map';
      const cv = document.createElement('canvas'), top = document.createElement('div'), info = document.createElement('div'), side = document.createElement('div'); top.className = 'top'; info.className = 'info'; side.className = 'side';
      const tt = document.createElement('b'), th = document.createElement('span'); top.appendChild(tt); top.appendChild(th);
      M = this.map = { el, cv, g: cv.getContext('2d'), tt, th, info, on: false, x: 0, z: 0, s: 0.3, k: 1, u: 1, btn: {}, cur: { id: null, pin: null }, line: null, places: [], kb: false, f: 0 };
      const mk = (id, glyph, label, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.m = id; if (cls) b.className = cls; b.appendChild(document.createTextNode(glyph)); const sm = document.createElement('small'); b.appendChild(sm); b._lab = label;
        b.tabIndex = -1; b.addEventListener('pointerdown', e => { stop(e); b._dn = M.on && performance.now() - (M.t0 || 0) > 250; }); b.addEventListener('pointerup', e => { stop(e); const go = b._dn; b._dn = false; if (go && M.on) fn(); });
        b.addEventListener('pointercancel', () => { b._dn = false; }); b.addEventListener('click', stop); side.appendChild(b); M.btn[id] = b; };
      mk('close', '✕', 'c7_m_close', 'x', () => this.mapClose()); mk('in', '+', null, '', () => this.mapZoom(640, 360, 1.5)); mk('out', '−', null, '', () => this.mapZoom(640, 360, 1 / 1.5));
      mk('me', '◎', 'c7_m_me', '', () => { const me = this.mapMe(); M.x = me.x; M.z = me.z; M.dirty = true; }); mk('del', '⌫', 'c7_m_del', '', () => this.mapPin(null)); mk('goal', '◆', 'c7_m_goalB', '', () => this.mapAsk());
      const ask = document.createElement('div'); ask.className = 'ask'; M.askEl = ask; ask.addEventListener('pointerdown', e => { stop(e); ask._dn = e.target === ask && performance.now() - (M.askT || 0) > 250; }); ask.addEventListener('pointerup', e => { stop(e); const go = ask._dn && e.target === ask; ask._dn = false; if (go) this.mapAskOff(); }); ask.addEventListener('pointercancel', () => { ask._dn = false; }); ask.addEventListener('click', stop); ask.addEventListener('wheel', stop, { passive: false }); ask.addEventListener('contextmenu', stop);
      el.appendChild(cv); el.appendChild(top); el.appendChild(info); el.appendChild(side); el.appendChild(ask); H.stage.appendChild(el);
      // the pointer: one finger or the mouse drags, a short press marks, two fingers pinch
      const pts = new Map(); let down = null, drag = false, pinch = 0;
      const P = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / (r.width || 1) * 1280, (e.clientY - r.top) / (r.height || 1) * 720]; };
      cv.addEventListener('pointerdown', e => { stop(e); if (!M.on) return; try { cv.setPointerCapture(e.pointerId); } catch (er) {} const p = P(e); pts.set(e.pointerId, p); if (pts.size === 1) { down = { px: p[0], py: p[1], mx: M.x, mz: M.z }; drag = e.button === 2; } else { drag = true; const a = [...pts.values()]; pinch = hyp(a[0][0] - a[1][0], a[0][1] - a[1][1]); } });
      cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; stop(e); const p = P(e); pts.set(e.pointerId, p);
        if (pts.size === 1 && down) { const dx = p[0] - down.px, dy = p[1] - down.py; if (!drag && hyp(dx, dy) > 9 * M.u) drag = true; if (drag) { M.x = down.mx - dx / M.s; M.z = down.mz - dy / M.s; this.mapClamp(); M.dirty = true; } }
        else if (pts.size >= 2) { const a = [...pts.values()], d = hyp(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (pinch > 0 && d > 0) this.mapZoom((a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2, d / pinch); pinch = d; } });
      const up = e => { if (!pts.has(e.pointerId)) return; stop(e); const p = P(e); pts.delete(e.pointerId); try { cv.releasePointerCapture(e.pointerId); } catch (er) {}
        if (!pts.size) { if (!drag && e.type === 'pointerup' && M.on && !M.ask) this.mapTap(p[0], p[1]); down = null; drag = false; pinch = 0; }
        else if (pts.size === 1) { const q = [...pts.values()][0]; down = { px: q[0], py: q[1], mx: M.x, mz: M.z }; drag = true; pinch = 0; } };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      cv.addEventListener('wheel', e => { stop(e); if (!M.on) return; const p = P(e); this.mapZoom(p[0], p[1], Math.exp(-clamp(e.deltaY, -240, 240) * 0.0022)); }, { passive: false });
      cv.addEventListener('contextmenu', stop); el.addEventListener('pointerdown', e => e.stopPropagation());
      M.loop = () => { if (!M.on) return; M.raf = requestAnimationFrame(M.loop); const Hh = this.H; if (!this.active || !Hh || !Hh.paused) { this.mapClose(true); return; } M.f++; if (M.dirty || M.f % 3 === 0) { M.dirty = false; try { this.mapDraw(); } catch (e) { console.error(e); } } };
      return M;
    },
    mapClamp() { const M = this.map, B = M.W.bounds; M.s = clamp(M.s, M.W.mapS ? M.W.mapS[0] : SMIN, M.W.mapS ? M.W.mapS[1] : SMAX); M.x = clamp(M.x, B.minX, B.maxX); M.z = clamp(M.z, B.minZ, B.maxZ); },
    mapZoom(px, py, f) { const M = this.map; if (!M || !M.on) return; const wx = M.x + (px - 640) / M.s, wz = M.z + (py - 360) / M.s; M.s = clamp(M.s * f, M.W.mapS ? M.W.mapS[0] : SMIN, M.W.mapS ? M.W.mapS[1] : SMAX); M.x = wx - (px - 640) / M.s; M.z = wz - (py - 360) / M.s; this.mapClamp(); M.dirty = true; },
    mapSay(text, bad) { const M = this.map; if (!M) return; M.info.textContent = text || ''; M.info.classList.toggle('bad', !!bad); },

    mapOpen() {
      if (!this.mapCan()) return false; const H = this.H, W = this.mapWorld(), M = this.mapBuild(); if (!M) return false; const api = this.mapApi, me = this.mapMe();
      if (M.W !== W) { M.W = W; const sb = [], ss = [], N = W.roads.nodes; for (const e of W.roads.edges) { const a = N[e.a], b = N[e.b]; if (e.kind === 'boulevard') sb.push(a.x, a.z, b.x, b.z); else if (e.kind === 'street') ss.push(a.x, a.z, b.x, b.z); } M.segB = new Float32Array(sb); M.segS = new Float32Array(ss); }
      M.places = api ? api.places() : []; M.back = api ? api.back() : null; M.cur = api ? { id: api.cur(), pin: this.pin7 ? { x: this.pin7.x, z: this.pin7.z } : null } : { id: this.pin7 ? 'pin' : null, pin: this.pin7 ? { x: this.pin7.x, z: this.pin7.z } : null };
      if (M.cur.id === 'pin' && !M.cur.pin) M.cur.id = M.back; M.at = { id: M.cur.id, pin: M.cur.pin };
      M.x = me.x; M.z = me.z; M.s = 0.3; M.kb = false; M.f = 0; M.on = true; M.lock = !!document.pointerLockElement;
      // the mission's own goal and line, as the ride has them
      M.goal = null; M.path = null; M.pick = null; this.mapAskOff(true); const R = window.HRide; if (!api && R && R.active) { const RS = R.debug(); if (!RS.noGoal && RS.goalMk) M.goal = { x: RS.goalMk.x, z: RS.goalMk.z, n: RS.goalLabel || t('c7_m_goal') }; const Pp = RS.cline; if (!RS.noGoal && Pp && Pp.n > 1) { const L = [[me.x, me.z]]; for (let i = 0; i < Pp.n; i++) if (Pp.s[i] > (RS.pathS || 0) + 4) L.push([Pp.x[i], Pp.z[i]]); M.path = L; } }
      { const pk = !api && this.mapPick; if (pk && (!pk.can || pk.can())) { M.pick = pk; if (!M.goal) M.goal = { x: pk.x, z: pk.z, n: pk.n }; } M.btn.goal.hidden = !M.pick; M.el.classList.toggle('touch', !!Input.touchMode); }
      // frame the way when there is one
      const far = M.cur.id ? this.mapSpot(M.cur) : M.goal; if (far) { const dx = Math.abs(far.x - me.x), dz = Math.abs(far.z - me.z); M.s = clamp(Math.min(900 / (dx + 300), 480 / (dz + 300)), W.mapS ? W.mapS[0] : 0.16, 0.42); M.x = (far.x + me.x) / 2; M.z = (far.z + me.z) / 2; }
      this.mapClamp();
      M.tt.textContent = t(W.il && I18N.he.c8_m_t ? 'c8_m_t' : 'c7_m_t'); M.th.textContent = t(Input.touchMode ? 'c7_m_hT' : 'c7_m_h'); for (const id in M.btn) { const b = M.btn[id]; b.lastChild.textContent = b._lab ? t(b._lab) : ''; }
      M.paused = true; H.paused = true; try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} try { if (window.HAudio) HAudio.duck(true); } catch (e) {}
      M.render0 = H.render; H.render = function () {};
      M.t0 = performance.now(); clearTimeout(M.outT); M.el.classList.remove('out'); M.el.classList.add('on'); this.mapSize(); this.mapSel(); M.dirty = true; M.raf = requestAnimationFrame(M.loop); this.sfx('ui'); return true;
    },
    mapClose(quiet) {
      const M = this.map; if (!M || !M.on) return; M.on = false; this.mapAskOff(true); try { cancelAnimationFrame(M.raf); } catch (e) {} M.el.classList.remove('on'); clearTimeout(M.outT); if (!quiet) { M.el.classList.add('out'); M.outT = setTimeout(() => M.el.classList.remove('out'), 340); }
      const H = this.H; if (M.render0) { if (H) H.render = M.render0; M.render0 = null; }
      if (H && H.paused && M.paused) { H.paused = false; try { if (window.HAudio) HAudio.duck(false); } catch (e) {} } M.paused = false;
      if (quiet || !this.active) return; this.sfx('ui');
      const api = this.mapApi, c = M.cur, a = M.at, moved = c.id !== a.id || (c.id === 'pin' && (!a.pin || hyp(c.pin.x - a.pin.x, c.pin.z - a.pin.z) > 1));
      if (api && moved && c.id) { let ok = false; try { ok = api.set(c.id, c.pin); } catch (e) { console.error(e); } if (!ok) this.toast('c7_m_busy', '#ff6b5c'); }
      if (M.lock && !Input.touchMode && H && H.renderer && window.HRide && HRide.active) { try { const p = H.renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
    },
    mapSize() { const M = this.map, H = this.H; if (!M) return; const r = M.cv.getBoundingClientRect(), k = clamp((r.width || 1280) / 1280 * (window.devicePixelRatio || 1), 1, H && H.q === 'low' ? 1.5 : 2), w = Math.round(1280 * k), h = Math.round(720 * k); if (M.cv.width !== w || M.cv.height !== h) { M.cv.width = w; M.cv.height = h; } M.k = w / 1280;
      let u = 1; try { u = parseFloat(getComputedStyle(H.stage).getPropertyValue('--px')) || 1; } catch (e) {} M.u = clamp(u, 1, 2.1); try { M.font = getComputedStyle(M.el).fontFamily || 'sans-serif'; } catch (e) { M.font = 'sans-serif'; } },
    mapSpot(c) { const M = this.map; if (!c || !c.id) return null; if (c.id === 'pin') return c.pin ? { x: c.pin.x, z: c.pin.z, n: t('c7_m_pin') } : null; for (const q of M.places) if (q.id === c.id) return { x: q.x, z: q.z, n: t(q.n) }; return null; },
    // the line to what is chosen, and the words under the map
    mapSel() {
      const M = this.map, q = this.mapSpot(M.cur), me = this.mapMe(); M.btn.del.hidden = !(M.cur.id === 'pin'); M.btn.del.parentNode.classList.toggle('many', !M.btn.del.hidden && !M.btn.goal.hidden); M.line = null;
      if (!q) { this.mapSay(M.pick && M.pick.hint ? M.pick.hint() : M.goal ? '' : t(Input.touchMode ? 'c7_m_none' : 'c7_m_noneK')); M.dirty = true; return; }
      M.line = this.mapRoute(M.W, me, q); const d = this.mapLen(M.line); this.mapSay(M.cur.id === 'pin' ? t('c7_m_mk', { d: this.mapDist(d) }) : t('c7_m_to', { n: q.n, d: this.mapDist(d) })); M.dirty = true;
    },
    // a mark (a point on a street) or none
    mapPin(p) {
      const M = this.map, api = this.mapApi; if (!M) return;
      if (p) { M.cur = { id: 'pin', pin: { x: p.x, z: p.z } }; this.sfx('uiPop'); } else { if (M.cur.id !== 'pin') return; M.cur = { id: api ? M.back : null, pin: null }; this.sfx('click'); }
      if (!api) { this.pin7 = p ? { x: p.x, z: p.z } : null; this.pinLine = null; this.pinT = 0; }   // a story drive takes it at once; the open city takes it when the map closes
      this.mapSel(); if (!p && !this.mapSpot(M.cur)) this.mapSay(t('c7_m_off'));
    },
    /* ---- the goal's card (a story drive that offers its goal: this.mapPick) */
    mapAsk() {
      const M = this.map, pk = M && M.on ? M.pick : null; if (!pk || M.ask) return; let q = null; try { q = pk.ask(); } catch (e) { console.error(e); } if (!q || !q.opts || !q.opts.length) return;
      const el = M.askEl, bx = document.createElement('div'), h = document.createElement('h3'), p = document.createElement('p'), ops = document.createElement('div'), bk = document.createElement('button'); bx.className = 'bx'; ops.className = 'ops'; bk.className = 'bk'; bk.type = 'button'; bk.tabIndex = -1;
      el.textContent = ''; el.dir = RTL() ? 'rtl' : 'ltr'; h.textContent = q.title || ''; p.textContent = q.text || ''; bk.textContent = t('c7_m_back'); const A = M.ask = { q, i: -1, bt: [] };
      const press = (b, fn) => { b.addEventListener('pointerdown', e => { stop(e); b._dn = performance.now() - (M.askT || 0) > 250; }); b.addEventListener('pointerup', e => { stop(e); const go = b._dn; b._dn = false; if (go && M.ask === A) fn(); }); b.addEventListener('pointercancel', () => { b._dn = false; }); b.addEventListener('click', stop); };
      q.opts.forEach((o, i) => { const b = document.createElement('button'), nm = document.createElement('b'), sm = document.createElement('small'), kb = document.createElement('kbd'); b.type = 'button'; b.tabIndex = -1; b.dataset.o = o.id; kb.textContent = String(i + 1); nm.appendChild(kb); nm.appendChild(document.createTextNode(o.label)); sm.textContent = o.sub || ''; b.appendChild(nm); if (o.sub) b.appendChild(sm); press(b, () => this.mapAskGo(i)); ops.appendChild(b); A.bt.push(b); });
      press(bk, () => this.mapAskOff()); bx.addEventListener('pointerdown', e => e.stopPropagation()); bx.addEventListener('pointerup', e => e.stopPropagation());
      bx.appendChild(h); if (q.text) bx.appendChild(p); bx.appendChild(ops); bx.appendChild(bk); el.appendChild(bx); M.askT = performance.now(); el.classList.add('on'); this.sfx('uiPop');
    },
    mapAskOff(quiet) { const M = this.map; if (!M || !M.ask) return; M.ask = null; M.askEl.classList.remove('on'); M.askEl.textContent = ''; M.dirty = true; if (!quiet) this.sfx('click'); },
    mapAskHot(i) { const A = this.map && this.map.ask; if (!A) return; const n = A.bt.length; A.i = ((i % n) + n) % n; A.bt.forEach((b, k) => b.classList.toggle('hot', k === A.i)); this.sfx('click', { vol: 0.5 }); },
    // an option: the map closes first, and the option's own code runs on the story's clock (as a button of the story does)
    mapAskGo(i) { const M = this.map, A = M && M.ask, o = A && A.q.opts[i]; if (!o) return; const run = this.run; this.mapAskOff(true); this.mapClose(); this.at(0, () => { if (run !== this.run || !this.active) return; try { o.fn(); } catch (e) { console.error(e); } }); },
    mapSpread() {
      const M = this.map, min = 36 * M.u, P = M.places.map(q => ({ q, x: 640 + (q.x - M.x) * M.s, y: 360 + (q.z - M.z) * M.s }));
      for (let it = 0; it < 6; it++) for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j]; let dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy); if (d >= min) continue; if (d < 0.01) { dx = 0; dy = 1; d = 1; } const m = (min - d) / 2; dx /= d; dy /= d; a.x -= dx * m; a.y -= dy * m; b.x += dx * m; b.y += dy * m; }
      return P;
    },
    mapTap(px, py) {
      const M = this.map; if (!M || !M.on) return; const W = M.W, api = this.mapApi, wx = M.x + (px - 640) / M.s, wz = M.z + (py - 360) / M.s, hit = 26 * M.u;
      { const b = M.pick ? M.pickBox : null, e = 7 * M.u; if (M.pick && (hyp(640 + (M.pick.x - M.x) * M.s - px, 360 + (M.pick.z - M.z) * M.s - py) < hit * 1.35 || (b && px > b[0] - e && px < b[2] + e && py > b[1] - e && py < b[3] + e))) { this.mapAsk(); return; } }
      if (api) { let pick = null, bd = hit; for (const p of this.mapSpread()) { const d = hyp(p.x - px, p.y - py); if (d < bd) { bd = d; pick = p.q; } } if (pick) { M.cur = { id: pick.id, pin: null }; this.sfx('uiPop'); this.mapSel(); return; } }
      if (M.cur.id === 'pin' && M.cur.pin && hyp((M.cur.pin.x - wx) * M.s, (M.cur.pin.z - wz) * M.s) < hit) { this.mapPin(null); return; }
      const B = W.bounds; if (wx < B.minX || wx > B.maxX || wz < B.minZ || wz > B.maxZ) return;
      const sn = this.mapSnap(W, wx, wz); if (sn.d > 260) { this.mapSay(t('c7_m_far'), true); this.sfx('click'); return; }
      this.mapPin(sn);
    },

    mapDraw() {
      const M = this.map, W = M.W; if (!M.on || !W) return; const g = M.g, s = M.s, u = M.u, w = 1280, h = 720, X = x => w / 2 + (x - M.x) * s, Z = z => h / 2 + (z - M.z) * s, tm = performance.now() / 1000;
      g.setTransform(M.k, 0, 0, M.k, 0, 0); g.globalAlpha = 1; g.fillStyle = '#0b1317'; g.fillRect(0, 0, w, h); g.imageSmoothingEnabled = true; try { g.imageSmoothingQuality = 'high'; } catch (e) {}
      M.pickBox = null; let ok = false; try { ok = !!(W.atlas && W.atlas(g, { x: M.x, z: M.z, s, w, h })); } catch (e) { ok = false; }
      if (!ok) { try { g.save(); g.translate(0, (h - w) / 2); W.minimap(g, { x: M.x, z: M.z, r: w / 2 / s, heading: null, size: w }); g.restore(); } catch (e) {} }
      g.fillStyle = 'rgba(8,14,20,0.2)'; g.fillRect(0, 0, w, h); g.lineCap = 'round'; g.lineJoin = 'round';
      // the grid: boulevards always, the side streets once they are wide enough to tell apart
      const x0 = M.x - w / 2 / s - 60, x1 = M.x + w / 2 / s + 60, z0 = M.z - h / 2 / s - 60, z1 = M.z + h / 2 / s + 60;
      const segs = (A, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); for (let i = 0; i < A.length; i += 4) { const ax = A[i], az = A[i + 1], bx = A[i + 2], bz = A[i + 3]; if ((ax < x0 && bx < x0) || (ax > x1 && bx > x1) || (az < z0 && bz < z0) || (az > z1 && bz > z1)) continue; g.moveTo(X(ax), Z(az)); g.lineTo(X(bx), Z(bz)); } g.stroke(); };
      if (s > 0.36) segs(M.segS, 'rgba(255,255,255,0.13)', Math.max(1, 8 * s)); segs(M.segB, 'rgba(255,255,255,' + (s > 0.36 ? 0.3 : 0.22) + ')', Math.max(1.3, 17 * s));
      const text = (str, x, y, px, col, al, wt, sp) => { g.font = (wt || 700) + ' ' + px + 'px ' + M.font; g.textAlign = al || 'center'; g.textBaseline = 'middle'; try { g.letterSpacing = (sp || 0) + 'px'; } catch (e) {} g.lineWidth = Math.max(2.5, px * 0.26); g.strokeStyle = 'rgba(6,10,14,0.85)'; g.strokeText(str, x, y); g.fillStyle = col; g.fillText(str, x, y); };
      const line = (L, col, lw) => { if (!L || L.length < 2) return; for (let pass = 0; pass < 2; pass++) { g.strokeStyle = pass ? col : 'rgba(6,10,14,0.8)'; g.lineWidth = pass ? lw : lw + 3.5 * u; g.beginPath(); for (let i = 0; i < L.length; i++) { if (i) g.lineTo(X(L[i][0]), Z(L[i][1])); else g.moveTo(X(L[i][0]), Z(L[i][1])); } g.stroke(); } };
      const boxes = [], labs = [], icon = (x, y, r) => boxes.push([x - r, y - r, x + r, y + r]), lab = (pri, str, x, y, r, px, col, o) => labs.push({ pri, str, x, y, r, px, col, o: o || {} });
      const hitA = b => { let n = b[0] < 0 || b[2] > w || b[1] < 0 || b[3] > h ? 1 : 0; for (const c of boxes) { const ox = Math.min(b[2], c[2]) - Math.max(b[0], c[0]), oy = Math.min(b[3], c[3]) - Math.max(b[1], c[1]); if (ox > 0 && oy > 0) n += ox * oy; } return n; };
      { const cr = M.cv.getBoundingClientRect(), kk = cr.width ? w / cr.width : 1, rtl = RTL(); for (const sel of ['.top b', '.top span', '.side', '.info']) { const e = M.el.querySelector(sel), r = e ? e.getBoundingClientRect() : null; if (r && r.width > 1 && r.height > 1) boxes.push([(r.left - cr.left) * kk - 8, (r.top - cr.top) * kk - 5, (r.right - cr.left) * kk + 8, (r.bottom - cr.top) * kk + 5]); }
        boxes.push(rtl ? [w - 204 * u, h - 46 * u, w, h] : [0, h - 46 * u, 204 * u, h], rtl ? [w - 46 * u, h - 98 * u, w, h - 46 * u] : [0, h - 98 * u, 46 * u, h - 46 * u]); }
      // the districts: the faintest words, and the first to go when something else needs the room
      for (const a of (W.il ? [] : AREAS)) lab(9, t(a[0]), X(a[1]), Z(a[2]), 0, 17 * u, '#e9eef2', { drop: true, fix: true, alpha: clamp(1.25 - s * 1.6, 0.3, 0.8), sp: RTL() ? 0 : 3 * u });
      const api = this.mapApi, me = this.mapMe(), cur = M.cur, pulse = 0.5 + 0.5 * Math.sin(tm * 4.2);
      // the lines: the mission's own in yellow and the mark's in pink; in the open city the chosen place's in yellow
      if (!api) line(M.path, GOLD, 4.5 * u); line(M.line, api ? GOLD : PINK, 4.5 * u);
      if (s > 0.13) for (const m of MARKS) { const q = W.lm && W.lm[m[1]]; if (!q) continue; const x = X(q.x), y = Z(q.z); if (x < -80 || x > w + 80 || y < -40 || y > h + 40) continue; g.fillStyle = 'rgba(6,10,14,0.8)'; g.beginPath(); g.arc(x, y, 4.6 * u, 0, TAU); g.fill(); g.fillStyle = '#cfe3ee'; g.beginPath(); g.arc(x, y, 2.8 * u, 0, TAU); g.fill(); icon(x, y, 5 * u); lab(5, t(m[0]), x, y, 6 * u, 11.5 * u, '#cfe3ee', { drop: true, wt: 700 }); }
      const badge = (x, y, id, on) => {
        const r = 15 * u; if (on) { g.strokeStyle = 'rgba(255,210,58,' + (0.35 + 0.4 * pulse) + ')'; g.lineWidth = 3 * u; g.beginPath(); g.arc(x, y, r + (4 + 5 * pulse) * u, 0, TAU); g.stroke(); }
        g.fillStyle = on ? GOLD : 'rgba(10,16,22,0.92)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = on ? '#1a1208' : GOLD; g.lineWidth = 2 * u; g.stroke();
        const c = on ? '#1a1208' : GOLD, k = u; g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 2 * k; g.beginPath();
        if (id === 'base') { g.moveTo(x - 8 * k, y); g.lineTo(x, y - 8 * k); g.lineTo(x + 8 * k, y); g.lineTo(x + 5.5 * k, y); g.lineTo(x + 5.5 * k, y + 7 * k); g.lineTo(x - 5.5 * k, y + 7 * k); g.lineTo(x - 5.5 * k, y); g.closePath(); g.fill(); }
        else if (id === 'beach') { for (let j = -1; j <= 1; j++) { g.moveTo(x - 8 * k, y + j * 5 * k); g.quadraticCurveTo(x - 4 * k, y + j * 5 * k - 4 * k, x, y + j * 5 * k); g.quadraticCurveTo(x + 4 * k, y + j * 5 * k + 4 * k, x + 8 * k, y + j * 5 * k); } g.stroke(); }
        else if (id === 'race') { g.moveTo(x - 6 * k, y + 8 * k); g.lineTo(x - 6 * k, y - 8 * k); g.stroke(); g.beginPath(); g.moveTo(x - 6 * k, y - 8 * k); g.lineTo(x + 7 * k, y - 4.5 * k); g.lineTo(x - 6 * k, y - 1 * k); g.closePath(); g.fill(); }
        else if (id === 'club') { g.arc(x - 3 * k, y + 5 * k, 3.4 * k, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x, y + 5 * k); g.lineTo(x, y - 8 * k); g.lineTo(x + 6 * k, y - 5 * k); g.stroke(); }
        else { for (let j = 0; j < 10; j++) { const a = -PI / 2 + j * PI / 5, rr = (j % 2 ? 3.8 : 8.6) * k; if (j) g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
      };
      for (const p of this.mapSpread()) { const q = p.q, x = p.x, y = p.y, on = cur.id === q.id, tx = X(q.x), ty = Z(q.z); if (x < -60 || x > w + 60 || y < -60 || y > h + 60) continue;
        if (hyp(x - tx, y - ty) > 3 * u) { g.strokeStyle = 'rgba(6,10,14,0.85)'; g.lineWidth = 4 * u; g.beginPath(); g.moveTo(tx, ty); g.lineTo(x, y); g.stroke(); g.strokeStyle = GOLD; g.lineWidth = 1.6 * u; g.beginPath(); g.moveTo(tx, ty); g.lineTo(x, y); g.stroke(); g.fillStyle = GOLD; g.beginPath(); g.arc(tx, ty, 2.6 * u, 0, TAU); g.fill(); }
        badge(x, y, q.id, on); icon(x, y, 17 * u); lab(on ? 1 : 2, t(q.n), x, y, 18 * u, 12.5 * u, on ? GOLD : '#ffffff'); }
      // (chapter 8) Sunny waits at the base: a yellow S beside its badge
      { const q = (this.mapBadge8 && this.mapBadge8(W)) || (!W.il && this.sunnyAt8 ? this.sunnyAt8() : null); if (q) { const x = X(q.x) + 25 * u, y = Z(q.z) - 23 * u, r = 12 * u; if (x > -40 && x < w + 40 && y > -40 && y < h + 40) { g.save(); g.strokeStyle = 'rgba(255,210,58,' + (0.35 + 0.4 * pulse) + ')'; g.lineWidth = 3 * u; g.beginPath(); g.arc(x, y, r + (3 + 4 * pulse) * u, 0, TAU); g.stroke();
            g.fillStyle = '#ffd23a'; g.strokeStyle = '#15120a'; g.lineWidth = 2.5 * u; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#15120a'; g.font = '900 ' + Math.round(17 * u) + 'px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.ch || 'S', x, y + u); g.restore(); boxes.push([x - 14 * u, y - 14 * u, x + 14 * u, y + 14 * u]); lab(1, q.n || t('c8_s_mark'), x, y, 14 * u, 12 * u, '#ffd23a'); } } }
      const drop = (x, y, col, name) => { const r = 9 * u, top = y - 26 * u; g.fillStyle = 'rgba(6,10,14,0.8)'; g.beginPath(); g.ellipse(x, y, 7 * u, 3 * u, 0, 0, TAU); g.fill(); g.fillStyle = col; g.strokeStyle = '#10161b'; g.lineWidth = 2 * u; g.beginPath(); g.arc(x, top, r, PI * 0.82, PI * 0.18); g.lineTo(x, y); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#10161b'; g.beginPath(); g.arc(x, top, 3.4 * u, 0, TAU); g.fill(); boxes.push([x - 11 * u, y - 37 * u, x + 11 * u, y + 4 * u]); if (name) lab(0, name, x, y - 16 * u, 21 * u, 12.5 * u, col); };
      if (M.goal) { const x = X(M.goal.x), y = Z(M.goal.z), r = 10 * u; if (M.pick) { g.strokeStyle = 'rgba(255,210,58,' + (0.3 + 0.45 * pulse) + ')'; g.lineWidth = 3 * u; g.beginPath(); g.arc(x, y, (17 + 7 * pulse) * u, 0, TAU); g.stroke(); } g.fillStyle = GOLD; g.strokeStyle = '#10161b'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fill(); g.stroke(); icon(x, y, 11 * u); lab(1, M.goal.n, x, y, 12 * u, 12.5 * u, GOLD, { pick: !!M.pick }); }
      if (cur.id === 'pin' && cur.pin) drop(X(cur.pin.x), Z(cur.pin.z), api ? GOLD : PINK, t('c7_m_pin'));
      // you
      { const x = X(me.x), y = Z(me.z); g.strokeStyle = 'rgba(255,255,255,' + (0.5 - 0.4 * pulse) + ')'; g.lineWidth = 2 * u; g.beginPath(); g.arc(x, y, (13 + 9 * pulse) * u, 0, TAU); g.stroke();
        if (me.h === null) { g.fillStyle = '#fff'; g.strokeStyle = '#10161b'; g.lineWidth = 2 * u; g.beginPath(); g.arc(x, y, 7 * u, 0, TAU); g.fill(); g.stroke(); }
        else { g.save(); g.translate(x, y); g.rotate(PI - me.h); g.fillStyle = '#fff'; g.strokeStyle = '#10161b'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(0, -12 * u); g.lineTo(8.5 * u, 9 * u); g.lineTo(0, 4.5 * u); g.lineTo(-8.5 * u, 9 * u); g.closePath(); g.fill(); g.stroke(); g.restore(); }
        icon(x, y, 13 * u); lab(0, t('c7_m_you'), x, y, 14 * u, 12 * u, '#ffffff', { up: true }); }
      labs.sort((a, b) => a.pri - b.pri);
      for (const L of labs) { const o = L.o; g.font = (o.wt || 800) + ' ' + L.px + 'px ' + M.font; try { g.letterSpacing = (o.sp || 0) + 'px'; } catch (e) {} const tw = g.measureText(L.str).width + 8 * u, th = L.px * 1.3, dy = L.r + th * 0.55, dx = L.r + tw / 2 + 2 * u;
        const C = o.fix ? [[0, 0]] : o.up ? [[0, -dy], [0, dy], [dx, 0], [-dx, 0]] : [[0, dy], [0, -dy], [dx, 0], [-dx, 0]]; let best = null, bs = Infinity;
        for (const c of C) { const cx = L.x + c[0], cy = L.y + c[1], b = [cx - tw / 2, cy - th / 2, cx + tw / 2, cy + th / 2], sc = hitA(b); if (sc < bs) { bs = sc; best = [cx, cy, b]; } if (!sc) break; }
        if (bs > 0 && o.drop) continue; boxes.push(best[2]); if (o.pick) M.pickBox = best[2]; g.globalAlpha = o.alpha || 1; text(L.str, best[0], best[1], L.px, L.col, 'center', o.wt || 800, o.sp); g.globalAlpha = 1; }
      try { g.letterSpacing = '0px'; } catch (e) {}
      if (M.kb) { g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(w / 2 - 12 * u, h / 2); g.lineTo(w / 2 - 4 * u, h / 2); g.moveTo(w / 2 + 4 * u, h / 2); g.lineTo(w / 2 + 12 * u, h / 2); g.moveTo(w / 2, h / 2 - 12 * u); g.lineTo(w / 2, h / 2 - 4 * u); g.moveTo(w / 2, h / 2 + 4 * u); g.lineTo(w / 2, h / 2 + 12 * u); g.stroke(); }
      // the scale and north, at the start side of the bottom
      { let m = 100; for (const c of [100, 200, 500, 1000, 2000]) if (c * s <= 170 * u) m = c; const len = m * s, rtl = RTL(), bx = rtl ? w - 22 * u - len : 22 * u, by = h - 24 * u; g.strokeStyle = 'rgba(6,10,14,0.85)'; g.lineWidth = 6 * u; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + len, by); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2.5 * u; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + len, by); g.stroke(); text(this.mapDist(m), bx + len / 2, by - 13 * u, 12 * u, '#fff', 'center', 700);
        const nx = rtl ? w - 30 * u : 30 * u, ny = by - 52 * u; g.fillStyle = '#fff'; g.strokeStyle = '#10161b'; g.lineWidth = 1.5 * u; g.beginPath(); g.moveTo(nx, ny - 13 * u); g.lineTo(nx + 7 * u, ny + 6 * u); g.lineTo(nx, ny + 2 * u); g.lineTo(nx - 7 * u, ny + 6 * u); g.closePath(); g.fill(); g.stroke(); text('N', nx, ny + 17 * u, 11 * u, '#fff', 'center', 800); }
    },

    /* ---- each frame of the stage: the minimap disc is the map's button, and a story drive keeps its pink mark */
    mapStep(dt) {
      const R = window.HRide, on = !!(R && R.active);
      if (on) { const el = document.querySelector('#rd-ui .rd-map'); if (el && !el.dataset.c7m) { el.dataset.c7m = '1'; if (!document.getElementById('c7m-css')) { const s = document.createElement('style'); s.id = 'c7m-css'; s.textContent = CSS; document.head.appendChild(s); } el.classList.add('c7m'); const b = document.createElement('span'); b.className = 'c7m-b'; const k = document.createElement('i'); k.textContent = 'M'; b.appendChild(k); b.appendChild(document.createTextNode(t('c7_m_badge'))); el.appendChild(b); el.addEventListener('pointerdown', e => { stop(e); el._dn = true; }); el.addEventListener('pointerup', e => { stop(e); const go = el._dn; el._dn = false; if (go && HCrewStory7.active) HCrewStory7.mapOpen(); }); el.addEventListener('pointercancel', () => { el._dn = false; }); } }
      const p = this.pin7; if (!p || this.mapApi || !on) { if (this.pinOn) { this.pinOn = false; this.pinLine = null; this.label(19, null); } return; }
      const RS = R.debug(), c = RS.car, W = RS.world, d = hyp(p.x - c.x, p.z - c.z); this.pinOn = true;
      if (d < 26) { this.pin7 = null; this.pinLine = null; this.pinOn = false; this.label(19, null); this.toast('c7_m_here', PINK); this.sfx('uiPop'); return; }
      this.pinT = (this.pinT || 0) - dt; if (this.pinT <= 0 || !this.pinLine) { this.pinT = 2.2; this.pinLine = this.mapRoute(W, c, p); }
      let sp = null; try { sp = this.toScreen(p.x, W.ground(p.x, p.z) + 6, p.z); } catch (e) {} this.label(19, sp, '◆ ' + this.mapDist(d), PINK);
    },
  });

  // the stage's own hooks: a frame, a new step, the end
  const tick0 = S7.tick; S7.tick = function (dt) { tick0.call(this, dt); if (this.active) { try { this.mapStep(dt); } catch (e) { console.error(e); } } };
  const leave0 = S7.leave; S7.leave = function () { try { this.mapClose(true); } catch (e) {} this.mapApi = null; this.mapPick = null; if (this.pinOn) { this.pinOn = false; try { this.label(19, null); } catch (e) {} } this.pinLine = null; return leave0.apply(this, arguments); };
  const go0 = S7.go; S7.go = function (step) { if (step !== 'world' && step !== 'city') { this.pin7 = null; if (this.wDest === 'pin') this.wDest = null; } return go0.apply(this, arguments); };
  // the minimap's pink line and dot (a story drive's mark)
  if (window.HRide) HRide.mapExtra = (g, v) => { const S = S7; if (!S.active || !S.pin7 || S.mapApi) return; const L = S.pinLine; g.strokeStyle = PINK; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round';
    if (L && L.length > 1) { g.beginPath(); for (let i = 0; i < L.length; i++) { const dx = L[i][0] - v.x, dz = L[i][1] - v.z, bx = v.sz / 2 + (dx * v.ct - dz * v.st) * v.k, by = v.sz / 2 + (dx * v.st + dz * v.ct) * v.k; if (i) g.lineTo(bx, by); else g.moveTo(bx, by); } g.stroke(); } v.blip(S.pin7.x, S.pin7.z, PINK, 5); };
  // the keys: M opens (only where a map can open, so it stays the sound key everywhere else); with the map up every key is the map's
  window.addEventListener('keydown', e => {
    const S = S7; if (!S.active) return; const M = S.map, c = e.code;
    if (M && M.on) {
      if (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(c)) return;
      if (M.ask) { const A = M.ask, n = A.bt.length;
        if (c === 'Escape' || c === 'KeyM' || c === 'KeyP' || c === 'Backspace') { if (!e.repeat) S.mapAskOff(); }
        else if (/^(Digit|Numpad)[1-9]$/.test(c)) { const i = +c.slice(-1) - 1; if (!e.repeat && i < n) S.mapAskGo(i); }
        else if (c === 'ArrowLeft' || c === 'KeyA') S.mapAskHot(A.i < 0 ? (RTL() ? n - 1 : 0) : A.i + (RTL() ? 1 : -1));
        else if (c === 'ArrowRight' || c === 'KeyD') S.mapAskHot(A.i < 0 ? (RTL() ? 0 : n - 1) : A.i + (RTL() ? -1 : 1));
        else if (c === 'ArrowUp' || c === 'KeyW') S.mapAskHot(A.i < 0 ? n - 1 : A.i - 1);
        else if (c === 'ArrowDown' || c === 'KeyS' || c === 'Tab') S.mapAskHot(A.i < 0 ? 0 : A.i + 1);
        else if (c === 'Enter' || c === 'Space' || c === 'NumpadEnter') { if (!e.repeat && A.i >= 0) S.mapAskGo(A.i); }
        stop(e); return; }
      const st = 110 / M.s;
      if (c === 'KeyM' || c === 'Escape' || c === 'KeyP') { if (!e.repeat) S.mapClose(); }
      else if (c === 'ArrowLeft' || c === 'KeyA') { M.x -= st; M.kb = true; } else if (c === 'ArrowRight' || c === 'KeyD') { M.x += st; M.kb = true; }
      else if (c === 'ArrowUp' || c === 'KeyW') { M.z -= st; M.kb = true; } else if (c === 'ArrowDown' || c === 'KeyS') { M.z += st; M.kb = true; }
      else if (c === 'Equal' || c === 'NumpadAdd') S.mapZoom(640, 360, 1.3); else if (c === 'Minus' || c === 'NumpadSubtract') S.mapZoom(640, 360, 1 / 1.3);
      else if (c === 'Enter' || c === 'Space' || c === 'NumpadEnter') { if (!e.repeat) { M.kb = true; S.mapTap(640, 360); } }
      else if (c === 'KeyC' || c === 'Home') { const me = S.mapMe(); M.x = me.x; M.z = me.z; }
      else if (c === 'KeyG') { if (!e.repeat) S.mapAsk(); }
      else if (c === 'Delete' || c === 'Backspace' || c === 'KeyX') { if (!e.repeat) S.mapPin(null); }
      if (M.on) { S.mapClamp(); M.dirty = true; } stop(e); return;
    }
    if (c === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && S.mapCan()) { stop(e); S.mapOpen(); }
  }, true);
  window.addEventListener('resize', () => { const M = S7.map; if (M && M.on) { S7.mapSize(); M.dirty = true; } });
})();
