import * as THREE from 'three';
import { clamp, damp } from '../core/utils.js';
import { CAST } from '../game/Cast.js';
import { Character } from './Character.js';
export class Player {
  constructor(e) {
    this.game = e;
    this.world = e.world;
    this.camera = e.camera;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.onGround = true;
    this.crouch = 0;
    this.stamina = 100;
    this.battery = 100;
    this.oil = 100;
    this.flashlightOn = false;
    this.nv = false;
    this.hasLamp = false;
    this.lampColor = 'blue';
    this.camMode = e.settings.get('camera') || 'first';
    this.selfie = false;
    this.mode = 'walk';
    this.locked = false;
    this.radius = 0.3;
    this.height = 1.78;
    this.bobPhase = 0;
    this.bobAmp = 0;
    this.eyeY = 1.64;
    this.landDip = 0;
    this.flashCooldown = 0;
    this.flashT = 1;
    this.fallStartY = null;
    this.ladder = null;
    this.noiseLevel = 0;
    this.sprinting = false;
    this.lastSurface = 'asphalt';
    this.swayX = 0;
    this.swayY = 0;
    this.fovKick = 0;
    this.camPos = new THREE.Vector3();
    this.tmp = new THREE.Vector3();
    this.model = new Character(CAST.yiftach, e.cast.faces.yiftach, {
      world: this.world,
      noPhone: true,
    });
    this.model.noGround = true;
    e.scene.add(this.model.root);
    let t = e.renderer.q;
    this.flashlight = new THREE.SpotLight(16773596, 0, 46, 0.52, 0.55, 1.5);
    this.flashlight.map = e.world.tex.get('flashlightCookie');
    this.flashlight.castShadow = !!t.flashShadow;
    if (t.flashShadow) {
      this.flashlight.shadow.mapSize.set(1024, 1024);
      this.flashlight.shadow.camera.near = 0.2;
      this.flashlight.shadow.camera.far = 46;
      this.flashlight.shadow.bias = -0.0006;
      this.flashlight.shadow.normalBias = 0.02;
    }
    e.scene.add(this.flashlight, this.flashlight.target);
    this.ir = new THREE.SpotLight(16777215, 0, 30, 0.95, 0.8, 1.2);
    e.scene.add(this.ir, this.ir.target);
    this.flashBulb = new THREE.PointLight(16054271, 0, 26, 1.6);
    e.scene.add(this.flashBulb);
    this.lampLight = new THREE.PointLight(7317759, 0, 7, 1.8);
    e.scene.add(this.lampLight);
    this.buildViewmodel();
  }
  buildViewmodel() {
    let e = (this.vm = new THREE.Group());
    e.name = 'viewmodel';
    let t = new THREE.MeshStandardMaterial({
      color: CAST.yiftach.skin,
      roughness: 0.7,
    });
    let n = new THREE.MeshStandardMaterial({
      color: 1381655,
      roughness: 0.95,
    });
    let r = (this.vmRight = new THREE.Group());
    let i = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.3, 4, 12), t);
    i.rotation.x = Math.PI / 2 - 0.25;
    i.position.set(0.03, -0.05, 0.17);
    r.add(i);
    let a = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.062, 0.12, 12, 1, true), n);
    a.rotation.x = Math.PI / 2 - 0.25;
    a.position.set(0.04, -0.09, 0.34);
    r.add(a);
    let o = document.createElement('canvas');
    o.width = 512;
    o.height = 64;
    let s = o.getContext('2d');
    s.fillStyle = 'rgba(20,20,20,0.88)';
    s.font = '700 46px "Frank Ruhl Libre", Georgia, serif';
    s.textAlign = 'center';
    s.textBaseline = 'middle';
    s.fillText('ONE & ONLY GIRL', 256, 34);
    let c = new THREE.CanvasTexture(o);
    c.colorSpace = THREE.SRGBColorSpace;
    let l = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.026),
      new THREE.MeshStandardMaterial({
        map: c,
        transparent: true,
        roughness: 0.7,
        depthWrite: false,
      }),
    );
    l.rotation.set(-Math.PI / 2 + 0.25, 0, Math.PI / 2 + 0.05);
    l.position.set(0.012, -0.012, 0.18);
    r.add(l);
    let u = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.04, 0.1), t);
    u.position.set(0, -0.005, 0);
    r.add(u);
    let d = (this.phoneMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.155, 0.009),
      new THREE.MeshStandardMaterial({
        color: 855568,
        roughness: 0.3,
        metalness: 0.6,
      }),
    ));
    d.position.set(-0.01, 0.06, -0.02);
    d.rotation.x = -0.25;
    r.add(d);
    let f = document.createElement('canvas');
    f.width = 64;
    f.height = 128;
    let p = f.getContext('2d');
    p.fillStyle = '#06080a';
    p.fillRect(0, 0, 64, 128);
    p.fillStyle = '#d0141a';
    p.beginPath();
    p.arc(12, 12, 5, 0, Math.PI * 2);
    p.fill();
    p.fillStyle = '#7d8b93';
    p.font = '10px monospace';
    p.fillText('REC', 21, 16);
    let m = new THREE.CanvasTexture(f);
    m.colorSpace = THREE.SRGBColorSpace;
    let h = new THREE.Mesh(
      new THREE.PlaneGeometry(0.068, 0.145),
      new THREE.MeshBasicMaterial({
        map: m,
        color: new THREE.Color(0.6, 0.6, 0.6),
      }),
    );
    h.position.set(0, 0, 0.0047);
    d.add(h);
    for (let e of [-0.024, 0]) {
      let n = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.05, 3, 6), t);
      n.rotation.z = Math.PI / 2;
      n.position.set(e, 0.03, -0.03);
      r.add(n);
    }
    this.led = new THREE.Mesh(
      new THREE.SphereGeometry(0.004, 6, 4),
      new THREE.MeshBasicMaterial({
        color: 2236962,
      }),
    );
    this.led.position.set(0.022, 0.12, -0.0055);
    d.add(this.led);
    r.position.set(0.25, -0.3, -0.5);
    r.rotation.set(0.12, -0.15, 0.05);
    e.add(r);
    let g = (this.vmLeft = new THREE.Group());
    let _ = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.3, 4, 12), t);
    _.rotation.x = Math.PI / 2 - 0.35;
    _.position.set(-0.02, -0.07, 0.18);
    g.add(_);
    let v = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.06, 0.12, 12, 1, true), n);
    v.rotation.x = Math.PI / 2 - 0.35;
    v.position.set(-0.03, -0.12, 0.35);
    g.add(v);
    let y = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.04, 0.1), t);
    g.add(y);
    this.lampMesh = makeLamp();
    this.lampMesh.position.set(0, 0.04, -0.02);
    g.add(this.lampMesh);
    g.position.set(-0.24, -0.29, -0.52);
    g.rotation.set(0.2, 0.3, -0.05);
    g.visible = false;
    e.add(g);
    e.scale.setScalar(0.85);
    this.camera.add(e);
    this.modelLamp = makeLamp();
    this.modelLamp.scale.setScalar(1.1);
    this.model.arms[0].hand.add(this.modelLamp);
    this.modelLamp.position.set(0, -0.08, 0.06);
    this.modelLamp.visible = false;
    let b = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.155, 0.01),
      new THREE.MeshStandardMaterial({
        color: 855568,
        roughness: 0.3,
        metalness: 0.6,
      }),
    );
    b.position.set(0, -0.1, 0.03);
    this.model.arms[1].hand.add(b);
  }
  setLamp(e, t = 'blue') {
    this.hasLamp = e;
    this.lampColor = t;
    this.vmLeft.visible = e;
    this.modelLamp.visible = e;
    let n = t === 'blue' ? new THREE.Color(0.35, 0.6, 1.6) : new THREE.Color(2.4, 1.2, 0.3);
    for (let e of [this.lampMesh, this.modelLamp]) {
      e.userData.flame.material.uniforms.uColor.value.copy(n);
    }
    this.lampLight.color.set(t === 'blue' ? 7317759 : 16752704);
  }
  setPosition(e, t, n, r = this.yaw, i = 0) {
    this.pos.set(e, t, n);
    this.vel.set(0, 0, 0);
    this.yaw = r;
    this.pitch = i;
    this.onGround = true;
    this.fallStartY = null;
    this.mode = 'walk';
    this.ladder = null;
  }
  forward(e = new THREE.Vector3()) {
    return e.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
  }
  get eyePos() {
    return this.tmp.set(this.pos.x, this.pos.y + this.eyeY - this.crouch * 0.55, this.pos.z);
  }
  update(e) {
    let t = this.game;
    let n = t.input;
    this.world;
    let r = !this.locked && t.state === 'play';
    if (r && this.mode !== 'vehicle') {
      let t = n.look(e);
      let r = this.camMode === 'selfie' ? -1 : 1;
      this.yaw -= t.dx;
      this.pitch = clamp(this.pitch - t.dy * r, -1.45, 1.45);
      this.swayX = damp(this.swayX, clamp(t.dx * 6, -0.08, 0.08), 10, e);
      this.swayY = damp(this.swayY, clamp(t.dy * 6, -0.08, 0.08), 10, e);
    }
    if (r) {
      if (n.pressed('flashlight')) {
        this.toggleFlashlight();
      }
      if (n.pressed('nightvision')) {
        this.toggleNV();
      }
      if (n.pressed('flash')) {
        this.cameraFlash();
      }
      if (n.pressed('view')) {
        this.cycleView();
      }
      if (n.pressed('selfie')) {
        this.selfie = !this.selfie;
      }
    }
    if (this.mode === 'ladder') {
      this.updateLadder(e, r);
    } else if (this.mode === 'walk') {
      this.updateWalk(e, r);
    }
    if (this.flashlightOn) {
      this.battery = Math.max(0, this.battery - e * 0.12);
    }
    if (this.nv) {
      this.battery = Math.max(0, this.battery - e * 0.3);
    }
    if (this.battery <= 0) {
      this.flashlightOn = false;
      this.nv = false;
    }
    this.flashCooldown = Math.max(0, this.flashCooldown - e);
    this.flashT += e;
    this.updateCamera(e);
    this.updateLights(e);
  }
  updateWalk(e, t) {
    let n = this.game;
    let r = n.input;
    let i = this.world;
    let a = t
      ? r.move()
      : {
          x: 0,
          y: 0,
        };
    let o = t && r.down('crouch');
    this.crouch = damp(this.crouch, +!!o, 10, e);
    let s = Math.hypot(a.x, a.y) > 0.1;
    this.sprinting = t && s && r.down('sprint') && this.stamina > 2 && a.y > 0.2 && this.crouch < 0.3;
    this.stamina = this.sprinting ? Math.max(0, this.stamina - e * 16) : Math.min(100, this.stamina + e * (s ? 7 : 13));
    let c = this.crouch > 0.5 ? 1.55 : this.sprinting ? 6.1 : 3.1;
    let l = -Math.sin(this.yaw);
    let u = -Math.cos(this.yaw);
    let d = Math.cos(this.yaw);
    let f = -Math.sin(this.yaw);
    if (this.camMode !== 'selfie') {
      this.selfie;
    }
    let p = (l * a.y + d * a.x) * c * 1;
    let m = (u * a.y + f * a.x) * c * 1;
    let h = this.onGround ? 14 : 3;
    this.vel.x = damp(this.vel.x, p, h, e);
    this.vel.z = damp(this.vel.z, m, h, e);
    if (t && r.pressed('jump') && this.onGround && this.crouch < 0.5) {
      this.vel.y = 5.4;
      this.onGround = false;
      n.audio?.jump?.();
    }
    if (t && a.y > 0.5) {
      for (let e of i.ladders) {
        let t = e.y0[i.colliders.era === 'present' ? 'present' : 'past'];
        let n = Math.hypot(this.pos.x - e.x, this.pos.z - e.z);
        let r = -Math.sin(this.yaw) * -e.nx + -Math.cos(this.yaw) * -e.nz;
        if (n < 0.75 && r > 0.5 && this.pos.y >= t - 1 && this.pos.y < e.top - 0.5 && this.pos.y + 2.2 > t) {
          this.mode = 'ladder';
          this.ladder = e;
          this.vel.set(0, 0, 0);
          return;
        }
      }
    }
    let g = this.pos.x + this.vel.x * e;
    let _ = this.pos.z + this.vel.z * e;
    let v = this.pos.y;
    let y = i.colliders.resolve(g, _, this.radius, v + 0.42, v + this.height - this.crouch * 0.6);
    g = clamp(y.x, -470, 470);
    _ = clamp(y.z, -470, 470);
    let b = i.groundAt(g, _, v, this.radius);
    if (this.onGround) {
      if (b >= v - 0.55 && b <= v + 0.45) {
        this.pos.y = b;
        this.vel.y = 0;
      } else if (b < v - 0.55) {
        this.onGround = false;
        this.fallStartY = v;
      } else {
        g = this.pos.x;
        _ = this.pos.z;
      }
    }
    if (!this.onGround) {
      this.vel.y -= e * 19;
      this.pos.y += this.vel.y * e;
      if (this.fallStartY === null) {
        this.fallStartY = v;
      }
      let t = i.groundAt(g, _, Math.max(this.pos.y, v), this.radius);
      if (this.pos.y <= t) {
        let e = -this.vel.y;
        this.pos.y = t;
        this.vel.y = 0;
        this.onGround = true;
        this.landDip = Math.min(0.25, e * 0.02);
        let n = (this.fallStartY ?? t) - t;
        this.fallStartY = null;
        if (e > 3) {
          this.game.audio?.land?.(e);
        }
        if (n > 7.5) {
          this.game.onPlayerFall?.(n);
        }
      }
    }
    this.pos.x = g;
    this.pos.z = _;
    let x = Math.hypot(this.vel.x, this.vel.z);
    this.bobAmp = damp(this.bobAmp, this.onGround ? clamp(x / 3.1, 0, 1.6) : 0, 8, e);
    let S = this.bobPhase;
    this.bobPhase += e * x * 1.9;
    if (this.onGround && x > 0.5 && Math.floor(S / Math.PI) !== Math.floor(this.bobPhase / Math.PI)) {
      let e = this.world.hm.surfaceAt(this.pos.x, this.pos.z);
      let t = this.pos.y - this.world.hm.heightAt(this.pos.x, this.pos.z) > 0.25 ? 'wood' : e;
      this.lastSurface = t;
      let n = this.sprinting ? 1 : this.crouch > 0.5 ? 0.25 : 0.55;
      this.game.audio?.footstep?.(t, n);
      this.noiseLevel = Math.max(this.noiseLevel, this.sprinting ? 22 : this.crouch > 0.5 ? 3 : 9);
    }
    this.noiseLevel = Math.max(0, this.noiseLevel - e * 12);
  }
  updateLadder(e, t) {
    let n = this.ladder;
    let r = this.game.input;
    let i = this.world.colliders.era === 'present' ? 'present' : 'past';
    let a = n.y0[i];
    let o = t
      ? r.move()
      : {
          x: 0,
          y: 0,
        };
    this.pos.x = damp(this.pos.x, n.x, 12, e);
    this.pos.z = damp(this.pos.z, n.z, 12, e);
    this.pos.y += o.y * 2.1 * e;
    this.bobPhase += Math.abs(o.y) * e * 6;
    if (Math.abs(o.y) > 0.1 && Math.floor(this.bobPhase) !== Math.floor(this.bobPhase - Math.abs(o.y) * e * 6)) {
      this.game.audio?.ladderStep?.();
    }
    if (this.pos.y >= n.top - 0.05) {
      this.pos.set(n.topExit.x, n.top + 0.02, n.topExit.z);
      this.mode = 'walk';
      this.onGround = true;
      this.ladder = null;
      return;
    }
    if (this.pos.y < a - 0.2) {
      if (a > n.base + 0.5) {
        this.mode = 'walk';
        this.onGround = false;
        this.fallStartY = this.pos.y;
        this.pos.x += n.nx * 0.5;
        this.pos.z += n.nz * 0.5;
        this.ladder = null;
        return;
      }
      this.pos.y = Math.max(this.pos.y, n.base);
      if (o.y < -0.1 && this.pos.y <= n.base + 0.02) {
        this.mode = 'walk';
        this.pos.x += n.nx * 0.45;
        this.pos.z += n.nz * 0.45;
        this.ladder = null;
      }
    }
    if (t && r.pressed('jump')) {
      this.mode = 'walk';
      this.onGround = false;
      this.fallStartY = this.pos.y;
      this.vel.set(n.nx * 2, 1, n.nz * 2);
      this.pos.x += n.nx * 0.4;
      this.pos.z += n.nz * 0.4;
      this.ladder = null;
    }
    this.vel.set(0, 0, 0);
  }
  onEraChanged() {
    if (this.mode === 'ladder' && this.ladder) {
      let e = this.world.colliders.era === 'present' ? 'present' : 'past';
      if (this.pos.y < this.ladder.y0[e] - 0.2) {
        this.mode = 'walk';
        this.onGround = false;
        this.fallStartY = this.pos.y;
        this.ladder = null;
      }
    }
  }
  cycleView() {
    let e = ['first', 'third'];
    this.camMode = e[(e.indexOf(this.camMode) + 1) % e.length];
    this.game.settings.set('camera', this.camMode);
  }
  toggleFlashlight() {
    if (this.battery <= 0) {
      this.game.audio?.click?.(0.4);
      return;
    }
    this.flashlightOn = !this.flashlightOn;
    this.game.audio?.click?.(1);
  }
  toggleNV() {
    if (!(this.battery <= 0)) {
      this.nv = !this.nv;
      this.game.audio?.nv?.(this.nv);
    }
  }
  cameraFlash() {
    if (this.flashCooldown > 0 || this.battery < 4) {
      this.game.audio?.click?.(0.4);
      return;
    }
    this.flashCooldown = 5;
    this.battery = Math.max(0, this.battery - 5);
    this.flashT = 0;
    this.game.audio?.shutter?.();
    this.game.onCameraFlash?.();
  }
  updateCamera(e) {
    let t = this.camera;
    let n = this.eyePos.clone();
    this.landDip = damp(this.landDip, 0, 6, e);
    let r = Math.sin(this.bobPhase * 2) * 0.035 * this.bobAmp - this.landDip;
    let i = Math.cos(this.bobPhase) * 0.028 * this.bobAmp;
    let a = this.game.settings.get('fov') + (this.sprinting ? 7 : 0) + this.fovKick;
    t.fov = damp(t.fov, a, 6, e);
    t.updateProjectionMatrix();
    let o = this.mode === 'vehicle' ? 'vehicle' : this.selfie ? 'selfie' : this.camMode;
    this.model.root.visible = o !== 'first';
    this.vm.visible = o === 'first';
    if (o === 'vehicle') {
      return;
    }
    if (o === 'first') {
      t.position.set(n.x + Math.cos(this.yaw) * i, n.y + r, n.z - Math.sin(this.yaw) * i);
      t.rotation.set(this.pitch, this.yaw, Math.sin(this.bobPhase) * 0.006 * this.bobAmp, 'YXZ');
      this.vm.position.set(-this.swayX * 0.35 + i * 0.4, this.swayY * 0.3 + r * 0.5 - (this.sprinting ? 0.04 : 0), 0);
      this.vm.rotation.set(this.swayY * 0.6 + (this.sprinting ? -0.2 : 0), -this.swayX * 0.8, 0);
      if (this.mode === 'ladder') {
        this.vm.position.y -= 0.25;
      }
    } else if (o === 'third') {
      let n = this.forward();
      let r = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      let i = new THREE.Vector3(this.pos.x, this.pos.y + 1.62 - this.crouch * 0.5, this.pos.z).addScaledVector(r, 0.42);
      let a = 2.5;
      let o = n.clone().negate();
      let s = this.world.colliders.raycast(i.x, i.z, o.x, o.z, a + 0.3, i.y);
      a = Math.min(a, Math.max(0.4, s - 0.3));
      let c = i.clone().addScaledVector(o, a);
      let l = this.world.hm.heightAt(c.x, c.z) + 0.3;
      if (c.y < l) {
        c.y = l;
      }
      t.position.lerp(c, 1 - Math.exp(e * -18));
      t.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    } else if (o === 'selfie') {
      let e = -Math.sin(this.yaw);
      let n = -Math.cos(this.yaw);
      let r = new THREE.Vector3(this.pos.x, this.pos.y + 1.6 - this.crouch * 0.5, this.pos.z);
      t.position.set(r.x + e * 0.62 + Math.cos(this.yaw) * 0.08, r.y + 0.08 + this.pitch * 0.3, r.z + n * 0.62 - Math.sin(this.yaw) * 0.08);
      t.lookAt(r.x, r.y + 0.02, r.z);
    }
    let s = this.model;
    s.root.position.copy(this.pos);
    s.yaw = this.yaw + Math.PI;
    s.root.rotation.y = s.yaw;
    s.speed = Math.hypot(this.vel.x, this.vel.z);
    s.setPose(this.modelPose || (this.crouch > 0.5 ? 'crouch' : 'idle'));
    if (o === 'selfie') {
      s.setPose('film');
      s.lookAt(t.position);
    } else {
      s.lookAt(null);
    }
    s.animate(e);
    s.time += e;
  }
  updateLights(e) {
    let t = this.camera;
    let n = this.flashlight;
    let r = this.battery < 15 && Math.random() < 0.06 ? 0.15 : 1;
    let i = this.flashlightOn && this.battery > 0;
    n.intensity = damp(n.intensity, i ? r * 70 : 0, 25, e);
    this.led.material.color.setScalar(i ? 3 : 0.1);
    let a = new THREE.Vector3(0, 0, -1).applyQuaternion(t.quaternion);
    if (this.vm.visible) {
      let e = new THREE.Vector3(0.2, -0.17, -0.42).applyMatrix4(t.matrixWorld);
      n.position.copy(e);
    } else {
      this.model.handWorld(1, n.position);
    }
    n.target.position.copy(t.position).addScaledVector(a, 20);
    this.ir.position.copy(t.position);
    this.ir.target.position.copy(t.position).addScaledVector(a, 10);
    this.ir.intensity = this.nv ? 30 : 0;
    this.game.renderer.exposureBoost = damp(this.game.renderer.exposureBoost, this.nv ? 4.5 : 1, 10, e);
    this.game.renderer.fx.uNV.value = damp(this.game.renderer.fx.uNV.value, +!!this.nv, 14, e);
    let o = this.flashT;
    this.flashBulb.position.copy(t.position).addScaledVector(a, 0.5);
    this.flashBulb.intensity = o < 0.14 ? (1 - o / 0.14) * 900 : 0;
    if (this.hasLamp) {
      let e = new THREE.Vector3();
      (this.vm.visible ? this.lampMesh : this.modelLamp).userData.flame.getWorldPosition(e);
      if (this.vm.visible) {
        e.lerp(t.position, -0.6).y += 0.25;
      }
      this.lampLight.position.copy(e);
      let n = 0.85 + Math.sin(performance.now() * 0.013) * 0.08 + Math.sin(performance.now() * 0.031) * 0.07;
      this.lampLight.intensity = (this.lampColor === 'blue' ? 1.5 : 2.8) * n * (0.4 + (this.oil / 100) * 0.6);
      for (let e of [this.lampMesh, this.modelLamp]) {
        let t = e.userData.flame.material.uniforms;
        t.uTime.value = performance.now() / 1000;
        t.uSize.value = this.lampColor === 'blue' ? 0.7 + (this.oil / 100) * 0.3 : 1.2;
      }
    } else {
      this.lampLight.intensity = 0;
    }
  }
}
export function makeLamp() {
  let e = new THREE.Group();
  let t = new THREE.MeshStandardMaterial({
    color: 10115638,
    roughness: 0.92,
  });
  let n = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 10), t);
  n.scale.set(1, 0.45, 1.25);
  e.add(n);
  let r = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.06, 10), t);
  r.rotation.x = Math.PI / 2;
  r.position.set(0, 0.006, -0.07);
  e.add(r);
  let i = new THREE.Mesh(
    new THREE.CircleGeometry(0.014, 10),
    new THREE.MeshBasicMaterial({
      color: 1116165,
    }),
  );
  i.rotation.x = -Math.PI / 2;
  i.position.y = 0.023;
  e.add(i);
  let a = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.006, 6, 10, Math.PI), t);
  a.position.set(0, 0.012, 0.06);
  a.rotation.y = Math.PI / 2;
  e.add(a);
  let o = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.002, 4, 18),
    new THREE.MeshStandardMaterial({
      color: 5910552,
      roughness: 1,
    }),
  );
  o.rotation.x = Math.PI / 2;
  o.position.y = 0.021;
  e.add(o);
  let s = new THREE.ShaderMaterial({
    uniforms: {
      uTime: {
        value: 0,
      },
      uColor: {
        value: new THREE.Color(0.35, 0.6, 1.6),
      },
      uSize: {
        value: 1,
      },
    },
    vertexShader: `
      uniform float uTime; uniform float uSize;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position * uSize;
        p.x += sin(uTime * 9.0 + p.y * 40.0) * 0.004 * uv.y;
        vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        mv.xy += p.xy;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uTime; uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - vec2(0.5, 0.25);
        float w = mix(0.45, 0.05, clamp(vUv.y, 0.0, 1.0));
        float d = length(vec2(c.x / w, c.y * 1.4));
        float a = smoothstep(1.0, 0.2, d) * smoothstep(1.0, 0.7, vUv.y + sin(uTime * 13.0) * 0.05);
        vec3 col = mix(uColor, vec3(2.6, 2.6, 2.4), smoothstep(0.6, 0.0, d));
        gl_FragColor = vec4(col * a, a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: 2,
  });
  let c = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.07), s);
  c.geometry.translate(0, 0.03, 0);
  c.position.set(0, 0.02, -0.098);
  c.renderOrder = 10;
  e.add(c);
  e.userData.flame = c;
  e.traverse((e) => {
    if (e.isMesh && e !== c) {
      e.castShadow = true;
    }
  });
  return e;
}
