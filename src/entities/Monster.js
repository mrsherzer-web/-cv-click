import * as THREE from 'three';
import { rng, clamp, damp, dampAngle, wrapAngle } from '../core/utils.js';
import { NOISE_GLSL } from '../world/Fire.js';

function burnedMaterial(e) {
  let t = new THREE.MeshStandardMaterial({
    color: 0x0d0b0a,
    roughness: 1,
    metalness: 0,
    emissive: 0xff4a10,
    emissiveIntensity: 1
  });
  return t.onBeforeCompile = t => {
    t.uniforms.uTime = e.uTime, t.uniforms.uHeat = e.uHeat, t.uniforms.uDissolve = e.uDissolve, t.vertexShader = t.vertexShader.replace("#include <common>", `#include <common>\nuniform float uTime;\nvarying vec3 vObjPos;\n${NOISE_GLSL}`).replace("#include <begin_vertex>", `#include <begin_vertex>
        vObjPos = position;
        float jit = snoise(position * 6.0 + vec3(0.0, uTime * 2.0, 0.0));
        transformed += normal * jit * 0.012;`), t.fragmentShader = t.fragmentShader.replace("#include <common>", `#include <common>\nuniform float uTime;\nuniform float uHeat;\nuniform float uDissolve;\nvarying vec3 vObjPos;\n${NOISE_GLSL}`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float n = snoise(vObjPos * 9.0 + vec3(0.0, -uTime * 0.7, 0.0));
        float n2 = snoise(vObjPos * 23.0 + vec3(uTime * 0.3));
        float crack = smoothstep(0.08, 0.0, abs(n)) * (0.6 + 0.4 * n2);
        float pulse = 0.65 + 0.35 * sin(uTime * 3.0 + vObjPos.y * 4.0);
        totalEmissiveRadiance = vec3(3.2, 0.75, 0.12) * crack * pulse * uHeat;
        float dis = snoise(vObjPos * 4.0) * 0.5 + 0.5;
        if (dis < uDissolve) discard;
        if (dis < uDissolve + 0.06) totalEmissiveRadiance += vec3(4.0, 1.4, 0.3);`);
  }, t.customProgramCacheKey = () => "burned-one", t;
}

export class Monster {
  constructor(e) {
    this.game = e, this.world = e.world, this.nav = e.nav, this.root = new THREE.Group(), this.root.name = "burned-one", this.u = {
      uTime: {
        value: 0
      },
      uHeat: {
        value: 1
      },
      uDissolve: {
        value: 0
      }
    }, this.mat = burnedMaterial(this.u), this.state = "inactive", this.pos = this.root.position, this.yaw = 0, this.speed = 0, this.path = [], this.pathT = 0, this.timer = 0, this.lastSeen = new THREE.Vector3(), this.seenT = 99, this.stunT = 0, this.visibleT = 0, this.awareness = 0, this.R = rng(666), this.poseClock = 0, this.safeZones = [], this.aggression = 1, this.build(), e.scene.add(this.root), this.root.visible = !1, this.voice = null;
  }
  build() {
    let e = this.mat,
      t = (e, t, n, r) => {
        let i = new THREE.Group();
        return i.position.set(t, n, r), e.add(i), i;
      },
      n = (t, n) => {
        let r = new THREE.CapsuleGeometry(t, n, 4, 8);
        r.translate(0, -n / 2 - t, 0);
        let i = new THREE.Mesh(r, e);
        return i.castShadow = !0, i;
      };
    this.hips = t(this.root, 0, 1.32, 0);
    let r = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 8), e);
    r.scale.set(1.1, .8, .7), this.hips.add(r), this.spine = t(this.hips, 0, .05, 0);
    let i = new THREE.Mesh(new THREE.CylinderGeometry(.17, .12, .7, 10), e);
    i.position.y = .35, i.scale.z = .6, this.spine.add(i);
    for (let t = 0; t < 4; t++) {
      let n = new THREE.Mesh(new THREE.TorusGeometry(.15 - t * .008, .012, 4, 12, Math.PI * 1.3), e);
      n.rotation.set(Math.PI / 2, 0, Math.PI * .35), n.position.set(0, .42 + t * .07, .02), n.scale.z = .6, this.spine.add(n);
    }
    this.chest = t(this.spine, 0, .68, 0), this.neck = t(this.chest, 0, .06, .05);
    let a = n(.04, .12);
    a.rotation.x = Math.PI, a.position.y = 0, this.neck.add(a), this.head = t(this.neck, 0, .2, .02);
    let o = new THREE.Mesh(new THREE.SphereGeometry(.12, 14, 10), e);
    o.scale.set(.85, 1.25, .95), this.head.add(o);
    let s = new THREE.Mesh(new THREE.BoxGeometry(.11, .05, .1), e);
    s.position.set(0, -.12, .04), s.rotation.x = .35, this.head.add(s), this.jaw = s;
    let c = new THREE.MeshBasicMaterial({
      color: new THREE.Color(8, 4.5, 2.2)
    });
    this.eyes = [];
    for (let e of [-1, 1]) {
      let t = new THREE.Mesh(new THREE.SphereGeometry(.014, 6, 4), c);
      t.position.set(e * .04, .02, .105), this.head.add(t), this.eyes.push(t);
    }
    this.arms = [];
    for (let e of [1, -1]) {
      let r = t(this.chest, e * .2, 0, 0);
      r.add(n(.045, .42));
      let i = t(r, 0, -.52, 0);
      i.add(n(.035, .42));
      let a = t(i, 0, -.5, 0);
      for (let e = 0; e < 4; e++) {
        let t = n(.01, .14);
        t.position.x = (e - 1.5) * .02, t.rotation.z = (e - 1.5) * .12, a.add(t);
      }
      this.arms.push({
        sh: r,
        el: i,
        hand: a,
        s: e
      });
    }
    this.legs = [];
    for (let r of [1, -1]) {
      let i = t(this.hips, r * .1, -.04, 0);
      i.add(n(.06, .55));
      let a = t(i, 0, -.66, 0);
      a.add(n(.045, .52));
      let o = t(a, 0, -.62, 0),
        s = new THREE.Mesh(new THREE.BoxGeometry(.08, .04, .22), e);
      s.position.z = .06, o.add(s), this.legs.push({
        th: i,
        kn: a,
        ft: o,
        s: r
      });
    }
    this.glow = new THREE.PointLight(0xff4a14, 3, 9, 1.8), this.glow.position.set(0, 1.6, .2), this.root.add(this.glow);
    let l = new Float32Array(210),
      u = new Float32Array(70);
    for (let e = 0; e < 70; e++) u[e] = Math.random();
    let d = new THREE.BufferGeometry();
    d.setAttribute("position", new THREE.BufferAttribute(l, 3)), d.setAttribute("aSeed", new THREE.BufferAttribute(u, 1)), this.trail = {
      N: 70,
      pos: l,
      seed: u,
      life: new Float32Array(70),
      vel: new Float32Array(210),
      next: 0
    }, this.trailPts = new THREE.Points(d, new THREE.ShaderMaterial({
      uniforms: {
        tTex: {
          value: this.world.tex.get("smoke")
        },
        uScale: {
          value: 1
        }
      },
      vertexShader: `
        attribute float aSeed; uniform float uScale; varying float vSeed; varying float vH;
        void main() { vSeed = aSeed; vec4 mv = modelViewMatrix * vec4(position, 1.0); vH = position.y; gl_PointSize = (160.0 + aSeed * 120.0) * uScale / max(0.5, -mv.z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `
        uniform sampler2D tTex; varying float vSeed;
        void main() { float a = texture2D(tTex, gl_PointCoord).a; gl_FragColor = vec4(vec3(0.04, 0.035, 0.03) + (vSeed > 0.85 ? vec3(2.5, 0.6, 0.1) : vec3(0.0)), a * (vSeed > 0.85 ? 0.9 : 0.5)); }`,
      transparent: !0,
      depthWrite: !1,
      fog: !1
    })), this.trailPts.frustumCulled = !1, this.game.scene.add(this.trailPts);
  }
  activate(e, t) {
    this.state = "roam", this.spawnAt(e, t), this.root.visible = !0, this.voice || (this.voice = this.game.audio.monsterVoice());
  }
  deactivate() {
    this.state = "inactive", this.root.visible = !1, this.trailPts.visible = !1, this.voice && this.voice.gain.gain.setTargetAtTime(0, this.game.audio.now, .3);
  }
  spawnAt(e, t) {
    this.pos.set(e, this.world.groundAt(e, t, 100, .3), t), this.path = [], this.u.uDissolve.value = 0, this.root.visible = !0, this.trailPts.visible = !0;
  }
  spawnHidden(e = 40, t = 70) {
    let n = this.game.player.pos,
      r = this.game.camera,
      i = new THREE.Vector3();
    r.getWorldDirection(i);
    for (let r = 0; r < 30; r++) {
      let r = this.nav.randomNodeAround(n.x, n.z, e, t, this.R);
      if (!r) continue;
      let a = r.x - n.x,
        o = r.z - n.z,
        s = Math.hypot(a, o);
      if (!((a * i.x + o * i.z) / s > .3 && this.world.colliders.lineOfSight(n.x, n.z, r.x, r.z, n.y + 1.6)) && !this.inSafeZone(r.x, r.z)) return this.spawnAt(r.x, r.z), !0;
    }
    return !1;
  }
  inSafeZone(e, t) {
    for (let n of this.safeZones) if (Math.hypot(e - n.x, t - n.z) < n.r) return n;
    return null;
  }
  stun(e = 3.5) {
    return this.state === "inactive" || this.state === "scripted" ? !1 : (this.state = "stunned", this.stunT = e, this.game.audio.scream(), !0);
  }
  canSee(e) {
    let t = e.pos,
      n = this.pos.distanceTo(t),
      r = e.flashlightOn ? 34 : 20;
    if (e.crouch > .5 && (r *= .6), e.nv && (r *= .9), n > r) return !1;
    let i = Math.sin(this.yaw),
      a = Math.cos(this.yaw),
      o = ((t.x - this.pos.x) * i + (t.z - this.pos.z) * a) / (n || 1);
    return n > 6 && o < -.1 ? !1 : this.world.colliders.lineOfSight(this.pos.x, this.pos.z, t.x, t.z, this.pos.y + 1.9);
  }
  update(e) {
    let t = this.game,
      n = t.player;
    if (this.u.uTime.value += e, this.updateTrail(e), this.state === "inactive") return;
    let r = this.world.era === "present";
    if (this.root.visible = r && this.state !== "gone" && this.u.uDissolve.value < .99, this.trailPts.visible = this.root.visible, !r) {
      this.animate(e, 0), this.voice && this.voice.gain.gain.setTargetAtTime(0, t.audio.now, .1);
      return;
    }
    if (this.state === "scripted") {
      this.animate(e, this.speed), this.updateVoice();
      return;
    }
    if (this.hold) {
      this.speed = 0, this.animate(e, 0), this.updateVoice(), this.fear = 0;
      return;
    }
    let i = new THREE.Vector3().subVectors(n.pos, this.pos),
      a = Math.hypot(i.x, i.z),
      o = n.mode === "vehicle" ? a < 30 : this.canSee(n),
      s = this.inSafeZone(n.pos.x, n.pos.z),
      c = 0;
    switch (this.timer -= e, this.state) {
      case "roam":
        if (c = 1.7, o && !s) {
          this.toChase();
          break;
        }
        if (Math.max(n.noiseLevel, t.vespa?.noise || 0) > a && !s) {
          this.state = "investigate", this.goTo(n.pos.x, n.pos.z), this.timer = 12;
          break;
        }
        if (!this.path.length || this.timer < 0) {
          let e = this.nav.randomNodeAround(n.pos.x, n.pos.z, 12, a > 90 ? 45 : 60, this.R);
          e && this.goTo(e.x, e.z), this.timer = 14 + this.R() * 12;
        }
        a > 120 && this.timer < 8 && this.spawnHidden(45, 75);
        break;
      case "investigate":
        if (c = 3, o && !s) {
          this.toChase();
          break;
        }
        (!this.path.length || this.timer < 0) && (this.state = "roam", this.timer = 4);
        break;
      case "chase":
        if (c = 5 * this.aggression, s) {
          this.state = "roam", this.timer = 6, t.onMonsterLost?.();
          break;
        }
        o ? (this.seenT = 0, this.lastSeen.copy(n.pos), a < 14 && this.world.colliders.lineOfSight(this.pos.x, this.pos.z, n.pos.x, n.pos.z, this.pos.y + 1) ? this.path = [{
          x: n.pos.x,
          z: n.pos.z
        }] : this.pathT <= 0 && (this.goTo(n.pos.x, n.pos.z), this.pathT = .8)) : (this.seenT += e, this.pathT <= 0 && (this.goTo(this.lastSeen.x, this.lastSeen.z), this.pathT = 1.5), this.seenT > 7 && (this.state = "search", this.timer = 8, t.onMonsterLost?.())), this.pathT -= e, a < 1.35 && n.mode !== "vehicle" && Math.abs(n.pos.y - this.pos.y) < 2 && (t.onCaught?.(), this.state = "roam");
        break;
      case "search":
        if (c = 2.2, o && !s) {
          this.toChase();
          break;
        }
        if (!this.path.length) {
          let e = this.nav.randomNodeAround(this.lastSeen.x, this.lastSeen.z, 4, 22, this.R);
          e && this.goTo(e.x, e.z);
        }
        this.timer < 0 && (this.state = "roam", this.timer = 10);
        break;
      case "stunned":
        c = 0, this.stunT -= e, this.stunT < 0 && (this.state = "retreat", this.timer = 2.5);
        break;
      case "retreat":
        this.u.uDissolve.value = Math.min(1, this.u.uDissolve.value + e * .45), c = 1, this.timer < 0 && (this.u.uDissolve.value = 1, this.root.visible = !1, this.state = "gone", this.timer = 18 + this.R() * 14, this.path = []);
        break;
      case "gone":
        this.timer < 0 && (this.spawnHidden(50, 80) ? (this.state = "roam", this.timer = 6, this.u.uDissolve.value = 0) : this.timer = 3), this.updateVoice(0);
        return;
    }
    this.moveAlong(e, c), this.animate(e, this.speed), this.updateVoice(), this.fear = this.state === "chase" ? clamp(1.2 - a / 30, .35, 1) : clamp(1 - a / 35, 0, .7) * +!!this.root.visible, this.state !== "chase" && this.root.visible && a < 40 && this.R() < e * .25 && t.audio.whisper((this.R() - .5) * 1.6);
  }
  toChase() {
    this.state !== "chase" && (this.state = "chase", this.seenT = 0, this.pathT = 0, this.game.onMonsterChase?.());
  }
  goTo(e, t) {
    this.path = this.nav.path(this.pos.x, this.pos.z, e, t), this.path.length > 1 && Math.hypot(this.path[0].x - this.pos.x, this.path[0].z - this.pos.z) < 3 && this.path.shift();
  }
  moveAlong(e, t) {
    if (this.speed = damp(this.speed, this.path.length ? t : 0, 4, e), !this.path.length) return;
    let n = this.path[0],
      r = n.x - this.pos.x,
      i = n.z - this.pos.z,
      a = Math.hypot(r, i);
    if (a < .8) {
      this.path.shift();
      return;
    }
    let o = Math.min(a, this.speed * e),
      s = this.pos.x + r / a * o,
      c = this.pos.z + i / a * o,
      l = this.world.colliders.resolve(s, c, .35, this.pos.y + .5, this.pos.y + 2.2, 2);
    Math.hypot(l.x - this.pos.x, l.z - this.pos.z) < o * .2 && this.speed > 1 ? (this.stuck = (this.stuck || 0) + e, this.stuck > .6 && (this.path.shift(), this.stuck = 0)) : this.stuck = 0, this.pos.x = l.x, this.pos.z = l.z, this.pos.y = damp(this.pos.y, this.world.groundAt(this.pos.x, this.pos.z, this.pos.y + .4, .3), 12, e), this.yaw = dampAngle(this.yaw, Math.atan2(r, i), 6, e), this.root.rotation.y = this.yaw;
  }
  updateVoice(e = null) {
    if (!this.voice) return;
    let t = this.game.audio;
    t.setPannerPos(this.voice.pan, this.pos.x, this.pos.y + 1.8, this.pos.z);
    let n = e ?? (this.root.visible ? this.state === "chase" ? .55 : .32 : 0);
    this.voice.gain.gain.setTargetAtTime(n, t.now, .2), this.voice.osc.frequency.setTargetAtTime(this.state === "chase" ? 62 : 46, t.now, .3);
  }
  updateTrail(e) {
    let t = this.trail,
      n = this.root.visible;
    for (let r = 0; r < t.N; r++) {
      if (t.life[r] -= e, t.life[r] <= 0 && n && r === t.next) {
        t.life[r] = 1.6 + Math.random();
        let e = .8 + Math.random() * 1.5;
        t.pos[r * 3] = this.pos.x + (Math.random() - .5) * .4, t.pos[r * 3 + 1] = this.pos.y + e, t.pos[r * 3 + 2] = this.pos.z + (Math.random() - .5) * .4, t.vel[r * 3] = (Math.random() - .5) * .3, t.vel[r * 3 + 1] = t.seed[r] > .85 ? -.6 : .5 + Math.random() * .4, t.vel[r * 3 + 2] = (Math.random() - .5) * .3;
      }
      t.life[r] > 0 ? (t.pos[r * 3] += t.vel[r * 3] * e, t.pos[r * 3 + 1] += t.vel[r * 3 + 1] * e, t.pos[r * 3 + 2] += t.vel[r * 3 + 2] * e) : t.pos[r * 3 + 1] = -9999;
    }
    t.next = (t.next + 1) % t.N, this.trailPts.geometry.attributes.position.needsUpdate = !0, this.trailPts.material.uniforms.uScale.value = window.innerHeight / 800;
  }
  animate(e, t) {
    if (this.poseClock += e, this.walkPhase = (this.walkPhase || 0) + e * t * 1.6, this.poseClock < .09) return;
    this.poseClock = 0;
    let n = this.u.uTime.value,
      r = this.walkPhase,
      i = clamp((t - 2) / 3, 0, 1),
      a = () => (Math.random() - .5) * .15;
    if (this.state === "stunned") {
      this.spine.rotation.set(-.3 + a(), 0, 0), this.arms[0].sh.rotation.set(-2.6, 0, .5), this.arms[1].sh.rotation.set(-2.6, 0, -.5), this.arms[0].el.rotation.x = -1.6, this.arms[1].el.rotation.x = -1.6, this.head.rotation.set(-.5 + a(), a() * 3, a()), this.jaw.rotation.x = .8;
      return;
    }
    let o = t > .2 ? .5 + i * .4 : 0;
    this.legs[0].th.rotation.x = Math.sin(r) * o - .1, this.legs[1].th.rotation.x = -Math.sin(r) * o - .1, this.legs[0].kn.rotation.x = Math.max(0, -Math.cos(r)) * o * 1.5 + .15, this.legs[1].kn.rotation.x = Math.max(0, Math.cos(r)) * o * 1.5 + .15, this.spine.rotation.set(.35 + i * .3 + a(), Math.sin(r) * .15, a() * .5), this.arms[0].sh.rotation.set(-Math.sin(r) * o * .8 - i * .9 + a(), 0, .25 + i * .3), this.arms[1].sh.rotation.set(Math.sin(r) * o * .8 - i * .9 + a(), 0, -.25 - i * .3), this.arms[0].el.rotation.x = -.3 - i * .8 + a(), this.arms[1].el.rotation.x = -.3 - i * .8 + a();
    let s = this.game.player.pos,
      c = wrapAngle(Math.atan2(s.x - this.pos.x, s.z - this.pos.z) - this.yaw);
    this.neck.rotation.set(-.35, clamp(c, -1.2, 1.2) * .5, .4 + Math.sin(n * .7) * .2), this.head.rotation.set(.25 + a() * 2, clamp(c, -1.2, 1.2) * .4 + a() * 2, .2 + a() * 2), this.jaw.rotation.x = .35 + (this.state === "chase" ? .4 + Math.random() * .3 : Math.random() * .1), this.hips.position.y = 1.32 - i * .15 + Math.abs(Math.cos(r)) * o * .05, this.u.uHeat.value = this.state === "chase" ? 1.6 : 1, this.glow.intensity = (this.state === "chase" ? 6 : 3) * (.7 + Math.random() * .3);
  }
  headPos(e = new THREE.Vector3()) {
    return this.head.getWorldPosition(e);
  }
}
