/* Chapter 3, mission 3 "GEFEN" — section D: Ocean Drive at golden hour (the video's world) + the news helicopter.
   Contract: GEFEN_SPEC.md section D. Everything here is built only for Heist.opts.story === 'crew3' (or { force: true }).

   API
   HBeach.world(HWorld)       called by HWorld.build (crew3 only, world.js hook) while the loading screen is up: the static
                              set — block (7,1) = the video's first shot (three art-deco buildings: the BELLAMAR hotel with its
                              neon fin, the CAFÉ BELLAMAR terrace with umbrellas, tables, candles and lamps; the MARISOL corner
                              with its gelateria; the ATLÁNTICO corner bar), interior-mapped windows (rooms with depth, curtains,
                              lamps), street-level dressing of every deco front along Ocean Drive (awnings, shop windows,
                              eyebrow ledges, neon blades, café tables), the beach side (promenade, coral-stone wall, lifeguard
                              towers, volleyball court, umbrellas + loungers, bike dock, benches, bins), and the city's palms
                              swapped for a detailed palm (bark, boots, V-folded pinnate fronds, coconuts, wind sway).
   HBeach.build(H, opts?)     -> true. Idempotent. The living part: the crowd (café diners, waiters, strollers, couples, chatting
                              groups, joggers, people on the sand, a volleyball game), registered in H.mods (update runs every
                              frame). Builds the static set too if world() did not run (a lab), opts.force skips the crew3 gate.
   HBeach.clear() / stop()    removes everything this module added (crowd, cops, helicopter, PiP; the static set goes with the
                              scene) and restores what it touched. Heist.stop() may call stop().
   HBeach.update(dt)          per frame (also driven through H.mods; a second call in the same frame is ignored).
   HBeach.start = {x, z, h}   Gefen's spot (west curb, in front of the café); HBeach.carSpot = {x, z, h} the NOX at the kerb.
   HBeach.shots               suggested camera setups {x,y,z,lx,ly,lz,fov}: opening (the video's first shot), cafe, boxin, beach,
                              sunset.
   HBeach.boxIn(car, { onDone, cops: true })   the video's moment: two cruisers (sirens) slide in and box the NOX in (one
                              across the front, one at the side), cops jump out and aim; they become HAI police in 'block' mode
                              (they give chase when the player gets past them). Returns { cars, cops, done }.
   HBeach.roadblock(x, z, h, opts) -> { cars, cops, remove() }: two cruisers in a V across the road facing heading h,
                              barriers, flares, aiming cops.
   HBeach.heliTarget(obj, { keepWanted = true, pip = true })   the CHANNEL 99 news helicopter: spawns out of view and follows
                              obj (a vehicle / player / Object3D / {x,z}) at 60–90 m with slow orbits; null sends it away.
   HBeach.heli                { group, x, y, z, active, spotting, sees(x, z) -> bool (3D line of sight past buildings; covered
                              places break it) }. keepWanted: while it sees the target, HAI.lastSeen is refreshed (the cops
                              keep the stars).
   HBeach.addCover(x0, z0, x1, z1) -> id   a covered area (pergola, carport, tunnel): the helicopter cannot see into it;
                              HBeach.removeCover(id). HBeach.heliSees(x, z) works before the helicopter exists (null-safe).
   HBeach.pip(on)             the live picture-in-picture of the helicopter's broadcast (a second camera at low res, framed
                              with CHANNEL 99 graphics in the HUD); off on 'low'. HBeach.rotorSound hook: HAudio.heli(level,
                              pan, pitch) if present, else HAudio.sfx('heliLoop', {level, pan, pitch}) when that name exists.
   HBeach.scatter(x, z, r)    the people near (x, z) flee / duck / film (also automatic when a car comes at them).
   Everything is invented: names, brands, signs. */
Object.assign(I18N.he, {
  bc_live: 'שידור חי', bc_ch: 'ערוץ 99', bc_chase: 'מרדף משטרתי · אושן דרייב', bc_chase2: 'מסוק החדשות מעל החוף', bc_lost: 'אבד קשר עין',
});
Object.assign(I18N.en, {
  bc_live: 'LIVE', bc_ch: 'CHANNEL 99', bc_chase: 'POLICE CHASE · OCEAN DRIVE', bc_chase2: 'NEWS CHOPPER OVER THE BEACH', bc_lost: 'VISUAL LOST',
});

const HBeach = {
  built: false, worldBuilt: false, H: null, T: null, scene: null, q: 'high', time: 0, _lastT: -1,
  start: { x: 271.7, z: -176.2, h: Math.PI },   // Gefen faces south down the boulevard (the video's first shot)
  carSpot: { x: 274.5, z: -178.6, h: 0 },        // the NOX at the kerb, nose north
  shots: {
    opening: { x: 270.9, y: 1.8, z: -171.4, lx: 275.4, ly: 1.0, lz: -187.0, fov: 55 },    // over Gefen's shoulder, south down Ocean Drive: the café left, the NOX right
    cafe: { x: 276.6, y: 1.6, z: -188.5, lx: 266, ly: 2.8, lz: -168, fov: 50 },            // the terrace, the hotel and its neon fin
    boxin: { x: 281.5, y: 2.1, z: -184.5, lx: 276.5, ly: 0.9, lz: -169, fov: 55 },         // behind the NOX: the two cruisers ahead
    beach: { x: 305, y: 1.7, z: -190, lx: 262, ly: 7, lz: -168, fov: 55 },                 // from the sand: the deco row in the sun
    sunset: { x: 268.5, y: 1.65, z: -160, lx: 330, ly: 6, lz: -186, fov: 58 },             // across the street into the low sun
  },
  covers: [], people: [], cops: [], copCars: [], blocks: [], heli: null, _pip: null,
  BLOCK: { x0: 217, x1: 273, z0: -203, z1: -147 },

  /* ================================================================= small helpers ================================== */
  rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003) / 1000003; }; },
  lin(hex) { const c = new this.T.Color(hex); c.convertSRGBToLinear(); return [c.r, c.g, c.b]; },
  canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; },
  ctex(c, repeat, srgb) { const T = this.T, t = new T.CanvasTexture(c); t.encoding = srgb === false ? T.LinearEncoding : T.sRGBEncoding; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; },
  story(H) { H = H || window.Heist; return !!(H && H.opts && H.opts.story === 'crew3') || (window.HMission && HMission.story === 'crew3'); },
  qual() { const H = this.H || window.Heist; return (H && H.q) || (window.HWorld && HWorld.q) || 'high'; },

  // geometry sink per (material, chunk): positions, normals, uvs, colours (+ aWin for windows)
  sink(key) {
    const s = this._sinks || (this._sinks = new Map());
    let g = s.get(key); if (!g) { g = { p: [], n: [], u: [], c: [], w: [], i: [], key }; s.set(key, g); }
    return g;
  },
  chunk(z) { return Math.max(0, Math.min(4, Math.floor((z + 300) / 140))); },   // 140 m slices: frustum culling vs draw calls
  G(mat, z) { return this.sink(mat + '|' + this.chunk(z === undefined ? -175 : z)); },
  // append any (indexed or not) BufferGeometry transformed by m4, with a flat colour; uvMode: 'w' = world planar metres / sc
  addGeo(g, geo, m4, col, uvMode, sc, win) {
    const T = this.T, pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
    const v = this._v0 || (this._v0 = new T.Vector3()), n = this._v1 || (this._v1 = new T.Vector3()), nm = this._nm || (this._nm = new T.Matrix3());
    nm.getNormalMatrix(m4); const b = g.p.length / 3; sc = sc || 2.4;
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k).applyMatrix4(m4); n.fromBufferAttribute(nor, k).applyMatrix3(nm).normalize();
      g.p.push(v.x, v.y, v.z); g.n.push(n.x, n.y, n.z);
      if (uvMode === 'w') { const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z); if (ay >= ax && ay >= az) g.u.push(v.x / sc, v.z / sc); else if (ax >= az) g.u.push(v.z / sc, v.y / sc); else g.u.push(v.x / sc, v.y / sc); }
      else g.u.push(uv ? uv.getX(k) * (sc && uvMode === 's' ? sc : 1) : 0, uv ? uv.getY(k) : 0);
      g.c.push(col[0], col[1], col[2]);
      if (win) g.w.push(win[0], win[1], win[2], win[3]);
    }
    if (geo.index) { const ix = geo.index; for (let k = 0; k < ix.count; k++) g.i.push(b + ix.getX(k)); }
    else for (let k = 0; k < pos.count; k++) g.i.push(b + k);
  },
  // quad from 4 corners (counter-clockwise seen from the front), flat normal, uvs given or world planar
  quad(g, a, b, c, d, col, uvs, win, sc) {
    const T = this.T, e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0]; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    const i0 = g.p.length / 3; sc = sc || 2.4;
    for (const p of [a, b, c, d]) { g.p.push(p[0], p[1], p[2]); g.n.push(nx, ny, nz); g.c.push(col[0], col[1], col[2]); if (win) g.w.push(win[0], win[1], win[2], win[3]); }
    if (uvs) g.u.push(...uvs);
    else for (const p of [a, b, c, d]) { const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz); if (ay >= ax && ay >= az) g.u.push(p[0] / sc, p[2] / sc); else if (ax >= az) g.u.push(p[2] / sc, p[1] / sc); else g.u.push(p[0] / sc, p[1] / sc); }
    g.i.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  },
  // axis-aligned box (all 6 faces unless skip has 'top'/'bot'), world planar uvs
  box(g, x0, y0, z0, x1, y1, z1, col, skip, sc) {
    const q = (a, b, c, d) => this.quad(g, a, b, c, d, col, null, null, sc);
    q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    if (!skip || skip.indexOf('top') < 0) q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    if (!skip || skip.indexOf('bot') < 0) q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
  },
  // a box rotated about y (cx, cz centre; w along local x, d along local z; ry radians), y0 = its bottom
  rbox(g, cx, y0, cz, w, h, d, ry, col, uvMode) {
    const geo = this._bx || (this._bx = new this.T.BoxGeometry(1, 1, 1));
    this.put(g, geo, cx, y0 + h / 2, cz, ry, [w, h, d], col, uvMode || 'w');
  },
  // place a template geometry with position / rotation (euler y, then x, z) / scale
  put(g, geo, x, y, z, ry, s, col, uvMode, rx, rz, sc) {
    const T = this.T, m = this._m4b || (this._m4b = new T.Matrix4()), e = this._eu || (this._eu = new T.Euler()), q = this._qq || (this._qq = new T.Quaternion());
    e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); q.setFromEuler(e);
    const sv = this._sv2 || (this._sv2 = new T.Vector3()); if (typeof s === 'number') sv.set(s, s, s); else if (s) sv.set(s[0], s[1], s[2]); else sv.set(1, 1, 1);
    m.compose(this._pp || (this._pp = new T.Vector3()), q, sv); m.setPosition(x, y, z);
    this.addGeo(g, geo, m, col, uvMode, sc);
  },
  flush(parent) {
    const T = this.T, out = [];
    for (const g of (this._sinks || new Map()).values()) {
      if (!g.i.length) continue;
      const mat = this.M[g.key.split('|')[0]]; if (!mat) continue;
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(g.p, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(g.n, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(g.u, 2)); geo.setAttribute('color', new T.Float32BufferAttribute(g.c, 3));
      if (g.w.length) geo.setAttribute('aWin', new T.Float32BufferAttribute(g.w, 4));
      geo.setIndex(g.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(g.i, 1) : new T.Uint16BufferAttribute(g.i, 1));
      geo.computeBoundingSphere(); geo.computeBoundingBox();
      const mesh = new T.Mesh(geo, mat); mesh.name = 'bc_' + g.key; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      if (mat.userData.bcLayer1) mesh.layers.enable(1);
      if (mat.userData.noShadow) mesh.userData.rlNoCast = true;
      mesh.receiveShadow = true; parent.add(mesh); out.push(mesh);
    }
    this._sinks = new Map();
    return out;
  },

  /* ================================================================= textures ======================================= */
  loadTex(name, srgb, rep) {
    const T = this.T, key = name + (srgb ? 's' : 'l');
    this._tex = this._tex || {};
    if (this._tex[key]) return this._tex[key];
    const t = new T.TextureLoader().load('assets/m3/' + name + '.jpg', () => { t.needsUpdate = true; });
    t.encoding = srgb ? T.sRGBEncoding : T.LinearEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
    if (rep) t.repeat.set(rep, rep);
    return (this._tex[key] = t);
  },
  // the neon / sign atlas: every lettering of the boulevard as glowing tubes on black (drawn additive)
  SIGNS: {
    // key: [x, y, w, h] in the 2048 x 1024 atlas (u right, v down in canvas space)
    bellamarV: [1856, 0, 192, 1024], bellamar: [0, 0, 1024, 200], cafe: [0, 200, 1024, 170], marisol: [1024, 0, 832, 170],
    gelato: [1024, 170, 832, 150], atlantico: [0, 370, 1024, 170], bar: [1024, 320, 416, 200], open: [1440, 320, 416, 200],
    hotel: [0, 540, 512, 150], vacancy: [512, 540, 512, 150], surf: [1024, 520, 832, 150], palms: [0, 690, 512, 160],
    sol: [512, 690, 512, 160], pink: [1024, 670, 416, 180], lido: [1440, 670, 416, 180], ch99: [0, 850, 512, 174], deli: [512, 850, 512, 174], tides: [1024, 850, 832, 174],
  },
  makeSignAtlas() {
    const [c, x] = this.canvas(2048, 1024);
    x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 1024);
    const neon = (txt, r, col, font, opt) => {
      opt = opt || {}; const [X, Y, W, Hh] = r;
      x.save(); x.beginPath(); x.rect(X, Y, W, Hh); x.clip();
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font; x.lineJoin = 'round';
      const cx = X + W / 2, cy = Y + Hh / 2 + (opt.dy || 0);
      if (opt.vertical) { // stacked letters
        const L = txt.length, step = Hh / (L + 0.4);
        for (let k = 0; k < L; k++) this._neonText(x, txt[k], cx, Y + step * (k + 0.7), col, opt.lw || 7);
      } else this._neonText(x, txt, cx, cy, col, opt.lw || 6, opt.fill);
      if (opt.frame) { x.strokeStyle = col; x.lineWidth = 4; x.shadowColor = col; x.shadowBlur = 18; x.strokeRect(X + 10, Y + 10, W - 20, Hh - 20); }
      x.restore();
    };
    const S = this.SIGNS;
    neon('BELLAMAR', S.bellamarV, '#ff4fb4', '400 150px "Bebas Neue", Impact, sans-serif', { vertical: true, lw: 8 });
    neon('Bellamar', S.bellamar, '#ff5cb8', 'italic 700 150px Georgia, "Times New Roman", serif', { lw: 6 });
    neon('Café Bellamar', S.cafe, '#ffd9a0', 'italic 600 112px Georgia, serif', { lw: 5 });
    neon('MARISOL', S.marisol, '#5ff3e2', '400 140px "Bebas Neue", Impact, sans-serif', { lw: 7 });
    neon('gelateria', S.gelato, '#ffb3d9', 'italic 600 104px Georgia, serif', { lw: 5 });
    neon('ATLÁNTICO', S.atlantico, '#b98cff', '400 150px "Bebas Neue", Impact, sans-serif', { lw: 7 });
    neon('BAR', S.bar, '#ff6a3d', '400 160px "Bebas Neue", Impact, sans-serif', { lw: 8 });
    neon('OPEN', S.open, '#ff3d5e', '400 140px "Bebas Neue", Impact, sans-serif', { lw: 7, frame: true });
    neon('HOTEL', S.hotel, '#7df9ff', '400 120px "Bebas Neue", Impact, sans-serif', { lw: 6 });
    neon('VACANCY', S.vacancy, '#ff5a7a', '400 110px "Bebas Neue", Impact, sans-serif', { lw: 6 });
    neon('SURF & SOL', S.surf, '#ffd23f', '400 128px "Bebas Neue", Impact, sans-serif', { lw: 6 });
    neon('The Palms', S.palms, '#6dffb5', 'italic 700 96px Georgia, serif', { lw: 5 });
    neon('SOL', S.sol, '#ff9a3d', '400 150px "Bebas Neue", Impact, sans-serif', { lw: 8 });
    neon('Flamingo', S.pink, '#ff6fc8', 'italic 700 92px Georgia, serif', { lw: 5 });
    neon('LIDO', S.lido, '#57c8ff', '400 150px "Bebas Neue", Impact, sans-serif', { lw: 8 });
    neon('99', S.ch99, '#ffffff', '900 140px Rubik, Arial, sans-serif', { lw: 6 });
    neon('DELI', S.deli, '#ffe36e', '400 150px "Bebas Neue", Impact, sans-serif', { lw: 8 });
    neon('the tides', S.tides, '#8ff0ff', 'italic 700 110px Georgia, serif', { lw: 5 });
    return this.ctex(c);
  },
  _neonText(x, s, cx, cy, col, lw, fill) {
    x.shadowColor = col; x.lineCap = 'round';
    x.shadowBlur = 42; x.strokeStyle = col; x.globalAlpha = 0.55; x.lineWidth = lw * 2.6; x.strokeText(s, cx, cy);
    x.shadowBlur = 16; x.globalAlpha = 1; x.lineWidth = lw; x.strokeText(s, cx, cy);
    x.shadowBlur = 4; x.strokeStyle = '#fff8f0'; x.lineWidth = Math.max(1.5, lw * 0.38); x.strokeText(s, cx, cy);
    if (fill) { x.fillStyle = col; x.fillText(s, cx, cy); }
  },
  signUV(key) { const [X, Y, W, Hh] = this.SIGNS[key]; return [X / 2048, 1 - (Y + Hh) / 1024, (X + W) / 2048, 1 - Y / 1024]; },
  // a vertical neon sign quad (facing normal n = [nx, nz]) centred at (cx, cy, cz), w x h metres
  signQuad(key, cx, cy, cz, w, h, nx, nz, z) {
    const g = this.G('sign', z === undefined ? cz : z), [u0, v0, u1, v1] = this.signUV(key), rx = -nz, rz = nx; // right = up x n
    const a = [cx - rx * w / 2 + nx * 0.02, cy - h / 2, cz - rz * w / 2 + nz * 0.02], b = [cx + rx * w / 2 + nx * 0.02, cy - h / 2, cz + rz * w / 2 + nz * 0.02];
    this.quad(g, a, b, [b[0], cy + h / 2, b[2]], [a[0], cy + h / 2, a[2]], [1, 1, 1], [u0, v0, u1, v0, u1, v1, u0, v1]);
  },
  // palm fronds atlas: left = a pinnate green frond (leaflets off a rachis), right quarter = a dry brown one
  makeLeafAtlas() {
    const [c, x] = this.canvas(512, 512), R = this.rng(77);
    x.clearRect(0, 0, 512, 512);
    const frond = (X, W, dry) => {
      const cx = X + W / 2;
      for (let y = 6; y < 506; y += 3.2) {
        const t = y / 512, len = W * 0.5 * Math.sin(Math.min(1, t * 1.15) * Math.PI) * (0.75 + 0.25 * R()) * (dry ? 0.7 : 1);
        for (const s of [-1, 1]) {
          const g = dry ? 70 + R() * 40 : 95 + R() * 60, r = dry ? 120 + R() * 50 : 40 + R() * 40, b = dry ? 40 + R() * 20 : 30 + R() * 25;
          x.strokeStyle = `rgb(${r | 0},${g | 0},${b | 0})`; x.lineWidth = dry ? 1.6 : 2.4;
          x.beginPath(); x.moveTo(cx, y); x.quadraticCurveTo(cx + s * len * 0.5, y + 6, cx + s * len, y + 18 + len * 0.12); x.stroke();
        }
      }
      x.strokeStyle = dry ? '#6a4a22' : '#8a8a3a'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx, 0); x.lineTo(cx, 512); x.stroke();
    };
    frond(0, 384, false); frond(384, 128, true);
    return this.ctex(c);
  },
  // bougainvillea / planter foliage: green leaves + magenta bracts, alpha
  makeBushTex() {
    const [c, x] = this.canvas(256, 256), R = this.rng(31);
    for (let k = 0; k < 900; k++) {
      const px = R() * 256, py = R() * 256, flower = R() < 0.34 && py < 200, s = 3 + R() * 5;
      x.fillStyle = flower ? `hsl(${318 + R() * 22},${70 + R() * 20}%,${48 + R() * 14}%)` : `hsl(${95 + R() * 40},${40 + R() * 25}%,${18 + R() * 18}%)`;
      x.beginPath(); x.ellipse(px, py, s, s * 0.6, R() * 3, 0, 6.3); x.fill();
    }
    return this.ctex(c);
  },
  // a striped awning / umbrella canvas
  makeStripeTex() {
    const [c, x] = this.canvas(64, 64);
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 64);
    for (let k = 0; k < 64; k += 16) { x.fillStyle = 'rgba(0,0,0,0.0)'; x.fillRect(k, 0, 8, 64); }
    return this.ctex(c, true);
  },
  // sidewalk-chalk menu board, posters, the café's own wordmark (light-coloured on dark)
  makePropTex() {
    const [c, x] = this.canvas(512, 256);
    x.fillStyle = '#1c2220'; x.fillRect(0, 0, 256, 256);              // A-frame chalkboard
    x.fillStyle = '#f2efe6'; x.textAlign = 'center'; x.font = 'italic 700 34px Georgia, serif'; x.fillText('Café Bellamar', 128, 46);
    x.font = '600 21px Georgia, serif'; const L = ['happy hour 5–7', 'mojito · 9', 'espresso · 3', 'stone crab', 'key lime pie', 'live music 8pm'];
    L.forEach((s, k) => x.fillText(s, 128, 92 + k * 27));
    x.strokeStyle = '#f2efe6'; x.lineWidth = 2; x.strokeRect(14, 14, 228, 228);
    // a lifeguard tower's panel: red cross + number
    x.fillStyle = '#ffffff'; x.fillRect(256, 0, 128, 128); x.fillStyle = '#e8242f'; x.fillRect(306, 20, 28, 88); x.fillRect(276, 50, 88, 28);
    // the bike-share dock sign
    x.fillStyle = '#1aa37a'; x.fillRect(384, 0, 128, 128); x.fillStyle = '#fff'; x.font = '900 46px Rubik, Arial, sans-serif'; x.fillText('RIDE', 448, 64); x.font = '700 22px Rubik, Arial'; x.fillText('ocean bikes', 448, 100);
    // a beach towel (stripes) + a second (palm print)
    const st = ['#ff6b6b', '#ffd93d', '#6bcB77', '#4d96ff', '#ffffff'];
    for (let k = 0; k < 10; k++) { x.fillStyle = st[k % 5]; x.fillRect(256 + k * 12.8, 128, 12.8, 128); }
    x.fillStyle = '#2bb3a8'; x.fillRect(384, 128, 128, 128); x.fillStyle = '#f4f0e6'; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(400 + (k % 3) * 40, 150 + Math.floor(k / 3) * 60, 12, 0, 6.3); x.fill(); }
    return this.ctex(c);
  },
  propUV(k) { return { menu: [0, 0, 0.5, 1], guard: [0.5, 0.5, 0.75, 1], bike: [0.75, 0.5, 1, 1], towel1: [0.5, 0, 0.75, 0.5], towel2: [0.75, 0, 1, 0.5] }[k]; },

  /* ================================================================= materials ====================================== */
  makeMaterials() {
    const T = this.T, H = window.Heist, env = (window.HReal && HReal.on && HReal.env) || (H && H.env) || null, q = this.q;
    const M = this.M = {};
    const lin = (m) => { m.userData.lin = true; return m; };
    const stucco = this.loadTex('tex_stucco', true), nStucco = this.loadTex('nrm_stucco', false);
    // pastel stucco: the photo texture's luminance (grain, patches, hairline cracks) under per-vertex paint colours
    M.stucco = lin(new T.MeshStandardMaterial({ map: stucco, normalMap: nStucco, normalScale: new T.Vector2(0.7, 0.7), vertexColors: true, roughness: 0.86, metalness: 0, envMap: env, envMapIntensity: 0.75 }));
    M.stucco.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
        vec4 texelColor = texture2D( map, vUv ); texelColor = mapTexelToLinear( texelColor );
        float bcL = dot( texelColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
        diffuseColor.rgb *= clamp( bcL * 1.75, 0.62, 1.1 );`);
    };
    M.stucco.customProgramCacheKey = () => 'bcStucco';
    // painted trim / smooth render: same paint, finer (no photo texture)
    M.paint = lin(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, envMap: env, envMapIntensity: 0.8 }));
    M.metal = lin(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.75, envMap: env, envMapIntensity: 1 }));
    M.chrome = lin(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 1, envMap: env, envMapIntensity: 1.2 }));
    M.fabric = lin(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: T.DoubleSide, envMap: env, envMapIntensity: 0.18 }));
    // canvas lit from behind by the low sun: a little translucency (sun-facing back sides glow through)
    M.fabric.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        { float bcBack = max( dot( -normal, directionalLights[ 0 ].direction ), 0.0 ); reflectedLight.indirectDiffuse += diffuseColor.rgb * directionalLights[ 0 ].color * (bcBack * 0.22 + 0.07); }
        #endif
        { float bcDn = max( -dot( normal, ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ), 0.0 ); reflectedLight.indirectDiffuse = mix( reflectedLight.indirectDiffuse, diffuseColor.rgb * vec3( 0.42, 0.3, 0.24 ), bcDn * 0.7 ); }`);
    };
    M.fabric.customProgramCacheKey = () => 'bcFabric';
    const teak = this.loadTex('tex_teak', true), marble = this.loadTex('tex_marble', true), trav = this.loadTex('tex_travertine', true), nTrav = this.loadTex('nrm_travertine', false);
    M.wood = lin(new T.MeshStandardMaterial({ map: teak, vertexColors: true, roughness: 0.6, metalness: 0, envMap: env, envMapIntensity: 0.6 }));
    M.marble = lin(new T.MeshStandardMaterial({ map: marble, vertexColors: true, roughness: 0.18, metalness: 0, envMap: env, envMapIntensity: 1 }));
    M.stone = lin(new T.MeshStandardMaterial({ map: trav, normalMap: nTrav, vertexColors: true, roughness: 0.32, metalness: 0, envMap: env, envMapIntensity: 0.9 }));
    M.rubber = lin(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }));
    M.plant = lin(new T.MeshStandardMaterial({ map: this.makeBushTex(), vertexColors: true, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.75, metalness: 0 }));
    M.props = lin(new T.MeshStandardMaterial({ map: this.makePropTex(), vertexColors: true, roughness: 0.7, metalness: 0, side: T.DoubleSide }));
    // emitters: neon tubes, lamp globes, candles, shop light boxes (HDR > 1 blooms; layer 1 = seen in the wet road)
    M.neon = lin(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); M.neon.userData.bcLayer1 = true; M.neon.userData.noShadow = true;
    M.glow = lin(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); M.glow.userData.noShadow = true;
    M.sign = lin(new T.MeshBasicMaterial({ map: this.makeSignAtlas(), transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide }));
    M.sign.userData.bcLayer1 = true; M.sign.userData.noShadow = true; M.sign.color.setScalar(2.4);
    M.halo = lin(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.2, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
    M.halo.userData.bcLayer1 = true; M.halo.userData.noShadow = true;
    M.glass = this.makeGlass(env);
    M.glassPlain = lin(new T.MeshStandardMaterial({ color: 0x0b0f14, roughness: 0.05, metalness: 0.1, envMap: env, envMapIntensity: 1.25, vertexColors: true }));
    this.tick = { neon: 2.6, lamp: 1 };
    return M;
  },
  // window glass with a fake room behind it ("interior mapping"): a box room traced per pixel in the window's frame
  // (back wall with art / furniture, side walls, floor, ceiling, a lamp pool, curtains or blinds), under the real
  // glass reflection (low roughness PBR, Fresnel) - the rooms keep their depth and parallax as the camera moves
  makeGlass(env) {
    const T = this.T;
    const m = new T.MeshStandardMaterial({ color: 0x050607, roughness: 0.06, metalness: 0.0, envMap: env, envMapIntensity: 0.95, vertexColors: false });
    m.userData.lin = true;
    const U = this.glassU = { uLit: { value: 0.35 }, uLamp: { value: 1.0 }, uDay: { value: 0.25 } };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aWin; varying vec4 vWin; varying vec3 vWinW; varying vec3 vWinN; varying vec2 vWinUv;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWin = aWin; vWinUv = uv; vWinW = (modelMatrix * vec4(transformed, 1.0)).xyz; vWinN = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec4 vWin; varying vec3 vWinW; varying vec3 vWinN; varying vec2 vWinUv; uniform float uLit, uLamp, uDay;
        float bcH(float n) { return fract(sin(n * 12.9898 + 4.1414) * 43758.5453); }
        vec3 bcPal(float s) { float k = floor(bcH(s * 3.7) * 6.0);
          return k < 1.0 ? vec3(0.62, 0.55, 0.44) : k < 2.0 ? vec3(0.42, 0.5, 0.52) : k < 3.0 ? vec3(0.66, 0.6, 0.55) : k < 4.0 ? vec3(0.5, 0.42, 0.4) : k < 5.0 ? vec3(0.55, 0.58, 0.5) : vec3(0.7, 0.66, 0.6); }
        vec3 bcRoom(out float bcFr) {
          vec3 N = normalize(vWinN), Ut = normalize(cross(vec3(0.0, 1.0, 0.0), N)), V = normalize(vWinW - cameraPosition);
          bcFr = 0.04 + 0.96 * pow(1.0 - clamp(dot(N, -V), 0.0, 1.0), 5.0);
          vec3 d = vec3(dot(V, Ut), V.y, max(-dot(V, N), 0.02));
          d.x = abs(d.x) < 1e-4 ? 1e-4 : d.x; d.y = abs(d.y) < 1e-4 ? 1e-4 : d.y;
          float s = vWin.x, W = vWin.z, Hh = vWin.w; bool shop = s > 150.0; s = mod(s, 200.0);
          vec3 p = vec3(vWinUv.x * W, vWinUv.y * Hh, 0.0);
          float D = shop ? 6.0 + bcH(s * 7.1) * 3.0 : 3.0 + bcH(s * 7.1) * 2.6, ex = 0.5 + bcH(s * 5.3) * 1.2;
          vec3 mn = vec3(-ex, -0.9, 0.0), mx = vec3(W + ex, Hh + 0.42, D);
          vec3 tt = (mix(mn, mx, step(0.0, d)) - p) / d;
          float t = min(min(tt.x, tt.y), tt.z);
          vec3 h = p + d * t, wall = bcPal(s), col;
          float rw = mx.x - mn.x, rx = (h.x - mn.x) / rw;
          if (t == tt.z) {
            col = wall;
            float hy = h.y - mn.y;
            float art = step(abs(rx - 0.25 - bcH(s * 9.1) * 0.5), 0.09) * step(abs(hy - 1.75), 0.3);
            col = mix(col, vec3(0.25 + bcH(s * 4.4) * 0.5, 0.2 + bcH(s * 6.6) * 0.3, 0.18 + bcH(s * 8.8) * 0.4), art);
            float furn = step(hy, 0.55 + bcH(s * 2.2) * 0.35) * step(abs(rx - 0.5 + (bcH(s * 3.1) - 0.5) * 0.4), 0.28);
            col = mix(col, vec3(0.18, 0.14, 0.12) + bcH(s * 1.7) * 0.15, furn);
            float door = step(abs(rx - 0.86 + bcH(s * 5.9) * 0.1), 0.07) * step(hy, 2.05) * step(0.5, bcH(s * 7.7));
            col = mix(col, vec3(0.3, 0.22, 0.16), door);
          } else if (t == tt.y) {
            col = d.y < 0.0 ? vec3(0.32, 0.22, 0.15) * (0.9 + 0.1 * sin(h.x * 6.0)) : vec3(0.78, 0.76, 0.72);
          } else {
            col = wall * 0.82; float hy = h.y - mn.y;
            col = mix(col, vec3(0.16, 0.13, 0.11), step(hy, 0.75) * step(h.z, D * 0.7) * step(D * 0.25, h.z) * step(0.4, bcH(s * 4.9)));
          }
          float lit = smoothstep(vWin.y - 0.03, vWin.y + 0.03, uLit);
          vec3 lp = vec3((mn.x + mx.x) * 0.5 + (bcH(s * 2.6) - 0.5) * 1.5, mx.y - 0.35, D * (0.35 + bcH(s * 6.1) * 0.4));
          vec3 dl = h - lp; float fall = 1.0 / (1.0 + 0.55 * dot(dl, dl));
          vec3 lampC = mix(vec3(1.0, 0.68, 0.38), vec3(0.85, 0.9, 1.0), step(0.85, bcH(s * 9.9)));
          vec3 day = vec3(0.07, 0.065, 0.075) * uDay * (1.0 - 0.5 * h.z / D);
          vec3 L = day + lampC * lit * uLamp * (0.12 + 1.5 * fall);
          if (shop) L = day * 3.0 + vec3(1.0, 0.72, 0.45) * uLamp * (0.6 + 1.8 * fall);
          col *= L;
          // curtains / sheers / blinds at the glass
          float cv = shop ? 1.0 : bcH(s * 11.3);
          if (cv < 0.55) { float cl = 0.08 + bcH(s * 12.7) * 0.32, cr = 0.08 + bcH(s * 13.9) * 0.32;
            float fold = 0.85 + 0.15 * sin(vWinUv.x * W * 34.0);
            float cu = max(step(vWinUv.x, cl), step(1.0 - cr, vWinUv.x));
            vec3 cc = (cv < 0.25 ? vec3(0.85, 0.82, 0.76) : cv < 0.4 ? vec3(0.55, 0.38, 0.34) : vec3(0.36, 0.44, 0.5)) * fold;
            col = mix(col, cc * (day * 1.6 + lampC * lit * uLamp * 0.5 + 0.015), cu);
            col = mix(col, vec3(0.9, 0.88, 0.84) * (day * 1.3 + lampC * lit * uLamp * 0.35 + 0.01), step(cv, 0.12) * 0.7);
          } else if (cv < 0.75) { float bh = 0.2 + bcH(s * 14.1) * 0.6;
            float sl = step(1.0 - bh, vWinUv.y) * (0.82 + 0.18 * sin(vWinUv.y * Hh * 40.0));
            col = mix(col, vec3(0.8, 0.78, 0.72) * (day * 1.4 + lampC * lit * uLamp * 0.45 + 0.012), sl);
          }
          return col;
        }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float bcFr; vec3 bcI = bcRoom(bcFr); totalEmissiveRadiance += bcI * (1.0 - bcFr); }');
    };
    m.customProgramCacheKey = () => 'bcGlass';
    return m;
  },

  /* ================================================================= facades ========================================= */
  // an axis-aligned facade frame: N = outward normal, U = up x N (the facade's "right" seen from outside), P(u, y, w)
  F(axis, c, s) {
    return axis === 'x'
      ? { axis, c, s, N: [s, 0, 0], U: [0, 0, -s], P: (u, y, w) => [c + s * w, y, -s * u] }
      : { axis, c, s, N: [0, 0, s], U: [s, 0, 0], P: (u, y, w) => [s * u, y, c + s * w] };
  },
  // quad with a wanted facing: flips the winding if needed
  quadN(g, a, b, c, d, n, col, uvs, win) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const cx = e1[1] * e2[2] - e1[2] * e2[1], cy = e1[2] * e2[0] - e1[0] * e2[2], cz = e1[0] * e2[1] - e1[1] * e2[0];
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) this.quad(g, a, d, c, b, col, uvs ? [uvs[0], uvs[1], uvs[6], uvs[7], uvs[4], uvs[5], uvs[2], uvs[3]] : null, win);
    else this.quad(g, a, b, c, d, col, uvs, win);
  },
  // a box given in facade-local coordinates (u range, y range, w range = distance out of the wall)
  fbox(g, f, ua, ub, ya, yb, wa, wb, col, skip) {
    const a = f.P(ua, ya, wa), b = f.P(ub, yb, wb);
    this.box(g, Math.min(a[0], b[0]), ya, Math.min(a[2], b[2]), Math.max(a[0], b[0]), yb, Math.max(a[2], b[2]), col, skip);
  },
  // a flat wall on a facade with rectangular openings: holes [{ua, ub, ya, yb, dep, kind:'win'|'shop'|'door'|'dark', lit}]
  wall(f, u0, u1, y0, y1, col, holes, opt) {
    opt = opt || {}; holes = holes || [];
    const z = f.P((u0 + u1) / 2, 0, 0)[2], g = this.G(opt.mat || 'stucco', z), us = [u0, u1], ys = [y0, y1];
    for (const h of holes) { us.push(h.ua, h.ub); ys.push(h.ya, h.yb); }
    const U = [...new Set(us.map(v => +v.toFixed(4)))].filter(v => v >= u0 && v <= u1).sort((a, b) => a - b);
    const Y = [...new Set(ys.map(v => +v.toFixed(4)))].filter(v => v >= y0 && v <= y1).sort((a, b) => a - b);
    const base = opt.plinth ? this.lin(opt.plinth) : null, pH = opt.plinthH || 0.55;
    for (let i = 0; i + 1 < U.length; i++) for (let j = 0; j + 1 < Y.length; j++) {
      const cu = (U[i] + U[i + 1]) / 2, cy = (Y[j] + Y[j + 1]) / 2;
      if (holes.some(h => cu > h.ua && cu < h.ub && cy > h.ya && cy < h.yb)) continue;
      // grime: the lowest metre darker (splash-back), a plinth band in its own colour
      const cc = base && cy < y0 + pH ? base : col;
      if (base && Y[j] < y0 + pH && Y[j + 1] > y0 + pH) { // split the cell at the plinth line
        this.quadN(g, f.P(U[i], Y[j], 0), f.P(U[i + 1], Y[j], 0), f.P(U[i + 1], y0 + pH, 0), f.P(U[i], y0 + pH, 0), f.N, base);
        this.quadN(g, f.P(U[i], y0 + pH, 0), f.P(U[i + 1], y0 + pH, 0), f.P(U[i + 1], Y[j + 1], 0), f.P(U[i], Y[j + 1], 0), f.N, col);
        continue;
      }
      this.quadN(g, f.P(U[i], Y[j], 0), f.P(U[i + 1], Y[j], 0), f.P(U[i + 1], Y[j + 1], 0), f.P(U[i], Y[j + 1], 0), f.N, cc);
    }
    if (base) this.fbox(g, f, u0, u1, y0, y0 + 0.08, 0, 0.05, base, ['bot']);
    for (const h of holes) this.opening(f, h, col, opt);
  },
  // the opening: reveals (depth), the glass (interior mapped), sill, frame + mullions, optional eyebrow
  opening(f, h, col, opt) {
    const z = f.P((h.ua + h.ub) / 2, 0, 0)[2], g = this.G(opt.mat || 'stucco', z), dep = h.dep || 0.16, W = h.ub - h.ua, Hh = h.yb - h.ya;
    const inv = [-f.N[0], 0, -f.N[2]], Uv = f.U, mU = [-Uv[0], 0, -Uv[2]];
    const rc = this.lin(opt.reveal || 0xeae4da);
    this.quadN(g, f.P(h.ua, h.ya, 0), f.P(h.ua, h.ya, -dep), f.P(h.ua, h.yb, -dep), f.P(h.ua, h.yb, 0), Uv, rc);          // left reveal faces +U
    this.quadN(g, f.P(h.ub, h.ya, 0), f.P(h.ub, h.ya, -dep), f.P(h.ub, h.yb, -dep), f.P(h.ub, h.yb, 0), mU, rc);         // right reveal faces -U
    this.quadN(g, f.P(h.ua, h.yb, 0), f.P(h.ub, h.yb, 0), f.P(h.ub, h.yb, -dep), f.P(h.ua, h.yb, -dep), [0, -1, 0], this.lin(0x9a948c)); // head (soffit)
    this.quadN(g, f.P(h.ua, h.ya, 0), f.P(h.ub, h.ya, 0), f.P(h.ub, h.ya, -dep), f.P(h.ua, h.ya, -dep), [0, 1, 0], rc);   // bottom
    const R = this._wr || (this._wr = this.rng(4242));
    if (h.kind === 'dark') return;
    // glass: interior-mapped room (aWin: seed, lit threshold, width, height); shop windows = lit, deep rooms
    const lit = h.lit !== undefined ? h.lit : R();
    const gg = this.G('glass', z), win = [R() * 97 + 1 + (h.kind === 'shop' || h.kind === 'door' ? 200 : 0), lit, W, Hh];
    this.quadN(gg, f.P(h.ua, h.ya, -dep), f.P(h.ub, h.ya, -dep), f.P(h.ub, h.yb, -dep), f.P(h.ua, h.yb, -dep), f.N, [1, 1, 1], [0, 0, 1, 0, 1, 1, 0, 1], win);
    // frame + mullions (white enamel), sill
    const fc = this.lin(opt.frame || 0xf2efe8), pg = this.G('paint', z), fw = 0.05;
    this.fbox(pg, f, h.ua, h.ub, h.ya, h.ya + fw, -dep, -dep + 0.06, fc); this.fbox(pg, f, h.ua, h.ub, h.yb - fw, h.yb, -dep, -dep + 0.06, fc);
    this.fbox(pg, f, h.ua, h.ua + fw, h.ya, h.yb, -dep, -dep + 0.06, fc); this.fbox(pg, f, h.ub - fw, h.ub, h.ya, h.yb, -dep, -dep + 0.06, fc);
    if (h.kind !== 'shop' && W > 1.3) this.fbox(pg, f, (h.ua + h.ub) / 2 - 0.03, (h.ua + h.ub) / 2 + 0.03, h.ya, h.yb, -dep, -dep + 0.05, fc);
    if (h.kind !== 'shop' && h.kind !== 'door' && Hh > 1.2) this.fbox(pg, f, h.ua, h.ub, h.ya + Hh * 0.68, h.ya + Hh * 0.68 + 0.045, -dep, -dep + 0.05, fc);
    if (h.kind === 'shop') for (let u = h.ua + 1.6; u < h.ub - 0.8; u += 1.6) this.fbox(pg, f, u - 0.035, u + 0.035, h.ya, h.yb, -dep, -dep + 0.07, this.lin(0x2a2a2e));
    if (h.sill !== false && h.kind !== 'door' && h.kind !== 'shop') this.fbox(g, f, h.ua - 0.08, h.ub + 0.08, h.ya - 0.07, h.ya, -0.02, 0.1, this.lin(opt.trim || 0xf4f1ea));
    if (h.eb) { // the art-deco eyebrow: a thin cantilevered sun shade over the window
      this.fbox(g, f, h.ua - 0.22, h.ub + 0.22, h.yb + 0.1, h.yb + 0.2, 0, h.eb, this.lin(opt.trim || 0xf4f1ea));
    }
  },
  // a rounded street corner: wall / glass / band courses around a quarter cylinder (a0..a1 radians, outward normal
  // (cos a, sin a) in x-z); courses [{y0, y1, kind: 'wall'|'glass'|'band'|'neon', col, out}]
  arc(cx, cz, R, a0, a1, courses, opt) {
    opt = opt || {}; const n = opt.seg || 10, z = cz, gw = this.G('stucco', z), gp = this.G('paint', z), gg = this.G('glass', z), gn = this.G('neon', z), Rr = this.rng(911 + Math.round(cx * 7 + cz));
    for (let k = 0; k < n; k++) {
      const t0 = a0 + (a1 - a0) * k / n, t1 = a0 + (a1 - a0) * (k + 1) / n, tm = (t0 + t1) / 2;
      const nm = [Math.cos(tm), 0, Math.sin(tm)];
      for (const c of courses) {
        const r = R + (c.out || 0), p0 = [cx + Math.cos(t0) * r, 0, cz + Math.sin(t0) * r], p1 = [cx + Math.cos(t1) * r, 0, cz + Math.sin(t1) * r];
        const A = [p0[0], c.y0, p0[2]], B = [p1[0], c.y0, p1[2]], C = [p1[0], c.y1, p1[2]], D = [p0[0], c.y1, p0[2]];
        if (c.kind === 'glass') {
          const segW = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]), r2 = R - 0.14;
          const q0 = [cx + Math.cos(t0) * r2, 0, cz + Math.sin(t0) * r2], q1 = [cx + Math.cos(t1) * r2, 0, cz + Math.sin(t1) * r2];
          // (the facade's U direction is up x N: the uv.x must run along it for the room tracer)
          const ux = nm[2], uz = -nm[0], fwd = (q1[0] - q0[0]) * ux + (q1[2] - q0[2]) * uz > 0;
          const [L0, L1] = fwd ? [q0, q1] : [q1, q0];
          this.quadN(gg, [L0[0], c.y0, L0[2]], [L1[0], c.y0, L1[2]], [L1[0], c.y1, L1[2]], [L0[0], c.y1, L0[2]], nm, [1, 1, 1], [0, 0, 1, 0, 1, 1, 0, 1], [Rr() * 97 + 1 + (c.lit === 0 ? 200 : 0), c.lit !== undefined ? c.lit : Rr(), segW, c.y1 - c.y0]);
          this.quadN(gw, [p0[0], c.y1, p0[2]], [p1[0], c.y1, p1[2]], [q1[0], c.y1, q1[2]], [q0[0], c.y1, q0[2]], [0, -1, 0], this.lin(0x9a948c));
          this.quadN(gw, [p0[0], c.y0, p0[2]], [p1[0], c.y0, p1[2]], [q1[0], c.y0, q1[2]], [q0[0], c.y0, q0[2]], [0, 1, 0], this.lin(0xeae4da));
          this.quadN(gp, [q0[0], c.y0, q0[2]], [q0[0] + nm[0] * 0.05, c.y0, q0[2] + nm[2] * 0.05], [q0[0] + nm[0] * 0.05, c.y1, q0[2] + nm[2] * 0.05], [q0[0], c.y1, q0[2]], [Math.cos(t0 + 1.57), 0, Math.sin(t0 + 1.57)], this.lin(0xf2efe8));
        } else if (c.kind === 'neon') {
          this.quadN(gn, A, B, C, D, nm, c.col);
        } else if (c.kind === 'slab') { // an eyebrow / ledge wrapping the curve: top + front + underside
          const ro = R + c.d, o0 = [cx + Math.cos(t0) * ro, 0, cz + Math.sin(t0) * ro], o1 = [cx + Math.cos(t1) * ro, 0, cz + Math.sin(t1) * ro];
          this.quadN(gw, [p0[0], c.y1, p0[2]], [p1[0], c.y1, p1[2]], [o1[0], c.y1, o1[2]], [o0[0], c.y1, o0[2]], [0, 1, 0], c.col);
          this.quadN(gw, [o0[0], c.y0, o0[2]], [o1[0], c.y0, o1[2]], [o1[0], c.y1, o1[2]], [o0[0], c.y1, o0[2]], nm, c.col);
          this.quadN(gw, [p0[0], c.y0, p0[2]], [p1[0], c.y0, p1[2]], [o1[0], c.y0, o1[2]], [o0[0], c.y0, o0[2]], [0, -1, 0], c.col);
        } else this.quadN(c.kind === 'band' ? gp : gw, A, B, C, D, nm, c.col);
      }
    }
  },
  // flat roof inside a footprint + inner parapet faces + rooftop clutter (AC units, a water tank, railings, dishes)
  roof(x0, z0, x1, z1, y, para, seed, opt) {
    opt = opt || {};
    const g = this.G('paint', (z0 + z1) / 2), R = this.rng(seed), rc = this.lin(0xaaa49c), pc = this.lin(opt.para || 0xe9e3d8);
    this.quad(g, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], rc);
    const t = 0.28;
    this.quadN(g, [x0 + t, y, z0 + t], [x1 - t, y, z0 + t], [x1 - t, y + para, z0 + t], [x0 + t, y + para, z0 + t], [0, 0, 1], pc);
    this.quadN(g, [x0 + t, y, z1 - t], [x1 - t, y, z1 - t], [x1 - t, y + para, z1 - t], [x0 + t, y + para, z1 - t], [0, 0, -1], pc);
    this.quadN(g, [x0 + t, y, z0 + t], [x0 + t, y, z1 - t], [x0 + t, y + para, z1 - t], [x0 + t, y + para, z0 + t], [1, 0, 0], pc);
    this.quadN(g, [x1 - t, y, z0 + t], [x1 - t, y, z1 - t], [x1 - t, y + para, z1 - t], [x1 - t, y + para, z0 + t], [-1, 0, 0], pc);
    this.box(g, x0, y + para, z0, x1, y + para + 0.08, z0 + t, pc); this.box(g, x0, y + para, z1 - t, x1, y + para + 0.08, z1, pc);
    this.box(g, x0, y + para, z0, x0 + t, y + para + 0.08, z1, pc); this.box(g, x1 - t, y + para, z0, x1, y + para + 0.08, z1, pc);
    const mg = this.G('metal', (z0 + z1) / 2);
    const n = Math.max(2, Math.round((x1 - x0) * (z1 - z0) / 140));
    for (let k = 0; k < n; k++) { // AC condensers + ducts
      const ax = HX.lerp(x0 + 2, x1 - 3, R()), az = HX.lerp(z0 + 2, z1 - 3, R());
      this.box(mg, ax, y, az, ax + 1.1, y + 0.95, az + 0.8, this.lin(0xb9bbbd));
      this.box(mg, ax + 0.15, y + 0.95, az + 0.12, ax + 0.95, y + 0.99, az + 0.68, this.lin(0x2a2b2d));
    }
    if (opt.tank) { const tx = HX.lerp(x0 + 3, x1 - 4, R()), tz = HX.lerp(z0 + 3, z1 - 4, R()); const cyl = this._cyl12 || (this._cyl12 = new this.T.CylinderGeometry(1, 1, 1, 12));
      this.put(mg, cyl, tx, y + 2.2, tz, 0, [1.3, 2.4, 1.3], this.lin(0x8a7f74), 'w');
      for (const [dx, dz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) this.box(mg, tx + dx - 0.06, y, tz + dz - 0.06, tx + dx + 0.06, y + 1.0, tz + dz + 0.06, this.lin(0x3a3633)); }
    // a stair / lift bulkhead
    const bx = HX.lerp(x0 + 2, x1 - 6, R()), bz = HX.lerp(z0 + 2, z1 - 5, R());
    this.box(this.G('stucco', bz), bx, y, bz, bx + 3.4, y + 2.6, bz + 2.8, pc, null);
  },

  /* ================================================================= block (7,1): the video's first shot ============== */
  // three buildings on Ocean Drive's west side: MARISOL (south corner, streamline ribbon windows wrapping a rounded corner,
  // a gelateria), the BELLAMAR hotel (set back 4 m behind a raised porch, salmon pink, eyebrow ledges, a projecting centre
  // bay with a stepped crown and the vertical neon fin), ATLÁNTICO (north corner, four storeys, a bar)
  heroBlock() {
    const L = (h) => this.lin(h), fl = (y) => [y];
    const holesRow = (u0s, w, ya, yb, eb, dep) => u0s.map(u => ({ ua: u, ub: u + w, ya, yb, eb, dep }));
    /* ---------- B: BELLAMAR ---------- */
    const bW = L(0xeda79c), bC = L(0xf7cfbd), bT = 0xf8f4ee, bA = L(0x6fcac0), bP = 0xc98f88;
    const fB = this.F('x', 262.6, 1), floorsB = [4.4, 7.8, 11.2], top = 14.6, par = 15.9;
    const hb = [];
    for (const y of floorsB) {
      hb.push(...holesRow([162.3, 166.3, 178.1, 182.1], 2.6, y + 0.95, y + 2.65, 0.66));
    }
    // the upper facade down to the porch fascia (3.7), with its two side bays; the centre bay is its own projecting wall
    this.wall(fB, 160.4, 170, 3.7, par, bW, hb.filter(h => h.ub <= 170), { trim: bT });
    this.wall(fB, 177, 186.6, 3.7, par, bW, hb.filter(h => h.ua >= 177), { trim: bT });
    this.wall(fB, 170, 177, 3.7, 4.4, bW, []);
    const fBc = this.F('x', 263.1, 1), hc = [];
    for (const y of floorsB) hc.push({ ua: 170.9, ub: 172.4, ya: y + 0.85, yb: y + 2.75, dep: 0.2 }, { ua: 174.6, ub: 176.1, ya: y + 0.85, yb: y + 2.75, dep: 0.2 });
    this.wall(fBc, 170, 177, 4.4, 18.6, bC, hc, { trim: bT });
    const gS = this.G('stucco', -173.5), gP = this.G('paint', -173.5);
    // centre bay returns (north / south faces) and its stepped crown + speed-line grooves
    this.quadN(gS, [262.6, 4.4, -170], [263.1, 4.4, -170], [263.1, 18.6, -170], [262.6, 18.6, -170], [0, 0, 1], bC);
    this.quadN(gS, [262.6, 4.4, -177], [263.1, 4.4, -177], [263.1, 18.6, -177], [262.6, 18.6, -177], [0, 0, -1], bC);
    this.box(gS, 259.0, par, -177, 262.62, 18.6, -170, bC, ['bot']);
    this.box(gS, 259.4, 18.6, -176.2, 263.3, 19.45, -170.8, bC, ['bot']);
    this.box(gS, 259.8, 19.45, -175.2, 263.4, 20.2, -171.8, L(bT), ['bot']);
    for (const y of [16.6, 17.1, 17.6]) this.box(gP, 263.1, y, -177.02, 263.16, y + 0.12, -169.98, bA, null);
    // fluted pilasters between the centre-bay windows (vertical ribs)
    for (let u = 172.75; u < 174.4; u += 0.32) this.fbox(gS, fBc, u, u + 0.14, 4.6, 14.4, 0, 0.12, bC);
    // horizontal aqua bands under the parapet + coping
    this.fbox(gP, fB, 160.4, 170, 14.95, 15.08, 0, 0.06, bA); this.fbox(gP, fB, 177, 186.6, 14.95, 15.08, 0, 0.06, bA);
    this.fbox(gS, fB, 160.3, 186.7, par, par + 0.1, -0.3, 0.12, L(bT));
    // the fin: a white blade with the vertical BELLAMAR neon on both faces, a pink tube on its edge, a finial
    const finU0 = 173.28, finU1 = 173.72;
    this.fbox(gS, fBc, finU0, finU1, 6.2, 23.4, 0, 2.6, L(0xfbf8f2));
    this.fbox(gS, fBc, finU0 - 0.05, finU1 + 0.05, 23.4, 23.62, -0.2, 2.75, L(0xfbf8f2));
    const ss = this.G('stucco', -173.5), sph = this._sph || (this._sph = new this.T.SphereGeometry(1, 14, 10));
    this.put(ss, sph, 263.1 + 1.3, 23.95, -173.5, 0, 0.34, L(0xfbf8f2), 'w');
    for (const sz of [1, -1]) this.box(this.G('paint', -173.5), 263.1 + 0.18, 6.7, -173.5 + sz * 0.222 - 0.01, 263.1 + 2.42, 22.9, -173.5 + sz * 0.222 + 0.01, this.lin(0x1c2a44));
    this.signQuad('bellamarV', 263.1 + 1.3, 14.8, -173.5 + 0.235, 2.25, 15.6, 0, 1);
    this.signQuad('bellamarV', 263.1 + 1.3, 14.8, -173.5 - 0.235, 2.25, 15.6, 0, -1);
    const gN = this.G('neon', -173.5), pink = [6, 0.55, 2.4], aqua = [0.5, 4.2, 4.4];
    this.box(gN, 263.1 + 2.6, 6.4, -173.56, 263.1 + 2.67, 23.3, -173.44, pink);
    this.box(gN, 259.0, par + 0.02, -177.06, 263.16, par + 0.08, -176.98, aqua); this.box(gN, 259.0, par + 0.02, -170.02, 263.16, par + 0.08, -169.94, aqua);
    this.box(gN, 263.12, 18.56, -177.0, 263.18, 18.62, -170.0, pink);
    this.box(gN, 262.64, 15.94, -186.5, 262.7, 16.0, -177.05, aqua); this.box(gN, 262.64, 15.94, -169.95, 262.7, 16.0, -160.5, aqua);
    // porch: travertine slab, two steps at the entrance, a low balustrade elsewhere, piers, the soffit with downlights,
    // the pink cove tube under the fascia, the script sign, the café's own sign over the doors
    const gT = this.G('stone', -173.5), porchY = 0.62;
    this.box(gT, 259.2, 0.15, -186.6, 262.6, porchY, -160.4, [1, 1, 1], ['bot']);
    this.box(gT, 262.6, 0.15, -175.6, 262.98, 0.463, -171.4, [1, 1, 1], ['bot']); this.box(gT, 262.98, 0.15, -175.6, 263.36, 0.306, -171.4, [1, 1, 1], ['bot']);
    for (const [z0, z1] of [[-186.6, -175.6], [-171.4, -160.4]]) { this.box(gS, 262.25, porchY, z0, 262.6, porchY + 0.55, z1, bW, null); this.box(gS, 262.2, porchY + 0.55, z0, 262.66, porchY + 0.62, z1, L(bT), null); }
    for (const z of [-161.0, -169.9, -177.1, -186.0]) this.box(gS, 262.12, porchY, z - 0.25, 262.6, 3.7, z + 0.25, L(bT), ['top', 'bot']);
    const gSf = this.G('paint', -173.5);
    this.quadN(this.G('glow', -173.5), [259.2, 3.7, -186.6], [262.6, 3.7, -186.6], [262.6, 3.7, -160.4], [259.2, 3.7, -160.4], [0, -1, 0], [0.62, 0.42, 0.3]);
    const gG = this.G('glow', -173.5), cyl = this._cyl8 || (this._cyl8 = new this.T.CylinderGeometry(1, 1, 1, 10));
    const glows = [];
    for (let z = -185.2; z < -161; z += 2.6) { this.put(gG, cyl, 260.9, 3.69, z, 0, [0.09, 0.02, 0.09], [9, 6.5, 3.8]); glows.push([260.9, 3.55, z, '#ffc27a']); }
    this.box(gN, 262.5, 3.64, -186.5, 262.62, 3.7, -160.5, pink);
    this.signQuad('bellamar', 262.66, 4.06, -173.5, 3.3, 0.64, 1, 0);
    this.signQuad('hotel', 263.15, 18.0, -173.5, 2.4, 0.7, 1, 0);
    // ground floor: the café front (warm-lit room behind big panes), double door; the porch side walls
    const fG = this.F('x', 259.2, 1);
    this.wall(fG, 160.4, 186.6, porchY, 3.7, bW, [
      { ua: 161.2, ub: 171.9, ya: porchY + 0.35, yb: 3.3, kind: 'shop', lit: 0.0, dep: 0.12 }, { ua: 172.5, ub: 174.5, ya: porchY, yb: 3.0, kind: 'door', lit: 0.0, dep: 0.25 },
      { ua: 175.1, ub: 185.8, ya: porchY + 0.35, yb: 3.3, kind: 'shop', lit: 0.0, dep: 0.12 }], { trim: bT, plinth: bP, plinthH: 0.35 });
    this.signQuad('cafe', 259.26, 3.42, -173.5, 2.2, 0.36, 1, 0);
    this.quadN(gS, [259.2, porchY, -160.4], [262.6, porchY, -160.4], [262.6, 3.7, -160.4], [259.2, 3.7, -160.4], [0, 0, -1], bW);
    this.quadN(gS, [259.2, porchY, -186.6], [262.6, porchY, -186.6], [262.6, 3.7, -186.6], [259.2, 3.7, -186.6], [0, 0, 1], bW);
    // back + the side wall that shows above MARISOL
    const fBk = this.F('x', 225, -1), hk = [];
    for (const y of [0.15, ...floorsB]) for (let u = -185.2; u < -162; u += 3.3) hk.push({ ua: u, ub: u + 1.5, ya: y + 1.0, yb: y + 2.5, dep: 0.12 });
    this.wall(fBk, -186.6, -160.4, 0.15, par, bW, hk, { trim: bT });
    const fBs = this.F('z', -186.6, -1), hs = [];
    for (let u = -258; u < -228; u += 4.2) hs.push({ ua: u, ub: u + 1.4, ya: 12.9, yb: 14.3, dep: 0.12 });
    this.wall(fBs, -262.6, -225, 12.25, par, bW, hs, { trim: bT });
    this.roof(225, -186.6, 262.6, -160.4, top, par - top, 71, { tank: true, para: 0xefe2dc });
    HX.addBox(225, -186.6, 259.2, -160.4, par, 'building');
    for (const z of [-161.0, -169.9, -177.1, -186.0]) HX.addCircle(262.36, z, 0.32, 'pier');
    for (const [z0, z1] of [[-186.6, -175.6], [-171.4, -160.4]]) HX.addBox(262.25, z0, 262.6, z1, 1.2, 'rail');
    HX.addGround(259.2, -186.6, 262.6, -160.4, porchY); HX.addGround(262.6, -175.6, 263.36, -171.4, porchY, 0.2, 'x');
    this.glowsList.push(...glows);

    /* ---------- A: MARISOL (south corner) ---------- */
    const aW = L(0xa3dbc6), aT = 0xf6f3ec, aA = L(0xf28e7f), aP = 0x7fb5a6;
    const fA = this.F('x', 266.6, 1), floorsA = [4.25, 7.6], parA = 12.25, topA = 10.95;
    const ha = [];
    for (const y of floorsA) ha.push({ ua: 187.3, ub: 198.8, ya: y + 0.95, yb: y + 2.45, kind: 'ribbon', dep: 0.16 });
    ha.push({ ua: 187.4, ub: 191.4, ya: 0.6, yb: 3.45, kind: 'shop', lit: 0.0, dep: 0.14 }, { ua: 191.8, ub: 193.5, ya: 0.15, yb: 3.0, kind: 'door', lit: 0.0, dep: 0.25 }, { ua: 193.9, ub: 198.8, ya: 0.6, yb: 3.45, kind: 'shop', lit: 0.0, dep: 0.14 });
    this.wall(fA, 186.6, 198.8, 0.15, parA, aW, ha, { trim: aT, plinth: aP });
    for (const y of floorsA) this.fbox(this.G('stucco', -192), fA, 186.9, 198.8, y + 2.55, y + 2.65, 0, 0.62, L(aT));
    for (const y of [11.25, 11.5, 11.75]) this.fbox(this.G('paint', -192), fA, 186.6, 198.8, y, y + 0.08, 0, 0.04, aA);
    this.fbox(this.G('stucco', -192), fA, 186.5, 198.8, parA, parA + 0.1, -0.3, 0.1, L(aT));
    const arcA = [
      { y0: 0.15, y1: 0.6, kind: 'wall', col: L(aP) }, { y0: 0.6, y1: 3.45, kind: 'glass', lit: 0.0 }, { y0: 3.45, y1: 5.2, kind: 'wall', col: aW },
      { y0: 5.2, y1: 6.7, kind: 'glass' }, { y0: 6.7, y1: 8.55, kind: 'wall', col: aW }, { y0: 8.55, y1: 10.05, kind: 'glass' }, { y0: 10.05, y1: parA, kind: 'wall', col: aW },
      { y0: 6.8, y1: 6.9, kind: 'slab', d: 0.62, col: L(aT) }, { y0: 10.15, y1: 10.25, kind: 'slab', d: 0.62, col: L(aT) }, { y0: parA, y1: parA + 0.1, kind: 'slab', d: 0.1, col: L(aT) },
      { y0: 11.25, y1: 11.33, kind: 'band', col: aA, out: 0.03 }, { y0: 11.5, y1: 11.58, kind: 'band', col: aA, out: 0.03 }, { y0: 11.75, y1: 11.83, kind: 'band', col: aA, out: 0.03 },
      { y0: 12.02, y1: 12.09, kind: 'neon', col: aqua, out: 0.12 }, { y0: 3.95, y1: 4.0, kind: 'neon', col: [5.5, 1.1, 2.6], out: 0.08 },
    ];
    this.arc(262.4, -198.8, 4.2, -Math.PI / 2, 0, arcA, { seg: 12 });
    const fAs = this.F('z', -203, -1), has = [];
    for (const y of floorsA) { has.push({ ua: -262.4, ub: -252.6, ya: y + 0.95, yb: y + 2.45, kind: 'ribbon', dep: 0.16 }); for (let u = -250.2; u < -226; u += 3.4) has.push({ ua: u, ub: u + 1.5, ya: y + 0.95, yb: y + 2.45, eb: 0.45, dep: 0.14 }); }
    has.push({ ua: -262.4, ub: -255.0, ya: 0.6, yb: 3.45, kind: 'shop', lit: 0.0, dep: 0.14 }, { ua: -240, ub: -238.6, ya: 0.15, yb: 2.4, kind: 'door', dep: 0.2 });
    this.wall(fAs, -262.4, -223, 0.15, parA, aW, has, { trim: aT, plinth: aP });
    for (const y of floorsA) this.fbox(this.G('stucco', -203), fAs, -262.4, -252.4, y + 2.55, y + 2.65, 0, 0.62, L(aT));
    for (const y of [11.25, 11.5, 11.75]) this.fbox(this.G('paint', -203), fAs, -262.4, -223, y, y + 0.08, 0, 0.04, aA);
    this.fbox(this.G('stucco', -203), fAs, -262.4, -222.9, parA, parA + 0.1, -0.3, 0.1, L(aT));
    this.box(this.G('neon', -203), 223, 12.02, -203.14, 262.4, 12.09, -203.08, aqua); this.box(this.G('neon', -192), 266.68, 12.02, -198.8, 266.74, 12.09, -186.7, aqua);
    // the return wall in front of the hotel (faces the café), and the back
    const fAn = this.F('z', -186.6, 1);
    this.wall(fAn, 262.6, 266.6, 0.15, parA, aW, [{ ua: 263.6, ub: 265.4, ya: 5.2, yb: 6.7, dep: 0.14 }, { ua: 263.6, ub: 265.4, ya: 8.55, yb: 10.05, dep: 0.14 }], { trim: aT, plinth: aP });
    const fAk = this.F('x', 223, -1), hak = [];
    for (const y of [0.15, ...floorsA]) for (let u = -201.6; u < -188; u += 3.4) hak.push({ ua: u, ub: u + 1.5, ya: y + 1.0, yb: y + 2.4, dep: 0.12 });
    this.wall(fAk, -203, -186.6, 0.15, parA, aW, hak, { trim: aT });
    this.roof(223, -203, 266.6, -186.6, topA, parA - topA, 72, {});
    // the gelateria: striped awning, its script neon, MARISOL in big letters on the parapet
    this.awning(266.6, -198.6, -187.0, 3.55, 1.9, [L(0x8fd8c6), L(0xf8f6f0)], 1, -192);
    this.signQuad('gelato', 266.68, 4.45, -192.8, 3.6, 0.65, 1, 0);
    this.signQuad('marisol', 266.72, 11.6, -192.6, 5.4, 1.1, 1, 0);
    this.signQuad('marisol', -0 + 236, 11.6, -203.1, 5.4, 1.1, 0, -1);
    HX.addBox(223, -203, 266.6, -186.6, parA, 'building');

    /* ---------- C: ATLÁNTICO (north corner) ---------- */
    const cW = L(0xf1d687), cT = 0xf8f5ee, cA = L(0xa996e0), cP = 0xb69c62;
    const fCc = this.F('x', 265.8, 1), floorsC = [4.25, 7.55, 10.85], parC = 15.35, topC = 14.15;
    const hcc = [];
    for (const y of floorsC) hcc.push(...holesRow([152.1, 155.0, 157.9], 1.7, y + 0.95, y + 2.55, 0.5));
    hcc.push({ ua: 151.4, ub: 155.3, ya: 0.6, yb: 3.4, kind: 'shop', lit: 0.0, dep: 0.14 }, { ua: 155.8, ub: 157.4, ya: 0.15, yb: 3.0, kind: 'door', lit: 0.0, dep: 0.25 }, { ua: 157.9, ub: 160.2, ya: 0.6, yb: 3.4, kind: 'shop', lit: 0.0, dep: 0.14 });
    this.wall(fCc, 151.2, 160.4, 0.15, parC, cW, hcc, { trim: cT, plinth: cP });
    for (const y of [14.45, 14.7]) this.fbox(this.G('paint', -156), fCc, 151.2, 160.4, y, y + 0.08, 0, 0.04, cA);
    this.fbox(this.G('stucco', -156), fCc, 151.2, 160.5, parC, parC + 0.1, -0.3, 0.1, L(cT));
    const lav = [2.6, 1.1, 6.2];
    const arcC = [
      { y0: 0.15, y1: 0.6, kind: 'wall', col: L(cP) }, { y0: 0.6, y1: 3.4, kind: 'glass', lit: 0.0 }, { y0: 3.4, y1: parC, kind: 'wall', col: cW },
      { y0: parC, y1: parC + 0.1, kind: 'slab', d: 0.1, col: L(cT) }, { y0: 14.45, y1: 14.53, kind: 'band', col: cA, out: 0.03 }, { y0: 14.7, y1: 14.78, kind: 'band', col: cA, out: 0.03 },
      { y0: 3.55, y1: 3.62, kind: 'slab', d: 0.9, col: L(cT) }, { y0: 15.2, y1: 15.27, kind: 'neon', col: lav, out: 0.12 },
    ];
    for (const y of floorsC) arcC.push({ y0: y + 1.1, y1: y + 2.4, kind: 'glass' }, { y0: y + 2.5, y1: y + 2.6, kind: 'slab', d: 0.5, col: L(cT) });
    // (glass courses override the wall behind them: split the wall course around them)
    const arcC2 = arcC.filter(c => !(c.kind === 'wall' && c.y0 === 3.4));
    let yy = 3.4; for (const y of floorsC) { arcC2.push({ y0: yy, y1: y + 1.1, kind: 'wall', col: cW }); yy = y + 2.4; } arcC2.push({ y0: yy, y1: parC, kind: 'wall', col: cW });
    this.arc(261.6, -151.2, 4.2, 0, Math.PI / 2, arcC2, { seg: 12 });
    const am = Math.PI / 4; this.box(this.G('neon', -150), 261.6 + Math.cos(am) * 4.32 - 0.04, 4.0, -151.2 + Math.sin(am) * 4.32 - 0.04, 261.6 + Math.cos(am) * 4.32 + 0.04, 15.1, -151.2 + Math.sin(am) * 4.32 + 0.04, lav);
    const fCn = this.F('z', -147, 1), hcn = [];
    for (const y of floorsC) for (let u = 226; u < 258; u += 3.5) hcn.push({ ua: u, ub: u + 1.5, ya: y + 0.95, yb: y + 2.55, eb: 0.42, dep: 0.14 });
    hcn.push({ ua: 254.5, ub: 261.4, ya: 0.6, yb: 3.4, kind: 'shop', lit: 0.0, dep: 0.14 }, { ua: 240, ub: 241.5, ya: 0.15, yb: 2.4, kind: 'door', dep: 0.2 });
    this.wall(fCn, 224, 261.6, 0.15, parC, cW, hcn, { trim: cT, plinth: cP });
    for (const y of [14.45, 14.7]) this.fbox(this.G('paint', -147), fCn, 224, 261.6, y, y + 0.08, 0, 0.04, cA);
    this.fbox(this.G('stucco', -147), fCn, 223.9, 261.6, parC, parC + 0.1, -0.3, 0.1, L(cT));
    this.box(this.G('neon', -147), 224, 15.2, -146.92, 261.6, 15.27, -146.86, lav); this.box(this.G('neon', -151), 265.88, 15.2, -160.3, 265.94, 15.27, -151.2, lav);
    const fCs = this.F('z', -160.4, -1);
    this.wall(fCs, -265.8, -262.6, 0.15, parC, cW, floorsC.map(y => ({ ua: -265.1, ub: -263.3, ya: y + 0.95, yb: y + 2.55, dep: 0.14 })), { trim: cT, plinth: cP });
    const fCk = this.F('x', 224, -1), hck = [];
    for (const y of [0.15, ...floorsC]) for (let u = -159; u < -148; u += 3.4) hck.push({ ua: u, ub: u + 1.5, ya: y + 1.0, yb: y + 2.4, dep: 0.12 });
    this.wall(fCk, -160.4, -147, 0.15, parC, cW, hck, { trim: cT });
    this.roof(224, -160.4, 265.8, -147, topC, parC - topC, 73, {});
    this.signQuad('atlantico', 265.88, 13.0, -155.6, 6.0, 1.0, 1, 0);
    this.signQuad('atlantico', 244, 13.0, -146.9, 6.0, 1.0, 0, 1);
    this.signQuad('bar', 265.9, 3.95, -153.2, 1.4, 0.68, 1, 0);
    this.signQuad('open', 265.72, 2.2, -159.0, 0.9, 0.45, 1, 0);
    this.signQuad('vacancy', 263.15, 5.2, -168.9, 1.5, 0.45, 1, 0);
    HX.addBox(224, -160.4, 265.8, -147, parC, 'building');
    // the yellow kerb line of the video along the block (painted kerb face + its top edge)
    const gk = this.G('paint', -175), yk = L(0xcfa63a);
    this.box(gk, 272.78, 0.0, -202.6, 273.02, 0.152, -147.4, yk, ['bot']);
  },
  // a canvas awning on a facade facing +x (front x), from z0 to z1, its top edge at y, projecting d: striped panels,
  // a scalloped valance, two thin rods
  awning(x, z0, z1, y, d, cols, dir, zc) {
    const g = this.G('fabric', zc), gm = this.G('metal', zc), n = Math.max(2, Math.round((z1 - z0) / 0.32)), drop = 0.9, sx = dir || 1;
    for (let k = 0; k < n; k++) {
      const za = z0 + (z1 - z0) * k / n, zb = z0 + (z1 - z0) * (k + 1) / n, c = cols[k % cols.length];
      this.quadN(g, [x, y, za], [x, y, zb], [x + sx * d, y - drop, zb], [x + sx * d, y - drop, za], [sx * drop, d, 0], c);
      this.quadN(g, [x + sx * d, y - drop, za], [x + sx * d, y - drop, zb], [x + sx * d, y - drop - 0.32, zb], [x + sx * d, y - drop - 0.32, za], [sx, 0, 0], c);
    }
    for (const z of [z0 + 0.1, z1 - 0.1]) this.box(gm, x, y - drop - 0.04, z - 0.02, x + sx * d, y - drop, z + 0.02, this.lin(0x26282b));
  },

  /* ================================================================= the café terrace ================================= */
  // template geometries (made once)
  tpl() {
    if (this._tp) return this._tp;
    const T = this.T, t = this._tp = {};
    t.canopy = new T.CylinderGeometry(0.05, 1.38, 0.44, 8, 3, true);
    { const p = t.canopy.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), r = Math.hypot(p.getX(k), p.getZ(k)), s = 1 + 0.06 * Math.sin((0.22 - y) / 0.44 * Math.PI); p.setX(k, p.getX(k) * s); p.setZ(k, p.getZ(k) * s); } t.canopy.computeVertexNormals(); }
    t.valance = new T.CylinderGeometry(1.38, 1.38, 0.17, 8, 1, true);
    t.cyl6 = new T.CylinderGeometry(1, 1, 1, 6); t.cyl8 = new T.CylinderGeometry(1, 1, 1, 8); t.cyl12 = new T.CylinderGeometry(1, 1, 1, 12, 1); t.cyl16 = new T.CylinderGeometry(1, 1, 1, 18, 1);
    t.cylOpen = new T.CylinderGeometry(1, 1, 1, 10, 1, true);
    t.box = new T.BoxGeometry(1, 1, 1); t.sph = new T.SphereGeometry(1, 10, 8); t.sphLo = new T.SphereGeometry(1, 6, 4);
    t.hoop = new T.TorusGeometry(0.2, 0.012, 4, 10, Math.PI);
    t.cone = new T.ConeGeometry(1, 1, 10, 1, true);
    return t;
  },
  // one bistro table with its chairs; seats are recorded for the diners
  table(x, z, n, ry, R, opt) {
    opt = opt || {};
    const t = this.tpl(), gw = this.G('wood', z), gm = this.G('metal', z), gma = this.G('marble', z), gf = this.G('fabric', z), gp = this.G('paint', z), gg = this.G('glassPlain', z), gl = this.G('glow', z);
    const iron = this.lin(0x1d1e20), top = opt.top || [1, 1, 1], hTop = opt.high ? 1.05 : 0.74;
    this.put(gma, t.cyl16, x, hTop, z, 0, [0.36, 0.03, 0.36], top, 'w');
    this.put(gm, t.cyl12, x, hTop - 0.025, z, 0, [0.37, 0.02, 0.37], this.lin(0x9b9488), 'w');
    this.put(gm, t.cyl6, x, hTop / 2, z, 0, [0.028, hTop - 0.04, 0.028], iron, 'w');
    this.put(gm, t.cyl12, x, 0.165, z, 0, [0.23, 0.03, 0.23], iron, 'w');
    // what is on the table: plates, glasses (wine / water / a cocktail), a candle in a hurricane glass, a menu card
    const pc = this.lin(0xf7f5f0);
    for (let k = 0; k < n; k++) {
      const a = ry + k * Math.PI * 2 / n, px = x + Math.sin(a) * 0.2, pz = z + Math.cos(a) * 0.2;
      if (R() < 0.8) this.put(gp, t.cyl16, px, hTop + 0.02, pz, 0, [0.105, 0.012, 0.105], pc, 'w');
      const gx = x + Math.sin(a + 0.6) * 0.24, gz = z + Math.cos(a + 0.6) * 0.24;
      if (R() < 0.85) this.put(gg, t.cyl8, gx, hTop + 0.075, gz, 0, [0.03, 0.12, 0.03], R() < 0.4 ? this.lin(0x8a2033) : R() < 0.5 ? this.lin(0xe6a54a) : [0.6, 0.66, 0.7], 'w');
    }
    this.put(gg, t.cylOpen, x, hTop + 0.08, z, 0, [0.045, 0.13, 0.045], [0.7, 0.72, 0.7], 'w');
    this.put(gl, t.cyl8, x, hTop + 0.05, z, 0, [0.022, 0.06, 0.022], [5.5, 2.6, 0.9], 'w');
    this.glowsList.push([x, hTop + 0.1, z, '#ffb45e']);
    // chairs: bentwood frame, rattan seat, a hoop back, facing the table
    const seat = R() < 0.5 ? this.lin(0xd8c39a) : this.lin(0x2f4f6e), frame = this.lin(opt.frame || 0x3a2a20);
    for (let k = 0; k < n; k++) {
      const a = ry + k * Math.PI * 2 / n + (R() - 0.5) * 0.25, d = opt.high ? 0.6 : 0.62, cx = x + Math.sin(a) * d, cz = z + Math.cos(a) * d, h = a + Math.PI;
      const sy = opt.high ? 0.78 : 0.47;
      this.put(gf, t.cyl12, cx, sy, cz, 0, [0.21, 0.04, 0.21], seat, 'w');
      for (const [lx, lz] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) {
        const ox = lx * Math.cos(h) + lz * Math.sin(h), oz = -lx * Math.sin(h) + lz * Math.cos(h);
        this.put(gw, t.cyl6, cx + ox * 1.1, (sy + 0.15) / 2, cz + oz * 1.1, 0, [0.014, sy - 0.15, 0.014], frame, 's');
      }
      // the back: behind the seat (away from the table), a hoop on two posts
      const bx = cx - Math.sin(h) * 0.19, bz = cz - Math.cos(h) * 0.19;
      this.put(gw, t.hoop, bx, sy + 0.24, bz, h, [1, 1.1, 1], frame, 's');
      for (const s of [-1, 1]) this.put(gw, t.cyl6, bx + Math.cos(h) * 0.19 * s, sy + 0.12, bz - Math.sin(h) * 0.19 * s, 0, [0.013, 0.26, 0.013], frame, 's');
      this.put(gw, t.box, bx, sy + 0.2, bz, h, [0.36, 0.05, 0.02], frame, 's');
      this.seats.push({ x: cx, z: cz, h, y: sy + 0.02, tx: x, tz: z, high: !!opt.high, used: false, cafe: opt.cafe || 'bellamar' });
    }
  },
  // a market umbrella (8 ribs, a scalloped valance, a wooden pole, a heavy base)
  umbrella(x, z, col, trim, R, opt) {
    opt = opt || {};
    const t = this.tpl(), gf = this.G('fabric', z), gw = this.G('wood', z), gm = this.G('metal', z), r = opt.r || 1, hh = opt.h || 2.55, ry = R() * 0.8;
    this.put(gf, t.canopy, x, hh, z, ry, [r, 1, r], col, 's', 0, 0, 1);
    this.put(gf, t.valance, x, hh - 0.3, z, ry, [r, 1, r], [col[0] * 0.94, col[1] * 0.94, col[2] * 0.94], 's', 0, 0, 1);
    if (trim) this.put(gf, t.valance, x, hh - 0.375, z, ry, [r * 1.004, 0.14, r * 1.004], trim, 's', 0, 0, 1);   // a piping along the hem
    this.put(gw, t.cyl6, x, hh / 2 + 0.2, z, 0, [0.026, hh + 0.12, 0.026], this.lin(0xc9a77a), 's');
    this.put(gw, t.sph, x, hh + 0.28, z, 0, 0.045, this.lin(0xc9a77a), 's');
    for (let k = 0; k < 8; k++) { const a = ry + k * Math.PI / 4 + Math.PI / 8; this.put(gw, t.box, x + Math.sin(a) * 0.66 * r, hh - 0.04, z + Math.cos(a) * 0.66 * r, a, [0.018, 0.018, 1.32 * r], this.lin(0xb58f60), 's', 0.31); }
    this.put(gm, t.cyl12, x, 0.2, z, 0, [0.26, 0.06, 0.26], this.lin(0x2a2b2e), 'w');
  },
  // a planter box (stucco, coral) with bougainvillea / greenery
  planter(x, z, w, d, col, R) {
    const gs = this.G('stucco', z), gpl = this.G('plant', z), c = this.lin(col || 0xe9a08f);
    this.box(gs, x - w / 2, 0.15, z - d / 2, x + w / 2, 0.75, z + d / 2, c, ['bot']);
    this.box(gs, x - w / 2 - 0.04, 0.75, z - d / 2 - 0.04, x + w / 2 + 0.04, 0.8, z + d / 2 + 0.04, this.lin(0xf4efe6), ['bot']);
    this.bush(x, 0.78, z, w * 0.5, 0.85, d * 0.5, R);
    HX.addBox(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0.8, 'planter');
  },
  // a clump of foliage: crossed + tilted alpha cards
  bush(x, y, z, rx, h, rz, R) {
    const g = this.G('plant', z), n = 6;
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI + R() * 0.4, ca = Math.cos(a), sa = Math.sin(a), w = Math.max(rx, rz) * 1.1;
      const ox = (R() - 0.5) * rx, oz = (R() - 0.5) * rz, hh = h * (0.7 + R() * 0.5), c = [0.85 + R() * 0.3, 0.85 + R() * 0.3, 0.85 + R() * 0.3];
      const u0 = R() * 0.5, v0 = R() * 0.3;
      this.quad(g, [x + ox - ca * w, y, z + oz - sa * w], [x + ox + ca * w, y, z + oz + sa * w], [x + ox + ca * w * 0.9, y + hh, z + oz + sa * w * 0.9], [x + ox - ca * w * 0.9, y + hh, z + oz - sa * w * 0.9], c, [u0, v0, u0 + 0.5, v0, u0 + 0.5, v0 + 0.7, u0, v0 + 0.7]);
    }
    // a top card
    this.quad(g, [x - rx, y + h * 0.75, z + rz], [x + rx, y + h * 0.75, z + rz], [x + rx, y + h * 0.85, z - rz], [x - rx, y + h * 0.85, z - rz], [1, 1, 1], [0, 0, 1, 0, 1, 1, 0, 1]);
  },
  // a deco street lamp: fluted post, a collar, a frosted globe (glow) on a curled arm
  decoLamp(x, z, R) {
    const t = this.tpl(), gm = this.G('metal', z), gl = this.G('glow', z), iron = this.lin(0x1f2a2a);
    this.put(gm, t.cyl12, x, 0.35, z, 0, [0.16, 0.4, 0.16], iron, 'w');
    this.put(gm, t.cyl8, x, 2.3, z, 0, [0.06, 3.9, 0.06], iron, 'w');
    for (const y of [0.6, 1.2, 4.2]) this.put(gm, t.cyl12, x, y, z, 0, [0.09, 0.06, 0.09], iron, 'w');
    this.put(gm, t.cyl8, x, 4.35, z, 0, [0.12, 0.08, 0.12], iron, 'w');
    this.put(gl, t.sph, x, 4.66, z, 0, [0.24, 0.3, 0.24], [7, 5.2, 3.2], 'w');
    this.put(gm, t.cone, x, 5.02, z, 0, [0.14, 0.12, 0.14], iron, 'w');
    this.glowsList.push([x, 4.66, z, '#ffd39a']);
    HX.addCircle(x, z, 0.18, 'pole');
  },
  // a festoon of bulbs (catenary from a to b, sag s)
  festoon(a, b, s, step) {
    const t = this.tpl(), z = (a[2] + b[2]) / 2, gl = this.G('glow', z), gm = this.G('metal', z), L = Math.hypot(b[0] - a[0], b[2] - a[2], b[1] - a[1]), n = Math.max(3, Math.round(L / (step || 0.55)));
    let prev = a;
    for (let k = 1; k <= n; k++) {
      const u = k / n, p = [HX.lerp(a[0], b[0], u), HX.lerp(a[1], b[1], u) - s * 4 * u * (1 - u), HX.lerp(a[2], b[2], u)];
      const mx = (p[0] + prev[0]) / 2, my = (p[1] + prev[1]) / 2, mz = (p[2] + prev[2]) / 2, dx = p[0] - prev[0], dy = p[1] - prev[1], dz = p[2] - prev[2], l = Math.hypot(dx, dy, dz);
      this.put(gm, t.box, mx, my, mz, Math.atan2(dx, dz), [0.008, 0.008, l], [0.02, 0.02, 0.02], 'w', -Math.asin(dy / l));
      if (k < n) { this.put(gl, t.sphLo, p[0], p[1] - 0.05, p[2], 0, 0.035, [6, 3.6, 1.6], 'w'); this.glowsList.push([p[0], p[1] - 0.05, p[2], '#ffc477']); }
      prev = p;
    }
  },
  terrace() {
    const R = this.rng(1907), palms = (window.HWorld && HWorld.palms) || [];
    const nearPalm = (x, z, d) => palms.some(p => Math.hypot(p.x - x, p.z - z) < d);
    const cream = this.lin(0xf4ecdc), aquaT = this.lin(0x5ec4b8), mint = this.lin(0x9fe0cf), white = this.lin(0xfaf8f2), lav = this.lin(0xc7b8f0), coral = this.lin(0xf29a88);
    // the café BELLAMAR: two rows in front of the hotel (the setback and the sidewalk), the entrance aisle kept clear
    for (const [x, z0, z1] of [[265.1, -185.0, -161.6], [268.15, -185.4, -161.2]]) {
      for (let z = z0; z <= z1 + 0.01; z += 3.05) {
        if (x < 266 && z > -177.0 && z < -170.0) continue;
        if (nearPalm(x, z, 1.7)) continue;
        const n = R() < 0.55 ? 2 : 4;
        this.table(x, z, n, n === 2 ? Math.PI / 2 * (R() < 0.5 ? 0 : 1) : Math.PI / 4, R, { cafe: 'bellamar' });
        this.umbrella(x, z, cream, aquaT, R);
      }
    }
    // the gelateria MARISOL: small tables under mint-and-white umbrellas
    for (let z = -201.0; z <= -189.0; z += 3.0) { if (nearPalm(268.3, z, 1.7)) continue; this.table(268.3, z, 2, Math.PI / 2, R, { cafe: 'marisol', top: this.lin(0xf4f1ea), frame: 0x8a8f93 }); this.umbrella(268.3, z, mint, white, R, { r: 0.85, h: 2.4 }); }
    // the ATLÁNTICO bar: high tables, lavender umbrellas
    for (let z = -158.6; z <= -149.0; z += 3.2) { if (nearPalm(268.3, z, 1.7)) continue; this.table(268.3, z, 2, 0, R, { high: true, cafe: 'atlantico' }); this.umbrella(268.3, z, lav, coral, R, { r: 0.9, h: 2.65 }); }
    // planters at the ends of the terrace, potted palms at the hotel steps, the host stand, the A-frame menu
    this.planter(267.2, -186.25, 1.6, 0.6, 0xef9f8e, R); this.planter(267.2, -160.75, 1.6, 0.6, 0xef9f8e, R);
    for (const z of [-176.0, -171.0]) { this.put(this.G('stucco', z), this.tpl().cyl12, 263.7, 0.45, z, 0, [0.28, 0.6, 0.24], this.lin(0xf2c1b6), 'w'); this.bush(263.7, 0.72, z, 0.35, 1.1, 0.35, R); }
    const gw = this.G('wood', -170), gpr = this.G('props', -170), t = this.tpl();
    this.box(gw, 263.6, 0.15, -170.0, 264.15, 1.2, -169.45, this.lin(0x2a1e16)); this.box(this.G('glow', -170), 263.7, 1.2, -169.9, 264.05, 1.22, -169.55, [4, 2.6, 1.4]);
    // A-frame menu board on the walkway (two boards leaning together)
    { const x = 270.55, z = -171.2, w = 0.32, gpz = gpr; const [u0, v0, u1, v1] = this.propUV('menu');
      for (const s of [-1, 1]) {
        const a = [x + s * 0.03, 1.05, z - w], b = [x + s * 0.03, 1.05, z + w], c = [x + s * 0.27, 0.15, z + w], d = [x + s * 0.27, 0.15, z - w];
        this.quadN(gpz, d, c, b, a, [s, 0.3, 0], [1, 1, 1], s > 0 ? [u1, v0, u0, v0, u0, v1, u1, v1] : [u0, v0, u1, v0, u1, v1, u0, v1]);
      }
      HX.addCircle(x, z, 0.35, 'sign'); }
    // the festoon: masts at the kerb side of the terrace, bulbs strung back to the hotel fascia
    const masts = [-185.6, -179.4, -172.9, -166.5, -161.0];
    for (const z of masts) { this.put(this.G('metal', z), t.cyl8, 269.85, 1.85, z, 0, [0.035, 3.4, 0.035], this.lin(0x1c1c1e), 'w'); HX.addCircle(269.85, z, 0.08, 'pole'); }
    for (let k = 0; k < masts.length; k++) {
      const z = masts[k]; this.festoon([262.62, 3.55, z + 0.6], [269.85, 3.45, z], 0.45);
      if (k + 1 < masts.length) this.festoon([269.85, 3.45, z], [269.85, 3.45, masts[k + 1]], 0.35);
    }
    for (const z of [-187.6, -159.4]) this.decoLamp(270.7, z, R);
    // the terrace floor: honed travertine tiles over the pavers (wet, reflective), a mosaic border
    const gs = this.G('stone', -173.5);
    this.quad(gs, [263.36, 0.153, -160.6], [269.4, 0.153, -160.6], [269.4, 0.153, -186.4], [263.36, 0.153, -186.4], [0.92, 0.9, 0.88], null, null, 1.8);
    this.box(this.G('paint', -173.5), 269.4, 0.15, -186.4, 269.55, 0.158, -160.6, this.lin(0x2f8f8a), ['bot']);
  },

  /* ================================================================= the boulevard ===================================== */
  // every other deco front on Ocean Drive's west side gets a real street level: a storefront wall standing 0.25 m proud of
  // the city facade (shop windows with lit, interior-mapped rooms, doors, a fascia band in a contrasting pastel, a plinth),
  // a deco canopy slab with a neon underline or striped awnings between the palms, a projecting neon sign, café tables
  boulevard() {
    const HW = this.HW || window.HWorld, R = this.rng(808), palms = HW.palms || [];
    const pal = [0xa3dbc6, 0xeda79c, 0xf1d687, 0xc5b3ea, 0x9fd0e8, 0xf6c39a, 0xf4efe6, 0xf3b6c8];
    const trims = [0xf6f3ec, 0xf9f6ef, 0x7fc8bf, 0xe58f8a, 0x8e7cc3];
    const signs = ['surf', 'palms', 'sol', 'pink', 'lido', 'deli', 'tides'];
    const awn = [[0xf2f0ea, 0x2f8f8a], [0xf2f0ea, 0xe0525a], [0xf2f0ea, 0x2b5fa8], [0xf7e7c8, 0xe58f3a], [0xf2f0ea, 0x6a4fb0]];
    const X = 269.25, CX = this.CORAL || { x0: 290, x1: 334, z0: 145, z1: 215 };
    for (const l of HW.lots || []) {
      if (l.park || l.crew || Math.abs(l.x1 - 269) > 0.6 || l.z1 < -280 || l.z0 > 280) continue;
      const z0 = l.z0 + 0.3, z1 = l.z1 - 0.3, len = z1 - z0, zc = (z0 + z1) / 2, f = this.F('x', X, 1);
      const body = this.lin(pal[Math.floor(R() * pal.length)]), trim = trims[Math.floor(R() * trims.length)], plinth = [0x6f7d86, 0x9a7a6a, 0x5f8f86, 0x8f6f9a][Math.floor(R() * 4)];
      // bays of 5.5-8 m: shop window + door, or a café front
      const holes = [], nb = Math.max(2, Math.round(len / 6.8)), bw = len / nb;
      for (let b = 0; b < nb; b++) {
        const u0 = -(z0 + b * bw) - bw, u1 = u0 + bw;     // facade u = -z (u grows toward -z)
        const door = R() < 0.5;
        if (door) { holes.push({ ua: u0 + 0.5, ub: u1 - 2.1, ya: 0.6, yb: 3.15, kind: 'shop', lit: 0.0, dep: 0.2 }, { ua: u1 - 1.8, ub: u1 - 0.5, ya: 0.15, yb: 2.85, kind: 'door', lit: 0.0, dep: 0.3 }); }
        else holes.push({ ua: u0 + 0.5, ub: u1 - 0.5, ya: 0.6, yb: 3.15, kind: 'shop', lit: 0.0, dep: 0.2 });
      }
      this.wall(f, -z1, -z0, 0.15, 4.3, body, holes, { trim, plinth, plinthH: 0.45 });
      const gS = this.G('stucco', zc), gP = this.G('paint', zc), gN = this.G('neon', zc);
      this.fbox(gP, f, -z1, -z0, 3.35, 3.95, 0, 0.06, this.lin(trims[(trims.indexOf(trim) + 2) % trims.length]));        // fascia band
      for (const z of [z0, z1]) this.box(gS, X - 0.25, 0.15, z - (z === z0 ? 0 : 0.25), X + 0.05, 4.3, z + (z === z0 ? 0.25 : 0), body);   // returns
      this.fbox(gS, f, -z1, -z0, 4.3, 4.42, -0.25, 0.08, this.lin(trim));
      const nearPalm = (za, zb) => palms.some(p => Math.abs(p.x - 269.5) < 1 && p.z > za - 0.8 && p.z < zb + 0.8);
      if (R() < 0.5) { // a deco canopy slab (cut around the palms) with a neon tube along its edge
        let za = z0 + 0.4;
        const cuts = palms.filter(p => Math.abs(p.x - 269.5) < 1 && p.z > z0 && p.z < z1).map(p => p.z).sort((a, b) => a - b);
        for (const pz of cuts.concat([z1 - 0.4])) {
          const zb = Math.min(pz - 0.9, z1 - 0.4); if (zb - za > 2) {
            this.box(gS, X, 3.95, za, X + 1.15, 4.12, zb, this.lin(trim));
            const nc = [[6, 0.6, 2.6], [0.6, 4.4, 4.6], [5.5, 3.6, 0.6], [3.2, 1.2, 6.5]][Math.floor(R() * 4)];
            this.box(gN, X + 1.15, 3.97, za, X + 1.2, 4.02, zb, nc);
          }
          za = pz + 0.9;
        }
      } else { // striped awnings over the bays clear of palms
        const c = awn[Math.floor(R() * awn.length)];
        for (let b = 0; b < nb; b++) { const za = z0 + b * bw + 0.4, zb = za + bw - 0.8; if (nearPalm(za, zb)) continue; this.awning(X, za, zb, 3.3, 1.35, [this.lin(c[0]), this.lin(c[1])], 1, (za + zb) / 2); }
      }
      // a projecting neon sign near one end
      const sz = R() < 0.5 ? z0 + 1.2 : z1 - 1.2;
      if (!nearPalm(sz - 0.3, sz + 0.3)) {
        const key = signs[Math.floor(R() * signs.length)];
        this.box(this.G('metal', sz), X, 4.75, sz - 0.07, X + 2.5, 5.75, sz + 0.07, this.lin(0x1b1c20));
        this.signQuad(key, X + 1.3, 5.25, sz + 0.075, 2.3, 0.82, 0, 1); this.signQuad(key, X + 1.3, 5.25, sz - 0.075, 2.3, 0.82, 0, -1);
        this.box(this.G('metal', sz), X, 5.6, sz - 0.02, X + 2.55, 5.65, sz + 0.02, this.lin(0x8a8d92));
      }
      HX.addBox(269.0, z0, X + 0.02, z1, 4.4, 'building');
      // café tables on some fronts
      if (R() < 0.45) {
        const col = this.lin([0xf4ecdc, 0xa3dbc6, 0xf3b6c8, 0xf1d687][Math.floor(R() * 4)]);
        for (let z = z0 + 2.5; z < z1 - 2; z += 3.4) { if (nearPalm(z - 1.2, z + 1.2)) continue; this.table(270.35, z, 2, 0, R, { cafe: 'blvd' }); this.umbrella(270.35, z, col, null, R, { r: 0.75, h: 2.35 }); }
      }
      this.glowsList.push([X + 0.6, 3.9, zc, '#ffcf96']);
    }
    // the yellow kerb along the whole west side (the video's painted curb)
    const yk = this.lin(0xcfa63a);
    for (let k = 0; k < 8; k++) { const za = -280 + k * 70 + 7.2, zb = za + 55.6; if (za < -203 && zb > -147) continue; this.box(this.G('paint', (za + zb) / 2), 272.78, 0.0, za, 273.02, 0.152, zb, yk, ['bot']); }
  },

  /* ================================================================= the beach side ==================================== */
  beachSide() {
    const R = this.rng(4711), t = this.tpl(), CO = { x0: 286, x1: 336, z0: 140, z1: 222 };
    const inCoral = (x, z) => x > CO.x0 && x < CO.x1 && z > CO.z0 && z < CO.z1;
    // the promenade: light travertine pavers, a coral-stone wall to the sand with openings, benches + bins facing the sea
    const wallC = this.lin(0xe8c3a7), cap = this.lin(0xf2e4d2);
    for (let k = 0; k < 8; k++) {
      const za = -280 + k * 70 + 7.5, zb = za + 55; if (zb < -275 || za > 275) continue;
      const segs = []; let z = za;
      while (z < zb) { const e = Math.min(zb, z + 22); segs.push([z, e]); z = e + 4.5; }
      for (const [a, b] of segs) {
        if (inCoral(293, (a + b) / 2) || (a < 12 && b > -12)) continue;
        const gs = this.G('stone', (a + b) / 2);
        this.quad(gs, [287.2, 0.07, b], [292.8, 0.07, b], [292.8, 0.07, a], [287.2, 0.07, a], [0.95, 0.93, 0.9], null, null, 1.6);
        const gw = this.G('stucco', (a + b) / 2);
        this.box(gw, 292.8, 0.0, a, 293.35, 0.62, b, wallC, ['bot']); this.box(gw, 292.72, 0.62, a, 293.43, 0.7, b, cap, ['bot']);
        HX.addBox(292.8, a, 293.35, b, 0.7, 'wall');
        // a bench (teak slats on cast legs) + a bin, every segment
        const bz = (a + b) / 2 + (R() - 0.5) * 6, gwd = this.G('wood', bz), gm = this.G('metal', bz), iron = this.lin(0x24302f);
        for (let s = 0; s < 4; s++) this.box(gwd, 291.55 + s * 0.12, 0.47, bz - 0.95, 291.65 + s * 0.12, 0.5, bz + 0.95, this.lin(0xb98a5c));
        for (let s = 0; s < 3; s++) this.put(gwd, t.box, 291.45, 0.62 + s * 0.12, bz, 0, [0.03, 0.08, 1.9], this.lin(0xb98a5c), 'w', 0, -0.2);
        for (const e of [-0.85, 0.85]) this.box(gm, 291.45, 0.07, bz + e - 0.04, 292.0, 0.47, bz + e + 0.04, iron);
        HX.addBox(291.45, bz - 0.95, 292.0, bz + 0.95, 0.6, 'bench');
        this.put(gm, t.cyl12, 291.75, 0.5, bz + 1.6, 0, [0.28, 0.86, 0.28], this.lin(0x2f5d56), 'w'); this.put(gm, t.cyl12, 291.75, 0.95, bz + 1.6, 0, [0.3, 0.05, 0.3], this.lin(0x1d1e20), 'w');
        HX.addCircle(291.75, bz + 1.6, 0.3, 'bin');
      }
    }
    // lifeguard towers: a pastel hut on stilts, a ramp, a flag
    const towers = [[318, -152, 0xf26aa5, 0xffd84d], [318, -232, 0x5cc8e8, 0xffffff], [318, -78, 0xffd84d, 0xf26aa5], [318, 82, 0x8f7bea, 0x7fe0c0], [318, 246, 0xff8a4d, 0x5cc8e8]];
    for (const [x, z, c1, c2] of towers) if (!inCoral(x, z)) this.tower(x, z, this.lin(c1), this.lin(c2));
    // the volleyball court (the game is in the crowd): posts, net, rope lines
    { const x = 306, z = -168, gm = this.G('metal', z), gk = this.G('fabric', z);
      for (const s of [-1, 1]) this.put(gm, t.cyl8, x, 1.25, z + s * 4.6, 0, [0.06, 2.5, 0.06], this.lin(0xd9d9d9), 'w');
      this.netMesh(x, 1.55, 2.43, z - 4.6, z + 4.6);
      this.box(this.G('paint', z), x - 0.03, 2.38, z - 4.6, x + 0.03, 2.45, z + 4.6, this.lin(0xf4f1ea));
      const rl = this.lin(0x2a5fa8); for (const [a, b, c, d] of [[x - 8, z - 4, x + 8, z - 3.95], [x - 8, z + 3.95, x + 8, z + 4], [x - 8, z - 4, x - 7.95, z + 4], [x + 7.95, z - 4, x + 8, z + 4]]) this.box(this.G('paint', z), a, 0.05, b, c, 0.075, d, rl, ['bot']);
      HX.addCircle(x, z - 4.6, 0.1, 'pole'); HX.addCircle(x, z + 4.6, 0.1, 'pole'); }
    // beach umbrellas + loungers in rows toward the water
    const um = [[0xf26aa5, 0xffffff], [0x2f8fd6, 0xffffff], [0xffd84d, 0xff8a4d], [0x2fb39a, 0xf4ecdc], [0xe0525a, 0xf4ecdc]];
    const nU = this.q === 'low' ? 14 : this.q === 'med' ? 24 : 36;
    for (let k = 0; k < nU; k++) {
      const x = 321 + (k % 3) * 3.4 + R() * 0.6, z = -262 + Math.floor(k / 3) * (230 / Math.ceil(nU / 3)) + R() * 2;
      if (inCoral(x, z) || Math.abs(z) < 14 || (Math.abs(x - 306) < 9 && Math.abs(z + 168) < 6)) continue;
      const c = um[k % um.length];
      this.beachUmbrella(x, z, this.lin(c[0]), this.lin(c[1]), R);
      for (const s of [-1, 1]) if (R() < 0.8) this.lounger(x + 0.4, z + s * 0.95, Math.PI / 2 + (R() - 0.5) * 0.2, R);
    }
    // the bike-share dock on the promenade, across from the café
    this.bikeDock(287.7, -214.0, R);
  },
  // a sports net: an alpha-tested square mesh (its own small mesh: the grid texture repeats along it)
  netMesh(x, y0, y1, z0, z1) {
    const T = this.T, [c, g] = this.canvas(64, 64); g.clearRect(0, 0, 64, 64); g.strokeStyle = '#151515'; g.lineWidth = 5; g.strokeRect(0, 0, 64, 64);
    const tx = this.ctex(c, true); tx.repeat.set((z1 - z0) / 0.1, (y1 - y0) / 0.1);
    const m = new T.MeshStandardMaterial({ map: tx, alphaTest: 0.4, transparent: false, side: T.DoubleSide, roughness: 0.9, color: 0xffffff }); m.userData.lin = true;
    const mesh = new T.Mesh(new T.PlaneGeometry(z1 - z0, y1 - y0), m); mesh.rotation.y = Math.PI / 2; mesh.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2); this.root.add(mesh);
    const band = new T.Mesh(new T.BoxGeometry(0.02, 0.07, z1 - z0), new T.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.7 })); band.position.set(x, y1 - 0.035, (z0 + z1) / 2); this.root.add(band);
  },
  tower(x, z, c1, c2) {
    const t = this.tpl(), gs = this.G('paint', z), gw = this.G('wood', z), gm = this.G('metal', z), gp = this.G('props', z), wood = this.lin(0xd8c4a2);
    for (const [dx, dz] of [[-1.1, -1.0], [1.1, -1.0], [-1.1, 1.0], [1.1, 1.0]]) this.box(gw, x + dx - 0.1, 0.05, z + dz - 0.1, x + dx + 0.1, 1.9, z + dz + 0.1, wood);
    this.box(gw, x - 1.6, 1.9, z - 1.5, x + 1.6, 2.05, z + 1.5, wood);                    // deck
    this.box(gs, x - 1.25, 2.05, z - 1.2, x + 1.15, 4.3, z + 1.2, c1, ['bot']);            // hut
    for (let k = 0; k < 3; k++) this.box(gs, x - 1.27, 2.5 + k * 0.55, z - 1.22, x + 1.17, 2.72 + k * 0.55, z + 1.22, c2, ['bot', 'top']);
    // the seaward window band (dark) + roof
    this.box(this.G('glassPlain', z), x + 1.16, 3.1, z - 1.0, x + 1.18, 3.95, z + 1.0, [0.6, 0.65, 0.7]);
    this.put(gs, t.box, x, 4.42, z, 0, [2.9, 0.12, 2.8], this.lin(0xf4f1ea), 'w', 0, 0.12);
    // rails, a ramp down to the sand, the red-cross panel, a flag
    for (const dz of [-1.5, 1.5]) this.box(gm, x - 1.6, 2.05, z + dz - 0.03, x + 1.6, 3.0, z + dz + 0.03, this.lin(0xf4f1ea), null);
    this.put(gw, t.box, x - 3.2, 1.0, z, 0, [3.6, 0.08, 1.0], wood, 'w', 0, -0.52);
    const [u0, v0, u1, v1] = this.propUV('guard'); this.quadN(gp, [x - 1.28, 2.6, z + 0.5], [x - 1.28, 2.6, z - 0.5], [x - 1.28, 3.6, z - 0.5], [x - 1.28, 3.6, z + 0.5], [-1, 0, 0], [1, 1, 1], [u0, v0, u1, v0, u1, v1, u0, v1]);
    this.put(gm, t.cyl6, x + 0.9, 5.3, z + 0.9, 0, [0.03, 2.2, 0.03], this.lin(0xd0d0d0), 'w');
    this.box(this.G('fabric', z), x + 0.93, 5.7, z + 0.9, x + 0.95, 6.3, z + 1.85, this.lin(0xe0303a));
    HX.addBox(x - 1.25, z - 1.15, x + 1.25, z + 1.15, 4.4, 'building');
  },
  beachUmbrella(x, z, c1, c2, R) {
    const t = this.tpl(), gf = this.G('fabric', z), gm = this.G('metal', z), tilt = (R() - 0.5) * 0.25, ry = R() * 6;
    for (let k = 0; k < 8; k++) { // 8 alternating gores
      const g = new this.T.CylinderGeometry(0.04, 1.15, 0.38, 8, 1, true, k * Math.PI / 4, Math.PI / 4);
      this.put(gf, g, x, 2.2, z, ry, 1, k % 2 ? c1 : c2, 's', tilt, 0, 1); g.dispose();
    }
    this.put(gm, t.cyl6, x, 1.1, z, 0, [0.022, 2.3, 0.022], this.lin(0xe8e8e8), 'w', tilt);
  },
  lounger(x, z, h, R) {
    const gm = this.G('metal', z), gf = this.G('fabric', z), t = this.tpl(), col = this.lin([0xf4f1ea, 0x2f8fd6, 0xf26aa5, 0x2fb39a][Math.floor(R() * 4)]);
    const fx = Math.sin(h), fz = Math.cos(h);
    this.put(gf, t.box, x, 0.32, z, h, [0.62, 0.06, 1.3], col, 'w');
    this.put(gf, t.box, x + fx * 0.78, 0.55, z + fz * 0.78, h, [0.62, 0.06, 0.65], col, 'w', -0.7);
    this.put(gm, t.box, x, 0.17, z, h, [0.66, 0.3, 1.9], this.lin(0xeeeeee), 'w');
  },
  bikeDock(x, z, R) {
    const T = this.T, t = this.tpl(), gm = this.G('metal', z), gr = this.G('rubber', z), gp = this.G('props', z);
    const wheel = this._wh || (this._wh = new T.TorusGeometry(0.33, 0.025, 6, 18));
    this.box(gm, x - 0.18, 0.07, z - 5.2, x + 0.18, 0.22, z + 5.2, this.lin(0x1aa37a));
    for (let k = 0; k < 8; k++) {
      const bz = z - 4.6 + k * 1.3, frame = this.lin(0x1aa37a);
      this.box(gm, x - 0.06, 0.22, bz - 0.05, x + 0.06, 0.95, bz + 0.05, this.lin(0x2a2b2e));       // dock post
      for (const dx of [-0.55, 0.55]) this.put(gr, wheel, x + 0.35 + dx, 0.4, bz + 0.25, Math.PI / 2, 1, [0.03, 0.03, 0.03], 'w');
      this.put(gm, t.box, x + 0.35, 0.62, bz + 0.25, Math.PI / 2, [0.05, 0.05, 1.05], frame, 'w', 0, 0.35);
      this.put(gm, t.box, x + 0.55, 0.85, bz + 0.25, Math.PI / 2, [0.05, 0.05, 0.6], frame, 'w');
      this.put(gm, t.box, x + 0.85, 1.02, bz + 0.25, 0, [0.04, 0.04, 0.5], this.lin(0x1d1e20), 'w');
      this.put(gm, t.box, x + 0.06, 0.95, bz + 0.25, 0, [0.22, 0.06, 0.12], this.lin(0x1d1e20), 'w');
    }
    this.box(gm, x - 0.3, 0.07, z + 5.4, x + 0.3, 2.1, z + 6.0, this.lin(0x1aa37a));
    const [u0, v0, u1, v1] = this.propUV('bike'); this.quadN(gp, [x + 0.31, 1.0, z + 6.0], [x + 0.31, 1.0, z + 5.4], [x + 0.31, 1.9, z + 5.4], [x + 0.31, 1.9, z + 6.0], [1, 0, 0], [1, 1, 1], [u0, v0, u1, v0, u1, v1, u0, v1]);
    HX.addBox(x - 0.3, z - 5.2, x + 1.0, z + 6.0, 1.1, 'bench');
  },

  /* ================================================================= palms ============================================ */
  // the city's palms (HWorld.palmMeshes: instanced trunk + fronds) get a detailed geometry: a smooth curved trunk with a
  // flared foot and leaf boots under the crown (bark), 18 V-folded pinnate fronds drooping with their length, 3 dead
  // fronds hanging along the trunk, a bunch of coconuts; the fronds sway in the wind (per-instance phase)
  palmGeo() {
    const T = this.T, Hh = 9.0, lean = 1.05, segR = 12, rings = 20;
    const P = [], N = [], U = [], I = [];
    const ctr = (t) => [lean * Math.pow(t, 1.7), Hh * t, 0];
    const rad = (t) => 0.17 + 0.16 * Math.exp(-t * 26) + 0.02 * (1 - t) + (t > 0.93 ? (t - 0.93) * 1.6 : 0);
    for (let r = 0; r <= rings; r++) {
      const t = r / rings, c = ctr(t), rr = rad(t) * (1 + 0.035 * Math.sin(t * 90));
      for (let s = 0; s <= segR; s++) {
        const a = s / segR * Math.PI * 2, nx = Math.cos(a), nz = Math.sin(a);
        P.push(c[0] + nx * rr, c[1], c[2] + nz * rr); N.push(nx, 0.08, nz); U.push(s / segR * 2, c[1] / 2.2);
      }
    }
    for (let r = 0; r < rings; r++) for (let s = 0; s < segR; s++) { const a = r * (segR + 1) + s, b = a + segR + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const top = ctr(1), trunk = { P, N, U, I };
    // leaf boots: short wedges around the top of the trunk; coconuts
    const addG = (dst, geo, m4) => { const nm = new T.Matrix3().getNormalMatrix(m4), v = new T.Vector3(), n = new T.Vector3(), b = dst.P.length / 3, p = geo.attributes.position, no = geo.attributes.normal, uv = geo.attributes.uv;
      for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k).applyMatrix4(m4); n.fromBufferAttribute(no, k).applyMatrix3(nm).normalize(); dst.P.push(v.x, v.y, v.z); dst.N.push(n.x, n.y, n.z); dst.U.push(uv.getX(k), uv.getY(k)); }
      const ix = geo.index; if (ix) for (let k = 0; k < ix.count; k++) dst.I.push(b + ix.getX(k)); else for (let k = 0; k < p.count; k++) dst.I.push(b + k); };
    const m = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion(), sv = new T.Vector3(), pv = new T.Vector3();
    const boot = new T.ConeGeometry(0.09, 0.55, 5, 1, true), nut = new T.SphereGeometry(0.11, 8, 6);
    for (let k = 0; k < 14; k++) { const a = k * 2.4, y = Hh - 0.6 + (k % 4) * 0.14, rr = 0.2; e.set(0.35 * Math.cos(a), 0, -0.35 * Math.sin(a)); q.setFromEuler(e); m.compose(pv.set(top[0] + Math.cos(a) * rr, y, Math.sin(a) * rr), q, sv.set(1, 1, 1)); addG(trunk, boot, m); }
    for (let k = 0; k < 6; k++) { const a = k * 1.1 + 0.4; m.compose(pv.set(top[0] + Math.cos(a) * 0.26, Hh - 0.25 - (k % 2) * 0.16, Math.sin(a) * 0.26), q.identity(), sv.set(1, 1.15, 1)); addG(trunk, nut, m); }
    const tg = new T.BufferGeometry();
    tg.setAttribute('position', new T.Float32BufferAttribute(trunk.P, 3)); tg.setAttribute('normal', new T.Float32BufferAttribute(trunk.N, 3)); tg.setAttribute('uv', new T.Float32BufferAttribute(trunk.U, 2)); tg.setIndex(trunk.I);
    // fronds
    const fP = [], fN = [], fU = [], fI = [], R = this.rng(5150);
    const frond = (az, el, L, dry) => {
      const segs = 10, base = [top[0], Hh + 0.05, 0], dh = [Math.cos(az), 0, Math.sin(az)], side = [-Math.sin(az), 0, Math.cos(az)];
      const u0 = dry ? 0.75 : 0, u1 = dry ? 1 : 0.75, droop = dry ? 0 : 0.3 + R() * 0.15;
      const b0 = fP.length / 3;
      for (let k = 0; k <= segs; k++) {
        const t = k / segs, s = t * L;
        const ang = dry ? -1.35 : el - droop * t * t * 3.2;   // the rachis bends down as it goes
        // integrate the curve
        const cx = Math.cos(el) * s * (dry ? 0.25 : 1) - (dry ? 0 : droop * s * t * 0.4), cy = dry ? -s * 0.95 : Math.sin(el) * s - droop * s * t * 1.4;
        const c = [base[0] + dh[0] * cx, base[1] + cy, base[2] + dh[2] * cx];
        const w = (dry ? 0.32 : 0.62) * Math.sin(Math.min(1, t * 1.25 + 0.06) * Math.PI) + 0.04, fold = (dry ? 0.05 : 0.16) * w / 0.62;
        // three verts across: left edge (lower), rachis, right edge (lower) = an inverted V
        for (const sgn of [-1, 0, 1]) {
          const ex = side[0] * w * sgn, ez = side[2] * w * sgn, ey = sgn ? -fold - w * 0.1 : 0;
          fP.push(c[0] + ex, c[1] + ey, c[2] + ez);
          const up = Math.cos(ang), nx0 = -Math.sin(ang) * dh[0], nz0 = -Math.sin(ang) * dh[2];
          fN.push(nx0 + side[0] * sgn * 0.45, up, nz0 + side[2] * sgn * 0.45);
          fU.push(u0 + (sgn + 1) / 2 * (u1 - u0), 1 - t);
        }
        if (k < segs) { const a = b0 + k * 3, b = a + 3; fI.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2); }
      }
    };
    for (let k = 0; k < 18; k++) { const tier = k % 3; frond(k * 2.4 + R() * 0.3, [0.75, 0.25, -0.2][tier] + (R() - 0.5) * 0.2, 3.3 + R() * 1.1 - tier * 0.2, false); }
    for (let k = 0; k < 3; k++) frond(k * 2.1 + 0.7, 0, 2.2 + R() * 0.5, true);
    const fg = new T.BufferGeometry();
    fg.setAttribute('position', new T.Float32BufferAttribute(fP, 3)); fg.setAttribute('normal', new T.Float32BufferAttribute(fN, 3)); fg.setAttribute('uv', new T.Float32BufferAttribute(fU, 2)); fg.setIndex(fI);
    fg.computeVertexNormals();
    return { trunk: tg, fronds: fg };
  },
  palms(HW) {
    const T = this.T, pm = HW.palmMeshes; if (!pm || !pm[0] || !pm[1]) return;
    const g = this.palmGeo();
    this._palmOld = { tg: pm[0].geometry, fg: pm[1].geometry, fm: pm[1].material };
    pm[0].geometry = g.trunk; pm[1].geometry = g.fronds;
    const tm = pm[0].material; tm.map = this.loadTex('tex_bark', true); tm.normalMap = this.loadTex('nrm_bark', false); tm.normalScale = new T.Vector2(1, 1);
    tm.color.setRGB(0.9, 0.84, 0.78); tm.userData.lin = true; tm.roughness = 0.92; tm.needsUpdate = true;
    const fm = new T.MeshStandardMaterial({ map: this.leafTex || (this.leafTex = this.makeLeafAtlas()), alphaTest: 0.42, side: T.DoubleSide, roughness: 0.72, metalness: 0, color: 0xffffff, envMap: HW.envMap || null, envMapIntensity: 0.5 });
    fm.userData.lin = true;
    const U = this.palmU = { uTime: { value: 0 }, uWind: { value: 1 } };
    fm.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uWind;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
          float bcPh = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
          #else
          float bcPh = 0.0;
          #endif
          float bcK = max(0.0, length(vec2(transformed.x - 1.05, transformed.z))) * 0.055 * uWind;
          transformed.x += (sin(uTime * 1.3 + bcPh) * 0.7 + sin(uTime * 3.1 + bcPh * 2.0 + transformed.z) * 0.3) * bcK;
          transformed.z += cos(uTime * 1.07 + bcPh) * bcK * 0.6;
          transformed.y += sin(uTime * 2.3 + bcPh + transformed.x * 1.7) * bcK * 0.45;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        { float bcBack = max( dot( -normal, directionalLights[ 0 ].direction ), 0.0 ); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.0, 0.95, 0.6) * directionalLights[ 0 ].color * bcBack * 0.35; }
        #endif`);
    };
    fm.customProgramCacheKey = () => 'bcFrond';
    pm[1].material = fm;
    pm[0].geometry.computeBoundingSphere(); pm[1].geometry.computeBoundingSphere();
    // instanced meshes are culled by the template's sphere: these span the city
    pm[0].frustumCulled = false; pm[1].frustumCulled = false;
  },

  /* ================================================================= the crowd ========================================= */
  // ~110 people on 'high' (60 % on 'med', 35 % on 'low'): café diners (seated, talking / sipping / laughing), two waiters,
  // strollers and couples on both sidewalks, chatting groups, phone filmers, sunbathers, people sitting on towels,
  // joggers on the wet sand, a volleyball game. Distance LOD: hidden past 150 m, posed every 4th frame past 55 m.
  beachY(x) { return x < 330 ? 0.05 : 0.05 - (x - 330) / 34 * 3.05; },
  mkRig(seed) {
    if (!window.HModels || !HModels.person) return null;
    const rig = HModels.person('civ', { seed: seed % 32 }); this.dyn.add(rig.group); return rig;
  },
  addP(o) {
    if (!o.rig) return null;
    o.t = o.t || 0; o.k = o.k === undefined ? 1 : o.k; o.ph = Math.random() * 10; o.tick = (this.people.length % 4);
    o.y0 = o.y0 || 0; this.place(o); this.people.push(o); return o;
  },
  place(o) { const g = o.rig.group; g.position.set(o.x, (o.beach ? this.beachY(o.x) : HX.groundY(o.x, o.z)) + o.y0, o.z); g.rotation.y = o.h; },
  crowd() {
    const R = this.rng(2024), q = this.q, dens = q === 'low' ? 0.35 : q === 'med' ? 0.6 : 1;
    let sd = 1; const seed = () => (sd = (sd * 7 + 3) % 97);
    // diners
    // diners: the café BELLAMAR first (the video's terrace is full), then the other terraces, up to a cap per quality
    const cap = q === 'low' ? 14 : q === 'med' ? 26 : 56, order = this.seats.slice().sort((a, b) => (a.cafe === 'bellamar' ? 0 : 1) - (b.cafe === 'bellamar' ? 0 : 1) + (R() - 0.5) * 0.5);
    let nd = 0;
    for (const s of this.seats) s.used = false;
    for (const s of order) {
      if (nd >= cap || R() > (s.cafe === 'bellamar' ? 0.8 : 0.55)) continue; nd++;
      const rig = this.mkRig(seed()); if (!rig) return;
      rig.base = s.high ? 'stool' : 'sitLow'; rig.seatY = s.y; rig.surfY = s.high ? 1.07 : 0.76; rig.surfZ = s.high ? 0.42 : 0.46;
      if (rig.glass) rig.glass.visible = R() < 0.5;
      s.used = true; this.addP({ kind: 'diner', rig, x: s.x, z: s.z, h: s.h, seat: s, pose: rig.base, k: 0.5 + R() * 0.5, t: R() * 9, next: 2 + R() * 6 });
    }
    // waiters (white shirts: the 'civ' seeds with light tops are fine), from the hotel door to the tables and back
    for (let k = 0; k < (dens < 0.5 ? 1 : 2); k++) { const rig = this.mkRig(11 + k * 13); if (!rig) return; this.addP({ kind: 'waiter', rig, x: 266.6, z: -173.5 + k * 4, h: 0, pose: 'idle', speed: 1.25, wait: 1 + k * 3, route: null }); }
    // strollers: west sidewalk lanes (x 270.95 south / 272.25 north), the east promenade (x 289.3 / 290.6)
    const lanes = [[271.2, -1, -262, -96], [272.35, 1, -262, -96], [289.1, -1, -262, -14], [290.2, 1, -262, -14]];
    const nW = Math.round(24 * dens);
    for (let k = 0; k < nW; k++) {
      const L = lanes[k % 4], z = HX.lerp(L[2] + 4, L[3] - 4, R()), sp = 1.15 + R() * 0.45;
      if (Math.abs(z - this.start.z) < 6 && L[0] < 280) continue;
      const rig = this.mkRig(seed()); if (!rig) return;
      this.addP({ kind: 'walk', rig, x: L[0], z, h: L[1] > 0 ? 0 : Math.PI, dir: L[1], lane: L[0], z0: L[2], z1: L[3], speed: sp, pose: 'walk', k: sp / 1.4 });
      if (R() < 0.35) { const r2 = this.mkRig(seed()); this.addP({ kind: 'walk', rig: r2, x: L[0] + (L[1] > 0 ? 0.62 : -0.62), z: z + 0.15, h: L[1] > 0 ? 0 : Math.PI, dir: L[1], lane: L[0] + (L[1] > 0 ? 0.62 : -0.62), z0: L[2], z1: L[3], speed: sp, pose: 'walk', k: sp / 1.4 }); }
    }
    // chatting groups (a circle of 2-4, facing its centre)
    const groups = [[271.6, -153.2, 3], [271.2, -197.5, 2], [290.0, -186.0, 3], [289.8, -158.0, 2], [300.5, -205, 3], [298.0, -141.0, 4]];
    for (const [gx, gz, n] of groups) {
      if (R() > dens + 0.15) continue;
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2 + R() * 0.4, x = gx + Math.sin(a) * 0.62, z = gz + Math.cos(a) * 0.62, rig = this.mkRig(seed()); if (!rig) return;
        this.addP({ kind: 'chat', rig, x, z, h: a + Math.PI, beach: gx > 292, pose: 'talk', k: 0.4, t: R() * 9, next: 2 + R() * 5 });
      }
    }
    // phone filmers by the café (they turn and film whatever the commotion is - the NOX, the cruisers, the chopper)
    for (const [x, z] of [[270.2, -168.2], [270.5, -183.4], [272.6, -165.0]]) { const rig = this.mkRig(seed()); if (!rig) return; this.addP({ kind: 'film', rig, x, z, h: Math.PI / 2, pose: 'idle', k: 1, film: 0 }); this.phone(rig); }
    // the beach: sunbathers on towels, people sitting, joggers, a volleyball game
    const nB = Math.round((q === 'high' ? 16 : 11) * dens);
    for (let k = 0; k < nB; k++) {
      const x = 297 + R() * 30, z = -250 + R() * 190; if (Math.abs(x - 306) < 7 && Math.abs(z + 168) < 6) continue;
      const rig = this.mkRig(seed()); if (!rig) return;
      const lie = R() < 0.6, h = R() * 0.6 - 0.3 + (lie ? 0 : Math.PI);
      this.towel(x, z, h, R);
      if (lie) this.addP({ kind: 'sun', rig, x, z, h, beach: true, y0: 0.02, pose: 'sleep', k: 0.8 + R() * 0.2 });
      else { rig.base = 'sitLow'; rig.seatY = 0.12; rig.surfY = 0.1; this.addP({ kind: 'sit', rig, x, z, h, beach: true, y0: 0, pose: 'sitLow', k: 0.2 + R() * 0.8, t: R() * 9, next: 3 }); }
    }
    for (let k = 0; k < Math.round(4 * dens); k++) { const rig = this.mkRig(seed()); if (!rig) return; const dir = k % 2 ? 1 : -1; this.addP({ kind: 'jog', rig, x: 349 + k * 0.7, z: -250 + R() * 200, h: dir > 0 ? 0 : Math.PI, dir, lane: 349 + k * 0.7, z0: -270, z1: -20, speed: 3.0 + R() * 0.6, beach: true, pose: 'run', k: 0.8 }); }
    if (dens > 0.5 || q !== 'low') {
      const vb = this.volley = { x: 306, z: -168, ball: null, t: 0, from: 0, to: 2, players: [] };
      const spots = [[301.5, -170.2], [301.8, -165.6], [310.4, -170.0], [310.2, -165.8]];
      spots.forEach(([x, z], k) => { const rig = this.mkRig(seed()); if (!rig) return; vb.players.push(this.addP({ kind: 'volley', rig, x, z, h: x < 306 ? Math.PI / 2 : -Math.PI / 2, beach: true, pose: 'idle', k: 1, hx: x, hz: z })); });
      const T = this.T, ball = new T.Mesh(new T.SphereGeometry(0.11, 12, 8), new T.MeshStandardMaterial({ color: 0xf6f2e6, roughness: 0.6 }));
      ball.material.userData.lin = true; this.dyn.add(ball); vb.ball = ball;
    }
  },
  // a towel on the sand under a person
  towel(x, z, h, R) {
    const T = this.T, k = R() < 0.5 ? 'towel1' : 'towel2', [u0, v0, u1, v1] = this.propUV(k);
    const g = this._towelG || (this._towelG = new T.PlaneGeometry(0.9, 1.8)), m = this.M.props;
    const mesh = new T.Mesh(g.clone(), m); const uv = mesh.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    mesh.geometry.setAttribute('color', new T.Float32BufferAttribute(new Array(uv.count * 3).fill(1), 3));
    mesh.rotation.set(-Math.PI / 2, 0, h); mesh.position.set(x, this.beachY(x) + 0.012, z - 0.25 * Math.cos(h)); mesh.receiveShadow = true; this.dyn.add(mesh);
  },
  // a phone in the right hand, its screen lit
  phone(rig) {
    const T = this.T; if (!rig.handR) return;
    const m = new T.Mesh(this._phG || (this._phG = new T.BoxGeometry(0.075, 0.15, 0.009)), this._phM || (this._phM = (() => { const x = new T.MeshStandardMaterial({ color: 0x111215, roughness: 0.3, emissive: 0x9fc6ff, emissiveIntensity: 0.35 }); x.userData.lin = true; return x; })()));
    m.position.set(0, 0.02, 0.05); rig.handR.add(m); rig.phoneM = m;
  },
  // per frame: LOD, behaviours, reactions to cars
  updCrowd(dt) {
    const H = this.H, cam = H.camera; if (!cam || !this.people.length) return;
    const cx = cam.position.x, cz = cam.position.z, t = this.time, fr = (this._fr = (this._fr || 0) + 1);
    const cars = this._cars || (this._cars = []); cars.length = 0;
    try { for (const v of (H.allCars ? H.allCars() : [])) { const sp = HVehicle.speed(v); if (sp > 4) cars.push(v); } } catch (e) { }
    const pl = H.player;
    for (const o of this.people) {
      const g = o.rig.group, d = Math.hypot(o.x - cx, o.z - cz);
      // reactions: a car coming at speed -> run (walkers, chatters) / duck (diners) / stagger + fall when hit
      if (cars.length && d < 120 && o.kind !== 'sun' && o.kind !== 'jog') {
        for (const v of cars) {
          const dx = o.x - v.x, dz = o.z - v.z, dd = Math.hypot(dx, dz); if (dd > 11) continue;
          const sp = HVehicle.speed(v), fx = Math.sin(v.h), fz = Math.cos(v.h), ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
          if (dd < 1.4 && sp > 5 && !o.down) { o.down = 1.6; o.fvx = fx * Math.min(sp, 14) * 0.6; o.fvz = fz * Math.min(sp, 14) * 0.6; if (window.HAudio && HAudio.sfx) try { HAudio.sfx('hit'); } catch (e) { } break; }
          if (ahead > -1 && side < 3.2 && !o.flee && !o.down) this.spook(o, v.x, v.z);
        }
      }
      if (o.down > 0) { o.down -= dt; o.x += o.fvx * dt; o.z += o.fvz * dt; o.fvx *= 0.9; o.fvz *= 0.9; o.pose = 'fall'; o.k = HX.clamp(1 - o.down / 1.6, 0, 1); if (o.down <= 0) { o.down = 0; o.flee = 0; o.after = 'cover'; o.coverT = 4; } }
      else if (o.flee > 0) {
        o.flee -= dt; const sp = 4.2; o.x += Math.sin(o.h) * sp * dt; o.z += Math.cos(o.h) * sp * dt; o.pose = 'run'; o.k = 1;
        const r = HX.resolveCircle(o.x, o.z, 0.35); o.x = r.x; o.z = r.z;
        if (o.flee <= 0) { o.flee = 0; o.coverT = 2.5 + Math.random() * 3; o.after = Math.random() < 0.5 ? 'cover' : 'film'; }
      } else if (o.coverT > 0) {
        o.coverT -= dt; o.pose = o.after === 'film' ? 'idle' : 'cover'; o.k = 1;
        if (o.after === 'film') this.faceFilm(o);
        if (o.coverT <= 0) { o.coverT = 0; if (o.seat) { o.x = o.seat.x; o.z = o.seat.z; o.h = o.seat.h; o.pose = o.rig.base; } else if (o.kind === 'walk') { o.lane = o.lane; } }
      } else this.behave(o, dt, t);
      // LOD
      const vis = d < (this.q === 'high' ? 100 : 75) && !o.hide; if (g.visible !== vis) g.visible = vis; if (!vis) continue;
      // shadows: real shadow-map casters only close by (draw calls), the blob further out, nothing past 60 m
      const cast = d < (this.q === 'high' ? 28 : 18); if (o.rig.mesh && o.rig.mesh.castShadow !== cast && (window.HReal && HReal.on)) o.rig.mesh.castShadow = cast;
      if (d > 55 && ((fr + o.tick) & 3)) { this.place(o); continue; }
      this.place(o);
      try { o.rig.setPose(o.pose, t + o.ph, o.k); if (o.blend && o.rig.blendPose) o.rig.blendPose(o.blend, t + o.ph, o.bk || 1, 1, 'upper'); } catch (e) { o.pose = 'idle'; }
      if (d > 40 && o.rig.shadow) o.rig.shadow.visible = false;
    }
    if (this.volley) this.updVolley(dt);
  },
  spook(o, sx, sz) {
    if (o.kind === 'diner') { o.coverT = 2.5 + Math.random() * 2; o.after = 'cover'; o.rig.base = undefined; return; }
    let a = Math.atan2(o.x - sx, o.z - sz); a += (Math.random() - 0.5) * 0.8; o.h = a; o.flee = 1.6 + Math.random() * 1.2;
  },
  // the commotion to film: the box-in, the player's car, the chopper
  faceFilm(o) {
    const H = this.H, tgt = (this.heli && this.heli.active && Math.hypot(this.heli.x - o.x, this.heli.z - o.z) < 140) ? this.heli : (H.car || H.player);
    if (!tgt) return; o.h = Math.atan2(tgt.x - o.x, tgt.z - o.z);
    o.blend = 'aim'; o.bk = 0.85; if (o.rig) o.rig.aimPitch = this.heli && tgt === this.heli ? 0.6 : 0.12;
  },
  behave(o, dt, t) {
    o.blend = null;
    if (o.kind === 'diner') {
      if (o.rig.base === undefined) o.rig.base = o.seat.high ? 'stool' : 'sitLow';
      o.x = o.seat.x; o.z = o.seat.z; o.h = o.seat.h;
      o.next -= dt; if (o.next <= 0) { const r = Math.random(); o.pose = r < 0.4 ? 'talk' : r < 0.55 ? 'laugh' : r < 0.72 && o.rig.glass && o.rig.glass.visible ? 'sip' : o.rig.base; o.k = o.pose === 'talk' ? 0.3 + Math.random() * 0.7 : o.pose === o.rig.base ? 0.4 + Math.random() * 0.7 : 0.7; o.next = 3 + Math.random() * 7; }
    } else if (o.kind === 'walk' || o.kind === 'jog') {
      o.pose = o.kind === 'jog' ? 'run' : 'walk';
      // back to the lane, along it, turn at the ends; step around the player and obstacles
      o.x += (o.lane - o.x) * Math.min(1, dt * 1.5);
      o.z += o.dir * o.speed * dt; o.h = o.dir > 0 ? 0 : Math.PI;
      const pl = this.H.player; if (pl && Math.abs(pl.z - o.z) < 1.6 && Math.abs(pl.x - o.x) < 0.8 && !pl.inCar) o.x += (o.x >= pl.x ? 1 : -1) * dt * 2.2;
      if (!o.beach) { const r = HX.resolveCircle(o.x, o.z, 0.3); o.x = r.x; o.z = r.z; }
      if (o.z > o.z1) { o.dir = -1; o.z = o.z1; } else if (o.z < o.z0) { o.dir = 1; o.z = o.z0; }
      o.k = o.speed / (o.kind === 'jog' ? 3.2 : 1.4);
    } else if (o.kind === 'chat' || o.kind === 'sit') {
      o.next -= dt; if (o.next <= 0) { const r = Math.random(); o.pose = o.kind === 'sit' ? (r < 0.5 ? 'talk' : 'sitLow') : (r < 0.6 ? 'talk' : r < 0.75 ? 'laugh' : 'idle'); o.k = 0.2 + Math.random() * 0.8; o.next = 3 + Math.random() * 6; }
    } else if (o.kind === 'film') {
      o.film = (o.film || 0) + dt; if (this.filming || (this.heli && this.heli.active)) { this.faceFilm(o); o.pose = 'idle'; } else { o.pose = 'idle'; o.h = Math.PI / 2 + Math.sin(t * 0.2 + o.ph) * 0.4; if (o.rig.phoneM) { o.blend = 'aim'; o.bk = 0.35; o.rig.aimPitch = -0.35; } }
    } else if (o.kind === 'waiter') this.waiter(o, dt);
    else if (o.kind === 'sun') { o.pose = 'sleep'; }
  },
  waiter(o, dt) {
    if (o.wait > 0) { o.wait -= dt; o.pose = 'idle'; return; }
    if (!o.route) {
      const used = this.seats.filter(s => s.used && s.cafe === 'bellamar'); const s = used[Math.floor(Math.random() * used.length)] || { tx: 266.6, tz: -170 };
      const lane = 266.6, tz = s.tz, back = Math.random() < 0.5;
      o.route = [[263.9, -173.5], [lane, -173.5], [lane, tz], [s.tx < 266 ? s.tx + 0.95 : s.tx - 0.95, tz], [lane, tz], [lane, -173.5], [263.9, -173.5], [261.2, -173.5]]; o.ri = 0; o.stay = back ? 4 : 2.5;
    }
    const [tx, tz] = o.route[o.ri], dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz);
    if (d < 0.08) { o.ri++; if (o.ri === 4) o.wait = o.stay; if (o.ri >= o.route.length) { o.route = null; o.wait = 3 + Math.random() * 4; } return; }
    const st = Math.min(d, o.speed * dt); o.x += dx / d * st; o.z += dz / d * st; o.h = Math.atan2(dx, dz); o.pose = 'walk'; o.k = o.speed / 1.4;
  },
  updVolley(dt) {
    const v = this.volley, b = v.ball, P = v.players; if (!b || P.length < 4) return;
    v.t += dt; const dur = 1.55, u = Math.min(1, v.t / dur), A = P[v.from], B = P[v.to];
    const ax = A.x, az = A.z, bx = B.x, bz = B.z;
    b.position.set(HX.lerp(ax, bx, u), 2.1 + Math.sin(u * Math.PI) * 4.6, HX.lerp(az, bz, u));
    for (const p of P) { p.pose = 'idle'; p.h = p.hx < v.x ? Math.PI / 2 : -Math.PI / 2; p.x += (p.hx - p.x) * Math.min(1, dt * 2); p.z += (p.hz - p.z) * Math.min(1, dt * 2); }
    B.pose = u > 0.6 ? 'cheer' : 'idle'; B.k = u > 0.6 ? (u - 0.6) * 2.5 : 1;
    if (u >= 1) { v.from = v.to; const side = P[v.from].hx < v.x; const opts = [0, 1, 2, 3].filter(k => (P[k].hx < v.x) !== side); v.to = opts[Math.floor(Math.random() * opts.length)]; v.t = 0; }
  },
  // public: the people near (x, z) react (run / duck / film)
  scatter(x, z, r) { r = r || 12; for (const o of this.people) if (Math.hypot(o.x - x, o.z - z) < r && !o.down && o.kind !== 'sun') this.spook(o, x, z); },

  /* ================================================================= parked cars ======================================= */
  // cars at both kerbs of the boulevard (HVehicle rigs: they get shoved, dented, pushed around by the chase)
  parkCars() {
    if (!window.HVehicle) return;
    const R = this.rng(99), q = this.q, kinds = ['sedan', 'coupe', 'lux', 'sedan', 'van', 'coupe'], cols = [0x15161a, 0xe9e9ec, 0x9aa0a6, 0x6e1420, 0x1f4b57, 0x2a2d33, 0xd8c9a6, 0x0e2340];
    const spots = [];
    for (let z = -268; z < 270; z += 6.4) {
      const a = Math.abs(((z + 280) % 70 + 70) % 70 - 35); if (a > 27) continue;                    // not on the crossings
      if (z > -207 && z < -143) { if (z > -166 && z < -150) spots.push([274.35, z, 0]); }             // west kerb by the café: only north of the terrace (the NOX + box-in stay clear)
      else if (R() < 0.35) spots.push([274.35, z, 0]);
      if (z > -12 && z < 12) continue;
      if ((z > -210 && z < -140) ? R() < 0.7 : R() < 0.3) spots.push([285.65, z, Math.PI]);
    }
    const n = q === 'low' ? 4 : q === 'med' ? 8 : 15, near = spots.sort((a, b) => Math.abs(a[1] + 176) - Math.abs(b[1] + 176)).slice(0, n);
    for (const [x, z, h] of near) {
      const v = HVehicle.make(kinds[Math.floor(R() * kinds.length)], x, z + (R() - 0.5) * 0.6, h + (R() - 0.5) * 0.03, { color: cols[Math.floor(R() * cols.length)], seed: Math.floor(R() * 99) });
      v.inp.handbrake = true; v.parked = true; v.bcParked = true; if (v.rig.setLights) v.rig.setLights(false);
      v.bcMeshes = []; v.rig.group.traverse(o => { if (o.isMesh) v.bcMeshes.push(o); });
      this.parkedCars.push(v);
    }
  },
  updParked(dt) {
    const H = this.H, pl = H.player; if (!pl || !this.parkedCars.length) return;
    const px = pl.inCar ? pl.inCar.x : pl.x, pz = pl.inCar ? pl.inCar.z : pl.z;
    const movers = this._mv || (this._mv = []); movers.length = 0;
    if (pl.inCar) movers.push(pl.inCar);
    if (window.HAI) { for (const v of HAI.police) if (Math.abs(v.x - px) < 90 && Math.abs(v.z - pz) < 90) movers.push(v); for (const v of HAI.traffic) if (Math.abs(v.x - px) < 90 && Math.abs(v.z - pz) < 90) movers.push(v); }
    const cam = H.camera, lod = ((this._pf = (this._pf || 0) + 1) % 20) === 0;
    for (const v of this.parkedCars) {
      if (lod && cam && window.HReal && HReal.on) { const d = Math.hypot(v.x - cam.position.x, v.z - cam.position.z), c = d < 32; if (v.bcCast !== c) { v.bcCast = c; for (const m of v.bcMeshes) if (m.material && !m.material.transparent) m.castShadow = c; } v.rig.group.visible = d < 140; }
      if (Math.abs(v.x - px) > 90 || Math.abs(v.z - pz) > 90) continue;
      for (const o of movers) if (o !== v && Math.abs(o.x - v.x) < 6.5 && Math.abs(o.z - v.z) < 6.5) HVehicle.collidePair(o, v, H.events || []);
      if (Math.hypot(v.vx, v.vz) > 0.05 || v.wrecked) { v.inp.throttle = 0; v.inp.handbrake = true; HVehicle.step(v, dt, H.events || []); HVehicle.sync(v, dt); }
    }
  },

  /* ================================================================= police set-pieces ================================= */
  tr(k) { return typeof window.t === 'function' ? window.t(k) : k; },
  cop(x, z, h) {
    if (!window.HModels || !HModels.person) return null;
    const rig = HModels.person('cop', { seed: (this.cops.length * 5 + 1) % 32 }); this.dyn.add(rig.group);
    const o = { kind: 'cop', rig, x, z, h, y0: 0, pose: 'idle', k: 1, t: 0, ph: Math.random() * 5 };
    this.place(o); this.cops.push(o); return o;
  },
  // a cruiser for a set-piece: made through HVehicle (same physics, lights, sirens), kept out of HAI until it is placed
  cruiser(x, z, h) {
    const v = HVehicle.make('police', x, z, h); v.sirenOn = true; if (v.rig.setLights) v.rig.setLights(true);
    v.ai = { type: 'police', node: HX.nearestNode(x, z), mode: 'block', stuck: 0, revT: 0, revSteer: 1, retire: false };
    return v;
  },
  toHAI(v) { if (window.HAI && HAI.police.indexOf(v) < 0) HAI.police.push(v); v.vx = v.vz = 0; v.vF = v.vR = 0; v.w = 0; v.inp.handbrake = true; v.inp.throttle = 0; },
  // the video's moment: two cruisers slide in and box the NOX in (A across its front from the north, B at its side from
  // behind), sirens, smoke, skids; then the cops jump out and aim. The NOX can still reverse out (the gap behind it).
  boxIn(car, opts) {
    opts = opts || {}; const H = this.H || window.Heist; if (!this.built) this.build(H, { force: true });
    car = car || H.car || { x: this.carSpot.x, z: this.carSpot.z, h: this.carSpot.h };
    const ch = car.h || 0, fx = Math.sin(ch), fz = Math.cos(ch), rx = -Math.cos(ch), rz = Math.sin(ch);
    // car-local (right +, forward +) -> world; the road side of a kerb-parked car is its left (-right)
    const W = (r, f) => [car.x + rx * r + fx * f, car.z + rz * r + fz * f];
    const pA = W(-1.9, 6.1), pB = W(-3.85, -2.2);
    const plan = [
      { from: W(-9.0, 58), via: W(-7.5, 22), to: pA, h0: ch + Math.PI, h1: ch - 2.15, t0: 0, dur: 1.75 },
      { from: W(-2.1, -48), via: W(-4.4, -16), to: pB, h0: ch, h1: ch - 0.45, t0: 0.45, dur: 1.6 },
    ];
    const run = { cars: [], cops: [], done: false, t: 0, plan, onDone: opts.onDone, car, wantCops: opts.cops !== false };
    for (const P of plan) { const v = this.cruiser(P.from[0], P.from[1], P.h0); v.rig.group.visible = false; run.cars.push(v); this.copCars.push(v); }
    this._box = run; this.filming = true;
    // the people around stop and look, a few step back
    for (const o of this.people) if (Math.hypot(o.x - car.x, o.z - car.z) < 14 && o.kind === 'walk' && Math.random() < 0.6) { o.flee = 0.7; o.h = Math.atan2(o.x - car.x, o.z - car.z); }
    return run;
  },
  bez(a, b, c, u) { const k = 1 - u; return [k * k * a[0] + 2 * k * u * b[0] + u * u * c[0], k * k * a[1] + 2 * k * u * b[1] + u * u * c[1]]; },
  updCops(dt) {
    const run = this._box;
    if (run && !run.done) {
      run.t += dt; let all = true;
      run.cars.forEach((v, i) => {
        const P = run.plan[i], lt = run.t - P.t0;
        if (lt < 0) { all = false; return; }
        if (v.placed) return;
        v.rig.group.visible = true;
        const u = Math.min(1, lt / P.dur), s = 1 - (1 - u) * (1 - u);                // constant deceleration
        const p = this.bez(P.from, P.via, P.to, s), q = this.bez(P.from, P.via, P.to, Math.min(1, s + 0.01));
        const ox = v.x, oz = v.z; v.x = p[0]; v.z = p[1];
        const travel = Math.atan2(q[0] - p[0], q[1] - p[1]);
        // the body yaws ahead of the travel direction in the last 60 %: a handbrake slide
        const yk = HX.clamp((u - 0.35) / 0.6, 0, 1), ys = yk * yk * (3 - 2 * yk);
        v.h = u < 0.999 ? HX.wrapAngle(travel + HX.wrapAngle(P.h1 - travel) * ys) : P.h1;
        const sp = Math.hypot(v.x - ox, v.z - oz) / Math.max(dt, 1e-3);
        v.vx = (v.x - ox) / Math.max(dt, 1e-3); v.vz = (v.z - oz) / Math.max(dt, 1e-3);
        const f = [Math.sin(v.h), Math.cos(v.h)]; v.vF = v.vx * f[0] + v.vz * f[1]; v.vR = Math.hypot(v.vx, v.vz) * Math.sin(Math.abs(HX.wrapAngle(travel - v.h)));
        v.slip = Math.abs(v.vR) * (u > 0.3 ? 1.4 : 0.3); v.inp.handbrake = u > 0.3; v.inp.throttle = 0; v.roll = HX.damp(v.roll, -0.06 * ys * Math.sign(HX.wrapAngle(P.h1 - travel)) * (1 - u), 8, dt); v.pitch = HX.damp(v.pitch, u > 0.3 ? 0.035 * (1 - u) : 0, 8, dt);
        v.wheelSpin += v.vF / 0.34 * dt; v.steerVis = HX.damp(v.steerVis, u > 0.3 ? -0.4 * Math.sign(HX.wrapAngle(P.h1 - travel)) : 0, 6, dt);
        HVehicle.sync(v, dt);
        if (u >= 1) { v.placed = true; v.slip = 0; this.toHAI(v); if (run.wantCops) this.copsOut(v, run); if (window.HFX3 && HFX3.puff) for (let k = 0; k < 6; k++) HFX3.puff(v.x + (Math.random() - 0.5) * 3, 0.3, v.z + (Math.random() - 0.5) * 3, 0, 0, 1.1); }
        if (sp < 0.01) { }
      });
      run.cars.forEach(v => { if (!v.placed) all = false; });
      if (all && !run.done) { run.done = true; if (run.onDone) try { run.onDone(run); } catch (e) { console.error(e); } }
    }
    // the cops: out of the door, a step, then aim at the player (or their car); they dive aside from a car coming at them
    const H = this.H, pl = H && H.player; if (!pl) return;
    const tx = pl.inCar ? pl.inCar.x : pl.x, tz = pl.inCar ? pl.inCar.z : pl.z;
    for (const c of this.cops) {
      c.t += dt;
      if (c.walk && c.t < c.walk.dur) { const u = c.t / c.walk.dur; c.x = HX.lerp(c.walk.a[0], c.walk.b[0], u); c.z = HX.lerp(c.walk.a[1], c.walk.b[1], u); c.h = Math.atan2(c.walk.b[0] - c.walk.a[0], c.walk.b[1] - c.walk.a[1]); c.pose = 'run'; c.k = 0.7; }
      else if (c.dive > 0) { c.dive -= dt; c.x += c.dvx * dt; c.z += c.dvz * dt; c.pose = 'cover'; }
      else {
        c.h = Math.atan2(tx - c.x, tz - c.z); c.pose = 'aim'; c.k = 1; c.rig.aimPitch = -0.05;
        if (H.car && pl.inCar && HVehicle.speed(pl.inCar) > 5 && Math.hypot(pl.inCar.x - c.x, pl.inCar.z - c.z) < 7) { c.dive = 1.2; const a = c.h + Math.PI / 2 * (Math.random() < 0.5 ? 1 : -1); c.dvx = Math.sin(a) * 3.5; c.dvz = Math.cos(a) * 3.5; }
      }
      this.place(c);
      try { c.rig.setPose(c.pose, c.t + c.ph, c.k); } catch (e) { try { c.rig.setPose('point', c.t, 1); } catch (e2) { } }
    }
  },
  copsOut(v, run) {
    const fx = Math.sin(v.h), fz = Math.cos(v.h), lx = Math.cos(v.h), lz = -Math.sin(v.h);      // the driver door is on the car's left (+x local)
    const a = [v.x + lx * 1.25 + fx * 0.3, v.z + lz * 1.25 + fz * 0.3], b = [a[0] + lx * 0.9 + fx * 1.3, a[1] + lz * 0.9 + fz * 1.3];
    const c = this.cop(a[0], a[1], v.h); if (!c) return; c.walk = { a, b, dur: 0.7 }; run.cops.push(c);
    if (v.rig.door) { }
  },
  // a roadblock: two cruisers in a V across the road (noses in), sawhorse barriers with flashers, road flares, cops behind
  roadblock(x, z, h, opts) {
    opts = opts || {}; const H = this.H || window.Heist; if (!this.built) this.build(H, { force: true });
    const T = this.T, fx = Math.sin(h), fz = Math.cos(h), rx = -Math.cos(h), rz = Math.sin(h), w = opts.width || 7;
    const g = new T.Group(); g.name = 'bc_roadblock'; this.dyn.add(g);
    const cars = [], cops = [];
    for (const s of [-1, 1]) {
      const v = this.cruiser(x + rx * s * w * 0.32 - fx * 0.6, z + rz * s * w * 0.32 - fz * 0.6, h + Math.PI / 2 * s - s * 0.55);
      this.toHAI(v); cars.push(v); this.copCars.push(v);
      const c = this.cop(x + rx * s * w * 0.3 - fx * 3.4, z + rz * s * w * 0.3 - fz * 3.4, h); if (c) { c.t = 1; cops.push(c); }
    }
    // barriers: white/red striped boards on A-legs, an amber flasher on each; flares on the asphalt
    const stripe = this._stripeTex || (this._stripeTex = (() => { const [c, x2] = this.canvas(128, 32); for (let k = 0; k < 8; k++) { x2.fillStyle = k % 2 ? '#d8202a' : '#f4f1ea'; x2.beginPath(); x2.moveTo(k * 20 - 16, 32); x2.lineTo(k * 20 + 4, 0); x2.lineTo(k * 20 + 24, 0); x2.lineTo(k * 20 + 4, 32); x2.fill(); } return this.ctex(c, true); })());
    const bm = new T.MeshStandardMaterial({ map: stripe, roughness: 0.5 }), lm = new T.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.7 }), am = new T.MeshBasicMaterial({ color: 0xffa020, toneMapped: false });
    bm.userData.lin = lm.userData.lin = am.userData.lin = true; am.color.setRGB(6, 2.2, 0.2);
    const flashers = [], circles = [];
    for (const s of [-1.55, 0, 1.55]) {
      const b = new T.Group(), bx = x + rx * s * w * 0.42 + fx * 1.6, bz = z + rz * s * w * 0.42 + fz * 1.6;
      const board = new T.Mesh(new T.BoxGeometry(2.2, 0.28, 0.04), bm); board.position.y = 0.95; b.add(board);
      const board2 = board.clone(); board2.position.y = 0.55; b.add(board2);
      for (const e of [-0.95, 0.95]) for (const d of [-0.22, 0.22]) { const l = new T.Mesh(new T.BoxGeometry(0.05, 1.15, 0.05), lm); l.position.set(e, 0.55, d * 0.6); l.rotation.x = d > 0 ? 0.32 : -0.32; b.add(l); }
      const fl = new T.Mesh(new T.SphereGeometry(0.07, 8, 6), am); fl.position.set(0.9, 1.15, 0); b.add(fl); flashers.push(fl);
      b.position.set(bx, 0, bz); b.rotation.y = h; g.add(b); b.userData.lin = true;
      circles.push(HX.addCircle(bx, bz, 0.5, 'cone', { g: b }));
    }
    const flares = [];
    for (let k = 0; k < 5; k++) { const px = x + rx * (k - 2) * w * 0.22 + fx * 5, pz = z + rz * (k - 2) * w * 0.22 + fz * 5; flares.push([px, 0.06, pz, '#ff3a2a']); }
    const pts = window.HWorld && HWorld.addGlows ? HWorld.addGlows(flares, 1.1, 0.9, true) : null;
    if (pts && pts.parent) { pts.parent.remove(pts); g.add(pts); }
    const rb = { cars, cops, group: g, flashers, t: 0, remove: () => {
      for (const v of cars) { const i = HAI.police.indexOf(v); if (i >= 0) HAI.police.splice(i, 1); HVehicle.remove(v); const j = this.copCars.indexOf(v); if (j >= 0) this.copCars.splice(j, 1); }
      for (const c of cops) { if (c.rig.group.parent) c.rig.group.parent.remove(c.rig.group); const i = this.cops.indexOf(c); if (i >= 0) this.cops.splice(i, 1); }
      for (const c of circles) c.down = true;
      if (g.parent) g.parent.remove(g); const i = this.blocks.indexOf(rb); if (i >= 0) this.blocks.splice(i, 1);
    } };
    this.blocks.push(rb);
    return rb;
  },
  updBlocks(dt) {
    for (const b of this.blocks) { b.t += dt; b.flashers.forEach((f, i) => { f.visible = ((b.t * 2.2 + i * 0.5) % 1) < 0.5; }); }
  },

  /* ================================================================= the news helicopter =============================== */
  heliModel() {
    const T = this.T, g = new T.Group(); g.name = 'bc_heli';
    const lin = (m) => { m.userData.lin = true; return m; }, env = (window.HWorld && HWorld.envMap) || (this.H && this.H.env) || null;
    // livery: white body, a deep blue belly band, a red pinstripe, CHANNEL 99 on both sides
    const [cv, x] = this.canvas(1024, 256);
    x.fillStyle = '#f3f4f6'; x.fillRect(0, 0, 1024, 256);
    x.fillStyle = '#11264d'; x.fillRect(0, 150, 1024, 106); x.fillStyle = '#d61f2c'; x.fillRect(0, 138, 1024, 10);
    x.fillStyle = '#11264d'; x.font = '900 96px Rubik, Arial, sans-serif'; x.textAlign = 'left'; x.fillText('99', 300, 118);
    x.font = '700 40px Rubik, Arial, sans-serif'; x.fillText('CHANNEL', 430, 76); x.fillStyle = '#d61f2c'; x.fillText('NEWS', 430, 118);
    x.fillStyle = '#ffffff'; x.font = '700 30px Rubik, Arial, sans-serif'; x.fillText('SKY 99  ·  LIVE', 330, 215);
    const liv = this.ctex(cv);
    const body = lin(new T.MeshStandardMaterial({ map: liv, roughness: 0.32, metalness: 0.1, envMap: env, envMapIntensity: 1.1 }));
    const dark = lin(new T.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.5, metalness: 0.4, envMap: env }));
    const glass = lin(new T.MeshStandardMaterial({ color: 0x0a1220, roughness: 0.05, metalness: 0.2, envMap: env, envMapIntensity: 1.6 }));
    const metal = lin(new T.MeshStandardMaterial({ color: 0x9da2a8, roughness: 0.35, metalness: 0.9, envMap: env }));
    // fuselage: a lathe along z (nose +z), squashed in width
    const prof = [[0.02, -2.6], [0.55, -2.3], [0.85, -1.6], [0.98, -0.6], [1.0, 0.4], [0.92, 1.3], [0.72, 2.0], [0.42, 2.45], [0.05, 2.62]].map(([r, y]) => new T.Vector2(r, y));
    const fg = new T.LatheGeometry(prof, 20); fg.rotateX(Math.PI / 2); fg.scale(0.82, 1, 1);
    { const p = fg.attributes.position, uv = fg.attributes.uv; for (let k = 0; k < p.count; k++) { uv.setXY(k, (p.getZ(k) + 2.7) / 5.4, (p.getY(k) + 1.0) / 2.0); } }
    const fus = new T.Mesh(fg, body); fus.position.y = 1.55; g.add(fus);
    const canopy = new T.Mesh(new T.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), glass); canopy.scale.set(0.8, 0.78, 1.25); canopy.rotation.x = Math.PI / 2 - 0.35; canopy.position.set(0, 1.62, 1.35); g.add(canopy);
    const boom = new T.Mesh(new T.CylinderGeometry(0.16, 0.36, 5.2, 12), body); boom.rotation.x = Math.PI / 2; boom.position.set(0, 1.85, -4.6); g.add(boom);
    const fin = new T.Mesh(new T.BoxGeometry(0.07, 1.4, 0.9), body); fin.position.set(0, 2.45, -6.95); fin.rotation.x = -0.35; g.add(fin);
    const stab = new T.Mesh(new T.BoxGeometry(1.8, 0.05, 0.45), body); stab.position.set(0, 1.9, -6.2); g.add(stab);
    const eng = new T.Mesh(new T.BoxGeometry(0.95, 0.5, 1.8), body); eng.position.set(0, 2.55, -0.4); g.add(eng);
    const mast = new T.Mesh(new T.CylinderGeometry(0.09, 0.12, 0.5, 8), metal); mast.position.set(0, 3.0, 0); g.add(mast);
    for (const s of [-1, 1]) {
      const skid = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 3.6, 8), metal); skid.rotation.x = Math.PI / 2; skid.position.set(s * 1.05, 0.05, 0.1); g.add(skid);
      for (const zz of [-0.8, 1.0]) { const st = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 1.05, 6), metal); st.position.set(s * 0.85, 0.5, zz); st.rotation.z = s * 0.45; g.add(st); }
    }
    // the camera ball under the nose (gimbal + lens)
    const ball = new T.Mesh(new T.SphereGeometry(0.26, 14, 10), dark); ball.position.set(0, 0.62, 1.9); g.add(ball);
    const lens = new T.Mesh(new T.CylinderGeometry(0.09, 0.11, 0.08, 12), glass); lens.rotation.x = Math.PI / 2; lens.position.set(0, 0.6, 2.15); g.add(lens);
    // rotors: blades + a motion-blur disc (alpha radial streaks), the tail rotor as a blurred disc
    const rotor = new T.Group(); rotor.position.set(0, 3.28, 0); g.add(rotor);
    for (let k = 0; k < 3; k++) { const b = new T.Mesh(new T.BoxGeometry(0.28, 0.035, 5.3), dark); b.position.z = 2.65; const arm = new T.Group(); arm.rotation.y = k * Math.PI * 2 / 3; arm.add(b); rotor.add(arm); b.rotation.z = 0.06; }
    const [bc, bx] = this.canvas(256, 256), gr = bx.createRadialGradient(128, 128, 10, 128, 128, 128);
    gr.addColorStop(0, 'rgba(30,30,34,0.0)'); gr.addColorStop(0.15, 'rgba(30,30,34,0.5)'); gr.addColorStop(0.85, 'rgba(30,30,34,0.32)'); gr.addColorStop(0.97, 'rgba(30,30,34,0.55)'); gr.addColorStop(1, 'rgba(30,30,34,0)');
    bx.fillStyle = gr; bx.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 3; k++) { bx.save(); bx.translate(128, 128); bx.rotate(k * 2.094); const lg = bx.createLinearGradient(0, 0, 128, 0); lg.addColorStop(0, 'rgba(20,20,24,0.35)'); lg.addColorStop(1, 'rgba(20,20,24,0)'); bx.fillStyle = lg; bx.beginPath(); bx.moveTo(0, 0); bx.arc(0, 0, 124, -0.5, 0.0); bx.fill(); bx.restore(); }
    const blurM = lin(new T.MeshBasicMaterial({ map: this.ctex(bc), transparent: true, depthWrite: false, side: T.DoubleSide }));
    const disc = new T.Mesh(new T.CircleGeometry(5.35, 40), blurM); disc.rotation.x = -Math.PI / 2; disc.position.y = 3.3; g.add(disc);
    const tdisc = new T.Mesh(new T.CircleGeometry(0.75, 20), blurM); tdisc.rotation.y = Math.PI / 2; tdisc.position.set(0.12, 2.6, -7.05); g.add(tdisc);
    // nav lights: red port (left = +x), green starboard, white tail, a red beacon on top + one under the belly
    const em = (c) => { const m = new T.MeshBasicMaterial({ toneMapped: false }); m.color.setRGB(c[0], c[1], c[2]); m.userData.lin = true; return m; };
    const nav = new T.SphereGeometry(0.06, 8, 6);
    const red = new T.Mesh(nav, em([9, 0.3, 0.3])); red.position.set(0.88, 1.7, 0.3); g.add(red);
    const grn = new T.Mesh(nav, em([0.3, 9, 1.2])); grn.position.set(-0.88, 1.7, 0.3); g.add(grn);
    const wht = new T.Mesh(nav, em([6, 6, 6])); wht.position.set(0, 2.3, -7.3); g.add(wht);
    const bcn = new T.Mesh(nav, em([12, 0.4, 0.3])); bcn.position.set(0, 2.85, -1.2); bcn.scale.setScalar(1.4); g.add(bcn);
    const bcn2 = bcn.clone(); bcn2.position.set(0, 0.7, -0.4); g.add(bcn2);
    g.traverse(o => { if (o.isMesh) { o.castShadow = o.material !== blurM; o.userData.rlNoCast = o.material === blurM; } });
    disc.userData.rlSkip = true; tdisc.userData.rlSkip = true;
    g.scale.setScalar(1.0);
    return { g, rotor, disc, tdisc, beacons: [bcn, bcn2], blades: rotor.children };
  },
  // HBeach.heliTarget(obj | null, { keepWanted, pip }): the CHANNEL 99 chopper follows obj (or leaves when null)
  heliTarget(obj, opts) {
    opts = opts || {}; const H = this.H || window.Heist; if (!this.built) this.build(H, { force: true });
    if (!obj) { if (this.heli) { this.heli.leave = true; this.heli.target = null; } if (this.pip) this.pip(false); return this.heli; }
    if (!this.heli || !this.heli.group) {
      const m = this.heliModel(), self = this;
      const tp = this.tpos(obj), a = Math.atan2(1, -0.42) + (Math.random() - 0.5) * 0.6;
      const he = this.heli = { group: m.g, m, x: tp.x + Math.sin(a) * 520, y: 75, z: tp.z + Math.cos(a) * 520, vx: 0, vy: 0, vz: 0, h: a + Math.PI, bank: 0, pitch: 0,
        active: true, spotting: false, leave: false, target: obj, orbitA: a, orbitR: 75, alt: 55, t: 0, seenT: 0, keepWanted: opts.keepWanted !== false,
        sees(x, z) { return self.heliSees(x, z); } };
      m.g.position.set(he.x, he.y, he.z); (this.dyn || H.scene).add(m.g);
    }
    const he = this.heli; he.target = obj; he.leave = false; he.active = true; he.keepWanted = opts.keepWanted !== false;
    if (opts.pip !== false && this.pip) this.pip(true);
    return he;
  },
  tpos(o) {
    if (!o) return null;
    if (o.isObject3D) return { x: o.position.x, z: o.position.z, vx: 0, vz: 0 };
    if (o.inCar) return { x: o.inCar.x, z: o.inCar.z, vx: o.inCar.vx || 0, vz: o.inCar.vz || 0 };
    return { x: o.x, z: o.z, vx: o.vx || 0, vz: o.vz || 0 };
  },
  addCover(x0, z0, x1, z1) { const c = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), id: (this._cid = (this._cid || 0) + 1) }; this.covers.push(c); return c.id; },
  removeCover(id) { this.covers = this.covers.filter(c => c.id !== id); },
  // the tallest building box at (x, z) (0 when open)
  boxH(x, z) {
    const a = HX.cells.get(Math.floor(x / HX.CELL) + ',' + Math.floor(z / HX.CELL)); if (!a) return 0;
    let h = 0; for (const b of a.b) if (b.kind === 'building' && x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && b.h > h) h = b.h;
    return h;
  },
  heliSees(x, z) {
    const he = this.heli; if (!he || !he.active || he.leave) return false;
    for (const c of this.covers) if (x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1) return false;
    if (HX.deckY && HX.groundY(x, z) < -0.5) return false;                                   // a tunnel / underpass
    const dx = x - he.x, dz = z - he.z, dy = 1.2 - he.y, d = Math.hypot(dx, dz);
    if (Math.hypot(d, dy) > 300) return false;
    const n = Math.max(4, Math.ceil(d / 2.5));
    for (let k = 1; k < n; k++) { const u = k / n, y = he.y + dy * u; if (y > 80) continue; if (this.boxH(he.x + dx * u, he.z + dz * u) > y) return false; }
    return true;
  },
  updHeli(dt) {
    const he = this.heli; if (!he || !he.group) return;
    const H = this.H; he.t += dt;
    let tp = he.target ? this.tpos(he.target) : null;
    let dx, dy, dz;
    if (he.leave || !tp) {                       // climb away over the sea, then go
      dx = he.x + 400 - he.x; dz = he.z - 120 - he.z; dy = 95 - he.y;
      if (Math.hypot(he.x - (H.camera ? H.camera.position.x : 0), he.z - (H.camera ? H.camera.position.z : 0)) > 650) { he.group.parent && he.group.parent.remove(he.group); this.heli = null; if (this.pip) this.pip(false); return; }
    } else {
      // orbit the target at 60-90 m, leading it by its velocity; the radius and altitude breathe slowly
      const sp = Math.hypot(tp.vx, tp.vz); he.orbitA += dt * (sp > 8 ? 0.03 : 0.085); he.orbitR = 75 + Math.sin(he.t * 0.11) * 14;
      const lead = Math.min(2.2, 1 + sp / 30);
      const gx = tp.x + tp.vx * lead + Math.sin(he.orbitA) * he.orbitR, gz = tp.z + tp.vz * lead + Math.cos(he.orbitA) * he.orbitR;
      let roof = 0; for (let k = 0; k <= 4; k++) roof = Math.max(roof, this.boxH(HX.lerp(he.x, gx, k / 4), HX.lerp(he.z, gz, k / 4)));
      const alt = Math.max(48 + Math.sin(he.t * 0.07) * 8, roof + 25);
      dx = gx - he.x; dz = gz - he.z; dy = alt - he.y;
    }
    // steer: a velocity target capped at 70 m/s, accelerations capped (it banks into turns, noses down to speed up)
    const dist = Math.hypot(dx, dz), want = Math.min(70, dist * 0.6), tvx = dist > 0.01 ? dx / dist * want : 0, tvz = dist > 0.01 ? dz / dist * want : 0;
    const ax = HX.clamp((tvx - he.vx) * 1.2, -14, 14), az = HX.clamp((tvz - he.vz) * 1.2, -14, 14);
    he.vx += ax * dt; he.vz += az * dt; he.vy = HX.damp(he.vy, HX.clamp(dy * 0.5, -8, 10), 2, dt);
    he.x += he.vx * dt; he.z += he.vz * dt; he.y += he.vy * dt;
    // heading: nose toward the target (the camera side), or along the flight when fast / leaving
    const sp2 = Math.hypot(he.vx, he.vz), look = tp && !he.leave ? Math.atan2(tp.x - he.x, tp.z - he.z) : Math.atan2(he.vx, he.vz);
    const hd = sp2 > 30 && !(tp && Math.hypot(tp.x - he.x, tp.z - he.z) < 110) ? Math.atan2(he.vx, he.vz) : look;
    he.h += HX.clamp(HX.wrapAngle(hd - he.h), -0.9 * dt, 0.9 * dt);
    const fwd = he.vx * Math.sin(he.h) + he.vz * Math.cos(he.h), side = he.vx * Math.cos(he.h) - he.vz * Math.sin(he.h), sideA = ax * Math.cos(he.h) - az * Math.sin(he.h);
    he.pitch = HX.damp(he.pitch, HX.clamp(fwd * 0.006, -0.12, 0.25), 2.5, dt);
    he.bank = HX.damp(he.bank, HX.clamp(-sideA * 0.025 + Math.sin(he.t * 0.9) * 0.015, -0.4, 0.4), 2.5, dt);
    const g = he.group; g.position.set(he.x, he.y, he.z); g.rotation.set(he.pitch, he.h, he.bank, 'YXZ');
    const m = he.m; m.rotor.rotation.y += dt * 29; m.tdisc.rotation.x += dt * 60; m.disc.rotation.z += dt * 3.1;
    const bl = (he.t % 1.1) < 0.09; for (const b of m.beacons) b.visible = bl;
    // spotting the target -> the cops keep the stars (the evasion timer does not run while it sees you)
    if (tp && !he.leave) {
      he._chk = (he._chk || 0) - dt;
      if (he._chk <= 0) { he._chk = 0.12; he.spotting = this.heliSees(tp.x, tp.z); }
      if (he.spotting) { he.seenT += dt; if (he.keepWanted && window.HAI && HAI.wanted > 0) { HAI.lastSeen = HAI.t; HAI.seen = true; } } else he.seenT = 0;
    } else he.spotting = false;
    // rotor sound: level by distance, pan by bearing from the camera
    if (H.camera) {
      const c = H.camera, ddx = he.x - c.position.x, ddz = he.z - c.position.z, dd = Math.hypot(ddx, ddz, he.y - c.position.y);
      const level = HX.clamp(1.4 / (1 + dd / 45), 0, 1), cy = c.rotation ? (() => { const e = this._ce || (this._ce = new this.T.Euler()); e.setFromQuaternion(c.quaternion, 'YXZ'); return e.y; })() : 0;
      const rel = Math.atan2(ddx, ddz) - (cy + Math.PI), pan = HX.clamp(-Math.sin(rel), -1, 1);
      he._snd = (he._snd || 0) - dt; if (he._snd <= 0) { he._snd = 0.1; this.rotorSound(level, pan, 1 + HX.clamp((he.vy) * 0.01 + sp2 * 0.002, -0.1, 0.2)); }
    }
  },
  // the hook (audio section): HAudio.heli(level, pan, pitch) when it exists, else HAudio.sfx('heliLoop', {level, pan, pitch})
  rotorSound(level, pan, pitch) {
    const A = window.HAudio; if (!A) return;
    try { if (typeof A.heli === 'function') A.heli(level, pan, pitch); else if (A.sfxNames && A.sfxNames.indexOf('heliLoop') >= 0) { this._sfxT = (this._sfxT || 0) + 1; if (this._sfxT % 20 === 1) A.sfx('heliLoop', { level, pan, pitch }); } } catch (e) { }
  },

  /* ================================================================= the live picture-in-picture ======================= */
  pip(on) {
    const H = this.H || window.Heist, T = this.T; if (!H || !T) return false;
    if (!on) {
      const P = this._pip; if (!P) return false;
      if (P.el && P.el.parentNode) P.el.parentNode.removeChild(P.el);
      if (P.origRender && H.render === P.wrap) H.render = P.origRender;
      P.rt.dispose(); P.qm.dispose(); this._pip = null; return false;
    }
    if (this._pip || this.q === 'low' || !H.renderer) return !!this._pip;
    const med = this.q !== 'high', w = med ? 256 : 384, hh = Math.round(w * 9 / 16);
    const rt = new T.WebGLRenderTarget(w, hh, { type: T.HalfFloatType, depthBuffer: true });
    const cam = new T.PerspectiveCamera(24, 16 / 9, 2, 1800);
    const qm = new T.ShaderMaterial({ uniforms: { tD: { value: rt.texture }, uT: { value: 0 }, uTM: { value: 1 } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D tD; uniform float uT, uTM;
        float hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uT * 7.0) * 43758.5453); }
        vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
        void main(){
          vec2 uv = vUv, c = uv - 0.5;
          vec3 col = vec3(texture2D(tD, uv + c * 0.004).r, texture2D(tD, uv).g, texture2D(tD, uv - c * 0.004).b);  // a cheap lens: a hint of colour fringing
          if (uTM > 0.5) col = aces(col * 0.95);
          col = pow(max(col, 0.0), vec3(1.0 / 2.2));
          col = mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, 0.86);       // broadcast video: a little less saturated,
          col = col * 1.06 - 0.03;                                                // more contrast,
          col += (hs(floor(uv * vec2(384.0, 216.0))) - 0.5) * 0.045;             // sensor noise,
          col *= 0.94 + 0.06 * sin(uv.y * 216.0 * 3.14159);                      // interlace lines,
          col *= 1.0 - dot(c, c) * 0.55;                                          // vignette
          gl_FragColor = vec4(col, 1.0);
        }` });
    const qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2), qm); quad.frustumCulled = false; qs.add(quad);
    // the frame: CHANNEL 99 bug, LIVE, the lower third
    if (!document.getElementById('bc-css')) {
      const st = document.createElement('style'); st.id = 'bc-css';
      st.textContent = `.bc-pip{position:absolute;inset-inline-end:22px;bottom:118px;width:clamp(150px,24vw,300px);aspect-ratio:16/9;border:2px solid rgba(255,255,255,.85);border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,.55),0 0 0 1px rgba(0,0,0,.6);overflow:hidden;pointer-events:none;font-family:Rubik,Arial,sans-serif;direction:ltr;opacity:0;transition:opacity .4s}
        .bc-pip.bc-on{opacity:1}
        .bc-pip .bc-live{position:absolute;left:6px;top:6px;background:#d61f2c;color:#fff;font:800 10px/1 Rubik,Arial;letter-spacing:.06em;padding:3px 6px 3px 14px;border-radius:3px}
        .bc-pip .bc-live:before{content:'';position:absolute;left:5px;top:50%;width:5px;height:5px;margin-top:-2.5px;border-radius:50%;background:#fff;animation:bc-blink 1s steps(2) infinite}
        @keyframes bc-blink{50%{opacity:0}}
        .bc-pip .bc-bug{position:absolute;right:6px;top:5px;color:#fff;font:900 15px/1 Rubik,Arial;text-shadow:0 1px 3px rgba(0,0,0,.8);opacity:.92}
        .bc-pip .bc-bug small{display:block;font:700 6px/1 Rubik,Arial;letter-spacing:.12em;text-align:right;margin-top:1px}
        .bc-pip .bc-l3{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(90deg,#11264d 0,#11264d 72%,rgba(17,38,77,.85));color:#fff;padding:3px 7px 4px;font:800 9px/1.15 Rubik,Arial;text-transform:uppercase;border-top:2px solid #d61f2c;white-space:nowrap;overflow:hidden}
        .bc-pip .bc-l3 i{display:block;font:500 7.5px/1.2 Rubik,Arial;font-style:normal;opacity:.85;text-transform:none}
        .bc-pip .bc-lost{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font:800 11px/1 Rubik,Arial;letter-spacing:.1em;background:rgba(10,12,20,.55);opacity:0;transition:opacity .3s}
        .bc-pip.bc-blind .bc-lost{opacity:1}
        [dir=rtl] .bc-pip .bc-l3{direction:rtl;text-align:right}`;
      document.head.appendChild(st);
    }
    const el = document.createElement('div'); el.className = 'bc-pip';
    el.innerHTML = `<div class="bc-live">${this.tr('bc_live')}</div><div class="bc-bug">99<small>${this.tr('bc_ch')}</small></div><div class="bc-l3"><span class="bc-t1">${this.tr('bc_chase')}</span><i class="bc-t2">${this.tr('bc_chase2')}</i></div><div class="bc-lost">${this.tr('bc_lost')}</div>`;
    const host = (window.HHud && HHud.el) || document.body; host.appendChild(el);
    const P = this._pip = { rt, cam, qm, qs, qc, el, fps: med ? 10 : 15, last: -1, rect: null, rectT: -1, v4: new T.Vector4(), s4: new T.Vector4(), sz: new T.Vector2() };
    const self = this; P.origRender = H.render; P.wrap = function (dt) { const r = P.origRender.apply(this, arguments); try { self.pipDraw(); } catch (e) { console.error(e); self.pip(false); } return r; };
    H.render = P.wrap;
    requestAnimationFrame(() => el.classList.add('bc-on'));
    return true;
  },
  pipDraw() {
    const P = this._pip, he = this.heli, H = this.H; if (!P) return;
    if (!this.built || this._builtScene !== H.scene) { this.pip(false); return; }
    const vis = !!(he && he.active && !he.leave && (!window.HHud || !HHud.el || !HHud.el.hidden)) && H.state !== 'cut';
    P.el.style.display = vis ? '' : 'none'; if (!vis) return;
    P.el.classList.toggle('bc-blind', !he.spotting && he.t > 3);
    const r = H.renderer, cam = P.cam, tp = this.tpos(he.target);
    if (this.time - P.last >= 1 / P.fps || P.last < 0) {
      P.last = this.time;
      // the camera ball: under the nose, locked on the target, zoomed so a car fills about a third of the frame
      const g = he.group, bp = this._bp || (this._bp = new this.T.Vector3()); bp.set(0, 0.6, 2.1); g.localToWorld(bp);
      cam.position.copy(bp);
      const d = tp ? Math.hypot(tp.x - bp.x, tp.z - bp.z, bp.y) : 80;
      cam.fov = HX.clamp(2 * Math.atan(9 / d) * 180 / Math.PI, 5, 35); cam.updateProjectionMatrix();
      if (tp) cam.lookAt(tp.x + Math.sin(this.time * 1.7) * 0.25, 0.8 + Math.sin(this.time * 2.3) * 0.15, tp.z + Math.cos(this.time * 1.3) * 0.25);
      cam.updateMatrixWorld();
      const sm = r.shadowMap.autoUpdate, rk = H.reflK ? H.reflK.value : 0, rt0 = r.getRenderTarget();
      r.shadowMap.autoUpdate = false; if (H.reflK) H.reflK.value = 0;
      he.group.visible = false;
      r.setRenderTarget(P.rt); r.clear(); r.render(H.scene, cam);
      he.group.visible = true;
      r.setRenderTarget(rt0); r.shadowMap.autoUpdate = sm; if (H.reflK) H.reflK.value = rk;
    }
    // blit into the frame's rectangle of the canvas
    if (this.time - P.rectT > 0.5 || !P.rect) {
      P.rectT = this.time; const cr = r.domElement.getBoundingClientRect(), er = P.el.getBoundingClientRect(); r.getSize(P.sz);
      const sx = P.sz.x / Math.max(1, cr.width), sy = P.sz.y / Math.max(1, cr.height), b = 2;
      P.rect = [(er.left - cr.left + b) * sx, (cr.bottom - er.bottom + b) * sy, (er.width - 2 * b) * sx, (er.height - 2 * b) * sy];
    }
    const [x, y, w, hh] = P.rect; if (w < 4 || hh < 4) return;
    P.qm.uniforms.uT.value = this.time; P.qm.uniforms.uTM.value = r.toneMapping === this.T.NoToneMapping ? 1 : 0;
    r.getViewport(P.v4); r.getScissor(P.s4); const st = r.getScissorTest(), ac = r.autoClear, rt0 = r.getRenderTarget();
    r.setRenderTarget(null); r.setViewport(x, y, w, hh); r.setScissor(x, y, w, hh); r.setScissorTest(true); r.autoClear = false;
    r.render(P.qs, P.qc);
    r.autoClear = ac; r.setScissorTest(st); r.setViewport(P.v4); r.setScissor(P.s4); r.setRenderTarget(rt0);
  },

  /* ================================================================= world / build / update / clear ===================== */
  world(HW) {
    const H = window.Heist, T = this.T = HW.T;
    this.H = H; this.HW = HW; this.q = HW.q || 'high'; this.scene = HW.scene; this._worldScene = HW.scene;
    this.glowsList = []; this.seats = []; this._sinks = new Map(); this.covers = [];
    this.makeMaterials();
    const root = this.root = new T.Group(); root.name = 'bc_world'; HW.scene.add(root);
    const steps = [['hero', () => this.heroBlock()], ['terrace', () => this.terrace()], ['boulevard', () => this.boulevard && this.boulevard()], ['beach', () => this.beachSide && this.beachSide()]];
    for (const [n, f] of steps) { try { f(); } catch (e) { console.error('HBeach.' + n, e); } }
    this.flush(root);
    if (this.glowsList.length && HW.addGlows) { this.glowPts = HW.addGlows(this.glowsList, 0.55, 0.75, true); }
    try { this.palms(HW); } catch (e) { console.error('HBeach.palms', e); }
    // the video's sidewalks are wet: the pavers reflect like the road (and are a touch darker, smoother)
    const sm = HW.mats && HW.mats.sidewalk;
    if (sm && H && H.reflect && H.patchReflective) { H.patchReflective(sm); sm.roughness = 0.42; }
    if (H && H.reflect && H.patchReflective) { H.patchReflective(this.M.stone); }
    this.worldBuilt = true;
    return root;
  },
  build(H, opts) {
    opts = opts || {};
    H = H || window.Heist; if (!H) return false;
    if (!opts.force && !this.story(H)) return false;
    if (this.built && this._builtScene === H.scene && H.mods && H.mods.indexOf(this._mod) >= 0) return true;
    if (this.built) this.clear();                                  // a new Heist run (new scene / mods): start over
    this.H = H; this.T = H.T || window.THREE; this.scene = H.scene; this.q = H.q || 'high';
    if (!this.worldBuilt || this._worldScene !== H.scene) this.world(window.HWorld);
    this.time = 0; this._lastT = -1; this.people = []; this.cops = []; this.copCars = []; this.blocks = [];
    this.dyn = new this.T.Group(); this.dyn.name = 'bc_dyn'; H.scene.add(this.dyn);
    this.parkedCars = [];
    try { this.crowd && this.crowd(); } catch (e) { console.error('HBeach.crowd', e); }
    try { this.parkCars(); } catch (e) { console.error('HBeach.parkCars', e); }
    const self = this;
    this._mod = { update(dt) { self.update(dt, 'mod'); } };
    if (H.mods && H.mods.indexOf(this._mod) < 0) H.mods.push(this._mod);
    this.built = true; this._builtScene = H.scene;
    return true;
  },
  update(dt, src) {
    const H = this.H; if (!this.built || !H || !(dt > 0)) return;
    // driven by H.mods ('mod'); a story calling it too in the same frame (same H.time) is ignored
    src = src || 'ext'; const t = H.time !== undefined ? H.time : this.time + dt; if (t === this._lastT && src !== this._lastSrc) return; this._lastT = t; this._lastSrc = src;
    this.time += dt;
    if (this.palmU) this.palmU.uTime.value = this.time;
    if (this.updCrowd) this.updCrowd(dt);
    this.updParked(dt);
    if (this.updCops) this.updCops(dt);
    if (this.blocks.length) this.updBlocks(dt);
    if (this.updHeli) this.updHeli(dt);
  },
  stop() { this.clear(); },
  clear() {
    const H = this.H;
    if (this._mod && H && H.mods) { const i = H.mods.indexOf(this._mod); if (i >= 0) H.mods.splice(i, 1); }
    if (this.pip) try { this.pip(false); } catch (e) { }
    if (this.heli && this.heli.group && this.heli.group.parent) this.heli.group.parent.remove(this.heli.group);
    if (this.dyn && this.dyn.parent) this.dyn.parent.remove(this.dyn);
    for (const b of (this.blocks || []).slice()) { try { b.remove(); } catch (e) { } }
    for (const c of this.copCars || []) { try { if (window.HAI && HAI.police) { const i = HAI.police.indexOf(c); if (i >= 0) HAI.police.splice(i, 1); } HVehicle.remove(c); } catch (e) { } }
    this._box = null; this.filming = false; this.volley = null;
    for (const v of this.parkedCars || []) { try { HVehicle.remove(v); } catch (e) { } }
    this.parkedCars = [];
    this.people = []; this.cops = []; this.copCars = []; this.blocks = []; this.heli = null; this.dyn = null;
    this.built = false; this._builtScene = null; this._lastT = -1;
  },
};
window.HBeach = HBeach;
