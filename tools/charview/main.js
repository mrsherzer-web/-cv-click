// Fast character viewer for art iteration: only the cast on a neutral ground, no world.
// Build + shoot with tools/charview/shoot.cjs (see its header). window.V drives everything:
// V.grid(views, cols) renders several camera views into one canvas so a single screenshot is a
// contact sheet.
import * as THREE from 'three';
import { Character } from '../../src/entities/Character.js';
import { CAST, ORDER, loadCast, drawFace } from '../../src/game/Cast.js';

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight, false);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8a94a3);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x6f7468, roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const hemi = new THREE.HemisphereLight(0xcfd8ea, 0x4a4438, 1.1);
const sun = new THREE.DirectionalLight(0xfff0dc, 2.6);
sun.position.set(2.5, 4.5, 5);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 0.5, far: 30 });
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.01;
const torch = new THREE.SpotLight(0xfff1dc, 0, 30, 0.5, 0.6, 1.35);
scene.add(hemi, sun, torch, torch.target);

const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 100);
const params = new URLSearchParams(location.search);
const quality = params.get('q') || 'medium';
// ?faces=drawn shows the cast as it looks when the private photos are missing
const drawnFaces = params.get('faces') === 'drawn';
const fakeWorld = { qualityName: quality, groundAt: () => 0, colliders: { resolve: (x, z) => ({ x, z }) } };

const V = (window.V = { chars: {}, ready: false, THREE, scene, renderer, camera, sun, hemi });

V.light = (mode) => {
  if (mode === 'night') {
    scene.background.set(0x05070b);
    hemi.intensity = 0.06;
    sun.intensity = 0.12;
    sun.color.set(0x9db4ff);
    torch.intensity = 130;
  } else if (mode === 'dusk') {
    // Dim and even, no torch: shows what glows by itself.
    scene.background.set(0x0b0e16);
    hemi.intensity = 0.16;
    sun.intensity = 0.2;
    sun.color.set(0x9db4ff);
    sun.position.set(2.5, 4.5, 5);
    torch.intensity = 0;
  } else if (mode === 'side') {
    scene.background.set(0x8a94a3);
    hemi.intensity = 0.7;
    sun.intensity = 3;
    sun.color.set(0xfff0dc);
    sun.position.set(6, 3, 2);
    torch.intensity = 0;
  } else {
    scene.background.set(0x8a94a3);
    hemi.intensity = 1.1;
    sun.intensity = 2.6;
    sun.color.set(0xfff0dc);
    sun.position.set(2.5, 4.5, 5);
    torch.intensity = 0;
  }
};

// Poses everybody and lets the damped joints settle. `poses` is one pose for all, a list in
// ORDER, or a map { id: pose } (missing ids stand idle).
V.pose = (poses, steps = 60) => {
  ORDER.forEach((id, i) => {
    const c = V.chars[id];
    c.stop();
    c.setPose((typeof poses === 'string' ? poses : Array.isArray(poses) ? poses[i] : poses && poses[id]) || 'idle');
    c.speed = 0;
  });
  for (let k = 0; k < steps; k++) for (const c of Object.values(V.chars)) c.update(1 / 30, fakeWorld);
};
// `spread` offsets the gait phase from one character to the next, so that one sheet shows
// several moments of the cycle.
V.walk = (speed = 1.4, steps = 40, spread = 0) => {
  ORDER.forEach((id, i) => {
    const c = V.chars[id];
    c.stop();
    c.walkPath([[c.root.position.x, c.root.position.z + 100]], speed);
    c.path.noCollide = true;
    c.phase = i * spread;
  });
  for (let k = 0; k < steps; k++) for (const c of Object.values(V.chars)) c.update(1 / 30, fakeWorld);
};
// Lines everybody up along X, `spacing` metres apart and each `stagger` metres behind the
// previous one (V.reset(3, 3) keeps the neighbours out of the frame in side views).
V.reset = (spacing = 1, stagger = 0) => {
  ORDER.forEach((id, i) => {
    const c = V.chars[id];
    c.stop();
    c.setPosition((i - 2) * spacing, 0, (2 - i) * stagger);
    c.face(0, true);
    c.lookAt(null);
  });
};
// Memory-figure look on / off for everybody.
V.echo = (on) => {
  for (const c of Object.values(V.chars)) c.setEcho(on);
};

// views: [{ from: [x,y,z], to: [x,y,z], fov }] or helpers below; rendered into a cols-wide grid.
V.grid = (views, cols = views.length) => {
  const W = canvas.width;
  const H = canvas.height;
  const rows = Math.ceil(views.length / cols);
  const cw = Math.floor(W / cols);
  const ch = Math.floor(H / rows);
  renderer.setScissorTest(true);
  views.forEach((v, k) => {
    const x = (k % cols) * cw;
    const y = H - (Math.floor(k / cols) + 1) * ch;
    renderer.setViewport(x, y, cw, ch);
    renderer.setScissor(x, y, cw, ch);
    camera.fov = v.fov || 36;
    camera.aspect = cw / ch;
    camera.updateProjectionMatrix();
    camera.position.set(...v.from);
    camera.lookAt(...v.to);
    camera.updateMatrixWorld();
    torch.position.copy(camera.position);
    torch.target.position.set(...v.to);
    torch.target.updateMatrixWorld();
    renderer.render(scene, camera);
  });
  renderer.setScissorTest(false);
  const info = renderer.info.render;
  return { calls: info.calls, tris: info.triangles };
};
// View helpers: head close-up (the dialogue framing) and full / partial body, `a` = angle around
// the character (0 = from the front).
V.head = (id, a = 0, dist = 1.3, fov = 36) => {
  const h = V.chars[id].headWorld();
  return { from: [h.x + Math.sin(a) * dist, h.y + 0.03, h.z + Math.cos(a) * dist], to: [h.x, h.y - 0.02, h.z], fov };
};
V.body = (id, a = 0, dist = 4.2, fov = 30, ty = 0.92) => {
  const p = V.chars[id].root.position;
  return { from: [p.x + Math.sin(a) * dist, p.y + 1.1, p.z + Math.cos(a) * dist], to: [p.x, p.y + ty, p.z], fov };
};
V.stats = () => {
  const out = {};
  for (const [id, c] of Object.entries(V.chars)) {
    let tris = 0;
    let meshes = 0;
    c.root.traverse((o) => {
      if (o.isMesh && o.visible) {
        meshes += Array.isArray(o.material) ? o.material.length : 1;
        const g = o.geometry;
        tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
      }
    });
    out[id] = { tris, meshes };
  }
  return out;
};

(async () => {
  const cast = await loadCast();
  const t0 = performance.now();
  ORDER.forEach((id) => {
    const faceTex = drawnFaces ? drawFace(CAST[id]).tex : cast.faces[id];
    const c = new Character(CAST[id], faceTex, { world: fakeWorld, noPhone: id === 'yiftach' });
    scene.add(c.root);
    V.chars[id] = c;
  });
  V.buildMs = performance.now() - t0;
  V.reset();
  V.pose('idle');
  V.light('day');
  V.ready = true;
})().catch((e) => {
  console.error(e);
  V.error = String((e && e.stack) || e);
});
