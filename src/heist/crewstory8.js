/* HCrewStory8 (src/heist/crewstory8.js) - chapter 8 "BACK HOME" (חוזרים הביתה): the chapter's tables, the two countries, and what its
   missions share. It runs on stage 7's story object (HCrewStory7 === HCrewStory8): more steps, its own checkpoints and saves.

   A fictional Israeli businessman in Beverly Hills, VICTOR BEN-DAVID, hires the seven friends to bring back a suitcase from Israel. The
   chapter starts in Los Angeles (the LA map, HLA) and flies home: from the flight on it stands on the map of Israel (HIL), which is the
   real geography at 1:1 inside Katzir and Hadera. Private houses and the criminal businesses are invented and stand on plots that carry
   no building in the map data; every street, junction and place name is the map's own.

   FILES   crewstory8t.js (the lines, he + en) -> this file -> crewstory8a.js (the offer, missions 1-2: Beverly Hills, the flight) ->
           crewstory8b.js (missions 3-4: Ben Gurion, the drive home, Katzir, Mitzpe Dor) -> crewstory8c.js (missions 5-6: Hadera, Tel Aviv,
           the ending) -> crewstory8w.js (the open world of Israel after the chapter)
   SAVES   kotc_crew8_cp   JSON { v, cp, flags, retries, t }     kotc_crew8_done  JSON { done, t }
           kotc_il         JSON { car, cars[], x, z, h, tm ... }   Israel only: the car in use, where it stands, the hour
           kotc_base       the one wallet of both countries (chapter 6's base): a flight never touches it
   LANDS   S.land = 'la' | 'il'. Only one of the two maps is built at a time (a phone could not hold both): land8() takes the other
           down behind a card and builds the one asked for. def8(name, land, at, fn) = a step that needs a country.
*/
(function () {
  'use strict';
  const S = window.HCrewStory7; if (!S || typeof I18N === 'undefined' || !S.chapterAdd) return;
  const PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, clamp = S.clamp, lerp = S.lerp, wrap = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const KEY_IL = 'kotc_il', SEVEN = ['gefen', 'erez', 'ido', 'yoav', 'hadar', 'nehorai', 'dolev'];

  /* ============================================================================================ the places (the map's own points)
     at = a point on a mapped road (where a drive ends); lot = ground beside it with no building in the data (an invented house or
     business stands there); spot = the place itself. Mitzpe Dor is a mapped viewpoint; the Couch Spot is a provisional point. */
  const PL = {
    home: { n: 'c8_p_home', at: [10179.9, -10600.0], lot: [10182, -10620] },            // the (invented) house of Gefen's parents, off HaMorag street
    dor: { n: 'c8_p_dor', at: [10556.2, -10461.2], spot: [10474.5, -10394.7] },           // Mitzpe Dor: park on HaAsif, the path leads up
    sapa: { n: 'c8_p_sapa', at: [9590.5, -9925.7], spot: [9573, -9917] },                 // the Couch Spot (PROVISIONAL: no public map carries it; a level place in the mapped forest, by a mapped dirt track off the road under HaShedema)
    gate: { n: 'c8_p_katzir', at: [10740, -10345] },                                      // Katzir's roundabout
    ara: { n: 'c8_p_ara', at: [6760, -11790] },                                           // the Katzir turn off Wadi Ara
    air: { n: 'c8_p_air', at: [-11909.1, 43531.0], lot: [-11888, 43520] },                // Ben Gurion: the service road by the terminal
    ind: { n: 'c8_p_ind', at: [-7778.2, -5910.7], lot: [-7808, -5900] },                  // Hadera, the southern industrial zone, HaMasger street
    hadera: { n: 'c8_p_hadera', at: [-7310, -4813] },
    club: { n: 'c8_p_club', at: [-21856, 34900], lot: [-21894, 34893] },                  // Tel Aviv: Herbert Samuel, the sea side
    tlv: { n: 'c8_p_tlv', at: [-20459, 34406] },
    pardes: { n: 'c8_p_pardes', at: [-3000, -9000] }, magal: { n: 'c8_p_magal', at: [3550, 1000] }
  };
  // the cars of home. Names as the script gives them; the shapes are the kit's own (no badges).
  const CARS = {
    corolla: { n: 'c8_v_corolla', kind: 'il_sedan', color: '#b9bdc2', seed: 3, spec: { vmax: 40, acc: 7.4, grip: 8.2, steer: 0.6, mass: 1300, hp: 1, h: 1.45, brake: 13 } },
    niro: { n: 'c8_v_niro', kind: 'il_cross', color: '#e4e7ea', seed: 2, spec: { vmax: 41, acc: 8, grip: 8.1, steer: 0.6, mass: 1550, hp: 1, h: 1.6, brake: 13 } },
    ford: { n: 'c8_v_ford', kind: 'il_pickup', color: '#1f3a5c', seed: 5, spec: { vmax: 39, acc: 7.6, grip: 7.9, steer: 0.56, mass: 2200, hp: 1, h: 1.85, brake: 12 } },
    mazda: { n: 'c8_v_mazda', kind: 'il_hatch', color: '#8e1420', seed: 7, spec: { vmax: 43, acc: 8.6, grip: 8.6, steer: 0.62, mass: 1320, hp: 1, h: 1.44, brake: 13.5 } },
    bike: { n: 'c8_v_bike', kind: 'il_bike', color: '#16181c', seed: 1, pose: 'rider', solo: true, spec: { vmax: 50, acc: 11.5, grip: 11, steer: 0.62, mass: 320, hp: 1, h: 1.3, brake: 15 } },
    jeep: { n: 'c8_v_jeep', kind: 'il_jeep', color: '#5b6b3a', seed: 6, spec: { vmax: 37, acc: 7.8, grip: 8.6, steer: 0.58, mass: 2100, hp: 1, h: 1.86, brake: 12.5 } }
  };
  const CAR_IDS = Object.keys(CARS), TIMES = ['morning', 'noon', 'golden', 'dusk', 'night', 'dawn'];

  /* ============================================================================================ the chapter's tables */
  const CP_STEP = { open: 'h_open', m1: 'h_gather', estate: 'h_estate', night: 'h_night', m2: 'h_lax', m3: 'h_land', road: 'h_road', north: 'h_north', m4: 'h_katzir', home: 'h_kroam', dor: 'h_dor',
    m5: 'h_tohadera', deal: 'h_deal', garage: 'h_garage', run: 'h_run', case: 'h_case', m6: 'h_totlv', club: 'h_club', lot: 'h_lot', prom: 'h_prom', spot: 'h_spot' };
  const SCENE = { h_open: 0, h_gather: 1, h_estate: 1, h_night: 1, h_lax: 2, h_flight: 2, h_coast: 2, h_land: 3, h_road: 3, h_north: 3, h_katzir: 4, h_kroam: 4, h_dorwalk: 4, h_dor: 4,
    h_tohadera: 5, h_deal: 5, h_garage: 5, h_run: 5, h_case: 5, h_totlv: 6, h_levana: 6, h_club: 6, h_lot: 6, h_prom: 6, h_spot: 7, h_end: 7, h_free: 8, h_roam: 8, h_sit: 8, h_job: 8, h_fly: 8 };
  const EXTRA = { victor: ['c8_n_victor', '#d8b45a'], castel: ['c8_n_castel', '#c8b8ff'], thug: ['c8_n_thug', '#ff8a8a'], guard: ['c8_n_guard', '#b8c4d8'], pilot: ['c8_n_pilot', '#d8d8d8'], radio: ['c8_n_radio', '#9fd0ff'], neigh: ['c8_n_neigh', '#ffe08a'] };
  const LANDS = {};
  // a step that stands in a country: the map is switched (or the place warmed up) before the step's own code runs
  const def8 = (name, land, at, fn) => {
    LANDS[name] = { land, at };
    S.def(name, function () { const run = this.run, a = typeof at === 'function' ? at.call(this) : at; this.land8(land, a, () => { if (run !== this.run || !this.active) return; try { fn.call(this); } catch (e) { console.error(e); } try { this.hudSync(); } catch (e) {} }); });
  };
  // which country the chapter opens in (asked by the loader, before anything is built)
  function landAt(opts) {
    const C = this.CHS[8], s = this.load(8), inProg = !!(s && s.cp && C.CPS.indexOf(s.cp) > 0); let step = C.FIRST; opts = opts || {};
    if (opts.cp && (C.CP_STEP[opts.cp] || this.STEPS[opts.cp])) step = C.CP_STEP[opts.cp] || opts.cp; else if (opts.free || (this.isDone(8) && !inProg)) step = C.HOME; else if (inProg) step = C.CP_STEP[s.cp];
    const L = LANDS[step]; if (!L || L.land !== 'il') return null; const a = (typeof L.at === 'function' ? L.at.call(this) : L.at) || {}; return { at: a.at || PL.home.at, preset: a.preset || 'noon' };
  }
  S.chapterAdd({ n: 8, KEY_CP: 'kotc_crew8_cp', KEY_DONE: 'kotc_crew8_done', CP_STEP, SCENE, EXTRA, FIRST: 'h_open', HOME: 'h_free', FREE: { h_free: 1, h_roam: 1, h_sit: 1, h_job: 1, h_fly: 1 }, PRE: 'c8_', choice: false, landAt });
  S.def8 = def8; S.PL8 = PL; S.CARS8 = CARS; S.SEVEN8 = SEVEN; S.TIMES8 = TIMES;

  /* ---- the chapter's ambience. The sound module keeps four beds (Los Angeles; the home city / open country; a scene: a crowd; the
     coast: the sea, an airfield) and a call for one lets the others go only in some pairs: the city of Los Angeles stayed on under the
     airfield, the airfield under the cabin of the jet, and Los Angeles again under a club in Tel Aviv. The home city's bed also rains by
     default, with wet cars hissing by, thunder and a siren wailing far off, which is chapter 1's night and not a dry evening in Katzir.
     amb8 says what a place sounds like and lets every other bed go:
       { la, yard, sky, port, night }  Los Angeles, as before
       { sea, airfield, beach }        the coast bed      { crowd }  people (a club, a promenade)
       { wind, birds, crickets }       open country, dry: no rain, no traffic, no sirens. night: 1 stands for crickets
       { indoor: 1 }                   a closed room: no open-air bed at all */
  S.amb8 = function (level, o) {
    const H = window.HAudio; if (!H || !H.ambience) return;
    o = o || {}; const L = Math.max(0, Math.min(1, +level || 0)), on = k => L >= 0.01 && o[k] > 0.001, pick = ks => { const r = {}; ks.forEach(k => { if (o[k] != null) r[k] = o[k]; }); return r; };
    const off = n => { if (H.bedOff) H.bedOff(n); };
    try {
      if (['la', 'yard', 'sky', 'port'].some(on)) { H.ambience(L, o); return; }       // its bed lets the three others go by itself
      off('la');
      const COAST = ['sea', 'airfield', 'beach', 'apartment'], CROWD = ['crowd', 'suburb'], coast = COAST.some(on), crowd = CROWD.some(on);
      if (coast || crowd || o.indoor || L < 0.01) off('city');
      else H.ambience(L, { rain: o.rain || 0, wind: o.wind != null ? o.wind : 0.3, village: true, birds: o.birds || 0, crickets: o.crickets != null ? o.crickets : 0.4 * (o.night || 0), booms: 0 });
      if (coast) H.ambience(L, pick(COAST)); else off('coast');        // (the coast bed starts by letting a crowd go: the crowd comes after it)
      if (crowd) H.ambience(L, pick(CROWD)); else off('scene');
    } catch (e) { console.error(e); }
  };

  /* ============================================================================================ people of this chapter */
  // 'victor' and 'castel' are person kinds of their own (models.js); Victor's guards are the kit's black suits
  const rig0 = S.rig;
  S.rig = function (id) {
    const R = this.rigs || (this.rigs = {});
    if (!R[id] && /^suit\d*$/.test(id)) { try { R[id] = HModels.person('gardener', { seed: +id.slice(4) || 0 }); } catch (e) { console.error(e); } }
    if (!R[id] && /^kasmanH?\d*$/.test(id)) { try { R[id] = HModels.person('kasman', { seed: +(id.replace(/\D/g, '') || 0), heavy: id[6] === 'H' }); } catch (e) { console.error(e); } }   // Avi Castel's men
    return rig0.call(this, id);
  };

  const cutLines0 = S.cutLines;
  Object.assign(S, {
    /* ========================================================================================== the two countries */
    land8(land, a, cb) {
      const H = this.H, il = land === 'il', run = this.run; a = a || {};
      const okLA = () => !!(window.HLA && HLA.phase === 'ready' && HLA.world), okIL = () => !!(window.HIL && HIL.phase === 'ready' && HIL.world);
      if (!il && this.land !== 'il' && okLA()) { this.land = 'la'; cb(); return; }
      const far = !il || this.land !== 'il' || !okIL() || !a.at || !this.ilAt || hyp(this.ilAt[0] - a.at[0], this.ilAt[1] - a.at[1]) > 1500;
      this.black(); try { HHud.fade(1, 0); } catch (e) {} if (far) this.landCard(land, 0.02, a.card);
      const fin = () => { this.landCard(null); if (run !== this.run || !this.active) return; if (il && a.at) this.ilAt = [a.at[0], a.at[1]]; cb(); };
      (async () => {
        try {
          if (il) {
            if (this.land !== 'il') { try { if (window.HLA && HLA.world) HLA.dispose(); } catch (e) { console.error(e); } }
            this.land = 'il'; const pk = this.kit8 ? this.kit8() : null; await HIL.build(H, { preset: a.preset || 'noon', at: a.at || PL.home.at, q: H.q, r1: a.r1 || 0, onProgress: k => { if (far && run === this.run) this.landCard(land, k, a.card); } }); if (pk) { await pk; if (HIL.onNear && HIL.world && a.at) HIL.onNear(HIL.world, a.at[0], a.at[1]); }
          } else {
            try { if (window.HIL) { if (HIL.plates) HIL.plates(false); if (HIL.world) HIL.stop(); } } catch (e) { console.error(e); }
            this.land = 'la'; await HLA.build(H, { preset: 'night', q: H.q, onProgress: k => { if (run === this.run) this.landCard(land, k); } });
          }
        } catch (e) { console.error(e); }
        fin();
      })();
    },
    // card: { b, s } - words of its own instead of the country's name (the stretch of highway that is cut)
    landCard(land, k, card) {
      const $ = this.$; let el = this._lc; if (!land || !$) { if (el) el.remove(); this._lc = null; return; } this.css8();
      if (!el || !el.isConnected || el.dataset.l !== land) { if (el) el.remove(); el = this._lc = document.createElement('div'); el.className = 'c8-land'; el.dataset.l = land; el.dir = LANG === 'he' ? 'rtl' : 'ltr';
        el.innerHTML = '<div class="in"><b></b><span></span><div class="bar"><i></i></div><small></small></div>'; $.root.appendChild(el);
        el.querySelector('b').textContent = card ? card.b : t(land === 'il' ? 'c8_l_il' : 'c8_l_la'); el.querySelector('span').textContent = card ? card.s : t(land === 'il' ? 'c8_l_ilS' : 'c8_l_laS'); el.querySelector('small').textContent = card ? '' : t('c8_l_keep'); }
      el.querySelector('i').style.width = Math.round(clamp(k || 0, 0, 1) * 100) + '%';
    },
    css8() {
      if (document.getElementById('c8-css') || !this.$) return; const st = document.createElement('style'); st.id = 'c8-css'; const R = '#' + this.$.root.id + ' ', RT = '#' + this.$.root.id + '.touch ';
      st.textContent = `
      ${R}.c8-land { position:absolute; inset:0; z-index:8; display:flex; align-items:flex-end; justify-content:center; background:radial-gradient(ellipse at 50% 30%, #16324a 0%, #070b12 70%); pointer-events:auto; }
      ${R}.c8-land[data-l=il] { background:radial-gradient(ellipse at 50% 30%, #2a4a66 0%, #0a1018 72%); } ${R}.c8-land .in { width:720px; max-width:90%; margin-bottom:90px; text-align:center; color:#fff; }
      ${R}.c8-land b { display:block; font:400 74px/1 'Secular One','Bebas Neue',sans-serif; letter-spacing:2px; color:#ffd23a; text-shadow:0 4px 24px rgba(0,0,0,.7); } ${R}.c8-land span { display:block; margin:8px 0 18px; font:500 22px/1.2 var(--body, system-ui); opacity:.9; }
      ${R}.c8-land .bar { height:8px; border-radius:4px; background:rgba(255,255,255,.16); overflow:hidden; } ${R}.c8-land .bar i { display:block; height:100%; width:0; background:#ffd23a; transition:width .2s; } ${R}.c8-land small { display:block; margin-top:14px; font:500 15px/1.3 var(--body, system-ui); opacity:.72; }
      ${R}.c8-s { position:absolute; z-index:3; width:46px; height:46px; margin:-56px 0 0 -23px; border-radius:50%; background:#ffd23a; color:#15120a; border:3px solid #15120a; box-shadow:0 0 0 3px rgba(255,210,58,.35), 0 6px 18px rgba(0,0,0,.6); font:900 30px/40px 'Rubik','Arial Black',sans-serif; text-align:center; pointer-events:none; animation:c8s 1.5s ease-in-out infinite; }
      ${R}.c8-s.hot { box-shadow:0 0 0 6px rgba(125,255,176,.55), 0 6px 18px rgba(0,0,0,.6); } ${R}.c8-s::after { content:''; position:absolute; left:50%; bottom:-13px; margin-left:-7px; border:7px solid transparent; border-top:10px solid #15120a; border-bottom:0; }
      @keyframes c8s { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-7px); } }
      ${R}.c7-pan.c8-ask .bp { width:640px; text-align:center; padding:22px 26px; border-color:rgba(255,210,58,.6); } ${R}.c7-pan.c8-ask h3 { font-size:34px; margin-bottom:8px; } ${R}.c7-pan.c8-ask p { margin:6px 0 4px; font-size:17px; opacity:.92; } ${R}.c7-pan.c8-ask .foot { margin-top:18px; position:static; flex-wrap:wrap; } ${R}.c7-pan.c8-ask .foot button { flex:1 1 240px; min-height:54px; font-size:18px; }
      ${R}.c7-pan.c8-ask .sm { font-size:14px; opacity:.7; } ${R}.c7-pan.c8-ask .car { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:12px; } ${R}.c7-pan.c8-ask .car button { min-height:52px; text-align:start; display:flex; justify-content:space-between; align-items:center; } ${R}.c7-pan.c8-ask .car button.cur { border-color:#7dffb0; background:rgba(125,255,176,.16); }
      ${RT}.c7-pan.c8-win .bp { padding:9px 18px; } ${RT}.c7-pan.c8-win h3 { font-size:25px; } ${RT}.c7-pan.c8-win section { padding:5px 11px; } ${RT}.c7-pan.c8-win .row { margin:2px 0; } ${RT}.c7-pan.c8-win section .row button { min-height:55px; padding:6px 14px; } ${RT}.c7-pan.c8-win button.go { min-height:60px; } ${RT}.c7-pan.c8-win .foot { margin-top:5px; }
      ${RT}.c7-pan.c8-ask .foot button { min-height:72px; font-size:21px; } ${RT}.c7-pan.c8-ask .car button { min-height:64px; font-size:17px; }
      ${R}.c8-ttl { position:absolute; left:0; right:0; top:22%; z-index:4; text-align:center; pointer-events:none; opacity:0; transition:opacity 1.2s; } ${R}.c8-ttl.on { opacity:1; } ${R}.c8-ttl b { display:block; font:400 112px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:10px; color:#fff; text-shadow:0 6px 40px rgba(0,0,0,.75); } ${R}.c8-ttl span { display:block; margin-top:6px; font:400 44px/1.1 'Secular One',sans-serif; color:#ffd23a; text-shadow:0 4px 24px rgba(0,0,0,.8); } ${R}.c8-ttl i { display:block; width:fit-content; margin:24px auto 0; padding:7px 18px; border-radius:8px; background:rgba(6,12,22,.62); font:400 24px/1.3 'Heebo','Secular One',sans-serif; font-style:normal; color:#a8ffcb; opacity:0; transition:opacity .9s; } ${R}.c8-ttl i.on { opacity:1; }
      ${R}.c8-pass { position:absolute; left:0; right:0; top:30%; z-index:4; text-align:center; pointer-events:none; opacity:0; transform:scale(1.25); transition:opacity .5s, transform .5s; } ${R}.c8-pass.on { opacity:1; transform:scale(1); } ${R}.c8-pass b { display:block; font:400 84px/1 'Bebas Neue',sans-serif; letter-spacing:6px; color:#ffd23a; text-shadow:0 6px 30px rgba(0,0,0,.8); } ${R}.c8-pass span { display:block; font:400 36px/1.2 'Secular One','Bebas Neue',sans-serif; color:#fff; text-shadow:0 4px 20px rgba(0,0,0,.8); }`;
      document.head.appendChild(st);
    },
    // the yellow S over Sunny: p = stage pixels or null
    sMark8(p, hot) { const $ = this.$; if (!$) return; let el = this._sm; if (!p) { if (el) el.style.display = 'none'; return; } this.css8(); if (!el || !el.isConnected) { el = this._sm = document.createElement('div'); el.className = 'c8-s'; el.textContent = 'S'; $.root.appendChild(el); } el.style.display = 'block'; const x = clamp(p[0], 40, 1240), B = this.tipBox; let y = clamp(p[1], 80, 700); if (B && x > B.x0 - 26 && x < B.x1 + 26 && y > B.y0 - 28 && y < B.y1 + 28) y = B.y0 > 96 ? B.y0 - 30 : B.y1 + 30;   // never on the help line
      el.style.left = x + 'px'; el.style.top = y + 'px'; el.classList.toggle('hot', !!hot); },
    // a question with two answers. o: { title, text, small, yes, no, onYes(), onNo() }; nothing happens until one is pressed
    ask8(o) {
      this.css8(); let done = false; const end = f => { if (done) return false; done = true; this.at(0, () => { if (f) f(); }); return false; };
      return this.panel7({ cls: 'c8-ask', closeKey: 'KeyE', html: B => `<h3>${o.title}</h3>${o.text ? `<p>${o.text}</p>` : ''}${o.small ? `<p class="sm">${o.small}</p>` : ''}<div class="foot">${B('yes', o.yes, { cls: 'go' })}${B('no', o.no)}</div>`, act: id => (id === 'yes' ? end(o.onYes) : end(o.onNo)) });
    },
    // Sunny, at the base: the way into chapter 8 (and, once it is finished, the flight). Nothing starts by itself
    sunnyPanel8(o) {
      const done = this.isDone(8), part = this.savedLabel(8);
      if (done) return this.ask8({ title: t('c8_s_flyQ'), text: t('c8_s_flyT'), small: t('c8_l_keep'), yes: t('c8_s_fly'), no: t('c8_s_stay'), onYes: () => o.go(true), onNo: o.close });
      return this.ask8({ title: t('c8_s_q'), text: part ? t('c8_s_part', { s: part }) : t('c8_s_t'), yes: t(part ? 'c8_s_cont' : 'c8_s_go'), no: t('c8_s_free'), onYes: () => o.go(false), onNo: o.close });
    },
    card8(n, sec) { const $ = this.$; if (!$) return; const run = this.run; $.cardC.textContent = '0' + n; $.cardN.textContent = t('c8_n' + n); $.cardL.textContent = t('c8_p' + n); $.card.classList.add('on'); const c = this._cd8 = { run, u: this.clockT + this.k(sec || 4.5), off: () => { if (this._cd8 !== c) return; this._cd8 = null; if (this.$) this.$.card.classList.remove('on'); } }; this.at(this.k(sec || 4.5), c.off); this.onLeave(c.off); },
    // skipping a run of lines empties the queue of timed jobs, the card's own ending included: give it back
    cutLines() { cutLines0.call(this); const c = this._cd8; if (c && c.run === this.run) this.at(clamp(c.u - this.clockT, 0.3, 1.2), c.off); },

    /* ========================================================================================== Israel's own state, cars, patrol cars */
    il8() { let o = null; try { o = JSON.parse(ls.get(KEY_IL) || 'null'); } catch (e) { o = null; } if (!o || typeof o !== 'object') o = {}; if (!CARS[o.car]) o.car = 'corolla'; if (!Array.isArray(o.cars)) o.cars = []; if (o.cars.indexOf(o.car) < 0) o.cars.push(o.car); o.tm = clamp(o.tm | 0, 0, 5); return o; },
    il8Set(patch) { const o = Object.assign(this.il8(), patch || {}); ls.set(KEY_IL, JSON.stringify(o)); return o; },
    car8(id, noRig) {
      const C = CARS[id] || CARS.corolla; let rig = null; if (!noRig) { try { rig = HLAKit.vehicle(C.kind, { color: C.color, seed: C.seed, lights: true }); rig._own = true; } catch (e) { console.error(e); rig = null; } }
      return { id: CARS[id] ? id : 'corolla', rig, spec: Object.assign({}, C.spec), name: t(C.n), kind: C.kind, pose: C.pose, solo: !!C.solo };
    },
    // a patrol car in the Israeli manner: white, a blue band with the word, blue lights. No emblem of any real force
    ilPolice(o) {
      const T = this.H.T, r = HLAKit.vehicle('il_sedan', { color: '#f3f5f7', seed: 11, lights: true }); r._own = true; const b = r.body || r.group;
      if (!this._polTx || this._polTx.run !== this.run) { const tx = this.tex(512, 88, (c, w, h) => { c.fillStyle = '#1b4fb0'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.fillRect(0, h - 9, w, 4); c.font = '800 56px Rubik, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('משטרה  POLICE', w / 2, h / 2 - 1, 470); }); this._polTx = { tx, run: this.run, m: new T.MeshStandardMaterial({ map: tx, roughness: 0.4, metalness: 0.1 }) }; }
      for (const s of [-1, 1]) { const g = HLAKit.ilStrip(T, 'il_sedan', -0.82, 0.86, 0.5, 0.79, 0.007, s); if (!g) continue; const m = new T.Mesh(g, this._polTx.m); m.userData.c7 = true; m.castShadow = false; b.add(m); }
      this.box(1.14, 0.05, 0.28, 0x20242a, 0, 1.455, -0.28, { parent: b, shadow: false });
      const L = [], mk = (x, c) => { const m = new T.Mesh(new T.BoxGeometry(0.46, 0.1, 0.24), new T.MeshStandardMaterial({ color: 0x0a1020, emissive: c, emissiveIntensity: 0.3, roughness: 0.3 })); m.userData.c7 = true; m.position.set(x, 1.55, -0.28); b.add(m); L.push(m); };
      mk(-0.32, 0x2a6cff); mk(0.32, 0x2a6cff);
      r.setSiren = tt => { if (tt < 0) { for (const m of L) m.material.emissiveIntensity = 0.1; return; } const k = Math.floor(tt * 7) % 2; L[0].material.emissiveIntensity = k ? 3 : 0.25; L[1].material.emissiveIntensity = k ? 0.25 : 3; };
      return r;
    },
    // a white cab with a lit sign on the roof
    ilTaxi() {
      const T = this.H.T, r = HLAKit.vehicle('il_sedan', { color: '#f4f5f3', seed: 15, lights: true }); r._own = true; const b = r.body || r.group;
      if (!this._taxTx || this._taxTx.run !== this.run) { const tx = this.tex(128, 48, (c, w, h) => { c.fillStyle = '#ffd23a'; c.fillRect(0, 0, w, h); c.fillStyle = '#14161a'; c.font = '800 24px Rubik, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('מונית TAXI', w / 2, h / 2 + 1, 120); }); this._taxTx = { tx, run: this.run, m: new T.MeshStandardMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.35, roughness: 0.6 }) }; }
      const m = new T.Mesh(new T.BoxGeometry(0.5, 0.15, 0.17), this._taxTx.m); m.userData.c7 = true; m.position.set(0, 1.535, -0.3); b.add(m); return r;
    },
    // sit one of the people in a kit car (a convoy car, a parked car with someone inside)
    seat8(car, id, seat, pose) { const r = this.rig(id); if (!r || !car) return null; const b = car.body || car.group, sp = (car.seats && (car.seats[seat] || car.seats.driver)) || [0.4, 0.5, 0], g = r.group; if (g.parent) g.parent.remove(g); b.add(g); g.visible = true; g.scale.set(1, 1, 1); g.position.set(sp[0], sp[1] - (r.seatHeight || 0.43), sp[2]); g.rotation.set(0, 0, 0); r.c7 = { pose: pose || (seat === 'driver' ? 'drive' : 'sit'), k: 1, t0: Math.random() * 9 }; try { r.setPose(r.c7.pose, 0, 1); } catch (e) { try { r.setPose('sit', 0, 1); r.c7.pose = 'sit'; } catch (e2) {} } return r; },

    /* ========================================================================================== roads, routes, drives */
    snap8(x, z, o) { let q = null; try { q = HIL.nearest(x, z, Object.assign({ maxCls: 7, r: 600 }, o || {})); } catch (e) { q = null; } return q ? { x: q.x, y: q.y, z: q.z, e: q.e } : { x, y: HIL.ground(x, z), z, e: -1 }; },
    route8(ax, az, bx, bz) { let r = null; try { r = HIL.route(ax, az, bx, bz); } catch (e) { r = null; } return r && r.pts && r.pts.length > 1 ? r : null; },
    // the line a drive follows from where the car is (p: { x, z, h }) to q ({ x, z }): the map's own roads
    way8(p, q) {
      const r = hyp(q.x - p.x, q.z - p.z) > 70 ? this.route8(p.x, p.z, q.x, q.z) : null, L = r ? r.pts.map(v => [v[0], v[2]]) : null;
      if (!L || L.length < 2) return [[p.x, p.z], hyp(q.x - p.x, q.z - p.z) > 8 ? [q.x, q.z] : [p.x + Math.sin(p.h || 0) * 40, p.z + Math.cos(p.h || 0) * 40]];
      if (L.length > 2 && ((L[0][0] - p.x) * (L[1][0] - L[0][0]) + (L[0][1] - p.z) * (L[1][1] - L[0][1]) < 0 || hyp(L[0][0] - p.x, L[0][1] - p.z) < 4)) L.shift();
      let n = L.length; if (n > 2 && (L[n - 1][0] - L[n - 2][0]) * (q.x - L[n - 1][0]) + (L[n - 1][1] - L[n - 2][1]) * (q.z - L[n - 1][1]) < 0) { L.pop(); n--; }
      if (hyp(L[n - 1][0] - q.x, L[n - 1][1] - q.z) > 4) L.push([q.x, q.z]); return [[p.x, p.z]].concat(L);
    },
    // where a drive starts on a road: the point, and the heading along the road towards `to`
    start8(x, z, to) { const a = this.snap8(x, z), r = to ? this.route8(a.x, a.z, to.x, to.z) : null; let h = 0; if (r && r.pts.length > 1) { let i = 1; while (i < r.pts.length - 1 && hyp(r.pts[i][0] - r.pts[0][0], r.pts[i][2] - r.pts[0][2]) < 6) i++; h = Math.atan2(r.pts[i][0] - r.pts[0][0], r.pts[i][2] - r.pts[0][2]); return { x: r.pts[0][0], z: r.pts[0][2], h, r }; } return { x: a.x, z: a.z, h, r: null }; },
    // o: { car (id) | rig + spec, at { x, z, h }, to { x, z, n }, route, crew, auto, speed, tick(dt, car, RS), free (re-routes when the car leaves the line) }
    drive8(o) {
      const W = this.world(); if (!W) return null; const C = o.rig ? { rig: o.rig, spec: o.spec, kind: o.kind || 'sedan', pose: o.pose } : this.car8(o.car || this.il8().car); let to = o.to || null, rT = 1.2, lastTo = to;
      const crew = o.crew || ['gefen', 'erez', 'ido', 'nehorai'];
      const St = this.drive({ route: o.route || this.way8(o.at, to || { x: o.at.x + Math.sin(o.at.h || 0) * 200, z: o.at.z + Math.cos(o.at.h || 0) * 200 }), at: o.at, speed: o.speed || 0, rig: C.rig, vehicle: /pickup/.test(C.kind) ? 'pickup' : 'van', crew: C.solo ? crew.slice(0, 1) : crew, spec: C.spec, driverPose: C.pose, auto: o.auto, help: o.help !== undefined ? o.help : this.step === 'h_job' || /^n_/.test(this.step) && (this._rd9 || !(this._rd9 = 1)) ? false : undefined, onEvent: o.onEvent,
        tick: (dt, car, RS) => {
          this.ilAt = [car.x, car.z]; this.wet8(car, dt); this.park9(dt);
          if (o.free || this.to8 !== lastTo) { rT -= dt; const tg = this.to8 || to; if (tg && (rT <= 0 || this.to8 !== lastTo)) { rT = 1.6; let off = 0; try { off = RS.cline.near(car.x, car.z, {}, 0).dist; } catch (e) { off = 0; } if (off > 38 || this.to8 !== lastTo) { lastTo = this.to8; try { if (HRide.reroute(this.way8({ x: car.x, z: car.z, h: car.h }, tg))) HRide.goal(tg.x, tg.z, tg.n ? t(tg.n) : (tg.name || '')); } catch (e) { console.error(e); } } } }
          if (o.tick) o.tick(dt, car, RS);
        } });
      if (!St) return null; if (St.car) St.car.kind8 = C.kind; if (/bike/.test(C.kind) && St.car) St.car.bike = true; this.to8 = to; lastTo = to; if (to) { try { HRide.goal(to.x, to.z, to.n ? t(to.n) : (to.name || '')); } catch (e) {} } else { try { HRide.goal(null); } catch (e) {} }
      if (o.hp !== undefined && o.hp < 1) { St.hp = o.hp; try { St.car.rig.setDamage(clamp((1 - o.hp) * 0.9, 0, 0.9)); } catch (e) {} }
      if (this.radio8) St.o.onUse = () => { if (!(this.R8 && this.R8.near)) this.radio8(); };
      if (this.T.bot || this.T.autoD) St.o.autoDrive = true; return St;
    },
    // Katzir and the Carmel are steep: with no pedal pressed a car that is almost standing stays where it is (nobody has to run after it), and one that was backing down a hill slows to a stop
    park9(dt) { const Q = this.rideS, c = Q && Q.car, I = c && c.ctl; if (!I || c.air) return; if (I.thr > 0.02 || I.brk > 0.02 || I.hb) { this._pk9 = 0; return; } this._pk9 = (this._pk9 || 0) + dt; if (this._pk9 < 0.25) return; if (c.vf < -2.6) { const q = 1 + 4 * dt / c.vf; c.vx *= q; c.vz *= q; return; } if (c.vf > 2.6) return; const k = Math.exp(-dt * 6), v = Math.hypot(c.vx, c.vz) * k; if (v < 0.3) c.vx = c.vz = 0; else { c.vx *= k; c.vz *= k; } },
    // the water's edge stops a car: the sea, a pond, a river. It keeps the last dry place under its wheels and can always back out
    wet8(car, dt) {
      const sp = hyp(car.vx, car.vz); if (sp < 0.12) return; const nx = car.vx / sp, nz = car.vz / sp, L = (car.L || 4.5) * 0.42, y = car.y + 0.4; let wet = false; try { wet = HIL.wet(car.x + nx * L, car.z + nz * L, y); } catch (e) { return; }
      if (!wet) { if (!HIL.wet(car.x, car.z, y)) { const d = car.dry8 || (car.dry8 = [0, 0]); d[0] = car.x; d[1] = car.z; } return; }
      if (HIL.wet(car.x, car.z, y) && car.dry8) { car.x = car.dry8[0]; car.z = car.dry8[1]; } else { car.x -= nx * sp * dt; car.z -= nz * sp * dt; }
      car.vx *= -0.12; car.vz *= -0.12; car.vf = car.vx * Math.sin(car.h) + car.vz * Math.cos(car.h); const now = this.clockT || 0;
      if (sp > 2.5 && now - (this._wetT || -9) > 0.5) { this._wetT = now; try { HLAKit.fx(this.scene).burst('water', car.x + nx * L * 1.2, car.y + 0.4, car.z + nz * L * 1.2, { n: 16, spread: 0.9, speed: 3 + sp * 0.2, size: 0.5, life: 0.8 }); } catch (e) {} this.sfx('splash', { vol: clamp(sp / 14, 0.25, 0.9) }); }
      if (now - (this._wetN || -99) > 9) { this._wetN = now; this.toast('c8_t_wet', '#9fd0ff'); }
    },
    // a new destination for the drive that is running
    goal8(to) { this.to8 = to; },

    /* ========================================================================================== light traffic on the map's own roads
       Cars enter on a road some way off, follow the lanes, take the straighter exits, wait behind what stands in front of them and
       leave when they are far. They carry yellow plates (the kit's plate cells are repainted for this country). */
    traffic8(o) {
      o = o || {}; const W = this.world(), R = HIL.D.R, FL = HIL.FL, me = this, max = o.n !== undefined ? o.n : ({ high: 9, med: 6, low: 3 }[this.H.q] || 6), cars = [], pool = [], _a = [0, 0, 0], _b = [0, 0, 0];
      const KIND = ['il_sedan', 'il_cross', 'il_hatch', 'il_van', 'taxi', 'il_cross', 'il_truck', 'il_pickup', 'il_hatch'], COL = ['#e8eaec', '#8f959b', '#2b5f93', '#eef0f1', '#f4f5f3', '#23262b', '#e4e6e8', '#b9bdc2', '#7a1f24'];
      const canGo = ed => { const e = ed >> 1, f = R.fl[e]; if ((f & FL.closed) || R.cls[e] > 5) return false; return !((ed & 1) ? (f & FL.fwd) : (f & FL.back)); };
      const pt = (ed, i, out) => { const e = ed >> 1, p0 = R.p0[e], pn = R.pn[e], k = (ed & 1) ? p0 + pn - 1 - i : p0 + i; out[0] = R.px[k * 3]; out[1] = R.px[k * 3 + 1]; out[2] = R.px[k * 3 + 2]; return out; };
      const seg = c => { pt(c.ed, c.i, _a); pt(c.ed, c.i + 1, _b); c.ax = _a[0]; c.ay = _a[1]; c.az = _a[2]; c.dx = _b[0] - _a[0]; c.dy = _b[1] - _a[1]; c.dz = _b[2] - _a[2]; c.sl = hyp(c.dx, c.dz) || 0.01; const e = c.ed >> 1, two = !(R.fl[e] & (FL.fwd | FL.back)), w = R.w[e] * 0.25; c.off = two ? clamp(w * 0.25, 1.3, 3.6) : clamp((R.ln[e] > 1 ? w * 0.25 : 0), 0, 3.6); c.lim = Math.max(6, R.sp[e] / 3.6 * 0.82); c.last = c.i >= R.pn[e] - 2; };
      const next = c => {
        const e = c.ed >> 1, node = (c.ed & 1) ? R.ea[e] : R.eb[e], hx = c.dx / c.sl, hz = c.dz / c.sl; let best = -1, bs = -9;
        for (let q = R.as[node]; q < R.as[node + 1]; q++) { const e2 = R.ae[q]; if ((e2 >> 1) === e || !canGo(e2) || R.pn[e2 >> 1] < 2) continue; pt(e2, 0, _a); pt(e2, 1, _b); const dx = _b[0] - _a[0], dz = _b[2] - _a[2], dl = hyp(dx, dz) || 1, sc = (dx * hx + dz * hz) / dl + Math.random() * 0.7 - Math.max(0, R.cls[e2 >> 1] - R.cls[e]) * 0.25; if (sc > bs) { bs = sc; best = e2; } }
        if (best < 0) return false; c.turn = bs < 0.6 ? 1 : 0; c.ed = best; c.i = 0; c.k = 0; seg(c); return true;
      };
      const park = c => { c.on = false; c.rig.group.visible = false; pool.push(c); };
      const spawn = car => {
        const fwd = Math.random() < 0.72, a = car.h + (fwd ? (Math.random() - 0.5) * 1.5 : PI + (Math.random() - 0.5) * 2.4), d = 150 + Math.random() * 110, x = car.x + Math.sin(a) * d, z = car.z + Math.cos(a) * d; let q = null; try { q = HIL.nearest(x, z, { maxCls: 5, r: 90 }); } catch (e) { q = null; } if (!q || q.e < 0) return;
        const e = q.e; if ((R.fl[e] & (FL.closed | FL.tunnel)) || R.pn[e] < 2) return; for (const c of cars) if (c.on && hyp(c.x - q.x, c.z - q.z) < 45) return; if (hyp(q.x - car.x, q.z - car.z) < 110) return;
        let rev = Math.random() < 0.5 ? 1 : 0; if (!canGo(e * 2 + rev)) rev ^= 1; if (!canGo(e * 2 + rev)) return;
        const hush = !!(o.quiet && o.quiet()), pi = pool.findIndex(v => !(v.police && hush)); let c = pi >= 0 ? pool.splice(pi, 1)[0] : null; if (!c) { if (cars.length >= max) return; const pol = !!o.police && !hush && cars.length >= 1 && !cars.some(v => v.police); let rig = null; try { const kk = pol ? 'police' : KIND[cars.length % KIND.length], cc = COL[cars.length % COL.length]; rig = pol ? me.ilPolice() : kk === 'taxi' ? me.ilTaxi() : HLAKit.vehicle(kk, { color: cc, seed: 3 + cars.length, lights: true }); } catch (er) { return; } rig._own = true; W.scene.add(rig.group); me.props.push(rig); c = { rig, police: pol, pp: { on: true, mass: /truck/.test(rig.kind) ? 6000 : 1500, W: rig.dims.width, L: rig.dims.length, dir: 1, latV: 0, lat: 0, s: 0, rig } }; c.pp.pa = { at: () => ({ h: c.h }) }; cars.push(c); }
        const li = q.p - R.p0[e]; c.ed = e * 2 + rev; c.i = clamp(rev ? R.pn[e] - 2 - li : li, 0, R.pn[e] - 2); c.k = clamp(rev ? 1 - q.t : q.t, 0, 1); seg(c); c.v = c.lim * 0.8; c.on = true; c.stun = 0; c.aside = 0; c.sd = 0; c.hits = 0; c.rig.group.visible = true; c.x = q.x; c.z = q.z; c.y = q.y; c.h = Math.atan2(c.dx, c.dz); try { c.rig.setDamage(0); } catch (er) {}
      };
      let sT = 0.5; const Tr = { cars, on: true, hits: 0,
        tick(dt, car) {
          if (!Tr.on || !car) return; sT -= dt; if (sT <= 0) { sT = 0.45; let n = 0; for (const c of cars) if (c.on) n++; if (n < max) spawn(car); }
          for (const c of cars) {
            if (!c.on) continue; const dC = hyp(c.x - car.x, c.z - car.z); if (dC > 360) { park(c); continue; }
            // what is in front of it: the player's car, another car
            let block = 1e9; const hx = c.dx / c.sl, hz = c.dz / c.sl; const ahead = (x, z) => { const ex = x - c.x, ez = z - c.z, f = ex * hx + ez * hz, l = Math.abs(ex * hz - ez * hx); if (f > 0 && l < 2.3) block = Math.min(block, f); };
            if (dC < 40) ahead(car.x, car.z); for (const q of cars) if (q !== c && q.on && Math.abs(q.x - c.x) < 30 && Math.abs(q.z - c.z) < 30) ahead(q.x, q.z);
            let vT = c.lim; if (c.last) vT = Math.min(vT, 7 + (1 - c.k) * c.sl * 0.5); if (block < 7 + c.v * 1.1) vT = block < 7.5 ? 0 : Math.min(vT, (block - 7) * 0.8); if (c.stun > 0) { c.stun -= dt; vT = Math.min(vT, c.lim * 0.4); }
            // a driver who is hit, or who has the player on his bumper, moves over to the edge of the road and lets him by
            { const bx = car.x - c.x, bz = car.z - c.z, bf = -(bx * hx + bz * hz), bl = Math.abs(bx * hz - bz * hx); if (bf > 0 && bf < 26 && bl < 3 && Math.sin(car.h) * hx + Math.cos(car.h) * hz > 0.7 && Math.abs(car.vf) > c.v + 2.5) c.aside = 2.4; if (c.aside > 0) { c.aside -= dt; vT = Math.min(vT, c.lim * 0.7); } c.sd = lerp(c.sd || 0, c.aside > 0 || c.stun > 0 ? 2.3 : 0, 1 - Math.exp(-dt * 2.6)); }
            c.v += clamp(vT - c.v, -11 * dt, 3.2 * dt); if (c.v < 0) c.v = 0;
            let mv = c.v * dt, guard = 0; while (mv > 0 && guard++ < 8) { const left = (1 - c.k) * c.sl; if (mv < left) { c.k += mv / c.sl; mv = 0; } else { mv -= left; if (c.i < R.pn[c.ed >> 1] - 2) { c.i++; c.k = 0; seg(c); } else if (!next(c)) { park(c); break; } } }
            if (!c.on) continue;
            const nx = c.dx / c.sl, nz = c.dz / c.sl, th = Math.atan2(nx, nz); c.h += clamp(wrap(th - c.h), -3 * dt, 3 * dt);
            const of = c.off + (c.off < 0 ? -1 : 1) * (c.sd || 0), tx = c.ax + c.dx * c.k - nz * of, tz = c.az + c.dz * c.k + nx * of; c.x = lerp(c.x, tx, 1 - Math.exp(-dt * 6)); c.z = lerp(c.z, tz, 1 - Math.exp(-dt * 6)); c.y = c.ay + c.dy * c.k;
            if (dC < 9) { const p = c.pp; p.x = c.x; p.z = c.z; p.y = c.y; p.h = c.h; p.v = c.v; const im = me.bump(car, p, dt); if (im > 0) { c.v = Math.min(c.v, p.v); c.x = lerp(c.x, c.x - (car.x - c.x) * 0.04, 1); if (im > 3) { c.stun = 2.5; c.hits++; Tr.hits++; if (o.onHit) o.onHit(im, c); me.hurtCar((im - 2) * 0.004); } } }
            const g = c.rig.group; g.position.set(c.x, c.y, c.z); g.rotation.set(-Math.atan2(c.dy, c.sl), c.h, 0, 'YXZ'); try { if (c.rig.wheels) for (const w of c.rig.wheels) if (w.spin) w.spin.rotation.x += c.v * dt / 0.33; if (c.rig.setBrake) c.rig.setBrake(vT < c.v - 1); } catch (e) {}
          }
        },
        // the patrol car on its round, if one is about; take(c) hands it over to a chase
        patrol() { return cars.find(c => c.on && c.police) || null; }, take(c) { park(c); },
        off() { Tr.on = false; for (const c of cars) { c.on = false; c.rig.group.visible = false; } } };
      this.onLeave(() => { Tr.on = false; });
      return Tr;
    },
    // the friends' other cars behind the player: they keep to the line the player drove. list: [{ car, crew: [ids] }]
    convoy8(list) {
      const W = this.world(), car = this.car(); if (!car || !W) return null; const tr = [], cs = [], fx = Math.sin(car.h), fz = Math.cos(car.h);
      for (let d = 70; d >= 0; d -= 4) tr.push([car.x - fx * d, car.z - fz * d]);
      list.forEach((q, i) => { const C = this.car8(q.car), rig = C.rig; if (!rig) return; const back = 15 + i * 14, x = car.x - fx * back, z = car.z - fz * back, y = W.ground(x, z, car.y + 2); rig.group.position.set(x, y, z); rig.group.rotation.y = car.h; W.scene.add(rig.group); this.props.push(rig);
        (q.crew || []).forEach((id, k) => this.seat8(rig, id, ['driver', 'passenger', 'rearL', 'rearR'][k], C.pose && k === 0 ? C.pose : undefined)); cs.push({ rig, x, z, y, h: car.h, v: 0, gap: back, ti: Math.max(0, tr.length - 1 - Math.round(back / 4)), crew: q.crew || [] }); });
      let lx = car.x, lz = car.z;
      return { list: cs, tick: (dt, car) => {
        if (hyp(car.x - lx, car.z - lz) > 4) { tr.push([car.x, car.z]); lx = car.x; lz = car.z; if (tr.length > 700) { tr.splice(0, 200); for (const c of cs) c.ti = Math.max(0, c.ti - 200); } }
        for (const c of cs) {
          const want = Math.max(0, tr.length - 1 - Math.round(c.gap / 4)); while (c.ti < want) { const a = tr[c.ti], b = tr[c.ti + 1] || a, d = hyp(a[0] - c.x, a[1] - c.z); if (d < 5.5 || (d < 34 && (a[0] - c.x) * (b[0] - a[0]) + (a[1] - c.z) * (b[1] - a[1]) < 0)) c.ti++; else break; }   // a point it has passed beside counts too (it would circle it)
          const tg = tr[Math.min(c.ti, tr.length - 1)], dx = tg[0] - c.x, dz = tg[1] - c.z, dT = hyp(dx, dz), lag = (want - c.ti) * 4;
          if (dT > 90 || lag > 170) { c.ti = Math.max(0, want - 9); const a = tr[c.ti], b = tr[Math.min(c.ti + 1, tr.length - 1)]; c.x = a[0]; c.z = a[1]; if (b !== a) c.h = Math.atan2(b[0] - a[0], b[1] - a[1]); c.y = W.ground(c.x, c.z, car.y + 3); c.v = Math.abs(car.vf); continue; }   // left far behind (a cut, a reset): it catches up behind the camera
          if (dT > 0.5) c.h += clamp(wrap(Math.atan2(dx, dz) - c.h), -2.4 * dt, 2.4 * dt);
          const vT = c.ti >= want ? 0 : clamp(Math.abs(car.vf) + (lag - 4) * 0.45, 0, 46); c.v += clamp(vT - c.v, -13 * dt, 6.5 * dt); if (c.v < 0) c.v = 0; if (hyp(car.x - c.x, car.z - c.z) < 7.5) c.v = Math.min(c.v, Math.max(0, Math.abs(car.vf) - 1));
          const ox = c.x, oz = c.z; c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt; const gy = W.ground(c.x, c.z, c.y + 1.5), py = c.y; if (isFinite(gy)) c.y = gy;
          const g = c.rig.group, st = hyp(c.x - ox, c.z - oz); g.position.set(c.x, c.y, c.z); g.rotation.set(st > 0.01 ? lerp(g.rotation.x, -Math.atan2(c.y - py, st), 0.2) : g.rotation.x, c.h, 0, 'YXZ'); try { if (c.rig.wheels) for (const w of c.rig.wheels) if (w.spin) w.spin.rotation.x += c.v * dt / 0.34; } catch (e) {}
        } } };
    },

    /* ========================================================================================== on foot on the land */
    walk8(o) {
      const w = this.walker(Object.assign({ speed: 3, eye: 1.55, dist: 4.6, fov: 60, blocks: [] }, o)); w.y = HIL.ground(w.x, w.z, o.y === undefined ? undefined : o.y + 1);
      w.gnd = (x, z, y) => HIL.ground(x, z, y + 0.7); w.can = (x, z) => { let r = NaN; try { r = HIL.roofAt(x, z); } catch (e) { r = NaN; } return !(r === r) && !HIL.blockAt(x, z, 0.3) && !(w.wall && w.wall(x, z)) && !(HIL.wet(x, z, w.y + 0.7) && !HIL.wet(w.x, w.z, w.y + 0.7)); };
      // the sets' own pillars and walls (HIL.extra) keep the camera on his side of them, as houses do
      const boxed = (x, z, y) => { for (const e of HIL.extra || []) if (e.y1 < 800 && x > e.x0 - 0.28 && x < e.x1 + 0.28 && z > e.z0 - 0.28 && z < e.z1 + 0.28 && y < e.y1 + 0.25 && y > e.y0 - 0.2) return true; return false; };
      let cd = w.dist, pt = 0, posts = []; this.camFn = (dt, c) => { pt -= dt; if (pt <= 0) { pt = 0.4; posts = HIL.posts ? HIL.posts(w.x, w.z, 9) : []; } const cp = Math.cos(w.pitch), dx = Math.sin(w.yaw) * cp, dy = Math.sin(w.pitch), dz = Math.cos(w.yaw) * cp; let d = w.dist; for (; d > 1.2; d -= 0.4) { const r = HIL.roofAt(w.x - dx * d, w.z - dz * d); if (!(r === r)) break; } for (let s = 0.9; s < d; s += 0.3) if (boxed(w.x - dx * s, w.z - dz * s, w.y + w.eye + 0.9 - dy * s)) { d = Math.max(0.9, s - 0.3); break; } for (const q of posts) { const ax = w.x - q[0], az = w.z - q[1], a = ax * dx + az * dz, b = Math.abs(ax * dz - az * dx), cl = Math.max(cp, 0.3), al = a / (cl * cl), dp = d - al; if (al > 0.9 && dp > -0.15 && b < Math.max(0.42, dp < 1.7 ? dp * 1.05 + 0.2 : 0) * cl) d = Math.min(d, Math.max(1.3, al - 0.3)); } cd = d < cd ? d : Math.min(d, cd + dt * 4);
        const ex = w.x - dx * cd, ez = w.z - dz * cd; let ey = w.y + w.eye + 0.9 - dy * cd; const gy = HIL.ground(ex, ez, ey + 4); if (isFinite(gy)) ey = Math.max(ey, gy + 0.55); this.putCam(c, [ex, ey, ez], [w.x, w.y + w.eye - 0.2, w.z], w.fov); };
      return w;
    },
    // every frame of an on-foot scene on the map: the map follows the walker, a run on Shift / a full stick
    foot8(w) { this.focus.x = w.x; this.focus.y = w.y; this.focus.z = w.z; this.ilAt = [w.x, w.z]; if (!w.off) { w.speed = Input.keys.has('ShiftLeft') || Input.keys.has('ShiftRight') || (Input.touchMode && w.moving > 0.92) ? 5.6 : 3; if (w.rig && w.rig.c7 && w.moving > 0.3 && w.speed > 4) w.rig.c7.pose = 'run'; } },
    /* ========================================================================================== the open country: in the car or on foot, anywhere
       o: { at { x, z, h }, on ('car' | 'foot'), foot { x, z, yaw }, car (id), crew [ids] | fn(), who, speed, hp, preset, traffic n | false, places() -> [{ id, x, z, r, n (text key), btn (text key), rf (on foot), foot: true (only on foot), hide, act() }],
            goal (place id), tick(dt, R), extra(R) -> more buttons, cam }
       -> R { mode, x, z, y, h, v, near, busy, pan, goal, w, setGoal(id), out(), into(), hold(on), end() }.  F leaves the car and takes it again; G changes the destination; M is the map (a mark on it is a destination too) */
    roam8(o) {
      const run = this.run, W = this.world(), he = LANG === 'he'; if (!W) return null; const who = o.who || 'gefen', crew = () => (typeof o.crew === 'function' ? o.crew() : o.crew || ['gefen']);
      const R = this.R8 = { mode: 'car', x: o.at.x, z: o.at.z, y: 0, h: o.at.h || 0, v: 0, near: null, busy: false, pan: false, goal: o.goal || null, back: o.goal || null, w: null, car: { x: o.at.x, z: o.at.z, h: o.at.h || 0, hp: o.hp === undefined ? 1 : o.hp }, tr: null, ps: { x: 0, z: 0, y: 0, h: 0, vf: 0, vx: 0, vz: 0, W: 0.5, L: 0.5, mass: 90 } };
      const PLS = () => (o.places ? o.places() : []).filter(p => p && !p.hide), find = id => (id === 'pin' ? pinP() : PLS().find(p => p.id === id) || null), pinP = () => (this.pin7 ? { id: 'pin', x: this.pin7.x, z: this.pin7.z, r: 22, n: 'c7_m_pin' } : null);
      let key = null, park = null, chipK = '', rigC = null, sw = 0, marks = null, spec0 = this.car8(o.car, true);
      const tgt = g => (g.px !== undefined ? { x: g.px, z: g.pz, n: g.n } : { x: g.x, z: g.z, n: g.n });   // px, pz: where a car goes for a place that is reached on foot
      const box = [0, 0, 0, 0]; let boxT = 0; const free = q => { if (!q || q[0] < -30 || q[0] > 1310 || q[1] < -30 || q[1] > 750) return null; q = [clamp(q[0], 60, 1220), clamp(q[1], 60, 690)]; if (--boxT < 0) { boxT = 60; box[2] = 0; try { const e = HHud.el && HHud.el.querySelector('.hh-obj'), s = document.getElementById('stage').getBoundingClientRect(), r = e && !e.hidden ? e.getBoundingClientRect() : null, k = 1280 / (s.width || 1280); if (r && r.width) { box[0] = (r.left - s.left) * k - 70; box[1] = (r.top - s.top) * k; box[2] = (r.right - s.left) * k + 70; box[3] = (r.bottom - s.top) * k + 34; } } catch (e) {} } return box[2] && q[0] > box[0] && q[0] < box[2] && q[1] > box[1] && q[1] < box[3] ? null : q; };
      const lab = (p, d) => (p.name || t(p.n)) + (d === undefined ? '' : ' · ' + dist(d)), dist = d => (d >= 995 ? (d / 1000).toFixed(1) + (he ? ' ק״מ' : ' km') : Math.max(10, Math.round(d / 10) * 10) + (he ? ' מ׳' : ' m'));
      // the light column over the destination
      const mark = () => { const g = R.goal ? find(R.goal) : null; if (!marks) { marks = this.cyl(1.5, 26, 0xffc94a, 0, 0, 0, { alpha: 0.16, emissive: 0xffc94a, glow: 0.6, seg: 18 }); marks.castShadow = false; } marks.visible = false; if (g) marks.position.set(g.x, (HIL.ground(g.x, g.z) || 0) + 13, g.z); };
      const drv = (at, speed) => {
        const g = R.goal ? find(R.goal) : null, C = this.car8(o.car); R.mode = 'car'; this.walk = null; this.sticks = false; this.lookOn(false); this.camFn = null;
        const St = this.drive8({ rig: C.rig, spec: C.spec, kind: C.kind, pose: C.pose, at, to: g ? tgt(g) : null, crew: C.solo ? [who] : crew(), speed: speed || 0, hp: R.car.hp, free: true, help: false, tick: (dt, c, RS) => step(dt, c, RS) }); if (!St) return null;
        if (C.solo) for (const id of crew()) if (id !== who) { const r = this.rigs && this.rigs[id]; if (r && r.group.parent === W.scene) r.group.visible = false; } key = null; this.hudSync(); return St;
      };
      // Gefen beside his car, the car standing where he left it
      const stand = (q, foot) => {
        R.mode = 'foot'; const C = this.car8(o.car); rigC = C.rig; if (rigC) { W.scene.add(rigC.group); this.props.push(rigC); const y = W.ground(q.x, q.z), s = Math.sin(q.h), c = Math.cos(q.h), yf = W.ground(q.x + s * 1.3, q.z + c * 1.3), yb = W.ground(q.x - s * 1.3, q.z - c * 1.3); rigC.group.position.set(q.x, y, q.z); rigC.group.rotation.set(-Math.atan2(yf - yb, 2.6), q.h, 0, 'YXZ'); try { rigC.setLights(false); rigC.setDamage(clamp((1 - R.car.hp) * 0.9, 0, 0.9)); } catch (e) {} if (o.wait && !C.solo) crew().filter(id => id !== who).slice(0, 3).forEach((id, i) => this.seat8(rigC, id, ['passenger', 'rearL', 'rearR'][i])); }
        R.car.x = q.x; R.car.z = q.z; R.car.h = q.h; const r = this.rig(who); if (r.group.parent !== W.scene) { if (r.group.parent) r.group.parent.remove(r.group); } r.group.scale.set(1, 1, 1); r.group.rotation.set(0, 0, 0);
        let f = foot; if (!f) { for (const sd of [1.75, -1.75, 2.6, -2.6]) { const x = q.x + Math.cos(q.h) * sd, z = q.z - Math.sin(q.h) * sd, rf = HIL.roofAt(x, z); if (!(rf === rf)) { f = { x, z, yaw: q.h }; break; } } if (!f) f = { x: q.x - Math.sin(q.h) * 3.4, z: q.z - Math.cos(q.h) * 3.4, yaw: q.h }; }
        this.useMap(null, 0); this.place(who, f.x, W.ground(f.x, f.z), f.z, f.yaw, 'idle'); const w = R.w = this.walk8({ x: f.x, z: f.z, yaw: f.yaw, rig: r }); w.pitch = -0.06;
        w.wall = (x, z) => { const dx = x - R.car.x, dz = z - R.car.z, a = dx * Math.sin(R.car.h) + dz * Math.cos(R.car.h), b = dx * Math.cos(R.car.h) - dz * Math.sin(R.car.h); if (Math.abs(a) < 2.5 && Math.abs(b) < 1.15) return true; return o.wall ? !!o.wall(x, z) : false; };
        R.x = f.x; R.z = f.z; key = null; this.hudSync();
      };
      R.out = () => { if (R.busy || R.pan || R.mode !== 'car' || sw > 0) return; const c = this.car(); if (!c || Math.abs(c.vf) > 3.2) return; sw = 0.6; const q = { x: c.x, z: c.z, h: c.h }; R.car.hp = this.rideS ? this.rideS.hp : 1; this.sfx('carDoorThunk', { vol: 0.7 }); this.park(true); try { HRide.close(); } catch (e) { console.error(e); } this.rideS = null; this.parked = false; stand(q); };
      R.into = () => { if (R.busy || R.pan || R.mode !== 'foot' || sw > 0) return; sw = 0.6; this.sfx('carDoorThunk', { vol: 0.7 }); if (rigC) { try { rigC.group.parent && rigC.group.parent.remove(rigC.group); const i = this.props.indexOf(rigC); if (i >= 0) this.props.splice(i, 1); rigC.dispose && rigC.dispose(); } catch (e) {} rigC = null; } R.w = null; drv({ x: R.car.x, z: R.car.z, h: R.car.h }, 0); };
      // another car in the place of this one (at home, in the garage)
      R.setCar = id => { const q = { x: R.car.x, z: R.car.z, h: R.car.h }, w = R.w; o.car = id; spec0 = this.car8(id, true); R.car.hp = 1; if (R.mode === 'car') { this.park(true); try { HRide.close(); } catch (e) { console.error(e); } this.rideS = null; this.parked = false; drv(q, 0); } else { if (rigC) { try { rigC.group.parent && rigC.group.parent.remove(rigC.group); const i = this.props.indexOf(rigC); if (i >= 0) this.props.splice(i, 1); rigC.dispose && rigC.dispose(); } catch (e) {} rigC = null; } stand(q, w ? { x: w.x, z: w.z, yaw: w.yaw } : null); } this.sfx('carDoorThunk', { vol: 0.6 }); };
      R.setGoal = id => { R.goal = id; if (id !== 'pin') { R.back = id; this.pin7 = null; } const g = id ? find(id) : null; chipK = ''; mark(); if (R.mode === 'car') { if (g) this.goal8(tgt(g)); else { this.to8 = null; try { HRide.goal(null); } catch (e) {} } } if (!g) this.chipDel('dest'); };
      const nextGoal = () => { const L = PLS(); if (!L.length) return; const i = L.findIndex(p => p.id === R.goal), g = L[(i + 1) % L.length]; this.sfx('ui'); R.setGoal(g.id); this.toast2('c7_t_dest', { n: g.name || t(g.n) }, '#ffc94a'); key = null; };
      R.hold = on => { R.pan = !!on; key = null; if (R.w) R.w.off = !!on; if (R.mode === 'car') this.park(!!on); };
      R.nextGoal = nextGoal; R.rig = () => rigC; R.key0 = () => { key = null; };
      const core = (dt, x, z, y, h, v, c) => {
        R.x = x; R.z = z; R.y = y; R.h = h; R.v = v; if (sw > 0) sw -= dt; const near0 = R.near; R.near = null; const L = PLS(); let bd = 1e9;
        L.forEach((p, i) => { const d = hyp(p.x - x, p.z - z); p._d = d; const rr = R.mode === 'foot' ? (p.rf || p.r) : p.r; if (d < rr && Math.abs(v) < 8 && p.act && !(p.foot && R.mode === 'car') && d < bd) { bd = d; R.near = p; } });
        // names over the places nearby; the destination on a chip
        const sh = L.filter(p => p._d < (p.see || 380) && !R.pan && !R.busy).sort((a, b) => a._d - b._d).slice(0, 4), put = [];
        // two names on the same spot of the screen: the farther one goes above the nearer
        const apart = q => { if (!q) return q; let y = q[1]; for (let k = 0; k < 4; k++) { const u = put.find(e => Math.abs(e[0] - q[0]) < 190 && Math.abs(e[1] - y) < 26); if (!u) break; y = u[1] - 27; } const w = [q[0], y].concat(q.slice(2)); put.push(w); return w; };
        for (let i = 0; i < 4; i++) { const p = sh[i]; this.label(i, p ? apart(free(this.toScreen(p.x, HIL.ground(p.x, p.z) + (p._d < 30 ? 3.2 : 6), p.z))) : null, p ? lab(p, p._d > 24 ? p._d : undefined) : '', p && R.near === p ? '#7dffb0' : '#ffffff'); }
        if (R.mode === 'foot') { const d = hyp(R.car.x - x, R.car.z - z); this.label(4, d > 9 && !R.pan && !R.busy ? free(this.toScreen(R.car.x, HIL.ground(R.car.x, R.car.z) + 2.4, R.car.z)) : null, spec0.name + ' · ' + dist(d), '#9fd0ff'); R.byCar = d < 3.6; } else { R.byCar = false; this.label(4, null); }
        const g = R.goal ? find(R.goal) : null; if (g) { const d = hyp(g.x - x, g.z - z), a = wrap(Math.atan2(g.x - x, g.z - z) - h), txt = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'][((Math.round(a / (PI / 4)) % 8) + 8) % 8] + ' ' + dist(d); if (txt !== chipK) { chipK = txt; this.chip('dest', g.name || t(g.n), this.ltr(txt), '#ffc94a'); } if (g.id === 'pin' && d < g.r) { this.toast('c7_m_here', '#ffc94a'); this.sfx('ui'); R.setGoal(R.back && R.back !== 'pin' ? R.back : null); } }
        if (marks) marks.visible = !!g && !R.pan && !R.busy && hyp(g.x - x, g.z - z) > (R.mode === 'foot' ? 22 : 9);
        if (R.tr) R.tr.tick(dt, c);
        const ex = o.extra ? o.extra(R) || [] : [], stop = R.mode === 'car' && Math.abs(v) < 3.2, k = R.pan || R.busy ? 'P' : (R.near ? R.near.id + (R.near.key || '') : '-') + R.mode + (stop ? 's' : '') + (R.byCar ? 'c' : '') + (R.goal || '') + ex.map(q => q.id + (q.text || '')).join('|');
        if (k !== key) { key = k; if (R.pan || R.busy) this.btns(null); else { const B = []; if (R.near) { const p = R.near; B.push({ id: 'use', text: p.btnT ? p.btnT() : t(p.btn), keys: ['KeyE'], fn: () => { if (!R.busy && !R.pan) p.act(R); } }); } if (stop) B.push({ id: 'out', label: 'c8_b_out', keys: ['KeyF'], alt: !!R.near, fn: R.out }); if (R.byCar) B.push({ id: 'in', label: 'c8_b_in', keys: ['KeyF'], alt: !!R.near, fn: R.into }); for (const q of ex) B.push(q); if (L.length > 1 && o.dest !== false && R.mode === 'car' && (!stop || (!R.near && !Input.touchMode))) B.push({ id: 'dest', label: 'c7_c_bDest', keys: ['KeyG'], alt: true, fn: nextGoal }); this.btns(B.length ? B : null, true); } }
        if (R.near !== near0 && R.near) this.sfx('ui', { vol: 0.4 });
        if (o.tick) o.tick(dt, R, c);
      };
      const step = (dt, c, RS) => {
        if (this.failing || run !== this.run) return; R.car.x = c.x; R.car.z = c.z; R.car.h = c.h; if (RS.hp < 0.24 && !o.wreck) RS.hp = 0.24; R.car.hp = RS.hp; this.rigsTick(dt); this.movesTick(dt);   // a car that is only driven around does not end the game: it smokes and goes on
        core(dt, c.x, c.z, c.y, c.h, c.vf || 0, c);
      };
      R.foot = dt => { const w = R.w; if (!w || R.mode !== 'foot') return; if (!R.pan && !R.busy) this.foot8(w); const p = R.ps; p.vx = (w.x - p.x) / Math.max(dt, 0.001); p.x = w.x; p.z = w.z; p.y = w.y; p.h = w.yaw; core(dt, w.x, w.z, w.y, w.yaw, 0, p); };
      this.sceneTick = dt => { this.rigsTick(dt); this.movesTick(dt); R.foot(dt); if (o.scene) o.scene(dt, R); };
      this.mapFoot = () => (R.mode === 'foot' && R.w ? { x: R.w.x, z: R.w.z, h: R.w.yaw } : null); this.onLeave(() => { this.mapFoot = null; this.R8 = null; });
      this.mapApi = { places: () => PLS().map(p => ({ id: p.id, n: p.n, x: p.x, z: p.z })), cur: () => R.goal || '', back: () => R.back || '', can: () => !R.busy && !R.pan, set: (id, pin) => { if (R.busy || R.pan) return false; if (id === 'pin') { if (!pin) return false; this.pin7 = { x: pin.x, z: pin.z }; } else if (!find(id)) return false; R.setGoal(id); const g = find(id); this.sfx('ui'); this.toast2('c7_t_dest', { n: g.name || t(g.n) }, '#ffc94a'); key = null; return true; } };
      if (o.traffic !== false) R.tr = this.traffic8({ n: o.traffic, police: o.police, quiet: o.quiet, onHit: o.onHit });
      if (o.on === 'foot') stand({ x: o.at.x, z: o.at.z, h: o.at.h || 0 }, o.foot); else if (!drv({ x: o.at.x, z: o.at.z, h: o.at.h || 0 }, o.speed)) return null;
      mark(); this.info = () => ({ mode: R.mode, x: Math.round(R.x), z: Math.round(R.z), y: Math.round(R.y), v: Math.round(R.v), near: R.near ? R.near.id : null, goal: R.goal, pan: R.pan, busy: R.busy, byCar: !!R.byCar, hp: Math.round(R.car.hp * 100), tr: R.tr ? R.tr.cars.filter(q => q.on).length : 0 });
      return R;
    },
    // a place by its id, snapped to the map (the two towns without a fixed point take the map's own place record)
    place8(id) {
      const p = PL[id]; if (!p) return null; if (!p.ok) { p.ok = true; try { if (id === 'pardes' || id === 'magal' || id === 'hadera') { const key = id === 'pardes' ? 'פרדס חנה' : id === 'magal' ? 'מגל' : 'חדרה'; const q = (HIL.D.idx.places || []).find(v => v[0] === key || (id === 'pardes' && v[0].indexOf(key) === 0)); if (q) p.at = [q[2], q[3]]; } const s = this.snap8(p.at[0], p.at[1], { maxCls: 5, r: 900 }); p.x = s.x; p.z = s.z; } catch (e) { p.x = p.at[0]; p.z = p.at[1]; } }
      return p;
    },
    // where Sunny waits (the base, on the map of Los Angeles): in the open city, not in the middle of a mission
    sunnyAt8() { const D = this.DEST7; return this.CHS[8] && this.CH && this.CH.n === 7 && this.ended && D && D.base ? { x: D.base.x, z: D.base.z } : null; },
    // the hour of Israel's open world
    hour8() { return TIMES[this.il8().tm] || 'noon'; }
  });

  // a finger that opens a window is still on the glass when the window appears: only a press that began inside the window counts
  const panel0 = S.panel7; S.panel7 = function (o) {
    const P = panel0.call(this, o); if (!P || !P.el || !((this.CH && this.CH.n === 8) || /c8-/.test(o.cls || ''))) return P;
    let own = false; P.el.addEventListener('pointerdown', () => { own = true; }, true);
    P.el.addEventListener('click', e => { if (e.detail && !own) { e.preventDefault(); e.stopPropagation(); } }, true); return P;
  };

  // the round map while driving: Sunny's yellow S at the base (Los Angeles)
  if (window.HRide) { const prev = HRide.mapExtra; HRide.mapExtra = (g, v) => { if (prev) { try { prev(g, v); } catch (e) {} } const q = S.active && S.land !== 'il' && S.sunnyAt8 ? S.sunnyAt8() : null; if (!q) return; const dx = q.x - v.x, dz = q.z - v.z, R = v.sz / 2, k = v.k; let bx = (dx * v.ct - dz * v.st) * k, by = (dx * v.st + dz * v.ct) * k; const l = hyp(bx, by), m = R - 13; if (l > m) { bx *= m / l; by *= m / l; } bx += R; by += R; g.fillStyle = '#ffd23a'; g.strokeStyle = '#15120a'; g.lineWidth = 2; g.beginPath(); g.arc(bx, by, 9, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#15120a'; g.font = '900 13px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('S', bx, by + 0.5); }; }
})();
