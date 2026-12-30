/* HCrewStory7 (src/heist/crewstory7.js) - stage 7 "STREET RULES" (חוקי הרחוב): the core.
   Three days after chapter 6. The warehouse in the south of town is home now; THE BLACK CROWN puts a price on the seven friends and
   RICO VEGA's gang, LOS DIABLOS, comes to collect. Street crime only: chases, a street race, a heist on the freeway, a day off, a
   kidnapping, a gang war and a boss fight. Ido is an ordinary man here.
   Built on the LA map (HLA), its kit (HLAKit), the combat core (HGun), the driving (HRide) and the crew's rigs (HModels).
   The core is chapter 6's (lifecycle, saves, HUD, camera, driving, pursuers, walking) with its own keys.

   FILES   crewstory7t.js (the shared lines, he + en)  ->  this file  ->  crewstory7u.js (the HUD)  ->  crewstory7k.js (the chapter's
           kit: arenas, fist fights, rain, the freeway, cars that ram, the base)  ->  crewstory7a.js (the opening, mission 1)  ->
           crewstory7b.js (missions 2-3)  ->  crewstory7c.js (missions 4-5)  ->  crewstory7d.js (mission 6, Rico, the ending, the city)
   STEPS   open -> chase -> foot -> alley -> rico -> tune -> race -> tail -> plan -> heist -> tunnel -> getaway -> dayoff -> table ->
           brief -> chair -> factory -> out -> council -> street -> yard -> club -> storm -> hunt -> roof -> verdict -> couch -> end;
           'world' = the open city after the end.
   SAVES   kotc_crew7_cp   JSON { v, cp, choice (Rico: 'A' finished | 'B' spared | null), flags { ... }, retries, t }     kotc_crew7_done  JSON { done, t, A, B, last }
           kotc_base (chapter 6's base, extended: tune, prize, biz, best, skins ...; chapter 6 keeps reading it)
   CONTRACT (HMission.alt()): begin(H, free) update() blips() safeZone() fail() pauseStats() stop() + preload(H, prog) tip() setQuality(q)
   TESTS   HCrewStory7.T = { fast, bot, god }; goto(step | checkpoint); win() (finish what is on screen); debug()
*/
(function () {
  'use strict';
  if (typeof I18N === 'undefined') return;
  const KEY_CP = 'kotc_crew7_cp', KEY_DONE = 'kotc_crew7_done';
  const IDS = ['yoav', 'hadar', 'ido', 'nehorai', 'dolev', 'gefen', 'erez'];
  // return points: every mission starts with one and has at least one more inside
  const CP_STEP = { open: 'open', m1: 'chase', foot: 'foot', alley: 'alley', m2: 'tune', race: 'race', tail: 'tail', m3: 'plan', heist: 'heist', tunnel: 'tunnel', getaway: 'getaway',
    m4: 'dayoff', table: 'table', m5: 'brief', factory: 'factory', out: 'out', m6: 'council', street: 'street', yard: 'yard', club: 'club', storm: 'storm', hunt: 'hunt', boss: 'roof', couch: 'couch' };
  const CPS = Object.keys(CP_STEP);
  // which mission a step belongs to (0 = the opening, 7 = after the end)
  const SCENE = { open: 0, chase: 1, foot: 1, alley: 1, rico: 1, tune: 2, race: 2, tail: 2, plan: 3, heist: 3, tunnel: 3, getaway: 3, dayoff: 4, table: 4, brief: 5, chair: 5, factory: 5, out: 5,
    council: 6, street: 6, yard: 6, club: 6, storm: 6, hunt: 6, roof: 6, verdict: 6, couch: 6, end: 7, world: 7 };
  const NOB = [];
  // speakers who are not in the kit's cast: [name key, colour]
  const EXTRA = { erez: ['c7_n_erez', '#e0a15a'], rico: ['c7_n_rico', '#ff5a5f'], diablo: ['c7_n_diablo', '#ff8a8a'], diablo2: ['c7_n_diablo', '#ffb0a0'], racer: ['c7_n_racer', '#ffd23f'], host: ['c7_n_host', '#ffb43a'], cook: ['c7_n_cook', '#f4f1ea'],
    off: ['c7_n_off', '#d8d8d8'], police: ['c7_n_pol', '#9fd0ff'], shop: ['c7_n_shop', '#c8b8ff'], crown: ['c7_n_crown', '#e3e6ee'], caller: ['c7_n_caller', '#d8d8d8'], all: ['c7_n_all', '#ffc94a'] };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };

  // the tables of one chapter. Stage 7 is the first; a later chapter (crewstory8*.js) adds its own with S7.chapterAdd and is chosen
  // in begin() by the story the game was started with. FREE: steps where nothing is in progress (no checkpoint is written there).
  const CH7 = { n: 7, KEY_CP, KEY_DONE, CP_STEP, CPS, SCENE, EXTRA, FIRST: 'open', HOME: 'world', FREE: { world: 1 }, PRE: 'c7_', choice: true };
  const S7 = {
    active: false, H: null, step: null, cp: null, run: 0, jobs: [], save: null, playT: 0, clockT: 0, mod: null, $: null,
    T: { fast: false, bot: false, god: false }, CPS, CP_STEP, IDS, SCENE, STEPS: {}, clamp, lerp, ease, CH: CH7, CHS: { 7: CH7 },
    def(name, fn) { this.STEPS[name] = fn; },
    chapterAdd(C) { C.CPS = Object.keys(C.CP_STEP); this.CHS[C.n] = C; return C; },
    chapterSet(n) { const C = this.CHS[n] || CH7; this.CH = C; this.CPS = C.CPS; this.CP_STEP = C.CP_STEP; this.SCENE = C.SCENE; return C; },
    tip(n) { const pre = (this.CHS[n] || CH7).PRE, k = pre + 'tip' + (1 + Math.floor(Math.random() * 3)); return t(Input.touchMode && I18N.he[k + 'T'] ? k + 'T' : I18N.he[k] ? k : 'c7_tip1'); },

    /* ======================================================================= lifecycle */
    preload(H, prog) {
      let small = 0, smallN = 0, laK = 0;
      const tick = () => { if (prog) { try { prog(clamp(0.25 * (smallN ? small / smallN : 1) + 0.75 * laK, 0, 1)); } catch (e) {} } };
      const jobs = [];
      const add = p => { smallN++; jobs.push(Promise.resolve(p).catch(e => { console.error(e); return false; }).then(v => { small++; tick(); return v; })); };
      for (const k of ['HHD', 'HReal']) { const M = window[k]; if (M && M.load) { try { add(k === 'HHD' ? M.load(H, ['erez']) : M.load(H)); } catch (e) { console.error(e); } } }
      add(new Promise(res => { const im = new Image(); im.onload = im.onerror = () => res(true); im.src = 'assets/m3/art_la.jpg'; }));
      if (window.HCrewStory6 && HCrewStory6.erezFace) add(HCrewStory6.erezFace());   // Erez's portrait for the fight chips and the subtitle box
      const sn = H.opts && /^crew\d+$/.test(H.opts.story || '') ? +H.opts.story.slice(4) : 7, C8 = sn > 7 ? this.CHS[sn] : null; let il = null; this.land = 'la';   // chapter 8 and later: the chapter says which country it opens in
      if (C8 && C8.landAt) { try { il = C8.landAt.call(this, H.opts); } catch (e) { console.error(e); il = null; } }
      jobs.push((async () => {
        try {
          if (window.HLAKit && HLAKit.load) await HLAKit.load(H);
          if (il && window.HIL && HIL.build && H.renderer) { await HIL.build(H, { preset: il.preset || 'noon', at: il.at, q: H.q, onProgress: k => { laK = clamp(k, 0, 1); tick(); } }); this.land = 'il'; }
          else if (window.HLA && HLA.build && H.renderer) await HLA.build(H, { preset: 'night', q: H.q, onProgress: k => { laK = clamp(k, 0, 1); tick(); } });
        } catch (e) { console.error(e); }
        laK = 1; tick(); return true;
      })());
      return Promise.race([Promise.all(jobs), new Promise(res => setTimeout(res, 90000))]);
    },
    begin(H, free) {
      this.stop();
      { const sn = H.opts && /^crew\d+$/.test(H.opts.story || '') ? +H.opts.story.slice(4) : 7; this.chapterSet(sn > 7 && this.CHS[sn] ? sn : 7); }
      this.txSwap = {}; for (const l of ['he', 'en']) if (I18N[l] && I18N[l].c7_abd_ido) { this.txSwap[l] = I18N[l].gn_abd_ido; I18N[l].gn_abd_ido = I18N[l].c7_abd_ido; }   // worded for this stage only; stop() puts the fight's own wording back
      this.H = H; this.active = true; this.run++;
      this.jobs = []; this.clockT = 0; this.playT = 0; this.step = null; this.cp = null; this.failing = false; this.skipFn = null; this.ended = false;
      this.cleanups = []; this.props = []; this.btnList = []; this.sceneTick = null; this.camFn = null; this.camS = null; this.sticks = false; this.walk = null; this.chase = null;
      this.focus = { x: 0, y: 0, z: 0 }; this.lookD = { x: 0, y: 0 }; this.loops = [];
      this.mod = { preUpdate: dt => this.pre(dt), update: dt => this.tick(dt) };
      (H.mods || (H.mods = [])).unshift(this.mod);
      HMission.allowCrime = false; HMission.mode = 'story';
      if (window.HCrew && HCrew.active && HCrew.stop) { try { HCrew.stop(); } catch (e) {} }
      // the engine wants a hero: a hidden one in the home city, which nobody sees in this chapter
      try { H.spawnPlayer(271.7, -176.2, Math.PI); H.player.rig.group.visible = false; } catch (e) {}
      HAI.maxTraffic = 0; HAI.patrols = 0;
      const c = H.camera; this.cam0 = c ? { near: c.near, far: c.far, fov: c.fov } : null;
      this.ui();
      this._bg = () => { try { if (this.active && this.H && !this.H.paused && this.H.pause) this.H.pause(); } catch (e) {} };
      this._bgV = () => { if (document.hidden) this._bg(); };
      window.addEventListener('pagehide', this._bg); document.addEventListener('freeze', this._bg); document.addEventListener('visibilitychange', this._bgV);
      if (HHud.el) HHud.el.classList.add('c7-on');
      this.black(); HHud.fade(1, 0);
      this.syncT();
      this.enter(free, H.opts && H.opts.cp, H.opts);
    },
    // where the active chapter starts: a point asked for, its open world, the "continue?" card, or its first scene
    enter(free, want, o) {
      const saved = this.load(), CPS = this.CPS, CP_STEP = this.CP_STEP, CH = this.CH; o = o || {};
      if (want && (CPS.indexOf(want) >= 0 || this.STEPS[want])) {
        this.setSave(saved || this.fresh()); if (o.choice === 'A' || o.choice === 'B') this.save.choice = o.choice; if (o.flags) Object.assign(this.save.flags, o.flags);
        this.go(CP_STEP[want] || want); return;
      }
      // the story was finished and nothing is in progress: the base, as the couch scene left it
      if (free || (this.isDone() && !(saved && saved.cp && CPS.indexOf(saved.cp) > 0))) { this.setSave(saved || this.fresh()); this.go(CH.HOME); return; }
      if (saved && saved.cp && CPS.indexOf(saved.cp) > 0) { this.setSave(saved); this.contCard(); return; }
      this.setSave(this.fresh()); this.go(CH.FIRST);
    },
    // (chapter 8) another chapter of this object, entered in place: no reload, the same engine. o: { free, cp, flags }
    chapterGo(n, o) {
      if (!this.active || !this.CHS[n]) return false; o = o || {};
      try { this.persist(); } catch (e) { console.error(e); }
      this.leave(); this.run++; this.jobs = []; this.skipFn = null; this.winFn = null; this.failing = false; try { this.black(); } catch (e) {} this.chapterSet(n); const H = this.H; if (H && H.opts) { H.opts.story = 'crew' + n; H.opts.free = !!o.free; H.opts.cp = null; }
      try { HMission.story = 'crew' + n; } catch (e) {}
      this.ended = false; this.cp = null; this.step = null; this.save = null; this.enter(!!o.free, o.cp, o); return true;
    },
    stop() {
      const H = this.H;
      if (this.txSwap) { for (const l in this.txSwap) I18N[l].gn_abd_ido = this.txSwap[l]; this.txSwap = null; }
      if (this.active) { try { this.persist(); } catch (e) { console.error(e); } this.clearHud(); }
      this.run++; this.jobs = []; this.skipFn = null; this.failing = false; this.contOn = false;
      try { this.leave(); } catch (e) { console.error(e); }
      try { this.arenaOff(); } catch (e) { console.error(e); }
      if (window.HRide && HRide.active) { try { HRide.close(); } catch (e) { console.error(e); } }
      if (window.HLAKit && HLAKit.sayClear) { try { HLAKit.sayClear(); } catch (e) {} }
      if (H) {
        if (H.mods && this.mod) H.mods = H.mods.filter(m => m !== this.mod);
        if (H.interior && (H.interior === this.hold || H.interior === this.mapI || H.interior === this.roomI)) { H.interior = null; if (H.state === 'interior') H.state = 'play'; }
        const c = H.camera; if (c && this.cam0) { c.near = this.cam0.near; c.far = this.cam0.far; c.fov = this.cam0.fov; try { c.updateProjectionMatrix(); } catch (e) {} }
        try { if (H.canvas) H.canvas.style.filter = ''; } catch (e) {}
      }
      this.dropRigs();
      if (HHud.el) HHud.el.classList.remove('c7-on', 'c7-cine');
      if (this.$ && this.$.root) this.$.root.remove();
      this.$ = null;
      const r = document.getElementById('hresults'); if (r && r.classList.contains('c7-res')) r.remove();
      this.lookOn(false);
      if (this._bg) { window.removeEventListener('pagehide', this._bg); document.removeEventListener('freeze', this._bg); document.removeEventListener('visibilitychange', this._bgV); this._bg = this._bgV = null; }
      this.hold = null; this.mapI = null; this.roomI = null; this.mod = null;
      this.active = false; this.H = null;
    },

    /* ======================================================================= time, sound, lines */
    at(sec, fn) { const j = { t: this.clockT + Math.max(0, sec), fn, run: this.run }; this.jobs.push(j); return j; },
    k(sec) { return this.T.fast ? sec * 0.15 : sec; },
    sfx(name, o) { if (window.HAudio) { try { HAudio.sfx(name, o); } catch (e) {} } },
    // HAudio's alarm is a state, not a one-shot: once it starts it sounds until something stops it (it used to follow the player out of its
    // scene, into the next steps). A scene's alarm says that things went loud: it lasts `sec` seconds on the story's own clock (a skipped
    // cut-scene does not cancel it), softer over its last moments, and it never outlives its step: leave() stops it
    alarm7(level, sec) { const L = level == null ? 0.5 : level; this.sfx('alarm', { level: L }); this.alarmS = { end: this.clockT + (sec || 6), L, dim: false }; },
    alarmOff7() { this.alarmS = null; this.sfx('alarmStop'); },
    music(track, i) { if (!window.HAudio) return; try { if (track !== undefined) HAudio.music(track && HAudio.tracks && HAudio.tracks.indexOf(track) < 0 ? 'drive' : track); if (i !== undefined) HAudio.musicIntensity(i); } catch (e) {} },
    amb(level, o) { if (window.HAudio && HAudio.ambience) { try { HAudio.ambience(level, o || {}); } catch (e) {} } },
    loop(name, o) { if (!window.HAudio || !HAudio.loop) return null; try { const h = HAudio.loop(name, o); if (h) this.loops.push(h); return h; } catch (e) { return null; } },
    loopsOff() { for (const h of this.loops || []) { try { h.stop(0.4); } catch (e) {} } this.loops = []; },
    ltr(s) { return LANG === 'he' ? (/[\u05d0-\u05ea]/.test(s) ? '\u2067' : '\u2066') + s + '\u2069' : s; },   // one piece inside Hebrew text: figures and Latin left to right, a figure with a Hebrew unit right to left
    clock(s) { s = Math.max(0, s || 0); const m = Math.floor(s / 60), ss = String(Math.floor(s % 60)).padStart(2, '0'); return m + ':' + ss; },
    // one line: who = a crew id, a HLAKit.CAST key or one of EXTRA (a chapter-7 speaker: its own name and colour, no portrait). Returns its seconds.
    say(who, key, o) {
      if (!window.HLAKit || !HLAKit.say) return 0; o = Object.assign({}, o || {});
      { const X = this.CH.EXTRA[who] || EXTRA[who]; if (X) { o.name = o.name || t(X[0]); o.color = o.color || X[1]; } }   // an id outside the cast keeps the name and colour given here (it used to borrow the Director's)
      const tx = t(key), ix = tx.indexOf('\u2069\n(');
      if (ix > 0 && !(o.dur > 0)) o.dur = Math.min(7, Math.max(1.7, 1.75 + Math.max(ix - 1, tx.length - ix - 3) * 0.058));   // a line in English with its translation under it: time to read one of the two, not both
      try { return HLAKit.say(who, tx, o) || 0; } catch (e) { console.error(e); return 0; }
    },
    // a run of lines and beats: ['who', 'key', opts] | number (a pause, s) | function (called in order). done() after the last.
    lines(list, done) {
      const run = this.run, cut = this.cutN || 0; let i = 0;
      const next = () => {
        if (run !== this.run || cut !== (this.cutN || 0) || !this.active) return;
        if (i >= list.length) { if (done) done(); return; }
        const it = list[i++];
        if (typeof it === 'number') { this.at(this.k(it), next); return; }
        if (typeof it === 'function') { try { it(); } catch (e) { console.error(e); } next(); return; }
        const d = this.say(it[0], it[1], it[2]); this.at(Math.max(0.25, d) + (this.T.fast ? 0.03 : 0.18), next);
      };
      next();
    },
    // a skip: stop the lines that are running and the beats they queued, WITHOUT ending the step (a drive's own tick must go on)
    cutLines() { this.cutN = (this.cutN || 0) + 1; this.jobs = []; try { HLAKit.sayClear(); } catch (e) {} },
    // (chapter 8) land: 'la' | 'il' - which map the story stands on; only one of the two is built at a time
    world() { if (this.land === 'il') return window.HIL && HIL.phase === 'ready' && HIL.world ? HIL.world : null; return window.HLA && HLA.phase === 'ready' && HLA.world ? HLA.world : null; },
    time(preset, sec) { try { (this.land === 'il' ? HIL : HLA).setTime(preset, sec ? this.k(sec) : 0); } catch (e) { console.error(e); } },
    syncT() {
      const T = this.T;
      try { if (window.HLAKit && HLAKit.T) HLAKit.T.fast = !!T.fast; } catch (e) {}
      for (const k of ['HRide', 'HLA']) { const M = window[k]; if (M && M.T) { M.T.fast = !!T.fast; if ('god' in M.T || T.god) M.T.god = !!T.god; } }
    },

    /* ======================================================================= saves */
    fresh() { return { v: 1, cp: 'open', choice: null, flags: {}, retries: 0, t: 0 }; },
    load(n) {
      const C = n ? this.CHS[n] : this.CH; if (!C) return null; const s = ls.get(C.KEY_CP); if (!s) return null;
      let o = null; try { o = JSON.parse(s); } catch (e) { return null; }
      if (!o || typeof o !== 'object' || o.v !== 1 || C.CPS.indexOf(o.cp) < 0) return null;
      if (o.choice !== 'A' && o.choice !== 'B') o.choice = null;
      if (!o.flags || typeof o.flags !== 'object') o.flags = {};
      o.retries = +o.retries || 0; o.t = +o.t || 0;
      return o;
    },
    setSave(s) { this.save = s; this.baseT = s.t || 0; this.playT = 0; },
    persist() { if (!this.save || this.CH.FREE[this.step] || this.ended) return; this.persistT = this.playT; ls.set(this.CH.KEY_CP, JSON.stringify(this.save)); },
    done(n) { const C = n ? this.CHS[n] : this.CH; let d = null; try { d = C ? JSON.parse(ls.get(C.KEY_DONE) || 'null') : null; } catch (e) { d = null; } return d && typeof d === 'object' ? d : {}; },
    cpName(s) { return s ? s.cp : ''; },
    resumeStep(s) { return this.CP_STEP[s.cp]; },
    isDone(n) { const d = this.done(n); return !!d.done; },
    // the menu asks with a chapter number (7 when none is given): what the card says about a story in progress
    savedLabel(n) { const C = this.CHS[n || 7]; if (!C) return ''; const s = this.load(C.n); return s && C.CPS.indexOf(s.cp) > 0 ? t(C.PRE + 'cp_' + this.cpName(s)) : ''; },

    /* ======================================================================= the step machine */
    onLeave(fn) { this.cleanups.push(fn); },
    // everything a step put up comes down here: the drive, the props, the buttons, the HUD, the loops
    leave() {
      const cl = this.cleanups || []; this.cleanups = [];
      for (let i = cl.length - 1; i >= 0; i--) { try { cl[i](); } catch (e) { console.error(e); } }
      try { this.arenaOff(); } catch (e) { console.error(e); }
      if (window.HRide && HRide.active) { try { HRide.close(); } catch (e) { console.error(e); } }
      this.chase = null; this.walk = null; this.sticks = false; this.sceneTick = null; this.camFn = null; this.skipFn = null;
      this.clearProps(); this.btns(null); this.choiceOff(); this.barHide(); this.chipClear(); this.tipLine(''); this.phone(null); this.ping(null); this.reticle(false); this.labelsOff(); this.winFn = null; this.info = null; this.moves = [];
      this.loopsOff(); this.alarmOff7(); this.lookOn(false); this.bw(false); this.cine(false); this.clearHud();
      try { if (window.HLAKit && HLAKit.sayClear) HLAKit.sayClear(); } catch (e) {}
      if (this.roomI && this.H && this.H.interior === this.roomI) this.black();
      this.roomI = null;
    },
    // the touch layout follows what is on screen: a ride and a gunfight each move the chips and the action row clear of their own controls
    hudSync() { const $ = this.$; if (!$) return; $.skip.hidden = !this.skipFn; const fd = HHud.$ && HHud.$.fade, dk = !!(fd && +fd.style.opacity > 0.6); if (dk !== this._darkCls) { this._darkCls = dk; $.root.classList.toggle('dark', dk); } const rd = !!(window.HRide && HRide.active), gn = !!(window.HGun && HGun.active); let ch = false; const tm = !!Input.touchMode; if (tm !== this._touchCls) { this._touchCls = tm; $.root.classList.toggle('touch', tm); ch = true; } if (rd !== this._rideCls) { this._rideCls = rd; $.root.classList.toggle('ride', rd); ch = true; } if (gn !== this._gunCls) { this._gunCls = gn; $.root.classList.toggle('gun', gn); ch = true; } if (ch || this._hudDirty || (this._tipN = (this._tipN || 0) + 1) % 10 === 0) { this._hudDirty = false; this.chipsFit(); this.tipFit(); } },
    go(step) {
      if (!this.active) return;
      this.leave(); this.run++; this.jobs = []; this.failing = false; if (this.$) this.$.fail.classList.remove('on');
      this.step = step;
      for (const c of this.CPS) if (this.CP_STEP[c] === step) { this.cp = c; this.save.cp = c; this.persist(); }
      if (!this.cp) this.cp = this.save.cp;
      const fn = this.STEPS[step]; if (!fn) { console.error('HCrewStory7: no step ' + step); return; }
      try { fn.call(this); } catch (e) { console.error(e); }
      this.hudSync();
    },
    // a fail: the card, then the same part again (the choice and the flags stay)
    failCard(key, sub, retry) {
      const $ = this.$, run = this.run; if (this.failing) return;
      if (this.save) { this.save.retries++; this.persist(); }
      this.failing = true; this.btns(null); this.barHide(); this.alarmOff7();
      if (!$) { this.go(this.step); return; }
      $.failT.textContent = t(key); $.failS.textContent = sub ? t(sub) : t('c7_f_sub'); $.fail.classList.add('on');
      $.failBar.style.transition = 'none'; $.failBar.style.transform = 'scaleX(0)'; void $.failBar.offsetWidth; $.failBar.style.transition = 'transform ' + this.k(3.2) + 's linear'; $.failBar.style.transform = 'scaleX(1)';
      this.sfx('wasted');
      let done = false;
      const go = () => { if (done) return; done = true; this.failGo = null; if (run !== this.run) return; $.fail.classList.remove('on'); HHud.fade(1, 0.25); const st = this.step; setTimeout(() => { if (this.active && this.run === run) { this.failing = false; if (retry) retry(); else this.go(st); } }, 260); };
      this.failGo = go; this.at(this.k(3.2), go);
    },
    contCard() {
      const $ = this.$, s = this.save; if (!$) { this.go(this.resumeStep(s)); return; }
      this.black(); this.clearHud(); HHud.fade(0, 0);
      $.contS.textContent = t(this.CH.PRE + 'cp_' + this.cpName(s)); if ($.contK) $.contK.textContent = t(this.CH.PRE + 'title'); $.cont.classList.add('on'); this.contOn = true;
      setTimeout(() => { try { if (this.$ && this.contOn) this.$.contY.focus(); } catch (e) {} }, 60);
    },
    cont(yes) {
      if (!this.contOn || !this.$) return; this.contOn = false; this.$.cont.classList.remove('on'); HHud.fade(1, 0);
      if (yes) this.go(this.resumeStep(this.save)); else { ls.del(this.CH.KEY_CP); this.setSave(this.fresh()); this.go(this.CH.FIRST); }
    },

    /* ======================================================================= per frame */
    pre() {
      if (!this.active || !this.H || this.H.paused) return;
      this.hudSync();
      const P = Input.pressed;
      if (this.contOn) { if (P.has('Enter') || P.has('Space')) { P.delete('Enter'); P.delete('Space'); this.cont(true); } return; }
      if (this.failing) { if (this.failGo && (P.has('Enter') || P.has('Space'))) { P.delete('Enter'); P.delete('Space'); this.failGo(); } return; }
      if (this.chO) { this.choiceKeys(P); return; }
      for (const b of this.btnList) { if (b.off) continue; for (const k of b.keys) if (P.has(k)) { for (const q of b.keys) P.delete(q); this.fire(b); return; } }
      if (this.skipFn && (P.has('Enter') || this._skipReq)) { this._skipReq = false; P.delete('Enter'); P.delete('Space'); const f = this.skipFn; this.skipFn = null; if (this.lateClear) this.lateClear(); f(); }
      this._skipReq = false;
      if (this.$) this.$.skip.hidden = !this.skipFn;
    },
    tick(dt) {
      if (!this.active) return;
      const H = this.H, rdt = H && H.timeScale > 0.05 ? dt / H.timeScale : dt; this._dt = rdt;
      this.clockT += rdt; this.playT += rdt;
      // a title card over a gunfight's or a drive's HUD sits higher (the weapon panel, the round map and the speed have the lower corners);
      // looked at every frame while the card is up, because a step may show its title just before it opens the drive
      { const cd = this.$ && this.$.card; if (cd && cd.classList.contains('on')) cd.classList.toggle('up', !!((window.HGun && HGun.active) || (window.HRide && HRide.active))); }
      if (this.save && this.step !== 'end' && this.step !== 'world' && !this.contOn) this.save.t = (this.baseT || 0) + this.playT;
      if (this.playT - (this.persistT || 0) >= 15) this.persist();
      if (this.jobs.length) {
        const due = this.jobs.filter(j => j.t <= this.clockT); if (due.length) { this.jobs = this.jobs.filter(j => j.t > this.clockT); for (const j of due) if (j.run === this.run) { try { j.fn(); } catch (e) { console.error(e); } } }
      }
      { const a = this.alarmS; if (a) { const left = a.end - this.clockT; if (left <= 0) this.alarmOff7(); else if (left < 1.6 && !a.dim) { a.dim = true; this.sfx('alarm', { level: a.L * 0.4 }); } } }
      if (this.T.bot || this.T.fast) this.syncT();
    },
    setQuality(q) { for (const k of ['HLAKit', 'HLA', 'HRide']) { const M = window[k]; if (M && M.setQuality && (k !== 'HRide' || M.active)) { try { M.setQuality(q); } catch (e) { console.error(e); } } } },

    /* ======================================================================= scenes: the black hold, the LA map, a room of our own */
    black() {
      const H = this.H; if (!H || !H.T) return;
      if (!this.hold) { const sc = new H.T.Scene(); sc.background = new H.T.Color(0); this.hold = { scene: sc, update: () => {}, camera: () => {}, exposure: 1, grade: 0, bloomTh: 1, pointerLock: false, noSticks: () => true, touchButtons: () => NOB }; }
      H.interior = this.hold; H.state = 'interior'; this.scene = this.hold.scene; this.inMap = false;
      const c = H.camera; if (c && this.cam0) { c.near = this.cam0.near; c.far = this.cam0.far; c.fov = this.cam0.fov; c.updateProjectionMatrix(); }
    },
    // a scene of ours on the LA map (we own H.interior): camera by cam() / camTo() / camFn, work per frame in sceneTick
    useMap(preset, sec) {
      const H = this.H, W = this.world(); if (!W || !H) return null;
      if (!this.mapI) this.mapI = { scene: W.scene, update: dt => this.mapTick(dt), camera: (dt, c) => this.applyCam(dt, c), exposure: 1, grade: 0, bloomTh: 1, pointerLock: false, noSticks: () => !this.sticks, touchButtons: () => NOB };
      this.mapI.scene = W.scene; H.interior = this.mapI; H.state = 'interior'; this.scene = W.scene; this.inMap = true;
      const c = H.camera; c.near = W.view.near; c.far = W.view.far; c.updateProjectionMatrix();
      if (preset) this.time(preset, sec || 0);
      return W;
    },
    mapTick(dt) {
      const W = this.world(), H = this.H; if (!W || !H) return;
      try { W.update(dt, this.focus, H.camera); } catch (e) { console.error(e); }
      try { W.look.update(dt, H.camera); } catch (e) {}
      try { HLAKit.fx(W.scene).update(dt, H.camera); } catch (e) {}
      const li = W.look && W.look.interior; if (li) { this.mapI.exposure = li.exposure; this.mapI.grade = li.grade; this.mapI.bloomTh = li.bloomTh; }
      if (this.walk) this.walkTick(dt);
      if (this.sceneTick) { try { this.sceneTick(dt); } catch (e) { console.error(e); this.sceneTick = null; } }
    },
    // a small closed set (a van's cargo bay, a booth, a hall): its own scene and lights; freed when the step ends
    useRoom(o) {
      const H = this.H, T = H.T; o = o || {};
      const sc = new T.Scene(); sc.background = new T.Color(o.bg === undefined ? 0x05060a : o.bg); if (o.fog) sc.fog = new T.Fog(o.fog[0], o.fog[1], o.fog[2]);
      const hemi = new T.HemisphereLight(o.sky === undefined ? 0x8f9ab8 : o.sky, o.gnd === undefined ? 0x1c1a18 : o.gnd, o.amb === undefined ? 0.55 : o.amb); sc.add(hemi);
      const sun = new T.DirectionalLight(o.sunC === undefined ? 0xfff2dc : o.sunC, o.sun === undefined ? 0.5 : o.sun); sun.position.set(3, 8, 4); sc.add(sun);
      const I = { scene: sc, update: dt => { if (this.walk) this.walkTick(dt); if (this.sceneTick) { try { this.sceneTick(dt); } catch (e) { console.error(e); this.sceneTick = null; } } }, camera: (dt, c) => this.applyCam(dt, c),
        exposure: o.exposure || 1, grade: o.grade === undefined ? 0.25 : o.grade, bloomTh: o.bloomTh === undefined ? 0.85 : o.bloomTh, pointerLock: false, noSticks: () => !this.sticks, touchButtons: () => NOB };
      this.roomI = I; H.interior = I; H.state = 'interior'; this.scene = sc; this.inMap = false; this.roomL = { hemi, sun };
      const c = H.camera; c.near = 0.08; c.far = 400; c.updateProjectionMatrix();
      this.onLeave(() => { sc.traverse(ob => { if (ob.isMesh && ob.userData.c7) { try { ob.geometry.dispose(); const m = ob.material; if (m.map && m.map.c7) m.map.dispose(); m.dispose(); } catch (e) {} } }); });
      return sc;
    },

    /* ---- the camera: a fixed shot, an eased move, or a function of our own */
    cam(p, l, fov) { this.camS = { p: p.slice(), l: l.slice(), fov: fov || 50, a: null }; this.camFn = null; },
    camTo(p, l, fov, dur) {
      const s = this.camS || { p: p.slice(), l: l.slice(), fov: fov || 50 };
      this.camS = { p: s.p.slice(), l: s.l.slice(), fov: s.fov, a: { p0: s.p.slice(), l0: s.l.slice(), f0: s.fov, p1: p.slice(), l1: l.slice(), f1: fov || s.fov, t: 0, d: Math.max(0.01, this.k(dur || 1)) } }; this.camFn = null;
    },
    // where the engine's camera is now (after a drive): the next camTo starts there
    camHere() {
      const c = this.H && this.H.camera; if (!c) return; const d = new this.H.T.Vector3(); c.getWorldDirection(d);
      this.camS = { p: [c.position.x, c.position.y, c.position.z], l: [c.position.x + d.x * 12, c.position.y + d.y * 12, c.position.z + d.z * 12], fov: c.fov, a: null };
    },
    applyCam(dt, c) {
      if (this.camFn) { try { this.camFn(dt, c); } catch (e) { console.error(e); this.camFn = null; } return; }
      const s = this.camS; if (!s) return;
      if (s.a) { const a = s.a; a.t += dt; const k = ease(clamp(a.t / a.d, 0, 1)); for (let i = 0; i < 3; i++) { s.p[i] = lerp(a.p0[i], a.p1[i], k); s.l[i] = lerp(a.l0[i], a.l1[i], k); } s.fov = lerp(a.f0, a.f1, k); if (k >= 1) s.a = null; }
      this.putCam(c, s.p, s.l, s.fov);
    },
    putCam(c, p, l, fov) {
      c.position.set(p[0], p[1], p[2]); c.lookAt(l[0], l[1], l[2]);
      if (fov && Math.abs(c.fov - fov) > 0.01) { c.fov = fov; c.updateProjectionMatrix(); }
      const f = this.focus; f.x = l[0]; f.y = l[1]; f.z = l[2];
      const s = this.camS || (this.camS = { p: [0, 0, 0], l: [0, 0, 0], fov: fov || 50, a: null }); if (s.p !== p) { s.p[0] = p[0]; s.p[1] = p[1]; s.p[2] = p[2]; s.l[0] = l[0]; s.l[1] = l[1]; s.l[2] = l[2]; s.fov = fov || s.fov; }
    },

    /* ---- our own pieces: boxes, cylinders, canvas pictures; all removed (and freed) when the step ends */
    own(obj, parent) { (parent || this.scene).add(obj); this.props.push(obj); return obj; },
    clearProps() {
      for (const p of this.props || []) { try { const g = p.group || p; if (g.parent) g.parent.remove(g); if (p._own && p.dispose) p.dispose(); else if (g.traverse) g.traverse(ob => { if (ob.isMesh && ob.userData.c7) { ob.geometry.dispose(); const m = ob.material; if (m.map && m.map.c7) m.map.dispose(); m.dispose(); } }); } catch (e) {} }
      this.props = [];
      const R = this.rigs; if (R) for (const k of Object.keys(R)) { const rig = R[k]; if (rig && rig.group && rig.group.parent) rig.group.parent.remove(rig.group); }
    },
    mat(color, o) { const T = this.H.T; o = o || {}; const m = new T.MeshStandardMaterial({ color, roughness: o.rough === undefined ? 0.82 : o.rough, metalness: o.metal || 0.04 }); if (o.emissive !== undefined) { m.emissive = new T.Color(o.emissive); m.emissiveIntensity = o.glow === undefined ? 1 : o.glow; } if (o.map) m.map = o.map; if (o.alpha !== undefined) { m.transparent = true; m.opacity = o.alpha; } if (o.side) m.side = T.DoubleSide; return m; },
    // a box standing on y (its base), turned by o.ry
    box(w, h, d, color, x, y, z, o) {
      const T = this.H.T; o = o || {}; const m = new T.Mesh(new T.BoxGeometry(w, h, d), o.mat || this.mat(color, o)); m.userData.c7 = true;
      m.position.set(x, y + h / 2, z); if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; m.castShadow = o.shadow !== false; m.receiveShadow = true;
      if (o.parent) o.parent.add(m); else this.own(m); return m;
    },
    cyl(r, h, color, x, y, z, o) {
      const T = this.H.T; o = o || {}; const m = new T.Mesh(new T.CylinderGeometry(o.r2 === undefined ? r : o.r2, r, h, o.seg || 16), o.mat || this.mat(color, o)); m.userData.c7 = true;
      m.position.set(x, y + h / 2, z); if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; m.castShadow = true; if (o.parent) o.parent.add(m); else this.own(m); return m;
    },
    tex(w, h, draw) { const T = this.H.T, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); try { draw(c, w, h); } catch (e) { console.error(e); } const tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding; tx.anisotropy = 4; tx.c7 = true; tx.cv = cv; tx.ctx = c; return tx; },
    // a flat picture facing +z (turn it with o.ry); lit: glows by itself (a screen, a sign)
    pic(w, h, tex, x, y, z, o) {
      const T = this.H.T; o = o || {}; const mt = o.lit === false ? new T.MeshStandardMaterial({ map: tex, roughness: 0.9 }) : new T.MeshBasicMaterial({ map: tex, toneMapped: false }); if (o.alpha) { mt.transparent = true; mt.opacity = o.alpha; } mt.side = T.DoubleSide;
      const m = new T.Mesh(new T.PlaneGeometry(w, h), mt); m.userData.c7 = true; m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx; if (o.parent) o.parent.add(m); else this.own(m); return m;
    },
    lamp(color, power, dist, x, y, z) { const T = this.H.T, l = new T.PointLight(color, power, dist || 12, 1.6); l.position.set(x, y, z); this.scene.add(l); this.props.push(l); return l; },
    // a text sign drawn on a canvas (he + en)
    sign(text, w, h, x, y, z, o) {
      o = o || {}; const tx = this.tex(512, Math.max(64, Math.round(512 * h / w)), (c, W, Hh) => { c.fillStyle = o.bg || '#101014'; c.fillRect(0, 0, W, Hh); c.fillStyle = o.fg || '#ffd98a'; c.textAlign = 'center'; c.textBaseline = 'middle'; let fs = Math.round(Hh * 0.52); c.font = '700 ' + fs + 'px "Secular One","Bebas Neue",sans-serif'; while (c.measureText(text).width > W * 0.92 && fs > 10) { fs -= 2; c.font = '700 ' + fs + 'px "Secular One","Bebas Neue",sans-serif'; } c.fillText(text, W / 2, Hh / 2); if (o.frame) { c.strokeStyle = o.fg || '#ffd98a'; c.lineWidth = 6; c.strokeRect(6, 6, W - 12, Hh - 12); } });
      return this.pic(w, h, tx, x, y, z, o);
    },

    /* ---- the people */
    rig(id) {
      const R = this.rigs || (this.rigs = {});
      if (!R[id]) {
        try {
          if (id === 'gefen') { R[id] = HModels.person('gefen', { outfit: 'combat' }); try { if (R[id].setKitLA) R[id].setKitLA(false); } catch (e) {} }
          else if (id === 'rico') R[id] = HModels.person('rico', {});
          else if (/^(diablo|guest|staff|civ|crown)\d*$/.test(id)) { const n = +id.replace(/^[a-z]+/, '') || 0, k = id.replace(/\d+$/, ''); R[id] = k === 'crown' ? HModels.person('gardener', { seed: n, tac: true }) : HModels.person(k, { seed: n }); }
          else R[id] = HModels.person(id);
        } catch (e) { console.error(e); try { R[id] = HModels.person('civ', { seed: 7 }); } catch (e2) { R[id] = null; } }
      }
      return R[id];
    },
    // put a rig in the current scene: at (x, y, z), heading h (0 = +z), in a pose
    put(id, x, y, z, h, pose, k) {
      const r = typeof id === 'string' ? this.rig(id) : id; if (!r || !r.group) return null;
      const g = r.group; if (g.parent !== this.scene) { if (g.parent) g.parent.remove(g); this.scene.add(g); }
      g.visible = true; g.scale.set(1, 1, 1); g.position.set(x, y, z); g.rotation.set(0, h || 0, 0); r.c7 = { pose: pose || 'idle', k: k === undefined ? 1 : k, t0: Math.random() * 9 };
      try { r.setPose(r.c7.pose, 0, r.c7.k); } catch (e) {}
      return r;
    },
    pose(id, pose, k) { const r = typeof id === 'string' ? this.rig(id) : id; if (r && r.c7) { r.c7.pose = pose; r.c7.k = k === undefined ? 1 : k; } return r; },
    // keep every placed rig's pose alive (call from a sceneTick)
    rigsTick(dt) { const R = this.rigs; if (!R) return; this.rigT = (this.rigT || 0) + dt; for (const k of Object.keys(R)) { const r = R[k]; if (r && r.c7 && r.group.parent && r.group.visible) { try { r.setPose(r.c7.pose, this.rigT + r.c7.t0, typeof r.c7.k === 'function' ? r.c7.k(r) : r.c7.k); } catch (e) {} } } },
    // walk a rig in a straight line to (x, z) over `sec`; then fn
    walkTo(id, x, z, sec, pose, fn) {
      const r = typeof id === 'string' ? this.rig(id) : id; if (!r || !r.group) { if (fn) fn(); return; }
      const g = r.group, x0 = g.position.x, z0 = g.position.z, run = this.run; let tt = 0; const d = Math.max(0.05, this.k(sec)), old = r.c7 ? r.c7.pose : 'idle';
      g.rotation.y = Math.atan2(x - x0, z - z0); if (r.c7) { r.c7.pose = pose || 'walk'; r.c7.k = 1; }
      const mv = { tick: dt => { tt += dt; const k = clamp(tt / d, 0, 1); g.position.x = lerp(x0, x, k); g.position.z = lerp(z0, z, k); if (k >= 1) { mv.done = true; if (r.c7) r.c7.pose = pose === 'carry' ? 'idle' : old === 'walk' || old === 'run' ? 'idle' : old; if (fn && run === this.run) fn(); } } };
      (this.moves || (this.moves = [])).push(mv);
    },
    movesTick(dt) { const m = this.moves; if (!m || !m.length) return; for (const a of m) if (!a.done) a.tick(dt); this.moves = m.filter(a => !a.done); },
    dropRigs() {
      const R = this.rigs; if (!R) return;
      for (const k of Object.keys(R)) { const rig = R[k]; if (!rig || !rig.group) continue; try { if (rig.group.parent) rig.group.parent.remove(rig.group); } catch (e) {} try { if (typeof rig.dispose === 'function') rig.dispose(); } catch (e) {} }
      this.rigs = null;
    },

    /* ======================================================================= the drive (HRide) and what chases it */
    // o: { route [[x, z]...], at { x, z, h }, speed, crew [ids] (the first drives), rig, auto, tick(dt, car, S), onEvent }
    drive(o) {
      const H = this.H, R = window.HRide, W = this.world(), run = this.run; if (!R || !W) return null;
      this.black(); this.syncT();
      const ids = o.crew || ['yoav', 'hadar', 'gefen', 'nehorai', 'dolev'], crew = { driver: { id: ids[0], rig: this.rig(ids[0]) }, pax: ids.slice(1).map(id => ({ id, rig: this.rig(id) })) };
      if (o.gunner) crew.gunner = { id: o.gunner, rig: this.rig(o.gunner) };
      for (const m of [crew.driver].concat(crew.pax)) if (m.rig && m.rig.c7) m.rig.c7 = null;
      let ok = false;
      try {
        ok = R.open(H, { world: this.nextWorld || W, mode: 'cruise', vehicle: o.vehicle === 'pickup' ? 'pickup' : 'van', color: o.color, quality: H.q, route: o.route, at: o.at, speed: o.speed || 0, rig: o.rig, crew, seat: 'driver', autoDrive: !!o.auto, aiCorner: true, autoReset: false, help: o.help !== undefined ? o.help : (Input.touchMode ? undefined : false),   // with keys every drive of this stage shows its own tip; the module's 12 s bar sat under the objective's words
          gags: false, script: false, banners: false, objective: false, music: false, offLimit: 1e9, hull: t('c7_car'), driverPose: o.driverPose,
          update: dt => { if (run !== this.run || !this.active) return; try { const RS = R.debug(); RS.o.aiRunReds = !!(this.chase || this.T.autoD || RS.o.gunSeat); if (this.chase) this.chaseTick(dt); if (o.tick) o.tick(dt, RS.car, RS); } catch (e) { console.error(e); } },
          onEvent: e => { if (run === this.run && o.onEvent) { try { o.onEvent(e); } catch (er) { console.error(er); } } } });
      } catch (e) { console.error(e); ok = false; }
      if (!ok) { console.error('HCrewStory7: the drive did not open'); return null; }
      this.driveO = o;
      this.parked = false;   // a new ride never inherits a hold from an earlier scene
      const S = R.debug(); this.rideS = S; this.scene = W.scene; this.inMap = true;   // what a step adds during a drive goes on the map
      return S;
    },
    car() { const R = window.HRide; return R && R.active ? R.debug().car : null; },
    // hold the van still (a talk inside a drive) / let it go
    park(on) { const R = window.HRide; if (!R || !R.active) return; R.freeze(!!on); this.parked = !!on; },
    // an obstacle the van really hits: an axis-aligned box on the map
    wall(x0, z0, x1, z1, y1, kind) { const R = window.HRide; if (!R || !R.active) return null; const c = { on: true, minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1), y0: -2, y1: y1 === undefined ? 4 : y1, kind: kind || 'wall' }; R.debug().obs.push(c); return c; },
    // a kit vehicle of ours on the map (a pursuer, an escort, a parked truck)
    veh(kind, color, x, z, h, o) {
      const W = this.world(); let r = null; o = o || {};
      try { r = kind === 'police' ? (this.land === 'il' && this.ilPolice ? this.ilPolice(o) : HModels.car('police', {})) : HLAKit.vehicle(kind, { color, seed: o.seed || 5, lights: o.lights !== false }); } catch (e) { console.error(e); return null; }
      r._own = true; const g = r.group; g.position.set(x, o.y === undefined ? W.ground(x, z) : o.y, z); g.rotation.y = h || 0; W.scene.add(g); this.props.push(r);
      try { if (r.setLights) r.setLights(o.lights !== false); } catch (e) {}
      return r;
    },
    /* the chase: pursuers follow the trail the van leaves (so they never cut through a block), a little slower than the van; each
       one that SEES the van (HLA's ray) within its range fills the meter, nobody seeing it empties it. o: { n, kind, color, label,
       vmax, range, fill (s to full), drain (s to empty), siren, start (m behind), onFull, onLost (the meter reached 0 after having
       risen, or nobody ever saw the van for `calm` s) } */
    chaseOn(o) {
      const car = this.car(), W = this.world(); if (!car || !W) return null;
      const ch = { o, list: [], trail: [], heat: o.heat0 === undefined ? 0.35 : o.heat0, seenT: 0, calmT: 0, t: 0, lastX: car.x, lastZ: car.z, done: false, peak: 0, caughtT: 0 };
      const fx = Math.sin(car.h), fz = Math.cos(car.h);
      for (let i = 0; i < (o.n === undefined ? 2 : o.n); i++) {
        const back = (o.start || 45) + i * 16, x = car.x - fx * back + (i % 2 ? 3 : -3) * fz, z = car.z - fz * back - (i % 2 ? 3 : -3) * fx;
        const rig = this.veh(o.kind || 'suv', o.color || '#1c1d22', x, z, car.h, { seed: 3 + i }); if (!rig) continue;
        ch.list.push({ rig, x, z, h: car.h, v: 12, ti: 0, sees: false, sirT: i * 0.37, lost: 0, police: o.kind === 'police' });
      }
      // the trail starts behind the van so the pursuers have something to follow at once
      for (let d = (o.start || 45) + 40; d >= 0; d -= 6) ch.trail.push([car.x - fx * d, car.z - fz * d]);
      // each one starts on the trail where it stands (not at its far end)
      for (const p of ch.list) { let b = 0, bd = 1e9; for (let j = 0; j < ch.trail.length; j++) { const dd = Math.hypot(ch.trail[j][0] - p.x, ch.trail[j][1] - p.z); if (dd < bd) { bd = dd; b = j; } } p.ti = Math.min(ch.trail.length - 1, b + 1); }
      this.chase = ch; this.chip('heat', o.label || t('c7_heat'), null, o.col || '#ff5a4a', ch.heat);
      return ch;
    },
    chaseOff() { const ch = this.chase; if (!ch) return; for (const p of ch.list) { try { const g = p.rig.group; if (g.parent) g.parent.remove(g); } catch (e) {} } this.chase = null; this.chipDel('heat'); if (this.siren) { try { this.siren.stop(0.5); } catch (e) {} this.siren = null; } },
    chaseTick(dt) {
      const ch = this.chase, car = this.car(), W = this.world(); if (!ch || !car || ch.done || this.failing) return;
      const o = ch.o; ch.t += dt;
      if (Math.hypot(car.x - ch.lastX, car.z - ch.lastZ) > 5) { ch.trail.push([car.x, car.z]); ch.lastX = car.x; ch.lastZ = car.z; if (ch.trail.length > 400) { ch.trail.splice(0, 100); for (const p of ch.list) p.ti = Math.max(0, p.ti - 100); } }
      let seen = 0, near = 1e9; const fr = (this._fr = (this._fr || 0) + 1), vmax = (o.vmax || 23) * (this.T.god ? 0.6 : 1), range = o.range || 150, ray = this._ray || (this._ray = { o: { x: 0, y: 0, z: 0 }, d: { x: 0, y: 0, z: 0 } });
      for (let i = 0; i < ch.list.length; i++) {
        const p = ch.list[i], tr = ch.trail;
        // follow the trail, a slot behind the van
        while (p.ti < tr.length - 1 && Math.hypot(tr[p.ti][0] - p.x, tr[p.ti][1] - p.z) < 7) p.ti++;
        const tg = tr[Math.min(p.ti, tr.length - 1)], dx = tg[0] - p.x, dz = tg[1] - p.z, dT = Math.hypot(dx, dz), dCar = Math.hypot(car.x - p.x, car.z - p.z);
        const want = Math.atan2(dx, dz); let dh = want - p.h; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
        p.h += clamp(dh, -2.4 * dt, 2.4 * dt);
        const slot = 9 + i * 7, vT = dCar < slot ? Math.max(0, Math.abs(car.vf) - 2) : Math.min(vmax, 8 + (dCar - slot) * 0.6) * (Math.abs(dh) > 0.7 ? 0.55 : 1);
        p.v += clamp(vT - p.v, -14 * dt, 6 * dt); if (dT < 1.5 && p.ti >= tr.length - 1) p.v = Math.min(p.v, 3);
        p.x += Math.sin(p.h) * p.v * dt; p.z += Math.cos(p.h) * p.v * dt;
        const g = p.rig.group; g.position.set(p.x, W.ground(p.x, p.z), p.z); g.rotation.y = p.h;
        try { if (p.rig.wheels) for (const w of p.rig.wheels) if (w.spin) w.spin.rotation.x += p.v * dt / 0.34; } catch (e) {}
        if (o.siren && p.rig.setSiren) { p.sirT += dt; try { p.rig.setSiren(p.sirT); } catch (e) {} }
        // does it see the van? (every third frame per pursuer)
        if ((fr + i) % 3 === 0) {
          let s = dCar < range;
          if (s && dCar > 14) { const r = ray; r.o.x = p.x; r.o.y = W.ground(p.x, p.z) + 1.5; r.o.z = p.z; r.d.x = (car.x - p.x) / dCar; r.d.y = (car.y + 1.2 - r.o.y) / dCar; r.d.z = (car.z - p.z) / dCar; let hit = null; try { hit = W.ray(r.o, r.d, dCar - 3); } catch (e) { hit = null; } if (hit && hit.t < dCar - 4) s = false; }
          p.sees = s;
        }
        if (p.sees) seen++; near = Math.min(near, dCar);
      }
      ch.near = near; ch.seen = seen;
      if (seen) { ch.heat = clamp(ch.heat + dt / (o.fill || 24) * (near < 25 ? 1.6 : 1), 0, 1); ch.calmT = 0; }
      else { ch.heat = clamp(ch.heat - dt / (o.drain || 9), 0, 1); ch.calmT += dt; }
      ch.peak = Math.max(ch.peak, ch.heat);
      // boxed in: stopped with a pursuer on the bumper
      if (Math.abs(car.vf) < 1.5 && near < 7) ch.caughtT += dt; else ch.caughtT = Math.max(0, ch.caughtT - dt * 2);
      this.chip('heat', o.label || t('c7_heat'), o.text ? o.text(ch) : null, seen ? (o.col || '#ff5a4a') : '#7dffb0', ch.heat);
      if (o.siren && window.HAudio && HAudio.siren) { try { HAudio.siren(seen ? clamp(1 - near / 200, 0.15, 1) : 0.08); } catch (e) {} }
      if (!this.T.god && (ch.heat >= 1 || ch.caughtT > 3.5)) { ch.done = true; if (o.onFull) this.at(0, () => o.onFull(ch.caughtT > 3.5 ? 'caught' : 'full')); return; }
      if (ch.heat <= 0 && ch.calmT > (o.calm || 4)) { ch.done = true; if (o.onLost) this.at(0, o.onLost); }
    },

    /* ======================================================================= walking / looking in our own scenes */
    // a first person (or, with o.rig, third person) walker: WASD / left stick walks, arrows / a drag looks
    walker(o) { const w = Object.assign({ x: 0, z: 0, y: 0, yaw: 0, pitch: 0, eye: 1.6, speed: 3, fov: 62, dist: 4.2, blocks: [], moving: 0 }, o); this.walk = w; this.sticks = true; this.lookOn(true); this.camFn = (dt, c) => this.walkCam(dt, c); return w; },
    walkTick(dt) {
      const w = this.walk; if (!w || w.off || this.failing) return;
      const K = Input.keys; let mx = 0, mz = 0, lx = 0, ly = 0;
      if (K.has('KeyW')) mz += 1; if (K.has('KeyS')) mz -= 1; if (K.has('KeyA')) mx -= 1; if (K.has('KeyD')) mx += 1;
      const st = Input.stickVec('move'); if (st && st.mag > 0) { mx += st.x; mz -= st.y; }
      if (K.has('ArrowLeft')) lx -= 1; if (K.has('ArrowRight')) lx += 1; if (K.has('ArrowUp')) ly += 1; if (K.has('ArrowDown')) ly -= 1;
      if (w.keysMove) { mz += ly; ly = 0; }      // a walker without a view to turn: the arrows walk too
      w.yaw -= lx * 2.1 * dt + this.lookD.x * 0.0042; w.pitch = clamp(w.pitch + ly * 1.3 * dt - this.lookD.y * 0.0032, -0.7, 0.7); this.lookD.x = this.lookD.y = 0;
      const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
      const fx = Math.sin(w.yaw), fz = Math.cos(w.yaw), rx = -fz, rz = fx, sp = w.speed * (this.T.fast ? 3 : 1);
      const dx = (fx * mz + rx * mx) * sp * dt, dz = (fz * mz + rz * mx) * sp * dt;
      const free = (x, z) => { if (w.bounds && (x < w.bounds.x0 || x > w.bounds.x1 || z < w.bounds.z0 || z > w.bounds.z1)) return false; for (const b of w.blocks) if (x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3) return false; if (w.can && !w.can(x, z, w)) return false; return true; };
      if (free(w.x + dx, w.z)) w.x += dx; if (free(w.x, w.z + dz)) w.z += dz;
      if (w.gnd) { const gy = w.gnd(w.x, w.z, w.y); if (isFinite(gy)) w.y = gy; }   // (chapter 8) open ground: the walker stands on the land
      w.moving = Math.min(1, l);
      if (w.rig) { const g = w.rig.group; g.position.set(w.x, w.y, w.z); if (l > 0.05) g.rotation.y = Math.atan2(dx, dz); if (w.rig.c7) { w.rig.c7.pose = l > 0.05 ? 'walk' : (w.idle || 'idle'); } }
      if (l > 0.3) { w.stepT = (w.stepT || 0) + dt; if (w.stepT > 0.48) { w.stepT = 0; if (window.HAudio && HAudio.step) { try { HAudio.step(); } catch (e) {} } } }
    },
    walkCam(dt, c) {
      const w = this.walk; if (!w) return; const cp = Math.cos(w.pitch), dx = Math.sin(w.yaw) * cp, dy = Math.sin(w.pitch), dz = Math.cos(w.yaw) * cp;
      if (w.rig) { const ex = w.x - dx * w.dist, ey = w.y + w.eye + 0.9 - dy * w.dist, ez = w.z - dz * w.dist; this.putCam(c, [ex, Math.max(w.y + 0.5, ey), ez], [w.x, w.y + w.eye - 0.2, w.z], w.fov); }
      else this.putCam(c, [w.x, w.y + w.eye, w.z], [w.x + dx * 6, w.y + w.eye + dy * 6, w.z + dz * 6], w.fov);
    },
    // a fixed point of view that only looks around (the helicopter, the cargo bay): yaw / pitch within limits
    aimTick(dt, a) {
      const K = Input.keys; let lx = 0, ly = 0;
      if (K.has('KeyA') || K.has('ArrowLeft')) lx -= 1; if (K.has('KeyD') || K.has('ArrowRight')) lx += 1; if (K.has('KeyW') || K.has('ArrowUp')) ly += 1; if (K.has('KeyS') || K.has('ArrowDown')) ly -= 1;
      const st = Input.stickVec('move'); if (st && st.mag > 0) { lx += st.x; ly -= st.y; }
      a.yaw = clamp(a.yaw - lx * (a.rate || 1.3) * dt - this.lookD.x * 0.0036, a.y0, a.y1); a.pitch = clamp(a.pitch + ly * (a.rate || 1.3) * 0.75 * dt - this.lookD.y * 0.003, a.p0, a.p1); this.lookD.x = this.lookD.y = 0;
    },
    lookOn(on) {
      if (this._look) { for (const [ev, fn] of this._look) window.removeEventListener(ev, fn, true); this._look = null; }
      if (this.lookD) this.lookD.x = this.lookD.y = 0;
      if (!on) return;
      let id = null, px = 0, py = 0;
      const dn = e => { if (!this.active || (e.target && e.target.closest && e.target.closest('button'))) return; if (e.pointerType === 'touch' ? e.clientX > window.innerWidth * 0.5 : e.button === 0) { id = e.pointerId; px = e.clientX; py = e.clientY; } };
      const mv = e => { if (id !== e.pointerId) return; this.lookD.x += e.clientX - px; this.lookD.y += e.clientY - py; px = e.clientX; py = e.clientY; };
      const up = e => { if (id === e.pointerId) id = null; };
      this._look = [['pointerdown', dn], ['pointermove', mv], ['pointerup', up], ['pointercancel', up]];
      for (const [ev, fn] of this._look) window.addEventListener(ev, fn, true);
    },

    /* ======================================================================= test hooks */
    goto(step) { if (!this.active) return; const s = this.CP_STEP[step] || step; if (!this.STEPS[s]) return; this.contOn = false; if (this.$) this.$.cont.classList.remove('on'); HHud.fade(1, 0); this.go(s); },
    win() { if (this.contOn) { this.cont(true); return; } if (this.failing && this.failGo) { this.failGo(); return; } if (this.winFn) { const f = this.winFn; this.winFn = null; try { f(); } catch (e) { console.error(e); } return; } if (this.skipFn) { const f = this.skipFn; this.skipFn = null; if (this.lateClear) this.lateClear(); f(); } },
    pick(c) { if (this.chO && this.chO.byId[c]) this.choicePick(this.chO.byId[c]); },
    debug() { const R = window.HRide, c = this.car(); return { active: this.active, step: this.step, cp: this.cp, failing: !!this.failing, cont: !!this.contOn, skip: !!this.skipFn, choice: !!this.chO, btns: this.btnList.filter(b => !b.off).map(b => b.id), playT: Math.round(this.playT * 10) / 10, jobs: this.jobs.length, save: this.save, ride: !!(R && R.active), car: c ? { x: Math.round(c.x), y: Math.round(c.y * 10) / 10, z: Math.round(c.z), v: Math.round(c.vf * 10) / 10 } : null, heat: this.chase ? Math.round(this.chase.heat * 100) / 100 : null, state: this.H && this.H.state, interior: this.H && this.H.interior === this.hold ? 'hold' : this.H && this.H.interior === this.mapI ? 'map' : this.H && this.H.interior === this.roomI ? 'room' : this.H && this.H.interior ? 'ride' : null, gun: window.HGun && HGun.active ? { phase: HGun.phase, foes: HGun.count ? HGun.count() : 0, cur: HGun.current ? (HGun.current.id || null) : null } : null, info: this.info || null }; },

    /* ======================================================================= HMission hooks */
    update() {}, blips() { return []; }, safeZone() { return true; }, onEnterCar() {}, onExitCar() {},
    fail() { const H = this.H; if (H && H.player) H.player.hp = 100; },
    pauseStats() {
      const s = this.save || this.fresh(), n = this.SCENE[this.step] || 0, PRE = this.CH.PRE;
      const rows = [[t('c7_p_scene'), t(PRE + 'n' + n)], [t('c7_p_cp'), t(PRE + 'cp_' + (this.cp || 'open'))]].concat(this.CH.choice ? [[t('c7_p_choice'), s.choice ? t(I18N.he[PRE + 'ch' + s.choice] ? PRE + 'ch' + s.choice : 'c7_ch' + s.choice) : t('c7_p_none')]] : [],
        [[t('s_time'), this.ltr(this.clock(s.t || this.playT))], [t('c7_p_retries'), this.ltr(String(s.retries || 0))]]);
      return rows.map(r => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('');
    },
  };
  window.HCrewStory7 = S7;
  window.HCrewStory8 = S7;          // chapter 8 runs on the same object: more steps, its own tables and saves (crewstory8*.js)
  window.HCrewStory9 = S7;          // and so does chapter 9 (crewstory9*.js)
})();
