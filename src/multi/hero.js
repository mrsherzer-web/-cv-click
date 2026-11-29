/* Chapter 4 "THE BATTLE OF KATZIR": the hero (Ido) — third-person controller, over-the-shoulder camera, aim with soft
   assist and the five gadgets (pulse glove, jet boots, energy shield, swarm missiles, mega beam). MULTI_SPEC.md section E.

   MHero.spawn(ctx, { x, z, h, rig?, gadgets?, hp? }) -> hero (= ctx.hero, a kernel entity: team 'good', kind 'hero', keep).
   Conventions: metres, seconds, y up. Heading h / camera yaw: forward = (sin a, cos a). pitch > 0 = the camera looks DOWN.
   hero.x/y/z = centre of the hit sphere (feet + 1 m); hero.feet = the height of the soles.
   Input (keyboard + mouse): WASD move · Shift tap = dash (i-frames), hold = sprint · Space jump, again in the air = jet
   jump, hold = hover on fuel · LMB pulse · RMB / Q shield (raise it just before an impact = parry) · E hold = paint
   missile locks, release = launch · R mega beam when hero.ult >= 1. Touch: left stick moves, right stick aims (auto-fire
   on a target), MHud's buttons write the same key codes into Input.keys. */
const MHero = (() => {
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k;
  const damp = (k, dt) => 1 - Math.exp(-k * dt), wrap = (a) => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };

  const TUNE = {
    // movement
    run: 6.4, sprint: 9.6, accel: 15, decel: 12, airCtl: 4.2, airDrag: 0.5, shieldMove: 0.55, beamMove: 0.3, turn: 13,
    gravity: 26, jump: 9.4, jumpCut: 30, coyote: 0.13, buffer: 0.14, fallMax: 36, step: 0.5, snap: 0.55,
    // jet boots
    jetJump: 10.5, jetJumpFuel: 0.16, hoverUp: 4.2, hoverAcc: 30, hoverFuel: 0.25, hoverCeil: 24, fuelRegen: 0.6, fuelDelay: 0.3,
    // dash
    dashSpeed: 25, dashTime: 0.19, dashCd: 0.8, dashIframes: 0.34,
    // pulse glove
    pulseRate: 0.105, pulseSpeed: 135, pulseDmg: 10, pulseHeat: 0.047, pulseCool: 0.5, pulseCoolDelay: 0.22, pulseUnlock: 0.35, pulseSpread: 0.0035,
    // shield
    shieldDrain: 0.11, shieldCost: 0.014, shieldBreakAt: 0.3, parry: 0.22, parryGap: 0.3, energyRegen: 0.24, energyDelay: 1.1, parryDmgK: 3,
    // missiles
    mslMax: 6, mslLockT: 0.13, mslCone: 0.5, mslRange: 220, mslDmg: 34, mslSplash: 4, mslCd: 2, mslCdPer: 0.5, mslGap: 0.07,
    // mega beam
    beamWind: 0.5, beamDur: 3, beamDps: 260, beamRadius: 1.2, beamRange: 340, beamArmor: 0.4, ultPerKill: 0.07, ultAlly: 0.35, ultParry: 0.05,
    // damage
    touchSprint: true, hp: 100, regenDelay: 5, regenRate: 6, regenCap: 0.6, hitIframes: 0.22, bigHit: 12, reviveInvuln: 2.5, knock: 0.22,
    // camera + aim
    sens: 0.0024, sensY: 0.0021, stickYaw: 2.9, stickPitch: 1.7, pitchMin: -1.15, pitchMax: 1.2, dist: 4.7, distAim: 4.0, distBeam: 5.4,
    shoulder: 0.62, headY: 1.55, boomUp: 0.3, fov: 62, fovSprint: 67, fovDash: 73, fovBeam: 55, camPad: 0.35,
    assistMouse: 0.065, assistTouch: 0.21, assistRange: 230, touchPull: 3.2, leadMax: 45,
  };
  const COL = { pulse: 0x4da3ff, shield: 0x2f9dff, parry: 0xbdf3ff, jet: 0x8fd4ff, missile: 0xffb060, beam: 0x9aa8ff };
  const GADGETS = ['pulse', 'boots', 'shield', 'missiles', 'beam'], ACC = { pulse: 'glove', boots: 'boots', missiles: 'pack', beam: 'shoulder' };
  const ZERO = { x: 0, y: 0, mag: 0 };
  const sfx = (name, fb, o) => { const A = window.HAudio; if (!A || !A.sfx) return; const n = A.sfxNames && A.sfxNames.indexOf(name) >= 0 ? name : fb; if (n) A.sfx(n, o); };

  // which of the chapter-4 full-body poses this rig knows (another module adds them): an unknown pose leaves the rest pose
  function probe(rig) {
    const sup = Object.create(null), B = rig.bones;
    if (!B || !rig.setPose) return sup;
    const sig = () => { let s = 0; for (let i = 0; i < B.length; i++) { const r = B[i].rotation, p = B[i].position; s += r.x * (i + 1) + r.y * (i + 2.3) + r.z * (i + 3.7) + p.y * 5.1 + p.z * 1.7; } return s; };
    try {
      rig.setPose('mh_none', 0.37, 1); const base = sig();
      for (const n of ['aim2', 'jump', 'hover', 'dash', 'down']) { rig.setPose(n, 0.37, 1); sup[n] = Math.abs(sig() - base) > 1e-4; }
      rig.setPose('idle', 0, 1);
    } catch (e) { /* a rig without poses: overlays only */ }
    return sup;
  }

  function spawn(ctx, o) {
    o = o || {};
    if (MHero.hero) MHero.hero.dispose();
    const H = ctx.H, T = ctx.T, K = TUNE, cv = H.canvas;
    let rig = o.rig || null; const ownRig = !rig;
    if (!rig) { try { rig = H.makePerson('ido', { outfit: 'white' }); } catch (e) { rig = H.makePerson('civ', { seed: 26 }); } }
    if (rig.group.parent) rig.group.parent.remove(rig.group); ctx.scene.add(rig.group);
    const prevOrder = rig.group.rotation.order; rig.group.rotation.order = 'YXZ';
    const B = rig.bones || null, BN = B && window.HModels && HModels.BONES ? HModels.BONES : null, sup = probe(rig);
    const fov0 = H.camera ? H.camera.fov : 60;
    const qA = new T.Quaternion(), vA = new T.Vector3(), DOWN = new T.Vector3(0, -1, 0);

    // ---------------- private state ----------------
    let disposed = false, viewStale = true, viewInit = false;
    let px = 0, py = 0, pz = 0, camDist = K.dist, camFov = K.fov, kick = 0, dip = 0, trauma = 0, shoulderK = K.shoulder;
    let coyoteT = 0, bufferT = 0, airT = 0, usedAirJump = false, fuelOut = false, sinceHover = 9, jetBurst = 0;
    let dashT = 0, dashX = 0, dashZ = 1, iframes = 0, dodgeT = 0, sprinting = false;
    let sinceFire = 9, recoil = 0, shieldT = 0, parryOk = true, sinceShield = 9, lockT = 0, salvoT = 0, salvoSide = 1;
    let sinceHurt = 9, flinch = 0, downT = 0, reviveT = 0, invulnT = 0, slowT = 0, jetSndT = 0;
    let beamT = 0, beamO = null, beamH = null, beamFired = false;
    let animT = 0, runPh = 0, aimK = 0, blockK = 0, leanX = 0, leanZ = 0, rigY = null, poseName = null, poseT = 0, poseK = 1;
    const salvo = [], edge = Object.create(null), mb = { fire: false, shield: false }, trk = { e: null, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
    const info = { kind: 'beam', src: null, x: 0, y: 0, z: 0 }, trailPos = { x: 0, y: 0, z: 0 }, mz = { x: 0, y: 0, z: 0 };
    let shieldFx = null, jetL = null, jetR = null, trailFx = null;

    const tap = (name, held, now) => { const p = edge[name] || 0; edge[name] = held ? 1 : now ? 2 : 0; return (held && p !== 1) || (now && !held && p !== 2); };
    const INP = typeof Input !== 'undefined' ? Input : null, touch = () => !!(INP && INP.touchMode);
    const groundAt = (x, z) => ctx.groundY(x, z);
    // the floor under a point: terrain, or a roof / boulder / wall top no higher than `reach` (so walls are never climbed)
    function floorAt(x, z, feet, reach) {
      const w = ctx.world, terr = groundAt(x, z);
      if (!w || !w.rayGround) return terr;
      const oy = Math.max(feet, terr) + 1.1, t = w.rayGround(x, oy, z, 0, -1, 0, oy - terr + 0.3);
      if (t > 0.02) { const fy = oy - t; if (fy > terr + 0.04 && fy <= reach) return fy; }
      return terr;
    }
    function ensureFx() {
      const fx = ctx.fx; if (!fx) return;
      if (!shieldFx && fx.shield && hero.gadgets.has('shield')) shieldFx = fx.shield(rig.group, { radius: 1.18, color: COL.shield, offset: [0, 1.0, 0] });
      if (!jetL && fx.jet && hero.gadgets.has('boots')) {
        const j = rig.jets, mk = (anchor, bone, sx) => (anchor ? fx.jet(anchor, { size: 0.85, color: COL.jet }) : fx.jet(B && BN ? B[bone] : rig.group, { offset: B && BN ? [0, -0.5, 0.03] : [sx * 0.11, 0.06, 0], size: 0.85, color: COL.jet }));
        jetL = mk(j && j.footL, BN && BN.shinL, 1); jetR = mk(j && j.footR, BN && BN.shinR, -1);
      }
      if (!trailFx && fx.trail) { trailFx = fx.trail(trailPos, { color: COL.pulse, width: 0.5, len: 7, life: 0.35 }); if (trailFx && trailFx.set) trailFx.set(false); }
    }
    function accessories() { for (const id in ACC) { const a = rig[ACC[id]]; if (a && a.visible !== undefined) a.visible = hero.gadgets.has(id); } }

    // ---------------- the hero ----------------
    const sx0 = o.x || 0, sz0 = o.z || 0, h0 = o.h || 0, g0 = groundAt(sx0, sz0);
    const hero = ctx.hero = ctx.add({
      team: 'good', kind: 'hero', keep: true, x: sx0, y: g0 + 1, z: sz0, r: 0.85, hp: o.hp || K.hp, maxHp: o.hp || K.hp,
      h: h0, feet: g0, vx: 0, vy: 0, vz: 0, onGround: true, rig,
      energy: 1, fuel: 1, ult: 0, heat: 0, overheated: false,
      yaw: h0, pitch: 0.1, enabled: true, state: 'play',          // state: 'play' | 'beam' | 'down'
      shieldOn: false, shieldBroken: false, hovering: false, painting: false, dashing: false, sprinting: false, locks: [],
      cd: { pulse: 0, dash: 0, missiles: 0 }, cdMax: { dash: K.dashCd, missiles: K.mslCd },
      aim: { x: sx0, y: g0 + 1.4, z: sz0 + 50, dx: 0, dy: 0, dz: 1, target: null, ang: 0 },
      view: { x: sx0, y: g0 + 3, z: sz0 - 5, fx: 0, fy: 0, fz: 1, fov: K.fov, dist: K.dist },
      stats: { shots: 0, kills: 0, parries: 0, taken: 0, downs: 0, missiles: 0, beams: 0 },
      gadgets: new Set(o.gadgets || ['pulse']), poses: sup,

      has(id) { return this.gadgets.has(id); },
      give(id, quiet) {
        if (GADGETS.indexOf(id) < 0) return false;
        const had = this.gadgets.has(id); this.gadgets.add(id); accessories(); ensureFx();
        if (!had && !quiet) { if (ctx.hud && ctx.hud.gadgetGet) ctx.hud.gadgetGet(id); sfx('gadgetGet', 'accessGranted', { vol: 0.8 }); if (ctx.fx && ctx.fx.ring) ctx.fx.ring(this.x, this.feet + 0.1, this.z, { radius: 3, color: COL.pulse, dur: 0.6 }); }
        if (!had) ctx.emit('gadget', id);
        return !had;
      },
      take(id) { this.gadgets.delete(id); accessories(); if (id === 'shield') dropShield(); if (id === 'missiles') { this.locks.length = 0; this.painting = false; } },
      enable(on) { this.enabled = !!on; if (!on) { mb.fire = mb.shield = false; dropShield(); this.locks.length = 0; this.painting = false; } },
      teleport(x, z, h, y) {
        this.x = x; this.z = z; const g = groundAt(x, z); this.feet = y !== undefined ? Math.max(y, g) : g; this.y = this.feet + 1; this.vx = this.vy = this.vz = 0;
        this.onGround = this.feet <= g + 0.01; if (h !== undefined) { this.h = h; this.yaw = h; this.pitch = 0.1; }
        rigY = this.feet; viewInit = false; place(); solveView(0, null);
      },
      look(yaw, pitch) { if (yaw !== undefined) this.yaw = yaw; if (pitch !== undefined) this.pitch = clamp(pitch, K.pitchMin, K.pitchMax); },
      lookAt(x, y, z) { const v = this.view, dx = x - v.x, dy = y - v.y, dz = z - v.z; this.yaw = Math.atan2(dx, dz); this.pitch = clamp(-Math.atan2(dy, Math.hypot(dx, dz)), K.pitchMin, K.pitchMax); },
      heal(n) { if (!this.alive) return 0; const b = this.hp; this.hp = Math.min(this.maxHp, this.hp + n); return this.hp - b; },
      addEnergy(k) { this.energy = clamp(this.energy + k, 0, 1); this.fuel = clamp(this.fuel + k, 0, 1); if (this.energy >= K.shieldBreakAt) this.shieldBroken = false; },
      addUlt(k) { this.ult = clamp(this.ult + k, 0, 1); },
      // the pulse muzzle (right hand, arm stretched along the aim) in world space
      muzzle(out) {
        out = out || {}; const a = this.aim, rx = -Math.cos(this.h), rz = Math.sin(this.h);
        out.x = this.x + rx * 0.22 + a.dx * 0.62; out.y = this.feet + 1.42 + a.dy * 0.62; out.z = this.z + rz * 0.22 + a.dz * 0.62; return out;
      },
      setPose(name, k) { poseName = name || null; poseT = 0; poseK = k === undefined ? 1 : k; return this; },
      revive(hp) {
        const full = this.maxHp; hp = hp === undefined ? full * 0.6 : hp <= 1 ? full * hp : hp;
        const was = this.state === 'down' || !this.alive;
        this.alive = true; this.hp = clamp(hp, 1, full); this.state = 'play'; this.energy = 1; this.fuel = 1; this.heat = 0; this.overheated = false; this.shieldBroken = false;
        if (ctx.ents.indexOf(this) < 0) ctx.ents.push(this);
        invulnT = K.reviveInvuln; sinceHurt = 0; fuelOut = false; if (was) { reviveT = 0.7; downT = 0; }
        if (ctx.fx) { if (ctx.fx.ring) ctx.fx.ring(this.x, this.feet + 0.1, this.z, { radius: 5, color: 0x5cf2a8, dur: 0.7 }); if (ctx.fx.spark) ctx.fx.spark(this.x, this.feet + 1, this.z, 16, 0x9fffd0); }
        sfx('revive', 'checkpoint', { vol: 0.8 }); if (was) ctx.emit('heroUp', this);
        return this;
      },
      // the director's (or the player's) mega beam: { target: entity | {x,y,z}, power = 1, dur = 3, color, onDone }
      megaBeam(opt) {
        if (!this.alive || this.state === 'down' || this.state === 'beam') return false;
        beamO = opt || {}; beamT = 0; beamFired = false; this.state = 'beam'; dropShield(); this.locks.length = 0; this.painting = false; dashT = 0;
        sfx('beamCharge', 'riser', { vol: 0.7 }); return true;
      },
      endBeam() { endBeam(false); return this; },   // stops a running mega beam at once (no onDone)
      onHit(dmg, inf) { return takeHit(dmg, inf || {}); },
      onKill() { goDown(); },
      update(dt) { if (!disposed && dt > 0) step(dt); },
      camera(dt, cam, mouse) { if (!disposed) frameCamera(dt, cam, mouse); },
      dispose() { teardown(); },
    });
    hero.gadgets.forEach((id) => { if (GADGETS.indexOf(id) < 0) hero.gadgets.delete(id); });
    info.src = hero; rigY = hero.feet;

    // ---------------- damage ----------------
    function dropShield() { if (hero.shieldOn) { hero.shieldOn = false; if (shieldFx) shieldFx.set(false); } }
    function takeHit(dmg, inf) {
      if (hero.state === 'down' || invulnT > 0) return 0;
      if (iframes > 0) { if (dodgeT <= 0) { dodgeT = 0.4; ctx.emit('dodge', hero); } return 0; }
      const fx = ctx.fx, hasP = inf.x !== undefined, ix = hasP ? inf.x : hero.x, iy = hasP ? inf.y : hero.y, iz = hasP ? inf.z : hero.z;
      if (hero.shieldOn) {
        if (shieldT <= K.parry && parryOk) {   // a block raised just in time: send it back
          if (inf.proj && fx && fx.reflect) { try { fx.reflect(inf.proj, { team: 'good', owner: hero, dmgK: K.parryDmgK, speedK: 1.5, color: COL.parry }); } catch (e) { /* not reflectable */ } }
          if (shieldFx) shieldFx.hit(ix, iy, iz);
          if (fx) { if (fx.ring) fx.ring(hero.x, hero.y, hero.z, { radius: 3.2, color: COL.parry, dur: 0.35 }); if (fx.flash) fx.flash(COL.parry, 0.16); if (fx.shake) fx.shake(0.25); }
          sfx('parry', 'hackOk', { vol: 0.9 }); hero.energy = Math.min(1, hero.energy + 0.2); hero.stats.parries++; if (hero.gadgets.has('beam')) hero.ult = Math.min(1, hero.ult + K.ultParry);
          if (H.timeScale === 1) { H.timeScale = 0.3; slowT = 0.11; }
          ctx.emit('parry', hero, inf); return 0;
        }
        hero.energy -= dmg * K.shieldCost; if (shieldFx) shieldFx.hit(ix, iy, iz); sfx('shieldHit', 'impact', { vol: 0.5, pitch: 1.5 }); trauma = Math.min(1, trauma + 0.15);
        ctx.emit('block', hero, dmg);
        if (hero.energy > 0) return 0;
        hero.energy = 0; hero.shieldBroken = true; hero.shieldOn = false; if (shieldFx) { if (shieldFx.burst) shieldFx.burst(); else shieldFx.set(false); }
        sfx('shieldBreak', 'crash', { vol: 0.8 }); ctx.emit('shieldBreak', hero); dmg *= 0.5;
      }
      if (hero.state === 'beam') dmg *= K.beamArmor;
      sinceHurt = 0; flinch = 1; trauma = Math.min(1, trauma + 0.25 + dmg * 0.02); hero.stats.taken += dmg;
      const sx = inf.src && inf.src.x !== undefined ? inf.src.x : ix, sz = inf.src && inf.src.z !== undefined ? inf.src.z : iz, kx = hero.x - sx, kz = hero.z - sz, kl = Math.hypot(kx, kz);
      if (kl > 0.01) { const kk = Math.min(9, dmg * K.knock) / kl; hero.vx += kx * kk; hero.vz += kz * kk; }
      if (dmg >= K.bigHit) iframes = Math.max(iframes, K.hitIframes);
      sfx('heroHurt', 'impact', { vol: 0.6, intensity: clamp(dmg / 30, 0.3, 1) });
      return dmg;
    }
    function endBeam(done) { if (beamH) { try { beamH.end(); } catch (e) { /* fx gone */ } beamH = null; } const cb = beamO && beamO.onDone; beamO = null; if (hero.state === 'beam') hero.state = 'play'; if (done && cb) cb(hero); }
    function goDown() {
      endBeam(false); dropShield(); hero.state = 'down'; hero.locks.length = 0; hero.painting = false; salvo.length = 0; hero.hovering = false; hero.dashing = false; dashT = 0; downT = 0; mb.fire = mb.shield = false;
      hero.stats.downs++; sfx('heroDown', 'wasted', { vol: 0.8 }); if (ctx.fx && ctx.fx.shake) ctx.fx.shake(0.5);
      ctx.emit('heroDown', hero);
    }
    const onKillEvt = ctx.on('kill', (e, inf) => {
      if (!e || e.team !== 'bad') return; const mine = inf && inf.src === hero; if (mine) hero.stats.kills++;
      if (hero.gadgets.has('beam') && hero.state !== 'beam') hero.ult = Math.min(1, hero.ult + (mine ? 1 : K.ultAlly) * clamp((e.maxHp || 30) / 30, 0.5, 5) * K.ultPerKill);
    });

    // ---------------- gadgets ----------------
    function firePulse() {
      const fx = ctx.fx, a = hero.aim; if (!fx || !fx.shoot) return;
      hero.muzzle(mz);
      let dx = a.x - mz.x, dy = a.y - mz.y, dz = a.z - mz.z; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      const v = hero.view; if (l < 1.5 || dx * v.fx + dy * v.fy + dz * v.fz < 0.5) { dx = v.fx; dy = v.fy; dz = v.fz; }
      const s = K.pulseSpread * (1 + hero.heat * 2); dx += (Math.random() - 0.5) * s; dy += (Math.random() - 0.5) * s; dz += (Math.random() - 0.5) * s;
      fx.shoot({ x: mz.x, y: mz.y, z: mz.z, dx, dy, dz, speed: K.pulseSpeed, team: 'good', dmg: K.pulseDmg, r: 0.42, life: 2.2, kind: 'bolt', color: COL.pulse, size: 0.2, owner: hero });
      sfx('pulse', 'pop', { vol: 0.5, pitch: 0.92 + hero.heat * 0.3 + Math.random() * 0.06 });
      hero.cd.pulse = K.pulseRate; hero.heat += K.pulseHeat; sinceFire = 0; recoil = 1; kick = Math.min(0.05, kick + 0.007); hero.stats.shots++;
      if (hero.heat >= 1) { hero.heat = 1; hero.overheated = true; sfx('overheat', 'scrape', { vol: 0.6 }); if (fx.spark) fx.spark(mz.x, mz.y, mz.z, 10, 0xffa040); ctx.emit('overheat', hero); }
    }
    function lockCount(e) { let n = 0; const L = hero.locks; for (let i = 0; i < L.length; i++) if (L[i] === e) n++; return n; }
    function pickLock() {
      const v = hero.view, ents = ctx.ents, w = ctx.world; let best = null, bs = 1e9;
      for (let i = 0; i < ents.length; i++) {
        const e = ents[i]; if (!e.alive || e.team !== 'bad' || e.noAim) continue;
        const dx = e.x - v.x, dy = e.y - v.y, dz = e.z - v.z, t = dx * v.fx + dy * v.fy + dz * v.fz; if (t < 2 || t > K.mslRange) continue;
        const ang = Math.atan2(Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - t * t)), t); if (ang > K.mslCone) continue;
        const n = lockCount(e); if (n >= clamp(Math.ceil(e.hp / K.mslDmg), 1, K.mslMax)) continue;
        const sc = n * 10 + ang + t * 0.0005; if (sc < bs) { bs = sc; best = e; }
      }
      if (best && w && w.rayBlock && w.rayBlock(hero.x, hero.feet + 1.6, hero.z, best.x, best.y, best.z)) return null;
      return best;
    }
    function launchOne(target) {
      const fx = ctx.fx; if (!fx || !fx.shoot) return;
      if (!target || !target.alive) target = ctx.nearest('bad', hero.aim.x, hero.aim.y, hero.aim.z, 80, (e) => !e.noAim);
      const fwx = Math.sin(hero.h), fwz = Math.cos(hero.h), rx = -Math.cos(hero.h), rz = Math.sin(hero.h); salvoSide = -salvoSide;
      const x = hero.x - fwx * 0.28 + rx * 0.2 * salvoSide, y = hero.feet + 1.5, z = hero.z - fwz * 0.28 + rz * 0.2 * salvoSide, sp = 0.35 + Math.random() * 0.3;
      fx.shoot({ x, y, z, dx: rx * salvoSide * sp + fwx * 0.25, dy: 1, dz: rz * salvoSide * sp + fwz * 0.25, speed: 15, accel: 70, maxSpeed: 64, kind: 'missile', homing: target || null, turn: 5.5, arm: 0.16,
        team: 'good', dmg: K.mslDmg, splash: K.mslSplash, life: 5, color: COL.missile, owner: hero });
      sfx('missileFire', 'whoosh', { vol: 0.6, pitch: 0.9 + Math.random() * 0.3 }); hero.stats.missiles++; trauma = Math.min(1, trauma + 0.08);
    }
    function beamStep(dt) {
      const fx = ctx.fx, w = ctx.world, a = hero.aim, pw = (beamO && beamO.power) || 1, dur = (beamO && beamO.dur) || K.beamDur, col = (beamO && beamO.color) || COL.beam;
      beamT += dt;
      const ox = hero.x + a.dx * 0.85, oy = hero.feet + 1.36 + a.dy * 0.85, oz = hero.z + a.dz * 0.85;
      if (beamT < K.beamWind) { if (fx && fx.spark && Math.random() < dt * 40) fx.spark(ox, oy, oz, 2, col); return; }
      if (!beamFired) {
        beamFired = true; hero.ult = 0; hero.stats.beams++;
        if (fx && fx.beam) beamH = fx.beam({ color: col, width: 1.3 * Math.min(2, 0.6 + 0.4 * pw) });
        if (fx && fx.flash) fx.flash(0xcfd8ff, 0.3); sfx('megaBeam', 'vaultOpen', { vol: 1 }); kick = 0.06; ctx.emit('ult', hero);
      }
      let L = K.beamRange; const tg = w && w.rayGround ? w.rayGround(ox, oy, oz, a.dx, a.dy, a.dz, L) : -1, hitG = tg >= 0; if (hitG) L = tg;
      const ents = ctx.ents, rad = K.beamRadius * (0.8 + 0.2 * pw), dmg = K.beamDps * pw * dt;
      for (let i = ents.length - 1; i >= 0; i--) {
        const e = ents[i]; if (!e || !e.alive || e.team !== 'bad') continue;
        const ex = e.x - ox, ey = e.y - oy, ez = e.z - oz, s = clamp(ex * a.dx + ey * a.dy + ez * a.dz, 0, L), qx = ex - a.dx * s, qy = ey - a.dy * s, qz = ez - a.dz * s, rr = rad + e.r;
        if (qx * qx + qy * qy + qz * qz > rr * rr) continue;
        info.kind = 'beam'; info.x = ox + a.dx * s; info.y = oy + a.dy * s; info.z = oz + a.dz * s; ctx.hurt(e, dmg, info);
        if (fx && fx.spark && Math.random() < dt * 18) fx.spark(info.x, info.y, info.z, 3, 0xdfe6ff);
      }
      if (beamH) beamH.set(ox, oy, oz, ox + a.dx * L, oy + a.dy * L, oz + a.dz * L, hitG);
      if (fx && fx.shake) fx.shake(0.3); trauma = Math.max(trauma, 0.25); recoil = 0.6;
      if (beamT >= K.beamWind + dur) endBeam(true);
    }

    // ---------------- the frame ----------------
    function step(dt) {
      const me = hero, w = ctx.world, fx = ctx.fx, live = me.alive && me.state !== 'down', en = me.enabled && live;
      if (viewStale) solveView(dt, null); viewStale = true;
      if (slowT > 0) { slowT -= H.realDt || dt; if (slowT <= 0 && H.timeScale === 0.3) H.timeScale = 1; }
      ensureFx();
      // ---- input (edges are derived from held states so a stepped simulation behaves like real frames)
      const kJump = H.key('Space'), kDash = H.key('ShiftLeft', 'ShiftRight'), kMsl = H.key('KeyE'), kBeam = H.key('KeyR');
      const eJump = tap('j', kJump, H.pressed('Space')), eDash = tap('d', kDash, H.pressed('ShiftLeft', 'ShiftRight')), eBeam = tap('b', kBeam, H.pressed('KeyR'));
      const mv = en ? H.moveInput() : ZERO, isTouch = touch(), beam = me.state === 'beam';
      const wantShield = en && !beam && (mb.shield || H.key('KeyQ')) && me.gadgets.has('shield');
      const a = me.aim, autoFire = isTouch && !!a.target && a.ang <= K.assistTouch;
      const wantFire = en && !beam && (mb.fire || H.key('KeyF') || autoFire) && me.gadgets.has('pulse');

      // ---- timers
      me.cd.pulse = Math.max(0, me.cd.pulse - dt); me.cd.dash = Math.max(0, me.cd.dash - dt); me.cd.missiles = Math.max(0, me.cd.missiles - dt);
      iframes -= dt; dodgeT -= dt; invulnT -= dt; sinceFire += dt; sinceHurt += dt; sinceShield += dt; sinceHover += dt; animT += dt;
      recoil = Math.max(0, recoil - dt * 9); flinch = Math.max(0, flinch - dt * 4.5); kick *= Math.exp(-11 * dt); dip *= Math.exp(-9 * dt); trauma = Math.max(0, trauma - dt * 1.9); jetBurst = Math.max(0, jetBurst - dt * 3.2);

      // ---- shield
      if (wantShield && !me.shieldBroken && me.energy > 0.02) {
        if (!me.shieldOn) { me.shieldOn = true; shieldT = 0; parryOk = sinceShield >= K.parryGap; if (shieldFx) shieldFx.set(true); sfx('shieldOn', 'shift', { vol: 0.6 }); }
        shieldT += dt; sinceShield = 0; me.energy -= K.shieldDrain * dt;
        if (me.energy <= 0) { me.energy = 0; me.shieldBroken = true; dropShield(); sfx('shieldBreak', 'crash', { vol: 0.6 }); }
      } else if (me.shieldOn) dropShield();
      if (!me.shieldOn && sinceShield > K.energyDelay) me.energy = Math.min(1, me.energy + K.energyRegen * dt);
      if (me.shieldBroken && me.energy >= K.shieldBreakAt) me.shieldBroken = false;

      // ---- dash
      const fwx = Math.sin(me.yaw), fwz = Math.cos(me.yaw), rtx = -fwz, rtz = fwx;
      let wx = fwx * -mv.y + rtx * mv.x, wz = fwz * -mv.y + rtz * mv.x; const wm = Math.min(1, mv.mag * 1.12);
      if (mv.mag > 0) { const l = Math.hypot(wx, wz) || 1; wx = wx / l * wm; wz = wz / l * wm; }
      if (en && eDash && me.cd.dash <= 0 && !beam && dashT <= 0) {
        if (wm > 0.2) { const l = Math.hypot(wx, wz); dashX = wx / l; dashZ = wz / l; } else { dashX = Math.sin(me.h); dashZ = Math.cos(me.h); }
        dashT = K.dashTime; me.cd.dash = K.dashCd; iframes = Math.max(iframes, K.dashIframes); me.vy = Math.max(me.vy, 0);
        sfx('dashM', 'whoosh', { vol: 0.7 }); trauma = Math.min(1, trauma + 0.12);
        if (fx && fx.dust && me.onGround) fx.dust(me.x, me.feet + 0.1, me.z, { size: 1.1, n: 7 });
        ctx.emit('dash', me);
      }
      me.dashing = dashT > 0; sprinting = en && kDash && !me.dashing && wm > 0.5 && !me.shieldOn && !beam;
      if (isTouch && K.touchSprint && en && wm > 0.97 && !me.shieldOn && !beam && !me.dashing) sprinting = true;
      me.sprinting = sprinting;

      // ---- horizontal velocity
      if (me.dashing) { dashT -= dt; me.vx = dashX * K.dashSpeed; me.vz = dashZ * K.dashSpeed; if (!me.onGround) me.vy = Math.max(me.vy, -1); if (dashT <= 0) { me.vx = dashX * K.sprint; me.vz = dashZ * K.sprint; } }
      else {
        const top = (sprinting ? K.sprint : K.run) * (me.shieldOn ? K.shieldMove : 1) * (beam ? K.beamMove : 1);
        const k = me.onGround ? (wm > 0.05 ? K.accel : K.decel) : (wm > 0.05 ? K.airCtl : K.airDrag), q = damp(k, dt);
        me.vx += (wx * top - me.vx) * q; me.vz += (wz * top - me.vz) * q;
      }

      // ---- jump / jet boots
      if (en && eJump) bufferT = K.buffer; else bufferT -= dt;
      if (me.onGround) { coyoteT = K.coyote; airT = 0; } else { coyoteT -= dt; airT += dt; }
      const boots = me.gadgets.has('boots');
      if (bufferT > 0 && en) {
        if (coyoteT > 0) {
          me.vy = K.jump; me.onGround = false; coyoteT = 0; bufferT = 0; usedAirJump = false; airT = 0.01;
          sfx('jumpM', 'whoosh', { vol: 0.35, pitch: 1.3 }); if (fx && fx.dust) fx.dust(me.x, me.feet + 0.05, me.z, { size: 0.7, n: 5 });
        } else if (boots && !usedAirJump && me.fuel >= K.jetJumpFuel * 0.6) {
          me.vy = Math.max(me.vy * 0.3, 0) + K.jetJump; me.fuel = Math.max(0, me.fuel - K.jetJumpFuel); usedAirJump = true; bufferT = 0; jetBurst = 1; sinceHover = 0;
          sfx('jet', 'whoosh', { vol: 0.7, pitch: 0.8 }); if (fx && fx.ring) fx.ring(me.x, me.feet, me.z, { radius: 2.2, color: COL.jet, dur: 0.35 }); trauma = Math.min(1, trauma + 0.1);
          ctx.emit('jet', me);
        } else if (boots && usedAirJump) bufferT = 0;
      }
      const terr = groundAt(me.x, me.z);
      me.hovering = en && boots && !me.onGround && kJump && usedAirJump && me.fuel > 0 && !fuelOut && !me.dashing;
      if (me.hovering) {
        const up = me.feet > terr + K.hoverCeil ? 0 : K.hoverUp; me.vy += clamp(up - me.vy, -K.hoverAcc * 0.6 * dt, K.hoverAcc * dt);
        me.fuel -= K.hoverFuel * dt; sinceHover = 0; if (me.fuel <= 0) { me.fuel = 0; fuelOut = true; sfx('jetOut', 'scrape', { vol: 0.4 }); }
        jetSndT -= dt; if (jetSndT <= 0) { jetSndT = 0.22; sfx('jet', null, { vol: 0.35, pitch: 1.1 }); }
      } else if (!me.onGround) {
        me.vy -= K.gravity * dt; if (!kJump && me.vy > 2.5 && jetBurst <= 0) me.vy -= K.jumpCut * dt;   // short hop when released early
        if (me.vy < -K.fallMax) me.vy = -K.fallMax;
      }
      if (me.onGround && sinceHover > K.fuelDelay) me.fuel = Math.min(1, me.fuel + K.fuelRegen * dt);

      // ---- move + collide (over / on a roof or a boulder the collider under the feet must not push sideways)
      let nx = me.x + me.vx * dt, nz = me.z + me.vz * dt, fy = me.feet + K.step;
      if (me.feet > terr + 0.3 && floorAt(me.x, me.z, me.feet, me.feet + 0.02) > terr + 0.3) fy = me.feet + 3;
      if (w && w.solid) { const s = w.solid(nx, nz, 0.42, fy); if (s.hit) { const ox = s.x, oz = s.z; me.vx = (ox - me.x) / dt; me.vz = (oz - me.z) / dt; nx = ox; nz = oz; } else { nx = s.x; nz = s.z; } }
      const before = me.feet; let nf = me.feet + me.vy * dt;
      const floor = floorAt(nx, nz, Math.max(before, nf), before + K.step);
      if (me.onGround) {
        if (me.vy <= 0 && floor >= before - Math.max(K.snap, Math.hypot(me.vx, me.vz) * dt * 1.8)) { nf = floor; me.vy = 0; }   // stick to slopes, also on slow frames
        else me.onGround = false;
      } else if (nf <= floor && me.vy <= 0) {
        const imp = -me.vy; nf = floor; me.vy = 0; me.onGround = true; usedAirJump = false; fuelOut = false;
        if (imp > 6) { dip = Math.min(0.5, imp * 0.022); sfx('land', 'land', { vol: clamp(imp / 26, 0.25, 0.9) }); if (fx && fx.dust) fx.dust(nx, floor + 0.05, nz, { size: clamp(imp / 12, 0.7, 2.2), n: imp > 16 ? 12 : 6 }); }
        if (imp > 17) { trauma = Math.min(1, trauma + 0.3); if (fx && fx.ring) fx.ring(nx, floor + 0.1, nz, { radius: 3, color: 0xe8d8b0, dur: 0.4, ground: true }); }
        ctx.emit('land', me, imp);
      }
      if (nf < floor) { nf = floor; if (me.vy < 0) me.vy = 0; me.onGround = true; }
      me.x = nx; me.z = nz; me.feet = nf; me.y = nf + 1;

      // ---- facing
      const sp = Math.hypot(me.vx, me.vz), combat = live && (beam || me.shieldOn || me.painting || sinceFire < 0.7 || wantFire);
      if (live) { const want = combat ? Math.atan2(a.dx, a.dz) : sp > 0.6 ? Math.atan2(me.vx, me.vz) : me.h; me.h = wrap(me.h + wrap(want - me.h) * damp(combat ? 22 : K.turn, dt)); }

      // ---- pulse glove
      if (me.overheated && me.heat <= K.pulseUnlock) me.overheated = false;
      if (wantFire && !me.shieldOn && !me.overheated && me.cd.pulse <= 0 && !me.dashing) firePulse();
      if (sinceFire > K.pulseCoolDelay) me.heat = Math.max(0, me.heat - K.pulseCool * (me.overheated ? 1.25 : 1) * dt);

      // ---- missiles: hold to paint, release to launch
      const L = me.locks;
      for (let i = L.length - 1; i >= 0; i--) if (!L[i].alive) L.splice(i, 1);
      if (en && !beam && kMsl && me.gadgets.has('missiles') && me.cd.missiles <= 0 && !salvo.length) {
        if (!me.painting) { me.painting = true; lockT = 0.06; }
        lockT -= dt;
        if (lockT <= 0 && L.length < K.mslMax) { const e = pickLock(); if (e) { L.push(e); lockT = K.mslLockT; sfx('missileLock', 'beep', { vol: 0.5, pitch: 1 + L.length * 0.09 }); ctx.emit('lock', e, L.length); } else lockT = 0.05; }
      } else if (me.painting) {
        me.painting = false;
        if (L.length && live) { for (let i = 0; i < L.length; i++) salvo.push(L[i]); me.cdMax.missiles = K.mslCd + K.mslCdPer * L.length; me.cd.missiles = me.cdMax.missiles; salvoT = 0; ctx.emit('missiles', L.length); }
        L.length = 0;
      }
      if (salvo.length) { salvoT -= dt; while (salvoT <= 0 && salvo.length) { launchOne(salvo.shift()); salvoT += K.mslGap; } }

      // ---- mega beam
      if (en && eBeam && !beam && me.gadgets.has('beam')) { if (me.ult >= 1) me.megaBeam({}); else { sfx('deny', 'hackFail', { vol: 0.3 }); ctx.emit('ultNotReady', me); } }
      if (me.state === 'beam') beamStep(dt);

      // ---- regen, down
      if (live && sinceHurt > K.regenDelay && me.hp < me.maxHp * K.regenCap) me.hp = Math.min(me.maxHp * K.regenCap, me.hp + K.regenRate * dt);
      if (me.state === 'down') downT += dt;
      if (reviveT > 0) reviveT -= dt;

      // ---- target velocity (lead) and fx handles
      const tg = a.target;
      if (tg && tg === trk.e) { const q = 0.35; trk.vx += ((tg.x - trk.x) / dt - trk.vx) * q; trk.vy += ((tg.y - trk.y) / dt - trk.vy) * q; trk.vz += ((tg.z - trk.z) / dt - trk.vz) * q; } else { trk.e = tg; trk.vx = trk.vy = trk.vz = 0; }
      if (tg) { trk.x = tg.x; trk.y = tg.y; trk.z = tg.z; }
      const jp = me.hovering ? 0.95 + Math.random() * 0.25 : jetBurst * 1.8;
      if (jetL) { jetL.set(jp); jetR.set(jp); }
      trailPos.x = me.x; trailPos.y = me.y; trailPos.z = me.z; if (trailFx && trailFx.set) trailFx.set(me.dashing);
      animate(dt, sp);
    }

    // ---------------- pose + rig ----------------
    function pointArm(U, F, lx, ly, lz, k, bend) {
      vA.set(lx, ly, lz).normalize(); qA.setFromUnitVectors(DOWN, vA); B[U].quaternion.slerp(qA, k);
      const r = B[F].rotation; r.x = lerp(r.x, bend, k); r.y = lerp(r.y, 0, k); r.z = lerp(r.z, 0, k);
    }
    function place() {
      const g = rig.group; if (rigY === null) rigY = hero.feet;
      g.position.set(hero.x, rigY, hero.z); g.rotation.y = hero.h; g.rotation.x = leanX; g.rotation.z = leanZ;
    }
    function animate(dt, sp) {
      const me = hero, a = me.aim, beam = me.state === 'beam', down = me.state === 'down';
      let name = 'idle', k = 1, t = animT, air = false;
      const sh = Math.sin(me.h), ch = Math.cos(me.h), fd = me.vx * sh + me.vz * ch, sd = me.vx * -ch + me.vz * sh;   // velocity in the body frame
      if (poseName) { name = poseName; poseT += dt; t = poseT; k = poseK; }
      else if (down) { if (sup.down) { name = 'down'; k = 0; t = downT; } else { name = 'fall'; k = clamp(downT / 0.55, 0, 1); } }
      else if (reviveT > 0) { const e = clamp(reviveT / 0.7, 0, 1); if (sup.down) { name = 'down'; k = 1 - e; } else { name = 'fall'; k = e; } }
      else if (beam) { name = sup.aim2 ? 'aim2' : 'idle'; if (rig.aimPitch !== undefined) rig.aimPitch = Math.asin(clamp(a.dy, -1, 1)); }
      else if (me.dashing) { runPh += dt * 2.4; if (sup.dash) { name = 'dash'; t = K.dashTime - dashT; } else { name = 'run'; t = runPh; k = 1.35; } }
      else if (!me.onGround && airT > 0.07) { air = true; name = me.hovering || jetBurst > 0.2 ? (sup.hover ? 'hover' : 'idle') : (sup.jump ? 'jump' : 'idle'); t = airT; }
      else if (sp > 0.35) {
        const run = sp > 3.2, dir = fd < -0.35 * sp ? -1 : 1;
        runPh += dt * dir * Math.min(1.9, sp / (run ? 6.4 : 3.2) * 1.5); name = run ? 'run' : 'walk'; t = runPh; k = run ? clamp(0.7 + (sp - 3.2) * 0.07, 0.7, 1.15) : clamp(sp / 3.2, 0.4, 1);
      }
      if (rig.setPose) rig.setPose(name, t, k);
      if (rig.update) rig.update(animT);
      // overlays on top of the full-body pose: the legs keep running while the arms aim / block
      const aimWant = !down && !poseName && reviveT <= 0 && (beam || me.painting || sinceFire < 0.55) ? 1 : 0;
      aimK += (aimWant - aimK) * damp(aimWant ? 26 : 9, dt); blockK += ((me.shieldOn && !poseName ? 1 : 0) - blockK) * damp(18, dt);
      if (B && BN) {
        const yr = clamp(wrap(Math.atan2(a.dx, a.dz) - me.h), -1.3, 1.3), se = clamp(a.dy, -0.95, 0.95), ce = Math.sqrt(1 - se * se), lx = Math.sin(yr) * ce, lz = Math.cos(yr) * ce;
        if (air && name === 'idle') {   // fallback air poses for a rig without 'jump' / 'hover'
          const R = (i) => B[i].rotation, rise = clamp(me.vy / 8, -1, 1);
          if (me.hovering || jetBurst > 0.2) { R(BN.thighL).x = 0.22; R(BN.thighR).x = 0.08; R(BN.shinL).x = 0.5; R(BN.shinR).x = 0.3; R(BN.uArmL).z = 0.5; R(BN.uArmR).z = -0.5; R(BN.fArmL).x = -0.25; R(BN.fArmR).x = -0.25; R(BN.spine).x = 0.06; }
          else { R(BN.thighL).x = -0.75 * Math.max(0.25, rise); R(BN.shinL).x = 1.1 * Math.max(0.3, rise); R(BN.thighR).x = 0.3; R(BN.shinR).x = 0.55; R(BN.uArmL).z = 0.55 - rise * 0.25; R(BN.uArmR).z = -0.55 + rise * 0.25; R(BN.uArmL).x = -0.3; R(BN.uArmR).x = 0.2; R(BN.fArmL).x = -0.5; R(BN.fArmR).x = -0.4; R(BN.spine).x = 0.1; }
        }
        if (aimK > 0.01 && !(beam && sup.aim2)) {
          pointArm(BN.uArmR, BN.fArmR, lx - (beam ? 0.16 : 0), se + recoil * 0.07, lz, aimK, -0.05 - recoil * 0.45);
          if (beam) pointArm(BN.uArmL, BN.fArmL, lx + 0.16, se, lz, aimK, -0.05);
          else B[BN.spine].rotation.y -= 0.12 * aimK;
          B[BN.head].rotation.x -= se * 0.4 * aimK;
        }
        if (blockK > 0.01) { pointArm(BN.uArmL, BN.fArmL, -0.28, 0.12, 0.95, blockK, -1.35); B[BN.spine].rotation.x += 0.1 * blockK; if (aimK < 0.5) B[BN.spine].rotation.y += 0.25 * blockK; }
        if (flinch > 0.01) { B[BN.spine].rotation.x -= 0.22 * flinch; B[BN.head].rotation.x += 0.25 * flinch; }
      }
      // lean into the motion (jet flight leans a lot), settle the feet on steps
      const still = down || poseName || reviveT > 0, lk = me.hovering ? 0.03 : me.dashing ? 0.012 : me.onGround ? 0.008 : 0.014;
      const tX = still ? 0 : clamp(fd * lk, -0.3, 0.34), tZ = still ? 0 : clamp(-sd * lk, -0.26, 0.26);
      leanX += (tX - leanX) * damp(9, dt); leanZ += (tZ - leanZ) * damp(9, dt);
      rigY = me.onGround && rigY !== null && Math.abs(rigY - me.feet) < 0.7 ? rigY + (me.feet - rigY) * damp(26, dt) : me.feet;
      const shd = rig.shadow;
      if (shd && shd.position) { const d = me.onGround ? 0 : Math.max(0, me.feet - floorAt(me.x, me.z, me.feet, me.feet + 0.02)), s = clamp(1 - d * 0.05, 0.35, 1); shd.position.y = 0.02 - d; shd.scale.x = s; if (shd.scale.y !== undefined) shd.scale.y = s; }
      rig.group.visible = camDist > 0.75 || !viewInit;
      place();
    }

    // ---------------- camera + aim ----------------
    function solveView(dt, mouse) {
      const me = hero, w = ctx.world, v = me.view, a = me.aim, live = me.alive && me.state !== 'down', beam = me.state === 'beam', isTouch = touch();
      // look input
      if (me.enabled && live && !H.paused) {
        const sk = beam ? 0.45 : 1;
        if (mouse && (mouse.dx || mouse.dy)) { me.yaw -= mouse.dx * K.sens * sk; me.pitch += mouse.dy * K.sensY * sk; }
        const look = INP && INP.stickVec ? INP.stickVec('aim', 10) : null;
        if (look && look.mag > 0 && dt > 0) { const c = (0.35 + 0.65 * look.mag) * sk; me.yaw -= look.x * c * K.stickYaw * dt; me.pitch += look.y * c * K.stickPitch * dt; }
      }
      if (beam && beamO && beamO.target && dt > 0) {   // a directed beam turns to its target by itself
        const tg = beamO.target, dx = tg.x - v.x, dy = (tg.y || 0) - v.y, dz = tg.z - v.z, q = damp(5, dt);
        me.yaw += wrap(Math.atan2(dx, dz) - me.yaw) * q; me.pitch += (-Math.atan2(dy, Math.hypot(dx, dz)) - me.pitch) * q;
      }
      if (!live && dt > 0) { me.yaw += dt * 0.22; me.pitch += (0.5 - me.pitch) * damp(2, dt); }
      me.yaw = wrap(me.yaw); me.pitch = clamp(me.pitch, K.pitchMin, K.pitchMax);

      // pivot (smoothed head) and boom
      const tx = me.x, ty = me.feet + K.headY - dip, tz = me.z;
      if (!viewInit) { px = tx; py = ty; pz = tz; camDist = K.dist; camFov = K.fov; shoulderK = K.shoulder; viewInit = true; }
      else {
        const q = damp(24, dt), qy = damp(me.onGround ? 13 : 10, dt); px += (tx - px) * q; pz += (tz - pz) * q; py += (ty - py) * qy;
        const lx = tx - px, lz = tz - pz, ll = Math.hypot(lx, lz); if (ll > 2.2) { px = tx - lx / ll * 2.2; pz = tz - lz / ll * 2.2; }
        if (Math.abs(ty - py) > 3) py = ty - Math.sign(ty - py) * 3;
      }
      const sp = Math.hypot(me.vx, me.vz), aiming = sinceFire < 0.7 || me.painting || me.shieldOn;
      const wantD = !live ? 6.6 : beam ? K.distBeam : aiming ? K.distAim : K.dist + (sprinting ? 0.5 : 0);
      const wantF = !live ? 58 : beam ? K.fovBeam : me.dashing ? K.fovDash : sprinting && sp > K.run ? K.fovSprint : K.fov;
      camFov += (wantF - camFov) * damp(me.dashing ? 14 : 5, dt);
      const pit = me.pitch - kick, cp = Math.cos(pit), spt = Math.sin(pit), sy = Math.sin(me.yaw), cy = Math.cos(me.yaw);
      const Fx = sy * cp, Fy = -spt, Fz = cy * cp, rx = -cy, rz = sy;
      // the boom does not follow the view below the horizon: looking up at the saucers keeps the camera off the ground
      const pb = pit >= 0 ? pit : pit * K.boomUp, cb = Math.cos(pb), Bx = sy * cb, By = -Math.sin(pb), Bz = cy * cb;
      let sh = live ? K.shoulder : 0;
      if (w && w.rayGround && sh > 0) { const t = w.rayGround(px, py, pz, rx, 0, rz, sh + 0.3); if (t >= 0) sh = Math.max(0, t - 0.3); }
      shoulderK = sh < shoulderK ? sh : shoulderK + (sh - shoulderK) * damp(6, dt); sh = shoulderK;
      const ox = px + rx * sh, oy = py, oz = pz + rz * sh;
      let d = wantD;
      if (w && w.rayGround) { const t = w.rayGround(ox, oy, oz, -Bx, -By, -Bz, wantD + K.camPad); if (t >= 0) d = Math.max(0.35, t - K.camPad); }
      if (w && w.rayCanopy) { const t = w.rayCanopy(ox, oy, oz, -Bx, -By, -Bz, d + K.camPad); if (t >= 0) d = Math.max(0.9, t - K.camPad); }   // never film through an olive's canopy
      camDist = d < camDist ? d : camDist + (d - camDist) * damp(4.5, dt);
      const cx = ox - Bx * camDist, cz = oz - Bz * camDist; let cyy = oy - By * camDist;
      const gy = groundAt(cx, cz) + 0.28; if (cyy < gy) cyy = gy;
      v.x = cx; v.y = cyy; v.z = cz; v.fx = Fx; v.fy = Fy; v.fz = Fz; v.fov = camFov; v.dist = camDist;

      // aim: the nearest enemy to the reticle inside the assist cone (sticky), else whatever the reticle ray meets
      const s0 = Math.max(0.6, (me.x - cx) * Fx + (me.y + 0.4 - cyy) * Fy + (me.z - cz) * Fz + 0.7), cone = isTouch ? K.assistTouch : K.assistMouse, ents = ctx.ents;
      let best = null, bs = 1e9, bang = 0;
      if (live) for (let i = 0; i < ents.length; i++) {
        const e = ents[i]; if (!e.alive || e.team !== 'bad' || e.noAim) continue;
        const dx = e.x - cx, dy = e.y - cyy, dz = e.z - cz, t = dx * Fx + dy * Fy + dz * Fz; if (t < s0 || t > K.assistRange) continue;
        const ang = Math.atan2(Math.max(0, Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - t * t)) - e.r * 0.85), t), keep = e === a.target;
        if (ang > (keep ? cone * 1.5 : cone)) continue;
        const sc = ang + t * 0.00012 - (keep ? cone * 0.3 : 0); if (sc < bs) { bs = sc; best = e; bang = ang; }
      }
      if (best && w && w.rayBlock && w.rayBlock(me.x, me.feet + 1.5, me.z, best.x, best.y, best.z)) best = null;
      let ax, ay, az;
      if (best) {
        const lead = trk.e === best ? Math.min(1.2, Math.hypot(best.x - me.x, best.y - me.y, best.z - me.z) / K.pulseSpeed) : 0;
        let lvx = trk.vx, lvy = trk.vy, lvz = trk.vz; const lv = Math.hypot(lvx, lvy, lvz); if (lv > K.leadMax) { const q = K.leadMax / lv; lvx *= q; lvy *= q; lvz *= q; }
        ax = best.x + lvx * lead; ay = best.y + lvy * lead; az = best.z + lvz * lead;
        if (isTouch && dt > 0 && !beam) {   // touch: the view is pulled gently onto the target
          const dx = best.x - cx, dy = best.y - cyy, dz = best.z - cz, q = damp(K.touchPull, dt);
          me.yaw += wrap(Math.atan2(dx, dz) - me.yaw) * q; me.pitch += (-Math.atan2(dy, Math.hypot(dx, dz)) - me.pitch) * q;
        }
      } else {
        const hit = live ? ctx.ray(cx + Fx * s0, cyy + Fy * s0, cz + Fz * s0, Fx, Fy, Fz, 420, 'bad', me) : null;
        if (hit) { ax = hit.x; ay = hit.y; az = hit.z; } else { ax = cx + Fx * (s0 + 300); ay = cyy + Fy * (s0 + 300); az = cz + Fz * (s0 + 300); }
      }
      if (beam && beamO && beamO.target && Number.isFinite(beamO.target.x + beamO.target.z)) { const tg = beamO.target; ax = tg.x; ay = tg.y || 0; az = tg.z; if (tg.team) best = tg; }   // a directed beam stays on its target (an escort near the reticle never steals it)
      a.x = ax; a.y = ay; a.z = az; a.target = best; a.ang = bang;
      const dx = ax - me.x, dy = ay - (me.feet + 1.4), dz = az - me.z, l = Math.hypot(dx, dy, dz);
      if (l > 1.2) { a.dx = dx / l; a.dy = dy / l; a.dz = dz / l; } else { a.dx = Fx; a.dy = Fy; a.dz = Fz; }
    }
    function frameCamera(dt, cam, mouse) {
      solveView(dt, mouse); viewStale = false;
      const v = hero.view, fx = ctx.fx, sh = H.paused ? 0 : (fx ? fx.shakeAmt * 0.22 : 0) + trauma * trauma * 0.16;
      cam.position.set(v.x + (Math.random() - 0.5) * sh, v.y + (Math.random() - 0.5) * sh, v.z + (Math.random() - 0.5) * sh);
      if (Math.abs(cam.fov - v.fov) > 0.02) { cam.fov = v.fov; cam.updateProjectionMatrix(); }
      cam.up.set(0, 1, 0); cam.lookAt(v.x + v.fx * 20, v.y + v.fy * 20, v.z + v.fz * 20);
      if (ctx.hud && ctx.hud.draw) { cam.updateMatrixWorld(true); ctx.hud.draw(cam); }
    }

    // ---------------- listeners + teardown ----------------
    const onDown = (e) => { if (e.button === 0) mb.fire = true; else if (e.button === 2) mb.shield = true; };
    const onUp = (e) => { if (e.button === 0) mb.fire = false; else if (e.button === 2) mb.shield = false; };
    const onBlur = () => { mb.fire = mb.shield = false; };
    cv.addEventListener('mousedown', onDown); window.addEventListener('mouseup', onUp); window.addEventListener('blur', onBlur);
    function teardown() {
      if (disposed) return; disposed = true;
      cv.removeEventListener('mousedown', onDown); window.removeEventListener('mouseup', onUp); window.removeEventListener('blur', onBlur);
      ctx.off('kill', onKillEvt);
      for (const h of [beamH, shieldFx, jetL, jetR, trailFx]) { try { if (h && h.end) h.end(); } catch (e) { /* fx already gone */ } }
      beamH = shieldFx = jetL = jetR = trailFx = null;
      if (slowT > 0 && H.timeScale === 0.3) H.timeScale = 1;
      rig.group.rotation.order = prevOrder || 'XYZ'; rig.group.rotation.x = rig.group.rotation.z = 0; rig.group.visible = true;
      if (rig.group.parent) rig.group.parent.remove(rig.group);
      if (ownRig && rig.dispose) { try { rig.dispose(); } catch (e) { /* shared */ } }
      if (H.camera && Math.abs(H.camera.fov - fov0) > 0.01) { H.camera.fov = fov0; H.camera.updateProjectionMatrix(); }
      ctx.remove(hero); if (MHero.hero === hero) MHero.hero = null;   // ctx.hero keeps pointing at the disposed hero (alive false) so late readers do not crash
    }

    MHero.hero = hero; accessories(); ensureFx(); solveView(0, null);
    if (rig.setPose) rig.setPose('idle', 0, 1);
    place();
    return hero;
  }

  return { hero: null, TUNE, GADGETS, COLORS: COL, spawn, stop() { if (this.hero) this.hero.dispose(); this.hero = null; } };
})();
window.MHero = MHero;
