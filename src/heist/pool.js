/* HPool — chapter 3, mission 3 "GEFEN": the CORALINA beach club on the sand east of Ocean Drive (x 290..334, z 150..215),
 * the slow-motion jump of the NOX into its pool, swimming, and the search by the police at the pool party.
 *
 * API
 *  HPool.build(H, { force })   builds the club (crew3 only unless force; idempotent): walls + gate + ramp + terrace, the lobby,
 *                              the pool (tile basin, real water: ripple simulation, refraction, caustics, absorption), the deck,
 *                              loungers, umbrellas, cabanas under a pergola, the bar, the DJ booth, palms + planters, festoon
 *                              lights, floats, the towel cart and the party crowd. Registers itself in H.mods (update).
 *  HPool.clear()               removes everything (and every runtime patch: HX.groundY / HX.deckY / Heist.walk).
 *  HPool.open(H, { from: 'jump' | 'pool', car, onJump, onLanded, onSpotted, onCaught, onExit, autoJump: true, music: true,
 *                   cops: 4 (3 on low), copDelay: 9 })
 *                              starts the section. from 'jump' (default): the jump trigger is armed (HPool.jumpZone) and fires
 *                              by itself when the player's car comes through the gate at speed; from 'pool' (the checkpoint):
 *                              the NOX already lies on the pool floor and Gefen surfaces next to it. Then: swim -> climb out ->
 *                              the police arrive and search -> robe + shades at the towel cart (E) -> the exit -> onExit(r).
 *                              r = { disguised, spotted, chased, time, wet }. onSpotted() when a cop recognises him (a foot chase
 *                              starts), onCaught() when a cop gets him. The story reacts (retry = HPool.open(H, {from:'pool'})).
 *  HPool.close()               ends the section (the cops leave, the patches go), the club stays.
 *  HPool.jump(car, onLanded, { clearPolice: true })  the scripted launch (also callable directly): ramp, slow motion,
 *                              splash, the car sinks, Gefen swims up (onLanded when he surfaces and control returns).
 *  HPool.jumpZone              {x0, z0, x1, z1, minSpeed}: where the trigger fires (the entry court behind the gate).
 *  HPool.inJumpZone(car)       true when the car is in the zone, moving into the club fast enough.
 *  HPool.pickup                {x, z, h}: Ido's lux at the kerb outside the north-west exit (h = car heading).
 *  HPool.gate                  {x, z}: the gate on Ocean Drive (the GPS target for the chase's end).
 *  HPool.exit                  {x0, z0, x1, z1}: the pedestrian exit (reaching it = onExit).
 *  HPool.cover                 {x0, z0, x1, z1}: the pergola (HBeach.addCover is called with it when HBeach exists).
 *  HPool.swim                  { on, depth, wading, climbing }: the swim state (read-only).
 *  HPool.phase                 'idle' | 'approach' | 'jump' | 'swim' | 'search' | 'caught' | 'done' (cop states: enter / patrol /
 *                              guard / investigate / chase).
 *  HPool.update(dt)            driven by H.mods.
 *  HPool.shots                 camera setups {x,y,z,lx,ly,lz,fov} for tests / the story: gate, pool, party, deck, under.
 *  HPool.wet(rig, k)           helper: wet + drip on an HHD rig (no-op on stock rigs).
 *  HPool.stop()                = clear() (for Heist.stop()).
 *
 * Realism: PBR travertine / teak / stucco / glass-mosaic materials from assets/m3 with normal maps, HReal's sky IBL and sun
 * shadows (everything here is swept by HReal), water with Fresnel sky reflection + sun glints, a CPU ripple simulation
 * (waves, wall reflections, foam), refraction of the tiles through the waves, sun caustics on the floor, Beer-Lambert
 * absorption along the view path (the same for the sunken car and the swimmers: they go teal with depth), underwater view
 * (Snell's window, murk, motes, muffled sound), the splash (crown sheet, spray, mist, foam, wet deck, a wave over the
 * coping), bubbles from the sinking car, wet footprints + drips from Gefen, a crowd with swimwear that dances, drinks,
 * sunbathes, wades, and reacts (scatter, screams, phones out).
 * Prefixes: CSS pl-, i18n pl_, global HPool. Gated: only built for story 'crew3'. Everything invented (CORALINA). */
(function () {
  if (typeof I18N === 'undefined') return;
  Object.assign(I18N.he, {
    pl_jumpHint: 'תעלו מהירות! דרך השער, ישר לבריכה',
    pl_jumpSlow: 'לא מספיק מהר — סעו אחורה, קחו תאוצה ותיכנסו בגז',
    pl_swim: 'שוחים לשפה — ועולים החוצה',
    pl_climb: 'לצאת מהבריכה',
    pl_cart: 'חלוק + משקפי שמש',
    pl_cartTaken: 'כבר לבשתם חלוק',
    pl_objT: 'המסיבה בקורלינה',
    pl_obj1: 'לצאת מהמים',
    pl_obj2: 'להחליף מראה: עגלת המגבות (לא חובה)',
    pl_obj3: 'לצאת ביציאה לרחוב — עידו מחכה',
    pl_cops: 'המשטרה הגיעה. מחפשים "בחור בקפוצ׳ון שחור"',
    pl_exitCop: 'שוטר עומד ביציאה לרחוב ובודק כל מי שיוצא',
    pl_spotted: 'זיהו אתכם! רוצו ליציאה!',
    pl_lost: 'איבדו אתכם... תירגעו',
    pl_caught: 'תפסו את גפן',
    pl_disguised: 'חלוק ומשקפי שמש: סתם עוד אורח',
    pl_hoodie: 'קפוצ׳ון שחור ורטוב: בדיוק מה שהם מחפשים',
    pl_calm: 'לא לרוץ ליד שוטרים',
    pl_exit: 'החוצה',
    pl_megaphone: 'משטרה! אף אחד לא זז!',
    pl_cop1: 'מישהו ראה בחור בקפוצ׳ון שחור?',
    pl_cop2: 'הוא רטוב. הוא לא רחוק.',
    pl_cop3: 'תבדקו את הקבנות',
    pl_guest1: 'אחי, הוא קפץ עם האוטו!',
    pl_guest2: 'מצלם, מצלם!',
    pl_guest3: 'זה היה מטורף',
    pl_gefen1: 'מי רוצה לשחות?',
    pl_robe: 'עכשיו אני אורח כבוד',
    pl_sign: 'CORALINA',
  });
  Object.assign(I18N.en, {
    pl_jumpHint: 'Floor it! Through the gate, straight for the pool',
    pl_jumpSlow: 'Not enough speed - back up and come in hot',
    pl_swim: 'Swim to the edge and climb out',
    pl_climb: 'Climb out',
    pl_cart: 'Robe + shades',
    pl_cartTaken: 'You already have a robe',
    pl_objT: 'The party at CORALINA',
    pl_obj1: 'Get out of the water',
    pl_obj2: 'Change your look: the towel cart (optional)',
    pl_obj3: 'Walk out the street exit - Ido is waiting',
    pl_cops: 'The police are here. Looking for "a guy in a black hoodie"',
    pl_exitCop: 'A cop is posted at the street exit, checking everyone who leaves',
    pl_spotted: 'They made you! Run for the exit!',
    pl_lost: 'They lost you... stay calm',
    pl_caught: 'Gefen got caught',
    pl_disguised: 'Robe + shades: just another guest',
    pl_hoodie: "A wet black hoodie: exactly what they're looking for",
    pl_calm: "Don't run near the cops",
    pl_exit: 'Out',
    pl_megaphone: 'Police! Nobody move!',
    pl_cop1: 'Anyone seen a guy in a black hoodie?',
    pl_cop2: "He's wet. He can't be far.",
    pl_cop3: 'Check the cabanas',
    pl_guest1: 'Bro, he jumped in with the car!',
    pl_guest2: "I'm filming, I'm filming!",
    pl_guest3: 'That was insane',
    pl_gefen1: 'Anyone for a swim?',
    pl_robe: "Now I'm a VIP",
    pl_sign: 'CORALINA',
  });
})();

const HPool = {
  built: false, active: false, H: null, T: null, root: null, phase: 'idle', q: 'high',
  // ---- the layout (world metres; x east, z north; the deck is raised over the sand)
  X0: 290, X1: 334, Z0: 150, Z1: 215,
  POOL: { x0: 305, x1: 329, z0: 157, z1: 175 },
  WY: 0.33, DECK: 0.45, TERR: 0.9, DRIVE: 0.065,
  jumpZone: { x0: 284.0, x1: 298, z0: 157.0, z1: 173.0, minSpeed: 7 },
  pickup: { x: 286, z: 205, h: Math.PI },
  gate: { x: 288, z: 165 },
  exit: { x0: 288.4, x1: 291.4, z0: 201, z1: 209 },
  cover: { x0: 294, z0: 199.5, x1: 333, z1: 213.5 },
  swim: { on: false, depth: 0, wading: false, climbing: false },
  shots: {
    gate: { x: 279.5, y: 1.7, z: 153.5, lx: 292, ly: 2.0, lz: 165, fov: 55 },
    pool: { x: 333, y: 4.2, z: 150.6, lx: 314, ly: 0.2, lz: 168, fov: 55 },
    party: { x: 306, y: 2.0, z: 176.5, lx: 322, ly: 1.6, lz: 196, fov: 55 },
    deck: { x: 300.5, y: 2.4, z: 172.5, lx: 322, ly: 0.4, lz: 164, fov: 55 },
    under: { x: 320, y: -1.3, z: 160, lx: 316, ly: -1.6, lz: 168, fov: 65 },
    high: { x: 268, y: 34, z: 132, lx: 312, ly: 0, lz: 182, fov: 50 },
  },

  /* ---------- small helpers ---------- */
  lin(hex) { return new this.T.Color(hex).convertSRGBToLinear(); },
  rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; },
  inRect(x, z, r, m) { m = m || 0; return x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m; },
  inPool(x, z, m) { return this.inRect(x, z, this.POOL, m === undefined ? 0 : -m); },
  inClub(x, z) { return x > this.X0 - 0.01 && x < this.X1 + 0.01 && z > this.Z0 && z < this.Z1; },
  // the pool floor (world y) at x, z: entry steps at the west end, a shallow shelf, the slope, the deep end
  floorY(x, z) {
    const P = this.POOL;
    if (x < P.x0 + 2.4 && z > 159.5 && z < 168.5) { const s = Math.floor((x - P.x0) / 0.8); return [0.13, -0.17, -0.47][Math.max(0, Math.min(2, s))]; }
    if (x < 312) return -0.75;
    if (x < 318) return -0.75 - (x - 312) / 6 * 1.35;
    return -2.1;
  },
  // walkable height for people inside the club (HX.groundY is wrapped with this while the club is built)
  hY(x, z) {
    const D = this.DECK;
    if (x < 290.6) return null;                                                     // outside the west wall: the stock ground
    if (z > 157.6 && z < 172.4 && x < 293) return this.DRIVE;                       // the entry court
    if (z > 157.6 && z < 172.4 && x < 300) return this.DRIVE + (this.TERR - this.DRIVE) * (x - 293) / 7; // ramp + side stairs
    if (z > 155 && z < 177 && x >= 300 && x < 304.6) {                               // the terrace + its steps
      let y = this.TERR;
      if (x > 303.4) y = Math.min(y, this.TERR - (x - 303.4) / 1.2 * (this.TERR - D));
      if (z < 156) y = Math.min(y, D + (z - 155) * (this.TERR - D)); if (z > 176) y = Math.min(y, D + (177 - z) * (this.TERR - D));
      return Math.max(D, y);
    }
    return D;
  },
  // add a looping sfx-by-name with a stock fallback (section G names may not be merged yet)
  sfx(name, alt, o) {
    if (!window.HAudio) return; const ok = (n) => n && (HAudio.sfxNames || []).indexOf(n) >= 0;
    const n = ok(name) ? name : ok(alt) ? alt : null; if (n) { try { HAudio.sfx(n, o || {}); } catch (e) { /* */ } }
  },
  say(key, col) { if (window.HHud && HHud.ready) HHud.toast(t(key), col || '#e9f6ff'); },

  /* ---------- textures ---------- */
  tex(name, rep, srgb) {
    const k = name + (srgb ? '' : '_n'); this._tx = this._tx || {};
    if (this._tx[k]) return this._tx[k];
    const T = this.T, tx = new T.TextureLoader().load('assets/m3/' + name + '.jpg');
    tx.wrapS = tx.wrapT = T.RepeatWrapping; if (srgb) tx.encoding = T.sRGBEncoding;
    tx.anisotropy = Math.min(8, this.H.renderer.capabilities.getMaxAnisotropy()); this._tx[k] = tx; return tx;
  },
  canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; },
  ctex(c, srgb, rep) { const T = this.T, t = new T.CanvasTexture(c); if (srgb !== false) t.encoding = T.sRGBEncoding; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; this._own.push(t); return t; },
  // the stucco photo is pastel pink: a neutral warm-white copy for the club's walls (same grain)
  whiteStucco() {
    const T = this.T, [c, x] = this.canvas(512, 512), tx = new T.CanvasTexture(c); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.encoding = T.sRGBEncoding; this._own.push(tx);
    x.fillStyle = '#efebe4'; x.fillRect(0, 0, 512, 512);
    const img = new Image(); img.onload = () => {
      x.drawImage(img, 0, 0, 512, 512); const d = x.getImageData(0, 0, 512, 512), a = d.data;
      for (let i = 0; i < a.length; i += 4) { const l = 0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2], v = 236 + (l - 205) * 0.9; a[i] = v + 4; a[i + 1] = v + 1; a[i + 2] = v - 5; }
      x.putImageData(d, 0, 0); tx.needsUpdate = true;
    }; img.src = 'assets/m3/tex_stucco.jpg';
    return tx;
  },

  /* ---------- merged geometry builder (world-space UVs in metres / s) ---------- */
  G() { return { p: [], n: [], u: [], c: [], i: [] }; },
  quad(g, a, b, c, d, n, uv, col) {
    const o = g.p.length / 3; g.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    for (let k = 0; k < 4; k++) { g.n.push(n[0], n[1], n[2]); const cc = col || [1, 1, 1]; g.c.push(cc[0], cc[1], cc[2]); }
    for (let k = 0; k < 8; k++) g.u.push(uv[k]); g.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  },
  box(g, x0, y0, z0, x1, y1, z1, s, col, skip) {
    s = s || 1; skip = skip || '';
    if (skip.indexOf('t') < 0) this.quad(g, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], [x0 / s, -z1 / s, x1 / s, -z1 / s, x1 / s, -z0 / s, x0 / s, -z0 / s], col);
    if (skip.indexOf('b') < 0) this.quad(g, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], [x0 / s, z0 / s, x1 / s, z0 / s, x1 / s, z1 / s, x0 / s, z1 / s], col);
    if (skip.indexOf('E') < 0) this.quad(g, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], [-z1 / s, y0 / s, -z0 / s, y0 / s, -z0 / s, y1 / s, -z1 / s, y1 / s], col);
    if (skip.indexOf('W') < 0) this.quad(g, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], [z0 / s, y0 / s, z1 / s, y0 / s, z1 / s, y1 / s, z0 / s, y1 / s], col);
    if (skip.indexOf('N') < 0) this.quad(g, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], [x0 / s, y0 / s, x1 / s, y0 / s, x1 / s, y1 / s, x0 / s, y1 / s], col);
    if (skip.indexOf('S') < 0) this.quad(g, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], [-x1 / s, y0 / s, -x0 / s, y0 / s, -x0 / s, y1 / s, -x1 / s, y1 / s], col);
  },
  // append any THREE geometry transformed by m (Matrix4); uv scaled by s; col = linear [r,g,b] or null
  add(g, geo, m, col, s) {
    const T = this.T; s = s || 1; if (m) geo.applyMatrix4(m);
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, C = geo.attributes.color, o = g.p.length / 3;
    for (let k = 0; k < P.count; k++) {
      g.p.push(P.getX(k), P.getY(k), P.getZ(k)); g.n.push(N.getX(k), N.getY(k), N.getZ(k));
      g.u.push(U ? U.getX(k) / s : 0, U ? U.getY(k) / s : 0);
      if (C) g.c.push(C.getX(k), C.getY(k), C.getZ(k)); else { const cc = col || [1, 1, 1]; g.c.push(cc[0], cc[1], cc[2]); }
    }
    if (geo.index) for (let k = 0; k < geo.index.count; k++) g.i.push(o + geo.index.getX(k)); else for (let k = 0; k < P.count; k++) g.i.push(o + k);
    geo.dispose();
  },
  M(x, y, z, ry, rx, rz, sx, sy, sz) {
    const T = this.T, m = new T.Matrix4(), q = new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ'));
    return m.compose(new T.Vector3(x, y, z), q, new T.Vector3(sx || 1, sy === undefined ? (sx || 1) : sy, sz === undefined ? (sx || 1) : sz));
  },
  finish(g, mat, name, opt) {
    if (!g.p.length) return null;
    const T = this.T, geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(g.p, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(g.n, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(g.u, 2)); if (mat.vertexColors) geo.setAttribute('color', new T.Float32BufferAttribute(g.c, 3));
    geo.setIndex(g.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(g.i, 1) : new T.Uint16BufferAttribute(g.i, 1)); geo.computeBoundingSphere();
    const m = new T.Mesh(geo, mat); m.name = 'pl-' + name; m.matrixAutoUpdate = false; m.updateMatrix();
    if (opt && opt.noCast) m.userData.rlNoCast = true; if (opt && opt.order !== undefined) m.renderOrder = opt.order;
    this.root.add(m); return m;
  },

  /* ---------- materials ---------- */
  mats() {
    const T = this.T, H = this.H, env = H.env, lin = (h) => this.lin(h), M = this.M_ = {}, own = this._own;
    const std = (o) => { const m = new T.MeshStandardMaterial(Object.assign({ envMap: env, envMapIntensity: 0.8 }, o)); m.userData.lin = true; own.push(m); return m; };
    const lowQ = this.q === 'low';
    M.trav = std({ map: this.tex('tex_travertine', 1, true), normalMap: lowQ ? null : this.tex('nrm_travertine'), normalScale: new T.Vector2(0.6, 0.6), roughness: 0.62, color: lin(0xfaf6ee), vertexColors: true });
    M.teak = std({ map: this.tex('tex_teak', 1, true), normalMap: lowQ ? null : this.tex('nrm_teak'), normalScale: new T.Vector2(0.7, 0.7), roughness: 0.58, color: lin(0xe8dccd), vertexColors: true });
    M.stucco = std({ map: this.whiteStucco(), normalMap: lowQ ? null : this.tex('nrm_stucco'), normalScale: new T.Vector2(0.8, 0.8), roughness: 0.86, vertexColors: true, envMapIntensity: 0.5 });
    M.tile = std({ map: this.tex('tex_pooltile', 1, true), normalMap: lowQ ? null : this.tex('nrm_pooltile'), normalScale: new T.Vector2(0.55, 0.55), roughness: 0.12, metalness: 0.0, envMapIntensity: 0.55 });
    M.coping = std({ map: this.tex('tex_travertine', 1, true), normalMap: lowQ ? null : this.tex('nrm_travertine'), normalScale: new T.Vector2(0.4, 0.4), roughness: 0.48, color: lin(0xfffcf6), vertexColors: true });
    M.concrete = std({ map: this.tex('tex_concrete', 1, true), normalMap: lowQ ? null : this.tex('nrm_concrete'), roughness: 0.82, color: lin(0xf2efe9) });
    M.marble = std({ map: this.tex('tex_marble', 1, true), normalMap: lowQ ? null : this.tex('nrm_marble'), normalScale: new T.Vector2(0.3, 0.3), roughness: 0.18, envMapIntensity: 1 });
    M.paint = std({ color: 0xffffff, roughness: 0.42, metalness: 0.0, vertexColors: true });
    M.metal = std({ color: lin(0xd9dde2), roughness: 0.24, metalness: 1.0, envMapIntensity: 1.2, vertexColors: true });
    M.dark = std({ color: 0xffffff, roughness: 0.55, metalness: 0.1, vertexColors: true });
    M.fabric = std({ color: 0xffffff, roughness: 0.92, metalness: 0.0, vertexColors: true, envMapIntensity: 0.35, side: T.DoubleSide });
    M.glass = std({ color: lin(0xcfe6e4), roughness: 0.05, metalness: 0.0, transparent: true, opacity: 0.16, envMapIntensity: 1.4, depthWrite: false });
    M.leaf = std({ map: this.leafTex(), alphaTest: 0.42, side: T.DoubleSide, roughness: 0.72, color: 0xffffff, vertexColors: true, envMapIntensity: 0.4 });
    M.bark = std({ map: this.tex('tex_bark', 1, true), normalMap: lowQ ? null : this.tex('nrm_bark'), roughness: 0.92, color: lin(0xd8cfc4) });
    M.glow = new T.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false }); M.glow.userData.lin = true; own.push(M.glow);
    M.sign = new T.MeshBasicMaterial({ map: this.signTex(), transparent: true, toneMapped: false, depthWrite: false }); own.push(M.sign);
    M.halo = new T.PointsMaterial({ size: 1, map: this.dotTex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true, sizeAttenuation: true, toneMapped: false }); own.push(M.halo);
    return M;
  },
  leafTex() { // tropical leaf cards: palm leaflets / monstera / sea-grape on transparent (one 512 atlas, 4 kinds in quarters)
    const [c, x] = this.canvas(512, 512), R = this.rng(77);
    const leaf = (cx, cy, len, w, ang, col) => { x.save(); x.translate(cx, cy); x.rotate(ang); const g = x.createLinearGradient(0, -w, 0, w); g.addColorStop(0, col[0]); g.addColorStop(0.5, col[1]); g.addColorStop(1, col[0]); x.fillStyle = g;
      x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * 0.5, -w, len, 0); x.quadraticCurveTo(len * 0.5, w, 0, 0); x.fill(); x.strokeStyle = 'rgba(220,240,170,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 0); x.lineTo(len, 0); x.stroke(); x.restore(); };
    // q0: palm frond (leaflets along a rachis), q1: broad tropical leaves, q2: sea-grape hedge clump, q3: bougainvillea (pink)
    for (let k = 0; k < 44; k++) { const t = k / 44, y = 8 + t * 240, s = Math.sin(t * Math.PI); leaf(128, y, 96 * s + 18, 6 + 3 * s, -0.5 - R() * 0.2, ['#2c5a22', '#5f9a3a']); leaf(128, y, 96 * s + 18, 6 + 3 * s, Math.PI + 0.5 + R() * 0.2, ['#2c5a22', '#5f9a3a']); }
    x.strokeStyle = '#6a7a3a'; x.lineWidth = 3; x.beginPath(); x.moveTo(128, 4); x.lineTo(128, 252); x.stroke();
    for (let k = 0; k < 16; k++) leaf(256 + 30 + R() * 190, 20 + R() * 220, 60 + R() * 50, 18 + R() * 12, R() * 6.28, ['#1f4a1c', '#4a8a34']);
    for (let k = 0; k < 140; k++) { const a = R() * 6.28, r = R() * 110; x.fillStyle = ['#2f5f28', '#3f7a30', '#56903c', '#28501f'][k % 4]; x.beginPath(); x.ellipse(128 + Math.cos(a) * r, 384 + Math.sin(a) * r * 0.95, 13 + R() * 8, 11 + R() * 7, R() * 3, 0, 6.28); x.fill(); }
    for (let k = 0; k < 120; k++) { const a = R() * 6.28, r = R() * 108; x.fillStyle = k % 3 ? ['#e2307a', '#f04a92', '#c81e66'][k % 3] : '#3f7a30'; x.beginPath(); x.ellipse(384 + Math.cos(a) * r, 384 + Math.sin(a) * r, 8 + R() * 6, 7 + R() * 5, R() * 3, 0, 6.28); x.fill(); }
    return this.ctex(c, true);
  },
  dotTex() { const [c, x] = this.canvas(64, 64), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return this.ctex(c, false); },
  // the CORALINA lettering (brass on the gate fin, lit from behind) + small signs in one atlas (1024 x 512)
  signTex() {
    const [c, x] = this.canvas(1024, 512);
    x.clearRect(0, 0, 1024, 512); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '300 118px Georgia, "Times New Roman", serif'; x.shadowColor = 'rgba(255,190,120,.9)'; x.shadowBlur = 26; x.fillStyle = '#ffe8c4';
    const sp = (txt, cx, cy, k) => { const w = x.measureText(txt).width + k * (txt.length - 1); let px = cx - w / 2; for (const ch of txt) { const cw = x.measureText(ch).width; x.fillText(ch, px + cw / 2, cy); px += cw + k; } };
    sp('CORALINA', 512, 92, 26); x.shadowBlur = 0; x.font = '400 30px Georgia, serif'; x.fillStyle = '#f6dcb4'; sp('BEACH  ·  CLUB  ·  POOL', 512, 190, 9);
    x.fillStyle = '#1b2a2c'; x.fillRect(0, 256, 512, 128); x.fillStyle = '#f4efe6'; x.font = '600 52px Arial, sans-serif'; x.fillText('EXIT  ·  יציאה  →', 256, 320);
    x.fillStyle = '#f4efe6'; x.fillRect(512, 256, 512, 128); x.fillStyle = '#9a1e1e'; x.font = '700 44px Arial, sans-serif'; x.fillText('NO DIVING · אסור לקפוץ', 768, 320);
    x.fillStyle = '#fbf7ef'; x.fillRect(0, 384, 1024, 128); x.fillStyle = '#21464a'; x.font = '600 50px Georgia, serif'; sp('CORALINA  ·  TOWELS', 512, 448, 6);
    return this.ctex(c, true);
  },

  /* =================================================================== build */
  build(H, opts) {
    opts = opts || {};
    const st = H && H.opts ? H.opts.story : null;
    if (!opts.force && st !== 'crew3' && !(typeof HMission !== 'undefined' && HMission.story === 'crew3')) return false;
    if (this.built && this.root && this.root.parent === H.scene) { this.hookMods(H); return true; }
    if (this.built) this.clear();
    this.H = H; this.T = H.T; this.q = H.q || 'high'; this._own = []; this._cols = []; this._circ = [];
    const T = this.T; this.root = new T.Group(); this.root.name = 'pl-coralina'; H.scene.add(this.root);
    this.mats();
    try {
      this.buildDeck(); this.buildWalls(); this.buildEntry(); this.buildLobby(); this.buildPoolShell(); this.buildWater();
      this.buildFurniture(); this.buildPergola(); this.buildBarDj(); this.buildPlants(); this.buildLights();
      this.buildFloats(); this.buildCrowd();
    } catch (e) { console.error(e); }
    this.patchGround(true); this.hookRefl(true);
    if (window.HBeach && HBeach.addCover) { try { this._coverId = HBeach.addCover(this.cover.x0, this.cover.z0, this.cover.x1, this.cover.z1); } catch (e) { /* */ } }
    this.built = true; this.hookMods(H);
    return true;
  },
  hookMods(H) {
    if (!H.mods) H.mods = [];
    if (!this._mod) this._mod = { preUpdate: (dt) => this.preUpdate(dt), update: (dt) => this.update(dt) };
    if (H.mods.indexOf(this._mod) < 0) H.mods.push(this._mod);
  },
  col(x0, z0, x1, z1, h, kind) { const b = HX.addBox(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), h || 1.2, kind || 'wall'); this._cols.push(b); return b; },
  circ(x, z, r, kind) { const c = HX.addCircle(x, z, r, kind || 'wall', null); this._circ.push(c); return c; },
  // remove our colliders from the shared grid (HX has no remover: drop them from boxes / circles / cells)
  dropCols() {
    const bs = new Set(this._cols || []), cs = new Set(this._circ || []); if (!bs.size && !cs.size) return;
    HX.boxes = HX.boxes.filter(b => !bs.has(b)); HX.circles = HX.circles.filter(c => !cs.has(c));
    for (const [, a] of HX.cells) { a.b = a.b.filter(b => !bs.has(b)); a.c = a.c.filter(c => !cs.has(c)); }
    this._cols = []; this._circ = [];
  },
  // HX.groundY / HX.deckY see the club's raised deck while it stands (restored by clear())
  patchGround(on) {
    if (on && !this._gy) {
      const og = HX.groundY, od = HX.deckY, P = this;
      this._gy = og; this._dy = od;
      HX.groundY = function (x, z) { if (P.built && x >= 290.6 && x <= P.X1 && z >= P.Z0 && z <= P.Z1) { const y = P.hY(x, z); if (y !== null) return y; } return og.call(this, x, z); };
      HX.deckY = function (x, z) { if (P.built && x > 290.6 && x < 293 && z > 157.6 && z < 172.4) return 0.07; return od.call(this, x, z); };
    } else if (!on && this._gy) { HX.groundY = this._gy; HX.deckY = this._dy; this._gy = this._dy = null; }
  },
  // the engine's planar reflection mirrors the street at y 0.02. Near the club its near plane is moved up to the water
  // line, so the mirror camera (below ground) cannot see the basin, the drowned car or legs in the water; the surface
  // then reads that image shifted by the 0.31 m difference. Only with HReal's sky in the image (else the sky is black).
  hookRefl(on) {
    const H = this.H; if (!H || !H.reflect || !H.reflRT) return;
    if (on && !this._rfl) {
      const P = this, T = this.T, orig = H.updateReflection, n = new T.Vector3(0, 1, 0), pt = new T.Vector3(), pl = new T.Plane(), cl = new T.Vector4(), q = new T.Vector4();
      this._rfl = orig;
      H.updateReflection = function () {
        const r = orig.apply(this, arguments), U = P._wu; if (U) U.uReflOn.value = 0;
        if (r !== true || !P.built || !U) return r;
        const c = this.camera.position;
        if (!(c.x > 262 && c.x < 352 && c.z > 135 && c.z < 230 && c.y > P.WY + 0.03 && this.postFx && this.postFx.reflMask)) return r; // HReal on high renders every layer into the mirror; med: no club in it
        const rc = this.reflCam; rc.projectionMatrix.copy(this.camera.projectionMatrix);
        pt.set(0, P.WY + 0.003, 0); pl.setFromNormalAndCoplanarPoint(n, pt); pl.applyMatrix4(rc.matrixWorldInverse);
        cl.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
        const E = rc.projectionMatrix.elements;
        q.x = (Math.sign(cl.x) + E[8]) / E[0]; q.y = (Math.sign(cl.y) + E[9]) / E[5]; q.z = -1.0; q.w = (1.0 + E[10]) / E[14];
        cl.multiplyScalar(2.0 / cl.dot(q));
        E[2] = cl.x; E[6] = cl.y; E[10] = cl.z + 1.0 - 0.003; E[14] = cl.w;
        U.uReflOn.value = 1; return r;
      };
    } else if (!on && this._rfl) { H.updateReflection = this._rfl; this._rfl = null; }
  },

  /* ---------- the deck: travertine pavers on a raised slab, a stone skirt down to the sand ---------- */
  buildDeck() {
    const g = this.G(), sk = this.G(), D = this.DECK, P = this.POOL, S = 2.4, w = [1, 1, 1];
    const top = (x0, z0, x1, z1) => this.box(g, x0, D - 0.3, z0, x1, D, z1, S, w, 'bWENS');
    // around the pool (the coping ring is its own mesh): south, north, west, east strips
    top(290.6, 150.6, 334, P.z0 - 0.35); top(290.6, P.z1 + 0.35, 334, 214.4);
    top(304.6, P.z0 - 0.35, P.x0 - 0.35, P.z1 + 0.35); top(P.x1 + 0.35, P.z0 - 0.35, 334, P.z1 + 0.35);
    // the west strip next to the court (behind the side stairs): x 290.6..300 for z 150.6..157.6 and 172.4..214.4 already in the big strips
    // skirt: the east retaining wall down to the sand (it slopes away toward the sea) + a bullnose edge
    this.box(sk, 333.6, -0.9, 150.6, 334.05, D + 0.02, 214.4, 1.2, this.lin3(0xdcd6cc), 'b');
    this.finish(g, this.M_.trav, 'deck', { noCast: true });
    this.finish(sk, this.M_.stucco, 'skirt');
    this.col(333.7, 150, 335, 215, 1.6);                                             // the glass balustrade line
  },
  lin3(hex) { const c = this.lin(hex); return [c.r, c.g, c.b]; },

  /* ---------- perimeter: stucco walls with a teak cap, the gate pillars + sign, the exit arch, hedges ---------- */
  buildWalls() {
    const st = this.G(), tk = this.G(), gl = this.G(), mt = this.G(), D = this.DECK;
    const wall = (x0, z0, x1, z1, h) => { this.box(st, x0, -0.1, z0, x1, h, z1, 2, [1, 1, 1], 'b'); this.box(tk, x0 - 0.04, h, z0 - 0.04, x1 + 0.04, h + 0.06, z1 + 0.04, 2, [1, 1, 1], 'b'); this.col(x0, z0, x1, z1, h); };
    // west (street front): gate z 158..172, exit z 201..209
    wall(290, 150, 290.6, 157.4, 1.5); wall(290, 172.6, 290.6, 201, 1.5); wall(290, 209, 290.6, 215, 1.5);
    wall(290, 150, 334, 150.6, 1.9); wall(290, 214.4, 334, 215, 1.9);
    // gate pillars (2.8 m) with the sign fin on the south one
    this.box(st, 289.6, -0.1, 156.6, 290.9, 2.9, 157.6, 2, [1, 1, 1], 'b'); this.box(st, 289.6, -0.1, 172.4, 290.9, 2.9, 173.4, 2, [1, 1, 1], 'b');
    this.box(tk, 289.5, 2.9, 156.5, 291, 2.98, 157.7, 2, [1, 1, 1], 'b'); this.box(tk, 289.5, 2.9, 172.3, 291, 2.98, 173.5, 2, [1, 1, 1], 'b');
    this.col(289.6, 156.6, 290.9, 157.6, 2.9); this.col(289.6, 172.4, 290.9, 173.4, 2.9);
    // the sign wall: a 7 m stucco fin along the street south of the gate, CORALINA lettering lit from behind
    this.box(st, 289.0, -0.1, 150.2, 289.6, 3.4, 156.6, 2, [1, 1, 1], 'b'); this.col(289.0, 150.2, 289.6, 156.6, 3.4);
    const sg = this.G(); this.quad(sg, [288.96, 1.7, 156.3], [288.96, 1.7, 150.5], [288.96, 3.15, 150.5], [288.96, 3.15, 156.3], [-1, 0, 0], [0, 0.62, 1, 0.62, 1, 1, 0, 1]);
    this.finish(sg, this.M_.sign, 'sign', { noCast: true, order: 2 });
    // the exit: two slim pillars + a teak beam + the EXIT sign
    this.box(st, 289.7, -0.1, 200.4, 290.7, 2.6, 201, 2, [1, 1, 1], 'b'); this.box(st, 289.7, -0.1, 209, 290.7, 2.6, 209.6, 2, [1, 1, 1], 'b');
    this.box(tk, 289.6, 2.6, 200.3, 290.8, 2.85, 209.7, 2, [1, 1, 1], 'b');
    const es = this.G(); this.quad(es, [289.58, 2.62, 207.2], [289.58, 2.62, 202.8], [289.58, 2.84, 202.8], [289.58, 2.84, 207.2], [-1, 0, 0], [0, 0.25, 0.5, 0.25, 0.5, 0.5, 0, 0.5]);
    this.quad(es, [290.82, 2.62, 202.8], [290.82, 2.62, 207.2], [290.82, 2.84, 207.2], [290.82, 2.84, 202.8], [1, 0, 0], [0, 0.25, 0.5, 0.25, 0.5, 0.5, 0, 0.5]);
    this.finish(es, this.M_.sign, 'exit-sign', { noCast: true });
    // glass balustrade on the sea side (frameless, a steel cap rail)
    this.box(gl, 333.82, D, 150.6, 333.86, D + 1.05, 214.4, 1, [1, 1, 1]); this.box(mt, 333.78, D + 1.05, 150.6, 333.9, D + 1.09, 214.4, 1, [1, 1, 1]);
    this.finish(st, this.M_.stucco, 'walls'); this.finish(tk, this.M_.teak, 'caps');
    this.finish(gl, this.M_.glass, 'balustrade', { noCast: true }); this.finish(mt, this.M_.metal, 'rails');
  },

  /* ---------- the entry court: pavers, bollards, the boom barrier, the valet podium, the teak ramp + side stairs ---------- */
  buildEntry() {
    const T = this.T, pv = this.G(), tk = this.G(), st = this.G(), mt = this.G(), pt = this.G(), Dv = this.DRIVE, TE = this.TERR;
    this.box(pv, 290.6, Dv - 0.2, 157.6, 293, Dv, 172.4, 2.4, [0.92, 0.9, 0.86], 'b');
    this.box(pv, 286.2, 0.0, 157.6, 290.6, 0.055, 172.4, 2.4, [0.86, 0.84, 0.8], 'b');          // the apron across the sand to the kerb
    // the ramp: teak boards on a stone cheek, rising 0.065 -> 0.9 over 7 m (z 161..169)
    const rz0 = 161, rz1 = 169, rx0 = 293, rx1 = 300;
    this.quad(tk, [rx0, Dv, rz1], [rx1, TE, rz1], [rx1, TE, rz0], [rx0, Dv, rz0], [-0.118, 0.993, 0], [rx0 / 2, -rz1 / 2, rx1 / 2, -rz1 / 2, rx1 / 2, -rz0 / 2, rx0 / 2, -rz0 / 2]);
    for (const [z, nz] of [[rz0, -1], [rz1, 1]]) { const zz = z + nz * 0.0; this.quad(st, nz > 0 ? [rx0, Dv - 0.1, zz] : [rx1, Dv - 0.1, zz], nz > 0 ? [rx1, Dv - 0.1, zz] : [rx0, Dv - 0.1, zz], nz > 0 ? [rx1, TE, zz] : [rx0, Dv, zz], nz > 0 ? [rx0, Dv, zz] : [rx1, TE, zz], [0, 0, nz], [0, 0, 3.5, 0, 3.5, 0.5, 0, 0.5]); }
    // side stairs (travertine treads, 6 risers) z 157.6..161 and 169..172.4
    const tr = this.G();
    for (const [z0, z1] of [[157.6, rz0], [rz1, 172.4]]) for (let k = 0; k < 6; k++) { const x0 = rx0 + k * (rx1 - rx0) / 6, y = Dv + (k + 1) * (TE - Dv) / 6; this.box(tr, x0, Dv - 0.1, z0, rx1, y, z1, 2.4, [1, 1, 1], 'b'); }
    // a stainless handrail down the middle of each stair + low planters between stair and ramp
    for (const z of [159.3, 170.7]) { this.add(mt, new T.CylinderGeometry(0.025, 0.025, 7.1, 8), this.M((rx0 + rx1) / 2, (Dv + TE) / 2 + 0.95, z, 0, 0, Math.PI / 2 - Math.atan2(TE - Dv, 7))); for (const x of [293.3, 296.5, 299.7]) this.add(mt, new T.CylinderGeometry(0.02, 0.02, 0.95, 8), this.M(x, Dv + (TE - Dv) * (x - rx0) / 7 + 0.475, z)); }
    // bollards across the court mouth of the ramp (stainless, 0.9 m): they stop a slow car; a fast one is scripted through
    this.bollards = [];
    for (const z of [161.8, 163.4, 165, 166.6, 168.2]) { const b = new T.Mesh(new T.CylinderGeometry(0.11, 0.12, 0.9, 14), this.M_.metal); b.position.set(292.7, Dv + 0.45, z); this.root.add(b); this.bollards.push({ m: b, x: 292.7, z, v: null }); this.own(b.geometry); this.circ(292.7, z, 0.3); }
    // the boom barrier: a white arm with red bands, hinged on a post on the south side
    const post = new T.Mesh(new T.BoxGeometry(0.34, 1.05, 0.34), this.M_.paint); post.position.set(291.2, 0.55, 158.2); this.root.add(post); this.own(post.geometry);
    const arm = new T.Group(); arm.position.set(291.2, 0.98, 158.2); this.root.add(arm);
    const [c, x] = this.canvas(256, 16); x.fillStyle = '#f4f2ee'; x.fillRect(0, 0, 256, 16); x.fillStyle = '#c8262a'; for (let k = 0; k < 8; k++) x.fillRect(16 + k * 32, 0, 14, 16);
    const am = new T.MeshStandardMaterial({ map: this.ctex(c, true), roughness: 0.45, envMap: this.H.env }); am.userData.lin = true; this._own.push(am);
    const ab = new T.Mesh(new T.BoxGeometry(0.08, 0.08, 12.6), am); ab.position.z = 6.3; arm.add(ab); this.own(ab.geometry); this.boom = { g: arm, a: 0, v: 0, broke: false };
    // the valet podium + a brass lamp, velvet ropes on stanchions along the court
    this.box(tk, 291.6, Dv, 170.9, 292.4, Dv + 1.1, 171.5, 1, [0.8, 0.7, 0.6]); this.box(mt, 291.5, Dv + 1.1, 170.8, 292.5, Dv + 1.14, 171.6, 1, [0.95, 0.78, 0.45]);
    this.col(291.6, 170.9, 292.4, 171.5, 1.1);
    // planters (stucco boxes) flanking the ramp on the terrace edge
    for (const z of [158.4, 171.6]) this.box(pt, 300.2, TE, z - 0.8, 301.8, TE + 0.7, z + 0.8, 2, [0.98, 0.97, 0.95]);
    // terrace (top 0.9) and its steps down to the deck on the pool side + the ends
    const tz0 = 155, tz1 = 177;
    this.box(tr, 300, this.DECK - 0.2, 156, 303.4, TE, 176, 2.4, [1, 1, 1], 'b');
    for (let k = 0; k < 3; k++) { const y = TE - (k + 1) * (TE - this.DECK) / 3; this.box(tr, 303.4 + k * 0.4, this.DECK - 0.2, 156 + 0, 303.8 + k * 0.4, y + (TE - this.DECK) / 3, 176, 2.4, [1, 1, 1], 'b'); }
    for (const [za, zb, s] of [[tz0, 156, -1], [176, tz1, 1]]) for (let k = 0; k < 3; k++) { const y = this.DECK + (TE - this.DECK) * (3 - k) / 3; const z0 = s < 0 ? 156 - (k + 1) * 0.34 : 176 + k * 0.34, z1 = z0 + 0.34; this.box(tr, 300, this.DECK - 0.2, z0, 303.4, y, z1, 2.4, [1, 1, 1], 'b'); }
    this.finish(pv, this.M_.trav, 'court', { noCast: true }); this.finish(tk, this.M_.teak, 'ramp'); this.finish(st, this.M_.stucco, 'ramp-cheeks');
    this.finish(tr, this.M_.trav, 'stairs'); this.finish(mt, this.M_.metal, 'entry-metal'); this.finish(pt, this.M_.stucco, 'planters');
    this.col(300.2, 157.6, 301.8, 159.2, 1.6); this.col(300.2, 170.8, 301.8, 172.4, 1.6);
  },
  own(x) { this._own.push(x); return x; },

  /* ---------- the lobby pavilion: board-formed concrete box, floor-to-ceiling glass to the court, a thin roof slab ---------- */
  buildLobby() {
    const T = this.T, cn = this.G(), gl = this.G(), pt = this.G(), wd = this.G(), gw = this.G(), D = this.DECK;
    const x0 = 291, x1 = 299.6, z0 = 150.6, z1 = 157.6, h = 3.6;
    this.box(cn, x0, D, z0, x1, D + h, z0 + 0.3, 3, [1, 1, 1]); this.box(cn, x0, D, z0, x0 + 0.3, D + h, z1, 3, [1, 1, 1]); this.box(cn, x1 - 0.3, D, z0, x1, D + h, z1, 3, [1, 1, 1]);
    this.box(pt, x0 - 0.3, D + h, z0 - 0.2, x1 + 1.2, D + h + 0.32, z1 + 2.6, 2, [1, 1, 1]);                 // the roof slab (overhang = canopy)
    this.box(gl, x0 + 0.3, D, z1 - 0.06, x1 - 0.3, D + h, z1, 1, [1, 1, 1]);                                 // the glass front
    for (let x = x0 + 1.4; x < x1 - 0.5; x += 1.6) this.box(pt, x - 0.03, D, z1 - 0.08, x + 0.03, D + h, z1 + 0.01, 1, [0.12, 0.12, 0.13]); // mullions
    // the reception desk (walnut + a marble top), a backlit panel, two lounge chairs, a pendant line of warm globes
    this.box(wd, 293.2, D, 153.2, 297.4, D + 1.05, 154.0, 1, [0.55, 0.36, 0.22]); this.box(cn, 293.1, D + 1.05, 153.1, 297.5, D + 1.1, 154.1, 1, [1, 1, 1]);
    this.box(gw, 292.6, D + 1.0, 150.92, 298.2, D + 2.9, 150.94, 1, this.lin3(0xffd7a4));
    const gs = this.G(); for (let k = 0; k < 4; k++) this.add(gs, new T.SphereGeometry(0.16, 12, 8), this.M(293.5 + k * 1.3, D + 2.7, 155.2), this.lin3(0xffe2b8));
    this.finish(cn, this.M_.concrete, 'lobby'); this.finish(gl, this.M_.glass, 'lobby-glass', { noCast: true }); this.finish(pt, this.M_.paint, 'lobby-roof');
    this.finish(wd, this.M_.teak, 'lobby-desk'); this.finish(gw, this.M_.glow, 'lobby-glow', { noCast: true }); this.finish(gs, this.M_.glow, 'lobby-globes', { noCast: true });
    this.col(x0, z0, x1, z1, h);
  },
};

/* =================================================================== the pool: basin, coping, ladders, water */
Object.assign(HPool, {
  buildPoolShell() {
    this.makeRip();
    const T = this.T, P = this.POOL, tl = this.G(), cp = this.G(), mt = this.G(), D = this.DECK, top = D - 0.03, s = 0.5;
    const band = [0.62, 0.72, 0.95], W = [1, 1, 1], WB = top - 0.22;               // the darker waterline band (glass mosaic, deep blue)
    const fy = (x) => this.floorY(x, 158);                                         // floor profile along x (outside the steps)
    const xs = [P.x0, 312, 313.5, 315, 316.5, 318, P.x1];
    // floor
    for (let k = 0; k < xs.length - 1; k++) { const a = xs[k], b = xs[k + 1], ya = fy(a + 1e-3), yb = fy(b - 1e-3), n = [-(yb - ya), b - a, 0], L = Math.hypot(n[0], n[1]);
      this.quad(tl, [a, ya, P.z1], [b, yb, P.z1], [b, yb, P.z0], [a, ya, P.z0], [n[0] / L, n[1] / L, 0], [a / s, -P.z1 / s, b / s, -P.z1 / s, b / s, -P.z0 / s, a / s, -P.z0 / s]); }
    // side walls (south z0 facing +z, north z1 facing -z) following the floor, with the waterline band
    for (let k = 0; k < xs.length - 1; k++) { const a = xs[k], b = xs[k + 1], ya = fy(a + 1e-3), yb = fy(b - 1e-3);
      this.quad(tl, [a, ya, P.z0], [b, yb, P.z0], [b, WB, P.z0], [a, WB, P.z0], [0, 0, 1], [a / s, ya / s, b / s, yb / s, b / s, WB / s, a / s, WB / s], W);
      this.quad(tl, [a, WB, P.z0], [b, WB, P.z0], [b, top, P.z0], [a, top, P.z0], [0, 0, 1], [a / s, WB / s, b / s, WB / s, b / s, top / s, a / s, top / s], band);
      this.quad(tl, [b, yb, P.z1], [a, ya, P.z1], [a, WB, P.z1], [b, WB, P.z1], [0, 0, -1], [b / s, yb / s, a / s, ya / s, a / s, WB / s, b / s, WB / s], W);
      this.quad(tl, [b, WB, P.z1], [a, WB, P.z1], [a, top, P.z1], [b, top, P.z1], [0, 0, -1], [b / s, WB / s, a / s, WB / s, a / s, top / s, b / s, top / s], band); }
    // end walls
    for (const [x, nx, y0] of [[P.x0, 1, fy(P.x0 + 0.01)], [P.x1, -1, fy(P.x1 - 0.01)]]) for (const [ya, yb, c] of [[y0, WB, W], [WB, top, band]]) {
      const za = nx > 0 ? P.z0 : P.z1, zb = nx > 0 ? P.z1 : P.z0;
      this.quad(tl, [x, ya, zb], [x, ya, za], [x, yb, za], [x, yb, zb], [nx, 0, 0], [zb / s, ya / s, za / s, ya / s, za / s, yb / s, zb / s, yb / s], c); }
    // entry steps (west end, z 159.5..168.5): three tiled treads with a white nosing line
    const tops = [0.13, -0.17, -0.47];
    for (let k = 0; k < 3; k++) { const x0 = P.x0, x1 = P.x0 + 0.8 * (k + 1); this.box(tl, x0, fy(x0 + 0.1) - 0.01, 159.5, x1, tops[k], 168.5, s, W, 'bW');
      this.box(cp, x1 - 0.06, tops[k] - 0.012, 159.5, x1, tops[k] + 0.004, 168.5, 1, [1, 1, 1], 'bW'); }
    // coping: 0.35 m travertine ring, a bullnose to the water
    const c0 = 0.35;
    this.box(cp, P.x0 - c0, top - 0.06, P.z0 - c0, P.x1 + c0, D, P.z0, 1.2, W, 'b'); this.box(cp, P.x0 - c0, top - 0.06, P.z1, P.x1 + c0, D, P.z1 + c0, 1.2, W, 'b');
    this.box(cp, P.x0 - c0, top - 0.06, P.z0, P.x0, D, P.z1, 1.2, W, 'b'); this.box(cp, P.x1, top - 0.06, P.z0, P.x1 + c0, D, P.z1, 1.2, W, 'b');
    for (const [a, b, z] of [[P.x0, P.x1, P.z0], [P.x0, P.x1, P.z1]]) this.add(cp, new T.CylinderGeometry(0.035, 0.035, b - a, 8, 1, false, 0, Math.PI * 2), this.M((a + b) / 2, D - 0.035, z, 0, 0, Math.PI / 2), W);
    for (const x of [P.x0, P.x1]) this.add(cp, new T.CylinderGeometry(0.035, 0.035, P.z1 - P.z0, 8), this.M(x, D - 0.035, (P.z0 + P.z1) / 2, 0, Math.PI / 2, 0), W);
    // stainless ladders in the deep end (two rails bent over the coping + three treads)
    for (const [z, sz] of [[P.z0, 1], [P.z1, -1]]) for (const x of [323.4, 324.1]) {
      this.add(mt, new T.CylinderGeometry(0.022, 0.022, 1.45, 10), this.M(x, D - 0.55, z + sz * 0.16));
      this.add(mt, new T.TorusGeometry(0.17, 0.022, 8, 12, Math.PI), this.M(x, D + 0.17, z + sz * 0.0, Math.PI / 2 * (sz > 0 ? 1 : -1), 0, 0));
      this.add(mt, new T.CylinderGeometry(0.022, 0.022, 0.4, 10), this.M(x, D - 0.02, z - sz * 0.17)); }
    for (const [z, sz] of [[P.z0, 1], [P.z1, -1]]) for (let k = 0; k < 3; k++) this.box(mt, 323.4, D - 0.45 - k * 0.3, z + sz * 0.08, 324.1, D - 0.42 - k * 0.3, z + sz * 0.2, 1, W);
    // underwater lights: lens discs on the side walls (they glow at dusk; at golden hour a soft aqua)
    const lg = this.G(); this.poolLights = [];
    for (const x of [309.5, 317.5, 325.5]) for (const [z, nz] of [[P.z0 + 0.01, 1], [P.z1 - 0.01, -1]]) { this.add(lg, new T.CircleGeometry(0.16, 16), this.M(x, -0.25, z, nz > 0 ? 0 : Math.PI), [1.6, 2.6, 2.6]); this.poolLights.push([x, -0.25, z]); }
    this.M_.tile.vertexColors = true;
    this.basin = this.finish(tl, this.M_.tile, 'basin', { noCast: true });
    this.finish(cp, this.M_.coping, 'coping'); this.finish(mt, this.M_.metal, 'ladders'); this.lightMesh = this.finish(lg, this.M_.glow, 'pool-lights', { noCast: true });
    this.patchBasin(this.M_.tile);
    // a no-diving plaque at the shallow end + the lifeguard chair at the deep end
    const pl = this.G(); this.quad(pl, [306.0, D + 0.02, 156.55], [308.6, D + 0.02, 156.55], [308.6, D + 0.32, 156.55], [306.0, D + 0.32, 156.55], [0, 0, 1], [0.5, 0.75, 1, 0.75, 1, 1, 0.5, 1]);
    this.finish(pl, this.M_.sign, 'plaque', { noCast: true });
  },

  /* ---------- shared water uniforms (basin, surface, submerged things) ---------- */
  wu() {
    if (this._wu) return this._wu;
    const T = this.T, P = this.POOL;
    this._wu = {
      uRip: { value: this.rip.tex }, uRect: { value: new T.Vector4(P.x0, P.z0, P.x1 - P.x0, P.z1 - P.z0) }, uWY: { value: this.WY }, uT: { value: 0 },
      uSig: { value: new T.Vector3(0.42, 0.085, 0.07) }, uScat: { value: new T.Vector3(0.012, 0.075, 0.085) },
      uSunDir: { value: new T.Vector3(0.9, 0.12, -0.4).normalize() }, uSunCol: { value: new T.Color(1, 0.75, 0.55) }, uCaus: { value: 1.0 },
      uLightK: { value: 0.25 }, uWav: { value: this.waveTex() }, uDetail: { value: 1.0 },
      // the engine's planar reflection (mirror at y 0.02, re-clipped at the water line by hookRefl): uRC = 1 while it renders
      tRefl: { value: this.H.reflRT ? this.H.reflRT.texture : null }, uReflMat: { value: this.H.reflMat || new T.Matrix4() }, uReflOn: { value: 0 }, uRC: { value: 0 },
    };
    return this._wu;
  },
  // vertex side: what lies under the surface looks shallower from above (apparent depth ~ real / 1.33: the bent-straw
  // look that tells water from glass); the true position stays in vPlW for the absorption + caustics
  GLSLV: `
    uniform float uWY; uniform vec4 uRect; uniform sampler2D uRip; varying vec3 vPlW;
    // wob: how much the waves bend what lies under them sideways (a body in the water wobbles; the tiled basin does that
    // per pixel in its own fragment shader instead)
    void plApparent(vec3 w, inout vec4 mv, inout vec4 pos, float wob) {
      if (cameraPosition.y > uWY && w.y < uWY && w.x > uRect.x - 0.02 && w.z > uRect.y - 0.02 && w.x < uRect.x + uRect.z + 0.02 && w.z < uRect.y + uRect.w + 0.02) {
        float d = uWY - w.y; w.y = uWY - d * 0.76;
        if (wob > 0.0) { vec2 sl = (texture2D(uRip, (w.xz - uRect.xy) / uRect.zw).gb - 0.5) * 1.6; w.xz += sl * min(d, 1.2) * wob; }
        mv = viewMatrix * vec4(w, 1.0); pos = projectionMatrix * mv; }
    }`,
  // GLSL shared by the basin, the surface and submerged objects
  GLSL: `
    uniform sampler2D uRip; uniform vec4 uRect; uniform float uWY; uniform float uT; uniform vec3 uSig; uniform vec3 uScat;
    uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uCaus; uniform float uLightK; uniform sampler2D uWav; uniform float uDetail;
    varying vec3 vPlW;
    vec2 plSlope(vec2 xz) { vec2 ru = (xz - uRect.xy) / uRect.zw; vec4 r = texture2D(uRip, ru); return (r.gb - 0.5) * 1.6; }
    float plCaus(vec2 p, float t) {
      vec2 i = p; float c = 1.0; const float inten = 0.0065;
      for (int n = 0; n < 4; n++) { float tt = t * (1.0 - (3.5 / float(n + 1))); i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
        c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten))); }
      c /= 4.0; c = 1.17 - pow(c, 1.4); return pow(abs(c), 7.0);
    }
    // light that reaches a point under the water: path length to the camera inside the water -> absorption + in-scatter
    vec3 plUnder(vec3 col, vec3 p, vec3 nW, float caus) {
      if (p.y >= uWY + 0.002 || p.x < uRect.x - 0.02 || p.z < uRect.y - 0.02 || p.x > uRect.x + uRect.z + 0.02 || p.z > uRect.y + uRect.w + 0.02) return col;
      vec3 toC = cameraPosition - p; float above = step(uWY, cameraPosition.y);
      float L = above > 0.5 ? length(toC) * clamp((uWY - p.y) / max(toC.y, 1e-3), 0.0, 1.0) : length(toC);
      float dep = uWY - p.y;
      // sun caustics: the waves focus the low sun into bright lines on the floor and on what lies on it
      vec2 sl = plSlope(p.xz);
      float c = plCaus((p.xz + sl * 1.6 + uSunDir.xz * dep * 0.6) * 1.45, uT * 0.75) * 2.2 + plCaus((p.xz - sl * 1.1) * 2.3 + 7.0, uT * 0.6 + 3.0) * 0.9;
      float up = clamp(nW.y * 0.75 + 0.35, 0.0, 1.0);
      col += col * uSunCol * c * caus * uCaus * up * exp(-dep * 0.3) * smoothstep(0.0, 0.12, dep);
      vec3 Tr = exp(-uSig * L);
      col = col * Tr + uScat * (1.0 - Tr);
      // bodies (not the tiles): a turquoise cast that deepens with the path (multiplicative: it keeps their shading)
      if (caus < 0.9 && above > 0.5) { float k = 1.0 - exp(-L * 1.0); col *= mix(vec3(1.0), vec3(0.3, 0.85, 0.95), k); col += uSunCol * vec3(0.002, 0.014, 0.016) * k; }
      return col;
    }`,
  // the basin: refraction of the tiles through the waves, caustics, pool lights, absorption along the view path
  patchBasin(m) {
    const U = this.wu(), G = this.GLSL, PL = { value: this.poolLights.map(l => new this.T.Vector3(l[0], l[1], l[2])) };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U); sh.uniforms.uPL = PL;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + this.GLSLV)
        .replace('#include <project_vertex>', '#include <project_vertex>\nvPlW = (modelMatrix * vec4(transformed, 1.0)).xyz; plApparent(vPlW, mvPosition, gl_Position, 0.0);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + G + `
        uniform vec3 uPL[6];`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          vec3 plToC = cameraPosition - vPlW; float plAbove = step(uWY, cameraPosition.y);
          vec3 plS = vPlW + plToC * clamp((uWY - vPlW.y) / max(plToC.y, 1e-3), 0.0, 1.0);
          vec2 plSl = plSlope(plS.xz) + (texture2D(uWav, plS.xz * 0.23 + vec2(uT * 0.021, uT * 0.013)).xy - 0.5) * 0.12 * uDetail;
          vec2 plUvOff = plSl * max(uWY - vPlW.y, 0.0) * 0.5 * plAbove / 0.5;`)
        .replace('texture2D( map, vUv )', 'texture2D( map, vUv + plUvOff )')
        .replace('texture2D( normalMap, vUv )', 'texture2D( normalMap, vUv + plUvOff )')
        .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
          vec3 plN = inverseTransformDirection(normal, viewMatrix);
          for (int k = 0; k < 6; k++) { vec3 d = uPL[k] - vPlW; float l2 = dot(d, d); outgoingLight += diffuseColor.rgb * vec3(0.55, 0.95, 1.0) * uLightK * 2.2 / (1.0 + l2 * 1.6); }
          outgoingLight = plUnder(outgoingLight, vPlW, plN, 1.0);
          gl_FragColor = vec4( outgoingLight, diffuseColor.a );`);
    };
    m.customProgramCacheKey = () => 'plBasin'; m.needsUpdate = true; m.userData.plOwn = true;
  },
  // anything that can go under the water (the NOX, Gefen, waders): the same absorption + caustics. Chains an existing
  // onBeforeCompile; undone by unsubmerge (the patch is inert above the water / outside the pool anyway)
  submerge(root) {
    const set = this._subm || (this._subm = new Map()), U = this.wu(), G = this.GLSL, P = this;
    root.traverse(o => {
      if (!o.isMesh && !o.isSkinnedMesh) return;
      for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
        if (!m || set.has(m) || (m.userData && m.userData.plOwn) || !(m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isMeshLambertMaterial)) continue;
        const own = (k) => Object.prototype.hasOwnProperty.call(m, k), prev = own('onBeforeCompile') ? m.onBeforeCompile : null, pk = own('customProgramCacheKey') ? m.customProgramCacheKey : null; set.set(m, [prev, pk]);
        m.onBeforeCompile = function (sh, r) {
          if (prev) prev.call(this, sh, r);
          Object.assign(sh.uniforms, U);
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + P.GLSLV)
            .replace('#include <project_vertex>', '#include <project_vertex>\nvPlW = (modelMatrix * vec4(transformed, 1.0)).xyz; plApparent(vPlW, mvPosition, gl_Position, 0.45);');
          if (sh.fragmentShader.indexOf('gl_FragColor = vec4( outgoingLight, diffuseColor.a );') < 0) return;
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + G)
            // under the surface the paint / clear coat mirrors the turquoise pool, not the sky
            .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
              if (vPlW.y < uWY && vPlW.x > uRect.x - 0.02 && vPlW.z > uRect.y - 0.02 && vPlW.x < uRect.x + uRect.z + 0.02 && vPlW.z < uRect.y + uRect.w + 0.02) {
                reflectedLight.indirectSpecular = dot(reflectedLight.indirectSpecular, vec3(0.3, 0.5, 0.2)) * vec3(0.05, 0.24, 0.28); reflectedLight.directSpecular *= 0.6; }`)
            .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'outgoingLight = plUnder(outgoingLight, vPlW, inverseTransformDirection(normal, viewMatrix), 0.7);\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );');
        };
        m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|plSub'; };
        m.needsUpdate = true;
      }
    });
  },
  unsubmerge() { if (!this._subm) return; for (const [m, [prev, pk]] of this._subm) { if (prev) m.onBeforeCompile = prev; else delete m.onBeforeCompile; if (pk) m.customProgramCacheKey = pk; else delete m.customProgramCacheKey; m.needsUpdate = true; } this._subm.clear(); },

  // a tileable detail normal map for the wind ripples (sum of sines with integer wave numbers -> seamless)
  waveTex() {
    if (this._wavT) return this._wavT;
    const T = this.T, N = 128, d = new Uint8Array(N * N * 4), R = this.rng(31), W = [];
    for (let k = 0; k < 22; k++) { const a = R() * 6.283, f = 2 + Math.floor(R() * (k < 8 ? 5 : 12)); W.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), R() * 6.283, 1 / (f * f * 0.5 + 2)]); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let gx = 0, gy = 0; const u = x / N, v = y / N;
      for (const [kx, ky, ph, a] of W) { const c = Math.cos(6.2832 * (kx * u + ky * v) + ph) * a * 6.2832; gx += c * kx; gy += c * ky; }
      const i = (y * N + x) * 4; d[i] = 128 + Math.max(-127, Math.min(127, gx * 0.9)); d[i + 1] = 128 + Math.max(-127, Math.min(127, gy * 0.9)); d[i + 2] = 255; d[i + 3] = 255;
    }
    const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    this._own.push(t); this._wavT = t; return t;
  },

  /* ---------- the ripple simulation: a damped wave equation on a 0.25 m grid with reflecting walls ---------- */
  makeRip() {
    const T = this.T, P = this.POOL, dx = this.q === 'low' ? 0.4 : 0.25, NX = Math.round((P.x1 - P.x0) / dx), NZ = Math.round((P.z1 - P.z0) / dx), n = NX * NZ;
    const data = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { data[i * 4] = 128; data[i * 4 + 1] = 128; data[i * 4 + 2] = 128; data[i * 4 + 3] = 0; }
    const tex = new T.DataTexture(data, NX, NZ, T.RGBAFormat); tex.magFilter = tex.minFilter = T.LinearFilter; tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping; tex.needsUpdate = true; this._own.push(tex);
    this.rip = { NX, NZ, dx, h: new Float32Array(n), o: new Float32Array(n), f: new Float32Array(n), data, tex, acc: 0, quiet: 0, c: 2.4 };
  },
  // push the surface at (x, z): amp metres (negative = a crater), r metres radius; foam 0..1
  poke(x, z, amp, r, foam) {
    const R = this.rip; if (!R) return; const P = this.POOL, gx = (x - P.x0) / R.dx, gz = (z - P.z0) / R.dx, rr = Math.max(0.6, r / R.dx);
    const i0 = Math.max(1, Math.floor(gx - rr)), i1 = Math.min(R.NX - 2, Math.ceil(gx + rr)), j0 = Math.max(1, Math.floor(gz - rr)), j1 = Math.min(R.NZ - 2, Math.ceil(gz + rr));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(i - gx, j - gz) / rr; if (d >= 1) continue; const w = 0.5 + 0.5 * Math.cos(d * Math.PI), k = j * R.NX + i;
      R.h[k] += amp * w; if (foam) R.f[k] = Math.min(1, R.f[k] + foam * w);
    }
    R.quiet = 0;
  },
  stepRip(dt) {
    const R = this.rip; if (!R) return;
    R.acc = Math.min(R.acc + dt, 0.1); const step = 1 / 60;
    if (R.acc < step) return;
    const NX = R.NX, NZ = R.NZ, C2 = Math.pow(R.c * step / R.dx, 2);
    let moved = false;
    while (R.acc >= step) {
      R.acc -= step;
      const h = R.h, o = R.o;
      for (let j = 1; j < NZ - 1; j++) { const r = j * NX; for (let i = 1; i < NX - 1; i++) { const k = r + i; const lap = h[k - 1] + h[k + 1] + h[k - NX] + h[k + NX] - 4 * h[k]; o[k] = h[k] + (h[k] - o[k]) * 0.993 + C2 * lap; } }
      for (let i = 0; i < NX; i++) { o[i] = o[i + NX]; o[(NZ - 1) * NX + i] = o[(NZ - 2) * NX + i]; }   // reflecting walls
      for (let j = 0; j < NZ; j++) { o[j * NX] = o[j * NX + 1]; o[j * NX + NX - 1] = o[j * NX + NX - 2]; }
      R.h = o; R.o = h; moved = true;
      const f = R.f; for (let k = 0; k < f.length; k++) if (f[k] > 0) f[k] = Math.max(0, f[k] * 0.9975 - 0.0004);
    }
    if (!moved) return;
    // encode: R = height, G/B = slope (dh/dx, dh/dz), A = foam
    const h = R.h, d = R.data, f = R.f, inv = 1 / (2 * R.dx); let mx = 0;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, l = i > 0 ? h[k - 1] : h[k], rr = i < NX - 1 ? h[k + 1] : h[k], dn = j > 0 ? h[k - NX] : h[k], up = j < NZ - 1 ? h[k + NX] : h[k];
      const sx = (rr - l) * inv, sz = (up - dn) * inv, q = k * 4, hv = h[k]; if (hv > mx) mx = hv; else if (-hv > mx) mx = -hv;
      d[q] = Math.max(0, Math.min(255, 128 + hv * 400)); d[q + 1] = Math.max(0, Math.min(255, 128 + sx * 80)); d[q + 2] = Math.max(0, Math.min(255, 128 + sz * 80)); d[q + 3] = f[k] * 255;
    }
    R.tex.needsUpdate = true; R.max = mx;
  },
  heightAt(x, z) { const R = this.rip; if (!R) return 0; const P = this.POOL, i = Math.max(0, Math.min(R.NX - 1, Math.round((x - P.x0) / R.dx))), j = Math.max(0, Math.min(R.NZ - 1, Math.round((z - P.z0) / R.dx))); return R.h[j * R.NX + i]; },

  /* ---------- the water surface: Fresnel sky reflection + sun glints over the absorbed basin, foam, Snell's window ---------- */
  buildWater() {
    const T = this.T, P = this.POOL;
    const seg = this.q === 'low' ? [48, 36] : [96, 72];
    const geo = new T.PlaneGeometry(P.x1 - P.x0, P.z1 - P.z0, seg[0], seg[1]); geo.rotateX(-Math.PI / 2);
    const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0.0, envMap: this.H.env, envMapIntensity: 1.0, side: T.DoubleSide, transparent: true, depthWrite: false });
    m.blending = T.CustomBlending; m.blendEquation = T.AddEquation; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.blendSrcAlpha = T.ZeroFactor; m.blendDstAlpha = T.OneFactor;
    m.userData.lin = true; this._own.push(m, geo);
    const U = this.wu(), G = this.GLSL;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D uRip; uniform vec4 uRect; varying vec3 vPlW;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 plW0 = modelMatrix * vec4(transformed, 1.0); vec4 plR = texture2D(uRip, (plW0.xz - uRect.xy) / uRect.zw);
          transformed.y += (plR.r - 0.5) * 0.64;`)
        .replace('#include <project_vertex>', '#include <project_vertex>\nvPlW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + G + '\nuniform sampler2D tRefl; uniform mat4 uReflMat; uniform float uReflOn; uniform float uRC;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          vec2 plRu = (vPlW.xz - uRect.xy) / uRect.zw; vec4 plR = texture2D(uRip, plRu);
          vec2 plS = (plR.gb - 0.5) * 1.6;
          vec2 plD1 = texture2D(uWav, vPlW.xz * 0.23 + vec2(uT * 0.021, uT * 0.013)).xy - 0.5;
          vec2 plD2 = texture2D(uWav, vPlW.xz * 0.61 - vec2(uT * 0.017, -uT * 0.024)).xy - 0.5;
          vec2 plD3 = texture2D(uWav, vPlW.xz * 1.7 + vec2(-uT * 0.05, uT * 0.041)).xy - 0.5;
          plS += (plD1 * 0.10 + plD2 * 0.07 + plD3 * 0.035) * uDetail; plS /= max(1.0, length(plS) / 0.5);
          vec3 plNW = normalize(vec3(-plS.x, 1.0, -plS.y));
          float plFoam = clamp(plR.a * 1.4 - 0.05, 0.0, 1.0) * (0.75 + 0.25 * texture2D(uWav, vPlW.xz * 1.3).z);
          normal = normalize((viewMatrix * vec4(gl_FrontFacing ? plNW : -plNW, 0.0)).xyz);`)
        .replace('#include <lights_physical_fragment>', `diffuseColor.rgb = vec3(0.92) * plFoam; 
          #include <lights_physical_fragment>`)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (uRC > 0.5) discard;')
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
          #ifdef RE_IndirectSpecular
          if (uReflOn > 0.5 && gl_FrontFacing) {
            // the club mirrored in the water: the engine mirrors about y 0.02, so look 2 x (WY - 0.02) lower for the true image
            vec4 plQ = uReflMat * vec4(vPlW.x, 0.04 - uWY, vPlW.z, 1.0);
            plQ.xy += vec2(plNW.x, plNW.z) * 0.085 * plQ.w;
            vec3 plRc = texture2DProj(tRefl, plQ).rgb;
            radiance = mix(radiance, plRc, uReflOn * (1.0 - plFoam));
          }
          #endif`)
        .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
          vec3 plV = normalize(cameraPosition - vPlW);
          float plF = 0.02 + 0.98 * pow(1.0 - clamp(dot(plNW, plV), 0.0, 1.0), 5.0);
          if (gl_FrontFacing) gl_FragColor = vec4(outgoingLight, clamp(plF + plFoam * 0.9, 0.0, 1.0));
          else {
            // from below: Snell's window (the bright sky through ~97 deg) inside total internal reflection (the pool itself)
            float cw = clamp(dot(plNW, -plV), 0.0, 1.0);
            vec3 sky = mix(vec3(1.1, 0.92, 0.8), uSunCol * 1.4 + vec3(0.25, 0.3, 0.35), 0.5) * (0.75 + 0.5 * texture2D(uWav, vPlW.xz * 0.4 + uT * 0.02).x);
            // total internal reflection outside the window: the lit pool mirrored, rippling with the surface
            float sh = 0.8 + 0.9 * dot(plS, vec2(0.7, 0.45));
            vec3 tir = (uScat * 2.6 + vec3(0.0, 0.025, 0.035)) * sh + uSunCol * 0.08 * plCaus(vPlW.xz * 1.3, uT * 0.7);
            vec3 c = mix(tir, sky, smoothstep(0.6, 0.74, cw));
            float L = length(cameraPosition - vPlW); vec3 Tr = exp(-uSig * L * 0.85);
            c = c * Tr + uScat * 1.2 * (1.0 - Tr);
            gl_FragColor = vec4(c + plFoam * 0.5 * Tr, 1.0);
          }`);
    };
    m.customProgramCacheKey = () => 'plWater'; m.userData.plOwn = true;
    const w = new T.Mesh(geo, m); w.position.set((P.x0 + P.x1) / 2, this.WY, (P.z0 + P.z1) / 2); w.renderOrder = 3; w.name = 'pl-water'; w.userData.rlNoCast = true; w.frustumCulled = false;
    // in the reflection pass the surface is discarded, and must not sample the target it is drawing into
    const H = this.H, dummy = new T.DataTexture(new Uint8Array(4), 1, 1, T.RGBAFormat); dummy.needsUpdate = true; this._own.push(dummy);
    w.onBeforeRender = (r, s, cam) => { const rp = cam === H.reflCam; U.uRC.value = rp ? 1 : 0; U.tRefl.value = rp || !H.reflRT ? dummy : H.reflRT.texture; };
    this.root.add(w); this.water = w; this.waterMat = m;
  },
});

/* =================================================================== furniture, pergola, bar, DJ, plants, lights, floats */
Object.assign(HPool, {
  // a box in a local frame (base matrix m0) into builder g
  bx(g, m0, cx, cy, cz, sx, sy, sz, col, rx, ry, rz, s) { const T = this.T, m = m0.clone().multiply(this.M(cx, cy, cz, ry || 0, rx || 0, rz || 0)); this.add(g, new T.BoxGeometry(sx, sy, sz), m, col, s || 1); },
  cy(g, m0, cx, cy, cz, r0, r1, h, seg, col, rx, rz, open) { const T = this.T, m = m0.clone().multiply(this.M(cx, cy, cz, 0, rx || 0, rz || 0)); this.add(g, new T.CylinderGeometry(r0, r1, h, seg || 10, 1, !!open), m, col); },
  buildFurniture() {
    const T = this.T, tk = this.G(), fb = this.G(), mt = this.G(), pt = this.G(), gl = this.G(), D = this.DECK, R = this.rng(2024), W = [1, 1, 1];
    const cream = this.lin3(0xf3eee4), towels = [this.lin3(0x1f5f8a), this.lin3(0x2a9d8f), this.lin3(0xe76f51), this.lin3(0xf4a261)];
    this.loungers = [];
    // a teak sun lounger: frame, slats, raised back; a cream cushion; sometimes a striped towel
    const lounger = (x, z, h, towel, flat) => {
      const m0 = this.M(x, D, z, h), back = flat ? 0.15 : 0.62;
      for (const s of [-0.33, 0.33]) { this.bx(tk, m0, s, 0.27, -0.15, 0.05, 0.06, 1.5, W); for (const zz of [-0.85, 0.55]) this.bx(tk, m0, s, 0.13, zz, 0.06, 0.26, 0.06, W); }
      this.bx(tk, m0, 0, 0.3, -0.18, 0.66, 0.03, 1.4, W);
      this.bx(fb, m0, 0, 0.37, -0.25, 0.64, 0.1, 1.28, cream);
      this.bx(tk, m0, 0, 0.32 + Math.sin(back) * 0.36, 0.55 + Math.cos(back) * 0.33, 0.66, 0.04, 0.74, W, -back);
      this.bx(fb, m0, 0, 0.4 + Math.sin(back) * 0.36, 0.55 + Math.cos(back) * 0.3, 0.62, 0.09, 0.7, cream, -back);
      if (towel) { const c = towels[Math.floor(R() * towels.length)]; this.bx(fb, m0, 0, 0.43, -0.3, 0.56, 0.02, 0.9, c); for (let k = 0; k < 3; k++) this.bx(fb, m0, 0, 0.441, -0.6 + k * 0.28, 0.565, 0.005, 0.06, W); }
      this.col(x - 0.45, z - 0.45, x + 0.45, z + 0.45, 0.5);
      this.loungers.push({ x, z, h, y: D + 0.42, back });
    };
    const umbrella = (x, z, open) => {
      const m0 = this.M(x, D, z);
      this.cy(mt, m0, 0, 0.04, 0, 0.32, 0.36, 0.08, 18, this.lin3(0x6b6f74)); this.cy(tk, m0, 0, 1.3, 0, 0.03, 0.035, 2.6, 10, W);
      this.cy(fb, m0, 0, 2.48, 0, 0.06, 1.55, 0.42, 10, cream, 0, 0, true);
      this.cy(fb, m0, 0, 2.23, 0, 1.55, 1.55, 0.13, 10, this.lin3(0xe9e2d5), 0, 0, true);
      this.cy(tk, m0, 0, 2.74, 0, 0.05, 0.05, 0.08, 8, W); this.circ(x, z, 0.3);
    };
    const table = (x, z, drinks) => {
      const m0 = this.M(x, D, z); this.cy(tk, m0, 0, 0.42, 0, 0.26, 0.26, 0.03, 18, W); this.cy(tk, m0, 0, 0.21, 0, 0.03, 0.05, 0.42, 8, W); this.cy(tk, m0, 0, 0.02, 0, 0.18, 0.2, 0.03, 14, W);
      for (let k = 0; k < drinks; k++) { const a = R() * 6.28, r = 0.1 + R() * 0.1; this.cy(gl, m0, Math.cos(a) * r, 0.5, Math.sin(a) * r, 0.034, 0.03, 0.14, 10, W); this.cy(fb, m0, Math.cos(a) * r, 0.47, Math.sin(a) * r, 0.03, 0.027, 0.08, 8, [[1.0, 0.45, 0.1], [0.95, 0.2, 0.35], [0.9, 0.8, 0.2]][k % 3]); }
    };
    // south strip: loungers facing the pool, umbrellas between pairs
    for (let k = 0; k < 7; k++) { const x = 308.2 + k * 3.05; lounger(x, 153.6, 0, R() < 0.6); if (k % 2 === 1) { umbrella(x - 1.52, 152.4); table(x - 1.52, 154.6, 1 + Math.floor(R() * 3)); } }
    // north edge of the pool: a second row (facing the water, backs to the party)
    for (let k = 0; k < 5; k++) { const x = 309 + k * 3.1; lounger(x, 178.3, Math.PI, R() < 0.5); if (k % 2 === 0) umbrella(x + 1.55, 179.6); }
    // the lounge (x 295..313, z 180..197): low teak sofas with cushions around coffee tables
    const sofa = (x, z, h, len) => { const m0 = this.M(x, D, z, h);
      this.bx(tk, m0, 0, 0.18, 0, len, 0.3, 0.9, W); this.bx(fb, m0, 0, 0.38, 0.03, len - 0.06, 0.14, 0.84, cream); this.bx(fb, m0, 0, 0.6, -0.36, len - 0.06, 0.42, 0.18, cream, 0.12);
      for (let k = 0; k < Math.floor(len / 0.75); k++) this.bx(fb, m0, -len / 2 + 0.45 + k * 0.75, 0.62, -0.22, 0.42, 0.38, 0.12, towels[(k + Math.floor(x)) % 4], 0.25);
      const c = Math.cos(h), s = Math.sin(h); this.col(x - Math.abs(c * len / 2) - Math.abs(s * 0.45), z - Math.abs(s * len / 2) - Math.abs(c * 0.45), x + Math.abs(c * len / 2) + Math.abs(s * 0.45), z + Math.abs(s * len / 2) + Math.abs(c * 0.45), 0.8);
      return m0; };
    const coffee = (x, z) => { const m0 = this.M(x, D, z); this.bx(tk, m0, 0, 0.36, 0, 1.2, 0.05, 0.7, W); for (const [a, b] of [[-0.5, -0.28], [0.5, -0.28], [-0.5, 0.28], [0.5, 0.28]]) this.bx(tk, m0, a, 0.17, b, 0.05, 0.34, 0.05, W);
      this.cy(mt, m0, 0.2, 0.46, 0, 0.11, 0.09, 0.16, 14, this.lin3(0xc9ccd0)); this.cy(gl, m0, 0.2, 0.58, 0, 0.04, 0.04, 0.3, 8, this.lin3(0x2e6b3a)); this.cy(gl, m0, -0.3, 0.46, 0.12, 0.035, 0.03, 0.15, 10, W); this.cy(gl, m0, -0.15, 0.46, -0.15, 0.035, 0.03, 0.15, 10, W);
      this.col(x - 0.6, z - 0.35, x + 0.6, z + 0.35, 0.4); };
    this.sofas = [];
    for (const [cx, cz] of [[299.5, 185.5], [307.5, 191.5]]) {
      sofa(cx, cz - 1.55, 0, 2.6); sofa(cx, cz + 1.55, Math.PI, 2.6); sofa(cx - 1.95, cz, Math.PI / 2, 2.0); coffee(cx, cz);
      this.sofas.push({ x: cx - 0.7, z: cz - 1.45, h: 0 }, { x: cx + 0.7, z: cz - 1.45, h: 0 }, { x: cx - 0.6, z: cz + 1.45, h: Math.PI }, { x: cx + 0.6, z: cz + 1.45, h: Math.PI }, { x: cx - 1.85, z: cz + 0.4, h: Math.PI / 2 });
    }
    umbrella(304, 182); umbrella(311.5, 186.5);
    // the towel cart (east deck): teak frame, rolled white towels, folded robes, a sign
    { const x = 331.6, z = 170.6, m0 = this.M(x, D, z, -Math.PI / 2); this.cart = { x, z };
      for (const a of [-0.75, 0.75]) for (const b of [-0.32, 0.32]) this.bx(tk, m0, a, 0.5, b, 0.05, 1.0, 0.05, W);
      for (const y of [0.22, 0.62, 1.0]) this.bx(tk, m0, 0, y, 0, 1.56, 0.04, 0.66, W);
      for (const [y, rows] of [[0.3, 2], [0.7, 2]]) for (let r = 0; r < rows; r++) for (let k = 0; k < 9 - r; k++) this.cy(fb, m0, -0.64 + k * 0.155 + r * 0.078, y + r * 0.13, 0, 0.068, 0.068, 0.58, 12, this.lin3(0xf7f5f0), Math.PI / 2, 0);
      for (let k = 0; k < 3; k++) this.bx(fb, m0, -0.45 + k * 0.45, 1.08 + k * 0.0, 0, 0.4, 0.12, 0.5, this.lin3(0xfbfaf7));
      const sg = this.G(); const mm = m0.clone().multiply(this.M(0, 1.2, 0.34)); const v = (a, b) => new T.Vector3(a, b, 0).applyMatrix4(mm).toArray();
      this.quad(sg, v(-0.6, 0), v(0.6, 0), v(0.6, 0.16), v(-0.6, 0.16), [1, 0, 0], [0, 0, 1, 0, 1, 0.25, 0, 0.25]); this.finish(sg, this.M_.sign, 'cart-sign', { noCast: true });
      this.bx(tk, m0, 0, 1.15, 0.33, 1.25, 0.24, 0.03, W);
      this.col(x - 0.4, z - 0.85, x + 0.4, z + 0.85, 1.2); }
    // lifeguard chair (deep end, south-east) with an orange ring
    { const m0 = this.M(330.9, D, 157.6, -Math.PI / 2); for (const a of [-0.35, 0.35]) for (const b of [-0.4, 0.4]) this.bx(pt, m0, a, 0.9, b, 0.07, 1.8, 0.07, W, b * 0.12);
      this.bx(pt, m0, 0, 1.78, 0, 0.8, 0.06, 0.7, W); this.bx(pt, m0, 0, 2.15, -0.32, 0.8, 0.7, 0.06, W); for (let k = 0; k < 4; k++) this.bx(pt, m0, 0, 0.35 + k * 0.4, 0.42, 0.74, 0.04, 0.1, W);
      this.add(fb, new T.TorusGeometry(0.28, 0.07, 10, 20), m0.clone().multiply(this.M(0, 1.55, -0.45)), this.lin3(0xff6a1a)); this.col(330.4, 156.8, 331.4, 158.4, 2); }
    this.finish(tk, this.M_.teak, 'furniture'); this.finish(fb, this.M_.fabric, 'fabric'); this.finish(mt, this.M_.metal, 'furn-metal');
    this.finish(pt, this.M_.paint, 'furn-paint'); this.finish(gl, this.M_.glass, 'glasses', { noCast: true });
  },

  /* ---------- the pergola (teak slats on white columns) + three curtained cabanas with daybeds ---------- */
  buildPergola() {
    const T = this.T, tk = this.G(), pt = this.G(), fb = this.G(), D = this.DECK, H3 = D + 3.05, C = this.cover, W = [1, 1, 1];
    const xs = [294.5, 301, 307.5, 314, 320.5, 327, 332.6];
    for (const z of [199.8, 213.4]) for (const x of xs) { this.box(pt, x - 0.13, D, z - 0.13, x + 0.13, H3, z + 0.13, 1, W); this.col(x - 0.16, z - 0.16, x + 0.16, z + 0.16, 3); }
    for (const z of [199.8, 213.4]) this.box(tk, 294.2, H3, z - 0.1, 332.9, H3 + 0.3, z + 0.1, 2, W);
    for (let x = 294.4; x < 332.9; x += 0.55) this.box(tk, x - 0.04, H3 + 0.3, 199.4, x + 0.04, H3 + 0.52, 213.8, 2, W);
    this.pergolaPosts = xs;
    // cabanas against the north wall: four posts, a fabric roof with a slight sag, curtains (folded sheets) on three sides
    this.cabanas = [];
    const curtain = (x0, z0, x1, z1, h, folds, open) => {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(6, Math.round(L * 10)), ux = (x1 - x0) / L, uz = (z1 - z0) / L, nx = -uz, nz = ux;
      for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n, oa = Math.sin(a * L * folds) * 0.05, ob = Math.sin(b * L * folds) * 0.05;
        const pa = [x0 + (x1 - x0) * a + nx * oa, z0 + (z1 - z0) * a + nz * oa], pb = [x0 + (x1 - x0) * b + nx * ob, z0 + (z1 - z0) * b + nz * ob];
        const na = Math.cos(a * L * folds), nb = Math.cos(b * L * folds), nn = [nx - ux * na * 0.4, 0, nz - uz * na * 0.4];
        this.quad(fb, [pa[0], D + 0.02, pa[1]], [pb[0], D + 0.02, pb[1]], [pb[0], D + h, pb[1]], [pa[0], D + h, pa[1]], nn, [a * L, 0, b * L, 0, b * L, h, a * L, h], this.lin3(0xf7f4ee)); }
    };
    for (const cx of [299.4, 306.2, 313.0]) {
      const x0 = cx - 2.3, x1 = cx + 2.3, z0 = 209.0, z1 = 213.0, h = 2.55;
      for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) this.box(pt, x - 0.06, D, z - 0.06, x + 0.06, D + h, z + 0.06, 1, W);
      for (let k = 0; k < 8; k++) { const a = k / 8, b = (k + 1) / 8, sa = Math.sin(a * Math.PI) * 0.12, sb = Math.sin(b * Math.PI) * 0.12;
        this.quad(fb, [x0, D + h - sa, z0 + (z1 - z0) * a], [x1, D + h - sa, z0 + (z1 - z0) * a], [x1, D + h - sb, z0 + (z1 - z0) * b], [x0, D + h - sb, z0 + (z1 - z0) * b], [0, -1, 0], [0, 0, 1, 0, 1, 1, 0, 1], this.lin3(0xf3efe6));
        this.quad(fb, [x0, D + h - sb + 0.01, z0 + (z1 - z0) * b], [x1, D + h - sb + 0.01, z0 + (z1 - z0) * b], [x1, D + h - sa + 0.01, z0 + (z1 - z0) * a], [x0, D + h - sa + 0.01, z0 + (z1 - z0) * a], [0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1], this.lin3(0xf3efe6)); }
      curtain(x0, z1, x1, z1, h, 9); curtain(x0, z0 + 1.2, x0, z1, h, 8); curtain(x1, z1, x1, z0 + 1.2, h, 8);
      // tied-back front curtains (bunched)
      for (const x of [x0 + 0.15, x1 - 0.15]) this.add(fb, new T.CylinderGeometry(0.12, 0.2, h, 10), this.M(x, D + h / 2, z0 + 0.1), this.lin3(0xf7f4ee));
      // the daybed: teak platform, white mattress, cushions
      const m0 = this.M(cx, D, 211.3); this.bx(tk, m0, 0, 0.2, 0, 3.4, 0.4, 2.6, W); this.bx(fb, m0, 0, 0.5, 0, 3.3, 0.2, 2.5, this.lin3(0xfbf9f4));
      for (let k = 0; k < 4; k++) this.bx(fb, m0, -1.2 + k * 0.8, 0.82, 1.0, 0.62, 0.45, 0.16, [this.lin3(0x2a9d8f), this.lin3(0xf4a261), this.lin3(0xe9e2d5), this.lin3(0x2a9d8f)][k], 0.3);
      this.col(x0, 210.0, x1, 213.4, 1.0); this.col(x0 - 0.1, z0 + 1.1, x0 + 0.1, z1, 2.5); this.col(x1 - 0.1, z0 + 1.1, x1 + 0.1, z1, 2.5);
      this.cabanas.push({ x: cx, z: 211.3, front: { x: cx, z: 208.4 } });
    }
    this.finish(tk, this.M_.teak, 'pergola'); this.finish(pt, this.M_.paint, 'pergola-posts'); this.finish(fb, this.M_.fabric, 'cabanas');
  },

  /* ---------- the bar (marble top, slatted teak front, a lit back bar with bottles) + the DJ booth ---------- */
  buildBarDj() {
    const T = this.T, tk = this.G(), mb = this.G(), dk = this.G(), mt = this.G(), gw = this.G(), gl = this.G(), D = this.DECK, R = this.rng(7), W = [1, 1, 1];
    // bar x 318.5..330, z 202.2..203.0 (counter) ; back bar at z 206.6..207.2 ; bartender between
    const bx0 = 318.5, bx1 = 330.0, bz0 = 202.2, bz1 = 203.0;
    this.box(tk, bx0, D, bz0, bx1, D + 1.04, bz1, 2, W); for (let x = bx0 + 0.06; x < bx1; x += 0.12) this.box(tk, x - 0.035, D + 0.08, bz0 - 0.03, x + 0.035, D + 1.0, bz0, 2, this.lin3(0xc9b8a4));
    this.box(mb, bx0 - 0.08, D + 1.04, bz0 - 0.15, bx1 + 0.08, D + 1.1, bz1 + 0.05, 1.5, W);
    this.box(gw, bx0, D + 0.04, bz0 - 0.2, bx1, D + 0.06, bz0 - 0.16, 1, this.lin3(0xffc888).map(v => v * 3));             // a warm LED kick at the foot
    this.col(bx0, bz0 - 0.15, bx1, bz1 + 0.05, 1.1);
    this.box(dk, bx0, D, 206.6, bx1, D + 2.2, 207.3, 1, this.lin3(0x2a241f)); this.col(bx0, 206.6, bx1, 207.3, 2.2);
    for (const y of [1.15, 1.55, 1.95]) { this.box(tk, bx0 + 0.1, D + y - 0.03, 206.3, bx1 - 0.1, D + y, 206.6, 1, W); this.box(gw, bx0 + 0.1, D + y + 0.02, 206.58, bx1 - 0.1, D + y + 0.34, 206.6, 1, this.lin3(0xffb070).map(v => v * 1.4));
      for (let x = bx0 + 0.25; x < bx1 - 0.2; x += 0.13 + R() * 0.05) { const h = 0.24 + R() * 0.1, c = [this.lin3(0x8a4a12), this.lin3(0x1d4a26), this.lin3(0xdfe6e8), this.lin3(0x5a1a12), this.lin3(0xc8a050)][Math.floor(R() * 5)];
        this.add(gl, new T.CylinderGeometry(0.035, 0.04, h, 8), this.M(x, D + y + h / 2, 206.45), c); this.add(gl, new T.CylinderGeometry(0.012, 0.03, 0.08, 6), this.M(x, D + y + h + 0.04, 206.45), c); } }
    this.box(mt, bx0 + 0.3, D + 0.9, 205.4, bx1 - 0.3, D + 0.95, 206.2, 1, W);                                                 // the work top behind the counter
    // stools on the guest side
    this.stools = [];
    for (let k = 0; k < 7; k++) { const x = bx0 + 0.9 + k * 1.55, z = bz0 - 0.55; this.cy(mt, this.M(x, D, z), 0, 0.38, 0, 0.025, 0.025, 0.76, 8, W); this.cy(mt, this.M(x, D, z), 0, 0.02, 0, 0.22, 0.24, 0.03, 14, W);
      this.cy(tk, this.M(x, D, z), 0, 0.78, 0, 0.2, 0.19, 0.05, 16, W); this.stools.push({ x, z, h: Math.PI }); this.circ(x, z, 0.22); }
    // DJ booth on a riser (east, facing west): an LED front, decks + mixer, speakers on stands, a truss with heads
    const dx = 331.0, dz0 = 186.6, dz1 = 193.4;
    this.box(dk, 329.0, D, 185.0, 333.6, D + 0.3, 195.0, 1, this.lin3(0x26262a)); this.col(329.0, 185.0, 333.6, 195.0, 0.3);
    this.box(dk, dx - 0.4, D + 0.3, dz0 + 0.6, dx + 0.4, D + 1.3, dz1 - 0.6, 1, this.lin3(0x16161a)); this.col(dx - 0.4, dz0 + 0.6, dx + 0.4, dz1 - 0.6, 1.3);
    const [lc, lx] = this.canvas(256, 64); this.led = { c: lc, x: lx, t: 0 };
    const lt = this.ctex(lc, true); const lm = new T.MeshBasicMaterial({ map: lt, toneMapped: false, color: new T.Color(2.2, 2.2, 2.2) }); this._own.push(lm); this.led.tex = lt;
    const lp = new T.Mesh(new T.PlaneGeometry(dz1 - dz0 - 1.4, 0.8), lm); lp.position.set(dx - 0.41, D + 0.8, (dz0 + dz1) / 2); lp.rotation.y = -Math.PI / 2; this.root.add(lp); this.own(lp.geometry);
    for (const z of [189.3, 190.7]) { this.box(dk, dx - 0.25, D + 1.3, z - 0.5, dx + 0.25, D + 1.38, z + 0.5, 1, this.lin3(0x2c2c30)); this.cy(mt, this.M(dx - 0.02, D + 1.39, z - 0.08), 0, 0, 0, 0.16, 0.16, 0.02, 20, this.lin3(0x9aa0a8)); }
    this.box(dk, dx - 0.22, D + 1.3, 189.85, dx + 0.22, D + 1.42, 190.15, 1, this.lin3(0x3a3a40));
    for (const z of [185.6, 194.4]) { this.cy(mt, this.M(dx + 0.4, D + 0.3, z), 0, 0.6, 0, 0.03, 0.03, 1.2, 8, W); this.box(dk, dx + 0.1, D + 1.2, z - 0.32, dx + 0.7, D + 2.6, z + 0.32, 1, this.lin3(0x121214));
      for (const y of [1.55, 2.2]) this.cy(dk, this.M(dx + 0.09, D + y, z), 0, 0, 0, 0.2, 0.2, 0.02, 20, this.lin3(0x050506), 0, Math.PI / 2); }
    for (const z of [185.2, 194.8]) this.cy(mt, this.M(dx + 0.6, D + 0.3, z), 0, 1.75, 0, 0.05, 0.05, 3.5, 8, this.lin3(0xb8bcc2));
    this.box(mt, dx + 0.55, D + 3.75, 185.2, dx + 0.65, D + 3.85, 194.8, 1, this.lin3(0xb8bcc2)); this.box(mt, dx + 0.55, D + 3.55, 185.2, dx + 0.65, D + 3.6, 194.8, 1, this.lin3(0xb8bcc2));
    this.heads = []; for (const z of [187, 189.2, 191.4, 193.6]) { this.box(dk, dx + 0.45, D + 3.25, z - 0.14, dx + 0.75, D + 3.53, z + 0.14, 1, this.lin3(0x1a1a1c)); this.heads.push({ x: dx + 0.6, y: D + 3.2, z }); }
    this.finish(tk, this.M_.teak, 'bar'); this.finish(mb, this.M_.marble, 'bar-top'); this.finish(dk, this.M_.dark, 'dj'); this.finish(mt, this.M_.metal, 'bar-metal');
    this.finish(gw, this.M_.glow, 'bar-glow', { noCast: true }); this.finish(gl, this.M_.glass, 'bottles', { noCast: true });
    // light beams from the moving heads (additive, subtle in daylight; they sweep in update)
    const bm = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false }); this._own.push(bm);
    const cg = new T.ConeGeometry(1.1, 7, 16, 1, true); cg.translate(0, -3.5, 0); this.own(cg);
    this.beams = this.heads.map((h, i) => { const b = new T.Mesh(cg, bm.clone()); b.position.set(h.x, h.y, h.z); b.userData.rlSkip = true; b.renderOrder = 4; this.root.add(b); this._own.push(b.material); b.material.color.setHSL([0.55, 0.85, 0.95, 0.12][i], 0.9, 0.55); return b; });
  },
  drawLed(dt, lvl) {
    const L = this.led; if (!L) return; L.t += dt; if ((L.acc = (L.acc || 0) + dt) < 1 / 15) return; L.acc = 0;
    const x = L.x, n = 24; x.fillStyle = '#000'; x.fillRect(0, 0, 256, 64);
    for (let k = 0; k < n; k++) { const v = lvl * (0.35 + 0.65 * Math.abs(Math.sin(L.t * (2 + (k % 5)) + k * 0.7)) * (0.6 + 0.4 * Math.sin(L.t * 0.9 + k))); const h = Math.round(v * 56);
      const g = x.createLinearGradient(0, 64, 0, 64 - h); g.addColorStop(0, '#16e0d0'); g.addColorStop(0.6, '#ff3fa4'); g.addColorStop(1, '#ffe46a'); x.fillStyle = g; x.fillRect(4 + k * 10.5, 62 - h, 8, h); }
    L.tex.needsUpdate = true;
  },

  /* ---------- palms (bark trunks, leaf-card crowns), hedges, planters, vines on the pergola ---------- */
  buildPlants() {
    const T = this.T, bk = this.G(), lf = this.G(), st = this.G(), D = this.DECK, R = this.rng(4711), W = [1, 1, 1];
    // leaf card: a quad in the atlas quarter q (0 palm frond, 1 broad leaves, 2 sea grape, 3 bougainvillea)
    const card = (m, w, h, q, col) => { const u0 = (q % 2) * 0.5, v0 = q < 2 ? 0.5 : 0, g = new T.PlaneGeometry(w, h), uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) * 0.5, v0 + uv.getY(k) * 0.5); this.add(lf, g, m, col || W); };
    const palm = (x, z, hgt, y0) => {
      y0 = y0 === undefined ? D : y0; let px = 0, pz = 0; const lean = R() * 6.28, lk = 0.05 + R() * 0.05, segs = 8;
      for (let k = 0; k < segs; k++) { const y = y0 + k * hgt / segs, ox = Math.cos(lean) * lk * k * k * 0.18, oz = Math.sin(lean) * lk * k * k * 0.18;
        this.add(bk, new T.CylinderGeometry(0.17 - k * 0.006, 0.2 - k * 0.006, hgt / segs + 0.02, 9, 1, true), this.M(x + ox, y + hgt / segs / 2, z + oz), W, 1); px = ox; pz = oz; }
      const tx = x + px, tz = z + pz, ty = y0 + hgt;
      this.add(bk, new T.SphereGeometry(0.3, 8, 6), this.M(tx, ty, tz, 0, 0, 0, 1, 0.8, 1), this.lin3(0x8a7a50));
      for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283 + R() * 0.3, droop = (k % 2 ? 0.35 : -0.05) + R() * 0.3, len = 3.0 + R() * 0.9;
        const m = this.M(tx, ty, tz, a, 0, 0).multiply(this.M(0, 0, 0, 0, -Math.PI / 2 + 0.25 + droop, 0)).multiply(this.M(0, len / 2, 0, 0, 0, 0)); card(m, 1.3, len, 0, [0.9 + R() * 0.2, 0.95 + R() * 0.1, 0.85]);
        const m2 = this.M(tx, ty, tz, a + 0.05, 0, 0).multiply(this.M(0, 0, 0, 0, -Math.PI / 2 + 0.6 + droop * 1.6, 0)).multiply(this.M(len * 0.0, len * 0.72, 0)).multiply(this.M(0, len * 0.22, 0, 0, 0.5, 0)); card(m2, 1.0, len * 0.5, 0, [0.85, 0.9, 0.8]); }
      this.circ(x, z, 0.32); // a solid trunk ('wall'): the club's palms are merged geometry, they cannot be knocked over like the street palms
    };
    for (const [x, z, h] of [[293.6, 175.2, 7.5], [293.6, 197.4, 8.6], [304.4, 178.8, 6.8], [312.8, 197.6, 8.2], [331.4, 197.2, 7.2], [331.6, 152.4, 8.0], [304.2, 152.6, 6.4], [325.5, 179.8, 7.8], [296.8, 181.2, 6.0]]) palm(x, z, h);
    for (const z of [158.4, 171.6]) palm(301.0, z, 3.6, this.TERR + 0.7);
    // street-side palms on the promenade (outside the wall; the stock beach palms are cleared here for mission 3)
    for (const z of [152.5, 178, 190, 213]) palm(288.6, z, 8 + R() * 1.6, 0.05);
    // hedges: sea grape walls inside the west and south walls (a green core + leaf cards)
    const hedge = (x0, z0, x1, z1, h) => { this.box(st, x0, D, z0, x1, D + h * 0.92, z1, 1, this.lin3(0x2a4a22));
      const L = Math.max(x1 - x0, z1 - z0), alongX = x1 - x0 > z1 - z0;
      for (let k = 0; k < L * 2.2; k++) { const t = R(), x = alongX ? x0 + t * (x1 - x0) : x0 + (x1 - x0) * R(), z = alongX ? z0 + (z1 - z0) * R() : z0 + t * (z1 - z0), y = D + 0.3 + R() * (h - 0.4);
        card(this.M(x, y, z, R() * 6.28, (R() - 0.5) * 0.8, 0), 0.9, 0.9, 2, [0.85 + R() * 0.3, 0.9 + R() * 0.2, 0.85]); } };
    hedge(290.7, 173.2, 291.6, 200.2, 1.9); hedge(290.7, 209.8, 291.6, 214.3, 1.9); hedge(304.6, 150.7, 333.5, 151.4, 1.7);
    // planters with broad tropical leaves along the lounge and at the dance floor corners
    const planter = (x, z, s) => { this.box(st, x - s, D, z - s, x + s, D + 0.6, z + s, 1, this.lin3(0xe8e2d6)); this.col(x - s, z - s, x + s, z + s, 0.6);
      for (let k = 0; k < 9; k++) card(this.M(x + (R() - 0.5) * s, D + 0.9 + R() * 0.5, z + (R() - 0.5) * s, R() * 6.28, (R() - 0.5) * 0.9, 0), 1.1, 1.1, 1); };
    for (const [x, z] of [[314.8, 181.6], [314.8, 196.4], [296.0, 195.6], [303.2, 196.6], [292.6, 154.0]]) planter(x, z, 0.55);
    // bougainvillea draped over the pergola beams + down some posts
    for (let k = 0; k < 70; k++) { const x = 294.6 + R() * 38, z = R() < 0.5 ? 199.8 + (R() - 0.5) * 0.8 : 213.4 + (R() - 0.5) * 0.8; card(this.M(x, D + 3.2 + R() * 0.5, z, R() * 6.28, (R() - 0.5) * 1.2, 0), 1.0, 0.8, 3); }
    for (let k = 0; k < 40; k++) { const x = 294.6 + R() * 38, z = 200 + R() * 13.2; card(this.M(x, D + 3.62, z, R() * 6.28, -Math.PI / 2 + (R() - 0.5) * 0.4, 0), 0.9, 0.9, R() < 0.6 ? 3 : 2); }
    this.finish(bk, this.M_.bark, 'palms'); this.finish(st, this.M_.stucco, 'planters'); const lm = this.finish(lf, this.M_.leaf, 'leaves');
    if (lm) this.leafMesh = lm;
  },

  /* ---------- festoon lights (warm bulbs on sagging wires) + glow halos ---------- */
  buildLights() {
    const T = this.T, D = this.DECK, pts = [], col = [], wire = [], bul = this.G(), pole = this.G(), W = [1, 1, 1];
    for (const [x, z] of [[316, 179.6], [328.5, 179.6], [316, 196.8], [304, 196.8]]) { this.cy(pole, this.M(x, D, z), 0, 1.6, 0, 0.05, 0.06, 3.2, 8, this.lin3(0x2a2a2e)); this.circ(x, z, 0.15); }
    const runs = [[[294.5, D + 3.0, 199.8], [304, D + 3.1, 196.8]], [[304, D + 3.1, 196.8], [316, D + 3.1, 196.8]], [[316, D + 3.1, 196.8], [327, D + 3.0, 199.8]],
      [[316, D + 3.1, 179.6], [328.5, D + 3.1, 179.6]], [[316, D + 3.1, 179.6], [316, D + 3.1, 196.8]], [[328.5, D + 3.1, 179.6], [332.6, D + 3.0, 199.8]], [[316, D + 3.1, 179.6], [304, D + 3.1, 196.8]], [[328.5, D + 3.1, 179.6], [316, D + 3.1, 196.8]]];
    for (const [a, b] of runs) { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(L / 0.55), sag = L * 0.045;
      let prev = null; for (let k = 0; k <= n; k++) { const t = k / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t];
        if (prev) wire.push(...prev, ...p); prev = p; if (k > 0 && k < n) { this.add(bul, new T.SphereGeometry(0.045, 8, 6), this.M(p[0], p[1] - 0.07, p[2]), [4.5, 3.2, 1.8]); pts.push(p[0], p[1] - 0.07, p[2]); col.push(0.55, 0.36, 0.18); } } }
    this.finish(pole, this.M_.dark, 'light-poles'); this.bulbs = this.finish(bul, this.M_.glow, 'bulbs', { noCast: true });
    const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wire, 3)); const wm = new T.LineBasicMaterial({ color: 0x111111 }); this._own.push(wg, wm);
    const wl = new T.LineSegments(wg, wm); wl.userData.rlSkip = true; this.root.add(wl);
    const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); hg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); this._own.push(hg);
    const halo = new T.Points(hg, this.M_.halo); halo.userData.rlSkip = true; halo.renderOrder = 5; this.root.add(halo); this.halos = halo;
  },

  /* ---------- floats: a pink ring, a striped mattress, a beach ball (they bob on the simulated surface) ---------- */
  buildFloats() {
    const T = this.T, mk = (geo, col, rough) => { const m = new T.MeshStandardMaterial({ color: this.lin(col), roughness: rough || 0.25, metalness: 0, envMap: this.H.env, envMapIntensity: 1 }); m.userData.lin = true; this._own.push(m, geo); return new T.Mesh(geo, m); };
    const ring = mk(new T.TorusGeometry(0.5, 0.2, 14, 28), 0xff7aa8); ring.rotation.x = Math.PI / 2;
    const mat = new T.Group(); { const [c, x] = this.canvas(64, 64); for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#ffffff' : '#2b86c4'; x.fillRect(k * 8, 0, 8, 64); }
      const m = new T.MeshStandardMaterial({ map: this.ctex(c, true), roughness: 0.3, envMap: this.H.env }); m.userData.lin = true; this._own.push(m); const b = new T.Mesh(new T.BoxGeometry(1.8, 0.14, 0.72), m); this.own(b.geometry); mat.add(b); }
    const ball = new T.Group(); { const [c, x] = this.canvas(128, 64); ['#ffffff', '#e63946', '#ffffff', '#ffd23f', '#ffffff', '#1d7fd6'].forEach((cc, k) => { x.fillStyle = cc; x.fillRect(k * 21.4, 0, 22, 64); });
      const m = new T.MeshStandardMaterial({ map: this.ctex(c, true), roughness: 0.3, envMap: this.H.env }); m.userData.lin = true; this._own.push(m); const b = new T.Mesh(new T.SphereGeometry(0.22, 18, 12), m); this.own(b.geometry); ball.add(b); }
    const wrap = (o, x, z, r, y) => { const g = new T.Group(); g.add(o); this.root.add(g); return { g, x, z, vx: 0, vz: 0, r, y, h: Math.random() * 6, spin: 0 }; };
    this.floats = [wrap(ring, 310.5, 171.5, 0.65, 0.05), wrap(mat, 321, 160.5, 0.9, 0.04), wrap(ball, 314.5, 166.2, 0.22, 0.12)];
  },
});

/* =================================================================== the pool party */
Object.assign(HPool, {
  SUITS: [0x1b2a4a, 0xc8323a, 0x0f7f86, 0xf2efe8, 0x151515, 0xff7a59, 0x2a6fdb, 0xe9b949, 0x6d2b7b, 0x2f8f5a, 0xf08ab4],
  // swimwear: a per-guest copy of the stock body's vertex colours (shirt + sleeves -> skin, a bikini top / one-piece band,
  // trunks / bikini bottoms, bare legs + feet). Rows of the stock torso: 1.0 1.12 1.28 1.39 1.445 (bind metres).
  swimwear(rig, R) {
    const o = rig.outfit; if (!o || !rig.mesh || !rig.mesh.geometry.attributes.color) return;
    const g = rig.mesh.geometry.clone(); rig.mesh.geometry = g; this._own.push(g);
    const C = g.attributes.color, P = g.attributes.position, fem = !!o.fem, one = fem && R() < 0.3;
    const suit = this.lin(this.SUITS[Math.floor(R() * this.SUITS.length)]), skin = this.lin(o.skin);
    const keys = ['top', 'sleeve', 'fore', 'stripe', 'pants', 'thighLow', 'shin', 'shoes', 'sole', 'hatColor'], ref = {};
    for (const k of keys) if (typeof o[k] === 'number' && o[k] !== o.skin) ref[k] = this.lin(o[k]);
    const near = (c, r, i) => Math.abs(C.getX(i) - r.r) + Math.abs(C.getY(i) - r.g) + Math.abs(C.getZ(i) - r.b) < 0.004;
    const hat = o.hat && R() < 0.5;
    for (let i = 0; i < C.count; i++) {
      let key = null; for (const k in ref) if (near(C, ref[k], i)) { key = k; break; }
      if (!key) continue; const y = P.getY(i); let c = skin;
      if (key === 'top' || key === 'stripe') { if (fem && (one ? y > 0.9 && y < 1.42 : y > 1.2 && y < 1.42)) c = suit; else if (!fem && y < 1.0) c = suit; }
      else if (key === 'pants') c = fem && !one && y < 0.84 ? skin : suit;
      else if (key === 'thighLow') c = !fem && y > 0.6 ? suit : skin;
      else if (key === 'sole') c = this.lin(0x2a2a2a);
      else if (key === 'hatColor') { if (hat) continue; }
      C.setXYZ(i, c.r, c.g, c.b);
    }
    C.needsUpdate = true; rig.swim = { fem, suit: suit.getHex() };
  },
  phone(rig) {
    const T = this.T; if (!this._phoneGeo) { this._phoneGeo = new T.BoxGeometry(0.072, 0.15, 0.009); this._phoneMat = new T.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.25, metalness: 0.4, emissive: new T.Color(0.35, 0.42, 0.5), emissiveIntensity: 1 }); this._phoneMat.userData.lin = true; this._own.push(this._phoneGeo, this._phoneMat); }
    const m = new T.Mesh(this._phoneGeo, this._phoneMat); m.position.set(0, -0.03, 0.05); m.rotation.set(-0.3, 0, 0); m.visible = false; rig.handR.add(m); rig.plPhone = m; return m;
  },
  // one guest: { rig, x, z, y, h, act, k, ph, base, home{...}, st }
  guest(seed, x, z, h, act, o) {
    o = o || {}; const R = this.rng(seed * 31 + 5), rig = HModels.person('civ', { seed: seed % 48 });
    this.swimwear(rig, R); rig.bpm = 122; this.root.add(rig.group);
    if (o.base) rig.base = o.base; if (o.seatY) rig.seatY = o.seatY; if (o.surfY) rig.surfY = o.surfY;
    const y = o.y !== undefined ? o.y : this.DECK;
    const G = { rig, x, z, y, h, act, k: o.k !== undefined ? o.k : 0.6 + R() * 0.5, ph: R() * 20, sip: o.sip, base: o.base || null, st: 'party', rt: 0, lod: 0, acc: 0, R,
      home: { x, z, y, h, act }, wet: !!o.wet, film: o.film !== false && !o.base && act !== 'dj', path: o.path || null, pi: 0 };
    if (o.sip) { rig.glass.visible = true; }
    if (G.film) this.phone(rig);
    rig.group.position.set(x, y, z); rig.group.rotation.y = h; this.crowd.push(G); return G;
  },
  buildCrowd() {
    const q = this.q, D = this.DECK, R = this.rng(99), n = q === 'high' ? 1 : q === 'med' ? 0.6 : 0.33; this.crowd = [];
    if (typeof HModels === 'undefined' || !HModels.person) return;
    let s = 3; const pick = (p) => R() < p;
    // the DJ on the riser, facing the floor
    this.dj = this.guest(s++, 331.75, 190, -Math.PI / 2, 'dj', { y: D + 0.3, k: 0.5 });
    // the dance floor (x 317..327, z 182..195), facing the booth with a little scatter
    const nd = Math.round(11 * n); for (let k = 0; k < nd; k++) { const x = 318 + R() * 9, z = 182.5 + R() * 12; this.guest(s++, x, z, Math.PI / 2 + (R() - 0.5) * 1.4, 'dance', { k: 0.7 + R() * 0.5, sip: pick(0.3) }); }
    // the bar: stools + the bartender
    const ns = Math.round(4 * n + 0.4); for (let k = 0; k < ns; k++) { const st = this.stools[[1, 2, 4, 5][k]]; if (st) this.guest(s++, st.x, st.z, 0, 'stool', { base: 'stool', k: 0.6, sip: true, seatY: 0.8 }); }
    this.guest(s++, 323.5, 204.7, Math.PI, 'talk', { k: 0.5 });
    // the lounge sofas
    const nl = Math.round(7 * n); for (let k = 0; k < nl && k < this.sofas.length; k++) { const so = this.sofas[[0, 2, 4, 6, 1, 8, 3, 9, 5, 7][k]]; this.guest(s++, so.x, so.z, so.h, ['talk', 'sip', 'laugh'][k % 3], { base: 'sitLow', seatY: 0.45, k: 0.5 + R() * 0.5, sip: k % 3 === 1 }); }
    // standing pairs / trios with drinks
    const groups = [[310.6, 183.2], [300.4, 194.8], [324, 199.2], [296.4, 178.4], [313.6, 192.4], [328.6, 178.8]];
    const ng = Math.round(groups.length * n); for (let k = 0; k < ng; k++) { const [cx, cz] = groups[k], m = 2 + (k % 2);
      for (let j = 0; j < m; j++) { const a = j / m * 6.283 + R() * 0.5, x = cx + Math.cos(a) * 0.62, z = cz + Math.sin(a) * 0.62; this.guest(s++, x, z, Math.atan2(cx - x, cz - z), j === 0 ? 'laugh' : 'talk', { k: 0.4 + R() * 0.7, sip: pick(0.7) }); } }
    // sunbathers on the south loungers (reclined, legs toward the pool) + a pair on a cabana daybed
    const nb = Math.round(4 * n + 0.3); for (let k = 0; k < nb; k++) { const L = this.loungers[[1, 2, 4, 6][k]]; if (L) this.guest(s++, L.x, L.z + 0.32 * Math.cos(L.h), L.h + Math.PI, 'lounge', { y: L.y, k: 0.42 + R() * 0.1, film: false }); }
    if (q !== 'low') { const cb = this.cabanas[1]; for (const dx of [-0.5, 0.5]) this.guest(s++, cb.x + dx, cb.z - 0.35, Math.PI, 'lounge', { y: D + 0.6, k: 0.3 + R() * 0.2, film: false }); }
    // in the water: waders in the shallow end, one on the striped float
    const nw = Math.round(3 * n + 0.4); for (let k = 0; k < nw; k++) { const x = 308.2 + k * 1.1 + R() * 0.4, z = 170.6 - k * 0.9; this.guest(s++, x, z, Math.atan2(309.5 - x, 168.8 - z) + (k === 1 ? Math.PI : 0), k === 1 ? 'laugh' : 'talk', { y: this.floorY(x, z), wet: true, film: false, k: 0.5 }); }
    if (q !== 'low' && this.floats) { const f = this.floats[1], G = this.guest(s++, 0, 0, 0, 'float', { y: 0, film: false, k: 0.9, wet: true }); f.g.add(G.rig.group); G.rig.group.position.set(0, 0.09, 0); G.rig.group.rotation.y = Math.PI / 2; G.onFloat = f; }
    // a waiter doing the rounds
    this.guest(s++, 299, 189, Math.PI / 2, 'walk', { path: [[299, 189], [314, 189], [316.4, 198.6], [298, 198.6]], sip: false, film: false });
    for (const G of this.crowd) { if (G.wet) this.wetRig(G.rig); if (G.y < this.WY + 0.2) this.submerge(G.rig.group); }
  },
  wetRig(rig) { /* the stock bodies share one material: a wet look comes from the water shader near the surface */ rig.plWet = 1; },

  /* ---------- crowd update (activities, reactions, LOD) ---------- */
  updateCrowd(dt) {
    const H = this.H, cam = H.camera.position, tm = H.time || 0, P = this.POOL;
    for (const G of this.crowd) {
      const r = G.rig, d = Math.hypot(G.x - cam.x, G.z - cam.z), every = d < 22 ? 1 : d < 45 ? 2 : 4;
      G.acc += dt; G.lod = (G.lod + 1) % every; if (G.lod !== 0 && G.st === 'party') continue;
      const ddt = G.acc; G.acc = 0; G.ph += ddt; const t = G.ph;
      if (G.rt > 0) G.rt -= ddt;
      if (G.st === 'party') this.actPose(G, t, ddt);
      else this.reactPose(G, t, ddt);
      if (!G.onFloat) { r.group.position.set(G.x, G.y, G.z); r.group.rotation.y = G.h; }
      if (G.y < this.WY && !G.onFloat && P && this.inPool(G.x, G.z)) r.shadow.visible = false;
    }
  },
  actPose(G, t, dt) {
    const r = G.rig, k = G.k;
    switch (G.act) {
      case 'dance': { const e = this.musicOn ? k : 0.15; r.setPose('dance', t, e); if (G.sip && r.blendPose) r.blendPose('sip', t, 0.6, 0.85, 'armR'); break; }
      case 'dj': r.setPose('dance', t, 0.35); if (r.blendPose) r.blendPose('type', t, 1, 0.9, 'upper'); r.bones[3].rotation.x += 0.12 * Math.sin(t * 122 / 60 * Math.PI * 2); break;
      case 'stool': r.setPose('stool', t, k); if (r.blendPose) r.blendPose('sip', t + 2, 1, 1, 'armR'); break;
      case 'talk': case 'laugh': case 'sip': r.setPose(G.act, t, k); if (G.sip && G.act !== 'sip' && r.blendPose) r.blendPose('sip', t, 1, 1, 'armR'); break;
      case 'lounge': r.setPose('sitUp', t, k); break;
      case 'float': r.setPose('sleep', t, k); break;
      case 'walk': this.walkPath(G, dt, 1.25, 'walk'); break;
      default: r.setPose('idle', t, 1);
    }
  },
  walkPath(G, dt, sp, pose) {
    const p = G.path; if (!p) { G.rig.setPose('idle', G.ph, 1); return; }
    const [tx, tz] = p[G.pi], dx = tx - G.x, dz = tz - G.z, L = Math.hypot(dx, dz);
    if (L < 0.3) { G.pi = (G.pi + 1) % p.length; } else { G.x += dx / L * sp * dt; G.z += dz / L * sp * dt; G.h += this.H ? HX.wrapAngle(Math.atan2(dx, dz) - G.h) * Math.min(1, dt * 6) : 0; }
    G.walkT = (G.walkT || 0) + dt * sp / 1.3; G.rig.setPose(pose || 'walk', G.walkT, Math.min(1, sp / 1.4));
  },
  // the car is coming / has landed: everyone reacts (x, z = the threat; big = the splash itself)
  alarm(x, z, big) {
    for (const G of this.crowd) {
      const d = Math.hypot(G.x - x, G.z - z); if (d > (big ? 26 : 16)) continue;
      if (G.st !== 'party' && !big) continue;
      const delay = d * 0.035 + G.R() * 0.25;
      G.st = 'startle'; G.rt = 0.5 + delay + G.R() * 0.6; G.k2 = 1.1; G.tx = x; G.tz = z; G.react = big ? 1 : 0.7; G.wait = delay;
      if (G.onFloat) G.st = 'float-scare';
    }
    if (big) { this.musicOn = false; this.sfx('poolCrowdScream', 'crowdScream', { vol: 1 }); }
  },
  reactPose(G, t, dt) {
    const r = G.rig, look = Math.atan2(G.tx - G.x, G.tz - G.z);
    if (G.wait > 0) { G.wait -= dt; this.actPose(G, t, dt); return; }
    if (G.st === 'float-scare') { r.setPose('sitUp', t, 1); r.lookYaw = 0.6; if (G.rt <= 0) G.st = 'party'; return; }
    if (G.st === 'startle') {
      G.k2 = Math.max(0, G.k2 - dt * 0.9); r.lookYaw = HX.clamp(HX.wrapAngle(look - G.h), -1.3, 1.3); r.setPose('startled', t, G.k2 + 0.3);
      if (G.rt <= 0) {
        if (G.base || G.act === 'lounge' || G.act === 'dj') { G.st = 'stare'; G.rt = 8 + G.R() * 8; }
        else if (G.y < this.WY - 0.2) { G.st = 'wade'; G.rt = 3 + G.R() * 2; }
        else { // run away from the threat a few metres, to a spot on the deck that is not in the water
          const a = Math.atan2(G.x - G.tx, G.z - G.tz) + (G.R() - 0.5) * 0.9, L = 3.5 + G.R() * 4;
          let fx = G.x + Math.sin(a) * L, fz = G.z + Math.cos(a) * L; fx = HX.clamp(fx, 294, 332.5); fz = HX.clamp(fz, 152, 212.5);
          if (this.inPool(fx, fz, -1)) fz = fz < 166 ? this.POOL.z0 - 1.6 : this.POOL.z1 + 1.6;
          G.flee = { x: fx, z: fz }; G.st = 'flee'; G.rt = 4;
        }
      }
      return;
    }
    if (G.st === 'flee') {
      const dx = G.flee.x - G.x, dz = G.flee.z - G.z, L = Math.hypot(dx, dz);
      if (L < 0.4 || G.rt <= 0) { G.st = G.film ? 'film' : 'stare'; G.rt = 7 + G.R() * 9; }
      else { const sp = 4.6; let nx = G.x + dx / L * sp * dt, nz = G.z + dz / L * sp * dt; const rr = HX.resolveCircle(nx, nz, 0.3); G.x = rr.x; G.z = rr.z; G.h += HX.wrapAngle(Math.atan2(dx, dz) - G.h) * Math.min(1, dt * 9); G.runT = (G.runT || 0) + dt; r.setPose('run', G.runT * 1.1, 0.75); }
      return;
    }
    if (G.st === 'wade') { // push through the water toward the steps at the west end
      const tx = 306.2, tz = 164 + (G.z > 164 ? 2.5 : -2.5), dx = tx - G.x, dz = tz - G.z, L = Math.hypot(dx, dz);
      if (L > 0.5 && G.rt > 0) { G.x += dx / L * 0.9 * dt; G.z += dz / L * 0.9 * dt; G.y = this.floorY(G.x, G.z); G.h += HX.wrapAngle(Math.atan2(dx, dz) - G.h) * Math.min(1, dt * 4); G.runT = (G.runT || 0) + dt; r.setPose('walk', G.runT * 0.7, 0.5); }
      else { G.st = 'stare'; G.rt = 10; }
      return;
    }
    if (G.st === 'film' || G.st === 'stare') {
      const tgt = this.lookTarget || { x: G.tx, z: G.tz }, la = Math.atan2(tgt.x - G.x, tgt.z - G.z);
      if (!G.base && G.act !== 'lounge') G.h += HX.wrapAngle(la - G.h) * Math.min(1, dt * 2.5);
      if (G.st === 'film') { r.aimYaw = HX.clamp(HX.wrapAngle(la - G.h), -1, 1); r.aimPitch = -0.12; r.setPose('flash', t, 0); if (G.rig.plPhone) G.rig.plPhone.visible = true; }
      else if (G.base) { r.setPose(G.act === 'stool' ? 'stool' : 'talk', t, 1.1); }
      else if (G.act === 'lounge') r.setPose('sitUp', t, 1);
      else r.setPose(G.R() < 0.002 ? 'laugh' : 'talk', t, 1.2);
      if (G.rt <= 0) { if (G.rig.plPhone) G.rig.plPhone.visible = false; G.st = 'party'; G.act = G.home.act === 'dance' || G.home.act === 'walk' ? (G.home.act === 'walk' ? 'walk' : 'talk') : G.home.act; }
      return;
    }
    G.st = 'party';
  },
});

/* =================================================================== lifecycle + the per-frame update */
Object.assign(HPool, {
  // open(H?, { onLanded, onSpotted, onCaught, onExit, autoJump = true, music = true, cops = 4 (3 on low), copDelay = 9 })
  open(H, cb) {
    if (!H || !H.scene) { cb = H; H = this.H || window.Heist; }
    if (!this.built && !this.build(H, { force: true })) return false;
    this.cb = cb || {}; this.active = true; this.phase = 'approach'; this.t = 0; this.spotted = false; this.caughtF = false; this.disguised = false; this._exitSaid = false;
    this.wetK = 0; this.climbed = false; this.exitDone = false; this.swim.on = false; this.swim.climbing = null; this.chaseT = 0; this.tSplash = -1;
    this.patchWalk(true); this.hud(true);
    if (this.cb.music !== false) this.playMusic(true);
    const p = H.player; if (p && p.rig) this.submerge(p.rig.group);
    if (p && p.inCar) this.submerge(p.inCar.rig.group);
    if (this.cb.from === 'pool') this.atPool();
    return true;
  },
  // the retry checkpoint: the NOX already rests on the deep end's floor, Gefen treads water beside it
  atPool() {
    const H = this.H, p = H.player, x = 325.9, z = 165, h = Math.PI / 2;
    let car = this.sunk || this.cb.car || (p && p.inCar) || null;
    if (!car) { try { car = HVehicle.make('nox', x, z, h); } catch (e) { console.warn(e); car = null; } }
    if (car) {
      if (H.car === car) H.car = null; if (HVehicle.player === car) HVehicle.player = null; if (H.cars) { const i = H.cars.indexOf(car); if (i >= 0) H.cars.splice(i, 1); }
      const g = car.rig.group; g.position.set(x, this.floorY(x, z), z); g.rotation.set(0, h, 0); g.visible = true; if (car.rig.body) car.rig.body.rotation.set(0, 0, 0);
      car.x = x; car.z = z; car.h = h; car.vx = car.vz = car.vF = 0; if (car.inp) { car.inp.throttle = 0; car.inp.handbrake = true; }
      if (car.rig.setLights) car.rig.setLights(false); this.submerge(g); this.sunk = car;
    }
    if (p) { p.inCar = null; p.x = 323.2; p.z = 162.8; p.y = 0; p.vx = p.vz = 0; p.h = 0; p.anim = 'idle'; p.rig.group.visible = true; if (p.rig.setWet) p.rig.setWet(1);
      if (p.rig.outfitHD === 'robe' && p.rig.setOutfit) p.rig.setOutfit('hoodie'); if (p.rig.setShades) p.rig.setShades(false); this.submerge(p.rig.group); }
    this.phase = 'swim'; this.swim.on = true; this.swim.prone = 0; this.tLand = this.t; this.wetK = 1;
    H.state = 'play'; H.timeScale = 1; if (H.cam) { H.cam.yaw = 0; H.cam.pitch = 0.18; }
    this._camMine = (dt, cam) => this.playCam(dt, cam); this._camMine.touchUi = { label: '✋' }; H.camOverride = this._camMine;
    if (p) this.poke(p.x, p.z, 0.08, 0.9, 0.5);
    this.say('pl_swim'); this.objective();
  },
  wet(rig, k) { if (rig && rig.setWet) rig.setWet(k); },
  close() {
    const H = this.H; if (!H) return;
    this.active = false; this.phase = 'idle'; this.patchWalk(false); this.hud(false);
    if (this._camMine && H.camOverride === this._camMine) H.camOverride = null; this._camMine = null;
    if (this.J) { H.timeScale = 1; if (H.state === 'pl-jump') H.state = 'play'; this.J = null; }
    H.timeScale = 1; if (window.HReal && HReal.cine) HReal.cine(); if (window.HAudio && HAudio.muffle) HAudio.muffle(0, 0.3);
    this.under(false); this.dropCops(); if (window.HHud && HHud.ready) HHud.prompt();
  },
  stop() { this.clear(); },
  clear() {
    const H = this.H;
    if (this.active) this.close();
    if (this._mod && H && H.mods) { const i = H.mods.indexOf(this._mod); if (i >= 0) H.mods.splice(i, 1); }
    this.dropCops(); this.dropCols(); this.patchGround(false); this.hookRefl(false); this.unsubmerge();
    if (this.sunk) { try { HVehicle.remove(this.sunk); } catch (e) { /* */ } this.sunk = null; }
    if (this._coverId !== undefined && window.HBeach && HBeach.removeCover) { try { HBeach.removeCover(this._coverId); } catch (e) { /* */ } } this._coverId = undefined;
    for (const G of this.crowd || []) if (G.rig.mesh && G.rig.mesh.skeleton) G.rig.mesh.skeleton.dispose();
    if (this.root && this.root.parent) this.root.parent.remove(this.root);
    if (this.root) this.root.traverse(o => { if ((o.isMesh || o.isPoints || o.isLineSegments) && o.geometry && !o.isSkinnedMesh) o.geometry.dispose(); });
    for (const x of this._own || []) { try { x.dispose && x.dispose(); } catch (e) { /* */ } }
    for (const k in this._tx || {}) this._tx[k].dispose();
    this._own = []; this._tx = {}; this._wu = null; this._wavT = null; this._phoneGeo = null; this.root = null; this.crowd = []; this.floats = []; this.fx = null; this.wetC = null;
    this.rip = null; this.water = null; this.built = false; this.active = false; this.J = null; this.cops = []; this.phase = 'idle';
  },
  playMusic(on) {
    if (!window.HAudio || !HAudio.music) return;
    const tr = (HAudio.tracks || []).indexOf('party') >= 0 ? 'party' : 'lounge';
    try { HAudio.music(on ? tr : null, { fade: on ? 1.5 : 0.25 }); } catch (e) { /* */ }
    this.musicOn = !!on;
  },

  preUpdate(dt) { if (this.J && this.phase === 'jump') this.jumpStep(dt); },
  update(dt) {
    if (!this.built || !this.root) return;
    const H = this.H, c = H.camera.position, U = this._wu;
    if (U) {
      U.uT.value += dt; const L = H.lights, s = L && L.sun;
      if (L && L.sunDir) U.uSunDir.value.set(L.sunDir.x, Math.max(0.05, L.sunDir.y), L.sunDir.z).normalize();
      if (s) { const k = Math.min(1.5, s.intensity * 0.55); U.uSunCol.value.copy(s.color).multiplyScalar(k); const day = HX.clamp(s.intensity / 2.2, 0.06, 1);
        U.uScat.value.set(0.012, 0.075, 0.085).multiplyScalar(day); U.uLightK.value = HX.clamp(1.25 - day * 1.1, 0.2, 1.1); this.dark = 1 - day; }
    }
    const near = Math.hypot(c.x - 312, c.z - 182) < 170;
    if (!near && !this.active) return;
    this.stepRip(dt);
    this.updateCrowd(dt); this.updateFloats(dt); this.updateDecor(dt); this.updateFx(dt);
    if (!this.active) return;
    this.t += dt;
    if (this.phase === 'approach') this.approach(dt);
    if (this.phase === 'swim' || this.phase === 'search') {
      this.updateWet(dt); this.updateCart(); if (this.phase === 'search') this.updateCops(dt);
      else if (this.t - this.tLand > (this.cb.copDelay || 9) || (this.climbed && this.t - this.tClimb > 3)) this.startSearch();
      this.checkExit();
    }
    if (this.tSplash > 0 && !this.musicOn && this.t - this.tSplash > 15 && this.cb.music !== false) { this.playMusic(true); this.lookTarget = null; }
    this.updateUnder(); this.updateHud(dt);
  },
  // the scenery that moves on its own: the DJ's LED wall, moving-head beams, festoon glow, the boom arm, cruisers' lights
  updateDecor(dt) {
    const tm = this.t || 0, H = this.H, dk = this.dark || 0;
    this.drawLed(dt, this.musicOn ? 1 : 0.15);
    if (this.beams) this.beams.forEach((b, i) => { b.rotation.x = 0.35 * Math.sin(tm * 0.7 + i * 1.7); b.rotation.z = 0.5 * Math.sin(tm * 0.45 + i); b.material.opacity = (this.musicOn ? 1 : 0) * (0.02 + 0.13 * dk); });
    if (this.halos) this.halos.material.size = 0.25 + 0.55 * dk;
    const B = this.boom; if (B && B.broke) { B.v -= 9.8 * dt * 0.4; B.a = Math.max(-1.3, B.a + B.v * dt * 0.5); if (B.g) B.g.rotation.x = B.a; }
    for (const b of this.bollards || []) if (b.fly) { const f = b.fly; f.vy -= 9.8 * dt; f.y += f.vy * dt; f.x += f.vx * dt; f.z += f.vz * dt; f.r += f.vr * dt; if (f.y < 0.12) { f.y = 0.12; f.vy *= -0.3; f.vx *= 0.6; f.vz *= 0.6; f.vr *= 0.6; } b.m.position.set(f.x, f.y, f.z); b.m.rotation.set(f.r, 0, f.r * 0.6); }
    for (const v of this.cruisers || []) { v.sirenT += dt; if (v.rig.setSiren) v.rig.setSiren(v.sirenT); }
  },
  updateFloats(dt) {
    for (const f of this.floats || []) {
      const P = this.POOL, h = this.heightAt(f.x, f.z), e = 0.6, sx = this.heightAt(f.x + e, f.z) - this.heightAt(f.x - e, f.z), sz = this.heightAt(f.x, f.z + e) - this.heightAt(f.x, f.z - e);
      f.vx += (-sx * 9 + Math.sin(this.t * 0.11 + f.h) * 0.02) * dt; f.vz += (-sz * 9 + Math.cos(this.t * 0.13 + f.h) * 0.02) * dt; f.vx *= Math.exp(-0.6 * dt); f.vz *= Math.exp(-0.6 * dt);
      f.x += f.vx * dt; f.z += f.vz * dt;
      if (f.x < P.x0 + f.r) { f.x = P.x0 + f.r; f.vx = Math.abs(f.vx) * 0.4; } if (f.x > P.x1 - f.r) { f.x = P.x1 - f.r; f.vx = -Math.abs(f.vx) * 0.4; }
      if (f.z < P.z0 + f.r) { f.z = P.z0 + f.r; f.vz = Math.abs(f.vz) * 0.4; } if (f.z > P.z1 - f.r) { f.z = P.z1 - f.r; f.vz = -Math.abs(f.vz) * 0.4; }
      if (this.J && this.J.car && this.J.ph !== 'run' && this.J.ph !== 'air') { const c = this.J.car.rig.group.position, dx = f.x - c.x, dz = f.z - c.z, d = Math.hypot(dx, dz); if (d < 2.6 + f.r) { f.x = c.x + dx / d * (2.6 + f.r); f.z = c.z + dz / d * (2.6 + f.r); } }
      f.spin += (f.vx * 0.3 - f.vz * 0.2) * dt + 0.02 * dt;
      f.g.position.set(f.x, this.WY + h + f.y, f.z); f.g.rotation.set(sz * 0.8, f.spin, -sx * 0.8, 'YXZ');
      if (f.y > 0.2) { f.vy = (f.vy || 0) - 9.8 * dt; f.y += f.vy * dt; if (f.y < f.y0) { f.y = f.y0; f.vy = 0; this.poke(f.x, f.z, -0.04, 0.6, 0.2); } }
    }
  },
  // story helper: is the car in the gate trigger, eastbound and fast enough to jump?
  inJumpZone(car) {
    const Z = this.jumpZone; if (!car) return false; const sp = Math.hypot(car.vx, car.vz), east = sp > 0.1 ? car.vx / sp : 0;
    return car.x > Z.x0 && car.x < Z.x1 && car.z > Z.z0 && car.z < Z.z1 && sp >= Z.minSpeed && east > 0.3;
  },
  approach() {
    const p = this.H.player, v = p && p.inCar; if (!v) return; const Z = this.jumpZone;
    const inZ = v.x > Z.x0 - 1 && v.x < Z.x1 && v.z > Z.z0 - 2 && v.z < Z.z1 + 2;
    if (!inZ) { this._slow = 0; return; }
    if (this.inJumpZone(v)) { if (this.cb.autoJump !== false) this.jump(v, this.cb.onLanded); }
    else if (!this._slow && Math.hypot(v.vx, v.vz) < Z.minSpeed) { this._slow = 1; this.say('pl_jumpSlow', '#ffd28a'); }
  },
});

/* =================================================================== the jump: approach, flight (slow motion), the splash, the sinking */
Object.assign(HPool, {
  jump(car, onLanded, o) {
    const H = this.H; if (!car || this.J) return false; o = o || {};
    if (!this.active) this.open(H, { onLanded, autoJump: false }); else if (onLanded) this.cb.onLanded = onLanded;
    if (this.cb.onJump) { try { this.cb.onJump(); } catch (e) { console.error(e); } }
    const sp = Math.max(15, Math.hypot(car.vx, car.vz)), x0 = car.x, z0 = car.z, pts = [];
    if (x0 < 292) { const fx = Math.sin(car.h), fz = Math.cos(car.h), x1 = 293.2, z1 = 165, L = Math.max(2, Math.hypot(x1 - x0, z1 - z0)) * 1.05;
      for (let i = 0; i <= 20; i++) { const s = i / 20, a = 2 * s * s * s - 3 * s * s + 1, b = s * s * s - 2 * s * s + s, c = -2 * s * s * s + 3 * s * s, d = s * s * s - s * s;
        pts.push([a * x0 + b * fx * L + c * x1 + d * L, a * z0 + b * fz * L + c * z1]); } }
    else pts.push([x0, z0]);
    pts.push([300, 165]);
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.J = { car, ph: 'run', t: 0, d: 0, v: sp, pts, cum, x: x0, z: z0, y: car.y || 0, h: car.h, pitch: 0, roll: 0, real: 0, spin: 0, shot: '', prev: H.state };
    H.state = 'pl-jump'; this.phase = 'jump'; car.inp.throttle = 0; car.inp.handbrake = false;
    if (window.HHud && HHud.ready) { HHud.prompt(); HHud.help && HHud.help(''); }
    this.submerge(car.rig.group); if (H.player && H.player.rig) this.submerge(H.player.rig.group);
    if (o.clearPolice !== false && window.HAI) { for (const v of HAI.police) { try { HVehicle.remove(v); } catch (e) { /* */ } } HAI.police = []; HAI.lockWanted = 0; HAI.setWanted(0, 'pool'); }
    this.alarm(297, 165, false);
    this._camMine = (dt, cam) => this.jumpCam(dt, cam); H.camOverride = this._camMine;
    if (window.HReal && HReal.cine) HReal.cine({ letterbox: 1, ease: 0.5 });
    if (car.rig.setLights) car.rig.setLights(true);
    return true;
  },
  // the scripted car: a curve onto the ramp, up it at full throttle, then a ballistic arc (the suspension's rebound adds lift)
  jumpStep(dt) {
    const J = this.J, H = this.H, car = J.car, rd = H.realDt || dt, g = car.rig.group, D = this.DECK;
    J.t += dt; J.real += rd;
    if (J.ph === 'run') {
      J.v = Math.min(18.5, J.v + 7 * dt); J.d += J.v * dt; const tot = J.cum[J.cum.length - 1];
      if (J.d >= tot) {
        J.ph = 'air'; J.ta = 0; J.vx = J.v; J.vz = 0; J.vy = 4.8; J.x = 300; J.z = 165; J.y = 0.9; J.h = Math.PI / 2; J.pitch = -0.17;
        this.sfx('whoosh'); this.sfx('riser', null, { vol: 0.8 }); if (window.HAudio && HAudio.engine) { try { HAudio.engine({ on: true, rpm: 1, load: 1 }); } catch (e) { /* */ } }
        this.alarm(312, 166, false);
      } else {
        let i = 1; while (i < J.cum.length - 1 && J.cum[i] < J.d) i++;
        const a = J.pts[i - 1], b = J.pts[i], s = HX.clamp((J.d - J.cum[i - 1]) / Math.max(1e-6, J.cum[i] - J.cum[i - 1]), 0, 1);
        J.x = a[0] + (b[0] - a[0]) * s; J.z = a[1] + (b[1] - a[1]) * s; J.h += HX.wrapAngle(Math.atan2(b[0] - a[0], b[1] - a[1]) - J.h) * Math.min(1, dt * 12);
        J.y = J.x < 293 ? 0.05 : 0.065 + HX.clamp((J.x - 293) / 7, 0, 1) * 0.835;
        J.pitch = HX.damp(J.pitch, J.x > 292.6 ? -0.13 : 0, 14, dt); J.roll = HX.damp(J.roll, 0, 6, dt);
        this.smash(J.x, J.z, J.v);
      }
    } else if (J.ph === 'air') {
      J.ta += dt; J.vy -= 9.81 * dt; J.x += J.vx * dt; J.y += J.vy * dt;
      { const u = Math.min(1, J.ta / 1.15); J.pitch = -0.17 + 0.52 * u * u; } J.roll = 0.05 * Math.sin(J.ta * 2.2);
      // slow motion while it flies (real-time easing, so it reads the same at any frame rate)
      H.timeScale = HX.damp(H.timeScale || 1, J.ta > 0.04 ? 0.24 : 1, 5, rd);
      if (J.y <= 0.02 && J.x > this.POOL.x0 + 2) this.impact();
    } else if (J.ph === 'water') this.sinkStep(dt, rd);
    // the car follows the script
    g.position.set(J.x, J.y, J.z); g.rotation.set(0, J.h, 0);
    if (car.rig.body) { car.rig.body.rotation.x = J.pitch; car.rig.body.rotation.z = J.roll; }
    J.spin += (J.ph === 'water' ? 0.5 : J.v / 0.34) * dt; if (car.rig.wheels) car.rig.wheels.forEach(w => { if (w.spin) w.spin.rotation.x = J.spin; if (w.pivot) w.pivot.rotation.y = 0; });
    car.x = J.x; car.z = J.z; car.h = J.h; car.vx = J.ph === 'run' ? Math.sin(J.h) * J.v : 0; car.vz = J.ph === 'run' ? Math.cos(J.h) * J.v : 0; car.vF = J.ph === 'run' ? J.v : 0;
  },
  // the gate on the way in: the boom arm snaps, bollards fly, guests on the terrace jump aside
  smash(x, z, v) {
    const B = this.boom; if (B && !B.broke && x > 290.4) { B.broke = true; B.v = 3.5; this.sfx('crash', null, { intensity: 0.55 }); this.sfx('scrape'); if (window.HReal && HReal.cine) HReal.cine({ letterbox: 1, shake: 0.35, ease: 0.5 }); }
    for (const b of this.bollards || []) if (!b.fly && Math.abs(b.z - z) < 1.3 && x > b.x - 2.4) {
      b.fly = { x: b.x, y: 0.5, z: b.z, vx: v * 0.55, vy: 3 + Math.random() * 2, vz: (b.z - z) * 3, r: 0, vr: 6 + Math.random() * 6 }; this.sfx('impact', 'crash', { intensity: 0.4 });
      if (this._circ) { const c = this._circ.find(c => Math.abs(c.x - b.x) < 0.01 && Math.abs(c.z - b.z) < 0.01); if (c) c.r = 0.001; }
    }
  },
  impact() {
    const J = this.J, H = this.H, x = J.x, z = J.z;
    J.ph = 'water'; J.tw = 0; J.vyw = J.vy; J.vy = 0; this.tSplash = this.t; this.lookTarget = { x, z };
    // the water: a crater along the car's length + a foam field, then the wave equation does the rest
    for (let s = -2.2; s <= 2.2; s += 0.55) this.poke(x + s, z, -0.075, 1.9, 1); this.poke(x + 2.6, z, 0.12, 1.6, 0.8);
    this.splash(x, z, J.vx, 1); this.alarm(x, z, true);
    if (this.floats) for (const f of this.floats) { const d = Math.hypot(f.x - x, f.z - z); if (d < 9) { f.vx += (f.x - x) / d * 5; f.vz += (f.z - z) / d * 5; f.y0 = f.y0 === undefined ? f.y : f.y0; f.y = Math.max(f.y, 0.4); f.vy = 6 - d * 0.5; } }
    this.sfx('splashBig', 'splash', { intensity: 1 }); this.sfx('crash', null, { intensity: 0.8 }); this.sfx('impact');
    if (window.HAudio && HAudio.engine) { try { HAudio.engine({ on: false }); } catch (e) { /* */ } }
    this.playMusic(false);
    if (window.HReal && HReal.cine) HReal.cine({ letterbox: 1, shake: 0.9, ease: 0.3 });
    H.cam.shake = 0.8;
  },
  // in the water: it plunges, bobs up tail-down (mid-engine), then fills and settles on the deep end's floor; Gefen gets out
  sinkStep(dt, rd) {
    const J = this.J, H = this.H, car = J.car; J.tw += dt;
    H.timeScale = HX.damp(H.timeScale || 1, J.tw > 0.25 ? 1 : 0.4, 2.2, rd);
    J.vx *= Math.exp(-3.6 * dt); J.x = Math.min(J.x + J.vx * dt, this.POOL.x1 - 3.0);
    const floor = this.floorY(J.x, J.z), sinkT = J.tw - 1.8;
    const target = sinkT < 0 ? -0.16 : Math.max(floor, -0.16 - 0.08 * sinkT * sinkT - 0.18 * sinkT);
    J.vyw += ((target - J.y) * (sinkT < 0 ? 26 : 14) - J.vyw * (sinkT < 0 ? 4.5 : 6)) * dt; J.y += J.vyw * dt; if (J.y < floor) { J.y = floor; J.vyw = Math.abs(J.vyw) * 0.15; }
    const onFloor = J.y <= floor + 0.03, pitchT = onFloor ? 0 : sinkT < 0 ? -0.2 : -0.2 + Math.min(0.2, sinkT * 0.05);
    J.pitch = HX.damp(J.pitch, pitchT + 0.05 * Math.sin(J.tw * 2.6) * Math.exp(-J.tw * 0.6), onFloor ? 3 : J.tw < 0.4 ? 5 : 2, dt);
    J.roll = HX.damp(J.roll, 0.04 * Math.sin(J.tw * 1.7) * (onFloor ? 0 : 1), 3, dt);
    // the water it pushes + the air leaving the cabin
    if (J.y > -1.1 && J.tw > 0.5) { J.rk = (J.rk || 0) + dt; if (J.rk > 0.18) { J.rk = 0; this.poke(J.x + (Math.random() - 0.5) * 3.6, J.z + (Math.random() - 0.5) * 1.8, -0.02, 0.9, 0.25); } }
    // aerated whitewater over the car while the cabin empties: it hides the car first, then thins out to clear water
    if (J.tw < 6) { J.fk = (J.fk || 0) + dt; if (J.fk > 0.05) { J.fk = 0; const k = Math.max(0, 1 - J.tw / 6); this.poke(J.x + (Math.random() - 0.5) * 4.4, J.z + (Math.random() - 0.5) * 2.4, 0.004, 0.8 + Math.random() * 0.6, 0.55 * k * k + 0.05); } }
    const rate = J.tw < 1.8 ? 30 : J.tw < 7 ? 70 : J.tw < 12 ? 14 : 3;
    this.bubbleAt(car, rate * dt);
    // Gefen: the driver's scissor door rises under water, he pushes out and swims for the light
    const out = J.tw - 3.4, p = H.player, rig = p && p.rig;
    if (out > 0 && car.rig.setDoor) car.rig.setDoor('L', Math.min(1, out / 0.9) * 0.85);
    if (out > 0.5 && rig) {
      if (!J.gef) { J.gef = { t: 0 }; rig.group.visible = true; if (rig.setWet) rig.setWet(1); this.sfx('underwater', 'whoosh'); }
      const G = J.gef; G.t += dt; const k = Math.min(1, G.t / 2.6), e = k * k * (3 - 2 * k);
      const lx = 1.15 + 0.5 * Math.min(1, G.t / 0.8);
      // driver side = the car's local +x (left-hand drive) -> world (cos h, -sin h)
      const ox = J.x + Math.cos(J.h) * lx - Math.sin(J.h) * 0.2, oz = J.z - Math.sin(J.h) * lx - Math.cos(J.h) * 0.2;
      G.x = ox; G.z = oz; G.y = HX.lerp(J.y + 0.15, this.WY - 1.55, e);
      rig.group.position.set(G.x, G.y, G.z); rig.group.rotation.y = J.h + Math.PI * 0.85;
      this.swimPose(rig, G.t, 0.35 * (1 - e), 1, true);
      if (Math.random() < dt * 8) this.bubble(G.x, G.y + 1.6, G.z, 0.4);
      if (G.t > 2.75 && !J.surfaced) this.surface(G);
    }
  },
  surface(G) {
    const J = this.J, H = this.H, p = H.player, car = J.car; J.surfaced = true;
    this.poke(G.x, G.z, 0.12, 0.9, 0.6); this.splash(G.x, G.z, 0, 0.12); this.sfx('gasp', 'splash', { intensity: 0.35 });
    // control back to the player: on foot, in the water; the NOX stays down there as scenery
    p.inCar = null; p.x = G.x; p.z = G.z; p.y = 0; p.vx = 0; p.vz = 0; p.h = 0; p.rig.group.visible = true; p.anim = 'idle';
    if (H.car === car) H.car = null; if (HVehicle.player === car) HVehicle.player = null; if (H.cars) { const i = H.cars.indexOf(car); if (i >= 0) H.cars.splice(i, 1); }
    this.sunk = car; car.inp.throttle = 0; car.inp.handbrake = true;
    H.state = J.prev === 'pl-jump' ? 'play' : (J.prev || 'play'); H.timeScale = 1; this.J = null;
    this.phase = 'swim'; this.swim.on = true; this.tLand = this.t; this.wetK = 1;
    H.cam.yaw = 0; H.cam.pitch = 0.18; this._camMine = (dt, cam) => this.playCam(dt, cam); this._camMine.touchUi = { label: '✋' }; H.camOverride = this._camMine;
    if (window.HReal && HReal.cine) HReal.cine();
    this.say('pl_swim'); this.objective();
    const cb = this.cb && this.cb.onLanded; if (cb) { try { cb(); } catch (e) { console.error(e); } }
  },

  /* ---------- the cinematic camera of the jump ---------- */
  jumpCam(dt, c) {
    const J = this.J, H = this.H; if (!J) return; const g = J.car.rig.group.position, rd = H.realDt || dt;
    let shot = 'chase';
    if (J.ph === 'air') shot = J.ta < 0.52 ? 'side' : 'water';
    else if (J.ph === 'water') shot = J.tw < 1.25 ? 'water' : J.tw < 3.3 ? 'crane' : 'under';
    const cut = shot !== J.shot; J.shot = shot; const S = J.cs || (J.cs = { x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0, fov: 60 });
    let x, y, z, lx = g.x, ly = g.y + 0.6, lz = g.z, fov = 55;
    if (shot === 'chase') { const fx = Math.sin(J.h), fz = Math.cos(J.h); x = g.x - fx * 7.5; z = g.z - fz * 7.5 + 0.6; y = g.y + 2.1; lx = g.x + fx * 6; lz = g.z + fz * 6; ly = g.y + 0.9; fov = 64; }
    else if (shot === 'side') { x = 306.2; y = 1.2; z = 152.5; fov = 44; lx = g.x + 1.5; ly = g.y + 0.5; }
    else if (shot === 'water') { x = 328.2; y = this.WY + 0.32 + Math.max(0, this.heightAt(328.2, 167.6)); z = 167.6; fov = 50; lx = g.x - 1; ly = g.y + 0.4; lz = g.z - 0.5; }
    else if (shot === 'crane') { const k = Math.min(1, (J.tw - 1.25) / 2); x = 313.5 - k * 2; y = 6.6 + k * 1.2; z = 151.0; fov = 48; lx = g.x; ly = g.y - 0.3; lz = g.z + 0.6; }
    else { const Gf = J.gef; x = 320.4; y = -1.25; z = 159.7; fov = 62; lx = Gf ? Gf.x : g.x; ly = Gf ? Gf.y + 1.0 : g.y + 0.5; lz = Gf ? Gf.z : g.z; }
    const k = cut ? 1 : 1 - Math.exp(-(shot === 'chase' ? 12 : 6) * rd);
    S.x += (x - S.x) * k; S.y += (y - S.y) * k; S.z += (z - S.z) * k; S.lx += (lx - S.lx) * (cut ? 1 : 1 - Math.exp(-10 * rd)); S.ly += (ly - S.ly) * (cut ? 1 : 1 - Math.exp(-10 * rd)); S.lz += (lz - S.lz) * (cut ? 1 : 1 - Math.exp(-10 * rd)); S.fov += (fov - S.fov) * k;
    const sh = (H.cam.shake || 0); H.cam.shake = Math.max(0, sh - rd * 1.2); const j = sh * sh * 0.25;
    c.position.set(S.x + (Math.random() - 0.5) * j, S.y + (Math.random() - 0.5) * j, S.z + (Math.random() - 0.5) * j); c.fov = S.fov; c.updateProjectionMatrix(); c.lookAt(S.lx, S.ly, S.lz);
    H.cam.x = S.x; H.cam.y = S.y; H.cam.z = S.z;
    if (cut && window.HReal && HReal.cine) {
      const f = new this.T.Vector3(g.x, g.y + 0.5, g.z);
      if (shot === 'side') HReal.cine({ letterbox: 1, dof: { focus: J.car.rig.group, range: 3, max: 8 }, ease: 0.25 });
      else if (shot === 'water') HReal.cine({ letterbox: 1, dof: { focus: J.car.rig.group, range: 4, max: 6 }, ease: 0.3 });
      else if (shot === 'crane') HReal.cine({ letterbox: 1, ease: 0.6 });
      else if (shot === 'under') HReal.cine({ letterbox: 1, ease: 0.6 });
      void f;
    }
  },
});

/* =================================================================== water FX: spray, crown sheet, mist, bubbles, drips, the wet deck */
Object.assign(HPool, {
  fxInit() {
    if (this.fx) return this.fx;
    const T = this.T, N = this.q === 'high' ? 1600 : this.q === 'med' ? 800 : 380, NB = Math.round(N * 0.28);
    // one pool of particles in two draw ranges: [0, NB) bubbles (drawn before the surface, seen through it),
    // [NB, N) spray / mist / drips (after it). The attributes are shared by the two geometries.
    const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), aS = new Float32Array(N), aA = new Float32Array(N), aK = new Float32Array(N);
    for (let i = 0; i < N; i++) pos[i * 3 + 1] = -99;
    const A = { position: new T.BufferAttribute(pos, 3), aV: new T.BufferAttribute(vel, 3), aS: new T.BufferAttribute(aS, 1), aA: new T.BufferAttribute(aA, 1), aK: new T.BufferAttribute(aK, 1) };
    const mk = (a, n) => { const g = new T.BufferGeometry(); for (const k in A) g.setAttribute(k, A[k]); g.setDrawRange(a, n); this._own.push(g); return g; };
    const geoB = mk(0, NB), geo = mk(NB, N - NB);
    const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false,
      uniforms: { uScale: { value: 600 }, uRes: { value: new T.Vector2(1280, 720) }, uShut: { value: 0.022 }, uWY: { value: this.WY },
        uCol: { value: new T.Color(0.72, 0.86, 0.9) }, uSky: { value: new T.Color(0.95, 0.97, 1.0) }, uDeep: { value: new T.Color(0.05, 0.32, 0.36) }, uGain: { value: 2.2 } },
      // drops are drawn as motion-blurred streaks: the sprite stretches along the screen-space velocity over the shutter
      vertexShader: `attribute float aS; attribute float aA; attribute float aK; attribute vec3 aV; uniform float uScale; uniform vec2 uRes; uniform float uShut; uniform float uWY;
        varying float vA; varying float vK; varying vec2 vDir; varying float vR; varying float vDep;
        void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vec4 mv = viewMatrix * wp; gl_Position = projectionMatrix * mv;
          float s = clamp(aS * uScale / max(0.1, -mv.z), 0.0, 300.0); vDir = vec2(1.0, 0.0); vR = 1.0;
          if ((aK < 0.5 || aK > 2.5) && gl_Position.w > 0.1) {
            vec4 p2 = projectionMatrix * (viewMatrix * vec4(wp.xyz + aV * uShut, 1.0));
            vec2 d = (p2.xy / max(p2.w, 0.05) - gl_Position.xy / gl_Position.w) * uRes * 0.5; float L = length(d);
            if (L > 0.75) { vDir = d / L; float ps = min(s + L, 300.0); vR = max(s / ps, 0.04); s = ps; } }
          gl_PointSize = s; vA = aA; vK = aK; vDep = uWY - wp.y; }`,
      fragmentShader: `varying float vA; varying float vK; varying vec2 vDir; varying float vR; varying float vDep; uniform vec3 uCol; uniform vec3 uSky; uniform vec3 uDeep; uniform float uGain;
        void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; q.y = -q.y; float al = dot(q, vDir), ac = dot(q, vec2(-vDir.y, vDir.x)) / vR; float r = al * al + ac * ac;
          if (r > 1.0 || vA < 0.003) discard; float a; vec3 c; vec2 h = q - vec2(-0.32, 0.36) * vR;
          if (vK < 0.5) { a = smoothstep(1.0, 0.35, r) * mix(0.55, 1.0, vR); c = mix(uCol, uSky, 0.6 + 0.4 * r) + vec3(0.35) * smoothstep(0.16, 0.0, dot(h, h)) * vR; }
          else if (vK < 1.5) { // bubble: a bright rim and a hot spot; deeper ones fade into the water colour
            a = smoothstep(1.0, 0.82, r) * (0.25 + 0.75 * smoothstep(0.35, 0.92, r)); c = uSky * 1.05 + vec3(0.4) * smoothstep(0.1, 0.0, dot(h, h));
            float f = exp(-max(vDep, 0.0) * 0.75); c = mix(uDeep, c, f); a *= 0.35 + 0.65 * f; }
          else if (vK < 2.5) { a = (1.0 - r) * (1.0 - r) * 0.5; c = uSky; }
          else { a = smoothstep(1.0, 0.3, r) * mix(0.6, 1.0, vR); c = mix(uCol, uSky, 0.6) + vec3(0.3) * smoothstep(0.2, 0.0, dot(h, h)); }
          gl_FragColor = vec4(c * (vK > 0.5 && vK < 1.5 ? mix(1.0, uGain, step(vDep, 0.0)) : uGain), a * vA); }` });
    this._own.push(mat);
    const pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 6; pts.userData.rlSkip = true; pts.userData.rlNoCast = true; this.root.add(pts);
    const ptsB = new T.Points(geoB, mat); ptsB.frustumCulled = false; ptsB.renderOrder = 2; ptsB.userData.rlSkip = true; ptsB.userData.rlNoCast = true; this.root.add(ptsB);
    // the crown sheet thrown up around the car: a lathe shell textured as fibrous, torn white water (jagged top, droplets
    // above it), lit bright like sunlit spray and more opaque at grazing angles
    const [cc, cx] = this.canvas(512, 256), R = this.rng(5), img = cx.createImageData(512, 256), D8 = img.data;
    const cut = new Float32Array(512); let cv = 0.3; for (let x = 0; x < 512; x++) { cv += (R() - 0.5) * 0.18; cv = Math.max(0.05, Math.min(0.55, cv)); cut[x] = cv + (R() < 0.08 ? R() * 0.3 : 0); }
    const fib = new Float32Array(512); for (let x = 0; x < 512; x++) fib[x] = 0.45 + 0.55 * Math.pow(R(), 0.6);
    for (let x = 1; x < 511; x++) fib[x] = (fib[x - 1] + fib[x] * 2 + fib[x + 1]) / 4;
    for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) {
      const v = y / 255, top = cut[x]; // v 0 = top edge
      let a = v < top ? 0 : Math.min(1, (v - top) / 0.12) * fib[x] * (0.55 + 0.45 * v);
      a *= 0.75 + 0.25 * Math.sin(y * 0.21 + x * 0.05 + fib[x] * 9);
      const q = (y * 512 + x) * 4; D8[q] = D8[q + 1] = D8[q + 2] = 255; D8[q + 3] = Math.max(0, Math.min(255, a * 255));
    }
    cx.putImageData(img, 0, 0);
    for (let k = 0; k < 260; k++) { const x = R() * 512, y = cut[Math.floor(x)] * 255 - R() * 70; cx.fillStyle = 'rgba(255,255,255,' + (0.5 + R() * 0.5) + ')'; cx.beginPath(); cx.arc(x, y, 0.8 + R() * 2.2, 0, 6.3); cx.fill(); }
    const ct = this.ctex(cc, false, true); ct.wrapT = T.ClampToEdgeWrapping;
    const cm = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide,
      uniforms: { map: { value: ct }, opacity: { value: 0 }, uGain: { value: 2.2 }, uOff: { value: 0 } },
      vertexShader: `varying vec2 vUv; varying float vF; void main() { vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(modelMatrix) * normal);
        vF = 1.0 - abs(dot(n, normalize(cameraPosition - wp.xyz))); gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `uniform sampler2D map; uniform float opacity; uniform float uGain; uniform float uOff; varying vec2 vUv; varying float vF;
        void main() { float a = texture2D(map, vec2(vUv.x * 2.0, 1.0 - vUv.y + uOff)).a * opacity * (0.45 + 0.55 * vF); if (a < 0.01) discard;
          gl_FragColor = vec4(vec3(0.93, 0.97, 1.0) * uGain * (0.75 + 0.35 * vF), a); }` });
    this._own.push(cm);
    const lg = new T.LatheGeometry([new T.Vector2(1.0, 0), new T.Vector2(1.06, 0.25), new T.Vector2(1.16, 0.5), new T.Vector2(1.32, 0.78), new T.Vector2(1.55, 1.0)], 40); this._own.push(lg);
    const crown = new T.Mesh(lg, cm); crown.visible = false; crown.renderOrder = 5; crown.userData.rlSkip = true; this.root.add(crown);
    this.fx = { N, NB, A, pos, vel, life: new Float32Array(N), max: new Float32Array(N), aS, aA, aK, geo, mat, pts, ptsB, next: NB, nextB: 0, live: 0, crown, cm, ct: 0, cx: 0, cz: 0 };
    this.wetInit();
    return this.fx;
  },
  emit(kind, x, y, z, vx, vy, vz, size, life) {
    const F = this.fx || this.fxInit(), bub = kind === 1, a = bub ? 0 : F.NB, n = bub ? F.NB : F.N - F.NB; let j = (bub ? F.nextB : F.next) - a, tries = 0;
    while (F.life[a + j] > 0 && tries < n) { j = (j + 1) % n; tries++; }
    const i = a + j; if (bub) F.nextB = a + (j + 1) % n; else F.next = a + (j + 1) % n; const k = i * 3;
    F.pos[k] = x; F.pos[k + 1] = y; F.pos[k + 2] = z; F.vel[k] = vx; F.vel[k + 1] = vy; F.vel[k + 2] = vz; F.aS[i] = size; F.aK[i] = kind; F.life[i] = life; F.max[i] = life; F.aA[i] = 1;
  },
  // big = 1 for the car (crater + crown + spray + mist), small values for a person
  splash(x, z, vx, big) {
    const F = this.fx || this.fxInit(), W = this.WY, R = Math.random, n = Math.round(F.N * 0.62 * Math.min(1, big));
    for (let k = 0; k < n; k++) {
      const a = R() * 6.283, el = big >= 1 ? 1 : 0.25, rx = (2.3 * el + 0.2) * (0.8 + R() * 0.3), rz = (1.25 * el + 0.2) * (0.8 + R() * 0.3), ca = Math.cos(a), sa = Math.sin(a);
      const col = R() < 0.18 * big, up = col ? 8 + R() * 6 : (2.5 + R() * 8.5) * (0.4 + 0.6 * big), out = col ? 0.6 : 1.2 + R() * 5 * big;
      const sz = 0.011 + R() * R() * R() * 0.07; this.emit(0, x + ca * rx, W + 0.05, z + sa * rz, ca * out + vx * (0.12 + R() * 0.2), up, sa * out * 0.85, sz * (0.6 + 0.4 * Math.min(1, big)), 2.5);
    }
    if (big >= 1) {
      for (let k = 0; k < 18; k++) { const a = R() * 6.283; this.emit(2, x + Math.cos(a) * 2.2, W + 0.8 + R() * 2.2, z + Math.sin(a) * 1.3, Math.cos(a) * (1.2 + R() * 1.5), 0.8 + R() * 1.2, Math.sin(a) * (1.2 + R() * 1.5), 0.9 + R() * 1.4, 1.4 + R() * 1.2); }
      F.ct = 0.001; F.cx = x; F.cz = z; F.crown.visible = true;
    }
  },
  bubble(x, y, z, s) { const r = Math.random(); this.emit(1, x, y, z, (Math.random() - 0.5) * 0.2, 0.25 + Math.random() * 0.3, (Math.random() - 0.5) * 0.2, (0.008 + r * r * 0.03) * (s || 1), 7); },
  bubbleAt(car, n) {
    n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); if (!n) return; const v = this._bv || (this._bv = new this.T.Vector3());
    for (let k = 0; k < n; k++) { v.set((Math.random() - 0.5) * 1.6, 0.6 + Math.random() * 0.5, (Math.random() - 0.5) * 2.6); car.rig.group.localToWorld(v); if (v.y < this.WY - 0.05) this.bubble(v.x, v.y, v.z, 1 + Math.random()); }
  },
  updateFx(dt) {
    const F = this.fx; if (!F) return; const H = this.H, W = this.WY, D = this.DECK, P = this.POOL;
    const U = F.mat.uniforms; U.uScale.value = (H.H || 720) / (2 * Math.tan(H.camera.fov * Math.PI / 360)); U.uRes.value.set(H.W || 1280, H.H || 720);
    U.uShut.value = 0.022 * Math.max(0.15, H.timeScale || 1); // the shutter follows the slow motion
    F.ptsB.renderOrder = this._under ? 7 : 2;
    const day = 1 - (this.dark || 0) * 0.8; U.uSky.value.setRGB(0.95, 0.97, 1); U.uCol.value.setRGB(0.7, 0.85, 0.9); U.uGain.value = 0.35 + 1.9 * day;
    let live = 0; const pos = F.pos, vel = F.vel;
    for (let i = 0; i < F.N; i++) {
      if (F.life[i] <= 0) continue; const k = i * 3, kind = F.aK[i];
      F.life[i] -= dt; if (F.life[i] <= 0) { pos[k + 1] = -99; F.aA[i] = 0; continue; } live++;
      if (kind === 1) { // bubble: buoyant, wobbling, bursts at the surface
        vel[k + 1] = Math.min(1.1, vel[k + 1] + 1.6 * dt); pos[k] += (vel[k] + Math.sin(F.life[i] * 9 + i) * 0.12) * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += (vel[k + 2] + Math.cos(F.life[i] * 7 + i) * 0.12) * dt;
        const top = W - 0.03 + this.heightAt(pos[k], pos[k + 2]); if (pos[k + 1] > top) { F.life[i] = 0; pos[k + 1] = -99; F.aA[i] = 0; if (F.aS[i] > 0.06 || Math.random() < 0.3) this.poke(pos[k], pos[k + 2], 0.006, 0.35, 0.12); continue; }
        F.aS[i] += dt * 0.006; F.aA[i] = Math.min(1, F.life[i] * 2) * 0.85;
      } else if (kind === 2) { // mist: drifts, swells, fades
        vel[k] *= 1 - dt * 0.8; vel[k + 1] = vel[k + 1] * (1 - dt * 0.9) - 0.2 * dt; vel[k + 2] *= 1 - dt * 0.8; pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
        F.aS[i] += dt * 1.6; F.aA[i] = Math.min(1, (F.max[i] - F.life[i]) * 5) * Math.pow(Math.max(0, F.life[i] / F.max[i]), 1.5) * 0.2;
      } else { // spray / drips: ballistic with drag; they land on the water (rings) or the deck (wet marks)
        vel[k + 1] -= 9.81 * dt; const dr = 1 - dt * (kind === 3 ? 0.1 : 0.35); vel[k] *= dr; vel[k + 2] *= dr;
        pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
        const x = pos[k], y = pos[k + 1], z = pos[k + 2], inP = x > P.x0 && x < P.x1 && z > P.z0 && z < P.z1;
        if (inP && y < W && vel[k + 1] < 0) { F.life[i] = 0; pos[k + 1] = -99; F.aA[i] = 0; if (Math.random() < 0.22) this.poke(x, z, -0.01 - F.aS[i] * 0.08, 0.35, 0.15); continue; }
        const gy = inP ? -9 : (this.inClub(x, z) ? (this.hY(x, z) || 0) : 0.05);
        if (y < gy && vel[k + 1] < 0) { F.life[i] = 0; pos[k + 1] = -99; F.aA[i] = 0; if (Math.random() < 0.5) this.wetMark(x, z, kind === 3 ? 0.035 : 0.05 + F.aS[i] * 1.2, kind === 3 ? 0.25 : 0.35); continue; }
        F.aA[i] = Math.min(1, F.life[i] * 3);
      }
    }
    F.live = live; for (const k in F.A) F.A[k].needsUpdate = true;
    // the crown: up fast, hangs, collapses back into the pool
    if (F.ct > 0) {
      F.ct += dt; const t = F.ct, up = Math.min(1, t / 0.32), hgt = (t < 0.75 ? 3.2 * (1 - Math.pow(1 - up, 2)) : 3.2 * Math.max(0, 1 - (t - 0.75) / 0.9)) + 0.05, rad = 1.0 + 0.9 * Math.min(1, t / 0.9);
      F.crown.position.set(F.cx, W - 0.15, F.cz); F.crown.scale.set(1.75 * rad, hgt, 1.05 * rad); F.cm.uniforms.opacity.value = Math.max(0, Math.min(0.95, (1.7 - t) / 0.9)); F.cm.uniforms.uOff.value = Math.max(0, t - 0.6) * 0.25; F.cm.uniforms.uGain.value = U.uGain.value;
      if (t < 0.75) { // the rim tears into droplets as it climbs
        const rimR = 1.55 * rad, ny = Math.round(260 * dt * (this.q === 'low' ? 0.4 : 1)), R = Math.random;
        for (let k = 0; k < ny; k++) { const a = R() * 6.283, ca = Math.cos(a), sa = Math.sin(a), ry = W - 0.15 + hgt;
          this.emit(0, F.cx + ca * rimR * 1.75, ry, F.cz + sa * rimR * 1.05, ca * (1.2 + R() * 2.4), 1.5 + R() * 4.5 * (1 - t), sa * (0.8 + R() * 1.6), 0.012 + R() * R() * 0.04, 2); }
      }
      if (t > 1.75) { F.ct = 0; F.crown.visible = false; }
    }
    this.wetDry(dt);
  },

  /* ---------- the wet deck: a multiply decal over the travertine (spray landing, wet footprints, slow drying) ---------- */
  wetInit() {
    if (this.wetC) return; const T = this.T, x0 = 304.6, x1 = 334, z0 = 150.6, z1 = 181.6, [c, x] = this.canvas(512, 512);
    x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512);
    const tx = new T.CanvasTexture(c); tx.encoding = T.LinearEncoding; this._own.push(tx);
    const m = new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, blending: T.MultiplyBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); this._own.push(m);
    const g = new T.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); this._own.push(g);
    const pl = new T.Mesh(g, m); pl.position.set((x0 + x1) / 2, this.DECK + 0.004, (z0 + z1) / 2); pl.renderOrder = 2; pl.userData.rlSkip = true; this.root.add(pl);
    this.wetC = { c, x, tx, x0, x1, z0, z1, dirty: 0, dry: 0, acc: 0 };
  },
  wetMark(x, z, r, a, h, foot) {
    const W = this.wetC; if (!W || x < W.x0 || x > W.x1 || z < W.z0 || z > W.z1 || this.inPool(x, z, -0.3)) return;
    const px = (x - W.x0) / (W.x1 - W.x0) * 512, pz = (z - W.z0) / (W.z1 - W.z0) * 512, s = 512 / (W.x1 - W.x0), g = W.x;
    g.save(); g.translate(px, pz); g.fillStyle = 'rgba(128,130,134,' + a + ')';
    if (foot) { g.rotate(-h); g.beginPath(); g.ellipse(0, 0.03 * s, 0.045 * s, 0.075 * s, 0, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(0, -0.08 * s, 0.035 * s, 0.05 * s, 0, 0, 6.3); g.fill(); }
    else { g.beginPath(); g.arc(0, 0, Math.max(0.8, r * s), 0, 6.3); g.fill(); }
    g.restore(); W.dirty = 1;
  },
  wetDry(dt) {
    const W = this.wetC; if (!W) return; W.acc += dt; W.dry += dt;
    if (W.dry > 2.5) { W.dry = 0; W.x.fillStyle = 'rgba(255,255,255,0.03)'; W.x.fillRect(0, 0, 512, 512); W.dirty = 1; }
    if (W.dirty && W.acc > 0.1) { W.acc = 0; W.dirty = 0; W.tx.needsUpdate = true; }
  },
});

/* =================================================================== swimming (HPool.swim): wade, tread, breaststroke, climb out */
Object.assign(HPool, {
  onSteps(x, z) { return x < this.POOL.x0 + 2.4 && z > 159.5 && z < 168.5; },
  patchWalk(on) {
    const H = this.H; if (!H) return;
    if (on && !this._walk) { this._walk = H.walk; const P = this; H.walk = function (dt) { return P.walk(dt); }; }
    else if (!on && this._walk) { H.walk = this._walk; this._walk = null; }
  },
  walk(dt) {
    const H = this.H, p = H.player, S = this.swim;
    if (!this.active || !p || this.phase === 'caught' || this.phase === 'done') { if (this.phase === 'caught' || this.phase === 'done') { p.vx = p.vz = 0; return; } return this._walk.call(H, dt); }
    if (this.dressT > 0) return this.dressStep(dt);
    if (S.climbing) return this.climbStep(dt);
    if (S.on || this.inPool(p.x, p.z, 0.02)) return this.swimStep(dt);
    const px = p.x, pz = p.z; this._walk.call(H, dt);
    // the deck is not as quick in a robe
    if (this.disguised && Math.hypot(p.vx, p.vz) > 5.5) { /* a robe runs, but it shows (the search reads it) */ }
    if (this.inPool(p.x, p.z, 0.02)) { if (this.onSteps(p.x, p.z)) S.on = true; else this.fallIn(px, pz); }
    this.pushGuests(p);
    this.afterWalk(dt);
  },
  pushGuests(p) {
    for (const G of this.crowd || []) { if (G.onFloat || G.y < this.WY) continue; const dx = p.x - G.x, dz = p.z - G.z, d = Math.hypot(dx, dz); if (d < 0.58 && d > 1e-3) { p.x += dx / d * (0.58 - d); p.z += dz / d * (0.58 - d); } }
  },
  fallIn(px, pz) {
    const p = this.H.player, S = this.swim; S.on = true; S.fall = 0.45; S.prone = 0.2;
    this.poke(p.x, p.z, -0.12, 0.9, 0.7); this.splash(p.x, p.z, p.vx, 0.18); this.sfx('splash', null, { intensity: 0.5 }); p.vx *= 0.4; p.vz *= 0.4; this.wetK = 1;
  },
  swimStep(dt) {
    const H = this.H, p = H.player, S = this.swim, P = this.POOL, cam = H.cam, rig = p.rig, W = this.WY;
    S.on = true; S.t = (S.t || 0) + dt; this.wetK = 1;
    const fy = this.floorY(p.x, p.z), depth = W - fy; S.depth = depth; S.wading = depth < 1.25;
    const mv = H.moveInput(), run = mv.mag > 0.05 && (H.key('ShiftLeft', 'ShiftRight') || (mv.mag > 0.92 && !mv.keys));
    const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), rx = -Math.cos(cam.yaw), rz = Math.sin(cam.yaw);
    const dx = fx * -mv.y + rx * mv.x, dz = fz * -mv.y + rz * mv.x, inMag = Math.min(1, mv.mag * 1.15);
    // breaststroke: the speed pulses with the kick; wading: a slow push through the water
    S.cyc = S.cyc || 0; const per = run ? 1.0 : 1.35; if (!S.wading && inMag > 0.1) S.cyc = (S.cyc + dt / per) % 1;
    const u = S.cyc, surge = u > 0.64 && u < 0.98 ? 1.45 - (u - 0.64) * 1.6 : 0.62;
    const top = S.wading ? (run ? 1.75 : 1.15) : (run ? 2.25 : 1.5) * surge;
    p.vx = HX.damp(p.vx, dx * top * inMag, S.wading ? 5 : 2.4, dt); p.vz = HX.damp(p.vz, dz * top * inMag, S.wading ? 5 : 2.4, dt);
    p.x += p.vx * dt; p.z += p.vz * dt;
    // walls (the steps at the west end are an exit)
    const m = 0.42, steps = this.onSteps(p.x, p.z) || (p.x < P.x0 + 2.6 && p.z > 159.7 && p.z < 168.3);
    let n = null;
    if (p.x < P.x0 + m && !steps) { p.x = P.x0 + m; n = [-1, 0]; } if (p.x > P.x1 - m) { p.x = P.x1 - m; n = [1, 0]; }
    if (p.z < P.z0 + m) { p.z = P.z0 + m; n = [0, -1]; } if (p.z > P.z1 - m) { p.z = P.z1 - m; n = [0, 1]; }
    if (steps && p.x < P.x0 - 0.15) { S.on = false; S.wading = false; p.x = P.x0 - 0.2; this.climbed = true; this.tClimb = this.t; this.sfx('splash', null, { intensity: 0.2 }); this.objective(); return this.afterWalk(dt); }
    // pushing into an edge (or E next to one) climbs out
    const near = this.edgeNear(p.x, p.z, 0.75);
    if (n && inMag > 0.3 && dx * n[0] + dz * n[1] > 0.6) S.push = (S.push || 0) + dt; else S.push = 0;
    if (near && !steps) HHud.prompt(Input.touchMode ? '⤴' : 'E', t('pl_climb')); else if (!HMission.promptBusy) HHud.prompt();
    if (near && !steps && (S.push > 0.35 || H.actionPressed())) return this.startClimb(near);
    // the body
    const spd = Math.hypot(p.vx, p.vz); if (spd > 0.2) p.h += HX.wrapAngle(Math.atan2(p.vx, p.vz) - p.h) * Math.min(1, dt * (S.wading ? 8 : 3.5));
    if (S.fall > 0) S.fall -= dt;
    if (S.wading) {
      p.at = (p.at || 0) + dt * Math.max(0.3, spd / 1.2); rig.setPose(spd > 0.25 ? 'walk' : 'idle', p.at, spd > 0.25 ? HX.clamp(spd / 2.2, 0.25, 0.6) : 1);
      rig.group.position.set(p.x, fy, p.z); rig.group.rotation.y = p.h; S.prone = 0;
      if (spd > 0.4) { S.rp = (S.rp || 0) + dt; if (S.rp > 0.3) { S.rp = 0; this.poke(p.x + Math.sin(p.h) * 0.4, p.z + Math.cos(p.h) * 0.4, 0.025, 0.55, 0.12); } }
    } else {
      const wallAhead = !this.inPool(p.x + Math.sin(p.h) * 1.25, p.z + Math.cos(p.h) * 1.25, 0.05) && !steps; // head up before the wall
      S.prone = HX.damp(S.prone || 0, spd > 0.35 && inMag > 0.1 && !wallAhead ? 1 : 0, wallAhead ? 5 : 3, dt);
      const hips = this.swimPose(rig, S.t, S.prone, u, false), bob = 0.035 * Math.sin(S.t * 2.1) * (1 - S.prone) + (u > 0.3 && u < 0.55 ? 0.05 * Math.sin((u - 0.3) / 0.25 * Math.PI) : 0) * S.prone;
      const fallY = S.fall > 0 ? -0.5 * (S.fall / 0.45) : 0;
      rig.group.position.set(p.x, W - 1.9 + hips + bob + fallY + this.heightAt(p.x, p.z) * 0.8, p.z); rig.group.rotation.y = p.h; // hips sit 0.95 above the rig origin
      S.rp = (S.rp || 0) + dt; if (S.rp > (S.prone > 0.5 ? 0.45 : 0.7)) { S.rp = 0; this.poke(p.x + Math.sin(p.h) * 0.5, p.z + Math.cos(p.h) * 0.5, S.prone > 0.5 ? 0.04 : 0.012, 0.6, S.prone > 0.5 ? 0.18 : 0.05); if (S.prone > 0.5) this.sfx('swimStroke', null, { intensity: 0.4 }); }
    }
    if (rig.setWet && rig.wet < 1) rig.setWet(1);
    if (rig.shadow) rig.shadow.visible = false;
  },
  // the edge nearest (x, z) within r (not the steps): { x, z, nx, nz } with n pointing out of the pool
  edgeNear(x, z, r) {
    const P = this.POOL, c = [[x - P.x0, -1, 0], [P.x1 - x, 1, 0], [z - P.z0, 0, -1], [P.z1 - z, 0, 1]].sort((a, b) => a[0] - b[0])[0];
    if (c[0] > r) return null; const ex = c[1] ? (c[1] < 0 ? P.x0 : P.x1) : x, ez = c[2] ? (c[2] < 0 ? P.z0 : P.z1) : z;
    return { x: ex, z: ez, nx: c[1], nz: c[2] };
  },
  // pose the rig for the water; returns the hips' height above (WY - 0.95) for the caller. prone 0 = treading .. 1 = flat
  swimPose(rig, t, prone, u, rising) {
    rig.setPose('float', t, 0.12);
    const B = rig.bones, a = HX.lerp(rising ? 0.3 : 0.16, 1.32, prone), s01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
    B[0].rotation.set(a, 0, 0); B[0].position.set(0, 0.95 - 0.95 * Math.cos(a), -0.95 * Math.sin(a));
    // breaststroke cycle u: glide, pull (out + down), in-sweep, shoot forward; whip kick after the arms
    let ax, az, fx, tx, tz, sx, head, sp;
    if (u < 0.08) { ax = -2.95; az = 0.12; fx = -0.05; }
    else if (u < 0.42) { const s = (u - 0.08) / 0.34; ax = -2.95 + 1.15 * s; az = 0.12 + 1.0 * Math.sin(s * Math.PI / 2); fx = -1.0 * Math.sin(s * Math.PI); }
    else if (u < 0.52) { const s = (u - 0.42) / 0.1; ax = -1.8 + 0.2 * s; az = 1.12 - 0.67 * s; fx = -1.7 * s01(s); }
    else if (u < 0.66) { const s = s01((u - 0.52) / 0.14); ax = -1.6 - 1.35 * s; az = 0.45 - 0.33 * s; fx = -1.7 + 1.65 * s; }
    else { ax = -2.95; az = 0.12; fx = -0.05; }
    if (u < 0.4 || u > 0.78) { tx = 0.05; tz = 0.04; sx = 0.05; }
    else if (u < 0.62) { const s = s01((u - 0.4) / 0.22); tx = 0.05 - 0.6 * s; tz = 0.04 + 0.24 * s; sx = 0.05 + 1.85 * s; }
    else { const s = s01((u - 0.62) / 0.16); tx = -0.55 + 0.6 * s; tz = 0.28 + 0.25 * Math.sin(s * Math.PI) - 0.24 * s; sx = 1.9 * (1 - s) + 0.05 * s; }
    const br = u > 0.28 && u < 0.58 ? Math.sin((u - 0.28) / 0.3 * Math.PI) : 0; head = -0.45 - 0.55 * br; sp = -0.22 * br;
    // treading water: sculling hands, an eggbeater kick
    const w = t * 3.4, ta = { ax: -0.62, fx: -1.3 + 0.3 * Math.sin(w), tx: -0.75, sx0: 1.15 };
    for (let sd = -1; sd <= 1; sd += 2) {
      const ua = sd > 0 ? 4 : 6, th = sd > 0 ? 8 : 10, ph = sd > 0 ? 0 : Math.PI;
      const tAz = 0.72 + 0.2 * Math.sin(w + ph), tSx = ta.sx0 + 0.35 * Math.sin(t * 3.9 + ph);
      B[ua].rotation.set(HX.lerp(ta.ax, ax, prone), 0, sd * HX.lerp(tAz, az, prone)); B[ua + 1].rotation.set(HX.lerp(ta.fx, fx, prone), 0, 0);
      B[th].rotation.set(HX.lerp(ta.tx, tx, prone), 0, sd * HX.lerp(0.35, tz, prone)); B[th + 1].rotation.set(HX.lerp(tSx, sx, prone), 0, 0);
    }
    B[2].rotation.set(HX.lerp(0.05, sp, prone), 0, 0); B[3].rotation.set(HX.lerp(-0.05, head, prone), 0.15 * Math.sin(t * 0.7) * (1 - prone), 0);
    return HX.lerp(-0.62, -0.3, prone) + 0.95 + 0.05 * br * prone;
  },
  startClimb(e) {
    const p = this.H.player, S = this.swim; HHud.prompt();
    S.climbing = { t: 0, e, x0: p.x, z0: p.z, y0: p.rig.group.position.y, h: Math.atan2(e.nx, e.nz) };
    p.vx = p.vz = 0; this.sfx('splash', null, { intensity: 0.3 }); this.poke(p.x, p.z, 0.05, 0.8, 0.4);
  },
  climbStep(dt) {
    const p = this.H.player, S = this.swim, C = S.climbing, rig = p.rig, e = C.e, W = this.WY, D = this.DECK; C.t += dt;
    const t = C.t, s01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x), B = rig.bones;
    p.h += HX.wrapAngle(C.h - p.h) * Math.min(1, dt * 10);
    const pt = (k) => ({ x: e.nx ? e.x + e.nx * k : C.x0, z: e.nz ? e.z + e.nz * k : C.z0 });
    let q, gy;
    if (t < 0.45) { // reach for the coping
      const k = s01(t / 0.45); q = pt(HX.lerp(-0.42, -0.34, k)); rig.setPose('float', t, 0.1);
      B[0].rotation.set(0.12, 0, 0); for (const sd of [-1, 1]) { const ua = sd > 0 ? 4 : 6; B[ua].rotation.set(HX.lerp(-0.6, -2.6, k), 0, sd * 0.35); B[ua + 1].rotation.set(-0.35, 0, 0); }
      gy = HX.lerp(C.y0, W - 0.35 - 0.95 + 0.2 * k, k);
    } else if (t < 1.0) { // press up on straight arms, hips to the deck
      const k = s01((t - 0.45) / 0.55); q = pt(HX.lerp(-0.34, -0.12, k)); rig.setPose('float', t, 0.05);
      B[0].rotation.set(0.12 + 0.25 * k, 0, 0); B[2].rotation.set(0.45 * k, 0, 0); B[3].rotation.set(-0.2, 0, 0);
      for (const sd of [-1, 1]) { const ua = sd > 0 ? 4 : 6, th = sd > 0 ? 8 : 10; B[ua].rotation.set(HX.lerp(-2.6, -0.35, k), 0, sd * HX.lerp(0.35, 0.2, k)); B[ua + 1].rotation.set(HX.lerp(-0.35, 0, k), 0, 0); B[th].rotation.set(-0.2 * k, 0, 0); B[th + 1].rotation.set(0.5 * k, 0, 0); }
      gy = HX.lerp(W - 0.35 - 0.95 + 0.2, D + 0.25 - 0.95, k);
      if (!C.dr && t > 0.7) { C.dr = 1; this.splash(q.x, q.z, 0, 0.1); this.sfx('splash', null, { intensity: 0.25 }); }
    } else if (t < 1.4) { // a knee onto the deck
      const k = s01((t - 1.0) / 0.4); q = pt(HX.lerp(-0.12, 0.35, k)); rig.setPose('kneel', t, 1); gy = HX.lerp(D - 0.25, D, k);
    } else { // up
      const k = s01((t - 1.4) / 0.45); q = pt(HX.lerp(0.35, 0.62, k)); rig.setPose('idle', t, 1); gy = D;
    }
    p.x = q.x; p.z = q.z; rig.group.position.set(q.x, gy, q.z); rig.group.rotation.y = p.h;
    if (t > 0.7 && Math.random() < dt * 30) this.emit(3, q.x + (Math.random() - 0.5) * 0.5, gy + 0.8 + Math.random() * 0.6, q.z + (Math.random() - 0.5) * 0.5, 0, -0.5, 0, 0.02, 2);
    if (t >= 1.85) {
      S.climbing = null; S.on = false; S.wading = false; p.y = 0; p.vx = p.vz = 0; this.climbed = true; this.tClimb = this.t;
      if (rig.shadow) rig.shadow.visible = true; this.objective(); if (!this.disguised) this.say('pl_hoodie', '#ffd28a');
    }
  },
  // on the deck: drips from the clothes, wet footprints, the wet look drying off (faster under a towel robe)
  afterWalk(dt) {
    const p = this.H.player, rig = p.rig;
    if (this.wetK > 0.03) {
      const n = this.wetK * 34 * dt, pts = rig.dripPoints ? rig.dripPoints() : null, k = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
      for (let i = 0; i < k; i++) { const q = pts && pts.length ? pts[Math.floor(Math.random() * pts.length)] : { x: p.x + (Math.random() - 0.5) * 0.4, y: rig.group.position.y + 0.6 + Math.random() * 0.8, z: p.z + (Math.random() - 0.5) * 0.4 }; this.emit(3, q.x, q.y, q.z, p.vx * 0.5, -0.3, p.vz * 0.5, 0.018 + Math.random() * 0.012, 2); }
      const spd = Math.hypot(p.vx, p.vz); this._stride = (this._stride || 0) + spd * dt;
      if (this._stride > 0.66 && this.wetK > 0.08) { this._stride = 0; this._foot = -(this._foot || 1); const ox = Math.cos(p.h) * 0.11 * this._foot, oz = -Math.sin(p.h) * 0.11 * this._foot; this.wetMark(p.x + ox, p.z + oz, 0, Math.min(0.7, this.wetK * 0.9), p.h, true); }
    }
  },
  updateWet(dt) {
    const rig = this.H.player && this.H.player.rig; if (!rig) return;
    if (!this.swim.on) this.wetK = Math.max(0, this.wetK - dt / (this.disguised ? 25 : 90));
    if (rig.setWet && Math.abs((rig.wet || 0) - this.wetK) > 0.02) rig.setWet(this.wetK);
  },

  /* ---------- the towel cart: E = a white CORALINA robe + shades (the HD rig's hooks) ---------- */
  updateCart() {
    const p = this.H.player; if (!p || this.swim.on || this.swim.climbing || this.disguised || this.dressT > 0) return;
    const d = Math.hypot(p.x - this.cart.x, p.z - this.cart.z);
    if (d < 1.9) { HHud.prompt(Input.touchMode ? '🧺' : 'E', t('pl_cart')); this._cartP = 1; if (this.H.actionPressed()) { this.dressT = 1.1; this.dressDone = false; HHud.prompt(); this.sfx('robeRustle', 'whoosh'); } }
    else if (this._cartP) { this._cartP = 0; if (!HMission.promptBusy) HHud.prompt(); }
  },
  dressStep(dt) {
    const p = this.H.player, rig = p.rig; this.dressT -= dt; p.vx = p.vz = 0;
    p.h += HX.wrapAngle(Math.atan2(this.cart.x - p.x, this.cart.z - p.z) - p.h) * Math.min(1, dt * 8); rig.group.rotation.y = p.h;
    rig.setPose('idle', this.t, 1); if (rig.blendPose) rig.blendPose('pick', this.t, 0.6, Math.sin(Math.min(1, (1.1 - this.dressT) / 1.1) * Math.PI) * 0.8, 'upper');
    if (!this.dressDone && this.dressT < 0.55) {
      this.dressDone = true; this.disguised = true; this.wetK *= 0.35;
      if (rig.setOutfit) rig.setOutfit('robe'); if (rig.setShades) rig.setShades(true);
      this.say('pl_disguised', '#bff3d6'); this.objective();
    }
  },
  checkExit() {
    const p = this.H.player, E = this.exit; if (!p || this.exitDone || this.swim.on) return;
    if (p.x > E.x0 && p.x < E.x1 && p.z > E.z0 && p.z < E.z1) {
      this.exitDone = true; this.phase = 'done'; const chased = (this.cops || []).some(c => c.st === 'chase');
      const r = { disguised: this.disguised, spotted: this.everSpotted || false, chased, time: this.t - (this.tLand || 0), wet: this.wetK };
      HHud.prompt(); if (this.cb.onExit) { try { this.cb.onExit(r); } catch (e) { console.error(e); } } else this.say('pl_exit', '#bff3d6');
    }
  },

  /* ---------- the club camera: the stock orbit, aware of the raised deck and the water (never half-in the surface) ---------- */
  playCam(dt, c) {
    const H = this.H, cam = H.cam, p = H.player, m = H.mouse, S = this.swim; if (!p) return;
    const look = Input.stickVec ? Input.stickVec('aim', 10) : null; let manual = false;
    if (m.dx || m.dy) { cam.yaw -= m.dx * 0.0026; cam.pitch = HX.clamp(cam.pitch + m.dy * 0.0026 * 0.8, -0.3, 1.1); manual = true; }
    if (look && look.mag > 0) { cam.yaw -= look.x * 2.6 * dt; cam.pitch = HX.clamp(cam.pitch + look.y * 1.4 * dt, -0.3, 1.1); manual = true; }
    if (H.key('KeyQ')) { cam.yaw += 2.2 * dt; manual = true; } if (H.key('KeyR')) { cam.yaw -= 2.2 * dt; manual = true; }
    cam.manualT = manual ? 1.6 : Math.max(0, (cam.manualT || 0) - dt);
    const gp = p.rig.group.position, swimming = S.on && !S.wading && !S.climbing;
    const tx = p.x, tz = p.z, ty = swimming ? this.WY + 0.5 : S.climbing ? Math.max(this.WY + 0.6, gp.y + 1.3) : gp.y + 1.55, dist = swimming ? 4.8 : 4.4;
    const spd = Math.hypot(p.vx, p.vz);
    if (cam.manualT <= 0 && spd > 0.6 && (Input.touchMode || spd > 4 || swimming)) cam.yaw += HX.wrapAngle(p.h - cam.yaw) * (1 - Math.exp(-(swimming ? 0.8 : 1.1) * dt));
    cam.fov = HX.damp(cam.fov || 60, 60, 3, dt);
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    let cx = tx - Math.sin(cam.yaw) * cp * dist, cz = tz - Math.cos(cam.yaw) * cp * dist, cy = ty + sp * dist + 0.25;
    const hit = HX.raycast(tx, tz, cx, cz, cy - 0.5); if (hit < 1) { const k = Math.max(0.15, hit - 0.08 - 0.3 / dist); cx = tx + (cx - tx) * k; cz = tz + (cz - tz) * k; cy = HX.lerp(ty + 0.4, cy, k); }
    if (this.inPool(cx, cz, -0.4)) cy = Math.max(cy, this.WY + 0.4 + Math.max(0, this.heightAt(cx, cz)));
    else cy = Math.max(cy, (HX.groundY(cx, cz) || 0) + 0.45);
    const k = 1 - Math.exp(-14 * dt);
    if (Math.hypot(cam.x - cx, cam.z - cz) > 12) { cam.x = cx; cam.y = cy; cam.z = cz; } else { cam.x = HX.lerp(cam.x, cx, k); cam.y = HX.lerp(cam.y, cy, k); cam.z = HX.lerp(cam.z, cz, k); }
    cam.shake = Math.max(0, (cam.shake || 0) - dt * 1.8); const sh = cam.shake * cam.shake * 0.3;
    c.position.set(cam.x + (Math.random() - 0.5) * sh, cam.y + (Math.random() - 0.5) * sh, cam.z + (Math.random() - 0.5) * sh); c.fov = cam.fov; c.updateProjectionMatrix(); c.lookAt(tx, ty + 0.1, tz);
    if (HHud.setArrow) HHud.setArrow(-(HX.wrapAngle(p.h - cam.yaw)));
  },
  // under the surface: a tinted, muffled world (the shaders already absorb the light along the path)
  updateUnder() { const c = this.H.camera.position, u = this.inPool(c.x, c.z, 0.05) && c.y < this.WY + this.heightAt(c.x, c.z) - 0.01; if (u !== !!this._under) this.under(u); },
  under(on) {
    this._under = on; const el = this.$under; if (el) el.style.opacity = on ? 1 : 0;
    if (window.HAudio && HAudio.muffle) { try { HAudio.muffle(on ? 0.9 : 0, on ? 0.12 : 0.35); } catch (e) { /* */ } }
  },
});

/* =================================================================== the search: cops with sight cones + suspicion (house.js style, lighter) */
Object.assign(HPool, {
  ROUTES: {
    pool: [[303.8, 155.4], [329.8, 155.4], [329.8, 176.6], [304.2, 176.6]],
    party: [[295.2, 179.6], [313.4, 179.4], [316.2, 186.2], [316.2, 197.9], [303.6, 198.3], [294.9, 198.3], [294.9, 188.2]],
    pergola: [[296.0, 200.9], [317.6, 200.8], [331.8, 200.8], [331.8, 208.6], [317.2, 208.6], [309.6, 208.4], [296.2, 207.6]],
    guard: [[293.0, 205.0]],
  },
  startSearch() {
    if (this.phase !== 'swim') return; const H = this.H, n = this.cb.cops || (this.q === 'low' ? 3 : 4);
    this.phase = 'search'; this.tSearch = this.t; this.cops = []; this.cruisers = []; this._copCols = [];
    for (const [z, h] of [[157.6, Math.PI], [196.4, Math.PI]]) {
      try { const v = HVehicle.make('police', 284.6, z, h); v.sirenOn = true; if (v.rig.setLights) v.rig.setLights(true); this.cruisers.push(v);
        const b = HX.addBox(283.6, z - 2.4, 285.6, z + 2.4, 1.4, 'wall'); this._copCols.push(b); } catch (e) { console.warn(e); }
    }
    const roles = ['guard', 'pool', 'party', 'pergola'].slice(0, n), entry = { guard: [[288.6, 202.6], [290.2, 205.0]], def: [[292.2, 165], [300.6, 165]] };
    roles.forEach((role, i) => {
      const rig = HModels.person('cop', { seed: 40 + i }); this.root.add(rig.group);
      const G = role === 'guard', x = G ? 286.9 : 287.6 + (i % 2) * 0.6, z = G ? 199.2 : 162.5 + i * 1.1, c = { rig, role, x, z, y: 0, h: G ? 0.6 : Math.PI / 2, look: G ? 0.6 : Math.PI / 2, scan: 0, st: 'enter', path: (entry[role] || entry.def).slice(), route: this.ROUTES[role], ri: 0,
        wait: 0, sus: 0, alert: false, seenT: 99, lastX: 0, lastZ: 0, t: Math.random() * 5, at: 0, stuck: 0, det: 0, dx: 0, dz: 0, mk: null, cone: null, coneT: 0, said: 0 };
      c.cone = this.makeCone(); this.root.add(c.cone); c.mk = this.makeMarker(); this.cops.push(c);
    });
    this.playMusic(true); this.lookTarget = null;
    this.say('pl_megaphone', '#9fd0ff'); this.sfx('megaphone', 'horn'); setTimeout(() => { if (this.phase === 'search') this.say('pl_cops', '#ffd28a'); }, 1600);
    this.objective();
  },
  makeCone() {
    const T = this.T, N = 22, g = new T.BufferGeometry(), pos = new Float32Array((N + 2) * 3), col = new Float32Array((N + 2) * 3), idx = [];
    for (let i = 0; i <= N; i++) idx.push(0, i + 1, i + 2 > N + 1 ? N + 1 : i + 2); idx.length = N * 3;
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(idx);
    const m = this._coneMat || (this._coneMat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 }));
    if (this._own.indexOf(m) < 0) this._own.push(m); this._own.push(g);
    const mesh = new T.Mesh(g, m); mesh.renderOrder = 4; mesh.frustumCulled = false; mesh.userData.rlSkip = true; mesh.userData.N = N; return mesh;
  },
  // the fan on the floor, clipped by walls (rays), coloured by suspicion
  drawCone(c) {
    const m = c.cone, N = m.userData.N, P = m.geometry.attributes.position, C = m.geometry.attributes.color, R = c.alert ? 18 : 14, half = 0.72, y = (HX.groundY(c.x, c.z) || 0) + 0.04;
    const s = Math.min(1, c.sus), r0 = 0.26 + 0.9 * s, g0 = 0.24 + 0.1 * (1 - s), b0 = 0.18 * (1 - s), k = c.st === 'chase' ? 0.55 : 0.32;
    P.setXYZ(0, c.x, y, c.z); C.setXYZ(0, r0 * k, g0 * k, b0 * k);
    for (let i = 0; i <= N; i++) {
      const a = c.look - half + (2 * half) * i / N, ex = c.x + Math.sin(a) * R, ez = c.z + Math.cos(a) * R, f = Math.min(1, HX.raycast(c.x, c.z, ex, ez, 1.0));
      P.setXYZ(i + 1, c.x + Math.sin(a) * R * f, y, c.z + Math.cos(a) * R * f); const e = 0.05 * (1 - f * 0.6); C.setXYZ(i + 1, r0 * e, g0 * e, b0 * e);
    }
    P.needsUpdate = true; C.needsUpdate = true;
  },
  makeMarker() { const d = document.createElement('div'); d.className = 'pl-mk'; d.innerHTML = '<b>?</b>'; if (this.$ui) this.$ui.appendChild(d); return d; },
  // perception: the cone (range, angle, line of sight) or very close; how hard he is to read (robe, running, the crowd, the water)
  sees(c, p) {
    const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), R = c.alert ? 18 : 14;
    if (d > R) return 0; const ang = Math.abs(HX.wrapAngle(Math.atan2(dx, dz) - c.look)), inCone = ang < 0.72;
    if (!inCone && d > 2.4) return 0; if (HX.raycast(c.x, c.z, p.x, p.z, 1.0) < 0.999) return 0;
    const run = Math.hypot(p.vx, p.vz) > 5.2 && !this.swim.on;
    let k = this.disguised ? 0.15 + 0.4 * HX.clamp((4.5 - d) / 3.5, 0, 1) : 1;
    if (run) k *= this.disguised ? 4.2 : 1.7; if (this.swim.on) k *= 0.8; if (!inCone) k *= 0.35;
    let cover = 0; for (const G of this.crowd) if (Math.abs(G.x - p.x) < 2.2 && Math.abs(G.z - p.z) < 2.2 && G.y > this.WY) cover++;
    k *= cover >= 2 ? 0.5 : cover === 1 ? 0.75 : 1;
    return k * (0.35 + 0.65 * (1 - d / R));
  },
  updateCops(dt) {
    const H = this.H, p = H.player; if (!p || this.phase !== 'search') return;
    let anySee = false, anyChase = false;
    for (const c of this.cops) {
      c.t += dt; c.coneT -= dt;
      const v = this.sees(c, p);
      if (v > 0) { c.sus = Math.min(1.25, c.sus + dt * v / 1.05); c.lastX = p.x; c.lastZ = p.z; c.seenT = 0; anySee = true; }
      else { c.seenT += dt; c.sus = Math.max(0, c.sus - dt * (c.st === 'chase' ? 0.04 : 0.11)); }
      if (c.st !== 'chase' && c.sus >= 1) this.spot(c);
      else if ((c.st === 'patrol' || c.st === 'guard' || c.st === 'enter') && c.sus > 0.42) { c.st = 'investigate'; c.back = c.role === 'guard' ? 'guard' : 'patrol'; if (!c.said) { c.said = 1; this.say(['pl_cop1', 'pl_cop2', 'pl_cop3'][this.cops.indexOf(c) % 3], '#9fd0ff'); } }
      this.copMove(c, dt, p);
      if (c.st === 'chase') { anyChase = true; if (Math.hypot(p.x - c.x, p.z - c.z) < 1.05 && !this.swim.on) return this.caught(c); }
      if (c.coneT <= 0) { c.coneT = 0.08; this.drawCone(c); }
    }
    if (this.spotted) { this.chaseLost = anySee ? 0 : (this.chaseLost || 0) + dt; if (this.chaseLost > 6) this.lose(); }
    this.anyChase = anyChase;
  },
  copMove(c, dt, p) {
    const r = c.rig, D = this.DECK; let tx = c.x, tz = c.z, sp = 0, pose = 'idle';
    if (c.st === 'enter' || c.st === 'patrol') {
      const list = c.st === 'enter' ? c.path : c.route, q = list[c.st === 'enter' ? 0 : c.ri];
      if (c.wait > 0) { c.wait -= dt; c.scan = 0.75 * Math.sin(c.t * 1.1); if (c.q) { c.h += HX.wrapAngle(Math.atan2(c.q.x - c.x, c.q.z - c.z) - c.h) * Math.min(1, dt * 4); pose = 'talk'; } }
      else if (q) {
        tx = q[0]; tz = q[1]; sp = c.role === 'guard' && c.st === 'enter' ? 2.0 : 1.45; pose = 'walk'; c.scan = 0.3 * Math.sin(c.t * 0.7);
        if (Math.hypot(tx - c.x, tz - c.z) < 0.45) {
          if (c.st === 'enter') { c.path.shift(); if (!c.path.length) { c.st = c.role === 'guard' ? 'guard' : 'patrol'; c.ri = this.nearestNode(c.route, c.x, c.z); if (c.role === 'guard' && !this._exitSaid && !this.spotted) { this._exitSaid = true; this.say('pl_exitCop', '#ffd28a'); } } }
          else { c.ri = (c.ri + 1) % c.route.length; c.wait = 1.2 + Math.random() * 2.2; c.q = null;
            if (Math.random() < 0.45) { const G = this.crowd.filter(G => G.st === 'party' && G.y > this.WY && Math.hypot(G.x - c.x, G.z - c.z) < 3.6)[0]; if (G) { c.q = G; c.wait += 2; if (!G.base && G.act !== 'lounge') { G.h = Math.atan2(c.x - G.x, c.z - G.z); } } } }
        }
      }
    } else if (c.st === 'guard') {
      const q = c.route[0]; if (Math.hypot(q[0] - c.x, q[1] - c.z) > 0.4) { tx = q[0]; tz = q[1]; sp = 1.45; pose = 'walk'; } else { c.h += HX.wrapAngle(Math.PI / 2 - c.h) * Math.min(1, dt * 3); c.scan = 1.0 * Math.sin(c.t * 0.55); }
    } else if (c.st === 'investigate') {
      tx = c.lastX; tz = c.lastZ; sp = c.alert ? 3.2 : 1.9; pose = c.alert ? 'run' : 'walk'; c.scan = 0.4 * Math.sin(c.t * 1.6);
      if (Math.hypot(tx - c.x, tz - c.z) < 1.2) { sp = 0; pose = 'idle'; c.scan = 1.0 * Math.sin(c.t * 1.3); c.look2 = (c.look2 || 0) + dt; if (c.look2 > 3.5 && c.sus < 0.25) { c.look2 = 0; c.st = c.back || 'patrol'; c.ri = this.nearestNode(c.route, c.x, c.z); } }
    } else if (c.st === 'chase') {
      const see = c.seenT < 0.3; tx = see ? p.x : c.lastX; tz = see ? p.z : c.lastZ; sp = 6.3; pose = 'run'; c.scan = 0;
      if (this.swim.on) { const e = this.edgeNear(p.x, p.z, 30); if (e) { tx = e.x + e.nx * 0.8; tz = e.z + e.nz * 0.8; } }
      if (!see && Math.hypot(tx - c.x, tz - c.z) < 1.2) { sp = 0; pose = 'idle'; c.scan = 1.1 * Math.sin(c.t * 2); }
    }
    if (sp > 0) {
      const dx = tx - c.x, dz = tz - c.z, L = Math.hypot(dx, dz) || 1; let hx = dx / L, hz = dz / L;
      if (c.det > 0) { c.det -= dt; const a = c.detA; const cs = Math.cos(a), sn = Math.sin(a); const nx = hx * cs - hz * sn, nz = hx * sn + hz * cs; hx = nx; hz = nz; }
      let nx = c.x + hx * sp * dt, nz = c.z + hz * sp * dt; const rr = HX.resolveCircle(nx, nz, 0.33); nx = rr.x; nz = rr.z;
      if (this.inPool(nx, nz, -0.3)) { const P = this.POOL, ds = [[nx - (P.x0 - 0.3), P.x0 - 0.3, null], [(P.x1 + 0.3) - nx, P.x1 + 0.3, null], [nz - (P.z0 - 0.3), null, P.z0 - 0.3], [(P.z1 + 0.3) - nz, null, P.z1 + 0.3]].sort((a, b) => a[0] - b[0])[0]; if (ds[1] !== null) nx = ds[1]; else nz = ds[2]; }
      const moved = Math.hypot(nx - c.x, nz - c.z); if (moved < sp * dt * 0.3) { c.stuck += dt; if (c.stuck > 0.5) { c.stuck = 0; c.det = 0.9; c.detA = (Math.random() < 0.5 ? 1 : -1) * 1.2; } } else c.stuck = 0;
      c.x = nx; c.z = nz; c.h += HX.wrapAngle(Math.atan2(hx, hz) - c.h) * Math.min(1, dt * 7);
    }
    c.look = c.h + c.scan; c.at += dt * (sp > 0 ? sp / (pose === 'run' ? 7.6 : 4.2) : 1);
    if (pose === 'walk' || pose === 'run') r.setPose(pose, c.at, HX.clamp(sp / (pose === 'run' ? 7.6 : 4.2), 0.3, 1));
    else r.setPose(pose, c.t, pose === 'talk' ? 0.8 : 1);
    if (r.bones && r.bones[3]) r.bones[3].rotation.y += HX.clamp(c.scan, -1.1, 1.1) * 0.8;
    c.y = HX.groundY(c.x, c.z) || 0; r.group.position.set(c.x, c.y, c.z); r.group.rotation.y = c.h;
  },
  nearestNode(route, x, z) { let b = 0, bd = 1e9; route.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; b = i; } }); return b; },
  spot(c) {
    c.st = 'chase'; c.alert = true; this.chaseLost = 0;
    for (const o of this.cops) { o.alert = true; o.lastX = c.lastX; o.lastZ = c.lastZ; if (o !== c && o.st !== 'chase') { o.st = o.role === 'guard' && Math.hypot(o.x - c.lastX, o.z - c.lastZ) > 14 ? 'guard' : 'chase'; } }
    if (!this.spotted) { this.spotted = true; this.everSpotted = true; this.say('pl_spotted', '#ff7070'); this.sfx('star'); if (this.cb.onSpotted) { try { this.cb.onSpotted(); } catch (e) { console.error(e); } } }
  },
  lose() {
    this.spotted = false; this.chaseLost = 0; this.say('pl_lost', '#bff3d6');
    for (const c of this.cops) { if (c.st === 'chase') { c.st = 'investigate'; c.back = c.role === 'guard' ? 'guard' : 'patrol'; } c.sus = Math.min(c.sus, 0.6); }
  },
  caught(c) {
    this.phase = 'caught'; this.caughtF = true; const p = this.H.player; p.vx = p.vz = 0;
    c.rig.setPose('point', c.t, 1); this.sfx('busted', null, {}); HHud.prompt();
    if (this.cb.onCaught) { try { this.cb.onCaught(); } catch (e) { console.error(e); } } else if (HHud.banner) HHud.banner(t('pl_caught'), '', 'bad', 2.5);
  },
  dropCops() {
    for (const c of this.cops || []) { if (c.rig.group.parent) c.rig.group.parent.remove(c.rig.group); if (c.rig.mesh && c.rig.mesh.skeleton) c.rig.mesh.skeleton.dispose(); if (c.cone && c.cone.parent) c.cone.parent.remove(c.cone); if (c.mk) c.mk.remove(); }
    for (const v of this.cruisers || []) { try { HVehicle.remove(v); } catch (e) { /* */ } }
    if (this._copCols && this._copCols.length) { const s = new Set(this._copCols); HX.boxes = HX.boxes.filter(b => !s.has(b)); for (const [, a] of HX.cells) a.b = a.b.filter(b => !s.has(b)); }
    this.cops = []; this.cruisers = []; this._copCols = [];
  },

  /* ---------- HUD: markers over the cops, the disguise chip, the danger vignette, the objective ---------- */
  hud(on) {
    const root = document.getElementById('hhud') || document.body;
    if (on && !this.$ui) {
      if (!document.getElementById('pl-css')) { const st = document.createElement('style'); st.id = 'pl-css'; st.textContent = `
        #pl-ui { position:absolute; inset:0; pointer-events:none; overflow:hidden; }
        #pl-ui .pl-under { position:absolute; inset:0; opacity:0; transition:opacity .12s; background: radial-gradient(ellipse at 50% 18%, rgba(70,190,200,.05), rgba(4,48,60,.30) 60%, rgba(2,22,30,.62)); }
        #pl-ui .pl-vig { position:absolute; inset:0; opacity:0; transition:opacity .25s; background: radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(190,16,28,.42) 100%); }
        #pl-ui .pl-mk { position:absolute; width:34px; height:34px; margin:-17px 0 0 -17px; border-radius:50%; --k:0; --c:#ffd25e; background: conic-gradient(var(--c) calc(var(--k) * 360deg), rgba(8,12,18,.55) 0); display:flex; align-items:center; justify-content:center; opacity:0; transition: opacity .2s; }
        #pl-ui .pl-mk b { width:26px; height:26px; border-radius:50%; background: rgba(8,12,18,.88); color: var(--c); font: 800 17px/26px system-ui, sans-serif; text-align:center; }
        #pl-ui .pl-chip { position:absolute; top:14px; left:50%; transform:translateX(-50%); padding:7px 14px; border-radius:999px; background: rgba(8,12,18,.62); color:#eef4f7; font: 600 15px/1.2 system-ui, sans-serif; display:none; gap:8px; align-items:center; border:1px solid rgba(255,255,255,.12); white-space:nowrap; }
        #pl-ui .pl-chip i { width:10px; height:10px; border-radius:50%; background: var(--c, #ff6a5a); box-shadow: 0 0 10px var(--c, #ff6a5a); }
        #stage.compact #pl-ui .pl-chip { font-size:25px; top:10px; padding:10px 20px; } #stage.compact #pl-ui .pl-chip i { width:15px; height:15px; }`; document.head.appendChild(st); }
      const ui = document.createElement('div'); ui.id = 'pl-ui'; ui.innerHTML = '<div class="pl-under"></div><div class="pl-vig"></div><div class="pl-chip"><i></i><span></span></div>';
      root.insertBefore(ui, root.firstChild); this.$ui = ui; this.$under = ui.querySelector('.pl-under'); this.$vig = ui.querySelector('.pl-vig'); this.$chip = ui.querySelector('.pl-chip');
    } else if (!on && this.$ui) { this.$ui.remove(); this.$ui = null; this.$under = null; this.$vig = null; this.$chip = null; }
  },
  objective() {
    if (!window.HHud || !HHud.setObjective || !this.active) return; const out = this.climbed;
    HHud.setObjective(t('pl_objT'), [{ t: t('pl_obj1'), done: out, cur: !out }, { t: t('pl_obj2'), done: this.disguised, cur: out && !this.disguised }, { t: t('pl_obj3'), cur: out }]);
  },
  updateHud() {
    if (!this.$ui) return; const H = this.H, cam = H.camera, v = this._hv || (this._hv = new this.T.Vector3());
    let maxS = 0;
    for (const c of this.cops || []) {
      const s = Math.min(1, c.sus); maxS = Math.max(maxS, c.st === 'chase' ? 1 : s); const el = c.mk; if (!el) continue;
      v.set(c.x, c.y + 2.25, c.z).project(cam); const vis = v.z < 1 && (s > 0.05 || c.st === 'chase' || c.st === 'investigate');
      el.style.opacity = vis ? 1 : 0; if (!vis) continue;
      el.style.left = ((v.x * 0.5 + 0.5) * 100).toFixed(2) + '%'; el.style.top = ((-v.y * 0.5 + 0.5) * 100).toFixed(2) + '%';
      el.style.setProperty('--k', c.st === 'chase' ? 1 : s.toFixed(3)); el.style.setProperty('--c', c.st === 'chase' || s > 0.8 ? '#ff4d5e' : s > 0.42 ? '#ffb02e' : '#ffe08a');
      el.firstChild.textContent = c.st === 'chase' ? '!' : '?';
    }
    if (this.$vig) this.$vig.style.opacity = (HX.clamp((maxS - 0.35) / 0.65, 0, 1) * 0.9).toFixed(2);
    if (this.$chip) {
      const show = this.phase === 'search' || this.phase === 'swim'; this.$chip.style.display = show ? 'flex' : 'none';
      if (show) { const k = this.disguised ? 'pl_disguised' : 'pl_hoodie'; if (this._chipK !== k) { this._chipK = k; this.$chip.lastChild.textContent = t(k); this.$chip.style.setProperty('--c', this.disguised ? '#5de0a0' : '#ff6a5a'); } }
    }
  },
});
window.HPool = HPool;
