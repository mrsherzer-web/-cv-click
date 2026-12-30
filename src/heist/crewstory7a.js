/* Stage 7 "STREET RULES": the warehouse (S7.homeSet, used all through the chapter), the opening, mission 1 "DON'T TOUCH OUR HOME" and RICO VEGA's first scene
   (src/heist/crewstory7a.js), mixed into HCrewStory7. */
(function () {
  'use strict';
  const S7 = window.HCrewStory7; if (!S7 || !window.C7_TEXT) return;
  const { clamp, lerp, wrap, ang } = S7, PI = Math.PI, hyp = Math.hypot;
  const EN = (en, he) => ['\u2066' + en + '\u2069\n(' + he + ')', en];   // a line the script gives in English: kept as it is, with a translation under the Hebrew interface
  S7.EN = EN;
  const CPD = { x: 1581, z: 1640 }, BASE = { x: 1587, z: 1636 }; S7.CPD = CPD; S7.BASE = BASE;

  C7_TEXT({
    c7_b_to: ['לעבור אל {n}', 'Switch to {n}'], c7_t_ctl: ['השליטה אצל {n}', '{n} is in control'],
    c7_h_gun: ['עכבר או חצים מכוונים · רווח או לחיצה יורים · Q מחליף · הרכב ממשיך לבד', 'Mouse or arrows aim · Space or click fires · Q switches · the car drives itself'], c7_h_gunT: ['גררו כדי לכוון · כפתור האש יורה · הרכב ממשיך לבד', 'Drag to aim · the fire button shoots · the car drives itself'],
    c7_b_jump: ['קפיצה', 'Jump'], c7_b_slide: ['החלקה', 'Slide'], c7_gap: ['מרחק מהנהג', 'DISTANCE'], c7_h_run: ['A/D צדדים · W ספרינט · רווח קפיצה · C החלקה מתחת למוטות', 'A/D sideways · W sprint · Space jumps · C slides under bars'], c7_h_runT: ['מקל שמאל צדדים, למעלה ספרינט · הכפתורים קופצים ומחליקים', 'Left stick steers, up sprints · the buttons jump and slide'],
    // ---- 10:32
    c7_o_t: ['החיים באמריקה', 'LIFE IN AMERICA'], c7_o_s: ['שלושה ימים אחרי · 10:32', 'Three days later · 10:32'], c7_o_v: ['לוס אנג׳לס', 'LOS ANGELES'],
    c7_0_d1: ['גפן! קום יא מת!', 'Gefen! Get up, you corpse!'], c7_0_g1: ['עוד חמש דקות…', 'Five more minutes…'], c7_0_i1: ['אחי, מאז כיתה ג׳ הוא אומר עוד חמש דקות.', 'Bro, he has been saying five more minutes since third grade.'],
    c7_0_e1: ['אתם זוכרים שפעם חיכינו לו שעה מתחת לבית ובסוף הוא אמר שהוא לא בא?', 'Remember when we waited an hour under his building and then he said he was not coming?'], c7_0_y1: ['איזו פעם? היו לפחות עשרים כאלה.', 'Which time? There were at least twenty.'],
    c7_0_g2: ['איזה כיף שטסנו לצד השני של העולם בשביל שתמשיכו לזיין לי את המוח.', 'So good that we flew to the other side of the world just so you can keep screwing with my head.'],
    c7_0_s1: ['אתם באמת גרים פה עכשיו?', 'You really live here now?'], c7_0_n1: ['כן, ויש גם בריכה כשיש גשם.', 'Yes, and there is a pool too, when it rains.'],
    c7_0_g3: ['מה זה?', 'What is this?'], c7_0_s2: ['המחיר שלכם.', 'Your price.'], c7_0_e2: ['מה זאת אומרת המחיר שלנו?', 'What do you mean, our price?'],
    c7_0_s3: ['הכתר השחור שם פרס על הראש שלכם. כל כנופיה בעיר יודעת איך אתם נראים.', 'The Black Crown put a bounty on your heads. Every gang in the city knows what you look like.'],
    c7_0_d2: ['רגע, למה על גפן יש חמישה מיליון ועליי רק חצי מיליון?', 'Wait, why is Gefen worth five million and I am only half a million?'], c7_0_h1: ['כי אפילו הם מכירים אותך.', 'Because even they know you.'],
    c7_0_y2: ['לאאאאאא! רק עכשיו סיימתי לתקן אותו!', 'Nooooo! I only just finished fixing it!'], c7_0_g4: ['ארז, עידו, בואו איתי.', 'Erez, Ido, come with me.'],
    c7_0_env: ['מעטפה מסאני', 'Sunny\'s envelope'], c7_0_wanted: ['פרס · הכתר השחור', 'BOUNTY · THE BLACK CROWN'],
    // ---- mission 1
    c7_o1: ['אל תיגעו לנו בבית', 'Don\'t touch our home'], c7_o1a: ['גפן: רוץ לרכבים ובחר אחד', 'Gefen: run to the cars and pick one'], c7_o1b: ['רדוף אחרי המכוניות השחורות. Q מעביר לארז ולעידו, שיורים מהחלון', 'Chase the black cars. Q hands over to Erez and Ido, who shoot from the window'], c7_o1bT: ['רדוף אחרי המכוניות השחורות. הכפתור הצהוב מעביר לארז ולעידו, שיורים מהחלון', 'Chase the black cars. The yellow button hands over to Erez and Ido, who shoot from the window'],
    c7_o1c: ['הראשון ירד. אל תאבד את השני', 'One down. Do not lose the other'], c7_o1d: ['עידו: רוץ אחרי הנהג דרך השוק', 'Ido: run after the driver through the market'], c7_o1e: ['שלושה חיכו לו בסמטה. תסיים את זה', 'Three were waiting in the alley. Finish it'],
    c7_car1: ['השחור של ארז · מהיר', 'Erez\'s black car · fast'], c7_car2: ['רכב השטח · חזק', 'The SUV · tough'], c7_car3: ['הסדאן · מאוזן', 'The sedan · balanced'], c7_b_take: ['לקחת', 'Take it'], c7_m_black: ['הם', 'THEM'], c7_m_market: ['השוק', 'THE MARKET'],
    c7_1_e1: ['משמאל! הם פונים!', 'Left! They are turning!'], c7_1_i1: ['תחזיק ישר, אני לוקח לו את הגלגלים.', 'Keep it straight, I am taking his wheels.'], c7_1_g1: ['אני מחזיק ישר! הם אלה שלא נוסעים ישר!', 'I am keeping it straight! They are the ones who are not!'],
    c7_1_e2: ['יש עוד מאחורינו.', 'There are more behind us.'], c7_1_g2: ['ברור שיש. למה שיהיה לנו קל.', 'Of course there are. Why would it be easy.'], c7_1_k1: ['אחד ירד!', 'One down!'], c7_1_p: ['כל היחידות, מרדף רכבים בדרום העיר.', 'All units, a car chase in the south of town.'], c7_1_pg: ['ועכשיו גם משטרה. בוקר טוב לוס אנג׳לס.', 'And now the police too. Good morning, Los Angeles.'],
    c7_1_m1: ['הוא נכנס עם האוטו לתוך השוק!', 'He drove right into the market!'], c7_1_i2: ['הוא יוצא. עצור, עצור, הוא שלי!', 'He is getting out. Stop, stop, he is mine!'],
    c7_1_c1: ['היי! המטבח סגור!', 'Hey! The kitchen is closed!'], c7_1_i3: ['סליחה! מריח מעולה!', 'Sorry! Smells great!'], c7_1_sh: ['הדוכן שלי!', 'My stall!'],
    c7_1_i4: ['נו באמת, אין לי כוח לזה עכשיו.', 'Oh come on, I do not have the energy for this now.'], c7_1_i5: ['לקח לכם זמן.', 'Took you long enough.'], c7_1_g3: ['חיפשנו חניה.', 'We were looking for parking.'], c7_1_g4: ['תן לי את הטלפון שלו.', 'Give me his phone.'],
    c7_1_msg: ['Burn their cars today. Tomorrow we take the warehouse.', 'Burn their cars today. Tomorrow we take the warehouse.'], c7_1_msgH: ['היום שורפים להם את המכוניות. מחר לוקחים את המחסן.', 'A message from Rico'], c7_1_e3: ['נראה לי שכדאי שנכיר את הריקו הזה.', 'I think we should get to know this Rico.'],
    // ---- Rico
    c7_r_t: ['ריקו וגה', 'RICO VEGA'], c7_r_s: ['מנהיג לוס דיאבלוס', 'BOSS OF LOS DIABLOS'],
    c7_r_1: EN('They got away, boss.', 'הם ברחו, בוס.'), c7_r_2: EN('Seven friends from Israel. That\'s what you\'re telling me?', 'שבעה חברים מישראל. זה מה שאתה אומר לי?'), c7_r_3: EN('They want to play gangster? Fine. Let\'s make them pay rent.', 'הם רוצים לשחק גנגסטרים? סבבה. שישלמו שכר דירה.'),
    c7_t_m1: ['משימה 1 הושלמה', 'Mission 1 complete']
  });

  /* ============================================================================================ the warehouse: home. 22 x 16 m, the big gate in the front wall (z = 8), the inner gate in the back wall
     o: { couch 'old' | 'none' | 'new', table (the meeting table), night, car (the car on the lift), open (the inner gate 0..1), gate (the big gate as its own object, out.gate) } -> the spots */
  Object.assign(S7, {
    homeSet(o) {
      o = o || {}; const nt = !!o.night, T = this.H.T;
      this.useRoom({ bg: nt ? 0x05060a : 0x141518, amb: nt ? 0.34 : 0.62, sun: nt ? 0.12 : 0.5, sunC: nt ? 0x9fb4e0 : 0xffe6c4, sky: nt ? 0x6c7690 : 0xc8d0dc, gnd: 0x1a1712, grade: 0.18, fog: [nt ? 0x05060a : 0x17181b, 20, 60], exposure: 1.05 });
      const G = this.geo(), M = this.geo({ metal: 0.55, rough: 0.45 });
      G.box(22, 0.1, 16, 0x4a4a4c, 0, -0.1, 0); for (let i = 0; i < 5; i++) G.box(0.05, 0.012, 16, 0x37373a, -8.8 + i * 4.4, 0, 0);
      G.box(0.3, 6, 16, 0x5a4238, -11, 0, 0).box(0.3, 6, 16, 0x5a4238, 11, 0, 0).box(7, 6, 0.3, 0x5a4238, -7.5, 0, -8).box(7, 6, 0.3, 0x5a4238, 7.5, 0, -8).box(8, 1.8, 0.3, 0x5a4238, 0, 4.2, -8);
      G.box(13, 6, 0.3, 0x55403a, -4.5, 0, 8).box(2, 6, 0.3, 0x55403a, 10, 0, 8).box(7, 1.6, 0.3, 0x55403a, 5.5, 4.4, 8); if (!o.gate) { M.box(7, 4.4, 0.12, 0x3f4854, 5.5, 0, 8); for (let i = 0; i < 11; i++) M.box(7, 0.05, 0.05, 0x2c333c, 5.5, 0.3 + i * 0.39, 7.92); }
      G.box(22, 0.2, 16, 0x26272a, 0, 6, 0); for (let i = -1; i < 2; i++) M.box(0.25, 0.4, 16, 0x3a2f28, i * 6.5, 5.6, 0); for (let i = -1; i < 2; i++) M.box(22, 0.3, 0.2, 0x3a2f28, 0, 5.5, i * 5);
      // high windows
      const wn = this.geo({ basic: true }); for (let i = 0; i < 5; i++) { wn.box(0.04, 1.1, 1.9, nt ? 0x141c30 : 0xbfd3ea, -10.82, 4.2, -6 + i * 3); wn.box(0.04, 1.1, 1.9, nt ? 0x141c30 : 0xbfd3ea, 10.82, 4.2, -6 + i * 3); } wn.done();
      // the kitchen corner (Erez), the bench and tools (Yoav), the money table (Hadar), the bag (Ido), the shesh-besh crate
      G.box(3.6, 0.9, 0.7, 0x2f3a3c, -6.2, 0, -7.4); M.box(3.7, 0.05, 0.76, 0xa8a59c, -6.2, 0.9, -7.4).box(0.34, 0.42, 0.34, 0x9c2020, -6.9, 0.95, -7.45).box(0.9, 1.9, 0.7, 0xb8bcc0, -8.8, 0, -7.45); G.box(0.9, 0.6, 0.35, 0x4a3422, -5.4, 1.9, -7.7);
      G.box(3.4, 0.85, 0.8, 0x4a3422, 8.6, 0, -7.3); M.box(3.4, 0.05, 0.86, 0x7a7c80, 8.6, 0.85, -7.3).box(1.1, 1.1, 0.5, 0x9c2020, 10.3, 0, -5.4); G.cyl(0.29, 0.88, 0x2f5fa0, 6.4, 0, -7.4).cyl(0.36, 0.7, 0x111113, 10.2, 0, -3.8);
      if (!o.table) { G.box(1.7, 0.06, 0.95, 0x5a4028, -6.8, 0.74, 3.2); for (const s of [-1, 1]) G.box(0.07, 0.74, 0.8, 0x3a2a1a, -6.8 + s * 0.75, 0, 3.2); for (let i = 0; i < 12; i++) G.box(0.17, 0.05 + (i % 3) * 0.03, 0.09, 0x4a7a4a, -7.4 + (i % 6) * 0.24, 0.8, 3.0 + (i > 5 ? 0.25 : 0)); M.box(0.28, 0.2, 0.3, 0x2a2c32, -6.1, 0.8, 3.3);
        G.box(0.9, 0.55, 0.9, 0x6a4a2a, 4.4, 0, 3.6).box(0.62, 0.05, 0.5, 0x3a1f10, 4.4, 0.55, 3.6).box(0.56, 0.01, 0.2, 0xc89a5a, 4.4, 0.6, 3.48).box(0.56, 0.01, 0.2, 0xc89a5a, 4.4, 0.6, 3.72); for (const s of [-1, 1]) G.cyl(0.2, 0.46, 0x4a4a4c, 4.4 + s * 0.85, 0, 3.6); }
      M.box(0.05, 1.1, 0.05, 0x55565a, -8.4, 4.4, -3); G.cyl(0.2, 1.15, 0x8c1c1c, -8.4, 1.05, -3, 14);
      // the couch in the middle
      if (!o.couch || o.couch === 'old') { G.box(2.1, 0.42, 0.85, 0x5a4a38, 0, 0, -1.2).box(2.1, 0.55, 0.24, 0x51422f, 0, 0.36, -1.58).box(0.24, 0.62, 0.85, 0x51422f, -1.05, 0, -1.2).box(0.24, 0.62, 0.85, 0x51422f, 1.05, 0, -1.2).box(0.9, 0.05, 0.6, 0x7a6a4a, -0.4, 0.42, -1.15); G.box(1.1, 0.36, 0.6, 0x6a4a2a, 0, 0, 0.3); }
      if (o.table) { G.box(3.6, 0.08, 1.5, 0x4a3422, 0, 0.74, 1.4).box(0.12, 0.74, 1.2, 0x33241a, -1.5, 0, 1.4).box(0.12, 0.74, 1.2, 0x33241a, 1.5, 0, 1.4); G.box(1.3, 0.012, 0.9, 0xc8bfa0, 0, 0.82, 1.4); for (const p of this.SEATS7) G.box(0.42, 0.45, 0.42, 0x3b3c40, p[0], 0, p[1]); }
      // the niche behind the inner gate (the ending)
      G.box(8.4, 4.4, 0.3, 0x3a2a28, 0, 0, -13).box(0.3, 4.4, 5, 0x3a2a28, -4.1, 0, -10.6).box(0.3, 4.4, 5, 0x3a2a28, 4.1, 0, -10.6).box(8.4, 0.2, 5.2, 0x26201e, 0, 4.4, -10.6).box(8.2, 0.02, 5, 0x3b2a22, 0, 0, -10.5);
      G.done(); M.done();
      const out = { couch: [0, -1.15], bag: [-8.4, -3], lift: [7, -2.6], kitchen: [-6.2, -6.6], money: [-6.8, 4.1], board: [4.4, 3.6], gate: [5.5, 7.4] };
      out.inner = this.box(8, 4.2, 0.14, 0x39424e, 0, 0, -7.95, { metal: 0.5, rough: 0.5 }); if (o.open) out.inner.position.y += 4.1 * o.open; if (o.gate) out.gate = this.box(7, 4.4, 0.12, 0x3f4854, 5.5, 0, 8, { metal: 0.55, rough: 0.45 });
      if (o.car !== false) { out.car = this.carProp('sedan', '#5a1f1a', 7, -2.6, PI, { seed: 5 }); this.box(2.6, 0.12, 4.6, 0x2a2b2f, 7, 0, -2.6, { metal: 0.5 }); if (out.car) out.car.group.position.y = 0.14; }
      this.lamp(nt ? 0xffc98a : 0xffe0b8, nt ? 1.5 : 0.8, 15, 0, 4.6, 0); if (this.H.q !== 'low') { this.lamp(0xffd9a0, nt ? 1.0 : 0.5, 12, -6.5, 4.4, -3); this.lamp(0xcfe0ff, nt ? 0.8 : 0.5, 12, 7, 4.4, -3); }
      return out;
    },
    SEATS7: [[0, 0.1], [-1.25, 0.15], [1.25, 0.15], [-1.25, 2.65], [0, 2.7], [1.25, 2.65], [2.35, 1.4]],
    // a patch on Nehorai's shoulder (chapter 6's wound)
    bandage() { const r = this.rig('nehorai'); if (!r || r.band7 || !r.bones) return; try { const T = this.H.T, m = new T.Mesh(new T.CylinderGeometry(0.068, 0.064, 0.13, 10), new T.MeshStandardMaterial({ color: 0xd8d4c8, roughness: 0.95 })); const b = r.bones[8] || r.bones[5]; let best = null; for (const q of r.bones) if (/uarml|armupl|uArmL/i.test(q.name || '')) best = q; m.position.set(0, -0.1, 0); (best || b).add(m); r.band7 = m; } catch (e) {} },
    // a list of shots: [[seconds, fn], ...] then done()
    shots(L, done) { const run = this.run; let i = 0; const nx = () => { if (run !== this.run) return; const s = L[i++]; if (!s) { if (done) done(); return; } try { s[1](); } catch (e) { console.error(e); } this.at(this.k(s[0]), nx); }; nx(); },
    laughs(ids) { for (const id of ids || ['dolev', 'ido', 'erez', 'yoav', 'nehorai', 'hadar']) this.pose(id, 'laugh', 1); this.sfx('laughCrew', { vol: 0.5 }); const run = this.run; this.at(this.k(1.6), () => { if (run === this.run) for (const id of ids || ['dolev', 'ido', 'erez', 'yoav', 'nehorai', 'hadar']) { const r = this.rig(id); if (r && r.c7 && r.c7.pose === 'laugh') r.c7.pose = r.c7.was || 'idle'; } }); },
    place(id, x, y, z, h, pose, k) { const r = this.put(id, x, y, z, h, pose, k); if (r && r.c7) r.c7.was = pose; return r; }
  });

  /* ============================================================================================ the opening */
  const PRICE = { gefen: '5,000,000', erez: '2,000,000', ido: '2,000,000', yoav: '1,500,000', hadar: '1,500,000', nehorai: '1,000,000', dolev: '500,000' };
  S7.def('open', function () {
    const run = this.run, W = this.useMap('morning', 0); if (!W) { this.go('chase'); return; }
    this.cine(true); this.music('st_drive', 1); this.amb(0.35, { la: 1 }); this.fadeIn(1.2);
    this.title('c7_o_t', 4.2, 'c7_o_s'); const rs = [];
    const end = () => { if (run === this.run) this.go('chase'); }; this.skipFn = () => { this.cutLines(); end(); }; this.winFn = null;
    let mv = null; this.sceneTick = dt => { this.rigsTick(dt); if (mv) mv(dt); this.movesTick(dt); };
    const film = (n, a, b, sec) => { let t0 = 0; const pa = HLA.film(n, 0); if (!pa) return false; this.camFn = (dt, c) => { t0 += dt; const f = HLA.film(n, lerp(a, b, clamp(t0 / this.k(sec), 0, 1))); const p = f.pos || f.p || f[0], l = f.look || f.l || f[1]; if (p && l) this.putCam(c, [p[0] === undefined ? p.x : p[0], p[1] === undefined ? p.y : p[1], p[2] === undefined ? p.z : p[2]], [l[0] === undefined ? l.x : l[0], l[1] === undefined ? l.y : l[1], l[2] === undefined ? l.z : l[2]], 48); }; return true; };
    // sports cars on the freeway
    const s1 = () => { const F = HLA.fwyNear(-700, 700).f, n = F.n, L = []; for (let i = 0; i < 4; i++) { const r = this.veh('sport', this.COLORS[i], 0, 0, 0, { seed: i + 1 }); if (r) { r.group.rotation.order = 'YXZ'; L.push({ r, i: 560 + i * 3.4, lat: i % 2 ? 4.5 : 9 }); } } let q = 0; mv = dt => { q += dt; for (const c of L) { c.i += dt * 6.4; const k = Math.min(n - 2, Math.floor(c.i)), u = c.i - k, x = lerp(F.sp.x[k], F.sp.x[k + 1], u), z = lerp(F.sp.z[k], F.sp.z[k + 1], u), h = F.sp.h[k]; c.r.group.position.set(x - Math.cos(h) * c.lat, lerp(F.y[k], F.y[k + 1], u), z + Math.sin(h) * c.lat); c.r.group.rotation.y = h; this.spin(c.r, 32, dt); } }; const A = L[1]; this.camFn = (dt, c) => { const g = A.r.group.position, h = A.r.group.rotation.y; this.putCam(c, [g.x + Math.sin(h) * 11 - Math.cos(h) * 7, g.y + 2.3 + q * 0.7, g.z + Math.cos(h) * 11 + Math.sin(h) * 7], [g.x, g.y + 0.6, g.z], 46); }; };
    // basketball on the street
    const s2 = () => { mv = null; const x = 1181 + 9.5, z = 1290, g = W.ground(x, z) + 0.02; this.hoop(x, g, z - 5.5, 0); const ball = this.ball(); const P = ['civ1', 'civ2', 'civ3', 'civ4'].map((id, i) => this.put(id, x + [-1.5, 1.6, -0.4, 2.6][i], g, z + [-1.5, -0.2, 1.6, 2.4][i], [PI, PI * 0.9, PI, PI * 0.8][i], i === 2 ? 'hoop' : 'box', 0)); let q = 0; const sh = P[2]; mv = dt => { q += dt; const k = clamp(q / 1.1, 0, 1); if (sh) sh.c7.k = k; const b = ball.position, r = clamp((q - 0.68) / 0.9, 0, 1); if (q < 0.68) b.set(x - 0.4, g + lerp(1.1, 2.15, clamp((q - 0.25) / 0.4, 0, 1)), z + 1.3); else { b.x = lerp(x - 0.4, x, r); b.z = lerp(z + 1.3, z - 5.1, r); b.y = g + lerp(2.2, 3.05, r) + Math.sin(r * PI) * 1.4 - (q > 1.6 ? Math.min(2.8, (q - 1.6) * 5) : 0); } }; this.cam([x - 4.6, g + 1.5, z + 5.2], [x, g + 2.1, z - 2.5], 46); this.camTo([x - 3.6, g + 1.8, z + 4.4], [x, g + 2.3, z - 4], 44, 3.4); };
    // surfers off Venice
    const s3 = () => { const y = -1.9, B = []; for (let i = 0; i < 3; i++) { const bd = this.box(0.55, 0.07, 2.1, [0xe8e2d0, 0xd84a2a, 0x2a8ab0][i], 0, 0, 0, {}); const r = this.put('civ' + (5 + i), 0, 0, 0, 0, 'gunner', 1); B.push({ bd, r, x: -3150 - i * 9, z: 520 + i * 13, p: i * 1.7 }); } let q = 0; mv = dt => { q += dt; for (const b of B) { const x = b.x + q * 4.2, z = b.z + Math.sin(q + b.p) * 1.2, sea = W.sea !== undefined && typeof W.sea === 'number' ? W.sea : W.ground(x, z), yy = Math.max(sea, y) + 0.25 + Math.sin(q * 2 + b.p) * 0.14; b.bd.position.set(x, yy, z); b.bd.rotation.set(0.08 * Math.sin(q * 2), PI / 2 + 0.3 * Math.cos(q + b.p), 0.16 * Math.cos(q + b.p)); if (b.r) { b.r.group.position.set(x, yy + 0.04, z); b.r.group.rotation.set(0, PI / 2 + 0.9, 0.12 * Math.cos(q + b.p)); } } }; this.cam([-3118, 1.2, 498], [-3150, -0.6, 530], 40); this.camTo([-3108, 1.6, 505], [-3138, -0.4, 534], 38, 3.4); };
    // the bikers along the beach
    const s4 = () => { const L = []; for (let i = 0; i < 5; i++) { const r = this.veh('bike', ['#111', '#7a1414', '#1c1c20', '#2a2a2e', '#3a1a10'][i], 0, 0, 0, { seed: i }); const c = this.put('diablo' + (10 + i), 0, 0, 0, 0, 'rider', 1); if (r) L.push({ r, c, z: 250 + i * -6.5, x: -2919 - 2.4 + (i % 2 ? 2.2 : 0) }); } mv = dt => { for (const b of L) { b.z += 17 * dt; const g = W.ground(b.x, b.z); b.r.group.position.set(b.x, g, b.z); b.r.group.rotation.y = 0; this.spin(b.r, 17, dt); const st = b.r.seats && b.r.seats.driver ? b.r.seats.driver : [0, 0.5, -0.2]; if (b.c) { b.c.group.position.set(b.x + st[0], g + st[1] - 0.86 + 0.5, b.z + st[2]); b.c.group.rotation.y = 0; } } }; this.loop('bikes', {}); this.sfx('engineStart', { vol: 0.5 }); this.cam([-2912, 1.5, 292], [-2921, 1.0, 262], 44); this.camTo([-2911, 2.2, 306], [-2921, 1.0, 300], 44, 3.4); };
    const clear = () => { mv = null; this.clearProps(); };
    const A = [[4.4, () => { if (!film('downtown', 1, 9, 4.6)) this.cam([140, 260, 300], [140, 90, -120], 48); }], [3.4, s1], [3.4, () => { clear(); s2(); }], [3.4, () => { clear(); s3(); }], [3.4, () => { clear(); s4(); }]];
    this.shots(A, () => { clear(); room(); });
    // ---- the warehouse
    const room = () => {
      const s = this.homeSet({ car: true }), fade = () => this.fadeIn(0.5); fade(); this.bandage(); this.cine(true); this.music('st_drive', 0.35);
      const gf = this.place('gefen', 0, 0.44, -1.1, PI / 2, 'sleep', 1); this.place('yoav', 7, 0, 0.3, PI, 'tinker'); this.place('hadar', -6.8, 0, 4.1, PI, 'tinker'); this.place('ido', -7.55, 0, -2.5, -PI / 2 - 0.5, 'box'); this.place('erez', -6.5, 0, -6.7, PI, 'tinker'); this.place('nehorai', 3.55, 0, 3.6, PI / 2, 'stool'); this.place('dolev', 5.25, 0, 3.6, -PI / 2, 'dice', 0);
      let q = 0, bagT = 0, look = null; const ido = this.rig('ido'); this.sceneTick = dt => { q += dt; this.rigsTick(dt); this.movesTick(dt); if (ido && ido.c7 && ido.c7.hit) { bagT += dt; const p = bagT % 1.5; ido.c7.pose = p < 0.36 ? 'jab' : p < 0.8 ? 'cross' : 'box'; ido.c7.k = p < 0.36 ? p / 0.36 : (p - 0.38) / 0.42; if (Math.abs(p - 0.16) < dt / 2 || Math.abs(p - 0.56) < dt / 2) this.sfx('hitBody', { vol: 0.25 }); } if (look) look(dt); };
      ido.c7.hit = true;
      this.cam([-9.6, 2.3, 6.6], [-2, 1.0, -1], 58); this.camTo([5.5, 2.6, 6.4], [-1, 0.9, -1.5], 56, 9);
      const all = ['dolev', 'ido', 'erez', 'yoav', 'nehorai', 'hadar'];
      const env = () => {
        const im = {}; for (const id of Object.keys(PRICE)) im[id] = this.portrait([id], { w: 150, h: 170, dist: 1.0 });
        const pg = this.page; this.phone(null); const tx = this.tex(880, 560, (c, w, h) => { pg.paper(c, w, h); pg.crown(c, w / 2, 52, 0.62); pg.say(c, t('c7_0_wanted'), w / 2, 100, { al: 'c', size: 26, w: 800 }); Object.keys(PRICE).forEach((id, i) => { const x = 130 + (i % 4) * 206 + (i > 3 ? 103 : 0), y = i > 3 ? 420 : 215; c.fillStyle = '#f4f1e8'; c.fillRect(x - 72, y - 88, 144, 176); c.drawImage(im[id], x - 64, y - 80, 128, 134); c.fillStyle = '#b3121c'; c.font = '800 21px system-ui'; c.textAlign = 'center'; c.direction = 'ltr'; c.fillText('$' + PRICE[id], x, y + 72); }); });
        this.pic(1.02, 0.65, tx, 0, 0.62, 0.35, { rx: -PI / 2 + 0.32, lit: true }); this.cam([0, 2.0, 1.35], [0, 0.6, 0.35], 40); this.camTo([0, 1.75, 1.15], [0, 0.62, 0.33], 36, 5); return tx; };
      const boom = () => { this.sfx('explBig'); this.sfx('glassBig', { vol: 0.5 }); for (const id of all.concat(['gefen', 'sunny'])) this.pose(id, 'startled', 1); let k = 1; look = dt => { k = Math.max(0, k - dt * 1.6); const s2 = this.camS; if (s2 && !s2.a) { s2.p[0] += (Math.random() - 0.5) * 0.08 * k; s2.p[1] += (Math.random() - 0.5) * 0.08 * k; } }; };
      this.lines([1.6, ['dolev', 'c7_0_d1'], () => { this.camTo([1.9, 1.35, 1.6], [0, 0.7, -1.2], 44, 0.01); }, ['gefen', 'c7_0_g1'], () => { ido.c7.hit = false; this.pose('ido', 'crossed'); this.cam([-6.0, 1.6, -0.6], [-7.6, 1.4, -2.6], 44); }, ['ido', 'c7_0_i1'],
        () => { this.pose('erez', 'sip', 0.6); this.rig('erez').group.rotation.y = 0.5; this.cam([-4.6, 1.6, -4.6], [-6.5, 1.35, -6.7], 44); }, ['erez', 'c7_0_e1'], () => { this.rig('yoav').group.rotation.y = -PI / 2 - 0.4; this.pose('yoav', 'point', 1); this.cam([4.9, 1.6, 1.4], [7, 1.35, 0.2], 44); }, ['yoav', 'c7_0_y1'],
        () => { this.cam([0.4, 2.2, 5.6], [0, 1, -1.4], 60); this.laughs(all); }, 1.5, () => { gf.c7.pose = 'sitUp'; gf.c7.k = 1; gf.group.position.set(0, 0, -1.05); gf.group.rotation.y = 0; this.pose('gefen', 'sit', 1); this.cam([1.3, 1.3, 1.2], [0, 1.05, -1.1], 42); }, ['gefen', 'c7_0_g2'],
        // Sunny
        () => { this.sfx('barDoor', { vol: 0.7 }); this.put('sunny', 3.4, 0, 6.6, PI, 'walk'); const b = [this.box(0.3, 0.34, 0.2, 0xc8a878, 3.1, 0.5, 6.5), this.box(0.3, 0.34, 0.2, 0xc8a878, 3.75, 0.5, 6.5)]; const su = this.rig('sunny'); look = () => { const g = su.group.position, h = su.group.rotation.y; b[0].position.set(g.x + Math.cos(h) * 0.34, 0.62, g.z - Math.sin(h) * 0.34); b[1].position.set(g.x - Math.cos(h) * 0.34, 0.62, g.z + Math.sin(h) * 0.34); }; this.walkTo('sunny', 1.2, 2.0, 2.6, 'walk', () => { look = null; b[0].position.set(-0.35, 0.53, 0.35); b[1].position.set(0.42, 0.53, 0.3); this.rig('sunny').group.rotation.y = PI + 0.3; this.pose('sunny', 'talk', 0.6); }); this.cam([-1.8, 1.7, 0.6], [2.6, 1.3, 5.2], 48); }, 1.3,
        ['sunny', 'c7_0_s1'], () => { this.cam([1.8, 1.5, 1.4], [3.7, 1.0, 3.6], 46); }, ['nehorai', 'c7_0_n1'], () => { env(); }, ['gefen', 'c7_0_g3'], ['sunny', 'c7_0_s2'], ['erez', 'c7_0_e2'], () => { this.cam([-1.2, 1.55, 1.3], [1.2, 1.45, 2.0], 40); }, ['sunny', 'c7_0_s3'],
        () => { this.put('dolev', -0.7, 0, 1.5, PI + 0.6, 'phone'); this.put('hadar', -1.7, 0, 0.9, 1.3, 'crossed'); this.cam([-2.6, 1.6, 2.6], [-1.0, 1.4, 1.1], 42); }, ['dolev', 'c7_0_d2'], ['hadar', 'c7_0_h1'], () => boom(), 1.4, () => this.cut(() => outside(), 0.2)]);
    };
    const outside = () => {
      const W2 = this.useMap('morning', 0); if (!W2) { end(); return; } this.clearProps(); this.fadeIn(0.2); const g = W2.ground(CPD.x + 6, CPD.z - 12); this.burning = this.carFire(CPD.x + 6, CPD.z - 12);
      const L = [0, 1].map(i => { const r = this.veh('sedan', '#08080a', CPD.x + 2.4 - i * 3, CPD.z - 24 - i * 9, PI, { seed: 7 + i }); return r; }); this.sfx('tyreScreech', { duration: 1.6 }); this.put('yoav', CPD.x + 8.4, g, CPD.z - 3, PI + 0.3, 'handsUp'); let v = 6;
      mv = null; this.sceneTick = dt => { this.rigsTick(dt); v += 9 * dt; for (const r of L) if (r) { r.group.position.z -= v * dt; this.spin(r, v, dt); } };
      this.cam([CPD.x + 11.5, g + 2.2, CPD.z + 2.6], [CPD.x + 3, g + 1, CPD.z - 20], 54); this.camTo([CPD.x + 11, g + 1.9, CPD.z + 1], [CPD.x + 6, g + 1, CPD.z - 14], 50, 3);
      this.lines([1.2, ['yoav', 'c7_0_y2'], () => { this.put('gefen', CPD.x + 9.4, g, CPD.z + 1.4, PI + 0.6, 'point'); this.sfx('carDoorThunk', { vol: 0.4 }); this.cam([CPD.x + 6.6, g + 1.6, CPD.z - 0.6], [CPD.x + 9.4, g + 1.45, CPD.z + 1.4], 40); }, ['gefen', 'c7_0_g4'], end]);
    };
  });
  Object.assign(S7, {
    // a burning wreck at the kerb: fire and smoke bursts for as long as the step lives
    carFire(x, z) { const r = this.veh('sedan', '#3a1410', x, z, PI, { seed: 5, lights: false }); if (!r) return null; try { r.setDamage(1); if (r.setWreck) r.setWreck(true); } catch (e) {} const run = this.run, y = r.group.position.y, sc = this.scene; const go = () => { if (run !== this.run || !r.group.parent) return; try { const f = HLAKit.fx(this.scene); f.burst('fire', x + (Math.random() - 0.5) * 1.4, y + 1.0, z + (Math.random() - 0.5) * 2.4, { n: 4, speed: 1.4, size: 0.7 }); f.burst('smoke', x, y + 1.8, z, { n: 2, speed: 1.6, size: 1.4 }); } catch (e) {} this.at(0.12, go); }; go(); this.lamp(0xff7a2a, 1.4, 14, x, y + 1.8, z); return r; },
    // a basketball hoop facing +z (turned by ry) and a ball
    hoop(x, y, z, ry) { const T = this.H.T, g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; this.own(g); const G = this.geo({ metal: 0.3 }); G.cyl(0.07, 3.6, 0x4a4c52, 0, 0, -0.5).box(1.8, 1.1, 0.05, 0xe8e6e0, 0, 2.9, 0).box(0.6, 0.42, 0.06, 0xc83a1a, 0, 3.02, 0.004).box(0.5, 0.36, 0.064, 0xe8e6e0, 0, 3.05, 0.005).box(0.1, 0.1, 0.5, 0x4a4c52, 0, 3.4, -0.25); G.done(g); const rim = new T.Mesh(new T.TorusGeometry(0.23, 0.018, 6, 20), new T.MeshStandardMaterial({ color: 0xe0501a, roughness: 0.4 })); rim.rotation.x = PI / 2; rim.position.set(0, 3.05, 0.3); rim.userData.c7 = true; g.add(rim); const net = new T.Mesh(new T.CylinderGeometry(0.22, 0.14, 0.4, 10, 3, true), new T.MeshBasicMaterial({ color: 0xe8e8e8, wireframe: true })); net.position.set(0, 2.84, 0.3); net.userData.c7 = true; g.add(net); g.rim = [x + Math.sin(ry || 0) * 0.3, y + 3.05, z + Math.cos(ry || 0) * 0.3]; return g; },
    ball(c, r) { const T = this.H.T, m = new T.Mesh(new T.SphereGeometry(r || 0.12, 14, 10), new T.MeshStandardMaterial({ color: c || 0xb8501a, roughness: 0.7 })); m.userData.c7 = true; m.castShadow = true; return this.own(m); }
  });

  /* ============================================================================================ mission 1: the chase */
  const ROUTE1 = [[1581, 1640], [1581, 1340], [1881, 1340], [1881, 1040], [2181, 1040], [2181, 840], [1981, 840], [1981, 540], [2281, 540], [2281, 640]];
  const CAR1 = [{ kind: 'lowrider', key: 'c7_car1', c: '#0b0b0d', spec: { vmax: 40, acc: 8, grip: 7.6 }, arm: 1.1 }, { kind: 'suv', key: 'c7_car2', c: '#0b0b0d', spec: { vmax: 37, acc: 7, grip: 7.2, mass: 2500 }, arm: 0.62 }, { kind: 'sedan', key: 'c7_car3', c: '#141518', spec: { vmax: 38.5, acc: 7.6, grip: 7.6 }, arm: 0.85 }];
  S7.def('chase', function () {
    const run = this.run, W = this.useMap('morning', 0); if (!W) return; const gy = W.ground(CPD.x, CPD.z), F = this.save.flags;
    this.music('st_chase', 1); this.amb(0.45, { la: 1 }); this.fadeIn(0.5); this.card(1, 4); this.obj('c7_o1', ['c7_o1a']); this.tip7('c7_h_walk', 6);
    this.carFire(CPD.x + 6, CPD.z - 14);
    const cars = CAR1.map((c, i) => { const x = CPD.x + 5.8, z = CPD.z - 3.5 + i * 7; return Object.assign({ x, z, rig: this.veh(c.kind, c.c, x, z, PI, { seed: 4 }) }, c); });
    const w = this.walker({ x: BASE.x + 2.6, z: CPD.z + 1.5, y: gy, yaw: -PI / 2 - 0.4, rig: this.rig('gefen'), speed: 5.2, eye: 1.55, dist: 3.6, fov: 60, bounds: { x0: CPD.x + 1, x1: BASE.x + 3.8, z0: CPD.z - 9, z1: CPD.z + 16 }, blocks: cars.map(c => ({ x0: c.x - 1.0, x1: c.x + 1.0, z0: c.z - 2.5, z1: c.z + 2.5 })) });
    this.put('gefen', w.x, gy, w.z, w.yaw, 'idle'); this.put('erez', BASE.x + 3.2, gy, CPD.z + 3.4, -PI / 2, 'point'); this.put('ido', BASE.x + 3.4, gy, CPD.z - 0.6, -PI / 2, 'idle');
    let near = null, key = ''; const take = i => { const c = cars[i]; if (!c || mode !== 'foot') return; mode = 'drive'; F.car1 = i; this.persist(); this.sfx('carDoorThunk'); this.btns(null); this.labelsOff(); this.walk = null; this.sticks = false; this.lookOn(false); this.cut(() => ride(c), 0.25); }; let mode = 'foot';
    this.sceneTick = dt => {
      this.rigsTick(dt); if (mode !== 'foot' || !this.walk) return; const ww = this.walk; if (ww.rig && ww.rig.c7 && ww.moving > 0.3) ww.rig.c7.pose = 'run'; near = null; let bd = 3.4;
      cars.forEach((c, i) => { const d = hyp(ww.x - c.x + 1.5, ww.z - c.z); this.label(i, this.toScreen(c.x, gy + 2.3, c.z), t(c.key), d < 3.4 ? '#7dffb0' : '#ffd98a'); if (d < bd) { bd = d; near = i; } });
      const k = String(near); if (k !== key) { key = k; this.btns(near === null ? null : [{ id: 'take', label: 'c7_b_take', keys: ['KeyE'], fn: () => take(near) }], true); }
      if (this.T.bot) take(this.T.car1 || 0);
    };
    this.winFn = () => take(near === null ? 0 : near);
    const ride = C => {
      this.fadeIn(0.3); const pa = this.path(ROUTE1, 9); this.sceneTick = null; for (const id of ['gefen', 'erez', 'ido']) { const r = this.rig(id); r.c7 = null; } let rig = null; try { rig = HLAKit.vehicle(C.kind, { color: C.c, seed: 4, lights: true }); } catch (e) {}
      try { cars.find(c => c.kind === C.kind).rig.group.visible = false; } catch (e) {}
      let ended = false, lostT = 0, said = {}, ps = 0, polT = 4, down = false; const once = (k, fn) => { if (!said[k]) { said[k] = 1; fn(); } };
      const S = this.drive({ route: ROUTE1, at: { x: CPD.x + 2.6, z: CPD.z - 6, h: PI }, speed: 12, rig, color: C.c, crew: ['gefen', 'erez', 'ido'], spec: C.spec, tick: (dt, car, RS) => tick(dt, car, RS), onEvent: e => { if (e.type === 'damage' && e.kind !== 'shot') P.stars = Math.min(4, P.stars + 0.3); } }); if (!S) { this.go('foot'); return; }
      this.arm1 = C.arm; const P = this.pack({ vmax: 30 }), E = [0, 1].map(i => { const p = this.racer(pa, { kind: 'sedan', color: '#08080a', seed: 7 + i, s: 62 + i * 17, lat: i ? 1.2 : 3, v: 14, mass: 1700 }); p.hp = 190; p.r = 1.9; p.i = i; return p; });
      const live = () => E.filter(e => !e.dead);
      const G = this.guns({ driver: 'gefen', seats: [{ id: 'erez', dmg: 9, rate: 0.13, sfx: 'gunRifle' }, { id: 'ido', dmg: 24, rate: 0.62, pellets: 5, wide: 0.03, sfx: 'shotSlam' }], targets: () => live().concat(P.list().filter(p => p.foe)), onShot: () => { P.stars = Math.min(4, P.stars + 0.012); },
        onHit: b => { if (b.i !== undefined && live().length === 1) b.hp = Math.max(24, b.hp); }, onKill: (b, by) => { if (b.i === undefined) { P.kill(b); if (by) this.say(by, 'c7_1_k1', { bark: true }); return; } if (live().length === 1) { b.hp = 24; return; } b.dead = true; b.on = false; kill(b); } });
      const kill = b => { try { HLAKit.fx(this.scene).explosion(b.x, b.y + 1, b.z, { r: 3.6, scorch: true }); b.rig.setWreck(true); } catch (e) {} this.sfx('explSmall', { x: b.x, y: 1, z: b.z }); P.stars = Math.min(4, P.stars + 1); if (!down) { down = true; this.obj('c7_o1', ['c7_o1b', 'c7_o1c']); this.say('ido', 'c7_1_k1'); this.sfx('checkpoint'); } };
      try { HRide.goal(2281, 640, t('c7_m_market')); } catch (e) {} this.obj('c7_o1', ['c7_o1a', 'c7_o1b']); this.tip7('c7_h_drive', 6);
      const finish = () => { if (ended) return; ended = true; G.end(); this.btns(null); this.winFn = null; this.labelsOff(); this.lines([['erez', 'c7_1_m1'], ['ido', 'c7_1_i2'], () => this.cut(() => this.go('foot'), 0.4)]); };
      this.winFn = finish;
      const tick = (dt, car, RS) => {
        if (this.failing) return; const q = pa.near(car.x, car.z, ps); if (q.d < 60) ps = q.s; const L = live(); let nd = 1e9;
        for (const e of E) { if (e.dead) continue; const d = hyp(e.x - car.x, e.z - car.z); nd = Math.min(nd, d); const lead = e.s - ps, want = 30 + (L.length > 1 ? e.i * 15 : 0), at = pa.len - e.s; const vT = ended || at < 3 ? 0 : clamp((q.d < 60 ? car.vf : 16) + (want - lead) * 0.4, 9, 34) * (e.hp < 90 ? 0.92 : 1); if (Math.random() < dt * 0.4) e.latT = 0.6 + Math.random() * 2.8; this.racerTick(e, dt, vT, 9); const im = this.bump(car, e, dt); if (im > 4) { e.hp -= im * 3.2; this.hurtCar((im - 4) * 0.003 * C.arm); P.stars = Math.min(4, P.stars + 0.15); if (e.hp <= 0) { if (L.length > 1) { e.dead = true; e.on = false; kill(e); } else e.hp = 24; } } if (e.hp < 90 && Math.random() < dt * 5) { try { HLAKit.fx(this.scene).burst('smoke', e.x, e.y + 1, e.z, { n: 1, speed: 1 }); } catch (er) {} } }
        const T1 = L[0]; if (T1 && !ended) this.label(0, nd > 14 ? this.toScreen(T1.x, T1.y + 2.6, T1.z) : null, t('c7_m_black') + ' ' + this.ltr(Math.round(nd) + ' m'), '#ff8a7a'); else this.label(0, null);
        P.stars = Math.max(0, P.stars - dt * 0.035); P.tick(dt, car); G.tick(dt, car, RS); if (!ended) this.carChip(() => this.go('chase'));
        if (ps > pa.len * 0.12) once('a', () => this.lines([['erez', 'c7_1_e1'], ['ido', 'c7_1_i1'], ['gefen', 'c7_1_g1']])); if (ps > pa.len * 0.3) once('b', () => { P.add('suv'); this.at(this.k(3), () => { if (run === this.run && !ended) this.lines([['erez', 'c7_1_e2'], ['gefen', 'c7_1_g2']]); }); }); if (ps > pa.len * 0.6) once('c', () => { P.add('suv'); });
        polT -= dt; if (P.stars >= 1 && polT <= 0) { polT = 11; const np = P.list().filter(p => p.police).length; if (np < Math.min(3, Math.floor(P.stars))) { P.add('police'); once('pol', () => { this.say('off', 'c7_1_p', { name: t('c7_n_pol'), radio: true }); this.at(this.k(4), () => { if (run === this.run && !ended) this.say('gefen', 'c7_1_pg'); }); }); } }
        if (!ended && T1 && T1.s > pa.len - 6 && nd < 42) { finish(); return; }
        if (nd > 235 && !ended && !this.T.god) { lostT += dt; if (lostT > 6) { this.park(true); this.failCard('c7_f_lost', 'c7_f_lostS'); } } else lostT = 0;
      };
      this.test = { P, E, G }; this.info = () => ({ ps: Math.round(ps), len: Math.round(pa.len), e: E.map(e => Math.round(e.s) + ':' + Math.round(e.hp)).join(' '), stars: Math.round(P.stars * 10) / 10, n: P.list().length, seat: G.who, hp: Math.round(HRide.debug().hp * 100) });
      if (this.T.bot) { S.o.autoDrive = true; S.limit = 27; this.T.autoD = true; this.onLeave(() => { this.T.autoD = false; }); }
    };
    if (F.car1Again) take(F.car1 || 0);
  });
  const hc0 = S7.hurtCar; S7.hurtCar = function (a) { hc0.call(this, a * (this.step === 'chase' ? this.arm1 || 1 : 1)); };

  /* ============================================================================================ mission 1: through the market, a kitchen, the back yards */
  const LEN = 300, WD = 3.6;
  const OBS = [[16, -3.6, -0.7, 'solid'], [26, -3.6, 3.6, 'jump'], [37, 0.5, 3.6, 'solid'], [47, -3.6, 3.6, 'low'], [57, -1.3, 1.5, 'solid'], [68, -3.6, 3.6, 'jump'], [79, -3.6, 0.3, 'solid'], [90, 0.9, 3.6, 'solid'], [90, -3.6, 0.9, 'jump'], [102, -3.6, 3.6, 'low'], [113, -3.6, 3.6, 'jump'], [125, -0.4, 3.6, 'solid'], [135, -3.6, 3.6, 'jump'],
    [152, -1.2, 3.6, 'solid'], [161, -3.6, 3.6, 'jump'], [170, -3.6, 3.6, 'low'], [179, -3.6, 0.4, 'solid'], [189, -3.6, 3.6, 'jump'], [206, 0.2, 3.6, 'solid'], [216, -3.6, 3.6, 'jump'], [227, -3.6, 0, 'solid'], [237, -3.6, 3.6, 'low'], [248, -1.5, 1.5, 'solid'], [259, -3.6, 3.6, 'jump'], [270, -3.6, 3.6, 'low'], [281, 0, 3.6, 'solid']];
  S7.def('foot', function () {
    const run = this.run; this.useRoom({ bg: 0x9fc0e0, amb: 0.75, sun: 0.85, sunC: 0xfff0d4, sky: 0xdfe8f4, gnd: 0x6a5a48, fog: [0xa8c4de, 40, 130], grade: 0.1, exposure: 1.0 });
    this.music('st_chase', 2); this.amb(0.35, { la: 1 }); this.fadeIn(0.4); this.obj('c7_o1', ['c7_o1a', 'c7_o1c', 'c7_o1d']); this.toast2('c7_t_ctl', { n: this.nameOf('ido') }, '#4da3ff');
    const G = this.geo(), rn = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), AW = [0xb8301c, 0x1f6a8a, 0xc88a1a, 0x2a7a4a, 0x7a2a6a, 0xd8d0b8];
    G.box(26, 0.1, 150, 0x6e675c, 0, -0.1, 70).box(9, 0.1, 54, 0xa8a294, 0, -0.1, 171).box(26, 0.1, 140, 0x4e4c48, 0, -0.1, 266);
    // the market: stalls on both sides under awnings, the houses behind them
    for (let i = 0; i < 24; i++) for (const s of [-1, 1]) { const z = 3 + i * 5.7, c = AW[Math.floor(rn() * 6)], d = 0.9 + rn() * 0.5; if (z > 138) continue; G.box(1.9, d * 0.8, 4.2, 0x6a4a2a, s * 5.4, 0, z); for (let k = 0; k < 5; k++) G.box(0.62, 0.16 + rn() * 0.18, 0.62, [0xc83a1a, 0xe0a020, 0x4a8a2a, 0xd8641a, 0x8a1a3a, 0xe8d8a0][Math.floor(rn() * 6)], s * (5.0 + (k % 2) * 0.7), d * 0.8, z - 1.6 + k * 0.8); G.box(2.7, 0.07, 4.6, c, s * 5.2, 2.55, z, 0, 0).box(0.06, 0.34, 4.6, c, s * 3.86, 2.25, z); for (const q of [-2, 2]) G.box(0.07, 2.55, 0.07, 0x5a4a3a, s * 4.0, 0, z + q); }
    for (let i = 0; i < 15; i++) for (const s of [-1, 1]) { const h = 5 + rn() * 5; G.box(4, h, 9.6, [0xb89a78, 0xa87858, 0xc8b89a, 0x9a8a80, 0xb06a4a][Math.floor(rn() * 5)], s * 9.4, 0, 4 + i * 9.6); for (let k = 0; k < 3; k++) G.box(0.06, 1.1, 1.1, 0x2a3440, s * 7.38, 3.1, 1 + i * 9.6 + k * 3); }
    // the kitchen: tiles, steel, a ceiling
    G.box(0.2, 3.4, 52, 0xd8d8d0, -4.1, 0, 171).box(0.2, 3.4, 52, 0xd8d8d0, 4.1, 0, 171).box(8.4, 0.2, 52, 0xc8c8c0, 0, 3.4, 171); for (const z of [145, 197]) G.box(5.4, 5, 0.3, 0x9a5a40, -6.8, 0, z).box(5.4, 5, 0.3, 0x9a5a40, 6.8, 0, z).box(8.4, 1.6, 0.3, 0x9a5a40, 0, 3.4, z);
    const M = this.geo({ metal: 0.6, rough: 0.35 }); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { M.box(0.7, 0.9, 4.6, 0xb0b4b8, s * 3.75, 0, 149 + i * 5.4); M.box(0.4, 0.05, 4.4, 0x8a8e92, s * 3.85, 1.7, 149 + i * 5.4); G.cyl(0.16, 0.16, 0x3a3c40, s * 3.7, 0.9, 148 + i * 5.4).cyl(0.14, 0.24, 0xb85a2a, s * 3.7, 0.9, 150 + i * 5.4); }
    // the back yards
    for (let i = 0; i < 13; i++) for (const s of [-1, 1]) G.box(3, 6 + rn() * 3, 8.4, [0x7a5a48, 0x6a6460, 0x8a6a50][i % 3], s * 5.7, 0, 202 + i * 8.4);
    // what is in the way
    const crate = (x0, x1, z, h, c) => { const n = Math.max(1, Math.round((x1 - x0) / 0.9)), w = (x1 - x0) / n; for (let k = 0; k < n; k++) G.box(w * 0.94, h * (0.86 + rn() * 0.14), 0.62, c, x0 + w * (k + 0.5), 0, z); };
    const obs = OBS.map(o => ({ s: o[0], x0: o[1], x1: o[2], t: o[3], h: 0.45, snd: o[0] > 145 && o[0] < 197 ? 'glassClink' : 'crash' }));
    for (const o of obs) { const k = o.s < 145 ? 0 : o.s < 197 ? 1 : 2;
      if (o.t === 'solid') { if (k === 0) { G.box(o.x1 - o.x0, 0.95, 1.1, 0x7a5030, (o.x0 + o.x1) / 2, 0.25, o.s + 0.6); for (let q = 0; q < 4; q++) G.box(0.5, 0.3, 0.7, [0xe0a020, 0xc83a1a, 0x4a8a2a][q % 3], lerp(o.x0, o.x1, (q + 0.5) / 4), 1.2, o.s + 0.6); } else if (k === 1) M.box(o.x1 - o.x0, 1.0, 1.0, 0xa8acb0, (o.x0 + o.x1) / 2, 0, o.s + 0.5); else { M.box(o.x1 - o.x0, 1.35, 1.2, 0x2f5a3a, (o.x0 + o.x1) / 2, 0, o.s + 0.6); } }
      else if (o.t === 'jump') { if (k === 2 || o.s === 68 || o.s === 113) { for (let q = 0; q < 6; q++) G.box(0.08, 0.72, 0.08, 0x8a7a60, lerp(o.x0, o.x1, q / 5), 0, o.s); G.box(o.x1 - o.x0, 0.08, 0.06, 0x8a7a60, 0, 0.62, o.s).box(o.x1 - o.x0, 0.08, 0.06, 0x8a7a60, 0, 0.3, o.s); } else crate(o.x0, o.x1, o.s, 0.5, k ? 0xb89a5a : 0x8a5a30); }
      else { G.box(7.6, 0.14, 0.14, 0x5a4a3a, 0, 1.45, o.s); if (k === 1) for (let q = 0; q < 7; q++) M.cyl(0.15, 0.1, 0x8a8e92, -3 + q, 1.2, o.s, 8); else for (let q = 0; q < 6; q++) G.box(1.0, 0.62, 0.04, [0xb8301c, 0xe8e0d0, 0x1f6a8a][q % 3], -3 + q * 1.2, 0.92, o.s); for (const s of [-1, 1]) G.box(0.12, 1.5, 0.12, 0x5a4a3a, s * 3.7, 0, o.s); } }
    G.done(); M.done();
    // people who get out of the way
    const crowd = []; for (let i = 0; i < (this.H.q === 'low' ? 5 : 9); i++) { const s = i % 2 ? 1 : -1, z = 10 + i * 15; crowd.push([this.put('civ' + (20 + i), s * 3.95, 0, z, -s * PI / 2, i % 3 ? 'idle' : 'talk', 0.5), z]); } const ck = this.put('staff3', 2.9, 0, 158, -PI / 2, 'crossed');
    const said = {}, once = (k, f) => { if (!said[k]) { said[k] = 1; f(); } };
    const R = this.runner({ hero: 'ido', target: 'diablo2', len: LEN, w: WD, speed: 7.6, gap: 15, obs, camH: s => (s > 141 && s < 197 ? 2.15 : 2.6), onStumble: () => once('st', () => this.say('shop', 'c7_1_sh', { bark: true })), retry: () => this.go('foot'),
      tick: (dt, r) => { for (const c of crowd) if (c[0] && c[1] > r.s && c[1] < r.s + 12) { c[0].c7.pose = 'startled'; c[0].c7.k = 1; } if (r.s > 150) once('ck', () => { if (ck) ck.c7.pose = 'handsUp'; this.lines([['cook', 'c7_1_c1'], ['ido', 'c7_1_i3']]); }); },
      onEnd: () => { this.cut(() => this.go('alley'), 0.35); } });
    this.sceneTick = dt => { this.rigsTick(dt); R.tick(dt); }; this.winFn = () => { R.s = LEN; }; this.info = R.info; this.test = R;
  });

  /* ============================================================================================ the alley: three on one */
  S7.def('alley', function () {
    const run = this.run; this.useRoom({ bg: 0x8aa8c4, amb: 0.66, sun: 0.7, sunC: 0xffeccc, sky: 0xc8d4e4, gnd: 0x4a4038, fog: [0x93aec8, 26, 80], grade: 0.14, exposure: 1.0 });
    this.music('st_fight', 1); this.amb(0.3, { la: 1 }); this.fadeIn(0.35); this.cine(true);
    const G = this.geo(), M = this.geo({ metal: 0.4, rough: 0.5 }); G.box(14, 0.1, 30, 0x2a2824, 0, -0.1, 0).box(4, 11, 30, 0x54301f, -6.6, 0, 0).box(4, 9, 30, 0x4a3f36, 6.6, 0, 0).box(10, 7, 0.4, 0x3c302c, 0, 0, 9.4); for (let i = 0; i < 6; i++) { G.box(0.08, 1.2, 1.1, 0x232a32, -4.57, 3.4, -12 + i * 4.5).box(0.08, 1.2, 1.1, 0x232a32, 4.57, 3.2, -11 + i * 4.5); M.box(1.0, 0.06, 2.4, 0x2a2c30, -4.1, 3.1 + (i % 2) * 2.7, -9 + i * 3.4); }
    M.box(1.9, 1.35, 1.1, 0x2f5a3a, -3.4, 0, 6.6).box(1.9, 1.35, 1.1, 0x3a4a6a, 3.5, 0, -4.6); G.box(0.7, 0.6, 0.6, 0x9a7a4a, 3.9, 0, 5.6).box(0.6, 0.5, 0.7, 0x8a6a3a, 3.8, 0.6, 5.7).box(2.2, 0.02, 1.4, 0x3a4048, 0.4, 0, 2.2); G.done(); M.done();
    const drv = this.put('diablo2', 0.4, 0, 8.4, PI, 'handsUp'), cp = [['diablo4', -1.7, 5.2], ['diablo5', 1.5, 5.6], ['diablo7', 0.2, 7.0]]; for (const q of cp) this.put(q[0], q[1], 0, q[2], PI, 'crossed'); this.put('ido', 0, 0, -3.4, 0, 'idle');
    this.sceneTick = dt => { this.rigsTick(dt); this.movesTick(dt); if (this.B) this.B.tick(dt); };
    this.cam([-2.6, 1.5, 7.9], [0.2, 1.25, -2.6], 52); this.camTo([1.6, 1.6, -5.6], [0, 1.3, 5], 52, 2.6);
    const fight = () => { if (this.B) return; this.cine(false); this.obj('c7_o1', ['c7_o1d', 'c7_o1e']); drv.c7.pose = 'cower';
      const B = this.brawl({ hero: 'ido', x: 0, z: -3.0, h: 0, bounds: { x0: -4.2, x1: 4.2, z0: -8.4, z1: 7.6 }, blocks: [{ x0: -4.4, x1: -2.45, z0: 6.05, z1: 7.2 }, { x0: 2.55, x1: 4.5, z0: -5.2, z1: -4.0 }], foes: [{ id: 'diablo4', x: -1.7, z: 4.2, kind: 'thug' }, { id: 'diablo5', x: 1.5, z: 4.6, kind: 'quick', delay: 1.2 }, { id: 'diablo7', x: 0.2, z: 6.0, kind: 'big', delay: 5 }], onWin: () => after() }); this.winFn = () => B.win(); this.info = B.info; };
    this.skipFn = () => { this.cutLines(); this.skipFn = null; fight(); };
    this.lines([1.8, ['ido', 'c7_1_i4'], () => { this.skipFn = null; fight(); }]);
    const after = () => {
      const h = this.B.h; if (this.B) this.B.end(); this.cine(true); this.music('st_fight', 0.2); this.winFn = null; this.pose('ido', 'crossed'); this.put('ido', 0.6, 0, 1.2, PI + 0.3, 'crossed'); this.put('gefen', -0.9, 0, -7.4, 0, 'walk'); this.put('erez', 0.8, 0, -8.2, 0, 'walk'); this.walkTo('gefen', -0.5, -0.4, 2.2, 'walk'); this.walkTo('erez', 0.6, -1.3, 2.4, 'walk', () => { this.rig('erez').group.rotation.y = -0.4; });
      this.camFn = null; this.cam([2.9, 1.7, 3.2], [0, 1.2, -1.6], 50); const msg = () => { this.pose('gefen', 'phone', 1); this.thread('RICO VEGA', [{ me: false, text: t('c7_1_msg') }], LANG === 'he' ? t('c7_1_msgH') : ''); this.sfx('phoneDial', { vol: 0.4 }); this.rig('gefen').group.rotation.y = 0.5; this.cam([-0.75, 1.62, 1.25], [-0.45, 1.42, -0.4], 38); };
      const end = () => { this.save.flags.m1 = 1; this.persist(); this.phone(null); this.go('rico'); }; this.skipFn = () => { this.cutLines(); end(); };
      this.lines([1.4, ['ido', 'c7_1_i5'], ['gefen', 'c7_1_g3'], ['gefen', 'c7_1_g4'], () => msg(), 3.2, () => { this.phone(null); this.cam([-1.6, 1.6, 0.9], [0.3, 1.45, -1.1], 40); this.pose('erez', 'talk', 0.5); }, ['erez', 'c7_1_e3'], 0.4, end]);
    };
  });

  /* ============================================================================================ RICO VEGA, the VIP room over his club */
  Object.assign(S7, {
    clubRoom() {
      this.useRoom({ bg: 0x05030a, amb: 0.34, sun: 0.16, sunC: 0xff6a8a, sky: 0x6a4a8a, gnd: 0x1a0a10, fog: [0x07040c, 14, 44], grade: 0.26, exposure: 1.1 });
      const G = this.geo(), L = this.geo({ basic: true }); G.box(12, 0.1, 9, 0x1a0c10, 0, -0.1, 0).box(0.3, 4, 9, 0x2a1016, -6, 0, 0).box(0.3, 4, 9, 0x2a1016, 6, 0, 0).box(12, 4, 0.3, 0x2a1016, 0, 0, 4.5).box(12, 0.2, 9, 0x0e080c, 0, 4, 0).box(12, 0.7, 0.2, 0x1c0c12, 0, 0, -4.4).box(12, 0.5, 0.2, 0x1c0c12, 0, 3.5, -4.4); for (const x of [-6, -2, 2, 6]) G.box(0.14, 4, 0.2, 0x1c0c12, x, 0, -4.4);
      G.box(3.6, 0.42, 0.95, 0x4a0d14, -1.4, 0, 2.9).box(3.6, 0.6, 0.26, 0x3a0a10, -1.4, 0.4, 3.35).box(0.9, 0.42, 2.4, 0x4a0d14, -4.2, 0, 1.5).box(0.26, 0.6, 2.4, 0x3a0a10, -4.6, 0.4, 1.5); G.box(1.8, 0.36, 0.8, 0x141012, -1.4, 0, 1.5); G.cyl(0.05, 0.3, 0x3a5a2a, -1.0, 0.36, 1.5).cyl(0.04, 0.09, 0xc8a050, -1.7, 0.36, 1.55);
      for (const s of [-1, 1]) L.box(0.05, 0.05, 8.6, 0xff2040, s * 5.8, 3.7, 0); L.box(11.6, 0.05, 0.05, 0xff2040, 0, 3.7, 4.3).box(1.5, 0.05, 0.03, 0xffb43a, 3.6, 2.6, 4.32);
      // the dance floor under the window
      G.box(30, 0.2, 26, 0x0c0a12, 0, -5, -18).box(30, 9, 0.3, 0x140a18, 0, -5, -30); for (let i = 0; i < 70; i++) { const x = ((i * 37) % 100) / 100 * 22 - 11, z = -8 - ((i * 61) % 100) / 100 * 16; L.box(0.4, 1.3, 0.26, [0x30205a, 0x5a1038, 0x103a5a, 0x4a3a10][i % 4], x, -4.8, z).box(0.22, 0.26, 0.2, 0x6a3a28, x, -3.45, z); if (i % 3 === 0) L.box(0.08, 0.6, 0.08, 0x6a3a28, x + 0.24, -3.6, z); } for (let i = 0; i < 7; i++) L.box(2.6, 0.03, 2.6, [0x5a0a24, 0x0a305a, 0x40105a, 0x5a3808][i % 4], -9 + i * 3, -4.79, -12 - (i % 3) * 4).box(2.6, 0.03, 2.6, [0x0a305a, 0x40105a, 0x5a3808, 0x5a0a24][i % 4], -7.5 + i * 3, -4.79, -10 - (i % 4) * 4); L.box(9, 2.4, 0.1, 0x7a1440, 0, -1.6, -29.7); for (let i = 0; i < 5; i++) L.box(0.08, 7, 0.08, [0xff2060, 0x20a0ff, 0xc040ff][i % 3], -8 + i * 4, -4.6, -24 + (i % 2) * 6);
      G.done(); this.floorL = L.done(); this.lamp(0xff3a5a, 1.2, 12, -3.4, 3.2, 1.6); this.lamp(0x6a5aff, 1.0, 14, 3, 3, -2); return {};
    }
  });
  S7.def('rico', function () {
    const run = this.run; this.clubRoom(); this.music('st_club', 1.2); this.amb(0.2, {}); this.fadeIn(0.8); this.cine(true); const end = () => { if (run === this.run) this.go('tune'); }; this.skipFn = () => { this.cutLines(); end(); };
    this.place('rico', -1.4, 0, 2.7, PI, 'sit'); this.put('diablo1', 4.6, 0, 1.2, -PI / 2, 'walk'); this.put('diablo6', 5.4, 0, 0.2, -PI / 2, 'walk'); const cup = this.cyl(0.04, 0.1, 0xc88a30, -1.05, 0.8, 2.25, { rough: 0.2 }); let q = 0; this.sceneTick = dt => { q += dt; this.rigsTick(dt); this.movesTick(dt); if (this.floorL) this.floorL.material.color.setHSL(0, 0, 0.75 + 0.25 * Math.sin(q * 13)); };
    this.walkTo('diablo1', 1.2, 1.0, 2.0, 'walk', () => { this.rig('diablo1').group.rotation.y = -PI / 2 + 0.6; }); this.walkTo('diablo6', 2.4, 0.2, 2.2, 'walk', () => { this.rig('diablo6').group.rotation.y = -PI / 2 + 0.5; });
    this.cam([-4.6, 1.5, -2.6], [-1.2, 1.0, 2.6], 46); this.camTo([-3.4, 1.4, -0.6], [-1.3, 1.05, 2.7], 40, 4.6);
    this.lines([1.0, () => this.title('c7_r_t', 4, 'c7_r_s'), 1.2, ['diablo', 'c7_r_1'], () => { cup.position.set(-1.1, 0.41, 1.55); this.sfx('glassClink'); this.cam([-1.0, 1.35, 0.7], [-1.4, 1.15, 2.7], 36); }, 0.7, ['rico', 'c7_r_2'], () => { this.put('rico', -1.0, 0, 1.0, PI, 'walk'); this.walkTo('rico', -0.4, -3.3, 2.0, 'walk', () => { this.rig('rico').group.rotation.y = PI; this.pose('rico', 'crossed'); }); this.cam([2.6, 1.7, -0.2], [-0.4, 1.3, -3.6], 48); this.camTo([1.9, 1.6, -1.6], [-0.5, 1.35, -4.2], 42, 3.6); }, 1.8, ['rico', 'c7_r_3'], 0.5,
      () => this.cut(() => { const W = this.useMap('golden', 0); if (!W) { end(); return; } this.clearProps(); const g = W.ground(CPD.x, CPD.z); this.music('st_drive', 0.6); this.fadeIn(0.4); this.put('gefen', BASE.x + 2.2, g, CPD.z - 3, -PI / 2, 'crossed'); this.sceneTick = dt => this.rigsTick(dt); this.cam([BASE.x - 1.6, g + 1.6, CPD.z - 5.2], [BASE.x + 2.2, g + 1.35, CPD.z - 3], 44); this.camTo([BASE.x - 4.4, g + 2.8, CPD.z - 7.4], [BASE.x + 2.2, g + 1.4, CPD.z - 2], 46, 2.0); this.toast('c7_t_m1', '#7dffb0'); this.at(this.k(2.0), () => { if (run === this.run) this.cut(end, 0.3); }); }, 0.4)]);
  });
})();
