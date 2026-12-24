/* HLAKit — the shared look, materials, props, vehicles, effects and the subtitle line of chapter 3, mission 4
   "LOS ANGELES" (section B1 of LA_SPEC.md). Every LA scene (HGun arenas, HFly / HRide on the HLA map, the story films)
   is built on it, so they all feel like one place. Everything here is invented (ads, tags, lines, liveries).
   Nothing in this file runs until it is called; it never touches the home city (HWorld) or localStorage.

   LOAD
   HLAKit.load(H) -> Promise        textures (assets/m3 + procedural canvases); idempotent PER RENDERER: a new Heist.start
                                    makes a new WebGL renderer, so everything GPU-derived is rebuilt when H.renderer differs.
                                    Never rejects. Calls HVilla.kit.setup(H) when HVilla is loaded. Safe to call every open().
   HLAKit.stop()                    frees every texture / geometry / material / env the kit made, removes its DOM. Idempotent,
                                    safe after Heist.stop() has disposed the renderer. HLAKit.setQuality(q) lowers caps in place.

   LOOK   presets 'dawn' 'morning' 'noon' 'golden' 'dusk' 'night' (HLAKit.PRESETS, sun table of the spec in HLAKit.SUN)
   const look = HLAKit.look(scene, preset, opts)
       opts { shadow: { size = 60 (half extent, m), depth = 500, height = 30 }, alt = 0 (altitude of the scene's y = 0 above
              the basin, for the haze layer), sky = true, fog = true, env = true, cityDir = bearing of the night glow (deg),
              far = camera far the sky must stay inside (default: it follows camera.far) }
       look.interior = { exposure, grade, bloomTh }   copy into H.interior every frame (they move during set())
       look.update(dt, camera)      once per frame by whoever owns H.interior (it also does the shadow follow)
       look.follow(camera, focus?)  the shadow follow alone (update calls it); focus = a Vector3 to centre the map on
       look.set(preset, seconds)    ease to another preset (0 = cut). look.preset / look.to / look.k tell where it is
       look.shadow({ size, depth, height })   change the shadow range in place (on foot ~60, flying ~300)
       look.sweep()                 tag new materials of the scene for the aerial perspective NOW (update does it every
                                    0.25 s); call it after building, before renderer.compile(scene, camera)
       look.sunDir (Vector3, toward the light), look.sun (the DirectionalLight), look.hemi, look.fill, look.env, look.sky,
       look.lamp (0..1: how much the street lamps / windows are on), look.dispose() (frees the look's own sky, glare and
       env-bake geometry + shader materials at once: open / close cycles of a scene do not grow renderer.info.memory)
   Looks are counted: renderer.shadowMap goes on with the first (never on low) and back with the last; the first look
   enables HReal's 'interior' preset when HReal is loaded and off, the last one puts the previous state back.

   HLAKit.backdrop(scene, { from: 'east' | 'downtown' | 'hills' | 'port' | [mapX, mapZ], height = 0, radius = 2400,
                            inner = 150, blocks, palms }) -> Group (added to the scene)
       the basin around that viewpoint, laid out in map metres from the landmark table (HLAKit.LANDMARKS, HLAKit.VIEWS;
       north = -z) and squashed radially into `radius`, so every direction and the horizon are true: the city floor out to
       26 km with its street grid (lit at night) and the sea west and south, the hills ridge with the ORCHID HILLS sign,
       the observatory and the estate, the far mountains, the downtown towers (lit windows), a second cluster, the port
       cranes, the pier wheel, sprawl blocks beyond `inner` metres and (height < 90) LOD palms. height = the scene's
       y = 0 above the basin floor. It follows the ACTIVE look by itself (opts.preset is accepted and ignored).
       THE CAMERA'S far MUST REACH obj.userData.far (= radius * 1.02). obj.userData.dispose().

   SHADERS
   HLAKit.shader(p) -> ShaderMaterial    the only way an LA module makes one: appends tonemapping + encodings; an OPAQUE
       material also writes view depth into alpha (p.depthA: false = leave alpha, a number = that constant, e.g. 1 for a
       sky). p.fog: true adds the kit's aerial perspective: the shader must include the four three.js fog chunks
       (fog_pars_vertex, fog_vertex after a `vec4 mvPosition`, fog_pars_fragment, fog_fragment).
   HLAKit.U                              shared uniform objects for your own shaders: U.time, U.lamp, U.sunC, U.amb, U.wind
   HLAKit.casters(root)                  cast / receive flags for a subtree (the kit's props are flagged already)
   HLAKit.tex(file, o) / HLAKit.ctex(w, h, draw, o)   the kit's own texture loader / canvas texture (freed by stop())

   MATERIALS   HLAKit.mat.<name> (shared, lazy): asphalt, asphaltOld, concrete, concreteWash, kerb, stucco, brick,
       corrugated, rust, chainlink (alpha), glass, glassLit (curtain wall, windows lit by the look), glassV (vehicle
       glass), tarp, sheet, plywood, wood, bark, trunk, sand, dirt, lanePaint, decal (the sign atlas, alpha), basin (the
       far city floor), and the kit's vertex-colour PBR paint: paint (front side), paint2 (two-sided), leaf (two-sided +
       wind sway). HLAKit.material(name, { color, tile, rough }) makes a tinted / re-tiled copy (cached).
       HLAKit.graffiti(name, w, h) -> Mesh (a decal to lay 1-2 cm off a wall): 'jackals', 'cobras', 'sofa' (מלך הספה),
       'vega', 'tag1'..'tag3'. HLAKit.sign(name, w, h, { lit, always }) -> Mesh (an opaque cell of the atlas, e.g. an ad).
       HLAKit.decalTex(name) -> { texture, uv: [u0, v0, u1, v1] }; HLAKit.atlas(), HLAKit.SIGNS, HLAKit.signUV(name).
       HLAKit.neon(text, color, { size, back }) -> Mesh (emissive canvas sign, blooms, dims by day; he + en text)

   BUILDER (what the props are made with; the arenas may use it for their own static geometry)
       const g = HLAKit.geo();  g.col('#rrggbb').rm(rough, metal, emissive, lampMix)  then  box / cyl / tube / sph / loft /
       extrude / quad / tri / sign(name, a, b, c, d) under push() tr() ry() rx() rz() sc() pop();  HLAKit.mesh(g, 'paint' |
       'paint2' | 'leaf' | a material) -> Mesh (one draw call; vertex colours are linear, uv in metres).

   PROPS   HLAKit.prop(name, opts) -> Group (origin on the ground, +z = its front; userData.tris); HLAKit.PROPS lists
       the names; opts.seed picks a variant:
       palm (fan, 16-26 m: h, lod; cards: 1 = its crown as photographs, see palmSheet), palmDate (h, lod, cards), jacaranda (h, lod, green; cards: n + kind 0..3 = its crown as n
       photographed leaf clumps, once leafSheet has the pictures), hedge (len, h, color), lamp (h, arm, led,
       pool: false = no light pool, kerb: height of the kerb it stands on, so the pool lies on the road), signal (state
       'red' | 'amber' | 'green' | 'off'), pole (wires: [dx, dz] to the next pole), billboard (ad 0..7, lit), busStop,
       hydrant, dumpster (color 0..3), pallet, pallets (n), crate (s), crateMil (len), drum (color 0..4), drumX (the red
       explosive one), barrier (len, plastic), cone, fence (len, h, barbed, slats), container (color 0..5, len 6 | 12,
       open, lod), scaffold (bays, levels, net), portaloo (color), tyres (n), wreck (kind 0..4 = sedan, suv, lowrider,
       van, pickup; rust), carStack (n), foodTruck, stringLights (to: [dx, dy, dz], n), pod.
       prop('pod') -> { group, rings[4], setOpen(k), setDamage(k), setLit(on), size 2.4 } (group.userData.pod = the same;
       the origin is the centre of its base)
   HLAKit.scatter(list, parent?) -> Group   list = [{ name, x, y, z, h (heading), s (scale), opts }]: one InstancedMesh
       per part of each distinct prop + opts, so 400 palms are 2 draw calls. group.userData.dispose().

   VEHICLES   const rig = HLAKit.vehicle(kind, { color, seed, lights, damage, wreck })   kinds HLAKit.VEHICLES = sedan,
       lowrider, sport, suv, van, pickup, truck, bike. A car faces +z, its left (driver's) side is +x, the origin is on the ground
       under the middle of the wheelbase. The HModels.car rig interface:
       { kind, group (userData.rig = the rig), body, wheels[{ pivot, spin, mesh }] FL FR RL RR (bike: [front, rear], the
         front pivot hangs under the fork), dims { length, width, height, wheelBase, track, trackRear, wheelRadius },
         seats = [x, y, z] of the hip point: driver, passenger, rearL, rearR (sedan, lowrider, suv, van; the van also has
         rearM, backL, backR, backM), gunner (pickup, truck: feet on the bed / deck), rider (bike; `driver` is the same),
         parts { engine, tyreFL, tyreFR, tyreRL, tyreRR, gunner } (Object3Ds = hit zones; gunner is null on kinds
         without one; the engine and gunner boxes are invisible meshes), door { x, z } (where to stand to get in),
         setLights(on), setBrake(on), setSteer(-1..1) (> 0 = to the right; turns the front pivots / the bike's fork),
         setDamage(0..1) (soot), setColor(css), setWreck(on) (the burnt shell), burn(fx, dt, k = 1) (fire + smoke out of
         the engine bay: call it every frame while it burns), dispose(); also paint, glass, lamps, shadow, fork, tris }
       pickup AND truck: rig.gun = { yaw, pitch } and rig.muzzle (an Object3D at the barrel's / the rack's mouth).
       yaw.rotation.y = 0 aims forward (+z), positive turns to the left (+x); pitch.rotation.x > 0 tips the muzzle down.
       HLAKit.vehicleLOD(kind) -> { geometry, material, tris, colors, dims }: one merged mesh for InstancedMesh traffic;
       instance colours tint the paint only (colors = the kind's own palette).
       The lamps are additive lenses + fake pools on the road, not lights: nothing here adds a light to the scene.

   FX   const fx = HLAKit.fx(scene)   one per scene (a second call returns the same object); no call allocates
       fx.impact(mat, x, y, z, nx, ny, nz, scale = 1)      mat in HLAKit.MATS
       fx.burst(kind, x, y, z, { n, dir: [x, y, z], spread, speed, size, life, color, floor })   kinds HLAKit.KINDS
       fx.tracer(x0, y0, z0, x1, y1, z1, { color, speed = 320, width = 0.03 })
       fx.flash(x, y, z, { color, power = 1, life = 0.06 })   a pooled point light + a flash sprite
       fx.explosion(x, y, z, { r = 5, big, scorch })          scorch: true also leaves a ground decal under it
       fx.decal('hole' | 'scorch', x, y, z, nx, ny, nz, size, mat?)   decals MULTIPLY the surface under them (they take its
         light and shadow and never come out brighter than it; the aerial perspective fades them out with distance)
       fx.clear(), fx.update(dt, camera), fx.dispose(); fx.count() -> { quads, decals, tracers, lights, cap, dcap }
       Point lights: 4 high / 2 med / 0 low, made once, parked at intensity 0, never added / removed / hidden later.
       Caps (the budgets table): 3000 quads + 256 decals high, 1500 + 128 med, 600 + 64 low; the oldest are reused.

   SUBTITLES   HLAKit.say(who, text, { name, color, radio, pa, tag (own word beside the name, no chirp), bark, dur }) -> seconds until that line is over (0 for an
       empty text); HLAKit.sayClear(); HLAKit.saying() -> { who, text, left, queued } or null. who = a crew id or a key of
       HLAKit.CAST. A queue of 2: a third waiting line pushes the oldest waiting one out and the line on screen is cut
       to half a second. bark = a small line above the band, never queued. It ticks itself through an H.mods entry (game
       dt: it stops with pause; slow motion does not stretch it), class lk-sub in #lk-ui inside H.stage, band y 560-680.

   PHOTO SKIES   every look draws assets/m4/sky_<preset>.jpg (2048, _lo 1024 on low; noon uses the morning one) over its
       procedural sky when the picture has decoded (HLAKit.skyPreload() starts them from load(); never waited for): two slots
       blended with look.set(), the picture's bright side turned to the preset's sun (HLAKit.SKYPH), the horizon sunk into the
       fog's haze, stars / moon / sun disc kept on top, the env map baked from it. A missing file = the procedural sky.
       Only the pictures a look shows stay on the GPU. HLAKit.T.noSkyPhoto = true (before load) turns them off.
   TEST HOOKS   HLAKit.T = { fast } (lines 6x faster); HLAKit.stats() -> { looks, tex, texMB, geos, mats };
       HLAKit.PRESETS, HLAKit.SUN (the sun table), HLAKit.MATS, HLAKit.KINDS, HLAKit.CAST, HLAKit.PROPS, HLAKit.VEHICLES.

   DIFFERENCES FROM THE SPEC (what callers must know)
   - fx.decal takes an optional 9th argument `mat` (which bullet-hole sprite); fx.impact passes it for you.
   - fx.burst opts also take `floor` (y where shells / debris bounce once) and fx.explosion takes `scorch`.
   - look.update(dt, camera) ticks nothing of fx: call fx.update(dt, camera) as the spec says. The subtitle line needs no
     tick from anybody (H.mods).
   - The aerial perspective is a global shader-chunk patch (inert without the define LK_AP) + a sweep of the look's scene:
     built-in three.js materials get it automatically, ShaderMaterials only through HLAKit.shader({ fog: true }).
   - HLAKit.backdrop: `preset` is ignored (the backdrop follows the active look, so look.set() carries it along); it adds
     itself to the scene; it always has a floor, so a scene on it needs no ground beyond its own walkable area; the
     camera's far plane must reach obj.userData.far (2448 m by default). `from` also takes a map point [x, z].
   - HLAKit.vehicle('bike') has two wheels: wheels[0] front, wheels[1] rear; parts.tyreFL / tyreFR are the front tyre and
     tyreRL / tyreRR the rear one. seats.rearL / rearR do not exist on the pickup, the truck and the bike.
   - The truck has gun { yaw, pitch } + muzzle as well (the tube rack), not only the pickup. parts.gunner is null (not
     missing) on kinds without a gunner.
   - setSteer also turns the front wheel pivots (HModels.car only turns the steering wheel); setting pivot.rotation.y
     yourself afterwards still wins. The vehicles have no steering wheel mesh and no opening doors.
   - Added, not in the spec: setColor, setWreck, burn, door, trackRear on a rig; vehicleLOD's tris / colors / dims; the
     builder (geo / mesh), sign, atlas, signUV, material's `rough`, prop options listed above, stats, T, VIEWS, LANDMARKS. */
(function () {
  'use strict';
  Object.assign(I18N.he, {
    lk_n_yoav: 'יואב', lk_n_hadar: 'הדר', lk_n_ido: 'עידו', lk_n_nehorai: 'נהוראי', lk_n_dolev: 'דולב', lk_n_gefen: 'גפן',
    lk_radio: 'קשר', lk_pa: 'כריזה',
    lk_ad0a: 'מיץ ירוק', lk_ad0b: '19 דולר לכוס. בריאות זה לא זול.', lk_ad0c: 'GREEN GOD JUICE',
    lk_ad1a: 'התרסקתם?', lk_ad1b: 'עו״ד שמש ובניו · גם אם זו אשמתכם', lk_ad1c: '555-0199',
    lk_ad2a: 'אורכיד הילס', lk_ad2b: 'וילות על הרכס · החל מ-9 מיליון', lk_ad2c: 'ORCHID HILLS ESTATES',
    lk_ad3a: 'יוגה קרב-מגע', lk_ad3b: 'למצוא שלווה פנימית. באגרסיביות.', lk_ad3c: 'KRAV YOGA',
    lk_ad4a: '101.9 הוואדי', lk_ad4b: 'הרדיו היחיד שלא נתקע בפקק', lk_ad4c: 'THE WASH FM',
    lk_ad5a: '״זה לא בתסריט שלי״', lk_ad5b: 'סרט חדש מאת הבמאי · בקרוב', lk_ad5c: 'A DIRECTOR PICTURE',
    lk_ad6a: 'סביח טאקו', lk_ad6b: 'חציל. ביצה. טורטייה. אל תשאלו.', lk_ad6c: 'SABICH TACO',
    lk_ad7a: 'גלגל השמש', lk_ad7b: 'פסיפיק פיר · פתוח עד שנגמר החשמל', lk_ad7c: 'THE SUNWHEEL',
    lk_truck: 'סביח טאקו', lk_truck2: 'הכי טעים ממערב לירדן', lk_bus: 'קו 99 · מתישהו',
    lk_loo: 'שירותים', lk_pod: 'האורכידאה · רכוש פרטי',
  });
  Object.assign(I18N.en, {
    lk_n_yoav: 'Yoav', lk_n_hadar: 'Hadar', lk_n_ido: 'Ido', lk_n_nehorai: 'Nehorai', lk_n_dolev: 'Dolev', lk_n_gefen: 'Gefen',
    lk_radio: 'RADIO', lk_pa: 'PA',
    lk_ad0a: 'GREEN JUICE', lk_ad0b: '$19 a cup. Wellness was never cheap.', lk_ad0c: 'GREEN GOD JUICE',
    lk_ad1a: 'CRASHED?', lk_ad1b: 'Shemesh & Sons, attorneys · even if it was your fault', lk_ad1c: '555-0199',
    lk_ad2a: 'ORCHID HILLS', lk_ad2b: 'Ridge-top villas · from $9M', lk_ad2c: 'ORCHID HILLS ESTATES',
    lk_ad3a: 'KRAV YOGA', lk_ad3b: 'Find your inner calm. Aggressively.', lk_ad3c: 'KRAV YOGA',
    lk_ad4a: '101.9 THE WASH', lk_ad4b: 'The only station that is never stuck in traffic', lk_ad4c: 'THE WASH FM',
    lk_ad5a: '"THAT\'S NOT IN MY SCRIPT"', lk_ad5b: 'A new picture from the Director · soon', lk_ad5c: 'A DIRECTOR PICTURE',
    lk_ad6a: 'SABICH TACO', lk_ad6b: 'Eggplant. Egg. Tortilla. Do not ask.', lk_ad6c: 'SABICH TACO',
    lk_ad7a: 'THE SUNWHEEL', lk_ad7b: 'Pacific Pier · open until the power runs out', lk_ad7c: 'THE SUNWHEEL',
    lk_truck: 'SABICH TACO', lk_truck2: 'Best west of the Jordan', lk_bus: 'Line 99 · eventually',
    lk_loo: 'TOILET', lk_pod: 'THE ORCHID · PRIVATE PROPERTY',
  });

  /* ============================================================ small maths */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const DEG = Math.PI / 180;
  const rng = seed => { let s = (seed >>> 0) || 0x9e3779b9; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  const s2l = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const _hexC = new Map();
  // '#rrggbb' | 0xrrggbb | [r, g, b] (already linear) -> [r, g, b] linear
  function lin(c) {
    if (Array.isArray(c)) return c;
    let v = _hexC.get(c); if (v) return v;
    const n = typeof c === 'number' ? c : parseInt(String(c).replace('#', ''), 16);
    v = [s2l(((n >> 16) & 255) / 255), s2l(((n >> 8) & 255) / 255), s2l((n & 255) / 255)]; _hexC.set(c, v); return v;
  }
  const tr = k => (typeof t === 'function' ? t(k) : k);
  const lang = () => (typeof LANG !== 'undefined' ? LANG : 'he');
  // bearing (deg, the direction the light comes FROM: 0 north = -z, 90 east = +x) + elevation -> a unit vector toward it
  function dirOf(bear, elev, out) { const b = bear * DEG, e = elev * DEG, c = Math.cos(e); out[0] = Math.sin(b) * c; out[1] = Math.sin(e); out[2] = -Math.cos(b) * c; return out; }
  const angLerp = (a, b, k) => { let d = ((b - a) % 360 + 540) % 360 - 180; return a + d * k; };

  /* ============================================================ the six looks
     Colours are sRGB hex (converted once), tintS / tintA are linear multipliers of the haze colour toward / away from the
     sun. sunB / sunE = the true sun (the sky's disc); ltB / ltE = where the one directional light comes from (the sun
     while it is up, the after-glow at dusk, the moon at night). r* = HReal.INTERIOR's grade while this look is active. */
  const SUN = { dawn: [80, 6], morning: [105, 30], noon: [180, 68], golden: [262, 12], dusk: [275, -4], night: [140, 40] };
  const PRESETS = {
    dawn: { sunB: 80, sunE: 6, ltB: 80, ltE: 9, sunI: 1.7, sunC: '#ffb27c', fillI: 0.12, fillC: '#96a6cc', hemiI: 0.7, hemiS: '#bdb6b8', hemiG: '#72625a',
      zen: '#3f66a6', mid: '#93abc9', fog: '#b9aeb2', fogK: 1.15, tintS: [1.7, 1.12, 0.7], tintA: [0.74, 0.84, 1.06], aur: '#ffb070', apGlow: '#ff9a50', glowK: 0.9,
      fogD: 1 / 2300, fogH: 1 / 170, cloud: 0.5, cloudLit: '#ffc9a8', cloudDark: '#7d7f96', stars: 0.0, moonK: 0.0, disc: 1.0, hazeH: 0.14, city: 0.12, cityC: '#ffb070',
      ground: '#6c625e', lamp: 0.4, gain: 1.9, glare: 0.8, wind: 0.5, exp: 0.78, bloomTh: 1.6, grade: 0.0,
      rBloomTh: 2.4, rBloom: 0.5, rSat: 0.98, rCon: 1.05, rSh: '#d4d8ea', rHi: '#ffeedc', rLift: 0.01, rWarm: 0.25, part: '#b9aca8' },
    morning: { sunB: 105, sunE: 30, ltB: 105, ltE: 30, sunI: 2.8, sunC: '#ffe3bc', fillI: 0.2, fillC: '#a8c4ee', hemiI: 0.5, hemiS: '#bccadf', hemiG: '#7a6e5e',
      zen: '#3070c8', mid: '#8cb8e6', fog: '#d2d8dc', fogK: 2.1, tintS: [1.25, 1.1, 0.92], tintA: [0.88, 0.94, 1.05], aur: '#fff0d0', apGlow: '#ffe0b0', glowK: 0.5,
      fogD: 1 / 5200, fogH: 1 / 460, cloud: 0.4, cloudLit: '#ffffff', cloudDark: '#a9b6cc', stars: 0.0, moonK: 0.0, disc: 1.0, hazeH: 0.1, city: 0.0, cityC: '#ffb070',
      ground: '#8a8478', lamp: 0.0, gain: 3.0, glare: 0.55, wind: 0.7, exp: 0.54, bloomTh: 2.6, grade: 0.0,
      rBloomTh: 3.8, rBloom: 0.4, rSat: 1.04, rCon: 1.05, rSh: '#dfe3f2', rHi: '#fff6ea', rLift: 0.008, rWarm: 0.18, part: '#d8d2c6' },
    noon: { sunB: 180, sunE: 68, ltB: 180, ltE: 68, sunI: 3.0, sunC: '#fff5e4', fillI: 0.22, fillC: '#b4ccf2', hemiI: 0.52, hemiS: '#c2cee0', hemiG: '#857a68',
      zen: '#2d6ac8', mid: '#86b6ea', fog: '#d6d3c6', fogK: 2.2, tintS: [1.1, 1.05, 0.97], tintA: [0.93, 0.97, 1.04], aur: '#fffaf0', apGlow: '#fff0d8', glowK: 0.3,
      fogD: 1 / 4700, fogH: 1 / 520, cloud: 0.34, cloudLit: '#ffffff', cloudDark: '#b2bccc', stars: 0.0, moonK: 0.0, disc: 1.0, hazeH: 0.11, city: 0.0, cityC: '#ffb070',
      ground: '#948d7e', lamp: 0.0, gain: 3.2, glare: 0.4, wind: 0.8, exp: 0.5, bloomTh: 2.8, grade: 0.0,
      rBloomTh: 4.0, rBloom: 0.36, rSat: 1.03, rCon: 1.04, rSh: '#e2e5f4', rHi: '#fff8ee', rLift: 0.008, rWarm: 0.1, part: '#e4dfd4' },
    golden: { sunB: 262, sunE: 12, ltB: 262, ltE: 12, sunI: 3.0, sunC: '#ffb06a', fillI: 0.12, fillC: '#a4a2c4', hemiI: 0.4, hemiS: '#c9b6a4', hemiG: '#7a5a40',
      zen: '#3a5a98', mid: '#909fbc', fog: '#d8a27c', fogK: 1.7, tintS: [1.75, 1.08, 0.6], tintA: [0.7, 0.72, 1.0], aur: '#ffb262', apGlow: '#ff8a30', glowK: 1.6,
      fogD: 1 / 3900, fogH: 1 / 420, cloud: 0.46, cloudLit: '#ffc08a', cloudDark: '#74566a', stars: 0.0, moonK: 0.0, disc: 1.0, hazeH: 0.15, city: 0.05, cityC: '#ffb070',
      ground: '#7c6450', lamp: 0.12, gain: 2.3, glare: 1.0, wind: 0.6, exp: 0.62, bloomTh: 2.2, grade: 0.0,
      rBloomTh: 3.2, rBloom: 0.46, rSat: 1.02, rCon: 1.07, rSh: '#d2cce6', rHi: '#ffe8d0', rLift: 0.006, rWarm: 0.4, part: '#d0a888' },
    dusk: { sunB: 275, sunE: -4, ltB: 275, ltE: 10, sunI: 0.5, sunC: '#ffa27e', fillI: 0.1, fillC: '#7480b4', hemiI: 0.55, hemiS: '#77799a', hemiG: '#3c3034',
      zen: '#1e2650', mid: '#4c5282', fog: '#786a7c', fogK: 1.0, tintS: [2.5, 1.15, 0.55], tintA: [0.5, 0.56, 0.95], aur: '#ff7a48', apGlow: '#ff6a2c', glowK: 0.7,
      fogD: 1 / 3700, fogH: 1 / 420, cloud: 0.44, cloudLit: '#ff8a6a', cloudDark: '#2c2852', stars: 0.3, moonK: 0.5, disc: 0.0, hazeH: 0.13, city: 0.3, cityC: '#ff9a58',
      ground: '#2c2630', lamp: 0.85, gain: 1.35, glare: 0.0, wind: 0.5, exp: 1.0, bloomTh: 1.0, grade: 0.05,
      rBloomTh: 1.4, rBloom: 0.6, rSat: 1.03, rCon: 1.05, rSh: '#cfcdf0', rHi: '#ffdcc4', rLift: 0.012, rWarm: 0.2, part: '#6c5e78' },
    night: { sunB: 300, sunE: -34, ltB: 140, ltE: 40, moon: true, sunI: 0.26, sunC: '#a8baea', fillI: 0.05, fillC: '#c0a084', hemiI: 0.5, hemiS: '#3c4052', hemiG: '#2a211a',
      zen: '#05070f', mid: '#0e1328', fog: '#2e2828', fogK: 1.0, tintS: [1.0, 1.0, 1.0], tintA: [1.0, 1.0, 1.0], aur: '#000000', apGlow: '#000000', glowK: 0.0,
      fogD: 1 / 4300, fogH: 1 / 420, cloud: 0.4, cloudLit: '#3c3436', cloudDark: '#0c0c18', stars: 0.6, moonK: 1.0, disc: 0.0, hazeH: 0.12, city: 0.32, cityC: '#a67a52',
      ground: '#16110e', lamp: 1.0, gain: 1.0, glare: 0.0, wind: 0.4, exp: 1.15, bloomTh: 0.9, grade: 0.06,
      rBloomTh: 1.1, rBloom: 0.72, rSat: 1.04, rCon: 1.05, rSh: '#cfd0f2', rHi: '#ffe2cc', rLift: 0.012, rWarm: 0.05, part: '#2c2a34' },
  };
  const NUMS = ['sunB', 'sunE', 'ltB', 'ltE', 'sunI', 'fillI', 'hemiI', 'fogD', 'fogH', 'cloud', 'stars', 'moonK', 'disc', 'hazeH', 'city', 'lamp', 'gain', 'glare', 'wind', 'exp', 'bloomTh', 'grade', 'rBloomTh', 'rBloom', 'rSat', 'rCon', 'rLift', 'rWarm', 'glowK', 'fogK'];
  const COLS = ['sunC', 'fillC', 'hemiS', 'hemiG', 'zen', 'mid', 'fog', 'aur', 'apGlow', 'cloudLit', 'cloudDark', 'cityC', 'ground', 'rSh', 'rHi', 'part'];
  const RAWS = ['tintS', 'tintA'];
  const ANG = { sunB: 1, ltB: 1 };
  const PC = {}; // compiled presets: { n: {name: number}, c: {name: [r, g, b] linear} }
  function preset(name) {
    let p = PC[name]; if (p) return p;
    const src = PRESETS[name] || PRESETS.noon; p = PC[name] = { name: PRESETS[name] ? name : 'noon', moon: !!src.moon, n: {}, c: {} };
    for (const k of NUMS) p.n[k] = src[k]; for (const k of COLS) p.c[k] = lin(src[k]).slice(); for (const k of RAWS) p.c[k] = src[k].slice();
    return p;
  }

  /* ============================================================ shared uniforms
     G.* are plain typed arrays shared BY REFERENCE by every built-in material (three's UniformsUtils.clone keeps typed
     arrays as they are), U.* are { value } objects for the kit's own ShaderMaterials. The look that is being ticked writes them. */
  const G = { sunA: new Float32Array([0.6, 0.3, 0.7]), tintS: new Float32Array([1, 1, 1]), tintA: new Float32Array([1, 1, 1]), glow: new Float32Array(3), ap: new Float32Array([1 / 500, 0, 1, 0]) };
  const U = { time: { value: 0 }, lamp: { value: 0 }, gainE: { value: 1 }, sunC: { value: null }, amb: { value: null }, wind: { value: null }, part: { value: null } };
  const apU = () => ({ lkSunA: { value: G.sunA }, lkTintS: { value: G.tintS }, lkTintA: { value: G.tintA }, lkGlow: { value: G.glow }, lkAP: { value: G.ap } });
  const GLSL_HAZE = `
uniform vec3 lkSunA; uniform vec3 lkTintS; uniform vec3 lkTintA; uniform vec3 lkGlow; uniform vec4 lkAP;
vec3 lkHaze( vec3 dir, vec3 fc ) {
  float s = dot( dir, lkSunA ), sp = max( s, 0.0 ), sn = max( -s, 0.0 );
  vec3 c = fc * ( vec3( 1.0 ) + ( lkTintS - 1.0 ) * sp * sp * sp + ( lkTintA - 1.0 ) * sn * sn );
  return c + lkGlow * pow( sp, 20.0 );
}
`;
  const GLSL_AP = GLSL_HAZE + `
#if defined( USE_FOG ) && defined( FOG_EXP2 )
vec3 lkFog( vec3 col, vec3 vp ) {
  vec3 w = vp * mat3( viewMatrix );
  float d = length( w );
  vec3 dir = w / max( d, 1e-3 );
  float hf = lkAP.x, y0 = cameraPosition.y + lkAP.y, dy = w.y;
  float e0 = exp( -max( y0, -40.0 ) * hf );
  float k = abs( dy ) > 0.5 ? ( e0 - exp( -max( y0 + dy, -40.0 ) * hf ) ) / ( dy * hf ) : e0;
  float x = fogDensity * d * clamp( k, 0.0, 1.5 );
  return mix( col, lkHaze( dir, fogColor ), ( 1.0 - exp( -x * x ) ) * lkAP.z );
}
#endif
`;
  function installChunks(T) {
    const C = T.ShaderChunk;
    if (C.fog_pars_vertex.indexOf('vLkV') < 0) C.fog_pars_vertex += '\n#ifdef LK_AP\nvarying vec3 vLkV;\n#endif\n';
    if (C.fog_vertex.indexOf('vLkV') < 0) C.fog_vertex += '\n#ifdef LK_AP\nvLkV = mvPosition.xyz;\n#endif\n';
    if (C.fog_pars_fragment.indexOf('lkSunA') < 0) C.fog_pars_fragment += '\n#ifdef LK_AP\nvarying vec3 vLkV;\n' + GLSL_AP + '#endif\n';
    const wrap = src => (src.indexOf('lkFog') >= 0 ? src : '#if defined( USE_FOG ) && defined( LK_AP ) && defined( FOG_EXP2 )\ngl_FragColor.rgb = lkFog( gl_FragColor.rgb, vLkV );\n#else\n' + src + '\n#endif\n');
    C.fog_fragment = wrap(C.fog_fragment);
    if (window.HReal && HReal._orig && HReal._orig.fog_fragment) HReal._orig.fog_fragment = wrap(HReal._orig.fog_fragment); // HReal rewrites the chunk from its copy
    for (const id of ['basic', 'lambert', 'phong', 'standard', 'physical', 'toon', 'matcap', 'points', 'sprite', 'dashed']) {
      const s = T.ShaderLib[id]; if (s && s.uniforms && !s.uniforms.lkSunA) Object.assign(s.uniforms, apU());
    }
  }

  const HLAKit = {
    H: null, q: 'high', _r: null, _load: null, _texs: [], _geos: [], _mats: [], _looks: [], _envs: {}, _pm: null, _saved: null, _ap: null,
    PRESETS, SUN, U, G,
    MATS: ['concrete', 'metal', 'wood', 'glass', 'dirt', 'plant', 'body', 'water', 'sand'],
    KINDS: ['dust', 'smoke', 'fire', 'spark', 'debris', 'shell', 'glass', 'water'],
    CAST: {
      sunny: { name: { he: 'סאני', en: 'Sunny' }, color: '#ff9f43' }, tooth: { name: { he: 'שן', en: 'Tooth' }, color: '#e8702a' },
      queen: { name: { he: 'המלכה', en: 'Queen' }, color: '#5dff7a' }, director: { name: { he: 'הבמאי', en: 'The Director' }, color: '#c9a0ff' },
      head: { name: { he: 'הגנן הראשי', en: 'Head Gardener' }, color: '#b07cff' }, jackal: { name: { he: 'תן', en: 'Jackal' }, color: '#e8702a' },
      cobra: { name: { he: 'קוברה', en: 'Cobra' }, color: '#5dff7a' }, gardener: { name: { he: 'גנן', en: 'Gardener' }, color: '#b07cff' },
      dj: { name: { he: 'די-ג׳יי וואדי', en: 'DJ Wash' }, color: '#ffd23f' }, pilot: { name: { he: 'טייס', en: 'Pilot' }, color: '#9fd0ff' },
    },
    IDS: ['yoav', 'hadar', 'ido', 'nehorai', 'dolev', 'gefen'],
    ACC: { yoav: '#ffd23f', hadar: '#5cf2a8', ido: '#4da3ff', nehorai: '#ff8a5c', dolev: '#b7e36a', gefen: '#ffc94a' },
    lin, rng, clamp, lerp, sstep, dirOf,
  };
  const K = HLAKit;
  let TH = null; // THREE (set by load)
  K.T = { fast: false }; // test hooks: fast = subtitle lines 6x

  /* ============================================================ load / stop */
  const IMG = {}; // decoded images, kept across renderers
  function image(file) {
    let r = IMG[file];
    if (!r) {
      r = IMG[file] = { im: new Image(), ok: false, bad: false, cbs: [] };
      r.im.onload = () => { r.ok = true; for (const f of r.cbs) { try { f(r.im); } catch (e) { console.error(e); } } r.cbs = []; };
      r.im.onerror = () => { r.bad = true; for (const f of r.cbs) { try { f(null); } catch (e) {} } r.cbs = []; };
      r.im.src = 'assets/' + file;
    }
    return r;
  }
  const whenImg = (file, fn) => { const r = image(file); if (r.ok) fn(r.im); else if (r.bad) fn(null); else r.cbs.push(fn); };
  const M3 = ['asphalt', 'concrete', 'stucco', 'bark', 'sand', 'walnut'];

  K.load = function (H) {
    H = H || window.Heist; if (!H || !H.renderer || !H.T) return Promise.resolve(false);
    if (this._r === H.renderer && this._load) return this._load;
    if (this._r && this._r !== H.renderer) this._reset(true);     // a new renderer: everything GPU-derived is gone with the old one
    this.H = H; TH = H.T; this._r = H.renderer; this.q = H.q || 'high';
    try { this.aniso = Math.min(this.q === 'high' ? 8 : 4, H.renderer.capabilities.getMaxAnisotropy()); } catch (e) { this.aniso = 1; }
    const T = TH;
    if (!U.sunC.value) { U.sunC.value = new T.Color(1, 1, 1); U.amb.value = new T.Color(0.5, 0.5, 0.5); U.wind.value = new T.Vector2(0.7, 0.3); U.part.value = new T.Color(0.6, 0.6, 0.6); }
    try { installChunks(T); } catch (e) { console.error(e); }
    try { if (window.HVilla && HVilla.kit && HVilla.kit.setup) HVilla.kit.setup(H); } catch (e) { console.error(e); }
    const jobs = [];
    for (const n of M3) for (const p of ['tex_', 'nrm_']) jobs.push(new Promise(res => whenImg('m3/' + p + n + '.jpg', () => res(true))));
    try { this.skyPreload(); } catch (e) {} // the photographic skies decode in the background (never waited for)
    this._load = Promise.all(jobs).then(() => true, () => true);
    return this._load;
  };
  K._reset = function (lost) {
    // lost: the renderer (and every GPU object) is already disposed; otherwise dispose what we made
    for (const l of this._looks.slice()) { try { l.dispose(lost); } catch (e) {} }
    this._looks = [];
    const kill = arr => { for (const o of arr) { try { o.dispose(); } catch (e) {} } };
    kill(this._texs); kill(this._geos); kill(this._mats);
    for (const k in this._envs) { try { this._envs[k].dispose(); } catch (e) {} }
    if (this._pm) { try { this._pm.dispose(); } catch (e) {} }
    this._skyT = null;
    this._texs = []; this._geos = []; this._mats = []; this._envs = {}; this._pm = null; this._matC = {}; this._geoC = {}; this._texC = {}; this._load = null; this._r = null;
  };
  K.stop = function () {
    try { this.sayClear(); this._sayDom(false); } catch (e) {}
    const H = this.H, lost = !H || !H.renderer || H.renderer !== this._r;
    this._reset(lost);
  };
  K.setQuality = function (q) {
    if (!q || q === this.q) return; this.q = q;
    for (const l of this._looks) { try { l._quality(q); } catch (e) { console.error(e); } }
    for (const l of this._looks) { const fx = l.scene && l.scene.userData.lkFx; if (fx) fx._quality(q); }
  };
  K.stats = function () {
    let px = 0; for (const tx of this._texs) { const im = tx.image; if (im && im.width) px += im.width * im.height * (tx.generateMipmaps === false ? 1 : 1.33); }
    return { looks: this._looks.length, tex: this._texs.length, texMB: +(px * 4 / 1048576).toFixed(1), geos: this._geos.length, mats: this._mats.length };
  };

  /* ============================================================ textures + shader helper */
  K._texC = {}; K._matC = {}; K._geoC = {};
  // a texture on an assets/ image: tex('m3/tex_asphalt.jpg', { srgb, tile: metres per repeat })
  K.tex = function (file, o) {
    o = o || {}; const T = TH, r = image(file), tx = new T.Texture(r.im);
    tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.encoding = o.srgb ? T.sRGBEncoding : T.LinearEncoding; const tl = o.tile || 1; tx.repeat.set(1 / tl, 1 / tl);
    tx.anisotropy = this.aniso || 1; tx.minFilter = T.LinearMipmapLinearFilter;
    if (r.ok) tx.needsUpdate = true; else whenImg(file, im => { if (im) tx.needsUpdate = true; });
    this._texs.push(tx); return tx;
  };
  // a canvas texture: ctex(w, h, draw(ctx, w, h, img?), { srgb = true, tile, clamp, file (drawn when that image has loaded), mip })
  K.ctex = function (w, h, draw, o) {
    o = o || {}; const T = TH, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const tx = new T.CanvasTexture(cv); tx.encoding = o.srgb === false ? T.LinearEncoding : T.sRGBEncoding;
    tx.wrapS = tx.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; const tl = o.tile || 1; tx.repeat.set(1 / tl, 1 / tl);
    tx.anisotropy = this.aniso || 1; if (o.mip === false) { tx.generateMipmaps = false; tx.minFilter = T.LinearFilter; }
    const ctx = cv.getContext('2d'), run = im => { try { draw(ctx, w, h, im); tx.needsUpdate = true; } catch (e) { console.error(e); } };
    if (o.file) whenImg(o.file, run); else run(null);
    this._texs.push(tx); tx.userData = { cv, ctx }; return tx;
  };
  K.shader = function (p) {
    const T = TH, q = Object.assign({}, p), dA = q.depthA, fog = q.fog; delete q.depthA;
    let fs = q.fragmentShader, vs = q.vertexShader;
    const da = dA === false ? null : typeof dA === 'number' ? dA.toFixed(3) : (dA === true || (dA === undefined && !q.transparent)) ? 'vLkDA' : null;
    if (da === 'vLkDA') {
      const j = vs.lastIndexOf('}'); vs = 'varying float vLkDA;\n' + vs.slice(0, j) + '\nvLkDA = gl_Position.w / ( gl_Position.w + 40.0 );\n' + vs.slice(j);
      fs = 'varying float vLkDA;\n' + fs;
    }
    const i = fs.lastIndexOf('}');
    fs = fs.slice(0, i) + '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n' + (da ? 'gl_FragColor.a = ' + da + ';\n' : '') + fs.slice(i);
    if (fog) { q.defines = Object.assign({ LK_AP: '' }, q.defines); q.uniforms = Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog), q.uniforms, apU()); q.fog = true; }
    q.vertexShader = vs; q.fragmentShader = fs;
    const m = new T.ShaderMaterial(q); m.userData.lkOwn = true; m.userData.lin = true; m.userData.rlSkip = true; this._mats.push(m); return m;
  };
  // cast / receive flags for a subtree: lit meshes receive, solid ones cast (flat ground pieces and huge slabs only receive)
  K.casters = function (root) {
    if (!root) return;
    root.traverse(o => {
      if (!o.isMesh || o.userData.rlSkip && !o.userData.lkCast) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return;
      o.receiveShadow = true; if (m.transparent || o.userData.rlNoCast || o.userData.lkNoCast) return;
      const g = o.geometry; if (!g) return; if (!g.boundingBox) g.computeBoundingBox();
      const bb = g.boundingBox, h = bb.max.y - bb.min.y, w = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
      if ((h < 0.22 && w > 1.5) || (w > 140 && h < 8)) return;
      o.castShadow = true;
    });
  };

  /* ============================================================ the look: sky, sun / moon, shadow, haze, IBL */
  function noiseTex() { // a tiling 256 x 256 fbm (R: soft, G: medium, B: fine) for the clouds, the moon and the grime
    if (K._texC.noise) return K._texC.noise;
    const T = TH, N = 256, d = new Uint8Array(N * N * 4);
    const field = (seed, f0, oct) => {
      const out = new Float32Array(N * N); let amp = 1, tot = 0, f = f0;
      for (let o = 0; o < oct; o++) {
        const r = rng(seed + o * 77), g = new Float32Array(f * f); for (let i = 0; i < f * f; i++) g[i] = r();
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const fx = x / N * f, fy = y / N * f, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
          const x1 = (x0 + 1) % f, y1 = (y0 + 1) % f, a = g[y0 * f + x0], b = g[y0 * f + x1], c = g[y1 * f + x0], e = g[y1 * f + x1];
          out[y * N + x] += (a + (b - a) * sx + (c - a) * sy + (a - b - c + e) * sx * sy) * amp;
        }
        tot += amp; amp *= 0.5; f *= 2;
      }
      for (let i = 0; i < N * N; i++) out[i] /= tot; return out;
    };
    const A = field(11, 4, 6), B = field(29, 8, 5), C = field(53, 32, 3);
    for (let i = 0; i < N * N; i++) { d[i * 4] = A[i] * 255; d[i * 4 + 1] = B[i] * 255; d[i * 4 + 2] = C[i] * 255; d[i * 4 + 3] = 255; }
    const tx = new T.DataTexture(d, N, N, T.RGBAFormat); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.magFilter = T.LinearFilter; tx.minFilter = T.LinearMipmapLinearFilter; tx.generateMipmaps = true; tx.needsUpdate = true;
    K._texs.push(tx); K._texC.noise = tx; return tx;
  }
  const SKY_VS = 'varying vec3 vD;\nvoid main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); gl_Position = p.xyww; }';
  const SKY_FS = `
uniform vec3 uSun, uMoon, uZen, uMid, uFog, uAur, uCloudLit, uCloudDark, uCity, uGround, uCityDir, uSunC;
uniform vec4 uK;   // cloud cover, stars, moon, sun disc
uniform vec4 uK2;  // haze band height, city glow, gain, time
uniform float uBake;
uniform sampler2D tNoise;
uniform sampler2D tPh0, tPh1; uniform vec4 uPh, uPhG; uniform vec3 uPhT0, uPhT1; // the photographic sky (two slots, blended)
varying vec3 vD;
${GLSL_HAZE}
float lkHash( vec3 p ) { return fract( sin( dot( p, vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 ); }
void main() {
  vec3 d = normalize( vD );
  float h = d.y, hp = max( h, 0.0 );
  float cs = dot( d, uSun ), cp = max( cs, 0.0 );
  vec3 sky = mix( uMid, uZen, pow( hp, 0.55 ) );
  sky *= 1.0 + 0.3 * cs * ( 1.0 - hp );
  float up = smoothstep( -0.2, 0.06, uSun.y );
  float m1 = pow( cp, 5.0 ), m2 = pow( cp, 40.0 ), m3 = pow( cp, 600.0 );
  sky += uAur * ( m1 * 0.2 + m2 * 0.5 + m3 * 2.0 * ( 1.0 - uBake ) ) * mix( 0.3, 1.0, up );
  vec3 hz = lkHaze( d, uFog );
  sky = mix( sky, hz, exp( -hp / uK2.x ) );
  vec3 dh = normalize( vec3( d.x, 0.0, d.z ) + vec3( 0.0, 0.0, 1e-4 ) );
  sky += uCity * exp( -hp / 0.1 ) * uK2.y * ( 0.55 + 0.45 * max( dot( dh, uCityDir ), 0.0 ) );
  // clouds: one sheared fbm layer on a flat ceiling, lit from the sun's side, dissolving into the haze
  float fade = smoothstep( 0.015, 0.2, h );
  vec2 uv = d.xz / ( hp + 0.14 );
  vec2 wv = vec2( uK2.w * 0.0035, uK2.w * 0.0012 );
  vec2 su = vec2( uv.x * 0.6 + uv.y * 0.35, uv.y * 0.28 - uv.x * 0.1 );
  float n1 = texture2D( tNoise, su * 0.09 + wv ).r;
  float n2 = texture2D( tNoise, uv * 0.31 + wv * 2.0 + n1 * 0.15 ).g;
  float n3 = texture2D( tNoise, uv * 1.3 + wv * 3.0 ).b;
  float dens = n1 * 0.62 + n2 * 0.3 + n3 * 0.08;
  float cov = smoothstep( 0.74 - uK.x * 0.62, 0.9 - uK.x * 0.52, dens ) * fade * step( 0.001, uK.x );
  float thick = smoothstep( 0.0, 0.7, cov );
  vec3 cc = mix( uCloudLit, uCloudDark, thick * 0.62 * ( 1.0 - 0.6 * m1 ) );
  cc += uAur * m2 * 0.8 * ( 1.0 - thick * 0.7 ) * up;
  sky = mix( sky, mix( hz, cc, fade ), cov * 0.9 );
  // the photographic sky (assets/m4/sky_<preset>.jpg on a cylinder, the sun's side turned to the sun): it replaces the
  // gradient + clouds above, sinks into the same haze at the horizon (so the fog still matches), the stars / moon / sun
  // disc stay procedural on top; the env bake sees it too. uPh = weights of slot 0 / 1, their u offsets; uPhG = gains, haze
  float phW = uPh.x + uPh.y;
  if ( phW > 0.001 ) {
    float az = atan( d.x, -d.z ) * 0.15915494, el = asin( clamp( h, 0.0, 1.0 ) ) * 0.63661977, vv = clamp( pow( el, 0.62 ), 0.003, 0.997 ), zt = smoothstep( 0.62, 0.92, el );
    vec3 p0 = vec3( 0.0 ), p1 = vec3( 0.0 );
    if ( uPh.x > 0.0 ) { p0 = texture2D( tPh0, vec2( az + uPh.z, vv ) ).rgb; p0 = mix( p0, uPhT0, zt ); p0 = pow( p0, vec3( 2.2 ) ) * uPhG.x; }
    if ( uPh.y > 0.0 ) { p1 = texture2D( tPh1, vec2( az + uPh.w, vv ) ).rgb; p1 = mix( p1, uPhT1, zt ); p1 = pow( p1, vec3( 2.2 ) ) * uPhG.y; }
    vec3 ph = ( p0 * uPh.x + p1 * uPh.y ) / phW;
    ph = mix( ph, hz, exp( -hp / uK2.x ) * uPhG.z );
    ph += uCity * exp( -hp / 0.1 ) * uK2.y * 0.5 * ( 0.55 + 0.45 * max( dot( dh, uCityDir ), 0.0 ) );
    sky = mix( sky, ph, clamp( phW, 0.0, 1.0 ) );
  }
  // stars
  vec3 g = floor( d * 380.0 );
  float st = step( 0.9978, lkHash( g ) ) * smoothstep( 0.03, 0.3, h ) * ( 0.6 + 0.4 * sin( uK2.w * 1.7 + lkHash( g + 3.0 ) * 40.0 ) );
  sky += vec3( 0.85, 0.92, 1.0 ) * st * uK.y * 1.4 * ( 1.0 - cov ) * ( 1.0 - uBake );
  // the moon: a gibbous disc with soft maria and a halo
  float cm = dot( d, uMoon ), ma = acos( clamp( cm, -1.0, 1.0 ) ), MR = 0.021;
  float md = 1.0 - smoothstep( MR * 0.9, MR, ma );
  vec3 mx = normalize( cross( uMoon, vec3( 0.0, 1.0, 0.0 ) ) ), my = cross( mx, uMoon );
  vec2 mp = vec2( dot( d, mx ), dot( d, my ) ) / MR;
  float mz = sqrt( max( 0.0, 1.0 - dot( mp, mp ) ) );
  float ph = clamp( dot( normalize( vec3( mp, mz ) ), normalize( vec3( -0.5, 0.3, 0.8 ) ) ) * 1.7 + 0.12, 0.0, 1.0 );
  vec3 mc = vec3( 0.95, 0.93, 0.86 ) * ( 0.5 + 0.7 * texture2D( tNoise, mp * 0.19 + 0.37 ).g ) * ph;
  sky = mix( sky, mc * 1.5 + sky * 0.25, md * uK.z * ( 1.0 - cov * 0.8 ) * ( 1.0 - uBake ) );
  sky += vec3( 0.5, 0.6, 0.9 ) * ( pow( max( cm, 0.0 ), 300.0 ) * 0.22 + pow( max( cm, 0.0 ), 30.0 ) * 0.03 ) * uK.z;
  // the sun's disc (HDR: the bloom pass makes the glare), cut by the horizon and dimmed by cloud
  float ang = acos( clamp( cs, -1.0, 1.0 ) ), SR = 0.0105;
  float disc = ( 1.0 - smoothstep( SR * 0.8, SR, ang ) ) * ( 0.55 + 0.45 * sqrt( max( 0.0, 1.0 - ang * ang / ( SR * SR ) ) ) );
  sky += uSunC * disc * 30.0 * uK.w * smoothstep( -0.006, 0.02, h ) * ( 1.0 - cov * 0.9 ) * ( 1.0 - uBake );
  // below the horizon: the haze sinks into the ground colour (scenes cover it with their own ground)
  sky = mix( sky, uGround, smoothstep( 0.0, -0.22, h ) );
  sky = mix( sky, vec3( dot( sky, vec3( 0.3, 0.5, 0.2 ) ) ), uBake * 0.45 );
  gl_FragColor = vec4( sky * uK2.z, 1.0 );
}`;
  const GLARE_VS = 'uniform float uSize; varying vec2 vU;\nvoid main() { vU = uv * 2.0 - 1.0; vec4 mv = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ); mv.xy += position.xy * uSize; gl_Position = projectionMatrix * mv; }';
  const GLARE_FS = `uniform vec3 uC; uniform float uA; varying vec2 vU;
void main() { float r = length( vU ); float a = atan( vU.y, vU.x );
  float core = exp( -r * 7.0 ) * 1.6 + exp( -r * 2.6 ) * 0.22;
  float ray = pow( abs( sin( a * 3.0 + 0.4 ) ), 24.0 ) * exp( -r * 3.2 ) * 0.5 + pow( abs( sin( a * 7.0 + 1.1 ) ), 40.0 ) * exp( -r * 4.5 ) * 0.25;
  gl_FragColor = vec4( uC * ( core + ray ) * uA * ( 1.0 - smoothstep( 0.8, 1.0, r ) ), 1.0 ); }`;

  /* the photographic skies (assets/m4, generated, invented): one per preset (noon borrows the morning), a 2048 x 860 cylinder
     (1024 on low) from the horizon (v = 0) to the zenith (v = elevation^0.62: the low sky, what a flight sees, gets more of it); u = the bearing / 360 + an offset that turns the picture's bright
     side (SKYPH.u = where it is in the picture) to the preset's sun. g = gain into the sky's HDR (x 1 / exposure), top = the
     picture's top-row average (the zenith blends to it: no pinch). A missing / failed file leaves the procedural sky.
     The pictures wrap with no join: their broad light falls off from the sun to a dark point opposite it on both sides
     (morning, golden, dusk keep their deep far side) and their cloud detail is cross-faded over a narrow arc, so u / top
     here are measured from the pictures as they are now. */
  const SKYPH = {
    dawn: { f: 'sky_dawn', u: 0.88, g: 1.1, top: [0.395, 0.454, 0.587] }, morning: { f: 'sky_morning', u: 0.433, g: 1.05, top: [0.302, 0.425, 0.576] },
    noon: { f: 'sky_morning', u: 0.433, g: 1.1, top: [0.302, 0.425, 0.576] }, golden: { f: 'sky_golden', u: 0.436, g: 1.1, top: [0.432, 0.423, 0.508] },
    dusk: { f: 'sky_dusk', u: 0.433, g: 1.15, top: [0.175, 0.212, 0.329] }, night: { f: 'sky_night', u: 0.393, g: 0.56, top: [0.025, 0.033, 0.057] },
  };
  K.SKYPH = SKYPH; K._skyGen = 0;
  const skyFile = name => 'm4/' + SKYPH[name].f + (K.q === 'low' ? '_lo' : '') + '.jpg';
  function skyTex(name) { // -> { tex, ok, info } (cached per file; the texture waits for its image)
    const P = SKYPH[name]; if (!P || K.T.noSkyPhoto) return null;
    const file = skyFile(name), C = K._skyT || (K._skyT = {}); let e = C[file]; if (e) return e;
    const T = TH, r = image(file), tx = new T.Texture(r.im); e = C[file] = { tex: tx, ok: false, file };
    tx.format = T.RGBFormat; tx.wrapS = T.RepeatWrapping; tx.wrapT = T.ClampToEdgeWrapping; tx.generateMipmaps = false; tx.minFilter = T.LinearFilter; tx.magFilter = T.LinearFilter;
    whenImg(file, im => { if (!im || K._skyT !== C) return; e.ok = true; tx.needsUpdate = true; K._skyGen++; });
    K._texs.push(tx); return e;
  }
  K.skyPreload = function () { if (this.T.noSkyPhoto) return; const seen = {}; for (const n in SKYPH) { const f = skyFile(n); if (!seen[f]) { seen[f] = 1; image(f); } } };
  K.look = function (scene, presetName, opts) {
    opts = opts || {}; const T = TH, H = this.H, r = H.renderer;
    let q = this.q; const useFog = opts.fog !== false;
    const shOpt = Object.assign({ size: 60, depth: 500, height: 30 }, opts.shadow || {});
    // ---- renderer / HReal state, counted
    if (!this._looks.length) {
      const sm = r.shadowMap, S = this._saved = { en: sm.enabled, type: sm.type, auto: sm.autoUpdate, realOn: false, INT: null };
      if (window.HReal && HReal.enable) {
        try { if (!HReal.on) { HReal.enable(H, 'interior'); S.realOn = true; } } catch (e) { console.error(e); }
        try { const I = HReal.INTERIOR, g = I.grade; S.INT = { exp: I.exp, bloomTh: I.bloomTh, bloom: I.bloom, sat: g.sat, con: g.con, lift: g.lift, warm: g.warm, shC: g.shC ? g.shC.clone() : null, hiC: g.hiC ? g.hiC.clone() : null }; } catch (e) {}
        try { installChunks(T); } catch (e) {} // HReal may have just (re)written its fog chunk
      }
      if (q !== 'low') { sm.enabled = true; sm.type = T.PCFSoftShadowMap; sm.autoUpdate = true; sm.needsUpdate = true; }
      this._ap = new Map();
    }
    const realOn = () => !!(window.HReal && HReal.on);
    const L = { scene, preset: preset(presetName).name, to: null, k: 1, lamp: 0, interior: { exposure: 1, grade: 0, bloomTh: 1 }, sunDir: new T.Vector3(0, 1, 0), env: null, opts };
    const cur = { n: {}, c: {} }; let A = preset(presetName), B = A, tT = 0, tDur = 0, envK = 1, sweepT = 0, cast = q !== 'low', mult = 1, lastBox = '';
    for (const k of COLS.concat(RAWS)) cur.c[k] = [0, 0, 0];
    // ---- lights
    const sun = L.sun = new T.DirectionalLight(0xffffff, 1), hemi = L.hemi = new T.HemisphereLight(0xffffff, 0x444444, 0.5);
    const fill = L.fill = q === 'low' ? null : new T.DirectionalLight(0xffffff, 0.2);
    sun.name = 'lk-sun'; scene.add(sun); scene.add(sun.target); scene.add(hemi); if (fill) { scene.add(fill); scene.add(fill.target); }
    if (cast) { sun.castShadow = true; const s = sun.shadow, sz = q === 'high' ? 2048 : 1024; s.mapSize.set(sz, sz); s.bias = -0.0004; s.radius = 2; }
    // ---- fog
    const prevFog = scene.fog, prevEnv = scene.environment;
    if (useFog) scene.fog = new T.FogExp2(0x808080, 0.0003);
    // ---- sky
    const SU = { uSun: { value: new T.Vector3(0, 1, 0) }, uMoon: { value: new T.Vector3() }, uZen: { value: new T.Color() }, uMid: { value: new T.Color() }, uFog: { value: new T.Color() }, uAur: { value: new T.Color() },
      uCloudLit: { value: new T.Color() }, uCloudDark: { value: new T.Color() }, uCity: { value: new T.Color() }, uGround: { value: new T.Color() }, uCityDir: { value: new T.Vector3() }, uSunC: { value: new T.Color() },
      uK: { value: new T.Vector4() }, uK2: { value: new T.Vector4(0.1, 0, 1, 0) }, uBake: { value: 0 }, tNoise: { value: noiseTex() },
      tPh0: { value: null }, tPh1: { value: null }, uPh: { value: new T.Vector4() }, uPhG: { value: new T.Vector4(1, 1, 0.85, 0) }, uPhT0: { value: new T.Vector3() }, uPhT1: { value: new T.Vector3() } };
    Object.assign(SU, apU());
    // the photographic sky's two slots: s0 (what is up), s1 (what it eases to), k = the eased blend
    const ph = L._ph = { s0: skyTex(L.preset), s0n: L.preset, s1: null, s1n: null, k: 0, gen: K._skyGen };
    const phOff = n => SKYPH[n].u - PRESETS[n].sunB / 360;
    const phSlots = () => { SU.tPh0.value = ph.s0 ? ph.s0.tex : null; SU.tPh1.value = ph.s1 ? ph.s1.tex : null;
      if (ph.s0) { const t = SKYPH[ph.s0n].top; SU.uPhT0.value.set(t[0], t[1], t[2]); } if (ph.s1) { const t = SKYPH[ph.s1n].top; SU.uPhT1.value.set(t[0], t[1], t[2]); } K._skyGC(); };
    phSlots();
    { const v = [0, 0, 0]; dirOf(SUN.night[0], SUN.night[1], v); SU.uMoon.value.set(v[0], v[1], v[2]); if (opts.cityDir !== undefined) { dirOf(opts.cityDir, 0, v); SU.uCityDir.value.set(v[0], 0, v[2]).normalize(); } }
    let sky = null, glare = null, bakeScene = null, bakeU = null;
    const skyGeo = new T.IcosahedronGeometry(100, 3); this._geos.push(skyGeo);
    if (opts.sky !== false) {
      sky = L.sky = new T.Mesh(skyGeo, this.shader({ uniforms: SU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: T.BackSide, depthWrite: false, depthA: 1 }));
      sky.frustumCulled = false; sky.renderOrder = -1000; sky.name = 'lk-sky'; sky.userData.rlSkip = true; sky.matrixAutoUpdate = false; scene.add(sky);
      const gm = this.shader(Object.assign({ uniforms: { uC: { value: new T.Color() }, uA: { value: 0 }, uSize: { value: 100 } }, vertexShader: GLARE_VS, fragmentShader: GLARE_FS, depthA: false }, blendAdd(T)));
      const gg = new T.PlaneGeometry(2, 2); this._geos.push(gg);
      glare = L.glare = new T.Mesh(gg, gm); glare.frustumCulled = false; glare.renderOrder = 900; glare.userData.rlSkip = true; glare.name = 'lk-glare'; scene.add(glare);
    }
    if (opts.env !== false) {
      bakeU = Object.assign({}, SU, { uBake: { value: 1 }, uK2: { value: new T.Vector4(0.1, 0, 1, 0) } });
      bakeScene = new T.Scene(); const bm = new T.Mesh(skyGeo, this.shader({ uniforms: bakeU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: T.BackSide, depthWrite: false, depthA: false })); bm.frustumCulled = false; bakeScene.add(bm);
    }
    let envT = null; // a transient env baked mid-transition
    const bake = () => {
      if (!bakeScene || K._r !== H.renderer) return null;
      if (!K._pm) K._pm = new T.PMREMGenerator(r);
      bakeU.uK2.value.copy(SU.uK2.value); bakeU.uK2.value.z = 0.42; // the env lights at a fraction: the hemisphere + sun already carry the diffuse
      const sm = r.shadowMap.autoUpdate; let rt = null;
      try { rt = K._pm.fromScene(bakeScene, 0, 0.1, 400); } catch (e) { console.error(e); }
      r.shadowMap.autoUpdate = sm; return rt;
    };
    const setEnv = () => {
      if (!bakeScene) return;
      if (L.to === null || envK >= 1) { // settled on a preset: the cached one
        const ek = L.preset + (ph.s0 && ph.s0.ok ? '+p' : ''); let rt = K._envs[ek]; if (!rt) rt = K._envs[ek] = bake();
        if (envT) { envT.dispose(); envT = null; }
        L.env = rt ? rt.texture : null;
      } else { const rt = bake(); if (envT) envT.dispose(); envT = rt; L.env = rt ? rt.texture : L.env; }
      scene.environment = L.env;
    };
    // ---- blend + apply
    const v3 = [0, 0, 0], ltV = [0, 1, 0];
    const blend = e => {
      const an = A.n, bn = B.n, ac = A.c, bc = B.c;
      for (const k of NUMS) cur.n[k] = ANG[k] ? angLerp(an[k], bn[k], e) : an[k] + (bn[k] - an[k]) * e;
      for (const k in cur.c) { const o = cur.c[k], x = ac[k], y = bc[k]; o[0] = x[0] + (y[0] - x[0]) * e; o[1] = x[1] + (y[1] - x[1]) * e; o[2] = x[2] + (y[2] - x[2]) * e; }
      mult = 1;
      if (A.moon !== B.moon) { // sun <-> moon: the light fades out, jumps, fades back in
        const s = e < 0.5 ? A : B; cur.n.ltB = s.n.ltB; cur.n.ltE = s.n.ltE; mult = clamp(Math.abs(e - 0.5) * 5 - 0.25, 0, 1);
      }
    };
    const apply = () => {
      const n = cur.n, c = cur.c;
      dirOf(n.ltB, Math.max(n.ltE, 4), ltV); L.sunDir.set(ltV[0], ltV[1], ltV[2]);
      sun.color.setRGB(c.sunC[0], c.sunC[1], c.sunC[2]); sun.intensity = n.sunI * mult;
      hemi.color.setRGB(c.hemiS[0], c.hemiS[1], c.hemiS[2]); hemi.groundColor.setRGB(c.hemiG[0], c.hemiG[1], c.hemiG[2]); hemi.intensity = n.hemiI;
      if (fill) { fill.color.setRGB(c.fillC[0], c.fillC[1], c.fillC[2]); fill.intensity = n.fillI; }
      const fk = n.fogK; if (useFog && scene.fog) { scene.fog.color.setRGB(c.fog[0] * fk, c.fog[1] * fk, c.fog[2] * fk); scene.fog.density = n.fogD; }
      dirOf(n.sunB, n.sunE, v3);
      G.sunA[0] = v3[0]; G.sunA[1] = v3[1]; G.sunA[2] = v3[2];
      for (let i = 0; i < 3; i++) { G.tintS[i] = c.tintS[i]; G.tintA[i] = c.tintA[i]; G.glow[i] = c.apGlow[i] * n.glowK; }
      U.gainE.value = 1 / Math.max(0.2, n.exp);
      G.ap[0] = n.fogH; G.ap[1] = opts.alt || 0; G.ap[2] = 1; G.ap[3] = 0;
      const g = n.gain;
      SU.uSun.value.set(v3[0], v3[1], v3[2]);
      SU.uZen.value.setRGB(c.zen[0] * g, c.zen[1] * g, c.zen[2] * g); SU.uMid.value.setRGB(c.mid[0] * g, c.mid[1] * g, c.mid[2] * g);
      SU.uFog.value.setRGB(c.fog[0] * fk, c.fog[1] * fk, c.fog[2] * fk); SU.uAur.value.setRGB(c.aur[0] * g, c.aur[1] * g, c.aur[2] * g);
      SU.uCloudLit.value.setRGB(c.cloudLit[0] * g, c.cloudLit[1] * g, c.cloudLit[2] * g); SU.uCloudDark.value.setRGB(c.cloudDark[0] * g, c.cloudDark[1] * g, c.cloudDark[2] * g);
      SU.uCity.value.setRGB(c.cityC[0], c.cityC[1], c.cityC[2]); SU.uGround.value.setRGB(c.ground[0] * fk, c.ground[1] * fk, c.ground[2] * fk); SU.uSunC.value.setRGB(c.sunC[0], c.sunC[1], c.sunC[2]);
      SU.uK.value.set(n.cloud, n.stars, n.moonK, n.disc); SU.uK2.value.set(n.hazeH, n.city * 0.5, 1, U.time.value);
      { const ie = 1 / Math.max(0.2, n.exp), a = ph.s0, b = ph.s1; SU.uPh.value.set(a && a.ok ? 1 - ph.k : 0, b && b.ok ? ph.k : 0, a ? phOff(ph.s0n) : 0, b ? phOff(ph.s1n) : 0);
        SU.uPhG.value.x = a ? SKYPH[ph.s0n].g * ie : 1; SU.uPhG.value.y = b ? SKYPH[ph.s1n].g * ie : 1; }
      const I = L.interior, real = realOn();
      I.exposure = n.exp; I.grade = n.grade; I.bloomTh = real ? n.rBloomTh / 0.7 : n.bloomTh;
      if (real && K._saved && K._saved.INT) {
        const R = HReal.INTERIOR, gr = R.grade; R.exp = n.exp; R.bloomTh = n.rBloomTh; R.bloom = n.rBloom; gr.sat = n.rSat; gr.con = n.rCon; gr.lift = n.rLift; gr.warm = n.rWarm;
        if (!gr.shC) { gr.shC = new T.Color(); gr.hiC = new T.Color(); }
        gr.shC.setRGB(c.rSh[0], c.rSh[1], c.rSh[2]); gr.hiC.setRGB(c.rHi[0], c.rHi[1], c.rHi[2]);
      }
      L.lamp = U.lamp.value = n.lamp;
      U.sunC.value.setRGB(c.sunC[0] * n.sunI * mult, c.sunC[1] * n.sunI * mult, c.sunC[2] * n.sunI * mult);
      U.amb.value.setRGB(c.hemiS[0] * n.hemiI, c.hemiS[1] * n.hemiI, c.hemiS[2] * n.hemiI);
      U.part.value.setRGB(c.part[0], c.part[1], c.part[2]);
      U.wind.value.set(0.75 * n.wind, 0.3 * n.wind);
      if (glare) { const gu = glare.material.uniforms; gu.uC.value.setRGB(c.aur[0], c.aur[1], c.aur[2]); gu.uA.value = n.glare * (q === 'low' ? 1.0 : 0.3) * sstep(-2, 5, n.sunE); glare.visible = gu.uA.value > 0.01; }
    };
    // ---- the shadow map follows the camera, snapped to its own texels so the edges do not swim
    const zl = new T.Vector3(), xl = new T.Vector3(), yl = new T.Vector3(), cc = new T.Vector3(), fw = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
    L.follow = function (camera, focus) {
      const R = shOpt.size, D = shOpt.depth;
      if (focus) cc.copy(focus);
      else if (camera) { camera.getWorldDirection(fw); fw.y = 0; if (fw.lengthSq() < 1e-6) fw.set(0, 0, 1); fw.normalize(); cc.copy(camera.position).addScaledVector(fw, R * 0.55); cc.y = camera.position.y - 1.6; }
      else cc.set(0, 0, 0);
      zl.copy(L.sunDir);
      if (cast) {
        const s = sun.shadow, sz = s.mapSize.x, el = Math.asin(clamp(zl.y, -1, 1)), Bx = Math.min(R, R * Math.sin(el) + shOpt.height * Math.cos(el) + 3);
        if (Math.abs(zl.y) > 0.999) xl.set(1, 0, 0); else xl.copy(UP).cross(zl).normalize(); yl.copy(zl).cross(xl);
        const tx = 2 * R / sz, ty = 2 * Bx / sz, a = cc.dot(xl), b = cc.dot(yl);
        cc.addScaledVector(xl, Math.round(a / tx) * tx - a).addScaledVector(yl, Math.round(b / ty) * ty - b);
        const key = R + '|' + Bx.toFixed(2) + '|' + D;
        if (key !== lastBox) { lastBox = key; const sc = s.camera; sc.left = -R; sc.right = R; sc.top = Bx; sc.bottom = -Bx; sc.near = 1; sc.far = D * 2; sc.updateProjectionMatrix(); s.normalBias = clamp(tx * 1.4, 0.02, 0.5); }
      }
      sun.position.copy(cc).addScaledVector(zl, D); sun.target.position.copy(cc); sun.target.updateMatrixWorld();
      if (fill) { fill.position.set(cc.x - zl.x * 60 + zl.z * 25, cc.y + 45, cc.z - zl.z * 60 - zl.x * 25); fill.target.position.copy(cc); fill.target.updateMatrixWorld(); }
    };
    L.shadow = function (o) { Object.assign(shOpt, o || {}); return L; };
    // ---- aerial perspective: tag the scene's materials (ours carry the define already)
    L.sweep = function () {
      const ap = K._ap; if (!ap) return;
      scene.traverse(o => {
        if (o.userData.lkS) return; o.userData.lkS = 1;
        const mm = o.material; if (!mm) return;
        const ms = Array.isArray(mm) ? mm : [mm];
        for (const m of ms) {
          if (!m || ap.has(m) || m.isShaderMaterial || m.fog === false || (m.defines && m.defines.LK_AP !== undefined)) continue;
          if (!(m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isPointsMaterial || m.isLineBasicMaterial || m.isSpriteMaterial || m.isMeshToonMaterial || m.isMeshMatcapMaterial)) continue;
          ap.set(m, 1); m.defines = Object.assign({}, m.defines, { LK_AP: '' }); m.needsUpdate = true;
        }
      });
      if (realOn() && HReal.sweep) { try { HReal.sweep(scene, true); } catch (e) {} }
    };
    L.set = function (name, seconds) {
      const p = preset(name);
      if (!(seconds > 0)) { A = B = p; L.preset = p.name; L.to = null; L.k = 1; envK = 1; ph.s0 = skyTex(p.name); ph.s0n = p.name; ph.s1 = null; ph.k = 0; phSlots(); blend(1); apply(); setEnv(); return L; }
      if (L.to === null && p.name === L.preset) return L;
      if (ph.s1 && ph.k >= 0.5) { ph.s0 = ph.s1; ph.s0n = ph.s1n; } ph.s1 = skyTex(p.name); ph.s1n = p.name; ph.k = 0; phSlots();
      // start from where we are now
      const snap = { name: 'x', moon: (L.k < 0.5 ? A : B).moon, n: Object.assign({}, cur.n), c: {} }; for (const k in cur.c) snap.c[k] = cur.c[k].slice();
      A = snap; B = p; L.to = p.name; tT = 0; tDur = seconds; L.k = 0; envK = 0; return L;
    };
    L.update = function (dt, camera) {
      U.time.value += dt;
      if (L.to !== null) {
        tT += dt; L.k = clamp(tT / tDur, 0, 1); blend(ph.k = L.k * L.k * (3 - 2 * L.k));
        if (L.k >= 1) { if (ph.s1) { ph.s0 = ph.s1; ph.s0n = ph.s1n; } ph.s1 = null; ph.k = 0; phSlots(); }
        const step = q === 'low' ? 0.5 : 0.25;
        if (L.k >= 1) { L.preset = L.to; L.to = null; A = B; envK = 1; apply(); setEnv(); }
        else if (L.k - envK >= step) { envK = L.k; apply(); setEnv(); }
      }
      if (ph.gen !== K._skyGen) { ph.gen = K._skyGen; if (L.to === null) setEnv(); } // a sky picture arrived: the env from it
      apply();
      if (sky && camera) { sky.matrix.makeTranslation(camera.position.x, camera.position.y, camera.position.z); sky.matrixWorldNeedsUpdate = true; }
      if (glare && glare.visible && camera) { const d = Math.min(camera.far * 0.8, 2400); dirOf(cur.n.sunB, cur.n.sunE, v3); glare.position.set(camera.position.x + v3[0] * d, camera.position.y + v3[1] * d, camera.position.z + v3[2] * d); glare.material.uniforms.uSize.value = d * 0.42; }
      L.follow(camera, L.focus || null);
      sweepT -= dt; if (sweepT <= 0) { sweepT = 0.25; L.sweep(); }
    };
    L._quality = function (nq) {
      if (nq === q) return; q = nq;
      if (nq === 'low' && cast) { cast = false; sun.castShadow = false; if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
      else if (nq === 'med' && cast && sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } lastBox = ''; }
    };
    L.dispose = function (lost) {
      const i = K._looks.indexOf(L); if (i < 0) return; K._looks.splice(i, 1);
      try {
        for (const o of [sun, sun.target, hemi, fill, fill && fill.target, sky, glare]) if (o && o.parent) o.parent.remove(o);
        if (sun.shadow && sun.shadow.map && !lost) { sun.shadow.map.dispose(); sun.shadow.map = null; }
        if (envT && !lost) envT.dispose(); envT = null;
        // the look's own sky / glare / bake geometry and shader materials (they used to live on until HLAKit.stop())
        const own = [skyGeo]; if (sky) own.push(sky.material); if (glare) own.push(glare.material, glare.geometry);
        if (bakeScene) bakeScene.traverse(o => { if (o.isMesh && o.material) own.push(o.material); });
        for (const o of own) { let j = K._geos.indexOf(o); if (j >= 0) K._geos.splice(j, 1); j = K._mats.indexOf(o); if (j >= 0) K._mats.splice(j, 1); if (!lost) { try { o.dispose(); } catch (e) {} } }
        bakeScene = null; sky = null; glare = null; L.sky = null; L.glare = null;
        if (scene.environment === L.env) scene.environment = prevEnv || null;
        if (useFog) scene.fog = prevFog || null;
        scene.traverse(o => { if (o.userData.lkS) delete o.userData.lkS; });
      } catch (e) { console.error(e); }
      if (!K._looks.length) K._lastLook(lost);
    };
    blend(1); apply(); setEnv(); L.follow(H.camera, null); L.sweep();
    this._looks.push(L);
    return L;
  };
  // free the GPU copy of sky pictures no look shows (the decoded image stays: a later set() uploads it again)
  K._skyGC = function () {
    const C = this._skyT; if (!C) return; const used = new Set();
    for (const l of this._looks) { const p = l._ph; if (p) { if (p.s0) used.add(p.s0); if (p.s1) used.add(p.s1); } }
    for (const f in C) { const e = C[f]; if (!used.has(e) && e.ok) { try { e.tex.dispose(); } catch (er) {} } }
  };
  K._lastLook = function (lost) {
    const H = this.H, S = this._saved; this._saved = null; if (!S) return;
    try {
      if (window.HReal && S.INT) { const I = HReal.INTERIOR, g = I.grade, s = S.INT; I.exp = s.exp; I.bloomTh = s.bloomTh; I.bloom = s.bloom; g.sat = s.sat; g.con = s.con; g.lift = s.lift; g.warm = s.warm;
        if (s.shC) { g.shC.copy(s.shC); g.hiC.copy(s.hiC); } else { delete g.shC; delete g.hiC; } }
      if (S.realOn && window.HReal && HReal.on && !lost) HReal.disable();
      if (H && H.renderer && !lost) { const sm = H.renderer.shadowMap; sm.enabled = S.en; sm.type = S.type; sm.autoUpdate = S.auto; sm.needsUpdate = true; }
      // the materials we tagged go back to the stock fog (people share theirs with the home city)
      if (this._ap) for (const m of this._ap.keys()) { if (m.defines && m.defines.LK_AP !== undefined) { const d = Object.assign({}, m.defines); delete d.LK_AP; m.defines = d; m.needsUpdate = true; } }
      this._ap = null;
    } catch (e) { console.error(e); }
  };

  /* ============================================================ fx: pooled particles, tracers, flash lights, decals */
  const blendPre = T => ({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
  const blendAdd = T => ({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
  // 4 x 4 sprite atlas: 0-3 soft puffs, 4 spark, 5 chunk, 6 shell, 7 shard, 8 drop, 9 flash star, 10 ring, 11 leaf, 12 streak
  function partAtlas() {
    if (K._texC.part) return K._texC.part;
    return K._texC.part = K.ctex(256, 256, (c, w, h) => {
      const r = rng(77), cell = (i, f) => { c.save(); c.translate((i % 4) * 64 + 32, Math.floor(i / 4) * 64 + 32); f(); c.restore(); };
      for (let i = 0; i < 4; i++) cell(i, () => { // puffs: a few overlapping soft blobs
        for (let k = 0; k < 9; k++) { const a = r() * 6.283, d = k ? r() * 13 : 0, x = Math.cos(a) * d, y = Math.sin(a) * d, R = 30 - d - r() * 6;
          const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(255,255,255,' + (k ? 0.34 : 0.6) + ')'); g.addColorStop(0.55, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 6.3); c.fill(); }
      });
      cell(4, () => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 28); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.85)'); g.addColorStop(0.6, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-32, -32, 64, 64); });
      cell(5, () => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-18, -8); c.lineTo(-4, -20); c.lineTo(16, -12); c.lineTo(20, 6); c.lineTo(6, 19); c.lineTo(-14, 14); c.closePath(); c.fill(); c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.moveTo(-4, -20); c.lineTo(16, -12); c.lineTo(2, 0); c.closePath(); c.fill(); });
      cell(6, () => { const g = c.createLinearGradient(0, -8, 0, 8); g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#c8c8c8'); g.addColorStop(1, '#6a6a6a'); c.fillStyle = g; c.fillRect(-22, -8, 44, 16); c.fillStyle = '#444'; c.fillRect(18, -8, 4, 16); });
      cell(7, () => { c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.moveTo(-20, 14); c.lineTo(2, -22); c.lineTo(20, 10); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); });
      cell(8, () => { const g = c.createRadialGradient(-5, -6, 1, 0, 0, 22); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.5)'); g.addColorStop(0.9, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 22, 0, 6.3); c.fill(); });
      cell(9, () => { c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + r() * 0.5, L = 16 + r() * 15; c.save(); c.rotate(a); const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -5); c.lineTo(L, 0); c.lineTo(0, 5); c.fill(); c.restore(); }
        const g = c.createRadialGradient(0, 0, 0, 0, 0, 14); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-32, -32, 64, 64); c.globalCompositeOperation = 'source-over'; });
      cell(10, () => { const g = c.createRadialGradient(0, 0, 14, 0, 0, 30); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.72, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-32, -32, 64, 64); });
      cell(11, () => { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 0, 22, 9, 0.5, 0, 6.3); c.fill(); });
      cell(12, () => { const g = c.createLinearGradient(-30, 0, 30, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.8, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-30, -3, 60, 6); });
    }, { srgb: false, clamp: true });
  }
  // 4 x 2 decal atlas: 0 concrete hole, 1 metal hole, 2 wood, 3 glass crack, 4 dirt pock, 5 scorch, 6 plain dark dot, 7 chip
  function decalAtlas() {
    if (K._texC.decal) return K._texC.decal;
    return K._texC.decal = K.ctex(512, 256, (c, w, h) => {
      const r = rng(41), cell = (i, f) => { c.save(); c.translate((i % 4) * 128 + 64, Math.floor(i / 4) * 128 + 64); f(); c.restore(); };
      const hole = (R, col) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, col); g.addColorStop(0.7, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 6.3); c.fill(); };
      cell(0, () => { c.fillStyle = 'rgba(190,186,176,0.75)'; c.beginPath(); for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, R = 30 + r() * 22; c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } c.closePath(); c.fill(); hole(34, 'rgba(70,66,60,0.55)'); hole(15, 'rgba(8,8,8,0.96)'); });
      cell(1, () => { hole(30, 'rgba(210,214,220,0.85)'); hole(21, 'rgba(60,60,64,0.9)'); hole(13, 'rgba(0,0,0,1)'); c.strokeStyle = 'rgba(20,20,20,0.5)'; c.lineWidth = 2; for (let k = 0; k < 5; k++) { const a = r() * 6.283; c.beginPath(); c.moveTo(Math.cos(a) * 16, Math.sin(a) * 16); c.lineTo(Math.cos(a) * 44, Math.sin(a) * 44); c.stroke(); } });
      cell(2, () => { c.strokeStyle = 'rgba(232,206,160,0.85)'; c.lineWidth = 4; for (let k = 0; k < 9; k++) { const y = -20 + r() * 40, L = 18 + r() * 34; c.beginPath(); c.moveTo(-L, y * 0.4); c.lineTo(L, y * 0.4 + r() * 6 - 3); c.stroke(); } hole(13, 'rgba(10,6,2,0.97)'); });
      cell(3, () => { c.strokeStyle = 'rgba(245,252,255,0.9)'; for (let k = 0; k < 13; k++) { const a = k / 13 * 6.283 + r() * 0.3; let x = Math.cos(a) * 7, y = Math.sin(a) * 7; c.lineWidth = 1.6 + r(); c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { const d = 13 + r() * 6, a2 = a + (r() - 0.5) * 0.7; x += Math.cos(a2) * d; y += Math.sin(a2) * d; c.lineTo(x, y); } c.stroke(); }
        c.lineWidth = 1.2; for (const R of [18, 32]) { c.beginPath(); for (let k = 0; k <= 13; k++) { const a = k / 13 * 6.283, rr = R + r() * 6; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.stroke(); } hole(8, 'rgba(0,0,0,0.9)'); });
      cell(4, () => { hole(34, 'rgba(40,30,20,0.5)'); hole(18, 'rgba(18,12,8,0.85)'); });
      cell(5, () => { for (let k = 0; k < 16; k++) { const a = r() * 6.283, d = r() * 22, R = 22 + r() * 18, x = Math.cos(a) * d, y = Math.sin(a) * d; const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-64, -64, 128, 128); } });
      cell(6, () => { hole(26, 'rgba(10,10,10,0.9)'); });
      cell(7, () => { c.fillStyle = 'rgba(205,200,190,0.8)'; c.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, R = 18 + r() * 22; c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } c.closePath(); c.fill(); hole(10, 'rgba(30,30,30,0.9)'); });
    }, { clamp: true });
  }
  const P_VS = `attribute vec4 aPos; attribute vec4 aCol; attribute vec4 aMisc; attribute vec3 aVel;
varying vec2 vUv; varying vec4 vCol; varying float vAdd;
#include <fog_pars_vertex>
void main() {
  vec4 mvPosition = viewMatrix * vec4( aPos.xyz, 1.0 );
  vec2 c = position.xy; float s = aPos.w;
  if ( aMisc.w > 0.0 ) {
    vec3 vv = ( viewMatrix * vec4( aVel, 0.0 ) ).xyz; vec2 dir = normalize( vv.xy + vec2( 1e-5, 0.0 ) );
    float len = s * ( 1.0 + aMisc.w * length( vv ) );
    mvPosition.xy += dir * c.x * len + vec2( -dir.y, dir.x ) * c.y * s;
  } else { float cr = cos( aMisc.x ), sr = sin( aMisc.x ); mvPosition.xy += vec2( c.x * cr - c.y * sr, c.x * sr + c.y * cr ) * s; }
  gl_Position = projectionMatrix * mvPosition;
  float f = aMisc.y; vUv = vec2( ( mod( f, 4.0 ) + uv.x ) * 0.25, ( 3.0 - floor( f * 0.25 ) + uv.y ) * 0.25 );
  vCol = aCol; vAdd = aMisc.z;
  #include <fog_vertex>
}`;
  const P_FS = `uniform sampler2D tAtlas; uniform vec3 uAmb, uSunC; uniform float uGain;
varying vec2 vUv; varying vec4 vCol; varying float vAdd;
#include <fog_pars_fragment>
void main() {
  vec4 t = texture2D( tAtlas, vUv );
  float a = t.a * vCol.a; if ( a < 0.004 ) discard;
  vec3 c = t.rgb * vCol.rgb * mix( uAmb + uSunC * 0.3 + 0.03, vec3( uGain ), vAdd );
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      float ff = 1.0 - exp( -fogDensity * fogDensity * fogDepth * fogDepth );
      c = mix( c, fogColor * ( 1.0 - vAdd ), ff );
    #endif
  #endif
  gl_FragColor = vec4( c * a, a * ( 1.0 - vAdd ) );
}`;
  const T_VS = `attribute vec3 aA; attribute vec3 aB; attribute vec4 aC; varying vec3 vC; varying vec2 vQ;
void main() {
  vec4 a = viewMatrix * vec4( aA, 1.0 ), b = viewMatrix * vec4( aB, 1.0 );
  float k = position.x + 0.5; vec4 p = mix( b, a, k );
  vec3 dir = normalize( a.xyz - b.xyz + vec3( 0.0, 0.0, 1e-5 ) );
  vec3 side = normalize( cross( dir, normalize( p.xyz ) ) + vec3( 1e-6, 0.0, 0.0 ) );
  float w = max( aC.w, -p.z * 0.0011 );
  p.xyz += side * position.y * w * 2.0;
  gl_Position = projectionMatrix * p; vC = aC.rgb; vQ = vec2( k, position.y * 2.0 );
}`;
  const T_FS = `uniform float uGain; varying vec3 vC; varying vec2 vQ;
void main() { float e = 1.0 - abs( vQ.y ); float a = e * e * ( 0.15 + 0.85 * vQ.x * vQ.x ) * ( 1.0 - smoothstep( 0.92, 1.0, vQ.x ) );
  gl_FragColor = vec4( vC * a * uGain + vec3( 1.0 ) * a * a * a * uGain * 0.6, 1.0 ); }`;
  const D_VS = `attribute vec4 aCol; varying vec2 vUv; varying vec4 vCol;
#include <fog_pars_vertex>
void main() { vUv = uv; vCol = aCol; vec4 mvPosition = viewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
  // decals MULTIPLY what is under them (blend: dst * src): a hole / scorch takes the surface's own light and shadow and
  // can never be brighter than the wall it sits on. The aerial perspective fades the multiplier back to 1 with distance;
  // uEnc = 1 when the frame is drawn straight to the sRGB screen (q low: no HDR pass), so the encode is undone.
  const D_FS = `uniform sampler2D tAtlas; uniform float uEnc; varying vec2 vUv; varying vec4 vCol;
#include <fog_pars_fragment>
void main() { vec4 t = texture2D( tAtlas, vUv ); float a = t.a * vCol.a; if ( a < 0.01 ) discard;
  vec3 m = mix( vec3( 1.0 ), min( t.rgb * vCol.rgb, vec3( 1.0 ) ), clamp( a, 0.0, 1.0 ) );
  #if defined( USE_FOG ) && defined( FOG_EXP2 ) && defined( LK_AP )
    float keep = clamp( lkFog( vec3( 1.0 ), vLkV ).g - lkFog( vec3( 0.0 ), vLkV ).g, 0.0, 1.0 );
    m = mix( vec3( 1.0 ), m, keep );
  #endif
  if ( uEnc > 0.5 ) m = pow( m, vec3( 2.2 ) );
  gl_FragColor = vec4( m, 1.0 ); }`;
  //            frame add  grav  drag  s0     s1    life  alpha speed stretch spin  colour (linear)
  const PK = {
    dust:   [0, 0, 0.5, 2.4, 0.22, 1.0, 0.9, 0.5, 1.6, 0, 1.2, [0.42, 0.4, 0.36]],
    smoke:  [0, 0, -1.2, 0.8, 0.5, 2.6, 2.6, 0.55, 1.2, 0, 0.6, [0.035, 0.035, 0.04]],
    fire:   [0, 1, -2.4, 1.5, 0.45, 1.25, 0.5, 0.9, 1.6, 0, 1.5, [3.4, 1.25, 0.28]],
    spark:  [12, 1, 9.8, 0.5, 0.03, 0.018, 0.5, 1.0, 7.0, 0.05, 0, [4.0, 2.3, 0.7]],
    debris: [5, 0, 9.8, 0.25, 0.07, 0.07, 1.3, 1.0, 4.5, 0, 9, [0.3, 0.29, 0.27]],
    shell:  [6, 0, 9.8, 0.2, 0.03, 0.03, 1.6, 1.0, 2.4, 0, 16, [0.95, 0.72, 0.3]],
    glass:  [7, 0.3, 9.8, 0.35, 0.06, 0.06, 1.3, 0.9, 4.0, 0, 11, [0.75, 0.92, 1.0]],
    water:  [8, 0.25, 9.8, 0.5, 0.05, 0.09, 0.8, 0.8, 3.6, 0, 0, [0.75, 0.86, 0.95]],
    flash:  [9, 1, 0, 0, 0.5, 0.7, 0.07, 1.0, 0, 0, 0, [3.5, 2.6, 1.3]],
    ring:   [10, 1, 0, 0, 0.6, 5.0, 0.28, 0.7, 0, 0, 0, [2.2, 1.6, 1.0]],
    leaf:   [11, 0, 3.0, 1.6, 0.05, 0.05, 1.5, 1.0, 2.6, 0, 7, [0.1, 0.24, 0.06]],
  };
  const MATFX = { // impact recipe per surface: [kind, n, colour | null] x 2, decal cell (-1 none), decal tint
    concrete: [['dust', 4, [0.46, 0.44, 0.4]], ['debris', 3, [0.42, 0.4, 0.37]], 0], metal: [['spark', 7, null], ['dust', 1, [0.3, 0.3, 0.32]], 1],
    wood: [['debris', 4, [0.5, 0.36, 0.2]], ['dust', 2, [0.52, 0.42, 0.3]], 2], glass: [['glass', 6, null], ['spark', 1, [1.5, 1.8, 2.0]], 3],
    dirt: [['dust', 5, [0.3, 0.22, 0.14]], ['debris', 2, [0.22, 0.16, 0.1]], 4], plant: [['leaf', 5, null], ['dust', 1, [0.2, 0.3, 0.12]], -1],
    body: [['dust', 3, [0.6, 0.56, 0.52]], ['debris', 1, [0.25, 0.22, 0.2]], -1], water: [['water', 7, null], ['dust', 2, [0.8, 0.85, 0.9]], -1],
    sand: [['dust', 6, [0.6, 0.5, 0.36]], ['debris', 1, [0.5, 0.42, 0.3]], 4],
  };
  const QCAP = { high: [3000, 256, 160, 4], med: [1500, 128, 96, 2], low: [600, 64, 48, 0] };
  const EMPTY = {};

  K.fx = function (scene) {
    if (scene.userData.lkFx) return scene.userData.lkFx;
    const T = TH, caps = QCAP[this.q] || QCAP.high, MAX = caps[0], DMAX = caps[1], TMAX = caps[2], NL = caps[3];
    let cap = MAX, dcap = DMAX, qk = this.q === 'high' ? 1 : this.q === 'med' ? 0.7 : 0.45, nl = NL;
    // ---- particles (CPU simulated, one instanced draw)
    const ST = 20, P = new Float32Array(MAX * ST); let n = 0, wr = 0;
    // 0-2 pos, 3-5 vel, 6 age, 7 life, 8 s0, 9 s1, 10 rot, 11 vrot, 12-14 rgb, 15 alpha, 16 frame, 17 add, 18 grav, 19 drag (stretch + floor in side arrays)
    const PSt = new Float32Array(MAX), PFl = new Float32Array(MAX);
    const quad = new T.PlaneGeometry(1, 1), ig = new T.InstancedBufferGeometry(); ig.index = quad.index; ig.setAttribute('position', quad.attributes.position); ig.setAttribute('uv', quad.attributes.uv);
    const aPos = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aCol = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aMisc = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aVel = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
    for (const a of [aPos, aCol, aMisc, aVel]) a.setUsage(T.DynamicDrawUsage);
    ig.setAttribute('aPos', aPos); ig.setAttribute('aCol', aCol); ig.setAttribute('aMisc', aMisc); ig.setAttribute('aVel', aVel); ig.instanceCount = 0;
    const pm = this.shader(Object.assign({ uniforms: { tAtlas: { value: partAtlas() }, uAmb: U.amb, uSunC: U.sunC, uGain: U.gainE }, vertexShader: P_VS, fragmentShader: P_FS, fog: true, depthA: false, side: T.DoubleSide }, blendPre(T)));
    const pmesh = new T.Mesh(ig, pm); pmesh.frustumCulled = false; pmesh.renderOrder = 20; pmesh.name = 'lk-fx-p'; pmesh.userData.rlSkip = true; scene.add(pmesh);
    // ---- tracers
    const TR = new Float32Array(TMAX * 12); let nt = 0; // 0-2 origin, 3-5 dir, 6 dist, 7 head, 8 speed, 9 len, (10 unused) + colour in attr
    const tg = new T.InstancedBufferGeometry(); tg.index = quad.index; tg.setAttribute('position', quad.attributes.position);
    const aA = new T.InstancedBufferAttribute(new Float32Array(TMAX * 3), 3), aB = new T.InstancedBufferAttribute(new Float32Array(TMAX * 3), 3), aC = new T.InstancedBufferAttribute(new Float32Array(TMAX * 4), 4), TC = new Float32Array(TMAX * 4);
    for (const a of [aA, aB, aC]) a.setUsage(T.DynamicDrawUsage); tg.setAttribute('aA', aA); tg.setAttribute('aB', aB); tg.setAttribute('aC', aC); tg.instanceCount = 0;
    const tm = this.shader(Object.assign({ uniforms: { uGain: U.gainE }, vertexShader: T_VS, fragmentShader: T_FS, depthA: false, side: T.DoubleSide }, blendAdd(T)));
    const tmesh = new T.Mesh(tg, tm); tmesh.frustumCulled = false; tmesh.renderOrder = 21; tmesh.name = 'lk-fx-t'; tmesh.userData.rlSkip = true; scene.add(tmesh);
    // ---- decals (a ring of quads in one mesh)
    const dg = new T.BufferGeometry(), dP = new T.BufferAttribute(new Float32Array(DMAX * 12), 3), dU = new T.BufferAttribute(new Float32Array(DMAX * 8), 2), dC = new T.BufferAttribute(new Float32Array(DMAX * 16), 4), di = new Uint16Array(DMAX * 6);
    for (let i = 0; i < DMAX; i++) di.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
    for (const a of [dP, dU, dC]) a.setUsage(T.DynamicDrawUsage); dg.setAttribute('position', dP); dg.setAttribute('uv', dU); dg.setAttribute('aCol', dC); dg.setIndex(new T.BufferAttribute(di, 1));
    const dm = this.shader({ uniforms: { tAtlas: { value: decalAtlas() }, uEnc: { value: 0 } }, vertexShader: D_VS, fragmentShader: D_FS, fog: true, depthA: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      transparent: true, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
    const dmesh = new T.Mesh(dg, dm); dmesh.frustumCulled = false; dmesh.renderOrder = 5; dmesh.name = 'lk-fx-d'; dmesh.userData.rlSkip = true; scene.add(dmesh);
    let dw = 0, dn = 0, dDirty = false;
    // ---- flash lights: made once, parked at 0
    const lights = [], LT = new Float32Array(Math.max(1, NL) * 3); // remaining, life, base
    for (let i = 0; i < NL; i++) { const l = new T.PointLight(0xffffff, 0, 16, 2); l.name = 'lk-fx-l' + i; l.position.set(0, -1000, 0); scene.add(l); lights.push(l); }
    const rnd = Math.random;
    function emit(k, x, y, z, vx, vy, vz, size, life, col, alpha, floor) {
      let i; if (n < cap) i = n++; else { i = wr++ % cap; }
      const o = i * ST, d = PK[k];
      P[o] = x; P[o + 1] = y; P[o + 2] = z; P[o + 3] = vx; P[o + 4] = vy; P[o + 5] = vz; P[o + 6] = 0; P[o + 7] = life * (0.75 + rnd() * 0.5);
      P[o + 8] = d[4] * size; P[o + 9] = d[5] * size; P[o + 10] = rnd() * 6.283; P[o + 11] = (rnd() - 0.5) * 2 * d[10];
      const c = col || d[11], v = 0.82 + rnd() * 0.36; P[o + 12] = c[0] * v; P[o + 13] = c[1] * v; P[o + 14] = c[2] * v; P[o + 15] = alpha * d[7];
      P[o + 16] = d[0] === 0 ? (rnd() * 4) | 0 : d[0]; P[o + 17] = d[1]; P[o + 18] = d[2]; P[o + 19] = d[3]; PSt[i] = d[9]; PFl[i] = floor === undefined ? -1e9 : floor;
    }
    const XF = { power: 4, life: 0.28 }, C_HOT = [4.5, 3.2, 1.6], C_CHAR = [0.12, 0.11, 0.1];
    function up(x, y, z, r, cnt, kind, sp, size, life, col, vyK) { for (let i = 0; i < cnt; i++) { const a = rnd() * 6.283, e = rnd() * 1.4, c = Math.cos(e), v = sp * (0.35 + rnd() * 0.9); emit(kind, x + Math.cos(a) * r * 0.12, y + 0.2 + rnd() * r * 0.1, z + Math.sin(a) * r * 0.12, Math.cos(a) * c * v, Math.sin(e) * v * vyK + 0.4, Math.sin(a) * c * v, size * (0.7 + rnd() * 0.7), life, col, 1, y); } }
    const fx = {
      scene, lights,
      burst(kind, x, y, z, o) {
        o = o || EMPTY; const d = PK[kind]; if (!d) return;
        const nn = Math.max(1, Math.round((o.n || 6) * (o.n === 1 ? 1 : qk))), dir = o.dir, spread = o.spread !== undefined ? o.spread : dir ? 0.5 : 1, sp = o.speed !== undefined ? o.speed : d[8], size = o.size || 1, life = o.life || d[6];
        const col = o.color !== undefined && o.color !== null ? lin(o.color) : null;
        let dx = 0, dy = 1, dz = 0; if (dir) { const l = Math.hypot(dir[0], dir[1], dir[2]) || 1; dx = dir[0] / l; dy = dir[1] / l; dz = dir[2] / l; }
        for (let i = 0; i < nn; i++) {
          // a random unit vector blended with the direction by `spread` (1 = any direction)
          const u = rnd() * 2 - 1, a = rnd() * 6.283, s = Math.sqrt(1 - u * u); let vx = s * Math.cos(a), vy = u, vz = s * Math.sin(a);
          vx = dx + (vx - dx) * spread; vy = dy + (vy - dy) * spread; vz = dz + (vz - dz) * spread; const l = Math.hypot(vx, vy, vz) || 1, v = sp * (0.45 + rnd() * 0.8) / l;
          emit(kind, x, y, z, vx * v, vy * v, vz * v, size * (0.7 + rnd() * 0.6), life, col, 1, o.floor);
        }
      },
      impact(mat, x, y, z, nx, ny, nz, scale) {
        const R = MATFX[mat] || MATFX.concrete, s = scale || 1;
        for (let j = 0; j < 2; j++) { const e = R[j], d = PK[e[0]], cnt = Math.max(1, Math.round(e[1] * qk * Math.min(2, s)));
          for (let i = 0; i < cnt; i++) { const sp = d[8] * (0.4 + rnd() * 0.9) * (0.7 + 0.3 * s), jx = (rnd() - 0.5) * 1.1, jy = (rnd() - 0.5) * 1.1, jz = (rnd() - 0.5) * 1.1;
            emit(e[0], x + nx * 0.03, y + ny * 0.03, z + nz * 0.03, (nx + jx) * sp, (ny + jy) * sp + (e[0] === 'dust' ? 0.3 : 0.8), (nz + jz) * sp, s * (0.75 + rnd() * 0.5), d[6], e[2], 1, undefined); } }
        if (R[2] >= 0) fx.decal('hole', x, y, z, nx, ny, nz, (mat === 'glass' ? 0.2 : 0.085) * (0.8 + rnd() * 0.5) * s, mat);
      },
      tracer(x0, y0, z0, x1, y1, z1, o) {
        o = o || EMPTY; if (nt >= TMAX) return; const i = nt++, b = i * 12, dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, dist = Math.hypot(dx, dy, dz) || 1e-3, sp = o.speed || 320;
        TR[b] = x0; TR[b + 1] = y0; TR[b + 2] = z0; TR[b + 3] = dx / dist; TR[b + 4] = dy / dist; TR[b + 5] = dz / dist; TR[b + 6] = dist; TR[b + 8] = sp; TR[b + 9] = Math.min(dist, Math.max(2.5, sp * 0.04)); TR[b + 7] = Math.min(dist, TR[b + 9] * 0.4);
        const c = o.color !== undefined && o.color !== null ? lin(o.color) : PK.spark[11], m = o.color !== undefined && o.color !== null ? 3.2 : 1;
        TC[i * 4] = c[0] * m; TC[i * 4 + 1] = c[1] * m; TC[i * 4 + 2] = c[2] * m; TC[i * 4 + 3] = o.width || 0.03;
      },
      flash(x, y, z, o) {
        o = o || EMPTY; const pw = o.power !== undefined ? o.power : 1, life = o.life || 0.06, c = o.color !== undefined && o.color !== null ? lin(o.color) : PK.flash[11];
        if (nl > 0) { let bi = 0, bt = 1e9; for (let i = 0; i < nl; i++) if (LT[i * 3] < bt) { bt = LT[i * 3]; bi = i; }
          if (bt <= 0 || pw * 3 >= LT[bi * 3 + 2] * 0.5) { const l = lights[bi]; l.position.set(x, y, z); const m = Math.max(c[0], c[1], c[2], 1e-3); l.color.setRGB(c[0] / m, c[1] / m, c[2] / m); LT[bi * 3] = life; LT[bi * 3 + 1] = life; LT[bi * 3 + 2] = pw * 3; l.intensity = pw * 3; l.distance = 10 + pw * 8; } }
        emit('flash', x, y, z, 0, 0, 0, 0.8 + pw * 0.45, Math.max(0.05, life * 1.2), o.color !== undefined && o.color !== null ? c : null, 1, undefined);
      },
      explosion(x, y, z, o) {
        o = o || EMPTY; const r = o.r || 5, big = o.big ? 1.6 : 1, k = qk * big;
        XF.power = big > 1 ? 7 : 4; XF.life = 0.28; fx.flash(x, y + 0.5, z, XF);
        emit('ring', x, y + 0.3, z, 0, 0, 0, r * 0.55, 0.3, null, 1, undefined);
        up(x, y, z, r, Math.round(12 * k), 'fire', r * 1.3, r * 0.42, 0.55, null, 1); up(x, y, z, r, Math.round(6 * k), 'fire', r * 0.5, r * 0.6, 0.4, C_HOT, 0.6);
        up(x, y, z, r, Math.round(11 * k), 'smoke', r * 0.55, r * 0.5, 3.0, null, 1.2); up(x, y, z, r, Math.round(26 * k), 'spark', r * 3.2, 1.4, 0.9, null, 1.3);
        up(x, y, z, r, Math.round(12 * k), 'debris', r * 2.2, 1.5, 1.6, C_CHAR, 1.4); up(x, y, z, r, Math.round(9 * k), 'dust', r * 1.6, r * 0.55, 1.6, null, 0.12);
        if (o.scorch) fx.decal('scorch', x, y + 0.02, z, 0, 1, 0, r * 0.9);
      },
      decal(kind, x, y, z, nx, ny, nz, size, mat) {
        const i = dw; dw = (dw + 1) % dcap; if (dn < dcap) dn++;
        const cellI = kind === 'scorch' ? 5 : (MATFX[mat] && MATFX[mat][2] >= 0 ? MATFX[mat][2] : 0), s = (size || 0.1) * (kind === 'scorch' ? 0.5 : 1.6);
        let tx, ty, tz; if (Math.abs(ny) < 0.9) { tx = -nz; ty = 0; tz = nx; } else { tx = 1; ty = 0; tz = 0; }
        let l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; let bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
        const a = rnd() * 6.283, ca = Math.cos(a) * s, sa = Math.sin(a) * s, ux = tx * ca + bx * sa, uy = ty * ca + by * sa, uz = tz * ca + bz * sa, wx = bx * ca - tx * sa, wy = by * ca - ty * sa, wz = bz * ca - tz * sa;
        const px = x + nx * 0.012, py = y + ny * 0.012, pz = z + nz * 0.012, p = dP.array, u = dU.array, c = dC.array, o = i * 12, u0 = (cellI % 4) * 0.25, v0 = 1 - Math.floor(cellI / 4) * 0.5 - 0.5;
        p[o] = px - ux - wx; p[o + 1] = py - uy - wy; p[o + 2] = pz - uz - wz; p[o + 3] = px + ux - wx; p[o + 4] = py + uy - wy; p[o + 5] = pz + uz - wz;
        p[o + 6] = px + ux + wx; p[o + 7] = py + uy + wy; p[o + 8] = pz + uz + wz; p[o + 9] = px - ux + wx; p[o + 10] = py - uy + wy; p[o + 11] = pz - uz + wz;
        const q = i * 8; u[q] = u0; u[q + 1] = v0; u[q + 2] = u0 + 0.25; u[q + 3] = v0; u[q + 4] = u0 + 0.25; u[q + 5] = v0 + 0.5; u[q + 6] = u0; u[q + 7] = v0 + 0.5;
        const al = kind === 'scorch' ? 0.85 : 1; for (let k = 0; k < 4; k++) { c[i * 16 + k * 4] = 1; c[i * 16 + k * 4 + 1] = 1; c[i * 16 + k * 4 + 2] = 1; c[i * 16 + k * 4 + 3] = al; }
        dDirty = true;
      },
      clear() {
        n = 0; nt = 0; wr = 0; dw = 0; dn = 0; dC.array.fill(0); dP.array.fill(0); dDirty = true; ig.instanceCount = 0; tg.instanceCount = 0;
        for (let i = 0; i < lights.length; i++) { lights[i].intensity = 0; LT[i * 3] = 0; }
      },
      update(dt, camera) {
        { const Hh = K.H; dm.uniforms.uEnc.value = Hh && !Hh.bloom ? 1 : 0; }
        // particles
        const ap = aPos.array, ac = aCol.array, am = aMisc.array, av = aVel.array;
        for (let i = 0; i < n; i++) {
          const o = i * ST; let age = P[o + 6] + dt; const life = P[o + 7];
          if (age >= life) { n--; if (i < n) { P.copyWithin(o, n * ST, n * ST + ST); PSt[i] = PSt[n]; PFl[i] = PFl[n]; i--; } continue; }
          P[o + 6] = age;
          const dr = Math.max(0, 1 - P[o + 19] * dt); let vx = P[o + 3] * dr, vy = (P[o + 4] - P[o + 18] * dt) * (P[o + 18] > 3 ? 1 : dr), vz = P[o + 5] * dr;
          let y = P[o + 1] + vy * dt; const fl = PFl[i];
          if (y < fl && vy < 0) { y = fl; vy = -vy * 0.32; vx *= 0.55; vz *= 0.55; P[o + 11] *= 0.5; if (vy < 0.5) { vy = 0; P[o + 18] = 0; vx = vz = 0; P[o + 11] = 0; } }
          P[o] += vx * dt; P[o + 1] = y; P[o + 2] += vz * dt; P[o + 3] = vx; P[o + 4] = vy; P[o + 5] = vz; P[o + 10] += P[o + 11] * dt;
          const k = age / life, e = 1 - (1 - k) * (1 - k), j = i * 4;
          ap[j] = P[o]; ap[j + 1] = P[o + 1]; ap[j + 2] = P[o + 2]; ap[j + 3] = P[o + 8] + (P[o + 9] - P[o + 8]) * e;
          const fade = Math.min(1, k * 12) * (k > 0.6 ? (1 - k) / 0.4 : 1);
          ac[j] = P[o + 12]; ac[j + 1] = P[o + 13]; ac[j + 2] = P[o + 14]; ac[j + 3] = P[o + 15] * fade;
          am[j] = P[o + 10]; am[j + 1] = P[o + 16]; am[j + 2] = P[o + 17]; am[j + 3] = PSt[i];
          av[i * 3] = vx; av[i * 3 + 1] = vy; av[i * 3 + 2] = vz;
        }
        ig.instanceCount = n; pmesh.visible = n > 0;
        if (n > 0) { aPos.needsUpdate = aCol.needsUpdate = aMisc.needsUpdate = aVel.needsUpdate = true; }
        // tracers
        const a1 = aA.array, a2 = aB.array, a3 = aC.array;
        for (let i = 0; i < nt; i++) {
          const b = i * 12; let head = TR[b + 7] + TR[b + 8] * dt; const dist = TR[b + 6], tail = Math.max(0, head - TR[b + 9]);
          if (tail >= dist) { nt--; if (i < nt) { TR.copyWithin(b, nt * 12, nt * 12 + 12); TC.copyWithin(i * 4, nt * 4, nt * 4 + 4); i--; } continue; }
          TR[b + 7] = head; if (head > dist) head = dist;
          a1[i * 3] = TR[b] + TR[b + 3] * head; a1[i * 3 + 1] = TR[b + 1] + TR[b + 4] * head; a1[i * 3 + 2] = TR[b + 2] + TR[b + 5] * head;
          a2[i * 3] = TR[b] + TR[b + 3] * tail; a2[i * 3 + 1] = TR[b + 1] + TR[b + 4] * tail; a2[i * 3 + 2] = TR[b + 2] + TR[b + 5] * tail;
          a3[i * 4] = TC[i * 4]; a3[i * 4 + 1] = TC[i * 4 + 1]; a3[i * 4 + 2] = TC[i * 4 + 2]; a3[i * 4 + 3] = TC[i * 4 + 3];
        }
        tg.instanceCount = nt; tmesh.visible = nt > 0; if (nt > 0) { aA.needsUpdate = aB.needsUpdate = aC.needsUpdate = true; }
        // lights
        for (let i = 0; i < lights.length; i++) { const r = LT[i * 3]; if (r > 0) { const v = r - dt; LT[i * 3] = v; lights[i].intensity = v > 0 ? LT[i * 3 + 2] * (v / LT[i * 3 + 1]) : 0; } }
        if (dDirty) { dDirty = false; dP.needsUpdate = dU.needsUpdate = dC.needsUpdate = true; dg.setDrawRange(0, dn * 6); dmesh.visible = dn > 0; }
      },
      count() { return { quads: n, decals: dn, tracers: nt, lights: nl, cap, dcap }; },
      _quality(q) { const c = QCAP[q] || QCAP.low; cap = Math.min(cap, c[0]); dcap = Math.min(dcap, c[1]); nl = Math.min(nl, c[3]); if (n > cap) n = cap; if (dn > dcap) { dn = dcap; dw = 0; dDirty = true; } qk = q === 'high' ? 1 : q === 'med' ? 0.7 : 0.45; for (let i = nl; i < lights.length; i++) { lights[i].intensity = 0; LT[i * 3] = 0; } },
      dispose() {
        for (const m of [pmesh, tmesh, dmesh]) { if (m.parent) m.parent.remove(m); }
        for (const l of lights) if (l.parent) l.parent.remove(l);
        for (const g of [ig, tg, dg, quad]) { try { g.dispose(); } catch (e) {} } for (const m of [pm, tm, dm]) { const j = K._mats.indexOf(m); if (j >= 0) K._mats.splice(j, 1); try { m.dispose(); } catch (e) {} }
        if (scene.userData.lkFx === fx) delete scene.userData.lkFx;
      },
    };
    pmesh.visible = false; tmesh.visible = false; dmesh.visible = false; dg.setDrawRange(0, 0);
    scene.userData.lkFx = fx; return fx;
  };

  /* ============================================================ say: THE subtitle line of the mission */
  const SAY_CSS = `
  #lk-ui { position:absolute; inset:0; pointer-events:none; z-index:5; font-family: var(--body, system-ui); color:#fff; }
  #lk-ui .pf { width:46px; height:46px; border-radius:50%; flex:none; background:#223 var(--img) var(--fx,0%) 0% / var(--fs,300%) 100% no-repeat; box-shadow:0 0 0 2px var(--ac,#fff); display:block; }
  #lk-ui .lk-sub { position:absolute; left:50%; bottom:52px; transform:translateX(-50%) translateY(8px); max-width:min(74%, 880px); display:flex; align-items:center; gap:12px; padding:9px 18px 9px 10px; border-radius:14px;
    background:linear-gradient(90deg, rgba(6,7,12,.86), rgba(6,7,12,.68)); border:1px solid color-mix(in srgb, var(--ac,#fff) 34%, transparent); opacity:0; transition:opacity .16s, transform .16s; }
  [dir="rtl"] #lk-ui .lk-sub { padding:9px 10px 9px 18px; }
  #lk-ui .lk-sub.on { opacity:1; transform:translateX(-50%) translateY(0); }
  #lk-ui .lk-sub.nopf { padding-inline-start:18px; }
  #lk-ui .lk-sub.nopf .pf { display:none; }
  #lk-ui .lk-sub b { display:flex; align-items:center; gap:8px; font:800 13px/1.2 var(--body, system-ui); color:var(--ac,#fff); letter-spacing:.02em; }
  #lk-ui .lk-sub b em { display:none; font:800 10px/1 monospace; font-style:normal; letter-spacing:.12em; padding:2px 5px 1px; border-radius:4px; color:#0a0c10; background:var(--ac,#fff); }
  #lk-ui .lk-sub.radio b em, #lk-ui .lk-sub.pa b em { display:inline-block; }
  #lk-ui .lk-sub span { display:block; font:600 19px/1.32 var(--body, system-ui); text-shadow:0 1px 2px rgba(0,0,0,.6); }
  #lk-ui .lk-sub.radio { border-style:dashed; }
  #lk-ui .lk-sub.radio .pf { filter:saturate(.55) contrast(1.1); }
  #lk-ui .lk-sub.pa { border-radius:4px; border:0; border-inline-start:4px solid var(--ac,#c9a0ff); background:linear-gradient(90deg, rgba(20,8,34,.9), rgba(10,6,18,.7)); }
  #lk-ui .lk-sub.pa span { font-style:italic; letter-spacing:.02em; }
  #lk-ui .lk-bark { position:absolute; left:50%; bottom:128px; transform:translateX(-50%); max-width:60%; padding:4px 12px; border-radius:999px; background:rgba(6,7,12,.62); font:700 14px/1.25 var(--body, system-ui); opacity:0; transition:opacity .14s; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  #lk-ui .lk-bark.on { opacity:.94; }
  #lk-ui .lk-bark b { color:var(--ac,#fff); margin-inline-end:7px; font-weight:800; }
  #stage.compact #lk-ui .lk-sub { bottom:46px; max-width:86%; padding:10px 22px 10px 12px; gap:14px; } [dir="rtl"] #stage.compact #lk-ui .lk-sub { padding:10px 12px 10px 22px; }
  /* (g10) phones in mission 4's touch play (on foot .gn-touch, in flight .fl-touch): the band sits in the gap between the move stick's corner
     (the thumb rests left of x 380) and the action buttons (right of x 900), so a long line grows upwards there and never covers a control */
  #stage.compact.gn-touch #lk-ui .lk-sub, #stage.compact.fl-touch #lk-ui .lk-sub, [dir="rtl"] #stage.compact.gn-touch #lk-ui .lk-sub, [dir="rtl"] #stage.compact.fl-touch #lk-ui .lk-sub, #stage.compact:has(#hhud.rd-on.touch) #lk-ui .lk-sub, [dir="rtl"] #stage.compact:has(#hhud.rd-on.touch) #lk-ui .lk-sub { left:640px; max-width:500px; width:max-content; bottom:20px; gap:10px; padding-top:8px; padding-bottom:8px; }
  #stage.compact.gn-touch #lk-ui .lk-sub span, #stage.compact.fl-touch #lk-ui .lk-sub span, #stage.compact:has(#hhud.rd-on.touch) #lk-ui .lk-sub span { font-size:25px; line-height:1.26; } #stage.compact.gn-touch #lk-ui .pf, #stage.compact.fl-touch #lk-ui .pf { width:52px; height:52px; }
  #stage.compact #lk-ui .lk-sub span { font-size:27px; line-height:1.28; } #stage.compact #lk-ui .lk-sub b { font-size:18px; } #stage.compact #lk-ui .lk-sub b em { font-size:13px; } #stage.compact #lk-ui .pf { width:60px; height:60px; }
  #stage.compact #lk-ui .lk-bark { bottom:150px; font-size:20px; max-width:80%; }
`;
  const SAY = { $: null, cur: null, q: [], t: 0, barkT: 0, mod: null, pool: [{}, {}, {}, {}, {}] };
  K._sayDom = function (make) {
    if (!make) { if (SAY.$ && SAY.$.root.parentNode) SAY.$.root.parentNode.removeChild(SAY.$.root); SAY.$ = null; if (SAY.mod && this.H && this.H.mods) { const i = this.H.mods.indexOf(SAY.mod); if (i >= 0) this.H.mods.splice(i, 1); } return null; }
    const H = this.H || window.Heist, host = (H && H.stage) || document.getElementById('stage') || document.body;
    if (SAY.$ && SAY.$.root.parentNode === host) return SAY.$;
    if (SAY.$ && SAY.$.root.parentNode) SAY.$.root.parentNode.removeChild(SAY.$.root);
    if (!document.getElementById('lk-style')) { const st = document.createElement('style'); st.id = 'lk-style'; st.textContent = SAY_CSS; document.head.appendChild(st); }
    const root = document.createElement('div'); root.id = 'lk-ui';
    root.innerHTML = '<div class="lk-bark"><b></b><span></span></div><div class="lk-sub"><i class="pf"></i><div><b><i></i><em></em></b><span></span></div></div>';
    host.appendChild(root);
    const g = s => root.querySelector(s);
    return SAY.$ = { root, sub: g('.lk-sub'), pf: g('.lk-sub .pf'), nm: g('.lk-sub b i'), tag: g('.lk-sub b em'), tx: g('.lk-sub span'), bark: g('.lk-bark'), bn: g('.lk-bark b'), bt: g('.lk-bark span') };
  };
  function sayWho(who, o) { // -> [name, colour, face css | null]
    const VK = window.HVilla && HVilla.kit, c = K.CAST[who];
    if (c) return [o.name || c.name[lang()] || c.name.en, c.color, (K.castFace ? K.castFace(who) : null) || (VK && VK.faceCss && VK.FACES && VK.FACES[who] ? VK.faceCss(who) : null)]; // castFace: crewstory4c.js (null until crew4_faces.jpg has loaded); else a portrait in the crew's own table (Erez)
    if (K.IDS.indexOf(who) >= 0) { const ac = (VK && VK.ACC && VK.ACC[who]) || K.ACC[who]; return [o.name || tr('lk_n_' + who), ac, VK && VK.faceCss && VK.FACES && VK.FACES[who] ? VK.faceCss(who) : null]; }
    return [o.name || String(who || ''), o.color || '#ffffff', null];
  }
  function sayShow(L) {
    const $ = K._sayDom(true), w = sayWho(L.who, L);
    $.sub.setAttribute('style', w[2] || ('--ac:' + w[1])); $.sub.className = 'lk-sub on' + (w[2] ? '' : ' nopf') + (L.radio ? ' radio' : '') + (L.pa ? ' pa' : '');
    $.nm.textContent = w[0]; $.tag.textContent = L.tag || (L.pa ? tr('lk_pa') : L.radio ? tr('lk_radio') : ''); $.tx.textContent = L.text;
    if ((L.radio || L.pa) && !L.tag) { try { const A = window.HAudio; if (A && A.sfx) { if (A.sfxNames && A.sfxNames.indexOf('radioChirp') >= 0) A.sfx('radioChirp', { vol: L.pa ? 0.35 : 0.6 }); else if (!L.pa) A.sfx('beep', { vol: 0.12, pitch: 1.6 }); } } catch (e) {} }
    SAY.cur = L; SAY.t = L.dur;
  }
  function sayMod() {
    const H = K.H || window.Heist; if (!H || !H.mods) return;
    if (!SAY.mod) SAY.mod = { update(dt) { K._sayTick(dt); } };
    if (H.mods.indexOf(SAY.mod) < 0) H.mods.push(SAY.mod);
  }
  K._sayTick = function (dt) {
    const H = this.H || window.Heist, ts = H && H.timeScale > 0.05 ? H.timeScale : 1; dt = dt / ts; // slow motion does not stretch the lines
    if (SAY.barkT > 0) { SAY.barkT -= dt; if (SAY.barkT <= 0 && SAY.$) SAY.$.bark.classList.remove('on'); }
    if (!SAY.cur) return;
    SAY.t -= dt;
    if (SAY.t <= 0) { const nx = SAY.q.shift(); if (nx) sayShow(nx); else { SAY.cur = null; if (SAY.$) SAY.$.sub.classList.remove('on'); } }
  };
  K.say = function (who, text, o) {
    o = o || EMPTY; if (text === undefined || text === null || text === '') return 0;
    text = String(text); const fast = this.T.fast ? 6 : 1;
    const dur = (o.dur > 0 ? o.dur : clamp(1.15 + text.length * 0.058, 1.7, 7)) / fast;
    sayMod();
    if (o.bark) { // a small enemy line above the band: never queued, the newest wins
      const $ = this._sayDom(true), w = sayWho(who, o); $.bark.style.setProperty('--ac', w[1]); $.bn.textContent = w[0]; $.bt.textContent = text; $.bark.classList.add('on'); SAY.barkT = Math.min(dur, 2.4 / fast); return SAY.barkT;
    }
    let L = null; for (const c of SAY.pool) if (c !== SAY.cur && SAY.q.indexOf(c) < 0) { L = c; break; }
    L.who = who; L.text = text; L.name = o.name; L.color = o.color; L.radio = !!o.radio; L.pa = !!o.pa; L.tag = o.tag || ''; L.dur = dur;
    if (!SAY.cur) { sayShow(L); return dur; }
    // a queue of 2: a third waiting line pushes the oldest waiting one out, and the line on screen makes room
    while (SAY.q.length >= 2) SAY.q.shift();
    SAY.q.push(L); let wait = SAY.t; for (let i = 0; i < SAY.q.length - 1; i++) wait += SAY.q[i].dur;
    if (SAY.q.length >= 2) { const cut = 0.5 / fast; if (SAY.t > cut) { wait -= SAY.t - cut; SAY.t = cut; } }
    return wait + dur;
  };
  K.sayClear = function () { SAY.q.length = 0; SAY.cur = null; SAY.t = 0; SAY.barkT = 0; if (SAY.$) { SAY.$.sub.classList.remove('on'); SAY.$.bark.classList.remove('on'); } };
  K.saying = function () { return SAY.cur ? { who: SAY.cur.who, text: SAY.cur.text, left: SAY.t, queued: SAY.q.length } : null; };

  /* ============================================================ geometry builder
     One vertex format for every kit model: position, normal, uv (metres), color (linear), aRM (roughness, metalness,
     emissive x, lamp mix: 0 = always on, 1 = follows the look's lamps), aSg (1 = the uv addresses the sign atlas) and,
     on foliage, aSw (bend m, flutter m, phase). Everything of one prop is one mesh on the shared paint material. */
  let _M4 = null, _M4b = null;
  function Geo() {
    this.p = []; this.n = []; this.u = []; this.c = []; this.m = []; this.g = []; this.s = []; this.i = [];
    this._c = [0.5, 0.5, 0.5]; this._m = [0.75, 0, 0, 0]; this._g = 0; this._s = null; this.hasS = false;
    this.M = new TH.Matrix4(); this.N = new TH.Matrix3(); this.st = [];
    if (!_M4) { _M4 = new TH.Matrix4(); _M4b = new TH.Matrix4(); }
  }
  Geo.prototype = {
    col(c) { this._c = lin(c); return this; },
    rm(r, m, e, l) { this._m = [r, m || 0, e || 0, l || 0]; return this; },
    sway(w, f, ph) { this._s = w === undefined || w === null ? null : [w, f || 0, ph || 0]; return this; },
    push() { this.st.push(this.M.clone()); return this; },
    pop() { this.M.copy(this.st.pop()); this.N.getNormalMatrix(this.M); return this; },
    _mul(m) { this.M.multiply(m); this.N.getNormalMatrix(this.M); return this; },
    tr(x, y, z) { return this._mul(_M4.makeTranslation(x, y, z)); },
    ry(a) { return this._mul(_M4.makeRotationY(a)); }, rx(a) { return this._mul(_M4.makeRotationX(a)); }, rz(a) { return this._mul(_M4.makeRotationZ(a)); },
    sc(x, y, z) { return this._mul(_M4.makeScale(x, y === undefined ? x : y, z === undefined ? x : z)); },
    v(x, y, z, nx, ny, nz, u, w) {
      const e = this.M.elements, k = this.N.elements;
      this.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
      let X = k[0] * nx + k[3] * ny + k[6] * nz, Y = k[1] * nx + k[4] * ny + k[7] * nz, Z = k[2] * nx + k[5] * ny + k[8] * nz; const l = Math.hypot(X, Y, Z) || 1;
      this.n.push(X / l, Y / l, Z / l); this.u.push(u, w);
      const c = this._c, m = this._m, s = this._s; this.c.push(c[0], c[1], c[2]); this.m.push(m[0], m[1], m[2], m[3]); this.g.push(this._g);
      if (s) { this.s.push(s[0], s[1], s[2]); this.hasS = true; } else this.s.push(0, 0, 0);
      return this.p.length / 3 - 1;
    },
    // a flat quad a b c d (counter-clockwise seen from its front); uv = [u0, v0, u1, v1] or planar metres
    quad(a, b, c, d, uv) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), P = [a, b, c, d]; let i0 = 0;
      for (let k = 0; k < 4; k++) { const q = P[k]; let u, w;
        if (uv) { u = (k === 1 || k === 2) ? uv[2] : uv[0]; w = k >= 2 ? uv[3] : uv[1]; }
        else if (ay >= ax && ay >= az) { u = q[0]; w = q[2]; } else if (ax >= az) { u = q[2]; w = q[1]; } else { u = q[0]; w = q[1]; }
        const id = this.v(q[0], q[1], q[2], nx, ny, nz, u, w); if (!k) i0 = id; }
      this.i.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); return this;
    },
    tri(a, b, c) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const i0 = this.v(a[0], a[1], a[2], nx, ny, nz, a[0] + a[2], a[1]); this.v(b[0], b[1], b[2], nx, ny, nz, b[0] + b[2], b[1]); this.v(c[0], c[1], c[2], nx, ny, nz, c[0] + c[2], c[1]);
      this.i.push(i0, i0 + 1, i0 + 2); return this;
    },
    // a quad showing a cell of the sign atlas: a = bottom left, b = bottom right, c = top right, d = top left (seen from the front)
    sign(name, a, b, c, d, keep) {
      const r = AT[name] || AT.ad0, pc = this._c, pg = this._g; if (!keep) this._c = WHITE; this._g = 1;
      this.quad(a, b, c, d, [(r[0] + 3) / AW, 1 - (r[1] + r[3] - 3) / AH, (r[0] + r[2] - 3) / AW, 1 - (r[1] + 3) / AH]); this._c = pc; this._g = pg; return this;
    },
    // a box centred on x / z with its base at y0; o { t: [kx, kz] top scale, tx, tz top shift, skip: letters of b t l r f k }
    box(cx, y0, cz, w, h, d, o) {
      o = o || EMPTY; const hw = w / 2, hd = d / 2, kx = o.t ? o.t[0] : 1, kz = o.t ? o.t[1] : 1, sx = o.tx || 0, sz = o.tz || 0, y1 = y0 + h, sk = o.skip || '';
      const A0 = [cx - hw, y0, cz - hd], B0 = [cx + hw, y0, cz - hd], C0 = [cx + hw, y0, cz + hd], D0 = [cx - hw, y0, cz + hd];
      const A1 = [cx + sx - hw * kx, y1, cz + sz - hd * kz], B1 = [cx + sx + hw * kx, y1, cz + sz - hd * kz], C1 = [cx + sx + hw * kx, y1, cz + sz + hd * kz], D1 = [cx + sx - hw * kx, y1, cz + sz + hd * kz];
      if (sk.indexOf('f') < 0) this.quad(D0, C0, C1, D1); if (sk.indexOf('k') < 0) this.quad(B0, A0, A1, B1);
      if (sk.indexOf('l') < 0) this.quad(C0, B0, B1, C1); if (sk.indexOf('r') < 0) this.quad(A0, D0, D1, A1);
      if (sk.indexOf('t') < 0) this.quad(D1, C1, B1, A1); if (sk.indexOf('b') < 0) this.quad(A0, B0, C0, D0);
      return this;
    },
    // joins two rings of n + 1 vertices (the seam vertex is doubled); the winding follows the vertex normals
    _strip(i0, i1, n) {
      const p = this.p, nn = this.n; let fl = false;
      for (let j = 0; j < n; j++) { const a = (i0 + j) * 3, b = (i0 + j + 1) * 3, c = (i1 + j + 1) * 3, d = (i1 + j) * 3; // the quad's normal from its diagonals (a pole collapses one edge)
        const ux = p[c] - p[a], uy = p[c + 1] - p[a + 1], uz = p[c + 2] - p[a + 2], vx = p[d] - p[b], vy = p[d + 1] - p[b + 1], vz = p[d + 2] - p[b + 2];
        const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx; if (fx * fx + fy * fy + fz * fz < 1e-14) continue;
        fl = fx * (nn[a] + nn[c]) + fy * (nn[a + 1] + nn[c + 1]) + fz * (nn[a + 2] + nn[c + 2]) < 0; break; }
      for (let j = 0; j < n; j++) { const A = i0 + j, B = i0 + j + 1, C = i1 + j + 1, D = i1 + j; if (fl) this.i.push(B, A, D, B, D, C); else this.i.push(A, B, C, A, C, D); }
    },
    // a cylinder / cone up +y from (cx, y0, cz); o { caps: 'b' 't' 'bt' '' (default 't'), a0, a1 }
    cyl(cx, y0, cz, r0, r1, h, seg, o) {
      o = o || EMPTY; seg = seg || 8; const a0 = o.a0 || 0, a1 = o.a1 === undefined ? 6.28318531 : o.a1, caps = o.caps === undefined ? 't' : o.caps, sl = (r0 - r1) / (h || 1);
      const i0 = this.p.length / 3;
      for (let r = 0; r < 2; r++) for (let j = 0; j <= seg; j++) { const a = a0 + (a1 - a0) * j / seg, c = Math.cos(a), s = Math.sin(a), R = r ? r1 : r0; this.v(cx + c * R, y0 + r * h, cz + s * R, c, sl, s, a * Math.max(r0, r1), r * h); }
      this._strip(i0, i0 + seg + 1, seg);
      for (const side of caps) { const top = side === 't', R = top ? r1 : r0, y = top ? y0 + h : y0; if (R < 1e-4) continue; const c0 = this.v(cx, y, cz, 0, top ? 1 : -1, 0, cx, cz);
        for (let j = 0; j <= seg; j++) { const a = a0 + (a1 - a0) * j / seg; this.v(cx + Math.cos(a) * R, y, cz + Math.sin(a) * R, 0, top ? 1 : -1, 0, cx + Math.cos(a) * R, cz + Math.sin(a) * R); }
        for (let j = 0; j < seg; j++) { if (top) this.i.push(c0, c0 + j + 2, c0 + j + 1); else this.i.push(c0, c0 + j + 1, c0 + j + 2); } }
      return this;
    },
    // a tube along a polyline; r = number | [per point] | fn(k 0..1); o { cap0, cap1 }
    tube(pts, r, seg, o) {
      o = o || EMPTY; seg = seg || 6; const n = pts.length, rr = k => (typeof r === 'function' ? r(k) : Array.isArray(r) ? r[Math.round(k * (n - 1))] : r);
      let nx = 0, ny = 0, nz = 0, first = -1, prev = -1, len = 0;
      for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
        if (i === 0) { if (Math.abs(ty) < 0.9) { nx = -tz; ny = 0; nz = tx; } else { nx = 1; ny = 0; nz = 0; } }
        const d = nx * tx + ny * ty + nz * tz; nx -= tx * d; ny -= ty * d; nz -= tz * d; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, R = rr(n > 1 ? i / (n - 1) : 0), p = pts[i];
        if (i) len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
        const i0 = this.p.length / 3;
        for (let j = 0; j <= seg; j++) { const an = j / seg * 6.28318531, c = Math.cos(an), s = Math.sin(an), ox = nx * c + bx * s, oy = ny * c + by * s, oz = nz * c + bz * s; this.v(p[0] + ox * R, p[1] + oy * R, p[2] + oz * R, ox, oy, oz, an * R, len); }
        if (prev >= 0) this._strip(prev, i0, seg); else first = i0; prev = i0;
        if ((i === 0 && o.cap0) || (i === n - 1 && o.cap1)) { const sg = i === 0 ? -1 : 1, c0 = this.v(p[0], p[1], p[2], tx * sg, ty * sg, tz * sg, 0, 0);
          for (let j = 0; j <= seg; j++) { const an = j / seg * 6.28318531, c = Math.cos(an), s = Math.sin(an); this.v(p[0] + (nx * c + bx * s) * R, p[1] + (ny * c + by * s) * R, p[2] + (nz * c + bz * s) * R, tx * sg, ty * sg, tz * sg, c * R, s * R); }
          for (let j = 0; j < seg; j++) { if (sg > 0) this.i.push(c0, c0 + j + 1, c0 + j + 2); else this.i.push(c0, c0 + j + 2, c0 + j + 1); } }
      }
      void first; return this;
    },
    // an ellipsoid; o { t0, t1 } polar range (0 = top, PI = bottom)
    sph(cx, cy, cz, rx, ry, rz, seg, rings, o) {
      o = o || EMPTY; seg = seg || 8; rings = rings || 5; const t0 = o.t0 || 0, t1 = o.t1 === undefined ? Math.PI : o.t1; let prev = -1;
      for (let r = 0; r <= rings; r++) { const th = t0 + (t1 - t0) * r / rings, st = Math.sin(th), ct = Math.cos(th), i0 = this.p.length / 3;
        for (let j = 0; j <= seg; j++) { const a = j / seg * 6.28318531, c = Math.cos(a), s = Math.sin(a); this.v(cx + c * st * rx, cy + ct * ry, cz + s * st * rz, c * st / rx, ct / ry, s * st / rz, a * rx, th * ry); }
        if (prev >= 0) this._strip(prev, i0, seg); prev = i0; }
      return this;
    },
    // skins rings of equally many points (ring[k] = [x, y, z]); o { closed (the ring wraps), flat, cap0, cap1, out: [x, y, z] a point
    // the surface faces away from (default: the centre of all rings) }
    loft(rings, o) {
      o = o || EMPTY; const R = rings.length, n0 = rings[0].length, n = o.closed ? n0 + 1 : n0, g = (r, k) => rings[clamp(r, 0, R - 1)][o.closed ? ((k % n0) + n0) % n0 : clamp(k, 0, n0 - 1)];
      let ox = 0, oy = 0, oz = 0; if (o.out) { ox = o.out[0]; oy = o.out[1]; oz = o.out[2]; } else { let c = 0; for (const rg of rings) for (const q of rg) { ox += q[0]; oy += q[1]; oz += q[2]; c++; } ox /= c; oy /= c; oz /= c; }
      if (o.flat) { for (let r = 0; r < R - 1; r++) for (let k = 0; k < n - 1; k++) { const a = g(r, k), b = g(r, k + 1), c = g(r + 1, k + 1), d = g(r + 1, k);
          const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], mx = (a[0] + c[0]) / 2 - ox, my = (a[1] + c[1]) / 2 - oy, mz = (a[2] + c[2]) / 2 - oz;
          if ((uy * vz - uz * vy) * mx + (uz * vx - ux * vz) * my + (ux * vy - uy * vx) * mz >= 0) this.quad(a, b, c, d); else this.quad(b, a, d, c); } }
      else { let prev = -1, vv = 0;
        for (let r = 0; r < R; r++) { const i0 = this.p.length / 3; let uu = 0;
          if (r) { const a = g(r, 0), b = g(r - 1, 0); vv += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
          for (let k = 0; k < n; k++) { const q = g(r, k), a = g(r, k - 1), b = g(r, k + 1), c = g(r - 1, k), d = g(r + 1, k);
            const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2];
            let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * (q[0] - ox) + ny * (q[1] - oy) + nz * (q[2] - oz) < 0) { nx = -nx; ny = -ny; nz = -nz; }
            if (k) { const pq = g(r, k - 1); uu += Math.hypot(q[0] - pq[0], q[1] - pq[1], q[2] - pq[2]); }
            this.v(q[0], q[1], q[2], nx, ny, nz, uu, vv); }
          if (prev >= 0) this._strip(prev, i0, n - 1); prev = i0; } }
      for (const e of [o.cap0 ? 0 : -1, o.cap1 ? R - 1 : -1]) { if (e < 0) continue; const rg = rings[e]; let cx = 0, cy = 0, cz = 0; for (const q of rg) { cx += q[0]; cy += q[1]; cz += q[2]; } cx /= n0; cy /= n0; cz /= n0;
        for (let k = 0; k < n0; k++) { const a = rg[k], b = rg[(k + 1) % n0], C = [cx, cy, cz]; const ux = a[0] - cx, uy = a[1] - cy, uz = a[2] - cz, vx = b[0] - cx, vy = b[1] - cy, vz = b[2] - cz;
          if ((uy * vz - uz * vy) * (cx - ox) + (uz * vx - ux * vz) * (cy - oy) + (ux * vy - uy * vx) * (cz - oz) >= 0) this.tri(C, a, b); else this.tri(C, b, a); } }
      return this;
    },
    // a side profile [[z, y], ...] (a closed polygon) extruded from x0 to x1, with both end caps; o { caps: false, smooth }
    extrude(prof, x0, x1, o) {
      o = o || EMPTY; const n = prof.length; let area = 0; for (let k = 0; k < n; k++) { const a = prof[k], b = prof[(k + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
      const ccw = area > 0; // counter-clockwise in (z, y) seen from +x
      for (let k = 0; k < n; k++) { const a = prof[k], b = prof[(k + 1) % n]; const A0 = [x0, a[1], a[0]], B0 = [x0, b[1], b[0]], A1 = [x1, a[1], a[0]], B1 = [x1, b[1], b[0]]; if (ccw) this.quad(A1, B1, B0, A0); else this.quad(A0, B0, B1, A1); }
      if (o.caps !== false) { const pts = prof.map(q => new TH.Vector2(q[0], q[1])), tris = TH.ShapeUtils.triangulateShape(pts, []);
        for (const x of [x0, x1]) { const nx = x === x1 ? 1 : -1, i0 = this.p.length / 3; for (const q of prof) this.v(x, q[1], q[0], nx, 0, 0, q[0], q[1]);
          for (const t3 of tris) { const A = prof[t3[0]], B = prof[t3[1]], C = prof[t3[2]], cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if ((cr < 0) === (x === x1)) this.i.push(i0 + t3[0], i0 + t3[1], i0 + t3[2]); else this.i.push(i0 + t3[0], i0 + t3[2], i0 + t3[1]); } } }
      return this;
    },
    // merges another builder, placed with the current transform
    add(o) {
      const e = this.M.elements, k = this.N.elements, i0 = this.p.length / 3, P = o.p, Nn = o.n;
      for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], nx = Nn[i], ny = Nn[i + 1], nz = Nn[i + 2];
        this.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
        const X = k[0] * nx + k[3] * ny + k[6] * nz, Y = k[1] * nx + k[4] * ny + k[7] * nz, Z = k[2] * nx + k[5] * ny + k[8] * nz, l = Math.hypot(X, Y, Z) || 1; this.n.push(X / l, Y / l, Z / l); }
      for (const [a, b] of [[this.u, o.u], [this.c, o.c], [this.m, o.m], [this.g, o.g], [this.s, o.s]]) for (let i = 0; i < b.length; i++) a.push(b[i]);
      for (let i = 0; i < o.i.length; i++) this.i.push(o.i[i] + i0); if (o.hasS) this.hasS = true; return this;
    },
    // multiplies the colour of every vertex so far by k where its height is under y1 (a soft grounding shade), fading to 1 at y1
    shade(y1, k) { const p = this.p, c = this.c; for (let i = 0; i < p.length; i += 3) { const f = lerp(k, 1, clamp(p[i + 1] / y1, 0, 1)); c[i] *= f; c[i + 1] *= f; c[i + 2] *= f; } return this; },
    get tris() { return this.i.length / 3; },
    build() {
      const T = TH, g = new T.BufferGeometry(), nv = this.p.length / 3, f = (a, n) => new T.BufferAttribute(new Float32Array(a), n);
      g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aRM', f(this.m, 4)); g.setAttribute('aSg', f(this.g, 1));
      if (this.hasS) g.setAttribute('aSw', f(this.s, 3));
      g.setIndex(new T.BufferAttribute(nv > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); g.computeBoundingBox(); g.computeBoundingSphere();
      K._geos.push(g); return g;
    },
  };
  const WHITE = [1, 1, 1];
  K.geo = () => new Geo();
  // a mesh of a builder on a kit material: mesh(geo, 'paint' | 'paint2' | 'leaf' | a material)
  K.mesh = function (g, mat) {
    const T = TH, geo = g.isBufferGeometry ? g : g.build(), m = !mat ? this.mat.paint : typeof mat === 'string' ? this.mat[mat] : mat, me = new T.Mesh(geo, m);
    me.castShadow = !m.transparent; me.receiveShadow = true; if (m.userData.lkDepth) me.customDepthMaterial = m.userData.lkDepth; return me;
  };

  /* ============================================================ the sign atlas (ads, liveries, labels, tags; everything invented) */
  const AW = 2048, AH = 1280;
  const AT = { vega: [1536, 512, 512, 128], truck: [0, 640, 512, 192], bus: [512, 640, 256, 192], loo: [768, 640, 128, 128], haz: [896, 640, 128, 128], stripe: [1024, 640, 128, 128], mil: [1152, 640, 256, 128],
    podlbl: [1408, 640, 256, 64], street0: [1664, 640, 256, 64], street1: [1664, 704, 256, 64], street2: [1664, 768, 256, 64], shield: [1920, 640, 128, 128], jackals: [0, 832, 384, 384], cobras: [384, 832, 384, 384], sofa: [768, 832, 512, 256],
    tag1: [768, 1088, 256, 128], tag2: [1024, 1088, 256, 128], tag3: [1280, 832, 256, 128], orchid: [1280, 960, 384, 128], salvage: [1536, 832, 512, 128], menu: [1280, 1088, 256, 128], nesher: [1664, 960, 384, 128], arrow: [1536, 1088, 128, 128], white: [1672, 1096, 48, 48] };
  for (let i = 0; i < 8; i++) AT['ad' + i] = [(i % 4) * 512, Math.floor(i / 4) * 256, 512, 256];
  for (let i = 0; i < 6; i++) AT['cont' + i] = [i * 256, 512, 256, 128];
  for (let i = 0; i < 2; i++) AT['plate' + i] = [1408 + i * 128, 704, 128, 64];
  const FONT = (px, w) => (w || 900) + ' ' + px + 'px "Secular One", "Rubik", "Arial Hebrew", system-ui, sans-serif';
  const adFile = () => 'm4/ads' + (K.q === 'high' ? '' : '_lo') + '.jpg';   // the billboards' pictures; HLAKit.T.noAds = true keeps the drawn cards
  const adSheet = () => { if (K.T.noAds) return null; const r = IMG[adFile()]; return r && r.ok ? r.im : null; };
  function drawAtlas(c) {
    const he = lang() === 'he', r = rng(9);
    const cell = (name, f) => { const a = AT[name]; c.save(); c.beginPath(); c.rect(a[0], a[1], a[2], a[3]); c.clip(); c.translate(a[0], a[1]); f(a[2], a[3]); c.restore(); };
    const txt = (s, x, y, px, col, al, w, maxW) => { c.font = FONT(px, w); c.fillStyle = col; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.direction = /[֐-׿]/.test(s) ? 'rtl' : 'ltr'; if (maxW) c.fillText(s, x, y, maxW); else c.fillText(s, x, y); };
    const grad = (w, h, a, b, ang) => { const g = c.createLinearGradient(0, 0, ang ? w : 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h); };
    const wear = (w, h, k) => { for (let i = 0; i < 40 * k; i++) { c.fillStyle = 'rgba(' + (r() > 0.5 ? '255,255,255' : '40,30,20') + ',' + (0.02 + r() * 0.05) + ')'; const x = r() * w, y = r() * h; c.fillRect(x, y, 2 + r() * 60, 1 + r() * 3); } };
    // ---- eight billboard ads (title, line, brand)
    const ADS = [['#0d5a2a', '#7ee04a', '#e9ffd0', '#ffffff'], ['#102a66', '#1e58c8', '#ffd23f', '#ffffff'], ['#3a1848', '#b86ad8', '#ffe9b0', '#ffffff'], ['#c8401c', '#ff9a3a', '#fff4d8', '#1a0c06'],
      ['#101014', '#2c2c36', '#ff4d6a', '#ffffff'], ['#08080a', '#20142c', '#c9a0ff', '#e8e0f0'], ['#f2c21a', '#ff8a1a', '#3a1a08', '#3a1a08'], ['#0a2a4a', '#ff5a8a', '#ffe14a', '#ffffff']];
    // Each has a picture under its words (a generated photograph with no writing in it: the sheet m4/ads.jpg, 4 x 2 cells, the
    // subject on the left); the words sit on the right over a wash of the ad's own colour. Until the sheet is in, the drawn card.
    const AP = adSheet(), wash = (hex, a) => 'rgba(' + parseInt(hex.slice(1, 3), 16) + ',' + parseInt(hex.slice(3, 5), 16) + ',' + parseInt(hex.slice(5, 7), 16) + ',' + a + ')';
    for (let i = 0; i < 8; i++) cell('ad' + i, (w, h) => {
      const A = ADS[i]; grad(w, h, A[0], A[1], 1);
      if (AP) { const sw = AP.width / 4, sh = AP.height / 2; c.drawImage(AP, (i % 4) * sw, Math.floor(i / 4) * sh, sw, sh, 0, 0, w, h);
        const g = c.createLinearGradient(w * 0.27, 0, w * 0.6, 0); g.addColorStop(0, wash(A[0], 0)); g.addColorStop(1, wash(A[0], 0.86)); c.fillStyle = g; c.fillRect(0, 0, w, h); }
      else { c.globalAlpha = 0.16; c.fillStyle = '#fff'; c.beginPath(); c.arc(he ? 90 : w - 90, h * 0.42, 150, 0, 6.3); c.fill(); c.beginPath(); c.arc(he ? 60 : w - 60, h * 0.5, 80, 0, 6.3); c.fill(); c.globalAlpha = 1;
        if (i === 0) { c.fillStyle = '#b8f060'; c.beginPath(); c.moveTo(60, 60); c.lineTo(150, 60); c.lineTo(135, 215); c.lineTo(75, 215); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.fillRect(100, 22, 8, 60); }
        if (i === 7) { c.strokeStyle = '#ffe14a'; c.lineWidth = 7; c.beginPath(); c.arc(92, 128, 70, 0, 6.3); c.stroke(); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; c.beginPath(); c.moveTo(92, 128); c.lineTo(92 + Math.cos(a) * 70, 128 + Math.sin(a) * 70); c.stroke(); } } }
      const x = AP ? w * 0.69 : (i === 0 || i === 7) ? w * 0.62 : w / 2, mw = AP ? 0.58 : 0.7;
      const lite = hex => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16) > 400, shade = on => { c.shadowColor = on ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0)'; c.shadowBlur = on ? 7 : 0; c.shadowOffsetY = on ? 1 : 0; };
      shade(AP && lite(A[2])); txt(tr('lk_ad' + i + 'a'), x, h * 0.3, AP ? 54 : 62, A[2], 'center', 900, w * mw); shade(AP && lite(A[3])); txt(tr('lk_ad' + i + 'b'), x, h * 0.6, AP ? 23 : 26, A[3], 'center', 700, w * (mw + 0.02)); shade(false);
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, h - 44, w, 44); txt(tr('lk_ad' + i + 'c'), w / 2, h - 21, 22, '#ffffff', 'center', 800, w * 0.9); wear(w, h, 0.6);
    });
    // ---- shipping lines
    const LINES = [['PELICANO', '#b8321e', '#fff'], ['KESHET LINE', '#1c4f8a', '#ffd23f'], ['OKTO CARGO', '#2a6a3a', '#fff'], ['HALVA SHIPPING', '#d8c8a0', '#5a2a10'], ['MAZAL MARU', '#e08a1a', '#1a1a1a'], ['NORD-YAM', '#5a6068', '#e8e8e8']];
    LINES.forEach((L, i) => cell('cont' + i, (w, h) => { c.fillStyle = L[1]; c.fillRect(0, 0, w, h); txt(L[0], w / 2, h * 0.46, 34, L[2], 'center', 900, w * 0.9); c.fillStyle = L[2]; c.fillRect(20, h - 30, w - 40, 5); txt('SAN PELICANO · ' + (1000 + Math.floor(r() * 8999)), w / 2, h - 13, 12, L[2], 'center', 700); }));
    cell('vega', (w, h) => { grad(w, h, '#e8dcc0', '#d2c29a'); c.fillStyle = '#8a1e1a'; c.fillRect(0, 0, w, 12); c.fillRect(0, h - 12, w, 12); txt('VEGA & NOBODY', w / 2, h * 0.42, 50, '#1e2a3a', 'center', 900, w * 0.92); txt(he ? 'מוסך · פחחות · שאלות לא שואלים' : 'AUTO · BODY WORK · NO QUESTIONS', w / 2, h * 0.76, 19, '#8a1e1a', 'center', 800, w * 0.9); wear(w, h, 1); });
    cell('truck', (w, h) => { grad(w, h, '#ffd23f', '#ff9a1a'); c.fillStyle = '#c8321e'; c.beginPath(); c.arc(86, h / 2, 62, 0, 6.3); c.fill(); c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(86, h / 2, 46, 0.3, 3.4); c.fill(); c.fillStyle = '#5a2a8a'; c.beginPath(); c.ellipse(86, h / 2 + 8, 30, 12, 0.2, 0, 6.3); c.fill();
      txt(tr('lk_truck'), w * 0.62, h * 0.38, 58, '#3a1408', 'center', 900, w * 0.62); txt(tr('lk_truck2'), w * 0.62, h * 0.74, 22, '#8a1e1a', 'center', 800, w * 0.62); });
    cell('bus', (w, h) => { grad(w, h, '#14324a', '#0a1a2a'); txt(tr('lk_bus'), w / 2, 40, 26, '#ffd23f', 'center', 900, w * 0.9); c.strokeStyle = '#4da3ff'; c.lineWidth = 4; c.beginPath(); c.moveTo(30, 90); c.lineTo(90, 120); c.lineTo(150, 100); c.lineTo(226, 150); c.stroke(); for (const q of [[30, 90], [90, 120], [150, 100], [226, 150]]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(q[0], q[1], 7, 0, 6.3); c.fill(); } txt('99', w / 2, 168, 26, '#ffffff', 'center', 900); });
    cell('loo', (w, h) => { c.fillStyle = '#e8ecf0'; c.fillRect(0, 0, w, h); txt(tr('lk_loo'), w / 2, 40, 22, '#1e4a8a', 'center', 900, w * 0.9); c.fillStyle = '#1e4a8a'; c.beginPath(); c.arc(w / 2, 76, 11, 0, 6.3); c.fill(); c.fillRect(w / 2 - 12, 90, 24, 30); });
    cell('haz', (w, h) => { c.fillStyle = '#c8281e'; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2); c.rotate(Math.PI / 4); c.fillStyle = '#ffe14a'; c.fillRect(-40, -40, 80, 80); c.strokeStyle = '#111'; c.lineWidth = 4; c.strokeRect(-40, -40, 80, 80); c.restore();
      c.fillStyle = '#c8281e'; c.beginPath(); c.moveTo(w / 2, 34); c.bezierCurveTo(w / 2 + 30, 60, w / 2 + 16, 92, w / 2, 94); c.bezierCurveTo(w / 2 - 22, 92, w / 2 - 26, 66, w / 2 - 8, 58); c.bezierCurveTo(w / 2 - 6, 70, w / 2 + 4, 66, w / 2, 34); c.fill(); });
    cell('stripe', (w, h) => { c.fillStyle = '#f2c21a'; c.fillRect(0, 0, w, h); c.fillStyle = '#141414'; for (let x = -h; x < w; x += 44) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 22, h); c.lineTo(x + 22 + h, 0); c.lineTo(x + h, 0); c.fill(); } });
    cell('mil', (w, h) => { c.fillStyle = '#4a5238'; c.fillRect(0, 0, w, h); txt('HAMSA 7.62 · LOT 0613', w / 2, 34, 20, '#d8d2a0', 'center', 800, w * 0.9); txt(he ? 'זהירות: כבד' : 'CAUTION: HEAVY', w / 2, 68, 22, '#d8d2a0', 'center', 900, w * 0.9); txt('J-SALVAGE EXPORT', w / 2, 102, 16, '#b8b280', 'center', 700); wear(w, h, 0.5); });
    cell('podlbl', (w, h) => { c.fillStyle = '#16121c'; c.fillRect(0, 0, w, h); txt(tr('lk_pod'), w / 2, h / 2, 17, '#c9a0ff', 'center', 800, w * 0.92); });
    [['ORCHID BLVD', '#1e5a3a'], ['WASH ST', '#1e5a3a'], ['VAN DORA AVE', '#1e3a6a']].forEach((s, i) => cell('street' + i, (w, h) => { c.fillStyle = s[1]; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(4, 4, w - 8, h - 8); txt(s[0], w / 2, h / 2 + 1, 30, '#ffffff', 'center', 800, w * 0.88); }));
    cell('shield', (w, h) => { c.fillStyle = '#1e3a6a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(20, 18); c.lineTo(w - 20, 18); c.lineTo(w - 26, 80); c.quadraticCurveTo(w / 2, 124, 26, 80); c.closePath(); c.fill(); txt('99', w / 2, 62, 52, '#1e3a6a', 'center', 900); });
    for (let i = 0; i < 2; i++) cell('plate' + i, (w, h) => { c.fillStyle = '#f4f0e4'; c.fillRect(0, 0, w, h); txt(['7GEF613', '4VGA099'][i], w / 2, h / 2 + 4, 26, '#1e2a5a', 'center', 900, w * 0.9); txt('SAN PELICANO', w / 2, 10, 9, '#c8321e', 'center', 800); });
    cell('orchid', (w, h) => { c.fillStyle = '#0c0a12'; c.fillRect(0, 0, w, h); txt('THE ORCHID', w / 2, h * 0.44, 44, '#e8d8ff', 'center', 400, w * 0.9); txt(he ? 'מועדון חברים · אין כניסה' : 'MEMBERS ONLY', w / 2, h * 0.8, 16, '#b07cff', 'center', 700); });
    cell('salvage', (w, h) => { grad(w, h, '#2a2420', '#181412'); txt('JACKAL SALVAGE', w / 2, h * 0.42, 54, '#e8702a', 'center', 900, w * 0.92); txt(he ? 'קונים הכל · מוכרים הכל · לא שואלים' : 'WE BUY ANYTHING · WE SELL ANYTHING', w / 2, h * 0.78, 18, '#d8c8b0', 'center', 800, w * 0.9); wear(w, h, 1.4); });
    cell('menu', (w, h) => { c.fillStyle = '#1a1a1a'; c.fillRect(0, 0, w, h); const M = he ? ['סביח טאקו 9$', 'לימונענע 6$', 'מיץ ירוק 19$'] : ['SABICH TACO $9', 'LEMON-MINT $6', 'GREEN JUICE $19']; M.forEach((s, k) => txt(s, w / 2, 26 + k * 38, 24, k === 2 ? '#7ee04a' : '#ffe9a0', 'center', 800, w * 0.9)); });
    cell('nesher', (w, h) => { c.clearRect(0, 0, w, h); txt('מלך הספה', w / 2, h / 2, 70, '#f4f4f4', 'center', 900, w * 0.94); });
    cell('arrow', (w, h) => { c.fillStyle = '#f2c21a'; c.fillRect(0, 0, w, h); c.fillStyle = '#141414'; c.beginPath(); c.moveTo(20, 64); c.lineTo(70, 20); c.lineTo(70, 48); c.lineTo(108, 48); c.lineTo(108, 80); c.lineTo(70, 80); c.lineTo(70, 108); c.closePath(); c.fill(); });
    cell('white', (w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); });
    // ---- graffiti on a clear ground (the gangs' emblems and Dolev's tag)
    const spray = (f, col, lw) => { c.save(); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.shadowColor = col; c.shadowBlur = lw * 0.9; f(); c.restore(); };
    const drips = (w, h, col, k) => { c.strokeStyle = col; c.lineCap = 'round'; for (let i = 0; i < k; i++) { c.lineWidth = 2 + r() * 3; const x = w * (0.15 + r() * 0.7), y = h * (0.55 + r() * 0.2); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 20 + r() * 60); c.stroke(); } };
    cell('jackals', (w, h) => { c.clearRect(0, 0, w, h);
      const wrench = (x0, y0, x1, y1) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); const a = Math.atan2(y1 - y0, x1 - x0); c.save(); c.translate(x1, y1); c.rotate(a); c.beginPath(); c.arc(14, 0, 22, 0.7, 5.58); c.stroke(); c.restore(); };
      spray(() => { wrench(150, 250, 96, 60); wrench(234, 250, 288, 60); }, '#e8702a', 20);                               // two wrenches = the ears
      spray(() => { c.beginPath(); c.moveTo(110, 170); c.lineTo(274, 170); c.lineTo(192, 330); c.closePath(); c.fill(); }, '#141210', 6);         // the head
      spray(() => { c.beginPath(); c.moveTo(110, 170); c.lineTo(274, 170); c.lineTo(192, 330); c.closePath(); c.stroke(); }, '#e8702a', 9);
      spray(() => { c.beginPath(); c.moveTo(146, 208); c.lineTo(178, 222); c.moveTo(238, 208); c.lineTo(206, 222); c.stroke(); c.beginPath(); c.arc(192, 304, 7, 0, 6.3); c.fill(); }, '#ffd23f', 8);
      txt('JACKALS', w / 2, h - 26, 40, '#e8702a', 'center', 900); drips(w, h, '#e8702a', 5); });
    cell('cobras', (w, h) => { c.clearRect(0, 0, w, h);
      spray(() => { c.strokeRect(160, 70, 64, 250); for (let y = 100; y < 310; y += 34) { c.beginPath(); c.moveTo(160, y); c.lineTo(224, y); c.stroke(); } }, '#1a1e1a', 8);                          // the tower
      spray(() => { c.beginPath(); c.moveTo(120, 318); c.bezierCurveTo(300, 300, 300, 250, 192, 240); c.bezierCurveTo(90, 230, 90, 180, 192, 170); c.bezierCurveTo(290, 160, 280, 110, 200, 96); c.stroke(); }, '#5dff7a', 18);  // the coil
      spray(() => { c.beginPath(); c.ellipse(190, 70, 44, 30, -0.2, 0, 6.3); c.fill(); }, '#5dff7a', 4); spray(() => { c.beginPath(); c.arc(176, 64, 5, 0, 6.3); c.arc(204, 62, 5, 0, 6.3); c.fill(); c.beginPath(); c.moveTo(190, 92); c.lineTo(184, 118); c.moveTo(190, 92); c.lineTo(198, 118); c.stroke(); }, '#101410', 4);
      txt('COBRAS', w / 2, h - 26, 40, '#5dff7a', 'center', 900); drips(w, h, '#5dff7a', 5); });
    cell('sofa', (w, h) => { c.clearRect(0, 0, w, h); spray(() => { c.font = FONT(120, 900); c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.strokeText('מלך הספה', w / 2, h * 0.46); }, '#141414', 16); txt('מלך הספה', w / 2, h * 0.46, 120, '#f4f4f4', 'center', 900);
      spray(() => { c.beginPath(); c.moveTo(196, 30); c.lineTo(216, 62); c.lineTo(240, 26); c.lineTo(264, 62); c.lineTo(288, 26); c.lineTo(312, 62); c.lineTo(332, 30); c.stroke(); }, '#ffd23f', 9); drips(w, h, '#f4f4f4', 6); });
    const TAGS = [['WASH 99', '#4da3ff'], [he ? 'אין חניה' : 'NO PARKING', '#ff4d6a'], ['SUNNY ♥ NOBODY', '#ffd23f']];
    TAGS.forEach((g, i) => cell('tag' + (i + 1), (w, h) => { c.clearRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2); c.rotate(-0.06 + i * 0.05); spray(() => { c.font = FONT(44, 900); c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText(g[0], 0, 0, w * 0.9); }, '#101010', 9); txt(g[0], 0, 0, 44, g[1], 'center', 900, w * 0.9); c.restore(); }));
  }
  K.atlas = function () {
    if (this._texC.atlas) return this._texC.atlas;
    const k = this.q === 'high' ? 1 : 0.5;
    const tx = this.ctex(AW * k, AH * k, c => { c.fillStyle = '#808080'; c.fillRect(0, 0, AW * k, AH * k); c.save(); c.scale(k, k); drawAtlas(c); c.restore(); }, { clamp: true });
    tx.premultiplyAlpha = true; tx.needsUpdate = true; this._texC.atlas = tx;
    // the billboards' pictures arrive later: the atlas is drawn again once
    if (!this.T.noAds && !adSheet()) whenImg(adFile(), im => { if (im && K._texC.atlas === tx) { const c = tx.userData.ctx; c.save(); c.scale(k, k); drawAtlas(c); c.restore(); tx.needsUpdate = true; } });
    // fonts that arrive later redraw it once
    try { if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (K._texC.atlas === tx) { const c = tx.userData.ctx; c.save(); c.scale(k, k); drawAtlas(c); c.restore(); tx.needsUpdate = true; } }); } catch (e) {}
    return tx;
  };
  K.SIGNS = AT;
  K.signUV = name => { const r = AT[name] || AT.ad0; return [(r[0] + 3) / AW, 1 - (r[1] + r[3] - 3) / AH, (r[0] + r[2] - 3) / AW, 1 - (r[1] + 3) / AH]; };

  /* ============================================================ materials */
  const SWAY_PARS = 'attribute vec3 aSw; uniform float lkTime; uniform vec2 lkWind;\n';
  const SWAY_V = `
  { vec4 lkO = modelMatrix[3];
    vec3 lkW = ( vec4( lkWind.x, 0.0, lkWind.y, 0.0 ) * modelMatrix ).xyz;
    #ifdef USE_INSTANCING
      lkO = modelMatrix * instanceMatrix[3]; lkW = ( vec4( lkW, 0.0 ) * instanceMatrix ).xyz;
    #endif
    float lkP = dot( lkO.xz, vec2( 0.131, 0.177 ) ) + aSw.z;
    float lkG = 0.3 + sin( lkTime * 0.83 + lkP ) * 0.55 + sin( lkTime * 2.1 + lkP * 1.7 ) * 0.22;
    float lkF = sin( lkTime * 4.7 + lkP * 3.1 + position.y * 0.9 + position.x * 1.3 + position.z * 1.1 );
    transformed += lkW * ( aSw.x * lkG + aSw.y * lkF * 0.6 ) + vec3( 0.0, aSw.y * lkF, 0.0 ); }
`;
  function grungeTex() { // a near-white tile of dirt, streaks and chips that multiplies the paint colour (4 m per repeat)
    if (K._texC.grunge) return K._texC.grunge;
    return K._texC.grunge = K.ctex(256, 256, (c, w, h) => {
      c.fillStyle = '#eeeeee'; c.fillRect(0, 0, w, h); const r = rng(31);
      for (let i = 0; i < 260; i++) { const v = r() > 0.4 ? 255 : 120; c.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.03 + r() * 0.06) + ')'; const x = r() * w, y = r() * h, ww = 6 + r() * 50, hh = 6 + r() * 50; c.beginPath(); c.ellipse(x, y, ww, hh, r() * 3, 0, 6.3); c.fill(); if (x + ww > w) { c.beginPath(); c.ellipse(x - w, y, ww, hh, 0, 0, 6.3); c.fill(); } if (y + hh > h) { c.beginPath(); c.ellipse(x, y - h, ww, hh, 0, 0, 6.3); c.fill(); } }
      for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(70,60,50,' + (0.04 + r() * 0.07) + ')'; const x = r() * w, y = r() * h; c.fillRect(x, y, 1 + r() * 2, 10 + r() * 70); }
      for (let i = 0; i < 500; i++) { c.fillStyle = 'rgba(' + (r() > 0.5 ? '255,255,255' : '60,60,60') + ',' + (0.05 + r() * 0.1) + ')'; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    }, {});
  }
  function paintMat(side, sway) {
    const T = TH, m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, map: grungeTex(), side: side || T.FrontSide });
    m.defines = { LK_AP: '' }; m.envMapIntensity = 1; const atlas = K.atlas();
    m.onBeforeCompile = sh => {
      sh.uniforms.tSign = { value: atlas }; sh.uniforms.lkLamp = U.lamp; sh.uniforms.lkTime = U.time; sh.uniforms.lkWind = U.wind;
      sh.vertexShader = 'attribute vec4 aRM; attribute float aSg; varying vec4 vRM; varying float vSg;\n' + (sway ? SWAY_PARS : '') + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = aRM; vSg = aSg;\n' + (sway ? SWAY_V : ''));
      sh.fragmentShader = 'uniform sampler2D tSign; uniform float lkLamp; varying vec4 vRM; varying float vSg;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', 'vec4 texelColor = vSg > 0.5 ? texture2D( tSign, vUv ) : texture2D( map, vUv * 0.25 );\ntexelColor = mapTexelToLinear( texelColor );\ndiffuseColor.rgb *= texelColor.rgb;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * vRM.x;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * vRM.y;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vRM.z * mix( 1.0, lkLamp, vRM.w );');
    };
    m.customProgramCacheKey = () => 'lkPaint' + (sway ? 1 : 0);
    if (sway) { const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
      dm.onBeforeCompile = sh => { sh.uniforms.lkTime = U.time; sh.uniforms.lkWind = U.wind; sh.vertexShader = SWAY_PARS + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY_V); };
      dm.customProgramCacheKey = () => 'lkSwayD'; m.userData.lkDepth = dm; K._mats.push(dm); }
    m.userData.lkOwn = true; K._mats.push(m); return m;
  }
  /* THE CROWNS' LEAF CLUMPS: photographs on cards that turn to the camera. A card's four corners share one point (the clump's middle);
     aRM carries the corner (x, y = -1 | 1) and the half size in metres, and the corner is pushed out in view space, so a card is always
     seen whole. Its normal is the crown's own dome, one for the whole card (a normal that turned across a card drew the sun's edge on it as a
     straight line at dusk): the crown shades as one soft volume, clump by clump. The world that wants them hands over the sheet and its matte (leafSheet). The cards cast no shadow: the tree's puffs do, unseen
     ('leafShade': drawn into the shadow map only). A card asks for its shadow a little outside the crown, one answer for the whole card, so the
     sunny side's clumps stand in the light and the far side's in the crown's own shade. */
  const LEAF_V = `
  float lkS = 1.0;
  #ifdef USE_INSTANCING
    lkS = length( instanceMatrix[0].xyz );
  #endif
  mvPosition.xy += aRM.xy * aRM.z * lkS; gl_Position = projectionMatrix * mvPosition;
`, LEAF_W = `
  #if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP )
    worldPosition.xyz += inverseTransformDirection( transformedNormal, viewMatrix ) * aRM.z * lkS;
  #endif
`;
  function leafCardMat(sheet) {
    const T = TH, L = sheet || EMPTY, m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, map: L.map || null, alphaMap: L.alpha || null, alphaTest: 0.42, side: T.DoubleSide });
    m.defines = { LK_AP: '' }; m.envMapIntensity = 1.3;   // leaves pass light on: the sky's share is a little more than a wall's
    m.onBeforeCompile = sh => { sh.uniforms.lkTime = U.time; sh.uniforms.lkWind = U.wind;
      sh.vertexShader = 'attribute vec4 aRM;\n' + SWAY_PARS + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY_V)
        .replace('#include <project_vertex>', '#include <project_vertex>\n' + LEAF_V).replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + LEAF_W);
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', 'normal = normalize( vNormal );'); };
    m.customProgramCacheKey = () => 'lkLeafCard'; m.userData.lkOwn = true; K._mats.push(m); return m;
  }
  K.leafSheet = function (map, alpha) { this._leaf = { map, alpha }; const m = this._matC.leafCard; if (m) { m.map = map; m.alphaMap = alpha; m.needsUpdate = true; } };
  // the palms' sheet (palms.jpg + its matte): 4 x 2 cells, the top row two fan crowns and two feather crowns from the side, the bottom row
  // the same four from above. Same material as the leaf clumps; a palm's pictures stand still (aRM = 0: nothing turns to the camera)
  K.palmSheet = function (map, alpha) { this._palm = { map, alpha }; const m = this._matC.palmCard; if (m) { m.map = map; m.alphaMap = alpha; m.needsUpdate = true; } };
  // height canvas -> a tangent-space normal map
  function nrmTex(size, drawH, strength, tile) {
    return K.ctex(size, size, (c, w, h) => { drawH(c, w, h); const src = c.getImageData(0, 0, w, h), d = src.data, out = c.createImageData(w, h), o = out.data, H = (x, y) => d[(((y + h) % h) * w + ((x + w) % w)) * 4];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) / 255 * strength, dy = (H(x, y + 1) - H(x, y - 1)) / 255 * strength, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4; o[i] = (-dx / l * 0.5 + 0.5) * 255; o[i + 1] = (dy / l * 0.5 + 0.5) * 255; o[i + 2] = (1 / l * 0.5 + 0.5) * 255; o[i + 3] = 255; }
      c.putImageData(out, 0, 0); }, { srgb: false, tile });
  }
  const speck = (c, w, h, r, n, cols, a0, a1, s) => { for (let i = 0; i < n; i++) { c.fillStyle = 'rgba(' + cols[(r() * cols.length) | 0] + ',' + (a0 + r() * (a1 - a0)) + ')'; const z = 1 + r() * s; c.fillRect(r() * w, r() * h, z, z); } };
  const blobs = (c, w, h, r, n, cols, a0, a1, s0, s1) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, R = s0 + r() * (s1 - s0), g = c.createRadialGradient(x, y, 0, x, y, R), col = cols[(r() * cols.length) | 0]; g.addColorStop(0, 'rgba(' + col + ',' + (a0 + r() * (a1 - a0)) + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = g;
    for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) { if (x + ox + R < 0 || x + ox - R > w || y + oy + R < 0 || y + oy - R > h) continue; c.beginPath(); c.arc(x + ox, y + oy, R, 0, 6.3); c.fill(); } } };
  const cracks = (c, w, h, r, n, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; for (let i = 0; i < n; i++) { let x = r() * w, y = r() * h, a = r() * 6.283; c.beginPath(); c.moveTo(x, y); const st = 6 + (r() * 14) | 0; for (let k = 0; k < st; k++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * (8 + r() * 16); y += Math.sin(a) * (8 + r() * 16); c.lineTo(x, y); if (r() < 0.12) { c.stroke(); c.beginPath(); c.moveTo(x, y); a += r() > 0.5 ? 1 : -1; } } c.stroke(); } };
  // the m3 asphalt photo is near black (fresh tar): lift it to the sun-bleached grey of an LA street, keeping its grain
  const liftTex = (c, w, h, im, grey, a) => { if (im) c.drawImage(im, 0, 0, w, h); c.globalAlpha = im ? a : 1; c.fillStyle = grey; c.fillRect(0, 0, w, h); c.globalAlpha = 1; };
  const MATDEF = {
    asphalt: K_ => stdMat({ tile: 5, rough: 0.93, nrmFile: 'asphalt', nrm: 0.8, file2: 'asphalt', draw(c, w, h, im) { liftTex(c, w, h, im, '#7c7a75', 0.66); } }),
    asphaltOld: K_ => stdMat({ tile: 8, rough: 0.96, nrmFile: 'asphalt', nrmTile: 5, draw(c, w, h, im) { liftTex(c, w, h, im, '#8e8b84', 0.7); const r = rng(3);
      blobs(c, w, h, r, 26, ['200,196,186', '120,118,112'], 0.05, 0.14, 30, 120); blobs(c, w, h, r, 9, ['12,12,14'], 0.25, 0.5, 10, 46); cracks(c, w, h, r, 9, 'rgba(14,14,14,0.75)', 1.6);
      c.fillStyle = 'rgba(26,26,28,0.5)'; for (let i = 0; i < 4; i++) c.fillRect(r() * w, r() * h, 30 + r() * 90, 20 + r() * 50); }, file2: 'asphalt' }),
    concrete: K_ => stdMat({ file: 'concrete', tile: 4, color: '#c8c6c0', rough: 0.9, nrm: 0.8 }),
    concreteWash: K_ => stdMat({ tile: 6, rough: 0.86, color: '#d8d4c8', nrmFile: 'concrete', nrmTile: 4, file2: 'concrete', draw(c, w, h, im) { if (im) c.drawImage(im, 0, 0, w, h); else { c.fillStyle = '#9a9890'; c.fillRect(0, 0, w, h); } const r = rng(8);
      for (let i = 0; i < 46; i++) { const x = r() * w, ww = 2 + r() * 16, g = c.createLinearGradient(0, 0, 0, h); const a = 0.06 + r() * 0.16, dark = r() > 0.25; g.addColorStop(0, 'rgba(' + (dark ? '40,36,30' : '236,232,220') + ',' + a + ')'); g.addColorStop(1, 'rgba(' + (dark ? '40,36,30' : '236,232,220') + ',0)'); c.fillStyle = g; c.fillRect(x, 0, ww, h * (0.4 + r() * 0.6)); }
      c.strokeStyle = 'rgba(40,40,40,0.35)'; c.lineWidth = 2; for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(0, h * (0.02 + k * 0.5)); c.lineTo(w, h * (0.02 + k * 0.5)); c.stroke(); } cracks(c, w, h, r, 4, 'rgba(20,20,20,0.5)', 1.2); } }),
    kerb: K_ => stdMat({ file: 'concrete', tile: 2, color: '#dcdad2', rough: 0.85, nrm: 0.6 }),
    stucco: K_ => stdMat({ file: 'stucco', tile: 3, color: '#efe6d4', rough: 0.92, nrm: 0.8 }),
    bark: K_ => stdMat({ file: 'bark', tile: 1.2, color: '#b8a894', rough: 0.95, nrm: 1 }),
    sand: K_ => stdMat({ file: 'sand', tile: 4, color: '#e0d2b4', rough: 0.97, nrm: 0.8 }),
    dirt: K_ => stdMat({ file: 'sand', tile: 5, color: '#8a6a4a', rough: 0.98, nrm: 1 }),
    wood: K_ => stdMat({ file: 'walnut', tile: 1.6, color: '#c8a888', rough: 0.72, nrm: 0.7 }),
    brick: K_ => stdMat({ tile: 2.4, rough: 0.9, nrmK: 2.2, draw(c, w, h) { const r = rng(12), R = 12, bw = w / 4, bh = h / R; c.fillStyle = '#8a8478'; c.fillRect(0, 0, w, h);
      for (let y = 0; y < R; y++) for (let x = -1; x < 4; x++) { const v = r(), col = v < 0.12 ? [92, 46, 34] : v < 0.3 ? [150, 78, 54] : v < 0.9 ? [132 + r() * 22, 64 + r() * 14, 46 + r() * 10] : [168, 120, 96]; c.fillStyle = 'rgb(' + (col[0] | 0) + ',' + (col[1] | 0) + ',' + (col[2] | 0) + ')'; const X = (x + (y % 2) * 0.5) * bw; c.fillRect(X + 2, y * bh + 2, bw - 4, bh - 4); if (X + bw > w) c.fillRect(X - w + 2, y * bh + 2, bw - 4, bh - 4); }
      speck(c, w, h, r, 2600, ['30,20,16', '220,200,180'], 0.04, 0.14, 2); },
      drawH(c, w, h) { const R = 12, bw = w / 4, bh = h / R; c.fillStyle = '#404040'; c.fillRect(0, 0, w, h); c.fillStyle = '#c0c0c0'; for (let y = 0; y < R; y++) for (let x = -1; x < 4; x++) { const X = (x + (y % 2) * 0.5) * bw; c.fillRect(X + 3, y * bh + 3, bw - 6, bh - 6); if (X + bw > w) c.fillRect(X - w + 3, y * bh + 3, bw - 6, bh - 6); } const r = rng(5); speck(c, w, h, r, 1500, ['255,255,255', '0,0,0'], 0.05, 0.12, 3); } }),
    corrugated: K_ => stdMat({ tile: 2, rough: 0.5, metal: 0.75, nrmK: 3, draw(c, w, h) { const r = rng(21); c.fillStyle = '#b4b8ba'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += w / 16) { const g = c.createLinearGradient(x, 0, x + w / 16, 0); g.addColorStop(0, 'rgba(0,0,0,0.16)'); g.addColorStop(0.5, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.16)'); c.fillStyle = g; c.fillRect(x, 0, w / 16, h); }
      for (let i = 0; i < 40; i++) { const x = r() * w, g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(120,70,36,' + (0.1 + r() * 0.3) + ')'); g.addColorStop(1, 'rgba(120,70,36,0)'); c.fillStyle = g; c.fillRect(x, 0, 2 + r() * 9, h * (0.3 + r() * 0.7)); } blobs(c, w, h, r, 10, ['130,72,36'], 0.1, 0.3, 8, 40); },
      drawH(c, w, h) { for (let x = 0; x < w; x++) { const v = (Math.sin(x / w * 16 * 6.283) * 0.5 + 0.5) * 255 | 0; c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; c.fillRect(x, 0, 1, h); } } }),
    rust: K_ => stdMat({ tile: 2.5, rough: 0.88, metal: 0.35, nrmK: 1.6, draw(c, w, h) { const r = rng(15); c.fillStyle = '#6e3f22'; c.fillRect(0, 0, w, h); blobs(c, w, h, r, 90, ['150,80,34', '96,48,24', '58,34,24', '176,104,48'], 0.2, 0.6, 8, 60); speck(c, w, h, r, 5000, ['40,22,14', '200,130,70', '90,60,44'], 0.1, 0.4, 3); blobs(c, w, h, r, 12, ['70,78,84'], 0.2, 0.5, 10, 50); },
      drawH(c, w, h) { const r = rng(16); c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); blobs(c, w, h, r, 120, ['255,255,255', '0,0,0'], 0.1, 0.4, 4, 30); speck(c, w, h, r, 3000, ['255,255,255', '0,0,0'], 0.1, 0.3, 3); } }),
    plywood: K_ => stdMat({ tile: 2.4, rough: 0.8, nrmK: 1, draw(c, w, h) { const r = rng(18); c.fillStyle = '#c9a26a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.strokeStyle = 'rgba(' + (r() > 0.5 ? '120,84,44' : '226,190,134') + ',' + (0.1 + r() * 0.25) + ')'; c.lineWidth = 1 + r() * 2.5; const y = r() * h, a = 6 + r() * 14, f = 1 + (r() * 3 | 0); c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x / w * 6.283 * f + i) * a); c.stroke(); }
      for (let i = 0; i < 5; i++) { const x = r() * w, y = r() * h; c.strokeStyle = 'rgba(80,52,28,0.5)'; for (let k = 1; k < 5; k++) { c.beginPath(); c.ellipse(x, y, k * 5, k * 2.4, 0, 0, 6.3); c.stroke(); } } c.fillStyle = 'rgba(40,30,20,0.5)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h); },
      drawH(c, w, h) { const r = rng(19); c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { c.strokeStyle = 'rgba(' + (r() > 0.5 ? '255,255,255' : '0,0,0') + ',0.2)'; const y = r() * h; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + (r() - 0.5) * 20); c.stroke(); } c.fillStyle = '#202020'; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 3, h); } }),
    tarp: K_ => stdMat({ tile: 2, rough: 0.62, side: 2, nrmK: 2.2, draw(c, w, h) { const r = rng(24); c.fillStyle = '#2a5ea8'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,0.07)'; c.lineWidth = 1; for (let x = 0; x < w; x += 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); c.beginPath(); c.moveTo(0, x); c.lineTo(w, x); c.stroke(); } blobs(c, w, h, r, 30, ['255,255,255', '10,20,50'], 0.04, 0.14, 20, 90); },
      drawH(c, w, h) { const r = rng(25); c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, a = r() * 3.14, L = 60 + r() * 200, g = c.createLinearGradient(x, y, x + Math.sin(a) * 14, y - Math.cos(a) * 14); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(0, -3, L, 6); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(0, 3, L, 5); c.restore(); void g; } } }),
    sheet: K_ => stdMat({ tile: 3, rough: 0.35, side: 2, transparent: true, opacity: 0.55, color: '#dfe8ea', nrmK: 2.4, draw(c, w, h) { const r = rng(27); c.fillStyle = '#f2f6f6'; c.fillRect(0, 0, w, h); blobs(c, w, h, r, 40, ['255,255,255', '150,170,176'], 0.06, 0.2, 20, 80); },
      drawH(c, w, h) { const r = rng(28); c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { c.save(); c.translate(r() * w, r() * h); c.rotate(r() * 3.14); const L = 50 + r() * 220; c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, -3, L, 5); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(0, 2, L, 5); c.restore(); } } }),
    chainlink: K_ => { const T = TH, n = 8, tx = K.ctex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#c4c8cc'; c.lineWidth = 3.4; const s = w / n; for (let i = -n; i < n * 2; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s + w, h); c.stroke(); c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s - w, h); c.stroke(); } c.strokeStyle = 'rgba(70,74,78,0.9)'; c.lineWidth = 1; for (let i = -n; i < n * 2; i++) { c.beginPath(); c.moveTo(i * s + 2, 0); c.lineTo(i * s + w + 2, h); c.stroke(); } }, { tile: 0.9 });
      const m = new T.MeshStandardMaterial({ map: tx, alphaTest: 0.42, side: T.DoubleSide, roughness: 0.45, metalness: 0.85, color: 0xffffff }); m.defines = { LK_AP: '' }; m.userData.lkDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: tx, alphaTest: 0.42, side: T.DoubleSide }); K._mats.push(m, m.userData.lkDepth); return m; },
    glass: K_ => glassMat(false), glassLit: K_ => glassMat(true),
    glassV: K_ => { const T = TH, m = new T.MeshStandardMaterial({ color: new T.Color(0.03, 0.045, 0.05), roughness: 0.05, metalness: 0.0, transparent: true, opacity: 0.5, envMapIntensity: 1.8, side: T.DoubleSide, depthWrite: false }); m.defines = { LK_AP: '' }; K._mats.push(m); return m; },
    lanePaint: K_ => { const T = TH, tx = K.ctex(128, 128, (c, w, h) => { const r = rng(33); c.fillStyle = '#e8e6de'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 220; i++) { c.fillStyle = 'rgba(0,0,0,' + (0.2 + r() * 0.7) + ')'; c.fillRect(r() * w, r() * h, 1 + r() * 9, 1 + r() * 3); } c.globalCompositeOperation = 'source-over'; }, { tile: 1.5 });
      const m = new T.MeshStandardMaterial({ map: tx, transparent: true, alphaTest: 0.15, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.defines = { LK_AP: '' }; K._mats.push(m); return m; },
    decal: K_ => { const T = TH, m = new T.MeshStandardMaterial({ map: K.atlas(), transparent: true, premultipliedAlpha: true, depthWrite: false, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); m.defines = { LK_AP: '' }; K._mats.push(m); return m; },
    paint: K_ => paintMat(TH.FrontSide, false), paint2: K_ => paintMat(TH.DoubleSide, false), leaf: K_ => paintMat(TH.DoubleSide, true), leafCard: K_ => leafCardMat(K._leaf), palmCard: K_ => leafCardMat(K._palm),
    leafShade: K_ => { const m = new TH.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); m.userData.lkDepth = K.mat.leaf.userData.lkDepth; K._mats.push(m); return m; },
  };
  function stdMat(o) {
    const T = TH, S = K.q === 'high' ? 512 : 256, p = { roughness: o.rough === undefined ? 0.8 : o.rough, metalness: o.metal || 0 };
    if (o.color) { const c = lin(o.color); p.color = new T.Color(c[0], c[1], c[2]); }
    if (o.draw) p.map = K.ctex(S, S, o.draw, { tile: o.tile, file: o.file2 ? 'm3/tex_' + o.file2 + '.jpg' : null });
    else if (o.file) p.map = K.tex('m3/tex_' + o.file + '.jpg', { srgb: true, tile: o.tile });
    if (K.q !== 'low') {
      if (o.drawH) { p.normalMap = nrmTex(S, o.drawH, o.nrmK || 2, o.tile); }
      else if (o.file || o.nrmFile) { p.normalMap = K.tex('m3/nrm_' + (o.nrmFile || o.file) + '.jpg', { tile: o.nrmTile || o.tile }); const k = o.nrm === undefined ? 1 : o.nrm; p.normalScale = new T.Vector2(k, k); }
    }
    if (o.side === 2) p.side = T.DoubleSide; if (o.transparent) { p.transparent = true; p.opacity = o.opacity; p.depthWrite = false; }
    const m = new T.MeshStandardMaterial(p); m.defines = { LK_AP: '' }; m.userData.lkOwn = true; K._mats.push(m); return m;
  }
  function glassMat(lit) { // a curtain wall: 3 m bays, mullions, dark reflective panes; glassLit also lights a share of the offices with the lamps
    const T = TH, S = 256, tile = 12;
    const map = K._texC.glassC || (K._texC.glassC = K.ctex(S, S, (c, w, h) => { const r = rng(44); c.fillStyle = '#16222c'; c.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = r(); c.fillStyle = 'rgb(' + (18 + v * 22 | 0) + ',' + (34 + v * 30 | 0) + ',' + (46 + v * 36 | 0) + ')'; c.fillRect(x * 64 + 3, y * 64 + 3, 58, 58); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x * 64 + 3, y * 64 + 44, 58, 17); } c.fillStyle = '#7a8088'; for (let k = 0; k < 4; k++) { c.fillRect(k * 64, 0, 3, h); c.fillRect(0, k * 64, w, 3); } }, { tile }));
    const rmap = K._texC.glassR || (K._texC.glassR = K.ctex(64, 64, (c, w, h) => { c.fillStyle = 'rgb(0,20,255)'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgb(0,110,255)'; for (let k = 0; k < 4; k++) { c.fillRect(k * 16, 0, 1, h); c.fillRect(0, k * 16, w, 1); } }, { srgb: false, tile }));
    const p = { map, roughnessMap: rmap, metalnessMap: rmap, roughness: 1, metalness: 0.9, envMapIntensity: 1.5 };
    if (lit) { p.emissiveMap = K._texC.glassE || (K._texC.glassE = K.ctex(64, 64, (c, w, h) => { const r = rng(45); c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { if (r() > 0.4) continue; const warm = r() > 0.35, v = 0.45 + r() * 0.55; c.fillStyle = warm ? 'rgb(' + (255 * v | 0) + ',' + (200 * v | 0) + ',' + (130 * v | 0) + ')' : 'rgb(' + (180 * v | 0) + ',' + (215 * v | 0) + ',' + (255 * v | 0) + ')'; c.fillRect(x * 4, y * 4, 4, 4); } }, { mip: false })); p.emissiveMap.magFilter = T.NearestFilter; p.emissive = new T.Color(1, 1, 1); p.emissiveIntensity = 1; }
    const m = new T.MeshStandardMaterial(p); m.defines = { LK_AP: '' };
    if (lit) { m.onBeforeCompile = sh => { sh.uniforms.lkLamp = U.lamp; sh.fragmentShader = 'uniform float lkLamp;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', 'vec4 emissiveColor = emissiveMapTexelToLinear( texture2D( emissiveMap, vUv * 0.25 ) );\ntotalEmissiveRadiance *= emissiveColor.rgb * lkLamp * 1.7 * step( texture2D( roughnessMap, vUv ).g, 0.2 );'); }; m.customProgramCacheKey = () => 'lkGlassLit'; }
    m.userData.lkOwn = true; K._mats.push(m); return m;
  }
  K.mat = {};
  for (const name in MATDEF) Object.defineProperty(K.mat, name, { enumerable: true, get() { return K._matC[name] || (K._matC[name] = MATDEF[name]()); } });
  // a tinted / re-tiled copy of a kit material (cached): material('stucco', { color: '#e8b8a0' })
  K.material = function (name, o) {
    o = o || EMPTY; const key = name + '|' + (o.color || '') + '|' + (o.tile || '') + '|' + (o.rough === undefined ? '' : o.rough); if (this._matC[key]) return this._matC[key];
    const base = this.mat[name]; if (!base) return null; const m = base.clone(); m.defines = Object.assign({}, base.defines); m.onBeforeCompile = base.onBeforeCompile; m.customProgramCacheKey = base.customProgramCacheKey; m.userData = Object.assign({}, base.userData);
    if (o.color) { const c = lin(o.color); m.color.setRGB(c[0], c[1], c[2]); } if (o.rough !== undefined) m.roughness = o.rough;
    if (o.tile) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) if (m[k]) { const tx = m[k].clone(); tx.repeat.set(1 / o.tile, 1 / o.tile); tx.needsUpdate = true; m[k] = tx; this._texs.push(tx); }
    this._mats.push(m); return this._matC[key] = m;
  };
  // an opaque sign from the atlas as its own mesh (w x h metres, facing +z, origin at its centre); lit: glows with the lamps
  K.sign = function (name, w, h, o) { o = o || EMPTY; const g = new Geo(); g.rm(0.6, 0, o.lit ? (o.lit === true ? 1.6 : o.lit) : 0, o.always ? 0 : 1); g.sign(name, [-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]); const m = this.mesh(g, 'paint'); m.castShadow = false; return m; };
  // a sprayed tag / emblem with a clear ground, to lay on a wall (facing +z, origin at its centre)
  K.graffiti = function (name, w, h) {
    const T = TH, a = AT[name] || AT.tag1; w = w || 2; h = h || w * a[3] / a[2]; const g = new T.PlaneGeometry(w, h), uv = this.signUV(name), u = g.attributes.uv;
    u.setXY(0, uv[0], uv[3]); u.setXY(1, uv[2], uv[3]); u.setXY(2, uv[0], uv[1]); u.setXY(3, uv[2], uv[1]); this._geos.push(g);
    const m = new T.Mesh(g, this.mat.decal); m.receiveShadow = true; m.renderOrder = 4; m.userData.lkNoCast = true; return m;
  };
  K.decalTex = name => ({ texture: K.atlas(), uv: K.signUV(name) });
  // a neon sign: glowing tube letters on a clear ground (blooms); o { size (letter height, m), back: a dark panel behind, flicker }
  K.neon = function (text, color, o) {
    o = o || EMPTY; const T = TH, size = o.size || 0.6, px = 96, pad = 40; text = String(text);
    const mc = document.createElement('canvas').getContext('2d'); mc.font = FONT(px, 700); const tw = Math.ceil(mc.measureText(text).width) + pad * 2, W = Math.min(2048, Math.pow(2, Math.ceil(Math.log2(tw)))), Hh = 256;
    const col = color || '#ff4d9a', tx = this.ctex(W, Hh, (c, w, h) => { c.clearRect(0, 0, w, h); c.font = FONT(px, 700); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.direction = /[֐-׿]/.test(text) ? 'rtl' : 'ltr';
      const sx = Math.min(1, (w - pad) / tw); c.translate(w / 2, h / 2); c.scale(sx, 1);
      c.shadowColor = col; c.strokeStyle = col; for (const [b, lw, a] of [[46, 12, 0.55], [22, 9, 0.8], [8, 6, 1]]) { c.shadowBlur = b; c.lineWidth = lw; c.globalAlpha = a; c.strokeText(text, 0, 0); }
      c.shadowBlur = 0; c.globalAlpha = 1; c.strokeStyle = '#ffffff'; c.lineWidth = 2.2; c.strokeText(text, 0, 0); }, { clamp: true });
    const mpp = size / (px * 0.72), wM = W * mpp, hM = Hh * mpp, grp = new T.Group(), g = new T.PlaneGeometry(wM, hM); this._geos.push(g);
    const m = new T.MeshBasicMaterial(Object.assign({ map: tx, color: new T.Color(2.6, 2.6, 2.6), side: T.DoubleSide, fog: false }, blendAdd(T))); this._mats.push(m);
    m.onBeforeCompile = sh => { sh.uniforms.lkLamp = U.lamp; sh.fragmentShader = 'uniform float lkLamp;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= 0.3 + 0.7 * lkLamp;'); }; m.customProgramCacheKey = () => 'lkNeon'; // a tube reads in daylight, glows after dark
    const me = new T.Mesh(g, m); me.renderOrder = 12; me.userData.rlSkip = true; grp.add(me); grp.userData.neon = me; grp.userData.size = [Math.min(tw, W) * mpp, size * 1.5];
    if (o.back) { const b = new Geo(); b.col('#0c0c10').rm(0.7, 0.2); const bw = Math.min(tw, W) * mpp + 0.1, bh = size * 1.7; b.box(0, -bh / 2, -0.05, bw, bh, 0.06); const bm = this.mesh(b, 'paint'); grp.add(bm); }
    return grp;
  };

  /* ============================================================ props */
  const addMat = (name, fn) => { MATDEF[name] = fn; Object.defineProperty(K.mat, name, { enumerable: true, configurable: true, get() { return K._matC[name] || (K._matC[name] = fn()); } }); };
  // palm / tree trunks: the bark texture, tinted per vertex, swaying with the crown
  addMat('trunk', () => { const m = stdMat({ file: 'bark', tile: 1.3, color: '#a89684', rough: 0.95, nrm: 1 }); m.vertexColors = true;
    m.onBeforeCompile = sh => { sh.uniforms.lkTime = U.time; sh.uniforms.lkWind = U.wind; sh.vertexShader = SWAY_PARS + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY_V); };
    m.customProgramCacheKey = () => 'lkTrunk'; m.userData.lkDepth = K.mat.leaf.userData.lkDepth; return m; });
  // the pool of light a lamp throws on the ground (additive, follows the look's lamps)
  addMat('pool', () => K.shader(Object.assign({ uniforms: { lkLamp: U.lamp }, vertexColors: true, vertexShader: `varying vec2 vU; varying vec3 vC;
void main() { vU = uv * 2.0 - 1.0; vC = color; vec4 p = vec4( position, 1.0 );
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
#endif
  gl_Position = projectionMatrix * modelViewMatrix * p; }`, fragmentShader: `uniform float lkLamp; varying vec2 vU; varying vec3 vC;
void main() { float r = length( vU ); float a = pow( max( 0.0, 1.0 - r ), 1.7 ); gl_FragColor = vec4( vC * a * lkLamp, 1.0 ); }`, depthA: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, blendAdd(TH))));
  const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const hash3 = (x, y, z, s) => { const v = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + s * 4.1) * 43758.5453; return v - Math.floor(v); };
  Object.assign(Geo.prototype, {
    nv() { return this.p.length / 3; },
    // pushes every vertex from i0 along its normal by a hash of its place (welded vertices stay welded)
    jitter(i0, amp, seed) { const p = this.p, n = this.n; for (let i = i0 * 3; i < p.length; i += 3) { const d = (hash3(Math.round(p[i] * 40), Math.round(p[i + 1] * 40), Math.round(p[i + 2] * 40), seed || 1) - 0.5) * 2 * amp; p[i] += n[i] * d; p[i + 1] += n[i + 1] * d; p[i + 2] += n[i + 2] * d; } return this; },
    tint(i0, f) { const p = this.p, c = this.c; for (let i = i0 * 3; i < p.length; i += 3) { const r = f(p[i], p[i + 1], p[i + 2], c[i], c[i + 1], c[i + 2]); if (r) { c[i] = r[0]; c[i + 1] = r[1]; c[i + 2] = r[2]; } } return this; },
    swayBy(i0, f) { const p = this.p, s = this.s; for (let i = i0 * 3; i < p.length; i += 3) { const r = f(p[i], p[i + 1], p[i + 2]); s[i] = r[0]; s[i + 1] = r[1]; s[i + 2] = r[2]; } this.hasS = true; return this; },
    // a triangle with a sway triple per corner (foliage)
    tri3(a, b, c, sa, sb, sc) { const k = this._s; this._s = sa; const i0 = this.p.length / 3; this.tri(a, b, c); this._s = k; const s = this.s, o = i0 * 3; s[o] = sa[0]; s[o + 1] = sa[1]; s[o + 2] = sa[2]; s[o + 3] = sb[0]; s[o + 4] = sb[1]; s[o + 5] = sb[2]; s[o + 6] = sc[0]; s[o + 7] = sc[1]; s[o + 8] = sc[2]; this.hasS = true; return this; },
    // a torus; ax = 'y' (lying flat), 'x' or 'z' (standing, its axis along x / z)
    ring(cx, cy, cz, R, r, seg, ts, ax) { seg = seg || 12; ts = ts || 6; let prev = -1;
      for (let i = 0; i <= seg; i++) { const u = i / seg * 6.28318531, cu = Math.cos(u), su = Math.sin(u), i0 = this.p.length / 3;
        for (let j = 0; j <= ts; j++) { const v = j / ts * 6.28318531, cv = Math.cos(v), sv = Math.sin(v), a = (R + r * cv) * cu, b = (R + r * cv) * su, h = r * sv, na = cv * cu, nb = cv * su;
          if (ax === 'x') this.v(cx + h, cy + a, cz + b, sv, na, nb, u * R, v * r); else if (ax === 'z') this.v(cx + a, cy + b, cz + h, na, nb, sv, u * R, v * r); else this.v(cx + a, cy + h, cz + b, na, sv, nb, u * R, v * r); }
        if (prev >= 0) this._strip(prev, i0, ts); prev = i0; } return this; },
    // a cell of the sign atlas wrapped on a cylinder wall from angle a0 to a1 (seen from outside, left to right = a1 -> a0 when a1 > a0)
    signArc(name, cx, y0, cz, r, a0, a1, h, seg) { seg = seg || 6; const q = AT[name] || AT.ad0, u0 = (q[0] + 3) / AW, u1 = (q[0] + q[2] - 3) / AW, v0 = 1 - (q[1] + q[3] - 3) / AH, v1 = 1 - (q[1] + 3) / AH, pc = this._c, pg = this._g; this._c = WHITE; this._g = 1; const i0 = this.p.length / 3;
      for (let rr = 0; rr < 2; rr++) for (let j = 0; j <= seg; j++) { const a = a0 + (a1 - a0) * j / seg, c = Math.cos(a), s = Math.sin(a); this.v(cx + c * r, y0 + rr * h, cz + s * r, c, 0, s, u0 + (u1 - u0) * j / seg, rr ? v1 : v0); }
      this._strip(i0, i0 + seg + 1, seg); this._c = pc; this._g = pg; return this; },
    // both faces of a quad
    quad2(a, b, c, d, uv) { this.quad(a, b, c, d, uv); return this.quad(b, a, d, c, uv ? [uv[2], uv[1], uv[0], uv[3]] : undefined); },
  });
  const PROPS = {};
  const LEAF_G = ['#4f6e2c', '#5a7a30', '#46642a', '#62803a'], LEAF_Y = '#8a8440', LEAF_DEAD = ['#8a6c3e', '#775a34', '#9a7a48'];
  // the palm sheet's cells as measured when it was packed (tools: palms.py): ay = where the trunk was cut, cw = the crown's width, both in cells;
  // PALM_TINT brings the fan and the feather crowns to the far palms' colour (la.js: PALM_FAR, and each palm's own tint on top)
  const PALM_CELLS = [{ ay: 0.086, cw: 0.802 }, { ay: 0.097, cw: 0.831 }, { ay: 0.265, cw: 0.93 }, { ay: 0.199, cw: 0.93 }], PALM_TINT = [[0.37, 0.44, 0.3], [0.44, 0.52, 0.36]];
  // the tall skinny LA fan palm (Washingtonia) and the stout date palm: [trunk on mat.trunk, crown on mat.leaf]
  function palmGeo(o, r, date) {
    const tg = new Geo(), g = new Geo(), lod = o.lod | 0, H = o.h || (date ? 8.5 + r() * 3.5 : 15 + r() * 10);
    const lean = o.lean === undefined ? (date ? 0.2 + r() * 0.6 : 0.4 + r() * 1.7) : o.lean, la = r() * 6.283, cv = (r() - 0.35) * (date ? 0.4 : 1.5), N = lod ? 4 : date ? 8 : 12, pts = [], rad = [];
    const R0 = date ? 0.36 : 0.25, R1 = date ? 0.31 : 0.14, at = k => { const off = lean * k * k + cv * Math.sin(k * 3.14159) * 0.3; return [Math.cos(la) * off, k * H, Math.sin(la) * off]; };
    for (let i = 0; i <= N; i++) { const k = i / N; pts.push(at(k)); rad.push(lerp(R0, R1, Math.pow(k, 0.6)) * (i === 0 ? 1.55 : 1)); }
    if (!lod) { pts.splice(1, 0, [pts[0][0] * 0.5 + pts[1][0] * 0.5, 0.55, pts[0][2] * 0.5 + pts[1][2] * 0.5]); rad.splice(1, 0, R0 * 1.08); }
    const swT = H * 0.018, swAt = y => swT * (y / H) * (y / H);
    // o.cards: the crown is photographs (below). They start at YJ, where the photographed palm's own trunk was cut away, so the trunk stops
    // there (a little inside the skirt / the stub ball) and is as thick as the pictures' was
    const NC = o.cards ? 1 : 0, un = H / 20, YJ = H - (date ? 1.7 : 2.5) * un; let tp = pts, tr = rad;
    if (NC) { const ke = (YJ + 0.15 * un) / H, Rb = date ? 0.46 : 0.25, Rt = date ? 0.43 : 0.17; tp = []; tr = [];
      for (let i = 0; i <= N; i++) { tp.push(at(i / N * ke)); tr.push(lerp(Rb, Rt, Math.pow(i / N, 0.6)) * (i === 0 ? 1.55 : 1)); }
      if (!lod) { tp.splice(1, 0, [tp[0][0] * 0.5 + tp[1][0] * 0.5, 0.55, tp[0][2] * 0.5 + tp[1][2] * 0.5]); tr.splice(1, 0, Rb * 1.08); } }
    tg.col('#ffffff').tube(tp, k => tr[Math.min(tr.length - 1, Math.round(k * (tr.length - 1)))], lod ? 5 : 8, NC ? { cap1: true } : {});
    const tb = NC ? (date ? 1.9 : 2.3) : 1;   // under a photographed crown the bark is the photographs' own: a lighter grey-brown
    tg.tint(0, (x, y) => { const k = y / H, v = lerp(0.72, 1.08, Math.pow(k, 0.5)) * (date ? 0.82 : 1) * tb; return [v, v * 0.97, v * 0.93]; }).swayBy(0, (x, y) => [swAt(y), 0, 0]);
    const top = pts[pts.length - 1], sw = swT, fl = NC ? 1 : lod;   // under the photographs the fronds below are only the crown's shadow: the light shape will do
    // THE CROWN AS PHOTOGRAPHS (palmSheet; palmCard = the leaf clumps' material, standing still). Three pictures of the whole crown from the
    // side stand through the trunk's line, a sixth of a turn apart (each cell's cut, PALM_CELLS.ay, on YJ), and the crown from above lies over
    // the heart as a shallow dome: it reads from the street, from under it and from the air. The normals are one soft ball's, so the crown
    // shades as a volume and no picture is the bright or the dark one. The fronds built below stay as the unseen caster of its shadow
    // (o.shade === false leaves them out: a tier whose trees cast none). o.seed picks which of the kind's two pictures leads
    const photo = () => {
      const cg = new Geo(), Sz = (date ? 9.9 : 6.6) * un, c0 = date ? 2 : 0, vr = (o.seed | 0) & 1, kj = YJ / H, jp = at(kj), sl = (2 * lean * kj + 0.94248 * cv * Math.cos(kj * 3.14159)) / H;
      const ax = y => [jp[0] + Math.cos(la) * sl * (y - YJ), jp[2] + Math.sin(la) * sl * (y - YJ)], TINT = PALM_TINT[date ? 1 : 0], a0 = r() * 3.14159, swJ = swAt(YJ) + 0.04;
      for (let i = 0; i < 3; i++) { const cell = c0 + ((i + vr) & 1), M = PALM_CELLS[cell], a = a0 + i * 1.0472 + (r() - 0.5) * 0.25, dx = Math.cos(a), dz = Math.sin(a), mir = r() < 0.5, y0 = YJ - M.ay * Sz, i0 = cg.nv();
        const u0 = cell / 4 + 0.001, u1 = (cell + 1) / 4 - 0.001; cg.rm(0, 0, 0, 0);
        for (const [sx, sy] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const y = y0 + sy * Sz, c = ax(y), b = sy ? 1 : 0.84; cg._c = [TINT[0] * b, TINT[1] * b, TINT[2] * b]; cg.sway(sy ? sw + 0.1 : swJ, 0.03, i * 1.3);
          cg.v(c[0] + dx * sx * Sz / 2, y, c[1] + dz * sx * Sz / 2, dx * sx * 0.9, sy ? 0.8 : -0.1, dz * sx * 0.9, (sx < 0) !== mir ? u0 : u1, sy ? 0.999 : 0.501); }
        cg.i.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); }
      // from above: a dome of two rings over the heart (the star's reach is the crown's half width), and the same dome again a hand below
      // it at about half the light (same normals, so it follows the sun as the top does): what you see from under the palm is the crown's
      // shaded side, not its sunlit top
      { const cell = c0 + vr, M = PALM_CELLS[cell], Rt = M.cw * Sz / 2, Yh = YJ + (date ? 1.75 : 2.5) * un, uc = (cell + 0.5) / 4, ru = 0.4727 / 4, rv = 0.4727 / 2, tw = r() * 6.283, NS = 8;
        const hs = date ? [0.3, 0.2, -0.24] : [0.46, 0.36, -0.04]; cg.sway(sw + 0.08, 0.03, 4.1);
        for (let dn = 0; dn < 2; dn++) { const i0 = cg.nv(), b = dn ? 0.55 : 1, yo = dn ? -0.14 * un : 0, ny = 0.8; cg._c = [TINT[0] * b, TINT[1] * b, TINT[2] * b];
          const c = ax(Yh + hs[0] * Rt); cg.v(c[0], Yh + hs[0] * Rt + yo, c[1], 0, 1, 0, uc, 0.25);
          for (let k = 1; k <= 2; k++) for (let j = 0; j < NS; j++) { const an = j / NS * 6.283, q = k / 2, y = Yh + hs[k] * Rt, cc = ax(y), x = Math.cos(an) * q, z = Math.sin(an) * q;
            cg.v(cc[0] + x * Rt, y + yo, cc[1] + z * Rt, x * 0.8, ny, z * 0.8, uc + Math.cos(an + tw) * q * ru, 0.25 + Math.sin(an + tw) * q * rv); }
          for (let j = 0; j < NS; j++) { const j1 = (j + 1) % NS, a1 = i0 + 1 + j, b1 = i0 + 1 + j1, a2 = a1 + NS, b2 = b1 + NS; cg.i.push(i0, b1, a1, a1, b1, b2, a1, b2, a2); } } }
      return o.shade === false ? [[tg, 'trunk'], [cg, 'palmCard']] : [[tg, 'trunk'], [g, 'leafShade'], [cg, 'palmCard']];
    };
    if (date) {
      // the pineapple of cut frond bases, then arching feather fronds
      g.col('#6a5236').rm(0.95, 0).sway(sw, 0, 0); const j0 = g.nv(); g.sph(top[0], top[1] - 0.25, top[2], 0.52, 0.75, 0.52, fl ? 6 : 9, fl ? 3 : 5); if (!fl) g.jitter(j0, 0.06, 3);
      const NF = fl ? 12 : 28, M = fl ? 5 : 12;
      for (let i = 0; i < NF; i++) {
        const az = i * 2.39996 + r() * 0.4, q = i / (NF - 1), el0 = lerp(1.32, -0.12, Math.pow(q, 0.85)) + (r() - 0.5) * 0.12, L = lerp(2.6, 4.3, Math.min(1, q * 1.6)) * (0.9 + r() * 0.2), dh = [Math.cos(az), 0, Math.sin(az)], sd = [-Math.sin(az), 0, Math.cos(az)];
        const colr = mix3(lin(LEAF_G[i % 4]), lin(LEAF_Y), q > 0.8 ? (q - 0.8) * 3 : 0), W = 0.46 * (0.85 + r() * 0.3), droop = 1.15 + q * 0.7;
        let px = top[0], py = top[1] + 0.25, pz = top[2], pc = null, pl = null, pr = null, ps = null;
        for (let j = 0; j <= M; j++) { const tt = j / M, e = el0 - droop * Math.pow(tt, 1.7), ds = L / M;
          if (j) { px += dh[0] * Math.cos(e) * ds; py += Math.sin(e) * ds; pz += dh[2] * Math.cos(e) * ds; }
          const w = W * Math.pow(Math.sin(3.14159 * (0.06 + 0.9 * tt)), 0.6) * (j % 2 ? 1 : 0.5), up = 0.32 * w, c = [px, py, pz], l = [px + sd[0] * w, py + up - w * 0.25 * tt, pz + sd[2] * w], rr = [px - sd[0] * w, py + up - w * 0.25 * tt, pz - sd[2] * w], s = [sw + tt * 0.22, 0.02 + tt * 0.1, i * 1.3];
          if (j) { g.col(mul3(colr, 0.86 + 0.28 * tt)).rm(0.6, 0); g.tri3(pc, pl, l, ps, ps, s).tri3(pc, l, c, ps, s, s).tri3(pc, c, rr, ps, s, s).tri3(pc, rr, pr, ps, s, ps); }
          pc = c; pl = l; pr = rr; ps = s; }
      }
      return NC ? photo() : [[tg, 'trunk'], [g, 'leaf']];
    }
    // the thatch under the crown and a few hanging dead fans
    g.col('#7a6038').rm(0.95, 0).sway(sw, 0, 0); const j0 = g.nv(); g.cyl(top[0], top[1] - 1.7, top[2], R1 * 1.2, 0.46, 1.65, fl ? 5 : 8, { caps: '' }); if (!fl) g.jitter(j0, 0.07, 5);
    const NL = fl ? 13 : 30, n = fl ? 3 : 5;
    for (let i = 0; i < NL; i++) {
      const dead = i >= NL - (fl ? 3 : 8), q = i / (NL - 1), az = i * 2.39996 + r() * 0.5, el = dead ? -0.95 - r() * 0.45 : lerp(1.25, -0.5, Math.pow(i / (NL - (fl ? 3 : 8)), 0.8)) + (r() - 0.5) * 0.2;
      const len = dead ? 0.5 + r() * 0.3 : lerp(0.7, 1.45, Math.min(1, q * 1.8)) * (0.85 + r() * 0.3), R = (dead ? 0.7 : 0.95) * (0.85 + r() * 0.3), ce = Math.cos(el), se = Math.sin(el);
      const d = [Math.cos(az) * ce, se, Math.sin(az) * ce], s = [-Math.sin(az), 0, Math.cos(az)], u = [-Math.cos(az) * se, ce, -Math.sin(az) * se];
      const colr = dead ? lin(LEAF_DEAD[i % 3]) : mix3(lin(LEAF_G[i % 4]), lin(LEAF_Y), el < 0 ? Math.min(1, -el * 1.4) : 0), droop = dead ? 0.1 : 0.16 + (1.25 - el) * 0.14;
      const b = [top[0], top[1] + 0.05, top[2]], P = [b[0] + d[0] * len, b[1] + d[1] * len, b[2] + d[2] * len], s0 = [sw, 0.01, i * 1.3], s1 = [sw + 0.06, 0.03, i * 1.3], s2 = [sw + 0.2, dead ? 0.05 : 0.1, i * 1.3];
      g.col(mul3(colr, 0.7)).rm(0.6, 0); g.tri3([b[0] - s[0] * 0.035, b[1], b[2] - s[2] * 0.035], [b[0] + s[0] * 0.035, b[1], b[2] + s[2] * 0.035], P, s0, s0, s1);
      let prev = null;
      for (let k = 0; k <= 2 * n; k++) { const a = (k / (2 * n) - 0.5) * 3.9, rr = R * (k % 2 ? 0.62 : 1) * (0.78 + 0.22 * Math.cos(a)), ca = Math.cos(a), sa = Math.sin(a), fold = (k % 2 ? -1 : 1) * R * 0.07, drop = rr * rr * droop;
        const pt = [P[0] + (d[0] * ca + s[0] * sa) * rr + u[0] * fold, P[1] + d[1] * ca * rr + u[1] * fold - drop, P[2] + (d[2] * ca + s[2] * sa) * rr + u[2] * fold];
        if (prev) { g.col(mul3(colr, 0.82 + 0.3 * hash3(i, k, 0, 7))); g.tri3(P, prev, pt, s1, s2, s2); } prev = pt; }
    }
    return NC ? photo() : [[tg, 'trunk'], [g, 'leaf']];
  }
  PROPS.palm = (o, r) => palmGeo(o, r, false);
  PROPS.palmDate = (o, r) => palmGeo(o, r, true);
  PROPS.jacaranda = (o, r) => {
    const tg = new Geo(), g = new Geo(), H = o.h || 7 + r() * 3, lod = o.lod | 0, forks = [];   // o.green: the same tree in leaf (a street tree, an oak), no blossom
    tg.col(o.green ? '#6e5c4a' : '#b8b0a8'); const th = H * 0.38; tg.tube([[0, 0, 0], [0.05, th * 0.5, 0.03], [0.1, th, 0]], [0.3, 0.2, 0.17], 7, {});
    for (let i = 0; i < (lod ? 3 : 5); i++) { const a = i * 1.26 + r() * 0.5, L = H * (0.34 + r() * 0.14), e = [Math.cos(a) * L * 0.75, th + L * 0.72, Math.sin(a) * L * 0.75]; tg.tube([[0.1, th - 0.2, 0], [e[0] * 0.4, th + L * 0.3, e[2] * 0.4], e], [0.13, 0.09, 0.04], 5, {}); forks.push(e); }
    tg.swayBy(0, (x, y) => [0.1 * (y / H) * (y / H), 0, 0]);
    // the crown: an umbrella of many small puffs that share the normals of one big dome, so it shades as a single soft volume
    const cols = o.green ? ['#4f7a3a', '#5f8a44', '#446c32', '#6c9650'] : ['#a586c6', '#b79bd6', '#9676b8', '#cbb6e2'], GRN = o.green ? '#3c5c2c' : '#58764a', Cy = th + H * 0.4, Rh = H * 0.5, Rv = H * 0.27, puffs = forks.map(e => [e[0], e[1], e[2]]);
    for (let k = 0, n = lod ? 9 : 36; k < n; k++) { const a = k * 2.39996 + r() * 0.6, ct = 1 - (k + 0.5) / n * 1.3, st = Math.sqrt(Math.max(0, 1 - ct * ct)), f = 0.62 + r() * 0.38; puffs.push([Math.cos(a) * st * Rh * f, Cy + ct * Rv * f, Math.sin(a) * st * Rh * f]); }
    const NC = o.cards | 0, core = NC ? 0.8 : 1;   // under the photographed clumps the puffs are only the crown's shadow
    puffs.forEach((e, i) => { const grn = !lod && i % 9 === 7, R = H * core * (lod ? 0.15 + r() * 0.05 : (0.09 + r() * 0.05) * (grn ? 0.5 : 1)), i0 = g.nv(), b = 0.9 + r() * 0.2;
      g.push().tr(e[0], e[1], e[2]).rx((r() - 0.5) * 1.6).rz((r() - 0.5) * 1.6).col(grn ? GRN : cols[i % 4]).rm(0.9, 0).sph(0, 0, 0, R * 1.2, R * 0.85, R * 1.2, lod ? 5 : 7, lod ? 3 : 4).pop(); g.jitter(i0, R * 0.2, i + 2);
      const P = g.p, N = g.n, C = g.c; for (let j = i0 * 3; j < P.length; j += 3) { let x = P[j] / Rh, y = (P[j + 1] - Cy + Rv * 0.5) / Rv, z = P[j + 2] / Rh; const l = Math.hypot(x, y, z) || 1; x = x / l * 0.55 + N[j] * 0.45; y = y / l * 0.55 + N[j + 1] * 0.45; z = z / l * 0.55 + N[j + 2] * 0.45; const m = Math.hypot(x, y, z) || 1; N[j] = x / m; N[j + 1] = y / m; N[j + 2] = z / m;
        const v = b * clamp(0.74 + (P[j + 1] - Cy) / Rv * 0.3, 0.6, 1.05); C[j] *= v; C[j + 1] *= v; C[j + 2] *= v; } });
    g.swayBy(0, (x, y, z) => [0.1 * (y / H) * (y / H) + 0.04, 0.035, x + z]);
    if (!lod && !o.green) { g.sway(null).col('#8a6ad8').rm(0.9, 0); for (let i = 0; i < 40; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * H * 0.55, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.05 + r() * 0.07; g.col(cols[i % 4]).quad([x - s, 0.02, z - s], [x - s, 0.02, z + s], [x + s, 0.02, z + s], [x + s, 0.02, z - s]); } }
    if (!NC) return [[tg, 'trunk'], [g, 'leaf']];
    // the crown as photographs: NC clumps round the dome and a few darker ones inside it (leafCardMat). The sheet's cells: 0 1 ficus and laurel
    // fig, 2 3 camphor and plane, 4 5 6 the jacaranda in bloom, 7 live oak; o.kind picks the tree, the tint brings its picture to the far
    // trees' colour (with the world's per-tree tint on top, as an instance colour: la.js, treeTint and FARB; the two street trees are brought
    // to one mean colour here). o.shade === false leaves the unseen puffs out (a tier whose trees cast no shadow)
    const cg = new Geo(), kind = o.kind | 0, CELLS = [[0, 1], [2, 3], [7, 7, 0, 7], [4, 5, 4, 5, 6]][kind] || [0, 1], TINT = [[0.67, 0.74, 0.58], [0.41, 0.531, 0.46], [0.7, 0.96, 0.52], [0.856, 0.688, 0.977]][kind] || WHITE;
    const card = (x, y, z, hs, k, dark) => { let nx = x / Rh, ny = (y - Cy + Rv * 0.5) / Rv + 0.3, nz = z / Rh; const l = Math.hypot(nx, ny, nz) || 1, cell = CELLS[k % CELLS.length], fl = r() < 0.5; nx /= l; ny /= l; nz /= l;
      const u0 = (cell % 4) / 4 + 0.004, u1 = (cell % 4 + 1) / 4 - 0.004, v0 = 1 - (Math.floor(cell / 4) + 1) / 2 + 0.004, v1 = v0 + 0.492, b = (0.9 + r() * 0.2) * clamp(0.74 + (y - Cy) / Rv * 0.32, 0.62, 1.08) * dark, i0 = cg.nv();
      cg._c = [TINT[0] * b, TINT[1] * b, TINT[2] * b]; cg.sway(0.1 * (y / H) * (y / H) + 0.04, 0.035, x + z);
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { cg.rm(sx, sy, hs, 0); cg.v(x, y, z, nx, ny, nz, (sx < 0) !== fl ? u0 : u1, sy < 0 ? v0 : v1); }
      cg.i.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); };
    for (let k = 0; k < 4; k++) { const a = k * 1.571 + r() * 0.8, d = Rh * (0.22 + r() * 0.2); card(Math.cos(a) * d, Cy + Rv * (0.05 + r() * 0.3), Math.sin(a) * d, H * 0.24, k, 0.5); }
    for (let k = 0; k < NC; k++) { const a = k * 2.39996 + r() * 0.5, ct = 1 - (k + 0.5) / NC * 1.4, st = Math.sqrt(Math.max(0, 1 - ct * ct)), f = 0.74 + r() * 0.22;
      card(Math.cos(a) * st * Rh * f, Cy + ct * Rv * f, Math.sin(a) * st * Rh * f, H * (0.18 + r() * 0.045), k, 1); }
    return o.shade === false ? [[tg, 'trunk'], [cg, 'leafCard']] : [[tg, 'trunk'], [g, 'leafShade'], [cg, 'leafCard']];
  };
  PROPS.hedge = (o, r) => { // bougainvillea: a lumpy green hedge covered in magenta bracts (o.len, o.h, o.color)
    const g = new Geo(), len = o.len || 6, h = o.h || 1.5, n = Math.max(2, Math.round(len / 1.0)), fl = lin(o.color || ['#d81e7a', '#e8408a', '#c81e9a', '#ff6a3a'][(o.seed | 0) % 4]);
    for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * len / n, R = len / n * 0.72, i0 = g.nv(); g.col('#2e5a22').rm(0.85, 0).sph(x, h * 0.5, (r() - 0.5) * 0.15, R, h * (0.5 + r() * 0.12), 0.5 + r() * 0.12, 8, 5); g.jitter(i0, 0.12, i + 1);
      g.tint(i0, (px, py, pz, cr, cg, cb) => { const a = hash3(Math.round(px * 3), Math.round(py * 3), Math.round(pz * 3), 4), v = 0.75 + 0.5 * hash3(Math.round(px * 9), Math.round(py * 9), Math.round(pz * 9), 2); return a > 0.42 && py > h * 0.2 ? [fl[0] * v, fl[1] * v, fl[2] * v] : [cr * v, cg * v, cb * v]; }); }
    g.swayBy(0, (x, y) => [0.012 * y, 0.012 * y, x * 2]); return [[g, 'leaf']];
  };
  const poolQuad = (g, x, z, R, col, k) => { g.col(mul3(lin(col), k || 1)); g.quad([x - R, 0.04, z - R], [x - R, 0.04, z + R], [x + R, 0.04, z + R], [x + R, 0.04, z - R], [0, 0, 1, 1]); };
  PROPS.lamp = (o, r) => { // the cobra-head street lamp: +z = over the road
    const g = new Geo(), pg = new Geo(), h = o.h || 9, arm = o.arm || 2.4, led = o.led, lc = led ? '#dfeaff' : '#ffb25a';
    g.col('#8a8e90').rm(0.45, 0.7).cyl(0, 0, 0, 0.2, 0.17, 0.5, 8).tube([[0, 0.5, 0], [0, h * 0.6, 0], [0, h - 0.5, 0], [0, h - 0.1, 0.25], [0, h, 0.9], [0, h + 0.05, arm - 0.5]], [0.1, 0.085, 0.07, 0.06, 0.055, 0.05], 7, {});
    g.col('#70757a').rm(0.4, 0.6); const i0 = g.nv(); g.sph(0, h + 0.02, arm - 0.1, 0.17, 0.085, 0.42, 8, 4); void i0;
    g.col(lc).rm(0.3, 0, 9, 1).box(0, h - 0.075, arm - 0.02, 0.2, 0.03, 0.42);
    if (o.banner !== false && r() > 0.5) { g.col(['#c8321e', '#1c4f8a', '#b86ad8'][(r() * 3) | 0]).rm(0.8, 0); g.quad2([0.1, h * 0.52, 0], [0.75, h * 0.52, 0], [0.75, h * 0.52 + 1.5, 0], [0.1, h * 0.52 + 1.5, 0]); g.col('#8a8e90').tube([[0, h * 0.52 + 1.5, 0], [0.8, h * 0.52 + 1.5, 0]], 0.015, 4, {}); }
    if (o.pool !== false) { poolQuad(pg, 0, arm * 0.85, h * 1.3, lc, 0.5); if (o.kerb) for (let i = 1; i < pg.p.length; i += 3) pg.p[i] -= o.kerb; } return [[g, 'paint'], [pg, 'pool']];
  };
  PROPS.signal = (o, r) => { // a signal on a mast arm over the road (+z); o.state 'red' | 'amber' | 'green' | 'off'
    const g = new Geo(), st = o.state || 'red', arm = o.arm || 6.5, h = 5.6, on = { red: 0, amber: 1, green: 2 }[st];
    g.col('#6c7074').rm(0.5, 0.6).cyl(0, 0, 0, 0.24, 0.2, 0.6, 8).tube([[0, 0.6, 0], [0, h, 0]], [0.13, 0.1], 7, {}).tube([[0, h - 0.4, 0], [0, h - 0.1, 1.2], [0, h, arm]], [0.09, 0.08, 0.055], 6, { cap1: true });
    const head = (x, y, z, rot) => { g.push().tr(x, y, z).ry(rot); g.col('#d8b21a').rm(0.6, 0).box(0, 0, -0.14, 0.5, 1.25, 0.03); g.col('#14161a').rm(0.5, 0.1).box(0, 0.06, 0, 0.34, 1.12, 0.26);
      [['#ff2a1a', 0], ['#ffb21a', 1], ['#2aff6a', 2]].forEach(([c, k]) => { const yy = 0.98 - k * 0.36; g.col(on === k ? c : mul3(lin(c), 0.08)).rm(0.3, 0, on === k ? 7 : 0, 0); g.push().tr(0, yy, 0.131).rx(Math.PI / 2).cyl(0, 0, 0, 0.105, 0.105, 0.01, 10, { caps: 't' }).pop(); g.col('#14161a').rm(0.6, 0).box(0, yy + 0.11, 0.2, 0.26, 0.02, 0.14); }); g.pop(); };
    head(0, h - 1.35, arm - 0.4, Math.PI / 2); head(0, h - 1.35, arm * 0.5, Math.PI / 2); head(0, 2.6, 0.3, Math.PI / 2);
    const sn = 'street' + ((o.seed | 0) % 3), sy = h - 0.95, z0 = 1.0, z1 = 2.8;
    g.col('#fff').rm(0.6, 0).sign(sn, [0.07, sy, z1], [0.07, sy, z0], [0.07, sy + 0.45, z0], [0.07, sy + 0.45, z1]).sign(sn, [-0.07, sy, z0], [-0.07, sy, z1], [-0.07, sy + 0.45, z1], [-0.07, sy + 0.45, z0]); g.col('#6c7074').rm(0.5, 0.6).box(0, sy, (z0 + z1) / 2, 0.12, 0.45, z1 - z0 - 0.02, { skip: 'lr' });
    void r; return g;
  };
  PROPS.pole = (o, r) => { // a wooden utility pole; o.wires = [dx, dz] to the next pole (the wires sag between them)
    const g = new Geo(), h = o.h || 10.5;
    g.col('#5a4634').rm(0.9, 0).tube([[0, 0, 0], [0.04, h * 0.5, 0.02], [0.08, h, 0]], [0.17, 0.14, 0.11], 7, { cap1: true });
    g.col('#4e3c2c').box(0.08, h - 1.0, 0.13, 2.4, 0.11, 0.1).box(0.08, h - 2.0, 0.13, 1.6, 0.1, 0.09);
    const att = [[-1.1, h - 0.86], [-0.5, h - 0.86], [0.66, h - 0.86], [1.26, h - 0.86], [-0.6, h - 1.86], [0.76, h - 1.86]];
    for (const a of att) g.col('#c8ccd0').rm(0.3, 0).cyl(a[0], a[1], 0.13, 0.035, 0.05, 0.13, 6);
    if (r() > 0.45) { g.col('#8a9094').rm(0.5, 0.5).cyl(0.42, h - 3.6, 0.1, 0.26, 0.26, 0.85, 10, { caps: 'bt' }); g.col('#3c4044').tube([[0.42, h - 2.75, 0.1], [0.5, h - 2.3, 0.13], [0.76, h - 1.9, 0.13]], 0.015, 4, {}); }
    if (o.wires) { const dx = o.wires[0], dz = o.wires[1], L = Math.hypot(dx, dz); g.col('#1a1a1c').rm(0.6, 0.2);
      for (let i = 0; i < 7; i++) { const a = i < 6 ? att[i] : [0.2, h - 4.2], sag = L * (i < 6 ? 0.028 : 0.04), pts = []; for (let k = 0; k <= 8; k++) { const t2 = k / 8; pts.push([a[0] + dx * t2, a[1] + 0.13 - sag * 4 * t2 * (1 - t2), 0.13 + dz * t2]); } g.tube(pts, i < 6 ? 0.012 : 0.028, 3, {}); } }
    return g;
  };
  PROPS.billboard = (o, r) => { // a monopole bulletin, the ad faces +z and another faces -z; o.ad 0..7, o.lit
    const g = new Geo(), ad = (o.ad === undefined ? (r() * 8) | 0 : o.ad) % 8, W = 11, Hh = 5.5, y0 = o.y || 8, lit = o.lit === false ? 0 : 1.15;
    g.col('#5c6064').rm(0.5, 0.7).cyl(0, 0, 0, 0.55, 0.42, y0 - 0.15, 12, { caps: '' }).box(0, y0 - 0.3, 0, W + 0.5, 0.3, 1.3).box(0, y0 + Hh, 0, W + 0.3, 0.16, 0.5);
    for (let i = 0; i < 7; i++) g.box(-W / 2 + i * W / 6, y0, 0, 0.1, Hh, 0.4);
    g.col('#3a3d40').rm(0.6, 0.5); for (const z of [0.68, -0.68]) { g.tube([[-W / 2, y0 + 0.75, z], [W / 2, y0 + 0.75, z]], 0.02, 4, {}); for (let i = 0; i <= 6; i++) g.tube([[-W / 2 + i * W / 6, y0, z], [-W / 2 + i * W / 6, y0 + 0.75, z]], 0.02, 4, {}); }
    g.col('#fff').rm(0.55, 0, lit, 1).sign('ad' + ad, [-W / 2, y0 + 0.05, 0.22], [W / 2, y0 + 0.05, 0.22], [W / 2, y0 + Hh, 0.22], [-W / 2, y0 + Hh, 0.22]).sign('ad' + ((ad + 3) % 8), [W / 2, y0 + 0.05, -0.22], [-W / 2, y0 + 0.05, -0.22], [-W / 2, y0 + Hh, -0.22], [W / 2, y0 + Hh, -0.22]);
    for (let i = 0; i < 4; i++) for (const z of [1, -1]) { const x = -W / 2 + (i + 0.5) * W / 4; g.col('#2a2c30').rm(0.5, 0.5).tube([[x, y0 - 0.1, z * 0.3], [x, y0 - 0.25, z * 1.5]], 0.025, 4, {}); g.col('#fff2d8').rm(0.3, 0, 6, 1).box(x, y0 - 0.33, z * 1.5, 0.34, 0.07, 0.16); }
    return g;
  };
  PROPS.busStop = (o, r) => {
    const g = new Geo(), W = 3.8, D = 1.5, Hh = 2.45; void r;
    g.col('#3a4a56').rm(0.4, 0.7); for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2 - 0.3]) g.tube([[x, 0, z], [x, Hh, z]], 0.04, 6, {});
    g.col('#2c3a44').rm(0.35, 0.6).box(0, Hh, 0.1, W + 0.5, 0.09, D + 0.7).col('#9ad0e8').rm(0.1, 0.1).box(0, Hh - 0.02, 0.1, W + 0.3, 0.02, D + 0.5);
    g.col('#22303a').rm(0.08, 0.3).box(0, 0.35, -D / 2, W - 0.1, Hh - 0.6, 0.03).box(-W / 2, 0.35, -0.2, 0.03, Hh - 0.6, D - 0.5);
    g.col('#fff').rm(0.4, 0, 1.3, 1).sign('bus', [W / 2 - 0.02, 0.5, 0.45], [W / 2 - 0.02, 0.5, -0.75], [W / 2 - 0.02, Hh - 0.25, -0.75], [W / 2 - 0.02, Hh - 0.25, 0.45]).sign('ad6', [W / 2 + 0.02, 0.5, -0.75], [W / 2 + 0.02, 0.5, 0.45], [W / 2 + 0.02, Hh - 0.25, 0.45], [W / 2 + 0.02, Hh - 0.25, -0.75]);
    g.col('#2c3a44').rm(0.4, 0.6).box(W / 2, 0, -0.15, 0.08, Hh - 0.2, 1.3, { skip: 'lr' });
    for (let i = 0; i < 4; i++) g.col('#a8784a').rm(0.7, 0).box(-0.3, 0.46 + (i > 2 ? 0.25 : 0), -0.52 + (i > 2 ? -0.12 : i * 0.13), 2.4, 0.035, 0.1);
    g.col('#3a4a56').rm(0.4, 0.7); for (const x of [-1.3, 0.7]) g.box(x, 0, -0.38, 0.06, 0.46, 0.4);
    g.tube([[W / 2 + 0.9, 0, 0.6], [W / 2 + 0.9, 2.9, 0.6]], 0.035, 6, {}); g.col('#fff').rm(0.5, 0).sign('shield', [W / 2 + 0.65, 2.3, 0.64], [W / 2 + 1.15, 2.3, 0.64], [W / 2 + 1.15, 2.8, 0.64], [W / 2 + 0.65, 2.8, 0.64]);
    return g;
  };
  PROPS.hydrant = () => { const g = new Geo(); g.col('#e8b81a').rm(0.45, 0.2).cyl(0, 0, 0, 0.17, 0.17, 0.05, 10).cyl(0, 0.05, 0, 0.115, 0.105, 0.48, 10, { caps: '' }).cyl(0, 0.53, 0, 0.14, 0.14, 0.04, 10).sph(0, 0.57, 0, 0.115, 0.1, 0.115, 10, 4, { t1: 1.5708 });
    g.col('#c89a14').cyl(0, 0.66, 0, 0.03, 0.03, 0.05, 6); for (const a of [0, Math.PI]) g.push().tr(0, 0.38, 0).ry(a).rz(-Math.PI / 2).cyl(0, 0.1, 0, 0.055, 0.055, 0.07, 8).cyl(0, 0.17, 0, 0.065, 0.065, 0.03, 6).pop();
    g.push().tr(0, 0.34, 0).rx(Math.PI / 2).cyl(0, 0.1, 0, 0.075, 0.075, 0.07, 8).cyl(0, 0.17, 0, 0.085, 0.085, 0.035, 6).pop(); return g.shade(0.25, 0.7); };
  PROPS.dumpster = (o, r) => { const g = new Geo(), c = ['#2a5a3a', '#1e3a6a', '#5a2a22', '#3a3e42'][(o.color === undefined ? (r() * 4) | 0 : o.color) % 4];
    g.col(c).rm(0.6, 0.4).box(0, 0.15, 0, 1.9, 1.05, 1.15, { t: [1, 1.12], tz: 0.07 }).box(0, 0.5, 0, 2.02, 0.12, 1.2, { skip: 'tb' });
    g.col(mul3(lin(c), 0.6)); for (const x of [-0.98, 0.98]) g.box(x, 0.62, 0, 0.1, 0.16, 0.6);
    g.col('#16181a').rm(0.75, 0).push().tr(0, 1.2, -0.62).rx(-0.12 - r() * 0.2).box(-0.48, 0, 0.68, 0.93, 0.05, 1.36).pop().push().tr(0, 1.2, -0.62).rx(-0.05).box(0.48, 0, 0.68, 0.93, 0.05, 1.36).pop();
    g.col('#1c1c1e').rm(0.8, 0); for (const x of [-0.8, 0.8]) for (const z of [-0.45, 0.45]) g.push().tr(x, 0.08, z).rz(Math.PI / 2).cyl(0, -0.03, 0, 0.08, 0.08, 0.06, 8, { caps: 'bt' }).pop();
    return g.shade(0.5, 0.62); };
  const palletGeo = (g, y, rot, r) => { g.push().tr(0, y, 0).ry(rot); const c = lin('#b89868'); for (const z of [-0.45, 0, 0.45]) g.col(mul3(c, 0.8 + r() * 0.3)).rm(0.85, 0).box(0, 0.022, z, 1.2, 0.1, 0.09);
    for (let i = 0; i < 7; i++) g.col(mul3(c, 0.8 + r() * 0.35)).box(-0.55 + i * 0.183, 0.122, 0, 0.1, 0.022, 1.0); for (const x of [-0.55, 0, 0.55]) g.col(mul3(c, 0.75 + r() * 0.3)).box(x, 0, 0, 0.1, 0.022, 1.0); g.pop(); };
  PROPS.pallet = (o, r) => { const g = new Geo(); palletGeo(g, 0, 0, r); return g; };
  PROPS.pallets = (o, r) => { const g = new Geo(), n = o.n || 4 + ((r() * 4) | 0); for (let i = 0; i < n; i++) palletGeo(g, i * 0.146, (r() - 0.5) * 0.14, r); return g; };
  PROPS.crate = (o, r) => { const g = new Geo(), s = o.s || 1, c = lin('#b08a58'); void r;
    g.col(c).rm(0.85, 0).box(0, 0, 0, s, s, s); g.col(mul3(c, 0.72));
    for (const sg of [-1, 1]) { g.box(sg * (s / 2 - 0.05), 0, s / 2 + 0.012, 0.1, s, 0.025).box(sg * (s / 2 - 0.05), 0, -s / 2 - 0.012, 0.1, s, 0.025).box(s / 2 + 0.012, 0, sg * (s / 2 - 0.05), 0.025, s, 0.1).box(-s / 2 - 0.012, 0, sg * (s / 2 - 0.05), 0.025, s, 0.1); }
    for (const y of [0, s - 0.1]) g.box(0, y, s / 2 + 0.012, s - 0.2, 0.1, 0.025).box(0, y, -s / 2 - 0.012, s - 0.2, 0.1, 0.025).box(s / 2 + 0.012, y, 0, 0.025, 0.1, s - 0.2).box(-s / 2 - 0.012, y, 0, 0.025, 0.1, s - 0.2);
    g.col(mul3(c, 0.6)); for (let i = 1; i < 5; i++) g.box(-s / 2 + i * s / 5, s, 0, 0.012, 0.004, s);
    g.col('#fff').rm(0.8, 0).sign('arrow', [s * 0.14, s * 0.3, s / 2 + 0.004], [-s * 0.14, s * 0.3, s / 2 + 0.004], [-s * 0.14, s * 0.58, s / 2 + 0.004], [s * 0.14, s * 0.58, s / 2 + 0.004]);
    return g.shade(0.3, 0.75); };
  PROPS.crateMil = (o, r) => { const g = new Geo(), W = o.len || 1.7, D = 0.62, Hh = 0.5, c = lin('#4a5238'); void r;
    g.col(c).rm(0.7, 0.1).box(0, 0.04, 0, W, Hh, D).box(0, Hh + 0.04, 0, W + 0.03, 0.07, D + 0.03); g.col(mul3(c, 0.7)); for (const x of [-W / 2 + 0.18, W / 2 - 0.18]) g.box(x, 0, 0, 0.09, 0.04, D).box(x, 0.04, D / 2 + 0.012, 0.07, Hh + 0.07, 0.025);
    g.col('#1c1e1c').rm(0.4, 0.8); for (const x of [-W * 0.28, W * 0.28]) g.box(x, Hh - 0.03, D / 2 + 0.02, 0.07, 0.12, 0.03);
    g.col('#c8b888').rm(0.9, 0); for (const x of [-1, 1]) g.tube([[x * (W / 2 + 0.01), 0.36, -0.14], [x * (W / 2 + 0.09), 0.26, 0], [x * (W / 2 + 0.01), 0.36, 0.14]], 0.014, 4, {});
    g.col('#fff').rm(0.75, 0).sign('mil', [-0.3, 0.12, D / 2 + 0.004], [0.3, 0.12, D / 2 + 0.004], [0.3, 0.42, D / 2 + 0.004], [-0.3, 0.42, D / 2 + 0.004]);
    return g.shade(0.2, 0.75); };
  const drumGeo = (g, x, y, z, col, haz, rust) => { const c = lin(col); g.col(c).rm(haz ? 0.45 : 0.55, 0.55).cyl(x, y, z, 0.29, 0.29, 0.88, 14, { caps: '' });
    for (const yy of [0, 0.29, 0.58, 0.86]) g.col(mul3(c, 0.85)).cyl(x, y + yy, z, 0.302, 0.302, 0.025, 14, { caps: '' });
    g.col(mul3(c, 0.7)).cyl(x, y + 0.84, z, 0.28, 0.28, 0.001, 14, { caps: 't' }); g.col('#1e1e20').rm(0.5, 0.6).cyl(x + 0.16, y + 0.84, z, 0.035, 0.035, 0.02, 6).cyl(x - 0.12, y + 0.84, z + 0.1, 0.02, 0.02, 0.015, 6);
    if (haz) g.rm(0.5, 0.2).signArc('haz', x, y + 0.36, z, 0.293, 1.5708 + 0.62, 1.5708 - 0.62, 0.36, 6);
    if (rust) { const i0 = g.nv(); void i0; } };
  const DRUMC = ['#2a5a8a', '#5a6068', '#3a6a4a', '#8a5a2a', '#22262a'];
  PROPS.drum = (o, r) => { const g = new Geo(); drumGeo(g, 0, 0, 0, DRUMC[(o.color === undefined ? (r() * 5) | 0 : o.color) % 5], false); return g.shade(0.2, 0.7); };
  PROPS.drumX = () => { const g = new Geo(); drumGeo(g, 0, 0, 0, '#c8281e', true); return g.shade(0.2, 0.75); };
  PROPS.barrier = (o, r) => { const g = new Geo(), L = o.len || 3, pl = o.plastic; void r;
    g.col(pl ? (pl === 2 ? '#e8e8e8' : '#e8641a') : '#b4b0a8').rm(pl ? 0.5 : 0.9, 0).extrude([[-0.3, 0], [0.3, 0], [0.3, 0.08], [0.16, 0.3], [0.09, 0.78], [-0.09, 0.78], [-0.16, 0.3], [-0.3, 0.08]], -L / 2, L / 2);
    if (!pl) { g.col('#3a3834'); for (const x of [-L * 0.3, L * 0.3]) for (const z of [-1, 1]) g.box(x, 0, z * 0.295, 0.3, 0.07, 0.02); g.col('#e8c21a').rm(0.7, 0).box(0, 0.5, 0.135, L * 0.6, 0.1, 0.01, { skip: 'k' }); }
    return g.ry ? g.shade(0.2, 0.72) : g; };
  PROPS.cone = () => { const g = new Geo(); g.col('#1a1a1c').rm(0.8, 0).box(0, 0, 0, 0.38, 0.035, 0.38).col('#f0641a').rm(0.6, 0).cyl(0, 0.035, 0, 0.14, 0.035, 0.68, 10, { caps: 't' });
    g.col('#f4f4f4').rm(0.35, 0).cyl(0, 0.3, 0, 0.107, 0.092, 0.1, 10, { caps: '' }).cyl(0, 0.47, 0, 0.079, 0.066, 0.08, 10, { caps: '' }); return g; };
  PROPS.fence = (o, r) => { // chain-link along x; o.len, o.h, o.barbed, o.slats (a privacy tarp)
    const g = new Geo(), m = new Geo(), L = o.len || 6, h = o.h || 2.4, n = Math.max(1, Math.round(L / 3)); void r;
    g.col('#9a9ea2').rm(0.45, 0.8); for (let i = 0; i <= n; i++) { const x = -L / 2 + i * L / n; g.tube([[x, 0, 0], [x, h + 0.05, 0]], 0.03, 5, { cap1: true }); if (o.barbed) g.tube([[x, h, 0], [x, h + 0.3, 0.22]], 0.02, 4, {}); }
    g.tube([[-L / 2, h, 0], [L / 2, h, 0]], 0.022, 5, {}).tube([[-L / 2, 0.08, 0], [L / 2, 0.08, 0]], 0.012, 4, {});
    if (o.barbed) for (let k = 0; k < 3; k++) g.tube([[-L / 2, h + 0.1 + k * 0.1, 0.07 + k * 0.073], [L / 2, h + 0.1 + k * 0.1, 0.07 + k * 0.073]], 0.008, 3, {});
    m.quad([-L / 2, 0.05, 0], [L / 2, 0.05, 0], [L / 2, h, 0], [-L / 2, h, 0]);
    const parts = [[g, 'paint'], [m, 'chainlink']];
    if (o.slats) { const tg = new Geo(); tg.quad([-L / 2 + 0.05, 0.1, -0.02], [L / 2 - 0.05, 0.1, -0.02], [L / 2 - 0.05, h - 0.2, -0.02], [-L / 2 + 0.05, h - 0.2, -0.02]); parts.push([tg, K.material('tarp', { color: '#3c5a3a' })]); }
    return parts;
  };
  PROPS.container = (o, r) => { // o.color 0..5, o.len 6 | 12, o.lod 1 = flat walls, o.open: the doors stand open
    const g = new Geo(), ci = (o.color === undefined ? (r() * 6) | 0 : o.color) % 6, L = o.len === 12 ? 12.19 : 6.06, W = 2.44, Hh = 2.59, lod = o.lod | 0;
    const c = lin(['#a82a1c', '#1c4a80', '#2a6238', '#cbbc98', '#d8821a', '#565c64'][ci]), dk = mul3(c, 0.72);
    g.col(dk).rm(0.6, 0.3).box(0, 0, 0, W, 0.16, L).box(0, Hh - 0.12, 0, W, 0.12, L);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { g.col(dk).box(x * (W / 2 - 0.08), 0.16, z * (L / 2 - 0.08), 0.16, Hh - 0.28, 0.16); g.col('#2a2c2e').rm(0.5, 0.6); for (const y of [0, Hh - 0.12]) g.box(x * (W / 2 - 0.085), y, z * (L / 2 - 0.085), 0.18, 0.12, 0.18); }
    g.col(c).rm(0.55, 0.35);
    if (lod) { g.box(0, 0.16, 0, W - 0.06, Hh - 0.28, L - 0.2); }
    else { const n = Math.round((L - 0.32) / 0.28), z0 = -L / 2 + 0.16, dz = (L - 0.32) / n, y0 = 0.16, y1 = Hh - 0.12;
      for (const sx of [-1, 1]) { const xo = sx * (W / 2 - 0.01), xi = sx * (W / 2 - 0.05); for (let i = 0; i < n; i++) { const a = z0 + i * dz; const P = (x, z, y) => [x, y, z], seq = [[xi, a], [xi, a + dz * 0.25], [xo, a + dz * 0.5], [xo, a + dz * 0.75], [xi, a + dz]];
          for (let k = 0; k < 4; k++) { const A = seq[k], B = seq[k + 1]; g.col(k % 2 ? mul3(c, 0.9) : c); if (sx > 0) g.quad(P(B[0], B[1], y0), P(A[0], A[1], y0), P(A[0], A[1], y1), P(B[0], B[1], y1)); else g.quad(P(A[0], A[1], y0), P(B[0], B[1], y0), P(B[0], B[1], y1), P(A[0], A[1], y1)); } } }
      g.col(mul3(c, 0.95)).box(0, Hh - 0.02, 0, W - 0.1, 0.02, L - 0.2); for (let i = 0; i < Math.round(L / 0.6); i++) g.box(0, Hh, -L / 2 + 0.4 + i * 0.6, W - 0.3, 0.02, 0.2);
      const nb = 8, bx = (W - 0.32) / nb; for (let i = 0; i < nb; i++) { g.col(i % 2 ? c : mul3(c, 0.88)).box(-W / 2 + 0.16 + (i + 0.5) * bx, 0.16, -L / 2 + 0.05 + (i % 2 ? 0.03 : 0), bx, Hh - 0.28, 0.03); } }
    // the doors (+z end): two leaves with locking bars
    const dz2 = L / 2 - 0.03;
    for (const sx of [-1, 1]) { const op = o.open ? 1.9 : 0; g.push().tr(sx * (W / 2 - 0.08), 0, dz2).ry(-sx * op); const x = -sx * (W / 4 - 0.04);
      g.col(c).rm(0.55, 0.35).box(x, 0.16, 0, W / 2 - 0.1, Hh - 0.28, 0.05); g.col(mul3(c, 0.8)); for (const y of [0.5, 1.2, 1.9]) g.box(x, y, 0.03, W / 2 - 0.16, 0.06, 0.02);
      g.col('#b8bcc0').rm(0.35, 0.8); for (const k of [0.3, 0.72]) { const bx2 = -sx * (W / 2 - 0.1) * k; g.tube([[bx2, 0.14, 0.06], [bx2, Hh - 0.1, 0.06]], 0.018, 5, {}); g.box(bx2 + 0.06, 1.15, 0.06, 0.16, 0.035, 0.03); } g.pop(); }
    g.col('#fff').rm(0.6, 0.2); const lw = 2.0, lh = 1.0, ly = 1.25;
    for (const sx of [-1, 1]) { const x = sx * (W / 2 + 0.002), z = L === 12.19 ? 3.5 : 1.4; g.sign('cont' + ci, [x, ly, sx * (z + lw / 2) * 1 - (sx > 0 ? 0 : 0)], [x, ly, sx * (z - lw / 2)], [x, ly + lh, sx * (z - lw / 2)], [x, ly + lh, sx * (z + lw / 2)]); }
    return g.shade(0.35, 0.8);
  };
  PROPS.scaffold = (o, r) => { // bays along x (2.5 m), 1.3 m deep, levels of 2 m; o.net: debris netting on the +z face
    const g = new Geo(), nb = o.bays || 2, nl = o.levels || 3, bw = 2.5, d = 1.3, lh = 2.0, x0 = -nb * bw / 2, T2 = 0.025;
    g.col('#8a8e92').rm(0.4, 0.85);
    for (let i = 0; i <= nb; i++) for (const z of [-d / 2, d / 2]) { const x = x0 + i * bw; g.tube([[x, 0, z], [x, nl * lh + 1.05, z]], T2, 5, {}); g.box(x, 0, z, 0.16, 0.02, 0.16); }
    for (let l = 1; l <= nl; l++) { const y = l * lh;
      for (const z of [-d / 2, d / 2]) { g.tube([[x0, y, z], [x0 + nb * bw, y, z]], T2, 4, {}); g.tube([[x0, y + 1.0, z], [x0 + nb * bw, y + 1.0, z]], T2, 4, {}); if (z > 0) g.tube([[x0, y + 0.5, z], [x0 + nb * bw, y + 0.5, z]], T2 * 0.8, 4, {}); }
      for (let i = 0; i <= nb; i++) g.tube([[x0 + i * bw, y, -d / 2], [x0 + i * bw, y, d / 2]], T2, 4, {});
      for (let i = 0; i < nb; i++) for (let k = 0; k < 4; k++) g.col(mul3(lin('#b8975e'), 0.8 + r() * 0.3)).rm(0.85, 0).box(x0 + (i + 0.5) * bw, y + 0.03, -d / 2 + 0.18 + k * 0.31, bw - 0.06, 0.04, 0.29);
      g.col('#b8975e').box(0, y + 0.07, d / 2 - 0.02, nb * bw, 0.15, 0.025); g.col('#8a8e92').rm(0.4, 0.85); }
    for (let i = 0; i < nb; i++) for (let l = 0; l < nl; l++) { const a = x0 + i * bw, b = a + bw, fl = (i + l) % 2; g.tube([[fl ? a : b, l * lh + 0.1, -d / 2], [fl ? b : a, (l + 1) * lh - 0.1, -d / 2]], T2 * 0.8, 4, {}); }
    g.col('#c8ccd0').rm(0.4, 0.7); for (const z of [-0.2, 0.2]) g.tube([[x0 + 0.3, 0, d / 2 + 0.1 + z * 0], [x0 + 0.3 + (z > 0 ? 0.4 : 0), nl * lh + 0.6, d / 2 + 0.1]].map((p, k) => [x0 + 0.3 + z, p[1], d / 2 + 0.12 - k * 0.0]), 0.02, 4, {});
    for (let y = 0.3; y < nl * lh + 0.5; y += 0.3) g.tube([[x0 + 0.1, y, d / 2 + 0.12], [x0 + 0.5, y, d / 2 + 0.12]], 0.014, 3, {});
    const parts = [[g, 'paint']];
    if (o.net) { const ng = new Geo(); ng.quad([x0, 0.3, d / 2 + 0.04], [x0 + nb * bw, 0.3, d / 2 + 0.04], [x0 + nb * bw, nl * lh + 1, d / 2 + 0.04], [x0, nl * lh + 1, d / 2 + 0.04]); parts.push([ng, K.material('sheet', { color: o.net === 2 ? '#2a6a4a' : '#dfe8ea' })]); }
    return parts;
  };
  PROPS.portaloo = (o, r) => { const g = new Geo(), c = lin(['#1e5aa8', '#2a7a4a', '#7a8088'][(o.color === undefined ? (r() * 3) | 0 : o.color) % 3]);
    g.col('#3a3e42').rm(0.7, 0).box(0, 0, 0, 1.2, 0.12, 1.25).col(c).rm(0.5, 0).box(0, 0.12, -0.02, 1.1, 2.05, 1.15);
    g.col('#e8ecec').rm(0.4, 0).box(0, 2.17, -0.02, 1.16, 0.06, 1.2).push().tr(0, 2.23, -0.02).sc(1, 0.35, 1).sph(0, 0, 0, 0.56, 0.56, 0.58, 8, 3, { t1: 1.5708 }).pop();
    g.col(mul3(c, 0.82)).box(0, 0.2, 0.56, 0.84, 1.86, 0.03).col(mul3(c, 0.6)); for (const y of [0.5, 1.9]) g.box(0, y, 0.58, 0.7, 0.12, 0.012);
    g.col('#1c1e20').rm(0.4, 0.7).box(0.34, 1.1, 0.585, 0.05, 0.16, 0.04).col('#2c3034').tube([[-0.4, 2.2, -0.45], [-0.4, 2.55, -0.45]], 0.04, 6, { cap1: true });
    g.col('#fff').rm(0.6, 0).sign('loo', [-0.2, 1.42, 0.578], [0.2, 1.42, 0.578], [0.2, 1.82, 0.578], [-0.2, 1.82, 0.578]); return g.shade(0.4, 0.72); };
  const tyreGeo = (g, x, y, z, R, w, tilt, rot) => { g.push().tr(x, y, z).ry(rot || 0).rx(tilt || 0).sc(1, w / (R * 0.56), 1).col('#17171a').rm(0.88, 0).ring(0, 0, 0, R * 0.72, R * 0.28, 12, 6, 'y').pop(); };
  PROPS.tyres = (o, r) => { const g = new Geo(), n = o.n || 4 + ((r() * 3) | 0); for (let i = 0; i < n; i++) tyreGeo(g, (r() - 0.5) * 0.08, 0.11 + i * 0.215, (r() - 0.5) * 0.08, 0.33, 0.215, 0, r() * 3);
    if (o.pile !== false && r() > 0.4) tyreGeo(g, 0.62, 0.3, 0.1, 0.33, 0.215, 1.25, r() * 3); return g.shade(0.25, 0.7); };
  PROPS.stringLights = (o, r) => { // a sagging wire of warm bulbs from the origin to o.to = [dx, dy, dz]
    const g = new Geo(), to = o.to || [8, 0, 0], n = o.n || Math.max(6, Math.round(Math.hypot(to[0], to[1], to[2]) / 0.7)), sag = Math.hypot(to[0], to[2]) * 0.07, pts = []; void r;
    const cols = o.colors ? ['#ff5a4a', '#ffd23f', '#4dc3ff', '#7aff8a', '#ff7ad8'] : ['#ffcf8a'];
    for (let k = 0; k <= 10; k++) { const t2 = k / 10; pts.push([to[0] * t2, to[1] * t2 - sag * 4 * t2 * (1 - t2), to[2] * t2]); }
    g.col('#141416').rm(0.7, 0).tube(pts, 0.008, 3, {});
    for (let i = 0; i < n; i++) { const t2 = (i + 0.5) / n, x = to[0] * t2, y = to[1] * t2 - sag * 4 * t2 * (1 - t2), z = to[2] * t2; g.col(cols[i % cols.length]).rm(0.3, 0, 7, 0.85).sph(x, y - 0.06, z, 0.035, 0.045, 0.035, 5, 3); }
    return g;
  };
  PROPS.foodTruck = (o, r) => { // SABICH TACO: the service side is +x; parked, static
    const g = new Geo(), c = lin('#f2c21a'); void r;
    g.col('#1a1a1c').rm(0.6, 0.3).box(0, 0.38, -0.2, 2.1, 0.2, 6.4);
    g.col(c).rm(0.42, 0.25).box(0, 0.58, -1.0, 2.3, 2.5, 4.6).col('#f4f0e6').box(0, 0.58, 2.2, 2.2, 1.0, 1.8).box(0, 1.58, 2.0, 2.2, 0.85, 1.4, { t: [0.94, 0.7], tz: -0.2 });
    g.col('#101418').rm(0.07, 0.2).box(0, 1.62, 2.52, 1.96, 0.74, 0.5, { t: [0.94, 0.4], tz: -0.42, skip: 'kb' }); for (const x of [-1, 1]) g.box(x * 1.085, 1.66, 2.05, 0.03, 0.6, 0.9);
    g.col('#c8ccd0').rm(0.3, 0.8).box(0, 0.5, 3.1, 2.2, 0.22, 0.14); g.col('#fff8e0').rm(0.3, 0, 5, 1); for (const x of [-0.8, 0.8]) g.box(x, 0.95, 3.1, 0.3, 0.2, 0.04);
    g.col('#ff2a1a').rm(0.3, 0, 1.4, 1); for (const x of [-0.95, 0.95]) g.box(x, 0.9, -3.31, 0.2, 0.3, 0.03);
    // the service window with its awning, counter and menu
    g.col('#14161a').rm(0.5, 0.1).box(1.14, 1.55, -1.0, 0.04, 1.05, 2.9).col('#c8ccd0').rm(0.3, 0.7).box(1.36, 1.5, -1.0, 0.44, 0.05, 3.0);
    g.col('#c8321e').rm(0.7, 0).push().tr(1.15, 2.66, -1.0).rz(-0.42).box(0.6, 0, 0, 1.2, 0.04, 3.1).pop(); g.col('#f4f0e6').push().tr(1.15, 2.66, -1.0).rz(-0.42); for (let i = 0; i < 4; i++) g.box(0.6, 0.005, -1.16 + i * 0.775, 1.2, 0.04, 0.38); g.pop();
    g.col('#fff').rm(0.5, 0, 0.5, 1).sign('truck', [1.156, 0.62, 0.6], [1.156, 0.62, -2.6], [1.156, 1.5, -2.6], [1.156, 1.5, 0.6]).sign('truck', [-1.156, 1.0, -3.0], [-1.156, 1.0, 1.0], [-1.156, 2.5, 1.0], [-1.156, 2.5, -3.0]);
    g.rm(0.5, 0, 1.2, 1).sign('menu', [1.17, 1.6, 1.25], [1.17, 1.6, 0.55], [1.17, 2.3, 0.55], [1.17, 2.3, 1.25]);
    g.col('#9aa0a4').rm(0.4, 0.7).box(0.3, 3.08, -1.6, 0.8, 0.3, 0.8).cyl(-0.5, 3.08, 0, 0.16, 0.16, 0.35, 8);
    for (const z of [2.1, -2.2]) for (const x of [-1, 1]) { g.push().tr(x * 1.0, 0.42, z).rz(Math.PI / 2).col('#17171a').rm(0.88, 0).cyl(0, -0.14, 0, 0.42, 0.42, 0.28, 12, { caps: 'bt' }).col('#b8bcc0').rm(0.35, 0.8).cyl(0, x > 0 ? -0.15 : 0.13, 0, 0.24, 0.24, 0.02, 8, { caps: 'bt' }).pop(); }
    for (let i = 0; i < 9; i++) g.col(['#ff5a4a', '#ffd23f', '#4dc3ff', '#7aff8a'][i % 4]).rm(0.3, 0, 6, 0.85).sph(1.75 - Math.abs(i - 4) * 0.0, 2.12, -2.4 + i * 0.35, 0.04, 0.05, 0.04, 5, 3);
    return g.shade(0.5, 0.7);
  };

  /* ---- the vault POD: a 2.4 m armoured glass-and-steel cube, origin = the centre of its base ---- */
  function podProp(o) {
    const T = TH, S = 2.4, hs = S / 2, grp = new T.Group(); grp.name = 'lk-pod';
    let ent = K._geoC.pod;
    if (!ent) {
      const g = new Geo(), gl = new Geo(), dg = new Geo(), dgl = new Geo(), cr = new Geo(), st = '#30343a', B = 0.14;
      // the skid base and the roof plate (they ride on it)
      g.col('#22252a').rm(0.5, 0.8).box(0, 0, 0, S, 0.16, S).col('#3a3f46').rm(0.55, 0.75).box(0, S - 0.1, 0, S, 0.1, S);
      g.col('#2a2e34'); for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) if ((i + k) % 2) g.box(-0.9 + i * 0.36, S, -0.9 + k * 0.36, 0.3, 0.008, 0.05); else g.box(-0.9 + i * 0.36, S, -0.9 + k * 0.36, 0.05, 0.008, 0.3);
      g.col('#f2c21a').rm(0.6, 0.2); for (const sx of [-1, 1]) g.box(sx * (hs - 0.09), S, 0, 0.1, 0.006, S - 0.5);
      // the frame: 4 posts, mid rails, corner blocks, bolts, clamp lugs
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { g.col(st).rm(0.42, 0.85).box(sx * (hs - B / 2), 0.16, sz * (hs - B / 2), B, S - 0.26, B); g.col('#1c1f24').box(sx * (hs - 0.11), 0.16, sz * (hs - 0.11), 0.24, 0.2, 0.24).box(sx * (hs - 0.11), S - 0.3, sz * (hs - 0.11), 0.24, 0.2, 0.24);
        g.col('#8a9098').rm(0.3, 0.9); for (const y of [0.5, 1.2, 1.9]) { g.cyl(sx * (hs + 0.002), y, sz * (hs - 0.07), 0.018, 0.018, 0.012, 5); }
        g.col('#f2c21a').rm(0.6, 0.3).box(sx * (hs + 0.08), 0, sz * (hs - 0.4), 0.2, 0.12, 0.3); }
      for (const sx of [-1, 1]) { g.col(st).rm(0.42, 0.85).box(sx * (hs - 0.04), 1.16, 0, 0.08, 0.1, S - 2 * B); }
      g.box(0, 1.16, -(hs - 0.04), S - 2 * B, 0.1, 0.08);
      g.col('#fff').rm(0.5, 0.4).sign('podlbl', [hs + 0.003, 0.2, 0.55], [hs + 0.003, 0.2, -0.55], [hs + 0.003, 0.44, -0.55], [hs + 0.003, 0.44, 0.55]).sign('podlbl', [-hs - 0.003, 0.2, -0.55], [-hs - 0.003, 0.2, 0.55], [-hs - 0.003, 0.44, 0.55], [-hs - 0.003, 0.44, -0.55]);
      // the four lifting rings on the roof corners
      const rp = []; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = sx * (hs - 0.2), z = sz * (hs - 0.2); g.col('#c8a21a').rm(0.35, 0.9).box(x, S, z, 0.18, 0.04, 0.18).push().tr(x, S + 0.13, z).ry(sx * sz > 0 ? 0.785 : -0.785).ring(0, 0, 0, 0.085, 0.022, 10, 5, 'z').pop(); rp.push([x, S + 0.13, z]); }
      // the lift platform's interior: a steel floor, shelves of cash, a gold pyramid and the Director's film cans at the back
      g.col('#4a4f56').rm(0.35, 0.8).box(0, 0.16, 0, S - 0.3, 0.03, S - 0.3);
      const cash = (x, y, z, nx, ny, nz) => { const L = nz * 0.08; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const v = 0.8 + hash3(i, j, 1, x * 9) * 0.3; g.col(mul3(lin('#5a8a52'), v)).rm(0.8, 0).box(x + i * 0.17, y + j * 0.075, z + L / 2, 0.155, 0.07, L, { skip: 'b' }); g.col('#e8e4d8'); for (let k = 0; k < 3; k++) g.box(x + i * 0.17, y + j * 0.075 + 0.001, z + L * (0.2 + k * 0.3), 0.158, 0.071, 0.05, { skip: 'bfk' }); } };
      g.col('#2a2e34').rm(0.5, 0.7).box(-0.55, 0.19, -0.2, 0.9, 0.04, 1.5).box(-0.55, 0.95, -0.2, 0.9, 0.03, 1.5); for (const z of [-0.93, 0.53]) for (const x of [-0.98, -0.12]) g.box(x, 0.19, z, 0.03, 0.78, 0.03);
      cash(-0.89, 0.23, -0.85, 5, 7, 16); cash(-0.89, 0.98, -0.85, 5, 5, 16);
      const gold = lin('#e8b22a'); for (let l = 0; l < 5; l++) for (let i = 0; i < 5 - l; i++) for (let k = 0; k < 3; k++) g.col(mul3(gold, 0.9 + hash3(l, i, k, 2) * 0.2)).rm(0.22, 1).box(0.25 + l * 0.055 + i * 0.11, 0.19 + l * 0.05, 0.2 + k * 0.24, 0.1, 0.048, 0.22, { t: [0.78, 0.92] });
      g.col('#2a2e34').rm(0.5, 0.7).box(0.55, 0.19, 0.44, 0.85, 0.01, 0.85);
      for (let i = 0; i < 7; i++) { const x = 0.3 + (i % 2) * 0.42, z = -0.75 + (i > 3 ? 0.4 : 0), y = 0.19 + Math.floor(i / 2 % 2) * 0.0 + ((i / 2) | 0) * 0.07 * (i > 3 ? 0 : 1) + (i > 3 ? (i - 4) * 0.07 : 0); g.col('#b8bcc2').rm(0.3, 0.9).cyl(x, y, z, 0.19, 0.19, 0.06, 14, { caps: 't' }).col('#8a1e1a').rm(0.6, 0).cyl(x, y + 0.061, z, 0.07, 0.07, 0.002, 8, { caps: 't' }); }
      // glass: three fixed walls (the door is the +z face)
      const pane = (G, a, b, c, d) => G.quad2(a, b, c, d);
      gl.col('#ffffff'); pane(gl, [hs - 0.05, 0.18, hs - B], [hs - 0.05, 0.18, -hs + B], [hs - 0.05, S - 0.12, -hs + B], [hs - 0.05, S - 0.12, hs - B]); pane(gl, [-hs + 0.05, 0.18, -hs + B], [-hs + 0.05, 0.18, hs - B], [-hs + 0.05, S - 0.12, hs - B], [-hs + 0.05, S - 0.12, -hs + B]); pane(gl, [hs - B, 0.18, -hs + 0.05], [-hs + B, 0.18, -hs + 0.05], [-hs + B, S - 0.12, -hs + 0.05], [hs - B, S - 0.12, -hs + 0.05]);
      // the door leaf (hinged on its -x edge at the front): a steel frame, glass, a keypad
      const DW = S - 2 * B; dg.col(st).rm(0.42, 0.85).box(DW / 2, 0.18, 0, DW, 0.1, 0.07).box(DW / 2, S - 0.22, 0, DW, 0.1, 0.07).box(0.05, 0.18, 0, 0.1, S - 0.3, 0.07).box(DW - 0.05, 0.18, 0, 0.1, S - 0.3, 0.07).box(DW / 2, 1.16, 0, DW, 0.08, 0.06);
      dg.col('#14161a').rm(0.4, 0.5).box(DW - 0.2, 1.0, 0.05, 0.16, 0.26, 0.05).col('#8a9098').rm(0.3, 0.9).push().tr(DW - 0.42, 1.14, 0.09).ring(0, 0, 0, 0.11, 0.016, 12, 5, 'z').pop().cyl(DW - 0.42, 1.14, 0.03, 0.03, 0.03, 0.06, 6);
      for (const y of [0.5, 1.9]) dg.col('#1c1f24').cyl(0.02, y, 0.04, 0.035, 0.035, 0.22, 6, { caps: 'bt' });
      dgl.col('#ffffff'); pane(dgl, [0.1, 0.28, 0], [DW - 0.1, 0.28, 0], [DW - 0.1, S - 0.22, 0], [0.1, S - 0.22, 0]);
      // cracks: quads of the fx decal atlas (cell 3) just outside each wall
      const crq = (a, b, c, d) => cr.quad(a, b, c, d, [0.75, 0.5, 1.0, 1.0]), rr = rng(71);
      for (let i = 0; i < 14; i++) { const f = i % 3, u = (rr() - 0.5) * 1.5, y = 0.5 + rr() * 1.4, s = 0.25 + rr() * 0.3, e = hs - 0.045;
        if (f === 0) crq([e, y - s, u + s], [e, y - s, u - s], [e, y + s, u - s], [e, y + s, u + s]); else if (f === 1) crq([-e, y - s, u - s], [-e, y - s, u + s], [-e, y + s, u + s], [-e, y + s, u - s]);
        else crq([u + s, y - s, -e], [u - s, y - s, -e], [u - s, y + s, -e], [u + s, y + s, -e]); }
      // the interior LED strips (their own little mesh so they can be switched)
      const lg = new Geo(); lg.col('#ffffff'); for (const sx of [-1, 1]) lg.box(sx * (hs - 0.2), S - 0.13, 0, 0.05, 0.02, S - 0.5); lg.box(0, S - 0.13, -(hs - 0.2), S - 0.5, 0.02, 0.05);
      ent = K._geoC.pod = { g: g.build(), gl: gl.build(), dg: dg.build(), dgl: dgl.build(), cr: cr.build(), lg: lg.build(), rp, tris: g.tris + gl.tris + dg.tris + dgl.tris + lg.tris };
    }
    const glassM = K._matC.podGlass || (K._matC.podGlass = (() => { const m = new T.MeshStandardMaterial({ color: new T.Color(0.42, 0.62, 0.55), roughness: 0.04, metalness: 0, transparent: true, opacity: 0.2, envMapIntensity: 2.2, depthWrite: false }); m.defines = { LK_AP: '' }; K._mats.push(m); return m; })());
    const crackM = new T.MeshBasicMaterial({ map: decalAtlas(), transparent: true, depthWrite: false, opacity: 0, color: new T.Color(1.6, 1.7, 1.7), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); K._mats.push(crackM);
    const ledM = new T.MeshBasicMaterial({ color: new T.Color(0, 0, 0) }); K._mats.push(ledM);
    const body = K.mesh(ent.g, 'paint'), glass = new T.Mesh(ent.gl, glassM), door = new T.Group(), dleaf = K.mesh(ent.dg, 'paint'), dglass = new T.Mesh(ent.dgl, glassM), cracks = new T.Mesh(ent.cr, crackM), led = new T.Mesh(ent.lg, ledM);
    glass.renderOrder = 6; dglass.renderOrder = 6; cracks.renderOrder = 7; cracks.visible = false; cracks.userData.rlSkip = true; led.userData.rlSkip = true; glass.receiveShadow = false;
    door.position.set(-(hs - 0.14), 0, hs - 0.035); door.add(dleaf, dglass); grp.add(body, glass, door, cracks, led);
    const rings = ent.rp.map(p => { const a = new T.Object3D(); a.position.set(p[0], p[1], p[2]); grp.add(a); return a; });
    const pod = { group: grp, rings, size: S, door, open: 0, damage: 0, lit: false,
      setOpen(k) { this.open = clamp(k, 0, 1); door.rotation.y = -this.open * 1.95; return this; },
      setDamage(k) { this.damage = clamp(k, 0, 1); cracks.visible = this.damage > 0.02; crackM.opacity = Math.min(1, this.damage * 1.3); ent.cr.setDrawRange(0, Math.ceil(this.damage * 14) * 6); return this; },
      setLit(on) { this.lit = !!on; if (on) ledM.color.setRGB(3.2, 3.4, 4.2); else ledM.color.setRGB(0.02, 0.02, 0.025); return this; },
      dispose() { crackM.dispose(); ledM.dispose(); } };
    pod.setLit(!!o.lit); if (o.open) pod.setOpen(o.open); if (o.damage) pod.setDamage(o.damage);
    grp.userData.pod = pod; grp.userData.prop = 'pod'; return pod;
  }

  K.PROPS = Object.keys(PROPS).concat(['pod']);
  K.prop = function (name, o) {
    o = o || EMPTY; if (name === 'pod') return podProp(o);
    const T = TH, def = PROPS[name], grp = new T.Group(); grp.name = 'lk-' + name; grp.userData.prop = name;
    if (!def) { console.warn('HLAKit.prop: unknown prop ' + name); return grp; }
    const key = name + '|' + JSON.stringify(o); let ent = this._geoC[key];
    if (!ent) { const res = def(o, rng(((o.seed | 0) + 11) * 2654435761)), parts = res instanceof Geo ? [[res, 'paint']] : res; ent = this._geoC[key] = parts.filter(p => p[0].i.length).map(p => [p[0].build(), p[1], p[0].tris]); }
    let tris = 0;
    for (const p of ent) { const m = this.mesh(p[0], p[1]); if (p[1] === 'leafCard' || p[1] === 'palmCard') m.castShadow = false; if (p[1] === 'pool') { m.castShadow = false; m.receiveShadow = false; m.renderOrder = 3; m.userData.rlSkip = true; } grp.add(m); tris += p[2]; }
    grp.userData.tris = tris; return grp;
  };
  // many props as InstancedMeshes: list = [{ name, x, y, z, h, s, opts }] -> a Group with one InstancedMesh per part of each distinct prop + opts
  K.scatter = function (list, parent) {
    const T = TH, out = new T.Group(), by = new Map(), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), Sc = new T.Vector3(), UP = new T.Vector3(0, 1, 0), bs = new T.Sphere(), c = new T.Vector3(); out.name = 'lk-scatter';
    for (const it of list) { const key = it.name + '|' + JSON.stringify(it.opts || EMPTY); let a = by.get(key); if (!a) by.set(key, a = []); a.push(it); }
    for (const items of by.values()) {
      const tpl = this.prop(items[0].name, items[0].opts); if (tpl.group) continue; // the POD is never scattered
      for (const src of tpl.children) {
        const g2 = new T.BufferGeometry(); for (const k in src.geometry.attributes) g2.setAttribute(k, src.geometry.attributes[k]); g2.setIndex(src.geometry.index);
        const im = new T.InstancedMesh(g2, src.material, items.length), r0 = src.geometry.boundingSphere; let big = 0; c.set(0, 0, 0);
        items.forEach((it, i) => { const s = it.s || 1; P.set(it.x || 0, it.y || 0, it.z || 0); Q.setFromAxisAngle(UP, it.h || 0); Sc.set(s, s, s); M.compose(P, Q, Sc); im.setMatrixAt(i, M); c.add(P); if (s > big) big = s; });
        c.multiplyScalar(1 / items.length); let rad = 0; for (const it of items) { P.set(it.x || 0, it.y || 0, it.z || 0); rad = Math.max(rad, P.distanceTo(c)); }
        bs.center.copy(c).add(r0.center); bs.radius = rad + (r0.radius + r0.center.length()) * big; g2.boundingSphere = bs.clone(); g2.boundingBox = new T.Box3().setFromCenterAndSize(bs.center, new T.Vector3(bs.radius * 2, bs.radius * 2, bs.radius * 2));
        im.castShadow = src.castShadow; im.receiveShadow = src.receiveShadow; im.renderOrder = src.renderOrder; if (src.customDepthMaterial) im.customDepthMaterial = src.customDepthMaterial; if (src.userData.rlSkip) im.userData.rlSkip = true;
        im.instanceMatrix.needsUpdate = true; this._geos.push(g2); out.add(im);
      }
    }
    out.userData.dispose = () => { out.traverse(o => { if (o.isInstancedMesh) { const i = K._geos.indexOf(o.geometry); if (i >= 0) K._geos.splice(i, 1); o.geometry.dispose(); } }); if (out.parent) out.parent.remove(out); };
    if (parent) parent.add(out); return out;
  };

  /* ============================================================ vehicles
     Cars face +z, the driver's (left) side is +x, the origin is on the ground under the middle of the wheelbase. A body is
     a grid of stations (rear -> front) x ring points with wheel arches cut by raising the underside over the axles; paint
     vertices carry aSg = 2 and are tinted per rig (uniform) or per instance (instanceColor) by the vehicle paint material. */
  Object.assign(Geo.prototype, {
    // a quad grid P[i][k]; cls(i, k) -> null | { id, c, m: [r, m, e, l], g, G: another builder, face: 0 out | 1 in | 2 up };
    // sk / si = smoothing group per strip / band (a change is a hard edge); ctr(i) -> the point the surface faces away from
    grid(P, cls, sk, si, ctr) {
      const NI = P.length, NK = P[0].length, cache = new Map(), n = [0, 0, 0];
      const nrm = (I, Kk, b, s, cl) => {
        let km = (Kk > 0 && sk[Kk - 1] === sk[s]) ? Kk - 1 : Kk, kp = (Kk < NK - 1 && sk[Kk] === sk[s]) ? Kk + 1 : Kk, im = (I > 0 && si[I - 1] === si[b]) ? I - 1 : I, ip = (I < NI - 1 && si[I] === si[b]) ? I + 1 : I;
        let A = P[I][km], B = P[I][kp]; if (Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) < 1e-5) { A = P[I][Math.max(Kk - 1, 0)]; B = P[I][Math.min(Kk + 1, NK - 1)]; }
        let C = P[im][Kk], D = P[ip][Kk]; if (Math.hypot(D[0] - C[0], D[1] - C[1], D[2] - C[2]) < 1e-5) { C = P[Math.max(I - 1, 0)][Kk]; D = P[Math.min(I + 1, NI - 1)][Kk]; }
        const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - C[0], vy = D[1] - C[1], vz = D[2] - C[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz);
        if (l < 1e-9) { nx = 0; ny = 1; nz = 0; } else { nx /= l; ny /= l; nz /= l; }
        const q = P[I][Kk], c = ctr(I); let flip;
        if (cl.face === 2) flip = ny < 0; else { flip = nx * (q[0] - c[0]) + ny * (q[1] - c[1]) + nz * (q[2] - c[2]) < 0; if (cl.face === 1) flip = !flip; }
        if (flip) { nx = -nx; ny = -ny; nz = -nz; } n[0] = nx; n[1] = ny; n[2] = nz;
      };
      for (let i = 0; i < NI - 1; i++) for (let k = 0; k < NK - 1; k++) {
        const cl = cls(i, k); if (!cl) continue; const G = cl.G || this, ids = [0, 0, 0, 0]; let sx = 0, sy = 0, sz = 0;
        for (let e = 0; e < 4; e++) { const I = i + (e > 1 ? 1 : 0), Kk = k + (e === 1 || e === 2 ? 1 : 0), key = (I * NK + Kk) + '|' + sk[k] + '|' + si[i] + '|' + cl.id; let id = cache.get(key);
          if (id === undefined) { nrm(I, Kk, i, k, cl); const p = P[I][Kk]; G._c = cl.c; G._m = cl.m; G._g = cl.g || 0; id = G.v(p[0], p[1], p[2], n[0], n[1], n[2], p[2] + p[0] * 0.35, p[1]); cache.set(key, id); }
          ids[e] = id; sx += G.n[id * 3]; sy += G.n[id * 3 + 1]; sz += G.n[id * 3 + 2]; }
        const a = P[i][k], c = P[i + 1][k + 1], b = P[i][k + 1], d = P[i + 1][k], ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
        if ((uy * vz - uz * vy) * sx + (uz * vx - ux * vz) * sy + (ux * vy - uy * vx) * sz >= 0) G.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]); else G.i.push(ids[1], ids[0], ids[3], ids[1], ids[3], ids[2]);
      }
      return this;
    },
  });
  // re-colours tinted paint vertices (aSg = 2): f(x, y, z) -> null | [r, g, b, keepTint]
  Geo.prototype.repaint = function (f) { const p = this.p, c = this.c, gg = this.g; for (let i = 0, j = 0; i < p.length; i += 3, j++) { if (gg[j] !== 2) continue; const q = f(p[i], p[i + 1], p[i + 2]); if (q) { c[i] = q[0]; c[i + 1] = q[1]; c[i + 2] = q[2]; if (!q[3]) gg[j] = 0; } } return this; };
  const SGK = [0, 1, 2, 2, 2, 3, 4, 4];
  let _clsId = 0; const CL = (c, m, g, face, G) => ({ id: ++_clsId, c: lin(c), m, g: g || 0, face: face || 0, G: G || null });
  // spec.st = [[z, w (half width), yb (underside), ys (belt), yt (top), type 'd' deck | 'c' cabin | 'p' panel | 'b' bed, wr (roof half width) | bed floor y]]
  // spec.arch = [[z, R, skirt]]. o { glass: a builder | 'opaque' | null, paint, roof, lod, cap0, cap1 }
  function carShell(g, spec, o) {
    const base = spec.st, cab = x => x === 'c' || x === 'p', BT = [];
    const half = s => { const w = s[1], yb = s[2], ys = s[3], yt = s[4], t = s[5], h = [[0, yb], [w - 0.1, yb], [w - 0.014, yb + 0.09], [w, yb + (ys - yb) * 0.6], [w - 0.028, ys - 0.015]];
      if (t === 'd') h.push([w - 0.07, (ys + yt) / 2 + 0.012], [w * 0.88, yt - 0.006], [w * 0.8, yt], [0, yt + 0.02]);
      else if (t === 'b') h.push([w - 0.03, ys], [w - 0.09, ys], [w - 0.09, s[6]], [0, s[6]]);
      else h.push([w - 0.055, ys + 0.03], [s[6] + 0.012, yt - 0.08], [s[6] - 0.07, yt - 0.012], [0, yt + 0.025]);
      return h; };
    const HB = base.map(half), zs = base.map(s => s[0]), z0 = zs[0], z1 = zs[zs.length - 1];
    for (let i = 0; i < base.length - 1; i++) { const a = base[i][5], b = base[i + 1][5]; BT.push(a === 'b' || b === 'b' ? 'b' : cab(a) && cab(b) ? a : a === 'd' && b === 'd' ? 'd' : (a === 'p' || b === 'p') ? 'w' : 's'); }
    const offs = o.lod ? [-1.04, -1, -0.6, 0, 0.6, 1, 1.04] : [-1.04, -1, -0.87, -0.5, 0, 0.5, 0.87, 1, 1.04];
    for (const a of spec.arch || []) for (const f of offs) { const z = a[0] + a[1] * f; if (z <= z0 + 0.01 || z >= z1 - 0.01 || zs.some(q => Math.abs(q - z) < 0.012)) continue; zs.push(z); }
    zs.sort((p, q) => p - q);
    const R = [], YC = [], BI = [];
    for (const z of zs) { let i = 0; while (i < base.length - 2 && z > base[i + 1][0] + 1e-6) i++;
      const k = clamp((z - base[i][0]) / (base[i + 1][0] - base[i][0]), 0, 1), A = HB[i], B = HB[i + 1], h = A.map((p, j) => [lerp(p[0], B[j][0], k), lerp(p[1], B[j][1], k)]);
      let yb = h[0][1], ybS = yb, top = 0; for (const q of h) top = Math.max(top, q[1]);
      for (const a of spec.arch || []) { const dz = z - a[0]; if (Math.abs(dz) <= a[1] + 1e-4) { const y = spec.wr + Math.sqrt(Math.max(0, a[1] * a[1] - dz * dz)); if (y > yb) { yb = y; if (!a[2]) ybS = y; } } }
      if (yb > h[0][1]) { const ys = h[4][1] + 0.015; h[0][1] = h[1][1] = yb; h[2][1] = Math.min(ybS + 0.09, ys - 0.1); h[3][1] = ybS + (ys - ybS) * 0.6; }
      const ring = []; for (let j = 0; j <= 8; j++) ring.push([-h[j][0], h[j][1], z]); for (let j = 7; j >= 0; j--) ring.push([h[j][0], h[j][1], z]);
      R.push(ring); YC.push((lerp(base[i][2], base[i + 1][2], k) + top) / 2); BI.push(i); }
    const sk = []; for (let k2 = 0; k2 < 16; k2++) sk.push(SGK[k2 < 8 ? k2 : 15 - k2]);
    const bt = [], si = []; let gid = 0;
    for (let i = 0; i < R.length - 1; i++) { const ty = BT[BI[i + 1]]; bt.push(ty); if (i && bt[i - 1] !== ty) gid++; si.push(gid); }
    const P_ = o.paint, RF = o.roof || P_, GLc = o.glassC || null, UN = o.under, TR = o.trim;
    g.grid(R, (i, k2) => { const h = k2 < 8 ? k2 : 15 - k2, ty = bt[i];
      if (h === 0) return UN; if (h === 1) return TR; if (h < 5) return P_;
      if (ty === 'd' || ty === 'w') return P_; if (ty === 'b') return h === 5 ? P_ : h === 6 ? o.bedIn : o.bedFloor;
      if (ty === 's') return h === 6 ? P_ : GLc; if (ty === 'p') return h === 5 ? P_ : RF; return h === 5 ? GLc : RF; }, sk, si, i => [0, YC[i], R[i][0][2]]);
    for (const e of [o.cap0 === false ? -1 : 0, o.cap1 === false ? -1 : R.length - 1]) { if (e < 0) continue; const rg = R[e], z = rg[0][2], sg = e ? 1 : -1, pc = g._c, pm = g._m, pg = g._g; let cy = 0; for (const q of rg) cy += q[1]; cy /= rg.length;
      g._c = P_.c; g._m = P_.m; g._g = P_.g; const c0 = g.v(0, cy, z, 0, 0, sg, 0, cy); for (const q of rg) g.v(q[0], q[1], z, 0, 0, sg, q[0], q[1]);
      for (let k2 = 0; k2 < rg.length - 1; k2++) { if (sg > 0) g.i.push(c0, c0 + k2 + 2, c0 + k2 + 1); else g.i.push(c0, c0 + k2 + 1, c0 + k2 + 2); } g._c = pc; g._m = pm; g._g = pg; }
    return R;
  }
  // a wheel: the axle along x, the outer face on +x. st { rim, spokes, white, bike, lod }
  function wheelGeo(R, W, st) {
    st = st || EMPTY; const key = 'whl|' + R + '|' + W + '|' + JSON.stringify(st); if (K._geoC[key]) return K._geoC[key];
    const g = new Geo(), seg = st.lod ? 10 : st.bike ? 24 : 20, circ = (x, r) => { const a = []; for (let k = 0; k < seg; k++) { const t2 = k / seg * 6.28318531; a.push([x, r * Math.cos(t2), r * Math.sin(t2)]); } return a; };
    const tp = st.bike ? [[-W / 2, R * 0.74], [-W * 0.46, R * 0.93], [-W * 0.2, R], [W * 0.2, R], [W * 0.46, R * 0.93], [W / 2, R * 0.74]] : [[-W / 2, R * 0.6], [-W / 2, R * 0.9], [-W * 0.34, R], [W * 0.34, R], [W / 2, R * 0.9], [W / 2, R * 0.62]];
    g.col('#131315').rm(0.9, 0).loft(tp.map(q => circ(q[0], q[1])), { closed: true, out: [0, 0, 0] });
    const ri = st.bike ? 0.74 : 0.62, rimC = lin(st.rim || '#b4b8be');
    if (st.white && !st.lod) g.col('#e6e2d6').rm(0.7, 0).loft([circ(W / 2 + 0.003, R * 0.8), circ(W / 2 + 0.003, R * 0.66)], { closed: true, out: [-9, 0, 0] });
    const i0 = g.nv(), rp = st.bike ? [[W * 0.3, R * ri], [W * 0.2, R * (ri - 0.05)], [0.03, R * 0.14], [0.035, 0.001]] : [[W / 2 - 0.012, R * ri], [W / 2 - 0.03, R * 0.585], [W / 2 - 0.075, R * 0.52], [W / 2 - 0.085, R * 0.17], [W / 2 - 0.04, R * 0.13], [W / 2 - 0.04, 0.001]];
    g.col(rimC).rm(st.bike ? 0.5 : 0.28, 0.9).loft(rp.map(q => circ(q[0], q[1])), { closed: true, out: [-9, 0, 0] });
    const ns = st.spokes || (st.bike ? 12 : 5), dark = st.bike ? [0.012, 0.012, 0.014] : [0.02, 0.02, 0.022];
    if (!st.lod || st.bike) g.tint(i0, (x, y, z) => { const rr = Math.hypot(y, z); if (rr < R * 0.19 || rr > R * (st.bike ? 0.7 : 0.55)) return null; return Math.cos(Math.atan2(z, y) * ns) < (st.bike ? 0.75 : 0.1) ? dark : null; });
    if (!st.bike) g.col('#09090a').rm(0.9, 0).loft([circ(-W / 2 + 0.012, R * ri), circ(-W / 2 + 0.012, 0.001)], { closed: true, out: [9, 0, 0] });
    else g.col(rimC).rm(0.5, 0.9).loft([circ(-W * 0.3, R * ri), circ(-W * 0.2, R * (ri - 0.05)), circ(-0.03, R * 0.14)], { closed: true, out: [9, 0, 0] });
    const geo = g.build(); geo.userData.tris = g.tris; geo.userData.src = g; return K._geoC[key] = geo;
  }
  // the per-rig vehicle paint: the kit paint + a tint for aSg = 2 vertices, soot / rust (lkDmg: damage, wreck) and a dark inside
  function vehMat(tint, grime) {
    const T = TH, m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, map: grungeTex(), side: T.DoubleSide });
    m.defines = { LK_AP: '' }; const atlas = K.atlas(), uT = { value: new T.Color(1, 1, 1) }, uD = { value: new T.Vector3(0, 0, grime === undefined ? 0.3 : grime) };
    if (tint) { const c = lin(tint); uT.value.setRGB(c[0], c[1], c[2]); }
    m.onBeforeCompile = sh => {
      sh.uniforms.tSign = { value: atlas }; sh.uniforms.lkLamp = U.lamp; sh.uniforms.lkTint = uT; sh.uniforms.lkDmg = uD;
      sh.vertexShader = 'attribute vec4 aRM; attribute float aSg; uniform vec3 lkTint; varying vec4 vRM; varying float vSg;\n' + sh.vertexShader
        .replace('#include <color_vertex>', 'vColor = color.xyz;\nfloat lkPm = step( 1.5, aSg );\n#ifdef USE_INSTANCING_COLOR\n  vColor *= mix( vec3( 1.0 ), instanceColor.xyz, lkPm );\n#endif\nvColor *= mix( vec3( 1.0 ), lkTint, lkPm );')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = aRM; vSg = aSg;');
      sh.fragmentShader = 'uniform sampler2D tSign; uniform float lkLamp; uniform vec3 lkDmg; varying vec4 vRM; varying float vSg;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', `vec4 texelColor = ( vSg > 0.5 && vSg < 1.5 ) ? texture2D( tSign, vUv ) : texture2D( map, vUv * 0.25 );
texelColor = mapTexelToLinear( texelColor ); if ( vSg > 1.5 ) texelColor.rgb = mix( vec3( 1.0 ), texelColor.rgb, lkDmg.z );
diffuseColor.rgb *= texelColor.rgb;
float lkN = texture2D( map, vUv * 0.083 + 0.31 ).g;
float lkS = clamp( lkDmg.x * ( 1.9 - ( lkN - 0.75 ) * 4.0 ), 0.0, 1.0 );
diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.04, 0.036, 0.032 ) + vec3( 0.16, 0.06, 0.02 ) * lkDmg.y * ( 1.0 - lkN ) * 4.0, lkS * 0.92 );
if ( ! gl_FrontFacing ) diffuseColor.rgb = vec3( 0.022, 0.022, 0.025 );`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * mix( vRM.x, 0.95, lkS );')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * vRM.y * ( 1.0 - lkS * 0.7 );')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vRM.z * mix( 1.0, lkLamp, vRM.w ) * ( 1.0 - lkDmg.y );');
    };
    m.customProgramCacheKey = () => 'lkPaintV'; m.userData.lkOwn = true; m.userData.tint = uT; m.userData.dmg = uD; K._mats.push(m); return m;
  }
  const LAMP_VS = `attribute vec4 aRM; varying vec3 vC; varying vec2 vU; varying vec2 vK;
void main() { vC = color; vU = uv; vK = aRM.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`;
  const LAMP_FS = `uniform vec3 uOn; uniform float lkLamp; varying vec3 vC; varying vec2 vU; varying vec2 vK;
void main() { float on = vK.x < 0.5 ? uOn.x : vK.x < 1.5 ? uOn.y : uOn.z; float a = 5.0;
  if ( vK.y > 1.5 ) { a = pow( max( 0.0, 1.0 - abs( vU.x ) ), 1.6 ) * smoothstep( 0.0, 0.12, vU.y ) * pow( 1.0 - vU.y, 1.4 ) * 1.5 * ( 0.06 + 0.94 * lkLamp ); }
  else if ( vK.y > 0.5 ) { float r = length( vU ); a = pow( max( 0.0, 1.0 - r ), 2.6 ) * 1.3 * ( 0.35 + 0.65 * lkLamp ); }
  gl_FragColor = vec4( vC * a * on, 1.0 ); }`;
  const lampMat = () => K.shader(Object.assign({ uniforms: { uOn: { value: new TH.Vector3(0, 0, 0) }, lkLamp: U.lamp }, vertexColors: true, vertexShader: LAMP_VS, fragmentShader: LAMP_FS, depthA: false, side: TH.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, blendAdd(TH)));
  addMat('blob', () => K.shader({ vertexShader: 'varying vec2 vU;\nvoid main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: 'varying vec2 vU;\nvoid main() { vec2 q = abs( vU ); float d = length( max( q - 0.55, 0.0 ) ) / 0.45; gl_FragColor = vec4( 0.0, 0.0, 0.0, ( 1.0 - smoothstep( 0.0, 1.0, d ) ) * 0.42 ); }',
    depthA: false, transparent: true, depthWrite: false, blending: TH.CustomBlending, blendSrc: TH.SrcAlphaFactor, blendDst: TH.OneMinusSrcAlphaFactor, blendSrcAlpha: TH.ZeroFactor, blendDstAlpha: TH.OneFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  // lamp builders (on the lamps mesh: aRM.x = channel 0 head | 1 tail | 2 aux, aRM.y = 0 lens | 1 halo | 2 road pool)
  const lens = (L, ch, col, x, y, z, w, h, sg) => { L.col(col).rm(ch, 0); const a = [x - w / 2, y - h / 2, z], b = [x + w / 2, y - h / 2, z], c = [x + w / 2, y + h / 2, z], d = [x - w / 2, y + h / 2, z]; if (sg > 0) L.quad(a, b, c, d); else L.quad(b, a, d, c);
    L.rm(ch, 1); const s = Math.max(w, h) * 2.6, z2 = z + sg * 0.02; L.quad([x - s, y - s, z2], [x + s, y - s, z2], [x + s, y + s, z2], [x - s, y + s, z2], [-1, -1, 1, 1]); };
  const pool = (L, col, z0, len, wid) => { L.col(col).rm(0, 2).quad([wid, 0.04, z0], [-wid, 0.04, z0], [-wid * 1.7, 0.04, z0 + len], [wid * 1.7, 0.04, z0 + len], [-1, 0, 1, 1]); };
  const CHROME = '#c9ccd0', TRIMC = '#141416', HEADC = [1, 0.93, 0.78], TAILC = [1, 0.06, 0.03], AMBER = [1, 0.5, 0.05];
  // the usual dress of a car body: bumpers, grille, lamp housings + lenses, plates, mirrors, door lines, handles
  function dress(g, L, sp, o) {
    const st = sp.st, n = st.length, zr = st[0][0], zf = st[n - 1][0], wf = st[n - 1][1], wre = st[0][1], yf = st[n - 1][4], yr = st[0][4], ybf = st[n - 1][2], ybr = st[0][2], bc = o.bumper || CHROME, bm = o.bumper && o.bumper !== CHROME ? [0.6, 0.1] : [0.22, 0.9];
    g.col(bc).rm(bm[0], bm[1]).box(0, ybf - 0.02, zf + 0.05, wf * 2 + 0.1, 0.17, 0.16).box(0, ybr - 0.02, zr - 0.05, wre * 2 + 0.1, 0.17, 0.16);
    const gh = Math.max(0.14, (yf - ybf) * 0.36), gy = ybf + 0.19;
    g.col('#0b0b0c').rm(0.5, 0.4).box(0, gy, zf + 0.012, wf * (o.grilleW || 0.95), gh, 0.03); if (!o.lod) { g.col(o.grille || CHROME).rm(0.25, 0.9); for (let i = 0; i < 4; i++) g.box(0, gy + gh * (0.12 + i * 0.25), zf + 0.03, wf * (o.grilleW || 0.95), 0.016, 0.014); }
    const hx = wf * 0.78, hy = gy + gh * 0.5, hw = o.headW || 0.26, hh = o.headH || 0.15;
    for (const sx of [-1, 1]) { g.col('#d8dce0').rm(0.12, 0.85, o.lod ? 2.6 : 0, 1).box(sx * hx, hy - hh / 2, zf + 0.015, hw, hh, 0.035); if (L) { lens(L, 0, HEADC, sx * hx, hy, zf + 0.04, hw * 0.9, hh * 0.85, 1); } }
    if (L) pool(L, mul3(HEADC, 0.5), zf + 0.4, 15, 1.5);
    const ty = yr - (o.tailDrop === undefined ? 0.2 : o.tailDrop), tw = o.tailW || 0.3, th = o.tailH || 0.13, tx = wre - tw / 2 - 0.05;
    for (const sx of [-1, 1]) { g.col('#7a0a08').rm(0.18, 0.3, o.lod ? 2.6 : 0, 1).box(sx * tx, ty - th / 2, zr - 0.012, tw, th, 0.03); if (L) lens(L, 1, TAILC, sx * tx, ty, zr - 0.036, tw * 0.9, th * 0.85, -1); }
    g.col('#fff').rm(0.5, 0.1).sign('plate' + (o.plate | 0) % 2, [-0.26, ybf + 0.02, zf + 0.135], [0.26, ybf + 0.02, zf + 0.135], [0.26, ybf + 0.15, zf + 0.135], [-0.26, ybf + 0.15, zf + 0.135]).sign('plate' + ((o.plate | 0) + 1) % 2, [0.26, ybr + 0.02, zr - 0.135], [-0.26, ybr + 0.02, zr - 0.135], [-0.26, ybr + 0.15, zr - 0.135], [0.26, ybr + 0.15, zr - 0.135]);
    if (o.lod) return;
    const cab = st.filter(s => s[5] === 'c'), fc = cab[cab.length - 1]; if (fc) for (const sx of [-1, 1]) { g.col(TRIMC).rm(0.5, 0.3).box(sx * (fc[1] + 0.09), fc[3] + 0.02, fc[0] + 0.22, 0.17, 0.11, 0.07).box(sx * (fc[1] + 0.02), fc[3] + 0.04, fc[0] + 0.24, 0.08, 0.03, 0.04); }
    for (const dz of o.doors || []) { const s = dz[2] || 0; for (const sx of s ? [s] : [-1, 1]) g.col('#070708').rm(0.8, 0).box(sx * (maxW(sp) + 0.001), dz[1], dz[0], 0.004, (o.beltY || fc[3]) - dz[1] - 0.03, 0.012); }
    for (const hz of o.handles || []) for (const sx of [-1, 1]) g.col(o.handleC || CHROME).rm(0.25, 0.9).box(sx * (maxW(sp) + 0.012), (o.beltY || fc[3]) - 0.13, hz, 0.022, 0.025, 0.13);
  }
  const maxW = sp => sp.st.reduce((m, s) => Math.max(m, s[1]), 0);
  function seatsGeo(g, seats, o) {
    g.col(o.seatC || '#1b1c20').rm(0.85, 0);
    for (const k in seats) { const s = seats[k]; if (!s || k === 'gunner' || k === 'rider') continue; g.box(s[0], s[1] - 0.13, s[2] + 0.04, 0.5, 0.13, 0.5).box(s[0], s[1] - 0.02, s[2] - 0.26, 0.5, 0.64, 0.12, { tz: -0.1 }); }
    if (o.dash) { const d = o.dash; g.col('#101114').rm(0.7, 0).box(0, d[1] - 0.3, d[2] - 0.2, d[0], 0.3, 0.4); g.col('#0c0c0e').rm(0.5, 0.2).push().tr(seats.driver[0], d[1] - 0.05, d[2] - 0.5).rx(-0.45).ring(0, 0, 0, 0.18, 0.017, 12, 4, 'z').pop().tube([[seats.driver[0], d[1] - 0.05, d[2] - 0.5], [seats.driver[0], d[1] - 0.16, d[2] - 0.25]], 0.022, 5, {}); }
    if (o.floor) g.col('#0d0d0f').rm(0.9, 0).box(0, o.floor[0], (o.floor[1] + o.floor[2]) / 2, o.floor[3], 0.03, o.floor[2] - o.floor[1]);
  }
  const SEDAN_COLS = ['#b9bcc0', '#e8e6e0', '#16181b', '#7a1c1a', '#1f3a5c', '#5c6a5a', '#8a7a5a', '#3a3e44', '#a8562a', '#27506a'];
  const LOW_COLS = ['#6a1a8a', '#0e6a6a', '#8a1230', '#c8900e', '#1a5a2a'];
  const VEH = {
    sedan: { L: 4.72, W: 1.82, H: 1.47, wb: 2.75, wr: 0.33, ww: 0.22, tr: 1.56, cols: SEDAN_COLS, pr: [0.3, 0.45], grime: 0.22,
      st: [[-2.38, 0.8, 0.36, 0.86, 0.92, 'd'], [-2.27, 0.88, 0.24, 0.95, 1.01, 'd'], [-1.7, 0.91, 0.2, 0.98, 1.04, 'd'], [-1.05, 0.91, 0.2, 0.98, 1.44, 'c', 0.62], [0.22, 0.91, 0.2, 0.97, 1.45, 'c', 0.64], [1.0, 0.91, 0.2, 0.96, 1.02, 'd'], [2.08, 0.88, 0.22, 0.88, 0.94, 'd'], [2.3, 0.8, 0.34, 0.7, 0.76, 'd']],
      arch: [[-1.375, 0.4], [1.375, 0.4]], seats: { driver: [0.38, 0.38, -0.25], passenger: [-0.38, 0.38, -0.25], rearL: [0.38, 0.38, -1.02], rearR: [-0.38, 0.38, -1.02] },
      dr: { doors: [[0.85, 0.3], [-0.25, 0.3], [-1.0, 0.52]], handles: [-0.05, -0.85] }, dash: [1.5, 0.97, 0.95], floor: [0.22, -1.6, 0.95, 1.6], engine: [0, 0.55, 1.65, 1.3, 0.45, 0.9] },
    lowrider: { L: 5.34, W: 1.95, H: 1.31, wb: 3.0, wr: 0.3, ww: 0.2, tr: 1.6, cols: LOW_COLS, pr: [0.2, 0.6], grime: 0.06, whl: { white: true, spokes: 10, rim: '#e0e2e6' }, roofC: '#eeeae0',
      st: [[-2.7, 0.84, 0.3, 0.74, 0.8, 'd'], [-2.58, 0.95, 0.18, 0.84, 0.9, 'd'], [-1.34, 0.975, 0.14, 0.88, 0.94, 'd'], [-0.66, 0.975, 0.14, 0.88, 1.28, 'c', 0.66], [0.3, 0.975, 0.14, 0.87, 1.29, 'c', 0.68], [0.98, 0.975, 0.14, 0.86, 0.92, 'd'], [2.45, 0.95, 0.16, 0.8, 0.86, 'd'], [2.64, 0.86, 0.28, 0.66, 0.72, 'd']],
      arch: [[-1.5, 0.37, 1], [1.5, 0.37]], seats: { driver: [0.42, 0.33, -0.16], passenger: [-0.42, 0.33, -0.16], rearL: [0.42, 0.34, -0.92], rearR: [-0.42, 0.34, -0.92] },
      dr: { doors: [[0.5, 0.26], [-0.72, 0.26]], handles: [-0.6], tailW: 0.42, tailH: 0.09, tailDrop: 0.12, headW: 0.38 }, dash: [1.6, 0.87, 0.92], floor: [0.17, -1.3, 0.9, 1.7], engine: [0, 0.5, 1.7, 1.4, 0.4, 1.2] },
    // (chapter 7) a low two-seat coupe of our own: the street race, Rico's car, the prize
    sport: { L: 4.52, W: 1.97, H: 1.2, wb: 2.66, wr: 0.34, ww: 0.28, tr: 1.64, cols: ['#b3121c', '#e0a010', '#1348b8', '#0f7a55', '#e8e8ea', '#16171a', '#c84a10', '#6a1a9a'], pr: [0.16, 0.5], grime: 0.03, whl: { rim: '#23252a', spokes: 5 }, glassK: 0.8,
      st: [[-2.26, 0.84, 0.36, 0.86, 0.92, 'd'], [-2.14, 0.965, 0.22, 0.92, 0.98, 'd'], [-1.42, 0.985, 0.13, 0.9, 1.0, 'd'], [-0.64, 0.975, 0.12, 0.86, 1.18, 'c', 0.6], [0.06, 0.97, 0.12, 0.84, 1.19, 'c', 0.62], [0.98, 0.97, 0.12, 0.76, 0.82, 'd'], [2.02, 0.95, 0.13, 0.6, 0.66, 'd'], [2.26, 0.83, 0.22, 0.5, 0.55, 'd']],
      arch: [[-1.33, 0.42], [1.33, 0.41]], seats: { driver: [0.4, 0.22, -0.28], passenger: [-0.4, 0.22, -0.28] },
      dr: { doors: [[0.74, 0.22], [-0.56, 0.22]], handles: [-0.34], bumper: '#0c0c0e', grille: '#0c0c0e', handleC: '#0c0c0e', tailW: 0.56, tailH: 0.07, tailDrop: 0.12, headW: 0.36, headH: 0.09 }, dash: [1.6, 0.8, 0.88], floor: [0.15, -0.8, 0.9, 1.6], engine: [0, 0.45, 1.5, 1.2, 0.35, 0.9] },
    suv: { L: 5.08, W: 2.0, H: 1.86, wb: 3.0, wr: 0.39, ww: 0.27, tr: 1.7, cols: ['#0a0a0c'], pr: [0.18, 0.55], grime: 0.1, whl: { rim: '#2a2c30', spokes: 6 }, glassK: 0.86,
      st: [[-2.54, 0.9, 0.46, 1.0, 1.06, 'd'], [-2.42, 0.99, 0.32, 1.1, 1.82, 'c', 0.8], [0.42, 1.0, 0.3, 1.08, 1.84, 'c', 0.8], [1.12, 1.0, 0.3, 1.06, 1.12, 'd'], [2.32, 0.98, 0.32, 1.02, 1.08, 'd'], [2.54, 0.9, 0.46, 0.8, 0.86, 'd']],
      arch: [[-1.5, 0.47], [1.5, 0.47]], seats: { driver: [0.42, 0.62, 0.0], passenger: [-0.42, 0.62, 0.0], rearL: [0.42, 0.62, -0.95], rearR: [-0.42, 0.62, -0.95] },
      dr: { doors: [[0.7, 0.42], [-0.3, 0.42], [-1.2, 0.42]], handles: [-0.15, -1.05], bumper: '#0c0c0e', grille: '#3a3c40', handleC: '#0c0c0e', tailDrop: -0.3, tailW: 0.16, tailH: 0.42, headH: 0.13 }, dash: [1.7, 1.08, 1.06], floor: [0.34, -2.3, 1.0, 1.8], engine: [0, 0.75, 1.75, 1.5, 0.5, 1.0] },
    van: { L: 5.0, W: 1.95, H: 2.03, wb: 2.9, wr: 0.35, ww: 0.24, tr: 1.66, cols: ['#5f8f8c'], pr: [0.72, 0.1], grime: 1, whl: { rim: '#d6d2c4', spokes: 8 },
      st: [[-2.5, 0.9, 0.46, 1.0, 1.06, 'd'], [-2.42, 0.975, 0.32, 1.14, 1.98, 'p', 0.88], [0.1, 0.975, 0.3, 1.14, 2.02, 'c', 0.88], [0.95, 0.975, 0.3, 1.12, 2.0, 'c', 0.86], [1.62, 0.975, 0.3, 1.1, 1.16, 'd'], [2.32, 0.95, 0.32, 1.0, 1.06, 'd'], [2.5, 0.88, 0.44, 0.8, 0.86, 'd']],
      arch: [[-1.45, 0.43], [1.45, 0.43]], seats: { driver: [0.45, 0.7, 0.5], passenger: [-0.45, 0.7, 0.5], rearL: [0.5, 0.6, -0.55], rearR: [-0.5, 0.6, -0.55], rearM: [0, 0.6, -0.55], backL: [0.5, 0.6, -1.5], backR: [-0.5, 0.6, -1.5], backM: [0, 0.6, -1.5] },
      dr: { doors: [[1.12, 0.42], [0.08, 0.42], [-1.1, 0.42, -1]], handles: [0.2], bumper: '#c8c4b4', tailDrop: 0.02, tailW: 0.14, tailH: 0.3 }, dash: [1.7, 1.12, 1.56], floor: [0.33, -2.3, 1.5, 1.75], engine: [0, 0.7, 1.95, 1.5, 0.5, 0.7] },
    pickup: { L: 5.44, W: 1.95, H: 1.86, wb: 3.3, wr: 0.4, ww: 0.28, tr: 1.68, cols: ['#a8532a'], pr: [0.62, 0.2], grime: 1, whl: { rim: '#2c2e30', spokes: 6 },
      st: [[-0.52, 0.975, 0.38, 1.1, 1.82, 'c', 0.8], [0.45, 0.975, 0.38, 1.08, 1.84, 'c', 0.8], [1.15, 0.975, 0.38, 1.06, 1.12, 'd'], [2.5, 0.96, 0.4, 1.04, 1.1, 'd'], [2.72, 0.9, 0.52, 0.86, 0.92, 'd']],
      bed: [[-2.72, 0.975, 0.44, 1.1, 1.1, 'b', 0.74], [-0.53, 0.975, 0.38, 1.1, 1.1, 'b', 0.74]],
      arch: [[-1.65, 0.48], [1.65, 0.48]], seats: { driver: [0.42, 0.66, -0.08], passenger: [-0.42, 0.66, -0.08], gunner: [0, 0.74, -1.9] },
      dr: { doors: [[0.72, 0.5], [-0.42, 0.5]], handles: [-0.3], bumper: '#1a1b1d', grille: '#2a2c30', handleC: '#1a1a1c' }, dash: [1.7, 1.08, 1.1], floor: [0.42, -0.5, 1.05, 1.75], engine: [0, 0.8, 1.9, 1.5, 0.5, 1.1], gun: [0, 2.02, -1.25] },
    truck: { L: 7.3, W: 2.4, H: 2.62, wb: 4.2, wr: 0.48, ww: 0.3, wwR: 0.56, tr: 1.96, cols: ['#14161a'], pr: [0.5, 0.3], grime: 0.6, whl: { rim: '#3a3c40', spokes: 8 },
      st: [[0.55, 1.14, 0.62, 1.56, 2.46, 'c', 1.0], [1.5, 1.14, 0.62, 1.54, 2.48, 'c', 1.0], [2.05, 1.14, 0.62, 1.52, 1.6, 'd'], [2.95, 1.1, 0.64, 1.44, 1.52, 'd'], [3.16, 1.02, 0.74, 1.2, 1.28, 'd']],
      arch: [[2.1, 0.57]], seats: { driver: [0.5, 1.08, 0.95], passenger: [-0.5, 1.08, 0.95], gunner: [0.0, 1.27, -3.1] },
      dr: { doors: [[1.82, 0.74], [0.7, 0.74]], handles: [0.86], bumper: '#1a1b1d', grille: '#2a2c30', handleC: '#1a1a1c', headH: 0.2, grilleW: 1.0, beltY: 1.5, tailDrop: 0.1 }, dash: [2.0, 1.54, 2.0], floor: [0.66, 0.6, 1.95, 2.1], engine: [0, 0.95, 2.55, 1.7, 0.6, 0.9], gun: [0, 1.39, -1.5] },
    bike: { L: 2.14, W: 0.82, H: 1.26, wb: 1.44, wr: 0.34, ww: 0.1, tr: 0, cols: ['#2ac81e', '#e8421a', '#1a6ae8', '#f2c21a'], pr: [0.4, 0.2], seats: { rider: [0, 0.92, -0.16], driver: [0, 0.92, -0.16] }, engine: [0, 0.28, 0.05, 0.34, 0.36, 0.46] },
  };
  const BURNT = '#2a2522';
  // builds (and caches) every geometry of a kind; flat = one merged builder for the instanced traffic LOD / the wreck props
  function vehParts(kind, flat, wreck) {
    const key = 'veh|' + kind + (flat ? '|lod' : '') + (wreck ? '|w' + wreck : ''); if (K._geoC[key]) return K._geoC[key];
    const d = VEH[kind], g = new Geo(), gl = flat ? null : new Geo(), L = flat ? null : new Geo(), out = { tris: 0 };
    const paintC = wreck ? mul3(lin(wreck === 2 ? '#5a3a26' : BURNT), 1) : [1, 1, 1], PAINT = CL(paintC, wreck ? [0.9, 0.1, 0, 0] : [d.pr[0], d.pr[1], 0, 0], wreck ? 0 : 2), UNDER = CL('#0a0a0b', [0.9, 0, 0, 0]), TRIM = CL(wreck ? BURNT : '#131315', [0.6, 0.2, 0, 0]);
    const GLASS = flat ? (wreck ? null : CL('#05070a', [0.05, 0.6, 0, 0])) : CL('#ffffff', [0.05, 0, 0, 0], 0, 0, gl), ROOF = d.roofC && !wreck ? CL(d.roofC, [0.3, 0.3, 0, 0]) : PAINT;
    const so = { glassC: GLASS, paint: PAINT, roof: ROOF, under: UNDER, trim: TRIM, lod: flat && !wreck, bedIn: CL(wreck ? paintC : mul3([1, 1, 1], 0.8), PAINT.m, PAINT.g, 1), bedFloor: CL('#2a2b2e', [0.7, 0.4, 0, 0], 0, 2) };
    if (d.build) d.build({ d, g, gl, L, out, flat, PAINT, GLASS, UNDER, TRIM });   // (chapter 8) a kind of its own, see K.addVehicle
    else if (kind === 'bike') { bikeGeo(d, g, L, out, flat); }
    else {
      const sp = { st: d.st, arch: d.arch.filter(a => a[0] > d.st[0][0]), wr: d.wr };
      carShell(g, sp, so);
      if (d.bed) { carShell(g, { st: d.bed, arch: d.arch.filter(a => a[0] < d.st[0][0]), wr: d.wr }, Object.assign({}, so, { cap0: false, cap1: false }));
        const b0 = d.bed[0], b1 = d.bed[1], w = b0[1]; g.col(PAINT.c).rm(PAINT.m[0], PAINT.m[1]); g._g = PAINT.g; g.box(0, b0[2], b0[0] + 0.03, w * 2 - 0.02, b0[3] - b0[2], 0.06).box(0, b1[2], b1[0] - 0.03, w * 2 - 0.02, b1[3] - b1[2], 0.06); g._g = 0; }
      const dro = Object.assign({ lod: flat && !wreck, plate: kind.length }, d.dr); if (wreck) { dro.bumper = BURNT; dro.grille = BURNT; dro.handleC = BURNT; }
      if (d.bed) { // the lamps and the bumper of the tail sit on the bed's end
        const sp2 = { st: [d.bed[0].slice(0, 5).concat(['d'])].concat(d.st.slice(1)) }; sp2.st[0][4] = d.bed[0][3]; dress(g, wreck ? null : L, sp2, dro); }
      else if (kind === 'truck') dress(g, L, { st: [[-3.62, 1.1, 0.8, 1.0, 1.24, 'd']].concat(d.st) }, dro);
      else dress(g, wreck ? null : L, sp, dro);
      if (!flat) seatsGeo(g, d.seats, { dash: d.dash, floor: d.floor });
      if (VEHX[kind]) VEHX[kind](d, g, gl, L, out, flat, PAINT, wreck);
    }
    if (flat) { // wheels merged in (the wreck keeps two, flat on their rims)
      const wg = wheelGeo(d.wr, d.ww, Object.assign({ lod: !wreck, bike: kind === 'bike' || !!d.bike }, d.whl)).userData.src;
      const wp = kind === 'bike' || d.bike ? [[0, d.wb / 2], [0, -d.wb / 2]] : [[d.tr / 2, d.wb / 2], [-d.tr / 2, d.wb / 2], [d.tr / 2, -d.wb / 2], [-d.tr / 2, -d.wb / 2]];
      wp.forEach((p, i) => { if (wreck && (i === 1 || i === 2)) return; g.push().tr(p[0], d.wr, p[1]); if (p[0] < 0) g.ry(Math.PI); g.add(wg).pop(); });
      if (wreck) g.tint(0, (x, y, z, r0, g0, b0) => { const k = 0.55 + hash3(Math.round(x * 3), Math.round(y * 3), Math.round(z * 3), wreck) * 0.75; return [r0 * k, g0 * k * 0.92, b0 * k * 0.85]; });
      out.src = g; out.tris = g.tris; return K._geoC[key] = out;
    }
    out.body = g.build(); out.tris += g.tris; if (gl && gl.i.length) { out.glass = gl.build(); out.tris += gl.tris; } if (L && L.i.length) { out.lamps = L.build(); out.tris += L.tris; }
    return K._geoC[key] = out;
  }
  const VEHX = {
    sedan(d, g) { g.col(TRIMC).rm(0.5, 0.3).tube([[-0.5, 0.2, -2.3], [-0.5, 0.2, -2.46]], 0.035, 6, { cap1: true }); },
    lowrider(d, g, gl, L, out, flat) { if (flat) return; // chrome: a belt spear, fender skirts' trim, twin pipes, a chain steering wheel's worth of shine
      g.col(CHROME).rm(0.15, 0.95); for (const sx of [-1, 1]) { g.box(sx * 0.978, 0.62, 0, 0.008, 0.035, 4.9).box(sx * 0.978, 0.24, -1.5, 0.008, 0.03, 0.9); g.tube([[sx * 0.55, 0.2, -2.5], [sx * 0.55, 0.2, -2.78]], 0.04, 6, { cap1: true }); }
      g.col('#f2c21a').rm(0.3, 0.8).box(0, 0.74, 2.66, 0.06, 0.1, 0.02); },
    sport(d, g, gl, L, out, flat) { g.col('#0b0b0d').rm(0.45, 0.4); for (const sx of [-1, 1]) g.box(sx * 0.985, 0.13, 0, 0.05, 0.1, 1.5); g.box(0, 0.11, 2.3, 1.7, 0.04, 0.22).box(0, 0.16, -2.28, 1.3, 0.12, 0.14); if (flat) return;
      g.box(0, 0.79, 1.45, 0.5, 0.02, 0.5).box(0, 1.02, -1.5, 1.1, 0.02, 0.5); for (const sx of [-1, 1]) { g.col('#0b0b0d').box(sx * 0.975, 0.5, -1.0, 0.03, 0.2, 0.34); g.col(CHROME).rm(0.15, 0.95); g.tube([[sx * 0.42, 0.24, -2.2], [sx * 0.42, 0.24, -2.4]], 0.05, 8, { cap1: true }); g.tube([[sx * 0.28, 0.24, -2.2], [sx * 0.28, 0.24, -2.4]], 0.05, 8, { cap1: true }); } },
    suv(d, g, gl, L, out, flat) { if (flat) return; g.col('#0c0c0e').rm(0.4, 0.5); for (const sx of [-1, 1]) { g.tube([[sx * 0.7, 1.9, -2.0], [sx * 0.7, 1.9, 0.2]], 0.02, 5, {}); for (const z of [-1.9, -0.9, 0.1]) g.box(sx * 0.7, 1.845, z, 0.04, 0.05, 0.06); g.box(sx * 1.03, 0.3, 0, 0.12, 0.04, 2.0); }
      if (L) { for (const sx of [-1, 1]) lens(L, 2, [0.5, 0.2, 1], sx * 0.3, 1.2, 2.56, 0.2, 0.05, 1); } },
    van(d, g, gl, L, out, flat, PAINT, wreck) { // Sunny's: a cream roof band, a roof rack with a surfboard, a ladder, rust
      if (!wreck) g.repaint((x, y, z) => { if (y > 1.13 && z < 1.63) return [0.8, 0.76, 0.62]; if (y < 0.52 + hash3(Math.round(z * 2.2), 0, Math.round(x), 3) * 0.2) return [0.3, 0.15, 0.09]; return null; });
      g.col('#05070a').rm(0.06, 0.5); for (const sx of [-1, 1]) g.box(sx * 0.42, 1.3, -2.478, 0.6, 0.46, 0.012);
      if (flat) return;
      g.col('#2a2c30').rm(0.5, 0.7); for (const sx of [-1, 1]) g.tube([[sx * 0.8, 2.14, -2.2], [sx * 0.8, 2.14, 0.7]], 0.02, 5, {}); for (const z of [-2.1, -1.2, -0.3, 0.6]) { g.tube([[-0.8, 2.14, z], [0.8, 2.14, z]], 0.018, 5, {}); for (const sx of [-1, 1]) g.box(sx * 0.8, 2.03, z, 0.03, 0.11, 0.03); }
      g.col('#e8d27a').rm(0.45, 0).push().tr(-0.22, 2.2, -0.75).sc(1, 0.16, 1).sph(0, 0, 0, 0.27, 0.27, 1.3, 10, 6).pop().col('#d24a2a').box(-0.22, 2.235, -0.75, 0.06, 0.012, 2.3);
      g.col('#3a5a8a').rm(0.8, 0).push().tr(0.45, 2.16, -1.4).rx(Math.PI / 2).cyl(0, 0, 0, 0.14, 0.14, 1.2, 8, { caps: 'bt' }).pop();
      g.col('#9aa0a4').rm(0.4, 0.8); for (const x of [0.5, 0.82]) g.tube([[x, 0.6, -2.5], [x, 2.1, -2.5]], 0.014, 4, {}); for (let i = 0; i < 6; i++) g.tube([[0.5, 0.75 + i * 0.25, -2.5], [0.82, 0.75 + i * 0.25, -2.5]], 0.012, 4, {});
      g.col('#fff').rm(0.6, 0).sign('sofa', [-0.9765, 1.25, -0.4], [-0.9765, 1.25, -1.9], [-0.9765, 1.75, -1.9], [-0.9765, 1.75, -0.4], true); },
    pickup(d, g, gl, L, out, flat, PAINT, wreck) { // Tooth's technical: a bull bar, a roll bar with lamps, door armour with the Jackals' emblem, the MG pedestal
      g.col('#05070a').rm(0.06, 0.5).box(0, 1.25, -0.528, 1.3, 0.4, 0.012);
      if (!wreck) g.repaint((x, y, z) => { if (x > 0.9 && z > -0.45 && z < 0.7 && y < 1.12) return [0.2, 0.22, 0.23]; if (z > 1.2 && y > 1.0 && Math.abs(x) < 0.9) return [0.05, 0.05, 0.055]; const k = 0.74 + hash3(Math.round(z * 1.3), Math.round(y * 2.5), Math.round(x * 2), 5) * 0.4; return y < 0.72 ? [k * 0.6, k * 0.5, k * 0.46, 1] : [k, k, k, 1]; });
      if (flat && !wreck) return;
      g.col('#1a1b1d').rm(0.5, 0.7); for (const sx of [-1, 1]) g.tube([[sx * 0.5, 0.5, 2.84], [sx * 0.5, 1.2, 2.9], [sx * 0.5, 1.26, 2.8]], 0.035, 6, {}); for (const y of [0.62, 0.9, 1.2]) g.tube([[-0.62, y, 2.9], [0.62, y, 2.9]], 0.03, 6, { cap0: true, cap1: true });
      g.tube([[-0.9, 1.1, -0.72], [-0.9, 2.0, -0.72], [0.9, 2.0, -0.72], [0.9, 1.1, -0.72]], 0.04, 6, {}); for (const sx of [-1, 1]) g.tube([[sx * 0.9, 1.95, -0.72], [sx * 0.9, 1.1, -1.4]], 0.03, 5, {});
      for (let i = 0; i < 4; i++) { const x = -0.54 + i * 0.36; g.col('#1a1b1d').rm(0.5, 0.6).cyl(x, 2.04, -0.72, 0.09, 0.09, 0.02, 8).push().tr(x, 2.13, -0.72).rx(Math.PI / 2).cyl(0, -0.05, 0, 0.1, 0.1, 0.1, 10, { caps: 'b' }).pop(); if (L) lens(L, 2, HEADC, x, 2.13, -0.66, 0.16, 0.16, 1); }
      g.col('#5a4a3e').rm(0.8, 0.5); for (const sx of [-1, 1]) g.box(sx * 0.99, 0.56, 0.12, 0.02, 0.56, 1.0);
      if (!wreck) g.col('#fff').rm(0.7, 0.2).sign('jackals', [0.9995 + 0.004, 0.6, 0.4], [0.9995 + 0.004, 0.6, -0.1], [0.9995 + 0.004, 1.08, -0.1], [0.9995 + 0.004, 1.08, 0.4]).sign('jackals', [-1.004, 0.6, -0.1], [-1.004, 0.6, 0.4], [-1.004, 1.08, 0.4], [-1.004, 1.08, -0.1]);
      const gp = d.gun; g.col('#2a2c30').rm(0.5, 0.8).cyl(gp[0], 0.74, gp[2], 0.3, 0.3, 0.03, 10).cyl(gp[0], 0.77, gp[2], 0.06, 0.05, gp[1] - 0.77 - 0.16, 8); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; g.tube([[gp[0] + Math.cos(a) * 0.5, 0.76, gp[2] + Math.sin(a) * 0.5], [gp[0], 1.35, gp[2]]], 0.025, 5, {}); }
      g.col('#3a4032').rm(0.7, 0.2).box(-0.6, 0.74, -2.3, 0.4, 0.28, 0.5).box(0.62, 0.74, -2.2, 0.36, 0.22, 0.6); // ammo crates in the bed
      if (flat) return;
      const y = new Geo(), p = new Geo(); // the yaw cradle and the pitching gun (their origin = the trunnion)
      y.col('#2a2c30').rm(0.5, 0.8).cyl(0, -0.16, 0, 0.09, 0.09, 0.05, 10).box(0, -0.12, 0, 0.2, 0.05, 0.14); for (const sx of [-1, 1]) y.box(sx * 0.09, -0.1, 0, 0.02, 0.16, 0.12);
      y.col('#4a5238').rm(0.7, 0.2).box(0.24, -0.14, 0.02, 0.2, 0.2, 0.32).col('#b89a3a').rm(0.35, 0.9).box(0.11, 0.0, 0.02, 0.1, 0.02, 0.05);
      p.col('#1c1d20').rm(0.45, 0.85).box(0, -0.07, -0.12, 0.1, 0.14, 0.66).tube([[0, 0.01, 0.2], [0, 0.01, 1.02]], 0.026, 8, {}).tube([[0, 0.01, 0.2], [0, 0.01, 0.62]], 0.04, 8, { cap1: true }).tube([[0, 0.01, 1.02], [0, 0.01, 1.16]], 0.042, 8, { cap0: true, cap1: true });
      for (const sx of [-1, 1]) p.tube([[sx * 0.07, -0.02, -0.45], [sx * 0.07, -0.02, -0.6]], 0.018, 5, { cap1: true }); p.box(0, -0.04, -0.47, 0.18, 0.03, 0.03).box(0, 0.07, -0.2, 0.03, 0.05, 0.04).box(0, 0.07, 0.6, 0.02, 0.05, 0.02);
      p.col('#4a4e52').rm(0.6, 0.7); for (const sx of [-1, 1]) p.box(sx * 0.25, -0.34, 0.3, 0.36, 0.66, 0.014); p.box(0, 0.12, 0.3, 0.14, 0.2, 0.014).box(0, -0.34, 0.3, 0.14, 0.26, 0.014);
      out.yaw = y.build(); out.pitch = p.build(); out.muzzle = [0, 0.01, 1.18]; out.tris += y.tris + p.tris; },
    truck(d, g, gl, L, out, flat, PAINT) { // the Cobras' launcher truck: a flat deck on a frame, twin rear wheels under guards, a 12-tube rack on a turntable
      g.col('#05070a').rm(0.06, 0.5).box(0, 1.85, 0.542, 1.5, 0.42, 0.012);
      g.col('#17181b').rm(0.6, 0.6); for (const sx of [-1, 1]) g.box(sx * 0.45, 0.7, -1.55, 0.14, 0.26, 4.2); g.box(0, 0.62, 0.3, 1.9, 0.5, 0.5);
      g.col('#22252a').rm(0.55, 0.7).box(0, 1.06, -1.55, 2.4, 0.2, 4.2).col('#3a3f46').box(0, 1.258, -1.55, 2.3, 0.008, 4.1);
      for (const sx of [-1, 1]) { g.col('#17181b').rm(0.6, 0.5).box(sx * 0.98, 0.98, -2.1, 0.62, 0.06, 1.3).box(sx * 0.98, 0.52, -2.78, 0.6, 0.46, 0.03); g.col('#6aff3a').rm(0.4, 0, 1.2, 1).box(sx * 1.2, 1.1, -1.55, 0.012, 0.06, 4.0); }
      g.col('#fff').rm(0.6, 0.2).sign('cobras', [1.142, 0.9, 1.5], [1.142, 0.9, 0.7], [1.142, 1.45, 0.7], [1.142, 1.45, 1.5]).sign('cobras', [-1.142, 0.9, 0.7], [-1.142, 0.9, 1.5], [-1.142, 1.45, 1.5], [-1.142, 1.45, 0.7]);
      g.col('#1a1b1d').rm(0.5, 0.7); for (const sx of [-1, 1]) g.tube([[sx * 0.95, 1.6, 0.42], [sx * 0.95, 2.9, 0.42]], 0.05, 6, { cap1: true });
      const gp = d.gun; g.col('#2a2c30').rm(0.5, 0.8).cyl(gp[0], 1.26, gp[2], 0.85, 0.85, 0.13, 16);
      if (flat) { tubesGeo(g, gp[0], gp[1] + 0.85, gp[2] - 0.9, 0.3); return; }
      const y = new Geo(), p = new Geo(); y.col('#2a2e34').rm(0.5, 0.8).box(0, 0, 0, 1.7, 0.1, 1.5); for (const sx of [-1, 1]) y.box(sx * 0.8, 0.1, -0.75, 0.08, 0.95, 0.5, { t: [1, 0.5] }).tube([[sx * 0.6, 0.12, 0.5], [sx * 0.6, 0.7, -0.2]], 0.045, 6, {});
      tubesGeo(p, 0, 0, 0, 0); out.yaw = y.build(); out.pitch = p.build(); out.pitchAt = [0, 0.85, -0.9]; out.muzzle = [0, 0.33, 2.52]; out.tris += y.tris + p.tris; },
  };
  // the launcher rack: 4 x 3 tubes pointing +z from (x, y, z), tilted up by a (the LOD bakes a tilt)
  function tubesGeo(g, x, y, z, a) {
    g.push().tr(x, y, z).rx(-a);
    g.col('#2e3238').rm(0.5, 0.7); for (const zz of [0.2, 1.25, 2.3]) { g.box(0, -0.16, zz, 1.32, 0.05, 0.08).box(0, 0.83, zz, 1.32, 0.05, 0.08); for (const sx of [-1, 1]) g.box(sx * 0.64, -0.16, zz, 0.05, 1.04, 0.08); }
    for (let c = 0; c < 4; c++) for (let r2 = 0; r2 < 3; r2++) { const tx = -0.45 + c * 0.3, ty = 0.05 + r2 * 0.28;
      g.col('#3c4a34').rm(0.55, 0.4).tube([[tx, ty, 0], [tx, ty, 2.5]], 0.125, 8, { cap0: true });
      g.push().tr(tx, ty, 2.49).rx(Math.PI / 2).col('#060607').rm(0.9, 0).cyl(0, 0, 0, 0.116, 0.116, 0.001, 8, { caps: 't' }).col('#c8321e').rm(0.5, 0.3).cyl(0, 0, 0, 0.085, 0.02, 0.15, 8, { caps: 't' }).pop(); }
    g.pop();
  }
  // the dirt bike: frame + engine + tank + seat (g), the fork with the bars and the front guard (out.fork, in the fork's frame)
  function bikeGeo(d, g, L, out, flat) {
    const head = [0, 0.99, 0.44], ax = [0, d.wr, d.wb / 2], rake = Math.atan2(ax[2] - head[2], head[1] - ax[1]), P = CL([1, 1, 1], [0.4, 0.2, 0, 0], 2), f = flat ? g : new Geo(), pc = () => { g.col(P.c).rm(0.4, 0.2); g._g = 2; }, fc = () => { f.col(P.c).rm(0.4, 0.2); f._g = 2; };
    g.col('#1c1d20').rm(0.45, 0.8).tube([head, [0, 0.62, 0.3], [0, 0.3, 0.2], [0, 0.26, -0.2], [0, 0.46, -0.3]], 0.024, 6, {}).tube([head, [0, 0.86, -0.1], [0, 0.82, -0.5], [0, 0.9, -0.86]], 0.022, 6, {}).tube([[0, 0.46, -0.3], [0, 0.84, -0.3]], 0.022, 6, {});
    for (const sx of [-1, 1]) g.tube([[sx * 0.07, 0.44, -0.24], [sx * 0.09, d.wr, -d.wb / 2]], 0.022, 5, {}).tube([[sx * 0.08, 0.8, -0.42], [sx * 0.09, 0.4, -0.52]], 0.018, 5, {});
    g.col('#3a3c40').rm(0.4, 0.85).box(0, 0.28, 0.04, 0.26, 0.24, 0.36).cyl(0, 0.5, 0.08, 0.1, 0.1, 0.22, 8).col('#8a8e94').box(0, 0.52, 0.08, 0.2, 0.16, 0.2);
    g.col('#9aa0a6').rm(0.3, 0.9).tube([[0.06, 0.6, 0.2], [0.14, 0.5, 0.3], [0.17, 0.42, 0.0], [0.17, 0.62, -0.4], [0.17, 0.74, -0.84]], [0.025, 0.03, 0.04, 0.045, 0.04], 6, { cap1: true });
    pc(); g.push().tr(0, 0.9, 0.16).sph(0, 0, 0, 0.15, 0.13, 0.27, 8, 5).pop(); for (const sx of [-1, 1]) g.box(sx * 0.14, 0.7, 0.26, 0.02, 0.26, 0.3, { t: [1, 0.6], tz: -0.06 }).box(sx * 0.13, 0.66, -0.5, 0.015, 0.2, 0.34, { t: [1, 0.7] });
    g.box(0, 0.9, -0.88, 0.16, 0.025, 0.5, { tz: -0.03 }); g._g = 0;
    g.col('#111113').rm(0.85, 0).box(0, 0.86, -0.3, 0.2, 0.07, 0.72, { t: [0.85, 0.98] });
    for (const sx of [-1, 1]) g.col('#2a2c30').rm(0.5, 0.8).tube([[sx * 0.1, 0.34, -0.14], [sx * 0.26, 0.34, -0.14]], 0.014, 5, { cap1: true });
    g.col('#fff').rm(0.6, 0.1); g.quad([0.137, 0.69, -0.36], [0.137, 0.69, -0.62], [0.137, 0.83, -0.62], [0.137, 0.83, -0.36]); g.quad([-0.137, 0.69, -0.62], [-0.137, 0.69, -0.36], [-0.137, 0.83, -0.36], [-0.137, 0.83, -0.62]);
    if (!flat) f.push().rx(rake).tr(-head[0], -head[1], -head[2]);
    f.col('#b4b8be').rm(0.3, 0.9); for (const sx of [-1, 1]) f.tube([[sx * 0.1, d.wr, d.wb / 2], [sx * 0.1, head[1] + 0.06, head[2] - 0.03]], 0.022, 6, { cap1: true }); f.col('#1c1d20').rm(0.45, 0.8).box(0, head[1] - 0.06, head[2] - 0.02, 0.26, 0.03, 0.08).box(0, head[1] + 0.03, head[2] - 0.05, 0.26, 0.03, 0.08);
    f.tube([[-0.4, 1.14, 0.3], [-0.2, 1.14, 0.38], [-0.07, 1.06, 0.4], [0.07, 1.06, 0.4], [0.2, 1.14, 0.38], [0.4, 1.14, 0.3]], 0.014, 5, {}); f.col('#0c0c0d').rm(0.9, 0); for (const sx of [-1, 1]) f.tube([[sx * 0.4, 1.14, 0.3], [sx * 0.29, 1.14, 0.345]], 0.02, 5, { cap0: true });
    fc(); f.box(0, 0.73, 0.76, 0.15, 0.022, 0.62, { tz: -0.14 }); f._g = 0; f.col('#fff').rm(0.6, 0.1).box(0, 0.9, 0.56, 0.22, 0.24, 0.02, { t: [0.8, 1], tz: -0.03 });
    if (L) { const LL = flat ? L : new Geo(); if (!flat) LL.push().rx(rake).tr(-head[0], -head[1], -head[2]); lens(LL, 0, HEADC, 0, 1.0, 0.585, 0.12, 0.08, 1); pool(LL, mul3(HEADC, 0.4), 1.2, 11, 0.8); if (!flat) { LL.pop(); out.forkLamps = LL.build(); }
      lens(L, 1, TAILC, 0, 0.9, -1.14, 0.08, 0.04, -1); }
    if (!flat) { f.pop(); out.fork = f.build(); out.tris += f.tris; out.head = head; out.rake = rake; out.axle = ax; }
  }
  K.VEHICLES = Object.keys(VEH);
  // (chapter 8) a later module may bring vehicles of its own: def = a row like those above whose build({ g, gl, L, out, flat, PAINT, GLASS, ... })
  // makes the body. The kinds above and everything that lists them stay as they are
  K.addVehicle = (kind, def) => { VEH[kind] = def; return kind; };
  K.vehTools = { cls: CL, wheelGeo, seatsGeo, lens, pool, mul3, HEADC, TAILC, CHROME, TRIMC };
  let _vq = null;
  const _vv = [0, 0, 0], BURN_F = { n: 2, dir: [0, 1, 0], spread: 0.55, speed: 1.7, size: 0.75, life: 0.55 }, BURN_S = { n: 1, dir: [0.12, 1, 0.05], spread: 0.3, speed: 2.4, size: 1.7, life: 2.6 };
  K.vehicle = function (kind, o) {
    o = o || EMPTY; if (!VEH[kind]) kind = 'sedan'; const T = TH, d = VEH[kind], ent = vehParts(kind, false), r = rng(((o.seed | 0) + 5) * 40503), bikeK = kind === 'bike' || !!d.bike;
    const group = new T.Group(), body = new T.Group(); group.name = 'lk-veh-' + kind; body.name = 'body'; group.add(body);
    const tint = o.color !== undefined ? o.color : d.cols[(r() * d.cols.length) | 0], paint = vehMat(tint, d.grime), lm = lampMat();
    const shell = this.mesh(ent.body, paint); shell.name = 'shell'; body.add(shell);
    let glass = null; if (ent.glass) { let gm = this.mat.glassV; if (d.glassK) gm = this._matC.glassDark || (this._matC.glassDark = (() => { const m = this.mat.glassV.clone(); m.defines = { LK_AP: '' }; m.opacity = d.glassK; this._mats.push(m); return m; })()); glass = new T.Mesh(ent.glass, gm); glass.renderOrder = 6; glass.name = 'glass'; body.add(glass); }
    const lamps = []; if (ent.lamps) { const l = new T.Mesh(ent.lamps, lm); l.renderOrder = 8; l.userData.rlSkip = true; l.name = 'lamps'; body.add(l); lamps.push(l); }
    const blob = new T.Mesh(this._geoC.blobQ || (this._geoC.blobQ = (() => { const q = new T.PlaneGeometry(1, 1); q.rotateX(-Math.PI / 2); this._geos.push(q); return q; })()), this.mat.blob); blob.scale.set(d.W + 0.9, 1, d.L + 0.9); blob.position.y = 0.025; blob.renderOrder = 2; blob.userData.rlSkip = true; group.add(blob);
    const wheels = [], wdef = bikeK ? [[0, d.wb / 2, d.ww], [0, -d.wb / 2, d.ww + 0.02]] : [[d.tr / 2, d.wb / 2, d.ww], [-d.tr / 2, d.wb / 2, d.ww], [(d.tr - (d.wwR ? 0.2 : 0)) / 2, -d.wb / 2, d.wwR || d.ww], [-(d.tr - (d.wwR ? 0.2 : 0)) / 2, -d.wb / 2, d.wwR || d.ww]];
    let fork = null;
    if (bikeK) { const tilt = new T.Object3D(); tilt.position.set(ent.head[0], ent.head[1], ent.head[2]); tilt.rotation.x = -ent.rake; fork = new T.Object3D(); tilt.add(fork); body.add(tilt); const fm = this.mesh(ent.fork, paint); fork.add(fm); if (ent.forkLamps) { const l = new T.Mesh(ent.forkLamps, lm); l.renderOrder = 8; l.userData.rlSkip = true; fork.add(l); lamps.push(l); } }
    wdef.forEach((w, i) => { const pivot = new T.Object3D(), spin = new T.Object3D(), wm = this.mesh(wheelGeo(d.wr, w[2], Object.assign({ bike: bikeK }, d.whl, o.whl)), 'paint'); pivot.name = ['fl', 'fr', 'rl', 'rr'][i]; if (w[0] < 0) wm.rotation.y = Math.PI; spin.add(wm); pivot.add(spin);
      if (bikeK && i === 0) { const c = Math.cos(ent.rake), s = Math.sin(ent.rake), dy = ent.axle[1] - ent.head[1], dz = ent.axle[2] - ent.head[2]; pivot.position.set(0, dy * c - dz * s, dy * s + dz * c); fork.add(pivot); } else { pivot.position.set(w[0], d.wr, w[1]); group.add(pivot); }
      wheels.push({ pivot, spin, mesh: wm }); });
    const hz = this._geoC.hitBox || (this._geoC.hitBox = (() => { const q = new T.BoxGeometry(1, 1, 1); this._geos.push(q); return q; })()), zone = (x, y, z, w, h, dd, parent) => { const m = new T.Mesh(hz, this.mat.blob); m.visible = false; m.position.set(x, y + h / 2, z); m.scale.set(w, h, dd); m.userData.rlSkip = true; (parent || body).add(m); return m; };
    const e = d.engine, parts = { engine: zone(e[0], e[1], e[2], e[3], e[4], e[5]), tyreFL: wheels[0].mesh, tyreFR: wheels[bikeK ? 0 : 1].mesh, tyreRL: wheels[bikeK ? 1 : 2].mesh, tyreRR: wheels[bikeK ? 1 : 3].mesh, gunner: d.seats.gunner ? zone(d.seats.gunner[0], d.seats.gunner[1], d.seats.gunner[2], 0.7, 1.8, 0.7) : null };
    let gun = null, muzzle = null;
    if (ent.yaw) { const yaw = new T.Object3D(), pitch = new T.Object3D(); yaw.position.set(d.gun[0], d.gun[1], d.gun[2]); yaw.add(this.mesh(ent.yaw, 'paint')); if (ent.pitchAt) pitch.position.set(ent.pitchAt[0], ent.pitchAt[1], ent.pitchAt[2]); pitch.add(this.mesh(ent.pitch, 'paint')); yaw.add(pitch);
      muzzle = new T.Object3D(); muzzle.position.set(ent.muzzle[0], ent.muzzle[1], ent.muzzle[2]); pitch.add(muzzle); body.add(yaw); gun = { yaw, pitch }; }
    const st = { lights: false, brake: false, dmg: 0, wreck: false, bt: 0, bs: 0 }, uOn = lm.uniforms.uOn.value, sync = () => { const on = st.wreck ? 0 : 1; uOn.set((st.lights ? 1 : 0) * on, ((st.lights ? 0.4 : 0) + (st.brake ? 1 : 0)) * on, (st.lights ? 1 : 0) * on); };
    const seats = {}; for (const k in d.seats) seats[k] = d.seats[k].slice();
    const rig = { kind, group, body, wheels, paint, glass, lamps, shadow: blob, parts, seats, gun, muzzle, fork, tris: ent.tris + wheels.length * (wheels[0].mesh.geometry.userData.tris || 0),
      dims: { length: d.L, width: d.W, height: d.H, wheelBase: d.wb, track: d.tr, trackRear: d.tr, wheelRadius: d.wr },
      door: { x: d.W / 2 + 0.55, z: d.seats.driver ? d.seats.driver[2] : 0 },
      setSteer(a) { a = clamp(a || 0, -1, 1); if (fork) fork.rotation.y = -a * 0.6; else { wheels[0].pivot.rotation.y = wheels[1].pivot.rotation.y = -a * 0.55; } return rig; },
      setLights(on) { st.lights = !!on; sync(); return rig; }, setBrake(on) { st.brake = !!on; sync(); return rig; },
      setDamage(k) { st.dmg = clamp(k || 0, 0, 1); if (!st.wreck) { paint.userData.dmg.value.x = st.dmg * 0.75; paint.userData.dmg.value.y = 0; } return rig; },
      setColor(c) { const q = lin(c); paint.userData.tint.value.setRGB(q[0], q[1], q[2]); return rig; },
      // the burnt shell: soot and rust, no glass, no lamps, sagging on its springs
      setWreck(on) { st.wreck = !!on; paint.userData.dmg.value.x = on ? 1 : st.dmg * 0.75; paint.userData.dmg.value.y = on ? 1 : 0; if (glass) glass.visible = !on; body.position.y = on ? -0.07 : 0; body.rotation.z = on ? 0.035 : 0; sync(); return rig; },
      // fire + smoke out of the engine bay; call every frame while it burns (k = strength 0..1)
      burn(fx, dt, k) { if (!fx) return rig; k = k === undefined ? 1 : k; st.bt -= dt; st.bs -= dt; if (st.bt > 0 && st.bs > 0) return rig; const p = parts.engine.getWorldPosition(_vq || (_vq = new TH.Vector3())); _vv[0] = p.x; _vv[1] = p.y; _vv[2] = p.z;
        if (st.bt <= 0) { st.bt = 0.06 / Math.max(0.2, k); fx.burst('fire', _vv[0], _vv[1] + 0.2, _vv[2], BURN_F); } if (st.bs <= 0) { st.bs = 0.16; fx.burst('smoke', _vv[0], _vv[1] + 0.7, _vv[2], BURN_S); } return rig; },
      dispose() { for (const m of [paint, lm]) { const i = K._mats.indexOf(m); if (i >= 0) K._mats.splice(i, 1); m.dispose(); } if (group.parent) group.parent.remove(group); },
    };
    if (o.lights) rig.setLights(true); else sync(); if (o.damage) rig.setDamage(o.damage); if (o.wreck) rig.setWreck(true);
    group.userData.rig = rig; return rig;
  };
  // one merged mesh of a kind for InstancedMesh traffic: instanceColor tints the paint only (glass, tyres and chrome keep theirs)
  K.vehicleLOD = function (kind) {
    if (!VEH[kind]) kind = 'sedan'; const ent = vehParts(kind, true), d = VEH[kind]; if (!ent.geo) ent.geo = ent.src.build();
    return { geometry: ent.geo, material: this._matC.vehLod || (this._matC.vehLod = vehMat(null)), tris: ent.tris, colors: d.cols, dims: { length: d.L, width: d.W, height: d.H, wheelBase: d.wb, track: d.tr, wheelRadius: d.wr } };
  };
  // a burnt-out car shell on its rims and a scrapyard stack of three crushed ones
  PROPS.wreck = (o, r) => { const g = new Geo(), kind = ['sedan', 'suv', 'lowrider', 'van', 'pickup'][(o.kind === undefined ? (r() * 3) | 0 : o.kind) % 5]; g.push().tr(0, -0.1, 0).rz(0.04).add(vehParts(kind, true, 1 + ((o.rust === undefined ? r() * 2 : o.rust) | 0) % 2).src).pop(); return g; };
  PROPS.carStack = (o, r) => { const g = new Geo(), n = o.n || 3; let y = 0; for (let i = 0; i < n; i++) { const kind = ['sedan', 'lowrider', 'suv'][(r() * 3) | 0], sq = 0.5 + r() * 0.12, H = VEH[kind].H * sq;
      g.push().tr((r() - 0.5) * 0.3, y - 0.16 * sq, (r() - 0.5) * 0.5).ry((r() - 0.5) * 0.14 + (r() > 0.5 ? Math.PI : 0)).rz((r() - 0.5) * 0.05).sc(1, sq, 1).add(vehParts(kind, true, 1 + (i + (r() * 2 | 0)) % 2).src).pop(); y += H - 0.2; } return g; };
  K.PROPS = Object.keys(PROPS).concat(['pod']);

  /* ============================================================ backdrop: the basin around an arena
     Everything is laid out in MAP metres from the landmark table (north = -z), moved so the viewpoint is the origin, then
     squashed radially about the origin: a point at true distance d lands at r(d) < radius with all three coordinates
     scaled alike, so every direction (and the true horizon) is exact from the middle of the arena and the camera's far
     plane only has to reach `radius`. */
  Geo.prototype.squash = function (R, i0) { const p = this.p, R0 = R * 0.75; for (let i = (i0 || 0) * 3; i < p.length; i += 3) { const d = Math.hypot(p[i], p[i + 2]); if (d <= R0) continue; const s = (R0 + (R - R0) * (1 - Math.exp(-(d - R0) / (R * 1.5)))) / d; p[i] *= s; p[i + 1] *= s; p[i + 2] *= s; } return this; };
  const VIEWS = { east: [1200, 560], downtown: [140, -120], hills: [-700, -2550], port: [300, 3050] };
  const LM = { tower: [140, -120, 244], orchid: [-700, -2550, 310], sign: [-100, -2850, 400], observatory: [700, -2700, 335], pier: [-3150, 300], port: [300, 3050], coast: -3200, south: 3350 };
  // the ridge crest (y) and its line (z) at a map x: fixed by the landmarks, wobbling between them
  const ridgeY = x => 300 + 95 * Math.exp(-Math.pow((x + 100) / 500, 2)) + 40 * Math.sin(x * 0.0021 + 1.3) + 28 * Math.sin(x * 0.0057) - 90 * sstep(2600, 4200, Math.abs(x));
  const ridgeZ = x => -2760 - 110 * Math.exp(-Math.pow((x + 100) / 600, 2)) + 90 * Math.sin(x * 0.0013 + 0.4) + 240 * sstep(1500, 4000, Math.abs(x));
  addMat('basin', () => { // the city floor: blocks, streets, roofs; street lights at night; the sea where the vertex colour says so
    const T = TH, m = stdMat({ tile: 480, rough: 0.92, draw(c, w, h) { const r = rng(61), B = w / 4; c.fillStyle = '#77736a'; c.fillRect(0, 0, w, h);
      for (let by = 0; by < 4; by++) for (let bx = 0; bx < 4; bx++) { const x0 = bx * B + 6, y0 = by * B + 6, bw = B - 12; c.fillStyle = ['#8c877b', '#7f7a70', '#928c7e', '#857f76'][(r() * 4) | 0]; c.fillRect(x0, y0, bw, bw); c.fillStyle = 'rgba(70,70,72,0.7)'; if (r() > 0.4) c.fillRect(x0, y0 + bw / 2 - 1.5, bw, 3); else c.fillRect(x0 + bw / 2 - 1.5, y0, 3, bw);
        for (let i = 0; i < 46; i++) { const v = r(); c.fillStyle = v < 0.34 ? '#aaa598' : v < 0.46 ? '#94705a' : v < 0.74 ? '#6e7175' : v < 0.88 ? '#c9c5b9' : '#56664a'; const s1 = 5 + r() * 15, s2 = 5 + r() * 13; c.fillRect(x0 + r() * (bw - s1), y0 + r() * (bw - s2), s1, s2); }
        for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(40,62,34,0.85)'; c.beginPath(); c.arc(x0 + r() * bw, y0 + r() * bw, 1.2 + r() * 1.8, 0, 6.3); c.fill(); } }
      c.fillStyle = '#55555a'; for (let k = 0; k < 4; k++) { c.fillRect(k * B - 5, 0, 10, h); c.fillRect(0, k * B - 5, w, 10); } c.fillRect(w - 5, 0, 5, h); c.fillRect(0, h - 5, w, 5);
      c.fillStyle = 'rgba(230,226,210,0.5)'; for (let k = 0; k < 4; k++) for (let i = 0; i < w; i += 10) { c.fillRect(k * B - 0.5, i, 1, 5); c.fillRect(i, k * B - 0.5, 5, 1); } } });
    m.vertexColors = true; m.emissive = new T.Color(1, 1, 1);
    m.emissiveMap = K.ctex(512, 512, (c, w, h) => { const r = rng(62), B = w / 4; c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 4; k++) for (let i = 4; i < w; i += 16) { for (const [x, y] of [[k * B - 4, i], [k * B + 4, i + 8], [i, k * B - 4], [i + 8, k * B + 4]]) { const g = c.createRadialGradient(x, y, 0, x, y, 5); g.addColorStop(0, 'rgba(255,170,90,0.95)'); g.addColorStop(1, 'rgba(255,150,70,0)'); c.fillStyle = g; c.fillRect(x - 5, y - 5, 10, 10); } }
      for (let i = 0; i < 520; i++) { const v = r(); c.fillStyle = v < 0.6 ? 'rgba(255,214,160,0.9)' : v < 0.85 ? 'rgba(200,225,255,0.9)' : 'rgba(255,120,90,0.9)'; const s = 1 + r() * 1.6; c.fillRect(r() * w, r() * h, s, s); } }, { tile: 480 });
    m.onBeforeCompile = sh => { sh.uniforms.lkLamp = U.lamp; sh.fragmentShader = 'uniform float lkLamp;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', 'float lkLand = step( 0.5, vColor.r );\nvec4 texelColor = mapTexelToLinear( texture2D( map, vUv ) );\ndiffuseColor.rgb *= mix( vec3( 1.0 ), texelColor.rgb, lkLand );')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( 0.3, roughness, lkLand );')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= emissiveMapTexelToLinear( texture2D( emissiveMap, vUv ) ).rgb * lkLamp * 2.6 * lkLand;'); };
    m.customProgramCacheKey = () => 'lkBasin'; return m; });
  K.VIEWS = VIEWS; K.LANDMARKS = LM;
  K.backdrop = function (scene, o) {
    o = o || EMPTY; const T = TH, R = o.radius || 2400, Hh = o.height || 0, vp = Array.isArray(o.from) ? o.from : VIEWS[o.from] || VIEWS.east, vx = vp[0], vz = vp[1], inner = o.inner === undefined ? 150 : o.inner, r = rng(977 + (vx | 0) * 3 + (vz | 0));
    const bd = new T.Group(); bd.name = 'lk-backdrop'; const own = [], far = m => { m.castShadow = false; m.receiveShadow = false; m.userData.rlSkip = true; m.userData.lkNoCast = true; bd.add(m); return m; };
    const sea = (x, z) => x < LM.coast + 160 * Math.sin(z * 0.0011) || (z > LM.south + 120 * Math.sin(x * 0.0017) && x < 1500) || (z > LM.south + 700);
    // 1. the floor: rings out to 26 km (true distance), squashed; uv = map metres
    { const g = new Geo(), ds = [0, 60, 150, 300, 600, 1000, 1500, 2000, 2600, 3400, 4500, 6000, 8000, 11000, 16000, 26000], seg = 56, y = -Hh - 0.6, LAND = [1, 1, 1], SEA = lin('#31566e'); g.rm(1, 0);
      for (let j = 0; j < ds.length; j++) for (let k = 0; k <= seg; k++) { const a = k / seg * 6.28318531, x = Math.cos(a) * ds[j], z = Math.sin(a) * ds[j], mx = x + vx, mz = z + vz; g._c = sea(mx, mz) ? SEA : (mz < ridgeZ(mx) + 900 ? lin('#8f8a6e') : LAND); g.v(x, y, z, 0, 1, 0, mx, mz); }
      for (let j = 0; j < ds.length - 1; j++) for (let k = 0; k < seg; k++) { const a = j * (seg + 1) + k, b = a + seg + 1; g.i.push(a, a + 1, b + 1, a, b + 1, b); }
      g.squash(R); far(this.mesh(g, 'basin')); }
    const g = new Geo(), gt = new Geo();
    // 2. the hills: a ridge with the estate's slope, and the far mountains behind it (flat shaded, dry chaparral)
    { const rows = [], N = 44, X0 = -5200, X1 = 5200;
      for (let k = 0; k < 5; k++) { const row = []; for (let i = 0; i <= N; i++) { const x = lerp(X0, X1, i / N) + (k ? (hash3(i, k, 1, 5) - 0.5) * 120 : 0), zc = ridgeZ(x), yc = ridgeY(x), f = [0, 0.34, 0.74, 1, 0.55][k], dz = [760, 470, 190, 0, -520][k] + (k && k < 3 ? (hash3(i, k, 2, 8) - 0.5) * 150 : 0); row.push([x - vx, yc * f * (k === 1 || k === 2 ? 0.86 + hash3(i, k, 3, 2) * 0.28 : 1) - Hh, zc + dz - vz]); } rows.push(row); }
      const i0 = g.nv(); g.col('#6a6444').rm(0.95, 0).loft(rows, { flat: true, out: [0, -4000, -vz - 2800] });
      g.tint(i0, (x, y, z) => { const hN = clamp((y + Hh) / 380, 0, 1), v = hash3(Math.round(x / 90), Math.round(y / 40), Math.round(z / 90), 4); const c = v < 0.3 ? [0.13, 0.15, 0.08] : v < 0.55 ? [0.22, 0.2, 0.11] : [0.3, 0.26, 0.15]; return mul3(c, 0.8 + hN * 0.5); });
      if (Math.hypot(vx - LM.orchid[0], vz - LM.orchid[1]) < 500) { // standing on the ridge: clear the slope around the arena (the arena brings its own ground)
        const p = g.p; for (let t3 = g.i.length - 3; t3 >= 0; t3 -= 3) { let near = false; for (let e = 0; e < 3; e++) { const q = g.i[t3 + e] * 3; if (Math.hypot(p[q], p[q + 2]) < 380) near = true; } if (near) g.i.splice(t3, 3); } }
      const m2 = []; for (let k = 0; k < 3; k++) { const row = []; for (let i = 0; i <= 40; i++) { const x = lerp(-11000, 11000, i / 40), hgt = 520 + 520 * Math.abs(Math.sin(i * 1.7 + 0.6)) * (0.6 + hash3(i, 3, 1, 6) * 0.6) + 300 * Math.exp(-Math.pow((x - 2500) / 3000, 2)); row.push([x - vx, [0, 0.62, 1][k] * hgt - Hh, -7600 - vz + [1500, 600, 0][k] + (k === 1 ? (hash3(i, 5, 2, 1) - 0.5) * 500 : 0)]); } m2.push(row); }
      const i1 = g.nv(); g.col('#55607a').rm(1, 0).loft(m2, { flat: true, out: [0, -9000, -vz - 9000] }); g.tint(i1, (x, y, z, r0, g0, b0) => { const v = 0.85 + hash3(Math.round(x / 300), Math.round(y / 80), 2, 9) * 0.3; return [r0 * v, g0 * v, b0 * v]; });
      // the observatory: three copper-green domes on a white deco block
      const ob = LM.observatory, ox = ob[0] - vx, oy = ridgeY(ob[0]) - Hh, oz = ridgeZ(ob[0]) - vz; g.col('#e8e4da').rm(0.7, 0).box(ox, oy - 4, oz, 70, 16, 26).box(ox, oy + 12, oz, 22, 8, 22); g.col('#4a6a5e').rm(0.45, 0.6).sph(ox, oy + 20, oz, 11, 11, 11, 10, 4, { t1: 1.5708 }).sph(ox - 28, oy + 12, oz, 6, 6, 6, 8, 3, { t1: 1.5708 }).sph(ox + 28, oy + 12, oz, 6, 6, 6, 8, 3, { t1: 1.5708 });
      // the estate on the ridge (seen from below): white terraces and the greenhouse's glint
      if (Math.hypot(vx - LM.orchid[0], vz - LM.orchid[1]) > 500) { const ex = LM.orchid[0] - vx, ey = LM.orchid[2] - Hh, ez = LM.orchid[1] - vz; g.col('#efe9dc').rm(0.6, 0).box(ex, ey - 14, ez + 30, 120, 14, 40).box(ex - 20, ey, ez, 80, 12, 34).box(ex + 30, ey + 12, ez - 6, 40, 8, 24); g.col('#9fd0c4').rm(0.1, 0.6, 0.5, 1).box(ex - 46, ey + 12, ez, 22, 9, 16); } }
    // 3. downtown: the cluster around the VEGA tower + a second one to the west; curtain-wall boxes that light up at night
    { const tw = (mx, mz, w, d, h, crown) => { const x = mx - vx, z = mz - vz; if (Math.hypot(x, z) < 70) return; gt.col('#ffffff').box(x, -Hh, z, w, h, d); if (crown) { gt.box(x, h - Hh, z, w * 0.62, h * 0.07, d * 0.62); g.col('#2a2e34').rm(0.5, 0.6).tube([[x, h * 1.07 - Hh, z], [x, h * 1.07 + 34 - Hh, z]], 1.2, 5, { cap1: true }); g.col('#ff2a1a').rm(0.4, 0, 6, 0).sph(x, h * 1.07 + 35 - Hh, z, 2.2, 2.2, 2.2, 6, 3); } else { g.col('#6a6e74').rm(0.8, 0.2).box(x + w * 0.15, h - Hh, z, w * 0.4, 5, d * 0.4); } };
      const rt = rng(4242); tw(LM.tower[0], LM.tower[1], 46, 46, LM.tower[2], true);
      for (let i = 0; i < 30; i++) { const a = rt() * 6.283, rr = 85 + rt() * 330, h = 60 + (150 * (1 - rr / 440) + 20) * (0.45 + rt() * 0.75); tw(LM.tower[0] + Math.cos(a) * rr, LM.tower[1] + Math.sin(a) * rr * 0.8, 30 + rt() * 22, 30 + rt() * 22, h, i % 7 === 0); }
      for (let i = 0; i < 9; i++) tw(-1900 + (rt() - 0.5) * 420, -500 + (rt() - 0.5) * 300, 34 + rt() * 14, 34 + rt() * 14, 55 + rt() * 90, false); }
    // 4. the port's gantry cranes and the pier's wheel
    { const cz = LM.port[1] + 180; for (let i = 0; i < 7; i++) { const x = LM.port[0] - 520 + i * 170 - vx, z = cz - vz + (i % 2) * 14, c = i % 3 === 1 ? '#3a6aa8' : '#c8482a'; if (Math.hypot(x, z) < 120) continue; g.col(c).rm(0.6, 0.3);
        for (const sx of [-14, 14]) for (const sz of [-10, 10]) g.box(x + sx, -Hh, z + sz, 2.4, 62, 2.4); g.box(x, 58 - Hh, z, 32, 4, 24).box(x, 62 - Hh, z + 34, 5, 4, 110).box(x, 66 - Hh, z - 6, 7, 16, 7); g.tube([[x, 82 - Hh, z - 6], [x, 66 - Hh, z + 86]], 0.5, 4, {}); }
      const px = LM.pier[0] - vx, pz = LM.pier[1] - vz, wy = 52 - Hh; g.col('#d8d4c8').rm(0.5, 0.4).push().tr(px, wy, pz).ry(0.5).ring(0, 0, 0, 44, 0.9, 28, 4, 'z'); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; g.tube([[0, 0, 0], [Math.cos(a) * 44, Math.sin(a) * 44, 0]], 0.3, 3, {}); g.col(['#ff5a4a', '#ffd23f', '#4dc3ff', '#7aff8a'][i % 4]).rm(0.4, 0, 5, 0.7).box(Math.cos(a) * 44, Math.sin(a) * 44 - 4, 0, 3.4, 3.4, 3.4).col('#d8d4c8').rm(0.5, 0.4, 0, 0); }
      g.box(-9, -52, 0, 2, 52, 2, { tx: 9 }).box(9, -52, 0, 2, 52, 2, { tx: -9 }).pop(); g.col('#8a7a62').rm(0.85, 0).box(px - 60, -Hh, pz, 320, 7, 26); }
    g.squash(R); gt.squash(R); if (g.i.length) far(this.mesh(g, 'paint')); if (gt.i.length) far(this.mesh(gt, 'glassLit'));
    // 5. the sprawl: low blocks all over the basin (one InstancedMesh, tinted per instance)
    { const N = o.blocks === undefined ? (this.q === 'low' ? 380 : 900) : o.blocks, ub = this._geoC.sprawlBox || (this._geoC.sprawlBox = (() => { const b = new Geo(); b.col('#ffffff').rm(0.9, 0, 0.05, 1).box(0, 0, 0, 1, 1, 1, { skip: 'b' }); return b.build(); })());
      const im = new T.InstancedMesh(ub, this.mat.paint, N), M = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(), C = new T.Color(), PAL = ['#d8cdb8', '#c9b9a2', '#e4dccb', '#b8a892', '#cfc3b3', '#a89a8a', '#d9b9a4', '#9fa7ad', '#c4c8c4']; let n = 0, guard = 0;
      while (n < N && guard++ < N * 30) { const a = r() * 6.283, d = inner + Math.pow(r(), 0.75) * (R * 1.9 - inner), x = Math.cos(a) * d, z = Math.sin(a) * d, mx = x + vx, mz = z + vz; if (sea(mx, mz) || mz < ridgeZ(mx) + 800) continue;
        const dt = Math.hypot(mx - LM.tower[0], mz - LM.tower[1]), tall = dt < 900 ? (1 - dt / 900) : 0, w = 16 + r() * 34, dp = 14 + r() * 30, h = 5 + r() * 9 + tall * tall * (20 + r() * 60) * (r() > 0.4 ? 1 : 0.2);
        const R0 = R * 0.75, s = d <= R0 ? 1 : (R0 + (R - R0) * (1 - Math.exp(-(d - R0) / (R * 1.5)))) / d; P.set(x * s, -Hh * s, z * s); Q.setFromAxisAngle(_UP || (_UP = new T.Vector3(0, 1, 0)), (r() > 0.85 ? r() : 0) * 0.5); S.set(w * s, h * s, dp * s); M.compose(P, Q, S); im.setMatrixAt(n, M);
        const c = lin(PAL[(r() * PAL.length) | 0]), v = 0.75 + r() * 0.35; C.setRGB(c[0] * v, c[1] * v, c[2] * v); im.setColorAt(n, C); n++; }
      im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.frustumCulled = false; far(im); }
    // 6. street palms on the near blocks (low viewpoints only) and the hillside sign
    if (Hh < 90 && o.palms !== false) { const list = []; for (let i = 0; i < (this.q === 'low' ? 36 : 80); i++) { const a = r() * 6.283, d = inner + 20 + r() * 520, x = Math.cos(a) * d, z = Math.sin(a) * d; if (sea(x + vx, z + vz)) continue; list.push({ name: 'palm', x, y: -Hh, z, h: r() * 6.28, opts: { lod: 1, seed: 1 + (i % 2) } }); }
      const sc = this.scatter(list); sc.traverse(m => { if (m.isMesh) { m.castShadow = false; m.userData.rlSkip = true; } }); bd.add(sc); own.push(sc); }
    { const sx = LM.sign[0] - vx, sz = ridgeZ(LM.sign[0]) + 120 - vz, sy = ridgeY(LM.sign[0]) * 0.86 - Hh, d = Math.hypot(sx, sz), R0 = R * 0.75, s = d <= R0 ? 1 : (R0 + (R - R0) * (1 - Math.exp(-(d - R0) / (R * 1.5)))) / d;
      if (d > 300) { const tx = this._texC.hillSign || (this._texC.hillSign = this.ctex(1024, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f4f2ea'; c.font = '900 112px "Bebas Neue", "Arial Narrow", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const tt = 'ORCHID HILLS'; let x = 40; const step = (w - 80) / tt.length; for (const ch of tt) { c.fillText(ch, x + step / 2, h / 2 + 6 + ((ch.charCodeAt(0) * 7) % 5 - 2)); x += step; } }, { clamp: true }));
        const sm = this._matC.hillSign || (this._matC.hillSign = (() => { const m = new T.MeshStandardMaterial({ map: tx, alphaTest: 0.5, roughness: 0.8, side: T.DoubleSide, emissive: new T.Color(0.05, 0.05, 0.05), emissiveMap: tx }); m.defines = { LK_AP: '' }; this._mats.push(m); return m; })());
        const pg = this._geoC.hillSign || (this._geoC.hillSign = (() => { const q = new T.PlaneGeometry(1, 1); this._geos.push(q); return q; })()), me = new T.Mesh(pg, sm); me.position.set(sx * s, (sy + 14) * s, sz * s); me.scale.set(230 * s, 27 * s, 1); me.rotation.y = Math.atan2(-sx, -sz); far(me); } }
    bd.userData.far = R * 1.02; bd.userData.from = [vx, vz]; bd.userData.height = Hh;
    bd.userData.dispose = () => { for (const sc of own) if (sc.userData.dispose) sc.userData.dispose(); bd.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.geometry !== K._geoC.hillSign) { const i = K._geos.indexOf(m.geometry); if (i >= 0) K._geos.splice(i, 1); m.geometry.dispose(); } }); if (bd.parent) bd.parent.remove(bd); };
    if (scene) scene.add(bd); return bd;
  };
  let _UP = null;

  window.HLAKit = HLAKit;
})();
