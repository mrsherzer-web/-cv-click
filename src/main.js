/* Main: screens, HUD, loop. */
(function () {
  const $ = id => document.getElementById(id);
  const stage = $('stage'), canvas = $('game');
  const screens = ['splash', 'intro', 'title', 'howto', 'crewpick', 'levelup', 'pause', 'over'];
  let best = 0;
  try { best = parseInt(localStorage.getItem('kotc_best') || '0', 10) || 0; } catch (e) {}

  /* ---------- layout: keep 16:9, letterbox ---------- */
  function fit() {
    // fit inside any safe-area padding the host puts on the root element (phone notches / system bars)
    const cs = getComputedStyle(document.documentElement);
    const pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0, pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0;
    const w = Math.max(1, window.innerWidth - pl - pr), h = Math.max(1, window.innerHeight - pt - pb), s = Math.min(w / 1280, h / 720);
    const x = pl + (w - 1280 * s) / 2, y = pt + (h - 720 * s) / 2;
    stage.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    stage.style.setProperty('--u', Math.min(1.5, Math.max(1, 0.8 / s)).toFixed(3));
    stage.classList.toggle('compact', s < 0.75);
    stage.style.setProperty('--px', (1 / s).toFixed(4));   // stage px per screen px: compact layouts size touch targets in real screen px with it
    // render the canvas at device resolution for crisp sprites
    const dpr = Math.min(2, window.devicePixelRatio || 1), k = Math.max(1, Math.min(2, s * dpr));
    const cw = Math.round(1280 * k), ch = Math.round(720 * k);
    if (canvas.width !== cw) { canvas.width = cw; canvas.height = ch; drewFrozen = false; }
    G.ctx.setTransform(k, 0, 0, k, 0, 0);
    if (h > w && w <= 600 && window.matchMedia && matchMedia('(pointer: coarse)').matches) pause(); // phone turned to portrait
    if (window.Heist && Heist.active) Heist.resize();
    Strip.relayout();
  }
  let drewFrozen = false;

  function show(name) { screens.forEach(s => { $(s).hidden = s !== name; }); if (name === 'title') Strip.restore(); }
  function overlay(name, on) { $(name).hidden = !on; }

  /* ---------- splash → intro → title ---------- */
  $('btnSplash').addEventListener('click', () => {
    AudioSys.init(); AudioSys.resume(); AudioSys.sfx('click');
    playIntro();
  });
  const video = $('introVideo'), cap = $('caption');
  let capIdx = -1;
  function playIntro() {
    show('intro'); capIdx = -1;
    video.currentTime = 0; video.muted = !AudioSys.enabled;
    const p = video.play();
    if (p && p.catch) p.catch(err => {
      if ($('intro').hidden || (err && err.name === 'AbortError')) return; // skipped while loading: never restart it
      video.muted = true; // autoplay with sound refused: play muted
      video.play().catch(() => { if (!$('intro').hidden) goTitle(); });
    });
    setTimeout(() => $('btnSkip').focus(), 50);
  }
  video.addEventListener('timeupdate', () => {
    const caps = I18N[LANG].captions; let idx = -1;
    for (let i = 0; i < caps.length; i++) if (video.currentTime >= caps[i][0]) idx = i;
    if (idx !== capIdx) {
      capIdx = idx; cap.classList.remove('show');
      if (idx >= 0) setTimeout(() => { cap.textContent = caps[idx][1]; cap.classList.add('show'); }, 180);
    }
  });
  video.addEventListener('ended', () => { if (!$('intro').hidden) goTitle(); });
  video.addEventListener('error', () => { if (!$('intro').hidden) goTitle(); });
  $('btnSkip').addEventListener('click', goTitle);

  function goTitle() {
    if (window.Heist && Heist.active) Heist.stop();
    const hr = document.getElementById('hresults'); if (hr) hr.remove();
    if (!video.paused) video.pause();
    cap.classList.remove('show');
    G.state = 'title'; G.player = null; G.enemies.length = 0; G.bullets.length = 0; G.ebullets.length = 0; G.pickups.length = 0; G.hazards.length = 0;
    G.boss = null; G.bossPending = false; G.corpse = null; G.buddy = null; G.laughT = 0; G.intermission = 0; G.neonFlicker = 1;
    overlay('levelup', false); overlay('pause', false); overlay('over', false);
    FX.reset();
    show('title'); $('hud').hidden = true; try { ch5State(); } catch (e) {} try { ch6State(); } catch (e) {} try { ch7State(); } catch (e) {} try { ch8State(); } catch (e) {} try { ch9State(); } catch (e) {}
    $('bestLine').textContent = best ? t('best', { n: best.toLocaleString() }) : '';
    AudioSys.setIntensity(0, false); AudioSys.startMusic(); AudioSys.setMusicVolume(0.42);
    Strip.home(); setTimeout(() => Strip.focus(), 50);
  }

  /* ---------- title menu ---------- */
  $('btnStart').addEventListener('click', startGame);
  $('btnHeist').addEventListener('click', () => startHeist());
  // chapter 3 has two missions (+ free roam once the first is done): a small picker
  $('btnCrew').addEventListener('click', () => { AudioSys.sfx('click'); crewPickState(); show('crewpick'); $('btnCrewM1').focus(); });
  // free roam once either mission is done; mission 2's card drops its NEW once finished and shows the best take
  function crewPickState() {
    let d1 = false, d2 = false, b2 = 0, d3 = false, b3 = 0, d4 = false, b4 = 0, c4 = '';
    try { d1 = !!localStorage.getItem('kotc_crew_done'); d2 = !!localStorage.getItem('kotc_crew2_done'); b2 = parseInt(localStorage.getItem('kotc_crew2_best') || '0', 10) || 0;
      d3 = !!localStorage.getItem('kotc_crew3_done'); b3 = parseInt(localStorage.getItem('kotc_crew3_best') || '0', 10) || 0;
      d4 = !!localStorage.getItem('kotc_crew4_done'); b4 = parseInt(localStorage.getItem('kotc_crew4_best') || '0', 10) || 0; c4 = window.HCrewStory4 && HCrewStory4.savedLabel ? HCrewStory4.savedLabel() : ''; } catch (e) {}
    $('btnCrewFree').hidden = !(d1 || d2 || d3 || d4);
    const card = (id, key, done, best) => {
      const m = $(id), n = m && m.querySelector('.ch-n'); if (!n) return; m.classList.toggle('new', !done);
      if (!done) { n.dataset.i18n = key; n.textContent = t(key); return; }
      delete n.dataset.i18n; // (not applyLang's: the number is ours, re-set on a language switch)
      n.textContent = best ? t(key + '_best', { n: best }) : t(key + '_done');
    };
    card('btnCrewM2', 'cp_m2n', d2, b2 > 0 ? '\u2066$' + b2.toLocaleString('en-US') + '\u2069' : '');
    card('btnCrewM3', 'cp_m3n', d3, b3 > 0 ? '\u2066' + b3.toLocaleString('en-US') + '\u2069' : '');
    card('btnCrewM4', 'cp_m4n', d4, b4 > 0 ? '\u2066' + b4.toLocaleString('en-US') + '\u2069' : '');
    const m4s = $('btnCrewM4') && $('btnCrewM4').querySelector('small'); // a mission left half-way: where "continue" picks it up
    if (m4s) { if (c4) { delete m4s.dataset.i18n; m4s.textContent = t('cp_m4c', { s: c4 }); } else { m4s.dataset.i18n = 'cp_m4s'; m4s.textContent = t('cp_m4s'); } }
  }
  function closeCrewPick() { AudioSys.sfx('click'); show('title'); Strip.focus($('btnCrew')); }
  $('btnCrewBack').addEventListener('click', closeCrewPick);
  $('btnCrewM1').addEventListener('click', () => startHeist('crew'));
  $('btnCrewM2').addEventListener('click', () => startHeist('crew2'));
  if ($('btnCrewM3')) $('btnCrewM3').addEventListener('click', () => startHeist('crew3'));
  if ($('btnCrewM4')) $('btnCrewM4').addEventListener('click', () => startHeist('crew4'));
  $('btnCrewFree').addEventListener('click', () => startHeist('crew', true));
  $('btnMulti').addEventListener('click', () => startHeist('multi'));
  if ($('btnCh5')) $('btnCh5').addEventListener('click', () => startHeist('crew5'));
  if ($('btnCh6')) $('btnCh6').addEventListener('click', () => startHeist('crew6'));
  if ($('btnCh7')) $('btnCh7').addEventListener('click', () => startHeist('crew7'));
  if ($('btnCh8')) $('btnCh8').addEventListener('click', () => startHeist('crew8'));
  if ($('btnCh9')) $('btnCh9').addEventListener('click', () => startHeist('crew9'));
  // chapter 7's card: NEW until it was finished; a chapter left half-way shows where "continue" picks it up
  // chapter 8's card: NEW until it was finished; half-way it shows the saved part, after it the open world of Israel
  // chapter 9's card: the same three states (NEW, the saved part, done: the open country)
  function ch9State() {
    const m = $('btnCh9'); if (!m || !window.HCrewStory9 || !I18N.he.ch9c) return;
    let d = null, c = ''; try { d = JSON.parse(localStorage.getItem('kotc_crew9_done') || 'null'); c = HCrewStory9.savedLabel ? HCrewStory9.savedLabel(9) : ''; } catch (e) { d = null; }
    const done = !!(d && d.done), n = m.querySelector('.ch-n'), sm = m.querySelector('small'); m.classList.toggle('new', !done);
    if (n) { if (done) { delete n.dataset.i18n; n.textContent = t('ch9d'); } else { n.dataset.i18n = 'ch9n'; n.textContent = t('ch9n'); } }
    if (sm) { if (c) { delete sm.dataset.i18n; sm.textContent = t('ch9c', { s: c }); } else if (done && I18N.he.ch9w) { delete sm.dataset.i18n; sm.textContent = t('ch9w'); } else { sm.dataset.i18n = 'ch9s'; sm.textContent = t('ch9s'); } }
  }
  function ch8State() {
    const m = $('btnCh8'); if (!m || !window.HCrewStory8 || !I18N.he.ch8c) return;
    let d = null, c = ''; try { d = JSON.parse(localStorage.getItem('kotc_crew8_done') || 'null'); c = HCrewStory8.savedLabel ? HCrewStory8.savedLabel(8) : ''; } catch (e) { d = null; }
    const done = !!(d && d.done), n = m.querySelector('.ch-n'), sm = m.querySelector('small'); m.classList.toggle('new', !done);
    if (n) { if (done) { delete n.dataset.i18n; n.textContent = t('ch8d'); } else { n.dataset.i18n = 'ch8n'; n.textContent = t('ch8n'); } }
    if (sm) { if (c) { delete sm.dataset.i18n; sm.textContent = t('ch8c', { s: c }); } else if (done && I18N.he.ch8w) { delete sm.dataset.i18n; sm.textContent = t('ch8w'); } else { sm.dataset.i18n = 'ch8s'; sm.textContent = t('ch8s'); } }
  }
  function ch7State() {
    const m = $('btnCh7'); if (!m || !window.HCrewStory7 || !I18N.he.ch7c) return;
    let d = null, c = ''; try { d = JSON.parse(localStorage.getItem('kotc_crew7_done') || 'null'); c = HCrewStory7.savedLabel ? HCrewStory7.savedLabel() : ''; } catch (e) { d = null; }
    const done = !!(d && d.done), n = m.querySelector('.ch-n'), sm = m.querySelector('small'); m.classList.toggle('new', !done);
    if (n) { if (done) { delete n.dataset.i18n; n.textContent = t('ch7d'); } else { n.dataset.i18n = 'ch7n'; n.textContent = t('ch7n'); } }
    if (sm) { if (c) { delete sm.dataset.i18n; sm.textContent = t('ch7c', { s: c }); } else if (done && I18N.he.ch7w) { delete sm.dataset.i18n; sm.textContent = t('ch7w'); } else { sm.dataset.i18n = 'ch7s'; sm.textContent = t('ch7s'); } }
  }
  // chapter 6's card: NEW until it was finished; a chapter left half-way shows where "continue" picks it up
  function ch6State() {
    const m = $('btnCh6'); if (!m || !window.HCrewStory6 || !I18N.he.ch6c) return;
    let d = null, c = ''; try { d = JSON.parse(localStorage.getItem('kotc_crew6_done') || 'null'); c = HCrewStory6.savedLabel ? HCrewStory6.savedLabel() : ''; } catch (e) { d = null; }
    const done = !!(d && d.done), n = m.querySelector('.ch-n'), sm = m.querySelector('small'); m.classList.toggle('new', !done);
    if (n) { if (done) { delete n.dataset.i18n; n.textContent = t('ch6d'); } else { n.dataset.i18n = 'ch6n'; n.textContent = t('ch6n'); } }
    if (sm) { if (c) { delete sm.dataset.i18n; sm.textContent = t('ch6c', { s: c }); } else { sm.dataset.i18n = 'ch6s'; sm.textContent = t('ch6s'); } }
  }
  // chapter 5's card: NEW until an ending was seen; a chapter left half-way shows where "continue" picks it up
  function ch5State() {
    const m = $('btnCh5'); if (!m || !window.HCrewStory5 || !I18N.he.ch5c) return;
    let d = null, c = ''; try { d = JSON.parse(localStorage.getItem('kotc_crew5_done') || 'null'); c = HCrewStory5.savedLabel ? HCrewStory5.savedLabel() : ''; } catch (e) { d = null; }
    const done = !!(d && (d.A || d.B)), n = m.querySelector('.ch-n'), sm = m.querySelector('small'); m.classList.toggle('new', !done);
    if (n) { if (done) { delete n.dataset.i18n; n.textContent = t('ch5d', { e: d.A && d.B ? '\u05d0\u05f3 + \u05d1\u05f3' : d.A ? '\u05d0\u05f3' : '\u05d1\u05f3' }); } else { n.dataset.i18n = 'ch5n'; n.textContent = t('ch5n'); } }
    if (sm) { if (c) { delete sm.dataset.i18n; sm.textContent = t('ch5c', { s: c }); } else { sm.dataset.i18n = 'ch5s'; sm.textContent = t('ch5s'); } }
  }
  function startHeist(story, free) {
    AudioSys.init(); AudioSys.resume(); AudioSys.sfx('select');
    show(null); $('hud').hidden = true; G.state = 'heist'; G.player = null;
    Heist.start({
      story: story || 'heist', free: !!free,
      onExit: () => goTitle(),
      onPause: (on) => { overlay('pause', on); if (on) { $('pauseStats').innerHTML = heistStats(); $('btnResume').focus(); } else canvas.focus && canvas.focus(); },
    });
  }
  function heistStats() {
    if (window.HMission && HMission.story === 'multi' && window.HMultiStory && HMultiStory.pauseStats) return HMultiStory.pauseStats(); // chapter 4 has its own numbers
    if (window.HMission && HMission.story === 'crew2' && window.HCrewStory2 && HCrewStory2.active && !HCrewStory2.lab && HCrewStory2.pauseStats) return HCrewStory2.pauseStats(); // chapter 3, mission 2
    if (window.HMission && HMission.story === 'crew3' && window.HCrewStory3 && HCrewStory3.active && !HCrewStory3.lab && HCrewStory3.pauseStats) return HCrewStory3.pauseStats(); // chapter 3, mission 3
    if (window.HMission && HMission.story === 'crew5' && window.HCrewStory5 && HCrewStory5.active && HCrewStory5.pauseStats) return HCrewStory5.pauseStats(); // chapter 5
    if (window.HMission && HMission.story === 'crew6' && window.HCrewStory6 && HCrewStory6.active && HCrewStory6.pauseStats) return HCrewStory6.pauseStats(); // chapter 6
    if (window.HMission && (HMission.story === 'crew7' || HMission.story === 'crew8' || HMission.story === 'crew9') && window.HCrewStory7 && HCrewStory7.active && HCrewStory7.pauseStats) return HCrewStory7.pauseStats(); // chapter 7
    if (window.HMission && HMission.story === 'crew4' && window.HCrewStory4 && HCrewStory4.active && HCrewStory4.pauseStats) return HCrewStory4.pauseStats(); // chapter 3, mission 4
    const m = window.HMission || {}, s = m.stats || { t0: 0, maxWanted: 0 };
    const rows = [[t('h_s_take'), '$' + (m.money || 0).toLocaleString('en-US')], [t('s_time'), fmtTime(Math.max(0, (Heist.time || 0) - (s.t0 || 0)))], [t('h_s_stars'), '★'.repeat(Math.max(HAI.wanted, s.maxWanted || 0)) || '—']];
    return rows.map(r => `<div><span>${r[0]}</span><b dir="ltr">${r[1]}</b></div>`).join('');
  }
  $('btnHow').addEventListener('click', () => { AudioSys.sfx('click'); show('howto'); $('btnHowBack').focus(); });
  function closeHow() { AudioSys.sfx('click'); show('title'); $('btnHow').focus(); }
  $('btnHowBack').addEventListener('click', closeHow);
  document.querySelectorAll('.lang-toggle').forEach(b => b.addEventListener('click', () => {
    const sp = Strip.pos(); AudioSys.sfx('click'); setLang(LANG === 'he' ? 'en' : 'he'); Strip.relayout(sp);
    $('bestLine').textContent = best ? t('best', { n: best.toLocaleString() }) : '';
    crewPickState(); try { ch5State(); } catch (e) {} try { ch6State(); } catch (e) {} try { ch7State(); } catch (e) {} try { ch8State(); } catch (e) {} try { ch9State(); } catch (e) {}
  }));
  function syncSound() { document.querySelectorAll('.sound-toggle').forEach(b => { b.textContent = AudioSys.enabled ? '🔊' : '🔇'; }); }
  function toggleSound() { AudioSys.toggle(); video.muted = !AudioSys.enabled; if (window.HHud && HHud.ready) HHud.muteCut(!AudioSys.enabled); syncSound(); }
  document.querySelectorAll('.sound-toggle').forEach(b => b.addEventListener('click', toggleSound));
  // fullscreen (hidden where the browser has none, e.g. iPhone Safari)
  const fsEl = document.documentElement, fsReq = fsEl.requestFullscreen || fsEl.webkitRequestFullscreen;
  if (!fsReq) $('btnFull').hidden = true;
  $('btnFull').addEventListener('click', () => {
    const cur = document.fullscreenElement || document.webkitFullscreenElement;
    try { const r = cur ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : fsReq.call(fsEl); if (r && r.catch) r.catch(() => {}); } catch (e) {}
  });

  /* ---------- title: the chapter strip ----------
     There are more chapter cards than the stage is wide, so the row scrolls sideways. The mouse wheel anywhere on the title, a drag (mouse or
     finger), the two arrow buttons, Tab and the arrow keys all move it. It rests on stops that show whole cards, centred, and opens on the newest
     chapter (back from a chapter: on the one just played). p is how far it is scrolled from chapter 1, in stage px: the same number in Hebrew,
     where the row runs right to left, and in English. */
  const Strip = (function () {
    const el = $('chStrip'), tEl = $('title'), bL = $('chLeft'), bR = $('chRight');
    const none = { restore() {}, home() {}, relayout() {}, pos() { return 0; }, focus(b) { const c = b || $('btnStart'); if (c) c.focus(); } };
    if (!el || !tEl) return none;
    let stops = [0], leads = [], max = 0, W = 0, inset = 0, cw = 0, mem = 0, at = null, anim = null, tgt = 0, drag = null, eat = false, wAcc = 0, wT = 0, wHold = 0, setT = -1e9, idle = 0, eL = null, eR = null;
    const rtl = () => getComputedStyle(el).direction === 'rtl';
    const cards = () => Array.from(el.querySelectorAll('.chapter')).filter(c => !c.hidden);
    const kpx = () => (el.offsetWidth && el.getBoundingClientRect().width / el.offsetWidth) || 1;   // screen px per stage px (the stage is scaled to the window)
    const still = () => { try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
    // A right-to-left scroller counts scrollLeft in one of three ways, by browser age: 0 at the start and negative from there (today's rule),
    // 0 at the start and positive, or 0 at the far left. Asked once of a throwaway box, so p means the same everywhere.
    let kind = '';
    function rtlKind() {
      if (kind) return kind;
      kind = 'neg';
      try {
        const d = document.createElement('div'), c = document.createElement('div');
        d.dir = 'rtl'; d.style.cssText = 'position:absolute;top:-9999px;left:0;width:10px;height:1px;overflow:scroll;visibility:hidden';
        c.style.cssText = 'width:30px;height:1px'; d.appendChild(c); document.body.appendChild(d);
        if (d.scrollLeft > 0) kind = 'left'; else { d.scrollLeft = 1; kind = d.scrollLeft === 0 ? 'neg' : 'pos'; }
        document.body.removeChild(d);
      } catch (e) {}
      return kind;
    }
    const full = () => Math.max(0, el.scrollWidth - el.clientWidth);
    const getP = () => { const v = el.scrollLeft; if (!rtl()) return v; const k = rtlKind(); return k === 'left' ? full() - v : Math.abs(v); };
    const putP = p => { if (!rtl()) { el.scrollLeft = p; return; } const k = rtlKind(); el.scrollLeft = k === 'left' ? full() - p : k === 'pos' ? p : -p; };
    // the arrows and the edge fades: only on a side that has more cards
    function edges() {
      const p = getP(), back = p > 3, fwd = p < max - 3, r = rtl(), L = r ? fwd : back, R = r ? back : fwd;
      if (L !== eL) { eL = L; if (bL) bL.hidden = !L; el.style.setProperty('--fl', L ? '56px' : '0px'); }
      if (R !== eR) { eR = R; if (bR) bR.hidden = !R; el.style.setProperty('--fr', R ? '56px' : '0px'); }
    }
    function setP(p) { p = Math.max(0, Math.min(max, p)); mem = p; setT = performance.now(); putP(p); edges(); }
    // the row's measures, and the stops: at each one a whole number of cards sits centred in the stage (at the two ends: against the side margin)
    function measure() {
      const cs = cards(); W = el.clientWidth; max = Math.max(0, el.scrollWidth - W); stops = [0]; leads = []; inset = 0; cw = 0;
      if (!W || !cs.length) { max = 0; return false; }
      const r = rtl(), R = el.getBoundingClientRect(), s = kpx(), p = getP();
      // from the row's first edge to the card's. (Taken at the card's middle: a card under the mouse or with the keys is drawn larger about its middle.)
      const lead = c => { const q = c.getBoundingClientRect(), m = (q.left + q.right) / 2; return (r ? R.right - m : m - R.left) / s + p - c.offsetWidth / 2; };
      leads = cs.map(lead); cw = cs[0].offsetWidth; inset = leads[0];
      if (max <= 8) { max = max < 1 ? 0 : max; return true; }
      const pitch = cs.length > 1 ? leads[1] - leads[0] : cw, gap = pitch - cw;
      const n = Math.max(1, Math.floor((W - 2 * inset + gap + 0.5) / pitch)), c0 = (W - (n * pitch - gap)) / 2;
      for (let i = 1; i < cs.length; i++) { const v = Math.min(max, Math.max(0, leads[i] - c0)); if (v - stops[stops.length - 1] > 8) stops.push(v); }
      if (max - stops[stops.length - 1] > 8) stops.push(max); else if (stops.length > 1) stops[stops.length - 1] = max;
      return true;
    }
    const nearest = p => { let b = 0; for (let i = 1; i < stops.length; i++) if (Math.abs(stops[i] - p) < Math.abs(stops[b] - p)) b = i; return b; };
    function go(p, instant) {
      p = Math.max(0, Math.min(max, p)); tgt = p;
      if (anim) { cancelAnimationFrame(anim.id); anim = null; }
      const from = getP(), d = p - from;
      if (instant || Math.abs(d) < 1 || still()) { setP(p); return; }
      const t0 = performance.now(), dur = Math.min(420, 170 + Math.abs(d) * 0.55), a = { id: 0 };
      const tick = now => { if (anim !== a) return; const u = Math.min(1, Math.max(0, (now - t0) / dur)); setP(from + d * (1 - Math.pow(1 - u, 3))); if (u < 1) a.id = requestAnimationFrame(tick); else anim = null; };
      anim = a; a.id = requestAnimationFrame(tick);
    }
    // one stop on: dir 1 toward the newest chapter, -1 toward chapter 1
    function step(dir) {
      const p = anim ? tgt : getP(); let v = p;
      if (dir > 0) { v = max; for (const sp of stops) if (sp > p + 4) { v = sp; break; } } else { v = 0; for (const sp of stops) if (sp < p - 4) v = sp; }
      go(v);
    }
    // bring a card whole into view: the stop that shows it and is nearest to where the strip is
    function reveal(card, instant) {
      const i = cards().indexOf(card); if (i < 0 || !W || leads.length <= i) return;
      const l = leads[i], cur = anim ? tgt : getP(); let best = -1, bd = 1e9;
      for (const sp of stops) if (l - sp >= inset - 2 && l + cw - sp <= W - inset + 2) { const d = Math.abs(sp - cur); if (d < bd) { bd = d; best = sp; } }
      go(best >= 0 ? best : l - (W - cw) / 2, instant);
    }
    const newest = () => { const cs = cards(); return cs[cs.length - 1] || null; };
    const homeCard = () => (at && cards().indexOf(at) >= 0 ? at : newest());
    function labels() { try { if (bL) bL.setAttribute('aria-label', t('ch_l')); if (bR) bR.setAttribute('aria-label', t('ch_r')); } catch (e) {} }

    // the wheel, anywhere on the title: down (or a sideways push toward the later chapters) goes on, up goes back; one notch is one stop
    tEl.addEventListener('wheel', e => {
      if (max <= 8 || e.ctrlKey) return;                 // (Ctrl + wheel is the browser's zoom)
      e.preventDefault();
      const now = performance.now(), unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? W : 1, dx = e.deltaX * unit, dy = e.deltaY * unit;
      const d = Math.abs(dx) > Math.abs(dy) ? dx * (rtl() ? -1 : 1) : dy;
      if (now - wT > 260) wAcc = 0; wT = now;
      if (now < wHold) return;                           // (a trackpad sends a long stream for one push: a stop for each 40 px of it, and a pause after each)
      wAcc += d;
      if (Math.abs(wAcc) >= 40) { step(wAcc > 0 ? 1 : -1); wHold = now + (Math.abs(d) >= 80 ? 60 : 170); wAcc = 0; }
    }, { passive: false });

    // a drag with the mouse or a finger: the strip follows, and on release goes to the stop nearest to where the throw would carry it
    el.addEventListener('pointerdown', e => {
      if (max <= 8 || (e.pointerType === 'mouse' && e.button !== 0)) return;
      drag = { id: e.pointerId, x0: e.clientX, p0: anim ? tgt : getP(), on: false, vx: 0, lx: e.clientX, lt: performance.now() }; eat = false;
    });
    window.addEventListener('pointermove', e => {
      const d = drag; if (!d || e.pointerId !== d.id) return;
      if (e.pointerType === 'mouse' && !(e.buttons & 1)) { drop(e); return; }   // (the button's release was lost outside the window)
      const dx = e.clientX - d.x0;
      if (!d.on) {
        if (Math.abs(dx) < 8) return;
        d.on = true; d.x0 = e.clientX; d.p0 = getP(); if (anim) { cancelAnimationFrame(anim.id); anim = null; }
        el.classList.add('dragging'); try { el.setPointerCapture(d.id); } catch (err) {}
        return;
      }
      const now = performance.now(), dt = Math.max(1, now - d.lt); d.vx = 0.6 * d.vx + 0.4 * (e.clientX - d.lx) / dt; d.lx = e.clientX; d.lt = now;
      setP(d.p0 + (rtl() ? 1 : -1) * dx / kpx());
    });
    const drop = e => {
      const d = drag; if (!d || (e && e.pointerId !== d.id)) return;
      drag = null; el.classList.remove('dragging'); try { el.releasePointerCapture(d.id); } catch (err) {}
      if (!d.on) return;
      eat = true; setTimeout(() => { eat = false; }, 80);                  // the release of a drag is not a press on the card under it
      const v = performance.now() - d.lt > 90 ? 0 : d.vx, p = getP() + (rtl() ? 1 : -1) * v * 170 / kpx();
      go(stops[nearest(p)]);
    };
    window.addEventListener('pointerup', drop); window.addEventListener('pointercancel', drop);
    el.addEventListener('click', e => {
      if (eat) { e.preventDefault(); e.stopPropagation(); eat = false; return; }
      const c = e.target && e.target.closest ? e.target.closest('.chapter') : null; if (c) at = c;       // the chapter that is being opened: the strip comes back to it
    }, true);
    el.addEventListener('dragstart', e => e.preventDefault());
    // the arrow buttons (mouse helpers: they never take the keys away from a card)
    const arrow = (b, physLeft) => { if (!b) return;
      b.addEventListener('mousedown', e => e.preventDefault());
      b.addEventListener('click', () => { AudioSys.sfx('click'); step(physLeft === rtl() ? 1 : -1); }); };
    arrow(bL, true); arrow(bR, false);
    // Tab onto a card that is out of view brings it in; so does anything else that scrolls the strip from outside (it then settles on a stop)
    el.addEventListener('focusin', e => { const c = e.target && e.target.closest ? e.target.closest('.chapter') : null; if (c && !drag && W) reveal(c); });
    el.addEventListener('scroll', () => {
      edges(); if (drag || anim || performance.now() - setT < 120) return;
      mem = getP(); clearTimeout(idle); idle = setTimeout(() => { if (!drag && !anim && !tEl.hidden && W) go(stops[nearest(getP())]); }, 160);
    }, { passive: true });
    // the arrow keys walk the cards (left is the next chapter in Hebrew, the previous one in English)
    window.addEventListener('keydown', e => {
      if (tEl.hidden || (e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') || e.altKey || e.ctrlKey || e.metaKey) return;
      const cs = cards(), a = document.activeElement; if (!cs.length) return;
      let i = cs.indexOf(a && a.closest ? a.closest('.chapter') : null);
      if (i < 0 && a && a !== document.body && a !== document.documentElement && tEl.contains(a)) return;   // on another button of the title: not ours
      const dir = (e.code === 'ArrowLeft') === rtl() ? 1 : -1;
      const c = i < 0 ? homeCard() : cs[Math.max(0, Math.min(cs.length - 1, i + dir))];
      if (c) { try { c.focus({ preventScroll: true }); } catch (err) { c.focus(); } reveal(c); }
    });
    labels();
    return {
      // the title is shown again: the strip is where it was left
      restore() { if (!measure()) return; go(stops[nearest(Math.min(mem, max))], true); edges(); },
      // back at the title from a chapter (or the first time): on the chapter just played, else the newest
      home() { if (!measure()) return; const c = homeCard(); if (c) reveal(c, true); edges(); },
      // a new window size or language: the same cards stay in view
      relayout(p) { labels(); if (tEl.hidden) { if (p !== undefined) mem = p; return; } const f = p !== undefined ? p : (anim ? tgt : mem); if (anim) { cancelAnimationFrame(anim.id); anim = null; } eL = eR = null; if (!measure()) return; go(stops[nearest(Math.min(f, max))], true); edges(); },
      pos() { return anim ? tgt : mem; },
      // give a card the keys (the home card by default) and bring it into view
      focus(b) { const c = b || homeCard(); if (!c) return; if (b) at = b; try { c.focus({ preventScroll: true }); } catch (e) { c.focus(); } if (measure()) reveal(c, true); },
      debug() { return { stops: stops.slice(), max, W, inset, cw, p: getP(), mem, tgt, anim: !!anim, at: at && at.id, rtl: rtl(), kind: rtl() ? rtlKind() : 'ltr' }; },
    };
  })();

  function startGame() {
    AudioSys.init(); AudioSys.resume(); AudioSys.sfx('select');
    show(null); $('hud').hidden = false;
    G.newRun(); weaponSig = ''; spReadyShown = false;
    AudioSys.startMusic(); AudioSys.setMusicVolume(0.42);
    canvas.focus && canvas.focus();
  }

  /* ---------- level up ---------- */
  let cardsAt = 0, currentChoices = [];
  G.levelUpCb = (choices) => {
    currentChoices = choices; cardsAt = performance.now();
    const p = G.player;
    const box = $('cards'); box.innerHTML = '';
    choices.forEach((c, i) => {
      const isW = c.kind === 'weapon', def = isW ? WEAPONS[c.id] : PASSIVES[c.id];
      const txt = isW ? I18N[LANG].weapons[c.id] : I18N[LANG].passives[c.id];
      const isNew = c.lvl === 1;
      const el = document.createElement('button');
      el.className = 'card' + (isNew && isW ? ' new' : '');
      el.type = 'button';
      el.innerHTML = `<div class="ico">${def.icon}</div>
        <div class="lvl ${isNew && isW ? 'new' : ''}">${isNew && isW ? t('newWeapon') : (c.lvl >= def.max ? t('max') : t('lvl', { n: c.lvl }))}</div>
        <h3></h3><p></p><kbd>${i + 1}</kbd>`;
      el.querySelector('h3').textContent = txt[0];
      el.querySelector('p').textContent = (isW && !isNew) ? txt[2] : txt[1];
      // a passive that completes an evolution pair gets a hint
      if (!isW) { const w = p.weapons.find(x => !x.evo && EVOLVE[x.id] === c.id); if (w) { const h = document.createElement('div'); h.className = 'evo'; h.textContent = t('evoHint', { name: I18N[LANG].weapons[w.id][0] }); el.querySelector('p').after(h); } }
      el.addEventListener('click', () => pickCard(i));
      box.appendChild(el);
    });
    overlay('levelup', true);
    AudioSys.setMusicVolume(0.2);
    setTimeout(() => { const f = box.querySelector('.card'); if (f) f.focus(); }, 380);
  };
  function pickCard(i) {
    if (G.state !== 'levelup' || performance.now() - cardsAt < 350 || !currentChoices[i]) return;
    G.applyUpgrade(currentChoices[i]); currentChoices = [];
    overlay('levelup', false); AudioSys.setMusicVolume(0.42);
    // further queued level-ups fire from G.update on the next frame
  }

  /* ---------- pause ---------- */
  function pause() {
    if (window.Heist && Heist.active) { Heist.pause(); return; }
    if (G.state !== 'playing') return;
    G.state = 'paused'; overlay('pause', true); AudioSys.setMusicVolume(0.15);
    $('pauseStats').innerHTML = statsHTML();
    $('btnResume').focus();
  }
  function resume() { if (window.Heist && Heist.active) { Heist.resume(); return; } if (G.state !== 'paused') return; AudioSys.resume(); G.state = 'playing'; overlay('pause', false); AudioSys.setMusicVolume(0.42); }
  $('btnResume').addEventListener('click', resume);
  $('btnQuit').addEventListener('click', () => { overlay('pause', false); if (window.Heist && Heist.active) { Heist.quit(); return; } goTitle(); });
  $('btnPause').addEventListener('click', () => { $('btnPause').blur(); pause(); });
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); AudioSys.suspend(); } else AudioSys.resume(); });
  // iOS can leave the audio context 'interrupted' (calls, lock screen): wake it on the next touch or key
  ['pointerdown', 'keydown', 'touchend'].forEach(ev => window.addEventListener(ev, () => AudioSys.resume(), true));

  /* ---------- game over / victory ---------- */
  function fmtTime(s) { s = Math.floor(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  function statsHTML() {
    const p = G.player, rows = [
      [t('s_score'), G.score.toLocaleString()], [t('s_wave'), G.wave], [t('s_kills'), G.kills.toLocaleString()], [t('s_time'), fmtTime(G.runTime)],
      [t('s_level'), p ? p.level : 1], [t('s_combo'), G.maxCombo], [t('s_dmg'), G.dmgDealt.toLocaleString()],
    ];
    return rows.map(r => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('');
  }
  G.overCb = (won) => {
    overlay('levelup', false);
    $('overTitle').textContent = won ? t('victory') : t('gameover');
    $('overText').textContent = won ? t('victoryText') : t('gameoverText');
    $('overStats').innerHTML = statsHTML();
    let isBest = false;
    if (G.score > best) { best = G.score; isBest = true; try { localStorage.setItem('kotc_best', String(best)); } catch (e) {} }
    $('overBest').textContent = isBest ? t('newBest') : t('best', { n: best.toLocaleString() });
    $('btnEndless').hidden = !won;
    overlay('over', true); $('hud').hidden = true;
    AudioSys.setMusicVolume(0.2);
    setTimeout(() => (won ? $('btnEndless') : $('btnAgain')).focus(), 100);
  };
  $('btnAgain').addEventListener('click', () => { overlay('over', false); startGame(); });
  $('btnMenu').addEventListener('click', () => { overlay('over', false); goTitle(); });
  $('btnEndless').addEventListener('click', () => {
    overlay('over', false); $('hud').hidden = false; AudioSys.setMusicVolume(0.42);
    G.state = 'playing'; G.endless = true; G.nextWave();
  });

  /* ---------- HUD ---------- */
  let annT = null, weaponSig = '', spReadyShown = false, last = {};
  G.announceCb = (txt, color) => {
    const a = $('announce'); a.textContent = txt; a.style.color = color || '#fff';
    a.classList.remove('show'); void a.offsetWidth; a.classList.add('show');
    clearTimeout(annT); annT = setTimeout(() => a.classList.remove('show'), 1700);
  };
  function setIf(id, prop, val) { const k = id + prop; if (last[k] === val) return; last[k] = val; if (prop === 'text') $(id).textContent = val; else $(id).style[prop] = val; }
  function hud() {
    const p = G.player; if (!p) return;
    if (last.touch !== Input.touchMode) { last.touch = Input.touchMode; $('hud').classList.toggle('touch', Input.touchMode); stage.classList.toggle('touch', Input.touchMode); }
    setIf('hpFill', 'transform', `scaleX(${Math.max(0, p.hp / p.maxhp).toFixed(3)})`);
    setIf('hpText', 'text', `${Math.ceil(p.hp)} / ${p.maxhp}`);
    setIf('xpFill', 'transform', `scaleX(${Math.min(1, p.xp / p.xpNext).toFixed(3)})`);
    setIf('xpText', 'text', t('lvl', { n: p.level }));
    setIf('dashFill', 'transform', `scaleX(${(1 - p.dashCd / p.dashCdMax).toFixed(2)})`);
    setIf('spFill', 'transform', `scaleX(${p.special.toFixed(3)})`);
    const ready = p.special >= 1;
    document.querySelector('.meter.special').classList.toggle('ready', ready);
    if (ready && !spReadyShown) { spReadyShown = true; G.announce(t('specialReady'), '#ffd23f'); AudioSys.sfx('select'); }
    if (!ready) spReadyShown = false;
    setIf('waveText', 'text', G.endless ? t('endless', { n: G.wave }) : t('wave', { n: G.wave }) + ' / 15');
    const wd = G.waveDef;
    setIf('waveTimer', 'text', G.intermission > 0 ? '✓' : wd && isFinite(wd.duration) ? fmtTime(Math.max(0, wd.duration - G.waveT)) : '☠');
    setIf('scoreText', 'text', G.score.toLocaleString());
    setIf('comboText', 'text', G.combo >= 5 ? t('combo', { n: G.combo }) : '');
    if (G.boss) {
      $('bossBar').hidden = false;
      setIf('bossName', 'text', I18N[LANG].enemies[G.boss.type]);
      setIf('bossFill', 'transform', `scaleX(${Math.max(0, G.boss.hp / G.boss.maxhp).toFixed(3)})`);
    } else $('bossBar').hidden = true;
    const sig = LANG + p.weapons.map(w => w.id + w.lvl + (w.evo ? '*' : '')).join() + '|' + Object.entries(p.passives).map(e => e.join('')).join();
    if (sig !== weaponSig) {
      weaponSig = sig;
      const row = $('weaponsRow'); row.innerHTML = '';
      p.weapons.forEach(w => { const d = document.createElement('div'); d.className = 'w' + (w.evo ? ' evo' : ''); d.innerHTML = `${WEAPONS[w.id].icon}<b>${w.evo ? '★' : w.lvl}</b>`; row.appendChild(d); });
      Object.entries(p.passives).forEach(([id, l]) => { const d = document.createElement('div'); d.className = 'w'; d.style.opacity = '.75'; d.innerHTML = `${PASSIVES[id].icon}<b>${l}</b>`; row.appendChild(d); });
    }
  }

  /* ---------- loop ---------- */
  let prev = performance.now();
  const splashEl = $('splash'), introEl = $('intro'), titleEl = $('title'), howEl = $('howto'), lvEl = $('levelup'), overEl = $('over');
  function frame(now) {
    requestAnimationFrame(frame); // scheduled first: one bad frame can never stop the loop
    try {
      const real = Math.min(0.05, (now - prev) / 1000); prev = now;
      // global keys
      if (Input.wasPressed('Escape') || Input.wasPressed('KeyP')) {
        if (G.state === 'playing') pause(); else if (G.state === 'paused') resume();
        else if (!introEl.hidden) goTitle(); else if (!howEl.hidden) closeHow(); else if (!$('crewpick').hidden) closeCrewPick();
      }
      if (Input.wasPressed('KeyM')) toggleSound();
      if (window.Heist && Heist.active) { Heist.frame(real, now); return; } // chapter 2 runs its own renderer
      if (G.state === 'levelup') { ['Digit1', 'Digit2', 'Digit3'].forEach((k, i) => { if (Input.wasPressed(k)) pickCard(i); }); }
      if (G.state === 'title' && !titleEl.hidden && Input.wasPressed('Enter')) startGame();

      FX.update(real);
      if (G.state === 'playing' || (G.state === 'over' && !G.won && FX.slow > 0)) {
        // (after death the world keeps moving in slow motion for a moment)
        const dt = real * FX.timeScale();
        if (dt > 0) G.update(dt);
      } else if (G.state === 'over' || G.state === 'title') {
        G.time += real;
        for (const s of G.smokeLayer) { s.x += s.vx * real; s.y += s.vy * real; if (s.y < -s.r) { s.y = 720 + s.r; } }
      }
      // skip drawing when the canvas is covered (splash/intro) or frozen under a blurred overlay
      const covered = !splashEl.hidden || !introEl.hidden;
      const frozen = !lvEl.hidden || G.state === 'paused' || (!overEl.hidden && FX.slow <= 0 && G.time - G.overAt > 0.35); // let the death fall finish first
      if (!covered && !(frozen && drewFrozen)) G.draw(now / 1000);
      drewFrozen = frozen && !covered;
      hud();
    } catch (err) { console.error(err); }
    finally { Input.endFrame(); }
  }

  /* ---------- boot ---------- */
  G.init(canvas);
  Input.init(stage, canvas);
  applyLang();
  syncSound();
  fit();
  window.addEventListener('resize', fit);
  show('splash');
  setTimeout(() => $('btnSplash').focus(), 50);
  if (document.fonts && document.fonts.load) { document.fonts.load('400 40px "Secular One"'); document.fonts.load('900 20px Rubik'); }
  requestAnimationFrame(t0 => { prev = t0; requestAnimationFrame(frame); });

  // debug hook for automated playtests
  window.__KOTC = { G, Input, AudioSys, FX, startGame, goTitle, Strip };
})();
