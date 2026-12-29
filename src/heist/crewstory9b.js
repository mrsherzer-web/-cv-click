/* HCrewStory9 - mission 3, "FRIDAY NIGHT" (src/heist/crewstory9b.js)

   n_friday (cp m3)      Friday, 15:00, Katzir. Free time around the Friday dinner Gefen puts together "like it used to be": a hub on chapter 8's
                         roam (car and foot, the map, the home menu with clothes, cars and the save). The errands, in any order:
                           yard   the parents' yard with Ido: the table, the chairs and the grill are carried from his pickup to their marks
                           shop   the market on Sderot HaAmirim with Dolev: the shopping list against Dolev's own ideas
                           erez   Erez at home: a honk, and he comes along
                           hadar  Hadar in Pardes Hanna, on HaDarim street: the real road there and back, or "skip the drive"
                           yoav   Yoav at the garage by Katzir's gate: four wheel bolts on the beat, and he comes along
                           sb     shesh-besh with Nehorai under the pergola (optional)
                         Three errands open the dinner (the front door's menu, or the table itself); whoever was not picked up comes alone.
   n_dinner (cp dinner)  20:15, the yard. The script's dinner, the toast, the two motorbikes and the envelope; Ido is walked to it by the
                         player; the picture of the table that was taken a minute ago, and the note.  -> n_bikes (mission 4, crewstory9c.js)

   PLACES   Erez's house, the garage and the market are invented, on ground the map data leaves empty beside real streets (HaAlon, the
            access road by the roundabout, Sderot HaAmirim); the names on them are generic. The ground under each was levelled by a few
            tens of centimetres (S.flat9). Hadar waits on the verge of a real street; no house of hers is shown. The streets, the
            distances and the heights are the map's own.
   LINES    The dinner's lines and the note are the script's. Everything said during the errands is a bridge of mine (marked below). */
(function () {
  'use strict';
  const S = window.HCrewStory9; if (!S || !S.def9 || !window.C7_TEXT || !window.HIL || !S.HOME8 || !S.SETS8) return;
  const PI = Math.PI, hyp = Math.hypot, clamp = S.clamp, lerp = S.lerp, def9 = S.def9, H8 = S.HOME8, PL = S.PL8, ang = (x, z) => Math.atan2(x, z), HE = () => LANG === 'he';
  const HX = H8.x, HZ = H8.z, DRV = H8.drive, money = c => '$' + Math.round(c).toLocaleString('en-US');

  C7_TEXT({
    c9_o3: ['ארוחת שישי: לפחות שלושה סידורים', 'Friday dinner: at least three errands'], c9_o3z: ['להתחיל את הארוחה: בדלת הבית או ליד השולחן', 'Start the dinner: at the front door or by the table'],
    c9_o3_yard: ['להכין את החצר עם עידו', 'Set up the yard with Ido'], c9_o3_shop: ['קניות עם דולב, במרכול', 'Shopping with Dolev, at the market'], c9_o3_erez: ['לאסוף את ארז מהבית', 'Pick Erez up at home'],
    c9_o3_hadar: ['לאסוף את הדר מפרדס חנה', 'Pick Hadar up in Pardes Hanna'], c9_o3_yoav: ['לאסוף את יואב מהמוסך', 'Pick Yoav up at the garage'], c9_o3_sb: ['שש בש עם נהוראי (לא חובה)', 'Shesh-besh with Nehorai (optional)'],
    c9_o3d: ['ארוחת שישי', 'Friday dinner'], c9_o3e: ['עידו: להרים את המעטפה', 'Ido: pick up the envelope'],
    c9_p_shop: ['המרכול · דולב', 'The market · Dolev'], c9_p_erez: ['הבית של ארז', "Erez's house"], c9_p_gar: ['המוסך · יואב', 'The garage · Yoav'], c9_p_hadar: ['הדר · פרדס חנה', 'Hadar · Pardes Hanna'], c9_p_yard: ['הטנדר של עידו', "Ido's pickup"],
    c9_p_sb: ['שש בש · נהוראי', 'Shesh-besh · Nehorai'], c9_p_table: ['שולחן השישי', 'The Friday table'], c9_p_mark: ['להניח כאן', 'Put it here'],
    c9_b_yard: ['לסדר את החצר עם עידו', 'Set up the yard with Ido'], c9_b_shop: ['קניות עם דולב', 'Shop with Dolev'], c9_b_honk: ['לצפור', 'Honk'], c9_b_call: ['לקרוא', 'Call over'], c9_b_gar: ['לעזור ליואב', 'Help Yoav'], c9_b_sb: ['לשחק שש בש', 'Play shesh-besh'],
    c9_b_din: ['להתחיל את הארוחה', 'Start the dinner'], c9_b_take: ['לקחת: {n}', 'Take: {n}'], c9_b_put: ['להניח כאן', 'Put it here'], c9_b_skip: ['דלג על הנסיעה', 'Skip the drive'], c9_b_wr: ['הדק!', 'Tighten!'],
    c9_b_pick: ['להרים את המעטפה', 'Pick up the envelope'], c9_b_note: ['המשך', 'Continue'],
    c9_i_table: ['השולחן', 'The table'], c9_i_chairs: ['הכיסאות', 'The chairs'], c9_i_grill: ['המנגל', 'The grill'],
    c9_hm_dinner: ['להתחיל את ארוחת שישי · 20:15', 'Start Friday dinner · 20:15'], c9_hm_need: ['ארוחת שישי: קודם שלושה סידורים ({n}/3)', 'Friday dinner: three errands first ({n}/3)'],
    c9_q_din: ['להתחיל את ארוחת שישי?', 'Start Friday dinner?'], c9_q_dinS: ['השעה קופצת ל־20:15. מי שלא נאסף מגיע לבד, והזמן החופשי של שישי נגמר כאן.', 'The clock jumps to 20:15. Whoever was not picked up comes alone, and the free time of this Friday ends here.'],
    c9_q_dinY: ['לשולחן', 'To the table'], c9_q_dinN: ['עוד קצת זמן', 'A little longer'],
    c9_t_in: ['{n} ברכב', '{n} is in the car'], c9_t_out: ['כולם ירדו בבית', 'Everybody got out at the house'], c9_t_eve: ['שלושה סידורים נעשו. אפשר להתחיל את הארוחה', 'Three errands done. The dinner can start'], c9_t_nocar: ['קודם להביא את הרכב קרוב יותר', 'Bring the car closer first'],
    c9_t_full: ['הרכב מלא. קודם להוריד את כולם בבית', 'The car is full. Drop everyone at the house first'], c9_t_solo: ['באופנוע אין מקום. צריך רכב עם מושבים', 'No room on a motorbike. Take a car with seats'],
    c9_t_far: ['{k} ק״מ בכביש אמיתי. אפשר לנהוג, ואפשר לדלג', '{k} km of real road. Drive it, or skip it'], c9_t_err: ['נעשה: {n}', 'Done: {n}'], c9_t_yard: ['החצר מוכנה', 'The yard is ready'],
    c9_h_fri: ['F לצאת ולהיכנס לרכב · G יעד הבא · M מפה · E ליד כל מקום מסומן', 'F get out and in · G next destination · M map · E at every marked place'], c9_h_friT: ['הכפתורים מופיעים ליד הרכב ובכל מקום מסומן · המפה בכפתור המפה', 'The buttons appear by the car and at every marked place · the map button opens the map'],
    c9_h_carry: ['E לקחת מהטנדר · E להניח בסימן הצהוב', 'E takes from the pickup · E puts it down at the yellow mark'], c9_h_carryT: ['לקחת מהטנדר, ולהניח בסימן הצהוב', 'Take from the pickup, put it down at the yellow mark'], c9_h_wr: ['ללחוץ כשהסמן על הירוק', 'Press when the marker is on the green'],
    // the market
    c9_s_t: ['רשימת הקניות', 'The shopping list'], c9_s_s: ['שישה דברים ברשימה. כל מה שדולב מוסיף לעגלה עולה כסף.', 'Six things on the list. Whatever Dolev adds to the trolley costs money.'], c9_s_pay: ['לקופה', 'To the till'], c9_s_bill: ['החשבון: {n}', 'The bill: {n}'], c9_s_left: ['נשארו ברשימה: {n}', 'Still on the list: {n}'],
    c9_s_challah: ['חלות', 'Challah'], c9_s_hummus: ['חומוס', 'Hummus'], c9_s_salad: ['ירקות לסלט', 'Salad vegetables'], c9_s_meat: ['בשר לגריל', 'Meat for the grill'], c9_s_drinks: ['שתייה', 'Drinks'], c9_s_coal: ['פחמים', 'Charcoal'],
    c9_s_bamba: ['חטיף בוטנים ×6', 'Peanut puffs ×6'], c9_s_choc: ['שוקולד', 'Chocolate'], c9_s_ice: ['ארטיקים', 'Ice lollies'], c9_s_sign: ['מרכול', 'MINI MARKET'], c9_g_sign: ['מוסך', 'GARAGE'],
    // the wrench, the dice
    c9_w_t: ['ברגים: {n}/4', 'Bolts: {n}/4'], c9_sb_t: ['שש בש · עד שלוש', 'Shesh-besh · first to three'], c9_sb_roll: ['לזרוק', 'Roll'], c9_sb_dbl: ['דאבל!', 'Double!'], c9_sb_win: ['ניצחת את נהוראי', 'You beat Nehorai'], c9_sb_lose: ['נהוראי ניצח', 'Nehorai wins'],
    c9_sb_you: ['גפן', 'Gefen'], c9_sb_tie: ['תיקו. עוד זריקה', 'A tie. Roll again'],
    c9_cap_din: ['החצר של ההורים של גפן, קציר', "Gefen's parents' yard, Katzir"],
    // the script (the dinner, the note)
    c9_3_d1: ['אני אומר לכם, עם כל הכבוד לאמריקה, אין על האוכל בארץ.', "I'm telling you, with all due respect to America, nothing beats the food back home."],
    c9_3_n1: ['אתה אמרת את אותו הדבר על אמריקה כשהיינו שם.', 'You said the exact same thing about America when we were there.'],
    c9_3_e1: ['הוא אומר את זה על כל מקום שיש בו אוכל.', 'He says that about any place that has food in it.'],
    c9_3_g1: ['לחיי זה שחזרנו כולנו הביתה בשלום.', "Here's to all of us making it home in one piece."],
    c9_3_note: ['שבת שלום. עד מחר בצהריים אני רוצה את הכונן. העקרב.', 'Shabbat shalom. By noon tomorrow I want the drive. The Scorpion.'],
    c9_3_g2: ['זהו. עד הבית שלנו הם הגיעו.', "That's it. They have come all the way to our home."], c9_3_e2: ['איפה המפתחות?', 'Where are the keys?'],
    // bridge lines of mine (the errands)
    c9_3_g0: ['שישי. היום לא מדברים על עקרבים. היום אוכלים.', 'Friday. Nobody talks about scorpions today. Today we eat.'],
    c9_3_i0: ['שולחן, כיסאות, מנגל. אתה סוחב, אני מכוון.', 'Table, chairs, grill. You carry, I direct.'], c9_3_i1: ['עכשיו זה נראה כמו שישי.', 'Now it looks like a Friday.'],
    c9_3_d0: ['גפן! יש לך רשימה? כי לי יש רעיונות.', "Gefen! Got a list? Because I've got ideas."], c9_3_dj0: ['זה לדרך.', "That's for the road."], c9_3_dj1: ['זה נחשב ירק, גפן.', 'That counts as a vegetable, Gefen.'], c9_3_d9: ['סוכר לא צריך. יש לי בבית.', "No need for sugar. I've got some at home."],
    c9_3_e0: ['מה אתה צופר, אני פה.', "What are you honking for, I'm right here."], c9_3_h0: ['עשרים דקות אני מחכה, גפן.', "Twenty minutes I've been waiting, Gefen."], c9_3_g9: ['ואדי ערה. מה את רוצה ממני.', 'Wadi Ara. What do you want from me.'],
    c9_3_y0: ['תחזיק פה רגע. ארבעה ברגים ואני בא.', "Hold this a second. Four bolts and I'm coming."], c9_3_y1: ['סגרנו. עכשיו קח אותי מפה, אני מת מרעב.', "Done. Now get me out of here, I'm starving."],
    c9_3_n0: ['בוא, משחק אחד. עד שלוש.', 'Come on, one game. First to three.'], c9_3_n8: ['מזל של מתחילים.', "Beginner's luck."], c9_3_n9: ['שוב ניצחתי. תרשום.', 'I win again. Write it down.']
  });

  const css = () => { if (document.getElementById('c9b-css')) return; const st = document.createElement('style'); st.id = 'c9b-css'; st.textContent = `
    #c7-ui .c9-wr { position:absolute; left:50%; bottom:214px; width:440px; margin-left:-220px; text-align:center; font:700 19px/1.2 var(--body, system-ui); color:#fff; text-shadow:0 2px 8px #000; pointer-events:none; }
    #c7-ui .c9-wr u { display:block; position:relative; height:28px; margin-top:8px; border-radius:14px; background:rgba(8,10,14,.74); border:2px solid rgba(255,255,255,.55); text-decoration:none; overflow:hidden; direction:ltr; }
    #c7-ui .c9-wr u i { position:absolute; top:0; bottom:0; background:#3fd07a; opacity:.9; } #c7-ui .c9-wr u b { position:absolute; top:-2px; bottom:-2px; width:8px; margin-left:-4px; border-radius:4px; background:#fff; box-shadow:0 0 10px #fff; }
    #c7-ui .c9-wr.no u { border-color:#ff6a5a; } body.touch #c7-ui .c9-wr { bottom:306px; }
    #c7-ui .c7-pan.c9-shop .two button.in { border-color:#7dffb0; background:rgba(125,255,176,.16); } #c7-ui .c7-pan.c9-shop .two button.bad { border-color:#ff8a6a; background:rgba(255,138,106,.2); }
    #c7-ui .c7-pan .c9-dice { display:flex; justify-content:center; align-items:flex-start; gap:34px; margin:10px 0 4px; direction:ltr; } #c7-ui .c7-pan .c9-dice div { text-align:center; font:400 62px/1 system-ui; letter-spacing:4px; } #c7-ui .c7-pan .c9-dice small { display:block; margin-bottom:6px; font:700 14px/1.3 var(--body, system-ui); letter-spacing:0; opacity:.78; } #c7-ui .c7-pan .c9-dice .w { color:#ffc94a; }
    .c9-note { position:absolute; inset:0; z-index:4; display:flex; align-items:center; justify-content:center; background:rgba(3,5,9,.78); pointer-events:none; }
    .c9-note > div { transform:rotate(-2.2deg); background:#f3efe6; padding:14px 14px 18px; border-radius:3px; box-shadow:0 24px 80px rgba(0,0,0,.85); width:58%; }
    .c9-note canvas { display:block; width:100%; height:auto; } .c9-note p { margin:12px 6px 0; font:400 29px/1.25 'Secular One', system-ui; color:#7d1017; text-align:center; }
    .c9-note p canvas { display:inline-block; width:44px; height:44px; vertical-align:-12px; margin-inline-start:8px; }`; document.head.appendChild(st); };

  /* ============================================================================================ the invented places
     A site: local x to the right, z out of its front; ry turns the front towards the street (h 0 = +z, as everywhere in the game). */
  const site = S.site9 = (x, z, y, ry) => { const c = Math.cos(ry), s = Math.sin(ry); return { x, z, y, ry, w: (a, b) => [x + a * c + b * s, z - a * s + b * c] }; };
  // level ground under what is built: a rectangle in the site's frame, blended into the land over m metres. The land's tiles ask for it while they
  // are made (4 m between their points: a rectangle reaches 4 m past what stands on it); roads are carved into the result afterwards, as everywhere; y may be a function (a, b) of the site's own metres
  const FLAT = S.FLAT9 = S.FLAT9 || [], level = (f, x, z, y) => { if (x < f.bx0 || x > f.bx1 || z < f.bz0 || z > f.bz1) return y; const dx = x - f.x, dz = z - f.z, a = dx * f.c - dz * f.s, b = dx * f.s + dz * f.c, o = hyp(Math.max(f.x0 - a, 0, a - f.x1), Math.max(f.z0 - b, 0, b - f.z1)); if (o >= f.m) return y; const k = 1 - o / f.m, fy = typeof f.y === 'function' ? f.y(Math.max(f.x0, Math.min(f.x1, a)), Math.max(f.z0, Math.min(f.z1, b))) : f.y; return y + (fy - y) * k * k * (3 - 2 * k); };
  if (HIL.marks && HIL.marks.land && !S._flat9) { S._flat9 = true; const land0 = HIL.marks.land; HIL.marks.land = (x, z, y) => { y = land0(x, z, y); for (const f of FLAT) y = level(f, x, z, y); return y; }; }
  const flat = S.flat9 = (K, x0, x1, z0, z1, y, m, late) => { const R = hyp(Math.max(-x0, x1), Math.max(-z0, z1)) + m, f = { x: K.x, z: K.z, c: Math.cos(K.ry), s: Math.sin(K.ry), x0, x1, z0, z1, y, m, bx0: K.x - R, bx1: K.x + R, bz0: K.z - R, bz1: K.z + R }; if (late) HIL.digs.push({ x0: f.bx0, z0: f.bz0, x1: f.bx1, z1: f.bz1, at: (x, z, h) => level(f, x, z, h) }); else FLAT.push(f); };   // late: after the roads (they pull the land within some 25 m to their own level)
  // what stands on a site stops cars and people: its footprint in cells of about three metres (the map's own solids are boxes along the axes)
  const solid = S.solid9 = (K, x0, x1, z0, z1, y1, roof) => { const n = Math.max(1, Math.round((x1 - x0) / 3)), m = Math.max(1, Math.round((z1 - z0) / 3)), dx = (x1 - x0) / n, dz = (z1 - z0) / m, c = Math.abs(Math.cos(K.ry)), s = Math.abs(Math.sin(K.ry)), hx = (c * dx + s * dz) / 2, hz = (s * dx + c * dz) / 2;
    const out = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = K.w(x0 + (i + 0.5) * dx, z0 + (j + 0.5) * dz), e = { x0: p[0] - hx, x1: p[0] + hx, z0: p[1] - hz, z1: p[1] + hz, y0: K.y - 2.8, y1: K.y + y1 }; if (roof) e.roof = true; HIL.extra.push(e); out.push(e); } return out; };
  const clearAt = (K, r) => HIL.clear.push([K.x - r, K.z - r, K.x + r, K.z + r]);
  const K_EREZ = S.EREZ9 = site(10516.2, -10181, 349.62, -0.49), K_GAR = S.GAR9 = site(10805.6, -10312.4, 351.72, -0.28), K_SHOP = S.SHOP9 = site(9658.5, -10535.1, 364.0, 3.11);
  K_EREZ.road = [10508.6, -10166.9]; K_GAR.road = [10802, -10299.8]; K_SHOP.road = [9658.8, -10546.6];
  const HADAR = S.HADAR9 = { road: [-3406.4, -9410.2], at: [-3411.4, -9409.7] };   // HaDarim street, Pardes Hanna: the verge on its western side
  flat(K_EREZ, -10, 11.5, -8.5, 11.5, 349.6, 4); solid(K_EREZ, -5.5, 4, -4.5, 3.5, 6.8, true); solid(K_EREZ, 4, 7.2, -3, 2, 3.6, true); solid(K_EREZ, -5.8, 0.6, 3.5, 7.5, 1.1); clearAt(K_EREZ, 17);
  flat(K_GAR, -9, 9, -9.5, 5.5, 351.7, 4); solid(K_GAR, -4.75, 4.75, -5.35, -4.85, 4.1); solid(K_GAR, -4.75, -4.25, -5.1, 1.2, 4.1); solid(K_GAR, 4.25, 4.75, -5.1, 1.2, 4.1); clearAt(K_GAR, 15);
  flat(K_SHOP, -8, 8, -5.5, 7, 363.98, 3); solid(K_SHOP, -4, 4, -1.75, 3.75, 3.4, true); clearAt(K_SHOP, 9);
  for (const [K, L] of [[K_EREZ, [[-9.4, 8.6, 3, 0.95], [-8.8, -2.4, 4, 0.9], [10.6, 5.2, 1, 0.9], [9.8, -5.6, 3, 1.0]]], [K_GAR, [[-7.6, -6.4, 3, 1.0], [7.8, -6.8, 4, 0.95]]]]) for (const [a, b, k, s] of L) { const p = K.w(a, b); HIL.plant.push([p[0], p[1], k, s]); }

  const rnd = s0 => { let s = s0; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const TEX = {
    pave: (c, w, h) => { const r = rnd(7); c.fillStyle = '#85807a'; c.fillRect(0, 0, w, h); const n = 8, a = w / n; for (let j = 0; j < n * 2; j++) for (let i = -1; i < n; i++) { const v = 148 + r() * 38; c.fillStyle = 'rgb(' + (v | 0) + ',' + (v * 0.96 | 0) + ',' + (v * 0.89 | 0) + ')'; c.fillRect(i * a + (j & 1 ? a / 2 : 0) + 2, j * a / 2 + 2, a - 4, a / 2 - 4); } },
    lawn: (c, w, h) => { const r = rnd(5); c.fillStyle = '#4f6a2f'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = r(); c.strokeStyle = 'rgba(' + (60 + v * 70 | 0) + ',' + (95 + v * 62 | 0) + ',' + (34 + v * 28 | 0) + ',.55)'; const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 7, y - 4 - r() * 7); c.stroke(); } },
    conc9: (c, w, h) => { const r = rnd(11); c.fillStyle = '#9a968e'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 120 + r() * 70; c.fillStyle = 'rgba(' + (v | 0) + ',' + (v | 0) + ',' + (v * 0.96 | 0) + ',.35)'; c.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 5); } c.strokeStyle = 'rgba(60,58,54,.5)'; c.lineWidth = 3; for (let i = 0; i <= 2; i++) { c.beginPath(); c.moveTo(i * w / 2, 0); c.lineTo(i * w / 2, h); c.moveTo(0, i * h / 2); c.lineTo(w, i * h / 2); c.stroke(); } for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(30,28,26,.22)'; c.beginPath(); c.ellipse(r() * w, r() * h, 18 + r() * 30, 10 + r() * 18, r() * 3, 0, 7); c.fill(); } }
  };
  const tx = n => S.tex8(n, 512, 512, TEX[n]);
  const sign = (key, bg, fg) => S.tex8('c9s_' + key + (HE() ? 'h' : 'e'), 512, 96, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = "400 70px 'Secular One','Bebas Neue',sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t(key), w / 2, h / 2 + 4); });
  const mkset = (id, K, r, build) => { S.SETS8[id] = { at: [K.x, K.z], r, build(W, g) {
    const G = S.geo({ rough: 0.82 }), M = S.geo({ metal: 0.55, rough: 0.4 }), E = S.geo({ basic: true }), L = h => S.lin8(h);
    const bx = (Q, w, h, d, col, a, y, b, r2, rx) => { const p = K.w(a, b); Q.used = 1; Q.box(w, h, d, L(col), p[0], K.y + y, p[1], K.ry + (r2 || 0), rx || 0); }, cy = (Q, r0, h, col, a, y, b, seg, r1) => { const p = K.w(a, b); Q.used = 1; Q.cyl(r0, h, L(col), p[0], K.y + y, p[1], seg || 10, r1); };
    const P = (names, a, y, b, o) => { const p = K.w(a, b); return S.prop8(names, p[0], K.y + y, p[1], Object.assign({ parent: g }, o, { ry: K.ry + ((o && o.ry) || 0) })); };
    const pic = (w, h, tex, a, y, b, r2) => { const p = K.w(a, b); return S.pic(w, h, tex, p[0], K.y + y, p[1], { ry: K.ry + (r2 || 0), parent: g, lit: true }); };
    const pad = (a, b, w, d, tex, o) => { const p = K.w(a, b); return S.padG8(g, p[0], p[1], K.ry, w, d, tex, o); };
    try { build({ g, G, M, E, bx, cy, P, pic, pad }); } catch (e) { console.error(e); }
    for (const Q of [G, M, E]) if (Q.used) Q.done(g); for (const o of g.children) if (o.isMesh) o.userData.c7 = false; if (build.lit) S.night9(g);
  } }; };

  Object.assign(S, { mkset9: mkset, clearAt9: clearAt, tx9: tx, sign9: sign, TEX9: TEX });   // for the places of the later missions
  // Erez's house, at the edge of the wood on HaAlon street: the house of the kit in a warm sand colour, a drive of paving out to the street
  mkset('erez9', K_EREZ, 1100, ({ G, bx, P, pad }) => {
    P(['houseW', 'houseM', 'houseG', 'houseL', 'houseV'], 0, 0, 0, { tint: '#eadbbd' });
    bx(G, 12.9, 0.5, 8.2, '#8f887c', 0.85, -0.5, -0.5); bx(G, 6.6, 0.5, 4.2, '#8f887c', -2.6, -0.5, 5.5);
    pad(0.6, 1.55, 23, 19.3, tx('lawn'), { up: 0.03, step: 1.3 }); pad(6.85, 9.6, 4.2, 9.2, tx('pave'), { up: 0.055, step: 1.2 }); pad(5.3, 4.3, 2.4, 2.4, tx('pave'), { up: 0.062 });
  });
  // the garage by the roundabout: an open shed of two bays and a forecourt
  mkset('gar9', K_GAR, 1100, ({ G, M, E, bx, cy, pic, pad }) => {
    pad(0, -1.9, 9.6, 6.6, tx('conc9'), { up: 0.03, step: 1.6 }); pad(0, 4.9, 11.5, 7, tx('conc9'), { up: 0.028, step: 1.4 });
    bx(G, 9.5, 4.1, 0.3, '#c9c3b6', 0, 0, -5.1); bx(G, 0.3, 4.1, 6.3, '#c9c3b6', -4.5, 0, -1.95); bx(G, 0.3, 4.1, 6.3, '#c9c3b6', 4.5, 0, -1.95);
    bx(M, 10.1, 0.22, 7.4, '#565c64', 0, 4.1, -1.7); bx(G, 9.3, 0.95, 0.32, '#b03a2e', 0, 3.15, 1.2); bx(G, 0.3, 3.15, 0.3, '#b03a2e', 0, 0, 1.2); pic(4.6, 0.8, sign('c9_g_sign', '#f2ede2', '#9c2a20'), 0, 3.625, 1.375);
    bx(G, 2.5, 0.9, 0.62, '#6b5a44', 2.9, 0, -4.55); bx(M, 0.72, 0.95, 0.46, '#b8322a', 0.9, 0, -4.6); cy(G, 0.29, 0.88, '#2c5a8a', 3.85, 0, -3.5, 12); for (let i = 0; i < 4; i++) cy(G, 0.34, 0.22, '#17181a', 3.7, i * 0.22, -2.3, 14);
    for (const a of [-3.6, -0.9]) { bx(M, 0.22, 2.7, 0.22, '#d9a520', a, 0, -2.2); bx(M, 0.5, 0.08, 1.5, '#d9a520', a + (a < -2 ? 0.36 : -0.36), 0.02, -2.2); }
    bx(E, 2.6, 0.07, 0.22, '#fff2d8', -2.2, 3.95, -2); bx(E, 2.6, 0.07, 0.22, '#fff2d8', 2.2, 3.95, -2);
  });
  // the market on the boulevard: a flat-roofed shop, an awning, crates of fruit outside
  mkset('shop9', K_SHOP, 1100, ({ G, M, E, bx, pic, pad }) => {
    pad(0, 5.2, 9.6, 2.9, tx('pave'), { up: 0.04, step: 1.2 });
    bx(G, 8, 3.4, 5.5, '#ddd3bd', 0, 0, 1); bx(G, 8.3, 0.18, 5.8, '#b8ae98', 0, 3.4, 1);
    bx(M, 1.5, 2.25, 0.08, '#1b232b', 0, 0, 3.78); for (const a of [-2.6, 2.6]) bx(M, 2.3, 1.35, 0.07, '#2c4256', a, 0.95, 3.78);
    bx(G, 8.5, 0.1, 2.3, '#2f7a4e', 0, 2.62, 4.85, 0, 0.13); bx(G, 5.2, 0.95, 0.16, '#f4f0e6', 0, 3.42, 3.7); pic(4.8, 0.84, sign('c9_s_sign', '#f4f0e6', '#1f6b3f'), 0, 3.895, 3.795);
    [[-3.2, '#e8842a'], [-2.45, '#c2392b'], [2.45, '#3f8a3a'], [3.2, '#e6c93a']].forEach(([a, col]) => { bx(G, 0.62, 0.42, 0.46, '#8a6a42', a, 0, 4.55); bx(G, 0.54, 0.13, 0.38, col, a, 0.42, 4.55); });
    bx(M, 1.15, 0.92, 0.62, '#eef1f3', 1.45, 0, 4.4); bx(E, 0.9, 0.3, 0.02, '#8fd0ff', 1.45, 0.45, 4.72);
  });

  /* ============================================================================================ the Friday table, and what the afternoon brings to it */
  const TB = S.TB9 = [HX - 5.2, HZ + 11.4];   // the middle of the table on the front lawn; it runs east-west
  // a seat: [along the table, across it, heading]. Gefen at the head; Ido, Hadar and Yoav with their backs to the street
  const SEATS = S.SEATS9 = { gefen: [-2.3, 0, PI / 2], dolev: [-1.1, -0.9, 0], nehorai: [0, -0.9, 0], erez: [1.1, -0.9, 0], ido: [1.1, 0.9, PI], hadar: [0, 0.9, PI], yoav: [-1.1, 0.9, PI] };
  const CHAIR = { gefen: '#7a3a2e', dolev: '#3f5a48', nehorai: '#2f4a6a', erez: '#5a5a5e', ido: '#6a5a3a', hadar: '#8a3a5a', yoav: '#3a6a6a' };
  const GRILL = [HX - 0.9, HZ + 13.7], FORD = S.FORD9 = { x: HX + 12.0, z: HZ + 18.4, h: PI / 2 }, TAIL = [FORD.x - 3.6, FORD.z + 0.2], SB = [HX - 2.4, HZ + 5.5];
  const gy = (x, z) => HIL.ground(x, z);

  Object.assign(S, {
    // Katzir is steep: with no pedal pressed a car that is almost standing stays where it is (nobody has to run after it)
    park9(dt) { const Q = this.rideS, c = Q && Q.car, I = Q && Q.inp; if (!c || !I || c.air) return; if (I.thr > 0.02 || I.brk > 0.02 || I.hb) { this._pk9 = 0; return; } this._pk9 = (this._pk9 || 0) + dt; if (this._pk9 < 0.25 || Math.abs(c.vf) > 2.6) return; const k = Math.exp(-dt * 6), v = Math.hypot(c.vx, c.vz) * k; if (v < 0.3) c.vx = c.vz = 0; else { c.vx *= k; c.vz *= k; } },
    friTable9(night) { const X = TB[0], Z = TB[1], y = gy(X, Z), G = this.geo({ rough: 0.95 }), L = h => this.lin8(night ? { '#f3eee2': '#8f8878', '#ece6d8': '#857e6e' }[h] || h : h);
      G.box(3.42, 0.035, 0.9, L('#7d6244'), X, y + 0.625, Z).box(3.52, 0.02, 1.0, L('#f3eee2'), X, y + 0.66, Z).box(3.52, 0.17, 0.012, L('#ece6d8'), X, y + 0.49, Z + 0.5).box(3.52, 0.17, 0.012, L('#ece6d8'), X, y + 0.49, Z - 0.5).box(0.012, 0.17, 1.0, L('#ece6d8'), X - 1.76, y + 0.49, Z).box(0.012, 0.17, 1.0, L('#ece6d8'), X + 1.76, y + 0.49, Z);
      for (const a of [-1.5, 1.5]) for (const b of [-0.34, 0.34]) G.box(0.045, 0.625, 0.045, L('#55585e'), X + a, y, Z + b);
      return G.done(); },
    friChairs9() { const L = []; for (const id of Object.keys(SEATS)) { const s = SEATS[id], x = TB[0] + s[0], z = TB[1] + s[1]; L.push(this.prop8(['chairF', 'chairM'], x, gy(x, z) - 0.01, z, { ry: s[2], tint: CHAIR[id] })); } return L; },
    friGrill9(lit) { const x = GRILL[0], z = GRILL[1], y = gy(x, z), G = this.geo({ metal: 0.5, rough: 0.5 }), L = h => this.lin8(h);
      for (const [a, b] of [[-0.2, -0.16], [0.2, -0.16], [0, 0.22]]) G.cyl(0.018, 0.62, L('#2a2a2c'), x + a, y, z + b, 6);
      G.cyl(0.2, 0.2, L('#1d1d20'), x, y + 0.6, z, 16, 0.3).cyl(0.31, 0.03, L('#3a3a3e'), x, y + 0.8, z, 16); const m = G.done();
      if (lit) { const e = this.cyl(0.25, 0.02, 0xff7a2a, x, y + 0.82, z, { emissive: 0xff5a1a, glow: 1.6, seg: 14 }); e.castShadow = false; if (this.H.q !== 'low') this.lamp(0xff8a40, 0.6, 5, x, y + 1.15, z); }
      return m; },
    // strings of bulbs from the pergola to two poles by the garden wall; at night they are the yard's light
    friLights9(night) { const G = this.geo({ basic: true }), W = this.geo({ rough: 1 }), L = h => this.lin8(h), P = [[HX - 5.55, H8.y + 3.0, HZ + 7.3], [HX + 0.35, H8.y + 3.0, HZ + 7.3], [HX - 9.4, 0, HZ + 15.3], [HX - 0.4, 0, HZ + 15.3]];
      for (const i of [2, 3]) { const p = P[i], g = gy(p[0], p[2]); p[1] = g + 2.8; W.cyl(0.035, 2.85, L('#5a4630'), p[0], g, p[2], 6); }
      const at = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(k * PI) * 0.4, lerp(a[2], b[2], k)];
      const run = (a, b, n) => { for (let i = 0; i < n; i++) { const p = at(a, b, i / n), q = at(a, b, (i + 1) / n), d = hyp(q[0] - p[0], q[2] - p[2]); W.box(0.012, 0.012, hyp(d, q[1] - p[1]), L('#1c1c1e'), (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, Math.atan2(q[0] - p[0], q[2] - p[2]), -Math.atan2(q[1] - p[1], d)); if (i > 0) G.cyl(0.03, 0.075, L(['#ffd98a', '#ffc46a', '#ffe7b0'][i % 3]), p[0], p[1] - 0.09, p[2], 8, 0.022); } };
      run(P[0], P[2], 10); run(P[1], P[3], 10); run(P[2], P[3], 11); run(P[0], P[3], 12); run(P[1], P[2], 12);
      const a = G.done(), b = W.done(); a.castShadow = false; b.castShadow = false;
      if (night) for (const p of (this.H.q === 'low' ? [[TB[0], TB[1]]] : [[TB[0] - 1.3, TB[1] - 0.2], [TB[0] + 1.7, TB[1] + 0.3], [HX - 1.0, HZ + 12.8]])) this.lamp(0xffc880, 0.85, 14, p[0], gy(p[0], p[1]) + 2.7, p[1]);
      return [a, b]; },
    // the challot, the salads, the meat and the bottles; a plate at every seat
    friFood9() { const X = TB[0], Z = TB[1], y = gy(X, Z) + 0.682, G = this.geo({ rough: 0.6 }), L = h => this.lin8(h);
      G.box(0.5, 0.02, 0.3, L('#8a6a48'), X - 0.2, y, Z).box(0.36, 0.1, 0.15, L('#c98a3a'), X - 0.28, y + 0.02, Z - 0.05, 0.3).box(0.34, 0.1, 0.15, L('#b9772e'), X - 0.1, y + 0.02, Z + 0.06, -0.2);
      [[-1.2, 0.05, '#6aa84f'], [-0.75, -0.18, '#d9463a'], [0.45, 0.16, '#e8d9a0'], [0.85, -0.14, '#7a4a8a'], [1.3, 0.1, '#e89a3a']].forEach(([a, b, c]) => { G.cyl(0.085, 0.06, L('#f4f1ea'), X + a, y, Z + b, 12, 0.12).cyl(0.105, 0.012, L(c), X + a, y + 0.056, Z + b, 12); });
      G.box(0.46, 0.035, 0.28, L('#c9ccd0'), X + 0.25, y, Z - 0.12).box(0.4, 0.04, 0.22, L('#6b3a22'), X + 0.25, y + 0.03, Z - 0.12);
      [[-0.55, 0.22, '#2f5a2a'], [0.62, 0.02, '#2a1a12'], [-1.5, -0.2, '#c8d8e0'], [1.55, -0.24, '#2f5a2a']].forEach(([a, b, c]) => { G.cyl(0.036, 0.2, L(c), X + a, y, Z + b, 8).cyl(0.014, 0.08, L(c), X + a, y + 0.2, Z + b, 6); });
      for (const id of Object.keys(SEATS)) { const s = SEATS[id], d = id === 'gefen' ? 0.78 : 0.56; G.cyl(0.11, 0.012, L('#f8f6f0'), X + s[0] + Math.sin(s[2]) * d, y, Z + s[1] + Math.cos(s[2]) * d, 14); }
      return G.done(); },
    // somebody on a folding chair at the table (the rig keeps the seat until the step is left)
    friSit9(id, pose, k) { const r = this.rig(id), s = SEATS[id]; if (!r || !s) return null; const x = TB[0] + s[0], z = TB[1] + s[1]; r.base = 'sitLow'; r.seatY = 0.39; r.surfY = 0.7; r.surfZ = id === 'gefen' ? 0.74 : 0.55; if (!r._fri9) { r._fri9 = 1; this.onLeave(() => { r._fri9 = 0; r.base = undefined; r.seatY = undefined; r.surfY = undefined; r.surfZ = undefined; }); }
      if (r.group.parent !== this.scene && r.group.parent) r.group.parent.remove(r.group); this.place(id, x, gy(x, z), z, s[2], pose || 'sitLow', k === undefined ? 0.4 : k); r.group.visible = true; return r; },

    /* ---- the market: six things on the list, and Dolev who keeps adding his own. done(bill, extras) */
    shop9(done) {
      const run = this.run, LIST = [['challah', 9], ['hummus', 6], ['salad', 13], ['meat', 50], ['drinks', 17], ['coal', 10]], JUNK = [['bamba', 11], ['choc', 7], ['ice', 15]], ALL = [LIST[0], JUNK[0], LIST[1], LIST[2], JUNK[1], LIST[3], LIST[4], JUNK[2], LIST[5]], cart = {}; let P = null, open = true, jn = 0; css();
      const left = () => LIST.filter(q => !cart[q[0]]).length, extra = () => JUNK.filter(q => cart[q[0]]).length, bill = () => ALL.reduce((a, q) => a + (cart[q[0]] ? q[1] : 0), 0);
      const sneak = () => { if (!open || run !== this.run) return; const free = JUNK.filter(q => !cart[q[0]]); if (free.length && this.p7 === P) { const q = free[jn % free.length]; cart[q[0]] = 1; this.sfx('pop', { vol: 0.5 }); this.say('dolev', jn++ % 2 ? 'c9_3_dj1' : 'c9_3_dj0', { bark: true }); P.draw(); } this.at(this.k(5), sneak); };
      const end = () => { if (!open) return false; open = false; const b = bill(), x = extra(); this.at(0, () => { if (run !== this.run) return; this.panel7Off(); done(b, x); }); return false; };
      P = this.panel7({ side: true, cls: 'c9-shop', html: B => `<h3>${t('c9_s_t')}</h3><div class="muted">${t('c9_s_s')}</div><div class="two" style="margin-top:8px">` + ALL.map(q => B('i_' + q[0], `<span>${cart[q[0]] ? '✓ ' : ''}${t('c9_s_' + q[0])}</span><span class="muted">${this.ltr(money(q[1]))}</span>`, { cls: cart[q[0]] ? (LIST.indexOf(q) >= 0 ? 'in' : 'bad') : '' })).join('') + `</div><div class="row" style="margin-top:8px"><span class="muted">${left() ? t('c9_s_left', { n: left() }) : ''}</span><b>${t('c9_s_bill', { n: this.ltr(money(bill())) })}</b></div><div class="foot">${B('pay', t('c9_s_pay'), { cls: 'go', key: 'KeyE', dis: left() > 0 })}</div>`,
        act: id => { if (id === 'pay') return left() > 0 ? undefined : end(); const k = id.slice(2); cart[k] = cart[k] ? 0 : 1; this.sfx(cart[k] ? 'lootGrab' : 'toss', { vol: 0.45 }); } });
      this.at(this.k(2.8), sneak); if (this.T.bot) this.at(this.k(1.2), () => { if (run !== this.run || !open) return; for (const q of LIST) cart[q[0]] = 1; for (const q of JUNK) cart[q[0]] = 0; end(); });
      return { cart, left, bill, extra, tap: k => P && this.p7 === P && P.act('i_' + k), pay: () => P && this.p7 === P && P.act('pay') };
    },

    /* ---- the garage: four wheel bolts. A marker sweeps the bar; a press on the green tightens one. done(misses) */
    wrench9(done) {
      const run = this.run, $ = this.$; css(); const el = document.createElement('div'); el.className = 'c9-wr'; el.innerHTML = '<span></span><u><i></i><b></b></u>'; $.root.appendChild(el); this.onLeave(() => el.remove());
      const cap = el.firstChild, zone = el.querySelector('i'), mk = el.querySelector('b'), Z0 = [0.56, 0.2, 0.66, 0.34], ZW = [0.24, 0.2, 0.17, 0.14], SP = [0.85, 1.05, 1.25, 1.45]; let n = 0, x = 0, dir = 1, miss = 0, lock = 0, over = false;
      const set = () => { cap.textContent = t('c9_w_t', { n }); zone.style.left = Z0[n] * 100 + '%'; zone.style.width = ZW[n] * 100 + '%'; };
      const hit = () => { if (over || lock > 0 || run !== this.run) return; if (x >= Z0[n] && x <= Z0[n] + ZW[n]) { n++; this.sfx('lockOpen', { vol: 0.7 }); this.sfx('servo', { vol: 0.5 }); lock = 0.4; if (n >= 4) { over = true; cap.textContent = t('c9_w_t', { n }); this.btns(null); this.at(0.45, () => { el.remove(); if (run === this.run) done(miss); }); return; } set(); } else { miss++; this.sfx('hitMetal', { vol: 0.5 }); lock = 0.55; el.classList.add('no'); } };
      const tick = dt => { if (over) return; if (lock > 0) { lock -= dt; if (lock <= 0) el.classList.remove('no'); } x += dir * SP[n] * dt; if (x > 1) { x = 1; dir = -1; } if (x < 0) { x = 0; dir = 1; } mk.style.left = x * 100 + '%'; if (this.T.bot && lock <= 0 && x > Z0[n] + ZW[n] * 0.3 && x < Z0[n] + ZW[n] * 0.7) hit(); };
      set(); this.btns([{ id: 'wr', label: 'c9_b_wr', keys: ['Space', 'KeyE'], fn: hit }], true); this.tipLine(t('c9_h_wr'));
      return { tick, hit, state: () => ({ n, x: +x.toFixed(3), z0: Z0[Math.min(n, 3)], zw: ZW[Math.min(n, 3)], miss, over }) };
    },

    /* ---- shesh-besh with Nehorai, first to three: the higher throw takes the round, a double beats a plain throw. done(won) */
    dice9(done, roll) {
      const run = this.run, D = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'], sc = [0, 0]; let P = null, th = null, busy = false, msg = '', seed = 7 + ((this.clockT * 1000) | 0) % 9973, over = false; css();
      const rnd6 = () => { seed = (seed * 16807) % 2147483647; return 1 + (seed % 6); }, val = d => (d[0] === d[1] ? 100 + d[0] : d[0] + d[1]);
      const draw = () => { if (P && this.p7 === P) P.draw(); };
      const throwIt = () => { if (busy || over || run !== this.run) return; busy = true; msg = ''; th = null; this.sfx('diceRoll', { vol: 0.8 }); if (roll) roll(0); draw();
        this.at(this.k(0.9), () => { if (run !== this.run) return; const a = [rnd6(), rnd6()]; th = [a, null]; this.sfx('checker', { vol: 0.6 }); if (a[0] === a[1]) { msg = t('c9_sb_dbl'); this.sfx('star', { vol: 0.5 }); } draw(); if (roll) roll(1); this.sfx('diceRoll', { vol: 0.6 });
          this.at(this.k(1.0), () => { if (run !== this.run) return; const b = [rnd6(), rnd6()]; th = [a, b]; this.sfx('checker', { vol: 0.6 }); const va = val(a), vb = val(b); if (va === vb) msg = t('c9_sb_tie'); else { sc[va > vb ? 0 : 1]++; msg = ''; this.sfx(va > vb ? 'uiPop' : 'starDown', { vol: 0.6 }); } busy = false;
            if (sc[0] >= 3 || sc[1] >= 3) { over = true; msg = t(sc[0] >= 3 ? 'c9_sb_win' : 'c9_sb_lose'); draw(); this.at(this.k(1.5), () => { if (run !== this.run) return; this.panel7Off(); done(sc[0] >= 3); }); return; } draw(); if (this.T.bot) this.at(0.2, throwIt); }); }); };
      const face = (d, w) => (d ? `<span class="${w ? 'w' : ''}">${D[d[0] - 1]}${D[d[1] - 1]}</span>` : '<span style="opacity:.3">⚀⚀</span>');
      P = this.panel7({ side: true, html: B => { const a = th && th[0], b = th && th[1], wa = a && b && val(a) > val(b), wb = a && b && val(b) > val(a); return `<h3>${t('c9_sb_t')}</h3><div class="c9-dice"><div><small>${t('c9_sb_you')} · ${this.pips(sc[0], 3)}</small>${face(a, wa)}</div><div><small>${this.nameOf('nehorai')} · ${this.pips(sc[1], 3)}</small>${face(b, wb)}</div></div><div class="row"><span style="text-align:center;min-height:22px">${msg}</span></div><div class="foot">${B('roll', t('c9_sb_roll'), { cls: 'go', key: 'KeyE', dis: busy || over })}</div>`; }, act: id => { if (id === 'roll') throwIt(); } });
      if (this.T.bot) this.at(this.k(0.6), throwIt);
      return { roll: () => P && this.p7 === P && P.act('roll'), score: () => sc.slice(), busy: () => busy, over: () => over };
    }
  });

  /* ============================================================================================ n_friday: the afternoon in Katzir
     The hub runs on chapter 8's roam. Kept in the save: flags.fri = { yard, shop, erez, hadar, yoav, sb, yn (pieces of the yard already
     carried), in (the opening was seen) }. Who rides along is not kept: after a reload everyone whose errand is done is already in the yard. */
  C7_TEXT({
    c9_l_ph: ['פרדס חנה', 'Pardes Hanna'], c9_l_skipS: ['דילגתם על הנסיעה: {k} ק״מ.', 'The drive was skipped: {k} km.'], c9_t_paid: ['שולם: {c}', 'Paid: {c}'], c9_p_wait: ['מחכה לרכב', 'Waiting for the car'],
    c9_3_e0b: ['שמעתי, שמעתי. אני בא.', "I heard you, I heard you. I'm coming."]   // a bridge line of mine, as the others of the errands
  });
  const ERR = ['yard', 'shop', 'erez', 'hadar', 'yoav'], GOAL = { yard: 'yard', shop: 'shop', erez: 'erez', hadar: 'hadar', yoav: 'gar' }, WHO = { shop: 'dolev', erez: 'erez', hadar: 'hadar', yoav: 'yoav' }, FRI = ['dolev', 'erez', 'hadar', 'yoav'];
  // where each one stands in the yard once he is there; the way in from the street; where a car stops in front of the house
  const SPOT = S.SPOT9 = { dolev: [HX - 0.1, HZ + 13.1], erez: [HX - 8.9, HZ + 7.6], hadar: [HX - 2.7, HZ + 9.4], yoav: [HX + 2.4, HZ + 10.3], ido: [HX - 6.9, HZ + 14.5] };
  const GATE = [[HX + 6.85, HZ + 17.6], [HX + 6.85, HZ + 14.7]], HOMEC = [PL.home.at[0] + 8, PL.home.at[1] - 3];
  const SHOPD = K_SHOP.w(0, 5.6), GARF = K_GAR.w(0.4, 3.3), NIRO = K_GAR.w(-2.25, -1.9), EDOOR = K_EREZ.w(5.3, 4.7), YD = H8.y + 0.3, SBG = [HX - 3.3, HZ + 5.7, 1.45], SBN = [HX - 1.5, HZ + 5.8, -1.5];

  def9('n_friday', function () { const j = this.k9At; return { at: j ? [j.x, j.z] : PL.home.at, preset: (j && j.pre) || 'noon', card: j && j.k ? { b: t(j.far ? 'c9_l_ph' : 'c8_l_skip'), s: t('c9_l_skipS', { k: j.k }) } : null }; }, function () {
    const run = this.run, il = this.il8(), j = this.k9At, low = this.H.q === 'low', T3 = this.H.T; this.k9At = null;
    const F = this.save.flags.fri || (this.save.flags.fri = {}), nDone = () => ERR.filter(k => F[k]).length, pre = () => { const n = nDone(); return n >= 4 ? 'dusk' : n >= 2 ? 'golden' : 'noon'; };
    if (!this.useMap(pre(), 0)) return; this.cine(false); css();
    const riders = (this.k9Riders || []).filter(id => FRI.indexOf(id) >= 0).slice(0, 3); this.k9Riders = null;
    const st = {}; for (const k of Object.keys(WHO)) { const id = WHO[k]; st[id] = riders.indexOf(id) >= 0 ? 'car' : F[k] ? 'yard' : 'home'; }
    let ver = 0, R = null, O = null, wr = null, sbOn = false, tbl = false, chr = false, grl = false, fullT = -99, hadarOn = false, carryK = 0, over = false, walking = 0, pend = false, held = null, farG = '';
    const save = () => this.persist(), gyy = (x, z) => HIL.ground(x, z), bags = {}, yn = () => (F.yard ? 3 : F.yn | 0);
    let yPh = F.yard ? 2 : yn() > 0 ? 1 : 0, yi = yn();
    // what stands in the way while this afternoon lasts (Ido's pickup, the car on the lift): solids of the map, taken away again
    const tmp = [], box = (x0, x1, z0, z1, y, h) => { const e = { x0, x1, z0, z1, y0: y - 1.5, y1: y + h }; HIL.extra.push(e); tmp.push(e); }; this.onLeave(() => { for (const e of tmp) { const i = HIL.extra.indexOf(e); if (i >= 0) HIL.extra.splice(i, 1); } });
    const wall = (x, z) => { if (tbl && Math.abs(x - TB[0] + (chr ? 0.48 : 0)) < (chr ? 2.55 : 2.0) && Math.abs(z - TB[1]) < (chr ? 1.5 : 0.8)) return true; return grl && hyp(x - GRILL[0], z - GRILL[1]) < 0.6; };
    // a view of a scene: from p (py above its ground) at l (ly above its ground); sh moves the subject out from under a side panel
    const shot = (p, py, l, ly, fov, sh, y0) => { const dx = l[0] - p[0], dz = l[1] - p[1], n = hyp(dx, dz) || 1, s = (HE() ? -1 : 1) * (sh || 0), yp = y0 === undefined ? gyy(p[0], p[1]) : y0, yl = y0 === undefined ? gyy(l[0], l[1]) : y0; this.cam([p[0], yp + py, p[1]], [l[0] - dz / n * s, yl + ly, l[1] + dx / n * s], fov); this.camFn = null; };
    const walkPath = (id, P, fn) => { const r = this.rigs && this.rigs[id]; if (!r || !P.length) { if (fn) fn(); return; } const q = P[0], g = r.group.position, L = hyp(q[0] - g.x, q[1] - g.z); this.walkTo(id, q[0], q[1], Math.max(0.3, L / 2.3), 'walk', () => walkPath(id, P.slice(1), fn)); };
    // where a drive that is skipped ends: `back` metres before the end of the road there, facing along it
    const arrive = (from, to, back) => { const r = this.route8(from.x, from.z, to.x, to.z); if (!r) { const a = this.snap8(to.x, to.z); return { x: a.x, z: a.z, h: ang(to.x - from.x, to.z - from.z), len: hyp(to.x - from.x, to.z - from.z) }; }
      const P = r.pts; let len = 0; for (let i = 1; i < P.length; i++) len += hyp(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]); let i = P.length - 1, d = 0; while (i > 0 && d < back) { d += hyp(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]); i--; }
      const a = P[i], b = P[Math.min(P.length - 1, i + 1)]; return { x: a[0], z: a[2], h: ang(b[0] - a[0], b[2] - a[2]), len }; };

    /* ---- the yard: what is already there, Ido and his pickup, the three loads */
    if (yn() > 0) { this.friTable9(); tbl = true; } if (yn() > 1) { this.friChairs9(); chr = true; } if (yn() > 2) { this.friGrill9(false); grl = true; this.friLights9(false); }
    const ford = this.car8('ford').rig; if (ford) { this.stand8(ford, FORD.x, FORD.z, FORD.h); try { ford.setLights(false); } catch (e) {} } box(FORD.x - 2.75, FORD.x + 2.75, FORD.z - 1.02, FORD.z + 1.02, gyy(FORD.x, FORD.z), 1.9);
    const ITEMS = ['table', 'chairs', 'grill'], MARKS = [[TB[0], TB[1]], [TB[0] + 0.2, TB[1] + 2.1], [GRILL[0], GRILL[1]]];
    // a load, as it is carried: its handle is its origin and it hangs from the hand
    const mkItem = k => { const g = new T3.Group(), L = h => this.lin8(h), b = (w, h, d, c, x, y, z) => this.box(w, h, d, L(c), x, y, z, { parent: g, shadow: false }), c = (r, h, col, x, y, z, r2) => this.cyl(r, h, L(col), x, y, z, { parent: g, seg: 12, r2 });
      if (k === 'table') { b(0.07, 0.74, 1.52, '#7d6244', 0, -0.62, 0); b(0.075, 0.035, 1.56, '#f3eee2', 0, 0.09, 0); b(0.03, 0.6, 0.04, '#55585e', 0.05, -0.55, 0.5); b(0.03, 0.6, 0.04, '#55585e', 0.05, -0.55, -0.5); }
      else if (k === 'chairs') { b(0.05, 0.72, 0.44, CHAIR.gefen, -0.035, -0.62, 0); b(0.05, 0.72, 0.44, CHAIR.hadar, 0.035, -0.62, 0.03); b(0.05, 0.72, 0.44, CHAIR.nehorai, 0.105, -0.62, -0.02); }
      else if (k === 'grill') { c(0.2, 0.2, '#1d1d20', 0, -0.25, 0, 0.3); c(0.31, 0.03, '#3a3a3e', 0, -0.05, 0); for (const [a, e] of [[-0.2, -0.16], [0.2, -0.16], [0, 0.22]]) c(0.018, 0.47, '#2a2a2c', a, -0.72, e); c(0.012, 0.07, '#c9ccd0', 0, -0.02, 0); }
      else { b(0.3, 0.32, 0.13, '#f1f1ec', 0, -0.36, 0); b(0.02, 0.07, 0.1, '#f1f1ec', 0, -0.05, 0); }   // a shopping bag
      return g; };
    const bedY = gyy(FORD.x - 1.6, FORD.z) + 0.78, BED = [[FORD.x - 1.5, bedY + 0.64, FORD.z - 0.42], [FORD.x - 1.15, bedY + 0.64, FORD.z + 0.12], [FORD.x - 2.15, bedY + 0.74, FORD.z + 0.42]];
    const onBed = i => { const g = items[i]; if (!g) return; this.scene.add(g); g.position.set(BED[i][0], BED[i][1], BED[i][2]); g.rotation.set(0, PI / 2, 0); g.visible = true; };
    const items = ITEMS.map((k, i) => { if (i < yn()) return null; const g = mkItem(k); this.props.push(g); return g; }); items.forEach((g, i) => onBed(i));
    const ring = this.cyl(0.95, 0.03, 0xffc94a, 0, 0, 0, { alpha: 0.42, emissive: 0xffc94a, glow: 0.7, seg: 24 }); ring.castShadow = false; ring.visible = false;
    { const p = F.yard ? SPOT.ido : [FORD.x - 1.9, FORD.z + 1.32]; this.place('ido', p[0], gyy(p[0], p[1]), p[1], F.yard ? ang(TB[0] - p[0], TB[1] - p[1]) : 0, F.yard ? 'crossed' : 'lean'); }
    const yardStart = () => { if (yPh !== 0 || R.pan || R.busy) return; yPh = 1; ver++; const i = this.rigs.ido; if (i) { i.group.rotation.y = ang(R.x - i.group.position.x, R.z - i.group.position.z); this.pose('ido', 'idle'); } this.lines([['ido', 'c9_3_i0']]); this.tip7('c9_h_carry', 9); };
    const take = () => { if (yPh !== 1 || held || R.pan || R.busy || R.mode !== 'foot') return; const g = items[yi]; if (!g) return; held = this.hold8('gefen', g, { up: -0.02, out: 0.02 }); carryK = 0; this.sfx(yi === 2 ? 'hitMetal' : 'cloth', { vol: 0.5 }); const m = MARKS[yi]; ring.position.set(m[0], gyy(m[0], m[1]) + 0.03, m[1]); ring.visible = true; ver++; };
    const putBack = () => { if (!held) return; held.off(); held = null; onBed(yi); ring.visible = false; if (R.w) R.w.idle = null; ver++; };
    const yardDone = () => { yPh = 2; F.yard = 1; this.friLights9(false); const p = SPOT.ido; this.pose('ido', 'idle'); walkPath('ido', GATE.concat([p]), () => { const r = this.rigs && this.rigs.ido; if (r) { r.group.rotation.y = ang(TB[0] - p[0], TB[1] - p[1]); this.pose('ido', 'crossed'); } }); this.lines([0.5, ['ido', 'c9_3_i1', { bark: true }]]); this.toast('c9_t_yard', '#7dffb0'); errand('yard'); };
    const putDown = () => { if (!held || R.pan || R.busy) return; held.off(); held = null; items[yi] = null; ring.visible = false; const w = R.w; if (w) w.idle = null;
      if (yi === 0) { this.friTable9(); tbl = true; this.sfx('impact', { vol: 0.5 }); } else if (yi === 1) { this.friChairs9(); chr = true; this.sfx('chairScrape', { vol: 0.6 }); } else { this.friGrill9(false); grl = true; this.sfx('hitMetal', { vol: 0.5 }); }
      if (w) for (let n = 0; n < 40 && wall(w.x, w.z); n++) w.z += 0.12;   // never left standing inside what was just put down
      yi++; F.yn = yi; ver++; if (yi >= 3) yardDone(); else save(); };

    /* ---- the friends: where each one is, how he gets into the car and out of it at the house */
    const seat = (id, q, k) => { const r = this.rig(id); if (!r) return null; r.base = 'sitLow'; r.seatY = 0.39; r.surfY = 0.715; r.surfZ = 0.6; if (!r._sb9) { r._sb9 = 1; this.onLeave(() => { r._sb9 = 0; r.base = undefined; r.seatY = undefined; r.surfY = undefined; r.surfZ = undefined; }); } this.place(id, q[0], YD, q[1], q[2], 'sitLow', k === undefined ? 0.4 : k); return r; };
    const unseat = id => { const r = this.rigs && this.rigs[id]; if (r) { r.base = undefined; r.seatY = undefined; r.surfY = undefined; r.surfZ = undefined; } };
    seat('nehorai', SBN, 0.45);
    const inYard = id => { const p = SPOT[id], to = id === 'dolev' ? GRILL : TB; this.place(id, p[0], gyy(p[0], p[1]), p[1], ang(to[0] - p[0], to[1] - p[1]), id === 'erez' ? 'crossed' : 'idle'); };
    for (const id of FRI) if (st[id] === 'yard') inYard(id);
    if (st.dolev === 'home') { const p = K_SHOP.w(1.5, 4.7); this.place('dolev', p[0], gyy(p[0], p[1]), p[1], K_SHOP.ry, 'idle'); }
    const niro = this.car8('niro').rig; if (niro) { this.stand8(niro, NIRO[0], NIRO[1], K_GAR.ry); niro.group.position.y += 0.3; try { niro.setLights(false); } catch (e) {} } for (const e of solid(K_GAR, -3.2, -1.3, -4.1, 0.3, 1.7)) tmp.push(e);
    if (st.yoav === 'home') { const p = K_GAR.w(-3.5, -0.5); this.place('yoav', p[0], gyy(p[0], p[1]), p[1], K_GAR.ry + PI / 2, 'wrench'); }
    const solo = () => !!(S.CARS8[O.car] && S.CARS8[O.car].solo), carStop = () => R.mode === 'foot' || Math.abs(R.v) < 1.2;
    const hpNow = () => (R.mode === 'car' && this.rideS && this.rideS.hp !== undefined ? this.rideS.hp : R.car.hp);
    const refresh = () => { const hp = hpNow(); R.setCar(O.car); R.car.hp = hp; const d = clamp((1 - hp) * 0.9, 0, 0.9); if (R.mode === 'car' && this.rideS) { this.rideS.hp = hp; try { this.rideS.car.rig.setDamage(d); } catch (e) {} } else { const rc = R.rig(); if (rc) { try { rc.setDamage(d); } catch (e) {} } } if (held && R.w) R.w.idle = 'carry'; };
    const want = () => { if (riders.length >= 3 || nDone() >= 3) return 'home'; for (const k of ERR) if (!F[k]) return GOAL[k]; return 'home'; };
    const board = id => { if (run !== this.run || over || st[id] === 'car') return; if (solo() || riders.length >= 3 || R.pan || R.busy) { st[id] = 'wait'; return; } st[id] = 'car'; riders.push(id); if (bags[id]) { bags[id].off(); bags[id] = null; } refresh(); this.toast2('c9_t_in', { n: this.nameOf(id) }, '#7dffb0'); ver++; R.setGoal(want()); };
    const alight = () => { if (run !== this.run || over || !riders.length) return; const L = riders.splice(0), c = { x: R.car.x, z: R.car.z, h: R.car.h }, out = c.z > HZ + 16.2; refresh();
      L.forEach((id, i) => { st[id] = 'yard'; const sd = i === 1 ? -1.6 : 1.6, bk = i === 0 ? 0.35 : -0.8, x = c.x + Math.cos(c.h) * sd + Math.sin(c.h) * bk, z = c.z - Math.sin(c.h) * sd + Math.cos(c.h) * bk, p = SPOT[id], to = id === 'dolev' ? GRILL : TB; this.place(id, x, gyy(x, z), z, c.h, 'idle');
        this.at(this.k(0.5 + i * 0.7), () => { if (run === this.run) walkPath(id, (out ? GATE : []).concat([p]), () => { const r = this.rigs && this.rigs[id]; if (r) r.group.rotation.y = ang(to[0] - p[0], to[1] - p[1]); if (id === 'erez') this.pose(id, 'crossed'); }); }); });
      this.toast('c9_t_out', '#7dffb0'); ver++; if (R.goal === 'home') R.setGoal(want() === 'home' ? (F.yard ? 'table' : 'home') : want()); };
    const friends = () => {
      if (!F.hadar) { const d = hyp(R.x - HADAR.at[0], R.z - HADAR.at[1]); if (!hadarOn && d < 450) { hadarOn = true; this.place('hadar', HADAR.at[0], gyy(HADAR.at[0], HADAR.at[1]), HADAR.at[1], PI / 2, 'crossed'); }
        if (hadarOn && d < 17 && carStop() && !R.pan && !R.busy) { F.hadar = 1; st.hadar = 'wait'; const r = this.rigs && this.rigs.hadar; if (r) r.group.rotation.y = ang(R.x - HADAR.at[0], R.z - HADAR.at[1]); this.pose('hadar', 'idle'); this.lines([['hadar', 'c9_3_h0'], 0.2, ['gefen', 'c9_3_g9']]); errand('hadar'); } }
      if (R.pan || R.busy) return;
      for (const id of FRI) { if (st[id] !== 'wait') continue; const r = this.rigs && this.rigs[id]; if (!r) continue; const p = r.group.position, d = hyp(p.x - R.car.x, p.z - R.car.z); if (d > 36 || !carStop()) continue;
        if (solo() || riders.length + walking >= 3) { if (this.clockT - fullT > 12) { fullT = this.clockT; this.toast(solo() ? 'c9_t_solo' : 'c9_t_full', '#ffc94a'); } continue; }
        // to the door of the car on his side, and in
        st[id] = 'walk'; walking++; const c0 = { x: R.car.x, z: R.car.z }, n = riders.length + walking - 1, sd = n === 1 ? -1.55 : 1.55, bk = n === 0 ? 0.35 : -0.75, h = R.car.h, tx = c0.x + Math.cos(h) * sd + Math.sin(h) * bk, tz = c0.z - Math.sin(h) * sd + Math.cos(h) * bk;
        this.pose(id, 'idle'); this.walkTo(id, tx, tz, Math.max(0.4, hyp(tx - p.x, tz - p.z) / 2.4), 'walk', () => { walking--; if (hyp(R.car.x - c0.x, R.car.z - c0.z) > 4) { st[id] = 'wait'; return; } this.at(0, () => board(id)); }); }
      if (riders.length && !walking && !pend && carStop() && hyp(R.car.x - DRV.x, R.car.z - DRV.z) < 30) { pend = true; this.at(0.3, () => { pend = false; if (run === this.run && !R.pan && !R.busy && carStop() && hyp(R.car.x - DRV.x, R.car.z - DRV.z) < 30) alight(); }); }
    };

    /* ---- the errands */
    const objective = () => { const n = nDone(), L = ERR.map(k => ({ t: 'c9_o3_' + k, done: !!F[k] })); if (n >= 3) L.push({ t: 'c9_o3z', cur: true }); else { const i = L.findIndex(l => !l.done); if (i >= 0) L[i].cur = true; } this.obj('c9_o3', L); };
    const errand = id => { save(); ver++; objective(); this.sfx('checkpoint', { vol: 0.6 }); const n = nDone(); this.time(pre(), 50); if (n === 3) this.toast('c9_t_eve', '#ffc94a'); else if (n < 3) this.toast2('c9_t_err', { n: n + '/3' }, '#7dffb0'); if (R.goal === GOAL[id]) R.setGoal(want()); };
    const shopStart = () => { if (st.dolev !== 'home' || R.pan || R.busy || this.p7 || R.mode !== 'foot') return; R.hold(true); const cam0 = this.camFn, w = R.w, d = this.rigs && this.rigs.dolev; shot(K_SHOP.w(-3.6, 10.4), 1.65, K_SHOP.w(0.7, 4.7), 1.15, 44, 0.9, K_SHOP.y);
      if (d) d.group.rotation.y = ang(w.x - d.group.position.x, w.z - d.group.position.z);
      this.lines([['dolev', 'c9_3_d0']], () => { if (run !== this.run) return; this.shop9(bill => { if (run !== this.run) return; const b = this.base(), c = Math.min(b.cash, bill); b.cash -= c; this.baseSet(b); this.sfx('purchase'); this.toast2('c9_t_paid', { c: this.ltr(money(c)) }, '#7dffb0');
        F.shop = 1; st.dolev = 'wait'; const g = mkItem('bag'); this.props.push(g); bags.dolev = this.hold8('dolev', g, { up: -0.02, out: 0 }); this.camFn = cam0; R.hold(false); this.lines([0.4, ['dolev', 'c9_3_d9', { bark: true }]]); errand('shop'); }); }); };
    const erezCall = () => { if (st.erez !== 'home' || R.pan || R.busy) return; const car = R.mode === 'car'; if (car) this.sfx('horn', { vol: 0.8 }); F.erez = 1; st.erez = 'wait'; this.place('erez', EDOOR[0], gyy(EDOOR[0], EDOOR[1]), EDOOR[1], K_EREZ.ry, 'idle'); this.sfx('door', { vol: 0.5 }); this.lines([car ? 0.7 : 0.3, ['erez', car ? 'c9_3_e0' : 'c9_3_e0b', { bark: true }]]); errand('erez'); };
    const garStart = () => { if (st.yoav !== 'home' || R.pan || R.busy || this.p7 || R.mode !== 'foot') return; R.hold(true); const w = R.w, b0 = { x: w.x, z: w.z, yaw: w.yaw }, cam0 = this.camFn, gp = K_GAR.w(-3.5, 0.6);
      this.place('gefen', gp[0], gyy(gp[0], gp[1]), gp[1], K_GAR.ry + PI * 0.72, 'kneel'); shot(K_GAR.w(-4.05, 3.9), 1.25, K_GAR.w(-3.0, -0.2), 0.62, 46, 0, K_GAR.y);
      const back = () => { this.camFn = cam0; w.x = b0.x; w.z = b0.z; w.yaw = b0.yaw; this.place('gefen', w.x, gyy(w.x, w.z), w.z, w.yaw, 'idle'); w.rig = this.rig('gefen'); R.hold(false); };
      this.lines([['yoav', 'c9_3_y0']], () => { if (run !== this.run) return; wr = this.wrench9(() => { wr = null; if (run !== this.run) return; this.tipLine(''); F.yoav = 1; st.yoav = 'wait'; const p = K_GAR.w(-2.7, 2.6); this.place('yoav', p[0], gyy(p[0], p[1]), p[1], K_GAR.ry, 'idle'); back(); this.lines([['yoav', 'c9_3_y1', { bark: true }]]); errand('yoav'); }); }); };
    const sbStart = () => { if (sbOn || R.pan || R.busy || this.p7 || R.mode !== 'foot') return; sbOn = true; R.hold(true); const w = R.w, b0 = { x: w.x, z: w.z, yaw: w.yaw }, cam0 = this.camFn; seat('gefen', SBG, 0.3);
      shot([HX - 0.5, HZ + 7.05], 1.5, [HX - 2.45, HZ + 5.6], 0.8, 52, 0.55, YD);
      const bd = this.box(0.46, 0.03, 0.36, this.lin8('#6b4a2c'), SB[0], YD + 0.717, SB[1], { shadow: false }), d1 = this.box(0.03, 0.03, 0.03, 0xf4f1ea, SB[0] - 0.05, YD + 0.747, SB[1] + 0.04, { shadow: false }), d2 = this.box(0.03, 0.03, 0.03, 0xf4f1ea, SB[0] + 0.06, YD + 0.747, SB[1] - 0.03, { shadow: false, ry: 0.6 });
      const thr = who => { const id = who ? 'nehorai' : 'gefen', t0 = this.clockT; this.pose(id, 'dice', () => clamp((this.clockT - t0) / 0.85, 0, 1)); this.at(1.0, () => { if (run === this.run && sbOn) this.pose(id, 'sitLow', who ? 0.45 : 0.3); }); };
      this.lines([['nehorai', 'c9_3_n0', { bark: true }]]);
      this.dice9(won => { if (run !== this.run) return; for (const m of [bd, d1, d2]) if (m.parent) m.parent.remove(m); unseat('gefen'); this.camFn = cam0; w.x = b0.x; w.z = b0.z; w.yaw = b0.yaw; this.place('gefen', w.x, gyy(w.x, w.z), w.z, w.yaw, 'idle'); w.rig = this.rig('gefen'); this.pose('nehorai', 'sitLow', 0.45); sbOn = false; R.hold(false); if (!F.sb) { F.sb = 1; save(); } this.lines([['nehorai', won ? 'c9_3_n8' : 'c9_3_n9', { bark: true }]]); }, thr); };
    const dinnerAsk = () => { if (over || R.busy || this.p7 || nDone() < 3) return; R.hold(true); this.ask8({ title: t('c9_q_din'), text: t('c9_q_dinS'), yes: t('c9_q_dinY'), no: t('c9_q_dinN'), onYes: () => { over = true; R.busy = true; this.btns(null); this.cut(() => this.go('n_dinner'), 0.6); }, onNo: () => R.hold(false) }); };
    const homeMenu = () => this.homeUI8(R, { rows: B => `<div class="row">${nDone() >= 3 ? B('din', t('c9_hm_dinner')) : `<span class="muted">${t('c9_hm_need', { n: nDone() })}</span>`}</div><div class="row">${B('cars', t('c8_z_cars'))}</div>`,
      act: id => { if (id === 'din' || id === 'cars') { this.at(0, () => { if (this._homeUI) this._homeUI.end(); if (id === 'din') dinnerAsk(); else this.cars8(R, H8.drive); }); return false; } } });

    /* ---- the places (made again only when something changed: the roam asks for them every frame) */
    let PLc = null, PLv = -1; const places = () => { if (PLv !== ver) { PLv = ver; PLc = build(); } return PLc; };
    const build = () => { const L = this.katzir8(null); L[0].act = () => homeMenu();
      if (F.yard) L.push({ id: 'table', n: 'c9_p_table', x: TB[0] + 2.9, z: TB[1], px: HOMEC[0], pz: HOMEC[1], r: 2.4, rf: 2.3, foot: true, see: 300, hide: nDone() < 3, btn: 'c9_b_din', act: dinnerAsk });
      else if (yPh === 0) L.push({ id: 'yard', n: 'c9_p_yard', x: TAIL[0], z: TAIL[1], px: HOMEC[0], pz: HOMEC[1], r: 3, rf: 2.6, foot: true, see: 600, btn: 'c9_b_yard', act: yardStart });
      else if (!held) L.push({ id: 'yard', n: 'c9_p_yard', x: TAIL[0], z: TAIL[1], px: HOMEC[0], pz: HOMEC[1], r: 3, rf: 2.6, foot: true, see: 600, key: 'i' + yi, btnT: () => t('c9_b_take', { n: t('c9_i_' + ITEMS[Math.min(yi, 2)]) }), act: take });
      else { const m = MARKS[yi]; L.push({ id: 'yard', n: 'c9_p_mark', x: m[0], z: m[1], px: HOMEC[0], pz: HOMEC[1], r: 2.3, rf: 2.2, foot: true, see: 300, key: 'm' + yi, btn: 'c9_b_put', act: putDown }); }
      L.push({ id: 'sb', n: 'c9_p_sb', x: HX - 2.4, z: HZ + 8.5, px: HOMEC[0], pz: HOMEC[1], r: 2.2, rf: 2.1, foot: true, see: 70, btn: 'c9_b_sb', act: sbStart });
      if (!F.shop) L.push({ id: 'shop', n: 'c9_p_shop', x: SHOPD[0], z: SHOPD[1], px: K_SHOP.road[0], pz: K_SHOP.road[1], r: 3, rf: 2.7, foot: true, see: 700, btn: 'c9_b_shop', act: shopStart });
      if (!F.erez) L.push({ id: 'erez', n: 'c9_p_erez', x: K_EREZ.road[0], z: K_EREZ.road[1], r: 13, rf: 8, see: 700, btnT: () => t(R && R.mode === 'car' ? 'c9_b_honk' : 'c9_b_call'), act: erezCall });
      if (!F.yoav) L.push({ id: 'gar', n: 'c9_p_gar', x: GARF[0], z: GARF[1], px: K_GAR.road[0], pz: K_GAR.road[1], r: 3, rf: 2.8, foot: true, see: 700, btn: 'c9_b_gar', act: garStart });
      if (!F.hadar) L.push({ id: 'hadar', n: 'c9_p_hadar', x: HADAR.road[0], z: HADAR.road[1], r: 14, see: 900 });
      for (const id of FRI) if (st[id] === 'wait' || st[id] === 'walk') { const r = this.rigs && this.rigs[id]; if (r) L.push({ id: 'w_' + id, n: 'c9_p_wait', name: this.nameOf(id) + ' · ' + t('c9_p_wait'), x: r.group.position.x, z: r.group.position.z, r: 12, see: 500 }); }
      return L; };

    /* ---- "skip the drive": only for a destination far away, only from the car; the same arrival as when it is driven */
    const skipTo = () => { if (!R || R.mode !== 'car' || R.pan || R.busy || !R.goal || R.goal === 'pin') return null; const g = places().find(p => p.id === R.goal && !p.hide); if (!g) return null; const x = g.px !== undefined ? g.px : g.x, z = g.pz !== undefined ? g.pz : g.z; return hyp(x - R.x, z - R.z) > 1500 ? { id: g.id, x, z } : null; };
    const skip = () => { const g = skipTo(); if (!g || over) return; over = true; R.busy = true; this.btns(null); const A = arrive({ x: R.x, z: R.z }, g, 16);
      this.k9At = { x: A.x, z: A.z, h: A.h, k: Math.max(1, Math.round(A.len / 1000)), far: hyp(g.x - HADAR.road[0], g.z - HADAR.road[1]) < 3000, pre: pre(), goal: g.id, hp: hpNow() }; this.k9Riders = riders.slice(); this.sfx('whoosh'); this.cut(() => this.go('n_friday'), 0.5); };
    const EX0 = [], EXS = [{ id: 'skip', label: 'c9_b_skip', keys: ['KeyK'], alt: true, fn: skip }];
    const far = g => { const s = t('c9_t_far', { k: Math.max(1, Math.round(arrive({ x: R.x, z: R.z }, g, 16).len / 1000)) }); this.tipLine(s); this.at(this.k(7), () => { const $ = this.$; if (run === this.run && $ && $.tip.textContent === s) this.tipLine(''); }); };
    const extra = () => { const g = skipTo(); if (g && farG !== g.id) { farG = g.id; far(g); } else if (!g && R && R.mode === 'car' && R.goal !== farG) farG = ''; return g ? EXS : EX0; };

    const LAND = FRI.concat(['ido']);
    const tick = dt => { if (run !== this.run || over || !R) return;
      if (wr) wr.tick(dt);
      if (held) { if (R.mode !== 'foot') putBack(); else { const w = R.w, r = w && w.rig; if (w) { w.idle = 'carry'; w.speed = Math.min(w.speed, 2.5); } carryK += ((w && w.moving > 0.05 ? 1 : 0) - carryK) * Math.min(1, dt * 8); if (r && r.c7) { try { r.setPose('carry', this.rigT + r.c7.t0, carryK); } catch (e) {} } } }
      if (R.mode === 'car') this.park9(dt);
      friends(); this.onLand8(LAND); this.heldTick8();
    };

    O = { at: j ? { x: j.x, z: j.z, h: j.h } : { x: DRV.x, z: DRV.z, h: DRV.h }, on: j ? 'car' : 'foot', foot: { x: DRV.x - 1.9, z: DRV.z + 0.4, yaw: PI - 0.25 }, car: il.car, crew: () => ['gefen'].concat(riders), wait: true, hp: j ? j.hp : il.shp || 1, traffic: low ? 2 : 4, places, goal: j && j.goal ? j.goal : want(), tick, extra, wall };
    R = this.roam8(O); if (!R) return;
    this.fadeIn(0.7); objective(); this.music('il_home', 1.0); this.amb8(0.3, { wind: 0.3, birds: 0.6 });
    if (!j) { if (!F.in) { F.in = 1; save(); this.card9(3, 4.6); this.at(this.k(1.6), () => { if (run === this.run) this.say('gefen', 'c9_3_g0', { bark: true }); }); } this.tip7('c9_h_fri', 11); }
    const toDinner = () => { if (over) return; over = true; for (const k of ERR) if (nDone() < 3) F[k] = 1; save(); this.go('n_dinner'); };
    this.winFn = toDinner; if (this.T.bot) this.at(this.k(5), () => { if (run === this.run) toDinner(); });
    const info0 = this.info; this.info = () => Object.assign(info0 ? info0() : {}, { n: nDone(), riders: riders.join(','), st: FRI.map(id => id[0] + ':' + st[id]).join(' '), yard: yPh + '/' + yi + (held ? 'h' : ''), goal: R.goal });
    this.test = { R, F, O, st, riders, places, skipTo, skip, alight, board, arrive, wall, wr: () => wr, held: () => !!held, yard: () => [yPh, yi],
      // the lab's way about: the walker or the car put somewhere at once
      tp: (x, z, h) => { if (R.mode === 'foot' && R.w) { R.w.x = x; R.w.z = z; if (h !== undefined) R.w.yaw = h; } else { const c = this.car(); if (c) { c.x = x; c.z = z; c.y = gyy(x, z); if (h !== undefined) c.h = h; c.vx = c.vz = c.vf = 0; } } },
      use: () => { if (R.near && R.near.act && !R.pan && !R.busy) { R.near.act(R); return R.near.id; } return null; } };
  });

  /* ============================================================================================ n_dinner: 20:15, the table in the yard
     The four lines and the toast as the script has them; the bikes pass on the street the map has in front of the house (HaMorag street) and the
     envelope comes over the garden wall; picking it up is played as Ido; the picture in it is taken by the game a moment before, from the street. */
  C7_TEXT({ c9_p_env: ['המעטפה', 'The envelope'], c9_h_env: ['E ליד המעטפה', 'E by the envelope'], c9_h_envT: ['לגשת למעטפה ולהרים אותה', 'Walk to the envelope and pick it up'] });
  const SEVEN = ['gefen', 'ido', 'nehorai', 'yoav', 'hadar', 'dolev', 'erez'], stZ = x => HZ + 23.2 + 0.105 * (x - HX), ENVP = [HX + 1.4, HZ + 15.0];

  def9('n_dinner', { at: PL.home.at, preset: 'night' }, function () {
    const run = this.run, il = this.il8(), T3 = this.H.T; this.skipFn = null; this.cine(false); this.rollOff8(); this.dropRigs(); this.clearProps();
    const W = this.useMap('night', 0); if (!W) return; css(); S.css9(); HIL.headOn = true; { const c = this.H.camera; c.near = 0.3; c.updateProjectionMatrix(); }   // faces at an arm's length
    const X = TB[0], Z = TB[1], y0 = gy(X, Z); this.focus.x = X; this.focus.z = Z; this.focus.y = y0; this.ilAt = [X, Z];
    this.friTable9(true); this.friChairs9(); this.friGrill9(true); this.friLights9(true); this.friFood9();
    // Ido's pickup by the wall, the day's car on the drive
    { const f = this.car8('ford').rig; if (f) { this.stand8(f, FORD.x, FORD.z, FORD.h); try { f.setLights(false); } catch (e) {} } const c = this.car8(il.car === 'ford' || il.car === 'niro' || il.car === 'bike' ? 'corolla' : il.car).rig; if (c) { this.stand8(c, DRV.x, DRV.z, DRV.h); try { c.setLights(false); } catch (e) {} } }
    // everybody at the table, a glass in every right hand
    const K0 = { gefen: 0.35, dolev: 0.7, nehorai: 0.3, erez: 0.2, ido: 0.5, hadar: 0.4, yoav: 0.55 }, glass = {};
    for (const id of SEVEN) { this.friSit9(id, 'sitLow', K0[id]); glass[id] = this.hold8(id, this.prop8(['glass', 'coffee'], 0, 0, 0, { parent: null, shadow: false }), { up: -0.045 }); }
    this.bandage();
    const V = (a, b, h, la, lb, lh, f) => this.cam([X + a, y0 + h, Z + b], [X + la, y0 + lh, Z + lb], f), VT = (a, b, h, la, lb, lh, f, d) => this.camTo([X + a, y0 + h, Z + b], [X + la, y0 + lh, Z + lb], f, d);
    const sit = (id, k) => this.pose(id, 'sitLow', k === undefined ? K0[id] : k), talk = id => this.pose(id, 'talk', 1);

    /* ---- the two bikes on the street and the envelope over the wall */
    const bikes = [], mkBike = (n, col) => { let b = null; try { b = HLAKit.vehicle('il_bike', { color: col, seed: n, lights: true }); b._own = true; } catch (e) { console.error(e); return; } W.scene.add(b.group); this.props.push(b); b.group.visible = false; const r = this.seat8(b, 'scorp' + n, 'driver', 'rider'); bikes.push({ b, r, x: 0, on: false, lag: (n - 1) * 0.42 }); };
    mkBike(1, '#16181c'); mkBike(2, '#8a1c1c');
    const env = new T3.Group(); { const m = this.box(0.24, 0.012, 0.16, 0xf1ead8, 0, 0, 0, { parent: env, shadow: false, emissive: 0xf1ead8, glow: 0.25 }); void m; this.box(0.05, 0.014, 0.05, 0xb3202a, 0, 0, 0, { parent: env, shadow: false, emissive: 0xb3202a, glow: 0.5 }); } env.visible = false; W.scene.add(env); this.props.push(env);
    const ring = this.cyl(0.55, 0.02, 0xffc94a, ENVP[0], gy(ENVP[0], ENVP[1]) + 0.03, ENVP[1], { alpha: 0.4, emissive: 0xffc94a, glow: 0.8, seg: 22 }); ring.castShadow = false; ring.visible = false;
    let tB = -1, thrown = -1, landed = false, w = null, ctl = false, noted = false, done = false, note = null, photo = null, picked = false;
    const V0 = 23, XA = HX + 46, XT = ENVP[0] + 2.2;   // the bikes come from the east; the second rider lets go a little before the table
    const ride = dt => { if (tB < 0) return; tB += dt; for (const q of bikes) { const s = tB - q.lag; if (s < 0) continue; q.x = XA - V0 * s; const z = stZ(q.x) - 1.1, y = HIL.ground(q.x, z), g = q.b.group; g.visible = q.x > HX - 120; g.position.set(q.x, y, z); g.rotation.set(0, -PI / 2 - 0.105, 0, 'YXZ');
        if (q === bikes[bikes.length - 1] && thrown < 0 && q.x < XT) { thrown = 0; env.userData.a = [q.x, y + 1.25, z]; env.visible = true; this.sfx('toss', { vol: 0.7 }); } }
      if (thrown >= 0 && !landed) { thrown += dt; const k = clamp(thrown / 0.95, 0, 1), a = env.userData.a, gy2 = gy(ENVP[0], ENVP[1]) + 0.02; env.position.set(lerp(a[0], ENVP[0], k), lerp(a[1], gy2, k) + Math.sin(k * PI) * 2.1, lerp(a[2], ENVP[1], k)); env.rotation.set(k * 9, k * 5, 0); if (k >= 1) { landed = true; env.rotation.set(0, 0.7, 0); this.sfx('cloth', { vol: 0.7 }); } } };
    // the picture in the envelope: the table as somebody on the street saw it a moment ago
    const shoot = () => { try { photo = this.snap9(720, 405, [X + 5.6, y0 + 1.95, HZ + 20.4], [X - 0.2, y0 + 0.85, Z], 27, ['#0b1220', '#1c2740']); } catch (e) { console.error(e); photo = null; } };

    /* ---- the note */
    const showNote = () => { if (noted || run !== this.run) return; noted = true; ctl = false; this.btns(null); this.obj(null); this.tipLine(''); this.label(0, null); ring.visible = false; if (w) w.off = true; this.sfx('zipBag', { vol: 0.6 });
      note = document.createElement('div'); note.className = 'c9-note'; const card = document.createElement('div'), p = document.createElement('p'), sc = document.createElement('canvas'); sc.width = sc.height = 88; S.scorp9(sc.getContext('2d'), 44, 44, 0.8, '#b3202a');
      if (photo) card.appendChild(photo); p.dir = HE() ? 'rtl' : 'ltr'; p.textContent = t('c9_3_note'); p.appendChild(sc); card.appendChild(p); note.appendChild(card); ((this.H && this.H.stage) || this.$.root).appendChild(note); this.onLeave(() => { if (note) { note.remove(); note = null; } });
      this.btns([{ id: 'ok', label: 'c9_b_note', keys: ['KeyE', 'Enter'], fn: after }], true); if (this.T.bot) this.at(0.6, after); };
    const after = () => { if (done || run !== this.run) return; done = true; if (note) { note.remove(); note = null; } this.btns(null); this.cine(true); this.walk = null; this.skipFn = end;
      // Ido stands with the picture, the table turns to him; Erez gets up
      const ip = [ENVP[0] - 0.5, ENVP[1] - 0.2]; this.place('ido', ip[0], gy(ip[0], ip[1]), ip[1], ang(X - ip[0], Z - ip[1]), 'idle'); for (const id of SEVEN) if (id !== 'ido') sit(id, 0.05);
      V(-0.2, 3.4, 1.5, -1.9, -0.2, 1.0, 40); VT(-0.4, 3.0, 1.45, -1.9, -0.2, 1.02, 37, 5);
      this.lines([0.5, ['gefen', 'c9_3_g2'], 0.3, () => { const r = this.rigs && this.rigs.erez; if (r) { r.base = undefined; r.seatY = undefined; r.surfY = undefined; r.surfZ = undefined; if (glass.erez) { glass.erez.off(); glass.erez = null; } const ex = X + 1.1, ez = Z - 1.75; this.place('erez', ex, gy(ex, ez), ez, ang(X - 2.3 - ex, Z - ez), 'idle'); } this.sfx('chairScrape', { vol: 0.7 }); V(2.9, 1.9, 1.5, 1.1, -1.75, 1.4, 36); VT(2.6, 1.7, 1.5, 1.1, -1.75, 1.42, 34, 3); }, 0.25, ['erez', 'c9_3_e2'], 0.7], end); };
    const end = () => { if (run !== this.run || this._d9) return; this._d9 = 1; this.onLeave(() => { this._d9 = 0; }); this.skipFn = null; this.cutLines(); this.cut(() => this.go('n_bikes'), 0.5); };

    /* ---- the playable beat: Ido gets up and fetches it */
    const control = () => { if (ctl || noted || run !== this.run) return; ctl = true; this.skipFn = null; this.cutLines(); this.cine(false); if (!photo) shoot(); tB = Math.max(tB, 99); for (const q of bikes) q.b.group.visible = false; if (!landed) { landed = true; thrown = 9; env.visible = true; env.position.set(ENVP[0], gy(ENVP[0], ENVP[1]) + 0.02, ENVP[1]); env.rotation.set(0, 0.7, 0); }
      const r = this.rig('ido'); r.base = undefined; r.seatY = undefined; r.surfY = undefined; r.surfZ = undefined; if (glass.ido) { glass.ido.off(); glass.ido = null; }
      const sx = X + 1.4, sz = Z + 2.1; this.place('ido', sx, gy(sx, sz), sz, ang(ENVP[0] - sx, ENVP[1] - sz), 'idle'); w = this.walk8({ x: sx, z: sz, yaw: ang(ENVP[0] - sx, ENVP[1] - sz), rig: r }); w.pitch = -0.1; w.dist = 3.3;
      w.wall = (x, z) => Math.abs(x - X + 0.48) < 2.55 && Math.abs(z - Z) < 1.5 || hyp(x - GRILL[0], z - GRILL[1]) < 0.5;
      for (const id of SEVEN) if (id !== 'ido') sit(id, 0.05); ring.visible = true; this.obj('c9_o3d', [{ t: 'c9_o3e', cur: true }]); this.tip7('c9_h_env', 8); this.music('st_tense', 0.8);
      if (this.T.bot) this.at(0.8, pick); };
    const pick = () => { if (picked || !ctl || run !== this.run) return; picked = true; env.visible = false; this.sfx('lootGrab', { vol: 0.6 }); if (w && w.rig && w.rig.c7) w.rig.c7.pose = 'idle'; showNote(); };

    this.sceneTick = dt => { this.rigsTick(dt); this.movesTick(dt); ride(dt); this.heldTick8();
      if (ctl && w && !noted) { this.foot8(w); const d = hyp(w.x - ENVP[0], w.z - ENVP[1]), near = d < 1.7; this.label(0, near ? null : this.toScreen(ENVP[0], gy(ENVP[0], ENVP[1]) + 0.9, ENVP[1]), t('c9_p_env'), '#ffd23f');
        const k = near ? 'p' : 'n'; if (k !== this._ek) { this._ek = k; this.btns(near ? [{ id: 'pick', label: 'c9_b_pick', keys: ['KeyE', 'Enter'], fn: pick }] : null, true); } } };
    this.onLeave(() => { this._ek = null; HIL.headOn = undefined; for (const id of SEVEN) { const r = this.rigs && this.rigs[id]; if (r) { r.base = undefined; r.seatY = undefined; r.surfY = undefined; r.surfZ = undefined; } } });

    /* ---- the scene */
    this.cine(true); this.fadeIn(0.9); this.music('il_home', 0.9); this.amb8(0.22, { wind: 0.2 }); this.cap9(t('c9_cap_din'), this.ltr('20:15'), 4.6); this.obj(null); this.skipFn = control; this.winFn = end;
    V(3.7, 4.35, 2.35, -0.2, 0, 0.8, 47); VT(3.0, 3.6, 2.0, -0.2, 0, 0.85, 44, 7);
    const raise = () => { const t0 = this.clockT; for (const id of SEVEN) this.pose(id, 'shot', () => 0.04 + 0.25 * clamp((this.clockT - t0) / 0.5, 0, 1)); this.at(0.75, () => { if (run === this.run) this.sfx('glassClink', { vol: 0.8 }); }); this.at(0.95, () => { if (run === this.run) this.sfx('glassClink', { vol: 0.55 }); }); };
    this.lines([1.6,
      () => { V(-0.55, 1.8, 1.24, -1.1, -0.9, 1.02, 33); talk('dolev'); }, ['dolev', 'c9_3_d1'],
      () => { V(0.55, 1.8, 1.24, 0, -0.9, 1.02, 33); sit('dolev'); talk('nehorai'); }, ['nehorai', 'c9_3_n1'],
      () => { V(0.5, 1.8, 1.24, 1.1, -0.9, 1.04, 33); sit('nehorai'); talk('erez'); this.pose('hadar', 'laugh', 1); }, ['erez', 'c9_3_e1'], 0.3,
      () => { V(0.9, 0.05, 1.42, -2.3, 0, 1.06, 30); VT(0.6, 0.05, 1.4, -2.3, 0, 1.08, 28, 5); sit('erez'); sit('hadar'); this.pose('gefen', 'shot', 0.3); this.sfx('laughCrew', { vol: 0.35 }); }, ['gefen', 'c9_3_g1'],
      () => { V(4.3, 0.2, 1.95, -0.6, 0, 0.98, 46); VT(3.9, 0.15, 1.85, -0.6, 0, 1.0, 44, 3); raise(); }, 2.0,
      // the bikes
      () => { for (const id of SEVEN) sit(id, id === 'ido' ? 0 : K0[id]); this.music('st_tense', 1.4); this.sfx('nitro', { vol: 0.35 }); V(0.55, -1.75, 1.24, 1.1, 0.9, 1.05, 31); VT(0.6, -1.6, 1.22, 1.1, 0.9, 1.07, 27, 2.2); shoot(); }, 1.5,
      () => { this.sfx('nitro', { vol: 0.8 }); this.sfx('whoosh', { vol: 0.9 }); tB = 0; V(3.0, -2.5, 2.05, 13.5, 9.5, 0.7, 48); this.camTo([X + 2.6, y0 + 2.05, Z - 2.7], [X + 1.0, y0 + 0.6, Z + 9.0], 50, 2.5); }, 1.5,
      () => { this.sfx('whoosh', { vol: 0.7 }); }, 2.5], control);
    this.test = { control, pick, after, end, bikes, env: () => ({ v: env.visible, landed, thrown, p: env.position.toArray().map(v => Math.round(v * 10) / 10) }), w: () => w, photo: () => photo, note: () => !!note };
    this.info = () => ({ dinner: 1, ctl, landed, noted, done, tB: Math.round(tB * 10) / 10 });
  });

})();
