/* Chapter 4 "THE BATTLE OF KATZIR" — the fall between universes (MULTI_SPEC.md section F). A self-contained interior.

   MTunnel.open(H, { onDone(result), rig? }) -> true   (false only if the scene could not be built: the caller then goes on)
     Replaces H.interior with the tunnel (H.state = 'interior'). Ido (white tee) falls through a tube of light; the player steers
     (WASD / arrows / mouse after a click / either touch stick), dodges what flies out of five universes, collects sparks; at each
     universe the matching Ido flies alongside, the camera swings round to a front shot for his one-liner, he tosses a token.
     ~78 s: intro 5 s, 5 universes x 14 s, golden outro 3.5 s; ends with Ido dissolving into gold under a white flash, then
     onDone({ sparks, hits, tokens: ['king', ...], time, total }) once. After onDone the tunnel keeps showing its last (white)
     frame and nothing more happens until the caller calls MTunnel.close().
   MTunnel.close()  disposes everything it made (scene, GPU resources, rigs, DOM, style); sets H.interior = null when it is still
     the tunnel's (H.state is left as it is: the caller decides); restores the camera fov. Safe to call twice. MTunnel.stop() = close().
   MTunnel.finish()  (test / skip) ends now: onDone with the current result.   MTunnel.skip(i)  (test) jump to universe i (0..4; 5 = outro).
   Read-only state: active, phase ('intro' | 'zone' | 'outro' | 'end' | 'off'), zone (-1 intro, 0..4, 5 outro), u (s in phase), t (s total),
     sparks, hits, tokens [ids], total (sparks offered), speed (m/s), px, py (Ido in the tube's cross-section, m). MTunnel.bot = true: autopilot. */
const MTunnel = {
  active: false, run: 0, H: null, o: null, phase: 'off', zone: -1, u: 0, t: 0, sparks: 0, hits: 0, tokens: [], total: 0, speed: 0, px: 0, py: 0, bot: false,
  TUNE: {
    R: 10, disc: 4.0, maxV: 7.5, accel: 9, mouse: 0.011, lead: 2.3, intro: 5, zone: 14, outro: 3.5,
    speeds: [34, 40, 46, 52, 58, 64, 118], hitR: 0.3, catchR: 1.45, magnet: 1.35, iframes: 1.1, Z0: 120, Z1: -430, bendL: 230,
  },
  // the universes: tube palette (sRGB: A base, B glow, C accent), pattern (0 space, 1 stadium, 2 fire, 3 sky), obstacles, decor
  ZONES: [
    { id: 'intro', A: '#1a0a46', B: '#7a3cff', C: '#4da3ff', P: 0, hemi: ['#b48cff', '#200a40'] },
    { id: 'king', A: '#06103a', B: '#2a5cff', C: '#ffd23f', P: 0, hemi: ['#8fb0ff', '#0a1030'], pose: 'float', pk: 0.7 },
    { id: 'striker', A: '#167a30', B: '#0a2a14', C: '#d8ffe0', P: 1, hemi: ['#d8ffe0', '#10401a'], pose: 'fallfree', pk: 0.45 },
    { id: 'captain', A: '#1c0640', B: '#8a3cff', C: '#ff5a6e', P: 0, hemi: ['#c69cff', '#280a40'], pose: 'fly', pk: 1 },
    { id: 'blaze', A: '#260400', B: '#d4480a', C: '#ffc46a', P: 2, hemi: ['#ffb070', '#401000'], pose: 'fly', pk: 0.55 },
    { id: 'astro', A: '#2f5f9c', B: '#9fc0e4', C: '#ffffff', P: 3, hemi: ['#ffffff', '#5070a0'], pose: 'float', pk: 1.1 },
    { id: 'gold', A: '#3a1c00', B: '#ff9418', C: '#ffe08a', P: 0, hemi: ['#ffe0a0', '#402000'] },
  ],
  KIND: {
    crystal: { r: 0.85, glow: '#c07bff', gs: 2.2, spin: 2 }, arrow: { r: 0.45, glow: '#ffd23f', gs: 1.0, spin: 0, vz: 16 },
    shield: { r: 1.0, glow: '#ffe27a', gs: 1.8, spin: 3 }, ball: { r: 0.72, glow: '#c8ffe4', gs: 1.6, spin: 7 },
    ring: { r: 1.7, glow: '#ff5a6e', gs: 0, spin: 0.8 }, fireball: { r: 0.9, glow: '#ff9a3c', gs: 3.6, spin: 2 },
    sat: { r: 1.2, glow: '#cfe6ff', gs: 1.5, spin: 1.1 }, wrench: { r: 0.85, glow: '#e8f4ff', gs: 1.1, spin: 6 },
    banner: { r: 1, spin: 0.4 }, flood: { r: 1, spin: 0 }, rock: { r: 1, spin: 1.2 }, token: { r: 0.4, spin: 3 },
  },
  ICON: { king: '👑', striker: '⚽', captain: '⚡', blaze: '🔥', astro: '🚀' },
  ACC: { ido: '#4da3ff', king: '#ffd23f', striker: '#5cf2a8', captain: '#ff5a6e', blaze: '#ff9a3c', astro: '#e8f4ff' },

  /* ======================================================================= open / close */
  open(H, o) {
    this.close();
    this.H = H; this.o = o || {}; this.active = true; this.run++;
    try { this.build(); }
    catch (e) { console.error(e); this.close(); return false; }
    return true;
  },
  close() {
    const H = this.H;
    this.run++;
    if (!this.active) return;
    this.active = false; this.phase = 'off';
    if (H) {
      if (H.interior && H.interior === this.interior) H.interior = null;
      H.timeScale = 1;
      if (H.camera && this.fov0) { H.camera.fov = this.fov0; H.camera.updateProjectionMatrix(); }
      if (H.extraScenes) { const i = H.extraScenes.indexOf(this.scene); if (i >= 0) H.extraScenes.splice(i, 1); }
    }
    if (window.HAudio) { try { if (HAudio.ambience) HAudio.ambience(0); } catch (e) {} }
    for (const r of this.rigs || []) { try { if (r.pivot && r.pivot.parent) r.pivot.parent.remove(r.pivot); if (r.given) { const g = r.rig.group, s0 = r.saved; if (g.parent === r.pivot) r.pivot.remove(g); g.position.copy(s0.pos); g.rotation.copy(s0.rot); g.scale.setScalar(s0.sc); if (s0.parent) s0.parent.add(g); g.visible = s0.vis; if (r.rig.shadow) r.rig.shadow.visible = s0.sh; } else if (r.rig) { r.rig.group.traverse(o => { if (o.isSkinnedMesh && o.skeleton && o.skeleton.boneTexture) o.skeleton.dispose(); }); if (r.rig.dispose) r.rig.dispose(); } } catch (e) { console.error(e); } }
    for (const d of this.own || []) { try { d.dispose(); } catch (e) {} }
    if (this.$ && this.$.root) this.$.root.remove();
    const st = document.getElementById('mt-style'); if (st) st.remove();
    this.rigs = []; this.own = []; this.$ = null; this.scene = null; this.interior = null; this.ido = null; this.vr = null;
    this.obs = []; this.sp = []; this.tok = null; this.ev = []; this.H = null; this.o = null;
  },
  stop() { this.close(); },
  finish() { if (this.active && !this._done) this.done(); },
  skip(i) {
    if (!this.active || this._done) return;
    this.obs.length = 0; this.sp.length = 0; this.tok = null; this.gate = null; this.endVariant(true); this.shot = 0; this.shotTo = 0; this.ctl = 1; this.cine(false);
    if (i >= 5) { this.swapZone(6); this.commitZone(); this.setZoneLook(6, 1); this.startOutro(); }
    else { this.swapZone(i + 1); this.commitZone(); this.swapZone(i + 2); this.setZoneLook(i + 1, 1); this.startZone(i); }
  },

  /* ======================================================================= build */
  build() {
    const H = this.H, T = H.T, K = this.TUNE, q = H.q || 'high'; this.T = T; this.q = q;
    const lo = q === 'low', hi = q === 'high';
    this.own = []; this.rigs = []; this.obs = []; this.sp = []; this.ev = []; this.tok = null; this.gate = null; this.vr = null;
    this.t = 0; this.u = 0; this.clock = 0; this.sparks = 0; this.hits = 0; this.tokens = []; this.total = 0; this.dist = 0;
    this.px = 0; this.py = -0.4; this.vx = 0; this.vy = 0; this.mvx = 0; this.mvy = 0; this.slow = 1; this.inv = 0; this.hurtK = 0; this.shake = 0; this.shot = 0; this.shotTo = 0; this.ctl = 1;
    this.panic = 1.4; this.combo = 0; this.comboT = 0; this.whooshT = 0; this.barkT = 0; this.decoT = 0; this.softT = 0; this.ended = false; this._done = false;
    this.speed = K.speeds[0]; this.spT = K.speeds[0]; this.white = 0; this.dom = 0; this.dissolve = 0; this.hitT = 0; this.flashT = 0; this.lookK = 1; this.result = null;
    const own = (x) => { this.own.push(x); return x; };
    const scene = this.scene = new T.Scene(); scene.background = new T.Color(0x000000);
    (H.extraScenes || (H.extraScenes = [])).push(scene);
    this.lin = (hex, k) => new T.Color(hex).convertSRGBToLinear().multiplyScalar(k === undefined ? 1 : k);
    this._lc = {}; this.lc = (hex) => this._lc[hex] || (this._lc[hex] = this.lin(hex)); // cached linear colours: never mutate

    // ---- lights: hemisphere tinted by the universe, a key from behind the camera, a face light for the front shots
    this.hemi = new T.HemisphereLight(0xffffff, 0x202020, 1.0); scene.add(this.hemi);
    this.key = new T.DirectionalLight(0xffffff, 1.3); this.key.position.set(2, 5, 9); scene.add(this.key);
    this.faceL = new T.DirectionalLight(0xffffff, 0); this.faceL.position.set(-1.5, 2, -8); scene.add(this.faceL);
    scene.add(new T.AmbientLight(0xffffff, 0.15));

    // ---- shared GLSL: the far end of the tube bends (JS bendX/bendY match)
    const BEND = 'uniform vec2 uBend; uniform float uBendL;\nvec3 bend(vec3 p){ float d = max(0.0, -p.z) / uBendL; p.xy += uBend * d * d; return p; }\n';
    const OUT = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
    this.U = { uBend: { value: new T.Vector2() }, uBendL: { value: K.bendL } };
    const shader = (o) => { const m = own(new T.ShaderMaterial(o)); m.userData.lin = true; return m; };
    const ADD = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };

    // ---- the tube
    {
      const NA = lo ? 40 : 64, Z0 = K.Z0, Z1 = K.Z1, NZ = lo ? 48 : 72, pos = [], uv = [], idx = [];
      for (let j = 0; j <= NZ; j++) {
        const f = j / NZ, z = Z0 + (Z1 - Z0) * (0.55 * f + 0.45 * f * f); // denser near the camera
        for (let i = 0; i <= NA; i++) { const a = i / NA * Math.PI * 2; pos.push(Math.cos(a) * K.R, Math.sin(a) * K.R, z); uv.push(i / NA, 0); }
      }
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      const g = own(new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      const zu = () => ({ value: new T.Color() });
      this.tubeU = Object.assign({ uW: { value: 0 }, uTime: { value: 0 }, uSpeed: { value: 40 }, uGz: { value: -1e5 }, uHit: { value: 0 }, uGate: { value: 0 },
        uA0: zu(), uB0: zu(), uC0: zu(), uA1: zu(), uB1: zu(), uC1: zu(), uP0: { value: 0 }, uP1: { value: 0 } }, this.U);
      const mat = shader({ uniforms: this.tubeU, side: T.DoubleSide, depthWrite: false,
        vertexShader: BEND + `varying vec2 vUv; varying float vZ; varying float vY;
          void main(){ vUv = uv; vZ = position.z; vY = position.y / ${K.R.toFixed(1)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(bend(position), 1.0); }`,
        fragmentShader: `uniform float uW, uTime, uSpeed, uGz, uHit, uGate, uP0, uP1; uniform vec3 uA0, uB0, uC0, uA1, uB1, uC1;
          varying vec2 vUv; varying float vZ; varying float vY;
          float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
          float vn(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            float a = h21(vec2(mod(i.x, per), i.y)), b = h21(vec2(mod(i.x + 1.0, per), i.y)), c = h21(vec2(mod(i.x, per), i.y + 1.0)), d = h21(vec2(mod(i.x + 1.0, per), i.y + 1.0));
            return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
          vec3 zone(float P, vec3 A, vec3 B, vec3 C, float u, float w, float yy){
            float sp = clamp(40.0 / uSpeed, 0.3, 1.4);
            float neb = vn(vec2(u * 6.0, w * 0.006), 6.0) * 0.6 + vn(vec2(u * 14.0, w * 0.014 + 3.0), 14.0) * 0.4;
            float st = pow(vn(vec2(u * 72.0, w * 0.02 * sp), 72.0), 6.0), st2 = pow(vn(vec2(u * 150.0, w * 0.04 * sp + 9.0), 150.0), 10.0);
            vec3 col;
            if (P < 0.5) {
              col = mix(A, B, smoothstep(0.35, 0.95, neb)) * (0.3 + 0.55 * neb);
              col += C * st * 1.5 + mix(B, vec3(1.0), 0.5) * st2 * 2.6;
              vec2 sc = vec2(u * 96.0, w * 0.05); vec2 ci = floor(sc); float hs = h21(vec2(mod(ci.x, 96.0), ci.y));
              col += vec3(1.0) * step(0.93, hs) * pow(max(0.0, 1.0 - length(fract(sc) - 0.5) * 2.4), 3.0) * 2.0;
            } else if (P < 1.5) {
              float grass = 1.0 - smoothstep(-0.55, -0.3, yy), band = step(0.5, fract(w * 0.035));
              vec3 g = A * (0.75 + 0.45 * band) * (0.8 + 0.3 * vn(vec2(u * 40.0, w * 0.1), 40.0));
              float crowd = smoothstep(-0.5, -0.25, yy) * (1.0 - smoothstep(0.15, 0.4, yy));
              float dots = vn(vec2(u * 260.0, w * 0.6), 260.0);
              vec3 cr = mix(vec3(0.05, 0.06, 0.1), vec3(0.35, 0.4, 0.55), dots) + vec3(3.0) * pow(h21(floor(vec2(u * 260.0, w * 0.6 + floor(uTime * 8.0)))), 60.0);
              vec3 sky = B * 0.15 + vec3(0.01, 0.015, 0.035);
              float lights = smoothstep(0.55, 0.75, yy) * pow(max(0.0, sin(w * 0.06) * sin(u * 37.699)), 8.0);
              col = mix(sky, cr * 0.6, crowd); col = mix(col, g, grass); col += vec3(3.0, 3.0, 2.7) * lights + C * st * 0.6;
            } else if (P < 2.5) {
              float f1 = vn(vec2(u * 10.0, w * 0.02 - uTime * 0.7), 10.0), f2 = vn(vec2(u * 26.0, w * 0.05 - uTime * 1.6), 26.0), fire = f1 * 0.6 + f2 * 0.4;
              col = mix(A, B, smoothstep(0.3, 0.85, fire)) * (0.45 + 0.5 * fire) + C * pow(fire, 4.0) * 3.0 + C * st * 1.0;
            } else {
              float cl = vn(vec2(u * 5.0, w * 0.007), 5.0) * 0.55 + vn(vec2(u * 12.0, w * 0.018 + 5.0), 12.0) * 0.3 + vn(vec2(u * 30.0, w * 0.045 + 1.0), 30.0) * 0.15;
              col = mix(A, B, smoothstep(0.42, 0.72, cl)) * (0.6 + 0.25 * cl) + C * st * 0.6;
            }
            return col;
          }
          void main(){
            float u = vUv.x, w = vZ - uW, m = clamp((uGz - vZ) / 24.0 + 0.5, 0.0, 1.0);
            vec3 c0 = vec3(0.0), c1 = vec3(0.0);
            if (m < 0.999) c0 = zone(uP0, uA0, uB0, uC0, u, w, vY);
            if (m > 0.001) c1 = zone(uP1, uA1, uB1, uC1, u, w, vY);
            vec3 col = mix(c0, c1, m), B = mix(uB0, uB1, m), A = mix(uA0, uA1, m), C = mix(uC0, uC1, m);
            col += (B * 2.0 + C) * exp(-abs(vZ - uGz) * 0.12) * step(-9e4, uGz);
            float far = smoothstep(200.0, 425.0, -vZ); col = mix(col, B * 1.6 + C * 0.4, far * far);
            float back = smoothstep(12.0, 80.0, vZ); col = mix(col, A * 0.8 + B * 0.35, back);
            col += vec3(1.0, 0.2, 0.15) * uHit * 0.5 + vec3(1.0) * uGate;
            gl_FragColor = vec4(col, 1.0);` + OUT + '}',
      });
      const tube = this.tube = new T.Mesh(g, mat); tube.frustumCulled = false; tube.renderOrder = -10; scene.add(tube);
      // the ends: a far cap (the light at the end, bent with the tube) and a back cap (seen in the front shots)
      this.capU = Object.assign({ uCf: { value: new T.Color() }, uCb: { value: new T.Color() } }, this.U);
      const cg = own(new T.CircleGeometry(K.R * 1.02, 40));
      const capMat = (far) => shader({ uniforms: this.capU, side: T.DoubleSide, depthWrite: false,
        vertexShader: BEND + 'varying vec2 vP; void main(){ vP = position.xy / ' + K.R.toFixed(1) + '; vec3 p = position; p.z = ' + (far ? K.Z1.toFixed(1) : K.Z0.toFixed(1)) + '; gl_Position = projectionMatrix * modelViewMatrix * vec4(bend(p), 1.0); }',
        fragmentShader: 'uniform vec3 uCf, uCb; varying vec2 vP; void main(){ float r = length(vP); vec3 c = ' + (far ? 'uCf * (1.0 + 1.6 * exp(-r * r * 6.0))' : 'uCb') + '; gl_FragColor = vec4(c, 1.0);' + OUT + '}' });
      for (const far of [true, false]) { const m = new T.Mesh(cg, capMat(far)); m.frustumCulled = false; m.renderOrder = -11; scene.add(m); }
    }

    // ---- speed streaks: GPU-animated quads facing the axis
    {
      const N = lo ? 110 : hi ? 240 : 170, pos = [], seed = [], cor = [], idx = [];
      for (let i = 0; i < N; i++) {
        const a = Math.random() * Math.PI * 2, r = 4.2 + Math.random() * 5.4, p = Math.random(), w = Math.random();
        for (let c = 0; c < 4; c++) { pos.push(0, 0, 0); seed.push(a, r, p, w); cor.push(c === 0 || c === 3 ? -1 : 1, c < 2 ? 0 : 1); }
        const b = i * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
      const g = own(new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aSeed', new T.Float32BufferAttribute(seed, 4)); g.setAttribute('aCor', new T.Float32BufferAttribute(cor, 2)); g.setIndex(idx);
      this.strU = Object.assign({ uW: { value: 0 }, uSpeed: { value: 40 }, uC2: { value: new T.Color() }, uC3: { value: new T.Color() }, uK: { value: 1 } }, this.U);
      const mat = shader(Object.assign({ uniforms: this.strU, side: T.DoubleSide,
        vertexShader: BEND + `uniform float uW, uSpeed; attribute vec4 aSeed; attribute vec2 aCor; varying float vA; varying vec2 vC; varying float vK;
          void main(){
            float L = 360.0, s = fract(aSeed.z + uW / L * (0.75 + 0.5 * aSeed.w));
            float z = -L + s * (L + 14.0), len = (3.0 + uSpeed * 0.16) * (0.5 + aSeed.w);
            vec2 dir = vec2(cos(aSeed.x), sin(aSeed.x)), tg = vec2(-dir.y, dir.x);
            vec3 p = vec3(dir * aSeed.y + tg * aCor.x * (0.03 + 0.045 * aSeed.w), z - aCor.y * len);
            vA = smoothstep(0.0, 0.25, s) * (1.0 - smoothstep(0.9, 1.0, s)); vC = aCor; vK = aSeed.w;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(bend(p), 1.0); }`,
        fragmentShader: `uniform vec3 uC2, uC3; uniform float uK; varying float vA; varying vec2 vC; varying float vK;
          void main(){ vec3 c = mix(uC2, uC3, step(0.62, vK)) * (0.45 + 1.1 * vK) * uK; float a = vA * (1.0 - abs(vC.x)) * (1.0 - vC.y * 0.85);
            gl_FragColor = vec4(c * a, 1.0);` + OUT + '}' }, ADD));
      const m = this.streaks = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
    }

    // ---- points: an additive pool (glows, sparks, particles) and a soft one (clouds, smoke)
    const mkPts = (N, add) => {
      const g = own(new T.BufferGeometry()), P = { N, n: 0, pos: new Float32Array(N * 3), col: new Float32Array(N * 4), size: new Float32Array(N), shape: new Float32Array(N), g };
      for (const [k, a, s] of [['position', P.pos, 3], ['aCol', P.col, 4], ['aSize', P.size, 1], ['aShape', P.shape, 1]]) { const at = new T.BufferAttribute(a, s); at.setUsage(T.DynamicDrawUsage); g.setAttribute(k, at); }
      g.setDrawRange(0, 0);
      const mat = shader(Object.assign({ uniforms: Object.assign({ uScale: { value: 400 } }, this.U),
        vertexShader: BEND + `uniform float uScale; attribute vec4 aCol; attribute float aSize; attribute float aShape; varying vec4 vCol; varying float vS;
          void main(){ vec4 mv = modelViewMatrix * vec4(bend(position), 1.0); gl_Position = projectionMatrix * mv;
            gl_PointSize = clamp(aSize * uScale / max(0.2, -mv.z), 0.0, 320.0); vCol = aCol; vS = aShape; }`,
        fragmentShader: `varying vec4 vCol; varying float vS;
          void main(){ vec2 c = gl_PointCoord * 2.0 - 1.0; float r2 = dot(c, c), a;
            if (vS < 0.5) a = exp(-r2 * 4.0);
            else if (vS < 1.5) a = exp(-r2 * 14.0) * 1.6 + 0.7 * exp(-abs(c.x) * 18.0) * exp(-c.y * c.y * 2.5) + 0.7 * exp(-abs(c.y) * 18.0) * exp(-c.x * c.x * 2.5);
            else a = smoothstep(1.0, 0.25, sqrt(r2)) * 0.9;
            a *= vCol.a; if (a < 0.003) discard;` + (add ? 'gl_FragColor = vec4(vCol.rgb * a, 1.0);' : 'gl_FragColor = vec4(vCol.rgb * a, a);') + OUT + '}' },
      add ? ADD : { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }));
      const m = new T.Points(g, mat); m.frustumCulled = false; m.renderOrder = add ? 8 : 4; scene.add(m); P.mat = mat;
      P.push = (x, y, z, r, gg, b, a, s, sh) => { if (P.n >= N) return; const i = P.n++; P.pos[i * 3] = x; P.pos[i * 3 + 1] = y; P.pos[i * 3 + 2] = z; P.col[i * 4] = r; P.col[i * 4 + 1] = gg; P.col[i * 4 + 2] = b; P.col[i * 4 + 3] = a; P.size[i] = s; P.shape[i] = sh; };
      P.flush = () => { g.setDrawRange(0, P.n); for (const k of ['position', 'aCol', 'aSize', 'aShape']) g.attributes[k].needsUpdate = true; P.n = 0; };
      return P;
    };
    this.pts = mkPts(lo ? 500 : 900, true); this.soft = mkPts(lo ? 70 : 140, false);
    // particle simulation pool (struct of arrays)
    const PN = lo ? 320 : 600; this.PN = PN; this.pa = { x: new Float32Array(PN), y: new Float32Array(PN), z: new Float32Array(PN), vx: new Float32Array(PN), vy: new Float32Array(PN), vz: new Float32Array(PN),
      life: new Float32Array(PN), max: new Float32Array(PN), r: new Float32Array(PN), g: new Float32Array(PN), b: new Float32Array(PN), s: new Float32Array(PN), sh: new Float32Array(PN), w: new Uint8Array(PN), soft: new Uint8Array(PN), i: 0 };

    // ---- instanced kinds (lit standard + HDR basic, both vertex coloured; instanceColor tints)
    this.mLit = own(new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, metalness: 0.35, roughness: 0.45 })); this.mLit.userData.lin = true;
    this.mGlow = own(new T.MeshBasicMaterial({ vertexColors: true })); this.mGlow.userData.lin = true;
    this.buildKinds(own);

    // ---- the gate ring (lightning rim + a swirling membrane)
    {
      const g1 = own(new T.TorusGeometry(K.R * 0.95, 0.45, 8, lo ? 64 : 96)), g2 = own(new T.CircleGeometry(K.R * 0.95, 48));
      this.gateU = { uT: { value: 0 }, uC: { value: new T.Color() }, uK: { value: 0 } };
      const m1 = shader(Object.assign({ uniforms: this.gateU, side: T.DoubleSide,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uT, uK; uniform vec3 uC; varying vec2 vUv;
          float h(float x){ return fract(sin(x * 91.7) * 43758.5); }
          float n(float x){ float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.0), f * f * (3.0 - 2.0 * f)); }
          void main(){ float x = vUv.x * 60.0, b = n(x + uT * 9.0) * 0.6 + n(x * 2.7 - uT * 13.0) * 0.4;
            float arc = pow(max(0.0, 1.0 - abs(vUv.y - 0.5 - (b - 0.5) * 0.5) * 3.0), 3.0);
            gl_FragColor = vec4((uC * 3.0 + vec3(2.0)) * arc * uK, 1.0);` + OUT + '}' }, ADD));
      const m2 = shader(Object.assign({ uniforms: this.gateU, side: T.DoubleSide,
        vertexShader: 'varying vec2 vP; void main(){ vP = position.xy / ' + (K.R * 0.95).toFixed(2) + '; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uT, uK; uniform vec3 uC; varying vec2 vP;
          void main(){ float r = length(vP), a = atan(vP.y, vP.x), sw = sin(a * 6.0 + r * 14.0 - uT * 6.0) * 0.5 + 0.5;
            float k = smoothstep(0.2, 1.0, r) * (0.35 + 0.65 * sw) * 0.22 + smoothstep(0.85, 1.0, r) * 0.5;
            gl_FragColor = vec4(uC * k * uK * 1.5, 1.0);` + OUT + '}' }, ADD));
      const gr = this.gateG = new T.Group(); gr.add(new T.Mesh(g1, m1)); gr.add(new T.Mesh(g2, m2)); gr.visible = false;
      gr.children.forEach(c => { c.frustumCulled = false; c.renderOrder = 6; }); scene.add(gr);
      // the token's catch marker (a pulsing ring where the token will cross)
      const g3 = own(new T.TorusGeometry(1.0, 0.05, 6, 40)); this.markM = own(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false })); this.markM.userData.lin = true;
      this.mark = new T.Mesh(g3, this.markM); this.mark.visible = false; this.mark.renderOrder = 7; scene.add(this.mark);
    }

    // ---- rigs: Ido + the five other Idos (hidden until their universe)
    this.ido = this.makeRig('ido', this.o.rig);
    this.vrigs = {};
    for (const z of this.ZONES) if (z.pose) { const r = this.makeRig(z.id); r.pivot.visible = false; this.vrigs[z.id] = r; }

    // ---- HUD, interior, first palette
    this.ui();
    this.swapZone(0); this.commitZone(); this.swapZone(1); this.setZoneLook(0, 1);
    this.fov0 = H.camera ? H.camera.fov : 0;
    this.interior = H.interior = { scene, pointerLock: true, exposure: 1, grade: 0, bloomTh: 1.5, touchButtons: () => [],
      update: dt => this.update(dt), camera: (dt, cam, m) => this.camera(dt, cam, m) };
    H.state = 'interior'; H.timeScale = 1;
    if (window.HAudio) { try { if (HAudio.ambience) HAudio.ambience(0.6, { rain: 0, wind: 1, birds: 0 }); } catch (e) {} }
    this.startIntro();
    this.update(0); if (H.camera) this.camera(0, H.camera, null);
    try { if (H.renderer && H.renderer.compile) H.renderer.compile(scene, H.camera); } catch (e) { /* the first frame compiles */ }
  },

  // geometry for every instanced kind: merged primitives with (linear, HDR for glow) vertex colours
  buildKinds(own) {
    const T = this.T, lin = this.lin, lo = this.q === 'low';
    const M = (x, y, z, rx, ry, rz, s) => new T.Matrix4().compose(new T.Vector3(x || 0, y || 0, z || 0), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(1, 1, 1).multiplyScalar(s || 1));
    const part = (g, hex, k, m4, faceVar) => {
      if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; }
      if (m4) g.applyMatrix4(m4);
      const n = g.attributes.position.count, c = new Float32Array(n * 3), base = Array.isArray(hex) ? hex.map(h => lin(h, k)) : [lin(hex, k)];
      for (let i = 0; i < n; i += 3) { const f = i / 3, col = base[typeof faceVar === 'function' ? faceVar(f) : 0], v = faceVar === true ? 0.65 + 0.35 * Math.random() : 1; for (let j = 0; j < 3; j++) { c[(i + j) * 3] = col.r * v; c[(i + j) * 3 + 1] = col.g * v; c[(i + j) * 3 + 2] = col.b * v; } }
      g.setAttribute('color', new T.BufferAttribute(c, 3)); return g;
    };
    const merge = (parts) => {
      let n = 0; for (const p of parts) n += p.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
      for (const p of parts) { pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); col.set(p.attributes.color.array, o * 3); o += p.attributes.position.count; p.dispose(); }
      const g = own(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeBoundingSphere(); return g;
    };
    const P2 = Math.PI / 2, s = lo ? 1 : 2;
    const G = {
      crystal: [merge([part(new T.OctahedronGeometry(0.72, 0), '#b87bff', 2.2, new T.Matrix4().makeScale(0.75, 1.5, 0.75), true)]), true],
      arrow: [merge([part(new T.CylinderGeometry(0.06, 0.06, 2.0, 5), '#ffcf4a', 2.6, M(0, 0, 0, P2)), part(new T.ConeGeometry(0.16, 0.45, 6), '#ffffff', 5, M(0, 0, 1.18, P2)),
        part(new T.BoxGeometry(0.02, 0.22, 0.4), '#ff4a5a', 2, M(0, 0, -0.85)), part(new T.BoxGeometry(0.22, 0.02, 0.4), '#ff4a5a', 2, M(0, 0, -0.85))]), true],
      shield: [merge([part(new T.CylinderGeometry(0.86, 0.86, 0.12, 10 * s), '#34508f', 1, M(0, 0, 0, P2)), part(new T.TorusGeometry(0.86, 0.075, 4, 10 * s), '#ffd23f', 1, M(0, 0, 0)),
        part(new T.BoxGeometry(0.16, 1.1, 0.04), '#c8202a', 1, M(0, 0, 0.07)), part(new T.BoxGeometry(1.1, 0.16, 0.04), '#c8202a', 1, M(0, 0, 0.07)), part(new T.SphereGeometry(0.17, 8, 6), '#ffd23f', 1, M(0, 0, 0.1))]), false],
      ball: [merge([part(new T.IcosahedronGeometry(0.6, 1), ['#f4f4f4', '#141414'], 1, null, (f) => (f % 4 === 0 ? 1 : 0))]), false],
      ring: [merge([part(new T.TorusGeometry(1.7, 0.13, 6, 16 * s), '#ff3a5e', 2.6), part(new T.TorusGeometry(1.7, 0.045, 4, 16 * s), '#ffe0e8', 4.5, M(0, 0, 0.06))]), true],
      fireball: [merge([part(new T.IcosahedronGeometry(0.75, 1), ['#ff8a22', '#ffe04f', '#fff6d0'], 4.2, null, () => (Math.random() < 0.5 ? 0 : Math.random() < 0.7 ? 1 : 2))]), true],
      sat: [merge([part(new T.BoxGeometry(0.7, 0.7, 0.9), '#d4a440', 1), part(new T.BoxGeometry(1.7, 0.04, 0.7), '#1a3f9a', 1, M(1.2, 0, 0)), part(new T.BoxGeometry(1.7, 0.04, 0.7), '#1a3f9a', 1, M(-1.2, 0, 0)),
        part(new T.ConeGeometry(0.32, 0.3, 8, 1, true), '#e8e8e8', 1, M(0, 0.5, 0)), part(new T.CylinderGeometry(0.02, 0.02, 0.5, 4), '#cccccc', 1, M(0, 0.6, 0))]), false],
      wrench: [merge([part(new T.BoxGeometry(0.16, 1.3, 0.08), '#b8c2cc', 1), part(new T.TorusGeometry(0.22, 0.08, 4, 8, Math.PI * 1.5), '#b8c2cc', 1, M(0, 0.78, 0, 0, 0, -Math.PI * 0.25)),
        part(new T.TorusGeometry(0.16, 0.07, 4, 8, Math.PI * 1.4), '#b8c2cc', 1, M(0, -0.74, 0, 0, 0, Math.PI * 0.8))]), false],
      banner: [merge([part(new T.CylinderGeometry(0.05, 0.05, 3.2, 5), '#5a4a30', 1, M(0, 0.4, 0)), part(new T.BoxGeometry(1.1, 2.0, 0.04), ['#2a3ea8', '#b81c2a'], 1, M(0.58, 0.6, 0), (f) => (f < 8 ? 0 : 1)),
        part(new T.BoxGeometry(1.2, 0.08, 0.06), '#ffd23f', 1, M(0.58, 1.62, 0)), part(new T.SphereGeometry(0.1, 6, 4), '#ffd23f', 1, M(0, 2.05, 0))]), false],
      flood: [merge([part(new T.BoxGeometry(2.0, 1.2, 0.2), '#fffbe8', 3.2, M(0, 0, 0), true), part(new T.BoxGeometry(2.2, 0.1, 0.25), '#606870', 0.3, M(0, -0.65, 0))]), true],
      rock: [merge([part(new T.DodecahedronGeometry(0.9, 0), ['#2a1a14', '#ff5a12'], 1, null, (f) => (f % 5 === 0 ? 1 : 0))]), false],
      token: [merge([part(new T.OctahedronGeometry(0.36, 0), '#ffffff', 3, null, true), part(new T.TorusGeometry(0.42, 0.04, 4, 20), '#ffffff', 4)]), true],
    };
    const caps = { crystal: 30, arrow: 44, shield: 22, ball: 30, ring: 14, fireball: 22, sat: 16, wrench: 20, banner: 18, flood: 14, rock: 24, token: 2 };
    this.kinds = {}; const white = new T.Color(1, 1, 1);
    for (const k in G) {
      const im = new T.InstancedMesh(G[k][0], G[k][1] ? this.mGlow : this.mLit, caps[k]);
      im.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < caps[k]; i++) im.setColorAt(i, white);
      im.count = 0; im.frustumCulled = false; im.renderOrder = G[k][1] ? 3 : 2; this.scene.add(im);
      this.kinds[k] = { im, cap: caps[k], n: 0 };
    }
    this._m = new T.Matrix4(); this._q = new T.Quaternion(); this._e = new T.Euler(); this._p = new T.Vector3(); this._s = new T.Vector3(); this._c = new T.Color(); this._c2 = new T.Color();
  },

  // a rig on a pivot at its chest (the pivot is what we move/rotate); kinds fall back to the chapter-3 Ido
  makeRig(kind, given) {
    const T = this.T, pivot = new T.Group(); let rig = given || null;
    if (!rig && window.HModels && HModels.person) {
      const tries = kind === 'ido' ? [['ido', { outfit: 'white' }], ['ido', {}], ['hero', {}]] : [[kind, {}], ['ido', { outfit: 'white' }], ['ido', {}]];
      for (const [k, op] of tries) { try { rig = HModels.person(k, op); if (rig) break; } catch (e) { rig = null; } }
    }
    const r = { kind, pivot, rig, h: 1.8 };
    if (rig) {
      if (given) r.saved = { parent: rig.group.parent, pos: rig.group.position.clone(), rot: rig.group.rotation.clone(), sc: rig.group.scale.x, vis: rig.group.visible, sh: !!(rig.shadow && rig.shadow.visible) }; // a caller's rig is handed back as it came
      if (rig.shadow) rig.shadow.visible = false;
      r.h = rig.height || 1.8; rig.group.position.y = -r.h * 0.64; pivot.add(rig.group);
    }
    pivot.rotation.order = 'YXZ'; this.scene.add(pivot);
    if (given) r.given = true; this.rigs.push(r);
    return r;
  },
  pose(r, name, k) {
    const rig = r.rig; if (!rig || !rig.setPose) return;
    const P = (window.HModels && HModels.POSES) || [];
    if (P.length && P.indexOf(name) < 0) name = name === 'fallfree' || name === 'fly' || name === 'float' ? (P.indexOf('fall') >= 0 ? 'fall' : 'idle') : 'idle';
    try { rig.setPose(name, this.clock, k); } catch (e) { /* unknown pose on an old rig */ }
  },

  /* ======================================================================= the timeline */
  at(t, fn) { this.ev.push([t, fn]); this.ev.sort((a, b) => a[0] - b[0]); },
  startIntro() {
    this.phase = 'intro'; this.zone = -1; this.u = 0; this.ev = [];
    this.at(0.25, () => this.say('ido', 'mt_aah', 1.6));
    this.at(0.9, () => this.help(true));
    this.at(2.1, () => this.say('ido', 'mt_alive', 2.4));
    this.at(7.5, () => this.help(false));
    for (const a of [1.2, 2.2, 3.3]) this.at(a - 0.9, () => this.sparkLine(0.9));
    for (const a of [2.7, 3.5, 4.3]) this.at(a - this.TUNE.lead, () => this.spawn('crystal', 'aim', 0));
    this.at(this.TUNE.intro - 2, () => this.openGate(1));
  },
  startZone(i) {
    const K = this.TUNE, Z = this.ZONES[i + 1], c = Z.id[0];
    this.phase = 'zone'; this.zone = i; this.u = 0; this.ev = []; this.spT = K.speeds[i + 1];
    this.zoneCard(i);
    this.sfx('portalOpen', { vol: 0.5 }, 'riser');
    if (window.HAudio && HAudio.musicIntensity) { try { HAudio.musicIntensity(Math.min(3, 1 + i * 0.5)); } catch (e) {} }
    // obstacles by arrival time, a little denser each universe
    const gap = 1.02 - i * 0.07; let n = 0;
    for (let a = 1.2; a <= 5.45; a += gap * (0.85 + Math.random() * 0.3), n++) { const pat = this.pattern(Z.id, n); this.at(a - K.lead, () => this.spawn(pat[0], pat[1], i + 1)); }
    for (let a = 0.8; a <= 5.0; a += 1.35) this.at(Math.max(0, a - 0.9), () => this.sparkLine(0.9));
    // the set piece: the other Ido
    this.at(5.2, () => this.variantIn(Z.id));
    this.at(5.9, () => { this.shotTo = 1; this.cine(true); });
    this.at(6.35, () => this.say(Z.id, 'mt_' + c + '1', 2.45));
    this.at(8.75, () => this.say('ido', 'mt_' + c + '2', 1.35));
    this.at(9.9, () => { this.shotTo = 0; this.cine(false); });
    this.at(10.05, () => { this.say(Z.id, 'mt_' + c + '3', 1.7); this.vrTo('toss'); });
    this.at(11.1, () => this.sparkLine(0.9, true));
    this.at(11.7, () => this.vrTo('exit'));
    this.at(K.zone - 2, () => this.openGate(i + 2));
  },
  startOutro() {
    this.phase = 'outro'; this.zone = 5; this.u = 0; this.ev = []; this.spT = this.TUNE.speeds[6];
    if (window.HAudio && HAudio.musicIntensity) { try { HAudio.musicIntensity(3); } catch (e) {} }
    this.at(0.2, () => this.say('ido', 'mt_gold', 1.8));
    this.at(1.0, () => { this.dissolve = 0.001; this.sfx('portalClose', { vol: 0.8 }, 'riser'); });
    this.at(2.05, () => this.say('ido', 'mt_bye', 1.4));
    this.at(this.TUNE.outro, () => this.done());
  },
  pattern(id, n) {
    const r = Math.random();
    if (id === 'king') return n % 3 === 1 ? ['shield', r < 0.5 ? 'pair' : 'aim'] : ['arrow', 'volley'];
    if (id === 'striker') return ['ball', r < 0.4 ? 'curve' : r < 0.7 ? 'aim' : 'pair'];
    if (id === 'captain') return n % 2 ? ['ring', 'ring'] : ['crystal', r < 0.5 ? 'aim' : 'pair'];
    if (id === 'blaze') return ['fireball', r < 0.45 ? 'aim' : r < 0.75 ? 'pair' : 'scatter'];
    return [r < 0.55 ? 'sat' : 'wrench', r < 0.5 ? 'aim' : 'scatter'];
  },
  openGate(zi) { this.gate = { z: -this.speed * 2, zi }; this.gateG.visible = true; this.sfx('riftWhoosh', { vol: 0.35, pitch: 0.7 }, 'whoosh'); },
  // the palette of the next universe shows beyond the gate (uGz); after the crossing it becomes the current one
  swapZone(zi) {
    const Z = this.ZONES[Math.min(6, zi)], U = this.tubeU, lin = this.lin;
    U.uA1.value.copy(lin(Z.A)); U.uB1.value.copy(lin(Z.B)); U.uC1.value.copy(lin(Z.C)); U.uP1.value = Z.P; this.nextZ = Math.min(6, zi);
  },
  commitZone() { const U = this.tubeU; U.uA0.value.copy(U.uA1.value); U.uB0.value.copy(U.uB1.value); U.uC0.value.copy(U.uC1.value); U.uP0.value = U.uP1.value; U.uGz.value = -1e5; this.curZ = this.nextZ; },
  setZoneLook(zi, k) {
    const Z = this.ZONES[zi], c = this._c2, w = this.lc('#ffffff'), lc = this.lc;
    this.hemi.color.lerp(c.copy(lc(Z.hemi[0])), k); this.hemi.groundColor.lerp(c.copy(lc(Z.hemi[1])), k);
    this.key.color.lerp(c.copy(lc(Z.hemi[0])).lerp(w, 0.6), k);
    this.strU.uC2.value.lerp(c.copy(lc(Z.B)).lerp(w, 0.3), k); this.strU.uC3.value.lerp(c.copy(lc(Z.C)), k);
  },

  /* ======================================================================= frame */
  update(dt) {
    if (!this.active) return;
    const K = this.TUNE;
    this.clock += dt;
    if (this.ended) { this.visuals(dt); this.hud(dt); return; }
    this.t += dt; this.u += dt;
    while (this.ev.length && this.ev[0][0] <= this.u) { const e = this.ev.shift(); try { e[1](); } catch (err) { console.error(err); } if (!this.active || this.ended) return; }
    // speed: accelerating per universe, a dip after a hit
    this.slow = Math.min(1, this.slow + dt * 0.9);
    this.speed += (this.spT * this.slow - this.speed) * Math.min(1, dt * (this.slow < 1 ? 8 : 1.4));
    const v = this.speed; this.dist += v * dt;
    // the gate ring
    const g = this.gate;
    if (g) {
      g.z += v * dt; this.tubeU.uGz.value = g.z;
      if (g.z >= 0 && !g.crossed) {
        g.crossed = true; this.inv = Math.max(this.inv, 0.4);
        this.flashT = 1; this.sfx('riftWhoosh', { vol: 0.8 }, 'whoosh'); this.burst(this.px, this.py, -2, 26, this.ZONES[g.zi].C, 9, 0.7);
        if (this.H.doFlash) { const c = this.lc(this.ZONES[g.zi].B); this.H.doFlash(Math.min(1, c.r + 0.4), Math.min(1, c.g + 0.4), Math.min(1, c.b + 0.4), 0.45); }
        this.lookK = 0;
        if (g.zi <= 5) this.startZone(g.zi - 1); else this.startOutro();
        if (!this.active) return;
      }
      if (g.z > 40) { this.commitZone(); this.gate = null; this.gateG.visible = false; this.swapZone(this.nextZ + 1); }
    }
    if (this.lookK < 1) { this.lookK = Math.min(1, this.lookK + dt * 1.6); this.setZoneLook(this.zone + 1, Math.min(1, dt * 3)); }
    this.steer(dt);
    this.obstacles(dt);
    this.sparkStep(dt);
    this.tokenStep(dt);
    this.variantStep(dt);
    this.idoStep(dt);
    this.decor(dt);
    this.visuals(dt);
    this.hud(dt);
  },

  steer(dt) {
    const H = this.H, K = this.TUNE;
    this.shot += (this.shotTo - this.shot) * Math.min(1, dt * 3.2); if (Math.abs(this.shot - this.shotTo) < 0.002) this.shot = this.shotTo;
    const ctl = this.ctl = this.dissolve > 0 ? 0 : 1 - Math.min(1, this.shot * 3);
    let ix = 0, iy = 0;
    if (this.bot) { const b = this.botSteer(); ix = b.x; iy = b.y; }
    else {
      const mv = H.moveInput ? H.moveInput() : { x: 0, y: 0, mag: 0 }; ix = mv.x; iy = -mv.y;
      if (!mv.mag && typeof Input !== 'undefined' && Input.touchMode && Input.stickVec) { const s = Input.stickVec('aim'); if (s && s.mag) { ix = s.x; iy = -s.y; } }
    }
    const tx = ix * K.maxV * ctl, ty = iy * K.maxV * ctl, a = Math.min(1, dt * K.accel);
    this.vx += (tx - this.vx) * a; this.vy += (ty - this.vy) * a;
    let mx = 0, my = 0; const m = H.mouse;
    if (m && (m.dx || m.dy) && ctl > 0.5 && !this.bot) { mx = m.dx * K.mouse; my = -m.dy * K.mouse; }
    if (dt > 0) { const k = Math.min(1, dt * 10); this.mvx += (mx / dt - this.mvx) * k; this.mvy += (my / dt - this.mvy) * k; }
    this.px += this.vx * dt + mx; this.py += this.vy * dt + my;
    if (ctl < 1) { const k = Math.min(1, dt * 1.2) * (1 - ctl); this.px -= this.px * k * 0.5; this.py += (-0.3 - this.py) * k * 0.5; }
    const r = Math.hypot(this.px, this.py);
    if (r > K.disc) { const s = K.disc / r; this.px *= s; this.py *= s; const nx = this.px / K.disc, ny = this.py / K.disc, out = this.vx * nx + this.vy * ny; if (out > 0) { this.vx -= out * nx; this.vy -= out * ny; } }
  },
  // the autopilot (tests, attract): the token, else sparks ahead; away from obstacles on a collision course
  botSteer() {
    let gx = this.px, gy = this.py, best = 1e9;
    if (this.tok && (this.tok.st === 'arc' || this.tok.st === 'come')) { gx = this.tok.tx; gy = this.tok.ty; best = 0; }
    else for (const s of this.sp) { if (s.got || s.z > -1 || s.z < -45) continue; const d = -s.z + Math.hypot(s.x - this.px, s.y - this.py) * 3; if (d < best) { best = d; gx = s.x; gy = s.y; } }
    let ax = gx - this.px, ay = gy - this.py;
    for (const o of this.obs) {
      if (o.deco || o.z > 0.5 || o.z < -this.speed * 0.8) continue;
      const dx = this.px - o.x, dy = this.py - o.y, d = Math.hypot(dx, dy);
      if (o.ring) { const e = d - 1.7; if (Math.abs(e) < 1.1) { const s = e > 0 ? 1 : -1; ax += dx / (d || 1) * s * 6; ay += dy / (d || 1) * s * 6; } continue; }
      const R = o.r + 1.3; if (d < R) { const k = (R - d) / R * 8; ax += (d > 0.01 ? dx / d : 1) * k; ay += (d > 0.01 ? dy / d : 0) * k; }
    }
    const l = Math.hypot(ax, ay); return l > 0.25 ? { x: ax / Math.max(l, 1), y: ay / Math.max(l, 1) } : { x: 0, y: 0 };
  },

  /* ---------------------------------------------------------------- obstacles + decor */
  spawn(kind, pat, zi) {
    const K = this.TUNE, v = this.speed, px = this.px, py = this.py, list = [];
    const D = this.KIND[kind], z0 = -(v + (D.vz || 0)) * K.lead;
    const add = (x, y, o) => {
      const r = Math.hypot(x, y), lim = K.disc + 0.4; if (r > lim) { x *= lim / r; y *= lim / r; }
      const ob = Object.assign({ k: kind, x, y, z: z0, vx: 0, vy: 0, vz: D.vz || 0, r: D.r, rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6, sx: (Math.random() - 0.5) * D.spin * 2, sy: (Math.random() - 0.5) * D.spin * 2, sz: (Math.random() - 0.5) * D.spin, sc: kind === 'ring' ? 1 : kind === 'arrow' ? 1.6 : 1.4, tint: null, zi }, o || {});
      this.obs.push(ob); list.push(ob); return ob;
    };
    const j = () => (Math.random() - 0.5) * 0.8;
    if (pat === 'aim') add(px + j(), py + j());
    else if (pat === 'pair') { const a = Math.random() * Math.PI; add(px + Math.cos(a) * 1.55, py + Math.sin(a) * 1.55); add(px - Math.cos(a) * 1.55, py - Math.sin(a) * 1.55); }
    else if (pat === 'scatter') { for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, r = Math.random() * K.disc; add(Math.cos(a) * r, Math.sin(a) * r); } add(px + j(), py + j()); }
    else if (pat === 'curve') { const s = Math.random() < 0.5 ? -1 : 1, ox = px + s * 3.2, oy = py + j(); add(ox, oy, { vx: -s * 3.2 / K.lead * 1.05, vy: (Math.random() - 0.5) * 0.6 }); }
    else if (pat === 'volley') {
      // a line of arrows through Ido with one gap to slip through
      const a = Math.random() * Math.PI, n = 7, sp = 1.05, gap = Math.floor(Math.random() * 3) + (Math.random() < 0.5 ? 1 : 3), ca = Math.cos(a), sa = Math.sin(a);
      for (let i = 0; i < n; i++) { if (i === gap || i === gap + 1) continue; const d = (i - (n - 1) / 2) * sp; add(px + ca * d, py + sa * d, { z: z0 - Math.random() * 3, rz: a, sz: 0, sx: 0, sy: 0, rx: 0, ry: 0 }); }
    } else if (pat === 'ring') { const a = Math.random() * 6.28, r = Math.random() * 1.8; add(Math.cos(a) * r, Math.sin(a) * r, { ring: true, rx: 0, ry: 0, sx: 0, sy: 0, sz: 0.6 }); }
    if (kind === 'crystal' && zi === 3) for (const o of list) o.tint = '#ff5a8a';
    if (kind === 'fireball') for (const o of list) { o.home = 1; o.sx *= 0.3; }
    if (list.length) this.sfx('riftWhoosh', { vol: 0.12, pitch: 1.6 }, 'whoosh');
  },
  decor(dt) {
    const zi = this.zone + 1, lo = this.q === 'low', Z = this.ZONES[zi], id = Z ? Z.id : 'intro';
    this.decoT -= dt; this.softT -= dt;
    if (this.phase !== 'outro' && this.decoT <= 0) {
      this.decoT = (lo ? 0.55 : 0.32) * (0.7 + Math.random() * 0.6);
      const r = Math.random();
      const kind = id === 'king' ? (r < 0.55 ? 'banner' : 'shield') : id === 'striker' ? (r < 0.5 ? 'flood' : 'ball') : id === 'captain' ? (r < 0.6 ? 'crystal' : 'ring') : id === 'blaze' ? (r < 0.7 ? 'rock' : 'fireball') : id === 'astro' ? (r < 0.5 ? 'sat' : 'wrench') : 'crystal';
      let a = Math.random() * 6.28; if (kind === 'flood') a = 0.4 + Math.random() * 2.3;
      const rr = kind === 'flood' ? 8.6 : 6.6 + Math.random() * 2.4, sc = kind === 'ring' ? 1.6 : kind === 'flood' ? 1.4 : 1 + Math.random() * 1.2;
      const o = { k: kind, deco: true, x: Math.cos(a) * rr, y: Math.sin(a) * rr, z: -this.speed * 3.2, vx: 0, vy: 0, vz: 0, r: 1, rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6, sx: (Math.random() - 0.5) * 1.5, sy: (Math.random() - 0.5) * 1.5, sz: (Math.random() - 0.5) * 1, sc, tint: kind === 'crystal' && id === 'captain' ? '#ff5a8a' : null };
      if (kind === 'flood') { o.rx = 0; o.ry = 0; o.rz = a - Math.PI / 2; o.sx = o.sy = o.sz = 0; }
      if (kind === 'banner') { o.rz = a + Math.PI / 2 + (Math.random() - 0.5); o.sx = o.sy = 0; o.rx = 0; o.ry = Math.random() * 6; }
      this.obs.push(o);
    }
    // soft clouds (sky, violet sky, night), smoke (fire); embers; camera flashes in the stadium
    if (this.softT <= 0 && (id === 'astro' || id === 'captain' || id === 'blaze' || id === 'king')) {
      this.softT = (lo ? 0.16 : 0.08) * (id === 'astro' ? 1 : 2.2);
      const a = Math.random() * 6.28, rr = id === 'astro' ? 3 + Math.random() * 6.5 : 6.5 + Math.random() * 3, c = id === 'astro' ? '#ffffff' : id === 'captain' ? '#7a4ac0' : id === 'king' ? '#3050c0' : '#3a1a10';
      this.emit(Math.cos(a) * rr, Math.sin(a) * rr, -this.speed * 3, 0, 0, 0, c, id === 'astro' ? 5 + Math.random() * 6 : 4 + Math.random() * 4, 6, 2, true, true, id === 'astro' ? 0.85 : 0.45);
    }
    if (id === 'blaze' && Math.random() < dt * (lo ? 25 : 50)) { const a = Math.random() * 6.28, rr = 2 + Math.random() * 7; this.emit(Math.cos(a) * rr, Math.sin(a) * rr, -this.speed * (0.5 + Math.random() * 2), (Math.random() - 0.5) * 2, 1 + Math.random() * 2, 0, Math.random() < 0.5 ? '#ff7a1a' : '#ffd23f', 0.15, 3, 0, true, false, 2.5); }
    if (id === 'striker' && Math.random() < dt * 14) { const a = Math.random() * 6.28, rr = 9.3; if (Math.sin(a) > -0.5 && Math.sin(a) < 0.3) this.emit(Math.cos(a) * rr, Math.sin(a) * rr, -20 - Math.random() * 120, 0, 0, 0, '#ffffff', 0.5, 0.12, 0, true, false, 5); }
  },
  obstacles(dt) {
    const K = this.TUNE, v = this.speed, px = this.px, py = this.py;
    for (let i = this.obs.length - 1; i >= 0; i--) {
      const o = this.obs[i], z0 = o.z;
      o.z += (v + o.vz) * dt; o.x += o.vx * dt; o.y += o.vy * dt;
      o.rx += o.sx * dt; o.ry += o.sy * dt; o.rz += o.sz * dt;
      if (o.home && o.z < -30) { const k = Math.min(1, dt * 0.8); o.x += (px - o.x) * k; o.y += (py - o.y) * k; }
      if (o.k === 'fireball' && Math.random() < dt * (this.q === 'low' ? 15 : 30)) this.emit(o.x + (Math.random() - 0.5) * 0.6, o.y + (Math.random() - 0.5) * 0.6, o.z, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, -v * 0.5, Math.random() < 0.6 ? '#ff7a1a' : '#ffd23f', 0.9 + Math.random() * 0.8, 0.35, 0, true, false, 2);
      if (!o.deco && z0 < 0 && o.z >= 0 && !o.done) {
        o.done = true;
        if (o.ring) {
          const d = Math.hypot(px - o.x, py - o.y);
          if (d < 1.3) { this.gain(3); this.sfx('sparkGet', { vol: 0.6, pitch: 1.5 }, 'coin'); this.burst(o.x, o.y, 0.5, 16, '#ff9ab0', 6, 0.5); this.pop('mt_ring', '#ff7a90'); }
          else if (d < 2.15 && this.inv <= 0) this.hit(o);
        } else {
          const cy = Math.max(py - 0.8, Math.min(py + 0.6, o.y)), d = Math.hypot(o.x - px, o.y - cy);
          if (d < o.r * 0.78 + K.hitR) { if (this.inv <= 0) this.hit(o); }
          else if (d < o.r + 1.6 && this.whooshT <= 0) { this.whooshT = 0.22; this.sfx('riftWhoosh', { vol: 0.5, pan: Math.max(-1, Math.min(1, (o.x - px) * 0.6)), pitch: 1.2 }, 'whoosh'); }
        }
      }
      if (o.z > 16) this.obs.splice(i, 1);
    }
    this.whooshT -= dt; this.inv -= dt;
  },
  hit(o) {
    const lost = Math.min(this.sparks, Math.max(3, Math.round(this.sparks * 0.15)));
    this.hits++; this.sparks -= lost; this.inv = this.TUNE.iframes; this.slow = 0.55; this.hurtK = 1.2; this.shake = 0.6; this.hitT = 1; this.combo = 0;
    this.sfx('riftHit', { vol: 0.9 }, 'impact');
    const c = this.KIND[o.k].glow || '#ffffff'; this.burst(o.x, o.y, 0.3, 22, c, 7, 0.6);
    for (let i = 0; i < Math.min(lost, 14); i++) this.emit(this.px, this.py, 0, (Math.random() - 0.5) * 9, (Math.random() - 0.3) * 9, 6 + Math.random() * 8, '#ffd23f', 0.45, 0.9, 1, false, false, 3);
    if (this.H.doFlash) this.H.doFlash(1, 0.35, 0.3, 0.35);
    if (lost) this.pop('mt_lost', '#ff6a6a', { n: lost });
    if (this.$) { this.$.spN.textContent = this.sparks; this.$.vig.classList.remove('on'); void this.$.vig.offsetWidth; this.$.vig.classList.add('on'); }
    o.vx = (o.x - this.px) * 4; o.vy = (o.y - this.py) * 4 + 3; o.sx *= 4; o.sy *= 4;
    if (this.barkT <= 0 && !this.vr && Math.random() < 0.6) { this.barkT = 5; this.say('ido', 'mt_ouch' + (1 + (this.hits % 3)), 1.2); }
  },
  gain(n) {
    this.sparks += n; this.combo++; this.comboT = 1.2;
    if (this.$) { this.$.spN.textContent = this.sparks; this.$.sp.classList.remove('bump'); void this.$.sp.offsetWidth; this.$.sp.classList.add('bump'); }
  },

  /* ---------------------------------------------------------------- sparks */
  sparkLine(lead, toTok) {
    const v = this.speed, n = 7 + Math.floor(Math.random() * 4);
    let ax, ay, bx, by;
    if (toTok && this.tok) { ax = this.px; ay = this.py; bx = this.tok.tx; by = this.tok.ty; }
    else { const a = Math.random() * 6.28, r = 1 + Math.random() * 2.6; ax = Math.cos(a) * r; ay = Math.sin(a) * r; const b = a + (Math.random() - 0.5) * 2.4, r2 = Math.random() * 3; bx = Math.cos(b) * r2; by = Math.sin(b) * r2; }
    const z0 = -v * lead * 1.6, bow = (Math.random() - 0.5) * 2.2;
    for (let i = 0; i < n; i++) { const f = i / (n - 1), x = ax + (bx - ax) * f + bow * Math.sin(f * Math.PI) * (ay - by) * 0.25, y = ay + (by - ay) * f + bow * Math.sin(f * Math.PI) * (bx - ax) * 0.25; this.sp.push({ x, y, z: z0 - i * 3.4, got: false, k: 0, ph: Math.random() * 6 }); }
    this.total += n;
  },
  sparkStep(dt) {
    const K = this.TUNE, v = this.speed, px = this.px, py = this.py;
    this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    for (let i = this.sp.length - 1; i >= 0; i--) {
      const s = this.sp[i], z0 = s.z; s.z += v * dt;
      if (s.got) { s.k += dt * 5; s.x += (px - s.x) * Math.min(1, dt * 12); s.y += (py - s.y) * Math.min(1, dt * 12); s.z = Math.min(s.z, 0); if (s.k >= 1) this.sp.splice(i, 1); continue; }
      const cy = Math.max(py - 0.7, Math.min(py + 0.5, s.y)), d = Math.hypot(s.x - px, s.y - cy);
      if (s.z > -14 && s.z < 0 && d < K.magnet * 1.9) { const k = Math.min(1, dt * 7); s.x += (px - s.x) * k; s.y += (cy - s.y) * k; }
      if (z0 < 0.5 && s.z >= -0.5 && d < K.magnet) { s.got = true; s.k = 0; this.gain(1); this.sfx('sparkGet', { vol: 0.35, pitch: 1 + Math.min(this.combo, 12) * 0.05 }, 'coin'); this.burst(s.x, s.y, s.z, 4, '#ffe27a', 3, 0.3); continue; }
      if (s.z > 14) this.sp.splice(i, 1);
    }
  },

  /* ---------------------------------------------------------------- the other Ido + the token */
  variantIn(id) {
    const r = this.vrigs[id]; if (!r) return;
    const side = this.px > 0.3 ? -1 : 1, Z = this.ZONES.find(z => z.id === id);
    this.vr = { id, r, side, st: 'in', k: 0, x: side * 7, y: 3, z: -48, pose: Z.pose, pk: Z.pk, tk: 0, thrown: false };
    r.pivot.visible = true; r.pivot.scale.setScalar(1);
    this.sfx('variantJoin', { vol: 0.8 }, 'riser');
    this.nameCard(id);
    this.burst(side * 6, 3, -40, 30, this.ACC[id], 10, 0.8);
  },
  vrTo(st) { const V = this.vr; if (!V) return; V.st = st; V.k = 0; V.fx = V.x; V.fy = V.y; V.fz = V.z; if (st === 'exit') this.burst(V.x, V.y, V.z, 24, this.ACC[V.id], 8, 0.7); },
  endVariant() { const V = this.vr; if (!V) return; if (V.r && V.r.pivot) V.r.pivot.visible = false; this.vr = null; },
  variantStep(dt) {
    const V = this.vr; if (!V) return;
    const ez = (k) => k * k * (3 - 2 * k), px = this.px, py = this.py, s = V.side, sh = this.shot;
    V.k = Math.min(1, V.k + dt / (V.st === 'in' ? 1.0 : V.st === 'toss' ? 0.75 : V.st === 'exit' ? 1.4 : 1));
    let tx, ty, tz;
    // alongside -> over the shoulder while the camera is in front -> ahead to throw -> away
    const A0 = px + s * 2.0, A1 = py + 0.35, A2 = -0.6, B0 = px + s * 0.78, B1 = py + 0.66, B2 = 1.1;
    const S0 = A0 + (B0 - A0) * sh, S1 = A1 + (B1 - A1) * sh, S2 = A2 + (B2 - A2) * sh;
    if (V.st === 'in') { const e = ez(V.k); tx = s * 7 + (S0 - s * 7) * e; ty = 3 + (S1 - 3) * e; tz = -48 + (S2 + 48) * e; if (V.k >= 1) V.st = 'side'; }
    else if (V.st === 'side') { tx = S0; ty = S1 + Math.sin(this.clock * 1.7) * 0.08; tz = S2; }
    else if (V.st === 'toss') {
      const e = ez(Math.min(1, V.k * 1.4)); tx = V.fx + (px + s * 2.6 - V.fx) * e; ty = V.fy + (py + 1.1 - V.fy) * e; tz = V.fz + (-7.5 - V.fz) * e;
      V.tk = Math.min(1, V.tk + dt / 0.75); if (V.tk >= 0.62 && !V.thrown) { V.thrown = true; this.throwToken(V, tx, ty + 0.6, tz); }
    } else { const e = V.k * V.k; tx = V.fx + s * 10 * e; ty = V.fy + 5 * e; tz = V.fz - 70 * e; if (V.k >= 1) { this.endVariant(); return; } }
    V.x = tx; V.y = ty; V.z = tz;
    const r = V.r, pv = r.pivot; pv.position.set(V.x, V.y, V.z);
    const tilt = V.pose === 'fly' ? 0.15 : 0.35 - sh * 0.25;
    pv.rotation.set(tilt, Math.PI + s * 0.25 * (1 - sh) - s * 0.35 * sh, Math.sin(this.clock * 1.3) * 0.12 * (V.pose === 'fly' ? 0.3 : 1));
    if (V.st === 'toss' && V.tk > 0) this.pose(r, V.id === 'striker' ? 'kick' : 'throw', V.tk); else this.pose(r, V.pose, V.pk);
    if (r.rig && r.rig.update) { try { r.rig.update(this.clock); } catch (e) {} }
    if (V.st === 'exit') pv.scale.setScalar(Math.max(0.01, 1 - V.k * 0.9));
  },
  throwToken(V, x, y, z) {
    let tx, ty, tries = 0;
    do { const a = Math.random() * 6.28, r = 0.6 + Math.random() * 2.4; tx = Math.cos(a) * r; ty = Math.sin(a) * r; } while (Math.hypot(tx - this.px, ty - this.py) < 1.7 && ++tries < 12);
    this.tok = { id: V.id, st: 'arc', k: 0, x, y, z, x0: x, y0: y, z0: z, tx, ty, ph: 0 };
    this.sfx('riftWhoosh', { vol: 0.5, pitch: 1.4 }, 'whoosh');
    if (this.$) this.$.tokSlot[this.order(V.id)].classList.add('next');
  },
  tokenStep(dt) {
    const k = this.tok; if (!k) return;
    k.ph += dt;
    if (k.st === 'arc') {
      k.k = Math.min(1, k.k + dt / 0.6); const e = k.k;
      k.x = k.x0 + (k.tx - k.x0) * e; k.y = k.y0 + (k.ty - k.y0) * e + Math.sin(e * Math.PI) * 1.6; k.z = k.z0 + (-16 - k.z0) * e;
      if (k.k >= 1) k.st = 'come';
    } else if (k.st === 'come') {
      const z0 = k.z; k.z += 8 * dt; k.x = k.tx + Math.sin(k.ph * 2.1) * 0.15; k.y = k.ty + Math.cos(k.ph * 1.7) * 0.15;
      if (z0 < 0 && k.z >= 0) {
        const cy = Math.max(this.py - 0.8, Math.min(this.py + 0.6, k.y)), d = Math.hypot(k.x - this.px, k.y - cy), sl = this.$ ? this.$.tokSlot[this.order(k.id)] : null;
        if (d < this.TUNE.catchR) {
          k.st = 'got'; k.k = 0; this.tokens.push(k.id);
          this.sfx('tokenGet', { vol: 1 }, 'star'); this.burst(k.x, k.y, -0.5, 30, this.ACC[k.id], 8, 0.8); this.burst(k.x, k.y, -0.5, 10, '#ffffff', 5, 0.4);
          if (this.H.doFlash) this.H.doFlash(1, 0.95, 0.8, 0.16);
          if (sl) { sl.classList.remove('next'); sl.classList.add('got'); }
          this.pop('mt_tok', this.ACC[k.id], { n: this.vname(k.id) }, true);
          this.say('ido', 'mt_got', 1.2);
        } else { k.st = 'miss'; k.k = 0; this.say('ido', 'mt_miss', 1.4); if (sl) sl.classList.remove('next'); this.sfx('glitch', { vol: 0.4 }, 'hackFail'); }
      }
    } else { k.k += dt; if (k.st === 'got') { k.x += (this.px - k.x) * Math.min(1, dt * 10); k.y += (this.py - k.y) * Math.min(1, dt * 10); } else k.z += 8 * dt; if (k.k > 0.8) this.tok = null; }
  },
  order(id) { return ['king', 'striker', 'captain', 'blaze', 'astro'].indexOf(id); },
  vname(id) { const M = window.HModels && HModels.MULTI && HModels.MULTI[id]; return M && M.name ? (M.name[LANG] || M.name.en) : t('mt_n_' + id); },

  /* ---------------------------------------------------------------- Ido */
  idoStep(dt) {
    const r = this.ido; if (!r) return;
    const pv = r.pivot, sh = this.shot;
    this.hurtK = Math.max(0, this.hurtK - dt * 2.2); this.barkT -= dt;
    const want = this.phase === 'intro' ? 1.35 : this.phase === 'outro' ? 0.25 : this.vr ? 0.55 : 0.95;
    this.panic += (want + this.hurtK * 0.5 - this.panic) * Math.min(1, dt * 2);
    pv.position.set(this.px, this.py, 0);
    const lvx = this.vx + this.mvx * 0.5, lvy = this.vy + this.mvy * 0.5;
    const tilt = (0.55 - lvy * 0.035) * (1 - sh) + 0.12 * sh, roll = lvx * 0.06 * (1 - sh), yaw = Math.PI - lvx * 0.03 * (1 - sh);
    pv.rotation.x += (tilt - pv.rotation.x) * Math.min(1, dt * 6); pv.rotation.z += (roll - pv.rotation.z) * Math.min(1, dt * 6); pv.rotation.y = yaw;
    this.pose(r, 'fallfree', this.panic);
    if (this.hurtK > 0.05 && r.rig && r.rig.blendPose) { try { r.rig.blendPose('hurt', this.clock, Math.min(1.2, this.hurtK), Math.min(1, this.hurtK)); } catch (e) {} }
    if (r.rig && r.rig.update) { try { r.rig.update(this.clock); } catch (e) {} }
    const blink = this.inv > 0 && this.hurtK > 0 && !this.ended && this.phase !== 'outro' && (this.clock * 14) % 2 < 0.6;
    if (r.rig) r.rig.group.visible = !blink && this.dissolve < 0.98;
    if (this.dissolve > 0) {
      this.dissolve = Math.min(1, this.dissolve + dt / 2.0);
      const d = this.dissolve, n = Math.round((this.q === 'low' ? 5 : 9) * dt * 60 * (0.3 + d));
      for (let i = 0; i < n; i++) { const h = (Math.random() - 0.35) * 1.9; this.emit(this.px + (Math.random() - 0.5) * 0.7, this.py + h * 0.9, -h * 0.45 + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 3, (Math.random() - 0.2) * 3, 4 + Math.random() * 10, Math.random() < 0.85 ? '#ffb83a' : '#fff0c0', 0.06 + Math.random() * 0.12, 1.1, Math.random() < 0.4 ? 1 : 0, false, false, 3.2); }
      if (r.rig) r.rig.group.scale.setScalar(1 - d * 0.25);
      this.white = Math.max(0, (d - 0.2) / 0.8); this.dom = Math.max(0, (d - 0.72) / 0.28);
    }
  },

  /* ---------------------------------------------------------------- particles */
  emit(x, y, z, vx, vy, vz, hex, size, life, shape, world, soft, a) {
    const P = this.pa, i = P.i; P.i = (i + 1) % this.PN;
    const c = this.lc(hex), m = a === undefined ? 1 : a;
    P.x[i] = x; P.y[i] = y; P.z[i] = z; P.vx[i] = vx; P.vy[i] = vy; P.vz[i] = vz; P.life[i] = life; P.max[i] = life; P.r[i] = c.r * m; P.g[i] = c.g * m; P.b[i] = c.b * m; P.s[i] = size; P.sh[i] = shape; P.w[i] = world ? 1 : 0; P.soft[i] = soft ? 1 : 0;
  },
  burst(x, y, z, n, hex, sp, life) { if (this.q === 'low') n = Math.ceil(n * 0.6); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, b = Math.random() * 2 - 1, s = sp * (0.4 + Math.random() * 0.6), q = Math.sqrt(1 - b * b); this.emit(x, y, z, Math.cos(a) * s * q, Math.sin(a) * s * q, b * s, hex, 0.18 + Math.random() * 0.25, life * (0.6 + Math.random() * 0.6), Math.random() < 0.35 ? 1 : 0, false, false, 2.5); } },

  /* ---------------------------------------------------------------- visuals: uniforms, instances, points */
  bendX(z) { const d = Math.max(0, -z) / this.TUNE.bendL; return this.U.uBend.value.x * d * d; },
  bendY(z) { const d = Math.max(0, -z) / this.TUNE.bendL; return this.U.uBend.value.y * d * d; },
  visuals(dt) {
    const H = this.H, c = this.clock, U = this.tubeU, v = this.speed;
    // the far end sways (less in the outro: a straight shot into the light)
    const bk = this.phase === 'outro' || this.ended ? 0.4 : 1;
    this.U.uBend.value.set((9 * Math.sin(c * 0.21) + 5 * Math.sin(c * 0.53 + 1)) * bk, (7 * Math.sin(c * 0.29 + 2) + 4 * Math.sin(c * 0.61)) * bk);
    U.uW.value = this.dist; U.uTime.value = c; U.uSpeed.value = v;
    { const A = U.uA0.value, B = U.uB0.value, Cc = U.uC0.value, B1 = U.uB1.value, C1 = U.uC1.value, gz = this.gate ? 1 : 0;
      const f = this.capU.uCf.value, bb = this.capU.uCb.value, fb = gz ? B1 : B, fc = gz ? C1 : Cc;
      f.setRGB(fb.r * 1.6 + fc.r * 0.4, fb.g * 1.6 + fc.g * 0.4, fb.b * 1.6 + fc.b * 0.4); bb.setRGB(A.r * 0.8 + B.r * 0.35, A.g * 0.8 + B.g * 0.35, A.b * 0.8 + B.b * 0.35); }
    this.hitT = Math.max(0, this.hitT - dt * 2.5); U.uHit.value = this.hitT;
    this.flashT = Math.max(0, this.flashT - dt * 2.2); U.uGate.value = this.flashT * 0.5 + this.white * this.white * this.white * 0.6;
    this.strU.uW.value = this.dist; this.strU.uSpeed.value = v; this.strU.uK.value = 1 + this.white * 0.4;
    // the gate ring
    const g = this.gate;
    if (g && this.gateG.visible) {
      this.gateG.position.set(this.bendX(g.z), this.bendY(g.z), g.z); this.gateU.uT.value = c;
      this.gateU.uC.value.copy(this.lc(this.ZONES[g.zi].C)).lerp(this.lc(this.ZONES[g.zi].B), 0.5); this.gateU.uK.value = Math.max(0, Math.min(1, (g.z + v * 2.2) / (v * 0.6)));
    }
    // instances
    for (const k in this.kinds) this.kinds[k].n = 0;
    const M = this._m, Q = this._q, E = this._e, Pp = this._p, S = this._s, C = this._c, pts = this.pts;
    for (const o of this.obs) {
      const kd = this.kinds[o.k]; if (!kd || kd.n >= kd.cap) continue;
      const x = o.x + this.bendX(o.z), y = o.y + this.bendY(o.z);
      Pp.set(x, y, o.z); Q.setFromEuler(E.set(o.rx, o.ry, o.rz)); S.setScalar(o.sc);
      M.compose(Pp, Q, S); kd.im.setMatrixAt(kd.n, M);
      if (o.tint) C.copy(this.lc(o.tint)).multiplyScalar(1.4); else C.setRGB(1, 1, 1);
      const far = Math.min(1, Math.max(0, (o.z + v * 3.4) / 30));
      if (far < 1) C.multiplyScalar(far);
      kd.im.setColorAt(kd.n, C); kd.n++;
      const D = this.KIND[o.k];
      if (!o.deco && !o.done) {
        // on a collision course: a pulsing red warning glow (it turns back to normal once Ido is out of the way)
        let dang = false;
        if (o.z > -v * 2.1 && o.z < -2) { const d = Math.hypot(o.x - this.px, o.y - Math.max(this.py - 0.8, Math.min(this.py + 0.6, o.y))); dang = o.ring ? Math.abs(Math.hypot(this.px - o.x, this.py - o.y) - 1.7) < 0.55 : d < o.r * 0.78 + this.TUNE.hitR + 0.3; }
        if (dang) { const pul = 0.6 + 0.4 * Math.sin(c * 22); pts.push(o.x, o.y, o.z, 3 * pul, 0.35 * pul, 0.25 * pul, 0.85, (o.ring ? 4.2 : Math.max(1.6, D.gs * 1.25)) * o.sc, 0); }
        else if (D.gs) { const gc = this.lc(o.tint || D.glow), pul = 0.75 + 0.25 * Math.sin(c * 9 + o.rx); pts.push(o.x, o.y, o.z, gc.r * pul, gc.g * pul, gc.b * pul, 0.55 * far, D.gs * o.sc, 0); }
      }
    }
    const tk = this.tok;
    if (tk && tk.st !== 'miss') {
      const kd = this.kinds.token, sc = tk.st === 'got' ? Math.max(0.01, 1 - tk.k * 1.4) : 1 + 0.12 * Math.sin(tk.ph * 8), gc = this.lc(this.ACC[tk.id]);
      Pp.set(tk.x, tk.y, tk.z); Q.setFromEuler(E.set(0.3, tk.ph * 3, 0)); S.setScalar(sc * 1.25); M.compose(Pp, Q, S); kd.im.setMatrixAt(0, M); kd.im.setColorAt(0, C.copy(gc).multiplyScalar(1.3)); kd.n = 1;
      pts.push(tk.x, tk.y, tk.z, gc.r * 2, gc.g * 2, gc.b * 2, 0.9, 3.2 * sc, 1); pts.push(tk.x, tk.y, tk.z, 1.5, 1.5, 1.5, 0.8, 1.2 * sc, 1);
      this.mark.visible = tk.st === 'come' || tk.st === 'arc';
      if (this.mark.visible) { this.mark.position.set(tk.tx, tk.ty, -0.3); const pk = 1 + 0.12 * Math.sin(tk.ph * 7); this.mark.scale.setScalar(this.TUNE.catchR * pk); this.markM.color.copy(gc).multiplyScalar(2); this.markM.opacity = 0.5 + 0.4 * Math.min(1, (tk.z + 16) / 10); }
    } else this.mark.visible = false;
    for (const k in this.kinds) { const kd = this.kinds[k]; kd.im.count = kd.n; if (kd.n) { kd.im.instanceMatrix.needsUpdate = true; if (kd.im.instanceColor) kd.im.instanceColor.needsUpdate = true; } }
    // sparks
    for (const s of this.sp) {
      if (s.z < -v * 3.6) continue;
      if (s.got) { const k = 1 - s.k; pts.push(s.x, s.y, s.z, 4 * k, 3.4 * k, 1.6 * k, 1, 0.9 + s.k, 1); continue; }
      const far = Math.min(1, Math.max(0, (s.z + v * 3.4) / 40)), tw = 0.8 + 0.2 * Math.sin(c * 12 + s.ph);
      pts.push(s.x, s.y, s.z, 3.2 * tw, 2.5 * tw, 0.9 * tw, far, 0.75, 1);
    }
    // particles
    const P = this.pa, soft = this.soft, N = this.PN;
    for (let i = 0; i < N; i++) {
      if (P.life[i] <= 0) continue;
      P.life[i] -= dt; if (P.life[i] <= 0) continue;
      P.x[i] += P.vx[i] * dt; P.y[i] += P.vy[i] * dt; P.z[i] += (P.vz[i] + (P.w[i] ? v : 0)) * dt;
      if (P.z[i] > 18) { P.life[i] = 0; continue; }
      const f = P.life[i] / P.max[i], a = P.soft[i] ? Math.min(1, (1 - f) * 4) * Math.min(1, f * 3) : Math.min(1, f * 2);
      if (P.soft[i]) soft.push(P.x[i], P.y[i], P.z[i], P.r[i], P.g[i], P.b[i], a * 0.55, P.s[i], 2);
      else pts.push(P.x[i], P.y[i], P.z[i], P.r[i], P.g[i], P.b[i], a, P.s[i], P.sh[i]);
    }
    pts.flush(); soft.flush();
    const cam = H.camera, sc = (H.renderer && H.renderer.domElement ? H.renderer.domElement.height : 720) / (2 * Math.tan((cam ? cam.fov : 60) * Math.PI / 360));
    pts.mat.uniforms.uScale.value = sc; soft.mat.uniforms.uScale.value = sc;
    this.faceL.intensity = 0.9 * this.shot;
  },

  /* ---------------------------------------------------------------- camera */
  camera(dt, cam) {
    if (!this.active || !cam) return;
    const px = this.px, py = this.py, s = this.shot, e = s * s * (3 - 2 * s), side = this.vr ? this.vr.side : 1;
    this.shake = Math.max(0, this.shake - dt * 1.8);
    // behind (+z) -> an orbit round the side -> in front (-z) looking back at his face
    const ang = e * Math.PI, rad = 4.5 + (2.75 - 4.5) * e, hy = 1.65 + (0.5 - 1.65) * e;
    const ox = -side * Math.sin(ang) * rad * 0.55, oz = Math.cos(ang) * rad;
    const gx = px * 0.62, gy = py * 0.62;
    const cx = gx + (px - gx) * e + ox, cy = gy + (py - gy) * e + hy, cz = oz;
    const lx = px * 0.78 + (px - side * 0.15 - px * 0.78) * e, ly = py * 0.78 + 0.25 + (py + 0.45 - py * 0.78 - 0.25) * e, lz = -18 + (0.4 + 18) * e;
    const sh = this.shake * this.shake * 0.35, j = this.phase === 'outro' ? 0.03 : 0.012 * Math.min(1, this.speed / 60);
    cam.position.set(cx + (Math.random() - 0.5) * (sh + j), cy + (Math.random() - 0.5) * (sh + j), cz);
    cam.up.set(0, 1, 0); cam.lookAt(lx, ly, lz);
    cam.rotation.z += (-(this.vx + this.mvx * 0.5) * 0.012) * (1 - e);
    const fov = (64 + Math.min(16, (this.speed - 34) * 0.2) + (this.phase === 'outro' ? Math.min(3.5, this.u) * 4 : 0)) * (1 - e) + 48 * e;
    let upd = false;
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; upd = true; }
    if (cam.near > 0.1) { this.near0 = this.near0 || cam.near; cam.near = 0.1; upd = true; }
    if (upd) cam.updateProjectionMatrix();
  },

  /* ======================================================================= the end */
  done() {
    if (this._done) return; this._done = true; this.ended = true; this.phase = 'end'; this.white = 1;
    if (this.$) { this.$.white.style.opacity = 1; this.cine(false); this.help(false); }
    const res = { sparks: this.sparks, hits: this.hits, tokens: this.tokens.slice(), time: +this.t.toFixed(2), total: this.total };
    this.result = res;
    const cb = this.o && this.o.onDone;
    if (cb) { try { cb(res); } catch (e) { console.error(e); } }
  },

  /* ======================================================================= HUD + audio + strings */
  sfx(name, o, alt) {
    if (!window.HAudio || !HAudio.sfx) return;
    const ok = !HAudio.sfxNames || HAudio.sfxNames.indexOf(name) >= 0;
    try { if (ok) HAudio.sfx(name, o); else if (alt) HAudio.sfx(alt, Object.assign({}, o, { vol: ((o && o.vol) || 1) * 0.6 })); } catch (e) {}
  },
  ui() {
    if (!document.getElementById('mt-style')) {
      const st = document.createElement('style'); st.id = 'mt-style';
      st.textContent = `
.mt-root { position:absolute; inset:0; pointer-events:none; --mu: var(--u, 1); font-family: var(--body, sans-serif); color:#fff; }
.mt-top { position:absolute; top:calc(12px * var(--mu)); left:0; right:0; display:flex; flex-direction:column; align-items:center; gap:calc(7px * var(--mu)); }
.mt-bar { position:relative; width:min(44%, 540px); height:calc(7px * var(--mu)); border-radius:99px; background:rgba(255,255,255,.16); box-shadow:0 0 0 1px rgba(255,255,255,.12), 0 2px 10px rgba(0,0,0,.45); }
.mt-fill { position:absolute; top:0; bottom:0; inset-inline-start:0; width:0; border-radius:99px; background:linear-gradient(90deg, #b48cff, #4da3ff, #ffd27a); box-shadow:0 0 12px rgba(180,140,255,.8); }
[dir=rtl] .mt-fill { background:linear-gradient(270deg, #b48cff, #4da3ff, #ffd27a); }
.mt-tick { position:absolute; top:50%; width:calc(11px * var(--mu)); height:calc(11px * var(--mu)); margin-top:calc(-5.5px * var(--mu)); margin-inline-start:calc(-5.5px * var(--mu)); border-radius:50%; background:#15102a; border:2px solid var(--c); box-sizing:border-box; transition:background .3s, box-shadow .3s; }
.mt-tick.on { background:var(--c); box-shadow:0 0 10px var(--c); }
.mt-toks { display:flex; gap:calc(8px * var(--mu)); }
.mt-tok { width:calc(30px * var(--mu)); height:calc(30px * var(--mu)); border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:calc(15px * var(--mu)); background:rgba(10,6,30,.55); border:2px solid rgba(255,255,255,.22); filter:grayscale(1); opacity:.45; transition:all .35s; box-sizing:border-box; }
.mt-tok.next { opacity:1; filter:none; border-color:var(--c); animation:mt-pulse .5s infinite alternate; }
.mt-tok.got { opacity:1; filter:none; border-color:var(--c); background:radial-gradient(circle, var(--c) 0%, rgba(10,6,30,.6) 75%); box-shadow:0 0 14px var(--c); animation:mt-pop .5s; }
@keyframes mt-pulse { to { transform:scale(1.15); box-shadow:0 0 12px var(--c); } }
@keyframes mt-pop { 0% { transform:scale(1.9); } 100% { transform:scale(1); } }
.mt-sp { position:absolute; top:calc(10px * var(--mu)); inset-inline-start:calc(18px * var(--mu)); display:flex; align-items:center; gap:calc(6px * var(--mu)); font-weight:800; font-size:calc(26px * var(--mu)); text-shadow:0 0 12px rgba(255,210,63,.6), 0 2px 4px rgba(0,0,0,.7); direction:ltr; }
.mt-sp i { font-style:normal; color:#ffd23f; }
.mt-sp.bump { animation:mt-bump .25s; }
@keyframes mt-bump { 0% { transform:scale(1.3); } 100% { transform:scale(1); } }
.mt-pops { position:absolute; top:calc(48px * var(--mu)); inset-inline-start:calc(18px * var(--mu)); display:flex; flex-direction:column; gap:4px; align-items:flex-start; }
.mt-pop { font-weight:800; font-size:calc(17px * var(--mu)); text-shadow:0 2px 4px rgba(0,0,0,.8); animation:mt-rise 1.6s forwards; white-space:nowrap; }
.mt-pop.big { font-size:calc(22px * var(--mu)); }
@keyframes mt-rise { 0% { opacity:0; transform:translateY(8px) scale(1.2); } 15% { opacity:1; transform:none; } 75% { opacity:1; } 100% { opacity:0; transform:translateY(-14px); } }
.mt-zone { position:absolute; top:20%; left:0; right:0; text-align:center; opacity:0; transform:scale(.92); transition:opacity .4s, transform .5s; text-shadow:0 0 18px var(--c), 0 3px 6px rgba(0,0,0,.8); }
.mt-zone.on { opacity:1; transform:none; }
.mt-zone small { display:block; font-size:calc(14px * var(--mu)); letter-spacing:.2em; opacity:.85; }
.mt-zone b { display:block; font-size:calc(40px * var(--mu)); font-weight:900; color:var(--c); line-height:1.15; }
.mt-zone i { display:block; font-style:normal; font-size:calc(17px * var(--mu)); margin-top:4px; }
.mt-name { position:absolute; top:33%; left:0; right:0; text-align:center; font-size:calc(30px * var(--mu)); font-weight:900; color:var(--c); text-shadow:0 0 16px var(--c), 0 3px 6px rgba(0,0,0,.8); opacity:0; transition:opacity .35s; }
.mt-name.on { opacity:1; }
.mt-sub { position:absolute; bottom:13%; left:50%; transform:translateX(-50%); width:max-content; max-width:78%; padding:calc(7px * var(--mu)) calc(16px * var(--mu)); border-radius:12px; background:rgba(6,4,20,.62); font-size:calc(21px * var(--mu)); font-weight:700; text-align:center; opacity:0; transition:opacity .2s; line-height:1.3; }
.mt-sub.on { opacity:1; }
.mt-sub b { color:var(--c); margin-inline-end:.45em; }
.mt-help { position:absolute; bottom:4.5%; left:50%; transform:translateX(-50%); padding:calc(6px * var(--mu)) calc(14px * var(--mu)); border-radius:99px; background:rgba(6,4,20,.55); font-size:calc(16px * var(--mu)); opacity:0; transition:opacity .4s; white-space:nowrap; }
.mt-help.on { opacity:1; }
.mt-cine { position:absolute; inset:0; }
.mt-cine::before, .mt-cine::after { content:''; position:absolute; left:0; right:0; height:0; background:#000; transition:height .5s; }
.mt-cine::before { top:0; } .mt-cine::after { bottom:0; }
.mt-cine.on::before, .mt-cine.on::after { height:9%; }
.mt-vig { position:absolute; inset:0; opacity:0; background:radial-gradient(ellipse at center, rgba(255,40,40,0) 45%, rgba(255,40,40,.55) 100%); }
.mt-vig.on { animation:mt-vig .7s; }
@keyframes mt-vig { 0% { opacity:1; } 100% { opacity:0; } }
.mt-white { position:absolute; inset:0; background:#fff8e6; opacity:0; }`;
      document.head.appendChild(st);
    }
    const host = HHud.el || this.H.stage || document.body, root = document.createElement('div'); root.className = 'mt-root';
    const order = ['king', 'striker', 'captain', 'blaze', 'astro'];
    root.innerHTML = `<div class="mt-cine"></div><div class="mt-vig"></div>
      <div class="mt-top"><div class="mt-bar"><div class="mt-fill"></div>${order.map((id, i) => `<div class="mt-tick" style="--c:${this.ACC[id]};inset-inline-start:${(this.prog(i) * 100).toFixed(1)}%"></div>`).join('')}</div>
      <div class="mt-toks">${order.map(id => `<div class="mt-tok" style="--c:${this.ACC[id]}">${this.ICON[id]}</div>`).join('')}</div></div>
      <div class="mt-sp"><i>✦</i><b>0</b></div><div class="mt-pops"></div>
      <div class="mt-zone"><small></small><b></b><i></i></div><div class="mt-name"></div>
      <div class="mt-sub"><b></b><span></span></div><div class="mt-help"></div><div class="mt-white"></div>`;
    host.appendChild(root);
    const q = (s) => root.querySelector(s);
    this.$ = { root, fill: q('.mt-fill'), ticks: [...root.querySelectorAll('.mt-tick')], tokSlot: [...root.querySelectorAll('.mt-tok')], sp: q('.mt-sp'), spN: q('.mt-sp b'), pops: q('.mt-pops'),
      zone: q('.mt-zone'), name: q('.mt-name'), sub: q('.mt-sub'), who: q('.mt-sub b'), line: q('.mt-sub span'), help: q('.mt-help'), cine: q('.mt-cine'), vig: q('.mt-vig'), white: q('.mt-white') };
    this.subT = 0; this.zoneT = 0; this.nameT = 0;
  },
  // fraction of the whole fall at the start of universe i (ticks on the bar)
  prog(i) { const K = this.TUNE, tot = K.intro + 5 * K.zone + K.outro; return (K.intro + i * K.zone) / tot; },
  hud(dt) {
    const $ = this.$, K = this.TUNE; if (!$) return;
    const tot = K.intro + 5 * K.zone + K.outro, p = this.phase === 'intro' ? this.u : this.phase === 'zone' ? K.intro + this.zone * K.zone + this.u : this.phase === 'outro' ? K.intro + 5 * K.zone + this.u : tot;
    $.fill.style.width = (Math.min(1, p / tot) * 100).toFixed(2) + '%';
    for (let i = 0; i < 5; i++) $.ticks[i].classList.toggle('on', this.phase === 'outro' || this.phase === 'end' || (this.phase === 'zone' && this.zone >= i));
    if (this.subT > 0) { this.subT -= dt; if (this.subT <= 0) $.sub.classList.remove('on'); }
    if (this.zoneT > 0) { this.zoneT -= dt; if (this.zoneT <= 0) $.zone.classList.remove('on'); }
    if (this.nameT > 0) { this.nameT -= dt; if (this.nameT <= 0) $.name.classList.remove('on'); }
    $.white.style.opacity = Math.min(1, this.ended ? 1 : this.dom || 0).toFixed(3);
  },
  say(who, key, dur) {
    const $ = this.$; if (!$) return;
    $.who.textContent = this.vname(who); $.sub.style.setProperty('--c', this.ACC[who] || '#fff'); $.line.textContent = t(key);
    $.sub.classList.add('on'); this.subT = dur || 2;
  },
  help(on) { const $ = this.$; if (!$) return; if (on) $.help.textContent = t(typeof Input !== 'undefined' && Input.touchMode ? 'mt_help_t' : 'mt_help'); $.help.classList.toggle('on', !!on); },
  cine(on) { if (this.$) this.$.cine.classList.toggle('on', !!on); },
  zoneCard(i) {
    const $ = this.$, Z = this.ZONES[i + 1]; if (!$) return;
    $.zone.style.setProperty('--c', this.ACC[Z.id]);
    $.zone.querySelector('small').textContent = t('mt_uni', { n: i + 1 }); $.zone.querySelector('b').textContent = t('mt_z_' + Z.id); $.zone.querySelector('i').textContent = t('mt_w_' + Z.id);
    $.zone.classList.add('on'); this.zoneT = 2.6;
  },
  nameCard(id) { const $ = this.$; if (!$) return; $.name.style.setProperty('--c', this.ACC[id]); $.name.textContent = this.vname(id); $.name.classList.add('on'); this.nameT = 1.4; },
  pop(key, col, vars, big) {
    const $ = this.$; if (!$) return;
    const d = document.createElement('div'); d.className = 'mt-pop' + (big ? ' big' : ''); d.style.color = col; d.textContent = t(key, vars); $.pops.appendChild(d);
    setTimeout(() => d.remove(), 1700); while ($.pops.children.length > 3) $.pops.firstChild.remove();
  },
};
window.MTunnel = MTunnel;

Object.assign(I18N.he, {
  mt_help: 'WASD / חצים / עכבר (לחיצה על המסך) — להתחמק ולאסוף ניצוצות ✦', mt_help_t: 'גוררים אצבע כדי לנווט — להתחמק ולאסוף ניצוצות ✦',
  mt_aah: 'אאאאאאאאאאא!!!', mt_alive: 'רגע… אני עדיין חי? אני עדיין חי!!',
  mt_uni: 'יקום {n} / 5',
  mt_z_king: 'ממלכת הלילה הכחול', mt_w_king: 'חיצים ומגנים בדרך!',
  mt_z_striker: 'האצטדיון האינסופי', mt_w_striker: 'כדורים מכל הכיוונים!',
  mt_z_captain: 'השמיים הסגולים', mt_w_captain: 'טבעות אנרגיה — עוברים רק דרך האמצע!',
  mt_z_blaze: 'עולם הלהבה', mt_w_blaze: 'כדורי אש!',
  mt_z_astro: 'מעל העננים', mt_w_astro: 'לוויינים וכלי עבודה מרחפים!',
  mt_k1: 'עידו! גם אתה נופל? אצלנו קוראים לזה "כניסה מלכותית".', mt_k2: 'רגע. אני מלך?!', mt_k3: 'קח את החותם המלכותי — תתפוס!',
  mt_s1: 'בעולם שלי הבקעתי בגמר. ובעולם שלך?', mt_s2: 'אני… מנהל את קבוצת ההורים של הכיתה.', mt_s3: 'תתפוס! לא את הכדור — את האסימון!',
  mt_c1: 'ידיים ישרות, סנטר למעלה — ככה טסים!', mt_c2: 'אני לא טס, אני נופל!!', mt_c3: 'תתפוס, טייס!',
  mt_b1: 'לא לגעת, אני על 900 מעלות.', mt_b2: 'סוף סוף מישהו יותר חם ממני.', mt_b3: 'תתפוס! …אולי עם כפפות.',
  mt_a1: 'נשימות רגועות. ולא להסתכל למטה.', mt_a2: 'אין פה למטה!!', mt_a3: 'משלוח בדרך — תתפוס!',
  mt_got: 'תפסתי!!', mt_miss: 'אוף! פספסתי…', mt_tok: '✦ האסימון של {n}', mt_lost: '−{n} ✦', mt_ring: '+3 ✦ בול באמצע!',
  mt_ouch1: 'איי!', mt_ouch2: 'מי זרק את זה?!', mt_ouch3: 'זה היה הפרצוף שלי!',
  mt_gold: 'למה הכל נהיה זהב?!', mt_bye: 'אוי לא… אני מתפרק לנצנצים…',
  mt_n_ido: 'עידו', mt_n_king: 'המלך עידו', mt_n_striker: 'עידו החלוץ', mt_n_captain: 'קפטן עידו', mt_n_blaze: 'עידו להבה', mt_n_astro: 'עידו האסטרונאוט',
});
Object.assign(I18N.en, {
  mt_help: 'WASD / arrows / mouse (click the screen) — dodge and grab sparks ✦', mt_help_t: 'Drag a thumb to steer — dodge and grab sparks ✦',
  mt_aah: 'AAAAAAAAAAAH!!!', mt_alive: "Wait… am I alive? I'm ALIVE!!",
  mt_uni: 'UNIVERSE {n} / 5',
  mt_z_king: 'The Blue Night Kingdom', mt_w_king: 'Incoming: arrows and shields!',
  mt_z_striker: 'The Endless Stadium', mt_w_striker: 'Balls from every direction!',
  mt_z_captain: 'The Violet Skies', mt_w_captain: 'Energy rings — only through the middle!',
  mt_z_blaze: 'The World of Flame', mt_w_blaze: 'Fireballs!',
  mt_z_astro: 'Above the Clouds', mt_w_astro: 'Drifting satellites and tools!',
  mt_k1: "Ido! You're falling too? Where I'm from, we call that a royal entrance.", mt_k2: "Wait. I'm a KING?!", mt_k3: 'Take the royal seal — catch!',
  mt_s1: 'In my world I scored in the final. And in yours?', mt_s2: "I… run the class parents' group chat.", mt_s3: 'Catch! Not the ball — the TOKEN!',
  mt_c1: "Arms straight, chin up — that's how you fly!", mt_c2: "I'm not flying, I'm FALLING!!", mt_c3: 'Catch, flyboy!',
  mt_b1: "Don't touch — I'm running at 900 degrees.", mt_b2: 'Finally, someone hotter than me.', mt_b3: 'Catch! …maybe use gloves.',
  mt_a1: "Slow breaths. And don't look down.", mt_a2: 'There IS no down!!', mt_a3: 'Delivery incoming — catch!',
  mt_got: 'Got it!!', mt_miss: 'Argh! Missed it…', mt_tok: "✦ {n}'s token", mt_lost: '−{n} ✦', mt_ring: '+3 ✦ bullseye!',
  mt_ouch1: 'Ow!', mt_ouch2: 'Who threw that?!', mt_ouch3: 'That was my FACE!',
  mt_gold: 'Why is everything turning GOLD?!', mt_bye: "Oh no… I'm turning into glitter…",
  mt_n_ido: 'Ido', mt_n_king: 'King Ido', mt_n_striker: 'Striker Ido', mt_n_captain: 'Captain Ido', mt_n_blaze: 'Blaze Ido', mt_n_astro: 'Astro Ido',
});
