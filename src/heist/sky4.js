/* HSky4 (window.HSky4): chapter 3, mission 4 "LOS ANGELES" — the flight segments, on HFly (the NESHER, its weapons, the
   enemies, the tasks) over HLA (the one LA map). Hebrew first + English (LANG). three.js r128 through Heist.T; no imports,
   no external assets, no localStorage, no wall clock: everything runs on the game dt (nothing moves while paused).

   ======================================================================================= THE API AS BUILT
   HSky4.open(H, opts) -> true | false   (false when HFly or HLA is missing or H.renderer is null)
     opts = { seg: 'takeoff' | 'airwar' | 'lift' | 'escape', crew: { yoav, hadar, ido, nehorai, dolev, gefen } (rigs LENT
       by the story), aboard: [ids], seat: 'pilot' | 'gunner', quality, seen: [film names] | { name: true } (films to
       skip), onEvent(ev), onDone(result), onFail(kind, retry), cp (added: the checkpoint to start at) }
     It calls HLA.build(H, { preset, q }) itself (idempotent; a built map starts at once, else a black holding interior
     waits for the build), sets the hour with HLA.setTime and opens HFly over HLA.world. It never disposes the map.
     The crew: every lent rig's parent, position, rotation, scale and visibility are recorded at open and put back on
     close (HFly seats them with setCrew / board; HSky4 stands Yoav and Nehorai on the overwatch roof itself). Without
     crew HSky4 makes its own six (HModels.person x5 + the HD Gefen when HHD is ready), cached per renderer, freed by stop().
   HSky4.close({ black }) (idempotent; closes HFly, gives the rigs back, restores the interior the story had; black keeps
     HHud's fade at 1, else it fades in over 0.4 s) . HSky4.stop() = close + drop the caches . HSky4.active . HSky4.seg .
     HSky4.phase (the checkpoint, 'loading', 'stub' or 'off') . HSky4.setQuality(q) . HSky4.retry() (added)
   'takeoff' (step 7, golden hour into dusk). Checkpoints liftoff / gates / pickup / dogfight.
     liftoff: NESHER on COBRA TOWER's pad (Ido flies, Hadar on the right door gun, Gefen + Dolev in the back), Cobra
       squads burst onto the roof (film 'lift'); climb into the ring above the roof and hold it.
     gates: Sunny's course through downtown, 6 rings: off the tower, south, west down a street, north up another, under the
       sky-bridge, back east. Sunny teaches each control as it is needed (desktop and touch wording), with a key tip
       under the heading tape (HFly's own full key strip is off: help: false; the tips swap keys <-> touch labels live).
     pickup: two Cobra nests pin Yoav and Nehorai on the overwatch roof (the guns / rockets lesson), then land on their
       roof (yellow ring) and they board (HFly.board). A 4-minute timer (timeout).
     dogfight: the Queen's second helicopter rises behind the towers (film 'queen'); a boss in 3 phases (HFly 'boss'),
       two escorts at 66 %; at 12 % (or if a rocket finishes her) she is taken over by a scripted wreck that autorotates
       into THE WASH (or the stadium if nearer) and settles there, smoking: she survives (film 'down'). Then onDone.
   'airwar' (step 8, night). Checkpoints war / jobs / canyon.
     war: film 'war' over the east side (HLA.skirmish street battles, burning wrecks, tracers); three jobs in any order:
       convoy — six Jackal vehicles (5 on med, 4 on low) roll from the yard to Sunny's garage along HLA roads when NESHER comes within 560 m
         of the yard, after 150 s, or when another job is done; they shoot the garage (an HFly friend, 2600 hp) once
         within 260 m; the garage lost = fail 'friendLost'.
       nests — four Cobra rooftop nests and a squad 270-400 m round the garage; then land in Sunny's lot and hold
         6 s while the gear is loaded (NESHER frozen, a breather).
       trucks — two Jackal launcher trucks and two escorts (one on low) going back and forth on THE 99 (flares lesson
         on the first lock).
       Budget (med / low): past 320 / 200 m a car this file spawns is drawn as one instance of HLAKit.vehicleLOD(kind)
       (one InstancedMesh per kind), every wreck is that merged mesh in a dark tint, and its cars cast no shadows.
       Seat switching (C / SEAT): pilot -> Hadar's door gun (R) -> Dolev's door gun (L) -> pilot; the autopilot circles.
     jobs: the same as war after the first job is done (a retry keeps the jobs already done; no film).
     canyon: fly to the hills; two Gardener helicopters come off the ridge; then hover low over the canyon LZ under
       THE ORCHID and the four rope down (HFly.drop(['yoav', 'gefen', 'nehorai', 'dolev'])); film 'drop'; onDone.
   'lift' / 'escape': stubs (the next step builds them): they open, finish after two frames through the holding interior
     and call onDone({ ok: true, seg, stub: true, podHp: 1, ... }).
   Result: { ok, seg, time (game seconds since open, retries included), retries, stats (HFly.stats()), podHp (null in
     takeoff / airwar; 1 in the stubs), kills: { air, jackal, cobra, gardener } (air = every air kill; the others ground
     kills by faction), films: [names played], cp (the last checkpoint), queenDown (takeoff), jobs: [order done]
     (airwar), dropped: [ids] (airwar), stub (lift / escape) }
   Fails: onFail(kind, retry) with kind 'crash' (2.5 s after the crash) | 'timeout' (the pick-up) | 'friendLost' (the
     garage) | 'podLost' (only through lose() here); retry() restarts the checkpoint with a repaired NESHER, the
     kills of that try taken back. Without onFail it retries by itself after 2 s (game time).
   Events (onEvent): everything HFly emits (ev.type as HFly's), plus { type: 'checkpoint', cp, how }, { type: 'film',
     name, state: 'start' | 'end', skipped }, { type: 'job', job, state }, { type: 'fail', kind, cp },
     { type: 'retry', cp, retries }, { type: 'queenDown', x, z, where }, { type: 'done', result }, all with src: 'sky'.
   Films: letterboxed, HFly frozen, the flight HUD hidden; skip = Enter / Space / E, or the skip button (touch, top
     right under the bar). While a film runs the stage gets the class 'sk-filming', which lifts HLAKit's subtitles
     (#lk-ui .lk-sub) above the bottom bar.
     Names: lift, queen, down (takeoff); war, drop (airwar). opts.seen skips them; T.fast plays them 6x faster.
   TESTS: HSky4.T = { bot, fast, god } (mirrored into HFly.T and HLA.T, and fast into HLAKit.T.fast);
     HSky4.goto(seg, cp) (jumps inside the open segment or opens it at cp), HSky4.win() (finishes the current beat: a
     film, the climb, a gate, the nests, the landing, the boarding, the Queen, a job, the Gardeners, the drop; repeated
     calls finish the segment), HSky4.lose(kind), HSky4.shot(name) ('chase' 'cockpit' 'gunner' 'front' 'side' 'rear'
     'top' 'low' 'door' 'q34' through HFly.shot, plus 'wide' (a high view of the current beat) and null; null during a
     film goes back to the film's camera), HSky4.debug().
     With T.bot the segment plays itself to the end (the HFly bot flies, films are skipped when T.fast is on too).

   ======================================================================================= DIFFERENCES FROM THE CONTRACT
   - The canyon drop is yoav, gefen, nehorai and dolev (the spec's who-is-where table, HOrchid's ground team), not the
     contract's "(Gefen, Hadar, Dolev, Nehorai)": Hadar stays on the door gun for 'lift', as the table says.
   - Hadar's door gun is the RIGHT one in this module (the tower's Cobras and the first targets are on that side); Dolev
     takes the left one in the seat cycle.
   - Added: opts.cp, HSky4.retry(), HSky4.phase, the events above, the result fields beyond the contract's
     (films, cp, queenDown, jobs, dropped, stub), close({ black }).
   - kills.air counts every helicopter brought down (escorts, Gardeners); the Queen is not a kill (she survives):
     result.queenDown says she went down.
   - Core edits (fix level): fly.js HFly.objective passed plain strings to HHud.setObjective, which reads { t, done }:
     the objective lines showed empty. Fixed in fly.js (noted in its header). la.js: on low the salvage yard's car
     stacks (~80k tris) are culled past 420 m (was 650 m): the airwar view over the yard went over the low budget.

   ======================================================================================= MEASURED (SwiftShader, stepped)
   Peak per frame over whole bot runs (draw calls / triangles / skinned rigs / particle quads / point lights); decals are
   HLAKit fx's ring, capped at 256 / 128 / 64 by construction.
     high he      takeoff 225 / 1.04M / 12 / 1875 / 4      airwar 356 / 1.09M / 18 / 1793 / 4   (budget 450 / 1.5M / 44 / 3000 / 4)
     phone med en takeoff 194 / 498k  /  7 / 1200 / 2      airwar 245 / 610k  / 17 / 1404 / 2   (budget 260 / 700k / 26 / 1500 / 2)
     low he       takeoff 126 / 313k  /  4 /  598 / 0      airwar 139 / 340k  /  5 /  599 / 0   (budget 160 / 350k / 16 /  600 / 0)
   Real-speed length (the bot at game speed, no skips): takeoff 190 s (lift film 10 s, rings 16-88 s, pick-up 88-131 s,
   the Queen 131-176 s with the down film); airwar 276 s (war film 12 s, jobs 38-122 s, canyon 122-257 s, drop film
   257-266 s). The real-input runs flew the rings in 71-122 s and the pick-up in 39-45 s, near the bot's pace; a first
   play with the Queen, retries and the dialogue is likely 4-6 min for takeoff and 6-9 min for airwar.
*/
(function () {
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sat = v => clamp(v, 0, 1), lerp = (a, b, k) => a + (b - a) * k;
  const sstep = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hyp = Math.hypot, wrap = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
  const easeIO = k => k * k * (3 - 2 * k), easeO = k => 1 - (1 - k) * (1 - k) * (1 - k);
  const en = () => typeof LANG !== 'undefined' && LANG === 'en';
  const IDS = ['yoav', 'hadar', 'ido', 'nehorai', 'dolev', 'gefen'];
  const GROUND4 = ['yoav', 'gefen', 'nehorai', 'dolev'];
  const R = { radio: true };
  let GEN = 0, K = null, CACHE = null, CSS_ON = false;

  /* ======================================================================= test flags, mirrored into HFly / HLA / HLAKit */
  const T0 = { bot: false, fast: false, god: false };
  const T = {};
  for (const k of ['bot', 'fast', 'god']) Object.defineProperty(T, k, { enumerable: true, get: () => T0[k], set: v => { T0[k] = !!v; mirror(); } });
  function mirror() {
    for (const M of [window.HFly, window.HLA]) if (M && M.T) for (const k in T0) M.T[k] = T0[k];
    if (window.HLAKit && HLAKit.T) HLAKit.T.fast = T0.fast;
  }
  const fastK = () => (T0.fast ? 6 : 1);

  /* ======================================================================= strings */
  function tx(k, v) {
    const s = STR[k]; let r = s ? (en() ? s[1] : s[0]) : k;
    if (r.indexOf('|') >= 0) { const a = r.split('|'); r = a[(Math.random() * a.length) | 0]; }
    if (v) for (const n in v) r = r.split('{' + n + '}').join(v[n]);
    return r;
  }
  const touch = () => !!(typeof Input !== 'undefined' && Input.touchMode);   // Input is a top-level const (not on window)
  // a line key with an optional touch variant (key + 'T')
  const txi = k => tx(touch() && STR[k + 'T'] ? k + 'T' : k);

  /* ======================================================================= the HFly / HLA / HLAKit / HAudio / HHud seams */
  const F = () => window.HFly;
  function sfx(n, o) { try { if (window.HAudio && HAudio.sfx) HAudio.sfx(n, o || {}); } catch (e) {} }
  function music(name, k) { try { if (window.HAudio && HAudio.music) { if (K && K.music !== name) { HAudio.music(name); K.music = name; } if (k !== undefined && HAudio.musicIntensity) HAudio.musicIntensity(k); } } catch (e) {} }
  // Heist, HHud and Input are top-level consts of their scripts (not window properties): reach them by name
  const HHUD = () => (typeof HHud !== 'undefined' ? HHud : null), HEIST = () => (typeof Heist !== 'undefined' ? Heist : null);
  function hud(fn) { try { const h = HHUD(); if (h && h.$ && h.ready !== false) fn(h); } catch (e) {} }
  function emitEv(ev) {
    ev.src = 'sky'; if (!K || !K.o.onEvent) return; try { K.o.onEvent(ev); } catch (e) { console.error('HSky4 onEvent', e); }
  }

  /* ======================================================================= the six: lent rigs (recorded, given back) or our own */
  function lend(rig) {
    const g = rig.group; K.lent.push({ rig, parent: g.parent || null, p: g.position.clone(), q: g.quaternion.clone(), s: g.scale.clone(), v: g.visible });
  }
  function giveBackAll(k) {
    for (const b of k.lent) {
      const g = b.rig.group; try { if (g.parent) g.parent.remove(g); if (b.parent) b.parent.add(g); g.position.copy(b.p); g.quaternion.copy(b.q); g.scale.copy(b.s); g.visible = b.v; } catch (e) { console.error('HSky4 give back', e); }
      try { b.rig.setPose('idle', 0, 1); } catch (e) {}
    }
    k.lent.length = 0;
    for (const id in k.own) { const g = k.own[id].group; if (g.parent) g.parent.remove(g); g.visible = true; }
  }
  function ownRig(H, id) {
    if (!CACHE || CACHE.r !== H.renderer) { freeCache(); CACHE = { r: H.renderer, rigs: {} }; }
    let rig = CACHE.rigs[id]; if (rig) return rig;
    try { if (id === 'gefen' && window.HHD && HHD.ready && HHD.person) rig = HHD.person('gefen', { outfit: 'combat' }); } catch (e) { rig = null; }
    if (!rig && window.HModels && HModels.person) { try { rig = HModels.person(id, { outfit: 'combat' }); } catch (e) { rig = null; } }
    if (!rig) { const T = H.T, g = new T.Group(); const m = new T.Mesh(new T.BoxGeometry(0.5, 1.8, 0.35), new T.MeshStandardMaterial({ color: 0x404850 })); m.position.y = 0.9; g.add(m); rig = { group: g, setPose() {}, dispose() { m.geometry.dispose(); m.material.dispose(); } }; }
    rig.group.userData.rlSkip = true; CACHE.rigs[id] = rig; return rig;
  }
  function freeCache() { if (!CACHE) return; for (const id in CACHE.rigs) { const r = CACHE.rigs[id]; try { if (r.group.parent) r.group.parent.remove(r.group); if (r.dispose) r.dispose(); } catch (e) {} } CACHE = null; }
  const rigOf = id => K.crew[id];
  function crewSet(list, gun) {
    // list: who is aboard; gun: 'hadar' | 'dolev' (the door gunner), the rest ride as passengers
    const fl = F(); if (!fl || !fl.active) return; K.seatBusy = true;
    const g = gun || K.gunId || 'hadar', pax = [];
    for (const id of ['gefen', 'dolev', 'yoav', 'nehorai', 'hadar']) if (id !== g && list.indexOf(id) >= 0) pax.push({ id, rig: rigOf(id) });
    fl.setCrew({ pilot: { id: 'ido', rig: rigOf('ido') }, gunner: list.indexOf(g) >= 0 ? { id: g, rig: rigOf(g), side: g === 'dolev' ? 'L' : 'R' } : null, pax });
    K.gunId = g; K.aboard = list.slice(); K.seatBusy = false;
  }
  // stand a rig in the world (not in NESHER): the overwatch pair, the dropped four
  function stand(id, x, y, z, h) { const r = rigOf(id), g = r.group; if (g.parent !== K.world.scene) { if (g.parent) g.parent.remove(g); K.world.scene.add(g); } g.position.set(x, y, z); g.rotation.set(0, h || 0, 0); g.scale.setScalar(1); g.visible = true; K.standing[id] = { x, y, z, h: h || 0, pose: 'idle' }; }

  /* ======================================================================= the little UI: letterbox, title card, key tip, skip, fail card */
  const CSS = `
  #sk-ui { position:absolute; inset:0; pointer-events:none; z-index:6; font-family:var(--body, Rubik, sans-serif); color:#fff; overflow:hidden; user-select:none; -webkit-user-select:none; }
  #sk-ui .sk-lb { position:absolute; left:0; right:0; height:0; background:#000; transition:height .55s ease; }
  #sk-ui .sk-lb.t { top:0; } #sk-ui .sk-lb.b { bottom:0; }
  #sk-ui.film .sk-lb { height:10.5%; }
  #sk-ui .sk-card { position:absolute; left:50%; top:22%; transform:translateX(-50%) scale(var(--u,1)); transform-origin:top center; text-align:center; opacity:0; transition:opacity .7s ease; white-space:nowrap; }
  #sk-ui .sk-card.on { opacity:1; }
  #sk-ui .sk-card b { display:block; font:400 66px/1 'Bebas Neue', Impact, sans-serif; letter-spacing:4px; color:#fff; text-shadow:0 3px 0 #000, 0 0 26px rgba(255,159,67,.55); }
  #sk-ui .sk-card i { display:block; font-style:normal; font-weight:600; font-size:17px; letter-spacing:2px; color:#ffd7a8; margin-top:8px; text-shadow:0 1px 3px #000, 0 0 8px #000; }
  #sk-ui .sk-card.fail b { color:#ff6a55; text-shadow:0 3px 0 #000, 0 0 26px rgba(255,60,40,.5); }
  #sk-ui .sk-tip { position:absolute; left:50%; top:128px; transform:translateX(-50%) scale(var(--u,1)); transform-origin:top center; display:flex; gap:14px; align-items:center; padding:7px 15px 7px 13px; border-radius:11px; background:rgba(8,10,12,.66); border:1px solid rgba(255,159,67,.5); box-shadow:0 4px 18px rgba(0,0,0,.45); font-size:16px; font-weight:600; opacity:0; transition:opacity .35s ease; white-space:nowrap; }
  #sk-ui .sk-tip.on { opacity:1; }
  #sk-ui .sk-tip span { display:flex; gap:7px; align-items:center; }
  #sk-ui .sk-tip kbd { font:700 13px/1 ui-monospace, Menlo, Consolas, monospace; padding:5px 8px 4px; border-radius:6px; background:#ff9f43; color:#141414; box-shadow:0 2px 0 #9a5a1c; direction:ltr; }
  #sk-ui .sk-tip u { text-decoration:none; height:6px; width:110px; border-radius:3px; background:rgba(255,255,255,.18); overflow:hidden; display:none; }
  #sk-ui .sk-tip u.on { display:block; } #sk-ui .sk-tip u i { display:block; height:100%; width:0; background:#ff9f43; }
  #stage.sk-filming #lk-ui .lk-sub, .sk-filming #lk-ui .lk-sub { bottom:calc(10.5% + 10px); }
  #sk-ui .sk-skip { position:absolute; right:3%; top:calc(10.5% + 10px); pointer-events:auto; touch-action:none; display:none; padding:8px 18px; border-radius:20px; border:1px solid rgba(255,255,255,.3); background:rgba(10,10,10,.6); color:#fff; font:700 15px/1 var(--body, Rubik, sans-serif); letter-spacing:1px; }
  #sk-ui.film .sk-skip.on { display:block; }
  #stage.compact #sk-ui .sk-skip { font-size:21px; padding:12px 24px; }
  #sk-ui.rtl .sk-tip, #sk-ui.rtl .sk-card { direction:rtl; }
  `;
  const ui = {
    $: null,
    open(H) {
      if (this.$) this.close();
      if (!CSS_ON || !document.getElementById('sk-css')) { const st = document.createElement('style'); st.id = 'sk-css'; st.textContent = CSS; document.head.appendChild(st); CSS_ON = true; }
      const host = (H && H.stage) || document.getElementById('stage') || document.body, root = document.createElement('div'); root.id = 'sk-ui';
      root.innerHTML = '<div class="sk-lb t"></div><div class="sk-lb b"></div><div class="sk-card"><b></b><i></i></div><div class="sk-tip"></div><button class="sk-skip" tabindex="-1" type="button"></button>';
      host.appendChild(root); const q = s => root.querySelector(s);
      this.$ = { root, host, card: q('.sk-card'), cardB: q('.sk-card b'), cardI: q('.sk-card i'), tip: q('.sk-tip'), skip: q('.sk-skip'), onSkip: null, cardT: 0, tipT: 0, tipK: '' };
      const $ = this.$; $.skip.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if ($.onSkip) $.onSkip(); });
      this.lang();
    },
    lang() { const $ = this.$; if (!$) return; $.root.classList.toggle('rtl', !en()); $.skip.textContent = tx('sk_skip'); },
    close() { if (!this.$) return; try { this.$.host.classList.remove('sk-filming'); this.$.root.remove(); } catch (e) {} this.$ = null; },
    film(on) { if (!this.$) return; this.$.root.classList.toggle('film', !!on); try { this.$.host.classList.toggle('sk-filming', !!on); } catch (e) {} },
    skip(on, fn) { const $ = this.$; if (!$) return; $.onSkip = on ? fn : null; $.skip.classList.toggle('on', !!on); },
    card(title, sub, cls, secs) { const $ = this.$; if (!$) return; if (!title) { $.card.classList.remove('on'); $.cardT = 0; return; } $.cardB.textContent = title; $.cardI.textContent = sub || ''; $.card.className = 'sk-card on ' + (cls || ''); $.cardT = secs === undefined ? 3.4 : secs; },
    // tip: [[key, text], ...] | null; prog: 0..1 shows a bar
    tip(pairs, secs, prog) {
      const $ = this.$; if (!$) return; if (!pairs) { $.tip.classList.remove('on'); $.tipT = 0; $.tipK = ''; return; }
      const key = JSON.stringify(pairs) + (prog === undefined ? '' : 'p'); if (key !== $.tipK) { $.tipK = key; $.tip.innerHTML = ''; for (const p of pairs) { const s = document.createElement('span'); if (p[0]) { const k = document.createElement('kbd'); k.textContent = p[0]; s.appendChild(k); } const t = document.createElement('em'); t.style.fontStyle = 'normal'; t.textContent = p[1]; s.appendChild(t); $.tip.appendChild(s); }
        const u = document.createElement('u'); u.innerHTML = '<i></i>'; $.tip.appendChild(u); $.bar = u; }
      if ($.bar) { $.bar.classList.toggle('on', prog !== undefined); if (prog !== undefined) $.bar.firstChild.style.width = Math.round(sat(prog) * 100) + '%'; }
      $.tip.classList.add('on'); $.tipT = secs === undefined ? 1e9 : secs;
    },
    tick(dt) { const $ = this.$; if (!$) return; if ($.cardT > 0) { $.cardT -= dt; if ($.cardT <= 0) $.card.classList.remove('on'); } if ($.tipT > 0 && $.tipT < 1e8) { $.tipT -= dt; if ($.tipT <= 0) $.tip.classList.remove('on'); } },
  };
  // the key tips: desktop keys or the touch buttons' own labels
  const TIPS = {
    climb: () => touch() ? [['▲', tx('sk_t_hold')], ['', tx('sk_t_climb')]] : [['SPACE', tx('sk_t_hold')], ['', tx('sk_t_climb')]],
    fly: () => touch() ? [[tx('sk_k_stick'), tx('sk_t_fly')], [tx('sk_k_drag'), tx('sk_t_look')]] : [['W', tx('sk_t_fwd')], [tx('sk_k_mouse'), tx('sk_t_nose')]],
    sink: () => touch() ? [['▼', tx('sk_t_sink')], ['▲', tx('sk_t_climb')]] : [['SHIFT', tx('sk_t_sink')], ['SPACE', tx('sk_t_climb')]],
    turn: () => touch() ? [[tx('sk_k_drag'), tx('sk_t_turn')]] : [[tx('sk_k_mouse'), tx('sk_t_turn')], ['A / D', tx('sk_t_slide')]],
    guns: () => touch() ? [[tx('sk_k_fire'), tx('sk_t_guns')], [tx('sk_k_rkt'), tx('sk_t_rkts')]] : [['LMB', tx('sk_t_guns')], ['RMB', tx('sk_t_rkts')]],
    land: () => touch() ? [[tx('sk_k_land'), tx('sk_t_auto')], ['▼', tx('sk_t_gentle')]] : [['E', tx('sk_t_auto')], ['SHIFT', tx('sk_t_gentle')]],
    flare: () => touch() ? [[tx('sk_k_flare'), tx('sk_t_flare')]] : [['F', tx('sk_t_flare')]],
    seat: () => touch() ? [[tx('sk_k_seat'), tx('sk_t_seat')]] : [['C', tx('sk_t_seat')]],
    hover: () => touch() ? [['▼', tx('sk_t_low')], ['', tx('sk_t_hoverRing')]] : [['SHIFT', tx('sk_t_low')], ['', tx('sk_t_hoverRing')]],
    cam: () => touch() ? [[tx('sk_k_cam'), tx('sk_t_cam')]] : [['V', tx('sk_t_cam')]],
  };
  function tip(name, secs, prog) { if (!K) return; K.tipName = prog === undefined ? name : null; K.tipTouch = touch(); ui.tip(name ? TIPS[name]() : null, secs, prog); }

  /* ======================================================================= lines: a paced queue (one line at a time, HLAKit.say's own queue stays short) */
  function sayNow(who, key, o) {
    const text = typeof key === 'function' ? key() : txi(key); if (!text) return 0;
    let d = 0; try { d = F().say(who, text, Object.assign({}, o || {})) || 0; } catch (e) { d = 0; }
    return d || (1.6 + text.length * 0.055) / fastK();
  }
  function talk(lines, o) { if (!K) return; if (o && o.clear) talkClear(); for (const l of lines) K.talk.push(l); }
  function talkClear() { if (!K) return; K.talk.length = 0; K.talkT = 0; try { if (window.HLAKit && HLAKit.sayClear) HLAKit.sayClear(); } catch (e) {} }
  const talking = () => K && (K.talk.length > 0 || K.talkT > 0);
  function talkTick(dt) {
    if (K.talkT > 0) K.talkT -= dt;
    if (K.talkT <= 0 && K.talk.length) { const l = K.talk.shift(); if (typeof l === 'function') { l(); K.talkT = 0; return; } if (l[0] === 'wait') { K.talkT = l[1] / fastK(); return; } K.talkT = sayNow(l[0], l[1], l[2]) + 0.3 / fastK(); K.lastLineT = K.time; }
  }

  /* ======================================================================= the script: one generator per checkpoint, stepped once a frame */
  function* wait(s) { let t = 0; while (t < s) { t += K.dt * fastK(); yield; } }
  function* until(fn) { while (!fn()) yield; }
  function* quiet(max) { let t = 0; while (talking() && t < (max || 30)) { t += K.dt * fastK(); yield; } }
  function coTick() { const co = K.co; if (!co) return; let r; try { r = co.next(); } catch (e) { console.error('HSky4 script', e); r = { done: true }; } if (r.done && K && K.co === co) K.co = null; }

  /* ======================================================================= films */
  function seenHas(name) { const s = K.o.seen; if (!s) return false; if (Array.isArray(s)) return s.indexOf(name) >= 0; if (s instanceof Set) return s.has(name); return !!s[name]; }
  function* film(name, dur, fn, lines) {
    if (seenHas(name) && !K.forceFilm) return false;
    const fl = F(); K.film = { name, t: 0, dur, skip: false }; K.films.push(name); emitEv({ type: 'film', name, state: 'start' });
    fl.freeze(true); fl.hud(false); ui.film(true); tip(null); ui.skip(true, () => { if (K && K.film) K.film.skip = true; });
    K.filmCam = (dt, cam) => { if (!K || !K.film) return; try { fn(sat(K.film.t / K.film.dur), cam, K.film.t); } catch (e) { console.error('HSky4 film', name, e); } }; fl.cam(K.filmCam);
    if (lines) talk(lines);
    while (K.film && K.film.t < dur && !K.film.skip) { K.film.t += K.dt * fastK(); yield; }
    const skipped = !!(K.film && K.film.skip); if (skipped) talkClear();
    endFilm(); emitEv({ type: 'film', name, state: 'end', skipped }); return true;
  }
  function endFilm() { if (!K || !K.film) return; K.film = null; K.filmCam = null; const fl = F(); if (fl && fl.active) { fl.cam(null); fl.freeze(false); fl.hud(true); } ui.film(false); ui.skip(false); }
  function keyCap(e) {
    if (!K || !K.film || e.repeat) return; const c = e.code;
    if (c === 'Enter' || c === 'Space' || c === 'KeyE' || c === 'NumpadEnter') { e.preventDefault(); e.stopImmediatePropagation(); K.film.skip = true; }
  }
  // camera helpers: a shot between two keys { p, l, f }
  function camSet(cam, p, l, f) { cam.position.set(p[0], p[1], p[2]); cam.up.set(0, 1, 0); cam.lookAt(l[0], l[1], l[2]); if (f) cam.fov = f; }
  function camLerp(cam, k, A, B) { const e = easeIO(sat(k)); const p = [0, 1, 2].map(i => lerp(A.p[i], B.p[i], e)), l = [0, 1, 2].map(i => lerp(A.l[i], B.l[i], e)); camSet(cam, p, l, lerp(A.f || 50, B.f || 50, e)); }
  const heliP = () => { const s = F().state(); return s ? [s.x, s.y, s.z, s.h] : [0, 0, 0, 0]; };

  /* ======================================================================= map helpers */
  const _sol = [];
  function topAt(x, z) { const W = K.world; let y = W.ground(x, z); const n = W.solids(x, z, 0.5, _sol); for (let i = 0; i < n; i++) { const c = _sol[i]; if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ && c.y1 > y) y = c.y1; } return y; }
  // a flat roof near (x, z) with its top between y0 and y1, at least `far` from the points in avoid
  function roofNear(x, z, rad, y0, y1, avoid, far) {
    const W = K.world, list = []; const n = W.solids(x, z, rad, list); let best = null, bs = -1e9;
    for (let i = 0; i < n; i++) { const c = list[i]; if (c.flat === false || c.kind === 'crane') continue; if (c.y1 < y0 || c.y1 > y1) continue; const w = c.maxX - c.minX, d = c.maxZ - c.minZ; if (w < 10 || d < 10) continue;
      const cx = (c.minX + c.maxX) / 2, cz = (c.minZ + c.maxZ) / 2; if (topAt(cx, cz) > c.y1 + 0.5) continue;
      if (avoid && avoid.some(a => hyp(a[0] - cx, a[2] - cz) < (far || 60))) continue;
      const s = -hyp(cx - x, cz - z) + Math.min(w, d) * 0.4; if (s > bs) { bs = s; best = [cx, c.y1, cz]; } }
    return best;
  }
  function roadNear(x, z) { const rd = K.world.roads; if (!rd || !rd.nearest) return [x, z]; try { const r = rd.nearest(x, z, true); const nd = typeof r === 'number' ? rd.nodes[r] : r; if (nd && nd.x !== undefined) return [nd.x, nd.z]; } catch (e) {} return [x, z]; }
  function washPoint(x, z) { // the nearest point of THE WASH's centre line
    const L = window.HLA.LM.wash; let best = null, bd = 1e9;
    for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; for (let k = 0; k <= 20; k++) { const px = lerp(a[0], b[0], k / 20), pz = lerp(a[1], b[1], k / 20), d = hyp(px - x, pz - z); if (d < bd) { bd = d; best = [px, pz]; } } }
    return { x: best[0], z: best[1], d: bd };
  }

  /* ======================================================================= open / close */
  const SEGS = {};
  const SK = { active: false, seg: null, phase: 'off' };
  Object.defineProperty(SK, 'T', { enumerable: true, get: () => T, set: v => { Object.assign(T, v || {}); } });

  SK.open = function (H, o) {
    H = H || HEIST(); o = o || {};
    if (!window.HFly || !window.HLA || !H || !H.renderer) return false;
    if (K) SK.close();
    const seg = SEGS[o.seg] ? o.seg : 'takeoff', q = ['high', 'med', 'low'].indexOf(o.quality) >= 0 ? o.quality : (['high', 'med', 'low'].indexOf(H.q) >= 0 ? H.q : 'high');
    mirror();
    K = { H, o, seg, q, gen: ++GEN, time: 0, dt: 0, retries: 0, cp: null, cpI: 0, co: null, flags: {}, kills: { air: 0, jackal: 0, cobra: 0, gardener: 0 }, kills0: null,
      films: [], lent: [], own: {}, crew: {}, aboard: [], standing: {}, gunId: 'hadar', talk: [], talkT: 0, lastLineT: 0, film: null, failed: null, pendingFail: null, crashT: 0, autoRetry: 0,
      finishing: null, prevInt: H.interior || null, prevState: H.state, world: null, flyOpen: false, started: false, stubN: 0, music: null, diff0: null, skirm: [], props: [], ents: {}, tipName: null,
      jobs: null, jobsSaved: null, jobOrder: [], dropped: [], queenDown: false, listeners: [] };
    for (const id of IDS) { const rig = o.crew && o.crew[id]; if (rig && rig.group) { lend(rig); K.crew[id] = rig; } else { K.crew[id] = ownRig(H, id); K.own[id] = K.crew[id]; } }
    const T3 = H.T; K.holdScene = new T3.Scene(); K.holdScene.background = new T3.Color(0x000000);
    K.hold = { scene: K.holdScene, update: holdTick, camera: () => {}, touchButtons: () => NOBTN, pointerLock: false, noSticks: () => true, exposure: 1, grade: 0 };
    H.interior = K.hold; H.state = 'interior';
    ui.open(H); window.addEventListener('keydown', keyCap, true);
    SK.active = true; SK.seg = seg; SK.phase = 'loading';
    if (SEGS[seg].stub) { SK.phase = 'stub'; return true; }
    const gen = K.gen, preset = SEGS[seg].preset;
    let p = null; try { p = window.HLA.build(H, { preset, q }); } catch (e) { console.error('HSky4 HLA.build', e); }
    const ready = () => window.HLA.phase === 'ready' && window.HLA.world && (!window.HLA._R || !window.HLA._R.renderer || window.HLA._R.renderer === H.renderer);
    if (ready()) start(window.HLA.world);
    else Promise.resolve(p).then(w => { if (K && K.gen === gen && !K.started) start(w || window.HLA.world); }).catch(e => console.error('HSky4 HLA build', e));
    return true;
  };
  const NOBTN = [];

  function start(world) {
    if (!K || K.started || !world) return; K.started = true; K.world = world; const H = K.H, seg = SEGS[K.seg], fl = F();
    try { window.HLA.setTime(seg.preset, 0); } catch (e) {} try { window.HLA.setQuality(K.q); } catch (e) {}
    K.diff0 = Object.assign({}, fl.diff); K.assist0 = fl.assist;
    const cp = seg.cps.indexOf(K.o.cp) >= 0 ? K.o.cp : seg.cps[0], at = seg.at[cp];
    const ok = fl.open(H, { world, at: { x: at.x, y: at.y, z: at.z, h: at.h }, grounded: !!at.grounded, crew: {}, onEvent: onFly, update: flyTick, quality: K.q, engine: 'on', autoReset: false, phase: K.seg, radarR: 900, help: false });   // the lessons' own key tips teach; HFly's full key strip would sit over the objective panel
    if (!ok) { console.error('HSky4: HFly.open failed'); return; }
    K.flyOpen = true; mirror();
    try { const r = fl.debug() && fl.debug().rig; if (r && r.setTag) r.setTag(true); } catch (e) {}  // Dolev's "king of the couch" on the tail boom
    goCp(cp, 'start');
  }

  SK.close = function (co) {
    if (!K) return; const k = K, H = k.H; K = null; SK.active = false; SK.seg = null; SK.phase = 'off';
    try { window.removeEventListener('keydown', keyCap, true); } catch (e) {}
    try { for (const s of k.skirm) s.stop(); } catch (e) {} k.skirm.length = 0;
    try { if (k.qd && k.qd.rig) { const g = k.qd.rig.group; if (g.parent) g.parent.remove(g); k.qd.rig.dispose && k.qd.rig.dispose(); } } catch (e) {}
    for (const p of k.props) { try { if (p.parent) p.parent.remove(p); } catch (e) {} } k.props.length = 0;
    const fl = F(); try { if (fl && fl.active && k.flyOpen) { fl.close(); } } catch (e) { console.error('HSky4 HFly.close', e); }
    try { if (fl && k.diff0) { Object.assign(fl.diff, k.diff0); fl.assist = k.assist0; } } catch (e) {}
    giveBackAll(k); lodFree(k);
    try { if (H.interior === k.hold) { H.interior = k.prevInt; H.state = k.prevInt ? 'interior' : (k.prevState === 'interior' ? 'play' : k.prevState || 'play'); } } catch (e) {}
    ui.close(); try { if (window.HLAKit && HLAKit.sayClear) HLAKit.sayClear(); } catch (e) {}
    hud(h => { h.setObjective('', []); h.help(''); h.prompt(); if (!co || !co.black) h.fade(0, 0.4); });
  };
  SK.stop = function () { try { SK.close(); } catch (e) { console.error('HSky4.stop', e); } freeCache(); };
  SK.setQuality = function (q) { if (['high', 'med', 'low'].indexOf(q) < 0) return false; if (K) K.q = q; try { if (F() && F().active) F().setQuality(q); } catch (e) {} try { if (window.HLA && window.HLA.phase === 'ready') window.HLA.setQuality(q); } catch (e) {} return true; };

  // the holding interior: black while the map builds; the stubs finish here
  function holdTick(dt) {
    if (!K) return; K.time += dt; ui.tick(dt);
    if (SEGS[K.seg].stub) { if (++K.stubN >= 2) finishNow({ stub: true, podHp: 1 }); return; }
    if (K.finishing) finishTick(dt);
  }

  /* ======================================================================= checkpoints, fails, retries, the end */
  function goCp(cp, how) {
    const seg = SEGS[K.seg], fl = F(), i = seg.cps.indexOf(cp); if (i < 0) return;
    K.cp = cp; K.cpI = i; SK.phase = cp; K.flags = {}; K.co = null; K.jobsLive = false; K.objKey = '';
    if (how !== 'retry') K.kills0 = Object.assign({}, K.kills);
    talkClear(); endFilm(); tip(null); fl.timer(null); fl.objective(null);
    if (how !== 'next') {
      const at = seg.at[cp]; fl.reset({ at: { x: at.x, y: at.y, z: at.z, h: at.h }, grounded: !!at.grounded, engine: 'on', hp: 1 });
      try { const S = fl.debug(); if (S) { S.boarding.length = 0; S.boardIds.length = 0; S.dropping.length = 0; S.dropIds.length = 0; } } catch (e) {}
      try { window.HLA.setTime(seg.time[cp], 0); } catch (e) {}
      if (fl.seat) { K.seatBusy = true; fl.seat('pilot', true); K.seatBusy = false; }
      K.standing = {}; if (seg.reset) seg.reset(cp, how);
    }
    emitEv({ type: 'checkpoint', cp, how });
    K.co = seg.run[cp](how);
  }
  function fail(kind) {
    if (!K || K.failed || K.finishing) return; const fl = F(); K.failed = kind; K.pendingFail = null; K.co = null;
    talkClear(); endFilm(); tip(null); try { fl.timer(null); fl.freeze(true); fl.hud(false); } catch (e) {}
    ui.card(tx('sk_fail_' + kind), tx('sk_failSub'), 'fail', 1e9);
    sayNow(kind === 'friendLost' ? 'sunny' : kind === 'timeout' ? 'yoav' : 'sunny', 'sk_failL_' + kind, R);
    emitEv({ type: 'fail', kind, cp: K.cp });
    const k = K, retry = () => { if (K === k && K.failed === kind) doRetry(); };
    if (K.o.onFail) { try { K.o.onFail(kind, retry); } catch (e) { console.error('HSky4 onFail', e); } } else K.autoRetry = 2;
  }
  function doRetry() {
    if (!K) return; K.failed = null; K.autoRetry = 0; K.retries++; ui.card(null); K.kills = Object.assign({}, K.kills0 || K.kills);
    const fl = F(); try { fl.freeze(false); fl.hud(true); } catch (e) {}
    emitEv({ type: 'retry', cp: K.cp, retries: K.retries }); goCp(K.cp, 'retry');
  }
  SK.retry = function () { if (!K || !K.flyOpen) return false; if (K.failed) doRetry(); else { K.retries++; goCp(K.cp, 'retry'); } return true; };
  function result(extra) {
    const fl = F(); let st = null; try { st = fl.stats(); } catch (e) {}
    return Object.assign({ ok: true, seg: K.seg, time: K.time, retries: K.retries, stats: st, podHp: null, kills: Object.assign({}, K.kills), films: K.films.slice(), cp: K.cp }, extra || {});
  }
  function finish(extra) { if (!K || K.finishing) return; K.finishing = { t: 0, res: result(extra) }; tip(null); hud(h => h.fade(1, 1.1)); }
  function finishTick(dt) { const f = K.finishing; f.t += dt; if (f.t >= (T0.fast ? 0.05 : 1.25)) { const k = K, res = f.res; emitEv({ type: 'done', result: res }); SK.close({ black: true }); if (k.o.onDone) { try { k.o.onDone(res); } catch (e) { console.error('HSky4 onDone', e); } } } }
  function finishNow(extra) { if (!K) return; const k = K, res = result(extra); emitEv({ type: 'done', result: res }); SK.close({ black: true }); if (k.o.onDone) { try { k.o.onDone(res); } catch (e) { console.error('HSky4 onDone', e); } } }

  /* ======================================================================= HFly events */
  function onFly(ev) {
    if (!K) return; const t = ev.type, fl = F();
    switch (t) {
      case 'kill': if (ev.air) K.kills.air++; else if (K.kills[ev.faction] !== undefined) K.kills[ev.faction]++; if (ev.tag) K.flags['kill_' + ev.tag] = (K.flags['kill_' + ev.tag] || 0) + 1; break;
      case 'crash': if (!K.failed && !K.finishing) { K.pendingFail = 'crash'; K.crashT = 0; K.co = null; endFilm(); tip(null); } break;
      case 'friendLost': if (!K.failed && !K.finishing) fail('friendLost'); break;
      case 'timeout': if (!K.failed && !K.finishing && ev.tag && ev.tag.indexOf('sk_') === 0) fail('timeout'); break;
      case 'hover': K.flags['hover_' + ev.tag] = true; break;
      case 'pad': K.flags['pad_' + ev.id] = true; break;
      case 'gate': K.flags.gates = Math.max(K.flags.gates || 0, ev.i || 0); K.flags.gateLast = ev; break;
      case 'boarded': K.flags.boarded = true; break;
      case 'dropped': K.flags.dropped = true; break;
      case 'phase': if (ev.tag) K.flags['phase_' + ev.tag] = ev.phase; break;
      case 'lock': if (ev.on) K.flags.lock = (K.flags.lock || 0) + 1; break;
      case 'friend': if (ev.tag) K.flags['friendHp_' + ev.tag] = ev.hp; break;
      case 'seat': seatEv(ev); break;
    }
    if (K && K.o.onEvent) { try { K.o.onEvent(ev); } catch (e) { console.error('HSky4 onEvent', e); } }
    void fl;
  }
  // C / SEAT: pilot -> Hadar's gun -> Dolev's gun -> pilot
  function seatEv(ev) {
    if (!K || K.seatBusy || K.film) return; const fl = F();
    if (ev.seat === 'gunner') { K.flags.seatUsed = true; fl.say(K.gunId, tx(K.gunId === 'dolev' ? 'sk_seatDolev' : 'sk_seatHadar'), { bark: true }); return; }
    // back to 'pilot' from Hadar's gun: Dolev takes the other door, and the player with him
    if (K.gunId === 'hadar' && K.aboard.indexOf('dolev') >= 0) { crewSet(K.aboard, 'dolev'); K.seatBusy = true; fl.seat('gunner', true); K.seatBusy = false; fl.say('dolev', tx('sk_seatDolev'), { bark: true }); hud(h => h.toast(tx('sk_seatToastD'), '#ffd23f')); return; }
    if (K.gunId === 'dolev') { crewSet(K.aboard, 'hadar'); hud(h => h.toast(tx('sk_seatToastP'), '#8dffb0')); }
  }

  /* ======================================================================= the frame (HFly's update hook: the end of each HFly frame) */
  function flyTick(dt) {
    if (!K) return; K.dt = dt; K.time += dt; ui.tick(dt);
    if (K.tipName && ui.$ && ui.$.tipT > 0 && K.tipTouch !== touch()) { K.tipTouch = touch(); ui.tip(TIPS[K.tipName](), ui.$.tipT < 1e8 ? ui.$.tipT : undefined); }   // keys <-> touch labels when the input changes
    if (K.finishing) { finishTick(dt); return; }
    if (K.pendingFail === 'crash') { K.crashT += dt * fastK(); if (K.crashT > 2.5) fail('crash'); }
    if (K.autoRetry > 0) { K.autoRetry -= dt; if (K.autoRetry <= 0) doRetry(); return; }
    if (K.failed) return;
    talkTick(dt);
    try { SEGS[K.seg].tick(dt); } catch (e) { console.error('HSky4 tick', e); }
    standTick(dt);
    lodTick();
    coTick();
  }
  /* ---- a vehicle LOD for the cars this file spawns (med / low): past LOD_D metres - and every wreck - a car is one
     instance of HLAKit.vehicleLOD(kind) (one merged mesh; one InstancedMesh per kind, one draw call for all of that kind) */
  const LOD_D = { high: 0, med: 320, low: 200 };
  const LOD_COL = { jackal: '#6a3a1c', cobra: '#1d3a24', gardener: '#141416', wreck: '#1a1714' };
  function lodTick() {
    const d0 = LOD_D[K.q]; if (!d0) return; const T = K.H.T, cam = K.H.camera.position, kit = window.HLAKit;
    if (!K.lod) K.lod = { im: {}, col: new T.Color(), ok: !!(kit && kit.vehicleLOD) };
    const L = K.lod; for (const k in L.im) L.im[k].n = 0;
    for (const key of ['convoy', 'trucks']) { const list = K.ents[key]; if (!list) continue;
      for (const e of list) { if (!e || !e.rig || !e.grp || !e.grp.parent) continue;
        if (!e._ns) { e._ns = true; e.rig.group.traverse(o => { if (o.isMesh) o.castShadow = false; }); }   // no car shadows on med / low (the shadow pass doubled their calls)
        const kind = (e.rig.group.name || '').replace('lk-veh-', '') || 'sedan', d = hyp(e.x - cam.x, e.y - cam.y, e.z - cam.z);
        const use = L.ok && kind !== 'bike' && (e.alive ? d > d0 : true);   // a wreck is always the merged mesh (dark) on med / low
        if (e._lod !== use) { e._lod = use; e.rig.group.visible = !use; }
        if (!use) continue;
        let P = L.im[kind]; if (!P) { const lg = kit.vehicleLOD(kind), im = new T.InstancedMesh(lg.geometry, lg.material, 12); im.count = 0; im.frustumCulled = false; im.userData.rlSkip = true; im.name = 'sk-lod-' + kind;
          im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(36).fill(1), 3); (e.grp.parent).add(im); P = L.im[kind] = { im, n: 0 }; }
        if (P.n >= 12) { e._lod = false; e.rig.group.visible = true; continue; }
        e.grp.updateMatrix(); P.im.setMatrixAt(P.n, e.grp.matrix); L.col.set(LOD_COL[e.alive ? e.faction : 'wreck'] || '#303030'); P.im.setColorAt(P.n, L.col); P.n++; } }
    for (const k in L.im) { const P = L.im[k]; P.im.count = P.n; P.im.visible = P.n > 0; if (P.n) { P.im.instanceMatrix.needsUpdate = true; P.im.instanceColor.needsUpdate = true; } }
  }
  function lodFree(k) { const L = k.lod; k.lod = null; if (!L) return; for (const n in L.im) { const im = L.im[n].im; try { if (im.parent) im.parent.remove(im); if (im.dispose) im.dispose(); } catch (e) {} } }
  // the people standing in the world: poses (and they face what matters)
  function standTick(dt) {
    for (const id in K.standing) { const s = K.standing[id], r = rigOf(id); if (!r) continue; try { r.setPose(s.pose, K.time + id.length * 0.37, s.k === undefined ? 1 : s.k); } catch (e) { try { r.setPose('idle', K.time, 1); } catch (er) {} }
      if (s.face) { const a = Math.atan2(s.face[0] - s.x, s.face[1] - s.z); r.group.rotation.y = lerp(r.group.rotation.y, r.group.rotation.y + wrap(a - r.group.rotation.y), sat(dt * 4)); } }
  }
  function objective(title, lines, at, r) { const fl = F(); fl.objective({ title: tx(title), lines, at, r: r || 30 }); }
  function card(t, s, secs) { ui.card(tx(t), tx(s), '', secs); }
  function diff(name) { const fl = F(), d = DIFF[name] || DIFF.std; Object.assign(fl.diff, { dmg: d[0], acc: d[1], hp: d[2] }); }
  // first-timer friendly numbers: [damage to us, their accuracy, their hp]
  const DIFF = { lift: [0.35, 0.5, 1], gates: [0.4, 0.5, 1], lesson: [0.5, 0.6, 0.8], dog: [0.6, 0.7, 1], war: [0.65, 0.75, 0.9], hills: [0.6, 0.7, 0.9], std: [0.7, 0.8, 1] };

  /* ================================================================================================================
     'takeoff' — step 7: COBRA TOWER's pad at golden hour -> Sunny's course -> the pick-up -> the Queen (dusk)
     ================================================================================================================ */
  const TWR = { x: 128.5, z: -132.5, h: PI / 2 };                       // NESHER as the tower module parks it (world)
  const OW = { x: 219, y: 212, z: -95 };                                  // the pick-up ring on the overwatch roof (east of its crane)
  // Sunny's course (checked clear of every collider with the rotor's margin): off the tower's north edge, a corner west, along the
  // street, a corner south, the turn east under the sky-bridge, east past the tower towards the overwatch
  const COURSE = [[150, 250, -66, 0], [150, 210, 38, -0.785], [-22, 175, 40, -2.36], [-22, 150, -42, 2.62], [31, 132, -58, PI / 2], [175, 165, -58, PI / 2]];
  const BRIDGE_I = 4;
  const TK = {
    preset: 'golden', cps: ['liftoff', 'gates', 'pickup', 'dogfight'],
    at: { liftoff: { x: TWR.x, z: TWR.z, h: TWR.h, grounded: true }, gates: { x: TWR.x, y: 268, z: TWR.z, h: 0 }, pickup: { x: 272, y: 196, z: -128, h: -0.4 }, dogfight: { x: OW.x, z: OW.z, h: -2.4, grounded: true } },
    time: { liftoff: 'golden', gates: 'golden', pickup: 'dusk', dogfight: 'dusk' },
    run: {},
    reset(cp) {
      const base = ['ido', 'hadar', 'gefen', 'dolev'];
      if (cp === 'dogfight') { crewSet(IDS.slice(), 'hadar'); }
      else { crewSet(base, 'hadar'); owPair(); }
      if (K.qd) qdFree();
    },
    tick(dt) { if (K.qd) qdTick(dt); if (K.cp === 'dogfight') dogTick(dt); if (K.cp === 'pickup' || K.cp === 'gates' || K.cp === 'liftoff') owTick(dt); },
  };
  SEGS.takeoff = TK;
  // Yoav and Nehorai on the overwatch roof (north-east corner, clear of the rotor), facing the Cobra nests north of them
  function owPair() { stand('yoav', 226, OW.y, -84, PI); stand('nehorai', 223.5, OW.y, -82.5, PI); K.standing.yoav.pose = 'rifleCrouch'; K.standing.nehorai.pose = 'rifle'; K.standing.yoav.face = [200, -215]; K.standing.nehorai.face = [120, -215]; }
  function owTick() {
    const y = K.standing.yoav, n = K.standing.nehorai; if (!y || !n) return; const s = F().state(); if (!s) return; const d = hyp(s.x - OW.x, s.z - OW.z);
    const nestsUp = F().count('lesson') > 0;
    if (!nestsUp && K.cp === 'pickup') { y.pose = d < 90 ? 'cheer' : 'point'; n.pose = d < 90 ? 'cheer' : 'earpiece'; y.face = n.face = [s.x, s.z]; }
  }

  TK.run.liftoff = function* (how) {
    const fl = F(); diff('lift'); music('la_air', 1);
    // Cobras burst out of the stair core onto the roof deck (right side of NESHER, where Hadar's gun is)
    K.ents.roof = [fl.ground({ kind: 'squad', at: { x: 150, z: -104 }, n: K.q === 'low' ? 2 : 3, faction: 'cobra', tag: 'roof' }), fl.ground({ kind: 'squad', at: { x: 158, z: -129 }, n: K.q === 'low' ? 2 : 3, faction: 'cobra', tag: 'roof' })];
    if (how !== 'retry') card('sk_tkCard', 'sk_tkCardSub', 4);
    yield* film('lift', 10, filmLift, [['sunny', 'sk_l1', R], ['ido', 'sk_l2'], ['sunny', 'sk_l3', R]]);
    objective('sk_o_lift', [{ t: tx('sk_o_liftL') }], [TWR.x, 272, TWR.z], 12);
    fl.hoverTask({ x: TWR.x, y: 274, z: TWR.z, r: 12, hold: 1.2, tag: 'climb' });
    tip('climb'); talk([['sunny', 'sk_l4', R], ['hadar', 'sk_l5']]);
    yield* until(() => K.flags.hover_climb);
    tip(null); fl.objective(null);
    goCp('gates', 'next');
  };
  function filmLift(k, cam) {
    const P = heliP();
    // a: NESHER on the pad, the city behind it; b: on the deck behind the Cobras coming out of the stairs; c: Ido in the cockpit
    if (k < 0.42) camLerp(cam, k / 0.42, { p: [P[0] - 40, P[1] + 15, P[2] - 44], l: [P[0], P[1] + 2.5, P[2]], f: 42 }, { p: [P[0] - 26, P[1] + 7, P[2] - 32], l: [P[0] + 2, P[1] + 2.5, P[2]], f: 40 });
    else if (k < 0.72) { const e = (k - 0.42) / 0.3; camLerp(cam, e, { p: [156, P[1] + 1.7, -95], l: [P[0], P[1] + 2.5, P[2]], f: 50 }, { p: [160, P[1] + 2.4, -99], l: [P[0] + 4, P[1] + 1.5, P[2] + 6], f: 46 }); }
    else { const e = (k - 0.72) / 0.28, h = P[3], fx = Math.sin(h), fz = Math.cos(h), lx = Math.cos(h), lz = -Math.sin(h);
      camLerp(cam, e, { p: [P[0] + fx * 13 + lx * 7, P[1] + 3.2, P[2] + fz * 13 + lz * 7], l: [P[0] + fx * 2.2, P[1] + 2, P[2] + fz * 2.2], f: 32 }, { p: [P[0] + fx * 12 + lx * 9.5, P[1] + 3.6, P[2] + fz * 12 + lz * 9.5], l: [P[0] + fx * 2.2, P[1] + 2.1, P[2] + fz * 2.2], f: 28 }); }
  }

  TK.run.gates = function* (how) {
    const fl = F(); diff('gates'); music('la_air', 1);
    for (const e of K.ents.roof || []) { try { if (e.alive) e.remove(); } catch (er) {} } K.ents.roof = [];
    if (how === 'next') { try { window.HLA.setTime('dusk', 200); } catch (e) {} } else { try { window.HLA.setTime('golden', 0); window.HLA.setTime('dusk', 200); } catch (e) {} }
    COURSE.forEach((g, i) => fl.gate({ x: g[0], y: g[1], z: g[2], h: g[3], r: i === 1 ? 11 : 13, set: 'dt', tag: 'g' + i }));
    const n = COURSE.length, obj = () => objective('sk_o_gates', [{ t: tx('sk_o_gatesL', { a: Math.min(n, K.flags.gates || 0), b: n }) }], COURSE[Math.min(n - 1, K.flags.gates || 0)].slice(0, 3), 13);
    obj(); tip('fly'); talk([['sunny', 'sk_g1', R]]);
    let seen = 0;
    while ((K.flags.gates || 0) < n) {
      const g = K.flags.gates || 0;
      if (g !== seen) { seen = g; obj();
        if (g === 1) { tip('turn', 10); talk([['sunny', 'sk_g9', R], ['hadar', 'sk_g10']]); }
        else if (g === 2) { tip('sink', 12); talk([['sunny', 'sk_g3a', R], ['ido', 'sk_g6'], ['dolev', 'sk_g7'], ['ido', 'sk_g8']]); }
        else if (g === 3) { tip(null); talk([['gefen', 'sk_g11'], ['hadar', 'sk_g12'], ['sunny', 'sk_g13', R]]); }
        else if (g === BRIDGE_I) { tip('sink', 10); talk([['sunny', 'sk_g3', R], ['gefen', 'sk_g4'], ['dolev', 'sk_g5']], { clear: true }); }
        else if (g === BRIDGE_I + 1) { tip(null); talk([['ido', 'sk_g2'], ['sunny', 'sk_g16', R], ['dolev', 'sk_g14'], ['ido', 'sk_g15']], { clear: true }); }
      }
      yield;
    }
    tip(null); goCp('pickup', 'next');
  };

  TK.run.pickup = function* (how) {
    const fl = F(); diff('lesson'); music('la_air', 2);
    // two Cobra nests on the roofs north of the overwatch: they pin Yoav and Nehorai (the guns lesson)
    const a = roofNear(118, -212, 70, 150, 236, null) || [118, null, -212], b = roofNear(232, -215, 70, 150, 236, [a]) || [232, null, -215];
    K.ents.lesson = [a, b].map(p => fl.ground({ kind: 'nest', at: { x: p[0], z: p[2] }, faction: 'cobra', tag: 'lesson', hp: 150 }));
    fl.timer(240 / (T0.fast ? 4 : 1), 'sk_pickup'); K.pickT = 0;
    const nestObj = () => objective('sk_o_nests', [{ t: tx('sk_o_nestsL', { n: fl.count('lesson') }) }, { t: tx('sk_o_pickL') }], [(a[0] + b[0]) / 2, 200, (a[2] + b[2]) / 2], 60);
    nestObj(); tip('guns');
    talk([['yoav', 'sk_p1', R], ['sunny', 'sk_p2', R], ['nehorai', 'sk_p3', R]]);
    let left = fl.count('lesson');
    while (fl.count('lesson') > 0) { const n = fl.count('lesson'); if (n !== left) { left = n; nestObj(); talk([['hadar', 'sk_p4']]); } yield; }
    tip(null);
    talk([['nehorai', 'sk_p5', R], ['sunny', 'sk_p6', R]]);
    fl.pad({ id: 'ow', x: OW.x - 4, y: OW.y, z: OW.z, r: 12, need: 'land', hold: 0.8, tag: 'pickup' });   // the roof is x 199..231, z -109..-81: a 12 m ring fits
    objective('sk_o_pick', [{ t: tx('sk_o_nestsD'), done: true }, { t: tx('sk_o_pickL') }], [OW.x, OW.y, OW.z], 12);
    tip('land', 14);
    let landSaid = false;
    while (!K.flags.pad_ow) { const s = fl.state(); if (!landSaid && s && hyp(s.x - OW.x, s.z - OW.z) < 70) { landSaid = true; tip('land', 12); talk([['yoav', 'sk_p7', R]]); } yield; }
    // aboard: they run to the doors
    fl.timer(null); tip(null); fl.freeze(true);
    objective('sk_o_pick', [{ t: tx('sk_o_board') }], null);
    talk([['ido', 'sk_p8'], ['yoav', 'sk_p9'], ['nehorai', 'sk_p10']]);
    delete K.standing.yoav; delete K.standing.nehorai;
    fl.board([{ id: 'yoav', rig: rigOf('yoav') }, { id: 'nehorai', rig: rigOf('nehorai') }]);
    yield* until(() => K.flags.boarded);
    K.aboard = IDS.slice(); fl.freeze(false);
    yield* quiet(12);
    talk([['dolev', 'sk_p11'], ['yoav', 'sk_p12'], ['dolev', 'sk_p13']]);
    yield* wait(1.5);
    goCp('dogfight', 'next');
  };

  /* ---- the dogfight: the Queen's second helicopter */
  TK.run.dogfight = function* (how) {
    const fl = F(); diff('dog'); music('la_air', 3);
    if (how !== 'next') { yield* wait(0.2); }
    K.flags.wingSpawned = false;
    // she rises out of a street south-west of the towers and swings round at them
    const q = fl.air({ kind: 'cobra2', at: { x: -115, y: 70, z: -255, h: PI / 2 }, ai: 'flee', hostile: false, hp: 1500, tag: 'queen', faction: 'cobra', speed: 34,
      path: [[-112, 150, -250], [-80, 225, -225], [-10, 252, -185], [80, 250, -150]] });
    K.queen = q; K.qTaken = false;
    if (how !== 'retry') card('sk_dfCard', 'sk_dfCardSub', 4);
    yield* film('queen', 9, filmQueen, [['queen', 'sk_q1', R], ['ido', 'sk_q2'], ['queen', 'sk_q3', R], ['gefen', 'sk_q4'], ['dolev', 'sk_q5']]);
    if (!q.alive) { /* a skip after a bot kill: nothing */ }
    q.path = null; q.ai = 'boss'; q.hostile = true;
    if (q.y < 200) q.y = 200;
    const objQ = () => { const ls = [{ t: tx('sk_o_queenL') + ' · ' + Math.max(0, Math.round((q.alive ? q.hp / q.maxHp : 0) * 100)) + '%' }]; if (K.flags.wingSpawned) ls.push({ t: tx('sk_o_wingL', { n: fl.count('wing') }), done: fl.count('wing') === 0 }); objective('sk_o_queen', ls, null); };
    objQ(); tip('flare', 10); talk([['sunny', 'sk_q6', R], ['hadar', 'sk_q7']]);
    let lastPh = 1, objT = 0;
    while (!K.qTaken) {
      objT -= K.dt; if (objT <= 0) { objT = 0.5; objQ(); }
      const ph = K.flags.phase_queen || 1;
      if (ph !== lastPh) { lastPh = ph;
        if (ph === 2 && !K.flags.wingSpawned) { K.flags.wingSpawned = true; for (const s of [-1, 1]) fl.air({ kind: 'cobra2', at: { x: -320, y: 230, z: -160 + s * 90, h: PI / 2 }, ai: 'hunt', hp: 320, tag: 'wing', faction: 'cobra' }); talk([['queen', 'sk_q8', R], ['hadar', 'sk_q9'], ['ido', 'sk_q10']], { clear: true }); }
        else if (ph === 3) talk([['queen', 'sk_q11', R], ['ido', 'sk_q12'], ['gefen', 'sk_q13']], { clear: true }); }
      // banter when it goes quiet
      if (!talking() && K.time - K.lastLineT > 16) { const pool = DOG_BANTER; const l = pool[(K.flags.bant = ((K.flags.bant || 0) + 1)) % pool.length]; talk([l]); }
      yield;
    }
    // she is going down: the film follows her into the wash (or the stadium)
    tip(null); fl.objective(null);
    for (const e of [].concat(K.ents.wing || [])) void e;
    yield* film('down', K.qd ? K.qd.dur + 3 : 8, filmDown, [['queen', 'sk_d1', R], ['hadar', 'sk_d2'], ['wait', 1.5], ['queen', 'sk_d3', R], ['ido', 'sk_d4']]);
    // no film (seen): she still lands, off screen
    if (K.qd && K.qd.st !== 'down') { K.qd.t = K.qd.dur; qdTick(0.016); }
    // the escorts that are left peel off
    try { const S = fl.debug(); for (const e of S.air.slice()) if (e.alive && e.tag === 'wing') { e.hostile = false; e.ai = 'flee'; e.path = [[e.x - 900, 300, e.z - 900]]; } } catch (e) {}
    talk([['sunny', 'sk_d5', R], ['gefen', 'sk_d6'], ['sunny', 'sk_d7', R]]);
    yield* quiet(14);
    finish({ queenDown: true });
  };
  const DOG_BANTER = [['dolev', 'sk_b1'], ['hadar', 'sk_b2'], ['gefen', 'sk_b3'], ['queen', 'sk_b4', R], ['yoav', 'sk_b5'], ['ido', 'sk_b6'], ['nehorai', 'sk_b7'], ['queen', 'sk_b8', R]];
  function dogTick() {
    const q = K.queen; if (!q || K.qTaken || K.failed) return;
    if (q.ai === 'boss' && (q.hp <= q.maxHp * 0.12 || !q.alive || q.dying)) queenTakeover();
  }
  function filmQueen(k, cam) {
    // a: from beside NESHER on the overwatch, a long lens on the tower top she rises behind, then on her; b: alongside her cockpit
    const q = K.queen, P = heliP(), Q = q ? [q.x, q.y, q.z] : [-60, 200, -220], tower = [-22, 236, -222];
    if (k < 0.62) { const e = k / 0.62, f = sstep(0.08, 0.45, e), cp = [P[0] - 12, P[1] + 9, P[2] - 7];
      camSet(cam, cp, [lerp(tower[0], Q[0], f), lerp(tower[1], Q[1] + 2, f), lerp(tower[2], Q[2], f)], lerp(24, 30, f)); }
    else { const e = (k - 0.62) / 0.38, h = q ? q.h : 0; camSet(cam, [Q[0] + Math.sin(h + 1.9) * (24 - 5 * e), Q[1] + 2.5 + 2 * e, Q[2] + Math.cos(h + 1.9) * (24 - 5 * e)], [Q[0], Q[1] + 2, Q[2]], 44); }
  }

  /* ---- the Queen's fall: a scripted wreck that autorotates into THE WASH (or the stadium) and settles: she lives */
  function queenTakeover() {
    const q = K.queen, fl = F(), H = K.H; K.qTaken = true;
    const x = q.x, y = q.y, z = q.z, h = q.h || 0; q.hostile = false; try { q.remove(); } catch (e) {}
    let rig = null; try { rig = fl.heli('cobra2', { H, rpm: 1 }); } catch (e) { rig = null; }
    if (rig) { rig.group.position.set(x, y, z); rig.group.rotation.set(0, h, 0, 'YXZ'); K.world.scene.add(rig.group); try { rig.setDamage && rig.setDamage(0.85); } catch (e) {} }
    const w = washPoint(x, z), st = window.HLA.LM.stadium, ds = hyp(st.x - x, st.z - z);
    const toW = w.d <= ds, tx_ = toW ? w.x : st.x, tz = toW ? w.z : st.z, gy = K.world.ground(tx_, tz), d = hyp(tx_ - x, tz - z);
    K.qd = { rig, x0: x, y0: y, z0: z, h0: h, x, y, z, h, tx: tx_, tz, gy, d, dur: clamp(d / 48, 6, 13), t: 0, st: 'fall', smokeT: 0, rpm: 1, settle: 0, where: toW ? 'wash' : 'stadium' };
    K.queenDown = true; sfx('heliAlarm', { x, y, z, kind: 'fire' });
    emitEv({ type: 'queenDown', x: tx_, z: tz, where: K.qd.where });
  }
  function qdTick(dt) {
    const Q = K.qd; if (!Q) return; Q.t += dt * (K.film ? fastK() : fastK()); const fl = F(), fx = fl.debug() && fl.debug().fx;
    if (Q.st === 'fall') {
      const k = sat(Q.t / Q.dur), e = easeO(k);
      Q.x = lerp(Q.x0, Q.tx, e); Q.z = lerp(Q.z0, Q.tz, e);
      // autorotation: a steady sink, a flare (the nose up, the sink checked) over the last 15 %
      const yk = k < 0.85 ? (k / 0.85) * 0.9 : 0.9 + 0.1 * sstep(0.85, 1, k);
      Q.y = lerp(Q.y0, Q.gy + 0.4, yk);
      Q.h += dt * fastK() * (1.6 - 1.2 * k); Q.rpm = 0.85;
      const pit = k < 0.85 ? 0.18 : -0.32 * sstep(0.85, 1, k), rol = Math.sin(Q.t * 2.3) * 0.12 * (1 - k);
      if (Q.rig) { Q.rig.group.position.set(Q.x, Q.y, Q.z); Q.rig.group.rotation.set(pit, Q.h, rol, 'YXZ'); }
      Q.smokeT -= dt; if (fx && Q.smokeT <= 0) { Q.smokeT = K.q === 'low' ? 0.12 : 0.06; fx.burst('smoke', Q.x, Q.y + 2.5, Q.z, { n: 1, size: 4, life: 3, speed: 2, color: '#2a2a2a', dir: [0, 1, 0] }); if (Math.random() < 0.3) fx.burst('fire', Q.x, Q.y + 2.2, Q.z, { n: 1, size: 1.6, life: 0.5, speed: 1, dir: [0, 1, 0] }); }
      if (k >= 1) { Q.st = 'down'; Q.t = 0; sfx('heliHit', { x: Q.x, y: Q.y, z: Q.z, intensity: 1 }); sfx('explSmall', { x: Q.x, y: Q.y, z: Q.z });
        if (fx) { fx.burst('dust', Q.x, Q.gy + 0.5, Q.z, { n: 24, speed: 12, size: 5, life: 2.2, color: '#a89a80' }); fx.burst('spark', Q.x, Q.gy + 1, Q.z, { n: 20, speed: 10, life: 0.6, size: 0.4 }); } }
    } else {
      Q.settle = Math.min(1, Q.settle + dt); Q.rpm = Math.max(0, Q.rpm - dt * 0.3);
      if (Q.rig) { Q.rig.group.position.set(Q.x, Q.gy + 0.4 - 0.25 * Math.sin(Math.min(1, Q.settle * 3) * PI) * (1 - Q.settle), Q.z); Q.rig.group.rotation.set(0.06 * (1 - Q.settle), Q.h, 0.08, 'YXZ'); }
      Q.smokeT -= dt; if (fx && Q.smokeT <= 0) { Q.smokeT = K.q === 'low' ? 0.3 : 0.15; fx.burst('smoke', Q.x, Q.gy + 2.5, Q.z, { n: 1, size: 5, life: 4, speed: 2.5, color: '#303030', dir: [0, 1, 0] }); }
    }
    if (Q.rig) { try { Q.rig.update(dt, { rpm: Q.rpm, night: 0.4 }); } catch (e) {} }
  }
  function qdFree() { const Q = K.qd; K.qd = null; if (Q && Q.rig) { try { if (Q.rig.group.parent) Q.rig.group.parent.remove(Q.rig.group); Q.rig.dispose && Q.rig.dispose(); } catch (e) {} } }
  function filmDown(k, cam) {
    const Q = K.qd; if (!Q) return; const T1 = Q.dur / (Q.dur + 3);
    if (k < T1 * 0.75) { const a = Math.atan2(Q.tx - Q.x0, Q.tz - Q.z0); camSet(cam, [Q.x - Math.sin(a) * 19 + Math.cos(a) * 21, Q.y + 6, Q.z - Math.cos(a) * 19 - Math.sin(a) * 21], [Q.x, Q.y + 0.5, Q.z], 46); }
    else { const a = Math.atan2(Q.tx - Q.x0, Q.tz - Q.z0) + 1.2; camSet(cam, [Q.tx + Math.sin(a) * 44, Q.gy + 16, Q.tz + Math.cos(a) * 44], [Q.x, Q.y + 1.2, Q.z], lerp(40, 30, sat((k - T1 * 0.75) / (1 - T1 * 0.75)))); }
  }

  /* ================================================================================================================
     'airwar' — step 8: night; the gangs at war in the streets; three jobs in any order; then the hills and the drop
     ================================================================================================================ */
  const GAR = window.HLA ? window.HLA.LM.garage : { x: 1650, z: 700 }, YARD = { x: 790, z: 420 }, LZ = { x: -640, y: 190, z: -2300 };
  const AW = {
    preset: 'night', cps: ['war', 'jobs', 'canyon'],
    at: { war: { x: 300, y: 230, z: -60, h: PI / 2 + 0.25 }, jobs: { x: 1150, y: 190, z: 160, h: PI * 0.75 }, canyon: { x: 820, y: 230, z: -420, h: -2.42 } },
    time: { war: 'night', jobs: 'night', canyon: 'night' },
    run: {},
    reset(cp, how) {
      crewSet(IDS.slice(), 'hadar');
      if (cp === 'war' || cp === 'jobs') K.jobs = K.jobsSaved ? JSON.parse(JSON.stringify(K.jobsSaved)) : null;
    },
    tick(dt) { if (K.cp === 'war' || K.cp === 'jobs') jobsTick(dt); },
  };
  SEGS.airwar = AW;
  function newJobs() { return { convoy: { st: 'wait' }, nests: { st: 'live' }, trucks: { st: 'live' } }; }
  function startSkirmishes() {
    for (const s of K.skirm) { try { s.stop(); } catch (e) {} } K.skirm.length = 0;
    const spots = [[1210, 760], [1460, 560], [960, 300], [700, 120], [1350, 330]].slice(0, K.q === 'low' ? 2 : K.q === 'med' ? 3 : 4);
    for (const s of spots) { const p = roadNear(s[0], s[1]); try { const sk = window.HLA.skirmish(p[0], p[1], { a: 'jackal', b: 'cobra', n: K.q === 'low' ? 5 : 8, r: 28 }); if (sk) K.skirm.push(sk); } catch (e) { console.error('HSky4 skirmish', e); } }
  }
  AW.run.war = function* (how) {
    const fl = F(); diff('war'); music('la_war', 2);
    if (!K.jobs) K.jobs = newJobs();
    startSkirmishes();
    if (how !== 'retry') card('sk_awCard', 'sk_awCardSub', 4);
    yield* film('war', 12, filmWar, [['sunny', 'sk_w1', R], ['gefen', 'sk_w2'], ['sunny', 'sk_w3', R], ['yoav', 'sk_w4'], ['hadar', 'sk_w5']]);
    yield* jobsRun(how);
  };
  AW.run.jobs = function* (how) { const fl = F(); diff('war'); music('la_war', 2); if (!K.jobs) K.jobs = newJobs(); startSkirmishes(); void fl; yield* jobsRun(how); };
  function* jobsRun(how) {
    const fl = F(), J = K.jobs; K.warT = 0;
    spawnJobs();
    jobsObj();
    if (!(K.cp === 'jobs' && how === 'retry')) { talk([['sunny', 'sk_w6', R]]); tip('guns', 7); }
    yield* quiet(16);
    if (!K.flags.seatUsed) { tip('seat', 14); talk([['sunny', 'sk_w7', R], ['hadar', 'sk_w8'], ['dolev', 'sk_w9']]); }
    while (!(J.convoy.st === 'done' && J.nests.st === 'done' && J.trucks.st === 'done')) yield;
    tip(null);
    talk([['sunny', 'sk_w30', R], ['yoav', 'sk_w31'], ['gefen', 'sk_w32'], ['yoav', 'sk_w33']], { clear: true });
    yield* quiet(14);
    goCp('canyon', 'next');
  }
  // the units of the jobs still open (a retry keeps what was done)
  function spawnJobs() {
    const fl = F(), J = K.jobs;
    // THE 99: two launcher trucks and two escorts going back and forth on the freeway deck
    if (J.trucks.st !== 'done') {
      const nodes = freewayNodes(900, 1360); const fw = nodes.length >= 2 ? nodes : [[926, 9, 592], [1113, 9, 557], [1309, 9, 513]];
      const there = fw.concat(fw.slice(1, -1).reverse());
      const mk = (kind, off, tag) => { const p = there.slice(off).concat(there.slice(0, off)); return fl.ground({ kind, path: p, loop: true, faction: 'jackal', tag, speed: kind === 'launcher' ? 7 : 9, hp: kind === 'launcher' ? 380 : 150 }); };
      K.ents.trucks = [mk('launcher', 0, 'trucks'), mk('car', 1, 'trucks'), mk('launcher', Math.max(1, (there.length / 2) | 0), 'trucks')];
      if (K.q !== 'low') K.ents.trucks.push(mk('car', Math.max(2, ((there.length / 2) | 0) + 1), 'trucks'));
    }
    // the Cobra nests round the garage: 270-400 m out (beyond the 260 m the gunners would shoot the garage from)
    if (J.nests.st === 'live') {
      const picked = []; for (const a of [0.3, 1.9, 3.4, 4.9]) { const px = GAR.x + Math.sin(a) * 330, pz = GAR.z + Math.cos(a) * 330; const r = roofNear(px, pz, 90, 5, 45, picked, 70); if (r && hyp(r[0] - GAR.x, r[2] - GAR.z) > 268) picked.push(r); }
      K.ents.nests = picked.map(p => fl.ground({ kind: 'nest', at: { x: p[0], z: p[2] }, faction: 'cobra', tag: 'nests' }));
      const sq = roofNear(GAR.x - 300, GAR.z - 120, 90, 5, 45, picked, 40); if (sq && hyp(sq[0] - GAR.x, sq[2] - GAR.z) > 268) K.ents.nests.push(fl.ground({ kind: 'squad', at: { x: sq[0], z: sq[2] }, n: K.q === 'low' ? 3 : 4, faction: 'cobra', tag: 'nests' }));
      J.nests.n0 = K.ents.nests.length;
    } else if (J.nests.st === 'land' || J.nests.st === 'loading') { J.nests.st = 'land'; garagePad(); }
    // the garage (a friend the convoy shoots once it is within 260 m) and the convoy itself once it has rolled
    K.jobsLive = true;
    if (J.convoy.st !== 'done') { K.ents.garage = fl.friend({ kind: 'point', at: [GAR.x, K.world.ground(GAR.x, GAR.z), GAR.z], hp: 2600, r: 14, cy: 3, tag: 'garage' }); K.flags.friendHp_garage = 1; if (J.convoy.st === 'rolling') { J.convoy.st = 'wait'; convoyRoll(); } }
  }
  function freewayNodes(x0, x1) {
    const rd = K.world.roads; if (!rd || !rd.nodes) return []; const out = [];
    for (const n of rd.nodes) if (n.x >= x0 && n.x <= x1 && n.y > 5 && n.z > 350 && n.z < 700) out.push([n.x, n.y, n.z]);
    out.sort((a, b) => a[0] - b[0]); const ded = []; for (const p of out) if (!ded.length || hyp(p[0] - ded[ded.length - 1][0], p[2] - ded[ded.length - 1][2]) > 40) ded.push(p); return ded;
  }
  function convoyRoll() {
    const fl = F(), J = K.jobs; if (J.convoy.st !== 'wait') return; J.convoy.st = 'rolling';
    let path = null; try { path = K.world.roads.route(YARD.x + 66, YARD.z + 20, GAR.x, GAR.z); } catch (e) { path = null; }
    if (!path || path.length < 2) path = [[856, 0, 440], [981, 0, 440], [981, 0, 740], [1681, 0, 740], [GAR.x, 0, GAR.z]];
    const a = path[0], b = path[1], l = hyp(b[0] - a[0], b[2] - a[2]) || 1, dx = (b[0] - a[0]) / l, dz = (b[2] - a[2]) / l;
    const kinds = ['technical', 'car', 'technical', 'car', 'bike', 'bike'].slice(0, K.q === 'low' ? 4 : K.q === 'med' ? 5 : 6);
    K.ents.convoy = kinds.map((kind, i) => { const back = i * 15, st = [a[0] - dx * back, a[1], a[2] - dz * back]; return fl.ground({ kind, path: [st].concat(path), faction: 'jackal', tag: 'convoy', speed: 10.5 }); });
    J.convoy.n0 = K.ents.convoy.length;
    talk([['sunny', 'sk_w10', R], ['gefen', 'sk_w11'], ['dolev', 'sk_w12']], { clear: true });
    emitEv({ type: 'job', job: 'convoy', state: 'rolling' });
  }
  function garagePad() { const fl = F(); const gy = K.world.ground(GAR.x, GAR.z); K.ents.gpad = fl.pad({ id: 'garage', x: GAR.x, y: gy, z: GAR.z, r: 13, need: 'land', hold: 0.6, tag: 'garage' }); }
  function jobDone(job) {
    const J = K.jobs; J[job].st = 'done'; K.jobOrder.push(job); emitEv({ type: 'job', job, state: 'done' });
    K.jobsSaved = JSON.parse(JSON.stringify(J)); if (K.cp === 'war') { K.cp = 'jobs'; SK.phase = 'jobs'; K.kills0 = Object.assign({}, K.kills); emitEv({ type: 'checkpoint', cp: 'jobs', how: 'next' }); }
    else K.kills0 = Object.assign({}, K.kills);
    // the convoy rolls when another job is done first
    if (J.convoy.st === 'wait') convoyRoll();
    const n = ['convoy', 'nests', 'trucks'].filter(k => J[k].st === 'done').length;
    if (n < 3) talk([['sunny', 'sk_wd_' + job, R], [['hadar', 'dolev', 'gefen', 'nehorai'][K.jobOrder.length % 4], 'sk_wdc_' + job]]);
  }
  function jobsObj() {
    const fl = F(), J = K.jobs, s = fl.state(); if (!J || !s) return;
    const ls = [];
    const gp = Math.round(sat(K.flags.friendHp_garage === undefined ? 1 : K.flags.friendHp_garage) * 100);
    if (J.convoy.st === 'done') ls.push({ t: tx('sk_o_conv'), done: true }); else ls.push({ t: tx('sk_o_conv') + ' ' + (J.convoy.st === 'wait' ? tx('sk_o_convWait') : tx('sk_o_convN', { n: fl.count('convoy') })) + ' · ' + tx('sk_o_garage', { p: gp }) });
    if (J.nests.st === 'done') ls.push({ t: tx('sk_o_nests2D'), done: true });
    else if (J.nests.st === 'live') ls.push({ t: tx('sk_o_nests2', { n: fl.count('nests') }) });
    else if (J.nests.st === 'land') ls.push({ t: tx('sk_o_land') });
    else ls.push({ t: tx('sk_o_load', { p: Math.round(sat(J.nests.load || 0) * 100) }) });
    ls.push(J.trucks.st === 'done' ? { t: tx('sk_o_trucksD'), done: true } : { t: tx('sk_o_trucks', { n: fl.count('trucks') }) });
    // the marker (and the bot's way): the nearest open job
    const cand = []; if (J.convoy.st === 'wait') cand.push([YARD.x, 60, YARD.z]); else if (J.convoy.st === 'rolling') { const c = (K.ents.convoy || []).find(e => e.alive); if (c) cand.push([c.x, c.y + 20, c.z]); }
    if (J.nests.st === 'live') { const n = (K.ents.nests || []).find(e => e.alive); if (n) cand.push([n.x, n.y + 20, n.z]); } else if (J.nests.st === 'land' || J.nests.st === 'loading') cand.push([GAR.x, 20, GAR.z]);
    if (J.trucks.st !== 'done') { const t = (K.ents.trucks || []).find(e => e.alive); if (t) cand.push([t.x, t.y + 20, t.z]); }
    let at = null, bd = 1e9; for (const c of cand) { const d = hyp(c[0] - s.x, c[2] - s.z); if (d < bd) { bd = d; at = c; } }
    const key = JSON.stringify(ls) + (at ? at.map(Math.round).join(',') : '');
    if (key !== K.objKey) { K.objKey = key; objective('sk_o_war', ls, at, 60); }
  }
  function jobsTick(dt) {
    const fl = F(), J = K.jobs; if (!J || !K.jobsLive || K.failed || K.film) return; const s = fl.state(); if (!s) return;
    K.warT = (K.warT || 0) + dt; K.objT = (K.objT || 0) - dt; if (K.objT <= 0) { K.objT = 0.4; jobsObj(); }
    // the convoy
    if (J.convoy.st === 'wait' && (hyp(s.x - YARD.x, s.z - YARD.z) < 560 || K.warT * fastK() > 150)) convoyRoll();
    if (J.convoy.st === 'rolling' && fl.count('convoy') === 0) { jobDone('convoy'); try { if (K.ents.garage && K.ents.garage.alive) K.ents.garage.remove(); } catch (e) {} }
    if (J.convoy.st === 'rolling') { const gp = K.flags.friendHp_garage === undefined ? 1 : K.flags.friendHp_garage; if (gp < 0.55 && !K.flags.g50) { K.flags.g50 = true; talk([['sunny', 'sk_w13', R]]); } if (gp < 0.28 && !K.flags.g25) { K.flags.g25 = true; talk([['sunny', 'sk_w14', R]]); }
      const lead = (K.ents.convoy || []).find(e => e.alive); if (lead && !K.flags.gNear && hyp(lead.x - GAR.x, lead.z - GAR.z) < 280) { K.flags.gNear = true; talk([['sunny', 'sk_w15', R]]); } }
    // the nests, then the landing and the loading
    if (J.nests.st === 'live') { if (!K.flags.nestSaid && hyp(s.x - GAR.x, s.z - GAR.z) < 700) { K.flags.nestSaid = true; talk([['yoav', 'sk_w16'], ['hadar', 'sk_w17']]); }
      if (fl.count('nests') === 0) { J.nests.st = 'land'; garagePad(); talk([['sunny', 'sk_w18', R]], { clear: true }); tip('land', 10); } }
    else if (J.nests.st === 'land' && K.flags.pad_garage) { J.nests.st = 'loading'; J.nests.load = 0; fl.freeze(true); tip(null); talk([['sunny', 'sk_w19', R], ['hadar', 'sk_w20'], ['sunny', 'sk_w21', R]]); }
    else if (J.nests.st === 'loading') { J.nests.load += dt * fastK() / 6; ui.tip([['', tx('sk_t_loading')]], 1e9, J.nests.load); if (J.nests.load >= 1) { fl.freeze(false); ui.tip(null); jobDone('nests'); } }
    // the trucks
    if (J.trucks.st === 'live') { if (!K.flags.truckSaid && fl.count('trucks') > 0) { const t = (K.ents.trucks || []).find(e => e.alive); if (t && hyp(s.x - t.x, s.z - t.z) < 1000) { K.flags.truckSaid = true; tip('flare', 10); talk([['sunny', 'sk_w22', R]]); } }
      if (K.flags.lock && !K.flags.lockSaid) { K.flags.lockSaid = true; tip('flare', 8); talk([['ido', 'sk_w23'], ['sunny', 'sk_w24', R]], { clear: true }); }
      if (fl.count('trucks') === 0) jobDone('trucks'); }
    // banter when it goes quiet
    if (!talking() && K.time - K.lastLineT > 22) { const l = WAR_BANTER[(K.flags.bant = ((K.flags.bant || 0) + 1)) % WAR_BANTER.length]; talk([l]); }
  }
  const WAR_BANTER = [['dolev', 'sk_wb1'], ['nehorai', 'sk_wb2'], ['gefen', 'sk_wb3'], ['hadar', 'sk_wb4'], ['yoav', 'sk_wb5'], ['ido', 'sk_wb6'], ['sunny', 'sk_wb7', R], ['dolev', 'sk_wb8']];
  function filmWar(k, cam) {
    const P = heliP();
    if (k < 0.5) { const e = k / 0.5, a = -0.9 + 0.5 * e; camSet(cam, [1150 + Math.sin(a) * 560, 280 - 40 * e, 470 + Math.cos(a) * 560], [1150, 10, 470], lerp(44, 36, e)); }
    else if (k < 0.75) { const e = (k - 0.5) / 0.25, p = roadNear(1210, 760), g = K.world.ground(p[0], p[1]); camSet(cam, [p[0] - 26 + 12 * e, g + 12 - 3 * e, p[1] + 30], [p[0], g + 1.2, p[1]], 46); }
    else { const e = (k - 0.75) / 0.25, h = P[3]; camSet(cam, [P[0] - Math.sin(h) * 26 + Math.cos(h) * 9, P[1] + 6 + 2 * e, P[2] - Math.cos(h) * 26 - Math.sin(h) * 9], [P[0] + Math.sin(h) * 60, P[1] - 10, P[2] + Math.cos(h) * 60], 55); }
  }

  /* ---- to the hills: the Gardeners, the LZ, the drop */
  AW.run.canyon = function* (how) {
    const fl = F(); diff('hills'); music('la_war', 1);
    for (const s of K.skirm) { try { s.stop(); } catch (e) {} } K.skirm.length = 0;
    if (how !== 'retry') card('sk_cyCard', 'sk_cyCardSub', 4);
    objective('sk_o_hills', [{ t: tx('sk_o_hillsL') }], [LZ.x, LZ.y + 40, LZ.z], 40);
    if (how !== 'next') talk([['yoav', 'sk_c0']]);
    talk([['nehorai', 'sk_c1'], ['dolev', 'sk_c2'], ['hadar', 'sk_c3'], ['dolev', 'sk_c4'], ['gefen', 'sk_c5'], ['ido', 'sk_c6'], ['gefen', 'sk_c7'], ['yoav', 'sk_c8']]);
    yield* until(() => { const s = fl.state(); return s && (s.z < -1350 || hyp(s.x - LZ.x, s.z - LZ.z) < 1300); });
    // two Gardener helicopters come off the ridge
    for (const s of [-1, 1]) fl.air({ kind: 'gardener', at: { x: LZ.x + 300 * s, y: 420, z: LZ.z - 250, h: 0 }, ai: 'hunt', hp: 520, tag: 'gard', faction: 'gardener' });
    talk([['sunny', 'sk_c9', R], ['director', 'sk_c10', R], ['gefen', 'sk_c11'], ['sunny', 'sk_c12', R], ['dolev', 'sk_c13']], { clear: true });
    let n0 = -1;
    while (fl.count('gard') > 0) { const n = fl.count('gard'); if (n !== n0) { n0 = n; objective('sk_o_hills', [{ t: tx('sk_o_gardL', { n }) }, { t: tx('sk_o_hillsL') }], null); } yield; }
    talk([['hadar', 'sk_c14'], ['sunny', 'sk_c15', R]]);
    fl.pad({ id: 'lz', x: LZ.x, y: LZ.y, z: LZ.z, r: 16, need: 'hover', hold: 2, tag: 'lz' });
    objective('sk_o_hills', [{ t: tx('sk_o_gardL', { n: 0 }), done: true }, { t: tx('sk_o_lzL') }], [LZ.x, LZ.y, LZ.z], 16);
    let near = false;
    while (!K.flags.pad_lz) { const s = fl.state(); if (!near && s && hyp(s.x - LZ.x, s.z - LZ.z) < 200) { near = true; tip('hover', 12); } yield; }
    tip(null); fl.freeze(true);
    objective('sk_o_hills', [{ t: tx('sk_o_dropL') }], null);
    talk([['yoav', 'sk_c16'], ['nehorai', 'sk_c17']]);
    fl.drop(GROUND4.slice(), { to: [LZ.x, LZ.y, LZ.z] }); K.aboard = ['ido', 'hadar'];
    yield* until(() => K.flags.dropped);
    K.dropped = GROUND4.slice(); for (const id of GROUND4) { const g = rigOf(id).group; K.standing[id] = { x: g.position.x, y: g.position.y, z: g.position.z, h: g.rotation.y, pose: id === 'dolev' ? 'wave' : id === 'yoav' ? 'point' : 'rifle', face: [-700, -2580] }; }
    fl.freeze(false); fl.objective(null);
    yield* film('drop', 9, filmDrop, [['yoav', 'sk_c18'], ['ido', 'sk_c19'], ['dolev', 'sk_c20'], ['nehorai', 'sk_c21'], ['sunny', 'sk_c22', R]]);
    yield* quiet(10);
    finish({ dropped: K.dropped.slice(), jobs: K.jobOrder.slice() });
  };
  function filmDrop(k, cam) {
    // low on the ground beside the four (their mean spot), looking up past them at NESHER as she climbs out
    const P = heliP(), e = easeIO(k), W = K.world; let mx = 0, mz = 0, my = 0, n = 0;
    for (const id of GROUND4) { const st = K.standing[id]; if (st) { mx += st.x; my += st.y; mz += st.z; n++; } }
    if (n) { mx /= n; my /= n; mz /= n; } else { mx = LZ.x; mz = LZ.z; my = W.ground(LZ.x, LZ.z); }
    const cx = mx + 13 - 5 * e, cz = mz + 11 - 3 * e, cy = Math.max(W.ground(cx, cz), my) + 1.7 + 1.4 * e;
    camSet(cam, [cx, cy, cz], [lerp(mx, P[0], e * 0.55), lerp(my + 1.4, P[1] + 2, e * 0.75), lerp(mz, P[2], e * 0.55)], lerp(48, 58, e));
    // NESHER climbs away over the four
    if (k > 0.35) { const fl = F(), s = fl.state(); if (s && !K.flags.climbOut) { K.flags.climbOut = true; fl.autopilot({ path: [[LZ.x + 80, LZ.y + 120, LZ.z + 160]], speed: 16 }); } }
  }

  /* ======================================================================= the stubs: lift / escape (the next step builds them) */
  SEGS.lift = { stub: true, preset: 'night', cps: ['lift'] };
  SEGS.escape = { stub: true, preset: 'night', cps: ['escape'] };

  /* ======================================================================= test hooks */
  SK.goto = function (seg, cp) {
    if (K && K.flyOpen && K.seg === seg) { const s = SEGS[seg]; if (s.cps.indexOf(cp) < 0) return false; if (K.failed) { K.failed = null; K.autoRetry = 0; ui.card(null); try { F().freeze(false); F().hud(true); } catch (e) {} }
      if (seg === 'airwar' && cp === 'jobs' && !K.jobsSaved) K.jobsSaved = newJobs(); goCp(cp, 'jump'); return true; }
    const o = Object.assign({}, K ? K.o : {}, { seg, cp }); const H = K ? K.H : HEIST(); return SK.open(H, o);
  };
  SK.win = function () {
    if (!K) return false; const fl = F();
    if (K.film) { K.film.skip = true; return true; }
    if (K.finishing) return true;
    if (K.failed) { doRetry(); return true; }
    if (K.seg === 'takeoff') {
      if (K.cp === 'dogfight' && K.queen && !K.qTaken) { if (K.queen.ai !== 'boss') { K.queen.path = null; K.queen.ai = 'boss'; K.queen.hostile = true; } queenTakeover(); return true; }
      if (K.cp === 'pickup') { if (fl.count('lesson') > 0) { const S = fl.debug(); for (const e of S.ground) if (e.alive && e.tag === 'lesson') e.hp = 0.01; fl.win(); return true; } }
      return fl.win() || true;
    }
    if (K.seg === 'airwar') {
      if (K.cp === 'war' || K.cp === 'jobs') { const J = K.jobs; if (!J) return false;
        for (const job of ['convoy', 'trucks', 'nests']) { if (J[job].st === 'done') continue;
          if (job === 'convoy') { if (J.convoy.st === 'wait') convoyRoll(); for (const e of K.ents.convoy || []) if (e.alive) e.remove(); return true; }
          if (job === 'trucks') { for (const e of K.ents.trucks || []) if (e.alive) e.remove(); return true; }
          if (job === 'nests') { if (J.nests.st === 'live') { for (const e of K.ents.nests || []) if (e.alive) e.remove(); return true; } if (J.nests.st === 'land') { fl.win(); return true; } if (J.nests.st === 'loading') { J.nests.load = 1; return true; } } }
        return false; }
      if (K.cp === 'canyon') { if (fl.count('gard') > 0) { const S = fl.debug(); for (const e of S.air.slice()) if (e.alive && e.tag === 'gard') e.remove(); return true; } return fl.win() || true; }
    }
    return fl.win();
  };
  SK.lose = function (kind) {
    if (!K || !K.flyOpen) return false; kind = kind || 'crash'; const fl = F();
    if (kind === 'crash') { K.crashT = 2.5; return fl.lose('crash'); }
    if (kind === 'friendLost') { if (K.ents.garage && K.ents.garage.alive) return fl.lose('friendLost'); fail('friendLost'); return true; }
    if (kind === 'timeout' || kind === 'podLost') { fail(kind); return true; }
    return false;
  };
  SK.shot = function (name) {
    if (!K || !K.flyOpen) return false; const fl = F();
    if (name === 'wide') { const s = fl.state(); fl.cam({ pos: [s.x - 140, s.y + 90, s.z + 160], look: { x: s.x, y: s.y, z: s.z }, fov: 50, ease: 0.01 }); return true; }
    if (!name && K.film && K.filmCam) { fl.cam(K.filmCam); return true; }   // back to the running film's camera
    return fl.shot(name || null);
  };
  SK.debug = () => K;
  SK.SEGS = SEGS; SK.STR = null;

  /* ======================================================================= strings: [he, en]; a key + 'T' is its touch wording */
  const STR = {
    sk_skip: ['דלג ⏭', 'SKIP ⏭'],
    sk_tkCard: ['המראה', 'TAKEOFF'], sk_tkCardSub: ['מגדל הקוברה · שקיעה', 'COBRA TOWER · sunset'],
    sk_dfCard: ['קרב אוויר', 'DOGFIGHT'], sk_dfCardSub: ['המלכה, במסוק השני שלה', 'The Queen, in her second helicopter'],
    sk_awCard: ['מלחמת כנופיות', 'GANG WAR'], sk_awCardSub: ['מזרח העיר · לילה', 'The east side · night'],
    sk_cyCard: ['אל הגבעות', 'TO THE HILLS'], sk_cyCardSub: ['הקניון מתחת לאורכידאה', 'The canyon under THE ORCHID'],
    // objectives
    sk_o_lift: ['להמריא', 'Lift off'], sk_o_liftL: ['לטפס לטבעת שמעל הגג ולהחזיק בה', 'Climb into the ring above the roof and hold it'],
    sk_o_gates: ['המסלול של סאני', "Sunny's course"], sk_o_gatesL: ['לעבור בטבעות ({a}/{b})', 'Fly through the rings ({a}/{b})'],
    sk_o_nests: ['קנים על הגגות', 'Rooftop nests'], sk_o_nestsL: ['להשמיד את קני הקוברה ({n})', 'Destroy the Cobra nests ({n})'], sk_o_nestsD: ['קני הקוברה הושמדו', 'Cobra nests destroyed'],
    sk_o_pick: ['האיסוף', 'The pick-up'], sk_o_pickL: ['לנחות על הגג של יואב ונהוראי', "Land on Yoav and Nehorai's roof"], sk_o_board: ['לחכות שיעלו', 'Wait while they climb in'],
    sk_o_queen: ['המלכה', 'The Queen'], sk_o_queenL: ['להפיל את המסוק של המלכה', "Bring down the Queen's helicopter"], sk_o_wingL: ['המלווים שלה ({n})', 'Her escorts ({n})'],
    sk_o_war: ['שלוש משימות, באיזה סדר שבא לכם', 'Three jobs, any order'],
    sk_o_conv: ['לעצור את שיירת התנים בדרך למוסך', 'Stop the Jackal convoy to the garage'], sk_o_convWait: ['(עוד במגרש)', '(still in the yard)'], sk_o_convN: ['({n} כלי רכב)', '({n} vehicles)'], sk_o_garage: ['המוסך {p}%', 'garage {p}%'],
    sk_o_nests2: ['לנקות את קני הקוברה סביב המוסך ({n})', 'Clear the Cobra nests round the garage ({n})'], sk_o_nests2D: ['הגגות סביב המוסך נקיים', 'The roofs round the garage are clear'], sk_o_land: ['לנחות במגרש של סאני ולהעמיס', "Land in Sunny's lot to load the gear"], sk_o_load: ['מעמיסים... {p}%', 'Loading... {p}%'],
    sk_o_trucks: ['להשמיד את משאיות הטילים על ה-99 ({n})', 'Destroy the launcher trucks on the 99 ({n})'], sk_o_trucksD: ['משאיות הטילים על ה-99 הושמדו', 'The launcher trucks on the 99 are down'],
    sk_o_hills: ['אל הקניון', 'To the canyon'], sk_o_hillsL: ['לטוס לנקודת ההורדה מתחת לאורכידאה', 'Fly to the drop zone under THE ORCHID'], sk_o_gardL: ['מסוקי הגננים ({n})', 'Gardener helicopters ({n})'],
    sk_o_lzL: ['לרחף נמוך מעל הטבעת הכחולה', 'Hover low over the blue ring'], sk_o_dropL: ['הצוות יורד בחבלים', 'The team ropes down'],
    // key tips
    sk_t_hold: ['החזק', 'hold'], sk_t_climb: ['עלייה', 'climb'], sk_t_sink: ['ירידה', 'sink'], sk_t_fwd: ['קדימה', 'forward'], sk_t_nose: ['האף הולך אחרי המבט', 'the nose follows your view'],
    sk_t_fly: ['טיסה', 'fly'], sk_t_look: ['מבט', 'look'], sk_t_turn: ['פנייה', 'turn'], sk_t_slide: ['החלקה הצידה', 'sidestep'], sk_t_guns: ['מקלע', 'guns'], sk_t_rkts: ['רקטות', 'rockets'],
    sk_t_auto: ['נחיתה אוטומטית', 'auto-land'], sk_t_gentle: ['לאט ובעדינות', 'slow and gentle'], sk_t_flare: ['נורים כשננעלים עליך', 'flares when they lock on'],
    sk_t_seat: ['מושב: המקלע של הדר ← של דולב ← הגה', 'seat: Hadar\'s gun → Dolev\'s gun → the stick'], sk_t_low: ['נמוך', 'low'], sk_t_hoverRing: ['ולהחזיק מעל הטבעת', 'and hold over the ring'], sk_t_cam: ['מצלמה', 'camera'],
    sk_t_loading: ['מעמיסים את הציוד', 'Loading the gear'],
    sk_k_mouse: ['עכבר', 'MOUSE'], sk_k_stick: ['ג׳ויסטיק', 'STICK'], sk_k_drag: ['גרירה', 'DRAG'], sk_k_fire: ['אש', 'FIRE'], sk_k_rkt: ['רקטות', 'RKT'], sk_k_land: ['נחיתה', 'LAND'], sk_k_flare: ['נורים', 'FLARE'], sk_k_seat: ['מושב', 'SEAT'], sk_k_cam: ['מצלמה', 'CAM'],
    // seats
    sk_seatHadar: ['המיניגאן שלי. סוף סוף.|תן לי לעבוד.|אני על הדלת. תטוס יפה.', 'My minigun. Finally.|Let me work.|I\'m on the door. Fly pretty.'],
    sk_seatDolev: ['דולב על הדלת השנייה! בלי נעליים, עם מקלע.|תורי! תורי!', 'Dolev on the other door! No shoes, one minigun.|My turn! My turn!'],
    sk_seatToastD: ['דולב על המקלע השמאלי', 'Dolev on the left gun'], sk_seatToastP: ['חזרה להגה', 'Back on the stick'],
    // fails
    sk_fail_crash: ['נשר הופל', 'NESHER DOWN'], sk_fail_timeout: ['מאוחר מדי', 'TOO LATE'], sk_fail_friendLost: ['המוסך של סאני נפל', "SUNNY'S GARAGE IS LOST"], sk_fail_podLost: ['הפוד אבד', 'THE POD IS LOST'],
    sk_failSub: ['מנסים שוב מהנקודה האחרונה', 'Back to the last checkpoint'],
    sk_failL_crash: ['זה ישאיר סימן. שוב.|נשר, תגיד משהו. ...טוב. עוד פעם.', "That'll leave a mark. Again.|NESHER, say something. ...Right. Once more."],
    sk_failL_timeout: ['הם על הגג, עידו! אנחנו בורחים במדרגות!', "They're on the roof, Ido! We're taking the stairs!"],
    sk_failL_friendLost: ['המוסך שלי! מכונת הקפה שלי! עידו!', 'My garage! My coffee machine! Ido!'],
    sk_failL_podLost: ['הפוד. איפה. הפוד.', 'The POD. Where. Is. The POD.'],

    /* ---- takeoff: the lift */
    sk_l1: ['נשר, כאן סאני. אני רואה אתכם במצלמה של החדשות. כולם רואים אתכם במצלמה של החדשות.', 'NESHER, Sunny here. I can see you on the news cam. Everyone can see you on the news cam.'],
    sk_l2: ['סאני, תירגעי. מסוק זה בסך הכול אוטו עם עוד ציר אחד.', 'Relax, Sunny. A helicopter is just a car with one more axis.'],
    sk_l3: ['אז תתחיל לנהוג. יש לך קוברות על הגג.', 'Then start driving. You have Cobras on the roof.'],
    sk_l4: ['רווח זה הקולקטיב. תחזיק אותו והיא עולה. תטפס לטבעת שמעליך ותחזיק אותה שם. בעדינות.', 'Space is the collective. Hold it and she climbs. Climb into the ring above you and hold her there. Gently.'],
    sk_l4T: ['החץ למעלה זה הקולקטיב. תחזיק אותו והיא עולה. תטפס לטבעת שמעליך ותחזיק אותה שם. בעדינות.', 'The up arrow is the collective. Hold it and she climbs. Climb into the ring above you and hold her there. Gently.'],
    sk_l5: ['אני על המקלע הימני! תעלה, אני מטפל בהם!', "I'm on the right gun! Go up, I've got them!"],
    /* ---- takeoff: the course */
    sk_g1: ['יפה. עכשיו האף: הוא הולך אחרי העכבר. W קדימה. טבעת ראשונה: ישר, למטה, ליד המגדל.', 'Nice. Now the nose: it follows your mouse. W flies forward. First ring: straight ahead, down past the tower.'],
    sk_g1T: ['יפה. הג׳ויסטיק השמאלי טס, גרירה בצד ימין מסובבת את המבט. טבעת ראשונה: ישר, למטה, ליד המגדל.', 'Nice. The left stick flies, a drag on the right side turns your view. First ring: straight ahead, down past the tower.'],
    sk_g2: ['אחי, אני טס. אני ממש טס.', "Bro, I'm flying. I'm actually flying."],
    sk_g3a: ['עכשיו למטה, לאורך הרחוב. שיפט מוריד. אל תמהר, הגשר מחכה לך.', "Now down, along the street. Shift sinks you. No rush, the bridge will wait."],
    sk_g3aT: ['עכשיו למטה, לאורך הרחוב. החץ למטה מוריד. אל תמהר, הגשר מחכה לך.', 'Now down, along the street. The down arrow sinks you. No rush, the bridge will wait.'],
    sk_g3: ['עכשיו מתחת לגשר. שיפט מוריד אותך. לא לגעת בגשר, זה הדבר היפה היחיד בדאונטאון.', "Now under the sky-bridge. Shift takes you down. Don't touch the bridge, it's the only nice thing downtown."],
    sk_g3T: ['עכשיו מתחת לגשר. החץ למטה מוריד אותך. לא לגעת בגשר, זה הדבר היפה היחיד בדאונטאון.', "Now under the sky-bridge. The down arrow takes you down. Don't touch the bridge, it's the only nice thing downtown."],
    sk_g4: ['מתחת?! למה מתחת? יש מעל! מעל זה בחינם!', 'Under?! Why under? There\'s an over! Over is free!'],
    sk_g5: ['גפן, אתה מחזיק לי את היד.', "Gefen, you're holding my hand."],
    sk_g6: ['אמרתי לכם. אוטו עם עוד ציר אחד.', 'Told you. A car with one more axis.'],
    sk_g7: ['מי הציר?', "Who's the axis?"],
    sk_g8: ['אתה, דולב. אתה הציר.', "You, Dolev. You're the axis."],
    sk_g9: ['פנייה חדה בפינה הבאה. מסובבים את המבט, האף בא אחריו. בעדינות, זה מסוק, לא קורקינט.', "Hard turn at the next corner. Turn your view and the nose follows. Easy, it's a helicopter, not a scooter."],
    sk_g9T: ['פנייה חדה בפינה הבאה. גוררים את המבט, האף בא אחריו. בעדינות, זה מסוק, לא קורקינט.', "Hard turn at the next corner. Drag your view and the nose follows. Easy, it's a helicopter, not a scooter."],
    sk_g10: ['עידו, הקיר! הקיר! ...יפה. לא היה קיר.', 'Ido, the wall! The wall! ...Nice. No wall.'],
    sk_g11: ['עידו, אני משלם על מחלקה ראשונה.', "Ido, I'm paying for first class."],
    sk_g12: ['אתה לא משלם על כלום, גפן.', "You're not paying for anything, Gefen."],
    sk_g13: ['גם לי הוא לא שילם. אחד עשר אלף. לא שכחתי.', "He didn't pay me either. Eleven thousand. I haven't forgotten."],
    sk_g14: ['אפשר לפתוח חלון? אה. אין חלון. אין דלת.', "Can I open a window? Oh. There's no window. There's no door."],
    sk_g15: ['תחזיק את החגורה ותפסיק לזוז, אתה משנה לי את מרכז הכובד.', "Hold your belt and stop moving, you're shifting my centre of gravity."],
    sk_g16: ['טבעת אחרונה, ואז הגג עם שני החברים שלך. הם מנופפים. או יורים. קשה לדעת מפה.', "Last ring, then the roof with your two friends. They're waving. Or shooting. Hard to tell from here."],
    /* ---- takeoff: the pick-up */
    sk_p1: ['עידו, זה יואב. שני קנים על הגגות מצפון לנו. הם מצמידים אותנו לרצפה.', "Ido, it's Yoav. Two nests on the roofs north of us. They've got us pinned."],
    sk_p2: ['תנחת עכשיו והם יחוררו אותך. מקלע: כפתור שמאלי. רקטות: ימני. מכוונים עם הכוונת.', "Land now and they'll shred you. Guns: left mouse button. Rockets: right. Aim with the reticle."],
    sk_p2T: ['תנחת עכשיו והם יחוררו אותך. אש: המקלע. רקטות: הרקטות. מכוונים עם הכוונת.', "Land now and they'll shred you. FIRE for the guns, RKT for the rockets. Aim with the reticle."],
    sk_p3: ['ותזדרזו, נגמר לי הסנדוויץ׳.', 'And hurry, I ran out of sandwich.'],
    sk_p4: ['אחד ירד! עוד אחד!|ירד! עוד אחד מצפון!', 'One down! One more!|Down! One more to the north!'],
    sk_p5: ['הם שקטים! בואו קחו אותנו, אני רעב.', "They're quiet! Come get us, I'm starving."],
    sk_p6: ['נחת על הטבעת הצהובה. לאט וישר. E נוחת לבד, אם אתה פחדן.', 'Land on the yellow ring. Slow and level. E lands by itself, if you\'re chicken.'],
    sk_p6T: ['נחת על הטבעת הצהובה. לאט וישר. "נחיתה" נוחת לבד, אם אתה פחדן.', 'Land on the yellow ring. Slow and level. LAND does it by itself, if you\'re chicken.'],
    sk_p7: ['אנחנו רואים אותך. הרוטור, עידו, יש פה מנוף!', 'We see you. The rotor, Ido, there\'s a crane here!'],
    sk_p8: ['נחתנו. כולם לעלות, יש לנו פגישה עם מלכה.', "We're down. Everybody in, we have a date with a queen."],
    sk_p9: ['נהוראי, תשאיר את הסנדוויץ׳.', 'Nehorai, leave the sandwich.'],
    sk_p10: ['אף פעם.', 'Never.'],
    sk_p11: ['ברוכים הבאים לנשר איירליינס. נעליים לא חובה.', 'Welcome to NESHER Airlines. Shoes optional.'],
    sk_p12: ['מי ריסס "מלך הספה" על הזנב?', 'Who sprayed "KING OF THE COUCH" on the tail?'],
    sk_p13: ['אמנות לא מסבירים, יואב.', "Art isn't explained, Yoav."],
    /* ---- takeoff: the Queen */
    sk_q1: ['ציפורים קטנות. לקחתם משהו שלי.', 'Little birds. You took something of mine.'],
    sk_q2: ['טכנית, שאלנו.', 'Technically, we borrowed it.'],
    sk_q3: ['אז אני אקח אותו בחזרה. בחתיכות.', "Then I'll take it back. In pieces."],
    sk_q4: ['למה יש לה מסוק שני? מי צריך שני מסוקים?', 'Why does she have a second helicopter? Who needs two helicopters?'],
    sk_q5: ['יש אנשים שיש להם שניים מהכול. לי אין אפילו נעל אחת.', "Some people have two of everything. I don't even have one shoe."],
    sk_q6: ['יש לה תותח ורקטות. אל תעמוד לה מול האף. כשמשהו ננעל עליך: F, נורים.', "She has a cannon and rockets. Don't sit in front of her nose. When something locks on you: F, flares."],
    sk_q6T: ['יש לה תותח ורקטות. אל תעמוד לה מול האף. כשמשהו ננעל עליך: "נורים".', "She has a cannon and rockets. Don't sit in front of her nose. When something locks on you: FLARE."],
    sk_q7: ['תסובב אותי אליה ואני עושה את השאר.', "Turn me towards her and I'll do the rest."],
    sk_q8: ['בנים! לעזור למלכה שלכם!', 'Boys! Help your queen!'],
    sk_q9: ['עוד שניים! מערב! אני עליהם!', "Two more! West! I'm on them!"],
    sk_q10: ['למה כולם פה עם מסוקים? זה לוס אנג׳לס או חיפה בשבת?', 'Why does everyone here have a helicopter? Is this LA or the beach on a Saturday?'],
    sk_q11: ['מספיק. עכשיו אני כועסת.', "Enough. Now I'm angry."],
    sk_q12: ['עכשיו? מה זה היה עד עכשיו?', 'Now? What was that until now?'],
    sk_q13: ['אני רוצה לרדת. מישהו? תחנה הבאה?', 'I want to get off. Anyone? Next stop?'],
    sk_b1: ['אם נשרוד את זה אני קונה נעליים. אולי.', "If we survive this I'm buying shoes. Maybe."],
    sk_b2: ['עוד צרור! עוד צרור אחד!', 'One more burst! Just one more!'],
    sk_b3: ['אני מרגיש את הבוריטו של הבוקר עולה לי למעלה.', "I can feel this morning's burrito coming up."],
    sk_b4: ['אתם טסים כמו תיירים!', 'You fly like tourists!'],
    sk_b5: ['היא נשברת. עוד קצת, עידו.', "She's breaking. A little more, Ido."],
    sk_b6: ['ציר אחד. ציר אחד יותר מאוטו. מה כבר.', "One axis. One more axis than a car. What's the big deal."],
    sk_b7: ['מי שנפצע, שיגיד לי. אני פה מאחורה.', "Anyone hurt, tell me. I'm back here."],
    sk_b8: ['כשאני אתפוס אותך, עידו, תצטרך מוסך חדש.', "When I catch you, Ido, you'll need a new garage."],
    sk_d1: ['לא, לא, לא! הציפור שלי!', 'No, no, no! My bird!'],
    sk_d2: ['היא נופלת! ...היא מסתובבת, היא לא נופלת. היא נוחתת?!', "She's falling! ...She's spinning, she's not falling. She's landing?!"],
    sk_d3: ['זה לא נגמר, עידו! אתה שומע?! אני יודעת איפה הסאני שלך גרה!', "This isn't over, Ido! You hear me?! I know where your Sunny lives!"],
    sk_d4: ['שומע ברור. גם הציפור שלך.', 'Loud and clear. So does your bird.'],
    sk_d5: ['כולם יודעים איפה אני גרה. זה כתוב על השלט.', 'Everyone knows where I live. It says so on the sign.'],
    sk_d6: ['עידו, זה היה... אני לא אגיד יפה. אני אגיד שאני חי.', "Ido, that was... I won't say beautiful. I'll say I'm alive."],
    sk_d7: ['טיסה יפה. עכשיו צאו מהדאונטאון לפני שמסוקי החדשות יעשו אתכם מפורסמים.', 'Nice flying. Now get out of downtown before the news helicopters make you famous.'],

    /* ---- airwar */
    sk_w1: ['ערב טוב, נשר. מאז שגנבתם לקוברות את המסוק, התנים חושבים שהקוברות גנבו להם את הארגז. כולם טועים, כולם חמושים.', 'Good evening, NESHER. Since you stole the Cobras\' helicopter, the Jackals think the Cobras stole their crate. Everyone\'s wrong, everyone\'s armed.'],
    sk_w2: ['אז... זה באשמתנו?', 'So... it\'s our fault?'],
    sk_w3: ['זה תמיד באשמתך, גפן. וגם אתה עדיין חייב לי אחד עשר אלף.', "It's always your fault, Gefen. Also, you still owe me eleven thousand."],
    sk_w4: ['שלוש משימות: השיירה, הקנים סביב המוסך, המשאיות על ה-99.', 'Three jobs: the convoy, the nests round the garage, the trucks on the 99.'],
    sk_w5: ['ויש לי מיניגאן. אז ארבע משימות.', 'And I have a minigun. So, four jobs.'],
    sk_w6: ['סימנתי לכם הכול. באיזה סדר שבא לכם. רק שהמוסך שלי יישאר עומד.', "I've marked it all. Any order you like. Just keep my garage standing."],
    sk_w7: ['טיפ: C מחליף מושב. אתה לוקח את המקלע של הדר ונשר מסתובבת לבד. עוד C — המקלע של דולב. עוד אחד — חזרה להגה.', "Tip: C swaps seats. You take Hadar's gun and NESHER circles by herself. C again: Dolev's gun. Once more: back to the stick."],
    sk_w7T: ['טיפ: "מושב" מחליף מושב. אתה לוקח את המקלע של הדר ונשר מסתובבת לבד. עוד פעם — המקלע של דולב. עוד פעם — חזרה להגה.', "Tip: SEAT swaps seats. You take Hadar's gun and NESHER circles by herself. Again: Dolev's gun. Once more: back to the stick."],
    sk_w8: ['רק שלא תשרוף לי את הקנה.', "Just don't burn out my barrel."],
    sk_w9: ['ואני? אני גם מקבל מקלע? יש!', 'And me? I get a gun too? Yes!'],
    sk_w10: ['הם זזים! שש מכוניות יוצאות מהמגרש, בדרך למוסך שלי!', "They're moving! Six vehicles out of the yard, heading for my garage!"],
    sk_w11: ['שש? אנחנו שישה.', "Six? There are six of us."],
    sk_w12: ['ומיניגאן אחד. יתרון לנו.', 'And one minigun. Advantage us.'],
    sk_w13: ['המוסך שלי בחצי!', 'My garage is at half!'],
    sk_w14: ['עידו, מכונת הקפה שלי שם בפנים!', 'Ido, my coffee machine is in there!'],
    sk_w15: ['הם ליד הדלת שלי! תעצור אותם!', "They're at my door! Stop them!"],
    sk_w16: ['ארבעה קנים על הגגות סביב המוסך. וחוליה על הפינה.', 'Four nests on the roofs round the garage. And a squad on the corner.'],
    sk_w17: ['קיבלתי. תן לי צד.', 'Copy. Give me a side.'],
    sk_w18: ['הגגות נקיים. תנחת במגרש שלי, בטבעת הצהובה. החבר׳ה שלי מעמיסים.', 'The roofs are clear. Land in my lot, the yellow ring. My guys load the gear.'],
    sk_w19: ['שני ארגזים של אריחי קרמיקה. אל תשאלו.', "Two crates of ceramic tiles. Don't ask."],
    sk_w20: ['אריחי קרמיקה עם הדק.', 'Ceramic tiles with a trigger.'],
    sk_w21: ['אריחים, הדר. של סבתא שלי.', "Tiles, Hadar. My grandmother's."],
    sk_w22: ['משאיות טילים על ה-99. כשאתה שומע צפצוף, הן ננעלו עליך. נורים: F.', "Launcher trucks on the 99. When you hear the tone, they've locked on you. Flares: F."],
    sk_w22T: ['משאיות טילים על ה-99. כשאתה שומע צפצוף, הן ננעלו עליך. "נורים".', "Launcher trucks on the 99. When you hear the tone, they've locked on you. FLARE."],
    sk_w23: ['מה זה הצפצוף הזה?!', "What's that beeping?!"],
    sk_w24: ['זה הצפצוף שסיפרתי לך עליו! נורים!', "That's the beeping I told you about! FLARES!"],
    sk_wd_convoy: ['השיירה גמורה. אתם מוזמנים לקפה. לא אתה, גפן.', "The convoy's done. You're all invited for coffee. Not you, Gefen."],
    sk_wd_nests: ['מועמס. תעופו, יש לי לקוחות.', 'Loaded. Off you go, I have customers.'],
    sk_wd_trucks: ['ה-99 נקי. הפקקים עדיין נוראיים.', 'The 99 is clear. The traffic is still terrible.'],
    sk_wdc_convoy: ['תנים בלי שיירה זה סתם כלבים.|זה בשביל מכונת הקפה.', 'Jackals without a convoy are just dogs.|That one was for the coffee machine.'],
    sk_wdc_nests: ['קרמיקה. בטח.|אני שם את היד על הארגז הזה.', 'Ceramics. Sure.|I call dibs on that crate.'],
    sk_wdc_trucks: ['שלום ולא להתראות, משאיות.|טילים על כביש מהיר. רק באל איי.', 'Bye, trucks. Don\'t write.|Rockets on a freeway. Only in LA.'],
    sk_w30: ['זה הכול. עכשיו הגבעות. האורכידאה על הרכס; תורידו את הארבעה בקניון מתחתיה.', "That's all of it. Now the hills. THE ORCHID is on the ridge; drop the four in the canyon below it."],
    sk_w31: ['עידו, הדר: אתם נשארים באוויר. אנחנו עולים ברגל.', 'Ido, Hadar: you stay in the air. We go up on foot.'],
    sk_w32: ['ברגל? יש לי שלושה מסוקים.', 'On foot? I own three helicopters.'],
    sk_w33: ['היו לך, גפן. היו.', 'You owned, Gefen. Owned.'],
    sk_wb1: ['תגידו, למטה הם יודעים שזה אנחנו?', 'Do they know down there that it\'s us?'],
    sk_wb2: ['מישהו רוצה חטיף? מצאתי בתא הכפפות של הקוברות.', "Anyone want a snack? Found it in the Cobras' glove box."],
    sk_wb3: ['כשזה ייגמר אני קונה את המסוק הזה.', "When this is over I'm buying this helicopter."],
    sk_wb4: ['הוא גנוב, גפן.', "It's stolen, Gefen."],
    sk_wb5: ['תתרכזו. שלוש משימות, אחר כך הגבעות.', 'Focus. Three jobs, then the hills.'],
    sk_wb6: ['לילה, אורות, מסוק... אמא שלי הייתה גאה. ואז הייתה מתעלפת.', 'Night, lights, a helicopter... my mom would be proud. Then she\'d faint.'],
    sk_wb7: ['אתם עדיין באוויר? טוב. אל תנחתו על המכונית שלי.', "Still in the air? Good. Don't land on my van."],
    sk_wb8: ['קר ברגליים פה למעלה.', "My feet are cold up here."],
    /* ---- to the hills */
    sk_c0: ['לגבעות. הקניון מתחת לאורכידאה.', 'To the hills. The canyon under THE ORCHID.'],
    sk_c1: ['יש למישהו אוכל? השארתי את הסנדוויץ׳ במגדל.', 'Anyone got food? I left my sandwich in the tower.'],
    sk_c2: ['אני השארתי נעליים בתל אביב. שומעים אותי מתלונן?', "I left my shoes in Tel Aviv. You hear me complaining?"],
    sk_c3: ['כל הזמן.', 'All the time.'],
    sk_c4: ['זה לא תלונות, זה פרשנות.', "That's not complaining, that's commentary."],
    sk_c5: ['כשזה ייגמר, אני קונה את המסוק הזה.', "When this is over, I'm buying this helicopter."],
    sk_c6: ['הוא גנוב.', "It's stolen."],
    sk_c7: ['אז אני אקנה אותו בזול.', "Then I'll get it cheap."],
    sk_c8: ['תתרכזו. הקניון, הגנים, אגף השירות, החממה. שלושים דקות.', 'Focus. The canyon, the gardens, the service wing, the greenhouse. Thirty minutes.'],
    sk_c9: ['שימו לב: שני מסוקים שחורים יורדים מהגבעה. הגננים. האבטחה של האורכידאה.', 'Heads up: two black helicopters coming off the hill. The Gardeners. ORCHID security.'],
    sk_c10: ['מסוק לא מזוהה, אתם לא בתסריט שלי. נא לצאת מהפריים.', 'Unidentified helicopter, you are not in my script. Please exit the frame.'],
    sk_c11: ['מי זה?', "Who's that?"],
    sk_c12: ['הבמאי. הבעלים של המועדון. אף אחד לא ראה לו את הפרצוף.', 'The Director. He owns the club. Nobody has ever seen his face.'],
    sk_c13: ['אולי אין לו.', "Maybe he doesn't have one."],
    sk_c14: ['השמיים נקיים!', 'The sky is clear!'],
    sk_c15: ['נקודת ההורדה היא הטבעת הכחולה בקניון. תרחף נמוך, הם יורדים בחבלים.', 'The drop zone is the blue ring in the canyon. Hover low; they rope down.'],
    sk_c16: ['צוות קרקע, חבלים! אחד אחד!', 'Ground team, ropes! One at a time!'],
    sk_c17: ['דולב, החבל זה לא נדנדה!', "Dolev, the rope isn't a swing!"],
    sk_c18: ['צוות קרקע למטה. עידו, אל תתרחק.', "Ground team down. Ido, don't go far."],
    sk_c19: ['אני? אני אסתובב פה כמו מונית בשדה תעופה.', "Me? I'll be circling like a cab at the airport."],
    sk_c20: ['האדמה קרה. מי ידע שבגבעות קר.', 'The ground is cold. Who knew the hills get cold.'],
    sk_c21: ['מי ידע שצריך נעליים.', 'Who knew you need shoes.'],
    sk_c22: ['האורכידאה שלוש מאות מטר במעלה הקניון. בהצלחה. וגפן — ריבית.', 'THE ORCHID is three hundred metres up the canyon. Good luck. And Gefen: interest.'],
  };
  SK.STR = STR;
  window.HSky4 = SK;
})();
