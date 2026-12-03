/* Chapter 4 "THE BATTLE OF KATZIR": the battle HUD. MULTI_SPEC.md section E.
   MHud.init(ctx) -> hud (= ctx.hud). Own DOM under HHud.el (.mh-root); hides the street HUD pieces while it lives.
   hud = { objective(text, sub), wave(n, name), boss(name, k | null, charge?), town(k | false), say(who, text, dur), gadgetGet(id),
           allies(list), score(n), show(on), pop(text, color), update(dt), draw(camera), dispose() }
   Reads the hero every frame (hp / energy / fuel / ult / heat / locks / aim) and listens to the kernel's events for
   hit markers, damage direction, parries. The reticle layer is one 1280x720 canvas; everything else is DOM that is
   only touched when a value changes. On touch the gadget slots become buttons that write key codes into Input.keys. */
const MHud = (() => {
  'use strict';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const ACCENT = { ido: '#4da3ff', titan: '#b48cff', king: '#ffd23f', striker: '#5cf2a8', captain: '#ff5a6e', blaze: '#ff9a3c', astro: '#e8f4ff', ceo: '#c9b89a', big: '#9fe8ff' };
  const GADGETS = ['pulse', 'boots', 'shield', 'missiles', 'beam'];
  const GCOL = { pulse: '#4da3ff', boots: '#8fd4ff', shield: '#6fd8ff', missiles: '#ffb060', beam: '#b48cff', jump: '#ffffff', dash: '#ffd23f' };
  const ICON = {
    pulse: '<circle cx="12" cy="12" r="3.4" fill="currentColor" stroke="none"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4M5.3 5.3l2.8 2.8M15.9 15.9l2.8 2.8M5.3 18.7l2.8-2.8M15.9 8.1l2.8-2.8"/>',
    boots: '<path d="M8 2.5h5.2v8.3l5.3 2.6v3.1H8z" fill="currentColor" stroke="none"/><path d="M9.4 18.6l1.3 3.4 1.3-3.4M13.9 18.6l1.3 3.4 1.3-3.4"/>',
    shield: '<path d="M12 2.3l8 3v6.2c0 4.9-3.3 8.6-8 10.4-4.7-1.8-8-5.5-8-10.4V5.3z"/><path d="M12 7.2l3.9 2.2v4.4L12 16l-3.9-2.2V9.4z" fill="currentColor" stroke="none" opacity=".75"/>',
    missiles: '<path d="M12 2l2.6 4.2v8.6H9.4V6.2z" fill="currentColor" stroke="none"/><path d="M9.4 14.8l-2.2 3.4h9.6l-2.2-3.4M12 18.6v3M5 8.5l1.4 2.4V16H3.6v-5.1zM19 8.5l1.4 2.4V16h-2.8v-5.1z"/>',
    beam: '<path d="M2.5 12h3.2"/><path d="M6.4 8.6L21.5 4v16L6.4 15.4z" fill="currentColor" stroke="none"/><path d="M9 12h10" stroke="#0b0f1e" stroke-width="1.6"/>',
    jump: '<path d="M5 13.5l7-8 7 8M5 20l7-8 7 8"/>',
    dash: '<path d="M4 6l7 6-7 6M12.5 6l7 6-7 6"/>',
  };
  const svg = (id) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[id] + '</svg>';

  if (typeof I18N !== 'undefined') {
    Object.assign(I18N.he, {
      mh_g_pulse: 'כפפת פולס', mh_g_boots: 'מגפי סילון', mh_g_shield: 'מגן אנרגיה', mh_g_missiles: 'טילי נחיל', mh_g_beam: 'מגה־קרן',
      mh_h_pulse: 'מחזיקים קליק שמאלי ויורים. התחממה? נותנים לה לנשום שנייה.', mh_ht_pulse: 'מכוונים עם האגודל הימני על חללית — והכפפה יורה לבד.',
      mh_h_boots: 'עוד קפיצה באוויר = סילון. ממשיכים להחזיק רווח ומרחפים, עד שנגמר הדלק.', mh_ht_boots: 'עוד לחיצה באוויר = סילון. ממשיכים להחזיק ומרחפים, עד שנגמר הדלק.',
      mh_h_shield: 'מחזיקים Q או קליק ימני. מרימים בדיוק ברגע הפגיעה — והירייה חוזרת לשולח.', mh_ht_shield: 'מחזיקים את כפתור המגן. מרימים בדיוק ברגע הפגיעה — והירייה חוזרת לשולח.',
      mh_h_missiles: 'מחזיקים E וצובעים עד 6 מטרות. משחררים — והטילים כבר ימצאו את הדרך.', mh_ht_missiles: 'מחזיקים את כפתור הטילים וצובעים עד 6 מטרות. משחררים — ושיגור.',
      mh_h_beam: 'כל חללית שנופלת טוענת את הקרן. מלאה? לוחצים R ולא מורידים את הכוונת.', mh_ht_beam: 'כל חללית שנופלת טוענת את הקרן. מלאה? לוחצים על הכפתור הסגול ומכוונים.',
      mh_new: 'גאדג׳ט חדש', mh_town: 'קציר', mh_wave: 'גל {n}', mh_score: 'ניקוד', mh_obj: 'משימה', mh_me: 'עידו',
      mh_hot: 'התחממה!', mh_parry: 'הדיפה!', mh_dodge: 'חמקתם!', mh_broken: 'המגן נשבר!', mh_nofuel: 'נגמר הדלק', mh_ult: 'מגה־קרן מוכנה!', mh_ultno: 'הקרן עוד נטענת', mh_lock: 'ננעל ×{n}', mh_fire: 'שיגור!', mh_down: 'עידו נפל!',
      mh_k_click: 'קליק', mh_k_space: 'רווח', mh_k_hold: 'החזק',
      mh_n_ido: 'עידו', mh_n_titan: 'טיטאן', mh_n_king: 'המלך עידו', mh_n_striker: 'עידו החלוץ', mh_n_captain: 'קפטן עידו', mh_n_blaze: 'עידו להבה', mh_n_astro: 'עידו האסטרונאוט', mh_n_ceo: 'עידו המנכ״ל', mh_n_big: 'הגדול',
    });
    Object.assign(I18N.en, {
      mh_g_pulse: 'Pulse Glove', mh_g_boots: 'Jet Boots', mh_g_shield: 'Energy Shield', mh_g_missiles: 'Swarm Missiles', mh_g_beam: 'Mega Beam',
      mh_h_pulse: 'Hold left click to fire. Running hot? Let it breathe for a second.', mh_ht_pulse: 'Aim at a saucer with your right thumb — the glove fires by itself.',
      mh_h_boots: 'Jump again in the air for a jet boost. Keep holding Space to hover until the fuel runs out.', mh_ht_boots: 'Tap again in the air for a jet boost. Keep holding to hover until the fuel runs out.',
      mh_h_shield: 'Hold Q or right click. Raise it right as a shot lands and it flies back to the sender.', mh_ht_shield: 'Hold the shield button. Raise it right as a shot lands and it flies back to the sender.',
      mh_h_missiles: 'Hold E to paint up to 6 targets. Let go — the missiles know the way.', mh_ht_missiles: 'Hold the missile button to paint up to 6 targets. Let go to launch.',
      mh_h_beam: 'Every saucer you drop charges the beam. Full? Press R and keep the reticle on them.', mh_ht_beam: 'Every saucer you drop charges the beam. Full? Hit the violet button and aim.',
      mh_new: 'NEW GADGET', mh_town: 'KATZIR', mh_wave: 'WAVE {n}', mh_score: 'SCORE', mh_obj: 'OBJECTIVE', mh_me: 'IDO',
      mh_hot: 'OVERHEATED!', mh_parry: 'PARRY!', mh_dodge: 'DODGED!', mh_broken: 'SHIELD DOWN!', mh_nofuel: 'OUT OF FUEL', mh_ult: 'MEGA BEAM READY!', mh_ultno: 'Beam still charging', mh_lock: 'LOCK ×{n}', mh_fire: 'LAUNCH!', mh_down: 'IDO IS DOWN!',
      mh_k_click: 'CLICK', mh_k_space: 'SPACE', mh_k_hold: 'HOLD',
      mh_n_ido: 'Ido', mh_n_titan: 'Titan', mh_n_king: 'King Ido', mh_n_striker: 'Striker Ido', mh_n_captain: 'Captain Ido', mh_n_blaze: 'Blaze Ido', mh_n_astro: 'Astro Ido', mh_n_ceo: 'CEO Ido', mh_n_big: 'The Big One',
    });
  }
  const tr = (k, v) => (typeof t === 'function' ? t(k, v) : k), lang = () => (typeof LANG !== 'undefined' ? LANG : 'he');
  const KEYS = { pulse: () => tr('mh_k_click'), boots: () => tr('mh_k_space'), shield: () => 'Q', missiles: () => 'E', beam: () => 'R' };
  const TOUCH = [   // id, key code written into Input.keys, position (px from the bottom-right corner of the cluster), radius
    { id: 'jump', code: 'Space', r: 46, x: 62, y: 62 }, { id: 'dash', code: 'ShiftLeft', r: 34, x: 172, y: 48 },
    { id: 'shield', code: 'KeyQ', r: 38, x: 54, y: 176 }, { id: 'missiles', code: 'KeyE', r: 36, x: 152, y: 148 }, { id: 'beam', code: 'KeyR', r: 38, x: 62, y: 282 },
  ];

  const CSS = `
  #hhud.mh-on .hh-tr, #hhud.mh-on .hh-bl, #hhud.mh-on .hh-obj, #hhud.mh-on .hh-speed { display:none !important; }
  .mh-root { position:absolute; inset:0; pointer-events:none; font-family:var(--body, 'Rubik', sans-serif); color:#fff; --mh:#4da3ff; --mhu:min(var(--u, 1), 1.3); user-select:none; -webkit-user-select:none; }
  .mh-root * { box-sizing:border-box; }
  .mh-vig, .mh-low, .mh-shl { position:absolute; inset:0; opacity:0; }
  .mh-vig { background:radial-gradient(ellipse at center, rgba(255,30,50,0) 52%, rgba(255,30,50,.26) 80%, rgba(200,0,30,.6) 100%); }
  .mh-low { background:radial-gradient(ellipse at center, rgba(255,0,40,0) 64%, rgba(255,0,40,.2) 86%, rgba(230,0,40,.44) 100%); }
  .mh-low.on { animation:mhlow 1.05s ease-in-out infinite; }
  @keyframes mhlow { 0%,100% { opacity:.2; } 50% { opacity:.75; } }
  .mh-shl { background:radial-gradient(ellipse at center, rgba(90,210,255,0) 58%, rgba(90,210,255,.2) 88%, rgba(120,225,255,.42) 100%); transition:opacity .16s; }
  .mh-cv { position:absolute; inset:0; width:100%; height:100%; }
  .mh-hide { display:none !important; }
  .mh-root.mh-off > :not(.mh-sub):not(.mh-card) { display:none !important; }

  .mh-panel { background:linear-gradient(180deg, rgba(14,18,34,.82), rgba(8,10,22,.7)); border:1px solid rgba(160,200,255,.22); box-shadow:0 6px 22px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.07); }
  .mh-bar { position:relative; height:12px; background:rgba(0,0,0,.55); border:1px solid rgba(255,255,255,.28); overflow:hidden; direction:ltr; transform:skewX(-14deg); }
  .mh-bar > i, .mh-bar > u { position:absolute; left:0; top:0; bottom:0; width:100%; transform-origin:left center; }
  .mh-bar > u { background:#fff; opacity:.75; transition:transform .5s ease-out .25s; }
  .mh-bar > i { transition:transform .12s linear; }

  .mh-top { position:absolute; top:12px; left:50%; width:430px; transform:translateX(-50%) scale(var(--mhu)); transform-origin:top center; display:flex; flex-direction:column; align-items:center; gap:6px; }
  .mh-wave { padding:4px 18px 5px; font:400 24px/1 'Bebas Neue', 'Secular One', sans-serif; letter-spacing:1.5px; clip-path:polygon(12px 0, 100% 0, calc(100% - 12px) 100%, 0 100%); display:flex; gap:10px; align-items:baseline; white-space:nowrap; }
  .mh-wave b { color:var(--mh); font-weight:400; } .mh-wave span { font-size:19px; color:#e9eeff; }
  .mh-wave.bump { animation:mhbump .6s cubic-bezier(.2,1.5,.4,1); }
  @keyframes mhbump { 0% { transform:scale(1.5); filter:brightness(2.2); } 100% { transform:none; filter:none; } }
  .mh-town, .mh-boss { width:100%; display:flex; align-items:center; gap:10px; direction:ltr; }
  .mh-town label, .mh-boss label { font:400 21px/1 'Bebas Neue', 'Secular One', sans-serif; letter-spacing:1px; text-shadow:0 2px 3px #000; white-space:nowrap; }
  .mh-town .mh-bar { flex:1; height:13px; } .mh-town .mh-bar > i { background:linear-gradient(90deg, #36d27a, #a8ffcf); }
  .mh-town.mid .mh-bar > i { background:linear-gradient(90deg, #f5a623, #ffe08a); } .mh-town.low .mh-bar > i { background:linear-gradient(90deg, #e2334d, #ff8a7a); }
  .mh-town em { font:400 21px/1 'Bebas Neue', sans-serif; font-style:normal; min-width:46px; text-align:right; text-shadow:0 2px 3px #000; font-variant-numeric:tabular-nums; }
  .mh-town.hit { animation:mhshake .35s linear; }
  @keyframes mhshake { 0%,100% { transform:none; } 20% { transform:translateX(-5px); } 40% { transform:translateX(5px); } 60% { transform:translateX(-3px); } 80% { transform:translateX(3px); } }
  .mh-town svg { width:22px; height:22px; color:#ffb49a; filter:drop-shadow(0 1px 2px #000); flex:none; }
  .mh-boss { margin-top:7px; flex-direction:column; gap:4px; }
  .mh-boss label { color:#ffd9e2; font-size:23px; letter-spacing:3px; text-shadow:0 2px 0 #000, 0 0 12px #ff4d8d; } .mh-boss .mh-bar { width:100%; height:15px; border-color:rgba(255,160,190,.55); }
  .mh-boss .mh-bar > i { background:linear-gradient(90deg, #a03cff, #ff4d8d); }
  .mh-boss .mh-doom { height:7px; width:72%; border-color:rgba(255,200,120,.6); } .mh-boss .mh-doom > i { background:linear-gradient(90deg, #ffb03c, #ff3b3b); }
  .mh-boss .mh-doom.hot { animation:mhblink .28s steps(2) infinite; }

  .mh-obj { position:absolute; top:14px; inset-inline-start:20px; max-width:330px; padding:8px 16px 10px; border-inline-start:4px solid var(--mh); transform:scale(var(--mhu)); transform-origin:top left; }
  [dir="rtl"] .mh-obj { transform-origin:top right; }
  .mh-obj small { display:block; font:400 16px/1 'Bebas Neue', 'Secular One', sans-serif; letter-spacing:2px; color:var(--mh); margin-bottom:4px; }
  .mh-obj p { margin:0; font-size:19px; font-weight:600; line-height:1.25; text-shadow:0 1px 3px #000; }
  .mh-obj em { display:block; margin-top:4px; font-style:normal; font-size:15.5px; font-weight:600; line-height:1.25; color:#b9d4ff; text-shadow:0 1px 3px #000; } .mh-obj em:empty { display:none; }
  .mh-obj.bump { animation:mhobj .7s ease-out; }
  @keyframes mhobj { 0% { background:rgba(77,163,255,.55); } 100% { } }
  .mh-score { position:absolute; top:12px; inset-inline-end:22px; text-align:end; transform:scale(var(--mhu)); transform-origin:top right; }
  [dir="rtl"] .mh-score { transform-origin:top left; }
  .mh-score small { display:block; font:400 15px/1 'Bebas Neue', 'Secular One', sans-serif; letter-spacing:2px; color:#b9c6e6; }
  .mh-score b { font:400 42px/1 'Bebas Neue', Impact, sans-serif; letter-spacing:1px; text-shadow:0 3px 0 rgba(0,0,0,.7), 0 0 16px rgba(77,163,255,.5); font-variant-numeric:tabular-nums; direction:ltr; display:inline-block; }
  .mh-score b.bump { animation:mhbump .3s ease-out; }
  .mh-allies { position:absolute; top:78px; inset-inline-end:22px; display:flex; flex-direction:column; gap:5px; align-items:flex-end; }
  .mh-ally { display:flex; align-items:center; gap:7px; padding:3px 10px 3px 8px; font-size:15px; font-weight:700; border-radius:3px; background:rgba(8,10,22,.6); border:1px solid rgba(255,255,255,.14); }
  .mh-ally i { width:9px; height:9px; transform:rotate(45deg); background:var(--c); box-shadow:0 0 8px var(--c); flex:none; }
  .mh-ally s { width:46px; height:5px; background:rgba(255,255,255,.18); position:relative; text-decoration:none; direction:ltr; }
  .mh-ally s::after { content:''; position:absolute; left:0; top:0; bottom:0; width:calc(var(--k, 1) * 100%); background:var(--c); }
  .mh-ally.down { opacity:.45; } .mh-ally.down span { text-decoration:line-through; }

  .mh-vitals { position:absolute; left:22px; bottom:20px; width:330px; padding:10px 16px 12px 14px; direction:ltr; clip-path:polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 0 100%); transform:scale(var(--u, 1)); transform-origin:bottom left; }
  .mh-vitals h5 { margin:0 0 6px; display:flex; align-items:baseline; justify-content:space-between; font:400 22px/1 'Bebas Neue', 'Secular One', sans-serif; letter-spacing:1.5px; color:var(--mh); }
  .mh-vitals h5 b { font:400 30px/0.8 'Bebas Neue', Impact, sans-serif; color:#fff; font-variant-numeric:tabular-nums; } .mh-vitals h5 b small { font-size:17px; color:#9fb0d8; }
  .mh-vitals.mh-hurt { animation:mhhurt .35s ease-out; } @keyframes mhhurt { 0% { filter:brightness(2.6) saturate(1.8); } 100% { filter:none; } }
  .mh-hp { height:16px; } .mh-hp > i { background:linear-gradient(90deg, #2fd06a, #8dffb8); } .mh-hp.mid > i { background:linear-gradient(90deg, #f5a623, #ffe08a); } .mh-hp.low > i { background:linear-gradient(90deg, #e2334d, #ff8a7a); }
  .mh-row { display:flex; align-items:center; gap:8px; margin-top:7px; } .mh-row svg { width:17px; height:17px; flex:none; } .mh-row .mh-bar { flex:1; height:8px; }
  .mh-en svg { color:#6fd8ff; } .mh-en .mh-bar > i { background:linear-gradient(90deg, #2aa8e8, #9ae9ff); } .mh-en.broken .mh-bar > i { background:#e2334d; } .mh-en.broken svg { color:#ff6a7a; }
  .mh-fu svg { color:#ffd27a; } .mh-fu .mh-bar > i { background:linear-gradient(90deg, #ff9a3c, #ffe08a); }

  .mh-slots { position:absolute; left:50%; bottom:18px; transform:translateX(-50%); display:flex; gap:10px; direction:ltr; }
  .mh-slot { position:relative; width:64px; height:64px; display:flex; align-items:center; justify-content:center; color:var(--c); clip-path:polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px); background:linear-gradient(180deg, rgba(18,24,44,.86), rgba(8,10,22,.78)); }
  .mh-slot::before { content:''; position:absolute; inset:0; border:1px solid rgba(255,255,255,.2); clip-path:inherit; }
  .mh-slot svg { width:34px; height:34px; filter:drop-shadow(0 0 6px var(--c)); position:relative; }
  .mh-slotw kbd { position:absolute; left:50%; top:0; z-index:1; transform:translateX(-50%); font:800 12px/1 var(--body, sans-serif); background:#eef3ff; color:#0b0f1e; border-radius:4px; padding:3px 7px; white-space:nowrap; box-shadow:0 2px 0 rgba(0,0,0,.5); }
  .mh-slotw { position:relative; padding-top:14px; } .mh-slotw.new { animation:mhnew .7s cubic-bezier(.2,1.5,.4,1); }
  @keyframes mhnew { 0% { transform:scale(0) rotate(-20deg); } 100% { transform:none; } }
  .mh-slot .fill { position:absolute; left:0; right:0; bottom:0; height:100%; background:var(--c); opacity:.26; transform-origin:bottom; transform:scaleY(var(--k, 0)); }
  .mh-slot .cd { position:absolute; inset:0; background:conic-gradient(rgba(4,6,14,.82) calc(var(--cd, 0) * 360deg), transparent 0); }
  .mh-slot b { position:absolute; right:4px; bottom:2px; font:400 20px/1 'Bebas Neue', sans-serif; color:#fff; text-shadow:0 1px 2px #000; }
  .mh-slot.act { background:var(--c); color:#0b0f1e; }
  .mh-slot.bad { color:#ff5a6e; animation:mhblink .3s steps(2) infinite; } @keyframes mhblink { 50% { opacity:.45; } }
  .mh-slot.ready { color:#fff; background:linear-gradient(180deg, #7b4dff, #3a1f8a); animation:mhready 1s ease-in-out infinite; }
  @keyframes mhready { 0%,100% { filter:brightness(1); } 50% { filter:brightness(1.7); } }

  .mh-pop { position:absolute; left:50%; top:calc(50% + 62px); transform:translateX(-50%); font:400 30px/1 'Bebas Neue', 'Secular One', sans-serif; letter-spacing:2px; text-shadow:0 2px 0 #000, 0 0 14px currentColor; opacity:0; white-space:nowrap; }
  .mh-pop.show { animation:mhpop .9s ease-out forwards; }
  @keyframes mhpop { 0% { opacity:0; transform:translateX(-50%) scale(1.7); } 14% { opacity:1; transform:translateX(-50%) scale(1); } 70% { opacity:1; } 100% { opacity:0; transform:translateX(-50%) translateY(-10px); } }

  .mh-sub { position:absolute; left:50%; bottom:29%; transform:translateX(-50%) translateY(8px); max-width:700px; width:max-content; padding:9px 22px 11px; text-align:center; opacity:0; transition:opacity .22s, transform .22s; background:linear-gradient(90deg, rgba(6,8,18,0), rgba(6,8,18,.6) 14%, rgba(6,8,18,.6) 86%, rgba(6,8,18,0)); }
  .mh-sub.show { opacity:1; transform:translateX(-50%); }
  .mh-sub b { display:block; font:400 21px/1 'Bebas Neue', 'Secular One', sans-serif; letter-spacing:2px; color:var(--c, #fff); text-shadow:0 0 12px var(--c), 0 2px 2px #000; margin-bottom:3px; }
  .mh-sub span { font-size:25px; font-weight:600; line-height:1.3; text-shadow:0 2px 4px #000, 0 0 2px #000; }

  .mh-card { position:absolute; left:50%; top:118px; transform:translateX(-50%); width:620px; display:flex; align-items:center; gap:18px; padding:16px 22px; opacity:0; visibility:hidden; background:linear-gradient(100deg, rgba(10,14,30,.94), rgba(22,18,52,.92)); border:1px solid var(--c); box-shadow:0 0 0 1px rgba(0,0,0,.6), 0 18px 40px rgba(0,0,0,.55); clip-path:polygon(18px 0, 100% 0, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%, 0 18px); overflow:hidden; }
  .mh-card.show { visibility:visible; animation:mhcard .5s cubic-bezier(.2,1.4,.4,1) forwards; } .mh-card.out { visibility:visible; animation:mhcardo .3s ease-in forwards; }
  @keyframes mhcard { 0% { opacity:0; transform:translateX(-50%) translateY(-30px) scale(.8); } 100% { opacity:1; transform:translateX(-50%); } }
  @keyframes mhcardo { 0% { opacity:1; transform:translateX(-50%); } 100% { opacity:0; transform:translateX(-50%) translateY(-20px) scale(.94); } }
  .mh-card::after { content:''; position:absolute; top:0; bottom:0; width:120px; left:-160px; background:linear-gradient(100deg, transparent, rgba(255,255,255,.28), transparent); animation:mhshine 1.6s ease-in-out .3s 2; }
  @keyframes mhshine { 100% { left:110%; } }
  .mh-card .ic { width:92px; height:92px; flex:none; display:flex; align-items:center; justify-content:center; color:var(--c); background:rgba(255,255,255,.07); border:2px solid var(--c); box-shadow:0 0 22px var(--c), inset 0 0 18px rgba(255,255,255,.12); transform:rotate(45deg); }
  .mh-card .ic svg { width:54px; height:54px; transform:rotate(-45deg); filter:drop-shadow(0 0 10px var(--c)); }
  .mh-card .tx { flex:1; min-width:0; margin-inline-start:10px; } .mh-card small { font:400 18px/1 'Bebas Neue', 'Secular One', sans-serif; letter-spacing:3px; color:var(--c); }
  .mh-card h3 { margin:2px 0 5px; font:400 44px/1 'Bebas Neue', 'Secular One', sans-serif; letter-spacing:1px; text-shadow:0 3px 0 rgba(0,0,0,.6); }
  .mh-card p { margin:0; font-size:18px; font-weight:600; line-height:1.3; color:#dfe6ff; }
  .mh-card kbd { flex:none; font:900 22px/1 var(--body, sans-serif); background:#eef3ff; color:#0b0f1e; border-radius:8px; padding:9px 14px; box-shadow:0 4px 0 rgba(0,0,0,.55); white-space:nowrap; }
  #hhud.touch .mh-card kbd { display:none; }

  .mh-touch { position:absolute; right:0; bottom:0; width:240px; height:340px; transform:scale(min(var(--u, 1), 1.28)); transform-origin:bottom right; display:none; }
  #hhud.touch .mh-touch { display:block; } #hhud.touch .mh-slots { display:none; }
  .mh-tb { position:absolute; margin:0; padding:0; border-radius:50%; border:2px solid var(--c); background:radial-gradient(circle at 35% 30%, rgba(40,52,90,.78), rgba(8,10,22,.7)); color:var(--c); pointer-events:auto; touch-action:none; -webkit-tap-highlight-color:transparent; display:flex; align-items:center; justify-content:center; overflow:hidden; outline:none; }
  .mh-tb svg { width:54%; height:54%; filter:drop-shadow(0 0 5px var(--c)); position:relative; pointer-events:none; }
  .mh-tb .cd { position:absolute; inset:0; background:conic-gradient(rgba(4,6,14,.8) calc(var(--cd, 0) * 360deg), transparent 0); pointer-events:none; }
  .mh-tb .fill { position:absolute; left:0; right:0; bottom:0; height:100%; background:var(--c); opacity:.3; transform-origin:bottom; transform:scaleY(var(--k, 0)); pointer-events:none; }
  .mh-tb.on { background:var(--c); color:#0b0f1e; transform:scale(.93); } .mh-tb.dim { opacity:.5; }
  .mh-tb.ready { background:linear-gradient(180deg, #8a5cff, #3a1f8a); color:#fff; animation:mhready 1s ease-in-out infinite; }
  .mh-tb b { position:absolute; right:16%; bottom:10%; font:400 20px/1 'Bebas Neue', sans-serif; color:#fff; text-shadow:0 1px 2px #000; pointer-events:none; }
  #hhud.touch .mh-vitals h5 { margin-bottom:3px; font-size:18px; } #hhud.touch .mh-vitals h5 b { font-size:24px; } #hhud.touch .mh-row { margin-top:4px; } #hhud.touch .mh-hp { height:13px; } #hhud.touch .mh-row .mh-bar { height:6px; }
  #hhud.touch .mh-vitals { left:50%; bottom:6px; width:290px; padding:5px 13px 7px; transform:translateX(-50%) scale(min(var(--u, 1), 1.2)); transform-origin:bottom center; clip-path:none; }
  #hhud.touch .mh-sub { bottom:30%; max-width:480px; } #hhud.touch .mh-sub span { font-size:calc(22px * var(--mhu)); } #hhud.touch .mh-sub b { font-size:calc(19px * var(--mhu)); }
  #hhud.touch .mh-card { top:calc(64px * var(--mhu) + 20px); transform-origin:top center; } #hhud.touch .mh-card p { font-size:22px; } #hhud.touch .mh-card { width:680px; }
  #hhud.touch .mh-score { display:none; }
  #hhud.touch .mh-top { width:340px; } #hhud.touch .mh-obj { max-width:270px; padding:6px 13px 8px; } #hhud.touch .mh-obj p { font-size:17px; }
  #hhud.touch .mh-allies { flex-direction:row; align-items:center; gap:6px; top:calc(30px + 136px * var(--u, 1)); } #hhud.touch .mh-ally span { display:none; } #hhud.touch .mh-ally { padding:5px 8px; }
  `;

  function init(ctx) {
    if (MHud.hud) MHud.hud.dispose();
    const H = ctx.H, INP = typeof Input !== 'undefined' ? Input : null, host = (window.HHud && HHud.el) || document.getElementById('stage') || document.body;
    if (!document.getElementById('mh-style')) { const st = document.createElement('style'); st.id = 'mh-style'; st.textContent = CSS; document.head.appendChild(st); }
    const root = document.createElement('div'); root.className = 'mh-root';
    const slot = (id) => `<div class="mh-slotw mh-hide" data-g="${id}"><div class="mh-slot" style="--c:${GCOL[id]}">${svg(id)}<i class="fill"></i><i class="cd"></i><b></b></div><kbd></kbd></div>`;
    const tbtn = (b) => `<button type="button" class="mh-tb" data-b="${b.id}" style="--c:${GCOL[b.id]};width:${b.r * 2}px;height:${b.r * 2}px;right:${b.x - b.r}px;bottom:${b.y - b.r}px" aria-label="${b.id}">${svg(b.id)}<i class="fill"></i><i class="cd"></i><b></b></button>`;
    root.innerHTML = `
      <div class="mh-vig"></div><div class="mh-low"></div><div class="mh-shl"></div>
      <canvas class="mh-cv" width="1280" height="720"></canvas>
      <div class="mh-top">
        <div class="mh-wave mh-panel mh-hide"><b></b><span></span></div>
        <div class="mh-town"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l9.5 8h-2.6v9h-4.6v-5.6H9.7V20H5.1v-9H2.5z"/></svg><label></label><div class="mh-bar"><u></u><i></i></div><em></em></div>
        <div class="mh-boss mh-hide"><label></label><div class="mh-bar"><u></u><i></i></div><div class="mh-bar mh-doom mh-hide"><i></i></div></div>
      </div>
      <div class="mh-obj mh-panel mh-hide"><small></small><p></p><em></em></div>
      <div class="mh-score mh-hide"><small></small><b>0</b></div>
      <div class="mh-allies"></div>
      <div class="mh-vitals mh-panel"><h5><span></span><b>100<small> / 100</small></b></h5><div class="mh-bar mh-hp"><u></u><i></i></div>
        <div class="mh-row mh-en mh-hide">${svg('shield')}<div class="mh-bar"><i></i></div></div><div class="mh-row mh-fu mh-hide">${svg('boots')}<div class="mh-bar"><i></i></div></div></div>
      <div class="mh-slots">${GADGETS.map(slot).join('')}</div>
      <div class="mh-pop"></div>
      <div class="mh-sub"><b></b><span></span></div>
      <div class="mh-card"><div class="ic"></div><div class="tx"><small></small><h3></h3><p></p></div><kbd></kbd></div>
      <div class="mh-touch">${TOUCH.map(tbtn).join('')}</div>`;
    host.appendChild(root); if (window.HHud && HHud.el) HHud.el.classList.add('mh-on');
    const $ = (s) => root.querySelector(s), $$ = (s) => Array.from(root.querySelectorAll(s));
    const E = { vig: $('.mh-vig'), low: $('.mh-low'), shl: $('.mh-shl'), cv: $('.mh-cv'), wave: $('.mh-wave'), town: $('.mh-town'), boss: $('.mh-boss'), obj: $('.mh-obj'), score: $('.mh-score'), allies: $('.mh-allies'),
      vit: $('.mh-vitals'), hp: $('.mh-hp'), en: $('.mh-en'), fu: $('.mh-fu'), pop: $('.mh-pop'), sub: $('.mh-sub'), card: $('.mh-card'), touch: $('.mh-touch') };
    const g = E.cv.getContext('2d'), slots = {}, tbs = {}, SK = GADGETS.map((id) => 'slot_' + id);
    $$('.mh-slotw').forEach((w) => { slots[w.dataset.g] = { w, s: w.firstChild, kbd: w.querySelector('kbd'), n: w.querySelector('b'), st: w.firstChild.style }; });
    $$('.mh-tb').forEach((b) => { tbs[b.dataset.b] = { b, n: b.querySelector('b'), st: b.style }; });

    // ---- cached setters: the DOM is written only when a value changes
    const memo = Object.create(null);
    const set = (key, v, fn) => { if (memo[key] !== v) { memo[key] = v; fn(v); } };
    const cls = (key, el, name, on) => set(key, !!on, (o) => el.classList.toggle(name, o));
    const sx = (key, el, k) => set(key, Math.round(clamp(k, 0, 1) * 200) / 200, (o) => { el.style.transform = 'scaleX(' + o + ')'; });
    const restart = (el, name) => { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); };

    // ---- state
    let visible = true, drawn = false, curLang = null, hurtK = 0, hitT = 0, killT = 0, subT = 0, subH = 0.1, subLiftQ = 0, cardT = 0, cardOut = 0, townAuto = true, townK = 1, lastHp = -1, ultWas = false, fuelWas = false;
    let rx = 640, ry = 360, bx = 640, by = 360, bk = 0, recoilK = 0, lastShots = 0, tAnim = 0;
    const cardQ = [], dirs = [], P = { x: 0, y: 0, r: 0, front: false, vx: 0, vy: 0 }, arrows = [null, null, null, null, null], arrowD = [0, 0, 0, 0, 0];
    for (let i = 0; i < 6; i++) dirs.push({ t: 0, x: 0, z: 0, k: 0 });
    let dirI = 0;

    function labels() {
      curLang = lang();
      $('.mh-town label').textContent = tr('mh_town'); $('.mh-obj small').textContent = tr('mh_obj'); $('.mh-score small').textContent = tr('mh_score'); $('.mh-vitals h5 span').textContent = tr('mh_me');
      for (const id of GADGETS) slots[id].kbd.textContent = KEYS[id]();
      if (memo.waveN !== undefined) $('.mh-wave b').textContent = tr('mh_wave', { n: memo.waveN });
    }
    labels();

    // ---- kernel events
    const L = [];
    const on = (evt, fn) => { L.push([evt, ctx.on(evt, fn)]); };
    on('hurt', (e, dmg, inf) => {
      const h = ctx.hero;
      if (e === h) { hurtK = Math.min(1, hurtK + 0.35 + dmg * 0.02); const s = inf && inf.src && inf.src.x !== undefined ? inf.src : inf && inf.x !== undefined ? inf : null; if (s) { const d = dirs[dirI = (dirI + 1) % dirs.length]; d.t = 1; d.x = s.x; d.z = s.z; d.k = clamp(dmg / 20, 0.5, 1); } }
      else if (e && e.team === 'bad' && inf && inf.src === h) hitT = 0.16;
    });
    on('kill', (e, inf) => { if (e && e.team === 'bad' && inf && inf.src === ctx.hero) killT = 0.4; });
    on('parry', () => hud.pop(tr('mh_parry'), '#bdf3ff'));
    on('dodge', () => hud.pop(tr('mh_dodge'), '#ffd23f'));
    on('overheat', () => hud.pop(tr('mh_hot'), '#ff8a3c'));
    on('shieldBreak', () => hud.pop(tr('mh_broken'), '#ff5a6e'));
    on('ultNotReady', () => hud.pop(tr('mh_ultno'), '#b9a4ff'));
    on('missiles', () => hud.pop(tr('mh_fire'), '#ffc94d'));
    on('heroDown', () => hud.pop(tr('mh_down'), '#ff5a6e'));
    on('townHit', () => { if (townAuto) restart(E.town, 'hit'); });

    // ---- touch buttons: the same key codes the keyboard uses
    const held = Object.create(null), tl = [];
    for (const b of TOUCH) {
      const el = tbs[b.id].b;
      const down = (e) => { e.preventDefault(); if (INP) { INP.keys.add(b.code); INP.pressed.add(b.code); } held[b.id] = true; el.classList.add('on'); try { el.setPointerCapture(e.pointerId); } catch (err) { /* synthetic */ } };
      const up = () => { if (!held[b.id]) return; held[b.id] = false; if (INP) INP.keys.delete(b.code); el.classList.remove('on'); };
      el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up); el.addEventListener('contextmenu', (e) => e.preventDefault());
      tl.push(up);
    }

    // ---- reticle canvas
    function project(cam, x, y, z, r) {
      const m = cam.matrixWorldInverse.elements, p = cam.projectionMatrix.elements;
      const vx = m[0] * x + m[4] * y + m[8] * z + m[12], vy = m[1] * x + m[5] * y + m[9] * z + m[13], vz = m[2] * x + m[6] * y + m[10] * z + m[14];
      P.vx = vx; P.vy = vy; P.front = vz < -0.2;
      if (P.front) { P.x = 640 + p[0] * vx / -vz * 640; P.y = 360 - p[5] * vy / -vz * 360; P.r = (r || 1) * p[5] / -vz * 360; }
      return P.front;
    }
    function arc(cx, cy, r, a0, a1, k, col, w) {
      const ccw = a1 < a0;
      g.lineWidth = w + 3; g.strokeStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(cx, cy, r, a0, a1, ccw); g.stroke();
      g.lineWidth = w; g.strokeStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.arc(cx, cy, r, a0, a1, ccw); g.stroke();
      if (k > 0.005) { g.strokeStyle = col; g.beginPath(); g.arc(cx, cy, r, a0, a0 + (a1 - a0) * Math.min(1, k), ccw); g.stroke(); }
    }
    function brackets(x, y, s, col, w) {
      const c = Math.max(5, s * 0.34); g.strokeStyle = col; g.lineWidth = w; g.beginPath();
      for (let i = 0; i < 4; i++) { const sx2 = i & 1 ? 1 : -1, sy2 = i & 2 ? 1 : -1; g.moveTo(x + sx2 * s, y + sy2 * (s - c)); g.lineTo(x + sx2 * s, y + sy2 * s); g.lineTo(x + sx2 * (s - c), y + sy2 * s); }
      g.stroke();
    }
    function draw(cam) {
      drawn = true; g.clearRect(0, 0, 1280, 720);
      const h = ctx.hero; if (!visible || !h || !cam) { if (subLiftQ) { subLiftQ = 0; E.sub.style.bottom = ''; } return; }
      // the line never sits on Ido's head: when the two would meet it moves up above him
      if (subT > 0) {
        const base = INP && INP.touchMode ? 0.3 : 0.29, hy = project(cam, h.x, h.feet + 1.8, h.z) ? P.y / 720 : -1;
        const b = hy > 1 - base - subH - 0.04 && hy < 1 - base + 0.08 ? Math.min(0.62, 1 - hy + 0.06) : 0, q = b ? Math.round(b * 50) * 2 : 0;
        if (q !== subLiftQ) { subLiftQ = q; E.sub.style.bottom = q ? q + '%' : ''; }
      }
      const live = h.alive && h.state !== 'down', a = h.aim, K = (window.MHero && MHero.TUNE) || {}, ents = ctx.ents, v = h.view;
      g.lineCap = 'round'; g.lineJoin = 'round';
      // off-screen threats: the five nearest enemies outside the frame
      let na = 0; for (let i = 0; i < 5; i++) arrows[i] = null;
      for (let i = 0; i < ents.length; i++) {
        const e = ents[i]; if (!e.alive || e.team !== 'bad' || e.noAim) continue;
        const d = Math.hypot(e.x - h.x, e.y - h.y, e.z - h.z); if (d > 150) continue;
        const f = project(cam, e.x, e.y, e.z, e.r); if (f && P.x > 30 && P.x < 1250 && P.y > 30 && P.y < 690) continue;
        let j = na < 5 ? na++ : 4; if (j === 4 && arrows[4] && arrowD[4] <= d) continue;
        while (j > 0 && arrowD[j - 1] > d) { arrows[j] = arrows[j - 1]; arrowD[j] = arrowD[j - 1]; j--; }
        arrows[j] = e; arrowD[j] = d;
      }
      for (let i = 0; i < na; i++) {
        const e = arrows[i]; project(cam, e.x, e.y, e.z, e.r); let dx = P.vx, dy = -P.vy; const l = Math.hypot(dx, dy); if (l < 1e-3) { dx = 0; dy = 1; } else { dx /= l; dy /= l; }
        const ax = 640 + dx * 540, ay = 360 + dy * 290, s = 13 + 9 * clamp(1 - arrowD[i] / 90, 0, 1), an = Math.atan2(dy, dx), pulse = 0.65 + 0.35 * Math.sin(tAnim * 7 + i);
        g.save(); g.translate(ax, ay); g.rotate(an); g.globalAlpha = pulse; g.fillStyle = '#ff4d5e'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(s, 0); g.lineTo(-s * 0.7, s * 0.75); g.lineTo(-s * 0.3, 0); g.lineTo(-s * 0.7, -s * 0.75); g.closePath(); g.stroke(); g.fill(); g.restore();
      }
      g.globalAlpha = 1;
      // where the damage came from
      for (let i = 0; i < dirs.length; i++) {
        const d = dirs[i]; if (d.t <= 0) continue;
        const wx = d.x - h.x, wz = d.z - h.z, fwd = wx * v.fx + wz * v.fz, rgt = wx * -v.fz + wz * v.fx, an = Math.atan2(-fwd, rgt);   // screen angle (y down)
        g.globalAlpha = Math.min(1, d.t * 1.6) * d.k; g.strokeStyle = '#ff3b55'; g.lineWidth = 9; g.beginPath(); g.arc(640, 360, 118, an - 0.3, an + 0.3); g.stroke();
        g.strokeStyle = 'rgba(255,200,200,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(640, 360, 118, an - 0.22, an + 0.22); g.stroke();
      }
      g.globalAlpha = 1;
      if (!live || !h.enabled) return;
      // missile locks
      const Lk = h.locks;
      if (h.painting) { const pr = Math.tan(K.mslCone || 0.5) / Math.tan((v.fov || 62) * Math.PI / 360) * 360; g.strokeStyle = 'rgba(255,201,77,.5)'; g.lineWidth = 2; g.setLineDash([10, 12]); g.lineDashOffset = -tAnim * 40; g.beginPath(); g.arc(640, 360, pr, 0, 6.2832); g.stroke(); g.setLineDash([]); }
      for (let i = 0; i < Lk.length; i++) {
        const e = Lk[i]; let n = 0, first = true; for (let j = 0; j < Lk.length; j++) if (Lk[j] === e) { if (j < i) first = false; n++; }
        if (!first || !project(cam, e.x, e.y, e.z, e.r)) continue;
        const s = clamp(P.r * 1.25, 18, 150), spin = tAnim * 1.5;
        g.save(); g.translate(P.x, P.y); g.rotate(Math.PI / 4 + Math.sin(spin) * 0.08); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 5; g.strokeRect(-s * 0.72, -s * 0.72, s * 1.44, s * 1.44); g.strokeStyle = '#ffc94d'; g.lineWidth = 2.5; g.strokeRect(-s * 0.72, -s * 0.72, s * 1.44, s * 1.44); g.restore();
        g.fillStyle = '#ffc94d'; for (let k = 0; k < n; k++) { g.beginPath(); g.arc(P.x + (k - (n - 1) / 2) * 11, P.y + s + 12, 3.6, 0, 6.2832); g.fill(); }
      }
      // the assisted target: brackets + hp, and the point the shots converge on
      const tg = a.target; let tx = 640, ty = 360, has = false;
      if (tg && project(cam, tg.x, tg.y, tg.z, tg.r)) {
        has = true; tx = P.x; ty = P.y; const s = clamp(P.r * 1.12, 15, 170);
        bk += (1 - bk) * 0.3; bx += (tx - bx) * (bk < 0.4 ? 1 : 0.45); by += (ty - by) * (bk < 0.4 ? 1 : 0.45);
        brackets(bx, by, s + (1 - bk) * 26, 'rgba(0,0,0,.5)', 5); brackets(bx, by, s + (1 - bk) * 26, '#ff7a59', 2.5);
        if (tg.maxHp > 0) { const w = clamp(s * 1.7, 34, 150), k = clamp(tg.hp / tg.maxHp, 0, 1); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(bx - w / 2 - 1, by - s - 15, w + 2, 7); g.fillStyle = k > 0.5 ? '#ff7a59' : '#ff3b55'; g.fillRect(bx - w / 2, by - s - 14, w * k, 5); }
      } else bk = 0;
      if (project(cam, a.x, a.y, a.z, 1)) { const q = has ? 0.35 : 0.5; rx += ((has ? P.x : 640) - rx) * q; ry += ((has ? P.y : 360) - ry) * q; } else { rx += (640 - rx) * 0.5; ry += (360 - ry) * 0.5; }
      if (has && Math.hypot(rx - 640, ry - 360) > 3) { g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 4; g.beginPath(); g.arc(rx, ry, 6, 0, 6.2832); g.stroke(); g.strokeStyle = '#ffd9cf'; g.lineWidth = 2; g.beginPath(); g.arc(rx, ry, 6, 0, 6.2832); g.stroke(); }
      // reticle
      if (h.stats.shots !== lastShots) { lastShots = h.stats.shots; recoilK = 1; } recoilK *= 0.8;
      const beam = h.state === 'beam', gap = 8 + h.heat * 9 + recoilK * 7 + (h.shieldOn ? 6 : 0), len = beam ? 16 : 9, col = h.overheated ? '#ff8a3c' : has ? '#ff7a59' : '#ffffff';
      for (let pass = 0; pass < 2; pass++) {
        g.strokeStyle = pass ? col : 'rgba(0,0,0,.55)'; g.lineWidth = pass ? 2.5 : 5; g.beginPath();
        g.moveTo(640 - gap - len, 360); g.lineTo(640 - gap, 360); g.moveTo(640 + gap, 360); g.lineTo(640 + gap + len, 360); g.moveTo(640, 360 - gap - len); g.lineTo(640, 360 - gap); g.moveTo(640, 360 + gap); g.lineTo(640, 360 + gap + len); g.stroke();
        g.fillStyle = pass ? col : 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(640, 360, pass ? 2 : 3.4, 0, 6.2832); g.fill();
      }
      if (h.shieldOn) { g.strokeStyle = 'rgba(111,216,255,.85)'; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i < 6; i++) { const an = i * 1.0472 + 0.5236; g[i ? 'lineTo' : 'moveTo'](640 + Math.cos(an) * 30, 360 + Math.sin(an) * 30); } g.closePath(); g.stroke(); }
      // the three arcs around the reticle: heat (below), energy (left), fuel (right) — only while they matter
      if (h.gadgets.has('pulse') && (h.heat > 0.02 || h.overheated)) arc(640, 360, 44, 2.1, 1.04, h.heat, h.overheated ? (Math.sin(tAnim * 22) > 0 ? '#ff3b3b' : '#ffb03c') : h.heat > 0.7 ? '#ff8a3c' : '#ffd27a', 4);
      if (h.gadgets.has('shield') && (h.shieldOn || h.energy < 0.995)) arc(640, 360, 44, 2.62, 3.67, h.energy, h.shieldBroken ? '#ff5a6e' : '#6fd8ff', 4);
      if (h.gadgets.has('boots') && (!h.onGround || h.fuel < 0.995)) arc(640, 360, 44, 0.52, -0.52, h.fuel, h.fuel < 0.25 ? '#ff5a6e' : '#ffd27a', 4);
      // hit / kill markers
      if (hitT > 0 || killT > 0) {
        const kk = killT > 0, k = kk ? killT / 0.4 : hitT / 0.16, r0 = kk ? 13 + (1 - k) * 12 : 11, r1 = r0 + (kk ? 13 : 8);
        g.globalAlpha = Math.min(1, k * 1.6); g.strokeStyle = kk ? '#ff3b55' : '#ffffff'; g.lineWidth = kk ? 4 : 3; g.beginPath();
        for (let i = 0; i < 4; i++) { const sx2 = i & 1 ? 1 : -1, sy2 = i & 2 ? 1 : -1; g.moveTo(640 + sx2 * r0, 360 + sy2 * r0); g.lineTo(640 + sx2 * r1, 360 + sy2 * r1); }
        g.stroke(); g.globalAlpha = 1;
      }
    }

    // ---- per-frame DOM
    function showCard(id) {
      const c = GCOL[id] || '#4da3ff', touchUi = !!(INP && INP.touchMode);
      E.card.style.setProperty('--c', c); E.card.querySelector('.ic').innerHTML = svg(id);
      E.card.querySelector('small').textContent = tr('mh_new'); E.card.querySelector('h3').textContent = tr('mh_g_' + id); E.card.querySelector('p').textContent = tr((touchUi ? 'mh_ht_' : 'mh_h_') + id);
      E.card.querySelector('kbd').textContent = KEYS[id] ? KEYS[id]() : ''; E.card.classList.remove('out'); restart(E.card, 'show'); cardT = 4.2; cardOut = 0;
      if (slots[id]) restart(slots[id].w, 'new');
    }
    function update(dt) {
      const rdt = H.realDt || dt || 0, h = ctx.hero; tAnim += rdt;
      if (lang() !== curLang) labels();
      hurtK = Math.max(0, hurtK - rdt * 1.5); hitT -= rdt; killT -= rdt; for (let i = 0; i < dirs.length; i++) if (dirs[i].t > 0) dirs[i].t -= rdt * 0.9;
      set('vig', Math.round(hurtK * 20) / 20, (o) => { E.vig.style.opacity = o; });
      if (subT > 0) { subT -= rdt; if (subT <= 0) E.sub.classList.remove('show'); }
      if (cardT > 0) { cardT -= rdt; if (cardT <= 0) { E.card.classList.remove('show'); E.card.classList.add('out'); cardOut = 0.32; } }
      else if (cardOut > 0) { cardOut -= rdt; if (cardOut <= 0) { E.card.classList.remove('out'); if (cardQ.length) showCard(cardQ.shift()); } }
      else if (cardQ.length) showCard(cardQ.shift());
      if (townAuto && ctx.world && ctx.world.townHp) setTown(ctx.world.townHp());
      if (h) {
        const hp = Math.max(0, h.hp), k = hp / (h.maxHp || 100), live = h.alive && h.state !== 'down';
        sx('hpI', E.hp.lastChild, k); sx('hpU', E.hp.firstChild, k);
        set('hpN', Math.ceil(hp), (o) => { E.vit.querySelector('h5 b').firstChild.nodeValue = o; });
        set('hpM', h.maxHp, (o) => { E.vit.querySelector('h5 b small').textContent = ' / ' + o; });
        cls('hpMid', E.hp, 'mid', k <= 0.5 && k > 0.25); cls('hpLow', E.hp, 'low', k <= 0.25); cls('low', E.low, 'on', live && k <= 0.25);
        if (lastHp >= 0 && hp < lastHp - 0.5) restart(E.vit, 'mh-hurt'); lastHp = hp;
        const gs = h.gadgets, hasS = gs.has('shield'), hasB = gs.has('boots');
        cls('enH', E.en, 'mh-hide', !hasS); cls('fuH', E.fu, 'mh-hide', !hasB);
        if (hasS) { sx('en', E.en.lastChild.firstChild, h.energy); cls('enB', E.en, 'broken', h.shieldBroken); }
        if (hasB) sx('fu', E.fu.lastChild.firstChild, h.fuel);
        set('shl', h.shieldOn ? 1 : 0, (o) => { E.shl.style.opacity = o; });
        // gadget slots (desktop) and touch buttons share the same numbers
        const cdM = h.cd.missiles > 0 ? h.cd.missiles / (h.cdMax.missiles || 1) : 0, cdD = h.cd.dash > 0 ? h.cd.dash / (h.cdMax.dash || 1) : 0, ultOk = h.ult >= 1 && h.state !== 'beam';
        const q = (v) => Math.round(clamp(v, 0, 1) * 50) / 50;
        for (let i = 0; i < GADGETS.length; i++) { const id = GADGETS[i]; cls(SK[i], slots[id].w, 'mh-hide', !gs.has(id)); }
        set('sp', q(h.heat), (o) => { slots.pulse.st.setProperty('--k', o); }); cls('spb', slots.pulse.s, 'bad', h.overheated);
        set('sb', q(h.fuel), (o) => { slots.boots.st.setProperty('--k', o); tbs.jump.st.setProperty('--k', hasB ? o : 0); }); cls('sba', slots.boots.s, 'act', h.hovering);
        set('ss', q(h.energy), (o) => { slots.shield.st.setProperty('--k', o); tbs.shield.st.setProperty('--k', o); }); cls('ssa', slots.shield.s, 'act', h.shieldOn); cls('ssb', slots.shield.s, 'bad', h.shieldBroken); cls('tsb', tbs.shield.b, 'dim', h.shieldBroken);
        set('sm', q(cdM), (o) => { slots.missiles.st.setProperty('--cd', o); tbs.missiles.st.setProperty('--cd', o); }); cls('sma', slots.missiles.s, 'act', h.painting);
        set('smn', h.painting && h.locks.length ? h.locks.length : '', (o) => { slots.missiles.n.textContent = o; tbs.missiles.n.textContent = o; });
        set('su', q(h.ult), (o) => { slots.beam.st.setProperty('--k', o); tbs.beam.st.setProperty('--k', o); }); cls('sur', slots.beam.s, 'ready', ultOk); cls('tur', tbs.beam.b, 'ready', ultOk); cls('sua', slots.beam.s, 'act', h.state === 'beam');
        set('td', q(cdD), (o) => { tbs.dash.st.setProperty('--cd', o); });
        cls('tS', tbs.shield.b, 'mh-hide', !hasS); cls('tM', tbs.missiles.b, 'mh-hide', !gs.has('missiles')); cls('tB', tbs.beam.b, 'mh-hide', !gs.has('beam'));
        if (ultOk && !ultWas && gs.has('beam')) hud.pop(tr('mh_ult'), '#c9b0ff'); ultWas = ultOk;
        const noFuel = hasB && h.fuel <= 0 && !h.onGround; if (noFuel && !fuelWas) hud.pop(tr('mh_nofuel'), '#ffd27a'); fuelWas = noFuel;
      }
      if (drawn) drawn = false; else { draw(H.camera); drawn = false; }   // nobody drew since the last update (a scripted camera): draw with the engine camera
    }
    function setTown(k) {
      k = clamp(k, 0, 1); if (Math.abs(k - townK) < 0.002 && memo.townInit) return; memo.townInit = true; townK = k;
      const bar = E.town.querySelector('.mh-bar'); bar.lastChild.style.transform = 'scaleX(' + k.toFixed(3) + ')'; bar.firstChild.style.transform = 'scaleX(' + k.toFixed(3) + ')';
      E.town.querySelector('em').textContent = Math.round(k * 100) + '%'; cls('twM', E.town, 'mid', k <= 0.6 && k > 0.3); cls('twL', E.town, 'low', k <= 0.3);
    }

    const hud = ctx.hud = {
      root, visible: true,
      objective(text, sub) { cls('objH', E.obj, 'mh-hide', !text); if (text) { set('obj', text, (o) => { E.obj.querySelector('p').textContent = o; restart(E.obj, 'bump'); }); set('objS', sub || '', (o) => { E.obj.querySelector('em').textContent = o; }); } else memo.obj = undefined; },
      wave(n, name) {
        const off = n === null || n === undefined || n === false; cls('waveH', E.wave, 'mh-hide', off); if (off) return;
        memo.waveN = n; E.wave.querySelector('b').textContent = typeof n === 'number' ? tr('mh_wave', { n }) : String(n); E.wave.querySelector('span').textContent = name || ''; restart(E.wave, 'bump');
      },
      boss(name, k, charge) {
        const off = k === null || k === undefined || name === null; cls('bossH', E.boss, 'mh-hide', off); if (off) return;
        set('bossN', name, (o) => { E.boss.querySelector('label').textContent = o; }); const bar = E.boss.querySelector('.mh-bar'); sx('bossI', bar.lastChild, k); sx('bossU', bar.firstChild, k);
        const doom = E.boss.lastChild, hasC = charge !== undefined && charge !== null; cls('doomH', doom, 'mh-hide', !hasC); if (hasC) { sx('doomI', doom.firstChild, charge); cls('doomHot', doom, 'hot', charge > 0.75); }
      },
      town(k) { if (k === false || k === null) { townAuto = false; E.town.classList.add('mh-hide'); return; } E.town.classList.remove('mh-hide'); if (k === undefined || k === true) { townAuto = true; return; } townAuto = false; if (k < townK - 0.001) restart(E.town, 'hit'); setTown(k); },
      say(who, text, dur) {
        if (!text) { subT = 0; E.sub.classList.remove('show'); return 0; }
        const M = window.HModels && HModels.MULTI && HModels.MULTI[who], nm = M && M.name ? (M.name[lang()] || M.name.he) : (typeof I18N !== 'undefined' && I18N.he['mh_n_' + who] ? tr('mh_n_' + who) : (who || ''));
        const col = ACCENT[who] || (M && M.accent !== undefined ? (typeof M.accent === 'number' ? '#' + ('00000' + M.accent.toString(16)).slice(-6) : M.accent) : '#ffffff');
        E.sub.style.setProperty('--c', col); E.sub.firstChild.textContent = nm; E.sub.firstChild.style.display = nm ? '' : 'none'; E.sub.lastChild.textContent = text; E.sub.classList.add('show');
        subT = dur || clamp(1.5 + text.length * 0.06, 2.2, 7); subH = clamp(E.sub.offsetHeight / ((root && root.clientHeight) || 720), 0.05, 0.3); return subT;
      },
      subLeft() { return subT > 0 ? subT : 0; },   // seconds the current subtitle still has
      gadgetGet(id) { if (GADGETS.indexOf(id) < 0) return; if (cardT > 0 || cardOut > 0) cardQ.push(id); else showCard(id); },
      allies(list) {
        list = list || []; const key = list.map((a) => a.id).join(',');
        set('alK', key, () => { for (const k in memo) if (/^al\d/.test(k)) delete memo[k]; E.allies.innerHTML = ''; for (const a of list) { const d = document.createElement('div'); d.className = 'mh-ally'; d.innerHTML = '<i></i><span></span><s></s>'; E.allies.appendChild(d); } });
        for (let i = 0; i < list.length; i++) {
          const a = list[i], d = E.allies.children[i], M = window.HModels && HModels.MULTI && HModels.MULTI[a.id];
          const nm = a.name || (M && M.name ? (M.name[lang()] || M.name.he) : tr('mh_n_' + a.id)), col = a.color || ACCENT[a.id] || '#fff', k = a.hp === undefined ? 1 : clamp(a.hp, 0, 1);
          set('al' + i, nm + '|' + col + '|' + Math.round(k * 20) + '|' + (a.down ? 1 : 0), () => { d.style.setProperty('--c', col); d.style.setProperty('--k', k); d.children[1].textContent = nm; d.classList.toggle('down', !!a.down); });
        }
      },
      score(n) { if (n === null || n === false) { E.score.classList.add('mh-hide'); return; } E.score.classList.remove('mh-hide'); set('score', Math.round(n), (o) => { const b = E.score.querySelector('b'); b.textContent = o.toLocaleString('en-US'); restart(b, 'bump'); }); },
      show(on) { visible = this.visible = !!on; root.classList.toggle('mh-off', !on); if (!on && subLiftQ) { subLiftQ = 0; E.sub.style.bottom = ''; } if (!on) { g.clearRect(0, 0, 1280, 720); for (const up of tl) up(); } },
      pop(text, color) { E.pop.textContent = text; E.pop.style.color = color || '#fff'; restart(E.pop, 'show'); },
      update, draw,
      dispose() {
        if (!root.parentNode && !L.length) return;
        for (const [evt, fn] of L) ctx.off(evt, fn); L.length = 0; for (const up of tl) up();
        if (root.parentNode) root.parentNode.removeChild(root); if (window.HHud && HHud.el) HHud.el.classList.remove('mh-on');
        if (MHud.hud === hud) MHud.hud = null;
      },
    };
    MHud.hud = hud;
    return hud;
  }
  return { hud: null, init, ACCENT, GADGETS, stop() { if (this.hud) this.hud.dispose(); this.hud = null; const st = document.getElementById('mh-style'); if (st) st.remove(); } };
})();
window.MHud = MHud;
