// Fast character viewer for art iteration: only the cast on a neutral ground, no world.
// Build + shoot with tools/charview/shoot.cjs (see its header). window.V drives everything:
// V.grid(views, cols) renders several camera views into one canvas so a single screenshot is a
// contact sheet.
import * as THREE from 'three';
import { Character } from '../../src/entities/Character.js';
import { CAST, ORDER, loadCast } from '../../src/game/Cast.js';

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
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 4, bottom: -1, near: 0.5, far: 20 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.01;
const torch = new THREE.SpotLight(0xfff1dc, 0, 30, 0.5, 0.6, 1.35);
scene.add(hemi, sun, torch, torch.target);

const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 100);
const quality = new URLSearchParams(location.search).get('q') || 'medium';
const fakeWorld = { qualityName: quality, groundAt: () => 0, colliders: { resolve: (x, z) => ({ x, z }) } };

const V = (window.V = { chars: {}, ready: false, THREE, scene, renderer, camera, sun, hemi });

V.light = (mode) => {
  if (mode === 'night') {
    scene.background.set(0x05070b);
    hemi.intensity = 0.06;
    sun.intensity = 0.12;
    sun.color.set(0x9db4ff);
    torch.intensity = 130;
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

// Poses everybody and lets the damped joints settle.
V.pose = (poses, steps = 60) => {
  ORDER.forEach((id, i) => {
    const c = V.chars[id];
    c.stop();
    c.setPose(Array.isArray(poses) ? poses[i] : poses || 'idle');
    c.speed = 0;
  });
  for (let k = 0; k < steps; k++) for (const c of Object.values(V.chars)) c.update(1 / 30, fakeWorld);
};
V.walk = (speed = 1.4, steps = 40) => {
  for (const c of Object.values(V.chars)) {
    c.stop();
    c.walkPath([[c.root.position.x, c.root.position.z + 100]], speed);
    c.path.noCollide = true;
  }
  for (let k = 0; k < steps; k++) for (const c of Object.values(V.chars)) c.update(1 / 30, fakeWorld);
};
V.reset = () => {
  ORDER.forEach((id, i) => {
    const c = V.chars[id];
    c.stop();
    c.setPosition(-2 + i, 0, 0);
    c.face(0, true);
    c.lookAt(null);
  });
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
    const c = new Character(CAST[id], cast.faces[id], { world: fakeWorld, noPhone: id === 'yiftach' });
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
