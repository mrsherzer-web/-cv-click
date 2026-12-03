import * as THREE from 'three';

const tmp = new THREE.Vector3();

const fwd = new THREE.Vector3();

export class Interactables {
  constructor(e) {
    this.game = e, this.items = new Map(), this.current = null;
  }
  add(e) {
    let t = {
      radius: 2.3,
      era: "any",
      enabled: () => !0,
      key: "E",
      ...e
    };
    return this.items.set(t.id, t), t;
  }
  remove(e) {
    let t = this.items.get(e);
    t?.mesh && t.mesh.parent?.remove(t.mesh), this.items.delete(e), this.current === t && (this.current = null);
  }
  has(e) {
    return this.items.has(e);
  }
  posOf(e) {
    return typeof e.pos == "function" ? e.pos() : e.pos;
  }
  update() {
    let e = this.game,
      t = e.camera;
    t.getWorldDirection(fwd);
    let n = t.position,
      r = e.world.era === "present" ? "present" : e.world.era === "past" ? "past" : "prologue",
      i = null,
      a = 1 / 0;
    if (!e.player.locked && e.player.mode !== "vehicle") for (let e of this.items.values()) {
      if (e.era !== "any" && e.era !== r && (e.era !== "notPresent" || r === "present") || !e.enabled()) continue;
      let t = this.posOf(e);
      if (!t) continue;
      tmp.copy(t).sub(n);
      let o = tmp.length();
      if (o > e.radius) continue;
      tmp.divideScalar(o || 1);
      let s = tmp.dot(fwd);
      if (o > 1.1 && s < .72) continue;
      let c = o * (2 - s);
      c < a && (a = c, i = e);
    }
    if (this.current = i, i) {
      let t = typeof i.prompt == "function" ? i.prompt() : i.prompt;
      e.ui.prompt(t, i.key);
    } else e.ui.prompt(null);
    let o = performance.now() / 1e3;
    for (let e of this.items.values()) if (e.mesh && e.spin && (e.mesh.rotation.y = o * e.spin, e.bob && (e.mesh.position.y = e.baseY + Math.sin(o * 2 + e.mesh.position.x) * e.bob)), e.mesh) {
      let t = e.era === "any" || e.era === r || e.era === "notPresent" && r !== "present";
      e.mesh.visible = t && !!e.enabled();
    }
  }
  use() {
    let e = this.current;
    return e ? (e.once && this.remove(e.id), e.onUse?.(e), !0) : !1;
  }
}

export function emberMesh() {
  let e = new THREE.Group(),
    t = new THREE.Mesh(new THREE.IcosahedronGeometry(.11, 1), new THREE.MeshBasicMaterial({
      color: new THREE.Color(5, 1.6, .35)
    }));
  e.add(t);
  let n = new THREE.Mesh(new THREE.IcosahedronGeometry(.19, 1), new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.6, .35, .05),
    transparent: !0,
    opacity: .35,
    blending: 2,
    depthWrite: !1
  }));
  e.add(n);
  let r = new THREE.PointLight(0xff6a1a, 6, 9, 1.8);
  return e.add(r), e.userData.light = r, e;
}

export function oilMesh() {
  let e = new THREE.Group(),
    t = new THREE.MeshStandardMaterial({
      color: 0x3f5a1a,
      roughness: .2,
      metalness: .1,
      transparent: !0,
      opacity: .85,
      emissive: 0x1a2a06,
      emissiveIntensity: .6
    }),
    n = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .2, 10), t);
  n.position.y = .1, e.add(n);
  let r = new THREE.Mesh(new THREE.CylinderGeometry(.018, .04, .07, 8), t);
  r.position.y = .235, e.add(r);
  let i = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .025, 8), new THREE.MeshStandardMaterial({
    color: 0xc9a227,
    metalness: .7,
    roughness: .3
  }));
  i.position.y = .28, e.add(i);
  let a = new THREE.Mesh(new THREE.CylinderGeometry(.051, .051, .07, 10, 1, !0), new THREE.MeshStandardMaterial({
    color: 0xf2ead2,
    roughness: .8
  }));
  a.position.y = .09, e.add(a);
  let o = new THREE.PointLight(0xc8ff7a, .8, 3, 2);
  return o.position.y = .2, e.add(o), e;
}

export function batteryMesh() {
  let e = new THREE.Group(),
    t = new THREE.Mesh(new THREE.BoxGeometry(.07, .025, .14), new THREE.MeshStandardMaterial({
      color: 0xf2f2f2,
      roughness: .4
    }));
  t.position.y = .02, e.add(t);
  let n = new THREE.Mesh(new THREE.BoxGeometry(.03, .005, .005), new THREE.MeshBasicMaterial({
    color: new THREE.Color(.2, 2.5, 3)
  }));
  n.position.set(0, .034, .05), e.add(n);
  let r = new THREE.PointLight(0x66ccff, .6, 2.5, 2);
  return r.position.y = .1, e.add(r), e;
}

export function noteMesh() {
  let e = new THREE.Group(),
    t = new THREE.Mesh(new THREE.PlaneGeometry(.2, .26), new THREE.MeshStandardMaterial({
      color: 0xe9dfc4,
      roughness: .9,
      side: 2,
      emissive: 0x2a2416,
      emissiveIntensity: .6
    }));
  t.rotation.x = -Math.PI / 2, t.rotation.z = .3, t.position.y = .01, e.add(t);
  for (let t = 0; t < 5; t++) {
    let n = new THREE.Mesh(new THREE.PlaneGeometry(.14, .006), new THREE.MeshBasicMaterial({
      color: 0x3a3026
    }));
    n.rotation.x = -Math.PI / 2, n.rotation.z = .3, n.position.set(Math.sin(.3) * (t - 2) * .035, .012, Math.cos(.3) * (t - 2) * .035), e.add(n);
  }
  return e;
}
