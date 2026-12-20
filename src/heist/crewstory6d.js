/* Chapter 6 "BLOOD IN HOLLYWOOD" (src/heist/crewstory6d.js): 23:38 "THE FOLDER" (the party in the new base, Gefen and Erez outside,
   Ido upstairs with the black folder and Titan), the mansion in Beverly Hills (the man in the suit turns round), the results
   screen, THE BASE (kotc_base: the garage, the armoury, upgrades, two side jobs, the first territory) and the open city afterwards
   (Gefen with Erez by the warehouse; Q hands the wheel between them, B opens the base when you are there). */
(function () {
  'use strict';
  const S6 = window.HCrewStory6; if (!S6) return;
  const clamp = S6.clamp, lerp = S6.lerp, PI = Math.PI, PG = S6.page;
  const CPD = S6.CPD || { x: 1581, z: 1640 }, BASE = { x: CPD.x + 6, z: CPD.z - 4 };
  const KEY = 'kotc_base';
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const ARMS = ['ARAK-15', 'BRUTUS 12', 'KITE', 'LONGSHOT', 'HAMSA'];
  const CARS = { lowrider: { c: '#0b0b0d', he: 'הרכב השחור של ארז', en: 'Erez\'s black car' }, suv: { c: '#0b0b0d', he: 'רכב שטח של הכתר', en: 'A Crown SUV' }, van: { c: '#1b1c20', he: 'ואן של הכתר', en: 'A Crown van' }, sedan: { c: '#141518', he: 'הסדאן של המנהל', en: 'The manager\'s sedan' }, pickup: { c: '#202226', he: 'טנדר גנוב', en: 'A stolen pickup' } };
  const UPS = { vest: { cost: [50000, 100000] }, plate: { cost: [60000, 120000] } };
  const JOBS = { collect: { pts: [[1381, 1440], [1781, 1340], [1881, 1640]], time: 170, pay: 30000 }, steal: { at: [981, 1340], pay: 15000 } };

  if (window.C6_TEXT) C6_TEXT({
    // ---- 23:38
    c6_8_y1: ['לבסיס הראשון שלנו!', 'To our first base!'], c6_8_h1: ['ולחולצה החדשה של נהוראי.', 'And to Nehorai\'s new shirt.'], c6_8_n1: ['שתדעו שזה לא מצחיק.', 'For the record, that is not funny.'],
    c6_8_d1: ['יש פה מקרר עם שלושה סוגי מים. אנשים רציניים.', 'There is a fridge here with three kinds of water. Serious people.'],
    c6_8_e1: ['זוכר את הגג של הבניין שלך? ישבנו שם עם שקית גרעינים ואמרת שיום אחד תהיה לנו עיר משלנו.', 'Remember the roof of your building? We sat up there with a bag of seeds and you said one day we would have a city of our own.'],
    c6_8_g1: ['אמרתי שכונה. אתה תמיד מגזים.', 'I said a neighbourhood. You always exaggerate.'], c6_8_e2: ['הנה, תיקנתי לך. עיר.', 'There. I fixed it for you. A city.'],
    c6_8_g2: ['תודה שבאת, אחי.', 'Thanks for coming, brother.'], c6_8_e3: ['תפסיק. עוד שנייה אני בוכה ואז אני צריך להרביץ לך.', 'Stop it. One more second and I cry, and then I have to hit you.'],
    c6_o8: ['התיקייה', 'The folder'], c6_o8a: ['עידו: בדוק את המשרד למעלה', 'Ido: check the office upstairs'], c6_o8b: ['פתח את המגירה', 'Open the drawer'],
    c6_m_desk: ['השולחן', 'THE DESK'], c6_b_drawer: ['לפתוח את המגירה', 'Open the drawer'], c6_fold_t2: ['תיקייה שחורה מהמגירה', 'A black folder from the drawer'],
    c6_8_i0: ['כולם למטה. אף אחד לא בדק את המשרד.', 'Everybody is downstairs. Nobody checked the office.'],
    c6_8_i1: ['מאיפה יש להם את זה?', 'Where did they get this?'], c6_8_i2: ['גם ארז. הם ידעו עליו לפני שהוא נחת.', 'Erez too. They knew about him before he landed.'], c6_8_i3: ['זה מהארץ. מלפני הכול.', 'That is from home. From before everything.'], c6_8_i4: ['קציר…', 'Katzir…'],
    c6_8_i5: ['מה זה החרא הזה…', 'What the hell is this…'],
    c6_8_t1: ['מצאנו אותו.', 'We found him.'], c6_8_i6: ['מי זה?!', 'Who is that?!'], c6_8_t2: ['בעולם שלי הוא היה האיש הכי מסוכן במדינה. חשבנו שהוא מת.', 'In my world he was the most dangerous man in the country. We thought he was dead.'],
    c6_8_i7: ['אבל זה אני…', 'But that is me…'], c6_8_t3: ['זה מי שהיית יכול להיות.', 'That is who you could have been.'],
    c6_pp1: ['גפן · ישראל', 'GEFEN · ISRAEL'], c6_pp2: ['ארז פור · הגיע מתל אביב', 'EREZ POR · arrived from Tel Aviv'], c6_pp3: ['החבורה · ישראל', 'THE CREW · ISRAEL'], c6_pp4: ['קציר', 'KATZIR'], c6_pp4s: ['כאן התחיל הכול', 'Where it all started'],
    c6_pp5h: ['מעקב · לא להפצה', 'SURVEILLANCE · DO NOT COPY'],
    // ---- the mansion
    c6_9_t: ['במקביל', 'MEANWHILE'], c6_9_s: ['אחוזה בבוורלי הילס', 'A mansion in Beverly Hills'],
    c6_9_a1: ['בוס, איבדנו את המחסן. הישראלים לקחו אותו.', 'Boss, we lost the warehouse. The Israelis took it.'],
    c6_9_d1: ['אז הוא באמת הגיע לכאן. תשאירו את עידו בחיים. אני רוצה לפגוש אותו בעצמי.', 'So he really did come here. Keep Ido alive. I want to meet him myself.'],
    // ---- the results
    c6_fin_pass: ['פרק 6', 'CHAPTER 6'], c6_fin_t: ['דם בהוליווד — המשימה הושלמה', 'Blood in Hollywood — mission complete'],
    c6_fin_s: ['ארז פור הצטרף לחבורה. לחבורה יש בסיס, מוסך וטריטוריה ראשונה בלוס אנג׳לס.', 'Erez Por joined the crew. The crew has a base, a garage and a first territory in Los Angeles.'],
    c6_fin_e: ['מישהו בבוורלי הילס יודע שעידו כאן.', 'Somebody in Beverly Hills knows Ido is here.'],
    c6_r_erez: ['ארז פור', 'Erez Por'], c6_r_erezV: ['הצטרף · שחיק גם בשיטוט', 'joined · playable in the open city too'], c6_r_base: ['הבסיס', 'The base'], c6_r_baseV: ['המחסן בדרום העיר', 'The warehouse in the south of town'],
    c6_r_gar: ['המוסך', 'The garage'], c6_r_garV: ['{n} רכבים', '{n} vehicles'], c6_r_terr: ['טריטוריה', 'Territory'], c6_r_terrV: ['דרום העיר · הכנסה קבועה', 'South of town · a steady income'],
    c6_r_c5: ['הבחירה בבכורה', 'The premiere choice'], c6_r_mgr: ['המנהל', 'The manager'], c6_r_mgrC: ['נתפס בדרך', 'caught on the way'], c6_r_mgrR: ['הגיע לוואלן', 'reached Valen'],
    c6_r_time: ['זמן', 'Time'], c6_r_world: ['לעיר עם ארז', 'Into the city with Erez'], c6_r_menu: ['לתפריט', 'Menu'],
    // ---- the base
    c6_bs_t: ['הבסיס · המחסן בדרום העיר', 'THE BASE · the warehouse in the south of town'], c6_bs_cash: ['קופה', 'Cash'],
    c6_bs_gar: ['מוסך', 'Garage'], c6_bs_arm: ['חדר נשקים', 'Armoury'], c6_bs_up: ['שדרוגים', 'Upgrades'], c6_bs_side: ['משימות צד', 'Side jobs'], c6_bs_terr: ['טריטוריות', 'Territories'],
    c6_bs_car: ['רכב פעיל', 'Active car'], c6_bs_next: ['הבא', 'Next'], c6_bs_gun: ['נשק ראשי של {n}', '{n}\'s main gun'],
    c6_bs_vest: ['שכפ״צים לחבורה (שריון בקרבות)', 'Vests for the crew (armour in fights)'], c6_bs_plate: ['מיגון לרכב (פחות נזק במרדפים)', 'Armour plating (less damage in chases)'],
    c6_bs_lvl: ['רמה {n}/2', 'level {n}/2'], c6_bs_buy: ['לקנות · {c}', 'Buy · {c}'], c6_bs_max: ['מקסימום', 'Maxed'], c6_bs_poor: ['אין מספיק כסף בקופה', 'Not enough cash'],
    c6_bs_j1: ['דמי חסות: שלוש נקודות בטריטוריה', 'Protection money: three stops in the territory'], c6_bs_j2: ['לגנוב טנדר של הכתר', 'Steal a Crown pickup'],
    c6_bs_go: ['לצאת', 'Go'], c6_bs_doneJ: ['בוצע', 'Done'], c6_bs_again: ['שוב', 'Again'],
    c6_bs_south: ['דרום העיר · שלנו', 'South of town · ours'], c6_bs_inc: ['הכנסה שהצטברה: {c}', 'Income waiting: {c}'], c6_bs_take: ['לאסוף', 'Collect'],
    c6_bs_more: ['שאר העיר עדיין של הכתר', 'The rest of the city still belongs to the Crown'], c6_bs_close: ['לסגור', 'Close'],
    c6_t_reward: ['נוסף לבסיס: {s}', 'Added to the base: {s}'], c6_rw: ['בסיס, 3 רכבים, HAMSA, 250,000$', 'a base, 3 cars, the HAMSA, $250,000'],
    c6_t_bought: ['שודרג', 'Upgraded'], c6_t_cash: ['+{c} לקופה', '+{c} to the cash'],
    // ---- the open city
    c6_o10: ['העיר', 'The city'], c6_o10a: ['גפן: לרכב עם ארז', 'Gefen: to the car with Erez'], c6_o10b: ['שיטוט חופשי · B הבסיס כשאתה ליד המחסן · Q מחליף נהג', 'Free roam · B the base near the warehouse · Q swaps the driver'],
    c6_b_drive: ['לנהוג', 'Drive'], c6_b_base: ['הבסיס', 'The base'], c6_b_swE: ['ארז נוהג', 'Erez drives'], c6_b_swG: ['גפן נוהג', 'Gefen drives'], c6_b_steal: ['לגנוב', 'Steal it'],
    c6_m_base: ['הבסיס', 'THE BASE'], c6_m_stop: ['איסוף', 'PICK-UP'], c6_m_steal: ['הטנדר', 'THE PICKUP'],
    c6_10_e1: ['אז זה הבית החדש. אני לוקח את הספה.', 'So this is the new home. I am taking the sofa.'], c6_10_g1: ['אין ספה.', 'There is no sofa.'], c6_10_e2: ['אז אני לוקח את האוטו.', 'Then I am taking the car.'],
    c6_10_sw: ['תן לי את ההגה, אתה נוהג כמו סבתא שלי.', 'Give me the wheel, you drive like my grandmother.'], c6_10_swG: ['ההגה חוזר אליי. אני רוצה להגיע בחיים.', 'The wheel comes back to me. I want to get there alive.'],
    c6_j1_t: ['דמי חסות', 'Protection money'], c6_j1_a: ['אסוף את הכסף בשלוש הנקודות', 'Collect at the three stops'], c6_j1_b: ['חזור לבסיס', 'Back to the base'], c6_j1_f: ['הזמן נגמר. הכסף ברח.', 'Time is up. The money ran.'],
    c6_j2_t: ['טנדר של הכתר', 'A Crown pickup'], c6_j2_a: ['סע לטנדר', 'Drive to the pickup'], c6_j2_b: ['תביא אותו למוסך', 'Bring it to the garage'],
    c6_j_ok: ['המשימה הושלמה · +{c}', 'Job done · +{c}'], c6_h_world: ['WASD נהיגה · Q מחליף נהג · B הבסיס', 'WASD drive · Q swaps the driver · B the base'], c6_h_worldT: ['מקל שמאל נהיגה · הכפתורים מחליפים נהג ופותחים את הבסיס', 'Left stick drives · the buttons swap the driver and open the base']
  });
  const money = c => '$' + Math.round(c).toLocaleString('en-US');

  /* ============================================================================================ portraits of our own rigs */
  S6.portrait = function (ids, o) {
    o = o || {}; const H = this.H, T = H && H.T, w = o.w || 256, h = o.h || 320, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    if (!T || !H.renderer) return cv;
    const R = H.renderer, sc = new T.Scene(); sc.background = new T.Color(o.bg === undefined ? 0x6a6e76 : o.bg);
    sc.add(new T.HemisphereLight(0xe8eefc, 0x2a2622, 0.9)); const key = new T.DirectionalLight(0xfff0e0, 1.25); key.position.set(o.side || 1.6, 2.6, 2.4); sc.add(key);
    const rigs = [], n = ids.length, gap = o.gap || 0.62;
    ids.forEach((id, i) => { let r = null; try { r = id === 'darkido' ? HModels.person('idoDark') : id === 'gefen' && o.outfit ? HModels.person('gefen', { outfit: o.outfit }) : HModels.person(id); } catch (e) { r = null; }
      if (!r || !r.group) return; r.group.position.set((i - (n - 1) / 2) * gap, 0, i % 2 ? -0.18 : 0); r.group.rotation.y = (o.yaw || 0) + ((i - (n - 1) / 2) * -0.08); try { r.setPose(o.pose || 'idle', 0.4 + i, 1); } catch (e) {} sc.add(r.group); rigs.push(r); });
    const cam = new T.PerspectiveCamera(o.fov || 24, w / h, 0.05, 50); const cy = o.cy || 1.6; cam.position.set(0, cy + (o.up || 0.02), o.dist || 1.15); cam.lookAt(0, cy, 0);
    const rt = new T.WebGLRenderTarget(w, h, { depthBuffer: true }); rt.texture.encoding = T.sRGBEncoding;
    const prev = R.getRenderTarget(), buf = new Uint8Array(w * h * 4);
    try { R.setRenderTarget(rt); R.clear(); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, w, h, buf); } catch (e) { console.error(e); }
    R.setRenderTarget(prev);
    try { const c = cv.getContext('2d'), img = c.createImageData(w, h); for (let y = 0; y < h; y++) img.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); c.putImageData(img, 0, 0); } catch (e) { console.error(e); }
    rt.dispose(); for (const r of rigs) { try { sc.remove(r.group); if (r.dispose) r.dispose(); } catch (e) {} }
    return cv;
  };
  // a photo on a page: the portrait, a white border, a bit of tape, a caption
  const photo = (c, img, x, y, w, h, rot, cap) => {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-w / 2 + 6, -h / 2 + 8, w + 16, h + 54); c.fillStyle = '#f4f1e8'; c.fillRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 54);
    try { c.drawImage(img, -w / 2, -h / 2, w, h); } catch (e) {} c.fillStyle = 'rgba(255,235,170,.55)'; c.fillRect(-36, -h / 2 - 20, 72, 22);
    if (cap) PG.say(c, cap, 0, h / 2 + 24, { al: 'c', size: 20, w: 700, color: '#26211a' }); c.restore();
  };

  /* ============================================================================================ THE BASE (kotc_base) */
  Object.assign(S6, {
    base() { let b = null; try { b = JSON.parse(ls.get(KEY) || 'null'); } catch (e) { b = null; } if (!b || typeof b !== 'object') b = {};
      b.v = 1; b.cash = +b.cash || 0; if (!Array.isArray(b.cars)) b.cars = []; if (!b.arms || typeof b.arms !== 'object') b.arms = {}; if (!b.up || typeof b.up !== 'object') b.up = {}; if (!b.side || typeof b.side !== 'object') b.side = {}; if (!b.terr || typeof b.terr !== 'object') b.terr = {}; if (!Array.isArray(b.owned)) b.owned = ['ARAK-15', 'BRUTUS 12', 'KITE', 'LONGSHOT'];
      return b; },
    baseSet(patch) { const b = Object.assign(this.base(), patch || {}); ls.set(KEY, JSON.stringify(b)); return b; },
    // the compound is ours: what it gives (a replay of the fight gives the cash again; the rest is already there)
    baseReward(kind) {
      if (kind !== 'compound') return null; const b = this.base(), F = (this.save && this.save.flags) || {};
      b.erez = 1; b.base = 1; for (const c of ['lowrider', 'suv', 'van', 'sedan']) if (b.cars.indexOf(c) < 0) b.cars.push(c); if (!b.car) b.car = 'lowrider';
      if (b.owned.indexOf('HAMSA') < 0) b.owned.push('HAMSA'); b.cash += 250000; if (!b.terr.south) b.terr.south = { owner: 'crew', since: Date.now() }; if (!b.last) b.last = Date.now();
      b.boss = 1; b.mgr = F.mgr || b.mgr || null; ls.set(KEY, JSON.stringify(b)); return { s: t('c6_rw') };
    },
    income(b) { b = b || this.base(); if (!b.terr || !b.terr.south) return 0; const min = Math.max(0, (Date.now() - (b.last || Date.now())) / 60000); return Math.min(20000, Math.floor(min) * 1000); },
    // the crew's upgrades and guns in every fight of this chapter (each arena of crewstory6c.js calls this at its start)
    armUp() {
      let b = null; try { b = this.base(); } catch (e) { return; } const G = window.HGun; if (!G) return;
      const n = b.up ? (b.up.vest | 0) : 0; try { for (const m of G.members()) for (let k = 0; k < n; k++) G.give(m.id, 'armor'); } catch (e) {}
      for (const id of ['gefen', 'erez']) { const w = b.arms && b.arms[id]; if (w && ARMS.indexOf(w) >= 0 && b.owned.indexOf(w) >= 0) { try { if (G.members().find(m => m.id === id)) G.setLoadout(id, [w, 'VESPER 9']); } catch (e) {} } }
    },
    carArmor() { try { const b = this.base(); return 1 - 0.18 * (b.up ? (b.up.plate | 0) : 0); } catch (e) { return 1; } },

    // the base panel. o: { close(), job(id), car(kind) }
    basePanel(o) {
      const $ = this.$; if (!$) return null; o = o || {}; this.basePanelOff();
      const el = document.createElement('div'); el.className = 'c6-base'; $.root.appendChild(el); this.bp = { el, o };
      if (!document.getElementById('c6-base-css')) { const st = document.createElement('style'); st.id = 'c6-base-css'; st.textContent = `
        #c6-ui .c6-base { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(4,5,8,.66); pointer-events:auto; z-index:6; }
        #c6-ui .c6-base .bp { width:900px; max-width:94%; max-height:92%; overflow:auto; padding:16px 22px; border-radius:14px; background:linear-gradient(180deg, rgba(34,20,12,.96), rgba(14,10,20,.97)); border:2px solid rgba(255,201,74,.5); color:#eee; font:500 16px/1.35 var(--body, system-ui); }
        #c6-ui .c6-base h3 { margin:0 0 4px; font:400 30px/1.1 'Secular One','Bebas Neue',sans-serif; color:#ffc94a; } #c6-ui .c6-base .cash { color:#7dffb0; font-weight:800; }
        #c6-ui .c6-base .grid { display:grid; grid-template-columns:1fr 1fr; gap:10px 16px; margin-top:8px; } #c6-ui .c6-base section { background:rgba(255,255,255,.05); border-radius:10px; padding:8px 12px; }
        #c6-ui .c6-base h4 { margin:0 0 6px; font:700 15px/1 var(--body, system-ui); letter-spacing:1px; color:#ffc94a; text-transform:uppercase; }
        #c6-ui .c6-base .row { display:flex; align-items:center; justify-content:space-between; gap:8px; margin:4px 0; } #c6-ui .c6-base .row span { flex:1; min-width:0; }
        #c6-ui .c6-base button { min-height:40px; padding:6px 12px; border-radius:9px; border:2px solid rgba(255,255,255,.35); background:rgba(255,255,255,.1); color:#fff; font:700 15px/1 var(--body, system-ui); cursor:pointer; white-space:nowrap; }
        #c6-ui .c6-base button[disabled] { opacity:.4; } #c6-ui .c6-base kbd { margin-inline-start:6px; font-size:11px; opacity:.7; }
        #c6-ui .c6-base .muted { opacity:.6; font-size:14px; } #c6-ui .c6-base .foot { display:flex; justify-content:center; margin-top:10px; }
        @media (max-height: 520px) { #c6-ui .c6-base .bp { padding:8px 12px; font-size:13px; } #c6-ui .c6-base h3 { font-size:20px; } #c6-ui .c6-base button { min-height:34px; font-size:13px; } }
        @media (max-width: 700px) { #c6-ui .c6-base .grid { grid-template-columns:1fr; } }`; document.head.appendChild(st); }
      const keys = {};
      const draw = () => {
        const b = this.base(), inc = this.income(b); let k = 0; for (const x of Object.keys(keys)) delete keys[x];
        const B = (id, label, dis) => { k++; const kk = k <= 9 ? String(k) : ''; if (kk) keys['Digit' + kk] = id; return `<button type="button" data-b="${id}"${dis ? ' disabled' : ''}>${label}${kk ? '<kbd>' + kk + '</kbd>' : ''}</button>`; };
        const car = b.car && CARS[b.car] ? b.car : (b.cars[0] || 'lowrider'), nm = c => (CARS[c] ? CARS[c][LANG === 'he' ? 'he' : 'en'] : c);
        const up = id => { const lv = b.up[id] | 0, c = UPS[id].cost[lv]; return `<div class="row"><span>${t(id === 'vest' ? 'c6_bs_vest' : 'c6_bs_plate')} · <b>${t('c6_bs_lvl', { n: this.ltr(String(lv)) })}</b></span>${lv >= 2 ? `<span class="muted">${t('c6_bs_max')}</span>` : B('up_' + id, t('c6_bs_buy', { c: this.ltr(money(c)) }), b.cash < c)}</div>`; };
        const gun = id => `<div class="row"><span>${t('c6_bs_gun', { n: this.nameOf(id) })}: <b>${this.ltr(b.arms[id] || 'ARAK-15')}</b></span>${B('gun_' + id, t('c6_bs_next'))}</div>`;
        const job = id => { const done = b.side[id]; return `<div class="row"><span>${t(id === 'collect' ? 'c6_bs_j1' : 'c6_bs_j2')}${done ? ' · <b>' + t('c6_bs_doneJ') + '</b>' : ''}</span>${o.job ? B('job_' + id, t(done ? 'c6_bs_again' : 'c6_bs_go')) : ''}</div>`; };
        el.innerHTML = `<div class="bp"><h3>${t('c6_bs_t')}</h3><div>${t('c6_bs_cash')}: <span class="cash">${this.ltr(money(b.cash))}</span></div><div class="grid">
          <section><h4>${t('c6_bs_gar')}</h4><div class="row"><span>${t('c6_bs_car')}: <b>${nm(car)}</b> <span class="muted">(${this.ltr(String(b.cars.length))})</span></span>${B('car', t('c6_bs_next'), b.cars.length < 2)}</div></section>
          <section><h4>${t('c6_bs_arm')}</h4>${gun('gefen')}${gun('erez')}</section>
          <section><h4>${t('c6_bs_up')}</h4>${up('vest')}${up('plate')}</section>
          <section><h4>${t('c6_bs_side')}</h4>${job('collect')}${job('steal')}</section>
          <section style="grid-column:1/-1"><h4>${t('c6_bs_terr')}</h4><div class="row"><span><b>${t('c6_bs_south')}</b> · ${t('c6_bs_inc', { c: this.ltr(money(inc)) })}</span>${B('take', t('c6_bs_take'), inc <= 0)}</div><div class="muted">${t('c6_bs_more')}</div></section>
          </div><div class="foot"><button type="button" data-b="close">${t('c6_bs_close')}<kbd>B</kbd></button></div></div>`;
        for (const bt of el.querySelectorAll('button[data-b]')) bt.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!bt.disabled) act(bt.dataset.b); });
      };
      const act = id => {
        const b = this.base(); this.sfx('click', { vol: 0.6 });
        if (id === 'close') { this.basePanelOff(); if (o.close) o.close(); return; }
        if (id === 'car') { const i = b.cars.indexOf(b.car); b.car = b.cars[(i + 1) % b.cars.length] || 'lowrider'; this.baseSet(b); if (o.car) o.car(b.car); }
        else if (id.indexOf('gun_') === 0) { const who = id.slice(4), list = ARMS.filter(w => b.owned.indexOf(w) >= 0), i = list.indexOf(b.arms[who] || 'ARAK-15'); b.arms[who] = list[(i + 1) % list.length]; this.baseSet(b); }
        else if (id.indexOf('up_') === 0) { const u = id.slice(3), lv = b.up[u] | 0, c = UPS[u].cost[lv]; if (lv >= 2) return; if (b.cash < c) { this.toast('c6_bs_poor', '#ff8a7a'); return; } b.cash -= c; b.up[u] = lv + 1; this.baseSet(b); this.toast('c6_t_bought', '#7dffb0'); this.sfx('checkpoint'); }
        else if (id === 'take') { const inc = this.income(b); if (inc > 0) { b.cash += inc; b.last = Date.now(); this.baseSet(b); this.toast2('c6_t_cash', { c: this.ltr(money(inc)) }); this.sfx('cash'); } }
        else if (id.indexOf('job_') === 0) { this.basePanelOff(); if (o.job) o.job(id.slice(4)); return; }
        draw();
      };
      const kd = e => { if (!el.isConnected) return; if (e.code === 'KeyB' || e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); act('close'); return; } const id = keys[e.code]; if (id) { e.preventDefault(); e.stopPropagation(); const bt = el.querySelector(`button[data-b="${id}"]`); if (bt && !bt.disabled) act(id); } };
      window.addEventListener('keydown', kd, true); this.bp.kd = kd;
      draw(); this.onLeave(() => this.basePanelOff());
      return { act, draw };
    },
    basePanelOff() { const p = this.bp; if (!p) return; this.bp = null; try { window.removeEventListener('keydown', p.kd, true); } catch (e) {} p.el.remove(); }
  });

  /* ============================================================================================ 23:38: the party, the two of them outside, Ido upstairs */
  S6.def('party', function () {
    const run = this.run, T = this.H.T;
    this.useRoom({ bg: 0x05060a, amb: 0.24, sun: 0.1, sky: 0x5a5478, gnd: 0x141010, grade: 0.34, fog: [0x05060a, 18, 46], exposure: 0.94 });
    // the warehouse, ours now: the office up on the back wall (its floor at y 3.25) behind glass, stairs, the roller door open to the yard
    this.box(30, 0.1, 22, 0x4a4b50, 0, -0.1, 0, { rough: 0.7 }); this.box(30, 7, 0.3, 0x55534d, 0, 0, -11); this.box(0.3, 7, 22, 0x4e4c47, -15, 0, 0); this.box(0.3, 7, 22, 0x4e4c47, 15, 0, 0);
    this.box(18, 7, 0.3, 0x55534d, -6, 0, 11); this.box(4, 2.6, 0.3, 0x55534d, 13, 4.4, 11);
    this.box(10, 0.25, 6, 0x5f5a55, -9.5, 3.0, -8); this.box(10, 1.0, 0.08, 0x9fd8e8, -9.5, 3.25, -5.0, { alpha: 0.28 }); this.box(10, 3.0, 0.2, 0x5c5850, -9.5, 0, -5.0);
    for (let i = 0; i < 10; i++) this.box(1.4, 0.18, 0.4, 0x6a6a6a, -3.6, i * 0.32, -5.4 - i * 0.4);
    const DX = -9.5, DZ = -10.0, OY = 3.25;
    this.box(1.8, 0.78, 0.8, 0x3a2c22, DX, OY, DZ); this.box(0.5, 0.18, 0.04, 0x2a1f18, DX + 0.4, OY + 0.5, DZ + 0.41); this.box(0.08, 0.03, 0.02, 0xc9a24a, DX + 0.4, OY + 0.58, DZ + 0.44);
    this.box(0.6, 1.3, 0.5, 0x4a4d55, DX - 3.2, OY, DZ + 0.2, { metal: 0.4 }); this.box(0.5, 0.5, 0.5, 0x222226, DX, OY, DZ + 1.0); this.lamp(0xffd9a0, 0.9, 7, DX - 0.6, OY + 1.4, DZ + 0.2);
    // the party: string lights, a speaker, pizza on a table, a crossed-out crown on the wall
    const lights = []; for (let i = 0; i < 16; i++) lights.push(this.box(0.12, 0.12, 0.12, 0, -12 + i * 1.6, 4.6 + Math.sin(i * 0.9) * 0.25, 2 + Math.cos(i) * 0.4, { mat: this.mat(0xffffff, { emissive: [0xff5a7a, 0xffd25a, 0x5af0ff, 0x8aff7a][i % 4], glow: 2.2 }), shadow: false }));
    this.lamp(0xff7ab0, 1.2, 16, -4, 4, 2); this.lamp(0x6ad8ff, 1.0, 16, 6, 4, 0); this.lamp(0xffd9a0, 0.8, 12, 2, 3, 6);
    this.box(2.4, 0.78, 1.0, 0x30251c, 1.5, 0, 1.6); for (let i = 0; i < 3; i++) { this.box(0.42, 0.05, 0.42, 0xd8b27a, 0.8 + i * 0.6, 0.78, 1.6); this.cyl(0.18, 0.02, 0xd04a2a, 0.8 + i * 0.6, 0.83, 1.6); }
    this.box(0.7, 1.5, 0.6, 0x111216, 6.4, 0, -3.5); this.box(0.5, 0.5, 0.06, 0x2a2b30, 6.4, 0.9, -3.18);
    const crownT = this.tex(256, 256, (c, w, h) => { c.fillStyle = '#e9e2cf'; c.fillRect(0, 0, w, h); PG.crown(c, w / 2, h / 2 + 10, 1.5); c.strokeStyle = '#c0281c'; c.lineWidth = 14; c.beginPath(); c.moveTo(30, 30); c.lineTo(w - 30, h - 30); c.stroke(); });
    this.pic(1.3, 1.3, crownT, 4, 2.4, -10.8);
    this.carProp('lowrider', '#0b0b0d', 9.5, -5.5, -0.4); this.carProp('suv', '#0b0b0d', 10.5, 2.2, 0.2);
    const city = this.tex(1024, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a0c18'); g.addColorStop(1, '#241a2a'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = ['#ffd98a', '#fff3d0', '#9fd0ff', '#ff9a6a'][i % 4]; c.globalAlpha = 0.4 + Math.random() * 0.6; c.fillRect(Math.random() * w, h * 0.55 + Math.random() * h * 0.45, 1.5, 1.5); } c.globalAlpha = 1; for (let i = 0; i < 40; i++) { const x = Math.random() * w, hh = 20 + Math.random() * 70; c.fillStyle = '#0d0e16'; c.fillRect(x, h - hh, 14 + Math.random() * 20, hh); } });
    this.pic(60, 15, city, 12, 0, 40); this.box(30, 0.08, 30, 0x2e2f33, 8, -0.1, 26);
    this.put('dolev', -1.5, 0, 3.6, 2.4, 'board'); this.put('nehorai', -0.4, 0, 3.2, -2.2, 'laugh'); this.put('yoav', 2.6, 0, 1.0, -0.7, 'sip'); this.put('hadar', -3.6, 0, 0.6, 0.6, 'dance');
    this.put('gefen', 11.5, 0, 14.2, 0.45, 'idle'); this.put('erez', 12.9, 0, 14.0, -0.55, 'crossed'); this.put('ido', 0.2, 0, -0.8, PI, 'idle');
    this.music('la_orchid', 0.6); this.amb(0.2, { night: 1 }); this.card(6, 4.5); this.fadeIn(0.9);
    let tt = 0, stage = 0, glow = null, glowK = 0, fUI = null, near = false;
    this.sceneTick = dt => { tt += dt; this.rigsTick(dt); this.movesTick(dt); lights.forEach((m, i) => { m.material.emissiveIntensity = 1.4 + Math.sin(tt * 3 + i) * 0.9; });
      if (glow) { const r = this.rig('ido').group; glow.position.set(r.position.x + Math.cos(r.rotation.y) * 0.34, r.position.y + 0.92, r.position.z - Math.sin(r.rotation.y) * 0.34); glow.intensity = glowK * (1.6 + Math.sin(tt * 11) * 0.6); }
      if (stage === 1) step1(dt); };
    // Ido upstairs: a walker on the office floor
    const office = () => {
      if (run !== this.run || stage !== 0) return; stage = 1; this.cine(false); this.cutLines(); this.skipFn = null; this.music('creep', 0.3);
      this.put('ido', -5.0, OY, -6.4, -PI / 2, 'idle');
      this.walker({ x: -5.0, z: -6.4, y: OY, yaw: -PI / 2 - 0.25, rig: this.rig('ido'), speed: 2.4, eye: 1.55, dist: 2.9, fov: 58, bounds: { x0: -14.3, x1: -4.6, z0: -10.7, z1: -5.4 },
        blocks: [{ x0: DX - 0.9, x1: DX + 0.9, z0: DZ - 0.4, z1: DZ + 0.4 }, { x0: DX - 3.5, x1: DX - 2.9, z0: DZ - 0.05, z1: DZ + 0.45 }] });
      this.obj('c6_o8', ['c6_o8a']); this.say('ido', 'c6_8_i0'); this.tipLine(t(Input.touchMode ? 'c6_h_walkT' : 'c6_h_walk')); this.at(this.k(8), () => { if (run === this.run && stage === 1) this.tipLine(''); });
    };
    const step1 = dt => {
      const w = this.walk; if (!w) return;
      if (this.T.bot) { const tx = DX + 0.4, tz = DZ + 1.05, d = Math.hypot(tx - w.x, tz - w.z); if (d > 0.3) { const s = Math.min(d, 2.4 * dt * (this.T.fast ? 3 : 1)); w.x += (tx - w.x) / d * s; w.z += (tz - w.z) / d * s; w.rig.group.position.set(w.x, OY, w.z); } }
      const d = Math.hypot(w.x - (DX + 0.4), w.z - (DZ + 1.0)); this.label(0, d > 1.5 ? this.toScreen(DX, OY + 1.4, DZ) : null, t('c6_m_desk'), '#ffc94a');
      const nn = d < 1.5; if (nn !== near) { near = nn; this.btns(nn ? [{ id: 'drawer', label: 'c6_b_drawer', keys: ['KeyE'], fn: drawer }] : null); }
      if (nn && this.T.bot) drawer();
    };
    // the black folder: Gefen, Erez, the crew at home, Katzir, and the last page
    const drawer = () => {
      if (stage !== 1) return; stage = 2; this.btns(null); this.labelsOff(); if (this.walk) this.walk.off = true; this.sfx('door', { vol: 0.5 }); this.obj('c6_o8', ['c6_o8a', 'c6_o8b']);
      this.cam([DX + 1.3, OY + 1.7, DZ + 1.6], [DX + 0.3, OY + 0.7, DZ + 0.2], 42);
      const P = (ids, o) => this.portrait(ids, o), pics = { g: P(['gefen'], { outfit: 'combat' }), e: P(['erez']), c: P(['gefen', 'ido', 'hadar', 'yoav', 'dolev', 'nehorai'], { w: 520, h: 300, fov: 30, dist: 4.6, cy: 1.45, gap: 0.58, bg: 0x8aa0b8 }), d: P(['darkido'], { bg: 0x3a3c42, side: -1.4 }) };
      fUI = this.folderUI([
        { draw: (c, w, h) => { PG.paper(c, w, h, '#2a2b30'); photo(c, pics.g, w * 0.36, h * 0.44, 240, 300, -0.05, t('c6_pp1')); PG.stamp(c, 'TARGET', w * 0.74, h * 0.3, 0.12, 'rgba(200,40,30,.85)'); PG.crown(c, w * 0.76, h * 0.68, 0.7); }, line: ['ido', 'c6_8_i1'] },
        { draw: (c, w, h) => { PG.paper(c, w, h, '#2a2b30'); photo(c, pics.e, w * 0.36, h * 0.44, 240, 300, 0.04, t('c6_pp2')); PG.say(c, 'TLV > LAX', w * 0.74, h * 0.36, { al: 'c', size: 40, w: 800, color: '#e9e2cf', font: "'Courier New', monospace" }); PG.crown(c, w * 0.76, h * 0.68, 0.7); }, line: ['ido', 'c6_8_i2'] },
        { draw: (c, w, h) => { PG.paper(c, w, h, '#2a2b30'); photo(c, pics.c, w / 2, h * 0.44, 560, 324, -0.02, t('c6_pp3')); }, line: ['ido', 'c6_8_i3'] },
        { draw: (c, w, h) => { PG.paper(c, w, h, '#2a2b30'); const k = document.createElement('canvas'); k.width = 520; k.height = 320; const q = k.getContext('2d'), g = q.createLinearGradient(0, 0, 0, 320); g.addColorStop(0, '#9cc4e4'); g.addColorStop(0.6, '#e8d8b0'); g.addColorStop(1, '#b89a5a'); q.fillStyle = g; q.fillRect(0, 0, 520, 320);
            q.fillStyle = '#7a8a5a'; q.beginPath(); q.moveTo(0, 230); for (let x = 0; x <= 520; x += 20) q.lineTo(x, 210 + Math.sin(x * 0.02) * 18); q.lineTo(520, 320); q.lineTo(0, 320); q.fill(); for (let i = 0; i < 14; i++) { q.fillStyle = i % 3 ? '#e9e0cc' : '#c98a5a'; q.fillRect(40 + i * 32, 186 - (i % 4) * 6, 24, 30 + (i % 4) * 6); q.fillStyle = '#a5523a'; q.fillRect(38 + i * 32, 182 - (i % 4) * 6, 28, 6); }
            q.fillStyle = '#8a8f96'; q.fillRect(440, 90, 10, 110); q.fillRect(424, 70, 42, 26); q.fillStyle = '#3e5a2a'; for (let i = 0; i < 8; i++) { q.beginPath(); q.arc(20 + i * 66, 250, 16, 0, 6.3); q.fill(); }
            photo(c, k, w / 2, h * 0.42, 560, 340, 0.02, t('c6_pp4')); PG.say(c, t('c6_pp4s'), w / 2, h - 40, { al: 'c', size: 20, color: '#e9e2cf' }); }, line: ['ido', 'c6_8_i4'] },
        { draw: (c, w, h) => { PG.paper(c, w, h, '#e9e2cf'); photo(c, pics.d, w * 0.3, h * 0.45, 240, 300, -0.03, ''); PG.say(c, t('c6_pp5h'), w * 0.72, 70, { al: 'c', size: 20, w: 800, color: '#7a1b14' });
            const L = ['IDO HIDNA', 'STATUS: PRESUMED DEAD', 'LAST SEEN: 2019']; c.direction = 'ltr'; L.forEach((s, i) => { c.font = (i ? '700 26px' : '800 40px') + " 'Courier New', monospace"; c.fillStyle = i === 1 ? '#a3291f' : '#1d1e22'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(s, w * 0.52, 170 + i * 70); });
            PG.crown(c, w * 0.72, h - 90, 0.55); }, line: ['ido', 'c6_8_i5'] }
      ], { title: t('c6_fold_t2'), done: titan });
    };
    // the glove: Titan
    const titan = () => {
      stage = 3; this.walk = null; this.sticks = false; this.lookOn(false); this.cine(true); this.put('ido', DX + 0.4, OY, DZ + 1.7, 0.2, 'idle');
      glow = new T.PointLight(0xb48cff, 0, 4, 1.6); this.scene.add(glow); this.props.push(glow);
      this.cam([DX + 1.5, OY + 1.55, DZ + 4.0], [DX + 0.4, OY + 1.25, DZ + 1.7], 36); this.camTo([DX + 1.1, OY + 1.58, DZ + 3.5], [DX + 0.4, OY + 1.3, DZ + 1.7], 30, 8);
      this.lines([0.4, () => { glowK = 1; this.sfx('riser'); this.pose('ido', 'flash'); }, 0.9, ['titan', 'c6_8_t1'], () => { this.pose('ido', 'startled'); }, ['ido', 'c6_8_i6'], ['titan', 'c6_8_t2'],
        () => { this.cam([DX + 0.75, OY + 1.62, DZ + 2.75], [DX + 0.45, OY + 1.58, DZ + 1.7], 28); this.pose('ido', 'idle'); }, ['ido', 'c6_8_i7'], ['titan', 'c6_8_t3'], 1.0, () => { glowK = 0.2; }, 0.6],
        () => { if (run === this.run) this.cut(() => this.go('estate'), 0.9); });
    };
    // the opening: the party, then the two of them outside
    this.cine(true); this.cam([9, 3.2, 8.5], [-2, 1.2, 1], 52); this.camTo([7.5, 2.8, 7], [-2, 1.2, 1], 48, 9);
    this.skipFn = () => { this.cutLines(); this.fadeIn(0.4); office(); };
    this.lines([0.8, ['yoav', 'c6_8_y1'], ['hadar', 'c6_8_h1'], ['nehorai', 'c6_8_n1'], ['dolev', 'c6_8_d1'],
      () => { this.cam([10.6, 1.55, 18.2], [12.2, 1.5, 14.1], 38); this.camTo([11.0, 1.55, 17.4], [12.2, 1.5, 14.1], 32, 14); }, ['erez', 'c6_8_e1'], ['gefen', 'c6_8_g1'], ['erez', 'c6_8_e2'],
      () => { this.pose('gefen', 'laugh'); }, 0.8, () => { this.pose('gefen', 'idle'); }, ['gefen', 'c6_8_g2'], ['erez', 'c6_8_e3'], 0.6,
      () => { this.cam([-1.2, 1.7, 2.6], [-3.6, 1.8, -5.6], 40); this.walkTo('ido', -3.6, -4.6, 2.4, 'walk'); }, 2.4], () => { this.skipFn = null; if (run === this.run) office(); });
    this.winFn = () => { if (stage === 0 && this.skipFn) { const f = this.skipFn; this.skipFn = null; f(); } else if (stage === 1) drawer(); else if (stage === 2 && fUI) { while (fUI.open && fUI.i < 4) fUI.turn(1); fUI.close(); } };
    this.info = () => ({ stage, page: fUI ? fUI.i : -1, wx: this.walk ? Math.round(this.walk.x * 10) / 10 : null, wz: this.walk ? Math.round(this.walk.z * 10) / 10 : null });
  });

  /* ============================================================================================ meanwhile: the mansion in Beverly Hills */
  S6.def('estate', function () {
    const run = this.run;
    this.useRoom({ bg: 0x020308, amb: 0.3, sun: 0.12, sky: 0x6a7aa8, gnd: 0x141018, grade: 0.32, exposure: 1.0 });
    this.box(16, 0.1, 12, 0x121012, 0, -0.1, 0, { rough: 0.35, metal: 0.1 }); this.box(16, 6, 0.3, 0x2c2a30, 0, 0, 6); this.box(0.3, 6, 12, 0x2c2a30, -8, 0, 0); this.box(0.3, 6, 12, 0x2c2a30, 8, 0, 0);
    const city = this.tex(2048, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#04050c'); g.addColorStop(0.55, '#16142a'); g.addColorStop(1, '#3a2230'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 4200; i++) { c.fillStyle = ['#ffd98a', '#fff3d0', '#9fd0ff', '#ff9a6a', '#ffffff'][i % 5]; c.globalAlpha = 0.35 + Math.random() * 0.65; c.fillRect(Math.random() * w, h * 0.52 + Math.pow(Math.random(), 0.7) * h * 0.48, 2, 2); }
      c.globalAlpha = 1; for (let i = 0; i < 26; i++) { const x = 600 + Math.random() * 700, hh = 60 + Math.random() * 160, ww = 26 + Math.random() * 40; c.fillStyle = '#0b0c14'; c.fillRect(x, h * 0.62 - hh, ww, hh); c.fillStyle = 'rgba(255,220,150,.5)'; for (let k = 0; k < 18; k++) c.fillRect(x + 4 + Math.random() * (ww - 8), h * 0.62 - hh + 6 + Math.random() * (hh - 12), 3, 3); } });
    this.pic(15.4, 5.6, city, 0, 0.1, -5.9); this.box(16, 0.3, 0.3, 0x1a1a1e, 0, 5.7, -5.95); for (let i = -2; i <= 2; i++) this.box(0.14, 6, 0.14, 0x1a1a1e, i * 3.8, 0, -5.9);
    this.box(2.8, 0.76, 1.2, 0x2a1a12, -2.6, 0, 1.6); this.box(0.9, 1.1, 0.9, 0x5b1a1e, -2.6, 0, 2.8); this.box(3.6, 0.04, 2.4, 0x5b1a1e, 2.4, 0, 1.0);
    this.cyl(0.08, 1.6, 0xc9a24a, 5.8, 0, 3.6); this.lamp(0xffd9a0, 0.6, 7, 5.8, 1.8, 3.6); this.lamp(0x7a8ad8, 0.32, 12, 0, 3, -4); const face = this.lamp(0xffe8c8, 0, 3, 0.4, 1.8, -3.2);
    const D = this.put('darkido', 0.4, 0, -4.2, PI, 'phone');
    this.music('creep', 0.5); this.amb(0.1, { night: 1 }); this.cine(true); this.fadeIn(1.0);
    let turn = -1;
    this.sceneTick = dt => { this.rigsTick(dt); if (turn >= 0 && D) { turn = Math.min(1, turn + dt / this.k(1.4)); const e = turn * turn * (3 - 2 * turn); D.group.rotation.y = lerp(PI, 0.15, e); face.intensity = e * 1.2; } };
    this.title('c6_9_t', 3.5, 'c6_9_s');
    this.cam([0.9, 1.7, 3.6], [0.4, 1.5, -4.6], 46); this.camTo([0.7, 1.68, 1.8], [0.4, 1.55, -4.6], 40, 7);
    const done = () => { if (run === this.run) this.cut(() => this.go('end'), 1.0); };
    this.skipFn = () => { this.cutLines(); done(); };
    this.lines([3.2, ['aide', 'c6_9_a1', { radio: true }], 1.2, () => { turn = 0; this.sfx('cloth', { vol: 0.4 }); }, 1.5,
      () => { this.pose('darkido', 'idle'); this.cam([0.62, 1.66, -2.9], [0.4, 1.62, -4.2], 26); this.camTo([0.55, 1.66, -3.15], [0.4, 1.63, -4.2], 22, 6); }, 0.6, ['darkido', 'c6_9_d1'], 1.4], () => { this.skipFn = null; done(); });
    this.winFn = () => { if (this.skipFn) { const f = this.skipFn; this.skipFn = null; f(); } };
    this.info = () => ({ turn: Math.round(turn * 100) / 100 });
  });

  /* ============================================================================================ the results */
  S6.def('end', function () {
    const H = this.H, s = this.save, F = s.flags || {}; if (!H) return;
    if (!this.base().base) this.baseReward('compound');
    const d = this.done(); d.done = true; d.t = Math.round(s.t || this.playT); d.c5 = s.choice; ls.set('kotc_crew6_done', JSON.stringify(d)); try { localStorage.removeItem('kotc_crew6_cp'); } catch (e) {}
    this.ended = true; this.black();
    const b2 = this.base(), old = document.getElementById('hresults'); if (old) old.remove();
    const el = document.createElement('section'); el.id = 'hresults'; el.className = 'screen c6-res'; el.style.zIndex = 9;
    const rows = [[t('c6_r_erez'), t('c6_r_erezV')], [t('c6_r_base'), t('c6_r_baseV')], [t('c6_r_gar'), t('c6_r_garV', { n: this.ltr(String(b2.cars.length)) })], [t('c6_r_terr'), t('c6_r_terrV')],
      [t('c6_r_c5'), t('c6_ch' + (s.choice === 'B' ? 'B' : 'A'))], [t('c6_r_mgr'), t(F.mgr === 'reached' ? 'c6_r_mgrR' : 'c6_r_mgrC')], [t('c6_bs_cash'), this.ltr(money(b2.cash))], [t('c6_r_time'), this.ltr(this.clock(s.t || this.playT))]];
    el.innerHTML = `<div class="c6-bg"></div><div class="panel"><span class="c6-pass">${t('c6_fin_pass')}</span><h2>${t('c6_fin_t')}</h2><p>${t('c6_fin_s')}</p><p class="c6-end">${t('c6_fin_e')}</p>
      <div class="statlist">${rows.map(r => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div>
      <button class="btn big" type="button" data-a="world">${t('c6_r_world')}</button><button class="btn" type="button" data-a="menu">${t('c6_r_menu')}</button></div>`;
    H.stage.appendChild(el); this.tipLine(''); this.clearHud(); this.btns(null); if (this.$) this.$.card.classList.remove('on');
    el.querySelector('[data-a=menu]').addEventListener('click', () => { el.remove(); H.quit(); });
    el.querySelector('[data-a=world]').addEventListener('click', () => { el.remove(); this.go('world'); });
    this.onLeave(() => { if (el.isConnected) el.remove(); });
    setTimeout(() => { const bt = el.querySelector('[data-a=world]'); if (bt && el.isConnected) bt.focus(); }, 60);
    this.winFn = () => { el.remove(); this.go('world'); };
    this.info = () => ({ results: true, cars: b2.cars.length, cash: b2.cash });
  });

  /* ============================================================================================ the open city: Gefen with Erez by the warehouse */
  S6.def('world', function () {
    const run = this.run, W = this.useMap('night', 0); if (!W) return;
    this.ended = true; const gy = W.ground(CPD.x, CPD.z);
    this.music('la_day', 0.35); this.amb(0.45, { la: 1, night: 1 }); this.fadeIn(0.9);
    // the warehouse's gate on the east kerb: ours now (a crossed-out crown)
    const crownT = this.tex(256, 256, (c, w, h) => { c.fillStyle = '#e9e2cf'; c.fillRect(0, 0, w, h); PG.crown(c, w / 2, h / 2 + 10, 1.5); c.strokeStyle = '#c0281c'; c.lineWidth = 14; c.beginPath(); c.moveTo(30, 30); c.lineTo(w - 30, h - 30); c.stroke(); });
    for (let i = 0; i < 8; i++) this.box(0.1, 2.6, 2.4, 0x4a4f57, BASE.x + 4.4, gy, CPD.z - 14 + i * 2.5, { metal: 0.6, rough: 0.5, alpha: 0.6 });
    this.box(0.3, 3.2, 0.3, 0x2a2b30, BASE.x + 4.4, gy, CPD.z - 15.4); this.box(0.3, 3.2, 0.3, 0x2a2b30, BASE.x + 4.4, gy, CPD.z + 5.6);
    this.pic(1.6, 1.6, crownT, BASE.x + 4.2, gy + 2.2, CPD.z - 4, { ry: -PI / 2 }); this.lamp(0xffd9a0, 1.3, 18, BASE.x + 2, gy + 4.5, CPD.z - 4);
    if (!this.base().base) this.baseReward('compound');      // a roam reached without the results screen (an old save): the rewards first
    const b = this.base(), kind = CARS[b.car] ? b.car : 'lowrider';
    const park = this.veh(kind, CARS[kind].c, CPD.x + 5.6, CPD.z - 4, PI, { seed: 4 });
    this.put('erez', CPD.x + 7.6, gy, CPD.z - 6.2, -1.2, 'crossed');
    let mode = 'foot', driver = 'gefen', job = null, panel = false, bkey = '';
    const w = this.walker({ x: BASE.x + 2.0, z: CPD.z + 3.5, y: gy, yaw: PI + 0.5, rig: this.rig('gefen'), speed: 2.8, eye: 1.55, dist: 3.4, fov: 60, bounds: { x0: CPD.x + 1, x1: BASE.x + 3.8, z0: CPD.z - 16, z1: CPD.z + 6 },
      blocks: [{ x0: CPD.x + 4.6, x1: CPD.x + 6.6, z0: CPD.z - 6.6, z1: CPD.z - 1.4 }, { x0: CPD.x + 7.2, x1: CPD.x + 8.0, z0: CPD.z - 6.6, z1: CPD.z - 5.8 }] });
    this.put('gefen', w.x, gy, w.z, w.yaw, 'idle');
    this.obj('c6_o10', ['c6_o10a']); this.tipLine(t(Input.touchMode ? 'c6_h_walkT' : 'c6_h_walk'));
    this.lines([1.0, ['erez', 'c6_10_e1'], ['gefen', 'c6_10_g1'], ['erez', 'c6_10_e2']]);
    const setBtns = L => { const k = L.map(x => x.id + (x.label || '')).join(); if (k !== bkey) { bkey = k; this.btns(L.length ? L : null, true); } };
    const openBase = () => {
      if (panel) return; panel = true; bkey = ''; this.btns(null); if (mode === 'drive') this.park(true); if (this.walk) this.walk.off = true;
      this.basePanel({ close: () => { panel = false; if (mode === 'drive') this.park(false); if (this.walk) this.walk.off = false; }, job: id => { panel = false; if (mode === 'drive') this.park(false); if (this.walk) this.walk.off = false; startJob(id); }, car: () => { if (mode === 'drive') { panel = false; this.basePanelOff(); reopen(); } } });
    };
    // the drive: Gefen or Erez at the wheel, the other one beside him
    const goal = () => { try { if (job && job.id === 'collect') { const q = JOBS.collect.pts[job.i]; HRide.goal(q ? q[0] : BASE.x, q ? q[1] : BASE.z, t(q ? 'c6_m_stop' : 'c6_m_base')); } else if (job && job.id === 'steal' && !job.got) HRide.goal(JOBS.steal.at[0], JOBS.steal.at[1], t('c6_m_steal')); else HRide.goal(BASE.x, BASE.z, t('c6_m_base')); } catch (e) {} };
    const reopen = (at, speed) => {
      const c = this.car(), p = at || (c ? { x: c.x, z: c.z, h: c.h } : { x: CPD.x + 5.6, z: CPD.z - 4, h: PI });
      const bb = this.base(), kk = CARS[bb.car] ? bb.car : 'lowrider'; let rig = null; if (kk !== 'pickup') { try { rig = HLAKit.vehicle(kk, { color: CARS[kk].c, seed: 4, lights: true }); } catch (e) { rig = null; } }
      const crew = driver === 'gefen' ? ['gefen', 'erez'] : ['erez', 'gefen'], route = [[p.x, p.z], [p.x + Math.sin(p.h) * 60, p.z + Math.cos(p.h) * 60]];
      bkey = ''; const S = this.drive({ route, at: { x: p.x, z: p.z, h: p.h }, speed: speed || 0, rig, vehicle: kk === 'pickup' ? 'pickup' : 'van', color: CARS[kk].c, crew, tick: (dt, car) => tick(dt, car) });
      if (S) goal();
    };
    const toDrive = () => {
      if (mode !== 'foot') return; mode = 'drive'; this.walk = null; this.sticks = false; this.lookOn(false); bkey = ''; this.btns(null); this.labelsOff(); try { park.group.visible = false; } catch (e) {}
      try { this.rig('erez').group.visible = false; } catch (e) {}
      this.obj('c6_o10', ['c6_o10a', 'c6_o10b']); this.tipLine(t(Input.touchMode ? 'c6_h_worldT' : 'c6_h_world')); this.at(this.k(10), () => { if (run === this.run) this.tipLine(''); });
      reopen({ x: CPD.x + 5.6, z: CPD.z - 4, h: PI }, 0);
    };
    const swap = () => { if (mode !== 'drive' || panel) return; driver = driver === 'gefen' ? 'erez' : 'gefen'; this.say(driver, driver === 'erez' ? 'c6_10_sw' : 'c6_10_swG'); reopen(null, 0); };
    // the side jobs
    const startJob = id => {
      if (mode !== 'drive') toDrive(); job = { id, i: 0, t: 0, got: false }; this.sfx('checkpoint');
      if (id === 'collect') this.obj('c6_j1_t', ['c6_j1_a']); else { this.obj('c6_j2_t', ['c6_j2_a']); job.veh = this.veh('pickup', '#202226', JOBS.steal.at[0] - 5.6, JOBS.steal.at[1], 0, { seed: 6 }); }
      goal();
    };
    const jobDone = () => { const bb = this.base(), pay = JOBS[job.id].pay; bb.side[job.id] = 1; bb.cash += pay; if (job.id === 'steal' && bb.cars.indexOf('pickup') < 0) bb.cars.push('pickup'); this.baseSet(bb); this.toast2('c6_j_ok', { c: this.ltr(money(pay)) }, '#7dffb0'); this.sfx('cash'); job = null; this.obj('c6_o10', ['c6_o10a', 'c6_o10b']); this.chipDel('job'); goal(); };
    const steal = () => { if (!job || job.id !== 'steal' || job.got) return; job.got = true; try { job.veh.group.visible = false; } catch (e) {} const bb = this.base(); if (bb.cars.indexOf('pickup') < 0) bb.cars.push('pickup'); bb.car = 'pickup'; this.baseSet(bb); this.obj('c6_j2_t', ['c6_j2_a', 'c6_j2_b']); this.sfx('door'); reopen({ x: JOBS.steal.at[0] - 5.6, z: JOBS.steal.at[1], h: PI }, 0); };
    const tick = (dt, car) => {
      if (!car || panel) return;
      const dB = Math.hypot(car.x - BASE.x, car.z - BASE.z), nb = dB < 30 && Math.abs(car.vf || 0) < 4, nearP = job && job.id === 'steal' && !job.got && Math.hypot(car.x - JOBS.steal.at[0], car.z - JOBS.steal.at[1]) < 14;
      const L = [{ id: 'sw', label: driver === 'gefen' ? 'c6_b_swE' : 'c6_b_swG', keys: ['KeyQ'], fn: swap }]; if (nb) L.push({ id: 'base', label: 'c6_b_base', keys: ['KeyB'], fn: openBase }); if (nearP) L.push({ id: 'steal', label: 'c6_b_steal', keys: ['KeyF'], fn: steal }); setBtns(L);
      if (!job) return;
      if (job.id === 'collect') {
        job.t += dt; const left = JOBS.collect.time - job.t; this.chip('job', t('c6_j1_t'), this.ltr(this.clock(left)), left < 30 ? '#ff8a7a' : '#ffc94a', clamp(left / JOBS.collect.time, 0, 1), left < 30);
        const q = JOBS.collect.pts[job.i];
        if (q && Math.hypot(car.x - q[0], car.z - q[1]) < 16) { job.i++; this.toast2('c6_t_cash', { c: this.ltr(money(10000)) }); this.sfx('cash'); if (job.i >= JOBS.collect.pts.length) this.obj('c6_j1_t', ['c6_j1_a', 'c6_j1_b']); goal(); }
        else if (!q && dB < 24) jobDone();
        else if (left <= 0) { this.toast('c6_j1_f', '#ff8a7a'); job = null; this.chipDel('job'); this.obj('c6_o10', ['c6_o10a', 'c6_o10b']); goal(); }
      } else if (job.id === 'steal') { if (this.T.bot && nearP) steal(); else if (job.got && dB < 24) jobDone(); }
    };
    // on foot by the gate: to the car (E), or the base (B)
    this.sceneTick = dt => {
      this.rigsTick(dt); if (mode !== 'foot' || !this.walk || panel) return; const ww = this.walk;
      if (this.T.bot) { const tx = CPD.x + 4.2, tz = CPD.z - 4, dd = Math.hypot(tx - ww.x, tz - ww.z); if (dd > 0.4) { const s = Math.min(dd, 2.8 * dt * 3); ww.x += (tx - ww.x) / dd * s; ww.z += (tz - ww.z) / dd * s; ww.rig.group.position.set(ww.x, gy, ww.z); } }
      const dc = Math.hypot(ww.x - (CPD.x + 4.2), ww.z - (CPD.z - 4)), nn = dc < 2.2;
      this.label(0, dc > 2.2 ? this.toScreen(CPD.x + 5.6, gy + 2.2, CPD.z - 4) : null, t('c6_b_drive'), '#7dffb0');
      const L = [{ id: 'base', label: 'c6_b_base', keys: ['KeyB'], fn: openBase }]; if (nn) L.unshift({ id: 'drive', label: 'c6_b_drive', keys: ['KeyE'], fn: toDrive }); setBtns(L);
      if (nn && this.T.bot) toDrive();
    };
    this.winFn = () => { if (mode === 'foot') toDrive(); };
    this.test = { swap, base: openBase, job: id => startJob(id), steal, at: (x, z, h) => { try { HRide.reset({ x, z, h: h || 0, speed: 0 }); } catch (e) {} } };
    this.info = () => { const c = this.car(), bb = this.base(); return { world: true, mode, driver, job: job ? job.id + ':' + (job.i || 0) + (job.got ? ':got' : '') : null, panel, car: c ? [Math.round(c.x), Math.round(c.z)] : null, base: { cash: bb.cash, cars: bb.cars.length, car: bb.car, side: bb.side, up: bb.up, arms: bb.arms } }; };
  });
})();
