/* Stage 7 "STREET RULES": the chapter's kit (src/heist/crewstory7k.js), mixed into HCrewStory7.
   1. pieces chapter 6 already has (its arenas, titles, phone threads, page drawing, portraits, the base's save): taken from HCrewStory6 as they are
   2. foes: LOS DIABLOS for the shooting (HGun)            3. the fist fights: S7.brawl(o)
   4. rain: S7.rain(level)                                 5. roads of our own: S7.path / S7.ribbon / S7.deckWorld (the freeway's deck, a ramp, the climb)
   6. cars that race and ram: S7.racer / racerTick / bump  7. the tuned car: S7.tune / tuneSpec / carRig
   8. the crew's looks (S7.outfit) */
(function () {
  'use strict';
  const S7 = window.HCrewStory7, S6 = window.HCrewStory6; if (!S7 || !S6) return;
  const { clamp, lerp, ease } = S7, PI = Math.PI, hyp = Math.hypot;
  const wrap = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
  const ang = (dx, dz) => Math.atan2(dx, dz);
  Object.assign(S7, { wrap, ang });

  /* ============================================================================================ 1. from chapter 6 */
  for (const k of ['title', 'thread', 'routeTo', 'spin', 'nameOf', 'arenaOff', 'arenaCine', 'guard', 'guardTick', 'poly', 'carProp', 'portrait', 'base', 'baseSet', 'carArmor', 'armUp', 'toast2', 'folderUI', 'garageSet']) S7[k] = S6[k];
  S7.page = S6.page;
  const arena6 = S6.arena;
  Object.assign(S7, {
    arena(def) { const A = arena6.call(this, def); if (A) A.scene.traverse(o => { if (o.userData && o.userData.c6) o.userData.c7 = true; }); return A; },
    arenaEvent(ev, A) {
      if (ev.type === 'break' && ev.tag) A.hide(ev.tag, true);
      else if (ev.type === 'restore' && this.failing) { try { HGun.freeze(true); } catch (e) {} }
      else if (ev.type === 'wipe') { if (this.failing) return; const st = this.step; this.stepWipes = { step: st, n: (this.stepWipes && this.stepWipes.step === st ? this.stepWipes.n : 0) + 1 }; try { HGun.freeze(true); } catch (e) {} this.failCard('c7_f_wipe', 'c7_f_wipeS'); }
    },
    fightHelp() { this.tipLine(t(Input.touchMode ? 'c6_h_fightT' : 'c6_h_fight')); const run = this.run; this.at(this.k(9), () => { if (run === this.run) this.tipLine(''); }); },
    tip7(key, sec) { this.tipLine(t(Input.touchMode && I18N.he[key + 'T'] ? key + 'T' : key)); const run = this.run; this.at(this.k(sec || 8), () => { if (run === this.run) this.tipLine(''); }); }
  });

  /* ============================================================================================ 2. foes */
  let fn = 0;
  S7.foe = (ai, o) => Object.assign({ kind: ai === 'heavy' ? 'diabloHeavy' : ai === 'shield' ? 'diabloShield' : 'diablo', ai, faction: 'diablo', seed: fn++ }, o || {});
  S7.crown = S6.foe;   // THE BLACK CROWN's soldiers (chapter 6's)

  /* ============================================================================================ 3. the fist fights
     S7.brawl({ hero, x, z, h, hp, y | ground(x, z), foes: [{ id (a rig id), kind 'thug' | 'quick' | 'big' | 'boss', x, z, hp, delay, label }], bounds { x0, x1, z0, z1 }, inside(x, z) (a place that is not square to the map),
                blocks [{ x0, x1, z0, z1 }], dist, onWin, onLose, onHit(ev), help }) -> B. Runs until everyone is down.
     A blow is announced by a ! over the head; a dodge or a block at the last moment opens a counter (double damage). Kicks break a guard. */
  const MV = { jab: { pose: 'jab', d: 0.36, hit: 0.15, r: 1.62, dmg: 7, st: 5 }, cross: { pose: 'cross', d: 0.42, hit: 0.18, r: 1.68, dmg: 9, st: 7 }, hook: { pose: 'hook', d: 0.5, hit: 0.27, r: 1.55, dmg: 13, st: 9 }, upper: { pose: 'upper', d: 0.62, hit: 0.34, r: 1.5, dmg: 21, st: 14, big: true }, kick: { pose: 'kick', d: 0.66, hit: 0.3, r: 1.95, dmg: 14, st: 16, brk: true } };
  const CHAIN = ['jab', 'cross', 'hook', 'upper'];
  const FK = { thug: { hp: 58, dmg: 9, wind: 0.66, gap: 1.35, guard: 0.22, v: 2.5, n: 1 }, quick: { hp: 44, dmg: 7, wind: 0.5, gap: 1.0, guard: 0.34, v: 3.2, n: 2 }, big: { hp: 112, dmg: 17, wind: 0.9, gap: 1.9, guard: 0.08, v: 1.9, n: 1, arm: 11 }, boss: { hp: 230, dmg: 13, wind: 0.6, gap: 1.05, guard: 0.34, v: 2.7, n: 3, arm: 8 } };
  Object.assign(S7, {
    brawl(o) {
      const run = this.run, god = this.T.god, gy = o.ground || (() => o.y || 0), rnd = Math.random;
      const hr = this.put(o.hero, o.x, gy(o.x, o.z), o.z, o.h || 0, 'box');
      let gymN = 0; try { gymN = clamp((this.base().gym | 0), 0, 5); } catch (e) { gymN = 0; }   // the training at the beach: a little more health, breath back sooner
      const hp0 = (o.hp || 100) + gymN * 8, h = { rig: hr, x: o.x, z: o.z, h: o.h || 0, hp: hp0, max: hp0, gym: gymN, st: 100, act: null, t: 0, n: 0, nT: 0, q: null, blk: false, blkT: -9, inv: 0, hurt: 0, vx: 0, vz: 0, down: false, tired: 0, mv: 0 };
      const F = (o.foes || []).map((f, i) => { const k = FK[f.kind || 'thug'], r = this.put(f.id, f.x, gy(f.x, f.z), f.z, ang(o.x - f.x, o.z - f.z), 'box'); return { i, id: f.id, rig: r, k, kind: f.kind || 'thug', x: f.x, z: f.z, h: 0, hp: f.hp || k.hp, max: f.hp || k.hp, st: 'wait', t: 0, wait: f.delay || 0, vx: 0, vz: 0, guard: 0, n: 0, off: rnd() * 6, orb: (i - (o.foes.length - 1) / 2) * 1.25, label: f.label, seen: 0 }; });
      const B = { h, F, o, run, t: 0, stop: 0, slow: 0, ctr: 0, gap: 0.9, att: null, over: false, shake: 0, yaw: null, onWin: o.onWin };
      this.B = B; this.walk = null; this.sticks = true; const cam = { x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0, on: false };
      const act = id => { if (B.over || h.down || this.failing || B.hold) return; if (id === 'pun' || id === 'kick') { if (h.act && h.act.t < h.act.m.d * h.act.sl * 0.72) { h.q = id; return; } if (h.hurt > 0.12 || h.inv > 0.2) { h.q = id; return; } start(id); } else if (id === 'dodge') dodge(); };
      B.act = act;
      const start = id => {
        const tired = h.st < 12, m = id === 'kick' ? MV.kick : MV[CHAIN[h.n % 4]]; if (id !== 'kick') { h.n++; } h.nT = 0; h.st = Math.max(0, h.st - m.st); h.act = { m, id, t: 0, done: false, sl: tired ? 1.4 : 1, w: tired ? 0.55 : 1 }; h.blk = false;
        const f = target(3.4); if (f) { h.h = ang(f.x - h.x, f.z - h.z); const d = hyp(f.x - h.x, f.z - h.z); if (d > 1.1 && d < 2.9) { const p = Math.min(d - 1.05, 1.5) / 0.2; h.vx += Math.sin(h.h) * p; h.vz += Math.cos(h.h) * p; } if (f.st === 'circle' && f.guard <= 0 && rnd() < f.k.guard && !B.ctr) f.guard = 0.55; }
        this.sfx('whoosh', { vol: 0.35 });
      };
      const dodge = () => {
        if (h.inv > 0 || h.st < 8) return; h.st -= 9; h.act = null; h.q = null; h.blk = false; h.inv = 0.46; const mv = moveVec(), f = target(6); let dx = mv[0], dz = mv[1]; if (hyp(dx, dz) < 0.2 && f) { const a = ang(h.x - f.x, h.z - f.z) + (rnd() < 0.5 ? 0.7 : -0.7); dx = Math.sin(a); dz = Math.cos(a); }
        const l = hyp(dx, dz) || 1; h.vx = dx / l * 6.2; h.vz = dz / l * 6.2; if (hr) { const rx = Math.cos(h.h), rz = -Math.sin(h.h); hr.slipSide = dx * rx + dz * rz > 0 ? 1 : -1; } this.sfx('whoosh', { vol: 0.5 });
      };
      const alive = f => f.st !== 'down' && f.st !== 'wait';
      const target = r => { let b = null, bd = r || 99; for (const f of F) { if (!alive(f)) continue; const d = hyp(f.x - h.x, f.z - h.z) - (f === B.att ? 0.7 : 0); if (d < bd) { bd = d; b = f; } } return b; };
      B.target = target;
      const moveVec = () => {
        const K = Input.keys; let mx = 0, mz = 0; if (K.has('KeyW') || K.has('ArrowUp')) mz += 1; if (K.has('KeyS') || K.has('ArrowDown')) mz -= 1; if (K.has('KeyA') || K.has('ArrowLeft')) mx -= 1; if (K.has('KeyD') || K.has('ArrowRight')) mx += 1;
        const st = Input.stickVec('move'); if (st && st.mag > 0) { mx += st.x; mz -= st.y; } const l = hyp(mx, mz); if (l > 1) { mx /= l; mz /= l; } const y = B.yaw === null ? h.h : B.yaw, fx = Math.sin(y), fz = Math.cos(y); if (B.auto) return B.auto; return [fx * mz - fz * mx, fz * mz + fx * mx];
      };
      const counter = f => { B.ctr = 1.15; B.slow = 0.38; f.st = 'open'; f.t = 1.05; f.guard = 0; f.mark = null; if (B.att === f) B.att = null; this.toast('c7_t_ctr', '#7dffb0'); this.sfx('slowIn', { vol: 0.5 }); };
      const hitFoe = (f, m, w) => {
        let dmg = m.dmg * w * (o.dmgK || 1); const cn = f.st === 'open' && B.ctr > 0; if (cn) dmg *= 2;
        if (f.guard > 0 && !m.brk && !m.big && !cn) { dmg *= 0.12; this.sfx('pillowThud', { vol: 0.5 }); f.vx += Math.sin(h.h) * 1.2; f.vz += Math.cos(h.h) * 1.2; f.hp -= dmg; return; }
        if (f.guard > 0 && m.brk) { f.guard = 0; f.st = 'open'; f.t = 0.95; f.mark = null; if (B.att === f) B.att = null; }
        f.hp -= dmg; B.stop = m.big || cn ? 0.09 : 0.045; B.shake = m.big || cn ? 0.5 : 0.22; this.sfx('meleeHit', { vol: 0.8 }); if (m.big || cn) this.sfx('hitBody', { vol: 0.7 });
        const p = m.brk ? 5.4 : m.big ? 4 : 1.8; f.vx += Math.sin(h.h) * p; f.vz += Math.cos(h.h) * p;
        try { const fx = HLAKit.fx(this.scene); fx.burst('spark', f.x, gy(f.x, f.z) + 1.5, f.z, { n: 3, speed: 2, size: 0.03 }); } catch (e) {}
        if (f.hp <= 0) { f.st = 'down'; f.t = 0; f.mark = null; if (B.att === f) B.att = null; h.hp = Math.min(h.max, h.hp + 10); this.sfx('hitBody'); if (!F.some(alive) && !F.some(q => q.st === 'wait')) { B.slow = 0.9; } if (o.onKill) o.onKill(F.filter(q => q.st === 'down').length); return; }
        if (f.st !== 'open' && (!f.k.arm || dmg >= f.k.arm)) { f.st = 'hurt'; f.t = m.big || m.brk ? 0.55 : 0.3; f.mark = null; if (B.att === f) { B.att = null; B.gap = Math.max(B.gap, 0.35); } }
      };
      const land = f => {
        const d = hyp(f.x - h.x, f.z - h.z); f.mark = null;
        if (d > 2.05) { this.sfx('whoosh', { vol: 0.3 }); return; }
        if (h.inv > 0.06) { counter(f); return; }
        let dmg = f.k.dmg * (0.85 + rnd() * 0.3) * (o.foeK || 1);
        if (h.blk) { if (B.t - h.blkT < 0.24) { counter(f); this.sfx('handshakeSlap'); return; } h.st -= dmg * 1.5; this.sfx('pillowThud', { vol: 0.7 }); h.vx += Math.sin(f.h) * 1.6; h.vz += Math.cos(f.h) * 1.6; if (h.st > 0) { h.hp -= dmg * 0.14; B.shake = 0.15; return; } h.st = 0; h.blk = false; this.toast('c7_t_gb', '#ff8a7a'); dmg *= 0.7; }
        h.hp -= dmg; if (god) h.hp = Math.max(24, h.hp); h.hurt = 0.34; h.act = null; h.q = null; h.n = 0; B.shake = 0.55; h.vx += Math.sin(f.h) * 2.6; h.vz += Math.cos(f.h) * 2.6; this.sfx('meleeHit'); try { if (navigator.vibrate && Input.touchMode) navigator.vibrate(30); } catch (e) {}
        if (h.hp <= 0) { h.hp = 0; h.down = true; h.t = 0; }
      };
      const free = (x, z) => { const b = o.bounds; if (o.inside && !o.inside(x, z)) return false; if (b && (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1)) return false; for (const q of o.blocks || []) if (x > q.x0 - 0.35 && x < q.x1 + 0.35 && z > q.z0 - 0.35 && z < q.z1 + 0.35) return false; return true; };
      const slide = (e, dx, dz) => { if (free(e.x + dx, e.z)) e.x += dx; if (free(e.x, e.z + dz)) e.z += dz; };
      const setP = (e, pose, k) => { const r = e.rig; if (r && r.c7) { r.c7.pose = pose; r.c7.k = k; } };
      B.tick = rdt => {
        if (run !== this.run || B.dead) return; let dt = Math.min(rdt, 0.05); if (B.slow > 0) { B.slow -= dt; dt *= 0.35; } if (B.stop > 0) { B.stop -= dt; dt *= 0.05; }
        B.t += dt; B.ctr = Math.max(0, B.ctr - dt); B.gap -= dt; B.shake = Math.max(0, B.shake - rdt * 2.2);
        const paused = this.failing || B.hold; if (this.T.bot && !paused) bot(dt);
        // ---- the hero
        const tg = target(9); if (!B.over && !h.down && !paused) {
          const wantB = this.held('block') || B.botB; if (wantB && !h.blk && !h.act && h.hurt <= 0 && h.st > 4) { h.blk = true; h.blkT = B.t; } else if (!wantB) h.blk = false;
          const mv = moveVec(), sp = h.blk ? 1.3 : h.act ? 0.7 : 3.1; h.mv = hyp(mv[0], mv[1]);
          if (h.hurt <= 0 && h.inv <= 0.1) slide(h, mv[0] * sp * dt, mv[1] * sp * dt);
          if (tg && !h.act) h.h += clamp(wrap(ang(tg.x - h.x, tg.z - h.z) - h.h), -9 * dt, 9 * dt); else if (!tg && h.mv > 0.1) h.h = ang(mv[0], mv[1]);
          h.nT += dt; if (h.nT > 1.0) h.n = 0; h.st = Math.min(100, h.st + dt * (h.act ? 3 : h.blk ? 7 : 24) * (1 + 0.07 * (h.gym || 0)));
          if (h.act) { const a = h.act; a.t += dt; if (!a.done && a.t >= a.m.hit * a.sl) { a.done = true; let b = null, bd = a.m.r; for (const f of F) { if (!alive(f)) continue; const d = hyp(f.x - h.x, f.z - h.z); if (d < bd && Math.abs(wrap(ang(f.x - h.x, f.z - h.z) - h.h)) < 1.0) { bd = d; b = f; } } if (b) hitFoe(b, a.m, a.w); } if (a.t >= a.m.d * a.sl) { h.act = null; if (h.q) { const q = h.q; h.q = null; start(q); } } }
          else if (h.q && h.hurt <= 0 && h.inv <= 0) { const q = h.q; h.q = null; start(q); }
        }
        h.inv = Math.max(0, h.inv - dt); h.hurt = Math.max(0, h.hurt - dt); slide(h, h.vx * dt, h.vz * dt); const fr = Math.exp(-7 * dt); h.vx *= fr; h.vz *= fr;
        if (h.down) { h.t += dt; setP(h, 'dieBack', clamp(h.t / 0.8, 0, 1)); if (h.t > 1.2 && !B.lost) { B.lost = true; if (o.onLose) o.onLose(); else this.failCard('c7_f_brawl', 'c7_f_brawlS'); } }
        else if (B.over) setP(h, B.t - B.overT > 0.9 ? 'idle' : 'box', 1);
        else if (h.act) setP(h, h.act.m.pose, clamp(h.act.t / (h.act.m.d * h.act.sl), 0, 1)); else if (h.inv > 0) setP(h, 'slip', 1 - h.inv / 0.46); else if (h.hurt > 0) setP(h, 'hurt', 1); else if (h.blk) setP(h, 'boxBlock', 1); else if (h.mv > 0.3 && !tg) setP(h, 'run', 1); else setP(h, 'box', 1);
        if (hr) { const g = hr.group; g.position.set(h.x, gy(h.x, h.z), h.z); g.rotation.y = h.h; }
        // ---- the others
        let nAl = 0; for (const f of F) {
          if (f.st === 'wait') { f.wait -= dt; f.rig.group.visible = f.wait <= 0 || !o.hideWait; if (f.wait <= 0 && !paused) f.st = 'circle'; nAl++; } else if (f.st !== 'down') nAl++;
          if (f.st === 'down') { f.t += dt; setP(f, 'dieBack', clamp(f.t / 0.75, 0, 1)); slide(f, f.vx * dt, f.vz * dt); f.vx *= fr; f.vz *= fr; f.rig.group.position.set(f.x, gy(f.x, f.z), f.z); continue; }
          const dx = h.x - f.x, dz = h.z - f.z, d = hyp(dx, dz) || 1, a = ang(dx, dz); f.h += clamp(wrap(a - f.h), -7 * dt, 7 * dt); f.guard = Math.max(0, f.guard - dt);
          if (!paused && !h.down && !B.over) {
            if (f.st === 'circle') {
              if (!B.att && B.gap <= 0 && B.F.filter(q => q.st === 'circle').sort((p, q) => hyp(p.x - h.x, p.z - h.z) + p.off * 0.2 - hyp(q.x - h.x, q.z - h.z) - q.off * 0.2)[0] === f) { B.att = f; f.st = 'go'; f.off = rnd() * 6; f.n = 0; }
              const R = 2.75 + (f.i % 2) * 0.5, oa = a + PI + f.orb * 0.55 + Math.sin(B.t * 0.5 + f.off) * 0.35, tx = h.x + Math.sin(oa) * R, tz = h.z + Math.cos(oa) * R, ex = tx - f.x, ez = tz - f.z, l = hyp(ex, ez); f.mv = l > 0.35 ? 1 : 0; if (l > 0.2) { const s = Math.min(l, f.k.v * 0.75 * dt) / l; slide(f, ex * s, ez * s); }
            } else if (f.st === 'go') { f.mv = 1; if (d > 1.5) { const s = f.k.v * 1.25 * dt; slide(f, Math.sin(a) * s, Math.cos(a) * s); } else { f.st = 'wind'; f.t = 0; f.w = f.k.wind * (f.n ? 0.55 : 1) * (this.T.god ? 1.1 : 1); f.pose = f.k === FK.big ? 'upper' : ['hook', 'cross', 'upper'][(f.n + f.i) % 3]; f.mark = '!'; } f.t += dt; if (f.t > 4) { f.st = 'circle'; f.t = 0; B.att = null; B.gap = 0.5; } }
            else if (f.st === 'wind') { f.mv = 0; f.t += dt; if (f.t >= f.w) { f.st = 'strike'; f.t = 0; f.hitD = false; const s = clamp(d - 1.2, 0, 0.7) / 0.16; f.vx += Math.sin(f.h) * s; f.vz += Math.cos(f.h) * s; } }
            else if (f.st === 'strike') { f.t += dt; if (!f.hitD && f.t > 0.12) { f.hitD = true; land(f); if (f.st === 'open') continue; } if (f.t > 0.42) { f.n++; if (f.n < f.k.n && rnd() < 0.75) { f.st = 'go'; f.t = 0; } else { f.st = 'back'; f.t = 0; B.att = null; B.gap = f.k.gap * (0.6 + rnd() * 0.6) * (F.length > 1 ? 0.8 : 1); } } }
            else if (f.st === 'back') { f.mv = 1; f.t += dt; const s = f.k.v * 0.8 * dt; slide(f, -Math.sin(a) * s, -Math.cos(a) * s); if (f.t > 0.7) f.st = 'circle'; }
            else if (f.st === 'open' || f.st === 'hurt') { f.t -= dt; f.mv = 0; if (f.t <= 0) f.st = 'circle'; }
          }
          slide(f, f.vx * dt, f.vz * dt); f.vx *= fr; f.vz *= fr;
          for (const q of F) if (q !== f && q.st !== 'down') { const ex = f.x - q.x, ez = f.z - q.z, l = hyp(ex, ez) || 1; if (l < 0.8) slide(f, ex / l * (0.8 - l) * 0.5, ez / l * (0.8 - l) * 0.5); }
          if (d < 0.78 && !h.down) { slide(f, -Math.sin(a) * (0.78 - d) * 0.6, -Math.cos(a) * (0.78 - d) * 0.6); slide(h, Math.sin(a) * (0.78 - d) * 0.4, Math.cos(a) * (0.78 - d) * 0.4); }
          if (f.st === 'wind') setP(f, f.pose, 0.3 * clamp(f.t / 0.2, 0, 1) - 0.02 * Math.sin(B.t * 30)); else if (f.st === 'strike') setP(f, f.pose, 0.34 + 0.66 * clamp(f.t / 0.42, 0, 1)); else if (f.st === 'hurt') setP(f, 'hurt', 1); else if (f.st === 'open') setP(f, 'stagger', clamp(1.1 - f.t, 0, 1)); else if (f.guard > 0) setP(f, 'boxBlock', 1); else setP(f, 'box', 1);
          const g = f.rig.group; g.position.set(f.x, gy(f.x, f.z), f.z); g.rotation.y = f.h;
        }
        // ---- the picture on the glass
        const seg = k => { const n = Math.ceil(clamp(k, 0, 1) * 6); return '\u2066' + '▮'.repeat(n) + '▯'.repeat(6 - n) + '\u2069'; };
        F.forEach((f, i) => { const show = !B.over && !paused && f.st !== 'down' && f.st !== 'wait'; const w = f.st === 'wind'; this.label(i, show ? this.toScreen(f.x, gy(f.x, f.z) + 2.12, f.z) : null, w ? '!' : f.st === 'open' && B.ctr > 0 ? t('c7_t_ctrS') : (f.label ? t(f.label) + ' ' : '') + seg(f.hp / f.max), w ? '#ff5a4a' : f.st === 'open' ? '#7dffb0' : f.guard > 0 ? '#9fd0ff' : '#ffd98a'); });
        if (!B.over) { this.chip('hp', t('c7_hp'), null, h.hp < 35 ? '#ff5a4a' : '#7dffb0', h.hp / h.max, h.hp < 35); this.chip('st', t('c7_st'), null, h.st < 20 ? '#ff9a6a' : '#ffc94a', h.st / 100); }
        if (!nAl && !B.over && !h.down) { B.over = true; B.overT = B.t; this.btns(null); this.chipDel('hp'); this.chipDel('st'); this.labelsOff(); this.at(this.k(1.1), () => { if (run === this.run && B.onWin) B.onWin(B); }); }
      };
      const bot = dt => {
        B.auto = null; B.botB = false; const f = target(30); if (!f || B.over || h.down) return; const w = F.find(q => q.st === 'wind' && hyp(q.x - h.x, q.z - h.z) < 2.6);
        if (w && w.t > w.w - 0.16) { if (h.inv <= 0 && h.st > 12) act('dodge'); return; } if (w && w.t > w.w * 0.5) return;
        const d = hyp(f.x - h.x, f.z - h.z); if (d > 1.7) { B.auto = [(f.x - h.x) / d, (f.z - h.z) / d]; } else if (!h.act && h.hurt <= 0) act(f.guard > 0 ? 'kick' : 'pun');
      };
      // ---- the camera: behind the shoulder, the nearest opponent in front
      const D = o.dist || 3.9; this.camFn = (dt, c) => {
        const f = target(12), cx = f ? (h.x * 0.55 + f.x * 0.45) : h.x + Math.sin(h.h), cz = f ? (h.z * 0.55 + f.z * 0.45) : h.z + Math.cos(h.h);
        const wy = f ? ang(f.x - h.x, f.z - h.z) : h.h; if (B.yaw === null) B.yaw = wy; if (!f || hyp(f.x - h.x, f.z - h.z) > 0.9) B.yaw += clamp(wrap(wy - B.yaw), -2.6 * dt, 2.6 * dt);
        const g = gy(h.x, h.z), y = B.yaw - 0.42; let px = h.x - Math.sin(y) * D, pz = h.z - Math.cos(y) * D; const b = o.camB || o.bounds; if (b) { px = clamp(px, b.x0 - 0.2, b.x1 + 0.2); pz = clamp(pz, b.z0 - 0.2, b.z1 + 0.2); }
        const k = cam.on ? 1 - Math.exp(-6 * dt) : 1; cam.on = true; cam.x = lerp(cam.x, px, k); cam.y = lerp(cam.y, g + 2.05, k); cam.z = lerp(cam.z, pz, k); cam.lx = lerp(cam.lx, cx, k); cam.ly = lerp(cam.ly, g + 1.15, k); cam.lz = lerp(cam.lz, cz, k);
        const s = B.shake * 0.06; this.putCam(c, [cam.x + (rnd() - 0.5) * s, cam.y + (rnd() - 0.5) * s, cam.z + (rnd() - 0.5) * s], [cam.lx, cam.ly, cam.lz], o.fov || 56);
      };
      const md = e => { if (e.pointerType === 'touch' || !this.active || (this.H && this.H.paused) || (e.target && e.target.closest && e.target.closest('button'))) return; act(e.button === 2 ? 'kick' : 'pun'); };
      const cm = e => e.preventDefault(); window.addEventListener('pointerdown', md, true); window.addEventListener('contextmenu', cm);
      B.buttons = () => this.btns([{ id: 'pun', label: 'c7_b_punch', keys: ['KeyJ'], fn: () => act('pun') }, { id: 'heavy', label: 'c7_b_heavy', keys: ['KeyK'], fn: () => act('kick'), alt: true }, { id: 'dodge', label: 'c7_b_dodge', keys: ['Space'], fn: () => act('dodge'), alt: true }, { id: 'block', label: 'c7_b_block', keys: ['KeyL', 'ShiftLeft'], hold: true, alt: true }], true);
      B.end = () => { B.dead = true; window.removeEventListener('pointerdown', md, true); window.removeEventListener('contextmenu', cm); this.chipDel('hp'); this.chipDel('st'); this.labelsOff(); this.btns(null); if (this.B === B) this.B = null; };
      this.onLeave(() => B.end()); B.buttons(); if (o.help !== false) this.tip7('c7_h_brawl', 10);
      B.info = () => ({ hp: Math.round(h.hp), st: Math.round(h.st), foes: F.map(f => f.st + ':' + Math.round(f.hp)).join(' '), t: Math.round(B.t) });
      B.win = () => { for (const f of F) { f.hp = 0; f.st = 'down'; f.t = 0; } };
      return B;
    },

    /* ============================================================================================ 4. rain: streaks round the camera, a wet sound, now and then lightning */
    rain(level, o) {
      const H = this.H; o = o || {}; if (this.rn) { try { if (this.rn.m.parent) this.rn.m.parent.remove(this.rn.m); this.rn.m.geometry.dispose(); this.rn.m.material.dispose(); } catch (e) {} this.rn = null; }
      if (!level || !H) return; const T = H.T, n = Math.round((H.q === 'high' ? 900 : H.q === 'med' ? 560 : 300) * level), p = new Float32Array(n * 6), v = []; for (let i = 0; i < n; i++) v.push([Math.random() * 36 - 18, Math.random() * 18 - 6, Math.random() * 36 - 18, 0.75 + Math.random() * 0.5]);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x9fb2cc, transparent: true, opacity: 0.34, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 5;
      const amb = new T.AmbientLight(0xbfd0ff, 0); this.rn = { m, v, p, g, n, level, amb, next: 4 + Math.random() * 6, fl: 0, th: o.thunder !== false, cx: 0, cy: 0, cz: 0 };
      this.amb(o.amb === undefined ? 0.55 : o.amb, Object.assign({ rain: level }, o.ambO || {})); this.onLeave(() => this.rain(0));
    },
    rainTick(dt) {
      const R = this.rn, H = this.H; if (!R || !H || !this.scene) return; const c = H.camera.position;
      if (R.m.parent !== this.scene) { this.scene.add(R.m); this.scene.add(R.amb); }
      const vis = !(this.rnRoof && this.rnRoof()); R.m.visible = vis; const mx = c.x - R.cx, my = c.y - R.cy, mz = c.z - R.cz, jump = Math.abs(mx) + Math.abs(my) + Math.abs(mz) > 30; R.cx = c.x; R.cy = c.y; R.cz = c.z;
      if (vis) { const w = (x, a, s) => { x -= a; const q = ((x + s) % (2 * s) + 2 * s) % (2 * s) - s; return q; }; for (let i = 0; i < R.n; i++) { const q = R.v[i]; if (!jump) { q[0] = w(q[0], mx, 18); q[2] = w(q[2], mz, 18); q[1] = w(q[1] - 3, my, 9) + 3; } q[1] -= 21 * q[3] * dt; q[0] += 1.6 * dt; if (q[1] < -6) q[1] += 18; const j = i * 6, x = c.x + q[0], y = c.y + q[1], z = c.z + q[2]; R.p[j] = x; R.p[j + 1] = y; R.p[j + 2] = z; R.p[j + 3] = x - 0.045; R.p[j + 4] = y + 0.5 * q[3]; R.p[j + 5] = z; } R.g.attributes.position.needsUpdate = true; }
      if (R.th) { R.next -= dt; if (R.next <= 0) { R.next = 7 + Math.random() * 11; R.fl = 0.32; const run = this.run; this.at(0.7 + Math.random(), () => { if (run === this.run) this.sfx('explBig', { vol: 0.16 }); }); } }
      R.fl = Math.max(0, R.fl - dt); R.amb.intensity = R.fl > 0 ? (R.fl > 0.22 || (R.fl < 0.14 && R.fl > 0.05) ? 0.9 : 0.15) : 0;
    }
  });
  const tick0 = S7.tick; S7.tick = function (dt) { tick0.call(this, dt); if (this.active && this.rn) this.rainTick(this._dt || dt); };

  /* ============================================================================================ 5. roads of our own */
  Object.assign(S7, {
    // a route with rounded corners, resampled: { n, len, x[], z[], h[], s[], c[] (curvature), at(s, o), near(x, z, hint) -> { s, lat, d } }
    path(pts, r, closed) {
      const P = []; r = r || 12; const push = (x, z) => { const l = P[P.length - 1]; if (!l || hyp(l[0] - x, l[1] - z) > 0.05) P.push([x, z]); };
      pts.forEach((p, i) => { const a = pts[i - 1], b = pts[i + 1]; if (!a || !b) { push(p[0], p[1]); return; } const la = hyp(p[0] - a[0], p[1] - a[1]), lb = hyp(b[0] - p[0], b[1] - p[1]), q = Math.min(r, la * 0.48, lb * 0.48), x0 = p[0] + (a[0] - p[0]) / la * q, z0 = p[1] + (a[1] - p[1]) / la * q, x1 = p[0] + (b[0] - p[0]) / lb * q, z1 = p[1] + (b[1] - p[1]) / lb * q; for (let k = 0; k <= 6; k++) { const u = k / 6, w = 1 - u; push(w * w * x0 + 2 * w * u * p[0] + u * u * x1, w * w * z0 + 2 * w * u * p[1] + u * u * z1); } });
      const cs = [0]; for (let i = 1; i < P.length; i++) cs.push(cs[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const len = cs[cs.length - 1], n = Math.max(2, Math.round(len / 4)) + 1, st = len / (n - 1), X = [], Z = [], Hh = [], C = []; let j = 0;
      for (let i = 0; i < n; i++) { const d = i * st; while (j < cs.length - 2 && cs[j + 1] < d) j++; const u = (d - cs[j]) / ((cs[j + 1] - cs[j]) || 1); X.push(lerp(P[j][0], P[j + 1][0], u)); Z.push(lerp(P[j][1], P[j + 1][1], u)); }
      for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); Hh.push(ang(X[b] - X[a], Z[b] - Z[a])); } for (let i = 0; i < n; i++) { const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2); C.push(Math.abs(wrap(Hh[b] - Hh[a])) / ((b - a) * st)); }
      const seg = (i, x, z, o) => { const dx = X[i + 1] - X[i], dz = Z[i + 1] - Z[i], u = clamp(((x - X[i]) * dx + (z - Z[i]) * dz) / (dx * dx + dz * dz || 1), 0, 1), px = X[i] + dx * u, pz = Z[i] + dz * u, d = hyp(px - x, pz - z); if (d < o.d) { o.d = d; o.s = (i + u) * st; const l = hyp(dx, dz) || 1; o.lat = ((x - px) * -dz + (z - pz) * dx) / l; o.i = i; } };
      return { n, len, st, x: X, z: Z, h: Hh, c: C,
        at(s, o) { o = o || {}; const q = clamp(s / st, 0, n - 1.0001), i = Math.floor(q), u = q - i; o.x = lerp(X[i], X[i + 1], u); o.z = lerp(Z[i], Z[i + 1], u); o.h = Hh[i] + wrap(Hh[i + 1] - Hh[i]) * u; o.c = Math.max(C[i], C[i + 1]); o.i = i; return o; },
        // lat > 0 = to the right of the travel direction
        near(x, z, hint) { const o = { s: 0, lat: 0, d: 1e9, i: 0 }; if (hint !== undefined) { const c = Math.floor(hint / st), lo = Math.max(0, c - 14), hi = Math.min(n - 1, c + 22); for (let i = lo; i < hi; i++) seg(i, x, z, o); if (o.d < 45 && !(o.i === lo && lo > 0) && !(o.i >= hi - 1 && hi < n - 1)) return o; o.d = 1e9; } for (let i = 0; i < n - 1; i++) seg(i, x, z, o); return o; } };
    },
    /* a paved strip in the air or on a slope. pts: the centre line [[x, z, y?]]; without y it lies on the terrain (never under it, no steeper than o.grade).
       o: { w (12), grade (0.16), y0, y1 (fixed ends), color, rail (0.8), lamps, name } -> { path, y[], ground(x, z), on(x, z), lat limits } and its mesh in the scene */
    ribbon(pts, o) {
      o = o || {}; const T = this.H.T, W = this.world(), w = o.w || 12, pa = this.path(pts, o.r || 0.01), n = pa.n, y = [], G = o.grade || 0.16; const raw = [];
      const L0 = [0]; for (let i = 1; i < pts.length; i++) L0.push(L0[i - 1] + hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); let j = 0;
      for (let i = 0; i < n; i++) {
        const s = i * pa.st, rx = -Math.cos(pa.h[i]), rz = Math.sin(pa.h[i]); let g = -1e9;
        if (pts[0].length > 2) { while (j < L0.length - 2 && L0[j + 1] < s) j++; g = lerp(pts[j][2], pts[j + 1][2], clamp((s - L0[j]) / ((L0[j + 1] - L0[j]) || 1), 0, 1)); }
        else for (const u of [-0.55, -0.28, 0, 0.28, 0.55]) g = Math.max(g, W.ground(pa.x[i] + rx * w * u, pa.z[i] + rz * w * u) + 0.12); raw.push(g);
      }
      if (pts[0].length > 2) for (let i = 0; i < n; i++) y.push(raw[i]); else { for (let i = 0; i < n; i++) { let m = raw[i]; const R = Math.ceil(60 / G / pa.st); for (let k = Math.max(0, i - R); k < Math.min(n, i + R); k++) m = Math.max(m, raw[k] - G * Math.abs(k - i) * pa.st); y.push(m); }
        for (let q = 0; q < 6; q++) { const c = y.slice(); for (let i = 1; i < n - 1; i++) y[i] = Math.max(raw[i], (c[i - 1] + 2 * c[i] + c[i + 1]) / 4); } if (o.y0 !== undefined) for (let i = 0; i < 6; i++) y[i] = lerp(o.y0, y[6], i / 6); }
      // the mesh: the road, the two walls down into the ground, the rails, the centre line, the lamps' posts
      const mk = (vs, ix, mat, sh) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(vs, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.userData.c7 = true; m.receiveShadow = true; m.castShadow = !!sh; this.own(m); return m; };
      const strip = (f, mat, sh) => { const vs = [], ix = []; for (let i = 0; i < n; i++) { const q = f(i, -Math.cos(pa.h[i]), Math.sin(pa.h[i])); vs.push(q[0], q[1], q[2], q[3], q[4], q[5]); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } } return mk(vs, ix, mat, sh); };
      const road = this.mat(o.color === undefined ? 0x17181b : o.color, { rough: 0.88 }); road.side = T.DoubleSide; const conc = this.mat(o.wall === undefined ? 0x3d3b38 : o.wall, { rough: 0.95 }); conc.side = T.DoubleSide; const h2 = w / 2, rl = o.rail === undefined ? 0.8 : o.rail, dep = o.depth === undefined ? 14 : o.depth;
      strip((i, rx, rz) => [pa.x[i] - rx * h2, y[i], pa.z[i] - rz * h2, pa.x[i] + rx * h2, y[i], pa.z[i] + rz * h2], road);
      for (const s of [-1, 1]) { strip((i, rx, rz) => { const x = pa.x[i] + rx * h2 * s, z = pa.z[i] + rz * h2 * s, b = o.slab ? y[i] - o.slab : Math.min(y[i] - 0.4, Math.max(y[i] - dep, W.ground(x, z) - 1.2)); return [x, y[i] + rl, z, x, b, z]; }, conc, H7hi(this)); }
      { const vs = [], ix = []; let k = 0; for (let i = 0; i < n - 1; i += 3) { const rx = -Math.cos(pa.h[i]) * 0.09, rz = Math.sin(pa.h[i]) * 0.09, b = Math.min(n - 1, i + 1); vs.push(pa.x[i] - rx, y[i] + 0.025, pa.z[i] - rz, pa.x[i] + rx, y[i] + 0.025, pa.z[i] + rz, pa.x[b] - rx, y[b] + 0.025, pa.z[b] - rz, pa.x[b] + rx, y[b] + 0.025, pa.z[b] + rz); ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); k += 4; } const lm = new T.MeshBasicMaterial({ color: 0x8a6a1c, side: T.DoubleSide }); mk(vs, ix, lm); }
      // reflectors on the rails: the road's shape reads at night
      if (rl) { const N = Math.floor(n / 4), im = new T.InstancedMesh(new T.BoxGeometry(0.1, 0.16, 0.34), new T.MeshBasicMaterial({ color: 0xffb43a }), N * 2), M = new T.Matrix4(), E = new T.Euler(), Q = new T.Quaternion(), S1 = new T.Vector3(1, 1, 1), V = new T.Vector3(); for (let i = 0; i < N; i++) for (const s of [0, 1]) { const q = i * 4 + 2 < n ? i * 4 + 2 : i * 4, sg = s ? 1 : -1, rx = -Math.cos(pa.h[q]), rz = Math.sin(pa.h[q]); E.set(0, pa.h[q], 0); Q.setFromEuler(E); V.set(pa.x[q] + rx * (h2 - 0.06) * sg, y[q] + rl - 0.18, pa.z[q] + rz * (h2 - 0.06) * sg); M.compose(V, Q, S1); im.setMatrixAt(i * 2 + s, M); } im.userData.c7 = true; im.frustumCulled = false; this.own(im); }
      let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9; for (let i = 0; i < n; i++) { bx0 = Math.min(bx0, pa.x[i]); bx1 = Math.max(bx1, pa.x[i]); bz0 = Math.min(bz0, pa.z[i]); bz1 = Math.max(bz1, pa.z[i]); }
      let hint = 0; const R = { path: pa, y, w, len: pa.len, near(x, z) { if (x < bx0 - w || x > bx1 + w || z < bz0 - w || z > bz1 + w) return null; const q = pa.near(x, z, hint); if (q.d > w * 1.5) { const q2 = pa.near(x, z); if (q2.d < q.d) { hint = q2.s; return q2; } } hint = q.s; return q; },
        yAt(s) { const q = clamp(s / pa.st, 0, n - 1.0001), i = Math.floor(q); return lerp(y[i], y[i + 1], q - i); },
        ground(x, z) { const q = this.near(x, z); return q && q.d <= h2 + 0.6 && !(q.s <= 0.01 && q.d > 1) ? this.yAt(q.s) : null; } };
      return R;
    },
    /* the map with decks: a world for HRide whose ground knows the freeway's deck and our ribbons. st.y = the car's height (decks above it do not count).
       D.gy(x, z, y): the ground for something at height y (our own cars) */
    deckWorld(o) {
      const W = this.world(); o = o || {}; const P = Object.create(W), D = { P, y: 0, fwy: !!o.fwy, ribbons: o.ribbons || [], skip: null };
      const deck = (x, z) => { const f = HLA.fwyNear(x, z); if (!f.f || f.f.id !== '99' || f.d > 0.4) return null; const F = f.f, i = f.i, h = F.sp.h[i], al = (x - F.sp.x[i]) * Math.sin(h) + (z - F.sp.z[i]) * Math.cos(h), j = clamp(i + (al >= 0 ? 1 : -1), 0, F.n - 1), ds = Math.abs(F.sp.s[j] - F.sp.s[i]) || 5; D.lat = (x - F.sp.x[i]) * -Math.cos(h) + (z - F.sp.z[i]) * Math.sin(h); D.half = F.W / 2; D.fh = h; return lerp(F.y[i], F.y[j], clamp(Math.abs(al) / ds, 0, 1)); };
      D.deck = deck;
      D.gy = (x, z, y) => { let g = W.ground(x, z); if (D.fwy) { const d = deck(x, z); if (d !== null && d <= y + 1.8 && d > g) g = d; } for (const r of D.ribbons) { const q = r.ground(x, z); if (q !== null && q <= y + 1.8 && q > g) g = q; } return g; };
      P.ground = (x, z) => D.gy(x, z, D.y);
      P.solids = (x, z, r, out) => { const n = W.solids(x, z, r, out); let k = 0; for (let i = 0; i < n; i++) { const c = out[i]; if ((c.kind === 'fwy' && c.y1 < D.y + 3.2) || (D.skip && D.skip(c))) continue; out[k++] = c; } out.length = k; return k; };
      return D;
    },
    // keep a car on a deck: the rails (no fall, no wall in the engine's own list). limits [min, max] of the lateral position; o: { fwyLim() -> [a, b] }
    railTick(car, D, o) {
      const g0 = this.world().ground(car.x, car.z); let hit = 0;
      const push = (lat, a, b, rx, rz) => { let d = 0; if (lat < a) d = a - lat; else if (lat > b) d = b - lat; if (!d) return; car.x += rx * d; car.z += rz * d; const v = car.vx * rx + car.vz * rz; if (v * d < 0) { hit = Math.max(hit, Math.abs(v)); car.vx -= rx * v * 1.2; car.vz -= rz * v * 1.2; } };
      if (car.y > g0 + 0.9) {
        let done = false; for (const r of D.ribbons) { const q = r.near(car.x, car.z); if (!q || q.d > r.w * 0.5 + 1.6 || Math.abs(r.yAt(q.s) - car.y) > 2.2 || q.s < 1 || q.s > r.len - 1) continue; const h = r.path.h[q.i], m = r.w / 2 - 1.15; if (o && o.open && o.open(r, q)) { done = true; break; } push(q.lat, -m, m, -Math.cos(h), Math.sin(h)); done = true; break; }
        if (!done && D.fwy) { const d = D.deck(car.x, car.z); if (d !== null || HLA.fwyNear(car.x, car.z).d < 3) { const f = HLA.fwyNear(car.x, car.z); if (f.f && f.f.id === '99') { const F = f.f, i = f.i, h = F.sp.h[i], lat = (car.x - F.sp.x[i]) * -Math.cos(h) + (car.z - F.sp.z[i]) * Math.sin(h), L = o && o.lim ? o.lim(lat) : [-(F.W / 2 - 1.4), F.W / 2 - 1.4]; push(lat, L[0], L[1], -Math.cos(h), Math.sin(h)); } } }
      }
      if (hit > 2) { this.sfx('scrape', { x: car.x, y: car.y, z: car.z, vol: clamp(hit / 12, 0.2, 0.8) }); try { HLAKit.fx(this.scene).burst('spark', car.x, car.y + 0.5, car.z, { n: 6, speed: 5 }); } catch (e) {} if (hit > 6) this.hurtCar((hit - 5) * 0.004); }
      return hit;
    },
    hurtCar(a) { const S = this.rideS; if (!S || this.T.god || !a) return; S.hp = Math.max(0.05, S.hp - a * this.carArmor()); try { S.car.rig.setDamage(clamp((1 - S.hp) * 0.9, 0, 0.9)); } catch (e) {} },
    // the car's state on a chip; at the floor it is over
    carChip(fail) { const S = this.rideS; if (!S) return; const k = clamp((S.hp - 0.05) / 0.95, 0, 1); if (k <= 0.004 && !this.failing && fail !== false) { this.park(true); try { HLAKit.fx(this.scene).explosion(S.car.x, S.car.y + 1, S.car.z, { r: 3 }); } catch (e) {} this.sfx('explSmall'); this.failCard('c7_f_car', 'c7_f_carS', fail); } },

    /* ============================================================================================ 6. other cars of ours on a path
       racer(path, { s, lat, v, kind, color, seed, rig, name, W, L, mass, D }) -> p; racerTick(p, dt, vWant): drives p along its path at p.lat (easing to p.latT);
       bump(car, p): a collision between the player's car and p (both give); returns the impact's speed */
    racer(pa, o) {
      const rig = o.rig || this.veh(o.kind || 'sport', o.color, 0, 0, 0, { seed: o.seed || 3 }); if (!rig) return null; if (o.rig && !rig.group.parent) { rig._own = true; ((this.world() && this.world().scene) || this.scene).add(rig.group); this.props.push(rig); } rig.group.rotation.order = 'YXZ';
      const q = pa.at(o.s || 0), p = Object.assign({ pa, rig, s: o.s || 0, lat: o.lat || 0, latT: o.lat || 0, latV: 0, v: o.v || 0, x: q.x, z: q.z, y: o.y || 0, h: q.h, W: rig.dims ? rig.dims.W : 1.95, L: rig.dims ? rig.dims.L : 4.5, mass: o.mass || 1500, spin: 0, on: true, dy: 0 }, o); p.pa = pa; p.rig = rig;
      this.racerPut(p, 0); return p;
    },
    racerPut(p, dt) {
      const q = p.pa.at(p.s, p._q || (p._q = {})), rx = -Math.cos(q.h), rz = Math.sin(q.h); p.x = q.x + rx * p.lat; p.z = q.z + rz * p.lat; p.c = q.c; const W = this.world(), g = p.D ? p.D.gy(p.x, p.z, p.y + 0.4) : W.ground(p.x, p.z);
      const oy = p.y; p.y = dt ? lerp(oy, g, 1 - Math.exp(-14 * dt)) : g; p.h = q.h + clamp(-p.latV * 0.05, -0.3, 0.3) * (p.back ? -1 : 1) + (p.back ? PI : 0) + p.spin; const pit = dt && p.v > 2 ? clamp(Math.atan2(p.y - oy, p.v * dt), -0.3, 0.3) : 0; p.pit = lerp(p.pit || 0, pit, dt ? 1 - Math.exp(-6 * dt) : 1);
      const G = p.rig.group; G.position.set(p.x, p.y, p.z); G.rotation.set(-p.pit, p.h, p.roll || 0);
    },
    racerTick(p, dt, vT, acc) {
      if (!p.on) return; const lim = Math.min(vT, Math.sqrt((p.grip || 9.5) / Math.max(0.0015, p.c || 0))); p.v += clamp(lim - p.v, -16 * dt, (acc || 6.5) * dt); p.v = Math.max(0, p.v); p.s += p.v * dt * (p.dir || 1);
      const e = p.latT - p.lat; p.latV = lerp(p.latV, clamp(e * 1.8, -(p.latMax || 4.5), p.latMax || 4.5), 1 - Math.exp(-5 * dt)); p.lat += p.latV * dt; p.spin *= Math.exp(-2.4 * dt); this.racerPut(p, dt); this.spin(p.rig, p.v, dt);
    },
    bump(car, p, dt) {
      if (!p.on || !car || Math.abs(car.y - p.y) > 2.2) return 0; const dx = car.x - p.x, dz = car.z - p.z; if (dx * dx + dz * dz > 49) return 0; const cw = (car.W || 1.95) / 2, cl = Math.max(0, (car.L || 4.5) / 2 - cw), pw = p.W / 2, pl = Math.max(0, p.L / 2 - pw), fc = [Math.sin(car.h), Math.cos(car.h)], fp = [Math.sin(p.h), Math.cos(p.h)]; let best = 0, nx = 0, nz = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const ex = car.x + fc[0] * cl * a - p.x - fp[0] * pl * b, ez = car.z + fc[1] * cl * a - p.z - fp[1] * pl * b, d = hyp(ex, ez) || 0.01, o = cw + pw - d; if (o > best) { best = o; nx = ex / d; nz = ez / d; } }
      if (best <= 0) return 0; const k = p.mass / (p.mass + 1500); car.x += nx * best * k; car.z += nz * best * k;
      const pvx = Math.sin(p.pa.at(p.s, {}).h) * p.v * (p.dir || 1) - Math.cos(p.h) * p.latV, pvz = Math.cos(p.pa.at(p.s, {}).h) * p.v * (p.dir || 1) + Math.sin(p.h) * p.latV, rv = (car.vx - pvx) * nx + (car.vz - pvz) * nz;
      const h = p.pa.at(p.s, {}).h, rx = -Math.cos(h), rz = Math.sin(h), nl = nx * rx + nz * rz, nf = nx * Math.sin(h) + nz * Math.cos(h); p.lat -= nl * best * (1 - k);
      if (rv < 0) { const j = -rv * 1.25; car.vx += nx * j * k; car.vz += nz * j * k; p.latV -= nl * j * (1 - k) * 1.6; p.v = Math.max(0, p.v - nf * j * (1 - k) * (p.dir || 1)); }
      const imp = Math.max(0, -rv); if (imp > 2.5) { const mx = (car.x + p.x) / 2, mz = (car.z + p.z) / 2; this.sfx('hitMetal', { x: mx, y: car.y + 0.6, z: mz, intensity: clamp(imp / 14, 0.2, 1) }); try { HLAKit.fx(this.scene).burst('spark', mx, car.y + 0.6, mz, { n: Math.min(14, 3 + imp | 0), speed: 5 }); } catch (e) {} p.dmg = Math.min(0.9, (p.dmg || 0) + imp * 0.012); try { if (p.rig.setDamage) p.rig.setDamage(p.dmg); } catch (e) {} if (window.HRide && HRide.debug().cam) HRide.debug().cam.trauma = Math.min(1, (HRide.debug().cam.trauma || 0) + imp * 0.03); }
      return imp;
    },

    /* ============================================================================================ 7. the tuned car (kotc_base.tune) */
    TUNE: { engine: [0, 25000, 60000], turbo: [0, 30000, 70000], brakes: [0, 15000, 35000], susp: [0, 15000, 35000], color: 0, rims: 0, glow: 0, spoiler: 0, windows: 0 },
    COLORS: ['#c4161c', '#e8a010', '#1450c8', '#0f8a5a', '#e6e6ea', '#121316', '#7a1fb0', '#e0560e'], RIMS: ['#23252a', '#c9ccd2', '#c89a3a', '#b3121c'], GLOWS: [0, 0xff2a3a, 0x2a7aff, 0x2aff8a, 0xffb020, 0xc040ff],
    tune() { const b = this.base(); return Object.assign({ engine: 0, turbo: 0, brakes: 0, susp: 0, color: 0, rims: 0, glow: 0, spoiler: 0, windows: 0 }, b.tune || {}); },
    // the handling this car really has: every mechanical part changes a number of the physics
    tuneSpec(u) { u = u || this.tune(); return { vmax: 43 + u.engine * 2.2, acc: 8 + u.engine * 1.0 + u.turbo * 0.8, grip: 7.4 + u.susp * 0.9, steer: 0.62 + u.susp * 0.02, mass: 1420, hp: 1, h: 1.2, brake: 11.5 + u.brakes * 2.4 }; },
    carRig(u, o) {
      u = u || this.tune(); o = o || {}; const col = this.COLORS[u.color % 8]; let r = null; try { r = HLAKit.vehicle('sport', { color: col, seed: 4, lights: true, whl: { rim: this.RIMS[u.rims % 4], spokes: [5, 10, 7, 6][u.rims % 4] } }); } catch (e) { console.error(e); return null; } r._own = true;
      const par = r.body || r.group; if (u.spoiler) { const c = u.spoiler === 1 ? 0x0c0c0e : parseInt(col.slice(1), 16); this.box(1.72, 0.045, 0.34, c, 0, u.spoiler === 1 ? 1.12 : 1.3, -2.02, { parent: par, rough: 0.35, metal: 0.3 }); for (const s of [-0.62, 0.62]) this.box(0.05, u.spoiler === 1 ? 0.18 : 0.36, 0.2, 0x0c0c0e, s, 0.95, -2.0, { parent: par }); }
      if (u.glow) { const c = this.GLOWS[u.glow % 6], T = this.H.T; const g = new T.Mesh(new T.PlaneGeometry(3.4, 6), new T.MeshBasicMaterial({ map: this.glowTex(), color: c, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false })); g.rotation.x = -PI / 2; g.position.y = 0.05; g.userData.c7 = true; r.group.add(g); for (const s of [-1, 1]) this.box(0.03, 0.03, 1.5, c, s * 0.97, 0.12, 0, { parent: par, emissive: c, glow: 2.4, shadow: false }); }
      if (u.windows && r.glass && r.glass.material) { try { r.glass.material.opacity = u.windows === 1 ? 0.92 : 0.98; if (r.glass.material.color) r.glass.material.color.setHex(u.windows === 1 ? 0x0a0b0d : 0x050506); } catch (e) {} }
      return r;
    },
    glowTex() { if (this._gt) return this._gt; const tx = this.tex(128, 128, (c, w, h) => { const g = c.createRadialGradient(64, 64, 6, 64, 64, 63); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.45, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }); tx.c7 = false; this._gt = tx; return tx; },

    /* ============================================================================================ 8. the crew's looks: their own clothes, unless the player picked another at the shop / the base */
    LOOKS: { day: null, night: 'night', white: 'staff', vest: 'combat' },
    look(id) { const b = this.base(), l = b.looks && b.looks[id]; return l && b.skins && b.skins.indexOf(l) >= 0 ? l : 'day'; },
    person(id) {
      const lk = this.LOOKS[this.look(id)]; let r = null;
      try { if (id === 'gefen') { r = HModels.person('gefen', { outfit: lk === 'staff' ? 'staff' : 'combat' }); if (r.setKitLA && lk !== 'combat') r.setKitLA(false); } else if (lk && !(id === 'erez')) r = HModels.person(id, { outfit: lk }); } catch (e) { console.error(e); r = null; }
      return r || HModels.person(id);
    }
  });

  /* ============================================================================================ 9. sets built as one mesh: const G = S7.geo(); G.box(w, h, d, colour, x, y, z, ry); G.cyl(r, h, colour, x, y, z); G.done() */
  S7.geo = function (o) {
    o = o || {}; const T = this.H.T, P = [], N = [], C = [], I = [], S = this, col = new T.Color(); let n = 0;
    const BX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    const G = {
      box(w, h, d, c, x, y, z, ry, rx) {
        const cy = Math.cos(ry || 0), sy = Math.sin(ry || 0), cx = Math.cos(rx || 0), sx = Math.sin(rx || 0); col.setHex(c); const hw = w / 2, hh = h / 2, hd = d / 2;
        const rot = (a, b, e) => { const b1 = b * cx - e * sx, e1 = b * sx + e * cx; return [a * cy + e1 * sy, b1, -a * sy + e1 * cy]; };
        for (const f of BX) { const u = f[0] ? [0, 1, 0] : [1, 0, 0], v = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]], nn = rot(f[0], f[1], f[2]); for (const q of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const e = rot((f[0] + u[0] * q[0] + v[0] * q[1]) * hw, (f[1] + u[1] * q[0] + v[1] * q[1]) * hh, (f[2] + u[2] * q[0] + v[2] * q[1]) * hd); P.push(x + e[0], y + hh + e[1], z + e[2]); N.push(nn[0], nn[1], nn[2]); C.push(col.r, col.g, col.b); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
        return G;
      },
      cyl(r, h, c, x, y, z, seg, r2) { seg = seg || 10; const q = r2 === undefined ? r : r2; col.setHex(c); for (let i = 0; i < seg; i++) { const a = i / seg * 2 * PI, b = (i + 1) / seg * 2 * PI, A = [Math.sin(a), Math.cos(a)], B = [Math.sin(b), Math.cos(b)]; for (const e of [[A, 0, r], [B, 0, r], [B, h, q], [A, h, q]]) { P.push(x + e[0][0] * e[2], y + e[1], z + e[0][1] * e[2]); N.push(e[0][0], 0, e[0][1]); C.push(col.r, col.g, col.b); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; for (const e of [[0, 0], A, B]) { P.push(x + e[0] * q, y + h, z + e[1] * q); N.push(0, 1, 0); C.push(col.r, col.g, col.b); } I.push(n, n + 1, n + 2); n += 3; } return G; },
      done(m) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); const mt = o.basic ? new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }) : new T.MeshStandardMaterial({ vertexColors: true, roughness: o.rough === undefined ? 0.86 : o.rough, metalness: o.metal || 0.03 }); const me = new T.Mesh(g, mt); me.userData.c7 = true; me.castShadow = o.shadow !== false && !o.basic; me.receiveShadow = !o.basic; if (m) { m.add(me); } else S.own(me); return me; } };
    return G;
  };

  /* ============================================================================================ 10. guns out of the window, and who comes after us
     S7.pack({ label, vmax, max }) : pursuers on our trail. P.add('suv' | 'police' | 'sport'), P.kill(p), P.list(), P.stars (0..5, the caller sets it), P.tick(dt, car)
     S7.guns({ seats: [{ id, dmg, rate, sfx, color, pellets }], driver, targets(), onKill(t, id), extra() }) : Q hands over to the next seat; the car then follows the route by itself */
  Object.assign(S7, {
    pack(o) {
      const S = this; o = o || {}; const W = this.world(); let n = 0; const P = { stars: 0, alive: 0 };
      const ch = this.chaseOn({ n: 0, kind: 'suv', label: o.label || t('c7_heat'), text: () => '\u2066' + '★'.repeat(Math.round(P.stars)) + '☆'.repeat(5 - Math.round(P.stars)) + '\u2069', col: '#ffc94a', fill: 1e9, drain: 1e9, calm: 1e9, heat0: 0.3, vmax: o.vmax || 27, range: 170, start: 60, onFull: () => { if (!S.failing) { S.park(true); S.failCard('c7_f_caught', 'c7_f_caughtS', o.retry); } } });
      if (!ch) return P; P.ch = ch; P.list = () => (S.chase === ch ? ch.list : []);
      P.add = (kind, back) => {
        const car = S.car(); if (!car || S.chase !== ch) return null; const tr = ch.trail, i = Math.max(0, tr.length - Math.round((back || 100) / 5)), q = tr[i] || [car.x, car.z]; const rig = S.veh(kind === 'police' ? 'police' : kind, kind === 'sport' ? '#0b0b0d' : '#0c0c0e', q[0], q[1], car.h, { seed: 3 + n }); if (!rig) return null; n++;
        const p = { rig, x: q[0], z: q[1], h: car.h, v: Math.max(12, car.vf * 0.8), ti: Math.min(tr.length - 1, i + 1), sees: false, sirT: n * 0.31, lost: 0, police: kind === 'police', hp: (kind === 'police' ? 90 : 110) * (o.tough || 1), r: 1.9, foe: kind !== 'police' }; ch.list.push(p); if (p.police) ch.o.siren = true; return p;
      };
      P.kill = p => { if (p.dead) return; p.dead = true; ch.list = ch.list.filter(q => q !== p); const y = (p.y || W.ground(p.x, p.z)); try { HLAKit.fx(S.scene).explosion(p.x, y + 1, p.z, { r: 3.6, scorch: true }); } catch (e) {} S.sfx('explSmall', { x: p.x, y: y + 1, z: p.z }); try { if (p.rig.setWreck) p.rig.setWreck(true); else p.rig.setDamage(1); if (p.rig.setSiren) p.rig.setSiren(-1); } catch (e) {} };
      P.tick = (dt, car) => {
        if (S.chase !== ch) return; ch.heat = Math.min(0.98, P.stars / 5); let k = 0, src = null; P.alive = ch.list.length;
        for (const p of ch.list) { const d = hyp(p.x - car.x, p.z - car.z); p.y = car.y > 1.5 && d < 200 && S.dk ? S.dk.gy(p.x, p.z, car.y + 1) : W.ground(p.x, p.z); if (S.dk) p.rig.group.position.y = p.y; if (p.sees && d < 55 && (p.foe || P.stars >= 4)) { k += (d < 18 ? 1.5 : 1) * (p.foe ? 1 : 0.5); src = p; } if (d < 6) { const pp = p.pp || (p.pp = { on: true, mass: 1900, W: 2, L: 4.8, pa: { at: () => ({ h: p.h }) }, rig: p.rig, dir: 1, latV: 0, lat: 0 }); pp.x = p.x; pp.z = p.z; pp.y = p.y; pp.h = p.h; pp.s = 0; pp.v = p.v; const im = S.bump(car, pp, dt); p.v = pp.v; if (im > 5) { p.hp -= im * 2; S.hurtCar((im - 4) * 0.003); if (p.hp <= 0) P.kill(p); } } }
        if (k) { S.hurtCar(dt * 0.0046 * Math.min(4, k) * (o.fire || 1)); if (Math.random() < dt * 1.5 * k) { const hx = car.x + (Math.random() - 0.5) * 1.6, hy = car.y + 0.8 + Math.random() * 0.5, hz = car.z + (Math.random() - 0.5) * 2.4; try { const f = HLAKit.fx(S.scene); f.tracer(src.x, src.y + 1.2, src.z, hx, hy, hz, { color: 0xffb07a }); f.burst('spark', hx, hy, hz, { n: 3, speed: 3 }); } catch (e) {} S.sfx('gunRifle', { x: src.x, y: 1, z: src.z, intensity: 0.4 }); } }
      };
      return P;
    },
    guns(o) {
      const S = this, aim = { yaw: 0, pitch: -0.04, y0: -PI, y1: PI, p0: -0.4, p1: 0.35, rate: 1.7 }, camO = { pos: [0, 1.9, 0], look: [0, 1.6, 20], fov: 58, ease: 0, follow: true }, G = { who: null, aim, fireT: 0 }; let aiT = 1.5, last = '';
      const toW = (car, P) => { const fx = Math.sin(car.h), fz = Math.cos(car.h); return [car.x + fx * P[2] + fz * P[0], car.y + P[1], car.z + fz * P[2] - fx * P[0]]; };
      const dirL = () => { const cp = Math.cos(aim.pitch); return [Math.sin(aim.yaw) * cp, Math.sin(aim.pitch), Math.cos(aim.yaw) * cp]; };
      const seatAt = s => (s && s.at ? s.at() : null);   // a gunner who does not sit in the car: s.at() -> [left, up, forward] in the car's frame, s.back / up / side: the view over the shoulder, s.p0: how far down
      const eye = () => { const c = S.car && S.car(), k = c && c.kind8; return k === 'il_jeep' ? 2.6 : k === 'suv' ? 2.1 : 1.75; };
      const camAim = () => { const d = dirL(), b = o.camUp || (o.camUp = eye()), s = o.seats.find(q => q.id === G.who), q = seatAt(s); if (q) { const k = s.back || 1.1, e = s.side || 0, n = hyp(d[0], d[2]) || 1; camO.pos[0] = q[0] - d[0] * k - d[2] / n * e; camO.pos[1] = q[1] + (s.up || 0.35) - d[1] * k * 0.7; camO.pos[2] = q[2] - d[2] * k + d[0] / n * e; } else { camO.pos[0] = -d[0] * 1.1; camO.pos[1] = b + 0.35 - d[1] * 0.8; camO.pos[2] = -0.2 - d[2] * 1.1; } for (let i = 0; i < 3; i++) camO.look[i] = camO.pos[i] + d[i] * 20; return d; };
      G.buttons = () => {
        const L = []; const ids = [null].concat(o.seats.map(s => s.id)), i = ids.indexOf(G.who), nx = ids[(i + 1) % ids.length]; L.push({ id: 'seat', text: t('c7_b_to', { n: S.nameOf(nx || o.driver) }), keys: ['KeyQ'], fn: () => G.seat(nx) }); if (G.who) L.push({ id: 'fire', label: 'c6_b_fire', keys: ['Space'], hold: true }); for (const e of (o.extra ? o.extra() : [])) L.push(e); S.btns(L, true); };
      G.seat = id => {
        if (S.failing || !HRide.active || G.off) return; const RS = HRide.debug(); G.who = id; RS.o.autoDrive = !!id || !!S.T.autoD; RS.o.gunSeat = !!id; RS.limit = id ? (o.limit || 26) : 15.5; { const s = o.seats.find(q => q.id === id); aim.p0 = s && s.p0 !== undefined ? s.p0 : -0.4; }
        if (id) { const tg = o.targets()[0], car = RS.car; aim.yaw = tg ? wrap(ang(tg.x - car.x, tg.z - car.z) - car.h) : 0; aim.pitch = -0.04; camAim(); HRide.cam(camO); S.lookOn(true); S.reticle(true); S.tipLine(t(Input.touchMode ? 'c7_h_gunT' : 'c7_h_gun')); }
        else { HRide.cam(null); S.lookOn(false); S.reticle(false); S.tipLine(''); }
        S.toast2('c7_t_ctl', { n: S.nameOf(id || o.driver) }, '#ffc94a'); S.sfx('switchUp'); G.buttons(); if (o.onSeat) o.onSeat(id);
      };
      const fire = (car, s, ai) => {
        const at = seatAt(s), dl = at && !ai ? dirL() : null, f = HLAKit.fx(S.scene), m = toW(car, at ? [at[0] + (dl ? dl[0] * 0.7 : 0), at[1] - 0.22, at[2] + (dl ? dl[2] * 0.7 : 0)] : [0.6, 1.25, 0.5]); let best = null, dx, dy, dz; const L = o.targets();
        if (ai) { let bd = 70; for (const q of L) { const d = hyp(q.x - car.x, q.z - car.z); if (d < bd) { bd = d; best = q; } } if (!best) return; }
        else { const d = dirL(), fx = Math.sin(car.h), fz = Math.cos(car.h), p0 = toW(car, camO.pos); dx = fx * d[2] + fz * d[0]; dy = d[1]; dz = fz * d[2] - fx * d[0]; let ba = 1e9; for (const q of L) { const vx = q.x - p0[0], vy = (q.y || car.y) + 0.8 - p0[1], vz = q.z - p0[2], al = vx * dx + vy * dy + vz * dz; if (al < 3 || al > 150) continue; const pp = hyp(vx - dx * al, vy - dy * al, vz - dz * al); if (pp < (q.r || 1.9) + al * (s.wide || 0.014) && al < ba) { ba = al; best = q; } } }
        const hit = best && (!ai || Math.random() < 0.38), e = best ? [best.x, (best.y || car.y) + 0.8, best.z] : [m[0] + dx * 90, m[1] + dy * 90, m[2] + dz * 90];
        try { for (let i = 0; i < (s.pellets || 1); i++) f.tracer(m[0], m[1], m[2], e[0] + (Math.random() - 0.5) * (i ? 1.6 : 0.2), e[1] + (Math.random() - 0.5) * (i ? 1 : 0.2), e[2] + (Math.random() - 0.5) * (i ? 1.6 : 0.2), { color: 0xffe9a0 }); if (hit) f.burst('spark', e[0], e[1], e[2], { n: 5, speed: 4 }); } catch (er) {}
        S.sfx(s.sfx || 'gunRifle', { x: m[0], y: m[1], z: m[2], intensity: ai ? 0.4 : 0.8 }); if (o.onShot && !ai) o.onShot(); if (hit) { best.hp -= s.dmg * (ai ? 0.6 : 1); if (!ai) { S.sfx('hitMarker'); S.reticle(true, true); } if (best.hp <= 0 && !best.dead) o.onKill(best, ai ? null : s.id); else if (o.onHit) o.onHit(best, s.id); }
      };
      G.tick = (dt, car, RS) => {
        if (G.off || S.failing) return; const s = o.seats.find(q => q.id === G.who);
        if (s) {
          S.aimTick(dt, aim); const I = RS.inp; if (I && !Input.touchMode) { aim.yaw += (I.lookX || 0); aim.pitch = clamp(aim.pitch + (I.lookY || 0), aim.p0, aim.p1); } if (aim.yaw >= PI - 0.01) aim.yaw = -PI + 0.02; else if (aim.yaw <= -PI + 0.01) aim.yaw = PI - 0.02;
          const L = o.targets(); if (S.T.bot && L.length) { let q = L[0], bd = 1e9; for (const e of L) { const d = hyp(e.x - car.x, e.z - car.z); if (d < bd) { bd = d; q = e; } } aim.yaw = wrap(ang(q.x - car.x, q.z - car.z) - car.h); aim.pitch = Math.atan2((q.y || car.y) + 0.8 - (s.at ? car.y + camO.pos[1] : car.y + 2), bd); }
          camAim(); G.fireT -= dt; if (G.fireT < 0.05) S.reticle(true, false); if ((S.held('fire') || (RS.mb & 1) || S.T.bot) && G.fireT <= 0) { G.fireT = s.rate; fire(car, s, false); }
        } else { aiT -= dt; if (aiT <= 0) { aiT = 1.0 + Math.random() * 0.7; const q = o.seats[(Math.random() * o.seats.length) | 0]; if (q) fire(car, q, true); } if (S.T.botGun) G.seat(o.seats[0].id); }
      };
      G.end = () => { G.off = true; try { if (HRide.active) { HRide.cam(null); const RS = HRide.debug(); RS.limit = 15.5; RS.o.autoDrive = false; RS.o.gunSeat = false; } } catch (e) {} S.lookOn(false); S.reticle(false); S.btns(null); S.tipLine(''); };
      G.buttons(); return G;
    },

    /* ============================================================================================ 11. running after somebody on foot: S7.runner({ hero, target, len, w (half width), speed, gap, obs [{ s, x0, x1, t: 'jump' | 'low' | 'solid' }], y(s), cam, onEnd, onLost, onStumble })
       forward is +z; steering left / right, a jump over what is low, a slide under what hangs, W to push harder (stamina) */
    runner(o) {
      const S = this, run = this.run, hr = this.put(o.hero, 0, 0, 0, 0, 'run'), tr = this.put(o.target, 0, 0, o.gap || 14, 0, 'run'), R = { s: 0, x: 0, y: 0, vy: 0, sl: 0, st: 100, stum: 0, gap: o.gap || 14, v: 0, t: 0, over: false, tx: 0 }; this.R7 = R; this.sticks = true; this.walk = null;
      const act = id => { if (R.over || S.failing || R.stum > 0.25) return; if (id === 'jump' && R.y <= 0.01 && R.sl <= 0) { R.vy = 5.6; S.sfx('whoosh', { vol: 0.4 }); } else if (id === 'slide' && R.y <= 0.05 && R.sl <= 0) { R.sl = 0.75; S.sfx('robeRustle', { vol: 0.6 }); } }; R.act = act;
      this.btns([{ id: 'jump', label: 'c7_b_jump', keys: ['Space'], fn: () => act('jump') }, { id: 'slide', label: 'c7_b_slide', keys: ['KeyC', 'ShiftLeft'], fn: () => act('slide'), alt: true }], true); this.tip7('c7_h_run', 9);
      const cam = { x: 0, y: 2.4, on: false };
      R.tick = dt => {
        if (run !== S.run || R.dead) return; R.t += dt; const K = Input.keys, fz = S.failing || R.hold; let mx = 0, push = false;
        if (!fz && !R.over) { if (K.has('KeyA') || K.has('ArrowLeft')) mx += 1; if (K.has('KeyD') || K.has('ArrowRight')) mx -= 1; push = K.has('KeyW') || K.has('ArrowUp'); const st = Input.stickVec('move'); if (st && st.mag > 0) { mx -= st.x * 1.2; if (st.y < -0.55) push = true; } }
        if (S.T.bot && !fz) { const nx = (o.obs || []).filter(q => q.s > R.s - 0.2 && q.s < R.s + 11).sort((a, b) => a.s - b.s)[0]; push = R.st > 30; if (nx) { const d = nx.s - R.s, inn = R.x > nx.x0 - 0.45 && R.x < nx.x1 + 0.45; if (nx.t === 'solid' && inn) mx = (Math.abs(nx.x1 + 0.6) < o.w - 0.4 && (nx.x1 - R.x < R.x - nx.x0 || Math.abs(nx.x0 - 0.6) > o.w - 0.4)) ? 1 : -1; else if (nx.t === 'jump' && inn && d < 2.6) act('jump'); else if (nx.t === 'low' && inn && d < 2.2) act('slide'); } else if (Math.abs(R.x) > 0.5) mx = -Math.sign(R.x) * 0.5; }
        mx = clamp(mx, -1, 1); push = push && R.st > 1; R.st = clamp(R.st + dt * (push ? -20 : 14), 0, 100); R.stum = Math.max(0, R.stum - dt); R.sl = Math.max(0, R.sl - dt);
        const vT = fz ? 0 : R.over ? 0 : R.stum > 0 ? (o.speed || 7.4) * 0.35 : (o.speed || 7.4) * (push ? 1.16 : 1) * (R.sl > 0 ? 1.08 : 1); R.v += clamp(vT - R.v, -20 * dt, 9 * dt); const s0 = R.s; R.s += R.v * dt; if (!fz) R.x = clamp(R.x + mx * (R.y > 0 ? 2.6 : 4.6) * dt, -o.w + 0.35, o.w - 0.35);
        if (R.y > 0 || R.vy > 0) { R.y += R.vy * dt; R.vy -= 15 * dt; if (R.y <= 0) { R.y = 0; R.vy = 0; S.sfx('stomp', { vol: 0.3 }); } }
        if (!fz && !R.over) for (const q of o.obs || []) { if (q.hit || q.s <= s0 - 0.05 || q.s > R.s) continue; if (R.x < q.x0 - 0.32 || R.x > q.x1 + 0.32) continue; const ok = q.t === 'jump' ? R.y > (q.h || 0.55) : q.t === 'low' ? R.sl > 0 : false; if (ok) { R.clean = (R.clean || 0) + 1; continue; } q.hit = true; R.stum = 0.7; R.gap += 3.4; R.v *= 0.3; R.sl = 0; if (R.y > 0) { R.y = 0; R.vy = 0; } S.sfx('hitBody'); S.sfx(q.snd || 'crash', { vol: 0.5 }); if (o.onStumble) o.onStumble(q); break; }
        const tv = (o.speed || 7.4) * (R.gap < 7 ? 1.13 : R.gap > 24 ? 0.93 : 1.0) * (S.T.god ? 0.98 : 1); if (!fz && !R.over) R.gap = Math.max(4.5, R.gap + (tv - R.v) * dt);
        const ts = R.s + R.gap; const nt = (o.obs || []).find(q => q.s > ts - 0.4 && q.s < ts + 3 && R.tx > q.x0 - 0.5 && R.tx < q.x1 + 0.5); if (nt && nt.t === 'solid') { R.tx += (nt.x1 + 0.7 < o.w ? 1 : -1) * 4 * dt; } else R.tx += clamp(Math.sin(ts * 0.09) * o.w * 0.45 - R.tx, -1.4 * dt, 1.4 * dt); const tj = nt && nt.t === 'jump' ? clamp(1 - Math.abs(nt.s - ts) / 1.6, 0, 1) * 0.9 : 0;
        const yy = s => (o.y ? o.y(s) : 0);
        if (hr) { hr.group.position.set(R.x, yy(R.s) + R.y, R.s); hr.group.rotation.y = mx * 0.35; hr.c7.pose = R.stum > 0 ? 'stagger' : R.y > 0.02 ? 'jump' : R.sl > 0 ? 'roll' : R.v < 0.6 ? 'idle' : 'run'; hr.c7.k = R.sl > 0 ? clamp(1 - R.sl / 0.75, 0, 1) : 1; }
        if (tr) { tr.group.position.set(R.tx, yy(ts) + tj, ts); tr.c7.pose = tj > 0.05 ? 'jump' : 'run'; tr.group.visible = ts < o.len + 6; }
        if (!R.over) { this.chip('gap', t(o.gapKey || 'c7_gap'), S.ltr(Math.round(R.gap) + ' m'), R.gap > 26 ? '#ff5a4a' : '#7dffb0', clamp(1 - (R.gap - 4) / 34, 0, 1), R.gap > 26); this.chip('st', t('c7_st'), null, '#ffc94a', R.st / 100); }
        if (R.gap > 38 && !S.failing && !R.over && !S.T.god) { R.over = true; S.chipDel('gap'); S.failCard('c7_f_lost', 'c7_f_lostS', o.retry); }
        if (R.s >= o.len && !R.over) { R.over = true; S.btns(null); S.chipDel('gap'); S.chipDel('st'); if (o.onEnd) o.onEnd(R); } if (o.tick) o.tick(dt, R);
      };
      this.camFn = (dt, c) => { const k = cam.on ? 1 - Math.exp(-6 * dt) : 1; cam.on = true; cam.x = lerp(cam.x, R.x * 0.7, k); const y = o.y ? o.y(R.s) : 0, ch = o.camH ? o.camH(R.s) : 2.5; cam.y = lerp(cam.y, y + ch, k); this.putCam(c, [cam.x, cam.y, R.s - 4.6], [cam.x * 0.8 + R.tx * 0.12, y + 1.25 + R.y * 0.3, R.s + 5], 62); };
      R.info = () => ({ s: Math.round(R.s), gap: Math.round(R.gap), st: Math.round(R.st) }); this.onLeave(() => { R.dead = true; }); return R;
    }
  });

  /* ============================================================================================ 12. small shared things: a side / full panel, big numbers, the pace of an AI at the wheel, the city tunnel, turn boards */
  Object.assign(S7, {
    css7() { if (document.getElementById('c7-css7')) return; const st = document.createElement('style'); st.id = 'c7-css7'; const R = '#' + this.$.root.id + ' ', RT = '#' + this.$.root.id + '.touch '; st.textContent = `
      ${R}.c7-pan { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(4,5,8,.62); pointer-events:auto; z-index:6; } ${R}.c7-pan.side { background:none; justify-content:flex-end; padding:14px 18px; pointer-events:none; } ${R}.c7-pan.side .bp { pointer-events:auto; width:500px; }
      ${R}.c7-pan .bp { width:980px; max-width:96%; max-height:94%; overflow:auto; box-sizing:border-box; padding:14px 20px; border-radius:14px; background:linear-gradient(180deg, rgba(38,10,14,.95), rgba(12,10,18,.96)); border:2px solid rgba(255,90,95,.45); color:#eee; font:500 16px/1.3 var(--body, system-ui); }
      ${R}.c7-pan h3 { margin:0 0 2px; font:400 28px/1.1 'Secular One','Bebas Neue',sans-serif; color:#ffc94a; } ${R}.c7-pan .cash { color:#7dffb0; font-weight:800; } ${R}.c7-pan .grid { display:grid; grid-template-columns:1fr 1fr; gap:8px 12px; margin-top:8px; } ${R}.c7-pan section { background:rgba(255,255,255,.05); border-radius:10px; padding:7px 11px; }
      ${R}.c7-pan h4 { margin:0 0 4px; font:700 14px/1 var(--body, system-ui); letter-spacing:1px; color:#ff9a8a; } ${R}.c7-pan .row { display:flex; align-items:center; justify-content:space-between; gap:8px; margin:4px 0; } ${R}.c7-pan .row span { flex:1; min-width:0; } ${R}.c7-pan .pip { display:inline-block; width:14px; height:8px; margin-inline-end:3px; border-radius:2px; background:rgba(255,255,255,.18); } ${R}.c7-pan .pip.on { background:#ffc94a; } ${R}.c7-pan .sw { display:inline-block; width:26px; height:16px; border-radius:4px; vertical-align:-3px; border:1px solid rgba(255,255,255,.4); }
      ${R}.c7-pan button { min-height:42px; padding:6px 12px; border-radius:9px; border:2px solid rgba(255,255,255,.35); background:rgba(255,255,255,.1); color:#fff; font:700 15px/1.1 var(--body, system-ui); cursor:pointer; } ${R}.c7-pan button.go { background:#ffc94a; color:#1a1208; border-color:#ffc94a; min-height:50px; flex:1; font-size:19px; } ${R}.c7-pan button[disabled] { opacity:.38; } ${R}.c7-pan kbd { margin-inline-start:6px; font-size:11px; opacity:.7; } ${R}.c7-pan .muted { opacity:.62; font-size:14px; } ${R}.c7-pan .foot { display:flex; gap:10px; margin-top:8px; position:sticky; bottom:-2px; } ${R}.c7-pan .two { display:grid; grid-template-columns:1fr 1fr; gap:6px 10px; } ${R}.c7-pan .two button { display:flex; justify-content:space-between; align-items:center; gap:6px; min-height:40px; font-size:14px; }
      ${R}.c7-pan .bar { height:9px; border-radius:5px; background:rgba(255,255,255,.14); overflow:hidden; flex:1.4; } ${R}.c7-pan .bar i { display:block; height:100%; background:linear-gradient(90deg,#ff5a5f,#ffc94a); border-radius:5px; transition:width .25s; }
      ${RT}.c7-pan button { min-height:60px; padding:8px 16px; font-size:17px; } ${RT}.c7-pan button.go { min-height:70px; font-size:21px; } ${RT}.c7-pan .two button { min-height:58px; font-size:16px; } ${RT}.c7-pan.side .bp { width:600px; } ${RT}.c7-pan.wide .bp { width:820px; } ${RT}.c7-pan.wide .cols { display:grid; grid-template-columns:1.25fr 1fr; gap:10px; align-items:start; } ${RT}.c7-pan.wide .cols > .two { grid-template-columns:1fr; margin-top:0 !important; }
      ${R}.c7-big { position:absolute; left:0; right:0; top:26%; text-align:center; font:400 128px/1 'Secular One','Bebas Neue',sans-serif; color:#fff; text-shadow:0 6px 30px rgba(0,0,0,.8); pointer-events:none; opacity:0; transform:scale(1.5); } ${R}.c7-big.go { animation:c7big .85s ease-out; } @keyframes c7big { 0% { opacity:0; transform:scale(1.7); } 18% { opacity:1; transform:scale(1); } 75% { opacity:1; } 100% { opacity:0; transform:scale(.94); } }`; document.head.appendChild(st); },
    // o: { side, html(B) -> markup (B(id, label, { dis, cls, key }) = a button), act(id) -> false to close, close(), closeKey } ; digits 1-9 press the buttons in order
    panel7(o) {
      const $ = this.$; if (!$) return null; this.panel7Off(); this.css7(); const el = document.createElement('div'); el.className = 'c7-pan' + (o.side ? ' side' : '') + (o.cls ? ' ' + o.cls : ''); el.dir = LANG === 'he' ? 'rtl' : 'ltr'; $.root.appendChild(el); const keys = {}, P = { el, o, keys };
      const draw = () => { let k = 0; for (const x of Object.keys(keys)) delete keys[x]; const B = (id, label, q) => { q = q || {}; let kk = q.key || ''; if (!kk && ++k <= 9) kk = 'Digit' + k; if (kk === 'none') kk = ''; if (kk) keys[kk] = id; return `<button type="button" data-b="${id}"${q.dis ? ' disabled' : ''} class="${q.cls || ''}">${label}${kk && !Input.touchMode ? '<kbd>' + kk.replace('Digit', '').replace('Key', '') + '</kbd>' : ''}</button>`; }; const old = el.firstChild, sc = old ? old.scrollTop : 0; el.innerHTML = `<div class="bp">${o.html(B)}</div>`; el.firstChild.scrollTop = sc; for (const bt of el.querySelectorAll('button[data-b]')) bt.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (!bt.disabled) act(bt.dataset.b); }); };
      const act = id => { if (this.p7 !== P || this.failing) return; this.sfx('click', { vol: 0.6 }); let r; try { r = o.act(id); } catch (e) { console.error(e); } if (r === false) { if (this.p7 === P) this.panel7Off(); } else if (this.p7 === P) draw(); };
      P.kd = e => { if (!el.isConnected || (this.H && this.H.paused)) return; const id = keys[e.code] || (o.closeKey && e.code === o.closeKey ? 'close' : null); if (!id) return; e.preventDefault(); e.stopPropagation(); if (e.repeat) return; const bt = el.querySelector(`button[data-b="${id}"]`); if (!bt || !bt.disabled) act(id); }; window.addEventListener('keydown', P.kd, true); P.act = act; P.draw = draw; this.p7 = P; draw(); this.onLeave(() => { if (this.p7 === P) this.panel7Off(); }); return P;
    },
    panel7Off() { const p = this.p7; if (!p) return; this.p7 = null; window.removeEventListener('keydown', p.kd, true); p.el.remove(); },
    pips(n, of) { let h = ''; for (let i = 0; i < of; i++) h += `<i class="pip${i < n ? ' on' : ''}"></i>`; return h; },
    big(text, color) { const $ = this.$; if (!$) return; this.css7(); let el = this._big; if (!el || !el.isConnected) { el = this._big = document.createElement('div'); el.className = 'c7-big'; $.root.appendChild(el); } el.textContent = text; el.style.color = color || '#fff'; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); },
    // how fast a driver who follows pa may go at s (it brakes in time for the next bend)
    paceAt(pa, s, max, grip) { let v = max; const o = this._pq || (this._pq = {}); for (let d = 0; d < 90; d += 6) { pa.at(Math.min(pa.len - 1, s + d), o); if (o.c > 0.002) v = Math.min(v, Math.sqrt((grip || 6.2) / o.c + 2 * 7.5 * Math.max(0, d - 8))); } return v; },
    noTraffic(S) { try { S.tr.cars.length = 0; S.tr.ints = []; for (const L of S.tr.lanes) { L.cars.length = 0; L.stops = []; } for (const q of S.tr.ims) q.im.count = 0; } catch (e) {} },
    putOn(car, pa, s, lat, v, y) { const q = pa.at(s, {}), rx = -Math.cos(q.h), rz = Math.sin(q.h); car.x = q.x + rx * (lat || 0); car.z = q.z + rz * (lat || 0); car.h = q.h; car.w = 0; car.vx = Math.sin(q.h) * v; car.vz = Math.cos(q.h) * v; car.vf = v; if (y !== undefined) { car.y = y; if (this.dk) this.dk.y = y; } },
    // a board with arrows on the outside of a bend: dir 1 = turn right, -1 = left (seen by somebody driving with heading h)
    turnBoard(x, z, h, dir, y) { const tx = this.tex(512, 128, (c, w, hh) => { c.fillStyle = '#0b0b0d'; c.fillRect(0, 0, w, hh); c.fillStyle = '#ffb020'; for (let i = 0; i < 5; i++) { const x0 = 30 + i * 96; c.beginPath(); if (dir > 0) { c.moveTo(x0, 14); c.lineTo(x0 + 34, 14); c.lineTo(x0 + 78, 64); c.lineTo(x0 + 34, 114); c.lineTo(x0, 114); c.lineTo(x0 + 44, 64); } else { c.moveTo(x0 + 78, 14); c.lineTo(x0 + 44, 14); c.lineTo(x0, 64); c.lineTo(x0 + 44, 114); c.lineTo(x0 + 78, 114); c.lineTo(x0 + 34, 64); } c.fill(); } }); const g = y === undefined ? this.world().ground(x, z) : y; this.pic(8, 2, tx, x, g + 1.7, z, { ry: h + PI, lit: true }); this.box(7.6, 0.75, 0.2, 0x2a2a2e, x, g, z, { ry: h }); },
    // the box tunnel on the boulevard x = 381, z 180..520 (north under downtown): drawn, and walls for the car
    TUN: { x: 381, z0: 180, z1: 520, w: 11 },
    cityTunnel() {
      const U = this.TUN, len = U.z1 - U.z0, mid = (U.z0 + U.z1) / 2, G = this.geo({ basic: true }), E = this.geo(), L = this.geo({ basic: true });
      for (const s of [-1, 1]) { G.box(0.3, 1.1, len, 0x17120c, U.x + s * (U.w - 0.1), 0, mid).box(0.3, 1.5, len, 0x2a2114, U.x + s * (U.w - 0.1), 1.1, mid).box(0.3, 4.2, len, 0x1b160f, U.x + s * (U.w - 0.1), 2.6, mid); L.box(0.12, 0.16, len, 0xff9a3a, U.x + s * (U.w - 0.4), 5.2, mid); E.box(0.9, 7.6, len, 0x2f2d2a, U.x + s * (U.w + 0.6), 0, mid); }
      G.box(U.w * 2, 0.2, len, 0x120f0b, U.x, 6.7, mid); E.box(U.w * 2 + 2.2, 0.7, len, 0x2f2d2a, U.x, 6.95, mid); for (let z = U.z0 + 6; z < U.z1; z += 14) { L.box(3.2, 0.06, 0.5, 0xffd9a0, U.x, 6.6, z); G.box(U.w * 2, 0.5, 0.5, 0x1c1710, U.x, 6.2, z + 7); }
      for (const z of [U.z0, U.z1]) { E.box(U.w * 2 + 5, 2.6, 0.8, 0x3a3733, U.x, 6.7, z); L.box(U.w * 2 - 4, 0.12, 0.1, 0xff7a2a, U.x, 6.95, z + (z === U.z1 ? 0.5 : -0.5)); } G.done(); E.done(); L.done();
      for (const s of [-1, 1]) this.wall(U.x + s * U.w, U.z0, U.x + s * (U.w + 1.6), U.z1, 7);
    }
  });
  function H7hi(S) { return S.H && S.H.q === 'high'; }
  const rig0 = S7.rig; S7.rig = function (id) { const R = this.rigs || (this.rigs = {}); if (!R[id] && ['gefen', 'yoav', 'hadar', 'ido', 'nehorai', 'dolev', 'erez'].indexOf(id) >= 0) { try { R[id] = this.person(id); } catch (e) { console.error(e); } } return rig0.call(this, id); };
  // the drive takes a world of its own (decks) and a car spec of its own
  const drive0 = S7.drive; S7.drive = function (o) { this.nextWorld = o.world || null; const S = drive0.call(this, o); this.nextWorld = null; if (S && o.spec) S.car.spec = Object.assign({}, S.car.spec, o.spec); return S; };
})();
