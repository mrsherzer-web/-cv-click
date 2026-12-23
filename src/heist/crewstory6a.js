/* Chapter 6 "BLOOD IN HOLLYWOOD" (src/heist/crewstory6a.js): what every scene of the chapter shares (the title card, the
   phone thread, street routes, ARENAS of our own on HGun), then the prologue "ISRAEL | A DAY EARLIER", the 02:47 scene on the
   villa's balcony and mission 1 "THE HOUSE UNDER FIRE" (Ido holds the house, Gefen brings Nehorai to the driveway).
   An arena is a scene of ours: boxes that are drawn AND collide (HGun.space()), a look of the kit, the crew as HGun members. */
(function () {
  'use strict';
  const S6 = window.HCrewStory6; if (!S6) return;
  const clamp = S6.clamp, lerp = S6.lerp, PI = Math.PI;
  const CROWN = 'gardenerTac';   // THE BLACK CROWN's soldiers: the cast's black tactical look, under their own faction
  const foe = (ai, o) => Object.assign({ kind: ai === 'heavy' ? 'gardenerHeavy' : ai === 'shield' ? 'gardenerShield' : CROWN, ai, faction: 'crown' }, o || {});
  S6.foe = foe; S6.CROWN = CROWN;

  Object.assign(S6, {
    /* ---------------------------------------------------------------- small shared pieces */
    // a title over the picture: "ISRAEL | A DAY EARLIER"
    title(key, sec, sub) {
      const $ = this.$; if (!$) return; const run = this.run;
      $.cardC.textContent = sub ? t(sub) : ''; $.cardN.textContent = t(key); $.cardL.textContent = ''; $.card.classList.add('on');
      this.at(this.k(sec || 3.6), () => { if (this.$ && run === this.run) this.$.card.classList.remove('on'); });
      this.onLeave(() => { if (this.$) this.$.card.classList.remove('on'); });
    },
    // a phone thread on the HUD: rows [{ me, text }] under a header; `call` = a dialling screen instead
    thread(head, rows, cap, call) {
      this.phone((c, w, h) => {
        c.fillStyle = '#0d1016'; c.fillRect(0, 0, w, h); c.fillStyle = '#161b25'; c.fillRect(0, 0, w, 30);
        c.fillStyle = '#e8ecf4'; c.font = '700 15px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = LANG === 'he' ? 'rtl' : 'ltr'; c.fillText(head, w / 2, 16);
        if (call) { c.fillStyle = call.off ? '#ff6b5c' : '#7dffb0'; c.beginPath(); c.arc(w / 2, 92, 30, 0, 6.3); c.fill(); c.fillStyle = '#0d1016'; c.font = '700 26px system-ui'; c.fillText(call.off ? '✕' : '✆', w / 2, 93); c.fillStyle = '#e8ecf4'; c.font = '600 15px system-ui, sans-serif'; c.fillText(call.text, w / 2, 150); return; }
        let y = 42;
        for (const r of rows) {
          c.font = '600 14px system-ui, sans-serif'; const words = r.text.split(' '), lines = []; let cur = '';
          for (const wd of words) { const nx = cur ? cur + ' ' + wd : wd; if (c.measureText(nx).width > 200 && cur) { lines.push(cur); cur = wd; } else cur = nx; } if (cur) lines.push(cur);
          const bw = Math.min(224, Math.max.apply(null, lines.map(l => c.measureText(l).width)) + 22), bh = lines.length * 18 + 12, x = r.me ? w - bw - 10 : 10;
          c.fillStyle = r.me ? '#2f6fe0' : '#262c38'; c.beginPath(); if (c.roundRect) c.roundRect(x, y, bw, bh, 10); else c.rect(x, y, bw, bh); c.fill();
          c.fillStyle = '#fff'; c.textAlign = 'center'; lines.forEach((l, i) => c.fillText(l, x + bw / 2, y + 15 + i * 18)); y += bh + 8;
        }
      }, cap || '');
    },
    // a street route between two points (HLA's roads; no river bed, no freeway) as [[x, z]...]; `fb` when the map has none
    routeTo(ax, az, bx, bz, fb) {
      const W = this.world(); let r = null;
      try { r = W.roads.route(ax, az, bx, bz, { avoid: ['wash', 'freeway'] }); } catch (e) { r = null; }
      if (!r || r.length < 3) return fb;
      const out = r.map(p => [p[0], p[2]]); let len = 0; for (let i = 1; i < out.length; i++) len += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]);
      if (len > 2.4 * (Math.abs(ax - bx) + Math.abs(az - bz)) + 200) return fb;
      if (Math.hypot(out[0][0] - ax, out[0][1] - az) > 8) out.unshift([ax, az]);
      const e = out[out.length - 1]; if (Math.hypot(e[0] - bx, e[1] - bz) > 8) out.push([bx, bz]);
      return out;
    },
    spin(rig, v, dt) { try { if (rig && rig.wheels) for (const w of rig.wheels) if (w.spin) w.spin.rotation.x += v * dt / 0.34; } catch (e) {} },
    nameOf(id) { return t('gn_n_' + id); },

    /* ---------------------------------------------------------------- arenas
       def: { bounds [x0, z0, x1, z1], yMax, preset, ground (colour), build(A), members [{ id, x, z, y, h, loadout }], active, peace,
              onEvent(ev, A), tick(dt, A), shadow, exposure, backdrop [x, z], alt }
       A: { scene, sp, look, box(), slab(), ramp(), deco(), lampAt(), tags, t, obj(), mark } */
    arena(def) {
      const H = this.H, T = H.T, K = window.HLAKit, G = window.HGun, run = this.run; if (!K || !G) return null;
      this.arenaOff(); this.black(); this.syncT(); G.T.fast = !!this.T.fast; G.T.bot = !!this.T.bot; G.T.god = !!this.T.god;
      const scene = new T.Scene(), sp = G.space(), b = def.bounds, mats = {};
      const A = { scene, sp, def, tags: {}, t: 0, run, lamps: [], glow: [], q: H.q };
      this.A = A; this.scene = scene; this.inMap = false;
      sp.bounds(b[0], b[1], b[2], b[3], { yMax: def.yMax || 16 });
      const mat = (color, o) => { o = o || {}; const key = color + '|' + (o.rough || '') + '|' + (o.metal || '') + '|' + (o.emissive === undefined ? '' : o.emissive) + '|' + (o.glow || '') + '|' + (o.alpha || ''); let m = mats[key]; if (!m) { m = mats[key] = this.mat(color, o); if (o.emissive !== undefined && o.power) { m.userData.glow0 = m.emissiveIntensity; A.glow.push(m); } } return m; };
      A.mat = mat;
      // a box that is drawn and collides. o: { y0, h, color (null = no mesh), cover, tag, breakable, see, shoot, ghost (no collider), mat, power (its glow dies with the power) }
      A.box = (x0, z0, x1, z1, o) => {
        o = o || {}; const y0 = o.y0 || 0, h = o.h === undefined ? 3 : o.h; let solid = null;
        if (!o.ghost) solid = sp.box(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), { y0, h, cover: o.cover || null, mat: o.smat || 'concrete', see: !!o.see, shoot: !!o.shoot, breakable: o.breakable || 0, tag: o.tag });
        if (o.color !== null) { const m = this.box(Math.abs(x1 - x0), h, Math.abs(z1 - z0), 0, (x0 + x1) / 2, y0, (z0 + z1) / 2, { mat: mat(o.color === undefined ? 0xb9b6ae : o.color, o), shadow: o.shadow }); if (o.tag) (A.tags[o.tag] || (A.tags[o.tag] = [])).push(m); if (o.alpha) m.castShadow = false; A.last = m; }
        return solid;
      };
      // a floor slab people walk on (its top at y), drawn 0.3 thick
      A.slab = (x0, z0, x1, z1, y, color, o) => { o = o || {}; sp.floor(x0, z0, x1, z1, y, y, undefined, { mat: o.smat || 'concrete', tag: o.tag }); if (color !== null) this.box(Math.abs(x1 - x0), 0.3, Math.abs(z1 - z0), 0, (x0 + x1) / 2, y - 0.3, (z0 + z1) / 2, { mat: mat(color === undefined ? 0xc9c5bb : color, o) }); };
      // a ramp (stairs) along axis 'x' | 'z': y0 at its (x0, z0) end, y1 at its (x1, z1) end. Its top end has to touch the floor it leads to
      A.ramp = (x0, z0, x1, z1, y0, y1, ax, color) => {
        sp.floor(x0, z0, x1, z1, y0, y1, ax, { mat: 'wood' });
        const n = 12, T2 = this.H.T; for (let i = 0; i < n; i++) { const k0 = i / n, k1 = (i + 1) / n, yy = lerp(y0, y1, k1); if (ax === 'x') this.box(Math.abs(x1 - x0) / n, 0.16, Math.abs(z1 - z0), 0, lerp(x0, x1, (k0 + k1) / 2), yy - 0.16, (z0 + z1) / 2, { mat: mat(color || 0x8a6a48) }); else this.box(Math.abs(x1 - x0), 0.16, Math.abs(z1 - z0) / n, 0, (x0 + x1) / 2, yy - 0.16, lerp(z0, z1, (k0 + k1) / 2), { mat: mat(color || 0x8a6a48) }); }
      };
      // drawn only
      A.deco = (w, h, d, color, x, y, z, o) => this.box(w, h, d, 0, x, y, z, Object.assign({ mat: mat(color, o) }, o || {}));
      // a lamp: a glowing shade (dies with the power) and, on high / med, a point light
      A.lampAt = (x, y, z, color, power, dist) => { const sh = this.box(0.5, 0.12, 0.5, 0, x, y, z, { mat: mat(0xfff0d0, { emissive: color || 0xffd9a0, glow: 1.6, power: true }), shadow: false }); let l = null; if (H.q !== 'low' && A.lamps.length < (H.q === 'high' ? 5 : 3)) { l = new T.PointLight(color || 0xffd9a0, power || 1.1, dist || 16, 1.7); l.position.set(x, y - 0.3, z); scene.add(l); this.props.push(l); l.userData.p0 = l.intensity; l.userData.c0 = color || 0xffd9a0; A.lamps.push(l); } return sh; };
      // the power: off = the lamps fall to a dim red emergency glow and the fill light drops (dark, but still readable)
      A.fill = new T.AmbientLight(0x93a0c4, 0.3); scene.add(A.fill); this.props.push(A.fill);
      A.power = on => { for (const l of A.lamps) { l.intensity = on ? l.userData.p0 : l.userData.p0 * 0.34; l.color.setHex(on ? l.userData.c0 : 0xff5a3a); } for (const m of A.glow) m.emissiveIntensity = on ? m.userData.glow0 : 0.1; A.fill.intensity = on ? 0.3 : 0.2; A.powerOn = !!on; };
      A.hide = (tag, on) => { for (const m of A.tags[tag] || []) m.visible = !on; };
      A.obj = (title, lines, at, r) => { try { G.objective({ title: t(title), lines: (lines || []).map((l, i, a) => ({ t: t(l), done: i < a.length - 1, cur: i === a.length - 1 })), at: at || null, r: r || 1.2 }); } catch (e) { console.error(e); } };
      A.member = id => { const m = G.members().find(q => q.id === id); return m ? m.actor : null; };
      A.cur = () => (G.current ? G.current : null);
      // the ground
      { const g = new T.Mesh(new T.PlaneGeometry(b[2] - b[0] + 160, b[3] - b[1] + 160), mat(def.ground === undefined ? 0x4b5340 : def.ground, { rough: 0.95 })); g.rotation.x = -PI / 2; g.position.set((b[0] + b[2]) / 2, -0.01, (b[1] + b[3]) / 2); g.receiveShadow = true; g.userData.c6 = true; this.own(g); }
      try { def.build.call(this, A); } catch (e) { console.error(e); }
      sp.done();
      A.look = K.look(scene, def.preset || 'night', { shadow: { size: def.shadow || 46 }, alt: def.alt || 0 });
      if (def.backdrop) { try { A.bd = K.backdrop(scene, { from: def.backdrop, height: def.alt || 0, inner: def.inner || 110 }); } catch (e) { console.error(e); A.bd = null; } }
      try { A.fx = K.fx(scene); } catch (e) { A.fx = null; }
      const c = H.camera; if (c && A.bd && A.bd.userData.far && c.far < A.bd.userData.far) { c.far = A.bd.userData.far; c.updateProjectionMatrix(); }
      (H.extraScenes || (H.extraScenes = [])).push(scene);
      const members = def.members.map(m => Object.assign({ h: 0 }, m));
      const ok = G.open(H, { scene, space: sp, look: A.look, members, active: def.active || members[0].id, peace: !!def.peace, quality: H.q, exposure: def.exposure || 1.12, grade: 0.1, bloomTh: 1.05,
        update: (dt, rdt) => { if (run !== this.run || !this.active || this.A !== A) return; A.t += dt; try { this.movesTick(dt); if (this.sceneTick) this.sceneTick(dt); if (def.tick) def.tick.call(this, dt, A); } catch (e) { console.error(e); } },
        onEvent: ev => { if (run !== this.run || this.A !== A) return; try { this.arenaEvent(ev, A); if (def.onEvent) def.onEvent.call(this, ev, A); } catch (e) { console.error(e); } } });
      if (!ok) { console.error('HCrewStory6: the arena did not open'); this.arenaOff(); return null; }
      A.open = true; A.power(true);
      const r = (this.save && this.save.retries) || 0; A.wipes = this.stepWipes && this.stepWipes.step === this.step ? this.stepWipes.n : 0;
      if (A.wipes >= 2) { try { G.ease(A.wipes >= 4 ? 0.7 : 0.8); } catch (e) {} }
      try { A.look.sweep(); H.renderer.compile(scene, H.camera); } catch (e) {}
      return A;
    },
    arenaEvent(ev, A) {
      if (ev.type === 'break' && ev.tag) A.hide(ev.tag, true);
      else if (ev.type === 'restore' && this.failing) { try { HGun.freeze(true); } catch (e) {} }
      else if (ev.type === 'wipe') { if (this.failing) return; const st = this.step; this.stepWipes = { step: st, n: (this.stepWipes && this.stepWipes.step === st ? this.stepWipes.n : 0) + 1 }; try { HGun.freeze(true); } catch (e) {} this.failCard('c6_f_wipe', 'c6_f_wipeS'); }
    },
    arenaOff() {
      const A = this.A, H = this.H; if (!A) return; this.A = null;
      try { if (window.HGun && HGun.active) HGun.close(); } catch (e) { console.error(e); }
      try { if (A.look) A.look.dispose(); } catch (e) {}
      try { if (A.bd && A.bd.userData.dispose) A.bd.userData.dispose(); } catch (e) {}
      if (H && H.extraScenes) H.extraScenes = H.extraScenes.filter(s => s !== A.scene);
      const c = H && H.camera; if (c && this.cam0) { c.far = this.cam0.far; c.near = this.cam0.near; c.updateProjectionMatrix(); }
    },
    // a cutscene inside an arena: HGun frozen, its HUD off, the camera ours (cam / camTo), `pose(dt)` runs after HGun has posed the rigs
    arenaCine(on, pose) {
      const G = window.HGun; if (!G || !G.active) return;
      if (on) { G.freeze(true); G.hud(false); this.cine(true); G.cam((dt, c) => { this.applyCam(dt, c); if (pose) { try { pose(dt); } catch (e) { console.error(e); } } }); }
      else { G.cam(null); G.hud(true); G.freeze(false); this.cine(false); }
    },
    // a help line for the fight, once per part
    fightHelp() { this.tipLine(t(Input.touchMode ? 'c6_h_fightT' : 'c6_h_fight')); const run = this.run; this.at(this.k(9), () => { if (run === this.run) this.tipLine(''); }); },
    // somebody who must live: enemies close to him with a line to him wear him down; o: { get() -> [x, y, z] | null, label, onDead }
    guard(o) { this.guarded = Object.assign({ hp: 100, t: 0 }, o); this.onLeave(() => { this.guarded = null; this.chipDel('guard'); }); },
    guardTick(dt, A) {
      const g = this.guarded; if (!g || g.dead || this.failing) return; const p = g.get(); if (!p) { this.chipDel('guard'); return; }
      let n = 0; for (const e of HGun.actors()) { if (!e.alive || e.team === 0) continue; const d = Math.hypot(e.x - p[0], e.z - p[2]); if (d > 11) continue; let see = true; try { see = !!A.sp.sees([e.x, e.y + 1.5, e.z], [p[0], p[1] + 0.9, p[2]]); } catch (er) { see = true; } if (see) n += d < 5 ? 2 : 1; }
      if (n && !this.T.god) g.hp = Math.max(0, g.hp - dt * Math.min(4, n) * 4.2); else g.hp = Math.min(100, g.hp + dt * 2.5);
      this.chip('guard', g.label, null, g.hp < 35 ? '#ff5a4a' : '#ffc94a', g.hp / 100, g.hp < 35);
      if (g.hp <= 0) { g.dead = true; if (g.onDead) g.onDead(); }
    },
  });

  /* ============================================================================================ the prologue */
  Object.assign(S6, {
    prologue() {
      const run = this.run, T = this.H.T; let stage = 0;
      this.music('la_dawn', 0.25); this.amb(0.25, { night: 1 });
      const next = () => { if (run !== this.run) return; stage++; this.clearProps(); this.phone(null); this.cutLines(); this.moves = []; [room, board, lax, hide][stage - 1] ? [room, board, lax, hide][stage - 1]() : this.cut(() => this.go('night'), 0.6); };
      const fade = (fn, sec) => { HHud.fade(1, this.k(0.45)); this.at(this.k(0.55), () => { if (run !== this.run) return; fn(); this.fadeIn(sec || 0.7); }); };
      this.skipFn = () => { this.phone(null); this.cut(() => this.go('night'), 0.4); };
      // the man himself: always from behind, in his own light
      const erez = (x, z, h, pose) => this.put('erez', x, 0, z, h, pose || 'idle');
      const bag = (x, y, z, par) => { const g = new T.Group(); g.position.set(x, y, z); (par || this.scene).add(g); if (!par) this.props.push(g); this.box(0.52, 0.26, 0.26, 0x23262c, 0, 0, 0, { parent: g }); this.box(0.5, 0.03, 0.05, 0x101114, 0, 0.26, 0, { parent: g }); const tag = this.pic(0.11, 0.07, this.tex(128, 80, (c, w, h) => { c.fillStyle = '#f1ead6'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1d22'; c.font = '700 30px system-ui'; c.textAlign = 'center'; c.fillText('LAX', w / 2, 36); c.font = '600 16px system-ui'; c.fillText('TLV  ✈  LAX', w / 2, 62); }), 0.3, 0.16, 0.02, { parent: g, ry: PI / 2 }); return g; };
      const room = () => {
        this.useRoom({ bg: 0x05060a, amb: 0.16, sun: 0.05, sky: 0x41506e, gnd: 0x0a0a0c, grade: 0.3 });
        this.box(8, 0.1, 7, 0x2a2620, 0, -0.1, 0); this.box(8, 3, 0.2, 0x3a3c44, 0, 0, -3.5); this.box(0.2, 3, 7, 0x35373f, -4, 0, 0); this.box(0.2, 3, 7, 0x35373f, 4, 0, 0);
        this.box(2.1, 0.45, 1.5, 0x3b4252, -1.6, 0, -2.4); this.box(2.1, 0.12, 1.5, 0xb9b3a6, -1.6, 0.45, -2.4); this.box(1.6, 0.74, 0.7, 0x4a3524, 1.8, 0, -3);
        this.pic(2.2, 1.3, this.tex(256, 160, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a1024'); g.addColorStop(1, '#1b2a4a'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { c.fillStyle = i % 3 ? '#ffd9a0' : '#a8c8ff'; c.fillRect(Math.random() * w, 70 + Math.random() * 80, 2, 2); } c.fillStyle = '#0b0d14'; c.fillRect(w / 2 - 2, 0, 4, h); }), 0.6, 1.75, -3.38);
        const ph = this.box(0.08, 0.012, 0.16, 0x9fd0ff, 1.5, 0.75, -2.9, { emissive: 0x9fd0ff, glow: 1.4 }); this.lamp(0x9fc8ff, 0.9, 5, 1.5, 1.2, -2.6);
        erez(1.1, -1.9, PI, 'idle'); bag(-1.6, 0.57, -2.2);
        this.cam([2.6, 1.75, 0.6], [0.9, 1.25, -2.8], 40); this.camTo([2.0, 1.7, -0.2], [0.9, 1.3, -2.8], 38, 9);
        this.cine(true); this.fadeIn(1.0); this.title('c6_pro_card', 4.2);
        this.sceneTick = dt => { this.rigsTick(dt); this.movesTick(dt); };
        this.at(this.k(2.2), () => { this.sfx('ui'); this.thread(t('c6_pro_from'), [{ text: t('c6_pro_m1') }]); });
        this.at(this.k(6.4), () => { this.sfx('beep', { pitch: 0.8 }); this.thread(t('c6_pro_call'), [], t('c6_pro_cap1'), { text: t('c6_pro_call') + '…' }); });
        this.at(this.k(9.4), () => { this.thread(t('c6_pro_call'), [], t('c6_pro_cap1'), { text: t('c6_pro_noans'), off: true }); });
        this.at(this.k(11.6), () => { this.phone(null); this.walkTo('erez', -0.6, -1.6, 1.6, 'walk', () => { this.rig('erez').group.rotation.y = PI * 1.15; this.pose('erez', 'kneel', 0.35); }); this.camTo([1.6, 1.55, 0.9], [-1.2, 0.9, -2.3], 36, 3); });
        this.at(this.k(14.4), () => { this.sfx('ui'); this.thread(t('c6_pro_from'), [{ text: t('c6_pro_m1') }, { me: true, text: t('c6_pro_m2') }], t('c6_pro_cap2')); });
        this.at(this.k(18.2), () => fade(next));
      };
      const board = () => {
        this.useRoom({ bg: 0x0a0c12, amb: 0.42, sun: 0.2, sky: 0x9fb4d8, gnd: 0x1a1c22, grade: 0.2 });
        this.box(16, 0.1, 10, 0x8e9299, 0, -0.1, 0, { rough: 0.35 }); this.box(16, 5, 0.2, 0x2a2f3a, 0, 0, -4.2);
        const rows = [['LY 027', 'NEW YORK', '22:40', 'B4'], ['LY 005', 'LOS ANGELES · LAX', '23:55', 'C7'], ['LY 315', 'LONDON', '00:10', 'B2'], ['LY 081', 'BANGKOK', '00:35', 'D1'], ['LY 393', 'ROME', '01:05', 'C3']];
        this.pic(6.2, 2.5, this.tex(1024, 412, (c, w, h) => { c.fillStyle = '#0a0d14'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffc94a'; c.font = '700 40px system-ui, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(t('c6_pro_board'), 30, 38); c.font = '600 34px ui-monospace, monospace'; rows.forEach((r, i) => { const y = 108 + i * 62, hot = i === 1; if (hot) { c.fillStyle = 'rgba(255,201,74,.18)'; c.fillRect(14, y - 28, w - 28, 56); } c.fillStyle = hot ? '#ffe9b0' : '#b9c2d4'; c.fillText(r[0], 30, y); c.fillText(r[1], 220, y); c.fillText(r[2], 700, y); c.fillText(r[3], 880, y); }); }), 0, 2.45, -4.05);
        erez(0.55, -1.5, PI, 'idle'); const b = bag(0, 0, 0); b.position.set(1.0, 0.02, -1.6); b.rotation.y = 0.4;
        this.lamp(0xdfe8ff, 0.8, 12, 0, 4, -1);
        this.cam([1.5, 1.55, 2.6], [0.2, 1.95, -4], 46); this.camTo([1.25, 1.6, 1.5], [0.15, 2.1, -4], 40, 6);
        this.sceneTick = dt => this.rigsTick(dt);
        this.at(this.k(1.8), () => { this.sfx('ui'); this.phone((c, w, h) => { c.fillStyle = '#f3ecd9'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c2a55'; c.fillRect(0, 0, w, 34); c.fillStyle = '#fff'; c.font = '700 15px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t('c6_pro_tk'), w / 2, 17); c.fillStyle = '#1b1d22'; c.font = '700 44px system-ui'; c.fillText('TLV  →  LAX', w / 2, 84); c.font = '600 15px system-ui'; c.fillText('POR / EREZ', w / 2, 126); c.fillStyle = '#b3261e'; c.font = '700 15px system-ui'; c.fillText(t('c6_pro_one'), w / 2, 156); c.strokeStyle = '#1b1d22'; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(12, 174); c.lineTo(w - 12, 174); c.stroke(); }, ''); });
        this.at(this.k(6.6), () => fade(next));
      };
      const lax = () => {
        const W = this.useMap('night', 0); if (!W) { next(); return; }
        const ax = 2381, az = 1560, gy = W.ground(ax, az);
        const car = this.veh('lowrider', '#0b0b0d', ax + 2.2, az, 0, { seed: 4 });
        this.put('erez', ax + 2.2, gy, az - 4.4, 0, 'idle'); const b = bag(ax + 2.2, gy + 0.5, az - 3.7);
        this.cam([ax - 1.6, gy + 1.5, az - 8.6], [ax + 2.4, gy + 0.9, az - 2], 42); this.camTo([ax - 0.4, gy + 1.3, az - 7.4], [ax + 2.4, gy + 0.9, az - 2], 38, 7);
        this.title('c6_pro_card2', 3.8); this.amb(0.45, { la: 1, night: 1 }); this.sfx('jetFlyby');
        let tt = 0; this.sceneTick = dt => { this.rigsTick(dt); tt += dt; const k = clamp((tt - this.k(2.6)) / this.k(1.6), 0, 1); b.position.z = lerp(az - 3.7, az - 2.5, k); b.position.y = gy + lerp(0.5, 0.62, k); };
        this.at(this.k(1.2), () => this.tipLine(t('c6_pro_cap3')));
        this.at(this.k(4.6), () => { this.tipLine(''); this.sfx('ui'); this.thread(t('c6_pro_from'), [{ text: t('c6_pro_m3') }, { me: true, text: t('c6_pro_m4') }]); });
        this.at(this.k(10.2), () => fade(next));
      };
      const hide = () => {
        this.garageSet({ dark: true }); this.put('erez', -1.2, 0, -5.35, PI, 'tinker'); this.lamp(0xffd9a0, 0.55, 7, -1.2, 2.2, -5.2);
        this.cam([2.6, 1.7, 0.2], [-1.2, 1.1, -5.6], 40); this.camTo([1.4, 1.6, -1.4], [-1.2, 1.1, -5.6], 36, 6);
        this.sceneTick = dt => this.rigsTick(dt); this.tipLine(t('c6_pro_cap4'));
        this.at(this.k(5.6), () => { this.tipLine(''); this.cut(() => this.go('night'), 0.7); });
      };
      next();
    },
    // Erez's garage: the hideout he sets up before the attack (the prologue's last shot; mission 4's room). 20 x 14 m.
    garageSet(o) {
      o = o || {};
      this.useRoom({ bg: 0x07080b, amb: o.dark ? 0.2 : 0.5, sun: o.dark ? 0.08 : 0.32, sky: o.dark ? 0x5a6274 : 0xbfc6d4, gnd: 0x16171a, grade: 0.22, fog: [0x07080b, 14, 40] });
      this.box(20, 0.1, 14, 0x55575c, 0, -0.1, 0, { rough: 0.6 }); this.box(20, 5, 0.3, 0x6c6a64, 0, 0, -7); this.box(0.3, 5, 14, 0x64625c, -10, 0, 0); this.box(0.3, 5, 14, 0x64625c, 10, 0, 0); this.box(20, 0.2, 14, 0x2c2d31, 0, 5, 0);
      this.box(7, 4.2, 0.2, 0x3d4a5c, 5, 0, 7, { metal: 0.5, rough: 0.5 }); this.box(13, 5, 0.3, 0x6c6a64, -3.5, 0, 7);     // the roller door and the front wall
      this.box(4.2, 0.9, 0.9, 0x4a3a2a, -1.2, 0, -6.2); this.box(4.2, 0.06, 0.9, 0x8d8f93, -1.2, 0.9, -6.2, { metal: 0.6, rough: 0.4 });   // the bench
      this.box(0.5, 0.26, 0.34, 0xe9e9e4, -2.4, 0.96, -6.2); this.box(0.2, 0.05, 0.06, 0xd33a2c, -2.4, 1.22, -6.03);   // the first-aid box
      this.box(1.9, 0.5, 0.8, 0x5b4636, -6.6, 0, -5.6); this.box(1.9, 0.5, 0.25, 0x5b4636, -6.6, 0.5, -5.9);       // an old sofa
      this.box(1.2, 1.8, 0.5, 0x8c2f27, 8.6, 0, -6.3, { metal: 0.4 }); this.cyl(0.3, 0.9, 0x2f6fb0, 7.2, 0, -6.2); this.cyl(0.3, 0.9, 0xb03a2f, 6.4, 0, -6.3);
      this.box(2.6, 0.04, 1.4, 0x23252a, 3.4, 0, -1.2);   // an oil-stained mat where the cars stand
      if (!o.dark) { this.lamp(0xffe6c0, 1.3, 14, -1, 4.2, -3); this.lamp(0xdfe8ff, 0.9, 14, 5, 4.2, 1); }
      return { bench: [-1.2, -5.2], sofa: [-6.6, -4.6], door: [5, 6] };
    },
  });
  S6.def('pro', function () { this.prologue(); });

  /* ============================================================================================ the villa (02:47, mission 1) */
  const UP = 3.5;                                 // the upper floor
  const DRIVE = { x: 23, z: 12 }, POOLN = { x: 5.5, z: 9 };
  // the plot: x -30..30, z -26..30 (north = -z). The house: x -16..12, z -22..-6, two floors and a balcony over the yard.
  function villaBuild(A) {
    const W = 0xe9e5dc, W2 = 0xd9d3c6, WOOD = 0x8a6a48, DARK = 0x2a2c31, GL = { color: 0x9fd8e8, alpha: 0.32, rough: 0.1, metal: 0.2, smat: 'glass', see: true };
    // the plot's walls; a gate to the south, the driveway out to the east
    A.box(-30, -26.4, 30, -26, { h: 2.8, color: W2 }); A.box(-30.4, -26, -30, 30, { h: 2.8, color: W2 }); A.box(30, -26, 30.4, 8, { h: 2.8, color: W2 }); A.box(30, 16, 30.4, 30, { h: 2.8, color: W2 });
    A.box(-30, 30, -5, 30.4, { h: 2.8, color: W2 }); A.box(5, 30, 30, 30.4, { h: 2.8, color: W2 });
    A.box(-5, 30, 0, 30.3, { h: 2.6, color: 0x1d1f24, tag: 'gate', smat: 'metal' }); A.box(0, 30, 5, 30.3, { h: 2.6, color: 0x1d1f24, tag: 'gate', smat: 'metal' });
    // paving: the terrace, the pool deck, the drive
    A.deco(30, 0.04, 9, 0xbdb6a6, -2, 0, -1.5); A.deco(20, 0.04, 14, 0xc9c2b2, -5, 0, 9); A.deco(12, 0.04, 44, 0x6f7076, 23, 0, 4); A.deco(10, 0.04, 6, 0x6f7076, 2, 0, 27);
    // ---- the ground floor (3.2 m)
    const g = (x0, z0, x1, z1, o) => A.box(x0, z0, x1, z1, Object.assign({ h: 3.2, color: W }, o || {}));
    g(-16, -22.2, 12, -21.8); g(-16.2, -22, -15.8, -6); g(11.8, -22, 12.2, -13); g(11.8, -10, 12.2, -6);           // north, west, east (a side door)
    g(-16, -6.2, -9, -5.8); g(5, -6.2, 12, -5.8);                                                                   // south: walls either side of the glass
    [[-9, -6.4], [-6.4, -3.6], [-1, 2], [2, 5]].forEach((s, i) => A.box(s[0], -6.1, s[1], -5.9, Object.assign({ h: 2.6, tag: 'glass' + i, breakable: 30 }, GL)));   // sliding glass; the middle stands open
    A.deco(14, 0.6, 0.4, W, -2, 2.6, -6);
    g(-10.2, -22, -9.8, -18.2); g(-10.2, -15.8, -9.8, -13); g(-16, -13.2, -10, -12.8);                               // the media room
    A.box(-10.15, -18.2, -9.85, -15.8, { h: 2.4, color: 0x5a3f2a, tag: 'mdoor', smat: 'wood' });                    // its jammed door
    g(4.8, -22, 5.2, -18); g(4.8, -15.5, 5.2, -13); g(5, -13.2, 12, -12.8);                                           // the kitchen
    A.box(4.85, -18, 5.15, -15.5, { h: 2.4, color: 0x5a3f2a, tag: 'kdoor', smat: 'wood' });
    A.ramp(-8, -21.8, 0, -19.9, 0, UP, 'x', WOOD); g(-8, -19.9, 0.4, -19.6);                                         // the stairs along the north wall
    // furniture = cover
    const low = (x0, z0, x1, z1, c, h, o) => A.box(x0, z0, x1, z1, Object.assign({ h: h || 0.95, color: c, cover: 'low', smat: 'wood' }, o || {}));
    low(-1, -9.6, 3, -8.5, 0x3d4552); low(3, -11.6, 4.1, -8.5, 0x3d4552); low(-8.6, -9.2, -7.4, -8); low(-6.2, -13.6, -3.4, -12.1, 0x1f5a3a, 0.9); low(0, -17, 3, -15.6, 0x6b4a30, 0.85);
    low(7, -18.6, 10.6, -17.4, 0xd8d4cc, 1.0); A.box(11, -21.6, 11.7, -14, { h: 2.2, color: 0xcfd2d6, smat: 'metal' });           // the island; the fridge wall
    A.deco(2.6, 1.4, 0.12, 0x0c0d10, -12.9, 1.0, -21.6, { emissive: 0x3a6ea8, glow: 0.8, power: true });               // the media room's screen
    low(-14.6, -17.5, -11.4, -16.3, 0x4a4038);
    A.deco(0.5, 0.06, 0.5, 0xd9a35a, 1, 0.97, -9.05); A.deco(2.6, 0.05, 1.3, 0x174a30, -4.8, 0.9, -12.85);             // the pizza box; the cloth of the pool table
    A.lampAt(-3, 3.05, -11, 0xffe2b0, 1.2, 15); A.lampAt(8.5, 3.05, -17.5, 0xfff0d8, 0.9, 10); A.lampAt(-12.8, 3.05, -17, 0xcfe0ff, 0.7, 9);
    // ---- the upper floor: slabs (the stair well stays open), walls, rooms
    A.slab(-16, -22, -8, -6, UP, W2); A.slab(-8, -19.9, 12, -6, UP, W2); A.slab(0, -22, 12, -19.9, UP, W2); A.slab(-16, -6, 12, -1, UP, 0xa58a68, { smat: 'wood' });
    const u = (x0, z0, x1, z1, o) => A.box(x0, z0, x1, z1, Object.assign({ y0: UP, h: 2.9, color: W }, o || {}));
    u(-16, -22.2, 12, -21.8); u(-16.2, -22, -15.8, -6); u(11.8, -22, 12.2, -6);
    u(-16, -6.2, -12, -5.8); u(-9, -6.2, -3, -5.8); u(0, -6.2, 6, -5.8); u(9, -6.2, 12, -5.8);                      // three doors onto the balcony
    u(-4.2, -19.9, -3.8, -12); u(3.8, -22, 4.2, -13);
    A.box(-13.6, -11, -10.6, -9, { y0: UP, h: 0.6, color: 0x7d8796, cover: 'low', smat: 'wood' }); A.box(6.4, -17, 9.6, -15, { y0: UP, h: 0.6, color: 0x8a7d70, cover: 'low', smat: 'wood' }); A.box(-1.4, -12, 1.4, -11.2, { y0: UP, h: 1.0, color: 0x5b4636, cover: 'low', smat: 'wood' });
    A.deco(28.6, 0.3, 21.6, W2, -2, UP + 2.9, -11.6);                                                                // the roof (over the balcony too)
    [-16, -12, -8, -4, 0, 4].forEach((x, i) => A.box(x, -1.15, x + 4, -1.0, Object.assign({ y0: UP, h: 1.05, cover: 'low', tag: 'rail' + i, breakable: 40 }, GL)));
    A.box(8, -1.15, 9.4, -1.0, Object.assign({ y0: UP, h: 1.05, cover: 'low', tag: 'rail6', breakable: 40 }, GL));
    A.box(-16.15, -6, -16, -1, { y0: UP, h: 1.05, color: W, cover: 'low' }); A.box(12, -6, 12.15, -1, { y0: UP, h: 1.05, color: W, cover: 'low' });
    A.box(11.4, -1.15, 12, -1.0, { y0: UP, h: 1.05, color: W, cover: 'low' });
    A.sp.link(10.4, -1.3, UP, 10.4, 0.6, 0, { kind: 'drop' });                                                       // off the balcony's east end, onto the terrace
    [-15.6, -5.5, 4.6, 11.6].forEach(x => A.box(x - 0.2, -1.4, x + 0.2, -1.0, { h: UP - 0.3, color: W }));          // the balcony's posts
    A.lampAt(2, UP + 2.75, -3.5, 0xffe2b0, 1.0, 13); A.lampAt(-10, UP + 2.75, -14, 0xffe2b0, 0.8, 12);
    // ---- the yard: the pool (nobody walks in; bullets cross it), planters, the grill, palms
    A.box(-12, 5, 2, 13, { h: 1.1, color: null, see: true, shoot: true }); A.deco(14, 0.06, 8, 0x1c6f8f, -5, 0.02, 9, { emissive: 0x2aa6c8, glow: 0.55, rough: 0.15 }); A.deco(14.6, 0.14, 0.3, W, -5, 0, 4.85); A.deco(14.6, 0.14, 0.3, W, -5, 0, 13.15); A.deco(0.3, 0.14, 8.6, W, -12.15, 0, 9); A.deco(0.3, 0.14, 8.6, W, 2.15, 0, 9);
    const pl = (x0, z0, x1, z1) => { A.box(x0, z0, x1, z1, { h: 1.0, color: 0xcfc8b8, cover: 'low' }); A.deco(Math.abs(x1 - x0) - 0.2, 0.5, Math.abs(z1 - z0) - 0.2, 0x2f5a34, (x0 + x1) / 2, 1.0, (z0 + z1) / 2); };
    pl(4, 1.6, 7.4, 2.6); pl(-15, -0.4, -12, 0.6); pl(5, 6, 6, 9.4); pl(-4.4, 16, -1, 17); pl(8, 18, 11.4, 19); pl(-18, 8, -17, 12); pl(-22, 18, -19, 19); pl(14, 1, 15, 5); pl(15, 20, 19, 21); pl(-9, 21, -6, 22);
    A.box(4.2, 13.6, 5.4, 14.4, { h: 1.0, color: 0x2a2c31, cover: 'low', smat: 'metal' });                              // the grill
    [[-24, -2], [-24, 24], [12, 26], [26, -22], [-20, -24]].forEach(p => { A.sp.circle(p[0], p[1], 0.35, { h: 6 }); A.deco(0.5, 7.5, 0.5, 0x6b5a45, p[0], 0, p[1]); A.deco(3.4, 0.5, 3.4, 0x2f5a34, p[0], 7.3, p[1]); });
    // the carport on the drive
    [[18, -18], [28, -18], [18, -8], [28, -8]].forEach(p => A.box(p[0] - 0.15, p[1] - 0.15, p[0] + 0.15, p[1] + 0.15, { h: 2.6, color: DARK, smat: 'metal' })); A.deco(11, 0.2, 11, DARK, 23, 2.6, -13);
    A.lampAt(23, 2.45, -13, 0xdfe8ff, 0.9, 16);
    // where the three cars stop (their boxes come on when they have)
    [[-3.6, 24.2], [3, 21.4], [9.4, 26]].forEach((p, i) => A.box(p[0] - 1.1, p[1] - 2.5, p[0] + 1.1, p[1] + 2.5, { h: 1.75, color: null, tag: 'suv', cover: 'high', smat: 'metal' }));
  }
  const SUVS = [{ x: -3.6, z: 24.2, h: PI, z0: 52 }, { x: 3, z: 21.4, h: PI + 0.28, z0: 60 }, { x: 9.4, z: 26, h: PI - 0.3, z0: 70 }];
  const GATE = [[0, 27.5], [-2.5, 28.5], [2.5, 28.5], [6, 28], [-6, 27.5]], EAST = [[28.5, 11], [28.5, 13.5]], WEST = [[-27, 6], [-27, 14]];

  Object.assign(S6, {
    villaCars(A, parked) {
      const cars = [], W0 = this.world();
      for (const s of SUVS) { let r = null; try { r = HLAKit.vehicle('suv', { color: '#0b0b0d', seed: 3 + cars.length, lights: true }); } catch (e) { r = null; } if (!r) continue; r._own = true; r.group.position.set(s.x, 0, parked ? s.z : s.z0); r.group.rotation.y = s.h; A.scene.add(r.group); this.props.push(r); cars.push({ rig: r, s, z: parked ? s.z : s.z0 }); }
      A.cars = cars; A.sp.set('suv', !!parked); if (parked) { A.sp.set('gate', false); A.hide('gate', true); }
      return cars;
    },
    villaArena(o) {
      return this.arena(Object.assign({ bounds: [-30.4, -26.4, 30.4, 30.4], yMax: 12, preset: 'night', ground: 0x3f4a36, shadow: 44, backdrop: [140, -2050], alt: 240, exposure: 1.2, build: villaBuild }, o));
    },

    /* ---- 02:47: the balcony; the laser; the gate comes down */
    night() {
      const run = this.run, ch = this.save.choice;
      const A = this.villaArena({ peace: true, active: 'ido',
        members: [{ id: 'ido', x: 3.4, z: -2.5, y: UP, h: -0.45 }, { id: 'gefen', x: 2.0, z: -2.4, y: UP, h: 0.35 }, { id: 'hadar', x: -8, z: -8.6, h: PI / 2 }, { id: 'yoav', x: 1, z: -10.3, h: 0 }, { id: 'dolev', x: -6.6, z: -11.4, h: PI / 2 }, { id: 'nehorai', x: -3, z: -11.3, h: -PI / 2 }],
        tick: (dt, A) => tick(dt, A) });
      if (!A) return;
      const cars = this.villaCars(A, false); let burst = -1, down = 0, dot = null, tt = 0;
      const R = id => { const a = A.member(id); return a ? a.rig : null; };
      const pose = dt => {   // after HGun has posed them: who sits, who leans over the table, who goes down
        tt += dt;
        try { const y = R('yoav'); if (y) { y.setPose('sit', tt, 1); y.group.position.set(1, 0.32, -9.25); y.group.rotation.y = 0; } const h = R('hadar'); if (h) { h.setPose('lean', tt, 1); } const d = R('dolev'); if (d) d.setPose('point', tt, 0.5); const n = R('nehorai'); if (n) n.setPose('crossed', tt, 0.3);
          if (down > 0) { const k = clamp((tt - down) / 0.35, 0, 1); for (const id of ['ido', 'gefen']) { const r = R(id); if (r) { r.setPose('cover', tt, k); r.group.position.y = UP - 0.25 * k; } } } } catch (e) {}
      };
      this.arenaCine(true, pose); this.music('la_dawn', 0.3); this.amb(0.35, { night: 1, la: 0.3 });
      this.cam([-14, 1.7, -7.2], [-2, 1.2, -11.5], 46); this.camTo([-11, 1.6, -7.6], [0, 1.1, -10.5], 44, 7); this.fadeIn(1.0); this.title('c6_v_card', 4);
      const end = () => { if (run !== this.run) return; this.cut(() => this.go('siege'), 0.35); };
      this.skipFn = end;
      const tick = (dt, A) => {
        if (burst >= 0) { burst += dt; cars.forEach((c, i) => { const k = clamp((burst - i * 0.28) / 1.5, 0, 1), e = 1 - (1 - k) * (1 - k); c.z = lerp(c.s.z0, c.s.z, e); c.rig.group.position.z = c.z; this.spin(c.rig, 22 * (1 - k), dt); }); }
        if (dot) { const g = A.member('gefen'); if (g) dot.position.set(g.x + 0.02 + Math.sin(tt * 9) * 0.012, UP + 1.33, g.z + 0.17); }
      };
      this.lines([1.4, ['dolev', 'c6_v_d1'], ['yoav', 'c6_v_y1'], ['news', ch === 'B' ? 'c6_v_newsB' : 'c6_v_newsA'], ['nehorai', ch === 'B' ? 'c6_v_nB' : 'c6_v_nA'],
        () => { this.cam([6.6, UP + 1.7, 0.6], [2.4, UP + 1.45, -2.6], 40); this.camTo([5.8, UP + 1.65, 0.2], [2.6, UP + 1.45, -2.6], 36, 12); },
        0.5, ['gefen', 'c6_v_g1'], ['ido', 'c6_v_i1'], ['gefen', 'c6_v_g2'], 0.9,
        () => { // the glove hums; a red dot on Gefen's chest
          this.sfx('riser'); const T = this.H.T; dot = new T.Mesh(new T.SphereGeometry(0.022, 8, 6), new T.MeshBasicMaterial({ color: 0xff2a1c, toneMapped: false })); dot.userData.c6 = true; this.own(dot);
          this.cam([3.3, UP + 1.5, -0.9], [2.0, UP + 1.3, -2.4], 30); },
        1.3, ['ido', 'c6_v_i2'],
        () => { down = tt; if (dot) dot.visible = false; this.sfx('gunSniper'); for (let i = 0; i < 6; i++) { A.sp.set('rail' + i, false); A.hide('rail' + i, i === 2 || i === 3 || i === 4); } try { A.fx.burst('glass', 2.6, UP + 1.1, -1.05, { n: 40, speed: 5, spread: 1 }); } catch (e) {} this.sfx('glassBig'); this.music(null, 0); try { HAudio.music(null); } catch (e) {} },
        0.7,
        () => { burst = 0; this.sfx('crash'); A.sp.set('gate', false); A.hide('gate', true); try { A.fx.burst('dust', 0, 1.2, 29.5, { n: 50, speed: 7, spread: 1.2 }); } catch (e) {} this.cam([-9, 2.2, 15], [0, 1.2, 27], 48); this.camTo([-7, 1.9, 13], [2, 1.0, 23], 44, 2.6); },
        2.4, () => { this.cam([-8.5, 1.65, -9.6], [-3, 1.5, -11.3], 38); }, ['nehorai', 'c6_v_n1'], 0.3], end);
    },

    /* ---- mission 1a: Ido holds the house */
    siege() {
      const run = this.run, F = this.save.flags, G = HGun;
      const A = this.villaArena({ active: 'ido',
        members: [{ id: 'ido', x: 3.4, z: -3.2, y: UP, h: 0 }, { id: 'gefen', x: 0.5, z: -3.6, y: UP, h: 0 }, { id: 'hadar', x: -10.5, z: -3.4, y: UP, h: 0 }, { id: 'dolev', x: 8.5, z: -19.8, h: PI }, { id: 'yoav', x: -13, z: -19, h: PI / 2 }, { id: 'nehorai', x: -5, z: -9, h: 0 }],
        onEvent: (ev, A) => event(ev, A), tick: (dt, A) => tick(dt, A) });
      if (!A) return;
      this.villaCars(A, true); for (let i = 2; i <= 4; i++) { A.sp.set('rail' + i, false); A.hide('rail' + i, true); }
      G.setAway('dolev', true); G.setAway('yoav', true); G.setAway('nehorai', true); for (const id of ['dolev', 'yoav', 'nehorai']) { const a = A.member(id); if (a && a.rig) a.rig.group.visible = false; }
      let ph = 0, useD = null, useY = null;
      this.music('la_war', 1.2); this.amb(0.6, { night: 1, battle: 1 }); this.card(1, 4.5); this.fadeIn(0.5); this.fightHelp();
      A.obj('c6_o1', ['c6_o1a']); this.say('ido', 'c6_1_i1'); this.at(this.k(3.5), () => this.say('hadar', 'c6_1_h1'));
      G.barrel(4.8, 0, 15.2, { r: 6.5, dmg: 190, tag: 'gas' }); this.at(this.k(9), () => { if (ph === 0) this.say('gefen', 'c6_1_gas'); });
      G.wave([foe('rush'), foe('cover'), foe('cover'), foe('rush'), foe('flank'), foe('cover')], { from: GATE, tag: 'w1', delay: 1.2, gap: 1.0 });
      const power = () => { ph = 1; A.power(false); this.toast('c6_t_power', '#ff9a4a'); this.sfx('switchDown'); this.say('ido', 'c6_1_pw'); try { A.look.set('night', 0); } catch (e) {}
        A.obj('c6_o1', ['c6_o1a', 'c6_o1b'], [5.6, 0.2, -16.8], 1.4); this.at(this.k(2.2), () => this.say('dolev', 'c6_1_d1', { radio: true }));
        G.wave([foe('rush'), foe('cover'), foe('rush'), foe('shield'), foe('cover')], { from: [[-2, -4], [-1, 1], [3, 0], [-6, 2], [8, -8.5]], tag: 'w2', delay: 1.5, gap: 1.3 });
        useD = G.use({ x: 4.4, z: -16.8, r: 1.9, label: t('c6_u_dolev'), hold: 0.9, once: true, onUse: () => freeD(), bot: true });
        G.hint(null); };
      const freeD = () => { if (ph !== 1) return; ph = 2; A.sp.set('kdoor', false); A.hide('kdoor', true); this.sfx('door'); this.sfx('impact'); G.setAway('dolev', false); const a = A.member('dolev'); if (a && a.rig) a.rig.group.visible = true; G.teleport('dolev', 6.4, -16.8, 0, -PI / 2);
        this.say('dolev', 'c6_1_d2'); this.toast2('c6_t_saved', { n: this.nameOf('dolev') }); this.sfx('checkpoint');
        A.obj('c6_o1', ['c6_o1a', 'c6_o1b', 'c6_o1c'], [-9.2, 0.2, -17], 1.4); this.at(this.k(2.4), () => this.say('yoav', 'c6_1_y1', { radio: true }));
        useY = G.use({ x: -9.3, z: -17, r: 1.9, label: t('c6_u_door'), hold: 1.1, once: true, onUse: () => freeY(), bot: true }); };
      const freeY = () => { if (ph !== 2) return; ph = 3; A.sp.set('mdoor', false); A.hide('mdoor', true); this.sfx('door'); this.sfx('impact'); try { A.fx.burst('dust', -10, 1.2, -17, { n: 24, speed: 3 }); } catch (e) {}
        this.say('yoav', 'c6_1_y2'); this.sfx('checkpoint'); A.obj('c6_o1', ['c6_o1a', 'c6_o1b', 'c6_o1c', 'c6_o1d']);
        G.wave([foe('cover'), foe('rush'), foe('rush'), foe('flank')], { from: [[-2, -3], [3, 1], [10, -8.5], [-5, 3]], tag: 'w3', delay: 1.0, gap: 1.1 }); };
      const hit = () => { if (ph !== 3) return; ph = 4; // Nehorai goes down by the pool; the control passes to Gefen
        this.winFn = null; this.put('nehorai', 7.2, 0, 3.4, 0.5, 'run'); const nr = this.rig('nehorai');
        this.arenaCine(true, dt => this.rigsTick(dt)); this.cam([10.5, 1.5, 12.5], [6.4, 1.1, 6], 44); this.camTo([9.2, 1.4, 12.8], [5.8, 0.6, 8.6], 40, 2.4);
        this.say('nehorai', 'c6_1_n1'); this.walkTo('nehorai', POOLN.x, POOLN.z, 1.5, 'run', () => { try { A.fx.tracer(8, 1.4, 27, POOLN.x, 1.2, POOLN.z, { color: 0xffb07a }); A.fx.burst('dust', POOLN.x, 1.25, POOLN.z, { n: 10, speed: 2 }); } catch (e) {} this.sfx('gunRifle'); this.sfx('hitBody'); this.pose('nehorai', 'dieBack', 1); nr.c6.t0 = 0; let k = 0; const mv = { tick: dt => { k += dt / 0.7; try { nr.setPose('dieBack', 0, clamp(k, 0, 1)); } catch (e) {} nr.c6 = null; if (k >= 1) mv.done = true; } }; this.moves.push(mv); });
        this.at(this.k(2.3), () => { this.cam([1.8, UP + 1.6, -2.2], [0.4, UP + 1.5, -3.6], 34); this.say('gefen', 'c6_1_g1'); });
        this.at(this.k(4.2), () => { this.toast('c6_t_switch', '#ffc94a'); this.cut(() => this.go('pool'), 0.5); }); };
      const event = ev => { if (ev.type === 'allDead') { if (ev.tag === 'w1' && ph === 0) this.at(0.6, power); else if (ev.tag === 'w3' && ph === 3) this.at(0.8, hit); } };
      const tick = (dt, A) => {};
      this.winFn = () => { if (ph === 0) { G.win(); } else if (ph === 1) { G.win(); freeD(); } else if (ph === 2) { G.win(); freeY(); } else if (ph === 3) { G.win(); this.at(0.2, hit); } if (ph < 4) this.winFn = this._w; };
      this._w = this.winFn;
      this.info = () => ({ ph, foes: G.count(), cur: G.current && G.current.id, power: A.powerOn });
    },

    /* ---- mission 1b: Gefen brings Nehorai to the driveway; Hadar covers from the balcony */
    pool() {
      const run = this.run, G = HGun, T = this.H.T;
      const A = this.villaArena({ active: 'gefen',
        members: [{ id: 'gefen', x: -1.8, z: -4.4, h: 0 }, { id: 'ido', x: 0.6, z: -7.4, h: 0 }, { id: 'dolev', x: 3.6, z: -7.6, h: 0 }, { id: 'hadar', x: 6, z: -2.6, y: UP, h: 0, loadout: ['LONGSHOT', 'VESPER 9'] }],
        onEvent: (ev, A) => event(ev, A), tick: (dt, A) => tick(dt, A) });
      if (!A) return;
      this.villaCars(A, true); for (let i = 0; i <= 6; i++) { A.sp.set('rail' + i, false); A.hide('rail' + i, true); } for (const g of ['kdoor', 'mdoor', 'glass0', 'glass1']) { A.sp.set(g, false); A.hide(g, true); }
      A.power(false); G.hold('hadar', [6, UP, -2.4, 0], { fight: true });
      const nr = this.put('nehorai', POOLN.x, 0, POOLN.z, 0.5, 'dieBack'); let nk = 1, ph = 0, trail = [], np = { x: POOLN.x, z: POOLN.z, y: 0 }, said = 0, pick = null, pk = null, holdT = 0;
      this.music('la_war', 1.6); this.amb(0.6, { night: 1, battle: 1 }); this.fadeIn(0.5);
      this.toast2('c6_t_ctl', { n: this.nameOf('gefen') }); A.obj('c6_o1', ['c6_o1e'], [POOLN.x, 0.3, POOLN.z], 1.6); this.at(this.k(1.4), () => this.say('hadar', 'c6_1_h2', { radio: true }));
      G.barrel(4.8, 0, 15.2, { r: 6.5, dmg: 190, tag: 'gas' });
      G.wave([foe('cover'), foe('cover'), foe('rush'), foe('flank'), foe('cover'), foe('rush')], { from: GATE.concat(WEST), tag: 'p1', delay: 0.8, gap: 1.0 });
      this.guard({ label: t('c6_neh'), get: () => [np.x, np.y, np.z], onDead: () => this.failCard('c6_f_neh', 'c6_f_nehS') });
      const up = () => { if (ph !== 0) return; ph = 1; this.sfx('checkpoint'); nk = 1; A.obj('c6_o1', ['c6_o1e', 'c6_o1g'], [DRIVE.x, 0.3, DRIVE.z], 3);
        G.wave([foe('rush'), foe('cover'), foe('rush'), foe('cover'), foe('shield')], { from: GATE.concat(EAST), tag: 'p2', delay: 2.5, gap: 1.6 }); };
      pick = G.use({ x: POOLN.x, z: POOLN.z, r: 2.1, label: t('c6_u_neh'), hold: 1.0, once: true, onUse: () => up(), bot: true });
      const arrive = () => { if (ph !== 1) return; ph = 2; holdT = this.T.fast ? 2 : 16; A.obj('c6_o1', ['c6_o1e', 'c6_o1g', 'c6_o1h']);
        G.wave([foe('rush'), foe('cover'), foe('flank'), foe('rush')], { from: GATE.concat(WEST), tag: 'p3', delay: 1.0, gap: 1.8 }); };
      const out = () => { if (ph !== 2) return; ph = 3; this.winFn = null; this.guarded = null; this.chipDel('guard');
        let r = null; try { r = HLAKit.vehicle('pickup', { color: '#3a4046', seed: 8, lights: true }); } catch (e) { r = null; }
        if (r) { r._own = true; r.group.position.set(46, 0, 12); r.group.rotation.y = -PI / 2; A.scene.add(r.group); this.props.push(r); pk = { rig: r, t: 0 }; }
        this.sfx('tyreScreech', { duration: 1.2 }); this.arenaCine(true, dt => this.rigsTick(dt)); this.cam([17, 1.6, 17.5], [25, 1.2, 12], 46); this.camTo([18.5, 1.5, 16.5], [24.5, 1.2, 12.2], 42, 2.2);
        this.at(this.k(1.9), () => this.say('dolev', 'c6_1_d3')); this.at(this.k(4.2), () => this.cut(() => this.go('hills'), 0.6)); };
      const event = ev => {};
      const tick = (dt, A) => {
        const g = A.member('gefen'); if (!g) return;
        if (ph === 0) { try { nr.setPose('dieBack', 0, 1); } catch (e) {} }
        else if (ph >= 1 && ph < 3) {   // he limps after Gefen along Gefen's own trail
          const last = trail[trail.length - 1]; if (!last || Math.hypot(g.x - last[0], g.z - last[1]) > 0.8) trail.push([g.x, g.z, g.y]);
          nk = Math.max(0, nk - dt / 0.9); let moving = false;
          if (nk <= 0 && trail.length && ph === 1) { while (trail.length > 1 && Math.hypot(trail[0][0] - np.x, trail[0][1] - np.z) < 0.5) trail.shift(); const tg = trail[0], dG = Math.hypot(g.x - np.x, g.z - np.z); if (dG > 1.7) { const dx = tg[0] - np.x, dz = tg[1] - np.z, d = Math.hypot(dx, dz) || 1, v = Math.min(d, 2.5 * dt * (this.T.fast ? 3 : 1)); np.x += dx / d * v; np.z += dz / d * v; np.y = tg[2] || 0; nr.group.rotation.y = Math.atan2(dx, dz); moving = true; } }
          nr.group.position.set(np.x, np.y, np.z); try { if (nk > 0) nr.setPose('dieBack', 0, nk); else nr.setPose(ph === 2 ? 'kneel' : moving ? 'walk' : 'idle', A.t, 1); } catch (e) {}
          const dD = Math.hypot(np.x - DRIVE.x, np.z - DRIVE.z);
          if (ph === 1 && !said && Math.hypot(np.x - POOLN.x, np.z - POOLN.z) > 7) { said = 1; this.lines([['nehorai', 'c6_1_n2'], ['gefen', 'c6_1_g2']]); }
          if (ph === 1 && dD < 5.5) arrive();
          if (ph === 2) { holdT -= dt; if (holdT <= 0) out(); }
        }
        if (pk) { pk.t += dt; const k = clamp(pk.t / 1.6, 0, 1), e = 1 - (1 - k) * (1 - k); pk.rig.group.position.x = lerp(46, 26.5, e); this.spin(pk.rig, 16 * (1 - k), dt); }
        this.guardTick(dt, A);
      };
      this.winFn = () => { if (ph === 0) { G.win(); G.teleport('gefen', POOLN.x + 1, POOLN.z + 1, 0, 0); up(); this.winFn = this._w; } else if (ph === 1) { G.win(); G.teleport('gefen', DRIVE.x, DRIVE.z, 0, 0); np.x = DRIVE.x - 1.5; np.z = DRIVE.z; trail = []; arrive(); this.winFn = this._w; } else if (ph === 2) { holdT = 0; } };
      this._w = this.winFn;
      this.info = () => ({ ph, foes: G.count(), neh: this.guarded ? Math.round(this.guarded.hp) : null, np: [Math.round(np.x), Math.round(np.z)], hold: Math.round(holdT) });
    },
    toast2(key, vars, color) { try { HHud.toast(t(key, vars), color || '#7dffb0'); } catch (e) {} },
  });
  S6.def('night', function () { this.night(); });
  S6.def('siege', function () { this.siege(); });
  S6.def('pool', function () { this.pool(); });
})();
