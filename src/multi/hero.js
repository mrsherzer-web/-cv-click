/* Chapter 4: the hero (Ido) — controller, camera, gadgets. PLACEHOLDER with the real API (walks, looks, fires a
   plain bolt): the hero agent replaces it, keeping MHero.spawn(ctx, opts) -> hero and MULTI_SPEC.md section E. */
const MHero = {
  spawn(ctx, o) {
    o = o || {}; const T = ctx.T, H = ctx.H;
    let rig = o.rig || null; if (!rig) { try { rig = H.makePerson('ido', { outfit: 'white' }); } catch (e) { rig = H.makePerson('civ', { seed: 26 }); } }
    if (rig.group.parent) rig.group.parent.remove(rig.group); ctx.scene.add(rig.group);
    const hero = ctx.hero = ctx.add({ team: 'good', kind: 'hero', keep: true, x: o.x || 0, y: 0, z: o.z || 0, r: 0.9, hp: 100, maxHp: 100,
      h: o.h || 0, fx: 0, fz: 0, feet: 0, energy: 1, ult: 0, rig, gadgets: new Set(o.gadgets || ['pulse']), enabled: true, yaw: (o.h || 0), pitch: 0.2, cd: 0, at: 0,
      aim: { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 1, target: null },
      give(id) { this.gadgets.add(id); if (ctx.hud) ctx.hud.gadgetGet(id); ctx.emit('gadget', id); }, has(id) { return this.gadgets.has(id); },
      enable(on) { this.enabled = !!on; }, teleport(x, z, h) { this.x = x; this.z = z; if (h !== undefined) { this.h = h; this.yaw = h; } },
      update(dt) {
        const mv = this.enabled ? H.moveInput() : { x: 0, y: 0, mag: 0 }, sp = (H.key('ShiftLeft', 'ShiftRight') ? 8 : 4.5) * Math.min(1, mv.mag * 1.15);
        const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rx = -Math.cos(this.yaw), rz = Math.sin(this.yaw);
        const vx = (fx * -mv.y + rx * mv.x) * sp, vz = (fz * -mv.y + rz * mv.x) * sp;
        let nx = this.x + vx * dt, nz = this.z + vz * dt; if (ctx.world && ctx.world.solid) { const s = ctx.world.solid(nx, nz, 0.4); nx = s.x; nz = s.z; }
        this.x = nx; this.z = nz; this.feet = ctx.groundY(nx, nz); this.y = this.feet + 1;
        if (sp > 0.2) this.h = Math.atan2(vx, vz); this.at += dt * (sp > 0.2 ? 1.6 : 1);
        rig.group.position.set(this.x, this.feet, this.z); rig.group.rotation.y = this.h; rig.setPose(sp > 5 ? 'run' : sp > 0.2 ? 'walk' : 'idle', this.at, 1);
        this.cd -= dt;
        if (this.enabled && this._fire && this.cd <= 0 && this.has('pulse') && ctx.fx) { this.cd = 0.16; const a = this.aim; ctx.fx.shoot({ x: this.x + a.dx, y: this.y + 0.4, z: this.z + a.dz, dx: a.dx, dy: a.dy, dz: a.dz, speed: 90, team: 'good', dmg: 10, owner: this }); if (window.HAudio) HAudio.sfx('pulse', { vol: 0.5 }); }
      },
      camera(dt, cam, mouse) {
        if (mouse.dx || mouse.dy) { this.yaw -= mouse.dx * 0.0026; this.pitch = Math.max(-0.9, Math.min(1.1, this.pitch + mouse.dy * 0.0022)); }
        const look = Input.stickVec('aim', 10); if (look && look.mag > 0) { this.yaw -= look.x * 2.6 * dt; this.pitch = Math.max(-0.9, Math.min(1.1, this.pitch + look.y * 1.4 * dt)); }
        const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), d = 5.2, tx = this.x, ty = this.feet + 1.7, tz = this.z;
        let cx = tx - Math.sin(this.yaw) * cp * d, cz = tz - Math.cos(this.yaw) * cp * d, cy = ty + sp * d + 0.3; cy = Math.max(ctx.groundY(cx, cz) + 0.4, cy);
        const sh = ctx.fx ? ctx.fx.shakeAmt * 0.25 : 0;
        cam.position.set(cx + (Math.random() - 0.5) * sh, cy + (Math.random() - 0.5) * sh, cz + (Math.random() - 0.5) * sh); cam.fov = 62; cam.updateProjectionMatrix(); cam.lookAt(tx, ty, tz);
        const a = this.aim, dx = tx - cx, dy = ty - cy, dz = tz - cz, l = Math.hypot(dx, dy, dz) || 1; a.dx = dx / l; a.dy = dy / l + 0.12; a.dz = dz / l; const n = Math.hypot(a.dx, a.dy, a.dz); a.dx /= n; a.dy /= n; a.dz /= n;
      },
      dispose() { cv.removeEventListener('mousedown', down); window.removeEventListener('mouseup', up); if (rig.group.parent) rig.group.parent.remove(rig.group); },
    });
    const cv = H.canvas, down = (e) => { if (e.button === 0) hero._fire = true; }, up = () => { hero._fire = false; };
    cv.addEventListener('mousedown', down); window.addEventListener('mouseup', up);
    return hero;
  },
  stop() {},
};
window.MHero = MHero;
