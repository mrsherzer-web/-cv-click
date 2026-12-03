import * as THREE from 'three';
import { rng, dampAngle, damp, clamp } from '../core/utils.js';
import { CAST } from '../game/Cast.js';
import { PLACES, insideFence } from '../world/Layout.js';
import { Character } from '../entities/Character.js';
import { makeLamp } from '../entities/Player.js';
import { oilMesh, batteryMesh, noteMesh, emberMesh } from '../game/Interact.js';
import { T } from './Script.js';
export class Cancelled extends Error {}
const V = (e, t, n) => new THREE.Vector3(e, t, n);
export class Story {
  constructor(e) {
    this.g = e;
    this.flags = {};
    this.waiters = [];
    this.gen = 0;
    this.allowShift = false;
    this.oilDrain = 2.2;
    this.obj = null;
    this.followers = [];
    this.canSkip = false;
    this.respawnEra = 'present';
    this.house = e.world.yiftach;
    this.spots = e.world.spots;
    this.R = rng(7);
    this.buildEchoes();
    this.buildPickups();
    this.keyLight = new THREE.PointLight(16770764, 0, 4.5, 1.5);
    e.scene.add(this.keyLight);
    this.focusId = null;
  }
  wait(e) {
    return new Promise((t, n) =>
      this.waiters.push({
        t: e,
        res: t,
        rej: n,
        gen: this.gen,
      }),
    );
  }
  until(e) {
    return new Promise((t, n) => {
      if (e()) {
        return t();
      }
      this.waiters.push({
        pred: e,
        res: t,
        rej: n,
        gen: this.gen,
      });
    });
  }
  real(e) {
    let t = this.gen;
    return new Promise((n, r) => setTimeout(() => (t === this.gen ? n() : r(new Cancelled())), e));
  }
  async run(e) {
    try {
      await e();
    } catch (e) {
      if (!(e instanceof Cancelled)) {
        console.error(e);
      }
    }
  }
  stop() {
    this.gen++;
    this.chasing = false;
    this._lbId = (this._lbId || 0) + 1;
    for (let e of this.waiters) {
      e.rej(new Cancelled());
    }
    this.waiters = [];
    this.followers = [];
    this.g.camOverride = null;
    this.g.ui.cinematic(false);
    this.g.renderer.fx.uLetterbox.value = 0;
    this.g.monster.deactivate();
    this.g.audio.stopMusic();
    this.g.audio.stopParty();
    for (let e of Object.values(this.g.chars)) {
      e.root.visible = false;
      e.stop();
    }
    for (let e of Object.values(this.echoes)) {
      e.root.visible = false;
    }
    this.g.locks = 0;
    if (this.g.player) {
      this.g.player.locked = false;
    }
  }
  update(e) {
    let t = this.waiters;
    this.waiters = [];
    for (let n of t) {
      if (n.gen !== this.gen) {
        n.rej(new Cancelled());
        continue;
      }
      if (n.t === undefined) {
        if (n.pred()) {
          n.res();
        } else {
          this.waiters.push(n);
        }
      } else {
        n.t -= e;
        if (n.t <= 0) {
          n.res();
        } else {
          this.waiters.push(n);
        }
      }
    }
    let n = this.g.player.pos;
    for (let e of this.followers) {
      let t = Math.hypot(e.position.x - n.x, e.position.z - n.z);
      if (t > 2.8 && (!e.path || (e._repath = (e._repath || 0) - 1) <= 0)) {
        let r = this.g.player.yaw;
        e.walkPath([[n.x + Math.sin(r) * 1.8 + Math.cos(r) * 0.8, n.z + Math.cos(r) * 1.8 - Math.sin(r) * 0.8]], t > 8 ? 4.6 : 2.9);
        e._repath = 20;
      }
      if (t < 2.2) {
        e.stop();
      }
      e.lookAt(this.g.camera.position);
    }
    if (this.focusId && !this.g.camOverride) {
      let t = this.charOf(this.focusId);
      let n = this.g.player;
      if (t) {
        let r = t.headWorld(new THREE.Vector3());
        let i = n.eyePos;
        let a = Math.atan2(-(r.x - i.x), -(r.z - i.z));
        let o = Math.atan2(r.y - i.y, Math.hypot(r.x - i.x, r.z - i.z));
        n.yaw = dampAngle(n.yaw, a, 5, e);
        n.pitch = damp(n.pitch, o, 5, e);
      }
    }
    this._objT = (this._objT || 0) + e;
    if (this._objT > 3) {
      this._objT = 0;
      if (this.flags.stage === 'open' && !this.g.player.locked) {
        this.updateOpenObjective();
      }
    }
    if (this.flags.stage === 'run') {
      let e = PLACES.stoneCircle;
      let t = Math.hypot(this.house.x - e.x, this.house.z - e.z);
      let r = Math.hypot(n.x - e.x, n.z - e.z);
      this.g.world.setDawn(clamp(0.18 + (1 - r / t) * 0.62, 0.18, 0.8));
    }
  }
  get era() {
    return this.g.world.era;
  }
  near(e, t) {
    return () => {
      let n = this.g.player.pos;
      return Math.hypot(n.x - e.x, n.z - e.z) < t && Math.abs(n.y - (e.y ?? n.y)) < 4;
    };
  }
  objective(e, t = null, n = true) {
    this.obj = e
      ? {
          text: e,
          target: t,
        }
      : null;
    this.g.ui.setObjective(e, n);
    this.refreshTasks();
  }
  target() {
    return this.obj?.target || null;
  }
  markers() {
    let e = [];
    if (this.obj?.target) {
      e.push({
        ...this.obj.target,
        color: '#ff7a1f',
      });
    }
    let t = this.flags;
    if (t.stage === 'open') {
      if (t.galTalked && !t.galDone) {
        e.push({
          x: PLACES.fenceGap.x,
          z: PLACES.fenceGap.z,
          color: '#7dff6a',
          label: 'החור בגדר',
        });
      }
      if (!t.galDone) {
        e.push({
          x: PLACES.stoneCircle.x,
          z: PLACES.stoneCircle.z,
          color: '#ffd24a',
        });
      }
      if (!t.omerDone) {
        e.push({
          x: PLACES.shed.x,
          z: PLACES.shed.z,
          color: '#ffd24a',
        });
      }
      if (!t.dolevDone) {
        e.push({
          x: PLACES.court.x,
          z: PLACES.court.z,
          color: '#ffd24a',
        });
      }
    }
    return e;
  }
  refreshTasks() {
    let e = this.flags;
    let t = [];
    if (e.stage === 'open' || e.stage === 'final' || e.stage === 'run') {
      t.push({
        text: T.tasks.gal,
        done: !!e.galDone,
        note: e.galTalked && !e.galDone ? T.objRuins : '',
      });
      t.push({
        text: T.tasks.omer,
        done: !!e.omerDone,
        note: e.omerTalked && !e.omerDone ? (e.plug ? T.objTower : T.objPlug) : '',
      });
      t.push({
        text: T.tasks.yoav,
        done: !!e.dolevDone,
      });
      if (e.embers >= 3) {
        t.push({
          text: T.tasks.final,
          cur: true,
        });
      }
    } else if (this.obj) {
      t.push({
        text: this.obj.text,
        cur: true,
      });
    }
    this.g.ui.setTasks(t);
  }
  async talk(e, t = [], { lockMonster: n = true, scene: r = true } = {}) {
    let i = this.g;
    let a = i.player;
    i.lock(true);
    if (n) {
      i.monster.hold = true;
    }
    let o = this.charOf(t[0]);
    let s = r && !i.camOverride && a.mode !== 'vehicle';
    let c = a.modelPose === 'sit';
    for (let e of t) {
      let t = this.charOf(e);
      if (!t) {
        continue;
      }
      t._pose = t.pose;
      t._yaw = t.yaw;
      let n = t.pose === 'sit' || t.pose === 'sitTalk';
      if (!t.keepPose) {
        if (t.path && s && !n) {
          t.stop();
        }
        if (!t.path) {
          t.faceTowards(a.pos.x, a.pos.z, s);
        }
      }
      let r = new THREE.Vector3();
      t.lookAt(() => a.model.headWorld(r));
    }
    if (o && !c) {
      let e = o.headWorld(new THREE.Vector3());
      a.yaw = Math.atan2(-(e.x - a.pos.x), -(e.z - a.pos.z));
    }
    if (s) {
      this.letterbox(true);
      i.forceBody = true;
      this.keyLight.intensity = 4.5;
    }
    let l = (e) => {
      for (let n of t) {
        let t = this.charOf(n);
        if (!t || t.keepPose) {
          continue;
        }
        let r = t._pose === 'sit' || t._pose === 'sitTalk';
        t.setPose(r ? (n === e.who ? 'sitTalk' : 'sit') : n === e.who ? 'talk' : t._pose || 'idle');
      }
      a.modelPose = c ? (e.who === 'yiftach' ? 'sitTalk' : 'sit') : e.who === 'yiftach' ? 'talk' : null;
      for (let [t, n] of Object.entries(e.pose || {})) {
        if (t === 'yiftach') {
          a.modelPose = n;
        } else {
          this.charOf(t)?.setPose(n);
        }
      }
      if (s) {
        this.frameSpeaker(e.who === 'yiftach' || !this.charOf(e.who) || !t.includes(e.who) ? (e.who === 'yiftach' ? 'yiftach' : t[0]) : e.who, t);
      } else if (e.who !== 'yiftach' && t.includes(e.who)) {
        this.focusId = e.who;
      }
    };
    let u = (e) =>
      e.map((e) => ({
        ...e,
        replies: e.replies ? e.replies.map(u) : undefined,
        do: () => {
          l(e);
          e.do?.();
        },
      }));
    let d = await i.ui.dialogue(u(e));
    for (let e of t) {
      let t = this.charOf(e);
      if (t && !t.keepPose && t._pose) {
        t.setPose(t._pose);
      }
      if (t) {
        t.lookAt(null);
      }
      if (t && (t._pose === 'sit' || t._pose === 'sitTalk') && t._yaw !== undefined) {
        t.face(t._yaw);
      }
    }
    a.modelPose = c ? 'sit' : null;
    this.focusId = null;
    if (s) {
      i.camOverride = null;
      i.forceBody = false;
      this.keyLight.intensity = 0;
      this.letterbox(false);
      this.endShot();
    }
    i.monster.hold = false;
    i.lock(false);
    if (i.state !== 'play') {
      throw new Cancelled();
    }
    return d;
  }
  frameSpeaker(e, t) {
    let n = this.g;
    let r = n.player;
    let i = e === 'yiftach';
    let a = i ? r.model : this.charOf(e);
    if (!a) {
      return;
    }
    let o = i ? this.charOf(t[0]) : r.model;
    let s = Math.random() < 0.5 ? 1 : -1;
    let c = new THREE.Quaternion();
    let l = new THREE.Vector3();
    n.camOverride = () => {
      let e = a.headWorld(new THREE.Vector3());
      a.head.getWorldQuaternion(c);
      l.set(0, 0, 1).applyQuaternion(c);
      let t = new THREE.Vector3(l.x, 0, l.z);
      if (t.lengthSq() < 0.01) {
        t.set(Math.sin(a.yaw), 0, Math.cos(a.yaw));
      }
      t.normalize();
      if (o) {
        let n = o.headWorld(new THREE.Vector3());
        let r = new THREE.Vector3(n.x - e.x, 0, n.z - e.z);
        if (r.lengthSq() > 0.01 && r.normalize().dot(t) > 0.2) {
          t.lerp(r, 0.35).normalize();
        }
      }
      t.applyAxisAngle(new THREE.Vector3(0, 1, 0), s * 0.28);
      let r = 1.35;
      let i = n.world.colliders.raycast(e.x, e.z, t.x, t.z, r + 0.2, e.y);
      r = Math.max(0.5, Math.min(r, i - 0.15));
      let u = n.time;
      n.camera.position.set(e.x + t.x * r, e.y + 0.03 + Math.sin(u * 0.9) * 0.008, e.z + t.z * r);
      n.camera.lookAt(e.x, e.y - 0.02, e.z);
      n.camera.fov = Math.min(80, (Math.atan((1.35 / r) * Math.tan((Math.PI * 18) / 180)) * 2 * 180) / Math.PI);
      n.camera.updateProjectionMatrix();
      this.keyLight.position.copy(n.camera.position).add(new THREE.Vector3(0, 0.35, 0));
    };
  }
  charOf(e) {
    return this.g.chars[e];
  }
  say(e, t = null, n = 3600) {
    return this.g.ui.subtitle(e, t, n, false);
  }
  narr(e, t = 5200) {
    return this.g.ui.subtitle(e, 'gal', t, true);
  }
  async card(e, t = '', n = {}) {
    this.g.lock(true);
    await this.g.ui.titleCard(e, t, n);
    this.g.lock(false);
  }
  msg(e, t = true) {
    this.g.ui.addMessage(e, t);
  }
  checkpoint(e, t, n) {
    this.flags.checkpoint = e;
    this.g.checkpoint(e, t.x, t.y ?? this.g.world.groundAt(t.x, t.z, 100), t.z, n ?? this.g.player.yaw);
  }
  houseYaw(e = 0) {
    return this.house.rot + e;
  }
  placeChar(e, t, n, r = 'idle') {
    let i = this.charOf(e);
    i.stop();
    i.present = true;
    i.root.visible = this.era !== 'past';
    i.frozen = false;
    i.setPosition(t.x, t.y ?? this.g.world.groundAt(t.x, t.z, 100), t.z);
    i.face(n, true);
    i.setPose(r);
    i.lookAt(null);
    return i;
  }
  hideChars(...e) {
    for (let t of e) {
      let e = this.charOf(t);
      e.root.visible = false;
      e.present = false;
      e.stop();
    }
  }
  shot(e, t, n = 2, { fovFrom: r = 50, fovTo: i = 50, ease: a = true } = {}) {
    let o = this.g;
    let s = Array.isArray(e) ? e[0] : e;
    let c = Array.isArray(e) ? e[1] : e;
    let l = Array.isArray(t) ? t[0] : t;
    let u = Array.isArray(t) ? t[1] : t;
    let d = 0;
    o.camOverride = (e) => {
      d = Math.min(n, d + e);
      let t = d / n;
      if (a) {
        t = t * t * (3 - t * 2);
      }
      let f = s.clone().lerp(c, t);
      let p = l.clone().lerp(u, t);
      o.camera.position.copy(f);
      o.camera.lookAt(p);
      o.camera.fov = r + (i - r) * t;
      o.camera.updateProjectionMatrix();
    };
    return this.wait(n);
  }
  endShot() {
    this.g.camOverride = null;
    this.g.camera.fov = this.g.settings.get('fov');
    this.g.camera.updateProjectionMatrix();
  }
  letterbox(e) {
    let t = this.g.renderer.fx;
    let n = +!!e;
    let r = (this._lbId = (this._lbId || 0) + 1);
    let i = () => {
      if (r === this._lbId) {
        t.uLetterbox.value = damp(t.uLetterbox.value, n, 6, 0.016);
        if (Math.abs(t.uLetterbox.value - n) > 0.01) {
          requestAnimationFrame(i);
        } else {
          t.uLetterbox.value = n;
        }
      }
    };
    i();
    this.g.ui.cinematic(e);
  }
  async fadeOut(e = 800) {
    let t = this.g.renderer.fx;
    let n = Math.max(1, Math.round(e / 16));
    for (let e = 0; e <= n; e++) {
      t.uFade.value = e / n;
      await this.real(16);
    }
  }
  async fadeIn(e = 800) {
    let t = this.g.renderer.fx;
    let n = Math.max(1, Math.round(e / 16));
    for (let e = n; e >= 0; e--) {
      t.uFade.value = e / n;
      await this.real(16);
    }
  }
  buildEchoes() {
    let e = this.house;
    let t = this.g;
    let n = 0.45;
    let r = (n, r, i, a, o, s) => {
      let c = new Character(CAST[n], t.cast.faces[n], {
        world: t.world,
      });
      let l = e.W3(r, i, a);
      c.setPosition(l.x, l.y, l.z);
      c.face(e.rot + o, true);
      c.setPose(s);
      for (let e = 0; e < 40; e++) {
        c.animate(1 / 30);
        c.time += 1 / 30;
      }
      c.noGround = true;
      c.frozen = true;
      c.setEcho(true);
      c.root.visible = false;
      t.scene.add(c.root);
      return c;
    };
    this.echoes = {
      yoav: r('yoav', 4.6, n, -8.7, 0, 'scared'),
      dolev: r('dolev', -0.6, n, -9.4, 0.4, 'film'),
      omer: r('omer', 1.6, n, -7, Math.PI - 0.4, 'scared'),
      gal: r('gal', 2.2, 0, 12.6, Math.PI * 0.9, 'angry'),
      yiftach: r('yiftach', -2, 0.06, -1.6, -Math.PI / 2 - 0.3, 'hold'),
    };
    let i = makeLamp();
    i.scale.setScalar(1.2);
    i.userData.flame.material.uniforms.uColor.value.set(0.35, 0.6, 1.6);
    this.echoes.yiftach.arms[0].hand.add(i);
    i.position.set(0, -0.08, 0.06);
  }
  buildPickups() {
    let e = this.g;
    let t = e.world;
    let n = e.interact;
    let r = this.spots;
    let i = (n, r, i, a = null) => {
      let o = a ?? t.groundAt(r, i, 100, 0.2);
      n.position.set(r, o + 0.02, i);
      e.scene.add(n);
      return o;
    };
    [
      [r.groceryDoor.x - 2, r.groceryDoor.z + 1],
      [PLACES.shed.x + 2, PLACES.shed.z + 1],
      [PLACES.lookout.x + 6, PLACES.lookout.z - 4],
      [PLACES.youthClub.x - 4, PLACES.youthClub.z - 6],
      [PLACES.playground.x + 5, PLACES.playground.z - 4],
      [PLACES.matnas.x - 11, PLACES.matnas.z + 4],
      [PLACES.synagogue.x - 5, PLACES.synagogue.z + 7],
      [PLACES.gate.x - 6, PLACES.gate.z + 3],
      [PLACES.waterTower.x + 4, PLACES.waterTower.z + 6],
      [PLACES.ruins.x + 9, PLACES.ruins.z - 6],
      [this.house.x + 9, this.house.z - 14],
      [-150, -6],
      [140, 108],
      [6, -175],
      [-100, 98],
      [118, -112],
    ].forEach(([t, r], a) => {
      let o = oilMesh();
      i(o, t, r);
      n.add({
        id: 'oil' + a,
        pos: o.position.clone().add(V(0, 0.3, 0)),
        mesh: o,
        era: 'present',
        once: true,
        prompt: 'קח שמן זית (לנר)',
        onUse: () => {
          e.player.oil = Math.min(100, e.player.oil + 40);
          e.audio.pickup('oil');
          e.ui.toast('🫒 <b>שמן זית</b> — הנר התמלא (+40%)');
        },
      });
    });
    [
      [r.groceryDoor.x + 1, r.groceryDoor.z + 2],
      [PLACES.matnas.x - 10, PLACES.matnas.z - 3],
      [PLACES.court.x + 6, PLACES.court.z - 14],
      [PLACES.busStop.x, PLACES.busStop.z],
      [PLACES.lookout.x + 2, PLACES.lookout.z + 8],
      [-60, 160],
      [170, -40],
      [-170, -110],
    ].forEach(([t, r], a) => {
      let o = batteryMesh();
      i(o, t, r);
      n.add({
        id: 'batt' + a,
        pos: o.position.clone().add(V(0, 0.2, 0)),
        mesh: o,
        era: 'present',
        once: true,
        prompt: 'קח סוללה ניידת',
        onUse: () => {
          e.player.battery = Math.min(100, e.player.battery + 50);
          e.audio.pickup();
          e.ui.toast('🔋 <b>סוללה ניידת</b> — הטלפון נטען (+50%)');
        },
      });
    });
    let a = {
      waterTower: [PLACES.waterTower.x - 4, PLACES.waterTower.z + 5],
      grocery: [r.groceryDoor.x - 4, r.groceryDoor.z + 3],
      playground: [PLACES.playground.x - 3, PLACES.playground.z + 5],
      busStop: [PLACES.busStop.x + 1, PLACES.busStop.z],
      synagogue: [PLACES.synagogue.x + 3, PLACES.synagogue.z + 7.5],
      shed: [PLACES.shed.x - 2, PLACES.shed.z - 1.5],
    };
    this.flags.notes = this.flags.notes || [];
    for (let t of T.notes) {
      let [r, o] = a[t.place];
      let s = noteMesh();
      i(s, r, o);
      n.add({
        id: t.id,
        pos: s.position.clone().add(V(0, 0.2, 0)),
        mesh: s,
        era: 'present',
        once: true,
        prompt: 'קרא פתק',
        onUse: async () => {
          e.audio.pickup();
          if (!this.flags.notes.includes(t.id)) {
            this.flags.notes.push(t.id);
          }
          e.input.exitLock();
          await e.ui.viewer({
            note: t.text,
            sig: t.sig,
            caption: `פתק ${this.flags.notes.length} מתוך ${T.notes.length}`,
          });
          if (!e.touch) {
            e.input.requestLock();
          }
        },
      });
    }
    n.add({
      id: 'fridge',
      pos: () => r.fridge.clone().add(V(0.4, 1.3, 0)),
      radius: 2.4,
      era: 'any',
      prompt: 'הסתכל על התמונות במקרר',
      enabled: () => this.flags.stage !== 'prologue-cut',
      onUse: async () => {
        e.input.exitLock();
        let t = this.era === 'present';
        let n = e.cast.polaroidUrls.map((e) => e.url);
        await e.ui.viewer({
          imgs: n.slice(0, 4),
          caption: t ? T.fridgePresent : T.fridgePast,
        });
        if (!e.touch) {
          e.input.requestLock();
        }
        if (!this.flags.photosAdded) {
          this.flags.photosAdded = true;
          for (let t of e.cast.polaroidUrls) {
            e.ui.addPhoto(t.url, '');
          }
        }
      },
    });
    let o = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.016, 0.07, 8),
      new THREE.MeshStandardMaterial({
        color: 14606046,
        metalness: 0.8,
        roughness: 0.3,
        emissive: 4465152,
        emissiveIntensity: 0.6,
      }),
    );
    o.rotation.z = Math.PI / 2;
    o.position.copy(r.sparkPlug).add(V(0, 0.04, 0));
    e.scene.add(o);
    o.visible = false;
    this.plugMesh = o;
    n.add({
      id: 'plug',
      pos: () => r.sparkPlug.clone().add(V(0, 0.1, 0)),
      radius: 2.2,
      era: 'past',
      prompt: T.plugPrompt,
      enabled: () => this.flags.omerTalked && !this.flags.plug,
      onUse: () => {
        this.flags.plug = true;
        this.flags.lastQuest = 'omer';
        o.visible = false;
        e.audio.pickup();
        e.ui.toast(`🔧 <b>המצת של עומר</b> — ${T.plugGot}`, 5000);
        this.objective(T.objPlugBack, {
          x: PLACES.shed.x,
          z: PLACES.shed.z,
        });
        e.save();
      },
    });
    n.add({
      id: 'vespa',
      pos: () => e.vespa.pos.clone().add(V(0, 0.8, 0)),
      radius: 2.4,
      era: 'present',
      prompt: 'עלה על הווספה של עומר',
      enabled: () => this.flags.vespaKey && !e.vespa.riding,
      onUse: () => {
        e.vespa.mount();
        e.ui.hintKeys('<kbd>W</kbd>/<kbd>S</kbd> גז ובלם · <kbd>A</kbd>/<kbd>D</kbd> היגוי · <kbd>E</kbd> לרדת');
      },
    });
    this.emberMeshes = {};
    let s = (t, r, i, a, o = 2) => {
      let s = emberMesh();
      s.position.copy(r);
      e.scene.add(s);
      s.visible = false;
      this.emberMeshes[t] = s;
      n.add({
        id: t,
        pos: () => s.position,
        mesh: s,
        era: 'present',
        radius: o,
        prompt: 'קח את הגחלת',
        spin: 1.2,
        bob: 0.08,
        baseY: r.y,
        enabled: () => i() && !this.flags[t],
        onUse: () => {
          this.flags[t] = true;
          s.visible = false;
          this.addEmber();
          a?.();
        },
      });
    };
    let c = r.cistern;
    s(
      'emberRuins',
      V(c.x + 0.2, c.y + 0.35, c.z + 0.1),
      () => this.flags.galTalked,
      () => this.onRuinsEmber(),
      3.4,
    );
    let l = r.waterTowerTop;
    s(
      'emberTower',
      V(l.x, l.y + 0.35, l.z),
      () => this.flags.vespaKey,
      () => this.onTowerEmber(),
    );
    this.plugMesh.userData.era = 'past';
  }
  addEmber() {
    let e = this.flags;
    e.embers = (e.embers || 0) + 1;
    e.showEmbers = true;
    this.g.audio.pickup('ember');
    this.g.vibrate([40, 30, 120]);
    this.g.ui.toast(`🔥 <b>גחלת ${e.embers} מתוך 3</b>`, 4500);
    this.g.player.oil = Math.min(100, this.g.player.oil + 30);
    this.g.save();
  }
  onEra(e) {
    let t = e === 'past';
    for (let e of Object.values(this.echoes)) {
      e.root.visible = t && this.flags.stage !== 'prologue' && this.flags.stage !== 'prologue-cut';
    }
    for (let t of Object.values(this.g.chars)) {
      if (t.eraHome) {
        t.root.visible = e === 'present' && !!t.present;
      }
    }
    this.plugMesh.visible = t && this.flags.omerTalked && !this.flags.plug;
    for (let [e, n] of Object.entries(this.emberMeshes)) {
      n.visible = !t && !this.flags[e] && (e === 'emberRuins' ? this.flags.galTalked : this.flags.vespaKey);
    }
  }
  onShift(e) {
    if (e && !this.flags.seenPast) {
      this.flags.seenPast = true;
    }
  }
  onRespawn(e) {
    if (this.onRespawnHook) {
      this.onRespawnHook(e);
    }
  }
  onChase() {
    if (!this.flags.chaseHint) {
      this.flags.chaseHint = true;
      this.g.ui.toast(`<b>הוא ראה אותך.</b> ${T.monsterHint}`, 7000);
    }
  }
  begin(e, t = null) {
    this.stop();
    this.gen++;
    let n = this.g;
    this.flags = {
      notes: [],
    };
    n.ui.chat = [];
    n.ui.photos = [];
    n.player.battery = 100;
    n.player.oil = 100;
    n.player.setLamp(false);
    n.player.flashlightOn = false;
    n.player.nv = false;
    n.renderer.fx.uFade.value = 1;
    n.world.setDawn(0);
    let r = e?.flags?.stage;
    if (e && (r === 'prologue' || r === 'prologue-cut')) {
      e = null;
    }
    if (e && r === 'ch1') {
      this.flags.notes = e.flags.notes || [];
      for (let t of e.chat || []) {
        n.ui.chat.push(t);
      }
      this.run(async () => {
        n.enterPlay();
        await this.chapter1();
      });
      return;
    }
    if (e && e.flags) {
      this.flags = {
        ...e.flags,
        notes: e.flags.notes || [],
      };
      for (let t of e.chat || []) {
        n.ui.chat.push(t);
      }
      n.player.battery = e.battery ?? 80;
      n.player.oil = e.oil ?? 80;
      n.clock = e.clock ?? 12000;
      for (let e of this.flags.notes) {
        n.interact.remove(e);
      }
      if (this.flags.emberRuins) {
        n.interact.remove('emberRuins');
      }
      if (this.flags.emberTower) {
        n.interact.remove('emberTower');
      }
      this.run(() => this.resumeOpen(e));
    } else if (t) {
      this.run(() => this.jumpTo(t));
    } else {
      this.run(() => this.prologue());
    }
  }
  async jumpTo(e) {
    let t = this.g;
    let n = this.house;
    let r = this.spots;
    let i = this.flags;
    t.enterPlay();
    t.date = '08.08.2024';
    if (e === 'gather') {
      i.stage = 'prologue';
      t.setEra('prologue');
      t.monster.deactivate();
      this.allowShift = false;
      this.respawnEra = 'prologue';
      t.clock = 85920;
      t.audio.setMode('prologue');
      t.audio.startParty(r.speaker.x, r.speaker.y, r.speaker.z);
      this.placeChar('yoav', n.W3(4.6, 0.45, -8.7), n.rot, 'bar');
      this.placeChar('dolev', n.W3(0.4, 0.45, -9.5), n.rot + 0.3, 'dance');
      let e = this.placeChar('omer', n.W3(-1.4, 0.45, -8), n.rot + Math.PI * 0.55, 'film');
      e.eraHome = null;
      let a = n.W3(1.5, 0.45, -6);
      t.player.setPosition(a.x, a.y, a.z, n.rot);
      i.cups = true;
      t.renderer.fx.uFade.value = 0;
      await this.prologueGather();
      return;
    }
    if (e === 'ch1') {
      t.renderer.fx.uFade.value = 0;
      await this.chapter1();
      return;
    }
    t.setEra('present');
    t.audio.setMode('present');
    t.player.setLamp(true, 'blue');
    t.clock = 13200;
    t.renderer.fx.uFade.value = 0;
    if (e === 'finale' || e === 'ending') {
      Object.assign(i, {
        galTalked: true,
        omerTalked: true,
        yoavTalked: true,
        plug: true,
        vespaKey: true,
        emberRuins: true,
        emberTower: true,
        emberDolev: true,
        galDone: true,
        omerDone: true,
        dolevDone: true,
        embers: 3,
      });
    }
    let a = PLACES.stoneCircle;
    let o = {
      open: [n.spots.gate.x, n.spots.gate.z],
      gal: [a.x + 3, a.z - 6],
      omer: [PLACES.shed.x, PLACES.shed.z + 4],
      yoav: [PLACES.court.x + 1, PLACES.court.z - 9],
      finale: [n.spots.gate.x, n.spots.gate.z],
      ending: [a.x + 1, a.z + 1],
    };
    let [s, c] = o[e] || o.open;
    t.player.setPosition(s, t.world.groundAt(s, c, 100), c, t.player.yaw);
    if (e === 'ending') {
      i.stage = 'run';
      this.setupFriends();
      this.monsterActive = true;
      t.monster.activate(a.x + 20, a.z);
      await this.ending();
      return;
    }
    await this.openWorld(true);
  }
  async prologue() {
    let e = this.g;
    let t = this.house;
    let n = this.spots;
    this.flags.stage = 'prologue';
    e.enterPlay();
    e.setEra('prologue');
    e.monster.deactivate();
    this.allowShift = false;
    e.clock = 81782;
    e.date = '08.08.2024';
    this.respawnEra = 'prologue';
    let r = n.groceryDoor;
    e.player.setPosition(
      r.x,
      r.y ?? e.world.groundAt(r.x, r.z, 100),
      r.z,
      this.yawTo(r, {
        x: -4,
        z: 34,
      }),
    );
    e.player.flashlightOn = false;
    e.lock(true);
    await e.ui.titleCard(T.date[0], T.date[1], {
      hold: 2200,
    });
    await e.ui.titleCard(T.tagline1, '', {
      hold: 1800,
    });
    e.audio.setMode('prologue');
    e.audio.startParty(n.speaker.x, n.speaker.y, n.speaker.z);
    await this.fadeIn(1200);
    e.lock(false);
    this.checkpoint('grocery', V(r.x, r.y, r.z), e.player.yaw);
    for (let e of T.chatStart) {
      this.msg(e, false);
    }
    e.ui.toast(`📱 3 הודעות חדשות בקבוצה <b>החבר׳ה 🔥</b> — ${e.touch ? 'כפתור 📱' : '<b>Tab</b>'} לפתיחה`, 6000);
    e.ui.hintKeys(
      e.touch
        ? 'ג׳ויסטיק — הליכה · גרירה — מבט · 📱 — טלפון'
        : '<kbd>W A S D</kbd> הליכה · <kbd>עכבר</kbd> מבט · <kbd>Shift</kbd> ריצה · <kbd>F</kbd> פנס · <kbd>Tab</kbd> טלפון',
      10000,
    );
    let i = t.spots.gate;
    this.objective(T.objHome, {
      x: i.x,
      z: i.z,
    });
    this.placeChar('yoav', t.W3(4.6, 0.45, -8.7), t.rot, 'bar');
    this.placeChar('dolev', t.W3(0.4, 0.45, -9.5), t.rot + 0.3, 'dance');
    this.hideChars('gal');
    let a = e.world.omerGate;
    let o = this.placeChar('omer', V(a.x, a.y, a.z), a.rot, 'peek');
    o.eraHome = null;
    let s = () => Math.hypot(e.player.pos.x - a.x, e.player.pos.z - a.z);
    let c = false;
    let l = false;
    this.run(async () => {
      await this.until(() => c || s() < 11);
      if (!c) {
        o.faceTowards(e.player.pos.x, e.player.pos.z);
        o.lookAt(e.camera.position);
        e.audio.tone(880, 0.08, {
          vol: 0.05,
        });
        this.say('פססט! יפתח!', 'omer', 2000);
        await this.until(() => c || s() < 4.5);
        if (!c) {
          await this.talk(T.omerGate, ['omer']);
          l = true;
          if (!c) {
            e.ui.toast(T.omerFollow, 2500);
            o.setPose('idle');
            o.walkPath([[a.x + a.outward.x * 2.2, a.z + a.outward.z * 2.2]], 1.6);
            await this.wait(1.2);
            if (!c) {
              this.followers.push(o);
            }
          }
        }
      }
    });
    await this.until(() => this.atHome() && !e.player.locked);
    c = true;
    this.followers = [];
    e.clock = Math.max(e.clock, 85260);
    this.objective(T.objCups, t.spots.yoavBar);
    let u = Math.hypot(o.position.x - i.x, o.position.z - i.z) < 25;
    if (l && u) {
      o.walkPath(
        this.housePath([
          [9.6, 9.5],
          [9.6, -12.4],
          [5, -12.6],
          [5, -10.6],
          [-1.4, -8],
        ]),
        2.4,
        () => {
          o.setPose('film');
          o.face(t.rot + Math.PI * 0.55);
        },
      );
    } else {
      o.lookAt(null);
      this.placeChar('omer', t.W3(-1.4, 0.45, -8), t.rot + Math.PI * 0.55, 'film');
      if (!l) {
        e.ui.toast(T.omerFirst, 3500);
      }
    }
    let d = this.charOf('yoav');
    this.charOf('dolev');
    this.addPartyTalks();
    await this.until(() => this.near(d.position, 2.6)());
    await this.talk(T.yoavCups, ['yoav']);
    this.flags.cups = true;
    e.audio.pickup();
    this.objective(T.objWaitGal, t.spots.deckCenter);
    await this.wait(9);
    await this.prologueGather();
  }
  async prologueGather() {
    let e = this.g;
    let t = this.house;
    let n = this.spots;
    let r = this.charOf('yoav');
    let i = this.charOf('dolev');
    let a = this.placeChar('gal', t.W3(2, 0, 18), t.rot + Math.PI, 'idle');
    let o = makeLamp();
    a.arms[0].hand.add(o);
    o.position.set(0, -0.08, 0.06);
    o.userData.flame.visible = false;
    this.galLamp = o;
    this.say('ערב טוב קציר!', 'gal', 2200);
    let s = t.W3(1, 0.45, -8.2);
    a.walkPath(
      this.housePath([
        [2, 12],
        [9.6, 9.5],
        [9.6, -12.4],
        [5, -12.6],
        [5, -10.6],
        [1, -8.6],
      ]),
      2,
    );
    let c = e.time;
    await this.until(() => !a.path || e.time - c > 30);
    if (a.path) {
      a.stop();
      let e = t.W3(1, 0.45, -8.6);
      a.setPosition(e.x, e.y, e.z);
    }
    a.faceTowards(e.player.pos.x, e.player.pos.z);
    a.setPose('hold');
    this.removePartyTalks();
    let l = t.W3(-0.6, 0.45, -6.6);
    e.player.setPosition(l.x, l.y, l.z, this.yawTo(l, s));
    r.setPose('idle');
    i.setPose('idle');
    i.faceTowards(s.x, s.z);
    await this.talk(T.galArrives, ['gal', 'dolev', 'yoav']);
    let u = () => {
      e.shake(0.6);
      e.vibrate([60]);
      e.audio.burst(0.15, {
        freq: 300,
        q: 0.6,
        vol: 0.35,
      });
    };
    let d = [
      {
        ...T.fight[0],
        pose: {
          yiftach: 'angry',
          gal: 'angry',
        },
      },
      {
        ...T.fight[1],
        pose: {
          gal: 'push',
          yiftach: 'push',
        },
        do: u,
      },
      {
        ...T.fight[2],
        pose: {
          yoav: 'scared',
          gal: 'angry',
          yiftach: 'angry',
        },
      },
      {
        ...T.fight[3],
        pose: {
          dolev: 'film',
        },
      },
      {
        ...T.fight[4],
        pose: {
          omer: 'film',
        },
      },
      {
        ...T.fight[5],
        pose: {
          gal: 'push',
          yiftach: 'idle',
        },
        do: u,
      },
    ];
    await this.talk(d, ['gal', 'yoav', 'dolev', 'omer']);
    o.parent.remove(o);
    let f = makeLamp();
    f.scale.setScalar(1.25);
    f.position.copy(n.coffeeTable).add(V(0, 0.02, 0));
    f.rotation.y = t.rot + 1.2;
    f.userData.flame.visible = false;
    e.scene.add(f);
    this.tableLamp = f;
    a.setPose('idle');
    e.ui.toast(T.galLeaves, 3000);
    e.audio.burst(0.2, {
      freq: 200,
      q: 0.5,
      vol: 0.4,
      delay: 3,
    });
    a.walkPath(
      this.housePath([
        [5, -10.6],
        [5, -12.6],
        [9.6, -12.4],
        [9.6, 9.5],
        [2, 12],
        [2, 20],
      ]),
      3,
      () => {
        a.root.visible = false;
      },
    );
    r.setPose('bar');
    i.setPose('idle');
    this.flags.stage = 'prologue';
    this.objective(T.objLight, {
      x: n.coffeeTable.x,
      z: n.coffeeTable.z,
      y: n.coffeeTable.y,
    });
    this.addPartyTalks(true);
    let p = false;
    e.interact.add({
      id: 'lightLamp',
      pos: () => n.coffeeTable.clone().add(V(0, 0.15, 0)),
      radius: 2.4,
      era: 'prologue',
      prompt: T.lightPrompt,
      once: true,
      onUse: () => {
        p = true;
      },
    });
    await this.until(() => p);
    this.removePartyTalks();
    await this.explosion();
    await this.chapter1();
  }
  houseLocal(e) {
    let t = this.house;
    let n = Math.cos(t.rot);
    let r = Math.sin(t.rot);
    let i = e.x - t.x;
    let a = e.z - t.z;
    return {
      lx: i * n - a * r,
      lz: i * r + a * n,
    };
  }
  atHome(e = this.g.player.pos) {
    let { lx: t, lz: n } = this.houseLocal(e);
    return Math.abs(t) < 12.5 && n > -17.5 && n < 13.5;
  }
  housePath(e) {
    return e.map(([e, t]) => {
      let n = this.house.W3(e, 0, t);
      return [n.x, n.z];
    });
  }
  yawTo(e, t) {
    return Math.atan2(-(t.x - e.x), -(t.z - e.z));
  }
  addPartyTalks(e = false) {
    let t = this.g;
    for (let n of ['yoav', 'dolev', 'omer']) {
      let r = this.charOf(n);
      t.interact.add({
        id: 'party-' + n,
        pos: () => r.position.clone().add(V(0, 1.5, 0)),
        radius: 2.6,
        era: 'prologue',
        prompt: `דבר עם ${CAST[n].short}`,
        enabled: () => r.root.visible && (n !== 'yoav' || this.flags.cups || e),
        onUse: () =>
          this.run(async () => {
            let t = e ? T.beforeLight[n] : n === 'dolev' ? T.dolevParty : n === 'omer' ? T.omerParty : T.yoavCups;
            await this.talk(t, [n]);
          }),
      });
    }
  }
  removePartyTalks() {
    for (let e of ['yoav', 'dolev', 'omer']) {
      this.g.interact.remove('party-' + e);
    }
  }
  async explosion() {
    let e = this.g;
    let t = this.house;
    let n = e.renderer.fx;
    this.spots;
    e.lock(true);
    this.flags.stage = 'prologue-cut';
    e.player.flashlightOn = false;
    e.clock = 86282;
    this.tableLamp.visible = false;
    e.player.setLamp(true, 'blue');
    e.player.oil = 100;
    e.ui.setObjective('');
    e.audio.stopParty(true);
    e.audio.whisper(-0.6);
    await this.wait(0.9);
    e.audio.whisper(0.7);
    n.uSaturation.value = 0.3;
    e.audio.heartbeat(1);
    await this.wait(0.7);
    e.audio.heartbeat(1);
    n.uGlitch.value = 0.5;
    e.audio.glitch();
    await this.wait(0.6);
    n.uGlitch.value = 0;
    e.audio.explosion();
    e.vibrate([400, 100, 600]);
    let r = e.time;
    let i = e.camera.position.clone();
    e.camOverride = () => {
      let a = e.time - r;
      t.animateExplosion(a);
      e.camera.position.copy(i).add(V((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3));
      n.uWhite.value = clamp(a * 1.4, 0, 1);
    };
    e.shake(2);
    await this.wait(1.4);
    e.camOverride = null;
    n.uWhite.value = 0;
    n.uFade.value = 1;
    n.uSaturation.value = 0.86;
    t.setFrozenExplosion(false);
    e.ui.embers(true);
    await e.ui.titleCard('הבית השרוף', 'של יפתח', {
      style: 'fire',
      hold: 3600,
      fadeIn: 1200,
      fadeOut: 1400,
    });
    e.ui.embers(false);
    await e.ui.titleCard(T.tagline2, '', {
      hold: 1600,
    });
    this.hideChars('yoav', 'dolev', 'omer', 'gal');
    e.lock(false);
  }
  async chapter1() {
    let e = this.g;
    let t = this.spots;
    let n = this.house;
    this.flags.stage = 'ch1';
    this.respawnEra = 'present';
    e.lock(true);
    e.setEra('present');
    e.clock = 11580;
    e.audio.setMode('present');
    e.player.setLamp(true, 'blue');
    e.player.oil = 100;
    let r = t.wakeUp;
    e.player.setPosition(r.x, r.y, r.z, n.rot + Math.PI * 0.85, -0.2);
    await e.ui.titleCard(T.ch1[0], T.ch1[1], {
      style: 'chapter',
      hold: 2200,
    });
    let i = e.time;
    e.camOverride = () => {
      let t = Math.min(1, (e.time - i) / 3.2);
      let n = t * t * (3 - t * 2);
      e.camera.position.set(r.x, r.y + 0.25 + n * 1.38, r.z);
      e.camera.rotation.set((1 - n) * -0.9 + n * -0.15, e.player.yaw, (1 - n) * 0.6, 'YXZ');
      e.renderer.fx.uFade.value = 1 - Math.min(1, t * 1.6);
    };
    this.narr(T.narrIntro, 5600);
    await this.wait(3.3);
    e.camOverride = null;
    e.renderer.fx.uFade.value = 0;
    await this.wait(2.3);
    this.narr(T.narrWake, 4500);
    e.player.flashlightOn = true;
    e.audio.click?.(0.5);
    e.lock(false);
    e.ui.hintKeys(
      e.touch ? '🔦 — פנס · 📸 — פלאש · NV — ראיית לילה' : '<kbd>F</kbd> פנס · <kbd>N</kbd> ראיית לילה · <kbd>C</kbd> התכופפות · <kbd>V</kbd> מצלמה',
      9000,
    );
    this.objective(T.objExit, n.spots.gate);
    this.checkpoint('burnt-house', V(r.x, r.y, r.z), e.player.yaw);
    this.run(async () => {
      await this.wait(6);
      for (let e of T.chatAfter) {
        this.msg(e, !e.sys);
        await this.wait(2.2);
      }
    });
    await this.until(() => {
      let t = e.player.pos;
      let r = n.spots.gate;
      return Math.hypot(t.x - r.x, t.z - r.z) < 4 || !this.atHome();
    });
    let a = this.sightingSpot();
    let o = e.world.streetLights;
    let s = a.lamp;
    if (s) {
      s.era.present = 1;
      s.level = 1;
      s.flicker = 1;
      o._writeLevels(true);
    }
    e.monster.u.uHeat.value = 2.2;
    e.monster.activate(a.x, a.z);
    e.monster.state = 'scripted';
    e.monster.speed = 0;
    e.monster.yaw = Math.atan2(e.player.pos.x - a.x, e.player.pos.z - a.z);
    e.monster.root.rotation.y = e.monster.yaw;
    let c = e.time;
    await this.until(() => {
      let t = e.monster.pos;
      let n = e.camera;
      let r = V(0, 0, 0);
      n.getWorldDirection(r);
      return (
        V(t.x - n.position.x, t.y + 1.8 - n.position.y, t.z - n.position.z)
          .normalize()
          .dot(r) > 0.82 || e.time - c > 14
      );
    });
    e.audio.stinger();
    e.vibrate([120]);
    await this.wait(2.4);
    for (let t = 0; t < 30; t++) {
      e.monster.u.uDissolve.value = t / 30;
      await this.wait(0.03);
    }
    e.monster.deactivate();
    e.monster.u.uDissolve.value = 0;
    e.monster.u.uHeat.value = 1;
    if (s) {
      s.era.present = 0;
      s.level = 0;
      s.flicker = 0;
      s.cur = 0;
      o._writeLevels(true);
      e.audio.burst(0.08, {
        freq: 2400,
        q: 1.5,
        vol: 0.25,
      });
    }
    this.narr(T.narrSighting, 5200);
    await this.wait(5.5);
    e.ui.toast(T.lampPull, 4000);
    this.allowShift = true;
    this.objective(e.touch ? T.objShiftTouch : T.objShift, null);
    e.ui.hintKeys(e.touch ? '⌛ — קפיצה בזמן' : '<kbd>Q</kbd> — קפיצה בזמן', 12000);
    await this.until(() => this.era === 'past');
    this.oilDrain = 1.1;
    e.ui.toast(T.frozenToast, 6000);
    await this.wait(1.2);
    this.narr(T.narrFrozen, 7000);
    this.objective(T.objBack, null);
    await this.wait(6);
    await this.until(() => this.era === 'present');
    this.oilDrain = 2.2;
    this.narr(T.narrBack, 4200);
    await this.openWorld(true);
  }
  sightingSpot() {
    let e = this.house.spots.gate;
    let t = this.g.world;
    let n = null;
    for (let r of t.streetLights.lamps) {
      if (r.kind !== 'street') {
        continue;
      }
      let i = Math.hypot(r.x - e.x, r.z - e.z);
      if (!(i < 22) && !(i > 42) && !(r.z > e.z)) {
        if (t.colliders.lineOfSight(e.x, e.z, r.x, r.z, t.hm.heightAt(e.x, e.z) + 1.6) && (!n || Math.abs(i - 32) < Math.abs(n.d - 32))) {
          n = {
            x: r.x,
            z: r.z,
            d: i,
            lamp: r,
          };
        }
      }
    }
    if (n) {
      return n;
    }
    for (let t of this.g.nav.nodes) {
      let r = Math.hypot(t.x - e.x, t.z - e.z);
      if (r > 26 && r < 40 && t.z < e.z && (!n || Math.abs(r - 32) < Math.abs(n.d - 32))) {
        n = {
          ...t,
          d: r,
        };
      }
    }
    return (
      n || {
        x: e.x + 5,
        z: e.z - 30,
      }
    );
  }
  async openWorld(e) {
    let t = this.g;
    let n = this.flags;
    n.stage = 'open';
    this.allowShift = true;
    this.respawnEra = 'present';
    if (e) {
      this.objective(T.objFriends, null);
      t.ui.toast(`📱 המשימות והמפה בטלפון — ${t.touch ? 'כפתור 📱' : '<b>Tab</b> / <b>M</b>'}`, 6000);
      this.checkpoint('burnt-house', this.house.spots.gate, t.player.yaw);
    }
    t.monster.activate(0, 0);
    t.monster.state = 'gone';
    t.monster.timer = e ? 25 : 12;
    t.monster.root.visible = false;
    this.monsterActive = true;
    t.monster.safeZones = [
      {
        x: PLACES.stoneCircle.x,
        z: PLACES.stoneCircle.z,
        r: 12,
      },
      {
        x: PLACES.shed.x,
        z: PLACES.shed.z + 1,
        r: 8,
      },
    ];
    this.setupFriends();
    this.refreshTasks();
    let r = [];
    if (!n.galDone) {
      r.push(this.run(() => this.questGal()));
    }
    if (!n.omerDone) {
      r.push(this.run(() => this.questOmer()));
    }
    if (!n.dolevDone) {
      r.push(this.run(() => this.questYoav()));
    }
    this.updateOpenObjective();
    await this.until(() => (n.embers || 0) >= 3);
    await this.finale();
  }
  updateOpenObjective() {
    let e = this.flags;
    let t = this.spots;
    let n = this.house;
    let r = PLACES.stoneCircle;
    if (e.stage !== 'open' || this.chasing || (e.embers || 0) >= 3) {
      return;
    }
    let i = {
      gal: () => {
        if (!e.galTalked || e.galDone) {
          return null;
        }
        let n = this.g.player.pos;
        let i = {
          x: PLACES.fenceGap.x,
          z: PLACES.fenceGap.z,
        };
        let a = insideFence(n.x, n.z);
        if (e.emberRuins) {
          if (a) {
            return [
              T.objGalBack,
              {
                x: r.x,
                z: r.z,
              },
            ];
          } else {
            return [T.objHoleBack, i];
          }
        } else if (a) {
          return [T.objHole, i];
        } else {
          return [
            T.objRuins,
            {
              x: t.cistern.x,
              z: t.cistern.z,
            },
          ];
        }
      },
      omer: () =>
        e.omerTalked && !e.omerDone
          ? e.plug
            ? e.vespaKey
              ? [
                  T.objTower,
                  {
                    x: PLACES.waterTower.x,
                    z: PLACES.waterTower.z + 4,
                  },
                ]
              : [
                  T.objPlugBack,
                  {
                    x: PLACES.shed.x,
                    z: PLACES.shed.z,
                  },
                ]
            : [T.objPlug, n.spots.barberChair]
          : null,
    };
    let a = (e.lastQuest && i[e.lastQuest]?.()) || i.gal() || i.omer();
    if (a) {
      if (this.obj?.text !== a[0]) {
        this.objective(a[0], a[1], false);
      }
      return;
    }
    let o = this.g.player.pos;
    let s = [];
    if (!e.galTalked) {
      s.push([
        'גל',
        {
          x: r.x,
          z: r.z,
        },
      ]);
    }
    if (!e.omerTalked) {
      s.push([
        'עומר',
        {
          x: PLACES.shed.x,
          z: PLACES.shed.z,
        },
      ]);
    }
    if (!e.yoavTalked || !e.dolevDone) {
      s.push([
        'יואב',
        {
          x: PLACES.court.x,
          z: PLACES.court.z - 12,
        },
      ]);
    }
    if (!s.length) {
      return;
    }
    s.sort((e, t) => Math.hypot(e[1].x - o.x, e[1].z - o.z) - Math.hypot(t[1].x - o.x, t[1].z - o.z));
    let c = s.length === 3 ? T.objFriends : `מצא את ${s.map((e) => e[0]).join(', ')} · גחלים: ${e.embers || 0}/3`;
    let l = s[0][1];
    if (this.obj?.text !== c || this.obj?.target?.x !== l.x) {
      this.objective(c, l, false);
    }
  }
  setupFriends() {
    let e = this.flags;
    let t = this.g.world;
    let n = this.g.world.landmarks.seats[2];
    let r = this.placeChar('gal', V(n.x, n.y - 0.5, n.z), Math.atan2(-1, 0.1), 'sit');
    r.eraHome = 'present';
    r.noGround = true;
    r.position.y = n.y - 0.52;
    let i = t.spots.omerSeat;
    let a = this.placeChar('omer', V(i.x, i.y - 0.42, i.z), Math.PI * 0.9, 'sit');
    a.eraHome = 'present';
    a.noGround = true;
    if (e.dolevDone) {
      this.placeAtLookout('yoav', 4, 'sit');
      this.placeAtLookout('dolev', 6, 'sit');
    } else {
      let e = V(PLACES.court.x - 3, 0, PLACES.court.z - 12);
      let t = this.placeChar('yoav', e, 0.6, 'pant');
      t.eraHome = 'present';
      this.hideChars('dolev');
      this.charOf('dolev').eraHome = 'present';
    }
    if (e.omerDone) {
      e.galDone;
    }
  }
  placeAtLookout(e, t, n = 'sit') {
    let r = this.g.world.landmarks.seats[t];
    let i = this.placeChar(e, V(r.x, r.y - 0.52, r.z), Math.atan2(PLACES.stoneCircle.x - r.x, PLACES.stoneCircle.z - r.z), n);
    i.eraHome = 'present';
    i.noGround = true;
    i.position.y = r.y - 0.52;
    return i;
  }
  async questGal() {
    let e = this.g;
    let t = this.flags;
    let n = this.charOf('gal');
    if (t.galTalked) {
      if (!t.emberRuins) {
        this.emberMeshes.emberRuins.visible = true;
      }
    } else {
      await this.until(() => this.era === 'present' && this.near(n.position, 5)());
      await this.talk(T.galTalk, ['gal']);
      t.galTalked = true;
      t.lastQuest = 'gal';
      this.checkpoint('lookout', V(PLACES.stoneCircle.x + 3, null, PLACES.stoneCircle.z - 6), Math.atan2(1, 0));
      this.emberMeshes.emberRuins.visible = true;
      this.updateOpenObjective();
      e.save();
    }
    e.interact.add({
      id: 'talk-gal',
      pos: () => n.position.clone().add(V(0, 1.1, 0)),
      radius: 2.6,
      era: 'present',
      prompt: 'דבר עם גל',
      enabled: () => n.root.visible && t.galTalked && !this.talking,
      onUse: () =>
        this.run(async () => {
          if (!t.emberRuins || t.galDone) {
            await this.talk(T.galIdle, ['gal']);
          }
        }),
    });
    await this.until(() => t.emberRuins);
    await this.until(() => this.era === 'present' && this.near(n.position, 5)());
    await this.talk(T.galEmber, ['gal']);
    t.galDone = true;
    this.refreshTasks();
    this.updateOpenObjective();
    e.save();
  }
  onRuinsEmber() {
    let e = this.g;
    this.flags.lastQuest = 'gal';
    this.updateOpenObjective();
    e.monster.spawnHidden(22, 40);
    e.monster.state = 'investigate';
    e.monster.goTo(e.player.pos.x, e.player.pos.z);
    e.monster.timer = 15;
    e.audio.whisper(0.8);
  }
  async questOmer() {
    let e = this.g;
    let t = this.flags;
    let n = this.charOf('omer');
    if (!t.omerTalked) {
      await this.until(() => this.era === 'present' && this.near(n.position, 5.5)());
      await this.talk(T.omerTalk, ['omer']);
      e.input.exitLock();
      await e.ui.viewer({
        note: T.omerFrame,
        sig: 'REC ● 08.08.2024 23:58:09',
      });
      if (!e.touch) {
        e.input.requestLock();
      }
      await this.talk(T.omerTalk2, ['omer']);
      t.omerTalked = true;
      t.lastQuest = 'omer';
      this.checkpoint('shed', V(PLACES.shed.x, null, PLACES.shed.z + 3), 0);
      this.objective(T.objPlug, this.house.spots.barberChair);
      e.save();
    }
    e.interact.add({
      id: 'talk-omer',
      pos: () => n.position.clone().add(V(0, 1.1, 0)),
      radius: 2.6,
      era: 'present',
      prompt: 'דבר עם עומר',
      enabled: () => n.root.visible && t.omerTalked && (t.vespaKey || !t.plug),
      onUse: () =>
        this.run(async () => {
          await this.talk(T.omerIdle, ['omer']);
        }),
    });
    if (!t.vespaKey) {
      await this.until(() => t.plug && this.era === 'present' && this.near(n.position, 5)());
      await this.talk(T.omerFix, ['omer']);
      t.vespaKey = true;
      e.audio.pickup();
      e.ui.toast('🛵 <b>קיבלת את הווספה של עומר</b> — לחץ E ליד הווספה כדי לעלות', 6000);
      this.objective(T.objTower, {
        x: PLACES.waterTower.x,
        z: PLACES.waterTower.z + 4,
      });
      e.save();
    }
    this.emberMeshes.emberTower.visible = !t.emberTower;
    if (!t.emberTower) {
      await this.until(() => e.player.pos.y > this.spots.waterTowerTop.y - 0.5 || t.emberTower);
      if (!t.emberTower && this.era === 'past') {
        e.ui.toast(`⬆ ${T.towerHint}`, 5000);
      }
      await this.until(() => t.emberTower);
    }
    t.omerDone = true;
    this.refreshTasks();
    this.updateOpenObjective();
    e.save();
  }
  onTowerEmber() {
    let e = this.g;
    this.msg({
      from: 'omer',
      text: 'אחי ראיתי משהו זז ליד המגדל. תרד משם מהר.',
      time: '04:2' + Math.floor(Math.random() * 9),
    });
    e.monster.spawnHidden(30, 50);
    e.monster.state = 'investigate';
    e.monster.goTo(PLACES.waterTower.x, PLACES.waterTower.z + 6);
    e.monster.timer = 20;
  }
  async questYoav() {
    let e = this.g;
    let t = this.flags;
    let n = this.charOf('yoav');
    this.charOf('dolev');
    await this.until(() => this.era === 'present' && this.near(n.position, 6)());
    if (!t.yoavTalked) {
      await this.talk(T.yoavTalk, ['yoav']);
      t.yoavTalked = true;
      t.lastQuest = 'yoav';
      this.updateOpenObjective();
    }
    this.checkpoint('court', V(n.position.x + 2, null, n.position.z + 2), e.player.yaw);
    await this.dolevChase();
    await this.talk(T.dolevCaught, ['dolev', 'yoav']);
    this.addEmber();
    t.emberDolev = true;
    t.dolevDone = true;
    e.monster.hold = false;
    this.refreshTasks();
    this.updateOpenObjective();
    let r = PLACES.stoneCircle;
    for (let [t, n] of [
      ['yoav', 4],
      ['dolev', 6],
    ]) {
      let i = this.charOf(t);
      i.setPose('idle');
      i.walkPath(e.nav.path(i.position.x, i.position.z, r.x + 4, r.z - 5), 3.4, () => this.placeAtLookout(t, n, 'sit'));
      i.path.noCollide = true;
    }
    e.save();
  }
  dolevRoute() {
    let e = this.g.nav;
    let t = [
      [PLACES.court.x + 8, PLACES.court.z + 6],
      [118, 30],
      [150, -70],
      [70, -190],
      [5, -110],
      [-62, -42],
      [PLACES.playground.x + 2, PLACES.playground.z - 2],
    ];
    let n = [];
    for (let r = 1; r < t.length; r++) {
      n = n.concat(e.path(t[r - 1][0], t[r - 1][1], t[r][0], t[r][1]));
    }
    return [
      {
        x: t[0][0],
        z: t[0][1],
      },
      ...n,
    ];
  }
  async dolevChase() {
    let e = this.g;
    this.flags;
    let t = this.charOf('dolev');
    let n = this.charOf('yoav');
    let r = this.dolevRoute();
    let i = false;
    let a = 0;
    let o = false;
    this.chasing = true;
    let s = () => {
      a = 0;
      t.root.visible = true;
      t.frozen = false;
      t.setPosition(r[0].x, e.world.groundAt(r[0].x, r[0].z, 100), r[0].z);
      t.setPose('hold');
      t.stop();
      o = false;
    };
    s();
    this.onRespawnHook = () => {
      o = true;
    };
    t.lookAt(e.camera.position);
    this.say(T.dolevTaunt[0], 'dolev', 2500);
    e.audio.whisper(0.4);
    await this.wait(1.4);
    this.objective(T.objChase, null);
    e.ui.toast('🔥 <b>דולב מחזיק גחלת.</b> הוא מהיר — אולי הווספה תעזור.', 5000);
    let c = false;
    n.setPose('idle');
    let l = {
      t: 0,
    };
    while (!i) {
      if (o) {
        s();
        await this.wait(1);
      }
      let u = e.player.pos;
      let d = Math.hypot(u.x - t.position.x, u.z - t.position.z);
      if (d < 2.4 || (a >= r.length - 1 && d < 4)) {
        i = true;
        break;
      }
      if (!t.path) {
        if (a < r.length - 1 && d < 20) {
          a++;
          t.walkPath([r[a]], 5.4);
          t.path.noCollide = true;
        } else if (e.time - l.t > 4.5 && d < 45) {
          l.t = e.time;
          t.faceTowards(u.x, u.z);
          this.say(T.dolevTaunt[1 + Math.floor(Math.random() * (T.dolevTaunt.length - 1))], 'dolev', 2200);
        }
      }
      if (t.path) {
        t.setPose('idle');
      }
      this.obj.target = {
        x: t.position.x,
        z: t.position.z,
      };
      let f = Math.hypot(n.position.x - t.position.x, n.position.z - t.position.z);
      if (!n.path && f > 12) {
        n.walkPath([[t.position.x - 5, t.position.z - 5]], 4.6);
        n.path.noCollide = true;
      }
      if (!c && a >= 3) {
        c = true;
        e.monster.spawnHidden(25, 45);
        e.monster.state = 'investigate';
        e.monster.goTo(t.position.x, t.position.z);
        e.monster.timer = 20;
      }
      await this.wait(0.1);
    }
    this.onRespawnHook = null;
    this.chasing = false;
    t.stop();
    n.stop();
    e.monster.hold = true;
    if (e.vespa.riding) {
      e.vespa.dismount();
    }
    n.setPosition(t.position.x + 2, t.position.y, t.position.z + 1.5);
    n.faceTowards(t.position.x, t.position.z, true);
    t.setPose('scared');
    await this.wait(0.6);
    t.setPose('idle');
  }
  async finale() {
    let e = this.g;
    let t = this.flags;
    let n = this.spots;
    let r = this.house;
    t.stage = 'final';
    e.clock = Math.max(e.clock, 19860);
    await this.wait(2);
    this.msg(T.galThree);
    this.allowShift = false;
    this.objective(T.objHouse, {
      x: n.coffeeTable.x,
      z: n.coffeeTable.z,
    });
    this.refreshTasks();
    this.checkpoint('final-house', r.spots.gate, e.player.yaw);
    e.world.setDawn(0.12);
    this.placeAtLookout('yoav', 4, 'sit');
    this.placeAtLookout('dolev', 6, 'sit');
    let i = false;
    e.interact.add({
      id: 'relight',
      pos: () => n.coffeeTable.clone().add(V(0, 0.2, 0)),
      radius: 2.6,
      era: 'present',
      prompt: T.relightPrompt,
      onUse: () => {
        i = true;
      },
    });
    await this.until(() => i);
    e.interact.remove('relight');
    await this.relight();
    await this.run(() => this.finalRun());
  }
  async relight() {
    let e = this.g;
    let t = this.house;
    let n = e.renderer.fx;
    e.lock(true);
    e.monster.hold = true;
    e.audio.pickup('ember');
    e.player.setLamp(true, 'orange');
    e.player.oil = 100;
    e.vibrate([200, 100, 200]);
    n.uWhite.value = 0.6;
    await this.wait(0.15);
    n.uWhite.value = 0;
    let r = e.world.flames;
    let i = this.R;
    for (let n = 0, a = 0; n < 160 && a < 36; n++) {
      let n = Math.floor(i() * 4);
      let o = n < 2 ? (n ? 6.2 : -6.2) + i.range(-0.5, 0.5) : i.range(-6.4, 6.4);
      let s = n >= 2 ? (n === 2 ? 4.9 : -4.9) + i.range(-0.5, 0.5) : i.range(-5, 5);
      let c = t.W3(o, 0.1 + i() * 1.8, s);
      if (!(Math.hypot(c.x - e.player.pos.x, c.z - e.player.pos.z) < 3.2)) {
        r.add(c.x, c.y, c.z, 0.6 + i() * 1);
        a++;
      }
    }
    e.world.mats.u.uEmber.value = 1.8;
    e.audio.explosion();
    e.shake(1);
    let a = t.spots.frontDoor;
    e.monster.hold = false;
    e.monster.spawnAt(a.x, a.z);
    e.monster.state = 'scripted';
    e.monster.yaw = Math.atan2(e.player.pos.x - a.x, e.player.pos.z - a.z);
    e.monster.root.rotation.y = e.monster.yaw;
    e.player.yaw = this.yawTo(e.player.pos, a);
    e.player.pitch = 0.08;
    e.audio.scream();
    await this.wait(1.8);
    e.lock(false);
    this.flags.stage = 'run';
    this.objective(T.objRun, {
      x: PLACES.stoneCircle.x,
      z: PLACES.stoneCircle.z,
    });
    this.checkpoint(
      'final-run',
      t.spots.yardView,
      this.yawTo(t.spots.yardView, {
        x: PLACES.stoneCircle.x,
        z: PLACES.stoneCircle.z,
      }),
    );
    e.monster.state = 'chase';
    e.monster.aggression = 0.9;
    e.monster.safeZones = [];
    e.audio.startMusic('chase');
    e.audio.setMusicPulse(1);
  }
  async finalRun() {
    let e = this.g;
    this.flags;
    let t = PLACES.stoneCircle;
    let n = setInterval(() => {
      if (e.player) {
        e.player.stamina = Math.min(100, e.player.stamina + 1.2);
      }
    }, 100);
    this.onRespawnHook = () => {
      e.monster.spawnHidden(20, 30);
      e.monster.state = 'chase';
      e.world.setDawn(0.18);
    };
    let r = 0;
    await this.until(() => {
      let n = Math.hypot(e.player.pos.x - t.x, e.player.pos.z - t.z);
      if (n < 90 && r === 0) {
        r = 1;
        this.say(T.finaleShout[0], 'gal', 2400);
      }
      if (n < 45 && r === 1) {
        r = 2;
        this.say(T.finaleShout[1], 'yoav', 2200);
      }
      if (n < 22 && r === 2) {
        r = 3;
        this.say(T.finaleShout[2], 'omer', 2200);
      }
      return n < 4.5;
    });
    clearInterval(n);
    this.onRespawnHook = null;
    if (e.vespa.riding) {
      e.vespa.dismount();
    }
    let i = false;
    e.interact.add({
      id: 'place',
      pos: () => V(t.x, this.spots.firePit.y + 0.4, t.z),
      radius: 3.5,
      era: 'present',
      prompt: T.placePrompt,
      onUse: () => {
        i = true;
      },
    });
    e.monster.aggression = 0.55;
    await this.until(() => i);
    e.interact.remove('place');
    await this.ending();
  }
  async ending() {
    let e = this.g;
    let t = PLACES.stoneCircle;
    e.renderer.fx;
    this.flags.stage = 'end';
    e.lock(true);
    e.audio.stopMusic();
    this.letterbox(true);
    e.player.setLamp(false);
    let n = this.spots.firePit;
    let r = e.world.flames;
    for (let e = 0; e < 14; e++) {
      r.add(t.x + (Math.random() - 0.5) * 1.2, n.y + 0.1, t.z + (Math.random() - 0.5) * 1.2, 1.2 + Math.random());
    }
    e.audio.pickup('ember');
    let i = e.monster;
    i.state = 'scripted';
    let a = V(t.x + 9, 0, t.z - 3);
    i.spawnAt(a.x, a.z);
    i.yaw = Math.atan2(t.x - a.x, t.z - a.z);
    i.root.rotation.y = i.yaw;
    let o = V(t.x - 9, n.y + 2.4, t.z + 6);
    let s = V(t.x - 6, n.y + 2, t.z + 4);
    this.shot([o, s], [V(a.x, n.y + 1.6, a.z), V(a.x, n.y + 1.8, a.z)], 6, {
      fovFrom: 55,
      fovTo: 48,
    });
    for (let t = 0; t <= 60; t++) {
      e.world.setDawn(0.8 + (t / 60) * 0.2);
      await this.wait(0.05);
    }
    e.audio.scream();
    e.vibrate([300, 100, 500]);
    for (let e = 0; e <= 50; e++) {
      i.u.uDissolve.value = e / 50;
      i.u.uHeat.value = 1 + e / 10;
      await this.wait(0.05);
    }
    i.deactivate();
    this.monsterActive = false;
    e.audio.setMode('dawn');
    e.audio.startMusic('dawn');
    await this.wait(1.2);
    this.placeAtLookout('gal', 2, 'sit');
    this.placeAtLookout('omer', 3, 'sit');
    this.placeAtLookout('yoav', 4, 'sit');
    this.placeAtLookout('dolev', 6, 'sit');
    let c = e.world.landmarks.seats[1];
    e.player.setPosition(c.x, c.y - 0.52, c.z, Math.atan2(t.x - c.x, t.z - c.z) - Math.PI);
    e.player.modelPose = 'sit';
    this.endShot();
    await this.talk(T.finalTalk, ['omer', 'yoav', 'dolev', 'gal'], {
      lockMonster: false,
    });
    e.lock(true);
    this.letterbox(true);
    e.player.modelPose = 'sit';
    e.forceBody = true;
    let l = this.spots.firePit.y;
    e.camOverride = () => {
      let n = e.time * 0.045 + 0.6;
      e.camera.position.set(t.x + Math.cos(n) * 7.5, l + 2.6, t.z + Math.sin(n) * 7.5);
      e.camera.lookAt(t.x, l + 0.7, t.z);
      e.camera.fov = 50;
      e.camera.updateProjectionMatrix();
    };
    for (let e of T.ending) {
      await this.narr(e.text, 4600);
    }
    await this.fadeOut(1500);
    e.camOverride = null;
    e.forceBody = false;
    e.player.modelPose = null;
    this.letterbox(false);
    await e.ui.titleCard(T.tagline3, '', {
      hold: 2600,
    });
    e.clearSave();
    e.ui.hud(false);
    await e.ui.credits(true);
    await e.ui.titleCard(T.postCredits[0], T.postCredits[1], {
      hold: 1800,
    });
    e.ui.embers(true);
    await e.ui.titleCard('הבית השרוף של יפתח 2', 'בקרוב', {
      style: 'fire',
      hold: 2600,
    });
    e.ui.embers(false);
    e.lock(false);
    e.quitToMenu();
  }
  async resumeOpen(e) {
    let t = this.g;
    let n = this.flags;
    t.enterPlay();
    t.setEra('present');
    t.audio.setMode('present');
    t.player.setLamp(true, 'blue');
    let r = e.respawn;
    if (r) {
      t.player.setPosition(r.x, r.y, r.z, r.yaw);
    }
    t.player.flashlightOn = true;
    t.respawnPoint = r;
    await this.fadeIn(900);
    t.ui.toast('המשחק נטען מנקודת השמירה האחרונה.', 3500);
    if (n.stage === 'final' || n.stage === 'run' || (n.embers || 0) >= 3) {
      n.stage = 'open';
      this.setupFriends();
      await this.finale();
      return;
    }
    await this.openWorld(false);
  }
  skip() {}
}
