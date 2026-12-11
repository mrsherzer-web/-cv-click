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
       look.update(dt, camera)      once per frame by whoever owns H.interior (also the shadow follow + the say timer)
       look.follow(camera, focus?)  the shadow follow alone (update calls it); focus = a Vector3 to centre the map on
       look.set(preset, seconds)    ease to another preset (0 = cut). look.preset / look.to / look.k tell where it is
       look.shadow({ size, depth, height })   change the shadow range in place (on foot ~60, flying ~300)
       look.sweep()                 tag new materials of the scene for the aerial perspective NOW (update does it every
                                    0.25 s); call it after building, before renderer.compile(scene, camera)
       look.sunDir (Vector3, toward the light), look.sun (the DirectionalLight), look.hemi, look.fill, look.env, look.sky,
       look.lamp (0..1: how much the street lamps / windows are on), look.dispose()
   Looks are counted: renderer.shadowMap goes on with the first (never on low) and back with the last; the first look
   enables HReal's 'interior' preset when HReal is loaded and off, the last one puts the previous state back.

   HLAKit.backdrop(scene, { preset, from: 'east' | 'downtown' | 'hills' | 'port', height, radius = 2400 }) -> Object3D
       a far ring (hills + sign + observatory, the downtown cluster, sprawl, port cranes, the sea to the west) drawn for
       that viewpoint from the landmark table, with a ground plate of the basin when height > 12 m; it follows the active
       look by itself (lit windows at night, haze). obj.userData.dispose().

   SHADERS
   HLAKit.shader(p) -> ShaderMaterial    the only way an LA module makes one: appends tonemapping + encodings; an OPAQUE
       material also writes view depth into alpha (p.depthA: false = leave alpha, a number = that constant, e.g. 1 for a
       sky). p.fog: true adds the kit's aerial perspective: the shader must include the four three.js fog chunks
       (fog_pars_vertex, fog_vertex after a `vec4 mvPosition`, fog_pars_fragment, fog_fragment).
   HLAKit.U                              shared uniform objects for your own shaders: U.time, U.lamp, U.sunC, U.amb, U.wind
   HLAKit.casters(root)                  cast / receive flags for a subtree (the kit's props are flagged already)

   MATERIALS   HLAKit.mat.<name> (shared, lazy): asphalt, asphaltOld, concrete, concreteWash, kerb, stucco, brick,
       corrugated, rust, chainlink, glass, glassLit, tarp, plywood, wood, bark, sand, dirt, paint (the kit's vertex-colour
       PBR paint: attributes color + aRM = rough, metal, emissive, paint mask). HLAKit.material(name, { color, tile })
       makes a tinted / re-tiled copy. HLAKit.decalTex(name) / HLAKit.graffiti(name, w, h) -> Mesh: 'jackals', 'cobras',
       'sofa' (מלך הספה), 'vega', 'tag1'..'tag3'.

   PROPS   HLAKit.prop(name, opts) -> Object3D (origin on the ground, +z = its front); HLAKit.PROPS lists the names:
       palm (fan, 16-26 m; opts.h, seed), palmDate, jacaranda, hedge (len), lamp, signal, pole (wires: [dx, dz]), billboard
       (ad 0..7, lit), busStop, hydrant, dumpster, pallet, pallets, crate, crateMil, drum, drumX, barrier, cone, fence
       (len, h), container (color 0..5, len 6 | 12), scaffold (bays, levels), portaloo, tyres, wreck, carStack, foodTruck,
       stringLights (to: [dx, dy, dz], n), pod.
       prop('pod') -> { group, rings[4], setOpen(k), setDamage(k), setLit(on), size 2.4 } (group.userData.pod = the same)
   HLAKit.scatter(list, parent?) -> Group   list = [{ name, x, y, z, h, s, opts }]: one InstancedMesh per part of each
       distinct prop (+ variant), so 400 palms are 2 draw calls.
   HLAKit.neon(text, color, { size, back }) -> Mesh (emissive canvas sign, blooms; he + en text both work)

   VEHICLES   HLAKit.vehicle(kind, { color, seed, lights }) kinds HLAKit.VEHICLES = van, pickup, lowrider, suv, bike,
       sedan, truck -> the HModels.car rig interface: { kind, group, body, wheels[{ pivot, spin, mesh }] FL FR RL RR (bike:
       front, rear), dims { length, width, height, wheelBase, track, wheelRadius }, seats { driver, passenger, rearL, rearR,
       gunner (pickup, truck: feet on the bed), rider (bike) } = [x, y, z], parts { engine, tyreFL, tyreFR, tyreRL, tyreRR,
       gunner } (hit zones), setLights(on), setBrake(on), setSteer(-1..1) (wheel + front pivots), setDamage(0..1),
       setWreck(on) (the burnt shell), burn(fx, dt) (fire + smoke from the engine, call per frame), dispose() }.
       pickup / truck: rig.gun = { yaw, pitch } pivots and rig.muzzle. HLAKit.vehicleLOD(kind) -> { geometry, material }
       (one merged white-paint mesh for InstancedMesh traffic; instanceColor tints it).

   FX   const fx = HLAKit.fx(scene)   one per scene (a second call returns the same object); no call allocates
       fx.impact(mat, x, y, z, nx, ny, nz, scale = 1)      mat in HLAKit.MATS
       fx.burst(kind, x, y, z, { n, dir: [x, y, z], spread, speed, size, life, color, floor })   kinds HLAKit.KINDS
       fx.tracer(x0, y0, z0, x1, y1, z1, { color, speed = 320, width = 0.03 })
       fx.flash(x, y, z, { color, power = 1, life = 0.06 })   a pooled point light + a flash sprite
       fx.explosion(x, y, z, { r = 5, big, scorch })          scorch: true also leaves a ground decal under it
       fx.decal('hole' | 'scorch', x, y, z, nx, ny, nz, size, mat?)
       fx.clear(), fx.update(dt, camera), fx.dispose(); fx.count() -> { quads, decals, tracers, lights }
       Point lights: 4 high / 2 med / 0 low, made once, parked at intensity 0, never added / removed / hidden later.

   SUBTITLES   HLAKit.say(who, text, { name, radio, pa, bark, dur }) -> seconds it will show; HLAKit.sayClear();
       HLAKit.saying() -> the line on screen or null. who = a crew id or a key of HLAKit.CAST. It ticks itself through an
       H.mods entry (game dt: it stops with pause), class lk-sub in #lk-ui inside H.stage, band y 560-680 of 720.

   TEST HOOKS   HLAKit.T = { fast }; HLAKit.stats() -> { looks, texMB, tex, geos, mats }.

   DIFFERENCES FROM THE SPEC (what callers must know)
   - fx.decal takes an optional 9th argument `mat` (which bullet-hole sprite); fx.impact passes it for you.
   - fx.burst opts also take `floor` (y where shells / debris bounce once) and fx.explosion takes `scorch`.
   - look.update(dt, camera) also ticks nothing of fx: call fx.update(dt, camera) as the spec says.
   - The aerial perspective is a global shader-chunk patch (inert without the define LK_AP) + a sweep of the look's scene:
     built-in three.js materials get it automatically, ShaderMaterials only through HLAKit.shader({ fog: true }).
   - HLAKit.vehicle('bike') has two wheels: wheels[0] front, wheels[1] rear; parts.tyreFL / tyreRL are those two.
   - setSteer also turns the front wheel pivots (HModels.car only turns the steering wheel); setting pivot.rotation.y
     yourself afterwards still wins. */
(function () {
  'use strict';
  Object.assign(I18N.he, {
    lk_n_yoav: 'יואב', lk_n_hadar: 'הדר', lk_n_ido: 'עידו', lk_n_nehorai: 'נהוראי', lk_n_dolev: 'דולב', lk_n_gefen: 'גפן',
    lk_radio: 'קשר', lk_pa: 'כריזה',
    lk_ad0a: 'מיץ ירוק', lk_ad0b: '19 דולר לכוס. כי אתם שווים את זה.', lk_ad0c: 'GREEN GOD JUICE',
    lk_ad1a: 'התרסקתם?', lk_ad1b: 'עו״ד שמש ובניו · גם אם זו אשמתכם', lk_ad1c: '555-0199',
    lk_ad2a: 'אורכיד הילס', lk_ad2b: 'וילות על הרכס · החל מ-9 מיליון', lk_ad2c: 'ORCHID HILLS ESTATES',
    lk_ad3a: 'יוגה קרב-מגע', lk_ad3b: 'למצוא שלווה פנימית. באגרסיביות.', lk_ad3c: 'KRAV YOGA',
    lk_ad4a: '99.9 הוואדי', lk_ad4b: 'הרדיו היחיד שלא נתקע בפקק', lk_ad4c: 'THE WASH FM',
    lk_ad5a: '״זה לא בתסריט שלי״', lk_ad5b: 'סרט חדש מאת הבמאי · בקרוב', lk_ad5c: 'A DIRECTOR PICTURE',
    lk_ad6a: 'סביח טאקו', lk_ad6b: 'חציל. ביצה. טורטייה. אל תשאלו.', lk_ad6c: 'SABICH TACO',
    lk_ad7a: 'גלגל השמש', lk_ad7b: 'פסיפיק פיר · פתוח עד שנגמר החשמל', lk_ad7c: 'THE SUNWHEEL',
    lk_truck: 'סביח טאקו', lk_truck2: 'הכי טעים ממערב לירדן', lk_bus: 'קו 99 · מתישהו',
    lk_loo: 'שירותים', lk_pod: 'האורכידאה · רכוש פרטי',
  });
  Object.assign(I18N.en, {
    lk_n_yoav: 'Yoav', lk_n_hadar: 'Hadar', lk_n_ido: 'Ido', lk_n_nehorai: 'Nehorai', lk_n_dolev: 'Dolev', lk_n_gefen: 'Gefen',
    lk_radio: 'RADIO', lk_pa: 'PA',
    lk_ad0a: 'GREEN JUICE', lk_ad0b: '$19 a cup. Because you are worth it.', lk_ad0c: 'GREEN GOD JUICE',
    lk_ad1a: 'CRASHED?', lk_ad1b: 'Shemesh & Sons, attorneys · even if it was your fault', lk_ad1c: '555-0199',
    lk_ad2a: 'ORCHID HILLS', lk_ad2b: 'Ridge-top villas · from $9M', lk_ad2c: 'ORCHID HILLS ESTATES',
    lk_ad3a: 'KRAV YOGA', lk_ad3b: 'Find your inner calm. Aggressively.', lk_ad3c: 'KRAV YOGA',
    lk_ad4a: '99.9 THE WASH', lk_ad4b: 'The only station that is never stuck in traffic', lk_ad4c: 'THE WASH FM',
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
    dawn: { sunB: 80, sunE: 6, ltB: 80, ltE: 9, sunI: 1.5, sunC: '#ffb27c', fillI: 0.14, fillC: '#8fa6d0', hemiI: 0.78, hemiS: '#b4b8c6', hemiG: '#6e625c',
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
    golden: { sunB: 262, sunE: 12, ltB: 262, ltE: 12, sunI: 2.7, sunC: '#ffac62', fillI: 0.16, fillC: '#9aa6d8', hemiI: 0.42, hemiS: '#b9b4c4', hemiG: '#6e4e3a',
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
      uK: { value: new T.Vector4() }, uK2: { value: new T.Vector4(0.1, 0, 1, 0) }, uBake: { value: 0 }, tNoise: { value: noiseTex() } };
    Object.assign(SU, apU());
    { const v = [0, 0, 0]; dirOf(SUN.night[0], SUN.night[1], v); SU.uMoon.value.set(v[0], v[1], v[2]); if (opts.cityDir !== undefined) { dirOf(opts.cityDir, 0, v); SU.uCityDir.value.set(v[0], 0, v[2]).normalize(); } }
    let sky = null, glare = null, bakeScene = null, bakeU = null;
    const skyGeo = new T.IcosahedronGeometry(100, 3); this._geos.push(skyGeo);
    if (opts.sky !== false) {
      sky = L.sky = new T.Mesh(skyGeo, this.shader({ uniforms: SU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: T.BackSide, depthWrite: false, depthA: 1 }));
      sky.frustumCulled = false; sky.renderOrder = -1000; sky.name = 'lk-sky'; sky.userData.rlSkip = true; sky.matrixAutoUpdate = false; scene.add(sky);
      const gm = this.shader({ uniforms: { uC: { value: new T.Color() }, uA: { value: 0 }, uSize: { value: 100 } }, vertexShader: GLARE_VS, fragmentShader: GLARE_FS, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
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
        let rt = K._envs[L.preset]; if (!rt) rt = K._envs[L.preset] = bake();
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
      if (!(seconds > 0)) { A = B = p; L.preset = p.name; L.to = null; L.k = 1; envK = 1; blend(1); apply(); setEnv(); return L; }
      if (L.to === null && p.name === L.preset) return L;
      // start from where we are now
      const snap = { name: 'x', moon: (L.k < 0.5 ? A : B).moon, n: Object.assign({}, cur.n), c: {} }; for (const k in cur.c) snap.c[k] = cur.c[k].slice();
      A = snap; B = p; L.to = p.name; tT = 0; tDur = seconds; L.k = 0; envK = 0; return L;
    };
    L.update = function (dt, camera) {
      U.time.value += dt;
      if (L.to !== null) {
        tT += dt; L.k = clamp(tT / tDur, 0, 1); blend(L.k * L.k * (3 - 2 * L.k));
        const step = q === 'low' ? 0.5 : 0.25;
        if (L.k >= 1) { L.preset = L.to; L.to = null; A = B; envK = 1; apply(); setEnv(); }
        else if (L.k - envK >= step) { envK = L.k; apply(); setEnv(); }
      }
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

  window.HLAKit = HLAKit;
})();
