/* HCrewStory4C (src/heist/crewstory4c.js) - chapter 3, mission 4 "LOS ANGELES": the generated media on top of HCrewStory4.
   Loads after crewstory4b.js and only wraps / adds; every piece falls back to what the mission did before when an asset fails.

   1. CINEMATIC CUTS: assets/crew4.mp4 (1280x720, no audio track, 36 s), played through HHud.playCut like chapter 3's crew.mp4:
        arrive  0-6    an airliner over the city at dawn         before the landing film (openLand)
        pad     6-12   NESHER on the unfinished tower's roof     before the heli bridge (golden hour, 19:40)
        war    12-18   the gang war from above, night            before the war bridge (21:00)
        orchid 18-24   THE ORCHID's hill house and glasshouse    before the orchid bridge (23:00)
        escape 24-30   NESHER with the POD on the cable, harbour before the escape bridge (23:55)
        dawn   30-36   the deck of the GOLDEN PELICAN at dawn    before the outro film (05:50)
      Each cut sits at a step boundary, after go() has closed the last module and held black (the player has no control; the
      Heist loop renders nothing and stops time while a cut is up). Skippable (HHud's skip button). The mission music is NOT
      ducked (the file is silent; the score carries the cut). A cut plays once per browser: played or skipped, it is written to
      localStorage kotc_crew4_cuts and never shown again (continue / retry / replay go straight to the in-engine film).
      The file is lazy: the <video> element only gets its src when the first cut plays. If the video cannot play (missing
      file, decode error, the safety net), the story continues at once, nothing is recorded and no further cut is tried
      in this page (broken flag).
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
  const SRC = 'assets/crew4.mp4', SHEET = 'assets/crew4_faces.jpg', CARD_VID = 'assets/crew4_card.mp4', KEY = 'kotc_crew4_cuts';
  const CUTS = { arrive: [0, 6.0], pad: [6.0, 12.0], war: [12.0, 18.0], orchid: [18.0, 24.0], escape: [24.0, 30.0], dawn: [30.0, 36.0] };
  const AT_BRIDGE = { heli: 'pad', war: 'war', orchid: 'orchid', escape: 'escape' };
  const IDS = ['sunny', 'tooth', 'queen', 'head', 'director', 'jackal', 'cobra', 'gardener', 'dj', 'pilot'];
  const FACES = {}; IDS.forEach((id, i) => { FACES[id] = ['crew4_faces', i, IDS.length]; });
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };

  const C = window.HCrewStory4C = {
    T: { off: false, always: false }, CUTS, FACES, played: [], broken: false, sheet: 0, // sheet: 0 not asked, 1 loading, 2 ok, -1 failed
    seenList() { try { const o = JSON.parse(ls.get(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } },
    seen(name) { return !this.T.always && !!this.seenList()[name]; },
    mark(name, how) { const o = this.seenList(); o[name] = how; ls.set(KEY, JSON.stringify(o)); },
    reset() { ls.del(KEY); this.played = []; this.broken = false; },
    // play cut `name` for story S, then then(); then() always runs exactly once (unless the story moved on / stopped)
    cut(S, name, then) {
      const H = S.H, run = S.run, seg = CUTS[name];
      const go = () => { if (!S.active || S.run !== run) return; then(); };
      if (!seg || this.T.off || this.broken || this.seen(name) || !H || !H.active || typeof HHud === 'undefined' || !HHud.playCut || !HHud.$ || !HHud.$.cut) { go(); return; }
      try { if (window.HLAKit && HLAKit.sayClear) HLAKit.sayClear(); HHud.prompt && HHud.prompt(); } catch (e) {}
      let fin = false; const t0 = Date.now();
      try {
        HHud.playCut(seg[0], seg[1], [], skipped => {
          if (fin) return; fin = true;
          const v = HHud.$ && HHud.$.cutV, bad = !!(v && (v.error || (v.readyState < 1 && Date.now() - t0 > 4000))); // a quick skip before the metadata is the player's, not a failure
          if (bad) { this.broken = true; console.warn('HCrewStory4C: ' + SRC + ' did not play; the cuts are off for this page'); }
          else { this.played.push(name); this.mark(name, skipped ? 's' : 'p'); }
          go();
        }, SRC);
      } catch (e) { console.error(e); this.broken = true; if (!fin) { fin = true; go(); } }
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
    const O = { preload: S.preload, openLand: S.openLand, openOutro: S.openOutro, bridge: S.bridge };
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
