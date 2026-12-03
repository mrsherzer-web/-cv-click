// Test helpers, exposed as window.__dbg when the page is opened with ?autostart=... or ?debug.
// Used by tools/play.cjs scripts: teleporting, facing things, skipping dialogue, walking a route.
export function installDebug(game) {
  const g = game;
  const errs = [];
  window.addEventListener('error', (e) => errs.push({ t: g.time, m: String(e.message), s: String(e.error && e.error.stack).slice(0, 900) }));
  const dbg = {
    errs,
    // teleport (y defaults to the ground / floor at that point)
    tp(x, z, y) {
      const p = g.player;
      const gy = y != null ? y : g.world.groundAt(x, z, g.world.hm.heightAt(x, z) + 3.5, 0.3);
      p.setPosition(x, gy, z, p.yaw);
      return [+x.toFixed(1), +gy.toFixed(2), +z.toFixed(1)];
    },
    // look at a point {x, z}
    face(t, pitch = 0) {
      const p = g.player;
      p.yaw = Math.atan2(-(t.x - p.pos.x), -(t.z - p.pos.z));
      p.pitch = pitch;
      return 1;
    },
    // stand d metres from a point, on the side the player is already on
    near(t, d = 2.2) {
      const p = g.player.pos;
      const dx = p.x - t.x, dz = p.z - t.z, l = Math.hypot(dx, dz) || 1;
      return dbg.tp(t.x + (dx / l) * d, t.z + (dz / l) * d);
    },
    // click through the open dialogue, always taking the first choice
    async adv(max = 80) {
      const u = g.ui;
      let n = 0;
      while (u.dlgState && n < max) {
        if (u.dlgState.typing) u.finishTyping();
        if (u.dlgState.waitChoice) u.choose(0); else u.dialogueNext();
        n++;
        await new Promise((r) => setTimeout(r, 700));
      }
      return n;
    },
    // walk through waypoints [{x, z}] with real movement and collisions (synchronous, fast)
    walk(pts, maxSteps = 1600) {
      const p = g.player, I = g.input;
      let i = 0, steps = 0;
      while (i < pts.length && steps < maxSteps) {
        const t = pts[i], dx = t.x - p.pos.x, dz = t.z - p.pos.z;
        if (Math.hypot(dx, dz) < 1.2) { i++; continue; }
        p.yaw = Math.atan2(-dx, -dz); p.pitch = 0; I.virtual.my = 1;
        p.update(1 / 30); steps++;
      }
      I.virtual.my = 0;
      return { reached: i, of: pts.length, steps, pos: [+p.pos.x.toFixed(1), +p.pos.y.toFixed(1), +p.pos.z.toFixed(1)] };
    },
    // like walk(), but every step is a whole game frame (story, followers, chapter rules)
    play(pts, maxSteps = 1600) {
      const p = g.player, I = g.input;
      let i = 0, steps = 0;
      while (i < pts.length && steps < maxSteps && !p.locked) {
        const t = pts[i], dx = t.x - p.pos.x, dz = t.z - p.pos.z;
        if (Math.hypot(dx, dz) < 1.2) { i++; continue; }
        p.yaw = Math.atan2(-dx, -dz); p.pitch = 0; I.virtual.my = 1;
        g.time += 1 / 30; g.update(1 / 30); steps++;
      }
      I.virtual.my = 0;
      return { reached: i, of: pts.length, steps, pos: [+p.pos.x.toFixed(1), +p.pos.y.toFixed(1), +p.pos.z.toFixed(1)] };
    },
    // fast-forward the whole game by `seconds` of game time
    ff(seconds) {
      for (let i = 0; i < seconds * 30; i++) { g.time += 1 / 30; g.update(1 / 30); }
      return +g.time.toFixed(1);
    },
    // house-local point of Yiftach's house -> world {x, y, z}
    hl(lx, lz, ly = 0) { const v = g.world.yiftach.W3(lx, ly, lz); return { x: v.x, y: v.y, z: v.z }; },
    // chapter 2: state of "the second"
    c2() {
      const c = g.story.chapter2, sec = c.sec;
      if (!sec) return { active: c.active, sec: null };
      const left = {};
      for (const id of ['dolev', 'omer', 'yoav']) { const e = g.story.echoes[id].position; left[id] = sec.saved[id] ? 'saved' : +c.timeToFire(e.x, e.z).toFixed(2); }
      return { tx: +sec.tx.toFixed(3), busy: sec.busy, follower: sec.follower, left, oil: Math.round(g.player.oil), fails: sec.fails, allSaved: sec.allSaved, obj: g.story.obj && g.story.obj.text, clock: c.clockText };
    },
    // one-line state summary
    st() {
      const f = g.story.flags;
      return { stage: f.stage, era: g.world.era, embers: f.embers || 0, obj: g.story.obj && g.story.obj.text, monster: g.monster.state, dlg: g.ui.inDialogue, viewer: g.ui.viewerOpen, phone: g.ui.phoneOpen, locked: g.player.locked, cur: g.interact.current && g.interact.current.id, t: +g.time.toFixed(1), errs: errs.length };
    },
    // place the camera freely for a beauty shot: {x, y, z} looking at {x, y, z}
    cam(from, to, fov = 55) {
      g.camOverride = () => { g.camera.position.set(from.x, from.y, from.z); g.camera.lookAt(to.x, to.y, to.z); g.camera.fov = fov; g.camera.updateProjectionMatrix(); };
      return 1;
    },
    camOff() { g.camOverride = null; return 1; },
    info() { const r = g.renderer.renderer.info; return { calls: r.render.calls, tris: r.render.triangles, geos: r.memory.geometries, tex: r.memory.textures }; },
  };
  window.__dbg = dbg;
  return dbg;
}
