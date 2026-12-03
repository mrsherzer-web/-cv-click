import * as THREE from 'three';
import { Renderer, QUALITY, resolveTier } from '../core/Renderer.js';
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
import { T2 } from '../story/Script2.js';
const SAVE_KEY = 'habayit-hasaruf.save.v1';
const delay = (e) => new Promise((t) => setTimeout(t, e));
export class Game {
  constructor({ hotSave: e = null } = {}) {
    this.hotSave = e;
    this.settings = new Settings();
    let t = new URLSearchParams(location.search);
    if (t.get('q')) {
      this.settings.v.quality = t.get('q');
    }
    this.maxDt = t.has('fastdt') ? 0.4 : 0.05;
    this.touch = isTouchDevice();
    this.canvas = document.getElementById('game');
    // feature tier: explicit (?q= or a setting) or picked for the device and allowed to step down;
    // resolution adapts to the frame rate unless a test asks for a fixed one
    const qualitySetting = this.settings.get('quality');
    this.renderer = new Renderer(this.canvas, resolveTier(qualitySetting), {
      auto: !QUALITY[qualitySetting],
      adaptive: !t.has('fastdt') && !t.has('nodrs'),
    });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(this.settings.get('fov'), innerWidth / innerHeight, 0.08, 16000);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);
    this.renderer.setup(this.scene, this.camera);
    this.input = new Input(this.canvas);
    this.input.sensitivity = this.settings.get('sensitivity');
    this.input.invertY = this.settings.get('invertY');
    this.audio = new Audio(this.settings);
    this.state = 'boot';
    this.time = 0;
    this.clock = 81800;
    this.date = '08.08.2024';
    this.locks = 0;
    this.camOverride = null;
    this.fear = 0;
    this.shakeAmt = 0;
    this.respawnPoint = null;
    this.store = safeStorage();
    this.settings.onChange((e, t) => this.onSetting(e, t));
    this.debug = new URLSearchParams(location.search).has('debug');
  }
  async start() {
    this.cast = await loadCast();
    this.ui = new UI(this);
    this.ui.on('new', () => this.newGame());
    this.ui.on('continue', () => this.continueGame());
    this.ui.on('chapter2', () => this.startChapter2());
    this.ui.on('cast', () => {
      this.ui.buildCast();
      this.openPanel('castscreen');
    });
    this.ui.on('howto', () => {
      this.ui.buildHowTo(this.touch);
      this.openPanel('howto');
    });
    this.ui.on('settings', () => {
      this.ui.buildSettings();
      this.openPanel('settings');
    });
    this.ui.on('credits', () => this.ui.credits().then(() => this.ui.show('menu')));
    this.ui.on('back', () => this.closePanel());
    this.ui.on('resume', () => this.resume());
    this.ui.on('quit', () => this.quitToMenu());
    this.ui.on('checkpoint', () => {
      this.resume();
      this.respawn(false);
    });
    document.addEventListener('click', (e) => {
      if (
        this.state === 'play' &&
        !this.touch &&
        !this.input.locked &&
        !this.ui.phoneOpen &&
        !this.ui.viewerOpen &&
        !this.ui.inDialogue &&
        (!e.target.closest || !e.target.closest('button, .panel, #phone, #viewer'))
      ) {
        this.input.requestLock(true);
      }
    });
    this.input.onLockChange = (e) => {
      if (!e && this.state === 'play' && !this.touch && !this.locks && !this.ui.viewerOpen && !this.ui.phoneOpen) {
        this.pause();
      }
    };
    let e = new URLSearchParams(location.search).get('autostart');
    if (!e) {
      await new Promise((e) => {
        let t = document.getElementById('boot-start');
        let n = () => {
          t.removeEventListener('click', n);
          e();
        };
        t.addEventListener('click', n);
      });
    }
    this.audio.init();
    this.ui.hide('boot');
    this.ui.show('loading');
    this.world = new World(this.scene, this.renderer, this.renderer.qualityName, this.cast);
    // when the governor (or the settings panel) changes tier, shadow casters follow
    this.renderer.onQualityChange = (q) => {
      if (this.world?.moon) this.world.moon.castShadow = q.shadows && this.world.moon.shadow.mapSize.x > 0 && this.world.shadowsBuilt;
      if (this.player?.flashlight) this.player.flashlight.castShadow = q.flashShadow && this.player.flashShadowBuilt;
    };
    await this.world.generate((e, t) => this.ui.setLoading(t, e));
    this.nav = new NavGraph(this.world);
    this.player = new Player(this);
    this.chars = {};
    for (let e of ['gal', 'omer', 'yoav', 'dolev']) {
      let t = new Character(CAST[e], this.cast.faces[e], {
        world: this.world,
      });
      t.root.visible = false;
      this.scene.add(t.root);
      this.chars[e] = t;
    }
    this.monster = new Monster(this);
    this.vespa = new Vespa(this, this.world.spots.vespa);
    this.interact = new Interactables(this);
    this.story = new Story(this);
    if (this.touch) {
      this.touchControls = new TouchControls(this);
      document.body.classList.add('touch');
    }
    this.input.dragLook = !this.touch;
    this.input.onLockFail = () => {
      if (!this.touch && !this._dragHint) {
        this._dragHint = true;
        this.ui.toast('🖱️ <b>לחצו וגררו</b> עם העכבר כדי להסתכל מסביב', 6000);
      }
    };
    try {
      this.renderer.renderer.compile(this.scene, this.camera);
    } catch {}
    this.ui.hide('loading');
    this.lastT = performance.now();
    requestAnimationFrame((e) => this.loop(e));
    if (e === 'free') {
      this.freeRoam();
      return;
    }
    if (e === 'new') {
      this.newGame();
      return;
    }
    if (e === 'jump') {
      this.ui.hide('menu');
      this.clearSave();
      this.story.begin(null, new URLSearchParams(location.search).get('to'));
      return;
    }
    this.toMenu();
  }
  toMenu() {
    this.state = 'menu';
    this.input.capture = false;
    this.input.exitLock();
    this.world.setEra('present');
    this.monster.deactivate();
    for (let e of Object.values(this.chars)) {
      e.root.visible = false;
    }
    this.ui.hud(false);
    this.ui.show('menu');
    this.ui.embers(true);
    document.getElementById('btn-continue').disabled = !this.loadSave();
    this.audio.setMode('menu');
    this.audio.startMusic('menu');
    this.renderer.fx.uFade.value = 0;
    this.menuT = 0;
  }
  menuCamera(e) {
    this.menuT += e;
    let t = this.world.yiftach;
    let n = new THREE.Vector3(t.x, t.y + 2, t.z);
    let r = this.menuT * 0.035 + 2.2;
    this.camera.position.set(n.x + Math.cos(r) * 17, n.y + 4.5 + Math.sin(this.menuT * 0.2) * 0.5, n.z + Math.sin(r) * 17);
    this.camera.lookAt(n.x, n.y + 0.5, n.z);
    this.camera.fov = 55;
    this.camera.updateProjectionMatrix();
  }
  openPanel(e) {
    this.panelReturn = this.state === 'menu' ? 'menu' : 'pause';
    if (this.panelReturn === 'menu') {
      this.ui.hide('menu');
    } else {
      this.ui.hide('pause');
    }
    this.currentPanel = e;
    this.ui.show(e);
  }
  closePanel() {
    if (this.ui.isShown('credits')) {
      this.ui.skipCredits();
      return;
    }
    if (this.currentPanel) {
      this.ui.hide(this.currentPanel);
    }
    this.currentPanel = null;
    if (this.panelReturn === 'menu') {
      this.ui.show('menu');
    } else if (this.state === 'paused') {
      this.ui.show('pause');
    }
  }
  newGame() {
    this.ui.hide('menu');
    this.ui.embers(false);
    this.audio.stopMusic();
    this.clearSave();
    this.story.begin(null);
  }
  // Chapter 2 keeps its own progress; the chapter-1 save slot stays as it is.
  startChapter2() {
    this.ui.hide('menu');
    this.ui.embers(false);
    this.audio.stopMusic();
    this.story.begin(null, 'ch2');
  }
  continueGame() {
    let e = this.loadSave();
    if (!e) {
      return this.newGame();
    }
    this.ui.hide('menu');
    this.ui.embers(false);
    this.audio.stopMusic();
    this.story.begin(e);
  }
  freeRoam() {
    this.ui.hide('menu');
    this.enterPlay();
    this.setEra('present');
    let e = this.world.spots.wakeUp;
    this.player.setPosition(e.x, e.y, e.z, 0);
    this.player.setLamp(true);
    this.player.flashlightOn = true;
    this.clock = 11580;
  }
  enterPlay() {
    this.state = 'play';
    this.input.capture = true;
    this.ui.hud(true);
    this.ui.embers(false);
    if (!this.touch) {
      this.input.requestLock();
    }
    this.touchControls?.show(true);
  }
  pause() {
    if (this.state === 'play') {
      this.state = 'paused';
      this.input.exitLock();
      this.ui.show('pause');
      this.audio.ctx?.suspend?.();
    }
  }
  resume() {
    this.ui.hide('pause');
    this.ui.hide('settings');
    this.ui.hide('howto');
    this.state = 'play';
    this.audio.ctx?.resume?.();
    if (!this.touch) {
      this.input.requestLock();
    }
  }
  quitToMenu() {
    this.ui.hide('pause');
    this.story.stop();
    this.audio.ctx?.resume?.();
    this.audio.stopParty();
    this.ui.closePhone();
    this.ui.setObjective('');
    this.locks = 0;
    this.camOverride = null;
    this.player.locked = false;
    this.ui.cinematic(false);
    this.renderer.fx.uLetterbox.value = 0;
    this.toMenu();
  }
  onSetting(e, t) {
    if (e === 'sensitivity') {
      this.input.sensitivity = t;
    }
    if (e === 'invertY') {
      this.input.invertY = t;
    }
    if (e === 'quality') {
      this.renderer.auto = !QUALITY[t];
      this.renderer.setQuality(resolveTier(t));
      this.ui?.toast('איכות הגרפיקה תתעדכן במלואה אחרי טעינה מחדש של הדף.', 3500);
    }
    if (e === 'subtitles') {
      this.ui?.applySubSize();
    }
    if (e === 'camera' && this.player) {
      this.player.camMode = t;
    }
  }
  setEra(e) {
    this.world.setEra(e);
    this.player?.onEraChanged();
    this.audio.setMode(e === 'present' && this.world.dawn > 0.3 ? 'dawn' : e);
    this.story?.onEra?.(e);
  }
  canShift() {
    let e = this.player;
    if (!e.hasLamp || this.shifting || this.locks || e.mode === 'vehicle' || !this.story.allowShift) {
      return false;
    } else if (this.world.era === 'present') {
      return e.oil > 6;
    } else {
      return this.world.era === 'past';
    }
  }
  async timeShift() {
    if (!this.canShift()) {
      if (this.player.hasLamp && this.player.mode === 'vehicle') {
        this.ui.toast('אי אפשר להשתמש בנר בזמן נסיעה.');
      } else if (this.player.hasLamp && this.world.era === 'present' && this.player.oil <= 6) {
        this.ui.toast('🪔 אין מספיק שמן בנר. צריך למצוא <b>שמן זית</b>.');
      }
      return;
    }
    let e = this.world.era === 'present';
    this.shifting = true;
    this.audio.timeShift(e);
    this.vibrate([30, 40, 80]);
    let t = this.renderer.fx;
    let n = performance.now();
    await new Promise((r) => {
      let i = () => {
        let a = (performance.now() - n) / 1000;
        t.uWarp.value = Math.sin(Math.min(1, a / 1.1) * Math.PI);
        t.uWhite.value = Math.max(0, 0.7 - Math.abs(a - 0.55) * 3);
        this.player.fovKick = t.uWarp.value * 18;
        if (a >= 0.55 && !this._swapped) {
          this._swapped = true;
          this.setEra(e ? 'past' : 'present');
          this.story.onShift?.(e);
        }
        if (a < 1.1) {
          requestAnimationFrame(i);
        } else {
          r();
        }
      };
      requestAnimationFrame(i);
    });
    t.uWarp.value = 0;
    t.uWhite.value = 0;
    this.player.fovKick = 0;
    this._swapped = false;
    this.shifting = false;
    if (!e && this.monster.state !== 'inactive' && (this.monster.state === 'gone' || this.monster.pos.distanceTo(this.player.pos) > 90)) {
      this.monster.spawnHidden(35, 60);
    }
  }
  checkpoint(e, t, n, r, i = 0) {
    this.respawnPoint = {
      name: e,
      x: t,
      y: n,
      z: r,
      yaw: i,
    };
    this.save();
  }
  async onCaught() {
    if (this.dying) {
      return;
    }
    this.dying = true;
    this.lock(true);
    let e = this.renderer.fx;
    let t = this.monster;
    let n = t.headPos();
    this.camOverride = () => {
      let e = new THREE.Vector3().subVectors(n, this.camera.position).normalize();
      this.camera.position.copy(n).addScaledVector(e, -0.55);
      this.camera.lookAt(n);
    };
    t.state = 'scripted';
    t.speed = 0;
    this.audio.scream();
    this.vibrate([200, 50, 300]);
    e.uNegative.value = 1;
    e.uGlitch.value = 1;
    await delay(120);
    e.uNegative.value = 0;
    await delay(500);
    e.uRed.value = 0.8;
    await delay(250);
    e.uFade.value = 1;
    e.uGlitch.value = 0;
    e.uRed.value = 0;
    this.camOverride = null;
    await this.ui.titleCard('נתפסת.', 'השרוף לא שוכח.', {
      hold: 1400,
      fadeIn: 300,
      fadeOut: 500,
    });
    this.respawn(true);
    this.dying = false;
  }
  async onPlayerFall(e) {
    if (!this.dying) {
      this.dying = true;
      this.lock(true);
      this.audio.land(30);
      this.vibrate([300]);
      this.renderer.fx.uFade.value = 1;
      await this.ui.titleCard('נפלת מגובה.', '', {
        hold: 900,
        fadeIn: 200,
        fadeOut: 400,
      });
      this.respawn(true);
      this.dying = false;
    }
  }
  respawn(e) {
    let t = this.respawnPoint;
    let n = this.renderer.fx;
    if (t) {
      if (this.world.era !== 'present' && this.story.respawnEra === 'present') {
        this.setEra('present');
      }
      this.player.setPosition(t.x, t.y, t.z, t.yaw);
    }
    let r = this.player;
    r.battery = Math.max(r.battery, 55);
    r.oil = Math.max(r.oil, 45);
    r.stamina = 100;
    if (this.vespa.riding) {
      this.vespa.dismount();
    }
    if (this.monster.state !== 'inactive' && this.monster.state !== 'scripted') {
      this.monster.state = 'gone';
      this.monster.timer = 14;
      this.monster.root.visible = false;
    } else if (this.monster.state === 'scripted' && this.story.monsterActive) {
      this.monster.state = 'gone';
      this.monster.timer = 14;
    }
    this.story.onRespawn?.(e);
    this.lock(false);
    let i = 1;
    let a = () => {
      i -= 0.04;
      n.uFade.value = Math.max(0, i);
      if (i > 0) {
        requestAnimationFrame(a);
      }
    };
    requestAnimationFrame(a);
  }
  onCameraFlash() {
    this.renderer.fx.uWhite.value = 0.55;
    let e = this.monster;
    if (e.root.visible && this.world.era === 'present') {
      let t = e.pos.distanceTo(this.player.pos);
      let n = new THREE.Vector3().subVectors(e.headPos(), this.camera.position).normalize();
      let r = new THREE.Vector3();
      this.camera.getWorldDirection(r);
      if (
        t < 18 &&
        n.dot(r) > 0.75 &&
        this.world.colliders.lineOfSight(this.player.pos.x, this.player.pos.z, e.pos.x, e.pos.z, this.player.pos.y + 1.5) &&
        e.stun(3.8)
      ) {
        this.ui.toast('📸 <b>השרוף נבהל מהפלאש!</b> עכשיו — תברח.');
      }
    }
    this.story.onFlash?.();
  }
  onMonsterChase() {
    this.audio.stinger();
    this.audio.startMusic('chase');
    this.vibrate([80]);
    this.story.onChase?.();
  }
  onMonsterLost() {
    this.audio.stopMusic();
  }
  lock(e) {
    this.locks = Math.max(0, this.locks + (e ? 1 : -1));
    this.player.locked = this.locks > 0;
  }
  vibrate(e) {
    if (!this.settings.get('vibration')) {
      return;
    }
    try {
      navigator.vibrate?.(e);
    } catch {}
    let t = this.input.gamepad;
    try {
      t?.vibrationActuator?.playEffect?.('dual-rumble', {
        duration: Array.isArray(e) ? e.reduce((e, t) => e + t, 0) : e,
        strongMagnitude: 0.8,
        weakMagnitude: 0.6,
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
    if (!this.story || !this.player || !this.respawnPoint || this.story.flags.stage === 'ch2') {
      return null;
    } else {
      return {
        v: 1,
        flags: this.story.flags,
        respawn: this.respawnPoint,
        battery: this.player.battery,
        oil: this.player.oil,
        clock: this.clock,
        chat: this.ui.chat.map(({ fresh: e, ...t }) => t),
      };
    }
  }
  save() {
    let e = this.saveData();
    if (e && ((this.hotSave = JSON.parse(JSON.stringify(e))), this.store)) {
      try {
        this.store.setItem(SAVE_KEY, JSON.stringify(e));
      } catch {}
    }
  }
  loadSave() {
    let e = null;
    try {
      e = JSON.parse(this.store?.getItem(SAVE_KEY) || 'null');
    } catch {
      e = null;
    }
    e ||= this.hotSave;
    if (e && e.v === 1) {
      return e;
    } else {
      return null;
    }
  }
  clearSave() {
    this.hotSave = null;
    try {
      this.store?.removeItem(SAVE_KEY);
    } catch {}
  }
  loop(e) {
    requestAnimationFrame((e) => this.loop(e));
    let t = (e - this.lastT) / 1000;
    this.lastT = e;
    if (!(t > 0)) {
      t = 0.016;
    }
    t = Math.min(t, this.maxDt);
    this.time += t;
    this.input.pollGamepad();
    this.handleGlobalInput();
    if (this.state === 'menu') {
      this.menuCamera(t);
      this.world.update(t, this.time, this.camera, this.camera.position);
      this.monster.update(t);
    } else if (this.state === 'play') {
      this.update(t);
    }
    if (this.state !== 'paused') {
      this.renderer.render(this.time);
    }
    this.input.endFrame();
  }
  handleGlobalInput() {
    let e = this.input;
    if (this.state === 'play') {
      if (this.ui.viewerOpen) {
        if (e.pressed('interact') || e.pressed('pause') || e.pressed('next')) {
          this.ui.closeViewer();
        }
        return;
      }
      if (this.ui.phoneOpen) {
        if (e.pressed('phone') || e.pressed('pause') || e.pressed('map')) {
          this.ui.closePhone();
          if (!this.touch) {
            this.input.requestLock();
          }
        }
        return;
      }
      if (this.ui.inDialogue) {
        if (e.pressed('next')) {
          this.ui.dialogueNext();
        }
        for (let t = 0; t < 4; t++) {
          if (e.keys.has(`Digit${t + 1}`) && e.pressedSet.has(`Digit${t + 1}`)) {
            this.ui.choose(t);
          }
        }
        return;
      }
      if (e.pressed('pause')) {
        this.pause();
        return;
      }
      if (e.pressed('phone') && !this.locks) {
        this.ui.openPhone('chat');
        this.input.exitLock();
        return;
      }
      if (e.pressed('map') && !this.locks) {
        this.ui.openPhone('map');
        this.input.exitLock();
        return;
      }
      if (e.pressed('skip') && this.story.canSkip) {
        this.story.skip();
      }
    } else if (this.state === 'paused' && e.pressed('pause') && !this.currentPanel) {
      this.resume();
    }
  }
  update(e) {
    let t = this.player;
    let n = this.world;
    let r = this.renderer.fx;
    if (this.ui.phoneOpen || this.ui.viewerOpen) {
      return;
    }
    if (n.era !== 'past') {
      this.clock += e;
    }
    if (!t.locked && this.input.pressed('time')) {
      this.timeShift();
    }
    if (n.era === 'past' && !this.shifting) {
      t.oil = Math.max(0, t.oil - e * (this.story.oilDrain ?? 2.2));
      if (t.oil <= 0 && this.canShift()) {
        this.ui.toast('🪔 השמן נגמר — הזמן ממשיך לזרום.');
        this.timeShift();
      }
    }
    this.interact.update();
    if (!t.locked && this.input.pressed('interact')) {
      if (this.vespa.riding) {
        this.vespa.dismount();
      } else {
        this.interact.use();
      }
    }
    t.update(e);
    if (this.vespa) {
      this.vespa.update(e);
    }
    let i = n.era === 'past';
    for (let t of Object.values(this.chars)) {
      t.frozen = (i && t.freezeInPast !== false) || !!t.held;
      if (t.root.visible) {
        t.update(e, n);
      }
    }
    this.monster.update(e);
    this.story.update(e);
    if (this.camOverride) {
      this.camOverride(e);
      t.vm.visible = false;
      if (this.forceBody) {
        t.model.root.visible = true;
      }
    }
    if (this.shakeAmt > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeAmt * 0.15;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeAmt * 0.15;
      this.camera.rotation.z += (Math.random() - 0.5) * this.shakeAmt * 0.04;
      this.shakeAmt = damp(this.shakeAmt, 0, 5, e);
    }
    this.camera.updateMatrixWorld();
    n.update(e, this.time, this.camera, t.pos);
    let a = (this.monster.root.visible && n.era === 'present' && this.monster.fear) || 0;
    this.fear = damp(this.fear, a, 3, e);
    r.uFear.value = this.fear;
    r.uGlitch.value = Math.max(r.uGlitch.value * 0.9, this.fear > 0.85 && Math.random() < 0.08 ? 0.6 : 0);
    let o = new THREE.Vector3();
    this.camera.getWorldDirection(o);
    let s = Math.hypot(this.camera.position.x - n.yiftach.x, this.camera.position.z - n.yiftach.z);
    this.audio.update(
      e,
      {
        position: this.camera.position,
        forward: o,
      },
      {
        fear: this.fear,
        fire: n.era === 'present' && !this.story.quietFire ? clamp(1 - s / 35, 0, 1) : 0,
      },
    );
    let c = this.story.target();
    let l = null;
    if (c && this.settings.get('markers') && !this.locks) {
      let e = new THREE.Vector3(c.x, (c.y ?? n.hm.heightAt(c.x, c.z)) + 1.6, c.z);
      let r = e.distanceTo(t.pos);
      e.project(this.camera);
      if (e.z < 1 && Math.abs(e.x) < 0.95 && Math.abs(e.y) < 0.95 && r > 8) {
        l = {
          x: (e.x * 0.5 + 0.5) * innerWidth,
          y: (-e.y * 0.5 + 0.5) * innerHeight,
          d: r,
        };
      }
    }
    this.ui.updateHUD({
      date: n.era === 'past' ? '08.08.2024' : this.date,
      clock: n.era === 'past' ? 86287 : this.clock,
      timeText: this.story.hudTime(),
      pastTag: this.story.chapter2.active ? T2.ruleTag : null,
      battery: t.battery,
      stamina: t.stamina,
      oil: t.oil,
      hasLamp: t.hasLamp,
      nv: t.nv,
      flashlight: t.flashlightOn,
      past: n.era === 'past',
      selfie: t.selfie,
      yaw: t.yaw,
      pos: t.pos,
      target: c,
      marker: l,
      markersOn: this.settings.get('markers'),
      embers: this.story.flags.embers || 0,
      showEmbers: !!this.story.flags.showEmbers,
      promptOn: !!this.interact.current,
    });
  }
}
