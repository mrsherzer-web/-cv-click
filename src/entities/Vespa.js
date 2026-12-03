import * as THREE from 'three';
import { clamp, damp } from '../core/utils.js';
function plateTexture() {
  let e = document.createElement('canvas');
  e.width = 256;
  e.height = 256;
  let t = e.getContext('2d');
  t.fillStyle = '#a7aca9';
  t.fillRect(0, 0, 256, 256);
  for (let e = 0; e < 220; e++) {
    let e = Math.random() * 256;
    let n = Math.random() * 256;
    let r = 2 + Math.random() * 14;
    t.fillStyle = `rgba(${120 + Math.random() * 40},${60 + Math.random() * 30},30,${0.15 + Math.random() * 0.4})`;
    t.beginPath();
    t.ellipse(e, n, r, r * (0.4 + Math.random()), Math.random() * 3, 0, Math.PI * 2);
    t.fill();
  }
  for (let e = 0; e < 60; e++) {
    t.strokeStyle = `rgba(60,40,30,${Math.random() * 0.3})`;
    t.beginPath();
    t.moveTo(Math.random() * 256, Math.random() * 256);
    t.lineTo(Math.random() * 256, Math.random() * 256);
    t.stroke();
  }
  let n = new THREE.CanvasTexture(e);
  n.colorSpace = THREE.SRGBColorSpace;
  return n;
}
export class Vespa {
  constructor(e, t) {
    this.game = e;
    this.world = e.world;
    this.root = new THREE.Group();
    this.root.name = 'vespa';
    this.body = new THREE.Group();
    this.root.add(this.body);
    this.yaw = t.rot ?? 0;
    this.speed = 0;
    this.steer = 0;
    this.lean = 0;
    this.riding = false;
    this.noise = 0;
    this.engineOn = false;
    this.build();
    let n = this.world.groundAt(t.x, t.z, 50, 0.4);
    this.root.position.set(t.x, n, t.z);
    this.root.rotation.y = this.yaw;
    e.scene.add(this.root);
    this.collider = this.world.colliders.box(t.x, t.z, 0.4, 0.95, this.yaw, n - 1, n + 1.1, {
      tag: 'vespa',
    });
    this.headlight = new THREE.SpotLight(16773328, 0, 40, 0.45, 0.6, 1.4);
    this.headlight.position.set(0, 1.05, 0.75);
    this.headlight.target.position.set(0, 0.2, 10);
    this.body.add(this.headlight, this.headlight.target);
    this.camPos = new THREE.Vector3();
  }
  build() {
    let e = new THREE.MeshStandardMaterial({
      map: plateTexture(),
      roughness: 0.55,
      metalness: 0.35,
    });
    let t = new THREE.MeshStandardMaterial({
      color: 1710618,
      roughness: 0.8,
    });
    let n = new THREE.MeshStandardMaterial({
      color: 13620182,
      roughness: 0.25,
      metalness: 0.9,
    });
    let r = this.body;
    let i = (e, t, n, i, a = 0, o = 0, s = 0) => {
      e.position.set(t, n, i);
      e.rotation.set(a, o, s);
      e.castShadow = true;
      r.add(e);
      return e;
    };
    let a = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 12), e);
    a.scale.set(0.78, 0.62, 1.25);
    i(a, 0, 0.5, -0.38);
    i(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.62), t), 0, 0.26, 0.2);
    let o = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.85, 14, 1, true, -Math.PI / 2, Math.PI), e);
    o.material = e.clone();
    o.material.side = 2;
    i(o, 0, 0.66, 0.42, -0.18, Math.PI, 0);
    i(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.75, 8), e), 0, 0.72, 0.55, -0.22);
    i(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.18), e), 0, 1.08, 0.48);
    i(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 14), n), 0, 1.08, 0.58, Math.PI / 2);
    this.lampGlass = i(
      new THREE.Mesh(
        new THREE.CircleGeometry(0.06, 14),
        new THREE.MeshBasicMaterial({
          color: 3355443,
        }),
      ),
      0,
      1.08,
      0.612,
    );
    for (let e of [-1, 1]) {
      i(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 6), t), e * 0.25, 1.08, 0.48, 0, 0, Math.PI / 2);
    }
    for (let e of [-1, 1]) {
      i(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 4), n), e * 0.2, 1.2, 0.47, 0, 0, e * 0.3);
      i(new THREE.Mesh(new THREE.CircleGeometry(0.045, 10), n), e * 0.24, 1.3, 0.46);
    }
    let s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), e);
    s.scale.set(0.6, 0.6, 1);
    i(s, 0, 0.3, 0.68);
    this.wheels = [];
    for (let e of [0.68, -0.52]) {
      let r = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.065, 8, 16), t);
      i(r, 0, 0.21, e, 0, Math.PI / 2, 0);
      i(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 10), n), 0, 0.21, e, 0, 0, Math.PI / 2);
      this.wheels.push(r);
    }
    let c = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.15, 0.45, 4, 10),
      new THREE.MeshStandardMaterial({
        color: 2826523,
        roughness: 0.75,
      }),
    );
    i(c, 0, 0.86, -0.32, Math.PI / 2, 0, 0);
    c.scale.set(1, 1, 0.45);
    i(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.05, 0.03),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(0.8, 0.02, 0.02),
        }),
      ),
      0,
      0.72,
      -0.9,
    );
    i(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.1, 0.01),
        new THREE.MeshStandardMaterial({
          color: 15909912,
          roughness: 0.6,
        }),
      ),
      0,
      0.6,
      -0.92,
    );
    let l = document.createElement('canvas');
    l.width = 256;
    l.height = 64;
    let u = l.getContext('2d');
    u.font = 'italic 700 46px Georgia, serif';
    u.fillStyle = '#2a2a2a';
    u.textAlign = 'center';
    u.fillText('vespa', 128, 46);
    let d = new THREE.CanvasTexture(l);
    d.colorSpace = THREE.SRGBColorSpace;
    i(
      new THREE.Mesh(
        new THREE.PlaneGeometry(0.2, 0.05),
        new THREE.MeshStandardMaterial({
          map: d,
          transparent: true,
          depthWrite: false,
        }),
      ),
      0,
      0.82,
      0.71,
      -0.18,
      0,
      0,
    );
    this.seatPos = new THREE.Vector3(0, 0.62, -0.28);
  }
  get pos() {
    return this.root.position;
  }
  canMount(e) {
    return Math.hypot(e.x - this.pos.x, e.z - this.pos.z) < 2.2;
  }
  mount() {
    let e = this.game;
    let t = e.player;
    this.riding = true;
    this.collider.enabled = false;
    t.mode = 'vehicle';
    t.flashlightOn = false;
    t.model.root.visible = true;
    this.engine ||= e.audio.engine();
    this.engineOn = true;
    this.headlight.intensity = 60;
    this.lampGlass.material.color.setRGB(3, 2.8, 2.4);
    e.audio.burst(0.3, {
      freq: 300,
      q: 0.5,
      vol: 0.3,
    });
    this.camPos.copy(e.camera.position);
  }
  dismount() {
    let e = this.game.player;
    this.riding = false;
    this.speed = 0;
    let t = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).multiplyScalar(-0.9);
    let n = this.pos.x + t.x;
    let r = this.pos.z + t.z;
    e.setPosition(n, this.world.groundAt(n, r, this.pos.y + 1, 0.3), r, this.yaw + Math.PI, 0);
    e.mode = 'walk';
    this.collider.x = this.pos.x;
    this.collider.z = this.pos.z;
    this.collider.rot = this.yaw;
    this.collider.cos = Math.cos(this.yaw);
    this.collider.sin = Math.sin(this.yaw);
    this.collider.enabled = true;
    this.engineOn = false;
    this.headlight.intensity = 0;
    this.lampGlass.material.color.setRGB(0.2, 0.2, 0.2);
    this.world.colliders.list = this.world.colliders.list.filter((e) => e !== this.collider);
    for (let e of this.world.colliders.cells.values()) {
      let t = e.indexOf(this.collider);
      if (t >= 0) {
        e.splice(t, 1);
      }
    }
    this.collider = this.world.colliders.box(this.pos.x, this.pos.z, 0.4, 0.95, this.yaw, this.pos.y - 1, this.pos.y + 1.1, {
      tag: 'vespa',
    });
  }
  update(e) {
    let t = this.game;
    if (this.engine) {
      let e = this.engineOn ? clamp(0.25 + Math.abs(this.speed) / 14, 0, 1.2) : 0;
      this.engine.set(e, this.engineOn ? 0.22 : 0);
      t.audio.setPannerPos(this.engine.pan, this.pos.x, this.pos.y + 0.5, this.pos.z);
    }
    this.noise = this.engineOn ? 45 + Math.abs(this.speed) * 3 : 0;
    if (!this.riding) {
      this.root.visible = t.world.era !== 'past' || true;
      return;
    }
    let n = t.input;
    let r = !t.player.locked && t.state === 'play';
    let i = r
      ? n.move()
      : {
          x: 0,
          y: 0,
        };
    let a = i.y > 0 ? 4.2 : i.y < 0 ? (this.speed > 0.5 ? -9 : -2) : Math.sign(this.speed) * -0.8;
    this.speed = clamp(this.speed + a * e, -3, 14.5);
    if (Math.abs(this.speed) < 0.05 && i.y === 0) {
      this.speed = 0;
    }
    if (r && n.down('brake')) {
      this.speed = damp(this.speed, 0, 3, e);
    }
    let o = -i.x * clamp(1.1 - Math.abs(this.speed) / 20, 0.35, 1);
    this.steer = damp(this.steer, o, 6, e);
    this.yaw += this.steer * e * clamp(Math.abs(this.speed) / 3, 0, 1.6) * Math.sign(this.speed || 1);
    this.lean = damp(this.lean, -this.steer * clamp(this.speed / 10, 0, 1) * 0.45, 5, e);
    let s = Math.sin(this.yaw);
    let c = Math.cos(this.yaw);
    let l = this.pos.x + s * this.speed * e;
    let u = this.pos.z + c * this.speed * e;
    let d = this.world.colliders.resolve(l + s * 0.7, u + c * 0.7, 0.35, this.pos.y + 0.45, this.pos.y + 1.4, 1);
    let f = Math.hypot(d.x - (l + s * 0.7), d.z - (u + c * 0.7)) > 0.01;
    let p = this.world.colliders.resolve(l - s * 0.6, u - c * 0.6, 0.35, this.pos.y + 0.45, this.pos.y + 1.4, 1);
    if (f && Math.abs(this.speed) > 2.5) {
      t.audio.burst(0.25, {
        freq: 500,
        q: 0.6,
        vol: Math.min(0.6, Math.abs(this.speed) * 0.05),
      });
      t.audio.tone(90, 0.3, {
        vol: 0.3,
      });
      t.shake?.(Math.min(1, Math.abs(this.speed) / 10));
      t.vibrate?.([60]);
      this.speed *= -0.25;
    }
    l = (d.x - s * 0.7 + p.x + s * 0.6) / 2;
    u = (d.z - c * 0.7 + p.z + c * 0.6) / 2;
    l = clamp(l, -470, 470);
    u = clamp(u, -470, 470);
    let m = this.world.groundAt(l + s * 0.6, u + c * 0.6, this.pos.y + 0.6, 0.2);
    let h = this.world.groundAt(l - s * 0.5, u - c * 0.5, this.pos.y + 0.6, 0.2);
    let g = (m + h) / 2;
    this.pos.set(l, damp(this.pos.y, g, 14, e), u);
    let _ = Math.atan2(m - h, 1.1);
    this.root.rotation.set(0, this.yaw, 0);
    this.body.rotation.set(-_, 0, this.lean);
    for (let t of this.wheels) {
      t.rotation.x += this.speed * e * 5;
    }
    let v = t.player;
    v.pos.set(this.pos.x, this.pos.y, this.pos.z);
    v.yaw = this.yaw + Math.PI;
    let y = v.model;
    y.root.position.copy(this.pos);
    y.root.rotation.set(0, this.yaw, 0);
    y.root.position.addScaledVector(new THREE.Vector3(s, 0, c), -0.25);
    y.root.position.y += 0.18;
    y.setPose('sit');
    y.cur.hipY = 0.68;
    y.speed = 0;
    y.animate(e);
    y.arms[0].sh.rotation.set(-1.05, 0, 0.18);
    y.arms[1].sh.rotation.set(-1.05, 0, -0.18);
    y.arms[0].el.rotation.set(-0.5, 0, 0);
    y.arms[1].el.rotation.set(-0.5, 0, 0);
    y.legs[0].th.rotation.set(-1.25, 0, 0.12);
    y.legs[1].th.rotation.set(-1.25, 0, -0.12);
    y.legs[0].kn.rotation.set(1.35, 0, 0);
    y.legs[1].kn.rotation.set(1.35, 0, 0);
    y.root.rotation.z = this.lean;
    let b = t.camera;
    let x = 3.6 + Math.abs(this.speed) * 0.08;
    let S = 1.7;
    let C = new THREE.Vector3(this.pos.x - s * x, this.pos.y + S, this.pos.z - c * x);
    let w = this.world.colliders.raycast(this.pos.x, this.pos.z, -s, -c, x, this.pos.y + 1.2);
    if (w < x) {
      C.set(this.pos.x - s * (w - 0.3), this.pos.y + S, this.pos.z - c * (w - 0.3));
    }
    let T = this.world.hm.heightAt(C.x, C.z) + 0.5;
    if (C.y < T) {
      C.y = T;
    }
    this.camPos.lerp(C, 1 - Math.exp(e * -6));
    b.position.copy(this.camPos);
    b.lookAt(this.pos.x + s * 4, this.pos.y + 1, this.pos.z + c * 4);
    b.rotation.z += this.lean * 0.3;
    let E = t.settings.get('fov') + Math.abs(this.speed) * 0.9;
    b.fov = damp(b.fov, E, 4, e);
    b.updateProjectionMatrix();
  }
}
