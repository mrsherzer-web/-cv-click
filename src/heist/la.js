/* HLA (window.HLA): chapter 3, mission 4 "LOS ANGELES" - the one coherent Los Angeles that is flown over and driven through
   (LA_SPEC.md, B6). three.js r128 (Heist.T), no imports: everything is procedural (canvas textures, geometry in code) on
   top of HLAKit (look, fx, props, vehicles, materials), plus optional photo detail maps from assets/m4 (high / med only,
   loaded in the background by photoU(): det_asphalt (roads x 5 m, pavements), det_scrub (hills x 26 m, per-channel ratio),
   det_roof (flat roofs x 14 m), det_wall (facade grime x 4 m), tex_wash (THE WASH's panel instead of the canvas). Each is a
   multiply that averages to x 1, starting on a mid-grey 1 x 1: a missing file = the procedural look of before. Hook:
   HLA.T.noPhoto = true before build skips them. Hebrew first + English (I18N la_*).
   Everything here is invented (names, signs, liveries); only the general geography of the basin is real.

   ======================================================================================= THE API AS BUILT
   HLA.build(H, { preset = 'dusk', q = H.q, onProgress(k 0..1) }) -> Promise<world>
     A generator run in slices of <= 9 ms (setTimeout between): the layout once per page (blocks, hills, landmarks, colliders,
     roads, pads), then per renderer the textures (the city bake + the night light bake), the terrain, the wash, the sea,
     the horizon, the city tiles, the freeways, the landmarks, the lights, the traffic, the near detail, the look
     (HLAKit.look(scene, preset, { shadow, far: 16000 })), and renderer.compile. About 2-3 s on a desktop, 730 steps.
     Idempotent: a second call while built returns the same world (applies preset / q only); a call while building returns
     the same promise. Adds world.scene to H.extraScenes. Needs HLAKit (lakit.js) loaded first.
   world (the B4 adapter, the shape HFly.testWorld has):
     scene, view { near: 1, far: 16000 }, look (the HLAKit look: interior, update, sunDir...), bounds { minX, minZ, maxX,
     maxZ: +-3500, ceil: 900 }, lm (= HLA.LM), pads [{ id, x, y, z, r, hover? }] (tower, overwatch, garage, canyon, orchid
     (hover only, over the greenhouse roof), ship, airport), roads { nodes [{ x, y, z }], edges [{ a, b, w, kind: street |
     boulevard | freeway | wash }], route(ax, az, bx, bz, { avoid }) -> [[x, y, z]...] (A*; both ends snap to the nearest node of the
     main connected piece that is not freeway-only), nearest(x, z, noFwy), pieces },
     ground(x, z) (terrain / street / wash bed / sea surface; never a deck or roof), solids(x, z, r, out) -> colliders
     { minX, minZ, maxX, maxZ, y0, y1, flat, kind }, ray(o, d, max) -> one reused { t, x, y, z, nx, ny, nz, mat, col } | null
     (mat: concrete | metal | glass | dirt | sand | water | plant ...), minimap(ctx, { x, z, r, heading, size }) (blits a
     pre-rendered map), update(dt, focus, camera) (tile / tree / palm culling, the near detail round the camera, traffic,
     the wheel, the airliners, skirmishes, the POD lift), dispose() (a no-op: only HLA.dispose() frees the map),
     jet { group, x, y, z, h, move(x, y, z, h, pitch (+ = nose up), roll), park() } (Gefen's 4X-GEF on the apron; its
     colliders are on only while it is parked), cols (all colliders), q, preset, la: true.
   HLA.dispose() / HLA.stop()   frees everything the map made (scene, look, fx, textures, geometry, materials, kit objects
     made for it) and takes the scene out of H.extraScenes. Two build / dispose cycles leave the kit's lists as they were.
   HLA.setTime(preset, seconds)   through the look (presets of HLAKit.PRESETS: dawn morning noon golden dusk night); also
     sets the traffic density for the hour. HLA.setQuality(q) (near radius, culling ranges; the geometry stays as built).
   HLA.traffic(density 0..2) -> density   the freeways' flowing traffic (white heads / red tails at night) + near cars.
   HLA.orchidRoof(open) -> the POD prop | null   the greenhouse roof blown (glass gone, shards on the floor, its collider
     off) and the POD rising on its lift to the roof line in 6 s; orchidRoof(false) puts all back.
   HLA.skirmish(x, z, { a, b, n = 8, r = 30 }) -> { stop(), active }   cosmetic street battle: n fighters in faction colours
     (jackal / cobra / gardener / police) in one instanced mesh, tracers, muzzle flashes, smoke + fire from a burning
     wreck (kit 'wreck', a pool of 4), an explosion every 9-19 s. Nobody is hurt.
   HLA.film(name, t seconds) -> one reused { pos: [x, y, z], look: [x, y, z], fov, subject, done, dur, name }
     names (HLA.films): approach (22 s; subject = the jet's path down the 3-degree slope onto the runway, touchdown at
     14 s, roll-out: { x, y, z, h, pitch, roll }, feed it to world.jet.move), downtown, hills, port, coast, wash (12 s;
     subject null). Passes straight to HFly.cam(). HLA.jetPath(t) is the subject alone.
   HLA.backdrop(scene, { from = 'tower' (an LM key) | [x, y, z], preset, size = 512, y = 12 }) -> cube texture (HalfFloat,
     linear), also set as scene.background when a scene is given; the last capture is kept until dispose.
   HLA.LM (the landmark table of Shared conventions, exact; extras: greenhouse, runwayX, yardSize, freeway7, sunwheel,
     skybridge, stadium, centuryCity), HLA.BOUNDS, HLA.T { fast, bot, god }, HLA.active, HLA.phase ('off' | 'building' |
     'ready'), HLA.world, HLA.stats() -> { tiles (visible), boxes, towers, cols, palms, trees, lamps, stacks, cranes, cars, steps, roads },
     HLA.minimap, HLA.update, HLA.ground / solids / ray / washD / washX / footZ / coastX / fwyNear (map functions).

   THE MAP (7 x 7 km + a horizon ring to 16.5 km): the flat basin on a 100 m street grid (arterials every 6th street,
     ~30k buildings in 700 m tile meshes + 4 always-drawn skyline meshes), downtown (61 towers, 11 silhouettes, crown lights,
     pads, COBRA TOWER from HTower.PLAN with slabs, core, pad and crane), Century City, the hills to the north with 5 ridge
     roads and villas, the canyon to the LZ, THE ORCHID + greenhouse + POD, the sign, the observatory, THE 99 and THE 7
     freeways with an interchange, THE WASH (concrete channel, low-flow water, bridges, the yard's ramp), JACKAL SALVAGE
     from HYard.PLAN, the garage, the rail yard, the stadium (THE BOWL), the golf course, the port (a dense terminal: 202
     blocks of stacked containers on the container grid, one instance per column, cut into boxes / seams / doors by a stack
     shader; 10 gantry cranes, high masts with floodlight pools at night, the rail spur; GOLDEN PELICAN alongside with full
     deck bays fore and aft of her pad; the wash's mouth filled by the tide), the coast (beach, surf, the pier with the SUNWHEEL), the airport
     (runway, apron, terminal, tower, hangars, the jet), billboards, far ranges, three airliners far away.
     Far: a 2048 px bake of the whole map + a night light bake (sodium / LED / windows); near (within 3.2 x the near radius):
     the street grid drawn analytically in the ground shader (asphalt, lane paint, crosswalks, stop bars, kerbs, parkway
     strips, lamp pools). Facades by shader (window grids by style, lit at random at night, shop bands).
     Street level (camera under 110 m high / 80 m med-low): the kit's lamps, LED lamps, signals, fan palms, jacarandas,
     bus stops, hydrants, parked cars, cars driving the grid, people walking the sidewalks (high); the far LOD palms / trees
     step aside where the real ones stand.

   DIFFERENCES FROM THE SPEC (what callers must know)
   - build slices are <= 9 ms (spec: <= 12). A second build() also applies q.
   - film(name, t): t is in seconds; the result also carries dur and name; 'coast' and 'wash' are extra paths.
   - backdrop(scene, o): o.size and o.y (metres above the landmark) are extra; `from` also takes [x, y, z].
   - world.jet.move takes pitch (nose up +) and roll; world.jet.park() puts it back on its stand.
   - skirmish: no fleeing traffic; fighters are simple instanced figures (no rigs).
   - Near the ground: the people are simple instanced walkers (one mesh, tinted shirts, a step bob; no rigs, high only);
     storefronts are the shop band of the facade shader (lit at night), no readable shop signs (street-name signs, bus-stop
     and billboard ads are the kit's). Building colliders are boxes (towers: their bounding prisms).
   - Facades have no parallax interiors (a lit / unlit window grid with blinds); the marine layer is the look's haze.
   - The day / night light switch is the kit's lamp level (HLAKit.U.lamp); there are no real lights in the map (fx owns
     the 4 / 2 / 0 point lights).

   BUDGETS (measured: stepped headless Chromium, ANGLE software GL, 960 x 540 / the phone 844 x 390; draw calls / triangles
   per frame INCLUDING the shadow pass; frame ms there are software-rendered, not GPU numbers, so the CPU side is given)
                 downtown 150 m    street (downtown)  residential      hills           port            street drive (3 stops x noon/dusk/night)
     high        158 / 904k        176 / 1.08M        148 / 1.04M      74 / 168k       52 / 286k       138-176 / 0.72-1.15M
     med (phone) 129 / 544k        139 / 662k         112 / 585k       68 / 130k       42 / 174k       101-136 / 0.46-0.62M
     low         81 / 322k         84 / 334k          74 / 337k        47 / 73k        24 / 114k       (shadows off)
   HFly's bot course on this world (gates, dogfight, ground units, hover over THE ORCHID, sling to the ship, land at the
   airport): done, 0 crashes; worst frame high 238 calls / 819k, phone 209 / 534k. world.update (CPU, all tiers): 0.2-0.5 ms.
   build 1.6 s (low) - 2.9 s (high), 734 slices. Textures: the bakes 27 MB (low 7 MB) + the kit's 23 / 12 / 11 MB.
   Point lights in the map: 0 (fx owns 4 / 2 / 0). Shadows: high + med (the sun's 170 m box), off on low.
   Fix (sky4, budget): on low the salvage yard's car stacks (~80k tris, 14 calls) are culled past 420 m (was 650 m like med):
   HSky4's airwar jobs view over the yard went over the low budget (350k) with them in sight.
   Fix (sky4 escape): on low the salvage yard's car stacks are two cars high (2-4 elsewhere): the escape flies along THE
     WASH right past the yard, where the map alone came to ~360k triangles on low.
   Fix (sky4 escape): on low the freeways' structure drops the median jersey wall and builds the piers 6-sided (was 8):
     the escape's towers leg flies along freeway 7, where the map alone came to ~345-360k triangles on low.
   Fix (sky QA, budget): on low a freeway chunk's structure mesh (walls, fascia, piers, lamps; ~5k tris each) is hidden
     when its nearest point is past 1.4 km (the deck stays): HSky4's airwar view west from Sunny's garage at 55 m came to
     383k triangles / 140 calls on low, 342k / 130 with it.
   Fix (sky4 lift / escape): GOLDEN PELICAN's deck plate was lofted with its face down, so from above the deck showed the sea
   through it (the POD is set down there); the loft's rows are swapped.
   FIX ROUND (g4 sky):
   - Instance colours: r128's setColorAt sizes instanceColor by the CURRENT count, so a mesh created with count 0 got an
     empty colour buffer and drew black. icol(im) gives every instanced mesh here a white buffer for its full capacity
     (skirmish fighters and cars, near people, parked / driving / traffic cars).
   - HLA.skirmish(x, z, { a, b, n <= 16, r }): two sides face each other across the spot, each fighter moves between two
     covers a few metres apart (cover / aim / run), one SUV per side in faction colours (la-skcars, 12), the torsos
     glow a little with the lamps (they read from the air at night); the wreck pool and the explosions as before.
   - Night ground: at full lamp level the basin's bright ground (lots, plazas, pavements) is darkened up to 55 % (the
     moon read as snow from the air); the hills keep their moonlight; characters and buildings are untouched.
   - The jet and the far airliners: the fuselage loft's nose ring had radius 0 (NaN normals: a black disc in the land
     film); now >= 0.06 m with both ends capped. FILM.approach's first key: the camera at [3300, 68, -640]
     looking at [2950, 50, -380], east of the glide path looking west (the basin, downtown, the dawn sky). The story's fresh land films its title with its
     own long lens, not this path.
   - THE WASH: its own concrete texture (washTexture: a 6 m panel with grain, blotches, streaks from the top, cracks) in a
     LA_WASH variant of the ground shader (groundMat(of): R.mats.groundW shares the ground's uniforms; attribute aWU =
     across / along metres): tar joints every 6 m along and 5.5 m across the bed, the toe line, the tide line and silt on
     the walls, oil / silt patches, the wet dark edge and slime at the low-flow channel. The low-flow water is seaMat(true)
     (LA_WASHW, attribute aE = across 0..1 / tide): murky olive-grey with dark edges, the sea's look where the tide fills
     it. Bridge piers get a cap and a dirty skirt. washDress(): gang and text tags on the banks (8.5-12 m, alternating
     sides, not within 12 m of a bridge) and on the pier faces, plus debris at the wall toes and the trickle (tyres,
     drums, pallets; 2 rusted wrecks on high): 30 on high, 16 on med, none on low; only outside HRide's dressed z
     430..2990 (one decal mesh la-wash-tags + the scatter la-wash-debris).
   - GOLDEN PELICAN's deck: the story's pad plate's green-grey #56645a (rough 0.88, metal 0.04: it read pale blue under
     the dawn sky at grazing angles) with yellow walkway lines and dark hatch seams at deck + 0.02 (none on the pad).
   - Industrial lots get their 12 m trailer box only where the lot is >= 13.2 m deep (it stood on the sidewalk; the same
     random sequence, so the rest of the city is unchanged), pastel colours. Sunny's lot (S.garageProps, scatter
     la-garage-lot, all tiers): barbed fences on the east and south edges with the gate open, 3 containers (2 with
     colliders), pallets, drums, tyres (high only), a dumpster, 4 parked cars round the clear pad. Distance culls (nearTick): the
     lot past 1000 / 650 / 450 m (high / med / low; ~7 draws), the wash's tags and debris past 1400 / 800 / 600 m from
     the dressed stretch (z -1700..400).
   - tx fills every {name} of a key (global).
   - On low the three far airliners draw only their lights (airTick hides the hull: a draw each, a few pixels 5 km out).
   Measured (stepped headless, draw calls incl. the shadow pass): ride CP river high 232 / 188 / 254 at 2 / 9 / 40 s,
   phone med 128 / 177, low 70 / 96; ride CP cruise high 212-237; outro high 130-155. The sky segments' peaks are in
   sky4.js's MEASURED.
*/
(function () {
  'use strict';
  if (typeof I18N === 'undefined') return;
  Object.assign(I18N.he, {
    la_sign: 'ORCHID HILLS', la_ship: 'GOLDEN PELICAN', la_port: 'נמל סן פליקנו', la_air: 'נמל התעופה ואן דורה', la_wheel: 'גלגל השמש',
    la_stadium: 'הקערה', la_99: 'כביש 99', la_7: 'כביש 7', la_wash: 'הוואדי', la_downtown: 'מרכז העיר', la_obs: 'המצפה',
    la_loading: 'בונים את לוס אנג׳לס… {n}%',
  });
  Object.assign(I18N.en, {
    la_sign: 'ORCHID HILLS', la_ship: 'GOLDEN PELICAN', la_port: 'PORT OF SAN PELICANO', la_air: 'VAN DORA EXECUTIVE AIRPORT', la_wheel: 'THE SUNWHEEL',
    la_stadium: 'THE BOWL', la_99: 'THE 99', la_7: 'THE 7', la_wash: 'THE WASH', la_downtown: 'DOWNTOWN', la_obs: 'THE OBSERVATORY',
    la_loading: 'Building Los Angeles… {n}%',
  });

  /* ======================================================================= small maths */
  const PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, EMPTY = Object.freeze({});
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, sat = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const tx = (k, p) => { let s = (typeof t === 'function') ? t(k) : undefined; if (s === undefined || s === null) s = k; if (p) for (const n in p) s = s.split('{' + n + '}').join(p[n]); return s; };
  const kit = () => (window.HLAKit && HLAKit.geo && HLAKit._r ? HLAKit : null);
  // deterministic integer hash -> [0, 1)
  function h2(i, j, s) { let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((s | 0) + 1013, 2246822519)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  const rng = seed => { let s = (seed >>> 0) || 0x9e3779b9; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
  function vnoise(x, z, s) { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    const a = h2(xi, zi, s), b = h2(xi + 1, zi, s), c = h2(xi, zi + 1, s), d = h2(xi + 1, zi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function fbm(x, z, s, o) { let a = 0, amp = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { a += amp * vnoise(x * f, z * f, s + i * 17); n += amp; f *= 2.03; amp *= 0.5; } return a / n; }
  function ridged(x, z, s, o) { let a = 0, amp = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { const v = 1 - Math.abs(vnoise(x * f, z * f, s + i * 31) * 2 - 1); a += amp * v * v; n += amp; f *= 2.1; amp *= 0.5; } return a / n; }
  // centripetal-ish Catmull-Rom through points [[x, z], ...] sampled every `step` metres -> { x: [], z: [], h: [], s: [] } (h = heading 0 = +z)
  function spline(pts, step) {
    const P = pts.map(p => [p[0], p[1]]), n = P.length, out = { x: [], z: [], h: [], s: [] }; let acc = 0, px = P[0][0], pz = P[0][1];
    for (let i = 0; i < n - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n - 1, i + 2)], L = hyp(p2[0] - p1[0], p2[1] - p1[1]), m = Math.max(2, Math.ceil(L / step));
      for (let k = (i ? 1 : 0); k <= m; k++) {
        const t2 = k / m, t3 = t2 * t2, t4 = t3 * t2;
        const cr = j => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t2 + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t3 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t4);
        const x = cr(0), z = cr(1); acc += hyp(x - px, z - pz); px = x; pz = z; out.x.push(x); out.z.push(z); out.s.push(acc);
      }
    }
    for (let i = 0; i < out.x.length; i++) { const a = Math.max(0, i - 1), b = Math.min(out.x.length - 1, i + 1); out.h.push(Math.atan2(out.x[b] - out.x[a], out.z[b] - out.z[a])); }
    out.len = acc; return out;
  }

  /* ======================================================================= the landmark table (Shared conventions: HLA.LM must equal it) */
  const LM = {
    tower: { x: 140, z: -120, padY: 244 }, overwatch: { x: 215, z: -95, y: 212 },
    wash: [[820, -1800], [780, -600], [700, 300], [640, 1400], [520, 2500], [420, 3000]],
    yard: { x: 790, z: 420 }, garage: { x: 1650, z: 700 }, airport: { x: 2700, z: 1250 },
    orchid: { x: -700, z: -2550, y: 310 }, canyonLZ: { x: -640, z: -2300, y: 190 },
    sign: { x: -100, z: -2850, y: 400 }, observatory: { x: 700, z: -2700, y: 360 }, pier: { x: -3150, z: 300 },
    port: { x: 300, z: 3050 }, ship: { x: 420, z: 3200, deckY: 14 },
    freeway: [[-3400, 950], [-1500, 820], [-300, 620], [600, 640], [1800, 380], [3400, -200]],
    // beyond the table (map extras other modules may use)
    greenhouse: { x: -700, z: -2580, y: 310, w: 30, d: 18, ridge: 9 }, runwayX: 2950, yardSize: [110, 90],
    freeway7: [[-420, -1720], [-360, -1000], [-400, -350], [-375, 450], [-300, 1500], [-150, 2400], [0, 2950]],
    sunwheel: { x: -3330, z: 300, y: 34, r: 28 }, skybridge: { x: 31, z: -150, y0: 150, y1: 156, w: 12 }, stadium: { x: -760, z: -930 }, centuryCity: { x: -1850, z: -350 },
  };
  const BOUNDS = { minX: -3500, minZ: -3500, maxX: 3500, maxZ: 3500, ceil: 900 };
  const TB = { x0: -3600, x1: 3600, z0: -5200, z1: 3600 };   // the terrain mesh reaches past the map (the hills go on north)
  const SEA_Y = -1.2;

  /* ======================================================================= terrain: the flat basin, the hills to the north, the coast, the wash */
  // the hills' crest (shared with HLAKit.backdrop so every arena's horizon shows the same ridge) and their foot
  const ridgeY = x => 300 + 95 * Math.exp(-Math.pow((x + 100) / 500, 2)) + 40 * Math.sin(x * 0.0021 + 1.3) + 28 * Math.sin(x * 0.0057) - 90 * sstep(2600, 4200, Math.abs(x));
  const ridgeZ = x => -2760 - 110 * Math.exp(-Math.pow((x + 100) / 600, 2)) + 90 * Math.sin(x * 0.0013 + 0.4) + 240 * sstep(1500, 4000, Math.abs(x));
  const footZ = x => -1700 + 110 * Math.sin(x * 0.0021 + 0.5) + 50 * Math.sin(x * 0.0057 + 2);
  const coastX = z => -3200 + 160 * Math.sin(z * 0.0011);
  const southZ = x => (x < 1500 ? 3350 + 120 * Math.sin(x * 0.0017) : 4050);
  const HB = { x0: -360, x1: 1460, z: 3178 };                 // the harbour basin: water south of the quay line z = 3178
  const isSea = (x, z) => x < coastX(z) + 30 || z > southZ(x) - 30 || (x > HB.x0 && x < HB.x1 && z > HB.z);
  const coastS = (x, z) => Math.min(x - coastX(z), southZ(x) - z, (x > HB.x0 - 60 && x < HB.x1 + 60 && z > HB.z - 1) ? -1 : 1e9);  // metres inland from the shore
  function beachY(s) { return s >= 150 ? 0 : s >= 0 ? -1.8 + 1.8 * sstep(0, 150, s) : Math.max(-14, -1.8 + s * 0.055); }
  function hillRaw(x, z) {
    const zf = footZ(x); if (z > zf + 40) return 0;
    const zr = ridgeZ(x), yr = ridgeY(x); let h;
    if (z >= zr) { const t = clamp((zf - z) / (zf - zr), 0, 1); h = yr * (t * t * (3 - 2 * t) * 0.55 + Math.pow(t, 0.85) * 0.45); }
    else { const d = zr - z; h = yr - d * 0.16 + 150 * sstep(500, 2300, d); }
    const m = clamp((zf - z) / 320, 0, 1), r = ridged(x / 430, z / 430, 3, 4), n = fbm(x / 140, z / 140, 9, 3);
    h += m * ((r - 0.45) * 150 + (n - 0.5) * 34);
    if (z > zf - 40) h *= sstep(zf + 40, zf - 40, z);
    return Math.max(0, h);
  }
  // the canyon under THE ORCHID: its floor climbs from the basin to the landing zone (190 m) and on to its head
  const canCX = z => -640 + 32 * Math.sin((z + 2300) * 0.0062);
  const canFloor = z => (z > -1640 ? 0 : z > -2300 ? 190 * sstep(-1640, -2300, z) * 0.35 + 190 * ((-1640 - z) / 660) * 0.65 : 190 + 55 * sstep(-2300, -2480, z));
  function canyon(x, z) { if (z > -1560 || z < -2560) return 1e9; const w = Math.abs(x - canCX(z)), f = canFloor(z); return f + Math.max(0, w - 26) * 1.05 + (z < -2470 ? (-2470 - z) * 6 : 0); }
  const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); };
  const PINS = [ // flat sites: { x, z, y, r0 (flat), r1 (blend) }; order matters (the last wins)
    { x: LM.orchid.x, z: LM.orchid.z - 15, y: LM.orchid.y, r0: 78, r1: 175 },
    { x: LM.observatory.x, z: LM.observatory.z, y: LM.observatory.y, r0: 62, r1: 150 },
    { x: LM.canyonLZ.x, z: LM.canyonLZ.z, y: LM.canyonLZ.y, r0: 26, r1: 62 },
  ];
  function hillFull(x, z) {
    let h = hillRaw(x, z);
    const c = canyon(x, z); if (c < h + 40) h = smin(h, c, 14);
    // the sign's hillside: a steady slope rising north under the letters
    { const dx = Math.abs(x - LM.sign.x), dz = Math.abs(z - LM.sign.z); if (dx < 150 && dz < 90) { const w = sstep(150, 95, dx) * sstep(90, 30, dz), y = LM.sign.y - 8 + (LM.sign.z - z) * 0.55; h = lerp(h, y, w); } }
    for (const p of PINS) { const d = hyp(x - p.x, z - p.z); if (d < p.r1) h = lerp(h, p.y, d <= p.r0 ? 1 : sstep(p.r1, p.r0, d)); }
    return h;
  }
  // the hills on a grid (8 m), sampled bilinearly: built once (in slices) by build()
  const HG = { s: 8, x0: TB.x0, z0: TB.z0, z1: -1300, nx: 0, nz: 0, a: null };
  HG.nx = Math.round((TB.x1 - TB.x0) / HG.s) + 1; HG.nz = Math.round((HG.z1 - HG.z0) / HG.s) + 1;
  function hillAt(x, z) {
    if (z > HG.z1 || !HG.a) return HG.a ? 0 : hillFull(x, z);
    const fx = clamp((x - HG.x0) / HG.s, 0, HG.nx - 1.001), fz = clamp((z - HG.z0) / HG.s, 0, HG.nz - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, a = HG.a, k = j * HG.nx + i;
    return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + HG.nx] * (1 - u) + a[k + HG.nx + 1] * u) * v;
  }
  // THE WASH: the polyline smoothed, extended into the harbour; z grows monotonically along it, so a table by z gives the centre line
  const WASH = (() => { const pts = LM.wash.concat([[400, 3200]]), sp = spline(pts, 4), z0 = Math.ceil(sp.z[0]), z1 = Math.floor(sp.z[sp.z.length - 1]), n = z1 - z0 + 1, xc = new Float32Array(n), ca = new Float32Array(n);
    let k = 0; for (let z = z0; z <= z1; z++) { while (k < sp.z.length - 2 && sp.z[k + 1] < z) k++; const t = clamp((z - sp.z[k]) / ((sp.z[k + 1] - sp.z[k]) || 1), 0, 1); xc[z - z0] = lerp(sp.x[k], sp.x[k + 1], t); }
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 6), b = Math.min(n - 1, i + 6), dx = (xc[b] - xc[a]) / (b - a || 1); ca[i] = 1 / Math.sqrt(1 + dx * dx); }
    return { sp, z0, z1, xc, ca, half: 35, bed: 22, lip: 37.5, depth: 9, low: 3.5 }; })();
  // signed distance across the wash (+ = east) or 1e9 off its z range
  function washD(x, z) { if (z < WASH.z0 || z > WASH.z1) return 1e9; const f = z - WASH.z0, i = f | 0, i2 = Math.min(i + 1, WASH.xc.length - 1), u = f - i; return (x - (WASH.xc[i] * (1 - u) + WASH.xc[i2] * u)) * WASH.ca[i]; }
  const washX = z => { const f = clamp(z - WASH.z0, 0, WASH.xc.length - 1), i = f | 0, i2 = Math.min(i + 1, WASH.xc.length - 1); return lerp(WASH.xc[i], WASH.xc[i2], f - i); };
  // the ramp from JACKAL SALVAGE's south-west corner down the east bank into the wash (HRide's start)
  const RAMP = { z0: 452, z1: 548, d0: 21.5, d1: 33.5 };
  const rampY = z => -WASH.depth * sstep(RAMP.z0 + 6, RAMP.z1, z);
  function washCut(x, z, h) {
    const d = washD(x, z); if (d > 40 || d < -40) return h;
    const ad = Math.abs(d), hc = z < -1300 ? hillAt(washX(z), z) : 0, bed = hc - WASH.depth;
    if (z < LM.wash[0][1]) return h;                                       // the culvert's end wall
    let y;
    if (ad <= WASH.low) y = bed - 0.55 * (1 - sstep(WASH.low - 1.2, WASH.low, ad));
    else if (ad <= WASH.bed) y = bed;
    else if (ad <= WASH.half) y = lerp(bed, h, (ad - WASH.bed) / (WASH.half - WASH.bed));
    else return h;
    if (d > RAMP.d0 && d < RAMP.d1 && z > RAMP.z0 && z < RAMP.z1) y = Math.max(y, Math.min(h, rampY(z)));
    return Math.min(h, y);
  }
  // ground(x, z): terrain / road / the wash bed / the sea's surface; never a deck or a roof
  function ground0(x, z) { // without the wash
    let h = z < -1100 ? hillAt(x, z) : 0;
    const s = coastS(x, z); if (s < 220) { let y = beachY(s); if (x > HB.x0 && x < HB.x1 && z > HB.z) y = -12; h = Math.min(h, y); }
    return h;
  }
  function ground(x, z) {
    x = clamp(x, TB.x0, TB.x1); z = clamp(z, TB.z0, TB.z1);
    const h = washCut(x, z, ground0(x, z));
    return h < SEA_Y && isSea(x, z) ? SEA_Y : h;
  }

  /* ======================================================================= freeways: THE 99 (the table's polyline) and THE 7 (north-south past downtown) */
  const FWY = [];
  function makeFwy(id, pts, lanes, deck, opts) {
    const sp = spline(pts, 5), n = sp.x.length, y = new Float32Array(n), W = lanes * 2 * 3.7 + 7;
    for (let i = 0; i < n; i++) y[i] = deck;
    const f = { id, sp, n, y, W, lanes, deck, segs: null, name: opts.name };
    // ends: down to grade where the road meets the coast / the hills / the map edge
    const ramp = (i0, i1) => { for (let i = Math.min(i0, i1); i <= Math.max(i0, i1); i++) { const k = Math.abs(i - i0) / Math.abs(i1 - i0); y[i] = Math.min(y[i], deck * sstep(0, 1, k)); } };
    if (opts.cut0 !== undefined) { const i0 = opts.cut0; for (let i = 0; i < i0; i++) y[i] = -99; ramp(i0, Math.min(n - 1, i0 + 60)); }
    if (opts.cut1 !== undefined) { const i1 = opts.cut1; for (let i = i1 + 1; i < n; i++) y[i] = -99; ramp(i1, Math.max(0, i1 - 60)); }
    FWY.push(f); return f;
  }
  const F99 = (() => { const sp0 = spline(LM.freeway, 5); let c0 = 0; while (c0 < sp0.x.length - 1 && sp0.x[c0] < coastX(sp0.z[c0]) + 175) c0++; let c1 = sp0.x.length - 1; while (c1 > 0 && sp0.x[c1] > 3380) c1--;
    return makeFwy('99', LM.freeway, 4, 9, { cut0: c0, cut1: c1, name: 'la_99' }); })();
  const F7 = (() => { const sp0 = spline(LM.freeway7, 5); let c0 = 0; while (c0 < sp0.x.length - 1 && sp0.z[c0] < footZ(sp0.x[c0]) + 40) c0++;
    return makeFwy('7', LM.freeway7, 3, 9, { cut0: c0, cut1: sp0.x.length - 1 - 30, name: 'la_7' }); })();
  // the interchange: THE 7 climbs over THE 99 where they cross
  const XCH = (() => { let best = 1e9, bi = 0, bj = 0; for (let i = 0; i < F7.n; i += 2) for (let j = 0; j < F99.n; j += 2) { const d = hyp(F7.sp.x[i] - F99.sp.x[j], F7.sp.z[i] - F99.sp.z[j]); if (d < best) { best = d; bi = i; bj = j; } }
    for (let i = 0; i < F7.n; i++) { const d = Math.abs(F7.sp.s[i] - F7.sp.s[bi]); if (F7.y[i] > 0) F7.y[i] = Math.max(F7.y[i], 9 + 11 * sstep(330, 120, d)); }
    return { x: F99.sp.x[bj], z: F99.sp.z[bj], i7: bi, i99: bj }; })();
  // a coarse index: 40 m cells -> freeway sample indices, for "is this point under / next to a freeway"
  const FIDX = new Map();
  for (const f of FWY) for (let i = 0; i < f.n; i += 2) { if (f.y[i] < -50) continue; const cx = Math.floor(f.sp.x[i] / 40), cz = Math.floor(f.sp.z[i] / 40);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = (cx + a) * 100003 + (cz + b); let l = FIDX.get(k); if (!l) FIDX.set(k, l = []); l.push(f, i); } }
  const _fn = { d: 1e9, f: null, i: 0 };
  function fwyNear(x, z) { _fn.d = 1e9; _fn.f = null; const l = FIDX.get(Math.floor(x / 40) * 100003 + Math.floor(z / 40)); if (!l) return _fn;
    for (let k = 0; k < l.length; k += 2) { const f = l[k], i = l[k + 1], d = hyp(x - f.sp.x[i], z - f.sp.z[i]) - f.W / 2; if (d < _fn.d) { _fn.d = d; _fn.f = f; _fn.i = i; } } return _fn; }

  /* ======================================================================= the street grid
     x lines at 81 + 100 i, z lines at 40 + 100 j (COBRA TOWER and its overwatch neighbour sit inside one block each);
     every 6th line an arterial (x = 381 + 600 k, z = 140 + 600 k). The cruise boulevard is z = 1340 -> x = 1581 -> z = 740. */
  const GRID = { x0: 81, z0: 40, s: 100, i0: -36, i1: 34, j0: -36, j1: 34 };
  const GX = i => GRID.x0 + GRID.s * i, GZ = j => GRID.z0 + GRID.s * j;
  const artX = i => ((i % 6) + 6) % 6 === 3, artZ = j => ((j % 6) + 6) % 6 === 1 || j === 12;
  const palmX = i => ((i % 12) + 12) % 12 === 3, palmZ = (j, x) => ((j % 12) + 12) % 12 === 7 || (j === 12 && x > 1500);     // the palm boulevards (z = 740, x = -219 / 981 ...)
  const ROW = a => (a ? 30 : 18), ROAD = a => (a ? 22 : 12);
  const AIRPORT = { x0: 2390, x1: 3330, z0: 120, z1: 2720 }, PORTR = { x0: -380, x1: 1480, z0: 2700, z1: 3178 };
  const YARDR = { x0: LM.yard.x - 55, x1: LM.yard.x + 55, z0: LM.yard.z - 45, z1: LM.yard.z + 45 };
  const GARAGER = { x0: 1590, x1: 1674, z0: 649, z1: 727 };
  const RAILR = { x0: 742, x1: 870, z0: -560, z1: 330 };
  const GOLF = { x: -2250, z: -150, rx: 330, rz: 230 };
  const inR = (r, x, z, m) => x > r.x0 - (m || 0) && x < r.x1 + (m || 0) && z > r.z0 - (m || 0) && z < r.z1 + (m || 0);
  // what a point of the basin is when it is not ordinary city (null = city)
  function reserved(x, z) {
    if (coastS(x, z) < 165) return 'coast';
    if (z < footZ(x) + 60) return 'hills';
    const wd = washD(x, z); if (wd > -44 && wd < 44) return 'wash';
    if (inR(AIRPORT, x, z)) return 'airport'; if (inR(PORTR, x, z)) return 'port'; if (inR(YARDR, x, z, 6)) return 'yard';
    if (inR(GARAGER, x, z)) return 'garage'; if (inR(RAILR, x, z)) return 'rail';
    if (((x - GOLF.x) / GOLF.rx) ** 2 + ((z - GOLF.z) / GOLF.rz) ** 2 < 1) return 'golf';
    if (hyp(x - LM.stadium.x, z - LM.stadium.z) < 190) return 'stadium';
    return null;
  }
  // a street segment between two neighbouring intersections exists when the land it crosses is city (the wash: a bridge on arterials and every other street)
  function streetOK(ax, az, bx, bz, ew, line) {
    let wash = false;
    for (let k = 0; k <= 4; k++) { const x = lerp(ax, bx, k / 4), z = lerp(az, bz, k / 4), r = reserved(x, z); if (!r) continue; if (r === 'wash' && ew) { wash = true; continue; } if (r === 'rail' && ew) continue; return 0; }
    if (wash) return (artZ(line) || ((line % 2) + 2) % 2 === 0) ? 2 : 0;   // 2 = a bridge over the wash
    return 1;
  }

  /* ======================================================================= the layout (deterministic): every street, block, building, roof, pool,
     tree, palm, lamp, tower and landmark as plain records; the renderer and the colliders are made from these */
  const L = { built: false };
  function newLayout() {
    Object.assign(L, { built: false, hs: [], vs: [], nodes: [], nodeAt: new Map(), edges: [], boxes: [], roofs: [], flats: [], trees: [], palms: [], lamps: [], towers: [], cols: [],
      signals: [], villas: [], hroads: [], bridges: [], tall: [], lots: [], bush: [], cars: [], billboards: [] });
  }
  // ---- buildings as records: a box { x0, z0, x1, z1, y0, h, st (style), c (wall colour), rc (roof colour), lit, fh (floor height), seed, roof (0 flat | 1 pitched) }
  const WALLS = ['#e8dcc8', '#f1e7d4', '#d9c7aa', '#efd9c2', '#e9d0b6', '#d7d2c6', '#c9b9a0', '#f3efe6', '#e6c9b0', '#bfc6c4', '#d8b99a', '#ecd7b8', '#c4ccd4', '#e0d6c0', '#f0dcd0', '#d2c2a8'];
  const PASTEL = ['#f2c9b8', '#cfe3dc', '#f4e1a8', '#d8cde8', '#bfd7ea', '#f1d0c0', '#e8e0c8', '#d6e6c4'];
  const ROOFS = ['#8a4a36', '#9c5b42', '#6f6a66', '#5a5856', '#7a7066', '#a66a4e', '#585c62', '#8c8276'];
  const FLATR = ['#b9b6ae', '#a8a59c', '#c8c4b8', '#8f8c86', '#d4d0c6', '#9a968e'];
  const GLASS = ['#7f97a8', '#5c7488', '#8aa0a8', '#6d7f73', '#9aa8b4', '#4e6272', '#a89a80', '#6a7a8c'];
  const pick = (a, r) => a[(r * a.length) | 0];
  // styles: 0 house stucco (few windows), 1 shop (storefront glass + sign band), 2 apartment (punched windows, balconies band),
  // 3 office (ribbon glass), 4 curtain wall, 5 warehouse (blank + clerestory), 6 parking structure (open slabs), 7 plain (sheds, AC units, parked cars)
  function addBox(x0, z0, x1, z1, h, st, o) {
    o = o || EMPTY; if (x1 - x0 < 0.5 || z1 - z0 < 0.5 || h < 0.3) return null;
    const b = { x0, z0, x1, z1, y0: o.y0 || 0, h, st, c: o.c || '#d8d0c0', rc: o.rc || '#a8a59c', lit: o.lit === undefined ? 0.35 : o.lit, fh: o.fh || 3.5, seed: o.seed === undefined ? (Math.random() * 997) | 0 : o.seed, roof: o.roof || 0, tall: !!o.tall, col: o.col !== false, kind: o.kind || 'building' };
    L.boxes.push(b);
    if (b.col) L.cols.push({ minX: x0, minZ: z0, maxX: x1, maxZ: z1, y0: b.y0, y1: b.y0 + h, flat: !b.roof, kind: b.kind });
    return b;
  }
  // a fan / date palm record (h = height), a canopy tree (r, h), a street lamp (x, z, y, kind 0 sodium 1 LED)
  const addPalm = (x, z, y, h, kind) => L.palms.push({ x, z, y: y || 0, h, k: kind || 0, s: h2(x | 0, z | 0, 5) });
  const addTree = (x, z, y, r, h, c) => L.trees.push({ x, z, y: y || 0, r, h, c });

  /* ---- the blocks */
  function* layoutBlocks() {
    const nI = GRID.i1 - GRID.i0 + 1, nJ = GRID.j1 - GRID.j0 + 1;
    // intersections that are city
    const okN = (i, j) => { const x = GX(i), z = GZ(j); if (x < BOUNDS.minX + 20 || x > BOUNDS.maxX - 20 || z < BOUNDS.minZ + 20 || z > BOUNDS.maxZ - 20) return false; const rr = reserved(x, z); return !rr || rr === 'wash' || rr === 'rail'; };
    // street segments: hs[j][i] = the x-running segment on line z = GZ(j) between x lines i and i+1; vs[i][j] = the z-running one on x = GX(i)
    L.hs = []; L.vs = [];
    for (let j = GRID.j0; j <= GRID.j1; j++) { const row = []; for (let i = GRID.i0; i < GRID.i1; i++) row.push(okN(i, j) || okN(i + 1, j) ? streetOK(GX(i), GZ(j), GX(i + 1), GZ(j), true, j) : 0); L.hs.push(row); }
    for (let i = GRID.i0; i <= GRID.i1; i++) { const col = []; for (let j = GRID.j0; j < GRID.j1; j++) col.push(okN(i, j) || okN(i, j + 1) ? streetOK(GX(i), GZ(j), GX(i), GZ(j + 1), false, i) : 0); L.vs.push(col); }
    L.hsAt = (i, j) => (j < GRID.j0 || j > GRID.j1 || i < GRID.i0 || i >= GRID.i1 ? 0 : L.hs[j - GRID.j0][i - GRID.i0]);
    L.vsAt = (i, j) => (i < GRID.i0 || i > GRID.i1 || j < GRID.j0 || j >= GRID.j1 ? 0 : L.vs[i - GRID.i0][j - GRID.j0]);
    L.blockType = new Uint8Array(nI * nJ); // per block (for the ground shader): 0 none, 1 res, 2 com, 3 apt, 4 mid, 5 dt, 6 ind, 7 park, 8 lot
    for (let j = GRID.j0; j < GRID.j1; j++) { for (let i = GRID.i0; i < GRID.i1; i++) {
      // the block between x lines i, i+1 and z lines j, j+1
      const wA = artX(i), eA = artX(i + 1), nA = artZ(j), sA = artZ(j + 1);
      const x0 = GX(i) + ROW(wA) / 2, x1 = GX(i + 1) - ROW(eA) / 2, z0 = GZ(j) + ROW(nA) / 2, z1 = GZ(j + 1) - ROW(sA) / 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (cx < BOUNDS.minX + 60 || cx > BOUNDS.maxX - 60 || cz < BOUNDS.minZ + 60 || cz > BOUNDS.maxZ - 60) continue;
      // a block is city when its centre and three quarters of its corners are
      let bad = reserved(cx, cz) ? 2 : 0; for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) if (reserved(x, z)) bad++;
      if (bad >= 2) continue;
      const fw = fwyNear(cx, cz), fwy = fw.d < 70;
      const bi = (j - GRID.j0) * nI + (i - GRID.i0), seed = (i * 7919 + j * 104729) >>> 0, rr = rng(seed);
      const dDT = hyp(cx - 60, cz + 70), dCC = hyp(cx - LM.centuryCity.x, cz - LM.centuryCity.z), beach = cx - coastX(cz) < 1000;
      let type;
      if ((i === 0 && j === -2) || (i === 1 && j === -2)) type = 'land';                    // COBRA TOWER's and the overwatch's blocks
      else if (dDT < 620 && cz < 560) type = 'dt';
      else if (dCC < 330) type = 'cc';
      else if (cx > 880 && cx < 1720 && cz > -980 && cz < 1360) type = 'ind';
      else if (cz > 2380 && cx > -700 && cx < 1700) type = 'ind';
      else if (cx > 2150 && cx < 2390 && cz > 0 && cz < 2800) type = 'ind';
      else if (rr() < 0.035) type = 'park';
      else if (cx > -1050 && cx < 420 && cz > footZ(cx) + 60 && cz < -1150) type = 'hw';
      else if ((nA || sA) && (cz < -400 && cz > -560) && cx < -500 && cx > -3000) type = 'mid';
      else if (beach && rr() < 0.45) type = 'apt';
      else if (rr() < 0.12) type = 'apt';
      else type = 'res';
      L.blockType[bi] = { res: 1, apt: 3, mid: 4, dt: 5, cc: 5, hw: 4, ind: 6, park: 7, land: 5 }[type] || 1;
      const blk = { i, j, x0, z0, x1, z1, cx, cz, type, wA, eA, nA, sA, fwy, r: rr, seed, beach };
      // anything that would stand under / in a freeway is dropped by the per-building test
      if (type === 'dt' || type === 'cc') blockTowers(blk);
      else if (type === 'land') {}
      else if (type === 'ind') blockInd(blk);
      else if (type === 'park') blockPark(blk);
      else if (type === 'mid' || type === 'hw') blockMid(blk);
      else blockRes(blk, type === 'apt');
    }
    if ((j & 1) === 1) yield 'blocks';
    }
  }
  // true when a footprint is clear of the freeways (with a margin)
  function fwyClear(x0, z0, x1, z1, m) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, R = hyp(x1 - x0, z1 - z0) / 2; const f = fwyNear(cx, cz); if (f.d > R + (m || 6)) return true;
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [cx, cz]]) { const g = fwyNear(x, z); if (g.d < (m || 6)) return false; } return true;
  }
  function clearOf(x0, z0, x1, z1) { return fwyClear(x0, z0, x1, z1) && !reserved((x0 + x1) / 2, (z0 + z1) / 2) && !reserved(x0, z0) && !reserved(x1, z1) && !reserved(x0, z1) && !reserved(x1, z0); }
  // houses in two rows facing the x streets (or the z streets), back yards with pools, garages, trees and palms
  function blockRes(b, apt) {
    const r = b.r, alongZ = ((b.i + b.j) & 1) === 0 || b.wA || b.eA; // lots face the x-running (west / east) streets
    const W = b.x1 - b.x0, D = b.z1 - b.z0;
    // the faces that front an arterial become a commercial strip with parking behind
    const strip = { w: b.wA, e: b.eA, n: b.nA, s: b.sA };
    const rows = alongZ ? [['w', b.x0, 1], ['e', b.x1, -1]] : [['n', b.z0, 1], ['s', b.z1, -1]];
    const len = alongZ ? D : W, depth = (alongZ ? W : D) / 2;
    for (const [side, edge, dir] of rows) {
      if (strip[side]) { stripMall(b, side, edge, dir, alongZ, len, depth); continue; }
      const n = Math.max(3, Math.round(len / (apt ? 24 : 15.5 + r() * 3))), lw = len / n;
      for (let k = 0; k < n; k++) {
        const a0 = (alongZ ? b.z0 : b.x0) + k * lw, a1 = a0 + lw, seed = (b.seed + k * 31 + (dir > 0 ? 0 : 977)) >>> 0, q = rng(seed);
        // in lot coordinates: u along the street (a0..a1), v from the street edge inward (0..depth)
        const put = (u0, u1, v0, v1) => { const p0 = edge + dir * v0, p1 = edge + dir * v1; return alongZ ? [Math.min(p0, p1), u0, Math.max(p0, p1), u1] : [u0, Math.min(p0, p1), u1, Math.max(p0, p1)]; };
        if (apt) {
          const fl = 2 + ((q() * 3) | 0), hh = fl * 3.1 + 0.6, sb = 4 + q() * 3, dd = depth * (0.62 + q() * 0.2), side0 = 1.6 + q() * 1.5;
          const f = put(a0 + side0, a1 - side0, sb, sb + dd); if (!fwyClear(f[0], f[1], f[2], f[3])) continue;
          addBox(f[0], f[1], f[2], f[3], hh, 2, { c: pick(q() < 0.5 ? PASTEL : WALLS, q()), rc: pick(FLATR, q()), lit: 0.45, fh: 3.1, seed });
          roofStuff(f, hh, q, 2);
          if (q() < 0.45) { const pp = put(a0 + lw * 0.3, a1 - lw * 0.3, sb + dd + 1.5, Math.min(depth - 1, sb + dd + 6)); if (pp[2] - pp[0] > 2 && pp[3] - pp[1] > 2) L.flats.push({ x0: pp[0], z0: pp[1], x1: pp[2], z1: pp[3], k: 1 }); }
          if (q() < 0.5) addPalm(...centerOf(put(a0 + 2, a0 + 3, 1.5, 2.5)), 0, 13 + q() * 9, 0);
          continue;
        }
        const sb = 6 + q() * 3.5, hd = 10 + q() * 6, hw = Math.min(lw - 3.2, 9 + q() * 5), off = (lw - hw) * (0.25 + q() * 0.5), two = q() < 0.28, hh = two ? 6.2 + q() * 0.6 : 3.3 + q() * 0.6;
        const f = put(a0 + off, a0 + off + hw, sb, sb + hd); if (!fwyClear(f[0], f[1], f[2], f[3])) continue;
        const pitched = q() < 0.74, pc = q() < 0.45 ? pick(PASTEL, q()) : pick(WALLS, q()), rc = pitched ? pick(ROOFS, q()) : pick(FLATR, q());
        addBox(f[0], f[1], f[2], f[3], hh, 0, { c: pc, rc, lit: 0.5, fh: 3.1, seed, roof: pitched ? 1 : 0 });
        if (pitched) L.roofs.push({ x0: f[0], z0: f[1], x1: f[2], z1: f[3], y: hh, rh: 1.6 + q() * 1.4, ax: (alongZ ? (f[3] - f[1] > f[2] - f[0]) : (f[2] - f[0] > f[3] - f[1])) ? 1 : 0, c: rc, hip: q() < 0.6 ? 1 : 0 });
        else if (q() < 0.5) L.boxes.push({ x0: (f[0] + f[2]) / 2 - 0.8, z0: (f[1] + f[3]) / 2 - 0.6, x1: (f[0] + f[2]) / 2 + 0.8, z1: (f[1] + f[3]) / 2 + 0.6, y0: hh, h: 0.9, st: 7, c: '#c8c8c4', rc: '#b0b0ac', lit: 0, fh: 3, seed, roof: 0, col: false });
        // the back yard: a pool, a garage, trees
        const by0 = sb + hd + 2, by1 = depth - 1.5;
        if (by1 - by0 > 7 && q() < 0.42) { const pl = 6 + q() * 4, pw = 3 + q() * 1.6, pu = a0 + 2 + q() * Math.max(0.1, lw - pl - 4), pv = by0 + 1 + q() * Math.max(0.1, by1 - by0 - pw - 2); const pp = put(pu, pu + pl, pv, pv + pw); L.flats.push({ x0: pp[0], z0: pp[1], x1: pp[2], z1: pp[3], k: 1 }); }
        if (by1 - by0 > 9 && q() < 0.3) { const g = put(a1 - 7, a1 - 1.2, by1 - 6.5, by1); addBox(g[0], g[1], g[2], g[3], 2.9, 7, { c: pc, rc: pick(FLATR, q()), lit: 0, seed: seed + 1 }); }
        if (q() < 0.7) { const t1 = put(a0 + 1.5 + q() * (lw - 3), 0, 1 + q() * (sb - 2), 0); addTree(t1[0], t1[1], 0, 2.4 + q() * 2.2, 5 + q() * 5, q()); }
        if (q() < 0.55) { const t2 = put(a0 + 1.5 + q() * (lw - 3), 0, by0 + q() * Math.max(1, by1 - by0), 0); addTree(t2[0], t2[1], 0, 2.6 + q() * 2.8, 5.5 + q() * 6, q()); }
        if (q() < (b.beach ? 0.3 : 0.12)) { const t3 = put(a0 + 1 + q() * (lw - 2), 0, by0 + q() * Math.max(1, by1 - by0), 0); addPalm(t3[0], t3[1], 0, 14 + q() * 12, q() < 0.7 ? 0 : 1); }
      }
    }
    // street trees along the local streets
    if (!b.wA && r() < 0.6) for (let z = b.z0 + 6; z < b.z1 - 4; z += 11 + r() * 6) addTree(b.x0 - 1.6, z, 0, 2.2 + r() * 1.6, 5 + r() * 3, r());
  }
  const centerOf = f => [(f[0] + f[2]) / 2, (f[1] + f[3]) / 2];
  // a strip of shops along an arterial, parking behind
  function stripMall(b, side, edge, dir, alongZ, len, depth) {
    const r = b.r; let u = alongZ ? b.z0 : b.x0; const uEnd = u + len;
    const put = (u0, u1, v0, v1) => { const p0 = edge + dir * v0, p1 = edge + dir * v1; return alongZ ? [Math.min(p0, p1), u0, Math.max(p0, p1), u1] : [u0, Math.min(p0, p1), u1, Math.max(p0, p1)]; };
    const mall = r() < 0.35;
    if (mall) { // an L of shops at the back, the lot in front
      const sd = 14 + r() * 6, f = put(u + 2, uEnd - 2, depth - sd - 1, depth - 1); if (fwyClear(f[0], f[1], f[2], f[3])) { addBox(f[0], f[1], f[2], f[3], 5 + r() * 2, 1, { c: pick(WALLS, r()), rc: pick(FLATR, r()), lit: 0.8, fh: 5.5, seed: b.seed + 7 }); roofStuff(f, 6, r, 3); }
      const lot = put(u + 2, uEnd - 2, 2, depth - sd - 3); L.flats.push({ x0: lot[0], z0: lot[1], x1: lot[2], z1: lot[3], k: 2 }); lotCars(lot, r, alongZ);
      L.billboards.push(put(u + 4, u + 4, 1.5, 1.5).concat([alongZ ? (dir > 0 ? -PI / 2 : PI / 2) : (dir > 0 ? PI : 0)]));
      return;
    }
    while (u < uEnd - 6) {
      const w = Math.min(uEnd - u, 10 + r() * 22), sd = 12 + r() * 12, h = r() < 0.75 ? 4.5 + r() * 1.5 : 7.5 + r() * 2, f = put(u + 0.3, u + w - 0.3, 0.5, sd);
      if (fwyClear(f[0], f[1], f[2], f[3])) { addBox(f[0], f[1], f[2], f[3], h, 1, { c: pick(r() < 0.5 ? PASTEL : WALLS, r()), rc: pick(FLATR, r()), lit: 0.8, fh: h > 7 ? 3.8 : 5.5, seed: (b.seed + u * 13) >>> 0 }); if (r() < 0.5) roofStuff(f, h, r, 1); }
      u += w;
    }
    const lot = put(alongZ ? b.z0 + 2 : b.x0 + 2, uEnd - 2, 26, depth - 2); if (lot[2] - lot[0] > 6 && lot[3] - lot[1] > 6) { L.flats.push({ x0: lot[0], z0: lot[1], x1: lot[2], z1: lot[3], k: 2 }); lotCars(lot, r, alongZ); }
  }
  // parked cars in a lot (records; drawn as small instanced bodies)
  function lotCars(f, r, alongZ) { const W = f[2] - f[0], D = f[3] - f[1]; if (W < 6 || D < 6) return; const rowsX = D > W;
    for (let a = 2.5; a < (rowsX ? D : W) - 2; a += 2.7) for (let bb = 3; bb < (rowsX ? W : D) - 2; bb += 6.5) { if (r() > 0.55) continue; const x = rowsX ? f[0] + bb : f[0] + a, z = rowsX ? f[1] + a : f[1] + bb; L.cars.push({ x, z, h: rowsX ? PI / 2 : 0, c: r() }); } }
  // roof clutter: AC units, a stair box, a water heater
  function roofStuff(f, h, r, n) { for (let k = 0; k < n; k++) { const w = 1.2 + r() * 2.2, d = 1 + r() * 1.8, x = lerp(f[0] + 1.5, f[2] - 1.5 - w, r()), z = lerp(f[1] + 1.5, f[3] - 1.5 - d, r()); if (f[2] - f[0] < w + 3 || f[3] - f[1] < d + 3) return;
    L.boxes.push({ x0: x, z0: z, x1: x + w, z1: z + d, y0: h, h: 0.8 + r() * 1.2, st: 7, c: '#bdbdb8', rc: '#a9a9a4', lit: 0, fh: 3, seed: (r() * 999) | 0, roof: 0, col: false }); } }
  function blockInd(b) {
    const r = b.r, W = b.x1 - b.x0, D = b.z1 - b.z0, n = r() < 0.5 ? 1 : 2;
    for (let k = 0; k < n; k++) {
      const x0 = n === 1 ? b.x0 + 4 + r() * 6 : (k ? b.x0 + W / 2 + 2 : b.x0 + 4), x1 = n === 1 ? b.x1 - 4 - r() * 8 : (k ? b.x1 - 4 : b.x0 + W / 2 - 2), z0 = b.z0 + 6 + r() * 8, z1 = b.z1 - 10 - r() * 14;
      if (!fwyClear(x0, z0, x1, z1)) continue;
      const h = 7 + r() * 6; addBox(x0, z0, x1, z1, h, 5, { c: pick(['#b8b2a6', '#a7a39a', '#c4bba8', '#9a9a94', '#b5a58e', '#8f969a'], r()), rc: pick(FLATR, r()), lit: 0.15, fh: h, seed: b.seed + k });
      roofStuff([x0, z0, x1, z1], h, r, 3);
      if (r() < 0.5) { const lot = [x0, z1 + 1.5, x1, b.z1 - 1]; if (lot[3] - lot[1] > 5) { L.flats.push({ x0: lot[0], z0: lot[1], x1: lot[2], z1: lot[3], k: 3 }); for (let x = lot[0] + 4; x < lot[2] - 14; x += 4.2) if (r() < 0.35) { const tc = pick(['#e4e4e0', '#b8705e', '#7d93a8', '#d6c08a', '#f2f2ee'], r()); if (lot[3] - lot[1] >= 13.2) L.boxes.push({ x0: x, z0: lot[1] + 0.5, x1: x + 2.6, z1: lot[1] + 12.5, y0: 0, h: 3.9, st: 7, c: tc, rc: '#cfcfca', lit: 0, fh: 3, seed: 1, roof: 0, col: true, kind: 'truck' }); } } }   // trailers only where they fit the lot
    }
  }
  function blockPark(b) {
    const r = b.r; L.flats.push({ x0: b.x0 + 1, z0: b.z0 + 1, x1: b.x1 - 1, z1: b.z1 - 1, k: r() < 0.4 ? 5 : 4 });
    for (let k = 0; k < 26; k++) { const x = lerp(b.x0 + 4, b.x1 - 4, r()), z = lerp(b.z0 + 4, b.z1 - 4, r()); if (r() < 0.25) addPalm(x, z, 0, 15 + r() * 10, 0); else addTree(x, z, 0, 3 + r() * 4, 6 + r() * 7, r()); }
  }
  function blockMid(b) {
    const r = b.r, n = 1 + ((r() * 3) | 0), W = b.x1 - b.x0;
    for (let k = 0; k < n; k++) {
      const w = W / n, x0 = b.x0 + k * w + 3, x1 = b.x0 + (k + 1) * w - 3, z0 = b.z0 + 4 + r() * 10, z1 = b.z1 - 4 - r() * 18; if (!fwyClear(x0, z0, x1, z1)) continue;
      const pk = r() < 0.2, fl = pk ? 4 + ((r() * 4) | 0) : 4 + ((r() * r() * 22) | 0), h = fl * (pk ? 3 : 3.7) + 1;
      const st = pk ? 6 : pick([2, 3, 3, 4, 2, 3], r());
      addBox(x0, z0, x1, z1, h, st, { c: st === 4 ? pick(GLASS, r()) : pick(WALLS, r()), rc: pick(FLATR, r()), lit: pk ? 0.0 : 0.3 + r() * 0.3, fh: pk ? 3 : 3.7, seed: b.seed + k * 3, tall: h > 22 });
      roofStuff([x0, z0, x1, z1], h, r, 2 + (h > 30 ? 2 : 0));
    }
  }
  // ---- downtown: a tower per block (40+ distinct silhouettes), lower blocks around them, plazas
  function blockTowers(b) {
    const r = b.r, cc = b.type === 'cc', c0 = cc ? LM.centuryCity : { x: 60, z: -70 }, d = hyp(b.cx - c0.x, b.cz - c0.z), R = cc ? 330 : 620;
    if (!fwyClear(b.x0, b.z0, b.x1, b.z1, 10)) { blockMid(b); return; }
    if (!cc && b.i === -2 && b.j === 0) { L.flats.push({ x0: b.x0 + 1, z0: b.z0 + 1, x1: b.x1 - 1, z1: b.z1 - 1, k: 6 }); for (let k = 0; k < 18; k++) { const x = lerp(b.x0 + 6, b.x1 - 6, r()), z = lerp(b.z0 + 6, b.z1 - 6, r()); if (r() < 0.5) addPalm(x, z, 0, 14 + r() * 8, 1); else addTree(x, z, 0, 3 + r() * 2, 6 + r() * 4, r()); } return; }
    const k = Math.pow(sat(1 - d / R), 1.4), tall = r() < 0.25 + k * 0.85;
    if (!tall) { blockMid(b); return; }
    const H = clamp((cc ? 70 : 85) + (cc ? 150 : 250) * k * (0.45 + r() * 0.75), 60, cc ? 225 : 318);
    const W = b.x1 - b.x0, D = b.z1 - b.z0, fw = clamp(26 + r() * 30, 24, W - 14), fd = clamp(26 + r() * 30, 24, D - 14);
    const cx = b.cx + (r() - 0.5) * (W - fw - 12), cz = b.cz + (r() - 0.5) * (D - fd - 12);
    L.towers.push({ x: cx, z: cz, w: fw, d: fd, h: H, shape: (r() * 11) | 0, seed: b.seed, c: pick(GLASS, r()), c2: pick(WALLS, r()), crown: pick(['#ffffff', '#ffd27a', '#7ad8ff', '#ff6a5a', '#a6ff8a', '#ffb0f0'], r()), pad: r() < 0.3 });
    // a podium / lower neighbour in the rest of the block
    if (r() < 0.6) { const px0 = r() < 0.5 ? b.x0 + 3 : cx + fw / 2 + 4, px1 = px0 === b.x0 + 3 ? cx - fw / 2 - 4 : b.x1 - 3; if (px1 - px0 > 10) { const h = 12 + r() * 30; addBox(px0, b.z0 + 4, px1, b.z1 - 4, h, r() < 0.3 ? 6 : 3, { c: pick(WALLS, r()), rc: pick(FLATR, r()), lit: 0.35, fh: 3.6, seed: b.seed + 5, tall: h > 22 }); roofStuff([px0, b.z0 + 4, px1, b.z1 - 4], h, r, 2); } }
  }
  // ---- the hills: ridge roads (winding) with villas, the crest drive
  function layoutHills(r) {
    const roads = [
      // Orchid Drive: from the basin at the canyon's mouth up the east side of the canyon to THE ORCHID
      [[-560, -1600], [-575, -1800], [-540, -1960], [-590, -2080], [-545, -2190], [-600, -2290], [-560, -2380], [-640, -2440], [-690, -2490]],
      // the observatory road
      [[620, -1560], [640, -1800], [700, -1960], [660, -2140], [720, -2320], [680, -2500], [700, -2640]],
      // the crest drive along the ridge
      Array.from({ length: 23 }, (_, k) => { const x = -3000 + k * 270; return [x, ridgeZ(x) + 55 + 25 * Math.sin(k * 1.7)]; }),
      // a canyon road in the west hills
      [[-1700, -1650], [-1680, -1900], [-1760, -2100], [-1700, -2350], [-1780, -2600]],
      [[1500, -1560], [1540, -1820], [1480, -2050], [1560, -2300], [1520, -2560]],
    ];
    for (const pts of roads) {
      const sp = spline(pts, 8), path = []; for (let i = 0; i < sp.x.length; i++) path.push([sp.x[i], ground(sp.x[i], sp.z[i]) + 0.15, sp.z[i]]);
      L.hroads.push({ path, w: 8 });
      // villas every ~70 m, alternating sides
      for (let i = 6; i < sp.x.length - 4; i += 8 + ((r() * 4) | 0)) {
        const sd = (i & 1) ? 1 : -1, h = sp.h[i], nx = Math.cos(h) * sd, nz = -Math.sin(h) * sd, off = 22 + r() * 14, x = sp.x[i] + nx * off, z = sp.z[i] + nz * off;
        if (hyp(x - LM.orchid.x, z - LM.orchid.z) < 160 || hyp(x - LM.observatory.x, z - LM.observatory.z) < 120 || hyp(x - LM.sign.x, z - LM.sign.z) < 140 || hyp(x - LM.canyonLZ.x, z - LM.canyonLZ.z) < 70) continue;
        if (washD(x, z) < 60 && washD(x, z) > -60) continue;
        villa(x, z, h + (sd > 0 ? 0 : PI), r);
      }
    }
  }
  function villa(x, z, h, r) {
    const w = 14 + r() * 12, d = 10 + r() * 8; let y = 1e9, yM = -1e9; for (const [a, b] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [0, 0]]) { const g = ground(x + a, z + b); y = Math.min(y, g); yM = Math.max(yM, g); }
    if (yM - y > 9) return;
    const c = pick(['#f4f1ea', '#ece6da', '#e8e2d2', '#f2eee6', '#d9d4c8', '#cfc6b2'], r()), st = r() < 0.5 ? 3 : 2;
    addBox(x - w / 2, z - d / 2, x + w / 2, z + d / 2, yM - y + 3.6, st, { y0: y - 2, c, rc: '#bcb8ae', lit: 0.7, fh: 3.6, seed: (x * 13) | 0 });
    if (r() < 0.6) addBox(x - w / 2 + 2, z - d / 2 + 1, x + 2, z + d / 2 - 1, 3.2, 4, { y0: yM + 1.6, c: '#8aa0aa', rc: '#c8c4ba', lit: 0.8, fh: 3.2, seed: (z * 7) | 0 });
    const px = x + (r() < 0.5 ? 1 : -1) * (w / 2 + 6), pz = z + (r() - 0.5) * 4; L.flats.push({ x0: px - 5, z0: pz - 2.5, x1: px + 5, z1: pz + 2.5, k: 1, y: ground(px, pz) + 0.12 });
    for (let k = 0; k < 3; k++) { const a = r() * TAU, rr = w * 0.7 + r() * 8, tx2 = x + Math.cos(a) * rr, tz = z + Math.sin(a) * rr; if (r() < 0.5) addPalm(tx2, tz, ground(tx2, tz), 12 + r() * 10, r() < 0.5 ? 0 : 1); else addTree(tx2, tz, ground(tx2, tz), 2 + r() * 2, 7 + r() * 6, 0.9 + r() * 0.1); }
    L.villas.push({ x, z, y: yM });
  }

  /* ---- the landmark set pieces (records + colliders; the meshes are made by the renderer from L.set) */
  const PLANS = () => ({
    tower: (window.HTower && HTower.PLAN) || { size: [46, 46], origin: [140, -120], base: 230.8, floorY: [0, 4, 8, 12], padH: 13.2,
      points: { pad: [-11.5, 13.2, -12.5], crane: [12, 0, 26.5], craneTop: [12, 33, 26.5], overwatch: [75, -18.8, 25], mast: [63, -18.8, 25], queenHeli: [-28.6, 12.4, -12] },
      floorplate: [-23, -23, 23, 23], core: [2, -3, 16, 8], pad: [-23, -23, -0.5, -2.5], overwatchBox: [59, 11, 91, 39] },
    yard: (window.HYard && HYard.PLAN) || { size: [110, 90], origin: [790, 420], points: { gate: [55, 0, 0], washRamp: [-55, 0, 37.5], crane: [-28.25, 9.2, 14], office: [50, 0, -13.5], crusher: [-27, 0, -21], tower: [-32.3, 6, -15.5], shed: [23, 0, 16], northGate: [40, 0, -45], street: [66, 0, 0] },
      walls: { h: 3.6, gate: [-4.8, 4.8], northGate: [36, 44], washGate: [33.5, 41.5] }, crane: { x0: -53, x1: -3.5, z: 14, y: 9.2, legZ: 3 }, shed: [12, 8, 34, 24, 6.5], office: [46, -18, 54, -9, 3], crusher: [-32, -24, -22, -18, 3.4] },
  });
  const col = (minX, minZ, maxX, maxZ, y0, y1, kind, flat) => { const c = { minX, minZ, maxX, maxZ, y0, y1, flat: flat !== false, kind: kind || 'building' }; L.cols.push(c); return c; };
  function layoutLand() {
    const P = PLANS(), S = L.set = {};
    // COBRA TOWER: 58 finished floors of dark glass, three unfinished ones on top (floor 58-60 + the roof deck), the pad, the climbing crane
    { const tp = P.tower, ox = tp.origin[0], oz = tp.origin[1], B = tp.base, fp = tp.floorplate, pad = tp.pad, ptop = B + tp.padH;
      S.cobra = { x: ox, z: oz, base: B, fp, pad: [ox + pad[0], oz + pad[1], ox + pad[2], oz + pad[3]], padY: ptop, floors: tp.floorY.map(y => B + y), core: tp.core,
        crane: [ox + tp.points.crane[0], oz + tp.points.crane[2]], craneTop: B + tp.points.craneTop[1], queen: tp.points.queenHeli ? [ox + tp.points.queenHeli[0], B + tp.points.queenHeli[1], oz + tp.points.queenHeli[2]] : null };
      col(ox + fp[0], oz + fp[1], ox + fp[2], oz + fp[3], 0, B, 'building');
      for (let k = 1; k < tp.floorY.length; k++) col(ox + fp[0], oz + fp[1], ox + fp[2], oz + fp[3], B + tp.floorY[k] - 0.35, B + tp.floorY[k], 'building');
      col(ox + tp.core[0], oz + tp.core[1], ox + tp.core[2], oz + tp.core[3], B, B + tp.floorY[3] + 3.2, 'building');           // the core rises past the roof
      col(S.cobra.pad[0], S.cobra.pad[1], S.cobra.pad[2], S.cobra.pad[3], ptop - 0.6, ptop, 'building');
      const cx = S.cobra.crane[0], cz = S.cobra.crane[1]; col(cx - 1.4, cz - 1.4, cx + 1.4, cz + 1.4, 0, S.cobra.craneTop, 'crane', false);
      // the overwatch tower (Yoav's nest) with its lattice mast
      const ob = tp.overwatchBox, yy = B + tp.points.overwatch[1];
      S.over = { x0: ox + ob[0], z0: oz + ob[1], x1: ox + ob[2], z1: oz + ob[3], y: yy, mast: [ox + tp.points.mast[0], oz + tp.points.mast[2]] };
      col(S.over.x0, S.over.z0, S.over.x1, S.over.z1, 0, yy, 'building'); col(S.over.mast[0] - 1.5, S.over.mast[1] - 1.5, S.over.mast[0] + 1.5, S.over.mast[1] + 1.5, yy, B + 20, 'crane', false); S.over.mastTop = B + 20; }
    // the sky-bridge between two towers across 3rd Street (z = -60): fly under it
    { const sb = LM.skybridge; S.sky = { a: { x: sb.x, z: -112, w: 40, d: 40, h: 214 }, b: { x: sb.x, z: -8, w: 40, d: 38, h: 182 }, y0: sb.y0, y1: sb.y1, w: sb.w };
      for (const t of [S.sky.a, S.sky.b]) L.towers.push({ x: t.x, z: t.z, w: t.w, d: t.d, h: t.h, shape: t === S.sky.a ? 1 : 0, seed: t === S.sky.a ? 71 : 72, c: '#5c7488', c2: '#d7d2c6', crown: '#7ad8ff', pad: false, fixed: true });
      col(sb.x - sb.w / 2, S.sky.a.z + S.sky.a.d / 2, sb.x + sb.w / 2, S.sky.b.z - S.sky.b.d / 2, sb.y0, sb.y1, 'bridge'); }
    // THE BOWL (stadium) with its light towers; the golf course; the rail yard
    { const s = LM.stadium; S.bowl = { x: s.x, z: s.z, rx: 120, rz: 92, h: 34 }; col(s.x - 120, s.z - 92, s.x + 120, s.z + 92, 0, 16, 'building');
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = s.x + a * 128, z = s.z + b * 100; col(x - 1.5, z - 1.5, x + 1.5, z + 1.5, 0, 52, 'crane', false); } }
    { S.rail = []; const r = rng(55); for (let k = 0; k < 9; k++) { const x = RAILR.x0 + 14 + k * 12.5; let z = RAILR.z0 + 30 + r() * 80; while (z < RAILR.z1 - 60) { const n = 3 + ((r() * 9) | 0), len = n * 17.5; if (r() < 0.6) { S.rail.push({ x, z0: z, z1: Math.min(RAILR.z1 - 40, z + len), c: r() }); col(x - 1.6, z, x + 1.6, Math.min(RAILR.z1 - 40, z + len), 0, 4.3, 'building'); } z += len + 15 + r() * 120; } } }
    // the port: the quay, container stacks, gantry cranes; GOLDEN PELICAN alongside with her deck pad clear
    { const r = rng(91); S.stacks = []; S.cranes = []; const CW = 2.6, CL = 12.4, zq = HB.z - 96;
      // blocks of nx columns (2.6 m) x nz containers (12.4 m) on the container grid (the stack shader draws the seams by world position), 9 m lanes
      // between them, 16 m between rows, a cross lane now and then; the quay apron (the cranes' rails) and the wash stay clear
      for (let bx = PORTR.x0 + 40; bx < PORTR.x1 - 60;) { const nx = 6 + ((r() * 3) | 0), w = nx * CW; if (r() < 0.1) { bx += 32; continue; }
        for (let bz = PORTR.z0 + 46; ;) { const nz = 4 + ((r() * 2) | 0), d = nz * CL; if (bz + d > zq) break;
          const x0 = Math.round(bx / CW) * CW, z0 = Math.round(bz / CL) * CL, cx = x0 + w / 2, cz = z0 + d / 2;
          const wet = Math.min(Math.abs(washD(x0, z0)), Math.abs(washD(x0 + w, z0)), Math.abs(washD(x0, z0 + d)), Math.abs(washD(x0 + w, z0 + d)), Math.abs(washD(cx, cz))) < WASH.lip + 14;
          if (!(cx < 120 && cz < 2800) && !wet && r() > 0.07) { const lev = []; for (let a = 0; a < nx; a++) lev.push(1 + ((r() * 4.3) | 0));
            S.stacks.push({ x: cx, z: cz, x0, z0, nx, nz, lev, seed: (r() * 999) | 0 }); col(x0, z0, x0 + w, z0 + d, 0, Math.max(...lev) * 2.6, 'container'); }
          bz += d + 16; }
        bx += w + 9; }
      for (let i = 0; i < 11; i++) { const x = PORTR.x0 + 140 + i * 165, z = HB.z - 14; if (Math.abs(x - LM.ship.x) < 110 || x > PORTR.x1 - 30) continue; S.cranes.push({ x, z, c: i % 3 === 1 ? '#3a6aa8' : '#c8482a' });
        for (const sx of [-9, 9]) for (const sz of [-9, 9]) col(x + sx - 0.9, z + sz - 0.9, x + sx + 0.9, z + sz + 0.9, 0, 46, 'crane', false); col(x - 10, z - 12, x + 10, z + 50, 44, 50, 'crane'); }
      // high masts (30 m, LED heads) on a 130 x 120 m grid in the lanes
      S.masts = []; for (let x = PORTR.x0 + 70; x < PORTR.x1 - 40; x += 130) for (let z = PORTR.z0 + 70; z < HB.z - 60; z += 120) { let mx = x, mz = z;
        for (const st of S.stacks) if (mx > st.x0 - 2 && mx < st.x0 + st.nx * 2.6 + 2 && mz > st.z0 - 2 && mz < st.z0 + st.nz * 12.4 + 2) mx = st.x0 - 4.5;
        if (Math.abs(washD(mx, mz)) < WASH.lip + 4) continue; S.masts.push([mx, mz]); col(mx - 0.4, mz - 0.4, mx + 0.4, mz + 0.4, 0, 31, 'crane', false); }
      const sh = LM.ship; S.ship = { x: sh.x, z: sh.z, len: 210, beam: 32, deck: sh.deckY, x0: sh.x - 110, x1: sh.x + 100 };
      col(S.ship.x0, sh.z - 16, S.ship.x1, sh.z + 16, -9, sh.deckY, 'ship');
      col(sh.x + 60, sh.z - 14, sh.x + 92, sh.z + 14, sh.deckY, sh.deckY + 22, 'ship');                         // the bridge house aft (east)
      // deck cargo: bays of 12.4 m along the hull, ten boxes across, two or three high; the pad amidships (x 408..432) stays clear
      S.bays = [[-80, 2], [-66, 3], [-52, 3], [-38, 2], [16, 3], [30, 2], [44, 2]].map(b => ({ x0: sh.x + b[0], lev: b[1] }));
      for (const b of S.bays) col(b.x0, sh.z - 13, b.x0 + 12.4, sh.z + 13, sh.deckY, sh.deckY + 2.6 * b.lev, 'container'); }
    // the pier and the SUNWHEEL
    { const z = LM.pier.z, x0 = coastX(z) + 60, x1 = LM.sunwheel.x - 120; S.pier = { z, x0, x1, y: 5, w: 16 };
      col(x1, z - 8, x0, z + 8, 0, 5, 'pier'); const sw = LM.sunwheel; col(sw.x - 3, sw.z - sw.r, sw.x + 3, sw.z + sw.r, sw.y - sw.r, sw.y + sw.r, 'crane', false); }
    // the airport: the runway, the apron, the terminal, the tower, hangars; the jet (4X-GEF) parked off the pad
    { const ap = LM.airport; S.air = { rx: LM.runwayX, z0: 300, z1: 2520, apron: [2560, 980, 2880, 1560], term: [2420, 1020, 2520, 1480], tower: [2560, 900], hangars: [[2600, 1700, 70, 55], [2700, 1700, 70, 55], [2600, 760, 70, 55]], jet: { x: 2770, z: 1160, h: -PI / 2 } };
      col(2420, 1020, 2520, 1480, 0, 16, 'building'); col(2554, 894, 2566, 906, 0, 42, 'building');
      for (const hg of S.air.hangars) col(hg[0] - hg[2] / 2, hg[1] - hg[3] / 2, hg[0] + hg[2] / 2, hg[1] + hg[3] / 2, 0, 18, 'building');
      const j = S.air.jet; S.air.jetCols = [col(j.x - 15, j.z - 1.6, j.x + 15, j.z + 1.6, 1.5, 4.4, 'building', false), col(j.x - 2.5, j.z - 14, j.x + 4.2, j.z + 14, 2.0, 2.8, 'building', false), col(j.x + 11, j.z - 0.3, j.x + 15, j.z + 0.3, 4.4, 9.3, 'building', false)]; void ap; }
    // the garage (HRide's end) with its lot; JACKAL SALVAGE's walls, shed, office, crane and crusher from the yard's PLAN
    { S.garage = { x0: 1594, z0: 652, x1: 1631, z1: 698, h: 8.5 }; col(1594, 652, 1631, 698, 0, 8.5, 'building');
      // Sunny's lot (GARAGER): barbed fences on its east and south edges (the gate at x 1638..1662 open: the van comes in at x 1650), containers
      // at the east fence (colliders), pallets, drums and tyres, a dumpster on the garage's south wall, four parked cars south of it; the pad
      // (r 16 round LM.garage), the van's way in and the door's forecourt stay clear
      // (one opts per kind: every distinct prop + opts is its own instanced draw; ~9 calls in all, on every tier: the containers collide)
      const GP = S.garageProps = [], FO = { len: 11, h: 2.6, barbed: true }, fence = (x, z, h) => GP.push({ name: 'fence', x, y: 0, z, h, opts: FO });
      for (let k = 0; k < 7; k++) fence(1673.5, 655 + k * 11, PI / 2); for (let k = 0; k < 4; k++) fence(1597.5 + k * 11, 726.6, 0); fence(1668, 726.6, 0);
      for (const [x, z, y] of [[1669.6, 659, 0], [1669.6, 672, 0], [1669.6, 659, 2.59]]) { GP.push({ name: 'container', x, y, z, h: 0, opts: { color: 1, len: 12, lod: 1 } }); if (!y) col(x - 1.22, z - 6.1, x + 1.22, z + 6.1, 0, z === 659 ? 5.2 : 2.6, 'building'); }
      for (const [nm, x, z, h] of [['pallets', 1657, 655, 0.3], ['pallets', 1660, 657.5, 1.2], ['drum', 1663.4, 682, 0], ['drum', 1664.4, 681.2, 0.7], ['tyres', 1655, 662, 0],
        ['dumpster', 1606, 699.4, 0], ['tyres', 1612, 700.2, 0], ['drum', 1615, 700, 0], ['pallets', 1622, 702, 1.57], ['tyres', 1667, 720, 0], ['pallets', 1669, 714, 0]]) GP.push({ name: nm, x, y: 0, z, h, opts: { pallets: { n: 4 }, drum: { color: 2 }, tyres: { n: 4 }, dumpster: { color: 0 } }[nm] });
      for (let k = 0; k < 4; k++) L.cars.push({ x: 1600 + k * 6.6, z: 717, h: (k % 2) * PI, c: h2(k, 7, 17) }); }
    { const yp = P.yard, ox = yp.origin[0], oz = yp.origin[1], hx = yp.size[0] / 2, hz = yp.size[1] / 2, wh = yp.walls.h; S.yard = { ox, oz, hx, hz, wh, plan: yp };
      const gate = yp.walls.gate, ng = yp.walls.northGate, wg = yp.walls.washGate, t = 0.4;
      col(ox - hx, oz - hz - t, ox + ng[0], oz - hz + t, 0, wh, 'wall'); col(ox + ng[1], oz - hz - t, ox + hx, oz - hz + t, 0, wh, 'wall');   // north wall + gate
      col(ox - hx, oz + hz - t, ox + hx, oz + hz + t, 0, wh, 'wall');                                                                      // south
      col(ox + hx - t, oz - hz, ox + hx + t, oz + gate[0], 0, wh, 'wall'); col(ox + hx - t, oz + gate[1], ox + hx + t, oz + hz, 0, wh, 'wall'); // east + the street gate
      col(ox - hx - t, oz - hz, ox - hx + t, oz + wg[0], 0, wh, 'wall'); col(ox - hx - t, oz + wg[1], ox - hx + t, oz + hz, 0, wh, 'wall');   // west (the wash bank) + the ramp gate
      const sh = yp.shed; col(ox + sh[0], oz + sh[1], ox + sh[2], oz + sh[3], 0, sh[4], 'building'); const of = yp.office; col(ox + of[0], oz + of[1], ox + of[2], oz + of[3], 0, of[4], 'building');
      const cr = yp.crusher; col(ox + cr[0], oz + cr[1], ox + cr[2], oz + cr[3], 0, cr[4], 'building');
      const cn = yp.crane; col(ox + cn.x0 - 1, oz + cn.z - cn.legZ - 1, ox + cn.x1 + 1, oz + cn.z + cn.legZ + 1, cn.y - 0.6, cn.y + 0.6, 'crane'); }
    // the hills: THE ORCHID (club + terraces + the greenhouse), the canyon landing zone, the observatory, the sign
    { const o = LM.orchid, g = LM.greenhouse; S.orchid = { x: o.x, z: o.z, y: o.y, gh: g, open: false };
      col(o.x - 46, o.z + 4, o.x + 40, o.z + 40, o.y - 6, o.y + 11, 'building');                 // the club house (south of the greenhouse, facing the city)
      col(o.x + 18, o.z - 30, o.x + 56, o.z + 4, o.y - 4, o.y + 7.5, 'building');                 // the guest wing
      S.orchid.ghRoof = col(g.x - g.w / 2, g.z - g.d / 2, g.x + g.w / 2, g.z + g.d / 2, g.y, g.y + g.ridge, 'greenhouse');
      const ob = LM.observatory; S.obs = { x: ob.x, z: ob.z, y: ob.y }; col(ob.x - 42, ob.z - 14, ob.x + 42, ob.z + 14, ob.y - 3, ob.y + 15, 'building'); col(ob.x - 11, ob.z - 11, ob.x + 11, ob.z + 11, ob.y + 15, ob.y + 30, 'building');
      S.sign = { x: LM.sign.x, z: LM.sign.z, y: LM.sign.y }; }
    // the hill roads' villas' collider boxes were added by addBox; the pads' clearings
    S.lz = { x: LM.canyonLZ.x, z: LM.canyonLZ.z, y: LM.canyonLZ.y };
  }

  /* ---- the bridges over the wash: where a street crosses it (records + colliders) */
  function layoutBridges() {
    const bridge = (ax, az, bx, bz, w) => {
      let t0 = -1, t1 = -1; for (let k = 0; k <= 200; k++) { const t = k / 200, d = washD(lerp(ax, bx, t), lerp(az, bz, t)); if (Math.abs(d) < WASH.lip + 2) { if (t0 < 0) t0 = t; t1 = t; } } if (t0 < 0) return;
      const x0 = lerp(ax, bx, t0), z0 = lerp(az, bz, t0), x1 = lerp(ax, bx, t1), z1 = lerp(az, bz, t1), L2 = hyp(x1 - x0, z1 - z0) || 1, ux = (x1 - x0) / L2, uz = (z1 - z0) / L2, nx = -uz * w / 2, nz = ux * w / 2;
      const e0x = x0 - ux * 4, e0z = z0 - uz * 4, e1x = x1 + ux * 4, e1z = z1 + uz * 4;
      col(Math.min(e0x, e1x) - Math.abs(nx), Math.min(e0z, e1z) - Math.abs(nz), Math.max(e0x, e1x) + Math.abs(nx), Math.max(e0z, e1z) + Math.abs(nz), -1.3, 0.04, 'bridge');
      L.bridges.push({ x0, z0, x1, z1, w, e0x, e0z, e1x, e1z, nx, nz }); };
    for (let j = GRID.j0; j <= GRID.j1; j++) for (let i = GRID.i0; i < GRID.i1; i++) if (L.hsAt(i, j) === 2) bridge(GX(i), GZ(j), GX(i + 1), GZ(j), ROW(artZ(j)));
    for (let i = GRID.i0; i <= GRID.i1; i++) for (let j = GRID.j0; j < GRID.j1; j++) if (L.vsAt(i, j) === 2) bridge(GX(i), GZ(j), GX(i), GZ(j + 1), ROW(artX(i)));
  }

  /* ---- street lamps (records): both sides of arterials every 32 m, one side of local streets every 42 m, wash bridges lit */
  function layoutLamps() {
    const out = []; const push = (x, z, k, h) => { if (reserved(x, z) === 'wash') return; out.push(x, z, k, h); };   // x, z, kind (1 = LED arterial), heading (the arm points at the road)
    for (let j = GRID.j0; j <= GRID.j1; j++) for (let i = GRID.i0; i < GRID.i1; i++) { const s = L.hsAt(i, j); if (!s) continue; const a = artZ(j), z = GZ(j), off = ROAD(a) / 2 + 1.4, st = a ? 32 : 42;
      for (let x = GX(i) + (a ? 16 : 21); x < GX(i + 1) - 8; x += st) { push(x, z - off, a ? 1 : 0, 0); if (a) push(x + st / 2, z + off, 1, PI); } }
    for (let i = GRID.i0; i <= GRID.i1; i++) for (let j = GRID.j0; j < GRID.j1; j++) { const s = L.vsAt(i, j); if (!s) continue; const a = artX(i), x = GX(i), off = ROAD(a) / 2 + 1.4, st = a ? 32 : 42;
      for (let z = GZ(j) + (a ? 16 : 21); z < GZ(j + 1) - 8; z += st) { push(x + off, z, a ? 1 : 0, -PI / 2); if (a) push(x - off, z + st / 2, 1, PI / 2); } }
    L.lampPos = new Float32Array(out);
  }

  /* ---- colliders: a spatial hash of 64 m cells */
  const CH = { s: 64, m: new Map(), q: 1 };
  const ckey = (cx, cz) => (cx + 512) * 4096 + (cz + 512);
  function hashCols() {
    CH.m.clear();
    for (let n = 0; n < L.cols.length; n++) { const c = L.cols[n]; c.q = 0; const x0 = Math.floor(c.minX / CH.s), x1 = Math.floor(c.maxX / CH.s), z0 = Math.floor(c.minZ / CH.s), z1 = Math.floor(c.maxZ / CH.s);
      for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) { const k = ckey(a, b); let l = CH.m.get(k); if (!l) CH.m.set(k, l = []); l.push(c); } }
  }
  function solids(x, z, r, out) {
    out.length = 0; const q = ++CH.q, x0 = Math.floor((x - r) / CH.s), x1 = Math.floor((x + r) / CH.s), z0 = Math.floor((z - r) / CH.s), z1 = Math.floor((z + r) / CH.s);
    for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) { const l = CH.m.get(ckey(a, b)); if (!l) continue;
      for (let i = 0; i < l.length; i++) { const c = l[i]; if (c.q === q || c.off) continue; c.q = q; if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) out.push(c); } }
    return out.length;
  }
  const MATK = { building: 'concrete', bridge: 'concrete', ship: 'metal', crane: 'metal', container: 'metal', wall: 'concrete', pier: 'wood', greenhouse: 'glass', fwy: 'concrete', truck: 'metal' };
  const _hit = { t: 0, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, mat: 'concrete', col: null };
  function rayBox(c, ox, oy, oz, dx, dy, dz, best) {
    let t0 = 0, t1 = best, ax = -1, sg = 0;
    for (let a = 0; a < 3; a++) { const o1 = a === 0 ? ox : a === 1 ? oy : oz, d1 = a === 0 ? dx : a === 1 ? dy : dz, mn = a === 0 ? c.minX : a === 1 ? c.y0 : c.minZ, mx = a === 0 ? c.maxX : a === 1 ? c.y1 : c.maxZ;
      if (Math.abs(d1) < 1e-9) { if (o1 < mn || o1 > mx) return -1; continue; }
      let ta = (mn - o1) / d1, tb = (mx - o1) / d1, s = -1; if (ta > tb) { const q = ta; ta = tb; tb = q; s = 1; } if (ta > t0) { t0 = ta; ax = a; sg = s; } if (tb < t1) t1 = tb; if (t0 > t1) return -1; }
    if (ax < 0) return -1; _rb.ax = ax; _rb.sg = sg; return t0;
  }
  const _rb = { ax: 0, sg: 0 };
  // ray(o, d, max): colliders (grid walk over the 64 m cells the ray crosses) then the terrain / the sea / the wash; the result is reused
  function ray(o, d, max) {
    let best = max === undefined ? 1e9 : max, hit = false, nx = 0, ny = 1, nz = 0, mat = 'concrete', hc = null; const ox = o.x, oy = o.y, oz = o.z, dx = d.x, dy = d.y, dz = d.z, q = ++CH.q;
    // walk the cells along the xz projection
    const lxz = hyp(dx, dz), S = CH.s; let cx = Math.floor(ox / S), cz = Math.floor(oz / S);
    const stx = dx > 0 ? 1 : -1, stz = dz > 0 ? 1 : -1, tdx = Math.abs(dx) > 1e-9 ? S / Math.abs(dx) : 1e18, tdz = Math.abs(dz) > 1e-9 ? S / Math.abs(dz) : 1e18;
    let tmx = Math.abs(dx) > 1e-9 ? ((dx > 0 ? (cx + 1) * S - ox : ox - cx * S) / Math.abs(dx)) : 1e18, tmz = Math.abs(dz) > 1e-9 ? ((dz > 0 ? (cz + 1) * S - oz : oz - cz * S) / Math.abs(dz)) : 1e18;
    for (let step = 0; step < 400; step++) {
      const l = CH.m.get(ckey(cx, cz));
      if (l) for (let i = 0; i < l.length; i++) { const c = l[i]; if (c.q === q || c.off) continue; c.q = q; const t = rayBox(c, ox, oy, oz, dx, dy, dz, best); if (t > 0 && t < best) { best = t; hit = true; hc = c; nx = _rb.ax === 0 ? _rb.sg : 0; ny = _rb.ax === 1 ? _rb.sg : 0; nz = _rb.ax === 2 ? _rb.sg : 0; mat = MATK[c.kind] || 'concrete'; } }
      const tn = Math.min(tmx, tmz); if (tn > best || lxz < 1e-9) break;
      if (tmx < tmz) { tmx += tdx; cx += stx; } else { tmz += tdz; cz += stz; }
    }
    // the ground: march the height field (coarse, then refine)
    let t = 0, prev = 0; for (let k = 0; k < 160 && t < best; k++) { const px = ox + dx * t, py = oy + dy * t, pz = oz + dz * t, gh = ground(px, pz), dh = py - gh;
      if (dh < 0.05) { let a = prev, b = t; for (let r = 0; r < 6; r++) { const m = (a + b) / 2; if (oy + dy * m - ground(ox + dx * m, oz + dz * m) < 0.05) b = m; else a = m; } best = b; hit = true; hc = null;
        const hx = ox + dx * b, hz = oz + dz * b, e = 1.5, gx = ground(hx + e, hz) - ground(hx - e, hz), gz = ground(hx, hz + e) - ground(hx, hz - e), ln = hyp(gx, 2 * e, gz); nx = -gx / ln; ny = 2 * e / ln; nz = -gz / ln;
        const gy = oy + dy * b; mat = gy <= SEA_Y + 0.15 && isSea(hx, hz) ? 'water' : (Math.abs(washD(hx, hz)) < WASH.low + 0.3 && gy < -WASH.depth + 0.5) ? 'water' : coastS(hx, hz) < 150 && coastS(hx, hz) > -5 ? 'sand' : (hz < footZ(hx) + 30 ? 'dirt' : 'concrete'); break; }
      if (dy >= 0 && dh > 420) break; prev = t; t += Math.max(0.5, dh * (dy < -0.05 ? Math.min(1, 0.5 / -dy + 0.3) : 0.8)); }
    if (!hit) return null; _hit.t = best; _hit.x = ox + dx * best; _hit.y = oy + dy * best; _hit.z = oz + dz * best; _hit.nx = nx; _hit.ny = ny; _hit.nz = nz; _hit.mat = mat; _hit.col = hc; return _hit;
  }

  /* ---- the road graph: the grid's intersections, the boulevards, the freeways (nodes every ~200 m, ramps every ~1 km), the wash (from the yard ramp
     down to the harbour), the hill roads and the extra pieces (the yard's street, the airport's road); route() is A* */
  function layoutRoads() {
    const nodes = [], edges = [], at = new Map(), adj = [];
    const node = (x, z, y, key) => { if (key !== undefined && at.has(key)) return at.get(key); const n = nodes.length; nodes.push({ x, y: y === undefined ? ground(x, z) : y, z }); adj.push([]); if (key !== undefined) at.set(key, n); return n; };
    const edge = (a, b, w, kind) => { if (a === b) return; const e = { a, b, w, kind, len: hyp(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z) }; edges.push(e); adj[a].push(edges.length - 1); adj[b].push(edges.length - 1); return e; };
    const gk = (i, j) => 'g' + i + ',' + j;
    for (let j = GRID.j0; j <= GRID.j1; j++) for (let i = GRID.i0; i < GRID.i1; i++) { if (!L.hsAt(i, j)) continue; const a = artZ(j); edge(node(GX(i), GZ(j), 0, gk(i, j)), node(GX(i + 1), GZ(j), 0, gk(i + 1, j)), ROAD(a), a ? 'boulevard' : 'street'); }
    for (let i = GRID.i0; i <= GRID.i1; i++) for (let j = GRID.j0; j < GRID.j1; j++) { if (!L.vsAt(i, j)) continue; const a = artX(i); edge(node(GX(i), GZ(j), 0, gk(i, j)), node(GX(i), GZ(j + 1), 0, gk(i, j + 1)), ROAD(a), a ? 'boulevard' : 'street'); }
    const nearGrid = (x, z, R) => { let b = -1, bd = R * R; for (let n = 0; n < nodes.length; n++) { const d = (nodes[n].x - x) ** 2 + (nodes[n].z - z) ** 2; if (d < bd) { bd = d; b = n; } } return b; };
    // the freeways: nodes every 40 samples (200 m); an on-ramp to the nearest intersection every 5th node
    for (const f of FWY) { let prev = -1, k = 0; for (let i = 0; i < f.n; i += 40) { if (f.y[i] < -50) { prev = -1; continue; } const n = node(f.sp.x[i], f.sp.z[i], f.y[i]); if (prev >= 0) edge(prev, n, f.W, 'freeway'); prev = n;
      if ((k++ % 5) === 2 || f.y[i] < 1) { const g = nearGrid(f.sp.x[i], f.sp.z[i], 160); if (g >= 0) edge(n, g, 8, 'freeway'); } } }
    // the wash: its bed from the culvert to the harbour mouth; in at the yard ramp, out at the bridges' ends every ~1.2 km
    { let prev = -1; for (let z = Math.ceil(LM.wash[0][1] / 100) * 100; z <= 3100; z += 100) { const x = washX(z), n = node(x, z, -WASH.depth + 0.1); if (prev >= 0) edge(prev, n, 40, 'wash'); prev = n;
      if (Math.abs(z - 500) < 50) { const top = node(LM.yard.x - 55 + 6, 548, 0, 'yardRamp'); edge(n, top, 10, 'wash'); const gate = node(LM.yard.x + 55 + 4, LM.yard.z, 0, 'yardGate'); edge(top, gate, 8, 'street'); } } }
    // the yard's street (x = 856) between the grid lines and the gate; the garage's lot; the airport road
    { const y0 = node(856, 340, 0), y1 = node(856, 440, 0), g = node(LM.yard.x + 55 + 4, LM.yard.z, 0, 'yardGate'); edge(y0, y1, 12, 'street'); edge(y1, g, 10, 'street');
      const a = nearGrid(881, 340, 30), b = nearGrid(881, 440, 30); if (a >= 0) edge(y0, a, 12, 'street'); if (b >= 0) edge(y1, b, 12, 'street');
      const ga = node(LM.garage.x, LM.garage.z, 0), gb = nearGrid(1650, 740, 80); if (gb >= 0) edge(ga, gb, 10, 'street');
      const a0 = nearGrid(2381, 1340, 30), a1 = node(2560, 1340, 0), a2 = node(LM.airport.x, LM.airport.z, 0); if (a0 >= 0) edge(a0, a1, 22, 'boulevard'); edge(a1, a2, 22, 'boulevard'); }
    // the hill roads (street)
    for (const hr of L.hroads) { let prev = -1; for (let i = 0; i < hr.path.length; i += 6) { const p = hr.path[i], n = node(p[0], p[2], p[1]); if (prev >= 0) edge(prev, n, hr.w, 'street'); else { const g = nearGrid(p[0], p[2], 140); if (g >= 0) edge(n, g, hr.w, 'street'); } prev = n; } }
    // a coarse index for nearest-node lookups (200 m cells)
    const idx = new Map(); nodes.forEach((n, i) => { const k = Math.floor(n.x / 200) * 1000 + Math.floor(n.z / 200); let l = idx.get(k); if (!l) idx.set(k, l = []); l.push(i); });
    // the connected pieces: nearest() only answers nodes of the largest one, so a route never starts on an island; noFwy skips nodes whose every edge is freeway
    const comp = new Int32Array(nodes.length).fill(-1), csz = []; for (let n0 = 0; n0 < nodes.length; n0++) { if (comp[n0] >= 0) continue; const id = csz.length, st = [n0]; comp[n0] = id; let k = 0;
      while (st.length) { const n = st.pop(); k++; for (const ei of adj[n]) { const ed = edges[ei], m = ed.a === n ? ed.b : ed.a; if (comp[m] < 0) { comp[m] = id; st.push(m); } } } csz.push(k); }
    const main = csz.indexOf(Math.max(...csz)), fwyOnly = new Uint8Array(nodes.length); for (let n = 0; n < nodes.length; n++) fwyOnly[n] = adj[n].every(ei => edges[ei].kind === 'freeway') ? 1 : 0;
    const nearest = (x, z, noFwy) => { let b = -1, bd = 1e18; const cx = Math.floor(x / 200), cz = Math.floor(z / 200); for (let r = 0; r < 16 && (b < 0 || (r - 1) * 200 < Math.sqrt(bd)); r++) { for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { if (Math.max(Math.abs(a), Math.abs(c)) !== r) continue; const l = idx.get((cx + a) * 1000 + cz + c); if (!l) continue; for (const n of l) { if (comp[n] !== main || (noFwy && fwyOnly[n])) continue; const d = (nodes[n].x - x) ** 2 + (nodes[n].z - z) ** 2; if (d < bd) { bd = d; b = n; } } } } return b; };
    // A*: the cost is length (boulevards x 0.8, freeways x 0.5, the wash x 0.9)
    const COST = { street: 1, boulevard: 0.8, freeway: 0.5, wash: 0.9 };
    const route = (ax, az, bx, bz, o) => { o = o || EMPTY; const s = nearest(ax, az, true), e = nearest(bx, bz, true); if (s < 0 || e < 0) return [];
      const N = nodes.length, g = new Float64Array(N).fill(1e18), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N), open = [s]; g[s] = 0; const h = n => hyp(nodes[n].x - nodes[e].x, nodes[n].z - nodes[e].z) * 0.5;
      const fs = new Float64Array(N).fill(1e18); fs[s] = h(s);
      while (open.length) { let bi = 0; for (let i = 1; i < open.length; i++) if (fs[open[i]] < fs[open[bi]]) bi = i; const n = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (n === e) break; if (done[n]) continue; done[n] = 1;
        for (const ei of adj[n]) { const ed = edges[ei]; if (o.avoid && o.avoid.indexOf(ed.kind) >= 0) continue; const m = ed.a === n ? ed.b : ed.a; if (done[m]) continue; const c = g[n] + ed.len * (COST[ed.kind] || 1); if (c < g[m]) { g[m] = c; prev[m] = n; fs[m] = c + h(m); open.push(m); } } }
      const out = []; for (let n = e; n >= 0; n = prev[n]) { out.unshift([nodes[n].x, nodes[n].y, nodes[n].z]); if (n === s) break; } return out; };
    L.roads = { nodes, edges, route, nearest, pieces: csz.length };
  }
  // the pads (ids of the shared table)
  function layoutPads() {
    const S = L.set, c = S.cobra;
    L.pads = [
      { id: 'tower', x: (c.pad[0] + c.pad[2]) / 2, y: c.padY, z: (c.pad[1] + c.pad[3]) / 2, r: 10, h: PI / 2 },
      { id: 'overwatch', x: LM.overwatch.x, y: LM.overwatch.y, z: LM.overwatch.z, r: 12, h: 0 },
      { id: 'garage', x: LM.garage.x, y: 0, z: LM.garage.z, r: 14, h: 0 },
      { id: 'canyon', x: LM.canyonLZ.x, y: LM.canyonLZ.y, z: LM.canyonLZ.z, r: 16, h: 0 },
      { id: 'orchid', x: LM.greenhouse.x, y: LM.greenhouse.y + LM.greenhouse.ridge + 30, z: LM.greenhouse.z, r: 12, h: 0, hover: true },
      { id: 'ship', x: LM.ship.x, y: LM.ship.deckY, z: LM.ship.z, r: 14, h: PI / 2 },
      { id: 'airport', x: LM.airport.x, y: 0, z: LM.airport.z, r: 16, h: 0 },
    ];
  }
  // the freeway decks' colliders (12 m pieces) and their columns
  function layoutFwyCols() {
    for (const f of FWY) for (let i = 0; i < f.n - 2; i += 2) { const y = Math.min(f.y[i], f.y[i + 2]); if (y < 2.5) continue; const hw = f.W / 2;
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const k of [i, i + 2]) { const h = f.sp.h[k], nx = Math.cos(h), nz = -Math.sin(h); for (const s of [-1, 1]) { const x = f.sp.x[k] + nx * hw * s, z = f.sp.z[k] + nz * hw * s; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } }
      // a diagonal piece's box is shrunk a little so its corners do not reach far past the deck
      const sh = Math.abs(Math.sin(2 * f.sp.h[i])) * hw * 0.35; col(x0 + sh, z0 + sh, x1 - sh, z1 - sh, y - 1.6, Math.max(f.y[i], f.y[i + 2]), 'fwy');
      if (i % 6 === 0 && y > 5) { const h = f.sp.h[i], nx = Math.cos(h), nz = -Math.sin(h); for (const s of [-0.3, 0.3]) { const x = f.sp.x[i] + nx * f.W * s, z = f.sp.z[i] + nz * f.W * s; col(x - 1, z - 1, x + 1, z + 1, 0, y - 1.6, 'fwy'); } } }
  }

  /* ======================================================================= the renderer: textures */
  let TH = null;                                 // THREE (Heist.T)
  const R = { own: [], scene: null, H: null, q: 'high', tiles: [], mats: {}, tex: {} };   // everything GPU-side of the current build
  const keep = x => { R.own.push(x); return x; };
  // an InstancedMesh's colour buffer sized to its capacity, white (r128's setColorAt sizes it by .count: after count = 0 it was
  // empty and every instance drew black — the fighters, the near people and every instanced car)
  const icol = im => { im.instanceColor = new TH.InstancedBufferAttribute(new Float32Array(im.instanceMatrix.count * 3).fill(1), 3); return im; };
  const QS = { // per tier: what is drawn how far
    high: { tileR: 2600, treeR: 1100, palmR: 2200, carR: 420, cars: 90, city: 2048, lite: 1024, hillF: 12.5, hill: 25, hillFar: 50, near: 260, people: true, nearR: 230 },
    med: { tileR: 1800, treeR: 480, palmR: 1500, carR: 300, cars: 36, city: 2048, lite: 1024, hillF: 16, hill: 33, hillFar: 66, near: 200, people: false, nearR: 170 },
    low: { tileR: 1250, treeR: 320, palmR: 950, carR: 200, cars: 16, city: 1024, lite: 512, hillF: 25, hill: 50, hillFar: 100, near: 150, people: false, nearR: 120 },
  };
  const qs = () => QS[R.q] || QS.high;
  // the tiling noise (R coarse, G medium, B fine, A cells): 256 x 256, repeat, mipmapped
  function noiseTexture() {
    const N = 256, d = new Uint8Array(N * N * 4), T = TH;
    const oct = (x, y, f, s) => { const X = x / N * f, Y = y / N * f, xi = Math.floor(X), yi = Math.floor(Y), fx = X - xi, fy = Y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), m = k => ((k % f) + f) % f;
      const a = h2(m(xi), m(yi), s), b = h2(m(xi + 1), m(yi), s), c = h2(m(xi), m(yi + 1), s), e = h2(m(xi + 1), m(yi + 1), s); return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4;
      d[i] = (oct(x, y, 4, 1) * 0.55 + oct(x, y, 8, 2) * 0.3 + oct(x, y, 16, 3) * 0.15) * 255; d[i + 1] = (oct(x, y, 16, 4) * 0.6 + oct(x, y, 32, 5) * 0.4) * 255;
      d[i + 2] = (oct(x, y, 64, 6) * 0.6 + oct(x, y, 128, 7) * 0.4) * 255; d[i + 3] = h2(x >> 3, y >> 3, 8) * 255; }
    const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return keep(t);
  }
  // THE WASH's concrete, one 6 m panel (sRGB in the canvas, decoded in the shader): grain, blotches, a few cracks, streaks running down from the
  // top edge (the walls map their slope on v: the streaks run down them); its edges fall on the panel joints, so the tiling never shows
  function washTexture() {
    const T = TH, S = R.q === 'high' ? 512 : 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'); let sd = 7; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    c.fillStyle = '#9d9a92'; c.fillRect(0, 0, S, S); const im = c.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (r() - 0.5) * 26; d[i] += v; d[i + 1] += v; d[i + 2] += v * 0.9; } c.putImageData(im, 0, 0);
    for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S, R0 = S * (0.03 + r() * 0.12), col = r() < 0.6 ? '58,54,46' : '214,210,198', g = c.createRadialGradient(x, y, 0, x, y, R0); g.addColorStop(0, 'rgba(' + col + ',' + (0.06 + r() * 0.14) + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = g;
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { c.beginPath(); c.arc(x + ox, y + oy, R0, 0, 6.3); c.fill(); } }
    for (let i = 0; i < 64; i++) { const x = r() * S, w = 1 + r() * S * 0.02, h = S * (0.2 + r() * 0.8), a = 0.05 + r() * 0.18, col = r() > 0.3 ? '40,36,30' : '228,224,212', g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(' + col + ',' + a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = g; c.fillRect(x, 0, w, h); }
    c.strokeStyle = 'rgba(30,28,24,0.55)'; c.lineWidth = Math.max(1, S / 400); for (let i = 0; i < 5; i++) { let x = r() * S, y = r() * S, a = r() * 6.28; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 10; k++) { a += (r() - 0.5) * 1.2; x += Math.cos(a) * S * 0.03; y += Math.sin(a) * S * 0.03; c.lineTo(x, y); } c.stroke(); }
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = R.q === 'low' ? 1 : 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return keep(t);
  }
  // the photographic detail maps (assets/m4, generated, made seamless offline; not on low): det_asphalt / det_roof (grey,
  // mean 128 = x 1), det_scrub (per-channel mean 128: the hills keep the bake's colour, gain the bushes), tex_wash (THE WASH's
  // concrete panel). Each uniform starts on a 1 x 1 mid-grey (exactly today's look) and takes the photo when it has decoded;
  // a missing file stays on the grey / the canvas. Loaded in parallel with the build, never waited for.
  // the photo paths' switches: 1 once their files are in, 0 again on the low tier (a device that was stepped down to it keeps the cheap drawn shader)
  function flagU() { const u = { value: 0, ready: false }; (R.flags || (R.flags = [])).push(u); return u; }
  function flagOn(u) { u.ready = true; u.value = R.q === 'low' ? 0 : 1; }
  function greyTex() { return R.tex.grey || (R.tex.grey = keep(Object.assign(new TH.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, TH.RGBAFormat), { needsUpdate: true }))); }
  function photoU(file, fallback, o) {
    const T = TH, u = { value: fallback || greyTex() };
    if (R.q === 'low' || HLA.T.noPhoto) return u;
    const im = new Image(), own = R.own;
    im.onload = () => { if (R.own !== own) return; try { const t = new T.Texture(im); t.format = T.RGBFormat; t.wrapS = t.wrapT = o && o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = R.q === 'high' ? 8 : 4; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; keep(t); u.value = t; if (o && o.done) o.done(); } catch (e) {} };
    im.onerror = () => {}; im.src = 'assets/m4/' + file; return u;
  }
  // which street segments exist: texel (i - i0, j - j0): R = the x-running segment from line i to i + 1 on line j (1 street, 2 a wash bridge), G = the z-running one
  function streetTexture() {
    const N = 128, d = new Uint8Array(N * N * 4), T = TH;
    for (let j = GRID.j0; j <= GRID.j1; j++) for (let i = GRID.i0; i <= GRID.i1; i++) { const k = ((j - GRID.j0) * N + (i - GRID.i0)) * 4; d[k] = L.hsAt(i, j) * 120; d[k + 1] = L.vsAt(i, j) * 120; d[k + 3] = 255; }
    const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return keep(t);
  }
  // the top-down bake of the whole terrain rectangle: every street, lot, pool, roof, tree; the hills' chaparral, the beach, the wash, the port, the airport
  const CITY = { x0: TB.x0, z0: TB.z0, w: TB.x1 - TB.x0, h: TB.z1 - TB.z0 };
  function* bakeCity(W) {
    const Hh = W, cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const c = cv.getContext('2d'), kx = W / CITY.w, kz = Hh / CITY.h;
    const X = x => (x - CITY.x0) * kx, Z = z => (z - CITY.z0) * kz, rect = (x0, z0, x1, z1, col) => { c.fillStyle = col; c.fillRect(X(x0), Z(z0), Math.max(0.7, (x1 - x0) * kx), Math.max(0.7, (z1 - z0) * kz)); };
    c.fillStyle = '#9d978b'; c.fillRect(0, 0, W, Hh);
    // 1. natural ground by pixel: hills, beach, sea floor, harbour (rows north of the basin and the coastal strips only)
    const img = c.getImageData(0, 0, W, Hh), d = img.data;
    const rowNat = (py) => { const z = CITY.z0 + (py + 0.5) / kz, hillsRow = z < -1180;
      for (let px = 0; px < W; px++) { const x = CITY.x0 + (px + 0.5) / kx, s = coastS(x, z); if (!hillsRow && s > 230) continue;
        let r, g, b; const i = (py * W + px) * 4;
        if (s < 230) { const y = beachY(s); if (y < SEA_Y - 0.2) { r = 70; g = 86; b = 84; } else if (s < 150) { const wet = sstep(70, 40, s); r = 214 - wet * 60; g = 198 - wet * 56; b = 164 - wet * 48; } else { r = 182; g = 172; b = 150; }
          if (x > HB.x0 && x < HB.x1 && z > HB.z) { r = 52; g = 66; b = 70; } if (!hillsRow || z > footZ(x) + 40) { d[i] = r; d[i + 1] = g; d[i + 2] = b; continue; } }
        const h = hillAt(x, z);
        // the open land at the hills' foot (flat, nothing built): dry grass. A marker colour the ground shader reads as its own class
        // (r - b large, r - g small); the blocks, lots and streets painted after this cover whatever is built there
        if (h < 0.5 && z > footZ(x)) { const m = 0.9 + 0.2 * fbm(x / 70, z / 70, 31, 2); d[i] = 138 * m; d[i + 1] = 133 * m; d[i + 2] = 66 * m; continue; }
        const e = 6, gx = hillAt(x + e, z) - hillAt(x - e, z), gz = hillAt(x, z + e) - hillAt(x, z - e), sl = hyp(gx, gz) / (2 * e);
        const n1 = fbm(x / 90, z / 90, 21, 3), n2 = vnoise(x / 23, z / 23, 22), south = clamp(-gz / (2 * e) * 2 + 0.5, 0, 1);
        // chaparral: dark olive brush on the north faces, golden grass and sage on the south faces, bare dirt / rock where steep
        let cr = lerp(66, 108, south * 0.5 + n1 * 0.5), cg = lerp(78, 98, south * 0.45 + n1 * 0.4), cb = lerp(42, 56, south * 0.4 + n1 * 0.3);
        if (n2 > 0.62) { cr *= 0.72; cg *= 0.8; cb *= 0.72; }
        const rock = sstep(0.55, 0.95, sl); cr = lerp(cr, 118, rock); cg = lerp(cg, 104, rock); cb = lerp(cb, 84, rock);
        const hi = sstep(260, 420, h); cr = lerp(cr, cr * 1.06, hi); cg = lerp(cg, cg * 1.03, hi);
        d[i] = cr; d[i + 1] = cg; d[i + 2] = cb; }
    };
    for (let py = 0; py < Hh; py++) { rowNat(py); if ((py & 31) === 31) yield 'bake'; }
    c.putImageData(img, 0, 0); yield 'bake';
    // 2. blocks' ground by type, then lots / pools / parks / plazas
    const BG = [null, '#8e8d70', '#a29d92', '#999488', '#a09b92', '#aaa59c', '#9b968b', '#6f8a4e', '#6d6c69'];
    const nI = GRID.i1 - GRID.i0 + 1;
    for (let j = GRID.j0; j < GRID.j1; j++) for (let i = GRID.i0; i < GRID.i1; i++) { const t = L.blockType[(j - GRID.j0) * nI + (i - GRID.i0)]; if (!t) continue; rect(GX(i), GZ(j), GX(i + 1), GZ(j + 1), BG[t]); }
    // the special grounds
    { const gc = (cx, cz, rx, rz, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(X(cx), Z(cz), rx * kx, rz * kz, 0, 0, TAU); c.fill(); };
      gc(GOLF.x, GOLF.z, GOLF.rx, GOLF.rz, '#6f8f4a'); const r = rng(7); for (let k = 0; k < 14; k++) { const a = r() * TAU, rr = r() * 0.75; gc(GOLF.x + Math.cos(a) * GOLF.rx * rr, GOLF.z + Math.sin(a) * GOLF.rz * rr, 40 + r() * 50, 14 + r() * 10, '#86a85a'); if (r() < 0.6) gc(GOLF.x + Math.cos(a) * GOLF.rx * rr + 20, GOLF.z + Math.sin(a) * GOLF.rz * rr, 7, 5, '#e0d2a8'); }
      gc(LM.stadium.x, LM.stadium.z, 185, 185, '#7a7974'); gc(LM.stadium.x, LM.stadium.z, 120, 92, '#c8c4ba'); gc(LM.stadium.x, LM.stadium.z, 62, 40, '#4f8a3a');
      rect(RAILR.x0, RAILR.z0, RAILR.x1, RAILR.z1, '#8a7f70'); c.fillStyle = 'rgba(60,50,44,0.9)'; for (let x = RAILR.x0 + 8; x < RAILR.x1 - 4; x += 6.25) c.fillRect(X(x), Z(RAILR.z0), Math.max(0.6, 1.6 * kx), (RAILR.z1 - RAILR.z0) * kz);
      // the terminal: dark asphalt, a lighter pad under each block, the quay apron's concrete, the cranes' yellow rails, the rail spur on the north edge
      rect(PORTR.x0, PORTR.z0, PORTR.x1, HB.z, '#585752'); { const r2 = rng(12); for (let k = 0; k < 160; k++) { const x = PORTR.x0 + r2() * (PORTR.x1 - PORTR.x0), z = PORTR.z0 + r2() * (HB.z - PORTR.z0), a = r2() < 0.5;
        c.fillStyle = a ? 'rgba(40,38,36,0.35)' : 'rgba(150,146,136,0.25)'; c.fillRect(X(x), Z(z), (20 + r2() * 90) * kx, (10 + r2() * 40) * kz); } }
      for (const s of L.set.stacks) rect(s.x0 - 1.6, s.z0 - 1.6, s.x0 + s.nx * 2.6 + 1.6, s.z0 + s.nz * 12.4 + 1.6, '#727069');
      rect(PORTR.x0, HB.z - 72, PORTR.x1, HB.z - 1, '#7a7871'); c.fillStyle = '#c8aa50'; for (const zz of [HB.z - 5, HB.z - 23]) c.fillRect(X(PORTR.x0), Z(zz), (PORTR.x1 - PORTR.x0) * kx, Math.max(0.6, 0.9 * kz));
      c.fillStyle = 'rgba(58,50,44,0.95)'; for (const zz of [PORTR.z0 + 12, PORTR.z0 + 18, PORTR.z0 + 24]) c.fillRect(X(PORTR.x0 + 120), Z(zz), (PORTR.x1 - PORTR.x0 - 240) * kx, Math.max(0.6, 1.3 * kz));
      c.fillStyle = 'rgba(230,226,210,0.55)'; for (let x = PORTR.x0 + 20; x < PORTR.x1; x += 9) c.fillRect(X(x), Z(HB.z - 60), Math.max(0.5, 5 * kx), Math.max(0.5, 0.5 * kz));
      rect(AIRPORT.x0, AIRPORT.z0, AIRPORT.x1, AIRPORT.z1, '#8c8a74');
      c.fillStyle = '#8b8a62'; for (let k = 0; k < 40; k++) { const x = AIRPORT.x0 + r() * (AIRPORT.x1 - AIRPORT.x0), z = AIRPORT.z0 + r() * (AIRPORT.z1 - AIRPORT.z0); c.beginPath(); c.ellipse(X(x), Z(z), 60 * kx, 90 * kz, 0, 0, TAU); c.fill(); }
      rect(LM.runwayX - 30, 300, LM.runwayX + 30, 2520, '#55565a'); rect(LM.runwayX - 140, 360, LM.runwayX - 116, 2460, '#646568'); const ap = [2560, 980, 2880, 1560]; rect(ap[0], ap[1], ap[2], ap[3], '#8e8c88');
      rect(2600, 1250 - 8, LM.runwayX - 116, 1250 + 8, '#646568'); rect(2600, 700, LM.runwayX - 116, 716, '#646568'); rect(2600, 1800, LM.runwayX - 116, 1816, '#646568');
      c.fillStyle = '#eeeeea'; for (let z = 330; z < 2490; z += 50) c.fillRect(X(LM.runwayX - 0.5), Z(z), Math.max(0.6, kx), 30 * kz); rect(LM.runwayX - 26, 310, LM.runwayX + 26, 340, '#e8e8e4'); rect(LM.runwayX - 26, 2480, LM.runwayX + 26, 2510, '#e8e8e4');
      rect(GARAGER.x0, GARAGER.z0, GARAGER.x1, GARAGER.z1, '#8f8c86'); rect(YARDR.x0, YARDR.z0, YARDR.x1, YARDR.z1, '#a08c70'); }
    yield 'bake';
    for (const f of L.flats) { const col = f.k === 1 ? '#4eaec8' : f.k === 2 ? '#626160' : f.k === 3 ? '#77756f' : f.k === 4 ? '#6f8f4c' : f.k === 5 ? '#7da055' : f.k === 6 ? '#c9c0ad' : '#777'; rect(f.x0, f.z0, f.x1, f.z1, col); }
    yield 'bake';
    // 3. streets: sidewalks, then the roads, then the centre lines of the arterials
    const seg = (x0, z0, x1, z1, a) => { const w = ROW(a) / 2, r2 = ROAD(a) / 2; if (z0 === z1) { rect(x0 - w, z0 - w, x1 + w, z0 + w, '#bdb8ad'); rect(x0 - r2, z0 - r2, x1 + r2, z0 + r2, a ? '#5a5a5b' : '#68676a'); } else { rect(x0 - w, z0 - w, x0 + w, z1 + w, '#bdb8ad'); rect(x0 - r2, z0 - r2, x0 + r2, z1 + r2, a ? '#5a5a5b' : '#68676a'); } };
    for (let j = GRID.j0; j <= GRID.j1; j++) for (let i = GRID.i0; i < GRID.i1; i++) if (L.hsAt(i, j)) seg(GX(i), GZ(j), GX(i + 1), GZ(j), artZ(j));
    for (let i = GRID.i0; i <= GRID.i1; i++) for (let j = GRID.j0; j < GRID.j1; j++) if (L.vsAt(i, j)) seg(GX(i), GZ(j), GX(i), GZ(j + 1), artX(i));
    // the extra roads: the yard's street, the airport road, the hill roads
    c.strokeStyle = '#66656a'; c.lineCap = 'round'; c.lineJoin = 'round';
    const line = (pts, w, col) => { c.strokeStyle = col; c.lineWidth = Math.max(0.8, w * kx); c.beginPath(); pts.forEach((p, k) => { if (k) c.lineTo(X(p[0]), Z(p[1])); else c.moveTo(X(p[0]), Z(p[1])); }); c.stroke(); };
    line([[856, 340], [856, 440], [LM.yard.x + 60, LM.yard.z]], 12, '#68676a'); line([[2381, 1340], [2560, 1340], [LM.airport.x, LM.airport.z]], 22, '#5a5a5b');
    for (const hr of L.hroads) line(hr.path.map(p => [p[0], p[2]]), hr.w + 2, '#6c665b');
    for (const hr of L.hroads) line(hr.path.map(p => [p[0], p[2]]), hr.w - 1, '#4c4b48');
    yield 'bake';
    // 4. the wash (concrete, the low-flow channel), the freeways (under the decks: their shadow line), the yard ramp
    { for (let z = WASH.z0; z < WASH.z1; z += 3) { const x = washX(z), ca = WASH.ca[z - WASH.z0]; rect(x - WASH.lip / ca, z, x + WASH.lip / ca, z + 3, '#c2beb2'); rect(x - WASH.bed / ca, z, x + WASH.bed / ca, z + 3, '#b0aca2'); rect(x - WASH.low / ca, z, x + WASH.low / ca, z + 3, '#4a5a52'); } }
    for (const f of FWY) { c.lineWidth = f.W * kx; c.strokeStyle = '#6e6c66'; c.beginPath(); let on = false; for (let i = 0; i < f.n; i += 2) { if (f.y[i] < -50) { on = false; continue; } if (on) c.lineTo(X(f.sp.x[i]), Z(f.sp.z[i])); else { c.moveTo(X(f.sp.x[i]), Z(f.sp.z[i])); on = true; } } c.stroke(); }
    yield 'bake';
    // the ground alone (no roofs, no tree crowns): what the near ground is drawn from, where the buildings and trees themselves stand on it
    // (else every roof bleeds a halo of its colour onto the lawn around it). Not on the low tier.
    if (R.q !== 'low' && !HLA.T.noPhoto && !HLA.T.noFac) { const cg = document.createElement('canvas'); cg.width = W; cg.height = Hh; cg.getContext('2d').drawImage(cv, 0, 0);
      const tg = new TH.CanvasTexture(cg); tg.flipY = false; tg.wrapS = tg.wrapT = TH.ClampToEdgeWrapping; tg.minFilter = TH.LinearMipmapLinearFilter; tg.generateMipmaps = true; tg.anisotropy = 4; R.tex.cityG = keep(tg); }
    // 5. roofs (flat: their colour + a dark edge; pitched: two halves, one lit), then the trees and palms
    const roofCol = (b) => b.rc;
    for (const b of L.boxes) { if (b.y0 > 0.5 && b.st === 7) continue; const x0 = X(b.x0), z0 = Z(b.z0), w = Math.max(0.8, (b.x1 - b.x0) * kx), h = Math.max(0.8, (b.z1 - b.z0) * kz);
      c.fillStyle = 'rgba(30,30,34,0.35)'; c.fillRect(x0 + 0.6, z0 + 0.6, w, h); c.fillStyle = roofCol(b); c.fillRect(x0, z0, w, h); }
    for (const rf of L.roofs) { const x0 = X(rf.x0), z0 = Z(rf.z0), w = (rf.x1 - rf.x0) * kx, h = (rf.z1 - rf.z0) * kz; c.fillStyle = rf.c; c.fillRect(x0, z0, w, h); c.fillStyle = 'rgba(0,0,0,0.22)'; if (rf.ax) c.fillRect(x0 + w / 2, z0, w / 2, h); else c.fillRect(x0, z0 + h / 2, w, h / 2); }
    for (const t of L.towers) { c.fillStyle = 'rgba(20,20,24,0.5)'; c.fillRect(X(t.x - t.w / 2) + 1, Z(t.z - t.d / 2) + 1, t.w * kx, t.d * kz); c.fillStyle = '#7d8086'; c.fillRect(X(t.x - t.w / 2), Z(t.z - t.d / 2), t.w * kx, t.d * kz); }
    yield 'bake';
    { const r = rng(3); for (const t of L.trees) { c.fillStyle = ['#3f5a2c', '#4a6630', '#55702f', '#3a5232'][(t.c * 4) | 0] || '#4a6630'; c.beginPath(); c.arc(X(t.x), Z(t.z), Math.max(0.6, t.r * kx * 1.1), 0, TAU); c.fill(); }
      c.fillStyle = '#5d7a3a'; for (const p of L.palms) { c.beginPath(); c.arc(X(p.x), Z(p.z), Math.max(0.6, 3.4 * kx), 0, TAU); c.fill(); } void r; }
    for (const s of L.set.stacks) { const w = s.nx * 2.6, dd = s.nz * 12.4, r = rng(s.seed); for (let a = 0; a < s.nx; a++) for (let b = 0; b < s.nz; b++) rect(s.x - w / 2 + a * 2.6, s.z - dd / 2 + b * 12.4, s.x - w / 2 + a * 2.6 + 2.4, s.z - dd / 2 + b * 12.4 + 12.1, ['#b8402a', '#2d5f8a', '#d8a32a', '#3c7a46', '#8a8e92', '#c8c8c0'][(r() * 6) | 0]); }
    const tx = new TH.CanvasTexture(cv); tx.flipY = false; tx.encoding = TH.sRGBEncoding; tx.wrapS = tx.wrapT = TH.ClampToEdgeWrapping; tx.anisotropy = Math.min(8, R.H.renderer.capabilities.getMaxAnisotropy ? R.H.renderer.capabilities.getMaxAnisotropy() : 1);
    tx.minFilter = TH.LinearMipmapLinearFilter; tx.generateMipmaps = true; tx.userData = { cv }; R.tex.city = keep(tx); R.cityCanvas = cv;
  }
  // the night bake: R sodium (local streets, the houses' porch lights), G white LED (arterials, freeways, downtown, the port), B warm windows (shops, apartments)
  function* bakeLite(W) {
    const Hh = W, cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const c = cv.getContext('2d'), kx = W / CITY.w, kz = Hh / CITY.h;
    const X = x => (x - CITY.x0) * kx, Z = z => (z - CITY.z0) * kz;
    c.fillStyle = '#000'; c.fillRect(0, 0, W, Hh); c.globalCompositeOperation = 'lighter';
    const seg = (x0, z0, x1, z1, col, w) => { c.strokeStyle = col; c.lineWidth = Math.max(0.7, w * kx); c.beginPath(); c.moveTo(X(x0), Z(z0)); c.lineTo(X(x1), Z(z1)); c.stroke(); };
    for (let j = GRID.j0; j <= GRID.j1; j++) for (let i = GRID.i0; i < GRID.i1; i++) if (L.hsAt(i, j)) { const a = artZ(j); seg(GX(i), GZ(j), GX(i + 1), GZ(j), a ? 'rgba(0,150,0,1)' : 'rgba(120,0,0,1)', a ? 26 : 14); }
    for (let i = GRID.i0; i <= GRID.i1; i++) for (let j = GRID.j0; j < GRID.j1; j++) if (L.vsAt(i, j)) { const a = artX(i); seg(GX(i), GZ(j), GX(i), GZ(j + 1), a ? 'rgba(0,150,0,1)' : 'rgba(120,0,0,1)', a ? 26 : 14); }
    yield 'lite';
    for (const f of FWY) { c.strokeStyle = 'rgba(0,170,0,1)'; c.lineWidth = f.W * kx * 0.8; c.beginPath(); let on = false; for (let i = 0; i < f.n; i += 3) { if (f.y[i] < -50) { on = false; continue; } if (on) c.lineTo(X(f.sp.x[i]), Z(f.sp.z[i])); else { c.moveTo(X(f.sp.x[i]), Z(f.sp.z[i])); on = true; } } c.stroke(); }
    for (const b of L.boxes) { if (b.st === 7 || b.y0 > 0.5 && b.st !== 1) continue; const k = b.st === 1 ? 0.9 : b.st === 2 || b.st === 3 || b.st === 4 ? 0.55 : b.st === 0 ? 0.28 : 0.12; c.fillStyle = 'rgba(0,0,' + ((k * 255) | 0) + ',1)'; c.fillRect(X(b.x0) - 0.5, Z(b.z0) - 0.5, (b.x1 - b.x0) * kx + 1, (b.z1 - b.z0) * kz + 1); }
    for (const t of L.towers) { c.fillStyle = 'rgba(0,60,200,1)'; c.fillRect(X(t.x - t.w / 2) - 1, Z(t.z - t.d / 2) - 1, t.w * kx + 2, t.d * kz + 2); }
    // the port: pools under its high masts (white LED) on a faint floor; the quay brighter (the cranes' floods)
    c.fillStyle = 'rgba(0,26,8,1)'; c.fillRect(X(PORTR.x0), Z(PORTR.z0), (PORTR.x1 - PORTR.x0) * kx, (HB.z - PORTR.z0) * kz);
    for (const m of L.set.masts) { const R0 = Math.max(2, 62 * kx), g = c.createRadialGradient(X(m[0]), Z(m[1]), 0, X(m[0]), Z(m[1]), R0); g.addColorStop(0, 'rgba(0,150,45,1)'); g.addColorStop(0.5, 'rgba(0,60,18,1)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(X(m[0]) - R0, Z(m[1]) - R0, 2 * R0, 2 * R0); }
    c.fillStyle = 'rgba(0,70,22,1)'; c.fillRect(X(PORTR.x0), Z(HB.z - 60), (PORTR.x1 - PORTR.x0) * kx, 58 * kz);
    c.fillStyle = 'rgba(0,120,60,1)'; c.fillRect(X(2560), Z(980), 320 * kx, 580 * kz);
    c.globalCompositeOperation = 'source-over';
    // blur it a little (the glow spreads past the street)
    try { const c2 = document.createElement('canvas'); c2.width = W; c2.height = Hh; const x2 = c2.getContext('2d'); x2.filter = 'blur(' + Math.max(1, W / 1024) + 'px)'; x2.drawImage(cv, 0, 0); c.clearRect(0, 0, W, Hh); c.drawImage(cv, 0, 0); c.globalAlpha = 0.85; c.drawImage(c2, 0, 0); c.globalAlpha = 1; } catch (e) {}
    yield 'lite';
    const tx = new TH.CanvasTexture(cv); tx.flipY = false; tx.encoding = TH.LinearEncoding; tx.wrapS = tx.wrapT = TH.ClampToEdgeWrapping; tx.minFilter = TH.LinearMipmapLinearFilter; tx.generateMipmaps = true; R.tex.lite = keep(tx);
  }

  /* ======================================================================= materials (built-in PBR patched where the city needs its own pattern) */
  const GLSL_H = `
float laH( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
`;
  // the ground: the bake far away, the street grid drawn crisp near the focus (asphalt, kerbs, lane paint, crosswalks), the hills' brush and rock,
  // the street lights' pools at night near and the bake's glow far
  const G_PARS = `
uniform sampler2D tCity; uniform sampler2D tLite; uniform sampler2D tStreet; uniform sampler2D tNoise; uniform vec4 uCity; uniform float uNear; uniform float lkLamp;
uniform sampler2D tDA; uniform sampler2D tDS;
varying vec3 vW;
#ifdef LA_GND
// det_ground (a generated photo pack around 0.5 = x 1): R concrete pavement, 4 x 4 slabs a tile; G grass; B sand. uGnd turns 1 when it is in.
uniform sampler2D tGD; uniform float uGnd; uniform sampler2D tCityG;   // tCityG: the bake before its roofs and tree crowns
// the wild ground's photographs (generated, sRGB): tDS is the brush from above here (hill_chap), tHG dry grass, tHR sandstone. uHill turns 1 when all three are in.
uniform sampler2D tHR; uniform sampler2D tHG; uniform float uHill;
#if __VERSION__ >= 300
#define laTG( s, uv, dx, dy ) textureGrad( s, uv, dx, dy )
#elif defined( GL_EXT_shader_texture_lod )
#define laTG( s, uv, dx, dy ) texture2DGradEXT( s, uv, dx, dy )
#else
#define laTG( s, uv, dx, dy ) texture2D( s, uv )
#endif
#endif
` + GLSL_H + `
float laArtX( float i ) { return abs( mod( i, 6.0 ) - 3.0 ) < 0.5 ? 1.0 : 0.0; }
float laArtZ( float j ) { return ( abs( mod( j, 6.0 ) - 1.0 ) < 0.5 || abs( j - 12.0 ) < 0.5 ) ? 1.0 : 0.0; }
vec4 laSt( vec2 ij ) { vec2 t = ij + 36.0; if ( t.x < 0.0 || t.y < 0.0 || t.x > 127.0 || t.y > 127.0 ) return vec4( 0.0 ); return texture2D( tStreet, ( t + 0.5 ) / 128.0 ); }
float laPool( vec2 d ) { return exp( -dot( d, d ) / 40.0 ); }
#ifdef LA_GND
float laFootZ( float x ) { return -1700.0 + 110.0 * sin( x * 0.0021 + 0.5 ) + 50.0 * sin( x * 0.0057 + 2.0 ); }
// THE WILD GROUND (the hills, the open land at their foot) in the photographs' own colour: brush from above (27 m a tile) where
// the bake is olive, dry grass (9.5 m) where it is golden, the edge between the two broken up by nz; sandstone (8 m, laid on the
// two upright planes) on the steep faces. g = the bake's sRGB colour there, fn = the ground's normal.
float laNat( vec3 g ) { return smoothstep( 0.17, 0.22, ( g.r - g.b ) / max( g.r, 0.05 ) ); }   // 1 where the bake is land (olive, golden, rock), 0 on what was painted over it (a hill road, a pool, a pad)
vec3 laWild( vec3 w, vec3 g, vec3 fn, vec3 nz, float nm, float kN ) {
  float kG = smoothstep( 0.3, 0.7, 0.6 * smoothstep( 0.0, 0.06, g.r - g.g ) + ( nz.g - 0.5 ) * 0.9 + ( nm - 0.5 ) * 0.8 + 0.12 );
  vec2 q = vec2( 0.8 * w.x - 0.6 * w.z, 0.6 * w.x + 0.8 * w.z ); vec3 c = vec3( 0.0 );
  if ( kG < 0.997 ) c = mix( sRGBToLinear( texture2D( tDS, w.xz / 27.0 ) ).rgb, sRGBToLinear( texture2D( tDS, q / 43.0 ) ).rgb, smoothstep( 0.42, 0.58, nm ) ) * vec3( 0.36, 0.56, 0.3 ) * ( 0.66 + 0.68 * nz.b );
  if ( kG > 0.003 ) c = mix( c, sRGBToLinear( texture2D( tHG, q / 11.0 ) ).rgb * vec3( 0.5, 0.55, 0.5 ), kG );
  // close to the eye the two big photographs run out of texels: there they are laid once more at a quarter of the size (the
  // shrubs' canopy reads as ground cover, the grass as blades), and the grass grain of the detail pack (G, around 0.5) is cut in
  if ( kN > 0.003 ) { vec3 cn = mix( sRGBToLinear( texture2D( tDS, w.xz / 6.3 ) ).rgb, sRGBToLinear( texture2D( tDS, q / 9.7 ) ).rgb, smoothstep( 0.38, 0.62, nz.r ) ) * vec3( 0.36, 0.56, 0.3 ) * ( 0.66 + 0.68 * nz.b );
    if ( kG > 0.003 ) cn = mix( cn, sRGBToLinear( texture2D( tHG, w.xz / 3.1 ) ).rgb * vec3( 0.5, 0.55, 0.5 ), kG );
    c = mix( c, cn, kN * 0.72 ) * mix( 1.0, clamp( 0.45 + 1.1 * texture2D( tGD, w.xz / 2.7 ).g, 0.5, 1.6 ), kN ); }
  float kR = smoothstep( 0.76, 0.56, fn.y );
  if ( kR > 0.003 ) { vec2 a = abs( fn.xz ) + 1e-4;
    c = mix( c, mix( sRGBToLinear( texture2D( tHR, w.xy / 8.0 ) ).rgb, sRGBToLinear( texture2D( tHR, w.zy / 8.0 ) ).rgb, a.x / ( a.x + a.y ) ) * vec3( 0.6, 0.6, 0.62 ), kR ); }
  return c;
}
#endif
`;
  const G_MAP = `
vec2 cuv = ( vW.xz - uCity.xy ) * uCity.zw;
vec3 col = sRGBToLinear( texture2D( tCity, cuv ) ).rgb;
float dist = length( vViewPosition );
#ifdef LA_GND
vec3 s0 = texture2D( tCityG, cuv ).rgb;
col = mix( sRGBToLinear( vec4( s0, 1.0 ) ).rgb, col, smoothstep( 240.0, 520.0, dist ) );
#endif
vec4 n0 = texture2D( tNoise, vW.xz * 0.0041 ), n1 = texture2D( tNoise, vW.xz * 0.029 ), n2 = texture2D( tNoise, vW.xz * 0.23 );
vec3 gfn = normalize( cross( dFdx( vW ), dFdy( vW ) ) );
#ifdef LA_GND
vec2 gdx = dFdx( vW.xz ) / 6.4, gdy = dFdy( vW.xz ) / 6.4;
#endif
col *= 0.8 + 0.4 * n0.r;
float gR = 0.93; vec3 gE = vec3( 0.0 );
if ( vW.y > 0.8 && gfn.y > 0.2 ) { // the hills: brush clumps, rock on the steep faces
#ifdef LA_GND
  if ( uHill > 0.5 ) {   // the photographs within ~1.5 km, the bake's own colours beyond
    vec3 sn = normalize( ( vec4( normalize( vNormal ), 0.0 ) * viewMatrix ).xyz );
    col = mix( col, laWild( vW, s0, normalize( mix( gfn, sn, 0.7 ) ), n1.rgb, n0.g, ( 1.0 - smoothstep( 12.0, 55.0, dist ) ) * uGnd ) * ( 0.78 + 0.44 * n0.r ), laNat( s0 ) * smoothstep( 1500.0, 300.0, dist ) );
  } else
#endif
  {
    float near = smoothstep( 2200.0, 150.0, dist );
    col *= mix( 1.0, 0.5 + 0.25 * n2.g, smoothstep( 0.5, 0.72, n1.g ) * near );
#ifndef LA_GND
    col *= mix( vec3( 1.0 ), texture2D( tDS, vW.xz / 26.0 ).rgb * 2.0, 0.75 * smoothstep( 3000.0, 400.0, dist ) );   // the photo scrub (x 1 on average)
#endif
    // rock by the slope: mostly the smooth normal's, so that on a coarse grid (the low tier's 50 m) a face's own normal does not paint whole triangles
    col = mix( col, vec3( 0.25, 0.21, 0.165 ) * ( 0.75 + 0.5 * n2.b ), smoothstep( 0.84, 0.62, mix( gfn.y, normalize( ( vec4( normalize( vNormal ), 0.0 ) * viewMatrix ).xyz ).y, 0.85 ) ) * 0.8 );
  }
  gR = 1.0;
}
#ifdef LA_GND
else if ( uGnd > 0.5 ) {
  // THE FLAT GROUND'S MATERIALS, read off the bake's own colour: park grass, a residential block's lawns, sand, and everything
  // built (concrete lots and plazas, dark asphalt). Photo detail within ~400 m; the pale lots a step darker everywhere.
  float lum0 = dot( s0, vec3( 0.3, 0.5, 0.2 ) ), warm = s0.r - s0.b, rg = s0.r - s0.g;
  float kGr = smoothstep( 0.03, 0.06, s0.g - max( s0.r, s0.b ) );
  float kSd = smoothstep( 0.028, 0.045, rg ) * smoothstep( 0.09, 0.13, warm ) * ( 1.0 - kGr );
  float kLw = smoothstep( 0.092, 0.108, warm ) * ( 1.0 - smoothstep( 0.6, 0.66, lum0 ) ) * ( 1.0 - smoothstep( 0.015, 0.03, rg ) ) * ( 1.0 - kGr );
  // the open land the bake marks at the hills' foot, and whatever lies north of the foot line
  float kWd = max( smoothstep( 0.2, 0.235, warm ) * ( 1.0 - smoothstep( 0.03, 0.045, rg ) ) * ( 1.0 - kGr ), ( 1.0 - smoothstep( -2.0, 4.0, vW.z - laFootZ( vW.x ) ) ) * laNat( s0 ) ) * uHill;
  kLw *= 1.0 - kWd; kSd *= 1.0 - kWd; kGr *= 1.0 - kWd;
  float kPv = ( 1.0 - kGr ) * ( 1.0 - kSd ) * ( 1.0 - kLw ) * ( 1.0 - kWd ) * ( 1.0 - step( s0.r + 0.04, s0.b ) );   // not the water the bake paints, nor the sea floor
  float kDt = kSd * ( 1.0 - smoothstep( 0.58, 0.64, lum0 ) ); kSd -= kDt;   // the dark warm ground is packed dirt (the yards), not beach sand
  float kD = 1.0 - smoothstep( 90.0, 420.0, dist );
  col *= 1.0 - 0.27 * kPv * smoothstep( 0.45, 0.6, lum0 );
  col = mix( col, col * vec3( 0.5, 0.47, 0.43 ), kDt );
  vec3 lawn = mix( vec3( 0.07, 0.125, 0.04 ), vec3( 0.19, 0.17, 0.085 ), smoothstep( 0.42, 0.72, n1.g ) * 0.85 ) * ( 0.8 + 0.4 * n0.r );   // green with dry patches
  col = mix( col, mix( col * vec3( 0.62, 0.72, 0.6 ), lawn, kD ), kLw );
  // the park grass (the golf course with it): the bake's green toned down to a mown lawn's, in broad lighter and darker patches, with
  // drier ground worn into it in places. At every distance, so no ring shows where the photo detail ends. pq: the noise once more, turned
  // and at 85 m, so that the 34 m patches do not line up into a pattern across a big lawn
  float pq = texture2D( tNoise, vec2( vW.x * 0.0094 - vW.z * 0.0071, vW.x * 0.0071 + vW.z * 0.0094 ) ).g;
  vec3 pk = col * vec3( 0.62, 0.62, 0.57 ) * mix( 0.78, 1.15, smoothstep( 0.3, 0.7, n1.r * 0.4 + pq * 0.6 ) ) * ( 0.9 + 0.2 * n2.g );
  col = mix( col, mix( pk, vec3( 0.17, 0.175, 0.075 ) * ( 0.8 + 0.4 * n0.r ), smoothstep( 0.64, 0.88, n1.g ) * smoothstep( 0.4, 0.6, n0.g ) * 0.3 ), kGr );
  col = mix( col, col * vec3( 0.74, 0.69, 0.6 ) * ( 0.86 + 0.28 * n1.r ), kSd );   // the sand: a warm bright beach, not a white one
  if ( kWd > 0.003 ) col = mix( col, laWild( vW, s0 + vec3( 0.03, 0.0, 0.0 ), vec3( 0.0, 1.0, 0.0 ), n1.rgb, n0.g, ( 1.0 - smoothstep( 12.0, 55.0, dist ) ) * uGnd ) * ( 0.78 + 0.44 * n0.r ), kWd * smoothstep( 1500.0, 300.0, dist ) );
  if ( kD > 0.0 ) {
    float dP = texture2D( tGD, vW.xz / 6.4 ).r, dG = texture2D( tGD, vW.xz / 3.2 ).g, dS = texture2D( tGD, vW.xz / 4.5 ).b, dA = texture2D( tDA, vW.xz / 7.0 ).r;
    col *= mix( 1.0, max( 1.0 + ( mix( dP, dA, 1.0 - smoothstep( 0.4, 0.5, lum0 ) ) * 2.0 - 1.0 ) * 1.4, 0.25 ), kPv * kD );
    col *= mix( 1.0, 0.5 + dG, ( kGr + kLw ) * kD );
    col *= mix( 1.0, clamp( 1.0 + ( dS - 0.5 ) * 2.4, 0.45, 1.5 ), kSd * kD );
    col *= mix( 1.0, ( 0.45 + texture2D( tGD, vW.xz / 7.3 ).g * 0.75 ) * ( 0.6 + 0.8 * dA ), kDt * kD );
  }
}
#endif
// the open land at the hills' foot is a marker colour in the bake (the photographs take its place). Where they do not - the low tier,
// a photo tier stepped down or still loading - it becomes dry grass with olive patches, in the tones of the hills behind it
#ifdef LA_GND
if ( uHill < 0.5 && vW.y <= 0.8 ) { vec3 sM = s0;
#else
if ( vW.y <= 0.8 ) { vec3 sM = texture2D( tCity, cuv ).rgb;
#endif
  float kY = smoothstep( 0.2, 0.235, sM.r - sM.b ) * ( 1.0 - smoothstep( 0.03, 0.045, sM.r - sM.g ) ) * ( 1.0 - smoothstep( 0.03, 0.06, sM.g - max( sM.r, sM.b ) ) );
  if ( kY > 0.003 ) col = mix( col, mix( vec3( 0.25, 0.2, 0.078 ), vec3( 0.118, 0.142, 0.05 ), smoothstep( 0.4, 0.64, 0.6 * n0.g + 0.4 * n1.g ) ) * ( 0.74 + 0.4 * n0.r ) * ( 0.86 + 0.28 * n1.b ), kY );
}
float kN = 1.0 - smoothstep( uNear * 0.6, uNear, dist );
if ( vW.y > -0.4 && vW.y < 0.9 ) {
  vec2 g = vW.xz - vec2( 81.0, 40.0 ), cell = floor( g / 100.0 ), f = g - cell * 100.0;
  float ix = f.x < 50.0 ? cell.x : cell.x + 1.0, dx = f.x < 50.0 ? f.x : f.x - 100.0;
  float jz = f.y < 50.0 ? cell.y : cell.y + 1.0, dz = f.y < 50.0 ? f.y : f.y - 100.0;
  float aN = laArtX( ix ), aE = laArtZ( jz );
  float wN = mix( 9.0, 15.0, aN ), rN = mix( 6.0, 11.0, aN ), wE = mix( 9.0, 15.0, aE ), rE = mix( 6.0, 11.0, aE );
  float sN = laSt( vec2( ix, cell.y ) ).g; if ( abs( dz ) < wE ) sN = max( sN, laSt( vec2( ix, f.y < 50.0 ? cell.y - 1.0 : cell.y + 1.0 ) ).g );
  float sE = laSt( vec2( cell.x, jz ) ).r; if ( abs( dx ) < wN ) sE = max( sE, laSt( vec2( f.x < 50.0 ? cell.x - 1.0 : cell.x + 1.0, jz ) ).r );
  bool inN = sN > 0.1 && abs( dx ) < wN, inE = sE > 0.1 && abs( dz ) < wE;
  if ( kN > 0.0 && ( inN || inE ) ) {
    bool roadN = inN && abs( dx ) < rN, roadE = inE && abs( dz ) < rE;
    vec3 sc; float sr;
    if ( roadN || roadE ) {
      sc = vec3( 0.1, 0.099, 0.097 ) * ( 0.72 + 0.56 * n2.b ) * ( 0.85 + 0.3 * n1.r ); sr = 0.93;
      sc *= max( 1.0 + ( texture2D( tDA, vW.xz / 7.0 ).r * 2.0 - 1.0 ) * 1.7, 0.2 );   // the photo asphalt: grain, cracks (x 1 on average)
      float pnt = 0.0, yel = 0.0;
      if ( roadN && abs( dz ) > rE ) { float ax = abs( dx );
        sc *= 1.0 - 0.18 * ( 1.0 - smoothstep( 0.4, 1.3, abs( ax - ( aN > 0.5 ? 5.5 : 3.0 ) ) ) );                       // the oily wheel tracks
        if ( aN > 0.5 ) { yel = step( abs( ax - 0.28 ), 0.1 ); pnt = step( abs( ax - 3.7 ), 0.08 ) * step( fract( vW.z / 12.0 ), 0.3 ) + step( abs( ax - 7.6 ), 0.07 ); }
        else yel = step( ax, 0.09 ) * step( fract( vW.z / 9.0 ), 0.5 ) * 0.6;
        if ( sE > 0.1 && abs( dz ) > rE + 0.8 && abs( dz ) < rE + 3.8 && ax < rN - 0.4 ) pnt = max( pnt, step( fract( vW.x / 1.1 ), 0.5 ) );
        if ( sE > 0.1 && abs( dz ) > rE + 4.2 && abs( dz ) < rE + 4.65 && dx * dz < 0.0 && ax < rN - 0.4 ) pnt = 1.0; }
      if ( roadE && abs( dx ) > rN ) { float az = abs( dz );
        sc *= 1.0 - 0.18 * ( 1.0 - smoothstep( 0.4, 1.3, abs( az - ( aE > 0.5 ? 5.5 : 3.0 ) ) ) );
        if ( aE > 0.5 ) { yel = step( abs( az - 0.28 ), 0.1 ); pnt = step( abs( az - 3.7 ), 0.08 ) * step( fract( vW.x / 12.0 ), 0.3 ) + step( abs( az - 7.6 ), 0.07 ); }
        else yel = step( az, 0.09 ) * step( fract( vW.x / 9.0 ), 0.5 ) * 0.6;
        if ( sN > 0.1 && abs( dx ) > rN + 0.8 && abs( dx ) < rN + 3.8 && az < rE - 0.4 ) pnt = max( pnt, step( fract( vW.z / 1.1 ), 0.5 ) );
        if ( sN > 0.1 && abs( dx ) > rN + 4.2 && abs( dx ) < rN + 4.65 && dx * dz > 0.0 && az < rE - 0.4 ) pnt = 1.0; }
      float wear = smoothstep( 0.2, 0.55, n2.g );
      sc = mix( sc, vec3( 0.62, 0.61, 0.57 ), pnt * wear ); sc = mix( sc, vec3( 0.55, 0.38, 0.06 ), yel * wear ); sr = mix( sr, 0.7, max( pnt, yel ) );
    } else {
      float ax = inN ? abs( dx ) : abs( dz ), rr = inN ? rN : rE, along = inN ? vW.z : vW.x;
      sc = vec3( 0.36, 0.345, 0.32 ) * ( 0.86 + 0.28 * n2.r ); sr = 0.86;
      sc *= mix( 1.0, texture2D( tDA, vW.zx / 2.6 ).r * 2.0, 0.35 );
#ifdef LA_GND
      if ( uGnd > 0.5 ) sc = vec3( 0.31, 0.3, 0.28 ) * ( 0.9 + 0.2 * n1.r ) * max( 1.0 + ( laTG( tGD, vec2( along, ax - rr ) / 6.4, gdx, gdy ).r * 2.0 - 1.0 ) * 1.5, 0.25 );   // the photo pavement: 1.6 m slabs along the street
#endif
      if ( ( inN ? aN : aE ) < 0.5 && ax > rr + 0.4 && ax < rr + 1.9 ) {   // the parkway strip
        sc = mix( vec3( 0.2, 0.21, 0.11 ), vec3( 0.3, 0.27, 0.16 ), n2.g ) * ( 0.8 + 0.4 * n1.b );
#ifdef LA_GND
        if ( uGnd > 0.5 ) sc = mix( vec3( 0.075, 0.125, 0.045 ), vec3( 0.2, 0.18, 0.09 ), smoothstep( 0.4, 0.75, n2.g ) ) * ( 0.5 + laTG( tGD, vW.xz / 3.2, gdx * 2.0, gdy * 2.0 ).g );
#endif
      }
      sc = mix( sc, vec3( 0.5, 0.49, 0.45 ), 1.0 - smoothstep( 0.2, 0.32, ax - rr ) );
#ifdef LA_GND
      if ( uGnd < 0.5 )
#endif
      sc *= 1.0 - 0.3 * step( fract( along / 1.6 ), 0.035 );
    }
    col = mix( col, sc, kN ); gR = mix( gR, sr, kN );
  }
  if ( lkLamp > 0.01 && kN > 0.0 ) {
    float pN = 0.0, pE = 0.0;
    if ( sN > 0.1 && abs( dx ) < wN + 12.0 ) { float sp = aN > 0.5 ? 32.0 : 42.0, o = rN + 1.4, a1 = mod( f.y - ( aN > 0.5 ? 16.0 : 21.0 ) + sp * 0.5, sp ) - sp * 0.5;
      pN = laPool( vec2( dx - o, a1 ) ); if ( aN > 0.5 ) pN += laPool( vec2( dx + o, mod( f.y - 32.0 + sp * 0.5, sp ) - sp * 0.5 ) ); }
    if ( sE > 0.1 && abs( dz ) < wE + 12.0 ) { float sp = aE > 0.5 ? 32.0 : 42.0, o = rE + 1.4, a1 = mod( f.x - ( aE > 0.5 ? 16.0 : 21.0 ) + sp * 0.5, sp ) - sp * 0.5;
      pE = laPool( vec2( dz + o, a1 ) ); if ( aE > 0.5 ) pE += laPool( vec2( dz - o, mod( f.x - 32.0 + sp * 0.5, sp ) - sp * 0.5 ) ); }
    gE += ( min( col, vec3( 0.2 ) ) + 0.03 ) * ( mix( vec3( 1.0, 0.55, 0.2 ), vec3( 0.95, 0.9, 0.8 ), aN ) * pN + mix( vec3( 1.0, 0.55, 0.2 ), vec3( 0.95, 0.9, 0.8 ), aE ) * pE ) * lkLamp * 4.0 * kN;
  }
}
#ifdef LA_WASH
// THE WASH (vWU = metres across, signed, and along): weathered concrete panels with tar joints every 6 m, the walls' streaks and the
// high-water line, the bed's silt and oil, the wet dark edge and the slime of the low-flow channel; outside the lip the street ground stays
{ float ad = abs( vWU.x ), zz = vWU.y;
  if ( ad < 37.6 ) {
    float kD = 1.0 - smoothstep( 700.0, 1600.0, dist ), wall = smoothstep( 21.9, 22.3, ad ) * ( 1.0 - smoothstep( 35.0, 35.4, ad ) );
    vec2 tuv = wall > 0.5 ? vec2( zz / 6.0, ( ad - 22.0 ) / 13.0 ) : vec2( vWU.x / 5.5, zz / 6.0 );
    vec3 cc = sRGBToLinear( texture2D( tWash, tuv ) ).rgb; if ( wall < 0.5 ) cc = mix( vec3( 0.3, 0.29, 0.27 ), cc, 0.7 );   // the bed: the streaks only faintly
    cc *= vec3( 1.0, 0.97, 0.9 ) * ( 0.84 + 0.32 * n0.r );
    float fz = max( fwidth( zz ), 0.004 ), fx = max( fwidth( vWU.x ), 0.004 );
    float seam = 1.0 - smoothstep( 0.03, 0.03 + 1.5 * fz, abs( fract( zz / 6.0 + 0.5 ) - 0.5 ) * 6.0 );
    if ( wall < 0.5 && ad < 21.9 ) seam = max( seam, 1.0 - smoothstep( 0.03, 0.03 + 1.5 * fx, abs( fract( vWU.x / 5.5 + 0.5 ) - 0.5 ) * 5.5 ) );
    seam = max( seam, 1.0 - smoothstep( 0.06, 0.06 + 1.5 * fx, abs( ad - 22.0 ) ) );
    cc *= 1.0 - 0.5 * seam * kD;
    if ( wall > 0.0 ) { float tide = smoothstep( 23.2, 23.7, ad ) * ( 1.0 - smoothstep( 24.4, 25.4 + 0.8 * n1.b, ad ) );
      cc *= 1.0 - wall * ( 0.22 * tide + 0.18 * ( 1.0 - smoothstep( 22.0, 24.2, ad ) ) );
      cc = mix( cc, cc * vec3( 0.86, 0.8, 0.7 ), wall * ( 1.0 - smoothstep( 22.0, 25.5, ad ) ) ); }
    else { cc *= mix( 1.0, 0.68, smoothstep( 0.6, 0.78, n1.g ) * kD ); cc = mix( cc, cc * vec3( 0.9, 0.86, 0.78 ), smoothstep( 0.55, 0.75, n0.g ) );
      float wet = 1.0 - smoothstep( 4.0, 6.5 + 2.5 * n1.r, ad ), slime = 1.0 - smoothstep( 3.9, 4.7 + 0.6 * n2.r, ad );
      cc = mix( cc * ( 1.0 - 0.5 * wet ), vec3( 0.035, 0.045, 0.025 ), slime * 0.85 ); gR = mix( 0.9, 0.5, wet ); }
    if ( ad > 35.2 ) cc *= 1.08;
    col = cc; if ( wall > 0.0 ) gR = 0.92;
  }
}
#endif
vec3 lite = texture2D( tLite, cuv ).rgb;
float kF = smoothstep( uNear * 0.35, uNear * 1.1, dist );
vec3 glow = ( lite.r * vec3( 1.0, 0.42, 0.1 ) * 0.36 + lite.g * vec3( 0.85, 0.8, 0.7 ) * 0.16 + lite.b * vec3( 1.0, 0.62, 0.3 ) * 0.22 ) * lkLamp;
gE += glow * mix( clamp( col * 3.0, 0.0, 1.0 ) * 0.5, vec3( 1.0 ), kF );
// at night (the lamps full on) the moon on pale lots, plazas and pavements read as snow from the air: the ground's albedo
// drops to ~45 % (the asphalt barely changes; the lamp pools and the bake's glow above are emissive and keep their light)
diffuseColor.rgb = col * ( 1.0 - 0.55 * smoothstep( 0.86, 1.0, lkLamp ) * smoothstep( 0.12, 0.3, max( col.r, max( col.g, col.b ) ) ) * ( 1.0 - smoothstep( 1.0, 6.0, vW.y ) ) );   // the basin only (the hills keep their moonlight)
`;
  // groundMat(of): of = the ground material -> THE WASH's variant (LA_WASH: the aWU attribute, the concrete texture; the same uniforms)
  function groundMat(of) {
    const T = TH, K = kit(), m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }), W = !!of;
    const gnd = R.q !== 'low' && !HLA.T.noPhoto && !HLA.T.noFac;   // the photo ground: never on the low tier
    m.defines = W ? { LK_AP: '', LA_WASH: '' } : { LK_AP: '' }; if (gnd) { m.defines.LA_GND = ''; m.extensions = { shaderTextureLOD: true }; }
    const U = W ? Object.assign({ tWash: photoU('tex_wash.jpg', R.tex.wash) }, of.userData.laU) : { tCity: { value: R.tex.city }, tLite: { value: R.tex.lite }, tStreet: { value: R.tex.street }, tNoise: { value: R.tex.noise },
      uCity: { value: new T.Vector4(CITY.x0, CITY.z0, 1 / CITY.w, 1 / CITY.h) }, uNear: { value: qs().near * 3.2 }, lkLamp: K ? K.U.lamp : { value: 0 },
      tDA: photoU('det_asphalt.jpg'), tDS: gnd ? { value: greyTex() } : photoU('det_scrub.jpg'), uGnd: flagU(), tCityG: { value: R.tex.cityG || R.tex.city }, tGD: gnd ? photoU('det_ground' + (R.q === 'high' ? '' : '_lo') + '.jpg', null, { done: () => { flagOn(U.uGnd); } }) : { value: null },
      tHR: { value: gnd ? greyTex() : null }, tHG: { value: gnd ? greyTex() : null }, uHill: flagU() };
    // the wild ground's three photographs go in together (the shader reads their colours as they are: one alone would tint the hills)
    if (gnd && !W) { let n = 0; const lo = R.q === 'high' ? '' : '_lo', trio = ['hill_chap', 'hill_rock', 'hill_grass'].map(f => photoU(f + lo + '.jpg', null, { done: () => { if (++n < 3) return; U.tDS.value = trio[0].value; U.tHR.value = trio[1].value; U.tHG.value = trio[2].value; flagOn(U.uHill); } })); }
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
      sh.vertexShader = (W ? 'attribute vec2 aWU; varying vec2 vWU;\n' : '') + 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;' + (W ? ' vWU = aWU;' : ''));
      sh.fragmentShader = (W ? 'uniform sampler2D tWash; varying vec2 vWU;\n' : '') + G_PARS + sh.fragmentShader.replace('#include <map_fragment>', G_MAP).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gE;'); };
    m.customProgramCacheKey = () => (W ? 'laGroundW' : 'laGround') + (gnd ? 'G' : ''); m.userData.rlSkip = true; m.userData.laU = U; return keep(m);
  }
  // the buildings: aC = wall colour + lit fraction, aR = roof colour + style, aB = (base y, floor height, seed): window grids by style, lit windows at night
  // THE WIDE FRONTS (tFB fac_base, 4096 x 2048: twelve slots, 4 x 3): 0 a lobby with its doors, 1 lobby glass (13.3 m x 6.6 m),
  //   2 a corrugated warehouse front (16.5 x 8.9), 3 a brick one with its dock (11.3 x 5.7), 4 a repair garage (10 x 5.07),
  //   5 a parking entrance (7.7 x 3.9), 6..9 four murals (16:9), 10 and 11 the towers' cells (laTower). Generated photographs, no brands and no lettering.
  const B_WIDE = `
#ifdef LA_FAC
uniform sampler2D tFB;
uniform sampler2D tFR;   // fac_roof 2048 x 2048, four quarters: asphalt shingles | clay barrel tiles (whole periods: they repeat) / two flat roofs with their plant, from straight above
vec3 laFB( float k, float su, float sv, vec2 m, vec2 dx, vec2 dy ) {   // slot k, across 0..1, up 0..1 (0 = the ground); m: the slot's metres
  vec2 gs = vec2( 0.25 / m.x, 0.33333 / m.y );
  vec3 c = laTG( tFB, vec2( ( mod( k, 4.0 ) + clamp( su, 0.004, 0.996 ) ) * 0.25, 1.0 - ( floor( k * 0.25 ) + clamp( 1.0 - sv, 0.008, 0.992 ) ) * 0.33333 ), dx * gs, dy * gs ).rgb;
  return c * c;
}
// a tile of w metres repeated along a wall from its middle, mirrored cell to cell and stretched by a fifth at most: the cells meet the
// corners, and what is left over at the two ends is the tile's own plain edge
float laMir( float ul, float wl, float w, out float ci ) {
  float n = max( 1.0, floor( wl / w + 0.5 ) ), c = ( ul - wl * 0.5 ) / ( w * clamp( wl / ( n * w ), 0.8, 1.2 ) ) + n * 0.5;
  ci = floor( c ); float f = c - ci; return mod( ci, 2.0 ) > 0.5 ? 1.0 - f : f;
}
// styles 3..6: true when this fragment was shaded here (else the drawn facade goes on)
bool laWide( float st, float u, float v, float fh, float seed, float lit, vec3 wallC, vec3 bfn, vec2 dWx, vec2 dWy, out vec3 alb, out float rr, out vec3 emi ) {
  alb = wallC; rr = 0.86; emi = vec3( 0.0 );
  float wl = 1e4, ul = -u, top = 1e4, fidx = 0.0, ci = 0.0;
  if ( vX.z > vX.x ) { top = vB.w - vB.x;
    if ( abs( bfn.z ) > 0.5 ) { wl = vX.z - vX.x; if ( bfn.z > 0.0 ) { ul = vW.x - vX.x; } else { ul = vX.z - vW.x; fidx = 1.0; } }
    else { wl = vX.w - vX.y; if ( bfn.x > 0.0 ) { ul = vX.w - vW.z; fidx = 2.0; } else { ul = vW.z - vX.y; fidx = 3.0; } } }
  bool boxed = wl < 9000.0; float hb = laH( vec3( seed, 4.0, 9.0 ) ), hf = laH( vec3( seed, fidx, 3.0 ) );
  if ( st < 4.5 ) {
    // offices and towers: the street floor is a granite and glass lobby, two storeys of it under a tower, the lower half under a low block
    if ( vB.x > 1.0 || top < fh * 2.0 + 2.0 ) return false;
    bool tall = !boxed || top > 26.0; float Hb = tall ? fh * 2.0 - 0.4 : fh - 0.25, Ht = tall ? Hb : 6.07;
    if ( v > Hb + ( tall ? 0.4 : 0.25 ) ) return false;
    if ( v > Hb ) { alb = vec3( 0.035, 0.035, 0.04 ); rr = 0.45; return true; }       // the band over it
    float su = laMir( ul, wl, 13.3, ci ), nC = max( 1.0, floor( wl / 13.3 + 0.5 ) );
    float k = ( boxed && wl > 9.0 && abs( ci - floor( hf * nC ) ) < 0.5 && laH( vec3( seed, fidx, 5.0 ) ) < 0.8 ) ? 0.0 : 1.0;
    vec3 sp = laFB( k, su, v / Ht, vec2( 13.3, Ht ), dWx, dWy );
    alb = sp; rr = mix( 0.5, 0.1, 1.0 - smoothstep( 0.01, 0.07, dot( sp, vec3( 0.3, 0.5, 0.2 ) ) ) );
    emi = sp * ( 0.2 + ( k < 0.5 ? 1.2 : 0.9 * step( 0.4, laH( vec3( ci, seed, 8.0 ) ) ) ) );
    return true;
  }
  if ( !boxed ) return false;
  if ( st > 5.5 ) {
    // the parking structure: an entrance in the middle of some of its walls
    if ( wl < 9.5 || v > 3.9 || hf > 0.6 ) return false;
    float su = ( ul - wl * 0.5 ) / 7.7 + 0.5; if ( su < 0.0 || su > 1.0 ) return false;
    vec3 sp = laFB( 5.0, su, v / 3.9, vec2( 7.7, 3.9 ), dWx, dWy );
    alb = sp * clamp( wallC / vec3( 0.339, 0.314, 0.292 ), 0.6, 1.5 ); rr = 0.9; emi = sp * 0.5 * step( 0.28, su ) * step( su, 0.72 );
    return true;
  }
  // warehouses: the whole front from a photograph. q: the tile's metres across and up, the top of its lower part, where its top strip
  // (the clerestory) starts (2: none). Between the two: the sheet's or the blocks' own plain band folded upward, or laid brick.
  float kind = ( hb < 0.42 || ( hb > 0.75 && top > 9.5 ) ) ? 2.0 : hb < 0.75 ? 3.0 : 4.0;   // corrugated sheet, brick, the repair garage (low sheds only)
  vec4 q = kind < 2.5 ? vec4( 16.5, 8.9, 0.508, 0.869 ) : kind < 3.5 ? vec4( 11.3, 5.7, 0.682, 0.682 ) : vec4( 10.0, 5.07, 0.7, 2.0 );
  vec3 base = kind < 2.5 ? vec3( 0.498, 0.506, 0.501 ) : kind < 3.5 ? vec3( 0.322, 0.179, 0.128 ) : vec3( 0.198, 0.369, 0.365 );
  float su = laMir( ul, wl, q.x, ci ), vb = q.z * q.y, vs = ( 1.0 - min( q.w, 1.0 ) ) * q.y, sv = v / q.y;
  // a mural in place of the doors: about one wall in four of the brick and block sheds, where it fits
  float mh = min( min( top - vs - 1.0, 6.5 ), ( wl - 1.5 ) * 0.5625 );
  bool mur = kind > 2.5 && mh > 3.2 && laH( vec3( seed, fidx, 11.0 ) ) < 0.27, fill = false, strip = false;
  if ( top - v < vs ) { sv = 1.0 - ( top - v ) / q.y; strip = true; }
  else if ( v >= vb || mur ) {
    if ( kind > 2.5 && kind < 3.5 ) fill = true;
    else { float sp_ = kind < 2.5 ? 0.345 : 0.26, f = mod( max( v - ( mur ? 0.0 : vb ), 0.0 ) / q.y, 2.0 * sp_ ); sv = q.z + ( f < sp_ ? f : 2.0 * sp_ - f ); }
  }
  float rel = texture2D( tFM, vec2( ul, v ) / 1.6 ).g * 2.0 - 1.0;
  vec3 sp = fill ? base * ( 1.0 + rel * 1.15 ) * ( 1.0 - 0.3 * step( abs( v - vb ), 0.06 ) ) : laFB( kind, su, sv, q.xy, dWx, dWy );
  sp *= mix( vec3( 1.0 ), clamp( wallC / base, 0.6, 1.5 ), 0.3 );
  if ( mur && !strip ) {
    float mw = mh / 0.5625, mx = ( ul - ( wl - mw ) * 0.5 ) / mw, my = ( v - 0.55 ) / mh;
    if ( mx > 0.0 && mx < 1.0 && my > 0.0 && my < 1.0 )
      sp = laFB( 6.0 + min( floor( laH( vec3( seed, fidx, 12.0 ) ) * 4.0 ), 3.0 ), mx, my, vec2( mw, mh ), dWx, dWy ) * ( 1.0 + rel * ( kind < 3.5 ? 0.55 : 0.15 ) );
  }
  alb = sp * ( 0.8 + 0.2 * smoothstep( 0.0, 1.2, v ) ); rr = kind < 2.5 ? 0.62 : 0.88;
  // lit at night: the clerestory band, the open repair bays
  if ( strip ) emi = sp * 1.1 * step( laH( vec3( ci, seed, 7.0 ) ), lit + 0.3 ) * ( kind < 2.5 ? step( 0.882, sv ) * step( sv, 0.946 ) : step( 0.712, sv ) * step( sv, 0.85 ) );
  else if ( kind > 3.5 && !mur && v < 3.2 ) emi = sp * 0.6;
  return true;
}
// THE TOWERS (styles 3 and 4 above the lobby): the office blocks' and towers' fronts from photographs. The right half of tFB's bottom row
// holds 32 cells of one bay x one storey (127 x 320, two rows of sixteen from (2064, 1388) and (2064, 1728): four families x eight), cut on
// the mullions' centre lines with the spandrel at the foot: 0 an aluminium curtain wall, 1 flush blue glazing (the glass towers);
// 2 ribbon windows in precast bands, 3 punched windows (the offices). The last two of each family have their blind drawn.
// At night a lit room is a box behind the glass (tFW's spare corner from (1536, 1536): eight rooms of 256 x 128, each photographed down its
// middle with the far wall s of the frame): the ray through the pane is followed to the box's floor, ceiling or walls, so a room keeps
// its depth as the camera moves. A floor is open-plan (nine bays to a room), mid (five) or cellular (four).
float laBox( vec2 p, vec4 q, float e ) { return smoothstep( q.x - e, q.x + e, p.x ) * ( 1.0 - smoothstep( q.y - e, q.y + e, p.x ) ) * smoothstep( q.z - e, q.z + e, p.y ) * ( 1.0 - smoothstep( q.w - e, q.w + e, p.y ) ); }
void laTower( float st, float u, float v, float fh, float seed, float lit, vec3 wallC, vec3 bfn, vec2 dWx, vec2 dWy, out vec3 alb, out float rr, out float mm, out vec3 emi, out vec3 nrm ) {
  float wl = 1e4, ul = -u, top = 1e4, fidx = 0.0;
  if ( vX.z > vX.x ) { top = vB.w - vB.x;
    if ( abs( bfn.z ) > 0.5 ) { wl = vX.z - vX.x; if ( bfn.z > 0.0 ) { ul = vW.x - vX.x; } else { ul = vX.z - vW.x; fidx = 1.0; } }
    else { wl = vX.w - vX.y; if ( bfn.x > 0.0 ) { ul = vX.w - vW.z; fidx = 2.0; } else { ul = vW.z - vX.y; fidx = 3.0; } } }
  bool boxed = wl < 9000.0, gl = st > 3.5; float hb = laH( vec3( seed, 4.0, 9.0 ) );
  float fam = gl ? ( hb < 0.5 ? 0.0 : 1.0 ) : ( hb < 0.55 ? 2.0 : 3.0 );
  // per family: the pane inside its cell (x0, x1, y0, y1, up from the cell's foot), the room's floor and ceiling there, the photos' mean,
  // the brightness where a drawn blind starts and where it is whole
  vec4 gq = fam < 0.5 ? vec4( 0.07, 0.95, 0.235, 0.99 ) : fam < 1.5 ? vec4( 0.03, 0.97, 0.31, 0.985 ) : fam < 2.5 ? vec4( 0.03, 0.97, 0.47, 0.985 ) : vec4( 0.31, 0.74, 0.26, 0.725 );
  vec2 rv = fam < 0.5 ? vec2( 0.21, 1.0 ) : fam < 1.5 ? vec2( 0.29, 1.0 ) : fam < 2.5 ? vec2( 0.235, 1.0 ) : vec2( 0.02, 0.785 );
  vec3 favg = fam < 0.5 ? vec3( 0.311, 0.349, 0.36 ) : fam < 1.5 ? vec3( 0.262, 0.37, 0.432 ) : fam < 2.5 ? vec3( 0.32, 0.31, 0.286 ) : vec3( 0.394, 0.377, 0.35 );
  vec2 bt = fam < 0.5 ? vec2( 0.36, 0.5 ) : fam < 1.5 ? vec2( 0.42, 0.55 ) : fam < 2.5 ? vec2( 0.2, 0.32 ) : vec2( 0.3, 0.42 );
  float cw0 = fh * 0.375, nC = max( 1.0, floor( wl / cw0 + 0.5 ) ), cwF = boxed ? wl / nC : cw0;
  float cu = ul / cwF, ci = floor( cu ), cx = cu - ci, fi = floor( v / fh ), cv = v / fh - fi;
  float aa = clamp( max( ( dWx.x + dWy.x ) / cwF, ( abs( dWx.y ) + abs( dWy.y ) ) / fh ) * 2.0 - 0.9, 0.0, 1.0 );
  float hv = laH( vec3( ci, fi, seed + 21.0 + fidx ) ), k = fam * 8.0 + min( floor( hv * 8.0 ), 7.0 ), hp = laH( vec3( ci, fi, seed + 41.0 ) );
  float sx = fract( hv * 8.0 ) > 0.5 ? 1.0 - cx : cx;   // half the cells mirrored
  vec2 gs = vec2( 0.0310059 / cwF, 0.15625 / fh );
  vec3 ph = laTG( tFB, vec2( 0.503906 + ( mod( k, 16.0 ) + clamp( sx, 0.012, 0.988 ) ) * 0.0310059, 0.322266 - floor( k * 0.0625 ) * 0.166016 - ( 1.0 - clamp( cv, 0.006, 0.994 ) ) * 0.15625 ), dWx * gs, dWy * gs ).rgb; ph *= ph;
  float gls = laBox( vec2( sx, cv ), gq, 0.012 ), lum = dot( ph, vec3( 0.3, 0.5, 0.2 ) ), ga = ( gq.y - gq.x ) * ( gq.w - gq.z );
  // a glass tower takes its own tint over the whole front; an office's concrete takes the wall colour, its windows and their frames stay as photographed
  vec3 tint = gl ? clamp( wallC / vec3( 0.24, 0.3, 0.33 ), 0.5, 1.7 ) * 0.8 : clamp( wallC / ( fam < 2.5 ? vec3( 0.518, 0.495, 0.451 ) : vec3( 0.453, 0.432, 0.398 ) ), 0.5, 2.0 );
  float own = gl ? 0.0 : fam < 2.5 ? smoothstep( 0.45, 0.47, cv ) : laBox( vec2( sx, cv ), vec4( 0.2, 0.81, 0.225, 0.815 ), 0.012 );
  float grime = 1.0 + ( texture2D( tDW, vec2( u, v ) * 0.25 ).r * 2.0 - 1.0 ) * ( gl ? 0.5 : 1.2 );
  emi = vec3( 0.0 ); nrm = vec3( 0.0 );
  if ( boxed && top - fi * fh < fh * 0.8 ) {   // what is left over under the roof line: a plain parapet
    alb = ( gl ? vec3( 0.2, 0.21, 0.22 ) * tint : wallC * 0.9 ) * grime; rr = gl ? 0.5 : 0.88; mm = gl ? 0.25 : 0.0; return;
  }
  alb = ph * mix( tint * grime, vec3( 1.0 ), own );
  // the glass mirrors the sky; each pane sits a little out of true, so the reflections break from pane to pane
  float gloss = fam < 0.5 ? max( gls, 0.45 ) : fam < 1.5 ? 1.0 : gls, glossF = fam < 0.5 ? 0.8 : fam < 1.5 ? 1.0 : ga, met = gl ? 0.5 : 0.3;
  rr = mix( 0.88, 0.07 + 0.1 * hp, gloss ); mm = met * gloss;
  nrm = ( vec3( bfn.z, 0.0, -bfn.x ) * ( hp - 0.5 ) + vec3( 0.0, laH( vec3( ci, fi, seed + 43.0 ) ) - 0.5, 0.0 ) ) * 0.05 * gls * ( 1.0 - aa );
  // far away the cells blur to their mean
  vec3 far = gl ? favg * tint : mix( wallC * 0.95, fam < 2.5 ? vec3( 0.111, 0.115, 0.111 ) : vec3( 0.15, 0.155, 0.158 ), fam < 2.5 ? 0.5 : 0.27 );
  alb = mix( alb, far, aa ); rr = mix( rr, mix( 0.88, 0.12, glossF ), aa ); mm = mix( mm, met * glossF, aa );
  if ( lkLamp > 0.004 ) {
    float hc = laH( vec3( seed, fi, 31.0 ) ), nb = hc < 0.4 ? 9.0 : hc < 0.66 ? 5.0 : 4.0;
    float rc = ( cu + floor( laH( vec3( seed, fi, 33.0 ) ) * nb ) ) / nb, ri = floor( rc ), hr = laH( vec3( ri, fi, seed + 13.0 + fidx ) );
    float on = step( laH( vec3( ri, fi, seed + 7.0 + fidx * 3.0 ) ), lit );
    vec3 wcol = mix( vec3( 1.0, 0.9, 0.76 ), vec3( 0.84, 0.92, 1.0 ), step( 0.6, hr ) ), near = vec3( 0.0 );
    if ( on > 0.5 && aa < 0.99 && gls > 0.003 ) {
      float hk = fract( hr * 17.0 );
      float kr = nb > 8.5 ? ( hk < 0.5 ? 0.0 : 6.0 ) : nb > 4.5 ? ( hk < 0.62 ? 1.0 : 4.0 ) : ( hk < 0.3 ? 2.0 : hk < 0.55 ? 3.0 : hk < 0.82 ? 5.0 : 7.0 );
      // per room: the far wall's share of its picture, its depth (m)
      vec2 rq = kr < 0.5 ? vec2( 0.5, 9.0 ) : kr < 1.5 ? vec2( 0.5, 6.0 ) : kr < 2.5 ? vec2( 0.5, 6.5 ) : kr < 3.5 ? vec2( 0.518, 5.0 ) : kr < 4.5 ? vec2( 0.5, 8.0 ) : kr < 5.5 ? vec2( 0.5, 5.0 ) : kr < 6.5 ? vec2( 0.574, 8.0 ) : vec2( 0.5, 4.5 );
      float Wr = nb * cwF, Hr = ( rv.y - rv.x ) * fh, flip = fract( hr * 5.0 ) < 0.5 ? -1.0 : 1.0;
      vec3 rd = vW - cameraPosition;
      vec3 d = vec3( ( rd.x * bfn.z - rd.z * bfn.x ) * flip / ( Wr * 0.5 ), rd.y / ( Hr * 0.5 ), max( -( rd.x * bfn.x + rd.z * bfn.z ) / rq.y, 1e-4 ) );
      d.xy += ( 1.0 - step( 1e-5, abs( d.xy ) ) ) * 1e-5;
      vec3 p = vec3( ( ( rc - ri ) * 2.0 - 1.0 ) * flip, clamp( ( cv - rv.x ) / ( rv.y - rv.x ) * 2.0 - 1.0, -1.0, 1.0 ), 0.0 );
      vec2 tw = ( sign( d.xy ) - p.xy ) / d.xy; vec3 h = p + d * max( min( min( tw.x, tw.y ), 1.0 / d.z ), 0.0 );
      vec2 ruv = clamp( 0.5 + 0.5 * h.xy * rq.x / ( rq.x + h.z * ( 1.0 - rq.x ) ), 0.012, 0.988 ), rg = vec2( 0.125 / Wr, 0.0625 / Hr );
      vec3 rm = laTG( tFW, vec2( 0.75 + ( mod( kr, 2.0 ) + ruv.x ) * 0.125, 0.25 - ( floor( kr * 0.5 ) + 1.0 - ruv.y ) * 0.0625 ), dWx * rg, dWy * rg ).rgb; rm *= rm;
      // the lamps and white ceilings are held back, the dim rooms brought up; a drawn blind glows as one sheet
      near = mix( rm * wcol * 2.1 / ( 1.0 + 1.9 * dot( rm, vec3( 0.3, 0.5, 0.2 ) ) ), wcol * ( 0.2 + 0.6 * lum ), smoothstep( bt.x, bt.y, lum ) ) * gls;
    }
    emi = mix( near, vec3( 0.329, 0.264, 0.218 ) * 1.39 * lit * ga, aa );
  }
}
#endif
`;
  const B_PARS = `
uniform sampler2D tNoise; uniform float lkLamp; uniform sampler2D tDR; uniform sampler2D tDW;
varying vec3 vW; varying vec4 vC; varying vec4 vR; varying vec4 vB;
#ifdef LA_FAC
// PHOTO FACADES (generated photographs, packed by tools into three files in assets/m4):
//   tFW fac_win  2048 x 2048: 8 x 8 tiles of 256. Tiles 0..47 = 4 window families x 12 (aluminium sliders, sashes in painted brick,
//       wooden casements, steel loft windows), each frame in the middle 73.5 % of its tile; the bottom quarter = 6 doors, 256 x 512 each
//   tFS fac_shop 4096 x 2048: 4 x 4 shop fronts of 1024 x 512, each about 7.6 m x 4.4 m with its sign
//   tFM fac_mat  1024 x 1024: wall relief around 0.5: R stucco (4 m), G painted brick (1.6 m), B concrete panels (4.8 m)
// uFac turns 1 when all three have decoded; until then (and on the low tier, which never compiles this) the drawn windows stay.
uniform sampler2D tFW; uniform sampler2D tFS; uniform sampler2D tFM; uniform float uFac;
varying vec4 vX;   // the box's footprint x0, z0, x1, z1 (x1 <= x0: not a plain box); vB.w is then the box's top
#if __VERSION__ >= 300
#define laTG( s, uv, dx, dy ) textureGrad( s, uv, dx, dy )
#elif defined( GL_EXT_shader_texture_lod )
#define laTG( s, uv, dx, dy ) texture2DGradEXT( s, uv, dx, dy )
#else
#define laTG( s, uv, dx, dy ) texture2D( s, uv )
#endif
#endif
` + GLSL_H + B_WIDE;
  const B_MAP = `
vec3 bfn = normalize( ( vec4( normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ), 0.0 ) * viewMatrix ).xyz ); // camera-relative: steady far from the origin
if ( abs( bfn.x ) > 0.997 ) bfn = vec3( sign( bfn.x ), 0.0, 0.0 ); else if ( abs( bfn.z ) > 0.997 ) bfn = vec3( 0.0, 0.0, sign( bfn.z ) );
float st = floor( vR.a * 255.0 + 0.5 );
vec3 wallC = vC.rgb * vC.rgb, roofC = vR.rgb * vR.rgb;
float lit = vC.a, y0 = vB.x, fh = max( vB.y, 2.4 ), seed = floor( vB.z + 0.5 );
vec4 nz = texture2D( tNoise, vW.xz * 0.043 + vW.y * 0.021 );
vec3 alb = wallC; float bR = 0.86, bM = 0.0; vec3 bE = vec3( 0.0 );
#ifdef LA_FAC
vec2 dWx = vec2( length( dFdx( vW.xz ) ), dFdx( vW.y ) ), dWy = vec2( length( dFdy( vW.xz ) ), dFdy( vW.y ) );   // metres along the wall / up it, per pixel
vec3 bN = vec3( 0.0 );   // a pane's lean (world), added to the normal after it is made
#endif
if ( st > 8.5 ) {
  if ( st < 9.5 ) { alb = roofC * ( 0.78 + 0.34 * nz.g ) * ( 1.0 - 0.2 * step( fract( vW.y * 3.4 ), 0.16 ) ); bR = 0.82;
#ifdef LA_FAC
    if ( uFac > 0.5 ) {   // the pitched roofs: clay barrel tiles on the red and brown ones, asphalt shingles on the others, laid up the slope
      vec2 hd = normalize( bfn.xz + 1e-5 ); bool clay = roofC.r > roofC.b * 1.8 && roofC.r > roofC.g * 1.25;
      vec2 tuv = vec2( dot( vW.xz, vec2( -hd.y, hd.x ) ), vW.y / max( length( bfn.xz ), 0.25 ) ) / ( clay ? vec2( 3.4, 4.4 ) : vec2( 2.64, 2.31 ) );
      vec2 tdx = dFdx( tuv ), tdy = dFdy( tuv ); float rk = 1.0 - smoothstep( 0.1, 0.35, max( length( tdx ), length( tdy ) ) );
      vec3 rp = laTG( tFR, vec2( clay ? 0.5 : 0.0, 0.5 ) + clamp( fract( tuv ), 0.004, 0.996 ) * 0.5, tdx * 0.5, tdy * 0.5 ).rgb; rp *= rp;
      alb = roofC * ( 0.9 + 0.2 * nz.g ) * mix( vec3( 1.0 ), clamp( rp / ( clay ? vec3( 0.362, 0.161, 0.092 ) : vec3( 0.23, 0.229, 0.214 ) ), 0.2, 2.2 ), rk ); bR = clay ? 0.78 : 0.93;
    }
#endif
  }
  else if ( st < 10.5 ) { float w = texture2D( tNoise, vW.xz * 0.35 + vec2( vB.w * 0.03, vB.w * 0.021 ) ).b; alb = mix( vec3( 0.02, 0.2, 0.3 ), vec3( 0.25, 0.6, 0.65 ), smoothstep( 0.55, 0.8, w ) ); bR = 0.06; bE = vec3( 0.04, 0.3, 0.42 ) * lkLamp; }
  else if ( st < 11.5 ) { alb = wallC * 0.25; bE = wallC * ( 0.25 + 3.2 * lkLamp ); bR = 0.35; }
  else if ( st < 12.5 ) { alb = wallC * ( 0.75 + 0.35 * nz.r ); bR = 0.92; }
  else { alb = wallC * 0.4; bE = wallC * ( 0.6 + 2.4 * lkLamp ); bR = 0.5; }
} else if ( bfn.y > 0.7 ) {
  alb = roofC * ( 0.74 + 0.4 * nz.r ) * mix( 1.0, texture2D( tDR, vW.xz / 14.0 ).r * 2.0, 0.6 ); bR = 0.9;
#ifdef LA_FAC
  if ( uFac > 0.5 && vX.z > vX.x && st < 8.5 ) {   // the big flat roofs carry their plant: air handlers, ducts, skylights, solar panels
    vec2 rsz = vX.zw - vX.xy; float rs = min( min( rsz.x, rsz.y ) - 1.0, 24.0 );
    if ( rs > 12.0 ) {
      vec2 rc = vX.xy + rsz * 0.5 + ( vec2( laH( vec3( seed, 1.0, 2.0 ) ), laH( vec3( seed, 2.0, 2.0 ) ) ) - 0.5 ) * ( rsz - rs ) * 0.8;
      vec2 ruv = ( vW.xz - rc ) / rs; if ( laH( vec3( seed, 5.0, 2.0 ) ) > 0.5 ) ruv = vec2( -ruv.y, ruv.x ); ruv += 0.5;
      float edge = smoothstep( 0.0, 0.06, min( min( ruv.x, 1.0 - ruv.x ), min( ruv.y, 1.0 - ruv.y ) ) ) * ( 1.0 - smoothstep( 0.03, 0.1, length( dFdx( vW.xz ) ) / rs ) );
      if ( edge > 0.0 ) {
        float kk = step( 0.5, laH( vec3( seed, 3.0, 2.0 ) ) );
        vec3 rp = laTG( tFR, vec2( kk * 0.5, 0.0 ) + clamp( ruv, 0.004, 0.996 ) * 0.5, dFdx( vW.xz ) * 0.5 / rs, dFdy( vW.xz ) * 0.5 / rs ).rgb; rp *= rp;
        alb *= mix( vec3( 1.0 ), clamp( rp / ( kk < 0.5 ? vec3( 0.269, 0.256, 0.224 ) : vec3( 0.256, 0.272, 0.285 ) ), 0.12, 2.6 ), edge );
      }
    }
  }
#endif
} else if ( st < 6.5 ) {
  vec2 tg = normalize( vec2( -bfn.z, bfn.x ) + 1e-5 ); float u = dot( vW.xz, tg ), v = vW.y - y0;
#ifdef LA_FAC
  if ( uFac > 0.5 && st < 2.5 ) {
    // houses, shops, apartments. The wall's own length and a coordinate that grows to the viewer's right: the cells fit the wall
    // (no window is cut at a corner) and the photos are not mirrored. A shape that is not a plain box keeps world-anchored cells.
    float wl = 1e4, ul = -u, top = 1e4, fidx = 0.0;
    if ( vX.z > vX.x ) {
      top = vB.w - y0;
      if ( abs( bfn.z ) > 0.5 ) { wl = vX.z - vX.x; if ( bfn.z > 0.0 ) { ul = vW.x - vX.x; } else { ul = vX.z - vW.x; fidx = 1.0; } }
      else { wl = vX.w - vX.y; if ( bfn.x > 0.0 ) { ul = vX.w - vW.z; fidx = 2.0; } else { ul = vW.z - vX.y; fidx = 3.0; } }
    }
    bool boxed = wl < 9000.0;
    float hb = laH( vec3( seed, 4.0, 9.0 ) );   // one roll per building: its window family (0 sliders, 1 brick sashes, 2 casements, 3 loft)
    float fam = st < 0.5 ? ( hb < 0.5 ? 2.0 : hb < 0.8 ? 0.0 : 1.0 ) : st < 1.5 ? ( hb < 0.4 ? 1.0 : hb < 0.7 ? 0.0 : hb < 0.86 ? 3.0 : 2.0 ) : ( hb < 0.34 ? 0.0 : hb < 0.6 ? 1.0 : hb < 0.8 ? 2.0 : 3.0 );
    // per family: the cell's width, the frame's width and height, the sill (m); the photos' mean colour for the far fade
    vec4 fq = fam < 0.5 ? vec4( 3.2, 1.75, 1.67, 0.95 ) : fam < 1.5 ? vec4( 2.6, 1.12, 1.56, 0.92 ) : fam < 2.5 ? vec4( 3.0, 1.22, 1.5, 0.98 ) : vec4( 3.8, 2.05, 2.13, 0.78 );
    vec3 favg = fam < 0.5 ? vec3( 0.297, 0.274, 0.238 ) : fam < 1.5 ? vec3( 0.296, 0.263, 0.214 ) : fam < 2.5 ? vec3( 0.175, 0.16, 0.153 ) : vec3( 0.165, 0.146, 0.127 );
    // the wall: the building's own colour with its material's relief and the old grime
    bool brick = fam > 0.5 && fam < 1.5;
    vec3 m3 = texture2D( tFM, vec2( ul, v ) / ( brick ? 1.6 : 4.0 ) ).rgb;
    vec3 wc = wallC * ( 1.0 + ( ( brick ? m3.g : ( fam > 2.5 && hb > 0.93 ) ? m3.b : m3.r ) * 2.0 - 1.0 ) * ( brick ? 1.15 : 0.85 ) );
    wc *= 1.0 + ( texture2D( tDW, vec2( u, v ) * 0.25 ).r * 2.0 - 1.0 ) * 2.2;
    wc *= 0.86 + 0.24 * nz.b;
    vec3 emi = vec3( 0.0 ); float rr = 0.86;
    if ( st > 0.5 && st < 1.5 && v < 4.4 ) {
      // the shop band: whole shop fronts of about 7 m, a different one in each bay
      float nS = max( 1.0, floor( wl / 5.8 ) ), sW = boxed ? wl / nS : 7.0, tW = min( sW, 8.2 );
      float sc = ul / sW, si = floor( sc ), su = ( sc - si - 0.5 ) * sW / tW + 0.5, sv = v / 4.4;
      alb = wc * ( 0.76 + 0.24 * smoothstep( 0.0, 1.2, v ) );
      if ( su > 0.0 && su < 1.0 && sW > 4.3 ) {
        float k = mod( floor( hb * 16.0 ) + si * 7.0 + fidx * 3.0, 16.0 );
        vec2 gs = vec2( 0.25 / tW, 0.25 / 4.4 );
        vec3 sp = laTG( tFS, vec2( ( mod( k, 4.0 ) + clamp( su, 0.003, 0.997 ) ) * 0.25, 1.0 - ( floor( k * 0.25 ) + clamp( 1.0 - sv, 0.006, 0.994 ) ) * 0.25 ), dWx * gs, dWy * gs ).rgb; sp *= sp;
        alb = sp; rr = mix( 0.82, 0.22, 1.0 - smoothstep( 0.008, 0.07, dot( sp, vec3( 0.3, 0.5, 0.2 ) ) ) );
        emi = sp * ( 0.18 + 1.2 * step( 0.3, laH( vec3( si, seed, 8.0 ) ) ) );
      }
    } else {
      float base = 0.0, ffh = fh; if ( st > 0.5 && st < 1.5 ) { base = 4.4; ffh = 3.4; }
      float vv = v - base, nC = max( 1.0, floor( wl / fq.x + 0.5 ) ), cwF = boxed ? wl / nC : fq.x;
      float cu = ul / cwF, ci = floor( cu ), lx = ( cu - ci - 0.5 ) * cwF, fi = floor( vv / ffh ), ly = vv - fi * ffh;
      float ks = min( 1.0, min( ( ffh - 0.62 ) / fq.z, ( cwF - 0.5 ) / fq.y ) ), ww = fq.y * ks, wh = fq.z * ks, sy = min( fq.w, ( ffh - wh ) * 0.62 );
      // a window where the whole frame fits under the roof line; a house leaves some cells blank
      float has = step( 0.45, ks ) * step( base + fi * ffh + sy + wh + 0.2, top ) * ( st < 0.5 ? step( 0.4, laH( vec3( ci, fi, seed ) ) ) : 1.0 );
      float px = lx / ww + 0.5, py = ( ly - sy ) / wh, ti = fam * 12.0 + min( floor( laH( vec3( ci, fi, seed + 21.0 ) ) * 12.0 ), 11.0 );
      vec2 gs = vec2( 0.73529 / ( 8.0 * ww ), 0.73529 / ( 8.0 * wh ) );
      vec2 auv = vec2( ( mod( ti, 8.0 ) + 0.13235 + 0.73529 * px ) * 0.125, 1.0 - ( floor( ti * 0.125 ) + 0.13235 + 0.73529 * ( 1.0 - py ) ) * 0.125 );
      // one door on the ground floor of a wall (every apartment wall, most house walls)
      float isD = 0.0;
      if ( boxed && base < 1.0 && fi < 0.5 && ffh > 2.6 && cwF > 1.5 && abs( ci - floor( laH( vec3( seed, fidx, 3.0 ) ) * nC ) ) < 0.5 && ( st > 1.5 || laH( vec3( seed, fidx, 5.0 ) ) < 0.6 ) ) {
        isD = 1.0; has = 1.0; ww = 0.98; wh = 2.2; sy = 0.12; px = lx / ww + 0.5; py = ( ly - sy ) / wh;
        gs = vec2( 0.83333 / ( 8.0 * ww ), 0.90909 / ( 4.0 * wh ) );
        auv = vec2( ( min( floor( laH( vec3( seed, fidx, 7.0 ) ) * 6.0 ), 5.0 ) + 0.08333 + 0.83333 * px ) * 0.125, 0.25 - ( 0.04545 + 0.90909 * ( 1.0 - py ) ) * 0.25 );
      }
      float inw = has * step( 0.0, px ) * step( px, 1.0 ) * step( 0.0, py ) * step( py, 1.0 );
      vec3 ph = laTG( tFW, auv, dWx * gs, dWy * gs ).rgb; ph *= ph;
      // the wall around the frame: a soft shadow at the reveal, a streak under the sill, the coping at the top, the dark foot
      float dd = max( abs( lx ) - ww * 0.5, max( sy - ly, ly - sy - wh ) );
      vec3 w2c = wc * ( 1.0 - has * ( 0.2 * ( 1.0 - smoothstep( 0.0, 0.13, dd ) ) + 0.1 * step( abs( lx ), ww * 0.5 ) * step( ly, sy ) * ( 1.0 - smoothstep( 0.0, 0.55, sy - ly ) ) ) );
      w2c *= ( 1.0 - 0.24 * step( top - v, 0.22 ) ) * ( 0.76 + 0.24 * smoothstep( 0.0, 1.2, v ) );
      // far away the cells blur to the wall and the photos' mean
      float aa = clamp( max( ( dWx.x + dWy.x ) / cwF, ( abs( dWx.y ) + abs( dWy.y ) ) / ffh ) * 1.7 - 0.25, 0.0, 1.0 );
      float cover = ww * wh / ( cwF * ffh ) * ( st < 0.5 ? 0.6 : 1.0 );
      alb = mix( mix( w2c, ph, inw ), mix( wc, favg, cover ), aa );
      rr = mix( 0.86, 0.14, inw * ( 1.0 - aa ) * ( 1.0 - smoothstep( 0.012, 0.1, dot( ph, vec3( 0.3, 0.5, 0.2 ) ) ) ) );
      float on = step( laH( vec3( ci, fi, seed + 7.0 ) ), lit ) * ( 1.0 - isD );
      vec3 wcol = mix( vec3( 1.0, 0.72, 0.42 ), vec3( 0.75, 0.85, 1.0 ), step( 0.72, laH( vec3( ci, fi, seed + 9.0 ) ) ) );
      emi = mix( wcol * ( ph * 1.2 + 0.3 ) * on * inw * 0.9, vec3( 1.0, 0.76, 0.5 ) * lit * cover * 0.45, aa );
    }
    bR = rr; bM = 0.0; bE += emi * lkLamp;
  } else if ( uFac > 0.5 && st > 2.5 && laWide( st, u, v, fh, seed, lit, wallC, bfn, dWx, dWy, alb, bR, bE ) ) {
    bM = 0.0; bE *= lkLamp; alb *= 0.9 + 0.2 * nz.b;
  } else if ( uFac > 0.5 && st > 2.5 && st < 4.5 ) {
    vec3 tE; laTower( st, u, v, fh, seed, lit, wallC, bfn, dWx, dWy, alb, bR, bM, tE, bN ); bE = tE * lkLamp; alb *= 0.92 + 0.16 * nz.b;
  } else {
#endif
  float cw = st < 0.5 ? 3.6 : st < 1.5 ? 5.0 : st < 2.5 ? 3.2 : st < 3.5 ? 1.6 : st < 4.5 ? 1.5 : st < 5.5 ? 4.0 : 8.0;
  vec4 wr = st < 0.5 ? vec4( 0.3, 0.7, 0.3, 0.76 ) : st < 1.5 ? vec4( 0.06, 0.94, 0.07, 0.78 ) : st < 2.5 ? vec4( 0.22, 0.78, 0.3, 0.8 ) : st < 3.5 ? vec4( 0.04, 0.96, 0.36, 0.9 ) : st < 4.5 ? vec4( 0.04, 0.96, 0.06, 0.95 ) : st < 5.5 ? vec4( 0.1, 0.9, 0.0, 0.0 ) : vec4( 0.05, 0.95, 0.3, 0.93 );
  float ffh = fh, vv = v, shop = 0.0;
  if ( st > 0.5 && st < 1.5 ) { if ( v > 4.4 ) { vv = v - 4.4; ffh = 3.4; cw = 3.2; wr = vec4( 0.22, 0.78, 0.3, 0.8 ); } else { ffh = 4.4; shop = 1.0; } }
  if ( st > 4.5 && st < 5.5 ) { ffh = 100.0; }
  float cu = u / cw, cf = vv / ffh, ci = floor( cu ), fi = floor( cf ), fx = fract( cu ), fy = fract( cf );
  float win = step( wr.x, fx ) * step( fx, wr.y ) * step( wr.z, fy ) * step( fy, wr.w ), area = ( wr.y - wr.x ) * ( wr.w - wr.z );
  if ( st < 0.5 ) { win *= step( 0.45, laH( vec3( ci, fi, seed ) ) ); area *= 0.55; }
  if ( st > 4.5 && st < 5.5 ) { win = step( 0.1, fract( u / 4.0 ) ) * step( fract( u / 4.0 ), 0.9 ) * step( 4.9, v ) * step( v, 5.8 ); area = 0.08; }
  float aa = clamp( max( fwidth( cu ), fwidth( cf ) ) * 1.7 - 0.25, 0.0, 1.0 );
  float w2 = mix( win, area, aa );
  vec3 glass = ( st > 3.5 && st < 4.5 ) ? wallC * 0.3 + 0.01 : vec3( 0.03, 0.04, 0.05 );
  glass *= 0.65 + 0.55 * fy;
  float blind = step( 0.72, laH( vec3( ci, fi, seed + 3.0 ) ) ) * ( 1.0 - aa );
  glass = mix( glass, vec3( 0.3, 0.28, 0.24 ), blind * 0.55 * step( fy, 0.5 + 0.4 * laH( vec3( ci, fi, seed + 5.0 ) ) ) );
  vec3 wc = ( st > 3.5 && st < 4.5 ) ? wallC * 0.5 : wallC;
  wc *= 1.0 + ( texture2D( tDW, vec2( u, v ) * 0.25 ).r * 2.0 - 1.0 ) * 2.2;   // the photo stucco grime (x 1 on average)
#ifdef LA_FAC
  if ( uFac > 0.5 && ( st < 3.5 || st > 4.5 ) ) { bool bk = st > 4.5 && st < 5.5 && laH( vec3( seed, 4.0, 9.0 ) ) < 0.55; vec3 m3 = texture2D( tFM, vec2( u, v ) / ( bk ? 1.6 : 4.8 ) ).rgb; wc *= 1.0 + ( ( bk ? m3.g : m3.b ) * 2.0 - 1.0 ) * 1.1; }
#endif
  if ( shop > 0.5 && v > 3.6 && v < 4.4 ) { float k = laH( vec3( floor( u / 7.0 ), 1.0, seed ) ); wc = k < 0.25 ? vec3( 0.5, 0.06, 0.04 ) : k < 0.5 ? vec3( 0.04, 0.16, 0.4 ) : k < 0.75 ? vec3( 0.7, 0.45, 0.04 ) : vec3( 0.06, 0.3, 0.12 ); w2 = 0.0; bE += wc * 1.6 * lkLamp; }
  if ( st > 4.5 && st < 5.5 && v < 4.4 && fract( u / 14.0 ) > 0.3 && fract( u / 14.0 ) < 0.62 ) wc = vec3( 0.26, 0.27, 0.28 ) * ( 1.0 - 0.25 * step( fract( v * 3.0 ), 0.2 ) );
  alb = mix( wc * ( 0.82 + 0.32 * nz.b ), glass, w2 );
  bR = mix( 0.86, 0.1, w2 ); bM = mix( 0.0, 0.3, w2 * step( 2.5, st ) );
  float on = step( laH( vec3( ci, fi, seed + 7.0 ) ), lit );
  vec3 wcol = mix( vec3( 1.0, 0.72, 0.42 ), vec3( 0.75, 0.85, 1.0 ), step( 0.72, laH( vec3( ci, fi, seed + 9.0 ) ) ) );
  if ( st > 5.5 ) { wcol = vec3( 1.0, 0.55, 0.2 ); on = 1.0; glass = vec3( 0.02 ); }
  bE += wcol * mix( on * win, lit * area * 0.6, aa ) * lkLamp * ( shop > 0.5 ? 1.5 : 0.75 );
  alb *= 0.74 + 0.26 * smoothstep( 0.0, 1.4, v );
#ifdef LA_FAC
  }
#endif
} else { alb = wallC * ( 0.8 + 0.3 * nz.b ); }
diffuseColor.rgb = alb;
`;
  function buildMat() {
    const T = TH, K = kit(), m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, envMapIntensity: 1, flatShading: true });
    m.defines = { LK_AP: '' }; const U = { tNoise: { value: R.tex.noise }, lkLamp: K ? K.U.lamp : { value: 0 }, tDR: photoU('det_roof.jpg'), tDW: photoU('det_wall.jpg') };
    // the photo facades: never on the low tier (its shader stays as it was), half-size files below the high tier
    const fac = R.q !== 'low' && !HLA.T.noPhoto && !HLA.T.noFac, lo = R.q === 'high' ? '' : '_lo';
    if (fac) { m.defines.LA_FAC = ''; m.extensions = { shaderTextureLOD: true }; let n = 0; const done = () => { if (++n === 5) flagOn(U.uFac); }; U.tFR = photoU('fac_roof' + lo + '.jpg', null, { clamp: true, done }); U.tFB = photoU('fac_base' + lo + '.jpg', null, { clamp: true, done }); U.uFac = flagU(); U.tFW = photoU('fac_win' + lo + '.jpg', null, { clamp: true, done }); U.tFS = photoU('fac_shop' + lo + '.jpg', null, { clamp: true, done }); U.tFM = photoU('fac_mat' + lo + '.jpg', null, { done }); }
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
      sh.vertexShader = 'attribute vec4 aC; attribute vec4 aR; attribute vec4 aB; varying vec3 vW; varying vec4 vC; varying vec4 vR; varying vec4 vB;\n#ifdef LA_FAC\nattribute vec4 aX; varying vec4 vX;\n#endif\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vC = aC; vR = aR; vB = aB;\n#ifdef LA_FAC\nvX = aX * 8191.875 - 4096.0;\n#endif');
      sh.fragmentShader = B_PARS + sh.fragmentShader.replace('#include <map_fragment>', B_MAP).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = bR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = bM;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += bE;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n#ifdef LA_FAC\nnormal = normalize( normal + ( viewMatrix * vec4( bN, 0.0 ) ).xyz );\n#endif'); };
    m.customProgramCacheKey = () => fac ? 'laBuildF' : 'laBuild'; m.userData.rlSkip = true; m.userData.laU = U; return keep(m);
  }
  // the freeway deck: pale concrete, tyre tracks, the lane lines (uv.x = metres across from the median, uv.y = metres along)
  function fwyMat(lanes) {
    const T = TH, m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 }); m.defines = { LK_AP: '' }; const U = { tNoise: { value: R.tex.noise } };
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
      sh.vertexShader = 'varying vec2 vF; varying vec2 vFW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = uv; vFW = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
      sh.fragmentShader = '#define vFE ' + (3.5 + 3.7 * lanes).toFixed(2) + '\nuniform sampler2D tNoise; varying vec2 vF; varying vec2 vFW;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
float a = abs( vF.x ), L = floor( vF.y / 4.6 ); vec4 n = texture2D( tNoise, vFW * 0.2 ), n0 = texture2D( tNoise, vFW * 0.01 );
vec3 c = vec3( 0.2, 0.195, 0.185 ) * ( 0.8 + 0.4 * n.r ) * ( 0.85 + 0.3 * n0.g );
c *= 1.0 - 0.04 * step( fract( vF.y / 4.6 ), 0.03 );
float lane = a - 3.5; float k = fract( lane / 3.7 ); c *= 1.0 - 0.14 * ( 1.0 - smoothstep( 0.03, 0.12, abs( k - 0.28 ) ) ) - 0.14 * ( 1.0 - smoothstep( 0.03, 0.12, abs( k - 0.72 ) ) );
float aa = fwidth( vF.y ) * 0.5;
float pnt = step( abs( a - 3.65 ), 0.08 ) + step( abs( a - vFE ), 0.08 ) + step( lane, vFE - 3.6 ) * step( 0.2, lane ) * step( abs( fract( lane / 3.7 + 0.5 ) - 0.5 ) * 3.7, 0.07 ) * step( fract( vF.y / 12.0 ), 0.25 + aa );
vec3 pc = a < 3.8 ? vec3( 0.55, 0.4, 0.07 ) : vec3( 0.62, 0.61, 0.58 );
c = mix( c, pc, clamp( pnt, 0.0, 1.0 ) * smoothstep( 0.15, 0.4, n.g ) );
diffuseColor.rgb = c;`); };
    m.customProgramCacheKey = () => 'laFwy' + lanes; m.userData.rlSkip = true; return keep(m);
  }
  // the sea: everywhere at SEA_Y where the coast functions say water (it discards over land: the wash runs below sea level); waves, glints, breaking surf
  const S_PARS = `
uniform sampler2D tNoise; uniform float lkTime; uniform float uWash;
#ifdef LA_SEAP
uniform sampler2D tSea; uniform float uSea;   // sea_water: a generated photograph of open water from above (sRGB); uSea turns 1 when it is in
#endif
varying vec3 vW;
float laCoastX( float z ) { return -3200.0 + 160.0 * sin( z * 0.0011 ); }
float laSouthZ( float x ) { return x < 1500.0 ? 3350.0 + 120.0 * sin( x * 0.0017 ) : 4050.0; }
float laBeach( float s ) { return s >= 150.0 ? 0.0 : s >= 0.0 ? -1.8 + 1.8 * smoothstep( 0.0, 150.0, s ) : max( -14.0, -1.8 + s * 0.055 ); }
`;
  function seaMat(wash) {
    const T = TH, K = kit(), m = new T.MeshStandardMaterial({ color: new T.Color(0.012, 0.05, 0.065), roughness: 0.07, metalness: 0.0, envMapIntensity: wash ? 0.75 : 1.2 });
    m.defines = wash ? { LK_AP: '', LA_WASHW: '' } : { LK_AP: '' }; const U = { tNoise: { value: R.tex.noise }, lkTime: K ? K.U.time : { value: 0 }, uWash: { value: wash ? 1 : 0 } };
    const seaP = !wash && R.q !== 'low' && !HLA.T.noPhoto; if (seaP) { m.defines.LA_SEAP = ''; U.uSea = flagU(); U.tSea = photoU('sea_water' + (R.q === 'high' ? '' : '_lo') + '.jpg', null, { done: () => { flagOn(U.uSea); } }); }
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
      sh.vertexShader = (wash ? 'attribute vec2 aE; varying vec2 vE;\n' : '') + 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;' + (wash ? ' vE = aE;' : ''));
      sh.fragmentShader = (wash ? 'varying vec2 vE;\n' : '') + S_PARS + sh.fragmentShader
        .replace('#include <map_fragment>', `
float sS = min( vW.x - laCoastX( vW.z ), laSouthZ( vW.x ) - vW.z );
bool harb = vW.x > -360.0 && vW.x < 1460.0 && vW.z > 3178.0;
if ( uWash < 0.5 && !harb && sS > 57.6 && abs( vW.x ) < 3700.0 && vW.z > -5300.0 && vW.z < 3700.0 ) discard;
float depth = harb ? 11.0 : ( uWash > 0.5 ? 0.5 : -1.2 - laBeach( sS ) );
vec3 sc = mix( vec3( 0.045, 0.135, 0.13 ), diffuseColor.rgb, smoothstep( 0.5, 7.0, depth ) );
if ( uWash < 0.5 && !harb ) sc = mix( vec3( 0.2, 0.17, 0.115 ), sc, smoothstep( 0.0, 0.45, depth ) );
float foam = 0.0;
if ( uWash < 0.5 && !harb ) { float ph = sS * 0.11 + lkTime * 1.1; float band = smoothstep( 0.82, 0.97, sin( ph ) ) * smoothstep( 4.5, 1.0, depth ) * smoothstep( 0.15, 0.6, depth );
  float br = texture2D( tNoise, vW.xz * vec2( 0.02, 0.06 ) + vec2( 0.0, lkTime * 0.01 ) ).g; foam = band * smoothstep( 0.35, 0.65, br ) + smoothstep( 0.2, 0.03, depth ) * ( 0.3 + 0.55 * smoothstep( 0.3, 0.7, texture2D( tNoise, vW.xz * 0.11 + vec2( lkTime * 0.02, 0.0 ) ).r ) ); }
#ifdef LA_SEAP
if ( uSea > 0.5 ) {   // two layers of the photograph drifting across each other: the water's own mottling round its mean, its white crests as whitecaps
  float sd = length( vViewPosition ), kS = smoothstep( 2600.0, 150.0, sd );
  vec3 w1 = sRGBToLinear( texture2D( tSea, vW.xz / 46.0 + lkTime * vec2( 0.004, 0.0026 ) ) ).rgb, w2 = sRGBToLinear( texture2D( tSea, vW.zx / 29.0 + lkTime * vec2( -0.0035, 0.005 ) ) ).rgb;
  sc *= mix( vec3( 1.0 ), clamp( ( w1 + w2 ) * 0.5 / vec3( 0.048, 0.151, 0.165 ), 0.35, 2.0 ), 0.85 * kS * ( 0.3 + 0.7 * smoothstep( 0.4, 5.0, depth ) ) );
  foam = max( foam, smoothstep( 0.4, 0.72, max( w1.g, w2.g ) ) * kS * ( harb ? 0.3 : 0.75 ) );
}
#endif
sc = mix( sc, vec3( 0.75, 0.78, 0.78 ), clamp( foam, 0.0, 1.0 ) );
diffuseColor.rgb = sc; float sRough = mix( 0.07, 0.8, clamp( foam, 0.0, 1.0 ) );
#ifdef LA_WASHW
{ float eW = 1.0 - smoothstep( 0.0, 0.18, min( vE.x, 1.0 - vE.x ) ), nW = texture2D( tNoise, vW.xz * vec2( 0.09, 0.03 ) ).g;   // the trickle: murky olive-grey, dark at its edges
  vec3 mur = mix( vec3( 0.03, 0.036, 0.026 ), vec3( 0.05, 0.058, 0.04 ), nW ); mur = mix( mur, vec3( 0.016, 0.018, 0.013 ), eW * 0.75 );
  diffuseColor.rgb = mix( mur, sc, vE.y ); sRough = mix( 0.2 + 0.12 * eW, sRough, vE.y ); }
#endif`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = sRough;')
        .replace('#include <normal_fragment_maps>', `
{ float t = lkTime; vec2 p = vW.xz; float e = 0.6;
  float h0 = texture2D( tNoise, p * 0.021 + vec2( t * 0.011, t * 0.007 ) ).r + 0.5 * texture2D( tNoise, p * 0.067 + vec2( -t * 0.02, t * 0.013 ) ).g;
  float hx = texture2D( tNoise, ( p + vec2( e, 0.0 ) ) * 0.021 + vec2( t * 0.011, t * 0.007 ) ).r + 0.5 * texture2D( tNoise, ( p + vec2( e, 0.0 ) ) * 0.067 + vec2( -t * 0.02, t * 0.013 ) ).g;
  float hz = texture2D( tNoise, ( p + vec2( 0.0, e ) ) * 0.021 + vec2( t * 0.011, t * 0.007 ) ).r + 0.5 * texture2D( tNoise, ( p + vec2( 0.0, e ) ) * 0.067 + vec2( -t * 0.02, t * 0.013 ) ).g;
  float amp = uWash > 0.5 ? 0.6 : 2.2; vec3 nW = normalize( vec3( -( hx - h0 ) * amp, e, -( hz - h0 ) * amp ) ); normal = normalize( ( viewMatrix * vec4( nW, 0.0 ) ).xyz ); }`); };
    m.customProgramCacheKey = () => 'laSea' + (wash ? 1 : 0) + (seaP ? 'P' : ''); m.userData.rlSkip = true; return keep(m);
  }
  // point lights as sprites: street lamps, car lights, warning lights, runway / stadium / pier lights. aL = rgb (HDR), aP = (size m, mode, phase, 0)
  // mode 0: on with the lamps; 1: always; 2: blinks; 3: a car light (white toward the camera, red away; aP.w = heading)
  const P_VS = `
attribute vec3 aL; attribute vec4 aP; uniform float uPx; uniform float lkLamp; uniform float lkTime; uniform float uFar;
varying vec3 vCol; varying float vA;
void main() {
  vec4 mv = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * mv; float d = max( -mv.z, 1.0 );
  float gate = aP.y < 0.5 ? lkLamp : aP.y < 1.5 ? 1.0 : aP.y < 2.5 ? step( 0.62, fract( lkTime * 0.75 + aP.z ) ) : lkLamp;
  vec3 c = aL;
  if ( aP.y > 2.5 ) { vec3 dirV = ( modelViewMatrix * vec4( sin( aP.w ), 0.0, cos( aP.w ), 0.0 ) ).xyz; float tw = -dot( normalize( mv.xyz ), dirV ); c = tw > 0.0 ? vec3( 2.2, 2.1, 1.9 ) : vec3( 2.4, 0.15, 0.08 ); gate *= 0.25 + 0.75 * abs( tw ); }
  float s = aP.x * uPx / d; vA = gate * clamp( s / 1.8, 0.2, 1.0 ) * exp( -d / uFar ); vCol = c;
  gl_PointSize = gate < 0.01 ? 0.0 : clamp( s * 2.6, 1.6, 26.0 );
}`;
  const P_FS = `
varying vec3 vCol; varying float vA;
void main() { vec2 q = gl_PointCoord - 0.5; float r = length( q ) * 2.0; float a = ( exp( -r * r * 7.0 ) + 0.14 * exp( -r * r * 1.6 ) ) * ( 1.0 - smoothstep( 0.75, 1.0, r ) ); gl_FragColor = vec4( vCol * a * vA, 1.0 ); }`;
  function pointMat() {
    const K = kit(), T = TH, U = { uPx: { value: 600 }, lkLamp: K ? K.U.lamp : { value: 0 }, lkTime: K ? K.U.time : { value: 0 }, uFar: { value: 9000 } };
    const p = { uniforms: U, vertexShader: P_VS, fragmentShader: P_FS, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false };
    const m = K ? K.shader(Object.assign(p, { depthA: false })) : new T.ShaderMaterial(p); m.userData.rlSkip = true; m.userData.laU = U; return m;
  }

  /* ======================================================================= geometry: the building builder (shared corner vertices, flat shading from
     derivatives: 8 vertices a box), the terrain, the wash, the sea, the horizon, the freeways */
  const hex = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const _hx = new Map(); const hexC = c => { let v = _hx.get(c); if (!v) _hx.set(c, v = hex(c)); return v; };
  const NOX = [1, 0, 0, 0], qx = v => Math.max(0, Math.min(65535, Math.round((v + 4096) * 8)));
  function BB() { this.p = []; this.c = []; this.r = []; this.b = []; this.x = []; this.i = []; this._X = NOX; }
  BB.prototype = {
    v(x, y, z) { this.p.push(x, y, z); const C = this._C, Rr = this._R, B = this._B, X = this._X; this.c.push(C[0], C[1], C[2], C[3]); this.r.push(Rr[0], Rr[1], Rr[2], Rr[3]); this.b.push(B[0], B[1], B[2], B[3]); this.x.push(X[0], X[1], X[2], X[3]); return this.p.length / 3 - 1; },
    // wall colour (#hex), lit 0..1, roof colour, style, base y, floor height, seed
    set(wall, lit, roof, st, y0, fh, seed) { const w = hexC(wall), r = hexC(roof); this._C = [w[0], w[1], w[2], clamp(lit, 0, 1) * 255]; this._R = [r[0], r[1], r[2], st]; this._B = [y0, fh, seed % 997, (seed * 7) % 211]; return this; },
    // a prism over a polygon (any winding) from y0 to y1 (a number or one height per vertex); o { k: top scale, rot: top turn (rad), cx, cz: centre of both, cap: false }
    prism(poly, y0, y1, o) {
      o = o || EMPTY; const n = poly.length; let A = 0; for (let k = 0; k < n; k++) { const a = poly[k], b = poly[(k + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; }
      const P = A > 0 ? poly.slice().reverse() : poly, k2 = o.k === undefined ? 1 : o.k, rot = o.rot || 0; let cx = o.cx, cz = o.cz;
      if (cx === undefined) { cx = 0; cz = 0; for (const q of P) { cx += q[0]; cz += q[1]; } cx /= n; cz /= n; }
      const cr = Math.cos(rot), sr = Math.sin(rot), yt = k => (typeof y1 === 'number' ? y1 : y1[A > 0 ? n - 1 - k : k]), b0 = [], t0 = [];
      for (let k = 0; k < n; k++) { const q = P[k]; b0.push(this.v(q[0], y0, q[1])); const dx = (q[0] - cx) * k2, dz = (q[1] - cz) * k2; t0.push(this.v(cx + dx * cr - dz * sr, yt(k), cz + dx * sr + dz * cr)); }
      for (let k = 0; k < n; k++) { const a = k, b = (k + 1) % n; this.i.push(b0[a], b0[b], t0[b], b0[a], t0[b], t0[a]); }
      if (o.cap !== false) for (let k = 1; k < n - 1; k++) this.i.push(t0[0], t0[k], t0[k + 1]);
      return this;
    },
    box(x0, z0, x1, z1, y0, y1, o) {
      const B = this._B; if (!o || ((o.k === undefined || o.k === 1) && !o.rot)) { this._X = [qx(x0), qx(z0), qx(x1), qx(z1)]; if (typeof y1 === 'number' && this._R[3] < 8.5) this._B = [B[0], B[1], B[2], y1]; }
      this.prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, o); this._X = NOX; this._B = B; return this;
    },
    // a pitched (gable or hip) roof on a footprint: the ridge along the longer side
    roof(x0, z0, x1, z1, y, rh, hip) {
      const ov = 0.45, alongX = x1 - x0 >= z1 - z0; x0 -= ov; z0 -= ov; x1 += ov; z1 += ov; const ins = hip ? Math.min(x1 - x0, z1 - z0) * 0.5 : 0, yr = y + rh;
      const a = this.v(x0, y - 0.15, z0), b = this.v(x1, y - 0.15, z0), c = this.v(x1, y - 0.15, z1), d = this.v(x0, y - 0.15, z1);
      if (alongX) { const zc = (z0 + z1) / 2, r0 = this.v(x0 + ins, yr, zc), r1 = this.v(x1 - ins, yr, zc); this.i.push(a, r0, r1, a, r1, b, c, r1, r0, c, r0, d, d, r0, a, b, r1, c); }
      else { const xc = (x0 + x1) / 2, r0 = this.v(xc, yr, z0 + ins), r1 = this.v(xc, yr, z1 - ins); this.i.push(a, d, r1, a, r1, r0, c, b, r0, c, r0, r1, a, r0, b, c, r1, d); }
      return this;
    },
    quad(x0, z0, x1, z1, y) { const a = this.v(x0, y, z0), b = this.v(x1, y, z0), c = this.v(x1, y, z1), d = this.v(x0, y, z1); this.i.push(a, d, c, a, c, b); return this; },
    get nv() { return this.p.length / 3; },
    build() {
      const T = TH, g = new T.BufferGeometry(), nv = this.nv;
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3));
      g.setAttribute('aC', new T.BufferAttribute(new Uint8Array(this.c), 4, true)); g.setAttribute('aR', new T.BufferAttribute(new Uint8Array(this.r), 4, true));
      g.setAttribute('aB', new T.BufferAttribute(new Float32Array(this.b), 4)); g.setAttribute('aX', new T.BufferAttribute(new Uint16Array(this.x), 4, true));
      g.setIndex(new T.BufferAttribute(nv > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); g.computeBoundingSphere(); g.computeBoundingBox();
      this.p = this.c = this.r = this.b = this.x = this.i = null; return keep(g);
    },
  };
  // a plain mesh of a position / uv grid (terrain patches, the wash): rows of [x, y, z, u, v]
  function gridGeo(P, U, I) { const T = TH, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); if (U) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2));
    g.setIndex(new T.BufferAttribute(P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox(); return keep(g); }
  const addM = (geo, mat, o) => { const m = new TH.Mesh(geo, mat); o = o || EMPTY; m.castShadow = !!o.cast; m.receiveShadow = o.recv !== false; m.userData.rlSkip = true; m.matrixAutoUpdate = false; m.updateMatrix(); if (o.name) m.name = o.name; (o.parent || R.scene).add(m); return m; };

  /* ---- the terrain: 400 m patches, the resolution chosen by what is in them; skirts hide the steps between resolutions; triangles in the wash
     corridor and the harbour are left out (the wash's own mesh and the sea cover them) */
  function* buildTerrain() {
    const Q = qs(), mat = R.mats.ground, PS = 400, groups = new Map(); WILD.tres.clear(); WILD.cells.clear();
    const focus = (x, z) => x > -1300 && x < 1200 && z > -3200 && z < -1450;
    const skipTri = (xs, zs) => { for (let k = 0; k < 3; k++) { const d = washD(xs[k], zs[k]); if (d > -WASH.lip - 1.5 && d < WASH.lip + 1.5 && zs[k] > LM.wash[0][1] - 4) return true; if (xs[k] > HB.x0 + 2 && xs[k] < HB.x1 - 2 && zs[k] > HB.z + 1) return true; } return false; };
    for (let pz = TB.z0; pz < TB.z1; pz += PS) for (let px = TB.x0; px < TB.x1; px += PS) {
      const x1 = Math.min(px + PS, TB.x1), z1 = Math.min(pz + PS, TB.z1), cx = (px + x1) / 2, cz = (pz + z1) / 2;
      // what is in the patch: hills, the coast, the wash
      let hills = false, coast = false, wash = false, sea = true;
      for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) { const x = lerp(px, x1, a / 4), z = lerp(pz, z1, b / 4); if (z < footZ(x) + 60) hills = true; const s = coastS(x, z); if (s < 260) coast = true; if (s > -40) sea = false; const d = washD(x, z); if (Math.abs(d) < 260) wash = true; }
      if (sea) continue;
      let res = hills ? (focus(cx, cz) ? Q.hillF : (cz < -3600 ? Q.hillFar : Q.hill)) : coast ? 25 : 100; if (wash) res = Math.min(res, 12.5);
      if (hills && cz > -1500 && !wash) res = Math.min(res, Q.hill);
      const nx = Math.round((x1 - px) / res), nz = Math.round((z1 - pz) / res), P = [], I = [], idx = new Int32Array((nx + 1) * (nz + 1)); WILD.tres.set(px + ',' + pz, nx);
      for (let b = 0; b <= nz; b++) for (let a = 0; a <= nx; a++) { const x = px + (x1 - px) * a / nx, z = pz + (z1 - pz) * b / nz; idx[b * (nx + 1) + a] = P.length / 3; P.push(x, ground0(x, z), z); }
      const xs = [0, 0, 0], zs = [0, 0, 0];
      const tri = (i0, i1, i2) => { xs[0] = P[i0 * 3]; zs[0] = P[i0 * 3 + 2]; xs[1] = P[i1 * 3]; zs[1] = P[i1 * 3 + 2]; xs[2] = P[i2 * 3]; zs[2] = P[i2 * 3 + 2]; if (!skipTri(xs, zs)) I.push(i0, i1, i2); };
      for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) { const i00 = idx[b * (nx + 1) + a], i10 = idx[b * (nx + 1) + a + 1], i01 = idx[(b + 1) * (nx + 1) + a], i11 = idx[(b + 1) * (nx + 1) + a + 1]; tri(i00, i01, i11); tri(i00, i11, i10); }
      // skirts on the four edges (hills only), 9 m down
      if (hills) { const edge = (list) => { for (let k = 0; k < list.length - 1; k++) { const a = list[k], b = list[k + 1], n0 = P.length / 3; P.push(P[a * 3], P[a * 3 + 1] - 9, P[a * 3 + 2], P[b * 3], P[b * 3 + 1] - 9, P[b * 3 + 2]); I.push(a, n0, b, b, n0, n0 + 1, a, b, n0, b, n0 + 1, n0); } };
        const top = [], bot = [], lef = [], rig = []; for (let a = 0; a <= nx; a++) { top.push(idx[a]); bot.push(idx[nz * (nx + 1) + a]); } for (let b = 0; b <= nz; b++) { lef.push(idx[b * (nx + 1)]); rig.push(idx[b * (nx + 1) + nx]); } edge(top); edge(bot); edge(lef); edge(rig); }
      if (!I.length) continue;
      // merge into 1.6 km groups (fewer draw calls, still culled)
      const gk = Math.floor((px - TB.x0) / 1600) + ',' + Math.floor((pz - TB.z0) / 1600); let G = groups.get(gk); if (!G) groups.set(gk, G = { P: [], I: [] });
      const o = G.P.length / 3; for (let k = 0; k < P.length; k++) G.P.push(P[k]); for (let k = 0; k < I.length; k++) G.I.push(I[k] + o);
      yield 'terrain';
    }
    for (const G of groups.values()) { const m = addM(gridGeo(G.P, null, G.I), mat, { recv: true, name: 'la-terrain' }); R.terrain.push(m); yield 'terrain'; }
    for (const t of L.trees) if (t.w) t.y = meshY(t.x, t.z) - 0.3;   // the hills' oaks stand on the triangles this tier draws
  }
  /* ---- THE WASH: a ribbon across the channel every 6 m of z, from the culvert to the harbour (±56 m: the flat outer strips sit 2 cm under the
     basin's), the low-flow water, the end wall; the bridges are separate */
  function* buildWash() {
    const P = [], I = [], prof = [-56, -45, -WASH.lip - 1.5, -WASH.lip, -WASH.half, -30, -WASH.bed, -12, -WASH.low - 1.2, -WASH.low, -1.5, 0, 1.5, WASH.low, WASH.low + 1.2, 12, WASH.bed, 30, WASH.half, WASH.lip, WASH.lip + 1.5, 45, 56];
    const n = prof.length, z0 = Math.ceil(LM.wash[0][1]), z1 = Math.min(HB.z + 30, WASH.z1); let rows = 0;
    const W = [], WI = [], A = [], AE = [];
    const dzW = R.q === 'high' ? 6 : 9; for (let z = z0; z <= z1; z += dzW) { const xc = washX(z), ca = WASH.ca[clamp(z - WASH.z0, 0, WASH.ca.length - 1)];
      for (const d of prof) { const x = xc + d / ca; let y = ground(x, z); if (Math.abs(d) > WASH.lip + 0.1) y = ground0(x, z) - 0.03; if (z > HB.z && y < SEA_Y) y = Math.max(y, -12); P.push(x, y, z); A.push(d, z); }
      // the low-flow ribbon; towards the harbour the tide fills the channel: the water rises to the sea and widens to the banks
      const lowY = (z < -1300 ? hillAt(xc, z) : 0) - WASH.depth - 0.32, kT = sstep(HB.z - 190, HB.z - 70, z), wy = lerp(lowY, SEA_Y, kT);
      let wl = WASH.low + 0.6, wr = wl; if (kT > 0) { for (wl = WASH.low; wl < WASH.lip; wl += 0.5) if (ground(xc - wl / ca, z) > wy) break; for (wr = WASH.low; wr < WASH.lip; wr += 0.5) if (ground(xc + wr / ca, z) > wy) break; wl += 0.8; wr += 0.8; }
      W.push(xc - wl / ca, wy, z, xc + wr / ca, wy, z); AE.push(0, kT, 1, kT);
      if (rows) { const a = (rows - 1) * n, b = rows * n; for (let k = 0; k < n - 1; k++) I.push(a + k, b + k, b + k + 1, a + k, b + k + 1, a + k + 1); const wa = (rows - 1) * 2, wb = rows * 2; WI.push(wa, wb, wb + 1, wa, wb + 1, wa + 1); }
      rows++; if ((rows & 63) === 0) yield 'wash'; }
    // the culvert's end wall at the top
    { const zE = z0, xc = washX(zE), ca = WASH.ca[0], o = P.length / 3; for (const d of [-WASH.half, WASH.half]) { const x = xc + d / ca; P.push(x, ground(x, zE) , zE - 0.01, x, ground0(x, zE) + 0.5, zE - 0.01); A.push(d, zE, d, zE); }
      I.push(o, o + 2, o + 3, o, o + 3, o + 1); }
    const wg = gridGeo(P, null, I), ww = gridGeo(W, null, WI); wg.setAttribute('aWU', new TH.BufferAttribute(new Float32Array(A), 2)); ww.setAttribute('aE', new TH.BufferAttribute(new Float32Array(AE), 2));
    R.wash = addM(wg, R.mats.groundW, { recv: true, name: 'la-wash' });
    R.washW = addM(ww, R.mats.washWater, { recv: true, name: 'la-wash-water' });
  }
  /* ---- the sea (one plane under everything; it discards over land) and the horizon: the city floor east, the mountains north and east */
  function buildSea() {
    const T = TH, g = new T.PlaneGeometry(52000, 52000, 8, 8); g.rotateX(-PI / 2); keep(g);
    const m = new T.Mesh(g, R.mats.sea); m.position.set(0, SEA_Y, 0); m.receiveShadow = true; m.userData.rlSkip = true; m.name = 'la-sea'; R.scene.add(m); R.sea = m; m.updateMatrix(); m.matrixAutoUpdate = false;
  }
  // the far ranges: silhouettes a shade darker than the haze they stand in (any preset), faces toward the sun a little lighter, snow on the tops
  function mtnMat() {
    const T = TH, K = kit(), U = { uFog: { value: new T.Color(0.3, 0.3, 0.35) }, uSun: { value: new T.Vector3(0, 1, 0) } };
    const m = K.shader({ uniforms: U, depthA: 1, side: T.DoubleSide,
      vertexShader: 'varying vec3 vN; varying vec3 vW; attribute vec3 color; varying vec3 vC;\nvoid main() { vN = normal; vC = color; vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform vec3 uFog; uniform vec3 uSun; varying vec3 vN; varying vec3 vW; varying vec3 vC;\nvoid main() { vec3 n = normalize( vN ) * ( gl_FrontFacing ? 1.0 : -1.0 ); if ( n.y < 0.0 ) n = -n; float sh = 0.8 + 0.4 * max( dot( n, normalize( uSun ) ), 0.0 ); float h = clamp( vW.y / 1700.0, 0.0, 1.0 );\n' +
        '  vec3 base = uFog * ( 0.5 + 0.22 * h ) * sh; base = mix( base, uFog * 1.12, smoothstep( 1150.0, 1350.0, vW.y ) * 0.6 );\n' +
        '  float d = length( vW.xz - cameraPosition.xz ); vec3 col = mix( base, uFog, 0.12 + 0.45 * smoothstep( 7000.0, 16000.0, d ) );\n  col = mix( col, uFog * 1.04, ( 1.0 - smoothstep( 0.0, 460.0, vW.y ) ) * 0.7 );\n  gl_FragColor = vec4( col, 1.0 ); }' });
    m.userData.laU = U; return m;
  }
  function buildHorizon() {
    const K = kit(); if (!K) return; const g = K.geo(), r = rng(311);
    // the city floor: rings outside the terrain rectangle, land only (east of the coast, north of the south shore), out to 16 km
    { const ds = [0, 400, 900, 1600, 2600, 4000, 6000, 9000, 13000, 16500], seg = 72, cx = 0, cz = 0, base = Math.hypot(TB.x1, TB.z1) * 0 + 3600; g.rm(1, 0);
      const vidx = []; for (let j = 0; j < ds.length; j++) { const row = []; for (let k = 0; k <= seg; k++) { const a = k / seg * TAU, rr = base + ds[j], x = cx + Math.cos(a) * rr * 1.0, z = cz + Math.sin(a) * rr * 1.15;
        const land = !(x < coastX(z) + 40 || (z > southZ(x) - 40 && x < 1500) || z > 4300), north = z < -4800; g._c = land ? (z < -1500 ? [0.22, 0.2, 0.13] : [1, 1, 1]) : [0.03, 0.08, 0.1];
        const inTB = x > TB.x0 && x < TB.x1 && z > TB.z0 && z < TB.z1, hy = z < -1500 ? Math.max(30, hillRaw(x, z) * 0.85 + (fbm(x / 900, z / 900, 5, 3) - 0.5) * 160) : 0, y = land ? (z < -1500 ? hy - (inTB ? 25 : 0) : -0.6) : SEA_Y - 0.4; row.push(g.nv()); g.v(x, y, z, 0, 1, 0, x, z); } vidx.push(row); }
      for (let j = 0; j < ds.length - 1; j++) for (let k = 0; k < seg; k++) { const a = vidx[j][k], b = vidx[j][k + 1], c = vidx[j + 1][k + 1], d = vidx[j + 1][k]; g.i.push(a, d, c, a, c, b); }
      const fm = K.mesh(g, 'basin'); fm.castShadow = false; fm.receiveShadow = false; fm.userData.rlSkip = true; fm.name = 'la-horizon-floor'; R.scene.add(fm); R.horizon = [fm];
      // cut the inner rectangle: the terrain covers it (the ring starts at 3.6 km radius; the corners of the terrain rectangle overlap it, under it by 0.6 m)
    }
    // the mountains: three ranges round the north and the east, 9-13 km out (flat shaded, hazed by the look)
    { const g2 = K.geo(), rows = [], N = 64;
      for (let k = 0; k < 4; k++) { const row = []; for (let i = 0; i <= N; i++) { const a = lerp(-PI * 0.85, PI * 0.18, i / N), rr = [8800, 10200, 11400, 12600][k] + (k === 1 || k === 2 ? (h2(i, k, 3) - 0.5) * 500 : 0);
        const ridge = 700 + 600 * Math.abs(Math.sin(i * 0.37 + 0.6)) * (0.5 + h2(i, 9, 1) * 0.7) + 500 * Math.exp(-Math.pow((a + 1.3) / 0.5, 2)) - 380 * sstep(-0.3, 0.18, a); const tap = sstep(0, 0.1, i / N) * sstep(1, 0.86, i / N);
        const y = [0, 0.55, 1, 0.6][k] * ridge * tap * (k === 1 || k === 2 ? 0.8 + h2(i, k, 4) * 0.4 : 1); row.push([Math.cos(a) * rr, y - (k ? 0 : 20), Math.sin(a) * rr]); } rows.push(row); }
      const i0 = g2.nv(); g2.col('#5d6278').rm(1, 0).loft(rows, { flat: true }); g2.tint(i0, (x, y, z, r0, g0, b0) => { const v = 0.82 + h2(Math.round(x / 400), Math.round(y / 90), 2, 9) * 0.3, snow = y > 1250 ? 0.35 : 0; return [lerp(r0 * v, 0.8, snow), lerp(g0 * v, 0.82, snow), lerp(b0 * v, 0.86, snow)]; });
      const geo = g2.build(); keep(geo); R.mats.mtn = mtnMat(); const mm = new TH.Mesh(geo, R.mats.mtn); mm.castShadow = false; mm.receiveShadow = false; mm.userData.rlSkip = true; mm.name = 'la-mountains'; mm.frustumCulled = false; R.scene.add(mm); R.horizon.push(mm); }
    void r;
  }

  /* ---- the city in tiles (700 m): the low buildings with their roofs, the trees, the palms; drawn by distance. The tall ones (over 22 m) and the
     towers are in four quadrant meshes that are always drawn (the skyline). */
  const TILE = 700, TN = 10;
  const tileOf = (x, z) => clamp(Math.floor((x + 3500) / TILE), 0, TN - 1) + clamp(Math.floor((z + 3500) / TILE), 0, TN - 1) * TN;
  // the far tree (a unit: the instance scales it to its crown's width and its height). One ball on a stick read as a lollipop:
  // off the low tier the crown is a few lobes, lighter above and darker below (the shades multiply the tree's own colour)
  // a far tree, scaled per instance (2r wide, h tall): a short trunk and its crown. On the low tier the crown is a plain ball; elsewhere it is
  // one lumpy surface, eight points round and three rings high (26 points - about what the ball costs), paler on its bulges and darker in its creases
  function treeGeo() { const K = kit(), g = K.geo(); g.col('#5a4a3a').rm(0.95, 0).cyl(0, 0, 0, 0.07, 0.05, 0.5, 3, { caps: '' });
    if (R.q === 'low') { const i0 = g.nv(); g.col('#ffffff').rm(0.9, 0).sph(0, 0.66, 0, 0.5, 0.4, 0.5, 5, 3); g.jitter(i0, 0.05, 3); return g.build(); }
    const SEG = 8, CY = 0.66, F = [[1.16, 0.84, 1.08, 0.8, 1.2, 0.9, 1.02, 0.78], [0.86, 1.2, 0.82, 1.14, 0.88, 1.24, 0.8, 1.1], [1.08, 0.86, 1.14, 0.9, 1.0, 0.82, 1.18, 0.88]], TT = [0.74, 1.42, 2.14], LUM = [0.98, 0.86, 0.72];
    const P = [[0.05, CY + 0.41, -0.04]], C = [1], U = [[0, 0]], I = [];
    for (let r = 0; r < 3; r++) for (let j = 0; j < SEG; j++) { const a = (j + r * 0.5) / SEG * TAU, f = F[r][j], st = Math.sin(TT[r]), ct = Math.cos(TT[r]);
      P.push([Math.cos(a) * st * 0.5 * f, CY + ct * 0.4 * (0.9 + 0.25 * (f - 0.8)), Math.sin(a) * st * 0.5 * f]); C.push(LUM[r] * (0.8 + 0.5 * (f - 0.78))); U.push([a * 0.5, TT[r] * 0.4]); }
    P.push([0, CY - 0.31, 0]); C.push(0.55); U.push([0, 1.26]); const last = P.length - 1;
    for (let j = 0; j < SEG; j++) { const k = (j + 1) % SEG; I.push([0, 1 + j, 1 + k], [last, 1 + 2 * SEG + j, 1 + 2 * SEG + k]);
      for (let r = 0; r < 2; r++) { const a = 1 + r * SEG + j, b = 1 + r * SEG + k, c = 1 + (r + 1) * SEG + j, d = 1 + (r + 1) * SEG + k; I.push([a, b, c], [b, d, c]); } }
    const N = P.map(() => [0, 0, 0]);   // each point's normal: its faces' normals, weighted by their area; a face that winds inward is turned round first
    for (const t of I) { const A = P[t[0]], B = P[t[1]], D = P[t[2]], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * (A[0] + B[0] + D[0]) + ny * (A[1] + B[1] + D[1] - 3 * CY) + nz * (A[2] + B[2] + D[2]) < 0) { const q = t[1]; t[1] = t[2]; t[2] = q; nx = -nx; ny = -ny; nz = -nz; }
      for (const q of t) { N[q][0] += nx; N[q][1] += ny; N[q][2] += nz; } }
    const hx = v => ('0' + Math.round(clamp(v, 0, 1) * 255).toString(16)).slice(-2), b0 = g.nv(); g.rm(0.9, 0);
    P.forEach((p, q) => { g.col('#' + hx(C[q]).repeat(3)); g.v(p[0], p[1], p[2], N[q][0], N[q][1], N[q][2], U[q][0], U[q][1]); });
    for (const t of I) g.i.push(b0 + t[0], b0 + t[1], b0 + t[2]);
    return g.build(); }
  function palmGeo(green) { // a 20 m palm in a few triangles (far LOD); scaled per instance. green: its fronds' colour (linear) where the near palms are photographs
    const K = kit(), g = K.geo(); g.col('#9a8f80').rm(0.9, 0).cyl(0, 0, 0, 0.3, 0.2, 19.2, 4, { caps: '' });
    g.col('#e8f0e0').rm(0.7, 0); if (green) g._c = green.slice(); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, c = Math.cos(a), s = Math.sin(a), L = 4.4, y = 19.2;
      g.tri([0, y + 0.3, 0], [c * L * 0.55 - s * 0.7, y + 0.5, s * L * 0.55 + c * 0.7], [c * L, y - 1.9, s * L]).tri([0, y + 0.3, 0], [c * L, y - 1.9, s * L], [c * L * 0.55 + s * 0.7, y + 0.5, s * L * 0.55 - c * 0.7]); }
    const geo = g.build(); return geo;
  }
  function* buildTiles() {
    const T = TH, K = kit(), mb = R.mats.build, tiles = []; for (let i = 0; i < TN * TN; i++) tiles.push({ i, x: -3500 + (i % TN + 0.5) * TILE, z: -3500 + (Math.floor(i / TN) + 0.5) * TILE, bb: new BB(), trees: [], palms: [], mesh: null, tm: null, pm: null });
    const tall = [new BB(), new BB(), new BB(), new BB()], quad = (x, z) => (x < 60 ? 0 : 1) + (z < -70 ? 0 : 2);
    let n = 0;
    for (const b of L.boxes) {
      const big = b.tall || b.h > 22, B = big ? tall[quad(b.x0, b.z0)] : tiles[tileOf((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2)].bb;
      B.set(b.c, b.lit, b.rc, b.st, b.y0, b.fh, b.seed).box(b.x0, b.z0, b.x1, b.z1, b.y0, b.y0 + b.h);
      if ((++n & 4095) === 0) yield 'tiles';
    }
    for (const rf of L.roofs) { const B = tiles[tileOf((rf.x0 + rf.x1) / 2, (rf.z0 + rf.z1) / 2)].bb; B.set(rf.c, 0, rf.c, 9, rf.y, 3, 1).roof(rf.x0, rf.z0, rf.x1, rf.z1, rf.y, rf.rh, rf.hip); }
    yield 'tiles';
    for (const t of L.trees) tiles[tileOf(t.x, t.z)].trees.push(t);
    for (const p of L.palms) tiles[tileOf(p.x, p.z)].palms.push(p);
    // the towers (downtown, Century City, the landmarks) into the quadrant meshes
    for (const t of L.towers) { towerInto(tall[quad(t.x, t.z)], t); if ((++n & 15) === 0) yield 'towers'; }
    yield 'tiles';
    const FARP_ON = !(R.q === 'low' || HLA.T.noPhoto || HLA.T.noPalm);   // where the near palms' crowns are photographs: green fronds, a fan palm slim, a feather palm shorter and broad, the palm's own tint
    const tg = R.geo.tree || (R.geo.tree = keep(treeGeo())), pg = R.geo.palm || (R.geo.palm = keep(palmGeo(FARP_ON ? PALM_FAR : null))), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), UP = new T.Vector3(0, 1, 0), C = new T.Color();
    const FARB_ON = !(R.q === 'low' || HLA.T.noPhoto || HLA.T.noLeaf);   // where the near crowns are photographs, a far shape takes its kind's colour and the tree's own tint (FARB, treeTint)
    const TC = TREE_HEX.map(c => new T.Color(c).convertSRGBToLinear()), PC = [new T.Color('#e4ecd8'), new T.Color('#d8e4c8'), new T.Color('#f0f0dc')];
    for (const tl of tiles) {
      if (tl.bb.nv) { tl.mesh = addM(tl.bb.build(), mb, { cast: true, name: 'la-tile' }); tl.mesh.frustumCulled = true; }
      tl.bb = null;
      if (tl.trees.length && K) { const im = new T.InstancedMesh(tg, paintI(), tl.trees.length); tl.trees.forEach((t, i) => { P.set(t.x, t.y, t.z); Q.setFromAxisAngle(UP, h2(t.x | 0, t.z | 0, 2) * TAU); S.set(t.r * 2, t.h, t.r * 2); M.compose(P, Q, S); im.setMatrixAt(i, M);
          if (FARB_ON) { const tt = treeTint(t), fb = FARB[TKIND(t)]; C.setRGB(fb[0] * tt[0], fb[1] * tt[1], fb[2] * tt[2]); } else C.copy(TC[((t.c || 0) * (TC.length - 0.001)) | 0]).multiplyScalar(0.85 + h2(t.x | 0, t.z | 0, 3) * 0.3);
          im.setColorAt(i, C); });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true; im.userData.rlSkip = true; im.name = 'la-trees'; R.scene.add(im); tl.tm = im; tl.tm0 = im.instanceMatrix.array.slice(); tl.treeL = tl.trees; }
      if (tl.palms.length && K) { const im = new T.InstancedMesh(pg, paintI(), tl.palms.length); tl.palms.forEach((p, i) => { const s = p.h / 20; P.set(p.x, p.y, p.z); Q.setFromAxisAngle(UP, p.s * TAU); if (FARP_ON) { const w = s * (p.k ? 0.88 : 0.62); S.set(w, s * (p.k ? PDATE : 1), w); } else S.set(s, s, s); M.compose(P, Q, S); im.setMatrixAt(i, M);
          if (FARP_ON) { const t = palmTint(p) * (p.k ? PDATE_C : 1); C.setRGB(t, t, t); im.setColorAt(i, C); } else im.setColorAt(i, PC[(p.s * 3) | 0] || PC[0]); });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true; im.userData.rlSkip = true; im.name = 'la-palms'; R.scene.add(im); tl.pm = im; tl.pm0 = im.instanceMatrix.array.slice(); tl.palmL = tl.palms; }
      tl.trees = tl.palms = null; yield 'tiles';
    }
    R.tiles = tiles; R.tall = tall.filter(B => B.nv).map(B => { const m = addM(B.build(), mb, { cast: true, name: 'la-tall' }); m.frustumCulled = true; return m; });
  }
  // a downtown tower into a builder: 11 silhouettes; crowns that glow at night; roof plant; some have pads
  function towerInto(B, t) {
    const r = rng(t.seed * 13 + 5), x = t.x, z = t.z, w = t.w, d = t.d, H = t.h, glass = t.c, wall = t.c2, cr = t.crown, sd = t.seed;
    const rect = (cx, cz, ww, dd) => [[cx - ww / 2, cz - dd / 2], [cx + ww / 2, cz - dd / 2], [cx + ww / 2, cz + dd / 2], [cx - ww / 2, cz + dd / 2]];
    const oct = (cx, cz, ww, dd, k) => { const a = ww / 2, b = dd / 2, ca = a * k, cb = b * k; return [[cx - a + ca, cz - b], [cx + a - ca, cz - b], [cx + a, cz - b + cb], [cx + a, cz + b - cb], [cx + a - ca, cz + b], [cx - a + ca, cz + b], [cx - a, cz + b - cb], [cx - a, cz - b + cb]]; };
    const circ = (cx, cz, rr, n) => { const o = []; for (let k = 0; k < n; k++) { const a = k / n * TAU; o.push([cx + Math.cos(a) * rr, cz + Math.sin(a) * rr]); } return o; };
    const G = (st, y0, fh) => B.set(st === 4 ? glass : wall, 0.18 + r() * 0.3, '#8a8c90', st, y0, fh || (st === 4 ? 3.9 : 3.8), sd);
    const crown = (poly, y, hh) => { B.set(cr, 0, cr, 11, y, 3, sd).prism(poly, y, y + hh, { k: 1.0 }); };
    const plant = (cx, cz, ww, dd, y) => { B.set('#9a9c9e', 0, '#8a8c8e', 7, y, 3, sd).box(cx - ww * 0.22, cz - dd * 0.2, cx + ww * 0.18, cz + dd * 0.22, y, y + 4 + r() * 3); };
    const st = t.shape === 1 || t.shape === 6 || t.shape === 10 ? 3 : 4;
    switch (t.fixed ? t.shape : t.shape) {
      case 1: { const h1 = H * 0.55, h2_ = H * 0.8; G(st, 0).box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, h1); G(st, h1).box(x - w * 0.4, z - d * 0.4, x + w * 0.4, z + d * 0.4, h1, h2_); G(st, h2_).box(x - w * 0.3, z - d * 0.3, x + w * 0.3, z + d * 0.3, h2_, H); crown(rect(x, z, w * 0.6 + 0.4, d * 0.6 + 0.4), H - 3, 2.2); plant(x, z, w * 0.6, d * 0.6, H); break; }
      case 2: { const p = oct(x, z, w, d, 0.28); G(st, 0).prism(p, 0, H); crown(oct(x, z, w + 0.6, d + 0.6, 0.28), H - 2.5, 2); plant(x, z, w, d, H); break; }
      case 3: { const rr = Math.min(w, d) / 2; G(st, 0).prism(circ(x, z, rr, 18), 0, H); crown(circ(x, z, rr + 0.3, 18), H - 3, 2.4); B.set('#8a8c90', 0, '#7a7c80', 7, H, 3, sd).prism(circ(x, z, rr * 0.55, 12), H, H + 6); break; }
      case 4: { G(st, 0).box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, H, { k: 0.66 }); crown(rect(x, z, w * 0.66 + 0.4, d * 0.66 + 0.4), H - 0.5, 1.2); break; }
      case 5: { const n = 10; for (let k = 0; k < n; k++) { const y0 = H * k / n, y1 = H * (k + 1) / n; G(st, y0).prism(rect(x, z, w * 0.92, d * 0.92).map(q => { const a = k * 0.07, dx = q[0] - x, dz = q[1] - z; return [x + dx * Math.cos(a) - dz * Math.sin(a), z + dx * Math.sin(a) + dz * Math.cos(a)]; }), y0, y1, { rot: 0.07, cx: x, cz: z }); } crown(rect(x, z, w * 0.5, d * 0.5), H, 3); break; }
      case 6: { G(st, 0).box(x - w / 2, z - d / 2, x + w * 0.05, z + d / 2, 0, H); G(st, 0).box(x + w * 0.05, z - d / 2, x + w / 2, z + d * 0.05, 0, H * 0.68); crown(rect(x - w * 0.225, z, w * 0.55 + 0.4, d + 0.4), H - 2.5, 2); plant(x - w * 0.22, z, w * 0.5, d, H); break; }
      case 7: { const g = Math.max(6, w * 0.18); G(st, 0).box(x - w / 2, z - d / 2, x - g / 2, z + d / 2, 0, H); G(st, 0).box(x + g / 2, z - d / 2, x + w / 2, z + d / 2, 0, H * 0.92); B.set(wall, 0.6, '#8a8c90', 3, H * 0.6, 3.8, sd).box(x - g / 2 - 0.1, z - d * 0.2, x + g / 2 + 0.1, z + d * 0.2, H * 0.6, H * 0.6 + 7.6); crown(rect(x - (w + g) / 4, z, (w - g) / 2 + 0.4, d + 0.4), H - 2, 1.6); break; }
      case 8: { G(st, 0).box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, H); B.set('#c8ccd0', 0, '#b8bcc0', 12, H, 3, sd).box(x - w * 0.3, z - d * 0.3, x + w * 0.3, z + d * 0.3, H, H + 5).prism(circ(x, z, Math.min(w, d) * 0.06, 6), H + 5, H + H * 0.2, { k: 0.25 }); crown(rect(x, z, w + 0.4, d + 0.4), H - 2, 1.4); break; }
      case 9: { const yt = [H, H, H - Math.min(w, d) * 0.6, H - Math.min(w, d) * 0.6]; G(st, 0).prism(rect(x, z, w, d), 0, yt); break; }
      case 10: { const h0 = H * 0.78; G(st, 0).box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, h0); for (let k = 0; k < 4; k++) { const s = 0.86 - k * 0.17, y0 = h0 + (H - h0) * k / 4, y1 = h0 + (H - h0) * (k + 1) / 4; G(st, y0).box(x - w * s / 2, z - d * s / 2, x + w * s / 2, z + d * s / 2, y0, y1); } crown(rect(x, z, w * 0.4, d * 0.4), H, 2.4); break; }
      default: { G(st, 0).box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, H); crown(rect(x, z, w + 0.4, d + 0.4), H - 2.2, 1.8); plant(x, z, w, d, H); }
    }
  }
  function towerCols() { for (const t of L.towers) { const H = t.h; col(t.x - t.w / 2, t.z - t.d / 2, t.x + t.w / 2, t.z + t.d / 2, 0, t.shape === 9 ? H - Math.min(t.w, t.d) * 0.3 : H, 'building');
    t.top = t.shape === 8 ? H + H * 0.2 : t.shape === 3 ? H + 6 : H + (t.shape === 5 || t.shape === 10 ? 3 : 0); } }
  // COBRA TOWER's 58 finished floors + the overwatch tower go into the quadrant mesh through towerInto-like boxes (made in buildLand)

  /* ---- the freeways: the deck (its own lane shader), the fascia / underside / barriers / columns (paint), in ~1 km pieces */
  function* buildFwy() {
    const K = kit(); R.fwy = []; const lo = R.q === 'low', walls = lo ? [-1, 1] : [-1, 1, 0], pSeg = lo ? 6 : 8;   // low: no median wall, 6-sided piers (sky4 budget fix)
    for (const f of FWY) {
      const mat = R.mats['fwy' + f.lanes] || (R.mats['fwy' + f.lanes] = fwyMat(f.lanes)); let i = 0;
      while (i < f.n - 1) {
        while (i < f.n - 1 && f.y[i] < -50) i++; if (i >= f.n - 1) break;
        const i0 = i, i1 = Math.min(f.n - 1, i0 + 200); let e = i0; while (e < i1 && f.y[e + 1] > -50) e++;
        const P = [], U = [], I = [], g = K ? K.geo() : null, hw = f.W / 2;
        for (let k = i0; k <= e; k++) { const h = f.sp.h[k], nx = Math.cos(h), nz = -Math.sin(h), x = f.sp.x[k], z = f.sp.z[k], y = Math.max(f.y[k], 0.12) + (f.y[k] < 1 ? 0.06 : 0);
          for (const s of [-1, 1]) { P.push(x + nx * hw * s, y, z + nz * hw * s); U.push(hw * s, f.sp.s[k]); }
          if (k > i0) { const a = (k - 1 - i0) * 2, b = (k - i0) * 2; I.push(a, b, b + 1, a, b + 1, a + 1); }
          if (g && k < e) { const k2 = k + 1, h2_ = f.sp.h[k2], mx = Math.cos(h2_), mz = -Math.sin(h2_), x2 = f.sp.x[k2], z2 = f.sp.z[k2], y2 = Math.max(f.y[k2], 0.12);
            // barriers both sides and the median (jersey walls), the fascia and the underside where raised
            g.col('#b9b4a8').rm(0.85, 0);
            for (const s of walls) { const o = s * (hw - 0.3), w2 = s ? 0.5 : 0.7, ax = x + nx * o, az = z + nz * o, bx = x2 + mx * o, bz = z2 + mz * o, yy = y, hh = s ? 1.05 : 0.95;
              g.quad([ax + nx * w2 / 2, yy, az + nz * w2 / 2], [bx + mx * w2 / 2, y2, bz + mz * w2 / 2], [bx + mx * w2 / 4, y2 + hh, bz + mz * w2 / 4], [ax + nx * w2 / 4, yy + hh, az + nz * w2 / 4]);
              g.quad([bx - mx * w2 / 2, y2, bz - mz * w2 / 2], [ax - nx * w2 / 2, yy, az - nz * w2 / 2], [ax - nx * w2 / 4, yy + hh, az - nz * w2 / 4], [bx - mx * w2 / 4, y2 + hh, bz - mz * w2 / 4]);
              g.quad([ax + nx * w2 / 4, yy + hh, az + nz * w2 / 4], [bx + mx * w2 / 4, y2 + hh, bz + mz * w2 / 4], [bx - mx * w2 / 4, y2 + hh, bz - mz * w2 / 4], [ax - nx * w2 / 4, yy + hh, az - nz * w2 / 4]); }
            if (f.y[k] > 2) { g.col('#a8a398').rm(0.9, 0); for (const s of [-1, 1]) { const ax = x + nx * hw * s, az = z + nz * hw * s, bx = x2 + mx * hw * s, bz = z2 + mz * hw * s; if (s > 0) g.quad([ax, y - 1.6, az], [bx, y2 - 1.6, bz], [bx, y2, bz], [ax, y, az]); else g.quad([bx, y2 - 1.6, bz], [ax, y - 1.6, az], [ax, y, az], [bx, y2, bz]); }
              g.col('#7a766e'); g.quad([x - nx * hw, y - 1.6, z - nz * hw], [x2 - mx * hw, y2 - 1.6, z2 - mz * hw], [x2 + mx * hw, y2 - 1.6, z2 + mz * hw], [x + nx * hw, y - 1.6, z + nz * hw]); }
            if (k % 6 === 0 && f.y[k] > 5) { g.col('#bdb7aa').rm(0.85, 0); for (const s of [-0.3, 0.3]) g.cyl(x + nx * f.W * s, 0, z + nz * f.W * s, 1.15, 1.0, y - 2.6, pSeg, { caps: '' }); g.push().tr(x, y - 2.6, z).ry(h).box(0, 0, 0, f.W * 0.78, 1.0, 2.4).pop(); }
            // the lights along the median (LED, every 40 m)
            if (k % 8 === 4) { (R.pts || (R.pts = [])).push(x, y + 11, z, 2.1, 2.2, 2.4, 2.6, 0, 0, 0); g.col('#7a7e84').rm(0.5, 0.6).cyl(x, y + 0.9, z, 0.13, 0.1, 10.2, 5, {}).box(x, y + 10.9, z, 0.5, 0.25, 6); }
          }
        }
        const deck = addM(gridGeo(P, U, I), mat, { recv: true, cast: false, name: 'la-fwy' }); R.fwy.push(deck);
        if (g && g.tris) { const sm = K.mesh(g, 'paint'); sm.castShadow = true; sm.receiveShadow = true; sm.userData.rlSkip = true; sm.name = 'la-fwy-struct'; R.scene.add(sm); R.fwy.push(sm); if (lo || R.q === 'med') { sm.geometry.computeBoundingSphere(); const c = sm.geometry.boundingSphere; sm.userData.bs = { x: c.center.x, z: c.center.z, r: c.radius }; } }
        i = e; yield 'fwy';
        if (e < i1) i = e + 1;
      }
    }
  }

  /* ---- the set pieces: COBRA TOWER, the overwatch, the sky-bridge, THE BOWL, the rail yard, the port + GOLDEN PELICAN, the pier + SUNWHEEL,
     the airport + 4X-GEF, the garage, JACKAL SALVAGE, THE ORCHID + the greenhouse + the POD, the canyon LZ, the observatory, the sign, the bridges */
  const P3 = [];   // (x, y, z, r, g, b, size, mode, phase, heading) for the point lights
  const pt = (x, y, z, c, size, mode, ph) => { P3.push(x, y, z, c[0], c[1], c[2], size, mode || 0, ph || 0, 0); };
  const RED = [3.2, 0.25, 0.12], WHITE = [2.4, 2.3, 2.1], SOD = [2.6, 1.3, 0.45], BLUE = [0.4, 0.9, 3.0], GREEN = [0.3, 2.6, 0.6], AMBER = [2.8, 1.6, 0.3];
  function lattice(g, x, y0, z, w, h, step) { // a square lattice mast (4 legs, cross bracing)
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.tube([[x + a * w / 2, y0, z + b * w / 2], [x + a * w / 2, y0 + h, z + b * w / 2]], 0.12, 4, {});
    for (let y = y0; y < y0 + h - 0.1; y += step) { const y2 = Math.min(y0 + h, y + step); for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) g.tube([[x + a * w / 2, y, z + b * w / 2], [x + c * w / 2, y2, z + d * w / 2]], 0.07, 3, {}); }
  }
  function* buildLand() {
    const K = kit(); if (!K) return; const S = L.set, g = K.geo(), gl = K.geo(), bb = new BB(); R.land = [];
    // ---- COBRA TOWER
    { const c = S.cobra, x = c.x, z = c.z, fp = c.fp, B = c.base;
      bb.set('#263440', 0.42, '#3a3e44', 4, 0, 4.0, 911).box(x + fp[0], z + fp[1], x + fp[2], z + fp[3], 0, B);
      bb.set('#b8b4ac', 0.2, '#8a8a88', 3, 0, 6, 912).box(x + fp[0] - 6, z + fp[1] - 6, x + fp[2] + 6, z + fp[3] + 6, 0, 12);         // the podium
      bb.set('#ff3a3a', 0, '#ff3a3a', 11, B - 4, 3, 913).prism([[x + fp[0] - 0.3, z + fp[1] - 0.3], [x + fp[2] + 0.3, z + fp[1] - 0.3], [x + fp[2] + 0.3, z + fp[3] + 0.3], [x + fp[0] - 0.3, z + fp[3] + 0.3]], B - 4, B - 2.8, {});
      // the unfinished floors: slabs, columns, the core, hoardings
      g.col('#a9a59c').rm(0.9, 0); for (let k = 1; k < c.floors.length; k++) { const y = c.floors[k]; g.box(x, y - 0.35, z, fp[2] - fp[0], 0.35, fp[3] - fp[1]); }
      g.col('#9b978e'); for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { const cx = x + fp[0] + 2 + a * (fp[2] - fp[0] - 4) / 5, cz = z + fp[1] + 2 + b * (fp[3] - fp[1] - 4) / 5; g.box(cx, B, cz, 0.8, c.floors[3] - B - 0.35, 0.8); }
      g.col('#8e8a82'); g.box(x + (c.core[0] + c.core[2]) / 2, B, z + (c.core[1] + c.core[3]) / 2, c.core[2] - c.core[0], c.floors[3] - B + 3.2, c.core[3] - c.core[1]);
      g.col('#d86a1c').rm(0.8, 0); for (const [x0, z0, x1, z1] of [[fp[0], fp[3], fp[2], fp[3]], [fp[2], fp[1], fp[2], fp[3]]]) { if (x0 === x1) g.quad([x + x0 + 0.05, B + 1, z + z1], [x + x0 + 0.05, B + 1, z + z0], [x + x0 + 0.05, B + 2.2, z + z0], [x + x0 + 0.05, B + 2.2, z + z1]); else g.quad([x + x0, B + 1, z + z0 + 0.05], [x + x1, B + 1, z + z0 + 0.05], [x + x1, B + 2.2, z + z0 + 0.05], [x + x0, B + 2.2, z + z0 + 0.05]); }
      // the pad: a steel deck on legs over the roof slab, the ring and the H; lights on its corners
      const p = c.pad, px = (p[0] + p[2]) / 2, pz = (p[1] + p[3]) / 2, pw = p[2] - p[0], pd = p[3] - p[1];
      g.col('#5a5c60').rm(0.7, 0.4).box(px, c.padY - 0.6, pz, pw, 0.6, pd); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.box(px + a * (pw / 2 - 1), c.floors[3], pz + b * (pd / 2 - 1), 0.5, c.padY - c.floors[3] - 0.6, 0.5);
      padMark(g, px, c.padY + 0.02, pz, Math.min(pw, pd) / 2 - 0.8); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pt(px + a * pw / 2, c.padY + 0.3, pz + b * pd / 2, GREEN, 0.8, 0);
      // the climbing crane: the mast up the south face, the jib over the roof, the counter-jib, red lights
      const [mx, mz] = c.crane, top = c.craneTop; g.col('#e0b020').rm(0.6, 0.4); lattice(g, mx, 0, mz, 2.4, top - 6, 4);
      g.box(mx, top - 6, mz, 3.2, 3, 3.2).col('#f0f0e8').box(mx + 1.4, top - 6, mz - 2.6, 2.2, 2.4, 2.2).col('#e0b020');
      g.tube([[mx, top - 3, mz], [mx, top + 4, mz]], 0.2, 4, {}); g.box(mx - 26, top - 3, mz, 52, 1.4, 1.6).box(mx + 9, top - 3, mz, 18, 1.2, 1.4);
      g.tube([[mx, top + 4, mz], [mx - 50, top - 1.6, mz]], 0.07, 3, {}).tube([[mx, top + 4, mz], [mx + 17, top - 1.8, mz]], 0.07, 3, {});
      g.col('#8a8a86').box(mx + 15, top - 5.6, mz, 4, 2.6, 2); g.col('#3a3a3c').tube([[mx - 30, top - 3, mz], [mx - 30, c.floors[3] + 6, mz]], 0.03, 3, {});
      pt(mx - 52, top - 1.4, mz, RED, 1.2, 2, 0.1); pt(mx + 18, top - 1.6, mz, RED, 1.2, 2, 0.6); pt(mx, top + 4.4, mz, RED, 1.4, 2, 0.35);
      // ---- the overwatch tower (Yoav's nest) and its lattice mast
      const o = S.over; bb.set('#cbc3b2', 0.35, '#8a8780', 3, 0, 3.9, 931).box(o.x0, o.z0, o.x1, o.z1, 0, o.y);
      g.col('#8a8780').rm(0.9, 0); for (const [a0, b0, a1, b1] of [[o.x0, o.z0, o.x1, o.z0 + 0.4], [o.x0, o.z1 - 0.4, o.x1, o.z1], [o.x0, o.z0, o.x0 + 0.4, o.z1], [o.x1 - 0.4, o.z0, o.x1, o.z1]]) g.box((a0 + a1) / 2, o.y, (b0 + b1) / 2, a1 - a0, 1.1, b1 - b0);
      g.col('#9aa0a6').rm(0.5, 0.6); lattice(g, o.mast[0], o.y, o.mast[1], 2.6, o.mastTop - o.y, 3.2); for (const yy of [3, 7, 11, 16]) g.box(o.mast[0] - 1.6, B + yy - 0.15, o.mast[1], 3.4, 0.15, 3.4);
      pt(o.mast[0], o.mastTop + 0.4, o.mast[1], RED, 1.4, 2, 0.8); for (const [a, b] of [[o.x0, o.z0], [o.x1, o.z1]]) pt(a, o.y + 1.4, b, RED, 1, 2, 0.2); }
    yield 'land';
    // ---- the sky-bridge (its towers are in L.towers)
    { const sk = S.sky; bb.set('#5c7488', 0.5, '#6a6e74', 4, sk.y0, 3, 77).box(LM.skybridge.x - sk.w / 2, sk.a.z + sk.a.d / 2 - 0.5, LM.skybridge.x + sk.w / 2, sk.b.z - sk.b.d / 2 + 0.5, sk.y0, sk.y1);
      pt(LM.skybridge.x - sk.w / 2, sk.y0 - 0.2, -60, AMBER, 1, 0); pt(LM.skybridge.x + sk.w / 2, sk.y0 - 0.2, -60, AMBER, 1, 0); }
    // ---- the downtown towers' aviation lights and pads
    for (const t of L.towers) { if (t.h > 110) pt(t.x, t.top + 0.8, t.z, RED, 1.6, 2, h2(t.seed, 1, 1)); if (t.pad && (t.shape === 0 || t.shape === 2 || t.shape === 6)) { padMark(g, t.x + t.w * 0.18, t.h + 0.03, t.z + t.d * 0.16, Math.min(t.w, t.d) * 0.26); pt(t.x + t.w * 0.18, t.h + 0.3, t.z + t.d * 0.16, GREEN, 0.7, 0); } }
    // ---- THE BOWL
    { const b = S.bowl, rows = []; for (let k = 0; k < 4; k++) { const row = [], kx = [64, 72, 120, 121][k], kz = [42, 50, 92, 93][k], y = [0.2, 2.5, 16, 19][k]; for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU; row.push([b.x + Math.cos(a) * kx, y, b.z + Math.sin(a) * kz]); } rows.push(row); }
      g.col('#c9c5bb').rm(0.85, 0).loft(rows, { flat: true }); g.col('#4f8a3a').rm(0.95, 0); g.quad([b.x - 60, 0.15, b.z - 38], [b.x - 60, 0.15, b.z + 38], [b.x + 60, 0.15, b.z + 38], [b.x + 60, 0.15, b.z - 38]);
      g.col('#f0f0ee'); for (let k = -5; k <= 5; k++) g.quad([b.x + k * 10 - 0.15, 0.18, b.z - 34], [b.x + k * 10 - 0.15, 0.18, b.z + 34], [b.x + k * 10 + 0.15, 0.18, b.z + 34], [b.x + k * 10 + 0.15, 0.18, b.z - 34]);
      for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = b.x + a * 128, z = b.z + c * 100; g.col('#9aa0a6').rm(0.5, 0.6); lattice(g, x, 0, z, 2.2, 50, 5); g.col('#2a2c30').push().tr(x, 50, z).ry(Math.atan2(-a, -c)).box(0, 0, 0, 10, 4, 1).pop();
        for (let k = 0; k < 6; k++) pt(x - a * 0.6 + (k - 2.5) * 1.5 * c, 51.6 + (k & 1) * 1.6, z - c * 0.6 + (k - 2.5) * 1.5 * a * 0.0, [3.2, 3.1, 2.9], 1.9, 0); } }
    yield 'land';
    // ---- the rail yard: freight cars
    { const r = rng(17); for (const rc of S.rail) { for (let z = rc.z0; z < rc.z1 - 15; z += 17.5) { const k = r(); const col = k < 0.35 ? '#7a3a24' : k < 0.6 ? '#5d6670' : k < 0.8 ? '#a8a49a' : '#2f4a6a';
      if (k > 0.85) { g.col('#2a2c2e').rm(0.4, 0.5).push().tr(rc.x, 2.4, z + 8.5).rx(PI / 2).cyl(0, -7.5, 0, 1.5, 1.5, 15, 10, { caps: 'bt' }).pop(); }
      else g.col(col).rm(0.75, 0.3).box(rc.x, 0.9, z + 8.5, 3, k < 0.6 ? 3.4 : 2.6, 16.4); g.col('#1c1c1e').box(rc.x, 0.2, z + 8.5, 2.2, 0.8, 15); } } }
    // ---- the port: the quay wall, the gantry cranes, container stacks; GOLDEN PELICAN
    { g.col('#8f8a80').rm(0.9, 0); g.quad([HB.x0, -12, HB.z], [HB.x1, -12, HB.z], [HB.x1, 0.4, HB.z], [HB.x0, 0.4, HB.z]); g.quad([HB.x0, 0.4, HB.z], [HB.x0, 0.4, HB.z + 900], [HB.x0, -12, HB.z + 900], [HB.x0, -12, HB.z]); g.quad([HB.x1, -12, HB.z], [HB.x1, -12, HB.z + 900], [HB.x1, 0.4, HB.z + 900], [HB.x1, 0.4, HB.z]);
      g.col('#e8e2c8'); g.box((HB.x0 + HB.x1) / 2, 0.02, HB.z - 2, HB.x1 - HB.x0, 0.1, 0.4);
      for (const cr of S.cranes) { const x = cr.x, z = cr.z; g.col(cr.c).rm(0.6, 0.35); for (const sx of [-9, 9]) for (const sz of [-9, 9]) g.box(x + sx, 0, z + sz, 1.6, 46, 1.6); g.box(x, 30, z, 20, 1.4, 20).box(x, 44, z + 18, 4, 3, 66).box(x, 46, z - 4, 6, 10, 6); g.col('#d8d8d0').box(x, 42.4, z + 4, 3.4, 2.4, 3.4);
        g.col(cr.c).tube([[x, 56, z - 4], [x, 47, z + 50]], 0.25, 4, {}).tube([[x, 56, z - 4], [x, 47, z - 14]], 0.25, 4, {}); pt(x, 56.6, z - 4, RED, 1.2, 2, h2(x | 0, 1, 1)); pt(x, 47.4, z + 51, RED, 1, 2, h2(x | 0, 2, 1)); for (let k = 0; k < 3; k++) pt(x - 6 + k * 6, 29.4, z + 2, SOD, 1.4, 0); }
      // the high masts: a grey pole, a ring of LED heads
      for (const m of S.masts) { g.col('#8a8c8e').rm(0.6, 0.6).cyl(m[0], 0, m[1], 0.32, 0.2, 30, 5, { caps: '' }).box(m[0], 30, m[1], 3.2, 0.5, 3.2); g.col('#e8eef0').rm(0.3, 0, 1.8, 1).box(m[0], 29.7, m[1], 2.8, 0.3, 2.8); pt(m[0], 29.6, m[1], WHITE, 2.2, 0); }
      const r = rng(4), list = [];
      const sh = S.ship; for (const b of S.bays) for (let a = 0; a < 10; a++) { const lv = b.lev - (r() < 0.2 ? 1 : 0); for (let l = 0; l < lv; l++) list.push([b.x0 + 6.2, sh.deck + l * 2.6, sh.z - 11.7 + a * 2.6, (r() * 6) | 0, 1]); }
      R.containers = list;
      // the ship: a lofted hull (white over dark red), the deck, the bridge house aft, the funnel, the name
      const hull = []; for (let k = 0; k <= 16; k++) { const u = k / 16, x = sh.x0 + (sh.x1 - sh.x0) * u, bw = sh.beam / 2 * (u < 0.15 ? 0.25 + 0.75 * sstep(0, 0.15, u) : u > 0.9 ? 1 - 0.25 * sstep(0.9, 1, u) : 1);
        hull.push([[x, -9, sh.z - bw * 0.85], [x, -2, sh.z - bw], [x, sh.deck, sh.z - bw], [x, sh.deck, sh.z + bw], [x, -2, sh.z + bw], [x, -9, sh.z + bw * 0.85]]); }
      const rowsH = [0, 1, 2, 3, 4, 5].map(j => hull.map(r2 => r2[j])); g.col('#7a2a22').rm(0.6, 0.3).loft([rowsH[0], rowsH[1]], {}).loft([rowsH[4], rowsH[5]], {}); g.col('#f0eee6').loft([rowsH[1], rowsH[2]], {}).loft([rowsH[3], rowsH[4]], {});
      g.col('#56645a').rm(0.88, 0.04).loft([rowsH[3], rowsH[2]], {}); /* sky4 fix: the deck faced down (from above it was the sea) */
      // the deck reads as painted steel (the story's 42 x 31.8 m plate on the pad is the same green-grey): yellow walkway lines inboard of the
      // rails, the hatch covers' dark seams across the beam (not on the pad: the story's plate sits 1 cm over the deck there)
      { const y = sh.deck + 0.02, e = sh.beam / 2 - 1.4; g.col('#c9a227').rm(0.7, 0); for (const sz of [-1, 1]) { const zz = sh.z + sz * e; g.quad([sh.x0 + 36, y, zz - 0.09], [sh.x0 + 36, y, zz + 0.09], [sh.x1 - 12, y, zz + 0.09], [sh.x1 - 12, y, zz - 0.09]); }
        g.col('#2c322c').rm(0.9, 0); for (let x = sh.x0 + 40; x < sh.x1 - 14; x += 12.6) { if (x > sh.x - 27 && x < sh.x + 21) continue; g.quad([x - 0.07, y, sh.z - e], [x - 0.07, y, sh.z + e], [x + 0.07, y, sh.z + e], [x + 0.07, y, sh.z - e]); } } g.col('#f0eee6').rm(0.6, 0.1).box(sh.x + 76, sh.deck, sh.z, 32, 22, 28); g.col('#26303a').rm(0.2, 0.4).box(sh.x + 76, sh.deck + 17, sh.z, 32.2, 2.6, 28.2);
      g.col('#d8a020').rm(0.5, 0.2).box(sh.x + 96, sh.deck, sh.z, 8, 30, 10); g.col('#1c1c1e').box(sh.x + 96, sh.deck + 30, sh.z, 8.2, 2, 10.2);
      padMark(g, sh.x, sh.deck + 0.03, sh.z, 11); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; pt(sh.x + Math.cos(a) * 13, sh.deck + 0.3, sh.z + Math.sin(a) * 13, AMBER, 0.6, 0); }
      pt(sh.x + 96, sh.deck + 33, sh.z, RED, 1.2, 2, 0.5); pt(sh.x0, sh.deck + 8, sh.z, WHITE, 1.2, 0); for (let k = 0; k < 5; k++) pt(sh.x + 62 + k * 7, sh.deck + 22.4, sh.z - 14.4, SOD, 0.8, 0);
      const nm = kitOwn(() => K.neon(tx('la_ship'), '#ffd27a', { size: 2.4, back: false })); nm.position.set(sh.x + 60, sh.deck - 4.5, sh.z + sh.beam / 2 + 0.25); R.scene.add(nm); R.land.push(nm);
      const nm2 = nm.clone(); nm2.position.set(sh.x + 60, sh.deck - 4.5, sh.z - sh.beam / 2 - 0.25); nm2.rotation.y = PI; R.scene.add(nm2); R.land.push(nm2); }
    yield 'land';
    // ---- the pier and the SUNWHEEL (the wheel turns: its own group)
    { const p = S.pier; g.col('#8a7458').rm(0.9, 0).box((p.x0 + p.x1) / 2, p.y - 0.5, p.z, p.x0 - p.x1, 0.5, p.w); g.col('#6a5a46'); for (let x = p.x1 + 4; x < p.x0; x += 12) for (const s of [-1, 1]) g.cyl(x, -6, p.z + s * (p.w / 2 - 1), 0.35, 0.35, p.y + 5.5, 6, { caps: '' });
      g.col('#e8e4da').rm(0.6, 0.2); for (const s of [-1, 1]) g.box((p.x0 + p.x1) / 2, p.y, p.z + s * (p.w / 2 - 0.1), p.x0 - p.x1, 1.1, 0.12);
      for (let x = p.x1 + 10; x < p.x0 - 20; x += 24) { pt(x, p.y + 5, p.z - p.w / 2 + 0.6, SOD, 1, 0); g.col('#4a4e52').rm(0.5, 0.5).cyl(x, p.y, p.z - p.w / 2 + 0.6, 0.08, 0.06, 5, 5, {}); }
      g.col('#d84a3a').rm(0.7, 0).box(p.x1 + 40, p.y, p.z + 3, 14, 6, 6).col('#3a8ad8').box(p.x1 + 70, p.y, p.z - 2, 10, 5, 8).col('#f0e0b0').box(p.x0 - 60, p.y, p.z, 18, 4.5, 9);
      const sw = LM.sunwheel, wg = K.geo(); wg.col('#f2f0ea').rm(0.5, 0.4).ring(0, 0, 0, sw.r, 0.35, 40, 5, 'x').ring(1.2, 0, 0, sw.r, 0.25, 40, 4, 'x');
      for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, cy = Math.cos(a) * sw.r, cz = Math.sin(a) * sw.r; wg.tube([[0.6, 0, 0], [0.6, cy, cz]], 0.12, 3, {}); wg.col(['#ff5a4a', '#ffd23f', '#4dc3ff', '#7aff8a'][k % 4]).rm(0.5, 0, 0.6, 1).box(0.6, cy - 2.4, cz, 1.8, 1.9, 1.8).col('#f2f0ea').rm(0.5, 0.4, 0, 0); }
      const wm = K.mesh(wg, 'paint'); wm.position.set(sw.x, sw.y, sw.z); wm.castShadow = true; wm.userData.rlSkip = true; wm.name = 'la-sunwheel'; R.scene.add(wm); R.wheel = wm; R.land.push(wm);
      g.col('#e8e4da').rm(0.6, 0.3); for (const s of [-1, 1]) { g.tube([[sw.x + 2.5 * s, p.y, sw.z - 9], [sw.x + 0.6 * s, sw.y, sw.z]], 0.4, 6, {}).tube([[sw.x + 2.5 * s, p.y, sw.z + 9], [sw.x + 0.6 * s, sw.y, sw.z]], 0.4, 6, {}); }
      // the wheel's lights ride on it: a points cloud parented to the wheel
      const wl = []; for (let k = 0; k < 60; k++) { const a = k / 60 * TAU; wl.push(0, Math.cos(a) * sw.r, Math.sin(a) * sw.r, ...[[3, 0.6, 0.4], [3, 2.4, 0.5], [0.6, 2, 3], [0.8, 3, 1]][(k >> 2) % 4], 1.2, 0, 0, 0); }
      for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; wl.push(0.6, Math.cos(a) * sw.r * 0.5, Math.sin(a) * sw.r * 0.5, 3, 2.6, 2.2, 0.8, 0, 0, 0); }
      const wp = pointsOf(wl); wm.add(wp); }
    // ---- the airport: the runway's markings, the terminal, the tower, the hangars, the lights; 4X-GEF
    { const a = S.air, rx = a.rx; g.col('#e8e8e2').rm(0.7, 0); for (let z = a.z0 + 70; z < a.z1 - 70; z += 50) g.quad([rx - 0.45, 0.05, z], [rx - 0.45, 0.05, z + 30], [rx + 0.45, 0.05, z + 30], [rx + 0.45, 0.05, z]);
      for (const zz of [a.z0 + 12, a.z1 - 42]) for (let k = -6; k <= 6; k++) if (k) g.quad([rx + k * 3.6 - 0.9, 0.05, zz], [rx + k * 3.6 - 0.9, 0.05, zz + 30], [rx + k * 3.6 + 0.9, 0.05, zz + 30], [rx + k * 3.6 + 0.9, 0.05, zz]);
      for (let z = a.z0; z <= a.z1; z += 60) { pt(rx - 30.5, 0.4, z, WHITE, 0.7, 0); pt(rx + 30.5, 0.4, z, WHITE, 0.7, 0); pt(rx - 117, 0.4, z + 30, BLUE, 0.6, 0); pt(rx - 139, 0.4, z + 30, BLUE, 0.6, 0); }
      for (let k = -5; k <= 5; k++) { pt(rx + k * 4, 0.4, a.z0 - 2, GREEN, 0.8, 0); pt(rx + k * 4, 0.4, a.z1 + 2, RED, 0.8, 0); } for (let k = 1; k <= 8; k++) pt(rx, 0.6, a.z1 + k * 30, WHITE, 1.1, 2, k * 0.08);
      const t = a.term; bb.set('#7f97a8', 0.55, '#b8b6ae', 4, 0, 5, 501).box(t[0], t[1], t[2], t[3], 0, 16); bb.set('#d8d4ca', 0.2, '#c0bcb2', 12, 16, 3, 502).box(t[0] - 4, t[1] - 6, t[2] + 10, t[3] + 6, 16, 17.2);
      const [tx0, tz0] = a.tower; g.col('#d8d4ca').rm(0.7, 0).cyl(tx0, 0, tz0, 3.2, 2.6, 36, 10, {}); g.col('#2a3a48').rm(0.1, 0.5).cyl(tx0, 36, tz0, 6, 7, 4.5, 10, {}); g.col('#d8d4ca').rm(0.7, 0).cyl(tx0, 40.5, tz0, 7.2, 5, 1.6, 10, {}); pt(tx0, 43, tz0, RED, 1.4, 2, 0.4); pt(tx0, 38, tz0, [1.4, 2.6, 1.6], 2.6, 0);
      for (const hg of a.hangars) { const hx = hg[0], hz = hg[1], hw = hg[2], hd = hg[3], rows = []; for (let k = 0; k <= 12; k++) { const u = k / 12 * PI, y = Math.sin(u) * 18, xx = hx - Math.cos(u) * hw / 2; rows.push([[xx, y, hz - hd / 2], [xx, y, hz + hd / 2]]); }
        g.col('#b4b8ba').rm(0.5, 0.7).loft([rows.map(r2 => r2[0]), rows.map(r2 => r2[1])], { flat: true }); g.col('#8a8e90'); g.quad([hx - hw / 2, 0, hz - hd / 2], [hx + hw / 2, 0, hz - hd / 2], [hx + hw / 4, 14, hz - hd / 2], [hx - hw / 4, 14, hz - hd / 2]); pt(hx, 16, hz + hd / 2 + 0.5, SOD, 1.4, 0); }
      { const jg = K.geo(); jetInto(jg, 0, 0, 0); const jm = K.mesh(jg, 'paint'); jm.userData.rlSkip = true; jm.castShadow = true; const grp = new TH.Group(); grp.name = 'la-jet-4X-GEF'; grp.add(jm); grp.position.set(a.jet.x, 0, a.jet.z); grp.rotation.y = a.jet.h; R.scene.add(grp); R.jet = grp; R.land.push(grp);
        const jl = pointsOf([-14, 2.62, -3.3, ...RED, 0.7, 1, 0, 0, 14, 2.62, -3.3, ...GREEN, 0.7, 1, 0, 0, 0, 9.4, -14.4, ...WHITE, 0.8, 2, 0.5, 0, 0, 4.4, 0, ...RED, 0.7, 2, 0.1, 0]); grp.add(jl); }
      padMark(g, LM.airport.x, 0.06, LM.airport.z, 14); for (let k = 0; k < 10; k++) { const an = k / 10 * TAU; pt(LM.airport.x + Math.cos(an) * 16, 0.3, LM.airport.z + Math.sin(an) * 16, AMBER, 0.7, 0); }
      for (let x = 2580; x < 2870; x += 40) for (const z of [990, 1550]) { g.col('#8a8e92').rm(0.5, 0.6).cyl(x, 0, z, 0.2, 0.15, 18, 6, {}); pt(x, 18.3, z, SOD, 2.2, 0); } }
    yield 'land';
    // ---- the garage (HRide's end)
    { const ga = S.garage; bb.set('#9a6a4a', 0.15, '#8a8a86', 5, 0, 8.5, 601).box(ga.x0, ga.z0, ga.x1, ga.z1, 0, ga.h); g.col('#5a5c5e').rm(0.6, 0.6).quad([ga.x1 + 0.05, 0, ga.z0 + 14], [ga.x1 + 0.05, 0, ga.z0 + 30], [ga.x1 + 0.05, 5.2, ga.z0 + 30], [ga.x1 + 0.05, 5.2, ga.z0 + 14]);
      padMark(g, LM.garage.x, 0.05, LM.garage.z, 12); pt(ga.x1 + 0.6, 6.4, ga.z0 + 22, SOD, 1.4, 0); }
    // ---- JACKAL SALVAGE (the exterior of the yard: walls, shed, office, crusher, crane, car stacks)
    { const y = S.yard, ox = y.ox, oz = y.oz, hx = y.hx, hz = y.hz, wh = y.wh, yp = y.plan; g.col('#8a8a86').rm(0.6, 0.6);
      const wall = (x0, z0, x1, z1) => g.box((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.max(0.3, x1 - x0), wh, Math.max(0.3, z1 - z0));
      const gt = yp.walls.gate, ng = yp.walls.northGate, wg = yp.walls.washGate;
      wall(ox - hx, oz - hz - 0.15, ox + ng[0], oz - hz + 0.15); wall(ox + ng[1], oz - hz - 0.15, ox + hx, oz - hz + 0.15); wall(ox - hx, oz + hz - 0.15, ox + hx, oz + hz + 0.15);
      wall(ox + hx - 0.15, oz - hz, ox + hx + 0.15, oz + gt[0]); wall(ox + hx - 0.15, oz + gt[1], ox + hx + 0.15, oz + hz); wall(ox - hx - 0.15, oz - hz, ox - hx + 0.15, oz + wg[0]); wall(ox - hx - 0.15, oz + wg[1], ox - hx + 0.15, oz + hz);
      const shd = yp.shed; bb.set('#8e7a5e', 0.1, '#7a7e80', 5, 0, shd[4], 701).box(ox + shd[0], oz + shd[1], ox + shd[2], oz + shd[3], 0, shd[4]);
      const of = yp.office; bb.set('#d8d0b8', 0.6, '#9a968e', 2, 0, of[4], 702).box(ox + of[0], oz + of[1], ox + of[2], oz + of[3], 0, of[4]);
      const cr = yp.crusher; g.col('#5a6a3a').rm(0.6, 0.5).box(ox + (cr[0] + cr[2]) / 2, 0, oz + (cr[1] + cr[3]) / 2, cr[2] - cr[0], cr[4], cr[3] - cr[1]);
      const cn = yp.crane; g.col('#d0a020').rm(0.6, 0.4); for (const xx of [cn.x0, cn.x1]) for (const s of [-1, 1]) g.tube([[ox + xx, 0, oz + cn.z + s * cn.legZ], [ox + xx, cn.y, oz + cn.z]], 0.25, 5, {}); g.box(ox + (cn.x0 + cn.x1) / 2, cn.y - 0.4, oz + cn.z, cn.x1 - cn.x0, 0.9, 1.0);
      const tw = yp.points.tower; if (tw) { g.col('#6a5a48').rm(0.8, 0); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.box(ox + tw[0] + a * 1.3, 0, oz + tw[2] + b * 1.3, 0.2, tw[1], 0.2); g.box(ox + tw[0], tw[1], oz + tw[2], 3, 0.25, 3); }
      const stacks = []; const r = rng(23); for (let k = 0; k < 14; k++) { const x = ox - hx + 6 + r() * (hx * 2 - 12), z = oz - hz + 5 + r() * (hz * 2 - 10); if (Math.abs(x - ox) < 14 && Math.abs(z - oz) < 12) continue; stacks.push({ name: 'carStack', x, y: 0, z, h: r() * TAU, opts: { n: R.q === 'low' ? 2 : 2 + (k % 3), seed: k } }); }   // low: two cars a stack (sky4 escape budget)
      R.yardStacks = stacks; pt(ox + hx + 0.5, 4.6, oz - 6, SOD, 1.2, 0); pt(ox + hx + 0.5, 4.6, oz + 6, SOD, 1.2, 0); pt(ox + (cn.x0 + cn.x1) / 2, cn.y + 1, oz + cn.z, AMBER, 0.8, 2, 0.3); }
    yield 'land';
    // ---- THE ORCHID: the club (white boxes, glass, terraces down the slope), the pool, the guest wing, the greenhouse (frame + glass; the roof
    // is its own mesh), the POD on its lift, the drive, palms
    { const o = S.orchid, y0 = o.y, gh = o.gh;
      bb.set('#f2efe8', 0.75, '#d8d4cc', 3, y0 - 6, 4.2, 801).box(o.x - 46, o.z + 4, o.x + 40, o.z + 40, y0 - 6, y0 + 3); bb.set('#8fb0b8', 0.8, '#e8e4dc', 4, y0 + 3, 4, 802).box(o.x - 40, o.z + 8, o.x + 34, o.z + 36, y0 + 3, y0 + 11);
      bb.set('#f2efe8', 0.6, '#d8d4cc', 3, y0 - 4, 3.8, 803).box(o.x + 18, o.z - 30, o.x + 56, o.z + 4, y0 - 4, y0 + 7.5);
      g.col('#e8e2d4').rm(0.8, 0).box(o.x - 3, y0 - 14, o.z + 52, 100, 11.5, 22).box(o.x - 3, y0 - 22, o.z + 72, 90, 9, 18);
      bb.set('#4fb0c8', 0, '#4fb0c8', 10, y0 - 2.5, 3, 804).quad(o.x - 40, o.z + 44, o.x + 30, o.z + 60, y0 - 2.45);
      g.col('#f4f2ee').rm(0.4, 0.3); const fx0 = gh.x - gh.w / 2, fx1 = gh.x + gh.w / 2, fz0 = gh.z - gh.d / 2, fz1 = gh.z + gh.d / 2, eave = gh.y + gh.ridge * 0.55;
      for (let x = fx0; x <= fx1 + 0.01; x += gh.w / 8) { g.tube([[x, gh.y, fz0], [x, eave, fz0], [x, gh.y + gh.ridge, gh.z], [x, eave, fz1], [x, gh.y, fz1]], 0.12, 4, {}); }
      for (const zz of [fz0, fz1]) g.tube([[fx0, eave, zz], [fx1, eave, zz]], 0.1, 4, {}); g.tube([[fx0, gh.y + gh.ridge, gh.z], [fx1, gh.y + gh.ridge, gh.z]], 0.14, 4, {});
      // the glass walls (always) and the roof (its own mesh: blown off by HLA.orchidRoof(true))
      const gw = K.geo(); gw.col('#ffffff'); gw.quad([fx0, gh.y, fz0], [fx1, gh.y, fz0], [fx1, eave, fz0], [fx0, eave, fz0]).quad([fx1, gh.y, fz1], [fx0, gh.y, fz1], [fx0, eave, fz1], [fx1, eave, fz1]);
      gw.quad([fx0, gh.y, fz1], [fx0, gh.y, fz0], [fx0, eave, fz0], [fx0, eave, fz1]).quad([fx1, gh.y, fz0], [fx1, gh.y, fz1], [fx1, eave, fz1], [fx1, eave, fz0]).tri([fx0, eave, fz0], [fx0, gh.y + gh.ridge, gh.z], [fx0, eave, fz1]).tri([fx1, eave, fz1], [fx1, gh.y + gh.ridge, gh.z], [fx1, eave, fz0]);
      const gm = K.mesh(gw, 'glass'); gm.castShadow = false; gm.userData.rlSkip = true; R.scene.add(gm); R.land.push(gm);
      const gr = K.geo(); gr.col('#ffffff').quad([fx0, eave, fz0], [fx1, eave, fz0], [fx1, gh.y + gh.ridge, gh.z], [fx0, gh.y + gh.ridge, gh.z]).quad([fx1, eave, fz1], [fx0, eave, fz1], [fx0, gh.y + gh.ridge, gh.z], [fx1, gh.y + gh.ridge, gh.z]);
      const rm = K.mesh(gr, 'glass'); rm.castShadow = false; rm.userData.rlSkip = true; R.scene.add(rm); R.ghRoof = rm; R.land.push(rm);
      const br = K.geo(); br.col('#d8e4e8').rm(0.1, 0.2); const rr = rng(5); for (let k = 0; k < 26; k++) { const x = fx0 + rr() * gh.w, z = fz0 + rr() * gh.d, s = 0.6 + rr() * 1.6; br.push().tr(x, gh.y + 0.05, z).ry(rr() * TAU).box(0, 0, 0, s, 0.04, s * 0.6).pop(); }
      const bm = K.mesh(br, 'paint'); bm.visible = false; bm.userData.rlSkip = true; R.scene.add(bm); R.ghDebris = bm; R.land.push(bm);
      g.col('#5a5c5e').rm(0.6, 0.5).box(gh.x, gh.y - 0.6, gh.z, 6, 0.6, 6);
      try { const pod = kitOwn(() => K.prop('pod')); const pg = pod.group || pod; pg.position.set(gh.x, gh.y, gh.z); R.scene.add(pg); R.pod = pod; R.podG = pg; R.land.push(pg); } catch (e) { console.error(e); }
      // the sign of the club (neon) and the drive's lights
      const sg = kitOwn(() => K.neon('THE ORCHID', '#ff7ad8', { size: 3.2, back: true })); sg.position.set(o.x - 3, y0 + 12.5, o.z + 40.6); R.scene.add(sg); R.land.push(sg);
      for (let k = 0; k < 12; k++) pt(o.x - 44 + k * 7.6, y0 - 2.2, o.z + 61, [2.6, 1.4, 2.8], 0.8, 0); for (let k = 0; k < 6; k++) pt(fx0 + k * gh.w / 5, eave + 0.2, fz0 - 0.2, [2.4, 2.2, 1.8], 0.5, 0); }
    // ---- the canyon LZ: a dirt clearing with flares; the observatory; the sign
    { const lz = S.lz; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3; pt(lz.x + Math.cos(a) * 15, lz.y + 0.4, lz.z + Math.sin(a) * 15, [3.2, 0.6, 0.2], 0.9, 1); }
      g.col('#d86a1c').rm(0.8, 0).cyl(lz.x + 18, lz.y, lz.z - 6, 0.06, 0.06, 4, 4, {}).push().tr(lz.x + 18, lz.y + 3.7, lz.z - 6).rz(-1.3).cyl(0, 0, 0, 0.35, 0.15, 2.2, 6, { caps: '' }).pop();
      const ob = S.obs; bb.set('#f0ece2', 0.5, '#d8d4ca', 3, ob.y - 3, 4.5, 851).box(ob.x - 42, ob.z - 14, ob.x + 42, ob.z + 14, ob.y - 3, ob.y + 15); bb.set('#f0ece2', 0.3, '#d8d4ca', 3, ob.y + 15, 5, 852).box(ob.x - 11, ob.z - 11, ob.x + 11, ob.z + 11, ob.y + 15, ob.y + 20);
      g.col('#3e6a5e').rm(0.4, 0.7).sph(ob.x, ob.y + 20, ob.z, 11, 11, 11, 14, 6, { t1: 1.5708 }).sph(ob.x - 32, ob.y + 15, ob.z, 6.5, 6.5, 6.5, 10, 4, { t1: 1.5708 }).sph(ob.x + 32, ob.y + 15, ob.z, 6.5, 6.5, 6.5, 10, 4, { t1: 1.5708 });
      g.col('#f0ece2').rm(0.7, 0).box(ob.x - 32, ob.y + 12, ob.z, 14, 3, 14).box(ob.x + 32, ob.y + 12, ob.z, 14, 3, 14); for (let k = 0; k < 9; k++) pt(ob.x - 40 + k * 10, ob.y - 2.5, ob.z + 15, [2.8, 2.6, 2.2], 0.8, 0);
      signLetters(g); }
    yield 'land';
    // ---- the bridges over the wash (decks take the ground shader: the street paint runs across them)
    { const dk = [], DI = []; g.col('#b8b3a8').rm(0.85, 0);
      for (const b of L.bridges) { const { e0x, e0z, e1x, e1z, nx, nz, x0, z0, x1, z1 } = b, o = dk.length / 3; dk.push(e0x - nx, 0.04, e0z - nz, e0x + nx, 0.04, e0z + nz, e1x + nx, 0.04, e1z + nz, e1x - nx, 0.04, e1z - nz); DI.push(o, o + 1, o + 2, o, o + 2, o + 3);
        for (const s of [-1, 1]) { g.quad(s > 0 ? [e0x + nx, -1.3, e0z + nz] : [e1x - nx, -1.3, e1z - nz], s > 0 ? [e1x + nx, -1.3, e1z + nz] : [e0x - nx, -1.3, e0z - nz], s > 0 ? [e1x + nx, 0.04, e1z + nz] : [e0x - nx, 0.04, e0z - nz], s > 0 ? [e0x + nx, 0.04, e0z + nz] : [e1x - nx, 0.04, e1z - nz]);
          g.tube([[e0x + nx * s * 0.95, 1.0, e0z + nz * s * 0.95], [e1x + nx * s * 0.95, 1.0, e1z + nz * s * 0.95]], 0.08, 4, {}); g.box(lerp(e0x, e1x, 0.5) + nx * s * 0.95, 0.04, lerp(e0z, e1z, 0.5) + nz * s * 0.95, 0.4, 0.7, 0.4); }
        const pcx = (x0 + x1) / 2, pcz = (z0 + z1) / 2; g.col('#a7a49c').box(pcx, -WASH.depth, pcz, 2.4, WASH.depth - 1.3, 2.4);   // the pillar: a cap under the deck, the water's dirty skirt
        g.col('#8e8a82').box(pcx, -2.1, pcz, 2.62, 0.8, 2.62).col('#5c5850').rm(0.95, 0).box(pcx, -WASH.depth - 0.3, pcz, 2.62, 1.5, 2.62).col('#b8b3a8').rm(0.85, 0); }
      if (dk.length) addM(gridGeo(dk, null, DI), R.mats.ground, { recv: true, name: 'la-bridges' }); }
    // ---- out: the static landmark mesh (paint), the landmark buildings (the facade shader)
    if (g.tris) { const m = K.mesh(g, 'paint'); m.castShadow = true; m.receiveShadow = true; m.userData.rlSkip = true; m.name = 'la-land'; R.scene.add(m); R.land.push(m); }
    if (bb.nv) { const m = addM(bb.build(), R.mats.build, { cast: true, name: 'la-land-b' }); R.land.push(m); }
    void gl;
  }
  // THE WASH's dressing where HRide's chase does not dress it (north of the yard ramp and past the culvert): the gangs' tags on the banks
  // and on the bridge pillars (one decal mesh), debris along the toes of the walls and the low-flow channel's edge (scattered: tyres,
  // drums, pallets; none on low)
  function washDress() {
    const K = kit(), out = z => z < 430 || z > 2990; K.atlas(); void K.mat.decal;
    const gd = K.geo(), r = (i, k) => h2(i, k, 41), bank = (x, z) => ground(x, z) + 0.09;
    const BT = ['jackals', 'tag1', 'cobras', 'jackals', 'tag2', 'cobras', 'tag3'];
    for (let z = -1240, i = 0; z < 400; z += 130 + ((i * 53) % 70), i++) { const side = i % 2 ? 1 : -1, tg = BT[i % BT.length], big = tg === 'jackals' || tg === 'cobras', len = big ? 8.5 : 12, d0 = 23.4 + r(i, 1) * 1.2, d1 = d0 + (big ? 8.5 : 6);
      if (L.bridges.some(b => Math.abs((b.z0 + b.z1) / 2 - z - len / 2) < 12)) continue;
      const xa = washX(z) + side * d0, xb = washX(z + len) + side * d0, xc = washX(z + len) + side * d1, xd = washX(z) + side * d1, ya = bank(xa, z), yb = bank(xb, z + len), yc = bank(xc, z + len), yd = bank(xd, z);
      if (side > 0) gd.sign(tg, [xa, ya, z], [xb, yb, z + len], [xc, yc, z + len], [xd, yd, z]); else gd.sign(tg, [xb, yb, z + len], [xa, ya, z], [xd, yd, z], [xc, yc, z + len]); }
    const PT = ['cobras', 'tag3', 'jackals', 'tag1', 'tag2'];
    L.bridges.forEach((b, i) => { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; if (!out(z)) return; const y0 = Math.max(-WASH.depth, ground(x, z)) + 0.75;
      for (const sz of [-1, 1]) { const tg = PT[(i * 2 + (sz > 0 ? 1 : 0)) % PT.length], big = tg === 'jackals' || tg === 'cobras', w = big ? 2.1 : 2.2, h = big ? 2.1 : 1.1, zf = z + sz * 1.215, hw = w / 2 * -sz;
        gd.sign(tg, [x + hw, y0, zf], [x - hw, y0, zf], [x - hw, y0 + h, zf], [x + hw, y0 + h, zf]); } });
    if (gd.tris || gd.nv) { const m = kitOwn(() => K.mesh(gd, K.mat.decal)); m.castShadow = false; m.renderOrder = 4; m.userData.rlSkip = true; m.name = 'la-wash-tags'; R.scene.add(m); R.land.push(m); R.washTags = m; }
    if (R.q === 'low' || !K.scatter) return;
    const V = R.q === 'high' ? [['tyres', { n: 1 }], ['tyres', { n: 3 }], ['drum', { color: 1 }], ['pallet', {}]] : [['tyres', { n: 1 }], ['drum', { color: 1 }]], list = [], N = R.q === 'high' ? 30 : 16;
    if (R.q === 'high') for (const [z, sd] of [[-842, -1], [-214, 1]]) { const x = washX(z) + sd * 19.5; list.push({ name: 'wreck', x, y: ground(x, z), z, h: 0.4 * sd + PI / 2, s: 1, opts: { kind: 0, rust: 0.95 } }); }   // two burnt-out sedans at the toes
    for (let i = 0; i < N; i++) { const z = lerp(-1700, 400, (i + r(i, 2) * 0.8) / N); if (!out(z) || L.bridges.some(b => Math.abs((b.z0 + b.z1) / 2 - z) < 9)) continue;
      const side = r(i, 3) < 0.5 ? -1 : 1, toe = r(i, 4) < 0.6, d = side * (toe ? 18.8 + r(i, 5) * 2.6 : 4.9 + r(i, 5) * 2.2), x = washX(z) + d, v = V[(i * 7 + (r(i, 6) * 3 | 0)) % V.length];
      list.push({ name: v[0], x, y: ground(x, z), z, h: r(i, 7) * TAU, s: 0.9 + r(i, 8) * 0.25, opts: v[1] }); }
    if (!list.length) return; const sc = K.scatter(list); sc.name = 'la-wash-debris'; sc.traverse(o => { if (o.isInstancedMesh) { o.userData.rlSkip = true; if (R.q !== 'high') o.castShadow = false; } }); R.scene.add(sc); (R.scatters || (R.scatters = [])).push(sc); R.washDeb = sc;
  }
  // a helipad: the ring and the H, painted (slightly lit at night)
  function padMark(g, x, y, z, r) { g.col('#e8e2c8').rm(0.7, 0, 0.35, 1); const n = 32; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 0.7) / n * TAU, r0 = r - 0.9, r1 = r - 0.25; g.quad([x + Math.cos(a0) * r0, y, z + Math.sin(a0) * r0], [x + Math.cos(a0) * r1, y, z + Math.sin(a0) * r1], [x + Math.cos(a1) * r1, y, z + Math.sin(a1) * r1], [x + Math.cos(a1) * r0, y, z + Math.sin(a1) * r0]); }
    const k = r / 11; for (const b of [[-2.2, 0, 0.9, 6], [2.2, 0, 0.9, 6], [0, 0, 4.4, 0.9]]) g.quad([x + (b[0] - b[2] / 2) * k, y, z + (b[1] + b[3] / 2) * k], [x + (b[0] + b[2] / 2) * k, y, z + (b[1] + b[3] / 2) * k], [x + (b[0] + b[2] / 2) * k, y, z + (b[1] - b[3] / 2) * k], [x + (b[0] - b[2] / 2) * k, y, z + (b[1] - b[3] / 2) * k]); g.rm(0.7, 0, 0, 0); }
  // 4X-GEF parked: an invented large-cabin business jet (pearl white, graphite belly and tail, gold pinstripe); nose toward heading h
  function jetInto(g, x, z, h) {
    g.push().tr(x, 0, z).ry(h);
    const fus = []; for (let k = 0; k <= 14; k++) { const u = k / 14, zz = 15 - 29 * u, R0 = u < 0.12 ? Math.max(0.06, 1.3 * Math.sqrt(u / 0.12)) : u > 0.75 ? 1.3 * (1 - 0.7 * sstep(0.75, 1, u)) : 1.3, yc = 2.9 + (u > 0.75 ? 0.7 * sstep(0.75, 1, u) : 0) - (u < 0.1 ? 0.3 * (1 - u / 0.1) : 0); const ring = []; for (let j = 0; j <= 10; j++) { const a = j / 10 * TAU; ring.push([Math.cos(a) * R0, yc + Math.sin(a) * R0 * 1.05, zz]); } fus.push(ring); }
    g.col('#f1f0ec').rm(0.3, 0.1).loft(fus, { cap0: true, cap1: true }); g.col('#2c2e33').rm(0.4, 0.2); // the nose ring is not a point (a zero ring gave NaN normals: a black disc) and both ends are capped
    g.quad([-1.33, 2.4, -6], [-1.33, 2.4, 9], [-1.33, 2.7, 9], [-1.33, 2.7, -6]).quad([1.33, 2.4, 9], [1.33, 2.4, -6], [1.33, 2.7, -6], [1.33, 2.7, 9]);
    g.col('#e8e6e0').rm(0.35, 0.1); g.quad([0, 2.1, 2.5], [-14, 2.6, -2.5], [-14, 2.62, -4.2], [0, 2.12, -3.5]).quad([0, 2.12, -3.5], [14, 2.62, -4.2], [14, 2.6, -2.5], [0, 2.1, 2.5]); g.quad([0, 2.12, -3.5], [-14, 2.62, -4.2], [-14, 2.6, -2.5], [0, 2.1, 2.5]).quad([0, 2.1, 2.5], [14, 2.6, -2.5], [14, 2.62, -4.2], [0, 2.12, -3.5]);
    g.col('#2c2e33').rm(0.4, 0.2); g.quad([0, 4.4, -11], [0, 9.2, -14.6], [0, 9.2, -12.8], [0, 4.4, -7.5]).quad([0, 4.4, -7.5], [0, 9.2, -12.8], [0, 9.2, -14.6], [0, 4.4, -11]);
    g.quad([-4.4, 9.2, -15], [4.4, 9.2, -15], [4.4, 9.25, -13.2], [-4.4, 9.25, -13.2]).quad([-4.4, 9.25, -13.2], [4.4, 9.25, -13.2], [4.4, 9.2, -15], [-4.4, 9.2, -15]);
    g.col('#d4b050').rm(0.3, 0.8); g.quad([-1.34, 2.95, -9], [-1.34, 2.95, 11], [-1.34, 3.02, 11], [-1.34, 3.02, -9]).quad([1.34, 2.95, 11], [1.34, 2.95, -9], [1.34, 3.02, -9], [1.34, 3.02, 11]);
    g.col('#e8e6e0').rm(0.35, 0.2); for (const s of [-1, 1]) g.push().tr(s * 2.2, 3.6, -8.5).rx(PI / 2).cyl(0, -2.4, 0, 0.62, 0.55, 4.6, 10, { caps: 'bt' }).pop();
    g.col('#1c1e22').rm(0.6, 0.3); for (const [s, zz] of [[0, 10.5], [-1, -1], [1, -1]]) g.box(s * 1.6, 0, zz, 0.3, 2.0, 0.3).cyl(s * 1.6, 0, zz, 0.4, 0.4, 0.3, 8, { caps: 'bt' });
    g.col('#1a2028').rm(0.05, 0.5); g.quad([-0.8, 3.7, 12.2], [0.8, 3.7, 12.2], [0.6, 3.2, 13.2], [-0.6, 3.2, 13.2]);
    g.pop();
  }
  // the hillside sign: block letters raised from a coarse raster of the word (solid, white; lit at night by a lamp mix)
  function signLetters(g) {
    const S = L.set.sign, word = tx('la_sign'), cv = document.createElement('canvas'), W = 360, Hc = 40; cv.width = W; cv.height = Hc; const c = cv.getContext('2d');
    c.fillStyle = '#000'; c.fillRect(0, 0, W, Hc); c.fillStyle = '#fff'; c.font = '900 38px "Arial Black", "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const L0 = word.length, step = W / L0; for (let i = 0; i < L0; i++) c.fillText(word[i], step * (i + 0.5), Hc / 2 + 2);
    const d = c.getImageData(0, 0, W, Hc).data, cell = 230 / W, H = 15 / (Hc * 0.75), x0 = S.x - 115; g.col('#f4f2ea').rm(0.6, 0, 0.55, 1);
    for (let row = 0; row < Hc; row++) { let run = -1; for (let col_ = 0; col_ <= W; col_++) { const on = col_ < W && d[(row * W + col_) * 4] > 120; if (on && run < 0) run = col_; if (!on && run >= 0) { const xa = x0 + run * cell, xb = x0 + col_ * cell, zz = S.z + 6 - (Hc - row) * 0.0, base = ground((xa + xb) / 2, zz), yTop = base + (Hc - row) * H;
        g.box((xa + xb) / 2, yTop - H, zz, xb - xa, H, 0.9); run = -1; } } }
    for (let i = 0; i < L0; i++) { if (word[i] === ' ') continue; const x = x0 + step * (i + 0.5) * cell, zz = S.z + 6; g.col('#5a5c5e').rm(0.6, 0.5, 0, 0).box(x, ground(x, zz) - 1, zz - 3, 0.3, 12, 0.3); pt(x, ground(x, zz + 8) + 0.6, zz + 8, [2.4, 2.4, 2.2], 1.4, 0); }
    g.rm(0.7, 0, 0, 0);
  }
  // a points object from a flat list of (x, y, z, r, g, b, size, mode, phase, heading)
  function pointsOf(list, dynamic) {
    const T = TH, n = list.length / 10, p = new Float32Array(n * 3), c = new Float32Array(n * 3), a = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const o = i * 10; p[i * 3] = list[o]; p[i * 3 + 1] = list[o + 1]; p[i * 3 + 2] = list[o + 2]; c[i * 3] = list[o + 3]; c[i * 3 + 1] = list[o + 4]; c[i * 3 + 2] = list[o + 5]; a[i * 4] = list[o + 6]; a[i * 4 + 1] = list[o + 7]; a[i * 4 + 2] = list[o + 8]; a[i * 4 + 3] = list[o + 9]; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aL', new T.BufferAttribute(c, 3)); g.setAttribute('aP', new T.BufferAttribute(a, 4)); g.computeBoundingSphere(); keep(g);
    if (dynamic) { g.attributes.position.setUsage(T.DynamicDrawUsage); g.attributes.aP.setUsage(T.DynamicDrawUsage); }
    const m = new T.Points(g, R.mats.points); m.frustumCulled = !dynamic; m.userData.rlSkip = true; m.userData.rlNoCast = true; m.renderOrder = 3; return m;
  }
  // the street lamps' heads (one points cloud for the whole map) + every landmark light gathered in P3
  function buildPoints() {
    const lp = L.lampPos, list = []; for (let i = 0; i < lp.length; i += 4) { const led = lp[i + 2] > 0.5, arm = led ? 2.1 : 1.5; list.push(lp[i] + Math.sin(lp[i + 3]) * arm, led ? 9.5 : 8.1, lp[i + 1] + Math.cos(lp[i + 3]) * arm, led ? 2.0 : 2.6, led ? 2.1 : 1.25, led ? 2.3 : 0.42, led ? 1.5 : 1.25, 0, 0, 0); }
    for (let i = 0; i < (R.pts || []).length; i++) list.push(R.pts[i]);
    for (let i = 0; i < P3.length; i++) list.push(P3[i]);
    // the hills' roads and villas: porch lights and road lamps
    for (const hr of L.hroads) for (let i = 0; i < hr.path.length; i += 7) { const p = hr.path[i]; list.push(p[0] + 5, p[1] + 6.5, p[2], 2.6, 1.3, 0.45, 1.1, 0, 0, 0); }
    for (const v of L.villas) list.push(v.x, v.y + 2.6, v.z, 2.6, 1.8, 1.0, 1.0, 0, 0, 0);
    const m = pointsOf(list); m.name = 'la-lights'; R.scene.add(m); R.points = m; P3.length = 0;
  }

  /* ======================================================================= traffic: the freeways' flow (every lane, both ways; the speed is a
     field of the position, so cars bunch and spread in waves and never pass through each other), light points for all of them, PBR cars near */
  const TR = { on: false, density: 1, t: 0 };
  function buildTraffic() {
    const K = kit(), T = TH; TR.f = []; let n = 0;
    for (const f of FWY) { // a uniform table: every 2 m of arc length -> x, z, y, heading
      let s0 = -1, s1 = -1; for (let i = 0; i < f.n; i++) if (f.y[i] > -50) { if (s0 < 0) s0 = f.sp.s[i]; s1 = f.sp.s[i]; }
      const N = Math.floor((s1 - s0) / 2) + 1, X = new Float32Array(N), Z = new Float32Array(N), Y = new Float32Array(N), Hh = new Float32Array(N); let k = 0;
      for (let j = 0; j < N; j++) { const s = s0 + j * 2; while (k < f.n - 2 && f.sp.s[k + 1] < s) k++; const u = clamp((s - f.sp.s[k]) / ((f.sp.s[k + 1] - f.sp.s[k]) || 1), 0, 1); X[j] = lerp(f.sp.x[k], f.sp.x[k + 1], u); Z[j] = lerp(f.sp.z[k], f.sp.z[k + 1], u); Y[j] = Math.max(lerp(f.y[k], f.y[k + 1], u), 0.12); Hh[j] = f.sp.h[k]; }
      TR.f.push({ f, s0, s1, N, X, Z, Y, H: Hh }); }
    const list = []; TR.f.forEach((tf, fi) => { for (const dir of [1, -1]) for (let l = 0; l < tf.f.lanes; l++) { const gap = 26 + l * 4; for (let s = tf.s0 + h2(fi, l, dir + 5) * gap; s < tf.s1; s += gap * (0.7 + h2(n, l, 3) * 0.6)) { list.push([fi, dir, l, s - tf.s0, h2(n, 7, 1)]); n++; } } });
    const C = list.length; TR.n = C; TR.fi = new Uint8Array(C); TR.dir = new Int8Array(C); TR.lane = new Uint8Array(C); TR.s = new Float32Array(C); TR.r = new Float32Array(C); TR.x = new Float32Array(C); TR.z = new Float32Array(C); TR.y = new Float32Array(C); TR.h = new Float32Array(C);
    list.forEach((c, i) => { TR.fi[i] = c[0]; TR.dir[i] = c[1]; TR.lane[i] = c[2]; TR.s[i] = c[3]; TR.r[i] = c[4]; });
    // the light points (dynamic: positions + headings written each frame)
    const pl = []; for (let i = 0; i < C; i++) pl.push(0, 0, 0, 1, 1, 1, 1.15, 3, 0, 0); TR.pts = pointsOf(pl, true); TR.pts.name = 'la-traffic-lights'; R.scene.add(TR.pts);
    // the near cars: one InstancedMesh per kind
    TR.kinds = []; if (K) { const kinds = ['sedan', 'suv', 'van', 'pickup', 'truck'], cap = qs().cars, Q = new T.Color();
      for (const kd of kinds) { const v = K.vehicleLOD(kd), m = new T.InstancedMesh(v.geometry, v.material, kd === 'truck' ? Math.ceil(cap * 0.15) : Math.ceil(cap * 0.3)); m.count = 0; m.frustumCulled = false; m.castShadow = R.q === 'high'; m.receiveShadow = true; m.userData.rlSkip = true; m.name = 'la-cars-' + kd;
        icol(m); for (let i = 0; i < m.instanceMatrix.count; i++) { Q.set(v.colors[(i * 7) % v.colors.length]); m.setColorAt(i, Q); } if (m.instanceColor) m.instanceColor.needsUpdate = true; R.scene.add(m); TR.kinds.push({ kd, m, len: v.dims.length, cap: m.instanceMatrix.count }); } }
    TR.on = true;
  }
  const _M = { m: null, p: null, q: null, s: null, up: null };
  function trafficTick(dt, cam) {
    if (!TR.on) return; TR.t += dt; const pa = TR.pts.geometry.attributes.position.array, pp = TR.pts.geometry.attributes.aP.array, Q = qs(), R2 = Q.carR * Q.carR, cx = cam ? cam.position.x : 0, cz = cam ? cam.position.z : 0, cy = cam ? cam.position.y : 0;
    for (const k of TR.kinds) k.m.count = 0;
    if (!_M.m) { _M.m = new TH.Matrix4(); _M.p = new TH.Vector3(); _M.q = new TH.Quaternion(); _M.s = new TH.Vector3(1, 1, 1); _M.up = new TH.Vector3(0, 1, 0); }
    const den = TR.density, t = TR.t;
    for (let i = 0; i < TR.n; i++) {
      const tf = TR.f[TR.fi[i]], dir = TR.dir[i], ln = TR.lane[i], L2 = tf.s1 - tf.s0; let s = TR.s[i];
      const v = (24 + ln * 2.6) * (1 + 0.2 * Math.sin(s * 0.0035 * dir - t * 0.21 + ln)) * (den > 1.4 ? 0.55 : 1);
      s += v * dir * dt; if (s > L2) s -= L2; else if (s < 0) s += L2; TR.s[i] = s;
      const on = TR.r[i] < den * 0.5 + 0.02; const j = Math.min(tf.N - 1, (s / 2) | 0), h = tf.H[j], u = 3.5 + 3.7 * (ln + 0.5), nx = Math.cos(h), nz = -Math.sin(h);
      const x = tf.X[j] - nx * u * dir, z = tf.Z[j] - nz * u * dir, y = tf.Y[j], hd = dir > 0 ? h : h + PI; TR.x[i] = x; TR.z[i] = z; TR.y[i] = y; TR.h[i] = hd;
      pa[i * 3] = x; pa[i * 3 + 1] = on ? y + 0.75 : -500; pa[i * 3 + 2] = z; pp[i * 4 + 3] = hd;
      if (on && TR.kinds.length) { const dx = x - cx, dz = z - cz; if (dx * dx + dz * dz < R2 && Math.abs(y - cy) < Q.carR) { const r = TR.r[i], kk = TR.kinds[r < 0.42 ? 0 : r < 0.66 ? 1 : r < 0.8 ? 2 : r < 0.9 ? 3 : 4]; if (kk.m.count < kk.cap) {
        _M.p.set(x, y + 0.02, z); _M.q.setFromAxisAngle(_M.up, hd); _M.m.compose(_M.p, _M.q, _M.s); kk.m.setMatrixAt(kk.m.count++, _M.m); } } }
    }
    TR.pts.geometry.attributes.position.needsUpdate = true; TR.pts.geometry.attributes.aP.needsUpdate = true;
    for (const k of TR.kinds) if (k.m.count) k.m.instanceMatrix.needsUpdate = true;
  }

  /* ======================================================================= the minimap (pre-rendered once: the bake, darkened, the freeways in amber) */
  function buildMinimap() {
    const MS = R.q === 'low' ? 512 : 1024, mc = document.createElement('canvas'); mc.width = mc.height = MS; const c = mc.getContext('2d'), B = BOUNDS, k = MS / (B.maxX - B.minX), X = x => (x - B.minX) * k, Z = z => (z - B.minZ) * k;
    c.fillStyle = '#10161b'; c.fillRect(0, 0, MS, MS);
    if (R.cityCanvas) { c.globalAlpha = 0.55; c.drawImage(R.cityCanvas, (B.minX - CITY.x0) / CITY.w * R.cityCanvas.width, (B.minZ - CITY.z0) / CITY.h * R.cityCanvas.height, (B.maxX - B.minX) / CITY.w * R.cityCanvas.width, (B.maxZ - B.minZ) / CITY.h * R.cityCanvas.height, 0, 0, MS, MS); c.globalAlpha = 1; }
    c.fillStyle = 'rgba(8,14,20,0.45)'; c.fillRect(0, 0, MS, MS);
    c.strokeStyle = 'rgba(200,205,210,0.35)'; c.lineWidth = Math.max(1, 16 * k); for (const e of L.roads.edges) { if (e.kind !== 'boulevard') continue; const a = L.roads.nodes[e.a], b = L.roads.nodes[e.b]; c.beginPath(); c.moveTo(X(a.x), Z(a.z)); c.lineTo(X(b.x), Z(b.z)); c.stroke(); }
    c.strokeStyle = 'rgba(255,190,80,0.85)'; c.lineWidth = Math.max(1.5, 30 * k); for (const f of FWY) { c.beginPath(); let on = false; for (let i = 0; i < f.n; i += 4) { if (f.y[i] < -50) { on = false; continue; } if (on) c.lineTo(X(f.sp.x[i]), Z(f.sp.z[i])); else { c.moveTo(X(f.sp.x[i]), Z(f.sp.z[i])); on = true; } } c.stroke(); }
    c.strokeStyle = 'rgba(120,200,220,0.8)'; c.lineWidth = Math.max(1.5, 40 * k); c.beginPath(); for (let z = WASH.z0; z < HB.z; z += 40) { const x = washX(z); if (z === WASH.z0) c.moveTo(X(x), Z(z)); else c.lineTo(X(x), Z(z)); } c.stroke();
    c.fillStyle = '#e8e2c8'; for (const p of L.pads) { c.beginPath(); c.arc(X(p.x), Z(p.z), Math.max(2.5, 14 * k), 0, TAU); c.fill(); }
    R.minimap = mc;
  }
  function minimap(ctx, m) {
    if (!R.minimap) return; const B = BOUNDS, mc = R.minimap, mk = (B.maxX - B.minX) / mc.width, k = m.size / (2 * m.r);
    ctx.save(); ctx.translate(m.size / 2, m.size / 2); if (m.heading !== null && m.heading !== undefined) ctx.rotate(m.heading + PI); ctx.scale(k * mk, k * mk); ctx.drawImage(mc, -(m.x - B.minX) / mk, -(m.z - B.minZ) / mk); ctx.restore();
  }

  // the big map (a stage's map screen): the city bake itself, the picture from above, for a view centred on (m.x, m.z) at m.s pixels per
  // metre in an m.w x m.h viewport, north up; then the wash and the freeways over it. false = there is no picture to draw
  function atlas(ctx, m) {
    const cv = R.cityCanvas; if (!cv) return false; const B = BOUNDS, kx = cv.width / CITY.w, kz = cv.height / CITY.h, hw = m.w / 2 / m.s, hh = m.h / 2 / m.s;
    const x0 = Math.max(B.minX, m.x - hw), x1 = Math.min(B.maxX, m.x + hw), z0 = Math.max(B.minZ, m.z - hh), z1 = Math.min(B.maxZ, m.z + hh), X = x => m.w / 2 + (x - m.x) * m.s, Z = z => m.h / 2 + (z - m.z) * m.s;
    if (x1 > x0 && z1 > z0) ctx.drawImage(cv, (x0 - CITY.x0) * kx, (z0 - CITY.z0) * kz, (x1 - x0) * kx, (z1 - z0) * kz, X(x0), Z(z0), (x1 - x0) * m.s, (z1 - z0) * m.s);
    ctx.save(); ctx.beginPath(); ctx.rect(X(B.minX), Z(B.minZ), (B.maxX - B.minX) * m.s, (B.maxZ - B.minZ) * m.s); ctx.clip(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(110,190,215,0.6)'; ctx.lineWidth = Math.max(2, 40 * m.s); ctx.beginPath(); for (let z = WASH.z0; z < HB.z; z += 40) { const x = washX(z); if (z === WASH.z0) ctx.moveTo(X(x), Z(z)); else ctx.lineTo(X(x), Z(z)); } ctx.stroke();
    for (let pass = 0; pass < 2; pass++) { ctx.strokeStyle = pass ? 'rgba(255,190,80,0.95)' : 'rgba(20,14,6,0.8)'; ctx.lineWidth = Math.max(2.5, 30 * m.s) + (pass ? 0 : 3);
      for (const f of FWY) { ctx.beginPath(); let on = false; for (let i = 0; i < f.n; i += 2) { if (f.y[i] < -50) { on = false; continue; } if (on) ctx.lineTo(X(f.sp.x[i]), Z(f.sp.z[i])); else { ctx.moveTo(X(f.sp.x[i]), Z(f.sp.z[i])); on = true; } } ctx.stroke(); } }
    ctx.restore(); return true;
  }

  /* ======================================================================= near detail (street level): within Q.nearR of the camera, while it is
     under 160 m above the ground, the kit's real lamps, signals and palms (the far palm LOD steps aside), parked cars in the lots and a few
     cars driving the grid streets. Fixed-capacity instanced meshes, rewritten when the camera has moved 35 m. */
  const NR = { cx: 1e9, cz: 1e9, mx: 1e9, mz: 1e9, bb: null, tree: null, treeC: null, leafOK: false, on: false, groups: [], lamp: null, led: null, palm: null, palmC: null, palmOK: false, sigA: null, sigB: null, park: null, dirty: [], drive: [], dk: null, bus: null, hyd: null, ped: null, peds: [] };
  // instanced meshes with instance colours get their own copy of the kit's paint: in three.js r128 a material's program does not follow
  // instanceColor, so sharing one material between coloured and plain instanced meshes (the kit's scatters) breaks the plain ones
  // what a kit call makes for this one object (a neon sign, the POD): freed by dispose() (the kit's shared caches are left alone)
  function kitOwn(fn) { const K = kit(), g0 = K._geos.length, m0 = K._mats.length, t0 = K._texs.length, r = fn(), cached = new Set(Object.values(K._matC || {}));
    R.kitOwn = (R.kitOwn || []).concat(K._geos.slice(g0), K._mats.slice(m0).filter(m => !cached.has(m)), K._texs.slice(t0)); return r; }
  /* the terminal's stacks: one instance per column of a block (a unit box scaled to 2.44 m x its levels x the block's length); the shader
     cuts it into containers by world position (the blocks sit on the 2.6 x 12.4 m container grid): a colour per container from a hash,
     the seams between them, corrugated sides, ribbed doors on the ends, a darker roof */
  function buildStacks() {
    const K = kit(), T = TH, st = L.set.stacks; let n = 0; for (const s of st) n += s.nx;
    const bx = K.geo(); bx.col('#ffffff').rm(0.72, 0.35).box(0, 0, 0, 1, 1, 1, { skip: 'b' }); const geo = keep(bx.build());
    const base = paintI(), m = base.clone(); m.defines = Object.assign({}, base.defines); m.userData = Object.assign({}, base.userData); const PAL = ['#a83c28', '#2b5a84', '#c99a2c', '#3a7444', '#86898c', '#d4d4cc', '#c8642a', '#2e2f33', '#5c88aa', '#7a2a2e'];
    const pal = PAL.map(c => { const q = new T.Color(c); q.convertSRGBToLinear(); return new T.Vector3(q.r, q.g, q.b); });
    m.onBeforeCompile = (sh, rr) => { base.onBeforeCompile(sh, rr); sh.uniforms.uPal = { value: pal };
      sh.vertexShader = 'varying vec3 vLkW; varying vec3 vLkN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec4 lkP = vec4( transformed, 1.0 ); vec3 lkN = objectNormal;\n#ifdef USE_INSTANCING\nlkP = instanceMatrix * lkP; lkN = mat3( instanceMatrix ) * lkN;\n#endif\nvLkW = ( modelMatrix * lkP ).xyz; vLkN = mat3( modelMatrix ) * lkN; }');
      sh.fragmentShader = 'uniform vec3 uPal[10]; varying vec3 vLkW; varying vec3 vLkN;\n' + GLSL_H + sh.fragmentShader.replace('#include <color_fragment>', `
{ vec3 w = vLkW, an = abs( normalize( vLkN ) ); float cy = floor( ( w.y + 0.02 ) / 2.6 ), cx = floor( w.x / 2.6 ), cz = floor( w.z / 12.4 );
  float hh = laH( vec3( cx * 1.7, cy * 3.1, cz * 2.3 ) + 11.0 ); int pi = int( floor( hh * 9.999 ) ); vec3 pc = uPal[ 0 ];
  for ( int k = 1; k < 10; k++ ) if ( k == pi ) pc = uPal[ k ];
  pc *= 0.82 + 0.3 * laH( vec3( cx, cy, cz ) + 3.7 );
  float fz = fract( w.z / 12.4 ), fy = fract( ( w.y + 0.02 ) / 2.6 ), fx = fract( w.x / 2.6 );
  float seam = min( smoothstep( 0.0, 0.006, fz ), smoothstep( 1.0, 0.994, fz ) ) * ( an.y > 0.5 ? 1.0 : min( smoothstep( 0.0, 0.025, fy ), smoothstep( 1.0, 0.985, fy ) ) );
  float rib = an.x > 0.5 ? 0.9 + 0.1 * step( 0.5, fract( w.z * 3.6 ) ) : an.z > 0.5 ? ( 0.88 + 0.12 * step( 0.5, fract( w.x * 4.0 ) ) ) * ( 1.0 - 0.6 * ( 1.0 - smoothstep( 0.012, 0.03, abs( fx - 0.5 ) ) ) ) : 0.8;
  diffuseColor.rgb *= pc * rib * mix( 0.25, 1.0, seam ); }`);
    };
    m.customProgramCacheKey = () => 'laStacks'; keep(m);
    const im = new T.InstancedMesh(geo, m, n), M = new T.Matrix4(); let i = 0;
    for (const s of st) for (let a = 0; a < s.nx; a++) { const lv = s.lev[a]; M.makeScale(2.44, lv * 2.6 - 0.04, s.nz * 12.4 - 0.2); M.setPosition(s.x0 + a * 2.6 + 1.3, 0, s.z0 + s.nz * 6.2); im.setMatrixAt(i++, M); }
    im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.userData.rlSkip = true; im.name = 'la-stacks'; R.scene.add(im); R.stk = im;
  }
  function paintI() { const K = kit(); return R.paintI || (R.paintI = K.material('paint', { rough: 0.913 })); }
  function capScatter(name, opts, n) { const K = kit(), list = []; for (let i = 0; i < n; i++) list.push({ name, x: 0, y: -500, z: 0, opts }); const g = K.scatter(list);
    g.children.forEach(im => { im.frustumCulled = false; im.count = 0; im.userData.rlSkip = true; if (R.q !== 'high') im.castShadow = false; }); g.name = 'la-near-' + name; g.visible = false; R.scene.add(g); (R.scatters || (R.scatters = [])).push(g); NR.groups.push(g); g.userData.cap = n; return g; }
  const _N = { M: null, P: null, Q: null, S: null, UP: null };
  function restoreLOD() { for (const d of NR.dirty) { d[0].instanceMatrix.array.set(d[1]); d[0].instanceMatrix.needsUpdate = true; } NR.dirty.length = 0; }
  function fillScatter(g, items) { const M = _N.M, P = _N.P, Q = _N.Q, S = _N.S, n = Math.min(items.length, g.userData.cap);
    for (const im of g.children) { const ic = im.instanceColor;   // a mesh with a colour buffer (the photographed crowns) takes each item's tint c
      for (let i = 0; i < n; i++) { const it = items[i], sc = it.s || 1; P.set(it.x, it.y, it.z); Q.setFromAxisAngle(_N.UP, it.h || 0); S.set(sc, sc, sc); M.compose(P, Q, S); im.setMatrixAt(i, M); if (ic) { const c = it.c; if (c) ic.setXYZ(i, c[0], c[1], c[2]); else ic.setXYZ(i, 1, 1, 1); } }
      im.count = n; im.instanceMatrix.needsUpdate = true; if (ic) ic.needsUpdate = true; } }
  /* THE WILD LAND: brush on the hills and on the open strip at their foot, the hills' oaks, what stands on the beach. Its own
     number stream and hashes: nothing else in the layout moves. The brush is dealt cell by cell round the camera (6.5 m cells, a
     hash decides, the noise bunches it) and stands on the triangles the tier draws; nothing of it has a collider. */
  const WILD = { keep: new Map(), ver: 0, cv: -1, cells: new Map(), tres: new Map(), lm: [[LM.orchid.x, LM.orchid.z, 165], [LM.observatory.x, LM.observatory.z, 125], [LM.sign.x, LM.sign.z, 150], [LM.canyonLZ.x, LM.canyonLZ.z, 80]] };
  // keepOut(pts, r, line): no brush and no oak within r metres (<= 30) of these [x, z] points; line = a polyline, filled in between
  function keepOut(pts, r, line) {
    const put = (x, z) => { const k = Math.floor(x / 32) + ',' + Math.floor(z / 32); let a = WILD.keep.get(k); if (!a) WILD.keep.set(k, a = []); a.push(x, z, r); };
    for (let i = 0; i < pts.length; i++) { const p = pts[i]; put(p[0], p[1]); if (line && i) { const q = pts[i - 1], n = Math.floor(hyp(p[0] - q[0], p[1] - q[1]) / (r * 0.7)); for (let k = 1; k <= n; k++) put(lerp(q[0], p[0], k / (n + 1)), lerp(q[1], p[1], k / (n + 1))); } }
    WILD.ver++;
  }
  function kept(x, z) { const i = Math.floor(x / 32), j = Math.floor(z / 32); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = WILD.keep.get((i + a) + ',' + (j + b)); if (!l) continue; for (let k = 0; k < l.length; k += 3) { const dx = x - l[k], dz = z - l[k + 1]; if (dx * dx + dz * dz < l[k + 2] * l[k + 2]) return true; } } return false; }
  // what wild land a point is: 1 the hills, 2 the open strip at their foot (flat, nothing built, no street), 0 neither
  function wildAt(x, z) {
    if (z > -1180 || x < -3480 || x > 3480 || z < -3480 || coastS(x, z) < 236) return 0;
    for (const q of WILD.lm) if ((x - q[0]) * (x - q[0]) + (z - q[1]) * (z - q[1]) < q[2] * q[2]) return 0;
    const wd = washD(x, z); if (wd > -48 && wd < 48) return 0;
    if (kept(x, z) || fwyNear(x, z).d < 10) return 0;
    if (hillAt(x, z) >= 0.5 || z <= footZ(x)) return 1;
    const i = Math.floor((x - GRID.x0) / GRID.s), j = Math.floor((z - GRID.z0) / GRID.s); if (i < GRID.i0 || i >= GRID.i1 || j < GRID.j0 || j >= GRID.j1) return 2;
    if (L.blockType[(j - GRID.j0) * (GRID.i1 - GRID.i0 + 1) + (i - GRID.i0)]) return 0;
    const fx = x - GX(i), fz = z - GZ(j);
    if ((L.hsAt(i, j) && fz < ROW(artZ(j)) / 2 + 2) || (L.hsAt(i, j + 1) && GRID.s - fz < ROW(artZ(j + 1)) / 2 + 2) || (L.vsAt(i, j) && fx < ROW(artX(i)) / 2 + 2) || (L.vsAt(i + 1, j) && GRID.s - fx < ROW(artX(i + 1)) / 2 + 2)) return 0;
    return 2;
  }
  // the terrain mesh's own height at a point (the patch's triangles: the hills' height field is finer than what a tier draws)
  function meshY(x, z) {
    const px = TB.x0 + Math.floor((x - TB.x0) / 400) * 400, pz = TB.z0 + Math.floor((z - TB.z0) / 400) * 400, n = WILD.tres.get(px + ',' + pz); if (!n) return ground(x, z);
    const st = 400 / n, u = clamp((x - px) / st, 0, n - 1e-4), v = clamp((z - pz) / st, 0, n - 1e-4), a = u | 0, b = v | 0, fu = u - a, fv = v - b, x0 = px + a * st, z0 = pz + b * st;
    const y00 = ground0(x0, z0), y11 = ground0(x0 + st, z0 + st);
    if (fu <= fv) { const y01 = ground0(x0, z0 + st); return y00 + (y01 - y00) * fv + (y11 - y01) * fu; }
    const y10 = ground0(x0 + st, z0); return y00 + (y10 - y00) * fu + (y11 - y10) * fv;
  }
  function layoutWild() {
    // the brush keeps off the hill roads, the villas and their pools, THE 7's north end
    for (const hr of L.hroads) keepOut(hr.path.map(p => [p[0], p[2]]), hr.w / 2 + 4, true);
    keepOut(L.villas.map(v => [v.x, v.z]), 23); keepOut(L.flats.filter(f => f.y !== undefined).map(f => [(f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2]), 9);
    // the oaks: groves where the noise gathers them, a few loners; thin on the open strip
    const r = rng(9173); let n = 0;
    for (let t = 0; t < 60000 && n < 2400; t++) { const x = -3460 + r() * 6920, z = -3460 + r() * 2260, u = r(), g = fbm(x / 230, z / 230, 41, 3), w = wildAt(x, z);
      if (!w || u > (w === 1 ? 0.05 + 0.95 * sstep(0.5, 0.62, g) : 0.03 + 0.3 * sstep(0.5, 0.62, g))) continue;
      const e = 4, sx = (ground0(x + e, z) - ground0(x - e, z)) / (2 * e), sz = (ground0(x, z + e) - ground0(x, z - e)) / (2 * e); if (sx * sx + sz * sz > 0.42) continue;
      L.trees.push({ x, z, y: ground(x, z) - 0.3, r: 2.6 + r() * 2.8, h: 5.5 + r() * 4.5, c: r() * 0.66, w: 1 }); n++; }
    // the beach: umbrellas with a towel or two, a sunbather on some, in busy and empty stretches; a lifeguard tower every ~280 m.
    // Along the west shore and the south one; not at Venice's boardwalk and the pier (the stages dress those themselves)
    const B = L.beach = { umb: [], tow: [], sun: [], twr: [] }, q = rng(4417);
    const put = (x, z, hd) => { if (coastS(x, z) < 70 || coastS(x, z) > 148) return; const y = ground(x, z), c = (q() * 7) | 0; B.umb.push([x, y, z, q() * TAU, c, (q() - 0.5) * 0.3, (q() - 0.5) * 0.3]);
      const nt = 1 + ((q() * 2.4) | 0); for (let k = 0; k < nt; k++) { const a = hd + (k - (nt - 1) / 2) * 1.5 + (q() - 0.5) * 0.5, d = 1.2 + q() * 0.9, tx = x + Math.cos(a) * d, tz = z + Math.sin(a) * d, th = -a + PI / 2 + (q() - 0.5) * 0.3;
        B.tow.push([tx, ground(tx, tz) + 0.05, tz, th, (q() * 7) | 0]); if (q() < 0.45) B.sun.push([tx, ground(tx, tz) + 0.07, tz, th + (q() < 0.5 ? PI : 0), (q() * 4) | 0]); } };
    for (let z = -1420; z < 3260; z += 6 + q() * 6) { if (z > 150 && z < 350) continue; if (fbm(z / 130, 3.1, 51, 2) < 0.42 || q() < 0.2) continue; const rows = 1 + ((q() * 1.9) | 0); for (let k = 0; k < rows; k++) put(coastX(z) + 84 + k * 22 + q() * 22, z + (q() - 0.5) * 5, PI); }
    for (let x = -3040; x < -430; x += 6 + q() * 6) { if (fbm(x / 130, 7.7, 52, 2) < 0.42 || q() < 0.2) continue; const rows = 1 + ((q() * 1.9) | 0); for (let k = 0; k < rows; k++) put(x + (q() - 0.5) * 5, southZ(x) - 84 - k * 22 - q() * 22, PI / 2); }
    for (let z = -1300; z < 3200; z += 280) { if (z > 100 && z < 400) continue; const x = coastX(z) + 118; B.twr.push([x, ground(x, z), z, PI]); }
    for (let x = -2900; x < -500; x += 280) { const z = southZ(x) - 118; B.twr.push([x, ground(x, z), z, -PI / 2]); }
  }
  // the brush of one cell, or null
  function bushCell(ci, cj) {
    const key = (ci + 4096) * 8192 + (cj + 4096); let c = WILD.cells.get(key); if (c !== undefined) return c; c = null;
    const x = (ci + 0.15 + 0.7 * h2(ci, cj, 72)) * 6.5, z = (cj + 0.15 + 0.7 * h2(ci, cj, 73)) * 6.5, w = wildAt(x, z);   // the record: x, ground y, z, size, turn, tint, land, kind, slope
    if (w) { const dn = fbm(x / 60, z / 60, 33, 2);
      if (h2(ci, cj, 71) < (w === 1 ? 0.2 + 0.72 * sstep(0.38, 0.6, dn) : 0.07 + 0.5 * sstep(0.48, 0.66, dn))) {
        const e = 2.5, sx = (ground0(x + e, z) - ground0(x - e, z)) / (2 * e), sz = (ground0(x, z + e) - ground0(x, z - e)) / (2 * e), sl = Math.sqrt(sx * sx + sz * sz);
        if (sl < 0.86) c = [x, meshY(x, z), z, 0.7 + 1.3 * h2(ci, cj, 74) * h2(ci, cj, 76), h2(ci, cj, 75), h2(ci, cj, 77), w, h2(ci, cj, 78), sl]; } }
    if (WILD.cells.size > 24000) WILD.cells.clear(); WILD.cells.set(key, c); return c;
  }
  // the photographed shrubs: scrub oak, sagebrush, dry bunchgrass, chamise, laurel sumac, buckwheat. Each: width m, height m, the part of
  // its cell's height the plant fills, its share of the mesh room. KMIX: the kinds' cumulative odds on the hills / on the open strip
  const KIND = [[2.7, 1.32, 0.48, 0.4], [1.6, 1.42, 0.875, 0.36], [1.15, 1.01, 0.865, 0.46], [2.0, 2.0, 0.986, 0.26], [2.9, 2.14, 0.727, 0.24], [1.6, 0.95, 0.584, 0.34]];
  const KMIX = [[0.27, 0.47, 0.59, 0.75, 0.88], [0.1, 0.32, 0.67, 0.75, 0.78]];
  function buildWild() {
    const K = kit(), T = TH, hi = R.q === 'high', lo = R.q === 'low', W = NR.wild = { bx: 1e9, bz: 1e9, onB: false, sx: 1e9, sz: 1e9, onS: false, cb: [], cu: [], cs: [], C: new T.Color(), card: null, cardsOK: false, cards: false };
    const inst = (geo, n, name, shadow) => { const im = new T.InstancedMesh(geo, paintI(), n); im.count = 0; im.frustumCulled = false; im.castShadow = !!shadow; im.receiveShadow = true; im.userData.rlSkip = true; im.name = name; im.visible = false; icol(im); R.scene.add(im); return im; };
    // a bush: three low domes, darker toward the ground, tinted per instance
    { const g = K.geo(); g.col('#ffffff').rm(0.95, 0); for (const [x, z, rr, h] of [[0, 0, 1.0, 1.0], [0.78, 0.3, 0.7, 0.7], [-0.52, -0.62, 0.62, 0.58]]) { const i0 = g.nv(); g.sph(x, 0, z, rr, h, rr, 5, 2, { t1: PI * 0.58 }); g.jitter(i0, 0.13, 3 + ((rr * 10) | 0)); }
      const P = g.p, C = g.c; for (let j = 0; j < P.length; j += 3) { const v = clamp(0.46 + P[j + 1] * 0.66, 0.42, 1.08); C[j] *= v; C[j + 1] *= v; C[j + 2] *= v; }
      W.bush = inst(keep(g.build()), hi ? 560 : lo ? 110 : 280, 'la-wild-brush', hi);
      // the same brush as photographs (generated shrubs, cut out of their white ground; shrubs.jpg + its matte): three crossed upright
      // cards a bush, lit like the ground it stands on. Six kinds on one sheet. A low camera sees the cards, a high one (a helicopter)
      // the domes: a card has no top. KIND: the kind's width and height in metres, the part of its cell's height the plant fills
      if (!lo && !HLA.T.noPhoto) { const q = hi ? '' : '_lo', LD = new T.TextureLoader(); let n = 0; const ok = () => { if (++n === 2) { W.cardsOK = true; W.bx = 1e9; } };
        const tc = keep(LD.load('assets/m4/shrubs' + q + '.jpg', ok)), ta = keep(LD.load('assets/m4/shrubs_a' + q + '.png', ok)); tc.encoding = T.sRGBEncoding; tc.anisotropy = ta.anisotropy = 4;
        const cm = keep(new T.MeshStandardMaterial({ map: tc, alphaMap: ta, alphaTest: 0.36, side: T.DoubleSide, roughness: 1, metalness: 0, envMapIntensity: 0.3 }));
        cm.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', 'normal = lkUp;')
          .replace('#include <alphatest_fragment>', 'vec3 lkUp = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ), lkV = normalize( vViewPosition );\n  diffuseColor.a *= smoothstep( 0.1, 0.36, abs( dot( normalize( vNormal ), lkV ) ) / max( length( lkV - lkUp * dot( lkV, lkUp ) ), 0.05 ) );\n#include <alphatest_fragment>'); }; cm.customProgramCacheKey = () => 'laCard2'; W.cardM = cm;
        W.card = KIND.map((kd, i) => { const P = [], U = [], N = [], I = [], u0 = (i % 3) / 3 + 0.002, u1 = (i % 3 + 1) / 3 - 0.002, v0 = 1 - (Math.floor(i / 3) + 1) / 2 + 0.002, v1 = v0 + kd[2] / 2 - 0.004;
          for (let k = 0; k < 3; k++) { const a = k * PI / 3 + 0.26, cx = Math.cos(a) * 0.5, cz = Math.sin(a) * 0.5, b = k * 4; P.push(-cx, 0, -cz, cx, 0, cz, cx, 1, cz, -cx, 1, -cz); U.push(u0, v0, u1, v0, u1, v1, u0, v1); for (let v = 0; v < 4; v++) N.push(-cz * 2, 0, cx * 2); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setIndex(I); keep(g);
          const im = new T.InstancedMesh(g, cm, Math.ceil((hi ? 560 : 280) * kd[3])); im.count = 0; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.userData.rlSkip = true; im.name = 'la-wild-shrub'; im.visible = false; icol(im); R.scene.add(im); return im; }); }
      W.cb = ['#4a5a2c', '#55662f', '#63703a', '#3f5226', '#6c7440', '#4f6030', '#78764a', '#5a6a36'].map(c => new T.Color(c).convertSRGBToLinear()); }
    // the beach: an umbrella in two meshes (the pole and the pale panels; the coloured panels), a towel, a sunbather (high), a lifeguard tower
    { const um = part => { const g = K.geo(), n = 8, R0 = 1.3, yr = 1.82, ya = 2.24; if (!part) g.col('#e8e6e0').rm(0.6, 0.3).cyl(0, -0.3, 0, 0.03, 0.03, 2.56, 5, { caps: 't' });
        g.col(part ? '#ffffff' : '#f2efe6').rm(0.85, 0); for (let k = part ? 0 : 1; k < n; k += 2) { const a0 = k / n * TAU, a1 = (k + 1) / n * TAU, p0 = [Math.cos(a0) * R0, yr, Math.sin(a0) * R0], p1 = [Math.cos(a1) * R0, yr, Math.sin(a1) * R0], ap = [0, ya, 0]; g.tri(ap, p1, p0).tri(ap, p0, p1); }
        return keep(g.build()); };
      const nu = hi ? 80 : lo ? 24 : 44; W.um0 = inst(um(0), nu, 'la-beach-umbrella', hi); W.um1 = inst(um(1), nu, 'la-beach-umbrella', hi);
      const tg = K.geo(); tg.col('#ffffff').rm(0.92, 0).quad([-0.45, 0, -0.95], [-0.45, 0, 0.95], [0.45, 0, 0.95], [0.45, 0, -0.95]); tg.col('#d8d4cc').quad([-0.45, 0.004, -0.2], [-0.45, 0.004, 0.2], [0.45, 0.004, 0.2], [0.45, 0.004, -0.2]);
      W.tow = inst(keep(tg.build()), hi ? 130 : lo ? 30 : 70, 'la-beach-towel', false);
      if (hi) { const g = K.geo(); g.col('#ffffff').rm(0.75, 0);   // someone lying on a towel, head toward +z; the tint is the skin
        for (const s of [-1, 1]) g.sph(s * 0.095, 0.085, -0.56, 0.075, 0.075, 0.44, 6, 4).sph(s * 0.1, 0.05, -1.0, 0.05, 0.05, 0.09, 5, 3).sph(s * 0.27, 0.07, 0.2, 0.052, 0.052, 0.3, 5, 3);
        g.sph(0, 0.11, 0.24, 0.2, 0.105, 0.3, 7, 4).sph(0, 0.115, 0.66, 0.1, 0.105, 0.115, 7, 5);
        g.col('#1c2a44').sph(0, 0.105, -0.1, 0.205, 0.108, 0.17, 7, 4); g.col('#2a1c14').sph(0, 0.125, 0.71, 0.105, 0.1, 0.09, 6, 4, { t1: PI * 0.62 }); W.sun = inst(keep(g.build()), 50, 'la-beach-people', false); }
      const g = K.geo(); g.col('#d8d2c4').rm(0.8, 0); for (const [a, b] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) g.box(a, -0.7, b, 0.16, 3.0, 0.16);
      g.col('#c9b79a').box(0, 2.2, 0, 3.4, 0.14, 3.4); g.col('#8fc4d8').box(-0.35, 2.34, 0, 2.2, 2.0, 2.4); g.col('#e8e4da').box(-0.35, 4.34, 0, 2.9, 0.14, 3.1);
      g.col('#22323c').rm(0.2, 0.3).box(0.76, 3.0, 0, 0.04, 0.8, 1.6); g.col('#d8d2c4').rm(0.8, 0); for (const z of [-1.62, 1.62]) g.box(0.2, 3.1, z, 3.0, 0.07, 0.07); g.box(1.66, 3.1, 0, 0.07, 0.07, 3.3);
      for (const [a, b] of [[1.66, -1.62], [1.66, 1.62], [1.66, 0]]) g.box(a, 2.34, b, 0.07, 0.8, 0.07);
      g.push().tr(-2.86, 1.12, 0).rz(0.742).box(0, -0.05, 0, 3.3, 0.1, 1.1).pop(); g.col('#d83a2a').box(0.6, 4.48, 0, 0.6, 0.26, 0.1);
      W.twr = inst(keep(g.build()), 4, 'la-beach-tower', hi);
      W.cu = ['#d8402e', '#2e6ad8', '#f0c030', '#2aa878', '#e8762a', '#d84a8a', '#3ab0c8'].map(c => new T.Color(c).convertSRGBToLinear()); W.cs = ['#c99872', '#a8744f', '#e0b890', '#8a5a3c'].map(c => new T.Color(c).convertSRGBToLinear()); W.rs = hi ? 300 : lo ? 140 : 210; }
  }
  function wildTick(cam) {
    const W = NR.wild, cx = cam.position.x, cz = cam.position.z, agl = cam.position.y - ground(cx, cz), M = _N.M, P = _N.P, Q = _N.Q, S = _N.S;
    // the photographed shrubs are pale, and the film curve spreads the dark end: a step down with the light, or they glow at dusk and by night
    if (W.cardM) { const p = R.preset, k = p === 'night' ? 0.6 : p === 'dusk' || p === 'dawn' ? 0.74 : p === 'golden' ? 0.92 : 1; W.dk = W.dk === undefined ? k : W.dk + (k - W.dk) * 0.04; W.cardM.color.setScalar(W.dk); }
    // the brush: dealt again every 9 m of travel; a bush grows in over the outer fifth of the ring
    const q = R.q, Rb = q === 'high' ? 135 : q === 'low' ? 60 : 95, onB = agl < 170 && cz < -1180 + Rb && cz > -3480 - Rb, cards = onB && W.cardsOK && q !== 'low' && agl < 26;
    if (onB !== W.onB || cards !== W.cards) { W.onB = onB; W.cards = cards; W.bush.visible = onB && !cards; if (W.card) for (const im of W.card) im.visible = cards; W.bx = 1e9; }
    if (onB && ((cx - W.bx) * (cx - W.bx) + (cz - W.bz) * (cz - W.bz) > 81 || WILD.cv !== WILD.ver)) {
      if (WILD.cv !== WILD.ver) { WILD.cells.clear(); WILD.cv = WILD.ver; } W.bx = cx; W.bz = cz;
      const im = W.bush, cap = Math.min(im.instanceMatrix.count, q === 'high' ? 560 : q === 'low' ? 110 : 280), i0 = Math.floor((cx - Rb) / 6.5), i1 = Math.floor((cx + Rb) / 6.5), j0 = Math.floor((cz - Rb) / 6.5), j1 = Math.floor((cz + Rb) / 6.5), cn = [0, 0, 0, 0, 0, 0]; let n = 0, tot = 0;
      for (let pass = 0, Re = Rb; pass < 2; pass++) { n = 0; tot = 0; cn.fill(0);   // more than the meshes hold: once more with the ring pulled in
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = bushCell(i, j); if (!c) continue; const d = Math.sqrt((c[0] - cx) * (c[0] - cx) + (c[2] - cz) * (c[2] - cz)); if (d >= Re) continue; tot++; if (n >= cap) continue;
          const g = sstep(Re, Re * 0.8, d);
          if (cards) { const mix = c[6] === 1 ? KMIX[0] : KMIX[1]; let k = 0; while (k < 5 && c[7] > mix[k]) k++; const kd = KIND[k], cm = W.card[k]; if (cn[k] >= cm.instanceMatrix.count) continue;
            const s = (0.72 + 0.62 * c[3] / 2) * g, t = 0.42 + 0.2 * c[5]; P.set(c[0], c[1] - 0.04 - c[8] * kd[0] * s * 0.36, c[2]); Q.setFromAxisAngle(_N.UP, c[4] * TAU); S.set(kd[0] * s, kd[1] * s, kd[0] * s); M.compose(P, Q, S); cm.setMatrixAt(cn[k], M);
            W.C.setRGB(t * (0.94 + 0.12 * c[4]), t, t * (0.86 + 0.14 * c[7])); cm.setColorAt(cn[k], W.C); cn[k]++; n++; continue; }
          const s = c[3] * g; P.set(c[0], c[1] - 0.1 - 0.55 * c[8], c[2]); Q.setFromAxisAngle(_N.UP, c[4] * TAU); S.set(s, s * (0.75 + 0.5 * c[5]), s); M.compose(P, Q, S); im.setMatrixAt(n, M);
          W.C.copy(W.cb[(c[5] * 7.99) | 0]).multiplyScalar(0.8 + 0.4 * c[4]); im.setColorAt(n, W.C); n++; }
        if (tot <= cap) break; Re = Rb * Math.sqrt(cap / tot) * 0.98; }
      if (cards) W.card.forEach((cm, k) => { cm.count = cn[k]; cm.instanceMatrix.needsUpdate = true; if (cm.instanceColor) cm.instanceColor.needsUpdate = true; });
      else { im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } }
    // the beach
    const B = L.beach, Rs = W.rs, onS = !!B && agl < 240 && (cx < -2650 || cz > 2900);
    if (onS !== W.onS) { W.onS = onS; for (const im of [W.um0, W.um1, W.tow, W.sun, W.twr]) if (im) im.visible = onS; W.sx = 1e9; }
    if (onS && (cx - W.sx) * (cx - W.sx) + (cz - W.sz) * (cz - W.sz) > 400) { W.sx = cx; W.sz = cz;
      const near = (list, R0, cap) => { const out = []; for (const it of list) { const d2 = (it[0] - cx) * (it[0] - cx) + (it[2] - cz) * (it[2] - cz); if (d2 < R0 * R0) out.push([d2, it]); } out.sort((a, b) => a[0] - b[0]); out.length = Math.min(out.length, cap); return out; };
      const fill = (im, list, fn) => { list.forEach((e, i) => fn(e[1], i)); im.count = list.length; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
      const E = _N.E || (_N.E = new TH.Euler()), one = (im, it, i, sy) => { P.set(it[0], it[1], it[2]); Q.setFromAxisAngle(_N.UP, it[3]); S.set(1, sy || 1, 1); M.compose(P, Q, S); im.setMatrixAt(i, M); };
      const um = near(B.umb, Rs, W.um0.instanceMatrix.count); for (const im of [W.um0, W.um1]) fill(im, um, (it, i) => { P.set(it[0], it[1], it[2]); E.set(it[5], it[3], it[6], 'YXZ'); Q.setFromEuler(E); S.set(1, 1, 1); M.compose(P, Q, S); im.setMatrixAt(i, M); if (im === W.um1) im.setColorAt(i, W.cu[it[4]]); });
      fill(W.tow, near(B.tow, Rs * 0.7, W.tow.instanceMatrix.count), (it, i) => { one(W.tow, it, i); W.tow.setColorAt(i, W.cu[it[4]]); });
      if (W.sun) fill(W.sun, near(B.sun, Rs * 0.45, W.sun.instanceMatrix.count), (it, i) => { one(W.sun, it, i); W.sun.setColorAt(i, W.cs[it[4]]); });
      fill(W.twr, near(B.twr, 700, W.twr.instanceMatrix.count), (it, i) => one(W.twr, it, i)); }
  }
  function buildNear() {
    const K = kit(), T = TH, Q = qs(); if (!K || !K.scatter) return; Object.assign(_N, { M: new T.Matrix4(), P: new T.Vector3(), Q: new T.Quaternion(), S: new T.Vector3(), UP: new T.Vector3(0, 1, 0) });
    const k = R.q === 'high' ? 1 : R.q === 'med' ? 0.6 : 0.35;
    NR.lamp = capScatter('lamp', { h: 8.2, arm: 1.6, pool: false }, Math.round(90 * k)); NR.led = capScatter('lamp', { h: 9.6, arm: 2.2, led: true, pool: false }, Math.round(70 * k));
    NR.palm = capScatter('palm', R.q === 'high' ? { h: 20 } : { h: 20, lod: true }, Math.round(70 * k));
    NR.tree = capScatter('jacaranda', { lod: true }, Math.round(26 * k)); NR.treeG = capScatter('jacaranda', { lod: true, green: true }, Math.round(60 * k));   // a tree is a jacaranda when its far shape is purple
    // the same trees with photographed crowns (leaves.jpg + its matte; never on the low tier): four kinds, each its own scatter (TKIND deals
    // them). They take the puffed trees' place when both pictures have loaded; until then, and if they never do, the puffs stand
    if (R.q !== 'low' && !HLA.T.noPhoto && !HLA.T.noLeaf && K.leafSheet) { const q = R.q === 'high' ? '' : '_lo', LD = new T.TextureLoader(); let n = 0; const ok = () => { if (++n === 2) { NR.leafOK = true; NR.cx = 1e9; } };
      const tc = keep(LD.load('assets/m4/leaves' + q + '.jpg', ok)), ta = keep(LD.load('assets/m4/leaves_a' + q + '.png', ok)); tc.encoding = T.sRGBEncoding; tc.anisotropy = ta.anisotropy = 4; K.leafSheet(tc, ta);
      NR.treeC = [70, 70, 60, 44].map((cap, kind) => capScatter('jacaranda', { lod: true, green: kind < 3, cards: R.q === 'high' ? 18 : 12, kind, shade: R.q === 'high' }, Math.round(cap * k)));
      for (const g of NR.treeC) for (const im of g.children) if (im.material === K.mat.leafCard) icol(im); }
    // the palms likewise (palms.jpg + its matte): two fan palms and two feather palms (PKIND deals them), crowns of photographs on the kit's
    // trunks. Until both pictures have loaded, and if they never do, the kit's own palm stands for all of them
    if (R.q !== 'low' && !HLA.T.noPhoto && !HLA.T.noPalm && K.palmSheet) { const q = R.q === 'high' ? '' : '_lo', LD = new T.TextureLoader(); let n = 0; const ok = () => { if (++n === 2) { NR.palmOK = true; NR.cx = 1e9; } };
      const tc = keep(LD.load('assets/m4/palms' + q + '.jpg', ok)), ta = keep(LD.load('assets/m4/palms_a' + q + '.png', ok)); tc.encoding = T.sRGBEncoding; tc.anisotropy = ta.anisotropy = 4; K.palmSheet(tc, ta);
      NR.palmC = [[40, 0, 0], [40, 0, 1], [22, 1, 0], [22, 1, 1]].map(([cap, date, seed]) => capScatter(date ? 'palmDate' : 'palm', { h: 20, lod: R.q !== 'high', cards: 1, seed, shade: R.q === 'high' }, Math.round(cap * k)));
      for (const g of NR.palmC) for (const im of g.children) if (im.material === K.mat.palmCard) icol(im); }
    NR.sigA = capScatter('signal', { state: 'green' }, Math.round(24 * k)); NR.sigB = capScatter('signal', { state: 'red' }, Math.round(24 * k));
    NR.bus = capScatter('busStop', {}, Math.round(10 * k) + 1); NR.hyd = capScatter('hydrant', {}, Math.round(30 * k));
    // people on the sidewalks (high): legs, torso, arms, head in one instanced mesh, shirts tinted per instance; they walk the arterials' sidewalks
    if (R.q === 'high') { const g = K.geo(); g.col('#2a2c34').rm(0.85, 0).box(-0.09, 0, 0, 0.14, 0.84, 0.17).box(0.09, 0, 0, 0.14, 0.84, 0.17); g.col('#ffffff').rm(0.8, 0).box(0, 0.84, 0, 0.42, 0.56, 0.24).box(-0.26, 0.86, 0, 0.1, 0.52, 0.12).box(0.26, 0.86, 0, 0.1, 0.52, 0.12);
      g.col('#8a6248').rm(0.7, 0).box(0, 1.42, 0, 0.2, 0.25, 0.22); g.col('#1e1a18').box(0, 1.6, -0.01, 0.21, 0.08, 0.23);
      const geo = keep(g.build()), im = new T.InstancedMesh(geo, paintI(), 48); im.count = 0; im.frustumCulled = false; im.castShadow = true; im.userData.rlSkip = true; im.name = 'la-near-people'; im.visible = false; icol(im); R.scene.add(im); NR.ped = im;
      for (let i = 0; i < 48; i++) NR.peds.push({ ax: 0, c: 0, off: 0, along: 0, dir: 1, v: 1 + Math.random() * 0.6, col: Math.random(), ph: Math.random() * 7, on: false }); }
    // parked cars: three light shapes (a saloon, a tall hatchback, a pickup), each a side profile pulled across the car's width with a glass cabin,
    // dark bumpers and four wheels (about 150 triangles), tinted per instance
    { const car = o => { const g = K.geo(), hw = o.w / 2, zf = o.body[o.body.length - 1][0], zr = o.body[0][0], y0 = o.body[0][1];
        g.col('#ffffff').rm(0.35, 0.4).extrude(o.body, -hw, hw);
        g.col('#10141a').rm(0.08, 0.35).extrude(o.cab, -hw + 0.09, hw - 0.09);
        const c0 = o.cab[1], c1 = o.cab[2], rx = hw - 0.13; g.col('#ffffff').rm(0.35, 0.4).quad([-rx, c0[1] + 0.012, c0[0] + 0.05], [-rx, c1[1] + 0.012, c1[0] - 0.05], [rx, c1[1] + 0.012, c1[0] - 0.05], [rx, c0[1] + 0.012, c0[0] + 0.05]);
        g.col('#121214').rm(0.6, 0.2).box(0, y0 + 0.02, zf + 0.02, o.w - 0.1, 0.2, 0.1).box(0, y0 + 0.02, zr - 0.02, o.w - 0.1, 0.2, 0.1).box(0, y0 + 0.26, zf + 0.012, o.w * 0.5, 0.13, 0.03);
        g.col('#8a1410').rm(0.4, 0); for (const s of [-1, 1]) g.box(s * (hw - 0.26), y0 + 0.3, zr - 0.012, 0.32, 0.12, 0.03);
        if (o.bed) g.col('#1b1c1f').rm(0.8, 0.2).quad([-hw + 0.12, o.bed[2], o.bed[0]], [-hw + 0.12, o.bed[2], o.bed[1]], [hw - 0.12, o.bed[2], o.bed[1]], [hw - 0.12, o.bed[2], o.bed[0]]);
        g.col('#0b0b0c').rm(0.9, 0); for (const z of o.wz) for (const s of [-1, 1]) g.push().tr(s * (hw - 0.2), o.wr, z).rz(-s * PI / 2).cyl(0, 0, 0, o.wr, o.wr, 0.24, 8, { caps: 't' }).pop();
        return keep(g.build()); };
      const KINDS = [{ w: 1.8, wr: 0.33, wz: [-1.4, 1.42], body: [[-2.25, 0.3], [-2.25, 0.8], [-1.5, 0.9], [0.8, 0.9], [2.05, 0.76], [2.25, 0.56], [2.25, 0.3]], cab: [[-1.5, 0.9], [-1.0, 1.4], [0.12, 1.42], [0.8, 0.9]] },
        { w: 1.86, wr: 0.37, wz: [-1.35, 1.38], body: [[-2.15, 0.34], [-2.15, 1.0], [0.75, 1.0], [1.95, 0.88], [2.15, 0.64], [2.15, 0.34]], cab: [[-2.12, 1.0], [-1.92, 1.64], [0.1, 1.66], [0.75, 1.0]] },
        { w: 1.9, wr: 0.4, wz: [-1.6, 1.62], bed: [-2.5, -0.55, 1.05], body: [[-2.6, 0.4], [-2.6, 1.04], [1.0, 1.04], [2.38, 0.92], [2.6, 0.68], [2.6, 0.4]], cab: [[-0.45, 1.04], [-0.38, 1.68], [0.42, 1.7], [1.0, 1.04]] }];
      NR.parkCap = Math.round(260 * k);
      NR.parks = KINDS.map((o, i) => { const im = new T.InstancedMesh(car(o), paintI(), Math.ceil(NR.parkCap * [0.58, 0.38, 0.28][i])); im.count = 0; im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true; im.userData.rlSkip = true; im.name = 'la-near-parked'; im.visible = false; R.scene.add(im); icol(im); return im; });
      NR.park = NR.parks[0]; }
    // driving cars: the kit's vehicle LOD, one InstancedMesh per kind
    NR.dk = []; for (const kd of ['sedan', 'suv', 'van']) { const v = K.vehicleLOD(kd), m = new T.InstancedMesh(v.geometry, v.material, Math.round(8 * k) + 1); m.count = 0; m.frustumCulled = false; m.castShadow = R.q === 'high'; m.userData.rlSkip = true; m.name = 'la-near-cars-' + kd; m.visible = false; icol(m); R.scene.add(m); NR.dk.push({ m, cols: v.colors }); }
    const nD = Math.round(22 * k); for (let i = 0; i < nD; i++) NR.drive.push({ ax: 0, along: 0, c: 0, lane: 0, dir: 1, v: 9 + Math.random() * 5, kind: i % 3, col: Math.random(), on: false });
    if (!HLA.T.noWild) { try { buildWild(); } catch (e) { console.error('HLA wild', e); } }
  }
  const PALC = ['#e8e8e8', '#1c1c1e', '#7a7f86', '#a01e1e', '#1e3a6a', '#c8c0b0', '#2a4a3a', '#d0a040'], PURP = 5 / 6;   // PURP: from this colour class up a tree's far shape is purple
  // a palm's kind: the fan palm (its k = 0) or the feather palm, and which of that kind's two; its own lightness, on the far shape and on the
  // photographs alike. PALM_FAR: the far fronds' colour (linear), measured against the photographed fan crowns at noon from the side; a
  // feather palm's far shape is PDATE_C of that (its fronds lie flatter and catch more sun, and its trunk is the darker one), and it stands
  // PDATE of its listed height (it is the broad one, not the tall one)
  const PKIND = p => (p.k ? 2 : 0) + (h2(p.x | 0, p.z | 0, 9) < 0.5 ? 0 : 1), palmTint = p => 0.86 + h2(p.x | 0, p.z | 0, 3) * 0.28, PALM_FAR = [0.551, 0.591, 0.269], PDATE = 0.8, PDATE_C = 0.48;
  const TKIND = t => (t.c >= PURP ? 3 : t.w ? 2 : h2(t.x | 0, t.z | 0, 9) < 0.5 ? 0 : 1);   // a tree's kind of crown: two street trees, the hills' oak, the jacaranda
  /* A TREE'S OWN COLOUR. Far off a tree is a painted shape, near by a crown of photographs (never on the low tier), and it has to be the
     same tree in both. Its kind gives the far shape a base colour (FARB, linear: measured against the photographs from the air at noon,
     crown tops, and met half way; the photographs' own tints are lakit's TINT), and the tree's own lightness and, for a green one, its own
     green (TREE_HEX by its c, squeezed half way to the greens' mean) tint the shape and the photographs alike (treeTint). */
  const TREE_HEX = ['#4c7a34', '#5a8a3a', '#6a9244', '#527a44', '#788a44', '#a280c6'], FARB = [[0.214, 0.344, 0.094], [0.214, 0.344, 0.094], [0.16, 0.282, 0.081], [0.529, 0.333, 0.797]];
  let TREE_L = null;
  function treeTint(t) {
    if (!TREE_L) { const c = TREE_HEX.map(h => { const k = new TH.Color(h).convertSRGBToLinear(); return [k.r, k.g, k.b]; }); TREE_L = { c, m: [0, 1, 2].map(i => (c[0][i] + c[1][i] + c[2][i] + c[3][i] + c[4][i]) / 5) }; }
    const ci = ((t.c || 0) * (TREE_HEX.length - 0.001)) | 0, j = 0.85 + h2(t.x | 0, t.z | 0, 3) * 0.3, c = TREE_L.c[ci], m = TREE_L.m;
    return ci === 5 ? [j, j, j] : [j * (0.5 + 0.5 * c[0] / m[0]), j * (0.5 + 0.5 * c[1] / m[1]), j * (0.5 + 0.5 * c[2] / m[2])]; }
  function nearRefresh(cx, cz, Rn) {
    const R2 = Rn * Rn, lamps = [], leds = [], palms = [], sa = [], sb = [], lp = L.lampPos;
    for (let i = 0; i < lp.length; i += 4) { const dx = lp[i] - cx, dz = lp[i + 1] - cz; if (dx * dx + dz * dz > R2) continue; (lp[i + 2] > 0.5 ? leds : lamps).push({ x: lp[i], y: ground(lp[i], lp[i + 1]), z: lp[i + 1], h: lp[i + 3] }); }
    const pk = [[], [], [], []], pcards = !!(NR.palmC && NR.palmOK), pdate = NR.palmC ? PDATE : 1;
    for (const p of L.palms) { const dx = p.x - cx, dz = p.z - cz; if (dx * dx + dz * dz > R2 || HLA.T.farPalm) continue; let c = null; if (pcards) { const t = palmTint(p); c = [t, t, t]; }
      (pcards ? pk[PKIND(p)] : palms).push({ x: p.x, y: p.y, z: p.z, h: p.s * TAU, s: (p.k ? pdate : 1) * p.h / 20, c }); }
    const trees = [], treesG = [], tk = [[], [], [], []], cards = !!(NR.treeC && NR.leafOK), RT = Math.min(Rn, R.q === 'low' ? 90 : 140);
    for (const t of L.trees) { const dx = t.x - cx, dz = t.z - cz; if (dx * dx + dz * dz > RT * RT) continue; (cards ? tk[TKIND(t)] : t.c >= PURP ? trees : treesG).push({ x: t.x, y: t.y, z: t.z, h: h2(t.x | 0, t.z | 0, 2) * TAU, s: t.h / 9, c: cards ? treeTint(t) : null }); }
    // signals at the arterial crossings
    const i0 = Math.ceil((cx - Rn - GRID.x0) / GRID.s), i1 = Math.floor((cx + Rn - GRID.x0) / GRID.s), j0 = Math.ceil((cz - Rn - GRID.z0) / GRID.s), j1 = Math.floor((cz + Rn - GRID.z0) / GRID.s);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { if (!(artX(i) || artZ(j))) continue; if (!L.hsAt(i, j) && !L.hsAt(i - 1, j)) continue; if (!L.vsAt(i, j) && !L.vsAt(i, j - 1)) continue;
      const x = GX(i), z = GZ(j), oN = ROAD(artX(i)) / 2 + 1.2, oE = ROAD(artZ(j)) / 2 + 1.2; if (reserved(x, z)) continue;
      sa.push({ x: x + oN, y: 0, z: z - oE, h: PI }, { x: x - oN, y: 0, z: z + oE, h: 0 }); sb.push({ x: x + oN, y: 0, z: z + oE, h: -PI / 2 }, { x: x - oN, y: 0, z: z - oE, h: PI / 2 }); }
    // a bus stop on every third arterial block (alternate sides), a hydrant at one corner of each crossing
    const bus = [], hyd = [];
    for (let i = i0 - 1; i <= i1; i++) for (let j = j0 - 1; j <= j1; j++) { const x = GX(i), z = GZ(j);
      if (artX(i) && L.vsAt(i, j) && h2(i, j, 41) < 0.34) { const sd = h2(i, j, 42) < 0.5 ? 1 : -1, bx = x + sd * (ROAD(1) / 2 + 1.9), bz = z + GRID.s * 0.5 + (h2(i, j, 43) - 0.5) * 30; if (!reserved(bx, bz)) bus.push({ x: bx, y: ground(bx, bz), z: bz, h: sd > 0 ? -PI / 2 : PI / 2 }); }
      if (artZ(j) && L.hsAt(i, j) && h2(i, j, 44) < 0.34) { const sd = h2(i, j, 45) < 0.5 ? 1 : -1, bz = z + sd * (ROAD(1) / 2 + 1.9), bx = x + GRID.s * 0.5 + (h2(i, j, 46) - 0.5) * 30; if (!reserved(bx, bz)) bus.push({ x: bx, y: ground(bx, bz), z: bz, h: sd > 0 ? PI : 0 }); }
      if ((L.hsAt(i, j) || L.hsAt(i - 1, j)) && (L.vsAt(i, j) || L.vsAt(i, j - 1))) { const q = h2(i, j, 47), sx = q < 0.5 ? 1 : -1, sz = (q * 4 | 0) & 1 ? 1 : -1, hx = x + sx * (ROAD(artX(i)) / 2 + 0.7), hz = z + sz * (ROAD(artZ(j)) / 2 + 3.5); if (!reserved(hx, hz)) hyd.push({ x: hx, y: ground(hx, hz), z: hz, h: q * TAU }); } }
    const byD = (a, b) => ((a.x - cx) ** 2 + (a.z - cz) ** 2) - ((b.x - cx) ** 2 + (b.z - cz) ** 2);
    for (const a of [lamps, leds, palms, sa, sb, trees, treesG, bus, hyd].concat(tk, pk)) a.sort(byD);
    fillScatter(NR.lamp, lamps); fillScatter(NR.led, leds); fillScatter(NR.palm, palms); if (NR.palmC) NR.palmC.forEach((g, i) => fillScatter(g, pk[i])); fillScatter(NR.sigA, sa); fillScatter(NR.sigB, sb); fillScatter(NR.tree, trees); fillScatter(NR.treeG, treesG); if (NR.treeC) NR.treeC.forEach((g, i) => fillScatter(g, tk[i])); fillScatter(NR.bus, bus); fillScatter(NR.hyd, hyd);
    // the far palm LOD steps aside where the real palms stand
    const T = TH, M = _N.M; restoreLOD();
    const stepAside = (list, cap, im0, key, src, only) => { const lim = Math.min(list.length, cap); if (!lim) return; const l2 = (list[lim - 1].x - cx) ** 2 + (list[lim - 1].z - cz) ** 2 + 0.01; M.makeScale(0, 0, 0);
      for (const tl of R.tiles) { const im = tl[im0], L0 = tl[src]; if (!im || !L0 || Math.abs(tl.x - cx) > TILE / 2 + Rn || Math.abs(tl.z - cz) > TILE / 2 + Rn) continue; let hit = false; const a = im.instanceMatrix.array;
        L0.forEach((p, i) => { if ((!only || only(p)) && (p.x - cx) ** 2 + (p.z - cz) ** 2 <= l2) { M.toArray(a, i * 16); hit = true; } }); if (hit) { im.instanceMatrix.needsUpdate = true; NR.dirty.push([im, tl[key]]); } } };
    stepAside(palms, NR.palm.userData.cap, 'pm', 'pm0', 'palmL'); if (pcards) NR.palmC.forEach((g, i) => stepAside(pk[i], g.userData.cap, 'pm', 'pm0', 'palmL', p => PKIND(p) === i)); stepAside(trees, NR.tree.userData.cap, 'tm', 'tm0', 'treeL', p => p.c >= PURP); stepAside(treesG, NR.treeG.userData.cap, 'tm', 'tm0', 'treeL', p => p.c < PURP);
    if (cards) NR.treeC.forEach((g, i) => stepAside(tk[i], g.userData.cap, 'tm', 'tm0', 'treeL', p => TKIND(p) === i));
    // parked cars
    if (NR.parks) { const list = []; for (const c of L.cars) { const dx = c.x - cx, dz = c.z - cz; if (dx * dx + dz * dz < R2) list.push(c); } list.sort(byD); const n = Math.min(NR.parkCap, list.length), C = new T.Color(), cnt = NR.parks.map(() => 0);
      for (let i = 0; i < n; i++) { const c = list[i], q = (c.c * 211) % 1; let kd = q < 0.5 ? 0 : q < 0.8 ? 1 : 2; for (let t = 0; t < 2 && cnt[kd] >= NR.parks[kd].instanceMatrix.count; t++) kd = (kd + 1) % 3;   // the kind is the car's own; a full mesh hands it on
        const im = NR.parks[kd], j = cnt[kd]; if (j >= im.instanceMatrix.count) continue;
        _N.P.set(c.x, 0.02, c.z); _N.Q.setFromAxisAngle(_N.UP, c.h + (c.c > 0.5 ? PI : 0)); _N.S.set(1, 1, 1); M.compose(_N.P, _N.Q, _N.S); im.setMatrixAt(j, M); C.set(PALC[(c.c * 97 | 0) % PALC.length]).convertSRGBToLinear(); im.setColorAt(j, C); cnt[kd] = j + 1; }
      NR.parks.forEach((im, i) => { im.count = cnt[i]; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }); }
  }
  // the driving cars: each runs along one grid street, in a window round the camera, and is re-dealt to another street when it leaves it
  function dealCar(d, cx, cz, Rn) {
    for (let t = 0; t < 12; t++) { const hor = Math.random() < 0.5; if (hor) { const j = Math.round((cz - GRID.z0) / GRID.s) + ((Math.random() * 5) | 0) - 2, i = Math.floor((cx - GRID.x0) / GRID.s); if (!L.hsAt(i, j)) continue; const a = artZ(j); d.ax = 0; d.c = GZ(j); d.lane = a ? (Math.random() < 0.5 ? 2.0 : 5.6) : 2.4; }
      else { const i = Math.round((cx - GRID.x0) / GRID.s) + ((Math.random() * 5) | 0) - 2, j = Math.floor((cz - GRID.z0) / GRID.s); if (!L.vsAt(i, j)) continue; const a = artX(i); d.ax = 1; d.c = GX(i); d.lane = a ? (Math.random() < 0.5 ? 2.0 : 5.6) : 2.4; }
      d.dir = Math.random() < 0.5 ? 1 : -1; d.along = (d.ax ? cz : cx) + (Math.random() - 0.5) * Rn * 1.6; d.on = true; d.col = Math.random(); return; }
    d.on = false;
  }
  function nearTick(dt, cam) {
    if (!NR.lamp) return; if (NR.wild) wildTick(cam); const Q = qs(), cx = cam.position.x, cz = cam.position.z, agl = cam.position.y - ground(cx, cz), on = agl < (R.q === 'high' ? 110 : 80) && cx > -3300 && cx < 3400 && cz > -2000 && cz < 3300;
    if (NR.bb && (cx - NR.mx) ** 2 + (cz - NR.mz) ** 2 > 120 * 120) { NR.mx = cx; NR.mz = cz; const by = [[], [], [], []], R2 = 1800 * 1800; L.billboards.forEach((b, i) => { const dx = b[0] - cx, dz = b[1] - cz, d2 = dx * dx + dz * dz; if (d2 < R2) by[i & 3].push({ x: b[0], y: ground(b[0], b[1]), z: b[1], h: b[4] || 0, d2 }); });
      by.forEach((list, a) => { list.sort((p, q) => p.d2 - q.d2); fillScatter(NR.bb[a], list); }); }
    if (R.yardSc) { const d2 = (cx - LM.yard.x) ** 2 + (cz - LM.yard.z) ** 2, cs = R.q === 'high' && d2 < 380 * 380; R.yardSc.visible = d2 < (R.q === 'high' ? 1100 : R.q === 'med' ? 650 : 370) ** 2;   // low 370 m: the stacks are ~80k tris (sky4 budget fix; 420 m let the escape's wash leg reach 351k)
      // (g10) the stacks' instances are not frustum culled one by one (~80k tris drawn whatever the view): while they cast no shadow, skip them
      // when the whole yard (a 100 m sphere round it) is out of the camera's view (the phone's wash: the yard behind the pickup / NESHER)
      if (R.yardSc.visible && !cs && _fr.f) { const ys = _fr.ys || (_fr.ys = new TH.Sphere(new TH.Vector3(LM.yard.x, ground(LM.yard.x, LM.yard.z) + 6, LM.yard.z), 100)); R.yardSc.visible = _fr.f.intersectsSphere(ys); }
      if (R.yardSc.userData.cs !== cs) { R.yardSc.userData.cs = cs; R.yardSc.traverse(o => { if (o.isMesh) o.castShadow = cs; }); } }
    // the fix round's small dressing: Sunny's lot (~7 draws) and the wash's tags + debris (1 + 2-4) are not drawn from far away
    if (R.lotSc) { const c = R.lotSc.userData.c; R.lotSc.visible = (cx - c[0]) ** 2 + (cz - c[1]) ** 2 < (R.q === 'high' ? 1000 : R.q === 'med' ? 650 : 450) ** 2; }
    if (R.washTags || R.washDeb) { const wz = clamp(cz, -1700, 400), wd2 = (cx - washX(wz)) ** 2 + (cz - wz) ** 2, wv = wd2 < (R.q === 'high' ? 1400 : R.q === 'med' ? 800 : 600) ** 2; if (R.washTags) R.washTags.visible = wv; if (R.washDeb) R.washDeb.visible = wv; }
    if (R.cont) R.cont.visible = (cx - LM.port.x) ** 2 + (cz - LM.port.z) ** 2 < (R.q === 'low' ? 1300 : R.q === 'med' ? 1800 : 2600) ** 2;
    if (R.stk) R.stk.visible = (cx - LM.port.x) ** 2 + (cz - LM.port.z) ** 2 < (R.q === 'low' ? 1500 : R.q === 'med' ? 2200 : 3000) ** 2;
    if ((R.q === 'low' || R.q === 'med') && R.fwy) { const fr = R.q === 'low' ? 1400 : 1800; for (const m of R.fwy) { const b = m.userData.bs; if (!b) continue; const d = Math.sqrt((cx - b.x) ** 2 + (cz - b.z) ** 2) - b.r; m.visible = d < fr; } }   // low: a freeway chunk's walls / piers / lamps (~5k tris each) past 1.4 km are a pixel wide (sky4 budget fix, the garage view west)
    if (on !== NR.on) { NR.on = on; for (const g of NR.groups) g.visible = on; if (NR.parks) for (const im of NR.parks) im.visible = on; if (NR.ped) NR.ped.visible = on; for (const k of NR.dk) k.m.visible = on; if (!on) { restoreLOD(); NR.cx = 1e9; } }
    if (!on) return; const Rn = Q.nearR;
    if ((cx - NR.cx) ** 2 + (cz - NR.cz) ** 2 > 35 * 35) { NR.cx = cx; NR.cz = cz; nearRefresh(cx, cz, Rn); }
    const cnt = [0, 0, 0], C = _N.C || (_N.C = new TH.Color()), M = _N.M; dt = Math.min(dt, 0.1);
    for (const d of NR.drive) { if (!d.on) dealCar(d, cx, cz, Rn); if (!d.on) continue; d.along += d.dir * d.v * dt; const rel = d.along - (d.ax ? cz : cx); if (Math.abs(rel) > Rn) { dealCar(d, cx, cz, Rn); if (!d.on) continue; }
      const x = d.ax ? d.c - d.dir * d.lane : d.along, z = d.ax ? d.along : d.c + d.dir * d.lane; if (reserved(x, z)) { d.on = false; continue; }
      const kk = NR.dk[d.kind]; if (cnt[d.kind] >= kk.m.instanceMatrix.count) continue; const h = d.ax ? (d.dir > 0 ? 0 : PI) : (d.dir > 0 ? PI / 2 : -PI / 2);
      _N.P.set(x, ground(x, z) + 0.02, z); _N.Q.setFromAxisAngle(_N.UP, h); _N.S.set(1, 1, 1); M.compose(_N.P, _N.Q, _N.S); kk.m.setMatrixAt(cnt[d.kind], M); C.set(kk.cols && kk.cols.length ? kk.cols[(d.col * kk.cols.length) | 0] : '#888888'); kk.m.setColorAt(cnt[d.kind], C); cnt[d.kind]++; }
    NR.dk.forEach((k, i) => { k.m.count = cnt[i]; k.m.instanceMatrix.needsUpdate = true; if (k.m.instanceColor) k.m.instanceColor.needsUpdate = true; });
    if (NR.ped) { let n = 0; const im = NR.ped, Rp = Math.min(Rn, 120);
      for (const p of NR.peds) { if (!p.on) dealPed(p, cx, cz, Rp); if (!p.on) continue; p.along += p.dir * p.v * dt; p.ph += dt * p.v * 5.5; if (Math.abs(p.along - (p.ax ? cz : cx)) > Rp) { dealPed(p, cx, cz, Rp); if (!p.on) continue; }
        const x = p.ax ? p.c + p.off : p.along, z = p.ax ? p.along : p.c + p.off; if (reserved(x, z)) { p.on = false; continue; }
        _N.P.set(x, ground(x, z) + Math.abs(Math.sin(p.ph)) * 0.04, z); _N.Q.setFromAxisAngle(_N.UP, p.ax ? (p.dir > 0 ? 0 : PI) : (p.dir > 0 ? PI / 2 : -PI / 2)); _N.S.set(1, 0.92 + p.col * 0.16, 1); M.compose(_N.P, _N.Q, _N.S); im.setMatrixAt(n, M);
        C.set(PEDC[(p.col * 977 | 0) % PEDC.length]); im.setColorAt(n, C); n++; }
      im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  }
  const PEDC = ['#c8402e', '#2e5a9a', '#e8e4da', '#3a3a3e', '#d8a83a', '#4a8a5a', '#8a3a7a', '#e88a5a', '#5aa8c8', '#f0f0f0'];
  // a walker on a sidewalk (arterials mostly, a quarter on local streets), in a window round the camera
  function dealPed(p, cx, cz, Rp) {
    for (let t = 0; t < 12; t++) { const hor = Math.random() < 0.5, k = ((Math.random() * 5) | 0) - 2;
      if (hor) { const j = Math.round((cz - GRID.z0) / GRID.s) + k, i = Math.floor((cx - GRID.x0) / GRID.s); if (!L.hsAt(i, j)) continue; const a = artZ(j); if (!a && Math.random() < 0.75) continue; p.ax = 0; p.c = GZ(j); p.off = (Math.random() < 0.5 ? 1 : -1) * (ROAD(a) / 2 + 1.1 + Math.random() * (ROW(a) / 2 - ROAD(a) / 2 - 2.2)); }
      else { const i = Math.round((cx - GRID.x0) / GRID.s) + k, j = Math.floor((cz - GRID.z0) / GRID.s); if (!L.vsAt(i, j)) continue; const a = artX(i); if (!a && Math.random() < 0.75) continue; p.ax = 1; p.c = GX(i); p.off = (Math.random() < 0.5 ? 1 : -1) * (ROAD(a) / 2 + 1.1 + Math.random() * (ROW(a) / 2 - ROAD(a) / 2 - 2.2)); }
      p.dir = Math.random() < 0.5 ? 1 : -1; p.along = (p.ax ? cz : cx) + (Math.random() - 0.5) * Rp * 1.6; p.on = true; p.col = Math.random(); return; }
    p.on = false;
  }

  /* ======================================================================= the far airliners (three, on long straight lines with their lights) */
  function buildAirliners() {
    const K = kit(); if (!K) return; R.planes = [];
    const g = K.geo(); const fus = []; for (let k = 0; k <= 10; k++) { const u = k / 10, zz = 22 - 44 * u, r0 = u < 0.1 ? Math.max(0.1, 2.6 * Math.sqrt(u / 0.1)) : u > 0.8 ? 2.6 * (1 - 0.75 * sstep(0.8, 1, u)) : 2.6, ring = []; for (let j = 0; j <= 8; j++) { const a = j / 8 * TAU; ring.push([Math.cos(a) * r0, Math.sin(a) * r0 + (u > 0.8 ? sstep(0.8, 1, u) * 1.5 : 0), zz]); } fus.push(ring); }
    g.col('#e8eaec').rm(0.4, 0.2).loft(fus, { cap0: true, cap1: true }); g.quad([0, -0.6, 4], [-19, 0.6, -6], [-19, 0.6, -9], [0, -0.6, -6]).quad([0, -0.6, -6], [19, 0.6, -9], [19, 0.6, -6], [0, -0.6, 4]).quad([0, -0.6, -6], [-19, 0.6, -9], [-19, 0.6, -6], [0, -0.6, 4]).quad([0, -0.6, 4], [19, 0.6, -6], [19, 0.6, -9], [0, -0.6, -6]);
    g.col('#2a4a8a').quad([0, 2, -14], [0, 10, -21], [0, 10, -18], [0, 2, -9]).quad([0, 2, -9], [0, 10, -18], [0, 10, -21], [0, 2, -14]);
    const geo = g.build(), r = rng(808);
    for (let k = 0; k < 3; k++) { const m = new TH.Mesh(geo, K.mat.paint); m.castShadow = false; m.userData.rlSkip = true; const grp = new TH.Group(); grp.add(m); grp.add(pointsOf([-19, 0.6, -7.5, ...RED, 1.6, 1, 0, 0, 19, 0.6, -7.5, ...GREEN, 1.6, 1, 0, 0, 0, -2.7, 0, ...RED, 1.8, 2, 0.3, 0, 0, 0.3, -22, ...WHITE, 1.4, 2, 0.7, 0]));
      const a = r() * TAU, y = 700 + k * 380, sp = 75 + r() * 20; grp.userData.fl = { a, y, sp, t: r() * 280, L: 14000 }; R.scene.add(grp); R.planes.push(grp); }
  }
  function airTick(dt) { if (!R.planes) return; for (const p of R.planes) { const f = p.userData.fl; f.t += dt; let s = f.t * f.sp; if (s > f.L) { f.t = 0; s = 0; f.a += 2.1; }
    const dx = Math.cos(f.a), dz = Math.sin(f.a), ox = -dz * 5200, oz = dx * 5200 - 600; p.position.set(ox + dx * (s - f.L / 2), f.y, oz + dz * (s - f.L / 2)); p.rotation.set(0, Math.atan2(dx, dz), 0);
    if (p.children[0]) p.children[0].visible = R.q !== 'low'; } }   // on low only their lights (the hull is a few pixels 5 km out: a draw each)

  /* ======================================================================= cosmetic street battles: tracers, muzzle flashes, smoke and the odd
     blast between two sides at a spot (nobody is hurt: they are seen from the air) */
  // the bible's colours: Jackals rust orange + black, Cobras neon green + black, Gardeners black + purple (torso / car paint,
  // tracer, muzzle). The torsos glow a little with the lamps (vertex emissive x lkLamp) so the sides read from the air at night.
  const SK = [], FAC = { jackal: ['#c8561e', '#ff8a3a'], cobra: ['#2ee85a', '#7dff8f'], gardener: ['#6a32b8', '#c890ff'], police: ['#2a4a9a', '#9ab8ff'] };
  const facC = k => (FAC[k] || FAC.jackal);
  function figMesh() { if (R.figs) return R.figs; const K = kit(), T = TH, g = K.geo();
    // legs and head dark (black clothes, masks), the torso and arms in the faction's colour (instance colour), a rifle held up to aim (+z)
    g.col('#2c2b2a').rm(0.85, 0).box(-0.1, 0, 0, 0.16, 0.86, 0.22).box(0.1, 0, 0, 0.16, 0.86, 0.22).col('#3a3330').box(0, 1.5, 0, 0.21, 0.24, 0.23);
    g.col('#ffffff').rm(0.7, 0, 0.32, 1).box(0, 0.86, 0, 0.5, 0.62, 0.3).box(0.2, 1.17, 0.2, 0.1, 0.1, 0.44).box(-0.06, 1.15, 0.3, 0.1, 0.1, 0.4);
    g.col('#1c1c1c').rm(0.5, 0.6).box(0.09, 1.2, 0.52, 0.07, 0.09, 0.8);
    const geo = g.build(); keep(geo); const im = new T.InstancedMesh(geo, paintI(), 96); im.count = 0; im.frustumCulled = false; im.castShadow = R.q !== 'low'; im.userData.rlSkip = true; im.name = 'la-fighters'; icol(im); R.scene.add(im); return R.figs = im; }
  // the sides' cars (faction paint), parked askew as cover: one InstancedMesh of the kit's SUV LOD (high / med; none on low)
  function skCarMesh() { if (R.skCars !== undefined && R.skCars !== null) return R.skCars; const K = kit(); if (!K || !K.vehicleLOD || R.q === 'low') return R.skCars = false;
    const v = K.vehicleLOD('suv'), im = new TH.InstancedMesh(v.geometry, v.material, 12); im.count = 0; im.frustumCulled = false; im.castShadow = R.q === 'high'; im.userData.rlSkip = true; im.name = 'la-skcars'; icol(im); R.scene.add(im); return R.skCars = im; }
  const _skE = { x: 0, y: 0, z: 0 }, SKF = { n: 1, size: 2.8, life: 0.75, speed: 1.4, dir: [0, 1, 0], spread: 0.35 }, SKG = { n: 1, size: 9, life: 0.32, speed: 0, color: [1.5, 0.5, 0.1] },
    SKS = { n: 1, size: 5, speed: 2.2, life: 4.2, dir: [0.25, 1, 0.1], spread: 0.25, color: '#4e4a46' }, SKM = { n: 1, size: 1.6, life: 0.07, speed: 0 }, SKL = { color: '#ff7a2a', power: 1.3, life: 0.4 }, SKT = { color: '#fff', speed: 260, width: 0.1 };
  function skirmTick(dt) {
    if (R.figs && !SK.length) R.figs.count = 0; if (R.skCars && !SK.length) R.skCars.count = 0;
    if (!SK.length || !R.scene) return; const K = kit(); if (!K) return; const fx = K.fx(R.scene), cam = R.H && R.H.camera;
    const fm = figMesh(), cm = skCarMesh(), M = _N.M || new TH.Matrix4(), C = new TH.Color(); let nf = 0, nc = 0, near = null, nd = 420;
    if (cam) for (const s of SK) { if (s.stopped) continue; const d = Math.hypot(cam.position.x - s.x, cam.position.z - s.z); if (d < nd) { nd = d; near = s; } }
    for (let i = SK.length - 1; i >= 0; i--) { const s = SK[i]; if (s.stopped) { SK.splice(i, 1); continue; } s.t += dt; s.acc += dt * s.n * 1.4;
      // the sides' centres (who aims at whom)
      const cx = [0, 0], cz = [0, 0], cn = [0, 0]; for (const F of s.f) { cx[F.side] += F.x; cz[F.side] += F.z; cn[F.side]++; } for (let k = 0; k < 2; k++) if (cn[k]) { cx[k] /= cn[k]; cz[k] /= cn[k]; }
      // shots: from a fighter who is up and aiming, at someone on the other side; tracers and muzzle flashes in the side's colours
      while (s.acc > 1) { s.acc -= 1; const up = s.f.filter(q => q.m === 'aim'); if (!up.length) break; const A = up[(Math.random() * up.length) | 0], Bs = s.f.filter(q => q.side !== A.side); if (!Bs.length) break; const B = Bs[(Math.random() * Bs.length) | 0];
        const ca = Math.sin(A.h), cb = Math.cos(A.h), y0 = ground(A.x, A.z) + 1.25, y1 = ground(B.x, B.z) + 0.6 + Math.random() * 1.2, mx = A.x + ca * 0.95, mz = A.z + cb * 0.95;
        SKT.color = facC(A.side ? s.b : s.a)[1]; fx.tracer(mx, y0, mz, B.x + (Math.random() - 0.5) * 4, y1, B.z + (Math.random() - 0.5) * 4, SKT); A.kick = 0.08;
        fx.burst('flash', mx, y0, mz, SKM); if (s === near && Math.random() < 0.12) fx.flash(mx, y0, mz, { color: '#ffcf7a', power: 0.5, life: 0.05 }); }
      // the burning wreck: fire over the hull, an orange glow that flickers (+ a real light pulse at the war nearest the camera), lighter smoke drifting off
      const gy = ground(s.x, s.z); s.fire -= dt; if (s.fire <= 0) { s.fire = 0.085; fx.burst('fire', s.x + (Math.random() - 0.5) * 2.2, gy + 1.2 + Math.random() * 0.6, s.z + (Math.random() - 0.5) * 1.4, SKF); }
      s.glow -= dt; if (s.glow <= 0) { s.glow = 0.12 + Math.random() * 0.08; SKG.size = 6.5 + Math.random() * 2.5; fx.burst('flash', s.x, gy + 1.6, s.z, SKG); if (s === near && R.q !== 'low' && Math.random() < 0.6) fx.flash(s.x, gy + 2.5, s.z, SKL); }
      s.smoke -= dt; if (s.smoke <= 0) { s.smoke = 0.6; fx.burst('smoke', s.x + (Math.random() - 0.5) * 3, gy + 3.5, s.z + (Math.random() - 0.5) * 3, SKS); }
      s.boom -= dt; if (s.boom <= 0) { s.boom = 9 + Math.random() * 10; const F = s.f[(Math.random() * s.f.length) | 0]; fx.explosion(F.x + (Math.random() - 0.5) * 8, ground(F.x, F.z) + 0.5, F.z + (Math.random() - 0.5) * 8, { r: 3 }); }
      // the fighters: crouched in cover, up to aim and fire, or running to their other cover (and back)
      for (const F of s.f) { F.t -= dt; if (F.kick > 0) F.kick -= dt;
        if (F.m === 'run') { const tx = F.to ? F.bx : F.ax, tz = F.to ? F.bz : F.az, dx = tx - F.x, dz = tz - F.z, d = Math.hypot(dx, dz);
          if (d < 0.25) { F.m = 'cover'; F.t = 0.6 + Math.random() * 1.6; } else { const st = Math.min(d, 4.2 * dt); F.x += dx / d * st; F.z += dz / d * st; F.h = Math.atan2(dx, dz); } }
        else { const o = 1 - F.side, h = Math.atan2(cx[o] - F.x, cz[o] - F.z); F.h += Math.atan2(Math.sin(h - F.h), Math.cos(h - F.h)) * Math.min(1, dt * 6);
          if (F.m === 'cover') { if (F.t <= 0) { F.m = 'aim'; F.t = 1.6 + Math.random() * 2.8; } }
          else if (F.t <= 0) { if (Math.random() < 0.4) { F.m = 'run'; F.to = !F.to; } else { F.m = 'cover'; F.t = 0.7 + Math.random() * 1.4; } } }
        if (nf < fm.instanceMatrix.count && _N.P) { const run = F.m === 'run', cr = F.m === 'cover', bob = run ? Math.abs(Math.sin(s.t * 11 + F.ph)) * 0.12 : 0;
          _N.P.set(F.x, ground(F.x, F.z) + bob, F.z); _skEu.set(run ? 0.32 : (F.kick > 0 ? -0.06 : 0), F.h, 0, 'YXZ'); _N.Q.setFromEuler(_skEu); _N.S.set(1, cr ? 0.64 : 1, 1); M.compose(_N.P, _N.Q, _N.S); fm.setMatrixAt(nf, M); C.set(facC(F.side ? s.b : s.a)[0]); fm.setColorAt(nf, C); nf++; } }
      if (cm) for (const c of s.cars) { if (nc >= cm.instanceMatrix.count) break; _N.P.set(c.x, ground(c.x, c.z), c.z); _N.Q.setFromAxisAngle(_N.UP, c.h); _N.S.set(1, 1, 1); M.compose(_N.P, _N.Q, _N.S); cm.setMatrixAt(nc, M); C.set(facC(c.side ? s.b : s.a)[0]); cm.setColorAt(nc, C); nc++; } }
    fm.count = nf; fm.instanceMatrix.needsUpdate = true; if (fm.instanceColor) fm.instanceColor.needsUpdate = true;
    if (cm) { cm.count = nc; cm.instanceMatrix.needsUpdate = true; if (cm.instanceColor) cm.instanceColor.needsUpdate = true; }
  }
  let _skEu = null;

  /* ======================================================================= the world adapter (B4's shape) and its per-frame update */
  const _fr = { f: null, m: null, s: null };
  function update(dt, focus, cam) {
    if (!R.scene || !R.tiles) return; const Q = qs(); cam = cam || (R.H && R.H.camera); if (!cam) return;
    if (!_fr.f) { _fr.f = new TH.Frustum(); _fr.m = new TH.Matrix4(); _fr.s = new TH.Sphere(new TH.Vector3(), 520); }
    cam.updateMatrixWorld(); _fr.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.f.setFromProjectionMatrix(_fr.m);
    const cx = cam.position.x, cz = cam.position.z, hh = Math.max(0, cam.position.y - 60) * 0.6;
    for (const tl of R.tiles) { const d = hyp(tl.x - cx, tl.z - cz) - TILE * 0.7; _fr.s.center.set(tl.x, 30, tl.z); const inF = d < 320 || _fr.f.intersectsSphere(_fr.s);
      if (tl.mesh) { tl.mesh.visible = d < Q.tileR + hh; tl.mesh.castShadow = d < (R.q === 'high' ? 120 : 0); } if (tl.tm) { tl.tm.visible = inF && d < Q.treeR + hh * 0.5; tl.tm.castShadow = d < 60; } if (tl.pm) { tl.pm.visible = inF && d < Q.palmR + hh * 0.5; tl.pm.castShadow = d < 60; } }
    const pu = R.mats.points.userData.laU; pu.uPx.value = R.H.renderer.domElement.height / (2 * Math.tan((cam.fov || 60) * PI / 360));
    if (R.mats.mtn && R.scene.fog) { const u = R.mats.mtn.userData.laU; u.uFog.value.copy(R.scene.fog.color); if (R.look && R.look.sunDir) u.uSun.value.copy(R.look.sunDir); }
    trafficTick(dt, cam); nearTick(dt, cam); airTick(dt); skirmTick(dt);
    if (R.wheel) R.wheel.rotation.x += dt * 0.045;
    if (R.podLift) { const pl = R.podLift; pl.k = Math.min(1, pl.k + dt / 6); if (R.podG) R.podG.position.y = lerp(pl.y0, pl.y1, sstep(0, 1, pl.k)); }
    void focus;
  }
  function makeWorld(look) {
    const W = {
      scene: R.scene, view: { near: 1, far: 16000 }, ground, solids, ray, bounds: BOUNDS, pads: L.pads, roads: L.roads, lm: LM, look, minimap, atlas, update, H: R.H, q: R.q, la: true,
      jet: { group: R.jet, x: L.set.air.jet.x, y: 0, z: L.set.air.jet.z, h: L.set.air.jet.h,
        move(x, y, z, h, pitch, roll) { const g = R.jet; if (!g) return; g.position.set(x, y, z); g.rotation.set(-(pitch || 0), h, roll || 0, 'YXZ'); this.x = x; this.y = y; this.z = z; this.h = h;
          const j = L.set.air.jet, home = Math.abs(x - j.x) < 0.5 && Math.abs(z - j.z) < 0.5 && Math.abs(y) < 0.3 && Math.abs(h - j.h) < 0.01; for (const c of L.set.air.jetCols) c.off = !home; },
        park() { const j = L.set.air.jet; this.move(j.x, 0, j.z, j.h, 0, 0); } },
      cols: L.cols, preset: R.preset,
      dispose() {},   // the map is the mission's: only HLA.dispose() frees it
    };
    return W;
  }

  /* ======================================================================= the build: one generator, run in slices of <= 9 ms (setTimeout between) */
  function runGen(gen, budget, tick) { return new Promise((res, rej) => { const step = () => { const t0 = performance.now(); try { while (performance.now() - t0 < budget) { const r = gen.next(); if (r.done) { res(r.value); return; } if (tick) tick(r.value); } } catch (e) { rej(e); return; } setTimeout(step, 0); }; step(); }); }
  function* layoutAll() {
    if (L.built) return; newLayout();
    HG.a = new Float32Array(HG.nx * HG.nz); for (let j = 0; j < HG.nz; j++) { const z = HG.z0 + j * HG.s; for (let i = 0; i < HG.nx; i++) HG.a[j * HG.nx + i] = hillFull(HG.x0 + i * HG.s, z); if ((j & 7) === 7) yield 'hills'; }
    yield* layoutBlocks(); layoutHills(rng(77)); yield 'hills'; layoutLand(); towerCols(); layoutBridges(); layoutLamps(); layoutFwyCols(); yield 'roads'; hashCols(); layoutRoads(); layoutPads(); layoutWild(); L.built = true; yield 'roads';
  }
  function* buildAll(H, o) {
    yield* layoutAll();
    const T = TH, Q = qs(), K = kit();
    R.tex.noise = noiseTexture(); R.tex.street = streetTexture(); yield 'tex';
    yield* bakeCity(Q.city); yield* bakeLite(Q.lite);
    R.scene = new T.Scene(); R.scene.name = 'la-map'; R.scene.autoUpdate = true; R.terrain = []; R.geo = {};
    R.tex.wash = washTexture(); R.mats.ground = groundMat(); R.mats.groundW = groundMat(R.mats.ground); R.mats.build = buildMat(); R.mats.sea = seaMat(false); R.mats.washWater = seaMat(true); R.mats.points = pointMat();
    yield* buildTerrain(); yield* buildWash(); buildSea(); buildHorizon(); yield 'horizon';
    yield* buildTiles(); yield* buildFwy(); yield* buildLand(); buildPoints(); yield 'points'; buildTraffic(); buildNear(); buildAirliners(); buildMinimap(); yield 'traffic';
    if (K) { try { washDress(); } catch (e) { console.error('HLA washDress', e); } }
    if (K && K.scatter && L.set.garageProps) { try { const gp = R.q === 'high' ? L.set.garageProps : L.set.garageProps.filter(q => q.name !== 'pallets' && q.name !== 'drum' && q.name !== 'tyres'), sc = K.scatter(gp);   // below high: no small clutter (3 draws)
      sc.name = 'la-garage-lot'; sc.traverse(o => { if (o.isInstancedMesh) { o.userData.rlSkip = true; if (R.q !== 'high') o.castShadow = false; } }); R.scene.add(sc); (R.scatters || (R.scatters = [])).push(sc);
      sc.userData.c = [gp.reduce((a, q) => a + q.x, 0) / gp.length, gp.reduce((a, q) => a + q.z, 0) / gp.length]; R.lotSc = sc; } catch (e) { console.error('HLA garage lot', e); } }
    if (K && K.scatter && R.yardStacks && R.yardStacks.length) { const sc = K.scatter(R.yardStacks); sc.name = 'la-yard-stacks'; R.scene.add(sc); (R.scatters || (R.scatters = [])).push(sc); R.yardSc = sc; }
    if (K && R.containers) { const box = K.geo(); box.col('#ffffff').rm(0.7, 0.3).box(0, 0, 0, 2.44, 2.59, 12.19, { skip: 'b' }); const bg = keep(box.build()), im = new T.InstancedMesh(bg, paintI(), R.containers.length), M = new T.Matrix4(), C = new T.Color(), PAL = ['#b8402a', '#2d5f8a', '#d8a32a', '#3c7a46', '#8a8e92', '#d8d8d0'];
      R.containers.forEach((c, i) => { if (c[4]) M.makeRotationY(PI / 2).setPosition(c[0], c[1], c[2]); else M.makeTranslation(c[0], c[1], c[2]); im.setMatrixAt(i, M); C.set(PAL[c[3]]); C.multiplyScalar(0.85 + h2(i, 3, 3) * 0.25); im.setColorAt(i, C); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.userData.rlSkip = true; im.name = 'la-containers'; R.scene.add(im); R.cont = im; }
    if (K && L.set.stacks.length) buildStacks();
    if (K && L.billboards.length) { const nb = R.q === 'high' ? 26 : R.q === 'med' ? 12 : 5; NR.bb = []; for (let a = 0; a < 4; a++) { const g = capScatter('billboard', { ad: a * 2, lit: true }, nb); g.visible = true; NR.groups.splice(NR.groups.indexOf(g), 1); NR.bb.push(g); } }
    yield 'props';
    // the look
    const look = K ? K.look(R.scene, o.preset || 'dusk', { shadow: { size: 170, depth: 1600, height: 600 }, cityDir: 200, far: 16000 }) : null; R.look = look; R.preset = o.preset || 'dusk';
    if (look) look.sweep(); yield 'look';
    R.world = makeWorld(look); if (H.extraScenes && H.extraScenes.indexOf(R.scene) < 0) H.extraScenes.push(R.scene);
    // compile the programs now (behind the caller's fade)
    try { const cam = H.camera, pn = cam.near, pf = cam.far; cam.near = 1; cam.far = 16000; cam.updateProjectionMatrix(); H.renderer.compile(R.scene, cam); cam.near = pn; cam.far = pf; cam.updateProjectionMatrix(); } catch (e) { console.error('HLA compile', e); }
    return R.world;
  }

  /* ======================================================================= the module */
  const HLA = {
    LM, BOUNDS, T: { fast: false, bot: false, god: false }, active: false, phase: 'off', world: null,
    _layout: L, _R: R, ground, solids, ray, washD, footZ, coastX,
    build(H, o) {
      o = o || {}; if (!H || !H.T || !H.renderer) return Promise.reject(new Error('HLA.build needs a started Heist'));
      if (R.world && R.renderer === H.renderer) { if (o.preset) HLA.setTime(o.preset, 0); if (o.q && o.q !== R.q) HLA.setQuality(o.q); if (o.onProgress) try { o.onProgress(1); } catch (e) {} return Promise.resolve(R.world); }
      if (R.building && R.renderer === H.renderer) return R.building;
      if (R.world || R.scene) HLA.dispose();
      TH = H.T; R.H = H; R.renderer = H.renderer; R.q = QS[o.q] ? o.q : (QS[H.q] ? H.q : 'high'); HLA.phase = 'building';
      let n = 0; const total = 1150, prog = () => { n++; if (o.onProgress && (n & 7) === 0) try { o.onProgress(Math.min(0.99, n / total)); } catch (e) {} };
      R.building = (async () => {
        if (window.HLAKit && HLAKit.load) await HLAKit.load(H);
        const w = await runGen(buildAll(H, o), 9, prog);
        R.building = null; HLA.world = w; HLA.active = true; HLA.phase = 'ready'; R.nSteps = n; if (o.onProgress) try { o.onProgress(1); } catch (e) {} return w;
      })().catch(e => { R.building = null; HLA.phase = 'off'; console.error('HLA.build', e); throw e; });
      return R.building;
    },
    dispose() {
      const K = kit(), H = R.H; TR.on = false; SK.length = 0;
      if (R.scene) { try { const fx = R.scene.userData.lkFx; if (fx && fx.dispose) fx.dispose(); } catch (e) {} try { if (R.look) R.look.dispose(); } catch (e) {}
        for (const sc of R.scatters || []) { try { if (sc.userData.dispose) sc.userData.dispose(); } catch (e) {} }
        R.scene.traverse(o => { if (o.geometry && K && K._geos) { const i = K._geos.indexOf(o.geometry); if (i >= 0 && !o.isInstancedMesh) { K._geos.splice(i, 1); try { o.geometry.dispose(); } catch (e) {} } } });
        if (H && H.extraScenes) { const i = H.extraScenes.indexOf(R.scene); if (i >= 0) H.extraScenes.splice(i, 1); } }
      for (const x of R.own) { if (K) for (const l of [K._geos, K._mats, K._texs]) { const i = l.indexOf(x); if (i >= 0) l.splice(i, 1); } try { x.dispose(); } catch (e) {} } if (K) for (const x of R.kitOwn || []) { for (const l of [K._geos, K._mats, K._texs]) { const i = l.indexOf(x); if (i >= 0) l.splice(i, 1); } try { x.dispose(); } catch (e) {} } for (const m of Object.values(R.mats)) { if (!m || !K || !K._mats) continue; const i = K._mats.indexOf(m); if (i >= 0) { K._mats.splice(i, 1); try { m.dispose(); } catch (e) {} } }
      if (TR.pts) TR.pts = null;
      Object.assign(R, { kitOwn: [], lotSc: null, washDeb: null, washTags: null, paintI: null, figs: null, skCars: null, wrecks: null, own: [], scene: null, tiles: [], mats: {}, tex: {}, world: null, look: null, building: null, renderer: null, tall: null, land: null, wheel: null, jet: null, planes: null, scatters: null, cont: null, stk: null, points: null, cityCanvas: null, minimap: null, ghRoof: null, ghDebris: null, pod: null, podG: null, podLift: null, terrain: [], fwy: [] });
      HLA.world = null; HLA.active = false; HLA.phase = 'off'; _fr.f = null; _M.m = null; Object.assign(NR, { cx: 1e9, cz: 1e9, mx: 1e9, mz: 1e9, bb: null, tree: null, treeC: null, leafOK: false, on: false, groups: [], lamp: null, led: null, palm: null, palmC: null, palmOK: false, sigA: null, sigB: null, park: null, parks: null, wild: null, treeG: null, dirty: [], drive: [], dk: null, bus: null, hyd: null, ped: null, peds: [] });
    },
    stop() { HLA.dispose(); },
    setTime(preset, seconds) { if (R.look) R.look.set(preset, seconds || 0); R.preset = preset; if (R.world) R.world.preset = preset; TR.density = preset === 'night' ? 0.55 : preset === 'dawn' ? 0.45 : preset === 'golden' || preset === 'dusk' ? 1.5 : 1; },
    setQuality(q) { if (!QS[q]) return; R.q = q; if (R.flags) for (const u of R.flags) u.value = u.ready && q !== 'low' ? 1 : 0; if (R.mats.ground && R.mats.ground.userData.laU) R.mats.ground.userData.laU.uNear.value = QS[q].near * 3.2; if (R.world) R.world.q = q; },
    traffic(d) { TR.density = clamp(d === undefined ? 1 : d, 0, 2); return TR.density; },
    // the greenhouse's roof blown off (open = true): the glass gone, shards on the floor, the collider off, the POD on its lift rising to the roof line
    orchidRoof(open) { const S = L.set && L.set.orchid; if (!S) return; open = !!open; S.open = open; if (S.ghRoof) S.ghRoof.off = open; if (R.ghRoof) R.ghRoof.visible = !open; if (R.ghDebris) R.ghDebris.visible = open;
      const gh = LM.greenhouse; if (R.podG) { if (open) R.podLift = { k: 0, y0: R.podG.position.y, y1: gh.y + gh.ridge * 0.62 }; else { R.podLift = null; R.podG.position.y = gh.y; } } return R.pod || null; },
    skirmish(x, z, o) { o = o || {}; const n = Math.min(16, o.n || 8), r = o.r || 30, f = [], cars = []; if (!_skEu) _skEu = new TH.Euler();
      // two sides facing each other across the spot (along x); each fighter has two covers a few metres apart along the line
      for (let i = 0; i < n; i++) { const side = i & 1, a = Math.random() * TAU, d = r * (0.25 + Math.random() * 0.45), ax = x + Math.cos(a) * d * 0.5 + (side ? r * 0.55 : -r * 0.55), az = z + Math.sin(a) * d, off = (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 5);
        const m = ['cover', 'aim', 'aim'][i % 3]; f.push({ x: ax, z: az, side, ax, az, bx: ax + (Math.random() - 0.5) * 3, bz: az + off, to: false, m, t: Math.random() * 2.5, h: side ? -PI / 2 : PI / 2, ph: Math.random() * 6, kick: 0 }); }
      for (let side = 0; side < 2; side++) cars.push({ side, x: x + (side ? r * 0.42 : -r * 0.42) + (Math.random() - 0.5) * 4, z: z + (Math.random() - 0.5) * r * 0.6, h: PI / 2 + (Math.random() - 0.5) * 0.9 + (side ? PI : 0) });
      const s = { x, z, n, r, f, cars, t: 0, acc: 0, smoke: 0, fire: 0, glow: 0, boom: 4 + Math.random() * 5, stopped: false, a: FAC[o.a] ? o.a : 'jackal', b: FAC[o.b] ? o.b : 'cobra' };
      const K = kit(); if (K && R.scene) { R.wrecks = R.wrecks || []; let w = R.wrecks.find(q => !q.userData.busy); if (!w && R.wrecks.length < 4) { w = K.prop('wreck', { kind: R.wrecks.length % 5, rust: 0.5 }); R.scene.add(w); R.wrecks.push(w); }
        if (w) { w.userData.busy = true; w.visible = true; w.position.set(x, ground(x, z), z); w.rotation.y = Math.random() * TAU; s.wreck = w; }
        try { const fx = K.fx(R.scene); fx.decal('scorch', x, ground(x, z) + 0.03, z, 0, 1, 0, 7); } catch (e) {} }
      SK.push(s); return { stop() { s.stopped = true; if (s.wreck) { s.wreck.visible = false; s.wreck.userData.busy = false; s.wreck = null; } }, get active() { return !s.stopped; } }; },
    stats() { const vis = R.tiles ? R.tiles.filter(t => t.mesh && t.mesh.visible).length : 0; return { tiles: vis, boxes: L.boxes ? L.boxes.length : 0, towers: L.towers ? L.towers.length : 0, cols: L.cols ? L.cols.length : 0, palms: L.palms ? L.palms.length : 0, trees: L.trees ? L.trees.length : 0, lamps: L.lampPos ? L.lampPos.length / 4 : 0, stacks: L.set && L.set.stacks ? L.set.stacks.length : 0, cranes: L.set && L.set.cranes ? L.set.cranes.length : 0, cars: TR.n || 0, steps: R.nSteps || 0, roads: L.roads ? L.roads.nodes.length : 0 }; },
  };
  /* ---- film: HLA.film(name, t seconds) -> one reused { pos: [x, y, z], look: [x, y, z], fov, subject, done, dur } (HFly.cam takes it as
     it is). Keyframes [x, y, z, lookX, lookY, lookZ] eased between; 'approach' also gives the jet's path down to the runway as subject. */
  const FILM = {
    approach: { dur: 22, k: [[3300, 68, -640, 2950, 50, -380], [2880, 40, 120, 2950, 22, 200], [2880, 12, 480, 2950, 3, 520], [2905, 9, 860, 2950, 4, 700]] },
    downtown: { dur: 12, k: [[-260, 180, 260, 100, 140, -100], [60, 150, 230, 140, 170, -120], [330, 190, -40, 40, 150, -150]] },
    hills:    { dur: 12, k: [[-300, 520, -1500, -100, 380, -2850], [-560, 460, -2000, -700, 320, -2560], [-900, 420, -2300, -700, 330, -2560]] },
    port:     { dur: 12, k: [[-200, 160, 2600, 420, 20, 3200], [300, 90, 2860, 420, 16, 3200], [620, 60, 3050, 420, 18, 3200]] },
    coast:    { dur: 12, k: [[-2400, 220, 1200, -3150, 10, 300], [-2900, 120, 800, -3330, 30, 300], [-3000, 60, 500, -3330, 34, 300]] },
    wash:     { dur: 12, k: [[900, 120, -1400, 760, 0, -300], [820, 60, -700, 720, 0, 200], [760, 40, 0, 700, 0, 500]] },
  };
  const _film = { pos: [0, 0, 0], look: [0, 0, 0], fov: 50, subject: null, done: false, dur: 0, name: '' }, _subj = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
  // the jet on approach: 3 degrees down the glide slope from the north onto the runway's threshold, flare, touchdown at 14 s, roll-out to 22 s
  function jetPath(t) { const rx = LM.runwayX, zT = 430, v0 = 72; let z, y, p = 0.05;
    if (t < 14) { z = zT - v0 * (14 - t); y = Math.max(0, (zT - z) * Math.tan(3 * PI / 180)); if (t > 12) { const f = (t - 12) / 2; y *= 1 - 0.5 * f; p = 0.05 + 0.08 * f; } }
    else { const tt = Math.min(t - 14, 8), a = (v0 - 14) / 8; z = zT + v0 * tt - 0.5 * a * tt * tt; y = 0; p = Math.max(0, 0.13 - tt * 0.05); }
    _subj.x = rx; _subj.y = y + (y > 0 ? 0 : 0); _subj.z = z; _subj.h = 0; _subj.pitch = p; _subj.roll = 0; return _subj; }
  function film(name, t) {
    const F = FILM[name] || FILM.approach, P = F.k, n = P.length - 1; t = Math.max(0, t || 0); const u = clamp(t / F.dur, 0, 1) * n, i = Math.min(n - 1, Math.floor(u)), f = sstep(0, 1, u - i), a = P[i], b = P[i + 1];
    const o = _film; o.name = name; o.dur = F.dur; o.done = t >= F.dur; o.fov = name === 'port' ? 42 : name === 'approach' ? 38 : 50;
    o.pos[0] = lerp(a[0], b[0], f); o.pos[1] = lerp(a[1], b[1], f); o.pos[2] = lerp(a[2], b[2], f); o.look[0] = lerp(a[3], b[3], f); o.look[1] = lerp(a[4], b[4], f); o.look[2] = lerp(a[5], b[5], f);
    o.subject = null;
    if (name === 'approach') { const s = jetPath(t); o.subject = s; o.look[0] = s.x; o.look[1] = s.y + 3; o.look[2] = s.z; }
    const g = ground(o.pos[0], o.pos[2]); if (o.pos[1] < g + 4) o.pos[1] = g + 4; return o;
  }
  HLA.film = film; HLA.films = Object.keys(FILM); HLA.jetPath = jetPath;
  /* ---- backdrop: HLA.backdrop(scene, { from, preset, size, y }) -> the map captured as a cube texture (HalfFloat, linear) from a landmark
     (a key of HLA.LM, or [x, y, z]) and set as scene.background when a scene is given. One capture is kept (the last); dispose() frees it. */
  HLA.backdrop = function (scene, o) {
    if (!R.scene || !R.H) return null; o = o || EMPTY; const T = TH, r = R.H.renderer, size = o.size || 512;
    let p = o.from || 'tower'; if (typeof p === 'string') { const m = LM[p] || LM.tower; const x = m.x !== undefined ? m.x : m[0][0], z = m.z !== undefined ? m.z : m[0][1]; p = [x, (m.padY || m.y || m.deckY || ground(x, z)) + (o.y === undefined ? 12 : o.y), z]; }
    const prev = R.preset; if (o.preset && o.preset !== R.preset) HLA.setTime(o.preset, 0);
    if (R.bdRT) { const i = R.own.indexOf(R.bdRT); if (i >= 0) R.own.splice(i, 1); R.bdRT.dispose(); R.bdRT = null; }
    const rt = new T.WebGLCubeRenderTarget(size, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); const cc = new T.CubeCamera(1, 16000, rt);
    cc.position.set(p[0], p[1], p[2]); R.scene.add(cc); const tm = r.toneMapping, oe = r.outputEncoding, cam = R.H.camera;
    try { const sv = cam.position.clone(); cam.position.copy(cc.position); cam.updateMatrixWorld(); if (R.look) R.look.update(0, cam); update(0, null, cam); cam.position.copy(sv); cam.updateMatrixWorld();
      r.toneMapping = T.NoToneMapping; r.outputEncoding = T.LinearEncoding; cc.update(r, R.scene); } catch (e) { console.error('HLA.backdrop', e); }
    r.toneMapping = tm; r.outputEncoding = oe; R.scene.remove(cc); if (o.preset && prev && prev !== o.preset) HLA.setTime(prev, 0);
    R.bdRT = rt; R.own.push(rt); if (scene) scene.background = rt.texture; return rt.texture;
  };
  HLA.keepOut = keepOut; HLA.minimap = minimap; HLA.atlas = atlas; HLA.update = update; HLA.washX = washX; HLA.fwyNear = fwyNear;

  window.HLA = HLA;
})();
