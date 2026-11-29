/* Chapter 4 "THE BATTLE OF KATZIR": the Swarm (הנחיל) — the invaders. Our own designs: classic flying saucers (lens
   hull, dome, spinning rim lights, glowing under-light), tripod walkers, the Overseer (elite) and the mothership.
   Contract: MULTI_SPEC.md section D.   MSwarm.init(ctx) -> swarm (= ctx.swarm)

   swarm.spawn(kind, o)      kind 'scout' | 'bomber' | 'walker' | 'elite' | 'mothership' -> the entity (team 'bad').
                             o = { x, y, z, target: 'hero' | 'town' | entity, hp, from, noDrop (walker: no drop pod),
                             arrive (mothership: glide in from the haze, default true), scale, pods, podHp, coreHp }
   swarm.wave(def, onClear)  def = { name, groups: [{ kind, n, delay, gap, from, target: 'hero' | 'town' | 'mix', hp }], onClear }
                             or a preset name (MSwarm.PRESETS). Returns the number of units; onClear fires once when all are dead.
                             from: 'sky' (default) | 'north' | 'south' | 'east' | 'west' | 'village' | 'mothership' | bearing (rad) | {x, y, z};
                             walkers: an index into world.points.walkerDrops or {x, z} (default: round robin / near the hero).
   swarm.alive(kind?)        living main enemies (or living entities of one kind, parts included: 'pod', 'plate', ...)
   swarm.list                living main enemies            swarm.parts   living sub-entities (plates, eyes, pods, the core)
   swarm.boss                null | { ent, pods[], core, phase 0..4, open, charge 0..1, chargeRate, autoDoom, autoOpen, escorts,
                             rainOnDeath, openCore(), fireDoom(o: { target, dmg, heroDmg, radius, windup, hold, quiet, width }), cancelDoom(), hpK(), onPhase(n), onDeath(), x, y, z, R, group }
                             phases: 0 arriving, 1 pods (core shielded), 2 pods gone (core opens), 3 dying, 4 crashed
   swarm.backdrop(n)         the distant fleet (instanced, non-interactive); backdrop(0) removes it
   swarm.rain()              every living enemy loses power and crashes (the finale); the backdrop fleet falls out of the sky
   swarm.clear(all)          removes enemies, wrecks, strikes, the boss (all = true: the backdrop too). No events, no onClear.
   swarm.tune                { hp, dmg, town, aggro } multipliers (set before spawning; aggro = fire rate / attack slots)
   swarm.max                 cap of living main enemies (waves queue behind it)        swarm.bars = false hides the health bars
   Entities: { team 'bad', kind, x, y, z (hit-sphere centre), r, hp, maxHp, name (i18n key), score (suggested points),
               part (sub-entity), parent, boss (the mothership's hull), wave, state, tgt }
   Events (ctx.emit): 'bossPhase' (n), 'bossOpen' (boss), 'doom' (stage 'windup' | 'fire' | 'end', x, z), 'elite' (what 'half' |
               'stagger', ent), 'swarmSpawn' (ent). Kills go through the kernel ('kill' (ent, info); info.kind 'rain' = the finale,
               info.crit = a weak-spot hit).
   Reading the enemy: scout 'aim' 0.6 s (gun glows) -> 3 bolts, or 'swoop' (a strafing run along a locked line); bomber marks three
               telegraphed circles 1.45 s ahead (takes x1.5 while charging; killing it cancels the strikes); walker 'aim' 0.85 s, the
               point locks 0.5 s before the zap and cover stops it; elite: plates block, the eye (open during the tractor attack)
               takes x2.5 and 60 eye damage staggers it; mothership: pods -> core, the lamps under the hull show the doom charge.
   HUD hints: skip e.boss (the invulnerable hull) and kind 'eye' (hp 1e9, forwards its damage) for bars; e.part marks sub-targets.
   Full report: scratchpad p4/swarm/REPORT.md. */
(function addSwarmStrings() {
  if (typeof I18N === 'undefined') return;
  Object.assign(I18N.he, { ms_swarm: 'הנחיל', ms_scout: 'רחפן', ms_bomber: 'מפציץ', ms_walker: 'הולך', ms_elite: 'המשגיח', ms_plate: 'לוח מגן', ms_eye: 'העין', ms_mothership: 'ספינת האם', ms_pod: 'תותח', ms_core: 'הליבה' });
  Object.assign(I18N.en, { ms_swarm: 'The Swarm', ms_scout: 'Scout', ms_bomber: 'Bomber', ms_walker: 'Tripod', ms_elite: 'The Overseer', ms_plate: 'Shield plate', ms_eye: 'The Eye', ms_mothership: 'The Mothership', ms_pod: 'Cannon pod', ms_core: 'The Core' });
})();

const MSwarm = {
  cur: null,
  // hp / hit radius / suggested score. Tuned against a 10-damage pulse bolt at ~6 shots a second.
  KINDS: {
    scout: { hp: 30, r: 2.0, score: 100 }, bomber: { hp: 95, r: 3.6, score: 250 }, walker: { hp: 75, r: 1.8, score: 200 },
    elite: { hp: 480, r: 4.6, score: 1500 }, mothership: { hp: 1, r: 12.5, score: 5000 },
    plate: { hp: 45, r: 1.9, score: 25, part: true }, eye: { hp: 1e9, r: 1.9, score: 0, part: true },
    pod: { hp: 150, r: 4.6, score: 400, part: true }, core: { hp: 900, r: 6.5, score: 3000, part: true },
  },
  // tested starting points for the director (copy and edit freely)
  PRESETS: {
    scouts: { name: 'scouts', groups: [{ kind: 'scout', n: 5, target: 'hero' }, { kind: 'scout', n: 4, delay: 9, from: 'village', target: 'hero' }] },
    landing: { name: 'landing', groups: [{ kind: 'walker', n: 3, target: 'town' }, { kind: 'scout', n: 3, delay: 4, target: 'hero' }, { kind: 'walker', n: 3, delay: 15, target: 'town' }, { kind: 'walker', n: 1, delay: 19, target: 'hero' }] },
    bombers: { name: 'bombers', groups: [{ kind: 'bomber', n: 2, target: 'town' }, { kind: 'scout', n: 4, delay: 3, target: 'mix' }, { kind: 'bomber', n: 2, delay: 14, target: 'mix' }, { kind: 'walker', n: 2, delay: 18, target: 'town' }] },
    elite: { name: 'elite', groups: [{ kind: 'elite', n: 1, target: 'hero' }, { kind: 'scout', n: 3, delay: 14, target: 'hero' }] },
    boss: { name: 'boss', groups: [{ kind: 'mothership', n: 1 }] },
  },

  init(ctx) {
    if (this.cur) this.stop();
    const T = ctx.T, H = ctx.H, Q = H.q || 'high', LOW = Q === 'low', BLOOM = !!H.bloom, KINDS = this.KINDS, PRESETS = this.PRESETS;
    const PI = Math.PI, TAU = PI * 2;
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
    const wrap = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; }, ease = k => k * k * (3 - 2 * k);
    const gY = (x, z) => ctx.groundY(x, z), hdr = k => BLOOM ? k : Math.min(k, 1), hdl = k => bloomNow ? k : Math.min(k, 1);
    let bloomNow = BLOOM, glowK = 1; // the engine's adaptive quality can drop the bloom pass in mid-battle: HDR colours are scaled back then
    const LIME = 0xa4ff3c, HOT = 0xff4a26, CRIM = 0xff2a4c, DUST = 0xc9b087;
    const root = new T.Group(); root.name = 'swarm'; ctx.scene.add(root);
    const res = [], keep = x => { res.push(x); return x; }, unkeep = x => { const i = res.indexOf(x); if (i >= 0) res.splice(i, 1); return x; };
    const tune = { hp: 1, dmg: 1, town: 1, aggro: 1 };
    const list = [], parts = [], wrecks = [], corpses = [], waves = [], sched = [], strikes = [], rocks = [], tbeams = [];
    let time = 0, heroVX = 0, heroVZ = 0, heroPX = null, heroPZ = 0, attackers = 0, dropI = 0, warmed = false, disposed = false, ownDrops = null;

    /* ---------------- geometry toolkit: merged, vertex-coloured meshes (sRGB hex in, linear out) ---------------- */
    const _c = new T.Color(), _n3 = new T.Matrix3(), _v = new T.Vector3(), _v2 = new T.Vector3(), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _m = new T.Matrix4(), _s = new T.Vector3(1, 1, 1), _e = new T.Euler(), UP = new T.Vector3(0, 1, 0);
    const lin = (hex, k) => { _c.set(hex).convertSRGBToLinear(); if (k !== undefined && k !== 1) _c.multiplyScalar(k); return [_c.r, _c.g, _c.b]; };
    const TR = (x, y, z, rx, ry, rz, sx, sy, sz) => new T.Matrix4().compose(new T.Vector3(x || 0, y || 0, z || 0), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new T.Vector3(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz));
    function Geo() {
      const P = [], N = [], C = [];
      const g = {
        // any three.js geometry in one colour (k = HDR multiplier, fn(position) -> extra multiplier)
        add(geo, hex, m, k, fn) {
          const src = geo.index ? geo.toNonIndexed() : geo, p = src.attributes.position, n = src.attributes.normal, c = lin(hex, k);
          if (m) _n3.getNormalMatrix(m);
          for (let i = 0; i < p.count; i++) {
            _v.fromBufferAttribute(p, i); if (m) _v.applyMatrix4(m); P.push(_v.x, _v.y, _v.z); const f = fn ? fn(_v) : 1;
            _v.fromBufferAttribute(n, i); if (m) _v.applyMatrix3(_n3).normalize(); N.push(_v.x, _v.y, _v.z);
            C.push(c[0] * f, c[1] * f, c[2] * f);
          }
          if (src !== geo) src.dispose(); geo.dispose(); return g;
        },
        // a lathe with hard edges between the bands and smooth normals around the axis.
        // pts = [[radius, y, bandColour, altK], ...]: the colour of the band that starts at this point; every other panel * altK
        lathe(pts, seg, pw, m, k) {
          pw = pw || 1; if (m) _n3.getNormalMatrix(m);
          const put = (r, y, a, nr, ny, c, f) => {
            const ca = Math.cos(a), sa = Math.sin(a);
            _v.set(r * ca, y, r * sa); if (m) _v.applyMatrix4(m); P.push(_v.x, _v.y, _v.z);
            _v.set(nr * ca, ny, nr * sa); if (m) _v.applyMatrix3(_n3).normalize(); N.push(_v.x, _v.y, _v.z);
            C.push(c[0] * f, c[1] * f, c[2] * f);
          };
          for (let b = 0; b < pts.length - 1; b++) {
            const r0 = pts[b][0], y0 = pts[b][1], r1 = pts[b + 1][0], y1 = pts[b + 1][1], dr = r1 - r0, dy = y1 - y0, l = Math.hypot(dr, dy); if (l < 1e-6) continue;
            const nr = dy / l, ny = -dr / l, c = lin(pts[b][2], k), alt = pts[b][3] === undefined ? 1 : pts[b][3];
            for (let s = 0; s < seg; s++) {
              const a0 = s / seg * TAU, a1 = (s + 1) / seg * TAU, f = (Math.floor(s / pw) & 1) ? alt : 1;
              if (r1 > 1e-6) { put(r0, y0, a0, nr, ny, c, f); put(r1, y1, a0, nr, ny, c, f); put(r1, y1, a1, nr, ny, c, f); }
              if (r0 > 1e-6) { put(r0, y0, a0, nr, ny, c, f); put(r1, y1, a1, nr, ny, c, f); put(r0, y0, a1, nr, ny, c, f); }
            }
          }
          return g;
        },
        build() {
          const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('color', new T.Float32BufferAttribute(C, 3));
          o.computeBoundingSphere(); return keep(o);
        },
      };
      return g;
    }
    // n copies of a part around the Y axis (angle 0 = +z, the nose); the part's local +z points outwards
    const around = (n, r, y, fn, a0) => { for (let i = 0; i < n; i++) { const a = (a0 || 0) + i / n * TAU; fn(Math.sin(a) * r, y, Math.cos(a) * r, a, i); } };

    /* ---------------- environment + materials ---------------- */
    // a small daylight environment so the hulls read as polished metal under the Katzir sky
    let envRT = null;
    try {
      const pm = new T.PMREMGenerator(H.renderer), es = new T.Scene(), bm = (c) => new T.MeshBasicMaterial({ color: c, side: T.BackSide });
      const band = (c, y0, y1) => { const m = new T.Mesh(new T.CylinderGeometry(50, 50, y1 - y0, 24, 1, true), bm(c)); m.position.y = (y0 + y1) / 2; es.add(m); };
      es.background = new T.Color().setRGB(0.3, 0.52, 1.0);
      band(new T.Color().setRGB(0.42, 0.33, 0.2), -40, -3); band(new T.Color().setRGB(1.25, 1.3, 1.35), -3, 6); band(new T.Color().setRGB(0.7, 0.9, 1.3), 6, 22); band(new T.Color().setRGB(0.4, 0.62, 1.15), 22, 60);
      const gnd = new T.Mesh(new T.PlaneGeometry(120, 120), new T.MeshBasicMaterial({ color: new T.Color().setRGB(0.4, 0.31, 0.19) })); gnd.rotation.x = -PI / 2; gnd.position.y = -3; es.add(gnd);
      const sun = new T.Mesh(new T.SphereGeometry(5, 10, 8), new T.MeshBasicMaterial({ color: new T.Color().setRGB(14, 13, 11) })); sun.position.set(22, 34, 16); es.add(sun);
      envRT = pm.fromScene(es, 0.03); pm.dispose();
      es.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    } catch (err) { envRT = null; }
    const env = envRT ? envRT.texture : null;
    const mat = (m) => { m.userData.lin = true; return keep(m); };
    const mHull = mat(new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.8, roughness: 0.34, envMap: env, envMapIntensity: 1 }));
    const mGlow = mat(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
    const mAdd = mat(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
    const mPlate = mat(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide }));
    const mRock = mat(new T.MeshStandardMaterial({ color: new T.Color(0x8a7a62).convertSRGBToLinear(), roughness: 0.95, metalness: 0, flatShading: true }));
    const mFar = mat(new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.7, roughness: 0.42, envMap: env, fog: false }));
    const mFarGlow = mat(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }));
    const mFire = mat(new T.MeshBasicMaterial({ color: new T.Color().setRGB(hdr(5), hdr(1.7), hdr(0.3)), toneMapped: false, transparent: true, opacity: 0.9, depthWrite: false }));
    // blob shadow texture (radial alpha)
    const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return keep(new T.CanvasTexture(c)); })();
    const mShadow = mat(new T.MeshBasicMaterial({ color: 0x000000, map: blobTex, transparent: true, opacity: 0.36, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }));
    // the energy bubble around the mothership's core
    const mShield = mat(new T.ShaderMaterial({
      uniforms: { uCol: { value: new T.Color().setRGB(1.0, 0.16, 0.2) }, uT: { value: 0 }, uK: { value: 1 }, uHit: { value: new T.Vector4(0, 1, 0, 1) } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vL;\nvoid main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vL = normalize(position); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 uCol; uniform float uT; uniform float uK; uniform vec4 uHit; varying vec3 vN; varying vec3 vV; varying vec3 vL;\nvoid main() {\n  float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);\n  float lat = asin(clamp(vL.y, -1.0, 1.0)), lon = atan(vL.z, vL.x);\n  float g = max(smoothstep(0.9, 1.0, abs(sin(lat * 9.0 + uT * 0.8))), smoothstep(0.93, 1.0, abs(sin(lon * 8.0 - uT * 0.5))));\n  float d = acos(clamp(dot(vL, uHit.xyz), -1.0, 1.0));\n  float rip = (1.0 - uHit.w) * exp(-pow((d - uHit.w * 2.4) * 5.0, 2.0));\n  float a = (0.07 + f * 1.25 + g * 0.3 * (0.4 + f) + rip * 2.6) * uK;\n  gl_FragColor = vec4(uCol * a, 1.0);\n}',
      transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));

    /* ---------------- smoke / dust / embers: one pooled point cloud ---------------- */
    const SMN = LOW ? 90 : Q === 'med' ? 170 : 280;
    const sm = { p: new Float32Array(SMN * 3), c: new Float32Array(SMN * 3), s: new Float32Array(SMN), a: new Float32Array(SMN), v: new Float32Array(SMN * 3), life: new Float32Array(SMN), max: new Float32Array(SMN), s0: new Float32Array(SMN), s1: new Float32Array(SMN), a0: new Float32Array(SMN), kind: new Uint8Array(SMN), i: 0, on: 0, dirty: false };
    const smGeo = keep(new T.BufferGeometry());
    smGeo.setAttribute('position', new T.BufferAttribute(sm.p, 3)); smGeo.setAttribute('aCol', new T.BufferAttribute(sm.c, 3)); smGeo.setAttribute('aSize', new T.BufferAttribute(sm.s, 1)); smGeo.setAttribute('aAlpha', new T.BufferAttribute(sm.a, 1));
    smGeo.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
    const mSmoke = mat(new T.ShaderMaterial({
      uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uScale: { value: 600 } }]),
      vertexShader: 'attribute float aSize; attribute float aAlpha; attribute vec3 aCol; uniform float uScale; varying float vA; varying vec3 vC;\n#include <fog_pars_vertex>\nvoid main() {\n  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);\n  gl_Position = projectionMatrix * mvPosition;\n  gl_PointSize = min(aSize * uScale / max(0.1, -mvPosition.z), 420.0);\n  vA = aAlpha; vC = aCol;\n  #include <fog_vertex>\n}',
      fragmentShader: 'varying float vA; varying vec3 vC;\n#include <fog_pars_fragment>\nvoid main() {\n  vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard;\n  float a = 1.0 - r;\n  gl_FragColor = vec4(vC, vA * a * a);\n  #include <fog_fragment>\n}',
      transparent: true, depthWrite: false, fog: true }));
    const smPts = new T.Points(smGeo, mSmoke); smPts.frustumCulled = false; smPts.renderOrder = 4; root.add(smPts);
    const SMC = [[0.035, 0.035, 0.04], lin(DUST, 0.75), [0.05, 0.045, 0.045], [0.5, 0.5, 0.52]];
    // kind: 0 dark smoke, 1 dust, 2 fire (an HDR ember that cools into smoke), 3 pale steam
    function puff(x, y, z, vx, vy, vz, s0, s1, life, kind, alpha) {
      const i = sm.i; sm.i = (i + 1) % SMN; const j = i * 3;
      sm.p[j] = x; sm.p[j + 1] = y; sm.p[j + 2] = z; sm.v[j] = vx; sm.v[j + 1] = vy; sm.v[j + 2] = vz;
      sm.life[i] = 0; sm.max[i] = life; sm.s0[i] = s0; sm.s1[i] = s1; sm.a0[i] = alpha === undefined ? 0.7 : alpha; sm.kind[i] = kind || 0;
    }
    function burst(x, y, z, n, size, kind, speed, alpha) {
      if (LOW) n = Math.ceil(n * 0.5); speed = speed || 3;
      for (let i = 0; i < n; i++) { const a = rnd(0, TAU), u = rnd(0.2, 1) * speed; puff(x + rnd(-1, 1) * size * 0.3, y + rnd(0, 1) * size * 0.3, z + rnd(-1, 1) * size * 0.3, Math.cos(a) * u, rnd(0.5, 2.5) * speed * 0.4, Math.sin(a) * u, size * rnd(0.5, 0.9), size * rnd(1.6, 2.6), rnd(1.4, 2.8), kind, alpha); }
    }
    function updSmoke(dt) {
      let on = 0; const hot = hdl(4);
      for (let i = 0; i < SMN; i++) {
        if (sm.max[i] <= 0) continue;
        const j = i * 3, t = sm.life[i] += dt, k = t / sm.max[i];
        if (k >= 1) { sm.max[i] = 0; sm.a[i] = 0; sm.s[i] = 0; continue; }
        on++;
        sm.p[j] += sm.v[j] * dt; sm.p[j + 1] += sm.v[j + 1] * dt; sm.p[j + 2] += sm.v[j + 2] * dt;
        const dr = 1 - Math.min(1, dt * 1.4); sm.v[j] *= dr; sm.v[j + 2] *= dr; sm.v[j + 1] += (1.6 - sm.v[j + 1]) * Math.min(1, dt * 0.9);
        sm.s[i] = sm.s0[i] + (sm.s1[i] - sm.s0[i]) * (1 - (1 - k) * (1 - k));
        sm.a[i] = sm.a0[i] * Math.min(1, k * 9) * Math.pow(1 - k, 1.4);
        const c = SMC[sm.kind[i]];
        if (sm.kind[i] === 2) { const h = Math.max(0, 1 - k * 3.2), h2 = h * h; sm.c[j] = c[0] + hot * h2; sm.c[j + 1] = c[1] + hot * 0.42 * h2 * h; sm.c[j + 2] = c[2] + hot * 0.08 * h2 * h; }
        else { sm.c[j] = c[0]; sm.c[j + 1] = c[1]; sm.c[j + 2] = c[2]; }
      }
      sm.on = on; smPts.visible = on > 0;
      if (on || sm.dirty) { const at = smGeo.attributes; at.position.needsUpdate = true; at.aCol.needsUpdate = true; at.aSize.needsUpdate = true; at.aAlpha.needsUpdate = true; sm.dirty = on > 0; }
      mSmoke.uniforms.uScale.value = (H.H || 720) * 0.5 / Math.tan((H.camera.fov || 60) * PI / 360);
    }

    /* ---------------- fx / audio adapters (everything is optional: the swarm must run with any MFX build) ---------------- */
    const F = {
      shoot(o) { const f = ctx.fx; return f && f.shoot ? f.shoot(o) : null; },
      beam(color, width) { const f = ctx.fx; return f && f.beam ? f.beam({ color, width }) : null; },
      explode(x, y, z, power, color, o) { const f = ctx.fx; if (f && f.explode) { o = o || {}; o.power = power; if (color !== undefined) o.color = color; f.explode(x, y, z, o); } },
      spark(x, y, z, n, color) { const f = ctx.fx; if (f && f.spark) f.spark(x, y, z, n, color); },
      tele(x, z, r, dur, color) { const f = ctx.fx; return f && f.telegraph ? f.telegraph(x, z, r, dur, color === undefined ? HOT : color) : null; },
      ring(x, y, z, radius, color, dur) { const f = ctx.fx; if (f && f.ring) f.ring(x, y, z, { radius, color, dur: dur || 0.6 }); },
      shake(a) { const f = ctx.fx; if (f && f.shake) f.shake(a); },
      dust(x, y, z, size, n) { const f = ctx.fx; if (f && f.dust) f.dust(x, y, z, { size, n: n || 8 }); else if (ctx.world && ctx.world.dust) ctx.world.dust(x, y, z, size * 2, n || 6); },
      flash(color, a) { const f = ctx.fx; if (f && f.flash) f.flash(color, a); },
      bolt(x0, y0, z0, x1, y1, z1, color, dur) { const f = ctx.fx; if (f && f.lightning) { f.lightning(x0, y0, z0, x1, y1, z1, { color, dur }); return true; } return false; },
    };
    const endH = h => { if (h) { try { if (h.end) h.end(); else if (h.dispose) h.dispose(); } catch (err) { /* the fx module may already be gone */ } } };
    // a beam that lives for a moment: from an entity's muzzle offset (or a fixed point) to a fixed point
    function tbeam(e, ox, oy, oz, tx, ty, tz, life, color, width) { const h = F.beam(color, width); if (!h) return; if (h.set) h.set(e ? e.x + ox : ox, e ? e.y + oy : oy, e ? e.z + oz : oz, tx, ty, tz); tbeams.push({ h, e, ox, oy, oz, tx, ty, tz, t: life }); }
    const heroEnt = () => { const h = ctx.hero; return h && h.alive ? h : null; };
    // a shake that fades with the distance from the hero
    function quake(x, z, amp, range) { const h = ctx.hero; if (!h) return; const d = Math.hypot(h.x - x, h.z - z); if (d < range) F.shake(amp * (1 - d / range)); }
    const SFALL = { alienZap: 'pop', alienHit: 'impact', saucerDown: 'crash', walkerStep: 'land', beamCharge: 'riser', beamFire: 'whoosh', mothershipHorn: 'horn', doomCharge: 'riser', doomFire: 'explosion', shieldHit: 'impact', shieldBreak: 'crash' };
    const sndO = { vol: 1, pan: 0, intensity: 0.7, pitch: 1 };
    function snd(name, x, y, z, vol, intensity, pitch) {
      const A = window.HAudio; if (!A || !A.sfx) return;
      if (A.sfxNames && A.sfxNames.indexOf(name) < 0) { name = SFALL[name]; if (!name) return; vol = (vol === undefined ? 1 : vol) * 0.6; }
      let v = vol === undefined ? 1 : vol, pan = 0; const cam = H.camera;
      if (x !== undefined && cam) { const dx = x - cam.position.x, dy = y - cam.position.y, dz = z - cam.position.z, d = Math.hypot(dx, dy, dz), m = cam.matrixWorld.elements; v *= clamp(1.2 - d / 150, 0.1, 1); pan = clamp((dx * m[0] + dy * m[1] + dz * m[2]) / (d + 8), -1, 1) * 0.8; }
      sndO.vol = v; sndO.pan = pan; sndO.intensity = intensity === undefined ? 0.7 : intensity; sndO.pitch = pitch === undefined ? 1 : pitch;
      A.sfx(name, sndO);
    }

    /* ---------------- damage ---------------- */
    const townDmg = (e, base) => base * (e.maxHp || 100) / 100 * tune.town;
    const _hits = [];
    // area damage to everything that is not Swarm (hero, allies, houses). The visuals are the caller's.
    function blast(x, y, z, radius, dGood, dTown, kind, src, skip) {
      const a = ctx.inSphere(null, x, y, z, radius, _hits); if (!a.length) return;
      const hit = a.slice(), info = { kind, x, y, z, src: src || null };
      for (let i = 0; i < hit.length; i++) { const e = hit[i]; if (e.team === 'bad' || e === skip || !e.alive) continue; const d = e.team === 'town' ? townDmg(e, dTown) : dGood * tune.dmg; if (d > 0) ctx.hurt(e, d, info); }
    }
    const later = (d, fn) => { sched.push({ t: time + d, fn }); };

    /* ---------------- targets ---------------- */
    const notHero = e => e.kind !== 'hero';
    const pts = () => (ctx.world && ctx.world.points) || {};
    function homeP() { const h = ctx.hero, p = pts().hilltop; return h || p || { x: 0, y: 0, z: 0 }; }
    function pickHouse(x, z) { let best = null, bd = 1e18; const a = ctx.ents; for (let i = 0; i < a.length; i++) { const e = a[i]; if (e.team !== 'town' || !e.alive) continue; const dx = e.x - x, dz = e.z - z, d = (dx * dx + dz * dz) * rnd(0.6, 1.4); if (d < bd) { bd = d; best = e; } } return best; }
    function acquire(e) {
      const h = heroEnt(); let t = null;
      if (e.aggroT > 0 && e.aggro && e.aggro.alive) t = e.aggro;
      else if (e.lock && e.lock.alive) t = e.lock;
      else if (e.pref === 'town') t = pickHouse(e.x, e.z) || h || ctx.nearest('good', e.x, e.y, e.z);
      else { t = h; if (!h || Math.random() < 0.3) { const a = ctx.nearest('good', e.x, e.y, e.z, 70, notHero); if (a) t = a; } if (!t) t = pickHouse(e.x, e.z); }
      e.tgt = t; return t;
    }
    function target(e, dt) {
      e.retT -= dt; if (e.aggroT > 0) { e.aggroT -= dt; if (e.aggroT <= 0) e.retT = 0; }
      if (!e.tgt || !e.tgt.alive || e.retT <= 0) { const keepT = e.tgt && e.tgt.alive && e.tgt.team === 'town' && e.pref === 'town' && !(e.aggroT > 0); if (!keepT) acquire(e); e.retT = rnd(3, 5.5); }
      return e.tgt;
    }
    const maxAtk = () => Math.max(1, Math.round((3 + (list.length > 9 ? 1 : 0)) * tune.aggro));
    const setState = (e, s) => { e.state = s; e.st = 0; };

    /* ---------------- entities ---------------- */
    function onHitCommon(dmg, info) {
      if (this.exposed) dmg *= this.exposed;
      this.hitT = 0.14; this.lastHit = time;
      const s = info && info.src; if (s && s.team === 'good' && s.alive && s !== this.tgt && this.canAggro && Math.random() < this.canAggro) { this.aggro = s; this.aggroT = 5; this.tgt = s; }
      snd('alienHit', this.x, this.y, this.z, 0.45, 0.5);
      return dmg;
    }
    function gone(e) {
      let i = list.indexOf(e); if (i >= 0) list.splice(i, 1); i = parts.indexOf(e); if (i >= 0) parts.splice(i, 1);
      if (e.wave) { e.wave.alive--; e.wave = null; } e.atk = false;
    }
    function newEnt(kind, o, extra) {
      const K = KINDS[kind], hp = (o && o.hp) || K.hp * (K.part && kind !== 'pod' && kind !== 'core' ? 1 : tune.hp);
      const e = ctx.add(Object.assign({ team: 'bad', kind, x: (o && o.x) || 0, y: (o && o.y) || 0, z: (o && o.z) || 0, r: K.r, hp, maxHp: hp, score: K.score, name: 'ms_' + kind, part: !!K.part, parent: null, boss: false,
        vx: 0, vy: 0, vz: 0, h: 0, pitch: 0, bank: 0, rollA: 0, lat: 0, state: '', st: 0, tgt: null, lock: null, pref: 'hero', retT: 0, aggro: null, aggroT: 0, canAggro: 0, charge: 0, hitT: 0, lastHit: -9, cd: 0, atk: false, wave: null, obj: null, mat: null, mats: null, seed: Math.random() * 100, exposed: 0, smT: 0, flashed: false, onHit: onHitCommon }, extra));
      (K.part ? parts : list).push(e);
      return e;
    }
    function applyTarget(e, o) { const t = o && o.target; if (t && typeof t === 'object') { e.lock = t; e.tgt = t; e.pref = t.team === 'town' ? 'town' : 'hero'; } else if (t === 'town') e.pref = 'town'; else e.pref = 'hero'; }
    // an object leaves the scene: free its per-entity materials (shared geometry / materials stay)
    function drop(obj, mats) { if (obj && obj.parent) obj.parent.remove(obj); if (mats) for (const m of mats) if (m) m.dispose(); }

    /* ---------------- models ---------------- */
    const sphereGeo = keep(new T.SphereGeometry(1, 10, 8));
    // --- the scout: a small classic saucer with a twin-prong gun under the nose
    const gScout = (() => {
      const S = 0xaeb7c1, D = 0x5b636e, K = 0x2f353e, G = 0x2c6f86, seg = LOW ? 14 : 20;
      const hull = Geo().lathe([[0, -0.4, D], [0.56, -0.4, K], [0.8, -0.5, D], [1.04, -0.4, S, 0.8], [1.8, -0.13, S, 0.9], [2.1, -0.04, K], [2.15, 0.03, K], [2.04, 0.1, S, 0.82], [1.1, 0.34, D], [0.84, 0.37, K], [0.8, 0.46, G], [0.72, 0.63, G], [0.52, 0.8, G], [0.26, 0.9, G], [0, 0.93, G]], seg, 2)
        .add(new T.BoxGeometry(0.15, 0.13, 0.9), K, TR(0.36, -0.19, 1.68)).add(new T.BoxGeometry(0.15, 0.13, 0.9), K, TR(-0.36, -0.19, 1.68))
        .add(new T.BoxGeometry(0.07, 0.42, 0.7), D, TR(0, 0.5, -1.3, -0.35)).build();
      const li = Geo(); around(8, 2.12, 0.03, (x, y, z, a) => li.add(new T.BoxGeometry(0.22, 0.1, 0.14), LIME, TR(x, y, z, 0, a), hdr(3.4)));
      li.add(new T.TorusGeometry(0.85, 0.035, 5, 20), LIME, TR(0, 0.41, 0, PI / 2), hdr(2.4)).add(new T.CircleGeometry(0.5, 14), LIME, TR(0, -0.405, 0, PI / 2), hdr(3.2)).add(new T.TorusGeometry(0.93, 0.03, 5, 20), LIME, TR(0, -0.47, 0, PI / 2), hdr(2));
      const chg = Geo().add(new T.SphereGeometry(0.2, 8, 6), HOT, null, hdr(7)).add(new T.SphereGeometry(0.09, 6, 5), HOT, TR(0.36, 0, 0), hdr(6)).add(new T.SphereGeometry(0.09, 6, 5), HOT, TR(-0.36, 0, 0), hdr(6)).build();
      const cone = Geo().add(new T.CylinderGeometry(0.5, 1.7, 3.2, 14, 1, true), LIME, TR(0, -2.02, 0), hdr(0.13), v => Math.pow(clamp((v.y + 3.62) / 3.2, 0, 1), 2)).build();
      return { hull, lights: li.build(), chg, cone, chgPos: [0, -0.19, 2.16] };
    })();
    // --- the bomber: a heavy disc with a hazard band, three engine nacelles and a belly cannon
    const gBomber = (() => {
      const S = 0x7f8893, D = 0x444b55, K = 0x262b33, Y = 0xe0b12c, G = 0x1f5568, seg = LOW ? 18 : 28;
      const hull = Geo().lathe([[0, -1.22, K], [0.95, -1.22, K], [1.3, -1.34, D], [1.56, -1.12, S, 0.82], [2.5, -0.62, S, 0.9], [3.95, -0.22, K], [4.4, -0.08, K], [4.47, 0.04, K], [4.32, 0.14, Y, 0.2], [3.72, 0.3, S, 0.85], [2.5, 0.62, D], [2.0, 0.7, K], [1.95, 0.84, G], [1.75, 1.08, G], [1.3, 1.32, G], [0.7, 1.46, G], [0, 1.5, G]], seg, 2);
      around(3, 4.05, 0.22, (x, y, z, a) => hull.add(new T.BoxGeometry(1.1, 0.6, 2.0), D, TR(x, y, z, 0, a)).add(new T.BoxGeometry(0.8, 0.36, 0.5), K, TR(x * 1.2, y, z * 1.2, 0, a)), PI);
      hull.add(new T.BoxGeometry(2.0, 0.3, 0.5), K, TR(0, 0.05, 4.3)); // the visor housing = the nose
      const li = Geo(); around(12, 4.45, 0.04, (x, y, z, a) => li.add(new T.BoxGeometry(0.3, 0.13, 0.16), LIME, TR(x, y, z, 0, a), hdr(3.4)), TAU / 24);
      li.add(new T.TorusGeometry(1.44, 0.05, 5, 24), LIME, TR(0, -1.33, 0, PI / 2), hdr(2.4)).add(new T.TorusGeometry(2.02, 0.045, 5, 24), LIME, TR(0, 0.76, 0, PI / 2), hdr(2.2));
      const st = Geo().add(new T.BoxGeometry(1.7, 0.14, 0.1), HOT, TR(0, 0.06, 4.57), hdr(3.5)); // the red visor: fixed (does not spin)
      around(3, 5.05, 0.22, (x, y, z, a) => st.add(new T.BoxGeometry(0.62, 0.2, 0.1), LIME, TR(x, y, z, 0, a), hdr(3)), PI);
      const belly = keep(new T.CircleGeometry(0.92, 18)); belly.rotateX(PI / 2);
      const cone = Geo().add(new T.CylinderGeometry(0.9, 3.2, 7, 16, 1, true), 0xffffff, TR(0, -4.74, 0), 1, v => Math.pow(clamp((v.y + 8.24) / 7, 0, 1), 2)).build();
      return { hull: hull.build(), lights: li.build(), fixed: st.build(), belly, cone };
    })();
    // --- the walker: a tripod with a visor eye
    const WL1 = 2.7, WL2 = 3.3, WBH = 3.6;
    const gWalker = (() => {
      const S = 0x9aa3ad, D = 0x4d545e, K = 0x2a2f37, seg = LOW ? 12 : 16;
      const head = Geo().lathe([[0, -0.75, K], [0.5, -0.75, D], [0.9, -0.5, S, 0.82], [1.45, -0.12, K], [1.52, 0, K], [1.4, 0.14, S, 0.84], [0.9, 0.5, D], [0.6, 0.58, K], [0.55, 0.72, S], [0.3, 0.95, S], [0, 1.0, S]], seg, 2)
        .add(new T.BoxGeometry(1.0, 0.46, 0.4), K, TR(0, 0.1, 1.28)).add(new T.SphereGeometry(0.55, 8, 6), D, TR(0, -0.95, 0)).add(new T.CylinderGeometry(0.03, 0.05, 1.1, 5), K, TR(-0.4, 1.4, -0.3)).build();
      const li = Geo().add(new T.BoxGeometry(0.78, 0.2, 0.08), HOT, TR(0, 0.1, 1.49), hdr(3.4)); around(6, 1.5, 0.01, (x, y, z, a) => li.add(new T.BoxGeometry(0.16, 0.09, 0.12), LIME, TR(x, y, z, 0, a), hdr(3)), TAU / 12);
      li.add(new T.SphereGeometry(0.07, 5, 4), LIME, TR(-0.4, 1.96, -0.3), hdr(4));
      const chg = Geo().add(new T.SphereGeometry(0.22, 8, 6), HOT, null, hdr(7)).build();
      const thigh = Geo().add(new T.CylinderGeometry(0.13, 0.17, WL1, 6), D, TR(0, WL1 / 2, 0)).add(new T.SphereGeometry(0.26, 7, 5), K, TR(0, WL1, 0)).add(new T.SphereGeometry(0.24, 7, 5), K).build();
      const shin = Geo().add(new T.CylinderGeometry(0.06, 0.14, WL2, 6), S, TR(0, WL2 / 2, 0)).add(new T.ConeGeometry(0.34, 0.5, 5), K, TR(0, WL2 - 0.2, 0, PI)).build();
      const pod = Geo().lathe([[0, -2.3, K], [0.9, -1.9, D], [1.6, -0.8, S, 0.82], [1.72, 0.4, K], [1.3, 1.6, S, 0.82], [0.6, 2.4, D], [0, 2.6, D]], seg, 2).build();
      const podL = Geo(); around(4, 1.74, -0.2, (x, y, z, a) => podL.add(new T.BoxGeometry(0.1, 2.2, 0.1), LIME, TR(x, y, z, 0, a), hdr(3)));
      return { head, lights: li.build(), chg, thigh, shin, pod, podL: podL.build() };
    })();
    const WMAX = LOW ? 8 : 12, LEGN = WMAX * 3;
    const legT = new T.InstancedMesh(gWalker.thigh, mHull, LEGN), legS = new T.InstancedMesh(gWalker.shin, mHull, LEGN);
    for (const m of [legT, legS]) { m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); root.add(m); }
    // blob shadows for everything that flies or walks (one draw call)
    const SHN = 48, shGeo = keep(new T.PlaneGeometry(2, 2)); shGeo.rotateX(-PI / 2);
    const shadows = new T.InstancedMesh(shGeo, mShadow, SHN); shadows.count = 0; shadows.frustumCulled = false; shadows.instanceMatrix.setUsage(T.DynamicDrawUsage); shadows.renderOrder = 1; root.add(shadows);
    // health bars: billboards above damaged enemies (one draw call)
    const BARN = 64, barGeo = keep(new T.PlaneGeometry(1, 1)); barGeo.translate(0.5, 0, 0);
    const mBar = mat(new T.MeshBasicMaterial({ toneMapped: false, depthTest: false, transparent: true, opacity: 0.92, fog: false }));
    const bars = new T.InstancedMesh(barGeo, mBar, BARN); bars.frustumCulled = false; bars.renderOrder = 20; bars.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for (let i = 0; i < BARN; i++) bars.setColorAt(i, _c.setRGB(1, 1, 1)); bars.count = 0; root.add(bars);
    // rocks for the Overseer's tractor beam
    const rockGeo = (() => { const g = new T.IcosahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.78 + (((Math.sin(p.getX(i) * 12.9 + p.getY(i) * 78.2 + p.getZ(i) * 37.7) * 43758.5) % 1) + 1) % 1 * 0.4; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.85, p.getZ(i) * k); } g.computeVertexNormals(); return keep(g); })();

    function mkSaucer(G) {
      const obj = new T.Group(), mat = mHull.clone(), hull = new T.Mesh(G.hull, mat), ring = new T.Mesh(G.lights, mGlow);
      obj.rotation.order = 'YXZ'; obj.add(hull, ring);
      let chg = null, cone = null;
      if (G.chgPos) { chg = new T.Mesh(G.chg, mGlow); chg.position.set(G.chgPos[0], G.chgPos[1], G.chgPos[2]); obj.add(chg); }
      if (G === gScout && !LOW) { cone = new T.Mesh(G.cone, mAdd); cone.renderOrder = 3; obj.add(cone); }
      root.add(obj);
      return { obj, mat, hull, ring, chg, cone };
    }

    /* ---------------- flight ---------------- */
    function fly(e, px, py, pz, sp, acc, dt) {
      const dx = px - e.x, dy = py - e.y, dz = pz - e.z, d = Math.hypot(dx, dy, dz), v = d > 0.001 ? Math.min(sp, d * 1.8) / d : 0;
      let ax = dx * v - e.vx, ay = dy * v - e.vy, az = dz * v - e.vz; const a = Math.hypot(ax, ay, az), m = acc * dt;
      if (a > m) { const k = m / a; ax *= k; ay *= k; az *= k; }
      e.vx += ax; e.vy += ay; e.vz += az;
      e.lat = (ax * Math.cos(e.h) - az * Math.sin(e.h)) / dt;
      e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
      const g = gY(e.x, e.z) + e.minAlt; if (e.y < g) { e.y += (g - e.y) * Math.min(1, dt * 6); if (e.vy < 0) e.vy *= 0.5; }
    }
    function poseSaucer(e, dt, yawT, pitchT) {
      e.h += wrap(yawT - e.h) * Math.min(1, dt * 5); e.pitch = damp(e.pitch, pitchT, 6, dt); e.bank = damp(e.bank, clamp(-e.lat * 0.018, -0.55, 0.55), 5, dt);
      if (e.rollA) { const d = dt * TAU / 0.5; e.rollA = Math.abs(e.rollA) <= d ? 0 : e.rollA - Math.sign(e.rollA) * d; }
      let wx = 0, wz = 0;
      if (e.hp < e.maxHp * 0.4) { wx = Math.sin(time * 9 + e.seed) * 0.09; wz = Math.cos(time * 7.3 + e.seed) * 0.11; e.smT -= dt; if (e.smT <= 0) { e.smT = 0.12; puff(e.x, e.y, e.z, rnd(-1, 1), rnd(0.5, 2), rnd(-1, 1), e.r * 0.4, e.r * 1.1, 1.1, Math.random() < 0.3 ? 2 : 0, 0.55); } }
      const f = e.hitT > 0 ? e.hitT / 0.14 : 0, o = e.obj;
      o.position.set(e.x, e.y, e.z); o.rotation.set(e.pitch + wx, e.h, e.bank + e.rollA + wz, 'YXZ'); o.scale.setScalar(1 + f * 0.07);
      if (f > 0 || e.flashed) { e.mat.emissive.setRGB(f * 0.8, f * 0.8, f * 0.8); e.flashed = f > 0; }
      e.ring.rotation.y += dt * e.spin;
    }
    const velYaw = (e) => (e.vx * e.vx + e.vz * e.vz > 4 ? Math.atan2(e.vx, e.vz) : e.h);
    const _mz = { x: 0, y: 0, z: 0 };
    function muzzle(e, fwd, down) { _mz.x = e.x + Math.sin(e.h) * fwd; _mz.y = e.y - down - Math.sin(e.pitch) * fwd; _mz.z = e.z + Math.cos(e.h) * fwd; return _mz; }
    function bolt(e, x, y, z, tx, ty, tz, speed, dmg, size, o) {
      const p = { x, y, z, tx, ty, tz, speed, team: 'bad', dmg: dmg * tune.dmg, r: 0.3, color: HOT, size: size || 0.24, life: 3.2, kind: 'bolt', owner: e };
      if (o) Object.assign(p, o);
      return F.shoot(p);
    }

    /* ---------------- scout ---------------- */
    function spawnScout(o) {
      const e = newEnt('scout', o, { minAlt: 3.2, spin: rnd(2.4, 3.6) * (Math.random() < 0.5 ? -1 : 1), orbR: rnd(15, 25), orbH: rnd(7, 11.5), orbDir: Math.random() < 0.5 ? -1 : 1, orbA: 0, dodgeCd: rnd(1, 3), canAggro: 0.6, shots: 0, shotT: 0, phase: 0, sdx: 0, sdz: 1, spx: 0, spz: 0, ax: 0, ay: 0, az: 0, onKill: killFlyer });
      Object.assign(e, mkSaucer(gScout)); e.cd = o.cd !== undefined ? o.cd : rnd(1.2, 3.2); applyTarget(e, o);
      const c = homeP(); e.orbA = Math.atan2(e.z - c.z, e.x - c.x); setState(e, 'enter'); e.h = Math.atan2(c.x - e.x, c.z - e.z);
      e.obj.position.set(e.x, e.y, e.z); return e;
    }
    function updScout(e, dt) {
      const tg = target(e, dt), c = tg || homeP(), tx = c.x, tz = c.z, town = !!tg && tg.team === 'town', ty = tg ? (town ? tg.y + 1 : tg.y) : gY(tx, tz) + 1, gy = gY(tx, tz);
      let px = e.x, py = e.y, pz = e.z, sp = 0, acc = 30, yaw = velYaw(e), pitch = 0;
      const hd = Math.hypot(tx - e.x, tz - e.z);
      if (e.state === 'enter' || e.state === 'orbit') {
        const R = e.orbR + (town ? (tg.r || 5) : 0);
        e.orbA += e.orbDir * dt * (12 / R);
        px = tx + Math.cos(e.orbA) * R; pz = tz + Math.sin(e.orbA) * R; py = Math.max(gy, gY(px, pz)) + e.orbH + (town ? 5 : 0) + Math.sin(time * 1.3 + e.seed) * 1.3; sp = 15; // clear of the roofs
        if (e.state === 'enter') { sp = 32; if ((px - e.x) * (px - e.x) + (py - e.y) * (py - e.y) + (pz - e.z) * (pz - e.z) < 200) setState(e, 'orbit'); }
        else {
          e.cd -= dt;
          if (tg && e.cd <= 0) {
            if (hd < 48 + (town ? tg.r || 5 : 0) && (town || attackers < maxAtk())) {
              e.atk = !town; if (e.atk) attackers++;
              if (!town && tg.kind === 'hero' && hd > 11 && Math.random() < 0.36) { const d = hd || 1; e.sdx = (tx - e.x) / d; e.sdz = (tz - e.z) / d; e.spx = tx; e.spz = tz; e.phase = 0; e.shotT = 0; setState(e, 'swoop'); }
              else setState(e, 'aim');
              snd('beamCharge', e.x, e.y, e.z, 0.35, 0.3, 1.5);
            } else e.cd = 0.35;
          }
          // jink out of the hero's line of fire now and then
          e.dodgeCd -= dt; const h = ctx.hero;
          if (e.dodgeCd <= 0 && h && h.alive && h.aim) {
            const ax = e.x - h.x, ay = e.y - h.y, az = e.z - h.z, d = Math.hypot(ax, ay, az) || 1;
            if (d < 75 && (ax * h.aim.dx + ay * h.aim.dy + az * h.aim.dz) / d > 0.9972) { e.dodgeCd = rnd(2.4, 3.8); if (Math.random() < 0.55) { const s = Math.random() < 0.5 ? -1 : 1, l = Math.hypot(ax, az) || 1; e.vx += -az / l * s * 15; e.vz += ax / l * s * 15; e.vy += rnd(-2, 4); e.rollA = TAU * s; snd('whoosh', e.x, e.y, e.z, 0.3, 0.4, 1.4); } }
          }
        }
      } else if (e.state === 'aim') { // wind-up: brakes, turns its nose on the target, the gun glows
        e.charge = Math.min(1, e.st / 0.6); yaw = Math.atan2(tx - e.x, tz - e.z); pitch = clamp(Math.atan2(e.y - ty, hd), -0.2, 0.7);
        if (!tg) { e.atk = false; e.charge = 0; setState(e, 'orbit'); }
        else if (e.st >= 0.6) { const lead = tg.kind === 'hero' ? 0.25 * tune.aggro : 0; e.ax = tx + heroVX * lead; e.ay = ty; e.az = tz + heroVZ * lead; e.shots = 3; e.shotT = 0; setState(e, 'burst'); }
      } else if (e.state === 'burst') {
        yaw = Math.atan2(e.ax - e.x, e.az - e.z); pitch = clamp(Math.atan2(e.y - e.ay, Math.hypot(e.ax - e.x, e.az - e.z)), -0.2, 0.7);
        e.shotT -= dt;
        if (e.shotT <= 0 && e.shots > 0) { e.shots--; e.shotT = 0.14; const m = muzzle(e, 2.2, 0.19), sx = town ? 1.6 : 0.5; bolt(e, m.x, m.y, m.z, e.ax + rnd(-sx, sx), e.ay + rnd(-0.3, 0.3), e.az + rnd(-sx, sx), 42, town && tg ? townDmg(tg, 1.2) / tune.dmg : 4); snd('alienZap', m.x, m.y, m.z, 0.55, 0.6, rnd(0.92, 1.1)); e.vx -= Math.sin(e.h) * 1.5; e.vz -= Math.cos(e.h) * 1.5; }
        e.charge = e.shots / 3;
        if (e.shots <= 0 && e.st > 0.55) { e.atk = false; e.cd = rnd(2.4, 4.2) / tune.aggro; setState(e, 'orbit'); }
      } else if (e.state === 'swoop') { // a strafing run along a locked line: a row of impacts walks towards the hero
        const s = (e.x - e.spx) * e.sdx + (e.z - e.spz) * e.sdz;
        yaw = Math.atan2(e.sdx, e.sdz);
        if (e.phase === 0) { e.charge = Math.min(1, e.st / 0.55); pitch = 0.45; if (e.st >= 0.55) { e.phase = 1; snd('whoosh', e.x, e.y, e.z, 0.6, 0.7, 0.8); } }
        else {
          const ahead = s + 20; px = e.spx + e.sdx * ahead; pz = e.spz + e.sdz * ahead; sp = 26; acc = 44; pitch = s < 4 ? 0.4 : -0.25;
          py = Math.max(gY(e.x, e.z), gY(e.x + e.sdx * 9, e.z + e.sdz * 9)) + (s < 5 ? 5.6 : 5.6 + (s - 5) * 0.55);
          if (s > -22 && s < 3) {
            e.charge = 1; e.shotT -= dt;
            if (e.shotT <= 0) { e.shotT = 0.1; const gx = e.x + e.sdx * 8.5, gz = e.z + e.sdz * 8.5, m = muzzle(e, 2.2, 0.19); bolt(e, m.x, m.y, m.z, gx + rnd(-0.35, 0.35), gY(gx, gz) + 0.7, gz + rnd(-0.35, 0.35), 72, 3, 0.2); snd('alienZap', m.x, m.y, m.z, 0.4, 0.5, 1.25); }
          } else e.charge = 0.15;
          if (s > 24 || e.st > 6) { e.atk = false; e.charge = 0; e.cd = rnd(3, 5) / tune.aggro; e.orbA = Math.atan2(e.z - tz, e.x - tx); setState(e, 'orbit'); }
        }
      }
      fly(e, px, py, pz, sp, acc, dt);
      poseSaucer(e, dt, yaw, pitch);
      e.chg.visible = e.charge > 0.02; e.chg.scale.setScalar(0.4 + e.charge * (1.7 + Math.sin(time * 45) * 0.2));
    }

    /* ---------------- bomber ---------------- */
    function spawnBomber(o) {
      const e = newEnt('bomber', o, { minAlt: 12, spin: 1.5, canAggro: 0, bx: 0, bz: 1, alt: rnd(20, 25), rdx: 0, rdz: 1, marked: false, mt: 0, onKill: killFlyer });
      Object.assign(e, mkSaucer(gBomber));
      e.fixed = new T.Mesh(gBomber.fixed, mGlow); e.obj.add(e.fixed);
      e.bmat = new T.MeshBasicMaterial({ toneMapped: false }); e.bmat.userData.lin = true; e.belly = new T.Mesh(gBomber.belly, e.bmat); e.belly.position.y = -1.235; e.obj.add(e.belly);
      e.cmat = mAdd.clone(); e.cone = new T.Mesh(gBomber.cone, e.cmat); e.cone.renderOrder = 3; e.obj.add(e.cone); e.cone.visible = !LOW;
      e.chg = new T.Mesh(sphereGeo, e.bmat); e.chg.position.y = -1.5; e.chg.scale.setScalar(0.01); e.obj.add(e.chg);
      e.mats = [e.bmat, e.cmat]; applyTarget(e, o);
      const c = acquire(e) || homeP(), d = Math.hypot(e.x - c.x, e.z - c.z) || 1; e.bx = (e.x - c.x) / d; e.bz = (e.z - c.z) / d; e.h = Math.atan2(-e.bx, -e.bz); setState(e, 'approach');
      e.obj.position.set(e.x, e.y, e.z); return e;
    }
    function addStrike(e, x, z, delay, R, dGood, dTown) {
      const y = gY(x, z); strikes.push({ e, x, y, z, t: delay, R, dGood, dTown, tele: F.tele(x, z, R, delay, HOT), fired: false, bt: 0, beam: null });
    }
    function updBomber(e, dt) {
      const tg = target(e, dt), c = tg || homeP(), tx = c.x, tz = c.z, gy = gY(tx, tz);
      let px, py, pz, sp = 19, acc = 13;
      if (e.state === 'approach') {
        px = tx + e.bx * 64; pz = tz + e.bz * 64; py = gy + e.alt;
        if (Math.hypot(px - e.x, pz - e.z) < 16 && tg) { const d = Math.hypot(tx - e.x, tz - e.z) || 1; e.rdx = (tx - e.x) / d; e.rdz = (tz - e.z) / d; e.marked = false; e.mt = 0; setState(e, 'run'); }
      } else if (e.state === 'run') {
        const s = (tx - e.x) * e.rdx + (tz - e.z) * e.rdz; // metres still to fly to the target along the run
        px = e.x + e.rdx * 30; pz = e.z + e.rdz * 30; py = gy + e.alt; sp = 15;
        if (!e.marked) { const off = (e.x - tx) * -e.rdz + (e.z - tz) * e.rdx; px += e.rdz * off * 0.8; pz -= e.rdx * off * 0.8; } // stay on the line
        if (!e.marked && tg && s < 25) {
          e.marked = true; e.mt = 0; e.exposed = 1.5;
          const lead = tg.kind === 'hero' ? 0.55 : 0, cx = tx + heroVX * lead, cz = tz + heroVZ * lead, town = tg.team === 'town';
          for (let i = 0; i < 3; i++) { const o = (i - 1) * 6.5, j = rnd(-1.6, 1.6); addStrike(e, cx + e.rdx * o - e.rdz * j, cz + e.rdz * o + e.rdx * j, 1.45 + i * 0.28, 4.6, 20, 8); }
          snd('beamCharge', e.x, e.y, e.z, 0.9, 0.8);
        }
        if (e.marked) { e.mt += dt; e.charge = Math.min(1, e.mt / 1.45); if (e.mt > 2.3) { e.exposed = 0; e.charge = Math.max(0, 1 - (e.mt - 2.3) * 3); } }
        if (s < -32 || e.st > 14 || !tg) setState(e, 'egress');
      } else { // egress: climb away, come round for the next run
        px = e.x + e.rdx * 40; pz = e.z + e.rdz * 40; py = gy + e.alt + 9; sp = 22; e.charge = Math.max(0, e.charge - dt * 2); e.exposed = 0;
        if (e.st > 3.4) { const n = acquire(e) || homeP(), a = Math.atan2(e.z - n.z, e.x - n.x) + rnd(-0.9, 0.9); e.bx = Math.cos(a); e.bz = Math.sin(a); e.alt = rnd(20, 25); setState(e, 'approach'); }
      }
      fly(e, px, py, pz, sp, acc, dt);
      poseSaucer(e, dt, velYaw(e), 0);
      // the belly cannon heats from lime to white-hot while the strikes charge
      const k = e.charge, hk = hdl(2.6 + k * 6), fl = 1 + Math.sin(time * 50) * 0.12 * k;
      e.bmat.color.setRGB((0.36 + k * 0.64) * hk * fl, (1 - k * 0.55) * hk * fl, (0.05 + k * 0.25) * hk * fl);
      e.cmat.color.setRGB(0.07 + k * 0.75, 0.14 - k * 0.03, 0.03); e.chg.visible = k > 0.02; e.chg.scale.setScalar(0.01 + k * (0.75 + Math.sin(time * 38) * 0.12));
    }
    function updStrikes(dt) {
      for (let i = strikes.length - 1; i >= 0; i--) {
        const s = strikes[i];
        if (!s.fired) {
          if (!s.e.alive) { endH(s.tele); strikes.splice(i, 1); continue; }
          s.t -= dt;
          if (s.t <= 0) {
            s.fired = true; s.bt = 0.32; endH(s.tele); s.beam = F.beam(HOT, 1.1);
            blast(s.x, s.y + 0.5, s.z, s.R, s.dGood, s.dTown, 'strike', s.e);
            F.explode(s.x, s.y + 0.6, s.z, 1.5, 0xff8a3a); burst(s.x, s.y + 0.5, s.z, 5, 2.4, 1, 4, 0.5);
            snd('beamFire', s.x, s.y, s.z, 0.9, 0.8); quake(s.x, s.z, 0.5, 40);
          }
        } else {
          s.bt -= dt; if (s.beam && s.beam.set) s.beam.set(s.e.x, s.e.y - 1.4, s.e.z, s.x, s.y, s.z);
          if (s.bt <= 0) { endH(s.beam); strikes.splice(i, 1); }
        }
      }
    }

    /* ---------------- death: an explosion, then a burning wreck that spins down and crashes ---------------- */
    const WMAXN = LOW ? 5 : 9;
    function toWreck(obj, x, y, z, vx, vy, vz, size, mats, o) {
      const w = { obj, x, y, z, vx, vy, vz, wx: rnd(-2.6, 2.6), wy: rnd(3, 6) * (Math.random() < 0.5 ? -1 : 1), wz: rnd(-2.6, 2.6), size, t: 0, state: 'fall', rest: (o && o.rest) || (LOW ? 3 : 6), smT: 0, mats: mats || null, fire: null, power: (o && o.power) || clamp(size * 0.42, 0.7, 2.6), g: (o && o.g) || 15 };
      w.fire = new T.Mesh(sphereGeo, mFire); w.fire.scale.setScalar(size * 0.42); obj.add(w.fire);
      wrecks.push(w);
      // never keep more than a handful: the oldest resting wreck goes first
      let n = 0; for (const k of wrecks) if (k.state !== 'fall') n++;
      if (n > WMAXN) for (const k of wrecks) if (k.state === 'rest') { k.state = 'sink'; k.t = 0; break; }
      return w;
    }
    function charSaucer(e) { // lights out, hull scorched
      if (e.ring) e.ring.visible = false; if (e.chg) e.chg.visible = false; if (e.cone) e.cone.visible = false; if (e.fixed) e.fixed.visible = false; if (e.belly) e.belly.visible = false; if (e.iris) e.iris.visible = false;
      if (e.mat) { e.mat.color.setRGB(0.2, 0.19, 0.18); e.mat.emissive.setRGB(0, 0, 0); e.mat.envMapIntensity = 0.3; e.mat.roughness = 0.7; }
      e.obj.scale.setScalar(1);
    }
    function killFlyer(info) {
      const e = this; gone(e);
      const big = e.kind === 'elite' ? 3 : e.kind === 'bomber' ? 2 : 1.25;
      F.explode(e.x, e.y, e.z, big, 0xffa24a); burst(e.x, e.y, e.z, e.kind === 'scout' ? 4 : 8, e.r * 1.1, 2, 5, 0.75);
      snd('saucerDown', e.x, e.y, e.z, e.kind === 'scout' ? 0.7 : 1, 0.8); quake(e.x, e.z, 0.25 * big, 45);
      charSaucer(e);
      // thrown away from the shot that killed it
      let kx = 0, kz = 0; if (info && info.x !== undefined) { kx = e.x - info.x; kz = e.z - info.z; const l = Math.hypot(kx, kz) || 1; kx = kx / l * 3; kz = kz / l * 3; }
      const mats = [e.mat].concat(e.mats || []);
      toWreck(e.obj, e.x, e.y, e.z, e.vx * 0.7 + kx + rnd(-2, 2), e.vy * 0.5 + rnd(2, 6), e.vz * 0.7 + kz + rnd(-2, 2), e.r, mats, e.kind === 'elite' ? { rest: 9, power: 2.6 } : null);
      if (e.kind === 'elite') eliteDown(e);
    }
    const _crash = [];
    function updWrecks(dt) {
      for (let i = wrecks.length - 1; i >= 0; i--) {
        const w = wrecks[i], o = w.obj; w.t += dt;
        if (w.state === 'fall') {
          w.vy -= w.g * dt; w.vx *= 1 - Math.min(1, dt * 0.25); w.vz *= 1 - Math.min(1, dt * 0.25);
          w.x += w.vx * dt; w.y += w.vy * dt; w.z += w.vz * dt;
          o.position.set(w.x, w.y, w.z); o.rotation.x += w.wx * dt; o.rotation.y += w.wy * dt; o.rotation.z += w.wz * dt;
          w.smT -= dt; if (w.smT <= 0) { w.smT = LOW ? 0.09 : 0.045; puff(w.x + rnd(-0.4, 0.4) * w.size, w.y + rnd(0, 0.5), w.z + rnd(-0.4, 0.4) * w.size, w.vx * 0.15 + rnd(-0.6, 0.6), rnd(0.5, 2), w.vz * 0.15 + rnd(-0.6, 0.6), w.size * 0.5, w.size * 1.7, rnd(1.3, 2.2), Math.random() < 0.45 ? 2 : 0, 0.75); }
          w.fire.scale.setScalar(w.size * (0.36 + Math.random() * 0.2));
          const gy = gY(w.x, w.z);
          if (w.y - w.size * 0.25 <= gy || w.t > 14) {
            w.state = 'rest'; w.t = 0; w.y = gy + w.size * 0.16; o.position.y = w.y; o.rotation.set(rnd(0.2, 0.55) * (Math.random() < 0.5 ? -1 : 1), o.rotation.y, rnd(-0.3, 0.3));
            F.explode(w.x, gy + 0.6, w.z, w.power, 0xff9a40); burst(w.x, gy + 0.4, w.z, 7, w.size * 1.4, 1, 5, 0.6); burst(w.x, gy + 0.6, w.z, 4, w.size, 0, 2, 0.7);
            snd('saucerDown', w.x, w.y, w.z, 0.8, 1, 0.8); quake(w.x, w.z, 0.3 * w.power, 40);
            // a wreck that lands on its friends takes them with it
            const a = ctx.inSphere('bad', w.x, w.y, w.z, w.size * 1.5 + 1.5, _crash); if (a.length) { const hit = a.slice(), info = { kind: 'crash', x: w.x, y: w.y, z: w.z, src: null }; for (const v of hit) if (v.alive && !v.part && !v.boss && v.kind !== 'elite') ctx.hurt(v, 45, info); }
          }
        } else if (w.state === 'rest') {
          w.smT -= dt; if (w.smT <= 0) { w.smT = 0.22; puff(w.x + rnd(-0.5, 0.5) * w.size, w.y + 0.3, w.z + rnd(-0.5, 0.5) * w.size, rnd(-0.3, 0.3), rnd(1.5, 3), rnd(-0.3, 0.3), w.size * 0.5, w.size * 1.9, rnd(2, 3.2), Math.random() < 0.25 ? 2 : 0, 0.6); }
          const k = Math.max(0, 1 - w.t / w.rest); w.fire.scale.setScalar(w.size * (0.22 + Math.random() * 0.14) * k + 0.001);
          if (w.t > w.rest) { w.state = 'sink'; w.t = 0; }
        } else {
          o.position.y -= dt * w.size * 0.55; w.fire.visible = false;
          if (w.t > 2.6) { drop(o, w.mats); wrecks.splice(i, 1); }
        }
      }
    }

    /* ---------------- walker ---------------- */
    const LEGA = [PI / 3, PI, -PI / 3]; // two legs forward, one back: the visor looks out between the front pair
    function drops() {
      const p = pts(); if (p.walkerDrops && p.walkerDrops.length) return p.walkerDrops;
      if (!ownDrops) { const v = p.village || { x: 0, z: -60 }; ownDrops = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4; ownDrops.push({ x: v.x + Math.cos(a) * 42, z: v.z + Math.sin(a) * 42 }); } }
      return ownDrops;
    }
    const _free = { x: 0, z: 0, hit: false };
    function freeSpot(x, z, r, feetY) { const w = ctx.world; if (w && w.solid) return w.solid(x, z, r, feetY); _free.x = x; _free.z = z; _free.hit = false; return _free; }
    function spawnWalker(o) {
      o = o || {}; let x = o.x, z = o.z;
      if (x === undefined) {
        const h = heroEnt(), fr = o.from;
        if (fr && typeof fr === 'object') { x = fr.x; z = fr.z; }
        else if (typeof fr === 'number') { const d = drops(), p = d[((Math.round(fr) % d.length) + d.length) % d.length]; x = p.x + rnd(-3, 3); z = p.z + rnd(-3, 3); }
        else if (o.target === 'hero' && h) { const a = rnd(0, TAU), d = rnd(24, 32); x = h.x + Math.cos(a) * d; z = h.z + Math.sin(a) * d; }
        else { const d = drops(), p = d[dropI++ % d.length]; x = p.x + rnd(-4, 4); z = p.z + rnd(-4, 4); }
      }
      const s = freeSpot(x, z, 2.4); x = s.x; z = s.z;
      const gy = gY(x, z), e = newEnt('walker', { x, y: gy + WBH, z, hp: o.hp }, { canAggro: 0.5, bh: WBH, feet: [], stepT: 0, lx: 0, ly: 0, lz: 0, locked: false, avoidT: 0, avoidS: Math.random() < 0.5 ? -1 : 1, stuckT: 0, sx0: x, sz0: z, flips: 0, stun: 0, pod: null, pmat: null, podT: 0, tele: null, onKill: killWalker });
      e.onHit = function (dmg, info) { dmg = onHitCommon.call(this, dmg, info); if (dmg >= 18 && this.state !== 'drop') this.stun = 0.7; return dmg; };
      const obj = new T.Group(); obj.rotation.order = 'YXZ'; e.mat = mHull.clone(); e.obj = obj;
      obj.add(new T.Mesh(gWalker.head, e.mat)); e.glow = new T.Mesh(gWalker.lights, mGlow); obj.add(e.glow);
      e.chg = new T.Mesh(gWalker.chg, mGlow); e.chg.position.set(0, 0.1, 1.56); obj.add(e.chg); root.add(obj);
      for (let i = 0; i < 3; i++) e.feet.push({ x: 0, y: 0, z: 0, sx: 0, sy: 0, sz: 0, tx: 0, ty: 0, tz: 0, k: 1 });
      applyTarget(e, o); e.h = rnd(0, TAU);
      if (o.noDrop) { plantFeet(e); setState(e, 'walk'); obj.position.set(e.x, e.y, e.z); }
      else {
        e.invuln = true; e.y = gy + 115; setState(e, 'drop'); obj.visible = false;
        e.pmat = mHull.clone(); e.pod = new T.Group(); e.pod.add(new T.Mesh(gWalker.pod, e.pmat), new T.Mesh(gWalker.podL, mGlow)); e.pod.position.set(e.x, e.y, e.z); root.add(e.pod);
        e.tele = F.tele(x, z, 3.6, 115 / 62, HOT);
      }
      return e;
    }
    function plantFeet(e) { for (let i = 0; i < 3; i++) { const f = e.feet[i], a = e.h + LEGA[i]; f.x = e.x + Math.sin(a) * 2.9; f.z = e.z + Math.cos(a) * 2.9; f.y = gY(f.x, f.z); f.k = 1; } }
    function updWalker(e, dt) {
      const gy = gY(e.x, e.z);
      if (e.state === 'drop') { // the drop pod streaks down onto its marker
        e.y -= 62 * dt; e.pod.position.set(e.x, e.y, e.z); e.pod.rotation.y += dt * 3;
        e.smT -= dt; if (e.smT <= 0) { e.smT = 0.03; puff(e.x, e.y + 3, e.z, rnd(-1, 1), 6, rnd(-1, 1), 1.6, 4, 0.9, 2, 0.7); }
        if (e.y <= gy + 2.3) {
          e.y = gy + 1.3; e.bh = 1.3; e.invuln = false; endH(e.tele); e.tele = null; e.obj.visible = true; plantFeet(e); setState(e, 'unfold');
          F.explode(e.x, gy + 0.8, e.z, 0.9, 0xff9a40, { debris: 'stone' }); F.dust(e.x, gy + 0.3, e.z, 2.6, 12); burst(e.x, gy + 0.4, e.z, 9, 3, 1, 6, 0.6); blast(e.x, gy + 1, e.z, 3.6, 12, 0, 'pod', e);
          snd('saucerDown', e.x, e.y, e.z, 0.8, 0.9, 0.7); quake(e.x, e.z, 0.7, 45);
          e.pod.position.y = gy + 0.5; e.podT = 0;
        } else return;
      }
      if (e.pod) { // the cracked shell flattens and sinks away
        e.podT += dt; const k = Math.min(1, e.podT / 0.3); e.pod.scale.set(1 + k * 0.35, 1 - k * 0.8, 1 + k * 0.35); e.pod.position.y = gy + 0.5 - Math.max(0, e.podT - 4) * 0.5;
        if (e.podT > 6) { drop(e.pod, [e.pmat]); e.pod = null; e.pmat = null; }
      }
      let moving = false, yawT = e.h, bhT = WBH;
      e.cd -= dt;
      if (e.stun > 0) { e.stun -= dt; bhT = 2.5; e.charge = Math.max(0, e.charge - dt * 4); if (e.state === 'aim' || e.state === 'cool') setState(e, 'walk'); }
      else if (e.state === 'unfold') { if (e.st > 0.8) setState(e, 'walk'); }
      else {
        const tg = target(e, dt);
        if (tg) {
          const dx = tg.x - e.x, dz = tg.z - e.z, d = Math.hypot(dx, dz) || 1, town = tg.team === 'town', stop = town ? (tg.r || 5) + 6.5 : 8.5;
          if (e.state === 'walk') {
            if (d <= stop) { if (e.cd <= 0) { setState(e, 'aim'); e.locked = false; snd('beamCharge', e.x, e.y, e.z, 0.5, 0.4, 1.3); } yawT = Math.atan2(dx, dz); }
            else {
              let mx = dx / d, mz = dz / d;
              if (e.avoidT > 0) { e.avoidT -= dt; const a = e.avoidS * 1.15, ca = Math.cos(a), sa = Math.sin(a), nx = mx * ca - mz * sa; mz = mx * sa + mz * ca; mx = nx; }
              const sp = 3.5 * (e.hp < e.maxHp * 0.35 ? 0.7 : 1), s = freeSpot(e.x + mx * sp * dt, e.z + mz * sp * dt, 1.9, gy + 2.3); // a tripod steps over walls, cars and rocks
              if (s.hit && e.avoidT <= 0) e.avoidT = 1.3;
              e.vx = (s.x - e.x) / dt; e.vz = (s.z - e.z) / dt; e.x = s.x; e.z = s.z; moving = true; yawT = Math.atan2(mx, mz);
              // boxed in? try the other side, then give up on this target
              e.stuckT += dt; if (e.stuckT > 2.5) { if (Math.hypot(e.x - e.sx0, e.z - e.sz0) < 1.6) { e.avoidS = -e.avoidS; e.avoidT = 2.2; if (++e.flips > 2) { e.flips = 0; e.pref = e.pref === 'town' ? 'hero' : 'town'; e.tgt = null; } } e.stuckT = 0; e.sx0 = e.x; e.sz0 = e.z; }
            }
          } else if (e.state === 'aim') { // plants its legs, the visor charges; the aim point locks 0.5 s before the zap
            yawT = Math.atan2(dx, dz); e.charge = Math.min(1, e.st / 0.85);
            if (Math.random() < dt * 14) F.spark(e.x + Math.sin(e.h) * 1.6, e.y + 0.1, e.z + Math.cos(e.h) * 1.6, 2, HOT);
            if (!e.locked && e.st >= 0.35) { e.locked = true; e.lx = tg.x; e.ly = tg.y; e.lz = tg.z; }
            if (d > stop + 5 && !e.locked) setState(e, 'walk');
            else if (e.st >= 0.85) {
              const ex = e.x + Math.sin(e.h) * 1.6, ey = e.y + 0.1, ez = e.z + Math.cos(e.h) * 1.6;
              // the zap stops at whatever stands in the way (a boulder, a wall): cover works
              let zx = e.lx, zy = e.ly, zz = e.lz; const wd = ctx.world;
              if (wd && wd.rayGround) { const ux = zx - ex, uy = zy - ey, uz = zz - ez, L = Math.hypot(ux, uy, uz) || 1, th = wd.rayGround(ex, ey, ez, ux / L, uy / L, uz / L, L); if (th >= 0 && th < L - 0.5) { zx = ex + ux / L * th; zy = ey + uy / L * th; zz = ez + uz / L * th; } }
              if (!F.bolt(ex, ey, ez, zx, zy, zz, HOT, 0.22)) tbeam(null, ex, ey, ez, zx, zy, zz, 0.16, HOT, 0.35);
              blast(zx, zy, zz, 0.9, 10, 3, 'zap', e); F.spark(zx, zy, zz, 10, HOT);
              snd('alienZap', ex, ey, ez, 0.9, 0.9, 0.7); e.cd = 1.25; setState(e, 'cool');
            }
          } else if (e.state === 'cool') { e.charge = Math.max(0, e.charge - dt * 5); yawT = Math.atan2(dx, dz); if (e.st > 0.35) setState(e, 'walk'); }
        } else { e.charge = 0; if (e.state !== 'walk') setState(e, 'walk'); }
      }
      if (!moving) { e.vx = 0; e.vz = 0; }
      e.h += clamp(wrap(yawT - e.h), -2.6 * dt, 2.6 * dt);
      e.bh = damp(e.bh, bhT, e.state === 'unfold' ? 4 : 6, dt);
      walkerBody(e, dt, moving);
      const f = e.hitT > 0 ? e.hitT / 0.14 : 0; if (f > 0 || e.flashed) { e.mat.emissive.setRGB(f * 0.8, f * 0.8, f * 0.8); e.flashed = f > 0; }
      e.chg.visible = e.charge > 0.02; e.chg.scale.setScalar(0.5 + e.charge * (2.2 + Math.sin(time * 45) * 0.3));
      if (e.hp < e.maxHp * 0.4) { e.smT -= dt; if (e.smT <= 0) { e.smT = 0.16; puff(e.x, e.y + 0.6, e.z, rnd(-0.5, 0.5), rnd(1, 2.5), rnd(-0.5, 0.5), 0.7, 1.9, 1.2, Math.random() < 0.3 ? 2 : 0, 0.55); } }
    }
    // the gait: a foot steps when it has fallen behind its home spot and no other foot is in the air
    function walkerBody(e, dt, moving) {
      const gy = gY(e.x, e.z); let air = 0; for (let i = 0; i < 3; i++) if (e.feet[i].k < 1) air++;
      e.stepT -= dt;
      const sp = Math.hypot(e.vx, e.vz), lx = sp > 0.1 ? e.vx / sp : 0, lz = sp > 0.1 ? e.vz / sp : 0;
      let worst = -1, wd = moving ? 1.25 : 0.7;
      for (let i = 0; i < 3; i++) {
        const f = e.feet[i], a = e.h + LEGA[i], hx = e.x + Math.sin(a) * 2.9, hz = e.z + Math.cos(a) * 2.9;
        if (f.k < 1) {
          f.k = Math.min(1, f.k + dt / 0.3); const k = ease(f.k);
          f.x = f.sx + (f.tx - f.sx) * k; f.z = f.sz + (f.tz - f.sz) * k; f.y = f.sy + (f.ty - f.sy) * k + Math.sin(f.k * PI) * 1.15;
          if (f.k >= 1) { f.y = f.ty; snd('walkerStep', f.x, f.y, f.z, 0.5, 0.5, rnd(0.9, 1.1)); if (!LOW) puff(f.x, f.y + 0.2, f.z, 0, 0.8, 0, 0.5, 1.5, 0.8, 1, 0.4); quake(f.x, f.z, 0.12, 16); }
        } else { const d = Math.hypot(f.x - hx, f.z - hz); if (d > wd) { wd = d; worst = i; } }
      }
      if (worst >= 0 && air === 0 && e.stepT <= 0) {
        const f = e.feet[worst], a = e.h + LEGA[worst]; f.sx = f.x; f.sy = f.y; f.sz = f.z;
        f.tx = e.x + Math.sin(a) * 2.9 + lx * 1.35; f.tz = e.z + Math.cos(a) * 2.9 + lz * 1.35; f.ty = gY(f.tx, f.tz); f.k = 0; e.stepT = 0.06;
      }
      e.y = gy + e.bh + Math.sin(time * 2.2 + e.seed) * 0.08 - air * 0.12;
      const o = e.obj; o.position.set(e.x, e.y, e.z);
      o.rotation.set(Math.sin(time * 3.1 + e.seed) * 0.03 + (e.stun > 0 ? 0.25 : 0), e.h, Math.cos(time * 2.7 + e.seed) * 0.03 + (e.hitT > 0 ? 0.08 : 0), 'YXZ');
    }
    // two-bone IK for every leg, straight into the instance matrices
    let legN = 0;
    function legOne(e) {
      for (let i = 0; i < 3 && legN < LEGN; i++) {
        const f = e.feet[i], a = e.h + LEGA[i], ox = Math.sin(a), oz = Math.cos(a), hx = e.x + ox * 0.62, hy = e.y - 0.8, hz = e.z + oz * 0.62;
        let dx = f.x - hx, dy = f.y - hy, dz = f.z - hz; const d0 = Math.hypot(dx, dy, dz) || 1, d = clamp(d0, Math.abs(WL1 - WL2) + 0.1, WL1 + WL2 - 0.05); dx /= d0; dy /= d0; dz /= d0;
        const la = (WL1 * WL1 - WL2 * WL2 + d * d) / (2 * d), lh = Math.sqrt(Math.max(0, WL1 * WL1 - la * la));
        let ux = ox * 0.55, uy = 1, uz = oz * 0.55; const dp = ux * dx + uy * dy + uz * dz; ux -= dx * dp; uy -= dy * dp; uz -= dz * dp; const ul = Math.hypot(ux, uy, uz) || 1;
        const kx = hx + dx * la + ux / ul * lh, ky = hy + dy * la + uy / ul * lh, kz = hz + dz * la + uz / ul * lh;
        _v.set(kx - hx, ky - hy, kz - hz).normalize(); _q.setFromUnitVectors(UP, _v); _v2.set(hx, hy, hz); _m.compose(_v2, _q, _s); legT.setMatrixAt(legN, _m);
        _v.set(f.x - kx, f.y - ky, f.z - kz).normalize(); _q.setFromUnitVectors(UP, _v); _v2.set(kx, ky, kz); _m.compose(_v2, _q, _s); legS.setMatrixAt(legN, _m);
        legN++;
      }
    }
    function legInstances() {
      legN = 0;
      for (let i = 0; i < list.length; i++) { const e = list[i]; if (e.kind === 'walker' && e.state !== 'drop') legOne(e); }
      for (let i = 0; i < corpses.length; i++) legOne(corpses[i]);
      legT.count = legN; legS.count = legN; if (legN) { legT.instanceMatrix.needsUpdate = true; legS.instanceMatrix.needsUpdate = true; }
    }
    function killWalker(info) {
      const e = this; gone(e); endH(e.tele); e.tele = null;
      if (e.state === 'drop') { F.explode(e.x, e.y, e.z, 1.6, 0xffa24a); burst(e.x, e.y, e.z, 6, 2.5, 2, 6); drop(e.pod, [e.pmat]); e.pod = null; drop(e.obj, [e.mat]); return; }
      F.explode(e.x, e.y + 0.3, e.z, 1.4, 0xffa24a); burst(e.x, e.y, e.z, 5, 2, 2, 4, 0.75);
      snd('saucerDown', e.x, e.y, e.z, 0.8, 0.8, 1.15); quake(e.x, e.z, 0.3, 35);
      e.glow.visible = false; e.chg.visible = false; e.mat.color.setRGB(0.22, 0.21, 0.2); e.mat.emissive.setRGB(0, 0, 0); e.mat.envMapIntensity = 0.3;
      e.fire = new T.Mesh(sphereGeo, mFire); e.fire.scale.setScalar(0.8); e.obj.add(e.fire);
      e.cvy = 2; e.ct = 0; e.ctilt = rnd(0.5, 0.9) * (Math.random() < 0.5 ? -1 : 1); e.landed = false;
      if (corpses.length >= WMAX - 2) { const c = corpses.shift(); drop(c.obj, [c.mat]); if (c.pod) drop(c.pod, [c.pmat]); }
      corpses.push(e);
    }
    function updCorpses(dt) {
      for (let i = corpses.length - 1; i >= 0; i--) {
        const e = corpses[i], gy = gY(e.x, e.z); e.ct += dt;
        if (e.pod) { e.podT += dt; e.pod.position.y -= dt * 0.4; if (e.podT > 6) { drop(e.pod, [e.pmat]); e.pod = null; } }
        if (!e.landed) { e.cvy -= 16 * dt; e.y += e.cvy * dt; e.obj.rotation.x += e.ctilt * dt * 1.6; if (e.y <= gy + 0.8) { e.y = gy + 0.8; e.landed = true; burst(e.x, gy + 0.3, e.z, 4, 2, 1, 3, 0.5); snd('walkerStep', e.x, e.y, e.z, 0.9, 1, 0.6); quake(e.x, e.z, 0.3, 25); } }
        else if (e.ct > (LOW ? 3 : 5.5)) { e.y -= dt * 0.9; for (const f of e.feet) f.y -= dt * 0.9; }
        else { e.smT -= dt; if (e.smT <= 0) { e.smT = 0.25; puff(e.x, e.y + 0.4, e.z, rnd(-0.3, 0.3), rnd(1.2, 2.4), rnd(-0.3, 0.3), 0.8, 2.4, rnd(1.6, 2.6), Math.random() < 0.25 ? 2 : 0, 0.55); } }
        e.obj.position.set(e.x, e.y, e.z); if (e.fire) e.fire.scale.setScalar(0.5 + Math.random() * 0.3);
        if (e.ct > (LOW ? 5.5 : 8)) { drop(e.obj, [e.mat]); if (e.pod) drop(e.pod, [e.pmat]); corpses.splice(i, 1); }
      }
    }

    /* ---------------- the elite: the Overseer ---------------- */
    let gEliteC = null;
    function gElite() {
      if (gEliteC) return gEliteC;
      const B = 0x353a45, C = 0x7a1a2a, Br = 0xc19a45, K = 0x1a1d24, G = 0x4a1322, seg = LOW ? 20 : 30, M = TR(0, -0.7, 0);
      const hull = Geo().lathe([[0, -1.0, K], [1.2, -1.0, B], [1.6, -1.25, Br], [1.9, -1.0, B, 0.78], [3.4, -0.55, C, 0.7], [5.2, -0.2, B], [5.6, -0.06, Br], [5.66, 0.06, Br], [5.4, 0.16, B, 0.78], [4.2, 0.42, C, 0.72], [3.0, 0.8, B], [2.6, 0.86, Br], [2.5, 1.05, B, 0.8], [1.7, 1.45, Br], [1.5, 1.5, G], [1.35, 1.9, G], [0.95, 2.3, G], [0.45, 2.5, G], [0, 2.55, G]], seg, 3, M);
      around(6, 2.25, 1.05, (x, y, z, a) => hull.add(new T.ConeGeometry(0.2, 1.9, 5), Br, TR(x, y, z, 0.42, a)));
      hull.add(new T.CylinderGeometry(0.42, 0.6, 1.9, 8), B, TR(0, -2.6, 0)).add(new T.SphereGeometry(1.2, 12, 8), K, TR(0, -4.0, 0, 0, 0, 0, 1, 0.82, 1)).add(new T.TorusGeometry(1.22, 0.12, 6, 18), Br, TR(0, -4.0, 0, PI / 2));
      hull.add(new T.BoxGeometry(1.5, 0.34, 0.6), K, TR(0, -0.7, 5.5));
      const li = Geo(); around(12, 5.62, -0.7, (x, y, z, a) => li.add(new T.BoxGeometry(0.34, 0.14, 0.18), CRIM, TR(x, y, z, 0, a), hdr(3.6)), TAU / 24);
      li.add(new T.TorusGeometry(2.62, 0.05, 5, 28), CRIM, TR(0, 0.22, 0, PI / 2), hdr(2.6)).add(new T.TorusGeometry(1.64, 0.05, 5, 24), CRIM, TR(0, -1.97, 0, PI / 2), hdr(2.6));
      const fixed = Geo().add(new T.BoxGeometry(1.25, 0.16, 0.1), CRIM, TR(0, -0.7, 5.82), hdr(4)).build();
      const iris = keep(new T.SphereGeometry(1, 12, 8)); iris.scale(1, 0.7, 1);
      const cone = Geo().add(new T.CylinderGeometry(1.1, 4.6, 12, 18, 1, true), 0xffffff, TR(0, -11, 0), 1, v => Math.pow(clamp((v.y + 17) / 12, 0, 1), 1.6)).build();
      const chg = Geo().add(new T.SphereGeometry(0.42, 10, 8), CRIM, null, hdr(7)).build();
      // a shield plate: a hexagonal slab, bright rim, darker heart
      const pl = Geo().add(new T.CylinderGeometry(1.56, 1.56, 0.06, 6), CRIM, TR(0, 0, 0, PI / 2), 0.2)
        .add(new T.RingGeometry(1.5, 1.9, 6, 1, PI / 6), CRIM, null, hdr(2.2)).add(new T.RingGeometry(0.66, 0.8, 6, 1, PI / 6), CRIM, TR(0, 0, 0.05), hdr(1.5)).add(new T.RingGeometry(0.66, 0.8, 6, 1, PI / 6), CRIM, TR(0, 0, -0.05), hdr(1.5))
        .add(new T.TorusGeometry(1.86, 0.09, 4, 6), CRIM, TR(0, 0, 0, 0, 0, PI / 6), hdr(4)).build();
      return (gEliteC = { hull: hull.build(), lights: li.build(), fixed, iris, cone, chg, pl, chgPos: [0, -0.7, 5.9] });
    }
    const ELR = 6.6, ELY = -3.3; // plate orbit radius and height under the hull centre
    function spawnElite(o) {
      const G = gElite(), e = newEnt('elite', o, { minAlt: 5, spin: 0.9, canAggro: 0.25, orbR: 25, orbH: 13.5, orbDir: Math.random() < 0.5 ? -1 : 1, orbA: 0, plates: [], plateA: 0, plateW: 0.95, plateN: LOW ? 3 : 4, regenT: 12, spreadK: 0, eye: null, eyeOpen: 0, eyeDmg: 0, eyeFlash: 0, cycle: 0, half: false, held: [], shots: 0, shotT: 0, vol: 0, onKill: killFlyer });
      Object.assign(e, mkSaucer(G)); e.cd = 3.5;
      e.fixed = new T.Mesh(G.fixed, mGlow); e.obj.add(e.fixed);
      e.imat = new T.MeshBasicMaterial({ toneMapped: false }); e.imat.userData.lin = true; e.iris = new T.Mesh(G.iris, e.imat); e.iris.position.y = -4.75; e.obj.add(e.iris);
      e.cmat = mAdd.clone(); e.cmat.color.setRGB(0.4, 0.09, 0.14); e.cone = new T.Mesh(G.cone, e.cmat); e.cone.renderOrder = 3; e.cone.visible = false; e.obj.add(e.cone);
      e.mats = [e.imat, e.cmat]; applyTarget(e, o);
      for (let i = 0; i < e.plateN; i++) addPlate(e, i);
      const c = homeP(); e.orbA = Math.atan2(e.z - c.z, e.x - c.x); e.h = Math.atan2(c.x - e.x, c.z - e.z); setState(e, 'enter'); e.obj.position.set(e.x, e.y, e.z);
      return e;
    }
    function addPlate(e, slot) {
      const p = newEnt('plate', null, { parent: e, slot, born: time, onKill() { gone(p); const i = e.plates.indexOf(p); if (i >= 0) e.plates.splice(i, 1); F.explode(p.x, p.y, p.z, 0.6, CRIM); F.spark(p.x, p.y, p.z, 14, CRIM); snd('shieldBreak', p.x, p.y, p.z, 0.8, 0.7); drop(p.obj, [p.mat]); } });
      p.onHit = function (dmg) { this.hitT = 0.14; this.lastHit = time; snd('shieldHit', this.x, this.y, this.z, 0.5, 0.5); return dmg; };
      p.mat = mPlate.clone(); p.obj = new T.Mesh(gElite().pl, p.mat); p.obj.rotation.order = 'YXZ'; root.add(p.obj); e.plates.push(p); placePlate(e, p, 0, 0); return p;
    }
    function placePlate(e, p, spread, dt) {
      const a = e.plateA + p.slot / e.plateN * TAU, R = ELR + spread * 2.4, ca = Math.cos(a), sa = Math.sin(a);
      p.x = e.x + ca * R; p.z = e.z + sa * R; p.y = e.y + ELY - spread * 1.2;
      const grow = Math.min(1, (time - p.born) / 0.5), f = p.hitT > 0 ? p.hitT / 0.14 : 0;
      p.obj.position.set(p.x, p.y, p.z); p.obj.rotation.set(0.45, Math.atan2(ca, sa), 0, 'YXZ'); p.obj.scale.setScalar(Math.max(0.01, grow) * (1 + f * 0.12));
      p.mat.color.setScalar((1 + f * 3) * glowK);
      if (p.hitT > 0) p.hitT -= dt;
    }
    function openEye(e) {
      if (e.eye) return;
      const y = e.eye = newEnt('eye', { x: e.x, y: e.y - 4.9, z: e.z }, { parent: e });
      y.onHit = function (dmg, info) { const p = this.parent; if (!p.alive) return 0; p.eyeDmg += dmg; p.eyeFlash = 0.15; ctx.hurt(p, dmg * 2.5, Object.assign({}, info, { crit: true })); return 0; };
    }
    function shutEye(e) { if (e.eye) { const y = e.eye; e.eye = null; gone(y); ctx.remove(y); } }
    function freeRock(r) { r.state = 'free'; r.mesh.visible = false; endH(r.tele); r.tele = null; r.e = null; }
    function getRock() {
      for (const r of rocks) if (r.state === 'free') return r;
      if (rocks.length >= 8) return null;
      const r = { mesh: new T.Mesh(rockGeo, mRock), state: 'free', e: null, x: 0, y: 0, z: 0, sx: 0, sy: 0, sz: 0, tx: 0, ty: 0, tz: 0, t: 0, dur: 1, a: 0, tele: null, spin: 0 };
      r.mesh.visible = false; root.add(r.mesh); rocks.push(r); return r;
    }
    function eliteStagger(e) {
      for (const r of e.held) if (r.e === e && r.state !== 'fly') { F.spark(r.x, r.y, r.z, 8, DUST); burst(r.x, r.y, r.z, 2, 1.2, 1, 2, 0.5); freeRock(r); }
      e.held.length = 0; e.atk = false; setState(e, 'stagger'); e.eyeDmg = 0; e.charge = 0;
      F.explode(e.x, e.y - 4.6, e.z, 0.9, CRIM); snd('shieldBreak', e.x, e.y, e.z, 1, 1, 0.7); ctx.emit('elite', 'stagger', e);
    }
    function eliteDown(e) {
      for (const p of e.plates.slice()) { ctx.remove(p); gone(p); F.explode(p.x, p.y, p.z, 0.6, CRIM); drop(p.obj, [p.mat]); }
      e.plates.length = 0; shutEye(e);
      for (const r of rocks) if (r.e === e && r.state !== 'fly') freeRock(r);
      e.held.length = 0;
    }
    function updElite(e, dt) {
      const tg = target(e, dt), c = tg || homeP(), tx = c.x, tz = c.z, town = !!tg && tg.team === 'town', ty = tg ? tg.y : gY(tx, tz) + 1, gy = gY(tx, tz), hd = Math.hypot(tx - e.x, tz - e.z);
      let px = e.x, py = e.y, pz = e.z, sp = 0, acc = 9, spread = 0, eyeT = 0; const yaw = Math.atan2(tx - e.x, tz - e.z);
      if (!e.half && e.hp < e.maxHp * 0.5) { // overdrive: the plates spin up and it calls for help
        e.half = true; e.plateW *= 1.7; ctx.emit('elite', 'half', e); F.ring(e.x, e.y, e.z, 12, CRIM, 0.7); snd('mothershipHorn', e.x, e.y, e.z, 0.7, 0.8, 1.5);
        for (let i = 0; i < 3; i++) later(0.4 + i * 0.5, () => { if (e.alive && list.length < swarm.max) { const s = spawnScout({ x: e.x + rnd(-3, 3), y: e.y + 2, z: e.z + rnd(-3, 3), target: 'hero' }); s.wave = e.wave; if (e.wave) e.wave.alive++; ctx.emit('swarmSpawn', s); } });
      }
      if (e.state === 'enter' || e.state === 'hover') {
        const R = e.orbR + (town ? (tg.r || 5) : 0);
        e.orbA += e.orbDir * dt * (5.5 / R); px = tx + Math.cos(e.orbA) * R; pz = tz + Math.sin(e.orbA) * R; py = Math.max(gy, gY(px, pz)) + e.orbH + Math.sin(time * 0.8) * 0.8; sp = e.state === 'enter' ? 24 : 7; e.cone.visible = false;
        if (e.state === 'enter') { if (Math.hypot(px - e.x, pz - e.z) < 12) setState(e, 'hover'); }
        else {
          e.cd -= dt;
          if (tg && e.cd <= 0 && hd < 60) { if (e.cycle++ % 3 === 2) { setState(e, 'tractor'); e.eyeDmg = 0; e.vol = 0; openEye(e); snd('beamCharge', e.x, e.y, e.z, 1, 1, 0.7); } else { setState(e, 'wind'); snd('beamCharge', e.x, e.y, e.z, 0.7, 0.6, 1.1); } }
        }
      } else if (e.state === 'wind') { // fan volley wind-up
        e.charge = Math.min(1, e.st / 0.75); if (e.st >= 0.75) { e.shots = e.half ? 3 : 2; e.shotT = 0; setState(e, 'volley'); }
      } else if (e.state === 'volley') {
        e.shotT -= dt;
        if (e.shotT <= 0 && e.shots > 0 && tg) {
          e.shots--; e.shotT = 0.42; const n = e.half ? 7 : 5, m = muzzle(e, 5.9, 0.7), mx = m.x, my = m.y, mz = m.z, base = Math.atan2(tx - mx, tz - mz), off = (e.shots & 1) ? 0.06 : 0;
          for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.125 + off; bolt(e, mx, my, mz, mx + Math.sin(a) * hd, ty, mz + Math.cos(a) * hd, 34, town ? townDmg(tg, 4) / tune.dmg : 8, 0.3); }
          snd('alienZap', mx, my, mz, 1, 0.9, 0.75);
        }
        e.charge = e.shots > 0 ? 1 : Math.max(0, e.charge - dt * 3);
        if ((e.shots <= 0 || !tg) && e.st > 1.1) { e.cd = rnd(2.2, 3.2) / tune.aggro; setState(e, 'hover'); }
      } else if (e.state === 'tractor') { // the eye opens (weak spot), rocks rise out of the ground into its beam
        eyeT = 1; e.cone.visible = true;
        const gx = e.x, gz = e.z, g0 = gY(gx, gz);
        if (e.vol < 3 && e.st > 0.25 + e.vol * 0.3) { const r = getRock(); e.vol++; if (r) { const a = rnd(0, TAU), d = rnd(1, 3.5); r.state = 'rise'; r.e = e; r.sx = gx + Math.cos(a) * d; r.sz = gz + Math.sin(a) * d; r.sy = gY(r.sx, r.sz) - 0.5; r.x = r.sx; r.y = r.sy; r.z = r.sz; r.t = 0; r.a = e.held.length / 3 * TAU; r.spin = rnd(1, 3); r.mesh.visible = true; r.mesh.scale.setScalar(rnd(0.75, 1)); e.held.push(r); burst(r.sx, r.sy + 0.6, r.sz, 3, 1.4, 1, 3, 0.5); } }
        if (Math.random() < dt * 10) puff(gx + rnd(-3, 3), g0 + 0.3, gz + rnd(-3, 3), 0, rnd(4, 8), 0, 0.5, 1.2, 1, 1, 0.35);
        if (e.eyeDmg >= 60 * tune.hp) eliteStagger(e);
        else if (e.st > 1.9) { e.shotT = 0.1; setState(e, 'fling'); }
      } else if (e.state === 'fling') {
        eyeT = 1; e.cone.visible = true; e.shotT -= dt;
        if (e.eyeDmg >= 60 * tune.hp) eliteStagger(e);
        else {
          if (e.shotT <= 0 && e.held.length) {
            e.shotT = 0.5; const r = e.held.shift();
            if (tg) { const lead = tg.kind === 'hero' ? 0.5 : 0; r.tx = tx + heroVX * lead + rnd(-0.8, 0.8); r.tz = tz + heroVZ * lead + rnd(-0.8, 0.8); r.ty = gY(r.tx, r.tz) + 0.4; r.sx = r.x; r.sy = r.y; r.sz = r.z; r.dur = clamp(Math.hypot(r.tx - r.x, r.ty - r.y, r.tz - r.z) / 30, 0.75, 1.5); r.t = 0; r.state = 'fly'; r.tele = F.tele(r.tx, r.tz, 3.2, r.dur, HOT); snd('whoosh', r.x, r.y, r.z, 0.8, 0.8, 0.7); }
            else freeRock(r);
          }
          if (!e.held.length && e.shotT <= 0) setState(e, 'recover');
        }
      } else if (e.state === 'recover') { eyeT = e.st < 1.2 ? 1 : 0; e.cone.visible = false; if (e.st > 1.5) { shutEye(e); e.cd = rnd(2, 3) / tune.aggro; setState(e, 'hover'); } }
      else if (e.state === 'stagger') { // knocked out of its attack: sinks low, plates drift apart, the eye stays open
        eyeT = 1; spread = 1; e.cone.visible = false; py = Math.max(gy, gY(e.x, e.z)) + 6.5; sp = 5; acc = 14;
        if (Math.random() < dt * 8) F.spark(e.x + rnd(-3, 3), e.y - 1, e.z + rnd(-3, 3), 3, CRIM);
        if (e.st > 2.8) { shutEye(e); e.cd = 1.5; setState(e, 'hover'); }
      }
      fly(e, px, py, pz, sp, acc, dt);
      if (e.state === 'stagger') e.lat = Math.sin(time * 11) * 12;
      poseSaucer(e, dt, yaw, 0);
      e.chg.visible = e.charge > 0.02; e.chg.scale.setScalar(0.5 + e.charge * (2.4 + Math.sin(time * 40) * 0.3));
      // plates
      e.plateA += dt * e.plateW * (e.state === 'stagger' ? 0.12 : 1); e.spreadK = damp(e.spreadK, spread, 5, dt);
      for (let i = 0; i < e.plates.length; i++) placePlate(e, e.plates[i], e.spreadK, dt);
      if (e.plates.length < e.plateN && e.state !== 'stagger') { e.regenT -= dt; if (e.regenT <= 0) { e.regenT = 12; for (let s = 0; s < e.plateN; s++) { let used = false; for (const p of e.plates) if (p.slot === s) used = true; if (!used) { addPlate(e, s); F.ring(e.x, e.y + ELY, e.z, ELR, CRIM, 0.5); break; } } } }
      // the eye
      e.eyeOpen = damp(e.eyeOpen, eyeT, 7, dt); if (e.eyeFlash > 0) e.eyeFlash -= dt;
      const k = e.eyeOpen, hk = hdl(0.5 + k * 5.5) * (e.eyeFlash > 0 ? 3 : 1) * (1 + Math.sin(time * 30) * 0.1 * k);
      e.imat.color.setRGB(hk, (0.12 + k * 0.25) * hk, (0.18 + k * 0.1) * hk); e.iris.scale.setScalar(0.5 + k * 0.55);
      if (e.eye) { e.eye.x = e.x; e.eye.y = e.y - 4.9; e.eye.z = e.z; }
      e.cmat.color.setRGB(0.42 + Math.sin(time * 20) * 0.07, 0.09, 0.15);
      for (let i = 0; i < e.held.length; i++) e.held[i].a += dt * 2.4; // held rocks circle under the eye
    }
    function updRocks(dt) {
      for (let i = 0; i < rocks.length; i++) {
        const r = rocks[i]; if (r.state === 'free') continue; r.t += dt; const e = r.e, m = r.mesh;
        if (r.state === 'rise' || r.state === 'held') {
          if (!e || !e.alive) { freeRock(r); continue; }
          const hx = e.x + Math.cos(r.a) * 2.3, hy = e.y - 7.2 + Math.sin(time * 3 + r.a) * 0.3, hz = e.z + Math.sin(r.a) * 2.3;
          if (r.state === 'rise') { const k = ease(Math.min(1, r.t / 1.1)); r.x = r.sx + (hx - r.sx) * k; r.y = r.sy + (hy - r.sy) * k; r.z = r.sz + (hz - r.sz) * k; if (r.t >= 1.1) r.state = 'held'; }
          else { r.x = hx; r.y = hy; r.z = hz; }
        } else { // thrown: an arc onto its marker
          const k = Math.min(1, r.t / r.dur); r.x = r.sx + (r.tx - r.sx) * k; r.z = r.sz + (r.tz - r.sz) * k; r.y = r.sy + (r.ty - r.sy) * k + Math.sin(k * PI) * 3.2;
          if (k >= 1) {
            blast(r.tx, r.ty + 0.4, r.tz, 3.2, 16, 14, 'rock', e); F.explode(r.tx, r.ty + 0.4, r.tz, 0.6, 0xff9a40, { debris: 'stone', scorch: false }); F.dust(r.tx, r.ty + 0.3, r.tz, 2, 10); burst(r.tx, r.ty + 0.3, r.tz, 7, 2.2, 1, 5, 0.6);
            snd('saucerDown', r.tx, r.ty, r.tz, 0.6, 0.6, 1.3); quake(r.tx, r.tz, 0.5, 30); freeRock(r); continue;
          }
        }
        m.position.set(r.x, r.y, r.z); m.rotation.x += dt * r.spin; m.rotation.y += dt * r.spin * 0.7;
      }
    }

    /* ---------------- the mothership ---------------- */
    function buildBoss(R, nPods) {
      const S = 0x6c747e, D = 0x424851, K = 0x23272e, G = 0x1d4656, Br = 0x8f7a48, seg = LOW ? 32 : 48, own = [];
      const mine = g => { own.push(unkeep(g)); return g; }; // per-boss geometry: freed with the boss
      const P = (r, y, c, a) => [r * R, y * R, c, a];
      const hull = Geo().lathe([P(0, -0.075, K), P(0.2, -0.075, K), P(0.235, -0.15, D), P(0.3, -0.155, S, 0.8), P(0.36, -0.105, K), P(0.52, -0.1, S, 0.82), P(0.62, -0.115, K), P(0.72, -0.1, S, 0.82), P(0.8, -0.075, K), P(0.97, -0.03, D, 0.85), P(1.0, -0.012, K), P(1.006, 0.012, K), P(0.96, 0.035, S, 0.8), P(0.8, 0.06, D, 0.85), P(0.62, 0.085, S, 0.82), P(0.5, 0.1, K), P(0.5, 0.125, D, 0.8), P(0.36, 0.15, S, 0.82), P(0.34, 0.185, K), P(0.22, 0.205, S, 0.82), P(0.2, 0.25, K), P(0.11, 0.27, G), P(0.06, 0.3, G), P(0, 0.31, G)], seg, 2);
      around(12, 0.73 * R, 0.073 * R, (x, y, z, a) => hull.add(new T.BoxGeometry(0.014 * R, 0.03 * R, 0.4 * R), K, TR(x, y, z, 0.14, a)));
      around(24, 1.0 * R, 0, (x, y, z, a) => hull.add(new T.BoxGeometry(0.06 * R, 0.035 * R, 0.035 * R), D, TR(x, y, z, 0, a)), TAU / 48);
      around(4, 0.86 * R, -0.085 * R, (x, y, z, a) => hull.add(new T.BoxGeometry(0.018 * R, 0.07 * R, 0.17 * R), D, TR(x, y, z, 0, a)), PI / 4);
      around(nPods, 0.62 * R, -0.118 * R, (x, y, z) => hull.add(new T.CylinderGeometry(0.09 * R, 0.1 * R, 0.03 * R, 12), K, TR(x, y, z)));
      around(3, 0.12 * R, 0.33 * R, (x, y, z, a, i) => hull.add(new T.CylinderGeometry(0.004 * R, 0.008 * R, (0.14 + i * 0.05) * R, 5), K, TR(x, y + i * 0.025 * R, z)));
      const li = Geo(), w = 0.011 * R, wc = 0xd8ffa0;
      around(LOW ? 30 : 48, 0.9 * R, 0.047 * R, (x, y, z, a) => li.add(new T.BoxGeometry(w * 1.4, w, w), LIME, TR(x, y, z, 0, a), hdr(2.6)));
      around(LOW ? 20 : 32, 0.57 * R, 0.096 * R, (x, y, z, a) => li.add(new T.BoxGeometry(w * 1.4, w, w), LIME, TR(x, y, z, 0, a), hdr(2.6)));
      around(LOW ? 14 : 22, 0.352 * R, 0.168 * R, (x, y, z, a) => li.add(new T.BoxGeometry(w * 1.6, w * 1.2, w), wc, TR(x, y, z, 0, a), hdr(2.4)));
      around(12, 0.212 * R, 0.23 * R, (x, y, z, a) => li.add(new T.BoxGeometry(w * 1.4, w * 1.4, w), wc, TR(x, y, z, 0, a), hdr(2.4)));
      around(LOW ? 24 : 36, 0.76 * R, -0.09 * R, (x, y, z, a) => li.add(new T.BoxGeometry(w * 1.6, w, w * 1.2), LIME, TR(x, y, z, 0, a), hdr(3)));
      li.add(new T.TorusGeometry(0.3 * R, 0.006 * R, 5, 40), HOT, TR(0, -0.158 * R, 0, PI / 2), hdr(2.6));
      around(nPods, 0.62 * R, -0.134 * R, (x, y, z) => li.add(new T.TorusGeometry(0.094 * R, 0.005 * R, 4, 20), LIME, TR(x, y, z, PI / 2), hdr(2.6)));
      const rim = Geo(); around(16, 1.012 * R, 0, (x, y, z, a, i) => rim.add(new T.BoxGeometry(0.075 * R, 0.014 * R, 0.014 * R), (i & 3) === 0 ? HOT : LIME, TR(x, y, z, 0, a), hdr(3.4)));
      const claws = Geo(); around(8, 0.262 * R, -0.215 * R, (x, y, z, a) => claws.add(new T.BoxGeometry(0.03 * R, 0.15 * R, 0.045 * R), D, TR(x, y, z, 0.38, a)).add(new T.BoxGeometry(0.02 * R, 0.07 * R, 0.03 * R), Br, TR(x * 0.84, y - 0.085 * R, z * 0.84, 0.9, a)));
      const gyro = Geo().add(new T.TorusGeometry(0.158 * R, 0.01 * R, 6, 30), Br).build();
      const core = new T.IcosahedronGeometry(0.125 * R, 2), shield = new T.SphereGeometry(0.2 * R, 28, 18), lamp = new T.BoxGeometry(0.07 * R, 0.014 * R, 0.035 * R);
      own.push(core, shield, lamp);
      return { hull: mine(hull.build()), lights: mine(li.build()), rim: mine(rim.build()), claws: mine(claws.build()), gyro: mine(gyro), core, shield, lamp, own };
    }
    // a cannon pod (shared geometry, metres at R = 48): housing + barrel along +z
    let gPodC = null;
    function gPod() {
      if (gPodC) return gPodC;
      const S = 0x6c747e, D = 0x3c424b, K = 0x20242a;
      const hull = Geo().add(new T.SphereGeometry(3.4, 14, 10), S, TR(0, 0, 0, 0, 0, 0, 1, 0.85, 1)).add(new T.CylinderGeometry(3.0, 3.5, 1.3, 14), D, TR(0, 2.6, 0)).add(new T.CylinderGeometry(1.0, 1.35, 5.2, 10), K, TR(0, 0, 4.6, PI / 2)).add(new T.CylinderGeometry(1.5, 1.5, 0.7, 10), D, TR(0, 0, 6.9, PI / 2))
        .add(new T.BoxGeometry(0.5, 1.6, 3.4), D, TR(2.6, 0, 1.2)).add(new T.BoxGeometry(0.5, 1.6, 3.4), D, TR(-2.6, 0, 1.2)).build();
      const li = Geo().add(new T.TorusGeometry(3.42, 0.14, 5, 22), LIME, TR(0, 0.4, 0, PI / 2), hdr(2.8)).add(new T.CircleGeometry(1.1, 12), HOT, TR(0, 0, 7.27), hdr(2.2)).build();
      const chg = Geo().add(new T.SphereGeometry(1, 10, 8), HOT, null, hdr(7)).build();
      return (gPodC = { hull, lights: li, chg });
    }
    function spawnBoss(o) {
      o = o || {}; if (swarm.boss) removeBoss();
      const mp = pts().mothership || { x: 0, y: 125, z: -120 }, hill = pts().hilltop || { x: 0, z: 60 };
      const R = 48 * (o.scale || 1), PS = R / 48, nPods = o.pods || 6, G = buildBoss(R, nPods), g = new T.Group(); root.add(g);
      const px = o.x !== undefined ? o.x : mp.x, py = o.y !== undefined ? o.y : mp.y, pz = o.z !== undefined ? o.z : mp.z;
      let ax = px - hill.x, az = pz - hill.z; const al = Math.hypot(ax, az); if (al < 1) { ax = 0; az = -1; } else { ax /= al; az /= al; }
      const hmat = mHull.clone(), cmat = new T.MeshBasicMaterial({ toneMapped: false }), omat = new T.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.95 }), smat = mShield.clone(), lmat = new T.MeshBasicMaterial({ toneMapped: false });
      for (const m of [cmat, omat, lmat]) m.userData.lin = true; smat.uniforms.uCol.value.setRGB(hdl(1.6), hdl(0.22), hdl(0.3));
      const hull = new T.Mesh(G.hull, hmat), lights = new T.Mesh(G.lights, mGlow), rim = new T.Mesh(G.rim, mGlow), claws = new T.Mesh(G.claws, hmat);
      const core = new T.Mesh(G.core, cmat); core.position.y = -0.2 * R;
      const gy = []; for (let i = 0; i < 3; i++) { const m = new T.Mesh(G.gyro, hmat); m.position.y = -0.2 * R; m.rotation.set(i * 1.1, i * 0.7, 0); gy.push(m); g.add(m); }
      const shield = new T.Mesh(G.shield, smat); shield.position.y = -0.2 * R; shield.renderOrder = 5;
      const lamps = new T.InstancedMesh(G.lamp, lmat, 12); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; _e.set(0, a, 0); _q.setFromEuler(_e); _v.set(Math.sin(a) * 0.43 * R, -0.106 * R, Math.cos(a) * 0.43 * R); _m.compose(_v, _q, _s); lamps.setMatrixAt(i, _m); lamps.setColorAt(i, _c.setRGB(0.1, 0.1, 0.1)); }
      const orb = new T.Mesh(sphereGeo, omat); orb.position.y = -0.36 * R; orb.scale.setScalar(0.01);
      g.add(hull, lights, rim, claws, core, shield, lamps, orb);
      // the shadow it throws over the village: a disc draped on the terrain
      const NR = 6, NS = 26, sg = new T.BufferGeometry(), sp = new Float32Array((NR * NS + 1) * 3), su = new Float32Array((NR * NS + 1) * 2), si = [];
      su[0] = 0.5; su[1] = 0.5; for (let r = 0; r < NR; r++) for (let s = 0; s < NS; s++) { const i = 1 + r * NS + s, a = s / NS * TAU, k = (r + 1) / NR; su[i * 2] = 0.5 + Math.cos(a) * k * 0.5; su[i * 2 + 1] = 0.5 + Math.sin(a) * k * 0.5; }
      for (let s = 0; s < NS; s++) { const s1 = (s + 1) % NS; si.push(0, 1 + s1, 1 + s); for (let r = 0; r < NR - 1; r++) { const a = 1 + r * NS + s, b = 1 + r * NS + s1, c = 1 + (r + 1) * NS + s, d = 1 + (r + 1) * NS + s1; si.push(a, b, d, a, d, c); } }
      sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setAttribute('uv', new T.BufferAttribute(su, 2)); sg.setIndex(si); sg.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
      const shmat = mShadow.clone(); shmat.opacity = 0.42; const shadow = new T.Mesh(sg, shmat); shadow.frustumCulled = false; shadow.renderOrder = 1; root.add(shadow); G.own.push(sg);
      const b = swarm.boss = {
        ent: null, pods: [], core: null, phase: -1, open: false, charge: 0, chargeRate: 1 / 45, autoDoom: true, autoOpen: true, rainOnDeath: true, escorts: { every: 11, n: 2, max: 5 }, onPhase: null, onDeath: null,
        x: px, y: py, z: pz, R, group: g, park: { x: px, y: py, z: pz }, away: { x: ax, z: az }, t: 0, pt: 0, arr: 0, arrDur: o.arriveTime || 9, doom: null, column: null, openK: 0, shK: 1, hitAge: 1, escT: 6, dt: 0, exT: 0, vy: 0, vh: 0, broke: false, rained: false, shX: 1e9, shZ: 0, flareT: 5, coreFlash: 0, sockT: 0, smT: 0, tilt: 0.3, killInfo: null, sx: 0, sy: 0, sz: 0,
        G, hmat, cmat, omat, smat, lmat, shmat, hull, lights, rim, claws, coreM: core, gyros: gy, shield, lamps, orb, shadow, podsAll: [],
        openCore() { if (this.open || this.phase >= 3 || !this.core) return; this.open = true; this.core.shielded = false; this.hitAge = 0; smat.uniforms.uHit.value.set(0, -1, 0, 0); F.ring(this.x, this.y - 0.2 * R, this.z, 0.3 * R, CRIM, 0.9); snd('shieldBreak', this.x, this.y, this.z, 1.4, 1, 0.5); ctx.emit('bossOpen', this); },
        fireDoom(d) { return fireDoom(this, d); },
        cancelDoom() { cancelDoom(this); },
        hpK() { const e = this.ent; return e && this.phase < 3 ? clamp(e.hp / e.maxHp, 0, 1) : 0; },
      };
      b.ent = newEnt('mothership', { x: px, y: py + 0.07 * R, z: pz }, { boss: true, invuln: true, r: 0.26 * R, onKill() { gone(b.ent); } });
      b.core = newEnt('core', { x: px, y: py - 0.2 * R, z: pz, hp: o.coreHp }, { parent: b.ent, r: 0.135 * R, shielded: true, onKill(info) { gone(this); bossDie(b, info); } });
      b.core.onHit = function (dmg, info) {
        if (this.shielded) { // the bubble shrugs it off: a ripple where it hit
          if (info && info.x !== undefined) { _v.set(info.x - this.x, info.y - this.y, info.z - this.z).normalize(); smat.uniforms.uHit.value.set(_v.x, _v.y, _v.z, 0); b.hitAge = 0; } snd('shieldHit', this.x, this.y, this.z, 0.7, 0.6, 0.8); return 0;
        }
        b.coreFlash = 0.15; this.lastHit = time; snd('alienHit', this.x, this.y, this.z, 0.8, 0.8, 0.6); return dmg;
      };
      const PG = gPod();
      for (let i = 0; i < nPods; i++) {
        const a = i / nPods * TAU, lx = Math.sin(a) * 0.62 * R, ly = -0.185 * R, lz = Math.cos(a) * 0.62 * R;
        const p = newEnt('pod', { x: px + lx, y: py + ly, z: pz + lz, hp: o.podHp }, { parent: b.ent, r: 4.6 * PS, lx, ly, lz, idx: i, cd: 3 + i * 0.9 + rnd(0, 1), wind: 0, aim: null, ax: 0, ay: 0, az: 0, onKill(info) { podDie(b, p, info); } });
        p.mat = mHull.clone(); p.obj = new T.Group(); p.obj.position.set(lx, ly, lz); p.obj.scale.setScalar(PS); p.obj.add(new T.Mesh(PG.hull, p.mat), new T.Mesh(PG.lights, mGlow)); p.chg = new T.Mesh(PG.chg, mGlow); p.chg.position.z = 7.5; p.chg.visible = false; p.obj.add(p.chg);
        g.add(p.obj); b.pods.push(p); b.podsAll.push(p);
      }
      b.ent.maxHp = b.core.maxHp + b.pods.reduce((s, p) => s + p.maxHp, 0); b.ent.hp = b.ent.maxHp;
      if (o.arrive === false) b.arr = 1; else { b.x = px + ax * 330; b.y = py + 150; b.z = pz + az * 330; }
      g.position.set(b.x, b.y, b.z); b.sx = b.x; b.sy = b.y; b.sz = b.z; syncBoss(b);
      for (const p of b.pods) p.obj.lookAt(p.x + p.lx, p.y - R, p.z + p.lz);
      bossPhase(b, 0); snd('mothershipHorn', b.x, b.y, b.z, 1.6, 1, 0.6);
      return b.ent;
    }
    function bossPhase(b, n) { if (b.phase === n) return; b.phase = n; b.pt = 0; if (b.onPhase) b.onPhase(n); ctx.emit('bossPhase', n); }
    function syncBoss(b) {
      const R = b.R; b.ent.x = b.x; b.ent.y = b.y + 0.07 * R; b.ent.z = b.z;
      if (b.core) { b.core.x = b.x; b.core.y = b.y - 0.2 * R; b.core.z = b.z; }
      for (let i = 0; i < b.pods.length; i++) { const p = b.pods[i]; p.x = b.x + p.lx; p.y = b.y + p.ly; p.z = b.z + p.lz; }
    }
    function drape(b) {
      const p = b.shadow.geometry.attributes.position, NR = 6, NS = 26, R = b.R * 1.12; b.shX = b.x; b.shZ = b.z;
      p.setXYZ(0, b.x, gY(b.x, b.z) + 0.4, b.z);
      for (let r = 0; r < NR; r++) for (let s = 0; s < NS; s++) { const a = s / NS * TAU, k = (r + 1) / NR, x = b.x + Math.cos(a) * R * k, z = b.z + Math.sin(a) * R * k; p.setXYZ(1 + r * NS + s, x, gY(x, z) + 0.4, z); }
      p.needsUpdate = true;
    }
    function podDie(b, p, info) {
      gone(p); const i = b.pods.indexOf(p); if (i >= 0) b.pods.splice(i, 1);
      F.explode(p.x, p.y, p.z, 2.6, 0xffa24a); burst(p.x, p.y, p.z, 8, 6, 2, 8, 0.8); snd('saucerDown', p.x, p.y, p.z, 1.3, 1, 0.7); F.shake(0.35);
      // the pod tears off and falls onto the fields below
      p.obj.updateWorldMatrix(true, false); _v.setFromMatrixPosition(p.obj.matrixWorld); p.obj.getWorldQuaternion(_q); root.add(p.obj); p.obj.position.copy(_v); p.obj.quaternion.copy(_q);
      p.chg.visible = false; p.obj.children[1].visible = false; p.mat.color.setRGB(0.2, 0.19, 0.18); p.mat.envMapIntensity = 0.3; p.mat.emissive.setRGB(0, 0, 0);
      toWreck(p.obj, _v.x, _v.y, _v.z, b.away.x * -4 + rnd(-5, 5), 3, b.away.z * -4 + rnd(-5, 5), 4.2, [p.mat], { power: 2.2, g: 12 });
      b.charge = Math.max(0, b.charge - 0.12);
    }
    function updPods(b, dt) {
      const n0 = b.podsAll.length, alive = b.pods.length; let winding = 0; for (let i = 0; i < alive; i++) if (b.pods[i].wind > 0) winding++;
      for (let i = 0; i < b.pods.length; i++) {
        const p = b.pods[i]; if (p.hitT > 0) p.hitT -= dt;
        const f = p.hitT > 0 ? p.hitT / 0.14 : 0; if (f > 0 || p.flashed) { p.mat.emissive.setRGB(f * 0.8, f * 0.8, f * 0.8); p.flashed = f > 0; }
        if (b.phase !== 1 && b.phase !== 2) continue;
        if (p.wind > 0) { // charging a heavy bolt: the muzzle swells, then it fires at where the target stands
          p.wind -= dt; const k = 1 - Math.max(0, p.wind) / 1.15, t = p.aim; p.chg.visible = true; p.chg.scale.setScalar(0.2 + k * (1.6 + Math.sin(time * 40) * 0.15));
          if (t && t.alive && p.wind > 0.3) { const hk = t.kind === 'hero' ? 0.6 : 0; p.ax = t.x + heroVX * hk; p.ay = t.y; p.az = t.z + heroVZ * hk; }
          p.obj.lookAt(p.ax, p.ay, p.az);
          if (p.wind <= 0) {
            p.obj.updateWorldMatrix(true, false); _v.set(0, 0, 7.6).applyMatrix4(p.obj.matrixWorld);
            const town = !!t && t.team === 'town', mx = _v.x, my = _v.y, mz = _v.z;
            bolt(p, mx, my, mz, p.ax, p.ay, p.az, 58, town ? townDmg(t, 9) / tune.dmg : 14, 1.15, { r: 0.9, life: 8, kind: 'orb', onHit(ent, x, y, z) { F.explode(x, y, z, 1.3, 0xff7a3a); blast(x, y, z, 4, 6, 4, 'pod', p, ent); } });
            snd('beamFire', mx, my, mz, 1.3, 0.9, 0.6); p.chg.visible = false; p.cd = rnd(4.2, 6.5) * (0.55 + 0.45 * alive / n0) / tune.aggro;
          }
        } else {
          p.cd -= dt;
          if (p.cd <= 0 && winding >= 2) p.cd = 0.4;
          else if (p.cd <= 0) {
            winding++; const h = heroEnt(); let t = h; const r = Math.random();
            if (!h || r < 0.3) { const a = ctx.nearest('good', p.x, p.y, p.z, 400, notHero); if (a) t = a; }
            if (r > 0.86 || !t) t = pickHouse(p.x, p.z) || t;
            if (t) { p.aim = t; p.ax = t.x; p.ay = t.y; p.az = t.z; p.wind = 1.15; snd('beamCharge', p.x, p.y, p.z, 0.8, 0.6, 0.9); } else p.cd = 1;
          }
        }
      }
      // gutted sockets keep smoking
      b.sockT -= dt;
      if (b.sockT <= 0 && b.phase < 3) { b.sockT = 0.3; for (const p of b.podsAll) if (!p.alive && Math.random() < 0.6) puff(b.x + p.lx, b.y + p.ly + 2, b.z + p.lz, rnd(-1, 1), rnd(-1, 1.5), rnd(-1, 1), 4, 11, 2.6, Math.random() < 0.2 ? 2 : 0, 0.6); }
    }
    // the doom beam: o = { target (entity | {x, z}), dmg (to each house in the radius, per 100 hp), radius, windup, hold, heroDmg }
    function fireDoom(b, o) {
      if (b.doom || b.phase < 1 || b.phase > 2) return false; o = o || {};
      const t = o.target; let x, z;
      if (t && t.x !== undefined) { x = t.x; z = t.z; }
      else { // the busiest corner of what still stands
        let best = null, bn = -1; const a = ctx.ents;
        for (let i = 0; i < a.length; i++) { const e = a[i]; if (e.team !== 'town' || !e.alive) continue; let n = 0; for (let j = 0; j < a.length; j++) { const f = a[j]; if (f.team === 'town' && f.alive && (f.x - e.x) * (f.x - e.x) + (f.z - e.z) * (f.z - e.z) < 28 * 28) n += f.hp / (f.maxHp || 100); } if (n > bn) { bn = n; best = e; } }
        const v = pts().village || { x: b.park.x, z: b.park.z }; x = best ? best.x : v.x; z = best ? best.z : v.z;
      }
      const R = o.radius || 20, y = gY(x, z), wu = o.windup || 1.8;
      b.doom = { t: 0, windup: wu, hold: o.hold || 2.6, x, y, z, R, dmg: o.dmg === undefined ? 80 : o.dmg, heroDmg: o.heroDmg === undefined ? 45 : o.heroDmg, tele: F.tele(x, z, R, wu, HOT), aim: F.beam(HOT, 0.3), beam: null, tick: 0, exT: 0, fired: false, quiet: !!o.quiet, width: o.width || 10 };
      b.charge = 1; snd('doomCharge', b.x, b.y, b.z, 1.6, 1); ctx.emit('doom', 'windup', x, z); return true;
    }
    function cancelDoom(b) { const d = b.doom; if (!d) return; endH(d.tele); endH(d.aim); endH(d.beam); b.doom = null; b.charge = 0; ctx.emit('doom', 'end', d.x, d.z); }
    function updDoom(b, dt) {
      const d = b.doom, R = b.R, ox = b.x, oy = b.y - 0.36 * R, oz = b.z; d.t += dt;
      if (!d.fired) {
        if (d.aim && d.aim.set) d.aim.set(ox, oy, oz, d.x, d.y, d.z);
        if (d.t >= d.windup) {
          d.fired = true; endH(d.aim); d.aim = null; endH(d.tele); d.tele = null; d.beam = F.beam(0xff7a3a, d.width);
          F.flash(0xffc9a0, 0.5); F.shake(1.3); snd('doomFire', d.x, d.y, d.z, 2, 1); ctx.emit('doom', 'fire', d.x, d.z);
        }
      } else {
        const k = (d.t - d.windup) / d.hold;
        if (d.beam && d.beam.set) { d.beam.width = d.width * (0.75 + Math.sin(time * 37) * 0.12) * (k > 0.85 ? Math.max(0.05, (1 - k) / 0.15) : 1); d.beam.set(ox, oy, oz, d.x, d.y, d.z); }
        d.tick -= dt; if (d.tick <= 0) { d.tick = 0.2; const n = d.hold / 0.2; blast(d.x, d.y + 2, d.z, d.R, d.heroDmg / n, d.dmg / n, 'doom', b.ent); }
        d.exT -= dt; if (!d.quiet && d.exT <= 0) { d.exT = 0.22; const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * d.R * 0.8, ex = d.x + Math.cos(a) * r, ez = d.z + Math.sin(a) * r, ey = gY(ex, ez) + 1; F.explode(ex, ey, ez, rnd(1.4, 2.6), 0xff8a3a); burst(ex, ey, ez, 3, 6, Math.random() < 0.5 ? 2 : 0, 6, 0.7); F.shake(0.5); if ((d.rn = (d.rn || 0) + 1) % 2 === 0) F.ring(d.x, d.y + 0.4, d.z, d.R * 1.25, 0xff7a3a, 0.7); }
        if (k >= 1) { endH(d.beam); if (!d.quiet) { F.explode(d.x, d.y + 2, d.z, 4, 0xffa050); burst(d.x, d.y + 2, d.z, 10, 9, 0, 7, 0.75); } b.doom = null; b.charge = 0; ctx.emit('doom', 'end', d.x, d.z); }
      }
    }
    function bossDie(b, info) {
      if (b.phase >= 3) return; cancelDoom(b); b.core = null; b.killInfo = info || null; b.dt = 0; b.tilt = (Math.random() < 0.5 ? -1 : 1) * 0.3;
      const R = b.R, cy = b.y - 0.2 * R; b.coreM.visible = false; b.shield.visible = false; b.orb.visible = false; for (const m of b.gyros) m.visible = false;
      F.explode(b.x, cy, b.z, 4, 0xffb060); F.flash(0xffe0c0, 0.7); F.shake(1.5); burst(b.x, cy, b.z, 14, 12, 2, 12, 0.85); snd('doomFire', b.x, cy, b.z, 2, 1, 0.8);
      for (const p of b.pods.slice()) later(rnd(0.2, 1.2), () => { if (p.alive) ctx.hurt(p, 1e9, { kind: 'rain', src: null }); });
      bossPhase(b, 3);
    }
    function updBoss(b, dt) {
      const R = b.R, g = b.group; b.t += dt; b.pt += dt;
      if (b.phase === 0) { // glides in out of the haze
        b.arr = Math.min(1, b.arr + dt / b.arrDur); const k = 1 - Math.pow(1 - b.arr, 3);
        b.x = b.sx + (b.park.x - b.sx) * k; b.y = b.sy + (b.park.y - b.sy) * k; b.z = b.sz + (b.park.z - b.sz) * k;
        if (b.arr >= 1) { bossPhase(b, 1); snd('mothershipHorn', b.x, b.y, b.z, 1.8, 1, 0.5); F.shake(0.6); }
      } else if (b.phase < 3) b.y = b.park.y + Math.sin(b.t * 0.45) * 1.4;
      if (b.phase < 3) { g.position.set(b.x, b.y, b.z); syncBoss(b); }
      b.rim.rotation.y += dt * 0.22;
      // the core: a caged star; the cage spins up when the bubble drops
      const sw = b.open ? 2.6 : 0.5; b.gyros[0].rotation.x += dt * sw; b.gyros[1].rotation.z += dt * sw * 0.8; b.gyros[2].rotation.y += dt * sw * 1.3; b.gyros[2].rotation.x += dt * sw * 0.4;
      if (b.coreFlash > 0) b.coreFlash -= dt;
      const pulse = 1 + Math.sin(b.t * (b.open ? 9 : 3)) * (b.open ? 0.22 : 0.1), ck = hdl((b.open ? 4.2 : 2.2) * pulse) * (bloomNow && b.coreFlash > 0 ? 2.2 : 1);
      b.cmat.color.setRGB(ck, (0.3 + b.charge * 0.25) * ck, 0.12 * ck); b.coreM.scale.setScalar(1 + Math.sin(b.t * 5) * 0.02);
      b.openK = damp(b.openK, b.open ? 1 : 0, 2.5, dt); b.claws.scale.set(1 + b.openK * 0.42, 1 - b.openK * 0.12, 1 + b.openK * 0.42); b.claws.position.y = b.openK * 0.035 * R;
      b.shK = damp(b.shK, b.open ? 0 : 1, 3, dt); b.hitAge = Math.min(1, b.hitAge + dt * 1.6);
      const su = b.smat.uniforms; su.uT.value = b.t; su.uK.value = b.shK * (1 + (b.open ? (1 - b.hitAge) * 3 : 0)); su.uHit.value.w = b.hitAge; b.shield.visible = b.phase < 3 && b.shK > 0.02;
      // doom charge: the ring of lamps under the hull fills like a clock, the orb under the core swells
      if ((b.phase === 1 || b.phase === 2) && !b.doom) { b.charge = Math.min(1, b.charge + b.chargeRate * (b.phase === 2 ? 1.5 : 1) * dt); if (b.charge >= 1 && b.autoDoom) fireDoom(b); }
      if (b.phase < 3) {
        const lit = b.charge * 12, lk = hdl(5), hotRing = b.charge > 0.75 || !!b.doom;
        for (let i = 0; i < 12; i++) { const k = clamp(lit - i, 0, 1), fl = hotRing && k >= 1 ? 0.7 + Math.sin(time * 16 + i) * 0.3 : 1; b.lamps.setColorAt(i, _c.setRGB(0.05 + k * lk * fl, 0.05 + k * lk * 0.28 * fl, 0.05 + k * lk * 0.06 * fl)); }
        b.lamps.instanceColor.needsUpdate = true;
        const firing = !!b.doom && b.doom.fired, os = firing ? 0.1 * R : (0.012 + b.charge * 0.05 + (b.doom ? 0.03 * Math.min(1, b.doom.t / b.doom.windup) : 0)) * R, ok = hdl(firing ? 9 : 3 + b.charge * 4);
        b.orb.scale.setScalar(os * (1 + Math.sin(time * 31) * 0.07 * b.charge)); b.orb.visible = b.charge > 0.02 || !!b.doom; b.omat.color.setRGB(ok, (0.35 + b.charge * 0.4) * ok, (0.1 + b.charge * 0.25) * ok);
        if (b.charge > 0.5 && !LOW && Math.random() < dt * 14 * b.charge) { const a = rnd(0, TAU), r = 0.3 * R; puff(b.x + Math.cos(a) * r, b.y - 0.16 * R, b.z + Math.sin(a) * r, -Math.cos(a) * r * 0.9, -0.2 * R * 0.9, -Math.sin(a) * r * 0.9, 1.6, 0.4, 1, 2, 0.8); }
      }
      if (b.doom) updDoom(b, dt);
      updPods(b, dt);
      if (b.phase === 1 && b.pods.length === 0) { bossPhase(b, 2); snd('mothershipHorn', b.x, b.y, b.z, 1.6, 1, 0.75); }
      if (b.phase === 2 && !b.open && b.autoOpen && b.pt > 3) b.openCore();
      if (b.phase === 2 && b.open && b.core) { // the bare core spits a heavy bolt now and then
        b.flareT -= dt;
        if (b.flareT <= 0) { b.flareT = rnd(4.5, 6.5) / tune.aggro; const h = heroEnt() || ctx.nearest('good', b.x, b.y, b.z); if (h) { const c = b.core; bolt(c, c.x, c.y - 0.16 * R, c.z, h.x + heroVX * 0.5, h.y, h.z + heroVZ * 0.5, 62, 16, 1.5, { r: 1, life: 8, kind: 'orb', onHit(ent, x, y, z) { F.explode(x, y, z, 1.5, 0xff7a3a); blast(x, y, z, 4.5, 7, 4, 'pod', c, ent); } }); snd('beamFire', c.x, c.y, c.z, 1.4, 1, 0.5); b.coreFlash = 0.3; } }
      }
      // escorts launch from under the hull
      const es = b.escorts;
      if (es && (b.phase === 1 || b.phase === 2)) { b.escT -= dt; if (b.escT <= 0) { b.escT = es.every; let sc = 0; for (const e of list) if (e.kind === 'scout') sc++; for (let i = 0; i < es.n && sc + i < es.max && list.length < swarm.max; i++) { const a = rnd(0, TAU), s = spawnScout({ x: b.x + Math.cos(a) * 0.5 * R, y: b.y - 0.2 * R, z: b.z + Math.sin(a) * 0.5 * R, target: 'hero' }); ctx.emit('swarmSpawn', s); } } }
      // the boss bar: pods + core
      if (b.phase < 3) { let hp = b.core ? b.core.hp : 0; for (const p of b.pods) hp += p.hp; b.ent.hp = Math.max(1, hp); }
      if (Math.abs(b.x - b.shX) + Math.abs(b.z - b.shZ) > 6) drape(b);
      b.shmat.opacity = 0.42 * clamp(1 - (b.y - b.park.y) / 140, 0, 1) * (b.phase >= 4 ? 0 : 1);
      if (b.phase === 3) { // dying: fires break out along the hull, it lists, the back breaks, it comes down beyond the village
        b.dt += dt; b.exT -= dt;
        if (b.exT <= 0) { b.exT = rnd(0.14, 0.34); const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * R * 0.95; _v.set(Math.cos(a) * r, rnd(-0.1, 0.1) * R, Math.sin(a) * r); g.localToWorld(_v); const ex = _v.x, ey = _v.y, ez = _v.z; F.explode(ex, ey, ez, rnd(1.6, 3.2), 0xffa24a); burst(ex, ey, ez, 3, 8, Math.random() < 0.5 ? 2 : 0, 6, 0.75); if (Math.random() < 0.4) snd('saucerDown', ex, ey, ez, 1.2, 1, rnd(0.6, 0.9)); }
        g.rotation.z = damp(g.rotation.z, b.tilt, 0.5, dt); g.rotation.x = damp(g.rotation.x, 0.16, 0.4, dt); g.rotation.y += dt * 0.05;
        if (!b.rained && b.dt > 1.2) { b.rained = true; if (b.rainOnDeath) swarm.rain(); }
        if (!b.broke) { b.vy = damp(b.vy, -5, 0.7, dt); b.vh = damp(b.vh, 6, 0.5, dt); if (Math.random() < dt * 20) { b.lights.visible = Math.random() < 0.6; b.rim.visible = b.lights.visible; } }
        if (!b.broke && b.dt > 4.6) {
          b.broke = true; b.lights.visible = false; b.rim.visible = false; b.lamps.visible = false; b.hmat.color.setRGB(0.3, 0.29, 0.28); b.hmat.envMapIntensity = 0.35;
          for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; F.explode(b.x + Math.cos(a) * R * 0.4, b.y, b.z + Math.sin(a) * R * 0.4, 4, 0xffb060); }
          F.flash(0xfff0d8, 0.8); F.shake(1.6); burst(b.x, b.y, b.z, 16, 16, 2, 14, 0.85); snd('doomFire', b.x, b.y, b.z, 2, 1, 0.6);
          b.ent.invuln = false; ctx.hurt(b.ent, 1e9, { kind: 'boss', src: (b.killInfo && b.killInfo.src) || null, x: b.x, y: b.y, z: b.z });
        }
        if (b.broke) { b.vy = Math.max(-46, b.vy - 8 * dt); b.vh = damp(b.vh, 24, 0.6, dt); }
        b.x += b.away.x * b.vh * dt; b.z += b.away.z * b.vh * dt; b.y += b.vy * dt; g.position.set(b.x, b.y, b.z);
        b.smT -= dt; if (b.smT <= 0) { b.smT = 0.07; const a = rnd(0, TAU), r = rnd(0, 0.8) * R; puff(b.x + Math.cos(a) * r, b.y + rnd(0, 0.1) * R, b.z + Math.sin(a) * r, rnd(-2, 2), rnd(3, 8), rnd(-2, 2), 9, 24, rnd(2.4, 4), Math.random() < 0.35 ? 2 : 0, 0.75); }
        const gy = gY(b.x, b.z);
        if (b.y - 0.13 * R <= gy || b.dt > 30) {
          b.y = gy + 0.1 * R; g.position.y = b.y; bossPhase(b, 4);
          for (let i = 0; i < 7; i++) { const a = rnd(0, TAU), r = rnd(0, 0.9) * R, ex = b.x + Math.cos(a) * r, ez = b.z + Math.sin(a) * r, ey = gY(ex, ez) + 2; F.explode(ex, ey, ez, 4, 0xffb060); burst(ex, ey, ez, 5, 18, i & 1 ? 1 : 0, 12, 0.7); }
          F.flash(0xffe8c8, 0.6); F.shake(2); snd('doomFire', b.x, b.y, b.z, 2, 1, 0.5);
          const wd = ctx.world; if (wd && wd.column) { try { b.column = wd.column(b.x, b.y + 0.08 * R, b.z, { size: 16, fire: true }); if (b.column && b.column.set) b.column.set(1); } catch (err) { b.column = null; } }
          if (b.onDeath) b.onDeath();
        }
      } else if (b.phase === 4) { // the hulk burns on the far fields
        b.smT -= dt; if (b.smT <= 0) { b.smT = 0.2; const a = rnd(0, TAU), r = rnd(0, 0.7) * R; puff(b.x + Math.cos(a) * r, b.y + 0.05 * R, b.z + Math.sin(a) * r, rnd(-1, 1), rnd(5, 9), rnd(-1, 1), 10, 28, rnd(3, 5), Math.random() < 0.2 ? 2 : 0, 0.7); }
      }
    }
    function removeBoss() {
      const b = swarm.boss; if (!b) return; cancelDoom(b); endH(b.column); b.column = null;
      for (const p of b.podsAll) { if (p.alive) { ctx.remove(p); gone(p); } if (p.obj && p.obj.parent === b.group) drop(p.obj, [p.mat]); }
      if (b.core) { ctx.remove(b.core); gone(b.core); } if (b.ent) { ctx.remove(b.ent); gone(b.ent); }
      drop(b.group, [b.hmat, b.cmat, b.omat, b.smat, b.lmat]); drop(b.shadow, [b.shmat]); for (const g of b.G.own) g.dispose();
      swarm.boss = null;
    }

    /* ---------------- the distant fleet ---------------- */
    let back = null;
    function buildBackdrop(n) {
      if (back) { drop(back.body); drop(back.glow); for (const m of back.beams) drop(m); back.geo.forEach(g => g.dispose()); back = null; }
      if (!n) return; n = Math.max(4, Math.round(n * (LOW ? 0.6 : 1)));
      const S = 0x9aa5b2, D = 0x5d6672, K = 0x3a424d;
      const bg = unkeep(Geo().lathe([[0, -0.22, K], [0.5, -0.22, D], [1, -0.02, K], [1, 0.03, S], [0.45, 0.2, D], [0.36, 0.34, K], [0, 0.42, K]], 10, 1).build());
      const gg = unkeep(Geo().add(new T.CircleGeometry(0.34, 8), 0xd8f0ff, TR(0, -0.225, 0, PI / 2), hdr(2.6)).add(new T.TorusGeometry(1.0, 0.025, 3, 10), LIME, TR(0, 0.005, 0, PI / 2), hdr(1.6)).build());
      const bm = unkeep(Geo().add(new T.CylinderGeometry(0.5, 1, 1, 8, 1, true), 0xcfe8ff, TR(0, -0.5, 0), hdr(1.4)).build());
      const body = new T.InstancedMesh(bg, mFar, n), glow = new T.InstancedMesh(gg, mFarGlow, n);
      for (const m of [body, glow]) { m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); root.add(m); }
      const p = pts(), hill = p.hilltop || { x: 0, z: 60 }, vil = p.village || { x: 0, z: -60 }, base = Math.atan2(vil.z - hill.z, vil.x - hill.x), items = [];
      const nc = Math.max(2, Math.round(n / 10)), cl = []; for (let i = 0; i < nc; i++) cl.push({ a: base + rnd(-1.5, 1.5), d: rnd(250, 430), y: rnd(80, 190) });
      for (let i = 0; i < n; i++) {
        const big = i < Math.max(1, Math.round(n / 16)), c = cl[i % nc], lone = Math.random() < 0.25;
        items.push({ a: lone ? base + rnd(-2.2, 2.2) : c.a + rnd(-0.22, 0.22), d: lone ? rnd(220, 460) : c.d + rnd(-45, 45), y: big ? rnd(70, 110) : (lone ? rnd(60, 200) : c.y + rnd(-28, 28)), s: big ? rnd(11, 17) : rnd(2.4, 4.6), w: rnd(0.004, 0.014) * (Math.random() < 0.5 ? -1 : 1) * (big ? 0.4 : 1), ph: rnd(0, TAU), tilt: rnd(-0.12, 0.12), big, fall: -1, vy: 0, ft: 0, x: 0, yy: 0, z: 0, k: 1 });
      }
      const beams = []; for (let i = 0; i < 2; i++) { const m = new T.Mesh(bm, mAdd); m.visible = false; m.renderOrder = 3; root.add(m); m.userData = { t: 0, it: null }; beams.push(m); }
      back = { body, glow, items, beams, geo: [bg, gg, bm], cx: hill.x, cz: hill.z, beamT: rnd(2, 4), falling: false };
      updBackdrop(0);
    }
    function updBackdrop(dt) {
      const b = back, it = b.items;
      for (let i = 0; i < it.length; i++) {
        const s = it[i]; let rx = s.tilt, rz = 0;
        if (s.fall < 0) { s.a += s.w * dt; s.x = b.cx + Math.cos(s.a) * s.d; s.z = b.cz + Math.sin(s.a) * s.d; s.yy = s.y + Math.sin(time * 0.35 + s.ph) * 3; }
        else if (s.fall > 0) { s.fall -= dt; if (s.fall <= 0) s.fall = 0; }
        else { s.vy -= 26 * dt; s.yy += s.vy * dt; s.ft += dt; rx = s.tilt + s.ft * 1.7; rz = s.ft * 1.1; if (s.yy < -30) s.k = 0; else if (!LOW && Math.random() < dt * 5) puff(s.x, s.yy, s.z, 0, 4, 0, s.s * 1.2, s.s * 3, 2.2, 0, 0.6); }
        _e.set(rx, s.a * 3 + s.ph, rz); _q.setFromEuler(_e); _v.set(s.x, s.yy, s.z); _v2.setScalar(Math.max(0.0001, s.s * s.k)); _m.compose(_v, _q, _v2);
        b.body.setMatrixAt(i, _m); b.glow.setMatrixAt(i, _m);
      }
      b.body.instanceMatrix.needsUpdate = true; b.glow.instanceMatrix.needsUpdate = true;
      // far-off beams raking the hills
      b.beamT -= dt;
      if (b.beamT <= 0 && !b.falling) {
        b.beamT = rnd(2.5, 6); let m = null; for (const x of b.beams) if (!x.visible) { m = x; break; }
        const s = it[Math.floor(Math.random() * it.length)];
        if (m && s && s.fall < 0) { m.userData.t = rnd(0.5, 0.9); m.userData.it = s; m.visible = true; }
      }
      for (const m of b.beams) {
        if (!m.visible) continue; const u = m.userData, s = u.it; u.t -= dt;
        if (u.t <= 0 || s.fall >= 0) { m.visible = false; continue; }
        const gy = gY(s.x, s.z), hgt = s.yy - gy, w = s.s * 0.42 * (0.8 + Math.sin(time * 40) * 0.2);
        m.position.set(s.x, s.yy - s.s * 0.2, s.z); m.scale.set(w, hgt, w);
        if (Math.random() < dt * 9) puff(s.x + rnd(-1, 1) * s.s, gy + 2, s.z + rnd(-1, 1) * s.s, rnd(-2, 2), rnd(4, 9), rnd(-2, 2), s.s * 1.3, s.s * 4, rnd(2.5, 4), Math.random() < 0.3 ? 2 : 0, 0.6);
      }
    }

    /* ---------------- shadows + health bars ---------------- */
    let shN = 0, barN = 0;
    function shPut(x, y, z, size) { if (shN >= SHN) return; const gy = gY(x, z), h = Math.max(0, y - gy), k = clamp(1 - h / 60, 0.25, 1), s = size * (1 + h * 0.012) * k; _v.set(x, gy + 0.09, z); _v2.set(s, 1, s); _m.compose(_v, _q2.identity(), _v2); shadows.setMatrixAt(shN++, _m); }
    function updShadows() {
      shN = 0;
      for (let i = 0; i < list.length; i++) { const e = list[i]; if (e.boss || e.state === 'drop') continue; shPut(e.x, e.y, e.z, e.kind === 'scout' ? 2.6 : e.kind === 'bomber' ? 5.4 : e.kind === 'elite' ? 7 : 3.2); }
      for (let i = 0; i < wrecks.length; i++) { const w = wrecks[i]; if (w.state === 'fall') shPut(w.x, w.y, w.z, w.size * 1.3); }
      for (let i = 0; i < rocks.length; i++) { const r = rocks[i]; if (r.state === 'fly') shPut(r.x, r.y, r.z, 1.4); }
      shadows.count = shN; if (shN) shadows.instanceMatrix.needsUpdate = true;
    }
    function barOne(e, w, up) {
      if (barN >= BARN - 1) return; const k = clamp(e.hp / e.maxHp, 0, 1), cam = H.camera; if (k >= 1 || (time - e.lastHit > 3.5 && e.kind !== 'elite')) return;
      const d = Math.hypot(e.x - cam.position.x, e.y - cam.position.y, e.z - cam.position.z); if (d > 280) return;
      const s = Math.max(1, d / 34), W = w * s, hgt = 0.16 * s * (w > 5 ? 1.6 : 1);
      _v.set(-W / 2, 0, 0).applyQuaternion(cam.quaternion); _v.set(e.x + _v.x, e.y + up + 0.5 * s + _v.y, e.z + _v.z);
      _v2.set(W, hgt, 1); _m.compose(_v, cam.quaternion, _v2); bars.setMatrixAt(barN, _m); bars.setColorAt(barN++, _c.setRGB(0.02, 0.02, 0.03));
      _v2.set(Math.max(0.001, W * k), hgt * 0.62, 1); _m.compose(_v, cam.quaternion, _v2); bars.setMatrixAt(barN, _m); bars.setColorAt(barN++, k > 0.5 ? _c.setRGB(1, 0.32, 0.12) : _c.setRGB(1, 0.12, 0.1));
    }
    function updBars() {
      barN = 0;
      if (swarm.bars) {
        for (let i = 0; i < list.length; i++) { const e = list[i]; if (e.boss || e.state === 'drop') continue; barOne(e, e.kind === 'elite' ? 6 : e.r * 1.3, e.kind === 'elite' ? 3.4 : e.r * 0.75 + 0.5); }
        const b = swarm.boss; if (b && b.phase < 3) for (let i = 0; i < b.pods.length; i++) barOne(b.pods[i], 7, 5.5);
      }
      bars.count = barN; if (barN) { bars.instanceMatrix.needsUpdate = true; bars.instanceColor.needsUpdate = true; }
    }

    /* ---------------- waves ---------------- */
    const GAP = { scout: 0.45, bomber: 2.2, walker: 1.1, elite: 4, mothership: 0 };
    function spawnPos(kind, from, tgtMode, k, n) {
      const p = pts(), h = heroEnt(), vil = p.village || { x: 0, z: -60 }, c = tgtMode === 'town' ? vil : (h || p.hilltop || { x: 0, z: 0 });
      if (from && typeof from === 'object') return { x: from.x + rnd(-5, 5), y: from.y !== undefined ? from.y + rnd(-3, 3) : gY(from.x, from.z) + rnd(40, 55), z: from.z + rnd(-5, 5) };
      if (from === 'village') return { x: vil.x + rnd(-25, 25), y: gY(vil.x, vil.z) + rnd(45, 60), z: vil.z + rnd(-25, 25) };
      if (from === 'mothership') { const b = swarm.boss, m = b || p.mothership || { x: vil.x, y: 120, z: vil.z }, R = b ? b.R : 40, a = rnd(0, TAU); return { x: m.x + Math.cos(a) * R * 0.5, y: m.y - R * 0.2, z: m.z + Math.sin(a) * R * 0.5 }; }
      const a = typeof from === 'number' ? from : from === 'north' ? -PI / 2 : from === 'south' ? PI / 2 : from === 'east' ? 0 : from === 'west' ? PI : rnd(0, TAU);
      const d = rnd(115, 140), off = (k - (n - 1) / 2) * (kind === 'bomber' ? 16 : 8);
      return { x: c.x + Math.cos(a) * d - Math.sin(a) * off, y: gY(c.x, c.z) + rnd(42, 60) + (kind === 'bomber' ? 6 : 0), z: c.z + Math.sin(a) * d + Math.cos(a) * off };
    }
    function spawnUnit(u, w) {
      const tm = u.target === 'mix' ? ((u.k & 1) ? 'town' : 'hero') : (u.target || (u.kind === 'walker' || u.kind === 'bomber' ? 'town' : 'hero')); let e;
      if (u.kind === 'walker') e = spawnWalker({ from: u.from, target: tm, hp: u.hp });
      else if (u.kind === 'mothership') e = spawnBoss(u.opts || {});
      else { const p = spawnPos(u.kind, u.from, tm, u.k, u.n); e = SPAWN[u.kind](Object.assign({ x: p.x, y: p.y, z: p.z, target: tm, hp: u.hp }, u.opts)); }
      if (e) { e.wave = w; w.alive++; if (u.kind !== 'mothership') ctx.emit('swarmSpawn', e); }
    }
    function updWaves(dt) {
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i]; w.t += dt;
        while (w.pending.length && w.pending[0].t <= w.t) { if (list.length >= swarm.max && w.pending[0].kind !== 'mothership') break; spawnUnit(w.pending.shift(), w); }
        if (!w.pending.length && w.alive <= 0) { waves.splice(i, 1); if (w.onClear) w.onClear(w); }
      }
    }

    const UPD = { scout: updScout, bomber: updBomber, walker: updWalker, elite: updElite, mothership() {} };
    const SPAWN = { scout: spawnScout, bomber: spawnBomber, elite: spawnElite, walker: spawnWalker, mothership: spawnBoss };
    // compile every shader once, before the first saucer shows up (no hitch when a wave arrives)
    function prewarm() {
      warmed = true;
      try {
        const tmp = new T.Group(), add = (g, m) => { const o = new T.Mesh(g, m); tmp.add(o); return o; };
        add(gScout.hull, mHull); add(gScout.lights, mGlow); add(gScout.cone, mAdd); add(gScout.chg, mPlate); add(rockGeo, mRock); add(sphereGeo, mFire); add(sphereGeo, mShield);
        const im = new T.InstancedMesh(gScout.hull, mFar, 1), ig = new T.InstancedMesh(gScout.lights, mFarGlow, 1); tmp.add(im, ig);
        tmp.visible = false; root.add(tmp); H.renderer.compile(ctx.scene, H.camera); root.remove(tmp);
      } catch (err) { /* a warm-up only */ }
    }

    const swarm = ctx.swarm = {
      list, parts, boss: null, group: root, tune, max: LOW ? 16 : Q === 'med' ? 22 : 25, bars: true, kinds: KINDS,
      spawn(kind, o) {
        kind = SPAWN[kind] ? kind : 'scout'; o = o || {};
        if (kind !== 'walker' && kind !== 'mothership' && o.x === undefined) o = Object.assign({}, o, spawnPos(kind, o.from, o.target === 'town' ? 'town' : 'hero', 0, 1));
        const e = SPAWN[kind](o);
        if (e && kind !== 'mothership') ctx.emit('swarmSpawn', e);
        return e;
      },
      wave(def, onClear) {
        if (typeof def === 'string') def = PRESETS[def]; if (!def) return 0;
        const w = { name: def.name || '', t: 0, pending: [], alive: 0, total: 0, onClear: onClear || def.onClear || null };
        for (const g of def.groups || []) {
          let n = g.n || 1; if (LOW && n > 3 && !def.exact) n = Math.ceil(n * 0.75);
          const kind = SPAWN[g.kind] ? g.kind : 'scout', gap = g.gap !== undefined ? g.gap : GAP[kind];
          const from = g.from === undefined || g.from === 'sky' ? (kind === 'walker' ? undefined : rnd(0, TAU)) : g.from;
          for (let k = 0; k < n; k++) { w.pending.push({ t: (g.delay || 0) + k * gap, kind, from, target: g.target, hp: g.hp, opts: g.opts, k, n }); w.total++; }
        }
        w.pending.sort((a, b) => a.t - b.t); waves.push(w); return w.total;
      },
      alive(kind) { if (!kind) return list.length; let n = 0; for (const e of list) if (e.kind === kind) n++; for (const e of parts) if (e.kind === kind) n++; return n; },
      pending() { let n = 0; for (const w of waves) n += w.pending.length; return n; },
      name(kind) { return typeof t === 'function' ? t('ms_' + kind) : kind; },
      backdrop(n) { buildBackdrop(n === undefined ? 44 : n); },
      rain() {
        let k = 0; for (const e of list.slice()) { if (e.boss) continue; later(0.2 + k * 0.13 + rnd(0, 0.1), () => { if (e.alive) { e.invuln = false; ctx.hurt(e, 1e9, { kind: 'rain', src: null }); } }); k++; }
        for (const w of waves) w.pending.length = 0;
        if (back) { back.falling = true; for (const s of back.items) if (s.fall < 0) s.fall = rnd(0.3, 5.5); }
      },
      clear(all) {
        for (const e of list.slice()) { if (e.boss) continue; ctx.remove(e); endH(e.tele); if (e.pod) drop(e.pod, [e.pmat]); drop(e.obj, [e.mat].concat(e.mats || [])); if (e.kind === 'elite') { for (const p of e.plates) { ctx.remove(p); drop(p.obj, [p.mat]); } if (e.eye) ctx.remove(e.eye); } }
        removeBoss(); list.length = 0; parts.length = 0;
        for (const w of wrecks) drop(w.obj, w.mats); wrecks.length = 0;
        for (const c of corpses) { drop(c.obj, [c.mat]); if (c.pod) drop(c.pod, [c.pmat]); } corpses.length = 0;
        for (const s of strikes) { endH(s.tele); endH(s.beam); } strikes.length = 0;
        for (const r of rocks) freeRock(r);
        for (const b of tbeams) endH(b.h); tbeams.length = 0;
        waves.length = 0; sched.length = 0; attackers = 0; legT.count = 0; legS.count = 0; shadows.count = 0; bars.count = 0;
        for (let i = 0; i < SMN; i++) { sm.max[i] = 0; sm.a[i] = 0; sm.s[i] = 0; } sm.dirty = true;
        if (all) buildBackdrop(0);
      },
      update(dt) {
        if (disposed || !(dt > 0)) return; time += dt;
        if (!warmed) prewarm();
        if (!!H.bloom !== bloomNow) { // quality switched while we were running
          bloomNow = !!H.bloom; glowK = bloomNow || !BLOOM ? 1 : 0.3;
          mGlow.color.setScalar(glowK); mFarGlow.color.setScalar(glowK); mAdd.color.setScalar(glowK); mFire.color.setRGB(hdl(5), hdl(1.7), hdl(0.3));
          if (this.boss) this.boss.smat.uniforms.uCol.value.setRGB(hdl(1.6), hdl(0.22), hdl(0.3));
        }
        const h = ctx.hero;
        if (h) { if (heroPX !== null) { const ix = (h.x - heroPX) / dt, iz = (h.z - heroPZ) / dt; if (Math.abs(ix) < 40 && Math.abs(iz) < 40) { heroVX = damp(heroVX, ix, 8, dt); heroVZ = damp(heroVZ, iz, 8, dt); } } heroPX = h.x; heroPZ = h.z; }
        updWaves(dt);
        for (let i = sched.length - 1; i >= 0; i--) if (sched[i].t <= time) { const s = sched[i]; sched.splice(i, 1); s.fn(); }
        attackers = 0; for (let i = 0; i < list.length; i++) if (list[i].atk) attackers++;
        for (let i = list.length - 1; i >= 0; i--) { const e = list[i]; if (!e) continue; e.st += dt; if (e.hitT > 0) e.hitT -= dt; UPD[e.kind](e, dt); }
        // saucers keep their distance from each other
        for (let i = 0; i < list.length; i++) { const a = list[i]; if (a.kind === 'walker' || a.boss) continue; for (let j = i + 1; j < list.length; j++) { const b = list[j]; if (b.kind === 'walker' || b.boss) continue; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, m = a.r + b.r + 1.6, d2 = dx * dx + dy * dy + dz * dz; if (d2 < m * m && d2 > 0.0001) { const d = Math.sqrt(d2), k = (m - d) / d * 4 * dt; a.vx -= dx * k; a.vy -= dy * k; a.vz -= dz * k; b.vx += dx * k; b.vy += dy * k; b.vz += dz * k; } } }
        updStrikes(dt); updRocks(dt);
        for (let i = tbeams.length - 1; i >= 0; i--) { const b = tbeams[i]; b.t -= dt; if (b.t <= 0) { endH(b.h); tbeams.splice(i, 1); } else if (b.e && b.h.set) b.h.set(b.e.x + b.ox, b.e.y + b.oy, b.e.z + b.oz, b.tx, b.ty, b.tz); }
        if (this.boss) updBoss(this.boss, dt);
        updWrecks(dt); updCorpses(dt); legInstances(); updShadows(); updBars();
        if (back) updBackdrop(dt);
        updSmoke(dt);
      },
      dispose() {
        if (disposed) return; disposed = true;
        try { this.clear(true); } catch (err) { console.error(err); }
        for (const r of rocks) if (r.mesh.parent) r.mesh.parent.remove(r.mesh); rocks.length = 0;
        gEliteC = null; gPodC = null;
        for (const x of res) { try { x.dispose(); } catch (err) { /* already gone */ } } res.length = 0;
        for (const m of [legT, legS, shadows, bars]) if (m.dispose) m.dispose();
        if (envRT) envRT.dispose();
        if (root.parent) root.parent.remove(root);
        if (ctx.swarm === this) ctx.swarm = null; if (MSwarm.cur === this) MSwarm.cur = null;
      },
    };
    this.cur = swarm;
    return swarm;
  },
  stop() { const s = this.cur; this.cur = null; if (s) { try { s.dispose(); } catch (e) { console.error(e); } } },
};
window.MSwarm = MSwarm;
