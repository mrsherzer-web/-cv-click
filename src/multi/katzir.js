/* Chapter 4: the Katzir world (terrain, village, sky). PLACEHOLDER with the real API: the world agent replaces the
   contents, keeping MKatzir.build(ctx, opts) -> world and every field documented in MULTI_SPEC.md section B. */
const MKatzir = {
  build(ctx, opts) {
    const T = ctx.T, H = ctx.H, g = new T.Group(); ctx.scene.add(g);
    const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const height = (x, z) => 9 * ss(-15, 45, z) + Math.sin(x * 0.05) * 0.6 * ss(-15, 45, z); // hilltop plateau in the south (+z), village down north
    const geo = new T.PlaneGeometry(320, 320, 64, 64); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i))); geo.computeVertexNormals();
    g.add(new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0x9a8560, roughness: 1 })));
    g.add(new T.HemisphereLight(0xcfe4ff, 0x8a7a55, 0.9)); const sun = new T.DirectionalLight(0xfff1d6, 1.6); sun.position.set(60, 90, 40); g.add(sun);
    ctx.scene.background = new T.Color(0xbcd4e6); ctx.scene.fog = new T.Fog(0xbcd4e6, 120, 520);
    const houses = [], wall = new T.MeshStandardMaterial({ color: 0xe9dcc2, roughness: 0.9 }), roof = new T.MeshStandardMaterial({ color: 0xb5553a, roughness: 0.8 });
    [[-40, -45], [-14, -52], [14, -48], [40, -55], [-28, -78], [26, -80]].forEach(([x, z], id) => {
      const y = height(x, z), m = new T.Mesh(new T.BoxGeometry(10, 5, 8), wall); m.position.set(x, y + 2.5, z); g.add(m);
      const r = new T.Mesh(new T.ConeGeometry(8, 3, 4), roof); r.position.set(x, y + 6.5, z); r.rotation.y = Math.PI / 4; g.add(r);
      const h = { id, x, z, y: y + 3, r: 6, hp: 100, maxHp: 100, state: 'ok', group: m };
      h.ent = ctx.add({ team: 'town', kind: 'house', keep: true, x, y: y + 3, z, r: 6, hp: 100, house: h, onKill() { h.state = 'ruined'; m.scale.y = 0.35; r.visible = false; } });
      houses.push(h);
    });
    H.linearize(g);
    const SIZE = 150;
    const world = ctx.world = {
      group: g, size: SIZE, height,
      solid(x, z, r) { let hit = false; x = Math.max(-SIZE + r, Math.min(SIZE - r, x)); z = Math.max(-SIZE + r, Math.min(SIZE - r, z)); for (const h of houses) { const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz), m = 6 + r; if (d < m) { hit = true; const k = m / (d || 1); x = h.x + dx * k; z = h.z + dz * k; } } return { x, z, hit }; },
      rayGround(ox, oy, oz, dx, dy, dz, maxD) { for (let t = 0; t <= maxD; t += 0.75) { if (oy + dy * t <= height(ox + dx * t, oz + dz * t)) return t; } return -1; },
      rayBlock(ox, oy, oz, tx, ty, tz) { const d = Math.hypot(tx - ox, ty - oy, tz - oz) || 1; const t = this.rayGround(ox, oy, oz, (tx - ox) / d, (ty - oy) / d, (tz - oz) / d, d - 0.5); return t >= 0; },
      points: {
        roadStart: { x: -60, z: -110, h: 0.5 }, roadPortal: { x: -20, z: -60 }, hilltop: { x: 0, z: 62, h: Math.PI }, titanLand: { x: 3, z: 58 },
        village: { x: 0, z: -60 }, mothership: { x: 0, y: 130, z: -120 },
        alliesPortals: [-20, -12, -4, 4, 12, 20].map((x, i) => ({ x, z: 48, h: Math.PI })),
        heroLine: { cam: { x: 0, y: 11.5, z: 52, lx: 0, ly: 10.2, lz: 62, fov: 45 }, spots: [-6, -4, -2, 0, 2, 4, 6].map(x => ({ x, z: 62, h: Math.PI })) },
      },
      houses, townHp() { let a = 0, b = 0; for (const h of houses) { a += Math.max(0, h.ent.hp); b += h.maxHp; } return b ? a / b : 1; },
      setTime(preset, k) {}, update(dt) {},
      dispose() { g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); if (g.parent) g.parent.remove(g); },
    };
    return world;
  },
  stop() {},
};
window.MKatzir = MKatzir;
