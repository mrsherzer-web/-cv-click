/* HHD4 (window.HHD4): chapter 3, mission 4 "LOS ANGELES": the HD aircraft. The NESHER gunship's hull is swapped for a
   generated, PBR-textured airframe (assets/m4/nesher.glb: an original matte dark-olive gunship, no markings), the way
   HHD (hd.js) swaps in the NOX of mission 3. Everything else of the HFly rig stays the game's own: rotors, guns, lamps,
   anchors, seats, the cockpit (panel, sticks, seats, the canopy frame) and the doors' motion.

   API
   HHD4.load(H) -> Promise<bool>  lazy and idempotent (one promise while in flight; a failed load is tried again by the next
                                  call); injects vendor/three-ext.js when GLTFLoader is missing; never throws or rejects.
                                  On the low tier (H.q 'low') it downloads nothing and resolves false.
                                  On med (phones) it keeps the colour map at 1024 px and the roughness map at 512 px and
                                  drops the normal and glass maps (only the LOD with a plain material is drawn there).
                                  HHD4.ready / HHD4.failed / HHD4.loading. HHD4.has('nesher').
   HHD4.dress(kind, rig, { q, force }) -> bool   dresses a rig built by HFly.heli(kind): only 'nesher' (a real rig, not the
                                  stand-in). Quality: 'high' = the 50 k triangle hull + glass + normal-mapped PBR, beyond 70 m
                                  the 10 k LOD; 'med' (phones) = the 4 k triangle lod2 (else the LOD) with a plain PBR material (no normal map); 'low' =
                                  not dressed (the procedural hull is cheaper) unless force. Returns false (and changes
                                  nothing) when the asset is not loaded: the rig keeps today's look.
     What it does to the rig: rig.hd = { group, on, tier, lod, setOn(on), setLod(on) }. While the camera is outside the cabin
     the HD hull shows, the procedural body draws only its cabin / cockpit interior (the same mesh with an index subset: the
     floor, seats, panel housing, bench, gun posts), the procedural glass and the livery decal hide, and each sliding door
     shows the HD door panel (a child of the procedural door mesh, whose own material is swapped for an invisible one), so
     rig.setDoor works as before. With the camera inside the cabin (the cockpit view, the gunner seat, a cabin film shot) or
     st.cockpit the rig is exactly today's procedural NESHER. rig.update, setDamage and dispose are wrapped (damage darkens and
     soots the HD paint; dispose frees what dress made and gives the rig its own parts back). No other field changes.
   HHD4.setEnv(texture) re-points the env map of every live HD material (like HHD.setEnv); null = follow scene.environment.
   HHD4.q  the quality the next dress() uses when opts.q is missing (load() reads H.q).
   Conventions: rig space of HFly (+z nose, +x left, origin on the ground between the skids). Materials are linear already
   (userData.lin = true). The cabin clip uses a copy of fly.js's NES_TAB (the hull stations); keep them in step.
*/
(function () {
  'use strict';
  const HHD4 = { ready: false, failed: false, loading: false, base: '', q: 'high', live: new Set(), _p: null, _a: null, env: null };
  window.HHD4 = HHD4;
  let T = null;
  function inject(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = () => res(); s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s); }); }
  function gltf(url) { return new Promise((res, rej) => new T.GLTFLoader().load(url, res, undefined, rej)); }
  HHD4.has = (n) => n === 'nesher' && !!HHD4._a;

  HHD4.load = function (H) {
    if (HHD4._p && (HHD4.loading || HHD4._a)) return HHD4._p;
    HHD4.loading = true;
    HHD4._p = (async () => {
      try {
        T = (H && H.T) || window.THREE; if (!T) throw new Error('no THREE');
        HHD4.q = (H && H.q) || HHD4.q; if (H) HHD4.H = H;
        if (HHD4.q === 'low') { HHD4.loading = false; return false; } // low never dresses the rig: do not download the hull
        if (!T.GLTFLoader) {
          const hh = window.HHD; if (hh && hh._inj) { try { await hh._inj; } catch (e) { /* injected below */ } }
          if (!T.GLTFLoader) { if (!HHD4._inj) HHD4._inj = inject(HHD4.base + 'vendor/three-ext.js').catch((e) => { HHD4._inj = null; throw e; }); await HHD4._inj; }
        }
        const g = await gltf(HHD4.base + 'assets/m4/nesher.glb');
        prep(g);
        HHD4.ready = true; HHD4.failed = false;
      } catch (e) { console.warn('HHD4.load: no HD NESHER, the procedural one flies', e && e.message ? e.message : e); HHD4.ready = false; HHD4.failed = true; HHD4._a = null; }
      HHD4.loading = false;
      return HHD4.ready;
    })();
    return HHD4._p;
  };

  // the GLB: nodes shell, glass, doorL, doorR (high) and lod_shell, lod_doorL, lod_doorR, lod2_shell (phones, optional: the
  // lod_shell vertices with a 4 k triangle index list); materials hull (base, normal, orm)
  // and glass (base + the glass alpha in the occlusion slot)
  function prep(g) {
    const A = { geo: {}, tex: {}, xf: {} };
    g.scene.updateMatrixWorld(true);
    let hull = null, glass = null;
    g.scene.traverse((o) => { if (!o.isMesh) return; A.geo[o.name] = o.geometry; A.xf[o.name] = o.matrixWorld.clone(); /* the quantized meshes carry their dequantize transform */ if (o.material.name === 'glass') glass = o.material; else hull = o.material; });
    for (const k of ['shell', 'doorL', 'doorR', 'lod_shell', 'lod_doorL', 'lod_doorR']) if (!A.geo[k]) throw new Error('nesher.glb: no ' + k);
    A.tex.map = hull.map; A.tex.nrm = hull.normalMap; A.tex.orm = hull.roughnessMap || hull.metalnessMap; A.tex.alpha = glass ? glass.aoMap : null;
    for (const k in A.geo) { const ge = A.geo[k]; ge.computeBoundingSphere(); ge.computeBoundingBox(); }
    // phones (med) draw only the LOD with a plain material: half-size colour and roughness maps, no normal / glass maps kept
    if (HHD4.q !== 'high') { shrink(A.tex.map, 1024); shrink(A.tex.orm, 512); for (const k of ['nrm', 'alpha']) { const t = A.tex[k]; if (t) { try { if (t.image && t.image.close) t.image.close(); t.dispose(); } catch (e) { /* gone */ } A.tex[k] = null; } } }
    HHD4._a = A;
  }
  function shrink(tex, max) {
    const im = tex && tex.image, w = im && im.width, h = im && im.height; if (!w || !h || Math.max(w, h) <= max) return;
    try {
      const k = max / Math.max(w, h), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); if (im.close) im.close(); tex.image = c; tex.needsUpdate = true;
    } catch (e) { /* keeps the full-size map */ }
  }
  function mats(tier) {
    const A = HHD4._a, hi = tier === 'hi';
    const hull = new T.MeshStandardMaterial({ map: A.tex.map, normalMap: hi ? A.tex.nrm : null, roughnessMap: A.tex.orm, metalnessMap: A.tex.orm, roughness: 1, metalness: 1, envMapIntensity: 0.9, side: T.DoubleSide }); // two-sided: the far wall shows through the door openings
    if (hi) hull.normalScale.set(1, -1); // as GLTFLoader sets it for glTF normal maps in r128
    hull.name = 'hd4-hull'; hull.userData.lin = true;
    let glass = null;
    if (hi && A.geo.glass && A.tex.alpha) { glass = new T.MeshStandardMaterial({ map: A.tex.map, alphaMap: A.tex.alpha, roughness: 0.08, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: 0.8 }); glass.name = 'hd4-glass'; glass.userData.lin = true; }
    for (const m of [hull, glass]) if (m) { if (HHD4.env) m.envMap = HHD4.env; HHD4.live.add(m); }
    return { hull, glass };
  }
  HHD4.setEnv = function (tex) { HHD4.env = tex || null; for (const m of HHD4.live) if (m && m.isMaterial) { m.envMap = tex || null; m.needsUpdate = true; } };

  // ---- the cabin interior: an index subset of the procedural body (triangles strictly inside the hull's inner section)
  const NES_TAB = [[4.6, 0.16, 1.1, 1.46, 1], [4.35, 0.55, 0.86, 1.78, 0.9], [3.9, 0.9, 0.72, 2.16, 0.75], [3.3, 1.1, 0.66, 2.5, 0.6], [2.6, 1.2, 0.64, 2.7, 0.5], [1.45, 1.22, 0.64, 2.75, 0.45],
    [-0.95, 1.22, 0.64, 2.75, 0.45], [-2.4, 1.18, 0.68, 2.72, 0.5], [-3.2, 0.95, 0.95, 2.66, 0.6], [-4.0, 0.6, 1.45, 2.58, 0.8], [-4.8, 0.4, 1.78, 2.52, 1], [-8.1, 0.2, 2.22, 2.62, 1], [-8.6, 0.06, 2.38, 2.56, 1]];
  function stAt(z) { const t = NES_TAB; for (let i = 0; i < t.length - 1; i++) { const a = t[i], b = t[i + 1]; if (z <= a[0] && z >= b[0]) { const k = (a[0] - z) / ((a[0] - b[0]) || 1); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k, a[4] + (b[4] - a[4]) * k]; } } return null; }
  function inside(x, y, z) {
    if (z > 3.6 || z < -2.42) return false; const s = stAt(z); if (!s) return false;
    const w = s[0] - 0.07, cy = (s[1] + s[2]) / 2, hh = (s[2] - s[1]) / 2 - 0.07; if (w <= 0 || hh <= 0) return false;
    const e = 2 / s[3]; return Math.pow(Math.abs(x) / w, e) + Math.pow(Math.abs(y - cy) / hh, e) < 1;
  }
  function cabinGeo(src) {
    const P = src.attributes.position.array, I = src.index ? src.index.array : null; if (!I) return null;
    const out = [];
    for (let t = 0; t < I.length; t += 3) { let ok = true; for (let c = 0; c < 3 && ok; c++) { const v = I[t + c] * 3; ok = inside(P[v], P[v + 1], P[v + 2]); } if (ok) out.push(I[t], I[t + 1], I[t + 2]); }
    const g = new T.BufferGeometry(); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]);
    g.setIndex(new T.BufferAttribute(I instanceof Uint32Array ? new Uint32Array(out) : new Uint16Array(out), 1)); g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }

  // ---- dress
  let INVIS = null;
  const BOX = { x: 1.34, y0: 0.45, y1: 3.05, z0: -2.7, z1: 4.95 }; // the camera inside this box (rig space) = a cabin view
  HHD4.dress = function (kind, rig, o) {
    o = o || {};
    try {
      if (kind !== 'nesher' || !rig || rig.standIn || !rig.body || !rig.doors || !rig.doors.L || !rig.doors.R || !rig.group || rig.hd) return false;
      if (!HHD4.ready || !HHD4._a) return false;
      T = T || window.THREE;
      const q = o.q || HHD4.q || 'high'; if (q === 'low' && !o.force) return false;
      const A = HHD4._a, tier = q === 'high' ? 'hi' : 'lo', M = mats(tier), Mlo = tier === 'hi' ? mats('lo') : M;
      if (!INVIS) { INVIS = new T.MeshBasicMaterial(); INVIS.visible = false; }
      const body = rig.body, geo0 = body.geometry, cab = cabinGeo(geo0); if (!cab) return false;
      const group = new T.Group(); group.name = 'hd4'; rig.group.add(group);
      const mk = (geoName, mat, parent) => { const m = new T.Mesh(A.geo[geoName], mat); A.xf[geoName].decompose(m.position, m.quaternion, m.scale); m.name = 'hd4-' + geoName; m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
      const shell = mk(tier === 'hi' ? 'shell' : A.geo.lod2_shell ? 'lod2_shell' : 'lod_shell', M.hull, group); // phones: the 4 k LOD
      const glass = M.glass ? mk('glass', M.glass, group) : null; if (glass) { glass.castShadow = false; glass.renderOrder = 5; }
      const doorM = {}, doorMat0 = {};
      for (const s of ['L', 'R']) { const d = rig.doors[s]; doorMat0[s] = d.material; doorM[s] = mk(tier === 'hi' ? 'door' + s : 'lod_door' + s, M.hull, d); doorM[s].castShadow = false; }
      // the procedural parts the HD hull replaces
      const swapped = [rig.glass, rig.livery].filter(Boolean), vis0 = swapped.map(m => m.visible);
      const hd = rig.hd = { group, on: false, tier, lod: false, shell, glass, doors: doorM, mats: M };
      hd.setOn = function (on) {
        on = !!on; if (on === hd.on) return; hd.on = on;
        group.visible = on; body.geometry = on ? cab : geo0;
        swapped.forEach((m, i) => { m.visible = on ? false : vis0[i]; });
        for (const s of ['L', 'R']) { rig.doors[s].material = on ? INVIS : doorMat0[s]; doorM[s].visible = on; }
      };
      hd.setLod = function (lod) {
        lod = !!lod; if (tier !== 'hi' || lod === hd.lod) return; hd.lod = lod;
        shell.geometry = A.geo[lod ? 'lod_shell' : 'shell']; A.xf[lod ? 'lod_shell' : 'shell'].decompose(shell.position, shell.quaternion, shell.scale); shell.material = lod ? Mlo.hull : M.hull; if (glass) glass.visible = !lod;
        for (const s of ['L', 'R']) { doorM[s].geometry = A.geo[lod ? 'lod_door' + s : 'door' + s]; A.xf[lod ? 'lod_door' + s : 'door' + s].decompose(doorM[s].position, doorM[s].quaternion, doorM[s].scale); doorM[s].material = lod ? Mlo.hull : M.hull; }
      };
      group.visible = false; hd.setOn(true);
      // damage: the paint darkens and goes sooty (the smoke and fire stay HFly's)
      const setDamage0 = rig.setDamage, base = [];
      for (const m of new Set([M.hull, Mlo.hull])) base.push([m, m.color.clone()]);
      rig.setDamage = function (k) { setDamage0.call(rig, k); const d = Math.max(0, Math.min(1, rig.damage || 0)); for (const [m, c] of base) { m.color.copy(c).multiplyScalar(1 - 0.5 * d); m.color.b *= 1 - 0.12 * d; } };
      if (rig.damage) rig.setDamage(rig.damage);
      // camera: inside the cabin = today's procedural rig; far away (high) = the LOD
      const update0 = rig.update, v = new T.Vector3(), inv = new T.Matrix4();
      rig.update = function (dt, st) {
        try {
          const cam = (st && st.cam) || (HHD4.H && HHD4.H.camera) || null;
          if (st && st.cockpit) hd.setOn(false);
          else if (cam) {
            rig.group.updateMatrixWorld(); inv.copy(rig.group.matrixWorld).invert(); v.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv);
            const inCab = Math.abs(v.x) < BOX.x && v.y > BOX.y0 && v.y < BOX.y1 && v.z > BOX.z0 && v.z < BOX.z1;
            hd.setOn(!inCab); if (!inCab) hd.setLod(v.length() * (rig.group.scale.x || 1) > 70);
          } else hd.setOn(true);
        } catch (e) { /* the rig keeps its last state */ }
        return update0.call(rig, dt, st);
      };
      const dispose0 = rig.dispose;
      rig.dispose = function () {
        try { hd.setOn(false); if (group.parent) group.parent.remove(group); for (const s of ['L', 'R']) if (doorM[s].parent) doorM[s].parent.remove(doorM[s]); for (const m of new Set([M.hull, M.glass, Mlo.hull])) if (m) { HHD4.live.delete(m); m.dispose(); } } catch (e) { /* freed below */ }
        rig.update = update0; rig.setDamage = setDamage0; rig.dispose = dispose0; rig.hd = null;
        const r = dispose0.call(rig); try { cab.dispose(); } catch (e) { /* already gone */ } return r; // after the body: cab shares its attributes
      };
      rig.tris = (rig.tris || 0) + ((shell.geometry.index.count / 3) | 0);
      return true;
    } catch (e) { console.warn('HHD4.dress', e); return false; }
  };
})();
