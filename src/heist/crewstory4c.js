/* HCrewStory4C (src/heist/crewstory4c.js) - chapter 3, mission 4 "LOS ANGELES": the generated media on top of HCrewStory4.
   Loads after crewstory4b.js and only wraps / adds; every piece falls back to what the mission did before when an asset fails.

   1. CINEMATIC CUTS: one file per cut, assets/crew4_<name>.mp4 (1280x720, 6 s, no audio track), each played from its start
      through HHud.playCut like chapter 3's crew.mp4, muted and started at once (one file per cut needs no seeking, so a
      host without HTTP Range works in Chromium; Safari / iOS insists on Range for video and then fails the cut soft, see below).
      While a cut buffers its poster shows (assets/crew4_<name>_0.jpg, the frame at 0.5 s), never black:
        arrive   the crew's white private jet over the city, early morning, the sun over the inland hills   before the landing film (openLand)
        river    the stolen pickup down the empty concrete wash, Hadar on the MG in the bed (golden hour)   before the river bridge (18:10)
        pad      NESHER on the unfinished tower's roof       before the heli bridge (golden hour, 19:40)
        war      the gang war from above, night              before the war bridge (21:00)
        orchid   THE ORCHID's hill house and glasshouse      before the orchid bridge (23:00)
        lift     NESHER over the glasshouse as its roof opens, the cable going down to the POD, the four on its roof   before the lift
                 (23:40; the POD is not lifted yet; the lift has no bridge film: after the cut HSky4's own 'roof' film and title card open the step)
        escape   NESHER with the POD on the cable, harbour   before the escape bridge (23:55)
        dawn     the deck of the GOLDEN PELICAN at dawn (NESHER parked, the POD, Sunny alone on deck from behind; the six still aboard)   before the outro film (05:50)
      Each cut sits at a step boundary, after go() has closed the last module and held black (the player has no control; the
      Heist loop renders nothing and stops time while a cut is up). Skippable: HHud's skip button, Enter / Space on it, or Esc.
      A hidden tab freezes the cut; it continues when the page is back (a lost window focus alone does not: the cut runs on).
      The mission music is NOT ducked (the files are silent; the score carries the cut). A cut plays once per RUN of the
      mission: played to its end or skipped by the player, it is written into the run's save (HCrewStory4.save.cuts, kept in
      kotc_crew4_cp with the checkpoint), so a retry, a flight's sub-checkpoint restart and quit + continue never show it again;
      a fresh start (no save, or "start over" on the continue card) has an empty list and shows every cut again. A cut the game
      itself closed (quit mid-cut) is not written. (The old per-browser list kotc_crew4_cuts is no longer read and is removed.)
      The files are lazy: the <video> element only gets a cut's src when that cut plays. FAIL SOFT: when a cut's video errors,
      is refused, or shows no progress (3 s before its first frame, 4 s after: a request that never answers, a stall), the
      cut ends there and the story goes on into its in-engine film at once; nothing is recorded and that cut is not tried
      again in this page. Only a REFUSAL (play() rejected, the source not supported / blocked) counts toward the broken flag:
      after two refusals no cut is tried in this page. A network stall costs only its own cut.
   2. PORTRAITS: assets/crew4_faces.jpg (192 px cells in a row, the sheets' format) for the CAST speakers who had none:
      sunny tooth queen head director jackal cobra gardener dj pilot. HLAKit.castFace(id) -> the subtitle box's face css
      (same --img / --fx / --fs vars as HVilla.kit.faceCss) once the sheet has loaded (loaded lazily at mission 4's preload);
      null before / on error -> the box keeps its no-portrait look. lakit.js sayWho calls it for CAST ids (one gated line).
   3. THE PICKER CARD: #btnCrewM4's image gets a muted looping clip (assets/crew4_card.mp4, poster = crew4_card.jpg) while
      #crewpick is on screen: the <video> is created (preload none) when the picker first opens, plays while it is visible,
      pauses when hidden; removed on error (the still stays). Not on reduced-motion or save-data.
   Test hooks: HCrewStory4C.T = { off: false (no cuts), always: false (ignore the seen list) }, played (names this page),
   CUTS, FACES, reset() (clears the seen list). */
(function () {
  'use strict';
  const SHEET = 'assets/crew4_faces.jpg', CARD_VID = 'assets/crew4_card.mp4', KEY = 'kotc_crew4_cuts';
  // (g10) 'arrive' is left out: its film (bright sun high over the city) contradicts the landing scene, which opens before dawn
  // under stars; the file stays in assets, and putting 'arrive: 6.0' back turns the cut on again
  const CUTS = { river: 6.0, pad: 6.0, war: 6.0, orchid: 6.0, lift: 6.0, escape: 6.0, dawn: 6.0 }; // seconds; file assets/crew4_<name>.mp4
  const STALL_MS = 4000, STALL0_MS = 3000; // no progress for this long (before the first frame: STALL0) -> hand over to the in-engine film
  const AT_BRIDGE = { river: 'river', heli: 'pad', war: 'war', orchid: 'orchid', lift: 'lift', escape: 'escape' };
  const IDS = ['sunny', 'tooth', 'queen', 'head', 'director', 'jackal', 'cobra', 'gardener', 'dj', 'pilot'];
  const FACES = {}; IDS.forEach((id, i) => { FACES[id] = ['crew4_faces', i, IDS.length]; });
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };

  const C = window.HCrewStory4C = {
    T: { off: false, always: false }, CUTS, FACES, played: [], broken: false, failed: [], refused: 0, sheet: 0, // sheet: 0 not asked, 1 loading, 2 ok, -1 failed
    // the cuts seen in this run of the mission live in the run's save (a fresh save = none seen)
    seenList() { const s = window.HCrewStory4 && HCrewStory4.save, o = s && s.cuts; return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; },
    seen(name) { return !this.T.always && !!this.seenList()[name]; },
    mark(name, how) { const S = window.HCrewStory4, s = S && S.save; if (!s) return; if (!s.cuts || typeof s.cuts !== 'object' || Array.isArray(s.cuts)) s.cuts = {}; s.cuts[name] = how; try { if (S.persist) S.persist(); } catch (e) {} },
    reset() { ls.del(KEY); const s = window.HCrewStory4 && HCrewStory4.save; if (s) delete s.cuts; this.played = []; this.broken = false; this.failed = []; this.refused = 0; },
    src(name) { return 'assets/crew4_' + name + '.mp4'; },
    // play cut `name` for story S, then then(); then() always runs exactly once (unless the story moved on / stopped)
    cut(S, name, then) {
      const H = S.H, run = S.run, len = CUTS[name];
      const go = () => { if (!S.active || S.run !== run) return; then(); };
      if (!len || this.T.off || this.broken || this.failed.indexOf(name) >= 0 || this.seen(name) || !H || !H.active || typeof HHud === 'undefined' || !HHud.playCut || !HHud.$ || !HHud.$.cut) { go(); return; }
      try { if (window.HLAKit && HLAKit.sayClear) HLAKit.sayClear(); HHud.prompt && HHud.prompt(); } catch (e) {}
      let fin = false, mine = false, stalled = false, frozen = false, moved = false, user = false, last = Date.now(), lastCt = -1, live = 0, wd = 0, prev = Date.now();
      const v = HHud.$.cutV, total = (len + 6) * 1000;
      const end = skipped => { if (!fin && HHud.cutActive()) { mine = true; HHud.endCut(skipped); } };
      // a hidden tab freezes the cut; back -> it continues (HHud's own safety timer is replaced by the watchdog below)
      const freeze = on => { if (fin || on === frozen) return; frozen = on; try { if (on) { if (!v.paused) v.pause(); } else { last = Date.now(); const p = v.play(); if (p && p.catch) p.catch(() => {}); } } catch (e) {} };
      const onVis = () => freeze(document.hidden);
      const onKey = e => { if (e.code === 'Escape' && !fin) { e.preventDefault(); e.stopPropagation(); user = true; end(true); } };
      const onSkip = () => { user = true; }, onPlaying = () => { moved = true; };
      const unbind = () => { clearInterval(wd); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('keydown', onKey, true); HHud.$.cutSkip.removeEventListener('click', onSkip, true); v.removeEventListener('playing', onPlaying); };
      try {
        HHud.playCut(0, len, [], skipped => {
          if (fin) return; fin = true; unbind();
          // a failure: an error, a stall, or an end that was neither the player's skip nor the clip having played (a refused play())
          const err = v && v.error ? v.error.code : 0, perr = HHud._cutErr || '';
          const refused = err === 4 || perr === 'NotAllowedError' || perr === 'NotSupportedError' || perr === 'SecurityError'; // MEDIA_ERR_SRC_NOT_SUPPORTED: also a blocked source
          const gameEnd = skipped && !user && !mine && !err && !perr; // closed by the game itself (Heist.stop on a quit)
          const bad = !gameEnd && (stalled || !!err || !!perr || (!user && !moved));
          try { v.removeAttribute('src'); v.load(); } catch (e) {} // free the decoder (phones) and drop a request that never answered
          if (gameEnd) { /* not a failure and not seen: the cut shows again next time */ }
          else if (bad) {
            this.failed.push(name); if (refused && ++this.refused >= 2) this.broken = true;
            console.warn('HCrewStory4C: ' + this.src(name) + ' did not play (' + (refused ? 'refused' : stalled ? 'stalled' : 'error') + '); the story goes on with its film');
          } else { this.played.push(name); this.mark(name, user ? 's' : 'p'); }
          go();
        }, this.src(name), { silent: true, poster: 'assets/crew4_' + name + '_0.jpg' });
        clearTimeout(HHud._cutTO);
        document.addEventListener('visibilitychange', onVis); window.addEventListener('keydown', onKey, true);
        HHud.$.cutSkip.addEventListener('click', onSkip, true); v.addEventListener('playing', onPlaying);
        if (document.hidden) freeze(true);
        // watchdog: the video must keep moving while the cut is up and not frozen; also the hard cap (the old safety net)
        wd = setInterval(() => {
          if (fin) { clearInterval(wd); return; }
          if (!HHud.cutActive()) { clearInterval(wd); return; }
          const now = Date.now(), gap = now - prev, dt = Math.min(gap, 1000); prev = now;
          if (frozen || gap > 1500) { last = now; return; } // frozen, or this page's own thread was busy: no verdict on the video
          live += dt;
          const ct = v.currentTime || 0;
          if (!v.paused && v.readyState >= 2 && ct > lastCt + 0.01) { lastCt = ct; last = now; moved = true; }
          if (now - last > (moved ? STALL_MS : STALL0_MS)) { stalled = true; end(true); } else if (live > total) end(true);
        }, 250);
      } catch (e) { console.error(e); unbind(); this.broken = true; if (!fin) { fin = true; if (HHud.cutActive && HHud.cutActive()) try { HHud.endCut(true); } catch (e2) {} go(); } }
    },
    loadSheet() {
      if (this.sheet) return; this.sheet = 1;
      const im = new Image(); im.onload = () => { this.sheet = 2; }; im.onerror = () => { this.sheet = -1; }; im.src = SHEET;
    },
    faceCss(id) {
      const f = FACES[id], c = window.HLAKit && HLAKit.CAST && HLAKit.CAST[id]; if (!f || this.sheet !== 2) return null;
      return `--img:url(assets/${f[0]}.jpg);--fx:${f[1] / (f[2] - 1) * 100}%;--fs:${f[2] * 100}%;--ac:${(c && c.color) || '#fff'}`;
    },
  };

  /* ---------- the story's hooks (wraps; the originals run unchanged) ---------- */
  const S = window.HCrewStory4;
  if (S && !S._c4cWrapped) {
    S._c4cWrapped = true;
    const O = { preload: S.preload, openLand: S.openLand, openOutro: S.openOutro, bridge: S.bridge, clean: S.clean };
    // a loaded save keeps the run's seen cuts (known names only, 'p' played / 's' skipped)
    S.clean = function (o) { const f = O.clean.call(this, o); const c = o && o.cuts; if (c && typeof c === 'object' && !Array.isArray(c)) for (const k in CUTS) if (c[k] === 'p' || c[k] === 's') (f.cuts || (f.cuts = {}))[k] = c[k]; return f; };
    ls.del(KEY);   // the per-browser list of earlier versions: a fresh run shows the cuts again
    S.preload = function (H, prog) { C.loadSheet(); return O.preload.call(this, H, prog); };
    S.openLand = function () { C.cut(this, 'arrive', () => O.openLand.call(this)); };
    S.openOutro = function () { C.cut(this, 'dawn', () => O.openOutro.call(this)); };
    S.bridge = function (cp, then) { const n = AT_BRIDGE[cp]; if (!n) return O.bridge.call(this, cp, then); C.cut(this, n, () => O.bridge.call(this, cp, then)); };
  }
  if (window.HLAKit) HLAKit.castFace = id => { try { return C.faceCss(id); } catch (e) { return null; } };

  /* ---------- the picker card's loop ---------- */
  function cardLoop() {
    const pick = document.getElementById('crewpick'), btn = document.getElementById('btnCrewM4'), box = btn && btn.querySelector('.ch-img');
    if (!pick || !box || !window.MutationObserver) return;
    try { if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return; if (navigator.connection && navigator.connection.saveData) return; } catch (e) {}
    let v = null, dead = false;
    const sync = () => {
      if (dead) return;
      const on = !pick.hidden && !document.hidden;
      if (on && !v) {
        v = document.createElement('video'); v.className = 'ch-vid'; v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
        v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.preload = 'none'; v.poster = 'assets/crew4_card.jpg';
        v.addEventListener('error', () => { dead = true; if (v && v.parentNode) v.parentNode.removeChild(v); v = null; });
        v.addEventListener('playing', () => v && v.classList.add('on'));
        v.src = CARD_VID; box.appendChild(v);
      }
      if (!v) return;
      if (on) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else if (!v.paused) v.pause();
    };
    new MutationObserver(sync).observe(pick, { attributes: true, attributeFilter: ['hidden'] });
    document.addEventListener('visibilitychange', sync);
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cardLoop); else cardLoop();
})();
