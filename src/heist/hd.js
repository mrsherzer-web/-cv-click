/* HHD — chapter 3, mission 3 "GEFEN": the HD assets. Gefen (a photo-scanned, skinned character: 24 joints, PBR) driven by
 * mocap locomotion + every stock HModels pose retargeted onto him, and the NOX (an original black hypercar: split wheels,
 * scissor doors, LED light overlays, a modelled cockpit + cockpit camera).
 *
 * API
 *  HHD.load(H) -> Promise<bool>   idempotent; injects vendor/three-ext.js once, loads assets/m3/gefen.glb + gefen_anim.glb +
 *                                 nox.glb, prepares materials; never throws (HHD.ready = false on failure -> callers fall back;
 *                                 a part that failed is fetched again by the next call, i.e. the next start of the mission)
 *  HHD.ready, HHD.failed          state flags. HHD.has('gefen' | 'nox')
 *  HHD.person('gefen', { outfit: 'hoodie' | 'robe', wet: 0..1, shades: bool, phone: bool }) -> rig (null if not ready)
 *    The HModels.person interface: { kind 'gefen', crew 'gefen', accent 0xffc94a, accentCss '#ffc94a', group, mesh,
 *      bones (the hidden 12-bone proxy's bones: tweak them after setPose like any HModels rig, Gefen follows at render time),
 *      height 1.78, seatHeight, pose, shadow (contact blob), steer / reach / aimPitch / lefty / base (forwarded to the proxy),
 *      setPose(name, t, k), blendPose(name, t, k, w, mask), glass / cig / torch / flashAnchor / handR / handL / mouthAnchor
 *      (lazy, like the mission-2 rigs), dispose() }
 *    Every name in HModels.POSES works: 'idle' 'walk' 'run' play the mocap clips by his TRUE ground speed (how far
 *    rig.group moved since the last frame; a rig held in place falls back to the walk / run speed scaled by k): a ladder
 *    stroll -> walk (brisk up to 2.35 m/s) -> jog -> run -> fast blended by speed on one shared phase (every clip starts at the
 *    left heel strike), a speed off the clip's own shared by play rate and stride (leg IK), the lower body turned toward the travel direction
 *    (the spine winds back), a backward set past ~110 deg (its planted feet pinned to the ground by leg IK), the crouch clip under blendPose('kneel', .., 'lower'), and a
 *    stop finishes the step in progress. The calibration (speed, cycle) lives in gefen_anim.glb's scene extras (loco).
 *    Every other pose drives the hidden proxy with the stock
 *    applyPose and is retargeted (world-space deltas from an I-pose reference, spine / neck split over the chain, leg IK to
 *    the proxy's feet, feet kept level, clavicles follow the arms). Pose changes cross-fade over rig.fade s (0.22; 0 = snap).
 *    Extras: rig.setWet(k) (darker, glossier cloth; rig.wet), rig.setOutfit('robe' | 'hoodie') (white terry bathrobe shell
 *    + towel, skinned to the same skeleton), rig.setShades(on) / rig.shades (Object3D on the head), rig.setPhone(on) /
 *    rig.phone (in the right hand, or at the left ear in the 'phone' pose; rig.phoneScreen = its emissive material),
 *    rig.lookAt(target | null, weight?) (Vector3 world point or Object3D; head + neck turn, eased), rig.blink = null (no
 *    face rig), rig.update() (force the retarget now, e.g. before reading bone world positions), rig.boneWorld(name, v3).
 *    rig.drip (0..1, read by a drip particle emitter: rig.dripPoints() -> world points to emit from).
 *    rig.setHeadHidden(on) folds the head away (used by the POV camera). Standing still (the mocap idle) his hands go into his
 *    trouser pockets (rig.pockets = false keeps them out). The cloth (dark, unsaturated texels) is lifted from the scan's 1%
 *    to a warm charcoal with a cotton sheen in the shader (material.userData.hdU: hdLift, hdWet, hdSheen).
 *  HHD.car('nox', { color }) -> car rig with the HModels.car interface (group, body, wheels[{pivot, spin, mesh}] FL FR RL RR,
 *    paint, dims, door, seats { driver, passenger }, steeringWheel, setLights, setBrake, setReverse, setSiren (no-op),
 *    setDamage, setColor (omit / near-black = the jet-black factory paint; any colour tints the clear-coated panels only),
 *    setSteer, dispose) + setDoor('L' | 'R', k 0..1) (scissor: up ~75 deg + out), doors { L, R }, setCockpit(on), cockpit
 *    (the cabin group), shellIn (cockpit-only pillars / header / roof liner / windscreen), cluster (canvas texture),
 *    setGauges(speed m/s, rpm 0..1?, gear?) (auto gearbox when rpm / gear are omitted), engineVoice 'hyper', driver() (the
 *    rig group in the driver's seat), layout (HHD.NOX: seat, eye, wheel, hinge). Anything parented to rig.body at a seat
 *    (crew.js _seatRig) is reclined with the seat back (a 1.13 m roof). While the NOX is HVehicle.player the rig calls
 *    HAudio.engineVoice('hyper') once (and engineVoice(null) when it stops being the player car), if that seam exists.
 *    The cabin is only drawn while a door is open or the camera is inside (19 draw calls on the road, ~40 with the cabin).
 *  HHD.cockpitCam(car | rig, camera, dt, { mode: 'pov' | 'face' | 'wheel' | 'side', look: -1..1, fov, hold }) the in-car
 *    shots of the video: call every frame after the game's camera update (before render); the canopy is cut away from
 *    inside (shader discard in the cabin box), the inner shell + cluster show, the camera follows the body's pitch / roll,
 *    sways with the lateral load; 'pov' sits at the driver's eyes (an HD driver's head folds away, any other rig hides).
 *    Not calling it for 0.35 s (unless hold) or HHD.cockpitCam(car, null) restores the camera's fov / near. While it runs the
 *    cabin and the HD driver get the light through the glass (sky bounce + instrument glow; HHD.cabK scales it, tests).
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
  HHD.has = (what) => !!(what === 'gefen' ? HHD._gef : what === 'nox' ? HHD._nox : what === 'erez' ? HHD._erez : null);
  HHD.load = function (H, extra) {
    // in flight, or both assets in: the same promise. A failed part (a dropped connection) is fetched again on the next
    // start of the mission instead of leaving the whole session on the fallback rigs. extra: ['erez'] also loads the second
    // scan (assets/m3/erez.glb; optional: a missing file leaves HModels on the hand-built Erez).
    const wantE = !!(extra && extra.indexOf('erez') >= 0) && !HHD._erez && !(HHD._erezMiss >= 2);
    if (HHD._p && HHD.loading) return wantE && !HHD._loadE ? (HHD._p = HHD._p.then(() => HHD.load(H, extra))) : HHD._p;
    if (HHD._p && HHD._gef && HHD._nox && !wantE) return HHD._p;
    HHD.loading = true; HHD._loadE = wantE;
    HHD._p = (async () => {
      try {
        T = window.THREE;
        if (!T) throw new Error('no THREE');
        HHD.H = H || window.Heist || null;
        HHD.q = (HHD.H && HHD.H.q) || 'high';
        if (!T.GLTFLoader || !T.SkeletonUtils) { if (!HHD._inj) HHD._inj = inject(HHD.base + 'vendor/three-ext.js').catch((e) => { HHD._inj = null; throw e; }); await HHD._inj; }
        const [g, a, n, e2] = await Promise.all([HHD._gef ? null : gltf(HHD.base + 'assets/m3/gefen.glb'), HHD._gef ? null : gltf(HHD.base + 'assets/m3/gefen_anim.glb'),
          HHD._nox ? null : gltf(HHD.base + 'assets/m3/nox.glb').catch((e) => { console.warn('HHD nox', e); return null; }),
          wantE ? gltf(HHD.base + 'assets/m3/erez.glb').catch((e) => { console.warn('HHD erez', e); HHD._erezMiss = (HHD._erezMiss || 0) + 1; return null; }) : null]);
        if (g) prepGefen(g, a);
        if (e2 && HHD._gef) { try { prepScan('erez', e2); } catch (e) { console.warn('HHD erez prep', e); } }
        if (n) { try { prepNox(n); } catch (e) { console.warn('HHD nox prep', e); } }
        HHD.ready = !!HHD._gef;
        HHD.failed = !HHD.ready;
      } catch (e) { console.warn('HHD.load failed', e); HHD.ready = false; HHD.failed = true; }
      HHD.loading = false; HHD._loadE = false;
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

  // a second scan on the same 24-joint skeleton (Erez): its own mesh and rest tables, Gefen's motion clips (the tracks are
  // joint rotations + the hips' travel, bound by joint name; the ground offset per clip is measured on this skeleton)
  function prepScan(id, g) {
    const root = g.scene, G = HHD._gef;
    let mesh = null; root.traverse((o) => { if (o.isSkinnedMesh && !mesh) mesh = o; });
    if (!mesh) throw new Error(id + ': no skinned mesh');
    const bones = GJ.map((n) => mesh.skeleton.bones.find((b) => b.name === n));
    if (bones.some((b) => !b)) throw new Error(id + ': skeleton mismatch');
    const m = mesh.material;
    if (HHD.q === 'low') shrink(m.map, 1024);
    m.envMapIntensity = 0.5; m.roughness = 1.25; m.metalness = 0; m.userData.lin = true;
    const geo = scanGeo(bones), tpl = { id, scene: root, mesh, geo, clips: G.clips };
    // the two leaf joints of the head keep their rest turn on this scan: the shared clips were made on Gefen's skeleton and leave 'headfront'
    // unturned, and where his mouth and chin hang on it by a few percent, this mesh's hang on it by a fifth to a third and fold in
    geo.hold = GJ.map((n) => n === 'headfront' || n === 'head_end');
    if (G.clips.idle && G.clips.walk && HHD._cal) tpl.loco = measureClips(root, mesh, bones, G.clips, geo, HHD._cal);
    HHD['_' + id] = tpl;
  }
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
    const geo = scanGeo(bones);
    // locomotion clips (only tracks for joints this skeleton has). gefen_anim.glb holds the idle + one gait CYCLE per clip, in
    // place, every cycle starting at the left heel strike; its scene extras carry each clip's measured ground speed (m/s).
    const clips = {};
    for (const c of a.animations || []) { c.tracks = c.tracks.filter((t) => GJ.indexOf(t.name.split('.')[0]) >= 0); clips[c.name] = c; }
    HHD._gef = { id: 'gefen', scene: root, mesh, geo, clips };
    const cal = (a.scene && a.scene.userData && a.scene.userData.loco) || null; HHD._cal = cal;
    if (clips.idle && clips.walk && cal) HHD._gef.loco = measureClips(root, mesh, bones, clips, geo, cal);
  }
  function scanGeo(bones) {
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
      upArm: PW[J.LeftForeArm].distanceTo(PW[J.LeftArm]), foreArm: PW[J.LeftHand].distanceTo(PW[J.LeftForeArm]),
      height: 1.78,
    };
    return geo;
  }
  // the gait ladder (forward, slow -> fast) and the other sets; a clip missing from the file is simply left out
  const LADDER = ['stroll', 'walk', 'jog', 'run', 'fast'];
  // sample the clips once: ground offset per clip (+ the calibration: speed v, cycle T)
  function measureClips(root, mesh, bones, clips, geo, cal) {
    const mixer = new T.AnimationMixer(root), out = { names: [] }, pl = new T.Vector3(), pr = new T.Vector3();
    for (const name of Object.keys(clips)) {
      const c = clips[name], k = cal[name];
      if (name !== 'idle' && !(k && Math.abs(k.v) > 0.05)) continue;
      const act = mixer.clipAction(c); act.play(); act.setEffectiveWeight(1);
      const N = Math.max(24, Math.round(c.duration * 60)), dt = c.duration / N;
      let low = 1e9;
      for (let i = 0; i <= N; i++) {
        act.time = Math.min(i * dt, c.duration - 1e-4); mixer.update(0); root.updateMatrixWorld(true);
        pl.setFromMatrixPosition(bones[J.LeftFoot].matrixWorld); pr.setFromMatrixPosition(bones[J.RightFoot].matrixWorld);
        root.worldToLocal(pl); root.worldToLocal(pr); low = Math.min(low, pl.y, pr.y);
      }
      act.stop();
      const o = { duration: c.duration, ground: geo.ankle - low };
      if (name !== 'idle') { o.v = Math.abs(k.v); o.T = c.duration; o.dir = k.dir || 'f'; o.stride = o.v * o.T; }
      out[name] = o; out.names.push(name);
    }
    out.ladder = LADDER.filter((n) => out[n]);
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
    const G = kind === 'erez' ? HHD._erez : HHD._gef;
    if (!G || !window.HModels || !HModels.person) return null;
    opts = opts || {};
    try { return makeGefen(opts, G); } catch (e) { console.error('HHD.person', e); return null; }
  };
  // the scan's cloth: the photo baked his black cotton to ~1% albedo, a flat hole in the picture under any light. Per texel
  // in the shader: dark + unsaturated (hoodie, trousers; not skin, hair, brows or the white print) is lifted to a charcoal
  // ~2.6%, gets a cotton sheen (a Charlie lobe on every direct light + the environment at grazing angles: the rim of a low
  // sun / a window behind him) and soaks darker when wet (hdWet; the skin stays skin).
  const SHEEN_GLSL = `
uniform float hdLift;
uniform vec3 hdTint;
uniform float hdWet;
uniform vec3 hdSheen;
float hdCloth = 0.0;
float hdSheenBRDF( const in float r, const in vec3 L, const in GeometricContext g ) {
  vec3 H = normalize( L + g.viewDir );
  float nl = saturate( dot( g.normal, L ) ), nv = saturate( dot( g.normal, g.viewDir ) ), nh = saturate( dot( g.normal, H ) );
  float inv = 1.0 / max( r * r, 0.05 ), d = ( 2.0 + inv ) * pow( max( 1.0 - nh * nh, 0.0 ), inv * 0.5 ) / ( 2.0 * PI );
  return d * saturate( 1.0 / ( 4.0 * ( nl + nv - nl * nv ) + 1e-4 ) );
}
`;
  // the NOX cabin light: the cockpit sits under a black roof in the shadow of a low sun, so the cabin materials and the
  // HD driver get the light that comes in through the glass by hand - a sky bounce (strongest on what faces up / forward,
  // the windscreen) + the instrument glow off the cluster - gated to the cockpit car's cabin box (hdCabInv: world -> body)
  // while the camera is inside (hdCabOn). Shared uniforms: one cockpit at a time.
  function cabU() {
    if (!HHD._cab) HHD._cab = { hdCabOn: { value: 0 }, hdCabInv: { value: new T.Matrix4() }, hdCabFill: { value: new T.Color(0, 0, 0) }, hdCabGlow: { value: new T.Color(0.2, 0.36, 0.5) }, hdCabGlowP: { value: new T.Vector3(0.4, 0.86, 0.47) }, owner: null };
    return HHD._cab;
  }
  const CAB_DECL = `
uniform float hdCabOn;
uniform mat4 hdCabInv;
uniform vec3 hdCabFill;
uniform vec3 hdCabGlow;
uniform vec3 hdCabGlowP;
`;
  const CAB_MAIN = `
if ( hdCabOn > 0.0 ) {
  vec3 hdCW = cameraPosition + geometry.position * mat3( viewMatrix );
  vec3 hdCB = ( hdCabInv * vec4( hdCW, 1.0 ) ).xyz;
  float hdIn = hdCabOn * ( 1.0 - smoothstep( 0.74, 0.9, abs( hdCB.x ) ) ) * smoothstep( -0.05, 0.12, hdCB.y ) * ( 1.0 - smoothstep( 1.13, 1.25, hdCB.y ) )
    * smoothstep( -0.8, -0.55, hdCB.z ) * ( 1.0 - smoothstep( 1.0, 1.25, hdCB.z ) );
  if ( hdIn > 0.0 ) {
    vec3 hdCN = normalize( mat3( hdCabInv ) * ( geometry.normal * mat3( viewMatrix ) ) );
    float hdSky = 0.3 + 0.7 * saturate( 0.55 * hdCN.y + 0.45 * hdCN.z + 0.3 );
    vec3 hdG = hdCabGlowP - hdCB; float hdGd = length( hdG );
    float hdGl = saturate( dot( hdCN, hdG / max( hdGd, 1e-3 ) ) * 0.65 + 0.35 ) / ( 1.0 + hdGd * hdGd * 14.0 );
    reflectedLight.indirectDiffuse += hdIn * material.diffuseColor * ( hdCabFill * hdSky + hdCabGlow * hdGl );
  }
}
`;
  function cabLit(m, key) {
    const prev = m.onBeforeCompile, C = cabU();
    m.onBeforeCompile = (sh, r) => {
      if (prev) prev.call(m, sh, r);
      for (const k of ['hdCabOn', 'hdCabInv', 'hdCabFill', 'hdCabGlow', 'hdCabGlowP']) sh.uniforms[k] = C[k];
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + CAB_DECL).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + CAB_MAIN);
    };
    const pk = m.customProgramCacheKey && m.customProgramCacheKey !== T.Material.prototype.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : null;
    m.customProgramCacheKey = () => (pk ? pk() : '') + '|' + key;
    return m;
  }
  function clothShader(m, lift, tint) {
    const U = { hdLift: { value: lift || 2.4 }, hdWet: { value: 0 }, hdSheen: { value: new T.Color(0.25, 0.235, 0.21) }, hdTint: { value: tint || new T.Vector3(1.1, 1.0, 0.88) } };
    m.userData.hdU = U;
    m.customProgramCacheKey = () => 'hdcloth1';
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      // the hair is as dark as the cotton: whatever the Head joint carries keeps the scan's colour (skin index = GJ order)
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHdHead;')
        .replace('#include <skinning_vertex>', '#include <skinning_vertex>\n#ifdef USE_SKINNING\nvHdHead = dot( skinWeight, vec4( equal( skinIndex, vec4( ' + J.Head + '.0 ) ) ) );\n#else\nvHdHead = 0.0;\n#endif');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vHdHead;\n' + SHEEN_GLSL)
        .replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment.replace('\t#ifdef USE_SHEEN\n\t\treflectedLight.directSpecular',
          '\treflectedLight.directSpecular += hdCloth * ( 1.0 - 0.5 * hdWet ) * irradiance * hdSheenBRDF( material.specularRoughness, directLight.direction, geometry ) * hdSheen;\n\t#ifdef USE_SHEEN\n\t\treflectedLight.directSpecular'))
        .replace('#include <map_fragment>', `#include <map_fragment>
{
  float hdL = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ), hdMx = max( max( diffuseColor.r, diffuseColor.g ), diffuseColor.b );
  float hdSat = ( hdMx - min( min( diffuseColor.r, diffuseColor.g ), diffuseColor.b ) ) / max( hdMx, 1e-4 );
  hdCloth = ( 1.0 - smoothstep( 0.022, 0.06, hdL ) ) * ( 1.0 - smoothstep( 0.26, 0.42, hdSat ) ) * ( 1.0 - smoothstep( 0.25, 0.6, vHdHead ) );
  diffuseColor.rgb *= mix( vec3( 1.0 ), hdLift * mix( 1.0, 0.5, hdWet ) * hdTint, hdCloth ); // the photo's cotton is a warm, washed black
}`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{
  float hdF = pow( 1.0 - saturate( dot( geometry.normal, geometry.viewDir ) ), 3.0 );
  #ifdef USE_ENVMAP
  vec3 hdEnv = radiance;
  #else
  vec3 hdEnv = irradiance * RECIPROCAL_PI;
  #endif
  reflectedLight.indirectSpecular += hdCloth * hdF * ( 1.0 - 0.6 * hdWet ) * hdSheen * hdEnv;
}`);
    };
    return m;
  }
  const SCAN = { gefen: { accent: 0xffc94a, css: '#ffc94a' }, erez: { accent: 0xe0a15a, css: '#e0a15a', lift: 1.0, tint: [1, 1, 1], pockets: false } };
  function makeGefen(opts, G0) {
    const G = G0 || HHD._gef, geo = G.geo, t = tmp(), who = G.id || 'gefen', WHO = SCAN[who] || SCAN.gefen;
    const root = T.SkeletonUtils.clone(G.scene);
    let mesh = null; root.traverse((o) => { if (o.isSkinnedMesh && !mesh) mesh = o; });
    const bones = GJ.map((n) => mesh.skeleton.bones.find((b) => b.name === n));
    const arm = bones[0].parent; // 'Armature' (scale 0.01)
    mesh.material = track(cabLit(clothShader(mesh.material.clone(), WHO.lift, WHO.tint && new T.Vector3(WHO.tint[0], WHO.tint[1], WHO.tint[2])), 'hdcab1')); mesh.material.envMap = envTex();
    mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = false;
    const group = new T.Group(); group.name = 'person-' + who; group.add(root);
    const shadow = blob(0.8, 0.8, 0.85); group.add(shadow);
    // the hidden proxy: a stock rig whose bones the stock poses drive
    const proxy = HModels.person('civ', { seed: 7 });
    const PB = proxy.bones;
    const rig = {
      kind: who, crew: who, hd: true, accent: WHO.accent, accentCss: WHO.css, group, mesh, root, bones: PB, gbones: bones, proxy,
      height: geo.height, seatHeight: (HModels.SEAT_SURF || 0.44) * geo.S, outfit: proxy.outfit, masked: false, bag: null, laptop: null,
      pose: 'idle', fade: 0.22, wet: 0, drip: 0, blink: null, shadow,
    };
    group.userData.hdRig = rig; if (WHO.pockets === false) rig.pockets = false;
    // the in-car camera sits in his head: fold the head away (head-bone scale; the hood stays)
    rig.setHeadHidden = (on) => { bones[J.Head].scale.setScalar(on ? 0.001 : 1); rig.headHidden = !!on; return rig; };
    ['steer', 'reach', 'aimPitch', 'lefty', 'base'].forEach((k) => Object.defineProperty(rig, k, { enumerable: true, get: () => proxy[k], set: (v) => { proxy[k] = v; } }));
    // locomotion mixer
    const L = G.loco ? { mixer: new T.AnimationMixer(root), info: G.loco, act: {}, w: { idle: 1 }, cw: {}, tw: {}, spd: 0, phase: 0, idleT: Math.random() * 3,
      px: null, pz: null, mvx: 0, mvz: 0, movedAt: -1e9, th: 0, yaw: 0, back: 0, crouch: 0, crouchW: 0, crouchAt: -1e9, rate: 1, str: 1, v: 0, src: '' } : null;
    if (L) for (const n of G.loco.names) { const a = L.mixer.clipAction(G.clips[n]); a.play(); a.setEffectiveWeight(n === 'idle' ? 1 : 0); L.act[n] = a; L.cw[n] = 0; L.tw[n] = 0; }
    const st = {
      mode: 'ret', lw: new Float32Array(GJ.length), mixQ: GJ.map(() => new T.Quaternion()), mixHip: new T.Vector3(), base: new T.Quaternion(),
      outQ: GJ.map(() => new T.Quaternion()), outHip: new T.Vector3(), snapQ: GJ.map(() => new T.Quaternion()), snapHip: new T.Vector3(),
      fadeT: 1, fading: false, lastKey: null, dt: 0, name: 'idle', baseName: 'idle', look: null, lookW: 0, lookYaw: 0, lookPitch: 0, lookOn: 0,
      pk: 0, pkA: [0, 0],
    };
    rig._st = st; rig._L = L;
    function frame() { // per-frame clock (several setPose calls in one frame share it)
      const k = HHD.now();
      if (st.lastKey === null) { st.lastKey = k; st.dt = 0; return true; }
      if (k === st.lastKey) { st.dt = 0; return false; }
      st.dt = clamp(k - st.lastKey, 0, 0.1) || 0; st.lastKey = k;
      if (L) groundVel();
      return true;
    }
    // the TRUE ground speed: how far the rig's group really moved since the last frame (its own parent's space, x / z),
    // smoothed; a jump (a teleport, a respawn, a cut) is ignored
    function groundVel() {
      const p = group.position, dt = st.dt;
      if (L.px === null || !(dt > 0)) { L.px = p.x; L.pz = p.z; return; }
      let vx = (p.x - L.px) / dt, vz = (p.z - L.pz) / dt; L.px = p.x; L.pz = p.z;
      if (vx * vx + vz * vz > 15 * 15) { vx = L.mvx; vz = L.mvz; }
      const a = 1 - Math.exp(-dt * 14); L.mvx += (vx - L.mvx) * a; L.mvz += (vz - L.mvz) * a;
      if (L.mvx * L.mvx + L.mvz * L.mvz > 0.09) L.movedAt = st.lastKey;
    }
    function startFade(newName) {
      if (!(rig.fade > 0) || st.name === '__none') return;
      for (let i = 0; i < GJ.length; i++) st.snapQ[i].copy(st.outQ[i]);
      st.snapHip.copy(st.outHip); st.fadeT = 0; st.fading = true;
    }
    // ---- locomotion: the gait follows the TRUE ground speed (groundVel: the group's own displacement), not the caller's t.
    // The caller's t / k only matter for an in-place shot (the group deliberately not moved): 'walk' = a walk, 'run' = a run.
    // A ladder of mocap cycles (stroll 1.1, walk 1.45 (brisk up to 2.35), jog 2.9, run 5.0, fast 5.9 m/s), neighbours blended by
    // speed, phase-synced (every cycle starts at the left heel strike, so one phase drives them all); a speed off the clips' own
    // is shared between the play rate and the stride (the feet reach further / shorter, leg IK; the hips drop when a leg runs
    // out of reach), so a planted foot stays put. Direction: the lower body turns toward the motion (up to
    // 75 deg, the spine winds back so the chest keeps the facing); further back than ~110 deg the backward walk plays.
    // A 'kneel' lower layer while moving (HGun's crouch) becomes the crouched walk. Starting / stopping eases the speed and
    // the step in progress is finished before the idle takes over.
    const LV = { q: new T.Quaternion(), q2: new T.Quaternion(), y: new T.Quaternion(), hw: new T.Quaternion(), w: GJ.map(() => new T.Quaternion()), p: GJ.map(() => new T.Vector3()),
      a: new T.Vector3(), b: new T.Vector3(), c: new T.Vector3(), d: new T.Vector3(), Y: new T.Vector3(0, 1, 0) };
    const SW = { hip: new T.Vector3(), d0: new T.Vector3(), th: new T.Vector3(), pole: new T.Vector3(), k: new T.Vector3(), an: new T.Vector3(), t1: new T.Vector3(), t2: new T.Vector3(), q: new T.Quaternion(), wF: new T.Quaternion(),
      tg: [new T.Vector3(), new T.Vector3()], legs: [[J.LeftUpLeg, J.LeftLeg, J.LeftFoot], [J.RightUpLeg, J.RightLeg, J.RightFoot]] };
    const SPINE_WIND =[[J.Spine02, 0.55], [J.Spine01, 0.22], [J.Spine, 0]];
    function ladderW(v, out) {
      const I = L.info, Ln = I.ladder; for (const n of Ln) out[n] = 0;
      if (!Ln.length) return;
      // a walk stretches up to a brisk 2.35 m/s before the jog takes over (people walk that fast; a jog below ~2.4 reads as a shuffle)
      const lo = (n) => I[n].v * 0.87, hi = (n) => (n === 'walk' ? Math.max(I[n].v * 1.15, 2.35) : I[n].v * 1.15);
      if (v <= lo(Ln[0])) { out[Ln[0]] = 1; return; }
      for (let i = 0; i < Ln.length; i++) {
        const a = Ln[i], b = Ln[i + 1];
        if (!b) { out[a] = 1; return; }
        let e0 = hi(a), e1 = lo(b); if (e1 - e0 < 0.2) { const m = (e0 + e1) / 2; e0 = m - 0.1; e1 = m + 0.1; }
        if (v <= e0) { out[a] = 1; return; }
        if (v < e1) { const u = smooth(e0, e1, v); out[a] = 1 - u; out[b] = u; return; }
      }
    }
    const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    function locomotion(name, tt, k, fresh) {
      const I = L.info, dt = st.dt, snap = !(rig.fade > 0), now = st.lastKey;
      const ez = (rate) => (snap ? 1 : 1 - Math.exp(-dt * rate));
      // 1. speed + direction (rig-local: +z ahead, +x his left)
      let v = 0, th = L.th;
      const mv = Math.hypot(L.mvx, L.mvz);
      if (name !== 'idle') {
        if (mv > 0.15) {
          v = mv; L.src = 'ground';
          if (mv > 0.25) { const q = group.quaternion, fx = 2 * (q.x * q.z + q.w * q.y), fz = 1 - 2 * (q.x * q.x + q.y * q.y), yw = Math.atan2(fx, fz);
            const lz = L.mvx * Math.sin(yw) + L.mvz * Math.cos(yw), lx = L.mvx * Math.cos(yw) - L.mvz * Math.sin(yw); th = Math.atan2(lx, lz); }
        } else { v = (name === 'run' ? (I.run || I.walk).v : I.walk.v) * clamp(k === undefined ? 1 : k, 0.4, 1.3); th = 0; L.src = 'caller'; }
      }
      L.v = v;
      L.spd += (v - L.spd) * ez(9);
      L.th = snap ? th : wrapA(L.th + wrapA(th - L.th) * ez(10));
      const sp = L.spd, ath = Math.abs(L.th);
      // 2. weights: idle / ladder / back / crouch
      const crouchT = now - L.crouchAt < 0.15 ? L.crouchW : 0;
      L.crouch += ((I.crouch ? crouchT : 0) - L.crouch) * ez(8);
      const backT = I.back && sp > 0.2 ? smooth(1.92, 2.18, ath) : (sp > 0.2 ? 0 : L.back);
      L.back += (backT - L.back) * ez(8);
      for (const n of I.names) L.tw[n] = 0;
      ladderW(sp, L.tw);
      const fwd = (1 - L.back) * (1 - L.crouch);
      for (const n of I.ladder) L.tw[n] *= fwd;
      if (I.back) L.tw.back = L.back * (1 - L.crouch);
      if (I.crouch) L.tw.crouch = L.crouch;
      const wi = 1 - smooth(0.12, 0.6, sp);
      L.w.idle += (wi - L.w.idle) * ez(name === 'idle' ? 7 : 10);
      let vb = 0, Tb = 0, sum = 0;
      for (const n of I.names) { if (n === 'idle') continue; L.cw[n] += (L.tw[n] - L.cw[n]) * ez(10); sum += L.cw[n]; }
      for (const n of I.names) { if (n === 'idle' || sum <= 0) continue; vb += I[n].v * L.cw[n] / sum; Tb += I[n].T * L.cw[n] / sum; }
      // 3. rate + stride: r = how much faster than the blended clips' own speed, shared like a person does it (a faster walk / run
      // is both quicker steps and longer ones): about half in the rate, half in the stride; the stride within 0.45..1.45
      const r = vb > 0 ? Math.max(sp, 0.05) / vb : 1;
      let s = clamp(Math.pow(r, 0.45), 0.45, 1.45), p = r / s;
      L.rate = p; L.str += (s - L.str) * ez(10);
      // the phase: by speed; stopping, the step in progress is finished (to the next heel strike of either foot)
      if (Tb > 0) {
        let adv = dt * p / Tb;
        if (sp < 0.45 && L.w.idle < 0.97) { const f2 = (L.phase * 2) % 1; if (f2 > 0.06 && f2 < 0.97) adv = Math.max(adv, dt * 0.8 / Tb); }
        L.phase += adv;
      }
      L.idleT += dt;
      // 4. the mixer
      const span = 1.45, pp = L.idleT % (2 * span), u = pp < span ? pp : 2 * span - pp; // the idle's calm stretch, ping-ponged
      L.act.idle.time = (3.1 + u) % I.idle.duration;
      const ph = L.phase % 1, wl = 1 - L.w.idle;
      let gnd = I.idle.ground * L.w.idle;
      for (const n of I.names) {
        if (n === 'idle') { L.act.idle.setEffectiveWeight(L.w.idle); continue; }
        const w = sum > 0 ? wl * L.cw[n] / sum : 0;
        L.act[n].time = Math.min(ph * I[n].T, I[n].T - 1e-4); L.act[n].setEffectiveWeight(w); gnd += I[n].ground * w;
      }
      if (sum <= 0) L.act.idle.setEffectiveWeight(1);
      L.mixer.update(0);
      for (let i = 0; i < GJ.length; i++) st.mixQ[i].copy(bones[i].quaternion);
      st.mixHip.copy(bones[0].position).multiplyScalar(0.01); st.mixHip.y += sum > 0 ? gnd : I.idle.ground;
      // 5. stride warp + lower-body yaw (rig space; the mixer's Hips local = its rig-space rotation)
      const yawT = sp > 0.25 ? (L.back > 0.5 ? clamp(wrapA(L.th - Math.PI), -1.2, 1.2) : clamp(L.th, -1.6, 1.6)) * (1 - L.crouch * 0.5) : 0;
      L.yaw = snap ? yawT : L.yaw + wrapA(yawT - L.yaw) * ez(7);
      L.yawQ = 0;
      if (wl > 0.01 && Math.abs(L.str - 1) > 0.01) strideWarp(1 + (L.str - 1) * wl);
      if (Math.abs(L.yaw) > 0.002) lowerYaw(L.yaw * wl);
      footLock(L.back * wl * (1 - L.crouch), fresh && dt > 0);
    }
    // ---- backing up: the backward clip barely lifts its feet and its own body speed is uneven, so a planted ball of foot
    // drifts over the ground. While the backward set plays, a foot whose ball comes down is pinned where it landed (horizontally,
    // in the rig's parent space) until it lifts again; leg IK carries the body over it (the foot keeps its attitude). Released
    // feet ease back to the clip in ~0.1 s. Forward gaits are untouched (weight = the backward share).
    const FL = [{ on: false, w: 0, x: 0, z: 0 }, { on: false, w: 0, x: 0, z: 0 }], FLV = { ball: new T.Vector3(), an: new T.Vector3(), lk: new T.Vector3(), m: new T.Matrix4(), mi: new T.Matrix4(), gp: new T.Vector3(), ok: false };
    const TOES = [J.LeftToeBase, J.RightToeBase];
    function footLock(wB, fresh) {
      if (wB < 0.02) { if (fresh) for (const f of FL) { f.on = false; f.w = 0; } FLV.ok = false; return; }
      const W = LV.w, P = LV.p, Q = st.mixQ, Hw = Q[0], legs = SW.legs, dt = st.dt;
      group.updateMatrix(); FLV.m.copy(group.matrix); FLV.mi.copy(FLV.m).invert();
      // a jump (teleport, respawn, cut): drop the pins
      if (fresh && FLV.ok && FLV.gp.distanceTo(group.position) > 0.5) for (const f of FL) { f.on = false; f.w = 0; }
      FLV.gp.copy(group.position); FLV.ok = true;
      for (let k = 0; k < 2; k++) {
        const [U, Lg, F] = legs[k], f = FL[k], toe = TOES[k];
        W[U].copy(Hw).multiply(Q[U]); W[Lg].copy(W[U]).multiply(Q[Lg]); W[F].copy(W[Lg]).multiply(Q[F]);
        P[U].copy(geo.RP[U]).multiplyScalar(0.01).applyQuaternion(Hw).add(st.mixHip);
        P[Lg].copy(geo.RP[Lg]).multiplyScalar(0.01).applyQuaternion(W[U]).add(P[U]);
        const an = FLV.an.copy(geo.RP[F]).multiplyScalar(0.01).applyQuaternion(W[Lg]).add(P[Lg]);
        const ball = FLV.ball.copy(geo.RP[toe]).multiplyScalar(0.01).applyQuaternion(W[F]).add(an);
        const h = ball.y - geo.PW[toe].y;
        if (fresh) {
          const bw = FLV.lk.copy(ball).applyMatrix4(FLV.m);
          if (!f.on && h < 0.012) { f.on = true; f.x = bw.x; f.z = bw.z; }
          else if (f.on && (h > 0.02 || Math.hypot(bw.x - f.x, bw.z - f.z) > 0.08)) f.on = false;
          f.w = f.on ? Math.min(1, f.w + dt * 30) : Math.max(0, f.w - dt * 18);
        }
        const w = f.w * wB; if (w < 0.01) continue;
        // the pin in rig space, at the clip's own height
        const lk = FLV.lk.set(f.x, 0, f.z).applyMatrix4(FLV.mi);
        const dx = (lk.x - ball.x) * w, dz = (lk.z - ball.z) * w; if (Math.abs(dx) + Math.abs(dz) < 1e-4) continue;
        const tg = SW.tg[k].copy(an); tg.x += dx; tg.z += dz;
        legTo(k, tg);
      }
    }
    // 2-bone IK of one leg (rig space, from st.mixQ) so its ankle reaches tg; the foot keeps its world attitude
    function legTo(k, tg) {
      const W = LV.w, P = LV.p, Q = st.mixQ, Hw = Q[0], L1 = geo.thigh, L2 = geo.shin, V = SW;
      const [U, Lg, F] = SW.legs[k];
      W[U].copy(Hw).multiply(Q[U]); W[Lg].copy(W[U]).multiply(Q[Lg]); W[F].copy(W[Lg]).multiply(Q[F]);
      P[U].copy(geo.RP[U]).multiplyScalar(0.01).applyQuaternion(Hw).add(st.mixHip);
      P[Lg].copy(geo.RP[Lg]).multiplyScalar(0.01).applyQuaternion(W[U]).add(P[U]);
      const hip = V.hip.copy(P[U]);
      const d0 = V.d0.copy(tg).sub(hip), dl = d0.length() || 1e-4, d = clamp(dl, Math.abs(L1 - L2) + 0.01, L1 + L2 - 0.002); d0.multiplyScalar(1 / dl);
      const ca = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
      const thighDir = V.th.copy(P[Lg]).sub(P[U]).normalize();
      const pole = V.pole.copy(thighDir); pole.addScaledVector(d0, -pole.dot(d0)); if (pole.lengthSq() < 1e-8) pole.set(0, 0, 1).addScaledVector(d0, -d0.z); pole.normalize();
      const kPos = V.k.copy(hip).addScaledVector(d0, L1 * ca).addScaledVector(pole, L1 * sa), aPos = V.an.copy(hip).addScaledVector(d0, d);
      const wF = V.wF.copy(W[F]);
      W[U].premultiply(V.q.setFromUnitVectors(thighDir, V.t1.copy(kPos).sub(hip).normalize()));
      W[Lg].copy(W[U]).multiply(Q[Lg]);
      const shinDir = V.t1.copy(geo.RP[F]).applyQuaternion(W[Lg]).normalize();
      W[Lg].premultiply(V.q.setFromUnitVectors(shinDir, V.t2.copy(aPos).sub(kPos).normalize()));
      Q[U].copy(Hw).invert().multiply(W[U]); Q[Lg].copy(W[U]).invert().multiply(W[Lg]); Q[F].copy(W[Lg]).invert().multiply(wF);
    }
    // the feet's fore-aft reach from the hips scaled by s (clip space: the travel axis is z), 2-bone IK, the feet keep their
    // world attitude; the pelvis drops if a leg cannot reach
    function strideWarp(s) {
      const W = LV.w, P = LV.p, Q = st.mixQ, Hw = Q[0];
      const legs = SW.legs, L1 = geo.thigh, L2 = geo.shin, tg = SW.tg;
      let drop = 0;
      for (let k = 0; k < 2; k++) {
        const [U, Lg, F] = legs[k];
        W[U].copy(Hw).multiply(Q[U]); W[Lg].copy(W[U]).multiply(Q[Lg]); W[F].copy(W[Lg]).multiply(Q[F]);
        P[U].copy(geo.RP[U]).multiplyScalar(0.01).applyQuaternion(Hw).add(st.mixHip);
        P[Lg].copy(geo.RP[Lg]).multiplyScalar(0.01).applyQuaternion(W[U]).add(P[U]);
        P[F].copy(geo.RP[F]).multiplyScalar(0.01).applyQuaternion(W[Lg]).add(P[Lg]);
        tg[k].copy(P[F]); tg[k].z = st.mixHip.z + (P[F].z - st.mixHip.z) * s;
        const dx = tg[k].x - P[U].x, dz = tg[k].z - P[U].z, rch = (L1 + L2) * 0.985, dy2 = rch * rch - dx * dx - dz * dz;
        const need = P[U].y - tg[k].y; if (dy2 > 0 && need > Math.sqrt(dy2)) drop = Math.max(drop, need - Math.sqrt(dy2));
      }
      drop = Math.min(drop, 0.12); st.mixHip.y -= drop;
      for (let k = 0; k < 2; k++) {
        const [U, Lg, F] = legs[k];
        const V = SW, hip = V.hip.copy(P[U]); hip.y -= drop;
        const d0 = V.d0.copy(tg[k]).sub(hip), dl = d0.length() || 1e-4, d = clamp(dl, Math.abs(L1 - L2) + 0.01, L1 + L2 - 0.002); d0.multiplyScalar(1 / dl);
        const ca = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
        const thighDir = V.th.copy(P[Lg]).sub(P[U]).normalize();
        const pole = V.pole.copy(thighDir); pole.addScaledVector(d0, -pole.dot(d0)); if (pole.lengthSq() < 1e-8) pole.set(0, 0, 1).addScaledVector(d0, -d0.z); pole.normalize();
        const kPos = V.k.copy(hip).addScaledVector(d0, L1 * ca).addScaledVector(pole, L1 * sa), aPos = V.an.copy(hip).addScaledVector(d0, d);
        const wF = V.wF.copy(W[F]);
        W[U].premultiply(V.q.setFromUnitVectors(thighDir, V.t1.copy(kPos).sub(hip).normalize()));
        W[Lg].copy(W[U]).multiply(Q[Lg]);
        const shinDir = V.t1.copy(geo.RP[F]).applyQuaternion(W[Lg]).normalize();
        W[Lg].premultiply(V.q.setFromUnitVectors(shinDir, V.t2.copy(aPos).sub(kPos).normalize()));
        Q[U].copy(Hw).invert().multiply(W[U]); Q[Lg].copy(W[U]).invert().multiply(W[Lg]); Q[F].copy(W[Lg]).invert().multiply(wF);
      }
    }
    // turn the pelvis + legs by a about the vertical; the spine winds back so the chest keeps the rig's facing
    function lowerYaw(a) {
      const Q = st.mixQ, W = LV.w, Hw = LV.hw.copy(Q[0]);
      // original world rotations of the spine chain
      W[J.Spine02].copy(Hw).multiply(Q[J.Spine02]); W[J.Spine01].copy(W[J.Spine02]).multiply(Q[J.Spine01]); W[J.Spine].copy(W[J.Spine01]).multiply(Q[J.Spine]);
      Q[0].premultiply(LV.y.setFromAxisAngle(LV.Y, a));
      let par = Q[0];
      for (const [j, f] of SPINE_WIND) { const nw = LV.q.setFromAxisAngle(LV.Y, a * f).multiply(W[j]); const loc = LV.q2.copy(par).invert().multiply(nw); Q[j].copy(loc); par = W[j].copy(nw); }
      L.yawQ = a;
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
      // (the pelvis without the locomotion's lower-body turn: the upper layer keeps the rig's facing)
      if (!ret && anyRet) rb.copy(t.Wm[0]).premultiply(t.q.setFromAxisAngle(t.Y, -((L && L.yawQ) || 0))).multiply(geo.REFI[0]).multiply(t.q.copy(Qp[1]).invert()); else rb.identity();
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
      pockets(ret);
      return anyRet;
    }
    // ---- the stance of the photo: standing still (the mocap idle) his hands go into the trouser pockets under the hoodie's
    // hem - wrists at the pocket openings, elbows soft and a little back, the hands folded away inside (the scan has no
    // finger joints: open, splayed fingers away from the body read as a bind pose). Out again as he walks, when an arm layer
    // (phone, props, a gesture) takes the arm, or a stock pose plays. rig.pockets = false turns it off.
    const PK = { E: new T.Vector3(), Tg: new T.Vector3(), d: new T.Vector3(), pole: new T.Vector3(), c: new T.Vector3(), q: new T.Quaternion(), q2: new T.Quaternion(), hq: new T.Quaternion(), pos: GJ.map(() => new T.Vector3()), W: [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()] };
    const handBusy = () => (rig.phone && rig.phone.visible) || mirrors.some((m) => m.dst.visible);
    function pockets(ret) {
      if (ret) { st.pk = st.pkA[0] = st.pkA[1] = 0; return; } // a stock pose owns the arms (its cross-fade starts from the pockets)
      const want = L && rig.pockets !== false && !handBusy() ? L.w.idle : 0;
      st.pk += (want - st.pk) * (rig.fade > 0 ? 1 - Math.exp(-st.dt * 5) : 1);
      if (st.pk < 0.004) { st.pkA[0] = st.pkA[1] = 0; return; }
      const W = t.W, pos = PK.pos;
      pos[0].copy(st.outHip);
      for (let i = 1; i < GJ.length; i++) { const p = geo.par[i]; if (p >= 0) pos[i].copy(geo.RP[i]).multiplyScalar(0.01).applyQuaternion(W[p]).add(pos[p]); }
      PK.hq.copy(W[0]).multiply(geo.RWI[0]); // the pelvis turn from the scanned rest
      const la = geo.upArm, lf = geo.foreArm;
      for (const sd of [1, -1]) {
        const A = J[sd > 0 ? 'LeftArm' : 'RightArm'], F = A + 1, H = A + 2, Up = J[sd > 0 ? 'LeftUpLeg' : 'RightUpLeg'];
        const w = st.pk * (1 - st.lw[A]); st.pkA[sd > 0 ? 0 : 1] = w;
        if (w < 0.004) continue;
        const S = pos[A], Tg = PK.Tg.set(sd * 0.085, -0.035, 0.095).applyQuaternion(PK.hq).add(pos[Up]); // front pocket opening
        const d0 = PK.d.copy(Tg).sub(S), dl = d0.length() || 1e-4, d = clamp(dl, Math.abs(la - lf) + 0.01, (la + lf) * 0.985);
        d0.multiplyScalar(1 / dl);
        const ca = clamp((la * la + d * d - lf * lf) / (2 * la * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
        const pole = PK.pole.set(sd * 0.55, 0, -1).applyQuaternion(PK.hq); pole.addScaledVector(d0, -pole.dot(d0)).normalize(); // elbows back + out
        const E = PK.E.copy(S).addScaledVector(d0, la * ca).addScaledVector(pole, la * sa), Wr = PK.c.copy(S).addScaledVector(d0, d);
        // swing the mocap arm onto the solution (keeps its twist); the hand rides with the forearm
        const qa = PK.W[0].copy(W[A]), qf = PK.W[1].copy(W[F]), qh = PK.W[2].copy(W[H]);
        const sw1 = PK.q.setFromUnitVectors(t.v.set(0, 1, 0).applyQuaternion(qa), t.v2.copy(E).sub(S).normalize());
        qa.premultiply(sw1); qf.premultiply(sw1); qh.premultiply(sw1);
        const sw2 = PK.q2.setFromUnitVectors(t.v.set(0, 1, 0).applyQuaternion(qf), t.v2.copy(Wr).sub(E).normalize());
        qf.premultiply(sw2); qh.premultiply(sw2);
        W[A].slerp(qa, w); W[F].slerp(qf, w); W[H].slerp(qh, w);
      }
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
        else st.outQ[i].copy(st.mode === 'ret' || (geo.hold && geo.hold[i]) ? geo.RL[i] : st.mixQ[i]);
      }
      lookLayer();
      let e = 1;
      if (st.fading) { e = smooth(0, 1, st.fadeT / Math.max(0.01, rig.fade)); if (e >= 1) st.fading = false; }
      for (let i = 0; i < n; i++) { if (e < 1) bones[i].quaternion.copy(st.snapQ[i]).slerp(st.outQ[i], e); else bones[i].quaternion.copy(st.outQ[i]); }
      bones[J.LeftHand].scale.setScalar(1 - 0.999 * smooth(0.45, 0.85, st.pkA[0] * e)); bones[J.RightHand].scale.setScalar(1 - 0.999 * smooth(0.45, 0.85, st.pkA[1] * e)); // in the pockets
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
      else if (L) { L.spd *= 0.5; L.w.idle = 1; L.back = L.crouch = L.yaw = 0; for (const n in L.cw) L.cw[n] = 0; }
      shadow.visible = proxy.shadow ? proxy.shadow.visible : true;
      rig._dirty = true; solve(); write();
      return rig;
    };
    rig.blendPose = (name, tt, k, w, mask) => {
      if (!proxy.blendPose) return rig;
      w = clamp(w === undefined ? 1 : w, 0, 1);
      // a crouch ('kneel' on the legs) while he moves: the crouched walk cycle takes the legs (see locomotion), the static
      // kneel only holds them as he slows to a stop
      let lowW = 1;
      if (L && L.info.crouch && st.mode === 'mix' && name === 'kneel' && mask === 'lower') {
        L.crouchW = w; L.crouchAt = st.lastKey; lowW = 1 - smooth(0.25, 0.7, L.spd);
        if (lowW <= 0.001) return rig;
      }
      proxy.blendPose(name, tt || 0, k === undefined ? 1 : k, w, mask);
      if (lowW < 1) w *= lowW;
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
        const sd = p.parent === PB[5] ? 1 : -1; // which proxy forearm holds it (BN.fArmL = 5)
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
      if (rig._post) for (const f of rig._post) f();
    }
    // Gefen's forearm in the proxy's convention (at his elbow; rest = hanging, palm in), in root space - for hand props
    rig._fore = (left, out) => {
      const F = J[left ? 'LeftForeArm' : 'RightForeArm'];
      bones[F].updateMatrixWorld(); t.v.setFromMatrixPosition(bones[F].matrixWorld); root.worldToLocal(t.v);
      t.q.copy(t.W[F]).multiply(geo.REFI[F]);
      return out.compose(t.v, t.q, t.v2.set(1, 1, 1));
    };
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
    rig._anchor = anchor;
    HHD._extras && HHD._extras(rig, opts);
    rig.setPose('idle', 0, 1);
    st.fading = false;
    return rig;
  }

  HHD.GJ = GJ; HHD.J = J;
  // the NOX lives in the second block below (shares these helpers)
  function prepNox(n) { if (HHD._prepNox) HHD._prepNox(n); }
  HHD._T = () => T;
  HHD._u = { clamp, lerp, smooth, envTex, track, shrink, blob, cabU, cabLit };
})();

/* ======================================================================================================== the NOX */
(function () {
  'use strict';
  const HHD = window.HHD, U = HHD._u, clamp = U.clamp, lerp = U.lerp;
  let T = null;
  // body space (metres, +z forward, driver side +x), measured on the model: roof 1.16 over z -0.2..0 (inside ~1.11), the
  // windscreen base z 1.0 / y 0.87, the cabin ~0.72 half-width inside, axles z 1.212 / -1.548, door hinges (+-0.9, 0.674, 0.825).
  // A 1.13 m car: the seats sit on the floor pan and lean back (the occupants are reclined with them, any rig).
  const LAY = {
    seat: [0.40, 0.11, 0.0], recline: 0.18,
    eye: [0.40, 0.945, -0.12],
    wheel: [0.40, 0.762, 0.275], wheelR: 0.165, wheelTilt: 0.42,
    hinge: [0.9, 0.674, 0.825], doorUp: 1.31, doorOut: 0.13,
  };
  HHD.NOX = LAY;
  const V = (x, y, z) => new T.Vector3(x, y, z);

  // ---------------------------------------------------------------- geometry helpers
  function deq(attr) { // quantized / interleaved attribute -> plain Float32 (r128 getX returns the raw stored value)
    const arr = attr.isInterleavedBufferAttribute ? attr.data.array : attr.array, n = attr.count, k = attr.itemSize, o = new Float32Array(n * k);
    const d = !attr.normalized ? 1 : arr instanceof Int16Array ? 32767 : arr instanceof Uint16Array ? 65535 : arr instanceof Int8Array ? 127 : arr instanceof Uint8Array ? 255 : 1;
    const get = [attr.getX, attr.getY, attr.getZ, attr.getW];
    for (let i = 0; i < n; i++) for (let c = 0; c < k; c++) { const v = get[c].call(attr, i); o[i * k + c] = d === 1 ? v : Math.max(-1, v / d); }
    return new T.BufferAttribute(o, k);
  }
  function bake(mesh) { // a GLTF part -> float geometry in car space
    const g = new T.BufferGeometry();
    g.setAttribute('position', deq(mesh.geometry.attributes.position));
    if (mesh.geometry.attributes.normal) g.setAttribute('normal', deq(mesh.geometry.attributes.normal));
    g.setAttribute('uv', mesh.geometry.attributes.uv);
    g.setIndex(mesh.geometry.index);
    g.applyMatrix4(mesh.matrixWorld);
    return g;
  }
  // box-projected uvs in metres (interior materials tile by world size)
  function boxUV(g, s) {
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      if (ax >= ay && ax >= az) { uv[i * 2] = p.getZ(i) * s; uv[i * 2 + 1] = p.getY(i) * s; }
      else if (ay >= az) { uv[i * 2] = p.getX(i) * s; uv[i * 2 + 1] = p.getZ(i) * s; }
      else { uv[i * 2] = p.getX(i) * s; uv[i * 2 + 1] = p.getY(i) * s; }
    }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g;
  }
  function merge(list) {
    const gs = list.filter(Boolean).map((g) => (g.index ? g.toNonIndexed() : g));
    let n = 0; gs.forEach((g) => { n += g.attributes.position.count; });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), UV = new Float32Array(n * 2); let o = 0;
    gs.forEach((g) => {
      if (!g.attributes.uv) boxUV(g, 1);
      P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); UV.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count;
    });
    const m = new T.BufferGeometry();
    m.setAttribute('position', new T.BufferAttribute(P, 3)); m.setAttribute('normal', new T.BufferAttribute(N, 3)); m.setAttribute('uv', new T.BufferAttribute(UV, 2));
    smoothN(m, 0.6); m.computeBoundingSphere(); return m;
  }
  // soft edges: average the normals of coincident vertices whose faces meet at < ~53 deg (extrude bevels come out faceted)
  function smoothN(g, cosA) {
    const p = g.attributes.position.array, n = g.attributes.normal.array, cnt = p.length / 3, map = new Map(), out = new Float32Array(n.length);
    for (let i = 0; i < cnt; i++) {
      const k = Math.round(p[i * 3] * 2000) + ',' + Math.round(p[i * 3 + 1] * 2000) + ',' + Math.round(p[i * 3 + 2] * 2000);
      let a = map.get(k); if (!a) map.set(k, a = []); a.push(i);
    }
    for (const a of map.values()) for (const i of a) {
      let x = 0, y = 0, z = 0;
      for (const j of a) { const d = n[i * 3] * n[j * 3] + n[i * 3 + 1] * n[j * 3 + 1] + n[i * 3 + 2] * n[j * 3 + 2]; if (d > cosA) { x += n[j * 3]; y += n[j * 3 + 1]; z += n[j * 3 + 2]; } }
      const l = Math.hypot(x, y, z) || 1; out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l;
    }
    g.attributes.normal.array.set(out); g.attributes.normal.needsUpdate = true; return g;
  }
  // rounded box w x h x d (corner radius r), centred; then rotated (x, y, z) and moved to p
  function rbox(w, h, d, r, p, rot) {
    r = Math.max(0.002, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
    const s = new T.Shape(), x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2;
    s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1);
    s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
    const b = Math.min(r, d / 2 - 0.001);
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 3 });
    g.translate(0, 0, -(d - 2 * b) / 2);
    return place(g, p, rot);
  }
  function place(g, p, rot) {
    if (rot) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rot[0] || 0, rot[1] || 0, rot[2] || 0)));
    if (p) g.translate(p[0], p[1], p[2]);
    g.computeVertexNormals(); return g;
  }
  // a side profile [(z, y)...] extruded across x0..x1 (dash, visors)
  function prof(pts, x0, x1, b) {
    const s = new T.Shape(); pts.forEach((q, i) => (i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1])));
    b = b || 0.01;
    const D = x1 - x0, g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, D - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 4 });
    g.translate(0, 0, b);
    g.applyMatrix4(new T.Matrix4().set(0, 0, -1, x1, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
    g.computeVertexNormals(); return g;
  }
  function tube(pts, r, seg) {
    const c = new T.CatmullRomCurve3(pts.map((q) => V(q[0], q[1], q[2])), false, 'centripetal');
    return new T.TubeGeometry(c, seg || pts.length * 8, r, 6, false);
  }
  function mirrorX(g) {
    const m = g.clone(); m.applyMatrix4(new T.Matrix4().makeScale(-1, 1, 1));
    const ix = m.index; if (ix) { const a = ix.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } }
    else { const p = m.attributes.position.array, n = m.attributes.normal && m.attributes.normal.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { let t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; if (n) { t = n[i + 3 + k]; n[i + 3 + k] = n[i + 6 + k]; n[i + 6 + k] = t; } } }
    return m;
  }
  const both = (g) => [g, mirrorX(g)];

  // ---------------------------------------------------------------- procedural textures
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function carbonTex() { // 2x2 twill, 256 px = 8 cm
    const c = canvas(256, 256), x = c.getContext('2d'), n = 16, s = 256 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const hor = ((i + j) % 4) < 2, g = hor ? x.createLinearGradient(0, j * s, 0, j * s + s) : x.createLinearGradient(i * s, 0, i * s + s, 0);
      g.addColorStop(0, '#08090b'); g.addColorStop(0.5, hor ? '#26282d' : '#1a1c20'); g.addColorStop(1, '#08090b');
      x.fillStyle = g; x.fillRect(i * s, j * s, s, s);
      x.fillStyle = 'rgba(0,0,0,0.35)'; if (hor) x.fillRect(i * s, j * s, 1, s); else x.fillRect(i * s, j * s, s, 1);
    }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  }
  function suedeTex() {
    const c = canvas(128, 128), x = c.getContext('2d'), d = x.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const v = 24 + Math.random() * 14; d.data[i] = v; d.data[i + 1] = v; d.data[i + 2] = v + 2; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; return t;
  }
  function screenTex() { // the centre screen: dark UI, a track map, a telemetry strip
    const c = canvas(256, 160), x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, '#0b0f16'); g.addColorStop(1, '#030507'); x.fillStyle = g; x.fillRect(0, 0, 256, 160);
    x.strokeStyle = '#1c2633'; x.lineWidth = 1; for (let i = 0; i < 256; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 160); x.stroke(); }
    for (let j = 0; j < 160; j += 16) { x.beginPath(); x.moveTo(0, j); x.lineTo(256, j); x.stroke(); }
    x.strokeStyle = '#ffc94a'; x.lineWidth = 3; x.beginPath(); x.moveTo(20, 130); x.bezierCurveTo(60, 60, 110, 150, 150, 80); x.bezierCurveTo(175, 40, 210, 60, 236, 24); x.stroke();
    x.fillStyle = '#ff3346'; x.beginPath(); x.arc(150, 80, 6, 0, 7); x.fill();
    x.fillStyle = '#8aa0b8'; x.font = '600 13px Arial'; x.fillText('COASTAL RD  4.2 km', 12, 20); x.fillStyle = '#e8f0ff'; x.font = 'bold 15px Arial'; x.fillText('NOX', 210, 150);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }
  const GEARS = [14, 24, 34, 45, 57, 72, 999];
  function drawCluster(c, spd, rpm, gear) {
    const x = c.getContext('2d'), W = c.width, H = c.height;
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#05070b'); g.addColorStop(1, '#010203'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const n = 36, w = (W - 40) / n;
    for (let i = 0; i < n; i++) {
      const on = i / n < rpm, hot = i >= n * 0.83, warm = i >= n * 0.66;
      x.fillStyle = on ? (hot ? '#ff2b2b' : warm ? '#ffb020' : '#dff3ff') : '#121820';
      const h = 10 + i * 0.5; x.fillRect(20 + i * w, 40 - h, w - 3, h);
    }
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#f4f8ff'; x.font = 'bold 86px Arial, sans-serif'; x.fillText(String(Math.round(Math.abs(spd) * 3.6)), W * 0.5, H * 0.63);
    x.fillStyle = '#7c8aa0'; x.font = '600 17px Arial'; x.fillText('KM/H', W * 0.5, H * 0.92);
    x.fillStyle = rpm > 0.83 ? '#ff2b2b' : '#ffc94a'; x.font = 'bold 64px Arial'; x.fillText(gear, W * 0.86, H * 0.63);
    x.textAlign = 'left'; x.fillStyle = '#7c8aa0'; x.font = '600 15px Arial'; x.fillText('TRACK', 18, H * 0.58); x.fillStyle = '#3fd0ff'; x.fillText('ESC SPORT', 18, H * 0.76);
  }

  // ---------------------------------------------------------------- prepare (once, at HHD.load)
  HHD._prepNox = function (gl) {
    T = HHD._T();
    gl.scene.updateMatrixWorld(true);
    const P = {}; gl.scene.traverse((o) => { if (o.isMesh) P[o.name] = o; });
    if (!P.body || !P.wheel_FL || !P.door_L) throw new Error('nox: parts missing');
    const src = P.body.material, low = HHD.q === 'low';
    if (low) { U.shrink(src.map, 1024); U.shrink(src.normalMap, 1024); }
    // the shell: clear-coated paint (ORM: r = clear coat, g = roughness, b = metal), carbon, rubber, rims share one material
    const mat = new T.MeshPhysicalMaterial({ map: src.map, normalMap: src.normalMap, roughnessMap: src.roughnessMap, metalnessMap: src.metalnessMap,
      clearcoatMap: src.roughnessMap, clearcoat: 1, clearcoatRoughness: 0.03, roughness: 1, metalness: 1, envMapIntensity: 1.0 });
    mat.normalScale.copy(src.normalScale);
    const geo = { body: bake(P.body), wheels: {}, cal: {}, doors: {} };
    const H = V(LAY.hinge[0], LAY.hinge[1], LAY.hinge[2]);
    for (const [k, sd] of [['L', 1], ['R', -1]]) { const g = bake(P['door_' + k]); g.translate(-H.x * sd, -H.y, -H.z); geo.doors[k] = { g, p: V(H.x * sd, H.y, H.z) }; }
    let wr = 0;
    for (const k of ['FL', 'FR', 'RL', 'RR']) {
      const g = bake(P['wheel_' + k]); g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(V(0, 0, 0));
      wr = Math.max(wr, (b.max.y - b.min.y) / 2);
      g.translate(-c.x, -c.y, -c.z); geo.wheels[k] = { g, p: c };
      const cm = P['cal_' + k]; if (cm) { const cg = bake(cm); cg.translate(-c.x, -c.y, -c.z); geo.cal[k] = cg; }
    }
    geo.body.computeBoundingBox();
    const bb = geo.body.boundingBox;
    HHD._nox = { mat, geo, wr, L: bb.max.z - bb.min.z, H: bb.max.y, W: 2.05, gltf: gl };
  };

  // shared interior geometry + materials (built on the first car)
  function cabinKit() {
    if (HHD._noxCab) return HHD._noxCab;
    const env = U.envTex();
    const carbonMap = carbonTex(); carbonMap.repeat.set(12.5, 12.5);
    const M = {
      carbon: U.track(new T.MeshPhysicalMaterial({ map: carbonMap, roughness: 0.42, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.24, envMap: env, envMapIntensity: 0.9 })), // satin lacquer: the cabin has no roof shadow, a mirror coat turned the low sun into bloom blobs on the wheel
      suede: U.track(new T.MeshStandardMaterial({ map: suedeTex(), roughness: 0.96, metalness: 0, envMap: env, envMapIntensity: 0.35 })),
      metal: U.track(new T.MeshStandardMaterial({ color: 0x9ea2a8, roughness: 0.42, metalness: 1, envMap: env })),
      red: U.track(new T.MeshStandardMaterial({ color: 0x8a0a14, roughness: 0.55, metalness: 0.05, envMap: env, envMapIntensity: 0.5 })),
      caliper: U.track(new T.MeshPhysicalMaterial({ color: 0xa00d18, roughness: 0.3, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.1, envMap: env })),
      disc: U.track(new T.MeshStandardMaterial({ color: 0x2b2c2f, roughness: 0.6, metalness: 0.7, envMap: env })),
      glass: U.track(new T.MeshStandardMaterial({ color: 0x06080b, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, envMap: env, envMapIntensity: 1.4 })),
      screen: U.track(new T.MeshBasicMaterial({ map: screenTex() })),
    };
    for (const k of ['carbon', 'suede', 'red']) U.cabLit(M[k], 'hdcab1');
    M.carbon.color.setScalar(1.7); M.suede.color.setScalar(1.9); // black Alcantara / carbon still reflect ~3% (the canvas maps alone sat at ~1%)
    const S = LAY.seat, th = LAY.recline;
    // ---- the tub: floor, sills, the tunnel + centre stack, the rear bulkhead
    const carbon = [], suede = [], metal = [], red = [];
    carbon.push(rbox(1.42, 0.03, 1.5, 0.01, [0, 0.095, 0.24]));
    carbon.push(rbox(0.26, 0.27, 1.12, 0.05, [0, 0.235, 0.16]));                      // tunnel
    carbon.push(rbox(0.24, 0.34, 0.16, 0.04, [0, 0.52, 0.62], [0.42, 0, 0]));          // centre stack
    carbon.push(rbox(1.42, 0.9, 0.03, 0.01, [0, 0.56, -0.47]));                        // bulkhead
    // ---- the dash: one carbon sweep across the cabin, the column pod in front of the driver, the cowl
    carbon.push(prof([[0.47, 0.70], [0.50, 0.80], [0.66, 0.845], [0.98, 0.862], [1.04, 0.84], [1.04, 0.44], [0.66, 0.40], [0.53, 0.52]], -0.71, 0.71, 0.02));
    suede.push(prof([[0.50, 0.80], [0.66, 0.848], [0.98, 0.866], [0.98, 0.855], [0.66, 0.838], [0.505, 0.79]], -0.70, 0.70, 0.003));
    // ---- the seats (carbon shells, suede cushions, red piping), in the occupant's frame: hip pivot at 0, reclined by th
    const seat = (sx) => {
      const p = [], q = [], r = [];
      p.push(rbox(0.52, 0.86, 0.035, 0.015, [0, 0.41, -0.245], [-0.1, 0, 0]));          // shell back
      p.push(rbox(0.50, 0.05, 0.50, 0.02, [0, -0.06, 0.11], [-0.12, 0, 0]));           // pan
      for (const s of [-1, 1]) {
        p.push(rbox(0.07, 0.6, 0.17, 0.03, [s * 0.255, 0.33, -0.15], [-0.1, s * 0.28, 0])); // back wings
        p.push(rbox(0.07, 0.13, 0.44, 0.03, [s * 0.245, 0.0, 0.1], [-0.12, 0, 0]));       // cushion bolsters
        q.push(rbox(0.13, 0.42, 0.05, 0.02, [s * 0.165, 0.5, -0.185], [-0.1, s * 0.22, 0]));
        r.push(rbox(0.012, 0.6, 0.012, 0.004, [s * 0.105, 0.42, -0.158], [-0.1, 0, 0]));   // piping
      }
      q.push(rbox(0.34, 0.66, 0.06, 0.025, [0, 0.39, -0.19], [-0.1, 0, 0]));             // back cushion
      q.push(rbox(0.40, 0.06, 0.44, 0.025, [0, -0.025, 0.1], [-0.12, 0, 0]));             // seat cushion
      p.push(rbox(0.09, 0.03, 0.05, 0.01, [-0.09, 0.69, -0.17], [-0.1, 0, 0]), rbox(0.09, 0.03, 0.05, 0.01, [0.09, 0.69, -0.17], [-0.1, 0, 0])); // harness slots
      const m = new T.Matrix4().makeRotationX(-th).premultiply(new T.Matrix4().makeTranslation(sx, S[1], S[2]));
      [p, q, r].forEach((a) => a.forEach((g) => g.applyMatrix4(m)));
      carbon.push(...p); suede.push(...q); red.push(...r);
    };
    seat(S[0]); seat(-S[0]);
    // ---- pedals + footrest (driver), the start button, the drive-mode buttons
    for (const [x, w] of [[0.33, 0.07], [0.47, 0.05]]) metal.push(rbox(w, 0.13, 0.012, 0.005, [x, 0.27, 0.80], [-0.75, 0, 0]));
    metal.push(rbox(0.09, 0.14, 0.012, 0.005, [0.22, 0.25, 0.78], [-0.8, 0, 0]));
    red.push(place(new T.CylinderGeometry(0.018, 0.018, 0.012, 20), [0, 0.375, 0.47]));
    for (let i = 0; i < 3; i++) metal.push(rbox(0.035, 0.012, 0.022, 0.004, [-0.05 + i * 0.05, 0.372, 0.36]));
    // ---- the column pod (cluster behind the wheel's top opening)
    carbon.push(rbox(0.29, 0.09, 0.12, 0.03, [S[0], 0.865, 0.505], [0.32, 0, 0]));
    carbon.push(place(new T.CylinderGeometry(0.032, 0.04, 0.24, 14), [S[0], 0.70, 0.40], [Math.PI / 2 - LAY.wheelTilt, 0, 0]));
    const geo = { carbon: merge(carbon), suede: merge(suede), metal: merge(metal), red: merge(red) };
    [geo.carbon, geo.suede, geo.metal, geo.red].forEach((g) => boxUV(g, 1));
    // ---- the steering wheel: D-shaped suede rim, carbon spokes + hub, a red 12 o'clock band, aluminium shift paddles
    const R = LAY.wheelR, rim = new T.TorusGeometry(R, 0.016, 10, 48);
    const rp = rim.attributes.position; for (let i = 0; i < rp.count; i++) { const y = rp.getY(i); if (y < -0.11) rp.setY(i, -0.11 + (y + 0.11) * 0.3); }
    rim.computeVertexNormals();
    const band = new T.TorusGeometry(R, 0.0168, 8, 6, 0.16); band.rotateZ(Math.PI / 2 - 0.08);
    const wc = [rbox(0.09, 0.06, 0.04, 0.018, [0, -0.02, 0.01]), rbox(0.33, 0.026, 0.018, 0.009, [0, -0.012, 0.004]), rbox(0.026, 0.1, 0.018, 0.009, [0, -0.075, 0.004])];
    const pad = [rbox(0.045, 0.1, 0.008, 0.004, [0.13, 0.03, -0.05], [0, 0, -0.3]), rbox(0.045, 0.1, 0.008, 0.004, [-0.13, 0.03, -0.05], [0, 0, 0.3])]; // behind the rim (the rim group is flipped)
    geo.wheel = { rim: boxUV(rim, 1), band, spokes: boxUV(merge(wc), 1), pads: merge(pad) };
    // ---- the brakes: a ceramic disc + a red six-piston caliper (steers with the pivot, does not spin)
    const disc = new T.CylinderGeometry(0.205, 0.205, 0.032, 40); disc.rotateZ(Math.PI / 2);
    const cal = new T.ExtrudeGeometry(new T.Shape().absarc(0, 0, 0.245, -0.55, 0.55, false).lineTo(0.17 * Math.cos(0.55), 0.17 * Math.sin(0.55)).absarc(0, 0, 0.17, 0.55, -0.55, true),
      { depth: 0.07, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 10 });
    cal.translate(0, 0, -0.035); cal.rotateY(Math.PI / 2); cal.computeVertexNormals();
    geo.brake = { disc, cal };
    // ---- the cockpit-only inner shell: A-pillars, the header, the windscreen frame + glass, the rear-view mirror
    const shell = [];
    for (const s of [-1, 1]) shell.push(tube([[s * 0.69, 0.868, 0.975], [s * 0.655, 0.975, 0.66], [s * 0.6, 1.075, 0.33]], 0.03, 16));
    shell.push(tube([[-0.6, 1.08, 0.31], [0, 1.1, 0.34], [0.6, 1.08, 0.31]], 0.026, 20));
    shell.push(rbox(0.2, 0.06, 0.018, 0.012, [0, 1.025, 0.36], [0.12, 0, 0]), place(new T.CylinderGeometry(0.007, 0.007, 0.06, 6), [0, 1.065, 0.37]));
    for (const s of [-1, 1]) shell.push(rbox(0.05, 0.3, 0.86, 0.02, [s * 0.69, 1.0, -0.12], [0, 0, s * 0.35]));   // roof rails
    for (const s of [-1, 1]) shell.push(rbox(0.06, 0.42, 0.08, 0.025, [s * 0.7, 0.96, -0.6], [0.3, 0, s * 0.3]));   // B-pillars
    geo.shell = boxUV(merge(shell), 1);
    geo.liner = boxUV(merge([rbox(1.3, 0.02, 0.98, 0.01, [0, 1.112, -0.16])]), 1);
    const gl = new T.BufferGeometry(), gv = [[-0.665, 0.875, 0.965], [0.665, 0.875, 0.965], [0.585, 1.07, 0.335], [-0.585, 1.07, 0.335]];
    gl.setAttribute('position', new T.Float32BufferAttribute([].concat(gv[0], gv[1], gv[2], gv[0], gv[2], gv[3]), 3)); gl.computeVertexNormals();
    geo.glass = gl;
    // ---- door cards (in door space: built at car space, moved by the hinge)
    const dc = (sd) => {
      const H = V(LAY.hinge[0] * sd, LAY.hinge[1], LAY.hinge[2]);
      const c = [rbox(0.035, 0.44, 0.98, 0.015, [sd * 0.745, 0.46, 0.22])], q = [rbox(0.012, 0.18, 0.62, 0.008, [sd * 0.726, 0.48, 0.2])];
      const m = new T.Matrix4().makeTranslation(-H.x, -H.y, -H.z);
      return { carbon: merge(c).applyMatrix4(m), suede: merge(q).applyMatrix4(m), strip: tube([[sd * 0.725, 0.615, -0.2], [sd * 0.722, 0.62, 0.3], [sd * 0.724, 0.6, 0.62]], 0.0035, 20).applyMatrix4(m) };
    };
    geo.doorL = dc(1); geo.doorR = dc(-1);
    [geo.doorL, geo.doorR].forEach((d) => { boxUV(d.carbon, 1); boxUV(d.suede, 1); });
    // ---- ambient strip along the dash face
    geo.strip = tube([[-0.62, 0.705, 0.468], [-0.3, 0.712, 0.472], [0, 0.714, 0.474], [0.3, 0.712, 0.472], [0.62, 0.705, 0.468]], 0.0035, 40);
    // ---- the LED light signatures (front: twin-blade DRL chevrons; rear: a full-width bar + C-lamps; reverse strips)
    const head = [], tail = [], rev = [];
    head.push(...both(tube([[0.733, 0.588, 1.905], [0.78, 0.607, 1.805], [0.84, 0.644, 1.722], [0.872, 0.674, 1.678]], 0.0065)));
    head.push(...both(tube([[0.716, 0.428, 1.966], [0.746, 0.449, 1.954], [0.786, 0.463, 1.89], [0.84, 0.461, 1.843], [0.873, 0.431, 1.838]], 0.006)));
    tail.push(tube([[-0.6, 0.649, -2.272], [-0.3, 0.65, -2.268], [0, 0.65, -2.266], [0.3, 0.65, -2.268], [0.6, 0.649, -2.272]], 0.0065, 40));
    tail.push(...both(tube([[0.72, 0.79, -1.982], [0.85, 0.785, -1.94], [0.925, 0.73, -1.962], [0.945, 0.62, -2.018], [0.905, 0.55, -2.045]], 0.008)));
    rev.push(rbox(0.16, 0.012, 0.01, 0.004, [0.3, 0.632, -2.214]), rbox(0.16, 0.012, 0.01, 0.004, [-0.3, 0.632, -2.214]));
    geo.leds = { head: merge(head), tail: merge(tail), rev: merge(rev) };
    HHD._noxCab = { M, geo };
    return HHD._noxCab;
  }

  // ---------------------------------------------------------------- HHD.car
  HHD.car = function (kind, opts) {
    if (kind !== 'nox' || !HHD._nox) return null;
    try { return makeNox(opts || {}); } catch (e) { console.error('HHD.car', e); return null; }
  };
  const CPAINT = 'uniform vec3 hdPaint; uniform float hdMix, hdDmg, hdCut; uniform mat4 hdInv; varying vec3 hdW;\n';
  function makeNox(opts) {
    T = HHD._T();
    const N = HHD._nox, K = cabinKit(), M = K.M, G = K.geo, env = U.envTex();
    const group = new T.Group(); group.name = 'car-nox';
    const body = new T.Group(); body.name = 'body'; group.add(body);
    // per-car paint: the shell material + a tint / damage pass on the clear-coated texels only
    const paint = U.track(N.mat.clone()); paint.envMap = env; paint.name = 'nox-paint';
    const uni = { hdPaint: { value: new T.Color(0, 0, 0) }, hdMix: { value: 0 }, hdDmg: { value: 0 }, hdCut: { value: 0 }, hdInv: { value: new T.Matrix4() } };
    paint.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uni);
      sh.vertexShader = 'varying vec3 hdW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  hdW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = CPAINT + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  if (hdCut > 0.5) { vec3 hdB = (hdInv * vec4(hdW, 1.0)).xyz; if (abs(hdB.x) < 0.86 && hdB.y > 0.8 && hdB.z > -0.78 && hdB.z < 1.05) discard; }`).replace('#include <map_fragment>', `#include <map_fragment>
  #ifdef USE_CLEARCOATMAP
    float hdP = step(0.85, texture2D(clearcoatMap, vUv).r);
    float hdL = clamp((sqrt(dot(diffuseColor.rgb, vec3(0.3333))) - 0.035) / 0.035, 0.0, 1.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, hdPaint * (0.55 + 0.45 * hdL), hdMix * hdP);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.075, 0.062), hdDmg * 0.6 * hdP);
  #endif`);
    };
    paint.customProgramCacheKey = () => 'hd-nox-paint';
    const own = new Set();
    const add = (geo, mat, name, par, cast) => { const m = new T.Mesh(geo, mat); m.name = name; m.castShadow = !!cast; (par || body).add(m); if (!par || par === body) own.add(m); return m; };
    const shellMesh = add(N.geo.body, paint, 'shell', body, true);
    // doors (scissor: hinge at the front-bottom corner, up ~75 deg and slightly out)
    const doors = { L: 0, R: 0 }, doorNode = {};
    for (const [k, sd] of [['L', 1], ['R', -1]]) {
      const d = new T.Group(); d.name = 'door_' + k; d.position.copy(N.geo.doors[k].p); body.add(d); own.add(d);
      add(N.geo.doors[k].g, paint, 'doorSkin', d, true);
      const cg = sd > 0 ? G.doorL : G.doorR;
      add(cg.carbon, M.carbon, 'doorCard', d); add(cg.suede, M.suede, 'doorSuede', d);
      doorNode[k] = d; d.userData.strip = add(cg.strip, null, 'doorStrip', d);
    }
    // the cabin
    const cabin = new T.Group(); cabin.name = 'cockpit'; body.add(cabin); own.add(cabin);
    add(G.carbon, M.carbon, 'tub', cabin); add(G.suede, M.suede, 'trim', cabin); add(G.metal, M.metal, 'metal', cabin); add(G.red, M.red, 'piping', cabin);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160;
    const clusterTex = new T.CanvasTexture(cv); clusterTex.encoding = T.sRGBEncoding; clusterTex.anisotropy = 4;
    const clusterMat = U.track(new T.MeshBasicMaterial({ map: clusterTex }));
    const cl = add(new T.PlaneGeometry(0.235, 0.0735), clusterMat, 'cluster', cabin);
    cl.position.set(LAY.seat[0], 0.873, 0.442); cl.rotation.set(-0.32, Math.PI, 0);
    const scr = add(new T.PlaneGeometry(0.2, 0.125), M.screen, 'screen', cabin);
    scr.position.set(0, 0.62, 0.548); scr.rotation.set(-0.42, Math.PI, 0); scr.translateZ(0.006);
    const stripMat = U.track(new T.MeshBasicMaterial({ color: new T.Color(1.6, 0.12, 0.18) }));
    add(G.strip, stripMat, 'ambient', cabin);
    doorNode.L.userData.strip.material = stripMat; doorNode.R.userData.strip.material = stripMat;
    // steering wheel (turns with rig.setSteer) + paddles
    const sw = new T.Group(); sw.name = 'steeringWheel'; sw.position.set(LAY.wheel[0], LAY.wheel[1], LAY.wheel[2]); sw.rotation.x = LAY.wheelTilt; cabin.add(sw);
    const swRim = new T.Group(); swRim.rotation.y = Math.PI; sw.add(swRim);
    add(G.wheel.rim, M.suede, 'wheelRim', swRim); add(G.wheel.band, M.red, 'wheelBand', swRim); add(G.wheel.spokes, M.carbon, 'wheelSpokes', swRim); add(G.wheel.pads, M.metal, 'paddles', swRim);
    sw.userData.rim = swRim;
    // the cockpit-only inner shell
    const shellIn = new T.Group(); shellIn.name = 'shellIn'; shellIn.visible = false; body.add(shellIn); own.add(shellIn);
    add(G.shell, M.carbon, 'pillars', shellIn); add(G.liner, M.suede, 'liner', shellIn);
    const wsg = add(G.glass, M.glass, 'windscreen', shellIn); wsg.renderOrder = 3;
    // lights
    const ledHead = U.track(new T.MeshBasicMaterial({ color: 0xffffff })), ledTail = U.track(new T.MeshBasicMaterial({ color: 0xffffff })), ledRev = U.track(new T.MeshBasicMaterial({ color: 0xffffff }));
    add(G.leds.head, ledHead, 'ledHead'); add(G.leds.tail, ledTail, 'ledTail'); add(G.leds.rev, ledRev, 'ledRev');
    // wheels: pivot (steers) > spin (rolls) > the model's wheel; calipers + discs on the pivot
    const wheels = [];
    for (const k of ['FL', 'FR', 'RL', 'RR']) {
      const w = N.geo.wheels[k], sd = k[1] === 'L' ? 1 : -1;
      const pivot = new T.Object3D(); pivot.name = k.toLowerCase(); pivot.position.copy(w.p); group.add(pivot);
      const spin = new T.Object3D(); pivot.add(spin);
      const mesh = new T.Mesh(w.g, paint); mesh.name = 'wheel_' + k; mesh.castShadow = true; spin.add(mesh);
      const disc = new T.Mesh(G.brake.disc, M.disc); disc.position.x = -sd * 0.05; spin.add(disc);
      const cal = new T.Mesh(G.brake.cal, M.caliper); cal.position.x = -sd * 0.045; cal.rotation.x = k[0] === 'F' ? -0.35 : Math.PI + 0.35; pivot.add(cal);
      wheels.push({ pivot, spin, mesh });
    }
    const sh = U.blob(2.35, 5.2, 0.95); group.add(sh);
    const st = { lights: false, brake: false, rev: false, dmg: 0, cockpit: false, gauge: { s: -1, r: -1, g: '', t: -1 } };
    const sync = () => {
      const h = st.lights ? 3.2 : 1.15; ledHead.color.setRGB(h * 0.92, h * 0.96, h);
      const t = (st.lights ? 1.5 : 0.22) + (st.brake ? 2.8 : 0); ledTail.color.setRGB(t, t * 0.03, t * 0.04);
      const r = st.rev ? 2.4 : 0.05; ledRev.color.setRGB(r, r, r);
    };
    // occupants (any rig parented to the body at a seat) recline with the seat: a 1.13 m roof
    const fitOccupants = () => {
      for (const o of body.children) {
        if (own.has(o) || o.rotation.x !== 0 || o.userData.hdUpright) continue;
        const sx = o.position.x >= 0 ? LAY.seat[0] : -LAY.seat[0];
        if (Math.abs(o.position.x - sx) > 0.22 || Math.abs(o.position.z - LAY.seat[2]) > 0.35) continue;
        const shh = LAY.seat[1] - o.position.y; if (shh < 0.15 || shh > 0.75) continue;
        o.rotation.x = -LAY.recline; o.position.y = LAY.seat[1] - shh * Math.cos(LAY.recline); o.position.z += shh * Math.sin(LAY.recline);
      }
    };
    const umw = body.updateMatrixWorld;
    body.updateMatrixWorld = function (f) { fitOccupants(); voice(); expire(); return umw.call(this, f); };
    let voiced = false;
    const voice = () => {
      const me = !!(window.HVehicle && HVehicle.player && HVehicle.player.rig === rig);
      if (me !== voiced) { voiced = me; if (window.HAudio && HAudio.engineVoice) try { HAudio.engineVoice(me ? 'hyper' : null); } catch (e) { /* audio is optional */ } }
    };
    const expire = () => { if (st.cockpit && HHD.now() - (rig._cockT || 0) > 0.35 && !rig._cockHold) endCockpit(rig); };
    const C = new T.Color();
    // the shell is opaque: the cabin only draws when a door is open or the camera is inside (saves ~17 draw calls)
    const cabinVis = () => { const v = st.cockpit || doors.L > 0.005 || doors.R > 0.005; cabin.visible = v; for (const k of ['L', 'R']) doorNode[k].children.forEach((m) => { if (m.name !== 'doorSkin') m.visible = v; }); };
    const rig = {
      kind: 'nox', hd: true, isNox: true, group, body, wheels, paint, shell: shellMesh, cockpit: cabin, shellIn, cluster: clusterTex, shadow: sh,
      meshes: { paint: shellMesh }, lampMaterial: ledHead, glowMaterial: ledTail, engineVoice: 'hyper', doors, steeringWheel: sw,
      dims: { length: 4.75, width: 2.05, height: Math.round(N.H * 100) / 100, wheelBase: wheels[0].pivot.position.z - wheels[2].pivot.position.z,
        track: wheels[0].pivot.position.x - wheels[1].pivot.position.x, trackRear: wheels[2].pivot.position.x - wheels[3].pivot.position.x, wheelRadius: N.wr },
      door: { x: 2.05 / 2 + 0.55, z: 0.2 },
      seats: { driver: LAY.seat.slice(), passenger: [-LAY.seat[0], LAY.seat[1], LAY.seat[2]] },
      layout: LAY,
      setSteer(a) { swRim.rotation.z = clamp(a || 0, -1.2, 1.2) * 2.2; return rig; },
      setLights(on) { st.lights = !!on; sync(); return rig; },
      setBrake(on) { st.brake = !!on; sync(); return rig; },
      setReverse(on) { st.rev = !!on; sync(); return rig; },
      setSiren() { return rig; },
      setDamage(d) { st.dmg = d = clamp(d || 0, 0, 1); uni.hdDmg.value = d; paint.roughness = 1 + d * 0.7; paint.clearcoat = 1 - d * 0.75; paint.clearcoatRoughness = 0.03 + d * 0.3; return rig; },
      setColor(hex) {
        C.set(hex === undefined ? 0x050506 : hex).convertSRGBToLinear();
        uni.hdPaint.value.copy(C); uni.hdMix.value = Math.max(C.r, C.g, C.b) > 0.012 ? 1 : 0; return rig;
      },
      // k: 0 shut .. 1 open (scissor: up ~75 deg about the hinge + a little outward)
      setDoor(side, k) {
        const s = side === 'R' ? 'R' : 'L', d = doorNode[s]; k = clamp(+k || 0, 0, 1); doors[s] = k;
        const e = k * k * (3 - 2 * k);
        d.rotation.set(e * LAY.doorUp, 0, (s === 'L' ? -1 : 1) * e * LAY.doorOut);
        cabinVis(); return rig;
      },
      setCockpit(on) {
        st.cockpit = !!on; shellIn.visible = !!on; uni.hdCut.value = on ? 1 : 0; if (!on) occupantHead(null); cabinVis();
        const C = U.cabU(); if (on) C.owner = rig; else if (C.owner === rig) { C.owner = null; C.hdCabOn.value = 0; }
        return rig;
      },
      // speed m/s, rpm 0..1, gear label; throttled redraw
      setGauges(spd, rpm, gear) {
        spd = Math.abs(spd || 0);
        if (rpm === undefined || gear === undefined) {
          let gi = 0; while (spd > GEARS[gi]) gi++;
          const lo = gi ? GEARS[gi - 1] : 0, hi = GEARS[gi] > 900 ? 95 : GEARS[gi];
          if (rpm === undefined) rpm = spd < 0.3 ? 0.12 : clamp(0.28 + 0.66 * (spd - lo) / (hi - lo), 0, 1);
          if (gear === undefined) gear = spd < 0.3 ? 'N' : String(gi + 1);
        }
        const g = st.gauge, now = HHD.now(), sk = Math.round(spd * 3.6), rk = Math.round(rpm * 36);
        if ((sk === g.s && rk === g.r && gear === g.g) || (now - g.t < 0.06 && now >= g.t)) return rig;
        g.s = sk; g.r = rk; g.g = gear; g.t = now; drawCluster(cv, spd, rpm, gear); clusterTex.needsUpdate = true; return rig;
      },
      dispose() {
        [paint, clusterMat, stripMat, ledHead, ledTail, ledRev].forEach((m) => { HHD.live.delete(m); m.dispose(); });
        clusterTex.dispose(); body.updateMatrixWorld = umw;
        const C = U.cabU(); if (C.owner === rig) { C.owner = null; C.hdCabOn.value = 0; }
        if (voiced && window.HAudio && HAudio.engineVoice) try { HAudio.engineVoice(null); } catch (e) { /* optional */ }
        if (st.cockpit) endCockpit(rig);
      },
    };
    rig._uni = uni; rig._own = own;
    // the driver's head in the POV shot: an HD rig folds its head, any other rig hides
    let hidden = null;
    const occupantHead = (o) => {
      if (hidden && hidden !== o) { const r = hidden.userData.hdRig; if (r && r.setHeadHidden) r.setHeadHidden(false); else hidden.visible = true; hidden = null; }
      if (o && hidden !== o) { const r = o.userData.hdRig; if (r && r.setHeadHidden) r.setHeadHidden(true); else o.visible = false; hidden = o; }
    };
    rig._occupantHead = occupantHead;
    rig.driver = () => { for (const o of body.children) if (!own.has(o) && o.position.x > 0.2 && Math.abs(o.position.z - LAY.seat[2]) < 0.5) return o; return null; };
    rig.setColor(opts.color); sync(); rig.setGauges(0); cabinVis();
    return rig;
  }

  // ---------------------------------------------------------------- the in-car camera
  // HHD.cockpitCam(car | rig, camera, dt, { mode: 'pov' | 'face' | 'wheel' | 'side', look: -1..1, hold }) - call each frame
  // after the game's own camera update; the inner shell + the cluster show, the camera sits in the car (follows its pitch /
  // roll, sways with the lateral load); not calling it for ~0.35 s (or passing camera = null) restores the camera.
  const CV = {};
  function endCockpit(rig) {
    rig.setCockpit(false);
    const c = rig._cockCam; if (c && c.userData.hdSaved) { const s = c.userData.hdSaved; c.fov = s.fov; c.near = s.near; c.updateProjectionMatrix(); delete c.userData.hdSaved; }
    rig._cockCam = null;
  }
  // the body's world matrix NOW: the car group (and anything above it) moved this frame but its matrixWorld is last frame's
  // until the render - body.updateMatrixWorld alone would place the eye one frame of travel behind (into the seat at speed)
  function freshBody(rig) { const b = rig.body; if (b.parent) b.parent.updateWorldMatrix(true, false); b.updateMatrixWorld(true); }
  // the driver's eye in body space: an HD driver's head bone (+ eye offset), else the layout's
  function eyeOf(rig) {
    const d = rig.driver(), r = d && d.userData.hdRig, L = LAY.eye;
    if (!r || !r.boneWorld) return CV.e.set(L[0], L[1], L[2]);
    if (r.update) r.update();
    freshBody(rig); r.boneWorld('Head', CV.e); rig.body.worldToLocal(CV.e);
    return CV.e.set(CV.e.x, CV.e.y + 0.075, CV.e.z + 0.085);
  }
  // the light through the glass: the scene's sky (hemisphere) + a share of the sun bounced off the dash, scaled for the
  // dark cabin materials (and the ground-contact AO the realism pass puts on everything below 1.5 m)
  function cabinLight(rig) {
    const C = U.cabU(), H = HHD.H || window.Heist, Lt = H && H.lights;
    C.owner = rig; C.hdCabOn.value = 1; C.hdCabInv.value.copy(rig._uni.hdInv.value);
    const f = C.hdCabFill.value.setRGB(0, 0, 0);
    if (Lt && Lt.hemi) f.copy(Lt.hemi.color).multiplyScalar(Lt.hemi.intensity * 3);
    if (Lt && Lt.sun) { const c = Lt.sun.color, i = Lt.sun.intensity * 0.6; f.r += (0.75 * c.r + 0.25) * i; f.g += (0.75 * c.g + 0.25) * i; f.b += (0.75 * c.b + 0.25) * i; } // the whole glowing sky, not only the disc
    const k = HHD.cabK || 1; f.multiplyScalar(k); C.hdCabGlow.value.setRGB(0.2, 0.36, 0.5).multiplyScalar(Math.sqrt(k)); // (HHD.cabK: a tuning hook)
    C.hdCabGlowP.value.set(LAY.seat[0], 0.86, 0.47);
  }
  HHD.cockpitCam = function (car, cam, dt, o) {
    const rig = car && (car.rig || car);
    if (!rig || !rig.isNox) return false;
    if (!cam) { endCockpit(rig); return false; }
    T = HHD._T(); o = o || {};
    if (!CV.a) { CV.a = new T.Vector3(); CV.b = new T.Vector3(); CV.u = new T.Vector3(); CV.e = new T.Vector3(); CV.q = new T.Quaternion(); }
    if (rig._cockCam && rig._cockCam !== cam) endCockpit(rig);
    if (!cam.userData.hdSaved) cam.userData.hdSaved = { fov: cam.fov, near: cam.near };
    rig._cockCam = cam; rig._cockT = HHD.now(); rig._cockHold = !!o.hold;
    if (!rig.shellIn.visible) rig.setCockpit(true);
    dt = clamp(dt || 0, 0, 0.1);
    // lateral load -> head sway, speed -> a little shake
    let sway = 0, spd = 0;
    if (car.rig) {
      spd = Math.abs(car.vF || 0);
      const lat = (car.vR || 0) * 0.02 + (car.steerVis || 0) * spd * 0.012;
      rig._sway = lerp(rig._sway || 0, clamp(lat, -0.05, 0.05), clamp(dt * 3, 0, 1)); sway = rig._sway;
      rig.setGauges(spd);
    }
    const tt = HHD.now(), sh = Math.min(spd / 60, 1) * 0.0025, L = LAY, mode = o.mode || 'pov';
    let e, t, fov;
    if (mode === 'face') { e = [0.16, 0.975, 0.6]; t = [L.seat[0] + sway, 0.9, -0.15]; fov = 50; }
    else if (mode === 'wheel') { e = [-0.02, 0.98, 0.1]; t = [L.wheel[0], L.wheel[1] + 0.02, L.wheel[2] + 0.05]; fov = 44; }
    else if (mode === 'side') { e = [-0.38, 0.96, -0.2]; t = [0.55, 0.86, 0.75]; fov = 58; }
    else {
      const lk = clamp(o.look || 0, -1, 1), ey = eyeOf(rig);
      e = [ey.x - sway * 0.5, ey.y + Math.sin(tt * 31) * sh, ey.z]; t = [ey.x - lk * 1.4 - sway * 4, ey.y - 0.2, ey.z + 4]; fov = 66;
    }
    rig._occupantHead(mode === 'pov' ? rig.driver() : null);
    freshBody(rig);
    rig._uni.hdInv.value.copy(rig.body.matrixWorld).invert();
    cabinLight(rig);
    CV.a.set(e[0], e[1], e[2]).applyMatrix4(rig.body.matrixWorld); CV.b.set(t[0], t[1], t[2]).applyMatrix4(rig.body.matrixWorld);
    rig.body.getWorldQuaternion(CV.q); CV.u.set(0, 1, 0).applyQuaternion(CV.q);
    cam.position.copy(CV.a); cam.up.copy(CV.u); cam.lookAt(CV.b); cam.up.set(0, 1, 0);
    if (cam.fov !== (o.fov || fov) || cam.near !== 0.03) { cam.fov = o.fov || fov; cam.near = 0.03; cam.updateProjectionMatrix(); }
    return true;
  };
})();
/* ============================================================================ Gefen's extras: wet, robe, shades, phone */
(function () {
  'use strict';
  const HHD = window.HHD, U = HHD._u, clamp = U.clamp, lerp = U.lerp;
  let T = null;
  // the skeleton's joints (skinIndex order of gefen.glb)
  const ROBE = { 0: 1, 1: 1, 2: 1, 3: 1, 8: 1, 9: 1, 10: 1, 12: 1, 13: 1, 14: 1, 16: 1, 20: 1, 4: 0.6, 17: 0.35, 21: 0.35 };
  // the towel: white terry, a teal stripe pair near each long edge (u runs along the band, v across)
  function towelTex() {
    if (HHD._towelT) return HHD._towelT;
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, 64, 256);
    x.fillStyle = '#1f8f95'; for (const v of [0.1, 0.16, 0.84, 0.9]) x.fillRect(Math.round(v * 64) - 2, 0, 4, 256);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapT = T.RepeatWrapping; t.repeat.set(1, 3);
    HHD._towelT = t; return t;
  }
  // the folded band in the Spine joint's frame (y up, z forward, +x his left): a path from the left end on the chest, over
  // the left shoulder, behind the neck and down the right side; each point carries the surface normal it lies on
  function towelGeo() {
    if (HHD._towelG) return HHD._towelG;
    const C = [ // x, y, z, normal x, y, z, half width
      [0.082, -0.36, 0.172, 0, -0.1, 1, 0.052], [0.088, -0.2, 0.176, 0, 0, 1, 0.054], [0.094, -0.04, 0.162, 0.05, 0.2, 1, 0.055],
      [0.108, 0.08, 0.135, 0.25, 0.55, 0.8, 0.056], [0.13, 0.165, 0.055, 0.45, 0.85, 0.2, 0.058], [0.118, 0.215, -0.05, 0.4, 0.6, -0.7, 0.056],
      [0, 0.245, -0.112, 0, 0.45, -0.9, 0.054]];
    const ctl = C.concat(C.slice(0, -1).reverse().map((p) => [-p[0], p[1], p[2] - 0.004, -p[3], p[4], p[5], p[6]])); // the right end lies under the left
    const curve = new T.CatmullRomCurve3(ctl.map((p) => new T.Vector3(p[0], p[1], p[2])), false, 'centripetal');
    const N = 64, R = 10, len = curve.getLength(), pos = [], uv = [], idx = [];
    const tg = new T.Vector3(), nm = new T.Vector3(), wd = new T.Vector3(), th = new T.Vector3(), pt = new T.Vector3();
    for (let i = 0; i <= N; i++) {
      const u = i / N; curve.getPointAt(u, pt); curve.getTangentAt(u, tg);
      const f = u * (ctl.length - 1), k = Math.min(ctl.length - 2, Math.floor(f)), e = f - k, A = ctl[k], B = ctl[k + 1];
      nm.set(lerp(A[3], B[3], e), lerp(A[4], B[4], e), lerp(A[5], B[5], e)).normalize();
      wd.crossVectors(tg, nm).normalize(); th.crossVectors(wd, tg).normalize();
      const hw = lerp(A[6], B[6], e), ht = 0.013 * (1 - 0.35 * Math.pow(Math.abs(u - 0.5) * 2, 6)); // thinner at the hems
      for (let j = 0; j <= R; j++) {
        const a = j / R * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const sx = Math.sign(ca) * Math.pow(Math.abs(ca), 0.35), sy = Math.sign(sa) * Math.pow(Math.abs(sa), 0.35); // a rounded slab
        pos.push(pt.x + wd.x * sx * hw + th.x * sy * ht, pt.y + wd.y * sx * hw + th.y * sy * ht, pt.z + wd.z * sx * hw + th.z * sy * ht);
        uv.push(0.5 + 0.5 * sx, u * len / 0.5);
      }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    for (const [i, s] of [[0, 1], [N, -1]]) { // the hems: close the two ends
      const c = pos.length / 3; let x = 0, y = 0, z = 0;
      for (let j = 0; j < R; j++) { const o = (i * (R + 1) + j) * 3; x += pos[o]; y += pos[o + 1]; z += pos[o + 2]; }
      pos.push(x / R, y / R, z / R); uv.push(0.5, i ? len / 0.5 : 0);
      for (let j = 0; j < R; j++) { const a = i * (R + 1) + j; if (s > 0) idx.push(c, a + 1, a); else idx.push(c, a, a + 1); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals();
    HHD._towelG = g; return g;
  }
  function terryTex() {
    if (HHD._terry) return HHD._terry;
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createImageData(128, 128);
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { // little loops of pile
      const k = (j * 128 + i) * 4, l = Math.sin(i * 1.6) * Math.sin(j * 1.6), v = 228 + l * 20 + (Math.random() - 0.5) * 34;
      d.data[k] = d.data[k + 1] = d.data[k + 2] = clamp(v, 0, 255); d.data[k + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(26, 26);
    HHD._terry = t; return t;
  }
  // the robe shell: the body's own vertices from the hips to the knees + sleeves to the wrists, pushed out along the
  // normals, skinned to the same skeleton (+ a belt band at the waist as a second group)
  function robeGeo(mesh) {
    if (HHD._gef.robe) return HHD._gef.robe;
    const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, UVa = g.attributes.uv, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
    const dq = (a, i, c, d) => { const v = [a.getX, a.getY, a.getZ, a.getW][c].call(a, i); return a.normalized ? Math.max(-1, v / d) : v; };
    const n = P.count, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), uv = new Float32Array(n * 2), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), rw = new Float32Array(n);
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < 3; c++) { pos[i * 3 + c] = dq(P, i, c, 32767); nrm[i * 3 + c] = dq(N, i, c, 32767); lo[c] = Math.min(lo[c], pos[i * 3 + c]); hi[c] = Math.max(hi[c], pos[i * 3 + c]); }
      for (let c = 0; c < 2; c++) uv[i * 2 + c] = dq(UVa, i, c, 65535);
      let r = 0; for (let c = 0; c < 4; c++) { const b = SI.getX ? [SI.getX, SI.getY, SI.getZ, SI.getW][c].call(SI, i) : 0, w = dq(SW, i, c, 255); si[i * 4 + c] = b; sw[i * 4 + c] = w; r += (ROBE[b] || 0) * w; }
      rw[i] = r;
    }
    // metres per unit: the bind pose's tallest extent is his height
    let up = 0; for (let c = 1; c < 3; c++) if (hi[c] - lo[c] > hi[up] - lo[up]) up = c;
    const s = HHD._gef.geo.height / (hi[up] - lo[up]);
    // the waist: the hips joint in mesh space (bind) via the inverse bind matrices
    const sk = mesh.skeleton, hip = new T.Vector3().setFromMatrixPosition(new T.Matrix4().copy(sk.boneInverses[0]).invert()).applyMatrix4(mesh.bindMatrixInverse);
    const hipU = hip.getComponent(up);
    // forward axis: the head joint sits ahead of the hips? use the 'headfront' joint (in front of the face) vs the head
    const jw = (j) => new T.Vector3().setFromMatrixPosition(new T.Matrix4().copy(sk.boneInverses[j]).invert()).applyMatrix4(mesh.bindMatrixInverse);
    const fv = jw(7).sub(jw(5)); let fw = 0; for (let c = 1; c < 3; c++) if (c !== up && Math.abs(fv.getComponent(c)) > Math.abs(fv.getComponent(fw)) || fw === up) fw = c;
    const side = [0, 1, 2].find((c) => c !== up && c !== fw), hipS = hip.getComponent(side), fsg = Math.sign(fv.getComponent(fw)) || 1;
    // push direction per welded position (uv seams split vertices: one direction each, or the shell cracks)
    const wk = (i) => Math.round(pos[i * 3] * 3000) + ',' + Math.round(pos[i * 3 + 1] * 3000) + ',' + Math.round(pos[i * 3 + 2] * 3000);
    const acc = new Map();
    for (let i = 0; i < n; i++) { const k = wk(i); let a = acc.get(k); if (!a) acc.set(k, a = [0, 0, 0, 0, 0]); a[0] += nrm[i * 3]; a[1] += nrm[i * 3 + 1]; a[2] += nrm[i * 3 + 2]; a[3] = Math.max(a[3], rw[i]); }
    const keep = new Uint8Array(n), out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = acc.get(wk(i));
      if (a[3] < 0.55) continue; keep[i] = 1;
      const leg = (si[i * 4] === 16 || si[i * 4] === 20) ? sw[i * 4] : 0, arm = (si[i * 4] === 10 || si[i * 4] === 14) ? 1 : 0;
      const d = (0.016 + leg * 0.01 + arm * 0.006) / s, l = Math.hypot(a[0], a[1], a[2]) || 1;
      for (let c = 0; c < 3; c++) out[i * 3 + c] = pos[i * 3 + c] + a[c] / l * d;
    }
    const idx = g.index.array, tris = [], band = [];
    for (let k = 0; k < idx.length; k += 3) {
      const a = idx[k], b = idx[k + 1], c = idx[k + 2];
      if (!keep[a] || !keep[b] || !keep[c]) continue;
      const h = ((out[a * 3 + up] + out[b * 3 + up] + out[c * 3 + up]) / 3 - hipU) * s;
      // the V of the lapels: front of the chest, narrowing down to the belt
      const fz = fsg * (nrm[a * 3 + fw] + nrm[b * 3 + fw] + nrm[c * 3 + fw]) / 3, cx = Math.abs((out[a * 3 + side] + out[b * 3 + side] + out[c * 3 + side]) / 3 - hipS) * s;
      if (fz > 0.35 && h > 0.2 && h < 0.62 && cx < (h - 0.2) * 0.42) continue;
      tris.push(a, b, c);
      if (h > 0.1 && h < 0.17) band.push(a, b, c);
    }
    // the belt: the band's vertices again, a little further out
    const remap = new Map(), bp = [], bn = [], bu = [], bi = [], bw = [], bidx = [];
    for (const v of band) {
      let j = remap.get(v);
      if (j === undefined) {
        j = remap.size; remap.set(v, j);
        for (let c = 0; c < 3; c++) { bp.push(out[v * 3 + c] + nrm[v * 3 + c] * 0.009 / s); bn.push(nrm[v * 3 + c]); }
        bu.push(uv[v * 2], uv[v * 2 + 1]); for (let c = 0; c < 4; c++) { bi.push(si[v * 4 + c]); bw.push(sw[v * 4 + c]); }
      }
      bidx.push(n + j);
    }
    const cat = (a, b) => { const o = new a.constructor(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(cat(out, Float32Array.from(bp)), 3));
    geo.setAttribute('normal', new T.BufferAttribute(cat(nrm, Float32Array.from(bn)), 3));
    geo.setAttribute('uv', new T.BufferAttribute(cat(uv, Float32Array.from(bu)), 2));
    geo.setAttribute('skinIndex', new T.BufferAttribute(cat(si, Uint16Array.from(bi)), 4));
    geo.setAttribute('skinWeight', new T.BufferAttribute(cat(sw, Float32Array.from(bw)), 4));
    geo.setIndex(tris.concat(bidx)); geo.addGroup(0, tris.length, 0); geo.addGroup(tris.length, bidx.length, 1);
    HHD._gef.robe = geo; return geo;
  }
  function phoneTex() {
    const c = document.createElement('canvas'); c.width = 96; c.height = 192; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 192); g.addColorStop(0, '#1d2b4a'); g.addColorStop(1, '#0b1222'); x.fillStyle = g; x.fillRect(0, 0, 96, 192);
    x.fillStyle = '#e9eef8'; x.font = 'bold 22px Arial'; x.textAlign = 'center'; x.fillText('21:47', 48, 34);
    x.fillStyle = '#ffc94a'; x.beginPath(); x.arc(48, 92, 22, 0, 7); x.fill(); x.fillStyle = '#1d2b4a'; x.font = 'bold 22px Arial'; x.fillText('Y', 48, 100);
    x.fillStyle = '#9fb0cc'; x.font = '12px Arial'; x.fillText('00:42', 48, 132);
    x.fillStyle = '#e5484d'; x.beginPath(); x.arc(48, 166, 12, 0, 7); x.fill();
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }
  HHD._extras = function (rig, opts) {
    T = HHD._T(); opts = opts || {};
    const mat = rig.mesh.material, base = { color: mat.color.clone(), rough: mat.roughness, env: mat.envMapIntensity };
    const own = []; // things to dispose
    // ---- wet: darker, glossier cloth and hair; rig.drip follows (an emitter reads rig.dripPoints())
    rig.wet = 0; rig.drip = 0;
    rig.setWet = (k) => {
      k = clamp(+k || 0, 0, 1); rig.wet = k; rig.drip = k;
      const U = mat.userData.hdU; if (U) U.hdWet.value = k; // soaked cotton (the shader: cloth texels only): darker, less sheen
      mat.color.copy(base.color).multiplyScalar(lerp(1, U ? 0.93 : 0.62, k)); mat.roughness = lerp(base.rough, 1.1, k); mat.envMapIntensity = lerp(base.env, 0.62, k); // wet skin / hair: a touch darker, glossier
      if (robe) { robe.material[0].color.setRGB(1, 1, 1).multiplyScalar(lerp(0.93, 0.74, k)); robe.material[0].roughness = lerp(0.96, 0.82, k); }
      return rig;
    };
    const DP = ['head_end', 'headfront', 'LeftHand', 'RightHand', 'LeftForeArm', 'RightForeArm', 'LeftLeg', 'RightLeg'], dpts = DP.map(() => new T.Vector3());
    rig.dripPoints = () => { DP.forEach((n, i) => rig.boneWorld(n, dpts[i])); return dpts; };
    // ---- the robe
    let robe = null;
    const makeRobe = () => {
      const tt = terryTex();
      const m0 = U.track(new T.MeshStandardMaterial({ color: 0xededed, map: tt, bumpMap: tt, bumpScale: 0.012, roughness: 0.96, metalness: 0, envMap: U.envTex(), envMapIntensity: 0.4, emissive: 0x100e0e, emissiveMap: tt, skinning: true })); // (white terry scatters: in the shade of a low sun it read as black)
      const m1 = U.track(new T.MeshStandardMaterial({ color: 0xd8d4cc, map: tt, bumpMap: tt, bumpScale: 0.02, roughness: 0.97, metalness: 0, envMap: U.envTex(), envMapIntensity: 0.35, emissive: 0x0e0c0b, emissiveMap: tt, skinning: true }));
      robe = new T.SkinnedMesh(robeGeo(rig.mesh), [m0, m1]); robe.name = 'robe';
      robe.position.copy(rig.mesh.position); robe.quaternion.copy(rig.mesh.quaternion); robe.scale.copy(rig.mesh.scale);
      rig.mesh.parent.add(robe); robe.bind(rig.mesh.skeleton, rig.mesh.bindMatrix);
      robe.frustumCulled = false; robe.castShadow = true;
      // the hotel's pool towel slung round the neck: a folded band over the shoulders and behind the neck (it covers the
      // hoodie's hood under the robe), the two ends flat down the chest - white terry, two teal stripes along the edges
      const towel = new T.Group(), ttx = towelTex();
      const tm = U.track(new T.MeshStandardMaterial({ color: 0xf2f0ea, map: ttx, bumpMap: tt, bumpScale: 0.014, roughness: 0.96, metalness: 0, envMap: U.envTex(), envMapIntensity: 0.4, emissive: 0x0e0d0c, emissiveMap: ttx }));
      const band = new T.Mesh(towelGeo(), tm); band.castShadow = true; towel.add(band);
      const an = rig._anchor('Spine', 0, 0, 0); an.add(towel); rig.towel = towel; towel.visible = false;
      own.push(m0, m1, tm);
    };
    rig.outfitHD = 'hoodie';
    rig.setOutfit = (o) => {
      const on = o === 'robe' && rig.kind === 'gefen'; if (on && !robe) makeRobe();
      if (robe) { robe.visible = on; rig.towel.visible = on; }
      rig.outfitHD = on ? 'robe' : 'hoodie'; if (rig.wet) rig.setWet(rig.wet); return rig;
    };
    // ---- shades: thin black frame, dark gradient lenses, on the head
    rig.shades = null;
    rig.setShades = (on) => {
      if (on && !rig.shades) {
        const sh = new T.Group(); sh.name = 'shades';
        const fm = U.track(new T.MeshPhysicalMaterial({ color: 0x0b0b0d, roughness: 0.25, metalness: 0.2, clearcoat: 1, envMap: U.envTex() }));
        const lm = U.track(new T.MeshPhysicalMaterial({ color: 0x07090c, roughness: 0.04, metalness: 0.5, clearcoat: 1, envMap: U.envTex(), envMapIntensity: 1.5, side: T.DoubleSide }));
        const outline = (sh, w, h, r) => { // a lens: rounded, a little wider at the top (sporty wayfarer shape)
          const x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2, b = 0.004;
          sh.moveTo(x0 + r, y1); sh.lineTo(x1 - r, y1); sh.quadraticCurveTo(x1, y1, x1, y1 - r); sh.lineTo(x1 - b, y0 + r); sh.quadraticCurveTo(x1 - b, y0, x1 - b - r, y0);
          sh.lineTo(x0 + b + r, y0); sh.quadraticCurveTo(x0 + b, y0, x0 + b, y0 + r); sh.lineTo(x0, y1 - r); sh.quadraticCurveTo(x0, y1, x0 + r, y1); return sh;
        };
        for (const s of [-1, 1]) {
          const lens = new T.Mesh(new T.ShapeGeometry(outline(new T.Shape(), 0.056, 0.042, 0.012), 6), lm); lens.position.set(s * 0.034, 0, 0.002); lens.rotation.y = s * 0.12; sh.add(lens);
          const fr = outline(new T.Shape(), 0.062, 0.048, 0.014); fr.holes.push(outline(new T.Path(), 0.054, 0.04, 0.011));
          const frame = new T.Mesh(new T.ExtrudeGeometry(fr, { depth: 0.005, bevelEnabled: false, curveSegments: 6 }), fm); frame.position.set(s * 0.034, 0, 0.0); frame.rotation.y = s * 0.12; sh.add(frame);
          const arm = new T.Mesh(new T.BoxGeometry(0.004, 0.007, 0.115), fm); arm.position.set(s * 0.071, 0.012, -0.055); arm.rotation.y = s * 0.05; sh.add(arm);
        }
        const br = new T.Mesh(new T.BoxGeometry(0.014, 0.005, 0.005), fm); br.position.set(0, 0.014, 0.004); sh.add(br);
        rig._anchor('Head', 0, 0.132, 0.116).add(sh); rig.shades = sh; own.push(fm, lm);
      }
      if (rig.shades) rig.shades.visible = !!on;
      return rig;
    };
    // ---- the phone: right hand; at the left ear in the 'phone' pose
    rig.phone = null; rig.phoneScreen = null;
    let holder = null;
    const PM = { R: new T.Matrix4().compose(new T.Vector3(0.022, -0.33, 0.012), new T.Quaternion().setFromEuler(new T.Euler(0, Math.PI / 2, 0.12)), new T.Vector3(1, 1, 1)),
    };
    rig.setPhone = (on) => {
      if (on && !rig.phone) {
        const ph = new T.Group(); ph.name = 'phone';
        const bm = U.track(new T.MeshPhysicalMaterial({ color: 0x1a1c20, roughness: 0.3, metalness: 0.6, clearcoat: 1, envMap: U.envTex() }));
        const scm = U.track(new T.MeshBasicMaterial({ map: phoneTex(), color: new T.Color(1.25, 1.25, 1.25) }));
        const body = new T.Mesh(new T.BoxGeometry(0.072, 0.15, 0.008), bm); ph.add(body);
        const sc = new T.Mesh(new T.PlaneGeometry(0.066, 0.142), scm); sc.position.z = 0.0042; ph.add(sc);
        holder = new T.Group(); holder.matrixAutoUpdate = false; holder.add(ph); rig.root.add(holder);
        rig.phone = ph; rig.phoneScreen = scm; own.push(bm, scm, scm.map);
        (rig._post || (rig._post = [])).push(place);
      }
      if (rig.phone) { rig.phone.visible = !!on; place(); }
      return rig;
    };
    // in the right hand (screen out of the palm); the left hand holds it to the ear in the 'phone' pose
    let earA = null;
    function place() {
      if (!rig.phone || !rig.phone.visible) return;
      const ph = rig.phone;
      if (rig.pose === 'phone') { // against the left ear, the bottom toward the mouth, the screen to the cheek
        if (!earA) earA = rig._anchor('Head', 0.083, 0.075, 0.03);
        if (ph.parent !== earA) { earA.add(ph); ph.position.set(0, -0.012, 0.012); ph.rotation.set(-0.93, -Math.PI / 2, 0); }
        return;
      }
      if (ph.parent !== holder) { holder.add(ph); ph.position.set(0, 0, 0); ph.rotation.set(0, 0, 0); }
      rig._fore(false, holder.matrix).multiply(PM.R); holder.matrixWorldNeedsUpdate = true;
    }
    rig._extras = { dispose() { own.forEach((m) => { HHD.live.delete(m); m.dispose(); }); } };
    if (opts.outfit === 'robe') rig.setOutfit('robe');
    if (opts.wet) rig.setWet(opts.wet);
    if (opts.shades) rig.setShades(true);
    if (opts.phone) rig.setPhone(true);
  };
})();
