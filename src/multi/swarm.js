/* Chapter 4: the alien swarm (models, behaviours, waves, the mothership). PLACEHOLDER with the real API:
   the swarm agent replaces it, keeping MSwarm.init(ctx) -> swarm and everything in MULTI_SPEC.md section D. */
const MSwarm = {
  init(ctx) {
    const T = ctx.T, list = [], g = new T.Group(); ctx.scene.add(g);
    const geo = new T.CylinderGeometry(1.4, 2.2, 0.6, 16), mat = new T.MeshStandardMaterial({ color: 0x6c7480, metalness: 0.6, roughness: 0.4 });
    const swarm = ctx.swarm = {
      list, boss: null, group: g,
      spawn(kind, o) {
        o = o || {}; const m = new T.Mesh(geo, mat); g.add(m);
        const e = ctx.add({ team: 'bad', kind: kind || 'scout', x: o.x || 0, y: o.y || 30, z: o.z || -40, r: 2, hp: 30, t: Math.random() * 6, cd: 1 + Math.random() * 2, mesh: m,
          onKill() { if (ctx.fx) ctx.fx.explode(e.x, e.y, e.z, { power: 1.2 }); g.remove(m); const i = list.indexOf(e); if (i >= 0) list.splice(i, 1); } });
        list.push(e); return e;
      },
      wave(def) { let n = 0; for (const gr of (def && def.groups) || []) for (let k = 0; k < (gr.n || 1); k++) { n++; this.spawn(gr.kind, { x: (Math.random() - 0.5) * 80, y: 22 + Math.random() * 14, z: -30 - Math.random() * 60 }); } this._onClear = def && def.onClear; return n; },
      alive(kind) { return kind ? list.filter(e => e.kind === kind).length : list.length; },
      backdrop() {}, clear() { for (const e of list.slice()) { g.remove(e.mesh); ctx.remove(e); } list.length = 0; },
      update(dt) {
        const h = ctx.hero;
        for (const e of list) {
          e.t += dt; const tx = (h ? h.x : 0) + Math.cos(e.t * 0.4) * 22, tz = (h ? h.z : 0) + Math.sin(e.t * 0.4) * 22, ty = ctx.groundY(tx, tz) + 14;
          e.x += (tx - e.x) * dt * 0.8; e.y += (ty - e.y) * dt * 0.8; e.z += (tz - e.z) * dt * 0.8; e.mesh.position.set(e.x, e.y, e.z); e.mesh.rotation.y += dt * 2;
          e.cd -= dt; if (e.cd <= 0 && h && h.alive && ctx.fx) { e.cd = 2.2; ctx.fx.shoot({ x: e.x, y: e.y - 1, z: e.z, tx: h.x, ty: h.y, tz: h.z, speed: 34, team: 'bad', dmg: 6, color: 0xff5a3c, owner: e }); }
        }
        if (!list.length && this._onClear) { const f = this._onClear; this._onClear = null; f(); }
      },
      dispose() { this.clear(); geo.dispose(); mat.dispose(); if (g.parent) g.parent.remove(g); },
    };
    return swarm;
  },
  stop() {},
};
window.MSwarm = MSwarm;
