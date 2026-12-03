// Chapter 2 — "the second that never ended".
//
// A week after the fire the friends meet at the burnt house at sunset. Dolev kept one ember
// "as a souvenir"; it wakes up and pulls all five back into the second of the explosion
// (23:58:07). This time the second is not a frozen sculpture: TIME MOVES ONLY WHEN THE PLAYER
// MOVES. Every metre Yiftach walks lets the explosion grow by a few hundredths of a second, so
// the player has to choose whom to pull off the deck first, lead him out of reach of the fire,
// and come back for the next one. When all three are out he walks into the fire (the blue lamp
// protects him, at the price of oil) and puts the lamp out where he lit it; the second runs
// backwards, and the fight with Gal gets a different answer.
//
// Beats, in order: dusk -> second -> choice -> lookout. Story owns the generic direction tools
// (talk, shot, wait, ...); this class owns everything specific to the chapter and cleans up
// after itself in stop().
import * as THREE from 'three';
import { clamp, damp, formatClock } from '../core/utils.js';
import { PLACES } from '../world/Layout.js';
import { makeLamp } from '../entities/Player.js';
import { T2 } from './Script2.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FRIENDS = ['dolev', 'omer', 'yoav'];
const FIRST = { dolev: 'דולב', omer: 'עומר', yoav: 'יואב' };
const ORDER = ['dusk', 'second', 'choice', 'lookout'];
const BEAT_KEY = 'habayit-hasaruf.ch2.beat';

const SEC_PER_METRE = 0.043; // seconds of explosion per metre the player walks
const TX_MAX = 3.2; // the explosion stops growing here
const OIL_PER_METRE = 5; // % of lamp oil burnt per metre walked inside the fire
const HAZARD = 0.92; // the fire front that hurts, as a fraction of the drawn radius
const DECK_Y = 0.45;

export class Chapter2 {
  constructor(story) {
    this.s = story;
    this.g = story.g;
    this.house = story.house;
    this.active = false; // chapter 2 is the running story
    this.sec = null; // state of "the second" (beat 2); null outside it
    this.clockText = null; // HUD clock override
    this.frameFx = null; // optional per-frame effect of the current beat
    this.props = []; // meshes / lights this chapter added to the scene
    // where the explosion caught the three friends (the memory figures of the frozen past)
    this.home = {};
    for (const id of FRIENDS) {
      const echo = story.echoes[id];
      this.home[id] = { pos: echo.position.clone(), yaw: echo.yaw, pose: echo.pose };
    }
  }

  // --- progress between sessions: only the beat reached (the main save slot is not touched) ---
  storedBeat() {
    try {
      const beat = this.g.store?.getItem(BEAT_KEY);
      return ORDER.includes(beat) ? beat : 'dusk';
    } catch {
      return 'dusk';
    }
  }
  storeBeat(beat) {
    try {
      if (beat) this.g.store?.setItem(BEAT_KEY, beat);
      else this.g.store?.removeItem(BEAT_KEY);
    } catch {}
  }

  /** Runs the chapter from `beat` (a name in ORDER, 'rewind' / 'ending' for tests, or null = where the player stopped). */
  async run(beat = null) {
    const { s, g } = this;
    let everyoneOut = false;
    if (beat === 'rewind') {
      beat = 'second';
      everyoneOut = true; // test entry: the second with the three friends already safe
    }
    if (beat === 'ending') beat = 'lookout';
    if (!ORDER.includes(beat)) beat = this.storedBeat();
    this.active = true;
    s.flags.stage = 'ch2';
    s.allowShift = false;
    s.monsterActive = false;
    s.canSkip = false;
    s.onRespawnHook = null;
    g.monster.deactivate();
    g.enterPlay();
    g.ui.setObjective('');
    for (const char of Object.values(g.chars)) {
      Object.assign(char, { eraHome: null, noGround: false, held: false, keepPose: false, present: false });
    }
    g.renderer.fx.uFade.value = 1;
    await s.card(T2.title[0], T2.title[1], { style: 'chapter', hold: beat === 'dusk' ? 2400 : 1300 });
    for (let i = ORDER.indexOf(beat); i < ORDER.length; i++) {
      this.storeBeat(ORDER[i]);
      await this[ORDER[i]](everyoneOut);
    }
    this.storeBeat(null);
    g.quitToMenu();
  }

  /** House-local point -> world. */
  at(lx, lz, ly = DECK_Y) {
    return this.house.W3(lx, ly, lz);
  }

  add(object) {
    this.g.scene.add(object);
    this.props.push(object);
    return object;
  }

  /** Fades the white flash out (the way every beat after a time jump opens). */
  async fromWhite(seconds = 1.2) {
    const fx = this.g.renderer.fx;
    fx.uFade.value = 0;
    for (let i = 20; i >= 0; i--) {
      fx.uWhite.value = i / 20;
      await this.s.wait(seconds / 20);
    }
  }
  async toWhite(seconds = 1.1) {
    const fx = this.g.renderer.fx;
    for (let i = 0; i <= 20; i++) {
      fx.uWhite.value = i / 20;
      fx.uWarp.value = Math.sin((i / 20) * Math.PI * 0.5) * 0.8;
      await this.s.wait(seconds / 20);
    }
    fx.uWarp.value = 0;
  }

  // ===========================================================================================
  // Beat 1 — sunset, a week later, at the burnt house
  // ===========================================================================================
  async dusk() {
    const { s, g, house } = this;
    const world = g.world;
    const player = g.player;
    const fx = g.renderer.fx;
    g.lock(true);
    fx.uFade.value = 1;
    g.setEra('present');
    world.setDawn(1, 'dusk');
    world.flames.mesh.visible = false; // a week later nothing smoulders any more
    s.quietFire = true;
    g.audio.setMode('dawn');
    g.date = '15.08.2024';
    g.clock = 18 * 3600 + 47 * 60;
    s.respawnEra = 'present';
    player.setLamp(false);
    player.flashlightOn = false;
    player.nv = false;
    player.battery = 100;
    player.oil = 100;

    // The friends on what is left of the deck.
    const center = this.at(0.6, -8.4);
    const place = (id, lx, lz, pose) => {
      const char = s.placeChar(id, this.at(lx, lz), 0, pose);
      char.faceTowards(center.x, center.z, true);
      return char;
    };
    place('gal', -1.5, -7.9, 'idle');
    place('yoav', 3.3, -7.5, 'idle');
    place('omer', 2.4, -10.1, 'film');
    // Dolev sits on the edge of the deck with his feet in the yard, his back to the others.
    const dolev = s.placeChar('dolev', this.at(-2.6, -10.95, DECK_Y - 0.52), 0, 'sit');
    dolev.noGround = true;
    dolev.keepPose = true; // he stays seated, only his head turns
    const yard = this.at(-2.6, -15);
    dolev.faceTowards(yard.x, yard.z, true);

    // The souvenir: a small ember in his fist, cold and orange until it wakes up.
    const ember = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.1, 0.25) }));
    ember.position.set(0, -0.07, 0.05);
    ember.visible = false;
    dolev.arms[1].hand.add(ember);
    const emberLight = new THREE.PointLight(0x4f8cff, 0, 9, 1.6);
    ember.add(emberLight);
    this.ember = ember;

    const start = this.at(5.2, -14.8, 0);
    const startY = world.groundAt(start.x, start.z, 100);
    const yaw = s.yawTo(start, center);
    player.setPosition(start.x, startY, start.z, yaw);
    g.respawnPoint = { name: 'ch2-dusk', x: start.x, y: startY, z: start.z, yaw };

    // Establishing shot: the burnt shell against the low sun (the camera looks west).
    s.letterbox(true);
    const eyeFrom = V(house.x + 24, house.y + 5.2, house.z + 5);
    const eyeTo = V(house.x + 19, house.y + 3.6, house.z + 2);
    const look = V(house.x, house.y + 2.4, house.z);
    const shot = s.shot([eyeFrom, eyeTo], [look, look], 8, { fovFrom: 44, fovTo: 40 });
    shot.catch(() => {});
    s.fadeIn(1600).catch(() => {});
    g.ui.titleCard(T2.weekLater[0], T2.weekLater[1], { overlay: true, hold: 2600 });
    await s.wait(3.6);
    await s.narr(T2.narrDusk, 4200);
    await shot;
    s.endShot();
    s.letterbox(false);
    g.lock(false);

    s.objective(T2.objJoin, { x: center.x, y: center.y, z: center.z });
    await s.until(s.near(center, 4.4));
    s.objective('');

    // The conversation; the ember shows up in the middle and wakes at the end.
    let glow = 0; // 0 = orange and cold, 1 = blue and awake
    let glowTarget = 0;
    const cold = new THREE.Color(3.2, 1.1, 0.25);
    const awake = new THREE.Color(0.5, 1.3, 5);
    this.frameFx = (dt) => {
      glow = damp(glow, glowTarget, 1.6, dt);
      ember.material.color.copy(cold).lerp(awake, glow);
      ember.scale.setScalar(1 + glow * 1.6 + Math.sin(g.time * 9) * 0.15 * glow);
      emberLight.intensity = glow * (5 + Math.sin(g.time * 13) * 1.5);
    };
    const lines = T2.duskTalk.map((line, i) => ({
      ...line,
      do:
        i === 7
          ? () => {
              ember.visible = true;
              g.audio.pickup('ember');
            }
          : i === 9
            ? () => {
                glowTarget = 1;
                g.audio.whisper(0.4);
              }
            : undefined,
    }));
    await s.talk(lines, ['gal', 'omer', 'yoav', 'dolev']);

    // The pull: one by one they stop mid-movement, then the second takes everybody.
    g.lock(true);
    g.audio.heartbeat(1);
    s.say('דולב, תזרוק את זה! עכשי—', 'gal', 1500);
    for (const [id, delay] of [
      ['yoav', 0.55],
      ['omer', 0.45],
      ['gal', 0.45],
      ['dolev', 0.5],
    ]) {
      await s.wait(delay);
      s.charOf(id).held = true;
      g.audio.click?.(0.8);
      fx.uGlitch.value = 0.35;
      fx.uSaturation.value = Math.max(0.25, fx.uSaturation.value - 0.18);
      g.vibrate([25]);
    }
    await s.wait(0.5);
    g.audio.heartbeat(1);
    s.narr(T2.narrEmber, 3600);
    await s.wait(2.6);
    g.audio.timeShift(true);
    g.vibrate([60, 40, 160]);
    fx.uGlitch.value = 0.8;
    await this.toWhite(1.1);
    fx.uGlitch.value = 0;
    this.frameFx = null;
    ember.parent?.remove(ember);
    g.lock(false);
  }

  // ===========================================================================================
  // Beat 2 — the second
  // ===========================================================================================
  async second(everyoneOut = false) {
    const { s, g, house } = this;
    const world = g.world;
    const player = g.player;
    const fx = g.renderer.fx;
    g.lock(true);
    s.hideChars('gal', 'omer', 'yoav', 'dolev');
    for (const char of Object.values(g.chars)) char.held = false;
    world.setDawn(0);
    s.quietFire = false;
    g.date = '08.08.2024';
    g.setEra('past');
    s.respawnEra = 'past';
    s.oilDrain = 0; // the lamp only burns oil inside the fire here
    player.setLamp(true, 'blue');
    player.oil = 100;
    player.flashlightOn = false;
    player.nv = false;

    const sec = (this.sec = {
      tx: 0, // seconds since ignition
      saved: {},
      follower: null, // id of the friend holding on to the lamp
      movers: [], // friends that are no longer frozen (updated every frame)
      last: null, // player position of the previous frame
      flow: 0, // 1 while time is moving, decays to 0
      ticks: 0,
      fails: 0,
      busy: true, // a cutscene / failure / rewind is running: no clock, no hazards
      allSaved: false,
      snuffed: false,
      warnedFire: false,
      cp: null,
    });
    for (const id of FRIENDS) this.resetFriend(id);
    house.setExplosionTime(0);
    sec.light = house.fireLight.intensity;
    this.buildTags();

    // Yiftach stands where he lit the lamp, an arm's length from the newborn fireball.
    const start = this.at(-1.9, -1.5, 0.06);
    const core = house.fireballs[0].mesh.position;
    player.setPosition(start.x, start.y, start.z, s.yawTo(start, core));

    for (const id of FRIENDS) {
      g.interact.add({
        id: 'c2-' + id,
        pos: () => s.echoes[id].position.clone().add(V(0, 1.3, 0)),
        radius: 2.8,
        era: 'past',
        prompt: T2.grab[id],
        enabled: () => !!this.sec && !this.sec.busy && !this.sec.follower && !this.sec.saved[id],
        onUse: () => this.link(id),
      });
    }
    const table = s.spots.coffeeTable;
    g.interact.add({
      id: 'c2-snuff',
      pos: () => table.clone().add(V(0, 0.45, 0)),
      radius: 3.3, // generous: inside the fire it is hard to see where exactly the table is
      era: 'past',
      prompt: T2.snuffPrompt,
      enabled: () => !!this.sec && !this.sec.busy && this.sec.allSaved,
      onUse: () => {
        this.sec.snuffed = true;
      },
    });
    s.onRespawnHook = () => this.restoreCheckpoint();

    if (everyoneOut) {
      sec.tx = 1.9;
      for (const [i, id] of FRIENDS.entries()) {
        const echo = s.echoes[id];
        const spot = this.at(4.2 + i * 1.6, -14.6 - (i % 2) * 0.9, 0);
        echo.setPosition(spot.x, world.groundAt(spot.x, spot.z, 100), spot.z);
        echo.faceTowards(core.x, core.z, true);
        this.echoLook(echo, false);
        sec.saved[id] = true;
      }
      house.setExplosionTime(sec.tx);
      sec.light = house.fireLight.intensity;
      const yard = this.at(5.2, -13.4, 0);
      player.setPosition(yard.x, world.groundAt(yard.x, yard.z, 100), yard.z, s.yawTo(yard, core));
    }

    // Intro: the frozen instant, seen through Yiftach's eyes.
    s.letterbox(true);
    await this.fromWhite(1.4);
    if (!everyoneOut) {
      await s.narr(T2.narrSecond1, 6200);
      await s.narr(T2.narrSecond2, 6800);
    }
    s.letterbox(false);
    g.lock(false);
    sec.busy = false;
    this.saveCheckpoint();
    if (everyoneOut) {
      this.everyoneOut();
    } else {
      g.ui.toast(T2.ruleToast, 8000);
      s.objective(T2.objRescue, null);
      g.ui.hintKeys(g.touch ? T2.hintRescueTouch : T2.hintRescueKeys, 11000);
    }

    await s.until(() => sec.snuffed);
    await this.rewind();
  }

  /** Puts a friend back where the explosion caught him, frozen. */
  resetFriend(id) {
    const echo = this.s.echoes[id];
    const home = this.home[id];
    echo.stop();
    echo.lookAt(null);
    echo.setPosition(home.pos.x, home.pos.y, home.pos.z);
    echo.face(home.yaw, true);
    echo.setPose(home.pose);
    for (let i = 0; i < 30; i++) {
      echo.animate(1 / 30);
      echo.time += 1 / 30;
    }
    echo.noGround = true;
    echo.frozen = true;
    this.echoLook(echo, true);
    echo.root.visible = this.g.world.era === 'past';
  }

  /** Memory-figure glow on / off (setEcho clones materials, so only on a real change). */
  echoLook(echo, on) {
    if ((echo.c2Echo ?? true) !== on) {
      echo.c2Echo = on;
      echo.setEcho(on);
    }
  }

  /** How deep (metres) a ground point is inside the fire; negative = that far outside. */
  fireDepth(zones, x, z) {
    let depth = -Infinity;
    for (const zone of zones) {
      if (zone.ground && zone.r > 0.05) depth = Math.max(depth, zone.r * HAZARD - Math.hypot(x - zone.x, z - zone.z));
    }
    return depth;
  }

  /** Seconds of explosion left until the fire reaches (x, z); Infinity if it never does. */
  timeToFire(x, z) {
    const house = this.house;
    const tx = this.sec.tx;
    if (this.fireDepth(house.fireZones(TX_MAX), x, z) <= 0) return Infinity;
    let lo = tx;
    let hi = TX_MAX;
    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) / 2;
      if (this.fireDepth(house.fireZones(mid), x, z) > 0) hi = mid;
      else lo = mid;
    }
    return hi - tx;
  }

  /** Out of reach of the explosion even at its largest, and not inside the house. */
  isSafe(pos) {
    const { lx, lz } = this.s.houseLocal(pos);
    if (Math.abs(lx) < 7.3 && Math.abs(lz) < 5.8) return false;
    return this.fireDepth(this.house.fireZones(TX_MAX), pos.x, pos.z) < -0.3;
  }

  get secPerMetre() {
    // after a few failures the second gets a little more patient
    return SEC_PER_METRE * clamp(1 - (this.sec.fails - 2) * 0.12, 0.6, 1);
  }

  /** The friend lets go of the frozen moment and holds on to the lamp instead. */
  link(id) {
    const { s, g } = this;
    const sec = this.sec;
    const echo = s.echoes[id];
    sec.follower = id;
    echo.frozen = false;
    echo.noGround = false;
    this.echoLook(echo, false);
    echo.setPose('idle');
    echo.lookAt(() => g.camera.position);
    if (!sec.movers.includes(echo)) sec.movers.push(echo);
    g.audio.pickup();
    g.vibrate([30]);
    s.say(T2.linked[id], id, 3400);
    const yard = this.at(5.4, -14.4, 0);
    s.objective(T2.objLead[id], { x: yard.x, y: yard.y, z: yard.z });
  }

  /** The follower reached safety. */
  rescue(id) {
    const { s, g, house } = this;
    const sec = this.sec;
    const echo = s.echoes[id];
    sec.saved[id] = true;
    sec.follower = null;
    echo.lookAt(null);
    // a few more steps straight away from the fire, then he turns round to watch
    const jet = house.fireZones(TX_MAX)[1];
    const away = V(echo.position.x - jet.x, 0, echo.position.z - jet.z).normalize();
    echo.walkPath([[echo.position.x + away.x * 2.6, echo.position.z + away.z * 2.6]], 3.2, () => {
      echo.faceTowards(jet.x, jet.z);
      echo.setPose(id === 'omer' ? 'film' : id === 'dolev' ? 'pant' : 'scared');
    });
    g.audio.pickup('ember');
    g.vibrate([40, 30, 90]);
    s.say(T2.saved[id], id, 3200);
    const left = FRIENDS.filter((other) => !sec.saved[other]);
    const leftText = left.length === 2 ? 'שניים' : left.length === 1 ? 'אחד' : '';
    const winnable = this.saveCheckpoint();
    g.ui.toast(T2.savedToast(FIRST[id], leftText).replace(winnable ? '' : ' נקודת שמירה.', ''), 4200);
    if (left.length) {
      s.objective(T2.objRescue, null);
    } else {
      this.everyoneOut();
    }
  }

  everyoneOut() {
    const { s, g } = this;
    const sec = this.sec;
    sec.allSaved = true;
    g.player.oil = Math.max(g.player.oil, 85);
    this.saveCheckpoint(true);
    s.narr(T2.narrAllSafe, 6500);
    const table = s.spots.coffeeTable;
    s.objective(T2.objSnuff, { x: table.x, y: table.y, z: table.z });
  }

  /**
   * Remembers the current state as the place failures return to — but only if the friends still
   * on the deck can all be reached in time from here (otherwise the previous checkpoint stays).
   */
  saveCheckpoint(force = false) {
    const { s, g } = this;
    const sec = this.sec;
    const player = g.player;
    if (!force && sec.cp) {
      const yard = this.at(5.4, -14.4, 0);
      const left = FRIENDS.filter((id) => !sec.saved[id]).sort((a, b) => this.timeToFire(this.home[a].pos.x, this.home[a].pos.z) - this.timeToFire(this.home[b].pos.x, this.home[b].pos.z));
      let from = player.pos;
      let spent = 0;
      for (const id of left) {
        const pos = this.home[id].pos;
        spent += (Math.hypot(pos.x - from.x, pos.z - from.z) + Math.hypot(yard.x - pos.x, yard.z - pos.z) * 1.15 + 2) * SEC_PER_METRE;
        if (spent > this.timeToFire(pos.x, pos.z) - 0.08) return false;
        from = yard;
      }
    }
    sec.cp = { tx: sec.tx, oil: player.oil, saved: { ...sec.saved }, pos: player.pos.clone(), yaw: player.yaw };
    g.respawnPoint = { name: 'ch2-second', x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.yaw };
    s.flags.checkpoint = 'ch2-second';
    return true;
  }

  restoreCheckpoint() {
    const { s, g, house } = this;
    const sec = this.sec;
    if (!sec?.cp) return;
    const cp = sec.cp;
    sec.tx = cp.tx;
    sec.saved = { ...cp.saved };
    sec.follower = null;
    sec.allSaved = FRIENDS.every((id) => sec.saved[id]);
    sec.last = null;
    g.player.oil = cp.oil;
    g.player.setPosition(cp.pos.x, cp.pos.y, cp.pos.z, cp.yaw);
    for (const id of FRIENDS) {
      if (!sec.saved[id]) this.resetFriend(id);
    }
    sec.movers = sec.movers.filter((echo) => FRIENDS.some((id) => sec.saved[id] && s.echoes[id] === echo));
    house.setExplosionTime(sec.tx);
    sec.light = house.fireLight.intensity;
    if (sec.allSaved) {
      const table = s.spots.coffeeTable;
      s.objective(T2.objSnuff, { x: table.x, y: table.y, z: table.z }, false);
    } else {
      s.objective(T2.objRescue, null, false);
    }
  }

  /** The fire won: flash, a card that says why, and back to the last checkpoint. */
  fail(kind, id = null) {
    const { s, g } = this;
    const sec = this.sec;
    if (sec.busy) return;
    sec.busy = true;
    sec.fails++;
    const fx = g.renderer.fx;
    s.run(async () => {
      g.lock(true);
      fx.uGlitch.value = 0.8;
      g.audio.glitch();
      g.audio.stinger();
      g.vibrate([200, 60, 200]);
      for (let i = 0; i <= 12; i++) {
        fx.uWhite.value = i / 12;
        await s.real(25);
      }
      fx.uGlitch.value = 0;
      fx.uFade.value = 1;
      fx.uWhite.value = 0;
      fx.uRed.value = 0;
      const [title, sub] = kind === 'oil' ? T2.failOil : T2.failFriend(FIRST[id]);
      await g.ui.titleCard(title, sub, { hold: 1500, fadeIn: 250, fadeOut: 400 });
      this.restoreCheckpoint();
      g.lock(false);
      await s.fadeIn(500);
      sec.busy = false;
      if (sec.fails === 1) g.ui.toast(T2.failHint, 8000);
    });
  }

  // --- danger labels over the friends' heads (DOM, projected every frame) ----------------------
  buildTags() {
    this.removeTags();
    const wrap = document.createElement('div');
    wrap.id = 'c2-tags';
    this.tags = { wrap, items: {} };
    for (const id of FRIENDS) {
      const el = document.createElement('div');
      el.className = 'c2-tag';
      wrap.appendChild(el);
      this.tags.items[id] = { el, text: '' };
    }
    document.getElementById('hud').appendChild(wrap);
  }
  removeTags() {
    this.tags?.wrap.remove();
    this.tags = null;
  }
  updateTags() {
    const { s, g } = this;
    const sec = this.sec;
    const head = new THREE.Vector3();
    for (const id of FRIENDS) {
      const tag = this.tags.items[id];
      const echo = s.echoes[id];
      echo.headWorld(head);
      head.y += 0.42;
      const dist = head.distanceTo(g.camera.position);
      head.project(g.camera);
      const visible = !g.locks && !sec.busy && echo.root.visible && head.z < 1 && Math.abs(head.x) < 1.05 && Math.abs(head.y) < 1.05 && dist < 60;
      tag.el.classList.toggle('on', visible);
      if (!visible) continue;
      tag.el.style.left = `${(head.x * 0.5 + 0.5) * innerWidth}px`;
      tag.el.style.top = `${(-head.y * 0.5 + 0.5) * innerHeight}px`;
      let text;
      let cls;
      if (sec.saved[id]) {
        text = `<b>${FIRST[id]}</b>${T2.safeLabel}`;
        cls = 'safe';
      } else {
        const left = this.timeToFire(echo.position.x, echo.position.z);
        const time = left === Infinity ? '' : `<i>${left.toFixed(2)}</i> שנ׳`;
        text = `<b>${FIRST[id]}</b>${sec.follower === id ? `${T2.withYou} · ` : ''}${time}`;
        cls = sec.follower === id ? 'with' : left < 0.3 ? 'hot' : '';
      }
      if (text !== tag.text) {
        tag.text = text;
        tag.el.innerHTML = text;
      }
      tag.el.className = `c2-tag on ${cls}`;
    }
  }

  /** Called by Story every frame of play. */
  update(dt) {
    this.frameFx?.(dt);
    const sec = this.sec;
    if (!sec) return;
    const { s, g, house } = this;
    const player = g.player;
    const fx = g.renderer.fx;
    const pos = player.pos;

    // The clock: only the player's own steps move it.
    let moved = 0;
    if (sec.last) {
      moved = Math.hypot(pos.x - sec.last.x, pos.z - sec.last.z);
      if (moved > 1.5 || sec.busy || player.locked) moved = 0; // teleports and cutscenes are not steps
    } else {
      sec.last = new THREE.Vector3();
    }
    sec.last.copy(pos);
    if (moved > 0.0005) {
      const before = sec.tx;
      sec.tx = Math.min(TX_MAX, sec.tx + moved * this.secPerMetre);
      sec.flow = 1;
      // the camcorder clock ticks once per 5 hundredths
      if (Math.floor(sec.tx * 20) !== Math.floor(before * 20)) g.audio.click?.(0.35);
      house.setExplosionTime(sec.tx);
      sec.light = house.fireLight.intensity;
    }
    sec.flow = damp(sec.flow, 0, 5, dt);
    if (!sec.busy) {
      // colour returns to the frozen picture while time flows
      fx.uPast.value = damp(fx.uPast.value, 1 - sec.flow * 0.7, 6, dt);
      house.fireLight.intensity = sec.light * (1 + sec.flow * 0.12 * Math.sin(g.time * 37));
      const hundredths = Math.floor(sec.tx * 100);
      this.clockText = `23:58:${String(7 + Math.floor(hundredths / 100)).padStart(2, '0')}.${String(hundredths % 100).padStart(2, '0')}`;
    }

    // Friends that are awake.
    if (sec.follower && !sec.busy) {
      const echo = s.echoes[sec.follower];
      const dist = Math.hypot(echo.position.x - pos.x, echo.position.z - pos.z);
      if (dist > 14) {
        // lost him behind something: he is holding on to the lamp, so he is where the lamp is
        echo.stop();
        echo.setPosition(pos.x + Math.sin(player.yaw) * 1.2, pos.y, pos.z + Math.cos(player.yaw) * 1.2);
      } else if (dist > 2 && (!echo.path || (echo._repath = (echo._repath || 0) - 1) <= 0)) {
        const yaw = player.yaw; // just behind the player's shoulder
        echo.walkPath([[pos.x + Math.sin(yaw) * 1.1 + Math.cos(yaw) * 0.5, pos.z + Math.cos(yaw) * 1.1 - Math.sin(yaw) * 0.5]], dist > 6 ? 5.6 : 3.5);
        echo._repath = 12;
      } else if (dist < 1.5) {
        echo.stop();
      }
      if (this.isSafe(echo.position)) this.rescue(sec.follower);
    }
    for (const echo of sec.movers) echo.update(dt, g.world);

    if (!sec.busy) {
      // Fire against the player: the blue lamp holds it off, burning oil with every step.
      const zones = house.fireZones(sec.tx);
      const inFire = this.fireDepth(zones, pos.x, pos.z) > 0.25;
      fx.uRed.value = damp(fx.uRed.value, inFire ? 0.3 : 0, 5, dt);
      if (inFire) {
        player.oil = Math.max(0, player.oil - moved * OIL_PER_METRE);
        if (!sec.warnedFire) {
          sec.warnedFire = true;
          g.ui.toast(T2.fireToast, 6500);
          g.vibrate([60]);
        }
        if (player.oil <= 0) {
          this.fail('oil');
          return;
        }
      }
      // Fire against the friends who are still on the deck (or on their way out).
      for (const id of FRIENDS) {
        const echo = s.echoes[id];
        if (!sec.saved[id] && this.fireDepth(zones, echo.position.x, echo.position.z) > 0) {
          this.fail('friend', id);
          return;
        }
      }
    }
    this.updateTags();
  }

  // --- the second runs backwards --------------------------------------------------------------
  async rewind() {
    const { s, g, house } = this;
    const sec = this.sec;
    const player = g.player;
    const fx = g.renderer.fx;
    sec.busy = true;
    g.lock(true);
    s.objective('');
    s.letterbox(true);
    fx.uRed.value = 0;
    player.setLamp(false);
    g.audio.pickup('ember');
    g.vibrate([40, 30, 200]);
    // the lamp, out, back on the table where it started
    const lamp = this.add(makeLamp());
    lamp.scale.setScalar(1.25);
    lamp.position.copy(s.spots.coffeeTable).add(V(0, 0.02, 0));
    lamp.userData.flame.visible = false;
    await s.wait(0.5);

    // Seen from the yard: the fire folds back into the house.
    const camFrom = this.at(9.5, -18.5, 3.6);
    const camTo = this.at(7.5, -16.6, 2.4);
    const look = this.at(-2.4, -5.5, 1.8);
    const shot = s.shot([camFrom, camTo], [look, look], 9.5, { fovFrom: 54, fovTo: 46 });
    shot.catch(() => {});
    g.audio.timeShift(false);
    s.narr(T2.narrRewind1, 3000);
    const from = sec.tx;
    for (let i = 0; i <= 110; i++) {
      const k = i / 110;
      const eased = k * k * (3 - 2 * k);
      sec.tx = from * (1 - eased);
      house.setExplosionTime(sec.tx);
      house.fireLight.intensity *= 1 - eased * 0.9;
      const hundredths = Math.floor(sec.tx * 100);
      this.clockText = `23:58:${String(7 + Math.floor(hundredths / 100)).padStart(2, '0')}.${String(hundredths % 100).padStart(2, '0')}`;
      fx.uPast.value = 1 - eased * 0.5;
      await s.wait(0.045);
    }
    house.fireGroup.visible = false;
    house.fireLight.intensity = 0;
    s.narr(T2.narrRewind2, 4200);
    g.audio.timeShift(false);
    // ... and the clock keeps running back, to a few minutes before
    for (let i = 0; i <= 70; i++) {
      const k = i / 70;
      this.clockText = formatClock(Math.round(86287 - k * k * 367));
      fx.uPast.value = 0.5 * (1 - k);
      fx.uWhite.value = Math.max(0, k - 0.6) * 2.5;
      await s.wait(0.05);
    }
    await shot;
    fx.uWhite.value = 1;
    s.endShot();
    s.letterbox(false);
    g.lock(false);
  }

  /** Leaves beat 2: labels, prompts and the hand-driven explosion go away, the figures return to their places. */
  endSecond() {
    const { s, g, house } = this;
    this.removeTags();
    for (const id of FRIENDS) g.interact.remove('c2-' + id);
    g.interact.remove('c2-snuff');
    if (this.sec) {
      this.sec = null;
      for (const id of FRIENDS) this.resetFriend(id);
    }
    for (const echo of Object.values(s.echoes)) echo.root.visible = false;
    house.setFrozenExplosion(g.world.era === 'past');
    s.onRespawnHook = null;
    s.oilDrain = 2.2;
    this.clockText = null;
    g.renderer.fx.uRed.value = 0;
  }

  // ===========================================================================================
  // Beat 3 — the fight, again
  // ===========================================================================================
  async choice() {
    const { s, g, house } = this;
    const world = g.world;
    const player = g.player;
    const fx = g.renderer.fx;
    const spots = s.spots;
    g.lock(true);
    this.endSecond();
    for (const prop of this.props.splice(0)) prop.parent?.remove(prop);
    world.setDawn(0);
    g.setEra('prologue');
    s.respawnEra = 'prologue';
    g.date = '08.08.2024';
    g.clock = 85920; // 23:52:00
    g.audio.setMode('prologue');
    g.audio.startParty(spots.speaker.x, spots.speaker.y, spots.speaker.z);
    player.setLamp(false);
    player.flashlightOn = false;

    // Everybody back on the deck, a breath before the shove.
    s.placeChar('yoav', this.at(4.6, -8.7), house.rot, 'bar');
    s.placeChar('dolev', this.at(0.4, -9.9), house.rot + 0.3, 'dance');
    s.placeChar('omer', this.at(-1.6, -8.2), house.rot + Math.PI * 0.55, 'film');
    const start = this.at(1.6, -6.3);
    const galPos = this.at(1.2, -8.3);
    const gal = s.placeChar('gal', galPos, 0, 'hold');
    gal.faceTowards(start.x, start.z, true);
    const galLamp = makeLamp();
    galLamp.scale.setScalar(1.2);
    galLamp.userData.flame.visible = false;
    galLamp.position.set(0, -0.08, 0.06);
    gal.arms[0].hand.add(galLamp);
    this.galLamp = galLamp;
    player.setPosition(start.x, start.y, start.z, s.yawTo(start, galPos));
    g.respawnPoint = { name: 'ch2-choice', x: start.x, y: start.y, z: start.z, yaw: player.yaw };

    await this.fromWhite(1.3);
    await s.narr(T2.narrAgain, 3000);
    const everyone = ['gal', 'yoav', 'dolev', 'omer'];
    const keepGal = { pose: { gal: 'hold' } };
    let lines = [...T2.again.map((line) => ({ ...line, ...keepGal })), { ...T2.choice, ...keepGal }];
    for (;;) {
      const picks = await s.talk(lines, everyone);
      if (picks[picks.length - 1] === 0) break;
      // "Give it here, I'll light it" — that version was already played. The tape refuses.
      g.lock(true);
      fx.uGlitch.value = 0.9;
      g.audio.glitch();
      g.vibrate([120, 60, 120]);
      for (const value of [0.9, 0.2, 0.7, 0]) {
        fx.uWhite.value = value;
        fx.uNegative.value = value > 0.5 ? 1 : 0;
        await s.wait(0.12);
      }
      fx.uGlitch.value = 0;
      fx.uNegative.value = 0;
      await s.narr(T2.choiceLight, 3400);
      g.lock(false);
      lines = [{ ...T2.choice, ...keepGal }];
    }
    await s.talk(T2.afterChoice, everyone);
    g.lock(true);
    await s.fadeOut(1300);
    g.audio.stopParty();
    galLamp.parent?.remove(galLamp);
    this.galLamp = null;
    g.lock(false);
  }

  // ===========================================================================================
  // Beat 4 — sunrise at the lookout: the night that never happened
  // ===========================================================================================
  async lookout() {
    const { s, g } = this;
    const world = g.world;
    const player = g.player;
    const fx = g.renderer.fx;
    const circle = PLACES.stoneCircle;
    g.lock(true);
    fx.uFade.value = 1;
    fx.uWhite.value = 0;
    this.endSecond();
    g.setEra('prologue');
    world.setDawn(0.7, 'dawn');
    g.date = '09.08.2024';
    g.clock = 5 * 3600 + 51 * 60;
    g.audio.stopParty();
    g.audio.setMode('dawn');
    g.audio.startMusic('dawn');
    player.setLamp(false);
    player.flashlightOn = false;
    for (const [id, seatIndex] of [
      ['gal', 2],
      ['omer', 3],
      ['yoav', 4],
      ['dolev', 6],
    ]) {
      const char = s.placeAtLookout(id, seatIndex, 'sit');
      char.eraHome = null;
      char.root.visible = true;
    }
    const seat = world.landmarks.seats[1];
    player.setPosition(seat.x, seat.y - 0.52, seat.z, Math.atan2(circle.x - seat.x, circle.z - seat.z) - Math.PI);
    player.modelPose = 'sit';
    g.respawnPoint = { name: 'ch2-lookout', x: seat.x, y: seat.y - 0.52, z: seat.z, yaw: player.yaw };

    // The lamp, unlit, in the middle of the circle, waiting for its hole in the ground.
    const fireY = s.spots.firePit.y;
    const lamp = this.add(makeLamp());
    lamp.scale.setScalar(1.3);
    lamp.userData.flame.visible = false;
    lamp.position.set(circle.x + 0.25, fireY + 0.05, circle.z - 0.2);
    const glow = this.add(new THREE.PointLight(0x5f9cff, 0, 14, 1.5));
    glow.position.set(circle.x + 0.25, fireY + 0.25, circle.z - 0.2);

    await s.card(T2.dawnCard[0], T2.dawnCard[1], { hold: 2000 });
    g.lock(true);
    s.letterbox(true);
    g.forceBody = true;
    let dawn = 0.7;
    const orbit = (speed, radius, height) => {
      g.camOverride = (dt) => {
        dawn = Math.min(1, dawn + dt * 0.02);
        world.setDawn(dawn, 'dawn');
        const angle = g.time * speed + 0.6;
        g.camera.position.set(circle.x + Math.cos(angle) * radius, fireY + height, circle.z + Math.sin(angle) * radius);
        g.camera.lookAt(circle.x, fireY + 0.75, circle.z);
        g.camera.fov = 50;
        g.camera.updateProjectionMatrix();
      };
    };
    orbit(0.05, 8.5, 2.9);
    await s.fadeIn(1500);
    await s.wait(2.5);
    g.camOverride = null;
    g.forceBody = false;
    s.letterbox(false);
    s.endShot();
    g.lock(false);
    await s.talk(T2.lookoutTalk, ['omer', 'yoav', 'dolev', 'gal'], { lockMonster: false });

    g.lock(true);
    s.letterbox(true);
    player.modelPose = 'sit';
    g.forceBody = true;
    orbit(0.045, 7.5, 2.6);
    for (const [i, text] of T2.ending.entries()) {
      if (i === 2) {
        // the lamp goes back into the ground while Gal talks
        s.run(async () => {
          for (let k = 0; k <= 60; k++) {
            lamp.position.y = fireY + 0.05 - (k / 60) * 0.32;
            await s.wait(0.05);
          }
          lamp.visible = false;
        });
      }
      await s.narr(text, 4600);
    }
    // ...and something under the earth answers, once
    for (let k = 0; k <= 40; k++) {
      glow.intensity = Math.sin((k / 40) * Math.PI) * 7;
      await s.wait(0.045);
    }
    glow.intensity = 0;
    await s.wait(0.6);
    await s.fadeOut(1500);
    g.camOverride = null;
    g.forceBody = false;
    player.modelPose = null;
    s.letterbox(false);
    await g.ui.titleCard(T2.endTitle[0], T2.endTitle[1], { hold: 3000 });
    g.ui.hud(false);
    await g.ui.credits(true);
    g.lock(false);
  }

  // --- hooks called by Story / Game --------------------------------------------------------------
  /** Era switch while the chapter runs (replaces Story.onEra's chapter-1 rules). */
  onEra(era) {
    const s = this.s;
    for (const [id, echo] of Object.entries(s.echoes)) {
      echo.root.visible = era === 'past' && id !== 'yiftach';
    }
    s.plugMesh.visible = false;
    for (const mesh of Object.values(s.emberMeshes)) mesh.visible = false;
  }

  /** Clock shown on the camcorder overlay, or null for the normal one. */
  hudTime() {
    return this.clockText;
  }

  /** Everything this chapter changed goes back to how chapter 1 expects it. Safe to call any time. */
  stop() {
    const { s, g } = this;
    if (!this.active) return;
    this.active = false;
    this.frameFx = null;
    this.endSecond();
    for (const prop of this.props.splice(0)) prop.parent?.remove(prop);
    this.ember?.parent?.remove(this.ember);
    this.ember = null;
    this.galLamp?.parent?.remove(this.galLamp);
    this.galLamp = null;
    for (const char of Object.values(g.chars)) {
      Object.assign(char, { held: false, noGround: false, eraHome: null });
    }
    s.quietFire = false;
    const fx = g.renderer.fx;
    fx.uWhite.value = 0;
    fx.uRed.value = 0;
    fx.uNegative.value = 0;
    fx.uGlitch.value = 0;
    fx.uWarp.value = 0;
    g.forceBody = false;
    if (g.player) g.player.modelPose = null;
    g.date = '08.08.2024';
    g.world.setDawn(0);
  }
}
