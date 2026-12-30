/* HCrewStory8 - mission 5 (src/heist/crewstory8c.js): THE ISRAELI UNDERWORLD
   h_tohadera (the way into Hadera) - h_deal (the yard: the talk and the gunfight) - h_garage (fists) - h_run (out of Hadera) - h_case (the case).
   The yard is a real one: the open ground between the sheds on HaMasger street, in Hadera's industrial zone. Its walls, its ground and the street
   are the map's; what stands in it (containers, cars, fence, lamps, the garage's door and sign) is this story's own arrangement, and so are the people.

   S.arena8(def): a gunfight on the real map. def: { at [X, Z] (world, the yard's middle), rot (rad: the frame turned onto the walls), bounds [x0, z0, x1, z1] (local),
     yMax, preset, build(A), members, active, peace, onEvent, tick, exposure } -> A, with the interface of arena() (crewstory6a) in the yard's own frame, plus
     A.g(x, z) the ground's height, A.toW / A.loc between the two frames, A.prop / A.car (a kit prop / a car with its collider).
   Everything of the fight lives in one group turned onto the walls, and so does the camera: only while a frame is drawn it is carried over to the map. */
(function () {
  'use strict';
  const S = window.HCrewStory8; if (!S || !S.def8) return;
  const { clamp, lerp } = S, PI = Math.PI, hyp = Math.hypot, def8 = S.def8, PL = S.PL8, ang = (dx, dz) => Math.atan2(dx, dz);

  /* ============================================================================================ a fight on the map's own ground */
  // a wall outline that runs along the frame's axes as a few boxes [x0, z0, x1, z1]
  function boxesOf(P) {
    const xs = []; for (const x of P.map(p => p[0]).sort((a, b) => a - b)) if (!xs.length || x - xs[xs.length - 1] > 0.9) xs.push(x); const out = [];
    for (let i = 0; i + 1 < xs.length; i++) {
      const xm = (xs[i] + xs[i + 1]) / 2, zs = []; for (let a = P.length - 1, b = 0; b < P.length; a = b++) { const p = P[a], q = P[b]; if ((p[0] > xm) !== (q[0] > xm)) zs.push(p[1] + (q[1] - p[1]) * (xm - p[0]) / (q[0] - p[0])); }
      zs.sort((a, b) => a - b); for (let k = 0; k + 1 < zs.length; k += 2) { const l = out[out.length - 1]; if (l && Math.abs(l[2] - xs[i]) < 0.01 && Math.abs(l[1] - zs[k]) < 0.7 && Math.abs(l[3] - zs[k + 1]) < 0.7) l[2] = xs[i + 1]; else out.push([xs[i], zs[k], xs[i + 1], zs[k + 1]]); }
    }
    return out;
  }
  S.boxesOf8 = boxesOf;
  Object.assign(S, {
    // the yard's own frame on the map and what builds in it (def.still: a set seen from the street, no lights of its own, nothing solid)
    frame8(def, W, sp) {
      const H = this.H, T = H.T, K = window.HLAKit, run = this.run;
      const AX = def.at[0], AZ = def.at[1], rot = def.rot || 0, c = Math.cos(rot), s = Math.sin(rot), y0 = def.y0 === undefined ? HIL.ground(AX, AZ) : def.y0, b = def.bounds, mats = {};
      const root = new T.Group(); root.name = 'arena8'; root.position.set(AX, y0, AZ); root.rotation.y = rot; W.scene.add(root); root.updateMatrixWorld(true);
      const A = { scene: root, root, W, sp, def, tags: {}, t: 0, run, lamps: [], glow: [], q: H.q, y0, rot, toW: (x, z) => [AX + x * c + z * s, AZ - x * s + z * c], loc: (X, Z) => { const dx = X - AX, dz = Z - AZ; return [dx * c - dz * s, dx * s + dz * c]; } };
      // the ground: the real terrain and streets under the yard, read once a metre
      const gx = Math.floor(b[0]) - 4, gz = Math.floor(b[1]) - 4, gn = Math.ceil(b[2]) + 5 - gx, gm = Math.ceil(b[3]) + 5 - gz, gh = new Float32Array(gn * gm);
      for (let j = 0; j < gm; j++) for (let i = 0; i < gn; i++) { const q = A.toW(gx + i, gz + j), y = HIL.ground(q[0], q[1]) - y0; gh[j * gn + i] = y === y ? y : 0; }
      const gnd = A.g = def.ground || ((x, z) => { if (x < gx || z < gz || x > gx + gn - 1 || z > gz + gm - 1) { const q = A.toW(x, z), y = HIL.ground(q[0], q[1]) - y0; return y === y ? y : 0; } const u = clamp(x - gx, 0, gn - 1.001), v = clamp(z - gz, 0, gm - 1.001), i = u | 0, j = v | 0, fu = u - i, fv = v - j, k = j * gn + i; return lerp(lerp(gh[k], gh[k + 1], fu), lerp(gh[k + gn], gh[k + gn + 1], fu), fv); });
      const mat = A.mat = (color, o) => { o = o || {}; const key = color + '|' + (o.rough || '') + '|' + (o.metal || '') + '|' + (o.emissive === undefined ? '' : o.emissive) + '|' + (o.glow || '') + '|' + (o.alpha || '') + (o.map ? '|' + o.map.id : ''); let m = mats[key]; if (!m) { m = mats[key] = this.mat(this.lin8(color), o); if (o.emissive !== undefined && o.power) { m.userData.glow0 = m.emissiveIntensity; A.glow.push(m); } } return m; };
      const low = (x0, z0, x1, z1) => Math.min(gnd(x0, z0), gnd(x1, z0), gnd(x0, z1), gnd(x1, z1)), tagged = (tag, m) => { if (tag) (A.tags[tag] || (A.tags[tag] = [])).push(m); };
      // o.y0: a height above the ground in the box's middle; without it the box stands in the ground, its top h above that middle
      A.box = (x0, z0, x1, z1, o) => {
        o = o || {}; const md = gnd((x0 + x1) / 2, (z0 + z1) / 2), h0 = o.h === undefined ? 3 : o.h, yb = o.y0 === undefined ? Math.min(md, low(x0, z0, x1, z1)) - 0.12 : md + o.y0, h = o.y0 === undefined ? md + h0 - yb : h0; let solid = null;
        if (!o.ghost) solid = sp.box(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), { y0: yb, h, cover: o.cover || null, mat: o.smat || 'concrete', see: !!o.see, shoot: !!o.shoot, breakable: o.breakable || 0, tag: o.tag });
        if (o.color !== null) { const m = this.box(Math.abs(x1 - x0), h, Math.abs(z1 - z0), 0, (x0 + x1) / 2, yb, (z0 + z1) / 2, { mat: o.mat || mat(o.color === undefined ? 0xb9b6ae : o.color, o), shadow: o.shadow, parent: root }); tagged(o.tag, m); if (o.alpha) m.castShadow = false; A.last = m; }
        return solid;
      };
      A.deco = (w, h, d, color, x, y, z, o) => this.box(w, h, d, 0, x, gnd(x, z) + y, z, Object.assign({ mat: (o && o.mat) || mat(color, o), parent: root }, o || {}));
      // a thing of the kit, on the ground, with a box round it (o: cover, smat, pad = how much smaller the box is, ghost, tag, y)
      A.prop = (name, x, z, ry, opts, o) => {
        o = o || {}; let g = null; try { g = K.prop(name, opts || {}); } catch (e) { console.error(e); return null; } const bb = new T.Box3().setFromObject(g), y = gnd(x, z) + (o.y || 0), q = Math.abs(Math.cos(ry || 0)), w = Math.abs(Math.sin(ry || 0)), ox = (bb.min.x + bb.max.x) / 2, oz = (bb.min.z + bb.max.z) / 2, sx = (bb.max.x - bb.min.x) / 2, sz = (bb.max.z - bb.min.z) / 2, ca = Math.cos(ry || 0), sa = Math.sin(ry || 0), mx = x + ox * ca + oz * sa, mz = z - ox * sa + oz * ca, ex = sx * q + sz * w - (o.pad || 0.03), ez = sx * w + sz * q - (o.pad || 0.03);
        g.position.set(x, y, z); g.rotation.y = ry || 0; root.add(g); this.props.push(g); tagged(o.tag, g); g.traverse(m => { if (m.isMesh) m.castShadow = m.castShadow !== false; });
        if (!o.ghost) sp.box(mx - ex, mz - ez, mx + ex, mz + ez, { y0: y - 0.4, h: bb.max.y + 0.4, cover: o.cover || null, mat: o.smat || 'metal', see: !!o.see, shoot: !!o.shoot, tag: o.tag }); return g;
      };
      A.car = (kind, color, x, z, h, o) => {
        o = o || {}; let r = null; try { r = kind === 'police' ? this.ilPolice(o) : o.rig || K.vehicle(kind, { color, seed: o.seed || 4, lights: !!o.lights, damage: o.damage || 0, wreck: !!o.wreck }); } catch (e) { console.error(e); return null; } if (!o.rig) r._own = true;
        const y = gnd(x, z), d = r.dims || {}, L = (d.length || 4.5) / 2, w = (d.width || 1.8) / 2, ca = Math.cos(h || 0), sa = Math.sin(h || 0); r.group.position.set(x, y, z); r.group.rotation.set(0, h || 0, 0); { const f = gnd(x + sa * L * 0.7, z + ca * L * 0.7) - gnd(x - sa * L * 0.7, z - ca * L * 0.7); r.group.rotation.order = 'YXZ'; r.group.rotation.x = -Math.atan2(f, L * 1.4); }
        root.add(r.group); if (!o.keep) this.props.push(r); try { r.setLights(!!o.lights); } catch (e) {} tagged(o.tag, r.group);
        if (!o.ghost) { const n = Math.abs(Math.sin(2 * (h || 0))) > 0.3 ? 3 : 1, top = kind === 'il_van' ? 2.05 : kind === 'il_truck' || kind === 'il_hauler' ? 3.1 : 1.4; for (let i = 0; i < n; i++) { const k = n === 1 ? 0 : (i - 1) * L * 0.66, l2 = n === 1 ? L : L / 3, ex = l2 * Math.abs(sa) + w * Math.abs(ca), ez = l2 * Math.abs(ca) + w * Math.abs(sa); sp.box(x + sa * k - ex, z + ca * k - ez, x + sa * k + ex, z + ca * k + ez, { y0: y - 0.3, h: top + 0.3, cover: top < 1.6 ? 'low' : 'high', mat: 'metal', tag: o.tag }); } }
        return r;
      };
      A.lampAt = (x, y, z, color, power, dist) => { let l = null; if (!def.still && H.q !== 'low' && A.lamps.length < (H.q === 'high' ? 5 : 3)) { l = new T.PointLight(color || 0xffd9a0, power || 1.1, dist || 16, 1.7); l.position.set(x, gnd(x, z) + y, z); root.add(l); this.props.push(l); l.userData.p0 = l.intensity; l.userData.c0 = color || 0xffd9a0; A.lamps.push(l); } return l; };
      // a paved surface laid over the ground (a metre grid, a hand above it); tex repeats every rep metres
      A.pad = (x0, z0, x1, z1, tex, rep, o) => { o = o || {}; const w = x1 - x0, d = z1 - z0, g = new T.PlaneGeometry(w, d, Math.round(w), Math.round(d)); g.rotateX(-PI / 2); const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { const x = P.getX(i) + (x0 + x1) / 2, z = P.getZ(i) + (z0 + z1) / 2; P.setXYZ(i, x, gnd(x, z) + (o.up || 0.03), z); U.setXY(i, x / rep, z / rep); } g.computeVertexNormals(); if (tex) tex.wrapS = tex.wrapT = T.RepeatWrapping; const m = new T.Mesh(g, this.mat(o.color === undefined ? 0xffffff : this.lin8(o.color), { map: tex || undefined, rough: o.rough || 0.93 })); m.material.polygonOffset = true; m.material.polygonOffsetFactor = -2; m.material.polygonOffsetUnits = -2; m.userData.c7 = true; m.receiveShadow = true; this.own(m, root); return m; };
      return A;
    },
    // the same yard as a set beside a drive: what stands in it, without the fight; its fence stops the car
    still8(def, W) { const NO = { box() { return null; }, circle() { return null; } }, A = this.frame8(Object.assign({}, def, { still: true }), W, NO); this.props.push(A.root); try { def.build.call(this, A); } catch (e) { console.error(e); } return A; },
    // the first seconds of a gunfight are kinder (the damage starts low and climbs back to normal): a skipped scene or a retry puts him straight into
    // the open, and he must have time to look round and find cover. close = the enemy stands a few steps away: a longer grace
    soft8(dt, A, close) { if (!A || A.sOff) return; const t = A.sT = (A.sT || 0) + dt, b = A.wipes >= 4 ? 0.7 : A.wipes >= 2 ? 0.8 : 1, k = clamp((t - (close ? 4.5 : 3)) / (close ? 9 : 6), 0, 1); if (k >= 1) A.sOff = true; try { HGun.ease(Math.min(b, 0.3 + 0.7 * k)); } catch (e) {} if (close && A.cur && t < 3.2) { const c = A.cur(); if (c && c.team === 0) c.inv = Math.max(c.inv || 0, 0.1); } },
    arena8(def) {
      const H = this.H, T = H.T, K = window.HLAKit, G = window.HGun, run = this.run; if (!K || !G) return null;
      this.arenaOff(); this.black(); const W = this.useMap(def.preset || 'night', 0); if (!W) return null; this.syncT(); G.T.fast = !!this.T.fast; G.T.bot = !!this.T.bot; G.T.god = !!this.T.god;
      const sp = G.space(), A = this.frame8(def, W, sp), root = A.root, gnd = A.g, y0 = A.y0, b = def.bounds, AX = def.at[0], AZ = def.at[1]; this.A = A; this.scene = root; this.inMap = false;
      A.fill = new T.AmbientLight(0x93a0c4, def.fill === undefined ? 0.22 : def.fill); root.add(A.fill); this.props.push(A.fill);
      sp.bounds(b[0], b[1], b[2], b[3], { yMax: def.yMax || 16, yMin: -8, ground: false }); sp.field(b[0], b[1], b[2], b[3], gnd, { mat: 'concrete' });
      // the real walls round about, and the lamp posts
      const cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, R = hyp(b[2] - b[0], b[3] - b[1]) / 2, cw = A.toW(cx, cz); A.walls = [];
      try { for (const B of HIL.buildingsNear(cw[0], cw[1], R + 25)) { const P = B.poly.map(p => A.loc(p[0], p[1])); if (def.skip && def.skip(P, B)) continue; for (const q of boxesOf(P)) { if (q[0] > b[2] + 14 || q[2] < b[0] - 14 || q[1] > b[3] + 14 || q[3] < b[1] - 14) continue; sp.box(q[0], q[1], q[2], q[3], { y0: B.y0 - y0 - 0.6, h: B.y1 - B.y0 + 0.6, mat: 'concrete' }); A.walls.push(q); } } } catch (e) { console.error(e); }
      try { for (const p of HIL.posts(cw[0], cw[1], R + 6)) { const q = A.loc(p[0], p[1]); if (q[0] > b[0] && q[0] < b[2] && q[1] > b[1] && q[1] < b[3]) sp.circle(q[0], q[1], 0.16, { y0: gnd(q[0], q[1]) - 0.3, h: 7, mat: 'metal' }); } } catch (e) { console.error(e); }
      A.power = on => { for (const l of A.lamps) l.intensity = on ? l.userData.p0 : 0; for (const m of A.glow) m.emissiveIntensity = on ? m.userData.glow0 : 0.05; A.powerOn = !!on; };
      A.hide = (tag, on) => { for (const m of A.tags[tag] || []) m.visible = !on; };
      A.obj = (title, lines, at, r) => { try { G.objective({ title: t(title), lines: (lines || []).map((l, i, a) => ({ t: t(l), done: i < a.length - 1, cur: i === a.length - 1 })), at: at || null, r: r || 1.2 }); } catch (e) { console.error(e); } };
      A.member = id => { const m = G.members().find(q => q.id === id); return m ? m.actor : null; };
      A.cur = () => (G.current ? G.current : null);
      // the camera lives in the yard's frame; the map wants it in its own: a copy for its streaming, its look and the effects, and the real one while a frame is drawn
      const cam = H.camera, wc = cam.clone(), F = { x: AX, y: y0, z: AZ }; const sync = c0 => { wc.fov = c0.fov; wc.aspect = c0.aspect; wc.near = c0.near; wc.far = c0.far; wc.projectionMatrix.copy(c0.projectionMatrix); wc.projectionMatrixInverse.copy(c0.projectionMatrixInverse); wc.position.copy(c0.position).applyMatrix4(root.matrixWorld); wc.quaternion.copy(root.quaternion).multiply(c0.quaternion); wc.updateMatrixWorld(true); return wc; };
      A.look = { update(dt, c0) { const w = sync(c0 || cam); F.x = w.position.x; F.z = w.position.z; F.y = y0; W.update(dt, F, w); W.look.update(dt, w); }, sweep() {}, dispose() {} }; Object.defineProperty(A.look, 'interior', { get: () => W.look && W.look.interior });
      const wf = K.fx(W.scene), p3 = new T.Vector3(), p4 = new T.Vector3(), pt = (x, y, z) => p3.set(x, y, z).applyMatrix4(root.matrixWorld), dir = (x, y, z) => p4.set(x, y, z).applyQuaternion(root.quaternion);
      root.userData.lkFx = A.fx = {
        kit: true, lights: wf.lights,
        burst(k, x, y, z, o) { if (o && (o.dir || o.floor !== undefined)) { o = Object.assign({}, o); if (o.dir) { const d = dir(o.dir[0], o.dir[1], o.dir[2]); o.dir = [d.x, d.y, d.z]; } if (o.floor !== undefined) o.floor += y0; } const p = pt(x, y, z); return wf.burst(k, p.x, p.y, p.z, o); },
        impact(m, x, y, z, nx, ny, nz, k) { const p = pt(x, y, z), d = dir(nx, ny, nz); return wf.impact(m, p.x, p.y, p.z, d.x, d.y, d.z, k); },
        tracer(ax, ay, az, bx, by, bz, o) { const p = pt(ax, ay, az), X = p.x, Y = p.y, Z = p.z, q = pt(bx, by, bz); return wf.tracer(X, Y, Z, q.x, q.y, q.z, o); },
        flash(x, y, z, o) { const p = pt(x, y, z); return wf.flash(p.x, p.y, p.z, o); }, explosion(x, y, z, o) { const p = pt(x, y, z), bk = def.boomK; if (!bk) return wf.explosion(p.x, p.y, p.z, o); const f = wf.flash; wf.flash = (a, b, c, q) => f.call(wf, a, b, c, Object.assign({}, q, { power: ((q && q.power) || 1) * bk })); try { return wf.explosion(p.x, p.y, p.z, o); } finally { wf.flash = f; } },   // boomK: the light of an explosion in a place of pale stone
        decal(k, x, y, z, nx, ny, nz, sz, m) { const p = pt(x, y, z), d = dir(nx, ny, nz); return wf.decal(k, p.x, p.y, p.z, d.x, d.y, d.z, sz, m); },
        clear() { wf.clear(); }, update(dt, c0) { wf.update(dt, sync(c0 || cam)); }, setQuality(q) { if (wf.setQuality) wf.setQuality(q); }, dispose() {}, count() { return wf.count(); }
      };
      const kp = new T.Vector3(), kq = new T.Quaternion(); let turned = false;
      W.scene.onBeforeRender = (r, sc, c0) => { if (c0 !== cam || turned || this.A !== A) return; turned = true; kp.copy(c0.position); kq.copy(c0.quaternion); c0.position.applyMatrix4(root.matrixWorld); c0.quaternion.premultiply(root.quaternion); c0.updateMatrixWorld(true); };
      W.scene.onAfterRender = (r, sc, c0) => { if (c0 !== cam || !turned) return; turned = false; c0.position.copy(kp); c0.quaternion.copy(kq); c0.updateMatrixWorld(true); };
      try { def.build.call(this, A); } catch (e) { console.error(e); }
      sp.done(); cam.near = 0.1; cam.far = Math.min(W.view.far, 24000); cam.updateProjectionMatrix();
      const members = def.members.map(m => Object.assign({ h: 0, y: gnd(m.x, m.z) }, m));
      const ok = G.open(H, { scene: W.scene, root, space: sp, look: A.look, members, active: def.active || members[0].id, peace: !!def.peace, quality: H.q, exposure: 1, grade: 0.1, bloomTh: 1.05, camera: def.camera,
        update: dt => { if (run !== this.run || !this.active || this.A !== A) return; A.t += dt; try { this.movesTick(dt); if (this.sceneTick) this.sceneTick(dt); if (def.tick) def.tick.call(this, dt, A); } catch (e) { console.error(e); } },
        onEvent: ev => { if (run !== this.run || this.A !== A) return; try { this.arenaEvent(ev, A); if (def.onEvent) def.onEvent.call(this, ev, A); } catch (e) { console.error(e); } } });
      if (!ok) { console.error('HCrewStory8: the arena did not open'); this.arenaOff(); return null; }
      A.open = true; A.power(true); A.wipes = this.stepWipes && this.stepWipes.step === this.step ? this.stepWipes.n : 0; if (A.wipes >= 2) { try { G.ease(A.wipes >= 4 ? 0.7 : 0.8); } catch (e) {} }
      return A;
    },
    // a car that drives itself along a line in the yard's frame: pts [[x, z]...], at v m/s, slowing to a stop at the end
    roll9(A, r, pts, v, fn) {
      const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const len = L[L.length - 1], at = s0 => { s0 = clamp(s0, 0, len); let i = 1; while (i < pts.length - 1 && L[i] < s0) i++; const k = (s0 - L[i - 1]) / Math.max(0.001, L[i] - L[i - 1]); return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]; };
      let d = 0, h = r.group.rotation.y; const J = { done: false, tick: dt => { if (J.done) return; const sp = Math.min(v, Math.sqrt(2 * 6 * Math.max(0.02, len - d)) + 0.25); d += sp * dt; const p = at(d), q = at(d + 1.6), a = d + 1.5 < len ? ang(q[0] - p[0], q[1] - p[1]) : h; let e = a - h; while (e > PI) e -= PI * 2; while (e < -PI) e += PI * 2; h += e * Math.min(1, dt * 5); r.group.position.set(p[0], A.g(p[0], p[1]), p[1]); r.group.rotation.y = h; try { for (const w of r.wheels) w.spin(sp / 0.33 * dt); } catch (er) {} if (d >= len - 0.05) { J.done = true; if (fn) fn(p, h); } } };
      return J;
    }
  });
  const off0 = S.arenaOff;
  S.arenaOff = function () {
    const A = this.A, H = this.H; if (!A || !A.root) return off0.call(this); off0.call(this);
    try { delete A.W.scene.onBeforeRender; delete A.W.scene.onAfterRender; } catch (e) {} try { if (A.root.parent) A.root.parent.remove(A.root); } catch (e) {} this.scene = A.W.scene;
    const c = H && H.camera; if (c && A.W.view) { c.near = A.W.view.near; c.far = A.W.view.far; c.updateProjectionMatrix(); }
  };

  /* ============================================================================================ Castel's men, the case, the texts */
  let kn = 0; S.kas8 = (ai, o) => Object.assign({ kind: ai === 'heavy' ? 'kasmanHeavy' : 'kasman', ai, faction: 'kasman', seed: kn++ }, o || {});
  Object.assign(S, {
    // the steel case: open = the lid's angle; o.gems, o.drive: what lies in it
    case8(x, y, z, ry, open, o) { o = o || {}; const g = this.prop8(['caseB', 'caseF'].concat(o.gems ? ['gems'] : []), x, y, z, { ry, parent: o.parent === undefined ? this.scene : o.parent }), lid = this.prop8('caseL', 0, 0.1, -0.18, { parent: g }); lid.rotation.x = -(open || 0); if (o.drive) this.prop8('drive', 0.145, 0.085, 0.09, { parent: g }); g.lid = lid; if (o.parent === undefined) this.props.push(g); return g; }
  });
  C7_TEXT({
    // the way in (bridge lines)
    c8_5_b1: ['המיקום שוויקטור שלח: חצר ברחוב המסגר, אזור התעשייה.', 'The place Victor sent: a yard on HaMasger street, in the industrial zone.'],
    c8_5_b2: ['מי מביא מזוודה של יהלומים לאזור תעשייה?', 'Who brings a case of diamonds to an industrial zone?'],
    c8_5_b3: ['מי שלא רוצה שישאלו אותו שאלות.', "Someone who doesn't want questions."],
    c8_5_b4: ['הדר, יואב ודולב יושבים בקיה שני רחובות מפה. אם זה מתפוצץ, הם נכנסים.', "Hadar, Yoav and Dolev are in the Kia two streets away. If it blows up, they come in."],
    c8_5_b5: ['נכנסים, לוקחים, יוצאים. בלי דרמות.', 'In, grab it, out. No drama.'],
    c8_5_b6: ['ארז, מתי בפעם האחרונה זה היה בלי דרמות?', 'Erez, when was the last time it went without drama?'],
    c8_o5: ['העסקה בחדרה', 'The deal in Hadera'], c8_o5a: ['לנסוע לחצר ברחוב המסגר', 'Drive to the yard on HaMasger street'], c8_o5b: ['להחזיק את החצר', 'Hold the yard'], c8_o5c: ['המזוודה נכנסה למוסך — אחריה', 'The case went into the garage — go after it'],
    c8_o5d: ['לסיים את זה בידיים', 'Finish it with your hands'], c8_o5e: ['לברוח מחדרה', 'Get out of Hadera'], c8_o5f: ['להתנער מהמשטרה בשדות', 'Lose the police in the fields'],
    c8_h_deal: ['1–6 או Tab מחליפים דמות · Q מחליף כתף · E מקים חבר', '1–6 or Tab switch character · Q switches shoulder · E revives a friend'], c8_h_dealT: ['הקשה על דמות למעלה מחליפה אותה · כפתור העזרה מקים חבר', 'Tap a portrait to switch character · the help button revives a friend'],
    c8_t_niro: ['הדר ויואב הצטרפו', 'Hadar and Yoav joined'], c8_t_dolev: ['דולב הצטרף', 'Dolev joined'], c8_u_garage: ['להיכנס למוסך', 'Enter the garage'], c8_m_case: ['המזוודה', 'The case'], c8_m_garage: ['המוסך', 'The garage'],
    c8_5_y1: ['פנו מקום! נכנסים!', 'Make room! Coming in!'], c8_5_h1: ['אמרתם בלי דרמות.', 'You said no drama.'], c8_5_g3: ['הוא רץ עם המזוודה! למוסך!', "He's running with the case! Into the garage!"], c8_5_n1: ['אחי, זה כמו בלוס אנג׳לס. רק עם ״אחי״.', "Bro, it's just like L.A. Only with \"bro\"."],
    c8_5_i1: ['מאחור! נכנסים מהרחוב!', 'Behind us! Coming in from the street!']
  });

  /* ============================================================================================ the yard on HaMasger street */
  const YARD = S.YARD8 = { at: [-7790, -6003], rot: 0.335, y0: 7.99, bounds: [-30.4, -29.1, 56.1, 11.9], gate: [-13.4, -16] };
  { const c = Math.cos(YARD.rot), s = Math.sin(YARD.rot); for (const lx of [-6, 8, 22, 36, 50]) for (const lz of [-22, -9, 4]) HIL.clear.push({ x: YARD.at[0] + lx * c + lz * s, z: YARD.at[1] - lx * s + lz * c, r: 11 }); }   // no trees where the yard's own things stand
  const TXC = {}, ctex = (S1, key, w, h, draw) => { let e = TXC[key]; if (!e) { e = TXC[key] = S1.tex(w, h, draw); e.c7 = false; } return e; };   // (kept between retries)
  const HE = '"Secular One","Heebo","Arial Hebrew",Arial,sans-serif';
  const concrete = S1 => ctex(S1, 'conc', 512, 512, (c, w, h) => {
    c.fillStyle = '#8b8780'; c.fillRect(0, 0, w, h); const R = Math.random; for (let i = 0; i < 9000; i++) { const g = 110 + R() * 60; c.fillStyle = `rgba(${g},${g - 3},${g - 9},0.16)`; c.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); }
    for (let i = 0; i < 16; i++) { const x = R() * w, y = R() * h, r = 14 + R() * 46; for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { const g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); g.addColorStop(0, i % 3 ? 'rgba(38,34,30,0.32)' : 'rgba(180,174,160,0.2)'); g.addColorStop(1, 'rgba(38,34,30,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } }
    c.strokeStyle = 'rgba(40,38,34,0.75)'; c.lineWidth = 2.4; c.strokeRect(0, 0, w, h); c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke(); c.strokeStyle = 'rgba(30,28,26,0.5)'; c.lineWidth = 1; for (let i = 0; i < 5; i++) { let x = R() * w, y = R() * h; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (R() - 0.5) * 60; y += (R() - 0.4) * 40; c.lineTo(x, y); } c.stroke(); }
    c.strokeStyle = 'rgba(20,20,20,0.22)'; c.lineWidth = 9; c.beginPath(); c.moveTo(60, 0); c.bezierCurveTo(90, 200, 40, 330, 60, h); c.moveTo(150, 0); c.bezierCurveTo(180, 200, 130, 330, 150, h); c.stroke(); });
  const sheet = (S1, col) => ctex(S1, 'sheet' + col, 256, 128, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { const g = c.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, 'rgba(0,0,0,0.42)'); g.addColorStop(0.3, 'rgba(255,255,255,0.12)'); g.addColorStop(0.6, 'rgba(255,255,255,0.02)'); g.addColorStop(1, 'rgba(0,0,0,0.3)'); c.fillStyle = g; c.fillRect(x, 0, 16, h); } for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(96,54,26,${0.1 + Math.random() * 0.3})`; const x = Math.random() * w; c.fillRect(x, h - 8 - Math.random() * 40, 2 + Math.random() * 5, 50); } c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, h * 0.48, w, 2); });
  const slats = S1 => ctex(S1, 'slats', 64, 256, (c, w, h) => { c.fillStyle = '#5d656d'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { const g = c.createLinearGradient(0, y, 0, y + 16); g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(0.5, 'rgba(0,0,0,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.5)'); c.fillStyle = g; c.fillRect(0, y, w, 16); } });
  const garSign = S1 => ctex(S1, 'gsign', 1024, 160, (c, w, h) => { c.fillStyle = '#f2f0ea'; c.fillRect(0, 0, w, h); c.fillStyle = '#c1272d'; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 14, w, 14); c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = '#16181c'; c.font = '900 84px ' + HE; c.fillText('מוסך', w * 0.82, h * 0.52); c.fillStyle = '#c1272d'; c.font = '700 50px ' + HE; c.fillText('פחחות · צבע · מכונאות', w * 0.36, h * 0.53); });
  S.LK9 = { ctex, concrete, sheet, slats, HE };
  function yardBuild(A) {
    const T = this.H.T; A.pad(-13.2, -29.1, 56.1, 11.95, concrete(this), 7, { color: 0xc9c5bc });
    // the street side: a sheet-metal fence, a gate that stands open
    const F = (z0, z1) => { const tx = sheet(this, '#6f8590'), m = this.mat(0xffffff, { map: tx, rough: 0.6, metal: 0.3 }), L = z1 - z0; A.box(-13.55, z0, -13.4, z1, { h: 2.25, mat: m, smat: 'metal', cover: 'high' }); const g = A.last.geometry.attributes.uv; for (let i = 0; i < g.count; i++) g.setX(i, g.getX(i) * L / 2.6); for (let z = z0; z <= z1 + 0.1; z += L / Math.max(1, Math.round(L / 3))) A.box(-13.68, z - 0.05, -13.55, z + 0.05, { h: 2.35, color: 0x3a3f44, ghost: true }); };
    F(-29.1, -21); F(-11.4, 11.9); A.box(-13.1, -29, -13.0, -21.2, { h: 2.0, color: 0x9aa0a6, smat: 'metal', see: true, shoot: true, ghost: true }); for (const z of [-21, -11.4]) A.box(-13.7, z - 0.14, -13.35, z + 0.14, { h: 2.6, color: 0x3a3f44, smat: 'metal' });
    // containers, pallets, barriers, scrap
    A.prop('container', 13.4, -24.4, PI / 2, { color: 0, len: 6 }, { cover: 'high' }); A.prop('container', 38.6, 0.4, 0, { color: 1, len: 12 }, { cover: 'high' }); A.prop('container', 48.6, -26.2, PI / 2, { color: 5, len: 12 }, { cover: 'high' }); A.prop('container', 47.6, -26.2, PI / 2, { color: 2, len: 6 }, { cover: 'high', y: 2.6 }); A.prop('container', 51.8, -8.6, 0, { color: 4, len: 6, open: 1 }, { cover: 'high' });
    for (const [x, z, r] of [[16.3, -14.6, 0], [15.9, -4.9, 0], [23.4, -17.6, PI / 2], [28.8, 2.4, 0], [35.2, -19.4, 0.05], [44.2, -3.4, PI / 2], [6.2, -21.6, 0]]) A.prop('barrier', x, z, r, { len: 3 }, { cover: 'low', smat: 'concrete' });
    for (const [x, z, n] of [[12.6, -9.8, 6], [21.2, 4.4, 7], [27.4, -25.8, 8], [40.6, -14.6, 6], [18.9, -26.9, 7]]) A.prop('pallets', x, z, 0.02, { n, seed: n + x | 0 }, { cover: 'low', smat: 'wood' });
    for (const [x, z, k] of [[19.4, -20.8, 1], [20.1, -21.4, 2], [36.2, 9.8, 0], [36.9, 9.2, 3], [11.2, -16.2, 4]]) A.prop('drum', x, z, x, { color: k }, { cover: 'low' });
    A.prop('dumpster', 12.6, 8.6, PI / 2, { color: 0 }, { cover: 'low' }); A.prop('tyres', 17.6, 10.6, 0, { n: 6 }, { cover: 'low', smat: 'wood' }); A.prop('tyres', 18.5, 11, 1, { n: 5, seed: 3 }, { cover: 'low', smat: 'wood' }); A.prop('tyres', 32.4, 10.8, 2, { n: 6, seed: 5 }, { cover: 'low', smat: 'wood' });
    A.car('il_hatch', '#7a2a22', 46.4, 7.2, 1.35, { wreck: true, seed: 8 }); A.car('il_sedan', '#8f949a', 51.6, 3.6, 1.75, { seed: 9, damage: 0.8 });
    // Castel's cars, the van the case came in, a lorry
    A.car('il_cross', '#0c0d10', 31.2, -14.2, -PI / 2 + 0.2, { seed: 21, lights: true }); A.van = A.car('il_van', '#e6e7e5', 32.4, -6.4, PI / 2, { seed: 22 }); A.car('il_sedan', '#0b0b0d', 28.6, -21.2, -PI / 2 - 0.3, { seed: 23, lights: true }); A.car('il_truck', '#c9ccd0', 44.8, -19.6, PI / 2 + 0.04, { seed: 24 });
    // the garage in the big shed: two roller doors, a sign, a lamp
    const dm = this.mat(0xffffff, { map: slats(this), rough: 0.5, metal: 0.4 }), gy = A.g(22.4, 11.8); A.box(20.3, 11.84, 24.5, 11.96, { h: 3.7, mat: dm, smat: 'metal', tag: 'door' }); A.door = A.last; A.doorY = A.door.position.y; A.box(26.2, 11.84, 30.4, 11.96, { h: 3.7, mat: dm, smat: 'metal' });
    this.box(4.3, 3.7, 0.06, 0x050506, 22.4, gy - 0.1, 12.02, { parent: A.root, shadow: false }); for (const x of [20.15, 24.65, 26.05, 30.55]) A.box(x - 0.14, 11.7, x + 0.14, 11.98, { h: 3.95, color: 0xb03a2e, ghost: true }); A.deco(10.9, 0.24, 0.3, 0xb03a2e, 25.4, 3.75, 11.84);
    this.pic(8.6, 1.35, garSign(this), 25.4, gy + 4.95, 11.8, { ry: PI, parent: A.root }); A.deco(8.8, 1.5, 0.08, 0x2a2c30, 25.4, 4.2, 11.9);
    // light: two poles in the yard, a lamp over the garage, one on the northern shed
    const pole = (x, z, dx) => { A.box(x - 0.09, z - 0.09, x + 0.09, z + 0.09, { h: 6.4, color: 0x54585c, smat: 'metal' }); A.deco(0.9, 0.12, 0.3, 0xfff2d8, x + dx, 6.3, z, { emissive: 0xffe2b0, glow: 2.4, power: true, shadow: false }); A.lampAt(x + dx * 1.4, 5.9, z, 0xffdcaa, 2.3, 30); };
    pole(9.4, -17.4, 0.5); pole(35.6, -10.2, -0.5); A.deco(1.2, 0.14, 0.24, 0xffffff, 22.4, 4.0, 11.6, { emissive: 0xe8f2ff, glow: 2.6, power: true, shadow: false }); A.lampAt(22.4, 3.6, 10.4, 0xdfeaff, 1.7, 20); A.deco(0.6, 0.16, 0.2, 0xfff2d8, 16, 4.6, -29.2, { emissive: 0xffd9a0, glow: 2, power: true, shadow: false }); A.lampAt(16, 4.3, -27.6, 0xffcf96, 1.4, 20); A.lampAt(-8, 4.4, -16, 0xffcf96, 1.1, 18);
  }
  S.yard8 = yardBuild;
  const C3 = (A, x, h, z) => [x, A.g(x, z) + h, z];

  /* ============================================================================================ the deal */
  def8('h_deal', 'il', { at: YARD.at, preset: 'night' }, function () {
    const run = this.run, F = this.save.flags, G = HGun, kas = S.kas8, again = !!F.deal, il = this.il8(), my = this.car8(il.car || 'corolla');
    const A = this.arena8(Object.assign({ preset: 'night', yMax: 14, build: yardBuild, active: 'gefen', peace: true, members: [{ id: 'gefen', x: 20.6, z: -9.4, h: PI / 2 }, { id: 'erez', x: 19.4, z: -11.7, h: PI / 2 }, { id: 'ido', x: 19.2, z: -7.0, h: PI / 2 }, { id: 'nehorai', x: 17.6, z: -9.6, h: PI / 2 }], onEvent: ev => event(ev), tick: dt => tick(dt) }, YARD)); if (!A) return; this.armUp(A);
    if (my && my.rig) { try { A.car(my.kind, null, -6.6, -23.6, PI / 2, { rig: my.rig }); } catch (e) { console.error(e); } }
    const ni = this.car8(this.night8().other), nr = ni && ni.rig; if (nr) { A.root.add(nr.group); this.props.push(nr); nr.group.visible = false; }
    try { for (const [k, x, z] of [['ammo', 14.4, -12], ['health', 14.2, -3.4], ['armor', 12.6, -7.6], ['ammo', 34.4, -23.6], ['health', 41.2, 8.8], ['ammo', 24.6, 6.2]]) G.pickup(k, x, A.g(x, z), z); for (const [x, z] of [[25.8, -23.4], [37, -8.2], [30.6, 6.6], [42.6, -10.8]]) G.barrel(x, A.g(x, z), z); } catch (e) { console.error(e); }
    // his men, standing round: the story's own people until the shooting starts
    const MEN = [['kasman3', 24.3, -9.3, -PI / 2, 'crossed'], ['kasman0', 25.7, -12.0, -PI / 2 + 0.2, 'guard'], ['kasman4', 26.1, -7.0, -PI / 2 - 0.2, 'idle'], ['kasman5', 28.6, -9.7, -PI / 2, 'carryBag'], ['kasman1', 29.2, -16.6, -PI / 2 + 0.5, 'smoke'], ['kasman7', 34.4, -11.6, -PI / 2, 'guard']];
    const men = MEN.map(([id, x, z, h, p]) => { const r = this.put(id, x, A.g(x, z), z, h, p); return { id, r, x, z, h }; }), bag = men[3]; const cs = this.case8(0, 0, 0, 0, 0, { parent: null }); let held = null; if (bag.r) { cs.scale.setScalar(0.92); held = this.hold8('kasman5', cs, { up: -0.2, out: 0.02 }); }
    this.sceneTick = dt => { this.rigsTick(dt); if (this.heldTick8) this.heldTick8(); };
    let ph = 0, bT = 0, lastT = 0, cine = false, nJ = null, use = null, joined = false, run2 = 0, doorK = 0, w = 0; const tags = [];
    const wave = (list, tag, o) => { tags.push(tag); G.wave(list.map(k => (typeof k === 'string' ? kas(k, k === 'heavy' ? { solo: true } : null) : kas(k[0], { x: k[1], z: k[2], h: -PI / 2 }))), Object.assign({ tag }, o)); };
    const STR = [[-20, -26], [-20, 4], [-17.5, -28]], EAST = [[54.6, 10.6], [36, -28], [55, -18]];
    const ob = (L, at, r) => A.obj('c8_o5', L, at, r || 2.2), left = tag => { try { return G.count(tag); } catch (e) { return 0; } };
    const fight = () => {
      if (run !== this.run || ph) return; ph = 1; bT = 0; cine = false; F.deal = 1; this.persist(); this.skipFn = null; this.cutLines(); this.arenaCine(false); this.sceneTick = dt => { this.rigsTick(dt); if (this.heldTick8) this.heldTick8(); };
      for (const m of men) if (m.r && m !== bag) m.r.group.visible = false; if (bag.r) { bag.r.group.position.set(35.4, A.g(35.4, -3.4), -3.4); bag.r.group.rotation.y = 0; bag.r.c7.pose = 'cower'; bag.r.c7.k = 1; }
      G.peace(false); G.alert(null); this.music('st_fight', 1); this.amb8(0.3, { night: 1 }); this.fightHelp(); this.tip7('c8_h_deal', 10); ob(['c8_o5b']);
      wave([['cover', 25.9, -12.4], ['cover', 26.6, -6.6], ['cover', 29.4, -17], ['rush', 34.4, -11.6], ['cover', 33.8, -20.6]], 'w1', { delay: 0.1, gap: 0.02 }); this.lines([6, ['nehorai', 'c8_5_n1', { bark: true }]]);
    };
    // Yoav and Hadar come in from the street with the Kia
    const arrive = () => {
      if (joined || run !== this.run) return; joined = true; const off = () => { if (run !== this.run || this.A !== A) return; this.sfx('carDoorThunk'); A.sp.box(-4.6, -17.4, 0.1, -15.4, { y0: A.g(-2.2, -16.4) - 0.3, h: 1.8, cover: 'low', mat: 'metal' }); for (const [id, x, z] of [['yoav', -2.4, -18.6], ['hadar', -2.4, -14.2]]) { try { const m = G.addMember({ id, x, z, y: A.g(x, z), h: PI / 2 }); if (m && this.carArmor) { /* the kit's vests are the crew's */ } } catch (e) { console.error(e); } } this.armUp(A); this.toast('c8_t_niro', '#7dffb0'); this.sfx('checkpoint'); this.say('hadar', 'c8_5_h1', { bark: true }); };
      this.say('yoav', 'c8_5_y1', { radio: true }); this.sfx('horn', { vol: 0.5 }); if (!nr) { off(); return; } nr.group.visible = true; nr.group.rotation.y = 0; try { nr.setLights(true); } catch (e) {} nJ = this.roll9(A, nr, [[-19.9, 46], [-19.8, 2], [-19.2, -8], [-16.6, -14], [-12, -16.2], [-2.2, -16.4]], 13, off);
    };
    // the man with the case runs for the garage; the door comes up for him and stops half-way down behind him
    const runner = () => { if (run2 || !bag.r) return; run2 = 1; this.say('gefen', 'c8_5_g3'); const P = [[35.4, 3.6], [33.6, 7.4], [24.4, 9.6], [22.4, 12.8]]; bag.r.c7.pose = 'run'; bag.r.c7.k = 1; const J = this.roll9(A, { group: bag.r.group, wheels: [] }, [[35.4, -3.4]].concat(P), 5.4, () => { bag.r.group.visible = false; run2 = 3; this.sfx('metalGroan', { vol: 0.5 }); }); A.runJ = J; };
    const toGarage = () => { if (ph >= 4) return; ph = 4; bT = 0; ob(['c8_o5b', 'c8_o5c'], [22.4, A.g(22.4, 10.6) + 0.6, 10.6], 2.6); this.sfx('checkpoint'); use = G.use({ x: 22.4, z: 10.4, r: 2.6, label: t('c8_u_garage'), hold: this.T.fast ? 0.2 : 0.6, once: true, bot: true, onUse: () => out() }); };
    const out = () => { if (ph >= 5) return; ph = 5; this.winFn = null; this.labelsOff(); this.sfx('metalGroan'); F.deal = 0; this.cut(() => this.go('h_garage'), 0.5); };
    const event = ev => { if (ev.type === 'down' && ev.id) this.say(ev.id === 'gefen' ? 'erez' : 'gefen', 'c7_3_g5', { bark: true }); };
    const tick = dt => {
      if (nJ) nJ.tick(dt); if (A.runJ) A.runJ.tick(dt); { const want = run2 === 1 ? 2.7 : run2 === 3 ? 1.0 : 0; if (Math.abs(want - doorK) > 0.005) { doorK += clamp(want - doorK, -1.5 * dt, 2.4 * dt); A.door.position.y = A.doorY + doorK; } }
      if (cine || ph === 0 || ph >= 5 || this.failing) return; bT += dt; this.soft8(dt, A, true);
      if (ph === 1 && ((bT > 7 && left('w1') <= 1) || bT > (this.T.fast ? 6 : 34))) { ph = 2; bT = 0; wave(['rush', 'flank', 'cover'], 'w2', { from: STR, delay: 0.6, gap: 0.9 }); wave(['cover', 'cover'], 'w2', { from: EAST, delay: 2.4, gap: 1.2 }); this.say('ido', 'c8_5_i1'); this.at(this.k(6), () => { if (run === this.run) arrive(); }); }
      if (ph === 2 && ((bT > 14 && joined && left('w1') + left('w2') <= 1) || bT > (this.T.fast ? 8 : 60))) { ph = 3; bT = 0; if (!joined) arrive(); runner(); wave(['heavy', 'cover', 'flank'], 'w3', { from: EAST, delay: 1.2, gap: 1.1 }); wave(['rush', 'cover'], 'w3', { from: STR, delay: 4, gap: 1.4 }); }
      if (ph === 3 && bT > 9 && run2 === 3 && left('w1') + left('w2') + left('w3') === 0) toGarage();
      if (this.T.bot && ph < 4 && bT > (this.T.fast ? 5 : 16)) { try { for (const e of G.actors()) if (e.team !== 0) e.kill(null); } catch (e) {} }
      if (ph === 4 && this.T.bot && bT > 5) out();
      const p = bag.r && bag.r.group.visible ? bag.r.group.position : null; this.label(0, p ? this.toScreen(p.x, p.y + 2.1, p.z) : ph === 4 ? this.toScreen(22.4, A.g(22.4, 11) + 2.6, 11.4) : null, t(p ? 'c8_m_case' : 'c8_m_garage'), p ? '#ffc94a' : '#7dffb0');
      // the last one of a wave does not get to hide for ever
      let L = []; try { for (const k of tags) L = L.concat(G.actors(k).filter(e => e.alive)); } catch (e) {} if (L.length === 1) { lastT += dt; const e = L[0]; this.label(2, this.toScreen(e.x, e.y + 2.3, e.z), '◆', '#ff5a4a'); if (lastT > (this.T.fast ? 4 : 26)) { lastT = 0; try { e.kill(null); } catch (er) {} } } else { lastT = 0; this.label(2, null); }
    };
    this.winFn = () => { try { for (const e of G.actors()) if (e.team !== 0) e.kill(null); } catch (e) {} if (ph === 0) fight(); out(); };
    this.test = { G, A, fight, arrive, runner, toGarage, out, men, get ph() { return ph; } }; this.info = () => ({ ph, bT: +bT.toFixed(1), foes: left(), joined, run2, n: G.members().length, c: A.cur() ? [Math.round(A.cur().x), Math.round(A.cur().z)] : null });
    this.amb8(0.3, { night: 1 }); this.fadeIn(0.7); if (again) { this.music('st_tense', 1); fight(); return; }
    const stand = { gefen: 'idle', erez: 'crossed', ido: 'idle', nehorai: 'guard' }; let pt = 0; cine = true; this.arenaCine(true, dt => { pt += dt; for (const m of G.members()) { const r = m.actor && m.actor.rig; if (r && stand[m.id]) { try { r.setPose(stand[m.id], pt, 1); } catch (e) {} } } }); this.music('st_tense', 0.8); this.skipFn = () => { this.cutLines(); fight(); };
    this.cam(C3(A, 2, 5.4, -25), C3(A, 24, 1.2, -10), 46); this.camTo(C3(A, 9, 3.4, -20), C3(A, 25, 1.2, -9), 40, 5.5);
    this.lines([3.2, () => { if (men[0].r) men[0].r.c7.pose = 'talk'; this.cam(C3(A, 21.6, 1.75, -8.2), C3(A, 24.3, 1.5, -9.3), 34); this.camTo(C3(A, 21.9, 1.75, -8.5), C3(A, 24.3, 1.52, -9.3), 30, 5); }, ['thug', 'c8_5_t1'],
      () => { stand.gefen = 'talk'; this.cam(C3(A, 23.5, 1.62, -8.1), C3(A, 20.6, 1.5, -9.5), 36); this.camTo(C3(A, 23.2, 1.62, -8.3), C3(A, 20.6, 1.52, -9.5), 32, 5); }, ['gefen', 'c8_5_g1'],
      () => { stand.gefen = 'idle'; if (men[0].r) men[0].r.c7.pose = 'crossed'; this.cam(C3(A, 22.1, 1.6, -9.9), C3(A, 24.3, 1.58, -9.3), 27); }, ['thug', 'c8_5_t2'], 0.3, () => { this.cam(C3(A, 17.4, 2.5, -13.4), C3(A, 25, 1.1, -8.6), 48); this.sfx('gunPistol'); for (const m of men) if (m.r && m !== bag) m.r.c7.pose = 'aim'; }, 0.7, fight]);
  });
})();
