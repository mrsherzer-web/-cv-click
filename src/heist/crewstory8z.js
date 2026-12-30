/* HCrewStory8 (src/heist/crewstory8z.js) - the open country behind "Back Home": drive and walk anywhere on the map of Israel.
   h_free   the six cars, the hours of the day, the police, the phone (contacts, fast travel, friends), kiosks and Dolev's stand,
            the house of Gefen's parents (saves the game), the flight to Los Angeles
   h_sit    an evening - or a morning - with the crew at Mitzpe Dor or at the Couch Spot
   The side jobs are crewstory8j.js.

   STATE    kotc_il { tm (hour 0..5), sx, sz, sh, shp (where the car stands, its state), car, cars, wear, solo (drives alone), jobs { id: { n, best } } }
            kotc_base is the one wallet of both countries. Victor's 25 million is written nowhere.
   ENTRY    this.free8 { x, z, h, on ('car' | 'foot'), foot { x, z, yaw }, goal, hp, card { b, s }, kind } or this.from8 ('spot' | 'air'), read once
   INVENTED the kiosks, the stand and their names. They stand on open ground that the map data leaves empty, beside real streets. */
(function () {
  'use strict';
  const S = window.HCrewStory7; if (!S || !S.def8 || !S.SETS8 || !S.circle8 || typeof C7_TEXT !== 'function' || !window.HIL) return;
  const PI = Math.PI, hyp = Math.hypot, { clamp, lerp } = S, def8 = S.def8, SEVEN = S.SEVEN8, PL = S.PL8, CARS = S.CARS8, TIMES = S.TIMES8, IDS = Object.keys(CARS);
  const ang = (dx, dz) => Math.atan2(dx, dz), wrap = a => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; }, money = c => '$' + Math.round(c).toLocaleString('en-US'), r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;

  C7_TEXT({
    c8_p8: ['חזרנו הביתה', 'Back home'], c8_z_o: ['ישראל · זמן חופשי', 'Israel · Free time'],
    c8_z_oa: ['לנסוע לאן שרוצים. בית ההורים של גפן בקציר שומר את המשחק', 'Go anywhere. Gefen’s parents’ house in Katzir saves the game'],
    c8_z_ob: ['T · טלפון: אנשי קשר, נסיעה מהירה, חברים', 'T · phone: contacts, fast travel, friends'], c8_z_obT: ['כפתור הטלפון: אנשי קשר, נסיעה מהירה, חברים', 'The phone button: contacts, fast travel, friends'],
    c8_z_h: ['F לצאת ולהיכנס לרכב · E פעולה ליד מקום · G יעד הבא · M מפה · T טלפון בעצירה', 'F get out and in · E act at a place · G next destination · M map · T phone when stopped'],
    c8_z_hT: ['עוצרים כדי לצאת או לפתוח טלפון · הכפתורים מופיעים ליד כל מקום', 'Stop to get out or open the phone · buttons appear beside every place'],
    c8_z_bPh: ['טלפון', 'Phone'], c8_z_cash: ['ארנק', 'WALLET'], c8_z_home: ['המשחק נשמר בבית', 'Saved at home'],
    c8_z_n_morning: ['בוקר', 'Morning'], c8_z_n_noon: ['צהריים', 'Noon'], c8_z_n_golden: ['אחר הצהריים', 'Late afternoon'], c8_z_n_dusk: ['שקיעה', 'Sunset'], c8_z_n_night: ['לילה', 'Night'], c8_z_n_dawn: ['זריחה', 'Sunrise'],
    // home
    c8_z_rest: ['לנוח עד: {n}', 'Rest until: {n}'], c8_z_cars: ['לבחור רכב', 'Choose a vehicle'], c8_z_carsT: ['הרכבים בארץ', 'Vehicles in Israel'], c8_z_carsS: ['כולם זמינים. הרכב שנבחר מחכה כאן.', 'All of them are available. The one you pick waits here.'],
    // the phone
    c8_z_ph: ['הטלפון של {n}', "{n}'s phone"], c8_z_phC: ['אנשי קשר ומשימות צד', 'Contacts and side jobs'], c8_z_phF: ['נסיעה מהירה', 'Fast travel'], c8_z_phW: ['חברים', 'Friends'], c8_z_phR: ['לשחק שוב את פרק 8', 'Replay chapter 8'],
    c8_z_phRq: ['הפרק מתחיל מההצעה של ויקטור. הכסף, הרכבים והעסקים נשארים.', "The chapter starts from Victor's offer. Money, vehicles and businesses stay."], c8_z_yes: ['להתחיל מחדש', 'Start over'], c8_z_no: ['לא עכשיו', 'Not now'],
    c8_z_mark: ['לסמן במפה', 'Mark on the map'], c8_z_go: ['לנסוע', 'Go'], c8_z_pay: ['תשלום {c}', 'Pays {c}'], c8_z_best: ['שיא: {s}', 'Best: {s}'], c8_z_sun: ['סאני · לוס אנג׳לס', 'Sunny · Los Angeles'], c8_z_sunS: ['הטיסה מחכה בנתב״ג', 'The flight waits at Ben Gurion'],
    c8_z_hopS: ['ממשיכים מ־450 מטר לפני היעד. חוסך את הדרך, לא את ההגעה.', 'Picks up 450 metres before the place. It saves the road, not the arrival.'], c8_z_hopK: ['{k} ק״מ בכביש', '{k} km by road'],
    c8_z_hopC: ['נסיעה מהירה', 'Fast travel'], c8_z_hopD: ['{n} · דילגנו על {k} ק״מ', '{n} · {k} km skipped'], c8_z_hot: ['לא עם משטרה על הזנב', 'Not with the police on our tail'],
    c8_z_ride: ['חברים ברכב', 'Friends in the car'], c8_z_rideOn: ['מצטרפים', 'Riding along'], c8_z_rideOff: ['נסיעה לבד', 'Driving alone'], c8_z_as: ['לשחק בתור', 'Play as'], c8_z_asH: ['ההחלפה מתבצעת במקום. הבית שייך להורים של גפן, והבגדים לגפן.', 'The switch happens on the spot. The house is Gefen’s parents’, the clothes are Gefen’s.'],
    // kiosks and the stand
    c8_z_kiosk: ['קיוסק', 'Kiosk'], c8_z_stand: ['שווארמה הגלגל', 'HaGalgal Shawarma'], c8_b_shop: ['[E] — לקנות', '[E] — Buy'], c8_b_shopT: ['לקנות', 'Buy'], c8_z_menu: ['מה לוקחים?', 'What will it be?'], c8_z_poor: ['אין מספיק בארנק', 'Not enough in the wallet'],
    c8_z_i_cola: ['פחית קרה', 'Cold can'], c8_z_i_coffee: ['קפה שחור', 'Black coffee'], c8_z_i_seeds: ['גרעינים', 'Sunflower seeds'], c8_z_i_ice: ['ארטיק', 'Ice pop'], c8_z_i_pita: ['שווארמה בפיתה', 'Shawarma in pita'], c8_z_i_laffa: ['שווארמה בלאפה', 'Shawarma in laffa'], c8_z_i_falafel: ['מנת פלאפל', 'Falafel'], c8_z_i_lemon: ['לימונדה', 'Lemonade'],
    c8_z_d1: ['הרחתי את זה מפה. תביא אחת גם לי!', 'I can smell it from here. Get me one too!'], c8_z_d2: ['נורמלית. סוף סוף שווארמה נורמלית.', 'Proper. Finally a proper shawarma.'],
    // sitting with the crew
    c8_z_bSit: ['[E] — לשבת עם החבורה', '[E] — Sit with the crew'], c8_z_bSitT: ['לשבת עם החבורה', 'Sit with the crew'], c8_z_bTalk: ['לדבר', 'Talk'], c8_z_bHour: ['להעביר שעה', 'Let time pass'], c8_z_bUp: ['לקום', 'Get up'],
    c8_z_sitO: ['לשבת כמה שרוצים', 'Stay as long as you like'], c8_z_sitH: ['E לשתות · R לדבר · T להעביר שעה · F לקום', 'E drink · R talk · T let time pass · F get up'], c8_z_sitHT: ['אפשר להזיז את המבט · הכפתורים למטה', 'You can look around · buttons below'],
    // the flight
    c8_b_fly: ['[E] — לטוס ללוס אנג׳לס', '[E] — Fly to Los Angeles'], c8_b_flyT: ['לטוס ללוס אנג׳לס', 'Fly to Los Angeles'], c8_z_flyQ: ['לטוס ללוס אנג׳לס?', 'Fly to Los Angeles?'], c8_z_flyS: ['סאני מחכה בבסיס. חוזרים לישראל דרכה, מתי שרוצים.', 'Sunny is waiting at the base. She flies you back to Israel whenever you like.'], c8_z_flyY: ['עולים לטיסה', 'Board'], c8_z_flyN: ['נשארים בארץ', 'Stay in Israel'],
    c8_z_air: ['נחתנו. הרכב בחניה.', 'Landed. The car is in the car park.'],
    // the garage in Hadera
    c8_z_gar: ['המוסך בחדרה', 'The garage in Hadera'], c8_b_gar: ['[E] — למוסך', '[E] — The garage'], c8_b_garT: ['למוסך', 'The garage'], c8_z_fix: ['לתקן את הרכב · {c}', 'Repair the car · {c}'], c8_z_fixed: ['הרכב כמו חדש', 'The car is as good as new'], c8_z_fine: ['הרכב תקין', 'The car is fine'],
    // the police
    c8_z_w1: ['ניידת לכל היחידות: רכב חשוד, מבקשים סיוע.', 'Patrol to all units: suspicious vehicle, requesting backup.'], c8_z_w2: ['הרכב פגע בניידת. ממשיכים במרדף.', 'The vehicle hit a patrol car. Pursuit continues.'], c8_z_w3: ['איבדנו אותו. סורקים את האזור.', 'We lost the vehicle. Searching the area.'],
    c8_z_lost: ['הניידות איבדו את העקבות', 'The patrol cars lost the trail'], c8_z_bust: ['נעצרת', 'BUSTED'], c8_z_bustS: ['הקנס שולם: {c}', 'Fine paid: {c}'], c8_z_bust0: ['הארנק ריק. הפעם רק אזהרה.', 'The wallet is empty. A warning this time.'], c8_z_hw: ['לשבור קו ראייה ולהתרחק: כשאף ניידת לא רואה, הכוכבים יורדים', 'Break the line of sight and get away: with no patrol car watching, the stars drop'],
    c8_z_speed: ['נתפסה מהירות מופרזת', 'Caught speeding'], c8_z_crash: ['תאונה ליד ניידת', 'A crash beside a patrol car'], c8_z_report: ['מישהו הזמין משטרה', 'Somebody called the police'],
    // small talk while they sit (bridge lines; no new facts about anybody)
    c8_q_1a: ['מי הביא סוכר הפעם?', 'Who brought the sugar this time?'], c8_q_1b: ['לא דולב. בדקתי פעמיים.', 'Not Dolev. I checked twice.'], c8_q_2a: ['עשרים וחמישה מיליון, אחי.', 'Twenty-five million, bro.'], c8_q_2b: ['שיישאר אצל ויקטור. פה הקפה בחינם.', 'Let Victor keep it. The coffee here is free.'],
    c8_q_3a: ['תקשיבו רגע לשקט הזה.', 'Listen to that quiet for a second.'], c8_q_3b: ['שמעתי. עכשיו אפשר מוזיקה?', 'Heard it. Now can we have music?'], c8_q_4a: ['מי נגע לי בנירו?', 'Who touched my Niro?'], c8_q_4b: ['הרוח, אחי. רק הרוח.', 'The wind, bro. Just the wind.'],
    c8_q_5a: ['אתם יודעים מה הכי טוב פה?', 'You know the best part about this place?'], c8_q_5b: ['שאף אחד לא יורה.', "Nobody's shooting."], c8_q_6a: ['מי רעב?', "Who's hungry?"], c8_q_6b: ['דולב!!!', 'Dolev!!!']
  });

  /* ============================================================================================ kiosks and the stand: small invented buildings on empty ground beside real streets
     (x, z) = the middle, h = where the counter looks. The heights come from the land; nothing here moves the map. */
  const SHOPS8 = S.SHOPS8 = {
    kKat: { x: 10632, z: -10315.8, h: -0.06, sign: 'קיוסק הפינה', col: '#2f5f4a', bg: '#17382b' }, kHad: { x: -7252.1, z: -4881.2, h: -1.87, sign: 'פיצוציית הלילה', col: '#7a2d28', bg: '#3a1412' },
    kTlv: { x: -21776.2, z: 34653.7, h: -1.84, sign: 'קיוסק הים', col: '#2a5a86', bg: '#12304c' }, kMag: { x: 3509.1, z: 898, h: -2.51, sign: 'קיוסק השדה', col: '#8a6a2c', bg: '#43310f' },
    stand: { x: -2008, z: -9084.7, h: -2.87, sign: 'שווארמה הגלגל', col: '#a8361f', bg: '#4a140b', big: true }
  };
  const ITEMS = { kiosk: [['coffee', 3], ['cola', 2], ['seeds', 2], ['ice', 2]], stand: [['pita', 9], ['laffa', 12], ['falafel', 6], ['lemon', 3]] };
  const at = (K, a, b) => [K.x + Math.cos(K.h) * a + Math.sin(K.h) * b, K.z - Math.sin(K.h) * a + Math.cos(K.h) * b];   // a = along the counter, b = out towards the street
  for (const k of Object.keys(SHOPS8)) { const K = SHOPS8[k], w = K.big ? 6.2 : 4, c = Math.abs(Math.cos(K.h)), s = Math.abs(Math.sin(K.h)), n = K.big ? 7 : 5, u = w / n / 2; K.w = w; K.tab = K.big ? [[-2.1, 4.6], [0.4, 5.2], [2.7, 4.5]] : [[-0.9, 3.6]]; for (const [ta, tb] of K.tab) for (const u of [-0.7, 0, 0.7]) { const p = at(K, ta + u, tb), m = u ? 0.24 : 0.36; HIL.extra.push({ x0: p[0] - m, x1: p[0] + m, z0: p[1] - m, z1: p[1] + m, y0: -50, y1: 900 }); } HIL.clear.push({ x: K.x, z: K.z, r: K.big ? 7.5 : 5 }); for (let i = 0; i < n; i++) { const p = at(K, -w / 2 + (i * 2 + 1) * u, 0), ex = c * u + s * 1.3, ez = s * u + c * 1.3; HIL.extra.push({ x0: p[0] - ex, x1: p[0] + ex, z0: p[1] - ez, z1: p[1] + ez, y0: -50, y1: 900 }); } }
  // a picture on a small board; the drawing is kept, the plane goes with the set it stands in
  const pic8 = (g, key, cw, ch, draw, w, h, x, y, z, ry, k) => { const T = S.H.T, m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: S.tex8(key, cw, ch, draw) })); m.material.color.setScalar(k === undefined ? 0.6 : k); m.position.set(x, y, z); m.rotation.set(0, ry, 0); m.userData.pad = true; m.castShadow = false; g.add(m); return m; };
  const rows8 = (seed, back, soft) => (c, w, h) => { let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; c.fillStyle = back; c.fillRect(0, 0, w, h); const N = 4, rh = h / N; for (let j = 0; j < N; j++) { c.fillStyle = soft ? '#7d7565' : '#c9c2b0'; c.fillRect(0, (j + 1) * rh - 7, w, 7); let x = 6; while (x < w - 16) { const bw = 11 + r() * 15, bh = rh * (0.42 + r() * 0.36), hu = r() * 360 | 0; c.fillStyle = 'hsl(' + hu + ',' + ((soft ? 18 : 45) + r() * (soft ? 22 : 40) | 0) + '%,' + ((soft ? 20 : 34) + r() * (soft ? 16 : 26) | 0) + '%)'; c.fillRect(x, (j + 1) * rh - 7 - bh, bw, bh); c.fillStyle = soft ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.55)'; c.fillRect(x + 2, (j + 1) * rh - 7 - bh * 0.62, bw - 4, bh * 0.16); x += bw + 3 + r() * 5; } } };
  const menu8 = (c, w, h) => { c.fillStyle = '#1a1410'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffc94a'; c.font = '800 44px Rubik, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillText('תפריט', w / 2, 40); c.font = '600 32px Rubik, Arial, sans-serif'; ['פיתה', 'לאפה', 'צלחת', 'פלאפל', 'לימונדה'].forEach((s, i) => { c.fillStyle = '#f2ead8'; c.textAlign = 'right'; c.fillText(s, w - 34, 98 + i * 46); c.fillStyle = '#ff9a5a'; c.textAlign = 'left'; c.direction = 'ltr'; c.fillText(['9', '12', '15', '6', '3'][i], 34, 98 + i * 46); c.direction = 'rtl'; }); };
  const shop8 = (W, g, K) => {
    const L = c => S.lin8(c), ry = K.h, w = K.w, hw = w / 2, gy = (x, z) => HIL.terrainH(x, z); let hi = -1e9, lo = 1e9; for (const a of [-hw - 0.4, 0, hw + 0.4]) for (const b of [-1.4, 0, 1.9]) { const p = at(K, a, b), y = gy(p[0], p[1]); hi = Math.max(hi, y); lo = Math.min(lo, y); } const y0 = K.y0 = hi + 0.05;
    const G = S.geo({ rough: 0.78 }), M = S.geo({ metal: 0.55, rough: 0.38 }), E = S.geo({ basic: true }), bx = (Q, bw, bh, bd, col, a, y, b, r, rx) => { const p = at(K, a, b); Q.box(bw, bh, bd, L(col), p[0], y0 + y, p[1], ry + (r || 0), rx || 0); }, cy = (Q, r, h, col, a, y, b, seg, r2) => { const p = at(K, a, b); Q.cyl(r, h, L(col), p[0], y0 + y, p[1], seg, r2); };
    // the slab, the walls with an open front, the counter, the roof
    bx(G, w + 1.1, hi - lo + 0.36, 4.3, '#8d8a83', 0, lo - hi - 0.36, 0.55); bx(G, w, 2.5, 0.1, K.col, 0, 0, -1.15); for (const s of [-1, 1]) bx(G, 0.1, 2.5, 2.4, K.col, s * (hw - 0.05), 0, 0); bx(G, w, 1.0, 0.1, K.col, 0, 0, 1.15); bx(G, w, 0.42, 0.1, K.col, 0, 2.08, 1.15); bx(M, w + 0.1, 0.05, 0.52, '#cfcac0', 0, 1.0, 1.24); bx(G, w + 0.5, 0.13, 3.0, '#5d5953', 0, 2.5, 0.1); bx(G, w - 0.2, 0.02, 2.2, '#4a4640', 0, 0.0, 0);
    // a striped awning, the lit strip under the roof
    const n = Math.round(w / 0.5); for (let i = 0; i < n; i++) bx(G, w / n + 0.004, 0.03, 1.25, i % 2 ? '#efe9dc' : K.col, -hw + (i + 0.5) * w / n, 2.2, 1.78, 0, 0.3); bx(E, w - 0.7, 0.03, 0.1, '#fff0cf', 0, 2.42, 0.5); for (const s of [-1, 1]) bx(M, 0.035, 0.035, 1.2, '#8c9094', s * (hw - 0.1), 2.0, 1.75, 0, 0.3);
    // the sign over it
    bx(G, w * 0.86, 0.66, 0.1, K.bg, 0, 2.63, 1.32); { const p = at(K, 0, 1.385); S.board8(g, 'shop-' + K.sign, K.sign, w * 0.82, 0.56, p[0], y0 + 2.96, p[1], ry, { bg: K.bg, fg: '#ffe9b8', wood: false, glow: 1.05 }); }
    { const p = at(K, 0, -1.07); pic8(g, K.big ? 'shelf-s' : 'shelf-k', 512, 256, rows8(K.big ? 91 : 17, '#2a2119', true), w - 0.3, 1.7, p[0], y0 + 1.42, p[1], ry, 0.5); }
    if (K.big) {
      // the spit with its glowing plate, a griddle, bowls; the menu on the wall; three tables under a string of lamps
      cy(G, 0.17, 0.62, '#7a4020', -1.95, 1.2, 0.55, 16, 0.26); cy(G, 0.26, 0.07, '#6a351a', -1.95, 1.82, 0.55, 16, 0.2); cy(M, 0.022, 1.05, '#c8ccd0', -1.95, 1.04, 0.55, 8); cy(M, 0.3, 0.04, '#b8bcc0', -1.95, 1.04, 0.55, 18); bx(M, 0.62, 0.95, 0.08, '#7d8185', -1.95, 1.05, 0.12); bx(E, 0.46, 0.76, 0.02, '#ff5a1a', -1.95, 1.14, 0.175); bx(M, 0.9, 0.12, 0.45, '#6a6e72', 0.35, 1.05, 0.9);
      for (let i = 0; i < 5; i++) { cy(M, 0.12, 0.07, '#d4d8da', 1.15 + i * 0.3, 1.05, 1.2, 12, 0.15); cy(G, 0.125, 0.02, ['#a8241c', '#4d7a2c', '#e8dcc0', '#c98a2a', '#7a2a58'][i], 1.15 + i * 0.3, 1.11, 1.2, 12); }
      { const p = at(K, hw + 0.012, 0.1); pic8(g, 'menu-s', 300, 340, menu8, 1.25, 1.42, p[0], y0 + 1.55, p[1], ry + PI / 2, 0.85); const q = at(K, 1.5, 1.215); pic8(g, 'menu-s', 300, 340, menu8, 0.72, 0.82, q[0], y0 + 0.5, q[1], ry, 0.8); }
      for (const [a, b] of K.tab) { const p = at(K, a, b), y = gy(p[0], p[1]) - y0; cy(M, 0.04, 0.7, '#8c9094', a, y, b, 8); cy(M, 0.24, 0.03, '#8c9094', a, y, b, 14); cy(G, 0.42, 0.03, '#e9e5da', a, y + 0.7, b, 20); cy(G, 0.035, 0.15, '#a8241c', a + 0.12, y + 0.73, b, 8, 0.02); for (const [u, v, r] of [[-0.75, 0.1, 1.5], [0.72, -0.12, -1.6]]) { const q = at(K, a + u, b + v); S.prop8(['chairF', 'chairM'], q[0], gy(q[0], q[1]) - 0.01, q[1], { parent: g, ry: ry + r, tint: '#a8361f' }); } }
      for (const a of [-3.6, 3.6]) { const p = at(K, a, 7.0), y = gy(p[0], p[1]) - y0; cy(M, 0.045, 4.0, '#5a5e62', a, y, 7.0, 8); } for (let i = 0; i < 13; i++) { const u = i / 12, a = -3.6 + 7.2 * u; cy(E, 0.045, 0.07, i % 2 ? '#ffd98a' : '#ffb35a', a, 3.82 - 0.4 * Math.sin(u * PI), 7.0, 6); }
    } else {
      // drinks behind glass, a chest of ice pops, crates, a table with two chairs
      bx(M, 0.84, 1.95, 0.72, '#c4c9cd', hw + 0.62, 0, 0.6); { const p = at(K, hw + 0.62, 0.972); pic8(g, 'fridge', 256, 512, rows8(43, '#dfeef6'), 0.7, 1.62, p[0], y0 + 1.06, p[1], ry, 0.95); } bx(G, 1.2, 0.84, 0.66, '#e9eef1', -hw - 0.8, 0, 0.7); bx(M, 1.12, 0.03, 0.58, '#a8c8d8', -hw - 0.8, 0.84, 0.7); { const p = at(K, -hw - 0.8, 1.035); S.board8(g, 'ice', 'ארטיקים', 1.0, 0.42, p[0], y0 + 0.48, p[1], ry, { bg: '#2a7ab0', fg: '#ffffff', wood: false }); }
      bx(G, 0.42, 0.28, 0.32, '#2a6fb0', hw + 0.5, 0, -0.5); bx(G, 0.42, 0.28, 0.32, '#b03a2a', hw + 0.5, 0.28, -0.5, 0.12);
      { const p = at(K, -0.9, 3.6), y = gy(p[0], p[1]) - y0; cy(M, 0.04, 0.7, '#8c9094', -0.9, y, 3.6, 8); cy(M, 0.24, 0.03, '#8c9094', -0.9, y, 3.6, 14); cy(G, 0.38, 0.03, '#e9e5da', -0.9, y + 0.7, 3.6, 18); for (const [u, v, r] of [[-0.72, 0.1, 1.5], [0.7, -0.1, -1.6]]) { const q = at(K, -0.9 + u, 3.6 + v); S.prop8(['chairF', 'chairM'], q[0], gy(q[0], q[1]) - 0.01, q[1], { parent: g, ry: ry + r, tint: K.col }); } }
    }
    for (const Q of [G, M, E]) { const m = Q.done(g); if (m && m.isMesh) m.userData.c7 = false; } for (const o of g.children) if (o.isMesh && !o.userData.pad) o.userData.c7 = false;
  };
  for (const k of Object.keys(SHOPS8)) { const K = SHOPS8[k]; S.SETS8[k] = { at: [K.x, K.z], r: K.big ? 520 : 420, build(W, g) { shop8(W, g, K); } }; }

  /* ============================================================================================ Mitzpe Dor and the Couch Spot as places to sit */
  const LAY = {
    dor: { q: S.DOR8.q, h: S.DOR8.h, SEAT: { gefen: [0, 0, 0], ido: [1.2, 0.14, 0.2], erez: [-1.2, 0.14, -0.2], yoav: [2.32, 0.66, 0.52], hadar: [-2.32, 0.66, -0.52], nehorai: [3.12, 1.62, 1.05], dolev: [-3.05, 1.6, -1.05] }, COL: { gefen: '#2c4a66', ido: '#3f5a48', erez: '#7a3a2e', yoav: '#4a4f57', hadar: '#8a5a2a', nehorai: '#2c4a66' }, FIRE: [-0.35, 2.25], spot: PL.dor.spot, park: { x: PL.dor.spot[0] + 27.5, z: PL.dor.spot[1] - 24.5, h: -0.9 }, more: [['ford', PL.dor.spot[0] + 7.6, PL.dor.spot[1] - 17.2, 2.72], ['niro', PL.dor.spot[0] + 19.4, PL.dor.spot[1] - 20.2, -2.3]] },
    sapa: (() => { const A = S.SAPA8, q = A.q, p = A.park, a = q(-6.8, 5.6), b = q(-8.6, -1.6); return { q, h: A.h, SEAT: A.SEAT, COUCH: A.COUCH, COL: A.COL, FIRE: A.FIRE, spot: PL.sapa.spot, park: { x: p[0], z: p[1], h: A.h + 2.45 }, more: [['ford', b[0], b[1], A.h + 1.2], ['niro', a[0], a[1], A.h + 0.75]] }; })()
  };
  const CHAT = [[['ido', 'c8_q_1a'], ['nehorai', 'c8_q_1b']], [['erez', 'c8_q_2a'], ['gefen', 'c8_q_2b']], [['hadar', 'c8_q_3a'], ['yoav', 'c8_q_3b']], [['yoav', 'c8_q_4a'], ['ido', 'c8_q_4b']], [['gefen', 'c8_q_5a'], ['hadar', 'c8_q_5b']], [['dolev', 'c8_q_6a'], ['all', 'c8_q_6b']]];
  const AMB = { morning: { birds: 0.6, wind: 0.3 }, noon: { birds: 0.35, wind: 0.3 }, golden: { birds: 0.35, wind: 0.4 }, dusk: { crickets: 0.45, birds: 0.1, wind: 0.4 }, night: { night: 0.6, crickets: 0.5 }, dawn: { birds: 0.6, crickets: 0.15, wind: 0.3 } };
  const HOUR = 540;                                      // seconds of play until the next of the six hours

  Object.assign(S, {
    // an open point beside the road nearest to (x, z), looking at the road -> { x, z, h, px, pz }
    side8(x, z, o) {
      o = o || {}; if (o.fix) return o.fix; const q0 = HIL.nearest(x, z, { maxCls: o.cls || 6, r: 400 }); if (!q0) return { x, z, h: 0, px: x, pz: z }; const q = { x: q0.x, z: q0.z, e: q0.e }, R = HIL.D.R, E = HIL.edge(q.e), n = 12; let tx = 0, tz = 1, bd = 1e9;
      for (let i = 0; i < R.pn[q.e] - 1; i++) { const a = (R.p0[q.e] + i) * 3, dx = R.px[a + 3] - R.px[a], dz = R.px[a + 5] - R.px[a + 2], l = hyp(dx, dz) || 1, u = clamp(((q.x - R.px[a]) * dx + (q.z - R.px[a + 2]) * dz) / (l * l), 0, 1), d = hyp(R.px[a] + dx * u - q.x, R.px[a + 2] + dz * u - q.z); if (d < bd) { bd = d; tx = dx / l; tz = dz / l; } }
      for (let i = 0; i < n; i++) for (const sd of o.left ? [-1, 1] : [1, -1]) { const al = (i >> 1) * (i & 1 ? 7 : -7), of = (E.w || 6) / 2 + 2.1 + (i > 7 ? 1.2 : 0), bx = q.x + tx * al, bz = q.z + tz * al, px = bx - tz * sd * of, pz = bz + tx * sd * of; let bad = false; for (const [a, b] of [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) { const rf = HIL.roofAt(px + a, pz + b); if (rf === rf || HIL.blockAt(px + a, pz + b, 0.4)) bad = true; } if (!bad && HIL.roadAt(px, pz, NaN)) bad = true; if (!bad) return { x: px, z: pz, h: ang(bx - px, bz - pz), px: bx, pz: bz }; }
      return { x: q.x - tz * 5, z: q.z + tx * 5, h: ang(tz, -tx), px: q.x, pz: q.z };
    },
    // people who stand somewhere on the open map: made when the player comes near. L: [{ id, x, z, h, pose, r, y(), hide() }]
    folk8(L) {
      let tt = 0; const F = { L, tick: (dt, x, z) => { tt -= dt; const quick = tt <= 0; if (quick) tt = 0.4; for (const f of L) { const d = hyp(f.x - x, f.z - z); if (quick) { const on = d < (f.r || 75) && !(f.hide && f.hide()); if (on && !f.on) { f.on = 1; const r = this.rig(f.id), sc = this.world().scene; if (r && r.group.parent && r.group.parent !== sc) r.group.parent.remove(r.group); this.place(f.id, f.x, f.y ? f.y() : HIL.ground(f.x, f.z), f.z, f.h, f.pose || 'idle'); if (r) r.group.visible = true; } else if (f.on && !on && (d > (f.r || 75) * 1.25 || (f.hide && f.hide()))) { f.on = 0; const r = this.rigs && this.rigs[f.id]; if (r && r.group.parent === this.world().scene) r.group.visible = false; } } if (f.on && f.turn !== false) { const r = this.rigs && this.rigs[f.id]; if (r) { const w = d < 7 ? ang(x - f.x, z - f.z) : f.h; r.group.rotation.y += clamp(wrap(w - r.group.rotation.y), -4 * dt, 4 * dt); } } } } }; return F;
    },
    hourOn8(sec) { const n = (this.il8().tm + 1) % TIMES.length; this.il8Set({ tm: n }); this.time(TIMES[n], sec || 0); this.amb8(0.3, AMB[TIMES[n]]); return n; },
    // where the car stands and what is left of it (the wallet writes itself)
    keep8(R) { if (!R || !isFinite(R.car.x)) return; this.il8Set({ sx: r1(R.car.x), sz: r1(R.car.z), sh: r2(R.car.h), shp: r2(clamp(R.car.hp, 0.24, 1)) }); },
    riders8(car, who) { const il = this.il8(), C = CARS[car] || CARS.corolla; if (C.solo || il.solo) return [who]; const L = (S.RIDE8[car] || S.RIDE8.corolla).me.slice(), n = Math.max(1, L.length); return [who].concat(['gefen'].concat(L).filter((q, i, a) => q !== who && a.indexOf(q) === i)).slice(0, n); },
    pay8(c, key) { const b = this.base(); if (b.cash < c) { this.toast('c8_z_poor', '#ff8a7a'); this.sfx('uiPop'); return false; } b.cash -= c; this.baseSet(b); this.sfx('purchase'); if (key) this.toast2(key, { c: this.ltr(money(c)) }, '#7dffb0'); return true; },

    /* ---------------------------------------------------------------------------------------- the windows of the open country */
    // done(): called when the window is gone; the walker / the car is held while it is open
    win8(R, o) { if (this.p7 || R.busy || R.pan) return null; R.hold(true); this.tipLine(''); for (let i = 0; i < 5; i++) this.label(i, null); let shut = false; const end = f => { if (shut) return false; shut = true; this.at(0, () => { this.panel7Off(); R.hold(false); if (f) f(); }); return false; }; return this.panel7({ side: o.side !== false, cls: 'c8-win' + (o.cls ? ' ' + o.cls : ''), closeKey: o.closeKey || 'KeyE', html: B => o.html(B) + `<div class="foot">${B('close', t('c7_b_back'), { cls: 'go', key: o.closeKey || 'KeyE' })}</div>`, act: id => { if (id === 'close') { if (o.back && o.back()) return true; return end(); } return o.act(id, end); } }); },
    // the door when a friend is the one at it: save, rest, cars - the wardrobe is Gefen's
    home9(R, nx) {
      return this.win8(R, { closeKey: 'KeyE', html: B => `<h3>${t('c8_p_home')}</h3><div class="row">${B('save', t('c8_hm_save'))}</div><div class="row">${B('rest', t('c8_z_rest', { n: nx() }))}</div><div class="row">${B('cars', t('c8_z_cars'))}</div>`, act: (id, end) => { if (id === 'save') { this.saveHome8(R); return; } return end(() => { if (id === 'rest') this.rest8(R); else this.cars8(R, S.HOME8.drive); }); } });
    },
    cars8(R, near) {
      const bar = k => `<div class="bar"><i style="width:${Math.round(clamp(k, 0.05, 1) * 100)}%"></i></div>`;
      this.win8(R, { html: B => { const cur = this.il8().car; return `<h3>${t('c8_z_carsT')}</h3><div class="muted">${t('c8_z_carsS')}</div><section><div class="row muted"><span>${t('c7_st_v')}</span><span>${t('c7_st_a')}</span><span>${t('c7_st_g')}</span></div>` + (this.cars9 ? this.cars9() : IDS).map(k => { const s = CARS[k].spec; return `<div class="row"><span>${t(CARS[k].n)}<br><span class="muted">${t('c8_vd_' + k)}</span></span>${B('c_' + k, k === cur ? '✓' : t('c7_g_pick'), { dis: k === cur })}</div><div class="row">${bar((s.vmax - 30) / 20)}${bar((s.acc - 5) / 7)}${bar((s.grip - 6) / 5)}</div>`; }).join('') + '</section>'; },
        act: id => { if (id.slice(0, 2) !== 'c_') return; const k = id.slice(2); if (!CARS[k]) return; this.il8Set({ car: k, shp: 1 }); if (near) { R.car.x = near.x; R.car.z = near.z; R.car.h = near.h; } R.hold(false); R.setCar(k); R.hold(true); this.keep8(R); } });
    },
    rest8(R) { if (R.busy) return; R.busy = true; this.btns(null); this.cut(() => { const n = this.hourOn8(0); this.toast('c8_z_n_' + TIMES[n], '#ffc94a'); R.busy = false; R.key0(); this.fadeIn(0.5); }, 0.6); },
    // what is held in the hand while it is eaten or drunk
    eat8(R, id) {
      if (R.mode !== 'foot' || R.eating) return; const w = R.w, who = R.who, hot = id === 'coffee' || id === 'lemon', food = /pita|laffa|falafel/.test(id); R.eating = true; let g; if (id === 'coffee') g = this.prop8(['glass', 'coffee'], 0, 0, 0, { parent: null, shadow: false }); else { g = new this.H.T.Group(); const m = (r, h, c, y, r2) => { const q = this.cyl(r, h, this.lin8(c), 0, y, 0, { parent: g, seg: 12, r2: r2 === undefined ? r : r2 }); q.castShadow = false; }; if (food) { m(0.03, 0.11, '#e9e2d0', -0.05, 0.05); m(0.05, 0.035, '#a8763c', 0.06, 0.045); } else if (id === 'ice') { m(0.022, 0.1, '#e0402a', 0.02); m(0.006, 0.05, '#e0c090', -0.03); } else if (id === 'seeds') { m(0.032, 0.11, '#2a2a30', -0.05, 0.036); } else { m(0.031, 0.115, id === 'lemon' ? '#e8d23a' : '#c42a22', -0.055); m(0.028, 0.006, '#d0d4d8', 0.06); } }
      const h = this.hold8(who, g, { up: hot ? -0.045 : 0.0 }); w.idle = 'sip'; this.sfx(food ? 'cloth' : hot ? 'glassClink' : 'pop', { vol: 0.5 }); const run = this.run; this.at(6.2, () => { if (run !== this.run) return; h.off(); R.eating = false; if (R.w) R.w.idle = null; });
    },
    buy8(R, k) {
      const K = SHOPS8[k], L = ITEMS[K.big ? 'stand' : 'kiosk']; this.win8(R, { html: B => `<h3>${K.big ? t('c8_z_stand') : K.sign}</h3><div>${t('c8_z_cash')}: <span class="cash">${this.ltr(money(this.base().cash))}</span></div><section><h4>${t('c8_z_menu')}</h4>` + L.map(([id, c]) => `<div class="row"><span>${t('c8_z_i_' + id)}</span>${B('i_' + id, this.ltr(money(c)))}</div>`).join('') + '</section>',
        act: (id, end) => { const q = L.find(v => 'i_' + v[0] === id); if (!q) return; if (!this.pay8(q[1])) return; return end(() => { this.eat8(R, q[0]); if (/pita|laffa/.test(q[0]) && !this._shw) { this._shw = 1; const on = this.riders8(this.il8().car, R.who).indexOf('dolev') >= 0; this.lines([1.2, ['dolev', on ? 'c8_z_d2' : 'c8_z_d1', on ? { bark: true } : { bark: true, radio: true }]]); } }); } });
    },
    garage8(R) {
      this.win8(R, { html: B => { const hp = R.mode === 'car' && this.rideS ? this.rideS.hp : R.car.hp, c = Math.round((1 - hp) * 1400 / 10) * 10; return `<h3>${t(R.near && R.near.n || 'c8_z_gar')}</h3><div>${t('c8_z_cash')}: <span class="cash">${this.ltr(money(this.base().cash))}</span></div><section><div class="row">${hp > 0.97 ? `<span>${t('c8_z_fine')}</span>` : B('fix', t('c8_z_fix', { c: this.ltr(money(c)) }))}</div><div class="row">${B('cars', t('c8_z_cars'))}</div>${this.buyCar9 ? `<div class="row">${B('buy', t('c9_w_buy'))}</div>` : ''}</section>`; },
        act: (id, end) => { if (id === 'cars') return end(() => this.cars8(R)); if (id === 'buy') return end(() => this.buyCar9(R)); if (id === 'fix') { const hp = R.mode === 'car' && this.rideS ? this.rideS.hp : R.car.hp, c = Math.round((1 - hp) * 1400 / 10) * 10; if (this.pay8(c)) { R.car.hp = 1; R.fix(); this.toast('c8_z_fixed', '#7dffb0'); this.keep8(R); } } } });
    },
    phone8(R) {
      let tab = 'main'; const he = LANG === 'he', b = () => this.base(), who = R.who, km = d => (d / 1000).toFixed(d < 9950 ? 1 : 0); this.sfx('uiPop');
      const jobs = () => S.JOBS8 || [], J = () => this.il8().jobs || {}, rec = j => { const q = J()[j.id]; return q && q.best !== undefined && j.fmt ? ' · ' + t('c8_z_best', { s: this.ltr(j.fmt(q.best)) }) : ''; };
      this.win8(R, { closeKey: 'KeyT', back: () => { if (tab === 'main') return false; tab = 'main'; return true; }, html: B => {
        const il = this.il8(); let h = `<h3>${t('c8_z_ph', { n: this.nameOf(who) })}</h3><div>${t('c8_z_cash')}: <span class="cash">${this.ltr(money(b().cash))}</span> · ${t('c8_z_n_' + TIMES[il.tm])}</div>`;
        if (tab === 'main') return h + `<section><div class="row">${B('t_jobs', t('c8_z_phC'))}</div><div class="row">${B('t_hop', t('c8_z_phF'))}</div><div class="row">${B('t_crew', t('c8_z_phW'))}</div>${this.biz9 ? this.biz9(null, B) : ''}<div class="row">${B('t_again', t('c8_z_phR'), { key: 'none' })}</div></section>`;
        if (tab === 'jobs') return h + `<section><h4>${t('c8_z_phC')}</h4>` + jobs().map(j => { const q = J()[j.id]; return `<div class="row"><span><b>${this.nameOf(j.who)}</b> · ${t(j.n)}${q && q.n ? ' ✓' : ''}<br><span class="muted">${t(j.w)} · ${t('c8_z_pay', { c: this.ltr(money(this.jobPay8(j))) })}${rec(j)}</span></span>${B('m_j_' + j.id, t('c8_z_mark'), { dis: R.goal === 'j_' + j.id })}</div>`; }).join('') + `<div class="row"><span><b>${t('c8_z_sun')}</b><br><span class="muted">${t('c8_z_sunS')}</span></span>${B('m_air', t('c8_z_mark'), { dis: R.goal === 'air' })}</div></section>`;
        if (tab === 'biz' && this.biz9) return h + this.biz9(R, B);
        if (tab === 'hop') return h + `<section><h4>${t('c8_z_phF')}</h4><div class="muted" style="margin-bottom:8px">${t('c8_z_hopS')}</div><div class="two">` + R.all().filter(p => p.hop).map(p => { const d = hyp(p.x - R.x, p.z - R.z); return B('h_' + p.id, `<span>${p.name || t(p.n)}</span><span class="muted" style="flex:none;white-space:nowrap">${this.ltr(km(d) + (he ? ' ק״מ' : ' km'))}</span>`, { dis: d < 1500 }); }).join('') + '</div></section>';
        if (tab === 'crew') return h + `<section><div class="row"><span>${t('c8_z_ride')}</span>${B('solo', t(il.solo ? 'c8_z_rideOff' : 'c8_z_rideOn'))}</div><h4 style="margin-top:10px">${t('c8_z_as')}</h4><div class="muted" style="margin-bottom:8px">${t('c8_z_asH')}</div><div class="two">` + SEVEN.map(id => B('w_' + id, `<span>${this.nameOf(id)}</span><span class="muted" style="flex:none">${id === who ? '✓' : ''}</span>`, { dis: id === who })).join('') + '</div></section>';
        return h + `<section><h4>${t('c8_z_phR')}</h4><div class="muted">${t('c8_z_phRq')}</div><div class="row">${B('again', t('c8_z_yes'), { key: 'none' })}</div></section>`;
      }, act: (id, end) => {
        if (id.slice(0, 2) === 't_') { tab = id.slice(2); return; } if (id.slice(0, 2) === 'm_') { const g = id.slice(2); R.setGoal(g); const p = R.all().find(q => q.id === g); if (p) this.toast2('c7_t_dest', { n: p.name || t(p.n) }, '#ffc94a'); return; }
        if (id.slice(0, 2) === 'h_') return end(() => this.hop8(R, id.slice(2))); if (id === 'solo') { this.il8Set({ solo: il0(this).solo ? 0 : 1 }); return end(() => this.again8(R)); } if (id.slice(0, 2) === 'w_') { const w = id.slice(2); if (SEVEN.indexOf(w) >= 0) { this.who8 = w; return end(() => this.again8(R)); } return; }
        if (id === 'again') return end(() => this.replay8(R));
      } });
    },
    // the same place once more, with other people
    again8(R) { if (R.busy) return; R.busy = true; const f = R.mode === 'foot' && R.w ? { x: R.w.x, z: R.w.z, yaw: R.w.yaw } : null; this.keep8(R); this.free8 = { x: R.car.x, z: R.car.z, h: R.car.h, hp: R.car.hp, on: R.mode, foot: f, goal: R.goal, kind: 'same' }; this.cut(() => this.go('h_free'), 0.35); },
    replay8(R) { if (R.busy) return; R.busy = true; this.keep8(R); this.who8 = null; this.ended = false; this.setSave(this.fresh()); this.cut(() => this.go('h_open'), 0.5); },
    // fast travel: the drive goes on 450 metres before the place, on the road that leads to it
    hop8(R, id) {
      const p = R.all().find(q => q.id === id); if (!p || R.busy) return; const x = p.px === undefined ? p.x : p.px, z = p.pz === undefined ? p.z : p.pz, a = this.snap8(R.x, R.z), r = this.route8(a.x, a.z, x, z); let q = null, k = hyp(x - R.x, z - R.z) / 1000;
      if (r) { let left = 450, i = r.pts.length - 1; k = Math.max(0, r.len - 450) / 1000; while (i > 1 && left > 0) { left -= hyp(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][2] - r.pts[i - 1][2]); i--; } const u = r.pts[i], v = r.pts[Math.min(i + 1, r.pts.length - 1)]; q = { x: u[0], z: u[2], h: ang(v[0] - u[0], v[2] - u[2]) }; } if (!q) { const s = this.start8(x, z, null); q = { x: s.x, z: s.z, h: 0 }; }
      R.busy = true; if (k > 20) this.il8Set({ tm: (this.il8().tm + 1) % TIMES.length }); this.free8 = { x: q.x, z: q.z, h: q.h, hp: R.car.hp, on: 'car', goal: id, v: 9, kind: 'hop', card: { b: t('c8_z_hopC'), s: t('c8_z_hopD', { n: p.name || t(p.n), k: Math.round(k) }) } }; this.sfx('whoosh'); this.cut(() => this.go('h_free'), 0.5);
    },
    fly8(R) {
      if (this.p7 || R.busy || R.pan) return; R.hold(true); this.ask8({ title: t('c8_z_flyQ'), text: t('c8_z_flyS'), small: t('c8_l_keep'), yes: t('c8_z_flyY'), no: t('c8_z_flyN'), onNo: () => R.hold(false), onYes: () => { R.busy = true; this.btns(null); this.keep8(R); this.who8 = null; this.wWho = 'gefen'; this.sfx('whoosh'); this.cut(() => { const run = this.run; this.land8('la', {}, () => { if (run === this.run) this.chapterGo(7, { free: true }); }); }, 0.6); } });
    }
  });
  const il0 = me => me.il8();

  /* ============================================================================================ the police
     A patrol car takes part in the traffic. Ramming other cars, hitting a patrol car or speeding past one brings stars (0-5); patrol cars follow the way
     the player really drove; from four stars they shoot. Nobody of the crew ever shoots at them. Out of everybody's sight the stars drop one by one;
     standing still beside a patrol car is an arrest: a fine (never more than the wallet holds), an hour goes by, and the player is back on the road.
     -> W { stars, on, tick(dt, car, x, z, v), hit(impact, car), raise(n, why), clear() }.  o: { bust(), lost(), silent } */
  S.wanted8 = function (R, o) {
    o = o || {}; const H = this.H, low = H.q === 'low', FL = HIL.D.R, tr = [], gone = [], inc = [], last = { x: 0, z: 0 }; let P = null, lx = 1e9, lz = 1e9, hits = [], T = 0, sT = 0, spT = 0, unseen = 0, up = 0, cool = 0, grab = 0, addT = 0, fr = 0, told = false;
    const W = { stars: 0, on: false, peak: 0, t: 0, done: false }, chase = () => P && this.chase === P.ch, cops = () => (chase() ? P.ch.list : []), sir = v => { try { HAudio.siren(v); } catch (e) {} };
    this.onLeave(() => { sir(0); this.dk = null; });
    const add = (back, src) => { const p = P.add('police', back); if (!p) return null; p.hp = 1e9; p.hp0 = 1e9; p.unT = 0; if (src) { p.x = src.x; p.z = src.z; p.h = src.h; p.v = src.v; let b = 0, bd = 1e9; P.ch.trail.forEach((q, i) => { const d = hyp(q[0] - p.x, q[1] - p.z); if (d < bd) { bd = d; b = i; } }); p.ti = Math.min(P.ch.trail.length - 1, bd < 25 ? b + 1 : P.ch.trail.length - 1); p.rig.group.position.set(p.x, HIL.ground(p.x, p.z, src.y + 1), p.z); if (R.tr) R.tr.take(src); } return p; };
    // on foot there is no car of his to measure from: the place where he stands does
    const asCar = fn => { if (this.car()) return fn(); const old = this.car; this.car = () => ({ x: R.x, z: R.z, y: R.y, h: R.h || 0, vf: 0 }); try { return fn(); } finally { this.car = old; } };
    // a patrol car that is called in comes down the real streets, to the last place where he was seen
    const plan = p => { const w = this.route8(p.x, p.z, last.x, last.z); if (!w || w.pts.length < 2) return false; p.way = w.pts.map((q, i) => { const a = w.pts[Math.max(0, i - 1)], b = w.pts[Math.min(w.pts.length - 1, i + 1)], h = ang(b[0] - a[0], b[2] - a[2]); return [q[0] - Math.cos(h) * 1.6, q[2] + Math.sin(h) * 1.6]; }); p.wl = w.len; p.wi = 0; p.px = last.x; p.pz = last.z; p.rp = 2.6; return true; };
    const call = (x, z) => {
      const a0 = (R.h || 0) + PI * (0.6 + Math.random() * 0.8);
      for (let k = 0; k < 7; k++) {
        const a = a0 + k * 0.9, d = 135 + Math.random() * 65; let q = null; try { q = HIL.nearest(x + Math.sin(a) * d, z + Math.cos(a) * d, { maxCls: 6, r: 70, drive: true }); } catch (e) { q = null; } if (!q) continue; const qx = q.x, qz = q.z, qy = q.y; if (hyp(qx - x, qz - z) < 90) continue;
        const f = { x: qx, z: qz }; if (!plan(f) || f.wl > 560) continue; const p = asCar(() => P.add('police', 40)); if (!p) return null; P.ch.list = P.ch.list.filter(v => v !== p); p.x = f.way[0][0]; p.z = f.way[0][1]; p.h = ang(f.way[1][0] - p.x, f.way[1][1] - p.z); p.y = qy; p.v = 13; p.way = f.way; p.wi = 0; p.px = last.x; p.pz = last.z; p.rp = 2.6; p.hp = p.hp0 = 1e9; p.unT = 0; p.sees = false; p.rig.group.position.set(p.x, qy, p.z); p.rig.group.rotation.y = p.h; inc.push(p); return p;
      }
      return add(118 + Math.random() * 30);
    };
    const come = (dt, x, y, z) => {
      let near = 1e9, seen = 0; const vm = [19, 20, 22, 24, 27, 30][Math.round(W.stars)] || 26;
      for (const p of inc.slice()) {
        p.rp -= dt; if (p.rp <= 0) { p.rp = 2.6; if (hyp(last.x - p.px, last.z - p.pz) > 22 && !plan(p)) p.rp = 5; } const w = p.way; while (p.wi < w.length - 1 && hyp(w[p.wi][0] - p.x, w[p.wi][1] - p.z) < 7) p.wi++;
        const g = w[p.wi], dG = hyp(g[0] - p.x, g[1] - p.z), d = hyp(x - p.x, z - p.z), dh = wrap(ang(g[0] - p.x, g[1] - p.z) - p.h); if (dG > 1.5) p.h += clamp(dh, -2.6 * dt, 2.6 * dt); let vT = p.wi >= w.length - 1 && dG < 9 ? 0 : Math.min(vm, 9 + Math.max(0, d - 10) * 0.45) * (Math.abs(dh) > 0.6 ? 0.5 : 1); if (R.mode === 'foot' && d < 10) vT = 0;
        p.v += clamp(vT - p.v, -14 * dt, 6 * dt); if (hyp(R.car.x - p.x, R.car.z - p.z) < 5 && R.mode === 'foot') p.v = 0; p.x += Math.sin(p.h) * p.v * dt; p.z += Math.cos(p.h) * p.v * dt; const gy = HIL.ground(p.x, p.z, p.y + 1.5); if (isFinite(gy)) p.y = gy; const G = p.rig.group; G.position.set(p.x, p.y, p.z); G.rotation.y = p.h; p.sirT = (p.sirT || 0) + dt; try { p.rig.setSiren(p.sirT); for (const q of p.rig.wheels || []) if (q.spin) q.spin.rotation.x += p.v * dt / 0.34; } catch (e) {}
        if ((fr + (p.id8 || (p.id8 = inc.length))) % 4 === 0) p.sees = see(p, x, y, z); if (p.sees) seen++; near = Math.min(near, d);
        // close enough: it takes up the chase on his very track
        if (p.sees && d < 46) { let b = -1, bd = 12; P.ch.trail.forEach((q, i) => { const e = hyp(q[0] - p.x, q[1] - p.z); if (e <= bd) { bd = e; b = i; } }); if (b >= 0 || d < 24) { inc.splice(inc.indexOf(p), 1); p.ti = b >= 0 ? Math.min(P.ch.trail.length - 1, b + 1) : P.ch.trail.length - 1; P.ch.list.push(p); } }
      }
      return { near, seen };
    };
    const start = (n, src) => {
      const c = this.car() || (R.mode === 'foot' ? { x: R.x, z: R.z, y: R.y } : null); if (!c || W.on || W.done || R.busy) return; P = asCar(() => this.pack({ label: t('c8_l_heat'), vmax: 25, tough: 3, fire: 0.55 })); last.x = c.x; last.z = c.z; if (!P.ch) { P = null; return; } const L = P.ch.trail; if (tr.length > 14) { L.length = 0; for (const q of tr) L.push(q.slice()); }
      P.ch.o.onFull = () => bust(); P.ch.o.siren = true; P.ch.o.range = 118; this.dk = { gy: (x, z, y) => HIL.ground(x, z, y), y: c.y }; W.on = true; W.stars = n; W.t = 0; up = 0; unseen = 0; grab = 0; addT = n > 2 ? 1.4 : 5; P.stars = n; if (src) add(60, src); else call(c.x, c.z); this.sfx('star'); this.music('il_chase', 1.2); if (!told) { told = true; this.tipLine(t('c8_z_hw')); const run = this.run; this.at(7, () => { if (run === this.run) this.tipLine(''); }); }
      if (!o.silent) this.say('off', 'c8_z_w1', { name: t('c7_n_pol'), radio: true, bark: true });
    };
    W.raise = (n, src, why) => { if (W.done || R.busy) return; if (why) this.toast(why, '#ff8a7a'); if (!W.on) start(n, src); else if (n > W.stars) { W.stars = Math.min(5, n); this.sfx('star'); } W.peak = Math.max(W.peak, W.stars); };
    W.hit = (im, c) => { if (c.police) { if (cool <= 0) { cool = 8; W.raise(Math.max(2, W.stars + 1), c, W.on ? null : 'c8_z_crash'); } return; } if (W.on) return; const pt = R.tr && R.tr.patrol(), d = pt ? hyp(pt.x - R.x, pt.z - R.z) : 1e9; hits.push(T); hits = hits.filter(q => T - q < 45); if (d < 130 && im > 4) W.raise(im > 9 ? 2 : 1, pt, 'c8_z_crash'); else if (hits.length >= 3) { hits = []; W.raise(1, d < 260 ? pt : null, 'c8_z_report'); } };
    const end = lost => { if (!W.on) return; W.on = false; W.stars = 0; if (chase()) this.chaseOff(); P = null; for (const p of gone.concat(inc)) p.rig.group.visible = false; gone.length = 0; inc.length = 0; this.dk = null; sir(0); hits = []; this.sfx('checkpoint'); if (lost) { this.toast('c8_z_lost', '#7dffb0'); if (o.lost) o.lost(); else if (R.tune) R.tune(); } R.key0(); };
    W.clear = () => end(false);
    const bust = () => { if (W.done || this.T.god) return; W.done = true; R.busy = true; this.btns(null); this.tipLine(''); if (R.mode === 'car') this.park(true); else if (R.w) { R.w.off = true; R.w.idle = 'handsUp'; this.pose(R.who, 'handsUp'); } sir(0.12); this.big(t('c8_z_bust'), '#ff5a4a'); this.sfx('radioChirp'); if (o.bust) o.bust(W); };
    const see = (p, x, y, z) => { const d = hyp(x - p.x, z - p.z); if (d > 118) return false; if (d < 14) return true; const oy = HIL.ground(p.x, p.z, y + 1) + 1.5; let h = null; try { h = HIL.ray({ x: p.x, y: oy, z: p.z }, { x: (x - p.x) / d, y: (y + 1.2 - oy) / d, z: (z - p.z) / d }, d - 3); } catch (e) { h = null; } return !(h && h.t < d - 4); };
    W.tick = (dt, c, x, z, y, v) => {
      T += dt; cool -= dt; if (hyp(x - lx, z - lz) > 5) { tr.push([x, z]); if (tr.length > 150) tr.shift(); lx = x; lz = z; } if (W.done || R.busy) { if (chase()) this.chaseTick(dt); return; }
      if (!W.on) {
        // speeding past a patrol car
        sT -= dt; if (sT <= 0 && R.mode === 'car') { sT = 0.3; const pt = R.tr && R.tr.patrol(); let lim = 0; if (pt && hyp(pt.x - x, pt.z - z) < 68) { const q = HIL.roadAt(x, z, y + 1); lim = q ? (FL.sp[q.e] || 50) / 3.6 : 0; } spT = lim && Math.abs(v) > lim * 1.5 + 4 ? spT + 0.3 : 0; if (spT > 1.1) { spT = 0; W.raise(1, pt, 'c8_z_speed'); } } return;
      }
      W.t += dt; W.peak = Math.max(W.peak, W.stars); fr++; const L = cops(), I = come(dt, x, y, z); let near = 1e9, seen = 0;
      if (R.mode === 'foot') {
        // he left the car: they come up to it and to him as far as a car can go
        const Tr = P.ch.trail, l = Tr[Tr.length - 1]; if (!l || hyp(l[0] - x, l[1] - z) > 5) Tr.push([x, z]);
        L.forEach((p, i) => { while (p.ti < Tr.length - 1 && hyp(Tr[p.ti][0] - p.x, Tr[p.ti][1] - p.z) < 7) p.ti++; const g = Tr[Math.min(p.ti, Tr.length - 1)], d = hyp(x - p.x, z - p.z), w = ang(g[0] - p.x, g[1] - p.z); p.h += clamp(wrap(w - p.h), -2.4 * dt, 2.4 * dt); const vT = d < 9 + i * 6 ? 0 : Math.min(22, 4 + d * 0.5) * (Math.abs(wrap(w - p.h)) > 0.7 ? 0.5 : 1); p.v += clamp(vT - p.v, -14 * dt, 6 * dt); const nx = p.x + Math.sin(p.h) * p.v * dt, nz = p.z + Math.cos(p.h) * p.v * dt, fx = nx + Math.sin(p.h) * 2.4, fz = nz + Math.cos(p.h) * 2.4, rf = HIL.roofAt(fx, fz); if (rf === rf || HIL.blockAt(fx, fz, 0.6) || hyp(R.car.x - nx, R.car.z - nz) < 5.2) p.v = 0; else { p.x = nx; p.z = nz; } p.y = HIL.ground(p.x, p.z, y + 2); p.rig.group.position.set(p.x, p.y, p.z); p.rig.group.rotation.y = p.h; p.sirT = (p.sirT || 0) + dt; try { p.rig.setSiren(p.sirT); } catch (e) {} if ((fr + i) % 4 === 0) p.sees = see(p, x, y, z); near = Math.min(near, d); if (p.sees) seen++; }); near = Math.min(near, I.near); seen += I.seen;
        this.chip('heat', t('c8_l_heat'), '\u2066' + '★'.repeat(Math.round(W.stars)) + '☆'.repeat(5 - Math.round(W.stars)) + '\u2069', seen ? '#ffc94a' : '#7dffb0', W.stars / 5); sir(seen ? clamp(1 - near / 200, 0.12, 0.8) : 0.06); grab = near < 13 && seen ? grab + dt : Math.max(0, grab - dt);
      } else {
        P.stars = W.stars; P.ch.o.vmax = [19, 20, 22, 24, 27, 30][Math.round(W.stars)] || 26; P.tick(dt, c); near = Math.min(P.ch.near === undefined ? 1e9 : P.ch.near, I.near); seen = (P.ch.seen | 0) + I.seen; grab = near < 8.5 && Math.abs(v) < 1.8 ? grab + dt : Math.max(0, grab - dt * 2);
        for (const p of L) if (p.hp < p.hp0 - 6) { if (cool <= 0 && W.stars < 5) { cool = 8; W.stars = Math.min(5, W.stars + 1); this.sfx('star'); if (!o.silent) this.say('off', 'c8_z_w2', { name: t('c7_n_pol'), radio: true, bark: true }); } p.hp = p.hp0 = 1e9; }
      }
      if (seen) { last.x = x; last.z = z; }
      // one that has not seen him for a while gives up and stays behind; one on its way gives up when it finds nobody there
      for (const p of L.slice()) { p.unT = p.sees ? 0 : (p.unT || 0) + dt; const d = hyp(p.x - x, p.z - z); if (p.unT > 5.5 || d > 230) { P.ch.list = P.ch.list.filter(q => q !== p); gone.push(p); p.g0 = 0; } }
      for (const p of inc.slice()) { p.unT = p.sees || hyp(p.x - last.x, p.z - last.z) > 24 ? 0 : (p.unT || 0) + dt; if (p.unT > 5 || hyp(p.x - x, p.z - z) > 420) { inc.splice(inc.indexOf(p), 1); gone.push(p); p.g0 = 0; } }
      for (const p of gone) { p.v = Math.max(0, p.v - 6 * dt); p.x += Math.sin(p.h) * p.v * dt; p.z += Math.cos(p.h) * p.v * dt; p.g0 = (p.g0 || 0) + dt; const d = hyp(p.x - x, p.z - z); if (d > 200) p.rig.group.visible = false; else { p.rig.group.position.set(p.x, HIL.ground(p.x, p.z, (p.y || y) + 1), p.z); try { p.rig.setSiren(p.g0 < 8 ? p.g0 : -1); } catch (e) {} } }
      if (grab > (R.mode === 'foot' ? 2.4 : 2.6)) { bust(); return; }
      if (seen) { unseen = 0; up += dt; if (up > 26 && W.stars < 3) { up = 0; W.stars++; this.sfx('star'); } } else { unseen += dt; if (unseen > 8.5) { if (!W.sr) { W.sr = 1; if (!o.silent) this.say('off', 'c8_z_w3', { name: t('c7_n_pol'), radio: true, bark: true }); } unseen -= 4.2; W.stars--; this.sfx('starDown'); if (W.stars < 1) { end(true); return; } } } if (seen) W.sr = 0;
      addT -= dt; const max = low ? 2 : 3, want = Math.min(max, [0, 1, 2, 2, 3, 3][Math.round(W.stars)] || 1); if (addT <= 0 && unseen < 7 && cops().length + inc.length < want) { addT = 6; call(last.x, last.z); }
    };
    W.info = () => ({ stars: W.stars, on: W.on, cops: cops().length, inc: inc.length, gone: gone.length, seen: P && P.ch ? P.ch.seen | 0 : 0, near: P && P.ch && P.ch.near !== undefined ? Math.round(P.ch.near) : -1, unseen: r1(unseen), grab: r1(grab) });
    W.test = { bust, end, start, cops };
    return W;
  };

  /* ============================================================================================ where the open country is entered */
  function entry() {
    const il = this.il8(), f = this.free8, by = this.from8, A = S.AIR8, H8 = S.HOME8;
    if (f) return Object.assign({ on: 'car' }, f);
    if (by === 'spot') { const p = LAY.sapa, q = p.q(-0.9, 4.6); return { kind: 'spot', x: p.park.x, z: p.park.z, h: p.park.h, on: 'foot', foot: { x: q[0], z: q[1], yaw: p.h } }; }
    if (by === 'air') { const p = A.bay(5, 1), q = A.ap(9.5, 1.2); return { kind: 'air', x: p[0], z: p[1], h: A.HN, on: 'foot', foot: { x: q[0], z: q[1], yaw: ang(p[0] - q[0], p[1] - q[1]) } }; }
    if (isFinite(il.sx) && isFinite(il.sz)) { const home = hyp(il.sx - H8.x, il.sz - H8.z) < 45; return { kind: 'load', x: il.sx, z: il.sz, h: il.sh || 0, hp: il.shp || 1, on: home ? 'foot' : 'car', foot: home ? { x: H8.door[0], z: H8.door[1] + 1.8, yaw: 0 } : null }; }
    return { kind: 'home', x: H8.drive.x, z: H8.drive.z, h: H8.drive.h, on: 'foot', foot: { x: H8.door[0], z: H8.door[1] + 1.8, yaw: 0 } };
  }

  def8('h_free', 'il', function () { const E = entry.call(this); return { at: [E.x, E.z], preset: this.hour8(), card: E.card }; }, function () {
    const run = this.run, H = this.H, E = entry.call(this), il = this.il8Set({ open: 1, cars: IDS.slice() }), who = SEVEN.indexOf(this.who8) >= 0 ? this.who8 : 'gefen'; this.free8 = null; this.from8 = null; this.skipFn = null; this.ended = true; this.cine(false); this.rollOff8(); this.dropRigs(); this.clearProps(); const W = this.useMap(this.hour8(), 0); if (!W) return; this.scene = W.scene;
    let lot = null, yard = false, hourT = 0, saveT = 12, cash = -1, sat = E.kind === 'spot', C = null, objT = 18, tipped = 0; const left = [];
    // the friends stay where they sat when the credits of the ending went by
    const seated = SEVEN.filter(q => q !== who), unseat = ids => { for (const id of ids) { const r = this.rigs && this.rigs[id]; if (r) { r.base = undefined; r.seatY = undefined; r.surfY = undefined; r.surfZ = undefined; r.reach = undefined; } } };
    if (sat) { C = this.circle8(S.SAPA8, W); for (const id of ['hadar', 'yoav', 'nehorai', 'dolev']) C.chair(id); C.fire(0.8); for (const id of seated) C.sit(id, 'sitLow', id === 'yoav' ? 0.05 : 0.4); }
    const riders = () => this.riders8(this.il8().car, who);
    const opt = { at: { x: E.x, z: E.z, h: E.h || 0 }, on: E.on || 'car', foot: E.foot, car: il.car, who, crew: () => { const L = riders(); unseat(L); return L; }, hp: E.hp === undefined ? 1 : E.hp, speed: E.v || 0, traffic: { high: 8, med: 6, low: 3 }[H.q] || 5, police: true, wait: !sat, quiet: () => !!(WT && WT.on), onHit: (im, c) => { if (WT) WT.hit(im, c); },
      places: () => PLC, goal: E.goal || null, extra: R => ext(R), tick: (dt, R, c) => tick(dt, R, c), scene: dt => { this.heldTick8(); if (C && sat) C.tick(dt); } };
    let WT = null, PLC = []; const hot = f => R => { if (WT && WT.on) { this.toast('c8_z_hot', '#ff8a7a'); return; } f(R); }, TT = (a, b) => () => t(Input.touchMode ? b : a);
    const L8 = this.places8(who, hot, TT); PLC = L8.list; const R = this.roam8(opt); if (!R) return; R.who = who; R.all = () => PLC.concat(this.pin7 ? [{ id: 'pin', x: this.pin7.x, z: this.pin7.z, n: 'c7_m_pin' }] : []); this.R = R;
    R.fix = () => { if (R.mode === 'car' && this.rideS) { this.rideS.hp = 1; try { this.rideS.car.rig.setDamage(0); } catch (e) {} } const g = R.rig(); if (g && g.setDamage) { try { g.setDamage(0); } catch (e) {} } };
    R.tune = () => { const s = this.radioNow8 ? this.radioNow8() : 'il_drive'; this.music(s, 1.0); }; WT = R.WT = this.wanted8(R, { bust: w => jail(w), lost: () => { if (R.chal && R.chal.lost) R.chal.lost(); else R.tune(); } }); if (this._rad8 === undefined) this._rad8 = 1; const FK = this.folk8(L8.folk.filter(f => riders().indexOf(f.id) < 0 && f.id !== who).map(f => Object.assign(f, { hide: () => riders().indexOf(f.id) >= 0 || (sat && !left.length) })));
    // arrested: the fine, an hour later, the same street
    const jail = w => { const b = this.base(), fine = Math.max(0, Math.min(Math.floor(b.cash || 0), 450 * Math.max(1, Math.round(w.peak)))), s = this.start8(R.x, R.z, null), sd = this.side8(R.x, R.z); this.at(1.9, () => { if (run !== this.run) return; if (fine > 0) { b.cash -= fine; this.baseSet(b); } const h = HIL.D && sd ? ang(sd.px - sd.x, sd.pz - sd.z) + PI / 2 : 0; this.il8Set({ tm: (this.il8().tm + 1) % TIMES.length }); this.free8 = { kind: 'bust', x: s.x, z: s.z, h, hp: R.car.hp, on: 'car', fine, goal: R.goal }; this.cut(() => this.go('h_free'), 0.6); }); };
    const ext = Q => { const B = []; if (WT && WT.on) return B; if (Q.mode === 'foot' || Math.abs(Q.v) < 3.2) B.push({ id: 'ph', label: 'c8_z_bPh', keys: ['KeyT'], alt: true, fn: () => { if (WT && WT.on) return; this.phone8(Q); } }); return B; };
    const wallet = () => { const c = Math.round(this.base().cash || 0); if (c !== cash) { cash = c; this.chip('cash', t('c8_z_cash'), this.ltr(money(c)), '#7dffb0'); } };
    const tick = (dt, Q, c) => {
      if (this.failing || run !== this.run || Q !== R) return; WT.tick(dt, c, Q.x, Q.z, Q.y, Q.v); if (R.chal) R.chal.tick(dt, WT); FK.tick(dt, Q.x, Q.z); wallet(); if (objT > 0) { objT -= dt; if (objT <= 0) this.obj(null); }
      if (sat && hyp(Q.x - PL.sapa.spot[0], Q.z - PL.sapa.spot[1]) > 130) { sat = false; for (const id of seated) if (riders().indexOf(id) < 0 || Q.mode === 'foot') { const r = this.rigs && this.rigs[id]; if (r && r.group.parent === W.scene) r.group.visible = false; } unseat(seated); left.push(1); }
      if (Q.mode === 'car') opt.wait = true;
      // the yard in Hadera behind its closed gate, and Ben Gurion's car park, are laid out when he comes near them
      if (!yard && S.YARD8 && hyp(Q.x - S.YARD8.at[0], Q.z - S.YARD8.at[1]) < 420) { yard = true; try { this.yardSet8(W, true); } catch (e) { console.error(e); } }
      if (!lot && hyp(Q.x - S.AIR8.A[0], Q.z - S.AIR8.A[1]) < 620) { lot = []; try { const P = S.AIR8.lot.call(this, W); for (const q of (P && P.list) || []) { const ex = Math.abs(q.s) * 2.1 + Math.abs(q.c) * 0.85, ez = Math.abs(q.c) * 2.1 + Math.abs(q.s) * 0.85, e = { x0: q.x - ex, x1: q.x + ex, z0: q.z - ez, z1: q.z + ez, y0: -50, y1: 900 }; lot.push(e); HIL.extra.push(e); } } catch (e) { console.error(e); } }
      if (!Q.busy && !Q.pan) { hourT += dt; if (hourT > HOUR && !WT.on) { hourT = 0; const n = this.hourOn8(45); this.toast('c8_z_n_' + TIMES[n], '#ffc94a'); } saveT -= dt; if (saveT <= 0 && !WT.on) { saveT = 15; this.keep8(Q); } }
      if (this.T.bot && this.rideS && Q.mode === 'car') this.rideS.o.autoDrive = true;
    };
    this.onLeave(() => { if (lot) for (const e of lot) { const i = HIL.extra.indexOf(e); if (i >= 0) HIL.extra.splice(i, 1); } unseat(SEVEN); this.R = null; });
    if (this.radioNow8) R.tune(); else this.music('il_drive', 1.0); this.amb8(0.3, AMB[this.hour8()]); this.fadeIn(E.kind === 'same' ? 0.35 : 0.7);
    // with a title card the list and the line of help wait for it (on a phone they share its place)
    const card = E.kind === 'spot' || E.kind === 'air' || E.kind === 'load' || E.kind === 'home', list = () => { this.obj('c8_z_o', [{ t: 'c8_z_oa', cur: true }, { t: 'c8_z_ob', cur: true }]); objT = 18; }, help = () => this.tip7('c8_z_h', 11);
    if (card) { this.obj(null); if (Input.touchMode) this.at(4.1, list); else list(); this.at(4.3, help); } else { list(); help(); }
    if (card) this.card8(8, 3.4); if (E.kind === 'air') this.toast('c8_z_air', '#7dffb0'); if (E.kind === 'bust') { if (E.fine > 0) this.toast2('c8_z_bustS', { c: this.ltr(money(E.fine)) }, '#ff8a7a'); else this.toast('c8_z_bust0', '#ffc94a'); } if (E.kind === 'same') this.toast2('c7_t_ctl', { n: this.nameOf(who) }, '#7dffb0'); this.keep8(R);
    const i0 = this.info; this.info = () => Object.assign(i0(), { who, tm: this.il8().tm, cash: this.base().cash, car: this.il8().car, w: WT.info(), kind: E.kind }); this.winFn = null; this.test = { R, WT, PLC, FK, opt };
  });

  /* ---- everything on the map a player can head for, and who stands there */
  S.places8 = function (who, hot, TT) {
    const L = [], F = [], A = S.AIR8, il = this.il8(), H8 = S.HOME8, nx = () => t('c8_z_n_' + TIMES[(this.il8().tm + 1) % TIMES.length]);
    L.push({ id: 'home', n: 'c8_p_home', x: H8.door[0], z: H8.door[1], px: PL.home.at[0] + 8, pz: PL.home.at[1] - 3, r: 3, rf: 2.7, foot: true, hop: true, see: 420, btnT: TT('c8_b_home', 'c8_b_homeT'), act: hot(R => who !== 'gefen' ? this.home9(R, nx) : this.homeUI8(R, { who, rows: B => `<div class="row">${B('rest', t('c8_z_rest', { n: nx() }))}</div><div class="row">${B('cars', t('c8_z_cars'))}</div>`, act: id => { if (id === 'rest' || id === 'cars') { this.at(0, () => { if (this._homeUI) this._homeUI.end(); if (id === 'rest') this.rest8(R); else this.cars8(R, H8.drive); }); return false; } } })) });
    for (const k of ['dor', 'sapa']) { const D = LAY[k]; L.push({ id: k, n: 'c8_p_' + k, x: D.spot[0], z: D.spot[1], px: D.park.x, pz: D.park.z, r: 13, rf: k === 'dor' ? 10 : 7, see: 900, foot: true, hop: true, btnT: TT('c8_z_bSit', 'c8_z_bSitT'), act: hot(R => { R.busy = true; this.btns(null); this.keep8(R); this.sit8 = k; this.sit8c = { x: R.car.x, z: R.car.z, h: R.car.h, hp: R.car.hp }; this.cut(() => this.go('h_sit'), 0.5); }) }); }
    L.push({ id: 'air', n: 'c8_p_air', x: A.ap(-3, 0)[0], z: A.ap(-3, 0)[1], px: A.go[0], pz: A.go[1], r: 15, rf: 9, see: 700, hop: true, btnT: TT('c8_b_fly', 'c8_b_flyT'), act: hot(R => this.fly8(R)) });
    { const G = S.YARD8 && S.YARD8.gate8 ? S.YARD8.gate8 : PL.ind.at, q = this.side8(G[0], G[1]); L.push({ id: 'gar', n: 'c8_z_gar', x: q.px, z: q.pz, r: 13, rf: 8, see: 420, hop: true, btnT: TT('c8_b_gar', 'c8_b_garT'), act: hot(R => this.garage8(R)) }); }
    for (const k of Object.keys(SHOPS8)) { const K = SHOPS8[k], c = at(K, 0, 2.5), q = HIL.nearest(K.x, K.z, { maxCls: 7, r: 60 }), nq = q ? [q.x, q.z] : c, v = at(K, K.big ? -0.6 : 0, 0.25); L.push({ id: k, n: K.big ? 'c8_z_stand' : 'c8_z_kiosk', name: K.big ? undefined : (LANG === 'he' ? K.sign : t('c8_z_kiosk')), x: c[0], z: c[1], px: nq[0], pz: nq[1], r: 4, rf: K.big ? 3.2 : 2.4, see: K.big ? 420 : 160, foot: true, hop: K.big, btnT: TT('c8_b_shop', 'c8_b_shopT'), act: R => this.buy8(R, k) }); F.push({ id: 'civ' + (71 + F.length), x: v[0], z: v[1], h: K.h, pose: 'idle', r: 48, y: () => (K.y0 === undefined ? HIL.ground(v[0], v[1]) : K.y0) + 0.02 }); }
    for (const j of S.JOBS8 || []) { const q = this.side8(j.at[0], j.at[1], j); L.push({ id: 'j_' + j.id, name: t(j.n) + ' · ' + this.nameOf(j.who), n: j.n, x: q.x, z: q.z, px: q.px, pz: q.pz, r: 13, rf: 4.5, see: 340, btnT: TT('c8_b_job', 'c8_b_jobT'), act: hot(R => this.jobAsk8(R, j)) }); F.push({ id: j.who, x: q.x, z: q.z, h: q.h, pose: j.pose || 'idle', r: 80 }); }
    for (const [id, n] of [['hadera', 'c8_p_hadera'], ['pardes', 'c8_p_pardes'], ['magal', 'c8_p_magal'], ['tlv', 'c8_p_tlv'], ['shdema', 'c8_p_shdema'], ['gate', 'c8_p_entry']]) { const s = id === 'shdema' ? this.katzir8(null).find(q => q.id === 'shdema') : null, p = s || this.place8(id); if (p && isFinite(p.x)) L.push({ id, n, x: p.x, z: p.z, r: 14, see: 260, hop: id !== 'shdema' && id !== 'gate' }); }
    return { list: L, folk: F };
  };

  /* ============================================================================================ sitting with everybody, at any hour */
  def8('h_sit', 'il', function () { return { at: LAY[this.sit8 === 'sapa' ? 'sapa' : 'dor'].spot, preset: this.hour8() }; }, function () {
    const run = this.run, H = this.H, k = this.sit8 === 'sapa' ? 'sapa' : 'dor', D = LAY[k], who = SEVEN.indexOf(this.who8) >= 0 ? this.who8 : 'gefen', il = this.il8(), own = this.sit8c; this.sit8c = null; this.skipFn = null; this.cine(false); this.rollOff8(); this.dropRigs(); this.clearProps(); const W = this.useMap(this.hour8(), 0); if (!W) return; this.scene = W.scene; this.ended = true;
    const gy = (x, z) => HIL.ground(x, z); this.focus.x = D.spot[0]; this.focus.z = D.spot[1]; this.focus.y = gy(D.spot[0], D.spot[1]); this.ilAt = D.spot.slice(); let up = false, tt = 0, sipper = null, rt = 3, chat = this._chat8 | 0, talk = false, hourOff = 0, sipT = 0; const seats = SEVEN.slice();
    // whoever plays takes the middle; Gefen then sits where that one usually does
    const seatOf = id => (id === who ? 'gefen' : id === 'gefen' ? who : id), D2 = Object.assign({}, D, { SEAT: {}, COUCH: D.COUCH ? {} : undefined, COL: Object.assign({}, D.COL) }); for (const id of SEVEN) { D2.SEAT[id] = D.SEAT[seatOf(id)]; if (D.COUCH && D.COUCH[seatOf(id)]) D2.COUCH[id] = 1; if (D.COL[seatOf(id)]) D2.COL[id] = D.COL[seatOf(id)]; else D2.COL[id] = '#4a4f57'; } const C2 = this.circle8(D2, W), me = C2.at(who);
    for (const id of seats) { C2.chair(id); C2.sit(id, 'sitLow', id === 'yoav' ? 0.05 : 0.35); } this.bandage();
    if (k === 'sapa') { C2.fire(1); const f = D.q(D.FIRE[0] + 0.28, D.FIRE[1] - 0.1); this.prop8('finjan', f[0], gy(f[0], f[1]) + 0.13, f[1], { ry: 0.6 }); }
    else { const f = D.q(D.FIRE[0], D.FIRE[1]), y = gy(f[0], f[1]); this.cyl(0.3, 0.1, 0x3a342c, f[0], y - 0.03, f[1], { seg: 9, r2: 0.27, rough: 1 }); this.prop8('burner', f[0], y + 0.07, f[1], { ry: 0.7 }); this.prop8('finjan', f[0], y + 0.248, f[1], { ry: 0.4 }); const fl = this.cyl(0.03, 0.045, 0x3a7aff, f[0], y + 0.2, f[1], { alpha: 0.7, emissive: 0x3a7aff, glow: 2.4, seg: 8, r2: 0.012 }); fl.castShadow = false; this.lamp(0xffa860, 0.9, 6, f[0], y + 0.7, f[1]); }
    { const j = D.q(1.6, k === 'sapa' ? 1.7 : 2.35); this.prop8('pkal', j[0], gy(j[0], j[1]), j[1], { ry: D.h + 2.4 }); }
    // the cars: the player's own where he left it, the friends' beside it
    const cp = own && hyp(own.x - D.spot[0], own.z - D.spot[1]) < 90 && hyp(own.x - D.spot[0], own.z - D.spot[1]) > 6 ? own : D.park, mine = this.car8(il.car).rig; this.stand8(mine, cp.x, cp.z, cp.h); try { mine.setLights(false); } catch (e) {} D.more.filter(q => q[0] !== il.car && hyp(q[1] - cp.x, q[2] - cp.z) > 5.5).slice(0, H.q === 'low' ? 1 : 2).forEach(q => { const r = this.car8(q[0]).rig; this.stand8(r, q[1], q[2], q[3]); try { r.setLights(false); } catch (e) {} });
    const CUPS = seats.filter(q => q !== 'ido'), turns = CUPS.filter(q => q !== who); for (const id of CUPS) this.hold8(id, this.prop8(['glass', 'coffee'], 0, 0, 0, { parent: null, shadow: false }), { up: -0.045 });
    const sips = id => { const r = this.rig(id); if (!r) return; this.pose(id, 'sip', 1); if (r.c7) r.c7.t0 = 0.2 - (this.rigT % 5.6); }, rest = id => this.pose(id, 'sitLow', id === 'yoav' ? 0.05 : 0.35);
    const round = dt => { rt -= dt; if (rt > 0) return; if (sipper) { rest(sipper); sipper = null; rt = 1.8 + Math.random() * 2.6; } else { sipper = turns.shift(); turns.push(sipper); sips(sipper); rt = 2.9; } };
    const sip = () => { if (up || sipT > 0) return; sipT = 3; sips(who); this.at(2.9, () => { if (run === this.run) rest(who); }); }, say = () => { if (up || talk) return; talk = true; const L = CHAT[chat++ % CHAT.length]; this._chat8 = chat; const seq = []; for (const [id, key] of L) { seq.push(() => { if (id !== 'all') this.pose(id, 'talk', 0.6); else { for (const q of seats) if (q !== 'dolev') this.pose(q, 'laugh', 1); this.sfx('laughCrew', { vol: 0.7 }); } }, [id, key], () => { if (id !== 'all') rest(id); }); } this.lines(seq.concat([() => { if (L === CHAT[4] || L === CHAT[0]) { for (const q of seats) this.pose(q, 'laugh', 0.8); this.sfx('laughCrew', { vol: 0.6 }); } }, 1.4, () => { for (const q of seats) rest(q); talk = false; }])); };
    const hour = () => { if (up || hourOff > 0) return; hourOff = 7; const n = this.hourOn8(5.5); this.toast('c8_z_n_' + TIMES[n], '#ffc94a'); };
    const rise = () => { if (up) return; up = true; this.btns(null); this.tipLine(''); this.obj(null); const f = k === 'sapa' ? D.q(-1.2, 4.7) : D.q(-0.4, -1.4); this.free8 = { kind: 'sit', x: cp.x, z: cp.z, h: cp.h, hp: own && own.hp !== undefined ? own.hp : il.shp || 1, on: 'foot', foot: { x: f[0], z: f[1], yaw: ang(cp.x - f[0], cp.z - f[1]) } }; this.cut(() => this.go('h_free'), 0.45); };
    const a = { yaw: me.h, pitch: -0.03, y0: D.h - 1.3, y1: D.h + 1.3, p0: -0.4, p1: 0.45, rate: 0.9 }; this.camFn = (dt, c) => { const cp2 = Math.cos(a.pitch), dx = Math.sin(a.yaw) * cp2, dy = Math.sin(a.pitch), dz = Math.cos(a.yaw) * cp2, y = gy(me.x, me.z), ex = me.x - dx * 3.1 - Math.cos(a.yaw) * 0.55, ez = me.z - dz * 3.1 + Math.sin(a.yaw) * 0.55; this.putCam(c, [ex, Math.max(y + 1.74 - dy * 3.1, gy(ex, ez) + 0.5), ez], [me.x + dx * 9, y + 1.28 + dy * 9, me.z + dz * 9], 54); };
    this.lookOn(true); this.sticks = true; this.sceneTick = dt => { tt += dt; sipT -= dt; hourOff -= dt; this.rigsTick(dt); this.movesTick(dt); this.heldTick8(); C2.tick(dt); this.aimTick(dt, a); if (!talk) round(dt); };
    this.btns([{ id: 'sip', label: 'c8_b_sip', keys: ['KeyE'], fn: sip }, { id: 'talk', label: 'c8_z_bTalk', keys: ['KeyR'], alt: true, fn: say }, { id: 'hour', label: 'c8_z_bHour', keys: ['KeyT'], alt: true, fn: hour }, { id: 'up', label: 'c8_z_bUp', keys: ['KeyF'], alt: true, fn: rise }], true);
    this.obj('c8_p_' + k, ['c8_z_sitO']); this.tip7('c8_z_sitH', 9); this.music('il_home', 1.0); this.amb8(0.35, AMB[this.hour8()]); this.fadeIn(0.6); this.winFn = rise; this.test = { sip, say, hour, rise, a, C: C2 }; this.info = () => ({ k, who, up, talk, tm: this.il8().tm, chat }); if (this.T.bot) { this.at(3, say); this.at(9, rise); }
  });
})();
