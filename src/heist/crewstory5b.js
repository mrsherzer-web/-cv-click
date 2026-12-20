/* Chapter 5 "PREMIERE", scenes 04-06 (src/heist/crewstory5b.js), mixed into HCrewStory5.
   carpet  Dolev on the red carpet: three actions, each a timing press, pull every lens to him (two misses: he is dragged out)
   booth   black and white: Nehorai at the monitors picks the old hall by the tear in its screen
   sets    only when Dolev was exposed early: Hadar's long way round through the plywood sets
   hall    the old hall in the dark, at seat height: Sunny taps a coin (a sound in space + a flash on the seat back); the usher's torch
   stage   the new hall: Gefen's choice. No default, no countdown.
   escape  A: lose the police in the city streets.  B: camera cars between the sets, Ido calls which street is real.
   villa   the balcony at night: Titan, the glove, the far roof; control comes back; the results; world = the open city afterwards */
(function () {
  'use strict';
  const S5 = window.HCrewStory5; if (!S5) return;
  const clamp = S5.clamp, lerp = S5.lerp, PI = Math.PI;
  const CZ = -1460, CX0 = -302, CX1 = -240;            // the carpet lies on the boulevard, west of Dolev's marker
  const HILL = { x: 620, z: -1560 };                   // where the road climbs to the villa
  const VIL = { x: 140, z: -2050 };                    // the balcony, high over the city
  const tri = k => { k = ((k % 2) + 2) % 2; return k < 1 ? k : 2 - k; };
  const ls = { set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };

  Object.assign(S5, {
    /* ======================================================================= 04: the red carpet */
    carpet() {
      const W = this.useMap('dusk'); if (!W) return; const F = this.save.flags, run = this.run;
      this.time('night', 200); this.music('lounge', 0.7); this.amb(0.5, { la: 0.6, night: 0.5 });
      this.card(4, 4.5); this.fadeIn(1.0); F.exposed = false;
      const mid = (CX0 + CX1) / 2, len = CX1 - CX0, gold = this.mat('#d9b24a', { metal: 0.8, rough: 0.3 });
      this.box(len, 0.05, 4.4, '#a3121c', mid, 0.02, CZ, { rough: 0.95, shadow: false });
      for (let x = CX0; x <= CX1; x += 5) for (const sz of [-1, 1]) this.cyl(0.05, 1.0, 0, x, 0, CZ + sz * 2.5, { mat: gold, seg: 8 });
      for (const sz of [-1, 1]) this.box(len, 0.05, 0.05, '#7a0f18', mid, 0.9, CZ + sz * 2.5, { shadow: false });
      this.sign(t('c5_poster'), 13, 2.1, CX0 - 1.5, 6.3, CZ, { ry: PI / 2, bg: '#2a1020', fg: '#ffd98a', frame: true }); for (const sz of [-1, 1]) this.cyl(0.14, 7.4, '#1b1820', CX0 - 1.75, 0, CZ + sz * 6.3, { seg: 8 }); this.box(0.3, 2.4, 13.2, '#17131f', CX0 - 1.72, 5.1, CZ);
      for (let i = 0; i < 4; i++) this.lamp(0xffd9a0, 1.5, 30, CX0 + 8 + i * 15, 6.5, CZ - 4);
      // the press wall at the west end, the Director's car on the south kerb
      this.box(0.3, 3.4, 9, '#17131f', CX0 - 1.6, 0, CZ); this.sign(t('c5_title'), 8.4, 2.4, CX0 - 1.42, 1.9, CZ, { ry: PI / 2, bg: '#17131f', fg: '#ffd98a', frame: true });
      this.veh('lowrider', '#0d0d10', -263, CZ + 5.4, PI / 2, { seed: 7, lights: false });
      const van = this.veh('van', '#c9b88e', CX1 + 10, CZ + 1.4, -PI / 2, { seed: 3 }); try { van.setDamage(0.18); } catch (e) {}
      // the photographers behind the ropes, the group at the wall, the reporter
      const lens = []; for (let i = 0; i < 8; i++) { const sz = i % 2 ? -1 : 1, x = CX0 + 9 + i * 6.3, z = CZ + sz * 3.5, r = this.put('guest' + i, x, 0, z, sz > 0 ? PI : 0, i % 3 ? 'idle' : 'point'); if (r) lens.push({ r, x, z, h0: sz > 0 ? PI : 0 }); }
      this.put('guest8', CX0 + 1.2, 0, CZ - 1.3, PI / 2, 'cheer'); this.put('guest9', CX0 + 1.2, 0, CZ + 1.3, PI / 2, 'idle'); this.put('staff0', -277, 0, CZ - 1.7, 0.3, 'idle'); this.put('staff1', CX1 + 3.2, 0, CZ - 2.2, -PI / 2, 'guard');
      const D = this.put('dolev', CX1 + 7.6, 0, CZ + 0.2, -PI / 2, 'idle'), cas = this.box(0.42, 0.42, 0.12, '#8f969e', 0.34, 0.72, 0.05, { parent: D.group, metal: 0.7, rough: 0.35 });
      this.onLeave(() => { try { D.group.remove(cas); cas.geometry.dispose(); cas.material.dispose(); } catch (e) {} });
      this.put('gefen', CX1 + 8.6, 0, CZ - 1.0, PI * 0.75, 'idle'); this.put('nehorai', CX1 + 9.8, 0, CZ - 2.2, PI, 'idle'); this.put('hadar', CX1 + 11, 0, CZ - 2.0, PI, 'idle');
      const spots = [{ id: 'pose', x: -263, z: CZ + 1.7, label: 'c5_b_pose', line: 'c5_c2', h: 0 }, { id: 'talk', x: -276.4, z: CZ - 0.6, label: 'c5_b_talk', line: 'c5_c1', h: PI }, { id: 'bomb', x: CX0 + 2.6, z: CZ, label: 'c5_b_bomb', line: 'c5_c3', h: PI / 2 }];
      let w = null, lensK = 0, sus = 0, phase = 'intro', cur = null, barT = 0, near = null, over = false, tt = 0, flashT = 0;
      const fx = () => { try { return HLAKit.fx(W.scene); } catch (e) { return null; } };
      const flash = n => { const f = fx(); if (!f) return; for (let i = 0; i < n; i++) { const p = lens[(Math.random() * lens.length) | 0]; if (p) f.flash(p.x, 1.6, p.z, { color: 0xffffff, power: 1.6, life: 0.09 }); } };
      const hud = () => { this.chip('lens', t('c5_lens'), null, '#ffd98a', lensK); this.chip('sus', t('c5_sus'), this.ltr(sus + ' / 2'), sus ? '#ff6b5c' : '#fff', null, sus > 0); };
      const setBtn = () => {
        if (phase === 'bar') this.btns([{ id: 'now', label: 'c5_b_now', keys: ['Space', 'KeyE', 'Enter'], fn: press }]);
        else if (phase === 'walk' && near) this.btns([{ id: 'act', label: near.label, keys: ['Space', 'KeyE', 'Enter'], fn: act }]); else this.btns(null);
      };
      const toBooth = () => { this.at(this.k(1.4), () => { if (run === this.run) this.cut(() => this.go('booth'), 0.5); }); };
      const exposed = () => {
        over = true; phase = 'out'; F.exposed = true; this.persist(); this.btns(null); this.barHide(); this.labelsOff(); this.tipLine(''); this.music('la_fight', 0.6); this.cine(true); if (w) w.off = true;
        const g = D.group; this.put('staff1', g.position.x + 0.9, 0, g.position.z + 0.3, -PI / 2, 'guard'); this.put('staff2', g.position.x - 0.9, 0, g.position.z - 0.3, PI / 2, 'guard'); this.pose('dolev', 'handsUp');
        this.camFn = null; this.walk = null; this.cam([g.position.x + 4.5, 1.7, g.position.z + 4], [g.position.x, 1.3, g.position.z], 40);
        this.lines([['dolev', 'c5_c4'], 0.3], () => { this.walkTo('dolev', CX1 + 8, CZ - 6, 2.4, 'walk'); toBooth(); });
      };
      const press = () => {
        if (phase !== 'bar' || !cur) return; const k = tri(barT), hit = Math.abs(k - 0.5) < cur.zone / 2; this.barHide(); this.tipLine('');
        if (hit) {
          cur.done = true; lensK = clamp(lensK + 1 / 3, 0, 1); this.sfx('cashRiffle'); this.sfx('checkpoint'); flash(10); flashT = 1.6; this.pose('dolev', cur.id === 'pose' ? 'lean' : cur.id === 'talk' ? 'point' : 'cheer'); D.group.rotation.y = cur.h;
          const d = this.say('dolev', cur.line), all = spots.every(s => s.done); hud();
          if (all) {   // every lens is on him: the picture goes black and white, and the booth takes over
            over = true; phase = 'done'; this.btns(null); this.labelsOff(); this.at(Math.min(1.2, d * 0.4), () => { if (run === this.run) this.bw(true); }); this.at(Math.max(1.6, d + 0.3), () => { if (run === this.run) this.cut(() => this.go('booth'), 0.5); });
          } else { phase = 'cheer'; this.btns(null); this.at(Math.min(2.6, Math.max(1.2, d * 0.7)), () => { if (run !== this.run || over) return; phase = 'walk'; cur = null; near = null; w.off = false; this.pose('dolev', 'idle'); setBtn(); }); }
        } else {
          sus++; this.sfx('hitMetal'); hud(); cur.miss = (cur.miss || 0) + 1;
          if (sus >= 2) { exposed(); return; }
          phase = 'walk'; cur = null; near = null; w.off = false; setBtn();
        }
      };
      const act = () => { if (phase !== 'walk' || !near || near.done) return; cur = near; cur.zone = 0.24 - 0.03 * spots.filter(s => s.done).length; phase = 'bar'; barT = 0.1; w.off = true; this.barShow(0.5 - cur.zone / 2, 0.5 + cur.zone / 2); this.tipLine(t('c5_h_time')); setBtn(); };
      const control = () => {
        this.skipFn = null; if (phase !== 'intro') return; phase = 'walk'; this.cine(false);
        for (const id of ['gefen', 'nehorai', 'hadar']) { const r = this.rig(id); if (r && r.group.parent) r.group.parent.remove(r.group); if (r) r.c5 = null; }
        D.group.position.set(CX1 + 5, 0, CZ); this.pose('dolev', 'idle');
        w = this.walker({ rig: D, x: CX1 + 5, z: CZ, y: 0, yaw: -PI / 2, eye: 1.45, dist: 5.4, fov: 55, speed: 3.3, pitch: -0.12, bounds: { x0: CX0 + 1.2, x1: CX1 + 7, z0: CZ - 1.9, z1: CZ + 1.9 } });
        this.obj('c5_o8', ['c5_o8a']); this.tipLine(t(Input.touchMode ? 'c5_h_walkT' : 'c5_h_walk')); hud();
      };
      // the hand-over by the van: the card goes back to Gefen, the three go round to the staff entrance
      this.cine(true); this.cam([CX1 + 3.5, 1.6, CZ + 3.2], [CX1 + 8.2, 1.4, CZ - 0.4], 40); this.camTo([CX1 + 4.5, 1.6, CZ + 2.4], [CX1 + 8.2, 1.4, CZ - 0.4], 36, 4);
      this.skipFn = () => { this.cutLines(); this.moves = []; control(); };
      this.lines([0.8, () => { this.pose('dolev', 'point'); D.group.rotation.y = 0.9; this.sfx('click'); }, ['dolev', 'c5_c0'], () => this.pose('dolev', 'idle'), ['gefen', 'c5_c0b'],
        () => { this.walkTo('gefen', CX1 + 9, CZ - 12, 2.6, 'walk'); this.walkTo('nehorai', CX1 + 10.5, CZ - 13, 2.8, 'walk'); this.walkTo('hadar', CX1 + 12, CZ - 12.5, 3.0, 'walk'); this.camTo([CX1 + 12, 2.2, CZ + 0.4], [CX1 - 6, 1.2, CZ], 50, 2.2); }, 2.3], () => control());
      this.sceneTick = dt => {
        tt += dt; this.rigsTick(dt); this.movesTick(dt);
        if (flashT > 0) { flashT -= dt; if (Math.random() < dt * 14) flash(1); } else if (Math.random() < dt * (0.6 + lensK * 2.4)) flash(1);
        // the lenses turn to Dolev as the meter fills
        const dg = D.group.position; for (let i = 0; i < lens.length; i++) { const p = lens[i], want = i < Math.round(lensK * lens.length) ? Math.atan2(dg.x - p.x, dg.z - p.z) : p.h0; let d = want - p.r.group.rotation.y; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; p.r.group.rotation.y += d * Math.min(1, dt * 3); }
        if (over || phase === 'intro') return;
        if (phase === 'walk') {
          let n = null; for (const s of spots) if (!s.done && Math.hypot(w.x - s.x, w.z - s.z) < 3.3) n = s; if (n !== near) { near = n; setBtn(); }
          for (let i = 0; i < spots.length; i++) { const s = spots[i]; this.label(i, s.done ? null : this.toScreen(s.x, 2.5, s.z), t(s.label), '#ffd98a'); }
          if (this.T.bot) { const s = spots.find(q => !q.done); if (s) { const dx = s.x - w.x, dz = s.z - w.z, l = Math.hypot(dx, dz); if (l > 1.5) { w.x += dx / l * 9 * dt; w.z += dz / l * 9 * dt; D.group.position.set(w.x, 0, w.z); } else if (near === s) act(); } }
        } else if (phase === 'bar') {
          barT += dt * (0.85 + 0.22 * spots.filter(s => s.done).length + 0.2 * (cur.miss || 0)); this.barSet(tri(barT));
          if (this.T.bot && Math.abs(tri(barT) - 0.5) < 0.04) press();
        }
      };
      const win = () => { this.winFn = win; if (phase === 'intro') { if (this.skipFn) { const f = this.skipFn; this.skipFn = null; f(); } return; } if (over) return; for (const s of spots) s.done = true; lensK = 1; over = true; phase = 'done'; this.btns(null); this.barHide(); this.labelsOff(); this.bw(true); toBooth(); };
      this.winFn = win; this.T_expose = () => { if (!over && phase !== 'intro') { sus = 2; exposed(); } }; this.T_miss = () => { if (phase === 'walk' && near) { act(); barT = 0.02; press(); } };
      this.info = () => ({ phase, lens: Math.round(lensK * 100) / 100, sus, near: near && near.id, done: spots.filter(s => s.done).map(s => s.id), x: w ? Math.round(w.x) : null });
    },

    /* ======================================================================= 04b: the booth (black and white) */
    booth() {
      const F = this.save.flags, run = this.run;
      this.useRoom({ bg: 0x030304, amb: 0.28, sun: 0.08, exposure: 1.1, grade: 0.4 }); this.bw(true);
      this.music('stealth', 0.5); this.amb(0.1, {}); this.fadeIn(0.6);
      this.box(6, 0.1, 5, '#1b1b1e', 0, -0.1, 0); this.box(6, 3, 0.2, '#222226', 0, 0, -2.3); this.box(0.2, 3, 5, '#1f1f22', -3, 0, 0); this.box(0.2, 3, 5, '#1f1f22', 3, 0, 0);
      this.box(3.6, 0.5, 0.7, '#2c2824', 0, 0, -1.6); this.box(0.9, 0.5, 0.6, '#3a3d42', 2.1, 0.9, 0.2, { metal: 0.5, rough: 0.5 }); this.cyl(0.32, 0.06, '#7d8791', 2.1, 1.7, 0.2, { rz: PI / 2, metal: 0.7, rough: 0.3 });
      // four halls on four monitors; the old hall is the one whose screen is torn where the call showed it
      const halls = [{ lit: true }, { old: true, tear: 3 }, { old: true, tear: 1 }, { old: true }], pos = [[-0.86, 2.05], [0.86, 2.05], [-0.86, 1.08], [0.86, 1.08]], mons = [];
      for (let i = 0; i < 4; i++) { const tx = this.tex(300, 188, (c, w, h) => this.hallPic(c, w, h, Object.assign({ label: t('c5_hall') + ' ' + (i + 1) }, halls[i]))); mons.push(this.pic(1.5, 0.94, tx, pos[i][0], pos[i][1], -2.17)); this.box(1.6, 1.04, 0.06, '#0c0c0e', pos[i][0], pos[i][1] - 0.52, -2.21); }
      const live = this.tex(300, 188, c => { c.fillStyle = '#111'; c.fillRect(0, 0, 300, 188); }); this.pic(1.25, 0.78, live, -2.2, 1.5, -1.3, { ry: 0.75 });
      const T3 = this.H.T, frame = new T3.Group(); this.own(frame); const fm = this.mat('#fff', { emissive: '#ffffff', glow: 1.5 });
      for (const [w2, h2, x, y] of [[1.66, 0.04, 0, 0.5], [1.66, 0.04, 0, -0.5], [0.04, 1.04, 0.81, 0], [0.04, 1.04, -0.81, 0]]) this.box(w2, h2, 0.03, 0, x, y - h2 / 2, 0, { mat: fm, parent: frame });
      this.lamp(0xdfe6ff, 0.7, 6, 0, 2.6, 0.4);
      let sel = 0, tt = 0, done = false, botN = -1; const tried = {};
      const look = () => { frame.position.set(pos[sel][0], pos[sel][1], -2.14); this.camTo([pos[sel][0] * 0.25, 1.5, 1.3], [pos[sel][0], pos[sel][1], -2.17], 50, 0.45); };
      const mv = d => { if (done) return; sel = (sel + d + 4) % 4; this.sfx('click'); look(); };
      const pick = () => {
        if (done) return;
        if (halls[sel].tear === 1) { done = true; this.btns(null); this.sfx('checkpoint'); this.say('nehorai', 'c5_e3', { radio: true }); this.phone(null); this.at(this.k(2.6), () => { if (run === this.run) this.cut(() => this.go(F.exposed ? 'sets' : 'hall'), 0.5); }); }
        else { this.sfx('hitMetal'); if (!tried[sel]) { tried[sel] = true; mons[sel].material.color.setScalar(0.35); } this.say('nehorai', 'c5_e2', { radio: true }); }
      };
      this.cam([0, 1.5, 1.9], [0, 1.55, -2.17], 58); look();
      this.obj('c5_o9', ['c5_o9a']); this.tipLine(t(Input.touchMode ? 'c5_h_pickT' : 'c5_h_pick'));
      this.btns([{ id: 'prev', text: '◀', keys: ['ArrowLeft', 'KeyA', 'ArrowUp', 'KeyW'], fn: () => mv(-1), noKbd: true }, { id: 'this', label: 'c5_b_this', keys: ['Space', 'Enter', 'KeyE'], fn: pick }, { id: 'next', text: '▶', keys: ['ArrowRight', 'KeyD', 'ArrowDown', 'KeyS'], fn: () => mv(1), noKbd: true }], true);
      // what the call showed: Sunny in seat 12, the tear behind her
      this.phone((c, w, h) => this.hallPic(c, w, h, { old: true, tear: 1, sunny: true }), t('c5_call') + ' · ' + t('c5_seat'));
      this.at(this.k(0.5), () => { if (run === this.run) this.say('nehorai', 'c5_e1', { radio: true }); });
      this.sceneTick = dt => {
        tt += dt; const c = live.ctx;   // the live feed: Dolev on the carpet, the flashes
        c.fillStyle = '#16131a'; c.fillRect(0, 0, 300, 188); c.fillStyle = '#5a0c12'; c.fillRect(0, 130, 300, 58); c.fillStyle = '#d9a67e'; c.beginPath(); c.arc(150 + Math.sin(tt * 1.3) * 6, 70, 17, 0, 7); c.fill(); c.fillStyle = '#e8e4da'; c.fillRect(126 + Math.sin(tt * 1.3) * 6, 88, 48, 62);
        if (F.exposed) { c.fillStyle = '#222'; c.fillRect(90, 80, 26, 80); c.fillRect(186, 80, 26, 80); } else for (let i = 0; i < 3; i++) if (Math.random() < 0.25) { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(Math.random() * 300, 110 + Math.random() * 60, 9 + Math.random() * 12, 0, 7); c.fill(); }
        c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(0, 162, 300, 26); c.fillStyle = '#ff5a4a'; c.font = '700 15px ui-monospace,monospace'; c.textAlign = 'center'; c.fillText(t('c5_live'), 150, 180); live.needsUpdate = true;
        if (this.T.bot && !done && tt > 0.6) { if (halls[sel].tear === 1) pick(); else if (((tt * 4) | 0) !== botN) { botN = (tt * 4) | 0; mv(1); } }
      };
      const win = () => { this.winFn = win; if (!done) { sel = 2; look(); pick(); } }; this.winFn = win;
      this.info = () => ({ sel, done });
    },

    /* ======================================================================= 04c: the long way round (Dolev exposed early) */
    sets() {
      const run = this.run;
      this.bw(false); this.useRoom({ bg: 0x080a10, amb: 0.5, sun: 0.35, sky: 0x8a94b4, fog: [0x080a10, 18, 70], exposure: 1.0 });
      this.music('stealth', 0.8); this.amb(0.2, { night: 1 }); this.fadeIn(0.7);
      this.box(30, 0.1, 60, '#2c2a28', 14, -0.1, 28, { shadow: false });
      const ply = this.mat('#b99a6b', { rough: 0.95 }), blocks = [];
      const flat = (x0, z, x1, paint) => {
        this.box(x1 - x0, 4.6, 0.25, 0, (x0 + x1) / 2, 0, z, { mat: ply }); blocks.push({ x0: x0 - 0.1, x1: x1 + 0.1, z0: z - 0.22, z1: z + 0.22 });
        const tx = this.tex(256, 128, (c, W2, H2) => { const g = c.createLinearGradient(0, 0, 0, H2); g.addColorStop(0, paint[0]); g.addColorStop(1, paint[1]); c.fillStyle = g; c.fillRect(0, 0, W2, H2); c.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i < 7; i++) c.fillRect(i * 38 + 4, H2 - 40 - (i * 37 % 50), 30, 90); c.fillStyle = 'rgba(255,220,140,.8)'; for (let i = 0; i < 40; i++) c.fillRect((i * 53) % 250, H2 - 20 - (i * 29 % 70), 3, 4); });
        this.pic(x1 - x0 - 0.3, 4.2, tx, (x0 + x1) / 2, 2.3, z - 0.14, { ry: PI, lit: false });
      };
      flat(0, 10, 20, ['#27324f', '#c7784a']); flat(8, 20, 28, ['#3a2a4a', '#e0a060']); flat(0, 30, 20, ['#1c2a3a', '#7a9ab0']); flat(8, 40, 28, ['#402020', '#d08050']); flat(0, 50, 22, ['#202838', '#a0b0c8']);
      for (const [x, z] of [[4, 4], [24, 14], [4, 24], [24, 34], [4, 44], [25, 53]]) this.lamp(0xffe2b0, 1.1, 14, x, 3.6, z);
      this.sign(t('c5_staff'), 2.2, 0.6, 25, 2.9, 55.8, { ry: PI, bg: '#e8dcc0', fg: '#231c14' }); this.box(1.6, 2.4, 0.15, '#7b2a22', 25, 0, 55.9);
      const w = this.walker({ x: 3, z: 2, yaw: 0, eye: 1.55, speed: 3.9, fov: 64, bounds: { x0: 0.5, x1: 27.5, z0: 0.5, z1: 55.4 }, blocks });
      this.obj('c5_o10', ['c5_o10c']); this.tipLine(t(Input.touchMode ? 'c5_h_walkT' : 'c5_h_walk'));
      this.at(this.k(0.6), () => { if (run === this.run) this.say('dolev', 'c5_c5', { radio: true }); });
      const way = [[24, 5], [24, 15], [4, 15], [4, 25], [24, 25], [24, 35], [4, 35], [4, 45], [25, 45], [25, 54.6]]; let wi = 0, done = false;
      this.sceneTick = dt => {
        if (done) return;
        if (this.T.bot && wi < way.length) { const p = way[wi], dx = p[0] - w.x, dz = p[1] - w.z, l = Math.hypot(dx, dz); if (l < 0.8) wi++; else { w.x += dx / l * 14 * dt; w.z += dz / l * 14 * dt; w.yaw = Math.atan2(dx, dz); } }
        this.label(0, this.toScreen(25, 2.2, 55.8), t('c5_staff'), '#ffd98a');
        if (Math.hypot(w.x - 25, w.z - 55) < 1.6) { done = true; this.sfx('click'); this.cut(() => this.go('hall'), 0.5); }
      };
      const win = () => { this.winFn = win; w.x = 25; w.z = 54.6; }; this.winFn = win;
      this.info = () => ({ x: Math.round(w.x), z: Math.round(w.z) });
    },

    /* ======================================================================= 04d: the old hall, seat 12 */
    hall() {
      const T3 = this.H.T;
      this.bw(false); this.useRoom({ bg: 0x030305, amb: 0.62, sun: 0.14, sky: 0x5a6488, gnd: 0x161012, fog: [0x030305, 10, 46], exposure: 1.3, grade: 0.35 });
      this.music('creep', 0.5); this.amb(0.08, {}); this.fadeIn(0.9);
      this.box(21, 0.1, 31, '#141012', 0, -0.1, 0, { shadow: false }); this.box(21, 7, 0.2, '#191316', 0, 0, -15.2); this.box(21, 7, 0.2, '#191316', 0, 0, 15.2); this.box(0.2, 7, 31, '#1a1417', -10.3, 0, 0); this.box(0.2, 7, 31, '#1a1417', 10.3, 0, 0);
      // the torn screen
      const stx = this.tex(512, 256, (c, w, h) => { c.fillStyle = '#6f7482'; c.fillRect(0, 0, w, h); c.fillStyle = '#050506'; c.beginPath(); c.moveTo(w * 0.78, h * 0.08); c.lineTo(w * 0.82, h * 0.22); c.lineTo(w * 0.795, h * 0.36); c.lineTo(w * 0.835, h * 0.52); c.lineTo(w * 0.8, h * 0.52); c.lineTo(w * 0.765, h * 0.34); c.lineTo(w * 0.785, h * 0.22); c.closePath(); c.fill(); });
      this.pic(13, 5.4, stx, 0, 3.6, -15.05, { lit: false }); this.lamp(0x8f9ac0, 1.0, 30, 0, 4, -12); this.lamp(0x6f7aa8, 0.5, 26, 0, 5, 6);
      // twelve rows, an aisle down the middle; a row can be crossed between the seats, never through them
      const blocks = [], seatM = this.mat('#4a1c1a', { rough: 0.9 }), rowZ = r => -9 + r * 1.9;
      for (let r = 0; r < 12; r++) for (const sx of [-1, 1]) { const z = rowZ(r), x = sx * 4.85; this.box(7.5, 0.45, 0.55, 0, x, 0, z, { mat: seatM, shadow: false }); this.box(7.5, 0.6, 0.12, 0, x, 0.45, z + 0.24, { mat: seatM, shadow: false }); blocks.push({ x0: x - 3.75, x1: x + 3.75, z0: z - 0.28, z1: z + 0.3 }); }
      // Sunny: row 7, seat 12 on the aisle, low in the seat, one hand free
      const SR = 6, SX = 1.55, SZ = rowZ(SR), sun = this.put('sunny', SX, -0.12, SZ - 0.05, PI, 'sit', 1);
      const back = this.box(0.62, 0.6, 0.05, 0, SX, 0.45, SZ + 0.31, { mat: this.mat('#5a2320', { emissive: '#ffcf7a', glow: 0 }) }), tapL = this.lamp(0xffcf7a, 0, 5, SX, 1.0, SZ + 0.5);
      this.sign('12', 0.22, 0.16, SX, 0.8, SZ + 0.345, { bg: '#d9b24a', fg: '#20140c' });
      // the usher and the torch
      const ush = this.put('staff0', -9.3, 0, 13.2, PI, 'walk'), torch = this.lamp(0xfff0c0, 1.5, 9, -9.3, 1.2, 10);
      const cone = new T3.Mesh(new T3.ConeGeometry(1.5, 6, 14, 1, true), new T3.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.1, side: T3.DoubleSide, depthWrite: false })); cone.geometry.rotateX(-PI / 2); cone.geometry.translate(0, 0, 3); cone.userData.c5 = true; this.own(cone);
      const beat = [[-9.3, 13.2], [-9.3, -10.6], [0, -10.6], [0, 13.2], [9.3, 13.2]]; let ui = 1, ux = -9.3, uz = 13.2, uh = PI;
      const w = this.walker({ x: 8.6, z: 13.9, yaw: PI, eye: 1.55, speed: 2.5, fov: 62, bounds: { x0: -9.9, x1: 9.9, z0: -11.6, z1: 14.6 }, blocks });
      let phase = 'enter', tt = 0, tapT = 0, tapN = 0, seenT = 0, hold = 0, h1 = false, done = false, eyeT = 1.55, flashK = 0;
      this.obj('c5_o10', [{ t: 'c5_o10a', cur: true }, { t: 'c5_o10b' }]); this.tipLine(t(Input.touchMode ? 'c5_h_walkT' : 'c5_h_walk'));
      const freed = () => {
        if (done) return; done = true; phase = 'out'; this.btns(null); this.chipDel('free'); this.labelsOff(); this.ping(null); this.tipLine(''); this.cine(true); this.sfx('hookClunk'); torch.intensity = 0; cone.visible = false; back.material.emissiveIntensity = 0; tapL.intensity = 0.5;
        this.pose('sunny', 'idle'); sun.group.position.set(SX - 0.9, 0, SZ + 0.8); sun.group.rotation.y = -PI / 2;
        const px = w.x, pz = w.z; this.walk = null; this.camFn = null; this.sticks = false; this.cam([px - 0.5, 1.35, pz + 1.9], [SX - 0.9, 1.35, SZ + 0.8], 40);
        this.lines([0.4, ['sunny', 'c5_h3'], ['hadar', 'c5_h4'], ['sunny', 'c5_h5'], 0.3], () => this.cut(() => this.go('stage'), 0.6));
      };
      this.btns([{ id: 'free', label: 'c5_b_free', keys: ['Space', 'KeyE', 'Enter'], hold: true, off: true }]);
      this.sceneTick = dt => {
        tt += dt; this.rigsTick(dt); if (done) return;
        // the usher walks his beat; the torch is a light and a cone ahead of him
        const b = beat[ui], dx = b[0] - ux, dz = b[1] - uz, l = Math.hypot(dx, dz);
        if (l < 0.3) ui = (ui + 1) % beat.length; else { let d = Math.atan2(dx, dz) - uh; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; uh += clamp(d, -2.2 * dt, 2.2 * dt); if (Math.abs(d) < 0.6) { ux += dx / l * 1.45 * dt; uz += dz / l * 1.45 * dt; } }
        ush.group.position.set(ux, 0, uz); ush.group.rotation.y = uh; const fx = Math.sin(uh), fz = Math.cos(uh);
        torch.position.set(ux + fx * 3, 1.1, uz + fz * 3); cone.position.set(ux + fx * 0.4, 1.15, uz + fz * 0.4); cone.rotation.y = uh;
        if (this.T.bot) { const gx = 0.45, gz = SZ + 0.1, tz = Math.abs(w.x - gx) > 0.4 ? w.z : gz, ddx = gx - w.x, ddz = tz - w.z, dl = Math.hypot(ddx, ddz); if (dl > 0.15) { w.x += ddx / dl * Math.min(dl, 9 * dt); w.z += ddz / dl * Math.min(dl, 9 * dt); } }
        // seen: in the cone, close, and standing in an aisle (between the rows the seats hide her)
        const px = w.x - ux, pz = w.z - uz, pd = Math.hypot(px, pz), inAisle = Math.abs(w.x) < 1.05 || Math.abs(w.x) > 8.7 || w.z > 12.2 || w.z < -9.9, dot = pd > 0.01 ? (px * fx + pz * fz) / pd : 1;
        if (!this.T.god && ((pd < 7.5 && dot > 0.8 && inAisle) || pd < 1.5)) seenT += dt; else seenT = Math.max(0, seenT - dt * 2);
        if (seenT > 0.55) { done = true; this.sfx('radioChirp'); this.failCard('c5_f_usher', 'c5_f_usherS', () => this.go('hall')); return; }
        // row 12 is empty; then Gefen's whisper, and the camera comes down to seat height
        if (!h1 && (w.z < rowZ(11) + 1.2 || tt > 7)) { h1 = true; this.lines([['hadar', 'c5_h1'], 0.3, ['gefen', 'c5_h2', { radio: true }], () => { phase = 'taps'; eyeT = 1.0; w.speed = 2.1; tapT = 0.4; }]); }
        w.eye += (eyeT - w.eye) * Math.min(1, dt * 1.6);
        if (phase === 'taps') {
          // the coin: two taps, a pause. Each tap sounds from her seat and lights the seat back; a marker shows where
          tapT -= dt; if (tapT <= 0) { tapN++; tapT = tapN % 2 ? 0.28 : 1.5; flashK = 1; this.sfx('coin', { x: SX, y: 0.9, z: SZ, vol: 1 });
            const p = this.toScreen(SX, 0.8, SZ + 0.3); if (p && p[0] > 0 && p[0] < 1280 && p[1] > 0 && p[1] < 720) this.ping(p); else { const a = Math.atan2(SX - w.x, SZ - w.z) - w.yaw; this.ping([Math.sin(a) < 0 ? 1200 : 80, 360]); } }
          flashK = Math.max(0, flashK - dt * 3.5); back.material.emissiveIntensity = flashK * 2.6; tapL.intensity = flashK * 1.3;
          const nearS = Math.hypot(w.x - SX, w.z - SZ) < 1.45; this.btnOff('free', !nearS);
          if (nearS && (this.held('free') || this.T.bot)) { hold += dt * (this.T.fast ? 6 : 1); this.chip('free', t('c5_b_free'), null, '#7dffb0', hold / 1.5); if (hold >= 1.5) freed(); } else if (hold > 0) { hold = Math.max(0, hold - dt); this.chip('free', t('c5_b_free'), null, '#7dffb0', hold / 1.5); }
        }
      };
      const win = () => { this.winFn = win; if (this.failing) return; if (!done) { w.x = 0.45; w.z = SZ + 0.1; h1 = true; phase = 'taps'; freed(); } }; this.winFn = win;
      this.T_seen = () => { seenT = 9; };
      this.info = () => ({ phase, x: Math.round(w.x * 10) / 10, z: Math.round(w.z * 10) / 10, seen: Math.round(seenT * 100) / 100, hold: Math.round(hold * 100) / 100, u: [Math.round(ux), Math.round(uz)] });
    },

    /* ======================================================================= 05: the new hall, the choice */
    stage() {
      const run = this.run;
      this.bw(false); this.useRoom({ bg: 0x040306, amb: 0.3, sun: 0.1, sky: 0x6a5a80, gnd: 0x120c0c, fog: [0x040306, 14, 50], exposure: 1.1, grade: 0.3, bloomTh: 0.96 });
      this.music('creep', 0.7); this.amb(0.15, {}); this.card(5, 4.5); this.fadeIn(1.0);
      // the stage (y = 1), the curtains, the screen, the heads of the hall
      this.box(18, 1, 7, '#2a1c16', 0, 0, -3.5); this.box(18, 0.1, 22, '#120e10', 0, -0.1, 11, { shadow: false });
      for (const sx of [-1, 1]) this.box(3.2, 7, 0.4, '#6a0f18', sx * 7.6, 1, -6.4); this.box(18, 1.2, 0.4, '#6a0f18', 0, 7.2, -6.2);
      const film = this.tex(480, 270, c => { c.fillStyle = '#0a0a0c'; c.fillRect(0, 0, 480, 270); }), buf = document.createElement('canvas'); buf.width = 480; buf.height = 270; const bc = buf.getContext('2d');
      this.pic(10.4, 5.85, film, 0, 4.4, -6.7);
      for (let r = 0; r < 6; r++) for (let i = 0; i < 12; i++) { if ((i * 7 + r * 3) % 5 === 0) continue; this.box(0.5, 0.55, 0.3, '#08070a', -6.6 + i * 1.2 + (r % 2) * 0.5, 0.75 - r * 0.02, 3.2 + r * 1.7, { shadow: false }); }
      const spot = this.lamp(0xfff2dc, 1.7, 14, -0.4, 6, 0.5), house = this.lamp(0xffd0a0, 0.5, 40, 0, 6, 12);
      const G = this.put('gefen', 0, 1, -2.2, 0, 'idle'), Dr = this.put('director', 1.7, 1, -2.5, -0.5, 'idle');
      const caseM = this.box(0.44, 0.44, 0.13, '#8f969e', 0.32, 0.7, 0.06, { parent: G.group, metal: 0.7, rough: 0.35 });
      this.onLeave(() => { try { if (caseM.parent) caseM.parent.remove(caseM); caseM.geometry.dispose(); caseM.material.dispose(); } catch (e) {} });
      this.put('guest0', 4.7, 1, -4.1, -0.5, 'idle'); this.put('staff0', 6.2, 1, -3.8, -0.7, 'guard');
      let ft = -1, dark = 0, tt = 0, alarm = 0;
      this.sceneTick = dt => {
        tt += dt; this.rigsTick(dt); this.movesTick(dt);
        if (ft >= 0) { ft += dt * (this.T.fast ? 4 : 0.62); this.filmFrame(bc, 480, 270, ft); const c = film.ctx; c.drawImage(buf, 0, 0); c.fillStyle = 'rgba(120,80,30,.14)'; c.fillRect(0, 0, 480, 270); film.needsUpdate = true; if (ft > 7.6) { alarm -= dt; if (alarm <= 0) { alarm = 0.6; this.sfx('lockTone', { vol: 0.4 }); } } }
        if (dark > 0) { dark = Math.min(1, dark + dt * 0.8); spot.intensity = 1.7 * (1 - dark * 0.85); house.intensity = 0.5 * (1 - dark); }
      };
      // the camera stays on Gefen's face
      this.cine(true); this.cam([-1.1, 2.55, 2.4], [0, 2.4, -2.2], 40); this.camTo([-0.5, 2.6, 0.2], [0.02, 2.36, -2.2], 30, 11);
      let gone = false; const toEscape = () => { this.skipFn = null; if (gone) return; gone = true; this.cut(() => this.go('escape'), 0.6); };
      const endA = () => {
        this.setChoice('A'); this.skipFn = toEscape; this.music('triumph', 0.4);
        this.lines([['gefen', 'c5_A1'], () => { ft = 0; this.camTo([-3.6, 2.6, 2.6], [0, 3.6, -6.5], 46, 1.6); this.sfx('click'); }, 0.9, ['film', 'c5_A2'], () => this.sfx('crowdPanic', { vol: 0.22, duration: 1.4 }), 1.2, ['film', 'c5_A3'],
          // the laughter dies; Gefen stays to the end; the Director runs
          () => { this.music(undefined, 0); this.camTo([-0.9, 2.6, 0.6], [0, 2.45, -2.2], 34, 1.4); }, 1.5, ['gefen', 'c5_A4'], () => { Dr.group.rotation.y = PI / 2; this.walkTo('director', 9.5, -4.6, 1.5, 'run'); this.camTo([-3.4, 2.4, 1.2], [3, 2.2, -3], 44, 1.2); this.sfx('crowdPanic', { vol: 0.4, duration: 2 }); }, 1.7,
          ['nehorai', 'c5_A5', { radio: true }], 0.4], toEscape);
      };
      const endB = () => {
        this.setChoice('B'); this.skipFn = toEscape;
        this.lines([['gefen', 'c5_B1'], () => { G.group.rotation.y = 0.9; this.pose('gefen', 'point'); this.camTo([-2.6, 2.5, 0.8], [1, 2.2, -2.4], 40, 1.2); this.sfx('click'); }, 1.1,
          () => { try { G.group.remove(caseM); Dr.group.add(caseM); } catch (e) {} this.pose('gefen', 'idle'); dark = 0.01; this.sfx('lockTone', { vol: 0.5 }); },
          1.3, () => { this.lamp(0xbfd8ff, 1.4, 9, -8.2, 2.4, -4.6); this.box(1.3, 2.3, 0.1, '#bcd0e8', -8.6, 1, -4.9, { emissive: '#9fc0ff', glow: 1.2 }); this.put('sunny', -7.6, 1, -4.2, PI / 2, 'point'); this.camTo([-1.5, 2.5, 0.5], [-7.6, 2.3, -4.2], 44, 1.0); }, ['sunny', 'c5_B2'],
          () => { this.walkTo('gefen', -7.0, -3.9, 1.8, 'run'); this.camTo([4.4, 2.5, 0.2], [1.7, 2.4, -2.5], 34, 1.4); }, 1.2, ['director', 'c5_B3'], 0.3, ['ido', 'c5_B4', { radio: true }], 0.3], toEscape);
      };
      // No default and no countdown: the panel waits for the player.
      this.lines([1.4, ['director', 'c5_s1'], 0.5, ['nehorai', 'c5_s2', { radio: true }], 0.3, ['nehorai', 'c5_s3', { radio: true }], 0.4], () => {
        if (run !== this.run) return; this.music(undefined, 0.2);
        // the choice was made and saved before this load (we left in the middle of what followed): it holds, nobody asks again
        const kept = this.save.choice; if (kept === 'A' || kept === 'B') { if (kept === 'A') endA(); else endB(); return; }
        this.choice({ title: 'c5_s_q', low: true, opts: [{ id: 'A', label: 'c5_sA', sub: 'c5_sAs' }, { id: 'B', label: 'c5_sB', sub: 'c5_sBs' }] }, id => { if (id === 'A') endA(); else endB(); });
      });
      this.info = () => ({ ft: Math.round(ft * 10) / 10, choice: this.save.choice });
      const win = () => { this.winFn = win; if (this.chO) return; if (this.skipFn) { const f = this.skipFn; this.skipFn = null; f(); } }; this.winFn = win;
    },

    /* ======================================================================= 05b: the two escapes */
    // a plywood flat across a street with a street painted on it: it stops the van like a wall
    flatWall(x, z, alongX, wide) {
      const hw = (wide || 16) / 2; this.wall(alongX ? x - hw : x - 0.4, alongX ? z - 0.4 : z - hw, alongX ? x + hw : x + 0.4, alongX ? z + 0.4 : z + hw, 7, 'flat');
      this.box(alongX ? hw * 2 : 0.3, 7.5, alongX ? 0.3 : hw * 2, '#b99a6b', x, 0, z, { rough: 0.95 });
      const tx = this.tex(384, 192, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#141a33'); g.addColorStop(0.62, '#4a3a5a'); g.addColorStop(1, '#201a22'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#2b2b33'; c.beginPath(); c.moveTo(w * 0.5, h * 0.6); c.lineTo(w * 0.95, h); c.lineTo(w * 0.05, h); c.closePath(); c.fill(); c.strokeStyle = '#e8d38a'; c.setLineDash([10, 12]); c.lineWidth = 3; c.beginPath(); c.moveTo(w * 0.5, h * 0.62); c.lineTo(w * 0.5, h); c.stroke(); c.setLineDash([]);
        for (let i = 0; i < 10; i++) { const l = i < 5, bx = l ? i * w * 0.085 : w - (i - 4) * w * 0.085, bh = h * (0.25 + ((i * 37) % 30) / 100); c.fillStyle = '#0e0f18'; c.fillRect(bx, h * 0.62 - bh, w * 0.08, bh + (l ? i : 9 - i) * 6); c.fillStyle = '#ffd98a'; for (let k = 0; k < 6; k++) c.fillRect(bx + 4 + (k % 2) * 12, h * 0.62 - bh + 6 + ((k / 2) | 0) * 14, 5, 6); } });
      for (const s of [-1, 1]) this.pic(hw * 2 - 0.4, 7.1, tx, x + (alongX ? 0 : s * 0.17), 3.7, z + (alongX ? s * 0.17 : 0), { ry: alongX ? (s > 0 ? 0 : PI) : (s > 0 ? PI / 2 : -PI / 2) });
    },
    truckWall(x, z, alongX) {
      this.veh('truck', '#2c2f36', x, z, alongX ? PI / 2 : 0, { seed: 11, lights: false }); this.wall(alongX ? x - 8 : x - 1.6, alongX ? z - 1.6 : z - 8, alongX ? x + 8 : x + 1.6, alongX ? z + 1.6 : z + 8, 4, 'truck');
      for (const s of [-1, 1]) { try { const b = HLAKit.prop('barrier'); b.position.set(x + (alongX ? s * 6.5 : 0), 0, z + (alongX ? 0 : s * 6.5)); b.rotation.y = alongX ? 0 : PI / 2; this.own(b); } catch (e) {} }
    },
    escape() {
      const W = this.world(); if (!W) return; const run = this.run, ch = this.save.choice;
      if (ch !== 'A' && ch !== 'B') { this.go('stage'); return; }      // no choice on record: back to the stage, which has no default
      try { HAudio.siren(0); } catch (e) {}
      this.bw(false); this.time('night', 0); this.music(ch === 'A' ? 'la_war' : 'la_chase', 2); this.amb(0.5, { la: 1, night: 1 });
      const crew = ['yoav', 'gefen', 'hadar', 'dolev', 'nehorai'];
      if (ch === 'A') {
        // the police are at the exits; lose them in the streets, then up to the villa
        const route = this.routeTo(-219, CZ, HILL.x, HILL.z, [[-219, CZ], [181, CZ], [181, -1560], [HILL.x, HILL.z]]);
        const S = this.drive({ route, at: { x: -219, z: CZ, h: PI / 2 }, speed: 8, crew, tick: (dt, car) => tick(dt, car) }); if (!S) return;
        this.fadeIn(0.7); this.obj('c5_o11', ['c5_o11a']); HRide.goal(null);   // no marker until the police are gone: first disappear, then the villa
        this.tipLine(t('c5_h_lose')); this.at(this.k(9), () => { if (run === this.run) this.tipLine(''); });
        let lost = false, arr = false;
        const quiet = () => { try { HAudio.siren(0); } catch (e) {} };
        this.chaseOn({ n: 3, kind: 'police', label: t('c5_heat'), col: '#ff5a4a', vmax: 20.5, range: 120, fill: 50, drain: 5, start: 60, heat0: 0.2, calm: 0.3, siren: true,
          onFull: () => { quiet(); this.failCard('c5_f_caught', 'c5_f_caughtS', () => this.go('escape')); },
          onLost: () => { lost = true; this.chaseOff(); quiet(); this.say('yoav', 'c5_x1'); this.music('la_dawn', 0.5); this.obj('c5_o11', ['c5_o11a', 'c5_o11c']); this.sfx('checkpoint'); HRide.goal(HILL.x, HILL.z, t('c5_m_villa')); } });
        this.onLeave(quiet);
        const tick = (dt, car) => { if (arr || this.failing) return; if (lost && Math.hypot(car.x - HILL.x, car.z - HILL.z) < 26) { arr = true; this.cut(() => this.go('villa'), 0.7); } };
        const win = () => { this.winFn = win; if (!lost) { lost = true; this.chaseOff(); quiet(); HRide.goal(HILL.x, HILL.z, t('c5_m_villa')); } try { HRide.reset({ x: HILL.x - 14, z: HILL.z, h: PI / 2 }); } catch (e) {} }; this.winFn = win;
        this.T_caught = () => { if (this.chase) this.chase.heat = 1; };
        this.info = () => ({ ch, lost, arr, kind: this.chase ? this.chase.o.kind : null, cops: this.chase ? this.chase.list.filter(c => c.police).length : 0, siren: !!(this.chase && this.chase.o.siren) });
      } else {
        // no police: camera cars between the sets. Three junctions; at each one a way is plywood, and Ido calls it from the air
        const route = [[-219, CZ], [-119, CZ], [-119, -1360], [-19, -1360], [-19, -1262]];
        const S = this.drive({ route, at: { x: -219, z: CZ, h: PI / 2 }, speed: 8, crew, tick: (dt, car) => tick(dt, car) }); if (!S) return;
        this.fadeIn(0.7); this.obj('c5_o11', ['c5_o11b']); HRide.goal(-19, -1262, t('c5_m_out')); this.loop('heliRotor', { level: 0.25, vol: 0.2 });
        // junction 1 (heading east): the left is plywood, straight is blocked by trucks, the right is real
        this.flatWall(-119, CZ - 16, true); this.truckWall(-103, CZ, false);
        // junction 2 (heading south): the right is scenery, straight is blocked, the left is real
        this.flatWall(-135, -1360, false); this.truckWall(-119, -1344, true);
        // junction 3 (heading east): straight is a painting, the left is blocked, the exit is on the right
        this.flatWall(-3, -1360, false); this.truckWall(-19, -1376, true);
        const J = [{ x: -119, z: CZ, line: 'c5_i1', fake: [-119, CZ - 16], real: [-119, CZ + 16] }, { x: -119, z: -1360, line: 'c5_i2', fake: [-135, -1360], real: [-103, -1360] }, { x: -19, z: -1360, line: 'c5_i3', fake: [-3, -1360], real: [-19, -1344] }];
        let ji = 0, out = false, bumpT = 0;
        this.chaseOn({ n: 2, kind: 'suv', color: '#141518', label: t('c5_heatB'), col: '#c9a0ff', vmax: 21, range: 120, fill: 75, drain: 8, start: 70, heat0: 0.15, calm: 1e9,
          onFull: () => this.failCard('c5_f_shot', 'c5_f_shotS', () => this.go('escape')) });
        const tick = (dt, car) => {
          if (out || this.failing) return;
          const j = J[ji]; if (j) {
            if (!j.said && Math.hypot(car.x - j.x, car.z - j.z) < 78) { j.said = true; this.say('ido', j.line, { radio: true }); this.sfx('radioChirp'); }
            if (j.said) { this.label(0, this.toScreen(j.fake[0], 5, j.fake[1]), t('c5_fake'), '#ff6b5c'); this.label(1, this.toScreen(j.real[0], 5, j.real[1]), t('c5_real'), '#7dffb0'); }
            // into the plywood
            bumpT -= dt; if (bumpT <= 0 && Math.hypot(car.x - j.fake[0], car.z - j.fake[1]) < 7.5) { bumpT = 6; this.say('ido', 'c5_i4', { radio: true }); this.sfx('hitMetal'); if (this.chase) this.chase.heat = clamp(this.chase.heat + 0.18, 0, 1); }
            if (j.said && Math.hypot(car.x - j.real[0], car.z - j.real[1]) < 12) { ji++; this.labelsOff(); } }
          if (car.z > -1290 && Math.abs(car.x + 19) < 14) { out = true; this.chaseOff(); this.labelsOff(); this.say('ido', 'c5_i5', { radio: true }); this.sfx('checkpoint'); this.at(this.k(2.2), () => { if (run === this.run) this.cut(() => this.go('villa'), 0.7); }); }
        };
        const win = () => { this.winFn = win; if (!out) try { HRide.reset({ x: -19, z: -1300, h: 0, speed: 8 }); } catch (e) {} }; this.winFn = win;
        this.T_caught = () => { if (this.chase) this.chase.heat = 1; };
        this.info = () => ({ ch, ji, out, kind: this.chase ? this.chase.o.kind : null, cops: this.chase ? this.chase.list.filter(c => c.police).length : 0, siren: !!(this.chase && this.chase.o.siren) });
      }
    },

    /* ======================================================================= 06: the balcony */
    villa(quick) {
      const W = this.useMap('night'); if (!W) return; const run = this.run, ch = this.save.choice === 'B' ? 'B' : 'A', T3 = this.H.T;
      this.bw(false); this.music('villa', 0.5); this.amb(0.35, { night: 1, la: 0.3 }); if (!quick) this.card(6, 4.5); this.fadeIn(1.2);
      let gy = -1e9; for (let dx = -9; dx <= 9; dx += 1.5) for (let dz = -9; dz <= 7; dz += 1.5) gy = Math.max(gy, W.ground(VIL.x + dx, VIL.z + dz)); const Y = gy + 0.7, X = VIL.x, Z = VIL.z;
      // the house (north), the balcony (south, over the city), the rail, the bench
      this.box(16, 30, 14, '#3a3836', X, Y - 30.2, Z - 1); this.box(16, 0.2, 14, '#6b5a48', X, Y - 0.2, Z - 1);
      this.box(16, 3.4, 0.25, '#cdbfa8', X, Y, Z - 8); for (const sx of [-1, 1]) { this.box(0.25, 3.4, 8, '#cdbfa8', X + sx * 8, Y, Z - 4); this.box(6.4, 3.4, 0.2, '#cdbfa8', X + sx * 4.8, Y, Z); } this.box(16.4, 0.25, 8.6, '#d8d0c0', X, Y + 3.4, Z - 4); this.box(3.2, 0.8, 0.2, '#cdbfa8', X, Y + 2.6, Z);
      const glass = this.mat('#ffd9a0', { emissive: '#ffb860', glow: 0.55, alpha: 0.28 }); for (const sx of [-1, 1]) this.box(4.6, 2.2, 0.06, 0, X + sx * 4.9, Y + 0.6, Z + 0.12, { mat: glass, shadow: false });
      const door = this.box(1.5, 2.6, 0.08, '#caa26a', 0, Y, Z, { alpha: 0.55 }); door.geometry.translate(0.75, 0, 0); door.position.x = X - 1.55;
      this.lamp(0xffc47a, 1.05, 16, X, Y + 2.8, Z - 4); this.lamp(0xffc47a, 0.7, 10, X, Y + 2.4, Z + 1.2);
      // a rug, a low table, the boxes of the food that was ordered
      this.box(6, 0.03, 4, '#7a2f2a', X + 1.5, Y, Z - 3.4, { rough: 1, shadow: false }); this.box(1.8, 0.4, 0.9, '#3a2a20', X + 2.9, Y, Z - 3.5); for (let i = 0; i < 3; i++) this.box(0.42, 0.07 + i * 0.03, 0.42, i % 2 ? '#e8e2d2' : '#d9a05a', X + 2.4 + i * 0.5, Y + 0.4, Z - 3.5 + (i % 2) * 0.12, { ry: i * 0.4 });
      this.box(5, 0.5, 1.6, '#7a4a3a', X + 3, Y, Z - 5.2); this.box(1.6, 0.9, 0.1, '#0c0e14', X - 4, Y + 1.2, Z - 7.8, { emissive: '#6fa8ff', glow: 0.9 });
      const rail = this.mat('#2a2a2e', { metal: 0.6, rough: 0.4 }); this.box(16, 0.08, 0.1, 0, X, Y + 1.05, Z + 5.9, { mat: rail }); for (let i = -8; i <= 8; i += 1.6) this.box(0.06, 1.05, 0.06, 0, X + i, Y, Z + 5.9, { mat: rail }); for (const sx of [-1, 1]) this.box(0.1, 0.08, 6, 0, X + sx * 8, Y + 1.05, Z + 3, { mat: rail });
      this.box(2.2, 0.45, 0.6, '#5a4630', X + 2.2, Y, Z + 4.6);
      // inside: the others; outside: Ido at the rail, the glass
      this.put('yoav', X + 2.2, Y + 0.05, Z - 5.0, 0, 'sit'); this.put('dolev', X + 3.6, Y + 0.05, Z - 5.0, 0, 'sit'); this.put('hadar', X - 2.6, Y, Z - 3.2, 0.9, 'crossed'); this.put('nehorai', X - 3.9, Y, Z - 6.4, PI, 'type'); this.put('sunny', X + 5.6, Y, Z - 2.6, -1.2, 'lean');
      const G = this.put('gefen', X - 0.2, Y, Z - 2.4, 0.5, 'idle'), I = this.put('ido', X + 1.1, Y, Z + 5.2, 0, 'lean');
      const cup = this.cyl(0.035, 0.13, '#dfe9ff', X + 1.75, Y + 1.09, Z + 5.9, { alpha: 0.5, emissive: '#b48cff', glow: 0, seg: 10 }), glow = this.lamp(0xb48cff, 0, 3, X + 1.5, Y + 1.2, Z + 5.6);
      // the far roof, and who stands on it
      const RX = X - 34, RZ = Z + 74, g0 = W.ground(RX, RZ), ry = Math.max(g0 + 6, Y - 5) - 9; this.box(14, ry + 9 - g0 + 2, 11, '#1d1f29', RX, g0 - 2, RZ); this.box(14.4, 0.5, 0.3, '#2b2e3c', RX, ry + 9, RZ - 5.5); this.lamp(0xb48cff, 0.0, 6, RX, ry + 11, RZ - 4.6);
      const sil = new T3.Group(); sil.position.set(RX, ry + 9, RZ - 4.6); sil.rotation.y = PI; this.own(sil); const dk = this.mat('#050507', { rough: 1 });
      this.box(0.5, 0.95, 0.28, 0, 0, 0.85, 0, { mat: dk, parent: sil }); this.box(0.2, 0.85, 0.22, 0, -0.13, 0, 0, { mat: dk, parent: sil }); this.box(0.2, 0.85, 0.22, 0, 0.13, 0, 0, { mat: dk, parent: sil }); this.cyl(0.16, 0.3, 0, 0, 1.82, 0, { mat: dk, parent: sil, seg: 10 });
      const arm = this.box(0.14, 0.75, 0.14, 0, 0.34, 0, 0, { mat: dk, parent: sil }); arm.geometry.translate(0, 0.37, 0); arm.position.y = 1.7; arm.rotation.z = PI;
      const hand = this.box(0.16, 0.16, 0.16, 0, 0, 0.72, 0, { mat: this.mat('#b48cff', { emissive: '#b48cff', glow: 0 }), parent: arm }); sil.visible = false;
      let tt = 0, shake = 0, glowK = 0, armK = 0, armT = 0, doorK = 0, doorT = 0, ctl = false;
      this.sceneTick = dt => {
        tt += dt; this.rigsTick(dt); this.movesTick(dt);
        armK += clamp(armT - armK, -dt * 1.4, dt * 0.9); doorK += clamp(doorT - doorK, -dt * 1.2, dt * 1.2);
        cup.position.x = X + 1.75 + (shake > 0 ? Math.sin(tt * 46) * 0.012 * shake : 0); cup.rotation.z = shake > 0 ? Math.sin(tt * 38) * 0.1 * shake : 0;
        cup.material.emissiveIntensity = glowK * (0.7 + 0.3 * Math.sin(tt * 3)); glow.intensity = glowK * 0.9; hand.material.emissiveIntensity = armK * 3.2;
        arm.rotation.z = PI - armK * (PI - 0.25); door.rotation.y = -doorK * 1.35;
        // once control is back nothing may take the camera or the sticks away again
        if (ctl && this.walk && !this.ended) { if (!this.camFn) this.camFn = (d2, c) => this.walkCam(d2, c); this.sticks = true; this.walk.off = false; }
      };
      const results = () => { if (run !== this.run && !ctl) return; this.fin(false); this.finish(ch); };
      const control = () => {
        // the camera comes back to the player: Ido, on the balcony
        this.skipFn = null; if (ctl || !this.active) return; ctl = true; this.cine(false); this.bw(false); this.camS = null; try { HHud.fade(0, 0.3); } catch (e) {} if (this.$) this.$.skip.hidden = true;
        this.pose('ido', 'idle'); sil.visible = false; armT = 0; doorT = 1; glowK = 0.25; shake = 0; this.moves = [];
        G.group.position.set(X + 2.2, Y - 0.02, Z + 4.75); G.group.rotation.y = 0; this.pose('gefen', 'sit'); I.group.position.set(X + 1.1, Y, Z + 5.2);
        this.walker({ rig: I, x: X + 1.1, z: Z + 5.2, y: Y, yaw: 0.2, eye: 1.5, dist: 4.6, fov: 52, speed: 2.4, pitch: -0.08, bounds: { x0: X - 7.6, x1: X + 7.6, z0: Z + 0.5, z1: Z + 5.5 }, blocks: [{ x0: X + 1.1, x1: X + 3.3, z0: Z + 4.3, z1: Z + 4.9 }] });
        this.obj('c5_o12', ['c5_o12a']); this.tipLine(t(Input.touchMode ? 'c5_h_walkT' : 'c5_h_walk'));
        const r2 = this.run; this.at(this.k(quick ? 0.3 : 5), () => { if (r2 !== this.run) return; this.fin(true); this.sfx('missionComplete'); this.at(this.k(quick ? 0.6 : 5.5), () => { if (r2 === this.run) results(); }); });
      };
      if (quick) { control(); return; }
      this.cine(true); this.skipFn = () => { this.cutLines(); control(); };
      const eye = Y + 1.6;
      this.cam([X - 5.5, eye + 0.3, Z - 1.2], [X + 2.8, eye - 0.5, Z - 4.6], 44); this.camTo([X - 3.8, eye + 0.1, Z - 1.6], [X + 2.8, eye - 0.5, Z - 4.6], 38, 6);
      this.lines([0.9, ['news', ch === 'A' ? 'c5_nA' : 'c5_nB'], 0.3, ['yoav', 'c5_v1'], ['dolev', 'c5_v2'], 0.4,
        // outside: the glass on the rail
        () => { this.cam([X + 3.6, eye + 0.1, Z + 3.4], [X + 1.5, eye - 0.5, Z + 5.9], 34); this.camTo([X + 3.0, eye, Z + 4.0], [X + 1.6, eye - 0.52, Z + 5.9], 28, 4); this.pose('ido', 'idle'); this.sfx('shellTink', { x: X + 1.75, y: Y + 1.1, z: Z + 5.9 }); this.music('creep', 0.5); }, 1.2,
        () => { shake = 1; this.sfx('shellTink', { x: X + 1.75, y: Y + 1.1, z: Z + 5.9, vol: 0.6 }); }, 1.3, () => { shake = 0; this.pose('ido', 'point'); glowK = 1; this.sfx('click'); }, 0.8,
        ['titan', 'c5_v3'], ['ido', 'c5_v4'], ['titan', 'c5_v5'],
        // the far roof
        () => { sil.visible = true; this.cam([X + 0.4, eye + 0.25, Z + 4.2], [RX, ry + 10, RZ - 4.6], 30); this.camTo([X + 0.6, eye + 0.2, Z + 4.6], [RX, ry + 10.3, RZ - 4.6], 9, 3.2); }, 1.4, () => { armT = 1; this.sfx('lockTone', { vol: 0.3 }); }, 2.6,
        () => { this.cam([X + 2.6, eye, Z + 6.6], [X + 1.1, eye - 0.1, Z + 5.2], 30); this.pose('ido', 'idle'); }, 0.9,
        ['gefen', 'c5_v6'], () => { this.pose('ido', 'crossed'); glowK = 0.2; }, ['ido', 'c5_v7'],
        // Gefen opens the door and stops laughing
        () => { this.cam([X + 3.4, eye + 0.1, Z + 4.4], [X - 0.6, eye - 0.2, Z + 0.4], 36); this.walkTo('gefen', X - 0.4, Z + 1.0, 1.6, 'walk'); doorT = 1; this.sfx('click'); }, 1.8,
        ['gefen', 'c5_v8'], () => { sil.visible = false; this.cam([X + 0.9, eye + 0.3, Z + 4.4], [RX, ry + 10, RZ - 4.6], 14); }, 1.5, () => { this.cam([X + 3.2, eye, Z + 6.5], [X + 1.1, eye - 0.15, Z + 5.2], 30); }, ['ido', 'c5_v9'],
        () => { this.walkTo('gefen', X + 2.2, Z + 4.75, 2.2, 'walk', () => { G.group.rotation.y = 0; this.pose('gefen', 'sit'); G.group.position.y = Y - 0.02; }); this.camTo([X + 1.6, eye + 0.9, Z - 0.4], [X + 1.6, eye - 0.6, Z + 6], 46, 3.2); }, 3.4], control);
      const win = () => { this.winFn = win; if (!ctl && this.skipFn) { const f = this.skipFn; this.skipFn = null; f(); } }; this.winFn = win;
      this.info = () => ({ ctl, ch, ended: !!this.ended, cam: !!this.camFn, sticks: !!this.sticks, cine: !!(this.$ && this.$.root.classList.contains('cine')), wx: this.walk ? Math.round(this.walk.x * 100) / 100 : null, wz: this.walk ? Math.round(this.walk.z * 100) / 100 : null, yaw: this.walk ? Math.round(this.walk.yaw * 100) / 100 : null });
    },

    /* ---- the end: what was chosen, what happened on the way, and three ways on */
    finish(ch) {
      const H = this.H, s = this.save, F = s.flags || {}; if (!H) return;
      const d = this.done(); d[ch] = true; d.last = ch; ls.set('kotc_crew5_done', JSON.stringify(d)); ls.set('kotc_crew5_choice', ch); ls.del('kotc_crew5_cp'); this.ended = true;
      const old = document.getElementById('hresults'); if (old) old.remove();
      const el = document.createElement('section'); el.id = 'hresults'; el.className = 'screen c5-res'; el.style.zIndex = 9;
      const rows = [[t('c5_r_late'), t(F.late ? 'c5_r_lateY' : 'c5_r_lateN')], [t('c5_r_route'), t(F.route === 'B' ? 'c5_rB' : 'c5_rA')], [t('c5_r_buckle'), t(F.buckle === 'thrown' ? 'c5_r_thrown' : 'c5_r_stuck')], [t('c5_r_dolev'), t(F.exposed ? 'c5_r_dolevY' : 'c5_r_dolevN')], [t('c5_r_time'), this.ltr(this.clock(s.t || this.playT))], [t('c5_p_retries'), this.ltr(String(s.retries || 0))]];
      el.innerHTML = `<div class="c5-bg"></div><div class="panel"><span class="c5-pass">${t('c5_fin')}</span><h2>${t(ch === 'A' ? 'c5_rA_t' : 'c5_rB_t')}</h2><p>${t(ch === 'A' ? 'c5_rA_s' : 'c5_rB_s')}</p><p class="c5-end">${t('c5_r_loyal')}</p>
        <div class="statlist">${rows.map(r => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div>
        <button class="btn big" type="button" data-a="world">${t('c5_r_world')}</button><button class="btn" type="button" data-a="other">${t('c5_r_other')}</button><button class="btn" type="button" data-a="menu">${t('c5_r_menu')}</button></div>`;
      H.stage.appendChild(el); this.step = 'end'; this.tipLine(''); this.clearHud(); this.btns(null); if (this.$) this.$.card.classList.remove('on');
      const close = () => { el.remove(); this.fin(false); };
      el.querySelector('[data-a=menu]').addEventListener('click', () => { close(); H.quit(); });
      el.querySelector('[data-a=world]').addEventListener('click', () => { close(); this.go('world'); });
      // the other ending: back to the stage, the choice open again (everything else as it happened)
      el.querySelector('[data-a=other]').addEventListener('click', () => { close(); this.ended = false; s.choice = null; this.go('stage'); });
      setTimeout(() => { const b = el.querySelector('[data-a=world]'); if (b && el.isConnected) b.focus(); }, 60);
    },

    /* ======================================================================= the open city afterwards */
    openWorld() {
      const W = this.world(); if (!W) return;
      this.bw(false); this.time('night', 0); this.music('la_day', 0.4); this.amb(0.45, { la: 1, night: 1 });
      const route = this.routeTo(HILL.x, HILL.z, 140, -160, [[HILL.x, HILL.z], [381, -1560], [381, -160], [140, -160]]), a = route[0], b = route[1];
      const S = this.drive({ route, at: { x: a[0], z: a[1], h: Math.atan2(b[0] - a[0], b[1] - a[1]) }, speed: 0, crew: ['yoav', 'gefen', 'hadar', 'ido', 'dolev', 'nehorai'], tick: () => {} }); if (!S) return;
      try { HRide.goal(null); } catch (e) {} this.fadeIn(0.9); this.obj('c5_o13', ['c5_o13a']);
      this.info = () => ({ world: true });
    },
  });
  S5.def('carpet', function () { this.carpet(); });
  S5.def('booth', function () { this.booth(); });
  S5.def('sets', function () { this.sets(); });
  S5.def('hall', function () { this.hall(); });
  S5.def('stage', function () { this.stage(); });
  S5.def('escape', function () { this.escape(); });
  S5.def('villa', function () { this.villa(false); });
  S5.def('end', function () { this.villa(true); });
  S5.def('world', function () { this.openWorld(); });
})();
