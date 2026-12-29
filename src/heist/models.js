/* HModels — procedural low-poly models for chapters 2 "THE BIG SCORE" and 3 "THE CREW".
 * three.js r128 is used as the global THREE, but only inside functions called after HModels.init().
 * Conventions: y up, metres. Cars face +z, their LEFT (driver) side is +x. People face +z (their left = +x).
 * Colours are authored in sRGB and converted to linear (renderer.outputEncoding = sRGBEncoding,
 * ACES tone mapping recommended). Pass { linearOutput: true } to init() to skip that conversion.
 * Geometry is cached and shared (never dispose it per instance); materials made per instance are noted below.
 *
 * API
 *  init(THREE, { envMap, linearOutput })   -> HModels. Call again for every new renderer (rebuilds shared materials).
 *  car(kind, { color, seed, lights })      -> car rig. kind: 'sports' | 'police' | 'sedan' | 'taxi' | 'van' | 'coupe' | 'lux'
 *    rig: { kind, group, body, wheels[{pivot, spin, mesh}], paint, meshes{paint,trim,glass,cabin,decal,lamps,glow}, shadow,
 *           dims{length,width,height,wheelBase,track,trackRear,wheelRadius}, door{x,z}, steeringWheel (lux, else null),
 *           seats{ driver, passenger, rearL, rearR } = [x, y, z] in car space (y = seat surface; 'sports' has no rear seats),
 *           setLights(on), setBrake(on), setReverse(on), setSiren(t|-1), setDamage(0..1), setColor(hex),
 *           setSteer(-1..1) (turns the modelled steering wheel; no-op without one), dispose() (own materials only) }
 *    'lux' = the crew's black four-door coupe (default colour 0x15161a): 5.0 x 1.9 x 1.41 m, clear tinted glass with a tan
 *    cabin (seated rigs are visible), dark 16-spoke wheels with red calipers on the wheel pivots, slim LED lamps.
 *  person(kind, { seed, masked })          -> person rig (one SkinnedMesh, 12 bones, 1 draw call + blob shadow)
 *    kind: 'hero' | 'hacker' | 'civ' | 'cop' | 'yoav' | 'hadar' | 'ido' (unknown -> 'civ')
 *    crew: 'yoav' white button-up, beard, curls, round glasses, grey slacks, brown belt; 'hadar' charcoal-green hoodie,
 *    gold chest logo, black knee cargo shorts; 'ido' sage tee with a black round chest emblem, navy-black jeans. All wear a
 *    black watch on the left wrist. { masked: true } -> heist kit: black tactical clothes, plate carrier with a light chest
 *    patch, balaclava, gloves, boots, team-ID tape in the member's accent colour (Hadar: ballistic helmet; Yoav keeps his
 *    glasses). Geometry is cached per (kind, masked).
 *    rig: { kind, group, mesh, bones, height, outfit, shadow, pose, crew (id|null), masked, accent (hex|null),
 *           bag (duffel holder on the right hand: hero visible; crew rigs have it hidden -> rig.bag.visible = true),
 *           seatHeight (= SEAT_SURF * height: in 'sit'/'drive' the buttocks rest this far above the rig origin, so seat a
 *           rig with group.position = seat - (0, seatHeight, 0), facing the car's +z), steer (-1..1, read by 'drive'),
 *           setPose(name, t, k) }
 *    poses (t = time in s; k = blend/amount, default 1):
 *      idle, walk, run (k = speed blend), type, cheer, fall (k = progress), hidden,
 *      sit      car passenger: thighs forward, feet on a low car's floor, hands on the thighs, looking around
 *      drive    seated, hands on a wheel at 10-and-2 (wheel centre 0.9 m above / 0.45 m ahead of the rig origin, the
 *               lux car's steering wheel is placed there); set rig.steer first to turn the hands with the wheel
 *      kneel    right knee down, left foot planted; hands work ~0.58 m ahead at ~0.82 m (where to mount a charge)
 *      point    right arm out forward-right at chest height (k scales the little bob)
 *      lean     leaning back against a car (its side ~0.3 m behind the heels; face away from it), arms folded
 *      highfive right arm raised high (k: 0 = rest .. 1 = fully up; animate k for the slap; rig.reach = {x,y,z} in rig space aims the hand)
 *      carry    walk cycle hauling a heavy bag in the right hand (k = speed blend; show rig.bag)
 *      cover    duck and cover: on both knees, folded over, hands on the back of the head
 *  cashStack({ single }), cashBag({ color })  (chapter 2)
 *  bomb()            -> Group: ~0.5 m yellow-ochre canister lying along x, origin on the ground; .update(t, rate) blinks the
 *                       red LED (rate > 1 = faster); .dispose() frees its LED materials
 *  thermalCharge()   -> Group: flat strapped block with keypad, display and red LED; origin = centre of its back face, faces
 *                       +z (mount on a surface whose outward normal is +z); .update(t, rate), .dispose()
 *  gasCylinders()    -> Group: 6 white/red gas cylinders on a 1.6 x 1.0 m pallet with a hazard placard, origin on the
 *                       ground; .cylinders = 6 meshes (origin at their base, fling them), .pallet, .rack, .sign
 *  billBundle()      -> { geometry, material } for InstancedMesh: one banded bundle 0.156 x 0.02 x 0.066 m, centred
 *                       (shared - do not dispose)
 *  CREW ['yoav','hadar','ido'], ACCENT {id: hex}, BONES (bone index map), SEAT_SURF, CHANNELS (lamp channels)
 *
 * ---- chapter 3, mission 4 "LOS ANGELES": THE CAST (the section between [LA-CAST-BEGIN] and [LA-CAST-END]) ----------------------
 *  person(kind, { seed, heavy, shield, tac })   ten kinds, HModels.LA_KINDS. Each rig is ONE SkinnedMesh on the standard 12 bones
 *  (1 draw call + the blob shadow), 1,700 .. 3,500 triangles, and takes every pose of HModels.POSES.
 *    'sunny'        Sunny Vega, Gefen's fixer (an ally): overalls rolled down and tied at the waist, tank top, bandana, tool belt
 *    'jackal'       denim / leather / canvas vest with the jackal's head on the back, a rust-orange bandana over the face or round the
 *                   head, a welding mask (up or down) or goggles, tattoos, boots. 8 looks on 5 builds.
 *                   { heavy: true } scrap-metal armour (2 looks); { shield: true } the welder with a padded shield arm (2 looks)
 *    'tooth'        the Jackals' boss: huge, sleeveless, a mohawk, a gold grill and chain
 *    'cobra'        black / neon-green tracksuit, bomber or hoodie, the snake half-mask with fangs, the snake on the back.
 *                   8 looks on 4 builds. { shield: true } riot kit (2 looks); { heavy: true } closed helmet and plates (1 look)
 *    'queen'        the Cobras' boss: an emerald silk suit, shades
 *    'gardener'     the club's security: black suit, purple pin, earpiece, shades (6 looks). { tac: true } black tactical kit and a
 *                   helmet (6 looks); { shield: true } (2 looks) and { heavy: true } (1 look) are tactical too
 *    'headGardener' bulky armour, a visor
 *    'guest'        the club's party crowd, 12 looks: even seeds are men (tuxedo, suit, dinner jacket, velvet), odd seeds are women
 *                   (dress, gown, jumpsuit, pantsuit)
 *    'staff'        the club's white stand-collar jacket with two rows of gold buttons, purple trim, white gloves (6 looks)
 *    'pilotC'       a Cobra pilot: flight suit, harness, a helmet with the visor down (2 looks)
 *  seed: any integer; it is folded into the kind's looks (HModels.LA_VARIANTS = { kind: count }), so the geometry cache holds at most
 *  one geometry per (kind, look, flags): 46 for the kinds + 16 with flags. Without a seed the looks are dealt in turn.
 *  LA rig = the person rig above (bag and laptop are null) plus: la (= kind), faction ('ally' | 'jackal' | 'cobra' | 'gardener' |
 *  'club', also HModels.LA_FACTION[kind]), variant, heavy, shielded, tac, accent (HModels.LA_ACCENT[kind]), blendPose(name, t, k, w,
 *  mask), aimPitch / aimYaw (read by the gun poses), and three hand props grown the first time they are READ (and visible from
 *  then on; set .visible yourself): rig.tray (left hand, kept level), rig.wrench (right hand), rig.shield (left forearm, kept
 *  upright, with a band in the rig's accent). The chapter's other lazy props (glass, cig, torch) work as on every rig.
 *  The crew in LA:
 *    person(id, { outfit: 'staff' })   yoav / hadar / ido / nehorai / dolev: the staff jacket under their own head (Dolev keeps his
 *                                      flip-flops; shoes: 'shoes' | 'bare' as before). rig.outfitLA = 'staff'
 *    person(id, { outfit: 'combat' })  the same five in their own day clothes under a plate carrier with their colour on the tape,
 *                                      belt, holster, knee pads, faces bare. rig.outfitLA = 'combat'
 *    person(id, { masked: true })      all six. The five are the heist kit as before (unchanged); Gefen (the HD scan of hd.js) keeps
 *                                      his hoodie and gets rigid attachments: rig.carrier (a plate carrier on the 'Spine01' joint)
 *                                      and rig.gaiter (over the nose, on the 'Head' joint)
 *    person('gefen', { outfit: 'combat' })  the carrier alone;  person('gefen', { outfit: 'staff' })  the fallback disguise: the
 *                                      club's white waistcoat with its buttons, pin, name tag and a clip-on bow tie OVER the hoodie
 *                                      (rig.waistcoat). rig.kitLA = 'combat' | 'staff', rig.setKitLA(on) shows / hides the kit
 *  LA poses (HModels.LA_POSES, also in POSES; every rig takes them, old kinds included):
 *    rifle        long gun in both hands. k 0 = low ready .. 1 = shouldered; rig.aimPitch (+ up) / rig.aimYaw (+ left)
 *    rifleCrouch  the same hold kneeling on the right knee;   reload  k 0 .. 1: left hand to the belt, a magazine up, back
 *    gunner       both hands on the spade grips of a mounted gun; k = recoil shake; aims with aimPitch / aimYaw
 *    roll         a forward roll in place, k 0 .. 1 (move the group);   vault  over a waist-high obstacle in place, k 0 .. 1
 *    stagger      a hit reaction, k = strength 0 .. 1.3 (decay it); rig.hitYaw = where the hit came from (0 front, + left, pi behind)
 *    dieBack, dieFront, dieRight, dieLeft, dieKnees   falls, k 0 .. 1 (about 0.7 s, leave it at 1); the blob shadow hides past 0.5
 *    handsUp (k 0 .. 1), cower (hunched, hands over the head; also an upper-body layer over 'run')
 *    pilot        in the helicopter's seat (seated like 'drive'): right hand on the cyclic, left on the collective, feet on the
 *                 pedals, all at HModels.HELI = { cyclic [x, y, z], collective [x, y, z], pedalY, pedalZ } in rig space (build the
 *                 cockpit's controls there); rig.stickX / stickY (-1 .. 1), rig.coll (0 .. 1), rig.pedal (-1 .. 1), rig.lookYaw
 *    tray (show rig.tray), guard (hands clasped, head scanning; k = alert), crossed (arms folded; k = a tapping foot),
 *    tinker (bent over a bench, show rig.wrench), earpiece (k 0 .. 1), shieldUp (behind a shield, the right hand aims past it),
 *    melee (an overhand swing with the right hand, k 0 .. 1: wind-up to 0.35, the hit at 0.55)
 *  HModels.laGlow(k) scales the neon of every LA rig at once (1 = as built).
 *  Differences from the spec (B2):
 *    - the LA kinds share ONE material, so a single rig cannot be tinted or faded; laGlow is global
 *    - heavy / shield / tac are read only on 'jackal', 'cobra' ('heavy', 'shield') and 'gardener' (all three) and ignored on every
 *      other kind; heavy wins over shield and tac; the flagged looks are fewer than the plain ones (see above)
 *    - { shield: true } changes the clothes only. The shield itself is the lazy prop rig.shield (for cutscenes): HGun brings its own
 *    - Gefen's 'staff' is the fallback the spec allows (attachments over the hoodie), and all his LA kits are rigid: they follow the
 *      chest joint, so in a deep slouch or a crouch the carrier's lower edge can stand off the belly or dip into it by a few cm
 *    - { outfit: 'combat' } and HModels.HELI / LA_FACTION / LA_VARIANTS / LA_ACCENT / LA_POSES / laGlow are additions
 *    - the Head Gardener is one mesh: there are no separate armour plates to shoot off
 *    - nothing of the older kinds or poses changed (checked: geometry checksums of 42 old kinds, bone checksums of 56 old poses) */
(function () {
  'use strict';

  let T = null, ENV = null, SRGB = true, GEN = 0; // GEN: bumped by every init() -> lazily built materials know they are stale
  const MAT = {}, GEO = {}, TEX = {};
  const CH = { HEAD: 0, TAIL: 1, REV: 2, SR1: 3, SB1: 4, SR2: 5, SB2: 6, AUX: 7 };

  // ---------------------------------------------------------------- small utils
  function rng(seed) {
    let s = (seed >>> 0) || 0x9e3779b9;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0; let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function C(hex) { const c = new T.Color(hex); if (SRGB) c.convertSRGBToLinear(); return c; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length) % arr.length]; }

  // geometry -> non-indexed with a flat vertex colour and optional float attributes
  function prep(geo, color, extra) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
    if (color !== undefined && color !== null) {
      const c = (color && color.isColor) ? color : C(color);
      const a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      g.setAttribute('color', new T.BufferAttribute(a, 3));
    }
    if (extra) for (const k in extra) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n).fill(extra[k]), 1));
    return g;
  }
  const _m = () => new T.Matrix4(), _e = () => new T.Euler(), _q = () => new T.Quaternion();
  // transform a geometry in place: p position, r euler [x,y,z], s scale (number or [x,y,z])
  function xf(g, p, r, s) {
    const m = _m(), q = _q();
    if (r) q.setFromEuler(_e().set(r[0] || 0, r[1] || 0, r[2] || 0));
    const sc = s === undefined ? [1, 1, 1] : (typeof s === 'number' ? [s, s, s] : s);
    m.compose(new T.Vector3(p ? p[0] : 0, p ? p[1] : 0, p ? p[2] : 0), q, new T.Vector3(sc[0], sc[1], sc[2]));
    g.applyMatrix4(m);
    return g;
  }
  // merge non-indexed geometries (position, normal, uv, color + any custom float attrs)
  function merge(list) {
    list = list.filter(Boolean);
    let total = 0, hasCol = false; const ex = {};
    list.forEach((g) => {
      total += g.attributes.position.count;
      if (g.attributes.color) hasCol = true;
      for (const k in g.attributes) if (!/^(position|normal|uv|color)$/.test(k)) ex[k] = g.attributes[k].itemSize;
    });
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2);
    const cl = hasCol ? new Float32Array(total * 3) : null, exa = {};
    for (const k in ex) exa[k] = new Float32Array(total * ex[k]);
    let o = 0;
    list.forEach((g) => {
      const n = g.attributes.position.count;
      pos.set(g.attributes.position.array.subarray(0, n * 3), o * 3);
      nor.set(g.attributes.normal.array.subarray(0, n * 3), o * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array.subarray(0, n * 2), o * 2);
      if (cl) { if (g.attributes.color) cl.set(g.attributes.color.array.subarray(0, n * 3), o * 3); else cl.fill(1, o * 3, (o + n) * 3); }
      for (const k in ex) if (g.attributes[k]) exa[k].set(g.attributes[k].array.subarray(0, n * ex[k]), o * ex[k]);
      o += n;
    });
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.BufferAttribute(nor, 3));
    out.setAttribute('uv', new T.BufferAttribute(uv, 2));
    if (cl) out.setAttribute('color', new T.BufferAttribute(cl, 3));
    for (const k in ex) out.setAttribute(k, new T.BufferAttribute(exa[k], ex[k]));
    out.computeBoundingSphere(); out.computeBoundingBox();
    return out;
  }
  // flat-shaded hexahedron from 8 corners [x,y,z]:
  // 0:(-x,-y,-z) 1:(+x,-y,-z) 2:(+x,+y,-z) 3:(-x,+y,-z) 4..7 same at +z.  skip: string of faces to omit (e.g. 'b' bottom)
  function hexa(c, color, skip, extra) {
    const F = { k: [0, 3, 2, 1], f: [4, 5, 6, 7], l: [0, 4, 7, 3], r: [1, 2, 6, 5], b: [0, 1, 5, 4], t: [3, 7, 6, 2] };
    const p = [];
    for (const key in F) {
      if (skip && skip.indexOf(key) >= 0) continue;
      const q = F[key];
      [q[0], q[1], q[2], q[0], q[2], q[3]].forEach((i) => p.push(c[i][0], c[i][1], c[i][2]));
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3));
    g.computeVertexNormals();
    return prep(g, color, extra);
  }
  // axis-aligned box helper (centre, size) -> prepped
  function box(cx, cy, cz, sx, sy, sz, color, skip, extra) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    return hexa([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], color, skip, extra);
  }
  function mirrorX(g) { // mirrored copy (fixes winding)
    const h = g.clone(); h.scale(-1, 1, 1);
    const p = h.attributes.position, n = h.attributes.normal, attrs = Object.keys(h.attributes);
    for (let i = 0; i < p.count; i += 3) { // swap vertex 1 and 2 of every triangle
      attrs.forEach((k) => {
        const a = h.attributes[k], s = a.itemSize, arr = a.array;
        for (let j = 0; j < s; j++) { const t = arr[(i + 1) * s + j]; arr[(i + 1) * s + j] = arr[(i + 2) * s + j]; arr[(i + 2) * s + j] = t; }
      });
    }
    n.needsUpdate = true;
    return h;
  }
  function both(g) { return [g, mirrorX(g)]; }

  // ---------------------------------------------------------------- loft surfaces
  // rows: array (along z) of arrays (around the right half, x >= 0, bottom-centre -> top-centre) of [x,y,z,Color]
  // returns non-indexed geometry for rows r0..r1 and cols c0..c1, mirrored to the left half when mirror !== false
  function loft(rows, r0, r1, c0, c1, mirror) {
    const nr = r1 - r0 + 1, nc = c1 - c0 + 1, half = nr * nc;
    const sides = mirror === false ? 1 : 2;
    const pos = new Float32Array(half * 3 * sides), col = new Float32Array(half * 3 * sides), idx = [];
    for (let s = 0; s < sides; s++) {
      const sx = s === 0 ? 1 : -1, base = s * half;
      for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) {
        const p = rows[r0 + i][c0 + j], k = (base + i * nc + j) * 3;
        pos[k] = p[0] * sx; pos[k + 1] = p[1]; pos[k + 2] = p[2];
        col[k] = p[3].r; col[k + 1] = p[3].g; col[k + 2] = p[3].b;
      }
      for (let i = 0; i < nr - 1; i++) for (let j = 0; j < nc - 1; j++) {
        const a = base + i * nc + j, b = a + 1, c = a + nc + 1, d = a + nc;
        if (s === 0) idx.push(a, b, c, a, c, d); else idx.push(a, d, c, a, c, b);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const n = g.attributes.normal; // keep the centre seam smooth
    for (let i = 0; i < n.count; i++) if (Math.abs(pos[i * 3]) < 1e-4) { n.setX(i, 0); const l = Math.hypot(n.getY(i), n.getZ(i)) || 1; n.setY(i, n.getY(i) / l); n.setZ(i, n.getZ(i) / l); }
    return prep(g);
  }
  // planar cap across one loft row (both halves); dir -1 faces -z, +1 faces +z
  function cap(row, dir, color) {
    const pts = row.map((p) => new T.Vector2(p[0], p[1]));
    const left = row.slice(1, row.length - 1).reverse().map((p) => new T.Vector2(-p[0], p[1]));
    const contour = pts.concat(left);
    const clean = []; contour.forEach((v) => { const l = clean[clean.length - 1]; if (!l || l.distanceTo(v) > 1e-4) clean.push(v); });
    if (clean.length > 2 && clean[0].distanceTo(clean[clean.length - 1]) < 1e-4) clean.pop();
    const tris = T.ShapeUtils.triangulateShape(clean, []);
    const z = row[0][2], p = [];
    tris.forEach((t) => {
      const o = dir > 0 ? [t[0], t[1], t[2]] : [t[0], t[2], t[1]];
      o.forEach((i) => p.push(clean[i].x, clean[i].y, z));
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3));
    g.computeVertexNormals();
    // make sure it faces the requested way
    if (g.attributes.normal.count && g.attributes.normal.getZ(0) * dir < 0) flip(g);
    return prep(g, color);
  }
  function flip(g) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let j = 0; j < 3; j++) { const t = p[i + 3 + j]; p[i + 3 + j] = p[i + 6 + j]; p[i + 6 + j] = t; } g.computeVertexNormals(); return g; }

  // ---------------------------------------------------------------- textures
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function texFrom(cv, srgb) {
    const t = new T.CanvasTexture(cv);
    if (srgb !== false && SRGB) t.encoding = T.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }
  // decal atlas: POLICE door text, plates, TAXI, checker strip, unit number
  const ATLAS = { police: [0, 0, 512, 128], plateHero: [0, 128, 128, 192], plate: [128, 128, 256, 192], taxi: [256, 128, 384, 192], checker: [0, 192, 512, 224], unit: [384, 128, 512, 192], badge: [0, 224, 512, 256] };
  function buildAtlas() {
    const cv = canvas(512, 256), g = cv.getContext('2d');
    g.clearRect(0, 0, 512, 256);
    // POLICE door decal: gold star shield + bold black lettering
    g.save();
    g.fillStyle = '#d8b04a'; g.strokeStyle = '#3a2a08'; g.lineWidth = 3;
    const sx = 64, sy = 64;
    g.beginPath();
    for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + i * Math.PI / 7, r = i % 2 ? 26 : 50; g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); }
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#1b2a5a'; g.beginPath(); g.arc(sx, sy, 17, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#d8b04a'; g.font = 'bold 15px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MPD', sx, sy + 1);
    g.fillStyle = '#0b0b10'; g.font = '900 78px "Arial Black", Impact, Arial, sans-serif'; g.textAlign = 'left';
    g.fillText('POLICE', 128, 60);
    g.font = 'bold 22px Arial, sans-serif'; g.fillText('TO PROTECT AND SERVE', 132, 112);
    g.restore();
    // plates
    function plate(x, txt, top) {
      g.save();
      g.fillStyle = '#f4f1e6'; g.fillRect(x + 2, 130, 124, 60);
      g.strokeStyle = '#1f2f6b'; g.lineWidth = 4; g.strokeRect(x + 4, 132, 120, 56);
      g.fillStyle = '#ff7a3d'; g.beginPath(); g.arc(x + 64, 162, 9, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1f6b3a'; g.font = 'bold 11px Arial'; g.textAlign = 'center'; g.fillText(top, x + 64, 145);
      g.fillStyle = '#16245e'; g.font = 'bold 25px "Arial Narrow", Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText(txt, x + 64, 170);
      g.restore();
    }
    plate(0, 'BIG$CORE', 'SUNSHINE STATE');
    plate(128, 'VCE 285', 'SUNSHINE STATE');
    // TAXI sign
    g.save();
    g.fillStyle = '#111'; g.fillRect(260, 134, 120, 52);
    g.fillStyle = '#ffd23f'; g.font = '900 40px "Arial Black", Impact, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TAXI', 320, 162);
    g.restore();
    // unit number for the police roof/trunk
    g.save(); g.fillStyle = '#0b0b10'; g.font = '900 54px "Arial Black", Impact, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('27', 448, 162); g.restore();
    // checker strip
    for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#f3efe2'; g.fillRect(i * 16, 192 + j * 16, 16, 16); }
    // badge strip: small chrome-like "TR" style tail script (no brand) -> just a thin chrome bar with a red dot
    g.fillStyle = '#c9ccd2'; g.fillRect(0, 236, 512, 6); g.fillStyle = '#c8102e'; g.beginPath(); g.arc(256, 239, 6, 0, Math.PI * 2); g.fill();
    const t = texFrom(cv);
    t.minFilter = T.LinearMipmapLinearFilter;
    return t;
  }
  // map a quad's uvs to an atlas rect (rect in pixel coords, origin top-left)
  function atlasUV(g, key, flipU) {
    const r = ATLAS[key], uv = g.attributes.uv, u0 = r[0] / 512, u1 = r[2] / 512, v0 = 1 - r[3] / 256, v1 = 1 - r[1] / 256;
    for (let i = 0; i < uv.count; i++) {
      let u = uv.getX(i); if (flipU) u = 1 - u;
      uv.setXY(i, lerp(u0, u1, u), lerp(v0, v1, uv.getY(i)));
    }
    return g;
  }
  // a decal quad: centre, size (w,h), facing axis ('x','-x','z','-z','y'), atlas key
  function decal(cx, cy, cz, w, h, face, key) {
    const g = new T.PlaneGeometry(w, h);
    let flipU = false;
    if (face === 'x') g.rotateY(Math.PI / 2);
    else if (face === '-x') g.rotateY(-Math.PI / 2);
    else if (face === '-z') g.rotateY(Math.PI);
    else if (face === 'y') g.rotateX(-Math.PI / 2);
    g.translate(cx, cy, cz);
    return atlasUV(prep(g), key, flipU);
  }
  // soft contact shadow (rounded rect)
  function buildShadowTex() {
    const cv = canvas(128, 128), g = cv.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 6, 64, 64, 64);
    grd.addColorStop(0, 'rgba(0,0,0,0.85)'); grd.addColorStop(0.55, 'rgba(0,0,0,0.6)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    return texFrom(cv, false);
  }
  function blobShadow(w, l, opacity) {
    const m = new T.Mesh(GEO.shadowPlane, MAT.shadow);
    m.scale.set(w, l, 1); m.position.y = 0.012; m.renderOrder = -1;
    m.name = 'shadow';
    if (opacity !== undefined && opacity !== 1) {
      const k = 'shadow' + opacity;
      if (!MAT[k]) { MAT[k] = MAT.shadow.clone(); MAT[k].opacity = opacity * MAT.shadow.opacity; }
      m.material = MAT[k];
    }
    return m;
  }

  // ---------------------------------------------------------------- shaders: lamp lenses + additive glows
  const LAMP_VS = [
    'attribute float chan;',
    'uniform float inten[8];',
    'varying vec3 vC;',
    '#include <fog_pars_vertex>',
    'void main(){',
    '  int ci = int(chan + 0.5); float k = 0.0;',
    '  for (int i = 0; i < 8; i++) { if (i == ci) k = inten[i]; }',
    '  vec3 c = color;',
    '  float lit = clamp(k, 0.0, 1.0);',
    '  vec3 n = normalize(normalMatrix * normal);',
    '  float shade = 0.55 + 0.45 * abs(n.z);',
    '  vC = c * (0.2 * shade + 0.95 * lit) + mix(c, vec3(1.0), 0.55) * max(k - 1.0, 0.0) * 0.9;',
    '  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
    '  gl_Position = projectionMatrix * mvPosition;',
    '  #include <fog_vertex>',
    '}'].join('\n');
  const LAMP_FS = [
    'varying vec3 vC;',
    '#include <fog_pars_fragment>',
    'void main(){',
    '  gl_FragColor = vec4(vC, 1.0);',
    '  #include <fog_fragment>',
    '  #include <encodings_fragment>',
    '}'].join('\n');
  const GLOW_VS = [
    'attribute vec2 corner; attribute float gsize; attribute vec3 gcolor; attribute float chan; attribute vec3 gdir;',
    'uniform float inten[8]; uniform float gscale;',
    'varying vec3 vCol; varying vec2 vUv;',
    '#include <fog_pars_vertex>',
    'void main(){',
    '  int ci = int(chan + 0.5); float k = 0.0;',
    '  for (int i = 0; i < 8; i++) { if (i == ci) k = inten[i]; }',
    '  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
    '  vec3 vd = normalize(-mvPosition.xyz);',
    '  float facing = 1.0;',
    '  if (dot(gdir, gdir) > 0.01) { vec3 nd = normalize(normalMatrix * gdir); facing = smoothstep(-0.15, 0.55, dot(nd, vd)); }',
    '  float on = k > 0.003 ? 1.0 : 0.0;',
    '  float s = gsize * gscale * on * (0.45 + 0.55 * min(k, 1.0) + 0.25 * max(k - 1.0, 0.0)) * (0.35 + 0.65 * facing);',
    '  mvPosition.xyz += vd * 0.1;',
    '  mvPosition.xy += corner * s;',
    '  gl_Position = projectionMatrix * mvPosition;',
    '  vCol = gcolor * min(k, 1.6) * facing; vUv = corner;',
    '  #include <fog_vertex>',
    '}'].join('\n');
  const GLOW_FS = [
    'varying vec3 vCol; varying vec2 vUv;',
    '#include <fog_pars_fragment>',
    'void main(){',
    '  float d = length(vUv); if (d >= 1.0) discard;',
    '  float halo = pow(1.0 - d, 2.8) * 0.6;',
    '  float core = pow(max(0.0, 1.0 - d * 3.4), 2.0);',
    '  vec3 c = vCol * (halo + core * 1.1) + vec3(core) * 0.3 * min(length(vCol), 1.0);',
    '  #ifdef USE_FOG',
    '    #ifdef FOG_EXP2',
    '      float ff = 1.0 - exp(-fogDensity * fogDensity * fogDepth * fogDepth);',
    '    #else',
    '      float ff = smoothstep(fogNear, fogFar, fogDepth);',
    '    #endif',
    '    c *= 1.0 - ff * 0.85;',
    '  #endif',
    '  gl_FragColor = vec4(c, 1.0);',
    '  #include <encodings_fragment>',
    '}'].join('\n');
  function lampMaterial() {
    return new T.ShaderMaterial({
      uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { inten: { value: [0, 0, 0, 0, 0, 0, 0, 0] } }]),
      vertexShader: LAMP_VS, fragmentShader: LAMP_FS, vertexColors: true, fog: true,
    });
  }
  function glowMaterial() {
    return new T.ShaderMaterial({
      uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { inten: { value: [0, 0, 0, 0, 0, 0, 0, 0] }, gscale: { value: 1 } }]),
      vertexShader: GLOW_VS, fragmentShader: GLOW_FS, transparent: true, depthWrite: false,
      blending: T.AdditiveBlending, fog: true, toneMapped: false,
    });
  }
  // glows: [{p:[x,y,z], c:hex, s:size, ch:channel, d:[dx,dy,dz] or null}]
  function glowGeo(list) {
    const n = list.length, P = new Float32Array(n * 12), K = new Float32Array(n * 8), S = new Float32Array(n * 4),
      Cc = new Float32Array(n * 12), H = new Float32Array(n * 4), D = new Float32Array(n * 12), I = [];
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    let maxS = 0;
    list.forEach((gl, i) => {
      const c = C(gl.c), d = gl.d || [0, 0, 0];
      maxS = Math.max(maxS, gl.s);
      for (let v = 0; v < 4; v++) {
        const o = i * 4 + v;
        P.set(gl.p, o * 3); K.set(corners[v], o * 2); S[o] = gl.s; Cc.set([c.r, c.g, c.b], o * 3); H[o] = gl.ch; D.set(d, o * 3);
      }
      I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('corner', new T.BufferAttribute(K, 2));
    g.setAttribute('gsize', new T.BufferAttribute(S, 1));
    g.setAttribute('gcolor', new T.BufferAttribute(Cc, 3));
    g.setAttribute('chan', new T.BufferAttribute(H, 1));
    g.setAttribute('gdir', new T.BufferAttribute(D, 3));
    g.setIndex(I);
    g.computeBoundingSphere();
    g.boundingSphere.radius += maxS * 1.5;
    return g;
  }

  // ================================================================= init
  function init(THREE, opts) {
    T = THREE; opts = opts || {};
    ENV = opts.envMap || null; SRGB = !opts.linearOutput;
    if (!TEX.atlas) { TEX.atlas = buildAtlas(); TEX.shadow = buildShadowTex(); }
    const envI = ENV ? 1 : 0;
    MAT.trim = lumSplit(new T.MeshStandardMaterial({ vertexColors: true, metalness: ENV ? 0.6 : 0.2, roughness: 0.3, envMap: ENV, envMapIntensity: 1 }), 0.5, 0.0);
    MAT.glass = new T.MeshStandardMaterial({ color: C(ENV ? 0x0c111c : 0x1a2233), metalness: ENV ? 0.9 : 0.3, roughness: 0.05, envMap: ENV, envMapIntensity: 1.5 });
    MAT.wheel = lumSplit(new T.MeshStandardMaterial({ vertexColors: true, metalness: ENV ? 0.75 : 0.3, roughness: 0.28, envMap: ENV, envMapIntensity: 1.2 }), 0.82, 0.0);
    MAT.decal = new T.MeshStandardMaterial({ map: TEX.atlas, transparent: true, alphaTest: 0.3, roughness: 0.45, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, envMap: ENV, envMapIntensity: 0.4 * envI });
    MAT.shadow = new T.MeshBasicMaterial({ color: 0x000000, map: TEX.shadow, transparent: true, depthWrite: false, opacity: 0.8 });
    MAT.person = new T.MeshStandardMaterial({ vertexColors: true, skinning: true, roughness: 0.72, metalness: 0.0, envMap: ENV, envMapIntensity: 0.35 });
    MAT.bag = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15, envMap: ENV, envMapIntensity: 0.6 });
    // chapter 3: see-through tinted glass (the crew is visible inside the lux car), cabin trim, props
    MAT.glassClear = new T.MeshStandardMaterial({ color: C(0x0b0e14), metalness: ENV ? 0.55 : 0.2, roughness: 0.04, envMap: ENV, envMapIntensity: 1.5, transparent: true, opacity: 0.56, depthWrite: false });
    MAT.cabin = new T.MeshStandardMaterial({ color: C(0x9a9a9a), vertexColors: true, roughness: 0.7, metalness: 0.05, envMap: ENV, envMapIntensity: 0.25 }); // shaded by the roof
    MAT.prop = lumSplit(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: ENV ? 0.35 : 0.15, envMap: ENV, envMapIntensity: 0.6 }), 0.8, 0.0);
    MAT.wood = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.0 });
    GEN++;
    GEO.shadowPlane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    HModels.ready = true;
    return HModels;
  }
  // dark vertex colours (tyres, rubber, black plastic) get their own roughness/metalness -> one draw call, two looks
  function lumSplit(mat, darkRough, darkMetal) {
    mat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <metalnessmap_fragment>', [
        '#include <metalnessmap_fragment>',
        '#ifdef USE_COLOR',
        '  float lumV = dot(vColor.rgb, vec3(0.3333));',
        '  float darkK = 1.0 - smoothstep(0.006, 0.02, lumV);',
        '  roughnessFactor = mix(roughnessFactor, ' + darkRough.toFixed(3) + ', darkK);',
        '  metalnessFactor = mix(metalnessFactor, ' + darkMetal.toFixed(3) + ', darkK);',
        '#endif'].join('\n'));
    };
    mat.customProgramCacheKey = () => 'lumsplit' + darkRough + '_' + darkMetal;
    return mat;
  }
  function paintMaterial(hex, hero) {
    const base = {
      color: C(hex), vertexColors: true, envMap: ENV,
      metalness: ENV ? (hero ? 0.3 : 0.25) : 0.1, roughness: ENV ? (hero ? 0.3 : 0.36) : 0.45, envMapIntensity: 0.9,
    };
    if (hero && T.MeshPhysicalMaterial) {
      const m = new T.MeshPhysicalMaterial(Object.assign(base, { clearcoat: 1, clearcoatRoughness: 0.06 }));
      return m;
    }
    return new T.MeshStandardMaterial(base);
  }

  // ================================================================= wheels
  // one merged mesh per wheel; outer face at +x (right-side wheels are mirrored with scale.x = -1)
  function wheelGeo(r, w, style) {
    const key = 'wheel_' + r.toFixed(3) + '_' + w.toFixed(3) + '_' + style;
    if (GEO[key]) return GEO[key];
    if (style === 'lux') return (GEO[key] = luxWheelGeo(r, w));
    const rr = r * (style === 'sport' ? 0.7 : 0.62), hw = w / 2, parts = [];
    const prof = [[rr, hw], [r - 0.03, hw], [r, hw - 0.04], [r, -hw + 0.04], [r - 0.03, -hw], [rr, -hw]].map((p) => new T.Vector2(p[0], p[1]));
    const tire = new T.LatheGeometry(prof, 12);
    tire.rotateZ(-Math.PI / 2);
    parts.push(prep(tire, 0x09090a));
    const silver = style === 'steel' ? 0x9aa0a8 : style === 'police' ? 0x1b1c20 : 0xd5d8de;
    const dish = new T.CircleGeometry(rr * 0.98, 12); dish.rotateY(Math.PI / 2); dish.translate(hw - 0.045, 0, 0);
    parts.push(prep(dish, style === 'sport' ? 0x101114 : 0x2a2c31));
    const lip = new T.RingGeometry(rr * 0.86, rr, 12, 1); lip.rotateY(Math.PI / 2); lip.translate(hw - 0.012, 0, 0);
    parts.push(prep(lip, style === 'police' ? 0x8e939b : silver));
    const nSp = style === 'steel' ? 0 : 5;
    for (let i = 0; i < nSp; i++) {
      const a = i * Math.PI * 2 / nSp, x0 = hw - 0.045, x1 = hw - 0.016;
      const r0 = 0.05, r1 = rr * 0.9, w0 = 0.032, w1 = style === 'sport' ? 0.022 : 0.028;
      const P = (x, rad, t) => [x, Math.cos(a) * rad + Math.sin(a) * t, Math.sin(a) * rad - Math.cos(a) * t];
      // corners: -x/+x = inner/outer face ; -y/+y spans the tangential width ; -z/+z = hub / rim end
      parts.push(hexa([P(x0, r0, -w0), P(x1, r0, -w0), P(x1, r0, w0), P(x0, r0, w0), P(x0, r1, -w1), P(x1, r1, -w1), P(x1, r1, w1), P(x0, r1, w1)].map((c) => c), silver, 'lk'));
    }
    if (style === 'steel') { // steel wheel: hubcap disc with slots
      const hc = new T.CylinderGeometry(rr * 0.7, rr * 0.78, 0.03, 12, 1); hc.rotateZ(-Math.PI / 2); hc.translate(hw - 0.03, 0, 0);
      parts.push(prep(hc, silver));
    }
    const hub = new T.CylinderGeometry(0.055, 0.07, 0.04, 6, 1); hub.rotateZ(-Math.PI / 2); hub.translate(hw - 0.012, 0, 0);
    parts.push(prep(hub, style === 'police' ? 0x9aa0a8 : silver));
    const g = merge(parts);
    GEO[key] = g;
    return g;
  }

  // big low-profile rim: 16 slim gunmetal spokes in front of a brake disc (the red caliper is a separate,
  // non-spinning mesh on the pivot, see caliperGeo). Outer face at +x like wheelGeo.
  function luxWheelGeo(r, w) {
    const rr = r * 0.75, hw = w / 2, parts = [];
    const prof = [[rr, hw - 0.006], [r - 0.028, hw], [r, hw - 0.035], [r, -hw + 0.035], [r - 0.028, -hw], [rr, -hw + 0.006]].map((p) => new T.Vector2(p[0], p[1]));
    const tire = new T.LatheGeometry(prof, 14); tire.rotateZ(-Math.PI / 2);
    parts.push(prep(tire, 0x09090a));
    // barrel (dark, so the gap between rim and disc never shows daylight), deep dish, disc
    parts.push(cyl(rr * 0.985, rr * 0.985, w - 0.02, 14, 'x', 0, 0, 0, 0x15161a, true));
    const dish = new T.CircleGeometry(rr * 0.97, 14); dish.rotateY(Math.PI / 2); dish.translate(-hw + 0.03, 0, 0);
    parts.push(prep(dish, 0x0b0b0d));
    const disc = new T.RingGeometry(0.07, rr * 0.8, 16, 1); disc.rotateY(Math.PI / 2); disc.translate(hw - 0.115, 0, 0);
    parts.push(prep(disc, 0x6d7076));
    const hat = new T.CircleGeometry(0.075, 10); hat.rotateY(Math.PI / 2); hat.translate(hw - 0.113, 0, 0);
    parts.push(prep(hat, 0x2a2c30));
    // polished lip + dark gunmetal spokes
    const lip = new T.RingGeometry(rr * 0.9, rr * 1.0, 16, 1); lip.rotateY(Math.PI / 2); lip.translate(hw - 0.006, 0, 0);
    parts.push(prep(lip, 0xb4b8bf));
    const nSp = 16, gun = 0x3a3d43;
    for (let i = 0; i < nSp; i++) {
      const a = (i + 0.5) * Math.PI * 2 / nSp, x0 = hw - 0.05, x1 = hw - 0.02, xh = hw - 0.012;
      const r0 = 0.062, r1 = rr * 0.93, w0 = 0.013, w1 = 0.0085;
      const P = (x, rad, t) => [x, Math.cos(a) * rad + Math.sin(a) * t, Math.sin(a) * rad - Math.cos(a) * t];
      // concave: the hub end sits proud (xh), the rim end is set back (x1)
      parts.push(hexa([P(x0 + 0.02, r0, -w0), P(xh, r0, -w0), P(xh, r0, w0), P(x0 + 0.02, r0, w0),
        P(x0, r1, -w1), P(x1, r1, -w1), P(x1, r1, w1), P(x0, r1, w1)], gun, 'lk'));
    }
    const hub = cyl(0.068, 0.075, 0.03, 10, 'x', hw - 0.018, 0, 0, 0x2c2f34);
    parts.push(hub);
    const capC = new T.CircleGeometry(0.03, 10); capC.rotateY(Math.PI / 2); capC.translate(hw - 0.002, 0, 0);
    parts.push(prep(capC, 0xc9ccd2));
    for (let i = 0; i < 5; i++) { // lug nuts
      const a = i * Math.PI * 2 / 5;
      parts.push(cyl(0.009, 0.009, 0.012, 6, 'x', hw - 0.004, Math.cos(a) * 0.048, Math.sin(a) * 0.048, 0x8d9097));
    }
    return merge(parts);
  }
  function caliperGeo(r, w, color) {
    const key = 'caliper_' + r.toFixed(3) + '_' + w.toFixed(3) + '_' + color;
    if (GEO[key]) return GEO[key];
    const rr = r * 0.75, hw = w / 2, parts = [];
    // a fat arc hugging the top-rear of the disc, behind the spokes
    const a0 = Math.PI * 0.58, a1 = Math.PI * 0.86, n = 4, ri = rr * 0.6, ro = rr * 0.86, xa = hw - 0.105, xb = hw - 0.058;
    for (let i = 0; i < n; i++) {
      const p = (a, rad, x) => [x, Math.sin(a) * rad, Math.cos(a) * rad];
      const u = lerp(a0, a1, i / n), v = lerp(a0, a1, (i + 1) / n);
      // (x, radial, -angle) is right-handed, so the corner set at the larger angle comes first
      parts.push(hexa([p(v, ri, xa), p(v, ri, xb), p(v, ro, xb), p(v, ro, xa), p(u, ri, xa), p(u, ri, xb), p(u, ro, xb), p(u, ro, xa)], color));
    }
    const g = merge(parts);
    GEO[key] = g; return g;
  }
  // steering wheel: rim (torus in the local xy plane), hub and three spokes; the axis is local +z
  function steeringGeo(R) {
    const key = 'steer_' + R.toFixed(3);
    if (GEO[key]) return GEO[key];
    const parts = [], black = 0x141416, metal = 0x8c9096;
    const rim = new T.TorusGeometry(R, 0.017, 5, 18); parts.push(prep(rim, black));
    parts.push(cyl(0.055, 0.06, 0.05, 10, 'z', 0, 0, 0.01, black));
    parts.push(box(0, 0, -0.018, 0.04, 0.03, 0.006, metal));
    [[-1, 0], [1, 0], [0, -1]].forEach((d) => {
      const L = R - 0.05, cx = d[0] * (0.05 + L / 2), cy = d[1] * (0.05 + L / 2);
      parts.push(box(cx, cy, 0.006, d[0] ? L : 0.035, d[1] ? L : 0.022, 0.014, 0x1c1d20));
    });
    parts.push(cyl(0.025, 0.03, 0.3, 8, 'z', 0, 0, 0.17, 0x0f0f11)); // column into the dash
    const g = merge(parts); GEO[key] = g; return g;
  }

  // ================================================================= car body (lofted)
  // spec.st: rows rear->front [z, yb, hw, ysh, ytop]; spec.cab: rows rear->front [z, yBelt, hwBelt, hwRoof, yRoof]
  function stAt(st, z) {
    if (z <= st[0][0]) return st[0].slice(1);
    for (let i = 1; i < st.length; i++) if (z <= st[i][0]) {
      const a = st[i - 1], b = st[i], t = (z - a[0]) / (b[0] - a[0] || 1);
      return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t), lerp(a[4], b[4], t)];
    }
    return st[st.length - 1].slice(1);
  }
  function hwAt(spec, z) { return stAt(spec.st, z)[1]; }
  // y of the upper body surface at (z, x)
  function topY(spec, z, x) {
    const s = stAt(spec.st, z), hw = s[1], ysh = s[2], ytop = s[3];
    const pts = [[0, ytop], [hw * 0.8, ysh + (ytop - ysh) * 0.82], [hw - 0.03, ysh], [hw, ysh - 0.05]];
    x = Math.abs(x);
    for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); }
    return ysh - 0.05;
  }
  function bodyRows(spec) {
    const R = spec.archR, yc = spec.wr, list = [];
    spec.st.forEach((s) => list.push({ z: s[0], o: 0.5 }));
    spec.axles.forEach((za) => {
      list.push({ z: za - R, o: 0, ya: -1 }, { z: za - R, o: 1, ya: yc });
      list.push({ z: za + R, o: 0, ya: yc }, { z: za + R, o: 1, ya: -1 });
      for (let k = 1; k < 4; k++) { const a = Math.PI - k * Math.PI / 4; list.push({ z: za + R * Math.cos(a), o: 0.5, ya: yc + R * Math.sin(a) }); }
    });
    (spec.splits || []).forEach((z) => { list.push({ z: z, o: 0.2, cz: z - 1e-3 }, { z: z, o: 0.8, cz: z + 1e-3 }); });
    list.sort((a, b) => (a.z - b.z) || (a.o - b.o));
    // drop key stations that fall inside an arch (the arch samples define the shape there)
    const rows = [];
    const dark = C(0x060608), white = new T.Color(1, 1, 1);
    const colAt = (z, part) => { const h = spec.colorFn ? spec.colorFn(z, part) : null; return h === null || h === undefined ? white : C(h); };
    list.forEach((it) => {
      const z = it.z, s = stAt(spec.st, z), yb = s[0], hw = s[1], ysh = s[2], ytop = s[3];
      let ya = it.ya;
      if (ya === undefined) { // generic row: inside an arch?
        ya = -1;
        spec.axles.forEach((za) => { const d = Math.abs(z - za); if (d < R - 1e-4) ya = yc + Math.sqrt(R * R - d * d); });
      }
      const inArch = ya > 0;
      const y1 = inArch ? Math.min(ya, ysh - 0.05) : yb;
      const hwIn = Math.max(0.25, hw - 0.34), lip = inArch ? hw - 0.005 : hw - 0.055;
      const cz = it.cz !== undefined ? it.cz : z, cs = colAt(cz, 'side'), ct = colAt(cz, 'top');
      // side heights are pinned to the nominal (non-arch) profile so the panels stay smooth around the arches
      const nSpan = ysh - yb;
      const yRock = Math.max(yb + Math.min(0.09, nSpan * 0.28), y1 + 0.008);
      const yMid = Math.min(Math.max(yb + nSpan * 0.72, yRock + 0.01), ysh - 0.012);
      const pts = [
        [0, yb, dark], [hwIn, yb, dark], [hwIn, y1, dark], [lip, y1, dark],
        [lip, y1, cs], [inArch ? hw - 0.003 : hw - 0.006, yRock, cs], [hw, yMid, cs], [hw - 0.028, ysh, cs],
      ];
      if (spec.twoTone) pts.push([hw - 0.028, ysh, ct]);
      pts.push([hw * 0.8, ysh + (ytop - ysh) * 0.82, ct], [0, ytop, ct]);
      rows.push(pts.map((p) => [p[0], p[1], z, p[2]]));
    });
    return rows;
  }
  function cabRows(spec) {
    const white = new T.Color(1, 1, 1), rows = [];
    spec.cab.forEach((c) => {
      const z = c[0], yB = c[1], hB = c[2], hR = c[3], yR = c[4], col = spec.roofColor ? C(spec.roofColor) : white;
      const k = spec.tumble === undefined ? 0.55 : spec.tumble;
      rows.push([
        [hB, yB, z, col], [lerp(hB, hR, k), lerp(yB, yR, 0.62), z, col], [hR, yR - 0.035, z, col],
        [hR * 0.62, yR - 0.004, z, col], [0, yR, z, col],
      ]);
    });
    return rows;
  }
  // build paint/glass geometry for the body + greenhouse
  function shell(spec) {
    const rows = bodyRows(spec), n = rows.length, nc = rows[0].length;
    const paint = [loft(rows, 0, n - 1, 0, nc - 1)];
    paint.push(cap(rows[0], -1), cap(rows[n - 1], 1));
    const glass = [];
    if (spec.cab) {
      const cr = cabRows(spec), m = cr.length, rg = spec.rearGlassRows || 1; // rg > 1: a curved fastback rear window
      glass.push(loft(cr, 0, rg, 0, 4));                // rear window
      glass.push(loft(cr, m - 2, m - 1, 0, 4));         // windshield
      if (m > 2 + rg) {
        glass.push(loft(cr, rg, m - 2, 0, 2));          // side windows
        paint.push(loft(cr, rg, m - 2, 2, 4));          // roof
      }
      // pillars: thin strips along the A pillar edge (and C pillar) so the glass reads as framed
      const pil = (a, b, w, colr) => {
        const d = 0.012;
        return hexa([[a[0] - w, a[1], a[2]], [a[0] + d, a[1], a[2]], [a[0] + d, a[1] + d, a[2]], [a[0] - w, a[1] + d, a[2]],
          [b[0] - w, b[1], b[2]], [b[0] + d, b[1], b[2]], [b[0] + d, b[1] + d, b[2]], [b[0] - w, b[1] + d, b[2]]], colr, 'b');
      };
      const wsA = cr[m - 1][0], wsB = cr[m - 2][2], rwA = cr[0][0], rwB = cr[1][2];
      const pc = spec.pillarColor === undefined ? null : spec.pillarColor;
      both(pil([wsA[0], wsA[1], wsA[2]], [wsB[0], wsB[1], wsB[2]], 0.06, pc)).forEach((g) => paint.push(g));
      if (spec.cPillar !== false && rg === 1) both(pil([rwA[0], rwA[1], rwA[2]], [rwB[0], rwB[1], rwB[2]], 0.08, pc)).forEach((g) => paint.push(g));
      else if (spec.cPillar !== false) for (let i = 0; i < rg; i++) { // follow the curved C seam segment by segment
        const p0 = i === 0 ? cr[0][0] : cr[i][2], p1 = cr[i + 1][2], w = spec.cPillarW || 0.08;
        both(pil([p0[0], p0[1], p0[2]], [p1[0], p1[1], p1[2]], w, pc)).forEach((g) => paint.push(g));
      }
      if (spec.bPillar !== undefined) { // B pillar: vertical strip over the side glass
        const z = spec.bPillar;
        const i = Math.max(1, cr.findIndex((r) => r[0][2] >= z));
        const r0 = cr[i - 1], r1 = cr[i], t = (z - r0[0][2]) / ((r1[0][2] - r0[0][2]) || 1);
        const lo = r0[0].map((v, k) => k < 3 ? lerp(v, r1[0][k], t) : v), hi = r0[2].map((v, k) => k < 3 ? lerp(v, r1[2][k], t) : v);
        both(hexa([[lo[0] - 0.02, lo[1], z - 0.05], [lo[0] + 0.006, lo[1], z - 0.05], [hi[0] + 0.006, hi[1], z - 0.05], [hi[0] - 0.02, hi[1], z - 0.05],
          [lo[0] - 0.02, lo[1], z + 0.05], [lo[0] + 0.006, lo[1], z + 0.05], [hi[0] + 0.006, hi[1], z + 0.05], [hi[0] - 0.02, hi[1], z + 0.05]], 0x0a0a0c, 'lbt')).forEach((g) => paint.push(g));
      }
    }
    return { paint: paint, glass: glass, rows: rows };
  }

  // ================================================================= rig assembly
  function assemble(kind, spec, G, color) {
    const group = new T.Group(); group.name = 'car-' + kind;
    const body = new T.Group(); body.name = 'body'; group.add(body);
    const paint = paintMaterial(color, kind === 'sports' || kind === 'lux');
    if (kind === 'lux' && ENV) { paint.roughness = 0.26; paint.metalness = 0.22; paint.envMapIntensity = 0.7; } // deep black lacquer: the clearcoat carries the reflections
    const add = (geo, mat, name) => {
      if (!geo) return null;
      const m = new T.Mesh(geo, mat); m.name = name; m.castShadow = false; m.receiveShadow = false; body.add(m); return m;
    };
    add(G.paint, paint, 'paint');
    add(G.trim, MAT.trim, 'trim');
    add(G.cabin, MAT.cabin, 'cabin');
    const glassMesh = add(G.glass, spec.clearGlass ? MAT.glassClear : MAT.glass, 'glass');
    if (spec.clearGlass && glassMesh) glassMesh.renderOrder = 2;
    add(G.decal, MAT.decal, 'decal');
    const lampMat = lampMaterial(), glowMat = glowMaterial();
    add(G.lamp, lampMat, 'lamps');
    const glow = add(G.glow, glowMat, 'glow'); glow.renderOrder = 5;
    // wheels
    const wheels = [];
    const defs = [[spec.track[0] / 2, spec.axles[1], spec.ww[0]], [-spec.track[0] / 2, spec.axles[1], spec.ww[0]],
      [spec.track[1] / 2, spec.axles[0], spec.ww[1]], [-spec.track[1] / 2, spec.axles[0], spec.ww[1]]];
    defs.forEach((d, i) => {
      const pivot = new T.Object3D(); pivot.position.set(d[0], spec.wr, d[1]); pivot.name = ['fl', 'fr', 'rl', 'rr'][i];
      const spin = new T.Object3D(); pivot.add(spin);
      const wm = new T.Mesh(wheelGeo(spec.wr, d[2], spec.wheelStyle || 'sport'), MAT.wheel);
      if (d[0] < 0) wm.scale.x = -1;
      spin.add(wm); group.add(pivot);
      if (spec.caliper) { // brake caliper: steers with the wheel but does not spin
        const cm = new T.Mesh(caliperGeo(spec.wr, d[2], spec.caliper), MAT.wheel); cm.name = 'caliper';
        if (d[0] < 0) cm.scale.x = -1;
        pivot.add(cm);
      }
      wheels.push({ pivot: pivot, spin: spin, mesh: wm });
    });
    // steering wheel (cars with a modelled cabin): rig.setSteer(a) turns it
    let steerWheel = null;
    if (spec.steeringWheel) {
      const sw = spec.steeringWheel;
      steerWheel = new T.Object3D(); steerWheel.name = 'steeringWheel';
      steerWheel.position.set(sw.p[0], sw.p[1], sw.p[2]); steerWheel.rotation.x = sw.tilt;
      const spinW = new T.Mesh(steeringGeo(sw.r), MAT.cabin); spinW.name = 'wheelRim';
      steerWheel.add(spinW); body.add(steerWheel);
      steerWheel.userData.rim = spinW;
    }
    // contact shadow
    const sh = blobShadow(spec.W + 0.55, spec.L + 0.7); group.add(sh);
    const meshes = {}; body.children.forEach((c) => { meshes[c.name] = c; });
    const inten = lampMat.uniforms.inten.value, ginten = glowMat.uniforms.inten.value;
    const st = { lights: false, brake: false, rev: false, siren: -1 };
    const base = paint.color.clone(), dirt = C(0x3b3329);
    const baseRough = paint.roughness, baseMetal = paint.metalness;
    const sync = () => {
      const head = st.lights ? 1 : 0, tail = (st.lights ? 0.55 : 0) + (st.brake ? 0.95 : 0);
      inten[CH.HEAD] = ginten[CH.HEAD] = head;
      inten[CH.TAIL] = ginten[CH.TAIL] = tail;
      inten[CH.REV] = ginten[CH.REV] = st.rev ? 1 : 0;
      inten[CH.AUX] = ginten[CH.AUX] = st.lights ? 1 : 0;
    };
    const rig = {
      kind: kind, group: group, body: body, wheels: wheels, paint: paint, lampMaterial: lampMat, glowMaterial: glowMat, shadow: sh, meshes: meshes,
      dims: { length: spec.L, width: spec.W, height: spec.H, wheelBase: spec.axles[1] - spec.axles[0], track: spec.track[0], trackRear: spec.track[1], wheelRadius: spec.wr },
      door: { x: spec.W / 2 + 0.55, z: spec.doorZ },
      seats: spec.seats || null,
      steeringWheel: steerWheel,
      // a: steering amount (-1 full left .. 1 full right) -> the modelled steering wheel turns (no-op without a cabin)
      setSteer(a) { if (steerWheel) steerWheel.userData.rim.rotation.z = clamp(a || 0, -1.2, 1.2) * 2.2; return rig; },
      setLights(on) { st.lights = !!on; sync(); return rig; },
      setBrake(on) { st.brake = !!on; sync(); return rig; },
      setReverse(on) { st.rev = !!on; sync(); return rig; },
      setSiren(t) {
        if (kind !== 'police') return rig;
        if (t === undefined || t < 0) { inten[3] = inten[4] = inten[5] = inten[6] = 0; ginten[3] = ginten[4] = ginten[5] = ginten[6] = 0; return rig; }
        const p = (t % 0.9) / 0.9;
        const dbl = (x) => ((x < 0.16 || (x > 0.26 && x < 0.42)) ? 1 : 0);
        const a = p < 0.5 ? dbl(p * 2) : 0.06, b = p >= 0.5 ? dbl(p * 2 - 1) : 0.06;
        const f = (t * 3.3) % 1, c = f < 0.5 ? 1 : 0.06, d = f < 0.5 ? 0.06 : 1;
        inten[3] = a; inten[4] = b; inten[5] = c; inten[6] = d;
        ginten[3] = a * 1.25; ginten[4] = b * 1.4; ginten[5] = c; ginten[6] = d * 1.15;
        return rig;
      },
      setDamage(dmg) {
        dmg = clamp(dmg || 0, 0, 1);
        paint.color.copy(base).lerp(dirt, dmg * 0.55).multiplyScalar(1 - dmg * 0.35);
        paint.roughness = lerp(baseRough, 0.75, dmg); paint.metalness = lerp(baseMetal, 0.1, dmg);
        if (paint.clearcoat !== undefined) paint.clearcoat = 1 - dmg * 0.8;
        return rig;
      },
      setColor(hex) { base.copy(C(hex)); paint.color.copy(base); return rig; },
      // geometry is shared between cars of the same kind: dispose only this car's own materials
      dispose() { paint.dispose(); lampMat.dispose(); glowMat.dispose(); },
    };
    sync();
    return rig;
  }

  // ================================================================= car kinds
  function kit() { return { paint: [], trim: [], glass: [], lamp: [], decal: [], glows: [], cabin: [] }; }
  function push2(arr, g) { arr.push(g, mirrorX(g)); }
  function lens(P, cx, cy, cz, sx, sy, sz, hex, ch, mirror) {
    const g = box(cx, cy, cz, sx, sy, sz, hex, 'b', { chan: ch });
    if (mirror === false) P.lamp.push(g); else push2(P.lamp, g);
  }
  function glow2(P, x, y, z, hex, s, ch, d, mirror) {
    P.glows.push({ p: [x, y, z], c: hex, s: s, ch: ch, d: d });
    if (mirror !== false && x !== 0) P.glows.push({ p: [-x, y, z], c: hex, s: s, ch: ch, d: d });
  }
  // a hexa that hugs the body side between z0..z1 (outward offset o0..o1 from the local half-width)
  function sideStrip(spec, z0, z1, y0, y1, o0, o1, color, extra) {
    const h0 = hwAt(spec, z0), h1 = hwAt(spec, z1);
    return hexa([[h0 + o0, y0, z0], [h0 + o1, y0, z0], [h0 + o1, y1, z0], [h0 + o0, y1, z0],
      [h1 + o0, y0, z1], [h1 + o1, y0, z1], [h1 + o1, y1, z1], [h1 + o0, y1, z1]], color, 'l', extra);
  }
  // thin line lying on the upper body surface from (x0,z0) to (x1,z1)
  function surfLine(spec, x0, z0, x1, z1, w, color) {
    const y0 = topY(spec, z0, x0) + 0.004, y1 = topY(spec, z1, x1) + 0.004, h = 0.004;
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
    return hexa([[x0 - nx, y0 - h, z0 - nz], [x0 + nx, y0 - h, z0 + nz], [x0 + nx, y0 + h, z0 + nz], [x0 - nx, y0 + h, z0 - nz],
      [x1 - nx, y1 - h, z1 - nz], [x1 + nx, y1 - h, z1 + nz], [x1 + nx, y1 + h, z1 + nz], [x1 - nx, y1 + h, z1 - nz]], color, 'b');
  }
  function cyl(rt, rb, h, seg, axis, cx, cy, cz, color, open) {
    const g = new T.CylinderGeometry(rt, rb, h, seg, 1, !!open);
    if (axis === 'z') g.rotateX(Math.PI / 2); else if (axis === 'x') g.rotateZ(-Math.PI / 2);
    g.translate(cx, cy, cz);
    return prep(g, color);
  }

  // ---- the hero: red 1980s Italian wedge supercar
  function specSports() {
    return {
      L: 4.49, W: 1.976, H: 1.13, wr: 0.315, ww: [0.235, 0.29], track: [1.52, 1.64], axles: [-1.29, 1.26], archR: 0.375,
      wheelStyle: 'sport', doorZ: 0.05,
      seats: { driver: [0.36, 0.28, -0.12], passenger: [-0.36, 0.28, -0.12] },
      st: [
        [-2.245, 0.27, 0.95, 0.90, 0.93], [-2.19, 0.2, 0.975, 0.925, 0.952], [-1.95, 0.17, 0.988, 0.935, 0.962],
        [-0.85, 0.16, 0.988, 0.93, 0.965], [-0.62, 0.155, 0.976, 0.905, 0.955], [-0.3, 0.15, 0.962, 0.866, 0.872],
        [0.5, 0.15, 0.942, 0.836, 0.846], [0.8, 0.155, 0.932, 0.79, 0.81], [1.8, 0.175, 0.9, 0.67, 0.695],
        [2.08, 0.21, 0.845, 0.596, 0.616], [2.2, 0.25, 0.77, 0.536, 0.556], [2.245, 0.29, 0.68, 0.49, 0.505],
      ],
      cab: [[-0.66, 0.955, 0.56, 0.56, 0.958], [-0.52, 0.876, 0.80, 0.585, 1.125], [0.02, 0.863, 0.80, 0.60, 1.13], [0.56, 0.842, 0.80, 0.80, 0.846]],
      cPillar: false, tumble: 0.5,
    };
  }
  function buildSports(P, spec) {
    const red = null, black = 0x060607, satin = 0x0e0e10;
    // flying buttresses (sails) from the roof back to the tail
    push2(P.paint, hexa([
      [0.70, 0.952, -1.80], [0.95, 0.928, -1.80], [0.94, 0.948, -1.80], [0.71, 0.972, -1.80],
      [0.545, 0.945, -0.5], [0.83, 0.88, -0.5], [0.66, 1.118, -0.5], [0.575, 1.123, -0.5]], red, 'b'));
    // louvred engine cover: dark well + body-coloured slats
    const zA = -2.02, zB = -0.72;
    P.trim.push(hexa([[-0.6, 0.95, zA], [0.6, 0.95, zA], [0.6, 0.976, zA], [-0.6, 0.976, zA],
      [-0.55, 0.95, zB], [0.55, 0.95, zB], [0.55, 0.976, zB], [-0.55, 0.976, zB]], black, 'b'));
    for (let i = 0; i < 9; i++) {
      const z = zA + 0.08 + i * 0.142, w = lerp(0.6, 0.55, (z - zA) / (zB - zA)) - 0.03;
      P.paint.push(hexa([[-w, 0.972, z - 0.03], [w, 0.972, z - 0.03], [w, 0.992, z - 0.012], [-w, 0.992, z - 0.012],
        [-w, 0.972, z + 0.03], [w, 0.972, z + 0.03], [w, 0.992, z + 0.03], [-w, 0.992, z + 0.03]], red, 'b'));
    }
    // rear: full-width louvred black grille with the tail lamps glowing through it
    const zr = -2.245;
    P.trim.push(box(0, 0.678, zr - 0.004, 1.84, 0.25, 0.012, black, 'f'));
    lens(P, 0.645, 0.678, zr - 0.012, 0.46, 0.19, 0.01, 0xff1a1a, CH.TAIL);
    lens(P, 0.35, 0.678, zr - 0.012, 0.11, 0.12, 0.01, 0xf2f2f2, CH.REV);
    for (let i = 0; i < 6; i++) P.trim.push(box(0, 0.575 + i * 0.041, zr - 0.026, 1.86, 0.016, 0.03, satin, 'f'));
    P.trim.push(box(0, 0.805, zr - 0.012, 1.86, 0.012, 0.03, satin));
    P.trim.push(box(0, 0.552, zr - 0.012, 1.86, 0.012, 0.03, satin));
    P.decal.push(decal(0, 0.41, zr - 0.006, 0.31, 0.155, '-z', 'plateHero'));
    P.trim.push(box(0, 0.225, -2.17, 1.66, 0.11, 0.16, black, 't'));       // lower valance
    [0.2, 0.3].forEach((x) => { push2(P.trim, cyl(0.034, 0.034, 0.1, 7, 'z', x, 0.235, -2.235, 0x8d9098, true)); push2(P.trim, cyl(0.026, 0.026, 0.01, 7, 'z', x, 0.235, -2.27, 0x050505)); });
    glow2(P, 0.62, 0.68, zr - 0.06, 0xff2414, 0.62, CH.TAIL, [0, 0, -1]);
    glow2(P, 0.83, 0.68, zr - 0.06, 0xff2414, 0.42, CH.TAIL, [0, 0, -1]);
    glow2(P, 0.35, 0.68, zr - 0.06, 0xffffff, 0.45, CH.REV, [0, 0, -1]);
    // front: black mouth grille, driving lamps, indicators, chin
    const zf = 2.245;
    P.trim.push(box(0, 0.355, zf - 0.03, 1.2, 0.12, 0.08, black, 'k'));
    for (let i = 0; i < 2; i++) P.trim.push(box(0, 0.335 + i * 0.045, zf + 0.012, 0.86, 0.012, 0.012, satin));
    lens(P, 0.5, 0.36, zf + 0.012, 0.17, 0.07, 0.012, 0xfff6e8, CH.HEAD);
    lens(P, 0.645, 0.36, zf - 0.035, 0.07, 0.06, 0.06, 0xff9a1e, CH.AUX);
    P.trim.push(box(0, 0.235, 2.15, 1.3, 0.09, 0.2, black, 't'));
    glow2(P, 0.5, 0.36, zf + 0.05, 0xfff1d8, 0.55, CH.HEAD, [0, 0, 1]);
    glow2(P, 0.5, 0.36, zf + 0.08, 0x3a3428, 1.05, CH.HEAD, [0, 0, 1]);
    glow2(P, 0.66, 0.36, zf, 0xff9a2a, 0.28, CH.AUX, [0, 0, 1]);
    // closed pop-up headlamp covers (panel gaps on the hood)
    [[0.46, 1.6, 0.8, 1.6], [0.46, 1.92, 0.78, 1.92], [0.46, 1.6, 0.46, 1.92]].forEach((l) => push2(P.trim, surfLine(spec, l[0], l[1], l[2], l[3], 0.008, black)));
    // centre hood line + windshield wiper hints
    P.trim.push(surfLine(spec, -0.45, 0.62, 0.15, 0.6, 0.012, black));
    // side strakes over the door / intake
    push2(P.trim, sideStrip(spec, -0.88, 0.26, 0.385, 0.735, -0.02, 0.003, black));
    for (let i = 0; i < 5; i++) {
      const y = 0.418 + i * 0.07;
      push2(P.paint, sideStrip(spec, -0.9, 0.24 + i * 0.012, y - 0.018, y + 0.018, -0.01, 0.018, red));
    }
    push2(P.trim, sideStrip(spec, 0.47, 0.476, 0.2, 0.83, -0.004, 0.003, black));   // door front shut line
    push2(P.trim, sideStrip(spec, -0.86, 0.26, 0.205, 0.235, -0.004, 0.004, satin)); // sill line
    // single high mirror on the driver's A pillar (left = +x)
    P.paint.push(hexa([[0.80, 0.905, 0.40], [0.95, 0.925, 0.395], [0.95, 0.945, 0.395], [0.80, 0.925, 0.40],
      [0.80, 0.905, 0.42], [0.95, 0.925, 0.415], [0.95, 0.945, 0.415], [0.80, 0.925, 0.42]], red, 'kfb'));
    P.paint.push(box(0.985, 0.945, 0.40, 0.13, 0.072, 0.075, red));
    P.trim.push(box(0.985, 0.945, 0.36, 0.112, 0.056, 0.004, 0x1a1f2a, 'f'));
  }

  // ---- 1980s/90s US sedan family (sedan, police, taxi)
  function specSedan() {
    return {
      L: 5.05, W: 1.92, H: 1.42, wr: 0.33, ww: [0.22, 0.22], track: [1.58, 1.58], axles: [-1.4, 1.48], archR: 0.4,
      wheelStyle: 'steel', doorZ: 0.35, bPillar: -0.12, pillarColor: 0x0a0a0c,
      seats: { driver: [0.38, 0.34, 0.15], passenger: [-0.38, 0.34, 0.15], rearL: [0.38, 0.34, -0.85], rearR: [-0.38, 0.34, -0.85] },
      st: [
        [-2.525, 0.36, 0.9, 0.875, 0.895], [-2.47, 0.27, 0.945, 0.905, 0.925], [-2.0, 0.22, 0.958, 0.915, 0.935],
        [-1.32, 0.21, 0.962, 0.91, 0.932], [-1.0, 0.21, 0.962, 0.9, 0.905], [0.95, 0.21, 0.96, 0.895, 0.9],
        [1.1, 0.22, 0.96, 0.89, 0.905], [2.3, 0.26, 0.95, 0.865, 0.885], [2.47, 0.3, 0.93, 0.825, 0.845], [2.525, 0.36, 0.89, 0.765, 0.785],
      ],
      cab: [[-1.3, 0.93, 0.86, 0.86, 0.935], [-0.62, 0.905, 0.87, 0.7, 1.42], [0.4, 0.9, 0.87, 0.7, 1.425], [1.1, 0.905, 0.87, 0.87, 0.91]],
    };
  }
  function buildSedanDetails(P, spec, o) {
    const chrome = o.chrome === undefined ? 0xb9bec7 : o.chrome, black = 0x08080a, zf = spec.L / 2, zr = -spec.L / 2;
    // front
    P.trim.push(box(0, 0.58, zf + 0.008, 0.82, 0.2, 0.02, chrome));
    P.trim.push(box(0, 0.58, zf + 0.02, 0.74, 0.15, 0.01, 0x0b0b0e));
    for (let i = 0; i < 4; i++) P.trim.push(box(0, 0.53 + i * 0.033, zf + 0.026, 0.74, 0.008, 0.008, chrome));
    lens(P, 0.66, 0.59, zf + 0.01, 0.4, 0.14, 0.02, 0xfff4e0, CH.HEAD);
    lens(P, 0.66, 0.475, zf + 0.006, 0.38, 0.05, 0.02, 0xffa630, CH.AUX);
    P.trim.push(box(0, 0.37, zf + 0.05, 1.96, 0.14, 0.13, chrome, 'b'));
    P.trim.push(box(0, 0.37, zf + 0.118, 1.9, 0.03, 0.006, 0x1a1a1d));
    glow2(P, 0.66, 0.59, zf + 0.06, 0xfff0d2, 0.55, CH.HEAD, [0, 0, 1]);
    glow2(P, 0.66, 0.59, zf + 0.09, 0x3a3428, 1.1, CH.HEAD, [0, 0, 1]);
    glow2(P, 0.66, 0.475, zf + 0.04, 0xff9a2a, 0.3, CH.AUX, [0, 0, 1]);
    // rear
    lens(P, 0.7, 0.72, zr - 0.01, 0.44, 0.2, 0.02, 0xff1c1c, CH.TAIL);
    lens(P, 0.42, 0.72, zr - 0.01, 0.12, 0.2, 0.02, 0xf0f0f0, CH.REV);
    P.trim.push(box(0, 0.72, zr - 0.006, 0.7, 0.2, 0.01, o.tailPanel === undefined ? 0x2a0608 : o.tailPanel));
    P.decal.push(decal(0, 0.575, zr - 0.013, 0.3, 0.15, '-z', o.plate || 'plate'));
    P.trim.push(box(0, 0.38, zr - 0.05, 1.96, 0.14, 0.13, chrome, 'b'));
    glow2(P, 0.7, 0.72, zr - 0.06, 0xff2414, 0.62, CH.TAIL, [0, 0, -1]);
    glow2(P, 0.42, 0.72, zr - 0.06, 0xffffff, 0.45, CH.REV, [0, 0, -1]);
    // sides: rub strip, handles, mirrors
    push2(P.trim, sideStrip(spec, -2.3, 2.3, 0.53, 0.58, -0.01, 0.012, black));
    [0.72, -0.3].forEach((z) => push2(P.trim, sideStrip(spec, z - 0.07, z + 0.07, 0.8, 0.83, -0.005, 0.012, chrome)));
    push2(P.trim, box(0.99, 0.99, 1.0, 0.08, 0.08, 0.13, black));
    push2(P.trim, box(0.95, 0.96, 1.02, 0.06, 0.02, 0.04, black));
    if (o.doors !== false) [1.02, -0.12, -1.0].forEach((z) => push2(P.trim, sideStrip(spec, z - 0.004, z + 0.004, 0.27, 0.88, -0.004, 0.004, 0x050506)));
  }
  function buildPolice(P, spec) {
    buildSedanDetails(P, spec, { chrome: 0x2a2b2f });
    // light bar
    const y0 = 1.42, zc = -0.02;
    P.trim.push(box(0, y0 + 0.03, zc, 1.3, 0.05, 0.3, 0x0a0a0c));
    P.trim.push(box(0, y0 + 0.096, zc, 0.1, 0.085, 0.24, 0xd9dce2));
    push2(P.trim, box(0.66, y0 + 0.096, zc, 0.04, 0.09, 0.26, 0x18181b));
    lens(P, 0.47, y0 + 0.096, zc, 0.33, 0.085, 0.24, 0xff1830, CH.SR1, false);
    lens(P, 0.175, y0 + 0.096, zc, 0.24, 0.085, 0.24, 0xff2a3a, CH.SR2, false);
    lens(P, -0.47, y0 + 0.096, zc, 0.33, 0.085, 0.24, 0x2050ff, CH.SB1, false);
    lens(P, -0.175, y0 + 0.096, zc, 0.24, 0.085, 0.24, 0x3a66ff, CH.SB2, false);
    P.glows.push({ p: [0.47, y0 + 0.1, zc], c: 0xff1a2a, s: 0.95, ch: CH.SR1 }, { p: [0.17, y0 + 0.1, zc], c: 0xff2a3a, s: 0.7, ch: CH.SR2 },
      { p: [-0.47, y0 + 0.1, zc], c: 0x2a5cff, s: 0.95, ch: CH.SB1 }, { p: [-0.17, y0 + 0.1, zc], c: 0x3a6cff, s: 0.7, ch: CH.SB2 },
      { p: [0.4, y0 + 0.1, zc], c: 0x601018, s: 3.2, ch: CH.SR1 }, { p: [-0.4, y0 + 0.1, zc], c: 0x10246a, s: 3.2, ch: CH.SB1 });
    // grille strobes
    lens(P, 0.25, 0.585, spec.L / 2 + 0.03, 0.1, 0.04, 0.01, 0xff2030, CH.SR2, false);
    lens(P, -0.25, 0.585, spec.L / 2 + 0.03, 0.1, 0.04, 0.01, 0x3060ff, CH.SB2, false);
    P.glows.push({ p: [0.25, 0.585, spec.L / 2 + 0.08], c: 0xff2030, s: 0.5, ch: CH.SR2, d: [0, 0, 1] }, { p: [-0.25, 0.585, spec.L / 2 + 0.08], c: 0x3060ff, s: 0.5, ch: CH.SB2, d: [0, 0, 1] });
    // push bar
    const zp = spec.L / 2 + 0.17, bk = 0x0d0d0f;
    push2(P.trim, box(0.36, 0.56, zp, 0.05, 0.46, 0.05, bk));
    P.trim.push(box(0, 0.47, zp + 0.01, 0.86, 0.05, 0.05, bk), box(0, 0.74, zp + 0.01, 0.82, 0.05, 0.05, bk));
    push2(P.trim, box(0.36, 0.4, zp - 0.08, 0.04, 0.04, 0.16, bk));
    // A-pillar spotlight + antenna
    P.trim.push(cyl(0.05, 0.05, 0.12, 7, 'z', 0.93, 1.02, 1.0, 0xc8ccd3));
    P.trim.push(box(-0.55, 1.15, -1.95, 0.008, 0.45, 0.008, 0x111111));
    // door lettering
    P.decal.push(decal(spec.W / 2 + 0.011, 0.69, 0.08, 1.12, 0.28, 'x', 'police'));
    P.decal.push(decal(-spec.W / 2 - 0.011, 0.69, 0.08, 1.12, 0.28, '-x', 'police'));
    P.decal.push(decal(0, 1.437, -0.62, 0.5, 0.25, 'y', 'unit'));
  }
  function buildTaxi(P, spec) {
    buildSedanDetails(P, spec, {});
    const y0 = 1.425;
    P.trim.push(box(0, y0 + 0.015, -0.05, 0.7, 0.03, 0.24, 0x111114));
    P.lamp.push(box(0, y0 + 0.1, -0.05, 0.64, 0.15, 0.2, 0xfff1c4, 'b', { chan: CH.AUX }));
    P.decal.push(decal(0, y0 + 0.1, 0.052, 0.6, 0.14, 'z', 'taxi'), decal(0, y0 + 0.1, -0.152, 0.6, 0.14, '-z', 'taxi'));
    P.glows.push({ p: [0, y0 + 0.12, -0.05], c: 0x806a2a, s: 1.1, ch: CH.AUX });
    P.decal.push(decal(spec.W / 2 + 0.013, 0.69, -0.1, 2.3, 0.075, 'x', 'checker'), decal(-spec.W / 2 - 0.013, 0.69, -0.1, 2.3, 0.075, '-x', 'checker'));
  }
  // ---- 2-door coupe
  function specCoupe() {
    return {
      L: 4.75, W: 1.86, H: 1.28, wr: 0.32, ww: [0.235, 0.25], track: [1.54, 1.56], axles: [-1.3, 1.4], archR: 0.385,
      wheelStyle: 'sport5', doorZ: 0.15, pillarColor: 0x0a0a0c,
      seats: { driver: [0.36, 0.3, -0.1], passenger: [-0.36, 0.3, -0.1], rearL: [0.34, 0.3, -0.98], rearR: [-0.34, 0.3, -0.98] },
      st: [
        [-2.375, 0.32, 0.88, 0.855, 0.875], [-2.32, 0.24, 0.905, 0.88, 0.9], [-1.9, 0.19, 0.922, 0.885, 0.9],
        [-1.6, 0.18, 0.925, 0.87, 0.885], [-1.3, 0.18, 0.925, 0.85, 0.86], [0.75, 0.18, 0.915, 0.82, 0.83],
        [0.9, 0.185, 0.912, 0.81, 0.83], [2.05, 0.21, 0.88, 0.7, 0.72], [2.3, 0.26, 0.84, 0.62, 0.64], [2.375, 0.32, 0.79, 0.56, 0.58],
      ],
      cab: [[-1.72, 0.885, 0.76, 0.76, 0.888], [-0.5, 0.85, 0.82, 0.62, 1.27], [0.18, 0.84, 0.82, 0.63, 1.28], [0.9, 0.828, 0.8, 0.8, 0.832]],
    };
  }
  function buildCoupe(P, spec) {
    const black = 0x07070a, zf = spec.L / 2, zr = -spec.L / 2;
    P.trim.push(box(0, 0.62, zr - 0.006, 1.74, 0.15, 0.012, black));
    lens(P, 0.6, 0.62, zr - 0.014, 0.52, 0.1, 0.012, 0xff1a1a, CH.TAIL);
    lens(P, 0.25, 0.62, zr - 0.014, 0.16, 0.1, 0.012, 0xeeeeee, CH.REV);
    P.decal.push(decal(0, 0.45, zr - 0.006, 0.3, 0.15, '-z', 'plate'));
    P.trim.push(box(0, 0.3, zr + 0.02, 1.8, 0.14, 0.12, black, 'b'));
    P.paint.push(box(0, 0.935, -2.2, 1.6, 0.025, 0.2, null, 'b'));
    push2(P.paint, box(0.7, 0.905, -2.2, 0.05, 0.05, 0.12, null, 'b'));
    glow2(P, 0.6, 0.62, zr - 0.06, 0xff2414, 0.62, CH.TAIL, [0, 0, -1]);
    glow2(P, 0.25, 0.62, zr - 0.06, 0xffffff, 0.45, CH.REV, [0, 0, -1]);
    P.trim.push(box(0, 0.5, zf - 0.02, 1.3, 0.07, 0.06, black));
    lens(P, 0.56, 0.505, zf - 0.008, 0.36, 0.055, 0.04, 0xfff4e0, CH.HEAD);
    P.trim.push(box(0, 0.33, zf - 0.02, 1.62, 0.13, 0.1, black, 'b'));
    lens(P, 0.62, 0.33, zf + 0.032, 0.18, 0.04, 0.01, 0xffa630, CH.AUX);
    glow2(P, 0.56, 0.505, zf + 0.04, 0xfff0d2, 0.55, CH.HEAD, [0, 0, 1]);
    glow2(P, 0.56, 0.505, zf + 0.07, 0x3a3428, 1.05, CH.HEAD, [0, 0, 1]);
    glow2(P, 0.62, 0.33, zf + 0.04, 0xff9a2a, 0.28, CH.AUX, [0, 0, 1]);
    push2(P.trim, sideStrip(spec, -2.2, 2.2, 0.22, 0.36, -0.03, 0.006, 0x101014));
    push2(P.trim, sideStrip(spec, 0.1, 0.24, 0.76, 0.785, -0.004, 0.01, black));
    push2(P.trim, box(0.95, 0.9, 0.85, 0.08, 0.07, 0.12, black));
  }
  // ---- boxy minivan
  function specVan() {
    return {
      L: 4.6, W: 1.84, H: 1.66, wr: 0.31, ww: [0.21, 0.21], track: [1.53, 1.53], axles: [-1.3, 1.52], archR: 0.38,
      wheelStyle: 'steel', doorZ: 0.75, bPillar: 0.45, pillarColor: 0x0a0a0c,
      seats: { driver: [0.38, 0.5, 0.65], passenger: [-0.38, 0.5, 0.65], rearL: [0.38, 0.5, -0.4], rearR: [-0.38, 0.5, -0.4] },
      st: [
        [-2.3, 0.32, 0.88, 1.0, 1.03], [-2.25, 0.25, 0.905, 1.02, 1.035], [-1.8, 0.22, 0.915, 1.02, 1.035],
        [1.3, 0.22, 0.915, 1.0, 1.012], [1.42, 0.23, 0.91, 0.975, 0.99], [2.05, 0.27, 0.885, 0.86, 0.885],
        [2.25, 0.32, 0.86, 0.785, 0.8], [2.3, 0.36, 0.83, 0.73, 0.745],
      ],
      cab: [[-2.27, 1.035, 0.85, 0.79, 1.04], [-2.17, 1.035, 0.86, 0.76, 1.64], [0.7, 1.01, 0.86, 0.76, 1.66], [1.42, 0.99, 0.86, 0.86, 0.995]],
    };
  }
  function buildVan(P, spec, wood) {
    const black = 0x08080a, zf = spec.L / 2, zr = -spec.L / 2, chrome = 0xb9bec7;
    lens(P, 0.79, 0.78, zr - 0.006, 0.1, 0.44, 0.02, 0xff1a1a, CH.TAIL);
    lens(P, 0.79, 0.53, zr - 0.006, 0.1, 0.06, 0.02, 0xf0f0f0, CH.REV);
    P.decal.push(decal(0, 0.62, zr - 0.006, 0.3, 0.15, '-z', 'plate'));
    P.trim.push(box(0, 0.36, zr - 0.03, 1.84, 0.14, 0.1, black, 'b'));
    glow2(P, 0.79, 0.82, zr - 0.06, 0xff2414, 0.6, CH.TAIL, [0, 0, -1]);
    glow2(P, 0.79, 0.53, zr - 0.06, 0xffffff, 0.4, CH.REV, [0, 0, -1]);
    P.trim.push(box(0, 0.6, zf + 0.004, 0.62, 0.13, 0.02, chrome), box(0, 0.6, zf + 0.012, 0.56, 0.09, 0.01, 0x0b0b0e));
    lens(P, 0.6, 0.6, zf + 0.006, 0.38, 0.12, 0.02, 0xfff4e0, CH.HEAD);
    P.trim.push(box(0, 0.4, zf + 0.03, 1.84, 0.14, 0.1, 0x2a2b30, 'b'));
    glow2(P, 0.6, 0.6, zf + 0.05, 0xfff0d2, 0.55, CH.HEAD, [0, 0, 1]);
    glow2(P, 0.6, 0.6, zf + 0.08, 0x3a3428, 1.05, CH.HEAD, [0, 0, 1]);
    if (wood) { // faux wood side panelling, very 1980s
      push2(P.trim, sideStrip(spec, -2.05, 1.12, 0.43, 0.86, -0.006, 0.006, 0x6a4222));
      push2(P.trim, sideStrip(spec, -2.07, 1.14, 0.855, 0.875, -0.004, 0.01, chrome));
      push2(P.trim, sideStrip(spec, -2.07, 1.14, 0.415, 0.435, -0.004, 0.01, chrome));
    } else push2(P.trim, sideStrip(spec, -2.1, 2.1, 0.5, 0.56, -0.01, 0.01, black));
    P.trim.push(sideStrip(spec, -0.55, -0.45, 0.78, 0.81, -0.004, 0.012, black));
    push2(P.trim, box(0.95, 1.05, 1.3, 0.08, 0.09, 0.13, black));
    push2(P.trim, box(0.55, 1.68, -0.6, 0.04, 0.03, 2.6, 0x9aa0a8));   // roof rails
  }

  // ---- chapter 3: the crew's black luxury four-door coupe (long hood, fastback roofline, frameless doors,
  // chrome window line, big dark multi-spoke wheels with red calipers, slim LED lamps, tan cabin behind clear glass)
  // a flat strip along a polyline of surface points (strip centre line), height h, thickness th, pushed out by `out`
  // along the horizontal normal (-tz, 0, tx): list the points so that this normal points away from the body.
  function ribbon(pts, h, th, out, color, extra, dy) {
    const parts = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], tx = b[0] - a[0], tz = b[2] - a[2], l = Math.hypot(tx, tz) || 1;
      const nx = -tz / l, nz = tx / l, f = out + th / 2, k = out - th / 2;
      const dyA = dy ? dy[i] : 0, dyB = dy ? dy[i + 1] : 0;
      const c = (p, s, y, d) => [p[0] + nx * s, p[1] + y + d, p[2] + nz * s];
      parts.push(hexa([c(a, k, -h / 2, dyA), c(b, k, -h / 2, dyB), c(b, k, h / 2, dyB), c(a, k, h / 2, dyA),
        c(a, f, -h / 2, dyA), c(b, f, -h / 2, dyB), c(b, f, h / 2, dyB), c(a, f, h / 2, dyA)], color, null, extra));
    }
    return parts;
  }
  // thin 4-sided tube from a to b (chrome window surrounds, wires)
  function tube(a, b, r, color, seg) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const g = new T.CylinderGeometry(r, r, len, seg || 4, 1, true);
    g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize())));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return prep(g, color);
  }
  function specLux() {
    const spec = {
      L: 5.0, W: 1.9, H: 1.41, wr: 0.345, ww: [0.245, 0.275], track: [1.6, 1.62], axles: [-1.47, 1.42], archR: 0.405,
      wheelStyle: 'lux', doorZ: 0.2, bPillar: -0.36, pillarColor: 0x08080a, caliper: 0xc8141c, clearGlass: true,
      seats: { driver: [0.37, 0.4, -0.08], passenger: [-0.37, 0.4, -0.08], rearL: [0.37, 0.36, -0.93], rearR: [-0.37, 0.36, -0.93] },
      st: [
        [-2.5, 0.44, 0.8, 0.87, 0.895], [-2.47, 0.33, 0.885, 0.912, 0.935], [-2.36, 0.255, 0.93, 0.93, 0.962],
        [-2.05, 0.225, 0.948, 0.935, 0.972], [-1.6, 0.215, 0.952, 0.925, 0.955], [-1.1, 0.212, 0.95, 0.915, 0.935],
        [-0.3, 0.21, 0.947, 0.9, 0.915], [0.5, 0.21, 0.944, 0.888, 0.9], [0.95, 0.214, 0.94, 0.865, 0.885],
        [1.55, 0.225, 0.93, 0.805, 0.835], [2.05, 0.25, 0.912, 0.74, 0.77], [2.33, 0.285, 0.875, 0.685, 0.708],
        [2.46, 0.32, 0.82, 0.64, 0.66], [2.5, 0.36, 0.76, 0.6, 0.618],
      ],
      tumble: 0.5, rearGlassRows: 2, cPillarW: 0.11,
    };
    // greenhouse: [z, hwBelt, hwRoof, yRoof] -> the belt sits on the body's upper surface; two rear-glass rows = curved fastback
    spec.cab = [[-1.95, 0.86, 0.86, null], [-1.55, 0.87, 0.6, 1.165], [-1.08, 0.876, 0.655, 1.3], [-0.6, 0.88, 0.675, 1.368],
      [-0.05, 0.88, 0.68, 1.4], [0.3, 0.878, 0.69, 1.388], [0.97, 0.87, 0.87, null]].map((c) => {
      const yb = topY(spec, c[0], c[1]) + 0.004;
      return [c[0], yb, c[1], c[2], c[3] === null ? yb + 0.003 : c[3]];
    });
    spec.steeringWheel = { p: [0.37, 0.86, 0.37], tilt: 0.5, r: 0.17 }; // = DRIVE_WHEEL relative to the driver seat (seat y - SEAT_SURF)
    return spec;
  }
  function buildLux(P, spec) {
    const chrome = 0xc9ccd3, black = 0x060607, satin = 0x111114, zf = spec.L / 2, zr = -spec.L / 2;
    const tan = 0x704326, tanD = 0x4f2f18, cblk = 0x141416, cgry = 0x2a2a2e;
    // ---------- front: wide low grille, one thick chrome blade carrying an original ring emblem
    P.trim.push(hexa([[-0.33, 0.395, zf - 0.03], [0.33, 0.395, zf - 0.03], [0.39, 0.555, zf - 0.03], [-0.39, 0.555, zf - 0.03],
      [-0.33, 0.395, zf + 0.01], [0.33, 0.395, zf + 0.01], [0.39, 0.555, zf + 0.01], [-0.39, 0.555, zf + 0.01]], 0x070708));
    for (let i = 0; i < 4; i++) P.trim.push(box(0, 0.413 + i * 0.037, zf + 0.012, 0.66 + i * 0.03, 0.006, 0.006, 0x26272b));
    [[[-0.33, 0.395], [0.33, 0.395]], [[0.33, 0.395], [0.39, 0.555]], [[0.39, 0.555], [-0.39, 0.555]], [[-0.39, 0.555], [-0.33, 0.395]]]
      .forEach((q) => P.trim.push(tube([q[0][0], q[0][1], zf + 0.014], [q[1][0], q[1][1], zf + 0.014], 0.009, chrome)));
    P.trim.push(hexa([[-0.37, 0.478, zf + 0.008], [0.37, 0.478, zf + 0.008], [0.375, 0.5, zf + 0.008], [-0.375, 0.5, zf + 0.008],
      [-0.37, 0.478, zf + 0.03], [0.37, 0.478, zf + 0.03], [0.375, 0.5, zf + 0.026], [-0.375, 0.5, zf + 0.026]], chrome));
    P.trim.push(cyl(0.056, 0.056, 0.02, 14, 'z', 0, 0.489, zf + 0.03, 0x0a0a0c));
    const ring = new T.TorusGeometry(0.056, 0.009, 4, 18); ring.translate(0, 0.489, zf + 0.042); P.trim.push(prep(ring, chrome));
    P.trim.push(xf(box(0, 0, 0, 0.042, 0.042, 0.012, chrome), [0, 0.489, zf + 0.04], [0, 0, Math.PI / 4]));
    // slim swept headlamps (main beam lens + an LED "eyebrow" daytime strip) following the nose corner
    const hl = [[0.47, 0.578, zf + 0.004], [0.64, 0.594, zf + 0.004], [0.75, 0.607, zf - 0.008], [0.818, 0.624, zf - 0.048], [0.86, 0.645, zf - 0.12]];
    push2(P.lamp, merge(ribbon(hl, 0.058, 0.012, 0.004, 0xe8eef6, { chan: CH.HEAD })));
    push2(P.lamp, merge(ribbon(hl.slice(1), 0.01, 0.01, 0.009, 0xeaf4ff, { chan: CH.AUX }, [0.03, 0.03, 0.03, 0.03])));
    push2(P.trim, merge(ribbon(hl, 0.085, 0.01, -0.002, 0x0b0b0d, null, [0.0, 0.0, 0.0, 0.0, 0.0])));
    lens(P, 0.66, 0.405, zf - 0.065, 0.16, 0.022, 0.03, 0xffa630, CH.AUX);           // turn signal in the bumper
    glow2(P, 0.55, 0.595, zf + 0.06, 0xfff1d8, 0.5, CH.HEAD, [0, 0, 1]);
    glow2(P, 0.72, 0.61, zf + 0.04, 0xfff1d8, 0.36, CH.HEAD, [0.3, 0, 1]);
    glow2(P, 0.6, 0.6, zf + 0.1, 0x3a3428, 1.15, CH.HEAD, [0, 0, 1]);
    glow2(P, 0.7, 0.632, zf + 0.02, 0xd8ecff, 0.26, CH.AUX, [0.4, 0, 1]);
    glow2(P, 0.82, 0.65, zf - 0.07, 0xd8ecff, 0.2, CH.AUX, [0.8, 0, 0.6]);
    // lower bumper: chin lip running back to the arches, central intake, side intakes with chrome fins, splitter blade
    P.trim.push(hexa([[-0.88, 0.2, 1.97], [0.88, 0.2, 1.97], [0.88, 0.262, 1.97], [-0.88, 0.262, 1.97],
      [-0.73, 0.178, zf - 0.005], [0.73, 0.178, zf - 0.005], [0.72, 0.372, zf - 0.005], [-0.72, 0.372, zf - 0.005]], 0x0c0c0e, 'k'));
    P.trim.push(box(0, 0.27, zf - 0.0, 0.66, 0.11, 0.012, 0x040405));
    for (let i = 0; i < 3; i++) P.trim.push(box(0, 0.235 + i * 0.035, zf + 0.008, 0.64, 0.007, 0.008, 0x23242a));
    push2(P.trim, box(0.6, 0.285, zf - 0.0, 0.19, 0.12, 0.012, 0x040405));
    [0.255, 0.31].forEach((y) => push2(P.trim, box(0.6, y, zf + 0.01, 0.19, 0.012, 0.012, chrome)));
    P.trim.push(hexa([[-0.72, 0.17, zf - 0.07], [0.72, 0.17, zf - 0.07], [0.72, 0.186, zf - 0.07], [-0.72, 0.186, zf - 0.07],
      [-0.68, 0.17, zf + 0.03], [0.68, 0.17, zf + 0.03], [0.68, 0.182, zf + 0.03], [-0.68, 0.182, zf + 0.03]], chrome));
    // ---------- sides
    push2(P.trim, sideStrip(spec, -1.02, 0.98, 0.205, 0.3, -0.008, 0.013, satin));            // side skirt
    push2(P.trim, sideStrip(spec, -1.0, 0.96, 0.298, 0.31, -0.004, 0.016, chrome));          // sill chrome line
    [0.99, -0.36, -1.055].forEach((z) => push2(P.trim, sideStrip(spec, z - 0.004, z + 0.004, 0.31, topY(spec, z, 0.93) - 0.03, -0.004, 0.004, 0x030304)));
    [0.06, -0.95].forEach((z) => {                                                            // flush chrome handles
      push2(P.trim, sideStrip(spec, z - 0.08, z + 0.08, 0.792, 0.818, -0.004, 0.011, chrome));
      push2(P.trim, sideStrip(spec, z - 0.07, z + 0.07, 0.782, 0.792, -0.004, 0.006, 0x030304));
    });
    push2(P.trim, sideStrip(spec, 1.8, 1.95, 0.625, 0.645, -0.004, 0.01, chrome));             // fender vent
    push2(P.trim, sideStrip(spec, 1.8, 1.95, 0.6, 0.62, -0.004, 0.006, 0x050506));
    // mirrors: body-coloured cap on a black arm, glass toward the back, LED repeater
    push2(P.trim, hexa([[0.86, 0.9, 0.74], [0.95, 0.915, 0.75], [0.95, 0.94, 0.75], [0.86, 0.93, 0.74],
      [0.86, 0.9, 0.8], [0.95, 0.915, 0.8], [0.95, 0.94, 0.8], [0.86, 0.93, 0.8]], black));
    push2(P.paint, hexa([[0.93, 0.925, 0.72], [1.07, 0.935, 0.705], [1.06, 1.0, 0.71], [0.93, 1.005, 0.725],
      [0.93, 0.93, 0.82], [1.065, 0.94, 0.79], [1.055, 0.995, 0.795], [0.93, 1.0, 0.815]], null));
    push2(P.trim, box(1.0, 0.965, 0.712, 0.12, 0.06, 0.006, 0x141a24, 'f'));
    push2(P.lamp, box(1.0, 0.938, 0.79, 0.1, 0.008, 0.012, 0xffa630, 'b', { chan: CH.AUX }));
    // chrome window line: belt + the arch over the side glass (C seam, roof edge, A seam)
    const cr = cabRows(spec), m = cr.length, out = (p, d) => [p[0] + d, p[1], p[2]];
    const belt = []; for (let i = m - 1; i >= 0; i--) belt.push([cr[i][0][0] + 0.004, cr[i][0][1] - 0.008, cr[i][0][2]]);
    push2(P.trim, merge(ribbon(belt, 0.022, 0.012, 0.0, chrome)));
    const arch = [cr[0][0]]; for (let i = 1; i < m - 1; i++) arch.push(cr[i][2]); arch.push(cr[m - 1][0]);
    for (let i = 0; i < arch.length - 1; i++) push2(P.trim, tube(out(arch[i], 0.012), out(arch[i + 1], 0.012), 0.0095, chrome));
    // ---------- rear: slim wrap-around LED tail lamps joined by a chrome bar, ducktail, diffuser + quad tips
    const tl = [[0.93, 0.82, -2.33], [0.9, 0.825, -2.43], [0.84, 0.83, zr - 0.004], [0.55, 0.828, zr - 0.006], [0.24, 0.826, zr - 0.006]];
    push2(P.lamp, merge(ribbon(tl, 0.058, 0.012, 0.004, 0xff1c1c, { chan: CH.TAIL })));
    push2(P.lamp, merge(ribbon(tl.slice(1, 4), 0.01, 0.01, 0.011, 0xff6a5a, { chan: CH.TAIL }, [0.012, 0.012, 0.012])));
    push2(P.trim, merge(ribbon(tl, 0.08, 0.01, -0.003, 0x1a0405)));
    lens(P, 0.4, 0.788, zr - 0.012, 0.13, 0.02, 0.012, 0xf2f2f2, CH.REV);
    P.trim.push(box(0, 0.828, zr - 0.012, 0.48, 0.02, 0.012, chrome));
    const ringR = new T.TorusGeometry(0.038, 0.006, 4, 14); ringR.rotateY(Math.PI); ringR.translate(0, 0.755, zr - 0.012); P.trim.push(prep(ringR, chrome));
    P.trim.push(box(0, 0.62, zr - 0.004, 0.36, 0.18, 0.012, 0x08080a));
    P.decal.push(decal(0, 0.62, zr - 0.012, 0.3, 0.15, '-z', 'plate'));
    const ty = (z, x) => topY(spec, z, x);                                                                     // subtle ducktail lip
    P.paint.push(hexa([[-0.74, ty(-2.475, 0.74) - 0.012, -2.475], [0.74, ty(-2.475, 0.74) - 0.012, -2.475], [0.74, ty(-2.475, 0.74) + 0.016, -2.478], [-0.74, ty(-2.475, 0.74) + 0.016, -2.478],
      [-0.78, ty(-2.39, 0.78) - 0.01, -2.39], [0.78, ty(-2.39, 0.78) - 0.01, -2.39], [0.78, ty(-2.39, 0.78) + 0.003, -2.39], [-0.78, ty(-2.39, 0.78) + 0.003, -2.39]], null));
    P.paint.push(hexa([[-0.06, ty(-2.475, 0) - 0.012, -2.475], [0.06, ty(-2.475, 0) - 0.012, -2.475], [0.06, ty(-2.475, 0) + 0.016, -2.478], [-0.06, ty(-2.475, 0) + 0.016, -2.478],
      [-0.06, ty(-2.39, 0) - 0.01, -2.39], [0.06, ty(-2.39, 0) - 0.01, -2.39], [0.06, ty(-2.39, 0) + 0.003, -2.39], [-0.06, ty(-2.39, 0) + 0.003, -2.39]], null));
    lens(P, 0, ty(-2.475, 0) + 0.004, -2.482, 0.3, 0.01, 0.008, 0xff2020, CH.TAIL, false);                      // third brake light
    P.paint.push(hexa([[-0.86, 0.215, -2.475], [0.86, 0.215, -2.475], [0.84, 0.445, -2.475], [-0.84, 0.445, -2.475],
      [-0.9, 0.215, -2.2], [0.9, 0.215, -2.2], [0.9, 0.445, -2.3], [-0.9, 0.445, -2.3]], null, 'f'));          // lower bumper
    P.trim.push(hexa([[-0.74, 0.2, -2.49], [0.74, 0.2, -2.49], [0.72, 0.31, -2.485], [-0.72, 0.31, -2.485],
      [-0.78, 0.2, -2.3], [0.78, 0.2, -2.3], [0.78, 0.31, -2.3], [-0.78, 0.31, -2.3]], 0x0c0c0e, 'f'));          // diffuser insert
    P.trim.push(box(0, 0.312, -2.487, 1.42, 0.01, 0.012, chrome));
    for (let i = 0; i < 5; i++) P.trim.push(box(-0.3 + i * 0.15, 0.235, -2.47, 0.012, 0.07, 0.06, 0x1a1b1e));  // diffuser fins
    [0.5, 0.66].forEach((x) => {
      push2(P.trim, hexa([[x - 0.065, 0.225, -2.5], [x + 0.065, 0.225, -2.5], [x + 0.06, 0.285, -2.5], [x - 0.06, 0.285, -2.5],
        [x - 0.065, 0.225, -2.4], [x + 0.065, 0.225, -2.4], [x + 0.06, 0.285, -2.4], [x - 0.06, 0.285, -2.4]], chrome, 'f'));
      push2(P.trim, box(x, 0.255, -2.502, 0.11, 0.045, 0.01, 0x030303));
    });
    lens(P, 0.83, 0.37, -2.46, 0.08, 0.02, 0.02, 0xc81010, CH.TAIL);                                          // reflectors
    glow2(P, 0.6, 0.828, zr - 0.06, 0xff2414, 0.55, CH.TAIL, [0, 0, -1]);
    glow2(P, 0.3, 0.826, zr - 0.06, 0xff2414, 0.42, CH.TAIL, [0, 0, -1]);
    glow2(P, 0.88, 0.825, -2.42, 0xff2414, 0.36, CH.TAIL, [0.6, 0, -0.8]);
    glow2(P, 0.4, 0.788, zr - 0.06, 0xffffff, 0.4, CH.REV, [0, 0, -1]);
    P.glows.push({ p: [0, ty(-2.475, 0) + 0.01, -2.52], c: 0xff2414, s: 0.28, ch: CH.TAIL, d: [0, 0.3, -1] });
    // ---------- cabin (seen through the clear glass): tan leather seats, black dash, console, headliner
    const seatF = spec.seats.driver, seatR = spec.seats.rearL;
    [1, -1].forEach((sd) => {
      const x = sd * seatF[0], y = seatF[1], z = seatF[2];
      P.cabin.push(box(x, y - 0.06, z + 0.06, 0.5, 0.12, 0.52, tan));
      P.cabin.push(box(x + 0.22, y - 0.03, z + 0.06, 0.07, 0.12, 0.5, tanD), box(x - 0.22, y - 0.03, z + 0.06, 0.07, 0.12, 0.5, tanD));
      const zb = z - 0.2, yt = y + 0.62, zt = zb - 0.14;
      P.cabin.push(hexa([[x - 0.25, y - 0.02, zb - 0.13], [x + 0.25, y - 0.02, zb - 0.13], [x + 0.2, yt, zt - 0.1], [x - 0.2, yt, zt - 0.1],
        [x - 0.25, y - 0.02, zb], [x + 0.25, y - 0.02, zb], [x + 0.2, yt, zt], [x - 0.2, yt, zt]], tan));
      P.cabin.push(box(x + 0.23, y + 0.28, zb - 0.06, 0.06, 0.5, 0.14, tanD), box(x - 0.23, y + 0.28, zb - 0.06, 0.06, 0.5, 0.14, tanD));
      P.cabin.push(xf(box(0, 0, 0, 0.23, 0.15, 0.085, tanD), [x, yt + 0.1, zt - 0.05], [-0.22, 0, 0]), box(x, yt + 0.02, zt - 0.05, 0.03, 0.06, 0.03, cblk));
      // rear seats
      const xr = sd * seatR[0], yr = seatR[1], zr2 = seatR[2], zbr = zr2 - 0.2, ytr = yr + 0.56, ztr = zbr - 0.2;
      P.cabin.push(box(xr, yr - 0.06, zr2 + 0.05, 0.54, 0.12, 0.5, tan));
      P.cabin.push(hexa([[xr - 0.27, yr - 0.02, zbr - 0.12], [xr + 0.27, yr - 0.02, zbr - 0.12], [xr + 0.22, ytr, ztr - 0.1], [xr - 0.22, ytr, ztr - 0.1],
        [xr - 0.27, yr - 0.02, zbr], [xr + 0.27, yr - 0.02, zbr], [xr + 0.22, ytr, ztr], [xr - 0.22, ytr, ztr]], tan));
      P.cabin.push(xf(box(0, 0, 0, 0.22, 0.12, 0.075, tanD), [xr, ytr + 0.07, ztr - 0.04], [-0.3, 0, 0]));
    });
    P.cabin.push(box(0, seatR[1] - 0.04, seatR[2], 0.2, 0.14, 0.5, tanD));                            // rear middle
    P.cabin.push(box(0, seatF[1] + 0.06, 0.12, 0.2, 0.2, 0.8, cblk), box(0, seatF[1] + 0.17, -0.05, 0.18, 0.03, 0.4, tan)); // console + armrest
    // dash, instrument hood, centre screen, rear-view mirror, parcel shelf
    P.cabin.push(hexa([[-0.86, 0.62, 0.45], [0.86, 0.62, 0.45], [0.86, 0.955, 0.47], [-0.86, 0.955, 0.47],
      [-0.86, 0.62, 1.0], [0.86, 0.62, 1.0], [0.86, 0.88, 1.0], [-0.86, 0.88, 1.0]], cblk));
    P.cabin.push(box(0.37, 0.975, 0.56, 0.4, 0.05, 0.2, cblk), box(0.37, 0.955, 0.465, 0.36, 0.06, 0.012, 0x0e1622));
    P.cabin.push(box(0, 0.97, 0.5, 0.34, 0.11, 0.025, 0x0b0d12), box(0, 0.62, 0.42, 0.2, 0.3, 0.06, cgry));
    P.cabin.push(box(0, 1.315, 0.33, 0.22, 0.055, 0.02, cblk));
    P.cabin.push(hexa([[-0.84, 0.94, -1.92], [0.84, 0.94, -1.92], [0.84, 0.95, -1.92], [-0.84, 0.95, -1.92],
      [-0.84, 0.92, -1.36], [0.84, 0.92, -1.36], [0.84, 0.93, -1.36], [-0.84, 0.93, -1.36]], cblk));
    // headliner: the roof's underside, so a low look through the side glass never sees the sky through the roof
    const hr = cabRows(spec).map((row) => row.map((p) => [p[0] * 0.985, p[1] - 0.03, p[2], C(0x2e2d2b)]));
    P.cabin.push(flip(loft(hr, 1, m - 2, 2, 4)));
  }

  const CIV_COLORS = [0x2ec4b6, 0xff6fae, 0xf3f0ea, 0x9ff0c8, 0xb48cff, 0x5ec8ff, 0xff7f6b, 0xf2e3b6, 0xb9c0c9, 0x16161c, 0x1f3c88, 0x7a1f3d, 0x19b5c9, 0x3a3f4a, 0xffd23f, 0x6a2c91];
  let carSeed = 1;
  function specFor(kind) {
    let spec;
    if (kind === 'sports') spec = specSports();
    else if (kind === 'police') {
      spec = specSedan(); spec.wheelStyle = 'police'; spec.twoTone = true; spec.splits = [-0.86, 0.96];
      spec.colorFn = (z, part) => (part === 'side' && z > -0.86 && z < 0.96) ? 0xeeeeea : 0x0d0d10;
      spec.roofColor = 0xeeeeea; spec.H = 1.6;
    } else if (kind === 'taxi') { spec = specSedan(); spec.H = 1.6; }
    else if (kind === 'van') spec = specVan();
    else if (kind === 'coupe') spec = specCoupe();
    else if (kind === 'lux') spec = specLux();
    else spec = specSedan();
    return spec;
  }
  // geometry is built once per kind/variant and shared by every car of that kind
  function carGeometry(kind, variant) {
    const key = 'car_' + kind + '_' + variant;
    if (GEO[key]) return GEO[key];
    const spec = specFor(kind), P = kit();
    const sh = shell(spec);
    sh.paint.forEach((g) => P.paint.push(g)); sh.glass.forEach((g) => P.glass.push(g));
    if (kind === 'sports') buildSports(P, spec);
    else if (kind === 'police') buildPolice(P, spec);
    else if (kind === 'taxi') buildTaxi(P, spec);
    else if (kind === 'coupe') buildCoupe(P, spec);
    else if (kind === 'van') buildVan(P, spec, variant === 1);
    else if (kind === 'lux') buildLux(P, spec);
    else buildSedanDetails(P, spec, {});
    const m = (list) => (list.length ? merge(list) : null);
    const G = { paint: m(P.paint), trim: m(P.trim), glass: m(P.glass), lamp: m(P.lamp), decal: m(P.decal), glow: glowGeo(P.glows), cabin: m(P.cabin) };
    GEO[key] = { spec: spec, G: G };
    return GEO[key];
  }
  function car(kind, opts) {
    if (!T) throw new Error('HModels.init(THREE) first');
    opts = opts || {};
    if (kind === 'nox') { // chapter 3, mission 3: the HD hypercar (hd.js) once HHD.load is done, else a black 'sports'
      if (window.HHD && HHD.ready && HHD.car) { const hn = HHD.car('nox', opts); if (hn) return hn; }
      kind = 'sports'; opts = Object.assign({}, opts, { color: opts.color === undefined ? 0x111114 : opts.color });
    }
    if (['sports', 'police', 'sedan', 'taxi', 'van', 'coupe', 'lux'].indexOf(kind) < 0) kind = 'sedan';
    if (kind === 'lux') { // the crew car: never consumes the traffic colour sequence
      const rl = assemble(kind, carGeometry(kind, 0).spec, carGeometry(kind, 0).G, opts.color === undefined ? 0x15161a : opts.color);
      if (opts.lights) rl.setLights(true);
      return rl;
    }
    const r = rng(opts.seed !== undefined ? Math.imul((opts.seed | 0) + 101, 2654435761) : Math.imul(carSeed++, 2246822519));
    let color = opts.color, variant = 0;
    if (kind === 'sports') { if (color === undefined) color = 0xc40a12; }
    else if (kind === 'police') color = 0xffffff;
    else if (kind === 'taxi') { if (color === undefined) color = 0xffc21a; }
    else if (color === undefined) color = pick(r, CIV_COLORS);
    if (kind === 'van') variant = r() < 0.55 ? 1 : 0;
    const built = carGeometry(kind, variant);
    const rig = assemble(kind, built.spec, built.G, color);
    if (opts.lights) rig.setLights(true);
    return rig;
  }

  // ================================================================= people
  // one SkinnedMesh per person (rigid, segmented skinning = 1 draw call). Bones:
  const BN = { root: 0, hips: 1, spine: 2, head: 3, uArmL: 4, fArmL: 5, uArmR: 6, fArmR: 7, thighL: 8, shinL: 9, thighR: 10, shinR: 11 };
  const BIND = { hips: 0.95, spine: 1.02, head: 1.47, shoulderX: 0.195, shoulderY: 1.41, elbowY: 1.125, wristY: 0.875, hipX: 0.095, hipY: 0.93, kneeY: 0.505 };
  function skinned(g, bone) {
    const n = g.attributes.position.count, si = new Float32Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { si[i * 4] = bone; sw[i * 4] = 1; }
    g.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
    return g;
  }
  // limb segment: tapered open cylinder from a to b (points [x,y,z]), radii ra/rb, depth squash
  function limb(a, b, ra, rb, seg, color, bone, sq) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const g = new T.CylinderGeometry(rb, ra, len, seg, 1, true);
    if (sq) g.scale(1, 1, sq);
    const dir = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
    g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(q));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return skinned(prep(g, color), bone);
  }
  function ball(c, r, color, bone, sx, sy, sz, ws, hs) {
    const g = new T.SphereGeometry(r, ws || 6, hs || 4);
    g.scale(sx || 1, sy || 1, sz || 1); g.translate(c[0], c[1], c[2]);
    return skinned(prep(g, color), bone);
  }
  function sbox(cx, cy, cz, sx, sy, sz, color, bone, skip) { return skinned(box(cx, cy, cz, sx, sy, sz, color, skip), bone); }
  // torso-like loft: rows [y, halfWidth, front, back] bottom->top
  function trunk(rows, color, bone, colorFn) {
    const R = rows.map((r) => {
      const y = r[0], hw = r[1], f = r[2], b = r[3];
      const c = (k) => C(colorFn ? colorFn(y, k) : color);
      return [[0, y, f, c(0)], [hw * 0.78, y, f * 0.86, c(1)], [hw, y, 0, c(2)], [hw * 0.8, y, -b * 0.86, c(3)], [0, y, -b, c(4)]];
    });
    return skinned(loft(R, 0, R.length - 1, 0, 4), bone);
  }
  function shoe(x, color, sole, bone) {
    const z0 = -0.075, z1 = 0.185, y0 = 0.0, w = 0.05;
    const top = hexa([[x - w, y0 + 0.02, z0], [x + w, y0 + 0.02, z0], [x + w * 0.95, 0.085, z0 + 0.01], [x - w * 0.95, 0.085, z0 + 0.01],
      [x - w * 0.8, y0 + 0.02, z1], [x + w * 0.8, y0 + 0.02, z1], [x + w * 0.7, 0.05, z1 - 0.02], [x - w * 0.7, 0.05, z1 - 0.02]], color, 'b');
    const so = box(x, 0.012, (z0 + z1) / 2 + 0.003, w * 2.05, 0.024, z1 - z0 + 0.012, sole);
    return [skinned(top, bone), skinned(so, bone)];
  }
  const SKIN = [0xf3cfb3, 0xe8b48f, 0xd29a70, 0xb07a52, 0x8a5a3a, 0x5e3d28];
  const HAIR = [0x120d0a, 0x24170f, 0x3e2717, 0x6d4a2a, 0xb08850, 0x7a7670];
  const SHIRTS = [0xff8fb8, 0x6fe0cf, 0x8cc6ff, 0xfff09a, 0xc9a8ff, 0xf4f1ea, 0xff9f80, 0x9ff0b4, 0xffcfe0, 0x30d0c8, 0xffb347, 0x7a8cff];
  const BOTTOMS = [0xd8c7a0, 0xf0eee8, 0x3b4f7a, 0x2a2f3a, 0x9a8a6a, 0x46566e];
  function outfitFor(kind, seed) {
    if (kind === 'hero') return { skin: 0xe0ac85, hair: 0x15100c, hairStyle: 'slick', top: 0x17181d, sleeve: 0x17181d, fore: 0x17181d, pants: 0x121317, thighLow: 0x121317, shin: 0x121317, shoes: 0x0b0b0c, sole: 0x050505, glasses: true, suit: true, build: 1.04, height: 1.0 };
    if (kind === 'hacker') return { skin: 0xd9a27a, hair: 0x1c130d, hairStyle: 'curly', top: 0x1b2238, sleeve: 0x1b2238, fore: 0x1b2238, pants: 0x2b3550, thighLow: 0x2b3550, shin: 0x2b3550, shoes: 0xe9e9e6, sole: 0x9a9a9a, hoodie: true, build: 0.95, height: 0.97 };
    if (kind === 'cop') return { skin: pick(rng(seed + 11), SKIN), hair: 0x1a120c, hairStyle: 'buzz', top: 0x24345e, sleeve: 0x24345e, fore: 0x24345e, pants: 0x161d33, thighLow: 0x161d33, shin: 0x161d33, shoes: 0x0a0a0a, sole: 0x050505, cop: true, hat: 'police', build: 1.06, height: 1.0 };
    const r = rng((seed >>> 0) * 2654435761 + 7);
    const fem = r() < 0.45, skin = pick(r, SKIN), top = pick(r, SHIRTS), bottom = pick(r, BOTTOMS);
    const tank = r() < 0.3, shorts = r() < 0.55;
    const o = {
      skin: skin, hair: pick(r, HAIR), hairStyle: fem ? (r() < 0.7 ? 'long' : 'bun') : pick(r, ['short', 'short', 'buzz', 'bald', 'curly']),
      top: top, sleeve: tank ? skin : top, fore: skin, pants: bottom, thighLow: shorts ? skin : bottom, shin: shorts ? skin : bottom,
      shoes: pick(r, [0xf2f2f0, 0x222226, 0xc8a070, 0xff6f9a, 0x6ad0ff]), sole: 0xdcdcd8, glasses: r() < 0.3,
      hat: r() < 0.22 ? 'cap' : null, hatColor: pick(r, SHIRTS), fem: fem,
      build: fem ? 0.9 : lerp(0.97, 1.12, r()), height: fem ? lerp(0.9, 0.97, r()) : lerp(0.95, 1.04, r()),
      stripe: r() < 0.35 ? pick(r, SHIRTS) : null,
    };
    return o;
  }
  // ---- chapter 3: the crew (accents match the UI: Yoav gold, Hadar mint, Ido blue)
  const CREW_KINDS = ['yoav', 'hadar', 'ido'];
  const CREW_ACCENT = { yoav: 0xffd23f, hadar: 0x5cf2a8, ido: 0x4da3ff };
  function crewOutfit(kind, masked) {
    let o;
    if (kind === 'yoav') { // the brain: white button-up (open collar, rolled sleeves), grey slacks, brown belt, curls, beard, round specs
      const skin = 0xae7a54;
      o = { skin: skin, hair: 0x0c0907, hairStyle: 'curlyTop', beard: 0x15100c, brows: 0x0c0907, specs: 0x2a221c,
        top: 0xf3f1ec, sleeve: 0xf3f1ec, fore: skin, pants: 0x5d5f64, thighLow: 0x5d5f64, shin: 0x5d5f64,
        shoes: 0x2e2016, sole: 0x120c08, shirt: true, rolled: true, belt: 0x5c3a1f, buckle: 0xc2c5ca, watch: 0x111113,
        build: 1.02, height: 1.0 };
    } else if (kind === 'hadar') { // the muscle: charcoal-green hoodie with a gold chest logo, black cargo shorts, bare shins
      const skin = 0xefc0a5;
      o = { skin: skin, hair: 0x86603e, hairStyle: 'tousled', brows: 0x6a4a30,
        top: 0x2e3632, sleeve: 0x2e3632, fore: 0x2e3632, pants: 0x1b1c1e, thighLow: 0x1b1c1e, shin: skin,
        shoes: 0x131315, sole: 0xe2e0da, socks: 0xecece8, hoodie: true, hoodCol: 0x2a322e, stringCol: 0x232a26, pocketCol: 0x29312d, cuffCol: 0x262d29,
        logo: 0xd0aa48, shortsHem: true, cargo: 0x242528, watch: 0x111113, build: 0.94, height: 0.965 };
    } else { // ido, the driver: sage tee with a black round chest emblem, dark navy-black jeans, short faded hair
      const skin = 0xe8c2a1;
      o = { skin: skin, hair: 0x2b1d13, hairStyle: 'fade', brows: 0x2b1d13,
        top: 0xa3ae9c, sleeve: 0xa3ae9c, fore: skin, pants: 0x1b2030, thighLow: 0x1b2030, shin: 0x1b2030,
        shoes: 0x121214, sole: 0xdcdcd6, shortSleeve: true, tee: true, emblem: 0x0d0d0f, emblemMark: 0xc9d0c2, watch: 0x111113,
        build: 1.0, height: 1.01 };
    }
    if (masked) Object.assign(o, { // heist kit: black tactical clothes, plate carrier, balaclava, gloves, boots
      masked: true, top: 0x17181b, sleeve: 0x17181b, fore: 0x17181b, pants: 0x151619, thighLow: 0x151619, shin: 0x151619,
      shoes: 0x0b0b0c, sole: 0x050505, hands: 0x0d0d0f, balaclava: 0x0e0f11, vest: 0x25282d, patch: 0xc8ccd1, pouch: 0x2c2f35,
      boots: true, kneePads: 0x1f2125, belt: 0x0c0c0d, buckle: 0x3c3e42, holster: 0x0b0b0c, tape: CREW_ACCENT[kind],
      shirt: false, rolled: false, hoodie: false, shortSleeve: false, tee: false, emblem: null, logo: null, watch: null, beard: null,
      hairStyle: 'bald', shortsHem: false, cargo: null, socks: null, helmet: kind === 'hadar' ? 0x2c302a : null,
    });
    o.crew = kind; o.accent = CREW_ACCENT[kind]; o.fem = false;
    return o;
  }
  // a point on the (deformed) head surface: azimuth a (0 = front, +pi/2 = the person's left), polar th (0 = top), scale s
  function headPoint(a, th, s) {
    let x = 0.1 * Math.sin(a) * Math.sin(th), y = 0.1 * Math.cos(th), z = 0.1 * Math.cos(a) * Math.sin(th);
    if (y < 0) { x *= 1 + y * 1.6; z *= 1 + y * 0.6; }
    if (z < 0) z *= 0.92;
    return [x * 0.92 * s, y * 1.12 * s + 1.615, z * s + 0.012];
  }
  // a smooth shell hugging the head (beard, balaclava, helmet): a0..a1 azimuth, th0/th1 polar limits (numbers or fn(a))
  function headShell(a0, a1, nA, th0, th1, nT, s, color) {
    const pos = [], idx = [];
    for (let i = 0; i <= nT; i++) for (let j = 0; j <= nA; j++) {
      const a = lerp(a0, a1, j / nA), t0 = typeof th0 === 'function' ? th0(a) : th0, t1 = typeof th1 === 'function' ? th1(a) : th1;
      const p = headPoint(a, lerp(t0, t1, i / nT), typeof s === 'function' ? s(a) : s); pos.push(p[0], p[1], p[2]);
    }
    for (let i = 0; i < nT; i++) for (let j = 0; j < nA; j++) {
      const p = i * (nA + 1) + j, q = p + nA + 1;
      idx.push(p, p + 1, q, p + 1, q + 1, q);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
    // make sure it faces away from the head centre
    const n = g.attributes.normal, mid = Math.floor(pos.length / 6);
    const dx = pos[mid * 3], dy = pos[mid * 3 + 1] - 1.615, dz = pos[mid * 3 + 2] - 0.012;
    if (n.getX(mid) * dx + n.getY(mid) * dy + n.getZ(mid) * dz < 0) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } g.computeVertexNormals(); }
    return skinned(prep(g, color), BN.head);
  }
  function crewHair(o, out) {
    const H = BN.head, st = o.hairStyle;
    if (st === 'curlyTop') { // a big rounded mop of tight black curls on top, short at the sides
      const cap = new T.SphereGeometry(0.106, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.52);
      cap.rotateX(-0.36); cap.scale(0.95, 1.1, 1.06); cap.translate(0, 1.628, -0.006);
      out.push(skinned(prep(cap, o.hair), H));
      const cy = 1.695, rx = 0.1, ry = 0.072, rz = 0.112;
      out.push(ball([0, cy, -0.004], 0.1, o.hair, H, 1.0, 0.68, 1.1, 10, 6));
      const r = rng(131);
      for (let i = 0; i < 34; i++) {
        const a = r() * Math.PI * 2, side = Math.abs(Math.sin(a)), el = Math.sqrt(r()) * (1.25 - 0.35 * side);
        const dx = Math.sin(a) * Math.sin(el), dy = Math.cos(el), dz = Math.cos(a) * Math.sin(el);
        const g = new T.IcosahedronGeometry(0.022 + r() * 0.014, 0);
        g.translate(dx * rx, cy + dy * ry + (dz > 0.3 ? 0.008 : 0), dz * rz - 0.004);
        out.push(skinned(prep(g, i % 3 ? o.hair : 0x1d1612), H));
      }
    } else if (st === 'tousled') { // short, messy light-brown hair pushed forward into a fringe
      const cap = new T.SphereGeometry(0.108, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
      cap.rotateX(-0.4); cap.scale(0.95, 1.1, 1.06); cap.translate(0, 1.628, -0.004);
      out.push(skinned(prep(cap, o.hair), H));
      out.push(ball([0, 1.69, 0.0], 0.092, o.hair, H, 1.0, 0.52, 1.1, 9, 5));
      const r = rng(57);
      for (let i = 0; i < 16; i++) {
        const a = r() * Math.PI * 2, el = 0.1 + r() * 0.9, rad = 0.098;
        const g = new T.ConeGeometry(0.024, 0.04 + r() * 0.015, 4);
        const dir = new T.Vector3(Math.sin(a) * Math.sin(el) * 0.6, 0.55, Math.cos(a) * Math.sin(el) * 0.4 + 0.9).normalize();
        g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir)));
        g.translate(Math.sin(a) * Math.sin(el) * rad * 0.95, 1.665 + Math.cos(el) * rad * 0.62, Math.cos(a) * Math.sin(el) * rad * 1.06);
        out.push(skinned(prep(g, i % 4 ? o.hair : 0x9c7452), H));
      }
      [-0.04, 0.0, 0.04].forEach((x) => out.push(ball([x, 1.69 - Math.abs(x) * 0.35, 0.09], 0.032, o.hair, H, 1.15, 0.5, 0.8, 6, 4)));
    } else if (st === 'fade') { // short dark top, faded sides, a small front quiff
      const side = new T.Color(o.hair).lerp(new T.Color(o.skin), 0.22).getHex();
      const cap = new T.SphereGeometry(0.103, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.48);
      cap.rotateX(-0.42); cap.scale(0.95, 1.12, 1.06); cap.translate(0, 1.627, -0.004);
      out.push(skinned(prep(cap, side), H));
      const top = new T.SphereGeometry(0.1, 12, 5, 0, Math.PI * 2, 0, Math.PI * 0.36);
      top.rotateX(-0.25); top.scale(0.96, 1.05, 1.08); top.translate(0, 1.645, 0.0);
      out.push(skinned(prep(top, o.hair), H));
      out.push(ball([0, 1.716, 0.058], 0.04, o.hair, H, 1.5, 0.55, 0.9, 7, 4));
    }
  }
  function roundSpecs(col, out) { // thin round frames with clear lenses
    const H = BN.head, y = 1.629, z = 0.117;
    [1, -1].forEach((sd) => {
      const rim = new T.TorusGeometry(0.0215, 0.0027, 4, 14); rim.translate(sd * 0.041, y, z);
      out.push(skinned(prep(rim, col), H));
      out.push(skinned(hexa([[sd * 0.0625 - 0.002, y - 0.002, z - 0.004], [sd * 0.0625 + 0.002, y - 0.002, z - 0.004], [sd * 0.0625 + 0.002, y + 0.002, z - 0.004], [sd * 0.0625 - 0.002, y + 0.002, z - 0.004],
        [sd * 0.094 - 0.002, y + 0.004, 0.004], [sd * 0.094 + 0.002, y + 0.004, 0.004], [sd * 0.094 + 0.002, y + 0.008, 0.004], [sd * 0.094 - 0.002, y + 0.008, 0.004]], col), H));
    });
    out.push(sbox(0, y + 0.006, z + 0.001, 0.02, 0.004, 0.004, col, H));
  }
  function crewHead(o, out) {
    const H = BN.head;
    if (o.beard) { // short full beard: cheeks, jaw, chin and moustache in one shell; lips drawn over it
      const A = Math.PI * 0.45;
      // o.beardJaw: a trimmed jaw-line beard (clean cheeks, a moustache, sideburns that climb only by the ears)
      const s = o.beardS || 1.07, top = o.beardJaw ? (a) => { const u = Math.abs(a) / A; return Math.PI * (0.588 + 0.068 * smooth01((u - 0.2) / 0.14) - 0.2 * smooth01((u - 0.7) / 0.28)); } : (a) => Math.PI * (0.585 - 0.145 * smooth01((Math.abs(a) / A - 0.15) / 0.8));
      out.push(headShell(-A, A, 14, top, Math.PI * 0.94, 6, s, o.beard));
      if (o.beardFade) out.push(headShell(-A, A, 14, (a) => top(a) - Math.PI * 0.03 * smooth01((Math.abs(a) / A - 0.2) / 0.5), top, 2, 1 + (s - 1) * 0.55, mixHex(o.beard, o.skin, 0.5)));   // a trimmed beard thins out up the cheeks
      const th = Math.acos(clamp((1.566 - 1.615) / (0.112 * s), -1, 1)), pz = headPoint(0, th, s)[2];
      out.push(sbox(0, 1.566, pz + 0.002, 0.036, 0.011, 0.012, 0x7a463a, H));
    }
    if (o.balaclava) { // full head cover with an eye slit
      const As = Math.PI * 0.22, s = 1.045, tTop = Math.PI * 0.409, tBot = Math.PI * 0.508;
      out.push(headShell(As, Math.PI * 2 - As, 18, 0.0, Math.PI * 0.93, 10, s, o.balaclava));
      out.push(headShell(-As, As, 6, 0.0, tTop, 5, s, o.balaclava));
      out.push(headShell(-As, As, 6, tBot, Math.PI * 0.93, 6, s, o.balaclava));
    }
    if (o.helmet) { // high-cut ballistic helmet with side rails, a NVG shroud, chin strap and an ID tape strip
      const edge = (a) => Math.PI * (0.4 - 0.05 * Math.pow(Math.max(0, Math.cos(a)), 2) + 0.16 * Math.pow(Math.max(0, -Math.cos(a)), 2));
      out.push(headShell(0, Math.PI * 2, 20, 0.0, edge, 6, 1.21, o.helmet));
      // rim: a band facing down between the shell and the head
      const pos = [], idx = [], nA = 20;
      for (let j = 0; j <= nA; j++) { const a = j / nA * Math.PI * 2, p0 = headPoint(a, edge(a), 1.21), p1 = headPoint(a, edge(a) - 0.04, 1.08); pos.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]); }
      for (let j = 0; j < nA; j++) { const p = j * 2; idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
      const rim = new T.BufferGeometry(); rim.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); rim.setIndex(idx); rim.computeVertexNormals();
      if (rim.attributes.normal.getY(0) > 0) { const ix = rim.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } rim.computeVertexNormals(); }
      out.push(skinned(prep(rim, 0x1b1d1a), H));
      [1, -1].forEach((sd) => {
        const p = headPoint(sd * Math.PI / 2, Math.PI * 0.36, 1.25);
        out.push(sbox(p[0], p[1], p[2] + 0.005, 0.014, 0.026, 0.13, 0x151614, H));
        const a = headPoint(sd * Math.PI * 0.47, Math.PI * 0.42, 1.12), b = headPoint(sd * Math.PI * 0.2, Math.PI * 0.86, 1.07);
        out.push(skinned(hexa([[a[0] - 0.004, a[1], a[2] - 0.008], [a[0] + 0.004, a[1], a[2] - 0.008], [a[0] + 0.004, a[1], a[2] + 0.008], [a[0] - 0.004, a[1], a[2] + 0.008],
          [b[0] - 0.004, b[1], b[2] - 0.008], [b[0] + 0.004, b[1], b[2] - 0.008], [b[0] + 0.004, b[1], b[2] + 0.008], [b[0] - 0.004, b[1], b[2] + 0.008]], 0x0c0c0c), H));
      });
      const f = headPoint(0, Math.PI * 0.27, 1.24); out.push(sbox(f[0], f[1], f[2], 0.06, 0.036, 0.022, 0x161715, H));
      const bk = headPoint(Math.PI, Math.PI * 0.34, 1.215); out.push(sbox(bk[0], bk[1], bk[2] - 0.004, 0.075, 0.022, 0.012, o.tape || 0xffffff, H));
    } else if (o.tape && o.balaclava) { // ID tape across the back of the balaclava
      const bk = headPoint(Math.PI, Math.PI * 0.3, 1.05); out.push(sbox(bk[0], bk[1], bk[2] - 0.004, 0.06, 0.016, 0.01, o.tape, H));
    }
    if (o.specs) roundSpecs(o.specs, out);
  }
  function smooth01(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function headParts(o, out) {
    const H = BN.head, hc = [0, 1.615, 0.012];
    const head = new T.SphereGeometry(0.1, 10, 8);
    const hp = head.attributes.position;
    for (let i = 0; i < hp.count; i++) { // gentle jaw taper + flatter back
      const y = hp.getY(i), z = hp.getZ(i);
      if (y < 0) { hp.setX(i, hp.getX(i) * (1 + y * 1.6)); hp.setZ(i, z * (1 + y * 0.6)); }
      if (z < 0) hp.setZ(i, hp.getZ(i) * 0.92);
    }
    head.scale(0.92, 1.12, 1.0); head.translate(hc[0], hc[1], hc[2]);
    out.push(skinned(prep(head, o.skin), H));
    const bal = o.balaclava, cover = bal || o.skin;
    out.push(limb([0, 1.44, -0.005], [0, 1.56, 0.0], 0.052, 0.047, 7, cover, H));
    out.push(ball([0.093, 1.612, 0.0], 0.022, cover, H, 0.5, 1.2, 0.9, 5, 3), ball([-0.093, 1.612, 0.0], 0.022, cover, H, 0.5, 1.2, 0.9, 5, 3)); // ears
    if (bal) out.push(skinned(hexa([[-0.016, 1.582, 0.1], [0.016, 1.582, 0.1], [0.011, 1.632, 0.1], [-0.011, 1.632, 0.1],
      [-0.013, 1.582, 0.126], [0.013, 1.582, 0.126], [0.006, 1.614, 0.117], [-0.006, 1.614, 0.117]], bal, 'k'), H)); // covered nose
    else out.push(skinned(hexa([[-0.012, 1.585, 0.1], [0.012, 1.585, 0.1], [0.008, 1.63, 0.1], [-0.008, 1.63, 0.1],
      [-0.01, 1.585, 0.122], [0.01, 1.585, 0.122], [0.004, 1.615, 0.112], [-0.004, 1.615, 0.112]], o.skin, 'k'), H)); // nose
    if (o.glasses) {
      out.push(sbox(0, 1.637, 0.104, 0.175, 0.012, 0.012, 0x0a0a0c, H));
      out.push(sbox(0.042, 1.628, 0.108, 0.068, 0.04, 0.012, 0x050507, H), sbox(-0.042, 1.628, 0.108, 0.068, 0.04, 0.012, 0x050507, H));
      out.push(sbox(0.088, 1.632, 0.05, 0.008, 0.01, 0.11, 0x0a0a0c, H), sbox(-0.088, 1.632, 0.05, 0.008, 0.01, 0.11, 0x0a0a0c, H));
    } else {
      out.push(sbox(0.037, 1.63, 0.1, 0.024, 0.012, 0.01, 0x17110e, H), sbox(-0.037, 1.63, 0.1, 0.024, 0.012, 0.01, 0x17110e, H));
      if (o.crew) { if (!bal) out.push(sbox(0.038, 1.652, 0.1, 0.036, 0.011, 0.012, o.brows || o.hair, H), sbox(-0.038, 1.652, 0.1, 0.036, 0.011, 0.012, o.brows || o.hair, H)); }
      else out.push(sbox(0.038, 1.652, 0.099, 0.034, 0.008, 0.01, o.hair, H), sbox(-0.038, 1.652, 0.099, 0.034, 0.008, 0.01, o.hair, H));
    }
    if (!bal && !o.beard) out.push(sbox(0, 1.565, 0.095, 0.04, 0.008, 0.01, 0xa0645a, H)); // mouth hint
    if (o.crew) { crewHead(o, out); if (!bal) crewHair(o, out); }
    // hair
    const st = o.hairStyle;
    if (st !== 'bald' && !o.crew) {
      const thetaLen = st === 'buzz' ? Math.PI * 0.46 : Math.PI * 0.56;
      const slick = st === 'slick';
      const cap = new T.SphereGeometry(st === 'buzz' ? 0.103 : 0.109, 10, 5, 0, Math.PI * 2, 0, slick ? Math.PI * 0.5 : thetaLen);
      cap.rotateX(slick ? -0.62 : -0.42); cap.scale(0.95, slick ? 1.02 : 1.12, 1.06); cap.translate(0, slick ? 1.636 : 1.627, slick ? -0.008 : -0.004);
      out.push(skinned(prep(cap, o.hair), H));
      if (slick) out.push(ball([0, 1.705, -0.01], 0.082, o.hair, H, 1.08, 0.5, 1.28, 7, 4));
      if (st === 'curly') {
        const rr = rng(77);
        for (let i = 0; i < 9; i++) {
          const a = i / 9 * Math.PI * 2, rad = 0.06 + rr() * 0.03;
          const g = new T.IcosahedronGeometry(0.036 + rr() * 0.012, 0);
          const front = Math.sin(a) > 0.3;
          g.translate(Math.cos(a) * rad, 1.705 + rr() * 0.03 + (front ? 0.022 : 0), Math.sin(a) * rad - (front ? 0.03 : 0.005));
          out.push(skinned(prep(g, o.hair), H));
        }
        out.push(ball([0, 1.725, 0.0], 0.065, o.hair, H, 1.2, 0.7, 1.2, 7, 4));
      }
      if (st === 'long') out.push(skinned(hexa([[-0.1, 1.38, -0.09], [0.1, 1.38, -0.09], [0.11, 1.66, -0.07], [-0.11, 1.66, -0.07],
        [-0.09, 1.4, -0.03], [0.09, 1.4, -0.03], [0.1, 1.66, 0.0], [-0.1, 1.66, 0.0]], o.hair), H));
      if (st === 'bun') out.push(ball([0, 1.7, -0.1], 0.05, o.hair, H, 1, 1, 1, 6, 4));
    }
    if (o.hat === 'police') {
      out.push(limb([0, 1.69, 0.0], [0, 1.76, -0.005], 0.112, 0.122, 10, 0x1b2644, H));
      out.push(sbox(0, 1.763, -0.003, 0.25, 0.012, 0.25, 0x1b2644, H));
      out.push(sbox(0, 1.69, 0.12, 0.17, 0.012, 0.08, 0x060608, H));
      out.push(sbox(0, 1.705, 0.113, 0.21, 0.016, 0.012, 0xc9a24a, H));
      out.push(sbox(0, 1.735, 0.12, 0.035, 0.04, 0.01, 0xe0c060, H));
    } else if (o.hat === 'cap') {
      const cap = new T.SphereGeometry(0.113, 10, 4, 0, Math.PI * 2, 0, Math.PI * 0.5);
      cap.scale(0.97, 0.85, 1.05); cap.translate(0, 1.655, 0.0);
      out.push(skinned(prep(cap, o.hatColor), H));
      out.push(sbox(0, 1.662, 0.14, 0.15, 0.012, 0.09, o.hatColor, H));
    }
  }
  function bodyParts(o, out) {
    const sx = BIND.shoulderX, sy = BIND.shoulderY, ey = BIND.elbowY, wy = BIND.wristY, hx = BIND.hipX, hy = BIND.hipY, ky = BIND.kneeY;
    const fem = o.fem;
    // torso (spine)
    const topFn = (y, k) => {
      return o.top;
    };
    const sh = fem ? 0.178 : 0.205;
    const TR = [[1.0, 0.152, 0.095, 0.09], [1.12, fem ? 0.13 : 0.148, 0.1, 0.092], [1.28, sh * 0.9, fem ? 0.122 : 0.118, 0.104],
      [1.39, sh, 0.1, 0.092], [1.445, sh * 0.78, 0.07, 0.07], [1.485, 0.07, 0.05, 0.05]];
    out.push(trunk(TR, o.top, BN.spine, topFn));
    const trAt = (y) => { // interpolated torso row at height y
      for (let i = 1; i < TR.length; i++) if (y <= TR[i][0]) { const a = TR[i - 1], b = TR[i], t = (y - a[0]) / (b[0] - a[0]); return [y, lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; }
      return TR[TR.length - 1];
    };
    // a strip lying on the chest front between x = w0(y)..w1(y), mirrored
    const chestStrip = (ys, w0, w1, lift, color) => {
      const rows = ys.map((y) => { const r = trAt(y), z0 = r[2] * (1 - 0.14 * Math.pow(w0(y) / (r[1] * 0.78), 2)) + lift, z1 = r[2] * (1 - 0.14 * Math.pow(w1(y) / (r[1] * 0.78), 2)) + lift;
        return [[w0(y), y, z0, C(color)], [w1(y), y, z1, C(color)]]; });
      return skinned(loft(rows, 0, rows.length - 1, 0, 1), BN.spine);
    };
    if (o.stripe) { const b0 = trAt(1.215), b1 = trAt(1.265); out.push(trunk([[1.215, b0[1] + 0.004, b0[2] + 0.004, b0[3] + 0.004], [1.265, b1[1] + 0.004, b1[2] + 0.004, b1[3] + 0.004]], o.stripe, BN.spine)); }
    if (o.suit) { // white shirt V, jacket lapels, collar, skirt
      const vy = [1.17, 1.24, 1.31, 1.38, 1.44], vw = (y) => Math.max(0, (y - 1.17) / 0.27) * 0.064;
      out.push(chestStrip(vy, () => 0, vw, 0.004, 0xf2f2f0));
      out.push(chestStrip(vy, vw, (y) => vw(y) + 0.03 + (y - 1.17) * 0.06, 0.007, 0x2a2b33));
      out.push(skinned(hexa([[-0.06, 1.44, 0.03], [0.06, 1.44, 0.03], [0.055, 1.5, 0.035], [-0.055, 1.5, 0.035],
        [-0.065, 1.44, 0.075], [0.065, 1.44, 0.075], [0.05, 1.49, 0.06], [-0.05, 1.49, 0.06]], 0xf4f4f2, 'b'), BN.spine));
      out.push(sbox(0, 1.06, 0.098, 0.03, 0.012, 0.01, 0x9aa0a8, BN.spine));
      out.push(trunk([[0.9, 0.168, 0.108, 0.1], [1.04, 0.158, 0.104, 0.096]], o.top, BN.hips, (y, k) => (k === 0 ? 0x101115 : o.top)));
    }
    if (o.hoodie) { // hood bunched behind the neck, drawstrings, kangaroo pocket
      const hood = new T.TorusGeometry(0.1, 0.045, 5, 10, Math.PI * 1.25);
      hood.rotateX(Math.PI / 2); hood.rotateY(Math.PI * 0.125 + Math.PI); hood.scale(1.05, 1, 0.9); hood.translate(0, 1.46, -0.02);
      out.push(skinned(prep(hood, o.hoodCol || 0x1f2842), BN.spine));
      const sc = o.stringCol || 0xe8e8e8;
      out.push(sbox(0.03, 1.34, 0.112, 0.008, 0.11, 0.008, sc, BN.spine), sbox(-0.03, 1.34, 0.112, 0.008, 0.11, 0.008, sc, BN.spine));
      out.push(sbox(0, 1.12, 0.1, 0.2, 0.1, 0.012, o.pocketCol || 0x161d31, BN.spine));
      out.push(trunk([[0.94, 0.158, 0.1, 0.095], [1.03, 0.155, 0.103, 0.095]], o.top, BN.hips));
    }
    if (o.cop) { // belt, badge, shoulder patches, radio
      out.push(trunk([[1.0, 0.158, 0.104, 0.098], [1.055, 0.156, 0.104, 0.098]], 0x0a0a0b, BN.hips));
      out.push(sbox(0, 1.028, 0.106, 0.045, 0.035, 0.01, 0xd8b04a, BN.hips));
      out.push(sbox(0.08, 1.33, 0.112, 0.04, 0.05, 0.01, 0xe0c060, BN.spine));
      out.push(sbox(-0.07, 1.36, 0.108, 0.04, 0.06, 0.02, 0x0c0c0c, BN.spine));
      out.push(sbox(0.13, 1.025, 0.04, 0.05, 0.09, 0.07, 0x0c0c0c, BN.hips));
    }
    if (o.crew) crewBody(o, out, trAt, chestStrip);
    // pelvis
    out.push(trunk([[0.865, 0.158, 0.092, 0.104], [0.95, fem ? 0.175 : 0.166, 0.098, 0.11], [1.03, 0.155, 0.097, 0.094]], o.pants, BN.hips));
    out.push(sbox(0, 0.87, 0.0, 0.1, 0.05, 0.12, o.pants, BN.hips));
    // arms
    [1, -1].forEach((sd) => {
      const U = sd > 0 ? BN.uArmL : BN.uArmR, F = sd > 0 ? BN.fArmL : BN.fArmR;
      const s0 = [sd * sx, sy, 0], e0 = [sd * (sx + 0.025), ey, -0.005], w0 = [sd * (sx + 0.035), wy, 0.01];
      out.push(ball([sd * (sx - 0.002), sy - 0.022, 0], 0.056, o.sleeve, U, 1.0, 0.95, 0.95, 7, 5));
      if (o.shortSleeve) { // loose tee sleeve to mid upper arm, bare arm below
        const m0 = [lerp(s0[0], e0[0], 0.5), lerp(s0[1], e0[1], 0.5), lerp(s0[2], e0[2], 0.5)], m1 = [lerp(s0[0], e0[0], 0.4), lerp(s0[1], e0[1], 0.4), lerp(s0[2], e0[2], 0.4)];
        out.push(limb(s0, m0, 0.067, 0.064, 8, o.sleeve, U, 0.95), limb(m1, e0, 0.05, 0.046, 7, o.skin, U, 0.95));
      } else out.push(limb(s0, e0, 0.058, 0.047, 7, o.sleeve, U, 0.95));
      out.push(ball([e0[0], e0[1], e0[2]], 0.046, o.shortSleeve ? o.skin : o.fore === o.sleeve ? o.fore : o.sleeve, F, 1, 1, 1, 6, 4));
      out.push(limb(e0, w0, 0.046, 0.036, 7, o.fore, F, 0.92));
      if (o.suit) out.push(limb([w0[0], w0[1] + 0.03, w0[2]], [w0[0], w0[1] - 0.005, w0[2]], 0.039, 0.039, 7, 0xf4f4f2, F));
      if (o.hoodie) out.push(limb([w0[0], w0[1] + 0.05, w0[2]], [w0[0], w0[1] + 0.005, w0[2]], 0.04, 0.038, 7, o.cuffCol || 0x161d31, F));
      if (o.crew) crewArm(o, out, sd, U, F, s0, e0, w0);
      // hand
      out.push(skinned(hexa([[w0[0] - 0.016, wy - 0.088, -0.028], [w0[0] + 0.016, wy - 0.088, -0.028], [w0[0] + 0.022, wy - 0.005, -0.038], [w0[0] - 0.022, wy - 0.005, -0.038],
        [w0[0] - 0.014, wy - 0.085, 0.042], [w0[0] + 0.014, wy - 0.085, 0.042], [w0[0] + 0.022, wy - 0.005, 0.048], [w0[0] - 0.022, wy - 0.005, 0.048]], o.hands || o.skin), F));
    });
    // legs
    [1, -1].forEach((sd) => {
      const TH = sd > 0 ? BN.thighL : BN.thighR, SH = sd > 0 ? BN.shinL : BN.shinR, x = sd * hx;
      const midY = (hy + ky) / 2 + 0.06;
      out.push(limb([x, hy + 0.03, 0], [x, midY, 0.005], 0.096, 0.08, 8, o.pants, TH));
      out.push(limb([x, midY, 0.005], [sd * (hx - 0.005), ky, 0.01], 0.08, 0.062, 8, o.thighLow, TH));
      out.push(ball([sd * (hx - 0.005), ky, 0.012], 0.061, o.thighLow === o.pants ? o.shin : o.thighLow, SH, 1, 1, 1, 6, 4));
      out.push(limb([sd * (hx - 0.005), ky, 0.01], [sd * (hx - 0.008), 0.3, -0.018], 0.06, 0.056, 8, o.shin, SH));
      out.push(limb([sd * (hx - 0.008), 0.3, -0.018], [sd * (hx - 0.01), 0.1, -0.008], 0.056, 0.042, 8, o.shin, SH));
      if (o.shin !== o.pants && o.thighLow !== o.pants) {} // bare legs
      if (o.crew) crewLeg(o, out, sd, TH, SH);
      if (!o.feet) shoe(sd * (hx - 0.01), o.shoes, o.sole, SH).forEach((g) => out.push(g));
    });
  }
  function push2s(out, g, bone) { out.push(skinned(g, bone), skinned(mirrorX(g), bone)); }
  const L3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  function crewBody(o, out, trAt, chestStrip) {
    const S = BN.spine, HP = BN.hips;
    const chestZ = (x, y) => { const r = trAt(y); return r[2] * (1 - 0.14 * Math.min(1, Math.abs(x) / (r[1] * 0.78))); };
    if (o.shirt) { // white button-up: open collar (skin V, collar band, two open points), placket + buttons, tucked into a belt
      out.push(chestStrip([1.37, 1.405, 1.44, 1.475], () => 0, (y) => 0.006 + (y - 1.37) * 0.45, 0.0035, o.skin));
      const band = new T.CylinderGeometry(0.063, 0.071, 0.052, 12, 1, true, Math.PI * 0.3, Math.PI * 1.4);
      band.translate(0, 1.474, -0.012); out.push(skinned(prep(band, o.top), S));
      push2s(out, hexa([[0.046, 1.398, 0.098], [0.096, 1.418, 0.074], [0.07, 1.482, 0.04], [0.04, 1.49, 0.056],
        [0.046, 1.398, 0.105], [0.096, 1.418, 0.081], [0.07, 1.482, 0.047], [0.04, 1.49, 0.063]], 0xf7f5f0), S);
      out.push(chestStrip([1.02, 1.2, 1.37], () => 0, () => 0.012, 0.0045, 0xe8e6e0));
      [1.1, 1.18, 1.26, 1.34].forEach((y) => out.push(sbox(0, y, chestZ(0, y) + 0.008, 0.008, 0.008, 0.004, 0xc9c7c0, S)));
      push2s(out, box(0.07, 1.06, chestZ(0.07, 1.06) - 0.004, 0.06, 0.004, 0.01, 0xdedcd6), S); // tuck folds
    }
    if (o.tee) { // ribbed crew neck, untucked hem
      const neck = new T.TorusGeometry(0.06, 0.011, 5, 14); neck.rotateX(Math.PI / 2); neck.scale(1.02, 1, 0.9); neck.translate(0, 1.478, -0.006);
      out.push(skinned(prep(neck, o.neckCol || 0x939e8c), S));
      out.push(trunk([[0.935, 0.166, 0.106, 0.102], [1.035, 0.16, 0.104, 0.098]], o.top, HP));
    }
    if (o.emblem) { // small black round emblem on the left chest with a light cross mark
      const x = 0.072, y = 1.318, z = chestZ(x, y) + 0.004;
      out.push(skinned(cyl(0.026, 0.026, 0.005, 12, 'z', x, y, z, o.emblem), S));
      [1, -1].forEach((r) => out.push(skinned(xf(box(0, 0, 0, 0.033, 0.0055, 0.003, o.emblemMark), [x, y, z + 0.003], [0, 0, r * Math.PI / 4]), S)));
      out.push(skinned(cyl(0.007, 0.007, 0.004, 8, 'z', x, y, z + 0.004, o.emblem), S));
    }
    if (o.logo) { // the hoodie's small gold chest logo
      const x = 0.06, y = 1.33, z = chestZ(x, y) + 0.012;
      out.push(sbox(x, y, z, 0.034, 0.028, 0.006, o.logo, S), sbox(x, y - 0.002, z + 0.0035, 0.013, 0.013, 0.003, 0x3b2c10, S));
      out.push(sbox(x, y + 0.026, z - 0.001, 0.05, 0.006, 0.004, 0x9a7d34, S));
    }
    if (o.belt && !o.vest) { // trouser belt
      out.push(trunk([[0.995, 0.161, 0.106, 0.101], [1.04, 0.159, 0.106, 0.1]], o.belt, HP));
      out.push(sbox(0, 1.0175, 0.108, 0.042, 0.03, 0.01, o.buckle, HP));
    }
    if (o.vest) { // plate carrier: front/back plates, shoulder straps, light chest patch, magazine pouches; duty belt
      out.push(trunk([[1.03, 0.166, 0.126, 0.118], [1.14, 0.17, 0.132, 0.12], [1.27, 0.19, 0.14, 0.124], [1.37, 0.186, 0.13, 0.116], [1.405, 0.15, 0.106, 0.1]], o.vest, S));
      [1, -1].forEach((sd) => out.push(sbox(sd * 0.105, 1.452, 0.0, 0.056, 0.024, 0.21, o.vest, S)));
      out.push(sbox(0, 1.305, 0.141, 0.13, 0.042, 0.006, o.patch, S));
      [-0.036, 0, 0.036].forEach((x) => out.push(sbox(x, 1.305, 0.1445, 0.024, 0.014, 0.002, 0x24262a, S)));
      [-0.078, 0, 0.078].forEach((x) => { out.push(sbox(x, 1.118, 0.146, 0.056, 0.078, 0.036, o.pouch, S)); out.push(sbox(x, 1.16, 0.148, 0.06, 0.016, 0.04, o.vest, S)); });
      out.push(sbox(0.112, 1.37, 0.124, 0.036, 0.072, 0.026, 0x1a1b1e, S), sbox(0.112, 1.42, 0.124, 0.006, 0.04, 0.006, 0x111113, S)); // radio + antenna
      out.push(sbox(0, 1.25, -0.128, 0.16, 0.2, 0.012, 0x1f2226, S)); // back panel
      out.push(trunk([[0.985, 0.168, 0.11, 0.106], [1.035, 0.166, 0.11, 0.106]], o.belt, HP));
      out.push(sbox(0, 1.01, 0.112, 0.05, 0.034, 0.012, o.buckle, HP));
      [1, -1].forEach((sd) => out.push(sbox(sd * 0.13, 1.005, 0.07, 0.045, 0.06, 0.045, o.pouch, HP)));
    }
  }
  function crewArm(o, out, sd, U, F, s0, e0, w0) {
    if (o.rolled) { // sleeve over the elbow, a rolled cuff, bare forearm
      out.push(limb(e0, L3(e0, w0, 0.24), 0.05, 0.047, 7, o.sleeve, F, 0.95));
      out.push(limb(L3(e0, w0, 0.16), L3(e0, w0, 0.3), 0.055, 0.053, 7, 0xe3e1da, F, 0.95));
    }
    if (o.watch && sd > 0) { // black watch on the left wrist
      out.push(limb([w0[0], w0[1] + 0.05, w0[2]], [w0[0], w0[1] + 0.02, w0[2]], 0.0405, 0.0395, 8, o.watch, F, 0.92));
      out.push(sbox(w0[0] + 0.039, w0[1] + 0.035, w0[2], 0.012, 0.032, 0.032, 0x1d1f22, F), sbox(w0[0] + 0.0455, w0[1] + 0.035, w0[2], 0.002, 0.024, 0.024, 0x56606c, F));
    }
    if (o.tape) out.push(limb(L3(s0, e0, 0.3), L3(s0, e0, 0.44), 0.0615, 0.059, 7, o.tape, U, 0.95)); // team ID tape
    if (o.hands) out.push(limb([w0[0], w0[1] + 0.04, w0[2]], [w0[0], w0[1] - 0.004, w0[2]], 0.041, 0.042, 7, o.hands, F, 0.92)); // glove cuff
  }
  function crewLeg(o, out, sd, TH, SH) {
    const hx = BIND.hipX, ky = BIND.kneeY;
    if (o.shortsHem) out.push(limb([sd * (hx - 0.004), ky + 0.12, 0.008], [sd * (hx - 0.005), ky + 0.035, 0.01], 0.08, 0.078, 9, o.pants, TH)); // loose knee-length shorts
    if (o.cargo) out.push(sbox(sd * (hx + 0.079), 0.69, 0.012, 0.026, 0.12, 0.11, o.cargo, TH), sbox(sd * (hx + 0.082), 0.748, 0.012, 0.028, 0.024, 0.114, o.pants, TH));
    if (o.socks) out.push(limb([sd * (hx - 0.01), 0.155, -0.012], [sd * (hx - 0.01), 0.08, -0.008], 0.047, 0.046, 8, o.socks, SH));
    if (o.boots) out.push(limb([sd * (hx - 0.01), 0.21, -0.012], [sd * (hx - 0.01), 0.07, -0.006], 0.061, 0.058, 8, o.shoes, SH));
    if (o.kneePads) out.push(sbox(sd * (hx - 0.005), ky - 0.01, 0.064, 0.086, 0.11, 0.03, o.kneePads, SH));
    if (o.holster && sd < 0) {
      out.push(sbox(sd * (hx + 0.086), 0.76, 0.03, 0.036, 0.17, 0.085, o.holster, TH));
      out.push(limb([sd * hx, 0.705, 0.008], [sd * hx, 0.675, 0.008], 0.087, 0.085, 8, o.holster, TH));
    }
  }

  function buildBones() {
    const b = [];
    for (let i = 0; i < 12; i++) b.push(new T.Bone());
    const P = (i, parent, x, y, z) => { b[i].position.set(x, y, z); if (parent >= 0) b[parent].add(b[i]); };
    P(0, -1, 0, 0, 0); P(1, 0, 0, BIND.hips, 0); P(2, 1, 0, BIND.spine - BIND.hips, 0); P(3, 2, 0, BIND.head - BIND.spine, 0);
    P(4, 2, BIND.shoulderX, BIND.shoulderY - BIND.spine, 0); P(5, 4, 0.025, BIND.elbowY - BIND.shoulderY, -0.005);
    P(6, 2, -BIND.shoulderX, BIND.shoulderY - BIND.spine, 0); P(7, 6, -0.025, BIND.elbowY - BIND.shoulderY, -0.005);
    P(8, 1, BIND.hipX, BIND.hipY - BIND.hips, 0); P(9, 8, 0, BIND.kneeY - BIND.hipY, 0);
    P(10, 1, -BIND.hipX, BIND.hipY - BIND.hips, 0); P(11, 10, 0, BIND.kneeY - BIND.hipY, 0);
    const names = Object.keys(BN); b.forEach((bn, i) => { bn.name = names[i]; });
    return b;
  }
  function terminalTexture() {
    if (TEX.term) return TEX.term;
    const cv = canvas(256, 160), g = cv.getContext('2d');
    g.fillStyle = '#020a05'; g.fillRect(0, 0, 256, 160);
    g.fillStyle = '#0d2a18'; g.fillRect(0, 0, 256, 14);
    g.font = 'bold 9px monospace'; g.fillStyle = '#7dffb0'; g.fillText('root@bigscore:~# ./vault_bypass --silent', 4, 10);
    const r = rng(5), words = ['ssh', 'decrypt', '0x7f3a', 'AUTH', 'OK', 'bypass', 'grid', 'vault', '>>>', 'PING', 'cam_04 OFF', 'loop', 'inject', '[####  ]', 'ACCESS'];
    for (let i = 0; i < 13; i++) {
      let line = ''; const n = 2 + Math.floor(r() * 5);
      for (let j = 0; j < n; j++) line += pick(r, words) + ' ';
      g.fillStyle = r() < 0.15 ? '#ffffff' : (r() < 0.5 ? '#38f07a' : '#1fb85a');
      g.fillText(line, 6 + (r() < 0.3 ? 12 : 0), 26 + i * 10.5);
    }
    g.fillStyle = '#38f07a'; g.fillRect(6, 150, 7, 2);
    const t = texFrom(cv); TEX.term = t; return t;
  }
  function laptop() {
    if (!GEO.laptop) {
      const parts = [];
      parts.push(box(0, 0.009, 0, 0.32, 0.018, 0.22, 0x3a3d44));
      parts.push(box(0, 0.0185, 0.01, 0.28, 0.002, 0.12, 0x101114));
      parts.push(box(0, 0.0185, -0.07, 0.08, 0.002, 0.05, 0x24262b));
      const lid = box(0, 0.105, 0, 0.32, 0.21, 0.01, 0x2e3138); lid.rotateX(0.3); lid.translate(0, 0.018, 0.108);
      parts.push(lid);
      GEO.laptop = merge(parts);
      const sc = new T.PlaneGeometry(0.29, 0.18); sc.rotateY(Math.PI); // faces -z (toward the user)
      sc.translate(0, 0.105, -0.0062); sc.rotateX(0.3); sc.translate(0, 0.018, 0.108);
      GEO.screen = prep(sc);
      MAT.laptop = new T.MeshStandardMaterial({ vertexColors: true, metalness: ENV ? 0.6 : 0.2, roughness: 0.35, envMap: ENV });
      MAT.screen = new T.MeshBasicMaterial({ map: terminalTexture(), toneMapped: false });
    }
    const g = new T.Group(); g.name = 'laptop';
    g.add(new T.Mesh(GEO.laptop, MAT.laptop));
    const s = new T.Mesh(GEO.screen, MAT.screen); s.name = 'screen'; g.add(s);
    const gm = glowMaterial(); gm.uniforms.inten.value[CH.AUX] = 1;
    const gl = new T.Mesh(glowGeo([{ p: [0, 0.12, 0.09], c: 0x1c7a40, s: 0.4, ch: CH.AUX, d: [0, 0.3, -0.95] }]), gm); gl.renderOrder = 5;
    g.add(gl);
    return g;
  }
  function duffel() {
    if (!GEO.duffel) {
      const parts = [], blk = 0x121215, strap = 0x2a2a30;
      const body = new T.CylinderGeometry(0.145, 0.145, 0.52, 10, 1, false); body.rotateX(Math.PI / 2); body.scale(1, 0.95, 1); body.translate(0, -0.27, 0);
      parts.push(prep(body, blk));
      const endA = new T.CylinderGeometry(0.15, 0.15, 0.02, 10); endA.rotateX(Math.PI / 2); endA.translate(0, -0.27, 0.265); parts.push(prep(endA, strap));
      const endB = endA.clone(); endB.translate(0, 0, -0.53); parts.push(prep(endB, strap));
      parts.push(box(0, -0.13, 0, 0.03, 0.012, 0.5, 0x9aa0a8));                 // zipper
      [0.09, -0.09].forEach((z) => { // handles: two straps up to the grip
        parts.push(hexa([[-0.06, -0.15, z - 0.015], [-0.05, -0.15, z - 0.015], [-0.004, 0.0, -0.01], [-0.014, 0.0, -0.01],
          [-0.06, -0.15, z + 0.015], [-0.05, -0.15, z + 0.015], [-0.004, 0.0, 0.01], [-0.014, 0.0, 0.01]], strap));
        parts.push(hexa([[0.05, -0.15, z - 0.015], [0.06, -0.15, z - 0.015], [0.014, 0.0, -0.01], [0.004, 0.0, -0.01],
          [0.05, -0.15, z + 0.015], [0.06, -0.15, z + 0.015], [0.014, 0.0, 0.01], [0.004, 0.0, 0.01]], strap));
      });
      parts.push(box(0, 0.0, 0, 0.04, 0.03, 0.06, strap));                     // grip wrap
      parts.push(box(0, -0.27, 0.0, 0.302, 0.03, 0.4, strap, 'kf'));            // side band
      GEO.duffel = merge(parts);
    }
    const m = new T.Mesh(GEO.duffel, MAT.bag); m.name = 'duffel';
    return m;
  }

  let personSeed = 1;
  function person(kind, opts) {
    if (!T) throw new Error('HModels.init(THREE) first');
    opts = opts || {};
    if (kind === 'gefen') { // chapter 3, mission 3: the HD scan (hd.js) once HHD.load is done, else a dark-clothed civilian
      if (window.HHD && HHD.ready && HHD.person) { const hg = HHD.person('gefen', opts); if (hg) return laGefen(hg, opts); }
      kind = 'civ'; opts = Object.assign({}, opts, { seed: 7 });
    }
    if (kind === 'erez' && opts.proc !== true && window.HHD && HHD.ready && HHD.person && HHD.has && HHD.has('erez')) { const he = HHD.person('erez', opts); if (he) return he; } // the HD scan (hd.js) when its file is in, else the hand-built Erez below
    if (LA_BUILD[kind]) return laPerson(kind, opts); // chapter 3, mission 4: the LA cast
    if ((opts.outfit === 'staff' || opts.outfit === 'combat') && LA_CREW.indexOf(kind) >= 0) return laCrew(kind, opts);
    if (MULTI_BUILD[kind] && (kind !== 'ido' || opts.outfit === 'white')) return multiPerson(kind, opts); // chapter 4
    if (CREW2_KINDS.indexOf(kind) >= 0 || (opts.outfit === 'night' && CREW_KINDS.indexOf(kind) >= 0)) return crew2Person(kind, opts); // chapter 3, mission 2
    kind = ['hero', 'hacker', 'civ', 'cop', 'yoav', 'hadar', 'ido'].indexOf(kind) >= 0 ? kind : 'civ';
    const crew = CREW_KINDS.indexOf(kind) >= 0, masked = crew && opts.masked === true;
    const seed = crew ? 0 : opts.seed !== undefined ? opts.seed : personSeed++;
    const pkey = 'person_' + kind + '_' + (crew ? (masked ? 'masked' : 'plain') : kind === 'hero' || kind === 'hacker' ? 0 : seed);
    if (!GEO[pkey]) {
      const oo = crew ? crewOutfit(kind, masked) : outfitFor(kind, seed), parts = [];
      headParts(oo, parts); bodyParts(oo, parts);
      const gg = merge(parts); gg.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.25);
      GEO[pkey] = { o: oo, geo: gg };
    }
    const o = GEO[pkey].o, geo = GEO[pkey].geo;
    const bones = buildBones();
    const mesh = new T.SkinnedMesh(geo, MAT.person);
    mesh.name = 'person-' + kind; mesh.castShadow = false;
    mesh.add(bones[0]);
    mesh.scale.set(o.build * o.height, o.height, o.build * o.height);
    mesh.updateMatrixWorld(true);
    mesh.bind(new T.Skeleton(bones));
    const group = new T.Group(); group.name = 'person-' + kind; group.add(mesh);
    const shadow = blobShadow(0.75, 0.75, 0.7); group.add(shadow);
    const rig = { kind: kind, group: group, mesh: mesh, bones: bones, height: 1.8 * o.height, outfit: o, shadow: shadow, bag: null, laptop: null, seatHeight: SEAT_SURF * o.height, pose: 'idle',
      crew: crew ? kind : null, masked: masked, accent: crew ? CREW_ACCENT[kind] : null, steer: 0 };
    if (kind === 'hero' || crew) { // the crew carry the same duffel, hidden until they have loot (rig.bag.visible = true)
      const bag = duffel(); const holder = new T.Object3D(); holder.position.set(-0.008, -0.33, 0.01); holder.add(bag);
      bones[BN.fArmR].add(holder); rig.bag = holder; rig.bagMesh = bag;
      if (crew) holder.visible = false;
    }
    c2Lazy(rig);
    if (kind === 'hacker') {
      const lt = laptop(); lt.rotation.x = Math.PI / 2; lt.position.set(-0.14, -0.27, 0.07);
      bones[BN.fArmL].add(lt); rig.laptop = lt;
    }
    rig.setPose = (name, t, k) => { applyPose(rig, name || 'idle', t || 0, k === undefined ? 1 : k); return rig; };
    rig.setPose('idle', 0, 1);
    return rig;
  }

  // the stock walk / run by the rig's TRUE ground speed: how far rig.group really moved since the last frame (its parent's
  // space). Cadence and stance share follow the speed, walk <-> run by speed (hysteresis), and the legs are placed by IK so
  // a planted foot sweeps back at exactly that speed (no skating); a rig that is not moved (an in-place shot) keeps the
  // caller's t / k and the swing poser below.
  const gaitNow = () => (window.Heist && Heist.active ? Heist.time : performance.now() / 1000);
  function gaitOf(rig, name, t, k) {
    if (name === 'carry' || !rig.group) return null;
    const g = rig._gait || (rig._gait = { px: null, pz: 0, key: null, v: 0, c: 0, a: 1, f: 1, b: 0.6, Z: 0.3, fw: 1, run: false, on: false });
    const now = gaitNow(), p = rig.group.position;
    if (g.key !== now) {
      const dt = g.key === null ? 0 : clamp(now - g.key, 0, 0.1); g.key = now;
      if (g.px !== null && dt > 0) {
        const dx = p.x - g.px, dz = p.z - g.pz; let v = Math.hypot(dx, dz) / dt;
        if (v > 15) v = g.v; // a teleport, not a step
        else if (v > 0.05) { // the travel direction against the facing: + forward, - backward
          const ry = rig.group.rotation.y, fw = (dx * Math.sin(ry) + dz * Math.cos(ry)) / (v * dt);
          g.fw += (fw - g.fw) * (1 - Math.exp(-dt * 8));
        }
        g.v += (v - g.v) * (1 - Math.exp(-dt * 14));
        if (g.v > 0.15) {
          const fresh = !g.on, sv = g.v / (rig.group.scale.y || 1); // rig-space speed
          if (fresh) { g.on = true; g.run = sv > 2.2; g.c = t * (g.run ? 1.45 : 0.92); }
          g.run = g.run ? sv > 2.0 : sv > 2.4;
          g.a = g.run ? clamp(Math.pow(sv / 3.7, 0.55), 0.75, 1.3) : clamp(Math.pow(sv / 1.4, 0.6), 0.3, 1.32);
          // cadence (cycles / s), stance share of the cycle, and the stance sweep -> each planted foot moves back at the speed
          const f = g.run ? clamp(1.15 + 0.1 * sv, 1.3, 2) : clamp(0.62 + 0.36 * sv, 0.75, 1.5);
          const b = g.run ? clamp(0.42 - 0.03 * sv, 0.2, 0.36) : clamp(0.64 - 0.06 * sv, 0.5, 0.62);
          const e = fresh ? 1 : 1 - Math.exp(-dt * 10);
          g.f += (f - g.f) * e; g.b += (b - g.b) * e; g.Z += (Math.min(0.46, b * sv / f / 2) - g.Z) * e;
          g.c += g.f * dt;
        } else g.on = false;
      }
      g.px = p.x; g.pz = p.z;
    }
    return g.on ? g : null;
  }
  function applyPose(rig, name, t, k) {
    const B = rig.bones, o = rig.outfit;
    rig.group.visible = name !== 'hidden';
    rig.pose = name;
    if (name === 'hidden') return;
    if (rig._c2 && !rig._c2.blending) c2Begin(rig);
    if (rig.puff || rig.drag || rig.sipping) rig.puff = rig.drag = rig.sipping = 0;
    for (let i = 0; i < B.length; i++) B[i].rotation.set(0, 0, 0);
    B[BN.root].position.set(0, 0, 0);
    B[BN.hips].position.set(0, BIND.hips, 0);
    const R = (i) => B[i].rotation;
    const breath = Math.sin(t * 1.7);
    let sitting = false, seated = false;
    // arm rest pose: slightly out, elbows soft
    R(BN.uArmL).z = 0.07; R(BN.uArmR).z = -0.07; R(BN.fArmL).x = -0.12; R(BN.fArmR).x = -0.12;
    if (name === 'idle') {
      R(BN.spine).x = 0.015 * breath; R(BN.head).y = 0.12 * Math.sin(t * 0.37); R(BN.head).x = 0.03 * Math.sin(t * 0.5);
      R(BN.uArmL).z += 0.015 * breath; R(BN.uArmR).z -= 0.015 * breath;
      R(BN.hips).z = 0.02 * Math.sin(t * 0.3); R(BN.thighL).z = -0.02; R(BN.thighR).z = 0.02;
    } else if (name === 'walk' || name === 'run' || name === 'carry') {
      const G = gaitOf(rig, name, t, k); // the rig's own ground speed when it is really moved (else the caller's t / k)
      const run = G ? G.run : name === 'run', a = G ? G.a : clamp(k, 0, 1.5);
      // with G the left heel strikes at cycle 0 (its foot furthest forward = the swing poser's s = 1)
      const ph = G ? G.c * Math.PI * 2 + Math.PI / 2 : t * Math.PI * 2 * (run ? 1.45 : 0.92), s = Math.sin(ph), c = Math.cos(ph);
      const th = run ? 0.75 : 0.42, kn = run ? 1.35 : 0.62, ar = run ? 0.75 : 0.36;
      if (G) gaitLegs(B, G);
      else {
        R(BN.thighL).x = (-s * th - (run ? 0.12 : 0)) * a; R(BN.thighR).x = (s * th - (run ? 0.12 : 0)) * a;
        R(BN.shinL).x = (0.06 + kn * Math.max(0, c) + (run ? 0.35 * Math.max(0, s) : 0)) * a;
        R(BN.shinR).x = (0.06 + kn * Math.max(0, -c) + (run ? 0.35 * Math.max(0, -s) : 0)) * a;
      }
      R(BN.uArmL).x = s * ar * a; R(BN.uArmR).x = -s * ar * a;
      R(BN.fArmL).x = -(run ? 1.35 : 0.25 + 0.15 * Math.max(0, -s)) * a - 0.12 * (1 - a);
      R(BN.fArmR).x = -(run ? 1.35 : 0.25 + 0.15 * Math.max(0, s)) * a - 0.12 * (1 - a);
      R(BN.spine).x = (run ? 0.22 : 0.05) * a; R(BN.spine).y = s * (run ? 0.14 : 0.08) * a; R(BN.hips).y = -s * (G ? 0.03 : 0.07) * a;
      R(BN.head).x = -R(BN.spine).x * 0.6; R(BN.head).y = -R(BN.spine).y * 0.7;
      if (!G) B[BN.hips].position.y = BIND.hips + (Math.cos(ph * 2) * (run ? 0.035 : 0.018) - (run ? 0.03 : 0.005)) * a;
      if (o.suit && rig.bag) { R(BN.uArmR).x *= 0.45; R(BN.fArmR).x = -0.08; R(BN.uArmR).z = -0.12; } // the bag is heavy
      if (name === 'carry') { // hauling a heavy bag in the right hand: arm straight down, body leaning away, free arm out
        R(BN.uArmR).set(-s * 0.07 * a, 0, -0.2); R(BN.fArmR).set(-0.05, 0, 0);
        R(BN.spine).z = -0.085 * Math.min(1, a) + 0.02 * c; R(BN.hips).z = 0.04 * Math.min(1, a);
        R(BN.uArmL).set(s * 0.32 * a, 0, 0.3 + 0.04 * c); R(BN.fArmL).set(-0.45 * a - 0.12, 0, 0);
        R(BN.head).z = 0.05; B[BN.hips].position.y -= 0.012 * a;
      }
    } else if (name === 'type') {
      R(BN.spine).x = 0.12 + 0.01 * breath; R(BN.head).x = 0.32; R(BN.head).y = 0.04 * Math.sin(t * 0.6);
      R(BN.uArmL).x = -0.42; R(BN.uArmL).z = 0.1; R(BN.fArmL).x = -1.15; R(BN.fArmL).y = 0.0;
      const tap = Math.sin(t * 23) * 0.05 + Math.sin(t * 13.7) * 0.03;
      R(BN.uArmR).x = -0.55 + tap * 0.3; R(BN.uArmR).z = 0.32; R(BN.fArmR).x = -1.0 + tap; R(BN.fArmR).y = 0.25;
    } else if (name === 'sit' || name === 'drive') { // car seat: buttocks at rig.seatHeight, thighs forward, feet on the floor
      sitting = seated = true;
      B[BN.hips].position.y = SEAT_HIP;
      R(BN.spine).x = -0.16 + 0.012 * breath;
      legIK(B, 1, SEAT_HIP - 0.02, 0.3, 0.8, 0.08); legIK(B, -1, SEAT_HIP - 0.02, 0.3, 0.8, -0.08); // feet stay above a low car's floor
      if (name === 'drive') { // hands on the wheel at ten-to-two; rig.steer (-1..1) turns them with the wheel
        const st = clamp(rig.steer || 0, -1, 1), ang = clamp(st * 2.2, -0.95, 0.95), W = DRIVE_WHEEL;
        R(BN.head).x = 0.15; R(BN.head).y = -st * 0.22 + 0.04 * Math.sin(t * 0.37);
        for (let sd = -1; sd <= 1; sd += 2) {
          const th = -sd * 1.05 + ang, up = Math.cos(th) * W.r;
          armIK(B, sd, -Math.sin(th) * W.r, W.y + up * Math.cos(W.tilt), W.z + up * Math.sin(W.tilt) - 0.012, sd * 0.7, -1, -0.35);
        }
      } else { // passenger: hands resting on the thighs, looking around
        R(BN.head).x = 0.1; R(BN.head).y = 0.32 * Math.sin(t * 0.29) + 0.07 * Math.sin(t * 0.83); R(BN.head).z = 0.03 * Math.sin(t * 0.47);
        armIK(B, 1, 0.135, 0.665, 0.25, 0.8, -0.4, -1); armIK(B, -1, -0.135, 0.665, 0.25, -0.8, -0.4, -1);
      }
    } else if (name === 'cheer') {
      const a = clamp(k, 0, 1), pump = Math.sin(t * 9);
      R(BN.uArmL).z = (2.5 + 0.25 * pump) * a + 0.07; R(BN.uArmR).z = -(2.5 - 0.25 * pump) * a - 0.07;
      R(BN.uArmL).x = R(BN.uArmR).x = -0.2 * a; R(BN.fArmL).x = R(BN.fArmR).x = -0.35 * a;
      R(BN.head).x = -0.25 * a; R(BN.spine).x = -0.08 * a;
      const hop = Math.max(0, Math.sin(t * 9)) * 0.1 * a;
      B[BN.root].position.y = hop; R(BN.shinL).x = R(BN.shinR).x = hop * 3; R(BN.thighL).x = R(BN.thighR).x = -hop * 1.5;
    } else if (name === 'fall') {
      const p = clamp(k, 0, 1), e = 1 - Math.pow(1 - p, 3);
      R(BN.root).x = -e * Math.PI / 2; B[BN.root].position.set(0, e * 0.12, -e * 0.15);
      R(BN.uArmL).z = 0.07 + 1.3 * e; R(BN.uArmR).z = -0.07 - 1.3 * e; R(BN.uArmL).x = R(BN.uArmR).x = -0.6 * e;
      R(BN.fArmL).x = R(BN.fArmR).x = -0.12 - 0.5 * e;
      R(BN.thighL).x = -0.35 * e; R(BN.thighR).x = -0.1 * e; R(BN.shinL).x = 0.6 * e; R(BN.shinR).x = 0.2 * e;
      R(BN.head).x = 0.35 * e * (1 - p * 0.6); R(BN.spine).x = 0.12 * e;
    } else if (name === 'kneel') { // right knee down (toes tucked), left foot planted; hands working ~0.58 m ahead at ~0.82 m
      B[BN.hips].position.y = 0.49;
      R(BN.thighR).set(0.25, 0, -0.04); R(BN.shinR).set(1.6, 0, 0);
      legIK(B, 1, 0.47, 0.0, 0.43, 0.1);
      R(BN.spine).x = 0.3 + 0.01 * breath; R(BN.head).x = 0.08 + 0.04 * Math.sin(t * 0.9); R(BN.head).y = 0.07 * Math.sin(t * 0.6);
      const tap = Math.sin(t * 7.5) * 0.014 * k;
      armIK(B, 1, 0.08, 0.84 + tap, 0.58, 0.9, -0.5, -0.3); armIK(B, -1, -0.07, 0.81 - tap, 0.59 + tap, -0.9, -0.5, -0.3);
    } else if (name === 'point') { // right arm out, pointing (the shop menu / a target), body turned a little toward it
      R(BN.spine).x = 0.04 + 0.01 * breath; R(BN.spine).y = -0.14; R(BN.head).y = -0.1; R(BN.head).x = 0.08;
      R(BN.thighL).z = -0.02; R(BN.thighR).z = 0.03; R(BN.hips).y = -0.04;
      const bob = Math.sin(t * 3.1) * 0.018 * k;
      armIK(B, -1, -0.36, 1.32 + bob, 0.5, -0.4, -1, 0.1);
      R(BN.uArmL).set(0.04, 0, 0.09 + 0.015 * breath); R(BN.fArmL).x = -0.2;
    } else if (name === 'lean') { // leaning back against a car (its body ~0.3 m behind the heels), arms folded
      R(BN.root).x = -0.2;
      R(BN.thighL).set(0.02, 0, -0.07); R(BN.thighR).set(0.04, 0, 0.08); R(BN.shinL).x = 0.04; R(BN.shinR).x = 0.04;
      R(BN.spine).x = 0.07 + 0.012 * breath; R(BN.head).x = 0.12; R(BN.head).y = 0.28 * Math.sin(t * 0.23) + 0.05 * Math.sin(t * 0.71);
      armIK(B, 1, -0.115, 0.165, 0.16, 0.9, -0.7, 0.3, 1); armIK(B, -1, 0.12, 0.2, 0.17, -0.9, -0.7, 0.3, 1);
    } else if (name === 'highfive') { // right arm raised high (k: 0 = at rest .. 1 = fully up), leaning into it
      // rig.reach {x,y,z} (rig space, optional): where the hand goes, e.g. the meeting point of a three-way high five
      const e = smooth01(k), sw = Math.sin(e * Math.PI), rc = rig.reach;
      armIK(B, -1, lerp(-0.26, rc ? rc.x : -0.21, e), lerp(0.86, rc ? rc.y : 1.92, e), lerp(0.03, rc ? rc.z : 0.26, e) + sw * (rc ? 0.1 : 0.22), -0.5, -0.4, -1);
      R(BN.spine).z = 0.07 * e; R(BN.spine).x = -0.06 * e + 0.01 * breath; R(BN.head).x = -0.22 * e; R(BN.head).y = -0.12 * e;
      R(BN.uArmL).z = 0.1 + 0.08 * e; R(BN.fArmL).x = -0.3 * e - 0.12;
      R(BN.thighR).z = 0.03; R(BN.thighL).z = -0.05;
    } else if (name === 'cover') { // duck and cover: on both knees, folded over, hands clasped on the back of the head
      const sh = Math.sin(t * 29) * 0.012 * k;
      B[BN.hips].position.y = 0.34;
      for (let sd = -1; sd <= 1; sd += 2) { R(sd > 0 ? BN.thighL : BN.thighR).set(-0.91, 0, sd * 0.12); R(sd > 0 ? BN.shinL : BN.shinR).set(2.76, 0, 0); }
      R(BN.spine).x = 0.95 + sh; R(BN.head).x = 0.42;
      armIK(B, 1, 0.075, 0.17, -0.02, 0.6, 0.0, 1, 2); armIK(B, -1, -0.075, 0.18, -0.025, -0.6, 0.0, 1, 2);
    } else if (POSE4[name]) POSE4[name](rig, B, t, k, breath); // chapter-4 poses (all rigs)
    if (rig.laptop && name !== 'type' && name !== 'fall' && name !== 'cheer') { // the hacker cradles the open laptop
      R(BN.uArmL).x = -0.42 + (name === 'run' ? 0.08 * Math.sin(t * 9) : 0); R(BN.uArmL).z = 0.1; R(BN.fArmL).x = -1.15; R(BN.fArmL).y = 0;
    }
    if (rig.bag) { // keep the duffel hanging plumb (when falling it simply goes down with the arm)
      const fall = name === 'fall';
      const pitch = (fall ? 0 : R(BN.root).x) + R(BN.spine).x + R(BN.uArmR).x + R(BN.fArmR).x;
      const roll = R(BN.uArmR).z + R(BN.fArmR).z;
      rig.bag.rotation.set(-pitch * (sitting ? 1 : 0.92), -R(BN.spine).y, -roll * 0.95);
      if (fall) rig.bag.rotation.x += Math.PI / 2 * clamp(k, 0, 1);
    }
    if (rig._post) rig._post(rig, name, t, k); // chapter-4 rigs
    rig.shadow.visible = (name !== 'fall' || k < 0.5) && !seated;
    if (POSE4[name] && POSE4[name].c2) c2After(rig, name);
    if (POSE4[name] && POSE4[name].la) laAfter(rig, name, k);
    if (rig._c2 && !rig._c2.blending) c2Post(rig);
  }
  // seated poses: hips height and seat surface (pre-scale; rig.seatHeight = SEAT_SURF * height); the steering wheel the
  // 'drive' hands hold (centre, radius, tilt back from vertical) -> the lux car's wheel is placed to match
  const SEAT_HIP = 0.55, SEAT_SURF = 0.44, DRIVE_WHEEL = { y: 0.9, z: 0.45, r: 0.17, tilt: 0.5 };
  // planar 2-bone leg IK in the hips frame: hip joint at height hy, sole target (ty, tz); spread = thigh roll
  // the stock gait's legs (G from gaitOf): each foot is planted for G.b of the cycle and sweeps back from +Z to -Z (rig
  // space) at the ground speed, then swings forward with a lift; the hips ride as low as the planted legs need (walk) or
  // dip in stance and float in flight (run). Walking backwards reverses the sweep.
  const LEG = 0.926;
  function gaitLegs(B, G) {
    const u0 = G.c - Math.floor(G.c), Z = G.Z * (G.fw < -0.3 ? -1 : 1), b = G.b, run = G.run;
    const lift = run ? Math.min(0.3, 0.12 + 0.03 * G.v) : 0.07 + 0.03 * Math.min(G.v, 2.4);
    const foot = (u, o) => { // o: [z, y, planted, progress]
      if (u < b) { const q = u / b; o[0] = Z * (1 - 2 * q); o[1] = 0; o[2] = 1; o[3] = q; }
      else { const w = (u - b) / (1 - b), e = w * w * (3 - 2 * w); o[0] = Z * (2 * e - 1); o[1] = lift * Math.sin(Math.PI * w); o[2] = 0; o[3] = w; }
      return o;
    };
    const fl = foot(u0, GL.l), fr = foot((u0 + 0.5) % 1, GL.r), top = (z) => Math.sqrt(LEG * LEG - Math.min(z * z, 0.8));
    let hy;
    if (run) { // one leg on the ground or none: the hips dip through the stance and float in the flight
      const st = fl[2] ? fl : fr[2] ? fr : null, base = top(Z);
      if (st) hy = base - 0.06 * Math.sin(Math.PI * st[3]);
      else { const q = ((u0 % 0.5) - b) / (0.5 - b); hy = base + 0.03 * Math.sin(Math.PI * clamp(q, 0, 1)); }
    } else hy = Math.min(0.9, fl[2] ? top(fl[0]) : 9, fr[2] ? top(fr[0]) : 9);
    B[BN.hips].position.y = hy + (BIND.hips - BIND.hipY);
    legIK(B, 1, hy, fl[1], fl[0] + 0.02, -0.02); legIK(B, -1, hy, fr[1], fr[0] + 0.02, 0.02);
  }
  const GL = { l: [0, 0, 0, 0], r: [0, 0, 0, 0] };
  function legIK(B, side, hy, ty, tz, spread) {
    const L1 = 0.425, L2 = 0.505, dy = ty - hy, d0 = Math.hypot(dy, tz), d = clamp(d0, 0.15, L1 + L2 - 0.002);
    const base = Math.atan2(-tz, -dy), A = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const K = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    B[side > 0 ? BN.thighL : BN.thighR].rotation.set(base - A, 0, spread || 0);
    B[side > 0 ? BN.shinL : BN.shinR].rotation.set(K, 0, 0);
  }
  // 2-bone arm IK. side +1 = left arm. Target = hand centre in rig space (pre-scale, origin at the feet; frame 0), in the
  // spine bone's frame (frame 1) or the head bone's frame (frame 2). (px,py,pz): where the elbow should point.
  const IK = {};
  function armIK(B, side, tx, ty, tz, px, py, pz, frame) {
    if (!IK.m) { IK.m = new T.Matrix4(); IK.r = new T.Matrix4(); IK.v = new T.Vector3(); IK.p = new T.Vector3(); IK.u = new T.Vector3(); IK.f = new T.Vector3(); IK.x = new T.Vector3(); IK.y = new T.Vector3(); IK.z = new T.Vector3(); }
    const U = side > 0 ? BN.uArmL : BN.uArmR, F = side > 0 ? BN.fArmL : BN.fArmR, v = IK.v.set(tx, ty, tz);
    if (frame !== 1) {
      B[BN.root].updateMatrix(); B[BN.hips].updateMatrix(); B[BN.spine].updateMatrix();
      IK.m.multiplyMatrices(B[BN.root].matrix, B[BN.hips].matrix).multiply(B[BN.spine].matrix);
      if (frame === 2) { B[BN.head].updateMatrix(); v.applyMatrix4(B[BN.head].matrix); } // head frame -> spine frame
      else v.applyMatrix4(IK.r.copy(IK.m).invert());                                    // rig -> spine frame
    }
    const L1 = 0.286, L2 = 0.292, D = v.sub(B[U].position), d0 = D.length() || 1e-4;
    const d = clamp(d0, Math.abs(L1 - L2) + 0.03, L1 + L2 - 0.004);
    D.multiplyScalar(1 / d0);
    const ca = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
    const beta = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    const P = IK.p.set(px, py, pz); P.addScaledVector(D, -P.dot(D));
    if (P.lengthSq() < 1e-8) P.set(0, -1, 0).addScaledVector(D, D.y);
    P.normalize();
    const u = IK.u.copy(D).multiplyScalar(ca).addScaledVector(P, sa);           // upper-arm direction
    const f = IK.f.copy(D).multiplyScalar(d).addScaledVector(u, -L1).normalize(); // forearm direction
    const y = IK.y.copy(u).negate(), z = IK.z.copy(f).addScaledVector(u, -f.dot(u));
    if (z.lengthSq() < 1e-8) z.set(0, 0, 1).addScaledVector(u, -u.z);
    z.normalize();
    IK.r.makeBasis(IK.x.crossVectors(y, z), y, z);
    B[U].rotation.setFromRotationMatrix(IK.r, 'XYZ');
    B[F].rotation.set(-beta, 0, 0);
  }

  // ================================================================= chapter 4: the multiverse (Titan, the other Idos, gadgets)
  // The chapter-4 rigs keep the 12-bone skeleton and the one-SkinnedMesh rule, but use their own material (multiMaterial):
  // a skinned standard material whose look comes from a per-vertex `look` attribute, so one draw call can mix cloth,
  // polished metal and glowing seams. Rigid extras (Titan's cannon and face plate, the king's sword, the ball) are small
  // separate meshes on the bones; the gadget accessories are extra SkinnedMeshes that share the rig's skeleton.
  //
  // API REFERENCE (rig space: feet at the origin, +z = facing, +x = the rig's LEFT, metres, radians)
  //   person('ido', { outfit: 'white' }) the video's Ido (white tee, jeans, sneakers; chapter-3 MAT.person body)
  //   person('titan' | 'king' | 'striker' | 'captain' | 'blaze' | 'astro' | 'ceo')   heights 2.03 / 1.87 / 1.82 / 1.84 / 1.84 / 1.85 / 1.82 m
  //   Every chapter-4 rig = a chapter-3 rig shape (group mesh bones height outfit shadow pose accent ...) plus:
  //     rig.multi (kind), rig.aimPitch (rad, + up; read by aim / aim2 / cast), rig.setPose(name, t, k), rig.blendPose(name, t, k, w, mask),
  //     rig.update(t)  absolute clock in s: flicker, flames, cloak sway (call every frame for blaze),
  //     rig.glow(k)    emissive scale: 0 off .. 1 normal .. 1.5 overcharged,   rig.dispose() frees its materials (geometry is cached),
  //     rig.jets { handL, handR, footL, footR } (+ backL, backR on titan and astro): their -y points out of the fist / sole (fx.jet),
  //     rig.anchors { head, chest, back, handL, handR, footL, footR } + per kind extras.
  //   Titan: setVisor(open: bool | 0..1) shows Ido's face; aimCannon(yaw, pitch) in rig space (yaw + = left, pitch + = up), held
  //     whatever the body does while rig.cannonAim.stabilize (default true); deployCannon(k) 1 up .. 0 folded behind the back;
  //     rig.cannon (gun, fires along its +z), rig.anchors.cannon = rig.cannonMuzzle; the cannon rises behind the LEFT shoulder (the video).
  //   White Ido: rig.glove / boots / pack / shoulder (SkinnedMeshes, hidden; toggle .visible or rig.setGadgets('glove', ... | 'all')),
  //     rig.anchors.glove (under the right fist), .shoulder (beam lens, looks along +z), .pack (between the pods).
  //   king: rig.sword (holder in the right fist, blade along its +y), rig.anchors.sword (tip). striker: rig.ball (child of rig.group,
  //     reparent to detach), rig.ballRadius 0.11. astro: rig.visor (glass). ceo: rig.phone (left hand).
  //   Poses (every rig): name: k meaning [t]
  //     aim: 0 ready .. 1 on target (right arm along +z, side-on)   aim2: strain (both hands forward, braced)   block: 0 .. 1 left forearm up
  //     jump: 1 up .. 0 down [t = s in the air: with k 1 it turns from up to down by itself, t 0.26 .. 0.66]   hover: amount [drift]
  //     fly: 0 upright .. 1 level (right arm leading)   land3: 0 three-point landing .. 1 standing   dash: amount   hurt: 0 .. 1.2 (decay it)
  //     down: 0 face down along +z .. 1 hands and knees   throw / kick / slash: progress 0 .. 1 (release / contact / hit at ~0.6 / 0.55 / 0.55)
  //     cast: 0 drawn back .. 1 palms thrust   float: wander 0 .. 1.5   victory: amount   salute: 0 .. 1   fallfree: panic 0 .. 1.5 (feet first;
  //     pitch rig.group for belly-down)   phone: gesture amount (the CEO cameo)
  //   blendPose(name, t, k, w = 1, mask): pose `name` over the current one; w = slerp weight; mask 'upper' (spine, head, arms; IK arms are
  //     re-solved from the current hips: setPose('run') then blendPose('aim', 0, 1, 1, 'upper')), 'lower' (root, hips, legs), none = all.
  //   HModels.MULTI { ido, titan, king, ... } = { name: { he, en }, accent, css }; MULTI_KINDS; POSES; blendPose(rig, ...).
  //   The metal reflects an analytic sky from the scene's HemisphereLight (+ ambient): no envMap needed; emissive 1.5 .. 3 blooms.
  const MULTI_KINDS = ['titan', 'king', 'striker', 'captain', 'blaze', 'astro', 'ceo'];
  const MULTI = {
    ido: { name: { he: 'עידו', en: 'Ido' }, accent: 0x4da3ff, css: '#4da3ff' },
    titan: { name: { he: 'טיטאן', en: 'Titan' }, accent: 0xb48cff, css: '#b48cff' },
    king: { name: { he: 'המלך עידו', en: 'King Ido' }, accent: 0xffd23f, css: '#ffd23f' },
    striker: { name: { he: 'עידו החלוץ', en: 'Striker Ido' }, accent: 0x5cf2a8, css: '#5cf2a8' },
    captain: { name: { he: 'קפטן עידו', en: 'Captain Ido' }, accent: 0xff5a6e, css: '#ff5a6e' },
    blaze: { name: { he: 'עידו להבה', en: 'Blaze Ido' }, accent: 0xff9a3c, css: '#ff9a3c' },
    astro: { name: { he: 'עידו האסטרונאוט', en: 'Astro Ido' }, accent: 0xe8f4ff, css: '#e8f4ff' },
    ceo: { name: { he: 'עידו המנכ״ל', en: 'CEO Ido' }, accent: 0xc9b89a, css: '#c9b89a' },
  };
  // per-vertex look: [metalness, gloss (roughness = 0.72 - gloss), glow (emissive = vertex colour * glow * rig.glow), wobble (m;
  // > 0 flame flicker, < 0 cloth sway, driven by rig.update(t))]. Parts without the attribute read as matte cloth/skin.
  function lk(g, L) {
    const n = g.attributes.position.count, a = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { a[i * 4] = L[0]; a[i * 4 + 1] = L[1]; a[i * 4 + 2] = L[2] || 0; a[i * 4 + 3] = L[3] || 0; }
    g.setAttribute('look', new T.BufferAttribute(a, 4));
    return g;
  }
  // every part without an explicit look takes the look registered for its vertex colour: map = [[hex, look], ...]
  function lookByColor(list, map) {
    const keys = map.map((m) => { const c = C(m[0]); return [c.r, c.g, c.b, m[1]]; });
    list.forEach((g) => {
      if (g.attributes.look || !g.attributes.color) return;
      const col = g.attributes.color.array, n = g.attributes.position.count; let a = null;
      for (let i = 0; i < n; i++) {
        const r = col[i * 3], gg = col[i * 3 + 1], b = col[i * 3 + 2];
        for (let k = 0; k < keys.length; k++) {
          const K = keys[k];
          if (Math.abs(K[0] - r) + Math.abs(K[1] - gg) + Math.abs(K[2] - b) < 1e-4) {
            if (!a) a = new Float32Array(n * 4);
            const L = K[3]; a[i * 4] = L[0]; a[i * 4 + 1] = L[1]; a[i * 4 + 2] = L[2] || 0; a[i * 4 + 3] = L[3] || 0; break;
          }
        }
      }
      if (a) g.setAttribute('look', new T.BufferAttribute(a, 4));
    });
    return list;
  }
  // per-vertex edits: colours from fn(x, y, z) -> hex, the wobble channel from fn(x, y, z) -> metres, glow from fn -> strength
  function tint(g, fn) { const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const k = C(fn(p.getX(i), p.getY(i), p.getZ(i))); c.setXYZ(i, k.r, k.g, k.b); } return g; }
  function wob(g, fn) { const p = g.attributes.position, a = g.attributes.look; for (let i = 0; i < p.count; i++) a.setW(i, fn(p.getX(i), p.getY(i), p.getZ(i))); return g; }
  function glo(g, fn) { const p = g.attributes.position, a = g.attributes.look; for (let i = 0; i < p.count; i++) a.setZ(i, fn(p.getX(i), p.getY(i), p.getZ(i))); return g; }
  const sk = (g, bone) => (bone === null || bone === undefined ? g : skinned(g, bone));
  // a lathed sleeve from a to b: prof = [[t 0..1, radius, depthSquash?], ...]. theta 0 = front (+z), +pi/2 = the rig's left (+x).
  // o: { th0, th1 (partial shell), sq (front/back squash), cap: 'a' | 'b' | 'ab' (flat end caps) }. bone null -> rigid part.
  function tubeProf(a, b, prof, seg, color, bone, o) {
    o = o || {};
    const full = o.th0 === undefined, th0 = full ? 0 : o.th0, th1 = full ? Math.PI * 2 : o.th1;
    const A = new T.Vector3(a[0], a[1], a[2]), D = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = D.length() || 1e-6; D.multiplyScalar(1 / len);
    const F = new T.Vector3(0, 0, 1); F.addScaledVector(D, -F.dot(D)); if (F.lengthSq() < 1e-6) F.set(0, 1, 0); F.normalize();
    const S = new T.Vector3().crossVectors(F, D), n = full ? seg : seg + 1, pos = [], idx = [];
    const ring = (i, j, out) => { const t = prof[i][0], r = prof[i][1], sq = prof[i][2] === undefined ? (o.sq || 1) : prof[i][2], th = th0 + (th1 - th0) * j / seg, sx = Math.sin(th) * r, fz = Math.cos(th) * r * sq, l = len * t;
      out.push(A.x + D.x * l + S.x * sx + F.x * fz, A.y + D.y * l + S.y * sx + F.y * fz, A.z + D.z * l + S.z * sx + F.z * fz); };
    for (let i = 0; i < prof.length; i++) for (let j = 0; j < n; j++) ring(i, j, pos);
    for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < seg; j++) {
      const j1 = full ? (j + 1) % seg : j + 1, p = i * n + j, q2 = i * n + j1, r2 = (i + 1) * n + j1, s2 = (i + 1) * n + j;
      idx.push(p, s2, r2, p, r2, q2);
    }
    if (o.cap) [['a', 0], ['b', prof.length - 1]].forEach((c) => { // flat caps with their own vertices (hard edge)
      if (o.cap.indexOf(c[0]) < 0) return;
      const base = pos.length / 3, l = len * prof[c[1]][0];
      for (let j = 0; j < n; j++) ring(c[1], j, pos);
      const ci = pos.length / 3; pos.push(A.x + D.x * l, A.y + D.y * l, A.z + D.z * l);
      for (let j = 0; j < seg; j++) { const j1 = full ? (j + 1) % seg : j + 1; if (c[0] === 'b') idx.push(ci, base + j1, base + j); else idx.push(ci, base + j, base + j1); }
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
    return sk(prep(g, color), bone);
  }
  // smooth torso shapes. TS = { rows: [[y, halfWidth, front, back], ...] bottom -> top, e: superellipse exponent (1 = ellipse, lower = boxier) }
  function tsRow(TS, y) {
    const R = TS.rows; if (y <= R[0][0]) return R[0];
    for (let i = 1; i < R.length; i++) if (y <= R[i][0]) { const a = R[i - 1], b = R[i], t = (y - a[0]) / (b[0] - a[0]); return [y, lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; }
    return R[R.length - 1];
  }
  // a point on the torso at height y and angle a (0 = front centre, pi/2 = the left side, pi = back centre; negative = right), pushed out by lift
  function tsPoint(TS, y, a, lift) {
    const r = tsRow(TS, y), e = TS.e || 0.8, s = Math.sin(a), c = Math.cos(a), d = c >= 0 ? r[2] : r[3];
    const x = r[1] * Math.sign(s) * Math.pow(Math.abs(s), e), z = d * Math.sign(c) * Math.pow(Math.abs(c), e);
    if (!lift) return [x, y, z];
    const p = 2 / e, nx = Math.sign(s) * Math.pow(Math.abs(x / r[1]), p - 1) / r[1], nz = Math.sign(c) * Math.pow(Math.abs(z / d), p - 1) / d, l = Math.hypot(nx, nz) || 1;
    return [x + nx / l * lift, y, z + nz / l * lift];
  }
  function torsoLoft(TS, color, bone, n, y0, y1) {
    n = n || 9; const col = C(color);
    const rows = TS.rows.filter((r) => (y0 === undefined || r[0] >= y0 - 1e-6) && (y1 === undefined || r[0] <= y1 + 1e-6)).map((r) => {
      const out = []; for (let j = 0; j < n; j++) { const p = tsPoint(TS, r[0], j / (n - 1) * Math.PI, 0); out.push([j === 0 || j === n - 1 ? 0 : p[0], p[1], p[2], col]); } return out; });
    return sk(loft(rows, 0, rows.length - 1, 0, n - 1), bone);
  }
  // grid surface from fn(u, v) -> [x, y, z]; us/vs = sample lists; faces away from `centre` (or toward it with inward = true)
  function gridSurf(fn, us, vs, centre, color, bone, inward) {
    const pos = [], idx = [], nu = us.length, nv = vs.length;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = fn(us[i], vs[j]); pos.push(p[0], p[1], p[2]); }
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const p = j * nu + i, q2 = p + nu; idx.push(p, p + 1, q2, p + 1, q2 + 1, q2); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
    const nrm = g.attributes.normal, mid = Math.floor(nv / 2) * nu + Math.floor(nu / 2);
    const d = nrm.getX(mid) * (pos[mid * 3] - centre[0]) + nrm.getY(mid) * (pos[mid * 3 + 1] - centre[1]) + nrm.getZ(mid) * (pos[mid * 3 + 2] - centre[2]);
    if ((d < 0) !== !!inward) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } g.computeVertexNormals(); }
    return sk(prep(g, color), bone);
  }
  function lin01(n) { const a = []; for (let i = 0; i <= n; i++) a.push(i / n); return a; }
  // sample list with a narrow border step (for bevelled plates): 0, bw, ..., 1 - bw, 1
  function bev01(n, bw) { const a = [0]; for (let i = 0; i <= n; i++) a.push(bw + (1 - 2 * bw) * i / n); a.push(1); return a; }
  // a plate lying on a torso: quad corners c00, c10, c11, c01 = [y, angle] (u runs c00 -> c10, v runs c00 -> c01); raised by
  // lift in the middle and bevelled down to edge at the border (edge undefined -> a flat strip)
  function tsPlate(TS, c00, c10, c11, c01, nu, nv, lift, color, bone, edge) {
    const us = edge === undefined ? lin01(nu) : bev01(nu, 0.14), vs = edge === undefined ? lin01(nv) : bev01(nv, 0.14);
    return gridSurf((u, v) => {
      const y = lerp(lerp(c00[0], c10[0], u), lerp(c01[0], c11[0], u), v), a = lerp(lerp(c00[1], c10[1], u), lerp(c01[1], c11[1], u), v);
      const rim = edge !== undefined && (u < 1e-6 || u > 1 - 1e-6 || v < 1e-6 || v > 1 - 1e-6);
      return tsPoint(TS, y, a, rim ? edge : lift);
    }, us, vs, [0, (c00[0] + c11[0]) / 2, 0], color, bone);
  }
  // a shell on the head: fn(u, v) -> [azimuth, polar, scale] (see headPoint); rigid when bone is null
  function headPatch(fn, nu, nv, color, bone, inward) {
    return gridSurf((u, v) => { const q = fn(u, v); return headPoint(q[0], q[1], q[2]); }, lin01(nu), lin01(nv), [0, 1.615, 0.012], color, bone, inward);
  }
  // part of a sphere: centre c, radius r, phi (around y: pi/2 = front, pi = left) and theta (0 = top) ranges, then scale, euler, translate
  function dome(c, r, ws, hs, phi0, phiLen, th0, thLen, scale, rot, color, bone) {
    const g = new T.SphereGeometry(r, ws, hs, phi0, phiLen, th0, thLen);
    if (scale) g.scale(scale[0], scale[1], scale[2]);
    if (rot) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rot[0] || 0, rot[1] || 0, rot[2] || 0)));
    g.translate(c[0], c[1], c[2]);
    return sk(prep(g, color), bone);
  }
  function torus(c, R0, r, rs, ts, arc, scale, rot, color, bone) {
    const g = new T.TorusGeometry(R0, r, rs, ts, arc === undefined ? Math.PI * 2 : arc);
    if (scale) g.scale(scale[0], scale[1], scale[2]);
    if (rot) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rot[0] || 0, rot[1] || 0, rot[2] || 0)));
    g.translate(c[0], c[1], c[2]);
    return sk(prep(g, color), bone);
  }
  function xbox(cx, cy, cz, sx, sy, sz, color, bone, rot) { // a box, optionally rotated about its centre
    const g = box(0, 0, 0, sx, sy, sz, color); if (rot) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rot[0] || 0, rot[1] || 0, rot[2] || 0)));
    g.translate(cx, cy, cz); return sk(g, bone);
  }
  // the skinned (or rigid) material of the chapter-4 rigs: metalness / roughness / emissive from `look`, plus an analytic sky
  // reflection built from the scene's hemisphere + ambient light (the heist env map is a night city, wrong for Katzir at noon).
  // u = { uGlow, uTime }: uniform objects shared by all materials of one rig (rig.glow(k), rig.update(t)).
  const MULTI_SH = {
    vp: 'attribute vec4 look;\nvarying vec4 vLook;\nuniform float uTime;',
    vs: ['vLook = look;',
      'if (look.w > 0.0) {',
      '  float mPh = position.x * 37.0 + position.z * 29.0;',
      '  transformed.x += look.w * 0.55 * sin(uTime * 11.0 + mPh + position.y * 31.0);',
      '  transformed.z += look.w * 0.55 * cos(uTime * 9.3 + mPh * 1.3 + position.y * 27.0);',
      '  transformed.y += look.w * (0.5 + 0.7 * sin(uTime * 13.7 + mPh * 0.7));',
      '} else if (look.w < 0.0) {',
      '  transformed.z += look.w * sin(uTime * 2.3 + position.y * 5.0 + position.x * 3.0);',
      '  transformed.x += look.w * 0.35 * sin(uTime * 1.7 + position.y * 4.0);',
      '}'].join('\n'),
    fp: 'varying vec4 vLook;\nuniform float uGlow;',
    look: ['roughnessFactor = clamp(0.72 - vLook.y, 0.045, 1.0);',
      'metalnessFactor = clamp(vLook.x, 0.0, 1.0);',
      'diffuseColor.rgb *= 1.0 - 0.8 * clamp(vLook.z, 0.0, 1.0);'].join('\n'),
    glow: '#ifdef USE_COLOR\n  totalEmissiveRadiance += vColor.rgb * vLook.z * uGlow;\n#endif',
    env: ['{',
      '  vec3 mR = inverseTransformDirection(reflect(-geometry.viewDir, geometry.normal), viewMatrix);',
      '  vec3 mSky = ambientLightColor, mGnd = ambientLightColor * 0.4;',
      '  #if NUM_HEMI_LIGHTS > 0',
      '    mSky += hemisphereLights[0].skyColor; mGnd += hemisphereLights[0].groundColor * 0.7;',
      '  #endif',
      '  float mRo = material.specularRoughness, mW = 0.05 + mRo * 0.9;',
      '  vec3 mEnv = mix(mGnd, mSky, smoothstep(-mW, mW, mR.y));',
      '  mEnv += mSky * (1.0 - mRo) * (0.8 * exp(-pow((mR.y - 0.1) / 0.13, 2.0)) + 0.6 * smoothstep(0.72, 0.97, mR.y));',
      '  reflectedLight.indirectSpecular += mEnv * BRDF_Specular_GGX_Environment(geometry.viewDir, geometry.normal, material.specularColor, mRo);',
      '}'].join('\n'),
  };
  function multiMaterial(skin, u) {
    u = u || { uGlow: { value: 1 }, uTime: { value: 0 } };
    const m = new T.MeshStandardMaterial({ vertexColors: true, skinning: !!skin, roughness: 0.72, metalness: 0.0 });
    m.userData.lin = true; m.userData.u = u; // lin: already linear (Heist.linearize must leave it alone)
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uGlow = u.uGlow; sh.uniforms.uTime = u.uTime;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + MULTI_SH.vp).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + MULTI_SH.vs);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + MULTI_SH.fp)
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + MULTI_SH.look)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + MULTI_SH.glow)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + MULTI_SH.env);
    };
    m.customProgramCacheKey = () => 'hm-multi-1';
    return m;
  }
  // rigid chapter-4 props without per-rig uniforms (the ball) share one material per renderer
  function multiRigidMat() {
    if (!MAT.multiRigid || MAT.multiRigid.userData.gen !== GEN) { MAT.multiRigid = multiMaterial(false); MAT.multiRigid.userData.gen = GEN; }
    return MAT.multiRigid;
  }
  // Ido's face and haircut (shared by every Ido)
  const IDO_FACE = { skin: 0xe8c2a1, hair: 0x2b1d13, hairStyle: 'fade', brows: 0x2b1d13, crew: 'ido', fem: false };
  function profR(prof, t) {
    if (t <= prof[0][0]) return prof[0][1];
    for (let i = 1; i < prof.length; i++) if (t <= prof[i][0]) { const a = prof[i - 1], b = prof[i]; return lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0])); }
    return prof[prof.length - 1][1];
  }
  // a strip or band hugging a tubeProf sleeve between t0 and t1 (the sleeve's own parameter), lifted off its surface
  function overlay(a, b, prof, t0, t1, lift, seg, color, bone, o, n) {
    n = n || 3; const pr = [];
    for (let i = 0; i <= n; i++) pr.push([i / n, profR(prof, lerp(t0, t1, i / n)) + lift]);
    return tubeProf(L3(a, b, t0), L3(a, b, t1), pr, seg, color, bone, o);
  }

  // ---- TITAN, the armoured Ido (the video's suit): glossy black-gunmetal plates over a dark under-suit, champagne-silver
  // trim, violet glowing seams, a helmet with a retractable face plate and a cannon on a two-part arm over the left shoulder
  const TITAN = { plate: 0x454a59, plate2: 0x333744, under: 0x0e0f13, trim: 0xd3cebd, seam: 0xa860ff, lamp: 0xbfe2ff, visor: 0x1c1830, liner: 0x08080b };
  const LK = { plate: [1, 0.4], plate2: [1, 0.34], under: [0.2, 0.24], trim: [0.9, 0.28], seam: [0, 0.3, 2.7], seamDim: [0, 0.3, 1.7], lamp: [0, 0.3, 2.4], visor: [0.85, 0.6], liner: [0, 0] };
  const TITAN_UN = { e: 0.8, rows: [[0.99, 0.150, 0.105, 0.100], [1.08, 0.146, 0.108, 0.102], [1.19, 0.170, 0.126, 0.112], [1.30, 0.190, 0.140, 0.120]] };
  const TITAN_CU = { e: 0.78, rows: [[1.185, 0.184, 0.141, 0.123], [1.26, 0.214, 0.160, 0.132], [1.345, 0.228, 0.170, 0.142], [1.42, 0.216, 0.152, 0.134], [1.47, 0.152, 0.110, 0.108], [1.505, 0.094, 0.082, 0.086]] };
  const TITAN_HIP = { e: 0.8, rows: [[0.84, 0.125, 0.088, 0.098], [0.90, 0.170, 0.106, 0.116], [0.96, 0.180, 0.114, 0.120], [1.03, 0.160, 0.110, 0.106]] };
  const TH = { A: Math.PI * 0.34, top: Math.PI * 0.30, hc: [0, 1.615, 0.012] };
  // helmet scale: a little wider toward the jaw than a bare head
  function titanS(th) { return 1.3 + 0.13 * smooth01((th / Math.PI - 0.5) / 0.32); }
  // lower edge of the face opening over azimuth: the chin in the middle, rising into cheek guards at the sides
  function titanJaw(a) { return Math.PI * (0.83 - 0.30 * smooth01((Math.abs(a) / Math.PI - 0.15) / 0.19)); }
  function titanHelmet(out) {
    const HD = BN.head, c = TITAN, PI = Math.PI, A = TH.A, top = TH.top;
    const P = (g, L) => { out.push(lk(g, L)); return g; };
    const P2 = (g, L) => { lk(g, L); out.push(g, mirrorX(g)); };
    // shell: back + sides, brow, chin + cheek guards
    P(headPatch((u, v) => { const th = lerp(0.002, PI * 0.9, v); return [lerp(A, PI * 2 - A, u), th, titanS(th)]; }, 22, 10, c.plate, HD), LK.plate);
    P(headPatch((u, v) => { const th = lerp(0.002, top, v); return [lerp(-A, A, u), th, titanS(th)]; }, 8, 4, c.plate, HD), LK.plate);
    P(headPatch((u, v) => { const a = lerp(-A, A, u), th = lerp(titanJaw(a), PI * 0.9, v); return [a, th, titanS(th)]; }, 14, 4, c.plate, HD), LK.plate);
    // the padded lip of the face opening (so the helmet reads as thick and is never see-through)
    const loop = [], N = 10;
    for (let i = 0; i < N; i++) loop.push([lerp(-A, A, i / N), top]);
    for (let i = 0; i < 4; i++) loop.push([A, lerp(top, titanJaw(A), i / 4)]);
    for (let i = 0; i < N; i++) { const a = lerp(A, -A, i / N); loop.push([a, titanJaw(a)]); }
    for (let i = 0; i <= 4; i++) loop.push([-A, lerp(titanJaw(A), top, i / 4)]);
    const us = loop.map((p, i) => i / (loop.length - 1));
    P(gridSurf((u, v) => { const q2 = loop[Math.round(u * (loop.length - 1))]; return headPoint(q2[0], q2[1], lerp(titanS(q2[1]), 1.03, v)); }, us, [0, 1], headPoint(0, PI * 0.56, 0.6), c.liner, HD, true), LK.liner);
    // raised centre ridge from the brow over the crown to the nape (constant width)
    const cs = 1.34, rx = 0.092 * cs, ry = 0.112 * cs, rz = 0.1 * cs, cw = 0.031;
    P(gridSurf((u, v) => { const ph = lerp(-PI * 0.375, PI * 0.6, v), x = lerp(-cw, cw, u), k = Math.sqrt(1 - (x / rx) * (x / rx)) + (Math.abs(x) > cw * 0.9 ? -0.03 : 0);
      return [x, 1.615 + ry * Math.cos(ph) * k, 0.012 - (ph < 0 ? rz : rz * 0.92) * Math.sin(ph) * k]; }, [0, 0.12, 0.5, 0.88, 1], lin01(12), TH.hc, c.plate2, HD), LK.plate);
    // cheek plates, their silver leading edge, the violet jaw seam and the ear hub
    P2(headPatch((u, v) => { const th = lerp(PI * 0.5, PI * 0.88, v); return [lerp(PI * 0.365, PI * 0.63, u), th, titanS(th) + 0.035]; }, 4, 5, c.plate2, HD), LK.plate2);
    P2(headPatch((u, v) => { const th = lerp(PI * 0.5, PI * 0.86, v); return [lerp(PI * 0.335, PI * 0.368, u), th, titanS(th) + 0.04]; }, 1, 5, c.trim, HD), LK.trim);
    P2(headPatch((u, v) => { const th = lerp(PI * 0.725, PI * 0.755, v); return [lerp(PI * 0.4, PI * 0.62, u), th, titanS(th) + 0.047]; }, 5, 1, c.seam, HD), LK.seam);
    [1, -1].forEach((sd) => {
      const e = headPoint(sd * PI / 2, PI * 0.5, titanS(PI * 0.5) + 0.01);
      P(sk(cyl(0.031, 0.034, 0.02, 10, 'x', e[0] + sd * 0.004, e[1], e[2] - 0.004, c.under), HD), LK.plate2);
      P(sk(cyl(0.014, 0.016, 0.008, 8, 'x', e[0] + sd * 0.016, e[1], e[2] - 0.004, c.seam), HD), LK.seamDim);
    });
    // neck seal
    P(tubeProf([0, 1.425, -0.006], [0, 1.548, -0.002], [[0, 0.076], [0.4, 0.066], [1, 0.064]], 10, c.under, HD), LK.under);
  }
  // the face plate: a rigid part on the head bone (rig.setVisor), modelled in rig space around the helmet
  function titanFaceGeo() {
    const c = TITAN, PI = Math.PI, A = TH.A, p = [];
    const P = (g, L) => { p.push(lk(g, L)); return g; };
    const P2 = (g, L) => { lk(g, L); p.push(g, mirrorX(g)); };
    const sF = (th) => titanS(th) + 0.03;
    P(headPatch((u, v) => { const a = lerp(-A - 0.03, A + 0.03, u), th = lerp(TH.top - PI * 0.035, titanJaw(a) + PI * 0.04, v); return [a, th, sF(th)]; }, 16, 9, c.plate, null), LK.plate);
    // dark visor band with two slanted violet eye slits
    P(headPatch((u, v) => { const th = lerp(PI * 0.385, PI * 0.478, v); return [lerp(-PI * 0.285, PI * 0.285, u), th, sF(th) + 0.012]; }, 12, 2, c.visor, null), LK.visor);
    P2(headPatch((u, v) => { const a = lerp(PI * 0.055, PI * 0.225, u), th = lerp(PI * 0.432, PI * 0.412, u) + lerp(-PI * 0.011, PI * 0.011, v); return [a, th, sF(th) + 0.02]; }, 4, 1, c.seam, null), [0, 0.3, 2.6]);
    // silver bands: from the crown down the edge of the plate and in along the jaw to the chin
    P2(headPatch((u, v) => { const a = lerp(PI * 0.045, PI * 0.31, v) + lerp(-1, 1, u) * PI * lerp(0.02, 0.03, v), th = lerp(PI * 0.275, PI * 0.5, v); return [a, th, sF(th) + 0.013]; }, 1, 6, c.trim, null), LK.trim);
    P2(headPatch((u, v) => { const a = lerp(PI * 0.31, PI * 0.085, v) + lerp(-1, 1, u) * PI * lerp(0.03, 0.022, v), th = lerp(PI * 0.5, PI * 0.82, v); return [a, th, sF(th) + 0.013]; }, 1, 6, c.trim, null), LK.trim);
    // breather slots
    [0.655, 0.7].forEach((t) => P2(headPatch((u, v) => { const th = PI * (t + 0.014 * v); return [lerp(PI * 0.04, PI * 0.13, u), th, sF(th) + 0.008]; }, 2, 1, c.liner, null), LK.liner));
    const g = merge(p); g.translate(0, -1.63, 0); g.computeBoundingSphere();
    return g;
  }
  function titanParts(o, out) {
    const S = BN.spine, HP = BN.hips, c = TITAN, PI = Math.PI, UN = TITAN_UN, CU = TITAN_CU, HT = TITAN_HIP;
    const P = (g, L) => { out.push(lk(g, L)); return g; };
    const P2 = (g, L) => { lk(g, L); out.push(g, mirrorX(g)); };
    headParts(o, out); // Ido's face and hair inside the helmet
    titanHelmet(out);
    // ---- torso: under-suit, cuirass, plates and seams
    P(torsoLoft(UN, c.under, S, 9), LK.under);
    P(torsoLoft(CU, c.plate, S, 10), LK.plate);
    P(tubeProf([0, 1.488, -0.002], [0, 1.55, 0.0], [[0, 0.1], [0.5, 0.096], [1, 0.083]], 12, c.plate, S), LK.plate); // gorget
    P(torus([0, 1.55, 0], 0.081, 0.0065, 4, 14, undefined, null, [PI / 2, 0, 0], c.trim, S), LK.trim);
    P2(tsPlate(CU, [1.268, 0.11], [1.30, 1.16], [1.432, 1.02], [1.418, 0.13], 5, 4, 0.016, c.plate, S, 0.002), LK.plate);       // pectoral plates
    P2(tsPlate(CU, [1.31, 0.0], [1.374, 0.44], [1.396, 0.42], [1.34, 0.0], 4, 1, 0.0215, c.seam, S), LK.seam);                 // the violet chevron
    P2(tsPlate(CU, [1.437, 0.16], [1.418, 1.0], [1.441, 0.98], [1.459, 0.18], 4, 1, 0.021, c.trim, S), LK.trim);                // collar-bone trim
    P2(tsPlate(CU, [1.236, 0.12], [1.268, 1.12], [1.289, 1.12], [1.257, 0.12], 4, 1, 0.02, c.trim, S), LK.trim);                // under-pec trim
    P2(tsPlate(CU, [1.33, 1.2], [1.347, 1.38], [1.364, 1.38], [1.347, 1.2], 1, 1, 0.012, c.seam, S), LK.seam);                   // seam by the armpit
    for (let i = 0; i < 3; i++) { // abdominal plates and the dashes between them
      const yc = 1.148 - i * 0.056;
      P2(tsPlate(UN, [yc - 0.024, 0.05], [yc - 0.002, 0.88], [yc + 0.042, 0.88], [yc + 0.02, 0.05], 4, 2, 0.013, c.plate2, S, 0.002), LK.plate2);
      if (i < 2) P2(tsPlate(UN, [yc - 0.034, 0.24], [yc - 0.027, 0.5], [yc - 0.019, 0.5], [yc - 0.026, 0.24], 1, 1, 0.009, c.seam, S), LK.seamDim);
    }
    P2(tsPlate(UN, [1.02, 0.98], [1.03, 1.52], [1.155, 1.48], [1.165, 1.0], 3, 3, 0.013, c.trim, S, 0.002), LK.trim);          // flank plates
    P2(tsPlate(CU, [1.25, 2.0], [1.25, 3.0], [1.44, 3.0], [1.43, 2.12], 4, 4, 0.014, c.plate, S, 0.002), LK.plate);             // back plates
    P2(tsPlate(UN, [1.02, 2.15], [1.02, 2.98], [1.17, 2.98], [1.17, 2.15], 3, 3, 0.012, c.plate2, S, 0.002), LK.plate2);
    P2(tsPlate(CU, [1.225, 2.7], [1.225, 2.78], [1.42, 2.82], [1.42, 2.74], 1, 3, 0.018, c.seam, S), LK.seamDim);
    [1.05, 1.11, 1.17, 1.25, 1.33, 1.41].forEach((y) => P(xbox(0, y, tsPoint(y < 1.19 ? UN : CU, y, PI, 0)[2] - 0.012, 0.05, 0.048, 0.03, c.plate2, S), LK.plate2)); // spine
    [1, -1].forEach((sd) => { // back thrusters
      const a = [sd * 0.105, 1.365, -0.148], b = [sd * 0.105, 1.275, -0.186];
      P(tubeProf(a, b, [[0, 0.03], [0.25, 0.043], [1, 0.037]], 8, c.plate2, S), LK.plate2);
      P(tubeProf(L3(a, b, 0.9), L3(a, b, 0.93), [[0, 0.031], [1, 0.031]], 8, c.seam, S, { cap: 'b' }), LK.seamDim);
    });
    P(xbox(0.165, 1.41, -0.152, 0.09, 0.105, 0.07, c.plate2, S), LK.plate2); // cannon mount
    P(xbox(0.165, 1.468, -0.152, 0.07, 0.012, 0.055, c.trim, S), LK.trim);
    // ---- pelvis
    P(torsoLoft(HT, c.under, HP, 9), LK.under);
    P(sbox(0, 0.86, 0.0, 0.11, 0.07, 0.13, c.under, HP), LK.under);
    P(tsPlate(HT, [0.984, -PI], [0.984, PI], [1.03, PI], [1.03, -PI], 24, 1, 0.012, c.plate, HP), LK.plate);                       // belt
    P(tsPlate(HT, [0.998, -0.2], [0.998, 0.2], [1.016, 0.2], [1.016, -0.2], 2, 1, 0.02, c.seam, HP), LK.seam);                  // belt light
    P(tsPlate(HT, [0.86, -0.42], [0.86, 0.42], [0.98, 0.5], [0.98, -0.5], 4, 3, 0.016, c.plate2, HP, 0.002), LK.plate2);            // front plate
    P2(tsPlate(HT, [0.862, 0.78], [0.872, 1.75], [0.983, 1.7], [0.983, 0.72], 4, 3, 0.022, c.trim, HP, 0.003), LK.trim);          // hip plates
    P2(tsPlate(HT, [0.922, 1.1], [0.922, 1.22], [0.944, 1.22], [0.944, 1.1], 1, 1, 0.029, c.lamp, HP), LK.lamp);
    P2(tsPlate(HT, [0.87, 2.0], [0.87, PI], [0.983, PI], [0.983, 2.0], 4, 3, 0.016, c.plate2, HP, 0.002), LK.plate2);
    // ---- arms and legs
    [1, -1].forEach((sd) => {
      const U = sd > 0 ? BN.uArmL : BN.uArmR, F = sd > 0 ? BN.fArmL : BN.fArmR, TG = sd > 0 ? BN.thighL : BN.thighR, SH = sd > 0 ? BN.shinL : BN.shinR;
      const arc = (t0, t1) => (sd > 0 ? { th0: t0, th1: t1 } : { th0: -t1, th1: -t0 });
      // pauldron (on the torso, so a raised arm slides out from under it), its trim ring and under-cap
      const pc = [sd * 0.25, 1.432, -0.004], pr = 0.128, prot = new T.Matrix4().makeRotationZ(-sd * 0.45), psc = [1.0, 0.84, 1.14];
      P(dome(pc, pr, 14, 7, 0, PI * 2, 0, PI * 0.6, psc, [0, 0, -sd * 0.45], c.plate, S), LK.plate);
      const pph = sd > 0 ? PI - 0.62 : -0.62; // a raised outer lame with a silver edge
      P(dome(pc, pr * 1.035, 6, 6, pph, 1.24, PI * 0.06, PI * 0.47, psc, [0, 0, -sd * 0.45], c.plate2, S), LK.plate2);
      P(dome(pc, pr * 1.045, 6, 1, pph, 1.24, PI * 0.5, PI * 0.045, psc, [0, 0, -sd * 0.45], c.trim, S), LK.trim);
      P(dome(pc, pr * 1.03, 8, 1, pph - 0.3, 1.84, PI * 0.555, PI * 0.022, psc, [0, 0, -sd * 0.45], c.seam, S), LK.seam); // violet seam under the lame
      const rim = new T.TorusGeometry(pr * Math.sin(PI * 0.6), 0.0085, 5, 18); rim.rotateX(PI / 2); rim.translate(0, pr * Math.cos(PI * 0.6), 0); rim.scale(psc[0], psc[1], psc[2]); rim.applyMatrix4(prot); rim.translate(pc[0], pc[1], pc[2]);
      P(skinned(prep(rim, c.trim), S), LK.trim);
      const und = new T.CircleGeometry(pr * Math.sin(PI * 0.6), 14); und.rotateX(PI / 2); und.translate(0, pr * Math.cos(PI * 0.6) + 0.004, 0); und.scale(psc[0], psc[1], psc[2]); und.applyMatrix4(prot); und.translate(pc[0], pc[1], pc[2]);
      P(skinned(prep(und, c.liner), S), LK.liner);
      P(tsPlate(CU, [1.41, sd * 0.99], [1.372, sd * 1.17], [1.39, sd * 1.19], [1.428, sd * 1.01], 1, 1, 0.026, c.seam, S), LK.seam); // the seam where pauldron meets chest
      // upper arm
      const s0 = [sd * 0.222, 1.405, 0], e0 = [sd * 0.248, 1.125, -0.005], w0 = [sd * 0.26, 0.875, 0.01];
      P(ball(s0, 0.08, c.under, U, 1, 1, 1, 8, 6), LK.under);
      P(dome([s0[0] + sd * 0.018, s0[1] - 0.045, 0], 0.098, 8, 4, sd > 0 ? PI - 1.35 : -1.35, 2.7, PI * 0.22, PI * 0.4, [1, 1.1, 1.08], null, c.plate2, U), LK.plate2); // second lame, moves with the arm
      P(tubeProf(s0, e0, [[0, 0.074], [0.5, 0.07], [1, 0.06]], 9, c.under, U), LK.under);
      const up = [[0, 0.079], [0.14, 0.089], [0.7, 0.084], [1, 0.071]], ua = L3(s0, e0, 0.2), ub = L3(s0, e0, 0.9);
      P(tubeProf(ua, ub, up, 10, c.plate, U), LK.plate);
      P(overlay(ua, ub, up, 0.22, 0.8, 0.005, 4, c.trim, U, arc(1.05, 2.1)), LK.trim);
      P(torus(L3(s0, e0, 0.945), 0.066, 0.0065, 4, 12, undefined, null, [PI / 2, 0, 0], c.seam, U), LK.seam);
      // elbow, gauntlet, glove
      P(ball(e0, 0.064, c.under, F, 1, 1, 1, 7, 5), LK.under);
      P(ball([e0[0] + sd * 0.012, e0[1] - 0.004, e0[2] - 0.026], 0.058, c.plate, F, 1, 1.1, 1, 7, 5), LK.plate);
      const gp = [[0, 0.068], [0.1, 0.085], [0.45, 0.081], [0.86, 0.066], [1, 0.07]], ga = L3(e0, w0, 0.05), gb = L3(e0, w0, 1.03);
      P(tubeProf(ga, gb, gp, 10, c.plate, F), LK.plate);
      P(overlay(ga, gb, gp, 0.82, 0.99, 0.004, 10, c.trim, F), LK.trim);
      P(overlay(ga, gb, gp, 0.26, 0.66, 0.004, 1, c.seam, F, arc(1.5, 1.64)), LK.seam);
      P(overlay(ga, gb, gp, 0.08, 0.103, 0.004, 7, c.seam, F, arc(0.45, 2.7)), LK.seamDim);
      const hx = w0[0], wy = BIND.wristY;
      P(skinned(hexa([[hx - 0.021, wy - 0.112, -0.036], [hx + 0.021, wy - 0.112, -0.036], [hx + 0.03, wy - 0.002, -0.05], [hx - 0.03, wy - 0.002, -0.05],
        [hx - 0.019, wy - 0.107, 0.054], [hx + 0.019, wy - 0.107, 0.054], [hx + 0.03, wy - 0.002, 0.062], [hx - 0.03, wy - 0.002, 0.062]], c.plate2), F), LK.plate2);
      P(xbox(hx + sd * 0.03, wy - 0.05, 0.006, 0.012, 0.062, 0.084, c.trim, F), LK.trim); // back-of-hand guard
      // thigh
      const h0 = [sd * 0.104, 0.965, 0], k0 = [sd * 0.098, 0.505, 0.01], a0 = [sd * 0.094, 0.085, -0.008];
      P(tubeProf(h0, k0, [[0, 0.1], [0.5, 0.09], [1, 0.07]], 10, c.under, TG), LK.under);
      const tp = [[0, 0.104], [0.14, 0.118], [0.6, 0.106], [1, 0.086]], ta = L3(h0, k0, 0.06), tb = L3(h0, k0, 0.86);
      P(tubeProf(ta, tb, tp, 10, c.plate, TG), LK.plate);
      P(overlay(ta, tb, tp, 0.2, 0.8, 0.005, 4, c.trim, TG, arc(0.5, 1.3)), LK.trim);
      P(overlay(ta, tb, tp, 0.36, 0.64, 0.0045, 1, c.seam, TG, { th0: -0.035, th1: 0.035 }), LK.seam);
      // knee and greave
      P(ball(k0, 0.068, c.under, SH, 1, 1, 1, 7, 5), LK.under);
      P(dome([k0[0], k0[1] - 0.004, k0[2] + 0.03], 0.081, 8, 6, 0, PI, PI * 0.1, PI * 0.78, [0.95, 1.2, 0.85], null, c.plate, SH), LK.plate);
      P(xbox(k0[0], k0[1] - 0.085, k0[2] + 0.088, 0.075, 0.014, 0.012, c.trim, SH), LK.trim);
      const sp = [[0, 0.072], [0.1, 0.09], [0.42, 0.088], [0.78, 0.072], [1, 0.085]], sa = [k0[0], 0.5, 0.008];
      P(tubeProf(sa, a0, sp, 10, c.plate, SH), LK.plate);
      P(overlay(sa, a0, sp, 0.56, 0.84, 0.004, 1, c.seam, SH, arc(1.5, 1.64)), LK.seam);
      P(overlay(sa, a0, sp, 0.9, 1.0, 0.004, 10, c.trim, SH), LK.trim);
      // boot
      const bx = a0[0];
      P(skinned(hexa([[bx - 0.064, 0.03, -0.105], [bx + 0.064, 0.03, -0.105], [bx + 0.06, 0.13, -0.092], [bx - 0.06, 0.13, -0.092],
        [bx - 0.054, 0.03, 0.218], [bx + 0.054, 0.03, 0.218], [bx + 0.046, 0.082, 0.2], [bx - 0.046, 0.082, 0.2]], c.plate, 'b'), SH), LK.plate);
      P(sbox(bx, 0.016, 0.058, 0.134, 0.032, 0.335, c.under, SH), LK.under);
      P(xbox(bx, 0.05, 0.208, 0.1, 0.05, 0.03, c.trim, SH), LK.trim);
      P(xbox(bx, 0.075, -0.108, 0.09, 0.08, 0.026, c.plate2, SH), LK.plate2);
    });
  }
  // the cannon: three rigid parts (lower strut, upper strut, gun), each modelled around its own pivot
  function titanCannonGeo() {
    const c = TITAN, PI = Math.PI;
    const mk = (fn) => { const p = []; fn((g, L) => { p.push(lk(g, L)); return g; }); const g = merge(p); g.computeBoundingSphere(); return g; };
    const B1 = [0.03, 0.3, -0.03], C2 = [0.0, 0.1, 0.11], bp = [[0, 0.031], [0.1, 0.035], [0.9, 0.031], [1, 0.028]];
    const strut1 = mk((P) => {
      P(tubeProf([0, 0, 0], B1, bp, 6, c.plate2, null, { sq: 1.5 }), LK.plate2);
      P(overlay([0, 0, 0], B1, bp, 0.2, 0.8, 0.003, 2, c.seam, null, { th0: 1.3, th1: 1.84 }), LK.seamDim);
      P(cyl(0.042, 0.042, 0.074, 10, 'x', 0, 0, 0, c.under), LK.plate2);
      P(cyl(0.02, 0.02, 0.082, 8, 'x', 0, 0, 0, c.trim), LK.trim);
      P(tube([0.0, 0.035, -0.056], [0.024, 0.18, -0.07], 0.015, c.under, 6), LK.plate2);   // hydraulic ram
      P(tube([0.024, 0.18, -0.07], [0.03, 0.275, -0.056], 0.008, c.trim, 6), LK.trim);
      P(cyl(0.036, 0.036, 0.064, 10, 'x', B1[0], B1[1], B1[2], c.plate), LK.plate);
      P(cyl(0.017, 0.017, 0.072, 8, 'x', B1[0], B1[1], B1[2], c.trim), LK.trim);
    });
    const strut2 = mk((P) => {
      P(tubeProf([0, 0, 0], C2, [[0, 0.025], [1, 0.021]], 6, c.plate2, null, { sq: 1.35 }), LK.plate2);
      P(cyl(0.032, 0.036, 0.03, 10, 'y', C2[0], C2[1] - 0.004, C2[2], c.trim), LK.trim);
    });
    const gun = mk((P) => {
      P(hexa([[-0.062, -0.05, -0.15], [0.062, -0.05, -0.15], [0.062, 0.056, -0.15], [-0.062, 0.056, -0.15], [-0.054, -0.044, 0.11], [0.054, -0.044, 0.11], [0.054, 0.05, 0.11], [-0.054, 0.05, 0.11]], c.plate2), LK.plate2);
      P(box(0, 0.074, -0.035, 0.058, 0.04, 0.16, c.under), LK.under);                   // sensor housing
      P(box(0, 0.074, 0.047, 0.038, 0.022, 0.006, c.lamp), LK.lamp);
      P(box(0, 0.097, -0.035, 0.02, 0.008, 0.13, c.trim), LK.trim);
      [1, -1].forEach((sd) => {
        P(box(sd * 0.064, 0.0, -0.02, 0.008, 0.07, 0.16, c.trim), LK.trim);
        P(box(sd * 0.0695, 0.012, -0.02, 0.003, 0.011, 0.13, c.seam), LK.seam);
      });
      P(cyl(0.046, 0.05, 0.12, 12, 'z', 0, 0.002, 0.165, c.plate2), LK.plate2);          // round barrel shroud
      [0.138, 0.172].forEach((z) => P(torus([0, 0.002, z], 0.049, 0.0042, 4, 14, undefined, null, null, c.seam, null), LK.seamDim)); // cooling rings
      P(cyl(0.056, 0.056, 0.026, 12, 'z', 0, 0.002, 0.236, c.plate), LK.plate);           // muzzle collar
      P(torus([0, 0.002, 0.249], 0.043, 0.0075, 5, 14, undefined, null, null, c.trim, null), LK.trim); // silver lip
      P(cyl(0.036, 0.036, 0.003, 12, 'z', 0, 0.002, 0.2495, c.liner), LK.liner);          // the dark bore
      P(cyl(0.015, 0.015, 0.003, 10, 'z', 0, 0.002, 0.2505, c.seam), LK.seam);            // and the charge glowing in it
      P(cyl(0.037, 0.037, 0.07, 10, 'z', 0, 0.002, -0.18, c.trim), LK.trim);              // power cell
      P(torus([0, 0.002, -0.165], 0.038, 0.005, 4, 12, undefined, null, null, c.seam, null), LK.seam);
      P(box(0, -0.066, -0.02, 0.05, 0.034, 0.09, c.under), LK.plate2);                   // yoke
      P(cyl(0.03, 0.03, 0.022, 10, 'y', 0, -0.092, -0.02, c.trim), LK.trim);
    });
    return { strut1: strut1, strut2: strut2, gun: gun, B1: B1, C2: C2, gunY: 0.105, muzzle: [0, 0.002, 0.252] };
  }
  // ---- shared pieces of the gadgets and the other Idos
  // the joints of the standard skeleton in rig space (sd +1 = the rig's left); ao / lo push the arms / legs outward
  const LP = (sd, ao, lo) => ({ s0: [sd * (0.195 + (ao || 0)), 1.41, 0], e0: [sd * (0.22 + (ao || 0)), 1.125, -0.005], w0: [sd * (0.23 + (ao || 0)), 0.875, 0.01],
    h0: [sd * (0.095 + (lo || 0)), 0.96, 0], k0: [sd * (0.09 + (lo || 0)), 0.505, 0.01], a0: [sd * (0.085 + (lo || 0)), 0.09, -0.008] });
  // an arc on the outer side of a limb (see tubeProf: theta +pi/2 = the rig's left)
  const arcS = (sd, t0, t1) => (sd > 0 ? { th0: t0, th1: t1 } : { th0: -t1, th1: -t0 });
  const BODY_TS = { e: 0.8, rows: [[1.0, 0.152, 0.097, 0.092], [1.12, 0.15, 0.102, 0.094], [1.28, 0.186, 0.12, 0.106], [1.39, 0.205, 0.102, 0.094], [1.445, 0.16, 0.072, 0.072], [1.485, 0.07, 0.05, 0.05]] };
  const BODY_HIP = { e: 0.8, rows: [[0.865, 0.158, 0.092, 0.104], [0.95, 0.168, 0.1, 0.112], [1.035, 0.156, 0.099, 0.096]] };
  const BODY_PROF = { up: [[0, 0.06], [0.5, 0.056], [1, 0.047]], fp: [[0, 0.047], [0.3, 0.047], [1, 0.036]], tp: [[0, 0.097], [0.45, 0.083], [1, 0.063]], sp: [[0, 0.062], [0.4, 0.059], [1, 0.043]] };
  function dense(prof, n) { const a = []; for (let i = 0; i <= n; i++) a.push([i / n, profR(prof, i / n)]); return a; }
  function denseTS(TS, n) { const R = TS.rows, y0 = R[0][0], y1 = R[R.length - 1][0], rows = []; for (let i = 0; i <= n; i++) rows.push(tsRow(TS, lerp(y0, y1, i / n)).slice()); return { e: TS.e, rows: rows }; }
  // merge a few parts modelled around the origin, place them (position, euler) and skin them to one bone
  function grp(list, pos, rot, bone) { return sk(xf(merge(list), pos, rot), bone); }
  function mitt(x, color, bone, s) {
    const wy = BIND.wristY; s = s || 1;
    return skinned(hexa([[x - 0.016 * s, wy - 0.088 * s, -0.028 * s], [x + 0.016 * s, wy - 0.088 * s, -0.028 * s], [x + 0.022 * s, wy - 0.005, -0.038 * s], [x - 0.022 * s, wy - 0.005, -0.038 * s],
      [x - 0.014 * s, wy - 0.085 * s, 0.042 * s], [x + 0.014 * s, wy - 0.085 * s, 0.042 * s], [x + 0.022 * s, wy - 0.005, 0.048 * s], [x - 0.022 * s, wy - 0.005, 0.048 * s]], color), bone);
  }
  // per-vertex paint: fn(x, y, z) -> [linear Color, glow?, wobble?] (the geometry needs colour + look attributes)
  function paint(g, fn) {
    const p = g.attributes.position, c = g.attributes.color, a = g.attributes.look;
    for (let i = 0; i < p.count; i++) { const r = fn(p.getX(i), p.getY(i), p.getZ(i)); c.setXYZ(i, r[0].r, r[0].g, r[0].b); if (r[1] !== undefined) a.setZ(i, r[1]); if (r[2] !== undefined) a.setW(i, r[2]); }
    return g;
  }
  // a smooth body on the standard skeleton: lofted torso and pelvis, lathed limbs, mitten hands, shoes.
  // d = { c: colours { top, sleeve, shoulder?, fore, hand, pants, thigh?, knee?, shin, shoe (null = none), sole }, L: looks by the same keys,
  //       TS?, HIP?, prof? { up, fp, tp, sp }, armOut?, legOut?, hand? (scale), rings? (rows per limb) }. Returns the limb profiles for overlays.
  function suitBody(d, out) {
    const c = d.c, L = d.L || {}, S = BN.spine, HP = BN.hips, pr = Object.assign({}, BODY_PROF, d.prof), TS = d.TS || BODY_TS, HT = d.HIP || BODY_HIP;
    if (d.rings) ['up', 'fp', 'tp', 'sp'].forEach((k) => { pr[k] = dense(pr[k], d.rings); });
    const P = (g, look) => { out.push(look ? lk(g, look) : g); return g; };
    P(torsoLoft(TS, c.top, S, 10), L.top);
    P(torsoLoft(HT, c.pants, HP, 9), L.pants);
    P(sbox(0, HT.rows[0][0] + 0.005, 0, 0.1, 0.05, 0.12, c.pants, HP), L.pants);
    [1, -1].forEach((sd) => {
      const U = sd > 0 ? BN.uArmL : BN.uArmR, F = sd > 0 ? BN.fArmL : BN.fArmR, TG = sd > 0 ? BN.thighL : BN.thighR, SH = sd > 0 ? BN.shinL : BN.shinR, q = LP(sd, d.armOut, d.legOut);
      P(ball([q.s0[0] - sd * 0.002, q.s0[1] - 0.022, 0], pr.up[0][1] * 0.96, c.shoulder || c.sleeve, U, 1, 0.95, 0.95, 8, 6), L.shoulder || L.sleeve);
      P(tubeProf(q.s0, q.e0, pr.up, 9, c.sleeve, U, { sq: 0.95 }), L.sleeve);
      P(ball(q.e0, pr.fp[0][1], c.fore, F, 1, 1, 1, 7, 5), L.fore);
      P(tubeProf(q.e0, q.w0, pr.fp, 9, c.fore, F, { sq: 0.93 }), L.fore);
      P(mitt(q.w0[0], c.hand, F, d.hand), L.hand);
      P(tubeProf(q.h0, q.k0, pr.tp, 10, c.thigh || c.pants, TG), L.thigh || L.pants);
      P(ball([q.k0[0], q.k0[1], q.k0[2] + 0.002], pr.sp[0][1], c.knee || c.shin, SH, 1, 1, 1, 7, 5), L.knee || L.shin);
      P(tubeProf(q.k0, q.a0, pr.sp, 9, c.shin, SH), L.shin);
      if (c.shoe !== null && c.shoe !== undefined) shoe(q.a0[0], c.shoe, c.sole, SH).forEach((g) => P(g, L.shoe));
    });
    return pr;
  }
  const multiSphere = (geo, y, r) => { geo.boundingSphere = new T.Sphere(new T.Vector3(0, y || 0.95, 0), r || 1.4); return geo; };

  // ---- the white-tee Ido of the video (plain white tee, blue jeans, white sneakers) and the gadgets Titan hands him.
  // The gadgets are four extra SkinnedMeshes on the same skeleton (hidden until given): rig.glove / boots / pack / shoulder.
  const GAD = { plate: 0x3d4250, plate2: 0x2a2d38, trim: 0xcfd3da, glow: 0x4da3ff, jet: 0x8fd4ff, hot: 0xffb060, beam: 0x9aa8ff, liner: 0x0a0a0d, strap: 0x1c1e24 };
  function gloveGeo() { // pulse glove: a gauntlet on the right forearm, an energy cell on top, the emitter under the fist
    const p = [], c = GAD, F = BN.fArmR, q = LP(-1), wy = BIND.wristY, hx = q.w0[0];
    const P = (g, L) => { p.push(lk(g, L)); return g; };
    const gp = [[0, 0.05], [0.1, 0.06], [0.55, 0.057], [0.9, 0.048], [1, 0.052]], ga = L3(q.e0, q.w0, 0.34), gb = L3(q.e0, q.w0, 1.02), m = L3(q.e0, q.w0, 0.6);
    P(tubeProf(ga, gb, gp, 10, c.plate, F, { cap: 'a' }), LK.plate);
    P(overlay(ga, gb, gp, 0.0, 0.1, 0.005, 10, c.trim, F), LK.trim);
    P(overlay(ga, gb, gp, 0.88, 1.0, 0.004, 10, c.trim, F), LK.trim);
    P(overlay(ga, gb, gp, 0.2, 0.78, 0.004, 1, c.glow, F, arcS(-1, 1.45, 1.69)), [0, 0.3, 2.4]);
    P(overlay(ga, gb, gp, 0.135, 0.165, 0.004, 6, c.glow, F, arcS(-1, 0.5, 2.6)), [0, 0.3, 1.7]);
    P(xbox(m[0], m[1], m[2] + 0.054, 0.052, 0.1, 0.024, c.plate2, F), LK.plate2);
    P(xbox(m[0], m[1], m[2] + 0.0665, 0.024, 0.072, 0.004, c.glow, F), [0, 0.3, 2.3]);
    P(skinned(hexa([[hx - 0.022, wy - 0.094, -0.034], [hx + 0.022, wy - 0.094, -0.034], [hx + 0.028, wy - 0.002, -0.044], [hx - 0.028, wy - 0.002, -0.044],
      [hx - 0.02, wy - 0.091, 0.05], [hx + 0.02, wy - 0.091, 0.05], [hx + 0.028, wy - 0.002, 0.056], [hx - 0.028, wy - 0.002, 0.056]], c.plate2), F), LK.plate2);
    P(xbox(hx - 0.03, wy - 0.045, 0.006, 0.01, 0.062, 0.082, c.trim, F), LK.trim);
    P(skinned(cyl(0.018, 0.018, 0.005, 10, 'x', hx - 0.0365, wy - 0.045, 0.006, c.glow), F), [0, 0.3, 2.6]);
    P(skinned(cyl(0.031, 0.027, 0.02, 10, 'y', hx, wy - 0.102, 0.008, c.plate), F), LK.plate);
    P(skinned(cyl(0.021, 0.021, 0.004, 10, 'y', hx, wy - 0.1135, 0.008, c.glow), F), [0, 0.3, 3.0]);
    return multiSphere(merge(p), 0.9, 1.25);
  }
  function bootsGeo() { // jet boots: armoured shells over the sneakers, thruster pods at the ankle and heel, nozzles under the sole
    const p = [], c = GAD, P = (g, L) => { p.push(lk(g, L)); return g; };
    [1, -1].forEach((sd) => {
      const SH = sd > 0 ? BN.shinL : BN.shinR, q = LP(sd), x = q.a0[0];
      const bp = [[0, 0.064], [0.12, 0.074], [0.7, 0.066], [1, 0.07]], a = L3(q.k0, q.a0, 0.42), b = L3(q.k0, q.a0, 0.98);
      P(tubeProf(a, b, bp, 10, c.plate, SH, { cap: 'a' }), LK.plate);
      P(overlay(a, b, bp, 0, 0.1, 0.005, 10, c.trim, SH), LK.trim);
      P(overlay(a, b, bp, 0.24, 0.82, 0.004, 1, c.jet, SH, arcS(sd, 1.45, 1.69)), [0, 0.3, 2.3]);
      P(overlay(a, b, bp, 0.24, 0.82, 0.004, 1, c.jet, SH, { th0: -0.1, th1: 0.1 }), [0, 0.3, 1.6]);
      P(skinned(hexa([[x - 0.06, 0.028, -0.098], [x + 0.06, 0.028, -0.098], [x + 0.056, 0.125, -0.086], [x - 0.056, 0.125, -0.086],
        [x - 0.052, 0.028, 0.205], [x + 0.052, 0.028, 0.205], [x + 0.044, 0.074, 0.19], [x - 0.044, 0.074, 0.19]], c.plate, 'b'), SH), LK.plate);
      P(sbox(x, 0.015, 0.053, 0.128, 0.03, 0.316, c.plate2, SH), LK.plate2);
      P(xbox(x, 0.05, 0.196, 0.096, 0.046, 0.028, c.trim, SH), LK.trim);
      P(sbox(x, 0.032, 0.05, 0.133, 0.008, 0.21, c.jet, SH), [0, 0.3, 1.9]);
      P(skinned(cyl(0.024, 0.031, 0.08, 8, 'y', x + sd * 0.074, 0.11, -0.03, c.plate2), SH), LK.plate2);
      P(skinned(cyl(0.022, 0.022, 0.004, 8, 'y', x + sd * 0.074, 0.068, -0.03, c.jet), SH), [0, 0.3, 2.8]);
      P(skinned(cyl(0.024, 0.031, 0.08, 8, 'y', x, 0.115, -0.115, c.plate2), SH), LK.plate2);
      P(skinned(cyl(0.022, 0.022, 0.004, 8, 'y', x, 0.073, -0.115, c.jet), SH), [0, 0.3, 2.8]);
      [-0.03, 0.11].forEach((z) => P(skinned(cyl(0.028, 0.028, 0.004, 10, 'y', x, -0.001, z, c.jet), SH), [0, 0.3, 2.8]));
    });
    return multiSphere(merge(p), 0.9, 1.25);
  }
  function packGeo() { // missile pack: a frame on the back, two launcher pods of three missiles, straps over the shoulders
    const p = [], c = GAD, S = BN.spine, P = (g, L) => { p.push(lk(g, L)); return g; };
    P(xbox(0, 1.275, -0.137, 0.2, 0.25, 0.07, c.plate, S), LK.plate);
    P(xbox(0, 1.275, -0.175, 0.09, 0.2, 0.012, c.plate2, S), LK.plate2);
    P(xbox(0, 1.3, -0.1825, 0.02, 0.12, 0.004, c.glow, S), [0, 0.3, 2.0]);
    P(xbox(0, 1.165, -0.14, 0.15, 0.03, 0.06, c.trim, S), LK.trim);
    [1, -1].forEach((sd) => {
      const pod = [lk(box(0, 0, 0, 0.086, 0.26, 0.076, c.plate2), LK.plate2), lk(box(0, 0.128, 0, 0.094, 0.014, 0.084, c.trim), LK.trim),
        lk(box(sd * 0.0445, -0.02, 0, 0.003, 0.15, 0.022, c.glow), [0, 0.3, 1.9]), lk(box(0, -0.133, 0, 0.06, 0.01, 0.05, c.liner), LK.liner)];
      [[-0.021, -0.017], [0.021, -0.017], [0, 0.019]].forEach((t) => {
        pod.push(lk(cyl(0.016, 0.016, 0.012, 8, 'y', t[0], 0.138, t[1], c.liner), LK.liner));
        pod.push(lk(cyl(0.002, 0.0135, 0.04, 8, 'y', t[0], 0.158, t[1], c.hot), [0.2, 0.4, 1.5]));
      });
      p.push(grp(pod, [sd * 0.122, 1.335, -0.168], [-0.2, 0, -sd * 0.2], S));
      const x = sd * 0.105, pts = [[x, 1.15, 0.111], [x, 1.3, 0.125], [x, 1.41, 0.106], [x * 0.95, 1.468, 0.05], [x * 0.95, 1.47, -0.06], [x, 1.39, -0.115]];
      for (let i = 0; i < pts.length - 1; i++) P(limb(pts[i], pts[i + 1], 0.017, 0.017, 6, c.strap, S, 0.32), [0, 0.12]);
    });
    P(limb([-0.105, 1.3, 0.126], [0.105, 1.3, 0.126], 0.014, 0.014, 6, c.strap, S, 0.32), [0, 0.12]);
    P(xbox(0, 1.3, 0.132, 0.036, 0.03, 0.01, c.trim, S), LK.trim);
    return multiSphere(merge(p), 0.9, 1.25);
  }
  function shoulderGeo() { // beam emitter: a small barrel on a pad over the left shoulder
    const p = [], c = GAD, S = BN.spine, PI = Math.PI, P = (g, L) => { p.push(lk(g, L)); return g; };
    P(dome([0.148, 1.45, -0.012], 0.062, 8, 4, 0, PI * 2, 0, PI * 0.5, [1.15, 0.5, 1.3], [0, 0, -0.22], c.plate, S), LK.plate);
    P(skinned(cyl(0.015, 0.02, 0.06, 8, 'y', 0.152, 1.497, -0.016, c.plate2), S), LK.plate2);
    const g = [lk(box(0, 0, 0, 0.056, 0.05, 0.13, c.plate), LK.plate), lk(box(0, 0.03, -0.012, 0.03, 0.012, 0.085, c.plate2), LK.plate2),
      lk(cyl(0.026, 0.026, 0.014, 10, 'z', 0, 0, 0.066, c.trim), LK.trim), lk(cyl(0.019, 0.019, 0.004, 10, 'z', 0, 0, 0.0745, c.beam), [0, 0.3, 3.0]),
      lk(cyl(0.02, 0.016, 0.022, 8, 'z', 0, 0, -0.074, c.trim), LK.trim)];
    [1, -1].forEach((sd) => g.push(lk(box(sd * 0.0285, 0, -0.005, 0.003, 0.012, 0.09, c.beam), [0, 0.3, 1.9])));
    p.push(grp(g, [0.152, 1.545, 0.0], [0, 0, 0], S));
    return multiSphere(merge(p), 0.9, 1.25);
  }
  function idoWhiteBuild() {
    const o = crewOutfit('ido', false), W = 0xf3f1eb, J = 0x3f5c92, parts = [], HP = BN.hips;
    Object.assign(o, { top: W, sleeve: W, pants: J, thighLow: J, shin: J, shoes: 0xf1f0ec, sole: 0xdedcd5, emblem: null, emblemMark: null, watch: null, neckCol: 0xe4e1d9, white: true });
    headParts(o, parts); bodyParts(o, parts);
    [1, -1].forEach((sd) => { // jeans: back pockets and a turned-up hem; sneakers: laces and a grey heel tab
      const SH = sd > 0 ? BN.shinL : BN.shinR, x = sd * (BIND.hipX - 0.01);
      parts.push(sbox(sd * 0.075, 0.9, -0.108, 0.075, 0.075, 0.008, 0x38538a, HP));
      parts.push(limb([x, 0.128, -0.009], [x, 0.094, -0.008], 0.046, 0.045, 8, 0x4b6aa5, SH));
      parts.push(xbox(x, 0.066, 0.07, 0.05, 0.01, 0.09, 0xd6d4cd, SH, [0.15, 0, 0]));
      parts.push(sbox(x, 0.058, -0.0765, 0.07, 0.05, 0.006, 0xb4b8bf, SH));
    });
    return { o: o, geo: multiSphere(merge(parts), 0.9, 1.25), plain: true, setup: idoSetup, acc: { glove: gloveGeo(), boots: bootsGeo(), pack: packGeo(), shoulder: shoulderGeo() } };
  }
  function idoSetup(rig, def, x) {
    const am = multiMaterial(true, x.u); x.own.push(am);
    const mk = (name) => { const m = new T.SkinnedMesh(def.acc[name], am); m.name = 'ido-' + name; m.castShadow = false; m.visible = false; x.mesh.add(m); m.bind(x.mesh.skeleton, x.mesh.bindMatrix); return m; };
    rig.glove = mk('glove'); rig.boots = mk('boots'); rig.pack = mk('pack'); rig.shoulder = mk('shoulder');
    rig.gadgets = { glove: rig.glove, boots: rig.boots, pack: rig.pack, shoulder: rig.shoulder };
    // rig.setGadgets('glove', 'boots') shows exactly those; rig.setGadgets() hides all
    rig.setGadgets = function () { const on = Array.prototype.slice.call(arguments); for (const k in rig.gadgets) rig.gadgets[k].visible = on.indexOf(k) >= 0 || on.indexOf('all') >= 0; return rig; };
    rig.anchors.glove = x.anchor(BN.fArmR, -0.23, 0.759, 0.008);      // the emitter under the right fist (fires along the arm)
    rig.anchors.shoulder = x.anchor(BN.spine, 0.152, 1.545, 0.078);    // the lens of the beam emitter
    rig.anchors.pack = x.anchor(BN.spine, 0, 1.49, -0.19);             // between the launcher pods
  }

  // ---- CAPTAIN IDO, the flying one: a charcoal flight suit with glowing red lines, red gloves and boots
  const CAPT = { suit: 0x1e212b, panel: 0x2e3342, red: 0xff3046, boot: 0x9a1a2b, sole: 0x121317 };
  function captainBuild() {
    const c = CAPT, PI = Math.PI, S = BN.spine, HP = BN.hips, TS = BODY_TS, out = [];
    const o = Object.assign({}, IDO_FACE, { build: 1.03, height: 1.02 });
    const LS = [0.2, 0.3], LP2 = [0.45, 0.42], LR = [0, 0.3, 2.1], LR2 = [0, 0.3, 1.4], LB = [0.25, 0.44];
    const P = (g, L) => { out.push(lk(g, L)); return g; }, P2 = (g, L) => { lk(g, L); out.push(g, mirrorX(g)); };
    headParts(o, out);
    const pr = suitBody({ c: { top: c.suit, sleeve: c.suit, fore: c.suit, hand: c.boot, pants: c.suit, shin: c.suit, shoe: c.boot, sole: c.sole }, L: { top: LS, sleeve: LS, fore: LS, hand: LB, pants: LS, shin: LS, shoe: LB } }, out);
    P(tubeProf([0, 1.452, -0.004], [0, 1.514, -0.002], [[0, 0.075], [1, 0.064]], 10, c.panel, S), LP2);                      // collar
    P2(tsPlate(TS, [1.39, 0.22], [1.375, 1.3], [1.446, 1.25], [1.45, 0.3], 4, 2, 0.006, c.panel, S, 0.001), LP2);           // shoulder yoke
    P2(tsPlate(TS, [1.352, 0.0], [1.288, 0.68], [1.312, 0.7], [1.38, 0.0], 4, 1, 0.0075, c.red, S), LR);                     // the chest mark: a rising chevron
    P2(tsPlate(TS, [1.298, 0.0], [1.246, 0.52], [1.259, 0.53], [1.313, 0.0], 3, 1, 0.0075, c.red, S), LR2);
    P2(tsPlate(TS, [1.03, 1.02], [1.03, 1.16], [1.345, 1.3], [1.345, 1.16], 1, 5, 0.006, c.red, S), LR);                     // flank lines
    P2(tsPlate(TS, [1.03, 0.5], [1.03, 0.96], [1.21, 1.1], [1.19, 0.66], 2, 3, 0.005, c.panel, S, 0.001), LP2);             // rib panels
    P2(tsPlate(TS, [1.41, 2.4], [1.1, PI], [1.135, PI], [1.44, 2.43], 5, 1, 0.006, c.red, S), LR);                           // the V on the back
    P(tsPlate(BODY_HIP, [1.0, -PI], [1.0, PI], [1.036, PI], [1.036, -PI], 20, 1, 0.006, c.panel, HP), LP2);                 // belt
    P(tsPlate(BODY_HIP, [1.006, -0.17], [1.006, 0.17], [1.03, 0.17], [1.03, -0.17], 2, 1, 0.011, c.red, HP), LR);
    [1, -1].forEach((sd) => {
      const U = sd > 0 ? BN.uArmL : BN.uArmR, F = sd > 0 ? BN.fArmL : BN.fArmR, TG = sd > 0 ? BN.thighL : BN.thighR, SH = sd > 0 ? BN.shinL : BN.shinR, q = LP(sd);
      P(overlay(q.s0, q.e0, pr.up, 0.1, 0.96, 0.004, 1, c.red, U, arcS(sd, 1.44, 1.7)), LR);
      P(overlay(q.e0, q.w0, pr.fp, 0.05, 0.5, 0.004, 1, c.red, F, arcS(sd, 1.44, 1.7)), LR);
      P(overlay(q.e0, q.w0, pr.fp, 0.52, 1.02, 0.006, 9, c.boot, F), LB);
      P(overlay(q.e0, q.w0, pr.fp, 0.47, 0.54, 0.011, 9, c.red, F), LR2);
      P(overlay(q.h0, q.k0, pr.tp, 0.12, 0.95, 0.004, 1, c.red, TG, arcS(sd, 1.44, 1.7)), LR);
      P(overlay(q.k0, q.a0, pr.sp, 0.4, 1.0, 0.007, 9, c.boot, SH), LB);
      P(overlay(q.k0, q.a0, pr.sp, 0.35, 0.42, 0.012, 9, c.red, SH), LR2);
      P(dome([q.k0[0], q.k0[1], q.k0[2] + 0.02], 0.064, 7, 4, 0, PI, PI * 0.15, PI * 0.7, [0.95, 1.15, 0.8], null, c.panel, SH), LP2);
    });
    return { o: o, geo: multiSphere(merge(out)) };
  }

  // ---- BLAZE IDO: a body of ember and flame. Molten veins over glowing embers, tongues of fire for hair and on the
  // shoulders, back, arms and calves (they flicker with rig.update(t))
  const BLZ = { core: 0xfff3b0, hot: 0xffb428, mid: 0xff6a12, ember: 0xa81f08, face: 0xffa436 };
  function flame(base, dir, len, r, bone, seed) {
    const g = new T.ConeGeometry(r, len, 6, 4); g.translate(0, len / 2, 0);
    const ps = g.attributes.position;
    for (let i = 0; i < ps.count; i++) { const h = ps.getY(i) / len; ps.setX(i, ps.getX(i) + Math.sin(h * 3.4 + seed) * r * 0.6 * h); ps.setZ(i, ps.getZ(i) + Math.cos(h * 2.6 + seed * 1.7) * r * 0.5 * h); }
    g.computeVertexNormals();
    const d = new T.Vector3(dir[0], dir[1], dir[2]).normalize();
    g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d)));
    g.translate(base[0], base[1], base[2]);
    const gg = lk(prep(g, BLZ.hot), [0, 0.2, 1.8]), K0 = C(BLZ.core), K1 = C(BLZ.hot), K2 = C(BLZ.mid), K3 = C(BLZ.ember);
    paint(gg, (x, y, z) => {
      const h = clamp(((x - base[0]) * d.x + (y - base[1]) * d.y + (z - base[2]) * d.z) / len, 0, 1);
      const col = h < 0.35 ? K0.clone().lerp(K1, h / 0.35) : h < 0.75 ? K1.clone().lerp(K2, (h - 0.35) / 0.4) : K2.clone().lerp(K3, (h - 0.75) / 0.25);
      return [col, lerp(2.3, 1.2, h), 0.16 * len * Math.pow(h, 1.4) + 0.003];
    });
    return sk(gg, bone);
  }
  function blazeBuild() {
    const c = BLZ, PI = Math.PI, S = BN.spine, HD = BN.head, out = [], body = [];
    const o = Object.assign({}, IDO_FACE, { skin: c.face, hairStyle: 'bald', brows: 0x5a1a06, build: 1.0, height: 1.02 });
    headParts(o, out);
    lookByColor(out, [[c.face, [0, 0.2, 0.62]]]);
    suitBody({ TS: denseTS(BODY_TS, 12), HIP: denseTS(BODY_HIP, 4), rings: 7, c: { top: c.mid, sleeve: c.mid, fore: c.mid, hand: c.hot, pants: c.mid, shin: c.mid, shoe: c.ember, sole: c.ember },
      L: { top: [0, 0.2, 1], sleeve: [0, 0.2, 1], fore: [0, 0.2, 1], hand: [0, 0.2, 1.6], pants: [0, 0.2, 1], shin: [0, 0.2, 1], shoe: [0, 0.2, 0.5] } }, body);
    const K0 = C(c.ember), K1 = C(c.mid), K2 = C(c.hot), K3 = C(c.core);
    const molten = (x, y, z) => { // bright veins over embers, hotter toward the hands and the head
      const f = Math.sin(x * 33 + Math.sin(y * 17 + z * 6) * 1.9) * Math.sin(y * 24 + z * 28 + Math.sin(x * 14) * 1.3);
      const v = 1 - smooth01(Math.abs(f) / 0.4), dk = smooth01((Math.sin(x * 12 + y * 8) * Math.sin(z * 14 - y * 10) - 0.25) / 0.45);
      const heat = clamp(0.42 + 0.58 * v - 0.4 * dk + 0.12 * smooth01((y - 1.0) / 0.5), 0, 1);
      const col = heat < 0.5 ? K0.clone().lerp(K1, heat * 2) : heat < 0.85 ? K1.clone().lerp(K2, (heat - 0.5) / 0.35) : K2.clone().lerp(K3, (heat - 0.85) / 0.15);
      return [col, 0.3 + 1.75 * heat * heat];
    };
    body.forEach((g) => { if (g.attributes.position.count > 36 || g.attributes.look.getZ(0) < 1.5) paint(g, molten); out.push(g); });
    const F = (b, d, len, r, bone, i) => out.push(flame(b, d, len, r, bone, i * 1.9 + 0.7));
    [[0, 0.03, 0.27, 0.05], [0.95, 0.17, 0.18, 0.042], [-0.95, 0.17, 0.18, 0.042], [2.25, 0.2, 0.17, 0.042], [-2.25, 0.2, 0.17, 0.042], [PI, 0.25, 0.2, 0.044], [0, 0.17, 0.14, 0.036],
      [1.6, 0.31, 0.12, 0.034], [-1.6, 0.31, 0.12, 0.034], [PI * 0.72, 0.36, 0.14, 0.036], [-PI * 0.72, 0.36, 0.14, 0.036], [PI, 0.42, 0.13, 0.036]].forEach((f, i) => {
      const b = headPoint(f[0], f[1] * PI, 0.94), nx = b[0], nz = b[2] - 0.012;
      F(b, [nx * 4, 1, nz * 4 - 0.35], f[2], f[3], HD, i);
    });
    [1, -1].forEach((sd) => {
      const U = sd > 0 ? BN.uArmL : BN.uArmR, FA = sd > 0 ? BN.fArmL : BN.fArmR, SH = sd > 0 ? BN.shinL : BN.shinR, q = LP(sd);
      F([sd * 0.185, 1.45, -0.02], [sd * 0.3, 1, -0.3], 0.19, 0.045, S, 20 + sd);
      F([sd * 0.235, 1.4, 0.0], [sd * 0.8, 0.9, -0.2], 0.13, 0.038, U, 23 + sd);
      F([sd * 0.09, 1.36, -0.1], [sd * 0.15, 0.8, -0.6], 0.2, 0.045, S, 26 + sd);
      F([q.e0[0] + sd * 0.02, q.e0[1] + 0.02, -0.04], [sd * 0.4, 0.75, -0.7], 0.14, 0.036, U, 29 + sd);
      F([q.w0[0] + sd * 0.01, 0.99, -0.03], [sd * 0.3, 0.85, -0.5], 0.13, 0.034, FA, 32 + sd);
      F([q.w0[0], 0.84, -0.01], [sd * 0.2, 1, -0.35], 0.1, 0.034, FA, 35 + sd);
      F([q.k0[0], 0.36, -0.05], [sd * 0.1, 0.7, -0.75], 0.14, 0.036, SH, 38 + sd);
      F([q.a0[0], 0.12, -0.06], [0, 0.6, -0.8], 0.1, 0.032, SH, 41 + sd);
    });
    F([0, 1.2, -0.1], [0, 0.7, -0.7], 0.17, 0.042, S, 50);
    return { o: o, geo: multiSphere(merge(out), 1.0, 1.5), setup: blazeSetup };
  }
  function blazeSetup(rig, def, x) { // the whole body breathes like a fire
    rig.glowK = 1;
    rig.glow = (k) => { rig.glowK = k === undefined ? 1 : k; x.u.uGlow.value = rig.glowK; return rig; };
    rig._tick = (t) => { x.u.uGlow.value = rig.glowK * (0.9 + 0.1 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1) + 0.04 * Math.sin(t * 23)); };
  }

  // ---- ASTRO IDO: a white EVA suit, a bubble helmet with a clear visor (Ido's face inside), life-support backpack
  const AST = { suit: 0xe9ecef, suit2: 0xc9d0d8, grey: 0x8d96a1, dark: 0x2b2f38, red: 0xd63a30, blue: 0x2f6fd6, gold: 0xe0aa3e, glass: 0xa9cbec, lamp: 0xbfe2ff };
  const ASTRO_H = { s: 1.72, A: Math.PI * 0.36, top: Math.PI * 0.27, jaw: Math.PI * 0.7 };
  function astroBuild() {
    const c = AST, PI = Math.PI, S = BN.spine, HP = BN.hips, HD = BN.head, HS = ASTRO_H, out = [];
    const o = Object.assign({}, IDO_FACE, { build: 1.04, height: 1.03, stance: { arm: 0.07, leg: 0.025 }, shadow: 1.2, handX: 0.25, footX: 0.093 });
    const TS = { e: 0.82, rows: [[0.99, 0.176, 0.124, 0.114], [1.12, 0.18, 0.132, 0.118], [1.28, 0.212, 0.146, 0.126], [1.39, 0.226, 0.132, 0.12], [1.45, 0.172, 0.102, 0.1], [1.492, 0.118, 0.09, 0.092]] };
    const HT = { e: 0.82, rows: [[0.85, 0.166, 0.106, 0.114], [0.95, 0.188, 0.12, 0.126], [1.03, 0.178, 0.126, 0.118]] };
    const prof = { up: [[0, 0.076], [0.5, 0.074], [1, 0.068]], fp: [[0, 0.068], [0.5, 0.066], [1, 0.058]], tp: [[0, 0.11], [0.5, 0.1], [1, 0.086]], sp: [[0, 0.086], [0.5, 0.082], [1, 0.074]] };
    const LF = [0, 0.1], LG = [0.75, 0.36], LD = [0.3, 0.3], LL = [0, 0.3, 2.2];
    const P = (g, L) => { out.push(lk(g, L)); return g; }, P2 = (g, L) => { lk(g, L); out.push(g, mirrorX(g)); };
    headParts(o, out);
    const pr = suitBody({ TS: TS, HIP: HT, prof: prof, armOut: 0.02, legOut: 0.008, hand: 1.3, c: { top: c.suit, sleeve: c.suit, fore: c.suit, hand: c.grey, pants: c.suit, shin: c.suit, shoe: null },
      L: { top: LF, sleeve: LF, fore: LF, hand: LD, pants: LF, shin: LF } }, out);
    // helmet: shell (back, brow, chin), its inside, the rim of the opening, lamps at the ears, the neck ring
    P(headPatch((u, v) => [lerp(HS.A, PI * 2 - HS.A, u), lerp(0.002, PI * 0.93, v), HS.s], 20, 10, c.suit, HD), [0.1, 0.42]);
    P(headPatch((u, v) => [lerp(-HS.A, HS.A, u), lerp(0.002, HS.top, v), HS.s], 8, 4, c.suit, HD), [0.1, 0.42]);
    P(headPatch((u, v) => [lerp(-HS.A, HS.A, u), lerp(HS.jaw, PI * 0.93, v), HS.s], 8, 3, c.suit, HD), [0.1, 0.42]);
    P(headPatch((u, v) => [lerp(HS.A * 0.6, PI * 2 - HS.A * 0.6, u), lerp(0.05, PI * 0.9, v), HS.s - 0.035], 16, 8, c.dark, HD, true), [0, 0]);
    P(headPatch((u, v) => [lerp(-HS.A - 0.05, HS.A + 0.05, u), lerp(HS.top - 0.11, HS.top + 0.02, v), HS.s + 0.03], 8, 1, c.grey, HD), LG);
    P(headPatch((u, v) => [lerp(-HS.A - 0.05, HS.A + 0.05, u), lerp(HS.jaw - 0.02, HS.jaw + 0.11, v), HS.s + 0.03], 8, 1, c.grey, HD), LG);
    P2(headPatch((u, v) => [lerp(HS.A - 0.03, HS.A + 0.1, u), lerp(HS.top - 0.11, HS.jaw + 0.11, v), HS.s + 0.03], 1, 6, c.grey, HD), LG);
    [1, -1].forEach((sd) => { const e = headPoint(sd * PI * 0.5, PI * 0.47, HS.s + 0.04);
      P(xbox(e[0], e[1], e[2], 0.03, 0.06, 0.06, c.suit2, HD), LG); P(xbox(e[0] * 0.98, e[1], e[2] + 0.032, 0.022, 0.032, 0.006, c.lamp, HD), LL); });
    P(torus([0, 1.5, 0.0], 0.122, 0.017, 5, 18, undefined, null, [PI / 2, 0, 0], c.grey, S), LG);
    // chest unit, backpack
    const cz = tsPoint(TS, 1.275, 0, 0)[2];
    P(xbox(0, 1.275, cz + 0.016, 0.17, 0.115, 0.05, c.suit2, S), LF);
    P(xbox(0, 1.31, cz + 0.043, 0.13, 0.022, 0.004, c.dark, S), LD);
    [[-0.045, c.red], [-0.015, c.gold], [0.015, c.blue]].forEach((b) => P(xbox(b[0], 1.262, cz + 0.044, 0.018, 0.018, 0.008, b[1], S), [0, 0.3, 0.5]));
    P(xbox(0.05, 1.258, cz + 0.044, 0.026, 0.026, 0.006, c.lamp, S), LL);
    P(xbox(0, 1.295, -0.2, 0.31, 0.42, 0.15, c.suit, S), LF);
    P(xbox(0, 1.515, -0.2, 0.25, 0.03, 0.12, c.grey, S), LG);
    P(xbox(0, 1.3, -0.278, 0.2, 0.3, 0.012, c.suit2, S), LF);
    P(xbox(0.09, 1.46, -0.279, 0.03, 0.03, 0.01, c.red, S), [0, 0.3, 1.8]);
    [1, -1].forEach((sd) => {
      P(skinned(cyl(0.04, 0.04, 0.34, 8, 'y', sd * 0.175, 1.3, -0.2, c.grey), S), LG);
      P(skinned(cyl(0.026, 0.034, 0.05, 8, 'y', sd * 0.09, 1.065, -0.21, c.dark), S), LD);
      P(skinned(tube([sd * 0.07, 1.25, cz + 0.02], [sd * 0.19, 1.2, 0.02], 0.012, c.grey, 6), S), LD);
    });
    [1, -1].forEach((sd) => {
      const U = sd > 0 ? BN.uArmL : BN.uArmR, F = sd > 0 ? BN.fArmL : BN.fArmR, TG = sd > 0 ? BN.thighL : BN.thighR, SH = sd > 0 ? BN.shinL : BN.shinR, q = LP(sd, 0.02, 0.008), bx = q.a0[0];
      P(overlay(q.s0, q.e0, pr.up, 0.4, 0.54, 0.003, 9, c.red, U), LF);
      P(overlay(q.s0, q.e0, pr.up, 0.88, 1.0, 0.006, 9, c.grey, U), LG);
      if (sd > 0) P(overlay(q.s0, q.e0, pr.up, 0.12, 0.3, 0.004, 2, c.blue, U, arcS(sd, 1.05, 2.05)), LF);
      P(overlay(q.e0, q.w0, pr.fp, 0.8, 0.94, 0.007, 9, c.grey, F), LG);
      P(overlay(q.e0, q.w0, pr.fp, 0.94, 1.05, 0.003, 9, c.dark, F), LD);
      P(overlay(q.h0, q.k0, pr.tp, 0.46, 0.57, 0.003, 10, c.red, TG), LF);
      P(overlay(q.h0, q.k0, pr.tp, 0.88, 1.0, 0.006, 10, c.grey, TG), LG);
      P(xbox(q.h0[0] + sd * 0.1, 0.74, 0.01, 0.03, 0.1, 0.09, c.suit2, TG), LF);
      P(overlay(q.k0, q.a0, pr.sp, 0.74, 0.86, 0.006, 9, c.grey, SH), LG);
      P(skinned(hexa([[bx - 0.068, 0.03, -0.112], [bx + 0.068, 0.03, -0.112], [bx + 0.066, 0.135, -0.1], [bx - 0.066, 0.135, -0.1],
        [bx - 0.06, 0.03, 0.215], [bx + 0.06, 0.03, 0.215], [bx + 0.052, 0.09, 0.195], [bx - 0.052, 0.09, 0.195]], c.suit2, 'b'), SH), LF);
      P(sbox(bx, 0.017, 0.052, 0.144, 0.034, 0.34, c.dark, SH), LD);
    });
    const gl = lk(headPatch((u, v) => [lerp(-HS.A - 0.02, HS.A + 0.02, u), lerp(HS.top - 0.02, HS.jaw + 0.02, v), HS.s - 0.012], 12, 7, c.glass, null), [0.08, 0.68]);
    gl.translate(0, -1.63, 0); gl.computeBoundingSphere();
    return { o: o, geo: multiSphere(merge(out), 1.0, 1.5), glass: gl, setup: astroSetup };
  }
  function astroSetup(rig, def, x) {
    const gm = multiMaterial(false, x.u); gm.transparent = true; gm.opacity = 0.26; gm.depthWrite = false; x.own.push(gm);
    const glass = new T.Mesh(def.glass, gm); glass.name = 'astro-visor'; glass.position.set(0, 1.63 - BIND.head, 0); glass.renderOrder = 2; x.bones[BN.head].add(glass);
    rig.visor = glass;
    rig.jets.backL = x.anchor(BN.spine, 0.09, 1.04, -0.21); rig.jets.backR = x.anchor(BN.spine, -0.09, 1.04, -0.21);
  }

  // ---- KING IDO: crowned and bearded, dark plate armour with gold trim, a red cloak with an ermine collar, a big sword
  const KNG = { steel: 0x4a4f5c, steel2: 0x353944, mail: 0x1c1d23, gold: 0xe0ae3a, red: 0x9a1727, red2: 0x5e0d18, fur: 0xf0ece0, fleck: 0x1d1a17, gem: 0x3fa9ff, ruby: 0xff3050, leather: 0x3b2618, beard: 0x35261b, blade: 0xcdd2dc };
  function kingBuild() {
    const c = KNG, PI = Math.PI, S = BN.spine, HP = BN.hips, HD = BN.head, out = [];
    const o = Object.assign({}, IDO_FACE, { beard: c.beard, build: 1.07, height: 1.04, stance: { arm: 0.1, leg: 0.03 }, shadow: 1.25, handX: 0.242 });
    const TS = { e: 0.8, rows: [[0.99, 0.162, 0.108, 0.1], [1.1, 0.16, 0.114, 0.102], [1.27, 0.2, 0.138, 0.116], [1.39, 0.214, 0.118, 0.106], [1.45, 0.165, 0.084, 0.082], [1.49, 0.085, 0.064, 0.064]] };
    const prof = { up: [[0, 0.066], [0.5, 0.062], [1, 0.053]], fp: [[0, 0.054], [0.3, 0.056], [1, 0.044]], tp: [[0, 0.1], [0.45, 0.088], [1, 0.07]], sp: [[0, 0.07], [0.4, 0.067], [1, 0.052]] };
    const LS = [1, 0.4], LS2 = [1, 0.3], LM = [0.7, 0.16], LG = [1, 0.46], LC = [0, 0.04], LL = [0, 0.12];
    const P = (g, L) => { out.push(lk(g, L)); return g; }, P2 = (g, L) => { lk(g, L); out.push(g, mirrorX(g)); };
    headParts(o, out);
    const pr = suitBody({ TS: TS, prof: prof, armOut: 0.012, c: { top: c.steel, sleeve: c.mail, fore: c.steel, hand: c.leather, pants: c.mail, shin: c.steel, shoe: c.steel2, sole: 0x17181c },
      L: { top: LS, sleeve: LM, fore: LS, hand: LL, pants: LM, shin: LS, shoe: LS2 } }, out);
    P(tubeProf([0, 1.455, -0.004], [0, 1.515, -0.002], [[0, 0.083], [1, 0.07]], 10, c.gold, S), LG);                           // gorget
    P(tsPlate(TS, [1.06, -0.05], [1.06, 0.05], [1.42, 0.07], [1.42, -0.07], 1, 5, 0.006, c.gold, S), LG);                     // breastplate ridge
    P2(tsPlate(TS, [1.248, 0.08], [1.285, 1.12], [1.306, 1.12], [1.27, 0.08], 4, 1, 0.006, c.gold, S), LG);
    P2(tsPlate(TS, [1.0, 0.08], [1.0, 1.5], [1.075, 1.5], [1.075, 0.08], 5, 2, 0.008, c.steel2, S, 0.001), LS2);              // fauld
    P2(tsPlate(TS, [1.08, 0.08], [1.08, 1.5], [1.15, 1.5], [1.15, 0.08], 5, 2, 0.007, c.steel2, S, 0.001), LS2);
    P(tsPlate(BODY_HIP, [0.99, -PI], [0.99, PI], [1.04, PI], [1.04, -PI], 20, 1, 0.014, c.leather, HP), LL);                  // belt, buckle
    P(tsPlate(BODY_HIP, [0.994, -0.2], [0.994, 0.2], [1.036, 0.2], [1.036, -0.2], 2, 1, 0.021, c.gold, HP), LG);
    P2(tsPlate(BODY_HIP, [0.865, 0.22], [0.855, 1.5], [0.99, 1.45], [0.99, 0.18], 4, 3, 0.02, c.steel, HP, 0.004), LS);       // tassets with a gold edge
    P2(tsPlate(BODY_HIP, [0.857, 0.22], [0.847, 1.5], [0.873, 1.5], [0.883, 0.22], 4, 1, 0.024, c.gold, HP), LG);
    [1, -1].forEach((sd) => {
      const U = sd > 0 ? BN.uArmL : BN.uArmR, F = sd > 0 ? BN.fArmL : BN.fArmR, TG = sd > 0 ? BN.thighL : BN.thighR, SH = sd > 0 ? BN.shinL : BN.shinR, q = LP(sd, 0.012, 0);
      P(overlay(q.s0, q.e0, pr.up, 0.3, 0.86, 0.008, 9, c.steel, U), LS);
      P(overlay(q.s0, q.e0, pr.up, 0.27, 0.34, 0.012, 9, c.gold, U), LG);
      P(ball([q.e0[0] + sd * 0.012, q.e0[1], q.e0[2] - 0.02], 0.05, c.gold, F, 1, 1.1, 1, 7, 5), LG);
      P(overlay(q.e0, q.w0, pr.fp, 0.03, 0.13, 0.009, 9, c.gold, F), LG);
      P(overlay(q.e0, q.w0, pr.fp, 0.86, 1.01, 0.006, 9, c.gold, F), LG);
      P(overlay(q.h0, q.k0, pr.tp, 0.3, 0.9, 0.008, 10, c.steel2, TG), LS2);
      P(dome([q.k0[0], q.k0[1], q.k0[2] + 0.024], 0.072, 7, 4, 0, PI, PI * 0.12, PI * 0.72, [0.95, 1.15, 0.85], null, c.gold, SH), LG);
      P(overlay(q.k0, q.a0, pr.sp, 0.88, 1.0, 0.006, 9, c.gold, SH), LG);
    });
    // the cloak (both faces; the hem sways) and its ermine collar
    const cape = (off) => (u, v) => { const s = u * 2 - 1; return [s * lerp(0.2, 0.37, v), lerp(1.44, 0.3, v), -0.118 - 0.17 * v - 0.06 * v * (1 - s * s) + 0.085 * s * s * (1 - v) * (1 - v) + off]; };
    const sway = (x, y) => -0.034 * smooth01((1.35 - y) / 0.9);
    out.push(wob(lk(gridSurf(cape(0), lin01(8), lin01(9), [0, 0.9, 0.4], c.red, S), LC), sway));
    out.push(wob(lk(gridSurf(cape(0.005), lin01(8), lin01(9), [0, 0.9, 0.4], c.red2, S, true), LC), sway));
    P(torus([0, 1.447, -0.014], 0.165, 0.062, 6, 16, undefined, [1.3, 0.8, 0.72], [PI / 2, 0, 0], c.fur, S), [0, 0]);
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * PI * 2, r = 0.165 + 0.062 * 0.72;
      P(xbox(1.3 * r * Math.sin(a), 1.447 + 0.062 * 0.72 * 0.72, -0.014 + 0.8 * r * Math.cos(a), 0.014, 0.012, 0.024, c.fleck, S, [0, a, 0]), [0, 0]); }
    // the crown
    P(tubeProf([0, 1.672, 0.008], [0, 1.718, 0.008], [[0, 0.094], [1, 0.099]], 12, c.gold, HD, { sq: 1.07 }), LG);
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, h = i === 0 ? 0.062 : i % 2 ? 0.036 : 0.05;
      P(skinned(cyl(0.001, 0.017, h, 4, 'y', Math.sin(a) * 0.097, 1.718 + h / 2, 0.008 + Math.cos(a) * 0.097 * 1.07, c.gold), HD), LG); }
    [[0, c.ruby], [PI / 2, c.gem], [-PI / 2, c.gem], [PI, c.ruby]].forEach((g) => P(xbox(Math.sin(g[0]) * 0.099, 1.695, 0.008 + Math.cos(g[0]) * 0.099 * 1.07, 0.016, 0.016, 0.01, g[1], HD, [0, g[0], 0]), [0, 0.5, 0.9]));
    return { o: o, geo: multiSphere(merge(out), 0.95, 1.6), sword: swordGeo(), setup: kingSetup };
  }
  function swordGeo() { // grip at the origin, blade along +y
    const c = KNG, p = [], LG = [1, 0.46], P = (g, L) => { p.push(lk(g, L)); return g; };
    P(cyl(0.015, 0.017, 0.15, 8, 'y', 0, 0, 0, c.leather), [0, 0.12]);
    const pm = new T.SphereGeometry(0.027, 8, 6); pm.translate(0, -0.095, 0); P(prep(pm, c.gold), LG);
    P(box(0, 0.088, 0, 0.25, 0.028, 0.04, c.gold), LG);
    [1, -1].forEach((sd) => { P(box(sd * 0.13, 0.088, 0, 0.022, 0.046, 0.046, c.gold), LG); P(box(0, 0.088, sd * 0.021, 0.026, 0.026, 0.008, c.gem), [0, 0.5, 1.3]); });
    P(tubeProf([0, 0.1, 0], [0, 1.02, 0], [[0, 0.038, 0.2], [0.82, 0.031, 0.2], [1, 0.002, 0.2]], 4, c.blade, null), [1, 0.56]);
    P(box(0, 0.5, 0, 0.011, 0.68, 0.0185, c.gold), [0, 0.3, 1.5]);
    const g = merge(p); g.computeBoundingSphere(); return g;
  }
  function kingSetup(rig, def, x) {
    const holder = x.anchor(BN.fArmR, -0.242, 0.832, 0.012); holder.name = 'king-sword'; holder.rotation.set(2.2, 0, 0);
    const sm = new T.Mesh(def.sword, multiMaterial(false, x.u)); x.own.push(sm.material); sm.name = 'sword'; holder.add(sm);
    const tip = new T.Object3D(); tip.position.set(0, 1.02, 0); holder.add(tip);
    rig.sword = holder; rig.swordMesh = sm; rig.anchors.sword = tip;
  }

  // ---- STRIKER IDO: blue-and-white kit, number 9, mint boots and captain's armband, a ball at his feet (rig.ball)
  const STK = { blue: 0x2a67dc, blue2: 0x1b47a6, white: 0xf4f4f1, boot: 0x5cf2a8, sole: 0x1c1e22, dark: 0x16181c };
  function strikerBuild() {
    const c = STK, PI = Math.PI, S = BN.spine, HP = BN.hips, TS = BODY_TS, out = [];
    const o = Object.assign({}, IDO_FACE, { build: 1.0, height: 1.01 }), sk0 = o.skin;
    const LJ = [0, 0.14], LB = [0.1, 0.5];
    const P = (g, L) => { out.push(lk(g, L)); return g; }, P2 = (g, L) => { lk(g, L); out.push(g, mirrorX(g)); };
    headParts(o, out);
    const pr = suitBody({ c: { top: c.blue, shoulder: c.blue, sleeve: sk0, fore: sk0, hand: sk0, pants: c.white, thigh: sk0, shin: sk0, shoe: c.boot, sole: c.sole }, L: { top: LJ, shoulder: LJ, shoe: LB } }, out);
    P2(tsPlate(TS, [1.03, 1.12], [1.03, 1.52], [1.36, 1.48], [1.36, 1.2], 2, 4, 0.005, c.white, S), LJ);                       // side panels
    P2(tsPlate(TS, [1.38, 0.0], [1.452, 0.62], [1.47, 0.5], [1.41, 0.0], 3, 1, 0.006, c.white, S), LJ);                        // V collar
    P2(tsPlate(TS, [1.03, 0.3], [1.03, 0.42], [1.4, 0.5], [1.4, 0.36], 1, 5, 0.0045, c.white, S), LJ);                          // chest stripes
    P(xbox(0.075, 1.33, tsPoint(TS, 1.33, 0.6, 0)[2] + 0.004, 0.034, 0.034, 0.004, c.boot, S, [0, 0.3, PI / 4]), [0, 0.3, 0.25]);  // the club crest: a mint diamond
    P(tsPlate(BODY_HIP, [0.955, -PI], [0.955, PI], [1.036, PI], [1.036, -PI], 20, 1, 0.007, c.blue, HP), LJ);                  // the shirt's hem over the shorts
    const bz = (y) => tsPoint(TS, y, PI, 0)[2] - 0.006;                                                                          // number 9 on the back
    [[0, 1.345, 0.07, 0.016], [0, 1.275, 0.07, 0.016], [0, 1.175, 0.07, 0.016], [0.027, 1.31, 0.016, 0.07], [-0.027, 1.31, 0.016, 0.07], [0.027, 1.225, 0.016, 0.1]].forEach((b) =>
      P(xbox(-b[0], b[1], bz(b[1]), b[2], b[3], 0.004, c.white, S), LJ));
    [1, -1].forEach((sd) => {
      const U = sd > 0 ? BN.uArmL : BN.uArmR, TG = sd > 0 ? BN.thighL : BN.thighR, SH = sd > 0 ? BN.shinL : BN.shinR, q = LP(sd);
      P(overlay(q.s0, q.e0, pr.up, 0.0, 0.5, 0.008, 9, c.blue, U), LJ);
      P(overlay(q.s0, q.e0, pr.up, 0.45, 0.52, 0.01, 9, c.white, U), LJ);
      if (sd > 0) P(overlay(q.s0, q.e0, pr.up, 0.26, 0.38, 0.011, 9, c.boot, U), [0, 0.2, 0.2]);
      P(overlay(q.h0, q.k0, pr.tp, 0.0, 0.52, 0.009, 10, c.white, TG), LJ);
      P(overlay(q.h0, q.k0, pr.tp, 0.47, 0.53, 0.011, 10, c.blue, TG), LJ);
      P(overlay(q.k0, q.a0, pr.sp, 0.1, 1.0, 0.005, 9, c.blue, SH), LJ);
      P(overlay(q.k0, q.a0, pr.sp, 0.1, 0.2, 0.0075, 9, c.white, SH), LJ);
      P(xbox(q.a0[0], 0.07, 0.06, 0.03, 0.012, 0.12, c.dark, SH, [0.15, 0, 0]), LB);
    });
    return { o: o, geo: multiSphere(merge(out)), ball: ballGeo(), setup: strikerSetup };
  }
  function ballGeo() { // white with dark patches around the twelve corners of an icosahedron
    const g = prep(new T.IcosahedronGeometry(0.11, 2), STK.white), p = g.attributes.position, col = g.attributes.color, f = (1 + Math.sqrt(5)) / 2, V = [], dk = C(0x17181c);
    [[0, 1, f], [0, 1, -f], [0, -1, f], [0, -1, -f]].forEach((v) => { for (let k = 0; k < 3; k++) V.push(new T.Vector3(v[k % 3], v[(k + 1) % 3], v[(k + 2) % 3]).normalize()); });
    const cn = new T.Vector3();
    for (let i = 0; i < p.count; i += 3) {
      cn.set(p.getX(i) + p.getX(i + 1) + p.getX(i + 2), p.getY(i) + p.getY(i + 1) + p.getY(i + 2), p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)).normalize();
      let best = 0; V.forEach((v) => { best = Math.max(best, v.dot(cn)); });
      if (best > 0.935) for (let j = 0; j < 3; j++) col.setXYZ(i + j, dk.r, dk.g, dk.b);
    }
    lk(g, [0, 0.36]); g.computeBoundingSphere(); return g;
  }
  function strikerSetup(rig, def) {
    const ball = new T.Mesh(def.ball, multiRigidMat()); ball.name = 'ball'; ball.position.set(-0.2, 0.11, 0.34); rig.group.add(ball);
    rig.ball = ball; rig.ballRadius = 0.11;
  }

  // ---- CEO IDO (a cameo): navy suit, burgundy tie, gold watch, a phone in the left hand (rig.phone; pose 'phone')
  function ceoBuild() {
    const N = 0x24345e, o = Object.assign({}, IDO_FACE, { top: N, sleeve: N, fore: N, pants: 0x1e2c50, thighLow: 0x1e2c50, shin: 0x1e2c50, shoes: 0x3a2416, sole: 0x120c08, suit: true, watch: 0xcaa646, build: 1.02, height: 1.01 });
    const parts = [], S = BN.spine;
    headParts(o, parts); bodyParts(o, parts);
    [[1.4, 0.105, 0.03, 0.05], [1.335, 0.117, 0.034, 0.085], [1.255, 0.119, 0.036, 0.085], [1.19, 0.113, 0.03, 0.05]].forEach((b) => parts.push(sbox(0, b[0], b[1], b[2], b[3], 0.006, 0x8a2030, S)));
    parts.push(sbox(0, 1.43, 0.088, 0.034, 0.03, 0.02, 0x7a1b2a, S));
    const ph = merge([lk(box(0, 0, 0, 0.009, 0.14, 0.07, 0x101114), [0.5, 0.5]), lk(box(-0.0048, 0.004, 0, 0.001, 0.12, 0.06, 0xbfe2ff), [0, 0.3, 0.9])]); ph.computeBoundingSphere();
    return { o: o, geo: multiSphere(merge(parts), 0.9, 1.25), plain: true, phone: ph, setup: ceoSetup };
  }
  function ceoSetup(rig, def, x) {
    const holder = x.anchor(BN.fArmL, 0.203, 0.84, 0.012), m = new T.Mesh(def.phone, multiRigidMat()); m.name = 'phone'; holder.add(m);
    rig.phone = holder;
  }
  // absolute bind positions of the 12 bones (rig space, before the mesh scale)
  const BONE_BIND = [[0, 0, 0], [0, 0.95, 0], [0, 1.02, 0], [0, 1.47, 0], [0.195, 1.41, 0], [0.22, 1.125, -0.005], [-0.195, 1.41, 0], [-0.22, 1.125, -0.005],
    [0.095, 0.93, 0], [0.095, 0.505, 0], [-0.095, 0.93, 0], [-0.095, 0.505, 0]];
  function titanBuild() {
    const o = Object.assign({}, IDO_FACE, { build: 1.06, height: 1.13, stance: { arm: 0.11, leg: 0.03 }, shadow: 1.35 });
    const parts = []; titanParts(o, parts);
    const geo = merge(parts); geo.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, 0), 1.8);
    return { o: o, geo: geo, face: titanFaceGeo(), cannon: titanCannonGeo(), setup: titanSetup };
  }
  const CQ = {};
  // aim the cannon: yaw/pitch are in the rig's own space (yaw 0 = the way the rig faces, + = to its left; pitch + = up) and,
  // while rig.cannonAim.stabilize is on, hold that direction whatever the body does (it is re-solved after every setPose)
  function cannonSolve(rig) {
    if (!CQ.q) { CQ.q = new T.Quaternion(); CQ.v = new T.Vector3(); }
    const B = rig.bones, a = rig.cannonAim, e = smooth01(rig.cannonK);
    rig.cannonArm.rotation.set(-2.5 * (1 - e), 0, 0); rig.cannonElbow.rotation.set(2.3 * (1 - e), 0, 0);
    let ly = a.yaw, lp = a.pitch;
    if (a.stabilize) {
      const q = CQ.q.copy(B[BN.root].quaternion).multiply(B[BN.hips].quaternion).multiply(B[BN.spine].quaternion).multiply(rig.cannonArm.quaternion).multiply(rig.cannonElbow.quaternion).invert();
      const cp = Math.cos(a.pitch), v = CQ.v.set(Math.sin(a.yaw) * cp, Math.sin(a.pitch), Math.cos(a.yaw) * cp).applyQuaternion(q);
      ly = Math.atan2(v.x, v.z); lp = Math.asin(clamp(v.y, -1, 1));
    }
    rig.cannonYaw.rotation.y = ly * e; rig.cannon.rotation.x = -lp * e;
  }
  function titanSetup(rig, def, x) {
    const rm = multiMaterial(false, x.u), C3 = def.cannon; x.own.push(rm);
    // face plate (closed by default)
    const fp = new T.Object3D(); fp.name = 'titan-visor'; fp.position.set(0, 1.63 - BIND.head, 0); x.bones[BN.head].add(fp);
    const face = new T.Mesh(def.face, rm); face.name = 'titan-face'; fp.add(face);
    rig.visor = fp; rig.visorOpen = 0;
    rig.setVisor = (open) => {
      const k = open === true ? 1 : !open ? 0 : clamp(+open, 0, 1); rig.visorOpen = k;
      fp.rotation.x = -0.9 * k; fp.position.set(0, 1.63 - BIND.head + 0.03 * k, -0.02 * k); fp.visible = k < 0.98; return rig;
    };
    // cannon: mount (spine) -> lower strut -> elbow -> upper strut -> yaw -> gun (pitch)
    const arm = new T.Object3D(); arm.name = 'titan-cannon-arm'; arm.position.set(0.168, 1.455 - BIND.spine, -0.172); x.bones[BN.spine].add(arm);
    arm.add(new T.Mesh(C3.strut1, rm));
    const elbow = new T.Object3D(); elbow.position.set(C3.B1[0], C3.B1[1], C3.B1[2]); arm.add(elbow); elbow.add(new T.Mesh(C3.strut2, rm));
    const yaw = new T.Object3D(); yaw.position.set(C3.C2[0], C3.C2[1] + C3.gunY, C3.C2[2]); elbow.add(yaw);
    const gun = new T.Object3D(); gun.name = 'titan-cannon'; yaw.add(gun); const gm = new T.Mesh(C3.gun, rm); gm.name = 'titan-gun'; gun.add(gm);
    const muzzle = new T.Object3D(); muzzle.position.set(C3.muzzle[0], C3.muzzle[1], C3.muzzle[2]); gun.add(muzzle);
    rig.cannonArm = arm; rig.cannonElbow = elbow; rig.cannonYaw = yaw; rig.cannon = gun; rig.cannonMuzzle = muzzle;
    rig.cannonAim = { yaw: 0, pitch: 0, stabilize: true }; rig.cannonK = 1;
    rig.aimCannon = (yw, pt) => { rig.cannonAim.yaw = yw || 0; rig.cannonAim.pitch = pt || 0; cannonSolve(rig); return rig; };
    rig.deployCannon = (k) => { rig.cannonK = clamp(k === undefined ? 1 : k, 0, 1); cannonSolve(rig); return rig; };
    rig.jets.backL = x.anchor(BN.spine, 0.105, 1.27, -0.19); rig.jets.backR = x.anchor(BN.spine, -0.105, 1.27, -0.19);
    rig.jets.backL.rotation.x = rig.jets.backR.rotation.x = 0.4;
    rig.anchors.cannon = muzzle;
    rig._props = () => cannonSolve(rig);
  }
  const MULTI_BUILD = { titan: titanBuild, ido: idoWhiteBuild, king: kingBuild, striker: strikerBuild, captain: captainBuild, blaze: blazeBuild, astro: astroBuild, ceo: ceoBuild };
  // after-pose hook of the chapter-4 rigs: a wider stance for the bulky ones, the flicker clock, per-kind props
  function multiPost(rig, name, t, k) {
    const st = rig.outfit.stance, B = rig.bones;
    if (st && (name === 'idle' || name === 'walk' || name === 'run')) { B[BN.uArmL].rotation.z += st.arm; B[BN.uArmR].rotation.z -= st.arm; B[BN.thighL].rotation.z += st.leg; B[BN.thighR].rotation.z -= st.leg; }
    if (!rig._clock) rig.u.uTime.value = t;
    if (rig._props) rig._props(name, t, k);
  }
  function multiPerson(kind, opts) {
    const key = 'multi_' + kind;
    if (!GEO[key]) GEO[key] = MULTI_BUILD[kind]();
    const def = GEO[key], o = def.o, bones = buildBones(), u = { uGlow: { value: 1 }, uTime: { value: 0 } }, own = [];
    const mat = def.plain ? MAT.person : multiMaterial(true, u); if (!def.plain) own.push(mat);
    const mesh = new T.SkinnedMesh(def.geo, mat);
    mesh.name = 'person-' + kind; mesh.castShadow = false;
    mesh.add(bones[0]);
    mesh.scale.set(o.build * o.height, o.height, o.build * o.height);
    mesh.updateMatrixWorld(true);
    mesh.bind(new T.Skeleton(bones));
    const group = new T.Group(); group.name = 'person-' + kind; group.add(mesh);
    const sh = o.shadow || 1, shadow = blobShadow(0.75 * sh, 0.75 * sh, 0.7); shadow.scale.z = sh; group.add(shadow);
    const anchor = (bone, x, y, z) => { const a = new T.Object3D(), bp = BONE_BIND[bone]; a.position.set(x - bp[0], y - bp[1], z - bp[2]); bones[bone].add(a); return a; };
    const rig = { kind: kind, group: group, mesh: mesh, bones: bones, height: 1.8 * o.height, outfit: o, shadow: shadow, bag: null, laptop: null, seatHeight: SEAT_SURF * o.height, pose: 'idle',
      crew: kind === 'ido' ? 'ido' : null, masked: false, accent: MULTI[kind].accent, steer: 0, multi: kind, aimPitch: 0, u: u };
    const hx = o.handX || 0.23, fx = o.footX || 0.085;
    rig.jets = { handL: anchor(BN.fArmL, hx, 0.8, 0.01), handR: anchor(BN.fArmR, -hx, 0.8, 0.01), footL: anchor(BN.shinL, fx, 0.0, 0.04), footR: anchor(BN.shinR, -fx, 0.0, 0.04) };
    rig.anchors = { head: anchor(BN.head, 0, 1.62, 0.01), chest: anchor(BN.spine, 0, 1.3, 0.13), back: anchor(BN.spine, 0, 1.3, -0.14),
      handL: rig.jets.handL, handR: rig.jets.handR, footL: rig.jets.footL, footR: rig.jets.footR };
    rig.glow = (k) => { u.uGlow.value = k === undefined ? 1 : k; return rig; };
    rig.update = (t) => { rig._clock = true; u.uTime.value = t || 0; if (rig._tick) rig._tick(t || 0); return rig; };
    rig.dispose = () => { own.forEach((m) => m.dispose()); rig.group.traverse((o) => { if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose(); }); }; // + the skeleton's bone texture
    rig.blendPose = (name, t, k, w, mask) => blendPose(rig, name, t, k, w, mask);
    rig._post = multiPost;
    if (def.setup) def.setup(rig, def, { bones: bones, u: u, own: own, anchor: anchor, mesh: mesh, opts: opts });
    c2Lazy(rig);
    rig.setPose = (name, t, k) => { applyPose(rig, name || 'idle', t || 0, k === undefined ? 1 : k); return rig; };
    rig.setPose('idle', 0, 1);
    return rig;
  }
  // ---- chapter-4 poses (every rig has them; see the header for what k means in each). rig.aimPitch (rad, + = up)
  // tilts 'aim', 'aim2' and 'cast'. IK poses keep their arm solve in POSE4[name].arms so blendPose can re-aim them
  // on top of another pose's legs.
  const POSE4 = Object.create(null), PV = {};
  function pv() {
    if (!PV.m) { PV.m = new T.Matrix4(); PV.a = new T.Vector3(); PV.b = new T.Vector3(); PV.t = new T.Quaternion(); PV.q = []; for (let i = 0; i < 12; i++) PV.q.push(new T.Quaternion()); PV.p0 = new T.Vector3(); PV.p1 = new T.Vector3(); }
    return PV;
  }
  // a shoulder joint in rig space for the current root / hips / spine pose
  function shoulder(B, side, out) {
    const V = pv(); B[BN.root].updateMatrix(); B[BN.hips].updateMatrix(); B[BN.spine].updateMatrix();
    V.m.multiplyMatrices(B[BN.root].matrix, B[BN.hips].matrix).multiply(B[BN.spine].matrix);
    return out.copy(B[side > 0 ? BN.uArmL : BN.uArmR].position).applyMatrix4(V.m);
  }
  // reach an arm along a direction in rig space: yaw (+ = the rig's left), pitch (+ = up), reach (m from the shoulder)
  function armAim(B, side, yaw, pitch, reach, px, py, pz) {
    const s = shoulder(B, side, pv().a), cp = Math.cos(pitch);
    armIK(B, side, s.x + Math.sin(yaw) * cp * reach, s.y + Math.sin(pitch) * reach, s.z + Math.cos(yaw) * cp * reach, px, py, pz);
  }
  // blend the current pose toward standing at rest (Euler lerp: fine for the mostly sagittal poses that use it)
  function settle(B, e) {
    const f = 1 - e;
    for (let i = 0; i < 12; i++) { const r = B[i].rotation; r.set(r.x * f, r.y * f, r.z * f); }
    B[BN.uArmL].rotation.z += 0.07 * e; B[BN.uArmR].rotation.z -= 0.07 * e; B[BN.fArmL].rotation.x -= 0.12 * e; B[BN.fArmR].rotation.x -= 0.12 * e;
    const h = B[BN.hips].position; h.set(h.x * f, lerp(h.y, BIND.hips, e), h.z * f); B[BN.root].position.multiplyScalar(f);
  }
  const aimP = (rig, lo, hi) => clamp(rig.aimPitch || 0, lo, hi);
  // aim: the right arm straight at the target, body side-on behind it (k: 0 = low ready .. 1 = on target)
  POSE4.aim = (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, w = clamp(k, 0, 1), p = aimP(rig, -1.1, 1.25);
    B[BN.hips].position.y = BIND.hips - 0.035 * w;
    R(BN.hips).y = 0.36 * w; R(BN.spine).y = 0.4 * w; R(BN.spine).x = (0.04 - p * 0.14) * w + 0.01 * breath;
    R(BN.head).y = -0.72 * w; R(BN.head).x = -p * 0.42 * w + 0.03;
    R(BN.thighR).set(-0.16 * w, 0, -0.07 * w); R(BN.shinR).x = 0.22 * w; R(BN.thighL).set(0.12 * w, 0, 0.09 * w); R(BN.shinL).x = 0.2 * w;
    R(BN.uArmL).set(0.22 * w, 0, 0.07 + 0.1 * w); R(BN.fArmL).x = -0.12 - 0.85 * w;
    POSE4.aim.arms(rig, B, t, k);
  };
  POSE4.aim.arms = (rig, B, t, k) => { const w = clamp(k, 0, 1); armAim(B, -1, 0, aimP(rig, -1.1, 1.25) - (1 - w) * 0.75, 0.57, -0.5, -0.8, -0.3); };
  // aim2: both hands forward, braced against the mega beam (k = strain: a little lean back and tremble)
  POSE4.aim2 = (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, st = clamp(k, 0, 1), p = aimP(rig, -0.9, 1.2), sh = Math.sin(t * 37) * 0.006 * st;
    B[BN.hips].position.set(0, BIND.hips - 0.1, -0.02);
    legIK(B, 1, BIND.hips - 0.12, 0, 0.3, 0.06); legIK(B, -1, BIND.hips - 0.12, 0, -0.32, -0.1);
    R(BN.spine).x = 0.2 - p * 0.22 - 0.05 * st + sh + 0.008 * breath; R(BN.head).x = -0.16 - p * 0.35;
    POSE4.aim2.arms(rig, B, t, k);
  };
  POSE4.aim2.arms = (rig, B, t, k) => {
    const V = pv(), p = aimP(rig, -0.9, 1.2), sL = shoulder(B, 1, V.a), sR = shoulder(B, -1, V.b), r = 0.5, sh = Math.sin(t * 41) * 0.004 * clamp(k, 0, 1);
    const x = (sL.x + sR.x) / 2, y = (sL.y + sR.y) / 2 - 0.06 + Math.sin(p) * r + sh, z = (sL.z + sR.z) / 2 + Math.cos(p) * r;
    armIK(B, 1, x + 0.055, y, z, 0.7, -0.7, -0.1); armIK(B, -1, x - 0.055, y, z, -0.7, -0.7, -0.1);
  };
  // block: the left forearm raised in front of the face, right fist cocked (k: 0 = down .. 1 = up)
  POSE4.block = (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, w = clamp(k, 0, 1);
    B[BN.hips].position.y = BIND.hips - 0.07 * w;
    R(BN.hips).y = -0.18 * w; R(BN.spine).y = -0.3 * w; R(BN.spine).x = 0.12 * w + 0.01 * breath; R(BN.head).y = 0.42 * w; R(BN.head).x = 0.06 * w;
    R(BN.thighL).set(-0.3 * w, 0, 0.06 * w); R(BN.shinL).x = 0.42 * w; R(BN.thighR).set(0.14 * w, 0, -0.1 * w); R(BN.shinR).x = 0.3 * w;
    R(BN.uArmR).set(0.5 * w, 0, -0.07 - 0.2 * w); R(BN.fArmR).x = -0.12 - 1.4 * w;
    POSE4.block.arms(rig, B, t, k);
  };
  POSE4.block.arms = (rig, B, t, k) => {
    const w = smooth01(k), s = shoulder(B, 1, pv().a);
    armIK(B, 1, lerp(0.26, s.x - 0.17, w), lerp(0.86, s.y + 0.1, w), lerp(0.03, s.z + 0.34, w), 0.7, -0.8, 0.15);
  };
  // jump: k 1 = going up (knee driven up, arm reaching) .. 0 = coming down (arms out, legs reaching for the ground).
  // With t = seconds in the air and k left at 1 it goes from one to the other by itself (the apex of a normal jump is at
  // about 0.4 s); pass t = 0 to hold exactly what k says.
  POSE4.jump = (rig, B, t, k) => {
    const R = (i) => B[i].rotation, u = clamp(k, 0, 1) * (1 - smooth01((t - 0.26) / 0.4)), d = 1 - u;
    R(BN.spine).x = -0.06 * u + 0.12 * d; R(BN.head).x = -0.12 * u + 0.14 * d;
    R(BN.thighL).set(-1.05 * u - 0.35 * d, 0, 0.04); R(BN.shinL).x = 1.35 * u + 0.6 * d;
    R(BN.thighR).set(0.22 * u - 0.12 * d, 0, -0.04); R(BN.shinR).x = 0.3 * u + 0.38 * d;
    R(BN.uArmL).set(-0.5 * u + 0.15 * d, 0, 0.45 * u + 0.85 * d); R(BN.fArmL).x = -0.7 * u - 0.3 * d;
    R(BN.uArmR).set(-1.5 * u + 0.15 * d, 0, -0.3 * u - 0.85 * d); R(BN.fArmR).x = -0.5 * u - 0.3 * d;
  };
  // hover: upright on the jets, arms a little out, legs trailing and drifting (k = how much of the pose, 1 = all of it;
  // lean the whole rig with rig.group.rotation for speed)
  POSE4.hover = (rig, B, t, k) => {
    const R = (i) => B[i].rotation, a = clamp(k, 0, 1), s1 = Math.sin(t * 2.1), s2 = Math.sin(t * 1.3 + 1);
    R(BN.root).x = 0.07 * a; B[BN.root].position.y = 0.035 * s1 * a;
    R(BN.spine).x = (-0.1 + 0.015 * s2) * a; R(BN.head).x = -0.05 * a;
    R(BN.thighL).set((0.2 + 0.04 * s2) * a, 0, 0.05); R(BN.shinL).x = (0.34 - 0.05 * s2) * a;
    R(BN.thighR).set((0.04 - 0.04 * s2) * a, 0, -0.05); R(BN.shinR).x = (0.56 + 0.05 * s2) * a;
    R(BN.uArmL).set(0.12 * a, 0, 0.07 + (0.43 + 0.05 * s1) * a); R(BN.fArmL).x = -0.12 - (0.18 + 0.05 * s2) * a;
    R(BN.uArmR).set(0.12 * a, 0, -0.07 - (0.43 + 0.05 * s1) * a); R(BN.fArmR).x = -0.12 - (0.18 - 0.05 * s2) * a;
  };
  // fly: horizontal, right arm leading (k: 0 = upright .. 1 = level; the hips stay where they are when standing)
  POSE4.fly = (rig, B, t, k) => {
    const R = (i) => B[i].rotation, a = clamp(k, 0, 1), th = 1.42 * a, s1 = Math.sin(t * 2.6);
    R(BN.root).x = th; B[BN.root].position.set(0, BIND.hips * (1 - Math.cos(th)), -BIND.hips * Math.sin(th));
    R(BN.spine).x = -0.14 * a; R(BN.head).x = -0.85 * a;
    R(BN.uArmR).set(-2.9 * a, 0, -0.07 - 0.08 * a); R(BN.fArmR).x = -0.12 - 0.06 * a;
    R(BN.uArmL).set(0.3 * a, 0, 0.07 + 0.1 * a); R(BN.fArmL).x = -0.12 - 0.15 * a;
    R(BN.thighL).set(0.1 * a + 0.03 * s1, 0, 0.03); R(BN.shinL).x = 0.12 * a;
    R(BN.thighR).set(0.16 * a - 0.03 * s1, 0, -0.03); R(BN.shinR).x = 0.2 * a;
  };
  // land3: three-point landing - right knee and right fist down, left foot planted, left arm swept back (k 0 -> 1 rises to standing)
  POSE4.land3 = (rig, B, t, k) => {
    const R = (i) => B[i].rotation, e = smooth01(k);
    B[BN.hips].position.set(0, 0.37, 0.04);
    R(BN.spine).x = 0.98; R(BN.spine).y = -0.12; R(BN.head).x = lerp(0.25, -0.78, smooth01(k * 3.5));
    legIK(B, 1, 0.35, 0.0, 0.3, 0.32);
    R(BN.thighR).set(-0.8, 0, -0.1); R(BN.shinR).x = 2.25;
    armIK(B, -1, -0.2, 0.05, 0.5, -0.7, 0.3, -0.5);
    R(BN.uArmL).set(1.0, 0, 0.8); R(BN.fArmL).x = -0.4;
    if (e > 0) settle(B, e);
  };
  // dash: a burst forward - leaning in, arms swept back, one knee driving (k = amount)
  POSE4.dash = (rig, B, t, k) => {
    const R = (i) => B[i].rotation, a = clamp(k, 0, 1);
    R(BN.root).x = 0.5 * a; B[BN.root].position.y = -0.05 * a;
    R(BN.spine).x = 0.18 * a; R(BN.head).x = -0.5 * a;
    R(BN.thighL).set(-1.15 * a, 0, 0.03); R(BN.shinL).x = 1.5 * a; R(BN.thighR).set(0.5 * a, 0, -0.03); R(BN.shinR).x = 0.3 * a;
    R(BN.uArmL).set(1.0 * a, 0, 0.07 + 0.25 * a); R(BN.fArmL).x = -0.12 - 0.25 * a;
    R(BN.uArmR).set(1.15 * a, 0, -0.07 - 0.3 * a); R(BN.fArmR).x = -0.12 - 0.2 * a;
  };
  // hurt: knocked back, arms thrown out (k = strength, let it decay; t adds the shake)
  POSE4.hurt = (rig, B, t, k) => {
    const R = (i) => B[i].rotation, a = clamp(k, 0, 1.2), sh = Math.sin(t * 43) * 0.02 * a;
    R(BN.root).x = -0.1 * a; B[BN.hips].position.y = BIND.hips - 0.04 * a;
    R(BN.spine).set(-0.26 * a + sh, 0.3 * a, -0.08 * a); R(BN.head).set(-0.3 * a, -0.25 * a, 0.12 * a);
    R(BN.uArmL).set(-0.35 * a, 0, 0.07 + 0.75 * a); R(BN.fArmL).x = -0.12 - 0.8 * a;
    R(BN.uArmR).set(0.3 * a, 0, -0.07 - 0.55 * a); R(BN.fArmR).x = -0.12 - 0.6 * a;
    R(BN.thighL).set(0.22 * a, 0, 0.05 * a); R(BN.shinL).x = 0.35 * a; R(BN.thighR).set(-0.18 * a, 0, -0.06 * a); R(BN.shinR).x = 0.3 * a;
  };
  // down: face down on the ground along +z (hips ~0.36 m ahead of the origin); k 0 -> 1 pushes up onto hands and knees
  POSE4.down = (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, e = smooth01(k), th = lerp(Math.PI / 2, 1.33, e), hy = lerp(0.108, 0.5, e), hz = lerp(0.36, -0.04, e);
    R(BN.root).x = th; B[BN.root].position.set(0, hy - BIND.hips * Math.cos(th), hz - BIND.hips * Math.sin(th));
    R(BN.spine).x = lerp(-0.06, 0.0, e) + 0.008 * breath; R(BN.head).x = lerp(0.1, -0.55, smooth01(k * 1.6)); R(BN.head).y = lerp(0.55, 0, smooth01(k * 2.5));
    R(BN.thighL).set(lerp(0.04, -th, e), 0, 0.04 + 0.07 * (1 - e)); R(BN.shinL).x = lerp(0.06, Math.PI / 2 + 0.03, e);
    R(BN.thighR).set(lerp(0.02, -th + 0.05, e), 0, -0.04 - 0.09 * (1 - e)); R(BN.shinR).x = lerp(0.1, Math.PI / 2, e);
    const hx = lerp(0.3, 0.2, e), z = lerp(0.66, 0.5, e);
    armIK(B, 1, hx, 0.05, z, lerp(1, 0.35, e), lerp(0.7, 0.2, e), lerp(-0.3, -1, e)); armIK(B, -1, -hx, 0.05, z + 0.03, -lerp(1, 0.35, e), lerp(0.7, 0.2, e), lerp(-0.3, -1, e));
  };
  // a hand path through key points: rest -> a1 (wind-up, w) -> a2 (f, with an arc) -> a3 (g)
  function handPath(B, side, a1, a2, a3, w, f, g, arcY, arcZ, px, py, pz) {
    const x0 = side * 0.26, bump = Math.sin(Math.PI * f) * (1 - g);
    let x = lerp(x0, a1[0], w), y = lerp(0.86, a1[1], w), z = lerp(0.03, a1[2], w);
    x = lerp(x, a2[0], f); y = lerp(y, a2[1], f) + arcY * bump; z = lerp(z, a2[2], f) + arcZ * bump;
    x = lerp(x, a3[0], g); y = lerp(y, a3[1], g); z = lerp(z, a3[2], g);
    armIK(B, side, x, y, z, px, py, pz);
  }
  // throw: overarm toss with the right hand (k = progress 0..1; the hand lets go at k ~ 0.6)
  POSE4.throw = (rig, B, t, k) => {
    const R = (i) => B[i].rotation, p = clamp(k, 0, 1), w = smooth01(p / 0.45), f = smooth01((p - 0.42) / 0.24), g = smooth01((p - 0.68) / 0.32);
    const tw = -0.55 * w + 1.1 * f - 0.15 * g;
    R(BN.hips).y = tw * 0.4; R(BN.spine).y = tw * 0.6; R(BN.spine).x = -0.1 * w + 0.32 * f + 0.05 * g; R(BN.head).y = -tw * 0.7; R(BN.head).x = -0.05;
    B[BN.hips].position.y = BIND.hips - 0.03 * w - 0.03 * f;
    R(BN.thighL).set(-0.1 * w - 0.35 * f, 0, 0.05); R(BN.shinL).x = 0.15 * w + 0.4 * f; R(BN.thighR).set(0.1 * w + 0.35 * f, 0, -0.06); R(BN.shinR).x = 0.25 * w + 0.35 * f;
    R(BN.uArmL).set(-1.1 * w + 1.3 * f, 0, 0.25 + 0.2 * w - 0.2 * f); R(BN.fArmL).x = -0.3 - 0.6 * f;
    handPath(B, -1, [-0.42, 1.6, -0.28], [-0.12, 1.76, 0.42], [0.1, 1.02, 0.46], w, f, g, 0.14, 0, -0.9, -0.1, -0.5);
  };
  // kick: a full swing of the right leg (k = progress; the foot meets the ball at k ~ 0.55)
  POSE4.kick = (rig, B, t, k) => {
    const R = (i) => B[i].rotation, p = clamp(k, 0, 1), w = smooth01(p / 0.4), f = smooth01((p - 0.38) / 0.24), g = smooth01((p - 0.66) / 0.34);
    R(BN.thighR).set(0.75 * w - 2.05 * f + 0.75 * g, 0, -0.05); R(BN.shinR).x = 1.25 * w - 1.15 * f + 0.5 * g;
    R(BN.thighL).set(0.08 * f, 0, 0.06); R(BN.shinL).x = 0.12 + 0.1 * w;
    B[BN.hips].position.y = BIND.hips - 0.02 - 0.02 * w + 0.03 * f;
    R(BN.root).x = 0.06 * w - 0.2 * f + 0.08 * g;
    R(BN.spine).x = 0.12 * w + 0.1 * f; R(BN.spine).y = -0.25 * w + 0.5 * f - 0.1 * g; R(BN.head).x = 0.12; R(BN.head).y = -R(BN.spine).y * 0.6;
    R(BN.uArmL).set(0.5 * w - 1.3 * f + 0.4 * g, 0, 0.45 + 0.2 * w); R(BN.fArmL).x = -0.4;
    R(BN.uArmR).set(-0.4 * w + 0.9 * f - 0.2 * g, 0, -0.55); R(BN.fArmR).x = -0.5;
  };
  // slash: a diagonal cut with the right hand, from over the right shoulder down to the left hip (k = progress; it lands at k ~ 0.55)
  POSE4.slash = (rig, B, t, k) => {
    const R = (i) => B[i].rotation, p = clamp(k, 0, 1), w = smooth01(p / 0.42), f = smooth01((p - 0.4) / 0.22), g = smooth01((p - 0.66) / 0.34);
    const tw = -0.5 * w + 1.15 * f - 0.2 * g;
    R(BN.hips).y = tw * 0.35; R(BN.spine).set(-0.08 * w + 0.3 * f - 0.08 * g, tw * 0.65, 0.1 * f); R(BN.head).y = -tw * 0.75; R(BN.head).x = 0.02;
    B[BN.hips].position.y = BIND.hips - 0.03 * w - 0.07 * f + 0.03 * g;
    R(BN.thighL).set(-0.12 * w - 0.4 * f + 0.1 * g, 0, 0.07); R(BN.shinL).x = 0.2 * w + 0.5 * f - 0.15 * g;
    R(BN.thighR).set(0.12 * w + 0.25 * f, 0, -0.08); R(BN.shinR).x = 0.22 * w + 0.3 * f;
    R(BN.uArmL).set(-0.6 * w + 0.9 * f, 0, 0.3); R(BN.fArmL).x = -0.5 - 0.3 * f;
    handPath(B, -1, [-0.38, 1.76, -0.12], [0.2, 0.98, 0.5], [0.12, 1.0, 0.42], w, f, g, 0.05, 0.2, -0.9, -0.2, -0.4);
  };
  // cast: both palms pushed forward (k: 0 = drawn back at the chest .. 1 = thrust out)
  POSE4.cast = (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, e = smooth01(k);
    B[BN.hips].position.y = BIND.hips - 0.07 * e;
    legIK(B, 1, BIND.hips - 0.02 - 0.07 * e, 0, 0.24 * e, 0.05); legIK(B, -1, BIND.hips - 0.02 - 0.07 * e, 0, -0.2 * e, -0.06);
    R(BN.spine).x = 0.04 + 0.14 * e - aimP(rig, -0.9, 1.1) * 0.15 + 0.01 * breath; R(BN.head).x = -0.1 * e - aimP(rig, -0.9, 1.1) * 0.3;
    POSE4.cast.arms(rig, B, t, k);
  };
  POSE4.cast.arms = (rig, B, t, k) => {
    const V = pv(), e = smooth01(k), p = aimP(rig, -0.9, 1.1), sL = shoulder(B, 1, V.a), sR = shoulder(B, -1, V.b), j = Math.sin(t * 23) * 0.006 * e;
    const cx = (sL.x + sR.x) / 2, cy = (sL.y + sR.y) / 2, cz = (sL.z + sR.z) / 2;
    const y = lerp(cy - 0.14, cy - 0.03 + Math.sin(p) * 0.52, e) + j, z = lerp(cz + 0.2, cz + Math.cos(p) * 0.52, e), dx = lerp(0.11, 0.085, e);
    armIK(B, 1, cx + dx, y, z, 0.8, -0.6, -0.2); armIK(B, -1, cx - dx, y, z, -0.8, -0.6, -0.2);
  };
  // float: weightless drift (k = how much the limbs wander)
  POSE4.float = (rig, B, t, k) => {
    const R = (i) => B[i].rotation, a = clamp(k, 0, 1.5), s = (f, ph) => Math.sin(t * f + ph) * a;
    R(BN.root).set(0.12 + 0.1 * s(0.23, 0), 0, 0.07 * s(0.31, 1)); B[BN.root].position.y = 0.04 * s(0.7, 0);
    R(BN.spine).x = 0.1 + 0.05 * s(0.5, 2); R(BN.head).x = -0.1 + 0.08 * s(0.41, 0.5); R(BN.head).y = 0.2 * s(0.33, 1.2);
    R(BN.uArmL).set(-0.4 + 0.14 * s(0.45, 1), 0, 0.6 + 0.12 * s(0.6, 0)); R(BN.fArmL).x = -0.65 + 0.18 * s(0.52, 2);
    R(BN.uArmR).set(-0.25 + 0.14 * s(0.4, 3), 0, -0.5 - 0.12 * s(0.55, 1.5)); R(BN.fArmR).x = -0.8 + 0.18 * s(0.47, 0.3);
    R(BN.thighL).set(-0.3 + 0.12 * s(0.38, 0.7), 0, 0.1); R(BN.shinL).x = 0.55 + 0.16 * s(0.44, 2.2);
    R(BN.thighR).set(0.02 + 0.12 * s(0.36, 2.9), 0, -0.08); R(BN.shinR).x = 0.4 + 0.16 * s(0.5, 0.9);
  };
  // victory: right fist pumping overhead, left fist on the hip, a small bounce (k = amount)
  POSE4.victory = (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, a = clamp(k, 0, 1), pump = Math.sin(t * 7.5), hop = Math.max(0, pump) * 0.05 * a;
    B[BN.root].position.y = hop; R(BN.spine).x = -0.1 * a + 0.01 * breath; R(BN.spine).z = -0.04 * a; R(BN.head).x = -0.22 * a; R(BN.head).y = 0.08 * Math.sin(t * 1.3);
    R(BN.thighL).set(-hop * 1.5, 0, 0.06 * a); R(BN.thighR).set(-hop * 1.5, 0, -0.06 * a); R(BN.shinL).x = R(BN.shinR).x = hop * 3;
    armIK(B, -1, lerp(-0.26, -0.27, a), lerp(0.86, 1.96 + 0.05 * pump, a), lerp(0.03, 0.08, a), -1, -0.3, -0.3);
    armIK(B, 1, lerp(0.26, 0.2, a), lerp(0.86, 1.03, a), lerp(0.03, 0.07, a), 1, -0.1, -0.7);
  };
  // salute: right hand to the brow (k: 0 = at rest .. 1 = up)
  POSE4.salute = (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, a = smooth01(k);
    R(BN.spine).x = -0.03 * a + 0.008 * breath; R(BN.head).x = -0.04 * a; R(BN.thighL).z = -0.01; R(BN.thighR).z = 0.01;
    armIK(B, -1, lerp(-0.26, -0.118, a), lerp(0.86, 1.672, a), lerp(0.03, 0.105, a), -1, lerp(-0.4, 0.12, a), lerp(-0.6, -0.15, a));
    R(BN.uArmL).set(0, 0, 0.05); R(BN.fArmL).x = -0.06;
  };
  // fallfree: free fall, limbs flailing (k = panic). The rig stays upright (feet first); pitch rig.group by +pi/2 for a
  // belly-down skydiver - the same pose reads right both ways
  POSE4.fallfree = (rig, B, t, k) => {
    const R = (i) => B[i].rotation, V = pv(), a = clamp(k, 0, 1.5), s = (f, ph) => Math.sin(t * f + ph) * a;
    R(BN.root).set(0.08 + 0.06 * s(0.9, 0), 0, 0.07 * s(1.3, 1));
    R(BN.spine).x = -0.14 + 0.05 * s(2.1, 0); R(BN.spine).y = 0.1 * s(1.7, 2); R(BN.head).x = -0.22 + 0.08 * s(1.9, 1); R(BN.head).y = 0.25 * s(1.1, 0.4);
    R(BN.thighL).set(-0.3 + 0.3 * s(4.7, 0), 0, 0.24 + 0.06 * s(3.1, 1)); R(BN.shinL).x = Math.max(0.1, 0.95 + 0.4 * s(5.3, 2));
    R(BN.thighR).set(-0.12 + 0.3 * s(4.1, 3), 0, -0.24 - 0.06 * s(3.4, 2)); R(BN.shinR).x = Math.max(0.1, 0.8 + 0.4 * s(4.9, 0.5));
    const sL = shoulder(B, 1, V.a); armIK(B, 1, sL.x + 0.34 + 0.07 * s(5.1, 0), sL.y + 0.2 + 0.13 * s(4.3, 1), sL.z + 0.12 + 0.14 * s(3.7, 2), 1, -0.45, -0.25);
    const sR = shoulder(B, -1, V.a); armIK(B, -1, sR.x - 0.34 - 0.07 * s(4.6, 2), sR.y + 0.2 + 0.13 * s(5.4, 0.3), sR.z + 0.12 + 0.14 * s(3.3, 4), -1, -0.45, -0.25);
  };
  // phone: on a call - left hand at the ear, the right hand talking along (a cameo pose for the CEO)
  POSE4.phone = (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, g = Math.sin(t * 2.3) * clamp(k, 0, 1);
    R(BN.spine).x = 0.02 + 0.01 * breath; R(BN.hips).z = 0.03; R(BN.head).set(0.03, 0.15 + 0.1 * Math.sin(t * 0.7), 0.1);
    armIK(B, 1, 0.118, 0.158, 0.035, 0.6, -1, 0.35, 2);
    R(BN.uArmR).set(-0.35 + 0.12 * g, 0, -0.25); R(BN.fArmR).set(-1.15 + 0.2 * Math.sin(t * 3.1) * clamp(k, 0, 1), 0.3, 0);
  };
  const POSE4_NAMES = Object.keys(POSE4);
  // rig.blendPose(name, t, k, w, mask): pose `name` blended over whatever the rig shows now. w 0..1 = weight;
  // mask 'upper' (spine, head, arms - e.g. 'aim' over a 'run'), 'lower' (root, hips, legs) or undefined (everything).
  function blendPose(rig, name, t, k, w, mask) {
    const V = pv(), B = rig.bones, base = rig.pose, vis = rig.group.visible;
    name = name || 'idle'; t = t || 0; k = k === undefined ? 1 : k; w = clamp(w === undefined ? 1 : w, 0, 1);
    for (let i = 0; i < 12; i++) V.q[i].copy(B[i].quaternion);
    V.p0.copy(B[BN.root].position); V.p1.copy(B[BN.hips].position);
    if (rig._c2) rig._c2.blending = true;
    applyPose(rig, name, t, k);
    const up = mask === 'upper', lo = mask === 'lower', arm = mask === 'armR' ? BN.uArmR : mask === 'armL' ? BN.uArmL : -1;
    if (arm >= 0) { // just that arm, re-solved from the current spine and head
      for (let i = 0; i < 12; i++) if (i !== arm && i !== arm + 1) B[i].quaternion.copy(V.q[i]);
      B[BN.root].position.copy(V.p0); B[BN.hips].position.copy(V.p1);
      if (POSE4[name] && POSE4[name].arms) POSE4[name].arms(rig, B, t, k);
    } else if (up) { // keep the legs of the current pose and re-aim the arms from those hips
      for (let i = 0; i < 12; i++) if (i < BN.spine || i > BN.fArmR) B[i].quaternion.copy(V.q[i]);
      B[BN.root].position.copy(V.p0); B[BN.hips].position.copy(V.p1);
      if (POSE4[name] && POSE4[name].arms) POSE4[name].arms(rig, B, t, k);
    } else { B[BN.root].position.lerpVectors(V.p0, B[BN.root].position, w); B[BN.hips].position.lerpVectors(V.p1, B[BN.hips].position, w); }
    for (let i = 0; i < 12; i++) {
      const inMask = arm >= 0 ? (i === arm || i === arm + 1) : up ? (i >= BN.spine && i <= BN.fArmR) : lo ? (i < BN.spine || i > BN.fArmR) : true;
      if (!inMask) B[i].quaternion.copy(V.q[i]);
      else if (w < 1) { V.t.copy(B[i].quaternion); B[i].quaternion.copy(V.q[i]).slerp(V.t, w); }
    }
    if (mask) { rig.pose = base; rig.group.visible = vis; }
    if (rig._post) rig._post(rig, name, t, k);
    if (rig._c2) { rig._c2.blending = false; c2Post(rig); }
    return rig;
  }

  // ================================================================= chapter 3, mission 2 "SHESH-BESH": Nehorai + Dolev, the night kit, bar and stealth poses, hand props
  // Two more friends in the chapter-3 crew style (headParts / bodyParts + extras, MAT.person, one SkinnedMesh), a light
  // "night" outfit for all five, a set of poses every rig can play, and small hand props that any rig grows on demand.
  //
  // API REFERENCE (rig space: feet at the origin, +z = facing, +x = the rig's LEFT, metres, radians; sizes are pre-scale)
  //   person('nehorai')  buzz cut with a skin fade, stubble, black hoodie (big hood, white drawstrings), light-grey joggers,
  //                      tan suede clogs over white socks; broad (build 1.07). Accent 0xff8a5c.
  //   person('dolev', { shoes: 'flip' (default) | 'bare' | 'shoes' })  dark curls, thin moustache, tan skin, black crew-neck
  //                      sweatshirt (sleeves pushed up, a tiny light-blue chest mark), khaki cargo shorts, bare legs, a black
  //                      sports watch on the RIGHT wrist, blue flip-flops or bare feet. Accent 0xb7e36a.
  //   person(kind, { outfit: 'night' })  kind = nehorai | dolev | yoav | hadar | ido: dark civilian clothes for the house job -
  //                      beanie (a small label in the member's accent), neck gaiter, gloves, dark trainers, a small backpack.
  //                      { masked: true } starts with the gaiter pulled up over the nose (for nehorai / dolev `masked: true`
  //                      alone implies the night outfit; for the trio it still means the mission-1 tactical kit unless
  //                      outfit: 'night' is given). Night rigs add: rig.night = true, rig.setMask(on) (rig.masked follows),
  //                      rig.mask (the pulled-up gaiter, a rigid mesh on the head), rig.backpack (holder on the spine;
  //                      .visible), rig.setLoad(0..1) (how full the pack looks).
  //   All of them are chapter-3 rigs: { kind, group, mesh, bones, height, outfit, shadow, pose, crew (= kind), accent,
  //   bag (the hidden duffel), seatHeight, setPose(name, t, k), blendPose(name, t, k, w, mask), dispose() }.
  //   Hand props - on EVERY rig (civ, cop, crew, chapter 4), built the first time the property is read, hidden until you
  //   set .visible = true; the poses orient them while they are visible (they sit in the right hand; rig.lefty = true
  //   moves them, and the one-handed actions below, to the left hand):
  //     rig.glass   shot glass, kept upright / tipped by shot + sip (rig.glass.liquid = the drink mesh; hide it when empty)
  //     rig.cig     cigarette (rig.cig.ember glows and swells on the drag)
  //     rig.torch   flashlight; rig.flashAnchor = Object3D at its lens whose +z is the beam (put the SpotLight there);
  //                 rig.torch.lens = the lit lens mesh (hide it when the light is off)
  //     rig.handR / rig.handL (Object3D at the palm centres), rig.mouthAnchor (at the lips, +z out of the face)
  //   Pose inputs read from the rig (all optional): rig.lefty, rig.base ('sitLow' | 'stool': the one-handed and social
  //   poses then keep that seat under them instead of standing), rig.seatY (seat surface above the rig origin: default
  //   LOW.seat 0.36 on a couch, STOOL.seat 0.76 on a bar stool), rig.surfY (the top the hand works on: default BAR.top 1.08
  //   standing or on a stool, LOW.table 0.46 on the couch), rig.reach {x,y,z} (handshake / pick / board target),
  //   rig.aimPitch + rig.aimYaw (flash), rig.bpm (dance, default 104), rig.lookYaw (startled / sitUp: where the head snaps).
  //   Pose outputs written to the rig: rig.puff 0..1 (smoke / hookah: exhaling now - spawn smoke at rig.mouthAnchor),
  //   rig.drag 0..1 (drawing on the cigarette / hose now), rig.sipping 0..1.
  //   Poses: name  k  [what t does]                                     * = usable seated through rig.base
  //     shot*      progress 0..1: lift 0.04-0.3, tip back 0.3-0.6, slam on the surface at 0.75, a shudder after
  //     sip*       amount [a sip every 5.6 s; the glass is held at chest height in between]
  //     smoke*     exhale strength [6.5 s cycle: drag at 0.16-0.3, exhale 0.42-0.78 of the cycle; the other arm props the elbow]
  //     hookah     exhale strength [seated; 9 s cycle: a long draw 0.12-0.4, the cloud 0.5-0.8; the hose hand is rig.handR]
  //     sitLow     0 sunk back into the couch .. 1 forearms on the knees (the photo) .. 1.3 leaning in over the table
  //     dice       progress 0..1 [seated: rattle 0.1-0.46, throw 0.46-0.6 (let go at DICE_RELEASE 0.58), back by 1]
  //     board      progress 0..1 [seated: reach to the board, pick a checker at 0.3, put it down 0.16 m along at 0.7, back]
  //     barLean    variant: 1 facing the bar, both forearms on it (counter edge BAR.edge 0.15 ahead, left foot on the rail);
  //                2 side-on, left elbow on it (counter edge 0.2 to the rig's LEFT); 3 back to the bar, elbows hooked on it
  //                (counter edge 0.2 behind the heels)
  //     stool      0 upright, hands on the thighs .. 1 forearms on the counter (seat under the rig origin, feet on the
  //                rest STOOL.rest 0.26 up, counter edge BAR.stoolEdge 0.28 ahead)
  //     talk*      intensity: 0 listening (hands down, small nods) .. 1 gesturing .. 1.3 worked up
  //     laugh*     intensity [thrown back, shoulders shaking]            dance   energy [two-step at rig.bpm]
  //     handshake* 0 at rest .. 1 clasped [t pumps the hands while k > 0.8]; the palms meet 0.47 m ahead on the centre line
  //                (two rigs face to face 0.94 m apart; seated across the low table 1.6 m apart)
  //     sneak      speed blend [crouched walk; GAIT.sneak m/s at k 1]    crouch  0 standing .. 1 down low [glances around]
  //     peek       -1 .. 1: leaning out past a corner to the rig's LEFT (+) or RIGHT (-)
  //     pick       activity 0..1 [kneeling at a lock: hands at rig.reach or (0, 0.9, 0.5); looks over the shoulder every 7.5 s]
  //     carryBag   speed blend [a loaded pack: hands on the straps; GAIT.carryBag m/s]
  //     flash      speed blend, 0 = standing [torch hand out along rig.aimYaw / aimPitch; GAIT.flash m/s]
  //     sleep      depth: 1 deep and still .. 0 restless. Lying on the back, head toward -z, hips over the rig origin,
  //                the mattress top at y = 0.          sitUp  0 lying .. 0.2 stirring .. 1 sitting up in bed (legs along +z)
  //     startled*  strength 0..1.2 (let it decay) [t = tremble]
  //   Gaits (sneak, carryBag, flash): t = seconds, cadence fixed; pass k = speed / GAIT[pose] and the IK feet stay planted.
  //   The one-handed poses keep an `.arms` solver, so they layer on other poses: setPose('sneak', t, 1) then
  //   blendPose('flash', t, 1, 1, 'upper'); setPose('barLean', t, 1) then blendPose('sip', t, 1, 1, 'armR') (new masks
  //   'armR' / 'armL' = just that arm, re-solved from the current spine and head).
  //   HModels.CREW2 { nehorai, dolev } = { name: { he, en }, accent, css, face }; CREW2_KINDS; BAR; LOW; STOOL; GAIT; DICE_RELEASE.
  const CREW2_KINDS = ['nehorai', 'dolev', 'erez', 'idoDark']; // chapter 6 adds Erez Por (Gefen's childhood friend) and the other Ido (black suit, a scar, a gold ring)
  const CREW2 = {
    nehorai: { name: { he: 'נהוראי', en: 'Nehorai' }, accent: 0xff8a5c, css: '#ff8a5c', face: 0 },
    dolev: { name: { he: 'דולב', en: 'Dolev' }, accent: 0xb7e36a, css: '#b7e36a', face: 1 },
    erez: { name: { he: 'ארז', en: 'Erez' }, accent: 0xe0a15a, css: '#e0a15a', face: 2 },
    idoDark: { name: { he: 'עידו הידנה', en: 'Ido Hidna' }, accent: 0xc9a24a, css: '#c9a24a', face: 3 },
  };
  const BAR = { top: 1.08, edge: 0.15, stoolEdge: 0.28 }, LOW = { seat: 0.36, table: 0.46 }, STOOL = { seat: 0.76, rest: 0.26 };
  const GAIT = { sneak: 1.0, flash: 1.1, carryBag: 1.15 }, DICE_RELEASE = 0.58;
  const mixHex = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t).getHex();
  function crew2Outfit(kind, night, shoes) {
    let o;
    if (kind === 'nehorai') {
      const skin = 0xd3a280;
      o = { skin: skin, hair: 0x1a130e, hairStyle: 'c2buzz', brows: 0x1a130e, stubble: mixHex(skin, 0x1a130e, 0.52),
        top: 0x15161a, sleeve: 0x15161a, fore: 0x15161a, pants: 0xa0a2a6, thighLow: 0xa0a2a6, shin: 0xa0a2a6,
        shoes: 0xb89b7b, sole: 0x9b7b54, hoodie: true, hoodCol: 0x1b1c21, stringCol: 0xeeeeea, pocketCol: 0x101115, cuffCol: 0x0f1013,
        bigHood: true, joggers: 0x929498, feet: 'clog', sock: 0xf1f0eb, build: 1.07, height: 1.0 };
    } else if (kind === 'dolev') {
      const skin = 0xbd8860;
      o = { skin: skin, hair: 0x19110c, hairStyle: 'c2curls', brows: 0x120c08, tache: 0x1c130d,
        top: 0x141518, sleeve: 0x141518, fore: skin, pants: 0x8f8a66, thighLow: 0x8f8a66, shin: skin,
        shoes: 0x2a5fa8, sole: 0x2a5fa8, crewNeck: 0x1d1e23, pushed: true, chestLogo: 0x7cc8ee, shortsHem: true, cargo: 0x827d5a,
        watchR: 0x0d0d0f, feet: shoes === 'bare' ? 'bare' : 'flip', flipStrap: 0xe9e6dc, build: 0.97, height: 1.0 };
    } else if (kind === 'erez') { // chapter 6: short dark crop with faded sides and a short textured fringe, thick dark brows, a short dark beard and moustache; a plain washed charcoal tee (the colour of the HD scan), dark jeans, white trainers
      const skin = 0xcf9f7c;
      o = { skin: skin, hair: 0x17100b, hairStyle: 'c2crop', brows: 0x120c08, browThick: true, beard: 0x2c1e15, stache: 0x2c1e15, beardS: 1.034, beardFade: true, beardJaw: true,
        top: 0x45464a, sleeve: 0x45464a, fore: skin, pants: 0x1c2130, thighLow: 0x1c2130, shin: 0x1c2130,
        shoes: 0xe9e7e1, sole: 0xcfccc4, shortSleeve: true, tee: true, watch: 0x111113, build: 1.03, height: 1.0 };
    } else if (kind === 'idoDark') { // chapter 6: Ido's own face in a black suit: a scar down the left cheek, a gold ring
      o = crewOutfit('ido', false);
      Object.assign(o, { hair: 0x150f0a, brows: 0x150f0a, top: 0x0b0b0d, sleeve: 0x0b0b0d, fore: 0x0b0b0d, pants: 0x0b0b0d, thighLow: 0x0b0b0d, shin: 0x0b0b0d, shoes: 0x060607, sole: 0x18181a,
        shortSleeve: false, tee: false, emblem: null, emblemMark: null, watch: null, suit: 0xf1efe9, tie: 0x0a0a0c, scar: 0x9c5a4c, ring: 0xd9b44a, build: 1.0, height: 1.01 });
    } else o = crewOutfit(kind, false);
    if (night) { // the house job: dark everyday clothes, beanie, gaiter, gloves, trainers
      const N = { erez: [0x191a1e, 0x22252c], idoDark: [0x0b0b0d, 0x0b0b0d], nehorai: [0x17181c, 0x2b2d32], dolev: [0x141518, 0x38382e], yoav: [0x252b3a, 0x2a2c31], hadar: [0x29302c, 0x1b1c1e], ido: [0x2d3137, 0x1b2030] }[kind]; // [top, trousers]: dark, but everyday
      const hairUnder = o.hairStyle;
      Object.assign(o, { night: true, top: N[0], sleeve: N[0], fore: N[0], pants: N[1], thighLow: N[1], shin: N[1],
        shoes: 0x0e0e10, sole: 0x202023, hands: 0x0e0f11, beanie: kind === 'yoav' ? 0x1a1d26 : 0x16171b, gaiter: 0x1e2025, hairUnder: hairUnder, hairStyle: 'none',
        shirt: false, rolled: false, tee: false, shortSleeve: false, emblem: null, logo: null, belt: null, watch: null, socks: null,
        shortsHem: false, pushed: false, chestLogo: null, sock: null, stringCol: mixHex(N[0], 0xffffff, 0.12), pocketCol: mixHex(N[0], 0x000000, 0.18), hoodCol: mixHex(N[0], 0x000000, 0.1), cuffCol: mixHex(N[0], 0x000000, 0.22),
        cargo: kind === 'dolev' || kind === 'hadar' ? mixHex(N[1], 0x000000, 0.25) : null, joggers: kind === 'nehorai' ? 0x17191d : null,
        jacket: kind === 'yoav' ? 0x232834 : null, crewNeck: kind === 'ido' || kind === 'dolev' ? 0x202227 : null,
        feet: kind === 'dolev' && shoes !== 'shoes' ? (shoes === 'bare' ? 'bare' : 'flip') : null,
        tag: CREW2[kind] ? CREW2[kind].accent : CREW_ACCENT[kind] });
      if (o.feet) { o.shin = o.pants; }
    }
    o.crew = kind; o.accent = CREW2[kind] ? CREW2[kind].accent : CREW_ACCENT[kind]; o.fem = false;
    return o;
  }
  // the male torso of bodyParts, for laying details on the chest and back
  const C2_TR = [[1.0, 0.152, 0.095, 0.09], [1.12, 0.148, 0.1, 0.092], [1.28, 0.1845, 0.118, 0.104], [1.39, 0.205, 0.1, 0.092], [1.445, 0.1599, 0.07, 0.07], [1.485, 0.07, 0.05, 0.05]];
  function c2Tr(y) {
    for (let i = 1; i < C2_TR.length; i++) if (y <= C2_TR[i][0]) { const a = C2_TR[i - 1], b = C2_TR[i], t = (y - a[0]) / (b[0] - a[0]); return [y, lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; }
    return C2_TR[C2_TR.length - 1];
  }
  function c2ChestZ(x, y) { const r = c2Tr(y); return r[2] * (1 - 0.14 * Math.min(1, Math.abs(x) / (r[1] * 0.78))); }
  const azw = (a) => { a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); return (a > Math.PI ? Math.PI * 2 - a : a) / Math.PI; }; // 0 = front .. 1 = back of the head
  const headAt = (y, a, s) => headPoint(a || 0, Math.acos(clamp((y - 1.615) / (0.112 * (s || 1)), -1, 1)), s || 1);                    // the head surface at height y
  // a downward-facing band closing the gap between a head shell's lower edge (scale s0) and the head (scale s1)
  function headRim(edge, s0, s1, color, nA) {
    const pos = [], idx = []; nA = nA || 20;
    for (let j = 0; j <= nA; j++) { const a = j / nA * Math.PI * 2, p0 = headPoint(a, edge(a), s0), p1 = headPoint(a, edge(a) - 0.03, s1); pos.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]); }
    for (let j = 0; j < nA; j++) { const p = j * 2; idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) > 0) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } g.computeVertexNormals(); }
    return skinned(prep(g, color), BN.head);
  }
  const C2_BEANIE = (a) => Math.PI * (0.325 + 0.09 * smooth01(azw(a) / 0.36) + 0.13 * smooth01((azw(a) - 0.5) / 0.4));               // brow line -> over the ear tops -> low on the nape
  const C2_FADE = (a) => Math.PI * (0.265 + 0.235 * smooth01((azw(a) - 0.1) / 0.25) + 0.12 * smooth01((azw(a) - 0.5) / 0.35));     // hairline -> sideburns -> nape
  function c2Curl(out, p, r, color) { const g = new T.IcosahedronGeometry(r, 0); g.translate(p[0], p[1], p[2]); out.push(skinned(prep(g, color), BN.head)); }
  function c2Head(o, out) {
    const H = BN.head, st = o.hairStyle;
    if (st === 'c2buzz') { // a number-one buzz: dark on top, fading to skin over the temples and the nape, a straight hairline
      const e0 = (a) => Math.PI * (0.265 + 0.1 * smooth01(azw(a) / 0.3));
      out.push(headShell(0, Math.PI * 2, 24, 0.0, e0, 6, 1.022, mixHex(o.hair, o.skin, 0.1)));
      out.push(headShell(0, Math.PI * 2, 24, e0, (a) => lerp(e0(a), C2_FADE(a), 0.55), 2, 1.016, mixHex(o.hair, o.skin, 0.34)));
      out.push(headShell(0, Math.PI * 2, 24, (a) => lerp(e0(a), C2_FADE(a), 0.55), C2_FADE, 2, 1.011, mixHex(o.hair, o.skin, 0.58)));
    }
    if (st === 'c2curls') { // a loose mop of dark curls: full on top, tumbling onto the forehead, shorter over the ears and the nape
      out.push(headShell(0, Math.PI * 2, 20, 0.0, (a) => Math.PI * (0.3 + 0.2 * smooth01((azw(a) - 0.1) / 0.3) + 0.1 * smooth01((azw(a) - 0.55) / 0.35)), 5, 1.035, o.hair));
      const r = rng(4242), hi = mixHex(o.hair, 0x6a4a30, 0.22);
      for (let i = 0; i < 44; i++) {
        const a = r() * Math.PI * 2, el = Math.acos(1 - r() * 1.12), fw = Math.max(0, Math.cos(a));
        const dx = Math.sin(a) * Math.sin(el), dy = Math.cos(el), dz = Math.cos(a) * Math.sin(el);
        c2Curl(out, [dx * 0.099, 1.67 + dy * 0.068 + fw * 0.006 * Math.sin(el), dz * 0.112 - 0.002 + fw * 0.008], 0.021 + r() * 0.013, i % 4 ? o.hair : hi);
      }
      for (let i = 0; i < 16; i++) { // the back and the sides, down to the nape
        const a = Math.PI * (0.42 + 1.16 * (i + r() * 0.6) / 16), p = headPoint(a, Math.PI * (0.5 + 0.13 * r() * smooth01((azw(a) - 0.5) / 0.3)), 1.07);
        c2Curl(out, p, 0.02 + r() * 0.008, i % 3 ? o.hair : hi);
      }
      [-0.045, -0.012, 0.024, 0.052].forEach((x, i) => c2Curl(out, [x, 1.693 - Math.abs(x) * 0.12 + (i % 2) * 0.006, 0.098], 0.021, i % 2 ? hi : o.hair)); // the fringe
    }
    if (st === 'c2crop') { // a short crop: faded sides and nape, a thicker dark top, a short textured fringe falling onto the forehead
      const e0 = (a) => Math.PI * (0.25 + 0.11 * smooth01(azw(a) / 0.3));
      out.push(headShell(0, Math.PI * 2, 24, 0.0, e0, 6, 1.05, o.hair));
      out.push(headShell(0, Math.PI * 2, 24, e0, (a) => lerp(e0(a), C2_FADE(a), 0.5), 2, 1.022, mixHex(o.hair, o.skin, 0.22)));
      out.push(headShell(0, Math.PI * 2, 24, (a) => lerp(e0(a), C2_FADE(a), 0.5), C2_FADE, 2, 1.012, mixHex(o.hair, o.skin, 0.5)));
      out.push(headRim(e0, 1.05, 1.02, o.hair, 24));
      const r = rng(6161), hi = mixHex(o.hair, 0x4a3524, 0.3);
      for (let i = 0; i < 22; i++) { // the texture on top: low and small (a crop, not curls)
        const a = r() * Math.PI * 2, el = Math.acos(1 - r() * 0.34), dx = Math.sin(a) * Math.sin(el), dy = Math.cos(el), dz = Math.cos(a) * Math.sin(el);
        c2Curl(out, [dx * 0.094, 1.664 + dy * 0.057, dz * 0.104 + 0.003], 0.0085 + r() * 0.0035, i % 5 ? o.hair : hi);
      }
      [-0.058, -0.043, -0.028, -0.013, 0.002, 0.017, 0.032, 0.047, 0.06].forEach((x, i) => { // the short straight fringe: a jagged row of locks on the forehead
        const len = 0.017 + ((i * 7) % 5) * 0.0022, ax = Math.abs(x);
        out.push(skinned(xf(box(0, 0, 0, 0.0155, len, 0.011, i % 4 === 2 ? hi : o.hair), [x, 1.6965 - len / 2 - ax * ax * 3.2, 0.1035 - ax * ax * 7.5], [0.16, x * 5.2, 0]), H));
      });
    }
    if (o.browThick) [1, -1].forEach((sd) => out.push(skinned(xf(box(0, 0, 0, 0.041, 0.0165, 0.013, o.brows), [sd * 0.0385, 1.6535, 0.1005], [0, sd * 0.16, -sd * 0.07]), H))); // heavy straight brows
    if (o.stache) { // a short moustache over the lip, its ends running down into the beard
      const pz = headPoint(0, Math.acos(clamp((1.5795 - 1.615) / 0.112, -1, 1)), 1)[2];
      out.push(skinned(xf(box(0, 0, 0, 0.05, 0.0095, 0.012, o.stache), [0, 1.5795, pz + 0.003], [0, 0, 0]), H));
      [1, -1].forEach((sd) => out.push(skinned(xf(box(0, 0, 0, 0.011, 0.024, 0.011, o.stache), [sd * 0.0285, 1.566, pz - 0.0005], [0, sd * 0.3, sd * 0.2]), H)));
    }
    if (o.scar) { const m = headAt(1.6, 0.52, 1); out.push(skinned(xf(box(0, 0, 0, 0.0055, 0.062, 0.006, o.scar), [m[0], 1.602, m[2] + 0.0015], [0, 0.52, 0.22]), H)); } // down the left cheek, through the brow line
    if (o.stubble) { // a day's stubble along the jaw and chin, a faint moustache
      const A = Math.PI * 0.47;
      out.push(headShell(-A, A, 14, (a) => Math.PI * (0.705 - 0.2 * smooth01((Math.abs(a) / A - 0.3) / 0.65)), Math.PI * 0.95, 5, 1.012, o.stubble));
      const m = headAt(1.581, 0, 1); out.push(sbox(0, 1.581, m[2] + 0.0005, 0.048, 0.009, 0.006, mixHex(o.stubble, o.skin, 0.25), H));
    }
    if (o.tache) { // a thin dark moustache
      const m = headAt(1.58, 0, 1);
      [1, -1].forEach((sd) => out.push(skinned(xf(box(0, 0, 0, 0.027, 0.0075, 0.007, o.tache), [sd * 0.0138, 1.5795, m[2] - 0.0005], [0, sd * 0.3, -sd * 0.17]), H)));
    }
    if (o.beanie) { // a dark beanie pulled low, cuff folded up, whatever hair the member has showing under it
      const cuff = mixHex(o.beanie, 0xffffff, 0.035), e1 = (a) => C2_BEANIE(a) - Math.PI * 0.085;
      out.push(headShell(0, Math.PI * 2, 24, 0.0, e1, 6, 1.09, o.beanie));
      out.push(headShell(0, Math.PI * 2, 24, e1, C2_BEANIE, 2, 1.128, cuff));
      out.push(headRim(e1, 1.128, 1.085, cuff, 24), headRim(C2_BEANIE, 1.128, 1.0, mixHex(o.beanie, 0x000000, 0.3), 24));
      out.push(ball([0, 1.728, -0.028], 0.07, o.beanie, H, 1.05, 0.42, 1.1, 9, 4));
      if (o.tag) { const a = Math.PI * 0.3, p = headPoint(a, C2_BEANIE(a) - Math.PI * 0.04, 1.135); out.push(skinned(xf(box(0, 0, 0, 0.022, 0.02, 0.004, o.tag), p, [0, a, 0]), H)); }
      const hu = o.hairUnder, hair = o.hair, r = rng(977);
      if (hu === 'c2curls' || hu === 'curlyTop') for (let i = 0; i < 15; i++) { const a = Math.PI * (0.3 + 1.4 * (i + 0.5 * r()) / 15); c2Curl(out, headPoint(a, C2_BEANIE(a) + Math.PI * (0.035 + 0.03 * r()), 1.075), 0.019 + r() * 0.008, hair); }
      else if (hu === 'tousled') { [-0.05, -0.018, 0.016, 0.05].forEach((x, i) => out.push(ball([x, 1.676 - (i % 2) * 0.006, headAt(1.676, 0, 1)[2] - Math.abs(x) * 0.25 + 0.006], 0.022, hair, H, 1.1, 0.7, 0.6, 6, 4)));
        out.push(headShell(Math.PI * 0.3, Math.PI * 1.7, 14, C2_BEANIE, (a) => Math.max(C2_BEANIE(a), C2_FADE(a) + 0.04), 2, 1.025, hair)); }
      else out.push(headShell(Math.PI * 0.2, Math.PI * 1.8, 16, C2_BEANIE, (a) => Math.max(C2_BEANIE(a), C2_FADE(a)), 2, 1.012, mixHex(hair, o.skin, 0.45)));
    }
    if (o.gaiter) { const g = new T.TorusGeometry(0.064, 0.026, 6, 14); g.rotateX(Math.PI / 2); g.scale(1.05, 1.12, 1.0); g.translate(0, 1.466, -0.004); out.push(skinned(prep(g, o.gaiter), BN.spine)); } // the gaiter, down around the neck
  }
  function c2Foot(o, out, sd, SH) {
    const x = sd * (BIND.hipX - 0.01), kind = o.feet;
    if (kind === 'clog') { // suede clog over a white sock: cork footbed, closed round toe, open heel, a strap with a buckle
      const sock = o.sock, su = o.shoes;
      out.push(limb([x, 0.17, -0.011], [x, 0.072, -0.012], 0.046, 0.047, 8, sock, SH));
      out.push(ball([x, 0.078, -0.04], 0.047, sock, SH, 0.92, 0.95, 1.05, 7, 5));
      out.push(sbox(x, 0.064, -0.004, 0.082, 0.06, 0.1, sock, SH));
      out.push(sbox(x, 0.02, 0.055, 0.108, 0.026, 0.272, o.sole, SH), sbox(x, 0.0035, 0.055, 0.104, 0.007, 0.266, 0x2b2118, SH));
      out.push(skinned(hexa([[x - 0.053, 0.033, -0.004], [x + 0.053, 0.033, -0.004], [x + 0.046, 0.11, 0.002], [x - 0.046, 0.11, 0.002],
        [x - 0.05, 0.033, 0.15], [x + 0.05, 0.033, 0.15], [x + 0.04, 0.084, 0.14], [x - 0.04, 0.084, 0.14]], su, 'kb'), SH));
      out.push(ball([x, 0.055, 0.148], 0.05, su, SH, 1.0, 0.57, 0.86, 8, 5));
      out.push(sbox(x, 0.106, 0.034, 0.1, 0.012, 0.034, mixHex(su, 0x000000, 0.14), SH), sbox(x + sd * 0.048, 0.089, 0.034, 0.007, 0.022, 0.024, 0x8f8b80, SH));
      return;
    }
    const sk = o.skin, y0 = kind === 'flip' ? 0.012 : 0; // a bare foot: heel, instep sloping to the ball, five toes (the big one inside)
    out.push(ball([x, 0.088 + y0 * 0.5, -0.012], 0.044, sk, SH, 0.95, 1.0, 1.0, 7, 5), ball([x, 0.04 + y0, -0.045], 0.04, sk, SH, 0.95, 0.95, 1.1, 7, 5));
    out.push(skinned(hexa([[x - 0.034, y0, -0.06], [x + 0.034, y0, -0.06], [x + 0.03, 0.092 + y0, -0.04], [x - 0.03, 0.092 + y0, -0.04],
      [x - 0.048, y0, 0.125], [x + 0.048, y0, 0.125], [x + 0.042, 0.034 + y0, 0.125], [x - 0.042, 0.034 + y0, 0.125]], sk), SH));
    const tw = [0.026, 0.019, 0.018, 0.017, 0.015], tl = [0.046, 0.043, 0.038, 0.032, 0.026]; let acc = 0;
    for (let i = 0; i < 5; i++) { out.push(sbox(x - sd * 0.0475 + sd * (acc + tw[i] / 2), 0.012 + y0 - i * 0.001, 0.121 + tl[i] / 2, tw[i] - 0.0025, 0.024 - i * 0.002, tl[i], sk, SH)); acc += tw[i]; }
    if (kind === 'flip') { // rubber flip-flops: a slab and a Y strap from between the toes
      out.push(sbox(x, 0.006, 0.05, 0.104, 0.012, 0.278, o.sole, SH));
      const post = [x - sd * 0.0205, 0.016, 0.124];
      [1, -1].forEach((s) => { const mid = [x + s * 0.037, 0.078, 0.05], end = [x + s * 0.05, 0.014, -0.005];
        out.push(skinned(tube(post, mid, 0.0055, o.flipStrap, 5), SH), skinned(tube(mid, end, 0.0055, o.flipStrap, 5), SH)); });
    }
  }
  function c2Body(o, out) {
    const S = BN.spine, HP = BN.hips, hx = BIND.hipX;
    if (o.bigHood) { // the hood lies in a thick bunch on the shoulders; long drawstrings with knotted ends
      out.push(ball([0, 1.428, -0.086], 0.09, o.hoodCol, S, 1.28, 0.7, 0.75, 8, 5));
      [[1, 1.232], [-1, 1.212]].forEach((q) => {
        out.push(sbox(q[0] * 0.031, (1.288 + q[1]) / 2, c2ChestZ(0.03, 1.25) + 0.007, 0.007, 1.288 - q[1], 0.007, o.stringCol, S));
        out.push(sbox(q[0] * 0.031, q[1] - 0.009, c2ChestZ(0.03, q[1]) + 0.008, 0.011, 0.018, 0.01, o.stringCol, S));
      });
    }
    if (o.crewNeck) { // sweatshirt: ribbed crew neck, loose hem with a ribbed band
      const n = new T.TorusGeometry(0.062, 0.012, 5, 14); n.rotateX(Math.PI / 2); n.scale(1.02, 1, 0.9); n.translate(0, 1.477, -0.006); out.push(skinned(prep(n, o.crewNeck), S));
      out.push(trunk([[0.945, 0.166, 0.107, 0.103], [1.04, 0.16, 0.105, 0.099]], o.top, HP), trunk([[0.938, 0.1675, 0.1085, 0.1045], [0.972, 0.1668, 0.1082, 0.1042]], o.crewNeck, HP));
    }
    if (o.chestLogo) { const x = 0.066, y = 1.336, z = c2ChestZ(x, y) + 0.004; // a tiny light-blue mark on the left chest
      out.push(skinned(xf(box(0, 0, 0, 0.026, 0.0075, 0.004, o.chestLogo), [x, y, z], [0, 0.2, 0.38]), S), sbox(x + 0.014, y + 0.009, z - 0.001, 0.008, 0.008, 0.004, o.chestLogo, S)); }
    if (o.jacket) { // a zipped dark jacket: stand-up collar, zip, pocket welts, hem
      const band = new T.CylinderGeometry(0.068, 0.076, 0.05, 12, 1, true, Math.PI * 0.22, Math.PI * 1.56); band.translate(0, 1.462, -0.008); out.push(skinned(prep(band, o.jacket), S));
      [1.04, 1.12, 1.2, 1.28, 1.36].forEach((y) => out.push(sbox(0, y, c2ChestZ(0, y) + 0.004, 0.009, 0.084, 0.005, 0x3a3f4a, S)));
      [1, -1].forEach((sd) => out.push(skinned(xf(box(0, 0, 0, 0.012, 0.085, 0.006, o.jacket), [sd * 0.105, 1.11, c2ChestZ(0.105, 1.11) + 0.003], [0, 0, sd * 0.3]), S)));
      out.push(trunk([[0.95, 0.167, 0.108, 0.104], [1.04, 0.161, 0.106, 0.1]], o.top, HP), trunk([[0.943, 0.1685, 0.1095, 0.1055], [0.968, 0.168, 0.1092, 0.1052]], o.jacket, HP));
    }
    if (o.suit) { // a black suit over a white shirt: the shirt's V, a narrow tie, two lapels, a pocket square
      [1.4, 1.34, 1.28].forEach((y, i) => out.push(sbox(0, y, c2ChestZ(0, y) + 0.0035, 0.05 - i * 0.014, 0.064, 0.005, o.suit, S)));
      [1.39, 1.32, 1.25].forEach((y) => out.push(sbox(0, y, c2ChestZ(0, y) + 0.0065, 0.016, 0.075, 0.004, o.tie, S)));
      [1, -1].forEach((sd) => out.push(skinned(xf(box(0, 0, 0, 0.03, 0.19, 0.006, mixHex(o.top, 0xffffff, 0.06)), [sd * 0.046, 1.335, c2ChestZ(0.046, 1.335) + 0.005], [0, 0, sd * 0.21]), S)));
      out.push(sbox(0.075, 1.345, c2ChestZ(0.075, 1.345) + 0.004, 0.026, 0.008, 0.004, o.suit, S));
    }
    [1, -1].forEach((sd) => {
      const F = sd > 0 ? BN.fArmL : BN.fArmR, SH = sd > 0 ? BN.shinL : BN.shinR;
      const e0 = [sd * (BIND.shoulderX + 0.025), BIND.elbowY, -0.005], w0 = [sd * (BIND.shoulderX + 0.035), BIND.wristY, 0.01];
      if (o.ring && sd < 0) out.push(limb([w0[0], w0[1] - 0.062, w0[2] + 0.012], [w0[0], w0[1] - 0.074, w0[2] + 0.012], 0.0235, 0.0235, 8, o.ring, F, 0.6)); // a wide gold ring on the right hand
      if (o.pushed) out.push(limb(e0, L3(e0, w0, 0.6), 0.05, 0.0465, 7, o.sleeve, F, 0.95), limb(L3(e0, w0, 0.5), L3(e0, w0, 0.64), 0.049, 0.048, 7, o.crewNeck, F, 0.95)); // sleeves pushed up the forearm
      if (o.watchR && sd < 0) { // a chunky black sports watch on the right wrist
        out.push(limb([w0[0], w0[1] + 0.054, w0[2]], [w0[0], w0[1] + 0.02, w0[2]], 0.0405, 0.0395, 8, o.watchR, F, 0.92));
        out.push(skinned(cyl(0.024, 0.024, 0.016, 10, 'x', w0[0] - 0.043, w0[1] + 0.037, w0[2], 0x0f0f11), F), skinned(cyl(0.0155, 0.0155, 0.004, 10, 'x', w0[0] - 0.0525, w0[1] + 0.037, w0[2], 0x3c4852), F));
        out.push(sbox(w0[0] - 0.043, w0[1] + 0.037, w0[2] + 0.026, 0.012, 0.012, 0.008, 0x1d1f22, F));
      }
      if (o.joggers) { // fleece joggers: loose legs gathered into a ribbed ankle cuff
        const x = sd * (hx - 0.008);
        out.push(limb([sd * (hx - 0.005), 0.5, 0.01], [x, 0.3, -0.016], 0.0665, 0.063, 8, o.shin, SH), limb([x, 0.3, -0.016], [sd * (hx - 0.01), 0.132, -0.009], 0.063, 0.053, 8, o.shin, SH));
        out.push(limb([sd * (hx - 0.01), 0.14, -0.009], [sd * (hx - 0.01), 0.098, -0.008], 0.0505, 0.049, 8, o.joggers, SH));
      }
      if (o.night && !o.feet) out.push(limb([sd * (hx - 0.01), 0.12, -0.01], [sd * (hx - 0.01), 0.07, -0.006], 0.05, 0.052, 8, o.shoes, SH)); // trainers: a padded collar
      if (o.feet) c2Foot(o, out, sd, SH);
    });
  }
  // rigid extras of the night kit, modelled in rig space
  function c2MaskGeo(o) { // the gaiter pulled up: from under the eyes, over the nose and the ears, down the neck
    const top = (a) => Math.PI * (0.506 + 0.085 * smooth01((azw(a) - 0.22) / 0.5)), s = 1.105, parts = [];
    parts.push(headShell(0, Math.PI * 2, 24, top, Math.PI * 0.955, 7, s, o.gaiter));
    parts.push(headRim((a) => top(a) + 0.03, s, 1.0, mixHex(o.gaiter, 0x000000, 0.3), 24));
    parts.push(hexa([[-0.019, 1.572, 0.1], [0.019, 1.572, 0.1], [0.013, 1.62, 0.1], [-0.013, 1.62, 0.1], [-0.015, 1.575, 0.132], [0.015, 1.575, 0.132], [0.007, 1.612, 0.124], [-0.007, 1.612, 0.124]], o.gaiter, 'k'));
    parts.push(limb([0, 1.435, -0.005], [0, 1.535, 0.002], 0.064, 0.07, 10, o.gaiter, BN.head));
    return merge(parts);
  }
  function c2PackGeo(o) { // a small daypack; the body is modelled around the point where it meets the back so it can swell
    const dk = 0x1a1c21, dk2 = 0x25282e, sc = 0x3a3f48, body = [], st = [];
    body.push(box(0, -0.02, -0.058, 0.25, 0.3, 0.112, dk), cyl(0.056, 0.056, 0.25, 8, 'x', 0, 0.13, -0.058, dk));
    body.push(box(0, -0.075, -0.123, 0.19, 0.15, 0.024, dk2), box(0, 0.035, -0.1155, 0.2, 0.006, 0.004, 0x3c4048), box(0.086, 0.024, -0.119, 0.01, 0.024, 0.007, o.tag || 0x9aa0a8));
    body.push(box(0, 0.188, -0.03, 0.06, 0.012, 0.022, dk2), box(0, -0.17, -0.058, 0.252, 0.012, 0.114, 0x101114));
    [1, -1].forEach((sd) => { const x = sd * 0.118, cz = (y) => c2ChestZ(0.118, y) + 0.003;
      strapYZ(x, [[1.1, 0.07], [1.15, cz(1.15)], [1.26, cz(1.26)], [1.36, cz(1.36)], [1.432, 0.073], [1.47, 0.008], [1.455, -0.06], [1.39, -0.102]], 0.028, 0.006, sc).forEach((g) => st.push(g));
      st.push(box(x, 1.2, cz(1.2) + 0.006, 0.034, 0.024, 0.006, 0x8a8f98));
    });
    st.push(box(0, 1.305, c2ChestZ(0, 1.305) + 0.006, 0.22, 0.009, 0.005, sc), box(0, 1.305, c2ChestZ(0, 1.305) + 0.009, 0.024, 0.016, 0.006, 0x8a8f98));
    return { body: merge(body), straps: merge(st) };
  }
  // a flat strap through [y, z] points in a plane of constant x; thickness grows to the left of the path (y, z)
  function strapYZ(x, pts, w, th, color) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dy = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dy, dz) || 1, ny = -dz / l * th, nz = dy / l * th;
      out.push(hexa([[x - w / 2, a[0], a[1]], [x + w / 2, a[0], a[1]], [x + w / 2, b[0], b[1]], [x - w / 2, b[0], b[1]],
        [x - w / 2, a[0] + ny, a[1] + nz], [x + w / 2, a[0] + ny, a[1] + nz], [x + w / 2, b[0] + ny, b[1] + nz], [x - w / 2, b[0] + ny, b[1] + nz]], color));
    }
    return out;
  }
  function c2Mat(name, make) { // lazily built shared materials (rebuilt after every init())
    if (!MAT[name] || MAT[name].userData.gen !== GEN) { MAT[name] = make(); MAT[name].userData.gen = GEN; MAT[name].userData.lin = true; }
    return MAT[name];
  }
  const c2Cloth = () => c2Mat('c2cloth', () => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, envMap: ENV, envMapIntensity: 0.25 }));
  function crew2Person(kind, opts) {
    const c2 = CREW2_KINDS.indexOf(kind) >= 0, night = opts.outfit === 'night' || (c2 && opts.masked === true);
    const sh = kind !== 'dolev' ? '' : ['bare', 'flip', 'shoes'].indexOf(opts.shoes) >= 0 ? opts.shoes : night ? 'shoes' : 'flip';
    const key = 'c2_' + kind + (night ? '_night' : '_plain') + sh;
    if (!GEO[key]) {
      const oo = crew2Outfit(kind, night, sh), parts = [];
      headParts(oo, parts); bodyParts(oo, parts); c2Head(oo, parts); c2Body(oo, parts);
      const gg = merge(parts); gg.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.25);
      GEO[key] = { o: oo, geo: gg };
      if (night) { GEO[key].mask = c2MaskGeo(oo); GEO[key].pack = c2PackGeo(oo); }
    }
    const def = GEO[key], o = def.o, bones = buildBones();
    const mesh = new T.SkinnedMesh(def.geo, MAT.person);
    mesh.name = 'person-' + kind; mesh.castShadow = false;
    mesh.add(bones[0]);
    mesh.scale.set(o.build * o.height, o.height, o.build * o.height);
    mesh.updateMatrixWorld(true);
    mesh.bind(new T.Skeleton(bones));
    const group = new T.Group(); group.name = 'person-' + kind; group.add(mesh);
    const shadow = blobShadow(0.75, 0.75, 0.7); group.add(shadow);
    const rig = { kind: kind, group: group, mesh: mesh, bones: bones, height: 1.8 * o.height, outfit: o, shadow: shadow, bag: null, laptop: null, seatHeight: SEAT_SURF * o.height, pose: 'idle',
      crew: kind, masked: false, night: night, accent: o.accent, steer: 0, aimPitch: 0 };
    const bag = duffel(), holder = new T.Object3D(); holder.position.set(-0.008, -0.33, 0.01); holder.add(bag); holder.visible = false;
    bones[BN.fArmR].add(holder); rig.bag = holder; rig.bagMesh = bag;
    if (night) {
      const mask = new T.Mesh(def.mask, c2Cloth()); mask.name = 'gaiter'; mask.position.set(0, -BIND.head, 0); bones[BN.head].add(mask); rig.mask = mask;
      const pack = new T.Object3D(); pack.name = 'backpack'; pack.position.set(0, 1.24 - BIND.spine, -0.107);
      const body = new T.Mesh(def.pack.body, c2Cloth()), straps = new T.Mesh(def.pack.straps, c2Cloth()); straps.position.set(0, -1.24, 0.107);
      pack.add(body, straps); bones[BN.spine].add(pack); rig.backpack = pack;
      rig.setMask = (on) => { rig.masked = !!on; mask.visible = !!on; return rig; };
      rig.setLoad = (k) => { k = clamp(k || 0, 0, 1); body.scale.set(1 + 0.05 * k, 1 + 0.03 * k, 1 + 0.75 * k); body.position.y = -0.012 * k; rig.load = k; return rig; };
      rig.setMask(opts.masked === true); rig.setLoad(0);
    }
    rig.blendPose = (name, t, k, w, mask) => blendPose(rig, name, t, k, w, mask);
    rig.dispose = () => { if (mesh.skeleton) mesh.skeleton.dispose(); };
    c2Lazy(rig);
    rig.setPose = (name, t, k) => { applyPose(rig, name || 'idle', t || 0, k === undefined ? 1 : k); return rig; };
    rig.setPose('idle', 0, 1);
    return rig;
  }

  // ---- hand props and anchors: grown by the rig the first time they are read (so untouched rigs stay exactly as they were)
  const C2_PROPS = ['glass', 'cig', 'torch'];
  function c2PropGeo() {
    if (GEO.c2glass) return;
    const wall = new T.CylinderGeometry(0.0275, 0.0205, 0.072, 12, 1, true), base = new T.CylinderGeometry(0.0205, 0.0195, 0.014, 12); base.translate(0, -0.03, 0);
    const inner = new T.CylinderGeometry(0.0205, 0.0255, 0.058, 12, 1, true); inner.scale(-1, 1, 1); inner.translate(0, 0.007, 0); // the inside of the wall
    GEO.c2glass = merge([prep(wall, 0xffffff), prep(base, 0xffffff), flip(prep(inner, 0xffffff))]);
    const liq = new T.CylinderGeometry(0.0242, 0.0205, 0.043, 12); liq.translate(0, -0.0015, 0); GEO.c2liquid = prep(liq);
    GEO.c2cig = merge([cyl(0.0056, 0.0056, 0.06, 7, 'y', 0, 0.034, 0, 0xf3f0e7), cyl(0.0057, 0.0057, 0.026, 7, 'y', 0, -0.009, 0, 0xc98f4e), cyl(0.0056, 0.0056, 0.004, 7, 'y', 0, 0.062, 0, 0x4a4541)]);
    const em = new T.CylinderGeometry(0.0062, 0.0058, 0.008, 7); GEO.c2ember = prep(em);
    GEO.c2torch = merge([cyl(0.0165, 0.0165, 0.13, 10, 'y', 0, -0.005, 0, 0x1b1d22), cyl(0.027, 0.0175, 0.036, 10, 'y', 0, 0.078, 0, 0x24272d), cyl(0.0275, 0.0275, 0.012, 10, 'y', 0, 0.102, 0, 0x16181c),
      cyl(0.0172, 0.0172, 0.012, 10, 'y', 0, -0.066, 0, 0x101114), box(0.0165, 0.02, 0, 0.006, 0.02, 0.012, 0x7d2a22)]);
    const lens = new T.CylinderGeometry(0.0235, 0.0235, 0.003, 12); lens.translate(0, 0.1085, 0); GEO.c2lens = prep(lens);
  }
  function c2Prop(rig, name) {
    c2PropGeo();
    const g = new T.Group(), u = g.userData; g.name = 'prop-' + name; g.visible = false;
    u.dir = new T.Vector3(0, 1, 0); u.rest = new T.Vector3(0, 1, 0); u.fresh = false;
    if (name === 'glass') {
      const liq = new T.Mesh(GEO.c2liquid, c2Mat('c2liquid', () => new T.MeshStandardMaterial({ color: C(0xd08a24), emissive: C(0x5a3206), roughness: 0.25, metalness: 0, envMap: ENV, envMapIntensity: 0.6, transparent: true, opacity: 0.9 })));
      const gl = new T.Mesh(GEO.c2glass, c2Mat('c2glass', () => new T.MeshStandardMaterial({ color: C(0xdcecf2), roughness: 0.06, metalness: 0, envMap: ENV, envMapIntensity: 1.3, transparent: true, opacity: 0.34, depthWrite: false })));
      gl.renderOrder = 2; g.add(liq, gl); g.liquid = liq; u.px = 0.036; u.py = -0.3; u.pz = 0.004;
    } else if (name === 'cig') {
      const em = new T.Mesh(GEO.c2ember, c2Mat('c2ember', () => { const m = new T.MeshBasicMaterial({ color: C(0xff5a14) }); m.color.multiplyScalar(2.6); return m; })); em.position.y = 0.066;
      g.add(new T.Mesh(GEO.c2cig, c2Cloth()), em); g.ember = em; u.rest.set(0, 0.35, 0.94).normalize(); u.px = 0.012; u.py = -0.345; u.pz = 0.02;
    } else {
      const lens = new T.Mesh(GEO.c2lens, c2Mat('c2lens', () => { const m = new T.MeshBasicMaterial({ color: C(0xfff0cc) }); m.color.multiplyScalar(2.2); return m; }));
      const a = new T.Object3D(); a.name = 'flashAnchor'; a.position.set(0, 0.112, 0); a.rotation.x = -Math.PI / 2; // +z of the anchor = the beam
      g.add(new T.Mesh(GEO.c2torch, c2Mat('c2metal', () => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: ENV ? 0.6 : 0.25, envMap: ENV, envMapIntensity: 0.7 }))), lens, a);
      g.lens = lens; u.anchor = a; u.rest.set(0, -0.1, 0.995).normalize(); u.px = 0.0; u.py = -0.3; u.pz = 0.0;
    }
    rig.bones[BN.fArmR].add(g);
    (rig._c2 || (rig._c2 = {}))[name] = g;
    c2Post(rig);
    return g;
  }
  function c2Lazy(rig) {
    const def = (name, make) => Object.defineProperty(rig, name, { configurable: true, enumerable: false,
      get: () => { const v = make(); Object.defineProperty(rig, name, { value: v, writable: true, configurable: true, enumerable: false }); return v; },
      set: (v) => { Object.defineProperty(rig, name, { value: v, writable: true, configurable: true, enumerable: true }); } });
    const anchor = (bone, x, y, z) => { const a = new T.Object3D(); a.position.set(x, y, z); rig.bones[bone].add(a); return a; };
    C2_PROPS.forEach((n) => def(n, () => c2Prop(rig, n)));
    def('flashAnchor', () => rig.torch.userData.anchor);
    def('handR', () => anchor(BN.fArmR, 0, -0.292, 0)); def('handL', () => anchor(BN.fArmL, 0, -0.292, 0));
    def('mouthAnchor', () => anchor(BN.head, 0, 0.095, 0.115));
  }
  const C2V = {};
  function cv() {
    if (!C2V.q) { C2V.q = new T.Quaternion(); C2V.up = new T.Vector3(0, 1, 0); C2V.v0 = new T.Vector3(); C2V.v1 = new T.Vector3(); C2V.v2 = new T.Vector3(); C2V.v3 = new T.Vector3(); C2V.m = new T.Matrix4(); }
    return C2V;
  }
  // the orientation of a forearm in rig space for the current pose
  function fArmQ(B, sd, out) {
    return out.copy(B[BN.root].quaternion).multiply(B[BN.hips].quaternion).multiply(B[BN.spine].quaternion).multiply(B[sd > 0 ? BN.uArmL : BN.uArmR].quaternion).multiply(B[sd > 0 ? BN.fArmL : BN.fArmR].quaternion);
  }
  // a pose says where a prop's axis points (rig space); props nobody steers fall back to their rest direction
  function propDir(rig, name, x, y, z) { const p = rig._c2 && rig._c2[name]; if (p) { p.userData.dir.set(x, y, z).normalize(); p.userData.fresh = true; } }
  function c2Begin(rig) { const c = rig._c2; for (let i = 0; i < 3; i++) { const p = c[C2_PROPS[i]]; if (p) p.userData.fresh = false; } }
  function c2Post(rig) {
    const c = rig._c2, B = rig.bones, sd = rig.lefty ? 1 : -1, V = cv();
    for (let i = 0; i < 3; i++) {
      const p = c[C2_PROPS[i]]; if (!p || !p.visible) continue;
      const u = p.userData, bone = B[sd > 0 ? BN.fArmL : BN.fArmR];
      if (p.parent !== bone) bone.add(p);
      p.position.set(-sd * u.px, u.py, u.pz);
      fArmQ(B, sd, V.q).invert();
      p.quaternion.setFromUnitVectors(V.up, u.fresh ? u.dir : u.rest).premultiply(V.q);
    }
  }

  // ---- mission-2 poses (every rig). They live in the POSE4 table, so applyPose dispatches them and blendPose re-solves
  // their `.arms`; HModels.POSES lists them after the chapter-4 names.
  const C2_POSE_NAMES = [];
  function c2Def(name, fn, arms) { POSE4[name] = fn; fn.c2 = true; if (arms) fn.arms = arms; C2_POSE_NAMES.push(name); }
  const c2Side = (rig) => (rig.lefty ? 1 : -1);                                   // the prop hand (-1 = right)
  const c2Win = (x, a, b) => smooth01((x - a) / (b - a));                        // 0 before a .. 1 after b
  const c2Bump = (x, a, b, c, d) => c2Win(x, a, b) * (1 - c2Win(x, c, d));       // up over a..b, down over c..d
  const c2Ph = (t, period) => (((t % period) + period) % period) / period;
  // a point given in bone i's frame -> rig space (pre-scale) for the current pose
  function c2Pt(B, i, x, y, z, out) {
    out.set(x, y, z); let b = B[i];
    while (b && b.isBone) { b.updateMatrix(); out.applyMatrix4(b.matrix); b = b.parent; }
    return out;
  }
  // the hand centre in front of the lips (head frame): fwd = ahead of the lips, down = below them, side = toward the hand's side
  const c2Mouth = (B, sd, fwd, down, side, out) => c2Pt(B, BN.head, sd * side, 0.095 - down, 0.105 + fwd, out);
  const c2Arm = (B, sd, p, px, py, pz) => armIK(B, sd, p.x, p.y, p.z, sd * px, py, pz);
  function c2Rest(B, sd, out, lift) { return out.set(sd * 0.25, 0.87 + (lift || 0), 0.04); }
  // where a hand works on a surface (glass down, dice, the board): rig.surfY / rig.surfZ, else per seat
  function c2Surf(rig, sd, out) {
    const b = rig.base, y = rig.surfY !== undefined ? rig.surfY : b === 'sitLow' ? LOW.table : BAR.top;
    const z = rig.surfZ !== undefined ? rig.surfZ : b === 'sitLow' ? 0.6 : b === 'stool' ? BAR.stoolEdge + 0.14 : BAR.edge + 0.17;
    return out.set(sd * 0.11, y + 0.045, z);
  }
  // ---- seats and stances (also the bases the one-handed poses stand or sit on: rig.base)
  function c2SitLow(rig, B, t, k, breath) { // sunk into a low couch, hips over the origin, feet on the floor ahead
    const R = (i) => B[i].rotation, V = cv(), sy = rig.seatY !== undefined ? rig.seatY : LOW.seat;
    const a = clamp(k, 0, 1.3), f = smooth01(a), over = clamp((a - 1) / 0.3, 0, 1);
    const hy = sy + 0.075 + 0.015 * f, hz = 0.06 * (1 - f) - 0.03 * over;
    B[BN.hips].position.set(0, hy, hz);
    legIK(B, 1, hy - 0.02, 0, 0.46 - hz, 0.2 - 0.05 * f); legIK(B, -1, hy - 0.02, 0, 0.47 - hz, -0.17 + 0.04 * f);
    R(BN.spine).x = lerp(-0.34, 0.5, f) + 0.24 * over + 0.012 * breath;
    R(BN.head).x = 0.14 - 0.55 * R(BN.spine).x + 0.04 * Math.sin(t * 0.43); R(BN.head).y = 0.12 * Math.sin(t * 0.29);
    for (let sd = -1; sd <= 1; sd += 2) { // hands on the thighs .. forearms on the knees .. at the table edge
      const kn = c2Pt(B, sd > 0 ? BN.shinL : BN.shinR, 0, 0, 0, V.v0), hp = c2Pt(B, sd > 0 ? BN.thighL : BN.thighR, 0, 0, 0, V.v1);
      V.v2.lerpVectors(hp, kn, 0.62).add(V.v3.set(-sd * 0.01, 0.1, 0.02));
      V.v3.copy(kn).add(V.v1.set(-sd * 0.1, 0.02, 0.17)); V.v2.lerp(V.v3, f);
      if (over > 0) V.v2.lerp(V.v3.set(sd * 0.16, LOW.table + 0.06, 0.55), over);
      armIK(B, sd, V.v2.x, V.v2.y, V.v2.z, sd * lerp(0.7, 0.25, f), -1, lerp(-0.4, 0.5, f));
    }
    return hy;
  }
  function c2Stool(rig, B, t, k, breath) { // on a bar stool (seat under the origin), feet on the rest, counter ahead
    const R = (i) => B[i].rotation, V = cv(), sy = rig.seatY !== undefined ? rig.seatY : STOOL.seat, f = smooth01(clamp(k, 0, 1));
    const hy = sy + 0.09, top = rig.surfY !== undefined ? rig.surfY : BAR.top;
    B[BN.hips].position.set(0, hy, 0);
    legIK(B, 1, hy - 0.02, STOOL.rest + 0.01, 0.3, 0.12); legIK(B, -1, hy - 0.02, STOOL.rest + 0.05, 0.24, -0.09);
    R(BN.spine).x = lerp(0.03, 0.3, f) + 0.012 * breath; R(BN.head).x = lerp(0.05, -0.16, f) + 0.03 * Math.sin(t * 0.5); R(BN.head).y = 0.14 * Math.sin(t * 0.27);
    for (let sd = -1; sd <= 1; sd += 2) {
      V.v2.set(sd * 0.13, hy + 0.05, 0.3).lerp(V.v3.set(sd * 0.07, top + 0.05, BAR.stoolEdge + 0.19), f);
      armIK(B, sd, V.v2.x, V.v2.y, V.v2.z, sd * lerp(0.6, 0.5, f), -1, lerp(-0.3, -0.6, f));
    }
  }
  function c2Base(rig, B, t, breath) { // 0 standing, 1 on the couch, 2 on a stool
    const R = (i) => B[i].rotation;
    if (rig.base === 'sitLow') { c2SitLow(rig, B, t, 0.62, breath); return 1; }
    if (rig.base === 'stool') { c2Stool(rig, B, t, 0.25, breath); return 2; }
    R(BN.hips).z = 0.03 + 0.012 * Math.sin(t * 0.31); R(BN.thighR).z = -0.01; R(BN.thighL).set(-0.06, 0.1, -0.06); R(BN.shinL).x = 0.13;
    R(BN.spine).x = 0.025 + 0.012 * breath; R(BN.spine).z = -0.035; R(BN.head).y = 0.1 * Math.sin(t * 0.37); R(BN.head).x = 0.03 * Math.sin(t * 0.5);
    return 0;
  }
  // a leg cycle on IK feet: ph = phase, A = half stride, lift, the hip joint height; spread = feet apart (thigh roll)
  function c2Feet(B, ph, A, lift, hy, spread) {
    for (let sd = -1; sd <= 1; sd += 2) {
      const p = ph + (sd > 0 ? 0 : Math.PI), s = Math.sin(p), c = Math.cos(p);
      legIK(B, sd, hy, lift * Math.max(0, c) * (0.6 + 0.4 * Math.max(0, s + 0.3)), A * s, sd * spread);
    }
  }
  c2Def('sitLow', (rig, B, t, k, breath) => { c2SitLow(rig, B, t, k, breath); });
  c2Def('stool', (rig, B, t, k, breath) => { c2Stool(rig, B, t, k, breath); });
  // shot: lift 0.04-0.3, tip back 0.3-0.6, slam at 0.75, shudder
  c2Def('shot', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, p = clamp(k, 0, 1);
    c2Base(rig, B, t, breath);
    const tip = c2Bump(p, 0.28, 0.44, 0.58, 0.68), sh = p > 0.75 ? Math.exp(-(p - 0.75) * 10) * c2Win(p, 0.75, 0.78) : 0;
    R(BN.head).x += -0.6 * tip; R(BN.spine).x += -0.12 * tip + 0.1 * c2Bump(p, 0.66, 0.75, 0.8, 0.95);
    R(BN.head).y += 0.3 * sh * Math.sin(t * 36); R(BN.spine).z += 0.05 * sh * Math.sin(t * 29); R(BN.head).z = 0.1 * sh * Math.sin(t * 23);
    POSE4.shot.arms(rig, B, t, k);
  }, (rig, B, t, k) => {
    const V = cv(), sd = c2Side(rig), p = clamp(k, 0, 1), dn = c2Surf(rig, sd, V.v0), m = c2Mouth(B, sd, 0.075, 0.05, 0.015, V.v1);
    const up = c2Win(p, 0.04, 0.3) * (1 - c2Win(p, 0.64, 0.75)), slam = c2Bump(p, 0.64, 0.7, 0.75, 0.78);
    V.v2.lerpVectors(dn, m, up); V.v2.y += 0.06 * slam - 0.01 * c2Bump(p, 0.74, 0.75, 0.76, 0.8);
    c2Arm(B, sd, V.v2, 0.6, -1, -0.25);
    const tilt = 2.1 * c2Bump(p, 0.3, 0.5, 0.58, 0.68);
    propDir(rig, 'glass', 0, Math.cos(tilt), -Math.sin(tilt));
    rig.sipping = tilt / 2.1;
  });
  // sip: the glass at chest height, a sip every 5.6 s (k = how much)
  c2Def('sip', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, c = c2Ph(t, 5.6), s = c2Bump(c, 0.08, 0.2, 0.32, 0.42) * clamp(k, 0, 1);
    c2Base(rig, B, t, breath); R(BN.head).x += -0.22 * s;
    POSE4.sip.arms(rig, B, t, k);
  }, (rig, B, t, k) => {
    const V = cv(), sd = c2Side(rig), c = c2Ph(t, 5.6), w = clamp(k, 0, 1), s = c2Bump(c, 0.05, 0.18, 0.34, 0.46) * w;
    const sp = c2Pt(B, BN.spine, sd * 0.1, 0.07, 0.25, V.v0), m = c2Mouth(B, sd, 0.07, 0.04, 0.015, V.v1);
    c2Arm(B, sd, V.v2.lerpVectors(sp, m, s), 0.7, -1, -0.2);
    const tilt = 0.95 * c2Bump(c, 0.14, 0.2, 0.3, 0.36) * w;
    propDir(rig, 'glass', 0, Math.cos(tilt), -Math.sin(tilt)); rig.sipping = tilt / 0.95;
  });
  // smoke: 6.5 s cycle: the hand comes up 0.04-0.16, drag 0.16-0.3, down by 0.42, exhale 0.42-0.78 (k = how big)
  c2Def('smoke', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, c = c2Ph(t, 6.5), ex = c2Bump(c, 0.42, 0.5, 0.7, 0.8);
    const seat = c2Base(rig, B, t, breath);
    R(BN.head).x += -0.24 * ex * clamp(k, 0.3, 1) + 0.05 * c2Bump(c, 0.12, 0.18, 0.28, 0.34); R(BN.head).y += 0.15 * ex;
    R(BN.spine).x += -0.02 * c2Bump(c, 0.16, 0.2, 0.26, 0.3);
    if (!seat) { // the other arm across the belly, propping the smoking elbow
      const sd = c2Side(rig), V = cv(); c2Pt(B, BN.spine, sd * 0.07, 0.03, 0.16, V.v2); c2Arm(B, -sd, V.v2, 0.5, -1, 0.3);
    }
    POSE4.smoke.arms(rig, B, t, k);
  }, (rig, B, t, k) => {
    const V = cv(), sd = c2Side(rig), c = c2Ph(t, 6.5), up = c2Bump(c, 0.04, 0.16, 0.3, 0.42), dr = c2Bump(c, 0.16, 0.19, 0.27, 0.3);
    const rest = rig.base === 'sitLow' ? c2Pt(B, sd > 0 ? BN.shinL : BN.shinR, -sd * 0.04, 0.06, 0.12, V.v0) : c2Pt(B, BN.spine, sd * 0.11, 0.2, 0.2, V.v0);
    const m = c2Mouth(B, sd, 0.05, 0.03, 0.03, V.v1);
    c2Arm(B, sd, V.v2.lerpVectors(rest, m, up), 0.5, -1, -0.15);
    V.v3.set(sd * lerp(0.2, 0.35, up), lerp(0.55, -0.35, up), 1); propDir(rig, 'cig', V.v3.x, V.v3.y, V.v3.z);
    rig.drag = dr; rig.puff = c2Bump(c, 0.42, 0.47, 0.68, 0.78) * clamp(k, 0, 1);
    const em = rig._c2 && rig._c2.cig; if (em && em.ember) em.ember.scale.setScalar(1 + 0.45 * dr);
  });
  // hookah: seated, 9 s cycle: a long draw 0.12-0.4 (hose hand at the lips), the cloud 0.5-0.8
  c2Def('hookah', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, c = c2Ph(t, 9), cl = c2Bump(c, 0.48, 0.56, 0.72, 0.82);
    c2SitLow(rig, B, t, 0.25, breath);
    R(BN.head).x += -0.3 * cl * clamp(k, 0.3, 1) + 0.06 * c2Bump(c, 0.12, 0.18, 0.36, 0.42); R(BN.spine).x += -0.06 * cl;
    POSE4.hookah.arms(rig, B, t, k);
  }, (rig, B, t, k) => {
    const V = cv(), sd = c2Side(rig), c = c2Ph(t, 9), up = c2Bump(c, 0.04, 0.13, 0.4, 0.5);
    const rest = c2Pt(B, sd > 0 ? BN.shinL : BN.shinR, -sd * 0.03, 0.1, 0.1, V.v0), m = c2Mouth(B, sd, 0.04, 0.02, 0.02, V.v1);
    c2Arm(B, sd, V.v2.lerpVectors(rest, m, up), 0.6, -1, -0.1);
    rig.drag = c2Bump(c, 0.12, 0.16, 0.36, 0.4); rig.puff = c2Bump(c, 0.48, 0.54, 0.72, 0.82) * clamp(k, 0, 1);
  });
  // dice: seated throw: rattle 0.1-0.46, throw 0.46-0.6 (let go at DICE_RELEASE), back by 1
  c2Def('dice', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, p = clamp(k, 0, 1);
    c2SitLow(rig, B, t, 1 + 0.15 * c2Bump(p, 0.4, 0.55, 0.7, 0.95), breath);
    R(BN.head).x += 0.22 * c2Win(p, 0.45, 0.6) * (1 - c2Win(p, 0.85, 1)); R(BN.spine).y = -c2Side(rig) * 0.08 * c2Bump(p, 0.1, 0.3, 0.5, 0.62);
    POSE4.dice.arms(rig, B, t, k);
  }, (rig, B, t, k) => {
    const V = cv(), sd = c2Side(rig), p = clamp(k, 0, 1), rt = c2Bump(p, 0.08, 0.14, 0.42, 0.46);
    c2Pt(B, sd > 0 ? BN.shinL : BN.shinR, -sd * 0.09, 0.02, 0.17, V.v0);                   // forearm on the knee
    V.v1.set(sd * 0.12, LOW.table + 0.17 + 0.035 * Math.sin(t * 31) * rt, 0.44 + 0.02 * Math.sin(t * 27) * rt); // cupped, shaking
    const rc = rig.reach; V.v3.set(rc ? rc.x : -sd * 0.02, (rc ? rc.y : LOW.table) + 0.07, rc ? rc.z : 0.66); // the throw over the board
    V.v2.copy(V.v0).lerp(V.v1, c2Win(p, 0.04, 0.16)).lerp(V.v3, c2Win(p, 0.46, DICE_RELEASE)).lerp(V.v0, c2Win(p, 0.7, 1));
    c2Arm(B, sd, V.v2, 0.4, -1, -0.1);
  });
  // board: seated, reach for a checker (0.3), carry it 0.16 m along +x (0.7), back
  c2Def('board', (rig, B, t, k, breath) => {
    const p = clamp(k, 0, 1); c2SitLow(rig, B, t, 1 + 0.2 * c2Bump(p, 0.05, 0.25, 0.75, 0.95), breath);
    B[BN.head].rotation.x += 0.2 * c2Bump(p, 0.05, 0.2, 0.8, 1);
    POSE4.board.arms(rig, B, t, k);
  }, (rig, B, t, k) => {
    const V = cv(), sd = c2Side(rig), p = clamp(k, 0, 1), rc = rig.reach;
    c2Pt(B, sd > 0 ? BN.shinL : BN.shinR, -sd * 0.09, 0.02, 0.17, V.v0);
    V.v1.set(rc ? rc.x : sd * 0.05, (rc ? rc.y : LOW.table) + 0.035, rc ? rc.z : 0.62);
    const mv = c2Win(p, 0.32, 0.68); V.v1.x += 0.16 * mv; V.v1.y += 0.05 * Math.sin(Math.PI * mv);
    c2Arm(B, sd, V.v2.lerpVectors(V.v0, V.v1, c2Bump(p, 0.02, 0.28, 0.72, 0.98)), 0.4, -1, 0);
  });
  // barLean: k = variant. 1 facing the bar, forearms on it; 2 side-on, left elbow on it; 3 back to the bar, elbows hooked on it
  c2Def('barLean', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, V = cv(), v = Math.round(clamp(k, 1, 3)), top = rig.surfY !== undefined ? rig.surfY : BAR.top;
    if (v === 1) {
      B[BN.hips].position.set(0, BIND.hips - 0.025, -0.05);
      legIK(B, -1, BIND.hips - 0.045, 0, 0.03, -0.04); legIK(B, 1, BIND.hips - 0.045, 0.19, 0.17, 0.08); // left foot on the rail
      R(BN.spine).x = 0.4 + 0.012 * breath; R(BN.head).x = -0.28 + 0.04 * Math.sin(t * 0.4); R(BN.head).y = 0.25 * Math.sin(t * 0.21);
      for (let sd = -1; sd <= 1; sd += 2) { V.v2.set(sd * 0.05 + 0.01 * Math.sin(t * 0.7), top + 0.045, BAR.edge + 0.27); c2Arm(B, sd, V.v2, 0.6, -0.8, -0.5); }
    } else if (v === 2) {
      B[BN.hips].position.set(0.035, BIND.hips - 0.02, 0); R(BN.hips).z = -0.05;
      legIK(B, 1, BIND.hips - 0.04, 0, -0.02, -0.02); R(BN.thighR).set(-0.12, -0.25, 0.2); R(BN.shinR).x = 0.12;      // right leg crossed over
      R(BN.spine).z = -0.12; R(BN.spine).x = 0.03 + 0.012 * breath; R(BN.spine).y = -0.12; R(BN.head).set(0.04 * Math.sin(t * 0.5), 0.3 * Math.sin(t * 0.19) - 0.1, 0.08);
      c2Arm(B, 1, V.v2.set(0.24, top + 0.045, 0.24), 0.7, -1, -0.6);
      c2Arm(B, -1, c2Pt(B, BN.hips, -0.13, 0.08, 0.06, V.v2), 0.6, 0.1, -0.6); // right hand on the hip
    } else {
      R(BN.root).x = -0.11; B[BN.root].position.z = -0.1;
      legIK(B, 1, BIND.hips - 0.02, 0, 0.03, 0.06); legIK(B, -1, BIND.hips - 0.02, 0, 0.1, -0.05); R(BN.shinR).x += 0.06;
      R(BN.spine).x = 0.02 + 0.012 * breath; R(BN.head).x = 0.16; R(BN.head).y = 0.4 * Math.sin(t * 0.17);
      for (let sd = -1; sd <= 1; sd += 2) { V.v2.set(sd * 0.44, top + 0.06, -0.16); c2Arm(B, sd, V.v2, 0.25, -0.3, -1); }
    }
  });
  // talk: 0 listening (small nods) .. 1 gesturing .. 1.3 worked up
  c2Def('talk', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, a = clamp(k, 0, 1.3), V = cv();
    const seat = c2Base(rig, B, t, breath);
    R(BN.head).x += 0.07 * Math.max(0, Math.sin(t * 2.1)) * (1 - Math.min(1, a)) + 0.05 * Math.sin(t * 3.3) * a; R(BN.head).y += 0.12 * Math.sin(t * 1.1) * a;
    R(BN.spine).y += 0.08 * Math.sin(t * 1.3) * a; R(BN.spine).x += 0.05 * a;
    for (let sd = -1; sd <= 1; sd += 2) {
      const ph = t * (sd < 0 ? 2.3 : 1.7) + (sd < 0 ? 0 : 2), g = a * (sd < 0 ? 1 : 0.7), beat = Math.pow(Math.max(0, Math.sin(ph)), 3);
      if (seat === 1) c2Pt(B, sd > 0 ? BN.shinL : BN.shinR, -sd * 0.09, 0.02, 0.17, V.v0); else c2Rest(B, sd, V.v0, 0);
      V.v1.set(sd * (0.17 + 0.06 * Math.sin(ph * 0.5)), (seat === 1 ? 0.95 : 1.12) + 0.06 * beat + 0.03 * Math.sin(ph * 0.7), (seat === 1 ? 0.55 : 0.3) + 0.05 * Math.sin(ph * 1.3));
      if (sd > 0 && !seat) V.v0.set(0.2, 0.92, 0.07); // listening: the free hand in the pocket region
      c2Arm(B, sd, V.v2.lerpVectors(V.v0, V.v1, Math.min(1, g) * (0.8 + 0.2 * beat)), 0.6, -1, -0.2);
    }
  });
  // laugh: thrown back, shoulders shaking, a hand on the belly
  c2Def('laugh', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, a = clamp(k, 0, 1.3), V = cv(), sh = Math.sin(t * 17) * a, fold = Math.max(0, Math.sin(t * 0.9)) * a;
    const seat = c2Base(rig, B, t, breath);
    R(BN.spine).x += -0.16 * a + 0.3 * fold * fold + 0.025 * sh; R(BN.head).x += -0.38 * a + 0.2 * fold + 0.04 * sh; R(BN.head).y += 0.15 * Math.sin(t * 0.7) * a;
    R(BN.spine).z += 0.03 * Math.sin(t * 1.3) * a;
    c2Arm(B, 1, c2Pt(B, BN.spine, 0.04, 0.06, 0.16, V.v2), 0.5, -1, 0.2);                 // hand on the belly
    if (seat === 1) c2Arm(B, -1, c2Pt(B, BN.shinR, 0.02, 0.05 + 0.05 * Math.max(0, Math.sin(t * 5)) * a, 0.08, V.v2), 0.5, -1, 0); // slapping the knee
    else c2Arm(B, -1, V.v2.set(-0.24, 0.98 + 0.05 * sh, 0.22), 0.6, -1, -0.2);
    R(BN.uArmL).z += 0.04 * sh; R(BN.uArmR).z -= 0.04 * sh;
  });
  // dance: a subtle two-step on the beat (rig.bpm), k = energy
  c2Def('dance', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, e = clamp(k, 0, 1.3), V = cv(), bt = t * (rig.bpm || 104) / 60 * Math.PI, s = Math.sin(bt), c2 = Math.cos(bt * 2);
    const hx = 0.045 * s * e, hy = BIND.hips - 0.03 * e - 0.025 * (0.5 + 0.5 * c2) * e;
    B[BN.hips].position.set(hx, hy, 0); R(BN.hips).z = -0.06 * s * e; R(BN.hips).y = 0.08 * Math.sin(bt + 0.6) * e;
    for (let sd = -1; sd <= 1; sd += 2) { // feet stay planted, the unloaded heel comes up
      const lift = 0.05 * Math.max(0, -sd * s) * e;
      legIK(B, sd, hy - 0.02, lift, 0.03 + lift * 0.6, sd * 0.04 - hx / 0.9 + 0.06 * s * e);
    }
    R(BN.spine).z = 0.07 * s * e; R(BN.spine).x = 0.05 + 0.012 * breath; R(BN.spine).y = -0.1 * Math.sin(bt + 0.6) * e;
    R(BN.head).x = 0.07 * c2 * e; R(BN.head).z = -0.06 * s * e;
    for (let sd = -1; sd <= 1; sd += 2) { const w = Math.sin(bt + (sd > 0 ? 0 : Math.PI)); V.v2.set(sd * (0.2 + 0.03 * w * e), 1.0 + 0.06 * w * e, 0.22 + 0.04 * c2 * e); c2Arm(B, sd, V.v2, 0.8, -1, -0.2); }
  });
  // handshake: 0 at rest .. 1 clasped (pumps while k > 0.8); the palms meet 0.47 m ahead on the centre line (rig.reach)
  c2Def('handshake', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, e = smooth01(clamp(k, 0, 1)), seat = c2Base(rig, B, t, breath);
    if (!seat) { B[BN.hips].position.z += 0.07 * e; legIK(B, 1, BIND.hips - 0.03, 0, 0.12 * e - 0.07 * e, 0.04); legIK(B, -1, BIND.hips - 0.03, 0, -0.12 * e, -0.04); } // a step in
    R(BN.spine).x += (seat === 1 ? 0.5 : 0.14) * e; R(BN.head).x += -0.1 * e + 0.08 * c2Win(k, 0.8, 1) * Math.max(0, Math.sin(t * 7)); R(BN.spine).y += 0.1 * e;
    POSE4.handshake.arms(rig, B, t, k);
  }, (rig, B, t, k) => {
    const V = cv(), sd = c2Side(rig), e = smooth01(clamp(k, 0, 1)), rc = rig.reach, seat = rig.base === 'sitLow';
    if (seat) c2Pt(B, sd > 0 ? BN.shinL : BN.shinR, -sd * 0.09, 0.02, 0.17, V.v0); else c2Rest(B, sd, V.v0, 0);
    V.v1.set(rc ? rc.x : 0, rc ? rc.y : seat ? LOW.table + 0.24 : 1.03, rc ? rc.z : seat ? 0.745 : 0.45); // the hand lands ~0.025 outside the target and the build scales z
    V.v1.y += 0.03 * Math.sin(t * 14) * c2Win(k, 0.8, 1);
    c2Arm(B, sd, V.v2.lerpVectors(V.v0, V.v1, e), 0.5, -1, -0.2);
  });
  // sneak: a crouched walk (k = speed blend; at k 1 the feet match GAIT.sneak m/s when t advances in seconds)
  c2Def('sneak', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, V = cv(), a = clamp(k, 0, 1.2), f = 0.7, ph = t * Math.PI * 2 * f, s = Math.sin(ph);
    const hy = 0.76 + 0.018 * Math.cos(ph * 2) * a;
    B[BN.hips].position.set(0, hy, 0.02); R(BN.hips).y = -0.07 * s * a;
    c2Feet(B, ph, GAIT.sneak / (4 * f) * a, 0.13 * a, hy - 0.02, 0.07);
    R(BN.spine).x = 0.36 + 0.012 * breath; R(BN.spine).y = 0.06 * s * a; R(BN.head).x = -0.32 + 0.03 * Math.sin(t * 0.8); R(BN.head).y = 0.32 * Math.sin(t * 0.55);
    for (let sd = -1; sd <= 1; sd += 2) { V.v2.set(sd * 0.21, 0.86 + 0.02 * Math.sin(ph + (sd > 0 ? Math.PI : 0)) * a, 0.33 - 0.05 * sd * s * a); c2Arm(B, sd, V.v2, 0.8, -1, -0.3); }
  });
  // crouch: 0 standing .. 1 down low, still, glancing around
  c2Def('crouch', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, V = cv(), e = smooth01(clamp(k, 0, 1)), hy = lerp(BIND.hips - 0.01, 0.5, e);
    B[BN.hips].position.set(0, hy, -0.03 * e);
    legIK(B, 1, hy - 0.02, 0, 0.14 * e + 0.02 + 0.03 * e, 0.1 * e + 0.02); legIK(B, -1, hy - 0.02, 0, -0.12 * e + 0.03 * e, -0.12 * e - 0.02);
    R(BN.spine).x = lerp(0.05, 0.42, e) + 0.012 * breath; R(BN.head).x = -0.36 * e + 0.03 * Math.sin(t * 0.7);
    const g = c2Ph(t, 6.1); R(BN.head).y = 0.7 * Math.sin(t * 0.47) * (0.5 + 0.5 * e) * (1 - 0.6 * c2Bump(g, 0.3, 0.4, 0.6, 0.7)) + 0.5 * c2Bump(g, 0.82, 0.86, 0.94, 0.98);
    for (let sd = -1; sd <= 1; sd += 2) {
      c2Rest(B, sd, V.v0, 0); c2Pt(B, sd > 0 ? BN.shinL : BN.shinR, -sd * 0.03, 0.06, 0.14, V.v1);
      if (sd < 0) V.v1.set(-0.16, 0.09, 0.42); // right fingertips down on the floor for balance
      c2Arm(B, sd, V.v2.lerpVectors(V.v0, V.v1, e), 0.6, -1, -0.2);
    }
  });
  // peek: -1 .. 1, leaning out past a corner to the rig's LEFT (+) or RIGHT (-), the leading hand on the wall
  c2Def('peek', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, V = cv(), a = clamp(k, -1, 1), e = Math.abs(a), sg = a < 0 ? -1 : 1, hy = BIND.hips - 0.07 * e;
    B[BN.hips].position.set(-sg * 0.04 * e, hy, 0); R(BN.hips).z = -sg * 0.05 * e;
    legIK(B, sg, hy - 0.02, 0, 0.05, sg * 0.06 * e + 0.044 * e * sg); legIK(B, -sg, hy - 0.02, 0, -0.04, -sg * 0.02 + 0.044 * e * sg);
    R(BN.spine).z = -sg * 0.32 * e; R(BN.spine).x = 0.12 * e + 0.01 * breath; R(BN.head).z = -sg * 0.12 * e; R(BN.head).x = 0.04;
    R(BN.head).y = sg * 0.12 * e + 0.06 * Math.sin(t * 1.7) * e;
    c2Arm(B, sg, V.v2.set(sg * 0.17, 1.28, 0.24), 0.4, -0.6, -0.6);                 // fingers on the corner
    c2Arm(B, -sg, c2Pt(B, BN.spine, -sg * 0.05, 0.02, 0.15, V.v2), 0.5, -1, 0.1);  // the other hand held in, ready
  });
  // pick: kneeling at a lock (hands at rig.reach or (0, 0.9, 0.5)); k = how busy; a look over the shoulder every 7.5 s
  c2Def('pick', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, V = cv(), w = clamp(k, 0, 1), c = c2Ph(t, 7.5), look = c2Bump(c, 0.78, 0.84, 0.92, 0.98), rc = rig.reach;
    B[BN.hips].position.y = 0.49;
    R(BN.thighR).set(0.25, 0, -0.04); R(BN.shinR).set(1.6, 0, 0); legIK(B, 1, 0.47, 0.0, 0.43, 0.1);
    R(BN.spine).x = 0.26 + 0.01 * breath - 0.1 * look; R(BN.spine).y = 0.25 * look; R(BN.head).x = 0.12 + 0.03 * Math.sin(t * 1.1) - 0.1 * look; R(BN.head).y = 0.95 * look;
    const x = rc ? rc.x : 0, y = rc ? rc.y : 0.9, z = rc ? rc.z : 0.5, j = (1 - look) * w;
    c2Arm(B, 1, V.v2.set(x + 0.06, y + 0.005 * Math.sin(t * 3) * j, z - 0.02), 0.9, -0.5, -0.3);                         // holds
    c2Arm(B, -1, V.v2.set(x - 0.05 + 0.012 * Math.sin(t * 9.3) * j, y - 0.01 + 0.01 * Math.sin(t * 6.1) * j, z - 0.01), 0.9, -0.5, -0.3); // works
  });
  // carryBag: a loaded pack, hands on the straps (k = speed blend; GAIT.carryBag m/s)
  c2Def('carryBag', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, a = clamp(k, 0, 1.2), f = 0.9, ph = t * Math.PI * 2 * f, s = Math.sin(ph);
    const hy = BIND.hips - 0.035 * a - 0.01 + 0.016 * Math.cos(ph * 2) * a;
    B[BN.hips].position.set(0, hy, 0); R(BN.hips).y = -0.06 * s * a;
    c2Feet(B, ph, GAIT.carryBag / (4 * f) * a, 0.1 * a, hy - 0.02, 0.03);
    R(BN.spine).x = 0.12 + 0.05 * a + 0.012 * breath; R(BN.spine).y = 0.05 * s * a; R(BN.head).x = -0.12; R(BN.head).y = -0.04 * s * a;
    for (let sd = -1; sd <= 1; sd += 2) armIK(B, sd, sd * 0.1, 0.25 + 0.006 * Math.sin(ph + sd), 0.165, sd * 0.7, -1, -0.15, 1);
  });
  // flash: the torch held out along rig.aimYaw / aimPitch (k = speed blend, 0 = standing; GAIT.flash m/s)
  c2Def('flash', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, V = cv(), a = clamp(k, 0, 1.2), f = 0.85, ph = t * Math.PI * 2 * f, s = Math.sin(ph);
    const yaw = clamp(rig.aimYaw || 0, -1.2, 1.2), hy = BIND.hips - 0.05 - 0.03 * a + 0.014 * Math.cos(ph * 2) * a;
    B[BN.hips].position.set(0, hy, 0); R(BN.hips).y = -0.05 * s * a + yaw * 0.15;
    c2Feet(B, ph, GAIT.flash / (4 * f) * a, 0.1 * a, hy - 0.02, 0.05);
    if (a < 0.05) { legIK(B, 1, hy - 0.02, 0, 0.1, 0.06); legIK(B, -1, hy - 0.02, 0, -0.06, -0.06); }
    R(BN.spine).x = 0.16 + 0.012 * breath; R(BN.spine).y = yaw * 0.35 + 0.04 * s * a;
    R(BN.head).y = yaw * 0.3 + 0.08 * Math.sin(t * 0.9); R(BN.head).x = -clamp(rig.aimPitch || 0, -1, 1) * 0.5 - 0.1;
    c2Arm(B, -c2Side(rig), V.v2.set(c2Side(rig) * -0.18, 1.02 + 0.02 * Math.sin(ph) * a, 0.27), 0.6, -1, -0.3); // the free hand out, feeling the way
    POSE4.flash.arms(rig, B, t, k);
  }, (rig, B, t, k) => {
    const sd = c2Side(rig), yaw = clamp(rig.aimYaw || 0, -1.2, 1.2), p = clamp(rig.aimPitch || 0, -1.1, 0.9);
    armAim(B, sd, yaw + sd * 0.12, p - 0.08, 0.5, sd * 0.6, -1, -0.2);
    propDir(rig, 'torch', Math.sin(yaw) * Math.cos(p), Math.sin(p), Math.cos(yaw) * Math.cos(p));
  });
  // sleep: on the back, head toward -z, hips over the origin, the mattress top at y = 0 (k: 1 deep .. 0 restless)
  function c2Lie(B, breath) {
    B[BN.root].rotation.x = -Math.PI / 2; B[BN.root].position.set(0, 0.105, BIND.hips);
    B[BN.spine].rotation.x = 0.015 * breath;
  }
  c2Def('sleep', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, V = cv(), r = 1 - clamp(k, 0, 1), tw = Math.sin(t * 0.21) * Math.sin(t * 0.13);
    c2Lie(B, Math.sin(t * 1.1));
    R(BN.head).y = 0.45 + 0.35 * r * tw; R(BN.head).x = -0.05; R(BN.head).z = 0.05;
    R(BN.thighL).set(-0.18 * r * Math.max(0, tw), 0, 0.04); R(BN.shinL).x = 0.36 * r * Math.max(0, tw); R(BN.thighR).z = -0.05; R(BN.shinR).x = 0.04;
    armIK(B, 1, 0.06, 0.06 + 0.005 * Math.sin(t * 1.1), 0.15, 0.8, 0.2, 0.3, 1);                    // left hand on the belly
    armIK(B, -1, -0.24 - 0.05 * r * Math.max(0, -tw), -0.12, 0.02 + 0.1 * r * Math.max(0, -tw), -0.5, 0.2, -0.6, 1); // right arm along the side
  });
  // sitUp: 0 lying .. 0.2 stirring .. 1 sitting up in bed (legs along +z); head toward rig.lookYaw
  c2Def('sitUp', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, V = cv(), st = clamp(k / 0.2, 0, 1), e = smooth01((k - 0.2) / 0.8), ly = clamp(rig.lookYaw || 0, -1.3, 1.3);
    c2Lie(B, breath);
    R(BN.hips).x = 0.45 * e; R(BN.thighL).set(-0.45 * e - 0.12 * e, 0, 0.05); R(BN.thighR).set(-0.45 * e - 0.05 * e, 0, -0.05);
    R(BN.shinL).x = 0.25 * e; R(BN.shinR).x = 0.12 * e;
    R(BN.spine).x += 1.0 * e; R(BN.head).x = lerp(-0.05, -0.15, e); R(BN.head).y = lerp(0.45 * (1 - st) + 0.3 * Math.sin(t * 1.3) * st, ly * 0.8, e); R(BN.head).z = 0.05 * (1 - e);
    for (let sd = -1; sd <= 1; sd += 2) { // propped up on the hands beside the hips
      V.v2.set(sd * 0.27, 0.06, -0.1 - 0.06 * e);
      const lying = c2Pt(B, BN.spine, sd * 0.24, -0.12, 0.02, V.v3); V.v2.lerp(lying, 1 - e);
      armIK(B, sd, V.v2.x, V.v2.y, V.v2.z, sd * 0.4, 0.2, -0.8);
    }
  });
  // startled: strength 0 .. 1.2 (let it decay), t = tremble; the head snaps toward rig.lookYaw
  c2Def('startled', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, V = cv(), a = clamp(k, 0, 1.2), tr = 0.012 * Math.sin(t * 43) * a, ly = clamp(rig.lookYaw || 0, -1.3, 1.3);
    const seat = c2Base(rig, B, t, breath);
    if (!seat) { B[BN.hips].position.set(0, BIND.hips - 0.06 * a, -0.05 * a); legIK(B, 1, BIND.hips - 0.08 * a - 0.02, 0, 0.12, 0.08); legIK(B, -1, BIND.hips - 0.08 * a - 0.02, 0, -0.08, -0.08); }
    R(BN.spine).x += -0.2 * a + tr; R(BN.spine).y += ly * 0.25 * a; R(BN.head).x += -0.12 * a; R(BN.head).y += ly * 0.7 * a;
    for (let sd = -1; sd <= 1; sd += 2) {
      c2Rest(B, sd, V.v0, 0); c2Pt(B, BN.spine, sd * 0.15, 0.3 + tr * 2, 0.24, V.v1);
      c2Arm(B, sd, V.v2.lerpVectors(V.v0, V.v1, smooth01(a)), 0.8, -0.8, -0.4);
    }
  });
  ['sitLow', 'stool', 'hookah', 'dice', 'board', 'sleep', 'sitUp'].forEach((n) => { POSE4[n].seated = true; });
  ['shot', 'sip', 'smoke', 'talk', 'laugh', 'handshake', 'startled'].forEach((n) => { POSE4[n].based = true; });
  // after a mission-2 pose: no blob shadow under the seated / lying ones
  function c2After(rig, name) { const P = POSE4[name]; if (P.seated || (P.based && (rig.base === 'sitLow' || rig.base === 'stool'))) rig.shadow.visible = false; }

  // ================================================================= chapter 3, mission 4 "LOS ANGELES": the cast  [LA-CAST-BEGIN]
  // Ten new kinds on the standard 12-bone skeleton (one SkinnedMesh = one draw call + the blob shadow), built with the
  // chapter-4 smooth-body tools (suitBody, tsPlate, overlay) and ONE shared material (laMat): MAT.person's settings plus
  // the per-vertex `look` attribute, so gold, visors, satin and neon seams live in the same mesh as cloth and skin.
  // Geometry is cached per (kind, variant, flags); the variant is the seed folded into 0..N-1, so the cache stays small.
  const LA_KINDS = ['sunny', 'jackal', 'tooth', 'cobra', 'queen', 'gardener', 'headGardener', 'guest', 'staff', 'pilotC', 'diablo', 'rico', 'victor', 'castel', 'kasman', 'scorp', 'shlomi', 'lieut'];   // diablo, rico: chapter 7; victor, castel, kasman (Castel's men): chapter 8
  const LA_FACTION = { sunny: 'ally', jackal: 'jackal', tooth: 'jackal', cobra: 'cobra', queen: 'cobra', pilotC: 'cobra', gardener: 'gardener', headGardener: 'gardener', guest: 'club', staff: 'club', diablo: 'diablo', rico: 'diablo', victor: 'club', castel: 'club', kasman: 'kasman', scorp: 'scorp', shlomi: 'scorp', lieut: 'scorp' };
  const LA_ACCENT = { sunny: 0xff9f43, jackal: 0xe8702a, tooth: 0xe8702a, cobra: 0x5dff7a, queen: 0x5dff7a, pilotC: 0x5dff7a, gardener: 0xb07cff, headGardener: 0xb07cff, guest: 0xffd23f, staff: 0xf4f1ea, diablo: 0xe02432, rico: 0xe02432, victor: 0xd8b45a, castel: 0xc8b8ff, kasman: 0xc8b8ff, scorp: 0xe0322f, shlomi: 0xe0322f, lieut: 0xe0322f };
  const LA_VARIANTS = { sunny: 1, jackal: 8, tooth: 1, cobra: 8, queen: 1, gardener: 6, headGardener: 1, guest: 12, staff: 6, pilotC: 2, diablo: 8, rico: 1, victor: 1, castel: 1, kasman: 8, scorp: 8, shlomi: 1, lieut: 1 };
  const LA_CREW = ['yoav', 'hadar', 'ido', 'nehorai', 'dolev', 'erez'];
  const PI_ = Math.PI;
  // looks: [metalness, gloss (roughness = 0.72 - gloss), glow, 0]
  const LL = { leather: [0, 0.32], satin: [0.12, 0.38], silk: [0.04, 0.2], gold: [1, 0.46], steel: [0.9, 0.4], rust: [0.55, 0.12], visor: [0.65, 0.62], patent: [0.1, 0.55], plate: [0.45, 0.42],
    rubber: [0, 0.1], neon: [0, 0.2, 1.5], neonLo: [0, 0.2, 0.8], lens: [0.5, 0.6, 0.5] };
  const LA_U = { uGlow: { value: 1 } };
  const LA_ENV = MULTI_SH.env.replace('reflectedLight.indirectSpecular += mEnv', 'reflectedLight.indirectSpecular += clamp(max(vLook.x, vLook.y * 1.6), 0.0, 1.0) * mEnv');
  function laMaterial(skin) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, skinning: !!skin, roughness: 0.72, metalness: 0.0, envMap: ENV, envMapIntensity: 0.35 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uGlow = LA_U.uGlow;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 look;\nvarying vec4 vLook;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLook = look;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + MULTI_SH.fp)
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + MULTI_SH.look)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + MULTI_SH.glow)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + LA_ENV);
    };
    m.customProgramCacheKey = () => 'hm-la-1';
    return m;
  }
  const laMat = () => c2Mat('laSkin', () => laMaterial(true));
  const laRigidMat = () => c2Mat('laRigid', () => laMaterial(false));

  // ---- body shapes. sh shoulders, ch chest depth, wa waist, hp hips, ar arms, lg legs, be belly (m), bust (m)
  const LA_B = {
    avg: { sh: 1.0, ch: 1.0, wa: 1.0, hp: 1.0, ar: 1.0, lg: 1.0 },
    lean: { sh: 0.94, ch: 0.9, wa: 0.9, hp: 0.93, ar: 0.86, lg: 0.9 },
    broad: { sh: 1.1, ch: 1.12, wa: 1.03, hp: 1.0, ar: 1.2, lg: 1.06 },
    heavy: { sh: 1.07, ch: 1.12, wa: 1.2, hp: 1.12, ar: 1.14, lg: 1.12, be: 0.036 },
    huge: { sh: 1.2, ch: 1.24, wa: 1.12, hp: 1.08, ar: 1.4, lg: 1.2 },
    fem: { sh: 0.87, ch: 0.9, wa: 0.82, hp: 1.03, ar: 0.8, lg: 0.92, bust: 0.02 },
    femS: { sh: 0.85, ch: 0.86, wa: 0.78, hp: 0.98, ar: 0.76, lg: 0.88, bust: 0.016 },
  };
  function laShape(b) {
    const be = b.be || 0, bu = b.bust || 0, sc = (p, m) => p.map((r) => [r[0], r[1] * m]);
    return {
      TS: { e: 0.8, rows: [[1.0, 0.152 * b.wa, 0.097 * b.wa + be, 0.092 * b.wa], [1.12, 0.15 * b.wa, 0.102 * b.wa + be * 1.15, 0.094 * b.wa], [1.28, 0.186 * b.sh, 0.12 * b.ch + bu, 0.106 * b.ch],
        [1.39, 0.205 * b.sh, 0.102 * b.ch, 0.094 * b.ch], [1.445, 0.16 * b.sh, 0.072, 0.072], [1.485, 0.07, 0.05, 0.05]] },
      HIP: { e: 0.8, rows: [[0.865, 0.158 * b.hp, 0.092 * b.hp, 0.104 * b.hp], [0.95, 0.168 * b.hp, 0.1 * b.hp + be * 0.5, 0.112 * b.hp], [1.035, 0.156 * b.wa, 0.099 * b.wa + be, 0.096 * b.wa]] },
      prof: { up: sc(BODY_PROF.up, b.ar), fp: sc(BODY_PROF.fp, 0.5 + b.ar * 0.5), tp: sc(BODY_PROF.tp, b.lg), sp: sc(BODY_PROF.sp, 0.4 + b.lg * 0.6) },
      armOut: 0.205 * (b.sh - 1) * 0.85 + (b.ar - 1) * 0.02, legOut: Math.max(0, (b.lg - 1) * 0.06), hand: 0.6 + b.ar * 0.4,
    };
  }
  // tsPlate with extra samples where the panel crosses the torso's rows: the loft is straight between its rows, so a panel
  // that only samples its own corners would cut through the chest between them
  function laCross(TS, ya, yb, list) {
    if (Math.abs(yb - ya) < 1e-6) return list;
    TS.rows.forEach((r) => { const t = (r[0] - ya) / (yb - ya); if (t > 0.03 && t < 0.97 && !list.some((x) => Math.abs(x - t) < 0.03)) list.push(t); });
    return list.sort((a, b) => a - b);
  }
  function laPlate(TS, c00, c10, c11, c01, nu, nv, lift, color, bone, edge) {
    const us = laCross(TS, (c00[0] + c01[0]) / 2, (c10[0] + c11[0]) / 2, edge === undefined ? lin01(nu) : bev01(nu, 0.14));
    const vs = laCross(TS, (c00[0] + c10[0]) / 2, (c01[0] + c11[0]) / 2, edge === undefined ? lin01(nv) : bev01(nv, 0.14));
    return gridSurf((u, v) => {
      const y = lerp(lerp(c00[0], c10[0], u), lerp(c01[0], c11[0], u), v), a = lerp(lerp(c00[1], c10[1], u), lerp(c01[1], c11[1], u), v);
      const rim = edge !== undefined && (u < 1e-6 || u > 1 - 1e-6 || v < 1e-6 || v > 1 - 1e-6);
      return tsPoint(TS, y, a, rim ? edge : lift);
    }, us, vs, [0, (c00[0] + c11[0]) / 2, 0], color, bone);
  }
  // the kit of one body: K.out collects the parts; panels are laid on the torso in [y, angle] or metres
  function laKit(bn) {
    const b = LA_B[bn] || LA_B.avg, sh = laShape(b), out = [], S = BN.spine, HP = BN.hips;
    const K = { out: out, TS: sh.TS, HIP: sh.HIP, sh: sh, b: b, bn: bn, pr: null, fem: bn === 'fem' || bn === 'femS' };
    const P = K.P = (g, L) => { out.push(L ? lk(g, L) : g); return g; };
    K.body = (c, L) => { K.pr = suitBody({ c: c, L: L || {}, TS: sh.TS, HIP: sh.HIP, prof: sh.prof, armOut: sh.armOut, legOut: sh.legOut, hand: sh.hand }, out); return K; };
    // a panel: corners [y, angle] (0 = front centre, pi/2 = the rig's left, pi = back); o: { hip, nu, nv, edge, m (mirror too) }
    K.plate = (c00, c10, c11, c01, lift, col, L, o) => {
      o = o || {}; const TS = o.hip ? sh.HIP : sh.TS, bone = o.hip ? HP : S, nu = o.nu || 3, nv = o.nv || 2, f = (c) => [c[0], -c[1]];
      P(laPlate(TS, c00, c10, c11, c01, nu, nv, lift, col, bone, o.edge), L);
      if (o.m) P(laPlate(TS, f(c00), f(c10), f(c11), f(c01), nu, nv, lift, col, bone, o.edge), L);
    };
    K.ring = (y0, y1, lift, col, L, o) => K.plate([y0, -PI_], [y0, PI_], [y1, PI_], [y1, -PI_], lift, col, L, Object.assign({ nu: 18, nv: 1 }, o));
    K.at = (y, a, lift, hip) => tsPoint(hip ? sh.HIP : sh.TS, y, a, lift || 0);
    // metres on the chest (or the back) -> [y, angle]
    K.ang = (x, y, back, hip) => { const r = tsRow(hip ? sh.HIP : sh.TS, y), a = Math.asin(clamp(Math.sign(x) * Math.pow(Math.min(1, Math.abs(x) / r[1]), 1 / 0.8), -1, 1)); return [y, back ? PI_ - a : a]; };
    // a triangle or quad given in metres [x, y] going round its outline
    K.poly = (pts, back, lift, col, L, o) => { const c = pts.map((p) => K.ang(p[0], p[1], back, o && o.hip)); K.plate(c[0], c[1], c[2], c[3] || c[0], lift, col, L, o); };
    K.q = (sd) => LP(sd, sh.armOut, sh.legOut);
    K.seg = (sd, seg) => { const q = K.q(sd); return { up: [q.s0, q.e0, sd > 0 ? BN.uArmL : BN.uArmR], fp: [q.e0, q.w0, sd > 0 ? BN.fArmL : BN.fArmR], tp: [q.h0, q.k0, sd > 0 ? BN.thighL : BN.thighR], sp: [q.k0, q.a0, sd > 0 ? BN.shinL : BN.shinR] }[seg]; };
    // a band hugging a limb segment ('up' | 'fp' | 'tp' | 'sp') between t0 and t1; o: tubeProf options (th0, th1 arcs)
    K.limb = (sd, seg, t0, t1, lift, col, L, o, n) => { const m = K.seg(sd, seg); return P(overlay(m[0], m[1], K.pr[seg], t0, t1, lift, (o && o.seg) || 9, col, m[2], o, n), L); };
    K.limb2 = (seg, t0, t1, lift, col, L, n) => { K.limb(1, seg, t0, t1, lift, col, L, null, n); K.limb(-1, seg, t0, t1, lift, col, L, null, n); };
    // a stripe down the outside of a limb segment (w = half width in radians)
    K.stripe = (seg, t0, t1, lift, col, L, w, sides) => (sides || [1, -1]).forEach((sd) => K.limb(sd, seg, t0, t1, lift, col, L, Object.assign({ seg: 1 }, arcS(sd, PI_ / 2 - (w || 0.14), PI_ / 2 + (w || 0.14)))));
    // a point on a limb segment's surface: t along it, th around it (0 = front, pi/2 = the rig's left)
    K.on = (sd, seg, t, th, lift) => { const m = K.seg(sd, seg), p = L3(m[0], m[1], t), r = profR(K.pr[seg], t) + (lift || 0); return [p[0] + Math.sin(th) * r, p[1], p[2] + Math.cos(th) * r]; };
    K.box = (p, sx, sy, sz, col, bone, L, rot) => P(xbox(p[0], p[1], p[2], sx, sy, sz, col, bone, rot), L);
    // small links lying on the chest in a U from shoulder to shoulder (a chain, a lanyard)
    K.chain = (yTop, yLow, aMax, n, s, col, L) => { for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, a = u * aMax, y = lerp(yLow, yTop, Math.pow(Math.abs(u), 1.6)), p = K.at(y, a, s * 0.45);
      K.box(p, s, s * 0.8, s, col, S, L, [0, a, i % 2 ? 0.6 : -0.6]); } };
    // a skirt: two half shells that close into one when standing; each follows its own leg (y1 = the hem; below the knee the shins carry it)
    K.skirt = (y1, col, L, flare) => { const hp = sh.HIP.rows[1], f = flare || 0, top = 0.985, kn = 0.5;
      const SK = { e: 0.66, rows: [[Math.min(y1, 0.1), hp[1] + 0.012 + f * 1.6, hp[2] + 0.02 + f * 1.3, hp[3] + 0.016 + f * 1.8], [kn, hp[1] + 0.012 + f, hp[2] + 0.02 + f * 0.8, hp[3] + 0.016 + f], [0.9, hp[1] + 0.014, hp[2] + 0.014, hp[3] + 0.01], [top, hp[1] * 0.96, hp[2] + 0.004, hp[3]]] };
      [1, -1].forEach((sd) => { const ya = Math.max(y1, kn);
        P(tsPlate(SK, [ya, 0], [ya, sd * PI_], [top, sd * PI_], [top, 0], 8, 3, 0, col, sd > 0 ? BN.thighL : BN.thighR), L);
        if (y1 < kn) P(tsPlate(SK, [y1, 0], [y1, sd * PI_], [kn, sd * PI_], [kn, 0], 8, 2, 0, col, sd > 0 ? BN.shinL : BN.shinR), L); }); };
    // the skirt of a jacket: one shell from the waist down over the hips and the tops of the thighs (carried by the hips)
    K.tails = (y1, col, L, lift) => { const hp = sh.HIP.rows[1], w = tsRow(sh.TS, 1.045), l = lift || 0.008;
      const SK = { e: 0.62, rows: [[y1, hp[1] + 0.034, hp[2] + 0.03, hp[3] + 0.022], [0.96, hp[1] + 0.022, hp[2] + 0.022, hp[3] + 0.016], [1.045, w[1] + l, w[2] + l, w[3] + l]] };
      P(tsPlate(SK, [y1, -PI_], [y1, PI_], [1.045, PI_], [1.045, -PI_], 18, 2, 0, col, HP), L); };
    K.done = (o) => { const g = merge(out); g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 2.0); return { o: Object.assign({ build: 1, height: 1, la: true, bulk: Math.max(0, (b.ch - 1) * 0.12 + (b.be || 0)) }, o), geo: g }; };
    return K;
  }

  // ---- heads. h = { skin, hair (colour), style, brows, beard, stubble, lips (women), bal (balaclava colour) }
  const backW = (a) => (1 - Math.cos(a)) / 2; // 0 at the face .. 1 at the back of the head
  function laCrest(h0, h1, w, th0, th1, n, col, out) { // a fin along the top of the head from front (th0, negative = forehead) to back
    const pt = (th, s) => (th < 0 ? headPoint(0, -th, s) : headPoint(PI_, th, s));
    for (let i = 0; i < n; i++) {
      const ta = lerp(th0, th1, i / n), tb = lerp(th0, th1, (i + 1) / n), ha = lerp(h0, h1, Math.sin(i / n * PI_) * 0.6 + 0.4), hb = lerp(h0, h1, Math.sin((i + 1) / n * PI_) * 0.6 + 0.4);
      const a0 = pt(ta, 0.99), b0 = pt(tb, 0.99), a1 = pt(ta, 1 + ha / 0.105), b1 = pt(tb, 1 + hb / 0.105);
      // corners: -x/+x, low/high, back (-z) / front (+z): the fin runs from front (a) to back (b)
      out.push(skinned(hexa([[-w, b0[1], b0[2]], [w, b0[1], b0[2]], [w * 0.3, b1[1], b1[2]], [-w * 0.3, b1[1], b1[2]], [-w, a0[1], a0[2]], [w, a0[1], a0[2]], [w * 0.3, a1[1], a1[2]], [-w * 0.3, a1[1], a1[2]]], col), BN.head));
    }
  }
  function laHair(st, col, out, tip) {
    const H = BN.head, shell = (s, f, b, n) => out.push(headShell(-PI_, PI_, 14, 0, typeof f === 'function' ? f : (a) => lerp(f, b, backW(a)), n || 4, s, col));
    if (!st || st === 'bald') return;
    if (st === 'buzz') shell(1.026, 1.12, 1.85);
    else if (st === 'short') { shell(1.06, 1.1, 1.9); out.push(ball([0, 1.716, -0.004], 0.078, col, H, 1.12, 0.42, 1.3, 8, 4)); }
    else if (st === 'slick') { shell(1.055, 1.05, 2.0); out.push(ball([0, 1.672, -0.062], 0.085, col, H, 1.04, 0.95, 0.8, 8, 5)); }
    else if (st === 'top') { shell(1.024, 1.12, 1.85);
      out.push(skinned(hexa([[-0.062, 1.7, -0.092], [0.062, 1.7, -0.092], [0.052, 1.748, -0.08], [-0.052, 1.748, -0.08], [-0.066, 1.682, 0.088], [0.066, 1.682, 0.088], [0.05, 1.772, 0.104], [-0.05, 1.772, 0.104]], col), H)); }
    else if (st === 'mohawk') { out.push(lk(headShell(-PI_, PI_, 14, 0, (a) => lerp(1.12, 1.85, backW(a)), 4, 1.012, tip === undefined ? col : tip), [0, 0])); laCrest(0.05, 0.095, 0.017, -0.75, 1.75, 7, col, out); }
    else if (st === 'pony' || st === 'ponyLong') { shell(1.06, 1.06, 1.95);
      const long = st === 'ponyLong', a = [0, 1.722, -0.088], b = long ? [0, 1.3, -0.2] : [0, 1.47, -0.19];
      out.push(ball(a, 0.032, col, H, 1, 1, 1, 6, 4));
      out.push(tubeProf(a, [0, lerp(a[1], b[1], 0.5), b[2] - 0.02], [[0, 0.026], [0.5, 0.04], [1, 0.036]], 7, col, H));
      out.push(tubeProf([0, lerp(a[1], b[1], 0.5), b[2] - 0.02], b, [[0, 0.036], [0.6, 0.028], [1, 0.006]], 7, tip === undefined ? col : tip, H)); }
    else if (st === 'bun') { shell(1.06, 1.06, 1.95); out.push(ball([0, 1.742, -0.062], 0.05, col, H, 1, 0.9, 1, 7, 5)); }
    else if (st === 'bob' || st === 'long') { shell(1.09, (a) => lerp(1.06, 2.42, smooth01((Math.abs(a) - 0.42) / 0.5)), 0, 6);
      if (st === 'long') out.push(skinned(hexa([[-0.1, 1.33, -0.105], [0.1, 1.33, -0.105], [0.112, 1.66, -0.085], [-0.112, 1.66, -0.085], [-0.09, 1.35, -0.04], [0.09, 1.35, -0.04], [0.104, 1.66, -0.012], [-0.104, 1.66, -0.012]], col), H)); }
    else if (st === 'afro') out.push(ball([0, 1.708, -0.028], 0.136, col, H, 1.04, 0.94, 1.0, 10, 7));
    else if (st === 'curls') { shell(1.05, 1.1, 1.9); const rr = rng(4177);
      for (let i = 0; i < 9; i++) { const a = i / 9 * PI_ * 2, rad = 0.06 + rr() * 0.03, g = new T.IcosahedronGeometry(0.038 + rr() * 0.012, 0), front = Math.sin(a) > 0.3;
        g.translate(Math.cos(a) * rad, 1.708 + rr() * 0.03 + (front ? 0.018 : 0), Math.sin(a) * rad - (front ? 0.03 : 0.005)); out.push(skinned(prep(g, col), H)); }
      out.push(ball([0, 1.726, 0.0], 0.065, col, H, 1.2, 0.7, 1.2, 7, 4)); }
    else if (st === 'braids') { shell(1.05, 1.08, 1.95);
      [-0.085, -0.05, 0, 0.05, 0.085].forEach((x, i) => { const z = -0.09 - 0.012 * (2 - Math.abs(i - 2)); out.push(tubeProf([x, 1.66, z + 0.02], [x * 1.25, 1.36 + 0.02 * Math.abs(i - 2), z - 0.02], [[0, 0.014], [0.9, 0.012], [1, 0.016]], 4, i % 2 && tip !== undefined ? tip : col, H)); }); }
  }
  function laBeard(col, out, open) {
    out.push(headShell(-1.72, 1.72, 10, (a) => lerp(open ? 2.22 : 2.02, 1.5, Math.pow(Math.abs(a) / 1.72, 1.5)), 2.94, 3, 1.05, col));
    out.push(sbox(0, 1.582, 0.104, 0.052, 0.012, 0.012, col, BN.head));
  }
  // eyewear: 'wrap' (one dark band), 'aviator' (two lenses, metal frame), 'goggles' (strap + two round lenses; up = on the forehead)
  function laShades(kind, col, frame, out, up) {
    const H = BN.head;
    if (kind === 'wrap') {
      out.push(lk(headShell(-1.22, 1.22, 8, 1.3, 1.54, 1, 1.078, col), LL.visor));
      [1, -1].forEach((sd) => out.push(sbox(sd * 0.094, 1.637, 0.022, 0.006, 0.009, 0.1, col, H)));
    } else if (kind === 'aviator') {
      [1, -1].forEach((sd) => { out.push(lk(ball([sd * 0.04, 1.63, 0.104], 0.027, col, H, 1, 0.86, 0.22, 8, 4), LL.visor)); out.push(lk(sbox(sd * 0.092, 1.638, 0.03, 0.004, 0.005, 0.1, frame, H), LL.gold)); });
      out.push(lk(sbox(0, 1.645, 0.108, 0.036, 0.005, 0.005, frame, H), LL.gold));
    } else if (kind === 'goggles') {
      const y = up ? 1.685 : 1.632, z = up ? 0.094 : 0.106, t0 = up ? 0.82 : 1.3, t1 = up ? 1.1 : 1.56;
      out.push(headShell(-PI_, PI_, 14, t0 + 0.06, t1 - 0.06, 1, 1.075, 0x1a1a1c));
      [1, -1].forEach((sd) => { out.push(lk(skinned(xf(cyl(0.031, 0.034, 0.03, 8, 'z', 0, 0, 0, frame), [sd * 0.041, y, z], [up ? -0.5 : 0, sd * 0.22, 0]), H), LL.rust));
        out.push(lk(skinned(xf(cyl(0.024, 0.024, 0.006, 8, 'z', 0, 0, 0.016, col), [sd * 0.041, y, z], [up ? -0.5 : 0, sd * 0.22, 0]), H), LL.lens)); });
    }
  }
  // cloth over the lower face (a bandana, a gaiter, the Cobras' snake mask): the nose is covered; flap = a pointed tail on the chest
  function laFaceMask(col, out, L, flap) {
    const H = BN.head, add = (g) => out.push(L ? lk(g, L) : g);
    add(headShell(-2.05, 2.05, 12, (a) => lerp(1.6, 1.46, Math.abs(a) / 2.05), 3.02, 4, 1.062, col));
    add(skinned(hexa([[-0.017, 1.578, 0.1], [0.017, 1.578, 0.1], [0.012, 1.628, 0.1], [-0.012, 1.628, 0.1], [-0.014, 1.578, 0.129], [0.014, 1.578, 0.129], [0.007, 1.612, 0.12], [-0.007, 1.612, 0.12]], col, 'k'), H));
    if (flap) add(skinned(hexa([[-0.005, 1.425, 0.072], [0.005, 1.425, 0.072], [0.07, 1.516, 0.04], [-0.07, 1.516, 0.04], [-0.005, 1.425, 0.084], [0.005, 1.425, 0.084], [0.062, 1.516, 0.1], [-0.062, 1.516, 0.1]], col), H));
  }
  function laBandana(kind, col, out) { // 'rag' (tied over the whole scalp) or 'band' (rolled round the forehead), knot at the back
    const H = BN.head;
    if (kind === 'rag') out.push(headShell(-PI_, PI_, 14, 0, (a) => lerp(1.06, 1.72, backW(a)), 4, 1.072, col));
    else out.push(headShell(-PI_, PI_, 14, (a) => lerp(0.86, 1.34, backW(a)), (a) => lerp(1.14, 1.62, backW(a)), 1, 1.09, col));
    [1, -1].forEach((sd) => out.push(skinned(xf(box(0, -0.035, 0, 0.03, 0.08, 0.008, col), [sd * 0.016, kind === 'rag' ? 1.585 : 1.61, -0.118], [0.45, 0, sd * 0.35]), H)));
    out.push(sbox(0, kind === 'rag' ? 1.588 : 1.612, -0.116, 0.03, 0.024, 0.02, col, H));
  }
  // helmets: 'ball' ballistic, 'riot' (+ smoked full visor), 'flight' (+ eye visor, boom mic), 'full' (closed, eye slit)
  function laHelmet(kind, col, out, trim, L) {
    const H = BN.head, add = (g, l) => out.push(l ? lk(g, l) : g), s = kind === 'flight' || kind === 'full' ? 1.21 : 1.17;
    add(headShell(-PI_, PI_, 14, 0, (a) => lerp(kind === 'full' ? 1.08 : 1.0, kind === 'ball' ? 1.62 : 1.86, smooth01(Math.abs(a) / 1.25)), 5, s, col), L || [0.15, 0.22]);
    if (kind === 'ball') { add(headShell(-PI_, PI_, 14, (a) => lerp(0.96, 1.58, smooth01(Math.abs(a) / 1.25)), (a) => lerp(1.04, 1.66, smooth01(Math.abs(a) / 1.25)), 1, s + 0.012, trim === undefined ? col : trim), L);
      [1, -1].forEach((sd) => out.push(limb([sd * 0.1, 1.6, 0.02], [sd * 0.04, 1.508, 0.07], 0.006, 0.006, 4, 0x0e0e10, H))); }
    if (kind === 'riot') add(headShell(-1.3, 1.3, 8, 0.98, 2.42, 3, s + 0.035, 0x0b0f12), LL.visor);
    if (kind === 'flight') {
      add(headShell(-1.2, 1.2, 8, 0.92, 1.72, 2, s + 0.03, 0x06080a), LL.visor);
      if (trim !== undefined) add(headShell(-0.16, 0.16, 2, 0.02, 0.9, 3, s + 0.008, trim), LL.neonLo);
      [1, -1].forEach((sd) => add(ball([sd * 0.118, 1.612, 0.0], 0.034, 0x111316, H, 0.45, 1, 1, 7, 4), [0.2, 0.3]));
      out.push(limb([0.112, 1.59, 0.02], [0.05, 1.556, 0.118], 0.005, 0.005, 4, 0x0c0c0e, H), sbox(0.03, 1.556, 0.124, 0.03, 0.016, 0.016, 0x0c0c0e, H));
    }
    if (kind === 'full') {
      add(headShell(-1.9, 1.9, 12, 1.0, 2.95, 4, s + 0.004, col), L || [0.15, 0.22]);
      add(headShell(-1.05, 1.05, 8, 1.3, 1.52, 1, s + 0.014, trim === undefined ? 0x101214 : trim), trim === undefined ? LL.visor : LL.neon);
      add(skinned(hexa([[-0.05, 1.5, 0.09], [0.05, 1.5, 0.09], [0.04, 1.585, 0.1], [-0.04, 1.585, 0.1], [-0.036, 1.512, 0.152], [0.036, 1.512, 0.152], [0.026, 1.578, 0.146], [-0.026, 1.578, 0.146]], mixHex(col, 0x000000, 0.25)), H), L);
    }
  }
  // a welder's mask on a head band: down over the face, or flipped up over the forehead
  function laWeldMask(col, out, up) {
    const H = BN.head, parts = [];
    parts.push(lk(headShell(-1.08, 1.08, 8, 0.72, 2.9, 5, 1.2, col), LL.rust));
    parts.push(lk(sbox(0, 1.634, 0.136, 0.1, 0.034, 0.012, 0x12100c, H), LL.visor));
    parts.push(lk(sbox(0, 1.634, 0.139, 0.112, 0.046, 0.006, mixHex(col, 0x000000, 0.35), H), LL.rust));
    if (up) { const m = new T.Matrix4().makeTranslation(0, 1.665, 0.0).multiply(new T.Matrix4().makeRotationX(-1.12)).multiply(new T.Matrix4().makeTranslation(0, -1.665, 0.0)); parts.forEach((g) => g.applyMatrix4(m)); }
    parts.forEach((g) => out.push(g));
    out.push(headShell(-PI_, PI_, 14, (a) => lerp(0.98, 1.4, backW(a)), (a) => lerp(1.14, 1.56, backW(a)), 1, 1.075, 0x1a1a1c));
  }
  function laEarpiece(out) { const H = BN.head; out.push(sbox(-0.099, 1.612, 0.002, 0.012, 0.024, 0.018, 0x0e0e10, H), limb([-0.1, 1.598, -0.012], [-0.07, 1.47, -0.05], 0.0045, 0.0045, 4, 0xd9d6cc, H)); }
  function laHead(h, out) {
    const H = BN.head;
    headParts({ skin: h.skin, hair: h.brows !== undefined ? h.brows : (h.hair !== undefined ? h.hair : 0x1a120c), hairStyle: 'bald', beard: h.beard || h.noMouth || h.lips ? 1 : 0, balaclava: h.bal }, out);
    if (h.bal !== undefined) { // a balaclava: everything but a slit for the eyes
      out.push(headShell(-PI_, PI_, 14, 0, (a) => lerp(1.2, 1.9, smooth01((Math.abs(a) - 0.7) / 0.5)), 4, 1.04, h.bal));
      out.push(headShell(-2.0, 2.0, 12, 1.6, 3.02, 4, 1.04, h.bal));
    }
    if (h.lips) out.push(sbox(0, 1.566, 0.097, 0.038, 0.012, 0.012, h.lips, H));
    if (h.stubble) out.push(headShell(-1.72, 1.72, 10, (a) => lerp(2.0, 1.5, Math.pow(Math.abs(a) / 1.72, 1.5)), 2.94, 3, 1.012, mixHex(h.skin, h.stubble, 0.45)));
    if (h.beard) laBeard(h.beard, out, h.grill);
    if (h.grill) out.push(lk(sbox(0, 1.563, 0.106, 0.05, 0.017, 0.012, h.grill, H), LL.gold), sbox(0, 1.5715, 0.107, 0.05, 0.002, 0.012, 0x3a2a10, H));
    if (h.style) laHair(h.style, h.hair, out, h.tip);
    if (h.earring) [1, -1].forEach((sd) => out.push(lk(ball([sd * 0.098, 1.585, 0.004], 0.011, h.earring, H, 1, 1.3, 1, 5, 3), LL.gold)));
  }

  // ---- garments (shared by the kinds)
  // skin at the neckline of a sleeveless top: a scoop in front and a shallower one behind (strapless = bare all round)
  function gScoop(K, skin, deep, strapless) {
    if (strapless) { K.plate([deep, -PI_], [deep, PI_], [1.49, PI_], [1.49, -PI_], 0.004, skin, null, { nu: 18, nv: 3 }); return; }
    K.plate([deep, -0.6], [deep, 0.6], [1.49, 1.1], [1.49, -1.1], 0.004, skin, null, { nu: 6, nv: 2 });
    K.plate([1.41, PI_ - 0.6], [1.41, PI_ + 0.6], [1.49, PI_ + 1.1], [1.49, PI_ - 1.1], 0.004, skin, null, { nu: 6, nv: 2 });
  }
  function gBelt(K, col, buckle, L, bl) { K.ring(0.992, 1.034, 0.009, col, L || LL.leather, { hip: true }); K.box(K.at(1.013, 0, 0.012, true), 0.044, 0.034, 0.012, buckle, BN.hips, bl || LL.steel); }
  function gBoots(K, col, t0, L, cuff) { t0 = t0 || 0.56; K.limb2('sp', t0, 1.0, 0.009, col, L || LL.leather, 4); if (cuff !== undefined) K.limb2('sp', t0 - 0.035, t0 + 0.035, 0.013, cuff); }
  function gKnees(K, col, L) { [1, -1].forEach((sd) => { const q = K.q(sd); K.P(dome([q.k0[0], q.k0[1], q.k0[2] + 0.024], 0.07 * (0.4 + K.b.lg * 0.6), 7, 4, 0, PI_, PI_ * 0.15, PI_ * 0.7, [0.95, 1.15, 0.8], null, col, sd > 0 ? BN.shinL : BN.shinR), L); }); }
  function gPauldrons(K, r, colL, colR, L, tilt) { [1, -1].forEach((sd) => { const q = K.q(sd);
    K.P(dome([q.s0[0] + sd * 0.02, q.s0[1] - 0.03, 0], r, 8, 4, 0, PI_ * 2, 0, PI_ * 0.52, [1.0, 0.72, 1.12], [0, 0, -sd * (tilt === undefined ? 0.45 : tilt)], sd > 0 ? colL : colR, sd > 0 ? BN.uArmL : BN.uArmR), L); }); }
  // the front of a jacket on a body whose torso already is the jacket: shirt V + collar, lapels, tie or bow, buttons, cuffs, skirt
  function gJacket(K, c) {
    const S = BN.spine, v = c.v || 1.17, top = 1.455;
    if (c.shirt !== undefined) {
      K.poly([[0, v], [0.082, top], [-0.082, top]], false, 0.0045, c.shirt, c.shirtL);
      if (c.collar !== null) K.P(skinned(hexa([[-0.06, 1.44, 0.03], [0.06, 1.44, 0.03], [0.055, 1.5, 0.035], [-0.055, 1.5, 0.035], [-0.065, 1.44, 0.075], [0.065, 1.44, 0.075], [0.05, 1.49, 0.06], [-0.05, 1.49, 0.06]], c.collar === undefined ? c.shirt : c.collar, 'b'), S));
    }
    K.poly([[0.004, v + 0.004], [0.052, v + 0.03], [0.128, 1.425], [0.074, top]], false, 0.0095, c.lapel, c.lapelL, { m: true });
    if (c.pipe !== undefined) K.poly([[0.052, v + 0.03], [0.059, v + 0.027], [0.135, 1.425], [0.128, 1.425]], false, 0.0105, c.pipe, c.pipeL, { m: true });
    if (c.tie === 'tie') { K.poly([[-0.016, v + 0.035], [0.016, v + 0.035], [0.021, 1.432], [-0.021, 1.432]], false, 0.0075, c.tieCol, c.tieL); K.box(K.at(1.44, 0, 0.014), 0.04, 0.03, 0.016, c.tieCol, S, c.tieL); }
    if (c.tie === 'bow') { const p = K.at(1.447, 0, 0.016); [1, -1].forEach((sd) => K.box([p[0] + sd * 0.025, p[1], p[2]], 0.042, 0.027, 0.012, c.tieCol, S, c.tieL, [0, 0, sd * 0.15])); K.box([p[0], p[1], p[2] + 0.003], 0.014, 0.017, 0.015, c.tieCol, S, c.tieL); }
    if (c.btn !== undefined) [v - 0.02, v - 0.085].forEach((y) => K.box(K.at(y, 0.02, 0.007), 0.015, 0.015, 0.006, c.btn, S, c.btnL));
    if (c.square !== undefined) K.poly([[0.06, 1.3], [0.108, 1.3], [0.108, 1.318], [0.06, 1.323]], false, 0.006, c.square, c.squareL);
    if (c.cuffs !== undefined) K.limb2('fp', 0.9, 1.01, 0.004, c.cuffs);
    K.tails(0.885, c.jacket, c.jacketL);
  }
  // an open sleeveless vest: two panels from the front edges round to the spine, over the shoulders, a hem below the waist
  function gVest(K, col, L, f) {
    f = f || 0.34;
    K.plate([1.015, f], [1.015, PI_], [1.44, PI_], [1.44, f + 0.14], 0.011, col, L, { nu: 9, nv: 4, edge: 0.004, m: true });
    K.plate([1.435, f + 0.14], [1.435, PI_], [1.474, PI_], [1.474, 0.95], 0.009, col, L, { nu: 7, nv: 1, m: true });
    K.plate([0.955, f * 0.9], [0.955, PI_], [1.035, PI_], [1.035, f * 0.9], 0.0095, col, L, { hip: true, nu: 8, nv: 1, m: true });
  }
  // a plate carrier: front and back plates, cummerbund, straps over the shoulders, three pouches, a patch
  function gCarrier(K, col, patch, patchL, L) {
    const S = BN.spine, dk = mixHex(col, 0x000000, 0.22); L = L || [0, 0.06];
    K.plate([1.06, -0.95], [1.06, 0.95], [1.4, 0.8], [1.4, -0.8], 0.026, col, L, { nu: 6, nv: 3, edge: 0.008 });
    K.plate([1.06, PI_ - 0.95], [1.06, PI_ + 0.95], [1.41, PI_ + 0.8], [1.41, PI_ - 0.8], 0.022, col, L, { nu: 6, nv: 3, edge: 0.008 });
    K.plate([1.07, 0.9], [1.07, PI_ - 0.9], [1.2, PI_ - 0.9], [1.2, 0.9], 0.012, dk, L, { nu: 5, nv: 1, m: true });
    K.plate([1.385, 0.42], [1.385, 0.76], [1.468, 1.6], [1.468, 1.2], 0.016, dk, L, { nu: 3, nv: 1, m: true });
    K.plate([1.468, 1.2], [1.468, 1.6], [1.395, PI_ - 0.42], [1.395, PI_ - 0.76], 0.016, dk, L, { nu: 3, nv: 1, m: true });
    [-0.46, 0, 0.46].forEach((a) => { K.box(K.at(1.135, a, 0.044), 0.06, 0.088, 0.036, dk, S, L, [0, a, 0]); K.box(K.at(1.176, a, 0.047), 0.064, 0.018, 0.04, col, S, L, [0, a, 0]); });
    if (patch !== undefined) K.poly([[-0.062, 1.292], [0.062, 1.292], [0.062, 1.342], [-0.062, 1.342]], false, 0.031, patch, patchL);
    K.box(K.at(1.36, 0.62, 0.036), 0.036, 0.07, 0.024, 0x141517, S, L, [0, 0.62, 0]);
  }
  // the Jackals' mark on a back: an inverted triangle head in an orange outline, two wrench ears, slanted yellow eyes
  function gJackalMark(K, lift, s, y0) {
    const O = 0xe8702a, B = 0x0d0c0b, Y = 0xffd23f, p = (x, y) => [x * s, y0 + y * s];
    K.poly([p(-0.084, 0.16), p(0.084, 0.16), p(0, -0.012)], true, lift, O);
    K.poly([p(-0.062, 0.15), p(0.062, 0.15), p(0, 0.02)], true, lift + 0.0018, B);
    [1, -1].forEach((sd) => { K.poly([p(sd * 0.082, 0.165), p(sd * 0.05, 0.165), p(sd * 0.066, 0.24), p(sd * 0.094, 0.228)], true, lift, O);
      K.poly([p(sd * 0.046, 0.126), p(sd * 0.013, 0.106), p(sd * 0.015, 0.119), p(sd * 0.046, 0.14)], true, lift + 0.0034, Y, [0, 0.1, 0.5]); });
    K.poly([p(-0.007, 0.05), p(0.007, 0.05), p(0.007, 0.064), p(-0.007, 0.064)], true, lift + 0.0034, Y, [0, 0.1, 0.5]);
  }
  // the Cobras' mark: a dark tower, a neon coil round it, the cobra's head on top
  function gCobraMark(K, lift, s, y0) {
    const G = 0x5dff7a, D = 0x2e333d, p = (x, y) => [x * s, y0 + y * s];
    K.poly([p(-0.024, 0), p(0.024, 0), p(0.018, 0.2), p(-0.018, 0.2)], true, lift, D);
    [0.028, 0.084, 0.14].forEach((y, i) => { const sd = i % 2 ? 1 : -1; K.poly([p(-0.052 * sd, y), p(-0.052 * sd, y + 0.017), p(0.052 * sd, y + 0.052), p(0.052 * sd, y + 0.035)], true, lift + 0.002, G, LL.neon); });
    K.poly([p(0, 0.188), p(0.036, 0.222), p(0, 0.264), p(-0.036, 0.222)], true, lift + 0.003, G, LL.neon);
    [1, -1].forEach((sd) => K.poly([p(sd * 0.008, 0.224), p(sd * 0.019, 0.224), p(sd * 0.017, 0.235), p(sd * 0.008, 0.233)], true, lift + 0.005, 0x0a0f0c));
  }
  const laPin = (K, col) => { const p = K.at(1.368, 0.5, 0.018); K.P(ball(p, 0.0125, col, BN.spine, 1, 1, 0.5, 6, 4), LL.neonLo); K.P(ball([p[0], p[1], p[2] + 0.006], 0.005, 0xfff2c0, BN.spine, 1, 1, 0.6, 5, 3), [0, 0.2, 0.6]); };
  const inkOf = (skin) => mixHex(skin, 0x14202c, 0.62);

  // ---- SUNNY VEGA, the fixer: coveralls tied at the waist over a grey tank, a sunflower bandana, a tool belt, work boots
  function laSunny() {
    const K = laKit('fem'), HP = BN.hips, c = { skin: 0xc48a5c, tank: 0xb9bdc3, cov: 0x2e7391, covD: 0x245a73, belt: 0x6b4526, boot: 0x5a3f28, ban: 0xffc531 };
    laHead({ skin: c.skin, hair: 0x2a1a10, style: 'pony', lips: 0xb5524a, earring: 0xe8b93a, brows: 0x2a1a10 }, K.out); laBandana('band', c.ban, K.out);
    K.body({ top: c.tank, sleeve: c.skin, shoulder: c.skin, fore: c.skin, hand: c.skin, pants: c.cov, shin: c.cov, shoe: c.boot, sole: 0x1c1612 });
    gScoop(K, c.skin, 1.35);
    K.poly([[0.03, 1.16], [0.085, 1.15], [0.09, 1.2], [0.04, 1.215]], false, 0.003, 0x8d9197);                    // a grease smudge
    K.ring(0.962, 1.046, 0.017, c.cov, null, { hip: true, edge: 0.005, nv: 2 });                                  // the top half rolled down to the waist
    const z = K.at(1.0, 0, 0.017, true)[2];
    K.box([0, 1.002, z + 0.012], 0.078, 0.052, 0.03, c.covD, HP);                                                  // ... and its sleeves knotted in front
    [1, -1].forEach((sd) => K.box([sd * 0.042, 0.925, z + 0.006], 0.05, 0.13, 0.02, c.cov, HP, null, [0.06, 0, sd * 0.22]));
    K.ring(0.9, 0.942, 0.012, c.belt, LL.leather, { hip: true });                                                 // tool belt, pouches, a wrench
    [[1.15, 0.062, 0.09], [-1.0, 0.05, 0.075], [-2.0, 0.06, 0.08]].forEach((d) => K.box(K.at(0.895, d[0], 0.03, true), d[1], d[2], 0.045, mixHex(c.belt, 0x000000, 0.2), HP, LL.leather, [0, d[0], 0]));
    const w = K.at(0.85, -1.5, 0.052, true); K.box(w, 0.012, 0.2, 0.02, 0xb9c0c8, HP, LL.steel, [0.1, 0, 0]); K.box([w[0], w[1] + 0.108, w[2] + 0.012], 0.014, 0.04, 0.046, 0xb9c0c8, HP, LL.steel, [0.1, 0, 0]);
    K.limb(1, 'fp', 0.72, 0.98, 0.006, 0xe9e2d2); K.limb(-1, 'fp', 0.8, 0.99, 0.006, 0x2a2622, LL.leather);        // a wrist wrap, a glove cuff
    K.limb2('tp', 0.62, 0.9, 0.005, c.covD); K.stripe('tp', 0.08, 0.34, 0.012, c.covD, null, 0.5);                  // knee patches, cargo pockets
    gBoots(K, c.boot, 0.6, LL.leather, c.covD);
    return K.done({ build: 0.93, height: 0.955, accent: LA_ACCENT.sunny });
  }

  // ---- the JACKALS (east-side scrapyard gang): open vests with the mark on the back, rust-orange bandanas or welding masks,
  // inked arms, boots. heavy = the scrap-armoured bruiser; shield = a welder with a padded arm (the shield itself is HGun's).
  const JK = [
    { b: 'avg', skin: 2, hair: ['buzz', 0x1a120c], gear: 'faceBand', vest: 'denim', under: 'tank', pants: 0x2e3f5c, tat: 1 },
    { b: 'broad', skin: 4, hair: ['bald'], gear: 'weldUp', vest: 'leather', under: 'bare', pants: 0x1c1c20, beard: 0x120d0a, tat: 3, glove: 1 },
    { b: 'lean', skin: 1, hair: ['mohawk', 0x7a2f12], gear: 'goggles', vest: 'denim', under: 'tee', pants: 0x4a4336, tat: 2 },
    { b: 'heavy', skin: 3, hair: ['short', 0x24170f], gear: 'headBand', vest: 'leather', under: 'rust', pants: 0x2e3f5c, beard: 0x24170f, tat: 1 },
    { b: 'fem', skin: 2, hair: ['braids', 0x120d0a], gear: 'faceBand', vest: 'leather', under: 'tank', pants: 0x1c1c20, tat: 2, glove: 1 },
    { b: 'avg', skin: 5, hair: ['top', 0x120d0a], gear: 'weldDown', vest: 'canvas', under: 'tee', pants: 0x4a4336, tat: 0, glove: 1 },
    { b: 'broad', skin: 0, hair: ['slick', 0x6d4a2a], gear: 'headBand', vest: 'denim', under: 'bare', pants: 0x1c1c20, beard: 0x6d4a2a, tat: 3 },
    { b: 'lean', skin: 3, hair: ['buzz', 0x120d0a], gear: 'rag', vest: 'canvas', under: 'tank', pants: 0x2e3f5c, tat: 1 },
  ];
  const JK_SCALE = { avg: [1.0, 1.0], lean: [0.97, 1.02], broad: [1.03, 1.01], heavy: [1.04, 0.985], fem: [0.93, 0.95], femS: [0.92, 0.97], huge: [1.04, 1.07] };
  function laJackal(v, fl, P) { // P: another gang's palette on the same cut { O, mark, vests, pants }
    const d = JK[v], heavy = fl.heavy, bn = heavy ? 'huge' : fl.shield ? 'broad' : d.b, K = laKit(bn), S = BN.spine, HP = BN.hips, skin = SKIN[d.skin], O = P ? P.O : 0xd9722c, ink = inkOf(skin);
    const gear = heavy || fl.shield ? 'weldDown' : d.gear, VC = (P ? P.vests : { denim: [0x3d5c84, null], leather: [0x1c1b1d, LL.leather], canvas: [0x6b4a2c, null] })[d.vest], PN = P ? P.pants[v % P.pants.length] : d.pants;
    laHead({ skin: skin, hair: d.hair[1], style: gear === 'rag' ? null : d.hair[0], brows: 0x1a120c, beard: d.beard, tip: d.hair[0] === 'mohawk' ? mixHex(skin, 0x1a120c, 0.35) : undefined, lips: K.fem ? 0x9c4a44 : 0 }, K.out);
    if (gear === 'faceBand') laFaceMask(O, K.out, null, true);
    else if (gear === 'headBand') laBandana('band', O, K.out);
    else if (gear === 'rag') laBandana('rag', O, K.out);
    else if (gear === 'weldUp' || gear === 'weldDown') laWeldMask(0x7d6a58, K.out, gear === 'weldUp');
    else if (gear === 'goggles') laShades('goggles', 0xff9a3a, 0x6b4a2c, K.out);
    const UC = { tank: 0xe4e0d6, tee: 0x222226, rust: P ? 0x5a1016 : 0x9c4a1e, bare: skin }[d.under], sleeved = d.under === 'tee' || d.under === 'rust';
    K.body({ top: UC, sleeve: skin, shoulder: sleeved ? UC : skin, fore: skin, hand: d.glove ? 0x2a2622 : skin, pants: PN, shin: PN, shoe: 0x2a2018, sole: 0x0c0a08 });
    if (gear === 'weldUp' || gear === 'weldDown' || gear === 'goggles') { // no bandana on the head: it is round the neck
      K.P(tubeProf([0, 1.45, -0.004], [0, 1.502, -0.002], [[0, 0.084], [1, 0.064]], 10, O, S)); K.poly([[-0.062, 1.452], [0.062, 1.452], [0, 1.365]], false, 0.013, O); }
    if (sleeved) K.limb2('up', 0, 0.42, 0.007, UC, null, 3);
    if (d.under === 'tank') gScoop(K, skin, 1.34);
    if (d.under === 'bare') { K.poly([[0.008, 1.33], [0.075, 1.345], [0.07, 1.33], [0.012, 1.3]], false, 0.0035, ink, null, { m: true }); K.poly([[-0.008, 1.3], [0.008, 1.3], [0, 1.2]], false, 0.0035, ink); } // a small chest piece
    gVest(K, VC[0], VC[1]);
    (P ? P.mark : gJackalMark)(K, 0.0135, 1, 1.13);
    if (d.vest === 'leather') { [1, -1].forEach((sd) => [0, 1, 2].forEach((i) => K.box(K.at(1.445, sd * (1.0 + i * 0.22), 0.012), 0.012, 0.01, 0.012, 0xb9c0c8, S, LL.steel)));
      K.poly([[0.075, 1.2], [0.135, 1.2], [0.135, 1.208], [0.075, 1.208]], false, 0.014, 0xb9c0c8, LL.steel, { m: true }); }   // studs, zip pockets
    else { K.poly([[0.068, 1.262], [0.134, 1.262], [0.134, 1.33], [0.068, 1.33]], false, 0.0145, mixHex(VC[0], 0x000000, 0.16), null, { m: true });
      K.poly([[0.066, 1.318], [0.136, 1.318], [0.136, 1.338], [0.066, 1.338]], false, 0.0165, mixHex(VC[0], 0xffffff, 0.08), null, { m: true }); }  // chest pockets with flaps
    K.limb(1, 'up', 0.52, 0.66, 0.006, O);                                                                       // the gang's arm band
    if (d.tat & 1) { K.limb(-1, 'fp', 0.06, 0.82, 0.003, ink, null, null, 3); K.limb(-1, 'up', 0.6, 0.66, 0.003, ink); K.limb(-1, 'up', 0.7, 0.74, 0.003, ink); }
    if (d.tat & 2) { K.limb(1, 'fp', 0.1, 0.5, 0.003, ink, null, null, 2); K.limb(-1, 'up', 0.16, 0.5, 0.003, ink, null, arcS(-1, 0.9, 2.3), 2); }
    if (d.glove) K.limb2('fp', 0.86, 1.0, 0.005, 0x1c1b1d, LL.leather);
    gBelt(K, 0x16110d, 0xa8adb3);
    for (let i = 0; i < 6; i++) { const a = -0.7 - i * 0.16; K.box(K.at(0.985 - Math.sin(i / 5 * PI_) * 0.07, a, 0.014, true), 0.012, 0.009, 0.012, 0xb9c0c8, HP, LL.steel, [0, a, i % 2 ? 0.5 : -0.5]); } // a wallet chain
    K.limb2('tp', 0.74, 0.96, 0.004, mixHex(PN, 0xffffff, 0.1));                                             // worn knees
    gBoots(K, 0x2a2018, 0.55);
    if (heavy) { // scrap armour: road-sign pauldrons, a manhole lid on the chest, tyre-tread arms, shin plates
      const R = P ? 0x3a2a2c : 0x7a5a44, Y = P ? P.O : 0xe0a81e;
      gPauldrons(K, 0.112, Y, R, LL.rust, 0.3);
      K.plate([1.1, -0.82], [1.1, 0.82], [1.385, 0.72], [1.385, -0.72], 0.032, R, LL.rust, { nu: 5, nv: 3, edge: 0.012 });
      [-0.07, 0, 0.07].forEach((x) => K.poly([[x - 0.03, 1.15], [x - 0.006, 1.15], [x + 0.03, 1.33], [x + 0.006, 1.33]], false, 0.036, Y, [0.3, 0.1]));
      K.limb2('fp', 0.1, 0.86, 0.014, 0x1a1a1a, LL.rubber, 3); K.limb2('sp', 0.08, 0.6, 0.016, R, LL.rust, 3);
      gKnees(K, R, LL.rust);
    } else if (fl.shield) { K.limb(1, 'fp', 0.05, 0.9, 0.014, 0x1a1a1a, LL.rubber, null, 3); K.limb(1, 'up', 0.3, 0.9, 0.012, 0x7a5a44, LL.rust, null, 3); gKnees(K, 0x3a3530, LL.rubber); }
    const sc = JK_SCALE[bn];
    return K.done({ build: sc[0], height: sc[1], accent: P ? P.accent : LA_ACCENT.jackal });
  }
  // ---- LOS DIABLOS (chapter 7), Rico Vega's gang: the same cut in black and blood red, a horned mark on the back
  function gDiabloMark(K, lift, s, y0) {
    const R = 0xe02432, B = 0x0d0b0c, p = (x, y) => [x * s, y0 + y * s];
    K.poly([p(-0.07, 0.15), p(0.07, 0.15), p(0.045, 0.03), p(0, -0.012), p(-0.045, 0.03)], true, lift, R);
    [1, -1].forEach((sd) => { K.poly([p(sd * 0.07, 0.14), p(sd * 0.03, 0.15), p(sd * 0.09, 0.25)], true, lift, R);
      K.poly([p(sd * 0.054, 0.118), p(sd * 0.012, 0.088), p(sd * 0.05, 0.09)], true, lift + 0.0022, B); });
    [-0.024, -0.008, 0.008, 0.024].forEach((x) => K.poly([p(x - 0.006, 0.055), p(x + 0.006, 0.055), p(x, 0.032)], true, lift + 0.0022, B));
  }
  const DIABLO = { O: 0xb3121c, mark: gDiabloMark, accent: 0xe02432, vests: { denim: [0x1c1d23, null], leather: [0x241012, LL.leather], canvas: [0x33343b, null] }, pants: [0x1c1c20, 0x3a3328, 0x23262e, 0x15161a] };
  function laDiablo(v, fl) { return laJackal((v + 3) % 8, fl, DIABLO); }
  // ---- RICO VEGA, 38, the boss of Los Diablos: an oxblood jacket over an open black shirt, a gold chain, a watch, slicked hair
  function laRico() {
    const K = laKit('broad'), S = BN.spine, skin = 0xb0764a, J = 0x4a0d14, SH = 0x0e0e11, GO = 0xe2b64a, ink = inkOf(skin);
    laHead({ skin: skin, hair: 0x0f0b09, style: 'slick', beard: 0x1a120c, brows: 0x120c08, earring: GO }, K.out);
    K.body({ top: J, sleeve: J, fore: J, hand: skin, pants: SH, shin: SH, shoe: 0x0b0b0c, sole: 0x050505 }, { shoe: LL.patent });
    gJacket(K, { shirt: SH, lapel: 0x2e070c, lapelL: LL.satin, tie: 'none', jacket: J, btn: 0x0a0a0a, cuffs: SH });
    K.poly([[0, 1.24], [0.05, 1.46], [-0.05, 1.46]], false, 0.012, skin); K.poly([[0.004, 1.33], [0.03, 1.41], [-0.012, 1.4]], false, 0.0135, ink);     // the open collar, the edge of a tattoo
    K.chain(1.47, 1.33, 0.8, 16, 0.017, GO, LL.gold); K.box(K.at(1.318, 0, 0.022), 0.03, 0.04, 0.01, GO, S, LL.gold);
    K.limb(1, 'fp', 0.86, 0.93, 0.008, GO, LL.gold); gBelt(K, 0x0c0c0d, GO, LL.leather, LL.gold);
    [1, -1].forEach((sd) => { const m = K.seg(sd, 'fp'); K.box([m[1][0], BIND.wristY - 0.058, 0.03], 0.05, 0.014, 0.026, GO, m[2], LL.gold); });
    return K.done({ build: 1.03, height: 1.02, accent: LA_ACCENT.rico });
  }

  // ---- chapter 8 (both invented): VICTOR BEN-DAVID, an older man: silver hair combed back, a black suit, a white shirt, a dark tie, a heavy
  // gold watch on the left wrist. AVI CASTEL: cropped dark hair, stubble, a sand linen jacket over an open black shirt, a thin gold chain.
  function laVictor() {
    const K = laKit('avg'), skin = 0xe0ad88, BK = 0x121216, W = 0xf3f1ec, GO = 0xe2b64a;
    laHead({ skin: skin, hair: 0xbdbab4, style: 'slick', brows: 0x8d8982, stubble: 0xa9a59d }, K.out);
    K.body({ top: BK, sleeve: BK, fore: BK, hand: skin, pants: BK, shin: BK, shoe: 0x0b0b0c, sole: 0x050505 }, { shoe: LL.patent });
    gJacket(K, { shirt: W, lapel: 0x0a0a0c, lapelL: LL.satin, tie: 'tie', tieCol: 0x23232a, tieL: LL.satin, jacket: BK, btn: 0x0a0a0b, cuffs: W, square: W });
    K.limb(1, 'fp', 0.85, 0.94, 0.01, GO, LL.gold); { const m = K.seg(1, 'fp'); K.box([m[1][0], BIND.wristY + 0.024, 0.036], 0.034, 0.032, 0.012, 0x10131a, m[2], LL.visor); }   // the watch and its dark face
    gBelt(K, 0x0c0c0d, GO, LL.leather, LL.gold);
    return K.done({ build: 1.02, height: 0.985, accent: 0xd8b45a });
  }
  function laCastel() {
    const K = laKit('broad'), S = BN.spine, skin = 0xc99468, J = 0xb9a888, SH = 0x0f0f12, GO = 0xe2b64a;
    laHead({ skin: skin, hair: 0x1c1714, style: null, brows: 0x15110e, stubble: 0x2a2420 }, K.out); kmHair('slick', 0x1c1714, skin, K.out);
    K.body({ top: J, sleeve: J, fore: J, hand: skin, pants: 0x1a1c22, shin: 0x1a1c22, shoe: 0x2a1c12, sole: 0x0a0806 }, { shoe: LL.leather });
    gJacket(K, { shirt: SH, lapel: 0xa59676, tie: 'none', jacket: J, btn: 0x6a5a40, cuffs: SH });
    K.poly([[0, 1.25], [0.046, 1.46], [-0.046, 1.46]], false, 0.012, skin);                                              // the open collar
    K.chain(1.47, 1.35, 0.8, 16, 0.011, GO, LL.gold);
    K.limb(1, 'fp', 0.87, 0.93, 0.007, 0xc8ccd2, LL.steel); gBelt(K, 0x2a1c12, 0xc8ccd2, LL.leather, LL.steel);
    return K.done({ build: 1.03, height: 1.0, accent: 0xc8b8ff });
  }

  // ---- AVI CASTEL'S MEN (chapter 8): street toughs from home. Tracksuits with a double stripe, nylon bombers, hoods, plain tees, a leather
  // jacket; cropped hair, caps, thin chains, a small bag across the chest. No gang colours, no mark. heavy = a big man in a motorbike helmet and a vest
  // cropped hair in three layers: the top, a faded side, the shadow at the nape. Shells sit clear of the skull so no skin shows through
  function kmHair(kind, col, skin, out) {
    if (!kind || kind === 'bald') return; const e0 = (a) => PI_ * (0.27 + 0.13 * smooth01(azw(a) / 0.34)), mid = (a) => lerp(e0(a), C2_FADE(a), 0.62), top = kind === 'buzz' ? 1.034 : kind === 'slick' ? 1.062 : 1.054, side = kind === 'slick' ? col : mixHex(col, skin, kind === 'buzz' ? 0.2 : 0.14);
    if (kind === 'slick') { out.push(headShell(0, PI_ * 2, 24, 0, (a) => lerp(e0(a), C2_FADE(a) * 1.03, 0.94), 8, (a) => lerp(1.05, 1.085, backW(a)), col), headRim((a) => lerp(e0(a), C2_FADE(a) * 1.03, 0.94), 1.05, 1.012, col, 24)); return; }
    const bk = (s0, s1) => (a) => lerp(s0, s1, smooth01(backW(a) * 1.7 - 0.35)); // (the skull stands out further behind the ears)
    out.push(headShell(0, PI_ * 2, 24, 0, e0, 6, bk(top, top + 0.022), col), headShell(0, PI_ * 2, 24, e0, mid, 3, bk(1.03, 1.068), side), headShell(0, PI_ * 2, 24, mid, C2_FADE, 3, bk(1.02, 1.062), mixHex(col, skin, 0.3)), headRim(e0, top, 1.028, col, 24));
    if (kind === 'crop') { const r = rng(5150), hi = mixHex(col, 0x4a3524, 0.3); [-0.056, -0.04, -0.024, -0.008, 0.008, 0.024, 0.04, 0.056].forEach((x, i) => { const len = 0.015 + ((i * 5) % 4) * 0.002, ax = Math.abs(x); out.push(skinned(xf(box(0, 0, 0, 0.0165, len, 0.011, i % 4 === 2 ? hi : col), [x, 1.698 - len / 2 - ax * ax * 3.2, 0.1035 - ax * ax * 7.5], [0.16, x * 5.2, r() * 0.06]), BN.head)); }); }
  }
  const KM = [
    { b: 'broad', skin: 2, hair: ['buzz', 0x17110d], stub: 1, fit: 'track', col: 0x15171c, trim: 0xe9e9e6, chain: 1 },
    { b: 'avg', skin: 1, hair: ['crop', 0x1c1410], beard: 0x17110d, fit: 'bomber', col: 0x2f3a2c, under: 0xdedad0, pants: 0x27364e, bag: 1 },
    { b: 'lean', skin: 3, hair: ['buzz', 0x120d0a], stub: 1, fit: 'hood', col: 0x565a62, pants: 0x17181c, cap: 0x101114 },
    { b: 'broad', skin: 1, hair: ['bald'], beard: 0x2a1c12, fit: 'tee', col: 0x111216, pants: 0x3a3c40, tat: 1, chain: 1 },
    { b: 'avg', skin: 2, hair: ['crop', 0x120d0a], stub: 1, fit: 'track', col: 0x1b2a4a, trim: 0xe9e9e6, bag: 1 },
    { b: 'heavy', skin: 1, hair: ['slick', 0x17110d], stub: 1, fit: 'leather', col: 0x1d1512, under: 0x3a3b41, pants: 0x1c1f27, chain: 1 },
    { b: 'lean', skin: 4, hair: ['crop', 0x120d0a], fit: 'bomber', col: 0x14151a, under: 0x84878f, pants: 0x2c2d31, cap: 0x2a3550 },
    { b: 'avg', skin: 0, hair: ['buzz', 0x5a4028], beard: 0x5a4028, fit: 'hood', col: 0x2b3526, pants: 0x27364e, bag: 1 },
  ];
  function laKasman(v, fl, TB, ACC) {
    const d = (TB || KM)[v], heavy = fl.heavy, bn = heavy ? 'huge' : d.b, K = laKit(bn), S = BN.spine, H = BN.head, skin = SKIN[d.skin], fit = heavy ? 'hood' : d.fit, C = heavy ? 0x1b1c20 : d.col, DK = mixHex(C, 0x000000, 0.28), LT = mixHex(C, 0xffffff, 0.12), ST = 0xb9c0c8;
    const PN = fit === 'track' ? C : heavy ? 0x1c1d22 : d.pants, open = fit === 'bomber' || fit === 'leather', L = fit === 'leather' ? LL.leather : fit === 'bomber' || fit === 'track' ? [0, 0.16] : null, SH = heavy ? 0x0b0b0c : fit === 'leather' ? 0x17120e : v % 3 === 2 ? 0x202126 : 0xe6e5e0;
    laHead({ skin: skin, hair: d.hair[1], style: null, brows: 0x17110d, beard: heavy ? 0 : d.beard, stubble: d.stub ? 0x1a130e : 0 }, K.out); if (!d.cap && !heavy) kmHair(d.hair[0], d.hair[1], skin, K.out);
    if (heavy) laHelmet('full', 0x121317, K.out, 0xc8ccd2);
    else if (d.cap) { // a baseball cap: hair at the sides and the nape, the crown, the peak, the button
      const PK = mixHex(d.cap, 0xffffff, 0.1), low = (a) => lerp(1.16, 1.62, backW(a)); K.out.push(headShell(0, PI_ * 2, 24, (a) => low(a) - 0.12, (a) => C2_FADE(a) * lerp(1, 1.02, backW(a)), 3, (a) => lerp(1.03, 1.066, smooth01(backW(a) * 1.7 - 0.35)), mixHex(d.hair[1], skin, 0.18)));
      K.out.push(headShell(0, PI_ * 2, 24, 0, low, 6, 1.115, d.cap), headRim(low, 1.115, 1.03, mixHex(d.cap, 0x000000, 0.35), 24));
      const pk = []; for (let i = -4; i <= 4; i++) { const u = i / 4, q = headPoint(u * 0.98, 1.16, 1.08); pk.push([q[0], q[1] + 0.004, q[2] - 0.004, q[0] * 0.96, q[1] - 0.014 - 0.012 * u * u, q[2] + 0.085 * (1 - 0.5 * u * u)]); }
      for (let i = 0; i < 8; i++) { const a = pk[i], b = pk[i + 1]; K.out.push(skinned(hexa([[a[0], a[1] - 0.006, a[2]], [b[0], b[1] - 0.006, b[2]], [b[0], b[1] + 0.004, b[2]], [a[0], a[1] + 0.004, a[2]], [a[3], a[4] - 0.005, a[5]], [b[3], b[4] - 0.005, b[5]], [b[3], b[4] + 0.003, b[5]], [a[3], a[4] + 0.003, a[5]]], PK, 'k'), H)); }
      K.out.push(ball([0, 1.744, -0.002], 0.008, PK, H, 1.3, 0.6, 1.3, 6, 3)); }
    const tee = fit === 'tee';
    K.body({ top: open ? d.under : C, sleeve: tee ? skin : C, shoulder: C, fore: tee ? skin : C, hand: heavy ? 0x0c0c0e : skin, pants: PN, shin: PN, shoe: SH, sole: SH === 0xe6e5e0 ? 0xc9c7c0 : 0x0a0806 }, { top: open ? null : L, sleeve: tee ? null : L, fore: tee ? null : L });
    if (tee) { K.limb2('up', 0, 0.44, 0.007, C, null, 3); const ink = inkOf(skin); if (d.tat) { K.limb(-1, 'fp', 0.06, 0.86, 0.003, ink, null, null, 3); K.limb(-1, 'up', 0.56, 0.66, 0.003, ink); K.limb(-1, 'up', 0.72, 0.76, 0.003, ink); K.limb(1, 'fp', 0.2, 0.5, 0.003, ink, null, null, 2); } }
    if (fit === 'track') { // the zip, the stand-up collar, two stripes down the sleeves and the legs, a waistband
      K.poly([[-0.004, 1.02], [0.004, 1.02], [0.004, 1.44], [-0.004, 1.44]], false, 0.0045, ST, LL.steel);
      K.P(tubeProf([0, 1.442, -0.004], [0, 1.497, -0.004], [[0, 0.086], [1, 0.072]], 12, DK, S), L);
      for (const w of [[-0.13, 0.055], [0.13, 0.055]]) for (const s of ['up', 'fp', 'tp', 'sp']) [1, -1].forEach((sd) => K.limb(sd, s, 0.02, 0.98, 0.0045, d.trim, null, Object.assign({ seg: 1 }, arcS(sd, PI_ / 2 + w[0] - w[1], PI_ / 2 + w[0] + w[1]))));
      K.ring(0.985, 1.03, 0.008, DK, null, { hip: true }); K.limb2('fp', 0.92, 1.0, 0.006, DK);
    } else if (open) { // an open jacket over a tee: panels, ribbed hem and cuffs, a zip each side
      gVest(K, C, L, 0.4); K.ring(0.955, 1.0, 0.012, DK, null, { hip: true }); K.limb2('fp', 0.9, 1.0, 0.007, DK, fit === 'leather' ? LL.leather : null);
      K.P(tubeProf([0, 1.436, -0.02], [0, 1.492, -0.02], [[0, 0.096], [1, 0.078]], 12, fit === 'leather' ? LT : DK, S), L);
      if (fit === 'leather') K.poly([[0.075, 1.2], [0.135, 1.2], [0.135, 1.208], [0.075, 1.208]], false, 0.014, ST, LL.steel, { m: true }); else K.limb(1, 'up', 0.42, 0.62, 0.007, LT, null, arcS(1, 0.9, 2.2), 1);
      if (!d.chain || true) gBelt(K, 0x16110d, 0xa8adb3);
    } else if (fit === 'hood') { // the hood lies on the back, two cords, a front pocket
      K.P(tubeProf([0, 1.42, -0.03], [0, 1.5, -0.052], [[0, 0.112], [0.6, 0.104], [1, 0.082]], 12, DK, S));
      if (!heavy) { [1, -1].forEach((sd) => K.box(K.at(1.36, sd * 0.28, 0.01), 0.007, 0.13, 0.007, 0xe4e2dc, S)); K.poly([[0, 1.06], [0.115, 1.06], [0.09, 1.17], [0, 1.17]], false, 0.012, LT, null, { m: true }); }
      K.ring(0.985, 1.03, 0.01, DK, null, { hip: true }); K.limb2('fp', 0.92, 1.0, 0.006, DK);
    } else gBelt(K, 0x16110d, 0xa8adb3);
    if (heavy) { gCarrier(K, 0x2a2c31, 0x3a3d44); gKnees(K, 0x232429, [0, 0.15]); K.limb2('fp', 0.1, 0.86, 0.013, 0x22242a, LL.plate, 3); gBoots(K, 0x0b0b0c, 0.5, LL.leather); }
    else {
      if (d.chain) K.chain(1.46, fit === 'track' ? 1.4 : 1.36, 0.7, 14, 0.009, 0xc8ccd2, LL.steel);
      if (d.bag) { // a small bag across the chest and its strap over the left shoulder
        K.plate([1.17, 0.5], [1.13, 0.72], [1.462, 1.35], [1.468, 1.0], 0.02, 0x0f1013, null, { nu: 2, nv: 5 }); K.plate([1.13, -0.95], [1.09, -0.72], [1.16, 0.62], [1.2, 0.5], 0.018, 0x0f1013, null, { nu: 5, nv: 1 });
        K.box(K.at(1.15, 0.12, 0.05), 0.17, 0.115, 0.055, 0x17181c, S, [0, 0.12], [0, 0.12, 0.12]); K.box(K.at(1.175, 0.12, 0.08), 0.13, 0.006, 0.006, ST, S, LL.steel, [0, 0.12, 0.12]); }
      if (fit !== 'track') K.limb2('tp', 0.74, 0.96, 0.004, mixHex(PN, 0xffffff, 0.08));
    }
    const sc = heavy ? [1.05, 1.07] : JK_SCALE[bn];
    return K.done({ build: sc[0], height: sc[1], accent: ACC || LA_ACCENT.kasman });
  }

  // ---- chapter 9 (all invented): SHLOMI "THE SCORPION" AZULAY, 43: a heavy man with a shaved head and a short dark beard, a white linen shirt with
  // the sleeves rolled, a thick gold chain, a red scorpion inked on the right forearm. HIS LIEUTENANT: the biggest man in the yard, a black vest
  // top, the same mark on the left arm. HIS MEN: the builder of Castel's men with a wardrobe of their own - black and wine red, one red stripe.
  const SCM = [
    { b: 'broad', skin: 2, hair: ['buzz', 0x120d0a], stub: 1, fit: 'track', col: 0x121316, trim: 0xb3202a, chain: 1 },
    { b: 'avg', skin: 1, hair: ['crop', 0x17110d], beard: 0x17110d, fit: 'bomber', col: 0x4a1218, under: 0x16171b, pants: 0x17181c },
    { b: 'lean', skin: 3, hair: ['buzz', 0x120d0a], stub: 1, fit: 'hood', col: 0x1a1b20, pants: 0x101114, cap: 0x5a1219 },
    { b: 'broad', skin: 1, hair: ['bald'], beard: 0x1c130d, fit: 'tee', col: 0x0f1013, pants: 0x25262b, tat: 1, chain: 1 },
    { b: 'avg', skin: 2, hair: ['crop', 0x120d0a], stub: 1, fit: 'track', col: 0x4a1218, trim: 0xe6e3dc, bag: 1 },
    { b: 'heavy', skin: 1, hair: ['slick', 0x17110d], stub: 1, fit: 'leather', col: 0x15100e, under: 0x5a1219, pants: 0x16171c, chain: 1 },
    { b: 'lean', skin: 4, hair: ['crop', 0x120d0a], fit: 'bomber', col: 0x101114, under: 0x8a1a22, pants: 0x1f2024, cap: 0x101114 },
    { b: 'avg', skin: 0, hair: ['buzz', 0x4a3524], beard: 0x4a3524, fit: 'hood', col: 0x3a0f14, pants: 0x191a1f, bag: 1 },
  ];
  function laScorp(v, fl) { return laKasman(v, fl, SCM, LA_ACCENT.scorp); }
  const scorpInk = (K, sd) => { const R0 = 0xb3202a; K.limb(sd, 'fp', 0.3, 0.62, 0.0035, R0, null, arcS(sd, 0.5, 1.9), 2); K.limb(sd, 'fp', 0.62, 0.7, 0.0035, R0, null, arcS(sd, 0.2, 2.2), 2); K.limb(sd, 'fp', 0.18, 0.3, 0.0035, R0, null, arcS(sd, 0.95, 1.45), 2); K.limb(sd, 'fp', 0.1, 0.18, 0.0035, R0, null, arcS(sd, 1.35, 1.75), 2); };
  function laShlomi() {
    const K = laKit('heavy'), S = BN.spine, skin = 0xc08a5e, W = 0xf1eee6, GO = 0xe2b64a, PN = 0x16171b;
    laHead({ skin: skin, hair: 0x15100c, style: null, beard: 0x1a120c, brows: 0x120c08 }, K.out);
    K.body({ top: W, sleeve: W, fore: skin, hand: skin, pants: PN, shin: PN, shoe: 0x8a6a48, sole: 0x2a1c10 }, { shoe: LL.leather });
    K.limb2('up', 0.86, 1.0, 0.009, mixHex(W, 0x000000, 0.1));                                                              // the rolled sleeves
    K.poly([[0, 1.2], [0.058, 1.465], [-0.058, 1.465]], false, 0.012, skin); K.P(tubeProf([0, 1.44, -0.012], [0, 1.5, -0.02], [[0, 0.1], [1, 0.084]], 12, W, S));   // the open collar
    for (const y of [1.06, 1.13]) K.box(K.at(y, 0, 0.004), 0.012, 0.012, 0.006, 0xd8d4c8, S);
    K.chain(1.465, 1.3, 0.82, 16, 0.019, GO, LL.gold); K.limb(-1, 'fp', 0.86, 0.94, 0.011, GO, LL.gold); scorpInk(K, 1); gBelt(K, 0x2a1c12, GO, LL.leather, LL.gold);
    return K.done({ build: 1.06, height: 1.0, accent: LA_ACCENT.scorp });
  }
  function laLieut() {
    const K = laKit('huge'), S = BN.spine, skin = 0xa9744c, BK = 0x0e0f12;
    laHead({ skin: skin, hair: 0x120d0a, style: null, brows: 0x120c08, stubble: 0x1a130e }, K.out);
    K.body({ top: BK, sleeve: skin, shoulder: skin, fore: skin, hand: skin, pants: 0x1b1c20, shin: 0x1b1c20, shoe: 0x0b0b0c, sole: 0x050505 }, {});
    K.limb2('up', 0, 0.1, 0.008, BK, null, 3); scorpInk(K, -1); K.limb(1, 'up', 0.5, 0.6, 0.0035, 0xb3202a); K.limb(1, 'up', 0.66, 0.7, 0.0035, 0xb3202a);
    K.chain(1.46, 1.37, 0.72, 14, 0.011, 0xc8ccd2, LL.steel); gBelt(K, 0x16110d, 0xa8adb3); gBoots(K, 0x0b0b0c, 0.5, LL.leather);
    return K.done({ build: 1.08, height: 1.06, accent: LA_ACCENT.scorp });
  }

  const O_TRIM = 0xd9722c;
  // ---- TOOTH, the Jackals' lieutenant: a head taller, a rust mohawk, a gold grill and chain, a leather cut over bare inked skin
  function laTooth() {
    const K = laKit('huge'), S = BN.spine, HP = BN.hips, skin = 0x8a5a3a, GO = 0xe8b93a, LE = 0x1b1a1c, ink = inkOf(skin);
    laHead({ skin: skin, hair: 0xc2501e, style: 'mohawk', tip: mixHex(skin, 0x120d0a, 0.4), brows: 0x120d0a, beard: 0x150f0b, grill: GO, earring: GO }, K.out);
    K.body({ top: skin, sleeve: skin, fore: skin, hand: skin, pants: 0x1c1c20, shin: 0x1c1c20, shoe: 0x241c16, sole: 0x0a0806 });
    K.poly([[0.008, 1.34], [0.12, 1.355], [0.1, 1.285], [0.014, 1.25]], false, 0.003, ink, null, { m: true });      // the chest piece: two wings and a blade
    K.poly([[-0.014, 1.24], [0.014, 1.24], [0, 1.12]], false, 0.003, ink);
    K.poly([[-0.07, 1.1], [0.07, 1.1], [0.05, 1.07], [-0.05, 1.07]], false, 0.003, ink);
    gVest(K, LE, LL.leather, 0.5);
    gJackalMark(K, 0.0135, 1.3, 1.1);
    [1, -1].forEach((sd) => { [0, 1, 2, 3].forEach((i) => K.box(K.at(1.447, sd * (0.95 + i * 0.2), 0.013), 0.015, 0.012, 0.015, 0xc9ced4, S, LL.steel));          // studded shoulders
      K.plate([1.2, sd * 0.52], [1.2, sd * 0.62], [1.43, sd * 0.76], [1.43, sd * 0.66], 0.0125, O_TRIM, null, { nu: 1, nv: 3 }); });                             // orange piping down the front edges
    K.chain(1.47, 1.3, 0.8, 16, 0.02, GO, LL.gold);
    K.box(K.at(1.285, 0, 0.022), 0.05, 0.06, 0.012, GO, S, LL.gold, [0, 0, PI_ / 4]);                               // the pendant: a gold nut
    [1, -1].forEach((sd) => { K.limb(sd, 'up', 0.1, 0.92, 0.003, ink, null, arcS(sd, 0.5, 2.6), 3); K.limb(sd, 'fp', 0.04, 0.6, 0.003, ink, null, null, 3);
      K.limb(sd, 'fp', 0.62, 0.97, 0.009, LE, LL.leather, null, 2); [0.7, 0.86].forEach((t) => K.limb(sd, 'fp', t - 0.02, t + 0.02, 0.013, 0xc9ced4, LL.steel));    // studded cuffs
      const m = K.seg(sd, 'fp'); K.box([m[1][0], BIND.wristY - 0.058, 0.03], 0.058, 0.02, 0.03, GO, m[2], LL.gold); });                                         // gold knuckles
    K.limb(1, 'up', 0.5, 0.64, 0.007, 0xd9722c);
    gBelt(K, 0x120e0b, GO, LL.leather, LL.gold);
    for (let i = 0; i < 7; i++) { const a = -0.6 - i * 0.15; K.box(K.at(0.985 - Math.sin(i / 6 * PI_) * 0.08, a, 0.016, true), 0.015, 0.011, 0.015, GO, HP, LL.gold, [0, a, i % 2 ? 0.5 : -0.5]); }
    gBoots(K, 0x241c16, 0.5);
    [1, -1].forEach((sd) => { const q = K.q(sd); K.box([q.a0[0], 0.04, 0.162], 0.086, 0.046, 0.05, 0x7d848c, sd > 0 ? BN.shinL : BN.shinR, LL.steel); });     // steel toe caps
    return K.done({ build: 1.06, height: 1.1, accent: LA_ACCENT.tooth });
  }

  // ---- the COBRAS (high-rise syndicate): black tracksuits with neon side stripes, satin bombers with the mark, the snake
  // half-mask on every face. shield = riot kit (helmet, smoked visor, pads); heavy = a closed helmet and neon-seamed plates.
  const CB = [
    { b: 'avg', skin: 1, hair: ['slick', 0x120d0a], suit: 'track' },
    { b: 'lean', skin: 3, hair: ['top', 0x120d0a], suit: 'bomber' },
    { b: 'fem', skin: 0, hair: ['pony', 0x120d0a], suit: 'track', tip: 0x2fd46a },
    { b: 'broad', skin: 4, hair: ['buzz', 0x120d0a], suit: 'bomber' },
    { b: 'avg', skin: 5, hair: ['bald'], suit: 'hood' },
    { b: 'fem', skin: 2, hair: ['bob', 0x16161c], suit: 'bomber' },
    { b: 'lean', skin: 2, hair: ['buzz', 0xd8d8d0], suit: 'track' },
    { b: 'broad', skin: 1, hair: ['top', 0x24170f], suit: 'hood' },
  ];
  function laCobra(v, fl) {
    const d = CB[v], heavy = fl.heavy, riot = fl.shield && !heavy, bn = heavy ? 'huge' : riot ? 'broad' : d.b, K = laKit(bn), S = BN.spine, H = BN.head, skin = SKIN[d.skin], G = 0x5dff7a, BK = 0x121316;
    const suit = heavy || riot ? 'armor' : d.suit, hood = suit === 'hood';
    laHead({ skin: skin, hair: d.hair[1], style: heavy || riot || hood ? null : d.hair[0], tip: d.tip, brows: 0x16100c, noMouth: 1 }, K.out);
    if (heavy) laHelmet('full', 0x14171a, K.out, G, LL.plate);
    else {
      laFaceMask(0x0c120e, K.out, [0.2, 0.36]);                                                                   // the snake mask: a neon rim, two fangs
      K.out.push(lk(headShell(-2.0, 2.0, 12, (a) => lerp(1.565, 1.425, Math.abs(a) / 2.0), (a) => lerp(1.612, 1.472, Math.abs(a) / 2.0), 1, 1.07, G), LL.neon));
      [1, -1].forEach((sd) => { const x = sd * 0.014; K.out.push(lk(skinned(hexa([[x - 0.002, 1.532, 0.098], [x + 0.002, 1.532, 0.098], [x + 0.008, 1.57, 0.098], [x - 0.008, 1.57, 0.098],
        [x - 0.002, 1.532, 0.107], [x + 0.002, 1.532, 0.107], [x + 0.007, 1.57, 0.11], [x - 0.007, 1.57, 0.11]], G), H), LL.neon)); });
      if (riot) laHelmet('riot', 0x16191c, K.out, undefined, LL.plate);
      if (hood) K.out.push(headShell(-PI_, PI_, 14, 0, (a) => lerp(0.92, 2.7, smooth01((Math.abs(a) - 0.45) / 0.6)), 6, 1.15, BK));
    }
    const top = suit === 'bomber' ? 0x13241b : suit === 'armor' ? 0x15171a : BK, TL = suit === 'bomber' ? LL.satin : null, light = suit === 'track' || suit === 'hood';
    K.body({ top: top, sleeve: top, fore: top, hand: suit === 'armor' ? 0x0c0c0e : skin, pants: BK, shin: BK, shoe: light ? 0xe9ebe6 : 0x0e0f10, sole: light ? G : 0x1d6b36 }, { top: TL, sleeve: TL, fore: TL });
    if (light) { // the tracksuit: zip, stand collar, glowing stripes down the arms and legs
      K.poly([[-0.004, 1.03], [0.004, 1.03], [0.004, 1.445], [-0.004, 1.445]], false, 0.004, 0x8a9096, LL.steel);
      K.P(tubeProf([0, 1.448, -0.004], [0, 1.506, -0.002], [[0, 0.08], [1, 0.068]], 10, BK, S)); K.P(tubeProf([0, 1.5, -0.002], [0, 1.511, -0.002], [[0, 0.07], [1, 0.069]], 10, G, S), LL.neonLo);
      K.stripe('up', 0.03, 1.0, 0.0045, G, LL.neon, 0.17); K.stripe('fp', 0, 0.86, 0.0045, G, LL.neon, 0.19); K.stripe('tp', 0.06, 1.0, 0.0045, G, LL.neon, 0.13); K.stripe('sp', 0, 0.88, 0.0045, G, LL.neon, 0.17);
      K.limb2('fp', 0.88, 1.0, 0.005, 0x0b0c0e); K.ring(0.99, 1.04, 0.006, 0x0b0c0e, null, { hip: true });
      gCobraMark(K, 0.004, 0.72, 1.17);
      if (hood) { const hd = new T.TorusGeometry(0.1, 0.04, 5, 10, PI_ * 1.25); hd.rotateX(PI_ / 2); hd.rotateY(PI_ * 1.125); hd.scale(1.05, 1, 0.9); hd.translate(0, 1.455, -0.022); K.P(skinned(prep(hd, BK), S)); }
    } else if (suit === 'bomber') { // satin bomber over a black tee: ribbed neon cuffs, hem and collar, the mark on the back
      K.poly([[0, 1.1], [0.05, 1.45], [-0.05, 1.45]], false, 0.004, 0x0c0c0e);
      K.poly([[-0.004, 1.03], [0.004, 1.03], [0.01, 1.1], [-0.01, 1.1]], false, 0.005, 0x8a9096, LL.steel);
      K.P(tubeProf([0, 1.446, -0.004], [0, 1.492, -0.002], [[0, 0.086], [1, 0.078]], 10, G, S, { th0: 0.5, th1: PI_ * 2 - 0.5 }), LL.neonLo);
      K.limb2('fp', 0.88, 1.0, 0.006, G, LL.neonLo); K.ring(0.985, 1.04, 0.008, G, LL.neonLo, { hip: true });
      gCobraMark(K, 0.004, 1.0, 1.12);
      K.stripe('tp', 0.06, 1.0, 0.0045, G, LL.neon, 0.1, [1]); K.stripe('sp', 0, 0.88, 0.0045, G, LL.neon, 0.13, [1]);
      K.box(K.at(1.3, 0.62, 0.006), 0.03, 0.03, 0.006, G, S, LL.neonLo, [0, 0.62, PI_ / 4]);
    } else { // armour
      gCarrier(K, 0x1c1f23, G, LL.neon, LL.plate);
      gPauldrons(K, heavy ? 0.118 : 0.094, 0x1c1f23, 0x1c1f23, LL.plate);
      K.limb2('fp', 0.1, 0.86, 0.013, 0x1c1f23, LL.plate, 3); K.limb2('sp', 0.08, 0.62, 0.014, 0x1c1f23, LL.plate, 3); gKnees(K, 0x1c1f23, LL.plate);
      K.limb2('fp', 0.86, 0.9, 0.015, G, LL.neon); K.limb2('sp', 0.62, 0.655, 0.016, G, LL.neon); K.limb2('up', 0.46, 0.5, 0.006, G, LL.neon);
      if (heavy) { K.limb2('up', 0.5, 0.95, 0.014, 0x1c1f23, LL.plate, 2); K.limb2('tp', 0.14, 0.82, 0.016, 0x1c1f23, LL.plate, 3); K.limb2('tp', 0.82, 0.85, 0.018, G, LL.neon);
        K.ring(0.9, 1.035, 0.018, 0x1c1f23, LL.plate, { hip: true, edge: 0.006, nv: 2 }); K.poly([[-0.005, 1.08], [0.005, 1.08], [0.005, 1.28], [-0.005, 1.28]], false, 0.03, G, LL.neon);
        K.P(tubeProf([0, 1.43, -0.008], [0, 1.52, -0.006], [[0, 0.125], [1, 0.1]], 12, 0x1c1f23, S), LL.plate); }
      gBelt(K, 0x0c0c0d, 0x3c3e42);
    }
    if (suit !== 'armor') gBoots(K, light ? 0xe9ebe6 : 0x0e0f10, 0.86, [0, 0.1]);
    else gBoots(K, 0x0e0f10, 0.6, LL.leather);
    const sc = heavy ? [1.05, 1.08] : JK_SCALE[bn];
    return K.done({ build: sc[0], height: sc[1], accent: LA_ACCENT.cobra });
  }

  // ---- QUEEN, the Cobras' boss: an emerald satin suit piped in neon, gold aviators, a long black ponytail with green tips
  function laQueen() {
    const K = laKit('femS'), S = BN.spine, skin = 0xd9a27a, E = 0x0c6146, G = 0x5dff7a, GO = 0xe2b64a, BK = 0x0d0e10, SA = LL.satin, SI = LL.silk;
    laHead({ skin: skin, hair: 0x0b0a0c, style: 'ponyLong', tip: 0x2fd46a, lips: 0x9e1b2e, earring: GO, brows: 0x0b0a0c }, K.out); laShades('aviator', 0x1a1408, GO, K.out);
    K.out.push(lk(tubeProf([0, 1.49, -0.003], [0, 1.507, -0.003], [[0, 0.055], [1, 0.054]], 10, GO, BN.head), LL.gold));                 // a gold choker
    K.body({ top: E, sleeve: E, fore: E, hand: skin, pants: E, shin: E, shoe: BK, sole: GO }, { top: SI, sleeve: SI, fore: SI, pants: SI, shin: SI, shoe: LL.patent });
    K.poly([[0, 1.2], [0.07, 1.455], [-0.07, 1.455]], false, 0.004, skin);                                          // a deep V, a black silk camisole
    K.poly([[0, 1.2], [0.04, 1.335], [-0.04, 1.335]], false, 0.0055, BK, SA);
    gJacket(K, { lapel: BK, lapelL: SA, pipe: G, pipeL: LL.neon, jacket: E, jacketL: SI, v: 1.2, btn: GO, btnL: LL.gold });
    [1, -1].forEach((sd) => K.box([sd * (K.TS.rows[3][1] - 0.012), 1.432, 0], 0.085, 0.026, 0.13, E, S, SI, [0, 0, -sd * 0.16]));          // sharp shoulders
    K.box(K.at(1.355, 0.56, 0.016), 0.012, 0.04, 0.008, GO, S, LL.gold, [0, 0.56, 0.5]); K.P(ball(K.at(1.378, 0.6, 0.018), 0.009, GO, S, 1, 1, 0.6, 5, 3), LL.gold); // the snake brooch
    K.limb2('fp', 0.955, 1.0, 0.004, G, LL.neon); K.stripe('tp', 0.04, 1.0, 0.004, G, LL.neon, 0.05); K.stripe('sp', 0, 0.97, 0.018, G, LL.neon, 0.05);
    K.limb2('sp', 0.18, 0.97, 0.016, E, SI, 3);                                                                      // wide trousers
    [1, -1].forEach((sd) => { const q = K.q(sd); K.box([q.a0[0], 0.042, -0.068], 0.018, 0.08, 0.018, GO, sd > 0 ? BN.shinL : BN.shinR, LL.gold); });
    return K.done({ build: 0.92, height: 1.04, accent: LA_ACCENT.queen });
  }

  // ---- the GARDENERS (the Director's security): black suits, an orchid pin, an earpiece, wrap shades;
  // tac = black fatigues, a plate carrier with the purple patch, a helmet; heavy = the same with armour and a closed helmet
  const GD = [
    { b: 'avg', skin: 1, hair: ['short', 0x24170f] }, { b: 'broad', skin: 4, hair: ['bald'], beard: 0x120d0a }, { b: 'lean', skin: 0, hair: ['slick', 0xb08850] },
    { b: 'fem', skin: 2, hair: ['bun', 0x120d0a] }, { b: 'broad', skin: 3, hair: ['buzz', 0x120d0a] }, { b: 'avg', skin: 5, hair: ['top', 0x120d0a], beard: 0x120d0a },
  ];
  function laGardener(v, fl) {
    const d = GD[v], heavy = fl.heavy, tac = fl.tac || heavy || fl.shield, bn = heavy ? 'huge' : d.b, K = laKit(bn), S = BN.spine, skin = SKIN[d.skin], PU = 0xa05cff, BK = 0x15161a, sc = heavy ? [1.05, 1.08] : JK_SCALE[bn];
    if (!tac) {
      laHead({ skin: skin, hair: d.hair[1], style: d.hair[0], beard: d.beard, brows: 0x16100c, lips: K.fem ? 0x8e3f3c : 0 }, K.out); laShades('wrap', 0x060607, 0, K.out); laEarpiece(K.out);
      K.body({ top: BK, sleeve: BK, fore: BK, hand: skin, pants: BK, shin: BK, shoe: 0x0a0a0b, sole: 0x050505 }, { shoe: LL.patent });
      gJacket(K, { shirt: 0xf1f0ec, lapel: 0x1e1f24, tie: 'tie', tieCol: 0x0c0c0e, tieL: LL.satin, jacket: BK, btn: 0x08080a, cuffs: 0xf1f0ec });
      laPin(K, PU);
      return K.done({ build: sc[0], height: sc[1] * 1.01, accent: LA_ACCENT.gardener });
    }
    const A = 0x25272d;
    laHead({ skin: skin, bal: 0x101114, brows: 0x16100c }, K.out);
    laHelmet(heavy ? 'full' : fl.shield ? 'riot' : 'ball', 0x1b1d22, K.out, heavy ? PU : 0x7446c9, heavy ? LL.plate : undefined);
    K.body({ top: 0x1b1c20, sleeve: 0x1b1c20, fore: 0x1b1c20, hand: 0x0c0c0e, pants: 0x191a1e, shin: 0x191a1e, shoe: 0x0b0b0c, sole: 0x050505 });
    gCarrier(K, A, PU, LL.neonLo);
    K.limb(1, 'up', 0.26, 0.42, 0.005, PU, LL.neonLo, arcS(1, 0.9, 2.2), 1);                                          // the arm patch
    gKnees(K, 0x232429, [0, 0.15]); gBelt(K, 0x0c0c0d, 0x3c3e42);
    K.box(K.on(-1, 'tp', 0.36, -PI_ / 2, 0.022), 0.036, 0.17, 0.085, 0x0b0b0c, BN.thighR, LL.leather); K.limb(-1, 'tp', 0.3, 0.36, 0.006, 0x0b0b0c);
    gBoots(K, 0x0b0b0c, 0.5, LL.leather);
    if (heavy || fl.shield) { gPauldrons(K, heavy ? 0.118 : 0.094, A, A, LL.plate); K.limb2('fp', 0.1, 0.86, 0.013, A, LL.plate, 3); K.limb2('sp', 0.08, 0.5, 0.014, A, LL.plate, 3); }
    if (heavy) { K.limb2('tp', 0.14, 0.82, 0.016, A, LL.plate, 3); K.ring(0.9, 1.035, 0.018, A, LL.plate, { hip: true, edge: 0.006, nv: 2 });
      K.P(tubeProf([0, 1.43, -0.008], [0, 1.52, -0.006], [[0, 0.125], [1, 0.1]], 12, A, S), LL.plate); K.limb2('fp', 0.86, 0.9, 0.015, PU, LL.neon); }
    return K.done({ build: sc[0], height: sc[1], accent: LA_ACCENT.gardener });
  }

  // ---- the HEAD GARDENER: a walking bunker. Bomb-suit bulk, a closed helmet with a glowing visor, an ammunition drum on the back
  function laHeadGardener() {
    const K = laKit('huge'), S = BN.spine, HP = BN.hips, PU = 0xa05cff, A = 0x282a31, A2 = 0x17181c, PL = LL.plate, NE = LL.neon;
    laHead({ skin: 0x8a5a3a, bal: 0x0e0f12 }, K.out); laHelmet('full', A, K.out, PU, PL);
    laCrest(0.012, 0.03, 0.022, -0.9, 1.5, 6, A2, K.out);
    K.body({ top: A2, sleeve: A2, fore: A2, hand: 0x0c0c0e, pants: A2, shin: A2, shoe: 0x121316, sole: 0x050505 });
    K.plate([1.1, -1.2], [1.1, 1.2], [1.425, 1.02], [1.425, -1.02], 0.042, A, PL, { nu: 7, nv: 3, edge: 0.012 });                      // breastplate
    K.plate([1.08, PI_ - 1.2], [1.08, PI_ + 1.2], [1.425, PI_ + 1.02], [1.425, PI_ - 1.02], 0.036, A, PL, { nu: 7, nv: 3, edge: 0.012 });
    K.plate([1.02, 1.15], [1.02, PI_ - 1.15], [1.3, PI_ - 1.15], [1.3, 1.15], 0.02, A2, [0, 0.1], { nu: 4, nv: 2, m: true });
    K.ring(1.0, 1.095, 0.024, A, PL, { edge: 0.008, nv: 2 }); K.ring(0.9, 1.03, 0.026, A, PL, { hip: true, edge: 0.008, nv: 2 });
    K.poly([[-0.006, 1.125], [0.006, 1.125], [0.006, 1.405], [-0.006, 1.405]], false, 0.046, PU, NE);                                   // glowing seams
    K.poly([[-0.13, 1.262], [0.13, 1.262], [0.13, 1.272], [-0.13, 1.272]], false, 0.046, PU, NE);
    K.poly([[-0.07, 0.9], [0.07, 0.9], [0.05, 0.99], [-0.05, 0.99]], false, 0.034, A, PL, { hip: true });                                // groin plate
    K.P(tubeProf([0, 1.425, -0.01], [0, 1.545, -0.008], [[0, 0.135], [0.6, 0.122], [1, 0.108]], 12, A, S), PL);                         // neck ring
    laPin(K, PU);
    const zb = -K.TS.rows[2][3] - 0.036;                                                                                               // the drum and its feed chute
    K.P(skinned(cyl(0.112, 0.112, 0.21, 12, 'x', 0, 1.21, zb - 0.1, A2), S), PL); K.P(skinned(cyl(0.118, 0.118, 0.03, 12, 'x', 0, 1.21, zb - 0.1, PU), S), LL.neonLo);
    [[-0.13, 1.16, zb - 0.06, 0.4], [-0.2, 1.08, zb + 0.02, 0.9], [-0.235, 1.04, 0.07, 1.4]].forEach((p) => K.box([p[0], p[1], p[2]], 0.05, 0.035, 0.11, 0x8a9096, S, LL.steel, [0.3, p[3], 0]));
    gPauldrons(K, 0.135, A, A, PL, 0.3);
    K.limb2('up', 0.38, 0.95, 0.016, A, PL, 3); K.limb2('fp', 0.08, 0.93, 0.019, A, PL, 3); K.limb2('fp', 0.93, 0.97, 0.02, PU, NE);
    K.limb2('tp', 0.12, 0.84, 0.019, A, PL, 3); K.limb2('tp', 0.84, 0.875, 0.021, PU, NE); gKnees(K, A, PL);
    K.limb2('sp', 0.1, 1.0, 0.02, A, PL, 4);
    return K.done({ build: 1.07, height: 1.14, accent: LA_ACCENT.headGardener });
  }

  // ---- the club's GUESTS: evening wear. Even variants are men, odd ones women.
  const GS = [
    { b: 'avg', skin: 1, hair: ['slick', 0x24170f], fit: 'tux' },
    { b: 'fem', skin: 2, hair: ['bun', 0x120d0a], fit: 'dress', col: 0xb3122a },
    { b: 'broad', skin: 4, hair: ['buzz', 0x120d0a], fit: 'suit', col: 0x1c2a4a, beard: 1 },
    { b: 'femS', skin: 0, hair: ['long', 0xb08850], fit: 'dress', col: 0xd6b25a, shiny: 1 },
    { b: 'lean', skin: 3, hair: ['top', 0x120d0a], fit: 'dinner' },
    { b: 'fem', skin: 5, hair: ['afro', 0x120d0a], fit: 'jumpsuit', col: 0xf2efe8 },
    { b: 'heavy', skin: 0, hair: ['bald'], fit: 'velvet', col: 0x5a1226, beard: 1 },
    { b: 'femS', skin: 3, hair: ['bob', 0x120d0a], fit: 'gown', col: 0x1a1a1f },
    { b: 'avg', skin: 2, hair: ['curls', 0x3e2717], fit: 'suit', col: 0x6b6f78, shades: 1 },
    { b: 'fem', skin: 1, hair: ['pony', 0x6d4a2a], fit: 'dress', col: 0x2f6fd0 },
    { b: 'lean', skin: 5, hair: ['short', 0x120d0a], fit: 'tux', col: 0xe9e4d8 },
    { b: 'femS', skin: 4, hair: ['braids', 0x120d0a], fit: 'pantsuit', col: 0xe85a9a },
  ];
  function laGuest(v) {
    const d = GS[v], K = laKit(d.b), S = BN.spine, skin = SKIN[d.skin], f = d.fit, col = d.col, BK = 0x121216, W = 0xf3f1ec, GO = 0xe2b64a, sc = JK_SCALE[d.b];
    laHead({ skin: skin, hair: d.hair[1], style: d.hair[0], beard: d.beard ? (d.hair[1] || 0x1a120c) : 0, brows: 0x1a120c, lips: K.fem ? 0xa8323c : 0, earring: K.fem ? GO : 0 }, K.out);
    if (d.shades) laShades('aviator', 0x1a1408, GO, K.out);
    if (!K.fem) {
      const jc = f === 'tux' ? (col || BK) : f === 'dinner' ? 0xefece4 : col, jl = f === 'velvet' ? [0, -0.12] : null, pc = f === 'suit' ? col : BK, dark = f === 'tux' && !col;
      K.body({ top: jc, sleeve: jc, fore: jc, hand: skin, pants: pc, shin: pc, shoe: 0x0b0b0c, sole: 0x050505 }, { top: jl, sleeve: jl, fore: jl, shoe: LL.patent });
      gJacket(K, { shirt: W, lapel: f === 'suit' ? mixHex(jc, 0x000000, 0.14) : f === 'dinner' || (f === 'tux' && col) ? mixHex(jc, 0x000000, 0.08) : 0x09090b, lapelL: f === 'suit' ? null : LL.satin, tie: f === 'suit' ? 'tie' : 'bow',
        tieCol: f === 'suit' ? (v === 2 ? 0x8a1f2b : 0x1f3a5a) : 0x0a0a0c, tieL: LL.satin, jacket: jc, jacketL: jl, btn: dark ? 0x0a0a0b : mixHex(jc, 0x000000, 0.4), cuffs: W, square: f === 'suit' ? undefined : (f === 'velvet' ? GO : W) });
      if (f !== 'suit') { K.stripe('tp', 0.05, 1.0, 0.004, 0x08080a, LL.satin, 0.09); K.stripe('sp', 0, 0.9, 0.004, 0x08080a, LL.satin, 0.11); }
      if (f === 'velvet') K.limb(1, 'fp', 0.86, 0.92, 0.006, GO, LL.gold);                                           // a gold watch
    } else {
      const L = d.shiny ? [0.7, 0.3] : LL.satin, shoe = f === 'gown' ? 0xb3122a : f === 'jumpsuit' ? GO : col, suitish = f === 'jumpsuit' || f === 'pantsuit';
      K.body({ top: col, sleeve: f === 'pantsuit' ? col : skin, shoulder: f === 'pantsuit' ? col : skin, fore: f === 'pantsuit' ? col : skin, hand: skin, pants: col, thigh: suitish ? col : skin, knee: suitish ? col : skin,
        shin: suitish ? col : skin, shoe: shoe, sole: 0x1a1a1a }, { top: L, pants: L, thigh: suitish ? L : null, shin: suitish ? L : null, sleeve: f === 'pantsuit' ? L : null, fore: f === 'pantsuit' ? L : null, shoe: LL.patent });
      if (f === 'pantsuit') { K.poly([[0, 1.2], [0.062, 1.455], [-0.062, 1.455]], false, 0.004, skin); K.poly([[0, 1.2], [0.036, 1.32], [-0.036, 1.32]], false, 0.0055, W, LL.satin);
        gJacket(K, { lapel: mixHex(col, 0x000000, 0.1), lapelL: L, jacket: col, jacketL: L, v: 1.2, btn: GO, btnL: LL.gold }); K.limb2('sp', 0.2, 0.97, 0.014, col, L, 3); }
      else if (f === 'jumpsuit') { gScoop(K, skin, 1.3); K.ring(1.0, 1.04, 0.008, GO, LL.gold); K.limb2('sp', 0.1, 0.97, 0.022, col, L, 3); K.limb2('tp', 0.5, 1.0, 0.012, col, L, 2); }
      else { // dresses: strapless or with straps; the skirt is two halves that follow the legs
        gScoop(K, skin, f === 'gown' ? 1.3 : 1.36, v === 3 || v === 9);
        K.skirt(f === 'gown' ? 0.1 : 0.6, col, L, f === 'gown' ? 0.03 : 0.004);
        K.ring(1.03, 1.05, 0.006, f === 'gown' ? 0xb3122a : mixHex(col, 0x000000, 0.25), L);
      }
      if (v !== 7) K.chain(1.465, 1.385, 0.85, 12, 0.011, GO, LL.gold);
      else K.chain(1.465, 1.37, 0.85, 12, 0.012, 0xf4f1ea, [0.3, 0.5]);                                               // pearls
      K.limb(v % 4 === 1 ? 1 : -1, 'fp', 0.88, 0.93, 0.005, GO, LL.gold);
      [1, -1].forEach((sd) => { const q = K.q(sd); K.box([q.a0[0], 0.04, -0.068], 0.016, 0.076, 0.016, shoe, sd > 0 ? BN.shinL : BN.shinR, LL.patent); });   // heels
    }
    return K.done({ build: sc[0], height: sc[1], accent: LA_ACCENT.guest });
  }

  // ---- the club's STAFF (and the crew's disguise): a white stand-collar jacket with two rows of gold buttons, black trousers
  function gStaff(K, gloves) {
    const S = BN.spine, W = 0xf2f0ea, GO = 0xd9b04a, PU = 0x8a55d8, SE = 0xd6d2c8;
    K.P(tubeProf([0, 1.448, -0.004], [0, 1.512, -0.002], [[0, 0.077], [1, 0.063]], 10, W, S));
    K.P(tubeProf([0, 1.505, -0.002], [0, 1.513, -0.002], [[0, 0.064], [1, 0.0635]], 10, PU, S));
    K.poly([[-0.062, 1.04], [-0.054, 1.04], [0.058, 1.445], [0.048, 1.448]], false, 0.005, SE);
    [1.1, 1.18, 1.26, 1.34].forEach((y) => [-0.052, 0.052].forEach((x) => { const a = K.ang(x, y); K.box(K.at(a[0], a[1], 0.007), 0.017, 0.017, 0.007, GO, S, LL.gold); }));
    K.tails(0.885, W);
    K.limb2('fp', 0.84, 0.875, 0.005, PU); K.limb2('fp', 0.9, 1.01, 0.004, gloves ? 0xf7f6f2 : W);
    [1, -1].forEach((sd) => K.box([sd * (K.TS.rows[3][1] - 0.035), 1.438, 0], 0.075, 0.008, 0.04, PU, S, null, [0, 0, -sd * 0.22]));
    laPin(K, 0xa05cff);
    K.stripe('tp', 0.05, 1.0, 0.004, 0x08080a, LL.satin, 0.08); K.stripe('sp', 0, 0.9, 0.004, 0x08080a, LL.satin, 0.1);
  }
  const STAFF_C = (hand) => ({ top: 0xf2f0ea, sleeve: 0xf2f0ea, fore: 0xf2f0ea, hand: hand, pants: 0x121216, shin: 0x121216, shoe: 0x0b0b0c, sole: 0x050505 });
  const ST = [
    { b: 'avg', skin: 2, hair: ['slick', 0x120d0a] }, { b: 'fem', skin: 1, hair: ['bun', 0x3e2717] }, { b: 'lean', skin: 4, hair: ['buzz', 0x120d0a] },
    { b: 'femS', skin: 3, hair: ['pony', 0x120d0a] }, { b: 'broad', skin: 0, hair: ['short', 0x6d4a2a], beard: 0x6d4a2a }, { b: 'fem', skin: 5, hair: ['bob', 0x120d0a] },
  ];
  function laStaff(v) {
    const d = ST[v], K = laKit(d.b), skin = SKIN[d.skin], sc = JK_SCALE[d.b];
    laHead({ skin: skin, hair: d.hair[1], style: d.hair[0], beard: d.beard, brows: 0x1a120c, lips: K.fem ? 0x9c4a44 : 0 }, K.out);
    K.body(STAFF_C(0xf7f6f2), { shoe: LL.patent }); gStaff(K, true);
    return K.done({ build: sc[0], height: sc[1], accent: LA_ACCENT.staff });
  }

  // ---- a COBRA PILOT: flight suit, harness, a helmet with the visor down and the Cobras' stripe
  function laPilotC(v) {
    const K = laKit(v ? 'lean' : 'avg'), S = BN.spine, G = 0x5dff7a, FS = v ? 0x23262b : 0x1f2a25, DK = mixHex(FS, 0x000000, 0.3);
    laHead({ skin: SKIN[v ? 3 : 1], brows: 0x16100c, noMouth: 1 }, K.out); laFaceMask(0x0c120e, K.out, [0.2, 0.36]); laHelmet('flight', v ? 0xe8e8e2 : 0x14171a, K.out, G, [0.2, 0.42]);
    K.body({ top: FS, sleeve: FS, fore: FS, hand: 0x0c0c0e, pants: FS, shin: FS, shoe: 0x0e0f10, sole: 0x050505 });
    K.poly([[-0.004, 1.03], [0.004, 1.03], [0.004, 1.445], [-0.004, 1.445]], false, 0.004, 0x8a9096, LL.steel);
    K.P(tubeProf([0, 1.448, -0.004], [0, 1.5, -0.002], [[0, 0.08], [1, 0.07]], 10, DK, S));
    K.plate([1.06, 0.3], [1.06, 0.55], [1.455, 0.95], [1.455, 0.6], 0.008, 0x3a3d42, [0, 0.1], { nu: 1, nv: 4, m: true });                // harness straps, chest buckle, leg loops
    K.plate([1.455, PI_ - 0.6], [1.455, PI_ - 0.95], [1.06, PI_ - 0.55], [1.06, PI_ - 0.3], 0.008, 0x3a3d42, [0, 0.1], { nu: 1, nv: 4, m: true });
    K.ring(1.2, 1.245, 0.009, 0x3a3d42, [0, 0.1]); K.box(K.at(1.222, 0, 0.014), 0.05, 0.05, 0.012, 0xb9c0c8, S, LL.steel);
    K.limb2('tp', 0.1, 0.18, 0.006, 0x3a3d42, [0, 0.1]);
    K.limb(1, 'up', 0.2, 0.4, 0.005, G, LL.neonLo, arcS(1, 0.9, 2.2), 1); K.limb(-1, 'up', 0.2, 0.4, 0.005, 0x101214, null, arcS(-1, 0.9, 2.2), 1);
    K.stripe('tp', 0.3, 0.62, 0.012, DK, null, 0.45); K.box(K.on(1, 'tp', 0.45, 0.2, 0.014), 0.07, 0.09, 0.012, 0xe9e6dc, BN.thighL);     // thigh pockets, a kneeboard
    gBoots(K, 0x0e0f10, 0.55, LL.leather); K.limb2('fp', 0.8, 1.0, 0.006, 0x0c0c0e, LL.leather);
    return K.done({ build: v ? 0.97 : 1.0, height: v ? 1.02 : 1.0, accent: LA_ACCENT.pilotC });
  }

  // ---- rigs
  const LA_BUILD = { sunny: () => laSunny(), jackal: laJackal, tooth: () => laTooth(), cobra: laCobra, queen: () => laQueen(), gardener: laGardener, headGardener: () => laHeadGardener(), guest: laGuest, staff: laStaff, pilotC: laPilotC, diablo: laDiablo, rico: () => laRico(), victor: () => laVictor(), castel: () => laCastel(), kasman: laKasman, scorp: laScorp, shlomi: () => laShlomi(), lieut: () => laLieut() };
  const LA_FLAGS = { kasman: ['heavy'], scorp: ['heavy'], diablo: ['heavy', 'shield'], jackal: ['heavy', 'shield'], cobra: ['heavy', 'shield'], gardener: ['tac', 'heavy', 'shield'] };
  let laSeed = 0;
  function laRig(kind, def, mat, crew) {
    const o = def.o, bones = buildBones(), mesh = new T.SkinnedMesh(def.geo, mat);
    mesh.name = 'person-' + kind; mesh.castShadow = false; mesh.add(bones[0]);
    mesh.scale.set(o.build * o.height, o.height, o.build * o.height); mesh.updateMatrixWorld(true); mesh.bind(new T.Skeleton(bones));
    const group = new T.Group(); group.name = 'person-' + kind; group.add(mesh);
    const sw = 0.75 * Math.max(1, o.build * o.height), shadow = blobShadow(sw, sw, 0.7); group.add(shadow);
    const rig = { kind: kind, group: group, mesh: mesh, bones: bones, height: 1.8 * o.height, outfit: o, shadow: shadow, bag: null, laptop: null, seatHeight: SEAT_SURF * o.height, pose: 'idle',
      crew: crew || null, masked: false, accent: o.accent, steer: 0, aimPitch: 0, aimYaw: 0 };
    if (crew) { const bag = duffel(), holder = new T.Object3D(); holder.position.set(-0.008, -0.33, 0.01); holder.add(bag); holder.visible = false; bones[BN.fArmR].add(holder); rig.bag = holder; rig.bagMesh = bag; }
    rig.blendPose = (name, t, k, w, mask) => blendPose(rig, name, t, k, w, mask);
    rig.dispose = () => { if (mesh.skeleton) mesh.skeleton.dispose(); };
    c2Lazy(rig); laLazy(rig);
    rig.setPose = (name, t, k) => { applyPose(rig, name || 'idle', t || 0, k === undefined ? 1 : k); return rig; };
    rig.setPose('idle', 0, 1);
    return rig;
  }
  function laPerson(kind, opts) {
    const n = LA_VARIANTS[kind], s = opts.seed !== undefined ? opts.seed : laSeed++, fl = {};
    let v = (((s | 0) % n) + n) % n;
    (LA_FLAGS[kind] || []).forEach((f) => { if (opts[f] === true) fl[f] = true; });
    if (fl.heavy) { delete fl.tac; delete fl.shield; v = kind === 'jackal' || kind === 'diablo' ? v % 2 : 0; } else if (fl.shield) { delete fl.tac; v = v % 2; }
    const key = 'la_' + kind + '_' + v + Object.keys(fl).join('');
    if (!GEO[key]) { GEO[key] = LA_BUILD[kind](v, fl); GEO[key].geo.deleteAttribute('uv'); }
    const rig = laRig(kind, GEO[key], laMat(), null);
    rig.la = kind; rig.faction = LA_FACTION[kind]; rig.variant = v; rig.heavy = !!fl.heavy; rig.shielded = !!fl.shield; rig.tac = !!fl.tac;
    return rig;
  }
  // the crew's LA outfits: 'staff' (the club's white jacket over each one's own head) and 'combat' (their own clothes under a plate carrier)
  function laCrew(kind, opts) {
    const c2 = CREW2_KINDS.indexOf(kind) >= 0, staff = opts.outfit === 'staff', sh = kind !== 'dolev' ? '' : opts.shoes === 'bare' ? 'bare' : opts.shoes === 'shoes' ? 'shoes' : 'flip';
    const key = 'la_crew_' + kind + (staff ? '_staff' : '_combat') + sh;
    if (!GEO[key]) {
      const oo = c2 ? crew2Outfit(kind, false, sh) : crewOutfit(kind, false);
      if (staff) {
        const K = laKit('avg'), flip = !!oo.feet && sh !== 'shoes';
        headParts(oo, K.out); if (c2) c2Head(oo, K.out);
        K.body(Object.assign(STAFF_C(oo.skin), flip ? { shoe: null } : {}), { shoe: LL.patent }); gStaff(K, false);
        if (flip) [1, -1].forEach((sd) => c2Foot(Object.assign({}, oo, { feet: kind === 'dolev' ? oo.feet : 'flip' }), K.out, sd, sd > 0 ? BN.shinL : BN.shinR));
        GEO[key] = K.done({ build: oo.build, height: oo.height, accent: oo.accent, crew: kind, staff: true, skin: oo.skin });
        GEO[key].geo.deleteAttribute('uv');
      } else {
        Object.assign(oo, { vest: 0x25282d, patch: 0xc8ccd1, pouch: 0x2c2f35, belt: 0x0c0c0d, buckle: 0x3c3e42, holster: 0x0b0b0c, tape: oo.accent, kneePads: 0x1f2125, combat: true });
        const parts = []; headParts(oo, parts); bodyParts(oo, parts); if (c2) { c2Head(oo, parts); c2Body(oo, parts); }
        const gg = merge(parts); gg.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 2.0);
        GEO[key] = { o: oo, geo: gg };
      }
    }
    const rig = laRig(kind, GEO[key], staff ? laMat() : MAT.person, kind);
    rig.outfitLA = staff ? 'staff' : 'combat';
    return rig;
  }
  // Gefen is the HD scan (hd.js): his LA kits are rigid attachments glued to his joints. masked / combat = a plate carrier over
  // the hoodie (+ a gaiter over the nose when masked); staff = the fallback disguise: the club's white waistcoat with its gold
  // buttons, the pin, a name tag and a clip-on bow tie, all OVER the hoodie (he would not take it off).
  // Measured on the scan in the 'Spine01' joint's frame (metres): the hoodie's front runs from z 0.12 at y 0.2 (chest) to 0.23 at
  // y -0.2 (the pouch), its back is at z -0.165, the flanks at x +-0.2, the top of the shoulders at y 0.34; in the 'Head' joint's
  // frame the chin is at y 0.01, the tip of the nose at (0.1, 0.154), the eyes at y 0.135, the ears at x +-0.09.
  const GEF = { y0: -0.165, y1: 0.215, yb: 0.15, hw: 0.152, sx: 0.112, sy: 0.356, zf: (y) => 0.149 + (0.22 - y) * 0.216, zb: (y) => -0.166 + (0.15 - y) * 0.06 };
  function laGefenGeo(kit) {
    const key = 'la_gefen_' + kit; if (GEO[key]) return GEO[key];
    const out = [], P = (g, L) => out.push(L ? lk(g, L) : g), g = GEF, TILT = [-0.213, 0, 0];
    const bowF = (x) => 0.022 * (1 - Math.pow(Math.min(1, Math.abs(x) / g.hw), 2.2)), fz = (x, y, lift) => g.zf(y) + bowF(x) + (lift || 0);
    const vest = (C, D, L) => {
      P(gridSurf((u, v) => { const y = lerp(g.y0, g.y1, v), x = lerp(-g.hw, g.hw, u) * (1 - 0.1 * v), rim = u === 0 || u === 1 || v === 0 || v === 1; return [x, y, fz(lerp(-g.hw, g.hw, u), y, rim ? -0.016 : 0)]; },
        bev01(4, 0.1), bev01(3, 0.1), [0, 0.03, 0], C, null), L);
      P(gridSurf((u, v) => { const y = lerp(g.y0, g.yb, v), x = lerp(-g.hw, g.hw, u) * (1 - 0.1 * v), rim = u === 0 || u === 1 || v === 0 || v === 1; return [x, y, g.zb(y) - 0.016 * (1 - Math.pow(Math.abs(u * 2 - 1), 2.2)) + (rim ? 0.012 : 0)]; },
        bev01(4, 0.1), bev01(3, 0.1), [0, 0.03, 0], C, null), L);
      [1, -1].forEach((sd) => { // the band round each flank, a strap over each shoulder
        P(gridSurf((u, v) => { const a = u * PI_, y = lerp(g.y0 + 0.012, g.y0 + 0.15, v), zf = g.zf(y) + 0.004, zb = g.zb(y) + 0.004;
          return [sd * (g.hw - 0.02 + 0.072 * Math.pow(Math.sin(a), 0.7)), y, (zf + zb) / 2 + (zf - zb) / 2 * Math.cos(a)]; }, lin01(8), lin01(1), [0, g.y0 + 0.08, 0.03], D, null), L);
        P(gridSurf((u, v) => { const a = u * PI_, c = Math.cos(a), zf = g.zf(g.y1) + 0.01, zb = g.zb(g.yb) - 0.004, yy = lerp(g.y1 - 0.03, g.yb - 0.03, u);
          return [sd * (g.sx + (v - 0.5) * 0.056), yy + (g.sy - yy) * Math.pow(Math.sin(a), 0.6), (zf + zb) / 2 + (zf - zb) / 2 * Math.sign(c) * Math.pow(Math.abs(c), 0.6)]; }, lin01(10), lin01(1), [0, 0.2, -0.02], D, null), L);
      });
    };
    if (kit === 'combat') {
      const V = 0x25282d, D = 0x1b1d21, L = [0, 0.06];
      vest(V, D, L);
      [-0.1, 0, 0.1].forEach((x) => { const y = g.y0 + 0.075; P(xbox(x, y, fz(x, y, 0.026), 0.074, 0.105, 0.042, D, null, TILT), L); P(xbox(x, y + 0.046, fz(x, y + 0.046, 0.028), 0.078, 0.022, 0.046, V, null, TILT), L); });
      P(xbox(0, g.y1 - 0.1, fz(0, g.y1 - 0.1, 0.004), 0.135, 0.052, 0.008, 0xffc94a, null, TILT), [0, 0.1, 0.25]);   // his colour on the chest patch
      P(xbox(0.105, g.y1 - 0.06, fz(0.105, g.y1 - 0.06, 0.016), 0.042, 0.085, 0.03, 0x141517, null, TILT), [0, 0.1]);    // the radio
      P(xbox(0.105, g.y1 + 0.01, fz(0.105, g.y1, 0.02), 0.008, 0.07, 0.008, 0x141517, null, TILT));
    } else if (kit === 'gaiter') {
      P(gridSurf((u, v) => { const a = lerp(-PI_, PI_, u), ca = Math.cos(a), top = 0.108 - 0.02 * (1 - ca), y = lerp(-0.045, top, v);
        const rx = lerp(0.078, 0.089, v), nose = 0.024 * v * v * Math.exp(-a * a / 0.11), rz = ca > 0 ? lerp(0.098, 0.132, v) + nose : lerp(0.1, 0.108, v);
        return [Math.sin(a) * rx, y, 0.018 + ca * rz]; }, lin01(16), lin01(3), [0, 0.03, 0.01], 0x1e2025, null));
      P(gridSurf((u, v) => { const a = lerp(-0.42, 0.42, u), y = lerp(0.052, 0.061, v); return [Math.sin(a) * 0.086, y, 0.018 + Math.cos(a) * 0.127 + 0.004]; }, lin01(4), lin01(1), [0, 0.05, 0], 0xffc94a, null), [0, 0.1, 0.2]);
    } else { // staff
      const W = 0xf2f0ea, GO = 0xd9b04a;
      vest(W, 0xe4e1d8, null);
      [-0.045, 0.045].forEach((x) => [0, 1, 2, 3].forEach((i) => { const y = g.y0 + 0.06 + i * 0.078; P(xbox(x, y, fz(x, y, 0.003), 0.02, 0.02, 0.008, GO, null, TILT), LL.gold); }));
      P(xbox(0.1, 0.13, fz(0.1, 0.13, 0.004), 0.024, 0.024, 0.006, 0xa05cff, null, TILT), [0.3, 0.6, 0.35]);                    // the club's pin
      P(xbox(-0.09, 0.115, fz(-0.09, 0.115, 0.003), 0.075, 0.026, 0.006, 0x16161a, null, TILT)); P(xbox(-0.09, 0.115, fz(-0.09, 0.115, 0.007), 0.055, 0.007, 0.002, GO, null, TILT), LL.gold);
      const by = 0.275, bz = g.zf(by) + 0.012;
      [1, -1].forEach((sd) => P(xbox(sd * 0.032, by, bz, 0.054, 0.034, 0.014, 0x0a0a0c, null, [0, 0, sd * 0.15]), LL.satin)); P(xbox(0, by, bz + 0.004, 0.018, 0.022, 0.018, 0x0a0a0c, null), LL.satin);
    }
    const gg = merge(out); gg.deleteAttribute('uv');
    return (GEO[key] = gg);
  }
  function laGefen(hg, opts) {
    const kit = opts.outfit === 'staff' ? 'staff' : (opts.masked === true || opts.outfit === 'combat') ? 'combat' : null;
    if (!kit || !hg || !hg._anchor) return hg;
    const add = (joint, name) => { const m = new T.Mesh(laGefenGeo(name), laRigidMat()); m.name = 'gefen-' + name; hg._anchor(joint, 0, 0, 0).add(m); return m; };
    hg.kitLA = kit;
    if (kit === 'combat') { hg.carrier = add('Spine01', 'combat'); if (opts.masked === true) { hg.gaiter = add('Head', 'gaiter'); hg.masked = true; } }
    else hg.waistcoat = add('Spine01', 'staff');
    hg.setKitLA = (on) => { ['carrier', 'gaiter', 'waistcoat'].forEach((n) => { if (hg[n]) hg[n].visible = !!on; }); return hg; };
    return hg;
  }

  // ---- hand props, grown the first time they are read: rig.tray (kept level in the left hand), rig.wrench (right hand),
  // rig.shield (a riot shield on the left forearm, kept upright; HGun brings its own, this one is for the cutscenes)
  function laPropGeo(name, col) {
    const key = 'la_prop_' + name + (col || ''); if (GEO[key]) return GEO[key];
    const out = [], P = (g, L) => out.push(L ? lk(g, L) : g);
    if (name === 'tray') {
      P(cyl(0.17, 0.165, 0.012, 16, 'y', 0, 0, 0, 0xc9ced4), LL.steel); P(cyl(0.176, 0.176, 0.006, 16, 'y', 0, 0.009, 0, 0xdfe3e8, true), LL.steel);
      [[0.06, 0.04], [-0.07, 0.02], [0.0, -0.08]].forEach((p) => { P(cyl(0.02, 0.022, 0.004, 8, 'y', p[0], 0.008, p[1], 0xdfe6ea), LL.lens); P(cyl(0.004, 0.004, 0.07, 5, 'y', p[0], 0.045, p[1], 0xdfe6ea), LL.lens);
        P(cyl(0.022, 0.012, 0.085, 8, 'y', p[0], 0.122, p[1], 0xf0d890), [0.2, 0.55, 0.25]); });
    } else if (name === 'wrench') {
      P(box(0, 0.11, 0, 0.022, 0.3, 0.01, 0xb9c0c8), LL.steel); P(cyl(0.032, 0.032, 0.012, 8, 'z', 0, 0.275, 0, 0xb9c0c8), LL.steel); P(box(0, 0.292, 0, 0.026, 0.03, 0.014, 0x15161a), LL.steel);
      P(cyl(0.024, 0.024, 0.012, 8, 'z', 0, -0.045, 0, 0xb9c0c8), LL.steel);
    } else { // shield: a curved riot shield with a window slot and a band in the faction's colour
      const sh = (z, c, L, y0, y1, w) => P(gridSurf((u, v) => { const a = lerp(-0.55, 0.55, u); return [Math.sin(a) * w, lerp(y0, y1, v), z + Math.cos(a) * 0.3 - 0.3]; }, lin01(6), lin01(1), [0, 0, -2], c, null), L);
      sh(0, 0x15181c, LL.plate, -0.5, 0.2, 0.52); sh(0, 0x15181c, LL.plate, 0.32, 0.45, 0.52); sh(0.001, 0x26323a, LL.visor, 0.2, 0.32, 0.52);
      sh(0.004, col || 0x5dff7a, LL.neonLo, -0.12, -0.07, 0.5);
      P(box(0, -0.02, -0.035, 0.03, 0.3, 0.02, 0x0c0c0e));
    }
    const g = merge(out); g.deleteAttribute('uv');
    return (GEO[key] = g);
  }
  function laLazy(rig) {
    const store = {}; Object.defineProperty(rig, '_la', { value: store, enumerable: false, configurable: true });
    const def = (name, make) => Object.defineProperty(rig, name, { configurable: true, enumerable: false,
      get: () => { const v = make(); Object.defineProperty(rig, name, { value: v, writable: true, configurable: true, enumerable: false }); return v; },
      set: (v) => { Object.defineProperty(rig, name, { value: v, writable: true, configurable: true, enumerable: true }); } });
    const grow = (name, bone, x, y, z, level, col) => () => {
      const h = new T.Object3D(); h.name = name; h.position.set(x, y, z); h.add(new T.Mesh(laPropGeo(name, col), laRigidMat())); rig.bones[bone].add(h);
      store[name] = h; h.userData.level = level; h.userData.sd = bone === BN.fArmL ? 1 : -1;
      if (level && !rig._post) rig._post = laPost; else if (level && rig._post !== laPost && !rig._postLA) { const prev = rig._post; rig._postLA = true; rig._post = (r, n, t, k) => { prev(r, n, t, k); laPost(r); }; }
      if (level) laPost(rig);
      return h;
    };
    def('tray', grow('tray', BN.fArmL, 0, -0.335, 0.02, true));
    def('wrench', grow('wrench', BN.fArmR, 0, -0.3, 0.03, false));
    def('shield', grow('shield', BN.fArmL, 0.03, -0.2, 0.0, true, rig.accent));
  }
  // levelled props keep the rig's upright whatever the forearm does (the tray stays flat, the shield stays vertical)
  function laPost(rig) {
    const s = rig._la; if (!s) return; const V = cv();
    for (const n in s) { const h = s[n]; if (!h.userData.level || !h.visible) continue; fArmQ(rig.bones, h.userData.sd, V.q).invert(); h.quaternion.copy(V.q); }
  }

  // ---- LA poses (every rig; they live in POSE4 like the chapter-4 and mission-2 poses; HModels.LA_POSES lists them)
  const LA_POSE_NAMES = [], LA_AIM = { p: 0, y: 0 }, LAV = {};
  const HELI = { cyclic: [0, 0.6, 0.38], collective: [0.27, 0.52, 0.1], pedalY: 0.2, pedalZ: 0.72 };
  function laDef(name, fn, arms, o) { POSE4[name] = fn; fn.la = true; if (arms) fn.arms = arms; if (o) Object.assign(fn, o); LA_POSE_NAMES.push(name); }
  function laAfter(rig, name, k) { const P = POSE4[name]; if (P.seated || (P.lying && k > 0.5)) rig.shadow.visible = false; }
  function lav() { if (!LAV.a) { LAV.a = new T.Vector3(); LAV.b = new T.Vector3(); LAV.c = new T.Vector3(); } return LAV; }
  function laAim(rig, lo, hi) { LA_AIM.p = clamp(rig.aimPitch || 0, lo, hi); LA_AIM.y = clamp(rig.aimYaw || 0, -1.1, 1.1); return LA_AIM; }
  const laHand = (B, sd, out) => c2Pt(B, sd > 0 ? BN.fArmL : BN.fArmR, 0, -0.292, 0, out);          // where a hand is now (rig space)
  // move a hand from where it hangs toward a target (rig space) by e
  function laReach(B, sd, e, x, y, z, px, py, pz) { const h = laHand(B, sd, lav().c); armIK(B, sd, lerp(h.x, x, e), lerp(h.y, y, e), lerp(h.z, z, e), px, py, pz); }
  const bulkOf = (rig) => (rig.outfit && rig.outfit.bulk) || 0;

  // rifle: a long gun in both hands. k: 0 = low ready (muzzle down) .. 1 = shouldered. Aims along rig.aimPitch (+ up) / rig.aimYaw (+ left).
  // The grip is 0.25 m ahead of a point just inside and below the right shoulder, the support hand 0.3 m further along the aim.
  function laRifleArms(rig, B, t, k) {
    const V = pv(), w = clamp(k, 0, 1), a = laAim(rig, -1.0, 1.1), sR = shoulder(B, -1, V.a);
    const p = a.p - (1 - w) * 0.62, cy = Math.cos(a.y), sy = Math.sin(a.y), cp = Math.cos(p), sp = Math.sin(p), bk = bulkOf(rig);
    const gx = sR.x + 0.07 * cy + sy * cp * (0.25 + bk), gy = sR.y - 0.09 - (1 - w) * 0.08 + sp * 0.25, gz = sR.z - 0.07 * sy + cy * cp * (0.25 + bk);
    armIK(B, -1, gx, gy, gz, -0.55, -0.8, -0.25);
    armIK(B, 1, gx + sy * cp * 0.3 + 0.015 * cy, gy + sp * 0.3 - 0.025, gz + cy * cp * 0.3 - 0.015 * sy, 0.45, -0.85, 0.1);
  }
  laDef('rifle', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, w = clamp(k, 0, 1), a = laAim(rig, -1.0, 1.1), hy = BIND.hips - 0.05 - 0.02 * w;
    B[BN.hips].position.y = hy; R(BN.hips).y = -0.3;
    legIK(B, 1, hy - 0.02, 0, 0.2, 0.06); legIK(B, -1, hy - 0.02, 0, -0.17, -0.08);
    R(BN.spine).y = -0.26 + a.y * 0.75; R(BN.spine).x = 0.1 + 0.05 * w - a.p * 0.3 + 0.008 * breath;
    R(BN.head).y = 0.5 + a.y * 0.25; R(BN.head).x = -a.p * 0.45 + 0.04 * w; R(BN.head).z = -0.1 * w;
    laRifleArms(rig, B, t, k);
  }, laRifleArms);
  // rifleCrouch: the same hold kneeling on the right knee (a low shooting stance behind cover)
  laDef('rifleCrouch', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, a = laAim(rig, -1.0, 1.1);
    B[BN.hips].position.y = 0.5; R(BN.hips).y = -0.22;
    R(BN.thighR).set(0.22, 0, -0.05); R(BN.shinR).set(1.62, 0, 0); legIK(B, 1, 0.48, 0.0, 0.4, 0.1);
    R(BN.spine).y = -0.2 + a.y * 0.75; R(BN.spine).x = 0.16 - a.p * 0.3 + 0.008 * breath; R(BN.head).y = 0.4 + a.y * 0.25; R(BN.head).x = -a.p * 0.45; R(BN.head).z = -0.08;
    laRifleArms(rig, B, t, k);
  }, laRifleArms);
  // reload: over the 'rifle' low ready. k 0 .. 1: the left hand drops to the belt (0.3), brings a magazine up under the gun (0.65), goes back to the fore-end
  function laReloadArms(rig, B, t, k) {
    const V = pv(), p = clamp(k, 0, 1), sR = shoulder(B, -1, V.a), gx = sR.x + 0.07, gy = sR.y - 0.16, gz = sR.z + 0.24;
    armIK(B, -1, gx, gy, gz, -0.55, -0.8, -0.25);
    const a = c2Bump(p, 0, 0.28, 0.42, 0.62), b = c2Bump(p, 0.42, 0.62, 0.72, 0.95);          // at the belt, at the magazine well
    const fx = gx + 0.02, fy = gy - 0.12, fz = gz + 0.26;
    armIK(B, 1, lerp(lerp(fx, 0.17, a), gx + 0.01, b), lerp(lerp(fy, 1.0, a), gy - 0.12, b), lerp(lerp(fz, 0.1, a), gz + 0.09, b), 0.6, -0.7, -0.2);
  }
  laDef('reload', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, p = clamp(k, 0, 1), hy = BIND.hips - 0.05;
    B[BN.hips].position.y = hy; R(BN.hips).y = -0.3; legIK(B, 1, hy - 0.02, 0, 0.2, 0.06); legIK(B, -1, hy - 0.02, 0, -0.17, -0.08);
    R(BN.spine).y = -0.2; R(BN.spine).x = 0.12 + 0.008 * breath; R(BN.head).y = 0.3; R(BN.head).x = 0.3 * c2Bump(p, 0.05, 0.3, 0.7, 0.95);
    laReloadArms(rig, B, t, k);
  }, laReloadArms);
  // gunner: both hands on the spade grips of a mounted gun (a door minigun, a technical's MG). k = recoil shake; aims with rig.aimPitch / aimYaw
  function laGunnerArms(rig, B, t, k) {
    const V = pv(), a = laAim(rig, -1.0, 0.9), sL = shoulder(B, 1, V.a), sR = shoulder(B, -1, V.b), r = 0.44 + bulkOf(rig), cy = Math.cos(a.y), sy = Math.sin(a.y), cp = Math.cos(a.p), sh = Math.sin(t * 47) * 0.006 * clamp(k, 0, 1);
    const x = (sL.x + sR.x) / 2 + sy * cp * r, y = (sL.y + sR.y) / 2 - 0.1 + Math.sin(a.p) * r, z = (sL.z + sR.z) / 2 + cy * cp * r + sh;
    armIK(B, 1, x + 0.12 * cy, y, z - 0.12 * sy, 0.8, -0.6, -0.1); armIK(B, -1, x - 0.12 * cy, y, z + 0.12 * sy, -0.8, -0.6, -0.1);
  }
  laDef('gunner', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, a = laAim(rig, -1.0, 0.9), sh = Math.sin(t * 47) * 0.005 * clamp(k, 0, 1);
    B[BN.hips].position.set(0, BIND.hips - 0.09, -0.03 + sh);
    legIK(B, 1, BIND.hips - 0.11, 0, 0.17, 0.12); legIK(B, -1, BIND.hips - 0.11, 0, -0.2, -0.14);
    R(BN.spine).y = a.y * 0.7; R(BN.spine).x = 0.18 - a.p * 0.3 + sh + 0.008 * breath; R(BN.head).x = -0.1 - a.p * 0.4; R(BN.head).y = a.y * 0.3;
    laGunnerArms(rig, B, t, k);
  }, laGunnerArms);
  // roll: a forward combat roll in place (move the group yourself). k 0 .. 1: crouch, tuck, one full turn, rise
  laDef('roll', (rig, B, t, k) => {
    const R = (i) => B[i].rotation, p = clamp(k, 0, 1), w = c2Bump(p, 0, 0.22, 0.78, 1), th = PI_ * 2 * c2Win(p, 0.12, 0.88), cy = 0.57, cz = 0.2;
    B[BN.hips].position.y = lerp(BIND.hips, 0.52, w);
    R(BN.thighL).set(-1.9 * w, 0, 0.1 * w); R(BN.thighR).set(-1.75 * w, 0, -0.1 * w); R(BN.shinL).x = 2.3 * w; R(BN.shinR).x = 2.2 * w;
    R(BN.spine).x = 0.85 * w; R(BN.head).x = 0.6 * w;
    R(BN.uArmL).set(-1.0 * w, 0, 0.07 + 0.2 * w); R(BN.fArmL).x = -0.12 - 1.8 * w; R(BN.uArmR).set(-1.0 * w, 0, -0.07 - 0.2 * w); R(BN.fArmR).x = -0.12 - 1.8 * w;
    R(BN.root).x = th;
    B[BN.root].position.set(0, w * w * (0.37 - (cy * Math.cos(th) - cz * Math.sin(th))), w * (cz - (cy * Math.sin(th) + cz * Math.cos(th))));   // the tucked body turns about its own middle
  });
  // vault: over a waist-high obstacle in place (move the group). k 0 .. 1: left hand plants, legs swing over to the right, land
  laDef('vault', (rig, B, t, k) => {
    const R = (i) => B[i].rotation, p = clamp(k, 0, 1), w = c2Bump(p, 0, 0.3, 0.7, 1), up = Math.sin(p * PI_);
    B[BN.root].position.y = 0.42 * up; R(BN.root).z = 0.5 * w; R(BN.root).x = 0.25 * w;
    R(BN.thighL).set(-1.2 * w, 0, -0.25 * w); R(BN.thighR).set(-1.45 * w, 0, -0.5 * w); R(BN.shinL).x = 1.3 * w; R(BN.shinR).x = 0.9 * w;
    R(BN.spine).x = 0.3 * w; R(BN.head).x = -0.2 * w;
    laReach(B, 1, w, 0.3, 0.98, 0.12, 0.6, -0.2, -0.8);
    R(BN.uArmR).set(-0.5 * w, 0, -0.07 - 0.9 * w); R(BN.fArmR).x = -0.12 - 0.5 * w;
  });
  // stagger: a hit reaction. k = strength 0 .. 1.3 (decay it); rig.hitYaw = where it came from (0 = the front, + = the rig's left, pi = behind)
  laDef('stagger', (rig, B, t, k) => {
    const R = (i) => B[i].rotation, s = clamp(k, 0, 1.3), h = rig.hitYaw || 0, c = Math.cos(h), sn = Math.sin(h), sh = Math.sin(t * 31) * 0.02 * s, hy = BIND.hips - 0.05 * s;
    B[BN.hips].position.set(-0.05 * s * sn, hy, -0.07 * s * c); R(BN.hips).x = -0.08 * s * c;
    legIK(B, 1, hy - 0.02, 0, 0.07 * s * c, 0.03 + 0.05 * s); legIK(B, -1, hy - 0.02, 0, -0.2 * s * c - 0.02 * s, -0.03 - 0.05 * s);
    R(BN.spine).set(-0.34 * s * c + sh, 0.25 * s * sn, 0.3 * s * sn); R(BN.head).set(0.28 * s * c, 0, -0.16 * s * sn);
    R(BN.uArmL).set(-0.5 * s, 0, 0.07 + 0.7 * s); R(BN.fArmL).x = -0.12 - 0.7 * s; R(BN.uArmR).set(-0.3 * s, 0, -0.07 - 0.5 * s); R(BN.fArmR).x = -0.12 - 0.9 * s;
  });
  // the falls. k 0 .. 1 (drive it over ~0.7 s and leave it at 1). The body ends on the ground beside the rig's origin:
  // dieBack on its back toward -z, dieFront face down toward +z, dieLeft / dieRight on its side toward +x / -x, dieKnees sinks
  // to its knees first and then falls forward.
  laDef('dieBack', (rig, B, t, k) => {
    const R = (i) => B[i].rotation, p = clamp(k, 0, 1), e = 1 - Math.pow(1 - p, 2.2), bu = Math.sin(p * PI_);
    R(BN.root).x = -e * PI_ / 2; B[BN.root].position.set(0, e * 0.105, -0.2 * e);
    R(BN.thighL).set(-0.7 * bu - 0.42 * e, 0, 0.12 * e); R(BN.shinL).x = 0.9 * bu + 0.85 * e; R(BN.thighR).set(-0.3 * bu - 0.04 * e, 0, -0.14 * e); R(BN.shinR).x = 0.6 * bu + 0.1 * e;
    R(BN.spine).x = 0.2 * bu; R(BN.head).set(0.45 * bu - 0.08 * e, 0.55 * e, 0);
    laReach(B, 1, e, 0.7, 0.05, -1.72, 1, 0, 0.2); laReach(B, -1, e, -0.36, 0.05, -2.05, -1, 0, 0.3);
  }, null, { lying: true });
  function laProne(B, e, z) { laReach(B, 1, e, 0.44, 0.05, z + 1.76, 1, 0.25, 0); laReach(B, -1, e, -0.36, 0.05, z + 1.12, -1, 0.3, 0); }
  laDef('dieFront', (rig, B, t, k) => {
    const R = (i) => B[i].rotation, p = clamp(k, 0, 1), e = 1 - Math.pow(1 - p, 2.2), bu = Math.sin(p * PI_);
    R(BN.root).x = e * PI_ / 2; B[BN.root].position.set(0, e * 0.1, e * 0.12);
    R(BN.thighL).set(0.1 * bu, 0, 0.16 * e); R(BN.shinL).x = 0.9 * bu + 0.25 * e; R(BN.thighR).set(0.06 * bu, 0, -0.08 * e); R(BN.shinR).x = 0.7 * bu + 0.06 * e;
    R(BN.spine).x = 0.35 * bu - 0.1 * e; R(BN.head).set(0.3 * bu - 0.22 * e, 1.05 * e, 0);
    laProne(B, e, 0.12 * e);
  }, null, { lying: true });
  [['dieRight', 1], ['dieLeft', -1]].forEach((d) => laDef(d[0], (rig, B, t, k) => {
    const R = (i) => B[i].rotation, sg = d[1], p = clamp(k, 0, 1), e = 1 - Math.pow(1 - p, 2.2), bu = Math.sin(p * PI_), lo = sg > 0 ? -1 : 1; // lo = the arm underneath
    R(BN.root).z = sg * e * PI_ / 2; B[BN.root].position.set(-sg * 0.1 * e, e * 0.185, 0);
    R(BN.thighL).set(-0.3 * bu - (sg > 0 ? 0.85 : 0.35) * e, 0, 0); R(BN.shinL).x = 0.7 * bu + (sg > 0 ? 1.15 : 0.6) * e;
    R(BN.thighR).set(-0.3 * bu - (sg > 0 ? 0.35 : 0.85) * e, 0, 0); R(BN.shinR).x = 0.7 * bu + (sg > 0 ? 0.6 : 1.15) * e;
    R(BN.spine).set(0.3 * e, 0, -sg * 0.1 * bu); R(BN.head).set(0.2 * e, 0, sg * 0.3 * e);
    laReach(B, lo, e, -sg * 1.32, 0.04, 0.5, 0, -0.3, 1); laReach(B, -lo, e, -sg * 1.02, 0.1, 0.46, 0, 1, 0.2);
  }, null, { lying: true }));
  laDef('dieKnees', (rig, B, t, k) => {
    const R = (i) => B[i].rotation, p = clamp(k, 0, 1), a = smooth01(p / 0.45), b = smooth01((p - 0.45) / 0.55);
    B[BN.hips].position.y = lerp(BIND.hips, 0.5, a * (1 - b));
    R(BN.thighL).set(-0.15 * a * (1 - b), 0, 0.05 * a + 0.1 * b); R(BN.thighR).set(-0.15 * a * (1 - b), 0, -0.05 * a - 0.04 * b);
    R(BN.shinL).x = lerp(1.75 * a, 0.25, b); R(BN.shinR).x = lerp(1.75 * a, 0.06, b);
    R(BN.spine).x = 0.28 * a * (1 - b) - 0.1 * b; R(BN.head).set(0.45 * a * (1 - b) - 0.22 * b, 1.05 * b, 0);
    R(BN.root).x = b * PI_ / 2; B[BN.root].position.set(0, b * 0.1, -0.42 * b);
    R(BN.uArmL).z = 0.07 + 0.12 * a; R(BN.uArmR).z = -0.07 - 0.12 * a;
    laProne(B, b, -0.42 * b);
  }, null, { lying: true });
  // handsUp: surrender. k 0 .. 1; t = tremble
  function laHandsUpArms(rig, B, t, k) { const e = smooth01(k), sh = Math.sin(t * 23) * 0.006 * e; laReach(B, 1, e, 0.37, 1.74 + sh, 0.1, 1, -0.3, -0.2); laReach(B, -1, e, -0.37, 1.74 - sh, 0.1, -1, -0.3, -0.2); }
  laDef('handsUp', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, e = smooth01(k);
    B[BN.hips].position.y = BIND.hips - 0.03 * e; R(BN.thighL).x = R(BN.thighR).x = -0.12 * e; R(BN.shinL).x = R(BN.shinR).x = 0.22 * e;
    R(BN.spine).x = 0.03 + 0.01 * breath; R(BN.head).x = 0.1 * e; R(BN.head).y = 0.1 * Math.sin(t * 1.3) * e;
    laHandsUpArms(rig, B, t, k);
  }, laHandsUpArms);
  // cower: hunched, hands over the head (a guest caught in the crossfire). Works as an upper-body layer over 'run': a fleeing guest
  function laCowerArms(rig, B) { armIK(B, 1, 0.075, 0.2, -0.01, 0.8, -0.2, 0.6, 2); armIK(B, -1, -0.075, 0.19, -0.015, -0.8, -0.2, 0.6, 2); }
  laDef('cower', (rig, B, t, k) => {
    const R = (i) => B[i].rotation, e = clamp(k, 0, 1), sh = Math.sin(t * 27) * 0.012 * e;
    B[BN.hips].position.y = BIND.hips - 0.16 * e; R(BN.thighL).x = R(BN.thighR).x = -0.62 * e; R(BN.shinL).x = R(BN.shinR).x = 1.0 * e;
    R(BN.spine).x = 0.62 * e + sh; R(BN.head).x = 0.36 * e;
    laCowerArms(rig, B);
  }, laCowerArms);
  // pilot: in the helicopter's seat (seated like 'drive': the rig's origin is under the seat, the seat surface at rig.seatHeight).
  // right hand on the cyclic HModels.HELI.cyclic, left on the collective, feet on the pedals; rig.stickX / stickY (-1 .. 1), rig.coll (0 .. 1),
  // rig.pedal (-1 .. 1) move them; rig.lookYaw turns the head.
  function laPilotArms(rig, B) {
    const sx = clamp(rig.stickX || 0, -1, 1), sy = clamp(rig.stickY || 0, -1, 1), co = clamp(rig.coll === undefined ? 0.4 : rig.coll, 0, 1);
    armIK(B, -1, HELI.cyclic[0] + sx * 0.05, HELI.cyclic[1], HELI.cyclic[2] + sy * 0.05, -0.6, -0.9, -0.2);
    armIK(B, 1, HELI.collective[0], HELI.collective[1] + co * 0.09, HELI.collective[2] + co * 0.03, 0.9, -0.3, -0.5);
  }
  laDef('pilot', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, pd = clamp(rig.pedal || 0, -1, 1);
    B[BN.hips].position.y = SEAT_HIP; R(BN.spine).x = -0.1 + 0.012 * breath;
    legIK(B, 1, SEAT_HIP - 0.02, HELI.pedalY, HELI.pedalZ + pd * 0.05, 0.1); legIK(B, -1, SEAT_HIP - 0.02, HELI.pedalY, HELI.pedalZ - pd * 0.05, -0.1);
    R(BN.head).x = 0.06; R(BN.head).y = clamp(rig.lookYaw || 0, -1.2, 1.2) + 0.03 * Math.sin(t * 0.4);
    laPilotArms(rig, B);
  }, laPilotArms, { seated: true });
  // tray: a waiter's carry. The left hand holds rig.tray at the shoulder, the right forearm lies across the belt. k = sway
  function laTrayArms(rig, B, t, k) { const bob = Math.sin(t * 2.1) * 0.006 * k; armIK(B, 1, 0.3, 1.36 + bob, 0.2, 0.25, -1, -0.25); armIK(B, -1, -0.1, 1.07, 0.19 + bulkOf(rig), -0.9, -0.5, -0.2); }
  laDef('tray', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation;
    R(BN.spine).x = -0.03 + 0.008 * breath; R(BN.head).y = 0.14 * Math.sin(t * 0.33); R(BN.head).x = -0.03; R(BN.thighL).z = -0.02; R(BN.thighR).z = 0.02;
    laTrayArms(rig, B, t, k);
  }, laTrayArms);
  // guard: a bodyguard's stand. Feet apart, hands clasped at the belt, the head scanning. k = how alert (0 relaxed .. 1 scanning fast)
  function laGuardArms(rig, B) { const z = 0.15 + bulkOf(rig); armIK(B, 1, 0.022, 0.97, z, 0.9, -0.3, -0.35); armIK(B, -1, -0.03, 0.985, z + 0.02, -0.9, -0.3, -0.35); }
  laDef('guard', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, al = clamp(k, 0, 1);
    R(BN.thighL).z = 0.1; R(BN.thighR).z = -0.1; R(BN.shinL).z = -0.08; R(BN.shinR).z = 0.08; B[BN.hips].position.y = BIND.hips - 0.006;
    R(BN.spine).x = -0.03 + 0.01 * breath; R(BN.head).y = (0.3 + 0.35 * al) * Math.sin(t * (0.22 + 0.5 * al)); R(BN.head).x = -0.04;
    laGuardArms(rig, B);
  }, laGuardArms);
  // crossed: arms folded on the chest, weight on one leg, the chin up (a boss waiting). k = impatience (a tapping foot)
  function laCrossedArms(rig, B) { const z = bulkOf(rig); armIK(B, 1, -0.115, 0.165, 0.16 + z, 0.9, -0.7, 0.3, 1); armIK(B, -1, 0.12, 0.2, 0.175 + z, -0.9, -0.7, 0.3, 1); }
  laDef('crossed', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, tap = Math.max(0, Math.sin(t * 6.5)) * 0.12 * clamp(k, 0, 1);
    R(BN.hips).z = 0.05; R(BN.thighL).set(-0.05 - tap * 0.4, 0, -0.02); R(BN.shinL).x = 0.1 + tap * 0.2; R(BN.thighR).z = 0.07; R(BN.spine).z = -0.04;
    R(BN.spine).x = -0.05 + 0.012 * breath; R(BN.head).x = -0.1; R(BN.head).y = 0.12 * Math.sin(t * 0.31); R(BN.head).z = 0.04;
    laCrossedArms(rig, B);
  }, laCrossedArms);
  // tinker: bent over a bench or an engine at hip height, the right hand working a wrench (rig.wrench), the left one steadying. k = effort
  function laTinkerArms(rig, B, t, k) { const a = t * 5.2, r = 0.05 * clamp(k, 0, 1); armIK(B, -1, -0.1 + Math.cos(a) * r, 0.98 + Math.sin(a) * r * 0.6, 0.5, -0.8, -0.5, -0.3); armIK(B, 1, 0.14, 0.96, 0.46, 0.8, -0.5, -0.3); }
  laDef('tinker', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation;
    B[BN.hips].position.set(0, BIND.hips - 0.03, -0.05); R(BN.thighL).x = R(BN.thighR).x = -0.2; R(BN.shinL).x = R(BN.shinR).x = 0.2;
    R(BN.spine).x = 0.52 + 0.01 * breath + 0.02 * Math.sin(t * 5.2) * k; R(BN.head).x = -0.1; R(BN.head).y = 0.06 * Math.sin(t * 0.7);
    laTinkerArms(rig, B, t, k);
  }, laTinkerArms);
  // earpiece: two fingers to the right ear, listening (k 0 .. 1)
  function laEarArms(rig, B, t, k) { const e = smooth01(k), h = lav().a; c2Pt(B, BN.head, -0.115, 0.14, 0.03, h); laReach(B, -1, e, h.x, h.y, h.z, -1, -0.4, -0.5); }
  laDef('earpiece', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, e = smooth01(k);
    R(BN.spine).x = 0.02 + 0.01 * breath; R(BN.head).set(0.1 * e, -0.14 * e, 0.12 * e); R(BN.uArmL).z = 0.09; R(BN.fArmL).x = -0.2;
    laEarArms(rig, B, t, k);
  }, laEarArms);
  // shieldUp: behind a shield on the left forearm (rig.shield, or HGun's own), knees bent; the right hand aims a sidearm past its edge. k = braced
  function laShieldArms(rig, B, t, k) {
    const a = laAim(rig, -0.6, 0.7), bk = bulkOf(rig);
    armIK(B, 1, 0.05, 1.2, 0.36 + bk, 1, -0.5, 0.1);
    armAim(B, -1, -0.12 + a.y, a.p, 0.5, -0.6, -0.8, -0.2);
  }
  laDef('shieldUp', (rig, B, t, k, breath) => {
    const R = (i) => B[i].rotation, w = clamp(k, 0, 1), hy = BIND.hips - 0.1 - 0.06 * w;
    B[BN.hips].position.y = hy; R(BN.hips).y = 0.22; legIK(B, 1, hy - 0.02, 0, 0.24, 0.08); legIK(B, -1, hy - 0.02, 0, -0.2, -0.1);
    R(BN.spine).x = 0.2 + 0.08 * w + 0.008 * breath; R(BN.spine).y = 0.1; R(BN.head).y = -0.3; R(BN.head).x = -0.12;
    laShieldArms(rig, B, t, k);
  }, laShieldArms);
  // melee: an overhand swing with whatever is in the right hand. k 0 .. 1 (wind-up to 0.35, the hit at 0.55, recover)
  function laMeleeArms(rig, B, t, k) {
    const p = clamp(k, 0, 1), wind = c2Bump(p, 0, 0.32, 0.4, 0.56), hit = c2Bump(p, 0.4, 0.56, 0.7, 1), h = laHand(B, -1, lav().c), hx = h.x, hy = h.y, hz = h.z;
    armIK(B, -1, lerp(lerp(hx, -0.34, wind), -0.04, hit), lerp(lerp(hy, 1.78, wind), 1.02, hit), lerp(lerp(hz, -0.12, wind), 0.56, hit), -0.8, -0.3, -0.5);
    armIK(B, 1, 0.2, 1.12 + 0.1 * wind, 0.22, 0.8, -0.6, -0.2);
  }
  laDef('melee', (rig, B, t, k) => {
    const R = (i) => B[i].rotation, p = clamp(k, 0, 1), wind = c2Bump(p, 0, 0.32, 0.4, 0.56), hit = c2Bump(p, 0.4, 0.56, 0.7, 1), hy = BIND.hips - 0.05 - 0.06 * hit;
    B[BN.hips].position.set(0, hy, 0.05 * hit); legIK(B, 1, hy - 0.02, 0, 0.22 - 0.05 * hit, 0.06); legIK(B, -1, hy - 0.02, 0, -0.18 - 0.05 * hit, -0.08);
    R(BN.spine).set(-0.12 * wind + 0.4 * hit, -0.45 * wind + 0.35 * hit, 0); R(BN.head).set(0.08 - 0.1 * hit, 0.3 * wind - 0.25 * hit, 0);
    laMeleeArms(rig, B, t, k);
  }, laMeleeArms);
  // ---- (chapter 7) the fist fights: a boxer's stance and what comes out of it. k = progress 0 .. 1 of the move (hold 0 = the stance)
  function boxLegs(rig, B, t, lean, drop) { const R = (i) => B[i].rotation, bob = 0.012 * Math.sin(t * 5.2), hy = BIND.hips - 0.07 - (drop || 0) + bob; B[BN.hips].position.set(0, hy, (lean || 0) * 0.1); legIK(B, 1, hy - 0.02, 0, 0.2 - (lean || 0) * 0.1, 0.05); legIK(B, -1, hy - 0.02, 0, -0.2 - (lean || 0) * 0.1, -0.06); R(BN.hips).y = -0.28; return hy; }
  // the two fists in the rig's frame: guard at the chin; f = [x, y, z] targets blended by w
  function boxFists(rig, B, l, r) { armIK(B, 1, l[0], l[1], l[2], 0.7, -0.75, -0.15); armIK(B, -1, r[0], r[1], r[2], -0.7, -0.75, -0.15); }
  const boxMix = (a, b, w) => [lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)], BXL = [0.13, 1.42, 0.36], BXR = [-0.12, 1.4, 0.22];
  const boxBump = (k) => { const p = clamp(k, 0, 1); return c2Bump(p, 0.12, 0.4, 0.52, 1); };
  laDef('box', (rig, B, t, k, breath) => { const R = (i) => B[i].rotation; boxLegs(rig, B, t, 0, 0); R(BN.spine).set(0.14 + 0.01 * breath, -0.12, 0); R(BN.head).set(-0.02, 0.36, 0); boxFists(rig, B, BXL, BXR); });
  laDef('jab', (rig, B, t, k) => { const R = (i) => B[i].rotation, w = boxBump(k); boxLegs(rig, B, t, 0.7 * w, 0); R(BN.spine).set(0.16 + 0.1 * w, -0.12 - 0.42 * w, 0); R(BN.head).set(-0.06 * w, 0.36 + 0.3 * w, 0); boxFists(rig, B, boxMix(BXL, [0.02, 1.47, 0.78], w), BXR); });
  laDef('cross', (rig, B, t, k) => { const R = (i) => B[i].rotation, w = boxBump(k); boxLegs(rig, B, t, w, 0.02 * w); R(BN.spine).set(0.16 + 0.14 * w, -0.12 + 0.78 * w, 0); R(BN.head).set(-0.08 * w, 0.36 - 0.62 * w, 0); boxFists(rig, B, BXL, boxMix(BXR, [0.0, 1.46, 0.8], w)); });
  laDef('hook', (rig, B, t, k) => { const R = (i) => B[i].rotation, p = clamp(k, 0, 1), u = c2Bump(p, 0, 0.22, 0.3, 0.5), w = c2Bump(p, 0.24, 0.5, 0.6, 1); boxLegs(rig, B, t, 0.5 * w, 0.03 * w); R(BN.spine).set(0.16, -0.12 + 0.4 * u - 0.75 * w, -0.08 * w); R(BN.head).set(0, 0.36 - 0.3 * u + 0.5 * w, 0); boxFists(rig, B, boxMix(boxMix(BXL, [0.46, 1.4, 0.24], u), [-0.06, 1.48, 0.6], w), BXR); });
  laDef('upper', (rig, B, t, k) => { const R = (i) => B[i].rotation, p = clamp(k, 0, 1), u = c2Bump(p, 0, 0.24, 0.32, 0.5), w = c2Bump(p, 0.28, 0.52, 0.64, 1); boxLegs(rig, B, t, 0.6 * w, 0.12 * u); R(BN.spine).set(0.16 + 0.2 * u - 0.24 * w, -0.12 + 0.7 * w, 0); R(BN.head).set(-0.1 * w, 0.36 - 0.5 * w, 0); boxFists(rig, B, BXL, boxMix(boxMix(BXR, [-0.18, 1.0, 0.16], u), [0.0, 1.66, 0.56], w)); });
  laDef('boxBlock', (rig, B, t, k) => { const R = (i) => B[i].rotation, w = clamp(k, 0, 1); boxLegs(rig, B, t, -0.2 * w, 0.06 * w); R(BN.spine).set(0.14 + 0.14 * w, -0.12, 0); R(BN.head).set(0.2 * w, 0.2, 0); boxFists(rig, B, boxMix(BXL, [0.085, 1.5, 0.27], w), boxMix(BXR, [-0.085, 1.49, 0.25], w)); });
  // slip: the head goes under and to the side (rig.slipSide: +1 left, -1 right)
  laDef('slip', (rig, B, t, k) => { const R = (i) => B[i].rotation, w = Math.sin(clamp(k, 0, 1) * PI_), sd = rig.slipSide || 1; boxLegs(rig, B, t, 0, 0.2 * w); R(BN.spine).set(0.2 + 0.34 * w, -0.12, -0.42 * w * sd); R(BN.head).set(-0.2 * w, 0.36, 0.2 * w * sd); boxFists(rig, B, boxMix(BXL, [0.12, 1.24, 0.34], w), boxMix(BXR, [-0.12, 1.22, 0.26], w)); });
  // hoop: 0 .. 0.5 the ball dips and comes up over the head, 0.62 the release, 1 the follow-through (the ball: the caller's, at rig.ballAt)
  laDef('hoop', (rig, B, t, k) => { const R = (i) => B[i].rotation, p = clamp(k, 0, 1), dip = c2Bump(p, 0, 0.2, 0.26, 0.5), up = c2Win(p, 0.26, 0.6), hy = BIND.hips - 0.03 - 0.16 * dip + 0.05 * up;
    B[BN.hips].position.set(0, hy, 0); if (B[BN.root]) B[BN.root].position.y = 0.32 * c2Bump(p, 0.4, 0.62, 0.68, 0.98); legIK(B, 1, hy - 0.02, 0, 0.05, 0.05); legIK(B, -1, hy - 0.02, 0, -0.05, -0.05); R(BN.spine).x = 0.1 + 0.2 * dip - 0.16 * up; R(BN.head).x = -0.1 - 0.3 * up;
    const y = lerp(lerp(1.12, 0.92, dip), 1.92, up), z = lerp(0.36, 0.3, up) + 0.14 * c2Win(p, 0.58, 0.72); armIK(B, 1, 0.12, y - 0.03, z - 0.04, 0.8, -0.5, 0); armIK(B, -1, -0.1, y, z, -0.8, -0.5, 0); });
  // dribble: a low bounce of the right hand
  laDef('dribble', (rig, B, t, k) => { const R = (i) => B[i].rotation, h = Math.abs(Math.sin(t * 6)), hy = BIND.hips - 0.1; B[BN.hips].position.set(0, hy, 0); legIK(B, 1, hy - 0.02, 0, 0.18, 0.06); legIK(B, -1, hy - 0.02, 0, -0.16, -0.06); R(BN.spine).x = 0.28; R(BN.head).x = -0.24; armIK(B, -1, -0.3, 0.72 + 0.2 * h, 0.34, -0.8, -0.3, -0.4); armIK(B, 1, 0.3, 1.02, 0.3, 0.8, -0.4, -0.2); });
  // benchPress: lying on a bench 0.45 m high, the bar at k (0 on the chest .. 1 locked out); arms straight up. curl: standing
  laDef('curl', (rig, B, t, k) => { const R = (i) => B[i].rotation, e = smooth01(k), hy = BIND.hips - 0.03; B[BN.hips].position.set(0, hy, 0); legIK(B, 1, hy - 0.02, 0, 0.02, 0.06); legIK(B, -1, hy - 0.02, 0, -0.02, -0.06); R(BN.spine).x = 0.04 - 0.1 * e; R(BN.head).x = 0.06; for (const sd of [1, -1]) armIK(B, sd, sd * 0.2, lerp(0.86, 1.36, e), lerp(0.26, 0.24, e) + 0.12 * Math.sin(e * PI_), sd * 0.35, -1, -0.3); });
  // rider: on a jet ski or a motorbike (hips at the seat, both hands on the bars); k leans into the turn by rig.lean
  laDef('rider', (rig, B, t, k) => { const R = (i) => B[i].rotation, ln = rig.lean || 0; B[BN.hips].position.set(0, BIND.hips, 0); R(BN.hips).x = 0.1; for (const sd of [1, -1]) { R(sd > 0 ? BN.thighL : BN.thighR).set(-1.15, 0, sd * 0.32); R(sd > 0 ? BN.shinL : BN.shinR).x = 1.35; } R(BN.spine).set(0.42, 0, ln * 0.3); R(BN.head).set(-0.34, -ln * 0.3, 0); armIK(B, 1, 0.31, 1.22, 0.56, 0.9, -0.3, -0.2); armIK(B, -1, -0.31, 1.22, 0.56, -0.9, -0.3, -0.2); }, null, { seated: true });
  // [LA-CAST-END]

  // ================================================================= cash
  function cashTexture() {
    if (TEX.cash) return TEX.cash;
    const cv = canvas(1024, 512), g = cv.getContext('2d');
    const bill = (x, y, w, h) => { // face of a banded bundle seen from above
      const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, '#86a97c'); gr.addColorStop(1, '#5c8660');
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.strokeStyle = '#2f5a3a'; g.lineWidth = Math.max(1, w * 0.02); g.strokeRect(x + w * 0.05, y + h * 0.1, w * 0.9, h * 0.8);
      g.fillStyle = '#c9d8bf'; g.beginPath(); g.ellipse(x + w * 0.5, y + h * 0.5, w * 0.12, h * 0.3, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3d6a48'; g.beginPath(); g.ellipse(x + w * 0.5, y + h * 0.52, w * 0.07, h * 0.2, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2f5a3a'; g.font = 'bold ' + Math.round(h * 0.26) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('100', x + w * 0.16, y + h * 0.3); g.fillText('100', x + w * 0.84, y + h * 0.72);
      // paper band
      g.fillStyle = '#d9b44e'; g.fillRect(x + w * 0.36, y, w * 0.28, h);
      g.fillStyle = 'rgba(20,40,22,0.6)'; g.fillRect(x, y + h - 2, w, 2); g.fillRect(x + w - 2, y, 2, h);
      g.fillStyle = '#6a4a08'; g.font = 'bold ' + Math.round(h * 0.4) + 'px Arial'; g.fillText('$', x + w * 0.5, y + h * 0.52);
    };
    const rr = rng(9);
    const edges = (x, y, w, h, band) => { // stacked paper edges of one bundle
      g.fillStyle = '#9fbd93'; g.fillRect(x, y, w, h);
      for (let i = 1; i < h - 2; i += 2) { g.fillStyle = (i % 4) ? 'rgba(52,92,58,0.55)' : 'rgba(205,225,195,0.55)'; g.fillRect(x, y + i, w, 1); }
      g.fillStyle = 'rgba(20,40,22,0.75)'; g.fillRect(x, y + h - 3, w, 3); g.fillRect(x + w - 2, y, 2, h);
      if (band) { const bx = x + w * (0.33 + (rr() - 0.5) * 0.12); g.fillStyle = '#d9b44e'; g.fillRect(bx, y, w * 0.26, h - 3); g.fillStyle = 'rgba(120,80,10,0.5)'; g.fillRect(bx, y, 2, h - 3); }
    };
    for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) bill(i * 512 / 3, j * 512 / 7, 512 / 3, 512 / 7);       // top grid 3x7
    for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) edges(512 + i * 512 / 3, j * 256 / 7, 512 / 3, 256 / 7, true); // long sides 3x7
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) edges(512 + i * 512 / 7, 256 + j * 256 / 7, 512 / 7, 256 / 7, false); // ends 7x7
    g.strokeStyle = 'rgba(30,50,30,0.5)'; g.lineWidth = 2;
    for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(i * 512 / 3, 0); g.lineTo(i * 512 / 3, 512); g.stroke(); }
    const t = texFrom(cv); t.anisotropy = 8; TEX.cash = t; return t;
  }
  // box with per-face uv rects (pixel rects in the 1024x512 cash texture) -> [px, nx, py, ny, pz, nz]
  function cashBox(sx, sy, sz, rects) {
    const g = new T.BoxGeometry(sx, sy, sz).toNonIndexed();
    const uv = g.attributes.uv;
    for (let f = 0; f < 6; f++) {
      const r = rects[f];
      for (let v = 0; v < 6; v++) {
        const i = f * 6 + v;
        uv.setXY(i, (r[0] + uv.getX(i) * (r[2] - r[0])) / 1024, 1 - (r[3] - uv.getY(i) * (r[3] - r[1])) / 512);
      }
    }
    return prep(g);
  }
  function cashStack(opts) {
    if (!T) throw new Error('HModels.init(THREE) first');
    if (!MAT.cash || MAT.cash.userData.gen !== GEN) { MAT.cash = new T.MeshStandardMaterial({ map: cashTexture(), roughness: 0.75, metalness: 0, envMap: ENV, envMapIntensity: 0.3 }); MAT.cash.userData.gen = GEN; }
    if (!GEO.cash) {
      const TOP = [0, 0, 512, 512], LONG = [512, 0, 1024, 256], END = [512, 256, 1024, 512];
      const brick = cashBox(0.48, 0.49, 0.49, [END, END, TOP, TOP, LONG, LONG]);
      brick.translate(0, 0.245, 0);
      const cw = 512 / 3, ch = 512 / 7;
      const bTop = [0, 0, cw, ch], bLong = [512, 0, 512 + cw, 256 / 7], bEnd = [512, 256, 512 + 512 / 7, 256 + 256 / 7];
      const parts = [brick];
      const r = rng(42);
      [[-0.16, 0, -0.17], [0, 0, -0.1], [0.15, 0, 0.0], [-0.12, 0, 0.12], [0.06, 0.07, -0.06]].forEach((p, i) => {
        const b = cashBox(0.16, 0.07, 0.07, [bEnd, bEnd, bTop, bTop, bLong, bLong]);
        b.rotateY((r() - 0.5) * 0.6 + (i === 4 ? 1.2 : 0)); b.translate(p[0], 0.49 + 0.035 + p[1], p[2]);
        parts.push(b);
      });
      GEO.cash = merge(parts);
      GEO.bundle = cashBox(0.16, 0.07, 0.07, [bEnd, bEnd, bTop, bTop, bLong, bLong]);
      GEO.bundle.translate(0, 0.035, 0);
    }
    const m = new T.Mesh(opts && opts.single ? GEO.bundle : GEO.cash, MAT.cash);
    m.name = 'cash'; m.castShadow = false;
    return m;
  }
  function cashBag(opts) {
    if (!T) throw new Error('HModels.init(THREE) first');
    opts = opts || {};
    cashStack();
    const root = new T.Group(); root.name = 'cashBag';
    const spin = new T.Group(); root.add(spin);
    const bag = duffel(); bag.rotation.y = Math.PI / 2; bag.position.y = 0.43; spin.add(bag);
    // bundles spilling out of the open zip (one merged mesh)
    const bl = [[-0.12, 0.27, 0.0, 0.5], [0.04, 0.285, 0.02, -0.3], [0.17, 0.26, -0.01, 0.2]].map((b) => {
      const g = GEO.bundle.clone(); g.rotateX(0.25); g.rotateZ(0.1); g.rotateY(b[3]); g.translate(b[0], b[1], b[2]); return g; });
    const bm = new T.Mesh(merge(bl), MAT.cash); spin.add(bm);
    if (!GEO.beam) {
      const cv = canvas(128, 128), g = cv.getContext('2d');
      const gr = g.createRadialGradient(64, 64, 10, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,0.0)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.25)'); gr.addColorStop(0.78, 'rgba(255,255,255,1)');
      gr.addColorStop(0.86, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      TEX.ring = texFrom(cv, false);
      GEO.beam = new T.CylinderGeometry(0.4, 0.55, 3.4, 16, 1, true); GEO.beam.translate(0, 1.7, 0);
      GEO.ring = new T.PlaneGeometry(1.5, 1.5); GEO.ring.rotateX(-Math.PI / 2);
    }
    const col = opts.color !== undefined ? opts.color : 0x3dff8a, cc = C(col);
    const beamMat = new T.ShaderMaterial({
      uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { color: { value: cc }, opacity: { value: 0.5 } }]),
      vertexShader: ['varying vec3 vN; varying vec3 vV; varying float vH;', '#include <fog_pars_vertex>', 'void main(){', '  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);',
        '  vN = normalize(normalMatrix * normal); vV = normalize(-mvPosition.xyz); vH = position.y / 3.4;', '  gl_Position = projectionMatrix * mvPosition;', '  #include <fog_vertex>', '}'].join('\n'),
      fragmentShader: ['uniform vec3 color; uniform float opacity; varying vec3 vN; varying vec3 vV; varying float vH;', '#include <fog_pars_fragment>', 'void main(){',
        '  float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.5);', '  float a = f * pow(1.0 - clamp(vH, 0.0, 1.0), 1.6) * opacity;',
        '  vec3 c = color * a;', '  #ifdef USE_FOG', '    #ifdef FOG_EXP2', '      float ff = 1.0 - exp(-fogDensity * fogDensity * fogDepth * fogDepth);', '    #else', '      float ff = smoothstep(fogNear, fogFar, fogDepth);', '    #endif', '    c *= 1.0 - ff;', '  #endif', '  gl_FragColor = vec4(c, 1.0);', '}'].join('\n'),
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: true,
    });
    const beam = new T.Mesh(GEO.beam, beamMat); beam.renderOrder = 4; root.add(beam);
    const ring = new T.Mesh(GEO.ring, new T.MeshBasicMaterial({ color: cc, map: TEX.ring, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.9, toneMapped: false }));
    ring.position.y = 0.02; ring.renderOrder = 4; root.add(ring);
    const gm = glowMaterial(); gm.uniforms.inten.value[CH.AUX] = 1;
    const halo = new T.Mesh(glowGeo([{ p: [0, 0.45, 0], c: col, s: 1.0, ch: CH.AUX }]), gm);
    halo.material.uniforms.gscale.value = 1; halo.renderOrder = 5; root.add(halo);
    root.add(blobShadow(0.9, 0.9, 0.6));
    const update = (t) => {
      spin.rotation.y = t * 1.6; spin.position.y = 0.12 + Math.sin(t * 2.6) * 0.06;
      const pulse = 0.75 + 0.25 * Math.sin(t * 4.2);
      beamMat.uniforms.opacity.value = 0.55 * pulse; ring.material.opacity = 0.85 * pulse; ring.scale.setScalar(1 + 0.06 * Math.sin(t * 4.2));
      gm.uniforms.inten.value[CH.AUX] = 0.25 + 0.15 * pulse;
    };
    update(0);
    root.userData.update = update; root.update = update;
    return root;
  }

  // ================================================================= chapter 3 props
  // a blinking LED: lamp lens + glow, own materials per instance (the group's dispose() frees them)
  function ledParts(group, lensGeo, glowList) {
    const lm = lampMaterial(), gm = glowMaterial();
    group.add(new T.Mesh(lensGeo, lm));
    const gl = new T.Mesh(glowGeo(glowList), gm); gl.renderOrder = 5; group.add(gl);
    lm.uniforms.inten.value[CH.HEAD] = gm.uniforms.inten.value[CH.HEAD] = 1; // always-on display channel
    return (v) => { lm.uniforms.inten.value[CH.AUX] = v; gm.uniforms.inten.value[CH.AUX] = v; };
  }
  function blinker(group, set, period, onFrac) {
    const update = (t, rate) => { const p = ((t || 0) * (rate || 1) / period) % 1; set(p < onFrac ? 1.7 : 0.04); };
    update(0); group.update = update; group.userData.update = update;
    group.dispose = () => group.traverse((o) => { if (o.material && o.material.isShaderMaterial) o.material.dispose(); });
    return group;
  }
  // yellow-ochre canister bomb lying on its side (~0.5 m), dark bands, carry handle, detonator with a blinking red LED.
  // Origin on the ground under its centre, long axis along x. update(t, rate): blink (rate > 1 = faster, e.g. fuse running)
  function bomb() {
    if (!T) throw new Error('HModels.init(THREE) first');
    if (!GEO.bomb) {
      const p = [], ochre = 0xc39b36, ochre2 = 0xb08a2c, dark = 0x1c1a15, steel = 0x7d8086, y = 0.12, R0 = 0.118;
      [[-0.2, -0.1, ochre], [-0.1, 0.0, ochre2], [0.0, 0.1, ochre], [0.1, 0.2, ochre2]].forEach((s) => p.push(cyl(R0, R0, s[1] - s[0], 14, 'x', (s[0] + s[1]) / 2, y, 0, s[2], true)));
      [-1, 1].forEach((sd) => { const d = new T.SphereGeometry(R0, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2); d.rotateZ(-sd * Math.PI / 2); d.scale(0.38, 1, 1); d.translate(sd * 0.2, y, 0); p.push(prep(d, ochre)); });
      [-0.155, -0.02, 0.135].forEach((x) => p.push(cyl(R0 + 0.004, R0 + 0.004, 0.024, 14, 'x', x, y, 0, dark, true)));
      p.push(cyl(R0 + 0.003, R0 + 0.003, 0.008, 14, 'x', 0.06, y, 0, 0x3d3a2e, true));
      [[0.04, 0.14], [0.07, 0.1], [0.06, 0.06]].forEach((b, i) => p.push(box(b[0] + 0.015 * i, y + 0.03 - i * 0.026, R0 - 0.002, b[1] * 0.5, 0.014, 0.006, dark))); // stencil marks
      // nozzle end: neck, valve block, a bracket clamp
      p.push(cyl(0.034, 0.04, 0.05, 8, 'x', -0.268, y, 0, steel), box(-0.3, y, 0, 0.03, 0.06, 0.06, 0x8c7a3a), cyl(0.018, 0.018, 0.04, 6, 'x', -0.33, y, 0, steel));
      p.push(box(-0.31, y + 0.05, 0, 0.012, 0.012, 0.11, 0x5a5c60), box(-0.31, y - 0.05, 0, 0.012, 0.012, 0.11, 0x5a5c60), box(-0.355, y, 0, 0.012, 0.11, 0.012, 0x5a5c60));
      // carry handle
      const h = new T.TorusGeometry(0.058, 0.009, 5, 10, Math.PI); h.translate(0, y + R0 + 0.012, 0); p.push(prep(h, 0x2a2b2e));
      p.push(box(0.058, y + R0 + 0.006, 0, 0.026, 0.016, 0.03, dark), box(-0.058, y + R0 + 0.006, 0, 0.026, 0.016, 0.03, dark));
      // detonator box + antenna
      p.push(box(0.13, y + R0 + 0.014, 0, 0.08, 0.034, 0.055, 0x121214), box(0.11, y + R0 + 0.033, 0.0, 0.03, 0.006, 0.03, 0x2c2e33));
      p.push(xf(cyl(0.0035, 0.0035, 0.1, 5, 'y', 0, 0.05, 0, 0x202022), [0.155, y + R0 + 0.03, -0.018], [0.25, 0, -0.3]));
      GEO.bomb = merge(p);
      GEO.bombLed = box(0.15, y + R0 + 0.034, 0.014, 0.014, 0.008, 0.014, 0xff2020, null, { chan: CH.AUX });
      GEO.bombGlow = [{ p: [0.15, y + R0 + 0.045, 0.014], c: 0xff2a1a, s: 0.16, ch: CH.AUX }];
    }
    const g = new T.Group(); g.name = 'bomb';
    const m = new T.Mesh(GEO.bomb, MAT.prop); m.name = 'canister'; g.add(m);
    const set = ledParts(g, GEO.bombLed, GEO.bombGlow);
    g.add(blobShadow(0.66, 0.34, 0.65));
    return blinker(g, set, 0.8, 0.16);
  }
  // thermal breaching charge: a flat taped block on a back plate with straps, a keypad + display and a blinking red LED.
  // Origin = centre of its back face; it faces +z (mount it on a surface whose outward normal is +z). ~0.32 x 0.24 x 0.1 m
  function thermalCharge() {
    if (!T) throw new Error('HModels.init(THREE) first');
    if (!GEO.therm) {
      const p = [], zb = 0.068;
      p.push(box(0, 0, 0.004, 0.32, 0.24, 0.008, 0x2b2d30));
      p.push(box(0, 0, 0.038, 0.28, 0.2, 0.06, 0x6f7457));
      p.push(box(0, 0.035, zb + 0.0005, 0.27, 0.012, 0.002, 0x5d6247), box(0, -0.045, zb + 0.0005, 0.27, 0.012, 0.002, 0x5d6247)); // tape seams
      [-0.09, 0.09].forEach((x) => { p.push(box(x, 0, 0.038, 0.034, 0.212, 0.066, 0x141518)); p.push(box(x, 0.06, zb + 0.004, 0.042, 0.028, 0.008, 0x8a8d92)); });
      for (let i = 0; i < 7; i++) p.push(box(-0.12 + i * 0.04, -0.104, zb - 0.005, 0.02, 0.016, 0.004, i % 2 ? 0x111111 : 0xf2c21b)); // hazard stripe
      // keypad module
      const kx = 0.0, ky = 0.012, kz = zb + 0.012;
      p.push(box(kx, ky, kz, 0.1, 0.13, 0.024, 0x17181a));
      p.push(box(kx, ky + 0.047, kz + 0.0125, 0.078, 0.024, 0.002, 0x061209));
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) p.push(box(kx - 0.026 + c * 0.026, ky + 0.016 - r * 0.02, kz + 0.013, 0.019, 0.014, 0.004, r === 3 && c !== 1 ? 0xc85a2a : 0xaab0b6));
      // wires to the detonators
      const wires = [[[kx - 0.03, ky - 0.065, kz], [-0.07, -0.09, zb + 0.02], [-0.11, -0.06, zb + 0.004]], [[kx + 0.03, ky - 0.065, kz], [0.06, -0.095, zb + 0.022], [0.1, -0.07, zb + 0.004]]];
      wires.forEach((w, i) => { for (let j = 0; j < 2; j++) p.push(tube(w[j], w[j + 1], 0.0035, i ? 0x2050c8 : 0xc81e1e, 5)); });
      p.push(cyl(0.008, 0.008, 0.05, 6, 'y', -0.11, -0.04, zb + 0.004, 0x9aa0a6), cyl(0.008, 0.008, 0.05, 6, 'y', 0.1, -0.05, zb + 0.004, 0x9aa0a6));
      GEO.therm = merge(p);
      GEO.thermLed = merge([box(kx + 0.036, ky + 0.047, kz + 0.014, 0.01, 0.01, 0.004, 0xff2020, null, { chan: CH.AUX }),
        box(kx - 0.008, ky + 0.047, kz + 0.0135, 0.05, 0.014, 0.002, 0x3cff86, null, { chan: CH.HEAD })]);
      GEO.thermGlow = [{ p: [kx + 0.036, ky + 0.047, kz + 0.03], c: 0xff2a1a, s: 0.12, ch: CH.AUX }, { p: [kx - 0.008, ky + 0.047, kz + 0.03], c: 0x22c860, s: 0.08, ch: CH.HEAD }];
    }
    const g = new T.Group(); g.name = 'thermalCharge';
    const m = new T.Mesh(GEO.therm, MAT.prop); m.name = 'charge'; g.add(m);
    return blinker(g, ledParts(g, GEO.thermLed, GEO.thermGlow), 0.6, 0.2);
  }
  // hazard placard texture for the gas-cylinder pallet
  function warnTexture() {
    if (TEX.warn) return TEX.warn;
    const cv = canvas(256, 192), g = cv.getContext('2d');
    g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, 256, 192);
    g.fillStyle = '#c4161c'; g.fillRect(0, 0, 256, 46); g.lineWidth = 8; g.strokeStyle = '#c4161c'; g.strokeRect(4, 4, 248, 184);
    g.fillStyle = '#fff'; g.font = '900 34px "Arial Black", Impact, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DANGER', 128, 25);
    g.save(); g.translate(64, 118); g.rotate(Math.PI / 4); g.fillStyle = '#d4201f'; g.fillRect(-40, -40, 80, 80); g.lineWidth = 4; g.strokeStyle = '#fff'; g.strokeRect(-34, -34, 68, 68); g.restore();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 92); g.bezierCurveTo(84, 112, 80, 130, 64, 138); g.bezierCurveTo(48, 130, 46, 116, 58, 104); g.bezierCurveTo(58, 114, 62, 116, 64, 112); g.bezierCurveTo(68, 104, 62, 98, 64, 92); g.fill();
    g.font = 'bold 14px Arial'; g.fillText('2', 64, 150);
    g.fillStyle = '#111'; g.textAlign = 'left'; g.font = '900 22px "Arial Black", Arial, sans-serif'; g.fillText('FLAMMABLE', 116, 96); g.fillText('GAS', 116, 122);
    g.font = 'bold 13px Arial'; g.fillStyle = '#333'; g.fillText('NO SMOKING', 118, 150); g.fillText('NO OPEN FLAMES', 118, 168);
    TEX.warn = texFrom(cv); return TEX.warn;
  }
  function gasCylGeo(body, shoulder) {
    const p = [], h = 1.0, R0 = 0.125;
    p.push(cyl(R0, R0, h, 14, 'y', 0, 0.02 + h / 2, 0, body, true), cyl(R0 - 0.005, R0 + 0.004, 0.03, 14, 'y', 0, 0.015, 0, 0x3a3b3e));
    const d = new T.SphereGeometry(R0, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2); d.scale(1, 0.55, 1); d.translate(0, 0.02 + h, 0); p.push(prep(d, shoulder));
    p.push(cyl(R0 + 0.003, R0 + 0.003, 0.05, 14, 'y', 0, h - 0.06, 0, shoulder, true));
    p.push(cyl(0.032, 0.036, 0.06, 8, 'y', 0, h + 0.1, 0, 0xb8913a), box(0, h + 0.145, 0, 0.05, 0.05, 0.05, 0xb8913a), box(0.04, h + 0.14, 0, 0.04, 0.018, 0.018, 0xa07c2e));
    const hw = new T.TorusGeometry(0.03, 0.006, 4, 10); hw.rotateX(Math.PI / 2); hw.translate(0, h + 0.18, 0); p.push(prep(hw, 0x1d1d20));
    p.push(box(0, 0.62, R0 - 0.002, 0.13, 0.17, 0.006, 0xf1e6b8));
    p.push(xf(box(0, 0, 0, 0.05, 0.05, 0.004, 0xd4201f), [0, 0.65, R0 + 0.002], [0, 0, Math.PI / 4]));
    p.push(box(0, 0.575, R0 + 0.002, 0.09, 0.008, 0.003, 0x222222), box(0, 0.56, R0 + 0.002, 0.07, 0.008, 0.003, 0x222222));
    return merge(p);
  }
  // 6 gas cylinders (white/red) with brass valves on a wooden pallet + a hazard placard on a post. ~1.6 x 1.0 m, 1.4 m tall.
  // Origin on the ground at the pallet centre. group.cylinders = the 6 cylinder meshes (origin at their base) so they can be
  // flung individually; group.pallet, group.rack, group.sign.
  function gasCylinders() {
    if (!T) throw new Error('HModels.init(THREE) first');
    if (!GEO.pallet) {
      const p = [], woods = [0xa47a4a, 0x8e6a3e, 0xb08654, 0x9a7244];
      [-0.72, 0, 0.72].forEach((x, i) => p.push(box(x, 0.05, 0, 0.1, 0.09, 1.0, woods[(i + 1) % 4])));
      for (let i = 0; i < 7; i++) p.push(box(0, 0.108, -0.45 + i * 0.15, 1.6, 0.025, 0.11, woods[i % 4]));
      for (let i = 0; i < 3; i++) p.push(box(0, 0.012, -0.44 + i * 0.44, 1.6, 0.022, 0.1, woods[(i + 2) % 4]));
      GEO.pallet = merge(p);
      const q = [];
      q.push(box(0.74, 0.72, 0.415, 0.045, 1.22, 0.045, 0x3a3c40), box(0.74, 1.12, 0.444, 0.46, 0.34, 0.012, 0x2a2c30));
      q.push(box(0, 0.86, -0.36, 1.5, 0.03, 0.02, 0x2a2c30), box(-0.76, 0.5, -0.36, 0.04, 0.8, 0.04, 0x3a3c40), box(0.76, 0.5, -0.36, 0.04, 0.8, 0.04, 0x3a3c40)); // back rail
      GEO.palletRack = merge(q);
      const sg = new T.PlaneGeometry(0.42, 0.315); sg.translate(0.74, 1.12, 0.456); GEO.palletSign = prep(sg);
      GEO.gasW = gasCylGeo(0xe9e7e0, 0xc41b1b); GEO.gasR = gasCylGeo(0xbd1c1c, 0xe9e7e0);
    }
    if (!MAT.sign || MAT.sign.userData.gen !== GEN) { MAT.sign = new T.MeshStandardMaterial({ map: warnTexture(), roughness: 0.6, metalness: 0 }); MAT.sign.userData.gen = GEN; }
    const g = new T.Group(); g.name = 'gasCylinders';
    const pal = new T.Mesh(GEO.pallet, MAT.wood); pal.name = 'pallet'; g.add(pal);
    const rack = new T.Mesh(GEO.palletRack, MAT.prop); rack.name = 'rack'; g.add(rack);
    const sign = new T.Mesh(GEO.palletSign, MAT.sign); sign.name = 'sign'; g.add(sign);
    const cyls = [], r = rng(23);
    [[-0.5, -0.2], [0, -0.21], [0.5, -0.19], [-0.52, 0.2], [0.02, 0.21], [0.48, 0.2]].forEach((c, i) => {
      const m = new T.Mesh(i === 1 || i === 5 ? GEO.gasR : GEO.gasW, MAT.prop); m.name = 'cylinder';
      m.position.set(c[0] + (r() - 0.5) * 0.04, 0.12, c[1]); m.rotation.y = r() * 6.28; if (i === 3) { m.rotation.z = 0.06; m.rotation.x = -0.04; }
      g.add(m); cyls.push(m);
    });
    g.add(blobShadow(2.0, 1.4, 0.7));
    g.cylinders = cyls; g.pallet = pal; g.rack = rack; g.sign = sign;
    return g;
  }
  // one banded banknote bundle (0.156 x 0.02 x 0.066 m, centred, paper band across the middle) for InstancedMesh bursts;
  // same texture/material as cashStack. Returns { geometry, material } (shared: do not dispose per use).
  function billBundle() {
    if (!T) throw new Error('HModels.init(THREE) first');
    cashStack();
    if (!GEO.billBundle) {
      const cw = 512 / 3, ch = 512 / 7;
      const bTop = [0, 0, cw, ch], bLong = [512, 0, 512 + cw, 256 / 7], bEnd = [512, 256, 512 + 512 / 7, 256 + 256 / 7];
      GEO.billBundle = cashBox(0.156, 0.02, 0.066, [bEnd, bEnd, bTop, bTop, bLong, bLong]);
      GEO.billBundle.computeBoundingSphere();
    }
    return { geometry: GEO.billBundle, material: MAT.cash };
  }

  // ================================================================= export
  const HModels = {
    ready: false,
    init: init,
    car: car,
    person: (typeof person === 'function') ? person : null,
    cashStack: (typeof cashStack === 'function') ? cashStack : null,
    cashBag: (typeof cashBag === 'function') ? cashBag : null,
    bomb: bomb, thermalCharge: thermalCharge, gasCylinders: gasCylinders, billBundle: billBundle,
    CREW: CREW_KINDS.slice(), ACCENT: CREW_ACCENT, BONES: BN, SEAT_SURF: SEAT_SURF,
    CHANNELS: CH,
    MULTI: MULTI, MULTI_KINDS: MULTI_KINDS.slice(), POSES: ['idle', 'walk', 'run', 'carry', 'type', 'sit', 'drive', 'cheer', 'fall', 'kneel', 'point', 'lean', 'highfive', 'cover', 'hidden'].concat(POSE4_NAMES, C2_POSE_NAMES, LA_POSE_NAMES),
    CREW2: CREW2, CREW2_KINDS: CREW2_KINDS.slice(), BAR: BAR, LOW: LOW, STOOL: STOOL, GAIT: GAIT, DICE_RELEASE: DICE_RELEASE,
    blendPose: blendPose,
    LA_KINDS: LA_KINDS.slice(), LA_FACTION: LA_FACTION, LA_VARIANTS: LA_VARIANTS, LA_ACCENT: LA_ACCENT, LA_POSES: LA_POSE_NAMES, HELI: HELI, laGlow: (k) => { LA_U.uGlow.value = k; },
  };
  window.HModels = HModels;
})();
