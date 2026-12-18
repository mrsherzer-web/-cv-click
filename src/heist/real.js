/* HReal: the realism pipeline of chapter 3, mission 3 (GEFEN). It only acts while enabled and puts back every
   value it touched on disable(), so the other chapters render exactly as before.

   HReal.load(H)                       -> Promise: fetch the sky panoramas + PBR detail maps (idempotent, never rejects)
   HReal.enable(H, preset, opts?)      presets 'golden' | 'dusk' | 'night' (the shared city; the look follows Heist.tod:
                                       golden = tod 1, dusk = tod 0.5, night = tod 0) and 'interior' (a module's own scene).
                                       opts.tod: true also eases Heist.tod to the preset's time.
   HReal.disable()                     restore everything
   HReal.update(dt)                    per frame (heist.js calls it through H.postFx while enabled)
   HReal.cine({ dof: { focus, range, max }, letterbox: 0..1, shake: 0..1, ease })   eased cinematic camera; cine() = off.
                                       focus: metres from the camera, a THREE.Vector3 or an Object3D (auto-focus on it).
   HReal.room(scene, { probe, size, res, near, far, intensity, replace }) -> { env, update(), dispose() }
                                       PMREM reflections captured from the room by a cube camera (scene.environment).
   HReal.shadowLight(light, { size, bias, normalBias, radius, cam, near, far, root }) -> handle | null
                                       one shadow-casting light for an interior (2048 high, 1024 med, none on low);
                                       root: also flag that subtree's meshes to cast / receive. handle.release() undoes it.
   HReal.casters(root)                 cast / receive flags for a subtree with the same rules as the city.
   HReal.env                           the PMREM sky environment (others use it for their PBR materials)
   Owns: image-based light from a baked sky (panorama + scattering model), a camera-following sun shadow map,
   the sky dome with an HDR sun, the ocean (normal-mapped waves, sky reflection, sun glitter, shore foam), aerial
   perspective (height + sun-tinted haze), wet / PBR detail on asphalt, facades, sand and palm bark, and the post chain
   (filmic grade, light shafts, flare + veiling glare, depth of field, camera motion blur, letterbox, vignette, grain). */
const HReal = {
  on: false, preset: null, H: null, T: null, env: null, q: 'high', gen: 0, tex: {}, look: null,
  _load: null, _mats: null, _objs: null, _patched: null, _saved: null, _rts: null, _sweepT: 0, _lastSc: null,
  _cine: null, _t: 0, _skyTod: -9, _skyT: 0, _prevVP: null, _shake: null, _flags: null,

  /* ---------- the looks (linear-ish colours written as sRGB hex, converted once) ---------- */
  // keyed by Heist.tod: the outdoor look is interpolated between these, so a story tod animation carries the light
  KEYS: [
    { tod: 0, // night: navy sky, the city lights carry the frame
      sky: { zen: '#060a1c', hor: '#1b2346', horSun: '#2a2a52', anti: '#141a36', belt: '#1c2040', earth: '#0c1028', cloudLit: '#3a3a62', cloudDark: '#0b0d1c', ground: '#0a0a10', haze: '#1a1f38', glow: 0.0, cloud: 0.35, pano: 'night', panoGain: 0.55, panoK: 0.85, tint: '#ffffff', colz: 0, dome: 1 },
      sunI: 0.0, sunCol: '#9fb4ff', hemiI: 0.22, hemiS: '#4a5aa8', hemiG: '#120c18', envI: 0.55, fog: '#141a33', fogD: 0.0042, fogH: 0.010, exp: 1.12,
      wet: 0.62, rough: 0.34, bloomTh: 1.0, bloom: 0.8, shaft: 0.0, flare: 0.0, lamp: 1.0, stars: 1.0, sunDisc: 0.0,
      grade: { sat: 1.05, con: 1.06, sh: '#a9a6ff', hi: '#ffd9c2', lift: 0.012, warm: 0.0 } },
    { tod: 0.5, // dusk: the sun just set, an orange band under a deep blue, the lamps come on
      sky: { zen: '#18245a', hor: '#ff7a3a', horSun: '#ff8a44', anti: '#4a4a86', belt: '#9a6c9a', earth: '#2a3060', cloudLit: '#ff8a6a', cloudDark: '#2a2450', ground: '#151218', haze: '#6a5470', glow: 0.55, cloud: 0.45, pano: 'night', panoGain: 1.25, panoK: 0.7, tint: '#ffffff', colz: 0, dome: 1 },
      sunI: 0.0, sunCol: '#ff8a50', hemiI: 0.26, hemiS: '#8a86d8', hemiG: '#2a1a24', envI: 0.72, fog: '#5a4a6a', fogD: 0.0015, fogH: 0.012, exp: 1.0,
      wet: 0.58, rough: 0.36, bloomTh: 1.15, bloom: 0.7, shaft: 0.0, flare: 0.0, lamp: 0.85, stars: 0.25, sunDisc: 0.0,
      grade: { sat: 1.06, con: 1.05, sh: '#a8a2ff', hi: '#ffd0b0', lift: 0.014, warm: 0.2 } },
    { tod: 1, // golden hour: the video
      sky: { zen: '#4e4468', hor: '#f2906e', horSun: '#ffb066', anti: '#c4909a', belt: '#dba0a4', earth: '#7c7690', cloudLit: '#ffbc94', cloudDark: '#6a4858', ground: '#2a2024', haze: '#dc9a84', glow: 1.0, cloud: 0.5, pano: 'sunset', panoGain: 1.5, panoK: 1.0, tint: '#ff9478', colz: 0.6, dome: 1.25 },
      sunI: 3.0, sunCol: '#ffc796', hemiI: 0.06, hemiS: '#ffc8b4', hemiG: '#4a3036', envI: 0.62, fog: '#c98a7c', fogD: 0.00062, fogH: 0.008, exp: 0.82,
      wet: 0.5, rough: 0.3, bloomTh: 1.9, bloom: 0.42, shaft: 0.9, flare: 0.35, lamp: 0.25, stars: 0.0, sunDisc: 1.0,
      grade: { sat: 1.0, con: 1.1, sh: '#b6aed8', hi: '#ffe2cc', lift: 0.006, warm: 0.4 } },
    { tod: 2, // day (not used by mission 3, kept sane)
      sky: { zen: '#2f6fd0', hor: '#cfe6ff', horSun: '#fff0d8', anti: '#b8d4f4', belt: '#c8dcf4', earth: '#a8c4e8', cloudLit: '#ffffff', cloudDark: '#9aa8c0', ground: '#4a4a48', haze: '#c4d8ec', glow: 0.4, cloud: 0.35, pano: null, panoGain: 1, panoK: 0, tint: '#ffffff', colz: 0, dome: 1 },
      sunI: 4.0, sunCol: '#fff4e4', hemiI: 0.2, hemiS: '#dff0ff', hemiG: '#5a5660', envI: 1.0, fog: '#a9c9e6', fogD: 0.0016, fogH: 0.010, exp: 0.85,
      wet: 0.15, rough: 0.6, bloomTh: 2.2, bloom: 0.35, shaft: 0.15, flare: 0.1, lamp: 0.0, stars: 0.0, sunDisc: 1.0,
      grade: { sat: 1.02, con: 1.04, sh: '#c8ccff', hi: '#fff4e8', lift: 0.01, warm: 0.1 } },
  ],
  INTERIOR: { exp: 1.0, bloomTh: 1.4, bloom: 0.5, grade: { sat: 1.02, con: 1.12, sh: '#c2c0e4', hi: '#ffe6d0', lift: 0.006, warm: 0.25 } },
  PRESET_TOD: { golden: 1, dusk: 0.5, night: 0 },
  // the photo panoramas: where their sun / horizon sit (texture coords, t from the bottom) and their angular scale
  PANO: {
    sunset: { url: 'assets/m3/sky_sunset.jpg', sunU: 0.5, tHor: 0.4292, tSun: 0.4764, degPerT: 55, degPerU: 210, fit: 'sun' },
    night: { url: 'assets/m3/sky_night.jpg', sunU: 0.42, tHor: 0.39, tSun: 0.39, degPerT: 180, degPerU: 360, fit: 'flat' },
  },

  /* ---------- assets ---------- */
  load(H) {
    if (this._load) return this._load;
    const T = (H && H.T) || window.THREE; if (!T) return Promise.resolve(false);
    const L = new T.TextureLoader(), aniso = H && H.renderer ? Math.min(8, H.renderer.capabilities.getMaxAnisotropy()) : 4;
    const one = (key, url, srgb, repeat) => new Promise(res => {
      L.load(url, t => { t.encoding = srgb ? T.sRGBEncoding : T.LinearEncoding; if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; } this.tex[key] = t; res(true); }, undefined, () => res(false));
    });
    const jobs = [one('sunset', this.PANO.sunset.url, true, false), one('night', this.PANO.night.url, true, false)];
    for (const k of ['asphalt', 'sand', 'stucco', 'bark']) { jobs.push(one('t_' + k, 'assets/m3/tex_' + k + '.jpg', true, true)); jobs.push(one('n_' + k, 'assets/m3/nrm_' + k + '.jpg', false, true)); }
    this._load = Promise.all(jobs).then(r => { if (this.on) this.onLoaded(); return r.every(Boolean); });
    return this._load;
  },
  onLoaded() { this._skyTod = -9; this.patchAll(); },

  /* ---------- lifecycle ---------- */
  enable(H, preset, opts) {
    opts = opts || {}; preset = preset || 'golden';
    if (!H || !H.renderer || !H.T) return false;
    if (this.on && this.H !== H) this.disable();
    const T = this.T = H.T; this.H = H; const was = this.on;
    this.preset = preset; this.outdoor = preset !== 'interior';
    if (!was) {
      this.on = true; this.gen++; this._mats = new Map(); this._objs = new Map(); this._patched = new Map(); this._t = 0;
      const r = H.renderer, sm = r.shadowMap;
      this._saved = { mBright: H.mBright, mFinal: H.mFinal, smEnabled: sm.enabled, smType: sm.type, smAuto: sm.autoUpdate, sunCast: H.lights.sun.castShadow, envScene: H.scene.environment, haze: HWorld.hazeSkyline, exposure: r.toneMappingExposure };
      this._cine = { dof: 0, tDof: 0, focus: 8, tFocus: 8, focusObj: null, range: 3, tRange: 3, max: 10, tMax: 10, lb: 0, tLb: 0, shake: 0, tShake: 0, ease: 0.8 };
      this._shake = { q: new T.Quaternion(), on: false, e: new T.Euler() };
      this._prevVP = new T.Matrix4(); this._vp = new T.Matrix4(); this._hasPrev = false;
      this.q = H.q;
      this.installChunks();
      this.buildPost();
      H.postFx = this.fx;
      this.load(H);
    }
    if (this.outdoor) {
      if (opts.tod && this.PRESET_TOD[preset] !== undefined) { H.todTarget = this.PRESET_TOD[preset]; H.todRate = H.todRate || 0.6; }
      this.buildOutdoor();
      HWorld.hazeSkyline = true; H.applyTod();
    } else this.dropOutdoor();
    this.apVer = (this.apVer || 0) + 1; this.writeChunks();
    this.computeLook(true);
    this._sweepT = 0; this._lastSc = null;
    if (this.outdoor) this.sweep(H.scene, true);
    this.patchAll();
    return true;
  },
  disable() {
    if (!this.on) return;
    const H = this.H, T = this.T, r = H.renderer;
    this.on = false; if (H.postFx === this.fx) H.postFx = null;
    try {
      for (const [m, rec] of this._mats) { m.defines = rec.defines; if (rec.env !== undefined) m.envMap = rec.env; m.needsUpdate = true; }
      for (const [o, rec] of this._objs) { o.castShadow = rec[0]; o.receiveShadow = rec[1]; o.customDepthMaterial = rec[2]; }
      for (const [m, rec] of this._patched) { const P = Object.getPrototypeOf(m); for (const k in rec) { if (k === 'normalScale' || k === 'color') m[k].copy(rec[k]); else if (rec[k] === P[k]) delete m[k]; else m[k] = rec[k]; } m.needsUpdate = true; }
      for (const k of ['_sandMap', '_barkMap']) if (this[k]) { this[k].dispose(); this[k] = null; }
      this._mats.clear(); this._objs.clear(); this._patched.clear();
      this.dropOutdoor();
      const s = this._saved;
      if (r) { r.shadowMap.enabled = s.smEnabled; r.shadowMap.type = s.smType; r.shadowMap.autoUpdate = s.smAuto; r.shadowMap.needsUpdate = true; r.toneMappingExposure = s.exposure; }
      if (H.lights && H.lights.sun) { H.lights.sun.castShadow = s.sunCast; }
      if (H.mFinal === this.mFinal) H.mFinal = s.mFinal;
      if (H.mBright === this.mBright) H.mBright = s.mBright;
      if (H.scene) H.scene.environment = s.envScene;
      HWorld.hazeSkyline = s.haze;
      if (H.scene && H.lights) H.applyTod(); // fog, lights, road wetness, lamp pools back to HWorld's palette
      if (this._shake.on && H.camera) { H.camera.quaternion.copy(this._shake.q); this._shake.on = false; }
      for (const k in this._rts || {}) this._rts[k].dispose();
      for (const m of [this.mFinal, this.mBright, this.mMask, this.mRad, this.mVis]) if (m) m.dispose();
      if (this.env) { this.env.dispose(); this.env = null; }
      if (this._envRT) { this._envRT.dispose(); this._envRT = null; }
      if (this._skyRT) { this._skyRT.dispose(); this._skyRT = null; }
      if (this._pmrem) { this._pmrem.dispose(); this._pmrem = null; }
    } catch (e) { console.error(e); }
    this._rts = null; this.mFinal = this.mBright = this.mMask = this.mRad = this.mVis = null; this.preset = null;
  },

  /* ---------- the heist.js seam (H.postFx) ---------- */
  fx: {
    update(dt) { HReal.update(dt); },
    pre(real, sc, indoor) { HReal.pre(real, sc, indoor); },
    post(f, real, indoor) { HReal.post(f, real, indoor); },
    after() { HReal.after(); },
    get reflMask() { return HReal.on && HReal.outdoor && HReal.q === 'high' ? 0xffffffff : 0; },
  },
  update(dt) {
    if (!this.on) return;
    this._t += dt;
    const c = this._cine, k = 1 - Math.exp(-dt * 4 / Math.max(0.05, c.ease));
    if (c.focusObj) c.tFocus = this.focusDist(c.focusObj);
    c.dof += (c.tDof - c.dof) * k; c.focus += (c.tFocus - c.focus) * k; c.range += (c.tRange - c.range) * k; c.max += (c.tMax - c.max) * k;
    c.lb += (c.tLb - c.lb) * k; c.shake += (c.tShake - c.shake) * k;
    if (this.ocean) this.ocean.material.uniforms.uTime.value = this._t;
  },
  focusDist(o) {
    const cam = this.H.camera, v = this._fv || (this._fv = new this.T.Vector3()), f = this._ff || (this._ff = new this.T.Vector3());
    if (o.isObject3D) o.getWorldPosition(v); else v.copy(o);
    cam.getWorldDirection(f); return Math.max(0.3, v.sub(cam.position).dot(f));
  },
  pre(real, sc, indoor) {
    if (!this.on) return;
    const H = this.H, T = this.T;
    if (H.q !== this.q) { this.q = H.q; this.patchAll(); this.apVer++; this.writeChunks(); }
    this.computeLook(false);
    // new objects (traffic, people, a module's props) get the flags + defines within a few frames
    this._sweepT -= real || 0;
    if (sc !== this._lastSc || this._sweepT <= 0) { this.sweep(sc, sc !== this._lastSc); this._sweepT = 0.25; this._lastSc = sc; }
    const L = this.look, cam = H.camera, sm = H.renderer.shadowMap;
    if (!indoor && this.outdoor) {
      this.applyLook();
      // the sun's shadow map follows the camera, texel-snapped so the edges don't swim
      const sun = H.lights.sun, dir = H.lights.sunDir || this._sd || (this._sd = new T.Vector3(1, 0.13, -0.42).normalize());
      const shadows = this.q !== 'low' && L.sunI > 0.05 && dir.y > 0.005 && !this.noShadow;
      sun.castShadow = shadows; sm.enabled = this.q !== 'low' || this._saved.smEnabled; sm.type = T.PCFSoftShadowMap; sm.autoUpdate = false; sm.needsUpdate = true;
      if (shadows) {
        const R = this.q === 'high' ? 78 : 56, size = this.q === 'high' ? 2048 : 1024, s = sun.shadow;
        if (s.mapSize.x !== size) { s.mapSize.set(size, size); if (s.map) { s.map.dispose(); s.map = null; } }
        const fw = this._fw || (this._fw = new T.Vector3()); cam.getWorldDirection(fw); fw.y = 0; if (fw.lengthSq() < 1e-6) fw.set(0, 0, 1); fw.normalize();
        const c = this._fc || (this._fc = new T.Vector3()); c.copy(cam.position).addScaledVector(fw, R * 0.55); c.y = 0;
        const zl = this._zl || (this._zl = new T.Vector3()), xl = this._xl || (this._xl = new T.Vector3()), yl = this._yl || (this._yl = new T.Vector3());
        zl.copy(dir).normalize(); xl.set(0, 1, 0).cross(zl).normalize(); yl.copy(zl).cross(xl);
        const tx = 2 * R / size, a = c.dot(xl), b = c.dot(yl);
        c.addScaledVector(xl, Math.round(a / tx) * tx - a).addScaledVector(yl, Math.round(b / tx) * tx - b);
        sun.position.copy(c).addScaledVector(zl, 420); sun.target.position.copy(c); sun.target.updateMatrixWorld();
        const sc2 = s.camera; sc2.left = -R; sc2.right = R; sc2.top = R * 0.75; sc2.bottom = -R * 0.75; sc2.near = 20; sc2.far = 900; sc2.updateProjectionMatrix();
        s.bias = -0.0004; s.normalBias = this.q === 'high' ? 0.035 : 0.06; s.radius = 1;
      }
      if (this.sky) { this.sky.position.copy(cam.position); }
      if (HWorld.sunSprites) for (const sp of HWorld.sunSprites) sp.visible = false;
      if (HWorld.sky) HWorld.sky.visible = !this.sky;
    } else { sm.needsUpdate = true; }
    // a handheld camera: tiny smooth rotations (restored in after())
    const c = this._cine;
    if (c.shake > 0.002 && cam) {
      const t = this._t, a = c.shake * 0.006;
      this._shake.q.copy(cam.quaternion); this._shake.on = true;
      const e = this._shake.e; e.set((Math.sin(t * 1.7) * 0.6 + Math.sin(t * 4.3 + 1.3) * 0.25 + Math.sin(t * 9.1) * 0.08) * a, (Math.sin(t * 1.3 + 2.1) * 0.6 + Math.sin(t * 3.7) * 0.3) * a, Math.sin(t * 1.1 + 0.7) * 0.4 * a, 'YXZ');
      const dq = this._dq || (this._dq = new T.Quaternion()); dq.setFromEuler(e); cam.quaternion.multiply(dq); cam.updateMatrixWorld();
    }
  },
  post(f, real, indoor) {
    if (!this.on || !this.mFinal) return;
    const H = this.H, T = this.T, u = this.mFinal.uniforms, L = indoor || !this.outdoor ? this.INTERIOR : this.look, cam = H.camera;
    this.ensureRTs();
    // exposure / bloom / grade
    u.uExp.value = indoor && H.interior && H.interior.exposure ? H.interior.exposure : L.exp;
    u.uBloom.value = L.bloom; this.mBright.uniforms.uTh2.value = indoor && H.interior && H.interior.bloomTh ? Math.max(1.0, H.interior.bloomTh * 0.7) : L.bloomTh;
    const g = L.grade; u.uSat.value = g.sat; u.uCon.value = g.con; u.uSh.value.copy(g.shC); u.uHi.value.copy(g.hiC); u.uLift.value = g.lift; u.uWarm.value = g.warm;
    u.uGradeN.value = indoor ? (H.interior && H.interior.grade !== undefined ? H.interior.grade : 0.3) * 0.5 : 0; // heist's night violet only for interiors that ask
    u.uRes.value.set(H.W, H.H);
    // the sun on screen: light shafts, flare, veiling glare
    let shaft = 0, flare = 0;
    if (!indoor && this.outdoor && (L.shaft > 0 || L.flare > 0)) {
      const sd = H.lights.sunDir, sp = this._sp || (this._sp = new T.Vector3());
      if (sd && sd.y > -0.02) {
        sp.copy(sd).multiplyScalar(2000).add(cam.position).project(cam);
        const fw = this._fw2 || (this._fw2 = new T.Vector3()); cam.getWorldDirection(fw);
        const facing = fw.dot(sd), onScr = Math.max(Math.abs(sp.x), Math.abs(sp.y));
        const k = HX.clamp((facing - 0.1) / 0.4, 0, 1) * HX.clamp((1.6 - onScr) / 0.6, 0, 1);
        if (k > 0.001) {
          u.uSunUV.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5); shaft = L.shaft * k; flare = L.flare * k * HX.clamp((1.15 - onScr) / 0.3, 0, 1);
          const rt = this._rts, m = this.mMask.uniforms;
          m.tIn.value = H.rtScene.texture; m.uSun.value.copy(u.uSunUV.value); m.uAsp.value = H.W / H.H; H.pass(this.mMask, rt.a);
          const rr = this.mRad.uniforms; rr.uSun.value.copy(u.uSunUV.value);
          rr.tIn.value = rt.a.texture; rr.uLen.value = 0.95; H.pass(this.mRad, rt.b);
          rr.tIn.value = rt.b.texture; rr.uLen.value = 0.3; H.pass(this.mRad, rt.a);
          const vu = this.mVis.uniforms; vu.tIn.value = H.rtScene.texture; vu.uSun.value.copy(u.uSunUV.value); vu.uR.value.set(0.012 * H.H / H.W, 0.012); H.pass(this.mVis, rt.v);
        }
      }
    }
    u.uShaftK.value = shaft; u.uFlareK.value = flare; u.tShaft.value = this._rts.a.texture; u.tVis.value = this._rts.v.texture;
    u.uSunCol.value.copy(this.look ? this.look.sunC : this._white || (this._white = new T.Color(1, 1, 1)));
    // depth of field + letterbox (cine)
    const c = this._cine; u.uLetter.value = c.lb;
    u.uDof.value = this.q === 'high' ? c.dof : 0; u.uFocus.value = c.focus; u.uRange.value = Math.max(0.2, c.range); u.uMaxCoc.value = c.max * H.H / 720;
    // camera motion blur at speed (car chases)
    const v = H.player && H.player.inCar, spd = v ? Math.abs(v.vF) : 0;
    let mb = this.q === 'high' && !indoor && !H.camOverride ? HX.clamp((spd - 14) / 30, 0, 1) * 0.9 : 0;
    if (c.mb !== undefined) mb = c.mb;
    cam.updateMatrixWorld(); this._vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    u.uMB.value = this._hasPrev ? mb : 0; u.uPrevVP.value.copy(this._prevVP); u.uCamW.value.copy(cam.matrixWorld);
    const th = Math.tan(cam.fov * Math.PI / 360); u.uTanH.value.set(th * cam.aspect, th);
    u.uGrain.value = this.q === 'low' ? 0 : 0.022;
  },
  after() {
    if (!this.on) return;
    const cam = this.H.camera;
    if (this._shake.on) { cam.quaternion.copy(this._shake.q); cam.updateMatrixWorld(); this._shake.on = false; }
    this._prevVP.copy(this._vp); this._hasPrev = true;
  },

  /* ---------- cinematic camera ---------- */
  cine(o) {
    if (!this._cine) return;
    o = o || {}; const c = this._cine;
    c.ease = o.ease !== undefined ? o.ease : 0.8;
    if (o.dof) {
      c.tDof = 1; const f = o.dof.focus;
      c.focusObj = f && (f.isObject3D || f.isVector3) ? f : null; if (!c.focusObj) c.tFocus = typeof f === 'number' ? f : 6;
      c.tRange = o.dof.range !== undefined ? o.dof.range : 2.5; c.tMax = o.dof.max !== undefined ? o.dof.max : 10;
      if (o.snap) { c.dof = 1; c.focus = c.focusObj ? this.focusDist(c.focusObj) : c.tFocus; c.range = c.tRange; c.max = c.tMax; }
    } else { c.tDof = 0; c.focusObj = null; }
    c.tLb = o.letterbox || 0; c.tShake = o.shake || 0; c.mb = o.motionBlur;
    if (o.snap) { c.lb = c.tLb; c.shake = c.tShake; if (!o.dof) c.dof = 0; }
  },

  /* ---------- interiors ---------- */
  room(scene, o) {
    o = o || {}; const H = this.H || window.Heist, T = H.T, r = H.renderer;
    const res = o.res || (H.q === 'high' ? 256 : 128);
    const crt = new T.WebGLCubeRenderTarget(res, { type: H.hdrType || T.UnsignedByteType, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, encoding: T.LinearEncoding });
    const cc = new T.CubeCamera(o.near || 0.1, o.far || Math.max(30, (o.size || 12) * 4), crt);
    const p = o.probe || new T.Vector3(0, 1.6, 0); cc.position.copy(p); scene.add(cc);
    const pm = new T.PMREMGenerator(r), keepI = new Map(), ki = o.intensity !== undefined ? o.intensity : 0.55;
    const h = { env: null, scene, cube: cc,
      update: () => {
        const was = scene.environment, tm = r.toneMapping, oe = r.outputEncoding, rt = r.getRenderTarget(), sm = r.shadowMap.autoUpdate;
        r.toneMapping = T.NoToneMapping; r.shadowMap.autoUpdate = true; cc.update(r, scene); r.toneMapping = tm; r.outputEncoding = oe; r.shadowMap.autoUpdate = sm; r.setRenderTarget(rt);
        const old = h.env; h.env = pm.fromCubemap(crt.texture).texture; scene.environment = h.env;
        if (o.replace) scene.traverse(m => { const ms = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : []; for (const x of ms) if (x && x.envMap === H.env) { x.envMap = h.env; x.needsUpdate = true; } else if (x && old && x.envMap === old) x.envMap = h.env; });
        // the probe already holds the lit room (one bounce), so it lights at a fraction (each material's own value is kept and restored)
        scene.traverse(m => { const ms = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
          for (const x of ms) if (x && x.envMapIntensity !== undefined && !x.userData.rlKeepEnvI) { if (!keepI.has(x)) keepI.set(x, x.envMapIntensity); x.envMapIntensity = keepI.get(x) * ki; } });
        if (old && old !== was) old.dispose(); else if (old) old.dispose();
        return h.env;
      },
      dispose: () => { for (const [x, v] of keepI) x.envMapIntensity = v; keepI.clear(); scene.remove(cc); crt.dispose(); if (h.env) { if (scene.environment === h.env) scene.environment = null; h.env.dispose(); } pm.dispose(); },
    };
    h.update();
    return h;
  },
  shadowLight(light, o) {
    o = o || {}; const H = this.H || window.Heist, T = H.T, r = H.renderer;
    if (!light || H.q === 'low') return null;
    const size = o.size || (H.q === 'high' ? 2048 : 1024), s = light.shadow;
    const prev = { cast: light.castShadow, en: r.shadowMap.enabled, type: r.shadowMap.type, auto: r.shadowMap.autoUpdate };
    light.castShadow = true; s.mapSize.set(size, size); if (s.map) { s.map.dispose(); s.map = null; }
    s.bias = o.bias !== undefined ? o.bias : -0.0005; s.normalBias = o.normalBias !== undefined ? o.normalBias : 0.02; s.radius = o.radius || 2;
    const c = s.camera;
    if (c.isOrthographicCamera && o.cam) { c.left = -o.cam; c.right = o.cam; c.top = o.cam; c.bottom = -o.cam; }
    if (o.near) c.near = o.near; if (o.far) c.far = o.far; c.updateProjectionMatrix();
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = true; r.shadowMap.needsUpdate = true;
    if (o.root) this.casters(o.root);
    const mats = []; if (o.root) o.root.traverse(m => { if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => { x.needsUpdate = true; mats.push(x); }); });
    return { light, release: () => { light.castShadow = prev.cast; r.shadowMap.enabled = prev.en; r.shadowMap.type = prev.type; r.shadowMap.autoUpdate = prev.auto; for (const x of mats) x.needsUpdate = true; } };
  },
  casters(root) { if (!root) return; const T = this.T || (window.Heist && Heist.T); if (!T) return; this.T = T; root.traverse(o => this.flagShadow(o, null)); },

  /* ---------- material + shadow sweep ---------- */
  isLit(m) { return !!(m && (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial)); },
  sweep(root, full) {
    if (!root) return;
    const gen = this.gen;
    root.traverse(o => {
      if (o.userData.rlG === gen) return; o.userData.rlG = gen;
      if (o.userData.rlSkip) return;
      if (!(o.isMesh || o.isPoints || o.isLine)) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) this.procMat(m);
      if (this.outdoor && root === this.H.scene) this.flagShadow(o, this._objs);
    });
  },
  flagShadow(o, rec) {
    if (!o.isMesh || o.userData.rlSkip) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!this.isLit(m)) return;
    if (rec && !rec.has(o)) rec.set(o, [o.castShadow, o.receiveShadow, o.customDepthMaterial]);
    o.receiveShadow = true;
    if (m.transparent || o.userData.rlNoCast || m.visible === false) return;
    const g = o.geometry; if (!g) return;
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox, s = o.isInstancedMesh ? 1 : Math.max(Math.abs(o.scale.x), Math.abs(o.scale.y), Math.abs(o.scale.z), 1e-3);
    const h = (bb.max.y - bb.min.y) * s, w = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * s;
    if (h < 0.22 && w > 1.5) return;       // flat ground pieces receive only
    if (w > 140 && h < 8) return;          // the big slabs (beach slope, plazas)
    o.castShadow = true;
    if (m.alphaTest > 0 && m.map && !o.customDepthMaterial) {
      const T = this.T, key = m.map.uuid + m.alphaTest; this._dm = this._dm || {};
      o.customDepthMaterial = this._dm[key] || (this._dm[key] = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: m.map, alphaTest: m.alphaTest, side: T.DoubleSide }));
    }
  },
  procMat(m) {
    if (!m || this._mats.has(m)) return;
    if (m.isShaderMaterial || m.isRawShaderMaterial || m.isSpriteMaterial || m.isMeshDepthMaterial || m.isMeshDistanceMaterial || m.isShadowMaterial || m.isMeshNormalMaterial) return;
    if (!(m.isMeshBasicMaterial || m.isPointsMaterial || m.isLineBasicMaterial || this.isLit(m) || m.isMeshMatcapMaterial)) return;
    const rec = { defines: m.defines };
    const d = Object.assign({}, m.defines || {}); d.RL_D = '';
    if (this.outdoor) d.RL_AP = String(this.apVer);
    if (this.H.bloom && !m.transparent && !m.isPointsMaterial && !m.isLineBasicMaterial) d.RL_DA = '';
    if (this.isLit(m)) d.RL_AO = '';
    m.defines = d;
    if (this.outdoor && this.env && m.envMap && m.envMap === this.H.env && !m.userData.rlKeepEnv) { rec.env = m.envMap; m.envMap = this.env; }
    m.needsUpdate = true; this._mats.set(m, rec);
  },
  rebuildDefines() { // a preset / quality switch: new aerial-perspective constants -> recompile what we processed
    for (const [m] of this._mats) { const d = Object.assign({}, m.defines); if (this.outdoor) d.RL_AP = String(this.apVer); else delete d.RL_AP; m.defines = d; m.needsUpdate = true; }
  },

  /* ---------- global shader chunks (inert unless a material carries the RL_* defines) ---------- */
  installChunks() {
    const C = this.T.ShaderChunk; if (C.__rl) return; C.__rl = true;
    this._orig = { common: C.common, project_vertex: C.project_vertex, fog_fragment: C.fog_fragment, dithering_fragment: C.dithering_fragment, aomap_fragment: C.aomap_fragment };
    C.common = this._orig.common + '\n#ifdef RL_D\nvarying vec3 vRlView;\n#endif\n';
    C.project_vertex = this._orig.project_vertex + '\n#ifdef RL_D\nvRlView = mvPosition.xyz;\n#endif\n';
    C.dithering_fragment = '#ifdef RL_DA\ngl_FragColor.a = -vRlView.z / ( -vRlView.z + 40.0 );\n#endif\n' + this._orig.dithering_fragment;
    // ground-contact ambient occlusion: indirect light fades toward the ground on walls, car sides, legs
    C.aomap_fragment = this._orig.aomap_fragment + `
#if defined( RL_AO ) && defined( RL_D )
{
  vec3 rlWP = cameraPosition + vRlView * mat3( viewMatrix );
  vec3 rlN = geometryNormal * mat3( viewMatrix );
  float rlAo = mix( 0.42, 1.0, smoothstep( -0.05, 1.5, rlWP.y ) );
  rlAo = mix( rlAo, 1.0, clamp( rlN.y, 0.0, 1.0 ) );
  reflectedLight.indirectDiffuse *= rlAo;
  reflectedLight.indirectSpecular *= mix( rlAo, 1.0, 0.4 );
}
#endif
`;
  },
  writeChunks() {
    const T = this.T, C = T.ShaderChunk, sd = this.H.lights.sunDir || new T.Vector3(1, 0.13, -0.42).normalize();
    const az = new T.Vector3(sd.x, 0, sd.z).normalize(), f = v => v.toFixed(5);
    const K = this.KEYS[2];
    // aerial perspective: exponential height fog integrated along the view ray, warmer toward the sun
    C.fog_fragment = `
#if defined( USE_FOG ) && defined( RL_AP ) && defined( RL_D )
{
  vec3 rlW = vRlView * mat3( viewMatrix );
  float rlD = length( rlW );
  vec3 rlDir = rlW / max( rlD, 1e-3 );
  float rlHF = ${f(this.look ? this.look.fogH : K.fogH)};
  float rlY0 = cameraPosition.y, rlDy = rlW.y;
  float rlE0 = exp( -max( rlY0, -20.0 ) * rlHF );
  float rlInt = abs( rlDy ) > 0.05 ? ( rlE0 - exp( -max( rlY0 + rlDy, -20.0 ) * rlHF ) ) / ( rlDy * rlHF ) : rlE0;
  float fogFactor = 1.0 - exp( -fogDensity * rlD * rlInt );
  float rlS = max( dot( rlDir, vec3( ${f(az.x)}, 0.0, ${f(az.z)} ) ), 0.0 );
  vec3 rlC = fogColor * mix( vec3( 0.86, 0.86, 1.06 ), vec3( 1.34, 1.04, 0.74 ), rlS * rlS * rlS ) + fogColor * vec3( 1.2, 0.75, 0.42 ) * pow( rlS, 24.0 ) * 0.9;
  gl_FragColor.rgb = mix( gl_FragColor.rgb, rlC, fogFactor );
}
#else
${this._orig.fog_fragment}
#endif
`;
    if (this._mats) this.rebuildDefines();
  },

  /* ---------- the look of the moment ---------- */
  computeLook(force) {
    const T = this.T, H = this.H, tod = HX.clamp(H.tod, 0, 2), K = this.KEYS;
    let i = 0; while (i < K.length - 2 && tod > K[i + 1].tod) i++;
    const a = K[i], b = K[i + 1], k = HX.clamp((tod - a.tod) / (b.tod - a.tod), 0, 1);
    const sig = tod.toFixed(3) + (HWorld.dry ? 'd' : 'w');
    if (!force && this._lookSig === sig && this.look) return this.look;
    this._lookSig = sig;
    const C = (p, q) => new T.Color(p).convertSRGBToLinear().lerp(new T.Color(q).convertSRGBToLinear(), k), N = (p, q) => p + (q - p) * k;
    const L = {};
    for (const n of ['sunI', 'hemiI', 'envI', 'fogD', 'fogH', 'exp', 'wet', 'rough', 'bloomTh', 'bloom', 'shaft', 'flare', 'lamp', 'stars', 'sunDisc']) L[n] = N(a[n], b[n]);
    L.sunC = C(a.sunCol, b.sunCol); L.hemiS = C(a.hemiS, b.hemiS); L.hemiG = C(a.hemiG, b.hemiG); L.fogC = C(a.fog, b.fog);
    L.sky = {}; for (const n of ['zen', 'hor', 'horSun', 'anti', 'belt', 'earth', 'cloudLit', 'cloudDark', 'ground', 'haze']) L.sky[n] = C(a.sky[n], b.sky[n]);
    for (const n of ['glow', 'cloud', 'panoGain', 'colz', 'dome']) L.sky[n] = N(a.sky[n], b.sky[n]);
    L.sky.tint = C(a.sky.tint, b.sky.tint);
    // which photo: the nearer key's panorama, faded through the blend
    if (a.sky.pano === b.sky.pano) { L.sky.pano = a.sky.pano; L.sky.panoK = N(a.sky.panoK, b.sky.panoK); }
    else if (k < 0.5) { L.sky.pano = a.sky.pano; L.sky.panoK = a.sky.panoK * (1 - k * 2); }
    else { L.sky.pano = b.sky.pano; L.sky.panoK = b.sky.panoK * (k * 2 - 1); }
    const G = (n) => N(a.grade[n], b.grade[n]);
    L.grade = { sat: G('sat'), con: G('con'), lift: G('lift'), warm: G('warm'), shC: C(a.grade.sh, b.grade.sh), hiC: C(a.grade.hi, b.grade.hi) };
    if (HWorld.dry) { L.wet *= 0.25; L.rough = Math.max(L.rough, 0.7); }
    if (!this.INTERIOR.grade.shC) { const g = this.INTERIOR.grade; g.shC = new T.Color(g.sh).convertSRGBToLinear(); g.hiC = new T.Color(g.hi).convertSRGBToLinear(); }
    this.look = L;
    if (this.outdoor && (force || (Math.abs(tod - this._skyTod) > 0.015 && this._t - (this._bakeAt || -9) > 0.3))) { this._skyTod = tod; this._bakeAt = this._t; this.bakeSky(); }
    return L;
  },
  applyLook() {
    const H = this.H, L = this.look, li = H.lights;
    li.sun.color.copy(L.sunC); li.sun.intensity = L.sunI;
    li.hemi.color.copy(L.hemiS); li.hemi.groundColor.copy(L.hemiG); li.hemi.intensity = L.hemiI;
    if (H.scene.fog) { H.scene.fog.color.copy(L.fogC); H.scene.fog.density = L.fogD; }
    if (H.reflK) H.reflK.value = L.wet;
    for (const m of [HWorld.mats.road, HWorld.mats.cross]) if (m) m.roughness = L.rough;
    if (HWorld.mats.pool) HWorld.mats.pool.opacity = 0.32 * L.lamp;
    for (const g of HWorld.glowSets || []) g.mat.opacity = g.base * (g.keepDay ? 1 : Math.max(L.lamp, 0.35 * (HWorld.todPal ? HWorld.todPal.neon : 1)));
    H.scene.environment = this.env;
    H.renderer.toneMappingExposure = L.exp;
    if (HWorld.skylineHaze && HWorld.skylineHaze.visible) { const m = HWorld.skylineHaze.material, hz = L.sky.haze; m.color.setRGB(hz.r, hz.g, hz.b).multiplyScalar(0.62); }
  },

  /* ---------- outdoor pieces: baked sky, IBL, dome, ocean, detail maps ---------- */
  buildOutdoor() {
    const H = this.H, T = this.T;
    if (!this._pmrem) this._pmrem = new T.PMREMGenerator(H.renderer);
    if (!this.sky) {
      const mat = new T.ShaderMaterial({
        uniforms: { tSky: { value: null }, uSun: { value: new T.Vector3(1, 0.1, 0) }, uSunC: { value: new T.Color() }, uDisc: { value: 1 }, uStars: { value: 0 }, uTime: { value: 0 }, uGain: { value: 1 } },
        vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
        fragmentShader: `uniform sampler2D tSky; uniform vec3 uSun, uSunC; uniform float uDisc, uStars, uTime, uGain; varying vec3 vD;
          vec2 eqUv(vec3 d){ return vec2(atan(d.z, d.x) * 0.1591549 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.3183099 + 0.5); }
          float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
          void main(){
            vec3 d = normalize(vD);
            vec3 col = texture2D(tSky, eqUv(d)).rgb * uGain;
            float cs = dot(d, normalize(uSun)), ang = acos(clamp(cs, -1.0, 1.0)), R = 0.0085;
            float disc = 1.0 - smoothstep(R * 0.82, R, ang), limb = 0.55 + 0.45 * sqrt(max(0.0, 1.0 - (ang / R) * (ang / R)));
            float hz = smoothstep(-0.004, 0.02, d.y);
            col += uSunC * vec3(1.0, 0.86, 0.66) * disc * limb * 38.0 * uDisc * hz;
            col += uSunC * pow(max(cs, 0.0), 1800.0) * 6.0 * uDisc * hz;
            vec3 g = floor(d * 520.0); float st = step(0.9972, hash(g)) * smoothstep(0.04, 0.35, d.y) * (0.55 + 0.45 * sin(uTime * 1.7 + hash(g) * 40.0));
            col += vec3(0.9, 0.95, 1.0) * st * uStars * 1.6;
            gl_FragColor = vec4(col, 1.0);
            #include <tonemapping_fragment>
            #include <encodings_fragment>
          }`,
        side: T.BackSide, depthWrite: false, fog: false,
      });
      const sky = this.sky = new T.Mesh(new T.SphereGeometry(2500, 48, 24), mat);
      sky.frustumCulled = false; sky.renderOrder = -10; sky.userData.rlSkip = true; sky.name = 'rl_sky'; sky.layers.enable(1);
    }
    if (!this.sky.parent) H.scene.add(this.sky);
    // the ocean: HWorld's water plane wears our material while enabled
    if (!this.ocean) {
      let water = null; H.scene.traverse(o => { if (o.isMesh && o.material === HWorld.waterMat) water = o; });
      if (water) {
        const mat = this.makeOcean(water.position.y);
        this.ocean = { mesh: water, orig: water.material, material: mat }; water.material = mat; water.userData.rlSkip = true;
      }
    }
    // the dome follows the sun
    this.bakeSky();
  },
  dropOutdoor() {
    const H = this.H;
    if (this.sky && this.sky.parent) this.sky.parent.remove(this.sky);
    if (this.sky) { this.sky.geometry.dispose(); this.sky.material.dispose(); this.sky = null; }
    if (HWorld.sky) HWorld.sky.visible = true;
    if (this.ocean) { this.ocean.mesh.material = this.ocean.orig; this.ocean.mesh.userData.rlSkip = false; this.ocean.material.dispose(); if (this._waveTex) { this._waveTex.dispose(); this._waveTex = null; } this.ocean = null; }
    if (H && H.lights && H.lights.sun) H.lights.sun.castShadow = this._saved ? this._saved.sunCast : false;
  },
  // equirect sky (scattering model + the photo) -> the dome texture + the PMREM environment
  bakeSky() {
    const H = this.H, T = this.T, r = H.renderer, L = this.look; if (!L || !this.outdoor) return;
    const W = this.q === 'high' ? 2048 : 1024;
    if (!this._skyRT) this._skyRT = new T.WebGLRenderTarget(W, W / 2, { type: H.hdrType || T.UnsignedByteType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false, wrapS: T.RepeatWrapping });
    if (!this.mBake) this.mBake = this.makeBake();
    const u = this.mBake.uniforms, s = L.sky, sd = H.lights.sunDir || new T.Vector3(1, 0.13, -0.42).normalize();
    for (const n of ['zen', 'hor', 'horSun', 'anti', 'belt', 'earth', 'cloudLit', 'cloudDark', 'ground', 'haze']) u['u_' + n].value.copy(s[n]);
    u.uGlow.value = s.glow; u.uCloud.value = s.cloud; u.uSun.value.copy(sd);
    const P = s.pano && this.PANO[s.pano], tx = P && this.tex[s.pano];
    u.uPanoK.value = tx ? s.panoK : 0; u.tPano.value = tx || null; u.uPanoGain.value = s.panoGain;
    if (P) { u.uPano.value.set(P.sunU, P.tHor, P.tSun, P.degPerT); u.uPanoU.value = P.degPerU; u.uFlat.value = P.fit === 'flat' ? 1 : 0; }
    u.uSunC.value.copy(L.sunC); u.uTintP.value.copy(s.tint); u.uColz.value = s.colz; u.uEnvI.value = L.envI;
    const rt = r.getRenderTarget(); this.fsPass(this.mBake, this._skyRT); r.setRenderTarget(rt);
    if (this.sky) { const m = this.sky.material.uniforms; m.tSky.value = this._skyRT.texture; m.uSun.value.copy(sd); m.uSunC.value.copy(L.sunC); m.uDisc.value = L.sunDisc; m.uStars.value = L.stars; m.uGain.value = L.sky.dome / Math.max(0.05, L.envI); }
    if (this.ocean) { const o = this.ocean.material.uniforms; o.tSky.value = this._skyRT.texture; }
    // IBL: dim the sun spike, keep its glow
    const old = this.env;
    this._skyRT.texture.mapping = T.EquirectangularReflectionMapping;
    const envRT = this._pmrem.fromEquirectangular(this._skyRT.texture);
    if (this._envRT) this._envRT.dispose();
    this._envRT = envRT; this.env = envRT.texture;
    if (old && old !== this.env) { for (const [m, rec] of this._mats || []) if (m.envMap === old) m.envMap = this.env; }
    if (this.ocean) this.ocean.material.uniforms.uEnvI.value = 1;
    if (H.scene && this.outdoor) H.scene.environment = this.env;
  },
  fsPass(mat, target) {
    const H = this.H, T = this.T;
    if (!this._fsq) { this._fsScene = new T.Scene(); this._fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this._fsq = new T.Mesh(new T.PlaneGeometry(2, 2), mat); this._fsq.frustumCulled = false; this._fsScene.add(this._fsq); }
    this._fsq.material = mat; const r = H.renderer; r.setRenderTarget(target); r.render(this._fsScene, this._fsCam);
  },
  makeBake() {
    const T = this.T, U = { tPano: { value: null }, uPanoK: { value: 0 }, uPano: { value: new T.Vector4(0.5, 0.43, 0.476, 55) }, uPanoU: { value: 210 }, uFlat: { value: 0 }, uPanoGain: { value: 1.8 }, uSun: { value: new T.Vector3() }, uSunC: { value: new T.Color() }, uGlow: { value: 1 }, uCloud: { value: 0.5 }, uTintP: { value: new T.Color(1, 1, 1) }, uColz: { value: 0 }, uEnvI: { value: 1 } };
    for (const n of ['zen', 'hor', 'horSun', 'anti', 'belt', 'earth', 'cloudLit', 'cloudDark', 'ground', 'haze']) U['u_' + n] = { value: new T.Color() };
    return new T.ShaderMaterial({
      uniforms: U, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D tPano; uniform float uPanoK, uPanoU, uFlat, uPanoGain, uGlow, uCloud, uColz, uEnvI; uniform vec4 uPano; uniform vec3 uSun, uSunC, uTintP;
        uniform vec3 u_zen, u_hor, u_horSun, u_anti, u_belt, u_earth, u_cloudLit, u_cloudDark, u_ground, u_haze; varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
        float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 6; i++) { s += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
        vec3 toLin(vec3 c){ return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
        void main(){
          float phi = (vUv.x - 0.5) * 6.2831853, th = (vUv.y - 0.5) * 3.1415926;
          vec3 d = vec3(cos(th) * cos(phi), sin(th), cos(th) * sin(phi));
          vec3 sd = normalize(uSun), sh = normalize(vec3(sd.x, 0.0, sd.z)), dh = normalize(vec3(d.x, 0.0, d.z) + 1e-5);
          float ca = dot(dh, sh), tw = ca * 0.5 + 0.5, e = d.y, h = max(e, 0.0);
          float cs = max(dot(d, sd), 0.0);
          // scattering model: horizon colour by azimuth, gradient to the zenith, the earth's shadow + the belt of Venus opposite the sun
          vec3 hor = mix(u_anti, u_hor, smoothstep(0.0, 1.0, tw)); hor = mix(hor, u_horSun, pow(tw, 6.0));
          vec3 col = mix(hor, u_zen, smoothstep(0.0, 1.0, pow(h, 0.65)));
          float anti = pow(1.0 - tw, 1.6);
          col = mix(col, u_earth, anti * (1.0 - smoothstep(0.0, 0.07, e)) * 0.75);
          col = mix(col, u_belt, anti * smoothstep(0.04, 0.1, e) * (1.0 - smoothstep(0.12, 0.34, e)) * 0.65);
          col += u_horSun * (pow(cs, 5.0) * 0.32 + pow(cs, 32.0) * 0.42 + pow(cs, 260.0) * 1.4) * uGlow;
          // layered stratus / altocumulus, lit from below near the sun
          vec2 cp = d.xz / (h + 0.06);
          float c1 = fbm(cp * vec2(0.55, 1.6) + vec2(3.1, 7.7)), c2 = fbm(cp * 2.4 + vec2(c1 * 1.5, 0.0));
          float cov = smoothstep(1.0 - uCloud * 0.9, 1.25 - uCloud * 0.75, c1 * 0.75 + c2 * 0.45);
          cov *= smoothstep(0.015, 0.09, e) * (1.0 - smoothstep(0.55, 0.95, e)) * 0.85;
          float lit = pow(cs, 3.0) * 0.8 + 0.2 * tw;
          vec3 cc = mix(u_cloudDark, u_cloudLit, clamp(lit + (1.0 - c2) * 0.25, 0.0, 1.0)) * (0.65 + 0.7 * (1.0 - smoothstep(0.0, 0.5, e)));
          cc += u_horSun * pow(cs, 14.0) * 1.6 * uGlow * (1.0 - c2);
          col = mix(col, cc, cov);
          // the photo: aligned so its sun sits on ours (or its horizon glow on the sun's azimuth)
          if (uPanoK > 0.0) {
            vec3 rt = normalize(cross(sh, vec3(0.0, 1.0, 0.0)));
            float az = atan(dot(dh, rt), dot(dh, sh)) * 57.29578;
            float el = asin(clamp(e, -1.0, 1.0)) * 57.29578, sel = asin(clamp(sd.y, -1.0, 1.0)) * 57.29578;
            float psiS = (uPano.z - uPano.y) * uPano.w, psi;
            if (uFlat > 0.5) psi = el; else psi = el < sel ? el * psiS / max(sel, 0.5) : psiS + (el - sel) * 0.8;
            vec2 pu = vec2(uPano.x + az / uPanoU, uPano.y + psi / uPano.w);
            vec3 pc = toLin(texture2D(tPano, vec2(fract(pu.x), clamp(pu.y, 0.002, 0.998))).rgb) * uPanoGain;
            float pl = dot(pc, vec3(0.2126, 0.7152, 0.0722)); pc = mix(pc, pl * uTintP / max(dot(uTintP, vec3(0.2126, 0.7152, 0.0722)), 1e-3), uColz);
            float w = uPanoK * (1.0 - smoothstep(0.86, 1.0, pu.y)) * smoothstep(-0.2, 0.6, psi);
            if (uFlat < 0.5) w *= 1.0 - smoothstep(uPanoU * 0.32, uPanoU * 0.5, abs(az));
            else { float ue = fract(pu.x); w *= smoothstep(0.0, 0.07, ue) * (1.0 - smoothstep(0.93, 1.0, ue)); } // the night photo's ends don't meet: no hard seam in the sky
            pc += u_horSun * pow(cs, 260.0) * 1.2 * uGlow;
            col = mix(col, pc, w);
          }
          // below the horizon: the haze band, then the ground / sea bounce
          if (e < 0.0) { col = mix(mix(u_haze, col, 0.0), u_ground, smoothstep(0.0, 0.22, -e)); }
          else col = mix(u_haze, col, smoothstep(0.0, 0.035, e) * 0.6 + 0.4);
          gl_FragColor = vec4(col * uEnvI, 1.0);
        }`,
    });
  },
  makeWaveTex() {
    const T = this.T, N = 256, hgt = new Float32Array(N * N), R = HX.rng(77), waves = [];
    for (let k = 0; k < 26; k++) { const a = R() * Math.PI * 2, f = 1 + Math.floor(Math.pow(R(), 1.6) * 14); const kx = Math.round(Math.cos(a) * f), kz = Math.round(Math.sin(a) * f); if (!kx && !kz) continue; waves.push([kx, kz, 1 / Math.pow(Math.hypot(kx, kz), 1.15), R() * 6.283]); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (const [kx, kz, A, p] of waves) { const t = (kx * x + kz * y) / N * 6.283 + p; s += A * (Math.sin(t) + 0.35 * Math.sin(2 * t + p)); } hgt[y * N + x] = s; }
    const [c, x] = HWorld.canvas(N, N), id = x.createImageData(N, N), D = id.data;
    for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) {
      const hx = hgt[y * N + (xx + 1) % N] - hgt[y * N + (xx + N - 1) % N], hz = hgt[((y + 1) % N) * N + xx] - hgt[((y + N - 1) % N) * N + xx];
      const nx = -hx * 1.6, nz = -hz * 1.6, l = Math.hypot(nx, 1, nz), i = (y * N + xx) * 4;
      D[i] = (nx / l * 0.5 + 0.5) * 255; D[i + 1] = (nz / l * 0.5 + 0.5) * 255; D[i + 2] = (1 / l * 0.5 + 0.5) * 255; D[i + 3] = 255;
    }
    x.putImageData(id, 0, 0);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = Math.min(8, this.H.renderer.capabilities.getMaxAnisotropy()); t.minFilter = T.LinearMipmapLinearFilter;
    return t;
  },
  makeOcean(y) {
    const T = this.T; this._waveTex = this._waveTex || this.makeWaveTex();
    // the shoreline: where the beach slope (330, 0.05) -> (364, -3.0) meets the water plane
    const shore = 330 + (0.05 - y) / 3.05 * 34;
    return new T.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, tN: { value: this._waveTex }, tSky: { value: null }, uEnvI: { value: 1 }, uSun: { value: new T.Vector3(1, 0.1, 0) }, uSunC: { value: new T.Color() }, uSunI: { value: 1 },
        uDeep: { value: new T.Color() }, uShallow: { value: new T.Color() }, uFogC: { value: new T.Color() }, uFogD: { value: 0.002 }, uFogH: { value: 0.011 }, uShore: { value: shore }, uY: { value: y }, uAz: { value: new T.Vector3(1, 0, 0) } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uTime, uEnvI, uSunI, uFogD, uFogH, uShore, uY; uniform sampler2D tN, tSky; uniform vec3 uSun, uSunC, uDeep, uShallow, uFogC, uAz; varying vec3 vW;
        vec2 eqUv(vec3 d){ return vec2(atan(d.z, d.x) * 0.1591549 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.3183099 + 0.5); }
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
        void main(){
          vec3 Vv = cameraPosition - vW; float dist = length(Vv); vec3 V = Vv / dist;
          vec2 p = vW.xz; float t = uTime;
          // three rotated, non-commensurate octaves (no visible tiling), wind patches modulate the chop
          mat2 r1 = mat2(0.825, 0.565, -0.565, 0.825), r2 = mat2(0.454, -0.891, 0.891, 0.454), r3 = mat2(-0.67, 0.742, -0.742, -0.67);
          vec2 s = r1 * (texture2D(tN, r1 * p / 47.0 + vec2(t * 0.006, t * 0.004)).xy - 0.5) * 1.1
                 + r2 * (texture2D(tN, r2 * p / 17.3 + vec2(-t * 0.013, t * 0.017)).xy - 0.5) * 0.8
                 + r3 * (texture2D(tN, r3 * p / 5.9 + vec2(t * 0.029, -t * 0.023)).xy - 0.5) * 0.5 * (1.0 - smoothstep(30.0, 260.0, dist));
          float wind = 0.55 + 0.9 * noise(p / 70.0 + vec2(t * 0.01, 0.0)) * noise(p / 23.0 - vec2(0.0, t * 0.02) + 3.1);
          float fk = smoothstep(30.0, 900.0, dist);
          s *= mix(0.3, 0.05, fk) * wind;
          vec3 N = normalize(vec3(s.x, 1.0, s.y));
          float NV = max(dot(N, V), 0.0);
          float F = 0.02 + 0.98 * pow(1.0 - NV, 5.0);
          vec3 Rf = reflect(-V, N); Rf.y = abs(Rf.y) + 0.002;
          vec3 sky = texture2D(tSky, eqUv(normalize(Rf))).rgb * uEnvI;
          vec3 up = texture2D(tSky, vec2(0.5, 0.95)).rgb;
          float sd = vW.x - uShore;
          // water body: deep blue-violet lit by the sky, greener and lighter in the shallows, light through the wave crests toward the sun
          vec3 body = uDeep * (0.35 + 0.65 * up / max(dot(up, vec3(0.333)), 1e-3) * 0.35);
          float shallow = 1.0 - smoothstep(0.0, 28.0, sd);
          body = mix(body, uShallow, shallow * 0.55);
          float sss = pow(max(dot(-V, normalize(vec3(uSun.x, 0.0, uSun.z))), 0.0), 3.0) * max(s.x + s.y + 0.15, 0.0) * 0.4;
          body += uSunC * sss * uSunI * 0.25;
          vec3 col = mix(body, sky, F);
          // the sun's glitter path
          vec3 Hh = normalize(V + normalize(uSun));
          float nh = max(dot(N, Hh), 0.0), rough = mix(0.035, 0.09, fk);
          float a2 = rough * rough, dd = nh * nh * (a2 - 1.0) + 1.0, D = a2 / (3.14159 * dd * dd);
          col += uSunC * uSunI * D * F * 0.9 * smoothstep(-0.02, 0.05, uSun.y);
          // shore: foam lines that run in and fade, wet glints
          if (sd > -2.0 && sd < 40.0) {
            float n = noise(p * vec2(0.5, 0.12) + vec2(0.0, t * 0.05)) * 0.6 + noise(p * 1.7) * 0.4;
            float wave = fract(sd / 9.0 + t * 0.09 + n * 0.25);
            float band = smoothstep(0.0, 0.05, wave) * (1.0 - smoothstep(0.05, 0.3, wave)) * (1.0 - smoothstep(4.0, 34.0, sd));
            float edge = 1.0 - smoothstep(0.0, 2.2 + n * 2.0, sd);
            float foam = clamp(band * (0.5 + n) + edge * (0.6 + 0.4 * n), 0.0, 1.0) * smoothstep(-2.0, 0.0, sd);
            vec3 fc = mix(vec3(dot(up, vec3(0.3333))), up, 0.35) * 0.62 + uSunC * uSunI * 0.12 * max(uSun.y * 4.0, 0.0) + vec3(0.05);
            col = mix(col, fc, foam * 0.85);
          }
          // aerial perspective (as the city's fog chunk)
          float rlHF = uFogH, y0 = cameraPosition.y, dy = vW.y - y0;
          float e0 = exp(-y0 * rlHF), I = abs(dy) > 0.05 ? (e0 - exp(-vW.y * rlHF)) / (dy * rlHF) : e0;
          float ff = 1.0 - exp(-uFogD * dist * I);
          float rs = max(dot(-V, uAz), 0.0);
          vec3 fc2 = uFogC * mix(vec3(0.86, 0.86, 1.06), vec3(1.34, 1.04, 0.74), rs * rs * rs) + uFogC * vec3(1.2, 0.75, 0.42) * pow(rs, 24.0) * 0.9;
          col = mix(col, fc2, ff);
          float vz = -(viewMatrix * vec4(vW, 1.0)).z;
          gl_FragColor = vec4(col, vz / (vz + 40.0));
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
    });
  },
  oceanLook() {
    if (!this.ocean) return; const u = this.ocean.material.uniforms, L = this.look, T = this.T, H = this.H;
    const sd = H.lights.sunDir; if (sd) { u.uSun.value.copy(sd); u.uAz.value.set(sd.x, 0, sd.z).normalize(); }
    u.uSunC.value.copy(L.sunC); u.uSunI.value = L.sunI * 0.9 + L.sunDisc * 0.2;
    u.uDeep.value.copy(this._c1 || (this._c1 = new T.Color())).setRGB(0.016, 0.034, 0.058).lerp(L.sky.zen, 0.12);
    u.uShallow.value.setRGB(0.10, 0.2, 0.22).multiplyScalar(0.4 + 0.6 * Math.min(1, L.sunI / 3));
    u.uFogC.value.copy(L.fogC); u.uFogD.value = L.fogD; u.uFogH.value = L.fogH;
  },
  /* ---------- PBR detail on HWorld's materials (restored on disable) ---------- */
  patchAll() {
    if (!this.on || !this.outdoor) return;
    const T = this.T, tx = this.tex;
    const save = (m, keys) => { if (!this._patched.has(m)) { const r = {}; for (const k of keys) r[k] = m[k] && (k === 'normalScale' || k === 'color') ? m[k].clone() : m[k]; this._patched.set(m, r); } };
    const KEYS = ['onBeforeCompile', 'customProgramCacheKey', 'normalMap', 'normalScale', 'roughness', 'metalness', 'map', 'color', 'roughnessMap', 'envMapIntensity'];
    // deco / glass / concrete facades: stucco relief under the grazing light, glass that reflects the sky
    for (const m of HWorld.mats.facades || []) {
      if (m.userData.rlFac === this.gen) continue; m.userData.rlFac = this.gen; save(m, KEYS);
      if (tx.n_stucco) { m.normalMap = tx.n_stucco; m.normalScale.set(0.55, 0.55); }
      m.envMapIntensity = 1; const nm = !!tx.n_stucco;
      m.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
            float rlGlass = 1.0 - smoothstep(0.012, 0.045, dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)));
            roughnessFactor = mix(roughnessFactor, 0.06, rlGlass);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.22, 0.26), rlGlass * 0.85);
            diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), diffuseColor.rgb, 0.62);
            #ifdef RL_D
            { vec3 rlWP = cameraPosition + vRlView * mat3(viewMatrix); diffuseColor.rgb *= mix(0.6, 0.86, smoothstep(0.1, 3.0, rlWP.y)); }
            #endif`)
          .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.38, rlGlass);')
          .replace('#include <normal_fragment_maps>', nm ? T.ShaderChunk.normal_fragment_maps.replace(/texture2D\( normalMap, vUv \)/g, 'texture2D( normalMap, vUv * vec2( 16.0, 14.0 ) )').replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * (1.0 - rlGlass);') : '#include <normal_fragment_maps>');
      };
      m.customProgramCacheKey = () => 'rlFacade' + nm; m.needsUpdate = true;
    }
    // sand: real grains + the wet band at the waterline
    const sands = new Set(); this.H.scene.traverse(o => { if (o.isMesh && o.material && o.material.map && o.material.map === HWorld.tex.sand) sands.add(o.material); });
    for (const [m, r] of this._patched) if (r.map && r.map === HWorld.tex.sand) sands.add(m);
    for (const sand of sands) {
      if (!tx.t_sand || sand.userData.rlSand === this.gen) continue;
      sand.userData.rlSand = this.gen; save(sand, KEYS);
      if (!this._sandMap) { const sm = tx.t_sand.clone(); sm.needsUpdate = true; sm.repeat.set(3.2, 3.2); this._sandMap = sm; }
      sand.map = this._sandMap; sand.normalMap = tx.n_sand; sand.normalScale.set(0.9, 0.9); sand.color.setRGB(0.86, 0.8, 0.78); sand.roughness = 0.92; sand.roughnessMap = null;
      const shore = this.ocean ? this.ocean.material.uniforms.uShore.value : 357;
      sand.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          float rlWetS = 0.0;
          #ifdef RL_D
          { vec3 rlWP = cameraPosition + vRlView * mat3(viewMatrix); float rlWet = smoothstep(${(shore - 13).toFixed(1)}, ${(shore - 1.5).toFixed(1)}, rlWP.x); rlWetS = rlWet;
            vec2 rq = rlWP.xz * 0.045; vec2 ri = floor(rq), rf = fract(rq); rf = rf * rf * (3.0 - 2.0 * rf);
            float h00 = fract(sin(dot(ri, vec2(127.1, 311.7))) * 43758.5), h10 = fract(sin(dot(ri + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5);
            float h01 = fract(sin(dot(ri + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5), h11 = fract(sin(dot(ri + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5);
            float rn = mix(mix(h00, h10, rf.x), mix(h01, h11, rf.x), rf.y);
            float rr = sin(rlWP.x * 1.9 + sin(rlWP.z * 0.21) * 2.0) * 0.5 + 0.5; // wind ripples
            diffuseColor.rgb *= (0.84 + 0.26 * rn) * (0.95 + 0.07 * rr);
            diffuseColor.rgb *= mix(1.0, 0.5, rlWet); roughnessFactor = mix(roughnessFactor, 0.12, rlWet); }
          #endif`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          // dry sand back-scatters: GGX's grazing sheen toward a low sun is far too bright on it (wet sand keeps it)
          reflectedLight.directSpecular *= mix(0.2, 1.0, rlWetS); reflectedLight.indirectSpecular *= mix(0.5, 1.0, rlWetS);`);
      };
      sand.customProgramCacheKey = () => 'rlSand'; sand.needsUpdate = true;
    }
    // palm trunks: bark
    const pm = HWorld.palmMeshes && HWorld.palmMeshes[0] && HWorld.palmMeshes[0].material;
    if (pm && tx.t_bark && pm.userData.rlBark !== this.gen) {
      pm.userData.rlBark = this.gen; save(pm, KEYS);
      const bm = tx.t_bark.clone(); bm.needsUpdate = true; bm.repeat.set(1, 1.4); this._barkMap = bm;
      pm.map = bm; pm.normalMap = tx.n_bark; pm.normalScale.set(1, 1); pm.color.setRGB(0.92, 0.86, 0.8); pm.roughness = 0.9; pm.needsUpdate = true;
    }
    // the asphalt: grain + patching in world space on top of heist's wet reflections
    for (const m of [HWorld.mats.road, HWorld.mats.cross]) {
      if (!m || !tx.t_asphalt || !m.userData.patched || m.userData.rlRoad === this.gen) continue;
      m.userData.rlRoad = this.gen; save(m, ['onBeforeCompile', 'customProgramCacheKey']);
      const base = this._patched.get(m).onBeforeCompile, ta = tx.t_asphalt, tn = tx.n_asphalt;
      m.onBeforeCompile = (sh, r) => {
        if (base) base(sh, r);
        sh.uniforms.tRlA = { value: ta }; sh.uniforms.tRlN = { value: tn };
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRlA; uniform sampler2D tRlN;')
          .replace('#include <map_fragment>', `#include <map_fragment>
            #ifdef RL_D
            vec3 rlWP0 = cameraPosition + vRlView * mat3(viewMatrix);
            vec3 rlAs = texture2D(tRlA, rlWP0.xz * 0.21).rgb;
            float rlAl = dot(rlAs, vec3(0.333)); diffuseColor.rgb *= clamp(0.55 + rlAl * 1.4, 0.6, 1.35);
            #endif`)
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
            #ifdef RL_D
            { vec3 rlTn = texture2D(tRlN, rlWP0.xz * 0.21).xyz * 2.0 - 1.0; float rlDry = 1.0 - smoothstep(0.3, 0.7, texture2D(tWet, rlWP0.xz * 0.043).r);
              vec3 rlNw = normalize(vec3(rlTn.x * 0.55, 1.0, -rlTn.y * 0.55)); normal = normalize(mix(normal, normalize(mat3(viewMatrix) * rlNw), 0.75 * rlDry + 0.1)); }
            #endif`);
      };
      m.customProgramCacheKey = () => (base ? base.toString() : '') + 'rlRoad';
      m.needsUpdate = true;
    }
  },

  /* ---------- post materials ---------- */
  buildPost() {
    const H = this.H, T = this.T;
    if (!H.mFinal) return; // 'low': heist renders straight to the screen
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const f0 = H.mFinal.uniforms;
    this.mBright = new T.ShaderMaterial({ uniforms: { tIn: { value: null }, uTh: { value: 0.9 }, uTx: { value: new T.Vector2() }, uTh2: { value: 1.5 } }, vertexShader: vs, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tIn; uniform float uTh, uTh2; uniform vec2 uTx; varying vec2 vUv;
        vec3 s(vec2 o){ return texture2D(tIn, vUv + o * uTx).rgb; }
        void main(){ vec3 c = (s(vec2(-1.0,-1.0)) + s(vec2(1.0,-1.0)) + s(vec2(-1.0,1.0)) + s(vec2(1.0,1.0))) * 0.25;
          if (!(c.r >= 0.0 || c.r <= 0.0) || !(c.g >= 0.0 || c.g <= 0.0) || !(c.b >= 0.0 || c.b <= 0.0)) c = vec3(0.0);
          float l = max(max(c.r, c.g), c.b); float knee = uTh2 * 0.5; float sx = clamp(l - uTh2 + knee, 0.0, 2.0 * knee); sx = sx * sx / (4.0 * knee + 1e-4);
          float k = max(sx, l - uTh2) / max(l, 1e-4); gl_FragColor = vec4(min(c * k, vec3(16.0)), 1.0); }` });
    // shafts: sky pixels near the sun (depth lives in alpha: 1 = sky)
    this.mMask = new T.ShaderMaterial({ uniforms: { tIn: { value: null }, uSun: { value: new T.Vector2() }, uAsp: { value: 16 / 9 } }, vertexShader: vs, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tIn; uniform vec2 uSun; uniform float uAsp; varying vec2 vUv;
        void main(){ vec3 c = vec3(0.0);
          for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i - (i / 2) * 2) - 0.5, float(i / 2) - 0.5) * 0.004; vec4 s = texture2D(tIn, vUv + o); vec3 q = min(s.rgb, vec3(8.0)); c += q * smoothstep(1.6, 5.0, dot(q, vec3(0.2126, 0.7152, 0.0722))) * step(0.9995, s.a); }
          c *= 0.25; float r = length((vUv - uSun) * vec2(uAsp, 1.0));
          gl_FragColor = vec4(c * pow(max(0.0, 1.0 - r / 0.7), 2.0), 1.0); }` });
    this.mRad = new T.ShaderMaterial({ uniforms: { tIn: { value: null }, uSun: { value: new T.Vector2() }, uLen: { value: 1 } }, vertexShader: vs, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tIn; uniform vec2 uSun; uniform float uLen; varying vec2 vUv;
        void main(){ vec2 dl = (vUv - uSun) * uLen / 28.0; vec2 uv = vUv; vec3 a = vec3(0.0); float w = 1.0, ws = 0.0;
          float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); uv -= dl * j;
          for (int i = 0; i < 28; i++) { a += texture2D(tIn, uv).rgb * w; ws += w; uv -= dl; w *= 0.965; }
          gl_FragColor = vec4(a / ws, 1.0); }` });
    this.mVis = new T.ShaderMaterial({ uniforms: { tIn: { value: null }, uSun: { value: new T.Vector2() }, uR: { value: new T.Vector2() } }, vertexShader: vs, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tIn; uniform vec2 uSun, uR; varying vec2 vUv;
        void main(){ float v = 0.0; for (int i = 0; i < 16; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 16.0); vec2 p = uSun + vec2(cos(a), sin(a)) * r * uR;
          float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0); v += step(0.9995, texture2D(tIn, p).a) * inside; }
          gl_FragColor = vec4(vec3(v / 16.0), 1.0); }` });
    const U = {};
    for (const k in f0) U[k] = { value: f0[k].value && f0[k].value.clone ? f0[k].value.clone() : f0[k].value };
    Object.assign(U, {
      tShaft: { value: null }, tVis: { value: null }, uShaftK: { value: 0 }, uFlareK: { value: 0 }, uSunUV: { value: new T.Vector2(0.5, 0.5) }, uSunCol: { value: new T.Color(1, 0.7, 0.4) },
      uRes: { value: new T.Vector2(1280, 720) }, uDof: { value: 0 }, uFocus: { value: 8 }, uRange: { value: 3 }, uMaxCoc: { value: 10 },
      uMB: { value: 0 }, uPrevVP: { value: new T.Matrix4() }, uCamW: { value: new T.Matrix4() }, uTanH: { value: new T.Vector2(1, 1) },
      uLetter: { value: 0 }, uSat: { value: 1 }, uCon: { value: 1 }, uSh: { value: new T.Color(1, 1, 1) }, uHi: { value: new T.Color(1, 1, 1) }, uLift: { value: 0 }, uWarm: { value: 0 }, uGradeN: { value: 0 }, uGrain: { value: 0.02 },
    });
    const hq = H.q === 'high';
    this.mFinal = new T.ShaderMaterial({
      uniforms: U, vertexShader: vs, depthTest: false, depthWrite: false, defines: hq ? { RL_DOF: '', RL_MB: '' } : {},
      fragmentShader: `uniform sampler2D tScene, tB2, tB4, tB8, tShaft, tVis; uniform float uBloom, uExp, uVig, uCA, uTime, uGrade, uDesat; uniform vec3 uTint; uniform vec4 uFlash;
        uniform float uShaftK, uFlareK; uniform vec2 uSunUV; uniform vec3 uSunCol; uniform vec2 uRes;
        uniform float uDof, uFocus, uRange, uMaxCoc, uMB; uniform mat4 uPrevVP, uCamW; uniform vec2 uTanH;
        uniform float uLetter, uSat, uCon, uLift, uWarm, uGradeN, uGrain; uniform vec3 uSh, uHi; varying vec2 vUv;
        float zOf(float a){ return a >= 0.9995 ? 1.0e4 : 40.0 * a / max(1.0 - a, 1.0e-4); }
        float cocOf(float z){ return clamp(abs(z - uFocus) / (uRange + uFocus * 0.15) - 0.15, 0.0, 1.0) * uMaxCoc; }
        vec3 aces(vec3 x){ const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14; return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0); }
        vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
        float disk(vec2 p, float r){ return 1.0 - smoothstep(r * 0.6, r, length(p)); }
        void main(){
          vec2 uv = vUv, d = uv - 0.5; vec4 c0 = texture2D(tScene, uv); vec3 col = c0.rgb; bool done = false;
          #ifdef RL_DOF
          if (uDof > 0.001) {
            float cz = zOf(c0.a), cc = cocOf(cz) * uDof; vec3 acc = c0.rgb; float ws = 1.0;
            for (int i = 0; i < 28; i++) { float r = sqrt((float(i) + 0.5) / 28.0), a = float(i) * 2.39996; vec2 o = vec2(cos(a), sin(a)) * r * uMaxCoc * uDof;
              vec4 s = texture2D(tScene, uv + o / uRes); float sz = zOf(s.a), sc = cocOf(sz) * uDof; float rr = r * uMaxCoc * uDof;
              float w = smoothstep(rr - 1.5, rr + 0.5, sz > cz ? min(sc, cc) : sc); acc += min(s.rgb, vec3(40.0)) * w; ws += w; }
            col = acc / ws; done = true;
          }
          #endif
          #ifdef RL_MB
          if (!done && uMB > 0.001) {
            float z = zOf(c0.a); vec2 nd = d * 2.0; vec4 wp;
            if (z > 9000.0) wp = uCamW * vec4(nd * uTanH, -1.0, 0.0); else wp = uCamW * vec4(nd * uTanH * z, -z, 1.0);
            vec4 pc = uPrevVP * wp; vec2 puv = pc.xy / max(abs(pc.w), 1e-4) * 0.5 + 0.5; if (z > 9000.0) puv = (uPrevVP * vec4(wp.xyz, 0.0)).xy / max(abs((uPrevVP * vec4(wp.xyz, 0.0)).w), 1e-4) * 0.5 + 0.5;
            vec2 vel = (uv - puv) * uMB; float vl = length(vel); if (vl > 0.035) vel *= 0.035 / vl;
            vec3 acc = vec3(0.0); for (int i = 0; i < 9; i++) { float t = float(i) / 8.0 - 0.5; acc += min(texture2D(tScene, uv + vel * t).rgb, vec3(40.0)); }
            col = acc / 9.0; done = true;
          }
          #endif
          if (!done && uCA > 0.0001) { col.r = texture2D(tScene, uv - d * uCA).r; col.b = texture2D(tScene, uv + d * uCA).b; }
          if (!(col.r >= 0.0 || col.r <= 0.0) || !(col.g >= 0.0 || col.g <= 0.0) || !(col.b >= 0.0 || col.b <= 0.0)) col = vec3(0.0);
          col = min(col, vec3(64.0));
          vec3 bl = texture2D(tB2, uv).rgb * 0.55 + texture2D(tB4, uv).rgb * 0.85 + texture2D(tB8, uv).rgb * 1.15;
          col += bl * uBloom;
          // the low sun: shafts through the palms, a few soft ghosts, veiling glare when it is in view
          if (uShaftK > 0.0 || uFlareK > 0.0) {
            float vis = texture2D(tVis, vec2(0.5)).r;
            col += texture2D(tShaft, uv).rgb * uShaftK * 1.4;
            vec2 asp = vec2(uRes.x / uRes.y, 1.0), sv = uSunUV - 0.5;
            vec3 fl = vec3(0.0);
            fl += vec3(1.0, 0.55, 0.3) * disk((uv - (0.5 - sv * 0.55)) * asp, 0.06) * 0.35;
            fl += vec3(0.5, 0.7, 1.0) * disk((uv - (0.5 - sv * 1.05)) * asp, 0.11) * 0.18;
            fl += vec3(1.0, 0.8, 0.5) * disk((uv - (0.5 - sv * 0.25)) * asp, 0.025) * 0.5;
            fl += vec3(0.8, 0.5, 1.0) * (disk((uv - (0.5 - sv * 1.6)) * asp, 0.2) - disk((uv - (0.5 - sv * 1.6)) * asp, 0.17)) * 0.12;
            float streak = exp(-abs(uv.y - uSunUV.y) * 140.0) * exp(-abs(uv.x - uSunUV.x) * 2.2);
            col += (fl + vec3(1.0, 0.7, 0.45) * streak * 0.25) * uSunCol * uFlareK * vis;
            col += uSunCol * 0.06 * uFlareK * vis; // veiling glare lifts the blacks toward the sun's colour
          }
          col *= uExp;
          col = aces(col);
          // grade: split tone (lavender shadows, peach highlights), saturation, contrast around mid grey
          float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
          col *= mix(uSh, uHi, smoothstep(0.04, 0.6, lum)) / max(dot(mix(uSh, uHi, smoothstep(0.04, 0.6, lum)), vec3(0.2126, 0.7152, 0.0722)), 1e-3);
          col = mix(vec3(lum), col, uSat);
          col = clamp((col - 0.18) * uCon + 0.18, 0.0, 1.0);
          col = col * (1.0 - uLift) + uLift * mix(uSh, vec3(1.0), 0.3);
          col *= vec3(1.0 + 0.03 * uWarm, 1.0, 1.0 - 0.04 * uWarm);
          col = mix(col, col * vec3(1.03, 0.97, 1.08) + vec3(0.012, 0.0, 0.025), uGradeN);
          float v = smoothstep(0.35, 0.95, length(d * vec2(1.25, 1.0)));
          col *= 1.0 - v * (uVig * 0.75 + uDesat * 0.35);
          col = mix(col, vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))) * uTint, uDesat);
          col = mix(col, uFlash.rgb, uFlash.a);
          float bar = uLetter * 0.125; col *= smoothstep(bar, bar + 0.002, uv.y) * smoothstep(bar, bar + 0.002, 1.0 - uv.y);
          col = toSRGB(clamp(col, 0.0, 1.0));
          float n = fract(sin(dot(uv * (uTime + 1.0), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
          col += n * uGrain * (1.0 - 0.6 * lum);
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    H.mBright = this.mBright; H.mFinal = this.mFinal;
  },
  ensureRTs() {
    const H = this.H, T = this.T, w = Math.max(4, H.W >> 2), h = Math.max(4, H.H >> 2);
    if (!this._rts) {
      const mk = (a, b) => new T.WebGLRenderTarget(a, b, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, type: H.hdrType, depthBuffer: false, stencilBuffer: false });
      this._rts = { a: mk(w, h), b: mk(w, h), v: mk(1, 1) };
    } else if (this._rts.a.width !== w || this._rts.a.height !== h) { this._rts.a.setSize(w, h); this._rts.b.setSize(w, h); }
  },
};
// a sun colour / look update also feeds the ocean each frame
(function () { const pre = HReal.applyLook; HReal.applyLook = function () { pre.call(this); this.oceanLook(); }; })();
window.HReal = HReal;
