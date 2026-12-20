/* Chapter 5 "PREMIERE", scenes 01-03 (src/heist/crewstory5a.js), mixed into HCrewStory5.
   01 NINE MINUTES      the deck of GOLDEN PELICAN at first light (Sunny's line), the ramp, the loading, the customs gate
   02 DON'T LOOK AT THE CAMERA   the fork (the fast bridge / the lower road), Ido in the air, Hadar in the cargo bay, the run to the garage
   03 FOUR YEARS AND SEVEN MONTHS   the reel on the old projector, the staff card, free roam to Dolev's marker
   Map facts used here (HLA): the ship's deck is a flat collider at y = 14 (x 310..520, z 3184..3216), the quay apron is ground 0 west of
   x = 370, the wash's mouth lies north of the pad, the port's main lane runs north on x = 224, the first street is z = 2640, the
   boulevard z = 2540, both cross the wash on bridges (flat colliders the van drives on). */
(function () {
  'use strict';
  const S5 = window.HCrewStory5; if (!S5) return;
  const clamp = S5.clamp, lerp = S5.lerp, PI = Math.PI;
  const DECK_Y = 14, PAD = { x: 420, z: 3200 }, HL = { x: 423, z: 3201, h: -0.6 };
  const RD = { x: -Math.SQRT1_2, z: -Math.SQRT1_2 };                     // the ramp runs north-west off the deck
  const RE = { x: 400, z: 3184 }, RP = { x: RE.x + RD.x * 8, z: RE.z + RD.z * 8 }, RF = { x: RP.x + RD.x * 54, z: RP.z + RD.z * 54 };
  const V0 = { x: RE.x - RD.x * 13, z: RE.z - RD.z * 13 }, H0 = Math.atan2(RD.x, RD.z);
  const LP = { x: 236, z: 3116 }, LANE = 224, GATE_Z = 2722, SIDE = { x0: 330, x1: 346 };
  const TR = [[285, 3096], [297, 3094], [309, 3096]];                    // the Director's camera trucks on the quay
  const STUDIO = { x: -219, z: -1460 };
  S5.GEO = { V0, H0, RF, RP, LP, LANE, GATE_Z, SIDE, STUDIO, DECK_Y };

  /* ---- a drawn cinema hall (the phone call, the booth's monitors): seats, a screen, a tear in one of four places, Sunny in seat 12 */
  S5.hallPic = function (c, w, h, o) {
    o = o || {}; const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, o.old ? '#1b1410' : '#10131c'); g.addColorStop(1, '#050507'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const sx = w * 0.16, sy = h * 0.1, sw = w * 0.68, sh = h * 0.42;
    c.fillStyle = o.lit ? '#cfd6e6' : '#6f7482'; c.fillRect(sx, sy, sw, sh); c.strokeStyle = '#2a2420'; c.lineWidth = 4; c.strokeRect(sx, sy, sw, sh);
    if (o.tear) { const tx = sx + sw * [0, 0.78, 0.2, 0.55, 0.9][o.tear], ty = sy + sh * [0, 0.08, 0.3, 0.55, 0.62][o.tear]; c.fillStyle = '#07070a'; c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + w * 0.035, ty + h * 0.07); c.lineTo(tx + w * 0.012, ty + h * 0.13); c.lineTo(tx + w * 0.05, ty + h * 0.2); c.lineTo(tx + w * 0.02, ty + h * 0.2); c.lineTo(tx - w * 0.012, ty + h * 0.12); c.lineTo(tx + w * 0.006, ty + h * 0.07); c.closePath(); c.fill(); }
    for (let r = 0; r < 4; r++) { const y = h * (0.6 + r * 0.1), n = 9 + r, sw2 = w * (0.7 + r * 0.09), x0 = (w - sw2) / 2; for (let i = 0; i < n; i++) { if (i === Math.floor(n / 2)) continue; c.fillStyle = o.old ? '#5a2320' : '#262b45'; const bw = sw2 / n * 0.8; c.fillRect(x0 + i * sw2 / n, y, bw, h * 0.085); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x0 + i * sw2 / n, y + h * 0.05, bw, h * 0.035); } }
    if (o.sunny) { const x = w * 0.57, y = h * 0.64; c.fillStyle = '#ff9f43'; c.beginPath(); c.arc(x, y, h * 0.06, 0, 7); c.fill(); c.fillStyle = '#2a1c14'; c.fillRect(x - h * 0.075, y + h * 0.05, h * 0.15, h * 0.2); c.fillStyle = '#ffe9c9'; c.font = '700 ' + Math.round(h * 0.085) + 'px sans-serif'; c.textAlign = 'center'; c.fillText('12', x, y + h * 0.33); }
    if (o.label) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(0, h - h * 0.14, w, h * 0.14); c.fillStyle = '#9fe8b8'; c.font = '700 ' + Math.round(h * 0.085) + 'px ui-monospace,monospace'; c.textAlign = 'center'; c.fillText(o.label, w / 2, h - h * 0.04); }
  };

  Object.assign(S5, {
    /* ======================================================================= the port: what stands there */
    portSet(from) {
      const W = this.world(), T = this.H.T, P = { late: !!this.save.flags.late, cols: [] };
      // the deck: the pad's plate, NESHER on it, the POD, the van
      try { const plate = HCrewStory4.deckPlate.call({ H: this.H }, PAD.x, DECK_Y, PAD.z); if (plate) { W.scene.add(plate); this.props.push({ group: plate, _own: true, dispose: () => plate.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }) }); } } catch (e) { console.error(e); }
      try { const hl = HFly.heli('nesher', { H: this.H, doors: 0 }); hl._own = true; hl.group.position.set(HL.x, DECK_Y, HL.z); hl.group.rotation.y = HL.h; W.scene.add(hl.group); this.props.push(hl); P.heli = hl; } catch (e) { console.error(e); P.heli = null; }
      try { const pod = HLAKit.prop('pod'); pod.group.position.set(416, DECK_Y, 3210); this.own(pod.group); try { pod.setOpen(1); } catch (e) {} } catch (e) { console.error(e); }
      // the ramp off the deck: a landing level with the deck, then the slope down to the quay
      const L = Math.hypot(54, DECK_Y), a = Math.atan2(DECK_Y, 54), ry = Math.atan2(-RD.x, -RD.z), steel = this.mat('#4b535a', { rough: 0.7, metal: 0.4 }), rail = this.mat('#e0b23a', { rough: 0.6, metal: 0.3 });
      const slope = (w, hgt, color, lx, up, mat) => { const m = this.box(w, hgt, L, color, (RP.x + RF.x) / 2, 0, (RP.z + RF.z) / 2, { mat }); m.rotation.order = 'YXZ'; m.rotation.y = ry; m.rotation.x = -a; const nx = Math.cos(ry), nz = -Math.sin(ry); m.position.set((RP.x + RF.x) / 2 + nx * lx, DECK_Y / 2 + up, (RP.z + RF.z) / 2 + nz * lx); return m; };
      slope(8.4, 0.35, 0, 0, -0.2, steel); slope(0.18, 0.9, 0, 4.1, 0.45, rail); slope(0.18, 0.9, 0, -4.1, 0.45, rail);
      const land = this.box(8.4, 0.35, 11, 0, RP.x - RD.x * 5, DECK_Y - 0.37, RP.z - RD.z * 5, { mat: steel }); land.rotation.y = ry;
      for (const k of [0.25, 0.55, 0.85]) { const x = lerp(RF.x, RP.x, k), z = lerp(RF.z, RP.z, k), g = Math.min(0, W.ground(x, z)); this.box(0.7, DECK_Y * k - g, 0.7, 0, x, g, z, { mat: steel }); }
      // the Director's trucks, and the container that hides them until the crane lifts it
      P.trucks = TR.map((p, i) => { const r = this.veh('truck', '#16171b', p[0], p[1], Math.atan2(V0.x - p[0], V0.z - p[1]), { seed: 4 + i, lights: false }); if (r) { const lamp = this.box(2.2, 0.5, 0.3, 0, 0, 3.4, 2.2, { parent: r.group, mat: this.mat('#222', { emissive: '#fff6d8', glow: 0 }) }); r.lamp = lamp; this.box(0.7, 0.6, 1.1, '#0c0c0e', 0, 3.3, 0.6, { parent: r.group }); } return r; }).filter(Boolean);
      try { const cn = HLAKit.prop('container', { color: 2, len: 12 }); cn.position.set(301, 0, 3107); cn.rotation.y = PI / 2 + 0.25; this.own(cn); P.box = cn; const cab = this.box(0.12, 60, 0.12, '#15171a', 301, 3, 3107); P.cable = cab; } catch (e) { console.error(e); }
      if (from !== 'deck') { if (P.box) P.box.position.y = 26; for (const r of P.trucks) if (r.lamp) r.lamp.material.emissiveIntensity = 2.5; }
      // the loading point: the loot off the POD on pallets, Sunny's escort car
      P.loot = []; for (let i = 0; i < 4; i++) { try { const cr = HLAKit.prop('crate', { s: 0.9, seed: i }); cr.position.set(LP.x - 3 + (i % 2) * 1.2, 0, LP.z + 9 + Math.floor(i / 2) * 1.2); this.own(cr); P.loot.push(cr); } catch (e) {} }
      P.escort = this.veh('sedan', '#ff8a3c', LP.x + 16, LP.z - 9, -PI / 2, { seed: 2 });
      // customs: the fence across the port's mouth, the main gate on the lane, the side exit
      const fmat = this.mat('#8d949b', { rough: 0.6, metal: 0.5, alpha: 0.55 });
      const fence = (x0, x1) => { this.box(x1 - x0, 3, 0.12, 0, (x0 + x1) / 2, 0, GATE_Z, { mat: fmat, shadow: false }); P.cols.push([x0, GATE_Z - 0.4, x1, GATE_Z + 0.4]); };
      fence(60, LANE - 8); fence(LANE + 8, SIDE.x0); fence(SIDE.x1, 452);
      this.box(3, 3.2, 3, '#d9d4c8', LANE + 10.5, 0, GATE_Z + 3); this.sign(t('c5_customs'), 5, 1.1, LANE + 10.5, 3.9, GATE_Z + 4.6, { ry: 0, bg: '#1a2a4a', fg: '#ffffff' });
      this.box(0.4, 1.3, 0.4, '#d23a2e', LANE - 8, 0, GATE_Z); const arm = this.box(15.6, 0.22, 0.22, '#f2f2f2', LANE, 1.15, GATE_Z, { mat: this.mat('#f2f2f2', { emissive: '#ff3a2a', glow: 0.25 }) }); arm.geometry.translate(7.8, 0, 0); arm.position.x = LANE - 8; arm.rotation.z = 1.35; P.arm = arm;
      this.sign('EXIT 2', 4, 1, (SIDE.x0 + SIDE.x1) / 2, 4, GATE_Z, { bg: '#143a1e', fg: '#c8ffd0' });
      // the lower road (z = 2640, east of the fork): the Director's parked equipment trucks to weave through
      P.jam = [[318, 2637.4, PI / 2], [348, 2642.8, -PI / 2], [379, 2637.3, PI / 2], [409, 2642.9, PI / 2], [438, 2637.5, -PI / 2]].map((p, i) => { const r = this.veh('truck', ['#3a3d44', '#5b4a3a', '#2c3a4a', '#4a4a4a', '#3c2f2a'][i], p[0], p[1], p[2], { seed: 9 + i, lights: false }); P.cols.push([p[0] - 4.3, p[1] - 1.45, p[0] + 4.3, p[1] + 1.45]); return r; });
      return P;
    },
    // the port's own colliders go into the drive once it is open
    portWalls(P) { for (const c of P.cols) this.wall(c[0], c[1], c[2], c[3], 4); P.gateCol = this.wall(LANE - 8, GATE_Z - 0.4, LANE + 8, GATE_Z + 0.4, 3, 'gate'); P.gateCol.on = false; },

    port(from) {
      const W = this.useMap(from === 'deck' ? 'dawn' : 'morning'); if (!W) { console.error('HCrewStory5: no LA map'); return; }
      if (from === 'deck') this.time('morning', 240);
      this.music(from === 'chase' ? 'la_chase' : 'la_dawn', 1); this.amb(0.45, { port: 1, la: 0.3 });
      const P = this.portSet(from); this.P = P;
      try { P.van = HLAKit.vehicle('van', { color: '#c9b88e', seed: 3, lights: true }); P.van._own = true; try { P.van.setDamage(0.18); } catch (e) {} P.van.group.position.set(V0.x, DECK_Y, V0.z); P.van.group.rotation.y = H0; W.scene.add(P.van.group); this.props.push(P.van); } catch (e) { console.error(e); P.van = null; }
      if (from === 'deck') this.deckIntro(P); else { this.fadeIn(0.8); this.portDrive(P, from); }
    },

    /* ======================================================================= 01: the deck (Sunny's line), then the wheel is Yoav's */
    deckIntro(P) {
      const Y = DECK_Y, G = { x: 413.4, z: 3199.4 }, SU = { x: 414.7, z: 3200.7 }, gh = Math.atan2(SU.x - G.x, SU.z - G.z);
      this.put('gefen', G.x, Y, G.z, gh, 'idle'); this.put('sunny', SU.x, Y, SU.z, gh + PI, 'crossed');
      const yv = this.put('yoav', V0.x + 2.2, Y, V0.z + 1.4, H0 + 0.5, 'idle');
      this.put('hadar', 417.5, Y, 3203.5, -2.2, 'crossed'); this.put('ido', HL.x - 4.4, Y, HL.z - 1.2, -1.9, 'idle'); this.put('nehorai', 414.8, Y, 3207.6, 2.6, 'kneel'); this.put('dolev', 417.9, Y, 3208.4, -2.4, 'idle');
      this.cine(true); this.card(1, 5); this.fadeIn(1.4);
      const eye = Y + 1.62, head = (p, dy) => [p.x, eye + (dy || 0), p.z];
      // Sunny, over Gefen's shoulder
      this.cam([G.x - 0.95, eye + 0.12, G.z - 1.5], head(SU, -0.06), 34);
      this.camTo([G.x - 0.7, eye + 0.1, G.z - 1.25], head(SU, -0.06), 32, 3.2);
      let lift = 0, lights = 0, heliT = 0;
      this.sceneTick = dt => { this.rigsTick(dt); this.movesTick(dt); if (lift && P.box) { P.box.position.y = Math.min(26, P.box.position.y + dt * 4.2 * (this.T.fast ? 6 : 1)); } if (lights) { lights = Math.min(1, lights + dt * 1.6); for (const r of P.trucks) if (r.lamp) r.lamp.material.emissiveIntensity = 3 * lights; } };
      const toWheel = () => {
        this.skipFn = null; const run = this.run;
        if (P.box) P.box.position.y = 26; for (const r of P.trucks) if (r.lamp) r.lamp.material.emissiveIntensity = 2.5;
        // the camera settles behind the van while Yoav gets in; then the wheel is the player's, with no cut
        const bx = V0.x - RD.x * 8.2, bz = V0.z - RD.z * 8.2;
        this.walkTo('yoav', V0.x + 1.3, V0.z + 0.2, 1.1, 'walk');
        this.camTo([bx, Y + 3.3, bz], [V0.x + RD.x * 6, Y + 1.3, V0.z + RD.z * 6], 58, 1.9);
        this.at(this.k(2.0), () => { if (run !== this.run) return; this.cine(false); this.portDrive(P, 'deck'); });
      };
      this.skipFn = () => { this.cutLines(); toWheel(); };
      this.lines([0.9, ['sunny', 'c5_l1'], 0.3,
        // the camera stays on Gefen: over his shoulder the crane lifts a container off a row of camera trucks, and every lamp turns on him
        () => { this.camTo([G.x + 1.75, eye + 0.05, G.z + 2.3], [G.x - 4, eye - 0.35, G.z - 4.6], 40, 2.2); lift = 1; this.sfx('craneMagnet', { kind: 'grab' }); this.sfx('metalGroan', { duration: 3, x: 301, y: 6, z: 3107 }); }, 2.6,
        () => { lights = 0.01; this.sfx('click'); try { const fx = HLAKit.fx(this.world().scene); for (const p of TR) fx.flash(p[0], 4, p[1], { color: 0xfff2d0, power: 2.2, life: 0.4 }); } catch (e) {} }, 0.7,
        ['director', 'c5_l2', { pa: true }], 0.2,
        () => { this.pose('yoav', 'idle'); const g = yv && yv.group; if (g) g.rotation.y = Math.atan2(G.x - g.position.x, G.z - g.position.z); this.camTo([G.x - 2.9, eye + 0.1, G.z - 0.4], [V0.x + 2.2, eye - 0.1, V0.z + 1.4], 36, 1.2); },
        ['yoav', 'c5_l3'],
        () => { const g = this.rig('gefen').group; g.rotation.y = Math.atan2(V0.x + 2.2 - G.x, V0.z + 1.4 - G.z); this.pose('gefen', 'point'); this.sfx('click'); this.camTo([V0.x + 4.4, eye + 0.2, V0.z + 3.2], head(G, -0.05), 36, 1.1); },
        ['gefen', 'c5_l4'], 0.15], toWheel);
    },

    /* ======================================================================= 01-02 on wheels: ramp -> loading -> the gate -> the fork -> the river */
    portDrive(P, from) {
      const W = this.world(), F = this.save.flags, run = this.run;
      const full = [[V0.x, V0.z], [RP.x, RP.z], [RF.x, RF.z], [330, 3128], [LP.x, LP.z], [LANE, 3086], [LANE, 2760], [LANE, GATE_Z], [LANE + 6, 2652], [281, 2640], [281, 2552], [300, 2540], [381, 2540], [481, 2540], [581, 2540], [660, 2540]];
      const route = from === 'deck' ? full : from === 'load' ? full.slice(4) : full.slice(7);
      const at = from === 'deck' ? { x: V0.x, z: V0.z, h: H0 } : from === 'load' ? { x: LP.x, z: LP.z, h: -PI / 2 } : { x: LANE, z: GATE_Z - 10, h: PI };
      for (const id of ['yoav', 'hadar', 'gefen', 'nehorai', 'dolev']) { const r = this.rig(id); if (r && r.group.parent) r.group.parent.remove(r.group); }
      const S = this.drive({ route, at, speed: from === 'chase' ? 10 : 0, rig: P.van, crew: ['yoav', 'hadar', 'gefen', 'nehorai', 'dolev'], tick: (dt, car) => tick(dt, car) });
      if (!S) return;
      if (from === 'deck') { S.car.y = DECK_Y; S.car.vy = 0; try { HRide.cam(null); } catch (e) {} }
      // the ramp as ground: the landing (level with the deck) and the slope, both from the foot up
      S.ramps.push({ on: true, x: RF.x, z: RF.z, dx: -RD.x, dz: -RD.z, len: 54, w: 8.4, y: 0, hgt: DECK_Y, curve: 1 }, { on: true, x: RP.x, z: RP.z, dx: -RD.x, dz: -RD.z, len: 11, w: 8.4, y: DECK_Y, hgt: 0, curve: 1 });
      this.portWalls(P);
      let saidLate = false;
      let phase = from === 'deck' ? 'ramp' : from === 'load' ? 'toLP' : 'fork', clock = F.clock === undefined ? 540 : F.clock, late = !!F.late, picked = null, armK = late ? 1 : 0, said = {}, seaT = 0, riverT = 0;
      if (from === 'deck') F.route = null;      // a retry or a load on the deck keeps the customs clock and the late state (a new game starts with empty flags)
      if (late && P.gateCol) P.gateCol.on = true;      // a late state that came back from a save or a retry: the main gate is shut, the bypass is the way
      const sideX = (SIDE.x0 + SIDE.x1) / 2;
      const objs = () => {
        if (phase === 'ramp') this.obj('c5_o1', late ? [{ t: 'c5_o1a', cur: true }, { t: 'c5_o1e' }] : ['c5_o1a']); else if (phase === 'toLP') this.obj('c5_o1', late ? [{ t: 'c5_o1a', done: true }, { t: 'c5_o1b', cur: true }, { t: 'c5_o1e' }] : ['c5_o1a', 'c5_o1b']); else if (phase === 'toGate') this.obj('c5_o1', ['c5_o1a', 'c5_o1b', late ? 'c5_o1d' : 'c5_o1c']);
        else if (phase === 'fork') this.obj('c5_o2', picked ? ['c5_o2a', 'c5_o2b'] : ['c5_o2a']);
      };
      const goal = () => { if (phase === 'ramp' || phase === 'toLP') HRide.goal(LP.x, LP.z, t('c5_m_load')); else if (phase === 'toGate') HRide.goal(late ? (SIDE.x0 + SIDE.x1) / 2 : LANE, GATE_Z - 6, t(late ? 'c5_m_side' : 'c5_m_gate')); else HRide.goal(620, picked === 'B' ? 2640 : 2540, t('c5_m_river')); };
      const lateNow = () => { if (late) return; late = true; saidLate = true; clock = 0; F.late = true; F.clock = 0; this.persist(); this.toast('c5_t_late', '#ff6b5c'); this.sfx('shipHorn', { duration: 1.6 }); if (P.gateCol) P.gateCol.on = true; this.lines([['sunny', 'c5_g_late', { radio: true }], ['sunny', 'c5_g_late2', { radio: true }]]); objs(); goal(); };
      const startChase = () => {
        phase = 'fork'; this.step = 'chase'; this.chipDel('customs'); F.clock = clock; this.persist();
        this.music('la_chase', 2); this.card(2, 4.5); this.label(2, null); objs(); goal();
        this.at(this.k(1.2), () => { if (run === this.run) this.say('hadar', 'c5_r0'); });
        // the Director's camera trucks pull out after the van; a patrol car too when customs were late
        this.chaseOn({ n: 2, kind: 'suv', color: '#141518', label: t('c5_expo'), col: '#c9a0ff', vmax: 21, range: 130, fill: 34, drain: 7, start: 70, heat0: 0.1, calm: 1e9,
          onFull: () => this.failCard('c5_f_shot', 'c5_f_shotS', () => this.go('chase')) });
        if (late && this.chase) { const car = this.car(), r = this.veh('police', null, car.x + 4, car.z + 95, car.h, {}); if (r) this.chase.list.push({ rig: r, x: car.x + 4, z: car.z + 95, h: car.h, v: 10, ti: 0, sees: false, sirT: 0, lost: 0, police: true }); this.chase.o.siren = true; }
      };
      const loading = () => {
        phase = 'loading'; this.step = 'load'; this.cp = 'load'; this.save.cp = 'load'; F.clock = clock; this.persist(); this.label(2, null);
        this.park(true); this.cine(true); this.obj('', []);
        const car = this.car(), bx = car.x + 5.2, bz = car.z + 0.4;     // the van's back doors (it stands heading west)
        try { HRide.setCrew({ driver: { id: 'yoav', rig: this.rig('yoav') }, pax: [{ id: 'hadar', rig: this.rig('hadar') }] }); } catch (e) { console.error(e); }
        this.scene = W.scene;
        this.put('dolev', LP.x - 2.4, 0, LP.z + 8.2, PI, 'idle'); this.put('nehorai', LP.x - 1.0, 0, LP.z + 8.4, PI, 'idle'); this.put('gefen', bx + 1.6, 0, bz + 2.6, -2.2, 'idle'); this.put('sunny', bx + 3.2, 0, bz - 2.2, -PI / 2, 'idle'); this.put('ido', bx + 7, 0, bz + 5, 0.6, 'idle');
        try { const g = this.rig('gefen'); if (g.bag) g.bag.visible = true; } catch (e) {}
        try { HRide.cam({ pos: [bx + 9.5, 2.6, bz + 9], look: [bx - 1, 1.1, bz + 2.5], fov: 42, ease: 0 }); } catch (e) {}
        const end = () => {
          this.skipFn = null; if (run !== this.run) return;
          for (const id of ['dolev', 'nehorai', 'gefen', 'sunny', 'ido']) { const r = this.rig(id); if (r && r.group.parent) r.group.parent.remove(r.group); if (r) r.c5 = null; }
          for (const cr of P.loot) cr.visible = false;
          try { HRide.setCrew({ driver: { id: 'yoav', rig: this.rig('yoav') }, pax: ['hadar', 'gefen', 'nehorai', 'dolev'].map(id => ({ id, rig: this.rig(id) })) }); } catch (e) { console.error(e); }
          if (P.heli) P.heli.group.visible = false; P.heliUp = 0;
          this.cine(false); try { HRide.cam(null); } catch (e) {} this.park(false); phase = 'toGate'; objs(); goal();
          if (late && !saidLate) { saidLate = true; this.toast('c5_t_late', '#ff6b5c'); this.say('sunny', 'c5_g_late', { radio: true }); }
        };
        this.skipFn = () => { this.cutLines(); this.moves = []; end(); };
        this.lines([0.4,
          () => { this.walkTo('dolev', bx + 0.9, bz + 0.9, 3.2, 'carry'); this.walkTo('nehorai', bx + 0.9, bz - 0.6, 3.6, 'carry'); if (P.loot[0]) P.loot[0].visible = false; if (P.loot[1]) P.loot[1].visible = false; try { this.rig('dolev').bag.visible = true; this.rig('nehorai').bag.visible = true; } catch (e) {} },
          ['dolev', 'c5_ld1'], ['nehorai', 'c5_ld2'], () => { try { HRide.cam({ pos: [bx + 4.6, 1.9, bz + 5.4], look: [bx + 1.6, 1.4, bz + 2.6], fov: 38, ease: 0 }); } catch (e) {} this.sfx('hookClunk'); }, ['gefen', 'c5_ld3'],
          () => { try { HRide.cam({ pos: [bx + 9, 2.2, bz + 3], look: [LP.x + 16, 1.2, LP.z - 9], fov: 44, ease: 0 }); } catch (e) {} this.walkTo('sunny', LP.x + 14.6, LP.z - 7.2, 2.6, 'walk'); },
          ['sunny', 'c5_ld4'], ['hadar', 'c5_ld5'],
          () => { P.heliUp = 0.001; try { HRide.cam({ pos: [RF.x - 22, 3, RF.z - 8], look: [HL.x, DECK_Y + 6, HL.z], fov: 40, ease: 0 }); } catch (e) {} this.sfx('heliStart', { duration: 3, x: HL.x, y: DECK_Y, z: HL.z }); this.walkTo('ido', bx + 24, bz + 16, 1.4, 'run'); },
          ['ido', 'c5_ld6', { radio: true }], 0.9], end);
      };
      const tick = (dt, car) => {
        this.rigsTick(dt); this.movesTick(dt);
        if (this.parked) { car.vx = 0; car.vz = 0; car.vf = 0; }
        // NESHER lifts off the deck with Ido
        if (P.heliUp && P.heli) { P.heliUp += dt * (this.T.fast ? 5 : 1); const k = P.heliUp, g = P.heli.group; try { P.heli.update(dt, { rpm: clamp(k / 2, 0, 1) }); } catch (e) { try { P.heli.setRotor(clamp(k / 2, 0, 1)); } catch (e2) {} } if (k > 2.2) { const u = k - 2.2; g.position.y = DECK_Y + u * u * 1.6; g.position.z = HL.z - Math.max(0, u - 1.5) * 16; g.rotation.y = HL.h - Math.min(1.2, u * 0.25); } }
        if (this.failing || phase === 'loading' || phase === 'done') return;
        // the customs clock runs in game time only: nine minutes on the dial, six times faster than the wall
        if (phase === 'ramp' || phase === 'toLP' || phase === 'toGate') {
          if (!late) { clock = Math.max(0, clock - dt * 6); F.clock = clock; if (clock <= 0) lateNow(); }
          this.chip('customs', t('c5_customs'), late ? t('c5_customs_on') : this.ltr(this.clock(clock)), late ? '#ff6b5c' : clock < 120 ? '#ffb35c' : '#fff', null, late || clock < 120);
          this.label(2, late && phase !== 'toGate' ? this.toScreen(sideX, 7, GATE_Z) : null, t('c5_m_side2'), '#7dffb0');
          armK = clamp(late ? armK + dt * 0.8 : 1 - clock / 40, 0, 1); if (P.arm) P.arm.rotation.z = 1.35 * (1 - armK);
        }
        // off the ramp's side and into the harbour
        if ((phase === 'ramp' || phase === 'toLP') && !this.T.god) { if (car.y < -0.7 || (car.onWater && car.z > 3100)) { seaT += dt; if (seaT > 0.7) { phase = 'done'; this.sfx('glassBig'); this.failCard('c5_f_sea', 'c5_f_seaS', () => this.go('deck')); return; } } else seaT = 0; }
        if (phase === 'ramp') { if (!said.o) { said.o = 1; objs(); goal(); } if (car.y < 0.6 && Math.hypot(car.x - RF.x, car.z - RF.z) < 26) { phase = 'toLP'; objs(); } }
        else if (phase === 'toLP') { if (!said.o2) { said.o2 = 1; objs(); goal(); } if (Math.hypot(car.x - LP.x, car.z - LP.z) < 9 && Math.abs(car.vf) < 3.2) { phase = 'wait'; this.at(0, loading); } else if (this.T.bot && Math.hypot(car.x - LP.x, car.z - LP.z) < 14) { car.vx *= 0.9; car.vz *= 0.9; } }
        else if (phase === 'toGate') {
          if (!late && !said.g && car.z < GATE_Z + 70) { said.g = 1; this.say('sunny', 'c5_g_ok', { radio: true }); }
          if (car.z < GATE_Z - 5) { if (!late) this.toast('c5_t_made', '#7dffb0'); this.at(0, startChase); phase = 'wait'; }
        }
        else if (phase === 'fork') {
          if (!picked) {
            const near = Math.hypot(car.x - 281, car.z - 2640) < 190;
            this.label(0, near ? this.toScreen(281, 9, 2575) : null, t('c5_rA'), '#ffd98a'); this.label(1, near ? this.toScreen(352, 9, 2640) : null, t('c5_rB'), '#9fd0ff');
            if (car.z < 2606 && car.x > 255 && car.x < 310) picked = 'A'; else if (car.x > 326 && car.z > 2622 && car.z < 2660) picked = 'B';
            if (picked) { F.route = picked; this.persist(); this.label(0, null); this.label(1, null); this.say('yoav', picked === 'A' ? 'c5_rA1' : 'c5_rB1'); objs(); goal(); if (this.chase) { const o = this.chase.o; if (picked === 'A') { o.fill = 30; o.vmax = 22; } else { o.fill = 44; o.range = 70; o.drain = 4.5; } } }
          }
          // the river: over either bridge
          if (car.x > 566 && car.z < 2700 && car.z > 2480) { riverT += dt; if (riverT > 0.25) { phase = 'done'; if (!F.route) F.route = car.z > 2590 ? 'B' : 'A'; this.persist(); this.label(0, null); this.label(1, null); this.cut(() => this.go('air'), 0.35); } }
        }
      };
      const win = () => {
        const car = this.car(); this.winFn = win; if (!car) return;
        if (phase === 'ramp' || phase === 'toLP') { HRide.reset({ x: LP.x + 3, z: LP.z, h: -PI / 2 }); phase = 'toLP'; }
        else if (phase === 'loading') { if (this.skipFn) { const f = this.skipFn; this.skipFn = null; f(); } }
        else if (phase === 'toGate') HRide.reset({ x: late ? (SIDE.x0 + SIDE.x1) / 2 : LANE, z: GATE_Z - 8, h: PI });
        else if (phase === 'fork') HRide.reset({ x: 570, z: 2540, h: PI / 2, speed: 8 });
      };
      this.winFn = win;
      this.info = () => ({ phase, clock: Math.round(clock * 10) / 10, late, picked, gate: !!(P.gateCol && P.gateCol.on), cops: this.chase ? this.chase.list.filter(c => c.police).length : 0 });
      if (from === 'load') this.at(0.3, loading); else if (from === 'chase') this.at(0.2, startChase);
    },
  });
  S5.def('deck', function () { this.port('deck'); });
  S5.def('load', function () { this.port('load'); });
  S5.def('chase', function () { this.port('chase'); });
})();
