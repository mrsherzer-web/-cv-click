/* Chapter 5 "PREMIERE", the rest of scenes 02-03 (src/heist/crewstory5c.js), mixed into HCrewStory5.
   air     Ido in the helicopter: keep the van and Sunny's escort in the frame, then mark the one passage with a real roof
   cargo   Hadar, first person in the van's cargo bay: the crates slide on every turn; the buckle on the POD blinks when the Director speaks
   run     Yoav again: lose the camera trucks (if the buckle was thrown), Sunny stays behind, the hit, the call from seat 12
   garage  the reel on the old projector (turn the wheel to frame the picture), the staff card, the poster
   roam    free roam from the garage to Dolev's marker by the studio; the optional talk on a straight drive */
(function () {
  'use strict';
  const S5 = window.HCrewStory5; if (!S5) return;
  const clamp = S5.clamp, lerp = S5.lerp, ease = S5.ease, PI = Math.PI;
  const LOOP = [[681, 2540], [681, 2240], [781, 2240], [781, 2540]], LLEN = [300, 100, 300, 100], LTOT = 800;   // the block the van circles under Ido
  const loopAt = (s, o) => {
    s = ((s % LTOT) + LTOT) % LTOT; let i = 0; while (s > LLEN[i]) { s -= LLEN[i]; i++; }
    const a = LOOP[i], b = LOOP[(i + 1) % 4], k = s / LLEN[i]; o.x = lerp(a[0], b[0], k); o.z = lerp(a[1], b[1], k); o.h = Math.atan2(b[0] - a[0], b[1] - a[1]);
    // round the corner: the last / first 9 m blend the heading
    const c = LOOP[(i + 2) % 4], h2 = Math.atan2(c[0] - b[0], c[1] - b[1]), left = LLEN[i] - s; if (left < 9) { let d = h2 - o.h; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; o.h += d * (1 - left / 9) * 0.5; }
    else if (s < 9) { const p = LOOP[(i + 3) % 4], h0 = Math.atan2(a[0] - p[0], a[1] - p[1]); let d = h0 - o.h; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; o.h += d * (1 - s / 9) * 0.5; }
    return o;
  };
  const GAR = { x: 1650, z: 700 }, STU = (S5.GEO && S5.GEO.STUDIO) || { x: -219, z: -1460 };

  Object.assign(S5, {
    // a street route between two points (HLA's roads, no river bed, no freeway) as [[x, z]...]; `fb` when the map has none
    routeTo(ax, az, bx, bz, fb) {
      const W = this.world(); let r = null;
      try { r = W.roads.route(ax, az, bx, bz, { avoid: ['wash', 'freeway'] }); } catch (e) { r = null; }
      if (!r || r.length < 3) return fb;
      const out = r.map(p => [p[0], p[2]]); if (this.routeBlocked(out)) return fb; let len = 0; for (let i = 1; i < out.length; i++) len += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]);
      if (len > 2.4 * (Math.abs(ax - bx) + Math.abs(az - bz)) + 200) return fb;
      if (Math.hypot(out[0][0] - ax, out[0][1] - az) > 8) out.unshift([ax, az]);
      const e = out[out.length - 1]; if (Math.hypot(e[0] - bx, e[1] - bz) > 8) out.push([bx, bz]);
      return out;
    },
    // true when a polyline of street points passes through a solid the van cannot drive through (the router does not know about parked trains)
    routeBlocked(pts) {
      const W = this.world(), o = []; if (!W || !W.solids) return false;
      try {
        for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 6));
          for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, m = W.solids(x, z, 3, o);
            for (let j = 0; j < m; j++) { const c = o[j]; if (c.kind === 'bridge' || c.kind === 'fwy' || c.y1 < 0.7 || c.y0 > 2.2) continue; if (x > c.minX - 0.6 && x < c.maxX + 0.6 && z > c.minZ - 0.6 && z < c.maxZ + 0.6) return true; } } }
      } catch (e) {}
      return false;
    },
    spin(rig, v, dt) { try { if (rig && rig.wheels) for (const w of rig.wheels) if (w.spin) w.spin.rotation.x += v * dt / 0.34; } catch (e) {} },
    // a car of ours that follows the van's trail, `gap` m behind (Sunny's escort)
    follower(rig, gap) { const car = this.car(), g = rig.group; return { rig, gap, trail: [[car.x, car.z]], x: g.position.x, z: g.position.z, h: g.rotation.y, v: 0, on: true, lx: car.x, lz: car.z, ti: 0 }; },
    followTick(f, dt) {
      const car = this.car(), W = this.world(); if (!car || !f || !W) return;
      if (Math.hypot(car.x - f.lx, car.z - f.lz) > 5) { f.trail.push([car.x, car.z]); f.lx = car.x; f.lz = car.z; }
      if (!f.on) f.v = Math.max(0, f.v - 9 * dt);
      else {
        const tr = f.trail; while (f.ti < tr.length - 1 && Math.hypot(tr[f.ti][0] - f.x, tr[f.ti][1] - f.z) < 7) f.ti++;
        const tg = tr[Math.min(f.ti, tr.length - 1)], dC = Math.hypot(car.x - f.x, car.z - f.z);
        let dh = Math.atan2(tg[0] - f.x, tg[1] - f.z) - f.h; while (dh > PI) dh -= 2 * PI; while (dh < -PI) dh += 2 * PI; f.h += clamp(dh, -2.6 * dt, 2.6 * dt);
        const vT = dC < f.gap ? Math.max(0, Math.abs(car.vf) - 3) : Math.min(31, 8 + (dC - f.gap) * 0.7); f.v += clamp(vT - f.v, -14 * dt, 7 * dt);
      }
      f.x += Math.sin(f.h) * f.v * dt; f.z += Math.cos(f.h) * f.v * dt; const g = f.rig.group; g.position.set(f.x, W.ground(f.x, f.z), f.z); g.rotation.y = f.h; this.spin(f.rig, f.v, dt);
    },

    /* ======================================================================= 02b: Ido in the air */
    air() {
      const W = this.useMap('morning'); if (!W) return; const run = this.run;
      this.music('la_air', 1); this.amb(0.3, { sky: 1, la: 0.4 }); this.loop('heliRotor', { level: 0.5, vol: 0.45 });
      this.fadeIn(0.7);
      const van = this.veh('van', '#c9b88e', 681, 2520, PI, { seed: 3 }), esc = this.veh('sedan', '#ff8a3c', 681, 2480, PI, { seed: 2 });
      const trk = [this.veh('truck', '#16171b', 681, 2540, PI, { seed: 4 }), this.veh('suv', '#141518', 660, 2540, PI, { seed: 6 })];
      // three passages on the loop: an overpass with a real deck, a pipe gantry and a banner (both open to the sky)
      const conc = this.mat('#8d8a84', { rough: 0.9 }), steel = this.mat('#59626b', { rough: 0.6, metal: 0.5 });
      this.box(40, 1.3, 15, 0, 681, 6.4, 2390, { mat: conc }); for (const sx of [-1, 1]) { for (const sz of [-1, 1]) this.box(1.6, 6.4, 1.6, 0, 681 + sx * 9.5, 0, 2390 + sz * 5.5, { mat: conc }); this.box(40, 0.9, 0.35, 0, 681, 7.7, 2390 + sx * 7.3, { mat: conc }); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.box(0.35, 7, 0.35, 0, 781 + sx * 8.5, 0, 2390 + sz * 6, { mat: steel }); for (const sz of [-1, 0, 1]) this.box(17.4, 0.3, 0.3, 0, 781, 7, 2390 + sz * 6, { mat: steel }); for (const sx of [-1, 1]) this.box(0.3, 0.3, 12.3, 0, 781 + sx * 8.5, 7, 2390, { mat: steel });
      for (const sz of [-1, 1]) this.box(0.4, 8, 0.4, 0, 731, 0, 2240 + sz * 8.5, { mat: steel }); this.sign(t('c5_poster'), 16.4, 2.2, 731, 7, 2240, { ry: PI / 2, bg: '#2a1020', fg: '#ffd98a', frame: true });
      const cands = [{ x: 681, y: 7, z: 2390, real: true }, { x: 781, y: 7, z: 2390 }, { x: 731, y: 7, z: 2240 }];
      const aim = { yaw: 0, pitch: -0.9, y0: -1e9, y1: 1e9, p0: -1.5, p1: -0.2, rate: 0.85 }, hp = { x: 0, y: 0, z: 0 }, A = {}, B = {}, C = {};
      let tt = 0, s = 22, link = 0.12, phase = 'link', hot = -1, both = false, done = false, first = true, nagT = 0;
      const heli = () => { const a = 0.6 + tt * 0.045; hp.x = 731 + Math.cos(a) * 95; hp.y = 138 + Math.sin(tt * 0.31) * 5; hp.z = 2390 + Math.sin(a) * 95; };
      const aimAt = (x, y, z, k) => { const dx = x - hp.x, dy = y - hp.y, dz = z - hp.z, wy = Math.atan2(dx, dz), wp = Math.atan2(dy, Math.hypot(dx, dz)); let d = wy - aim.yaw; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; aim.yaw += d * k; aim.pitch += (wp - aim.pitch) * k; };
      const inFrame = p => !!p && p[0] > 140 && p[0] < 1140 && p[1] > 100 && p[1] < 620;
      this.sticks = true; this.lookOn(true); this.reticle(true, false);
      this.obj('c5_o3', ['c5_o3a']); this.tipLine(t(Input.touchMode ? 'c5_h_airT' : 'c5_h_air'));
      this.lines([0.5, ['ido', 'c5_a1', { radio: true }], ['ido', 'c5_a2', { radio: true }]]);
      const finish = () => {
        if (done) return; done = true; this.btns(null); this.say('ido', 'c5_a4', { radio: true }); this.sfx('lockTone'); this.labelsOff(); this.reticle(false);
        this.at(this.k(2.0), () => { if (run === this.run) this.cut(() => this.go('cargo'), 0.4); });
      };
      const mark = () => {
        if (done || phase !== 'mark') return;
        if (hot < 0) { this.sfx('click'); return; }
        const c = cands[hot]; if (c.real) finish(); else if (!c.no) { c.no = true; this.sfx('hitMetal'); this.say('ido', 'c5_a5', { radio: true }); }
      };
      this.camFn = (dt, c) => { const cp = Math.cos(aim.pitch); this.putCam(c, [hp.x, hp.y, hp.z], [hp.x + Math.sin(aim.yaw) * cp * 120, hp.y + Math.sin(aim.pitch) * 120, hp.z + Math.cos(aim.yaw) * cp * 120], 30); c.rotateZ(Math.sin(tt * 0.7) * 0.012); };
      this.sceneTick = dt => {
        tt += dt; heli();
        const v = 16.5, gap = 40 + 24 * Math.sin(tt * 0.21) + 11 * Math.sin(tt * 0.63); s += v * dt;
        loopAt(s, A); van.group.position.set(A.x, 0, A.z); van.group.rotation.y = A.h; this.spin(van, v, dt);
        loopAt(s + gap, B); esc.group.position.set(B.x, 0, B.z); esc.group.rotation.y = B.h; this.spin(esc, v, dt);
        for (let i = 0; i < trk.length; i++) { loopAt(s - 34 - i * 19, C); const g = trk[i].group; g.position.set(C.x, 0, C.z); g.rotation.y = C.h; this.spin(trk[i], v, dt); }
        if (first) { first = false; aimAt(A.x, 1, A.z, 1); }
        if (done) return;
        if (this.T.bot) { if (phase === 'link') aimAt((A.x + B.x) / 2, 1, (A.z + B.z) / 2, Math.min(1, dt * 4)); else aimAt(cands[0].x, cands[0].y, cands[0].z, Math.min(1, dt * 4)); }
        else this.aimTick(dt, aim);
        const pa = this.toScreen(A.x, 2.2, A.z), pb = this.toScreen(B.x, 1.6, B.z); both = inFrame(pa) && inFrame(pb);
        this.label(0, pa, t('lk_n_yoav'), '#ffe9c9'); this.label(1, pb, HLAKit.CAST.sunny.name[LANG === 'he' ? 'he' : 'en'], '#ff9f43');
        if (phase === 'link') {
          link = clamp(link + (both ? dt / (this.T.fast ? 1.2 : 8.5) : -dt / 16), 0, 1);
          this.chip('link', t('c5_link'), null, both ? '#7dffb0' : '#ff9f43', link, !both);
          if (!both) { nagT += dt; if (nagT > 9) { nagT = 0; this.say('ido', 'c5_a2', { radio: true }); } } else nagT = 0;
          if (link >= 1) { phase = 'mark'; this.sfx('checkpoint'); this.say('ido', 'c5_a3', { radio: true }); this.obj('c5_o3', ['c5_o3a', 'c5_o3b']); this.btns([{ id: 'mark', label: 'c5_b_mark', keys: ['Space', 'KeyE', 'Enter'], fn: mark }]); }
        } else {
          this.chip('link', t('c5_link'), null, '#7dffb0', 1);
          hot = -1; let best = 95;
          for (let i = 0; i < cands.length; i++) { const c = cands[i], p = c.no ? null : this.toScreen(c.x, c.y, c.z); this.label(2 + i, p, c.no ? '' : String(i + 1), '#ffd98a'); if (p) { const d = Math.hypot(p[0] - 640, p[1] - 360); if (d < best) { best = d; hot = i; } } }
          this.reticle(true, hot >= 0);
          if (this.T.bot && hot === 0) mark();
        }
      };
      this.winFn = finish;
      this.info = () => ({ phase, link: Math.round(link * 100) / 100, both, hot });
    },

    /* ======================================================================= 02c: Hadar in the cargo bay */
    cargo() {
      const F = this.save.flags, run = this.run, T = this.H.T;
      this.useRoom({ bg: 0x07080b, amb: 0.5, sun: 0.3, sky: 0x9aa4bd, gnd: 0x221c16, exposure: 1.05, grade: 0.3 });
      this.music('stealth', 0.7); this.amb(0.15, { la: 0.5 }); this.loop('carEngine', { level: 0.5, rate: 0.7, vol: 0.4 });
      this.fadeIn(0.6);
      // the bay: x -1.15..1.15, y 0..1.9, z -2.7 (the back doors) .. 1.9 (the seats); Hadar looks back (-z) from the bench
      const wall = this.mat('#3b3f45', { rough: 0.8, metal: 0.2 }), rib = this.mat('#2a2d32', { rough: 0.7, metal: 0.3 }), floor = this.mat('#4a3f33', { rough: 0.95 });
      this.box(2.3, 0.08, 4.6, 0, 0, -0.08, -0.4, { mat: floor }); this.box(2.3, 0.06, 4.6, 0, 0, 1.9, -0.4, { mat: wall });
      for (const sx of [-1, 1]) { this.box(0.06, 1.9, 4.6, 0, sx * 1.15, 0, -0.4, { mat: wall }); for (let z = -2.4; z <= 1.6; z += 0.8) this.box(0.05, 1.9, 0.07, 0, sx * 1.11, 0, z, { mat: rib }); }
      this.box(2.3, 1.9, 0.06, 0, 0, 0, -2.7, { mat: wall });
      const glow = this.mat('#dfe9ff', { emissive: '#cfe0ff', glow: 1.3 }); const wins = [this.box(0.62, 0.5, 0.02, 0, -0.5, 1.08, -2.66, { mat: glow }), this.box(0.62, 0.5, 0.02, 0, 0.5, 1.08, -2.66, { mat: glow.clone() })];
      const side = this.box(0.02, 0.55, 1.1, 0, -1.11, 0.98, -0.6, { mat: this.mat('#dfe9ff', { emissive: '#cfe0ff', glow: 1.1 }) });   // the sliding door's window (the van's right)
      const sweep = this.lamp(0xdfe8ff, 0.9, 7, 0, 1.6, -2.2);
      // the POD, strapped down; the buckle on its strap, low on the left
      let pod = null; try { pod = HLAKit.prop('pod'); pod.group.scale.setScalar(0.52); pod.group.position.set(0, 0, -1.55); this.own(pod.group); try { pod.setOpen(0); } catch (e) {} } catch (e) { console.error(e); this.box(1.2, 1.2, 1.2, '#20242a', 0, 0, -1.55); }
      const strap = this.mat('#c9a227', { rough: 0.7 }); this.box(1.34, 0.07, 0.03, 0, 0, 0.42, -0.9, { mat: strap }); this.box(0.03, 0.07, 1.34, 0, -0.66, 0.42, -1.55, { mat: strap }); this.box(0.03, 0.07, 1.34, 0, 0.66, 0.42, -1.55, { mat: strap });
      const BK = { x: -0.42, y: 0.455, z: -0.875 };
      this.box(0.13, 0.1, 0.035, 0, BK.x, BK.y - 0.05, BK.z, { mat: this.mat('#8f969e', { rough: 0.35, metal: 0.8 }) });
      const led = this.box(0.03, 0.03, 0.02, 0, BK.x, BK.y - 0.015, BK.z + 0.02, { mat: this.mat('#300', { emissive: '#ff2a1a', glow: 0 }) }); const ledL = this.lamp(0xff2a1a, 0, 1.6, BK.x, BK.y, BK.z + 0.12);
      // the crates: each slides with the turns between its two places; c0 (with c4 on top) hides the buckle.
      // Hadar does not wait for the driver: she can shove the crate she looks at (a key / a button), and the hiding pair stays aside.
      const crates = [{ x0: -0.44, x1: 0.34, z: -0.55, s: 0.62 }, { x0: 0.5, x1: 0.72, z: -0.5, s: 0.5 }, { x0: -0.72, x1: -0.3, z: 0.25, s: 0.46 }, { x0: 0.2, x1: 0.7, z: 0.35, s: 0.42 }, { x0: -0.2, x1: 0.42, z: -0.52, s: 0.4, y: 0.62 }];
      for (let i = 0; i < crates.length; i++) { const c = crates[i]; let g = null; try { g = HLAKit.prop('crate', { s: c.s, seed: 3 + i }); this.own(g); } catch (e) { g = this.box(c.s, c.s, c.s, '#b08a58', 0, 0, 0); } g.position.set(c.x0, c.y || 0, c.z); g.rotation.y = (i * 0.7) % 0.5 - 0.2; c.g = g; c.x = c.x0; c.p = 0; c.pk = 0; c.sc = g.scale.x; }
      this.put('gefen', 0.72, 0, 1.25, PI, 'sit'); this.put('nehorai', -0.72, 0, 1.3, PI, 'sit');
      // the camera truck at the right window, when it comes
      const truck = this.box(0.5, 2.6, 5, '#101114', -2.1, -0.4, -9); const lens = this.cyl(0.16, 0.3, '#0a0a0c', -1.72, 1.02, -9, { rz: PI / 2, parent: null }); lens.visible = truck.visible = false;
      const aim = { yaw: PI, pitch: -0.25, y0: PI - 1.25, y1: PI + 1.25, p0: -0.8, p1: 0.35, rate: 1.15 }, EYE = [0, 1.18, 1.35];
      let tt = 0, sh = 0, shT = 0, turnN = 0, turnT = 2.2, speakT = 0, nextSay = 3.0, sayN = 0, phase = 'search', hot = false, pulled = false, tk = 0, miss = 0, tz = -9, done = false, roll = 0, barT = 0, aimed = -1, shoves = 0;
      // the road behind the scene: the bridge (route A) is nearly straight, so the turns alone never clear the buckle there; the lower road (route B) weaves
      const weave = F.route === 'B', AMP = weave ? 1 : 0.35; const O4A = weave ? 'c5_o4a' : 'c5_o4a2';
      const stack = i => (i === 0 || i === 4 ? [0, 4] : [i]);
      const pickCrate = () => {      // the nearest crate under the reticle (a ray against each crate's box)
        const cp = Math.cos(aim.pitch), dx = Math.sin(aim.yaw) * cp, dy = Math.sin(aim.pitch), dz = Math.cos(aim.yaw) * cp; let best = -1, bt = 1e9;
        for (let i = 0; i < crates.length; i++) { const c = crates[i], h = c.s / 2 + 0.03, mn = [c.x - h, (c.y || 0) - 0.03, c.z - h], mx = [c.x + h, (c.y || 0) + c.s + 0.03, c.z + h], o = EYE, d = [dx, dy, dz]; let t0 = 0, t1 = 1e9, ok = true;
          for (let k = 0; k < 3; k++) { if (Math.abs(d[k]) < 1e-6) { if (o[k] < mn[k] || o[k] > mx[k]) { ok = false; break; } } else { let a = (mn[k] - o[k]) / d[k], b = (mx[k] - o[k]) / d[k]; if (a > b) { const q = a; a = b; b = q; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) { ok = false; break; } } }
          if (ok && t0 < bt) { bt = t0; best = i; } }
        return best;
      };
      const canShove = i => i >= 0 && !(stack(i).length > 1 && crates[0].p);     // the hiding pair moves once and stays
      const shove = i => { if (done || phase !== 'search' || !canShove(i)) return; const on = stack(i).length > 1 ? 1 : (crates[i].p ? 0 : 1); for (const j of stack(i)) crates[j].p = on; shoves++; this.sfx('metalGroan', { duration: 0.5, vol: 0.45 }); this.sfx('hitMetal', { vol: 0.3 }); };
      const uncovered = () => Math.abs(crates[0].x - BK.x) > 0.36 && Math.abs(crates[4].x - BK.x) > 0.3;
      this.sticks = true; this.lookOn(true); this.reticle(true, false);
      this.obj('c5_o4', [O4A]); this.tipLine(t(Input.touchMode ? 'c5_h_cargoT' : 'c5_h_cargo'));
      const end = how => {
        if (done) return; done = true; F.buckle = how; this.persist(); this.btns(null); this.barHide(); this.reticle(false);
        if (how === 'stuck') { this.sfx('hookClunk'); this.say('hadar', 'c5_k6'); } else { this.sfx('shellTink'); this.say('hadar', 'c5_k7'); }
        this.at(this.k(2.4), () => { if (run === this.run) this.cut(() => this.go('run'), 0.4); });
      };
      const stick = () => { if (done || phase !== 'truck') return; if (Math.abs(tk - 0.5) < 0.13) end('stuck'); else { miss++; this.sfx('hitMetal'); if (miss >= 3) end('thrown'); } };
      const pull = () => {
        if (pulled || !hot) return; pulled = true; phase = 'pulled'; this.sfx('hookClunk'); this.tipLine('');
        const thr = { id: 'throw', label: 'c5_b_throw', keys: ['KeyQ', 'KeyX'], fn: () => end('thrown'), alt: true }; this.btns([thr], true); led.material.emissiveIntensity = 3; ledL.intensity = 1.2;
        const d = this.say('director', 'c5_k4', { pa: true });
        this.at(Math.min(1.5, Math.max(0.7, d * 0.7)), () => { if (run !== this.run) return; try { if (!done) HLAKit.sayClear(); } catch (e) {} led.material.emissiveIntensity = 0; ledL.intensity = 0; this.sfx('click'); this.music(undefined, 0); });
        this.at(this.k(3.0), () => { if (run !== this.run || done) return; this.say('yoav', 'c5_k5'); phase = 'truck'; truck.visible = lens.visible = true; this.obj('c5_o4', [O4A, 'c5_o4b', 'c5_o4c']); this.barShow(0.37, 0.63);
          this.btns([{ id: 'stick', label: 'c5_b_stick', keys: ['Space', 'KeyE', 'Enter'], fn: stick }, { id: 'throw', label: 'c5_b_throw', keys: ['KeyQ', 'KeyX'], fn: () => end('thrown'), alt: true }], true); });
      };
      this.btns([{ id: 'pull', label: 'c5_b_pull', keys: ['Space', 'KeyE', 'Enter'], fn: pull, off: true }, { id: 'move', label: 'c5_b_move', keys: ['KeyF', 'KeyR'], fn: () => shove(aimed), alt: true, off: true }]);
      if (this.T.bot) { crates[0].p = crates[4].p = 1; }
      this.at(this.k(0.5), () => { if (run === this.run) this.say('hadar', 'c5_k1'); });
      this.camFn = (dt, c) => { const cp = Math.cos(aim.pitch); this.putCam(c, EYE, [EYE[0] + Math.sin(aim.yaw) * cp * 4, EYE[1] + Math.sin(aim.pitch) * 4, EYE[2] + Math.cos(aim.yaw) * cp * 4], 64); c.rotateZ(roll); };
      this.sceneTick = dt => {
        tt += dt; this.rigsTick(dt);
        // the road: a turn every few seconds; everything loose slides, the light swings through the back windows
        turnT -= dt; if (turnT <= 0) { turnN++; shT = (turnN % 2 ? -1 : 1) * AMP; turnT = (weave ? 3.6 : 5.2) + (turnN % 3) * 0.7; this.sfx('metalGroan', { duration: 0.8, vol: weave ? 0.35 : 0.2 }); }
        const o = sh; sh += clamp(shT - sh, -dt * 1.15, dt * 1.15); roll += ((sh - o) / Math.max(dt, 1e-3) * 0.05 - roll) * Math.min(1, dt * 5);
        for (let i = 0; i < crates.length; i++) { const c = crates[i]; c.pk += clamp(c.p - c.pk, -dt * 2.6, dt * 2.6); const hide = i === 0 || i === 4, k0 = hide ? ease(clamp(sh * 1.2, 0, 1)) : ease(clamp((sh + 1) / 2 * 1.1 - i * 0.03, 0, 1)), pe = ease(c.pk), k = hide ? Math.max(k0, pe) : lerp(k0, 1 - k0, pe);
          c.x = lerp(c.x0, c.x1, k); c.g.position.x = c.x; c.g.rotation.z = (sh - o) * 0.6; c.g.scale.setScalar(c.sc * (phase === 'search' && stack(aimed).indexOf(i) >= 0 && canShove(aimed) ? 1.045 : 1)); }
        sweep.position.x = Math.sin(tt * 0.9) * 0.9; sweep.intensity = 0.7 + 0.3 * Math.sin(tt * 2.3); for (let i = 0; i < 2; i++) wins[i].material.emissiveIntensity = 1.1 + 0.35 * Math.sin(tt * 1.7 + i * 2);
        if (done) return;
        if (phase === 'search') {
          // the Director keeps talking; the light in the buckle blinks on his syllables
          nextSay -= dt; if (nextSay <= 0) { const d = this.say('director', sayN++ % 2 ? 'c5_k3' : 'c5_k2', { pa: true }); speakT = tt + d; nextSay = d + 1.6; }
          const on = tt < speakT && (Math.sin(tt * 19) + Math.sin(tt * 31.7) > -0.15); led.material.emissiveIntensity = on ? 3.2 : 0; ledL.intensity = on && uncovered() ? 0.9 : 0;
          if (this.T.bot) { let d = Math.atan2(BK.x - EYE[0], BK.z - EYE[2]) - aim.yaw; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; aim.yaw += d * Math.min(1, dt * 5); aim.pitch += (Math.atan2(BK.y - EYE[1], Math.hypot(BK.x - EYE[0], BK.z - EYE[2])) - aim.pitch) * Math.min(1, dt * 5); }
          else this.aimTick(dt, aim);
          const cp = Math.cos(aim.pitch), dx = BK.x - EYE[0], dy = BK.y - EYE[1], dz = BK.z - EYE[2], dl = Math.hypot(dx, dy, dz);
          const dot = (Math.sin(aim.yaw) * cp * dx + Math.sin(aim.pitch) * dy + Math.cos(aim.yaw) * cp * dz) / dl;
          hot = uncovered() && dot > Math.cos(Input.touchMode ? 0.13 : 0.1); this.reticle(true, hot); this.btnOff('pull', !hot);
          aimed = hot ? -1 : pickCrate(); this.btnOff('move', !canShove(aimed));
          if (hot && !this._o4b) { this._o4b = true; this.obj('c5_o4', [O4A, 'c5_o4b']); }
          if (hot && this.T.bot) pull();
        } else {
          this.aimTick(dt, aim);
          if (phase === 'truck') { tz += (-0.6 - tz) * Math.min(1, dt * 1.6); barT += dt; tk = 0.5 + 0.5 * Math.sin(barT * 2.3); this.barSet(tk); truck.position.z = tz + (tk - 0.5) * 1.6; lens.position.z = truck.position.z + 0.2; if (this.T.bot && Math.abs(tk - 0.5) < 0.06 && barT > 0.6) stick();
            if (!done && barT > 18) { phase = 'gone'; this.barHide(); this.toast('c5_t_gone', '#ffb35c'); this.obj('c5_o4', [O4A, 'c5_o4b', 'c5_o4d']); this.btns([{ id: 'throw', label: 'c5_b_throw', keys: ['KeyQ', 'KeyX', 'Space', 'KeyE', 'Enter'], fn: () => end('thrown') }], true); } }
          else if (phase === 'gone') { tz += (-16 - tz) * Math.min(1, dt * 0.9); truck.position.z = tz; lens.position.z = tz + 0.2; if (tz < -13) truck.visible = lens.visible = false; }
        }
      };
      this.onLeave(() => { this._o4b = false; });
      const win = () => { this.winFn = win; if (done) return; if (phase === 'search') { hot = true; pull(); } else if (phase === 'truck') end('stuck'); else if (phase === 'gone') end('thrown'); }; this.winFn = win;
      this.T_gone = () => { if (phase === 'truck') barT = 18.1; };
      this.info = () => ({ phase, hot, unc: uncovered(), sh: Math.round(sh * 100) / 100, miss, aimed, shoves, weave, yaw: Math.round(aim.yaw * 100) / 100, pitch: Math.round(aim.pitch * 100) / 100, c0: Math.round(crates[0].x * 100) / 100 });
    },

    /* ======================================================================= 02d: break the line of sight, the garage, Sunny */
    runOut() {
      const W = this.world(); if (!W) return; const F = this.save.flags, run = this.run, stuck = F.buckle === 'stuck';
      this.time('morning', 0); this.music('la_chase', stuck ? 1 : 2); this.amb(0.4, { la: 1 });
      const route = this.routeTo(681, 2240, GAR.x, GAR.z, [[681, 2240], [681, 1540], [1181, 1540], [1181, 740], [1581, 740], [GAR.x, GAR.z]]);
      const S = this.drive({ route, at: { x: 681, z: 2262, h: PI }, speed: 13, crew: ['yoav', 'hadar', 'gefen', 'nehorai', 'dolev'], tick: (dt, car) => tick(dt, car) });
      if (!S) return; this.fadeIn(0.6);
      const esc = this.veh('sedan', '#ff8a3c', 681, 2296, PI, { seed: 2 }), fol = esc ? this.follower(esc, 22) : null;
      let phase = stuck ? 'go' : 'los', tt = 0, d0 = Math.hypot(681 - GAR.x, 2262 - GAR.z), sun = null, backT = 0, turnT = 0, called = false;
      const objs = () => { if (phase === 'los') this.obj('c5_o5', ['c5_o5a']); else if (phase === 'back') this.obj('c5_o5', ['c5_o5a', 'c5_o5b', 'c5_o5c']); else this.obj('c5_o5', ['c5_o5a', 'c5_o5b']); };
      HRide.goal(GAR.x, GAR.z, t('c5_m_garage')); objs(); if (!stuck) { this.tipLine(t('c5_h_lose')); this.at(10, () => { if (run === this.run) this.tipLine(''); }); }
      if (!stuck) this.chaseOn({ n: 2, kind: 'suv', color: '#141518', label: t('c5_expo'), col: '#c9a0ff', vmax: 19.5, range: 125, fill: 46, drain: 6, start: 60, heat0: 0.3, calm: 1.2,
        onFull: () => this.failCard('c5_f_shot', 'c5_f_shotS', () => this.go('run')), onLost: () => { if (phase === 'los') { phase = 'go'; this.chaseOff(); this.sfx('checkpoint'); objs(); } } });
      const call = () => {
        if (called) return; called = true; phase = 'call'; this.park(true); this.cine(true); this.music('creep', 0.6); this.sfx('lockTone'); this.at(0.5, () => this.sfx('lockTone'));
        this.at(this.k(1.1), () => { if (run !== this.run) return; this.phone((c, w, h) => this.hallPic(c, w, h, { old: true, tear: 1, sunny: true }), t('c5_call') + ' · ' + t('c5_seat')); this.sfx('radioChirp');
          this.lines([0.9, ['director', 'c5_u4', { radio: true }], 0.8], () => { this.phone(null); this.cut(() => this.go('garage'), 0.5); }); });
      };
      const tick = (dt, car) => {
        tt += dt; if (fol) this.followTick(fol, dt); if (this.parked) { car.vx = 0; car.vz = 0; car.vf = 0; }
        if (this.failing || phase === 'call') return;
        const dG = Math.hypot(car.x - GAR.x, car.z - GAR.z), prog = 1 - dG / d0;
        if (fol && fol.on) this.chip('sunny', t('c5_sun_on'), this.ltr(Math.round(Math.hypot(car.x - fol.x, car.z - fol.z)) + ' m'), '#ff9f43');
        if (phase === 'go' && !sun && (prog > 0.3 || tt > 26)) {
          // Sunny stays behind to draw them off
          sun = { x: fol ? fol.x : car.x, z: fol ? fol.z : car.z, t: 0, hit: false }; if (fol) fol.on = false; this.chaseOff(); this.say('sunny', 'c5_u1', { radio: true }); this.music('la_chase', 1);
        }
        if (sun && !sun.hit) { sun.t += dt; if (fol) { sun.x = fol.x; sun.z = fol.z; } this.chip('sunny', t('c5_sun_on'), this.ltr(Math.round(Math.hypot(car.x - sun.x, car.z - sun.z)) + ' m'), '#ff9f43');
          if (sun.t > (this.T.fast ? 2 : 11) && (prog > 0.5 || sun.t > 24)) {
            sun.hit = true; const d = this.say('sunny', 'c5_u2', { radio: true });
            this.at(Math.max(0.8, d * 0.8), () => { if (run !== this.run) return; try { HLAKit.sayClear(); } catch (e) {} this.sfx('hitMetal', { vol: 1 }); this.sfx('glassBig'); this.music(undefined, 0); this.chip('sunny', t('c5_sun_off'), '—', '#ff5a4a', null, true);
              this.at(this.k(1.3), () => { if (run !== this.run) return; this.say('dolev', 'c5_u3'); phase = 'back'; objs(); HRide.goal(sun.x, sun.z, HLAKit.CAST.sunny.name[LANG === 'he' ? 'he' : 'en']); }); });
          }
        }
        if (phase === 'back') {
          // Yoav is already turning the wheel: once the van heads back (or soon enough anyway), Gefen's phone rings
          backT += dt; const dx = sun.x - car.x, dz = sun.z - car.z, dl = Math.hypot(dx, dz) || 1, toward = (Math.sin(car.h) * dx + Math.cos(car.h) * dz) / dl;
          if (toward > 0.5 && Math.abs(car.vf) > 4) turnT += dt; if (turnT > 2.2 || dl < 70 || backT > (this.T.fast ? 2 : 13)) call();
        }
        // reaching the garage before the radio call: the scene still plays (the call comes at the door)
        if (dG < 40 && !called) { if (!sun) { sun = { x: fol ? fol.x : car.x, z: fol ? fol.z : car.z, t: 99, hit: true }; this.chaseOff(); } call(); }
      };
      const win = () => { this.winFn = win; if (!called) { this.chaseOff(); if (!sun) sun = { x: 681, z: 2262, t: 0, hit: true }; call(); } }; this.winFn = win;
      this.info = () => ({ phase, stuck, sun: sun ? Math.round(sun.t) : null, called, sx: sun ? Math.round(sun.x) : null, sz: sun ? Math.round(sun.z) : null });
    },

    /* ======================================================================= 03: the reel */
    // one frame of the old film: Gefen, four years and seven months younger, comes out of the staff door with a bag
    filmFrame(c, w, h, ft) {
      c.fillStyle = '#231c14'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#5b4a36'; c.fillRect(0, 0, w, h * 0.72); c.fillStyle = '#3a2f22'; c.fillRect(0, h * 0.72, w, h * 0.28);
      for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.03)'; c.fillRect(i * w / 9, 0, w / 9, h * 0.72); }
      const dx = w * 0.6, dw = w * 0.16, dy = h * 0.2, dh = h * 0.52, open = clamp((ft - 0.4) / 0.9, 0, 1);
      c.fillStyle = '#16110c'; c.fillRect(dx, dy, dw, dh); c.fillStyle = '#7b2a22'; c.fillRect(dx + dw * open * 0.82, dy, dw * (1 - open * 0.82), dh); c.strokeStyle = '#1c150e'; c.lineWidth = 4; c.strokeRect(dx, dy, dw, dh);
      c.fillStyle = '#e8dcc0'; c.fillRect(dx - 6, dy - h * 0.085, dw + 12, h * 0.065); c.fillStyle = '#231c14'; c.font = '700 ' + Math.round(h * 0.045) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t('c5_staff'), dx + dw / 2, dy - h * 0.052);
      const alarm = ft > 7.6; if (alarm) { c.fillStyle = '#ff3a2a'; c.globalAlpha = 0.35 + 0.35 * Math.sin(ft * 11); c.beginPath(); c.arc(dx + dw + w * 0.05, dy - h * 0.02, h * 0.035, 0, 7); c.fill(); c.globalAlpha = 1; }
      // young Gefen
      if (ft > 1.1) {
        const k = clamp((ft - 1.1) / 2.2, 0, 1), gx = lerp(dx + dw * 0.45, w * 0.4, ease(k)), gy = h * 0.72, sc = h * 0.0052, down = ft > 4.9, bob = k < 1 ? Math.sin(ft * 9) * 2 : 0;
        c.fillStyle = '#2c2a33'; c.fillRect(gx - 9 * sc, gy - 46 * sc + bob, 7 * sc, 46 * sc); c.fillRect(gx + 2 * sc, gy - 46 * sc - bob, 7 * sc, 46 * sc);
        c.fillStyle = '#4a3b30'; c.beginPath(); c.moveTo(gx - 15 * sc, gy - 46 * sc); c.lineTo(gx + 15 * sc, gy - 46 * sc); c.lineTo(gx + 12 * sc, gy - 92 * sc); c.lineTo(gx - 12 * sc, gy - 92 * sc); c.closePath(); c.fill();
        c.fillStyle = '#d9a67e'; c.beginPath(); c.arc(gx, gy - 104 * sc, 11 * sc, 0, 7); c.fill(); c.fillStyle = '#2a1c14'; c.beginPath(); c.arc(gx, gy - 108 * sc, 11.5 * sc, PI, 2 * PI); c.fill();
        c.strokeStyle = '#3a1c14'; c.lineWidth = 2; c.beginPath(); if (ft < 4.4) c.arc(gx, gy - 102 * sc, 5 * sc, 0.15 * PI, 0.85 * PI); else { c.moveTo(gx - 4 * sc, gy - 98 * sc); c.lineTo(gx + 4 * sc, gy - 98 * sc); } c.stroke();
        c.fillStyle = '#12100e'; const bx = down ? gx - 34 * sc : gx - 24 * sc, by = down ? gy - 12 * sc : gy - 52 * sc; c.fillRect(bx, by, 22 * sc, 13 * sc); if (!down) { c.strokeStyle = '#4a3b30'; c.lineWidth = 5; c.beginPath(); c.moveTo(gx - 12 * sc, gy - 86 * sc); c.lineTo(gx - 15 * sc, gy - 52 * sc); c.stroke(); }
      }
      // "CUT!", and then nobody stops: the crew runs through the frame
      if (ft > 3.9 && ft < 5.2) { c.fillStyle = '#f4ead2'; c.font = '700 ' + Math.round(h * 0.13) + 'px sans-serif'; c.textAlign = 'left'; c.fillText(t('c5_m1'), w * 0.06, h * 0.2); }
      if (ft > 6.2) for (let i = 0; i < 4; i++) { const rx = ((ft - 6.2 - i * 0.55) * 0.62) * w * 1.3 - w * 0.15; if (rx < -w * 0.2 || rx > w * 1.2) continue; const ry = h * (0.86 + (i % 2) * 0.06), s2 = h * 0.008; c.fillStyle = 'rgba(8,6,5,.92)'; c.beginPath(); c.arc(rx, ry - 96 * s2, 13 * s2, 0, 7); c.fill(); c.fillRect(rx - 16 * s2, ry - 84 * s2, 32 * s2, 60 * s2); c.fillRect(rx - 16 * s2 + Math.sin(ft * 14 + i) * 9 * s2, ry - 26 * s2, 12 * s2, 40 * s2); c.fillRect(rx + 4 * s2 - Math.sin(ft * 14 + i) * 9 * s2, ry - 26 * s2, 12 * s2, 40 * s2); }
      if (alarm) { c.fillStyle = 'rgba(255,40,20,' + (0.1 + 0.12 * Math.sin(ft * 11)).toFixed(3) + ')'; c.fillRect(0, 0, w, h); }
    },
    garage() {
      const run = this.run, T = this.H.T;
      this.useRoom({ bg: 0x090807, amb: 0.4, sun: 0.22, sky: 0xa89a84, gnd: 0x1a1512, exposure: 1.0, grade: 0.35 });
      this.music('la_deal', 0.3); this.amb(0.2, { yard: 1 });
      this.card(3, 4.5); this.fadeIn(1.0);
      const wall = this.mat('#4c4640', { rough: 0.95 }), conc = this.mat('#34312e', { rough: 0.95 });
      this.box(13, 0.1, 10, 0, 0, -0.1, 0, { mat: conc }); this.box(13, 4.2, 0.2, 0, 0, 0, -4.6, { mat: wall }); this.box(0.2, 4.2, 10, 0, -6.4, 0, 0, { mat: wall }); this.box(0.2, 4.2, 10, 0, 6.4, 0, 0, { mat: wall }); this.box(13, 0.2, 10, 0, 0, 4.2, 0, { mat: this.mat('#26231f') });
      this.box(2.6, 0.9, 0.8, '#5a4630', -4.6, 0, -3.9); this.box(0.9, 1.9, 0.5, '#7a2f22', 4.9, 0, -4.1); this.cyl(0.36, 0.24, '#151515', -5.4, 0, 2.6, { rx: PI / 2 }); this.cyl(0.36, 0.24, '#151515', -5.3, 0.26, 2.7, { rx: PI / 2 });
      // the sheet on the wall and the film on it
      const film = this.tex(480, 270, c => { c.fillStyle = '#000'; c.fillRect(0, 0, 480, 270); }), buf = document.createElement('canvas'); buf.width = 480; buf.height = 270; const bc = buf.getContext('2d');
      this.box(5.3, 3.1, 0.04, '#d8d2c4', 0, 0.55, -4.46); this.pic(5.0, 2.81, film, 0, 2.1, -4.43);
      const beam = this.lamp(0xfff0d0, 1.5, 9, 0, 1.6, -2.8);
      // the projector on its bench: body, two reels, the lens, the hand wheel on the right
      this.box(1.5, 0.95, 0.8, '#4a3a2a', 0, 0, 1.6); this.box(0.5, 0.55, 0.85, '#2b2e33', 0, 0.95, 1.6, { rough: 0.5, metal: 0.5 }); this.cyl(0.1, 0.34, '#101114', 0, 1.14, 1.0, { rx: PI / 2, r2: 0.13 });
      const reels = [this.cyl(0.3, 0.05, '#7d8791', -0.02, 1.62, 1.3, { rz: PI / 2, metal: 0.7, rough: 0.35 }), this.cyl(0.3, 0.05, '#7d8791', -0.02, 1.62, 1.95, { rz: PI / 2, metal: 0.7, rough: 0.35 })];
      const wheel = new T.Group(); wheel.position.set(0.34, 1.2, 1.7); this.own(wheel); this.cyl(0.2, 0.04, '#b9772e', 0, -0.02, 0, { rz: PI / 2, parent: wheel, metal: 0.6, rough: 0.4 }); this.box(0.05, 0.05, 0.16, '#e8dcc0', 0.04, -0.025, 0.13, { parent: wheel });
      // the wall with the premiere's poster
      this.sign(t('c5_poster'), 2.6, 1.3, 6.28, 2.3, -1.2, { ry: -PI / 2, bg: '#2a1020', fg: '#ffd98a', frame: true });
      this.put('nehorai', 0.95, 0, 1.75, -PI / 2, 'tinker'); this.put('gefen', -1.7, 0, 0.7, PI, 'crossed'); this.put('yoav', -2.7, 0, 1.6, PI - 0.2, 'idle'); this.put('dolev', 2.5, 0, 0.5, PI + 0.25, 'crossed'); this.put('hadar', 3.3, 0, 1.7, PI + 0.3, 'idle');
      this.cam([1.9, 1.9, 4.4], [0, 2.0, -4.4], 44); this.camTo([1.5, 1.8, 3.9], [0, 2.05, -4.4], 40, 5);
      let tt = 0, off = 0.62, ft = 0, phase = 'reel', spin = 0, good = 0, cutSaid = false, alarmT = 0, dark = 0;
      const draw = () => {
        const c = film.ctx; this.filmFrame(bc, 480, 270, ft);
        c.fillStyle = '#000'; c.fillRect(0, 0, 480, 270); const oy = off * 270; c.drawImage(buf, 0, oy); c.drawImage(buf, 0, oy - Math.sign(off || 1) * 282);
        // the old stock: sepia wash, flicker, scratches, the gate's shadow
        c.fillStyle = 'rgba(120,80,30,.16)'; c.fillRect(0, 0, 480, 270); c.fillStyle = 'rgba(0,0,0,' + (0.05 + 0.07 * Math.random()).toFixed(3) + ')'; c.fillRect(0, 0, 480, 270);
        c.strokeStyle = 'rgba(255,245,220,.25)'; c.lineWidth = 1; for (let i = 0; i < 2; i++) { const x = Math.random() * 480; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + (Math.random() - 0.5) * 8, 270); c.stroke(); }
        const g = c.createRadialGradient(240, 135, 90, 240, 135, 290); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); c.fillStyle = g; c.fillRect(0, 0, 480, 270);
        if (dark > 0) { c.fillStyle = 'rgba(0,0,0,' + clamp(dark, 0, 1).toFixed(3) + ')'; c.fillRect(0, 0, 480, 270); }
        film.needsUpdate = true;
      };
      this.obj('c5_o6', ['c5_o6a']); this.tipLine(t(Input.touchMode ? 'c5_h_wheelT' : 'c5_h_wheel'));
      this.btns([{ id: 'wl', text: '⟲', keys: [], hold: true, noKbd: true }, { id: 'wr', text: '⟳', keys: [], hold: true, noKbd: true }], true);
      const after = () => {
        if (phase === 'talk') return; phase = 'talk'; this.btns(null); this.tipLine(''); this.chipDel('frame'); this.obj('', []); this.cine(true);
        this.skipFn = () => { this.run++; this.jobs = []; this.go('roam'); };
        const G = this.rig('gefen'), G1 = [-1.4, 2.75];
        const face = (id, x, z) => { const r = this.rig(id); if (r) r.group.rotation.y = Math.atan2(x - r.group.position.x, z - r.group.position.z); };
        this.lines([
          // the Gefen of today stops the wheel with his hand
          () => { this.walkTo('gefen', -0.15, 1.05, 1.5, 'walk', () => { G.group.rotation.y = 0.5; this.pose('gefen', 'point'); this.sfx('hookClunk'); dark = 0.01; }); this.camTo([2.6, 1.6, 3.2], [-0.2, 1.4, 1.2], 38, 1.6); }, 2.4,
          // he steps away from the machine and says it to Yoav's face
          () => { this.walkTo('gefen', -1.15, 1.0, 1.6, 'walk', () => this.walkTo('gefen', G1[0], G1[1], 1.6, 'walk', () => { face('gefen', -2.7, 1.6); this.pose('gefen', 'idle'); })); face('yoav', G1[0], G1[1]); this.camTo([-1.85, 1.6, 0.65], [G1[0], 1.5, G1[1]], 36, 1.5); }, 1.9,
          ['gefen', 'c5_m2'], () => { this.camTo([-0.62, 1.6, 1.95], [-2.7, 1.5, 1.6], 34, 0.9); }, ['yoav', 'c5_m3'], 1.7,
          // the worn staff card
          () => { this.pose('gefen', 'point'); const card = this.box(0.13, 0.08, 0.008, '#e9e2d0', -1.82, 1.32, 2.4, { emissive: '#8a8576', glow: 0.6 }); card.rotation.y = -0.6; this.card5 = card; this.camTo([-2.5, 1.46, 3.4], [-1.72, 1.34, 2.48], 30, 1.1); this.sfx('click'); }, 0.7,
          () => { this.walkTo('dolev', 1.75, 3.15, 1.8, 'walk', () => this.walkTo('dolev', -0.5, 3.05, 1.8, 'walk', () => face('dolev', G1[0], G1[1]))); },
          ['gefen', 'c5_m4'],
          () => { face('dolev', G1[0], G1[1]); this.pose('dolev', 'point'); this.pose('gefen', 'idle'); if (this.card5) { this.card5.position.set(-0.93, 1.32, 2.95); this.card5.rotation.y = -1.0; } this.sfx('click'); this.camTo([-2.55, 1.6, 4.35], [-0.72, 1.45, 2.98], 32, 1.0); }, 0.9,
          ['dolev', 'c5_m5'],
          () => { this.rig('nehorai').group.rotation.y = PI / 2; this.pose('nehorai', 'point'); this.camTo([1.6, 1.8, 0.6], [6.3, 2.3, -1.2], 36, 1.3); }, ['nehorai', 'c5_m6'], 0.7], () => { this.skipFn = null; this.cut(() => this.go('roam'), 0.5); });
      };
      this.sceneTick = dt => {
        tt += dt; this.rigsTick(dt); this.movesTick(dt);
        if (phase === 'reel') {
          const K = Input.keys; let turn = 0; if (K.has('KeyD') || K.has('ArrowRight') || this.held('wr')) turn += 1; if (K.has('KeyA') || K.has('ArrowLeft') || this.held('wl')) turn -= 1;
          const st = Input.stickVec('move'); if (st && st.mag > 0.2) turn += st.x;
          const drift = 0.13 + 0.16 * Math.sin(tt * 0.55) + 0.09 * Math.sin(tt * 1.7);
          if (this.T.bot) off += clamp(-off, -dt, dt); else off += (drift - turn * 0.62) * dt;
          if (off > 1) off -= 2; if (off < -1) off += 2;
          const ok = Math.abs(off) < 0.11; spin += turn * dt * 4; wheel.rotation.x = spin;
          if (ok) { ft += dt * (this.T.fast ? 5 : 1); good += dt; } else ft += dt * 0.12;
          for (const r of reels) r.rotation.x += dt * (ok ? 3.2 : 1);
          this.chip('frame', t('c5_frame'), null, ok ? '#7dffb0' : '#ffb35c', 1 - Math.min(1, Math.abs(off) * 2.2), !ok);
          if (!cutSaid && ft > 3.9) { cutSaid = true; this.say('off', 'c5_m1', { pa: true }); }
          if (ft > 7.6) { alarmT -= dt; if (alarmT <= 0) { alarmT = 0.55; this.sfx('lockTone', { vol: 0.5 }); } }
          if (ft >= 10.2) after();
        } else if (dark > 0 && dark < 1) dark = Math.min(1, dark + dt * 0.5);
        beam.intensity = 1.2 + 0.4 * Math.random() - dark;
        draw();
      };
      this.sticks = true;
      const win = () => { this.winFn = win; if (phase === 'reel') { ft = 10.2; after(); } else if (this.skipFn) { const f = this.skipFn; this.skipFn = null; f(); } }; this.winFn = win;
      this.info = () => ({ phase, off: Math.round(off * 100) / 100, ft: Math.round(ft * 10) / 10 });
    },

    /* ======================================================================= 03b: free roam to Dolev's marker */
    roam() {
      const W = this.world(); if (!W) return; const F = this.save.flags, run = this.run;
      this.time('noon', 0); this.time('golden', 300); this.music('la_day', 0.6); this.amb(0.45, { la: 1 });
      const fb = [[GAR.x, GAR.z], [1581, 740], [1581, 140], [981, 140], [981, -560], [381, -560], [381, -1060], [-219, -1060], [STU.x, STU.z]];
      const route = this.routeTo(GAR.x, GAR.z, STU.x, STU.z, fb), a = route[0], b = route[1];
      const S = this.drive({ route, at: { x: a[0], z: a[1], h: Math.atan2(b[0] - a[0], b[1] - a[1]) }, speed: 0, crew: ['yoav', 'hadar', 'gefen', 'nehorai', 'dolev'], tick: (dt, car, RS) => tick(dt, car, RS) });
      if (!S) return; this.fadeIn(0.9);
      const back = !!F.roam;      // this roam was already reached once: we came back from a save
      F.roam = 1; this.persist();
      this.obj('c5_o7', [{ t: 'c5_o7b', done: false, cur: false }, { t: 'c5_o7a', cur: true }]); HRide.goal(STU.x, STU.z, t('c5_m_dolev'));
      // Sunny is held while they drive: the Director writes to Gefen why nobody has to hurry, and why nobody can come early
      const msg = (c, w, h) => { c.fillStyle = '#0b0d12'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d2a22'; const r = 14, x = 14, y = 16, bw = w - 28, bh = h - 46; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + bw, y, x + bw, y + bh, r); c.arcTo(x + bw, y + bh, x, y + bh, r); c.arcTo(x, y + bh, x, y, r); c.arcTo(x, y, x + bw, y, r); c.closePath(); c.fill();
        const he = LANG === 'he'; c.fillStyle = '#e9fff1'; c.font = '600 17px Rubik, system-ui, sans-serif'; c.textBaseline = 'top'; c.direction = he ? 'rtl' : 'ltr'; c.textAlign = he ? 'right' : 'left';
        const words = t('c5_w0').split(' '); let line = '', yy = y + 12; const tx = he ? x + bw - 12 : x + 12; for (const wd of words) { const tr = line ? line + ' ' + wd : wd; if (c.measureText(tr).width > bw - 24 && line) { c.fillText(line, tx, yy); yy += 23; line = wd; } else line = tr; } if (line) c.fillText(line, tx, yy);
        c.fillStyle = '#7dffb0'; c.font = '700 12px Rubik, system-ui, sans-serif'; c.fillText('●', he ? w - 16 : 16, h - 22); };
      this.at(this.k(back ? 0.8 : 2.2), () => { if (run !== this.run) return; this.sfx('radioChirp'); this.phone(msg, t('c5_msg')); const d = this.say('msg', 'c5_w0'); this.at(Math.max(this.k(7), d + 1.5), () => { if (run === this.run) this.phone(null); }); });
      const d0 = Math.hypot(a[0] - STU.x, a[1] - STU.z); let tt = 0, talked = !!F.talk, dusk = false, arr = false, offT = 0;
      const tick = (dt, car, RS) => {
        tt += dt; if (arr) { car.vx *= 0.9; car.vz *= 0.9; return; }
        const d = Math.hypot(car.x - STU.x, car.z - STU.z), frac = 1 - d / d0;
        // the talk happens only on a straight drive: early, and on the line
        let onLine = true; try { const s = RS.pathS || 0, p = RS.cline.at(clamp(s, 0, RS.cline.len - 1), this._rp || (this._rp = {})); onLine = Math.hypot(p.x - car.x, p.z - car.z) < 45; } catch (e) {}
        if (!onLine) offT += dt;
        if (!talked && frac > 0.16 && offT < 12 && tt > 12 && tt < (this.T.fast ? 1e9 : 170)) { talked = true; F.talk = true; this.persist(); this.lines([['gefen', 'c5_w1'], ['hadar', 'c5_w2'], ['gefen', 'c5_w3'], 0.8, ['yoav', 'c5_w4'], ['gefen', 'c5_w5']]); }
        if (!dusk && frac > 0.72) { dusk = true; this.time('dusk', 140); }
        if (d < 20 && Math.abs(car.vf) < 7) { arr = true; this.toast('c5_t_studio', '#7dffb0'); this.sfx('checkpoint'); this.at(this.k(1.2), () => { if (run === this.run) this.cut(() => this.go('carpet'), 0.6); }); }
      };
      const win = () => { this.winFn = win; try { HRide.reset({ x: STU.x, z: STU.z + 12, h: PI }); } catch (e) {} }; this.winFn = win;
      this.info = () => ({ talked, dusk, arr, back, goal: !!(S && !S.noGoal), phone: !!(this.$ && this.$.phone.classList.contains('on')), d: this.car() ? Math.round(Math.hypot(this.car().x - STU.x, this.car().z - STU.z)) : null });
    },
  });
  S5.def('air', function () { this.air(); });
  S5.def('cargo', function () { this.cargo(); });
  S5.def('run', function () { this.runOut(); });
  S5.def('garage', function () { this.garage(); });
  S5.def('roam', function () { this.roam(); });
})();
