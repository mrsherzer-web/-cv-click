import * as THREE from 'three';
import { rng, dampAngle, damp, clamp } from '../core/utils.js';
import { CAST } from '../game/Cast.js';
import { PLACES, insideFence } from '../world/Layout.js';
import { Character } from '../entities/Character.js';
import { makeLamp } from '../entities/Player.js';
import { oilMesh, batteryMesh, noteMesh, emberMesh } from '../game/Interact.js';
import { T } from './Script.js';
import { Chapter2 } from './Chapter2.js';
export class Cancelled extends Error {}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export class Story {
  constructor(game) {
    this.g = game;
    this.flags = {};
    this.waiters = [];
    this.gen = 0;
    this.allowShift = false;
    this.oilDrain = 2.2;
    this.obj = null;
    this.followers = [];
    this.canSkip = false;
    this.respawnEra = 'present';
    this.house = game.world.yiftach;
    this.spots = game.world.spots;
    this.R = rng(7);
    this.buildEchoes();
    this.buildPickups();
    this.keyLight = new THREE.PointLight(16770764, 0, 4.5, 1.5);
    game.scene.add(this.keyLight);
    this.focusId = null;
    this.chapter2 = new Chapter2(this);
  }
  wait(seconds) {
    return new Promise((resolve, reject) =>
      this.waiters.push({
        t: seconds,
        res: resolve,
        rej: reject,
        gen: this.gen,
      }),
    );
  }
  until(predicate) {
    return new Promise((resolve, reject) => {
      if (predicate()) {
        return resolve();
      }
      this.waiters.push({
        pred: predicate,
        res: resolve,
        rej: reject,
        gen: this.gen,
      });
    });
  }
  real(ms) {
    const startGen = this.gen;
    return new Promise((resolve, reject) => setTimeout(() => (startGen === this.gen ? resolve() : reject(new Cancelled())), ms));
  }
  async run(script) {
    try {
      await script();
    } catch (err) {
      if (!(err instanceof Cancelled)) {
        console.error(err);
      }
    }
  }
  stop() {
    this.gen++;
    this.chasing = false;
    this.chapter2?.stop();
    this._lbId = (this._lbId || 0) + 1;
    for (const waiter of this.waiters) {
      waiter.rej(new Cancelled());
    }
    this.waiters = [];
    this.followers = [];
    this.g.camOverride = null;
    this.g.ui.cinematic(false);
    this.g.renderer.fx.uLetterbox.value = 0;
    this.g.monster.deactivate();
    this.g.audio.stopMusic();
    this.g.audio.stopParty();
    for (const char of Object.values(this.g.chars)) {
      char.root.visible = false;
      char.stop();
    }
    for (const echo of Object.values(this.echoes)) {
      echo.root.visible = false;
    }
    this.g.locks = 0;
    if (this.g.player) {
      this.g.player.locked = false;
    }
  }
  update(dt) {
    const pending = this.waiters;
    this.waiters = [];
    for (const waiter of pending) {
      if (waiter.gen !== this.gen) {
        waiter.rej(new Cancelled());
        continue;
      }
      if (waiter.t === undefined) {
        if (waiter.pred()) {
          waiter.res();
        } else {
          this.waiters.push(waiter);
        }
      } else {
        waiter.t -= dt;
        if (waiter.t <= 0) {
          waiter.res();
        } else {
          this.waiters.push(waiter);
        }
      }
    }
    const playerPos = this.g.player.pos;
    for (const follower of this.followers) {
      const dist = Math.hypot(follower.position.x - playerPos.x, follower.position.z - playerPos.z);
      if (dist > 2.8 && (!follower.path || (follower._repath = (follower._repath || 0) - 1) <= 0)) {
        const yaw = this.g.player.yaw;
        follower.walkPath(
          [[playerPos.x + Math.sin(yaw) * 1.8 + Math.cos(yaw) * 0.8, playerPos.z + Math.cos(yaw) * 1.8 - Math.sin(yaw) * 0.8]],
          dist > 8 ? 4.6 : 2.9,
        );
        follower._repath = 20;
      }
      if (dist < 2.2) {
        follower.stop();
      }
      follower.lookAt(this.g.camera.position);
    }
    if (this.focusId && !this.g.camOverride) {
      const focusChar = this.charOf(this.focusId);
      const player = this.g.player;
      if (focusChar) {
        const head = focusChar.headWorld(new THREE.Vector3());
        const eye = player.eyePos;
        const targetYaw = Math.atan2(-(head.x - eye.x), -(head.z - eye.z));
        const targetPitch = Math.atan2(head.y - eye.y, Math.hypot(head.x - eye.x, head.z - eye.z));
        player.yaw = dampAngle(player.yaw, targetYaw, 5, dt);
        player.pitch = damp(player.pitch, targetPitch, 5, dt);
      }
    }
    if (this.chapter2.active) {
      this.chapter2.update(dt);
    }
    this._objT = (this._objT || 0) + dt;
    if (this._objT > 3) {
      this._objT = 0;
      if (this.flags.stage === 'open' && !this.g.player.locked) {
        this.updateOpenObjective();
      }
    }
    if (this.flags.stage === 'run') {
      const circle = PLACES.stoneCircle;
      const totalDist = Math.hypot(this.house.x - circle.x, this.house.z - circle.z);
      const remaining = Math.hypot(playerPos.x - circle.x, playerPos.z - circle.z);
      this.g.world.setDawn(clamp(0.18 + (1 - remaining / totalDist) * 0.62, 0.18, 0.8));
    }
  }
  get era() {
    return this.g.world.era;
  }
  near(pos, radius) {
    return () => {
      const playerPos = this.g.player.pos;
      return Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z) < radius && Math.abs(playerPos.y - (pos.y ?? playerPos.y)) < 4;
    };
  }
  objective(text, target = null, flash = true) {
    this.obj = text
      ? {
          text: text,
          target: target,
        }
      : null;
    this.g.ui.setObjective(text, flash);
    this.refreshTasks();
  }
  target() {
    return this.obj?.target || null;
  }
  markers() {
    const markers = [];
    if (this.obj?.target) {
      markers.push({
        ...this.obj.target,
        color: '#ff7a1f',
      });
    }
    const flags = this.flags;
    if (flags.stage === 'open') {
      if (flags.galTalked && !flags.galDone) {
        markers.push({
          x: PLACES.fenceGap.x,
          z: PLACES.fenceGap.z,
          color: '#7dff6a',
          label: 'החור בגדר',
        });
      }
      if (!flags.galDone) {
        markers.push({
          x: PLACES.stoneCircle.x,
          z: PLACES.stoneCircle.z,
          color: '#ffd24a',
        });
      }
      if (!flags.omerDone) {
        markers.push({
          x: PLACES.shed.x,
          z: PLACES.shed.z,
          color: '#ffd24a',
        });
      }
      if (!flags.dolevDone) {
        markers.push({
          x: PLACES.court.x,
          z: PLACES.court.z,
          color: '#ffd24a',
        });
      }
    }
    return markers;
  }
  refreshTasks() {
    const flags = this.flags;
    const tasks = [];
    if (flags.stage === 'open' || flags.stage === 'final' || flags.stage === 'run') {
      tasks.push({
        text: T.tasks.gal,
        done: !!flags.galDone,
        note: flags.galTalked && !flags.galDone ? T.objRuins : '',
      });
      tasks.push({
        text: T.tasks.omer,
        done: !!flags.omerDone,
        note: flags.omerTalked && !flags.omerDone ? (flags.plug ? T.objTower : T.objPlug) : '',
      });
      tasks.push({
        text: T.tasks.yoav,
        done: !!flags.dolevDone,
      });
      if (flags.embers >= 3) {
        tasks.push({
          text: T.tasks.final,
          cur: true,
        });
      }
    } else if (this.obj) {
      tasks.push({
        text: this.obj.text,
        cur: true,
      });
    }
    this.g.ui.setTasks(tasks);
  }
  async talk(lines, participants = [], { lockMonster = true, scene = true } = {}) {
    const game = this.g;
    const player = game.player;
    game.lock(true);
    if (lockMonster) {
      game.monster.hold = true;
    }
    const firstChar = this.charOf(participants[0]);
    const cinematic = scene && !game.camOverride && player.mode !== 'vehicle';
    const seated = player.modelPose === 'sit';
    for (const id of participants) {
      const char = this.charOf(id);
      if (!char) {
        continue;
      }
      char._pose = char.pose;
      char._yaw = char.yaw;
      const sitting = char.pose === 'sit' || char.pose === 'sitTalk';
      if (!char.keepPose) {
        if (char.path && cinematic && !sitting) {
          char.stop();
        }
        if (!char.path) {
          char.faceTowards(player.pos.x, player.pos.z, cinematic);
        }
      }
      const headTmp = new THREE.Vector3();
      char.lookAt(() => player.model.headWorld(headTmp));
    }
    if (firstChar && !seated) {
      const head = firstChar.headWorld(new THREE.Vector3());
      player.yaw = Math.atan2(-(head.x - player.pos.x), -(head.z - player.pos.z));
    }
    if (cinematic) {
      this.letterbox(true);
      game.forceBody = true;
      this.keyLight.intensity = 4.5;
    }
    const applyLine = (line) => {
      for (const id of participants) {
        const char = this.charOf(id);
        if (!char || char.keepPose) {
          continue;
        }
        const wasSitting = char._pose === 'sit' || char._pose === 'sitTalk';
        char.setPose(wasSitting ? (id === line.who ? 'sitTalk' : 'sit') : id === line.who ? 'talk' : char._pose || 'idle');
      }
      player.modelPose = seated ? (line.who === 'yiftach' ? 'sitTalk' : 'sit') : line.who === 'yiftach' ? 'talk' : null;
      for (const [who, pose] of Object.entries(line.pose || {})) {
        if (who === 'yiftach') {
          player.modelPose = pose;
        } else {
          this.charOf(who)?.setPose(pose);
        }
      }
      if (cinematic) {
        this.frameSpeaker(
          line.who === 'yiftach' || !this.charOf(line.who) || !participants.includes(line.who)
            ? line.who === 'yiftach'
              ? 'yiftach'
              : participants[0]
            : line.who,
          participants,
        );
      } else if (line.who !== 'yiftach' && participants.includes(line.who)) {
        this.focusId = line.who;
      }
    };
    const withStaging = (branch) =>
      branch.map((line) => ({
        ...line,
        replies: line.replies ? line.replies.map(withStaging) : undefined,
        do: () => {
          applyLine(line);
          line.do?.();
        },
      }));
    const result = await game.ui.dialogue(withStaging(lines));
    for (const id of participants) {
      const char = this.charOf(id);
      if (char && !char.keepPose && char._pose) {
        char.setPose(char._pose);
      }
      if (char) {
        char.lookAt(null);
      }
      if (char && (char._pose === 'sit' || char._pose === 'sitTalk') && char._yaw !== undefined) {
        char.face(char._yaw);
      }
    }
    player.modelPose = seated ? 'sit' : null;
    this.focusId = null;
    if (cinematic) {
      game.camOverride = null;
      game.forceBody = false;
      this.keyLight.intensity = 0;
      this.letterbox(false);
      this.endShot();
    }
    game.monster.hold = false;
    game.lock(false);
    if (game.state !== 'play') {
      throw new Cancelled();
    }
    return result;
  }
  frameSpeaker(speakerId, participants) {
    const game = this.g;
    const player = game.player;
    const isPlayer = speakerId === 'yiftach';
    const speaker = isPlayer ? player.model : this.charOf(speakerId);
    if (!speaker) {
      return;
    }
    const listener = isPlayer ? this.charOf(participants[0]) : player.model;
    const side = Math.random() < 0.5 ? 1 : -1;
    const headQuat = new THREE.Quaternion();
    const forward = new THREE.Vector3();
    game.camOverride = () => {
      const head = speaker.headWorld(new THREE.Vector3());
      speaker.head.getWorldQuaternion(headQuat);
      forward.set(0, 0, 1).applyQuaternion(headQuat);
      const dir = new THREE.Vector3(forward.x, 0, forward.z);
      if (dir.lengthSq() < 0.01) {
        dir.set(Math.sin(speaker.yaw), 0, Math.cos(speaker.yaw));
      }
      dir.normalize();
      if (listener) {
        const listenerHead = listener.headWorld(new THREE.Vector3());
        const toListener = new THREE.Vector3(listenerHead.x - head.x, 0, listenerHead.z - head.z);
        if (toListener.lengthSq() > 0.01 && toListener.normalize().dot(dir) > 0.2) {
          dir.lerp(toListener, 0.35).normalize();
        }
      }
      dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), side * 0.28);
      let dist = 1.35;
      const hitDist = game.world.colliders.raycast(head.x, head.z, dir.x, dir.z, dist + 0.2, head.y);
      dist = Math.max(0.5, Math.min(dist, hitDist - 0.15));
      const now = game.time;
      game.camera.position.set(head.x + dir.x * dist, head.y + 0.03 + Math.sin(now * 0.9) * 0.008, head.z + dir.z * dist);
      game.camera.lookAt(head.x, head.y - 0.02, head.z);
      game.camera.fov = Math.min(80, (Math.atan((1.35 / dist) * Math.tan((Math.PI * 18) / 180)) * 2 * 180) / Math.PI);
      game.camera.updateProjectionMatrix();
      this.keyLight.position.copy(game.camera.position).add(new THREE.Vector3(0, 0.35, 0));
    };
  }
  charOf(id) {
    return this.g.chars[id];
  }
  say(text, who = null, ms = 3600) {
    return this.g.ui.subtitle(text, who, ms, false);
  }
  narr(text, ms = 5200) {
    return this.g.ui.subtitle(text, 'gal', ms, true);
  }
  async card(title, subtitle = '', opts = {}) {
    this.g.lock(true);
    await this.g.ui.titleCard(title, subtitle, opts);
    this.g.lock(false);
  }
  msg(message, notify = true) {
    this.g.ui.addMessage(message, notify);
  }
  checkpoint(name, pos, yaw) {
    this.flags.checkpoint = name;
    this.g.checkpoint(name, pos.x, pos.y ?? this.g.world.groundAt(pos.x, pos.z, 100), pos.z, yaw ?? this.g.player.yaw);
  }
  houseYaw(offset = 0) {
    return this.house.rot + offset;
  }
  placeChar(id, pos, yaw, pose = 'idle') {
    const char = this.charOf(id);
    char.stop();
    char.present = true;
    char.root.visible = this.era !== 'past';
    char.frozen = false;
    char.setPosition(pos.x, pos.y ?? this.g.world.groundAt(pos.x, pos.z, 100), pos.z);
    char.face(yaw, true);
    char.setPose(pose);
    char.lookAt(null);
    return char;
  }
  hideChars(...ids) {
    for (const id of ids) {
      const char = this.charOf(id);
      char.root.visible = false;
      char.present = false;
      char.stop();
    }
  }
  shot(from, target, duration = 2, { fovFrom = 50, fovTo = 50, ease = true } = {}) {
    const game = this.g;
    const fromStart = Array.isArray(from) ? from[0] : from;
    const fromEnd = Array.isArray(from) ? from[1] : from;
    const targetStart = Array.isArray(target) ? target[0] : target;
    const targetEnd = Array.isArray(target) ? target[1] : target;
    let elapsed = 0;
    game.camOverride = (dt) => {
      elapsed = Math.min(duration, elapsed + dt);
      let t = elapsed / duration;
      if (ease) {
        t = t * t * (3 - t * 2);
      }
      const camPos = fromStart.clone().lerp(fromEnd, t);
      const lookPos = targetStart.clone().lerp(targetEnd, t);
      game.camera.position.copy(camPos);
      game.camera.lookAt(lookPos);
      game.camera.fov = fovFrom + (fovTo - fovFrom) * t;
      game.camera.updateProjectionMatrix();
    };
    return this.wait(duration);
  }
  endShot() {
    this.g.camOverride = null;
    this.g.camera.fov = this.g.settings.get('fov');
    this.g.camera.updateProjectionMatrix();
  }
  letterbox(on) {
    const fx = this.g.renderer.fx;
    const targetValue = +!!on;
    const runId = (this._lbId = (this._lbId || 0) + 1);
    const tick = () => {
      if (runId === this._lbId) {
        fx.uLetterbox.value = damp(fx.uLetterbox.value, targetValue, 6, 0.016);
        if (Math.abs(fx.uLetterbox.value - targetValue) > 0.01) {
          requestAnimationFrame(tick);
        } else {
          fx.uLetterbox.value = targetValue;
        }
      }
    };
    tick();
    this.g.ui.cinematic(on);
  }
  async fadeOut(ms = 800) {
    const fx = this.g.renderer.fx;
    const steps = Math.max(1, Math.round(ms / 16));
    for (let i = 0; i <= steps; i++) {
      fx.uFade.value = i / steps;
      await this.real(16);
    }
  }
  async fadeIn(ms = 800) {
    const fx = this.g.renderer.fx;
    const steps = Math.max(1, Math.round(ms / 16));
    for (let i = steps; i >= 0; i--) {
      fx.uFade.value = i / steps;
      await this.real(16);
    }
  }
  buildEchoes() {
    const house = this.house;
    const game = this.g;
    const deckY = 0.45;
    const makeEcho = (id, lx, y, lz, yawOffset, pose) => {
      const echo = new Character(CAST[id], game.cast.faces[id], {
        world: game.world,
      });
      const pos = house.W3(lx, y, lz);
      echo.setPosition(pos.x, pos.y, pos.z);
      echo.face(house.rot + yawOffset, true);
      echo.setPose(pose);
      for (let i = 0; i < 40; i++) {
        echo.animate(1 / 30);
        echo.time += 1 / 30;
      }
      echo.noGround = true;
      echo.frozen = true;
      echo.setEcho(true);
      echo.root.visible = false;
      game.scene.add(echo.root);
      return echo;
    };
    this.echoes = {
      yoav: makeEcho('yoav', 4.6, deckY, -8.7, 0, 'scared'),
      dolev: makeEcho('dolev', -0.6, deckY, -9.4, 0.4, 'film'),
      omer: makeEcho('omer', 1.6, deckY, -7, Math.PI - 0.4, 'scared'),
      gal: makeEcho('gal', 2.2, 0, 12.6, Math.PI * 0.9, 'angry'),
      yiftach: makeEcho('yiftach', -2, 0.06, -1.6, -Math.PI / 2 - 0.3, 'hold'),
    };
    const lamp = makeLamp();
    lamp.scale.setScalar(1.2);
    lamp.userData.flame.material.uniforms.uColor.value.set(0.35, 0.6, 1.6);
    this.echoes.yiftach.arms[0].hand.add(lamp);
    lamp.position.set(0, -0.08, 0.06);
  }
  buildPickups() {
    const game = this.g;
    const world = game.world;
    const interact = game.interact;
    const spots = this.spots;
    const placeOnGround = (mesh, x, z, fixedY = null) => {
      const groundY = fixedY ?? world.groundAt(x, z, 100, 0.2);
      mesh.position.set(x, groundY + 0.02, z);
      game.scene.add(mesh);
      return groundY;
    };
    [
      [spots.groceryDoor.x - 2, spots.groceryDoor.z + 1],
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
    ].forEach(([x, z], index) => {
      const mesh = oilMesh();
      placeOnGround(mesh, x, z);
      interact.add({
        id: 'oil' + index,
        pos: mesh.position.clone().add(V(0, 0.3, 0)),
        mesh: mesh,
        era: 'present',
        once: true,
        prompt: 'קח שמן זית (לנר)',
        onUse: () => {
          game.player.oil = Math.min(100, game.player.oil + 40);
          game.audio.pickup('oil');
          game.ui.toast('🫒 <b>שמן זית</b> — הנר התמלא (+40%)');
        },
      });
    });
    [
      [spots.groceryDoor.x + 1, spots.groceryDoor.z + 2],
      [PLACES.matnas.x - 10, PLACES.matnas.z - 3],
      [PLACES.court.x + 6, PLACES.court.z - 14],
      [PLACES.busStop.x, PLACES.busStop.z],
      [PLACES.lookout.x + 2, PLACES.lookout.z + 8],
      [-60, 160],
      [170, -40],
      [-170, -110],
    ].forEach(([x, z], index) => {
      const mesh = batteryMesh();
      placeOnGround(mesh, x, z);
      interact.add({
        id: 'batt' + index,
        pos: mesh.position.clone().add(V(0, 0.2, 0)),
        mesh: mesh,
        era: 'present',
        once: true,
        prompt: 'קח סוללה ניידת',
        onUse: () => {
          game.player.battery = Math.min(100, game.player.battery + 50);
          game.audio.pickup();
          game.ui.toast('🔋 <b>סוללה ניידת</b> — הטלפון נטען (+50%)');
        },
      });
    });
    const noteSpots = {
      waterTower: [PLACES.waterTower.x - 4, PLACES.waterTower.z + 5],
      grocery: [spots.groceryDoor.x - 4, spots.groceryDoor.z + 3],
      playground: [PLACES.playground.x - 3, PLACES.playground.z + 5],
      busStop: [PLACES.busStop.x + 1, PLACES.busStop.z],
      synagogue: [PLACES.synagogue.x + 3, PLACES.synagogue.z + 7.5],
      shed: [PLACES.shed.x - 2, PLACES.shed.z - 1.5],
    };
    this.flags.notes = this.flags.notes || [];
    for (const note of T.notes) {
      const [x, z] = noteSpots[note.place];
      const mesh = noteMesh();
      placeOnGround(mesh, x, z);
      interact.add({
        id: note.id,
        pos: mesh.position.clone().add(V(0, 0.2, 0)),
        mesh: mesh,
        era: 'present',
        once: true,
        prompt: 'קרא פתק',
        onUse: async () => {
          game.audio.pickup();
          if (!this.flags.notes.includes(note.id)) {
            this.flags.notes.push(note.id);
          }
          game.input.exitLock();
          await game.ui.viewer({
            note: note.text,
            sig: note.sig,
            caption: `פתק ${this.flags.notes.length} מתוך ${T.notes.length}`,
          });
          if (!game.touch) {
            game.input.requestLock();
          }
        },
      });
    }
    interact.add({
      id: 'fridge',
      pos: () => spots.fridge.clone().add(V(0.4, 1.3, 0)),
      radius: 2.4,
      era: 'any',
      prompt: 'הסתכל על התמונות במקרר',
      enabled: () => this.flags.stage !== 'prologue-cut',
      onUse: async () => {
        game.input.exitLock();
        const isPresent = this.era === 'present';
        const urls = game.cast.polaroidUrls.map((photo) => photo.url);
        await game.ui.viewer({
          imgs: urls.slice(0, 4),
          caption: isPresent ? T.fridgePresent : T.fridgePast,
        });
        if (!game.touch) {
          game.input.requestLock();
        }
        if (!this.flags.photosAdded) {
          this.flags.photosAdded = true;
          for (const photo of game.cast.polaroidUrls) {
            game.ui.addPhoto(photo.url, '');
          }
        }
      },
    });
    const plugMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.016, 0.07, 8),
      new THREE.MeshStandardMaterial({
        color: 14606046,
        metalness: 0.8,
        roughness: 0.3,
        emissive: 4465152,
        emissiveIntensity: 0.6,
      }),
    );
    plugMesh.rotation.z = Math.PI / 2;
    plugMesh.position.copy(spots.sparkPlug).add(V(0, 0.04, 0));
    game.scene.add(plugMesh);
    plugMesh.visible = false;
    this.plugMesh = plugMesh;
    interact.add({
      id: 'plug',
      pos: () => spots.sparkPlug.clone().add(V(0, 0.1, 0)),
      radius: 2.2,
      era: 'past',
      prompt: T.plugPrompt,
      enabled: () => this.flags.omerTalked && !this.flags.plug,
      onUse: () => {
        this.flags.plug = true;
        this.flags.lastQuest = 'omer';
        plugMesh.visible = false;
        game.audio.pickup();
        game.ui.toast(`🔧 <b>המצת של עומר</b> — ${T.plugGot}`, 5000);
        this.objective(T.objPlugBack, {
          x: PLACES.shed.x,
          z: PLACES.shed.z,
        });
        game.save();
      },
    });
    interact.add({
      id: 'vespa',
      pos: () => game.vespa.pos.clone().add(V(0, 0.8, 0)),
      radius: 2.4,
      era: 'present',
      prompt: 'עלה על הווספה של עומר',
      enabled: () => this.flags.vespaKey && !game.vespa.riding,
      onUse: () => {
        game.vespa.mount();
        game.ui.hintKeys('<kbd>W</kbd>/<kbd>S</kbd> גז ובלם · <kbd>A</kbd>/<kbd>D</kbd> היגוי · <kbd>E</kbd> לרדת');
      },
    });
    this.emberMeshes = {};
    const addEmberPickup = (id, pos, isAvailable, onTaken, radius = 2) => {
      const mesh = emberMesh();
      mesh.position.copy(pos);
      game.scene.add(mesh);
      mesh.visible = false;
      this.emberMeshes[id] = mesh;
      interact.add({
        id: id,
        pos: () => mesh.position,
        mesh: mesh,
        era: 'present',
        radius: radius,
        prompt: 'קח את הגחלת',
        spin: 1.2,
        bob: 0.08,
        baseY: pos.y,
        enabled: () => isAvailable() && !this.flags[id],
        onUse: () => {
          this.flags[id] = true;
          mesh.visible = false;
          this.addEmber();
          onTaken?.();
        },
      });
    };
    const cistern = spots.cistern;
    addEmberPickup(
      'emberRuins',
      V(cistern.x + 0.2, cistern.y + 0.35, cistern.z + 0.1),
      () => this.flags.galTalked,
      () => this.onRuinsEmber(),
      3.4,
    );
    const towerTop = spots.waterTowerTop;
    addEmberPickup(
      'emberTower',
      V(towerTop.x, towerTop.y + 0.35, towerTop.z),
      () => this.flags.vespaKey,
      () => this.onTowerEmber(),
    );
    this.plugMesh.userData.era = 'past';
  }
  addEmber() {
    const flags = this.flags;
    flags.embers = (flags.embers || 0) + 1;
    flags.showEmbers = true;
    this.g.audio.pickup('ember');
    this.g.vibrate([40, 30, 120]);
    this.g.ui.toast(`🔥 <b>גחלת ${flags.embers} מתוך 3</b>`, 4500);
    this.g.player.oil = Math.min(100, this.g.player.oil + 30);
    this.g.save();
  }
  onEra(era) {
    if (this.chapter2?.active) {
      this.chapter2.onEra(era);
      return;
    }
    const isPast = era === 'past';
    for (const echo of Object.values(this.echoes)) {
      echo.root.visible = isPast && this.flags.stage !== 'prologue' && this.flags.stage !== 'prologue-cut';
    }
    for (const char of Object.values(this.g.chars)) {
      if (char.eraHome) {
        char.root.visible = era === 'present' && !!char.present;
      }
    }
    this.plugMesh.visible = isPast && this.flags.omerTalked && !this.flags.plug;
    for (const [id, mesh] of Object.entries(this.emberMeshes)) {
      mesh.visible = !isPast && !this.flags[id] && (id === 'emberRuins' ? this.flags.galTalked : this.flags.vespaKey);
    }
  }
  onShift(toPast) {
    if (toPast && !this.flags.seenPast) {
      this.flags.seenPast = true;
    }
  }
  onRespawn(died) {
    if (this.onRespawnHook) {
      this.onRespawnHook(died);
    }
  }
  onChase() {
    if (!this.flags.chaseHint) {
      this.flags.chaseHint = true;
      this.g.ui.toast(`<b>הוא ראה אותך.</b> ${T.monsterHint}`, 7000);
    }
  }
  begin(saved, jumpTarget = null) {
    this.stop();
    this.gen++;
    const game = this.g;
    this.flags = {
      notes: [],
    };
    game.ui.chat = [];
    game.ui.photos = [];
    game.player.battery = 100;
    game.player.oil = 100;
    game.player.setLamp(false);
    game.player.flashlightOn = false;
    game.player.nv = false;
    game.renderer.fx.uFade.value = 1;
    game.world.setDawn(0);
    const savedStage = saved?.flags?.stage;
    if (saved && (savedStage === 'prologue' || savedStage === 'prologue-cut')) {
      saved = null;
    }
    if (saved && savedStage === 'ch1') {
      this.flags.notes = saved.flags.notes || [];
      for (const chatMsg of saved.chat || []) {
        game.ui.chat.push(chatMsg);
      }
      this.run(async () => {
        game.enterPlay();
        await this.chapter1();
      });
      return;
    }
    if (saved && saved.flags) {
      this.flags = {
        ...saved.flags,
        notes: saved.flags.notes || [],
      };
      for (const chatMsg of saved.chat || []) {
        game.ui.chat.push(chatMsg);
      }
      game.player.battery = saved.battery ?? 80;
      game.player.oil = saved.oil ?? 80;
      game.clock = saved.clock ?? 12000;
      for (const noteId of this.flags.notes) {
        game.interact.remove(noteId);
      }
      if (this.flags.emberRuins) {
        game.interact.remove('emberRuins');
      }
      if (this.flags.emberTower) {
        game.interact.remove('emberTower');
      }
      this.run(() => this.resumeOpen(saved));
    } else if (jumpTarget) {
      this.run(() => this.jumpTo(jumpTarget));
    } else {
      this.run(() => this.prologue());
    }
  }
  async jumpTo(dest) {
    const game = this.g;
    const house = this.house;
    const spots = this.spots;
    const flags = this.flags;
    if (dest.startsWith('ch2')) {
      // 'ch2' = chapter 2 from where the player stopped; 'ch2-dusk|second|rewind|choice|ending' = a given beat
      await this.chapter2.run(dest.slice(4) || null);
      return;
    }
    game.enterPlay();
    game.date = '08.08.2024';
    if (dest === 'gather') {
      flags.stage = 'prologue';
      game.setEra('prologue');
      game.monster.deactivate();
      this.allowShift = false;
      this.respawnEra = 'prologue';
      game.clock = 85920;
      game.audio.setMode('prologue');
      game.audio.startParty(spots.speaker.x, spots.speaker.y, spots.speaker.z);
      this.placeChar('yoav', house.W3(4.6, 0.45, -8.7), house.rot, 'bar');
      this.placeChar('dolev', house.W3(0.4, 0.45, -9.5), house.rot + 0.3, 'dance');
      const omer = this.placeChar('omer', house.W3(-1.4, 0.45, -8), house.rot + Math.PI * 0.55, 'film');
      omer.eraHome = null;
      const playerStart = house.W3(1.5, 0.45, -6);
      game.player.setPosition(playerStart.x, playerStart.y, playerStart.z, house.rot);
      flags.cups = true;
      game.renderer.fx.uFade.value = 0;
      await this.prologueGather();
      return;
    }
    if (dest === 'ch1') {
      game.renderer.fx.uFade.value = 0;
      await this.chapter1();
      return;
    }
    game.setEra('present');
    game.audio.setMode('present');
    game.player.setLamp(true, 'blue');
    game.clock = 13200;
    game.renderer.fx.uFade.value = 0;
    if (dest === 'finale' || dest === 'ending') {
      Object.assign(flags, {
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
    const circle = PLACES.stoneCircle;
    const startPoints = {
      open: [house.spots.gate.x, house.spots.gate.z],
      gal: [circle.x + 3, circle.z - 6],
      omer: [PLACES.shed.x, PLACES.shed.z + 4],
      yoav: [PLACES.court.x + 1, PLACES.court.z - 9],
      finale: [house.spots.gate.x, house.spots.gate.z],
      ending: [circle.x + 1, circle.z + 1],
    };
    const [startX, startZ] = startPoints[dest] || startPoints.open;
    game.player.setPosition(startX, game.world.groundAt(startX, startZ, 100), startZ, game.player.yaw);
    if (dest === 'ending') {
      flags.stage = 'run';
      this.setupFriends();
      this.monsterActive = true;
      game.monster.activate(circle.x + 20, circle.z);
      await this.ending();
      return;
    }
    await this.openWorld(true);
  }
  async prologue() {
    const game = this.g;
    const house = this.house;
    const spots = this.spots;
    this.flags.stage = 'prologue';
    game.enterPlay();
    game.setEra('prologue');
    game.monster.deactivate();
    this.allowShift = false;
    game.clock = 81782;
    game.date = '08.08.2024';
    this.respawnEra = 'prologue';
    const door = spots.groceryDoor;
    game.player.setPosition(
      door.x,
      door.y ?? game.world.groundAt(door.x, door.z, 100),
      door.z,
      this.yawTo(door, {
        x: -4,
        z: 34,
      }),
    );
    game.player.flashlightOn = false;
    game.lock(true);
    await game.ui.titleCard(T.date[0], T.date[1], {
      hold: 2200,
    });
    await game.ui.titleCard(T.tagline1, '', {
      hold: 1800,
    });
    game.audio.setMode('prologue');
    game.audio.startParty(spots.speaker.x, spots.speaker.y, spots.speaker.z);
    await this.fadeIn(1200);
    game.lock(false);
    this.checkpoint('grocery', V(door.x, door.y, door.z), game.player.yaw);
    for (const chatMsg of T.chatStart) {
      this.msg(chatMsg, false);
    }
    game.ui.toast(`📱 3 הודעות חדשות בקבוצה <b>החבר׳ה 🔥</b> — ${game.touch ? 'כפתור 📱' : '<b>Tab</b>'} לפתיחה`, 6000);
    game.ui.hintKeys(
      game.touch
        ? 'ג׳ויסטיק — הליכה · גרירה — מבט · 📱 — טלפון'
        : '<kbd>W A S D</kbd> הליכה · <kbd>עכבר</kbd> מבט · <kbd>Shift</kbd> ריצה · <kbd>F</kbd> פנס · <kbd>Tab</kbd> טלפון',
      10000,
    );
    const gate = house.spots.gate;
    this.objective(T.objHome, {
      x: gate.x,
      z: gate.z,
    });
    this.placeChar('yoav', house.W3(4.6, 0.45, -8.7), house.rot, 'bar');
    this.placeChar('dolev', house.W3(0.4, 0.45, -9.5), house.rot + 0.3, 'dance');
    this.hideChars('gal');
    const omerGate = game.world.omerGate;
    const omer = this.placeChar('omer', V(omerGate.x, omerGate.y, omerGate.z), omerGate.rot, 'peek');
    omer.eraHome = null;
    const distToOmerGate = () => Math.hypot(game.player.pos.x - omerGate.x, game.player.pos.z - omerGate.z);
    let reachedHome = false;
    let metOmer = false;
    this.run(async () => {
      await this.until(() => reachedHome || distToOmerGate() < 11);
      if (!reachedHome) {
        omer.faceTowards(game.player.pos.x, game.player.pos.z);
        omer.lookAt(game.camera.position);
        game.audio.tone(880, 0.08, {
          vol: 0.05,
        });
        this.say('פססט! יפתח!', 'omer', 2000);
        await this.until(() => reachedHome || distToOmerGate() < 4.5);
        if (!reachedHome) {
          await this.talk(T.omerGate, ['omer']);
          metOmer = true;
          if (!reachedHome) {
            game.ui.toast(T.omerFollow, 2500);
            omer.setPose('idle');
            omer.walkPath([[omerGate.x + omerGate.outward.x * 2.2, omerGate.z + omerGate.outward.z * 2.2]], 1.6);
            await this.wait(1.2);
            if (!reachedHome) {
              this.followers.push(omer);
            }
          }
        }
      }
    });
    await this.until(() => this.atHome() && !game.player.locked);
    reachedHome = true;
    this.followers = [];
    game.clock = Math.max(game.clock, 85260);
    this.objective(T.objCups, house.spots.yoavBar);
    const omerNearby = Math.hypot(omer.position.x - gate.x, omer.position.z - gate.z) < 25;
    if (metOmer && omerNearby) {
      omer.walkPath(
        this.housePath([
          [9.6, 9.5],
          [9.6, -12.4],
          [5, -12.6],
          [5, -10.6],
          [-1.4, -8],
        ]),
        2.4,
        () => {
          omer.setPose('film');
          omer.face(house.rot + Math.PI * 0.55);
        },
      );
    } else {
      omer.lookAt(null);
      this.placeChar('omer', house.W3(-1.4, 0.45, -8), house.rot + Math.PI * 0.55, 'film');
      if (!metOmer) {
        game.ui.toast(T.omerFirst, 3500);
      }
    }
    const yoav = this.charOf('yoav');
    this.charOf('dolev');
    this.addPartyTalks();
    await this.until(() => this.near(yoav.position, 2.6)());
    await this.talk(T.yoavCups, ['yoav']);
    this.flags.cups = true;
    game.audio.pickup();
    this.objective(T.objWaitGal, house.spots.deckCenter);
    await this.wait(9);
    await this.prologueGather();
  }
  async prologueGather() {
    const game = this.g;
    const house = this.house;
    const spots = this.spots;
    const yoav = this.charOf('yoav');
    const dolev = this.charOf('dolev');
    const gal = this.placeChar('gal', house.W3(2, 0, 18), house.rot + Math.PI, 'idle');
    const galLamp = makeLamp();
    gal.arms[0].hand.add(galLamp);
    galLamp.position.set(0, -0.08, 0.06);
    galLamp.userData.flame.visible = false;
    this.galLamp = galLamp;
    this.say('ערב טוב קציר!', 'gal', 2200);
    const galStand = house.W3(1, 0.45, -8.2);
    gal.walkPath(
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
    const walkStartTime = game.time;
    await this.until(() => !gal.path || game.time - walkStartTime > 30);
    if (gal.path) {
      gal.stop();
      const arrival = house.W3(1, 0.45, -8.6);
      gal.setPosition(arrival.x, arrival.y, arrival.z);
    }
    gal.faceTowards(game.player.pos.x, game.player.pos.z);
    gal.setPose('hold');
    this.removePartyTalks();
    const playerSpot = house.W3(-0.6, 0.45, -6.6);
    game.player.setPosition(playerSpot.x, playerSpot.y, playerSpot.z, this.yawTo(playerSpot, galStand));
    yoav.setPose('idle');
    dolev.setPose('idle');
    dolev.faceTowards(galStand.x, galStand.z);
    await this.talk(T.galArrives, ['gal', 'dolev', 'yoav']);
    const shoveFx = () => {
      game.shake(0.6);
      game.vibrate([60]);
      game.audio.burst(0.15, {
        freq: 300,
        q: 0.6,
        vol: 0.35,
      });
    };
    const fightLines = [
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
        do: shoveFx,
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
        do: shoveFx,
      },
    ];
    await this.talk(fightLines, ['gal', 'yoav', 'dolev', 'omer']);
    galLamp.parent.remove(galLamp);
    const tableLamp = makeLamp();
    tableLamp.scale.setScalar(1.25);
    tableLamp.position.copy(spots.coffeeTable).add(V(0, 0.02, 0));
    tableLamp.rotation.y = house.rot + 1.2;
    tableLamp.userData.flame.visible = false;
    game.scene.add(tableLamp);
    this.tableLamp = tableLamp;
    gal.setPose('idle');
    game.ui.toast(T.galLeaves, 3000);
    game.audio.burst(0.2, {
      freq: 200,
      q: 0.5,
      vol: 0.4,
      delay: 3,
    });
    gal.walkPath(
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
        gal.root.visible = false;
      },
    );
    yoav.setPose('bar');
    dolev.setPose('idle');
    this.flags.stage = 'prologue';
    this.objective(T.objLight, {
      x: spots.coffeeTable.x,
      z: spots.coffeeTable.z,
      y: spots.coffeeTable.y,
    });
    this.addPartyTalks(true);
    let lampLit = false;
    game.interact.add({
      id: 'lightLamp',
      pos: () => spots.coffeeTable.clone().add(V(0, 0.15, 0)),
      radius: 2.4,
      era: 'prologue',
      prompt: T.lightPrompt,
      once: true,
      onUse: () => {
        lampLit = true;
      },
    });
    await this.until(() => lampLit);
    this.removePartyTalks();
    await this.explosion();
    await this.chapter1();
  }
  houseLocal(pos) {
    const house = this.house;
    const cos = Math.cos(house.rot);
    const sin = Math.sin(house.rot);
    const dx = pos.x - house.x;
    const dz = pos.z - house.z;
    return {
      lx: dx * cos - dz * sin,
      lz: dx * sin + dz * cos,
    };
  }
  atHome(pos = this.g.player.pos) {
    const { lx: lx, lz: lz } = this.houseLocal(pos);
    return Math.abs(lx) < 12.5 && lz > -17.5 && lz < 13.5;
  }
  housePath(localPoints) {
    return localPoints.map(([lx, lz]) => {
      const pos = this.house.W3(lx, 0, lz);
      return [pos.x, pos.z];
    });
  }
  yawTo(from, to) {
    return Math.atan2(-(to.x - from.x), -(to.z - from.z));
  }
  addPartyTalks(afterFight = false) {
    const game = this.g;
    for (const id of ['yoav', 'dolev', 'omer']) {
      const char = this.charOf(id);
      game.interact.add({
        id: 'party-' + id,
        pos: () => char.position.clone().add(V(0, 1.5, 0)),
        radius: 2.6,
        era: 'prologue',
        prompt: `דבר עם ${CAST[id].short}`,
        enabled: () => char.root.visible && (id !== 'yoav' || this.flags.cups || afterFight),
        onUse: () =>
          this.run(async () => {
            const lines = afterFight ? T.beforeLight[id] : id === 'dolev' ? T.dolevParty : id === 'omer' ? T.omerParty : T.yoavCups;
            await this.talk(lines, [id]);
          }),
      });
    }
  }
  removePartyTalks() {
    for (const id of ['yoav', 'dolev', 'omer']) {
      this.g.interact.remove('party-' + id);
    }
  }
  async explosion() {
    const game = this.g;
    const house = this.house;
    const fx = game.renderer.fx;
    this.spots;
    game.lock(true);
    this.flags.stage = 'prologue-cut';
    game.player.flashlightOn = false;
    game.clock = 86282;
    this.tableLamp.visible = false;
    game.player.setLamp(true, 'blue');
    game.player.oil = 100;
    game.ui.setObjective('');
    game.audio.stopParty(true);
    game.audio.whisper(-0.6);
    await this.wait(0.9);
    game.audio.whisper(0.7);
    fx.uSaturation.value = 0.3;
    game.audio.heartbeat(1);
    await this.wait(0.7);
    game.audio.heartbeat(1);
    fx.uGlitch.value = 0.5;
    game.audio.glitch();
    await this.wait(0.6);
    fx.uGlitch.value = 0;
    game.audio.explosion();
    game.vibrate([400, 100, 600]);
    const startTime = game.time;
    const camOrigin = game.camera.position.clone();
    game.camOverride = () => {
      const elapsed = game.time - startTime;
      house.animateExplosion(elapsed);
      game.camera.position.copy(camOrigin).add(V((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3));
      fx.uWhite.value = clamp(elapsed * 1.4, 0, 1);
    };
    game.shake(2);
    await this.wait(1.4);
    game.camOverride = null;
    fx.uWhite.value = 0;
    fx.uFade.value = 1;
    fx.uSaturation.value = 0.86;
    house.setFrozenExplosion(false);
    game.ui.embers(true);
    await game.ui.titleCard('הבית השרוף', 'של יפתח', {
      style: 'fire',
      hold: 3600,
      fadeIn: 1200,
      fadeOut: 1400,
    });
    game.ui.embers(false);
    await game.ui.titleCard(T.tagline2, '', {
      hold: 1600,
    });
    this.hideChars('yoav', 'dolev', 'omer', 'gal');
    game.lock(false);
  }
  async chapter1() {
    const game = this.g;
    const spots = this.spots;
    const house = this.house;
    this.flags.stage = 'ch1';
    this.respawnEra = 'present';
    game.lock(true);
    game.setEra('present');
    game.clock = 11580;
    game.audio.setMode('present');
    game.player.setLamp(true, 'blue');
    game.player.oil = 100;
    const wakePos = spots.wakeUp;
    game.player.setPosition(wakePos.x, wakePos.y, wakePos.z, house.rot + Math.PI * 0.85, -0.2);
    await game.ui.titleCard(T.ch1[0], T.ch1[1], {
      style: 'chapter',
      hold: 2200,
    });
    const riseStart = game.time;
    game.camOverride = () => {
      const t = Math.min(1, (game.time - riseStart) / 3.2);
      const eased = t * t * (3 - t * 2);
      game.camera.position.set(wakePos.x, wakePos.y + 0.25 + eased * 1.38, wakePos.z);
      game.camera.rotation.set((1 - eased) * -0.9 + eased * -0.15, game.player.yaw, (1 - eased) * 0.6, 'YXZ');
      game.renderer.fx.uFade.value = 1 - Math.min(1, t * 1.6);
    };
    this.narr(T.narrIntro, 5600);
    await this.wait(3.3);
    game.camOverride = null;
    game.renderer.fx.uFade.value = 0;
    await this.wait(2.3);
    this.narr(T.narrWake, 4500);
    game.player.flashlightOn = true;
    game.audio.click?.(0.5);
    game.lock(false);
    game.ui.hintKeys(
      game.touch
        ? '🔦 — פנס · 📸 — פלאש · NV — ראיית לילה'
        : '<kbd>F</kbd> פנס · <kbd>N</kbd> ראיית לילה · <kbd>C</kbd> התכופפות · <kbd>V</kbd> מצלמה',
      9000,
    );
    this.objective(T.objExit, house.spots.gate);
    this.checkpoint('burnt-house', V(wakePos.x, wakePos.y, wakePos.z), game.player.yaw);
    this.run(async () => {
      await this.wait(6);
      for (const chatMsg of T.chatAfter) {
        this.msg(chatMsg, !chatMsg.sys);
        await this.wait(2.2);
      }
    });
    await this.until(() => {
      const playerPos = game.player.pos;
      const gate = house.spots.gate;
      return Math.hypot(playerPos.x - gate.x, playerPos.z - gate.z) < 4 || !this.atHome();
    });
    const sighting = this.sightingSpot();
    const streetLights = game.world.streetLights;
    const sightLamp = sighting.lamp;
    if (sightLamp) {
      sightLamp.era.present = 1;
      sightLamp.level = 1;
      sightLamp.flicker = 1;
      streetLights._writeLevels(true);
    }
    game.monster.u.uHeat.value = 2.2;
    game.monster.activate(sighting.x, sighting.z);
    game.monster.state = 'scripted';
    game.monster.speed = 0;
    game.monster.yaw = Math.atan2(game.player.pos.x - sighting.x, game.player.pos.z - sighting.z);
    game.monster.root.rotation.y = game.monster.yaw;
    const sightStart = game.time;
    await this.until(() => {
      const monsterPos = game.monster.pos;
      const camera = game.camera;
      const viewDir = V(0, 0, 0);
      camera.getWorldDirection(viewDir);
      return (
        V(monsterPos.x - camera.position.x, monsterPos.y + 1.8 - camera.position.y, monsterPos.z - camera.position.z)
          .normalize()
          .dot(viewDir) > 0.82 || game.time - sightStart > 14
      );
    });
    game.audio.stinger();
    game.vibrate([120]);
    await this.wait(2.4);
    for (let i = 0; i < 30; i++) {
      game.monster.u.uDissolve.value = i / 30;
      await this.wait(0.03);
    }
    game.monster.deactivate();
    game.monster.u.uDissolve.value = 0;
    game.monster.u.uHeat.value = 1;
    if (sightLamp) {
      sightLamp.era.present = 0;
      sightLamp.level = 0;
      sightLamp.flicker = 0;
      sightLamp.cur = 0;
      streetLights._writeLevels(true);
      game.audio.burst(0.08, {
        freq: 2400,
        q: 1.5,
        vol: 0.25,
      });
    }
    this.narr(T.narrSighting, 5200);
    await this.wait(5.5);
    game.ui.toast(T.lampPull, 4000);
    this.allowShift = true;
    this.objective(game.touch ? T.objShiftTouch : T.objShift, null);
    game.ui.hintKeys(game.touch ? '⌛ — קפיצה בזמן' : '<kbd>Q</kbd> — קפיצה בזמן', 12000);
    await this.until(() => this.era === 'past');
    this.oilDrain = 1.1;
    game.ui.toast(T.frozenToast, 6000);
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
    const gate = this.house.spots.gate;
    const world = this.g.world;
    let best = null;
    for (const lamp of world.streetLights.lamps) {
      if (lamp.kind !== 'street') {
        continue;
      }
      const dist = Math.hypot(lamp.x - gate.x, lamp.z - gate.z);
      if (!(dist < 22) && !(dist > 42) && !(lamp.z > gate.z)) {
        if (
          world.colliders.lineOfSight(gate.x, gate.z, lamp.x, lamp.z, world.hm.heightAt(gate.x, gate.z) + 1.6) &&
          (!best || Math.abs(dist - 32) < Math.abs(best.d - 32))
        ) {
          best = {
            x: lamp.x,
            z: lamp.z,
            d: dist,
            lamp: lamp,
          };
        }
      }
    }
    if (best) {
      return best;
    }
    for (const node of this.g.nav.nodes) {
      const dist = Math.hypot(node.x - gate.x, node.z - gate.z);
      if (dist > 26 && dist < 40 && node.z < gate.z && (!best || Math.abs(dist - 32) < Math.abs(best.d - 32))) {
        best = {
          ...node,
          d: dist,
        };
      }
    }
    return (
      best || {
        x: gate.x + 5,
        z: gate.z - 30,
      }
    );
  }
  async openWorld(firstEntry) {
    const game = this.g;
    const flags = this.flags;
    flags.stage = 'open';
    this.allowShift = true;
    this.respawnEra = 'present';
    if (firstEntry) {
      this.objective(T.objFriends, null);
      game.ui.toast(`📱 המשימות והמפה בטלפון — ${game.touch ? 'כפתור 📱' : '<b>Tab</b> / <b>M</b>'}`, 6000);
      this.checkpoint('burnt-house', this.house.spots.gate, game.player.yaw);
    }
    game.monster.activate(0, 0);
    game.monster.state = 'gone';
    game.monster.timer = firstEntry ? 25 : 12;
    game.monster.root.visible = false;
    this.monsterActive = true;
    game.monster.safeZones = [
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
    const quests = [];
    if (!flags.galDone) {
      quests.push(this.run(() => this.questGal()));
    }
    if (!flags.omerDone) {
      quests.push(this.run(() => this.questOmer()));
    }
    if (!flags.dolevDone) {
      quests.push(this.run(() => this.questYoav()));
    }
    this.updateOpenObjective();
    await this.until(() => (flags.embers || 0) >= 3);
    await this.finale();
  }
  updateOpenObjective() {
    const flags = this.flags;
    const spots = this.spots;
    const house = this.house;
    const circle = PLACES.stoneCircle;
    if (flags.stage !== 'open' || this.chasing || (flags.embers || 0) >= 3) {
      return;
    }
    const questObjectives = {
      gal: () => {
        if (!flags.galTalked || flags.galDone) {
          return null;
        }
        const pos = this.g.player.pos;
        const fenceGap = {
          x: PLACES.fenceGap.x,
          z: PLACES.fenceGap.z,
        };
        const insideVillage = insideFence(pos.x, pos.z);
        if (flags.emberRuins) {
          if (insideVillage) {
            return [
              T.objGalBack,
              {
                x: circle.x,
                z: circle.z,
              },
            ];
          } else {
            return [T.objHoleBack, fenceGap];
          }
        } else if (insideVillage) {
          return [T.objHole, fenceGap];
        } else {
          return [
            T.objRuins,
            {
              x: spots.cistern.x,
              z: spots.cistern.z,
            },
          ];
        }
      },
      omer: () =>
        flags.omerTalked && !flags.omerDone
          ? flags.plug
            ? flags.vespaKey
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
            : [T.objPlug, house.spots.barberChair]
          : null,
    };
    const current = (flags.lastQuest && questObjectives[flags.lastQuest]?.()) || questObjectives.gal() || questObjectives.omer();
    if (current) {
      if (this.obj?.text !== current[0]) {
        this.objective(current[0], current[1], false);
      }
      return;
    }
    const playerPos = this.g.player.pos;
    const toFind = [];
    if (!flags.galTalked) {
      toFind.push([
        'גל',
        {
          x: circle.x,
          z: circle.z,
        },
      ]);
    }
    if (!flags.omerTalked) {
      toFind.push([
        'עומר',
        {
          x: PLACES.shed.x,
          z: PLACES.shed.z,
        },
      ]);
    }
    if (!flags.yoavTalked || !flags.dolevDone) {
      toFind.push([
        'יואב',
        {
          x: PLACES.court.x,
          z: PLACES.court.z - 12,
        },
      ]);
    }
    if (!toFind.length) {
      return;
    }
    toFind.sort((a, b) => Math.hypot(a[1].x - playerPos.x, a[1].z - playerPos.z) - Math.hypot(b[1].x - playerPos.x, b[1].z - playerPos.z));
    const text = toFind.length === 3 ? T.objFriends : `מצא את ${toFind.map((friend) => friend[0]).join(', ')} · גחלים: ${flags.embers || 0}/3`;
    const nearest = toFind[0][1];
    if (this.obj?.text !== text || this.obj?.target?.x !== nearest.x) {
      this.objective(text, nearest, false);
    }
  }
  setupFriends() {
    const flags = this.flags;
    const world = this.g.world;
    const galSeat = this.g.world.landmarks.seats[2];
    const gal = this.placeChar('gal', V(galSeat.x, galSeat.y - 0.5, galSeat.z), Math.atan2(-1, 0.1), 'sit');
    gal.eraHome = 'present';
    gal.noGround = true;
    gal.position.y = galSeat.y - 0.52;
    const omerSeat = world.spots.omerSeat;
    const omer = this.placeChar('omer', V(omerSeat.x, omerSeat.y - 0.42, omerSeat.z), Math.PI * 0.9, 'sit');
    omer.eraHome = 'present';
    omer.noGround = true;
    if (flags.dolevDone) {
      this.placeAtLookout('yoav', 4, 'sit');
      this.placeAtLookout('dolev', 6, 'sit');
    } else {
      const courtPos = V(PLACES.court.x - 3, 0, PLACES.court.z - 12);
      const yoav = this.placeChar('yoav', courtPos, 0.6, 'pant');
      yoav.eraHome = 'present';
      this.hideChars('dolev');
      this.charOf('dolev').eraHome = 'present';
    }
    if (flags.omerDone) {
      flags.galDone;
    }
  }
  placeAtLookout(id, seatIndex, pose = 'sit') {
    const seat = this.g.world.landmarks.seats[seatIndex];
    const char = this.placeChar(id, V(seat.x, seat.y - 0.52, seat.z), Math.atan2(PLACES.stoneCircle.x - seat.x, PLACES.stoneCircle.z - seat.z), pose);
    char.eraHome = 'present';
    char.noGround = true;
    char.position.y = seat.y - 0.52;
    return char;
  }
  async questGal() {
    const game = this.g;
    const flags = this.flags;
    const gal = this.charOf('gal');
    if (flags.galTalked) {
      if (!flags.emberRuins) {
        this.emberMeshes.emberRuins.visible = true;
      }
    } else {
      await this.until(() => this.era === 'present' && this.near(gal.position, 5)());
      await this.talk(T.galTalk, ['gal']);
      flags.galTalked = true;
      flags.lastQuest = 'gal';
      this.checkpoint('lookout', V(PLACES.stoneCircle.x + 3, null, PLACES.stoneCircle.z - 6), Math.atan2(1, 0));
      this.emberMeshes.emberRuins.visible = true;
      this.updateOpenObjective();
      game.save();
    }
    game.interact.add({
      id: 'talk-gal',
      pos: () => gal.position.clone().add(V(0, 1.1, 0)),
      radius: 2.6,
      era: 'present',
      prompt: 'דבר עם גל',
      enabled: () => gal.root.visible && flags.galTalked && !this.talking,
      onUse: () =>
        this.run(async () => {
          if (!flags.emberRuins || flags.galDone) {
            await this.talk(T.galIdle, ['gal']);
          }
        }),
    });
    await this.until(() => flags.emberRuins);
    await this.until(() => this.era === 'present' && this.near(gal.position, 5)());
    await this.talk(T.galEmber, ['gal']);
    flags.galDone = true;
    this.refreshTasks();
    this.updateOpenObjective();
    game.save();
  }
  onRuinsEmber() {
    const game = this.g;
    this.flags.lastQuest = 'gal';
    this.updateOpenObjective();
    game.monster.spawnHidden(22, 40);
    game.monster.state = 'investigate';
    game.monster.goTo(game.player.pos.x, game.player.pos.z);
    game.monster.timer = 15;
    game.audio.whisper(0.8);
  }
  async questOmer() {
    const game = this.g;
    const flags = this.flags;
    const omer = this.charOf('omer');
    if (!flags.omerTalked) {
      await this.until(() => this.era === 'present' && this.near(omer.position, 5.5)());
      await this.talk(T.omerTalk, ['omer']);
      game.input.exitLock();
      await game.ui.viewer({
        note: T.omerFrame,
        sig: 'REC ● 08.08.2024 23:58:09',
      });
      if (!game.touch) {
        game.input.requestLock();
      }
      await this.talk(T.omerTalk2, ['omer']);
      flags.omerTalked = true;
      flags.lastQuest = 'omer';
      this.checkpoint('shed', V(PLACES.shed.x, null, PLACES.shed.z + 3), 0);
      this.objective(T.objPlug, this.house.spots.barberChair);
      game.save();
    }
    game.interact.add({
      id: 'talk-omer',
      pos: () => omer.position.clone().add(V(0, 1.1, 0)),
      radius: 2.6,
      era: 'present',
      prompt: 'דבר עם עומר',
      enabled: () => omer.root.visible && flags.omerTalked && (flags.vespaKey || !flags.plug),
      onUse: () =>
        this.run(async () => {
          await this.talk(T.omerIdle, ['omer']);
        }),
    });
    if (!flags.vespaKey) {
      await this.until(() => flags.plug && this.era === 'present' && this.near(omer.position, 5)());
      await this.talk(T.omerFix, ['omer']);
      flags.vespaKey = true;
      game.audio.pickup();
      game.ui.toast('🛵 <b>קיבלת את הווספה של עומר</b> — לחץ E ליד הווספה כדי לעלות', 6000);
      this.objective(T.objTower, {
        x: PLACES.waterTower.x,
        z: PLACES.waterTower.z + 4,
      });
      game.save();
    }
    this.emberMeshes.emberTower.visible = !flags.emberTower;
    if (!flags.emberTower) {
      await this.until(() => game.player.pos.y > this.spots.waterTowerTop.y - 0.5 || flags.emberTower);
      if (!flags.emberTower && this.era === 'past') {
        game.ui.toast(`⬆ ${T.towerHint}`, 5000);
      }
      await this.until(() => flags.emberTower);
    }
    flags.omerDone = true;
    this.refreshTasks();
    this.updateOpenObjective();
    game.save();
  }
  onTowerEmber() {
    const game = this.g;
    this.msg({
      from: 'omer',
      text: 'אחי ראיתי משהו זז ליד המגדל. תרד משם מהר.',
      time: '04:2' + Math.floor(Math.random() * 9),
    });
    game.monster.spawnHidden(30, 50);
    game.monster.state = 'investigate';
    game.monster.goTo(PLACES.waterTower.x, PLACES.waterTower.z + 6);
    game.monster.timer = 20;
  }
  async questYoav() {
    const game = this.g;
    const flags = this.flags;
    const yoav = this.charOf('yoav');
    this.charOf('dolev');
    await this.until(() => this.era === 'present' && this.near(yoav.position, 6)());
    if (!flags.yoavTalked) {
      await this.talk(T.yoavTalk, ['yoav']);
      flags.yoavTalked = true;
      flags.lastQuest = 'yoav';
      this.updateOpenObjective();
    }
    this.checkpoint('court', V(yoav.position.x + 2, null, yoav.position.z + 2), game.player.yaw);
    await this.dolevChase();
    await this.talk(T.dolevCaught, ['dolev', 'yoav']);
    this.addEmber();
    flags.emberDolev = true;
    flags.dolevDone = true;
    game.monster.hold = false;
    this.refreshTasks();
    this.updateOpenObjective();
    const circle = PLACES.stoneCircle;
    for (const [id, seatIndex] of [
      ['yoav', 4],
      ['dolev', 6],
    ]) {
      const char = this.charOf(id);
      char.setPose('idle');
      char.walkPath(game.nav.path(char.position.x, char.position.z, circle.x + 4, circle.z - 5), 3.4, () =>
        this.placeAtLookout(id, seatIndex, 'sit'),
      );
      char.path.noCollide = true;
    }
    game.save();
  }
  dolevRoute() {
    const nav = this.g.nav;
    const waypoints = [
      [PLACES.court.x + 8, PLACES.court.z + 6],
      [118, 30],
      [150, -70],
      [70, -190],
      [5, -110],
      [-62, -42],
      [PLACES.playground.x + 2, PLACES.playground.z - 2],
    ];
    let path = [];
    for (let i = 1; i < waypoints.length; i++) {
      path = path.concat(nav.path(waypoints[i - 1][0], waypoints[i - 1][1], waypoints[i][0], waypoints[i][1]));
    }
    return [
      {
        x: waypoints[0][0],
        z: waypoints[0][1],
      },
      ...path,
    ];
  }
  async dolevChase() {
    const game = this.g;
    this.flags;
    const dolev = this.charOf('dolev');
    const yoav = this.charOf('yoav');
    const route = this.dolevRoute();
    let caught = false;
    let routeIndex = 0;
    let respawned = false;
    this.chasing = true;
    const resetChase = () => {
      routeIndex = 0;
      dolev.root.visible = true;
      dolev.frozen = false;
      dolev.setPosition(route[0].x, game.world.groundAt(route[0].x, route[0].z, 100), route[0].z);
      dolev.setPose('hold');
      dolev.stop();
      respawned = false;
    };
    resetChase();
    this.onRespawnHook = () => {
      respawned = true;
    };
    dolev.lookAt(game.camera.position);
    this.say(T.dolevTaunt[0], 'dolev', 2500);
    game.audio.whisper(0.4);
    await this.wait(1.4);
    this.objective(T.objChase, null);
    game.ui.toast('🔥 <b>דולב מחזיק גחלת.</b> הוא מהיר — אולי הווספה תעזור.', 5000);
    let monsterSent = false;
    yoav.setPose('idle');
    const lastTaunt = {
      t: 0,
    };
    while (!caught) {
      if (respawned) {
        resetChase();
        await this.wait(1);
      }
      const playerPos = game.player.pos;
      const dist = Math.hypot(playerPos.x - dolev.position.x, playerPos.z - dolev.position.z);
      if (dist < 2.4 || (routeIndex >= route.length - 1 && dist < 4)) {
        caught = true;
        break;
      }
      if (!dolev.path) {
        if (routeIndex < route.length - 1 && dist < 20) {
          routeIndex++;
          dolev.walkPath([route[routeIndex]], 5.4);
          dolev.path.noCollide = true;
        } else if (game.time - lastTaunt.t > 4.5 && dist < 45) {
          lastTaunt.t = game.time;
          dolev.faceTowards(playerPos.x, playerPos.z);
          this.say(T.dolevTaunt[1 + Math.floor(Math.random() * (T.dolevTaunt.length - 1))], 'dolev', 2200);
        }
      }
      if (dolev.path) {
        dolev.setPose('idle');
      }
      this.obj.target = {
        x: dolev.position.x,
        z: dolev.position.z,
      };
      const yoavDist = Math.hypot(yoav.position.x - dolev.position.x, yoav.position.z - dolev.position.z);
      if (!yoav.path && yoavDist > 12) {
        yoav.walkPath([[dolev.position.x - 5, dolev.position.z - 5]], 4.6);
        yoav.path.noCollide = true;
      }
      if (!monsterSent && routeIndex >= 3) {
        monsterSent = true;
        game.monster.spawnHidden(25, 45);
        game.monster.state = 'investigate';
        game.monster.goTo(dolev.position.x, dolev.position.z);
        game.monster.timer = 20;
      }
      await this.wait(0.1);
    }
    this.onRespawnHook = null;
    this.chasing = false;
    dolev.stop();
    yoav.stop();
    game.monster.hold = true;
    if (game.vespa.riding) {
      game.vespa.dismount();
    }
    yoav.setPosition(dolev.position.x + 2, dolev.position.y, dolev.position.z + 1.5);
    yoav.faceTowards(dolev.position.x, dolev.position.z, true);
    dolev.setPose('scared');
    await this.wait(0.6);
    dolev.setPose('idle');
  }
  async finale() {
    const game = this.g;
    const flags = this.flags;
    const spots = this.spots;
    const house = this.house;
    flags.stage = 'final';
    game.clock = Math.max(game.clock, 19860);
    await this.wait(2);
    this.msg(T.galThree);
    this.allowShift = false;
    this.objective(T.objHouse, {
      x: spots.coffeeTable.x,
      z: spots.coffeeTable.z,
    });
    this.refreshTasks();
    this.checkpoint('final-house', house.spots.gate, game.player.yaw);
    game.world.setDawn(0.12);
    this.placeAtLookout('yoav', 4, 'sit');
    this.placeAtLookout('dolev', 6, 'sit');
    let relightUsed = false;
    game.interact.add({
      id: 'relight',
      pos: () => spots.coffeeTable.clone().add(V(0, 0.2, 0)),
      radius: 2.6,
      era: 'present',
      prompt: T.relightPrompt,
      onUse: () => {
        relightUsed = true;
      },
    });
    await this.until(() => relightUsed);
    game.interact.remove('relight');
    await this.relight();
    await this.run(() => this.finalRun());
  }
  async relight() {
    const game = this.g;
    const house = this.house;
    const fx = game.renderer.fx;
    game.lock(true);
    game.monster.hold = true;
    game.audio.pickup('ember');
    game.player.setLamp(true, 'orange');
    game.player.oil = 100;
    game.vibrate([200, 100, 200]);
    fx.uWhite.value = 0.6;
    await this.wait(0.15);
    fx.uWhite.value = 0;
    const flames = game.world.flames;
    const rand = this.R;
    for (let attempt = 0, flameCount = 0; attempt < 160 && flameCount < 36; attempt++) {
      const wall = Math.floor(rand() * 4);
      const lx = wall < 2 ? (wall ? 6.2 : -6.2) + rand.range(-0.5, 0.5) : rand.range(-6.4, 6.4);
      const lz = wall >= 2 ? (wall === 2 ? 4.9 : -4.9) + rand.range(-0.5, 0.5) : rand.range(-5, 5);
      const pos = house.W3(lx, 0.1 + rand() * 1.8, lz);
      if (!(Math.hypot(pos.x - game.player.pos.x, pos.z - game.player.pos.z) < 3.2)) {
        flames.add(pos.x, pos.y, pos.z, 0.6 + rand() * 1);
        flameCount++;
      }
    }
    game.world.mats.u.uEmber.value = 1.8;
    game.audio.explosion();
    game.shake(1);
    const door = house.spots.frontDoor;
    game.monster.hold = false;
    game.monster.spawnAt(door.x, door.z);
    game.monster.state = 'scripted';
    game.monster.yaw = Math.atan2(game.player.pos.x - door.x, game.player.pos.z - door.z);
    game.monster.root.rotation.y = game.monster.yaw;
    game.player.yaw = this.yawTo(game.player.pos, door);
    game.player.pitch = 0.08;
    game.audio.scream();
    await this.wait(1.8);
    game.lock(false);
    this.flags.stage = 'run';
    this.objective(T.objRun, {
      x: PLACES.stoneCircle.x,
      z: PLACES.stoneCircle.z,
    });
    this.checkpoint(
      'final-run',
      house.spots.yardView,
      this.yawTo(house.spots.yardView, {
        x: PLACES.stoneCircle.x,
        z: PLACES.stoneCircle.z,
      }),
    );
    game.monster.state = 'chase';
    game.monster.aggression = 0.9;
    game.monster.safeZones = [];
    game.audio.startMusic('chase');
    game.audio.setMusicPulse(1);
  }
  async finalRun() {
    const game = this.g;
    this.flags;
    const circle = PLACES.stoneCircle;
    const staminaTimer = setInterval(() => {
      if (game.player) {
        game.player.stamina = Math.min(100, game.player.stamina + 1.2);
      }
    }, 100);
    this.onRespawnHook = () => {
      game.monster.spawnHidden(20, 30);
      game.monster.state = 'chase';
      game.world.setDawn(0.18);
    };
    let shoutStage = 0;
    await this.until(() => {
      const dist = Math.hypot(game.player.pos.x - circle.x, game.player.pos.z - circle.z);
      if (dist < 90 && shoutStage === 0) {
        shoutStage = 1;
        this.say(T.finaleShout[0], 'gal', 2400);
      }
      if (dist < 45 && shoutStage === 1) {
        shoutStage = 2;
        this.say(T.finaleShout[1], 'yoav', 2200);
      }
      if (dist < 22 && shoutStage === 2) {
        shoutStage = 3;
        this.say(T.finaleShout[2], 'omer', 2200);
      }
      return dist < 4.5;
    });
    clearInterval(staminaTimer);
    this.onRespawnHook = null;
    if (game.vespa.riding) {
      game.vespa.dismount();
    }
    let embersPlaced = false;
    game.interact.add({
      id: 'place',
      pos: () => V(circle.x, this.spots.firePit.y + 0.4, circle.z),
      radius: 3.5,
      era: 'present',
      prompt: T.placePrompt,
      onUse: () => {
        embersPlaced = true;
      },
    });
    game.monster.aggression = 0.55;
    await this.until(() => embersPlaced);
    game.interact.remove('place');
    await this.ending();
  }
  async ending() {
    const game = this.g;
    const circle = PLACES.stoneCircle;
    game.renderer.fx;
    this.flags.stage = 'end';
    game.lock(true);
    game.audio.stopMusic();
    this.letterbox(true);
    game.player.setLamp(false);
    const firePit = this.spots.firePit;
    const flames = game.world.flames;
    for (let i = 0; i < 14; i++) {
      flames.add(circle.x + (Math.random() - 0.5) * 1.2, firePit.y + 0.1, circle.z + (Math.random() - 0.5) * 1.2, 1.2 + Math.random());
    }
    game.audio.pickup('ember');
    const monster = game.monster;
    monster.state = 'scripted';
    const monsterPos = V(circle.x + 9, 0, circle.z - 3);
    monster.spawnAt(monsterPos.x, monsterPos.z);
    monster.yaw = Math.atan2(circle.x - monsterPos.x, circle.z - monsterPos.z);
    monster.root.rotation.y = monster.yaw;
    const camFrom = V(circle.x - 9, firePit.y + 2.4, circle.z + 6);
    const camTo = V(circle.x - 6, firePit.y + 2, circle.z + 4);
    this.shot([camFrom, camTo], [V(monsterPos.x, firePit.y + 1.6, monsterPos.z), V(monsterPos.x, firePit.y + 1.8, monsterPos.z)], 6, {
      fovFrom: 55,
      fovTo: 48,
    });
    for (let i = 0; i <= 60; i++) {
      game.world.setDawn(0.8 + (i / 60) * 0.2);
      await this.wait(0.05);
    }
    game.audio.scream();
    game.vibrate([300, 100, 500]);
    for (let i = 0; i <= 50; i++) {
      monster.u.uDissolve.value = i / 50;
      monster.u.uHeat.value = 1 + i / 10;
      await this.wait(0.05);
    }
    monster.deactivate();
    this.monsterActive = false;
    game.audio.setMode('dawn');
    game.audio.startMusic('dawn');
    await this.wait(1.2);
    this.placeAtLookout('gal', 2, 'sit');
    this.placeAtLookout('omer', 3, 'sit');
    this.placeAtLookout('yoav', 4, 'sit');
    this.placeAtLookout('dolev', 6, 'sit');
    const seat = game.world.landmarks.seats[1];
    game.player.setPosition(seat.x, seat.y - 0.52, seat.z, Math.atan2(circle.x - seat.x, circle.z - seat.z) - Math.PI);
    game.player.modelPose = 'sit';
    this.endShot();
    await this.talk(T.finalTalk, ['omer', 'yoav', 'dolev', 'gal'], {
      lockMonster: false,
    });
    game.lock(true);
    this.letterbox(true);
    game.player.modelPose = 'sit';
    game.forceBody = true;
    const fireY = this.spots.firePit.y;
    game.camOverride = () => {
      const angle = game.time * 0.045 + 0.6;
      game.camera.position.set(circle.x + Math.cos(angle) * 7.5, fireY + 2.6, circle.z + Math.sin(angle) * 7.5);
      game.camera.lookAt(circle.x, fireY + 0.7, circle.z);
      game.camera.fov = 50;
      game.camera.updateProjectionMatrix();
    };
    for (const line of T.ending) {
      await this.narr(line.text, 4600);
    }
    await this.fadeOut(1500);
    game.camOverride = null;
    game.forceBody = false;
    game.player.modelPose = null;
    this.letterbox(false);
    await game.ui.titleCard(T.tagline3, '', {
      hold: 2600,
    });
    game.clearSave();
    game.ui.hud(false);
    await game.ui.credits(true);
    await game.ui.titleCard(T.postCredits[0], T.postCredits[1], {
      hold: 1800,
    });
    game.ui.embers(true);
    await game.ui.titleCard('פרק 2 · השנייה שלא נגמרה', 'מחכה לך בתפריט הראשי', {
      style: 'fire',
      hold: 2800,
    });
    game.ui.embers(false);
    game.lock(false);
    game.quitToMenu();
  }
  async resumeOpen(saved) {
    const game = this.g;
    const flags = this.flags;
    game.enterPlay();
    game.setEra('present');
    game.audio.setMode('present');
    game.player.setLamp(true, 'blue');
    const respawnPoint = saved.respawn;
    if (respawnPoint) {
      game.player.setPosition(respawnPoint.x, respawnPoint.y, respawnPoint.z, respawnPoint.yaw);
    }
    game.player.flashlightOn = true;
    game.respawnPoint = respawnPoint;
    await this.fadeIn(900);
    game.ui.toast('המשחק נטען מנקודת השמירה האחרונה.', 3500);
    if (flags.stage === 'final' || flags.stage === 'run' || (flags.embers || 0) >= 3) {
      flags.stage = 'open';
      this.setupFriends();
      await this.finale();
      return;
    }
    await this.openWorld(false);
  }
  skip() {}
  // Camcorder clock override (chapter 2 counts hundredths of the explosion second).
  hudTime() {
    return this.chapter2.active ? this.chapter2.hudTime() : null;
  }
}
