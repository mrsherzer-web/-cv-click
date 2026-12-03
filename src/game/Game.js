import * as THREE from 'three';
import { Renderer } from '../core/Renderer.js';
import { Input } from '../core/Input.js';
import { isTouchDevice, safeStorage, damp, clamp } from '../core/utils.js';
import { Settings } from '../core/Settings.js';
import { Audio } from '../audio/Audio.js';
import { loadCast, CAST } from './Cast.js';
import { UI } from '../ui/UI.js';
import { World } from '../world/World.js';
import { Character } from '../entities/Character.js';
import { Player } from '../entities/Player.js';
import { Monster } from '../entities/Monster.js';
import { Vespa } from '../entities/Vespa.js';
import { Interactables } from './Interact.js';
import { NavGraph } from './Nav.js';
import { Story } from '../story/Story.js';
import { TouchControls } from '../ui/TouchControls.js';

const SAVE_KEY = "habayit-hasaruf.save.v1";

const delay = e => new Promise(t => setTimeout(t, e));

export class Game {
  constructor({
    hotSave: e = null
  } = {}) {
    this.hotSave = e, this.settings = new Settings();
    let t = new URLSearchParams(location.search);
    t.get("q") && (this.settings.v.quality = t.get("q")), this.maxDt = t.has("fastdt") ? .4 : .05, this.touch = isTouchDevice(), this.canvas = document.getElementById("game"), this.renderer = new Renderer(this.canvas, this.settings.get("quality")), this.scene = new THREE.Scene(), this.camera = new THREE.PerspectiveCamera(this.settings.get("fov"), innerWidth / innerHeight, .08, 16e3), this.camera.rotation.order = "YXZ", this.scene.add(this.camera), this.renderer.setup(this.scene, this.camera), this.input = new Input(this.canvas), this.input.sensitivity = this.settings.get("sensitivity"), this.input.invertY = this.settings.get("invertY"), this.audio = new Audio(this.settings), this.state = "boot", this.time = 0, this.clock = 81800, this.date = "08.08.2024", this.locks = 0, this.camOverride = null, this.fear = 0, this.shakeAmt = 0, this.respawnPoint = null, this.store = safeStorage(), this.settings.onChange((e, t) => this.onSetting(e, t)), this.debug = new URLSearchParams(location.search).has("debug");
  }
  async start() {
    this.cast = await loadCast(), this.ui = new UI(this), this.ui.on("new", () => this.newGame()), this.ui.on("continue", () => this.continueGame()), this.ui.on("cast", () => {
      this.ui.buildCast(), this.openPanel("castscreen");
    }), this.ui.on("howto", () => {
      this.ui.buildHowTo(this.touch), this.openPanel("howto");
    }), this.ui.on("settings", () => {
      this.ui.buildSettings(), this.openPanel("settings");
    }), this.ui.on("credits", () => this.ui.credits().then(() => this.ui.show("menu"))), this.ui.on("back", () => this.closePanel()), this.ui.on("resume", () => this.resume()), this.ui.on("quit", () => this.quitToMenu()), this.ui.on("checkpoint", () => {
      this.resume(), this.respawn(!1);
    }), document.addEventListener("click", e => {
      this.state !== "play" || this.touch || this.input.locked || this.ui.phoneOpen || this.ui.viewerOpen || this.ui.inDialogue || e.target.closest && e.target.closest("button, .panel, #phone, #viewer") || this.input.requestLock(!0);
    }), this.input.onLockChange = e => {
      !e && this.state === "play" && !this.touch && !this.locks && !this.ui.viewerOpen && !this.ui.phoneOpen && this.pause();
    };
    let e = new URLSearchParams(location.search).get("autostart");
    e || (await new Promise(e => {
      let t = document.getElementById("boot-start"),
        n = () => {
          t.removeEventListener("click", n), e();
        };
      t.addEventListener("click", n);
    })), this.audio.init(), this.ui.hide("boot"), this.ui.show("loading"), this.world = new World(this.scene, this.renderer, this.settings.get("quality"), this.cast), await this.world.generate((e, t) => this.ui.setLoading(t, e)), this.nav = new NavGraph(this.world), this.player = new Player(this), this.chars = {};
    for (let e of ["gal", "omer", "yoav", "dolev"]) {
      let t = new Character(CAST[e], this.cast.faces[e], {
        world: this.world
      });
      t.root.visible = !1, this.scene.add(t.root), this.chars[e] = t;
    }
    this.monster = new Monster(this), this.vespa = new Vespa(this, this.world.spots.vespa), this.interact = new Interactables(this), this.story = new Story(this), this.touch && (this.touchControls = new TouchControls(this), document.body.classList.add("touch")), this.input.dragLook = !this.touch, this.input.onLockFail = () => {
      this.touch || this._dragHint || (this._dragHint = !0, this.ui.toast("🖱️ <b>לחצו וגררו</b> עם העכבר כדי להסתכל מסביב", 6e3));
    };
    try {
      this.renderer.renderer.compile(this.scene, this.camera);
    } catch {}
    if (this.ui.hide("loading"), this.lastT = performance.now(), requestAnimationFrame(e => this.loop(e)), e === "free") {
      this.freeRoam();
      return;
    }
    if (e === "new") {
      this.newGame();
      return;
    }
    if (e === "jump") {
      this.ui.hide("menu"), this.clearSave(), this.story.begin(null, new URLSearchParams(location.search).get("to"));
      return;
    }
    this.toMenu();
  }
  toMenu() {
    this.state = "menu", this.input.capture = !1, this.input.exitLock(), this.world.setEra("present"), this.monster.deactivate();
    for (let e of Object.values(this.chars)) e.root.visible = !1;
    this.ui.hud(!1), this.ui.show("menu"), this.ui.embers(!0), document.getElementById("btn-continue").disabled = !this.loadSave(), this.audio.setMode("menu"), this.audio.startMusic("menu"), this.renderer.fx.uFade.value = 0, this.menuT = 0;
  }
  menuCamera(e) {
    this.menuT += e;
    let t = this.world.yiftach,
      n = new THREE.Vector3(t.x, t.y + 2, t.z),
      r = this.menuT * .035 + 2.2;
    this.camera.position.set(n.x + Math.cos(r) * 17, n.y + 4.5 + Math.sin(this.menuT * .2) * .5, n.z + Math.sin(r) * 17), this.camera.lookAt(n.x, n.y + .5, n.z), this.camera.fov = 55, this.camera.updateProjectionMatrix();
  }
  openPanel(e) {
    this.panelReturn = this.state === "menu" ? "menu" : "pause", this.panelReturn === "menu" ? this.ui.hide("menu") : this.ui.hide("pause"), this.currentPanel = e, this.ui.show(e);
  }
  closePanel() {
    if (this.ui.isShown("credits")) {
      this.ui.skipCredits();
      return;
    }
    this.currentPanel && this.ui.hide(this.currentPanel), this.currentPanel = null, this.panelReturn === "menu" ? this.ui.show("menu") : this.state === "paused" && this.ui.show("pause");
  }
  newGame() {
    this.ui.hide("menu"), this.ui.embers(!1), this.audio.stopMusic(), this.clearSave(), this.story.begin(null);
  }
  continueGame() {
    let e = this.loadSave();
    if (!e) return this.newGame();
    this.ui.hide("menu"), this.ui.embers(!1), this.audio.stopMusic(), this.story.begin(e);
  }
  freeRoam() {
    this.ui.hide("menu"), this.enterPlay(), this.setEra("present");
    let e = this.world.spots.wakeUp;
    this.player.setPosition(e.x, e.y, e.z, 0), this.player.setLamp(!0), this.player.flashlightOn = !0, this.clock = 11580;
  }
  enterPlay() {
    this.state = "play", this.input.capture = !0, this.ui.hud(!0), this.ui.embers(!1), this.touch || this.input.requestLock(), this.touchControls?.show(!0);
  }
  pause() {
    this.state === "play" && (this.state = "paused", this.input.exitLock(), this.ui.show("pause"), this.audio.ctx?.suspend?.());
  }
  resume() {
    this.ui.hide("pause"), this.ui.hide("settings"), this.ui.hide("howto"), this.state = "play", this.audio.ctx?.resume?.(), this.touch || this.input.requestLock();
  }
  quitToMenu() {
    this.ui.hide("pause"), this.story.stop(), this.audio.ctx?.resume?.(), this.audio.stopParty(), this.ui.closePhone(), this.ui.setObjective(""), this.locks = 0, this.camOverride = null, this.player.locked = !1, this.ui.cinematic(!1), this.renderer.fx.uLetterbox.value = 0, this.toMenu();
  }
  onSetting(e, t) {
    e === "sensitivity" && (this.input.sensitivity = t), e === "invertY" && (this.input.invertY = t), e === "quality" && (this.renderer.setQuality(t), this.ui?.toast("איכות הגרפיקה תתעדכן במלואה אחרי טעינה מחדש של הדף.", 3500)), e === "subtitles" && this.ui?.applySubSize(), e === "camera" && this.player && (this.player.camMode = t);
  }
  setEra(e) {
    this.world.setEra(e), this.player?.onEraChanged(), this.audio.setMode(e === "present" && this.world.dawn > .3 ? "dawn" : e), this.story?.onEra?.(e);
  }
  canShift() {
    let e = this.player;
    return !e.hasLamp || this.shifting || this.locks || e.mode === "vehicle" || !this.story.allowShift ? !1 : this.world.era === "present" ? e.oil > 6 : this.world.era === "past";
  }
  async timeShift() {
    if (!this.canShift()) {
      this.player.hasLamp && this.player.mode === "vehicle" ? this.ui.toast("אי אפשר להשתמש בנר בזמן נסיעה.") : this.player.hasLamp && this.world.era === "present" && this.player.oil <= 6 && this.ui.toast("🪔 אין מספיק שמן בנר. צריך למצוא <b>שמן זית</b>.");
      return;
    }
    let e = this.world.era === "present";
    this.shifting = !0, this.audio.timeShift(e), this.vibrate([30, 40, 80]);
    let t = this.renderer.fx,
      n = performance.now();
    await new Promise(r => {
      let i = () => {
        let a = (performance.now() - n) / 1e3;
        t.uWarp.value = Math.sin(Math.min(1, a / 1.1) * Math.PI), t.uWhite.value = Math.max(0, .7 - Math.abs(a - .55) * 3), this.player.fovKick = t.uWarp.value * 18, a >= .55 && !this._swapped && (this._swapped = !0, this.setEra(e ? "past" : "present"), this.story.onShift?.(e)), a < 1.1 ? requestAnimationFrame(i) : r();
      };
      requestAnimationFrame(i);
    }), t.uWarp.value = 0, t.uWhite.value = 0, this.player.fovKick = 0, this._swapped = !1, this.shifting = !1, !e && this.monster.state !== "inactive" && (this.monster.state === "gone" || this.monster.pos.distanceTo(this.player.pos) > 90) && this.monster.spawnHidden(35, 60);
  }
  checkpoint(e, t, n, r, i = 0) {
    this.respawnPoint = {
      name: e,
      x: t,
      y: n,
      z: r,
      yaw: i
    }, this.save();
  }
  async onCaught() {
    if (this.dying) return;
    this.dying = !0, this.lock(!0);
    let e = this.renderer.fx,
      t = this.monster,
      n = t.headPos();
    this.camOverride = () => {
      let e = new THREE.Vector3().subVectors(n, this.camera.position).normalize();
      this.camera.position.copy(n).addScaledVector(e, -.55), this.camera.lookAt(n);
    }, t.state = "scripted", t.speed = 0, this.audio.scream(), this.vibrate([200, 50, 300]), e.uNegative.value = 1, e.uGlitch.value = 1, await delay(120), e.uNegative.value = 0, await delay(500), e.uRed.value = .8, await delay(250), e.uFade.value = 1, e.uGlitch.value = 0, e.uRed.value = 0, this.camOverride = null, await this.ui.titleCard("נתפסת.", "השרוף לא שוכח.", {
      hold: 1400,
      fadeIn: 300,
      fadeOut: 500
    }), this.respawn(!0), this.dying = !1;
  }
  async onPlayerFall(e) {
    this.dying || (this.dying = !0, this.lock(!0), this.audio.land(30), this.vibrate([300]), this.renderer.fx.uFade.value = 1, await this.ui.titleCard("נפלת מגובה.", "", {
      hold: 900,
      fadeIn: 200,
      fadeOut: 400
    }), this.respawn(!0), this.dying = !1);
  }
  respawn(e) {
    let t = this.respawnPoint,
      n = this.renderer.fx;
    t && (this.world.era !== "present" && this.story.respawnEra === "present" && this.setEra("present"), this.player.setPosition(t.x, t.y, t.z, t.yaw));
    let r = this.player;
    r.battery = Math.max(r.battery, 55), r.oil = Math.max(r.oil, 45), r.stamina = 100, this.vespa.riding && this.vespa.dismount(), this.monster.state !== "inactive" && this.monster.state !== "scripted" ? (this.monster.state = "gone", this.monster.timer = 14, this.monster.root.visible = !1) : this.monster.state === "scripted" && this.story.monsterActive && (this.monster.state = "gone", this.monster.timer = 14), this.story.onRespawn?.(e), this.lock(!1);
    let i = 1,
      a = () => {
        i -= .04, n.uFade.value = Math.max(0, i), i > 0 && requestAnimationFrame(a);
      };
    requestAnimationFrame(a);
  }
  onCameraFlash() {
    this.renderer.fx.uWhite.value = .55;
    let e = this.monster;
    if (e.root.visible && this.world.era === "present") {
      let t = e.pos.distanceTo(this.player.pos),
        n = new THREE.Vector3().subVectors(e.headPos(), this.camera.position).normalize(),
        r = new THREE.Vector3();
      this.camera.getWorldDirection(r), t < 18 && n.dot(r) > .75 && this.world.colliders.lineOfSight(this.player.pos.x, this.player.pos.z, e.pos.x, e.pos.z, this.player.pos.y + 1.5) && e.stun(3.8) && this.ui.toast("📸 <b>השרוף נבהל מהפלאש!</b> עכשיו — תברח.");
    }
    this.story.onFlash?.();
  }
  onMonsterChase() {
    this.audio.stinger(), this.audio.startMusic("chase"), this.vibrate([80]), this.story.onChase?.();
  }
  onMonsterLost() {
    this.audio.stopMusic();
  }
  lock(e) {
    this.locks = Math.max(0, this.locks + (e ? 1 : -1)), this.player.locked = this.locks > 0;
  }
  vibrate(e) {
    if (!this.settings.get("vibration")) return;
    try {
      navigator.vibrate?.(e);
    } catch {}
    let t = this.input.gamepad;
    try {
      t?.vibrationActuator?.playEffect?.("dual-rumble", {
        duration: Array.isArray(e) ? e.reduce((e, t) => e + t, 0) : e,
        strongMagnitude: .8,
        weakMagnitude: .6
      });
    } catch {}
  }
  shake(e) {
    this.shakeAmt = Math.max(this.shakeAmt, e);
  }
  mapMarkers() {
    return this.story.markers();
  }
  saveData() {
    return !this.story || !this.player || !this.respawnPoint ? null : {
      v: 1,
      flags: this.story.flags,
      respawn: this.respawnPoint,
      battery: this.player.battery,
      oil: this.player.oil,
      clock: this.clock,
      chat: this.ui.chat.map(({
        fresh: e,
        ...t
      }) => t)
    };
  }
  save() {
    let e = this.saveData();
    if (e && (this.hotSave = JSON.parse(JSON.stringify(e)), this.store)) try {
      this.store.setItem(SAVE_KEY, JSON.stringify(e));
    } catch {}
  }
  loadSave() {
    let e = null;
    try {
      e = JSON.parse(this.store?.getItem(SAVE_KEY) || "null");
    } catch {
      e = null;
    }
    return e || (e = this.hotSave), e && e.v === 1 ? e : null;
  }
  clearSave() {
    this.hotSave = null;
    try {
      this.store?.removeItem(SAVE_KEY);
    } catch {}
  }
  loop(e) {
    requestAnimationFrame(e => this.loop(e));
    let t = (e - this.lastT) / 1e3;
    this.lastT = e, t > 0 || (t = .016), t = Math.min(t, this.maxDt), this.time += t, this.input.pollGamepad(), this.handleGlobalInput(), this.state === "menu" ? (this.menuCamera(t), this.world.update(t, this.time, this.camera, this.camera.position), this.monster.update(t)) : this.state === "play" && this.update(t), this.state !== "paused" && this.renderer.render(this.time), this.input.endFrame();
  }
  handleGlobalInput() {
    let e = this.input;
    if (this.state === "play") {
      if (this.ui.viewerOpen) {
        (e.pressed("interact") || e.pressed("pause") || e.pressed("next")) && this.ui.closeViewer();
        return;
      }
      if (this.ui.phoneOpen) {
        (e.pressed("phone") || e.pressed("pause") || e.pressed("map")) && (this.ui.closePhone(), this.touch || this.input.requestLock());
        return;
      }
      if (this.ui.inDialogue) {
        e.pressed("next") && this.ui.dialogueNext();
        for (let t = 0; t < 4; t++) e.keys.has(`Digit${t + 1}`) && e.pressedSet.has(`Digit${t + 1}`) && this.ui.choose(t);
        return;
      }
      if (e.pressed("pause")) {
        this.pause();
        return;
      }
      if (e.pressed("phone") && !this.locks) {
        this.ui.openPhone("chat"), this.input.exitLock();
        return;
      }
      if (e.pressed("map") && !this.locks) {
        this.ui.openPhone("map"), this.input.exitLock();
        return;
      }
      e.pressed("skip") && this.story.canSkip && this.story.skip();
    } else this.state === "paused" && e.pressed("pause") && !this.currentPanel && this.resume();
  }
  update(e) {
    let t = this.player,
      n = this.world,
      r = this.renderer.fx;
    if (this.ui.phoneOpen || this.ui.viewerOpen) return;
    n.era !== "past" && (this.clock += e), !t.locked && this.input.pressed("time") && this.timeShift(), n.era === "past" && !this.shifting && (t.oil = Math.max(0, t.oil - e * (this.story.oilDrain ?? 2.2)), t.oil <= 0 && this.canShift() && (this.ui.toast("🪔 השמן נגמר — הזמן ממשיך לזרום."), this.timeShift())), this.interact.update(), !t.locked && this.input.pressed("interact") && (this.vespa.riding ? this.vespa.dismount() : this.interact.use()), t.update(e), this.vespa && this.vespa.update(e);
    let i = n.era === "past";
    for (let t of Object.values(this.chars)) t.frozen = i && t.freezeInPast !== !1, t.root.visible && t.update(e, n);
    this.monster.update(e), this.story.update(e), this.camOverride && (this.camOverride(e), t.vm.visible = !1, this.forceBody && (t.model.root.visible = !0)), this.shakeAmt > .001 && (this.camera.position.x += (Math.random() - .5) * this.shakeAmt * .15, this.camera.position.y += (Math.random() - .5) * this.shakeAmt * .15, this.camera.rotation.z += (Math.random() - .5) * this.shakeAmt * .04, this.shakeAmt = damp(this.shakeAmt, 0, 5, e)), this.camera.updateMatrixWorld(), n.update(e, this.time, this.camera, t.pos);
    let a = this.monster.root.visible && n.era === "present" && this.monster.fear || 0;
    this.fear = damp(this.fear, a, 3, e), r.uFear.value = this.fear, r.uGlitch.value = Math.max(r.uGlitch.value * .9, this.fear > .85 && Math.random() < .08 ? .6 : 0);
    let o = new THREE.Vector3();
    this.camera.getWorldDirection(o);
    let s = Math.hypot(this.camera.position.x - n.yiftach.x, this.camera.position.z - n.yiftach.z);
    this.audio.update(e, {
      position: this.camera.position,
      forward: o
    }, {
      fear: this.fear,
      fire: n.era === "present" ? clamp(1 - s / 35, 0, 1) : 0
    });
    let c = this.story.target(),
      l = null;
    if (c && this.settings.get("markers") && !this.locks) {
      let e = new THREE.Vector3(c.x, (c.y ?? n.hm.heightAt(c.x, c.z)) + 1.6, c.z),
        r = e.distanceTo(t.pos);
      e.project(this.camera), e.z < 1 && Math.abs(e.x) < .95 && Math.abs(e.y) < .95 && r > 8 && (l = {
        x: (e.x * .5 + .5) * innerWidth,
        y: (-e.y * .5 + .5) * innerHeight,
        d: r
      });
    }
    this.ui.updateHUD({
      date: n.era === "past" ? "08.08.2024" : this.date,
      clock: n.era === "past" ? 86287 : this.clock,
      battery: t.battery,
      stamina: t.stamina,
      oil: t.oil,
      hasLamp: t.hasLamp,
      nv: t.nv,
      flashlight: t.flashlightOn,
      past: n.era === "past",
      selfie: t.selfie,
      yaw: t.yaw,
      pos: t.pos,
      target: c,
      marker: l,
      markersOn: this.settings.get("markers"),
      embers: this.story.flags.embers || 0,
      showEmbers: !!this.story.flags.showEmbers,
      promptOn: !!this.interact.current
    });
  }
}
