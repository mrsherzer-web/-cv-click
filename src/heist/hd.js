/* HHD — chapter 3, mission 3 "GEFEN": the HD assets. Gefen (a photo-scanned, skinned character: 24 joints, PBR) driven by
 * mocap locomotion + every stock HModels pose retargeted onto him, and the NOX (an original black hypercar: split wheels,
 * scissor doors, LED light overlays, a modelled cockpit + cockpit camera).
 *
 * API
 *  HHD.load(H) -> Promise<bool>   idempotent; injects vendor/three-ext.js once, loads assets/m3/gefen.glb + gefen_anim.glb +
 *                                 nox.glb, prepares materials; never throws (HHD.ready = false on failure -> callers fall back)
 *  HHD.ready, HHD.failed          state flags. HHD.has('gefen' | 'nox')
 *  HHD.person('gefen', { outfit: 'hoodie' | 'robe', wet: 0..1, shades: bool, phone: bool }) -> rig (null if not ready)
 *    The HModels.person interface: { kind 'gefen', crew 'gefen', accent 0xffc94a, accentCss '#ffc94a', group, mesh,
 *      bones (the hidden 12-bone proxy's bones: tweak them after setPose like any HModels rig, Gefen follows at render time),
 *      height 1.78, seatHeight, pose, shadow (contact blob), steer / reach / aimPitch / lefty / base (forwarded to the proxy),
 *      setPose(name, t, k), blendPose(name, t, k, w, mask), glass / cig / torch / flashAnchor / handR / handL / mouthAnchor
 *      (lazy, like the mission-2 rigs), dispose() }
 *    Every name in HModels.POSES works: 'idle' 'walk' 'run' play the mocap clips (cross-faded, foot-locked to the distance
 *    the caller's t advances, walk -> jog -> run blended by speed); every other pose drives the hidden proxy with the stock
 *    applyPose and is retargeted (world-space deltas from an I-pose reference, spine / neck split over the chain, leg IK to
 *    the proxy's feet, feet kept level, clavicles follow the arms). Pose changes cross-fade over rig.fade s (0.22; 0 = snap).
 *    Extras: rig.setWet(k) (darker, glossier cloth; rig.wet), rig.setOutfit('robe' | 'hoodie') (white terry bathrobe shell
 *    + towel, skinned to the same skeleton), rig.setShades(on) / rig.shades (Object3D on the head), rig.setPhone(on) /
 *    rig.phone (in the right hand, or at the left ear in the 'phone' pose; rig.phoneScreen = its emissive material),
 *    rig.lookAt(target | null, weight?) (Vector3 world point or Object3D; head + neck turn, eased), rig.blink = null (no
 *    face rig), rig.update() (force the retarget now, e.g. before reading bone world positions), rig.boneWorld(name, v3).
 *    rig.drip (0..1, read by a drip particle emitter: rig.dripPoints() -> world points to emit from).
 *  HHD.car('nox', { color }) -> car rig with the HModels.car interface (group, body, wheels[{pivot, spin, mesh}], paint, dims,
 *    door, seats, steeringWheel, setLights, setBrake, setReverse, setSiren (no-op), setDamage, setColor, setSteer, dispose)
 *    + setDoor('L' | 'R', k 0..1), doors { L, R } (k), setCockpit(on), cockpit (interior group), cluster (canvas texture),
 *    setGauges(speed m/s, rpm 0..1), engineVoice 'hyper'.
 *  HHD.cockpitCam(car | rig, camera, dt, { mode: 'pov' | 'face' | 'wheel', look: -1..1 }) the in-car shots of the video; call
 *    every frame while active (the shell hides, the interior shows); HHD.cockpitCam(car, null) ends it.
 *  HHD.setEnv(texture) re-points every live HD material's envMap (HReal swaps the sky).
 * Conventions: metres, y up, people and cars face +z, the car's driver side (left) is +x. Materials are linear already
 * (userData.lin = true: H.linearize skips them). */
(function () {
  'use strict';
  const HHD = { ready: false, failed: false, loading: false, base: '', _p: null, live: new Set(), q: 'high' };
  window.HHD = HHD;
  let T = null;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // ------------------------------------------------------------------ loading
  function inject(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = () => res(); s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s); });
  }
  function gltf(url) { return new Promise((res, rej) => new T.GLTFLoader().load(url, res, undefined, rej)); }
  HHD.has = (what) => !!(what === 'gefen' ? HHD._gef : what === 'nox' ? HHD._nox : null);
  HHD.load = function (H) {
    if (HHD._p) return HHD._p;
    HHD.loading = true;
    HHD._p = (async () => {
      try {
        T = window.THREE;
        if (!T) throw new Error('no THREE');
        HHD.H = H || window.Heist || null;
        HHD.q = (HHD.H && HHD.H.q) || 'high';
        if (!T.GLTFLoader || !T.SkeletonUtils) { if (!HHD._inj) HHD._inj = inject(HHD.base + 'vendor/three-ext.js'); await HHD._inj; }
        const [g, a, n] = await Promise.all([gltf(HHD.base + 'assets/m3/gefen.glb'), gltf(HHD.base + 'assets/m3/gefen_anim.glb'), gltf(HHD.base + 'assets/m3/nox.glb').catch((e) => { console.warn('HHD nox', e); return null; })]);
        prepGefen(g, a);
        if (n) { try { prepNox(n); } catch (e) { console.warn('HHD nox prep', e); } }
        HHD.ready = !!HHD._gef;
        HHD.failed = !HHD.ready;
      } catch (e) { console.warn('HHD.load failed', e); HHD.ready = false; HHD.failed = true; }
      HHD.loading = false;
      return HHD.ready;
    })();
    return HHD._p;
  };
  function envTex() { return (window.HReal && HReal.env) || (HHD.H && HHD.H.env) || null; }
  HHD.setEnv = function (tex) { for (const m of HHD.live) if (m && m.isMaterial) { m.envMap = tex; m.needsUpdate = true; } };
  function track(m) { m.userData.lin = true; HHD.live.add(m); return m; }
  // halve a texture (phones / 'low'): redraw its image into a smaller canvas
  function shrink(tex, size) {
    if (!tex || !tex.image || !tex.image.width || tex.image.width <= size) return tex;
    const c = document.createElement('canvas'); c.width = c.height = size;
    c.getContext('2d').drawImage(tex.image, 0, 0, size, size);
    tex.image = c; tex.needsUpdate = true; return tex;
  }
  // a frame clock: Heist.time when the game runs (0 while paused), else the wall clock. HHD.now can be overridden (tests).
  HHD.now = () => (window.Heist && Heist.active ? Heist.time : performance.now() / 1000);

  // ------------------------------------------------------------------ Gefen: skeleton tables (shared by every instance)
  const GJ = ['Hips', 'Spine02', 'Spine01', 'Spine', 'neck', 'Head', 'head_end', 'headfront', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
    'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
  const J = {}; GJ.forEach((n, i) => { J[n] = i; });
  // proxy bones (HModels.BONES): root 0 hips 1 spine 2 head 3 uArmL 4 fArmL 5 uArmR 6 fArmR 7 thighL 8 shinL 9 thighR 10 shinR 11
  // how each Gefen joint follows the proxy: a = proxy bone; b + f = slerp toward a second bone (chain split); null = keep rest
  const MAP = {
    Hips: { a: 1 }, Spine02: { a: 1, b: 2, f: 0.34 }, Spine01: { a: 1, b: 2, f: 0.68 }, Spine: { a: 2 },
    neck: { a: 2, b: 3, f: 0.45 }, Head: { a: 3 },
    LeftShoulder: { a: 2, b: 4, f: 0.16 }, LeftArm: { a: 4 }, LeftForeArm: { a: 5 }, LeftHand: { a: 5 },
    RightShoulder: { a: 2, b: 6, f: 0.16 }, RightArm: { a: 6 }, RightForeArm: { a: 7 }, RightHand: { a: 7 },
    LeftUpLeg: { a: 8 }, LeftLeg: { a: 9 }, LeftFoot: { foot: 1 }, RightUpLeg: { a: 10 }, RightLeg: { a: 11 }, RightFoot: { foot: -1 },
  };
  const UPPER = new Set(['Spine02', 'Spine01', 'Spine', 'neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand']);
  const ARM_L = new Set(['LeftArm', 'LeftForeArm', 'LeftHand']), ARM_R = new Set(['RightArm', 'RightForeArm', 'RightHand']);
  const P_LEG = 0.93, P_THIGH = 0.425, P_SHIN = 0.505; // proxy (pre-scale): hip joint height, thigh, shin (knee -> sole)

  function prepGefen(g, a) {
    const root = g.scene;
    let mesh = null; root.traverse((o) => { if (o.isSkinnedMesh && !mesh) mesh = o; });
    if (!mesh) throw new Error('gefen: no skinned mesh');
    const bones = GJ.map((n) => mesh.skeleton.bones.find((b) => b.name === n));
    if (bones.some((b) => !b)) throw new Error('gefen: skeleton mismatch');
    // materials: linear-ready PBR, env reflections, phones get 1024 colour maps
    const m = mesh.material;
    if (HHD.q === 'low') shrink(m.map, 1024);
    m.envMapIntensity = 0.55; m.roughness = 1.3; m.metalness = 0; m.userData.lin = true; // the scan's cloth reads as leather at 0.69: cotton
    // rest tables in rig space (metres): rest local q / pos, world q, world pos
    const n = GJ.length, par = new Int8Array(n), RL = [], RP = [], RW = [], PW = [];
    for (let i = 0; i < n; i++) { const b = bones[i]; par[i] = b.parent && b.parent.isBone ? GJ.indexOf(b.parent.name) : -1; RL.push(b.quaternion.clone()); RP.push(b.position.clone()); }
    for (let i = 0; i < n; i++) {
      const p = par[i];
      if (p < 0) { RW.push(RL[i].clone()); PW.push(RP[i].clone().multiplyScalar(0.01)); }
      else { RW.push(RW[p].clone().multiply(RL[i])); PW.push(RP[i].clone().multiplyScalar(0.01).applyQuaternion(RW[p]).add(PW[p])); }
    }
    // the I-pose reference the proxy's rest matches: arms and legs swung straight down (shortest arc keeps the twist),
    // spine / head / clavicles / feet as scanned (upright, soles flat)
    const REF = RW.map((q) => q.clone()), DOWN = new T.Vector3(0, -1, 0);
    const dir = (i, c) => PW[c].clone().sub(PW[i]).normalize();
    const arc = (from, to) => new T.Quaternion().setFromUnitVectors(from, to);
    for (const sd of ['Left', 'Right']) {
      const A = J[sd + 'Arm'], F = J[sd + 'ForeArm'], Hd = J[sd + 'Hand'];
      const c1 = arc(dir(A, F), DOWN), c2 = arc(dir(F, Hd).applyQuaternion(c1), DOWN);
      REF[A].premultiply(c1); REF[F].premultiply(c1).premultiply(c2); REF[Hd].premultiply(c1).premultiply(c2);
      const U = J[sd + 'UpLeg'], L = J[sd + 'Leg'], Ft = J[sd + 'Foot'];
      const l1 = arc(dir(U, L), DOWN), l2 = arc(dir(L, Ft).applyQuaternion(l1), DOWN);
      REF[U].premultiply(l1); REF[L].premultiply(l1).premultiply(l2);
    }
    const legPivot = PW[J.LeftUpLeg].clone().add(PW[J.RightUpLeg]).multiplyScalar(0.5);
    const S = legPivot.y / P_LEG; // Gefen / proxy scale (by leg length)
    const geo = {
      par, RL, RP, RW, PW, REF, REFI: REF.map((q) => q.clone().invert()), RWI: RW.map((q) => q.clone().invert()), S,
      hipsOff: PW[J.Hips].clone().sub(legPivot), // pelvis joint above the leg pivot
      thigh: PW[J.LeftLeg].distanceTo(PW[J.LeftUpLeg]), shin: PW[J.LeftFoot].distanceTo(PW[J.LeftLeg]), ankle: (PW[J.LeftFoot].y + PW[J.RightFoot].y) / 2,
      height: 1.78,
    };
    // locomotion clips (only tracks for joints this skeleton has)
    const clips = {};
    for (const c of a.animations || []) { c.tracks = c.tracks.filter((t) => GJ.indexOf(t.name.split('.')[0]) >= 0); clips[c.name] = c; }
    HHD._gef = { scene: root, mesh, geo, clips };
    if (clips.walk && clips.run && clips.idle) HHD._gef.loco = measureClips(root, mesh, bones, clips, geo);
  }
  // sample the clips once: ground offset per clip, gait period / cycles / left heel-strike time and ground speed
  function measureClips(root, mesh, bones, clips, geo) {
    const mixer = new T.AnimationMixer(root), out = {}, pl = new T.Vector3(), pr = new T.Vector3();
    for (const name of ['idle', 'walk', 'run']) {
      const c = clips[name], act = mixer.clipAction(c); act.play(); act.setEffectiveWeight(1);
      const N = Math.max(24, Math.round(c.duration * 60)), dt = c.duration / N;
      const zl = [], yl = [], yr = [], zr = [];
      for (let i = 0; i <= N; i++) {
        act.time = i * dt; mixer.update(0); root.updateMatrixWorld(true);
        pl.setFromMatrixPosition(bones[J.LeftFoot].matrixWorld); pr.setFromMatrixPosition(bones[J.RightFoot].matrixWorld);
        root.worldToLocal(pl); root.worldToLocal(pr);
        zl.push(pl.z); yl.push(pl.y); zr.push(pr.z); yr.push(pr.y);
      }
      act.stop();
      let low = 1e9; for (let i = 0; i <= N; i++) low = Math.min(low, yl[i], yr[i]);
      const o = { duration: c.duration, ground: geo.ankle - low };
      if (name !== 'idle') {
        // ground speed: how fast the planted (lower) foot slides back
        let sum = 0, cnt = 0;
        for (let i = 1; i <= N; i++) {
          const L = yl[i] < yr[i]; const dz = L ? zl[i] - zl[i - 1] : zr[i] - zr[i - 1];
          if (Math.min(yl[i], yr[i]) < low + 0.025 && dz < 0) { sum += -dz / dt; cnt++; }
        }
        o.speed = cnt ? sum / cnt : 1.4;
        // heel strikes of the left foot = its most-forward moments
        const peaks = [];
        for (let i = 1; i < N; i++) if (zl[i] >= zl[i - 1] && zl[i] > zl[i + 1] && zl[i] > Math.max(...zl) - 0.6 * (Math.max(...zl) - Math.min(...zl))) peaks.push(i * dt);
        const period = peaks.length > 1 ? (peaks[peaks.length - 1] - peaks[0]) / (peaks.length - 1) : c.duration;
        o.cycles = Math.max(1, Math.round(c.duration / period)); o.period = c.duration / o.cycles; o.strike = peaks.length ? peaks[0] : 0;
        o.stride = o.speed * o.period;
      }
      out[name] = o;
    }
    mixer.stopAllAction(); mixer.uncacheRoot(root);
    for (let i = 0; i < bones.length; i++) { bones[i].quaternion.copy(geo.RL[i]); bones[i].position.copy(geo.RP[i]); }
    root.updateMatrixWorld(true);
    return out;
  }

  // ------------------------------------------------------------------ Gefen: the rig
  const TMP = {};
  function tmp() {
    if (TMP.q) return TMP;
    TMP.q = new T.Quaternion(); TMP.q2 = new T.Quaternion(); TMP.q3 = new T.Quaternion(); TMP.v = new T.Vector3(); TMP.v2 = new T.Vector3(); TMP.v3 = new T.Vector3(); TMP.v4 = new T.Vector3();
    TMP.Qp = []; TMP.Pp = []; for (let i = 0; i < 12; i++) { TMP.Qp.push(new T.Quaternion()); TMP.Pp.push(new T.Vector3()); }
    TMP.W = []; TMP.Wm = []; TMP.P = []; for (let i = 0; i < GJ.length; i++) { TMP.W.push(new T.Quaternion()); TMP.Wm.push(new T.Quaternion()); TMP.P.push(new T.Vector3()); }
    TMP.m = new T.Matrix4(); TMP.Y = new T.Vector3(0, 1, 0); TMP.Z = new T.Vector3(0, 0, 1); TMP.DOWN = new T.Vector3(0, -1, 0);
    return TMP;
  }
  const PPAR = [-1, 0, 1, 2, 2, 4, 2, 6, 1, 8, 1, 10];
  // proxy world (pre-scale rig space) rotations + joint positions
  function proxyWorld(B) {
    const t = tmp();
    for (let i = 0; i < 12; i++) {
      const p = PPAR[i];
      if (p < 0) { t.Qp[i].copy(B[i].quaternion); t.Pp[i].copy(B[i].position); }
      else { t.Qp[i].copy(t.Qp[p]).multiply(B[i].quaternion); t.Pp[i].copy(B[i].position).applyQuaternion(t.Qp[p]).add(t.Pp[p]); }
    }
  }
  function blobTex() {
    if (HHD._blob) return HHD._blob;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,0.62)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    HHD._blob = new T.CanvasTexture(c); return HHD._blob;
  }
  function blob(w, l, op) {
    const m = new T.Mesh(new T.PlaneGeometry(w, l), new T.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: op === undefined ? 1 : op, color: 0xffffff }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.015; m.renderOrder = -1; m.material.userData.lin = true; m.name = 'blob'; return m;
  }

  HHD.person = function (kind, opts) {
    if (!HHD._gef || !window.HModels || !HModels.person) return null;
    opts = opts || {};
    try { return makeGefen(opts); } catch (e) { console.error('HHD.person', e); return null; }
  };
  function makeGefen(opts) {
    const G = HHD._gef, geo = G.geo, t = tmp();
    const root = T.SkeletonUtils.clone(G.scene);
    let mesh = null; root.traverse((o) => { if (o.isSkinnedMesh && !mesh) mesh = o; });
    const bones = GJ.map((n) => mesh.skeleton.bones.find((b) => b.name === n));
    const arm = bones[0].parent; // 'Armature' (scale 0.01)
    mesh.material = track(mesh.material.clone()); mesh.material.envMap = envTex();
    mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = false;
    const group = new T.Group(); group.name = 'person-gefen'; group.add(root);
    const shadow = blob(0.8, 0.8, 0.85); group.add(shadow);
    // the hidden proxy: a stock rig whose bones the stock poses drive
    const proxy = HModels.person('civ', { seed: 7 });
    const PB = proxy.bones;
    const rig = {
      kind: 'gefen', crew: 'gefen', hd: true, accent: 0xffc94a, accentCss: '#ffc94a', group, mesh, root, bones: PB, gbones: bones, proxy,
      height: geo.height, seatHeight: (HModels.SEAT_SURF || 0.44) * geo.S, outfit: proxy.outfit, masked: false, bag: null, laptop: null,
      pose: 'idle', fade: 0.22, wet: 0, drip: 0, blink: null, shadow,
    };
    ['steer', 'reach', 'aimPitch', 'lefty', 'base'].forEach((k) => Object.defineProperty(rig, k, { enumerable: true, get: () => proxy[k], set: (v) => { proxy[k] = v; } }));
    // locomotion mixer
    const L = G.loco ? { mixer: new T.AnimationMixer(root), info: G.loco, act: {}, w: { idle: 1, walk: 0, run: 0 }, spd: 0, phase: 0, idleT: Math.random() * 3, lastAt: null, lastName: '' } : null;
    if (L) for (const n of ['idle', 'walk', 'run']) { const a = L.mixer.clipAction(G.clips[n]); a.play(); a.setEffectiveWeight(n === 'idle' ? 1 : 0); L.act[n] = a; }
    const st = {
      mode: 'ret', lw: new Float32Array(GJ.length), mixQ: GJ.map(() => new T.Quaternion()), mixHip: new T.Vector3(), base: new T.Quaternion(),
      outQ: GJ.map(() => new T.Quaternion()), outHip: new T.Vector3(), snapQ: GJ.map(() => new T.Quaternion()), snapHip: new T.Vector3(),
      fadeT: 1, fading: false, lastKey: null, dt: 0, name: 'idle', baseName: 'idle', look: null, lookW: 0, lookYaw: 0, lookPitch: 0, lookOn: 0,
    };
    rig._st = st; rig._L = L;
    function frame() { // per-frame clock (several setPose calls in one frame share it)
      const k = HHD.now();
      if (st.lastKey === null) { st.lastKey = k; st.dt = 0; return true; }
      if (k === st.lastKey) { st.dt = 0; return false; }
      st.dt = clamp(k - st.lastKey, 0, 0.1) || 0; st.lastKey = k; return true;
    }
    function startFade(newName) {
      if (!(rig.fade > 0) || st.name === '__none') return;
      for (let i = 0; i < GJ.length; i++) st.snapQ[i].copy(st.outQ[i]);
      st.snapHip.copy(st.outHip); st.fadeT = 0; st.fading = true;
    }
    function locomotion(name, tt, k, fresh) {
      const I = L.info, base = name === 'run' ? 7.6 : 4.2;
      const target = name === 'idle' ? 0 : base * clamp(k === undefined ? 1 : k, 0, 1.4);
      // distance travelled from the caller's t (heist.js / crew.js: t += dt * speed / base)
      let dd = 0;
      if (name !== 'idle' && L.lastAt !== null && L.lastName !== 'idle') { const d = tt - L.lastAt; if (d > 0 && d < 0.5) dd = d * base; }
      if (fresh) { L.lastAt = tt; L.lastName = name; }
      if (!fresh) dd = 0;
      const dt = st.dt;
      L.spd = rig.fade > 0 ? L.spd + (target - L.spd) * (1 - Math.exp(-dt * 7)) : target;
      if (dd === 0 && name !== 'idle' && fresh) dd = dt * L.spd;
      const v = L.spd, wi = 1 - smooth(0.12, 0.9, v), f = smooth(1.9, 4.8, v);
      const wt = rig.fade > 0 ? 1 - Math.exp(-dt * 10) : 1;
      L.w.idle += ((name === 'idle' ? Math.max(wi, 0.0) : wi) - L.w.idle) * wt;
      L.w.walk += ((1 - wi) * (1 - f) - L.w.walk) * wt; L.w.run += ((1 - wi) * f - L.w.run) * wt;
      const s = L.w.idle + L.w.walk + L.w.run || 1;
      const stride = lerp(I.walk.stride, I.run.stride, f);
      L.phase += dd / Math.max(0.3, stride);
      L.idleT += dt;
      // the mocap idle turns and looks all around: loop only its calm stretch (3.1 s .. wrap .. 0.55 s), ping-ponged
      const span = 1.45, pp = L.idleT % (2 * span), u = pp < span ? pp : 2 * span - pp;
      L.act.idle.time = (3.1 + u) % I.idle.duration;
      L.act.walk.time = (I.walk.strike + (L.phase % I.walk.cycles) * I.walk.period) % I.walk.duration;
      L.act.run.time = (I.run.strike + (L.phase % I.run.cycles) * I.run.period) % I.run.duration;
      for (const n of ['idle', 'walk', 'run']) L.act[n].setEffectiveWeight(L.w[n] / s);
      L.mixer.update(0);
      for (let i = 0; i < GJ.length; i++) st.mixQ[i].copy(bones[i].quaternion);
      const gnd = (I.idle.ground * L.w.idle + I.walk.ground * L.w.walk + I.run.ground * L.w.run) / s;
      st.mixHip.copy(bones[0].position).multiplyScalar(0.01); st.mixHip.y += gnd;
    }
    // ---- the retarget: proxy (or mixer) -> Gefen joints; layer weights lw (1 = proxy)
    const footQ = new T.Quaternion(), yawQ = new T.Quaternion();
    function solve() {
      const W = t.W, P = t.P, Qp = t.Qp, Pp = t.Pp, S = geo.S, n = GJ.length, ret = st.mode === 'ret';
      proxyWorld(PB);
      // mixer world rotations (FK of the cached locals)
      let anyRet = ret;
      if (!ret) {
        for (let i = 0; i < n; i++) { const p = geo.par[i]; if (p < 0) t.Wm[i].copy(st.mixQ[i]); else t.Wm[i].copy(t.Wm[p]).multiply(st.mixQ[i]); if (st.lw[i] > 0) anyRet = true; }
      }
      // upper-body layers over the mocap: the proxy's upper body relative to ITS hips, re-based onto Gefen's mocap pelvis
      const rb = st.base;
      if (!ret && anyRet) rb.copy(t.Wm[0]).multiply(geo.REFI[0]).multiply(t.q.copy(Qp[1]).invert()); else rb.identity();
      for (let i = 0; i < n; i++) {
        const name = GJ[i], mp = MAP[name], p = geo.par[i];
        if (!mp || mp.foot) { if (ret) W[i].copy(W[p]).multiply(geo.RL[i]); else W[i].copy(t.Wm[i]); continue; }
        const lw = ret ? 1 : st.lw[i];
        if (lw > 0) {
          if (mp.b !== undefined) t.q.copy(Qp[mp.a]).slerp(Qp[mp.b], mp.f); else t.q.copy(Qp[mp.a]);
          if (!ret && UPPER.has(name)) t.q.premultiply(rb);
          W[i].copy(t.q).multiply(geo.REF[i]);
          if (lw < 1) W[i].copy(t.Wm[i]).slerp(t.q.copy(W[i]), lw);
        } else W[i].copy(t.Wm[i]);
      }
      // pelvis position
      const hipW = ret ? 1 : st.lw[0];
      if (hipW > 0) {
        // proxy leg pivot (mid hip joints, pre-scale) -> Gefen leg pivot (x S) + the scanned pelvis offset turned with the hips
        t.v.copy(Pp[8]).add(Pp[10]).multiplyScalar(0.5 * S);
        t.q.copy(W[0]).multiply(geo.RWI[0]);
        t.v2.copy(geo.hipsOff).applyQuaternion(t.q).add(t.v);
        if (hipW < 1) t.v2.lerp(st.mixHip, 1 - hipW);
        st.outHip.copy(t.v2);
      } else st.outHip.copy(st.mixHip);
      // legs: 2-bone IK to the proxy's ankles (only where the legs follow the proxy)
      if (ret || st.lw[J.LeftUpLeg] >= 1) { legIK(1); legIK(-1); }
      // feet: level with the ground (yaw of the shin), or following the shin when it lies down (kneel, cover)
      for (const sd of [1, -1]) {
        const F = J[sd > 0 ? 'LeftFoot' : 'RightFoot'], Ls = J[sd > 0 ? 'LeftLeg' : 'RightLeg'];
        if (!ret && st.lw[Ls] <= 0) continue;
        t.q.copy(W[Ls]).multiply(geo.REFI[Ls]); // shin world delta
        t.v.set(0, -1, 0).applyQuaternion(t.q); const up = -t.v.y;
        t.v2.set(0, 0, 1).applyQuaternion(t.q); if (Math.abs(t.v2.y) > 0.9) t.v2.set(0, 0, 1).applyQuaternion(Qp[1]);
        yawQ.setFromAxisAngle(t.Y, Math.atan2(t.v2.x, t.v2.z));
        const fol = 1 - smooth(0.35, 0.72, up);
        footQ.copy(yawQ).slerp(t.q, fol);
        const wf = footQ.multiply(geo.RW[F]);
        if (!ret && st.lw[Ls] < 1) W[F].copy(t.Wm[F]).slerp(wf, st.lw[Ls]); else W[F].copy(wf);
      }
      return anyRet;
    }
    // Gefen's 2-bone leg IK: hip joint from the posed pelvis, target ankle = proxy shin point (x S), knee toward the proxy knee
    function legIK(sd) {
      const W = t.W, Pp = t.Pp, Qp = t.Qp, S = geo.S;
      const U = J[sd > 0 ? 'LeftUpLeg' : 'RightUpLeg'], Lg = J[sd > 0 ? 'LeftLeg' : 'RightLeg'];
      const pTh = sd > 0 ? 8 : 10, pSh = sd > 0 ? 9 : 11;
      // hip joint (rig space, m)
      const hip = t.v.copy(geo.RP[U]).multiplyScalar(0.01).applyQuaternion(W[0]).add(st.outHip);
      // proxy knee + ankle point along its shin
      const knee = t.v2.copy(Pp[pSh]); // knee joint (pre-scale)
      const shinDir = t.v3.set(0, -1, 0).applyQuaternion(Qp[pSh]);
      const aP = geo.ankle / S, ank = t.v4.copy(knee).addScaledVector(shinDir, P_SHIN - aP).multiplyScalar(S);
      knee.multiplyScalar(S);
      const L1 = geo.thigh, L2 = geo.shin;
      const d0 = ank.clone().sub(hip), dl = d0.length() || 1e-4, d = clamp(dl, Math.abs(L1 - L2) + 0.01, L1 + L2 - 0.002);
      d0.multiplyScalar(1 / dl);
      const ca = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
      const pole = knee.clone().sub(hip); pole.addScaledVector(d0, -pole.dot(d0));
      if (pole.lengthSq() < 1e-8) pole.set(0, 0, 1).addScaledVector(d0, -d0.z);
      pole.normalize();
      const kPos = hip.clone().addScaledVector(d0, L1 * ca).addScaledVector(pole, L1 * sa);
      const aPos = hip.clone().addScaledVector(d0, d);
      // swing the copied thigh / shin onto the solution (keeps their twist)
      const cur = new T.Vector3(0, 1, 0).applyQuaternion(W[U]);
      const sw1 = new T.Quaternion().setFromUnitVectors(cur, kPos.clone().sub(hip).normalize());
      W[U].premultiply(sw1); W[Lg].premultiply(sw1);
      const cur2 = new T.Vector3(0, 1, 0).applyQuaternion(W[Lg]);
      W[Lg].premultiply(new T.Quaternion().setFromUnitVectors(cur2, aPos.sub(kPos).normalize()));
    }
    // world -> local, look-at, cross-fade, write the bones
    function write() {
      const W = t.W, n = GJ.length;
      for (let i = 0; i < n; i++) {
        const p = geo.par[i];
        if (MAP[GJ[i]]) { if (p < 0) st.outQ[i].copy(W[i]); else st.outQ[i].copy(t.q.copy(W[p]).invert().multiply(W[i])); }
        else st.outQ[i].copy(st.mode === 'ret' ? geo.RL[i] : st.mixQ[i]);
      }
      lookLayer();
      let e = 1;
      if (st.fading) { e = smooth(0, 1, st.fadeT / Math.max(0.01, rig.fade)); if (e >= 1) st.fading = false; }
      for (let i = 0; i < n; i++) { if (e < 1) bones[i].quaternion.copy(st.snapQ[i]).slerp(st.outQ[i], e); else bones[i].quaternion.copy(st.outQ[i]); }
      const hp = t.v.copy(st.outHip); if (e < 1) hp.lerpVectors(st.snapHip, st.outHip, e);
      bones[0].position.copy(hp).multiplyScalar(100);
      arm.updateMatrixWorld(true);
      postProps();
    }
    // head + neck turn toward rig.lookAt's target (in the final pose)
    function lookLayer() {
      const tgt = st.look; const want = tgt ? st.lookW : 0;
      st.lookOn += (want - st.lookOn) * (rig.fade > 0 ? 1 - Math.exp(-st.dt * 6) : 1);
      if (st.lookOn < 0.002) return;
      // FK the spine chain to the head (rig space)
      const W = t.W, P = t.P, ch = [J.Hips, J.Spine02, J.Spine01, J.Spine, J.neck, J.Head];
      let q = t.q.identity(), pos = t.v.copy(st.outHip);
      for (let c = 0; c < ch.length; c++) { const i = ch[c]; if (c > 0) pos.add(t.v2.copy(geo.RP[i]).multiplyScalar(0.01).applyQuaternion(q)); q.multiply(st.outQ[i]); W[i].copy(q); }
      if (tgt) {
        const wp = tgt.isObject3D ? tgt.getWorldPosition(t.v3) : t.v3.copy(tgt);
        group.updateMatrixWorld(); group.worldToLocal(wp);
        wp.sub(pos).normalize();
        const fw = t.v4.set(0, 0, 1).applyQuaternion(t.q2.copy(W[J.Head]).multiply(geo.RWI[J.Head]));
        let yaw = Math.atan2(wp.x, wp.z) - Math.atan2(fw.x, fw.z); yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
        const pit = Math.asin(clamp(wp.y, -1, 1)) - Math.asin(clamp(fw.y, -1, 1));
        const k = rig.fade > 0 ? 1 - Math.exp(-st.dt * 7) : 1;
        st.lookYaw += (clamp(yaw, -1.15, 1.15) - st.lookYaw) * k; st.lookPitch += (clamp(pit, -0.55, 0.45) - st.lookPitch) * k;
      }
      const a = st.lookOn, yawA = st.lookYaw * a, pitA = st.lookPitch * a;
      const right = t.v2.set(1, 0, 0).applyQuaternion(t.q2.copy(W[J.Head]).multiply(geo.RWI[J.Head])); right.y = 0; right.normalize();
      const rTot = t.q3.setFromAxisAngle(t.Y, yawA).multiply(new T.Quaternion().setFromAxisAngle(right, -pitA));
      const rN = new T.Quaternion().slerp(rTot, 0.4);
      const wN = rN.clone().multiply(W[J.neck]), wH = rTot.clone().multiply(W[J.Head]);
      st.outQ[J.neck].copy(W[J.Spine]).invert().multiply(wN);
      st.outQ[J.Head].copy(wN).invert().multiply(wH);
    }
    // ---- public pose API
    rig.setPose = (name, tt, k) => {
      name = name || 'idle'; tt = tt || 0; k = k === undefined ? 1 : k;
      const fresh = frame();
      if (fresh && st.fading) st.fadeT += st.dt;
      if (name === 'hidden') { group.visible = false; rig.pose = 'hidden'; st.name = 'hidden'; return rig; }
      group.visible = true;
      const loco = !!L && (name === 'idle' || name === 'walk' || name === 'run');
      const newMode = loco ? 'mix' : 'ret';
      const changed = fresh && (newMode !== st.mode || (newMode === 'ret' && name !== st.name)) && st.name !== 'hidden';
      if (changed) startFade(name);
      st.mode = newMode; st.name = name; rig.pose = name; st.lw.fill(0);
      proxy.setPose(name, tt, k);
      if (loco) locomotion(name, tt, k, fresh);
      else if (L) { L.lastName = name; L.spd *= 0.5; L.w.idle = 1; L.w.walk = L.w.run = 0; }
      shadow.visible = proxy.shadow ? proxy.shadow.visible : true;
      rig._dirty = true; solve(); write();
      return rig;
    };
    rig.blendPose = (name, tt, k, w, mask) => {
      if (!proxy.blendPose) return rig;
      w = clamp(w === undefined ? 1 : w, 0, 1);
      proxy.blendPose(name, tt || 0, k === undefined ? 1 : k, w, mask);
      if (!mask && st.mode === 'mix' && w > 0 && name !== 'idle' && name !== 'walk' && name !== 'run') { /* whole body over the mocap */ }
      for (let i = 0; i < GJ.length; i++) {
        const nm = GJ[i];
        const inMask = mask === 'upper' ? UPPER.has(nm) : mask === 'lower' ? !UPPER.has(nm) : mask === 'armR' ? ARM_R.has(nm) : mask === 'armL' ? ARM_L.has(nm) : true;
        if (inMask) st.lw[i] = st.mode === 'ret' ? 1 : Math.max(st.lw[i], w);
      }
      solve(); write();
      return rig;
    };
    rig.update = () => { solve(); write(); return rig; };
    rig.lookAt = (target, w) => { st.look = target || null; st.lookW = target ? clamp(w === undefined ? 1 : w, 0, 1) : 0; return rig; };
    rig.boneWorld = (name, out) => { const b = bones[J[name]]; out = out || new T.Vector3(); return b ? out.setFromMatrixPosition(b.matrixWorld) : out.set(0, 0, 0); };
    // re-solve right before the skeleton is uploaded: picks up tweaks other code made to rig.bones after setPose
    const sk = mesh.skeleton, skUpd = sk.update.bind(sk);
    sk.update = function () { if (rig._dirty !== false && group.visible) { try { solve(); write(); } catch (e) { /* keep the last pose */ } } skUpd(); };
    // ---- hand props (mission-2 glass / cig / torch) mirrored from the proxy onto Gefen's hands, anchors
    const mirrors = [];
    function postProps() {
      for (const mr of mirrors) {
        const p = mr.src; mr.dst.visible = p.visible && group.visible;
        if (!mr.dst.visible) continue;
        const sd = p.parent === PB[4] ? 1 : -1; // which proxy forearm holds it
        const F = J[sd > 0 ? 'LeftForeArm' : 'RightForeArm'];
        // Gefen's forearm in the proxy's convention: at his elbow, rotated by the world delta
        bones[F].updateMatrixWorld();
        t.v.setFromMatrixPosition(bones[F].matrixWorld); root.worldToLocal(t.v);
        t.q.copy(t.W[F]).multiply(geo.REFI[F]);
        p.updateMatrix();
        mr.dst.matrix.compose(t.v, t.q, t.v2.set(1, 1, 1)).multiply(p.matrix);
        mr.dst.matrixWorldNeedsUpdate = true;
      }
      for (const an of anchors) an.sync();
    }
    function mirror(name) {
      const src = proxy[name]; if (!src) return null;
      const dst = new T.Group(); dst.name = 'hd-' + name; dst.matrixAutoUpdate = false;
      while (src.children.length) dst.add(src.children[0]);
      root.add(dst); mirrors.push({ src, dst });
      // keep the familiar handles on the returned object (liquid, ember, lens, userData.anchor)
      for (const k of ['liquid', 'ember', 'lens']) if (src[k]) dst[k] = src[k];
      Object.defineProperty(src, 'visible', { configurable: true, get: () => dst.userData.vis === true, set: (v) => { dst.userData.vis = !!v; } });
      src.userData.anchor = src.userData.anchor; return src;
    }
    const anchors = [];
    function anchor(bone, x, y, z) { // an Object3D in rig space glued to a Gefen joint (no 0.01 scale on it)
      const a = new T.Object3D(); a.position.set(x, y, z); const h = new T.Object3D(); h.add(a); group.add(h);
      h.sync = () => { bones[J[bone]].updateMatrixWorld(); h.matrix.copy(bones[J[bone]].matrixWorld); h.matrix.premultiply(t.m.copy(group.matrixWorld).invert()); h.matrix.decompose(h.position, h.quaternion, h.scale); h.scale.set(1, 1, 1); };
      anchors.push(h); h.sync(); return a;
    }
    const lazy = (name, make) => Object.defineProperty(rig, name, { configurable: true, enumerable: false,
      get: () => { const v = make(); Object.defineProperty(rig, name, { value: v, writable: true, configurable: true }); return v; },
      set: (v) => { Object.defineProperty(rig, name, { value: v, writable: true, configurable: true }); } });
    ['glass', 'cig', 'torch'].forEach((n) => lazy(n, () => mirror(n)));
    lazy('flashAnchor', () => rig.torch && rig.torch.userData.anchor);
    lazy('handR', () => anchor('RightHand', 0, 0.075, 0.01)); lazy('handL', () => anchor('LeftHand', 0, 0.075, 0.01));
    lazy('mouthAnchor', () => anchor('Head', 0, 0.06, 0.11));
    rig.dispose = () => { HHD.live.delete(mesh.material); mesh.material.dispose(); if (L) { L.mixer.stopAllAction(); L.mixer.uncacheRoot(root); } if (proxy.dispose) proxy.dispose(); if (rig._extras) rig._extras.dispose(); };
    HHD._extras && HHD._extras(rig, opts);
    rig.setPose('idle', 0, 1);
    st.fading = false;
    return rig;
  }

  HHD.GJ = GJ; HHD.J = J;
  // the NOX is appended below
  HHD._noxParts = {};
  function prepNox(n) { HHD._nox = { gltf: n }; if (HHD._prepNox) HHD._prepNox(n); }
  HHD._T = () => T;
})();
