/* Chapter 4 "THE BATTLE OF KATZIR" — the battle kernel: ONE context shared by the world (MKatzir), the effects (MFX),
   the hero (MHero), the swarm (MSwarm), the allies (MAllies), the HUD (MHud) and the director (HMultiStory).
   Entities are plain objects registered here; all damage and all cross-module events go through this context.

   Entity: { team: 'good' | 'bad' | 'town', kind, x, y, z, r, hp, maxHp?, alive?, keep?, invuln?, obj?, onHit?(dmg, info), onKill?(info) }
     x, y, z = the CENTRE of its hit sphere in world space (a person: feet + ~1 m), r = sphere radius (m).
     keep: true  -> stays registered when killed (hero, houses: they can be revived / shown ruined).
     onHit(dmg, info) may return the damage actually taken (a shield returns 0); info = { src, kind, x, y, z }.
   Events (ctx.on / ctx.emit): 'hurt' (ent, dmg, info), 'kill' (ent, info), plus whatever modules agree on
     ('wave', 'gadget', 'townHit', 'heroDown', 'bossPhase', ...). */
const MCore = {
  ctx: null,
  create(H, scene) {
    if (this.ctx) this.destroy();
    const L = Object.create(null), hit = { ent: null, ground: false, t: 0, x: 0, y: 0, z: 0 };
    const c = this.ctx = {
      H, T: H.T, scene, time: 0, dt: 0,
      world: null, fx: null, hero: null, swarm: null, allies: null, hud: null, director: null,
      ents: [],
      add(e) { if (e.alive === undefined) e.alive = true; if (e.maxHp === undefined) e.maxHp = e.hp; if (e.r === undefined) e.r = 1; if (e.y === undefined) e.y = 0; this.ents.push(e); return e; },
      remove(e) { if (!e) return; e.alive = false; const i = this.ents.indexOf(e); if (i >= 0) this.ents.splice(i, 1); },
      hurt(e, dmg, info) {
        if (!e || !e.alive || e.invuln || !(dmg > 0)) return 0;
        info = info || MCore._noInfo;
        if (e.onHit) { const d = e.onHit(dmg, info); if (d !== undefined) dmg = d; }
        if (!(dmg > 0)) return 0;
        e.hp -= dmg; this.emit('hurt', e, dmg, info);
        if (e.hp <= 0 && e.alive) {
          e.hp = 0; e.alive = false;
          if (!e.keep) { const i = this.ents.indexOf(e); if (i >= 0) this.ents.splice(i, 1); }
          if (e.onKill) e.onKill(info);
          this.emit('kill', e, info);
        }
        return dmg;
      },
      each(team, fn) { const a = this.ents; for (let i = a.length - 1; i >= 0; i--) { const e = a[i]; if (e && e.alive && (!team || e.team === team)) fn(e); } },
      // nearest living entity of a team within maxR of a point (filter optional)
      nearest(team, x, y, z, maxR, filter) {
        let best = null, bd = maxR === undefined ? Infinity : maxR * maxR; const a = this.ents;
        for (let i = 0; i < a.length; i++) { const e = a[i]; if (!e.alive || (team && e.team !== team) || (filter && !filter(e))) continue; const dx = e.x - x, dy = e.y - y, dz = e.z - z, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = e; } }
        return best;
      },
      inSphere(team, x, y, z, r, out) {
        out = out || []; out.length = 0; const a = this.ents;
        for (let i = 0; i < a.length; i++) { const e = a[i]; if (!e.alive || (team && e.team !== team)) continue; const dx = e.x - x, dy = e.y - y, dz = e.z - z, rr = r + e.r; if (dx * dx + dy * dy + dz * dz <= rr * rr) out.push(e); }
        return out;
      },
      // first thing a ray hits within maxD: an entity of `team` (null = any) or the ground / houses (world.rayGround).
      // (dx, dy, dz) must be a unit vector. Returns a SHARED object { ent, ground, t, x, y, z } (copy what you keep) or null.
      ray(ox, oy, oz, dx, dy, dz, maxD, team, skip) {
        let bt = maxD, be = null; const a = this.ents;
        for (let i = 0; i < a.length; i++) {
          const e = a[i]; if (!e.alive || e === skip || (team && e.team !== team)) continue;
          const cx = e.x - ox, cy = e.y - oy, cz = e.z - oz, tc = cx * dx + cy * dy + cz * dz; if (tc < -e.r || tc - e.r > bt) continue;
          const d2 = cx * cx + cy * cy + cz * cz - tc * tc, r2 = e.r * e.r; if (d2 > r2) continue;
          const t = Math.max(0, tc - Math.sqrt(r2 - d2)); if (t < bt) { bt = t; be = e; }
        }
        let ground = false;
        if (this.world && this.world.rayGround) { const tg = this.world.rayGround(ox, oy, oz, dx, dy, dz, bt); if (tg >= 0 && tg < bt) { bt = tg; be = null; ground = true; } }
        if (!be && !ground) return null;
        hit.ent = be; hit.ground = ground; hit.t = bt; hit.x = ox + dx * bt; hit.y = oy + dy * bt; hit.z = oz + dz * bt; return hit;
      },
      on(evt, fn) { (L[evt] || (L[evt] = [])).push(fn); return fn; },
      off(evt, fn) { const a = L[evt]; if (a) { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); } },
      emit(evt, a, b, d) { const fs = L[evt]; if (fs) for (let i = 0; i < fs.length; i++) fs[i](a, b, d); },
      groundY(x, z) { return this.world && this.world.height ? this.world.height(x, z) : 0; },
      step(dt) { this.dt = dt; this.time += dt; },
    };
    return c;
  },
  _noInfo: Object.freeze({}),
  destroy() { const c = this.ctx; if (c) { c.ents.length = 0; } this.ctx = null; },
  stop() { this.destroy(); },
};
window.MCore = MCore;
