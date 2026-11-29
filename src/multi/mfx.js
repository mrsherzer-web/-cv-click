/* Chapter 4 "THE BATTLE OF KATZIR": the effects + projectile library (MULTI_SPEC.md section C).
   MFX.init(ctx) -> fx (also ctx.fx). Everything is pooled and drawn in a handful of draw calls:
     glow   one instanced additive billboard set: flares, sparks (velocity-stretched), rings, motes, embers
     fire   one instanced set of premultiplied fire puffs (white-hot -> yellow -> orange -> embers -> soot; energy tints)
     smoke  one instanced set of lit smoke / dust puffs
     segs   one instanced set of camera-facing ribbons, rebuilt every frame: bolts, beams, lightning, trails
     ground one terrain-hugging mesh of polar discs: telegraphs, shock rings, scorch marks, glow pools, markers
     debris / missiles / balls / shards: one InstancedMesh each (only drawn while in use)
     + one small mesh per live portal, shield, jet and pickup.
   Colours are passed as sRGB hex (or THREE.Color) and converted here; energy is HDR-bright and additive, so the
   engine's bloom does the glow; without bloom (Heist.q 'low') the same shaders tone-map per fragment at a lower gain.

   Gameplay semantics (unchanged from the placeholder): a projectile moves dir * speed, looks ahead with ctx.ray
   (step + r), hits entities of the other team and the ground, applies ctx.hurt (or a radial blast when `splash`),
   then calls onHit(ent | null, x, y, z). */
const MFX = {
  fx: null,
  CAPS: {
    high: { k: 1, glow: 1500, fire: 420, smoke: 540, seg: 640, debris: 110, proj: 180, disc: 24 },
    med: { k: 0.75, glow: 1000, fire: 300, smoke: 380, seg: 460, debris: 70, proj: 150, disc: 18 },
    low: { k: 0.5, glow: 620, fire: 190, smoke: 230, seg: 320, debris: 40, proj: 120, disc: 12 },
  },

  /* ---------- procedural textures: pixels cached on the module, GPU objects per session ---------- */
  _rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; },
  // 2x2 atlas of billowing puffs: r = inner detail (drives the temperature / shading), a = density
  _puff() {
    if (this._puffPx) return this._puffPx;
    const S = 256, d = new Uint8Array(S * S * 4), R = this._rng(90210), P = new Float32Array(4096);
    for (let i = 0; i < 4096; i++) P[i] = R();
    const vn = (u, v) => {
      const iu = Math.floor(u), iv = Math.floor(v), fu = u - iu, fv = v - iv, a0 = iu & 63, a1 = (iu + 1) & 63, b0 = (iv & 63) * 64, b1 = ((iv + 1) & 63) * 64;
      const su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv), A = P[a0 + b0], B = P[a1 + b0], C = P[a0 + b1], D = P[a1 + b1];
      return A + (B - A) * su + (C - A) * sv + (A - B - C + D) * su * sv;
    };
    const fbm = (u, v) => vn(u, v) * 0.5 + vn(u * 2.03 + 17, v * 2.03) * 0.25 + vn(u * 4.1, v * 4.1 + 31) * 0.125 + vn(u * 8.3 + 5, v * 8.3) * 0.0625;
    const cl = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
    for (let cell = 0; cell < 4; cell++) {
      const ox = (cell & 1) * 128, oy = (cell >> 1) * 128, lobes = [[0, 0, 0.5]];
      for (let k = 0; k < 6; k++) { const a = R() * 6.283, r = 0.18 + R() * 0.2; lobes.push([Math.cos(a) * r, Math.sin(a) * r, 0.3 + R() * 0.16]); }
      for (let py = 0; py < 128; py++) for (let px = 0; px < 128; px++) {
        const u = (px + 0.5) / 64 - 1, v = (py + 0.5) / 64 - 1, rr = Math.hypot(u, v);
        let m = 0; for (const [lx, ly, lr] of lobes) { const q = 1 - ((u - lx) * (u - lx) + (v - ly) * (v - ly)) / (lr * lr); if (q > 0) m = Math.max(m, q * q); }
        const n = fbm(u * 2.6 + cell * 9.1 + 64, v * 2.6 + cell * 3.7 + 64), det = fbm(u * 6 + 40 + cell * 7, v * 6 + 11);
        let dens = m * (0.35 + 1.15 * n) - 0.1; dens *= cl((1 - rr) / 0.18); dens = cl(dens * 1.25);
        const o = ((oy + py) * S + ox + px) * 4;
        d[o] = Math.round(cl(det * 1.25 - 0.1) * 255); d[o + 1] = 255; d[o + 2] = 255; d[o + 3] = Math.round(dens * 255);
      }
    }
    return (this._puffPx = d);
  },
  // tileable noise: r = soft, g = finer, b = white
  _noise() {
    if (this._noisePx) return this._noisePx;
    const S = 128, d = new Uint8Array(S * S * 4), R = this._rng(4477);
    const lat = (per) => { const a = new Float32Array(per * per); for (let i = 0; i < a.length; i++) a[i] = R(); a.per = per; return a; };
    const vn = (A, u, v) => {
      const per = A.per; u *= per; v *= per; const iu = Math.floor(u), iv = Math.floor(v), fu = u - iu, fv = v - iv, su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv);
      const a0 = iu % per, a1 = (iu + 1) % per, b0 = (iv % per) * per, b1 = ((iv + 1) % per) * per, a = A[a0 + b0], b = A[a1 + b0], c = A[a0 + b1], e = A[a1 + b1];
      return a + (b - a) * su + (c - a) * sv + (a - b - c + e) * su * sv;
    };
    const A4 = lat(4), A8 = lat(8), A16 = lat(16), B8 = lat(8), B16 = lat(16), B32 = lat(32), B64 = lat(64), cl = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = (x + 0.5) / S, v = (y + 0.5) / S, o = (y * S + x) * 4;
      const r = vn(A4, u, v) * 0.5 + vn(A8, u, v) * 0.3 + vn(A16, u, v) * 0.2, g = vn(B8, u, v) * 0.4 + vn(B16, u, v) * 0.3 + vn(B32, u, v) * 0.2 + vn(B64, u, v) * 0.1;
      d[o] = Math.round(cl((r - 0.5) * 1.9 + 0.5) * 255); d[o + 1] = Math.round(cl((g - 0.5) * 2.0 + 0.5) * 255); d[o + 2] = Math.round(R() * 255); d[o + 3] = 255;
    }
    return (this._noisePx = d);
  },

  init(ctx) {
    if (this.fx) { try { this.fx.dispose(); } catch (e) { console.error(e); } }
    const T = ctx.T, H = ctx.H, scene = ctx.scene, self = this;
    const QN = H.q === 'low' ? 'low' : H.q === 'med' ? 'med' : 'high', CAP = this.CAPS[QN], QK = CAP.k;
    const rnd = Math.random, PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot;
    const g = new T.Group(); g.name = 'mfx'; scene.add(g);
    const disposables = [], own = (o) => { disposables.push(o); return o; }, drop = (o) => { const i = disposables.indexOf(o); if (i >= 0) disposables.splice(i, 1); o.dispose(); };
    let time = 0, dead = false, camX = 0, camY = 0, camZ = 0, camRX = 1, camRZ = 0, frame = 0;

    /* ---------- colours: sRGB in, linear triples out (cached) ---------- */
    const colCache = new Map(), tmpC = new T.Color();
    const linRaw = (c, def) => { if (c === undefined || c === null) c = def; if (c && c.isColor) c = c.getHex(); if (Array.isArray(c)) return c; tmpC.set(c).convertSRGBToLinear(); return [tmpC.r, tmpC.g, tmpC.b]; };
    // energy colours: linear + a saturation boost (ACES and a bright sky wash pastel hues out to white otherwise)
    const lin = (c, def) => {
      if (c === undefined || c === null) c = def; if (c && c.isColor) c = c.getHex(); if (Array.isArray(c)) return c;
      let a = colCache.get(c);
      if (!a) { if (colCache.size > 400) colCache.clear(); tmpC.set(c).convertSRGBToLinear(); const m = Math.max(tmpC.r, tmpC.g, tmpC.b, 1e-4), k = 0.7; a = [tmpC.r * (1 - k + k * tmpC.r / m), tmpC.g * (1 - k + k * tmpC.g / m), tmpC.b * (1 - k + k * tmpC.b / m)]; colCache.set(c, a); }
      return a;
    };
    const WHITE = [1, 1, 1], FIRE_C = lin(0xffa040), HOT_C = [1, 0.62, 0.22], EMBER = [1, 0.38, 0.08];
    const SOOT = [0.036, 0.033, 0.031], DARK = [0.105, 0.095, 0.085], GREY = [0.3, 0.29, 0.28], DUST = [0.5, 0.41, 0.29], PALE = [0.72, 0.72, 0.72];
    const fireLike = (c) => c[0] >= c[1] && c[1] >= c[2] * 0.9 && c[0] > c[2] * 1.6; // orange / yellow / red family -> real fire

    /* ---------- shared uniforms, textures, shader chunks ---------- */
    const U = { time: { value: 0 }, gain: { value: 1 }, px: { value: 0.002 } };
    const puffTex = own(new T.DataTexture(this._puff(), 256, 256, T.RGBAFormat)); puffTex.magFilter = T.LinearFilter; puffTex.minFilter = T.LinearMipmapLinearFilter; puffTex.generateMipmaps = true; puffTex.needsUpdate = true;
    const noiseTex = own(new T.DataTexture(this._noise(), 128, 128, T.RGBAFormat)); noiseTex.wrapS = noiseTex.wrapT = T.RepeatWrapping; noiseTex.magFilter = T.LinearFilter; noiseTex.minFilter = T.LinearMipmapLinearFilter; noiseTex.generateMipmaps = true; noiseTex.needsUpdate = true;
    const FOG = `uniform vec3 fogColor; uniform float fogNear; uniform float fogFar; uniform float fogDensity;
      float fogK(float d){
      #ifdef FOG_EXP2
        return 1.0 - exp(-fogDensity * fogDensity * d * d);
      #else
        return smoothstep(fogNear, fogFar, d);
      #endif
      }`;
    const OUT = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
    const fogU = () => ({ fogColor: { value: new T.Color(0xffffff) }, fogNear: { value: 1e5 }, fogFar: { value: 1e6 }, fogDensity: { value: 0 } });
    const ADD = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
    const PRE = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor };
    const shader = (o) => { const m = own(new T.ShaderMaterial(o)); m.userData.lin = true; return m; };
    const std = (o) => { const m = own(new T.MeshStandardMaterial(o)); m.userData.lin = true; return m; };

    /* ---------- instanced billboard sets ---------- */
    const makeSys = (N, stride, attrs, mat, order) => {
      const geo = own(new T.InstancedBufferGeometry());
      geo.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]);
      const data = new Float32Array(N * stride), ib = new T.InstancedInterleavedBuffer(data, stride, 1); ib.setUsage(T.DynamicDrawUsage);
      let off = 0; for (const [name, size] of attrs) { geo.setAttribute(name, new T.InterleavedBufferAttribute(ib, size, off)); off += size; }
      geo.instanceCount = 0;
      const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = order; mesh.visible = false; g.add(mesh);
      return { N, n: 0, w: 0, stride, data, ib, geo, mesh };
    };
    const upload = (S) => { const n = S.w; S.geo.instanceCount = n; S.mesh.visible = n > 0; if (n) { S.ib.updateRange.offset = 0; S.ib.updateRange.count = n * S.stride; S.ib.needsUpdate = true; } };
    const fields = (S, keys) => { S.keys = keys; for (const k of keys) S[k] = new Float32Array(S.N); return S; };
    const kill = (S, i) => { const j = --S.n; if (i === j) return; const K = S.keys; for (let q = 0; q < K.length; q++) { const a = S[K[q]]; a[i] = a[j]; } };

    /* glow: additive billboards. shape 0 soft dot, 1 streak (stretched along its velocity), 2 ring, 3 four-ray flare, 4 mote */
    const mGlow = shader(Object.assign({ fog: true, side: T.DoubleSide, uniforms: Object.assign({ uGain: U.gain, uPx: U.px }, fogU()),
      vertexShader: `attribute vec4 iA; attribute vec4 iC; attribute vec4 iV; uniform float uPx;
        varying vec2 vUv; varying vec4 vC; varying float vFogD;
        void main(){
          vec4 mv = modelViewMatrix * vec4(iA.xyz, 1.0);
          float s = max(iA.w, -mv.z * uPx);
          vec2 q = position.xy * s;
          if (iV.w > 0.0) {
            vec3 vv = (modelViewMatrix * vec4(iV.xyz, 0.0)).xyz; float sp = length(vv.xy);
            vec2 d = sp > 1e-4 ? vv.xy / sp : vec2(0.0, 1.0);
            q = d * (position.y * (s + sp * iV.w)) + vec2(-d.y, d.x) * (position.x * s);
          }
          mv.xy += q; gl_Position = projectionMatrix * mv;
          vUv = uv * 2.0 - 1.0; vC = iC; vFogD = -mv.z;
        }`,
      fragmentShader: `uniform float uGain; varying vec2 vUv; varying vec4 vC; varying float vFogD; ${FOG}
        void main(){
          vec2 p = vUv; float r2 = dot(p, p), sh = vC.a, a;
          if (sh < 0.5) a = max(0.0, exp(-r2 * 4.6) - 0.0101) + exp(-r2 * 34.0) * 0.7;
          else if (sh < 1.5) a = exp(-p.x * p.x * 9.0) * smoothstep(-1.0, 0.5, p.y) * (1.0 - smoothstep(0.7, 1.0, p.y)) * 1.3;
          else if (sh < 2.5) { float r = sqrt(r2); a = (exp(-pow((r - 0.8) * 10.0, 2.0)) + (1.0 - smoothstep(0.0, 0.8, r)) * 0.06) * (1.0 - smoothstep(0.92, 1.0, r)); }
          else if (sh < 3.5) { vec2 q = abs(p); a = (exp(-r2 * 9.0) + (exp(-q.x * 15.0) * (1.0 - q.y) + exp(-q.y * 15.0) * (1.0 - q.x)) * 0.5) * (1.0 - smoothstep(0.55, 1.0, max(q.x, q.y))); }
          else { a = 1.0 - smoothstep(0.0, 1.0, r2); a *= a * a; }
          float e = a * (1.0 - fogK(vFogD));
          gl_FragColor = vec4(vC.rgb * (e * uGain), clamp((e * max(vC.r, max(vC.g, vC.b)) - 0.9) * 0.6, 0.0, 0.9));${OUT}
        }` }, PRE));
    const G = fields(makeSys(CAP.glow, 12, [['iA', 4], ['iC', 4], ['iV', 4]], mGlow, 12), ['px', 'py', 'pz', 'vx', 'vy', 'vz', 't', 'life', 's0', 's1', 'cr', 'cg', 'cb', 'drag', 'grav', 'shape', 'str', 'floor']);
    // a simulated glow particle. c = linear rgb triple, gain = HDR multiplier
    const glow = (x, y, z, vx, vy, vz, life, s0, s1, c, gain, shape, drag, grav, str, floor) => {
      if (G.n >= G.N) return -1; const i = G.n++;
      G.px[i] = x; G.py[i] = y; G.pz[i] = z; G.vx[i] = vx; G.vy[i] = vy; G.vz[i] = vz; G.t[i] = 0; G.life[i] = life; G.s0[i] = s0; G.s1[i] = s1;
      G.cr[i] = c[0] * gain; G.cg[i] = c[1] * gain; G.cb[i] = c[2] * gain; G.drag[i] = drag || 0; G.grav[i] = grav || 0; G.shape[i] = shape || 0; G.str[i] = str || 0; G.floor[i] = floor === undefined ? -1e9 : floor;
      return i;
    };
    // an immediate glow sprite: lives for this frame only (call from inside fx.update)
    const spr = (x, y, z, size, c, gain, shape) => { if (G.w >= G.N) return; const o = G.w++ * 12, D = G.data; D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = size; D[o + 4] = c[0] * gain; D[o + 5] = c[1] * gain; D[o + 6] = c[2] * gain; D[o + 7] = shape || 0; D[o + 11] = 0; };
    const stepGlow = (dt) => {
      for (let i = G.n - 1; i >= 0; i--) {
        const t = (G.t[i] += dt); if (t >= G.life[i]) { kill(G, i); continue; }
        const dr = G.drag[i]; if (dr) { const k = Math.exp(-dr * dt); G.vx[i] *= k; G.vy[i] *= k; G.vz[i] *= k; }
        G.vy[i] -= G.grav[i] * dt; G.px[i] += G.vx[i] * dt; G.py[i] += G.vy[i] * dt; G.pz[i] += G.vz[i] * dt;
        if (G.py[i] < G.floor[i]) { G.py[i] = G.floor[i]; G.vy[i] *= -0.35; G.vx[i] *= 0.6; G.vz[i] *= 0.6; }
      }
      const D = G.data;
      for (let i = 0, o = 0; i < G.n; i++, o += 12) {
        const f = G.t[i] / G.life[i], sh = G.shape[i], a = sh === 2 ? (1 - f) * Math.sqrt(1 - f) : Math.min(1, f * 20) * (1 - f) * (1 - f), e = 1 - (1 - f) * (1 - f);
        D[o] = G.px[i]; D[o + 1] = G.py[i]; D[o + 2] = G.pz[i]; D[o + 3] = G.s0[i] + (G.s1[i] - G.s0[i]) * e;
        D[o + 4] = G.cr[i] * a; D[o + 5] = G.cg[i] * a; D[o + 6] = G.cb[i] * a; D[o + 7] = sh;
        D[o + 8] = G.vx[i]; D[o + 9] = G.vy[i]; D[o + 10] = G.vz[i]; D[o + 11] = G.str[i];
      }
      G.w = G.n;
    };

    /* fire + smoke puffs (premultiplied alpha: fire adds light AND hides what is behind it, so it reads at noon too) */
    const puffVS = `attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; uniform float uPull;
      varying vec2 vUv; varying vec4 vB; varying vec4 vC; varying vec2 vQ; varying float vFogD;
      void main(){
        vec4 mv = modelViewMatrix * vec4(iA.xyz, 1.0);
        float c = cos(iB.x), s = sin(iB.x); vec2 q = vec2(c * position.x - s * position.y, s * position.x + c * position.y);
        q.y *= 1.0 + 0.9 * step(7.5, iC.w); // flame tongues: upright and tall
        mv.xy += q * iA.w; mv.z += iA.w * uPull; // pulled toward the camera: big puffs cut less into the ground
        gl_Position = projectionMatrix * mv;
        float fr = mod(iC.w, 4.0);
        vUv = vec2(mod(fr, 2.0), floor(fr * 0.5)) * 0.5 + uv * 0.5;
        vB = iB; vC = iC; vQ = q; vFogD = -mv.z;
      }`;
    const mFire = shader(Object.assign({ fog: true, side: T.DoubleSide, uniforms: Object.assign({ uMap: { value: puffTex }, uPull: { value: 0.35 } }, fogU()), vertexShader: puffVS,
      // vB.y = temperature (0 white-hot .. 1 soot). The puffs are mostly opaque emitters: a stack of them saturates at
      // the brightest puff instead of adding up to a white blob, so the billows stay readable.
      fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying vec4 vB; varying vec4 vC; varying float vFogD; ${FOG}
        vec3 fireRamp(float k){
          if (k < 0.06) return mix(vec3(6.0, 4.4, 2.3), vec3(4.0, 1.95, 0.42), k / 0.06);
          if (k < 0.24) return mix(vec3(4.0, 1.95, 0.42), vec3(2.0, 0.6, 0.08), (k - 0.06) / 0.18);
          if (k < 0.5) return mix(vec3(2.0, 0.6, 0.08), vec3(0.8, 0.15, 0.03), (k - 0.24) / 0.26);
          if (k < 0.78) return mix(vec3(0.8, 0.15, 0.03), vec3(0.12, 0.04, 0.02), (k - 0.5) / 0.28);
          return mix(vec3(0.12, 0.04, 0.02), vec3(0.03, 0.026, 0.024), (k - 0.78) / 0.22);
        }
        vec3 tintRamp(float k, vec3 c){ // energy: white-hot -> the colour -> dim -> dark
          vec3 mid = c * 2.9 + 0.07;
          if (k < 0.12) return mix(c * 2.4 + 1.5, mid, k / 0.12);
          if (k < 0.5) return mix(mid, c * 0.9, (k - 0.12) / 0.38);
          if (k < 0.8) return mix(c * 0.9, c * 0.12, (k - 0.5) / 0.3);
          return mix(c * 0.12, vec3(0.03, 0.026, 0.03), (k - 0.8) / 0.2);
        }
        void main(){
          vec4 tx = texture2D(uMap, vUv);
          float a = tx.a * vB.w; if (a < 0.003) discard;
          float k = clamp(vB.y + (0.5 - tx.r) * (vC.w > 7.5 ? 0.26 : 0.5), 0.0, 1.0); // flame tongues: less mottled (no white-hot patches)
          bool tinted = mod(vC.w, 8.0) >= 3.5;
          vec3 col = (tinted ? tintRamp(k, vC.rgb) : fireRamp(k)) * vB.z * (0.6 + 0.8 * tx.r);
          float em = smoothstep(0.05, 0.6, tx.a) * vB.w; // the dense cores burn, the thin fringes are soot
          float op = tinted ? mix(0.5, 0.8, smoothstep(0.2, 0.8, k)) : mix(0.5, 0.9, smoothstep(0.1, 0.65, k));
          float f = 1.0 - fogK(vFogD);
          gl_FragColor = vec4(col * em * f, a * op * f);${OUT}
        }` }, PRE));
    const mSmoke = shader(Object.assign({ fog: true, side: T.DoubleSide, uniforms: Object.assign({ uMap: { value: puffTex }, uPull: { value: 0.3 }, uSun: { value: new T.Vector3(0.9, 0.85, 0.75) }, uAmb: { value: new T.Vector3(0.55, 0.58, 0.62) }, uGlow: { value: new T.Vector3(2.4, 0.75, 0.18) } }, fogU()), vertexShader: puffVS,
      // vC.rgb = albedo, vB.y = glow from the fire it was born in, vB.w = alpha; lit from above so the billows have volume
      fragmentShader: `uniform sampler2D uMap; uniform vec3 uSun; uniform vec3 uAmb; uniform vec3 uGlow; varying vec2 vUv; varying vec4 vB; varying vec4 vC; varying vec2 vQ; varying float vFogD; ${FOG}
        void main(){
          vec4 tx = texture2D(uMap, vUv);
          float a = tx.a * vB.w; if (a < 0.003) discard;
          float lit = clamp(0.5 + vQ.y * 1.15 + (tx.r - 0.5) * 0.8, 0.0, 1.0);
          vec3 c = vC.rgb * (uAmb + uSun * lit) * (0.75 + 0.5 * tx.r) + uGlow * vB.y * (0.35 + 0.65 * tx.r);
          c = mix(c, fogColor, fogK(vFogD) * 0.85);
          gl_FragColor = vec4(c * a, a);${OUT}
        }` }, PRE));
    const PK = ['px', 'py', 'pz', 'vx', 'vy', 'vz', 't', 'life', 's0', 's1', 'p1', 'p2', 'k1', 'am', 'drag', 'buoy', 'rot', 'rv', 'fr', 'cr', 'cg', 'cb', 'gy'];
    const K = fields(makeSys(CAP.smoke, 12, [['iA', 4], ['iB', 4], ['iC', 4]], mSmoke, 6), PK);
    const F = fields(makeSys(CAP.fire, 12, [['iA', 4], ['iB', 4], ['iC', 4]], mFire, 7), PK);
    const puff = (S, x, y, z, vx, vy, vz, life, s0, s1, p1, p2, k1, am, drag, buoy, c, tinted, tall) => {
      if (S.n >= S.N) return -1; const i = S.n++;
      S.px[i] = x; S.py[i] = y; S.pz[i] = z; S.vx[i] = vx; S.vy[i] = vy; S.vz[i] = vz; S.t[i] = 0; S.life[i] = life; S.s0[i] = s0; S.s1[i] = s1;
      S.p1[i] = p1; S.p2[i] = p2; S.k1[i] = k1; S.am[i] = am; S.drag[i] = drag; S.buoy[i] = buoy; S.rot[i] = tall ? (rnd() - 0.5) * 0.7 : rnd() * TAU; S.rv[i] = (rnd() - 0.5) * (tall ? 0.8 : 1.4); S.fr[i] = ((rnd() * 4) | 0) + (tinted ? 4 : 0) + (tall ? 8 : 0);
      S.cr[i] = c[0]; S.cg[i] = c[1]; S.cb[i] = c[2]; S.gy[i] = ctx.groundY(x, z);
      return i;
    };
    // fire: bright = brightness, t0 -> t1 = temperature over its life (0 white-hot .. 1 soot), tint = linear rgb for energy fire
    const fireP = (x, y, z, vx, vy, vz, life, s0, s1, bright, t0, t1, am, drag, buoy, tint, tall) => puff(F, x, y, z, vx, vy, vz, life, s0, s1, bright, t0, t1, am, drag, buoy, tint || WHITE, !!tint, tall);
    // smoke: tone = albedo triple, glw = early glow from the fire below
    const smokeP = (x, y, z, vx, vy, vz, life, s0, s1, tone, glw, am, drag, buoy) => puff(K, x, y, z, vx, vy, vz, life, s0, s1, 0, glw, 0, am, drag, buoy, tone, false);
    const wind = { x: 0.9, z: 0.35 };
    const stepPuffs = (S, dt, smoke) => {
      const wk = smoke ? 1 - Math.exp(-0.35 * dt) : 0;
      for (let i = S.n - 1; i >= 0; i--) {
        const t = (S.t[i] += dt); if (t >= S.life[i]) { kill(S, i); continue; }
        const dk = Math.exp(-S.drag[i] * dt);
        S.vx[i] = S.vx[i] * dk + (wind.x - S.vx[i]) * wk; S.vz[i] = S.vz[i] * dk + (wind.z - S.vz[i]) * wk; S.vy[i] = S.vy[i] * dk + S.buoy[i] * dt;
        S.px[i] += S.vx[i] * dt; S.py[i] += S.vy[i] * dt; S.pz[i] += S.vz[i] * dt;
        const floor = S.gy[i] + S.s0[i] * 0.22; if (S.py[i] < floor) { S.py[i] = floor; if (S.vy[i] < 0) S.vy[i] *= -0.2; }
        S.rot[i] += S.rv[i] * dt * (smoke ? 0.4 : 1);
      }
      const D = S.data;
      for (let i = 0, o = 0; i < S.n; i++, o += 12) {
        const f = S.t[i] / S.life[i], e = 1 - (1 - f) * (1 - f) * (1 - f);
        D[o] = S.px[i]; D[o + 1] = S.py[i]; D[o + 2] = S.pz[i]; D[o + 3] = S.s0[i] + (S.s1[i] - S.s0[i]) * e; D[o + 4] = S.rot[i];
        if (smoke) { D[o + 5] = S.p2[i] * Math.exp(-S.t[i] * 3.2); D[o + 6] = 0; D[o + 7] = S.am[i] * (f < 0.1 ? f / 0.1 : 1) * (f > 0.45 ? Math.max(0, (1 - f) / 0.55) : 1); }
        else { const k0 = S.p2[i]; D[o + 5] = k0 + f * (S.k1[i] - k0); D[o + 6] = S.p1[i]; D[o + 7] = S.am[i] * Math.min(1, f * 14) * (f < 0.5 ? 1 : 1 - (f - 0.5) * (f - 0.5) * 4); }
        D[o + 8] = S.cr[i]; D[o + 9] = S.cg[i]; D[o + 10] = S.cb[i]; D[o + 11] = S.fr[i];
      }
      S.w = S.n;
    };

    /* segs: camera-facing ribbons from P0 to P1, rebuilt every frame. style 0 bolt (bright head at P1, fading tail),
       1 beam (flowing energy + white-hot core), 2 lightning, 3 soft trail / halo */
    const mSeg = shader(Object.assign({ fog: true, side: T.DoubleSide, uniforms: Object.assign({ uNoise: { value: noiseTex }, uTime: U.time, uGain: U.gain, uPx: U.px }, fogU()),
      vertexShader: `attribute vec4 iP0; attribute vec4 iP1; attribute vec4 iC; attribute vec4 iD; attribute vec3 iT0; attribute vec3 iT1; uniform float uPx;
        varying vec2 vUv; varying vec4 vC; varying vec4 vD; varying vec3 vW; varying float vFogD; varying float vCh;
        void main(){
          vW = mix(iP0.xyz, iP1.xyz, position.y + 0.5);
          vec3 a = (modelViewMatrix * vec4(iP0.xyz, 1.0)).xyz, b = (modelViewMatrix * vec4(iP1.xyz, 1.0)).xyz;
          vec3 d = b - a; float L = length(d); vec3 dn = L > 1e-5 ? d / L : vec3(0.0, 1.0, 0.0);
          float tt = position.y + 0.5;
          vec3 c = mix(a, b, tt);
          float w = max(mix(iP0.w, iP1.w, tt), -c.z * uPx);
          // chains (trails) give the tangent at each end: neighbours share it, so their quads meet exactly at the joints
          float chain = iD.w; vec3 tv = dn;
          if (chain > 0.5) { vec3 tw = (modelViewMatrix * vec4(tt < 0.5 ? iT0 : iT1, 0.0)).xyz; float tl = length(tw); if (tl > 1e-4) tv = tw / tl; }
          vec3 side = cross(tv, normalize(c)); float sl = length(side); side = sl > 1e-4 ? side / sl : vec3(1.0, 0.0, 0.0);
          c += side * (position.x * w) + dn * (position.y * w * (1.0 - chain)); // single segments reach half a width past each end: soft caps
          vCh = chain;
          gl_Position = projectionMatrix * vec4(c, 1.0);
          vUv = vec2(position.x * 2.0, tt); vC = iC;
          vD = vec4(mix(iD.x, iD.y, tt), iD.z, (tt * L + position.y * w) / w, L / w); vFogD = -c.z;
        }`,
      fragmentShader: `uniform sampler2D uNoise; uniform float uTime; uniform float uGain; varying vec2 vUv; varying vec4 vC; varying vec4 vD; varying vec3 vW; varying float vFogD; varying float vCh; ${FOG}
        void main(){
          float u = vUv.x, st = vC.a, s = vD.z, Lw = vD.w, fg = 1.0 - fogK(vFogD);
          float cap = mix(clamp(s + 0.5, 0.0, 1.0) * clamp(Lw - s + 0.5, 0.0, 1.0), 1.0, vCh);
          if (st > 3.5) { // smoke ribbon (missile trails): noise anchored in the world so it does not slide
            float n = texture2D(uNoise, vW.xz * 0.11 + vW.y * 0.07 + vec2(u * 0.05, u * 0.04)).r, n2 = texture2D(uNoise, vW.zx * 0.31 + vW.y * 0.23 + vD.y + vec2(u * 0.17, -u * 0.13)).g; // u: variation across the ribbon too
            float al = clamp((1.0 - u * u) * (0.55 + 1.5 * n * n2) - 0.06, 0.0, 1.0) * vD.x * fg;
            gl_FragColor = vec4(mix(vC.rgb * (0.42 + 1.0 * n2), fogColor, (1.0 - fg) * 0.8) * al, al);${OUT}
            return;
          }
          float g1 = max(0.0, exp(-u * u * 3.6) - 0.0273), mx = max(vC.r, max(vC.g, vC.b));
          vec3 hot = mix(vC.rgb, vec3(mx), 0.55) * 1.3, col;
          if (st < 0.5) { float t = clamp(s / max(Lw, 0.001), 0.0, 1.0), k = t * t; col = vC.rgb * g1 * k + hot * exp(-u * u * 48.0) * k * k; }
          else if (st < 1.5) {
            float n = texture2D(uNoise, vec2(s * 0.12 - uTime * 2.5, vD.y)).r, n2 = texture2D(uNoise, vec2(s * 0.31 - uTime * 5.0, vD.y + 0.37)).g, wv = 1.0 + (n - 0.5) * 0.7;
            col = vC.rgb * max(0.0, exp(-u * u * 3.6 / (wv * wv)) - 0.0273) * (0.75 + 0.6 * n2) + hot * exp(-u * u * (60.0 + 50.0 * n)) * 1.5;
          }
          else if (st < 2.5) col = vC.rgb * g1 * 0.8 + hot * exp(-u * u * 40.0) * 1.7;
          else col = vC.rgb * (g1 + exp(-u * u * 24.0) * 0.6);
          col *= cap * vD.x * fg;
          gl_FragColor = vec4(col * uGain, clamp((max(col.r, max(col.g, col.b)) - 0.9) * 0.6, 0.0, 0.9));${OUT}
        }` }, PRE));
    const SG = makeSys(CAP.seg, 22, [['iP0', 4], ['iP1', 4], ['iC', 4], ['iD', 4], ['iT0', 3], ['iT1', 3]], mSeg, 11);
    const seg = (x0, y0, z0, w0, x1, y1, z1, w1, c, gain, style, a0, a1, seed) => {
      if (SG.w >= SG.N) return -1; const o = SG.w++ * 22, D = SG.data;
      D[o] = x0; D[o + 1] = y0; D[o + 2] = z0; D[o + 3] = w0; D[o + 4] = x1; D[o + 5] = y1; D[o + 6] = z1; D[o + 7] = w1;
      D[o + 8] = c[0] * gain; D[o + 9] = c[1] * gain; D[o + 10] = c[2] * gain; D[o + 11] = style; D[o + 12] = a0; D[o + 13] = a1; D[o + 14] = seed || 0; D[o + 15] = 0;
      return o;
    };
    // one link of a chain: T0 / T1 = the trail's tangent at each end (shared with the neighbouring links)
    const TG = new Float32Array(6);
    const link = (x0, y0, z0, w0, x1, y1, z1, w1, c, gain, style, a0, a1, seed) => { const o = seg(x0, y0, z0, w0, x1, y1, z1, w1, c, gain, style, a0, a1, seed); if (o < 0) return; const D = SG.data; D[o + 15] = 1; D[o + 16] = TG[0]; D[o + 17] = TG[1]; D[o + 18] = TG[2]; D[o + 19] = TG[3]; D[o + 20] = TG[4]; D[o + 21] = TG[5]; };

    /* ground: terrain-hugging polar discs in ONE mesh. mode 1 telegraph, 2 shock ring, 3 scorch, 4 glow pool, 5 marker ring */
    const ND = CAP.disc, DR = [0.3, 0.58, 0.82, 1], DSEG = QN === 'low' ? 28 : 40, DV = 1 + DR.length * DSEG;
    const gGeo = own(new T.BufferGeometry()), gPos = new Float32Array(ND * DV * 3), gUv = new Float32Array(ND * DV * 2), gId = new Float32Array(ND * DV), gIdx = [];
    for (let d = 0; d < ND; d++) {
      const b = d * DV; gId[b] = d;
      for (let r = 0; r < DR.length; r++) for (let s = 0; s < DSEG; s++) { const v = b + 1 + r * DSEG + s, a = s / DSEG * TAU; gUv[v * 2] = Math.cos(a) * DR[r]; gUv[v * 2 + 1] = Math.sin(a) * DR[r]; gId[v] = d; }
      for (let s = 0; s < DSEG; s++) { const s1 = (s + 1) % DSEG; gIdx.push(b, b + 1 + s1, b + 1 + s); for (let r = 0; r < DR.length - 1; r++) { const a0 = b + 1 + r * DSEG + s, a1 = b + 1 + r * DSEG + s1, b0 = a0 + DSEG, b1 = a1 + DSEG; gIdx.push(a0, a1, b1, a0, b1, b0); } }
    }
    const gPosA = new T.BufferAttribute(gPos, 3).setUsage(T.DynamicDrawUsage);
    gGeo.setAttribute('position', gPosA); gGeo.setAttribute('aUv', new T.BufferAttribute(gUv, 2)); gGeo.setAttribute('aId', new T.BufferAttribute(gId, 1)); gGeo.setIndex(gIdx);
    const gP = new Float32Array(ND * 4), gC = new Float32Array(ND * 4);
    const mGround = shader(Object.assign({ fog: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      uniforms: Object.assign({ uP: { value: gP }, uC: { value: gC }, uNoise: { value: noiseTex }, uTime: U.time, uGain: U.gain }, fogU()),
      vertexShader: `attribute vec2 aUv; attribute float aId; uniform vec4 uP[${ND}]; uniform vec4 uC[${ND}];
        varying vec2 vUv; varying vec4 vP; varying vec4 vC; varying float vFogD;
        void main(){ int i = int(aId + 0.5); vP = uP[i]; vC = uC[i]; vUv = aUv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vFogD = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D uNoise; uniform float uTime; uniform float uGain; varying vec2 vUv; varying vec4 vP; varying vec4 vC; varying float vFogD; ${FOG}
        void main(){
          float mode = vP.x, k = vP.y, r = length(vUv), ang = atan(vUv.y, vUv.x);
          if (mode < 0.5 || r > 1.0) discard;
          vec3 add = vec3(0.0); float dark = 0.0;
          if (mode < 1.5) { // telegraph: a rim of running dashes, a disc that fills from the centre, a hot leading edge
            float rim = smoothstep(0.895, 0.935, r) * (1.0 - smoothstep(0.975, 1.0, r));
            float dash = step(0.3, fract(ang * 2.5464791 + uTime * 0.5));
            float fill = 1.0 - smoothstep(k - 0.03, k + 0.004, r);
            float edge = exp(-pow((r - k) * 26.0, 2.0)) * step(0.02, k);
            float rip = 0.5 + 0.5 * sin(r * 34.0 + uTime * 7.0);
            float warn = smoothstep(0.8, 1.0, k), pulse = 0.72 + 0.28 * sin(uTime * (7.0 + 24.0 * k));
            float xh = (exp(-abs(vUv.x) * 60.0) + exp(-abs(vUv.y) * 60.0)) * (1.0 - smoothstep(0.1, 0.34, r));
            add = vC.rgb * (rim * (0.5 + 0.5 * dash) * (1.3 + warn) + fill * (0.13 + 0.1 * rip + 0.55 * warn * pulse) + edge * 1.2 + xh * 0.5 + 0.02) * pulse * 2.3;
            dark = 0.2 * (fill * 0.7 + rim);
          } else if (mode < 2.5) { // shock ring racing outward
            float w = mix(0.04, 0.15, k), d = (r - k) / w;
            add = vC.rgb * (exp(-d * d) * (r < k ? 1.0 : 0.5) + (1.0 - smoothstep(k - 0.5, k, r)) * 0.05) * 2.6;
          } else if (mode < 3.5) { // scorch (k = heat left in it)
            float n = texture2D(uNoise, vUv * 0.45 + vP.w).r, n2 = texture2D(uNoise, vUv * 1.3 + vP.w * 3.1).g;
            float rr = r + (n - 0.5) * 0.4, st = texture2D(uNoise, vec2(ang * 1.2732395, vP.w)).g;
            dark = (1.0 - smoothstep(0.2, 1.0, rr)) * (0.6 + 0.4 * n2) * mix(1.0, 0.45 + 1.0 * st, smoothstep(0.25, 0.9, r));
            dark = clamp(dark, 0.0, 0.88);
            add = vec3(2.2, 0.5, 0.06) * k * (1.0 - smoothstep(0.0, 0.6, rr)) * (0.1 + 0.7 * n2 * n2);
          } else if (mode < 4.5) { add = vC.rgb * max(0.0, exp(-r * r * 4.2) - 0.015); }
          else { // marker: a dashed ring that turns + a soft glow
            float ring = exp(-pow((r - 0.8) * 20.0, 2.0)) * (0.45 + 0.55 * step(0.5, fract(ang * 0.9549297 + uTime * 0.2)));
            add = vC.rgb * (ring * 1.7 + exp(-r * r * 5.0) * 0.3);
          }
          float al = vP.z * (1.0 - smoothstep(0.95, 1.0, r)) * (1.0 - fogK(vFogD));
          dark *= al;
          gl_FragColor = vec4(add * al * uGain + vec3(0.02, 0.016, 0.012) * dark, dark);${OUT}
        }` }, PRE));
    const gMesh = new T.Mesh(gGeo, mGround); gMesh.frustumCulled = false; gMesh.renderOrder = 2; gMesh.visible = false; g.add(gMesh);
    const discs = []; for (let i = 0; i < ND; i++) discs.push({ i, mode: 0, t: 0, dur: 1, k: 0, a: 1, x: 0, y: 0, z: 0, R: 1, h: null, fade: 0, seed: 0, flat: false });
    let gDirty0 = 1e9, gDirty1 = -1;
    const conform = (d, x, y, z, R, flat) => {
      d.x = x; d.y = y; d.z = z; d.R = R; d.flat = !!flat;
      const b = d.i * DV, lift = 0.07 + Math.min(0.2, R * 0.012); let o = b * 3;
      for (let v = 0; v < DV; v++, o += 3) { const px = x + gUv[(b + v) * 2] * R, pz = z + gUv[(b + v) * 2 + 1] * R; gPos[o] = px; gPos[o + 1] = flat ? y : ctx.groundY(px, pz) + lift; gPos[o + 2] = pz; }
      gDirty0 = Math.min(gDirty0, b * 3); gDirty1 = Math.max(gDirty1, (b + DV) * 3);
    };
    const PRIO = [0, 9, 2, 1, 1, 5]; // who may be evicted when the pool is full: scorch + pools first, telegraphs last
    const orphan = (d) => { const h = d.h; if (!h) return; if (h.disc === d) h.disc = null; if (h.glowDisc === d) h.glowDisc = null; d.h = null; };
    const disc = (mode, x, y, z, R, c, gain, dur, flat) => {
      let d = null; for (const q of discs) if (!q.mode) { d = q; break; }
      if (!d) { let bp = 99, bf = -1; for (const q of discs) { const p = PRIO[q.mode], f = q.t / q.dur; if (p < bp || (p === bp && f > bf)) { bp = p; bf = f; d = q; } } if (!d || bp > PRIO[mode]) return null; orphan(d); }
      d.mode = mode; d.t = 0; d.dur = dur || 1; d.k = 0; d.a = 1; d.h = null; d.fade = 0; d.seed = rnd();
      conform(d, x, y, z, R, flat);
      const o = d.i * 4; gC[o] = c[0] * gain; gC[o + 1] = c[1] * gain; gC[o + 2] = c[2] * gain; gC[o + 3] = R;
      return d;
    };
    const freeDisc = (d) => { if (!d || !d.mode) return; orphan(d); d.mode = 0; gP[d.i * 4] = 0; const b = d.i * DV * 3; gPos.fill(0, b, b + DV * 3); gDirty0 = Math.min(gDirty0, b); gDirty1 = Math.max(gDirty1, b + DV * 3); };
    const stepDiscs = (dt) => {
      let any = false;
      for (const d of discs) {
        if (!d.mode) continue; d.t += dt; const o = d.i * 4, f = d.t / d.dur; let k = d.k, a = d.a;
        if (d.mode === 2) { if (f >= 1) { freeDisc(d); continue; } k = 1 - (1 - f) * (1 - f) * (1 - f); a = (1 - f) * Math.sqrt(1 - f); }
        else if (d.mode === 3) { if (f >= 1) { freeDisc(d); continue; } k = Math.exp(-d.t * 1.6); a = f > 0.8 ? (1 - f) / 0.2 : 1; }
        else if (d.mode === 4 && d.dur < 1e8) { if (f >= 1) { freeDisc(d); continue; } a = d.a * (1 - f) * (1 - f); }
        else if (d.fade > 0) { d.fade -= dt; if (d.fade <= 0) { freeDisc(d); continue; } a *= Math.min(1, d.fade / 0.18); } // telegraphs / markers fading out after end()
        gP[o] = d.mode; gP[o + 1] = k; gP[o + 2] = a; gP[o + 3] = d.seed; any = true;
      }
      gMesh.visible = any;
      if (gDirty1 > gDirty0) { gPosA.updateRange.offset = gDirty0; gPosA.updateRange.count = gDirty1 - gDirty0; gPosA.needsUpdate = true; gDirty0 = 1e9; gDirty1 = -1; }
    };

    /* ---------- solid bits: debris chunks + projectile bodies (InstancedMesh each) ---------- */
    const m4 = new T.Matrix4(), qt = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), eu = new T.Euler(), UP = new T.Vector3(0, 1, 0), DOWN = new T.Vector3(0, -1, 0), tc = new T.Color();
    const inst = (geo, mat, n) => { const m = new T.InstancedMesh(own(geo), mat, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.setColorAt(0, tc.setRGB(1, 1, 1)); m.instanceColor.setUsage(T.DynamicDrawUsage); m.cap = n; m.count = 0; m.frustumCulled = false; m.visible = false; g.add(m); return m; };
    const DN = CAP.debris, DK = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'ax', 'ay', 'az', 'wx', 'wy', 'wz', 'sx', 'sy', 'sz', 't', 'life', 'gy', 'tr', 'cr', 'cg', 'cb'];
    const DB = fields({ N: DN, n: 0 }, DK); DB.mesh = inst(new T.DodecahedronGeometry(0.17, 0), std({ color: 0xffffff, roughness: 0.8, metalness: 0.2, flatShading: true }), DN);
    const METAL = [0.035, 0.035, 0.04], DIRT = [0.24, 0.18, 0.11], TILE = [0.42, 0.12, 0.06], STONE = [0.33, 0.31, 0.27];
    const chunk = (x, y, z, vx, vy, vz, c, s, hot) => {
      if (DB.n >= DN) return; const i = DB.n++;
      DB.x[i] = x; DB.y[i] = y; DB.z[i] = z; DB.vx[i] = vx; DB.vy[i] = vy; DB.vz[i] = vz; DB.ax[i] = rnd() * 6; DB.ay[i] = rnd() * 6; DB.az[i] = rnd() * 6;
      DB.wx[i] = (rnd() - 0.5) * 16; DB.wy[i] = (rnd() - 0.5) * 16; DB.wz[i] = (rnd() - 0.5) * 16; DB.sx[i] = (0.5 + rnd() * 1.3) * s; DB.sy[i] = (0.35 + rnd() * 0.8) * s; DB.sz[i] = (0.5 + rnd() * 1.4) * s;
      DB.t[i] = 0; DB.life[i] = 4.5 + rnd() * 3; DB.gy[i] = ctx.groundY(x, z) + 0.08; DB.tr[i] = hot ? 0 : 99; const j = 0.75 + rnd() * 0.5; DB.cr[i] = c[0] * j; DB.cg[i] = c[1] * j; DB.cb[i] = c[2] * j;
    };
    const stepDebris = (dt) => {
      const m = DB.mesh; if (!DB.n) { m.count = 0; m.visible = false; return; }
      for (let i = DB.n - 1; i >= 0; i--) {
        const t = (DB.t[i] += dt); if (t >= DB.life[i]) { kill(DB, i); continue; }
        if (((i + frame) & 3) === 0) DB.gy[i] = ctx.groundY(DB.x[i], DB.z[i]) + 0.08;
        const gy = DB.gy[i];
        if (DB.y[i] > gy || DB.vy[i] > 0) {
          DB.vy[i] -= 15 * dt; DB.x[i] += DB.vx[i] * dt; DB.y[i] += DB.vy[i] * dt; DB.z[i] += DB.vz[i] * dt;
          DB.ax[i] += DB.wx[i] * dt; DB.ay[i] += DB.wy[i] * dt; DB.az[i] += DB.wz[i] * dt;
          if (DB.y[i] < gy) { DB.y[i] = gy; if (DB.vy[i] < -2.5) { DB.vy[i] *= -0.32; DB.vx[i] *= 0.55; DB.vz[i] *= 0.55; DB.wx[i] *= 0.5; DB.wy[i] *= 0.5; DB.wz[i] *= 0.5; } else { DB.vy[i] = 0; DB.vx[i] = 0; DB.vz[i] = 0; } }
          // burning chunks trail fire and smoke for their first second
          if (t < 1.1 && DB.tr[i] < 50 && (DB.tr[i] -= dt) <= 0 && K.n < K.N * 0.75) { DB.tr[i] = 0.07; smokeP(DB.x[i], DB.y[i], DB.z[i], 0, 0.6, 0, 0.9 + rnd() * 0.5, 0.3, 1.4, DARK, 0.7, 0.5 * (1 - t / 1.1), 1.5, 0.8); if (t < 0.7) fireP(DB.x[i], DB.y[i], DB.z[i], 0, 0.5, 0, 0.24, 0.45, 0.95, 0.9, 0.2, 0.85, 0.85, 2, 1); }
        } else if (DB.y[i] < gy) DB.y[i] = gy;
      }
      for (let i = 0; i < DB.n; i++) {
        const k = Math.min(1, (DB.life[i] - DB.t[i]) / 0.8);
        m4.compose(v1.set(DB.x[i], DB.y[i], DB.z[i]), qt.setFromEuler(eu.set(DB.ax[i], DB.ay[i], DB.az[i])), v2.set(DB.sx[i] * k, DB.sy[i] * k, DB.sz[i] * k)); m.setMatrixAt(i, m4); m.setColorAt(i, tc.setRGB(DB.cr[i], DB.cg[i], DB.cb[i]));
      }
      m.count = DB.n; m.visible = true; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
    };
    // projectile bodies: a missile (points +y), a football, a crystal shard (points +y)
    const merge = (list) => { // tiny geometry merge (positions + normals + optional vertex colours)
      const P = [], Nn = [], Cc = []; let col = false;
      for (const [geo, mat, c] of list) { const q = geo.index ? geo.toNonIndexed() : geo; if (mat) q.applyMatrix4(mat); const p = q.attributes.position, n = q.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); Nn.push(n.getX(i), n.getY(i), n.getZ(i)); if (c) { col = true; Cc.push(c[0], c[1], c[2]); } else Cc.push(1, 1, 1); } geo.dispose(); if (q !== geo) q.dispose(); }
      const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); if (col) o.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); return o;
    };
    const tr = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z);
    const missileGeo = merge([[new T.CylinderGeometry(0.5, 0.5, 2.6, 8), null, [0.5, 0.52, 0.56]], [new T.ConeGeometry(0.5, 1.2, 8), tr(0, 1.9, 0), [0.9, 0.9, 0.92]], [new T.CylinderGeometry(0.52, 0.52, 0.35, 8), tr(0, 0.75, 0), [1.6, 0.5, 0.2]],
      [new T.BoxGeometry(2.0, 0.9, 0.08), tr(0, -1.0, 0), [0.2, 0.2, 0.22]], [new T.BoxGeometry(0.08, 0.9, 2.0), tr(0, -1.0, 0), [0.2, 0.2, 0.22]]]);
    const ballGeo = (() => {
      const q0 = new T.IcosahedronGeometry(1, 3), q = q0.index ? q0.toNonIndexed() : q0, p = q.attributes.position, c = new Float32Array(p.count * 3), t = (1 + Math.sqrt(5)) / 2;
      const vs = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => { const l = hyp(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; });
      for (let f = 0; f < p.count; f += 3) { const cx = (p.getX(f) + p.getX(f + 1) + p.getX(f + 2)) / 3, cy = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3, cz = (p.getZ(f) + p.getZ(f + 1) + p.getZ(f + 2)) / 3, l = hyp(cx, cy, cz); let best = -1; for (const v of vs) best = Math.max(best, (cx * v[0] + cy * v[1] + cz * v[2]) / l); const k = best > 0.93 ? 0.03 : 0.9; for (let j = 0; j < 9; j++) c[f * 3 + j] = k; }
      q.setAttribute('color', new T.BufferAttribute(c, 3)); q.setAttribute('normal', new T.BufferAttribute(p.array.slice(), 3)); if (q !== q0) q0.dispose(); return q;
    })();
    const shardGeo = new T.OctahedronGeometry(1, 0); shardGeo.scale(0.42, 1.6, 0.42);
    const basic = (() => { const m = own(new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); m.userData.lin = true; return m; })();
    const BODY = {
      missile: inst(missileGeo, std({ color: 0xffffff, roughness: 0.45, metalness: 0.5, vertexColors: true }), 48),
      ball: inst(ballGeo, std({ color: 0xffffff, roughness: 0.55, metalness: 0, vertexColors: true }), 16),
      shard: inst(shardGeo, basic, 64),
    };
    for (const k in BODY) BODY[k].n = 0;
    // one body instance; `qt` must hold its orientation
    const body = (m, x, y, z, s, r, gg, b) => { if (m.n >= m.cap) return; m4.compose(v1.set(x, y, z), qt, v2.set(s, s, s)); m.setMatrixAt(m.n, m4); m.setColorAt(m.n, tc.setRGB(r, gg, b)); m.n++; };
    const flushBodies = () => { for (const k in BODY) { const m = BODY[k]; m.count = m.n; m.visible = m.n > 0; if (m.n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } m.n = 0; } };

    /* ---------- the flash light of the newest blast (kept in the scene from the start: no recompiles later) ---------- */
    const light = QN === 'low' ? null : new T.PointLight(0xffa04a, 0, 60, 2); if (light) { light.position.set(0, -200, 0); g.add(light); }
    let lightT = -1, lightP = 0, lightDur = 1;
    // screen flash for the no-bloom path (H.doFlash only exists in the post pipeline)
    const mFlash = shader({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uC: { value: new T.Vector4(1, 1, 1, 0) } },
      vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform vec4 uC; void main(){ gl_FragColor = uC; }' });
    const flashQuad = new T.Mesh(own(new T.PlaneGeometry(2, 2)), mFlash); flashQuad.frustumCulled = false; flashQuad.renderOrder = 999; flashQuad.visible = false; g.add(flashQuad);

    /* ---------- scene light probe: smoke is lit by whatever sun / sky the world set up ---------- */
    let relightT = 0; const smokeLit = [0.8, 0.8, 0.8];
    const relight = () => {
      let sun = null, hemi = null, amb = null;
      const scan = (o, d) => { for (const c of o.children) { if (c.isDirectionalLight) { if (!sun || c.intensity > sun.intensity) sun = c; } else if (c.isHemisphereLight) hemi = c; else if (c.isAmbientLight) amb = c; else if (d < 2 && c !== g && c.children.length && !c.isMesh) scan(c, d + 1); } };
      scan(scene, 0);
      const S = mSmoke.uniforms.uSun.value, A = mSmoke.uniforms.uAmb.value;
      if (sun) S.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(sun.intensity * 0.6); else S.set(0.9, 0.85, 0.75);
      A.set(0, 0, 0); if (hemi) A.set((hemi.color.r + hemi.groundColor.r) * 0.5, (hemi.color.g + hemi.groundColor.g) * 0.5, (hemi.color.b + hemi.groundColor.b) * 0.5).multiplyScalar(hemi.intensity);
      if (amb) { A.x += amb.color.r * amb.intensity; A.y += amb.color.g * amb.intensity; A.z += amb.color.b * amb.intensity; }
      if (!hemi && !amb) A.set(0.55, 0.58, 0.62);
      const al = (A.x + A.y + A.z) / 3; A.set(al + (A.x - al) * 0.35, al + (A.y - al) * 0.35, al + (A.z - al) * 0.35);
      smokeLit[0] = 0.7 * (A.x + S.x * 0.6); smokeLit[1] = 0.7 * (A.y + S.y * 0.6); smokeLit[2] = 0.71 * (A.z + S.z * 0.6);
    };

    /* ---------- sound (distance + pan from the camera; missing chapter-4 names fall back to stock ones) ---------- */
    const lastSnd = Object.create(null);
    const snd = (name, fb, x, y, z, vol, inten, gap) => {
      const A = window.HAudio; if (!A || !A.sfx) return;
      if (lastSnd[name] !== undefined && time - lastSnd[name] < (gap || 0.05) && time >= lastSnd[name]) return; lastSnd[name] = time;
      const dx = x - camX, dy = y - camY, dz = z - camZ, d = hyp(dx, dy, dz), v = vol * clamp(1.15 - d / 260, 0.1, 1); if (v < 0.03) return;
      const n = A.sfxNames && A.sfxNames.indexOf(name) >= 0 ? name : fb; if (!n) return;
      A.sfx(n, { vol: v, intensity: inten === undefined ? 0.7 : inten, pan: clamp((dx * camRX + dz * camRZ) / (d || 1), -1, 1) * 0.8, far: clamp(d / 220, 0, 1) });
    };

    const jobs = [], job = (delay, fn) => { jobs.push({ t: delay, fn }); };
    const tmpOut = [];
    const TEAM_FOES = { good: 'bad', bad: ['good', 'town'] };
    const blast = (x, y, z, R, dmg, team, owner) => {
      const teams = Array.isArray(team) ? team : [team]; let n = 0;
      for (const tm of teams) { const list = ctx.inSphere(tm, x, y, z, R, tmpOut).slice(); for (const e of list) if (e !== owner && ctx.hurt(e, dmg, { kind: 'blast', x, y, z, src: owner || null }) > 0) n++; }
      return n;
    };
    const dCamOf = (x, y, z) => hyp(x - camX, y - camY, z - camZ);

    /* ================================================================ the handles ================================================================ */
    const NOP = () => {};
    const handle = (o) => Object.assign({ group: null, k: 0, alive: true, open: NOP, close() { this.end(); }, set: NOP, hit: NOP, end() { this.alive = false; }, dispose() { this.end(); } }, o);
    const projs = [], beams = [], bolts = [], boltPool = [], trails = [], emitters = [], portals = [], shields = [], jets = [], pickups = [], teles = [];
    const TRAIL_N = 20;

    /* ---------- small composite effects ---------- */
    // a burst of velocity-stretched sparks that fall and bounce
    const sparks = (x, y, z, n, c, sp, nx, ny, nz, gain) => {
      const gy = ctx.groundY(x, z) + 0.04; sp = sp || 9; gain = gain || 3.2;
      for (let k = 0; k < n; k++) {
        let dx = rnd() * 2 - 1, dy = rnd() * 2 - 1, dz = rnd() * 2 - 1; const l = hyp(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
        if (nx !== undefined) { dx += nx * 0.9; dy += ny * 0.9; dz += nz * 0.9; }
        const s = sp * (0.35 + rnd() * 0.85);
        glow(x, y, z, dx * s, dy * s + sp * 0.25, dz * s, 0.35 + rnd() * 0.55, 0.07 + rnd() * 0.06, 0.03, c, gain * (0.7 + rnd() * 0.6), 1, 1.1, 13, 0.035, gy);
      }
    };
    // ground dust: a ring of low puffs racing outward (landings, shock fronts) or a loose cloud
    const dust = (x, y, z, o) => {
      o = o || {}; const s = o.size || 1, n = Math.max(2, Math.round((o.n || 8) * QK)), tone = o.color !== undefined ? linRaw(o.color) : DUST, ring = o.ring !== false, gy = ctx.groundY(x, z), sp = (o.speed || 6) * Math.sqrt(s);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU + rnd() * 0.6, v = ring ? sp * (0.7 + rnd() * 0.6) : sp * rnd() * 0.5, r0 = ring ? 0.4 * s : rnd() * 0.6 * s;
        smokeP(x + Math.cos(a) * r0, (ring ? gy : y) + 0.35 * s, z + Math.sin(a) * r0, Math.cos(a) * v, 0.3 + rnd() * (ring ? 0.8 : 1.6), Math.sin(a) * v, (1.2 + rnd() * 0.9) * (0.7 + 0.3 * s), 0.8 * s, (2.6 + rnd() * 1.4) * s, tone, 0, o.alpha || 0.5, 2.4, 0.25);
      }
    };
    // the hit of a non-explosive projectile: flare + ring + sparks thrown back along the shot (+ dust off the ground)
    const impact = (x, y, z, c, s, dx, dy, dz, ground, kind) => {
      s = s || 1; const far = dCamOf(x, y, z) > 120;
      glow(x, y, z, 0, 0, 0, 0.13, 2.2 * s, 0.6 * s, c, 3.2, 3); glow(x, y, z, 0, 0, 0, 0.2, 1.2 * s, 2.6 * s, c, 1.4, 0);
      if (!far) { glow(x, y, z, 0, 0, 0, 0.24, 0.4 * s, 2.8 * s, c, 2.2, 2); sparks(x, y, z, Math.round((5 + 4 * s) * QK), c, 6 + 3 * s, -(dx || 0), -(dy || 0) + 0.4, -(dz || 0)); }
      if (ground && !far) { dust(x, y, z, { size: 0.45 * s, n: 3, ring: false, alpha: 0.4 }); if (kind === 'ball') dust(x, y, z, { size: 0.6 * s, n: 5 }); }
    };

    const fx = this.fx = ctx.fx = {
      group: g, shakeAmt: 0, projectiles: projs, wind, quality: QN, caps: CAP, demo: null,

      /* ---------- projectiles ---------- */
      shoot(o) {
        let dx = o.dx, dy = o.dy, dz = o.dz;
        if (dx === undefined) { dx = o.tx - o.x; dy = o.ty - o.y; dz = o.tz - o.z; }
        const l = hyp(dx, dy, dz) || 1, kind = o.kind || 'bolt';
        const p = { x: o.x, y: o.y, z: o.z, dx: dx / l, dy: dy / l, dz: dz / l, speed: o.speed || 60, team: o.team || 'good', dmg: o.dmg === undefined ? 10 : o.dmg, r: o.r || 0.35, life: o.life || 3, homing: o.homing || null, turn: o.turn || 4,
          gravity: o.gravity || 0, splash: o.splash || 0, onHit: o.onHit, owner: o.owner, kind, alive: true,
          color: o.color === undefined ? (kind === 'flame' ? 0xff9a3c : kind === 'missile' ? 0xffb060 : 0x7fd6ff) : o.color, size: o.size || (kind === 'orb' ? 0.45 : kind === 'flame' ? 0.5 : kind === 'bolt' ? 0.18 : 0.22),
          accel: o.accel || 0, maxSpeed: o.maxSpeed || 0, arm: o.arm || 0, t: 0, seed: rnd(), et: 0, col: null, trail: null, _hitting: false, _refl: false };
        p.col = lin(p.color);
        while (projs.length >= CAP.proj) { const old = projs.shift(); old.alive = false; if (old.trail) { old.trail.end(); old.trail = null; } }
        projs.push(p);
        if (kind === 'missile' && o.trail !== false) p.trail = fx.trail(p, { smoke: true, width: p.size * 3, len: 32, life: 1.2 });
        if (o.muzzle !== false && dCamOf(p.x, p.y, p.z) < 140) glow(p.x, p.y, p.z, 0, 0, 0, 0.07, 1.5 * Math.sqrt(p.size / 0.18), 0.5, p.col, 4, 3);
        return p;
      },
      // turn a projectile around (call it from the target's onHit while the shot is being resolved: a parry).
      // o = { team, owner, target (entity to home on; default: the old owner), speedK 1.4, dmgK 2, color }
      reflect(p, o) {
        if (!p || !p.alive) return null; o = o || {};
        const tgt = o.target !== undefined ? o.target : (p.owner && p.owner.alive ? p.owner : null);
        p.team = o.team || (p.team === 'bad' ? 'good' : 'bad'); p.owner = o.owner || null;
        if (tgt) { const dx = tgt.x - p.x, dy = tgt.y - p.y, dz = tgt.z - p.z, l = hyp(dx, dy, dz) || 1; p.dx = dx / l; p.dy = dy / l; p.dz = dz / l; p.homing = o.homing === false ? null : tgt; p.turn = Math.max(p.turn, 6); }
        else { p.dx = -p.dx; p.dy = -p.dy; p.dz = -p.dz; p.homing = null; }
        p.speed *= o.speedK || 1.4; p.dmg *= o.dmgK || 2; p.life = 3; p.gravity = 0; if (o.color !== undefined) { p.color = o.color; p.col = lin(o.color); }
        if (p._hitting) p._refl = true;
        glow(p.x, p.y, p.z, 0, 0, 0, 0.18, 3.2, 0.8, p.col, 6, 3); glow(p.x, p.y, p.z, 0, 0, 0, 0.3, 0.5, 4.5, p.col, 2.5, 2); sparks(p.x, p.y, p.z, Math.round(10 * QK), p.col, 10, p.dx, p.dy, p.dz);
        return p;
      },

      /* ---------- continuous beam: the caller moves it every frame and applies the damage ---------- */
      beam(o) {
        o = o || {};
        const h = handle({ width: o.width || 0.3, color: o.color === undefined ? 0xb48cff : o.color, power: 1, on: false, hitOn: true, soft: !!o.soft, sparks: o.sparks !== false, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0, seed: rnd(), et: 0, fade: 0,
          set(x0, y0, z0, x1, y1, z1, hit) { this.x0 = x0; this.y0 = y0; this.z0 = z0; this.x1 = x1; this.y1 = y1; this.z1 = z1; this.on = true; this.hitOn = hit !== false; },
          hide() { this.on = false; },
          end() { if (!this.alive) return; this.alive = false; this.fade = 0.14; } });
        beams.push(h); return h;
      },

      /* ---------- explosion ---------- */
      explode(x, y, z, o) {
        o = o || {};
        const P = clamp(o.power || 1, 0.3, 4), pw = Math.pow(P, 0.75) * 0.85, sq = Math.sqrt(P), c = lin(o.color, 0xffb347), tint = fireLike(c) ? null : c, fc = tint || HOT_C;
        const gy = ctx.groundY(x, z), air = y - gy > 2.2 + 1.6 * pw, dC = dCamOf(x, y, z), lod = (dC > 190 ? 0.5 : dC > 100 ? 0.75 : 1) * QK;
        // 1. the flash: one white-hot puff for a few frames + a coloured flare that blooms
        fireP(x, y + 0.4 * pw, z, 0, 0.5, 0, 0.12, 2.0 * pw, 5.2 * pw, 1, 0, 0.22, 0.9, 0, 0, tint);
        glow(x, y + 0.4 * pw, z, 0, 0, 0, 0.14 + 0.03 * P, 6 * pw, 3 * pw, fc, 2.2, 3); glow(x, y + 0.4 * pw, z, 0, 0, 0, 0.28 + 0.06 * P, 5 * pw, 10 * pw, fc, 0.5, 0);
        // 2. the fireball: billowing puffs pushed out of a small core (drag makes them stall and roll), rising and cooling
        const nF = Math.round((10 + 9 * P) * lod);
        for (let k = 0; k < nF; k++) {
          let dx = rnd() * 2 - 1, dy = air ? rnd() * 2 - 0.8 : rnd() * 0.9 + 0.1, dz = rnd() * 2 - 1; const L = hyp(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
          const sp = (3 + rnd() * 8) * pw, r0 = rnd() * 0.7 * pw, s0 = (1.0 + rnd() * 1.3) * pw, core = k < nF * 0.3;
          fireP(x + dx * r0, y + 0.3 + dy * r0, z + dz * r0, dx * sp * (core ? 0.5 : 1), dy * sp * 0.75 + 1.5 + rnd() * 2, dz * sp * (core ? 0.5 : 1),
            (0.55 + rnd() * 0.6) * (0.75 + 0.25 * P), s0, s0 * (1.9 + rnd() * 1.1), 0.85 + rnd() * 0.3, core ? 0.02 + rnd() * 0.05 : 0.07 + rnd() * 0.12, 1.0 + rnd() * 0.08, 0.95, 3.4, 3 + rnd() * 2, tint);
        }
        // flame tongues licking out sideways
        for (let k = 0, nT = Math.round((2 + 2.5 * P) * lod); k < nT; k++) { const a = rnd() * TAU, sp = (9 + rnd() * 9) * sq; fireP(x, y + 0.4, z, Math.cos(a) * sp, (air ? rnd() * 8 - 4 : 2 + rnd() * 4), Math.sin(a) * sp, 0.3 + rnd() * 0.25, 0.6 * pw, 2.2 * pw, 1.05, 0.05, 0.75, 0.9, 5.5, 2, tint); }
        // low, slow puffs that keep the fireball rooted where it went off
        for (let k = 0, nL = Math.round((3 + 2 * P) * lod); k < nL; k++) { const a = rnd() * TAU, sp = (1 + rnd() * 2.5) * sq; fireP(x + Math.cos(a) * 0.5 * pw, y + (air ? 0 : 0.2) + rnd() * 0.5 * pw, z + Math.sin(a) * 0.5 * pw, Math.cos(a) * sp, air ? (rnd() - 0.5) * 2 : 0.4 + rnd(), Math.sin(a) * sp, 0.7 + rnd() * 0.5, 1.1 * pw, (1.9 + rnd() * 0.8) * pw, 0.9, 0.1 + rnd() * 0.1, 1.05, 0.95, 2.2, 1.1, tint); }
        // the big ones keep rolling: late puffs boil up out of the top of the fireball
        if (P >= 1.4) for (let k = 0, nR = Math.round((P - 0.8) * 4 * lod); k < nR; k++) job(0.1 + k * 0.06, () => { const a = rnd() * TAU, r = rnd() * pw; fireP(x + Math.cos(a) * r, y + 1.2 * pw + rnd() * pw, z + Math.sin(a) * r, Math.cos(a) * 1.5, 4 + rnd() * 3, Math.sin(a) * 1.5, 0.7 + rnd() * 0.5, 1.6 * pw, (3.4 + rnd() * 1.5) * pw, 0.85, 0.16 + rnd() * 0.1, 1.05, 0.9, 1.5, 3, tint); });
        // 3. smoke: born hidden inside the fireball (glowing from it), billows out and climbs
        if (o.smoke !== false) {
          const nS = Math.round((tint ? 3 + 4 * P : 6 + 10 * P) * lod), tone = tint ? GREY : DARK;
          for (let k = 0; k < nS; k++) { const a = rnd() * TAU, r = rnd() * 1.2 * pw, sp = (1.5 + rnd() * 3.5) * sq; const low = k % 3 === 0; smokeP(x + Math.cos(a) * r, y + (low ? 0.3 : 0.8 + rnd() * 1.5 * pw), z + Math.sin(a) * r, Math.cos(a) * sp, (low ? 0.5 + rnd() : 1.2 + rnd() * 2.6) * sq, Math.sin(a) * sp, (3.0 + rnd() * 2.8) * (0.8 + 0.2 * P), (1.8 + rnd()) * pw, (5 + rnd() * 4) * pw, rnd() < 0.3 ? SOOT : tone, tint ? 0.3 : 1, 0.78, 1.3, low ? 0.15 + rnd() * 0.25 : 0.45 + rnd() * 0.65); }
          if (P >= 1.9 && !tint) for (let k = 0, nC = Math.round(8 * lod); k < nC; k++) job(k * 0.07, () => smokeP(x + (rnd() - 0.5) * 2, y + 1.5, z + (rnd() - 0.5) * 2, (rnd() - 0.5) * 1.5, 5 + rnd() * 4, (rnd() - 0.5) * 1.5, 5.5 + rnd() * 3, 2.5 * pw, (7 + rnd() * 4) * pw, DARK, 0.8, 0.82, 0.55, 0.5));
        }
        // 4. on the ground: a dust ring racing outward, a shock ring, a scorch mark, a pool of light
        if (!air) {
          for (let k = 0, nD = Math.round(6 * P * lod); k < nD; k++) { const a = (k / nD) * TAU + rnd() * 0.5, sp = (9 + rnd() * 6) * sq; smokeP(x + Math.cos(a), gy + 0.6, z + Math.sin(a), Math.cos(a) * sp, 0.4 + rnd(), Math.sin(a) * sp, 1.4 + rnd() * 0.9, 1.2 * pw, 4.2 * pw, DUST, 0.25, 0.42, 2.6, 0.25); }
          if (o.shock !== false) disc(2, x, gy, z, 5 + 6.5 * P, fc, 0.8, 0.42 + 0.12 * P);
          if (o.scorch !== false && dC < 220) disc(3, x, gy, z, 2.2 + 2.4 * P, WHITE, 1, 16);
          if (QN !== 'low') disc(4, x, gy, z, 7 + 6 * P, fc, 0.45, 0.5 + 0.3 * P);
        }
        if (o.shock !== false) glow(x, y + 0.6 * pw, z, 0, 0, 0, 0.3, 2 * pw, (9 + 7 * P) * 0.85, tint || [1, 0.85, 0.7], 0.6, 2); // the air ring, facing the camera
        // 5. debris + sparks + embers
        if (o.debris !== false && dC < 170) {
          const dc = o.debris === 'metal' || (air && o.debris === undefined) ? METAL : o.debris === 'roof' ? TILE : o.debris === 'stone' ? STONE : DIRT, nB = Math.round((3 + 5 * P) * lod);
          for (let k = 0; k < nB; k++) { const a = rnd() * TAU, sp = (5 + rnd() * 9) * sq; chunk(x, y + 0.4, z, Math.cos(a) * sp, (air ? rnd() * 10 - 2 : 6 + rnd() * 9) * sq, Math.sin(a) * sp, dc === DIRT && rnd() < 0.3 ? STONE : dc, 0.8 + 0.25 * P, dc === METAL || rnd() < 0.5); }
        }
        sparks(x, y + 0.5, z, Math.round((10 + 12 * P) * lod), tint || [1, 0.7, 0.3], 9 + 6 * sq, undefined, undefined, undefined, 3.6);
        for (let k = 0, nE = Math.round(5 * P * lod); k < nE; k++) { const a = rnd() * TAU, sp = rnd() * 5 * sq; glow(x, y + rnd() * 2 * pw, z, Math.cos(a) * sp, 2 + rnd() * 6 * sq, Math.sin(a) * sp, 1.2 + rnd() * 1.6, 0.12 + rnd() * 0.1, 0.04, tint || EMBER, 3, 4, 0.9, 1.6); }
        // 6. light, shake, flash, sound
        if (light) { lightT = 0; lightP = (1.4 + 1.3 * P) * (dC < 160 ? 1 : 0); lightDur = 0.5 + 0.3 * P; light.color.setRGB(fc[0], fc[1], fc[2]); light.position.set(x, y + 2 + pw, z); light.distance = 22 + 12 * P; }
        fx.shakeAmt = Math.max(fx.shakeAmt, clamp(0.55 * sq * (1 - dC / (45 + 40 * P)), 0, 1.5));
        if (dC < 26 + 22 * P && o.flash !== false) fx.flash(tint ? o.color : 0xffd9a0, clamp(0.09 * P * (1 - dC / (26 + 22 * P)), 0, 0.26));
        if (!o.quiet) snd('explosion', 'explosion', x, y, z, 0.75, clamp(P / 2.6, 0.25, 1), 0.06);
        // 7. radial damage
        if (o.dmg && o.team) return blast(x, y, z, o.radius || 3 + P * 2, o.dmg, o.team, o.owner);
        return 0;
      },
      spark(x, y, z, n, color) { const c = lin(color, 0xffc070); sparks(x, y, z, Math.max(1, Math.round((n || 8) * (QK < 1 ? 0.75 : 1))), c, 8); glow(x, y, z, 0, 0, 0, 0.1, 1.1, 0.4, c, 3, 3); },
      dust,
      impact(x, y, z, o) { o = o || {}; impact(x, y, z, lin(o.color, 0x7fd6ff), o.size || 1, o.dx, o.dy, o.dz, !!o.ground); },

      /* ---------- emitters ---------- */
      smokeColumn(x, y, z, o) {
        o = o || {};
        const h = handle({ x, y, z, size: o.size || 1, k: 1, acc: rnd(), fireOn: false, tone: o.color !== undefined ? linRaw(o.color) : null, rate: o.rate || 5,
          set(k) { this.k = Math.max(0, k === undefined ? 1 : +k); }, move(x, y, z) { this.x = x; this.y = y; this.z = z; }, end() { this.alive = false; } });
        emitters.push(h); return h;
      },
      fire(x, y, z, o) {
        o = o || {};
        const h = handle({ x, y, z, size: o.size || 1, k: 1, acc: rnd(), acc2: 0, acc3: 0, fireOn: true, smoke: o.smoke !== false, tint: o.color !== undefined && !fireLike(lin(o.color)) ? lin(o.color) : null, seed: rnd() * 10,
          set(k) { this.k = Math.max(0, k === undefined ? 1 : +k); }, move(x, y, z) { this.x = x; this.y = y; this.z = z; }, end() { this.alive = false; } });
        emitters.push(h); return h;
      },

      /* ---------- portal: a ring of violet-blue lightning around a swirling surface ---------- */
      portal(x, y, z, o) {
        o = o || {};
        const R = o.radius || 2, grp = new T.Group(); grp.position.set(x, y, z); grp.rotation.y = o.yaw || 0; g.add(grp);
        const c1 = lin(o.color, 0x8a6bff), c2 = lin(o.color2, 0xffb9a0);
        const mat = shader(Object.assign({ fog: true, side: T.DoubleSide, uniforms: Object.assign({ uNoise: { value: noiseTex }, uTime: U.time, uGain: U.gain, uK: { value: 0 }, uVis: { value: 1 }, uSeed: { value: rnd() }, uCol: { value: new T.Vector3(c1[0], c1[1], c1[2]) }, uCol2: { value: new T.Vector3(c2[0], c2[1], c2[2]) } }, fogU()),
          vertexShader: PORTAL_VS, fragmentShader: PORTAL_FS }, PRE));
        const mesh = new T.Mesh(portalGeo, mat); mesh.renderOrder = 8; mesh.visible = false; mesh.frustumCulled = false; grp.add(mesh);
        const h = handle({ group: grp, mesh, mat, radius: R, color: o.color === undefined ? 0x8a6bff : o.color, col: c1, col2: c2, k: 0, dir: 1, dur: 0.6, st: 0, at: 0, glowDisc: null, quiet: !!o.quiet,
          open(dur) {
            this.dir = 1; this.dur = Math.max(0.01, dur === undefined ? 0.6 : dur); if (!this.alive) { this.alive = true; g.add(grp); own(mat); } if (portals.indexOf(this) < 0) portals.push(this); // a closed portal can be opened again
            if (!this.quiet && this.k < 0.5) { const p = grp.position; snd('portalOpen', 'riser', p.x, p.y, p.z, 0.7, 0.7, 0.2); } return this;
          },
          close(dur) { if (this.dir < 0 || !this.alive) return this; this.dir = -1; this.dur = Math.max(0.01, dur === undefined ? 0.4 : dur); if (!this.quiet) { const p = grp.position; snd('portalClose', 'whoosh', p.x, p.y, p.z, 0.7, 0.7, 0.2); } return this; },
          end() { this.alive = false; this.k = 0; mesh.visible = false; if (grp.parent) grp.parent.remove(grp); if (this.glowDisc) freeDisc(this.glowDisc); this.glowDisc = null; const i = portals.indexOf(this); if (i >= 0) portals.splice(i, 1); drop(mat); } });
        if (!o.closed) h.open(o.dur);
        return h;
      },

      /* ---------- shield bubble: hex shimmer + fresnel rim + ripples where it is hit ---------- */
      shield(parent, o) {
        o = o || {};
        const R = o.radius || 1.3, c = lin(o.color, 0x6fd8ff), grp = new T.Group(); if (o.offset) grp.position.set(o.offset[0], o.offset[1], o.offset[2]);
        const hits = [new T.Vector4(0, 1, 0, -1), new T.Vector4(0, 1, 0, -1), new T.Vector4(0, 1, 0, -1), new T.Vector4(0, 1, 0, -1)];
        const mat = shader(Object.assign({ fog: true, side: T.DoubleSide, uniforms: Object.assign({ uTime: U.time, uGain: U.gain, uOn: { value: 0 }, uHex: { value: clamp(2.6 + 1.9 * Math.sqrt(R), 3.5, 12) }, uCol: { value: new T.Vector3(c[0], c[1], c[2]) }, uHit: { value: hits } }, fogU()), vertexShader: SHIELD_VS, fragmentShader: SHIELD_FS }, PRE));
        const mesh = new T.Mesh(shieldGeo, mat); mesh.scale.setScalar(R); mesh.renderOrder = 13; mesh.visible = false; grp.add(mesh);
        (parent && parent.isObject3D ? parent : g).add(grp);
        const h = handle({ group: grp, mesh, mat, radius: R, col: c, on: false, k: 0, hi: 0,
          set(on) { on = !!on; if (on && !this.on) hits[this.hi = (this.hi + 1) % 4].set(0, 1, 0, 0); this.on = on; },
          // a hit at a world point: ripple + sparks
          hit(x, y, z) {
            if (!this.alive) return; grp.updateWorldMatrix(true, false); v1.set(x, y, z); grp.worldToLocal(v1); if (v1.lengthSq() < 1e-6) v1.set(0, 1, 0); v1.normalize();
            hits[this.hi = (this.hi + 1) % 4].set(v1.x, v1.y, v1.z, 0);
            glow(x, y, z, 0, 0, 0, 0.14, 1.0 + R * 0.3, 0.4, c, 2.6, 3); v2.setFromMatrixPosition(grp.matrixWorld); const nx = x - v2.x, ny = y - v2.y, nz = z - v2.z, nl = hyp(nx, ny, nz) || 1;
            sparks(x, y, z, Math.round(6 * QK), c, 6, nx / nl, ny / nl, nz / nl);
          },
          // the shield shatters: flash, ring, shards of light; it switches itself off
          burst() { if (!this.alive) return; grp.updateWorldMatrix(true, false); v2.setFromMatrixPosition(grp.matrixWorld); glow(v2.x, v2.y, v2.z, 0, 0, 0, 0.22, R * 3.5, R * 1.2, c, 4, 3); glow(v2.x, v2.y, v2.z, 0, 0, 0, 0.4, R, R * 5, c, 2.2, 2); sparks(v2.x, v2.y, v2.z, Math.round(26 * QK), c, 7 + R * 2); this.on = false; this.k = Math.min(this.k, 0.25); },
          end() { this.alive = false; mesh.visible = false; if (grp.parent) grp.parent.remove(grp); const i = shields.indexOf(this); if (i >= 0) shields.splice(i, 1); drop(mat); } });
        shields.push(h); return h;
      },

      /* ---------- jet flame on a moving part (boots, hands, engines); it points down the parent's -y unless `dir` is given ---------- */
      jet(parent, o) {
        o = o || {};
        const c = lin(o.color, 0x9fd0ff), size = o.size || 1;
        const mat = shader(Object.assign({ side: T.DoubleSide, uniforms: { uTime: U.time, uGain: U.gain, uPow: { value: 0 }, uSeed: { value: rnd() * 10 }, uCol: { value: new T.Vector3(c[0], c[1], c[2]) } }, vertexShader: JET_VS, fragmentShader: JET_FS }, PRE));
        const mesh = new T.Mesh(jetGeo, mat); mesh.renderOrder = 13; mesh.visible = false; if (o.offset) mesh.position.set(o.offset[0], o.offset[1], o.offset[2]);
        if (o.dir) mesh.quaternion.setFromUnitVectors(DOWN, v1.set(o.dir[0], o.dir[1], o.dir[2]).normalize());
        (parent && parent.isObject3D ? parent : g).add(mesh);
        const h = handle({ group: mesh, mesh, mat, size, col: c, power: 0, k: 0, et: 0, exhaust: o.exhaust !== false,
          set(p) { this.power = clamp(+p || 0, 0, 2); },
          end() { this.alive = false; mesh.visible = false; if (mesh.parent) mesh.parent.remove(mesh); const i = jets.indexOf(this); if (i >= 0) jets.splice(i, 1); drop(mat); } });
        jets.push(h); return h;
      },

      /* ---------- ground warning: a terrain-hugging ring that fills up over `dur` seconds (the caller strikes when it ends) ---------- */
      telegraph(x, z, radius, dur, color) {
        const c = lin(color, 0xff4040), d = disc(1, x, 0, z, radius || 3, c, 1, 1e9);
        const h = handle({ x, z, radius: radius || 3, dur: dur > 0 ? dur : 0, t: 0, k: 0, disc: d, manual: !(dur > 0),
          set(k) { this.k = clamp(+k || 0, 0, 1); this.manual = true; }, move(x, z) { this.x = x; this.z = z; if (this.disc && this.alive) conform(this.disc, x, 0, z, this.radius); },
          end() { if (!this.alive) return; this.alive = false; if (this.disc) { this.disc.fade = 0.18; this.disc.h = null; } this.disc = null; } });
        if (d) { d.h = h; teles.push(h); } else h.alive = false;
        return h;
      },
      // an expanding shock ring: terrain-hugging near the ground, a flat disc in the air (o.ground forces either)
      ring(x, y, z, o) {
        o = o || {}; const gy = ctx.groundY(x, z), onG = o.ground !== undefined ? !!o.ground : Math.abs(y - gy) < 1.2;
        if (onG) disc(2, x, gy, z, o.radius || 4, lin(o.color, 0x9fd0ff), o.gain || 1.2, o.dur || 0.5);
        else { const R = o.radius || 4, c = lin(o.color, 0x9fd0ff), d = o.dur || 0.5; glow(x, y, z, 0, 0, 0, d, R * 0.3, R * 2.5, c, (o.gain || 1.2) * 1.8, 2); glow(x, y, z, 0, 0, 0, d * 0.5, R * 0.8, R * 0.3, c, (o.gain || 1.2) * 1.6, 3); }
      },

      /* ---------- ribbon trail behind an Object3D or anything with x, y, z ---------- */
      trail(obj, o) {
        o = o || {};
        const h = handle({ obj, col: o.smoke ? null : lin(o.color, 0x9fd0ff), smoke: !!o.smoke, width: o.width || 0.25, len: o.len || 6, life: o.life || (o.smoke ? 0.9 : 0.55), gain: o.gain || (o.smoke ? 1 : 2.2), on: true, n: 0, pts: new Float32Array(TRAIL_N * 4), lx: 0, ly: 0, lz: 0, has: false, seed: rnd(),
          set(on) { this.on = on !== false && on !== 0; }, end() { this.alive = false; } });
        trails.push(h); return h;
      },

      flash(color, a) {
        const c = linRaw(color, 0xffffff); a = a === undefined ? 0.3 : a;
        if (H.bloom && H.doFlash) { if (!H.flash || !(H.flash.a > a)) H.doFlash(c[0], c[1], c[2], a); }
        else { tmpC.setRGB(c[0], c[1], c[2]).convertLinearToSRGB(); const u = mFlash.uniforms.uC.value; if (a > u.w) u.set(tmpC.r, tmpC.g, tmpC.b, a); }
      },
      shake(a) { this.shakeAmt = Math.max(this.shakeAmt, a || 0); },

      /* ---------- lightning arc (re-jagged every few frames); dur = Infinity keeps it until end() ---------- */
      lightning(x0, y0, z0, x1, y1, z1, o) {
        o = o || {};
        const b = boltPool.pop() || { pts: new Float32Array(17 * 3), br: new Float32Array(2 * 4 * 3), gen: 0 };
        b.x0 = x0; b.y0 = y0; b.z0 = z0; b.x1 = x1; b.y1 = y1; b.z1 = z1; b.col = lin(o.color, 0xa9c8ff); b.dur = o.dur || 0.25; b.t = 0; b.w = o.width || 0.17; b.jag = o.jag === undefined ? 1 : o.jag; b.jt = 0; b.fl = 1; b.live = true; b.nb = 0; b.gain = o.gain || 2.6; b.gen++;
        b.n = clamp(Math.round(hyp(x1 - x0, y1 - y0, z1 - z0) / 1.1), 4, 16); b.branches = o.branches === undefined ? (b.n > 5 ? 2 : 1) : Math.min(2, o.branches);
        bolts.push(b);
        if (o.flare !== false) { glow(x1, y1, z1, 0, 0, 0, Math.min(0.3, b.dur), 14 * b.w, 4 * b.w, b.col, 3.5, 3); glow(x0, y0, z0, 0, 0, 0, Math.min(0.2, b.dur), 9 * b.w, 3 * b.w, b.col, 2.5, 0); }
        const gen = b.gen;
        return { get alive() { return b.live && b.gen === gen; }, set(ax, ay, az, bx, by, bz) { if (b.gen !== gen) return; b.x0 = ax; b.y0 = ay; b.z0 = az; b.x1 = bx; b.y1 = by; b.z1 = bz; }, end() { if (b.gen === gen) b.dur = Math.min(b.dur, b.t + 0.08); } };
      },

      /* ---------- floating cell to pick up. kind 'hp' | 'energy' | 'ult' | 'token' | 'cell' ---------- */
      pickup(x, y, z, o) {
        o = o || {};
        const kind = o.kind || 'cell', hex = o.color !== undefined ? o.color : kind === 'hp' ? 0x5cf2a8 : kind === 'energy' ? 0x4da3ff : kind === 'ult' ? 0xb48cff : 0xffd23f, c = lin(hex);
        const mat = std({ color: new T.Color(c[0] * 0.35, c[1] * 0.35, c[2] * 0.35), emissive: new T.Color(c[0], c[1], c[2]), emissiveIntensity: 1.5, roughness: 0.35, metalness: 0.3, flatShading: true });
        const mesh = new T.Mesh(pickGeo(kind), mat); mesh.position.set(x, y, z); g.add(mesh);
        const gy = ctx.groundY(x, z), d = y - gy < 6 ? disc(5, x, gy, z, 1.25, c, 1, 1e9) : null;
        const h = handle({ group: mesh, mesh, mat, kind, x, y, z, col: c, color: hex, t: rnd() * 6, k: 0, disc: d, out: 0, got: false,
          move(x, y, z) { this.x = x; this.y = y; this.z = z; if (this.disc) conform(this.disc, x, 0, z, 1.25); },
          // taken: a burst of light, then it is gone
          collect() {
            if (!this.alive || this.out > 0) return; this.got = true; this.out = 0.001; const p = mesh.position; glow(p.x, p.y, p.z, 0, 0, 0, 0.2, 3.2, 0.8, c, 5, 3); glow(p.x, p.y, p.z, 0, 0, 0, 0.4, 0.5, 4.5, c, 2.4, 2);
            for (let k = 0; k < Math.round(14 * QK); k++) { const a = rnd() * TAU, s = 1 + rnd() * 2.5; glow(p.x, p.y, p.z, Math.cos(a) * s, 2 + rnd() * 4, Math.sin(a) * s, 0.5 + rnd() * 0.5, 0.16, 0.03, c, 3.5, 4, 1.5, -2); }
            if (!o.quiet) snd('cellGet', 'coin', p.x, p.y, p.z, 0.8, 0.8, 0.05);
          },
          end() { if (!this.alive) return; this.alive = false; if (mesh.parent) mesh.parent.remove(mesh); if (this.disc) { this.disc.fade = 0.18; this.disc.h = null; } this.disc = null; const i = pickups.indexOf(this); if (i >= 0) pickups.splice(i, 1); drop(mat); } });
        if (d) d.h = h;
        pickups.push(h); return h;
      },

      relight,
      stats() { return { glow: G.w, fire: F.n, smoke: K.n, segs: SG.w, discs: discs.filter(d => d.mode).length, debris: DB.n, projectiles: projs.length, beams: beams.length, bolts: bolts.length, trails: trails.length, emitters: emitters.length, portals: portals.length, shields: shields.length, jets: jets.length, pickups: pickups.length, jobs: jobs.length, owned: disposables.length }; },

      /* ================================================================ per-frame ================================================================ */
      update(dt) {
        if (dead) return;
        time += dt; frame++; U.time.value = time % 600;
        const cam = H.camera; if (cam) { camX = cam.position.x; camY = cam.position.y; camZ = cam.position.z; const e = cam.matrixWorld.elements; camRX = e[0]; camRZ = e[2]; U.px.value = 2 * Math.tan((cam.fov || 60) * PI / 360) / (H.H || 720) * 1.25; }
        U.gain.value = H.bloom ? 1 : 0.55;
        if ((relightT -= dt) <= 0) { relightT = 0.5; relight(); }
        this.shakeAmt = Math.max(0, this.shakeAmt - dt * 2.2);
        if (this.demo) this.demo.update(dt);
        for (let i = jobs.length - 1; i >= 0; i--) { const j = jobs[i]; if ((j.t -= dt) <= 0) { jobs.splice(i, 1); j.fn(); } }
        stepGlow(dt); stepPuffs(K, dt, true); stepPuffs(F, dt, false); SG.w = 0;
        stepProjectiles(dt); stepBeams(dt); stepBolts(dt); stepTrails(dt); stepEmitters(dt); stepPortals(dt); stepShields(dt); stepJets(dt); stepPickups(dt); stepTeles(dt);
        stepDiscs(dt); stepDebris(dt); flushBodies();
        if (light && lightT >= 0) { lightT += dt; const k = lightT / lightDur; if (k >= 1) { lightT = -1; light.intensity = 0; } else light.intensity = lightP * (1 - k) * (1 - k); }
        const fu = mFlash.uniforms.uC.value; if (fu.w > 0) fu.w = Math.max(0, fu.w - dt * 2.5); flashQuad.visible = fu.w > 0.004 && !H.bloom;
        upload(G); upload(K); upload(F); upload(SG);
      },

      // clear(): everything transient (shots, particles, telegraphs, rings, scorch, lightning). clear(true): also every
      // handle-owned effect (beams, portals, shields, jets, trails, emitters, pickups).
      clear(all) {
        for (const p of projs) { p.alive = false; if (p.trail) { p.trail.end(); p.trail.n = 0; p.trail = null; } } projs.length = 0; jobs.length = 0;
        G.n = G.w = 0; F.n = F.w = 0; K.n = K.w = 0; SG.w = 0; DB.n = 0;
        for (const h of teles.slice()) h.end(); teles.length = 0; for (const d of discs) if (d.mode && d.mode !== 5 && !(d.mode === 4 && d.dur > 1e8)) freeDisc(d);
        for (const b of bolts) { b.live = false; boltPool.push(b); } bolts.length = 0;
        if (light) { light.intensity = 0; lightT = -1; } mFlash.uniforms.uC.value.w = 0; flashQuad.visible = false; this.shakeAmt = 0;
        if (all && this.demo) this.demo.stop();
        if (all) { for (const L of [beams, trails, emitters, portals, shields, jets, pickups]) { for (const h of L.slice()) { try { h.end(); } catch (e) { console.error(e); } } L.length = 0; } for (const d of discs) freeDisc(d); }
        upload(G); upload(K); upload(F); upload(SG); stepDebris(0); flushBodies(); stepDiscs(0);
      },
      dispose() {
        if (dead) return; this.clear(true); dead = true;
        for (const d of disposables) { try { d.dispose(); } catch (e) { /* already gone */ } } disposables.length = 0;
        if (g.parent) g.parent.remove(g);
        if (ctx.fx === this) ctx.fx = null; if (self.fx === this) self.fx = null;
      },
    };

    /* ---------- per-frame steppers ---------- */
    const rayFoes = (p, ux, uy, uz, d) => { // a friend is in the way of an enemy shot: look past it for the hero / allies / the town
      let best = null, bt = 1e9, be = null, bg = false, bx = 0, by = 0, bz = 0;
      for (const tm of TEAM_FOES.bad) { const h = ctx.ray(p.x, p.y, p.z, ux, uy, uz, d, tm, p.owner); if (h && h.t < bt) { bt = h.t; be = h.ent; bg = h.ground; bx = h.x; by = h.y; bz = h.z; best = h; } }
      if (!best) return null; best.ent = be; best.ground = bg; best.t = bt; best.x = bx; best.y = by; best.z = bz; return best;
    };
    const stepProjectiles = (dt) => {
      for (let i = projs.length - 1; i >= 0; i--) {
        const p = projs[i]; if (!p) continue; p.life -= dt; p.t += dt; let gone = p.life <= 0 || !p.alive;
        if (!gone) {
          if (p.accel) { p.speed += p.accel * dt; if (p.maxSpeed && p.speed > p.maxSpeed) p.speed = p.maxSpeed; }
          if (p.homing && p.homing.alive && p.t >= p.arm) { const tx = p.homing.x - p.x, ty = p.homing.y - p.y, tz = p.homing.z - p.z, l = hyp(tx, ty, tz) || 1, k = Math.min(1, p.turn * dt); p.dx += (tx / l - p.dx) * k; p.dy += (ty / l - p.dy) * k; p.dz += (tz / l - p.dz) * k; const n = hyp(p.dx, p.dy, p.dz) || 1; p.dx /= n; p.dy /= n; p.dz /= n; }
          if (p.gravity) p.dy -= p.gravity * dt / p.speed;
          const L = hyp(p.dx, p.dy, p.dz) || 1, ux = p.dx / L, uy = p.dy / L, uz = p.dz / L, step = p.speed * dt * L, look = step + p.r;
          let h = ctx.ray(p.x, p.y, p.z, ux, uy, uz, look, p.team === 'good' ? 'bad' : null, p.owner);
          if (h && h.ent && h.ent.team === p.team) h = p.team === 'bad' ? rayFoes(p, ux, uy, uz, look) : null;
          if (h && (h.ground || h.ent)) {
            const e = h.ent, hx = h.x, hy = h.y, hz = h.z, ground = h.ground; p.x = hx; p.y = hy; p.z = hz;
            if (p.splash) fx.explode(hx, hy, hz, { power: clamp(p.splash / 4, 0.3, 4), dmg: p.dmg, team: TEAM_FOES[p.team] || 'bad', radius: p.splash, owner: p.owner, color: p.kind === 'missile' || p.kind === 'flame' ? undefined : p.color, debris: ground ? undefined : false });
            else if (e) { p._hitting = true; ctx.hurt(e, p.dmg, { kind: p.kind, x: hx, y: hy, z: hz, src: p.owner || null, proj: p, dx: ux, dy: uy, dz: uz }); p._hitting = false; }
            if (p._refl) p._refl = false; // parried: it flies on under its new flag
            else {
              if (!p.splash) {
                if (p.kind === 'missile' || p.kind === 'flame') fx.explode(hx, hy, hz, { power: p.kind === 'missile' ? 0.7 : 0.45, shock: false, scorch: p.kind === 'missile', debris: false, quiet: true });
                else impact(hx, hy, hz, p.col, Math.sqrt(p.size / 0.18), ux, uy, uz, ground, p.kind);
                snd(p.team === 'good' ? 'pulseHit' : 'alienHit', p.team === 'good' ? 'pop' : 'impact', hx, hy, hz, 0.5, 0.5, 0.06);
              }
              if (p.onHit) p.onHit(e, hx, hy, hz); gone = true;
            }
          } else { p.x += p.dx * p.speed * dt; p.y += p.dy * p.speed * dt; p.z += p.dz * p.speed * dt; }
          if (!gone) drawProj(p, dt, ux, uy, uz);
        }
        if (gone) { p.alive = false; if (p.trail) { p.trail.end(); p.trail = null; } const j = projs.indexOf(p); if (j >= 0) projs.splice(j, 1); }
      }
    };
    const drawProj = (p, dt, ux, uy, uz) => {
      const c = p.col, s = p.size, k = p.kind, fadeIn = Math.min(1, p.t * 30 + 0.3);
      if (k === 'bolt') { const len = clamp(p.speed * 0.065, 1, 6) * Math.sqrt(s / 0.18) * Math.min(1, p.t * 14 + 0.25); seg(p.x - ux * len, p.y - uy * len, p.z - uz * len, s * 1.8, p.x, p.y, p.z, s * 3.8, c, 2.9 * fadeIn, 0, 1, 1); spr(p.x, p.y, p.z, s * 5, c, 1.7 * fadeIn, 0); spr(p.x, p.y, p.z, s * 1.5, WHITE, 1.5 * fadeIn, 4); }
      else if (k === 'orb') {
        const pu = 1 + 0.14 * Math.sin(p.t * 34 + p.seed * 9), len = clamp(p.speed * 0.045, 0.6, 2.4);
        spr(p.x, p.y, p.z, s * 5 * pu, c, 2.1, 0); spr(p.x, p.y, p.z, s * 1.5 * pu, WHITE, 1.8, 4); seg(p.x - ux * len, p.y - uy * len, p.z - uz * len, s * 0.6, p.x, p.y, p.z, s * 2.2, c, 1.6, 3, 0, 1);
        if ((p.et -= dt) <= 0) { p.et = 0.03 / QK; glow(p.x + (rnd() - 0.5) * s, p.y + (rnd() - 0.5) * s, p.z + (rnd() - 0.5) * s, 0, 0, 0, 0.3 + rnd() * 0.2, s * 0.9, 0.05, c, 2.2, 4); }
      } else if (k === 'missile') {
        qt.setFromUnitVectors(UP, v3.set(ux, uy, uz)); body(BODY.missile, p.x, p.y, p.z, s, 1, 1, 1);
        const tx = p.x - ux * s * 1.5, ty = p.y - uy * s * 1.5, tz = p.z - uz * s * 1.5, fl = 0.8 + rnd() * 0.4;
        spr(tx, ty, tz, s * 4.2 * fl, c, 3.2, 0); seg(tx - ux * s * 5 * fl, ty - uy * s * 5 * fl, tz - uz * s * 5 * fl, s * 0.5, tx, ty, tz, s * 1.6, c, 3, 0, 1, 1);
        if ((p.et -= dt) <= 0 && K.n < K.N * 0.85) { p.et = (QN === 'low' ? 0.2 : 0.1) * (0.6 + rnd() * 0.9); smokeP(tx, ty, tz, -ux * 2 + (rnd() - 0.5), -uy * 2 + 0.3 + (rnd() - 0.5), -uz * 2 + (rnd() - 0.5), 1.2 + rnd() * 0.7, s * 3, s * 9, PALE, 0.9, 0.2, 1.2, 0.3); } // a few soft puffs give the ribbon volume
      } else if (k === 'ball') {
        v3.set(uz, 0, -ux); if (v3.lengthSq() < 1e-6) v3.set(1, 0, 0); qt.setFromAxisAngle(v3.normalize(), p.t * 22); body(BODY.ball, p.x, p.y, p.z, s, 1, 1, 1);
        const len = clamp(p.speed * 0.05, 0.5, 2.2); seg(p.x - ux * len, p.y - uy * len, p.z - uz * len, s * 0.5, p.x, p.y, p.z, s * 2.1, c, 0.9, 3, 0, 0.9);
      } else if (k === 'flame') {
        spr(p.x, p.y, p.z, s * 5.5, FIRE_C, 1.5, 0);
        if ((p.et -= dt) <= 0) {
          p.et = 0.022 / QK; const tint = fireLike(c) ? null : c;
          fireP(p.x + (rnd() - 0.5) * s * 0.4, p.y + (rnd() - 0.5) * s * 0.4, p.z + (rnd() - 0.5) * s * 0.4, ux * p.speed * 0.3 + (rnd() - 0.5) * 1.5, uy * p.speed * 0.3 + 0.6, uz * p.speed * 0.3 + (rnd() - 0.5) * 1.5, 0.32 + rnd() * 0.2, s * 1.5, s * 3.0, 1, 0.14, 0.82, 0.9, 2.5, 1.5, tint);
          if (rnd() < 0.5) glow(p.x, p.y, p.z, (rnd() - 0.5) * 3, 1 + rnd() * 2, (rnd() - 0.5) * 3, 0.5 + rnd() * 0.5, 0.1, 0.03, EMBER, 3, 4, 1, 3);
        }
      } else { // shard
        qt.setFromUnitVectors(UP, v3.set(ux, uy, uz)); body(BODY.shard, p.x, p.y, p.z, s, c[0] * 2.2 + 0.25, c[1] * 2.2 + 0.25, c[2] * 2.2 + 0.25);
        const len = clamp(p.speed * 0.05, 0.6, 3); seg(p.x - ux * len, p.y - uy * len, p.z - uz * len, s * 0.5, p.x, p.y, p.z, s * 2.4, c, 1.8, 3, 0, 1); spr(p.x, p.y, p.z, s * 3.5, c, 1.2, 0);
      }
    };
    const stepBeams = (dt) => {
      for (let i = beams.length - 1; i >= 0; i--) {
        const b = beams[i]; let a = b.power;
        if (!b.alive) { b.fade -= dt; if (b.fade <= 0) { beams.splice(i, 1); continue; } a *= b.fade / 0.14; }
        if (!b.on || a <= 0.001) continue;
        const c = lin(b.color), w = b.width, dx = b.x1 - b.x0, dy = b.y1 - b.y0, dz = b.z1 - b.z0, L = hyp(dx, dy, dz) || 1, fl = 0.85 + rnd() * 0.3;
        const fw = 0.3 + 0.75 * Math.sqrt(w), big = w > 0.8;
        seg(b.x0, b.y0, b.z0, w * 6.5, b.x1, b.y1, b.z1, w * 6.5, c, 0.4 * a, 3, 1, 1);                              // wide halo
        seg(b.x0, b.y0, b.z0, w * 2.4, b.x1, b.y1, b.z1, w * 2.4 * (0.9 + 0.2 * fl), c, (b.soft ? 1.3 : 1.9) * a, b.soft ? 3 : 1, 1, 1, b.seed); // the beam
        spr(b.x0, b.y0, b.z0, fw * 3.4 * fl, c, 2.2 * a, 3); spr(b.x0, b.y0, b.z0, fw * 1.1, WHITE, 1.3 * a, 0);     // muzzle
        if (big && b.alive && dt > 0) { // a heavy beam crackles: arcs wrap around it, motes stream along it
          if ((b.ct = (b.ct || 0) - dt) <= 0) { b.ct = 0.05 / QK; const t0 = rnd() * 0.8, t1 = t0 + 0.08 + rnd() * 0.14, o0 = w * 1.6, R3 = () => (rnd() - 0.5) * 2 * o0; fx.lightning(b.x0 + dx * t0 + R3(), b.y0 + dy * t0 + R3(), b.z0 + dz * t0 + R3(), b.x0 + dx * t1 + R3(), b.y0 + dy * t1 + R3(), b.z0 + dz * t1 + R3(), { color: b.color, dur: 0.12, width: 0.09 * w, jag: 1.6, branches: 0, flare: false, gain: 2 * a }); }
          for (let q = 0; q < 2; q++) { const t0 = rnd(), sp = 30 + rnd() * 30; glow(b.x0 + dx * t0 + (rnd() - 0.5) * w * 3, b.y0 + dy * t0 + (rnd() - 0.5) * w * 3, b.z0 + dz * t0 + (rnd() - 0.5) * w * 3, dx / L * sp, dy / L * sp, dz / L * sp, 0.25 + rnd() * 0.2, 0.14 * w, 0.03, c, 2.6 * a, 1, 0, 0, 0.03); }
        }
        if (b.hitOn) {
          spr(b.x1, b.y1, b.z1, fw * 6.5 * fl, c, 2.3 * a, 3); spr(b.x1, b.y1, b.z1, fw * 3.6, c, 1.5 * a, 0); spr(b.x1, b.y1, b.z1, fw * 1.3, WHITE, 1.6 * a, 0);
          if (b.alive && b.sparks && (b.et -= dt) <= 0) {
            b.et = 0.03 / QK; const ux = dx / L, uy = dy / L, uz = dz / L; sparks(b.x1, b.y1, b.z1, w > 0.8 ? 3 : 2, c, 7 + 6 * w, -ux, -uy + 0.3, -uz);
            if (Math.abs(b.y1 - ctx.groundY(b.x1, b.z1)) < 0.8 + w) { if (rnd() < 0.5) smokeP(b.x1, b.y1 + 0.3, b.z1, (rnd() - 0.5) * 3, 1 + rnd() * 2, (rnd() - 0.5) * 3, 0.9 + rnd() * 0.6, 0.6 + w, 2 + w * 3, rnd() < 0.5 ? DUST : GREY, 0.5, 0.45, 1.6, 0.6); glow(b.x1, b.y1 + 0.1, b.z1, (rnd() - 0.5) * 4, 2 + rnd() * 4, (rnd() - 0.5) * 4, 0.6 + rnd() * 0.6, 0.12, 0.03, EMBER, 3, 4, 1, 4); }
          }
        }
      }
    };
    const jagBolt = (b) => {
      const n = b.n, p = b.pts, dx = b.x1 - b.x0, dy = b.y1 - b.y0, dz = b.z1 - b.z0, len = hyp(dx, dy, dz) || 1, hx = dx / len, hy = dy / len, hz = dz / len;
      let ux, uy, uz; if (Math.abs(hy) > 0.9) { ux = 1; uy = 0; uz = 0; } else { ux = -hz; uy = 0; uz = hx; } // u = a horizontal perpendicular
      const ul = hyp(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul; const vx = hy * uz - hz * uy, vy = hz * ux - hx * uz, vz = hx * uy - hy * ux; // v = h x u
      const amp = len * 0.085 * b.jag; let ou = 0, ov = 0;
      for (let i = 0; i <= n; i++) { const t = i / n, env = Math.sin(PI * t) * 1.5; ou = ou * 0.5 + (rnd() - 0.5) * amp; ov = ov * 0.5 + (rnd() - 0.5) * amp; const o = i * 3; p[o] = b.x0 + dx * t + (ux * ou + vx * ov) * env; p[o + 1] = b.y0 + dy * t + (uy * ou + vy * ov) * env; p[o + 2] = b.z0 + dz * t + (uz * ou + vz * ov) * env; }
      b.nb = 0;
      for (let k = 0; k < b.branches; k++) {
        const i0 = 1 + ((rnd() * (n - 2)) | 0), o = i0 * 3, br = b.br, bo = k * 12; let x = p[o], y = p[o + 1], z = p[o + 2]; const bl = len * (0.08 + rnd() * 0.1), rx = hx * 0.5 + (rnd() - 0.5) * 1.6, ry = hy * 0.5 + (rnd() - 0.5) * 1.6, rz = hz * 0.5 + (rnd() - 0.5) * 1.6;
        for (let q = 0; q < 4; q++) { br[bo + q * 3] = x; br[bo + q * 3 + 1] = y; br[bo + q * 3 + 2] = z; x += rx * bl + (rnd() - 0.5) * bl * 0.8; y += ry * bl + (rnd() - 0.5) * bl * 0.8; z += rz * bl + (rnd() - 0.5) * bl * 0.8; } b.nb++;
      }
    };
    const stepBolts = (dt) => {
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i]; b.t += dt; if (b.t >= b.dur || !b.live) { b.live = false; bolts.splice(i, 1); boltPool.push(b); continue; }
        if ((b.jt -= dt) <= 0) { b.jt = 0.045; jagBolt(b); b.fl = 0.65 + rnd() * 0.35; }
        const f = b.dur > 1e6 ? 0 : b.t / b.dur, a = Math.pow(1 - f, 0.7) * b.fl, p = b.pts, w = b.w;
        for (let k = 0, o = 0; k < b.n; k++, o += 3) seg(p[o], p[o + 1], p[o + 2], w, p[o + 3], p[o + 4], p[o + 5], w, b.col, b.gain, 2, a, a);
        for (let k = 0; k < b.nb; k++) { const br = b.br, bo = k * 12; for (let q = 0; q < 3; q++) seg(br[bo + q * 3], br[bo + q * 3 + 1], br[bo + q * 3 + 2], w * 0.7, br[bo + q * 3 + 3], br[bo + q * 3 + 4], br[bo + q * 3 + 5], w * 0.4, b.col, b.gain, 2, a * (0.7 - q * 0.2), a * (0.5 - q * 0.2)); }
      }
    };
    const stepTrails = (dt) => {
      for (let i = trails.length - 1; i >= 0; i--) {
        const h = trails[i], P = h.pts, o = h.obj; let x = 0, y = 0, z = 0, ok = h.alive && h.on && !!o;
        if (ok) { if (o.isObject3D) { if (!o.parent && o !== scene) ok = false; else { o.getWorldPosition(v1); x = v1.x; y = v1.y; z = v1.z; } } else { x = o.x; y = o.y; z = o.z; if (o.alive === false) ok = false; } }
        for (let k = 0; k < h.n; k++) P[k * 4 + 3] += dt;
        while (h.n && P[(h.n - 1) * 4 + 3] > h.life) h.n--;
        if (ok) {
          const moved = h.has ? hyp(x - h.lx, y - h.ly, z - h.lz) : 1e9;
          if (moved > Math.max(0.12, h.len / TRAIL_N)) { // a new point at the head (index 0 = newest)
            if (h.has && moved > h.len * 2) h.n = 0; // teleported: start again
            P.copyWithin(4, 0, Math.min(h.n, TRAIL_N - 1) * 4); P[0] = x; P[1] = y; P[2] = z; P[3] = 0; h.n = Math.min(h.n + 1, TRAIL_N); h.lx = x; h.ly = y; h.lz = z; h.has = true;
          }
        } else h.has = false;
        if (!h.alive && !h.n) { trails.splice(i, 1); continue; }
        let px = ok ? x : P[0], py = ok ? y : P[1], pz = ok ? z : P[2], acc = 0, pa = 1;
        const sm = h.smoke, col = sm ? smokeLit : h.col, st = sm ? 4 : 3, w = h.width, wa = sm ? -1.5 : 0.75, wb = sm ? 2.5 : 0.25; // smoke widens as it ages, energy thins out
        if (h.n) { const l = hyp(px - P[0], py - P[1], pz - P[2]) || 1; TG[3] = (px - P[0]) / l; TG[4] = (py - P[1]) / l; TG[5] = (pz - P[2]) / l; } // tangent at the head
        for (let k = 0; k < h.n; k++) {
          const q = k * 4, d = hyp(P[q] - px, P[q + 1] - py, P[q + 2] - pz); acc += d; if (acc > h.len) { h.n = k; break; }
          const a = Math.max(0, 1 - P[q + 3] / h.life) * (1 - acc / h.len), q2 = k + 1 < h.n ? q + 4 : q; // tangent at this point: from the next older point to the newer one
          let tx = px - P[q2], ty = py - P[q2 + 1], tz = pz - P[q2 + 2]; const tl = hyp(tx, ty, tz); if (tl > 1e-5) { tx /= tl; ty /= tl; tz /= tl; } else { tx = TG[3]; ty = TG[4]; tz = TG[5]; }
          TG[0] = tx; TG[1] = ty; TG[2] = tz;
          if (d > 0.01) link(P[q], P[q + 1], P[q + 2], w * (wb + wa * a), px, py, pz, w * (wb + wa * pa), col, h.gain, st, a, sm && !k ? 0 : pa, h.seed);
          px = P[q]; py = P[q + 1]; pz = P[q + 2]; pa = a; TG[3] = tx; TG[4] = ty; TG[5] = tz;
        }
      }
    };
    const stepEmitters = (dt) => {
      const room = K.n < K.N * 0.82;
      for (let i = emitters.length - 1; i >= 0; i--) {
        const h = emitters[i]; if (!h.alive) { emitters.splice(i, 1); continue; } if (h.k <= 0.01) continue;
        const s = h.size, ss = Math.sqrt(s), d = dCamOf(h.x, h.y, h.z), lod = (d > 220 ? 0.5 : d > 110 ? 0.75 : 1) * (0.55 + 0.45 * QK), k = Math.min(1.5, h.k);
        if (!h.fireOn) { // a rising, billowing column
          h.acc += h.rate * k * lod * dt;
          while (h.acc >= 1) { h.acc -= 1; if (!room) continue; const a = rnd() * TAU, r = rnd() * 0.5 * s; smokeP(h.x + Math.cos(a) * r, h.y + rnd() * 0.5 * s, h.z + Math.sin(a) * r, (rnd() - 0.5) * 0.8, (2.0 + rnd() * 1.2) * ss, (rnd() - 0.5) * 0.8, (5 + rnd() * 2.5) * (0.8 + 0.2 * ss), (1.8 + rnd() * 0.6) * s / Math.sqrt(lod), (5 + rnd() * 2) * s / Math.sqrt(lod), h.tone || (rnd() < 0.35 ? SOOT : DARK), 0, 0.72 * Math.min(1, k), 0.22, 0.35); }
        } else {
          const tint = h.tint; h.acc += 50 * ss * k * lod * dt; h.acc2 += 4.5 * k * lod * dt; h.acc3 += 4 * k * lod * dt;
          while (h.acc >= 1) { // flames: upright tongues, wide and yellow at the base, tapering to orange-red points (they shrink away, they do not fade)
            h.acc -= 1; const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.5 * s, s0 = (0.85 + rnd() * 0.45) * s, edge = r > 0.3 * s;
            fireP(h.x + Math.cos(a) * r, h.y + 0.3 * s0, h.z + Math.sin(a) * r, (rnd() - 0.5) * 0.7 + wind.x * 0.4 - Math.cos(a) * r * 0.8, (edge ? 2.2 + rnd() * 1.6 : 3.6 + rnd() * 2.6) * ss, (rnd() - 0.5) * 0.7 + wind.z * 0.4 - Math.sin(a) * r * 0.8,
              0.5 + rnd() * 0.45, s0, s0 * (0.12 + rnd() * 0.16), 0.72 + rnd() * 0.2, (edge ? 0.36 : 0.2) + rnd() * 0.1, 0.58 + rnd() * 0.1, Math.min(1, k), 0.5, 2.6, tint, true);
          }
          while (h.acc2 >= 1) { h.acc2 -= 1; if (h.smoke && room) smokeP(h.x + (rnd() - 0.5) * 0.6 * s, h.y + 1.3 * s, h.z + (rnd() - 0.5) * 0.6 * s, (rnd() - 0.5) * 0.6 + wind.x * 0.4, (2.4 + rnd()) * ss, (rnd() - 0.5) * 0.6 + wind.z * 0.4, 3.5 + rnd() * 2, 1.8 * s, 4.4 * s, rnd() < 0.5 ? SOOT : DARK, 0.5, 0.44 * Math.min(1, k), 0.25, 0.4); }
          while (h.acc3 >= 1) { h.acc3 -= 1; glow(h.x + (rnd() - 0.5) * 0.8 * s, h.y + 0.6 * s, h.z + (rnd() - 0.5) * 0.8 * s, (rnd() - 0.5) * 1.5 + wind.x, (2 + rnd() * 2.5) * ss, (rnd() - 0.5) * 1.5 + wind.z, 1 + rnd() * 1.2, 0.09 + rnd() * 0.07, 0.03, tint || EMBER, 3, 4, 0.5, -0.6); }
          spr(h.x, h.y + 0.7 * s, h.z, s * 5.5 * (0.9 + 0.15 * Math.sin(time * 17 + h.seed) + 0.08 * Math.sin(time * 31 + h.seed * 2)), tint || FIRE_C, 0.2 * Math.min(1, k), 0); // its light
        }
      }
    };

    /* portal */
    const portalGeo = own(new T.PlaneGeometry(3, 3));
    const PORTAL_VS = 'varying vec2 vUv; varying float vFogD; void main(){ vUv = uv * 2.0 - 1.0; vec4 mv = modelViewMatrix * vec4(position, 1.0); vFogD = -mv.z; gl_Position = projectionMatrix * mv; }';
    const PORTAL_FS = `uniform sampler2D uNoise; uniform float uTime; uniform float uK; uniform float uVis; uniform float uSeed; uniform float uGain; uniform vec3 uCol; uniform vec3 uCol2; varying vec2 vUv; varying float vFogD; ${FOG}
      void main(){
        vec2 p = vUv * 1.5; float r = length(p); if (r > 1.5) discard;
        float a = atan(p.y, p.x), an = a / 6.2831853, t = uTime;
        // the rim wobbles: two noise bands running around it in opposite directions
        float w1 = texture2D(uNoise, vec2(an * 3.0 + t * 0.05, t * 0.21 + uSeed)).r, w2 = texture2D(uNoise, vec2(an * 7.0 - t * 0.09, t * 0.37 + uSeed)).g;
        float rr = 1.0 + (w1 - 0.5) * 0.08 + (w2 - 0.5) * 0.045, d = r - rr, ad = abs(d);
        // electric rim: a white-hot hairline, a tight glow, a wide halo, all flickering along the arc
        float fl = 0.6 + 0.8 * texture2D(uNoise, vec2(an * 11.0 + t * 0.6, t * 1.3)).g;
        float line = exp(-ad * ad * 3600.0) * 1.5 + exp(-ad * ad * 380.0) * 0.8;
        float halo = exp(-ad * 7.5) * 0.5 + exp(-ad * 2.7) * 0.2;
        // stray filaments peeling off the rim
        float fr1 = 1.0 + (texture2D(uNoise, vec2(an * 5.0 + t * 0.23, uSeed + 0.31 + t * 0.5)).r - 0.5) * 0.3;
        float fr2 = 1.0 + (texture2D(uNoise, vec2(an * 4.0 - t * 0.17, uSeed + 0.67 - t * 0.4)).r - 0.5) * 0.42;
        float f1 = exp(-pow((r - fr1) * 52.0, 2.0)) * smoothstep(0.35, 0.75, texture2D(uNoise, vec2(an * 2.0 + t * 0.8, 0.13)).g);
        float f2 = exp(-pow((r - fr2) * 64.0, 2.0)) * smoothstep(0.45, 0.8, texture2D(uNoise, vec2(an * 3.0 - t * 0.7, 0.71)).g);
        float sp = smoothstep(0.9, 1.0, texture2D(uNoise, vec2(an * 16.0 + t * 0.11, r * 2.5 - t * 0.3)).b) * exp(-ad * 5.0);
        // the surface: spiral arms winding into the centre
        float tw = an + (1.0 - r) * 0.55 + t * 0.09;
        float s1 = texture2D(uNoise, vec2(tw * 2.0, r * 0.9 - t * 0.16 + uSeed)).r, s2 = texture2D(uNoise, vec2(tw * 5.0 + 0.3, r * 2.1 - t * 0.31)).g, sw = s1 * 0.62 + s2 * 0.38;
        float inside = 1.0 - smoothstep(-0.07, 0.015, d), depth = clamp(1.0 - r, 0.0, 1.0);
        vec3 rimCol = mix(uCol, uCol2, smoothstep(-0.2, 0.9, cos(a - 0.5)));
        vec3 surf = uCol * (0.06 + 0.55 * smoothstep(0.4, 0.8, sw)) + vec3(1.0) * pow(sw, 5.0) * 2.4 * (0.3 + depth);
        surf += mix(uCol2, vec3(1.0), 0.5) * exp(-r * r * 7.0) * 1.3;
        surf += rimCol * exp(d * 9.0) * 0.9;
        float aIn = inside * (0.7 + 0.22 * depth) * smoothstep(0.2, 0.9, uK);
        float edge = 1.0 - smoothstep(1.2, 1.5, r);
        vec3 add = rimCol * (halo * 1.5 + (f1 + f2) * 1.5 * fl + sp * 3.0) + mix(rimCol, vec3(0.8, 0.9, 1.0), 0.5) * line * fl * 1.9;
        add *= (1.0 + 0.8 * (1.0 - uK)) * edge * uGain;
        float occ = clamp(halo * 1.15 + line * 0.5 + (f1 + f2) * 0.5, 0.0, 0.78) * edge; // the ring tints what is behind it: its colour holds against a bright sky
        float f = (1.0 - fogK(vFogD)) * uVis;
        gl_FragColor = vec4((surf * aIn + add) * f, max(aIn, occ) * f);${OUT}
      }`;
    const stepPortals = (dt) => {
      for (let i = portals.length - 1; i >= 0; i--) {
        const h = portals[i], grp = h.group;
        h.k = clamp(h.k + h.dir * dt / h.dur, 0, 1);
        if (h.dir < 0 && h.k <= 0) { h.end(); continue; }
        const k = h.k, e = k >= 1 ? 1 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2), R = h.radius * Math.max(0.001, e); // ease-out-back
        h.mesh.visible = true; h.mesh.scale.setScalar(R); h.mat.uniforms.uK.value = k; h.mat.uniforms.uVis.value = h.dir < 0 ? Math.min(1, k * 2.5) : 1;
        grp.updateMatrixWorld(); const m = grp.matrixWorld.elements, cx = m[12], cy = m[13], cz = m[14], d = dCamOf(cx, cy, cz);
        if (d < 160) {
          // sparkle motes shed by the rim + lightning that crawls around and off it
          h.st += dt * (26 + 30 * (1 - k)) * h.radius * QK;
          while (h.st >= 1) {
            h.st -= 1; const a = rnd() * TAU, rr = R * (0.96 + rnd() * 0.1), lx = Math.cos(a) * rr, ly = Math.sin(a) * rr, x = cx + m[0] * lx + m[4] * ly, y = cy + m[1] * lx + m[5] * ly, z = cz + m[2] * lx + m[6] * ly, sp = 0.4 + rnd() * 1.6, tx = -Math.sin(a) * 1.2 + Math.cos(a) * sp, ty = Math.cos(a) * 1.2 + Math.sin(a) * sp, nz = (rnd() - 0.5) * 1.5;
            glow(x, y, z, m[0] * tx + m[4] * ty + m[8] * nz, m[1] * tx + m[5] * ty + m[9] * nz, m[2] * tx + m[6] * ty + m[10] * nz, 0.5 + rnd() * 0.9, 0.07 + rnd() * 0.09, 0.02, rnd() < 0.3 ? h.col2 : h.col, 3 + rnd() * 2, 4, 1.2, 0.5);
          }
          if ((h.at -= dt) <= 0) {
            h.at = (0.05 + rnd() * 0.16) / (0.5 + 1.5 * (1 - k) + QK * 0.5);
            const a0 = rnd() * TAU, out = rnd() < 0.45, a1 = a0 + (rnd() - 0.5) * (out ? 0.5 : 1.3), r1 = out ? R * (1.15 + rnd() * 0.45) : R * (0.97 + rnd() * 0.06), x0 = Math.cos(a0) * R, y0 = Math.sin(a0) * R, x1 = Math.cos(a1) * r1, y1 = Math.sin(a1) * r1, zz = out ? (rnd() - 0.5) * R * 0.5 : 0;
            fx.lightning(cx + m[0] * x0 + m[4] * y0, cy + m[1] * x0 + m[5] * y0, cz + m[2] * x0 + m[6] * y0, cx + m[0] * x1 + m[4] * y1 + m[8] * zz, cy + m[1] * x1 + m[5] * y1 + m[9] * zz, cz + m[2] * x1 + m[6] * y1 + m[10] * zz, { color: rnd() < 0.3 ? 0xbfe0ff : h.color, dur: 0.1 + rnd() * 0.14, width: 0.06 + h.radius * 0.022, jag: out ? 1.4 : 2.2, branches: out ? 1 : 0, flare: false, gain: 2.4 });
          }
          spr(cx, cy, cz, R * 5.2, h.col, 0.2 * k, 0); // soft bloom of the whole gate
        }
        // a pool of its light on the ground below
        const gy = ctx.groundY(cx, cz);
        if (cy - gy < h.radius * 2.5 && QN !== 'low') {
          let dsc = h.glowDisc; if (!dsc) { dsc = h.glowDisc = disc(4, cx, gy, cz, h.radius * 2.6, h.col, 1, 1e9); if (dsc) dsc.h = h; } else if (hyp(dsc.x - cx, dsc.z - cz) > 0.4) conform(dsc, cx, gy, cz, h.radius * 2.6);
          if (dsc) dsc.a = 0.55 * k * (0.9 + 0.1 * Math.sin(time * 9));
        }
      }
    };

    /* shield */
    const shieldGeo = own(new T.SphereGeometry(1, QN === 'low' ? 20 : 30, QN === 'low' ? 14 : 20));
    const SHIELD_VS = 'varying vec3 vO; varying vec3 vN; varying vec3 vV; varying float vFogD; void main(){ vO = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; vFogD = -mv.z; gl_Position = projectionMatrix * mv; }';
    const SHIELD_FS = `uniform float uTime; uniform float uGain; uniform float uOn; uniform float uHex; uniform vec3 uCol; uniform vec4 uHit[4]; varying vec3 vO; varying vec3 vN; varying vec3 vV; varying float vFogD; ${FOG}
      float hexEdge(vec2 p){ const vec2 r = vec2(1.0, 1.7320508); vec2 h = r * 0.5, a = mod(p, r) - h, b = mod(p - h, r) - h; vec2 q = abs(dot(a, a) < dot(b, b) ? a : b); return 0.5 - max(dot(q, vec2(0.5, 0.8660254)), q.x); }
      void main(){
        vec3 n = normalize(vO); float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.3);
        vec3 w = pow(abs(n), vec3(6.0)); w /= (w.x + w.y + w.z);
        float he = hexEdge(n.yz * uHex) * w.x + hexEdge(n.zx * uHex) * w.y + hexEdge(n.xy * uHex) * w.z;
        float lines = 1.0 - smoothstep(0.015, 0.075, he);
        float sweep = pow(0.5 + 0.5 * sin(n.y * 5.0 - uTime * 2.6), 4.0);
        float rip = 0.0, heat = 0.0;
        for (int i = 0; i < 4; i++) { vec4 h = uHit[i]; if (h.w >= 0.0) { float d = acos(clamp(dot(n, h.xyz), -1.0, 1.0)), life = max(0.0, 1.0 - h.w / 0.75); rip += exp(-pow((d - h.w * 3.4) * 7.0, 2.0)) * life; rip += exp(-pow((d - h.w * 2.0) * 9.0, 2.0)) * life * 0.4; heat += exp(-d * d * 4.5) * life * life; } }
        float a = fres * 1.1 + lines * (0.1 + 0.3 * fres + 0.4 * sweep + 1.2 * heat) + rip * 0.9 + heat * 0.08 + 0.025;
        vec3 col = uCol * a * 1.7 + vec3(1.0) * (rip * 0.3 + heat * lines * 0.6 + pow(fres, 3.0) * 0.4);
        if (!gl_FrontFacing) col *= 0.4;
        float f = (1.0 - fogK(vFogD)) * uOn;
        gl_FragColor = vec4(col * f * uGain, (0.05 + 0.1 * fres) * f);${OUT}
      }`;
    const stepShields = (dt) => {
      for (let i = shields.length - 1; i >= 0; i--) {
        const h = shields[i]; if (!h.alive) { shields.splice(i, 1); continue; }
        h.k = clamp(h.k + (h.on ? dt / 0.14 : -dt / 0.22), 0, 1); const u = h.mat.uniforms;
        u.uOn.value = h.k; h.mesh.visible = h.k > 0.01; h.mesh.scale.setScalar(h.radius * (0.86 + 0.14 * h.k));
        const hs = u.uHit.value; for (let q = 0; q < 4; q++) if (hs[q].w >= 0) { hs[q].w += dt; if (hs[q].w > 0.8) hs[q].w = -1; }
      }
    };

    /* jet */
    const jetGeo = own(new T.CylinderGeometry(1, 0.02, 1, 12, 5, true)); jetGeo.translate(0, -0.5, 0);
    const JET_VS = `uniform float uTime; uniform float uSeed; varying float vT; varying float vF;
      void main(){
        float t = -position.y; vec3 p = position;
        p.xz *= 1.0 + 0.4 * sin(t * 3.1416);
        p.x += sin(uTime * 37.0 + t * 9.0 + uSeed) * 0.12 * t; p.z += cos(uTime * 31.0 + t * 7.0 + uSeed * 1.7) * 0.12 * t;
        p.y *= 1.0 + 0.1 * sin(uTime * 53.0 + uSeed);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vF = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz))); vT = t;
        gl_Position = projectionMatrix * mv;
      }`;
    const JET_FS = `uniform float uGain; uniform float uPow; uniform vec3 uCol; varying float vT; varying float vF;
      void main(){
        float core = vF * vF, fade = pow(1.0 - vT, 1.3);
        vec3 col = (uCol * (0.35 + 1.1 * core) + vec3(1.0) * (pow(core, 4.0) * pow(1.0 - vT, 4.0) * 0.9)) * (core * fade * (0.45 + 0.55 * uPow)); // white-hot root, coloured body, soft edges
        gl_FragColor = vec4(col * uGain, clamp((max(col.r, max(col.g, col.b)) - 0.7) * 0.6, 0.0, 0.85));${OUT}
      }`;
    const stepJets = (dt) => {
      for (let i = jets.length - 1; i >= 0; i--) {
        const h = jets[i], m = h.mesh; if (!h.alive) { jets.splice(i, 1); continue; }
        h.k += (h.power - h.k) * Math.min(1, dt * (h.power > h.k ? 22 : 10)); const k = h.k, on = k > 0.02; m.visible = on; if (!on) continue;
        const s = h.size; m.scale.set(0.12 * s * (0.8 + 0.3 * k), 0.6 * s * (0.4 + k * 1.4), 0.12 * s * (0.8 + 0.3 * k)); h.mat.uniforms.uPow.value = k;
        if (!h.exhaust || k < 0.3 || !m.parent) continue;
        if ((h.et -= dt) > 0) continue; h.et = 0.05 / QK;
        m.getWorldPosition(v1); const e = m.matrixWorld.elements, l = hyp(e[4], e[5], e[6]) || 1, dx = -e[4] / l, dy = -e[5] / l, dz = -e[6] / l; if (dCamOf(v1.x, v1.y, v1.z) > 90) continue;
        const len = 0.6 * s * (0.4 + k * 1.4), ex = v1.x + dx * len, ey = v1.y + dy * len, ez = v1.z + dz * len;
        glow(ex, ey, ez, dx * 5 + (rnd() - 0.5) * 1.5, dy * 5 + (rnd() - 0.5) * 1.5, dz * 5 + (rnd() - 0.5) * 1.5, 0.25 + rnd() * 0.2, 0.1 * s, 0.02, h.col, 3, 4, 2, 0);
        // close to the ground it kicks up dust
        const gy = ctx.groundY(v1.x, v1.z), hgt = v1.y - gy;
        if (dy < -0.5 && hgt < 2.5 * s + 1 && rnd() < 0.6 && K.n < K.N * 0.8) { const a = rnd() * TAU, sp = 2 + rnd() * 3; smokeP(v1.x + Math.cos(a) * 0.3, gy + 0.2, v1.z + Math.sin(a) * 0.3, Math.cos(a) * sp, 0.3 + rnd() * 0.5, Math.sin(a) * sp, 0.7 + rnd() * 0.5, 0.4 * s, 1.5 * s, DUST, 0, 0.3 * k, 2.5, 0.2); }
      }
    };

    /* pickups */
    const pickGeos = {};
    const pickGeo = (kind) => {
      if (pickGeos[kind]) return pickGeos[kind]; let q;
      if (kind === 'hp') q = merge([[new T.BoxGeometry(0.62, 0.22, 0.22)], [new T.BoxGeometry(0.22, 0.62, 0.22)]]);
      else if (kind === 'energy') q = merge([[new T.CylinderGeometry(0.2, 0.2, 0.5, 6)], [new T.CylinderGeometry(0.1, 0.1, 0.12, 6), tr(0, 0.31, 0)]]);
      else if (kind === 'token') q = new T.TorusGeometry(0.24, 0.08, 6, 14);
      else { q = new T.OctahedronGeometry(0.34, 0); if (kind === 'ult') q.scale(0.8, 1.25, 0.8); }
      return (pickGeos[kind] = own(q));
    };
    const stepPickups = (dt) => {
      for (let i = pickups.length - 1; i >= 0; i--) {
        const h = pickups[i], m = h.mesh; h.t += dt; h.k = Math.min(1, h.k + dt * 3);
        if (h.out > 0) { h.out += dt * (h.got ? 5 : 3); if (h.out >= 1) { h.end(); continue; } }
        const s = (h.k * (2 - h.k)) * (1 - h.out) * (1 + 0.06 * Math.sin(h.t * 5)), by = h.y + Math.sin(h.t * 2.2) * 0.14 + (h.got ? h.out * 1.2 : 0);
        m.position.set(h.x, by, h.z); m.rotation.y = h.t * 1.7; m.rotation.x = Math.sin(h.t * 0.9) * 0.25; m.scale.setScalar(Math.max(0.001, s));
        const a = h.k * (1 - h.out);
        spr(h.x, by, h.z, 2.1 * s, h.col, 0.75 * a, 0); spr(h.x, by, h.z, 1.5 * s * (0.8 + 0.2 * Math.sin(h.t * 7)), h.col, 0.9 * a, 3);
        seg(h.x, by, h.z, 0.5, h.x, by + 3.2, h.z, 0.25, h.col, 0.45 * a, 3, 1, 0); // a faint pillar so it can be found from afar
        if (h.disc) h.disc.a = a;
        if (rnd() < dt * 6 * QK) glow(h.x + (rnd() - 0.5) * 0.7, by - 0.3, h.z + (rnd() - 0.5) * 0.7, 0, 0.6 + rnd() * 0.8, 0, 0.8 + rnd() * 0.6, 0.08, 0.02, h.col, 2.6, 4, 0, 0);
      }
    };
    const stepTeles = (dt) => {
      for (let i = teles.length - 1; i >= 0; i--) {
        const h = teles[i]; if (!h.alive || !h.disc) { h.alive = false; teles.splice(i, 1); continue; }
        if (!h.manual) { h.t += dt; h.k = Math.min(1, h.t / h.dur); if (h.t >= h.dur) { h.disc.k = 1; h.end(); teles.splice(i, 1); continue; } }
        h.disc.k = h.k;
      }
    };

    relight();
    return fx;
  },
  /* ---------- the lab showcase: every effect in sequence, using only the public API (it doubles as the usage reference) ----------
     MFX.showcase(ctx, { x, z, yaw, dist 16, camera: false, only: [names], loop: false }) -> show
       show = { names[], i, name, t, done, view() -> {x,y,z,lx,ly,lz,fov} (a good camera for the running step), next(), stop() }
     The stage is `dist` metres in front of (x, z) along yaw (default: in front of the hero). camera: true also drives the
     interior camera (restored by stop()). Console: MFX.showcase(HMultiStory.ctx, { camera: true, loop: true }). */
  showcase(ctx, o) {
    o = o || {}; const fx = ctx.fx, H = ctx.H, T = ctx.T; if (!fx) return null; if (fx.demo) fx.demo.stop();
    const hero = ctx.hero, yaw = o.yaw !== undefined ? o.yaw : hero ? (hero.yaw !== undefined ? hero.yaw : hero.h || 0) : Math.PI, dist = o.dist === undefined ? 16 : o.dist;
    const fX = Math.sin(yaw), fZ = Math.cos(yaw), rX = -fZ, rZ = fX, ox = (o.x !== undefined ? o.x : hero ? hero.x : 0) + fX * dist, oz = (o.z !== undefined ? o.z : hero ? hero.z : 0) + fZ * dist;
    // stage space: r = metres to the right, f = metres away from the viewer, up = metres above the ground there
    const P = (r, f, up) => { const x = ox + rX * r + fX * f, z = oz + rZ * r + fZ * f; return [x, ctx.groundY(x, z) + (up || 0), z]; };
    const base = ctx.groundY(ox, oz), rnd = Math.random, every = (t, dt, p) => Math.floor(t / p) > Math.floor((t - dt) / p), at = (t, dt, t0) => t >= t0 && t - dt < t0;
    const shoot = (a, b, q) => fx.shoot(Object.assign({ x: a[0], y: a[1], z: a[2], tx: b[0], ty: b[1], tz: b[2] }, q));
    const owned = [], own = (h) => { owned.push(h); return h; }, dummies = [], objs = [];
    const dMat = new T.MeshStandardMaterial({ color: 0x1c2026, metalness: 0.6, roughness: 0.4 }), dGeo = new T.SphereGeometry(1, 14, 10);
    const dummy = (p, rad, hp) => { // a hovering practice target (team 'bad')
      const m = new T.Mesh(dGeo, dMat); m.position.set(p[0], p[1], p[2]); m.scale.set(rad, rad * 0.45, rad); ctx.scene.add(m);
      const e = ctx.add({ team: 'bad', kind: 'dummy', x: p[0], y: p[1], z: p[2], r: rad, hp: hp || 40, mesh: m, onKill() { m.visible = false; fx.explode(e.x, e.y, e.z, { power: 1.3, debris: 'metal' }); } });
      dummies.push(e); return e;
    };
    const obj = () => { const q = new T.Object3D(); ctx.scene.add(q); objs.push(q); return q; };
    const sweep = () => { for (const h of owned) { try { if (h.alive !== false) h.end(); } catch (e) { console.error(e); } } owned.length = 0; for (const e of dummies) { ctx.remove(e); if (e.mesh.parent) e.mesh.parent.remove(e.mesh); } dummies.length = 0; for (const q of objs) if (q.parent) q.parent.remove(q); objs.length = 0; };
    let L = {}; // per-step locals
    const steps = [
      { name: 'bolts', dur: 2.6, view: [3.5, -15, 2.3, -1, 0, 1.6, 55], tick(t, dt) {
        if (!every(t, dt, 0.085)) return;
        shoot(P(1.2, -11, 1.5), P(-1 + Math.sin(t * 3) * 3, 16, 1.2), { speed: 90, team: 'good', color: 0x4da3ff });                 // the pulse glove
        shoot(P(5, -12, 1.3), P(-4, 14, 2), { speed: 70, team: 'good', color: 0xb48cff, size: 0.26 });                                 // heavier, violet
        shoot(P(-7, 22, 9), P(Math.sin(t * 5) * 3, -3, 0.1), { speed: 34, team: 'bad', color: 0xff5a3c, dmg: 0 });                     // enemy fire rains down
      } },
      { name: 'kinds', dur: 3.4, view: [0, -15, 3, 0, 0, 2.4, 55], tick(t, dt) {
        if (!every(t, dt, 1.1) && !at(t, dt, 0.02)) return;
        ['orb', 'missile', 'ball', 'flame', 'shard', 'bolt'].forEach((k, i) => shoot(P(-11, -5 + i * 1.7, 2.2 + (i % 2) * 0.8), P(11, -5 + i * 1.7, 2.6 + (i % 2) * 0.8),
          { speed: 13 + i * 2, team: 'good', kind: k, life: 2.2, dmg: 5, color: [0xff5a3c, undefined, 0xffffff, 0xff9a3c, 0x5cf2a8, 0x4da3ff][i], muzzle: false }));
      } },
      { name: 'missiles', dur: 4.2, view: [6, -17, 2.5, 0, 6, 9, 60], go() { L.ts = [dummy(P(-12, 8, 13), 1.8), dummy(P(-4, 16, 17), 1.8), dummy(P(5, 12, 12), 1.8), dummy(P(13, 6, 15), 1.8)]; L.n = 0; }, tick(t, dt) {
        while (L.n < 8 && t > 0.3 + L.n * 0.07) { const a = P(0.3, -11, 2), n = L.n++; fx.shoot({ x: a[0], y: a[1], z: a[2], dx: rX * (n % 4 - 1.5) * 0.35 + fX * 0.3, dy: 1, dz: rZ * (n % 4 - 1.5) * 0.35 + fZ * 0.3, speed: 16, accel: 60, maxSpeed: 55, team: 'good', kind: 'missile', homing: L.ts[n % 4], turn: 5, arm: 0.18, dmg: 30, splash: 4, life: 5 }); }
      } },
      { name: 'beam', dur: 2.8, view: [5, -17, 2.6, -2, 2, 3, 55], go() { L.b = own(fx.beam({ color: 0xb48cff, width: 0.3 })); L.b2 = own(fx.beam({ color: 0xff5a3c, width: 0.18 })); }, tick(t) {
        const a = P(0.4, -11, 1.5), b = P(-6 + Math.sin(t * 1.4) * 7, 6, 0.1), c = P(-12, 20, 16), d = P(-8 + Math.sin(t) * 2, -2, 0);
        L.b.set(a[0], a[1], a[2], b[0], b[1], b[2]); L.b2.set(c[0], c[1], c[2], d[0], d[1], d[2]);
      } },
      { name: 'megabeam', dur: 3, view: [7, -20, 3, -3, 8, 5, 58], go() { L.b = own(fx.beam({ color: 0xb48cff, width: 1.3 })); }, tick(t) {
        const a = P(0.4, -11, 1.5), b = P(-14 + t * 6, 34, 22 - t * 6); L.b.set(a[0], a[1], a[2], b[0], b[1], b[2], t > 0.4); L.b.power = Math.min(1, t * 4) * (t > 2.6 ? Math.max(0, (3 - t) / 0.4) : 1); fx.shake(0.3);
      } },
      { name: 'explode', dur: 5, view: [0, -22, 4.5, 0, 0, 5, 55], tick(t, dt) {
        if (at(t, dt, 0.05)) { let p = P(-8, 0, 0.5); fx.explode(p[0], p[1], p[2], { power: 0.6 }); p = P(8, 2, 0.6); fx.explode(p[0], p[1], p[2], { power: 1.5 }); }
        if (at(t, dt, 1.3)) { const p = P(0, 6, 0.6); fx.explode(p[0], p[1], p[2], { power: 4 }); }
        if (at(t, dt, 2.9)) { let p = P(-9, 2, 11); fx.explode(p[0], p[1], p[2], { power: 1.4, color: 0x9b6bff }); p = P(9, 4, 10); fx.explode(p[0], p[1], p[2], { power: 1, color: 0x5cf2a8 }); p = P(0, 0, 13); fx.explode(p[0], p[1], p[2], { power: 1.2, debris: 'metal' }); }
      } },
      { name: 'fire', dur: 6, view: [3, -13, 3, 3.5, 0, 3.6, 55], go() {
        let p = P(-6, 0, 0.2); own(fx.fire(p[0], p[1], p[2], { size: 1.3 })); p = P(-1, -2, 0.2); own(fx.fire(p[0], p[1], p[2], { size: 0.6 }));
        p = P(7, 2, 0.5); own(fx.smokeColumn(p[0], p[1], p[2], { size: 1.6 })); p = P(13, 0, 0); own(fx.fire(p[0], p[1], p[2], { size: 1, color: 0x8a6bff, smoke: false }));
      } },
      { name: 'portal', dur: 5, view: [1.5, -12, 2, 0, 0, 2.4, 55], go() { const p = P(0, 0, 2.6); L.p = [own(fx.portal(p[0], p[1], p[2], { radius: 2.2, yaw: yaw + Math.PI, dur: 0.7 }))]; }, tick(t, dt) {
        if (at(t, dt, 1)) [[-7, 3, 0xffd23f], [7, 3, 0xff5a6e]].forEach(([r, f, c], i) => { const p = P(r, f, 2.2); L.p.push(own(fx.portal(p[0], p[1], p[2], { radius: 1.8, yaw: yaw + Math.PI + (i ? -0.3 : 0.3), color: c }))); });
        if (at(t, dt, 4.3)) for (const p of L.p) p.close(0.5);
      } },
      { name: 'shield', dur: 4, view: [1, -9, 2, 0.5, 0, 2.2, 55], go() {
        const q = obj(), p = P(-1.5, -4, 1.1); q.position.set(p[0], p[1], p[2]); L.s = own(fx.shield(q, { radius: 1.35 })); L.s.set(true); L.c = p;
        L.S = own(fx.shield(null, { radius: 5, color: 0xff5a6e })); const c = P(5, 6, 5); L.S.group.position.set(c[0], c[1], c[2]); L.S.set(true); L.C = c;
      }, tick(t, dt) {
        if (every(t, dt, 0.45) && t < 3.2) { const a = rnd() * 6.28, u = rnd() * 1.2 - 0.2; L.s.hit(L.c[0] - fX * 1.2 + rX * Math.cos(a) * 0.7, L.c[1] + u * 0.7, L.c[2] - fZ * 1.2 + rZ * Math.cos(a) * 0.7); L.S.hit(L.C[0] - fX * 4 + rX * Math.cos(a) * 3, L.C[1] + u * 3, L.C[2] - fZ * 4 + rZ * Math.cos(a) * 3); }
        if (at(t, dt, 3.3)) L.s.burst();
      } },
      { name: 'telegraph', dur: 3.6, view: [0, -18, 7, 0, 0, 0, 55], go() { L.q = [[-7, 0, 5, 1.6, 0xff4040], [6, -2, 3.2, 1.0, 0xffb347], [0, 12, 9, 2.6, 0xb48cff]]; for (const q of L.q) { const p = P(q[0], q[1]); own(fx.telegraph(p[0], p[2], q[2], q[3], q[4])); } }, tick(t, dt) {
        for (const q of L.q) if (at(t, dt, q[3])) { const p = P(q[0], q[1], 0.3); fx.explode(p[0], p[1], p[2], { power: q[2] / 3.2, color: q[4] === 0xb48cff ? q[4] : undefined }); }
      } },
      { name: 'storm', dur: 3.2, view: [0, -18, 4, 0, 0, 4.5, 55], tick(t, dt) {
        if (every(t, dt, 0.16)) { const a = P(-9 + rnd() * 18, 4, 14), b = P(-6 + rnd() * 12, rnd() * 6 - 2, 0.1); fx.lightning(a[0], a[1], a[2], b[0], b[1], b[2], { color: [0xa9c8ff, 0xb48cff, 0xffd23f][(t * 7 | 0) % 3], dur: 0.3 }); fx.spark(b[0], b[1] + 0.2, b[2], 8, 0xa9c8ff); }
        if (every(t, dt, 0.9) || at(t, dt, 0.05)) { let p = P(-5, 0, 0); fx.ring(p[0], p[1], p[2], { radius: 6, color: 0x4da3ff }); p = P(6, 0, 5); fx.ring(p[0], p[1], p[2], { radius: 5, color: 0xffd23f, dur: 0.8 }); p = P(0, -4, 0); fx.dust(p[0], p[1], p[2], { size: 1.6, n: 14 }); }
      } },
      { name: 'jets', dur: 3.6, view: [0, -12, 3, 0, 0, 2.6, 55], go() {
        L.o = obj(); L.j = [own(fx.jet(L.o, { offset: [-0.3, 0, 0], size: 1.6 })), own(fx.jet(L.o, { offset: [0.3, 0, 0], size: 1.6 })), own(fx.jet(L.o, { offset: [0, 0.4, 0], size: 2.4, color: 0xff9a3c }))];
        own(fx.trail(L.o, { color: 0xff5a6e, width: 0.5, len: 9 })); L.o2 = obj(); own(fx.trail(L.o2, { color: 0x5cf2a8, width: 0.25, len: 5 }));
      }, tick(t) {
        let p = P(Math.cos(t * 2.4) * 6, Math.sin(t * 2.4) * 3, 0); L.o.position.set(p[0], base + 2.6 + Math.sin(t * 4) * 0.9, p[2]); L.j[0].set(1); L.j[1].set(1); L.j[2].set(0.5 + 0.5 * Math.sin(t * 6));
        p = P(Math.cos(-t * 4 + 1) * 4, 2, 0); L.o2.position.set(p[0], base + 2 + Math.sin(t * 4 + 2) * 1.5, p[2]);
      } },
      { name: 'pickups', dur: 4, view: [0, -9, 2.2, 0, 0, 1.2, 50], go() { L.k = ['hp', 'energy', 'ult', 'token', 'cell'].map((k, i) => { const p = P(-4 + i * 2, 0, 1.1); return own(fx.pickup(p[0], p[1], p[2], { kind: k })); }); L.n = 0; }, tick(t) { while (L.n < 5 && t > 1.6 + L.n * 0.4) L.k[L.n++].collect(); } },
    ].filter(s => !o.only || o.only.indexOf(s.name) >= 0);
    const itf = H.interior, cam0 = itf && itf.camera;
    const show = fx.demo = {
      names: steps.map(s => s.name), i: -1, name: '', t: 0, done: false,
      view() { const s = steps[this.i]; if (!s) return null; const v = s.view, a = P(v[0], v[1]), b = P(v[3], v[4]); return { x: a[0], y: base + v[2], z: a[2], lx: b[0], ly: base + v[5], lz: b[2], fov: v[6] }; },
      next() { sweep(); L = {}; this.i++; if (this.i >= steps.length) { if (o.loop && steps.length) this.i = 0; else return this.stop(); } const s = steps[this.i]; this.name = s.name; this.t = 0; if (s.go) s.go(); },
      update(dt) { if (this.done) return; if (this.i < 0) this.next(); const s = steps[this.i]; if (!s) return; this.t += dt; if (s.tick) s.tick(this.t, dt); if (this.t >= s.dur) this.next(); },
      stop() { if (this.done) return; this.done = true; sweep(); dMat.dispose(); dGeo.dispose(); if (fx.demo === this) fx.demo = null; if (o.camera && itf && itf.camera === camFn) itf.camera = cam0; },
    };
    const camFn = (dt, cam) => { const v = show.view(); if (!v) return cam0 && cam0(dt, cam, { dx: 0, dy: 0 }); const k = fx.shakeAmt * 0.2; cam.position.set(v.x + (rnd() - 0.5) * k, v.y + (rnd() - 0.5) * k, v.z); cam.fov = v.fov; cam.updateProjectionMatrix(); cam.lookAt(v.lx, v.ly, v.lz); };
    if (o.camera && itf) itf.camera = camFn;
    return show;
  },
  stop() { if (this.fx) { try { this.fx.dispose(); } catch (e) { console.error(e); } } this.fx = null; },
};
window.MFX = MFX;
