/* HAir: chapter 3, mission 3 "GEFEN", the last scene. 02:00, a private airfield on the mainland: Gefen's jet (an invented
   large-cabin business jet, tail 4X-GEF) lit on a rain-wet apron, the FBO behind it, ground crew, a fuel truck, the pilot
   at the airstair. The crew walks out, boards, takes their seats in the cabin (cream leather, walnut, champagne), and
   the jet taxis out and takes off (exterior shots: the runway lights streaking, lift-off over the city and the coast,
   above the clouds under the moon). Title: "המשך יבוא · לוס אנג׳לס" (to be continued).

   HAir.open(H, { members: [{ id, rig }] (yoav hadar ido nehorai dolev gefen; missing ones are built here: Gefen through
                  HHD when it is loaded, the rest through HModels), active: 'gefen', onDone(result), skipArrive, ownSwitch })
     -> true when it opened. Its own scene (H.interior + H.extraScenes), so it needs no city coordinates.
     The member rigs are borrowed: on close each goes back to the parent / position / pose it had.
     onDone(result) is called once, after the title card, with the screen faded to black (HHud.fade(1)); the scene is
     already closed by then, so the story continues straight into the results. result = { time (s), seated: true,
     skippedTakeoff, talked: [act kinds: 'pilot' | 'tail' | 'fuel' | 'wave' | 'board'], done: true }.
   HAir.close() / stop() -> result (no onDone); HAir.active, HAir.phase ('arrive' | 'walk' | 'board' | 'cabin' | 'fly' |
     'title' | 'off'), HAir.setActive(id) (switch on the apron and in the cabin), HAir.skip() (cut to the next beat),
     HAir.result().
   Test hooks: HAir.T = { fast } (short lines), HAir.shot(name) (hold a named framing, null = release),
     HAir.goto(phase) ('walk' | 'cabin' | 'fly'), HAir.flyAt(seconds) (jump the take-off film).
   Keys: WASD / stick to walk, Shift to run, E / F / Enter at the stairs, at a seat and to talk, 1-6 / Tab to switch,
     Space or the skip button to skip a film.
   Builds on HVilla.kit (villa.js loads first): textures, PBR materials, the static-geometry builder, the overlay. */
(function () {
  'use strict';
  if (typeof I18N === 'undefined') return;
  Object.assign(I18N.he, {
    ai3_where: 'שדה תעופה פרטי · 02:00', ai3_whereSub: 'קי איילנד · טרמינל פרטי',
    ai3_n_pilot: 'הקברניט', ai3_n_ground: 'צוות הקרקע', ai3_n_fuel: 'המתדלק', ai3_n_pa: 'כריזה',
    ai3_o_board: 'עלו למטוס', ai3_o_boardSub: 'המדרגות מצד שמאל של המטוס', ai3_o_seat: 'שבו במקום', ai3_o_seatSub: 'המושב המסומן',
    ai3_p_board: 'לעלות למטוס', ai3_p_seat: 'לשבת', ai3_p_pilot: 'להגיד שלום לקברניט', ai3_p_tail: 'להסתכל על הזנב', ai3_p_fuel: 'לשאול את המתדלק',
    ai3_p_wave: 'לנופף למכוון', ai3_p_bar: 'לקחת כוס שמפניה',
    ai3_skip: 'דלג ⏭', ai3_switchNo: 'לא עכשיו', ai3_wait: 'רגע, כולם עולים',
    // the arrival
    ai3_a1: 'תכירו: ארבע איקס, גולף, אקו, פוקסטרוט. אל תשאלו כמה עולה מיכל דלק.',
    ai3_a2: 'רגע. זה שלך? כאילו... שלך שלך?',
    ai3_a3: 'יש לי עוד אחד בלונדון. הוא ביישן.',
    ai3_a4: 'אני בכפכפים. מכניסים ככה לסילון?',
    ai3_a5: 'זה הסילון שלי. אתה יכול לעלות יחף.',
    ai3_a6: 'השעה שתיים בלילה ואני מתרגש כמו בטיול שנתי.',
    // the apron
    ai3_pilot1: 'ערב טוב, אדון גפן. בלוס אנג׳לס שמונה־עשרה מעלות ושמיים בהירים. ממריאים בעוד עשר דקות.',
    ai3_pilot2: 'ברוכים הבאים על הסיפון. המזוודות כבר בבטן, השמפניה כבר בקרח.',
    ai3_pilotG: 'תודה, קפטן. תטיס אותנו כאילו אנחנו לא בורחים מכלום.',
    ai3_pilotX: 'ערב טוב. המדרגות כאן, תיזהרו, רטוב.',
    ai3_tail: 'ארבע איקס זה ישראל. ג׳י־אי־אף זה אני. פשוט.',
    ai3_tailX: 'אפילו על הזנב יש לו את השם שלו. אני לא מצליח שיהיה לי שם על כוס בבית קפה.',
    ai3_fuel: 'מלא?', ai3_fuelR: 'מלא, עד לוס אנג׳לס. ובחזרה, אם יהיה בחזרה.',
    ai3_wave: 'ערב טוב! טיסה נעימה. ותגיד לקברניט שאני רוצה גלויה מלוס אנג׳לס.',
    ai3_wet: 'זהירות, הרצפה רטובה. שטפנו את המטוס לכבודכם.',
    ai3_b_hurry: 'נו, הטייס מחכה. המטוס לא ימריא לבד.',
    // aboard
    ai3_c1: 'עור, אגוז ושמפניה. אני מרגיש שאני צריך להחליף חולצה.',
    ai3_c2: 'יש פה וויי־פיי? לא משנה, אני רק שואל בשביל הכספת.',
    ai3_c3: 'אם אני לוחץ פה, המושב נהיה מיטה? ...הוא נהיה מיטה. אני גר פה עכשיו.',
    ai3_c4: 'אני לא אוהב לטוס. אני אוהב לנחות.',
    ai3_c5: 'מי שנוגע בכפתורים של הקוקפיט, אני לא אחראי.',
    ai3_c6: 'לחיים. ללוס אנג׳לס. לאורכידאה.', ai3_c7: 'לחיים!',
    ai3_pa1: 'צוות, דלתות סגורות. הכנה להמראה.',
    ai3_seatTaken: 'זה המקום של {s}.',
    // the take-off
    ai3_t1: 'תראו את האורות הכחולים! זה בשבילנו?',
    ai3_t2: 'תגידו לי כשנגמר.',
    ai3_t3: 'ככה עוזבים עיר.',
    ai3_end: 'המשך יבוא <i>·</i> לוס אנג׳לס', ai3_endSub: '4X-GEF · גובה שיוט 41,000 רגל',
  });
  Object.assign(I18N.en, {
    ai3_where: 'Private airfield · 02:00', ai3_whereSub: 'Key Island · private terminal',
    ai3_n_pilot: 'Captain', ai3_n_ground: 'Ground crew', ai3_n_fuel: 'Fueller', ai3_n_pa: 'Cabin PA',
    ai3_o_board: 'Board the jet', ai3_o_boardSub: 'The airstair on the left side', ai3_o_seat: 'Take your seat', ai3_o_seatSub: 'The marked seat',
    ai3_p_board: 'Board', ai3_p_seat: 'Sit down', ai3_p_pilot: 'Greet the captain', ai3_p_tail: 'Look at the tail', ai3_p_fuel: 'Ask the fueller',
    ai3_p_wave: 'Wave to the marshaller', ai3_p_bar: 'Take a glass of champagne',
    ai3_skip: 'Skip ⏭', ai3_switchNo: 'Not now', ai3_wait: 'Hang on, everyone is boarding',
    ai3_a1: "Meet Four X-ray, Golf, Echo, Foxtrot. Don't ask what a tank of fuel costs.",
    ai3_a2: 'Wait. This is yours? Like... yours yours?',
    ai3_a3: "There's another one in London. It's shy.",
    ai3_a4: "I'm in flip-flops. Do they let you on a jet like this?",
    ai3_a5: "It's my jet. You can board barefoot.",
    ai3_a6: "It's two in the morning and I'm as excited as a kid on a school trip.",
    ai3_pilot1: 'Good evening, Mr. Gefen. Los Angeles is eighteen degrees and clear. Wheels up in ten minutes.',
    ai3_pilot2: 'Welcome aboard. The bags are in the hold, the champagne is on ice.',
    ai3_pilotG: "Thank you, Captain. Fly us like we're not running from anything.",
    ai3_pilotX: "Good evening. The stairs are right here — careful, they're wet.",
    ai3_tail: '4X is Israel. GEF is me. Simple.',
    ai3_tailX: "He has his name on the tail. I can't even get mine spelled right on a coffee cup.",
    ai3_fuel: 'Full?', ai3_fuelR: 'Full, all the way to Los Angeles. And back, if there is a back.',
    ai3_wave: 'Evening! Have a good flight. And tell the captain I want a postcard from L.A.',
    ai3_wet: 'Careful, the ground is wet. We washed the jet for you.',
    ai3_b_hurry: "Come on, the pilot is waiting. The plane won't take off by itself.",
    ai3_c1: 'Leather, walnut and champagne. I feel like I should change my shirt.',
    ai3_c2: "Is there wi-fi? Never mind, I'm only asking for the vault.",
    ai3_c3: "If I press this, does the seat become a bed? ...It's a bed. I live here now.",
    ai3_c4: "I don't like flying. I like landing.",
    ai3_c5: "Anyone who touches the cockpit buttons — that's on you, not me.",
    ai3_c6: 'Cheers. To Los Angeles. To the Orchid.', ai3_c7: 'Cheers!',
    ai3_pa1: 'Cabin crew, doors closed. Prepare for take-off.',
    ai3_seatTaken: "That's {s}'s seat.",
    ai3_t1: 'Look at the blue lights! Is that for us?',
    ai3_t2: "Tell me when it's over.",
    ai3_t3: "That's how you leave a city.",
    ai3_end: 'TO BE CONTINUED <i>·</i> LOS ANGELES', ai3_endSub: '4X-GEF · cruising at 41,000 ft',
  });

  /* ======================================================================= HAir
     Layout (metres; y up; north = -z, east = +x): the jet is parked on its stand at the origin, nose east (+x), door on
     its left (port, -z) side facing the FBO; the FBO's glass front runs along z -34 (its airside door at x 7.5); the apron
     x -70..95, z -34..36 (concrete slabs); the taxi route leaves the stand east, turns south down taxiway B (x 50), west
     along taxiway A (z 120), south again to the holding point and onto runway 09 (centre line z 200, threshold x -140,
     3 km long, departing east). The city spreads past the airport fence (east beyond x 3000), the coast runs north-south
     at x ~11 km with the sea beyond it; the moon hangs over the sea to the east-south-east.
     Jet-local frame (the stand = world while parked): +x forward, +y up, +z starboard; cabin floor y 1.53. */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrapA = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  let K = null; // HVilla.kit
  const LAYER = 3; // what the wet apron reflects
  const C_STAIR_X = 9.78; // the airstair's centre line (jet-local x)

  const HAir = {
    active: false, phase: 'off', run: 0,
    T: { fast: false },
    C: {
      R: 0.28, RC: 0.2,
      J: { yC: 2.25, R: 1.40, Rz: 1.36, F: 1.55, nose: 15.2, tail: -15.3, cyl0: 10.6, cyl1: -5.0, door: [9.3, 10.25], main: -1.8, track: 1.95, noseGear: 12.2,
        cab: [-3.3, 10.4], hw: 1.04, wins: [8.15, 6.95, 5.75, 4.55, 3.35, 2.15, 0.95, -0.25] },
      FBO: { x0: -38, x1: 30, z0: -60, z1: -34, h: 7.4 }, FBO_DOOR: [7.5, -34],
      STAIR: { x: 9.78, foot: -3.0, top: -1.17, run: 1.72 },
      APRON: { x0: -70, x1: 95, z0: -34, z1: 36 },
      // cabin seats [x, z, facing h] (jet-local; seat surface F + 0.46): club four, then the facing pair on the left
      SEATS: [[7.32, -0.6, -Math.PI / 2], [7.32, 0.6, -Math.PI / 2], [5.58, -0.6, Math.PI / 2], [5.58, 0.6, Math.PI / 2], [3.98, -0.6, -Math.PI / 2], [2.22, -0.6, Math.PI / 2]],
      SEAT_OF: { yoav: 0, hadar: 1, gefen: 2, ido: 3, nehorai: 4, dolev: 5 },
      SEAT_H: 0.46,
      // apron interactions [x, z, radius, kind]
      ACTS: [[8.4, -4.6, 1.3, 'pilot'], [-13.5, -6.2, 2.2, 'tail'], [-1.5, 12.3, 1.6, 'fuel'], [20.5, -1.6, 1.6, 'wave'], [9.78, -3.4, 1.0, 'board']],
      // where the crew walks out (the FBO door) and where they gather at the stairs
      OUT: { yoav: [6.2, -31.2], hadar: [8.9, -30.8], ido: [5.0, -29.6], nehorai: [10.2, -29.4], dolev: [7.6, -28.6], gefen: [7.4, -31.8] },
      GATHER: { yoav: [7.9, -5.4], hadar: [11.4, -5.0], ido: [6.9, -6.6], nehorai: [12.2, -6.3], dolev: [10.1, -6.9], gefen: [9.6, -4.4] },
      MOON: { az: 1.92, el: 0.5 },
      NPC_SEEDS: { pilot: 29, marsh: 39, fuel: 16, loader: 17 },
    },
    cur() { return this.members ? this.members[this.ci] || null : null; },
    member(id) { return this.members ? this.members.find(m => m.id === id) || null : null; },
    get curId() { const m = this.cur(); return m ? m.id : null; },
    nameOf(id) { const k = 'vl_n_' + id, s = t(k); return s && s !== k ? s : id; },
    bl(rig, n, tt, k, w, mask) { try { if (rig.blendPose) rig.blendPose(n, tt, k, w, mask); else if (HModels.blendPose) HModels.blendPose(rig, n, tt, k, w, mask); } catch (e) {} },

    /* ---------------------------------------------------------------- lifecycle */
    open(H, o) {
      if (this.active) this.close();
      K = window.HVilla && HVilla.kit;
      if (!K || !H || !H.T || !H.renderer || !window.HModels) return false;
      o = o || {}; this.H = H; this.o = o; this.run++;
      K.setup(H); const T = H.T; this.q = H.q || 'high';
      this._own = []; this._hid = []; this._extra = []; this.fp = null; this.cp = null; this.cshot = null; this.forceShot = null; this._yaw = undefined; this._keys = null; this._skipReq = false; this._tap = false;
      this.S = { t: 0, time: 0, said: {}, talked: [], act: null, msg: [], seated: false, skipped: false, done: false, bark: {} };
      this.uT = { value: 0 };
      this.scene = new T.Scene(); this.scene.autoUpdate = true;
      this.W = { H, R: this.C.R, boxes: [], circles: [], floorY: (x, z) => this.floorY(x, z), members: null, footstep: a => this.footstep(a) };
      this.Wc = { H, R: this.C.RC, boxes: [], circles: [], floorY: (x, z) => this.cabFloor(x, z), members: null, footstep: a => this.footstep(a) };
      this.camBoxes = []; this.camBoxesC = [];
      const cam = H.camera; this._camPrev = { far: cam.far, near: cam.near, layers: cam.layers.mask };
      cam.far = 42000; cam.updateProjectionMatrix();
      this.buildEnv(T);
      this.buildField(T);
      this.jet = this.buildJet(T);
      this.buildCabin(T);
      this.buildApronCrew(T);
      this.setupMembers(o);
      this.W.members = this.members; this.Wc.members = this.members;
      const self = this;
      this._int = { scene: this.scene, update: dt => self.update(dt), camera: (dt, c, m) => self.camera(dt, c, m), touchButtons: () => self.touchButtons(),
        noSticks: () => self.phase !== 'walk' && self.phase !== 'cabin', pointerLock: true, exposure: 1.0, grade: 0.12, bloomTh: 0.95 };
      (H.extraScenes || (H.extraScenes = [])).push(this.scene);
      H.interior = this._int; H.state = 'interior';
      H.cam.yaw = 0; H.cam.pitch = 0.12; H.cam.manualT = 0;
      this.active = true; this.phase = 'arrive';
      this.ownSwitch = o.ownSwitch !== false;
      this.lightRig(T);
      this.reflSetup(T);
      this.ui();
      HHud.prompt(); if (H.setMarker && H.marker) H.setMarker(null);
      try { if (H.renderer.compile) H.renderer.compile(this.scene, H.camera); } catch (e) {}
      this._mod = { preUpdate: () => { if (this.active) this.grabKeys(); } };
      this._mod2 = { update: () => { if (this.active) this.placeRigs(); } };
      (H.mods || (H.mods = [])).unshift(this._mod); H.mods.push(this._mod2);
      this._wd = setInterval(() => { if (this.active && (!this.H.active || this.H.interior !== this._int)) this.close(); }, 400);
      this.audioStart();
      if (o.skipArrive) this.startWalk(true); else this.startArrive();
      return true;
    },
    stop() { this.close(); },
    close(co) {
      if (!this.active) return this._last || null;
      const H = this.H, res = this.result();
      this.active = false; this.phase = 'off'; this.run++;
      clearInterval(this._wd); this._wd = null;
      if (H.mods) for (const md of [this._mod, this._mod2]) { const i = H.mods.indexOf(md); if (i >= 0) H.mods.splice(i, 1); }
      if (H.interior === this._int) { H.interior = null; if (H.state === 'interior') H.state = 'play'; }
      const cam = H.camera, cp = this._camPrev; if (cp) { cam.far = cp.far; cam.near = cp.near; cam.updateProjectionMatrix(); }
      this.lightRigOff();
      this.reflOff();
      if (window.HAudio) { try { if (HAudio.muffle) HAudio.muffle(0); HAudio.musicIntensity(0); HAudio.ambience(0); } catch (e) {} }
      if (HHud.ready !== false && HHud.$) { HHud.prompt(); HHud.setObjective('', []); HHud.help(''); HHud.fade(co && co.black ? 1 : 0, 0.3); }
      for (const g of this._hid) g.visible = true; this._hid = [];
      for (const m of this.members || []) {
        const rig = m.rig, g = rig.group, p = m.prev;
        if (rig.lookAt) { try { rig.lookAt(null); } catch (e) {} }
        if (g.parent) g.parent.remove(g);
        g.traverse(x => { if (x.layers && m.lay && m.lay.has(x)) x.layers.disable(LAYER); });
        g.position.copy(p.pos); g.rotation.set(0, p.rot, 0); g.visible = p.vis;
        if (rig.mesh) rig.mesh.castShadow = !!p.cast;
        rig.base = undefined; rig.reach = undefined; rig.seatY = undefined; rig.surfY = undefined;
        K.hdArms(rig, false);
        try { rig.setPose('idle', 0, 1); } catch (e) {}
        if (!m.mine && p.parent && p.parent !== this.scene) p.parent.add(g);
        else if (m.mine) { try { if (rig.dispose && rig.hd) rig.dispose(); else if (rig.mesh && rig.mesh.skeleton) rig.mesh.skeleton.dispose(); } catch (e) {} }
      }
      for (const x of this._extra) { try { if (x.rig) { if (x.rig.mesh && x.rig.mesh.skeleton) x.rig.mesh.skeleton.dispose(); if (x.geo) x.geo.dispose(); } if (x.car && x.car.dispose) x.car.dispose(); } catch (e) {} }
      if (H.extraScenes) { const i = H.extraScenes.indexOf(this.scene); if (i >= 0) H.extraScenes.splice(i, 1); }
      if (this.scene) this.scene.traverse(o2 => { if (o2.userData.vlOwn) { if (o2.geometry) o2.geometry.dispose(); const ms = o2.material ? (Array.isArray(o2.material) ? o2.material : [o2.material]) : []; for (const m of ms) m.dispose(); } });
      for (const r of this._own) { try { r.dispose(); } catch (e) {} }
      K.freeTextures();
      if (this.$) { this.$.root.remove(); this.$ = null; }
      this._own = []; this._extra = []; this.members = []; this.scene = null; this.S = null; this.L = null; this.jet = null; this.crewX = null;
      this._last = res;
      return res;
    },
    result() {
      const S = this.S; if (!S) return this._last || null;
      return { time: +S.time.toFixed(1), seated: !!S.seated, skippedTakeoff: !!S.skipped, talked: S.talked.slice(), done: !!S.done };
    },
    own(x) { this._own.push(x); return x; },

    /* ---------------------------------------------------------------- the crew */
    setupMembers(o) {
      const given = (o.members || []).filter(mm => mm && mm.rig && mm.rig.group), C = this.C;
      this.members = K.IDS.map((id, k) => {
        const gv = given.find(mm => mm.id === id);
        let rig = gv && gv.rig, mine = false;
        if (!rig) { rig = HModels.person(id, {}); mine = true; }
        K.hdArms(rig, true);
        const g = rig.group;
        const m = { id, rig, mine, k, prev: { parent: g.parent, pos: g.position.clone(), rot: g.rotation.y, vis: g.visible, cast: rig.mesh ? rig.mesh.castShadow : false },
          x: 0, z: 0, y: 0, h: Math.PI, vx: 0, vz: 0, spd: 0, at: Math.random() * 3, stepD: 0, acc: K.ACC[id], seated: false, inJet: false, talkT: 0, lay: new Set() };
        if (g.parent) g.parent.remove(g);
        this.scene.add(g); g.visible = true;
        g.traverse(x => { if (x.isMesh && x !== rig.shadow && x.layers && !x.layers.test({ mask: 1 << LAYER })) { x.layers.enable(LAYER); m.lay.add(x); } });
        if (rig.mesh) { rig.mesh.castShadow = this.q !== 'low'; rig.mesh.receiveShadow = true; }
        const p = C.OUT[id]; m.x = p[0]; m.z = p[1]; m.h = 0;
        return m;
      });
      const a = this.members.findIndex(m => m.id === (o.active || 'gefen'));
      this.ci = a >= 0 ? a : 5;
    },

    /* ---------------------------------------------------------------- the overlay, audio, steps */
    ui() {
      const host = HHud.el || this.H.stage || document.body;
      this.$ = K.ui('ai3', K.IDS, host, id => this.nameOf(id), () => {}, () => { this._skipReq = true; }, () => { this._tap = true; }, id => this.setActive(id, true));
      this.$.skip.textContent = t('ai3_skip');
      this.$.cur(this.curId); this.$.crewShow(false);
    },
    audioStart() {
      const A = window.HAudio; if (!A) return;
      try {
        const tr = A.tracks || [];
        A.music(tr.indexOf('villa') >= 0 ? 'villa' : tr.indexOf('lounge') >= 0 ? 'lounge' : null); A.musicIntensity(0.6);
        if (A.muffle) A.muffle(0.4);
        A.ambience(0.5, { rain: 0, wind: 0.5, crickets: 0.25, birds: 0, booms: 0, airfield: 0.8 });
      } catch (e) {}
    },
    music(name, fb, I) { const A = window.HAudio; if (!A) return; try { const tr = A.tracks || []; const n = tr.indexOf(name) >= 0 ? name : fb && tr.indexOf(fb) >= 0 ? fb : null; if (n) A.music(n); A.musicIntensity(I !== undefined ? I : 1); } catch (e) {} },
    sfx(name, fb, o) { K.sfx(name, fb, o); },
    footstep(a) {
      if (!window.HAudio || !HAudio.step) return;
      try { HAudio.step({ surface: a.inJet || a.cab ? 'carpet' : 'wet', vol: a === this.cur() ? 0.42 : 0.14 }); } catch (e) {}
    },
    say(who, key, o) {
      const s = t(key); o = o || {};
      if (o.name) this.$.say(o.face || 'npc', s, t(o.name)); else this.$.say(who, s);
      if (o.name && !o.face) { this.$.subP.style.display = 'none'; this.$.sub.style.setProperty('--ac', o.col || '#9fd0ff'); }
      this.S.said[key] = true;
      const m = this.member(who); if (m) m.talkT = Math.max(m.talkT || 0, Math.min(6, 1.2 + s.length * 0.05));
      if (o.npc) o.npc.talkT = Math.min(6, 1.2 + s.length * 0.05);
      this._subT = o.hold || this.lineDur(key);
      return this._subT;
    },
    lineDur(key) { return this.T.fast ? 0.05 : Math.min(6.8, 1.6 + t(key).length * 0.058); },

    /* ---------------------------------------------------------------- the frame */
    update(dt) {
      if (!this.active) return;
      const S = this.S; if (dt <= 0) { this.placeRigs(); return; }
      S.t += dt; S.time += dt; this.uT.value = S.t;
      if (this._subT > 0) { this._subT -= dt; if (this._subT <= 0) this.$.say(null); }
      if (this._skipReq) { this._skipReq = false; this.skip(); }
      if (this.H.pressed && this.H.pressed('Space') && this.$ && this.$.skip.classList.contains('on')) this.skip();
      if (this.phase === 'arrive') this.arriveTick(dt);
      else if (this.phase === 'walk') this.walkTick(dt);
      else if (this.phase === 'board') this.boardTick(dt);
      else if (this.phase === 'cabin') this.cabinTick(dt);
      else if (this.phase === 'fly' || this.phase === 'title') this.flyTick(dt);
      if (!this.active) return;
      this.jetTick(dt);
      this.crewTick(dt);
      this.lightTick(dt);
      this.poseMembers(dt);
      this.placeRigs();
    },
    skip() {
      if (!this.active) return;
      if (this.phase === 'arrive') this.startWalk(true);
      else if (this.phase === 'board') this.startCabin(true);
      else if (this.phase === 'cabin' && this.S.seated) this.startFly();
      else if (this.phase === 'fly') { this.S.skipped = true; this.flyJump(this.FILM_END - 0.01); }
    },

    /* ---------------------------------------------------------------- switching */
    grabKeys() {
      const P = Input.pressed, k = this._keys || (this._keys = { tab: false, n: 0 }); k.tab = false; k.n = 0;
      if (!this.ownSwitch) return;
      if (P.has('Tab')) { k.tab = true; P.delete('Tab'); }
      for (let i = 1; i <= 6; i++) if (P.has('Digit' + i)) { k.n = i; P.delete('Digit' + i); }
    },
    switchKeys() { const k = this._keys; if (!k) return; const ids = K.IDS;
      if (k.tab) this.setActive(ids[(ids.indexOf(this.curId) + 1) % ids.length], true); else if (k.n) this.setActive(ids[k.n - 1], true);
      k.tab = false; k.n = 0; },
    setActive(id, user) {
      if (!this.active) return false;
      const k = this.members.findIndex(m => m.id === id); if (k < 0) return false; if (k === this.ci) return true;
      const F = this.cur(), D = this.members[k];
      const ok = (this.phase === 'walk' && !this.S.act) || (this.phase === 'cabin' && !this.S.seated && !D.seated);
      if (!ok) { if (user) HHud.toast(t(this.phase === 'cabin' ? 'ai3_wait' : 'ai3_switchNo'), '#ffb46a'); return false; }
      F.vx = F.vz = 0; F.spd = 0; D.vx = D.vz = 0; D.path = null;
      this.ci = k;
      if (this.fp) { this.fp.x0 = this.fp.x; this.fp.z0 = this.fp.z; this.fp.t = 0; this.fp.d = 0.55; }
      this.cp = null; this.H.cam.yaw = D.h; this._yaw = D.h; this.H.cam.pitch = 0.14;
      this.sfx('skyWhoosh', 'whoosh', { intensity: 0.4, vol: 0.45 });
      this.$.cur(id); HHud.prompt(); this.objective();
      if (this.o.onSwitch) { try { this.o.onSwitch(id); } catch (e) {} }
      return true;
    },

    /* ---------------------------------------------------------------- the rigs */
    poseMembers(dt) {
      const t = this.S.t;
      for (const m of this.members) {
        const r = m.rig; m.at += dt * (m.spd > 0.2 ? m.spd / (m.spd > 2.6 ? 4.0 : 1.35) : 1);
        // the HD scan: keep its joint quaternions unit length (its mocap layer reads them back when the clip time stands still)
        if (m.hdB === undefined) { m.hdB = null; if (r.crew === 'gefen') r.group.traverse(o => { if (o.isSkinnedMesh && o.skeleton) m.hdB = o.skeleton.bones; }); }
        if (m.hdB) for (const bn of m.hdB) bn.quaternion.normalize();
        if (m.talkT > 0) m.talkT -= dt;
        const talk = m.talkT > 0 ? Math.min(1, m.talkT * 2) : 0;
        try {
          if (m.seated) {
            r.base = undefined; r.setPose('sit', t + m.k, 1);
            if (m.toast > 0) { m.toast -= dt; this.bl(r, K.pose('cheer', 'talk'), t, 1, Math.min(1, m.toast * 1.5) * 0.55, 'armR'); }
            else if (talk > 0.05) this.bl(r, 'talk', t, 0.9, talk * 0.8, 'upper');
          } else if (m.climb !== undefined) { r.base = undefined; r.setPose('walk', m.at, 0.8); }
          else if (m.spd > 0.2) { r.base = undefined; r.setPose(m.spd > 2.6 ? 'run' : 'walk', m.at, 1); }
          else if (m.gest && m.gest.t > 0) { m.gest.t -= dt; r.setPose('idle', t + m.k, 1); this.bl(r, K.pose(m.gest.p, 'talk'), t, 1, Math.min(1, m.gest.t * 2, (m.gest.d - m.gest.t) * 3), m.gest.mask || 'armR'); }
          else { r.base = undefined; r.setPose('idle', t + m.k, 1); }
          if (talk > 0.05 && m.spd < 0.2 && !m.seated) this.bl(r, 'talk', t, 0.8, talk * 0.85, 'upper');
        } catch (e) {}
        K.hdFlush(r);
        if (r.lookAt) { try { r.lookAt(m.lookAtP || null, 0.8); } catch (e) {} }
      }
    },
    placeRigs() {
      if (!this.active) return;
      const jb = this.jet && this.jet.body;
      for (const m of this.members) {
        const g = m.rig.group, par = m.inJet && jb ? jb : this.scene;
        if (g.parent !== par) par.add(g);
        g.visible = !m.hidden; g.position.set(m.x, m.y || 0, m.z); g.rotation.set(0, m.h, 0);
      }
    },
    headOf(m) { const v = new this.H.T.Vector3(m.x, (m.y || 0) + 1.62, m.z); if (m.inJet && this.jet) this.jet.body.localToWorld(v); return v; },
    floorY(x, z) { const A = this.C.APRON; return x > A.x0 && x < A.x1 && z > A.z0 - 0.5 && z < A.z1 ? 0 : null; },
    cabFloor(x, z) { const J = this.C.J; return x > J.cab[0] && x < 10.35 && Math.abs(z) < J.hw ? J.F : null; },

    /* ---------------------------------------------------------------- the jet: "GEF-class", an invented large-cabin business jet
       30.5 m long, 28.1 m span, T-tail, two rear-mounted turbofans, blended winglets. Livery: pearl white over a graphite
       belly that sweeps up into a graphite tail, a gold pinstripe, a gold vine leaf (gefen = vine) on the fin. */
    // a quad grid from rows of points (rows[i][j] = [x, y, z]); uv(i, j) -> [u, v]; skip(i, j) leaves that quad out
    grid(T, rows, uv, skip, flip) {
      const nI = rows.length, nJ = rows[0].length, P = [], U = [], I = [];
      for (let i = 0; i < nI; i++) for (let j = 0; j < nJ; j++) { const p = rows[i][j]; P.push(p[0], p[1], p[2]); const w = uv(i, j); U.push(w[0], w[1]); }
      for (let i = 0; i < nI - 1; i++) for (let j = 0; j < nJ - 1; j++) {
        if (skip && skip(i, j)) continue;
        const a = i * nJ + j, b = (i + 1) * nJ + j, c = (i + 1) * nJ + j + 1, d = i * nJ + j + 1;
        if (flip) I.push(a, d, b, b, d, c); else I.push(a, b, d, b, c, d);
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
      g.computeVertexNormals(); return g;
    },
    // the fuselage cross-section at x: centre height, half-height, half-width (an ellipse; nose droop, upswept tail cone)
    fusAt(x) {
      const J = this.C.J;
      if (x > J.cyl0) { const u = clamp((x - J.cyl0) / (J.nose - J.cyl0), 0, 1);
        return { cy: J.yC - 0.42 * Math.pow(u, 1.7), ry: J.R * Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.3))), rz: J.Rz * Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.0))) }; }
      if (x < J.cyl1) { const u = clamp((J.cyl1 - x) / (J.cyl1 - J.tail), 0, 1);
        const top = J.yC + J.R - 0.55 * Math.pow(u, 1.5), bot = J.yC - J.R + 1.87 * Math.pow(u, 1.25);
        return { cy: (top + bot) / 2, ry: Math.max(0.15, (top - bot) / 2), rz: Math.max(0.15, J.Rz * (1 - 0.88 * Math.pow(u, 1.15))) }; }
      return { cy: J.yC, ry: J.R, rz: J.Rz };
    },
    // a point on the skin: a = 0 bottom, PI/2 starboard (+z), PI top, 3PI/2 port (-z)
    skin(x, a, out) { const f = this.fusAt(x); out = out || [0, 0, 0]; out[0] = x; out[1] = f.cy - f.ry * Math.cos(a); out[2] = f.rz * Math.sin(a); return out; },
    // NACA-style section loop (TE -> upper -> LE -> lower -> TE): [f (chord fraction), y (in chords)]
    foil(n, t, camber) {
      const pts = [], yt = f => 5 * t * (0.2969 * Math.sqrt(f) - 0.126 * f - 0.3516 * f * f + 0.2843 * f * f * f - 0.1036 * f * f * f * f), yc = f => camber * 4 * f * (1 - f);
      for (let i = 0; i <= n; i++) { const f = (1 + Math.cos(Math.PI * i / n)) / 2; pts.push([f, yc(f) + yt(f)]); }      // upper: TE -> LE
      for (let i = 1; i <= n; i++) { const f = (1 - Math.cos(Math.PI * i / n)) / 2; pts.push([f, yc(f) - yt(f)]); }      // lower: LE -> TE
      return pts;
    },
    // a lofted lifting surface: secs = [{ le: [x,y,z], c, t, n: [nx,ny,nz] (thickness axis) }], one loop per section
    wingGeo(T, secs, nf, camber, mirror) {
      const rows = secs.map(s => { const F = this.foil(nf, s.t, s.cam !== undefined ? s.cam : camber); return F.map(([f, y]) => [s.le[0] - f * s.c, s.le[1] + s.n[1] * y * s.c, (s.le[2] + s.n[2] * y * s.c) * (mirror ? -1 : 1)]); });
      // a cap at the outer end (fan to the chord's middle)
      const last = rows[rows.length - 1], cx = last.reduce((a, p) => a + p[0], 0) / last.length, cy = last.reduce((a, p) => a + p[1], 0) / last.length, cz = last.reduce((a, p) => a + p[2], 0) / last.length;
      rows.push(last.map(() => [cx, cy, cz]));
      const nI = rows.length, nJ = rows[0].length;
      return this.grid(T, rows, (i, j) => [j / (nJ - 1), Math.min(1, i / (nI - 2))], null, !!mirror);
    },
    buildJet(T) {
      const J = this.C.J, q = this.q, hi = q === 'high', lo = q === 'low', sc = this.scene;
      const root = new T.Group(); root.name = 'ai3-jet';
      const pitchG = new T.Group(); pitchG.position.set(J.main, 0, 0); root.add(pitchG);   // pitch about the main wheels
      const body = new T.Group(); body.position.set(-J.main, 0, 0); pitchG.add(body);
      sc.add(root);
      const jet = { root, pitchG, body, x: 0, z: 0, y: 0, yaw: 0, pitch: 0, roll: 0, spd: 0, gear: 1, door: 1, doorT: 1, spool: 0, spoolT: 0, fan: 0, wheel: 0,
        beacon: 1, strobe: 0, nav: 1, taxi: 0, land: 0, cabin: 1, mats: {}, parts: {} };
      /* -- the livery: a canvas over the fuselage (u along x from the nose, v around from the bottom) -- */
      const W = hi ? 4096 : 2048, Hc = hi ? 1024 : 512, L = J.nose - J.tail;
      const X = x => (J.nose - x) / L * W, Y = a => a / (Math.PI * 2) * Hc, MX = W / L, MA = Hc / (Math.PI * 2 * 1.38);
      const DJ = 48, door = { j0: 29, j1: 40 };
      const aWin = Math.acos((J.yC - (J.F + 1.05)) / J.R); // the window line, from the bottom (starboard side)
      const belly = x => 1.02 + 1.02 * sstep(1.5, -8.5, x) + 0.12 * sstep(12.5, 14.5, x);
      const livery = K.ctex(W, Hc, (c) => {
        c.fillStyle = '#f1f0ec'; c.fillRect(0, 0, W, Hc);
        // a faint vertical sheen variation (painted panels are never perfectly even)
        for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(${200 + (i * 37) % 40},${200 + (i * 53) % 40},${205},0.025)`; c.fillRect((i * 997) % W, 0, 30 + (i * 61) % 120, Hc); }
        // the graphite belly, both sides, sweeping up into the tail
        const side = (port) => { c.beginPath(); for (let k = 0; k <= 240; k++) { const x = J.nose - L * k / 240, a = belly(x); const yy = Y(port ? Math.PI * 2 - a : a); if (k === 0) c.moveTo(X(x), yy); else c.lineTo(X(x), yy); }
          c.lineTo(W, port ? Hc : 0); c.lineTo(0, port ? Hc : 0); c.closePath(); };
        const gg = c.createLinearGradient(0, 0, W, 0); gg.addColorStop(0, '#2b2d33'); gg.addColorStop(1, '#1d1e22');
        c.fillStyle = gg; side(false); c.fill(); side(true); c.fill();
        // the gold pinstripe just above the line (and a thin second one), both sides
        for (const port of [false, true]) for (const [off, w, col] of [[0.075, 0.05, '#c9a24c'], [0.15, 0.016, '#b08a3c']]) {
          c.strokeStyle = col; c.lineWidth = w * MA; c.beginPath();
          for (let k = 0; k <= 240; k++) { const x = J.nose - L * k / 240; if (x < -11.5) break; const a = belly(x) + off / 1.38; const yy = Y(port ? Math.PI * 2 - a : a); if (k === 0) c.moveTo(X(x), yy); else c.lineTo(X(x), yy); } c.stroke(); }
        // cabin windows: dark glass in a light frame
        for (const port of [false, true]) for (const wx of J.wins) {
          const cx = X(wx), cy = Y(port ? Math.PI * 2 - aWin : aWin), rx = 0.165 * MX, ry = 0.235 * MA;
          c.fillStyle = '#c9cbce'; c.beginPath(); c.ellipse(cx, cy, rx + 0.03 * MX, ry + 0.03 * MA, 0, 0, Math.PI * 2); c.fill();
          const g = c.createLinearGradient(0, cy - ry, 0, cy + ry); g.addColorStop(0, '#1d2128'); g.addColorStop(1, '#0c0d10'); c.fillStyle = g;
          c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.fill();
        }
        // the door seam (port) and the over-wing exit (starboard)
        const seam = (x0, x1, a0, a1, r) => { c.strokeStyle = 'rgba(40,42,46,0.85)'; c.lineWidth = Math.max(1.2, 0.012 * MX); const L0 = X(x1), R0 = X(x0), T0 = Y(a0), B0 = Y(a1); c.beginPath(); c.roundRect ? c.roundRect(L0, T0, R0 - L0, B0 - T0, r * MX) : c.rect(L0, T0, R0 - L0, B0 - T0); c.stroke(); };
        seam(J.door[0], J.door[1], door.j0 / DJ * Math.PI * 2, door.j1 / DJ * Math.PI * 2, 0.12);
        seam(0.95 - 0.36, 0.95 + 0.36, aWin - 0.4, aWin + 0.44, 0.08);
        c.fillStyle = '#2a2c30'; c.fillRect(X(9.42), Y(4.62), 0.1 * MX, 0.05 * MA);
        // the windscreen: four dark panes with a thin frame
        const pane = (pts) => { c.beginPath(); pts.forEach(([x, a], i) => { const px = X(x), py = Y(a); if (i) c.lineTo(px, py); else c.moveTo(px, py); }); c.closePath(); c.fillStyle = '#07080a'; c.fill(); c.strokeStyle = '#3a3c40'; c.lineWidth = 0.03 * MA; c.stroke(); };
        pane([[12.08, 2.52], [13.02, 2.66], [13.02, 3.10], [12.08, 3.10]]); pane([[12.08, 3.18], [13.02, 3.18], [13.02, 3.62], [12.08, 3.76]]);
        pane([[11.25, 2.1], [12.0, 2.5], [12.0, 3.0], [11.25, 2.86]]); pane([[11.25, 3.42], [12.0, 3.28], [12.0, 3.78], [11.25, 4.18]]);
        // the registration, both sides (it reads nose-to-tail on the left, so the right side is drawn turned over)
        const reg = (port) => { c.save(); const cx = X(-3.2), cy = Y(port ? Math.PI * 2 - aWin : aWin); c.translate(cx, cy); if (!port) c.rotate(Math.PI);
          c.scale(1, MA / MX); c.fillStyle = '#25272c'; c.font = `900 ${Math.round(0.56 * MX)}px "Arial Black", "Helvetica Neue", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('4X-GEF', 0, 0); c.restore(); };
        reg(true); reg(false);
        // a small flag by the registration (4X = Israel)
        const flag = (port) => { c.save(); c.translate(X(-1.25), Y(port ? Math.PI * 2 - (aWin + 0.05) : aWin + 0.05)); if (!port) c.rotate(Math.PI); c.scale(1, MA / MX);
          const w = 0.34 * MX, h = 0.25 * MX; c.fillStyle = '#ffffff'; c.fillRect(-w / 2, -h / 2, w, h); c.fillStyle = '#1f3fa8'; c.fillRect(-w / 2, -h / 2 + h * 0.1, w, h * 0.13); c.fillRect(-w / 2, h / 2 - h * 0.23, w, h * 0.13);
          c.strokeStyle = '#1f3fa8'; c.lineWidth = h * 0.035; const r = h * 0.17; for (const s of [1, -1]) { c.beginPath(); for (let k = 0; k < 3; k++) { const an = s * Math.PI / 2 + k * Math.PI * 2 / 3; c[k ? 'lineTo' : 'moveTo'](Math.cos(an) * r, Math.sin(an) * r); } c.closePath(); c.stroke(); }
          c.restore(); };
        flag(true); flag(false);
        // panel lines (very faint) around the fuselage every ~1.9 m, and the antenna / static-port patches
        c.strokeStyle = 'rgba(0,0,0,0.07)'; c.lineWidth = 1; for (let x = 11; x > -12; x -= 1.92) { c.beginPath(); c.moveTo(X(x), 0); c.lineTo(X(x), Hc); c.stroke(); }
        c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.arc(X(11.4), Y(Math.PI * 2 - 1.75), 0.03 * MX, 0, 7); c.fill(); c.beginPath(); c.arc(X(11.4), Y(1.75), 0.03 * MX, 0, 7); c.fill();
      }, { clamp: true });
      livery.repeat.set(1, 1); livery.anisotropy = K.aniso || 1;
      // the window glow (a separate emissive map: warm, the shades of two windows half down)
      const glow = K.ctex(W >> 1, Hc >> 1, (c, im, w, h) => {
        c.fillStyle = '#000'; c.fillRect(0, 0, w, h); const sx = w / W, sy = h / Hc;
        J.wins.forEach((wx, i) => { for (const port of [false, true]) {
          const cx = X(wx) * sx, cy = Y(port ? Math.PI * 2 - aWin : aWin) * sy, rx = 0.15 * MX * sx, ry = 0.215 * MA * sy;
          const g = c.createRadialGradient(cx, cy + ry * 0.3, 0, cx, cy, ry * 1.1); g.addColorStop(0, '#ffe2b6'); g.addColorStop(0.6, '#ffc888'); g.addColorStop(1, '#c78040');
          c.fillStyle = g; c.save(); c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.clip();
          c.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
          const shade = (i === 2 && port) || (i === 5 && !port) ? 0.55 : (i === 6 && port) ? 0.3 : 0;
          if (shade) { c.fillStyle = '#2a2018'; const up = port ? -1 : 1; c.fillRect(cx - rx, up > 0 ? cy + ry - ry * 2 * shade : cy - ry, rx * 2, ry * 2 * shade); }
          c.restore(); } });
        // the displays behind the windscreen: a faint blue / amber glow along its lower edge
        const sg = c.createLinearGradient(0, 0, 0, h); sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sg;
        for (const [x0, x1, a0, a1, col] of [[12.08, 13.02, 2.56, 3.10, 'rgba(70,120,255,0.20)'], [12.08, 13.02, 3.18, 3.72, 'rgba(255,170,70,0.16)']]) { c.fillStyle = col; c.fillRect(X(x1) * sx, Y(a0) * sy, (X(x0) - X(x1)) * sx, (Y(a1) - Y(a0)) * sy); }
      }, { clamp: true });
      glow.repeat.set(1, 1);
      const rough = K.ctex(1024, 256, (c, im, w, h) => {
        c.fillStyle = 'rgb(0,92,0)'; c.fillRect(0, 0, w, h); const sx = w / W, sy = h / Hc;
        c.fillStyle = 'rgb(0,70,0)'; for (const port of [false, true]) { c.beginPath(); for (let k = 0; k <= 120; k++) { const x = J.nose - L * k / 120, a = belly(x); c[k ? 'lineTo' : 'moveTo'](X(x) * sx, Y(port ? Math.PI * 2 - a : a) * sy); } c.lineTo(w, port ? h : 0); c.lineTo(0, port ? h : 0); c.fill(); }
        c.fillStyle = 'rgb(0,10,0)'; for (const port of [false, true]) for (const wx of J.wins) { c.beginPath(); c.ellipse(X(wx) * sx, Y(port ? Math.PI * 2 - aWin : aWin) * sy, 0.17 * MX * sx, 0.24 * MA * sy, 0, 0, 7); c.fill(); }
        c.fillRect(X(13.05) * sx, Y(2.0) * sy, (X(11.2) - X(13.05)) * sx, (Y(4.25) - Y(2.0)) * sy);
      }, { srgb: false, clamp: true });
      rough.repeat.set(1, 1);
      const paint = K.std({ phys: true, color: '#ffffff', map: livery, rough: 1, rmap: rough, metal: 0, cc: 1, ccr: 0.05, envI: 1.15, vc: false, emissive: '#ffffff', emI: 0, emap: glow });
      paint.userData.cast = true; jet.mats.paint = paint;
      /* -- the fuselage: rings along x (dense at the nose), the door cut out on the port side -- */
      const xsN = []; for (let k = 0; k <= 26; k++) xsN.push(J.nose - 0.002 - (J.nose - 0.002 - J.cyl0) * (1 - Math.cos(k / 26 * Math.PI / 2)));
      const stations = xsN.slice();
      for (let x = J.cyl0 - 0.4; x > J.cyl1; x -= 0.4) stations.push(+x.toFixed(3));
      stations.push(J.door[0], J.door[1], 9.775); stations.sort((a, b) => b - a);
      for (let k = 0; k <= 24; k++) stations.push(J.cyl1 - (J.cyl1 - J.tail) * (k / 24));
      const st = stations.filter((x, i, A) => i === 0 || Math.abs(x - A[i - 1]) > 0.02).sort((a, b) => b - a);
      const rows = st.map(x => { const r = []; for (let j = 0; j <= DJ; j++) r.push(this.skin(x, j / DJ * Math.PI * 2)); return r; });
      { const ft = this.fusAt(J.tail); st.push(J.tail - 0.14); rows.push(rows[0].map(() => [J.tail - 0.14, ft.cy, 0])); } // the tail-cone cap (APU outlet)
      const iD0 = st.indexOf(J.door[1]), iD1 = st.indexOf(J.door[0]);
      const fusG = this.grid(T, rows, (i, j) => [(J.nose - st[i]) / L, 1 - j / DJ], (i, j) => i >= iD0 && i < iD1 && j >= door.j0 && j < door.j1, true);
      // weld the seam normals (j = 0 and j = DJ are the same points)
      { const N = fusG.attributes.normal; for (let i = 0; i < st.length; i++) { const a = i * (DJ + 1), b = a + DJ; const nx = N.getX(a) + N.getX(b), ny = N.getY(a) + N.getY(b), nz = N.getZ(a) + N.getZ(b), l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(a, nx / l, ny / l, nz / l); N.setXYZ(b, nx / l, ny / l, nz / l); } }
      const fus = new T.Mesh(fusG, paint); fus.castShadow = !lo; fus.receiveShadow = true; fus.userData.vlOwn = true; fus.name = 'ai3-fus'; body.add(fus); jet.parts.fus = fus;
      /* -- the airstair door: the cut-out skin patch (outside: livery; inside: cream lining) hinged at the sill -- */
      const dRows = []; for (let i = iD0; i <= iD1; i++) { const r = []; for (let j = door.j0; j <= door.j1; j++) r.push(this.skin(st[i], j / DJ * Math.PI * 2)); dRows.push(r); }
      const hinge = this.skin(9.775, door.j1 / DJ * Math.PI * 2);
      for (const r of dRows) for (const p of r) { p[0] -= hinge[0]; p[1] -= hinge[1]; p[2] -= hinge[2]; }
      const dG = this.grid(T, dRows, (i, j) => [(J.nose - st[iD0 + i]) / L, 1 - (door.j0 + j) / DJ], null, true);
      const doorG = new T.Group(); doorG.position.set(hinge[0], hinge[1], hinge[2]); body.add(doorG); jet.doorG = doorG;
      const dOut = new T.Mesh(dG, paint); dOut.castShadow = !lo; dOut.userData.vlOwn = true; doorG.add(dOut);
      const lining = K.std({ color: '#e9e1d2', map: 'leather', tile: 0.6, rough: 0.6, vc: false, side: 1, nrm: 'leather', ns: 0.4 }); jet.mats.lining = lining;
      const dIn = new T.Mesh(dG, lining); dIn.userData.vlOwn = true; doorG.add(dIn);
      // the stairs live in a frame that is level when the door is fully open (rotation -OPEN about x)
      const OPEN = 2.494; jet.OPEN = OPEN;
      const stairs = new T.Group(); stairs.rotation.x = OPEN; doorG.add(stairs); jet.stairs = stairs;
      const sb = K.builder(), nS = 7, rise = hinge[1] / nS, run = this.C.STAIR.run / nS, sw = 0.86;
      for (let i = 1; i <= nS; i++) {
        const y = -rise * i, z = -run * i + run * 0.5;
        sb.box('tread', -sw / 2, y - 0.035, z - run * 0.62, sw / 2, y, z + run * 0.5, {});
        sb.box('stepLed', -sw / 2 + 0.03, y - 0.03, z - run * 0.62 - 0.006, sw / 2 - 0.03, y - 0.012, z - run * 0.62 + 0.002, {});
        sb.box('riser', -sw / 2, y, z + run * 0.48, sw / 2, y + rise, z + run * 0.52, {});
      }
      for (const s of [-1, 1]) {
        // the stringers along the slope and the handrails on stanchions
        const g = new T.BoxGeometry(0.05, 0.22, Math.hypot(hinge[1], this.C.STAIR.run) + 0.1); const ang = Math.atan2(hinge[1], this.C.STAIR.run);
        sb.geo('frame', g, [s * (sw / 2 + 0.025), -hinge[1] / 2 - 0.05, -this.C.STAIR.run / 2, 0, -ang + Math.PI * 0, 0], {}); g.dispose();
        const rail = new T.CylinderGeometry(0.018, 0.018, Math.hypot(hinge[1], this.C.STAIR.run) + 0.35, 10); rail.rotateX(Math.PI / 2);
        sb.geo('rail', rail, [s * (sw / 2 + 0.03), -hinge[1] / 2 + 0.88, -this.C.STAIR.run / 2 - 0.06, 0, -ang, 0], {}); rail.dispose();
        for (let k = 0; k < 4; k++) { const f = (k + 0.5) / 4, y = -hinge[1] * f, z = -this.C.STAIR.run * f; sb.cyl('rail', s * (sw / 2 + 0.03), y, z, 0.012, 0.9, 8); }
      }
      // the lit door frame inside the opening
      jet.mats.stair = { tread: K.std({ color: '#3a3b3f', rough: 0.45, metal: 0.6 }), riser: K.std({ color: '#d8d6d0', rough: 0.4, metal: 0.3 }), frame: K.std({ color: '#c9ccd1', rough: 0.3, metal: 0.85 }),
        rail: K.std({ color: '#e0e3e8', rough: 0.18, metal: 1 }), stepLed: K.basic({ color: '#fff2dc' }) };
      jet.mats.stair.stepLed.color.multiplyScalar(4);
      sb.finish(stairs, jet.mats.stair);
      /* -- wings, tail, pylons -- */
      const wingTex = K.ctex(1024, 512, (c, im, w, h) => {
        // u: around the section (0 TE, 0.5 LE, upper surface first), v: root -> tip
        c.fillStyle = '#d9dbde'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#b9bcc0'; c.fillRect(w * 0.44, 0, w * 0.12, h);                      // the polished leading edge
        c.fillStyle = '#e4e5e7'; c.fillRect(0, 0, w * 0.14, h * 0.9);                       // flaps / ailerons
        c.strokeStyle = 'rgba(40,44,50,0.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.14, 0); c.lineTo(w * 0.14, h * 0.9); c.moveTo(0, h * 0.62); c.lineTo(w * 0.14, h * 0.62); c.stroke();
        c.strokeStyle = 'rgba(40,44,50,0.16)'; c.lineWidth = 1; for (let v = 0.08; v < 1; v += 0.09) { c.beginPath(); c.moveTo(w * 0.14, v * h); c.lineTo(w * 0.44, v * h); c.stroke(); }
        for (let u = 0.2; u < 0.44; u += 0.06) { c.beginPath(); c.moveTo(u * w, 0); c.lineTo(u * w, h); c.stroke(); }
        c.fillStyle = 'rgba(60,60,64,0.55)'; c.font = 'bold 13px Arial, sans-serif'; c.save(); c.translate(w * 0.27, h * 0.16); c.rotate(-Math.PI / 2); c.fillText('NO STEP', 0, 0); c.restore();
        c.fillStyle = 'rgba(30,30,30,0.35)'; c.fillRect(w * 0.18, h * 0.02, w * 0.2, h * 0.1);   // the walkway near the root
        c.fillStyle = '#c8cacc'; c.fillRect(w * 0.56, 0, w * 0.44, h);                      // the lower surface
      }, { clamp: true });
      wingTex.repeat.set(1, 1);
      const wingM = K.std({ phys: true, color: '#ffffff', map: wingTex, rough: 0.38, metal: 0.25, cc: 0.6, ccr: 0.12, vc: false, envI: 1.0 }); jet.mats.wing = wingM;
      const d2r = Math.PI / 180, dih = 3.6 * d2r, sweep = Math.tan(34 * d2r);
      const wy = J.yC - 0.94, wsec = [];
      const wpt = (z, c, t, extraY, nAng, leX) => ({ le: [leX !== undefined ? leX : 3.3 - (z - 1.0) * sweep, wy + (z - 1.0) * Math.tan(dih) + (extraY || 0), z], c, t, n: [0, Math.cos(nAng || dih), -Math.sin(nAng || dih)] });
      for (let k = 0; k <= 3; k++) { const z = lerp(1.0, 4.2, k / 3), te = lerp(-3.6, -3.75, k / 3), le = 3.3 - (z - 1.0) * sweep; wsec.push(wpt(z, le - te, lerp(0.115, 0.1, k / 3))); }
      for (let k = 1; k <= 6; k++) { const z = lerp(4.2, 13.3, k / 6), le = 3.3 - (z - 1.0) * sweep, c = lerp(4.95, 1.55, k / 6); wsec.push(wpt(z, c, lerp(0.1, 0.085, k / 6))); }
      const tipLE = 3.3 - 12.3 * sweep, tipY = wy + 12.3 * Math.tan(dih);
      wsec.push({ le: [tipLE - 0.32, tipY + 0.16, 13.66], c: 1.3, t: 0.085, n: [0, Math.cos(0.75), -Math.sin(0.75)] });
      wsec.push({ le: [tipLE - 0.62, tipY + 0.58, 13.86], c: 1.08, t: 0.085, n: [0, Math.cos(1.35), -Math.sin(1.35)], cam: 0.01 });
      wsec.push({ le: [tipLE - 1.2, tipY + 1.45, 13.97], c: 0.82, t: 0.08, n: [0, Math.cos(1.5), -Math.sin(1.5)], cam: 0.01 });
      wsec.push({ le: [tipLE - 1.68, tipY + 2.05, 14.02], c: 0.56, t: 0.075, n: [0, Math.cos(1.52), -Math.sin(1.52)], cam: 0.0 });
      for (const mir of [false, true]) { const g = this.wingGeo(T, wsec, 9, 0.018, mir); const m = new T.Mesh(g, wingM); m.castShadow = !lo; m.receiveShadow = true; m.userData.vlOwn = true; body.add(m); }
      jet.tipL = [tipLE - 0.2, tipY + 0.25, -13.7]; jet.tipR = [tipLE - 0.2, tipY + 0.25, 13.7];
      // the fin (graphite, the gold leaf) and the T-tail stabiliser
      const finX0 = -8.9, finY0 = J.yC + 0.55, finTop = J.yC + 5.45;
      const finTex = K.ctex(1024, 512, (c, im, w, h) => {
        // planar side projection: u = (x - -16.5) / 9, v = (y - finY0) / (finTop - finY0 + 0.4)
        const gx = x => (x + 16.5) / 9 * w, gy = y => h - (y - finY0) / (finTop - finY0 + 0.4) * h;
        c.fillStyle = '#212226'; c.fillRect(0, 0, w, h);
        const gd = c.createLinearGradient(0, h, 0, 0); gd.addColorStop(0, 'rgba(255,255,255,0.03)'); gd.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gd; c.fillRect(0, 0, w, h);
        // the vine leaf: five lobes, gold, with veins (Gefen's mark)
        c.save(); c.translate(gx(-12.55), gy(J.yC + 3.05)); const s = 0.95 * w / 9; c.rotate(-0.12);
        const lobe = (ang, len, wid) => { c.save(); c.rotate(ang); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(wid * s, -len * 0.25 * s, wid * 0.9 * s, -len * 0.8 * s, 0, -len * s); c.bezierCurveTo(-wid * 0.9 * s, -len * 0.8 * s, -wid * s, -len * 0.25 * s, 0, 0); c.fill(); c.restore(); };
        const gold = c.createLinearGradient(-s, -s, s, s); gold.addColorStop(0, '#f4d98a'); gold.addColorStop(0.5, '#c9a24c'); gold.addColorStop(1, '#8a6a2a');
        c.fillStyle = gold; lobe(0, 1.05, 0.42); lobe(1.05, 0.85, 0.36); lobe(-1.05, 0.85, 0.36); lobe(2.0, 0.58, 0.28); lobe(-2.0, 0.58, 0.28);
        c.strokeStyle = '#3a2c12'; c.lineWidth = 0.025 * s; for (const a of [0, 1.05, -1.05, 2.0, -2.0]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(a) * 0.8 * s * (Math.abs(a) > 1.5 ? 0.6 : 1), -Math.cos(a) * 0.8 * s * (Math.abs(a) > 1.5 ? 0.6 : 1)); c.stroke(); }
        c.strokeStyle = gold; c.lineWidth = 0.06 * s; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0.1 * s, 0.35 * s, -0.05 * s, 0.5 * s); c.stroke();
        c.restore();
        // the name under it and a gold line along the leading edge
        c.save(); c.translate(gx(-13.35), gy(J.yC + 1.62)); c.fillStyle = '#d8b665'; c.font = `600 ${Math.round(0.34 * w / 9)}px Georgia, "Times New Roman", serif`; c.textAlign = 'center';
        if (c.letterSpacing !== undefined) c.letterSpacing = '6px'; c.fillText('G E F E N', 0, 0); c.restore();
        c.strokeStyle = '#c9a24c'; c.lineWidth = 0.05 * w / 9; c.beginPath(); c.moveTo(gx(finX0 + 0.25), gy(finY0 + 0.4)); c.lineTo(gx(-12.8 + 0.25), gy(finTop)); c.stroke();
      }, { clamp: true });
      finTex.repeat.set(1, 1);
      const finMet = K.ctex(512, 256, (c, im, w, h) => { c.fillStyle = 'rgb(0,0,0)'; c.fillRect(0, 0, w, h); }, { srgb: false, clamp: true });
      const finM = K.std({ phys: true, color: '#ffffff', map: finTex, rough: 0.3, metal: 0.15, cc: 1, ccr: 0.06, vc: false, envI: 1.2, emissive: '#ffd7a0', emI: 0.0 }); jet.mats.fin = finM;
      const fsec = []; for (let k = 0; k <= 5; k++) { const f = k / 5, y = lerp(finY0 - 0.5, finTop, f); fsec.push({ le: [lerp(finX0 + 0.5, -12.8, f), y, 0], c: lerp(6.0, 2.75, f), t: lerp(0.11, 0.1, f), n: [0, 0, 1], cam: 0 }); }
      const finG = this.wingGeo(T, fsec.map(s => ({ le: [s.le[0], s.le[1], 0], c: s.c, t: s.t, n: [0, 0, 0], cam: 0 })), 9, 0, true);
      // (wingGeo spans along the section list; for a vertical fin put the thickness along z by hand)
      { const P = finG.attributes.position, nf = 9 * 2 + 1; const F = this.foil(9, 0.105, 0); for (let i = 0; i < P.count; i++) { const j = i % nf, ii = Math.floor(i / nf); if (ii >= fsec.length) { P.setZ(i, 0); continue; } const s = fsec[ii]; P.setZ(i, F[j][1] * s.c); } finG.computeVertexNormals(); }
      { const P = finG.attributes.position, U = finG.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, (P.getX(i) + 16.5) / 9, (P.getY(i) - finY0) / (finTop - finY0 + 0.4)); }
      const fin = new T.Mesh(finG, finM); fin.castShadow = !lo; fin.receiveShadow = true; fin.userData.vlOwn = true; body.add(fin); jet.parts.fin = fin;
      const ssec = []; for (let k = 0; k <= 4; k++) { const z = lerp(0, 5.15, k / 4); ssec.push({ le: [-12.15 - z * Math.tan(32 * d2r), finTop - 0.1 + z * Math.tan(-1.5 * d2r), z], c: lerp(2.6, 1.15, k / 4), t: 0.1, n: [0, 1, 0], cam: 0 }); }
      for (const mir of [false, true]) { const g = this.wingGeo(T, ssec, 8, 0, mir); const m = new T.Mesh(g, wingM); m.castShadow = !lo; m.userData.vlOwn = true; body.add(m); }
      // the stabiliser's bullet fairing on top of the fin
      const B = K.builder();
      { const g = new T.SphereGeometry(1, 16, 10); g.scale(1.6, 0.26, 0.26); B.geo('graph', g, [-13.4, finTop - 0.02, 0], {}); g.dispose(); }
      /* -- engines: nacelles on pylons, polished lips, fans + spinners (they turn), exhaust plugs -- */
      const nac = { x: -6.25, y: J.yC + 0.62, z: 2.42, len: 4.25 };
      const prof = [[0.55, 0.05], [0.6, 0.0], [0.66, 0.02], [0.71, -0.06]].map(p => new T.Vector2(p[0], p[1]));
      const prof2 = [[0.71, -0.06], [0.755, -0.35], [0.775, -1.0], [0.77, -1.7], [0.74, -2.5], [0.67, -3.3], [0.58, -3.95], [0.545, -4.25], [0.5, -4.22]].map(p => new T.Vector2(p[0], p[1]));
      const inner = [[0.58, -0.55], [0.565, -0.25], [0.55, 0.05]].map(p => new T.Vector2(p[0], p[1]));
      const lathe = (pts, seg) => { const g = new T.LatheGeometry(pts, seg); g.rotateZ(-Math.PI / 2); return g; }; // its axis (y) -> +x, the front at +x
      for (const s of [-1, 1]) {
        const P = [nac.x, nac.y, s * nac.z];
        const g1 = lathe(prof, 28), g2 = lathe(prof2, 28), g3 = lathe(inner, 28);
        B.geo('lip', g1, P, {}); B.geo('nacelle', g2, P, {}); B.geo('intake', g3, P, {}); g1.dispose(); g2.dispose(); g3.dispose();
        // the exhaust: a dark inner sleeve and the plug cone
        const ex = new T.CylinderGeometry(0.5, 0.5, 0.5, 24, 1, true); ex.rotateZ(Math.PI / 2); B.geo('exhaust', ex, [nac.x - 4.0, nac.y, s * nac.z], {}); ex.dispose();
        const pl = new T.ConeGeometry(0.26, 0.85, 20); pl.rotateZ(Math.PI / 2); B.geo('nacelle', pl, [nac.x - 4.55, nac.y, s * nac.z], {}); pl.dispose();
        // the pylon (a short stub wing)
        const py = this.wingGeo(T, [{ le: [-6.95, nac.y - 0.04, 0.7], c: 2.9, t: 0.14, n: [0, 1, 0] }, { le: [-6.75, nac.y - 0.02, nac.z - 0.45], c: 2.75, t: 0.14, n: [0, 1, 0] }], 8, 0, s < 0);
        B.geo('graph', py, [0, 0, 0], {}); py.dispose();
      }
      jet.nac = nac;
      // the fans (a disc of blades) and spinners with the white spiral: one mesh each so they can turn
      const fanTex = K.ctex(512, 512, (c, im, w, h) => {
        c.fillStyle = '#0b0c0e'; c.fillRect(0, 0, w, h); c.translate(w / 2, h / 2);
        for (let i = 0; i < 22; i++) { c.save(); c.rotate(i / 22 * Math.PI * 2); const g = c.createLinearGradient(0, 0, w * 0.5, 0); g.addColorStop(0, '#5d6168'); g.addColorStop(1, '#9aa0a8');
          c.fillStyle = g; c.beginPath(); c.moveTo(w * 0.08, -6); c.bezierCurveTo(w * 0.2, -22, w * 0.38, -26, w * 0.5, -14); c.lineTo(w * 0.5, 4); c.bezierCurveTo(w * 0.38, -4, w * 0.2, 2, w * 0.08, 6); c.fill(); c.restore(); }
      }, { clamp: true });
      fanTex.repeat.set(1, 1);
      const spinTex = K.ctex(256, 128, (c, im, w, h) => { c.fillStyle = '#16171a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f2f2f2'; c.lineWidth = 14; c.beginPath(); c.moveTo(0, h); c.bezierCurveTo(w * 0.3, h * 0.6, w * 0.5, h * 0.3, w, 0); c.stroke(); }, { clamp: false });
      spinTex.repeat.set(1, 1);
      const fanM = K.std({ color: '#ffffff', map: fanTex, rough: 0.4, metal: 0.8, vc: false }), spinM = K.std({ color: '#ffffff', map: spinTex, rough: 0.3, metal: 0.4, vc: false, cc: 1 });
      jet.fans = [];
      for (const s of [-1, 1]) {
        const fg = new T.CircleGeometry(0.575, 40); fg.rotateY(Math.PI / 2);
        const fan = new T.Mesh(fg, fanM); fan.position.set(nac.x - 0.5, nac.y, s * nac.z); fan.userData.vlOwn = true; body.add(fan);
        const sg = new T.ConeGeometry(0.17, 0.36, 24, 1, true); sg.rotateZ(-Math.PI / 2);
        const sp = new T.Mesh(sg, spinM); sp.position.set(nac.x - 0.32, nac.y, s * nac.z); sp.userData.vlOwn = true; body.add(sp);
        jet.fans.push(fan, sp);
      }
      jet.mats.fan = fanM; jet.mats.spin = spinM;
      /* -- the belly fairing, antennas, probes, the beacon housings, the tail cone -- */
      { const g = new T.SphereGeometry(1, 28, 14); g.scale(5.4, 0.55, 1.48); B.geo('belly', g, [-0.6, J.yC - J.R + 0.32, 0], {}); g.dispose(); }
      for (const [x, y, h, w] of [[3.0, J.yC + J.R, 0.22, 0.32], [-2.4, J.yC + J.R - 0.01, 0.18, 0.26], [6.5, J.yC - J.R, -0.16, 0.24]]) B.box('graph', x - w / 2, h > 0 ? y : y + h, -0.015, x + w / 2, h > 0 ? y + h : y, 0.015, {});
      for (const s of [-1, 1]) B.cyl('metal', 13.6, J.yC - 0.25, s * 0.86, 0.012, 0.16, 6, { ry: 0 });
      /* -- the landing gear (nose: two small wheels; mains: twin wheels each), each leg its own group to retract -- */
      const tireM = K.std({ color: '#151515', rough: 0.85, vc: false }), hubM = K.std({ color: '#c4c8cc', rough: 0.25, metal: 1, vc: false }), strutM = K.std({ color: '#d8dade', rough: 0.22, metal: 0.95, vc: false }), wellM = K.std({ color: '#3a3c40', rough: 0.7, vc: false });
      jet.gearG = [];
      const leg = (x, z, top, r, w, twin, gap) => {
        const g = new T.Group(); g.position.set(x, top, z); body.add(g);
        const len = top - r; const st = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, len, 12), strutM); st.position.y = -len / 2; st.userData.vlOwn = true; st.castShadow = !lo; g.add(st);
        const ch = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, len * 0.45, 12), strutM); ch.position.y = -len * 0.25; ch.userData.vlOwn = true; g.add(ch);
        const tl = new T.Mesh(new T.BoxGeometry(0.05, len * 0.4, 0.14), wellM); tl.position.set(-0.12, -len * 0.62, 0); tl.rotation.z = 0.25; tl.userData.vlOwn = true; g.add(tl);
        const ax = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, gap * 2 + w, 10), strutM); ax.rotation.x = Math.PI / 2; ax.position.y = -len; ax.userData.vlOwn = true; g.add(ax);
        const wheels = [];
        for (const s of twin ? [-1, 1] : [0]) {
          const wg = new T.Group(); wg.position.set(0, -len, s * gap); g.add(wg);
          const tg = new T.CylinderGeometry(r, r, w, 28); tg.rotateX(Math.PI / 2); const tm = new T.Mesh(tg, tireM); tm.userData.vlOwn = true; tm.castShadow = !lo; wg.add(tm);
          const hg = new T.CylinderGeometry(r * 0.58, r * 0.58, w + 0.02, 18); hg.rotateX(Math.PI / 2); const hm = new T.Mesh(hg, hubM); hm.userData.vlOwn = true; wg.add(hm);
          wheels.push(wg);
        }
        g.userData.wheels = wheels; jet.gearG.push(g); return g;
      };
      const nTop = this.fusAt(J.noseGear).cy - this.fusAt(J.noseGear).ry + 0.05;
      leg(J.noseGear, 0, nTop, 0.33, 0.2, true, 0.17).userData.kind = 'nose';
      for (const s of [-1, 1]) leg(J.main, s * J.track, wy - 0.05, 0.5, 0.26, true, 0.2).userData.kind = s;
      // the nose-gear taxi / landing lamps (lit discs; the light itself is a spot light in lightRig)
      const lampM = K.basic({ color: '#fff6e6' }); lampM.color.multiplyScalar(0.2); jet.mats.lamp = lampM;
      const lg = jet.gearG[0]; for (const s of [-1, 1]) { const m = new T.Mesh(new T.CircleGeometry(0.06, 16), lampM); m.rotation.y = Math.PI / 2; m.position.set(0.12, -0.32, s * 0.09); m.userData.vlOwn = true; lg.add(m); }
      jet.mats.tire = tireM; jet.mats.hub = hubM; jet.mats.strut = strutM; jet.mats.well = wellM;
      // finish the merged parts
      const mats = {
        lip: K.std({ color: '#d7dbe0', rough: 0.16, metal: 1, envI: 1.3, side: 2 }), nacelle: K.std({ phys: true, color: '#26282d', rough: 0.32, metal: 0.2, cc: 1, ccr: 0.06, envI: 1.1, side: 2 }),
        intake: K.std({ color: '#2a2c30', rough: 0.5, metal: 0.6, side: 2 }), exhaust: K.std({ color: '#0e0e10', rough: 0.7, metal: 0.4, side: 2 }),
        graph: K.std({ phys: true, color: '#25272c', rough: 0.34, metal: 0.15, cc: 1, ccr: 0.08 }), belly: K.std({ phys: true, color: '#25272c', rough: 0.4, metal: 0.1, cc: 0.8, ccr: 0.12 }),
        metal: K.std({ color: '#c7c9cc', rough: 0.3, metal: 1 }),
      };
      B.finish(body, mats); jet.mats.parts = mats;
      /* -- the lamps: beacons (red, top and bottom), nav lights (red left, green right, white tail), strobes (white),
            the logo light on the fin, the wing-root landing lights -- all one Points cloud that flashes in its shader -- */
      const lp = [], lc = [], lk = [];
      const lamp = (p, col, I, kind, ph, size) => { lp.push(p[0], p[1], p[2]); const c = K.lin(col); lc.push(c.r, c.g, c.b, I); lk.push(kind, ph || 0, size || 0.35); };
      lamp([1.4, J.yC + J.R + 0.1, 0], '#ff2a1a', 6, 1, 0, 0.5); lamp([0.6, J.yC - J.R - 0.25, 0], '#ff2a1a', 6, 1, 0.5, 0.5);
      lamp([jet.tipL[0], jet.tipL[1], jet.tipL[2] - 0.05], '#ff2418', 3.5, 0, 0, 0.32); lamp([jet.tipR[0], jet.tipR[1], jet.tipR[2] + 0.05], '#22ff6a', 3.5, 0, 0, 0.32);
      lamp([J.tail + 0.05, this.fusAt(J.tail + 0.05).cy, 0], '#ffffff', 2.5, 0, 0, 0.25);
      lamp([jet.tipL[0] - 0.5, jet.tipL[1] + 0.05, jet.tipL[2]], '#f4f6ff', 14, 2, 0, 0.6); lamp([jet.tipR[0] - 0.5, jet.tipR[1] + 0.05, jet.tipR[2]], '#f4f6ff', 14, 2, 0.08, 0.6);
      lamp([J.tail + 0.1, this.fusAt(J.tail + 0.1).cy + 0.05, 0], '#f4f6ff', 10, 2, 0.16, 0.5);
      for (const s of [-1, 1]) lamp([2.7, wy + 0.12, s * 1.7], '#fff4e0', 9, 3, 0, 0.5);       // wing-root landing lights
      for (const s of [-1, 1]) lamp([J.noseGear + 0.14, 0.75, s * 0.09], '#fff4e0', 8, 4, 0, 0.32); // taxi lights on the nose leg
      const lg2 = new T.BufferGeometry(); lg2.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lg2.setAttribute('aC', new T.Float32BufferAttribute(lc, 4)); lg2.setAttribute('aK', new T.Float32BufferAttribute(lk, 3));
      const lampMat = K.shm({ uniforms: { uT: this.uT, uOn: { value: new T.Vector4(1, 0, 1, 0) }, uLand: { value: 0 }, uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
        vertexShader: `attribute vec4 aC; attribute vec3 aK; uniform float uT; uniform vec4 uOn; uniform float uLand; uniform float uPx; varying vec4 vC; varying float vStar;
          void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float k = aK.x, I = aC.a;
            if (k < 0.5) I *= uOn.z;
            else if (k < 1.5) { float p = fract(uT * 0.9 + aK.y); I *= uOn.x * (smoothstep(0.0, 0.04, p) * (1.0 - smoothstep(0.08, 0.2, p))); }
            else if (k < 2.5) { float p = fract(uT * 0.78 + aK.y); I *= uOn.y * (step(p, 0.035) + step(0.11, p) * step(p, 0.145)); }
            else if (k < 3.5) I *= uLand; else I *= uOn.w;
            vC = vec4(aC.rgb, I); vStar = k > 1.5 && k < 2.5 ? 1.0 : 0.0;
            float d = max(0.1, -mv.z); gl_PointSize = clamp(aK.z * projectionMatrix[1][1] * uPx * 300.0 / d * (0.6 + 0.4 * min(I, 4.0)), 2.0 * uPx, 140.0 * uPx) * step(0.001, I);
            gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying vec4 vC; varying float vStar;
          void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float r = length(p); if (r > 1.0) discard;
            float core = exp(-r * r * 40.0), halo = exp(-r * 5.0) * 0.35, star = vStar * (exp(-abs(p.y) * 60.0) + exp(-abs(p.x) * 60.0)) * (1.0 - r) * 0.6;
            vec3 c = vC.rgb * vC.a * (core * 1.6 + halo + star) + vec3(1.0) * core * min(vC.a, 3.0) * 0.4;
            gl_FragColor = vec4(c, 1.0); }` });
      const lamps = new T.Points(lg2, lampMat); lamps.frustumCulled = false; lamps.renderOrder = 6; lamps.userData.vlOwn = true; body.add(lamps); jet.lamps = lamps;
      // everything on the jet is reflected by the wet apron
      root.traverse(o => { if (o.isMesh || o.isPoints) o.layers.enable(LAYER); });
      // the door frame: a short lining inside the opening so the skin has thickness
      { const fb = K.builder(), a0 = door.j0 / DJ * Math.PI * 2, a1 = door.j1 / DJ * Math.PI * 2, n = 10, inset = 0.11;
        const edge = (x, a) => { const p = this.skin(x, a), f = this.fusAt(x); const k = 1 - inset / Math.max(0.5, Math.hypot(p[1] - f.cy, p[2])); return [p, [x, f.cy + (p[1] - f.cy) * k, p[2] * k]]; };
        for (let i = 0; i < n; i++) { const aa = lerp(a0, a1, i / n), ab = lerp(a0, a1, (i + 1) / n); for (const x of J.door) { const [o1, i1] = edge(x, aa), [o2, i2] = edge(x, ab); fb.quad('frame', x === J.door[0] ? [o1, o2, i2, i1] : [o2, o1, i1, i2]); } }
        for (const a of [a0, a1]) { const [o1, i1] = edge(J.door[0], a), [o2, i2] = edge(J.door[1], a); fb.quad('frame', a === a0 ? [o1, i1, i2, o2] : [o2, i2, i1, o1]); }
        const frameM = K.std({ color: '#d7d3cb', rough: 0.5, metal: 0.2, side: 2 }); fb.finish(body, { frame: frameM }); jet.mats.frame = frameM; }
      jet.hinge = hinge;
      return jet;
    },

    /* ---------------------------------------------------------------- the cabin (jet-local, inside the fuselage)
       Entry + galley forward (marble floor, walnut cabinets, the champagne on ice), a club four, a facing pair with a table
       and a divan opposite, two aft seats, the credenza with the flight map at the aft bulkhead. Cream leather, walnut,
       wool carpet, a soft headliner with warm cove light; the window reveals open to the outside. */
    // a rounded box (upholstery): w h d, corner radius r, normals from the rounding (no creases)
    rbox(T, w, h, d, r, seg) {
      seg = seg || 3; const g = new T.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2), P = g.attributes.position, N = g.attributes.normal;
      const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, v = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3();
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i); c.set(clamp(v.x, -hx, hx), clamp(v.y, -hy, hy), clamp(v.z, -hz, hz)); n.subVectors(v, c);
        if (n.lengthSq() > 1e-10) { n.normalize(); v.copy(c).addScaledVector(n, r); P.setXYZ(i, v.x, v.y, v.z); N.setXYZ(i, n.x, n.y, n.z); }
      }
      return g;
    },
    // a transform for builder.geo: yaw h, then a local tilt rx (in that order), at x y z
    xf(T, x, y, z, h, rx, sx, sy, sz) { const m = new T.Matrix4().makeRotationY(h || 0); if (rx) m.multiply(new T.Matrix4().makeRotationX(rx)); if (sx) m.multiply(new T.Matrix4().makeScale(sx, sy || sx, sz || sx)); m.setPosition(x, y, z); return m; },
    buildCabin(T) {
      const J = this.C.J, F = J.F, jet = this.jet, q = this.q, hi = q === 'high', lo = q === 'low';
      const cab = new T.Group(); cab.name = 'ai3-cabin'; jet.body.add(cab); jet.cab = cab;
      const B = K.builder(), X0 = J.cab[0], X1 = J.cab[1];
      // the shell profile (starboard; z, y above the floor), split around the window band F+0.82 .. F+1.28
      const lowP = [[1.02, 0], [1.06, 0.3], [1.12, 0.56], [1.17, 0.66], [1.19, 0.82]];
      const upP = [[1.17, 1.28], [1.12, 1.42], [1.04, 1.56], [0.92, 1.68], [0.78, 1.76], [0.55, 1.83], [0.28, 1.87], [0, 1.88]];
      const wallZ = y => y <= 0.82 ? 1.19 : y >= 1.28 ? 1.17 : lerp(1.19, 1.17, (y - 0.82) / 0.46);
      const strip = (key, prof, x0, x1, port) => {
        for (let i = 0; i < prof.length - 1; i++) {
          const [za, ya] = prof[i], [zb, yb] = prof[i + 1], s = port ? -1 : 1;
          const p0 = [x0, F + ya, s * za], p1 = [x1, F + ya, s * za], p2 = [x1, F + yb, s * zb], p3 = [x0, F + yb, s * zb];
          B.quad(key, port ? [p0, p1, p2, p3] : [p0, p3, p2, p1]);
        }
      };
      const DX = J.door;
      for (const port of [false, true]) {
        // the lower wall and the upper wall + ceiling (the port side leaves the door open up to F + 1.76)
        const segs = port ? [[X0, DX[0]], [DX[1], X1]] : [[X0, X1]];
        for (const [a, b] of segs) { strip('wall', lowP, a, b, port); strip('ceil', upP.slice(0, 5), a, b, port); }
        strip('ceil', upP.slice(4), X0, X1, port);
        // the window band: pillars between the window openings (0.34 wide)
        const s = port ? -1 : 1, wins = J.wins.slice().sort((a, b) => a - b), edges = [];
        let x = X0; for (const w of wins) { edges.push([x, w - 0.17]); x = w + 0.17; } edges.push([x, X1]);
        for (const [a, b] of edges) { if (b - a < 0.01) continue; if (port && a < DX[1] && b > DX[0]) { if (a < DX[0]) strip('wall', [[1.19, 0.82], [1.17, 1.28]], a, DX[0], port); if (b > DX[1]) strip('wall', [[1.19, 0.82], [1.17, 1.28]], DX[1], b, port); continue; }
          strip('wall', [[1.19, 0.82], [1.17, 1.28]], a, b, port); }
        // window reveals (a short tunnel from the lining to the skin), the frame and the glass; two shades half down
        wins.forEach((w, i) => {
          if (port && w > DX[0] - 0.2 && w < DX[1] + 0.2) return;
          const y0 = F + 0.82, y1 = F + 1.28, xa = w - 0.17, xb = w + 0.17, zi = s * 1.18, zo = s * 1.33;
          const Q = (pts) => B.quad('reveal', port ? pts : [pts[0], pts[3], pts[2], pts[1]]);
          Q([[xa, y0, zi], [xb, y0, zi], [xb, y0, zo], [xa, y0, zo]]); Q([[xb, y1, zi], [xa, y1, zi], [xa, y1, zo], [xb, y1, zo]]);
          Q([[xa, y1, zi], [xa, y0, zi], [xa, y0, zo], [xa, y1, zo]]); Q([[xb, y0, zi], [xb, y1, zi], [xb, y1, zo], [xb, y0, zo]]);
          // the bezel (four slim pieces) and the shade
          B.box('bezel', xa - 0.04, y0 - 0.045, s > 0 ? 1.15 : -1.2, xb + 0.04, y0, s > 0 ? 1.2 : -1.15); B.box('bezel', xa - 0.04, y1, s > 0 ? 1.13 : -1.18, xb + 0.04, y1 + 0.045, s > 0 ? 1.18 : -1.13);
          B.box('bezel', xa - 0.04, y0, s > 0 ? 1.15 : -1.2, xa, y1, s > 0 ? 1.19 : -1.15); B.box('bezel', xb, y0, s > 0 ? 1.15 : -1.2, xb + 0.04, y1, s > 0 ? 1.19 : -1.15);
          const sh = (i === 2 && !port) || (i === 5 && port) ? 0.55 : (i === 1 && !port) ? 0.3 : 0;
          if (sh) B.box('shade', xa, y1 - (y1 - y0) * sh, s > 0 ? 1.27 : -1.29, xb, y1, s > 0 ? 1.29 : -1.27);
          B.quad('pane', port ? [[xa, y0, s * 1.31], [xb, y0, s * 1.31], [xb, y1, s * 1.31], [xa, y1, s * 1.31]] : [[xa, y0, s * 1.31], [xa, y1, s * 1.31], [xb, y1, s * 1.31], [xb, y0, s * 1.31]]);
        });
      }
      // the door jambs: close the gap between the lining and the skin around the opening, and a sill plate
      { const prof = lowP.concat([[1.19, 0.82], [1.17, 1.28]], upP.slice(0, 5)), zs = y => { for (let i = 0; i < prof.length - 1; i++) if (y <= prof[i + 1][1]) return lerp(prof[i][0], prof[i + 1][0], (y - prof[i][1]) / Math.max(1e-4, prof[i + 1][1] - prof[i][1])); return 0.78; };
        const zk = (x, y) => { const f = this.fusAt(x), u = (y - f.cy) / f.ry; return f.rz * Math.sqrt(Math.max(0, 1 - u * u)); };
        for (const x of DX) for (let y = 0; y < 1.76 - 1e-6; y += 0.22) { const y2 = Math.min(1.76, y + 0.22); const P = [[x, F + y, -zs(y)], [x, F + y, -zk(x, F + y)], [x, F + y2, -zk(x, F + y2)], [x, F + y2, -zs(y2)]]; B.quad('reveal', x === DX[0] ? P : [P[0], P[3], P[2], P[1]]); }
        B.quad('reveal', [[DX[0], F + 1.76, -0.78], [DX[1], F + 1.76, -0.78], [DX[1], F + 1.76, -zk(DX[1], F + 1.76)], [DX[0], F + 1.76, -zk(DX[0], F + 1.76)]]);
        B.box('chrome', DX[0], F - 0.06, -1.2, DX[1], F + 0.004, -1.0); }
      // floor: carpet aft, marble at the entry; bulkheads fore and aft with their doors
      B.box('carpet', X0, F - 0.06, -1.03, 8.85, F, 1.03); B.box('stone', 8.85, F - 0.06, -1.03, X1, F, 1.03);
      B.box('walnut', 8.85, F, -1.03, 8.88, F + 0.012, 1.03);
      const bulk = (x, dir) => { // a wall across the cabin at x, with a door in it (z -0.36 .. 0.36 fore, -0.9 .. -0.3 aft)
        const t = 0.06 * dir, d0 = dir > 0 ? -0.36 : -0.92, d1 = dir > 0 ? 0.36 : -0.3;
        B.box('wall', Math.min(x, x + t), F, -1.2, Math.max(x, x + t), F + 1.9, d0); B.box('wall', Math.min(x, x + t), F, d1, Math.max(x, x + t), F + 1.9, 1.2);
        B.box('wall', Math.min(x, x + t), F + 1.82, d0, Math.max(x, x + t), F + 1.9, d1);
        B.box('walnut', Math.min(x, x + t) - (dir > 0 ? 0 : 0.01), F, d0, Math.max(x, x + t) + (dir > 0 ? 0.01 : 0), F + 1.82, d1); // the (closed) door, gloss walnut
        B.box('gold', x - dir * 0.03, F + 0.98, d1 - 0.12, x - dir * 0.012, F + 1.0, d1 - 0.04);
      };
      bulk(X1, 1); bulk(X0, -1);
      // side ledges (walnut tops on a cream base), not where the divan / galley / door are
      const ledge = (x0, x1, s) => { B.box('wall', x0, F, s > 0 ? 0.98 : -1.17, x1, F + 0.55, s > 0 ? 1.17 : -0.98); B.box('walnut', x0, F + 0.55, s > 0 ? 0.96 : -1.18, x1, F + 0.6, s > 0 ? 1.18 : -0.96); B.box('gold', x0, F + 0.6, s > 0 ? 0.955 : -0.97, x1, F + 0.607, s > 0 ? 0.97 : -0.955); };
      ledge(X0 + 0.05, 1.2, 1); ledge(4.0, 8.7, 1); ledge(X0 + 0.05, 9.2, -1);
      // the galley (starboard, forward): walnut base, stone top, upper cabinets, an LED strip, the champagne on ice
      B.box('walnut', 8.75, F, 0.5, 10.35, F + 0.92, 1.12); B.box('stone', 8.73, F + 0.92, 0.47, 10.37, F + 0.965, 1.14); B.box('stone', 8.75, F + 0.965, 1.04, 10.35, F + 1.32, 1.1);
      B.box('walnut', 8.75, F + 1.32, 0.66, 10.35, F + 1.76, 1.1); B.box('led', 8.78, F + 1.312, 0.7, 10.32, F + 1.322, 0.74);
      for (let x = 8.95; x < 10.3; x += 0.4) B.box('gold', x, F + 0.6, 0.493, x + 0.16, F + 0.615, 0.5);
      // the champagne: an ice bucket, the bottle, glasses on a tray
      const lat = (pts, seg) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg || 18);
      { const bk = lat([[0, 0], [0.09, 0], [0.11, 0.22], [0.115, 0.23], [0.105, 0.23], [0.0, 0.2]], 22); B.geo('chrome', bk, [9.35, F + 0.965, 0.8], {}); bk.dispose();
        const bt = lat([[0, 0], [0.042, 0], [0.043, 0.2], [0.03, 0.27], [0.016, 0.32], [0.016, 0.36], [0, 0.37]], 16); B.geo('bottle', bt, this.xf(T, 9.35, F + 0.99, 0.8, 0, 0.18), {}); bt.dispose();
        const fo = lat([[0.0175, 0.27], [0.0175, 0.375], [0, 0.38]], 12); B.geo('gold', fo, this.xf(T, 9.35, F + 0.99, 0.8, 0, 0.18), {}); fo.dispose();
        for (let i = 0; i < 6; i++) { const ic = new T.BoxGeometry(0.04, 0.03, 0.035); B.geo('ice', ic, [9.35 + Math.cos(i) * 0.06, F + 1.17, 0.8 + Math.sin(i * 1.7) * 0.06, i, i * 0.7], {}); ic.dispose(); } }
      const flute = (x, y, z) => { const g1 = lat([[0, 0], [0.032, 0], [0.032, 0.004], [0.004, 0.012], [0.003, 0.1], [0.022, 0.12], [0.026, 0.2], [0.028, 0.24]], 16); B.geo('crystal', g1, [x, y, z], {}); g1.dispose();
        const g2 = lat([[0, 0.112], [0.02, 0.122], [0.024, 0.19], [0, 0.19]], 14); B.geo('wine', g2, [x, y, z], {}); g2.dispose(); };
      for (let i = 0; i < 4; i++) flute(9.75 + (i % 2) * 0.12, F + 0.965, 0.66 + Math.floor(i / 2) * 0.12);
      /* -- the seats: cream leather, walnut + chrome plinths -- */
      const seat = (x, z, h, k) => {
        const P = (px, py, pz) => [x + px * Math.cos(h) + pz * Math.sin(h), py, z - px * Math.sin(h) + pz * Math.cos(h)];
        const part = (key, g, px, py, pz, rx) => { const p = P(px, py, pz); B.geo(key, g, this.xf(T, p[0], p[1], p[2], h, rx || 0), {}); g.dispose(); };
        part('chrome', new T.CylinderGeometry(0.2, 0.24, 0.05, 20), 0, F + 0.025, 0.0);
        part('chrome', new T.CylinderGeometry(0.06, 0.06, 0.22, 12), 0, F + 0.16, 0.0);
        part('walnut', this.rbox(T, 0.56, 0.06, 0.56, 0.02, 1), 0, F + 0.27, 0.0);
        part('leather', this.rbox(T, 0.62, 0.17, 0.6, 0.07), 0, F + 0.375, 0.03);
        part('leather', this.rbox(T, 0.62, 0.8, 0.2, 0.08), 0, F + 0.82, -0.3, -0.16);
        part('leather', this.rbox(T, 0.5, 0.24, 0.11, 0.05), 0, F + 1.2, -0.39, -0.16);
        for (const sx of [-1, 1]) { part('leather', this.rbox(T, 0.13, 0.22, 0.64, 0.055), sx * 0.34, F + 0.52, -0.02); part('walnut', this.rbox(T, 0.11, 0.025, 0.4, 0.01, 1), sx * 0.34, F + 0.64, 0.05); }
        // the stitching seam on the cushion (a thin darker line)
        part('seam', new T.BoxGeometry(0.6, 0.006, 0.006), 0, F + 0.462, 0.25);
      };
      const C = this.C;
      for (const s of C.SEATS) seat(s[0], s[1], s[2]);
      seat(3.98, 0.6, -Math.PI / 2); // (an empty one beside the divan's end is not there: the divan takes the right side)
      seat(0.35, -0.6, Math.PI / 2); seat(0.35, 0.6, Math.PI / 2);
      // tables between the club pairs and the facing pair (walnut, chrome pedestal), with flutes
      const table = (x, z, w, d) => { B.box('walnut', x - w / 2, F + 0.68, z - d / 2, x + w / 2, F + 0.72, z + d / 2); B.box('gold', x - w / 2, F + 0.672, z - d / 2 - 0.004, x + w / 2, F + 0.68, z - d / 2 + 0.004);
        B.cyl('chrome', x, F, z, 0.05, 0.68, 12); B.cyl('chrome', x, F, z, 0.16, 0.02, 20); };
      table(6.45, -0.68, 0.62, 0.5); table(6.45, 0.68, 0.62, 0.5); table(3.1, -0.68, 0.62, 0.5);
      flute(6.38, F + 0.72, -0.78); flute(6.56, F + 0.72, -0.6); flute(6.4, F + 0.72, 0.62); flute(6.55, F + 0.72, 0.8); flute(3.05, F + 0.72, -0.75); flute(3.2, F + 0.72, -0.58);
      // the divan (starboard, mid cabin) facing the aisle
      { const x0 = 1.3, x1 = 3.65, z = 0.9;
        B.geo('leather', this.rbox(T, x1 - x0, 0.2, 0.55, 0.07), [(x0 + x1) / 2, F + 0.33, z - 0.05], {}); B.geo('leather', this.rbox(T, x1 - x0, 0.62, 0.2, 0.08), this.xf(T, (x0 + x1) / 2, F + 0.72, z + 0.2, 0, 0), {});
        B.box('walnut', x0, F, z - 0.3, x1, F + 0.23, z + 0.25); for (const x of [x0 + 0.78, x0 + 1.56]) B.box('seam', x - 0.003, F + 0.43, z - 0.32, x + 0.003, F + 0.436, z + 0.2);
        for (const px of [x0 - 0.07, x1 + 0.07]) B.geo('leather', this.rbox(T, 0.14, 0.36, 0.6, 0.06), [px, F + 0.45, z - 0.02], {});
        B.geo('cushion', this.rbox(T, 0.42, 0.34, 0.12, 0.05), this.xf(T, x0 + 0.35, F + 0.6, z + 0.05, 0.2, -0.3), {}); B.geo('cushion', this.rbox(T, 0.42, 0.34, 0.12, 0.05), this.xf(T, x1 - 0.35, F + 0.6, z + 0.05, -0.2, -0.3), {}); }
      // the aft credenza with the flight-map screen
      B.box('walnut', X0 + 0.0, F, -0.25, X0 + 0.42, F + 0.78, 1.1); B.box('stone', X0, F + 0.78, -0.27, X0 + 0.44, F + 0.81, 1.12);
      B.box('screenFrame', X0 + 0.065, F + 1.0, 0.05, X0 + 0.09, F + 1.52, 0.95);
      const mapTex = K.ctex(1024, 576, (c, im, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#05122a'); g.addColorStop(1, '#0a2448'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        // a stylised continent outline and the route
        c.fillStyle = '#16365e'; c.beginPath(); c.moveTo(w * 0.05, h * 0.25); c.bezierCurveTo(w * 0.3, h * 0.12, w * 0.6, h * 0.16, w * 0.92, h * 0.3); c.lineTo(w * 0.86, h * 0.55); c.bezierCurveTo(w * 0.8, h * 0.62, w * 0.82, h * 0.85, w * 0.78, h * 0.86);
        c.bezierCurveTo(w * 0.74, h * 0.8, w * 0.7, h * 0.66, w * 0.56, h * 0.7); c.bezierCurveTo(w * 0.4, h * 0.74, w * 0.25, h * 0.62, w * 0.12, h * 0.56); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(120,180,255,0.15)'; c.lineWidth = 1; for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo(i * w / 10, 0); c.lineTo(i * w / 10, h); c.stroke(); c.beginPath(); c.moveTo(0, i * h / 10); c.lineTo(w, i * h / 10); c.stroke(); }
        const A = [w * 0.8, h * 0.8], Bp = [w * 0.15, h * 0.5]; c.setLineDash([12, 10]); c.strokeStyle = '#ffd27a'; c.lineWidth = 4; c.beginPath(); c.moveTo(A[0], A[1]); c.quadraticCurveTo(w * 0.48, h * 0.32, Bp[0], Bp[1]); c.stroke(); c.setLineDash([]);
        c.fillStyle = '#ffd27a'; for (const p of [A, Bp]) { c.beginPath(); c.arc(p[0], p[1], 9, 0, 7); c.fill(); }
        c.font = '700 30px Arial, sans-serif'; c.fillStyle = '#ffffff'; c.fillText('KEY ISLAND', A[0] - 150, A[1] + 50); c.fillText('LOS ANGELES', Bp[0] - 40, Bp[1] + 50);
        c.font = '600 24px Arial, sans-serif'; c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillText('4X-GEF  ·  4,412 km  ·  5h 02m  ·  FL410', w * 0.06, h * 0.08);
        // the jet icon at the start of the route
        c.save(); c.translate(A[0] - 18, A[1] - 12); c.rotate(-2.4); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, -16); c.lineTo(4, 0); c.lineTo(16, 6); c.lineTo(4, 5); c.lineTo(3, 13); c.lineTo(7, 16); c.lineTo(-7, 16); c.lineTo(-3, 13); c.lineTo(-4, 5); c.lineTo(-16, 6); c.lineTo(-4, 0); c.closePath(); c.fill(); c.restore();
      }, { clamp: true });
      mapTex.repeat.set(1, 1);
      { const g = new T.PlaneGeometry(0.86, 0.48); g.rotateY(Math.PI / 2); const m = new T.Mesh(g, K.basic({ map: mapTex, color: '#ffffff' })); m.material.color.multiplyScalar(1.4); m.position.set(X0 + 0.095, F + 1.26, 0.5); m.userData.vlOwn = true; cab.add(m); }
      // the cove light strips along the ceiling and the downlights
      for (const s of [-1, 1]) B.box('cove', X0 + 0.1, F + 1.745, s > 0 ? 0.74 : -0.78, X1 - 0.1, F + 1.755, s > 0 ? 0.78 : -0.74);
      for (let x = X0 + 0.8; x < X1 - 0.3; x += 1.45) for (const s of [-1, 1]) { const g = new T.CircleGeometry(0.035, 14); g.rotateX(Math.PI / 2); B.geo('down', g, [x, F + 1.84, s * 0.42], {}); g.dispose(); }
      const mats = {
        wall: K.std({ color: '#e6dccb', map: 'leather', tile: 0.7, nrm: 'leather', ns: 0.35, rough: 0.62 }), ceil: K.std({ color: '#efebe3', rough: 0.85, side: 2 }),
        carpet: K.std({ color: '#b9aa90', map: 'sand', tile: 0.5, nrm: 'sand', ns: 0.25, rough: 0.97 }), stone: K.std({ phys: true, color: '#f2efe9', map: 'marble', tile: 1.2, rough: 0.2, cc: 1, ccr: 0.06 }),
        walnut: K.std({ phys: true, color: '#ffffff', map: 'walnut', tile: 0.9, nrm: 'walnut', ns: 0.25, rough: 0.32, cc: 1, ccr: 0.05 }),
        leather: K.std({ phys: true, color: '#ecdfc7', map: 'leather', tile: 0.35, nrm: 'leather', ns: 0.7, rough: 0.5, sheen: '#ffffff' }),
        cushion: K.std({ color: '#8a6a48', map: 'leather', tile: 0.3, nrm: 'leather', ns: 0.6, rough: 0.55 }),
        seam: K.std({ color: '#a8977a', rough: 0.8 }), chrome: K.std({ color: '#e2e4e8', rough: 0.12, metal: 1 }), gold: K.std({ color: '#d4ae62', rough: 0.22, metal: 1 }),
        reveal: K.std({ color: '#e9e3d8', rough: 0.55, side: 2 }), bezel: K.std({ color: '#ddd5c6', rough: 0.4 }), shade: K.std({ color: '#d8cfbd', rough: 0.7, side: 2 }),
        pane: K.glass({ tint: '#0b0f14', op: 0.08, envI: 0.9, side: 2 }), screenFrame: K.std({ color: '#111214', rough: 0.3, metal: 0.4 }),
        bottle: K.std({ phys: true, color: '#143a22', rough: 0.08, cc: 1, envI: 1.4 }), ice: K.std({ color: '#dfeeff', rough: 0.1, transparent: true, opacity: 0.7 }),
        crystal: K.glass({ tint: '#1a1e22', op: 0.1, envI: 2.2 }), wine: K.std({ color: '#f0c96a', rough: 0.1, transparent: true, opacity: 0.7, emissive: '#3a2a08', emI: 0.4 }),
        led: K.basic({ color: '#ffe6c2' }), cove: K.basic({ color: '#ffd9a8' }), down: K.basic({ color: '#fff1dc' }),
      };
      mats.led.color.multiplyScalar(3); mats.cove.color.multiplyScalar(2.6); mats.down.color.multiplyScalar(5);
      B.finish(cab, mats); jet.mats.cab = mats;
      // the ceiling wash next to the coves (the indirect light) and soft contact shadows under the seats
      const wash = K.decals(cab, 'light');
      for (const s of [-1, 1]) for (let x = X0 + 0.6; x < X1 - 0.4; x += 0.9) wash.add(x, F + 1.84, s * 0.5, 1.2, 0.7, 0.22, 0, '#ffcf96');
      wash.finish();
      const sh = K.decals(cab, 'shadow');
      for (const s of this.C.SEATS.concat([[3.98, 0.6], [0.35, -0.6], [0.35, 0.6]])) sh.add(s[0], F + 0.004, s[1], 0.95, 0.95, 0.55, 0);
      sh.add(2.5, F + 0.004, 0.85, 2.8, 0.9, 0.5, 0); sh.finish();
      // the cabin keeps to itself (no casting into the outside), the outside never sees the back of it
      cab.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = !lo; } });
      /* -- the walkers' world inside: walls, seats, tables, the galley (jet-local) -- */
      const Wc = this.Wc;
      Wc.boxes.push([X0 - 1, -3, X1 + 1, -J.hw], [X0 - 1, J.hw, X1 + 1, 3], [X0 - 3, -3, X0 + 0.05, 3], [X1 - 0.02, -3, X1 + 3, 3]);
      Wc.boxes.push([8.75, 0.48, 10.4, 3]);                         // galley
      Wc.boxes.push([X0, -0.27, X0 + 0.45, 3]);                     // credenza
      Wc.boxes.push([1.2, 0.62, 3.75, 3]);                          // divan
      for (const s of C.SEATS.concat([[3.98, 0.6], [0.35, -0.6], [0.35, 0.6]])) Wc.boxes.push([s[0] - 0.3, s[1] - 0.31, s[0] + 0.3, s[1] + 0.31]);
      for (const [x, z] of [[6.45, -0.68], [6.45, 0.68], [3.1, -0.68]]) Wc.boxes.push([x - 0.31, z - 0.25, x + 0.31, z + 0.25]);
      for (const s of [-1, 1]) Wc.boxes.push([X0, s > 0 ? 0.96 : -3, 9.2, s > 0 ? 3 : -0.96]);
      // the camera stays inside the cabin
      this.camBoxesC = [[X0 - 9, -5, -9, X1 + 9, F - 0.02, 9], [X0 - 9, F + 1.8, -9, X1 + 9, 9, 9], [X0 - 9, -5, -9, X1 + 9, 9, -1.0], [X0 - 9, -5, 1.0, X1 + 9, 9, 9], [X0 - 9, -5, -9, X0 + 0.1, 9, 9], [X1 - 0.1, -5, -9, X1 + 9, 9, 9]];
    },

    /* ---------------------------------------------------------------- the night: sky, moon, the land, the city, the sea, clouds */
    moonDir(T) { const m = this.C.MOON, c = Math.cos(m.el); return new T.Vector3(Math.sin(m.az) * c, Math.sin(m.el), -Math.cos(m.az) * c); },
    coastX(z) { return 11000 + 600 * Math.sin(z * 0.0004) + 300 * Math.sin(z * 0.0013 + 1.0); },
    buildEnv(T) {
      const sc = this.scene, q = this.q, hi = q === 'high', lo = q === 'low';
      sc.fog = new T.FogExp2(K.lin('#0d1224').getHex(), 0.0011); sc.background = new T.Color(0, 0, 0);
      const pano = K.tex('m3/sky_night.jpg', { srgb: true }); pano.wrapT = T.ClampToEdgeWrapping; pano.repeat.set(1, 1); pano.minFilter = T.LinearFilter; pano.generateMipmaps = false;
      const md = this.moonDir(T); this.mDir = md;
      // the night sky (procedural: 02:00, after rain): deep navy, the city's sodium glow low in the east, broken cloud lit
      // from below near the horizon; gCl = cloud cover in that direction (the dome hides stars behind it), gAlt = above it
      const PANO = `uniform sampler2D tPano; uniform float uAz; uniform float uGain; float gCl = 0.0; float gAlt = 0.0;
        float ph2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float pn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(ph2(i), ph2(i + vec2(1, 0)), f.x), mix(ph2(i + vec2(0, 1)), ph2(i + vec2(1, 1)), f.x), f.y); }
        float pfbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * pn2(p); p = p * 2.03 + 3.1; a *= 0.5; } return s; }
        vec3 pano(vec3 d){
          float h = clamp(d.y, -0.3, 1.0), hp = max(h, 0.0);
          vec3 c = mix(vec3(0.018, 0.02, 0.031), vec3(0.0022, 0.0036, 0.0092), pow(hp, 0.42));
          float east = 0.3 + 0.7 * pow(max(0.0, d.x * 0.5 + 0.5), 2.2);
          c += vec3(0.07, 0.045, 0.028) * exp(-hp * 10.0) * east;
          vec2 cp = d.xz / max(0.1, d.y + 0.1) * 1.7;
          float cl = smoothstep(0.5, 0.8, pfbm(cp * 0.5 + 4.0)) * smoothstep(-0.02, 0.1, h) * (1.0 - gAlt);
          vec3 cc = vec3(0.007, 0.0075, 0.011) + vec3(0.055, 0.034, 0.021) * exp(-hp * 4.5) * east;
          gCl = cl * 0.9; c = mix(c, cc, gCl);
          return c * uGain; }`;
      const panoU = () => ({ tPano: { value: pano }, uAz: { value: 0.29 }, uGain: { value: 1.0 } });
      this._PANO = PANO; this._panoU = panoU;
      /* -- the sky dome (the photo, a finer star field, the moon with its halo) -- */
      const dome = new T.Mesh(new T.SphereGeometry(900, 48, 24), K.shm({ uniforms: Object.assign(panoU(), { uMoon: { value: md }, uT: this.uT, uAlt: { value: 0 } }), side: T.BackSide, depthWrite: false, fog: false,
        vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
        fragmentShader: PANO + `uniform vec3 uMoon; uniform float uT; uniform float uAlt; varying vec3 vDir;
          float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
          void main(){ vec3 d = normalize(vDir);
            // at altitude the horizon drops and the sky above darkens (thinner air)
            float dip = uAlt * 0.045; vec3 dd = normalize(vec3(d.x, d.y + dip, d.z)); gAlt = uAlt;
            vec3 c = pano(dd) * (0.85 + 0.15 * smoothstep(0.0, 0.5, dd.y)) * mix(1.0, 0.7, uAlt * smoothstep(0.1, 0.6, d.y));
            vec3 g = floor(d * 420.0); float s = h3(g); float tw = 0.75 + 0.25 * sin(uT * (1.5 + s * 4.0) + s * 40.0);
            vec3 f = fract(d * 420.0) - 0.5; float st = step(0.9962 - uAlt * 0.002, s) * smoothstep(0.42, 0.0, length(f)) * smoothstep(0.02 - dip, 0.3, d.y + dip) * tw * (1.0 - gCl);
            c += vec3(0.85, 0.9, 1.0) * st * (0.6 + 2.4 * h3(g + 3.1)) * (1.0 + uAlt * 0.8);
            float m = dot(d, uMoon); vec3 mx = normalize(cross(uMoon, vec3(0.0, 1.0, 0.0))), my = cross(mx, uMoon);
            vec2 mp = vec2(dot(d, mx), dot(d, my)) / 0.0115; float r = length(mp);
            float mar = 0.82 + 0.18 * sin(mp.x * 5.1 + 1.3) * sin(mp.y * 4.3 - 0.4) + 0.08 * sin(mp.x * 13.0 + mp.y * 9.0);
            c += vec3(1.0, 0.96, 0.88) * smoothstep(1.0, 0.94, r) * 9.0 * (1.0 - 0.75 * gCl) * mar * (0.85 + 0.15 * sqrt(max(0.0, 1.0 - r * r))) * step(0.0, m);
            c += vec3(0.62, 0.7, 0.95) * (pow(max(m, 0.0), 2600.0) * 0.9 + pow(max(m, 0.0), 160.0) * 0.14 + pow(max(m, 0.0), 12.0) * 0.045);
            gl_FragColor = vec4(c, 1.0); }` }));
      dome.renderOrder = -10; dome.frustumCulled = false; dome.userData.vlOwn = true; dome.onBeforeRender = (r, s, cam) => { dome.position.copy(cam.position); dome.updateMatrixWorld(); };
      dome.layers.enable(LAYER); sc.add(dome); this.dome = dome;
      /* -- the land (dark grass, the airport's mown strips, the orange underglow of the city), the sea past the coast -- */
      const land = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), K.shm({ uniforms: Object.assign(panoU(), { uMoon: { value: md }, uT: this.uT, uFog: { value: K.lin('#0d1224') } }), fog: false,
        vertexShader: 'varying vec3 vW; varying float vDA; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; ' + K.DA_SET + ' gl_Position = projectionMatrix * mvPosition; }',
        fragmentShader: PANO + `uniform vec3 uMoon; uniform float uT; uniform vec3 uFog; varying vec3 vW; varying float vDA;
          float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
          float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * n2(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
          float coast(float z){ return 11000.0 + 600.0 * sin(z * 0.0004) + 300.0 * sin(z * 0.0013 + 1.0); }
          void main(){
            vec3 E = cameraPosition - vW; float dist = length(E); vec3 V = E / dist; vec2 p = vW.xz;
            float sea = smoothstep(-40.0, 40.0, p.x - coast(p.y));
            // land: wet dark grass near, fields and suburbs further, the city's sodium underglow
            float g = fbm(p * 0.02), g2 = fbm(p * 0.0011);
            vec3 grass = mix(vec3(0.010, 0.014, 0.008), vec3(0.016, 0.02, 0.011), g) * (0.75 + 0.5 * fbm(p * 0.25));
            float mow = step(0.5, fract(p.x / 18.0)) * 0.12 * (1.0 - smoothstep(600.0, 1400.0, abs(p.y - 100.0)));
            grass *= 1.0 + mow;
            float apt = (1.0 - smoothstep(1200.0, 1700.0, abs(p.x - 1100.0) - 1000.0)) * (1.0 - smoothstep(1100.0, 1500.0, abs(p.y - 100.0)));
            float city = smoothstep(0.35, 0.75, g2) * (1.0 - apt) * (1.0 - sea);
            vec3 col = grass + vec3(0.09, 0.045, 0.012) * city * (0.4 + 0.6 * fbm(p * 0.006)) * 0.5;
            // the sea: swell + chop, moon glitter, sky reflection
            vec2 gr = vec2(0.0); float tt = uT;
            gr += vec2(0.62, 0.78) * cos(dot(p, vec2(0.62, 0.78)) * 0.045 + tt * 0.55) * 0.05;
            gr += vec2(-0.35, 0.94) * cos(dot(p, vec2(-0.35, 0.94)) * 0.11 + tt * 0.9) * 0.04;
            gr += (vec2(n2(p * 0.05 + tt * 0.02), n2(p * 0.05 + 17.3 - tt * 0.02)) - 0.5) * 0.25;
            vec3 N = normalize(vec3(-gr.x, 1.0, -gr.y)); float nv = max(dot(N, V), 0.0), fres = 0.02 + 0.98 * pow(1.0 - nv, 5.0);
            vec3 R = reflect(-V, N); R.y = abs(R.y); float m = max(dot(R, uMoon), 0.0);
            vec3 wc = vec3(0.002, 0.005, 0.01) * (1.0 - fres) + pano(R) * fres * 0.8 + vec3(1.0, 0.95, 0.85) * (pow(m, 600.0) * 30.0 + pow(m, 80.0) * 1.4 + pow(m, 12.0) * 0.08) * (0.3 + fres);
            col = mix(col, wc, sea);
            float fg = 1.0 - exp(-dist * 0.00009); vec3 hz = pano(normalize(vec3(-V.x, 0.01, -V.z))) * 0.8 + uFog * 0.25;
            col = mix(col, hz, clamp(fg, 0.0, 0.92));
            gl_FragColor = vec4(col, 1.0); }`, depthA: true }));
      land.scale.set(70000, 1, 70000); land.position.set(4000, -0.04, 0); land.frustumCulled = false; land.userData.vlOwn = true; land.renderOrder = -5;
      // a 70 km quad loses the depth test to the apron 4 cm above it (clipped giant triangles): it is a backdrop drawn first
      land.material.depthWrite = false;
      sc.add(land); this.land = land;
      this.cityPts(T);
      this.clouds(T);
    },
    // the city: street lamps on a broken grid, highways, the coast strip of hotels, downtown towers, the causeway to the island
    cityPts(T) {
      const q = this.q, N = q === 'high' ? 1 : q === 'med' ? 0.55 : 0.25, R = K.rng(77), pos = [], col = [], sz = [];
      const C1 = K.lin('#ffae5a'), C2 = K.lin('#e6ecff'), C3 = K.lin('#ffd9a0'), C4 = K.lin('#ff2a1a'), C5 = K.lin('#9fc4ff');
      const add = (x, y, z, c, I, s) => { pos.push(x, y, z); col.push(c.r * I, c.g * I, c.b * I); sz.push(s); };
      const nz = (x, z) => { const a = Math.sin(x * 0.0011 + 1.3) * Math.cos(z * 0.0009 - 0.4) + 0.5 * Math.sin(x * 0.0031 + z * 0.0023); return a; };
      const inApt = (x, z) => x > -1600 && x < 3600 && z > -1300 && z < 1500;
      const land = (x, z) => x < this.coastX(z) - 30;
      // streets every 230 m (both ways), lamps every ~46 m
      const step = 46 / Math.sqrt(N), gap = 230;
      for (let g = -14000; g <= 14000; g += gap) {
        for (let a = -14000; a <= 13000; a += step) {
          for (const [x, z] of [[a, g], [g, a]]) {
            if (!land(x, z) || inApt(x, z)) continue;
            const d = nz(x, z); if (d < -0.45 && R() < 0.85) continue; if (R() < 0.18) continue;
            const jx = (R() - 0.5) * 6, jz = (R() - 0.5) * 6, warm = R() < 0.62;
            add(x + jx, 6 + R() * 4, z + jz, warm ? C1 : C2, warm ? 2.2 : 2.0, 1);
            if (R() < 0.35 * N) add(x + (R() - 0.5) * 60, 3 + R() * 14, z + (R() - 0.5) * 60, R() < 0.7 ? C3 : C2, 0.9 + R() * 0.8, 0.8); // windows, signs
          }
        }
      }
      // highways: dense orange chains
      const hw = (f, n) => { for (let i = 0; i < n; i++) { const p = f(i / n); if (!land(p[0], p[1]) || inApt(p[0], p[1])) continue; add(p[0], 11, p[1], C1, 3.0, 1.3); } };
      hw(u => [4600 + 300 * Math.sin(u * 5), lerp(-14000, 14000, u)], Math.round(900 * N));
      hw(u => [lerp(-14000, 10800, u), -2700 + 400 * Math.sin(u * 4)], Math.round(800 * N));
      hw(u => [3000 + 5200 * Math.cos(u * 3.4 + 0.6), 300 + 5200 * Math.sin(u * 3.4 + 0.6)], Math.round(700 * N));
      // the coast strip: hotels along the beach (bright, dense, some tall)
      for (let z = -14000; z < 14000; z += 26 / N) { const cx = this.coastX(z); add(cx - 60 - R() * 120, 8 + R() * 50, z, R() < 0.5 ? C3 : C2, 1.6 + R(), 1); if (R() < 0.6) add(cx - 22, 6, z + R() * 10, C1, 2.6, 1.1); }
      // downtown towers: columns of windows + a red beacon on each roof
      const nT = Math.round(46 * N);
      for (let i = 0; i < nT; i++) {
        const tx = 9300 + (R() - 0.5) * 1700, tz = -1800 + (R() - 0.5) * 2400, h = 70 + Math.pow(R(), 1.6) * 230, w = 18 + R() * 16, warm = R() < 0.5;
        for (let y = 10; y < h; y += 4.2 / Math.sqrt(N)) for (const [fx, fz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = -2; k <= 2; k++) {
          if (R() < 0.45) continue; add(tx + fx * w / 2 + fz * k * w / 5, y, tz + fz * w / 2 + fx * k * w / 5, warm ? C3 : C2, 0.5 + R() * 0.7, 0.75); }
        add(tx, h + 4, tz, C4, 4.0, 2.2);
      }
      // the causeway to the island (two lamp rows across the water) and the island's lights
      for (let x = this.coastX(0) + 30; x < 16300; x += 32 / Math.sqrt(N)) for (const s of [-1, 1]) add(x, 7, s * 9 + Math.sin(x * 0.001) * 60, C1, 2.4, 1.1);
      for (let i = 0; i < 900 * N; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 900; add(17200 + Math.cos(a) * r * 1.4, 4 + R() * 12, Math.sin(a) * r, R() < 0.5 ? C3 : C2, 1.2 + R(), 0.9); }
      // ships at anchor
      for (let i = 0; i < 8; i++) add(13000 + R() * 9000, 6, (R() - 0.5) * 16000, i % 3 ? C2 : C5, 2.5, 1.4);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(sz, 1));
      const m = K.shm({ uniforms: { uPx: { value: 1 }, uT: this.uT, uFog: { value: K.lin('#20202e') } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, vertexColors: true,
        vertexShader: `attribute float aS; uniform float uPx; uniform float uT; varying vec3 vC; varying float vA;
          void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = -mv.z; vC = color;
            float tw = 0.82 + 0.18 * sin(uT * 2.0 + position.x * 0.13 + position.z * 0.07);
            vA = exp(-d / 11000.0) * tw * smoothstep(80.0, 400.0, d);
            gl_PointSize = clamp(aS * 2600.0 / d, 1.0, 3.2) * uPx * (0.8 + 0.2 * aS); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float r = dot(p, p); if (r > 1.0) discard; gl_FragColor = vec4(vC * vA * exp(-r * 3.0) * 1.6, 1.0); }` });
      const pts = new T.Points(g, m); pts.frustumCulled = false; pts.userData.vlOwn = true; pts.renderOrder = 3; pts.layers.enable(LAYER); this.scene.add(pts); this.city = pts;
    },
    // a moonlit cloud deck (only drawn in the high-altitude shots)
    clouds(T) {
      const g = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
      const mk = (y, k, cov) => {
        const m = K.shm({ uniforms: { uMoon: { value: this.mDir }, uT: this.uT, uK: { value: k }, uCov: { value: cov } }, transparent: true, depthWrite: false, fog: false, side: T.DoubleSide,
          vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
          fragmentShader: `uniform vec3 uMoon; uniform float uT; uniform float uK; uniform float uCov; varying vec3 vW;
            float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
            float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * n2(p); p = p * 2.02 + 3.7; a *= 0.5; } return s; }
            float den(vec2 p){ vec2 q = p * 0.00042 + vec2(uT * 0.004, uT * 0.0015); vec2 w = vec2(fbm(q + 1.7), fbm(q + 9.2)); return fbm(q * 1.0 + w * 1.6 + uK * 3.0); }
            void main(){
              vec2 p = vW.xz; float d = den(p);
              float a = smoothstep(uCov, uCov + 0.22, d);
              // a normal from the density (cloud tops bulge where it is dense), lit by the moon
              float e = 60.0; float dx = den(p + vec2(e, 0.0)) - d, dz = den(p + vec2(0.0, e)) - d;
              vec3 N = normalize(vec3(-dx * 22.0, 1.0, -dz * 22.0));
              float lit = clamp(dot(N, uMoon), 0.0, 1.0);
              vec3 V = normalize(cameraPosition - vW); float sil = pow(clamp(dot(-V, uMoon), 0.0, 1.0), 6.0);
              vec3 c = vec3(0.035, 0.045, 0.075) + vec3(0.34, 0.37, 0.45) * lit * (0.55 + 0.45 * smoothstep(0.4, 0.9, d)) + vec3(0.6, 0.62, 0.7) * sil * a * 0.35;
              c *= 0.8 + 0.4 * fbm(p * 0.004);
              float dist = length(cameraPosition - vW); float fade = 1.0 - smoothstep(9000.0, 24000.0, dist);
              vec3 hz = vec3(0.05, 0.06, 0.1); c = mix(c, hz, smoothstep(4000.0, 22000.0, dist) * 0.8);
              gl_FragColor = vec4(c * a, a * fade); }` });
        m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.blendSrcAlpha = T.OneFactor; m.blendDstAlpha = T.OneMinusSrcAlphaFactor;
        const c = new T.Mesh(g, m); c.scale.set(60000, 1, 60000); c.position.y = y; c.frustumCulled = false; c.visible = false; c.userData.vlOwn = true; this.scene.add(c); return c;
      };
      this.cloudL = [mk(2350, 0, 0.47), mk(2520, 1.3, 0.56)];
    },

    /* ---------------------------------------------------------------- the airfield */
    // the taxi route as a turtle: straight runs and arcs; sampled every 0.5 m -> pathAt(s)
    buildPath() {
      const P = { s: [0], x: [0], z: [0], h: [0] }; let x = 0, z = 0, h = 0, s = 0; const ds = 0.5;
      const go = (len, dh) => { const n = Math.max(1, Math.round(len / ds)), stp = len / n; for (let i = 0; i < n; i++) { h += dh / n * 0.5; x += Math.cos(h) * stp; z -= Math.sin(h) * stp; h += dh / n * 0.5; s += stp; P.s.push(s); P.x.push(x); P.z.push(z); P.h.push(h); } };
      go(26, 0); go(24 * Math.PI / 2, -Math.PI / 2); go(72, 0); go(24 * Math.PI / 2, -Math.PI / 2); go(150, 0); go(24 * Math.PI / 2, Math.PI / 2);
      P.hold = s + 12; go(32, 0); go(24 * Math.PI / 2, Math.PI / 2); P.lineup = s; go(3200, 0);
      P.len = s; this.path = P; this.RWY = { z: z, x0: x - 3200 - 30, thr: x - 3200 + 10 };
      return P;
    },
    pathAt(s) {
      const P = this.path; s = clamp(s, 0, P.len); let i = Math.min(P.s.length - 2, Math.floor(s / 0.5)); while (i > 0 && P.s[i] > s) i--; while (i < P.s.length - 2 && P.s[i + 1] < s) i++;
      const f = (s - P.s[i]) / Math.max(1e-6, P.s[i + 1] - P.s[i]);
      return { x: lerp(P.x[i], P.x[i + 1], f), z: lerp(P.z[i], P.z[i + 1], f), h: lerp(P.h[i], P.h[i + 1], f) };
    },
    // the wet ground material: a MeshStandardMaterial with puddles, paint and the planar reflection of the lit world
    wetMat(T, o) {
      const self = this;
      const m = o.paint ? new T.MeshStandardMaterial({ color: K.lin(o.paint), roughness: 0.55, metalness: 0 }) : new T.MeshStandardMaterial({ color: K.lin(o.color || '#ffffff'), roughness: o.rough || 0.7, metalness: 0,
        map: K.tex('m3/tex_' + o.tex + '.jpg', { srgb: true, tile: o.tile || 4 }), normalMap: lo(this.q) ? null : K.tex('m3/nrm_' + o.tex + '.jpg', { tile: o.tile || 4 }) });
      function lo(q) { return q === 'low'; }
      if (m.normalMap) m.normalScale.set(o.ns || 0.8, -(o.ns || 0.8));
      if (o.paint && !lo(this.q)) { m.map = K.tex('m3/tex_asphalt.jpg', { srgb: true, tile: 3 }); m.color = K.lin(o.paint); }
      m.envMapIntensity = 0.25; m.userData.lin = true; m.userData.recv = true;
      if (o.paint) { m.polygonOffset = true; m.polygonOffsetFactor = -3; m.polygonOffsetUnits = -3; }
      const kind = o.paint ? 2 : o.tex === 'concrete' ? 0 : 1;
      m.onBeforeCompile = (sh) => {
        sh.uniforms.tRefl = self.uRT; sh.uniforms.uRM = self.uRM; sh.uniforms.uRK = self.uRK; sh.uniforms.uT = self.uT;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uRM; varying vec3 vWp; varying vec4 vRP;')
          .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wpp = modelMatrix * vec4(transformed, 1.0); vWp = wpp.xyz; vRP = uRM * wpp;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          uniform sampler2D tRefl; uniform float uRK; uniform float uT; varying vec3 vWp; varying vec4 vRP;
          float ah2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float an2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(ah2(i), ah2(i + vec2(1, 0)), f.x), mix(ah2(i + vec2(0, 1)), ah2(i + vec2(1, 1)), f.x), f.y); }
          float afbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * an2(p); p = p * 2.07 + 5.3; a *= 0.5; } return s; }`)
          .replace('#include <map_fragment>', `#include <map_fragment>
          float pud = smoothstep(0.56, 0.63, afbm(vWp.xz * 0.11) + 0.12 * afbm(vWp.xz * 0.7));
          float damp = 0.55 + 0.45 * afbm(vWp.xz * 0.035 + 3.0);
          ${kind === 0 ? `{ vec2 jg = abs(fract(vWp.xz / 5.0 + 0.5) - 0.5) * 5.0; float jn = 1.0 - smoothstep(0.006, 0.028, min(jg.x, jg.y)); float sl = ah2(floor(vWp.xz / 5.0));
              diffuseColor.rgb *= (0.86 + 0.22 * sl) * (1.0 - 0.55 * jn); pud = max(pud, jn * 0.55 * damp); }` : ''}
          ${kind === 2 ? 'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.75, afbm(vWp.xz * 3.0));' : ''}
          diffuseColor.rgb *= mix(1.0, 0.42, max(pud, damp * 0.7));`)
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor * mix(1.0, 0.55, damp), 0.03, pud);`)
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); normal = normalize(mix(normal, upV, pud * 0.9)); }`)
          .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
          {
            vec3 Vw = normalize(cameraPosition - vWp); float ndv = clamp(Vw.y, 0.0, 1.0);
            float fr = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
            vec3 nW = inverseTransformDirection(normal, viewMatrix);
            vec2 rip = vec2(sin(vWp.x * 2.3 + uT * 1.7 + vWp.z * 0.7), cos(vWp.z * 2.1 - uT * 1.3 + vWp.x * 0.5)) * 0.0025;
            vec4 ruv = vRP; ruv.xy += (nW.xz * (1.0 - pud) * 0.02 + rip * pud) * ruv.w;
            float jt = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
            float bias = 0.9 + (1.0 - pud) * 2.0, strk = mix(0.06, 0.03, pud);
            vec3 rc = vec3(0.0); float ws = 0.0;
            for (int i = 0; i < 6; i++) { float fi = (float(i) + jt) / 6.0; float w = 1.0 - fi * 0.7; rc += texture2DProj(tRefl, ruv + vec4(0.0, (fi * fi - 0.12) * strk, 0.0, 0.0) * ruv.w, bias).rgb * w; ws += w; }
            rc = min(rc / ws, vec3(6.0));
            float k = mix(0.05 + 0.3 * fr, 0.04 + 0.96 * fr, pud) * mix(0.55, 1.0, damp);
            outgoingLight += rc * uRK * k ${kind === 2 ? '* 0.7' : ''};
          }
          gl_FragColor = vec4( outgoingLight, diffuseColor.a );`);
      };
      m.customProgramCacheKey = () => 'ai3wet' + kind;
      return m;
    },
    buildField(T) {
      const sc = this.scene, q = this.q, hi = q === 'high', lo = q === 'low', C = this.C, P = this.buildPath(), RW = this.RWY;
      this.uRT = { value: null }; this.uRM = { value: new T.Matrix4() }; this.uRK = { value: 0 };
      { const d = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); d.needsUpdate = true; this._black = d; this.own(d); this.uRT.value = d; }
      /* -- pavement: the apron (concrete slabs), the taxiways and the runway (asphalt) -- */
      const B = K.builder(), A = C.APRON;
      B.box('apron', A.x0, -0.05, A.z0, A.x1, 0, A.z1, {});
      const ribbon = (key, s0, s1, w, y, stepM, off) => { // a strip along the path, w wide (centre offset 'off')
        for (let s = s0; s < s1 - 1e-6; s += stepM) { const s2 = Math.min(s1, s + stepM), a = this.pathAt(s), b = this.pathAt(s2);
          const na = [-Math.sin(a.h), -Math.cos(a.h)], nb = [-Math.sin(b.h), -Math.cos(b.h)], o = off || 0; // left normal of heading h: (sin h, cos h)?? -> right = (sin h, cos h)
          const pa0 = [a.x + na[0] * (o - w / 2), y, a.z + na[1] * (o - w / 2)], pa1 = [a.x + na[0] * (o + w / 2), y, a.z + na[1] * (o + w / 2)];
          const pb0 = [b.x + nb[0] * (o - w / 2), y, b.z + nb[1] * (o - w / 2)], pb1 = [b.x + nb[0] * (o + w / 2), y, b.z + nb[1] * (o + w / 2)];
          B.quad(key, [pa0, pb0, pb1, pa1]); }
      };
      const sOff = 34; // where the taxi route leaves the apron
      ribbon('asph', sOff, P.lineup, 23, 0.0, 2);
      // the runway + its shoulders
      B.box('asph', RW.x0, -0.05, RW.z - 22.5, RW.x0 + 3260, 0, RW.z + 22.5, {}); B.box('shoulder', RW.x0, -0.06, RW.z - 30, RW.x0 + 3260, -0.01, RW.z + 30, {});
      // runway markings (white): edges, threshold bars, centre-line dashes, touchdown zone and aiming point
      const M = K.builder(), y = 0.004, Z = RW.z, X0 = RW.thr;
      for (const s of [-1, 1]) M.box('white', RW.x0 + 6, y - 0.003, Z + s * 21.6 - 0.45, RW.x0 + 3250, y, Z + s * 21.6 + 0.45, {});
      for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const zc = Z + s * (2.4 + i * 2.35); M.box('white', X0, y - 0.003, zc - 0.85, X0 + 30, y, zc + 0.85, {}); }
      for (let x = X0 + 110; x < RW.x0 + 3200; x += 50) M.box('white', x, y - 0.003, Z - 0.45, x + 30, y, Z + 0.45, {});
      for (const [d, n] of [[150, 3], [300, 0], [450, 2], [600, 2], [750, 1], [900, 1]]) for (const s of [-1, 1]) for (let k = 0; k < n; k++) M.box('white', X0 + d, y - 0.003, Z + s * (6 + k * 1.6) - 0.5, X0 + d + 22.5, y, Z + s * (6 + k * 1.6) + 0.5, {});
      for (const s of [-1, 1]) M.box('white', X0 + 300, y - 0.003, Z + s * 10.5 - 5, X0 + 345, y, Z + s * 10.5 + 5, {});
      // yellow: the taxi centre line along the route (onto the stand), the edge lines, the holding position, the stand's stop bar
      const Yb = K.builder();
      const pl = (s0, s1, w, off) => { for (let s = s0; s < s1 - 1e-6; s += 1.0) { const a = this.pathAt(s), b = this.pathAt(Math.min(s1, s + 1)); const n = [-Math.sin(a.h), -Math.cos(a.h)], nb = [-Math.sin(b.h), -Math.cos(b.h)];
        Yb.quad('yel', [[a.x + n[0] * (off - w / 2), y, a.z + n[1] * (off - w / 2)], [b.x + nb[0] * (off - w / 2), y, b.z + nb[1] * (off - w / 2)], [b.x + nb[0] * (off + w / 2), y, b.z + nb[1] * (off + w / 2)], [a.x + n[0] * (off + w / 2), y, a.z + n[1] * (off + w / 2)]]); } };
      // the centre line: from behind the stand, along the route, curving onto the runway centre line
      Yb.box('yel', -26, y - 0.003, -0.08, 0, y, 0.08, {}); pl(0, P.lineup + 20, 0.16, 0);
      for (const off of [-11.3, -11.0, 11.0, 11.3]) pl(sOff + 4, P.lineup - 30, 0.12, off);
      // the holding position (two solid + two dashed lines across the taxiway)
      { const a = this.pathAt(P.hold), n = [-Math.sin(a.h), -Math.cos(a.h)], f = [Math.cos(a.h), -Math.sin(a.h)];
        for (let k = 0; k < 4; k++) { const d = (k - 1.5) * 0.45; for (let w = -10; w < 10; w += k < 2 ? 20 : 1.8) { const w2 = Math.min(10, w + (k < 2 ? 20 : 0.9)); const p = (u, v) => [a.x + f[0] * (d + v) + n[0] * u, y, a.z + f[1] * (d + v) + n[1] * u]; Yb.quad('yel', [p(w, -0.075), p(w, 0.075), p(w2, 0.075), p(w2, -0.075)]); } } }
      // the stand: the stop line at the nose wheel and the red safety line around the jet's envelope
      Yb.box('yel', C.J.noseGear - 0.1, y - 0.003, -2.0, C.J.noseGear + 0.1, y, 2.0, {});
      for (const [x0, z0, x1, z1] of [[-18, -16.5, 19, -16.3], [-18, 16.3, 19, 16.5], [-18.2, -16.5, -18, 16.5]]) Yb.box('red', x0, y - 0.003, z0, x1, y, z1, {});
      // the apron edge line (double yellow) and the service road (white dashes) along the FBO
      for (const zz of [A.z1 - 1.0, A.z1 - 1.35]) Yb.box('yel', A.x0 + 2, y - 0.003, zz - 0.07, sOff - 12, y, zz + 0.07, {});
      for (let x = A.x0 + 3; x < A.x1 - 3; x += 6) Yb.box('whiteP', x, y - 0.003, A.z0 + 6 - 0.07, x + 3, y, A.z0 + 6 + 0.07, {});
      const gm = {
        apron: this.wetMat(T, { tex: 'concrete', tile: 3.5, color: '#8e8d89', rough: 0.78, ns: 0.6 }),
        asph: this.wetMat(T, { tex: 'asphalt', tile: 4, color: '#727272', rough: 0.72, ns: 0.9 }), shoulder: this.wetMat(T, { tex: 'asphalt', tile: 4, color: '#5a5a58', rough: 0.85, ns: 0.9 }),
      };
      B.finish(sc, gm);
      M.finish(sc, { white: this.wetMat(T, { paint: '#e9e9e6' }) });
      Yb.finish(sc, { yel: this.wetMat(T, { paint: '#e6b422' }), red: this.wetMat(T, { paint: '#b8261c' }), whiteP: this.wetMat(T, { paint: '#d9d9d4' }) });
      // the stand number and the runway designation (painted decals)
      const paintTxt = (txt, w, h, col, x, z, ry, sx, sz) => { const tx = K.ctex(256, 256, (c, im, W, H2) => { c.clearRect(0, 0, W, H2); c.fillStyle = '#fff'; c.font = `900 ${Math.round(H2 * 0.8)}px "Arial Narrow", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(W / 2, H2 / 2); c.scale(w / h > 1 ? 1 : w / h, 1); c.fillText(txt, 0, H2 * 0.04); c.restore(); }, { clamp: true });
        tx.repeat.set(1, 1); const m = new T.MeshStandardMaterial({ color: K.lin(col), map: tx, transparent: true, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); m.userData.lin = true;
        const me = new T.Mesh(new T.PlaneGeometry(sx, sz).rotateX(-Math.PI / 2), m); me.rotation.y = ry; me.position.set(x, 0.006, z); me.userData.vlOwn = true; me.receiveShadow = true; sc.add(me); };
      paintTxt('09', 1, 1, '#e9e9e6', X0 + 48, Z, -Math.PI / 2, 18, 9);
      paintTxt('1', 1, 1, '#e6b422', 22, 0, -Math.PI / 2, 3.2, 3.2);
      /* -- the lights: one Points cloud (edge, centre line, threshold, approach + the sequenced flashers, stop bar, PAPI)
            and the physical fixtures (posts with lit glass domes) for the ones near the route -- */
      const lp = [], lc = [], lk = [], fix = [];
      const L = (x, yy, z, hex, I, size, kind, ph, post) => { lp.push(x, yy, z); const c = K.lin(hex); lc.push(c.r, c.g, c.b, I); lk.push(kind || 0, ph || 0, size || 0.4); if (post) fix.push([x, z, hex]); };
      const BLUE = '#2f6dff', GREEN = '#36ff7a', WHITE = '#fff4e2', RED = '#ff2a18', AMB = '#ffbf3a';
      // taxiway edges (blue) and centre line (green) along the route
      for (let s = sOff + 6; s < P.lineup - 10; s += 25) { const a = this.pathAt(s), n = [-Math.sin(a.h), -Math.cos(a.h)]; for (const sd of [-12.2, 12.2]) L(a.x + n[0] * sd, 0.36, a.z + n[1] * sd, BLUE, 2.2, 0.32, 0, 0, true); }
      for (let s = 8; s < P.lineup + 10; s += 15) { const a = this.pathAt(s); L(a.x, 0.05, a.z, s > P.hold ? (Math.floor(s / 15) % 2 ? GREEN : AMB) : GREEN, s > P.hold ? 2.0 : 1.6, 0.26, s > P.hold ? 3 : 0, 0); }
      // apron edge (blue) along its south edge and sides
      for (let x = A.x0 + 4; x < A.x1 - 2; x += 22) if (x < sOff - 14 || x > sOff + 14) L(x, 0.36, A.z1 + 0.8, BLUE, 2.0, 0.3, 0, 0, true);
      for (let z = A.z0 + 10; z < A.z1; z += 22) { L(A.x0 - 0.8, 0.36, z, BLUE, 2.0, 0.3, 0, 0, true); L(A.x1 + 0.8, 0.36, z, BLUE, 2.0, 0.3, 0, 0, true); }
      // the stop bar at the holding point (red until cleared) across the taxiway
      { const a = this.pathAt(P.hold + 1.2), n = [-Math.sin(a.h), -Math.cos(a.h)]; for (let w = -10.5; w <= 10.5; w += 3) L(a.x + n[0] * w, 0.06, a.z + n[1] * w, RED, 3.0, 0.3, 2, 0); }
      // the runway: edges (white, the last 600 m yellow), centre line (white, red / white then red at the end), threshold green, end red,
      // touchdown-zone barrettes, PAPI
      const xEnd = RW.x0 + 3260 - 20;
      for (let x = X0; x <= xEnd; x += 60) for (const s of [-1, 1]) L(x, 0.38, Z + s * 23.8, xEnd - x < 600 ? AMB : WHITE, 3.2, 0.34, 0, 0, Math.abs(x - X0) < 1400);
      for (let x = X0 + 7; x <= xEnd; x += 15) { const left = xEnd - x; L(x, 0.04, Z + 0.6, left < 300 ? RED : left < 900 && Math.floor(x / 15) % 2 ? RED : WHITE, 2.6, 0.26, 0, 0); }
      for (let z = -21; z <= 21; z += 3) { L(X0 - 1.5, 0.3, Z + z, GREEN, 3.0, 0.32, 0, 0); L(xEnd + 18, 0.3, Z + z, RED, 2.6, 0.3, 0, 0); }
      for (let x = X0 + 60; x < X0 + 900; x += 60) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) L(x, 0.04, Z + s * (9 + k * 1.5), WHITE, 1.8, 0.24, 0, 0);
      for (let k = 0; k < 4; k++) L(X0 + 300, 0.9, Z - 23.8 - 15 - k * 9, '#ffffff', 5.0, 0.5, 5, k);
      // the approach lights west of the threshold: barrettes every 30 m, the crossbar at 300 m, the sequenced flashers
      for (let d = 30; d <= 900; d += 30) { for (let k = -2; k <= 2; k++) L(X0 - d, 0.6 + d * 0.002, Z + k * 1.0, WHITE, 3.0, 0.3, 0, 0); L(X0 - d, 1.0 + d * 0.002, Z, '#ffffff', 9.0, 0.6, 1, (900 - d) / 900); }
      for (let k = -15; k <= 15; k++) if (Math.abs(k) > 2) L(X0 - 300, 0.7, Z + k * 1.0, WHITE, 3.0, 0.3, 0, 0);
      // obstruction reds on the masts / tower / hangar, the airport beacon on the tower (green-white)
      this._obst = [];
      const towerP = [44, 27.5, -72];
      L(towerP[0], towerP[1] + 1.4, towerP[2], '#ffffff', 12, 1.0, 6, 0);
      for (const p of [[-40, 24.6, -30], [35, 24.6, -30], [-45, 24.6, 30], [62, 24.6, 30], [-96, 13.5, -34], [-44, 13.5, -34], [44, 26.4, -72]]) L(p[0], p[1], p[2], RED, 2.6, 0.5, 4, (p[0] * 0.13) % 1);
      const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); fg.setAttribute('aC', new T.Float32BufferAttribute(lc, 4)); fg.setAttribute('aK', new T.Float32BufferAttribute(lk, 3));
      this.uStop = { value: 1 };
      const fm = K.shm({ uniforms: { uT: this.uT, uStop: this.uStop, uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
        vertexShader: `attribute vec4 aC; attribute vec3 aK; uniform float uT; uniform float uStop; uniform float uPx; varying vec4 vC;
          void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float k = aK.x, I = aC.a; vec3 col = aC.rgb;
            if (k > 0.5 && k < 1.5) { float p = fract(uT * 2.0 - aK.y); I *= smoothstep(0.0, 0.01, p) * (1.0 - smoothstep(0.02, 0.06, p)) * 1.4; }
            else if (k > 1.5 && k < 2.5) I *= uStop; else if (k > 2.5 && k < 3.5) I *= 1.0 - uStop * 0.85;
            else if (k > 3.5 && k < 4.5) I *= 0.35 + 0.65 * step(0.5, fract(uT * 0.5 + aK.y));
            else if (k > 4.5 && k < 5.5) { vec3 w = (modelMatrix * vec4(position, 1.0)).xyz; vec3 e = cameraPosition - w; float ang = degrees(atan(e.y, length(e.xz))); col = ang > 2.5 + aK.y * 0.33 ? vec3(1.0, 0.95, 0.9) : vec3(1.0, 0.08, 0.04); }
            else if (k > 5.5) { float a = fract(uT * 0.4); I *= pow(max(0.0, cos(a * 6.2831)), 30.0) * 1.6; col = fract(uT * 0.2) < 0.5 ? vec3(0.2, 1.0, 0.45) : vec3(1.0); }
            float d = max(0.5, -mv.z); vC = vec4(col, I * exp(-d / 6000.0));
            gl_PointSize = clamp(aK.z * projectionMatrix[1][1] * uPx * 300.0 / d * 1.6, 1.4 * uPx, 60.0 * uPx) * step(0.002, I);
            gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying vec4 vC; void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float r = length(p); if (r > 1.0) discard;
          float core = exp(-r * r * 30.0), halo = exp(-r * 4.5) * 0.3; gl_FragColor = vec4(vC.rgb * vC.a * (core * 1.8 + halo) + core * min(vC.a, 2.0) * 0.25, 1.0); }` });
      const fl = new T.Points(fg, fm); fl.frustumCulled = false; fl.renderOrder = 5; fl.userData.vlOwn = true; fl.layers.enable(LAYER); sc.add(fl); this.fieldLights = fl; this.uPxMats = [fm, this.city.material];
      // the fixtures: a short frangible post + a coloured glass dome (instanced)
      if (!lo) {
        const n = fix.length, pg = new T.CylinderGeometry(0.035, 0.05, 0.3, 8); pg.translate(0, 0.15, 0); const dg = new T.SphereGeometry(0.075, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2); dg.translate(0, 0.3, 0);
        const pm = new T.MeshStandardMaterial({ color: K.lin('#c9b04a'), roughness: 0.5, metalness: 0.3 }); pm.userData.lin = true;
        const dm = new T.MeshBasicMaterial({ color: 0xffffff }); dm.userData.lin = true;
        const ip = new T.InstancedMesh(pg, pm, n), id = new T.InstancedMesh(dg, dm, n), mm = new T.Matrix4(), cc = new T.Color();
        fix.forEach((f, i) => { mm.makeTranslation(f[0], 0, f[1]); ip.setMatrixAt(i, mm); id.setMatrixAt(i, mm); cc.copy(K.lin(f[2])).multiplyScalar(2.2); id.setColorAt(i, cc); });
        for (const im of [ip, id]) { im.userData.vlOwn = true; im.layers.enable(LAYER); im.frustumCulled = false; sc.add(im); }
      }
      // signs at the holding point: the runway sign (red, white text) and a location sign (black, yellow)
      const sign = (x, z, ry, txt, bg, fgc) => { const tx = K.ctex(512, 128, (c, im, W, H2) => { c.fillStyle = bg; c.fillRect(0, 0, W, H2); c.strokeStyle = fgc; c.lineWidth = 6; c.strokeRect(5, 5, W - 10, H2 - 10); c.fillStyle = fgc; c.font = '800 78px "Arial Narrow", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, W / 2, H2 / 2 + 4); }, { clamp: true });
        tx.repeat.set(1, 1); const m = K.basic({ map: tx, color: '#ffffff' }); m.color.multiplyScalar(1.6); const g = new T.BoxGeometry(2.6, 0.65, 0.3); const me = new T.Mesh(g, [K.basic({ color: '#222' }), K.basic({ color: '#222' }), K.basic({ color: '#222' }), K.basic({ color: '#222' }), m, m]);
        me.position.set(x, 0.75, z); me.rotation.y = ry; me.userData.vlOwn = true; me.layers.enable(LAYER); sc.add(me);
        const lg = new T.Mesh(new T.BoxGeometry(0.06, 0.45, 0.06), K.std({ color: '#888', vc: false })); lg.position.set(x, 0.22, z); lg.userData.vlOwn = true; sc.add(lg); };
      { const a = this.pathAt(P.hold), n = [-Math.sin(a.h), -Math.cos(a.h)]; sign(a.x + n[0] * -16, a.z + n[1] * -16, a.h + Math.PI / 2, '09 - 27', '#c81e1e', '#ffffff'); sign(a.x + n[0] * -19.5, a.z + n[1] * -19.5, a.h + Math.PI / 2, 'A', '#111111', '#f2c21b'); }
      { const a = this.pathAt(80); const n = [-Math.sin(a.h), -Math.cos(a.h)]; sign(a.x + n[0] * 15, a.z + n[1] * 15, a.h + Math.PI / 2, 'B', '#111111', '#f2c21b'); }
      this.buildBuildings(T);
      /* -- the apron walkers' world -- */
      const W = this.W;
      W.boxes.push([-15.3, -1.25, 15.0, 1.25]);
      for (const s of [-1, 1]) { const zb = (a, b) => s > 0 ? [a, b] : [-b, -a]; W.boxes.push([-4.2, zb(1.2, 4.2)[0], 3.3, zb(1.2, 4.2)[1]], [-5.9, zb(4.2, 6.8)[0], 1.3, zb(4.2, 6.8)[1]], [-7.4, zb(6.8, 9.2)[0], -0.6, zb(6.8, 9.2)[1]]); }
      W.boxes.push([9.3, -2.92, 10.26, -1.2]);
      W.circles.push([C.J.main, C.J.track, 0.75], [C.J.main, -C.J.track, 0.75], [C.J.noseGear, 0, 0.5]);
      this.camBoxes.push([-15.3, 0.9, -1.3, 15.0, 3.6, 1.3], [-15, 3.2, -0.35, -8.8, 8.2, 0.35]);
      for (const s of [-1, 1]) this.camBoxes.push([-4.5, 1.1, s > 0 ? 1.2 : -5.5, 3.3, 1.75, s > 0 ? 5.5 : -1.2]);
    },
    // the FBO (a long low pavilion with a glass front and a deep canopy), the hangar, the tower, the masts
    buildBuildings(T) {
      const sc = this.scene, C = this.C, F = C.FBO, B = K.builder(), lo = this.q === 'low', hi = this.q === 'high';
      const z1 = F.z1, z0 = F.z0, h = F.h;
      // the solid wings (stucco) at both ends, the glass pavilion between them, a deep canopy
      B.box('stucco', F.x0, 0, z0, F.x0 + 10, h, z1, {}); B.box('stucco', F.x1 - 8, 0, z0, F.x1, h, z1, {});
      B.box('stucco', F.x0 + 10, 0, z0, F.x1 - 8, h, z0 + 0.4, {});
      B.box('roof', F.x0 - 0.4, h, z0 - 0.4, F.x1 + 0.4, h + 0.35, z1 + 6.0, {});                 // roof slab + the canopy
      B.box('fascia', F.x0 - 0.4, h - 0.1, z1 + 5.9, F.x1 + 0.4, h + 0.5, z1 + 6.0, {});
      B.box('stone', F.x0 + 10, 0, z0 + 0.4, F.x1 - 8, 0.06, z1, {});                             // the lobby floor
      for (let x = F.x0 + 10; x <= F.x1 - 8 + 1e-6; x += 3.6) B.box('mull', x - 0.04, 0, z1 - 0.06, x + 0.04, h, z1 + 0.06, {}); // glass mullions
      B.box('mull', F.x0 + 10, 3.4, z1 - 0.05, F.x1 - 8, 3.48, z1 + 0.05, {});
      // inside: the walnut back wall with washers, the desk, sofas, the flight-info screen, planters
      B.box('walnut', F.x0 + 10, 0, z0 + 0.4, F.x1 - 8, h - 0.4, z0 + 0.5, {});
      B.box('ceil', F.x0 + 10, h - 0.4, z0 + 0.4, F.x1 - 8, h - 0.3, z1, {});
      B.box('stone', 0, 0, -50, 9, 1.1, -48.8, {}); B.box('walnut', -0.1, 1.1, -50.1, 9.1, 1.16, -48.7, {});
      for (const [x, z, w] of [[-18, -42, 3.2], [-10, -44, 2.6], [15, -42, 3.2], [-14, -39.5, 1.2]]) { B.box('sofa', x - w / 2, 0, z - 0.45, x + w / 2, 0.45, z + 0.45, {}); B.box('sofa', x - w / 2, 0.45, z + 0.3, x + w / 2, 0.85, z + 0.45, {}); }
      for (const [x, z] of [[-24, -36], [-2, -36.2], [12, -36], [19, -36.2]]) { B.cyl('planter', x, 0, z, 0.45, 0.7, 16); }
      B.box('screenFrame', 2.0, 2.0, z0 + 0.5, 7.0, 4.9, z0 + 0.58, {});
      // the hangar: a big shed with an open door and a lit floor, a tug parked inside
      const hx0 = -98, hx1 = -42, hz0 = -84, hz1 = -34, hh = 13;
      B.box('cladding', hx0, 0, hz0, hx1, hh, hz0 + 0.3, {}); B.box('cladding', hx0, 0, hz0, hx0 + 0.3, hh, hz1, {}); B.box('cladding', hx1 - 0.3, 0, hz0, hx1, hh, hz1, {});
      B.box('cladding', hx0, 10.5, hz1 - 0.3, hx1, hh, hz1, {}); B.box('cladding', hx0, 0, hz1 - 0.3, hx0 + 6, 10.5, hz1, {});
      B.box('roof', hx0 - 0.3, hh, hz0 - 0.3, hx1 + 0.3, hh + 0.6, hz1 + 0.3, {});
      B.box('hfloor', hx0 + 0.3, 0, hz0 + 0.3, hx1 - 0.3, 0.04, hz1 - 0.3, {});
      B.box('ceilH', hx0 + 0.3, hh - 0.2, hz0 + 0.3, hx1 - 0.3, hh - 0.1, hz1 - 0.3, {});
      B.box('tug', -62, 0.3, -52, -57.5, 1.4, -49.6, {}); B.box('tugCab', -61.5, 1.4, -51.6, -59.5, 2.5, -50, {});
      // the control tower (concrete shaft, a glass cab, a gallery)
      const tw = [44, -72];
      B.cyl('concrete', tw[0], 0, tw[1], 2.2, 21, 24); B.cyl('concrete', tw[0], 21, tw[1], 3.6, 0.6, 28); B.cyl('tglass', tw[0], 21.6, tw[1], 3.3, 3.6, 28); B.cyl('roof', tw[0], 25.2, tw[1], 3.8, 0.5, 28);
      B.cyl('mast', tw[0], 25.7, tw[1], 0.1, 1.6, 8);
      // the flood-light masts (four heads of LED panels each, aimed down at the stand)
      this._masts = [[-40, -30], [35, -30], [-45, 30], [62, 30]];
      for (const [x, z] of this._masts) { B.cyl('mast', x, 0, z, 0.32, 23.5, 12, { r2: 0.2 }); B.box('mast', x - 1.6, 23.4, z - 0.25, x + 1.6, 23.6, z + 0.25, {});
        const ang = Math.atan2(-x, -z); for (let k = 0; k < 4; k++) { const ox = (k - 1.5) * 0.8; B.box('panelBack', x + ox - 0.33, 23.0, z - 0.25, x + ox + 0.33, 23.42, z + 0.25, { ry: ang }); } }
      const mats = {
        stucco: K.std({ color: '#d8d4cc', map: 'stucco', tile: 2.5, nrm: 'stucco', ns: 0.5, rough: 0.85 }), roof: K.std({ color: '#5d5f63', rough: 0.82 }), fascia: K.std({ color: '#25272b', rough: 0.4, metal: 0.4 }),
        stone: K.std({ phys: true, color: '#e9e4da', map: 'marble', tile: 1.6, rough: 0.18, cc: 1, ccr: 0.05 }), mull: K.std({ color: '#1d1f23', rough: 0.35, metal: 0.7 }),
        walnut: K.std({ phys: true, color: '#ffffff', map: 'walnut', tile: 1.4, rough: 0.35, cc: 0.8 }), ceil: K.std({ color: '#efe9de', rough: 0.85 }),
        sofa: K.std({ color: '#cbbfa8', map: 'leather', tile: 0.6, rough: 0.6 }), planter: K.std({ color: '#2b2b2d', rough: 0.5, metal: 0.3 }), screenFrame: K.std({ color: '#0d0e10', rough: 0.3 }),
        cladding: K.std({ color: '#a9adb3', map: 'concrete', tile: 3, rough: 0.6, metal: 0.35 }), hfloor: K.std({ color: '#c9ccd0', map: 'concrete', tile: 3, rough: 0.25 }), ceilH: K.basic({ color: '#e8efff' }),
        tug: K.std({ color: '#d8b21c', rough: 0.5 }), tugCab: K.std({ color: '#1a1c1f', rough: 0.2 }), concrete: K.std({ color: '#c8c6c0', map: 'concrete', tile: 3, nrm: 'concrete', ns: 0.5, rough: 0.8 }),
        tglass: K.std({ color: '#2a5a4a', rough: 0.05, metal: 0.6, emissive: '#5a9a7a', emI: 0.35 }), mast: K.std({ color: '#9ea2a8', rough: 0.45, metal: 0.8 }), panelBack: K.std({ color: '#2a2c30', rough: 0.4, metal: 0.6 }),
      };
      mats.ceilH.color.multiplyScalar(1.4);
      const out = B.finish(sc, mats); for (const k in out) out[k].layers.enable(LAYER);
      // the glass front (its reflection is added over the warm lobby behind it)
      { const g = new T.PlaneGeometry(F.x1 - 8 - (F.x0 + 10), h); const m = new T.Mesh(g, K.glass({ tint: '#0d1216', op: 0.12, envI: 1.4 })); m.position.set((F.x1 - 8 + F.x0 + 10) / 2, h / 2, z1); m.userData.vlOwn = true; m.layers.enable(LAYER); sc.add(m); }
      // emissive things: the lobby's pendant lights, the wall washers, the canopy downlights, the sign, the screen, the LED floods
      const E = K.builder();
      for (let x = F.x0 + 13; x < F.x1 - 9; x += 4.2) { E.cyl('pend', x, h - 1.6, -40.5, 0.32, 0.06, 18); E.cyl('pend', x, h - 1.6, -45.5, 0.32, 0.06, 18); }
      for (let x = F.x0 + 6; x < F.x1 + 3; x += 3.2) { const g = new T.CircleGeometry(0.16, 16); g.rotateX(Math.PI / 2); E.geo('down', g, [x, h - 0.01, z1 + 3.2], {}); g.dispose(); }
      for (const [x, z] of this._masts) { const ang = Math.atan2(-x, -z); for (let k = 0; k < 4; k++) { const ox = (k - 1.5) * 0.8; E.box('flood', x + ox - 0.28, 22.98, z - 0.2, x + ox + 0.28, 23.0, z + 0.2, { ry: ang }); } }
      const em = { pend: K.basic({ color: '#ffd7a6' }), down: K.basic({ color: '#fff0da' }), flood: K.basic({ color: '#f2f5ff' }) };
      em.pend.color.multiplyScalar(4); em.down.color.multiplyScalar(6); em.flood.color.multiplyScalar(14);
      const eo = E.finish(sc, em); for (const k in eo) eo[k].layers.enable(LAYER);
      // light pools under the canopy and on the walnut wall, the hangar's light spilling onto the apron
      { const sd = K.decals(sc, 'shadow'); sd.add(3.0, 0.014, 15.8, 11.4, 3.9, 0.62).add(6.4, 0.014, 15.8, 2.2, 3.2, 0.5).add(0.5, 0.014, 15.8, 4.2, 3.2, 0.5); const m = sd.finish(); if (m) m.layers.enable(LAYER); }
      const pools = K.decals(sc, 'light');
      for (let x = F.x0 + 6; x < F.x1 + 3; x += 3.2) pools.add(x, 0.012, z1 + 3.2, 4.2, 4.2, 0.22, 0, '#ffd2a0');
      pools.add(hx0 / 2 + hx1 / 2 + 3, 0.012, hz1 + 9, 44, 20, 0.2, 0, '#dfe8ff');
      const pm = pools.finish(); if (pm) pm.layers.enable(LAYER);
      const ww = K.decals(sc, 'light', K.scallop());
      for (let x = F.x0 + 12; x < F.x1 - 9; x += 3.0) ww.add(x, h - 0.5, z0 + 0.52, 2.2, -4.0, 0.42, 0, '#ffcf96', 'z');
      const wm = ww.finish(); if (wm) wm.layers.enable(LAYER);
      // the sign on the canopy fascia (backlit letters) and the flight-info screen in the lobby
      const signT = K.ctex(2048, 128, (c, im, W, H2) => { c.fillStyle = '#000'; c.fillRect(0, 0, W, H2); c.fillStyle = '#fff3e0'; c.font = '600 84px "Helvetica Neue", Arial, sans-serif'; if (c.letterSpacing !== undefined) c.letterSpacing = '28px'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('KEY ISLAND  JET CENTER', W / 2, H2 / 2 + 4); }, { clamp: true });
      signT.repeat.set(1, 1);
      { const m = K.basic({ map: signT, color: '#ffffff', add: true }); m.color.multiplyScalar(2.2); const g = new T.PlaneGeometry(26, 1.6); const me = new T.Mesh(g, m); me.position.set(-4, h + 0.2, z1 + 6.02); me.userData.vlOwn = true; me.layers.enable(LAYER); sc.add(me); }
      const fids = K.ctex(1024, 576, (c, im, W, H2) => { c.fillStyle = '#04070d'; c.fillRect(0, 0, W, H2); c.fillStyle = '#ffd27a'; c.font = '700 44px Arial, sans-serif'; c.fillText('DEPARTURES', 40, 70);
        c.font = '600 34px "Courier New", monospace'; const rows = [['02:00', '4X-GEF', 'LOS ANGELES', 'BOARDING'], ['06:30', 'N7-PRV', 'NASSAU', 'ON TIME'], ['07:15', 'C-GJTV', 'TORONTO', 'ON TIME'], ['09:40', 'HB-JLK', 'GENEVA', 'DELAYED']];
        rows.forEach((r, i) => { c.fillStyle = i === 0 ? '#ffffff' : 'rgba(255,255,255,0.65)'; c.fillText(r[0], 40, 150 + i * 90); c.fillText(r[1], 200, 150 + i * 90); c.fillText(r[2], 420, 150 + i * 90); c.fillStyle = i === 0 ? '#5cf28a' : i === 3 ? '#ff8a5c' : 'rgba(255,255,255,0.65)'; c.fillText(r[3], 760, 150 + i * 90); }); }, { clamp: true });
      fids.repeat.set(1, 1);
      { const m = K.basic({ map: fids, color: '#ffffff' }); m.color.multiplyScalar(1.3); const me = new T.Mesh(new T.PlaneGeometry(4.8, 2.7), m); me.position.set(4.5, 3.45, z0 + 0.6); me.userData.vlOwn = true; sc.add(me); }
      // the apron's walkers: the FBO, the hangar, the tower, masts
      this.W.boxes.push([F.x0, z0, F.x1, z1 + 0.2], [hx0, hz0, hx1, hz1 + 0.2]); for (const [x, z] of this._masts) this.W.circles.push([x, z, 0.6]);
      this.camBoxes.push([F.x0, 0, z0, F.x1, h + 0.4, z1 + 0.05], [F.x0 - 0.4, h - 0.2, z0, F.x1 + 0.4, h + 0.5, z1 + 6.0]);
    },

    /* ---------------------------------------------------------------- the ground crew, the fuel truck, the GPU, the car */
    // a person mesh's vertex colours are (linear) copies of its outfit's hex colours: swap some of them on a private copy
    recolor(rig, pairs) {
      const T = this.H.T; if (!rig.mesh || !rig.mesh.geometry.attributes.color) return null;
      const g = rig.mesh.geometry.clone(), A = g.attributes.color.array;
      const sw = pairs.map(([a, b]) => { const ra = new T.Color(a), rb = new T.Color(b); return [ra, ra.clone().convertSRGBToLinear(), rb, rb.clone().convertSRGBToLinear()]; });
      const near = (i, c) => Math.abs(A[i] - c.r) + Math.abs(A[i + 1] - c.g) + Math.abs(A[i + 2] - c.b) < 0.004;
      for (let i = 0; i < A.length; i += 3) for (const [ra, la, rb, lb] of sw) {
        if (near(i, la)) { A[i] = lb.r; A[i + 1] = lb.g; A[i + 2] = lb.b; break; }
        if (near(i, ra)) { A[i] = rb.r; A[i + 1] = rb.g; A[i + 2] = rb.b; break; }
      }
      g.attributes.color.needsUpdate = true; rig.mesh.geometry = g; return g;
    },
    buildApronCrew(T) {
      const sc = this.scene, q = this.q, lo = q === 'low', hi = q === 'high', J = this.C.J, X = this.crewX = {};
      /* -- the people: the captain at the stairs, the marshaller ahead of the nose (lit wands), the fueller at the wing,
            a handler loading the last bags at the aft baggage door -- */
      const npc = (key, seed, pairs, x, z, h) => {
        let rig = null; try { rig = HModels.person('civ', { seed }); } catch (e) { console.error(e); return null; }
        const o = rig.outfit || {}, P = [];
        for (const [part, hex] of pairs) { const from = o[part]; if (from === undefined || from === null || from === o.skin) continue; if (!P.some(p => p[0] === from)) P.push([from, hex]); }
        const geo = P.length ? this.recolor(rig, P) : null;
        rig.group.traverse(m => { if (m.isMesh && m !== rig.shadow) m.layers.enable(LAYER); });
        if (rig.mesh) { rig.mesh.castShadow = !lo; rig.mesh.receiveShadow = true; }
        sc.add(rig.group);
        const n = { key, rig, x, z, h, y: 0, at: Math.random() * 3, talkT: 0, sig: 'idle', geo, vis: true };
        this._extra.push({ rig, geo }); X[key] = n; return n;
      };
      const SD = this.C.NPC_SEEDS;
      npc('pilot', SD.pilot, [['top', '#f2f2ef'], ['sleeve', '#f2f2ef'], ['pants', '#14161b'], ['thighLow', '#14161b'], ['shin', '#14161b'], ['shoes', '#0a0a0b'], ['stripe', '#f2f2ef']], 8.75, -3.75, Math.PI);
      const mr = npc('marsh', SD.marsh, [['top', '#c9f526'], ['sleeve', '#c9f526'], ['pants', '#1b2130'], ['thighLow', '#1b2130'], ['shin', '#1b2130'], ['stripe', '#e8ecef']], 22.5, 0.0, -Math.PI / 2);
      npc('fuel', SD.fuel, [['top', '#22457e'], ['sleeve', '#22457e'], ['pants', '#22457e'], ['thighLow', '#22457e'], ['shin', '#22457e'], ['stripe', '#c9f526']], -2.75, 11.0, -Math.PI / 2);
      npc('loader', SD.loader, [['top', '#c9f526'], ['sleeve', '#2b2f38'], ['pants', '#2b2f38'], ['thighLow', '#2b2f38'], ['shin', '#2b2f38']], -7.7, -2.25, 0);
      // the marshaller's lit wands (in the hands, along the forearms)
      if (mr) {
        const BN = HModels.BONES || { fArmL: 5, fArmR: 7 }, wm = K.basic({ color: '#ff8a2a' }); wm.color.multiplyScalar(5); const gm = K.basic({ color: '#111111' });
        mr.wands = [];
        for (const b of [BN.fArmL, BN.fArmR]) { const bone = mr.rig.bones && mr.rig.bones[b]; if (!bone) continue;
          const w = new T.Mesh(new T.CylinderGeometry(0.024, 0.02, 0.42, 10), wm); w.position.set(0, -0.52, 0.02); w.userData.vlOwn = true; w.layers.enable(LAYER); bone.add(w);
          const hd = new T.Mesh(new T.CylinderGeometry(0.026, 0.026, 0.12, 10), gm); hd.position.set(0, -0.27, 0.02); hd.userData.vlOwn = true; bone.add(hd); mr.wands.push(w); }
      }
      // the loader's suitcase (in front of him, both hands)
      if (X.loader) { const bag = new T.Mesh(this.rbox(T, 0.48, 0.7, 0.26, 0.04, 2), K.std({ color: '#2a2622', map: 'leather', tile: 0.5, rough: 0.45, vc: false })); bag.position.set(0.0, 0.98, 0.32); bag.rotation.y = 0.1; bag.userData.vlOwn = true; bag.layers.enable(LAYER); bag.castShadow = !lo; X.loader.rig.group.add(bag); X.loader.bag = bag; }
      /* -- the fuel truck: a white cab, a polished tank, a hose reel at the back, an amber beacon -- */
      const tr = new T.Group(); tr.position.set(3.0, 0, 15.8); sc.add(tr); this.truck = tr;
      const B = K.builder();
      B.box('chassis', -4.5, 0.55, -1.05, 4.5, 0.92, 1.05, {});
      // the cab: a rounded side profile (sloped windscreen) extruded across the truck, bevelled edges
      { const sh = new T.Shape(); sh.moveTo(2.55, 0.92); sh.lineTo(4.66, 0.92); sh.lineTo(4.66, 1.72); sh.lineTo(4.42, 2.74); sh.quadraticCurveTo(4.38, 2.95, 4.12, 2.95); sh.lineTo(2.78, 2.95); sh.quadraticCurveTo(2.55, 2.95, 2.55, 2.72); sh.lineTo(2.55, 0.92);
        const g = new T.ExtrudeGeometry(sh, { depth: 2.38, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 8 }); g.translate(0, 0, -1.19); B.geo('cab', g, [0, 0, 0], {}); g.dispose(); }
      B.box('cabBand', 2.48, 1.25, -1.262, 4.735, 1.52, 1.262, {});
      { const g = new T.BoxGeometry(0.03, 1.0, 2.22); B.geo('glass', g, [4.565, 2.25, 0, 0, 0, 0.233], {}); g.dispose(); }
      for (const s of [-1, 1]) B.box('glass', 3.0, 1.84, s * 1.258 - 0.012, 4.22, 2.72, s * 1.258 + 0.012, {});
      for (const s of [-1, 1]) B.box('glass', 2.62, 1.84, s * 1.258 - 0.012, 2.9, 2.72, s * 1.258 + 0.012, {});
      B.box('grille', 4.7, 0.98, -0.62, 4.74, 1.2, 0.62, {});
      B.box('bumper', 4.64, 0.55, -1.22, 4.84, 0.9, 1.22, {});
      for (const s of [-1, 1]) { B.box('head', 4.72, 1.0, s * 0.72 - 0.17, 4.75, 1.2, s * 0.72 + 0.17, {}); B.box('tail', -4.78, 0.72, s * 1.02 - 0.12, -4.75, 0.92, s * 1.02 + 0.12, {}); B.box('amberL', 4.72, 1.0, s * 1.02 - 0.06, 4.75, 1.2, s * 1.02 + 0.06, {}); }
      for (const s of [-1, 1]) { B.box('mirror', 4.55, 2.0, s * 1.52 - 0.04, 4.62, 2.5, s * 1.52 + 0.04, {}); B.box('chassis', 4.4, 2.3, s * 1.3 - 0.02, 4.58, 2.34, s * 1.5, {}); }
      for (const [x, s] of [[3.4, 1], [3.4, -1], [-2.5, 1], [-2.5, -1]]) B.box('chassis', x - (x > 0 ? 0.62 : 1.25), 1.06, s * 1.22 - (s > 0 ? 0.42 : 0.04) * 1, x + (x > 0 ? 0.62 : 1.25), 1.1, s * 1.22 + (s > 0 ? 0.04 : 0.42), {});
      { const g = new T.CylinderGeometry(1.08, 1.08, 6.4, 40, 1); g.rotateZ(Math.PI / 2); B.geo('tank', g, [-1.0, 2.05, 0], { uvs: [3, 1] }); g.dispose();
        for (const x of [-4.2, -2.6, -1.0, 0.6, 2.2]) { const r = new T.CylinderGeometry(1.1, 1.1, 0.08, 40, 1, true); r.rotateZ(Math.PI / 2); B.geo('band', r, [x, 2.05, 0], {}); r.dispose(); }
        for (const x of [-4.2, 2.2]) { const c = new T.SphereGeometry(1.08, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(1, 0.18, 1); c.rotateZ(x < 0 ? Math.PI / 2 : -Math.PI / 2); B.geo('tank', c, [x, 2.05, 0], {}); c.dispose(); } }
      B.box('chassis', -4.75, 0.6, -1.2, -4.2, 2.3, 1.2, {}); // the rear cabinet
      { const g = new T.CylinderGeometry(0.5, 0.5, 0.9, 28); g.rotateX(Math.PI / 2); B.geo('reel', g, [-4.5, 1.55, 0.6], {}); g.dispose(); }
      B.box('rail', -4.3, 3.12, -0.9, 2.1, 3.16, -0.86, {}); B.box('rail', -4.3, 3.12, 0.86, 2.1, 3.16, 0.9, {});
      for (const x of [-4, -2, 0, 2]) for (const s of [-1, 1]) B.box('rail', x - 0.02, 3.0, s * 0.88 - 0.02, x + 0.02, 3.15, s * 0.88 + 0.02, {});
      for (const [x, s] of [[3.4, 1], [3.4, -1], [-1.9, 1], [-1.9, -1], [-3.1, 1], [-3.1, -1]]) { const g = new T.CylinderGeometry(0.52, 0.52, 0.36, 24); g.rotateX(Math.PI / 2); B.geo('tire', g, [x, 0.52, s * 0.98], {}); g.dispose(); const h = new T.CylinderGeometry(0.28, 0.28, 0.38, 16); h.rotateX(Math.PI / 2); B.geo('hub', h, [x, 0.52, s * 0.98], {}); h.dispose(); }
      for (const s of [-1, 1]) B.box('chassis', 2.4, 0.95, s * 1.2 - 0.05, 3.9, 1.05, s * 1.2 + 0.05, {});
      const trM = {
        chassis: K.std({ color: '#2a2c30', rough: 0.6, metal: 0.4 }), cab: K.std({ phys: true, color: '#d9d7d1', rough: 0.38, cc: 1, ccr: 0.12 }), cabBand: K.std({ color: '#1c4f9c', rough: 0.4 }),
        glass: K.std({ color: '#0b0e12', rough: 0.05, metal: 0.5, envI: 1.6 }), grille: K.std({ color: '#121314', rough: 0.4, metal: 0.6 }),
        bumper: K.std({ color: '#1b1c1e', rough: 0.55, metal: 0.2 }), mirror: K.std({ color: '#151618', rough: 0.3, metal: 0.4 }),
        head: K.std({ color: '#fffdf4', emissive: '#fff3d6', emI: 1.6 }), tail: K.std({ color: '#5a0a0a', emissive: '#ff2a1a', emI: 0.9 }), amberL: K.std({ color: '#6a3a00', emissive: '#ff9a1a', emI: 0.5 }),
        tank: K.std({ color: '#b9bec4', rough: 0.34, metal: 0.9, envI: 0.9 }), band: K.std({ color: '#8f959c', rough: 0.35, metal: 1 }), reel: K.std({ color: '#d14a2a', rough: 0.5 }),
        rail: K.std({ color: '#d7c43b', rough: 0.5, metal: 0.3 }), tire: K.std({ color: '#141414', rough: 0.9 }), hub: K.std({ color: '#a9adb2', rough: 0.3, metal: 1 }),
      };
      const tro = B.finish(tr, trM); for (const k in tro) tro[k].layers.enable(LAYER);
      // the tank's markings and the amber beacon
      const decal = K.ctex(1024, 256, (c, im, W, H2) => { c.clearRect(0, 0, W, H2); c.fillStyle = '#c81d25'; c.font = '900 120px "Arial Narrow", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('JET A-1', W * 0.36, H2 * 0.5);
        c.fillStyle = '#1b1b1b'; c.font = '700 44px Arial, sans-serif'; c.fillText('FLAMMABLE · NO SMOKING', W * 0.36, H2 * 0.86); c.fillStyle = '#c81d25'; c.fillRect(W * 0.72, H2 * 0.22, W * 0.2, H2 * 0.56); c.fillStyle = '#fff'; c.font = '900 70px Arial'; c.fillText('1863', W * 0.82, H2 * 0.52); }, { clamp: true });
      decal.repeat.set(1, 1);
      { const m = new T.MeshStandardMaterial({ map: decal, transparent: true, roughness: 0.3, metalness: 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); m.userData.lin = true;
        for (const s of [-1, 1]) { const me = new T.Mesh(new T.CylinderGeometry(1.085, 1.085, 4.6, 24, 1, true, s > 0 ? Math.PI / 2 - 0.5 : -Math.PI / 2 - 0.5, 1.0).rotateZ(Math.PI / 2), m); me.position.set(-1.0, 2.05, 0); me.userData.vlOwn = true; tr.add(me); if (s < 0) me.scale.set(-1, 1, 1); } }
      const bea = new T.Mesh(new T.CylinderGeometry(0.11, 0.12, 0.16, 16), K.basic({ color: '#ff9a1a' })); bea.position.set(3.6, 3.03, 0); bea.userData.vlOwn = true; bea.layers.enable(LAYER); tr.add(bea); this.truckBeacon = bea; bea.userData.base = bea.material.color.clone();
      // the hose: from the reel, along the wet concrete, up to the wing's refuel panel
      { const pts = [[-1.95, 1.42, 16.4], [-2.3, 0.4, 16.25], [-2.4, 0.04, 14.6], [-2.6, 0.04, 12.4], [-2.85, 0.28, 11.5], [-3.0, 1.15, 11.16], [-3.22, 1.82, 11.06], [-3.4, 2.07, 11.0]].map(p => new T.Vector3(p[0], p[1], p[2]));
        const cv = new T.CatmullRomCurve3(pts); const g = new T.TubeGeometry(cv, 90, 0.045, 8, false);
        const hm = new T.Mesh(g, K.std({ color: '#141416', rough: 0.35, vc: false })); hm.userData.vlOwn = true; hm.castShadow = !lo; hm.layers.enable(LAYER); sc.add(hm); this.hose = hm; }
      /* -- the ground power unit (cable to the nose), cones, chocks, the baggage cart, the red carpet, the crew's car -- */
      const G = K.builder();
      G.box('gpu', 14.0, 0.25, 3.0, 15.7, 1.35, 4.2, {}); G.box('gpuTop', 13.95, 1.35, 2.95, 15.75, 1.42, 4.25, {}); G.box('gpuDark', 14.3, 0.45, 2.98, 15.4, 1.1, 3.0, {});
      for (const [x, z] of [[14.2, 3.1], [15.5, 3.1], [14.2, 4.1], [15.5, 4.1]]) { const g = new T.CylinderGeometry(0.17, 0.17, 0.12, 14); g.rotateX(Math.PI / 2); G.geo('tire', g, [x, 0.17, z], {}); g.dispose(); }
      const cone = (x, z) => { const g = new T.ConeGeometry(0.17, 0.7, 18, 1, true); G.geo('cone', g, [x, 0.38, z], {}); g.dispose(); G.box('coneBase', x - 0.21, 0, z - 0.21, x + 0.21, 0.04, z + 0.21, {});
        for (const y of [0.42, 0.56]) { const b = new T.CylinderGeometry(0.17 * (1 - (y - 0.03) / 0.7) + 0.003, 0.17 * (1 - (y - 0.1) / 0.7) + 0.003, 0.07, 18, 1, true); G.geo('coneBand', b, [x, y - 0.035, z], {}); b.dispose(); } };
      for (const [x, z] of [[-6.6, 15.1], [-6.6, -15.1], [-16.6, 0.0], [17.0, 2.6], [17.0, -2.6], [-7.6, 4.3], [-7.6, -4.3]]) cone(x, z);
      const chock = (x, z) => G.box('chock', x - 0.14, 0, z - 0.22, x + 0.14, 0.18, z + 0.22, {});
      for (const s of [-1, 1]) { chock(J.main + 0.68, s * J.track); chock(J.main - 0.68, s * J.track); } chock(J.noseGear + 0.52, 0); chock(J.noseGear - 0.52, 0);
      // baggage cart + bags
      G.box('cart', -11.6, 0.32, -6.4, -8.8, 0.42, -4.9, {}); for (const [x, z] of [[-11.4, -6.3], [-9.0, -6.3], [-11.4, -5.0], [-9.0, -5.0]]) { const g = new T.CylinderGeometry(0.16, 0.16, 0.1, 12); g.rotateX(Math.PI / 2); G.geo('tire', g, [x, 0.16, z], {}); g.dispose(); }
      for (const [x, z] of [[-11.6, -6.4], [-11.6, -4.9]]) G.box('cartRail', x, 0.42, z - 0.02, x + 0.04, 1.2, z + 0.02, {}); G.box('cartRail', -11.6, 1.16, -6.4, -11.56, 1.2, -4.9, {}); G.box('cartRail', -8.8, 0.42, -5.65, -7.6, 0.46, -5.61, {});
      const bags = [[-11.2, -6.1, 0.75, 0.5, 0.28, '#1d1c1a'], [-10.4, -6.0, 0.7, 0.48, 0.26, '#3a2b20'], [-9.5, -6.05, 0.62, 0.42, 0.25, '#1d1c1a'], [-10.9, -5.25, 0.46, 0.66, 0.24, '#9a7b55'], [-10.0, -5.3, 0.52, 0.72, 0.27, '#1d1c1a'], [-9.25, -5.25, 0.34, 0.52, 0.2, '#5a1d1d']];
      const bagM = {}; bags.forEach(([x, z, w, h, d, col], i) => { const key = 'bag' + i; bagM[key] = K.std({ color: col, map: 'leather', tile: 0.5, rough: 0.5 }); const g = this.rbox(T, w, h, d, 0.035, 2); G.geo(key, g, [x, 0.42 + h / 2, z, 0.2 * (i % 3 - 1), 0, 0], {}); g.dispose(); });
      // the red carpet from the stairs toward the terminal
      G.box('carpet', C_STAIR_X - 0.55, 0.0, -9.6, C_STAIR_X + 0.55, 0.014, -3.05, {});
      for (const s of [-1, 1]) G.box('carpetEdge', C_STAIR_X + s * 0.55 - 0.035, 0.0, -9.6, C_STAIR_X + s * 0.55 + 0.035, 0.016, -3.05, {});
      // the GPU's cable
      const gm = { gpu: K.std({ color: '#e8e6e1', rough: 0.45, phys: true, cc: 0.6 }), gpuTop: K.std({ color: '#1d4f9c', rough: 0.4 }), gpuDark: K.std({ color: '#26282c', rough: 0.5 }), tire: K.std({ color: '#141414', rough: 0.9 }),
        cone: K.std({ color: '#ff5a14', rough: 0.55, side: 2 }), coneBand: K.std({ color: '#f4f4f0', rough: 0.25, emissive: '#ffffff', emI: 0.06 }), coneBase: K.std({ color: '#1a1a1a', rough: 0.8 }),
        chock: K.std({ color: '#e7c21a', rough: 0.6 }), cart: K.std({ color: '#3a3d42', rough: 0.5, metal: 0.6 }), cartRail: K.std({ color: '#c9ccd0', rough: 0.3, metal: 1 }),
        carpet: K.std({ color: '#5e0c14', rough: 0.95 }), carpetEdge: K.std({ color: '#b58a3a', rough: 0.4, metal: 0.8 }) };
      Object.assign(gm, bagM);
      const go = G.finish(sc, gm); for (const k in go) go[k].layers.enable(LAYER);
      { const cv = new T.CatmullRomCurve3([[14.0, 0.9, 3.4], [13.6, 0.3, 3.0], [13.2, 0.03, 2.2], [12.9, 0.03, 1.2], [12.85, 0.5, 0.75], [12.8, 1.02, 0.72]].map(p => new T.Vector3(p[0], p[1], p[2])));
        const hm = new T.Mesh(new T.TubeGeometry(cv, 40, 0.03, 6, false), K.std({ color: '#121214', rough: 0.4, vc: false })); hm.userData.vlOwn = true; hm.layers.enable(LAYER); sc.add(hm); this.gpuCable = hm; }
      // the crew's car, parked by the terminal
      try { const car = HModels.car('lux', {}); car.group.position.set(-9.5, 0, -28.6); car.group.rotation.y = Math.PI / 2; car.group.traverse(m => { if (m.isMesh) { m.layers.enable(LAYER); m.castShadow = !lo; } }); sc.add(car.group); this._extra.push({ car }); this.car = car;
        this.W.boxes.push([-12.1, -29.6, -6.9, -27.6]); } catch (e) { console.error(e); }
      // collisions: the truck, the GPU, the cart, cones
      this.W.boxes.push([tr.position.x - 4.8, tr.position.z - 1.3, tr.position.x + 4.7, tr.position.z + 1.3], [13.9, 2.9, 15.8, 4.3], [-11.7, -6.5, -8.7, -4.8]);
    },

    /* ---------------------------------------------------------------- lights */
    lightRig(T) {
      const H = this.H, sc = this.scene, q = this.q, hi = q === 'high', lo = q === 'low', J = this.C.J, jb = this.jet.body, L = this.L = { all: [] };
      this._realPrev = null;
      if (window.HReal) { try { this._realPrev = HReal.on ? HReal.preset : null; HReal.enable(H, 'interior'); this._real = true; } catch (e) { console.error(e); this._real = false; } }
      const add = (l, modes, par) => { l.userData.modes = modes; l.userData.I = l.intensity; (par || sc).add(l); l.layers.enable(LAYER); L.all.push(l); return l; };
      // the moon (cool, dim) and the sky / city bounce
      const md = this.mDir; L.moon = add(new T.DirectionalLight(K.lin('#9fb0e0').getHex(), 0.12), 'acf'); L.moon.position.set(md.x * 300, md.y * 300, md.z * 300); L.moon.target.position.set(0, 0, 0); sc.add(L.moon.target);
      L.hemi = add(new T.HemisphereLight(K.lin('#2c3866').getHex(), K.lin('#20160e').getHex(), 0.24), 'acf');
      // the apron floods: LED panels on 23 m masts. The key (behind the terminal's east end) throws the jet's shadow
      const spot = (key, from, to, hex, I, dist, ang, pen, modes) => { const s = new T.SpotLight(K.lin(hex).getHex(), I, dist, ang, pen, 1.1); s.position.set(from[0], from[1], from[2]); s.target.position.set(to[0], to[1], to[2]); sc.add(s.target); L[key] = add(s, modes); return s; };
      spot('key', [35, 23.0, -30], [2, 0, -3], '#f1f4fb', 1.3, 130, 0.56, 0.5, 'acf');
      if (!lo) spot('fill', [-45, 23.0, 30], [-2, 0, 3], '#eef2ff', 0.7, 130, 0.58, 0.55, 'a');
      if (hi) spot('fill2', [-40, 23.0, -30], [-8, 0, -6], '#f1f4ff', 0.5, 120, 0.6, 0.55, 'a');
      this._shadow = null;
      if (!lo) { try { if (window.HReal && HReal.shadowLight) this._shadow = HReal.shadowLight(L.key, { size: hi ? 2048 : 1024, near: 18, far: 110, bias: -0.00025, normalBias: 0.025, radius: 2.5 });
        else { L.key.castShadow = true; L.key.shadow.mapSize.set(1024, 1024); L.key.shadow.camera.near = 18; L.key.shadow.camera.far = 110; this._smPrev = H.renderer.shadowMap.enabled; H.renderer.shadowMap.enabled = true; } } catch (e) { console.error(e); } }
      const pl = (key, hex, x, y, z, I, dist, tiers, modes, par) => { if (tiers.indexOf(q[0]) < 0) return null; const l = new T.PointLight(K.lin(hex).getHex(), I, dist, 2); l.position.set(x, y, z); L[key] = add(l, modes, par); return l; };
      // the terminal's canopy (warm), the hangar (cool, spilling out of its open door)
      pl('fbo', '#ffd0a0', 7.5, 6.4, -30.8, 1.5, 15, 'hml', 'a');
      pl('fbo2', '#ffd0a0', -9.0, 6.4, -30.8, 1.2, 14, 'h', 'a');
      pl('hangar', '#e2eaff', -70, 9, -46, 2.0, 46, 'h', 'a');
      // the airstair (its own LED treads + the cabin's light spilling out of the door)
      pl('stair', '#ffe0b4', C_STAIR_X, 0.9, -3.5, 0.55, 4.2, 'h', 'a');
      pl('door', '#ffd4a6', C_STAIR_X, J.F + 1.3, -0.45, 1.1, 6.5, 'hml', 'a', jb);
      // the cabin (inside the jet: these move with it)
      pl('cab1', '#ffd8b0', 6.6, J.F + 1.55, 0, 0.95, 4.6, 'hml', 'cf', jb);
      pl('cab2', '#ffd8b0', 3.2, J.F + 1.55, 0, 0.9, 4.6, 'hm', 'cf', jb);
      pl('cab3', '#ffd8b0', 0.3, J.F + 1.55, 0, 0.8, 4.4, 'h', 'cf', jb);
      // the red beacon under the belly (it paints the wet concrete red with each flash), the fuel truck's amber beacon
      pl('beacon', '#ff2414', 0.6, 0.4, 0, 0.0, 10, 'hm', 'af', jb);
      pl('amber', '#ffa236', this.truck.position.x + 3.6, 3.4, this.truck.position.z, 0.0, 11, 'h', 'a');
      // the taxi / landing light (a spot on the nose leg) and the film's key light (placed per shot)
      if (!lo) { const s = new T.SpotLight(K.lin('#fff2dc').getHex(), 0, 160, 0.3, 0.6, 1.0); s.position.set(J.noseGear + 0.3, 0.85, 0); s.target.position.set(J.noseGear + 40, -1.5, 0); jb.add(s.target); L.taxi = add(s, 'f', jb); }
      pl('film', '#c9d5ff', 0, 30, 0, 0.0, 90, 'hml', 'f');
      // the room probes: the cabin's own (warm, leather + walnut) and the apron's (the jet's clear coat reflects the floods)
      this._probe = null; this._probeC = null; this._probeT = 0.7; this._probeT2 = 3.2;
      this.setLights('a');
    },
    setLights(mode) {
      const L = this.L; if (!L || this._lmode === mode) return; this._lmode = mode;
      for (const l of L.all) l.visible = l.userData.modes.indexOf(mode) >= 0;
      if (L.moon) L.moon.intensity = mode === 'f' ? 0.36 : 0.12; if (L.hemi) L.hemi.intensity = mode === 'f' ? 0.34 : 0.24;
    },
    probe() {
      const T = this.H.T, J = this.jet; if (!window.HReal || !HReal.room || !J) return;
      try {
        // 1) the cabin: captured from the aisle, applied to the cabin's own materials only
        if (this._probeC) this._probeC.update(); else this._probeC = HReal.room(this.scene, { probe: new T.Vector3(5.0, this.C.J.F + 1.2, 0), size: 4, far: 60, intensity: 1, res: this.q === 'high' ? 128 : 64 });
        const ce = this._probeC.env, cm = [J.mats.lining]; for (const k in J.mats.cab || {}) cm.push(J.mats.cab[k]);
        for (const m of cm) if (m && m.isMeshStandardMaterial && m.envMap !== ce) { m.envMap = ce; m.needsUpdate = true; }
        this.scene.environment = null;
        // 2) the apron, without the jet (it must not reflect itself)
        const vis = J.root.visible; J.root.visible = false;
        if (this._probe) this._probe.update(); else this._probe = HReal.room(this.scene, { probe: new T.Vector3(4, 3.2, -15), size: 60, far: 4000, intensity: 0.75 });
        J.root.visible = vis;
      } catch (e) { console.error(e); }
    },
    lightTick(dt) {
      const L = this.L, S = this.S, J = this.jet; if (!L) return;
      const t = S.t;
      if (this._probeT > 0) { this._probeT -= dt; if (this._probeT <= 0) this.probe(); }
      if (this._probeT2 > 0) { this._probeT2 -= dt; if (this._probeT2 <= 0) this.probe(); }
      // the beacon light flashes with the lamp (phase 0.5 = the lower one)
      if (L.beacon) { const p = (t * 0.9 + 0.5) % 1; L.beacon.intensity = 2.6 * J.beacon * sstep(0, 0.04, p) * (1 - sstep(0.08, 0.2, p)); }
      if (L.amber || this.truckBeacon) { const a = Math.pow(Math.max(0, Math.cos(t * 5.2)), 6); if (L.amber) L.amber.intensity = 1.5 * a; if (this.truckBeacon) this.truckBeacon.material.color.copy(this.truckBeacon.userData.base).multiplyScalar(0.25 + a * 5); }
      if (L.taxi) L.taxi.intensity = 9 * Math.max(J.taxi * 0.55, J.land);
      // point sprites scale with the drawing buffer
      const r = this.H.renderer, hgt = r.domElement.height || 540, px = clamp(hgt / 720, 0.6, 3);
      for (const m of [this.fieldLights && this.fieldLights.material, this.city && this.city.material, J && J.lamps.material]) if (m && m.uniforms.uPx) m.uniforms.uPx.value = px;
    },
    lightRigOff() {
      if (this._shadow) { try { this._shadow.release(); } catch (e) {} this._shadow = null; }
      if (this._smPrev !== undefined) { this.H.renderer.shadowMap.enabled = this._smPrev; this._smPrev = undefined; }
      for (const p of [this._probeC, this._probe]) if (p) { try { p.dispose(); } catch (e) {} }
      this._probe = this._probeC = null;
      if (window.HReal && this._real) { try { HReal.cine(); if (this._realPrev) HReal.enable(this.H, this._realPrev); else HReal.disable(); } catch (e) { console.error(e); } }
      this._real = false; this._realPrev = null; this._lmode = null;
      this.L = null;
    },

    /* ---------------------------------------------------------------- the wet apron's planar reflection (layer 3 only) */
    reflSetup(T) {
      const H = this.H, r = H.renderer; this._refl = null;
      if (this.q === 'low') { this.uRK.value = 0; return; }
      const gl2 = !!(r.capabilities && r.capabilities.isWebGL2);
      const rt = new T.WebGLRenderTarget(4, 4, { type: H.hdrType || T.UnsignedByteType, minFilter: gl2 ? T.LinearMipmapLinearFilter : T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: true });
      rt.texture.generateMipmaps = gl2;
      const cam = new T.PerspectiveCamera(); cam.layers.set(LAYER);
      this._refl = { rt, cam, scale: this.q === 'high' ? 0.5 : 0.36, sz: new T.Vector2(), n: new T.Vector3(0, 1, 0), mp: new T.Vector3(0, 0, 0), cp: new T.Vector3(), rot: new T.Matrix4(), look: new T.Vector3(), view: new T.Vector3(), tgt: new T.Vector3(), plane: new T.Plane(), clip: new T.Vector4(), qq: new T.Vector4() };
      this.uRT.value = rt.texture; this.uRK.value = 1;
    },
    reflRender(c) {
      const R = this._refl; if (!R || !this.scene) return;
      if (this.camIn) return; // inside the cabin nothing wet is in view
      const r = this.H.renderer, v = R, rc = R.cam;
      r.getDrawingBufferSize(v.sz); const w = Math.max(64, Math.round(v.sz.x * R.scale)), h = Math.max(36, Math.round(v.sz.y * R.scale));
      if (R.rt.width !== w || R.rt.height !== h) R.rt.setSize(w, h);
      c.updateMatrixWorld(); v.cp.setFromMatrixPosition(c.matrixWorld);
      if (v.cp.y < 0.05) return;
      v.mp.set(v.cp.x, 0, v.cp.z);
      v.view.subVectors(v.mp, v.cp); v.view.reflect(v.n).negate(); v.view.add(v.mp);
      v.rot.extractRotation(c.matrixWorld); v.look.set(0, 0, -1).applyMatrix4(v.rot).add(v.cp);
      v.tgt.subVectors(v.mp, v.look); v.tgt.reflect(v.n).negate(); v.tgt.add(v.mp);
      rc.position.copy(v.view); rc.up.set(0, 1, 0).applyMatrix4(v.rot).reflect(v.n); rc.lookAt(v.tgt);
      rc.near = c.near; rc.far = c.far; rc.updateMatrixWorld(); rc.projectionMatrix.copy(c.projectionMatrix); rc.matrixWorldInverse.copy(rc.matrixWorld).invert();
      const M = this.uRM.value; M.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); M.multiply(rc.projectionMatrix); M.multiply(rc.matrixWorldInverse);
      // an oblique near plane on the water line: nothing under the ground ends up in the reflection
      v.plane.setFromNormalAndCoplanarPoint(v.n, v.mp); v.plane.applyMatrix4(rc.matrixWorldInverse);
      v.clip.set(v.plane.normal.x, v.plane.normal.y, v.plane.normal.z, v.plane.constant);
      const P = rc.projectionMatrix.elements;
      v.qq.x = (Math.sign(v.clip.x) + P[8]) / P[0]; v.qq.y = (Math.sign(v.clip.y) + P[9]) / P[5]; v.qq.z = -1.0; v.qq.w = (1.0 + P[10]) / P[14];
      v.clip.multiplyScalar(2.0 / v.clip.dot(v.qq));
      P[2] = v.clip.x; P[6] = v.clip.y; P[10] = v.clip.z + 1.0 - 0.003; P[14] = v.clip.w;
      rc.projectionMatrixInverse.copy(rc.projectionMatrix).invert();
      const prt = r.getRenderTarget(), sm = r.shadowMap.autoUpdate, ac = r.autoClear;
      r.shadowMap.autoUpdate = false; r.autoClear = true;
      try { r.setRenderTarget(R.rt); r.clear(); r.render(this.scene, rc); } catch (e) { console.error(e); this._refl = null; this.uRK.value = 0; }
      r.setRenderTarget(prt); r.shadowMap.autoUpdate = sm; r.autoClear = ac;
    },
    reflOff() {
      const R = this._refl; if (R) { try { R.rt.dispose(); } catch (e) {} } this._refl = null;
    },

    /* ---------------------------------------------------------------- the jet's moving parts, the crew on the apron */
    jetTick(dt) {
      const J = this.jet; if (!J) return; const t = this.S.t, C = this.C;
      // the airstair door (it takes a real ~6 s; the steps fold into the door as it rises)
      const dr = J.doorT > J.door ? 0.3 : 0.17; J.door = J.doorT > J.door ? Math.min(J.doorT, J.door + dr * dt) : Math.max(J.doorT, J.door - dr * dt);
      const de = J.door * J.door * (3 - 2 * J.door);
      J.doorG.rotation.x = -J.OPEN * de;
      const fold = sstep(0.1, 0.8, de); J.stairs.scale.set(1, Math.max(0.02, fold), Math.max(0.02, fold)); J.stairs.visible = de > 0.025;
      // the engines spool up slowly (~20 s to take-off thrust) and wind down slower
      const sr = J.spoolT > J.spool ? 0.09 : 0.06; J.spool = J.spoolT > J.spool ? Math.min(J.spoolT, J.spool + sr * dt) : Math.max(J.spoolT, J.spool - sr * dt);
      J.fan += (J.spool * 26 + (J.spool > 0 ? 1.5 : 0)) * dt * (J.spool > 0.01 ? 1 : 0);
      for (let i = 0; i < J.fans.length; i++) J.fans[i].rotation.x = J.fan * (i % 2 ? 1 : 1);
      // the landing gear (nose forward, mains inward), the wheels roll with the ground speed
      const gr = 0.32; J.gear = J.gearT === undefined ? J.gear : J.gearT > J.gear ? Math.min(J.gearT, J.gear + gr * dt) : Math.max(J.gearT, J.gear - gr * dt);
      const ge = J.gear * J.gear * (3 - 2 * J.gear);
      if (J.y < 0.08) J.wheel += J.spd * dt;
      for (const g of J.gearG) {
        const k = g.userData.kind; if (k === 'nose') { g.rotation.z = (1 - ge) * 1.62; g.rotation.y = J.steer || 0; } else g.rotation.x = k * (1 - ge) * 1.55;
        g.visible = ge > 0.02;
        const rr = k === 'nose' ? 0.33 : 0.5; for (const w of g.userData.wheels) w.rotation.z = -J.wheel / rr;
      }
      // the whole aircraft: yaw, roll about its long axis, pitch about the main wheels
      J.root.rotation.order = 'YXZ'; J.root.position.set(J.x, J.y, J.z); J.root.rotation.set(J.roll, J.yaw, 0); J.pitchG.rotation.z = J.pitch;
      // lamps, lit windows, the logo light
      const u = J.lamps.material.uniforms; u.uOn.value.set(J.beacon, J.strobe, J.nav, J.taxi); u.uLand.value = J.land;
      J.mats.paint.emissiveIntensity = 0.85 * J.cabin;
      if (J.mats.fin) J.mats.fin.emissiveIntensity = 0.22 * (J.logo !== undefined ? J.logo : 1);
      J.mats.lamp.color.setRGB(1, 0.96, 0.9).multiplyScalar(0.2 + 7 * Math.max(J.taxi, J.land));
    },
    crewTick(dt) {
      const X = this.crewX; if (!X) return; const t = this.S.t, BN = HModels.BONES || { uArmL: 4, fArmL: 5, uArmR: 6, fArmR: 7, spine: 2, head: 3 };
      for (const k in X) {
        const n = X[k], r = n.rig; if (!r) continue;
        n.at += dt; if (n.talkT > 0) n.talkT -= dt;
        r.group.visible = n.vis !== false; if (!r.group.visible) continue;
        if (n.walkTo) { const dx = n.walkTo[0] - n.x, dz = n.walkTo[1] - n.z, d = Math.hypot(dx, dz); if (d > 0.05) { const s = Math.min(d, 1.3 * dt); n.x += dx / d * s; n.z += dz / d * s; n.h += wrapA(Math.atan2(dx, dz) - n.h) * Math.min(1, dt * 6); n.spd = 1.3; } else { n.spd = 0; n.walkTo = null; if (n.endH !== undefined) n.h = n.endH; } }
        r.group.position.set(n.x, n.y || 0, n.z); r.group.rotation.set(0, n.h, 0);
        try {
          if (n.spd > 0.2) { r.setPose('walk', n.at * 1.1, 1); continue; }
          if (k === 'loader') { r.setPose('idle', t + 1.3, 1); const B = r.bones; if (B) { B[BN.uArmL].rotation.set(-0.75, 0, 0.12); B[BN.uArmR].rotation.set(-0.75, 0, -0.12); B[BN.fArmL].rotation.x = -0.9; B[BN.fArmR].rotation.x = -0.9; B[BN.spine].rotation.x = 0.06; } continue; }
          r.setPose('idle', t + (k === 'pilot' ? 0.4 : 2.1), 1);
          const B = r.bones; if (!B) continue;
          if (k === 'marsh') {
            // standby: wands low and crossed; 'wave': the friendly overhead wave; 'ahead': come forward (both wands beckon up and back)
            const s = n.sig, w = Math.sin(t * (s === 'ahead' ? 4.2 : 6.0));
            if (s === 'ahead' || s === 'wave') { B[BN.uArmL].rotation.set(-0.1, 0, 1.45 + (s === 'wave' ? 0.65 : 0.1)); B[BN.uArmR].rotation.set(-0.1, 0, -1.45 - (s === 'wave' ? 0.65 : 0.1));
              B[BN.fArmL].rotation.set(0, 0, s === 'wave' ? 0.3 + 0.35 * w : 0.75 + 0.6 * w); B[BN.fArmR].rotation.set(0, 0, s === 'wave' ? -0.3 + 0.35 * w : -0.75 - 0.6 * w); }
            else if (s === 'turn') { B[BN.uArmR].rotation.set(0, 0, -1.5); B[BN.fArmR].rotation.set(0, 0, 0); B[BN.uArmL].rotation.set(-0.1, 0, 1.5); B[BN.fArmL].rotation.set(0, 0, 0.8 + 0.6 * w); }
            else { B[BN.uArmL].rotation.set(-0.35, 0, 0.12); B[BN.uArmR].rotation.set(-0.35, 0, -0.12); B[BN.fArmL].rotation.set(-0.5, 0, -0.35); B[BN.fArmR].rotation.set(-0.5, 0, 0.35); }
          } else if (k === 'fuel') {
            if (n.sig === 'reach') { B[BN.uArmR].rotation.set(-2.35, 0, -0.15); B[BN.fArmR].rotation.x = -0.25; B[BN.uArmL].rotation.set(-0.55, 0, 0.1); B[BN.fArmL].rotation.x = -1.1; B[BN.head].rotation.x = -0.35; }
          }
          if (n.talkT > 0) this.bl(r, 'talk', t, 0.9, Math.min(1, n.talkT * 2) * 0.8, 'upper');
          if (n.look && r.lookAt) { try { r.lookAt(n.look, 0.8); } catch (e) {} }
        } catch (e) {}
      }
    },

    /* ---------------------------------------------------------------- 1. the arrival: the crew walks out of the terminal */
    startArrive() {
      const C = this.C; this.phase = 'arrive'; this.camIn = false; this.setLights('a');
      for (const m of this.members) { const p = C.OUT[m.id]; m.x = p[0]; m.z = p[1]; m.y = 0; m.h = 0.08; m.spd = 0; m.seated = false; m.inJet = false; m.ghost = true; m.mark = null; m.hidden = false; }
      this.ar = { t: 0, li: 0, ci: -1, end: 24.5,
        lines: [[6.8, 'gefen', 'ai3_a1'], [10.8, 'nehorai', 'ai3_a2'], [13.6, 'gefen', 'ai3_a3'], [16.6, 'dolev', 'ai3_a4'], [19.6, 'gefen', 'ai3_a5'], [22.0, 'hadar', 'ai3_a6']],
        cuts: [0, 6.0, 13.0] };
      this.$.letterbox(true); this.$.skipShow(true); this.$.crewShow(false); this.$.tapOn(true);
      this.$.cardShow(t('ai3_where'), t('ai3_whereSub'), true);
      HHud.fade(1, 0); setTimeout(() => { if (this.active) HHud.fade(0, 1.8); }, 60);
      HHud.help(t('vl_helpScene')); HHud.setObjective('', []);
      const X = this.crewX; if (X.marsh) X.marsh.sig = 'idle'; if (X.fuel) X.fuel.sig = 'reach';
    },
    arriveTick(dt) {
      const A = this.ar, H = this.H, sp = this.T.fast ? 8 : 1; A.t += dt * sp;
      const adv = H.actionPressed() || this._tap; this._tap = false;
      if (adv && A.li < A.lines.length) { const nt = A.lines[A.li][0]; if (nt > A.t) A.t = nt; }
      let ci = 0; for (let i = 0; i < A.cuts.length; i++) if (A.t >= A.cuts[i]) ci = i;
      if (ci !== A.ci) { A.ci = ci; this.arriveCut(ci); }
      while (A.li < A.lines.length && A.t >= A.lines[A.li][0]) { const L = A.lines[A.li++]; this.say(L[1], L[2]); }
      if (A.t > 4.8) this.$.cardShow(null, null, false);
      for (const m of this.members) this.apronAI(m, dt * sp);
      if (A.t >= A.end) this.startWalk(false);
    },
    arriveCut(ci) {
      const C = this.C;
      if (ci === 0) this.shotTo('estab');
      else if (ci === 1) { for (const m of this.members) { const g = C.GATHER[m.id]; m.mark = [g[0], g[1]]; m.markSp = 1.3 + m.k * 0.03; } this.shotTo('fboDoor'); }
      else if (ci === 2) this.shotTo('walkJet');
    },
    // the crew members the player is not driving: walk to their mark, then stand around the stairs facing the player / the jet
    apronAI(m, dt) {
      if (m === this.cur() && this.phase === 'walk') return;
      if (m.mark) { const d = K.stepTo(this.W, m, m.mark[0], m.mark[1], m.markSp || 1.3, dt); if (d < 0.12 || m.stuck > 2.5) { m.mark = null; m.spd = 0; m.stuck = 0; } return; }
      m.spd = 0; const A = this.cur(), near = this.phase === 'walk' && A && A !== m && Math.hypot(A.x - m.x, A.z - m.z) < 4.5;
      const tx = near ? A.x : 9.78, tz = near ? A.z : -2.2, a = Math.atan2(tx - m.x, tz - m.z); m.h += wrapA(a - m.h) * Math.min(1, dt * 2.2);
      m.lookAtP = near ? this.headOf(A) : null;
    },

    /* ---------------------------------------------------------------- 2. on the apron: walk around, talk, board */
    startWalk(skipped) {
      const C = this.C, S = this.S, was = this.phase; this.phase = 'walk'; this.cshot = null; this.camIn = false; this.setLights('a');
      this.$.letterbox(false); this.$.skipShow(false); this.$.tapOn(false); this.$.crewShow(this.ownSwitch); this.$.cardShow(null, null, false); this.$.cur(this.curId);
      if (skipped) { this.$.say(null); this._subT = 0; for (const m of this.members) { const g = C.GATHER[m.id]; m.x = g[0]; m.z = g[1] - (m === this.cur() ? 4.5 : 0); m.y = 0; m.h = 0.2; m.mark = null; m.spd = 0; } HHud.fade(0, 0.5); }
      else if (was === 'arrive' && this._lastCam) this._camBlend = 1;
      for (const m of this.members) { m.ghost = m !== this.cur(); m.inJet = false; m.seated = false; }
      const A = this.cur(); this.fp = null; this.cp = null; this.H.cam.yaw = A.h; this._yaw = A.h; this.H.cam.pitch = 0.12;
      if (window.HReal && this._real) HReal.cine({ letterbox: 0 });
      HHud.help(t(Input.touchMode ? 'vl_helpT' : 'vl_help'));
      this._walkT = 0; this._seq = null; this._actBusy = false; S.act = null;
      this.objective();
    },
    walkTick(dt) {
      const H = this.H, S = this.S, A = this.cur(), C = this.C, X = this.crewX; this._walkT += dt;
      this.switchKeys();
      K.walk(this.W, A, dt, { yaw: this._yaw === undefined ? H.cam.yaw : this._yaw }, { walk: 1.55, run: 4.4 });
      // the nearest thing to do
      let best = null, bd = 1e9; for (const a of C.ACTS) { const d = Math.hypot(A.x - a[0], A.z - a[1]); if (d < a[2] && d < bd) { bd = d; best = a; } }
      S.act = best ? { kind: best[3], x: best[0], z: best[1] } : null;
      if (S.act && !this._actBusy) { HHud.prompt(Input.touchMode ? '' : 'E', t('ai3_p_' + S.act.kind)); if (H.actionPressed() || this._tap) { this._tap = false; this.act(S.act.kind); } }
      else HHud.prompt();
      this._tap = false;
      if (!this.active || this.phase !== 'walk') return;
      // a little scene (lines one after the other)
      const q = this._seq; if (q && (this._subT || 0) <= 0.05) { if (q.i < q.list.length) this.line(q.list[q.i++]); else { this._seq = null; this._actBusy = false; if (q.end) q.end(); } }
      if (X.marsh && X.marsh.sigT > 0) { X.marsh.sigT -= dt; if (X.marsh.sigT <= 0) X.marsh.sig = 'idle'; }
      for (const m of this.members) if (m !== A) this.apronAI(m, dt);
      for (const k in X) { const n = X[k]; n.look = Math.hypot(A.x - n.x, A.z - n.z) < 6 ? this.headOf(A) : null; }
      // nudges: the captain's warning about the wet stairs, then Yoav when it takes too long
      if (this._walkT > 4 && !S.said.ai3_wet && !this._actBusy && (this._subT || 0) <= 0) this.say('npc', 'ai3_wet', { name: 'ai3_n_pilot', col: '#9fd0ff', npc: X.pilot });
      if (this._walkT > 60 && !S.said.ai3_b_hurry && !this._actBusy && (this._subT || 0) <= 0) this.say('yoav', 'ai3_b_hurry');
    },
    line(L) { const who = L[0]; if (typeof who === 'string') this.say(who, L[1]); else this.say('npc', L[1], L[2]); },
    act(kind) {
      const S = this.S, A = this.cur(), X = this.crewX, id = A.id; HHud.prompt();
      if (S.talked.indexOf(kind) < 0) S.talked.push(kind);
      if (kind === 'board') { this.startBoard(); return; }
      const P = { name: 'ai3_n_pilot', col: '#9fd0ff', npc: X.pilot }, list = [];
      let face = null;
      if (kind === 'pilot') { face = X.pilot; if (id === 'gefen') list.push([X.pilot, 'ai3_pilot1', P], ['gefen', 'ai3_pilotG']); else list.push([X.pilot, 'ai3_pilot2', P], [X.pilot, 'ai3_pilotX', P]); }
      else if (kind === 'tail') { list.push([id, id === 'gefen' ? 'ai3_tail' : 'ai3_tailX']); A.gest = { p: 'point', t: 2.4, d: 2.4, mask: 'armR' }; }
      else if (kind === 'fuel') { face = X.fuel; list.push([id, 'ai3_fuel'], [X.fuel, 'ai3_fuelR', { name: 'ai3_n_fuel', col: '#8fb8ff', npc: X.fuel }]); }
      else if (kind === 'wave') { face = X.marsh; if (X.marsh) { X.marsh.sig = 'wave'; X.marsh.sigT = 4.2; } A.gest = { p: 'cheer', t: 2.6, d: 2.6, mask: 'armR' }; list.push([X.marsh, 'ai3_wave', { name: 'ai3_n_ground', col: '#c9f526', npc: X.marsh }]); }
      if (face) A.h = Math.atan2(face.x - A.x, face.z - A.z);
      A.vx = A.vz = 0;
      this._actBusy = true; this._seq = { list, i: 0 }; this._subT = 0;
    },

    /* ---------------------------------------------------------------- 3. boarding: up the airstair, one after the other */
    startBoard() {
      const C = this.C, F = C.J.F, X = this.crewX; this.phase = 'board'; this.camIn = false;
      HHud.prompt(); HHud.setObjective('', []); HHud.help(''); this.$.say(null); this._subT = 0; this._seq = null; this._actBusy = false;
      this.$.letterbox(true); this.$.skipShow(true); this.$.crewShow(false);
      const A = this.cur(), G = this.member('gefen'); const order = [A]; if (G && G !== A) order.push(G); for (const m of this.members) if (order.indexOf(m) < 0) order.push(m);
      order.forEach((m, i) => { m.mark = null; m.gest = null; m.lookAtP = null; m.ghost = true; m.spd = 0;
        m.climb = { d: i * 1.1, k: 0, pts: [[m.x, m.z, 0], [C_STAIR_X, -3.65, 0], [C_STAIR_X, -3.05, 0], [C_STAIR_X, -1.12, F], [C_STAIR_X - 0.35, -0.35, F], [8.5, -0.05, F]], sp: [1.35, 1.0, 0.72, 0.9, 1.0] }; });
      if (X.pilot) X.pilot.vis = false;
      this.bd = { t: 0, end: 4.0 + order.length * 1.1 + 0.6, cut: -1 };
      this.shotTo('boardA');
    },
    boardTick(dt) {
      const B = this.bd, sp = this.T.fast ? 6 : 1; B.t += dt * sp;
      if ((this.H.actionPressed() || this._tap)) { this._tap = false; }
      if (B.cut < 1 && B.t > 4.6) { B.cut = 1; this.shotTo('boardB'); }
      for (const m of this.members) {
        const c = m.climb; if (!c) continue; if (B.t < c.d) { m.spd = 0; continue; }
        let left = dt * sp;
        while (left > 0 && c.k < c.pts.length - 1) {
          const a = c.pts[c.k], b = c.pts[c.k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-3, s = c.sp[c.k];
          c.u = c.u || 0; const du = Math.min(left * s / L, 1 - c.u); c.u += du; left -= du * L / s;
          m.x = lerp(a[0], b[0], c.u); m.z = lerp(a[1], b[1], c.u); m.y = lerp(a[2], b[2], c.u); m.h = Math.atan2(b[0] - a[0], b[1] - a[1]);
          if (c.u >= 1 - 1e-6) { c.k++; c.u = 0; if (c.k === 2 || c.k === 3) this.footstep(m); }
        }
        m.spd = c.k < c.pts.length - 1 ? 1.2 : 0;
        if (c.k >= 3 && !m.inJet) { m.inJet = true; }
      }
      if (B.t >= B.end) this.startCabin(false);
    },

    /* ---------------------------------------------------------------- 4. the cabin: find your seat, the toast, doors closed */
    startCabin(skipped) {
      const C = this.C, F = C.J.F, J = this.jet, X = this.crewX; this.phase = 'cabin'; this.cshot = null; this.camIn = true; this.setLights('c');
      if (X.pilot) X.pilot.vis = false;
      const A = this.cur(); let k = 0;
      for (const m of this.members) {
        m.climb = undefined; m.inJet = true; m.hidden = false; m.mark = null; m.gest = null; m.ghost = m !== A; m.spd = 0; m.y = F; m.lookAtP = null;
        if (m === A) { m.x = 8.6; m.z = -0.12; m.h = -Math.PI / 2; m.seated = false; }
        else if (!m.seated) { m.x = 8.0 - (k++) * 0.6; m.z = 0; m.h = -Math.PI / 2; m.cpath = null; m.cwait = 0.4 + k * 0.5; }
      }
      J.doorT = 1;
      this.$.letterbox(false); this.$.skipShow(false); this.$.tapOn(false); this.$.crewShow(this.ownSwitch); this.$.cur(this.curId);
      HHud.fade(1, 0); setTimeout(() => { if (this.active) HHud.fade(0, skipped ? 0.5 : 0.8); }, 40);
      if (window.HAudio) { try { if (HAudio.muffle) HAudio.muffle(0.62); } catch (e) {} }
      this.music('lounge', 'villa', 0.5);
      this.fp = null; this.cp = null; this.H.cam.yaw = -Math.PI / 2; this._yaw = -Math.PI / 2; this.H.cam.pitch = 0.14;
      { const w = this.SHOTS.cabWide.a; this._lastCam = { x: w[0], y: w[1], z: w[2], lx: w[3], ly: w[4], lz: w[5] }; this._camBlend = 1; } // off the wide down the aisle, then over his shoulder
      if (window.HReal && this._real) HReal.cine({ letterbox: 0 });
      HHud.help(t(Input.touchMode ? 'vl_helpT' : 'vl_help'));
      this.bt = null; this.S.seated = false;
      // the player's seat glows softly (a warm pool on the cushion)
      if (!this.seatMark) { const T = this.H.T, m = new T.Mesh(new T.PlaneGeometry(0.75, 0.75).rotateX(-Math.PI / 2), K.basic({ map: K.radial(), color: '#ffcf7a', transparent: true, add: true, depthWrite: false })); m.userData.vlOwn = true; m.renderOrder = 4; J.body.add(m); this.seatMark = m; }
      this.objective();
    },
    seat(m) {
      const C = this.C, st = C.SEATS[C.SEAT_OF[m.id]]; if (!st) return;
      m.seated = true; m.inJet = true; m.x = st[0]; m.z = st[1]; m.h = st[2]; m.spd = 0; m.vx = m.vz = 0; m.climb = undefined; m.cpath = null;
      m.y = C.J.F + C.SEAT_H - (m.rig.seatHeight || (HModels.SEAT_SURF || 0.46));
    },
    // the framing for a member who just sat down: in front of the seat, on the aisle side, at seated eye level, a slow push-in
    seatShot(m) {
      const C = this.C, st = C.SEATS[C.SEAT_OF[m.id]], F = C.J.F; if (!st) return 'cabWide';
      const dx = Math.sin(st[2]), sx = st[0], sz = st[1], lz = sz - Math.sign(sz) * 0.05;
      return { a: [sx + dx * 1.36, F + 1.2, -0.05 * sz, sx + dx * 0.05, F + 1.06, lz, 50], b: [sx + dx * 1.27, F + 1.19, -0.06 * sz, sx + dx * 0.05, F + 1.08, lz, 46], dur: 7, dofOn: m.id }; // the aisle centre: clear of the facing pair's heads
    },
    cabinTick(dt) {
      const H = this.H, S = this.S, C = this.C, A = this.cur(), sp = this.T.fast ? 6 : 1;
      if (!S.seated) {
        this.switchKeys();
        const B = this.cur();
        if (!B.seated) K.walk(this.Wc, B, dt, { yaw: this._yaw === undefined ? H.cam.yaw : this._yaw }, { walk: 1.15, run: 2.0 });
        const st = C.SEATS[C.SEAT_OF[B.id]], d = Math.hypot(B.x - st[0], B.z - st[1] * 0.25);
        if (d < 1.0) { HHud.prompt(Input.touchMode ? '' : 'E', t('ai3_p_seat')); if (H.actionPressed() || this._tap) { this._tap = false; this.seat(B); S.seated = true; this.shotTo(this.seatShot(B)); HHud.prompt(); HHud.help(''); this.objective(); this.$.crewShow(false); this.$.skipShow(true); this.$.tapOn(true); } }
        else HHud.prompt();
        this._tap = false;
        if (this.seatMark) { this.seatMark.visible = true; this.seatMark.position.set(st[0], C.J.F + C.SEAT_H + 0.06, st[1]); this.seatMark.material.opacity = 0.5 + 0.3 * Math.sin(S.t * 3); }
      } else { if (this.seatMark) this.seatMark.visible = false; this.banterTick(dt * sp); }
      // everyone else finds their seat
      for (const m of this.members) if (m !== this.cur() && !m.seated) this.cabAI(m, dt * sp);
    },
    cabAI(m, dt) {
      const C = this.C, st = C.SEATS[C.SEAT_OF[m.id]];
      if (m.cwait > 0) { m.cwait -= dt; m.spd = 0; return; }
      if (!m.cpath) m.cpath = [[st[0] + (st[2] > 0 ? -0.15 : 0.15), 0], [st[0], st[1] * 0.55]];
      const p = m.cpath[0], dx = p[0] - m.x, dz = p[1] - m.z, d = Math.hypot(dx, dz);
      if (d < 0.04) { m.cpath.shift(); if (!m.cpath.length) { this.seat(m); } return; }
      const s = Math.min(d, 1.05 * dt); m.x += dx / d * s; m.z += dz / d * s; m.spd = 1.05; m.h += wrapA(Math.atan2(dx, dz) - m.h) * Math.min(1, dt * 8);
      m.stepD = (m.stepD || 0) + s; if (m.stepD > 0.7) { m.stepD = 0; this.footstep(m); }
    },
    banterTick(dt) {
      if (this.members.some(m => !m.seated)) return;
      const B = this.bt || (this.bt = { i: 0, wait: 0.8 }), H = this.H, J = this.jet;
      const adv = H.actionPressed() || this._tap; this._tap = false;
      if (adv && B.wait > 0.25 && B.i > 0) B.wait = 0.05;
      B.wait -= dt; if (B.wait > 0) return;
      const SC = [['hadar', 'ai3_c1', 'cabClub'], ['nehorai', 'ai3_c2', 'cabFwd'], ['dolev', 'ai3_c3', 'cabAft'], ['ido', 'ai3_c4', 'cabClub'], ['yoav', 'ai3_c5', 'cabWide'],
        ['@ding'], ['@pa', 'ai3_pa1', 'cabWide'], ['@belts'], ['@pop'], ['gefen', 'ai3_c6', 'cabGefen'], ['@all', 'ai3_c7', 'cabWide'], ['@end']];
      const s = SC[B.i++]; if (!s) return;
      const w = s[0];
      if (w === '@ding') { this.sfx('cabinDing', 'beep', { vol: 0.5 }); B.wait = 0.9; }
      else if (w === '@pa') { B.wait = this.say('npc', s[1], { name: 'ai3_n_pa', col: '#9fd0ff' }) + 0.3; this.shotTo(s[2]); }
      else if (w === '@belts') { this.sfx('seatbeltClick', 'click', { vol: 0.45 }); setTimeout(() => { if (this.active) this.sfx('seatbeltClick', 'click', { vol: 0.32 }); }, 260); B.wait = 0.8; }
      else if (w === '@pop') { this.sfx('champagnePop', 'pop', { vol: 0.6 }); B.wait = 0.7; for (const m of this.members) { if (m.rig.glass) m.rig.glass.visible = true; } }
      else if (w === '@all') { for (const m of this.members) m.toast = 2.2; this.sfx('glassClink', 'click', { vol: 0.55 }); B.wait = this.say(this.curId === 'gefen' ? 'hadar' : this.curId, s[1]) + 0.6; this.shotTo(s[2]); }
      else if (w === '@end') { this.startFly(); return; }
      else { if (s[1] === 'ai3_c6') for (const m of this.members) m.toast = 2.6; B.wait = this.say(w, s[1]) + 0.35; this.shotTo(s[2]); }
    },

    /* ---------------------------------------------------------------- 5. the take-off: a short film */
    FILM_END: 66,
    startFly() {
      const J = this.jet, X = this.crewX; this.phase = 'fly'; this.camIn = false; this.cshot = null; this.setLights('f');
      this.$.letterbox(true); this.$.skipShow(true); this.$.tapOn(false); this.$.crewShow(false); this.$.say(null); this._subT = 0; HHud.prompt(); HHud.setObjective('', []); HHud.help('');
      if (this.seatMark) this.seatMark.visible = false;
      for (const m of this.members) { if (!m.seated) this.seat(m); m.toast = 0; m.inJet = true; m.hidden = false; if (m.rig.glass) m.rig.glass.visible = false; }
      this.S.seated = true;
      // the ground crew is done: the hose is reeled in, the fueller and the handler step back, the marshaller takes his place
      if (this.hose) this.hose.visible = false; if (this.gpuCable) this.gpuCable.visible = false;
      if (X.fuel) { X.fuel.x = 0.6; X.fuel.z = 14.0; X.fuel.h = Math.PI; X.fuel.sig = 'idle'; }
      if (X.loader) { X.loader.x = -10.2; X.loader.z = -7.2; X.loader.h = 0.6; if (X.loader.bag) X.loader.bag.visible = false; X.loader.key2 = true; }
      if (X.marsh) { X.marsh.x = 25.5; X.marsh.z = -6.4; X.marsh.h = Math.atan2(10 - 25.5, 0 + 6.4); X.marsh.sig = 'idle'; }
      if (X.pilot) X.pilot.vis = false;
      if (window.HAudio) { try { if (HAudio.muffle) HAudio.muffle(0); HAudio.ambience(0.6, { rain: 0, wind: 0.6, crickets: 0, birds: 0, booms: 0, airfield: 1 }); } catch (e) {} }
      this.music('flight', 'triumph', 0.75);
      this.FILM = this.buildFilm(); this._ev = this.filmEvents(); this._finished = false;
      this.film = { t: 0, shot: -1, ev: 0 };
      this.flyApply(0);
    },
    // the jet's place in the film (stateless: any time can be shown directly)
    filmJet(ft) {
      const J = this.jet, P = this.path, out = { x: 0, z: 0, y: 0, yaw: 0, pitch: 0, roll: 0, spd: 0, steer: 0 };
      const pt = s => s < 0 ? { x: s, z: 0, h: 0 } : this.pathAt(s);
      const onPath = (s, v) => { const m = pt(s - 1.8), n = pt(s + 12.2), dx = n.x - m.x, dz = n.z - m.z, L = Math.hypot(dx, dz) || 1;
        out.yaw = Math.atan2(-dz, dx); out.x = m.x + dx / L * 1.8; out.z = m.z + dz / L * 1.8; out.spd = v;
        const h1 = pt(s + 16).h, h0 = pt(s + 8).h; out.steer = clamp(wrapA(h1 - h0) * 1.6, -0.55, 0.55); };
      if (ft < 11) onPath(0, 0);
      else if (ft < 18) { const u = ft - 11; onPath(0.225 * u * u, 0.45 * u); }
      else if (ft < 23) { const u = ft - 18; onPath(30 + 5 * u, 5); }
      else if (ft < 30) { const u = ft - 23; onPath(190 + 6.5 * u, 6.5); }
      else if (ft < 37) { const u = ft - 30; onPath(P.lineup - 34 + 5 * u, 5); }
      else if (ft < 50) {
        const u = ft - 37, a = 5.5, s0 = P.lineup + 1, v = 5 + a * u; onPath(s0 + 5 * u + 0.5 * a * u * u, v);
        const uR = 10.4, uL = 11.6; out.pitch = 0.155 * sstep(0, 1.7, u - uR);
        if (u > uL) { const w = u - uL; out.y = w < 2.5 ? 2.2 * w * w : 13.75 + 11 * (w - 2.5) + 0.9 * (w - 2.5) * (w - 2.5); out.pitch = 0.155 - 0.03 * sstep(2, 6, w); }
        out.steer = 0;
      } else if (ft < 58) { const u = ft - 50; out.x = 1800 + 88 * u; out.y = 430 + 34 * u; out.z = 200 + 2.2 * u * u; out.yaw = -0.035 * u; out.roll = 0.2 * sstep(0.5, 4, u) - 0.12 * sstep(6, 8, u); out.pitch = 0.09; out.spd = 88; }
      else { const u = ft - 58; out.x = 5400 + 125 * u; out.y = 2700 + 5 * u; out.z = 950 + 40 * u; out.yaw = -0.3; out.roll = 0; out.pitch = 0.045; out.spd = 125; }
      return out;
    },
    // the film's discrete events: [time, fn] (sound only when played, not when jumped over)
    filmEvents() {
      const J = this.jet, X = this.crewX, S = this;
      return [
        [0.0, j => { J.doorT = 0; J.beacon = 1; J.nav = 1; J.logo = 1; if (!j) S.sfx('jetDoor', 'doorLatch', { vol: 0.7 }); }],
        [5.2, j => { J.spoolT = 0.34; if (!j) S.sfx('jetSpool', 'engineStart', { vol: 0.8 }); }],
        [10.6, () => { J.taxi = 1; if (X.marsh) X.marsh.sig = 'ahead'; }],
        [15.0, () => { if (X.marsh) X.marsh.sig = 'turn'; }],
        [18.6, j => { if (!j) S.say('nehorai', 'ai3_t1'); }],
        [30.8, () => { if (S.uStop) S.uStop.value = 0; }],
        [31.6, j => { if (!j) S.say('dolev', 'ai3_t2'); }],
        [34.0, () => { J.strobe = 1; J.land = 1; }],
        [36.6, j => { J.spoolT = 1; if (!j) { S.sfx('jetTakeoff', 'riser', { vol: 0.9 }); S.music('flight', 'triumph', 1); } }],
        [47.6, j => { if (!j) S.sfx('skyWhoosh', 'whoosh', { intensity: 0.8, vol: 0.7 }); }],
        [51.0, () => { J.gearT = 0; }],
        [52.0, j => { if (!j) S.say('gefen', 'ai3_t3'); }],
        [57.5, () => { J.land = 0; J.taxi = 0; J.spoolT = 0.8; }],
      ];
    },
    flyApply(ft) {
      const J = this.jet, s = this.filmJet(ft);
      J.x = s.x; J.z = s.z; J.y = s.y; J.yaw = s.yaw; J.pitch = s.pitch; J.roll = s.roll; J.spd = s.spd; J.steer = s.steer;
    },
    flyJump(ft) {
      if (!this.film) return;
      const f = this.film, ev = this._ev || (this._ev = this.filmEvents()), J = this.jet;
      f.t = ft; f.shot = -1;
      while (f.ev < ev.length && ev[f.ev][0] <= ft) ev[f.ev++][1](true);
      J.door = J.doorT; J.spool = J.spoolT; if (J.gearT !== undefined) J.gear = J.gearT;
      this.$.say(null); this._subT = 0;
      this.flyApply(ft);
    },
    flyTick(dt) {
      const f = this.film; if (!f) return; const sp = this.T.fast ? 6 : 1;
      f.t += dt * sp;
      const ev = this._ev || (this._ev = this.filmEvents());
      while (f.ev < ev.length && ev[f.ev][0] <= f.t) ev[f.ev++][1](false);
      this.flyApply(f.t);
      // which shot
      let si = 0; for (let i = 0; i < this.FILM.length; i++) if (f.t >= this.FILM[i].t0) si = i;
      if (si !== f.shot) { f.shot = si; const sh = this.FILM[si]; this.camIn = !!sh.camIn; if (sh.enter) sh.enter.call(this); if (window.HReal && this._real) HReal.cine(Object.assign({ letterbox: 0, snap: true }, sh.cine || {})); }
      // the title card, the fade, the end
      if (f.t >= this.FILM_END && this.phase === 'fly') { this.phase = 'title'; this.$.skipShow(false); this.$.say(null); this.$.cardShow(t('ai3_end'), t('ai3_endSub'), true); this.music('flight', 'triumph', 0.6); }
      if (this.phase === 'title') {
        const k = f.t - this.FILM_END;
        if (k > 5.4 && !f.faded) { f.faded = true; HHud.fade(1, 1.8); }
        if (k > 7.6) this.finish();
      }
    },
    finish() {
      if (this._finished || !this.active) return; this._finished = true; this.S.done = true;
      const cb = this.o && this.o.onDone, res = this.close({ black: true });
      if (cb) { try { cb(res); } catch (e) { console.error(e); } }
    },
    buildFilm() {
      const J = this.jet, C = this.C, P = this.path, RW = this.RWY, F = C.J.F, T = this.H.T, md = this.mDir;
      const tv = new T.Vector3(), tl = new T.Vector3();
      const at = (c, p, l, fov) => { c.position.set(p[0], p[1], p[2]); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(l[0], l[1], l[2]); };
      const jl = (v, x, y, z) => { J.root.position.set(J.x, J.y, J.z); J.root.rotation.set(J.roll, J.yaw, 0); J.pitchG.rotation.z = J.pitch; J.root.updateMatrixWorld(true); return v.set(x, y, z).applyMatrix4(J.body.matrixWorld); };
      const ry = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
      const sky = (alt, cl) => { if (this.dome) this.dome.material.uniforms.uAlt.value = alt; for (const c of this.cloudL || []) c.visible = !!cl; };
      const tw = this.pathAt(222), tn = [-Math.sin(tw.h), -Math.cos(tw.h)];
      const mh = new T.Vector3(md.x, 0, md.z).normalize(), dirC = new T.Vector3(mh.x, Math.tan(0.2), mh.z).normalize();
      return [
        { name: 'doorClose', t0: 0, cine: { dof: { focus: 5.2, range: 4, max: 3 } }, enter() { sky(0, false); },
          cam(c, u) { const k = ease(u / 5.5); at(c, [lerp(12.95, 12.55, k), lerp(0.42, 0.6, k), lerp(-6.75, -6.15, k)], [9.75, lerp(1.55, 1.95, k), -1.25], 44); } },
        { name: 'spool', t0: 5.5, cine: { dof: { focus: 4.4, range: 2.4, max: 4 } },
          cam(c, u) { const k = ease(u / 5.5); at(c, [lerp(-3.0, -3.5, k), lerp(2.5, 2.62, k), lerp(5.6, 5.1, k)], [-6.6, 2.87, 2.42], 30); } },
        { name: 'pushTaxi', t0: 11, cine: { dof: { focus: J.root, range: 14, max: 2.5 } },
          cam(c, u) { at(c, [31.5 - u * 0.15, 1.65, -10.6], [J.x + 5, 2.1, J.z], 34); } },
        { name: 'cabinWindow', t0: 18, camIn: true, cine: { dof: { focus: 9, range: 6, max: 3 } },
          cam(c, u) { const p = jl(tv, 6.3, F + 1.18, -0.12), l = jl(tl, 5.2, F + 0.92, -1.45); at(c, [p.x, p.y, p.z], [l.x, l.y, l.z], 52); } },
        { name: 'taxiLow', t0: 23, cine: { dof: { focus: J.root, range: 18, max: 2.5 } },
          cam(c, u) { at(c, [tw.x + tn[0] * 16.5, 0.34, tw.z + tn[1] * 16.5], [J.x + Math.cos(J.yaw) * 4, 2.0, J.z - Math.sin(J.yaw) * 4], 38); } },
        { name: 'lineUp', t0: 30, key: 0, cine: { dof: { focus: J.root, range: 60, max: 1.5 } },
          cam(c, u) { const k = ease(u / 7); at(c, [RW.thr - lerp(118, 104, k), lerp(14, 11.5, k), RW.z + lerp(6, 4, k)], [J.x + 170, 1.5, RW.z - 1], 30); } },
        { name: 'roll', t0: 37, key: 1.35, cine: { dof: { focus: J.root, range: 20, max: 2 }, shake: 0.35, motionBlur: 0.7 },
          cam(c, u) { at(c, [J.x - 11 - 0.38 * u * u, 1.3, J.z + 27], [J.x + 6, 2.0, J.z], 42); } },
        { name: 'rotate', t0: 44, cine: { dof: { focus: J.root, range: 40, max: 1.5 }, shake: 0.15, motionBlur: 0.5 },
          cam(c, u) { at(c, [292, 0.9, RW.z + 64], [J.x + 3, J.y + 5.2, J.z], lerp(9.5, 22, ease(clamp(u / 5.2, 0, 1))) - Math.max(0, u - 5.2) * 0.6); } }, // a long lens that opens up as she comes at us
        { name: 'climbCity', t0: 50, cine: { dof: { focus: J.root, range: 80, max: 1.2 }, shake: 0.12 }, enter() { sky(0.2, false); },
          cam(c, u) { const o = ry(-66, -28, J.yaw), l = ry(40, 10, J.yaw); at(c, [J.x + o[0], J.y + 14, J.z + o[1]], [J.x + l[0], J.y - 8, J.z + l[1]], 46); } },
        { name: 'clouds', t0: 58, cine: { dof: { focus: J.root, range: 80, max: 1 } }, enter() { sky(1, true); },
          cam(c, u) { const d = 42 - u * 0.6; at(c, [J.x - dirC.x * d + 6 * Math.sin(u * 0.1), J.y - dirC.y * d, J.z - dirC.z * d], [J.x, J.y + 1.2, J.z], 50); } },
      ];
    },

    /* ---------------------------------------------------------------- the camera */
    camera(dt, c, mouse) {
      if (!this.active) return;
      const rdt = this.H.realDt || dt;
      const near = this.camIn ? 0.05 : 0.12; if (c.near !== near) { c.near = near; c.updateProjectionMatrix(); }
      if (this.forceShot) { this.camHide(null); this.applyShot(c, this.forceShot, 1); }
      else if ((this.phase === 'fly' || this.phase === 'title') && this.film && this.FILM) { this.camHide(null); const sh = this.FILM[Math.max(0, this.film.shot)]; sh.cam.call(this, c, this.film.t - sh.t0);
        const Lf = this.L && this.L.film; if (Lf) { const J = this.jet, dx = c.position.x - J.x, dz = c.position.z - J.z, d = Math.hypot(dx, dz) || 1, r = Math.min(26, d * 0.7); Lf.position.set(J.x + dx / d * r + 8 * Math.cos(J.yaw), J.y + 15, J.z + dz / d * r - 8 * Math.sin(J.yaw)); Lf.intensity = sh.camIn ? 0 : (sh.key !== undefined ? sh.key : 2.0); } }
      else if (this.cshot) { this.camHide(null); this.shotCam(c, rdt); }
      else this.followCam(c, mouse, rdt);
      const cam = this.H.cam; cam.x = c.position.x; cam.y = c.position.y; cam.z = c.position.z;
      if (this.cshot || this.forceShot) this.camHide(c.position, this._lastCam ? this._lastCam.lx : c.position.x, 0, this._lastCam ? this._lastCam.lz : c.position.z, null, 0.5);
      this.reflRender(c);
    },
    // named framings: a = [px, py, pz, lx, ly, lz, fov] (+ b: the pose it drifts to over dur); fn(c, t) for moving ones
    SHOTS: {
      estab: { a: [41, 2.7, 31, 1, 2.4, -6, 38], b: [33, 2.1, 25.5, 1, 2.4, -6, 36], dur: 6.2, dof: 40 },
      fboDoor: { a: [11.6, 1.5, -8.6, 7.6, 1.45, -26, 32], b: [11.3, 1.48, -9.6, 7.6, 1.4, -24, 32], dur: 7.2, dofOn: 'gefen' },
      walkJet: { fn(c, t) { const G = this.member('gefen') || this.cur(), k = clamp(t / 11, 0, 1); const p = [G.x - 1.5 - k * 0.4, 1.3, G.z - 3.2 - k * 0.3], l = [9.8, 2.0, -1.0]; c.position.set(p[0], p[1], p[2]); c.fov = 46; c.updateProjectionMatrix(); c.lookAt(l[0], l[1], l[2]); this._lastCam = { x: p[0], y: p[1], z: p[2], lx: l[0], ly: l[1], lz: l[2] }; }, dur: 11.5, dofOn: 'gefen' },
      boardA: { a: [14.4, 0.85, -8.6, 9.7, 1.45, -1.9, 40], b: [13.8, 0.95, -8.0, 9.7, 1.75, -1.6, 38], dur: 4.6, dof: 9 },
      boardB: { a: [9.45, 2.92, 0.62, 9.85, 1.95, -3.6, 56], b: [9.5, 2.9, 0.58, 9.85, 2.0, -3.6, 54], dur: 6, dof: 2.2 },
      cabWide: { a: [10.05, 2.95, 0.5, 3.0, 2.35, -0.3, 64], b: [9.85, 2.93, 0.42, 3.0, 2.35, -0.3, 62], dur: 6, dof: 4 },
      cabClub: { a: [4.45, 2.9, 0.12, 7.4, 2.45, -0.05, 54], b: [4.6, 2.88, 0.08, 7.4, 2.45, -0.05, 52], dur: 6, dof: 2.4 },
      cabFwd: { a: [1.0, 2.95, 0.32, 6.5, 2.4, -0.25, 58], b: [1.15, 2.93, 0.28, 6.5, 2.4, -0.25, 56], dur: 6, dof: 2.8 },
      cabAft: { a: [3.25, 2.8, 0.15, 1.6, 2.4, -0.62, 52], b: [3.3, 2.78, 0.12, 1.6, 2.4, -0.62, 50], dur: 6, dof: 1.6 },
      cabGefen: { a: [7.05, 2.72, 0.18, 5.55, 2.65, -0.55, 44], b: [7.0, 2.72, 0.14, 5.55, 2.65, -0.55, 42], dur: 6, dofOn: 'gefen' },
      // screenshot framings (HAir.shot(name))
      hero: { a: [32, 3.5, -24, 2, 2.4, 0, 40] }, side: { a: [3, 2.0, -26, 0, 2.6, 0, 50] }, front: { a: [34, 2.2, 2, 0, 2.6, 0, 36] },
      door: { a: [13.5, 1.6, -8.5, 9.7, 1.8, -1.5, 44] }, engine: { a: [-3.0, 2.5, 5.6, -6.6, 2.87, 2.42, 32] }, tail: { a: [-24, 4, -16, -12, 4.5, 0, 46] },
      fbo: { a: [10, 1.7, -6, 2, 3.4, -36, 56] }, apronLow: { a: [26, 0.35, -14, 0, 1.6, 2, 40] }, truck: { a: [12, 1.6, 22, 0, 1.8, 12, 48] },
      cabin: { a: [10.05, 2.95, 0.5, 3.0, 2.35, -0.3, 64] }, cabinAft: { a: [1.0, 2.95, 0.32, 6.5, 2.4, -0.25, 58] }, galley: { a: [7.6, 2.9, -0.3, 10.2, 2.5, 0.75, 60] },
      runway: { a: [-200, 6, 236, 300, 1, 196, 40] }, aerial: { a: [60, 45, 70, 0, 0, -10, 44] },
    },
    shotTo(name) {
      const S = this.SHOTS[name] || name; this.cshot = { def: S, t: 0, dur: S.dur || 6 }; this.camHide(null);
      if (window.HReal && this._real) { if (S.dofOn) { const m = this.member(S.dofOn); HReal.cine({ letterbox: 0, dof: { focus: m ? m.rig.group : 6, range: 2.4, max: 5 }, shake: 0.4 }); } else if (S.dof) HReal.cine({ letterbox: 0, dof: { focus: S.dof, range: Math.max(1.5, S.dof * 0.5), max: 4 }, shake: 0.3 }); else HReal.cine({ letterbox: 0 }); }
    },
    shot(name) { if (name === null || name === undefined) { this.forceShot = null; return true; } const S = this.SHOTS[name]; if (!S) return false; this.forceShot = S; this.camIn = /^cab|galley/.test(name); return true; },
    applyShot(c, S, k) {
      if (S.fn) { S.fn.call(this, c, k * (S.dur || 6)); return; }
      const a = S.a, b = S.b || S.a, e = k * k * (3 - 2 * k);
      c.position.set(lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)); c.fov = lerp(a[6] || 55, b[6] || 55, e); c.updateProjectionMatrix();
      c.lookAt(lerp(a[3], b[3], e), lerp(a[4], b[4], e), lerp(a[5], b[5], e));
      this._lastCam = { x: c.position.x, y: c.position.y, z: c.position.z, lx: lerp(a[3], b[3], e), ly: lerp(a[4], b[4], e), lz: lerp(a[5], b[5], e) };
    },
    shotCam(c, rdt) {
      const s = this.cshot; s.t += rdt; const D = s.def;
      if (D.fn) { D.fn.call(this, c, s.t); return; }
      this.applyShot(c, D, Math.min(1, s.t / Math.max(0.1, s.dur)));
    },
    followCam(c, mouse, rdt) {
      const H = this.H, cam = H.cam, A = this.cur(); if (!A) return;
      const inC = this.phase === 'cabin', pMax = inC ? 0.5 : 0.9;
      let manual = false;
      if (mouse.dx || mouse.dy) { cam.yaw -= mouse.dx * 0.0026; cam.pitch = clamp(cam.pitch + mouse.dy * 0.0021, -0.3, pMax); manual = true; }
      const look = Input.stickVec('aim', 10); if (look && look.mag > 0) { cam.yaw -= look.x * 2.4 * rdt; cam.pitch = clamp(cam.pitch + look.y * 1.3 * rdt, -0.3, pMax); manual = true; }
      cam.manualT = manual ? 1.6 : Math.max(0, (cam.manualT || 0) - rdt);
      if (cam.manualT <= 0 && A.spd > 0.6 && (Input.touchMode || inC)) cam.yaw += wrapA(A.h - cam.yaw) * (1 - Math.exp(-(inC ? 2.4 : 1.1) * rdt));
      if (this._yaw === undefined) this._yaw = cam.yaw; this._yaw += wrapA(cam.yaw - this._yaw) * (1 - Math.exp(-16 * rdt));
      if (!this.fp) this.fp = { x: A.x, z: A.z, y: A.y || 0, x0: A.x, z0: A.z, t: 1, d: 1 };
      const f = this.fp; f.t = Math.min(f.d, f.t + rdt); const u = f.t / f.d, ee = u * u * (3 - 2 * u); f.x = lerp(f.x0, A.x, ee); f.z = lerp(f.z0, A.z, ee); f.y += ((A.y || 0) - f.y) * Math.min(1, rdt * 6);
      const ty = f.y + (inC ? 1.42 : 1.55) - (A.seated ? 0.45 : 0), dist = inC ? 1.4 : 3.0, yaw = this._yaw, cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), sh = inC ? 0.14 : 0.38;
      const ox = f.x - Math.cos(yaw) * sh, oz = f.z + Math.sin(yaw) * sh;
      let cx = ox - Math.sin(yaw) * cp * dist, cz = oz - Math.cos(yaw) * cp * dist, cy = ty + sp * dist + 0.12;
      const boxes = inC ? this.camBoxesC : this.camBoxes;
      const kb = K.boom(boxes, ox, ty, oz, cx, cy, cz); if (kb < 1) { const k = Math.max(0.1, kb - 0.08); cx = ox + (cx - ox) * k; cy = ty + (cy - ty) * k; cz = oz + (cz - oz) * k; }
      if (!this.cp) this.cp = { x: cx, y: cy, z: cz };
      const Pp = this.cp, kk = 1 - Math.exp(-14 * rdt); Pp.x = lerp(Pp.x, cx, kk); Pp.y = lerp(Pp.y, cy, kk); Pp.z = lerp(Pp.z, cz, kk);
      const kb2 = K.boom(boxes, ox, ty, oz, Pp.x, Pp.y, Pp.z); if (kb2 < 1) { const k = Math.max(0.08, kb2 - 0.06); Pp.x = ox + (Pp.x - ox) * k; Pp.y = ty + (Pp.y - ty) * k; Pp.z = oz + (Pp.z - oz) * k; }
      if (!inC && Pp.y < 0.25) Pp.y = 0.25;
      let px = Pp.x, py = Pp.y, pz = Pp.z, lx = ox, ly = ty, lz = oz;
      if (this._camBlend > 0 && this._lastCam) { this._camBlend = Math.max(0, this._camBlend - rdt / 1.4); const b = this._camBlend * this._camBlend * (3 - 2 * this._camBlend), L = this._lastCam; px = lerp(px, L.x, b); py = lerp(py, L.y, b); pz = lerp(pz, L.z, b); lx = lerp(lx, L.lx, b); ly = lerp(ly, L.ly, b); lz = lerp(lz, L.lz, b); }
      c.position.set(px, py, pz); c.fov = inC ? 66 : 60; c.updateProjectionMatrix(); c.lookAt(lx, ly + 0.04, lz);
      this.camHide(c.position, lx, ly, lz, A, inC ? 0.38 : 0.45);
    },
    camHide(cp, lx, ly, lz, A, rad) {
      for (const m of this.members) m.hidden = false;
      if (!cp) return;
      const r0 = rad || 0.45, dx = lx - cp.x, dz = lz - cp.z, L = Math.hypot(dx, dz) || 1e-3, ux = dx / L, uz = dz / L;
      for (const m of this.members) { if (m === A) continue; const rx = m.x - cp.x, rz = m.z - cp.z, d = Math.hypot(rx, rz); if (d < r0 && (!m.inJet || this.phase !== 'fly')) { m.hidden = true; continue; }
        if (!A) continue; const s = rx * ux + rz * uz; if (s < 0 || s > L - 0.3) continue; const pp = rx * uz - rz * ux; if (pp < 0.24 && pp > -0.24 && cp.y + (ly - cp.y) * s / L < (m.y || 0) + 1.9) m.hidden = true; }
      if (A && Math.hypot(A.x - cp.x, A.z - cp.z) < 0.3) A.hidden = true;
    },
    touchButtons() {
      const B = Input.BTN; if (!B || !B.special) return [];
      if (this.phase === 'walk') { const a = this.S.act; return [{ x: B.special.x, y: B.special.y, r: B.r, label: a ? ({ pilot: '👨‍✈️', tail: '✈️', fuel: '⛽', wave: '👋', board: '🛫' }[a.kind] || '✋') : '✋', col: '#ffc94a', on: !!a && !this._actBusy }]; }
      if (this.phase === 'cabin' && !this.S.seated) return [{ x: B.special.x, y: B.special.y, r: B.r, label: '💺', col: '#ffc94a', on: true }];
      return [];
    },
    objective() {
      if (this.phase === 'walk') HHud.setObjective(t('ai3_o_board'), [{ t: t('ai3_o_boardSub'), cur: true }]);
      else if (this.phase === 'cabin' && !this.S.seated) HHud.setObjective(t('ai3_o_seat'), [{ t: t('ai3_o_seatSub'), cur: true }]);
      else HHud.setObjective('', []);
    },
    // test hooks
    goto(ph) {
      if (!this.active) return false;
      HHud.fade(0, 0);
      if (ph === 'walk') this.startWalk(true);
      else if (ph === 'cabin') this.startCabin(true);
      else if (ph === 'fly') { if (this.phase !== 'cabin') this.startCabin(true); for (const m of this.members) this.seat(m); this.S.seated = true; this.startFly(); }
      return true;
    },
    flyAt(sec) { if (!this.active) return false; if (this.phase !== 'fly' && this.phase !== 'title') this.goto('fly'); this.flyJump(sec); return true; },
  };

  window.HAir = HAir;
})();
