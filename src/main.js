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
  }
  let drewFrozen = false;

  function show(name) { screens.forEach(s => { $(s).hidden = s !== name; }); }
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
    show('title'); $('hud').hidden = true; try { ch5State(); } catch (e) {} try { ch6State(); } catch (e) {} try { ch7State(); } catch (e) {}
    $('bestLine').textContent = best ? t('best', { n: best.toLocaleString() }) : '';
    AudioSys.setIntensity(0, false); AudioSys.startMusic(); AudioSys.setMusicVolume(0.42);
    setTimeout(() => $('btnStart').focus(), 50);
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
  function closeCrewPick() { AudioSys.sfx('click'); show('title'); $('btnCrew').focus(); }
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
  // chapter 7's card: NEW until it was finished; a chapter left half-way shows where "continue" picks it up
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
    if (window.HMission && HMission.story === 'crew7' && window.HCrewStory7 && HCrewStory7.active && HCrewStory7.pauseStats) return HCrewStory7.pauseStats(); // chapter 7
    if (window.HMission && HMission.story === 'crew4' && window.HCrewStory4 && HCrewStory4.active && HCrewStory4.pauseStats) return HCrewStory4.pauseStats(); // chapter 3, mission 4
    const m = window.HMission || {}, s = m.stats || { t0: 0, maxWanted: 0 };
    const rows = [[t('h_s_take'), '$' + (m.money || 0).toLocaleString('en-US')], [t('s_time'), fmtTime(Math.max(0, (Heist.time || 0) - (s.t0 || 0)))], [t('h_s_stars'), '★'.repeat(Math.max(HAI.wanted, s.maxWanted || 0)) || '—']];
    return rows.map(r => `<div><span>${r[0]}</span><b dir="ltr">${r[1]}</b></div>`).join('');
  }
  $('btnHow').addEventListener('click', () => { AudioSys.sfx('click'); show('howto'); $('btnHowBack').focus(); });
  function closeHow() { AudioSys.sfx('click'); show('title'); $('btnHow').focus(); }
  $('btnHowBack').addEventListener('click', closeHow);
  document.querySelectorAll('.lang-toggle').forEach(b => b.addEventListener('click', () => {
    AudioSys.sfx('click'); setLang(LANG === 'he' ? 'en' : 'he');
    $('bestLine').textContent = best ? t('best', { n: best.toLocaleString() }) : '';
    crewPickState(); try { ch5State(); } catch (e) {} try { ch6State(); } catch (e) {} try { ch7State(); } catch (e) {}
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
  window.__KOTC = { G, Input, AudioSys, FX, startGame, goTitle };
})();
