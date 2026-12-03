import * as THREE from 'three';
import { clamp, damp } from '../core/utils.js';

function plateTexture() {
  let e = document.createElement("canvas");
  e.width = 256, e.height = 256;
  let t = e.getContext("2d");
  t.fillStyle = "#a7aca9", t.fillRect(0, 0, 256, 256);
  for (let e = 0; e < 220; e++) {
    let e = Math.random() * 256,
      n = Math.random() * 256,
      r = 2 + Math.random() * 14;
    t.fillStyle = `rgba(${120 + Math.random() * 40},${60 + Math.random() * 30},30,${.15 + Math.random() * .4})`, t.beginPath(), t.ellipse(e, n, r, r * (.4 + Math.random()), Math.random() * 3, 0, Math.PI * 2), t.fill();
  }
  for (let e = 0; e < 60; e++) t.strokeStyle = `rgba(60,40,30,${Math.random() * .3})`, t.beginPath(), t.moveTo(Math.random() * 256, Math.random() * 256), t.lineTo(Math.random() * 256, Math.random() * 256), t.stroke();
  let n = new THREE.CanvasTexture(e);
  return n.colorSpace = THREE.SRGBColorSpace, n;
}

export class Vespa {
  constructor(e, t) {
    this.game = e, this.world = e.world, this.root = new THREE.Group(), this.root.name = "vespa", this.body = new THREE.Group(), this.root.add(this.body), this.yaw = t.rot ?? 0, this.speed = 0, this.steer = 0, this.lean = 0, this.riding = !1, this.noise = 0, this.engineOn = !1, this.build();
    let n = this.world.groundAt(t.x, t.z, 50, .4);
    this.root.position.set(t.x, n, t.z), this.root.rotation.y = this.yaw, e.scene.add(this.root), this.collider = this.world.colliders.box(t.x, t.z, .4, .95, this.yaw, n - 1, n + 1.1, {
      tag: "vespa"
    }), this.headlight = new THREE.SpotLight(0xfff0d0, 0, 40, .45, .6, 1.4), this.headlight.position.set(0, 1.05, .75), this.headlight.target.position.set(0, .2, 10), this.body.add(this.headlight, this.headlight.target), this.camPos = new THREE.Vector3();
  }
  build() {
    let e = new THREE.MeshStandardMaterial({
        map: plateTexture(),
        roughness: .55,
        metalness: .35
      }),
      t = new THREE.MeshStandardMaterial({
        color: 0x1a1a1a,
        roughness: .8
      }),
      n = new THREE.MeshStandardMaterial({
        color: 0xcfd3d6,
        roughness: .25,
        metalness: .9
      }),
      r = this.body,
      i = (e, t, n, i, a = 0, o = 0, s = 0) => (e.position.set(t, n, i), e.rotation.set(a, o, s), e.castShadow = !0, r.add(e), e),
      a = new THREE.Mesh(new THREE.SphereGeometry(.42, 18, 12), e);
    a.scale.set(.78, .62, 1.25), i(a, 0, .5, -.38), i(new THREE.Mesh(new THREE.BoxGeometry(.4, .06, .62), t), 0, .26, .2);
    let o = new THREE.Mesh(new THREE.CylinderGeometry(.28, .24, .85, 14, 1, !0, -Math.PI / 2, Math.PI), e);
    o.material = e.clone(), o.material.side = 2, i(o, 0, .66, .42, -.18, Math.PI, 0), i(new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, .75, 8), e), 0, .72, .55, -.22), i(new THREE.Mesh(new THREE.BoxGeometry(.34, .14, .18), e), 0, 1.08, .48), i(new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .06, 14), n), 0, 1.08, .58, Math.PI / 2), this.lampGlass = i(new THREE.Mesh(new THREE.CircleGeometry(.06, 14), new THREE.MeshBasicMaterial({
      color: 0x333333
    })), 0, 1.08, .612);
    for (let e of [-1, 1]) i(new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .16, 6), t), e * .25, 1.08, .48, 0, 0, Math.PI / 2);
    for (let e of [-1, 1]) i(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .2, 4), n), e * .2, 1.2, .47, 0, 0, e * .3), i(new THREE.Mesh(new THREE.CircleGeometry(.045, 10), n), e * .24, 1.3, .46);
    let s = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), e);
    s.scale.set(.6, .6, 1), i(s, 0, .3, .68), this.wheels = [];
    for (let e of [.68, -.52]) {
      let r = new THREE.Mesh(new THREE.TorusGeometry(.17, .065, 8, 16), t);
      i(r, 0, .21, e, 0, Math.PI / 2, 0), i(new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .1, 10), n), 0, .21, e, 0, 0, Math.PI / 2), this.wheels.push(r);
    }
    let c = new THREE.Mesh(new THREE.CapsuleGeometry(.15, .45, 4, 10), new THREE.MeshStandardMaterial({
      color: 0x2b211b,
      roughness: .75
    }));
    i(c, 0, .86, -.32, Math.PI / 2, 0, 0), c.scale.set(1, 1, .45), i(new THREE.Mesh(new THREE.BoxGeometry(.1, .05, .03), new THREE.MeshBasicMaterial({
      color: new THREE.Color(.8, .02, .02)
    })), 0, .72, -.9), i(new THREE.Mesh(new THREE.BoxGeometry(.2, .1, .01), new THREE.MeshStandardMaterial({
      color: 0xf2c418,
      roughness: .6
    })), 0, .6, -.92);
    let l = document.createElement("canvas");
    l.width = 256, l.height = 64;
    let u = l.getContext("2d");
    u.font = "italic 700 46px Georgia, serif", u.fillStyle = "#2a2a2a", u.textAlign = "center", u.fillText("vespa", 128, 46);
    let d = new THREE.CanvasTexture(l);
    d.colorSpace = THREE.SRGBColorSpace, i(new THREE.Mesh(new THREE.PlaneGeometry(.2, .05), new THREE.MeshStandardMaterial({
      map: d,
      transparent: !0,
      depthWrite: !1
    })), 0, .82, .71, -.18, 0, 0), this.seatPos = new THREE.Vector3(0, .62, -.28);
  }
  get pos() {
    return this.root.position;
  }
  canMount(e) {
    return Math.hypot(e.x - this.pos.x, e.z - this.pos.z) < 2.2;
  }
  mount() {
    let e = this.game,
      t = e.player;
    this.riding = !0, this.collider.enabled = !1, t.mode = "vehicle", t.flashlightOn = !1, t.model.root.visible = !0, this.engine || (this.engine = e.audio.engine()), this.engineOn = !0, this.headlight.intensity = 60, this.lampGlass.material.color.setRGB(3, 2.8, 2.4), e.audio.burst(.3, {
      freq: 300,
      q: .5,
      vol: .3
    }), this.camPos.copy(e.camera.position);
  }
  dismount() {
    let e = this.game.player;
    this.riding = !1, this.speed = 0;
    let t = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).multiplyScalar(-.9),
      n = this.pos.x + t.x,
      r = this.pos.z + t.z;
    e.setPosition(n, this.world.groundAt(n, r, this.pos.y + 1, .3), r, this.yaw + Math.PI, 0), e.mode = "walk", this.collider.x = this.pos.x, this.collider.z = this.pos.z, this.collider.rot = this.yaw, this.collider.cos = Math.cos(this.yaw), this.collider.sin = Math.sin(this.yaw), this.collider.enabled = !0, this.engineOn = !1, this.headlight.intensity = 0, this.lampGlass.material.color.setRGB(.2, .2, .2), this.world.colliders.list = this.world.colliders.list.filter(e => e !== this.collider);
    for (let e of this.world.colliders.cells.values()) {
      let t = e.indexOf(this.collider);
      t >= 0 && e.splice(t, 1);
    }
    this.collider = this.world.colliders.box(this.pos.x, this.pos.z, .4, .95, this.yaw, this.pos.y - 1, this.pos.y + 1.1, {
      tag: "vespa"
    });
  }
  update(e) {
    let t = this.game;
    if (this.engine) {
      let e = this.engineOn ? clamp(.25 + Math.abs(this.speed) / 14, 0, 1.2) : 0;
      this.engine.set(e, this.engineOn ? .22 : 0), t.audio.setPannerPos(this.engine.pan, this.pos.x, this.pos.y + .5, this.pos.z);
    }
    if (this.noise = this.engineOn ? 45 + Math.abs(this.speed) * 3 : 0, !this.riding) {
      this.root.visible = t.world.era !== "past" || !0;
      return;
    }
    let n = t.input,
      r = !t.player.locked && t.state === "play",
      i = r ? n.move() : {
        x: 0,
        y: 0
      },
      a = i.y > 0 ? 4.2 : i.y < 0 ? this.speed > .5 ? -9 : -2 : -.8 * Math.sign(this.speed);
    this.speed = clamp(this.speed + a * e, -3, 14.5), Math.abs(this.speed) < .05 && i.y === 0 && (this.speed = 0), r && n.down("brake") && (this.speed = damp(this.speed, 0, 3, e));
    let o = -i.x * clamp(1.1 - Math.abs(this.speed) / 20, .35, 1);
    this.steer = damp(this.steer, o, 6, e), this.yaw += this.steer * e * clamp(Math.abs(this.speed) / 3, 0, 1.6) * Math.sign(this.speed || 1), this.lean = damp(this.lean, -this.steer * clamp(this.speed / 10, 0, 1) * .45, 5, e);
    let s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      l = this.pos.x + s * this.speed * e,
      u = this.pos.z + c * this.speed * e,
      d = this.world.colliders.resolve(l + s * .7, u + c * .7, .35, this.pos.y + .45, this.pos.y + 1.4, 1),
      f = Math.hypot(d.x - (l + s * .7), d.z - (u + c * .7)) > .01,
      p = this.world.colliders.resolve(l - s * .6, u - c * .6, .35, this.pos.y + .45, this.pos.y + 1.4, 1);
    f && Math.abs(this.speed) > 2.5 && (t.audio.burst(.25, {
      freq: 500,
      q: .6,
      vol: Math.min(.6, Math.abs(this.speed) * .05)
    }), t.audio.tone(90, .3, {
      vol: .3
    }), t.shake?.(Math.min(1, Math.abs(this.speed) / 10)), t.vibrate?.([60]), this.speed *= -.25), l = (d.x - s * .7 + p.x + s * .6) / 2, u = (d.z - c * .7 + p.z + c * .6) / 2, l = clamp(l, -470, 470), u = clamp(u, -470, 470);
    let m = this.world.groundAt(l + s * .6, u + c * .6, this.pos.y + .6, .2),
      h = this.world.groundAt(l - s * .5, u - c * .5, this.pos.y + .6, .2),
      g = (m + h) / 2;
    this.pos.set(l, damp(this.pos.y, g, 14, e), u);
    let _ = Math.atan2(m - h, 1.1);
    this.root.rotation.set(0, this.yaw, 0), this.body.rotation.set(-_, 0, this.lean);
    for (let t of this.wheels) t.rotation.x += this.speed * e * 5;
    let v = t.player;
    v.pos.set(this.pos.x, this.pos.y, this.pos.z), v.yaw = this.yaw + Math.PI;
    let y = v.model;
    y.root.position.copy(this.pos), y.root.rotation.set(0, this.yaw, 0), y.root.position.addScaledVector(new THREE.Vector3(s, 0, c), -.25), y.root.position.y += .18, y.setPose("sit"), y.cur.hipY = .68, y.speed = 0, y.animate(e), y.arms[0].sh.rotation.set(-1.05, 0, .18), y.arms[1].sh.rotation.set(-1.05, 0, -.18), y.arms[0].el.rotation.set(-.5, 0, 0), y.arms[1].el.rotation.set(-.5, 0, 0), y.legs[0].th.rotation.set(-1.25, 0, .12), y.legs[1].th.rotation.set(-1.25, 0, -.12), y.legs[0].kn.rotation.set(1.35, 0, 0), y.legs[1].kn.rotation.set(1.35, 0, 0), y.root.rotation.z = this.lean;
    let b = t.camera,
      x = 3.6 + Math.abs(this.speed) * .08,
      S = 1.7,
      C = new THREE.Vector3(this.pos.x - s * x, this.pos.y + S, this.pos.z - c * x),
      w = this.world.colliders.raycast(this.pos.x, this.pos.z, -s, -c, x, this.pos.y + 1.2);
    w < x && C.set(this.pos.x - s * (w - .3), this.pos.y + S, this.pos.z - c * (w - .3));
    let T = this.world.hm.heightAt(C.x, C.z) + .5;
    C.y < T && (C.y = T), this.camPos.lerp(C, 1 - Math.exp(-6 * e)), b.position.copy(this.camPos), b.lookAt(this.pos.x + s * 4, this.pos.y + 1, this.pos.z + c * 4), b.rotation.z += this.lean * .3;
    let E = t.settings.get("fov") + Math.abs(this.speed) * .9;
    b.fov = damp(b.fov, E, 4, e), b.updateProjectionMatrix();
  }
}
