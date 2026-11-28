/* Chapter 4: effects + projectiles. PLACEHOLDER with the real API and working (plain-looking) gameplay semantics:
   the effects agent replaces the visuals and keeps MFX.init(ctx) -> fx and every method in MULTI_SPEC.md section C. */
const MFX = {
  init(ctx) {
    const T = ctx.T, g = new T.Group(); ctx.scene.add(g);
    const projs = [], blasts = [], geoS = new T.SphereGeometry(1, 10, 8);
    const mat = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o === undefined ? 1 : o, toneMapped: false, depthWrite: false });
    const handle = (obj) => ({ group: obj, k: 0, alive: true, open() {}, close() { this.end(); }, set() {}, hit() {}, end() { this.alive = false; if (obj && obj.parent) obj.parent.remove(obj); }, dispose() { this.end(); } });
    const fx = ctx.fx = {
      group: g, shakeAmt: 0, projectiles: projs,
      shoot(o) {
        const m = new T.Mesh(geoS, mat(o.color || 0x7fd6ff)); m.scale.setScalar(o.size || 0.18); g.add(m);
        let dx = o.dx, dy = o.dy, dz = o.dz; if (dx === undefined) { const l = Math.hypot(o.tx - o.x, o.ty - o.y, o.tz - o.z) || 1; dx = (o.tx - o.x) / l; dy = (o.ty - o.y) / l; dz = (o.tz - o.z) / l; }
        const p = { x: o.x, y: o.y, z: o.z, dx, dy, dz, speed: o.speed || 60, team: o.team || 'good', dmg: o.dmg || 10, r: o.r || 0.35, life: o.life || 3, homing: o.homing || null, turn: o.turn || 4, gravity: o.gravity || 0, splash: o.splash || 0, onHit: o.onHit, owner: o.owner, kind: o.kind || 'bolt', mesh: m, alive: true };
        projs.push(p); return p;
      },
      beam(o) { const m = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 8, 1, true), mat((o && o.color) || 0xb48cff, 0.8)); g.add(m); const h = handle(m); h.width = (o && o.width) || 0.3;
        h.set = (x0, y0, z0, x1, y1, z1) => { const L = Math.hypot(x1 - x0, y1 - y0, z1 - z0) || 0.01; m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.scale.set(h.width, L, h.width); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3((x1 - x0) / L, (y1 - y0) / L, (z1 - z0) / L)); }; return h; },
      explode(x, y, z, o) { o = o || {}; const pw = o.power || 1, m = new T.Mesh(geoS, mat(o.color || 0xffb347, 0.9)); m.position.set(x, y, z); g.add(m); blasts.push({ m, t: 0, life: 0.45 + pw * 0.15, size: 2 + pw * 3 }); this.shakeAmt = Math.max(this.shakeAmt, Math.min(1.5, pw * 0.5));
        if (o.dmg && o.team) { const out = ctx.inSphere(o.team, x, y, z, o.radius || 3 + pw * 2); for (const e of out.slice()) ctx.hurt(e, o.dmg, { kind: 'blast', x, y, z, src: o.owner || null }); }
        if (ctx.H && window.HAudio) HAudio.sfx('explosion', { intensity: Math.min(1, pw / 3), vol: 0.6 }); },
      spark() {}, flash(c, a) { if (ctx.H.doFlash) ctx.H.doFlash(1, 1, 1, a || 0.3); }, shake(a) { this.shakeAmt = Math.max(this.shakeAmt, a); },
      smokeColumn() { return handle(null); }, fire() { return handle(null); }, ring() {}, trail() { return handle(null); },
      portal(x, y, z, o) { const m = new T.Mesh(new T.TorusGeometry((o && o.radius) || 2, 0.12, 8, 40), mat((o && o.color) || 0x9b6bff)); m.position.set(x, y, z); m.rotation.y = (o && o.yaw) || 0; g.add(m); return handle(m); },
      shield(parent, o) { const m = new T.Mesh(geoS, mat((o && o.color) || 0x6fd8ff, 0.22)); m.scale.setScalar((o && o.radius) || 1.3); (parent && parent.isObject3D ? parent : g).add(m); const h = handle(m); h.set = (on) => { m.visible = !!on; }; m.visible = false; return h; },
      jet(parent, o) { const m = new T.Mesh(new T.ConeGeometry(0.12, 0.6, 8), mat((o && o.color) || 0x9fd0ff, 0.85)); m.rotation.x = Math.PI; if (o && o.offset) m.position.set(o.offset[0], o.offset[1], o.offset[2]); parent.add(m); const h = handle(m); h.set = (k) => { m.visible = k > 0.02; m.scale.set(1, 0.4 + k * 1.4, 1); }; h.set(0); return h; },
      telegraph(x, z, radius, dur, color) { const m = new T.Mesh(new T.RingGeometry(radius * 0.92, radius, 40), mat(color || 0xff4040, 0.8)); m.rotation.x = -Math.PI / 2; m.position.set(x, ctx.groundY(x, z) + 0.15, z); g.add(m); const h = handle(m); blasts.push({ m, t: 0, life: dur, size: 0, keep: true, h }); return h; },
      update(dt) {
        this.shakeAmt = Math.max(0, this.shakeAmt - dt * 2.2);
        for (let i = projs.length - 1; i >= 0; i--) {
          const p = projs[i]; p.life -= dt; let dead = p.life <= 0 || !p.alive;
          if (!dead) {
            if (p.homing && p.homing.alive) { const tx = p.homing.x - p.x, ty = p.homing.y - p.y, tz = p.homing.z - p.z, l = Math.hypot(tx, ty, tz) || 1, k = Math.min(1, p.turn * dt); p.dx += (tx / l - p.dx) * k; p.dy += (ty / l - p.dy) * k; p.dz += (tz / l - p.dz) * k; const n = Math.hypot(p.dx, p.dy, p.dz) || 1; p.dx /= n; p.dy /= n; p.dz /= n; }
            if (p.gravity) { p.dy -= p.gravity * dt / p.speed; }
            const step = p.speed * dt, h = ctx.ray(p.x, p.y, p.z, p.dx, p.dy, p.dz, step + p.r, p.team === 'good' ? 'bad' : null, p.owner);
            if (h && (h.ground || (h.ent && h.ent.team !== p.team))) {
              const e = h.ent, hx = h.x, hy = h.y, hz = h.z;
              if (p.splash) this.explode(hx, hy, hz, { power: p.splash / 4, dmg: p.dmg, team: p.team === 'good' ? 'bad' : null, radius: p.splash, owner: p.owner });
              else if (e) ctx.hurt(e, p.dmg, { kind: p.kind, x: hx, y: hy, z: hz, src: p.owner || null });
              if (p.onHit) p.onHit(e, hx, hy, hz); dead = true;
            } else { p.x += p.dx * step; p.y += p.dy * step; p.z += p.dz * step; p.mesh.position.set(p.x, p.y, p.z); }
          }
          if (dead) { p.alive = false; g.remove(p.mesh); projs.splice(i, 1); }
        }
        for (let i = blasts.length - 1; i >= 0; i--) { const b = blasts[i]; b.t += dt; const k = b.t / b.life; if (!b.keep) { b.m.scale.setScalar(0.3 + b.size * k); b.m.material.opacity = 0.9 * (1 - k); } if (k >= 1 || (b.h && !b.h.alive)) { g.remove(b.m); blasts.splice(i, 1); } }
      },
      clear() { for (const p of projs) g.remove(p.mesh); projs.length = 0; for (const b of blasts) g.remove(b.m); blasts.length = 0; },
      dispose() { this.clear(); if (g.parent) g.parent.remove(g); },
    };
    return fx;
  },
  stop() {},
};
window.MFX = MFX;
