import * as THREE from 'three';
const tmp = new THREE.Vector3();
const fwd = new THREE.Vector3();
export class Interactables {
  constructor(e) {
    this.game = e;
    this.items = new Map();
    this.current = null;
  }
  add(e) {
    let t = {
      radius: 2.3,
      era: 'any',
      enabled: () => true,
      key: 'E',
      ...e,
    };
    this.items.set(t.id, t);
    return t;
  }
  remove(e) {
    let t = this.items.get(e);
    if (t?.mesh) {
      t.mesh.parent?.remove(t.mesh);
    }
    this.items.delete(e);
    if (this.current === t) {
      this.current = null;
    }
  }
  has(e) {
    return this.items.has(e);
  }
  posOf(e) {
    if (typeof e.pos == 'function') {
      return e.pos();
    } else {
      return e.pos;
    }
  }
  update() {
    let e = this.game;
    let t = e.camera;
    t.getWorldDirection(fwd);
    let n = t.position;
    let r = e.world.era === 'present' ? 'present' : e.world.era === 'past' ? 'past' : 'prologue';
    let i = null;
    let a = Infinity;
    if (!e.player.locked && e.player.mode !== 'vehicle') {
      for (let e of this.items.values()) {
        if ((e.era !== 'any' && e.era !== r && (e.era !== 'notPresent' || r === 'present')) || !e.enabled()) {
          continue;
        }
        let t = this.posOf(e);
        if (!t) {
          continue;
        }
        tmp.copy(t).sub(n);
        let o = tmp.length();
        if (o > e.radius) {
          continue;
        }
        tmp.divideScalar(o || 1);
        let s = tmp.dot(fwd);
        if (o > 1.1 && s < 0.72) {
          continue;
        }
        let c = o * (2 - s);
        if (c < a) {
          a = c;
          i = e;
        }
      }
    }
    this.current = i;
    if (i) {
      let t = typeof i.prompt == 'function' ? i.prompt() : i.prompt;
      e.ui.prompt(t, i.key);
    } else {
      e.ui.prompt(null);
    }
    let o = performance.now() / 1000;
    for (let e of this.items.values()) {
      if (e.mesh && e.spin) {
        e.mesh.rotation.y = o * e.spin;
        if (e.bob) {
          e.mesh.position.y = e.baseY + Math.sin(o * 2 + e.mesh.position.x) * e.bob;
        }
      }
      if (e.mesh) {
        let t = e.era === 'any' || e.era === r || (e.era === 'notPresent' && r !== 'present');
        e.mesh.visible = t && !!e.enabled();
      }
    }
  }
  use() {
    let e = this.current;
    if (e) {
      if (e.once) {
        this.remove(e.id);
      }
      e.onUse?.(e);
      return true;
    } else {
      return false;
    }
  }
}
export function emberMesh() {
  let e = new THREE.Group();
  let t = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.11, 1),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(5, 1.6, 0.35),
    }),
  );
  e.add(t);
  let n = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.19, 1),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.6, 0.35, 0.05),
      transparent: true,
      opacity: 0.35,
      blending: 2,
      depthWrite: false,
    }),
  );
  e.add(n);
  let r = new THREE.PointLight(16738842, 6, 9, 1.8);
  e.add(r);
  e.userData.light = r;
  return e;
}
export function oilMesh() {
  let e = new THREE.Group();
  let t = new THREE.MeshStandardMaterial({
    color: 4151834,
    roughness: 0.2,
    metalness: 0.1,
    transparent: true,
    opacity: 0.85,
    emissive: 1714694,
    emissiveIntensity: 0.6,
  });
  let n = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 10), t);
  n.position.y = 0.1;
  e.add(n);
  let r = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.04, 0.07, 8), t);
  r.position.y = 0.235;
  e.add(r);
  let i = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.025, 8),
    new THREE.MeshStandardMaterial({
      color: 13214247,
      metalness: 0.7,
      roughness: 0.3,
    }),
  );
  i.position.y = 0.28;
  e.add(i);
  let a = new THREE.Mesh(
    new THREE.CylinderGeometry(0.051, 0.051, 0.07, 10, 1, true),
    new THREE.MeshStandardMaterial({
      color: 15919826,
      roughness: 0.8,
    }),
  );
  a.position.y = 0.09;
  e.add(a);
  let o = new THREE.PointLight(13172602, 0.8, 3, 2);
  o.position.y = 0.2;
  e.add(o);
  return e;
}
export function batteryMesh() {
  let e = new THREE.Group();
  let t = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.025, 0.14),
    new THREE.MeshStandardMaterial({
      color: 15921906,
      roughness: 0.4,
    }),
  );
  t.position.y = 0.02;
  e.add(t);
  let n = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.005, 0.005),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.2, 2.5, 3),
    }),
  );
  n.position.set(0, 0.034, 0.05);
  e.add(n);
  let r = new THREE.PointLight(6737151, 0.6, 2.5, 2);
  r.position.y = 0.1;
  e.add(r);
  return e;
}
export function noteMesh() {
  let e = new THREE.Group();
  let t = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2, 0.26),
    new THREE.MeshStandardMaterial({
      color: 15327172,
      roughness: 0.9,
      side: 2,
      emissive: 2761750,
      emissiveIntensity: 0.6,
    }),
  );
  t.rotation.x = -Math.PI / 2;
  t.rotation.z = 0.3;
  t.position.y = 0.01;
  e.add(t);
  for (let t = 0; t < 5; t++) {
    let n = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 0.006),
      new THREE.MeshBasicMaterial({
        color: 3813414,
      }),
    );
    n.rotation.x = -Math.PI / 2;
    n.rotation.z = 0.3;
    n.position.set(Math.sin(0.3) * (t - 2) * 0.035, 0.012, Math.cos(0.3) * (t - 2) * 0.035);
    e.add(n);
  }
  return e;
}
