/* HCrewStory8 (src/heist/crewstory8y.js) - the ending, "Back home?": 05:50 at the Couch Spot, Victor's call, MISSION PASSED.
   h_spot   the blue quarter of an hour before sunrise. Gefen walks from the lorry to the old couch and sits down between his friends; the sun
            comes up while he sits there. The phone rings and goes on ringing until he answers it. The call is the script's; he hangs up himself
   The open country behind it (the drives, the contacts, the police, the flight back) is crewstory8z.js.

   THE COUCH SPOT is a PROVISIONAL place: no public map carries it. It stands on a level piece of the mapped forest beside a mapped dirt
   track, under HaShedema street, open to the east. PL.sapa in crewstory8.js moves it.
   THE 25 MILLION is never paid: Gefen hangs up on the man who owes it, and nothing here touches the wallet. */
(function () {
  'use strict';
  const S = window.HCrewStory7; if (!S || !S.def8 || !S.SETS8 || typeof C7_TEXT !== 'function' || !window.HIL) return;
  const PI = Math.PI, hyp = Math.hypot, { clamp, lerp } = S, def8 = S.def8, SEVEN = S.SEVEN8, PL = S.PL8, ang = (dx, dz) => Math.atan2(dx, dz);
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, lsDel = k => { try { localStorage.removeItem(k); } catch (e) {} }, money = c => '$' + Math.round(c).toLocaleString('en-US');

  C7_TEXT({
    c8_o7: ['חזרנו הביתה?', 'Back home?'], c8_o7a: ['לשבת עם כולם על הספה', 'Sit down with everyone on the couch'], c8_o7b: ['לענות לוויקטור', 'Answer Victor'], c8_o7c: ['לנתק', 'Hang up'],
    c8_h_spot: ['WASD הליכה · E לשבת', 'WASD walk · E sit down'], c8_h_spotT: ['הג׳ויסטיק להליכה · הכפתור מתיישב', 'Stick to walk · the button sits down'],
    c8_y_ring: ['ויקטור בן־דוד · מתקשר', 'Victor Ben-David · calling'], c8_y_live: ['ויקטור בן־דוד · {t}', 'Victor Ben-David · {t}'], c8_y_end: ['השיחה הסתיימה', 'Call ended'], c8_y_tag: ['טלפון', 'CALL'],
    c8_b_ans: ['לענות', 'Answer'], c8_b_hang: ['לנתק', 'Hang up'],
    c8_y_sign: ['ספוט ספה', 'SPOT SAPA'],
    // bridge lines, said over the walk to the couch
    c8_7_h1: ['בוא, שמרנו לך את האמצע.', 'Come on, we saved you the middle.'], c8_7_i1: ['הקפה של דולב. הפעם עם סוכר, בדקתי.', "Dolev's coffee. With sugar this time, I checked."],
    // what the ending opens
    c8_e_s: ['מה נפתח עכשיו', 'What opens now'], c8_e_r1: ['עולם פתוח', 'Open world'], c8_e_r1v: ['ישראל · קציר, חדרה, פרדס חנה, מגל, תל אביב, נתב״ג', 'Israel · Katzir, Hadera, Pardes Hanna, Magal, Tel Aviv, Ben Gurion'],
    c8_e_r2: ['נקודת שמירה', 'Save point'], c8_e_r2v: ['בית ההורים של גפן, קציר', "Gefen's parents' house, Katzir"], c8_e_r3: ['רכבים בארץ', 'Vehicles in Israel'], c8_e_r3v: ['{n} · מחליפים בבית ובנתב״ג', '{n} · changed at home and at Ben Gurion'],
    c8_e_r4: ['משטרה', 'Police'], c8_e_r4v: ['ניידות ומבוקשות, עד 5 כוכבים', 'Patrol cars and a wanted level, up to 5 stars'], c8_e_r5: ['אנשי קשר', 'Contacts'], c8_e_r5v: ['{n} משימות צד', '{n} side jobs'],
    c8_e_r6: ['לשבת עם החבורה', 'Sit with the crew'], c8_e_r6v: ['מצפה דור · ספוט ספה', 'Mitzpe Dor · Spot Sapa'], c8_e_r7: ['טיסה חזרה', 'Flight back'], c8_e_r7v: ['לוס אנג׳לס, מנתב״ג', 'Los Angeles, from Ben Gurion'],
    c8_e_r8: ['הארנק, משותף לשתי המדינות', 'The wallet, shared by both countries'], c8_e_r8v: ['{c} · נשמר', '{c} · kept'], c8_e_r9: ['לוס אנג׳לס', 'Los Angeles'], c8_e_r9v: ['{n} רכבים · {b} עסקים · נשמרו', '{n} vehicles · {b} businesses · kept'],
    c8_e_r10: ['25,000,000$ של ויקטור', "Victor's $25,000,000"], c8_e_r10v: ['לא התקבלו', 'Not received'], c8_e_go: ['להסתובב בארץ', 'Roam Israel'], c8_e_menu: ['לתפריט', 'To the menu']
  });

  /* ============================================================================================ the place */
  const SP = PL.sapa.spot, HV = 1.745, FV = [Math.sin(HV), Math.cos(HV)], RV = [-FV[1], FV[0]], qs = (a, b) => [SP[0] + RV[0] * a + FV[0] * b, SP[1] + RV[1] * a + FV[1] * b];   // a = to the right of whoever sits there, b = ahead (to the sunrise)
  const SEAT = { gefen: [0, 0.04, 0], erez: [-0.585, 0.04, -0.05], ido: [0.585, 0.04, 0.05], hadar: [-2.2, 1.0, -0.7], yoav: [2.3, 1.05, 0.72], nehorai: [-2.75, 2.75, -1.35], dolev: [2.7, 2.85, 1.35] }, COUCH = { gefen: 1, erez: 1, ido: 1 };
  const COL = { hadar: '#8a5a2a', yoav: '#4a4f57', nehorai: '#2c4a66' }, FIRE = [0.05, 2.65], CRATE = [-1.3, 1.55];
  S.SAPA8 = { q: qs, h: HV, SEAT, COUCH, COL, FIRE, park: qs(5.8, 7.4) };
  // open ground round the couch, the way the track goes to the sunrise, and a lane behind for the last shot; the rest of the forest stays
  { const c = (a, b, r) => { const p = qs(a, b); HIL.clear.push({ x: p[0], z: p[1], r }); }; c(0, 1.5, 7.6); c(-6.8, 5.6, 3.4); c(6.4, 7.6, 3.4); c(-8.6, -1.6, 3.2); c(-15.5, 12.6, 5.2); c(-9, 13, 3.6); HIL.clear.push({ x: SP[0], z: SP[1], fx: FV[0], fz: FV[1], len: 150, w: 0.2 }, { x: SP[0], z: SP[1], fx: -FV[0], fz: -FV[1], len: 30, w: 0.12 }); }
  for (const [a, b, k, s] of [[-9.6, 2.2, 0, 1.1], [9.4, 1.4, 2, 1.0], [-6.6, -7.4, 0, 1.2], [6.8, -6.6, 0, 1.05], [10.8, 9.6, 0, 1.15], [-11.4, 7.6, 2, 0.9], [8.8, -11.5, 1, 0.9], [-12.2, -6.0, 0, 0.95]]) { const p = qs(a, b); HIL.plant.push([p[0], p[1], k, s]); }
  { const y = 336; HIL.extra.push({ x0: SP[0] - 0.62, x1: SP[0] + 0.5, z0: SP[1] - 1.12, z1: SP[1] + 1.12, y0: y - 3, y1: y + 1.5 }); }
  // a painted board (cached, so it can stand in one of the places the map builds and takes down)
  S.board8 = function (g, key, text, w, h, x, y, z, ry, o) {
    o = o || {}; const T = this.H.T, tx = this.tex8('board-' + key, Math.round(256 * Math.min(4, Math.max(1, w / h))), 256, (c, cw, ch) => { c.fillStyle = o.bg || '#6b4f34'; c.fillRect(0, 0, cw, ch); if (o.wood !== false) for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(' + (i % 2 ? '20,10,4' : '220,190,150') + ',.10)'; c.fillRect(0, (i * 37) % ch, cw, 3 + (i * 7) % 9); } if (o.frame) { c.strokeStyle = o.frame; c.lineWidth = 12; c.strokeRect(10, 10, cw - 20, ch - 20); } c.fillStyle = o.fg || '#f2ead8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; const L = String(text).split('|'); L.forEach((s, i) => { c.font = (o.font || '800') + ' ' + Math.round(ch / (L.length + 0.75)) + 'px "Secular One", Rubik, Arial, sans-serif'; c.fillText(s, cw / 2, ch * (i + 0.5 + 0.12) / (L.length + 0.24), cw - 40); }); });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), o.glow ? new T.MeshBasicMaterial({ map: tx }) : new T.MeshStandardMaterial({ map: tx, roughness: 0.85 })); if (o.glow) m.material.color.setScalar(o.glow); m.position.set(x, y, z); m.rotation.set(0, ry || 0, 0); m.userData.pad = true; m.castShadow = false; g.add(m); return m;
  };
  S.SETS8.sapa = { at: SP, r: 900, build(W, g) {
    const gy = (x, z) => HIL.terrainH(x, z), y0 = gy(SP[0], SP[1]), p = qs(0, 1.7); S.padG8(g, p[0], p[1], HV, 13.5, 11.5, S.dirt8(), { up: 0.05, step: 0.9, alpha: true });
    S.prop8('couch', SP[0], y0 + 0.02, SP[1], { parent: g, ry: HV });
    const G = S.geo({ rough: 1 }), at = (a, b) => { const q = qs(a, b); return [q[0], gy(q[0], q[1]), q[1]]; };
    // the ring of stones and what is left of the fire; an old crate for a table; a log
    const f = at(FIRE[0], FIRE[1]); G.cyl(0.44, 0.03, 0x16130f, f[0], f[1] + 0.045, f[2], 14); for (let i = 0; i < 11; i++) { const a = i * 0.571 + 0.2, r = 0.5 + 0.03 * (i % 3); G.cyl(0.095 + 0.02 * (i % 3), 0.14 + 0.03 * (i % 2), [0x5a554c, 0x6b655a, 0x4c4841][i % 3], f[0] + Math.sin(a) * r, f[1], f[2] + Math.cos(a) * r, 6, 0.07); }
    G.box(0.62, 0.075, 0.08, 0x2a211a, f[0], f[1] + 0.07, f[2], 0.5).box(0.56, 0.075, 0.08, 0x241c16, f[0], f[1] + 0.12, f[2], -0.8);
    const c = at(CRATE[0], CRATE[1]), ch = HV - 0.35; for (let i = 0; i < 4; i++) G.box(0.72, 0.022, 0.115, [0x7a5c3a, 0x6f5233, 0x836443, 0x745637][i], c[0] + Math.sin(ch) * (-0.19 + i * 0.127), c[1] + 0.4, c[2] + Math.cos(ch) * (-0.19 + i * 0.127), ch); for (const s of [-1, 1]) { G.box(0.7, 0.36, 0.022, 0x6a4d30, c[0] + Math.sin(ch) * 0.2 * s, c[1] + 0.03, c[2] + Math.cos(ch) * 0.2 * s, ch); G.box(0.022, 0.36, 0.42, 0x64492d, c[0] + Math.cos(ch) * 0.34 * s, c[1] + 0.03, c[2] - Math.sin(ch) * 0.34 * s, ch); }
    // two posts with a hand-painted board, a rusty barrel
    const b = at(-3.9, -1.2); for (const s of [-0.5, 0.5]) G.box(0.07, 1.65, 0.07, 0x5a432c, b[0] + Math.cos(HV) * s, b[1] - 0.1, b[2] - Math.sin(HV) * s, HV); const d = at(3.7, -0.9); G.cyl(0.29, 0.86, 0x7a4a2c, d[0], d[1], d[2], 16).cyl(0.3, 0.03, 0x5a3622, d[0], d[1] + 0.28, d[2], 16).cyl(0.3, 0.03, 0x5a3622, d[0], d[1] + 0.56, d[2], 16);
    const gm = G.done(g); if (gm && gm.isMesh) gm.userData.c7 = false; for (const o of g.children) if (o.isMesh) o.userData.c7 = false;
    S.board8(g, 'sapa', 'ספוט ספה', 1.25, 0.42, b[0] + Math.sin(HV) * 0.045, b[1] + 1.25, b[2] + Math.cos(HV) * 0.045, HV);
    try { const tr = HLAKit.prop('tyres', {}), q = at(5.0, 0.4); tr.position.set(q[0], q[1], q[2]); tr.scale.setScalar(0.8); g.add(tr); } catch (e) {}
  } };

  Object.assign(S, {
    /* ---- the seven in a circle: what the ending and every later evening share. d: { q, h, SEAT, COUCH?, COL, FIRE }; -> { at, sit(id, pose, k), chair(id), fire(on), tick(dt) } */
    circle8(d, W) {
      const me = this, T = this.H.T, gy = (x, z) => HIL.ground(x, z), SITS = [], at = id => { const s = d.SEAT[id], p = d.q(s[0], s[1]); return { x: p[0], z: p[1], h: d.h + s[2] }; }, y0 = gy(d.q(0, 0)[0], d.q(0, 0)[1]);
      this.onLeave(() => { for (const r of SITS) { r.base = undefined; r.seatY = undefined; r.surfY = undefined; r.surfZ = undefined; r.reach = undefined; } });
      const C = { at, y0, fl: null, tt: 0, sm: 0,
        sit(id, pose, k) { const r = me.rig(id), q = at(id), on = d.COUCH && d.COUCH[id]; if (!r) return null; r.base = 'sitLow'; r.seatY = on ? 0.44 : id === 'dolev' ? 0.4 : 0.39; r.surfY = 0.5; r.surfZ = 0.55; if (SITS.indexOf(r) < 0) SITS.push(r); if (r.group.parent !== W.scene && r.group.parent) r.group.parent.remove(r.group); const y = on ? y0 + 0.02 : gy(q.x, q.z); me.place(id, q.x, y, q.z, q.h, pose || 'sitLow', k === undefined ? 0.35 : k); r.group.position.y = y; r.group.visible = true; return r; },
        chair(id) { const q = at(id); if (d.COUCH && d.COUCH[id]) return; const y = gy(q.x, q.z); if (id === 'dolev') { me.box(0.52, 0.34, 0.34, me.lin8('#2f6f9a'), q.x, y, q.z, { ry: q.h, rough: 0.5 }); me.box(0.54, 0.06, 0.36, me.lin8('#e8e6de'), q.x, y + 0.34, q.z, { ry: q.h, rough: 0.5 }); } else me.prop8(['chairF', 'chairM'], q.x, y - 0.01, q.z, { ry: q.h, tint: d.COL[id] }); },
        // embers with a low flame, a lamp of their colour and a thread of smoke
        fire(k) { const p = d.q(d.FIRE[0], d.FIRE[1]), y = gy(p[0], p[1]); const e = me.cyl(0.26, 0.05, 0xff5a1c, p[0], y + 0.07, p[1], { emissive: 0xff4a12, glow: 1.6, seg: 10, r2: 0.18 }); e.castShadow = false; const F = []; for (const [a, b, s] of [[0.06, 0.03, 1], [-0.08, -0.05, 0.75], [0.02, -0.1, 0.6]]) { const m = me.cyl(0.075 * s, 0.34 * s, 0xffa040, p[0] + a, y + 0.1, p[1] + b, { alpha: 0.6, emissive: 0xff8a2a, glow: 2.6, seg: 7, r2: 0.012 }); m.castShadow = false; F.push([m, s, m.position.y]); } C.fl = { e, F, l: me.lamp(0xff9148, 0.9 * k, 6.5, p[0], y + 0.55, p[1]), k, p, y }; },
        tick(dt) { const f = C.fl; if (!f) return; C.tt += dt; const n = 0.82 + 0.12 * Math.sin(C.tt * 11.3) + 0.1 * Math.sin(C.tt * 17.9 + 1); if (f.l) f.l.intensity = 0.9 * f.k * n; f.F.forEach(([m, s, y], i) => { const h = 0.7 + 0.3 * Math.sin(C.tt * (9 + i * 3) + i * 2); m.scale.set(1, h, 1); m.position.y = y - 0.17 * s * (1 - h); }); C.sm -= dt; if (C.sm <= 0) { C.sm = 0.11; try { HLAKit.fx(W.scene).burst('smoke', f.p[0] + Math.sin(C.tt * 5.1) * 0.06, f.y + 0.4, f.p[1] + Math.cos(C.tt * 4.3) * 0.06, { n: 1, dir: [0.12, 1, 0.2], spread: 0.09, speed: 0.6, size: 0.15, life: 2.3, color: 0xa9a7ad }); } catch (e) {} } } };
      return C;
    },
    // "MISSION PASSED": two lines over the picture
    pass8(on) { this.css8(); const $ = this.$; if (!$) return; let el = this._ps8; if (!on) { if (el) { el.classList.remove('on'); setTimeout(() => el.remove(), 700); this._ps8 = null; } return; } el = this._ps8 = document.createElement('div'); el.className = 'c8-pass'; el.dir = 'ltr'; el.innerHTML = `<b>${t('c8_pass1')}</b><span dir="auto">${t('c8_pass2')}</span>`; $.root.appendChild(el); void el.offsetWidth; el.classList.add('on'); this.onLeave(() => { if (this._ps8 === el) this.pass8(false); }); },
    // Victor as his picture stands in Gefen's phone: a still of the man at his desk, taken once behind the black
    victor8() {
      if (this._vic8) return this._vic8; let im = null; try {
        this.useRoom({ bg: 0x050608, fog: [0x050608, 20, 60], sky: 0x9aa4c0, gnd: 0x2a2018, amb: 0.36, sun: 0.35, sunC: 0xffd9b0, exposure: 1.1 }); this.study8(0); const r = this.rig('victor'); r.base = 'stool'; r.seatY = 0.5; r.surfY = 0.81; this.place('victor', 0, 0, -0.02, 0, 'talk', 0.2); this.rigsTick(0.016); this.scene.updateMatrixWorld(true);
        const L = this.roomL || {}, a = [L.hemi ? L.hemi.intensity : 0, L.sun ? L.sun.intensity : 0], k = Math.min(1, 0.16 / Math.max(0.05, a[0])); if (L.hemi) L.hemi.intensity *= k; if (L.sun) L.sun.intensity *= k; im = this.photo8(300, 188, [0.1, 1.32, 1.9], [0, 1.24, 0], 26); r.base = undefined; r.seatY = undefined; r.surfY = undefined;
      } catch (e) { console.error(e); } this.dropRigs(); this.clearProps(); return (this._vic8 = im);
    },
    // the phone in the corner while he calls and while they talk. st: 'ring' | 'live' | 'end'
    vicPhone8(st, tt) {
      const im = this._vic8, cap = st === 'ring' ? t('c8_y_ring') : st === 'end' ? t('c8_y_end') : t('c8_y_live', { t: Math.floor(tt / 60) + ':' + String(Math.floor(tt % 60)).padStart(2, '0') });
      this.phone((c, w, h) => { c.fillStyle = '#0a0b0e'; c.fillRect(0, 0, w, h); try { if (im) c.drawImage(im, 0, 0, w, h); } catch (e) {} const g = c.createLinearGradient(0, h * 0.55, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.8)'); c.fillStyle = g; c.fillRect(0, 0, w, h); if (st === 'end') { c.fillStyle = 'rgba(6,8,12,.72)'; c.fillRect(0, 0, w, h); }
        const col = st === 'ring' ? '#7dffb0' : st === 'live' ? '#7dffb0' : '#ff6b5c'; c.fillStyle = col; for (let i = 0; i < 3; i++) { const on = st !== 'ring' || Math.floor(tt * 3) % 4 > i; c.globalAlpha = on ? 1 : 0.25; c.beginPath(); c.arc(w / 2 - 16 + i * 16, h - 17, 4.5, 0, 7); c.fill(); } c.globalAlpha = 1; }, cap);
    },
    // the chapter is finished: written before the last shot, so nothing after it can lose it
    finish8() {
      const d = this.done(8), s = this.save || {}; d.done = true; d.t = Math.round(s.t || this.playT || 0); d.n = (d.n | 0) + 1; lsSet(this.CHS[8].KEY_DONE, JSON.stringify(d)); lsDel(this.CHS[8].KEY_CP); this.ended = true; const p = S.SAPA8.park;
      this.il8Set({ open: 1, tm: 0, sx: Math.round(p[0] * 10) / 10, sz: Math.round(p[1] * 10) / 10, sh: Math.round((HV + 2.5) * 100) / 100, shp: 1 });
    }
  });

  /* ============================================================================================ 05:50 */
  def8('h_spot', 'il', { at: SP, preset: 'first' }, function () {
    const run = this.run, N = this.night8(), F = this.save.flags, T3 = this.H.T, RD = { radio: true, tag: t('c8_y_tag') }; this.skipFn = null; this.cine(false); this.rollOff8(); this.dropRigs(); this.clearProps(); this.victor8(); if (run !== this.run) return; const W = this.useMap('first', 0); if (!W) return; this.scene = W.scene; HIL.headOn = true;
    const gy = (x, z) => HIL.ground(x, z), C = this.circle8(S.SAPA8, W), y0 = C.y0, at3 = C.at; this.focus.x = SP[0]; this.focus.z = SP[1]; this.focus.y = y0; this.ilAt = SP.slice(); for (const id of ['hadar', 'yoav', 'nehorai', 'dolev']) C.chair(id); C.fire(1);
    // the cars among the trees: the one they were chased in, the friends' other one, the pickup, and the lorry with its ramp down
    const CR = [], stand = (r, a, b, h, dmg) => { const p = qs(a, b); this.stand8(r, p[0], p[1], h); try { r.setLights(false); if (dmg) r.setDamage(dmg); } catch (e) {} CR.push({ x: p[0], z: p[1], h }); return r; };
    stand(this.car8(N.run).rig, 6.4, 7.6, HV + 2.45, 0.55); stand(this.car8(N.other).rig, -6.8, 5.6, HV + 0.75); if (N.run !== 'ford') stand(this.car8('ford').rig, -8.6, -1.6, HV + 1.2);
    try { const lr = HLAKit.vehicle('il_hauler', { color: '#e8eaec', seed: 2, lights: false }); lr._own = true; const p = qs(-16.2, 12.7), h = ang(RV[0], RV[1]) + PI; this.stand8(lr, p[0], p[1], h); this.ramp8(lr); CR.push({ x: p[0], z: p[1], h, L: 5.2 }); } catch (e) { console.error(e); }
    // the case on the crate, open: the diamonds have the first light on them. The coffee is on the fire
    { const p = qs(CRATE[0], CRATE[1]); this.case8(p[0], gy(p[0], p[1]) + 0.424, p[1], HV + PI - 0.35, 1.75, { gems: true }); const f = qs(FIRE[0] + 0.28, FIRE[1] - 0.1); this.prop8('finjan', f[0], gy(f[0], f[1]) + 0.13, f[1], { ry: 0.6 }); const j = qs(1.6, 1.7), yj = gy(j[0], j[1]); this.prop8('pkal', j[0], yj, j[1], { ry: HV + 2.4 }); }
    this.names8(SEVEN.filter(q => q !== 'gefen')); for (const id of ['erez', 'ido', 'hadar', 'yoav', 'nehorai']) C.sit(id, 'sitLow', id === 'yoav' ? 0.05 : 0.35); const kn = qs(0.95, 3.35); this.place('dolev', kn[0], gy(kn[0], kn[1]), kn[1], ang(qs(FIRE[0], FIRE[1])[0] - kn[0], qs(FIRE[0], FIRE[1])[1] - kn[1]), 'kneel');
    const S0 = qs(-6.2, 12.6), YW = ang(SP[0] - S0[0], SP[1] - S0[1]), g0 = this.place('gefen', S0[0], gy(S0[0], S0[1]), S0[1], YW, 'idle'); this.bandage();
    const CUPS = ['erez', 'hadar', 'nehorai', 'yoav'], turns = CUPS.slice(), glass = {}; for (const id of CUPS) glass[id] = this.hold8(id, this.prop8(['glass', 'coffee'], 0, 0, 0, { parent: null, shadow: false }), { up: -0.045 });
    let ph = 0, w = null, aim = null, ringT = 0, tt = 0, live = 0, lastS = -1, near9 = null, sipper = null, rt = 3, drv = null, hung = false; const THREE_ = new T3.Vector3();
    const sips = id => { const r = this.rig(id); if (!r) return; this.pose(id, 'sip', 1); if (r.c7) r.c7.t0 = 0.2 - (this.rigT % 5.6); }, round = dt => { rt -= dt; if (rt > 0) return; if (sipper) { this.pose(sipper, 'sitLow', 0.35); sipper = null; rt = 1.8 + Math.random() * 2.6; } else { sipper = turns.shift(); turns.push(sipper); sips(sipper); rt = 2.9; } };
    const look = (id, k) => { const r = this.rig('gefen'); if (!r || !r.lookAt) return; try { if (!id) { r.lookAt(null, 0); return; } const q = at3(id); r.lookAt(THREE_.set(q.x, y0 + 1.1, q.z).clone(), k === undefined ? 0.85 : k); } catch (e) {} };
    // the drive in his left hand; the phone in his right
    const phoneUp = on => { const r = this.rig('gefen'); if (!r) return; if (on) this.reach8('gefen', -0.06, 0.86, 0.44); else r.reach = undefined; try { if (r.setPhone) r.setPhone(on); if (r.lookAt) { if (on) { const q = at3('gefen'); r.lookAt(new T3.Vector3(q.x + Math.sin(q.h) * 0.5, y0 + 0.8, q.z + Math.cos(q.h) * 0.5), 0.8); } else r.lookAt(null, 0); } } catch (e) {} }; this.onLeave(() => { phoneUp(false); this.phone(null); });
    const V = (a, b, h, la, lb, lh, f) => { const p = qs(a, b), l = qs(la, lb); this.cam([p[0], Math.max(y0 + h, gy(p[0], p[1]) + 0.35), p[1]], [l[0], y0 + lh, l[1]], f); }, VT = (a, b, h, la, lb, lh, f, d) => { const p = qs(a, b), l = qs(la, lb); this.camTo([p[0], Math.max(y0 + h, gy(p[0], p[1]) + 0.35), p[1]], [l[0], y0 + lh, l[1]], f, d); };
    const solid = (x, z) => { for (const c of CR) { const s = Math.sin(c.h), k = Math.cos(c.h), dx = x - c.x, dz = z - c.z; if (Math.abs(dx * s + dz * k) < (c.L || 2.4) + 0.25 && Math.abs(dx * k - dz * s) < 1.3) return true; } const f = qs(FIRE[0], FIRE[1]); if (hyp(x - f[0], z - f[1]) < 0.75) return true; for (const id of ['hadar', 'yoav', 'nehorai', 'dolev']) { const q = at3(id); if (hyp(x - q.x, z - q.z) < 0.5) return true; } const c = qs(CRATE[0], CRATE[1]); return hyp(x - c[0], z - c[1]) < 0.5 || hyp(x - SP[0], z - SP[1]) > 40; };
    /* ---- on foot to the couch */
    const play = () => {
      if (run !== this.run || ph) return; ph = 1; this.skipFn = null; this.cutLines(); this.cine(false); w = this.walk8({ x: S0[0], z: S0[1], yaw: YW, rig: g0 }); w.pitch = -0.05; w.wall = solid; this.fadeIn(0.35); this.obj('c8_o7', ['c8_o7a']); this.tip7('c8_h_spot', 8); this.lines([1.4, ['hadar', 'c8_7_h1', { bark: true }], 1.6, ['ido', 'c8_7_i1', { bark: true }]]);
    };
    const sit = () => {
      if (ph !== 1 || run !== this.run) return; ph = 2; this.btns(null); this.label(0, null); this.tipLine(''); this.obj(null); w.off = true; this.cut(() => {
        this.walk = null; this.camFn = null; this.cutLines(); this.lateClear(); C.sit('gefen', 'sitLow', 0.45); C.sit('dolev', 'sitLow', 0.5); drv = this.hold8('gefen', this.prop8('drive', 0, 0, 0, { parent: null, s: 1.15 }), { left: true, up: 0.01, out: 0.05 }); this.time('dawn', 38); this.music('il_home', 1.1); this.fadeIn(0.45); this.sfx('robeRustle', { vol: 0.4 }); this.lookOn(true); this.sticks = true;
        const a = aim = { yaw: HV, pitch: -0.02, y0: HV - 1.15, y1: HV + 1.15, p0: -0.35, p1: 0.4, rate: 0.9 }, q = at3('gefen'); this.camFn = (dt, c) => { const cp = Math.cos(a.pitch), dx = Math.sin(a.yaw) * cp, dy = Math.sin(a.pitch), dz = Math.cos(a.yaw) * cp, ex = q.x - dx * 3.0 - Math.cos(a.yaw) * 0.5, ez = q.z - dz * 3.0 + Math.sin(a.yaw) * 0.5; this.putCam(c, [ex, Math.max(y0 + 1.75 - dy * 3.0, gy(ex, ez) + 0.5), ez], [q.x + dx * 9, y0 + 1.25 + dy * 9, q.z + dz * 9], 54); };
        this.at(this.k(6.5), ring); }, 0.4);
    };
    /* ---- the phone rings, as long as it takes */
    const ring = () => { if (ph !== 2 || run !== this.run) return; ph = 3; ringT = 0; this.vicPhone8('ring', tt); this.obj('c8_o7', ['c8_o7b']); this.btns([{ id: 'ans', label: 'c8_b_ans', keys: ['KeyE'], fn: answer }], true); };
    const answer = () => {
      if (ph !== 3 || run !== this.run) return; ph = 4; live = 0; lastS = -1; this.btns(null); this.obj(null); this.sfx('ui'); this.sfx('robeRustle', { vol: 0.4 }); if (sipper) { this.pose(sipper, 'sitLow', 0.35); sipper = null; } this.lookOn(false); this.sticks = false; this.camFn = null; aim = null; this.cine(true); this.vicPhone8('live', 0); phoneUp(true); this.music('il_home', 0.5);
      V(0.95, 2.35, 1.12, -0.02, 0, 0.98, 34); VT(0.75, 2.0, 1.12, 0, 0, 1.0, 32, 9); this.skipFn = () => { this.cutLines(); hang(true); };
      this.lines([0.7, ['victor', 'c8_7_v1', RD], ['gefen', 'c8_7_g1'], () => { V(-0.62, -1.15, 1.42, 0.35, 3.4, 0.7, 48); VT(-0.5, -1.0, 1.4, 0.3, 3.4, 0.72, 46, 5); }, ['victor', 'c8_7_v2', RD],
        () => { V(-0.7, 2.1, 1.05, 0.02, 0, 1.0, 30); VT(-0.55, 1.7, 1.05, 0.02, 0, 1.02, 27, 6); this.music(null); }, 0.5, ['gefen', 'c8_7_g2'],
        // nobody drinks, nobody moves
        () => { V(1.7, 2.5, 1.2, 0.6, 0, 1.0, 34); VT(1.2, 2.45, 1.2, -0.7, 0.2, 1.0, 34, 2.7); }, { hold: 2.7 }, () => { V(-0.62, -1.15, 1.42, 0.35, 3.4, 0.7, 44); }, ['victor', 'c8_7_v3', RD],
        () => { V(0.5, 1.75, 1.08, 0, 0, 1.02, 30); }, ['gefen', 'c8_7_g3'], () => { this.rig('gefen').reach = { x: -0.1, y: 0.7, z: 0.4 }; look('yoav'); V(-1.5, 2.2, 1.15, 0.7, 0.3, 0.98, 40); VT(-1.1, 2.6, 1.2, 1.1, 0.6, 0.95, 40, 2.4); }, { hold: 1.2 }, () => look('hadar'), { hold: 1.1 },
        () => { look('dolev', 0.4); V(0.25, 1.65, 1.08, 0, 0, 1.03, 28); this.music('il_home', 1.4); }, ['gefen', 'c8_7_g4'],
        () => { this.skipFn = () => hang(true); ph = 5; this.obj('c8_o7', ['c8_o7c']); this.btns([{ id: 'hang', label: 'c8_b_hang', keys: ['KeyE'], fn: () => hang() }], true); this.at(this.k(6), () => hang()); }]);
    };
    /* ---- he hangs up on him */
    const hang = quick => {
      if (hung || run !== this.run || ph < 4) return; hung = true; ph = 6; this.cutLines(); this.btns(null); this.obj(null); this.skipFn = null; this.sfx('phoneHangup', { vol: 0.8 }); this.vicPhone8('end', live); phoneUp(false); this.pose('gefen', 'sitLow', 0.5); this.at(1.1, () => this.phone(null)); const all = ['gefen', 'erez', 'ido', 'yoav', 'hadar', 'nehorai', 'dolev'];
      this.music('il_home', 1.8); if (quick) { this.cut(passed, 0.4); return; } this.skipFn = () => { this.cutLines(); this.cut(passed, 0.35); };
      this.lines([1.0, () => { V(0.35, 2.3, 1.12, -0.6, 0, 0.98, 34); this.pose('erez', 'talk', 0.5); }, ['erez', 'c8_7_e1'], () => { this.pose('erez', 'sitLow', 0.4); V(0.6, 1.9, 1.05, 0.02, 0, 0.98, 32); VT(0.5, 1.6, 1.0, 0.1, 0, 0.9, 30, 4); this.pose('gefen', 'talk', 0.35); }, ['gefen', 'c8_7_g5'],
        () => { this.pose('gefen', 'sitLow', 0.4); V(0.4, 4.2, 1.15, 2.7, 2.85, 0.9, 36); this.pose('dolev', 'talk', 0.6); }, 0.3, ['dolev', 'c8_7_d1'], () => { this.pose('dolev', 'sitLow', 0.9); V(-0.3, 6.6, 1.7, 0, 0.9, 0.8, 50); VT(-0.2, 7.2, 1.9, 0, 0.9, 0.8, 50, 4); for (const id of all) if (id !== 'dolev') this.pose(id, 'laugh', 1); this.sfx('laughCrew', { vol: 0.75 }); }, ['off', 'c8_7_all', { name: this.nameOf('gefen') + ' · ' + this.nameOf('erez') + ' · ' + this.nameOf('ido') + ' · ' + this.nameOf('yoav') + ' · ' + this.nameOf('hadar') + ' · ' + this.nameOf('nehorai') }], 1.2, () => passed()]);
    };
    /* ---- the camera draws back over the couch; the words; then he is free */
    const passed = () => {
      if (ph === 7 || run !== this.run) return; ph = 7; this.skipFn = null; this.finish8(); this.phone(null); this.cine(true); this.fadeIn(0.4); phoneUp(false); for (const id of ['gefen', 'erez', 'ido', 'yoav', 'hadar', 'nehorai', 'dolev']) this.pose(id, 'sitLow', id === 'yoav' ? 0.05 : 0.35); this.time('dawn', 0.1); this.music('il_home', 2.4);
      V(0.5, -2.9, 1.75, 0.1, 9, 0.75, 50); VT(0.6, -20.5, 9.6, 0.1, 14, -1.2, 46, 8.5); const end = () => { if (ph !== 7 || run !== this.run) return; ph = 8; this.skipFn = null; this.pass8(false); this.res8(); };
      this.at(this.k(1.6), () => { this.pass8(true); this.sfx('missionComplete'); }); this.at(this.k(8.2), end); this.skipFn = end;
    };
    this.sceneTick = dt => {
      tt += dt; this.rigsTick(dt); this.movesTick(dt); this.heldTick8(); C.tick(dt); if (aim) this.aimTick(dt, aim); if (ph < 4) round(dt); if (glass.dolev) glass.dolev.tick && 0;
      if (ph === 1 && w && !w.off) { this.foot8(w); const d = hyp(w.x - SP[0], w.z - SP[1]), n = d < 1.9; this.label(0, n ? null : this.toScreen(SP[0], y0 + 1.35, SP[1]), '◆', '#ffc94a'); if (n !== near9) { near9 = n; this.btns(n ? [{ id: 'sit', text: t(Input.touchMode ? 'c8_b_sitT' : 'c8_b_sit'), keys: ['KeyE'], noKbd: true, fn: sit }] : null, true); } if (this.T.bot) { const p = qs(-1.0, 1.0), e = hyp(p[0] - w.x, p[1] - w.z), v = 3.2 * dt; if (e > 0.4) { w.x += (p[0] - w.x) / e * v; w.z += (p[1] - w.z) / e * v; w.y = gy(w.x, w.z); } else sit(); } }
      if (ph === 3) { ringT -= dt; if (ringT <= 0) { ringT = 2.9; this.sfx('phoneRing', { vol: 0.9 }); } if (Math.floor(tt * 3) !== lastS) { lastS = Math.floor(tt * 3); this.vicPhone8('ring', tt); } if (this.T.bot && ringT < 1) answer(); }
      if (ph === 4 || ph === 5) { live += dt; if (Math.floor(live) !== lastS) { lastS = Math.floor(live); this.vicPhone8('live', live); } }
    };
    // the first shot: the embers, the couch, the edge of the sky
    this.cine(true); this.amb8(0.35, { wind: 0.35, birds: 0.55, crickets: 0.15 }); this.music('il_home', 0.5); V(-3.4, -4.2, 1.5, 0.6, 7, 1.0, 48); VT(-2.2, -4.6, 1.75, 0.5, 8, 1.15, 48, 6.5); this.fadeIn(1.2); this.card8(7, 4.6); this.skipFn = () => this.cut(play, 0.3); this.at(this.k(5.6), () => { if (!ph) this.cut(play, 0.35); });
    this.winFn = () => { if (ph === 0) play(); else if (ph === 1) sit(); else if (ph === 2) ring(); else if (ph === 3) answer(); else if (ph < 6) hang(); else passed(); }; this.test = { play, sit, ring, answer, hang, passed, V, VT, C, get ph() { return ph; }, get w() { return w; } }; this.info = () => ({ ph, x: w ? +w.x.toFixed(1) : 0, z: w ? +w.z.toFixed(1) : 0, live: +live.toFixed(1), done: this.isDone(8) });
  });

  /* ============================================================================================ what opens now */
  S.res8 = function () {
    const H = this.H, b = this.base(), run = this.run; if (!H) return; if (this.css7w) this.css7w(); const old = document.getElementById('hresults'); if (old) old.remove(); let bz = 0; try { for (const k in b.biz || {}) if (b.biz[k]) bz++; } catch (e) {}
    const el = document.createElement('section'); el.id = 'hresults'; el.className = 'screen c7-res'; el.style.zIndex = 9; const L = this.rides7 ? this.rides7(b).length : 1;
    const rows = [[t('c8_e_r1'), t('c8_e_r1v')], [t('c8_e_r2'), t('c8_e_r2v')], [t('c8_e_r3'), t('c8_e_r3v', { n: Object.keys(S.CARS8).length })], [t('c8_e_r4'), t('c8_e_r4v')], [t('c8_e_r5'), t('c8_e_r5v', { n: (S.JOBS8 || []).length || '' })], [t('c8_e_r6'), t('c8_e_r6v')], [t('c8_e_r7'), t('c8_e_r7v')], [t('c8_e_r8'), t('c8_e_r8v', { c: this.ltr(money(b.cash)) })], L || bz ? [t('c8_e_r9'), t('c8_e_r9v', { n: L, b: bz })] : null, [t('c8_e_r10'), t('c8_e_r10v')]].filter(Boolean);
    el.innerHTML = `<div class="c7-bg"></div><div class="panel"><span class="c7-pass">${t('c8_pass1')}</span><h2>${t('c8_pass2')}</h2><p>${t('c8_e_s')}</p><div class="statlist">${rows.map(r => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div><button class="btn big" type="button" data-a="world">${t('c8_e_go')}</button><button class="btn" type="button" data-a="menu">${t('c8_e_menu')}</button></div>`;
    H.stage.appendChild(el); this.tipLine(''); this.clearHud(); this.btns(null); if (this.$) this.$.card.classList.remove('on');
    const go = () => { if (!el.isConnected || run !== this.run) return; el.remove(); this.from8 = 'spot'; this.cut(() => this.go('h_free'), 0.4); };
    el.querySelector('[data-a=menu]').addEventListener('click', () => { el.remove(); H.quit(); }); el.querySelector('[data-a=world]').addEventListener('click', go);
    this.onLeave(() => { if (el.isConnected) el.remove(); }); setTimeout(() => { const bt = el.querySelector('[data-a=world]'); if (bt && el.isConnected) { try { bt.focus({ preventScroll: true }); } catch (e) {} } }, 60); this.winFn = go; if (this.T.bot) this.at(this.k(4), go);
  };
})();
