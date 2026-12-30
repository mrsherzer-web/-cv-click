/* HCrewStory8 (src/heist/crewstory8j.js) - the six side jobs of the open country, one friend behind each. They run on the map's own roads:
   race   Yoav     Tel Aviv, along the sea (HaYarkon .. Rokach), three rivals
   food   Dolev    Pardes Hanna, three hot shawarmas to three streets
   field  Ido      the dirt tracks round Kibbutz Magal, through the gates
   climb  Nehorai  from Wadi Ara up to Katzir, against the clock
   hunt   Erez     Hadera, a courier of Castel's and the bag he carries
   cops   Hadar    three stars, and gone (runs inside h_free)
   A job pays into the common wallet; done again it pays a quarter. Results: kotc_il.jobs { id: { n, best } }.
   A lost job costs nothing: again, or back to the open country. */
(function () {
  'use strict';
  const S = window.HCrewStory7; if (!S || !S.def8 || !S.wanted8 || typeof C7_TEXT !== 'function' || !window.HIL) return;
  const PI = Math.PI, hyp = Math.hypot, { clamp, lerp } = S, def8 = S.def8, TIMES = S.TIMES8, CARS = S.CARS8, SEVEN = S.SEVEN8;
  const ang = (dx, dz) => Math.atan2(dx, dz), money = c => '$' + Math.round(c).toLocaleString('en-US'), sec1 = s => { s = Math.max(0, s); return Math.floor(s / 60) + ':' + (s % 60 < 9.95 ? '0' : '') + (s % 60).toFixed(1); };

  C7_TEXT({
    c8_b_job: ['[E] — לדבר על המשימה', '[E] — About the job'], c8_b_jobT: ['לדבר על המשימה', 'About the job'], c8_j_go: ['יוצאים', "Let's go"], c8_j_no: ['לא עכשיו', 'Not now'], c8_j_pay: ['תשלום: {c}', 'Pays: {c}'], c8_j_quit: ['לוותר', 'Give up'],
    c8_j_done: ['המשימה הושלמה', 'JOB DONE'], c8_j_lost: ['לא הפעם', 'NOT THIS TIME'], c8_j_on: ['להמשיך בעולם הפתוח', 'Back to the open world'], c8_j_again: ['עוד פעם', 'Again'], c8_j_rPay: ['תשלום', 'Payment'], c8_j_rTime: ['זמן', 'Time'], c8_j_rBest: ['שיא', 'Best'], c8_j_new: ['שיא חדש!', 'New best!'], c8_j_rPlace: ['מקום', 'Place'], c8_j_rHeat: ['חום בהגשה', 'Heat on arrival'], c8_j_rHit: ['פגיעות', 'Hits'],
    c8_j_left: ['נשאר', 'LEFT'], c8_j_time: ['זמן', 'TIME'], c8_j_pos: ['מקום', 'PLACE'], c8_j_heat: ['חום', 'HEAT'], c8_j_gate: ['שערים', 'GATES'], c8_j_cour: ['השליח', 'COURIER'], c8_j_fin: ['קו הסיום', 'Finish line'],
    c8_j_f_time: ['נגמר הזמן', 'Out of time'], c8_j_f_place: ['רק מקום ראשון לוקח את הכסף', 'Only first place takes the money'], c8_j_f_cold: ['השווארמה קרה', 'The shawarma went cold'], c8_j_f_gone: ['השליח נעלם', 'The courier got away'], c8_j_f_car: ['הרכב לא ממשיך', 'The car is finished'],
    // Yoav
    c8_j_race: ['מרוץ הטיילת', 'Seafront race'], c8_j_raceW: ['תל אביב · 4.6 ק״מ לאורך הים', 'Tel Aviv · 4.6 km along the sea'], c8_j_raceT: ['יואב: ״שלושה רכבים, רחוב סגור עד הבוקר, והמנצח לוקח הכול. רק אל תשרוט לי כלום.״', 'Yoav: "Three cars, a closed street until morning, winner takes everything. Just don\'t scratch anything."'],
    c8_j_raceO: ['לסיים ראשון', 'Finish first'], c8_j_r1: ['ירוק. לחץ!', 'Green. Go!'], c8_j_r2: ['המנהרה! לא להוריד רגל!', "The tunnel! Don't lift!"], c8_j_r3: ['עוד קצת ואתה עליו.', 'A little more and you have him.'], c8_j_r4: ['וואלה, אנחנו ראשונים!', "Damn, we're first!"], c8_j_r5: ['פנייה חדה בסוף, תיזהר!', 'Sharp corner at the end, careful!'],
    // Dolev
    c8_j_food: ['שווארמה חמה', 'Hot shawarma'], c8_j_foodW: ['פרדס חנה · שלוש מנות, שלושה רחובות', 'Pardes Hanna · three portions, three streets'], c8_j_foodT: ['דולב: ״הבטחתי לשלושה אנשים שזה מגיע חם. אם זה מתקרר, אני לא מסתכל להם בעיניים.״', 'Dolev: "I promised three people it arrives hot. If it goes cold I can\'t look them in the eye."'],
    c8_j_foodO: ['לעצור ליד כל לקוח לפני שזה מתקרר', 'Stop beside each customer before it goes cold'], c8_j_foodS: ['מנה {n} מתוך 3 · {s}', 'Portion {n} of 3 · {s}'], c8_j_d1: ['סע חלק. הטחינה לא חגורה.', "Drive smoothly. The tahini isn't wearing a seat belt."], c8_j_d2: ['אחי! הטחינה!', 'Bro! The tahini!'], c8_j_d3: ['היא כבר פושרת. סע!', "It's lukewarm already. Go!"], c8_j_d4: ['בתיאבון! אחד ירד.', 'Enjoy! One down.'], c8_j_d5: ['עוד אחד, והנה הבא.', "That's another. Next."], c8_j_d6: ['ומה איתי? אני לא אכלתי כלום!', 'What about me? I ate nothing!'], c8_j_cust: ['לקוח', 'Customer'], c8_j_ty: ['וואו, זה עוד חם. תודה!', "Wow, it's still hot. Thanks!"], c8_j_ty2: ['קצת פושר, אבל תודה.', 'A bit lukewarm, but thanks.'],
    // Ido
    c8_j_field: ['שדות מגל', 'The fields of Magal'], c8_j_fieldW: ['קיבוץ מגל · 2.7 ק״מ בין השדות', 'Kibbutz Magal · 2.7 km between the fields'], c8_j_fieldT: ['עידו: ״הג׳יפ מוכן. שמתי שערים לאורך השדות. כל שער מוסיף זמן, מי שמפספס נשאר בבוץ.״', 'Ido: "The jeep is ready. I set gates along the fields. Every gate adds time; miss them and you stay in the mud."'],
    c8_j_fieldO: ['לעבור בין הדגלים לפני שהזמן נגמר', 'Pass between the flags before time runs out'], c8_j_i1: ['לאט בסיבובים, גז ביציאה.', 'Slow into the bends, gas on the way out.'], c8_j_i2: ['יפה! ככה נוסעים בשטח.', "Nice! That's how you drive off-road."], c8_j_i3: ['פספסת שער!', 'You missed a gate!'], c8_j_i4: ['כמעט שם!', 'Nearly there!'], c8_j_i5: ['הג׳יפ חי. אני מרוצה.', 'The jeep is alive. I am satisfied.'],
    // Nehorai
    c8_j_climb: ['העלייה לקציר', 'The climb to Katzir'], c8_j_climbW: ['מוואדי עארה עד הכניסה לקציר · 4.8 ק״מ', 'From Wadi Ara to the entrance of Katzir · 4.8 km'], c8_j_climbT: ['נהוראי: ״אני אומר שאי אפשר לעלות את זה בזמן הזה. בוא תוכיח שאני טועה. כל פגיעה עולה לך חמש שניות.״', 'Nehorai: "I say nobody climbs this in that time. Prove me wrong. Every hit costs you five seconds."'],
    c8_j_climbO: ['להגיע לכניסה לקציר לפני שהזמן נגמר', 'Reach the entrance of Katzir before time runs out'], c8_j_n1: ['מכאן זה רק למעלה.', "From here it's only up."], c8_j_n2: ['סיבוב! סיבוב!', 'Bend! Bend!'], c8_j_n3: ['אתה רואה את הנוף? לא! תסתכל על הכביש!', 'See the view? No! Look at the road!'], c8_j_n4: ['חמש שניות. מה אמרתי?', 'Five seconds. What did I say?'], c8_j_n5: ['טוב, טעיתי. פעם אחת.', 'Fine, I was wrong. Once.'],
    // Erez
    c8_j_hunt: ['השליח של קסטל', "Castel's courier"], c8_j_huntW: ['חדרה · לעצור רכב ולקחת את התיק', 'Hadera · stop a car and take the bag'], c8_j_huntT: ['ארז: ״שליח של קסטל עובר עכשיו בחדרה עם תיק מזומן ורכב ליווי. עוצרים אותו, לוקחים את התיק, הולכים.״', 'Erez: "One of Castel\'s couriers is crossing Hadera right now with a bag of cash and an escort. We stop him, take the bag, leave."'],
    c8_j_huntO: ['לעצור את רכב השליח', "Stop the courier's car"], c8_j_huntO2: ['לעצור ליד הרכב ולקחת את התיק', 'Stop beside the car and take the bag'], c8_j_e1: ['הנה הוא. להתקרב, אנחנו יורים.', "There he is. Get close, we'll shoot."], c8_j_e2: ['הליווי ירד. נשאר השליח.', 'The escort is down. Only the courier left.'], c8_j_e3: ['הגלגל שלו הלך! תעצור לידו!', 'His wheel is gone! Pull up beside him!'], c8_j_e4: ['הוא מתרחק!', "He's getting away!"], c8_j_e5: ['יש תיק. נעים להכיר.', 'Got the bag. A pleasure.'], c8_j_e6: ['עוד אחד. מאחורינו.', 'Another one. Behind us.'], c8_b_bag: ['לקחת את התיק', 'Take the bag'],
    // Hadar
    c8_j_cops: ['להיעלם להם', 'Shake them off'], c8_j_copsW: ['תל אביב · שלושה כוכבים', 'Tel Aviv · three stars'], c8_j_copsT: ['הדר: ״אמרתי שאתה יודע להיעלם למשטרה. אף אחד לא האמין. שלושה כוכבים, ואז אפס. אני מסתכלת.״', 'Hadar: "I said you know how to vanish from the police. Nobody believed me. Three stars, then zero. I\'m watching."'],
    c8_j_copsO: ['להתחמק מהמשטרה', 'Lose the police'], c8_j_copsO2: ['להיכנס לרכב', 'Get in the car'], c8_j_h1: ['הם בדרך. בהצלחה.', "They're on their way. Good luck."], c8_j_h2: ['יפה. עכשיו כולם מאמינים.', 'Nice. Now everybody believes it.']
  });

  /* ---- the lines the jobs run on: points on real roads, joined by the map's own graph */
  const COURSE = {
    race: { via: [[-22329, 36553], [-21187, 33171], [-20307, 32657], [-19160, 32560]], av: 5, end: 4640 },
    field: { via: [[2670, 650], [2715, 902.5], [3625, 1262], [3945, 985], [4150, 712]], end: 2660 },
    climb: { via: [[6853, -11580], [10570, -10309]] },
    hunt: { via: [[-7290, -4790], [-6010, -5410], [-5352.4, -4807.5]], av: 5 }
  };
  const JOBS = S.JOBS8 = [
    { id: 'race', who: 'yoav', n: 'c8_j_race', w: 'c8_j_raceW', t: 'c8_j_raceT', at: [-22290, 36480], pay: 60000, tm: 4, fmt: sec1, pose: 'crossed' },
    { id: 'food', who: 'dolev', n: 'c8_j_food', w: 'c8_j_foodW', t: 'c8_j_foodT', at: [-1975, -9087], pay: 9000, tm: 1, fmt: v => Math.round(v) + '%', more: true, pose: 'idle' },
    { id: 'field', who: 'ido', n: 'c8_j_field', w: 'c8_j_fieldW', t: 'c8_j_fieldT', at: [2670, 650], pay: 18000, tm: 0, fmt: sec1, pose: 'crossed' },
    { id: 'climb', who: 'nehorai', n: 'c8_j_climb', w: 'c8_j_climbW', t: 'c8_j_climbT', at: [6853, -11580], pay: 24000, tm: 2, fmt: sec1, pose: 'idle' },
    { id: 'hunt', who: 'erez', n: 'c8_j_hunt', w: 'c8_j_huntW', t: 'c8_j_huntT', at: [-7330, -4757], pay: 75000, tm: 4, fmt: sec1, pose: 'crossed' },
    { id: 'cops', who: 'hadar', n: 'c8_j_cops', w: 'c8_j_copsW', t: 'c8_j_copsT', at: [-21000, 34150], pay: 30000, fmt: sec1, pose: 'phone' }
  ];

  Object.assign(S, {
    course8(id) {
      const C = COURSE[id]; if (!C) return null; if (C.pa) return C.pa; if (C.make) { const m = C.make.call(this); if (!m) return null; m.end = Math.min(m.len - 24, C.end || m.len - 24); return (C.pa = m); } const D = HIL.D.R, pts = []; let from = C.via[0];
      for (const to of C.via.slice(1)) { const q = HIL.route(from[0], from[1], to[0], to[1], C.av ? { avoid: e => (D.cls[e] >= C.av ? 300 : 0) } : {}); if (!q) return null; from = to; for (const p of q.pts) { const l = pts[pts.length - 1]; if (l && hyp(p[0] - l[0], p[2] - l[1]) < 0.3) continue; pts.push([p[0], p[2]]); } }
      const pa = this.path(pts, 7); pa.end = Math.min(pa.len - 24, C.end || pa.len - 24); return (C.pa = pa);
    },
    jobPay8(j) { const q = (this.il8().jobs || {})[j.id]; return q && q.n ? Math.round(j.pay / 400) * 100 : j.pay; },
    // the friend beside the road explains it; nothing starts without "let's go"
    jobAsk8(R, j) {
      if (this.p7 || R.busy || R.pan) return; R.hold(true); this.tipLine(''); this.ask8({ title: t(j.n), text: t(j.t), small: t(j.w) + ' · ' + t('c8_j_pay', { c: this.ltr(money(this.jobPay8(j))) }), yes: t('c8_j_go'), no: t('c8_j_no'), onNo: () => R.hold(false),
        onYes: () => { if (j.id === 'cops') { R.hold(false); this.copsJob8(R, j); return; } R.busy = true; this.btns(null); this.keep8(R); this.job8 = j.id; this.jobAt8 = { x: R.car.x, z: R.car.z, h: R.car.h, hp: R.car.hp }; this.sfx('ui'); this.cut(() => this.go(j.step || 'h_job'), 0.5); } });
    },
    // the result: what it paid, the best so far; again, or on. o: { win, k (share of the pay), score, rows [[label, value]], why (text key), here (true: the car stays where the job ended) }
    jobEnd8(j, o) {
      if (this._je === this.run) return; this._je = this.run; const run = this.run, b = this.base(), J = Object.assign({}, this.il8().jobs), q = Object.assign({ n: 0 }, J[j.id]); let pay = 0, rec = false; const c = this.car(), pos = c ? { x: c.x, z: c.z, h: c.h, hp: this.rideS ? this.rideS.hp : 1 } : null;
      if (o.win) { pay = Math.max(100, Math.round(this.jobPay8(j) * (o.k === undefined ? 1 : o.k) / 100) * 100); b.cash += pay; this.baseSet(b); if (o.score !== undefined) { rec = q.n > 0 && (j.more ? o.score > q.best : o.score < q.best); if (q.best === undefined || rec) q.best = Math.round(o.score * 10) / 10; } q.n++; J[j.id] = q; this.il8Set({ jobs: J }); }
      this.winFn = null; this.cutLines(); if (this.car()) this.park(true); this.btns(null); this.tipLine(''); this.labelsOff(); this.obj(null); this.lookOn(false); this.big(t(o.win ? 'c8_j_done' : 'c8_j_lost'), o.win ? '#ffd23f' : '#ff8a7a'); this.sfx(o.win ? 'missionComplete' : 'uiPop'); this.music('il_drive', 0.6); if (o.say) this.lines([0.3, o.say]);
      const free = () => { const h = o.here && pos ? pos : this.jobAt8 || pos; this.free8 = { kind: 'job', x: h.x, z: h.z, h: h.h, hp: Math.max(0.4, o.here && pos ? pos.hp : h.hp || 1), on: 'car' }; this.job8 = null; this.jobAt8 = null; this.cut(() => this.go('h_free'), 0.45); }, again = () => { this.job8 = j.id; this.cut(() => this.go(j.step || 'h_job'), 0.35); };
      this.at(this.k(o.win ? 2.0 : 1.3), () => { if (run !== this.run) return; this.css8(); const rows = (o.rows || []).slice(); if (o.win) rows.push([t('c8_j_rPay'), `<span class="cash">${this.ltr(money(pay))}</span>`]); if (o.win && o.score !== undefined) rows.push([t(rec ? 'c8_j_new' : 'c8_j_rBest'), this.ltr(j.fmt(q.best))]);
        this.panel7({ cls: 'c8-ask', closeKey: 'KeyE', html: B => `<h3>${t(j.n)}</h3>${o.why ? `<p>${t(o.why)}</p>` : ''}${rows.map(r => `<div class="row"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}<div class="foot">${o.win ? B('on', t('c8_j_on'), { cls: 'go' }) + B('again', t('c8_j_again')) : B('again', t('c8_j_again'), { cls: 'go' }) + B('on', t('c8_j_on'))}</div>`, act: id => { this.at(0, id === 'again' ? again : free); return false; } }); });
      this.test = Object.assign(this.test || {}, { jobEnd: { win: !!o.win, pay, score: o.score, free, again } });
    },
    jobQuit8(j) { return { id: 'quit', label: 'c8_j_quit', keys: ['KeyX'], alt: true, fn: () => this.jobEnd8(j, { win: false }) }; },
    jobCrew8(j, more) { const who = SEVEN.indexOf(this.who8) >= 0 ? this.who8 : 'gefen'; return [who, j.who === who ? 'gefen' : j.who].concat(more || []).filter((q, i, a) => a.indexOf(q) === i); },
    // Hadar's: three stars at once, then nobody must see him. It lives in the open country (R, its wanted system R.WT)
    copsJob8(R, j) {
      let tt = 0, on = false, over = false; this.obj('c8_j_cops', [R.mode === 'car' ? 'c8_j_copsO' : 'c8_j_copsO2']); this.lines([0.3, ['hadar', 'c8_j_h1', { radio: true }]]);
      R.chal = { id: j.id, tick: (dt, W) => { if (over) return; if (!on) { if (R.mode === 'car' && (tt += dt) > 1.6) { on = true; tt = 0; this.obj('c8_j_cops', ['c8_j_copsO']); W.raise(3, null); if (!W.on) on = false; } return; } tt += dt; this.chip('jt', t('c8_j_time'), this.ltr(this.clock(tt)), '#ffc94a'); },
        lost: () => { if (over || !on) return; over = true; R.chal = null; this.chipDel('jt'); const b = this.base(), J = Object.assign({}, this.il8().jobs), q = Object.assign({ n: 0 }, J[j.id]), pay = this.jobPay8(j); b.cash += pay; this.baseSet(b); if (q.best === undefined || tt < q.best) q.best = Math.round(tt * 10) / 10; q.n++; J[j.id] = q; this.il8Set({ jobs: J }); this.big(t('c8_j_done'), '#ffd23f'); this.sfx('missionComplete'); this.toast2('c8_j_pay', { c: this.ltr(money(pay)) }, '#7dffb0'); this.obj(null); this.lines([1.0, ['hadar', 'c8_j_h2', { radio: true }]]); if (R.tune) R.tune(); } };
    }
  });

  /* ============================================================================================ what the drives share */
  const lineOf = (pa, a, b, d) => { const L = []; for (let s = a; s < b; s += d || 10) { const q = pa.at(Math.min(s, pa.len), {}); L.push([q.x, q.z]); } const q = pa.at(Math.min(b, pa.len), {}); L.push([q.x, q.z]); return L; };
  const atOf = (pa, s, lat) => { const q = pa.at(s, {}); return { x: q.x - Math.cos(q.h) * (lat || 0), z: q.z + Math.sin(q.h) * (lat || 0), h: q.h }; };
  const count = (me, run, go) => { const c = i => { if (run !== me.run) return; if (i < 3) { me.big(['3', '2', '1'][i], '#ffd23f'); me.sfx('beep'); me.at(me.k(0.9), () => c(i + 1)); } else { me.big(t('c7_go'), '#7dffb0'); me.sfx('checkpoint'); go(); } }; me.at(me.k(1.1), () => c(0)); };
  const talker = me => { const said = {}; return (id, list) => { if (said[id]) return false; said[id] = 1; me.lines(list); return true; }; };

  const RUN = {
    /* ------------------------------------------------------------------------------------ Yoav: four cars, a closed street, the sea on the left */
    race(j, W) {
      const run = this.run, H = this.H, pa = this.course8(j.id), il = this.il8(), crew = this.jobCrew8(j), say = talker(this), v = o => ['yoav', o, CARS[il.car].solo ? { radio: true } : {}], LEN = pa.end, low = H.q === 'low', q0 = pa.at(0, {}); this.dk = { gy: (x, z, y) => HIL.ground(x, z, y), y: HIL.ground(q0.x, q0.z) }; this.onLeave(() => { this.dk = null; });
      const BEND = [[120, 21, 2.6], [55, 23, 3.2], [22, 26, 4.1], [-30, 30, 5.2], [-90, 33, 6.6], [-1e9, 36, 8]];   // on a road that is all bends: how far a rival is ahead, its top speed, its grip (the three keep apart: one ahead, one beside, one behind the player)
      let ps = 34, live = false, over = false, tt = 0, place = 4, off = 0, crowdOn = true; const A = atOf(pa, 34, -1.7), qE = pa.at(LEN, {});
      const St = this.drive8({ car: il.car, at: A, speed: 0, to: { x: qE.x, z: qE.z, n: 'c8_j_fin' }, route: lineOf(pa, 26, Math.min(pa.len, LEN + 90), 10), crew, tick: (dt, c, RS) => tick(dt, c, RS) }); if (!St) return; const base = Object.assign({}, St.car.spec);
      const R = [['il_sport', '#b8231c', 42, 1.7, 1.0], ['il_hatch', '#e9ebec', 50, -1.7, 0.965], ['il_sport', '#1d4f8f', 58, 1.7, 1.03]].map((q, i) => { const p = this.racer(pa, { kind: q[0], color: q[1], s: q[2], lat: q[3], v: 0, seed: 11 + i, D: this.dk, mass: 1450, grip: 8.6 }); if (p) { p.k = q[4]; try { p.rig.setLights(true); } catch (e) {} } return p; }).filter(Boolean);
      const crowd = []; for (let i = 0; i < (low ? 5 : 12); i++) { const sd = i % 2 ? 1 : -1, s = 40 + i * 5.2, q = atOf(pa, s, sd * (4.9 + (i % 3) * 0.7)), rf = HIL.roofAt(q.x, q.z); if (rf === rf) continue; crowd.push(this.put('civ' + (40 + i), q.x, HIL.ground(q.x, q.z), q.z, q.h + sd * PI / 2 + (i % 5 - 2) * 0.12, ['cheer', 'phone', 'cheer', 'talk'][i % 4], 0.5)); }
      // the finish: two poles, a chequered band over the street
      { const T = H.T, q = pa.at(LEN, {}), y = HIL.ground(q.x, q.z), g = new T.Group(); g.position.set(q.x, y, q.z); g.rotation.y = q.h; const G = this.geo({ rough: 0.6 }); for (const s of [-1, 1]) G.cyl(0.09, 5.4, 0x2c3036, s * 5.2, 0, 0, 10); G.done(g); const tx = this.tex8('chq', 512, 64, (c, w, h) => { for (let x = 0; x < 32; x++) for (let k = 0; k < 4; k++) { c.fillStyle = (x + k) % 2 ? '#0d0d0f' : '#f1f1ee'; c.fillRect(x * 16, k * 16, 16, 16); } }); for (const s of [1, -1]) this.pic(10.4, 1.1, tx, 0, 4.8, s * 0.02, { ry: s > 0 ? 0 : PI, parent: g, lit: false }); this.own(g, W.scene); }
      this.park(true); this.obj(j.n, ['c8_j_raceO']); this.music('il_chase', 1.4); this.amb8(0.4, { night: 1, sea: 0.5, crowd: 0.7 }); this.btns([this.jobQuit8(j)], true); this.sfx('engineStart'); count(this, run, () => { live = true; this.park(false); this.sfx('tyreScreech', { duration: 1.2 }); this.sfx('crowdCheer'); say('go', [0.2, v('c8_j_r1')]); });
      const reset = () => { const s = Math.max(20, ps - 5), q = pa.at(s, {}); this.putOn(this.car(), pa, s, 0, 11, HIL.ground(q.x, q.z)); this.sfx('whoosh'); off = 0; };
      const finish = () => { if (over) return; over = true; const rows = [[t('c8_j_rPlace'), this.ltr(place + ' / ' + (R.length + 1))], [t('c8_j_rTime'), this.ltr(sec1(tt))]]; this.jobEnd8(j, place === 1 ? { win: true, score: tt, rows, here: true, say: v('c8_j_r4') } : { win: false, why: 'c8_j_f_place', rows }); };
      const tick = (dt, c, RS) => {
        if (this.failing || run !== this.run) return; this.dk.y = c.y; const q = pa.near(c.x, c.z, ps); if (q.d < 60) ps = q.s; if (RS.hp < 0.24) RS.hp = 0.24; const vf = Math.max(0, c.vf); if (live && !over) tt += dt;
        if (crowdOn) { this.rigsTick(dt); if (ps > 320) { crowdOn = false; for (const r of crowd) if (r) r.group.visible = false; } }
        if (RS.o.autoDrive) RS.limit = live ? this.paceAt(pa, ps, base.vmax, base.grip * 0.74) : 0; place = 1;
        for (const p of R) {
          const lead = p.s - ps, pr = ps / LEN; if (lead > 0) place++; let vT = live ? 33.5 * p.k * (lead > 120 ? 0.76 : lead > 55 ? 0.87 : lead > 22 ? 0.95 : lead < -90 ? 1.2 : lead < -30 ? 1.07 : 1) * (pr > 0.82 && lead > 4 ? 0.9 : 1) : 0; if (over || p.s > LEN + 40) vT = 0; if (j.bend && vT) { const o = [0, -52, -20][R.indexOf(p)], b = BEND.find(z => lead > z[0] + o), e = pr < 0.72 ? 1 : lead > 4 ? 0.8 : 0.9; vT = Math.min(b[1] * p.k * e, this.paceAt(pa, p.s, 44, b[2] * e)); } else vT = Math.min(vT, this.paceAt(pa, p.s, 44, 7.4));
          for (const o of R) if (o !== p) { const ds = o.s - p.s; if (Math.abs(ds) < 6.5 && Math.abs(o.lat - p.lat) < 2.1) p.latT += (p.lat >= o.lat ? 1 : -1) * dt * 4; if (ds > 0 && ds < 9 && Math.abs(o.lat - p.lat) < 1.8) vT = Math.min(vT, o.v + 1); } if (lead < 0 && lead > -16 && Math.abs(q.lat - p.lat) < 1.9) p.latT = q.lat > 0 ? -1.7 : 1.7; p.latT = clamp(p.latT, -1.85, 1.85);
          this.racerTick(p, dt, vT, 7.8); const im = this.bump(c, p, dt); if (im > 3) this.hurtCar((im - 3) * 0.003); const far = Math.abs(lead) > 340; if (p.rig.group.visible === far) p.rig.group.visible = !far;
        }
        if (live && !over) { const tn = HIL.roadAt(c.x, c.z, c.y + 1), e = tn ? HIL.edge(tn.e) : null; if (e && e.tunnel) say('tun', [v('c8_j_r2')]); if (place === 1 && ps > 700) say('first', [v('c8_j_r4')]); else if (place === 2 && ps > 1500) say('two', [v('c8_j_r3')]); if (ps > (j.r5at || LEN - 620)) say('end', [v(j.r5 || 'c8_j_r5')]); }
        this.chip('pos', t('c8_j_pos'), this.ltr(place + ' / ' + (R.length + 1)), place === 1 ? '#7dffb0' : '#ffd23f', 1 - (place - 1) / R.length); this.chip('jt', t('c8_j_left'), t('c7_m_km', { n: (Math.max(0, LEN - ps) / 1000).toFixed(1) }), '#ffc94a', clamp(ps / LEN, 0, 1)); this.carChip(false);
        if (live && !over && q.d > 24) { off += dt; if (off > 3) reset(); } else off = 0; if (ps > LEN && live) finish();
      };
      this.winFn = () => { for (const p of R) p.s = Math.min(p.s, LEN - 160); ps = LEN - 60; const q = pa.at(ps, {}); this.putOn(this.car(), pa, ps, 0, 24, HIL.ground(q.x, q.z)); }; this.info = () => ({ ps: Math.round(ps), len: Math.round(LEN), place, t: r0(tt), v: this.car() ? Math.round(this.car().vf) : 0, d: R.map(p => Math.round(p.s - ps)), over }); this.test = { R, pa, reset };
    },

    /* ------------------------------------------------------------------------------------ Dolev: it is only good while it is hot */
    food(j, W) {
      const run = this.run, il = this.il8(), solo = CARS[il.car].solo, crew = this.jobCrew8(j), say = talker(this), dv = (k, o) => ['dolev', k, Object.assign(solo ? { radio: true } : {}, o || {})], P = [[-1949.3, -8349.8], [-1489.8, -8643.1], [-1416.6, -9200.1]].map((q, i) => Object.assign(this.side8(q[0], q[1]), { i }));
      const street = p => { const q = HIL.nearest(p.px, p.pz, { maxCls: 6, r: 30 }), e = q ? HIL.edge(q.e) : null, n = e && e.name ? (LANG === 'he' ? e.name[0] : e.name[1] || e.name[0]) : ''; return n || t('c8_p_pardes'); }; for (const p of P) p.st = street(p);
      const st = this.side8(-2004, -9090), a = this.start8(st.px, st.pz, { x: P[0].px, z: P[0].pz }), PH = ['civ61', 'civ62', 'civ63']; let k = 0, T = 100, over = false, stay = 0, tt = 0, vp = 0, got = [], hits = 0, bt = 0; const goal = i => ({ x: P[i].px, z: P[i].pz, n: 'c8_j_cust' });
      const St = this.drive8({ car: il.car, at: { x: a.x, z: a.z, h: a.h }, speed: 0, to: goal(0), crew, free: true, tick: (dt, c, RS) => tick(dt, c, RS) }); if (!St) return; const tr = this.traffic8({ n: { high: 7, med: 5, low: 2 }[this.H.q], onHit: () => jolt(7) }), F = this.folk8(P.map((p, i) => ({ id: PH[i], x: p.x, z: p.z, h: p.h, pose: 'idle', r: 130 })));
      const jolt = n => { if (over || bt > 0) return; bt = 1.2; T = Math.max(0, T - n); hits++; this.chip('heat8', t('c8_j_heat'), this.ltr(Math.round(T) + '%'), '#ff5a4a', T / 100); if (!say('jolt', [dv('c8_j_d2', { bark: true })]) && hits % 3 === 0) this.say('dolev', 'c8_j_d2', { bark: true, radio: solo }); };
      const objs = () => { try { HHud.setObjective(t('c8_j_food'), P.map((p, i) => ({ t: t('c8_j_foodS', { n: i + 1, s: p.st }), done: i < k, cur: i === k }))); } catch (e) {} this.tipFit(); }; objs(); this.music('il_drive', 1.2); this.amb8(0.3, { birds: 0.3, village: 0.5 }); this.tipLine(t('c8_j_foodO')); this.at(7, () => { if (run === this.run && !over) this.tipLine(''); }); this.btns([this.jobQuit8(j)], true); say('a', [0.8, dv('c8_j_d1')]);
      const serve = () => { got.push(T); const hot = T > 45; this.sfx('cash', { vol: 0.7 }); this.pose(PH[k], 'cheer', 0.5); const id = PH[k]; this.at(1.6, () => { if (run === this.run) this.pose(id, 'idle'); }); this.lines([['neigh', hot ? 'c8_j_ty' : 'c8_j_ty2', { name: t('c8_j_cust') }], dv(k ? 'c8_j_d5' : 'c8_j_d4')]); k++; stay = 0; if (k >= P.length) { over = true; const avg = got.reduce((x, y) => x + y, 0) / got.length; this.at(1.4, () => { if (run === this.run) this.jobEnd8(j, { win: true, k: clamp(avg / 90, 0.25, 1.15), score: avg, here: true, rows: [[t('c8_j_rHeat'), this.ltr(Math.round(avg) + '%')], [t('c8_j_rTime'), this.ltr(sec1(tt))]], say: dv('c8_j_d6') }); }); return; } objs(); this.goal8(goal(k)); };
      const tick = (dt, c, RS) => {
        if (this.failing || run !== this.run) return; this.rigsTick(dt); tr.tick(dt, c); F.tick(dt, c.x, c.z); if (RS.hp < 0.24) RS.hp = 0.24; if (over) return; tt += dt; bt -= dt; const v = c.vf || 0; if (Math.abs(v - vp) > 4.2 && dt < 0.2) jolt(5); vp = v; if (RS.o.autoDrive) RS.limit = 14; T -= dt * 100 / 330; const p = P[k], d = hyp(c.x - p.px, c.z - p.pz);
        if (RS.o.autoDrive && d < 34) RS.limit = Math.max(0, (d - 5) * 0.42); this.label(0, this.toScreen(p.x, HIL.ground(p.x, p.z) + 2.6, p.z), t('c8_j_cust') + (d > 25 ? ' · ' + t('c7_m_m', { n: Math.round(d / 10) * 10 }) : ''), '#ffc94a'); if (d < 12 && Math.abs(v) < 1.9) { stay += dt; if (stay > 0.7) serve(); } else stay = 0;
        this.chip('heat8', t('c8_j_heat'), this.ltr(Math.max(0, Math.round(T)) + '%'), T > 60 ? '#ff8a3a' : T > 30 ? '#ffd23f' : '#9fd0ff', clamp(T / 100, 0, 1)); this.carChip(false); if (T < 38) say('luke', [dv('c8_j_d3')]); if (T <= 0) { over = true; this.jobEnd8(j, { win: false, why: 'c8_j_f_cold' }); }
      };
      this.winFn = () => { const c = this.car(), p = P[k]; if (over || !p) return; const q = HIL.nearest(p.px, p.pz, { maxCls: 6, r: 30 }); c.x = p.px; c.z = p.pz; c.y = q ? q.y : c.y; c.vx = c.vz = c.vf = 0; vp = 0; }; this.info = () => ({ k, T: Math.round(T), t: r0(tt), hits, d: P[k] ? Math.round(hyp(this.car().x - P[k].px, this.car().z - P[k].pz)) : 0, v: this.car() ? Math.round(this.car().vf) : 0, st: P.map(p => p.st), over }); this.test = { P, tr, jolt };
    },

    /* ------------------------------------------------------------------------------------ Ido: the jeep and the tracks between the fields */
    field(j, W) {
      const run = this.run, H = this.H, pa = this.course8('field'), LEN = pa.end, crew = this.jobCrew8(j), say = talker(this), N = 13, GP = []; for (let i = 1; i <= N; i++) GP.push({ s: LEN * i / N, done: 0 }); const A = atOf(pa, 8, 0), qE = pa.at(LEN, {});
      let ps = 8, live = false, over = false, left = 30, tt = 0, k = 0, off = 0, miss = 0, dustT = 0; const ADD = 15.5;
      const St = this.drive8({ car: 'jeep', at: A, speed: 0, to: { x: qE.x, z: qE.z, n: 'c8_j_fin' }, route: lineOf(pa, 4, Math.min(pa.len, LEN + 60), 8), crew, tick: (dt, c, RS) => tick(dt, c, RS) }); if (!St) return; try { HRide.goal(null); } catch (e) {}
      // two poles with flags for each gate; the next one glows
      const T3 = H.T, flag = (g, x, col) => { const G = this.geo({ rough: 0.7 }); G.cyl(0.045, 2.5, 0xb9b2a0, x, 0, 0, 8).box(0.62, 0.42, 0.03, col, x + (x > 0 ? 0.34 : -0.34), 2.02, 0).cyl(0.2, 0.06, 0x3a342c, x, 0, 0, 10); G.done(g); };
      GP.forEach((p, i) => { const q = pa.at(p.s, {}), g = new T3.Group(); g.position.set(q.x, HIL.ground(q.x, q.z), q.z); g.rotation.y = q.h; flag(g, 3.4, i === N - 1 ? 0x1a8a4a : 0xb8321c); flag(g, -3.4, i === N - 1 ? 0x1a8a4a : 0xb8321c); this.own(g, W.scene); p.x = q.x; p.z = q.z; p.g = g; }); const beam = this.cyl(1.2, 20, 0xffc94a, 0, 0, 0, { alpha: 0.15, emissive: 0xffc94a, glow: 0.7, seg: 16 }); beam.castShadow = false; const mark = () => { const p = GP[k]; beam.visible = !!p; if (p) beam.position.set(p.x, HIL.ground(p.x, p.z) + 10, p.z); }; mark();
      this.park(true); this.obj('c8_j_field', ['c8_j_fieldO']); this.music('il_drive', 1.5); this.amb8(0.35, { birds: 0.5, wind: 0.4 }); this.btns([this.jobQuit8(j)], true); count(this, run, () => { live = true; this.park(false); say('go', [0.4, ['ido', 'c8_j_i1']]); });
      const finish = () => { if (over) return; over = true; this.jobEnd8(j, { win: true, score: tt, here: false, rows: [[t('c8_j_rTime'), this.ltr(sec1(tt))], [t('c8_j_gate'), this.ltr((N - miss) + ' / ' + N)]], say: ['ido', 'c8_j_i5'] }); };
      const tick = (dt, c, RS) => {
        if (this.failing || run !== this.run) return; const q = pa.near(c.x, c.z, ps); if (q.d < 70) ps = q.s; if (RS.hp < 0.24) RS.hp = 0.24; if (RS.o.autoDrive) RS.limit = live ? this.paceAt(pa, ps, 19, 4.6) : 0; if (live && !over) { left -= dt; tt += dt; }
        const p = GP[k]; if (p && live && !over) { const d = hyp(c.x - p.x, c.z - p.z); this.label(0, this.toScreen(p.x, HIL.ground(p.x, p.z) + 3.4, p.z), this.ltr((k + 1) + ' / ' + N) + ' · ' + t('c7_m_m', { n: Math.round(d / 10) * 10 }), '#ffc94a'); if (ps > p.s - 1.5 && q.d < 40) { const ok = d < 7.5; if (ok) { left += ADD; this.sfx('checkpoint', { vol: 0.7 }); if (k === 4) say('nice', [['ido', 'c8_j_i2']]); } else { miss++; this.sfx('uiPop'); this.toast('c8_j_i3', '#ff8a7a'); if (say('miss', [['ido', 'c8_j_i3', { bark: true }]])) { } } k++; mark(); if (k === N - 2) say('near', [['ido', 'c8_j_i4']]); if (k >= N) { finish(); return; } } }
        dustT -= dt; if (Math.abs(c.vf) > 6 && dustT <= 0) { dustT = 0.09; const fx = Math.sin(c.h), fz = Math.cos(c.h); try { HLAKit.fx(this.scene).burst('dust', c.x - fx * 2 + (Math.random() - 0.5) * 1.6, c.y + 0.2, c.z - fz * 2, { n: 1, dir: [-fx * 0.4, 0.5, -fz * 0.4], spread: 0.4, speed: 1.6, size: 0.8, life: 1.3, color: 0xb59a72 }); } catch (e) {} }
        this.chip('jt', t('c8_j_time'), this.ltr(this.clock(Math.ceil(left))), left < 9 ? '#ff5a4a' : '#ffd23f', clamp(left / 60, 0, 1)); this.chip('pos', t('c8_j_gate'), this.ltr(k + ' / ' + N), '#7dffb0', k / N); this.carChip(false);
        if (live && !over && q.d > 40) { off += dt; if (off > 4) { const s = Math.max(6, ps - 4), m = pa.at(s, {}); this.putOn(c, pa, s, 0, 5); c.y = HIL.ground(m.x, m.z); off = 0; this.sfx('whoosh'); } } else off = 0; if (left <= 0 && !over && live) { over = true; this.jobEnd8(j, { win: false, why: 'c8_j_f_time', rows: [[t('c8_j_gate'), this.ltr(k + ' / ' + N)]] }); }
      };
      this.winFn = () => { const p = GP[k]; if (!p) return; const q = pa.at(p.s - 10, {}); this.putOn(this.car(), pa, p.s - 10, 0, 10); this.car().y = HIL.ground(q.x, q.z); ps = p.s - 10; }; this.info = () => ({ ps: Math.round(ps), len: Math.round(LEN), k, left: r0(left), t: r0(tt), miss, v: this.car() ? Math.round(this.car().vf) : 0, over }); this.test = { GP, pa };
    },

    /* ------------------------------------------------------------------------------------ Nehorai: 260 metres up, against the clock */
    climb(j, W) {
      const run = this.run, pa = this.course8('climb'), LEN = pa.end, il = this.il8(), solo = CARS[il.car].solo, crew = this.jobCrew8(j), say = talker(this), nv = k => ['nehorai', k, solo ? { radio: true } : {}], A = atOf(pa, 10, 1.4), qE = pa.at(LEN, {}); let ps = 10, live = false, over = false, left = Math.round(LEN / 20.5), tt = 0, off = 0, hits = 0;
      const St = this.drive8({ car: il.car, at: A, speed: 0, to: { x: qE.x, z: qE.z, n: 'c8_p_entry' }, route: lineOf(pa, 6, Math.min(pa.len, LEN + 22), 10), crew, tick: (dt, c, RS) => tick(dt, c, RS) }); if (!St) return; const base = St.car.spec, tr = this.traffic8({ n: { high: 4, med: 3, low: 2 }[this.H.q], onHit: () => { if (over || !live) return; hits++; left -= 5; this.toast2('c8_j_n4', {}, '#ff8a7a'); this.sfx('uiPop'); say('hit', [nv('c8_j_n4')]); } });
      this.park(true); this.obj('c8_j_climb', ['c8_j_climbO']); this.music('il_drive', 1.6); this.amb8(0.3, { wind: 0.5, birds: 0.2 }); this.btns([this.jobQuit8(j)], true); count(this, run, () => { live = true; this.park(false); say('go', [0.4, nv('c8_j_n1')]); });
      const tick = (dt, c, RS) => {
        if (this.failing || run !== this.run) return; const q = pa.near(c.x, c.z, ps); if (q.d < 70) ps = q.s; if (RS.hp < 0.24) RS.hp = 0.24; if (RS.o.autoDrive) RS.limit = live ? this.paceAt(pa, ps, 27, base.grip * 0.7) : 0; if (live) tr.tick(dt, c); if (live && !over) { left -= dt; tt += dt; if (ps > 760) say('b', [nv('c8_j_n2')]); if (ps > LEN * 0.62) say('v', [nv('c8_j_n3')]); }
        this.chip('jt', t('c8_j_time'), this.ltr(this.clock(Math.ceil(left))), left < 20 ? '#ff5a4a' : '#ffd23f', clamp(left / 280, 0, 1)); this.chip('pos', t('c8_j_left'), t('c7_m_km', { n: (Math.max(0, LEN - ps) / 1000).toFixed(1) }), '#7dffb0', clamp(ps / LEN, 0, 1)); this.carChip(false);
        if (live && !over && q.d > 40) { off += dt; if (off > 4) { const s = Math.max(6, ps - 4), m = pa.at(s, {}); this.putOn(c, pa, s, 1.2, 8); c.y = HIL.ground(m.x, m.z); off = 0; this.sfx('whoosh'); } } else off = 0;
        if (!over && ps > LEN - 6) { over = true; this.jobEnd8(j, { win: true, score: tt, here: true, rows: [[t('c8_j_rTime'), this.ltr(sec1(tt))], [t('c8_j_rHit'), this.ltr(String(hits))]], say: nv('c8_j_n5') }); } else if (!over && left <= 0) { over = true; this.jobEnd8(j, { win: false, why: 'c8_j_f_time' }); }
      };
      this.winFn = () => { const s = LEN - 50, q = pa.at(s, {}); this.putOn(this.car(), pa, s, 0, 15); this.car().y = HIL.ground(q.x, q.z); ps = s; }; this.info = () => ({ ps: Math.round(ps), len: Math.round(LEN), left: r0(left), t: r0(tt), hits, v: this.car() ? Math.round(this.car().vf) : 0, y: this.car() ? Math.round(this.car().y) : 0, over }); this.test = { pa, tr };
    },

    /* ------------------------------------------------------------------------------------ Erez: the courier through Hadera, an escort behind him */
    hunt(j, W) {
      const run = this.run, H = this.H, pa = this.course8(j.id), LEN = pa.end, il = this.il8(), car = CARS[il.car].solo ? 'corolla' : il.car, who = SEVEN.indexOf(this.who8) >= 0 ? this.who8 : 'gefen', guns = ['erez', 'ido', 'nehorai'].filter(q => q !== who).slice(0, 2), crew = [who].concat(guns), say = talker(this), A = atOf(pa, 14, 1.2), q0 = pa.at(14, {});
      this.dk = { gy: (x, z, y) => HIL.ground(x, z, y), y: HIL.ground(q0.x, q0.z) }; this.onLeave(() => { this.dk = null; }); let ps = 14, over = false, tt = 0, far = 0, lost = 0, stopT = 0, down = false, gunOff = false, near = false;
      const St = this.drive8({ car, at: A, speed: 10, to: null, route: lineOf(pa, 8, pa.len, 9), crew, tick: (dt, c, RS) => tick(dt, c, RS) }); if (!St) return; const tr = this.traffic8({ n: { high: 4, med: 3, low: 1 }[H.q] });
      const mk = (kind, color, s, hp, lat) => { const p = this.racer(pa, { kind, color, s, lat, v: 12, mass: 1500, seed: 8, D: this.dk, grip: 6.4 }); if (p) { p.hp = p.hp0 = hp; p.r = 1.9; p.foe = true; p.ft = 1; try { p.rig.setLights(true); } catch (e) {} } return p; }, K = mk('il_sport', '#111317', 112, 1150, -0.8); let E = mk('il_cross', '#15171b', 74, 330, 1.0), nE = 1, eT = 0; if (!K || !E) return;
      const boom = p => { p.dead = true; p.on = false; p.v = 0; try { HLAKit.fx(this.scene).explosion(p.x, p.y + 1, p.z, { r: 3.2, scorch: true }); } catch (e) {} this.sfx('explSmall', { x: p.x, y: p.y + 1, z: p.z }); try { if (p.rig.setWreck) p.rig.setWreck(true); } catch (e) {} };
      const G = this.guns({ driver: who, seats: [{ id: guns[0], dmg: 10, rate: 0.12, sfx: 'gunRifle' }, { id: guns[1], dmg: 30, rate: 0.62, sfx: 'shotSlam', pellets: 5, wide: 0.05 }], limit: 24, targets: () => [K, E].filter(p => !p.dead && !(p === K && down) && hyp(p.x - this.car().x, p.z - this.car().z) < 95), extra: () => [this.jobQuit8(j)], onKill: (p, by) => { if (p === E) { boom(E); say('esc' + nE, [['erez', 'c8_j_e2']]); } else stopK(); if (by) this.sfx('hitMarker'); } });
      const stopK = () => { if (down) return; down = true; K.hp = 0; try { K.rig.setDamage(0.85); } catch (e) {} this.sfx('tyreScreech', { x: K.x, y: K.y + 1, z: K.z, duration: 1.2 }); if (!gunOff) { gunOff = true; G.end(); const RS = HRide.debug(); if (RS && (this.T.bot || this.T.autoD)) RS.o.autoDrive = true; } this.btns([this.jobQuit8(j)], true); this.obj(j.n, [{ t: 'c8_j_huntO', done: true }, 'c8_j_huntO2']); this.lines([['erez', 'c8_j_e3']]); };
      const take = () => { if (over) return; over = true; this.sfx('zipBag'); this.jobEnd8(j, { win: true, score: tt, here: true, rows: [[t('c8_j_rTime'), this.ltr(sec1(tt))]], say: ['erez', 'c8_j_e5'] }); };
      this.obj(j.n, ['c8_j_huntO']); this.music('il_chase', 1.7); this.amb8(0.35, { night: 1 }); this.tip7(j.tip || 'c8_r_h', 7); say('go', [0.5, ['erez', 'c8_j_e1']]); if (this.T.botGun) this.at(3, () => { if (run === this.run && !gunOff) G.seat(guns[0]); });
      const tick = (dt, c, RS) => {
        if (this.failing || run !== this.run) return; this.dk.y = c.y; tt += dt; const q = pa.near(c.x, c.z, ps); if (q.d < 60) ps = Math.max(ps - 60, q.s); lost = q.d > 42 ? lost + dt : 0; const gap = K.s - ps; if (RS.o.autoDrive) RS.limit = down ? Math.max(0, Math.min(18, (hyp(c.x - K.x, c.z - K.z) - 7) * 0.4)) : Math.min(this.paceAt(pa, ps, 26, 5.4), Math.max(9, K.v + (gap - 34) * 0.3)); tr.tick(dt, c);
        if (lost > 1.4) { lost = -2.5; const a = Math.min(LEN - 5, ps + 160), m = pa.at(a, {}), L = this.way8({ x: c.x, z: c.z, h: c.h }, { x: m.x, z: m.z }); try { HRide.reroute(L.concat(lineOf(pa, a + 9, pa.len, 9))); } catch (e) { console.error(e); } }
        // the courier keeps a lead he can hold; the escort stays between
        const vK = down ? 0 : clamp(Math.max(9, c.vf) + (58 - gap) * 0.32, 9, 27.5); this.racerTick(K, dt, vK, down ? 3 : 6.5); if (down) { K.latT = clamp(K.lat + 1.2, -2.4, 2.4); if (Math.random() < dt * 9) { try { HLAKit.fx(this.scene).burst('smoke', K.x + Math.sin(K.h) * 1.7, K.y + 1, K.z + Math.cos(K.h) * 1.7, { n: 1, dir: [0, 1, 0], spread: 0.3, speed: 1.1, size: 0.7, life: 1.8, color: 0x3a3a3c }); } catch (e) {} } } else if (Math.random() < dt * 0.35) K.latT = (Math.random() - 0.5) * 2.6;
        // a second escort catches up from behind once the first one is gone
        if (E.dead && nE === 1 && !down && ps > 90 && (eT += dt) > 9) { const e2 = mk('il_sedan', '#1b1d22', Math.max(4, ps - 70), 330, 0.8); if (e2) { E = e2; E.v = Math.max(12, c.vf); nE = 2; say('two', [['erez', 'c8_j_e6', { bark: true }]]); } }
        if (!E.dead) { const ge = E.s - ps; this.racerTick(E, dt, down ? 0 : clamp(Math.max(8, c.vf) + ((nE > 1 ? -13 : 22) - ge) * 0.4, 8, 29), 6.8); if (Math.random() < dt * 0.3) E.latT = (Math.random() - 0.5) * 2.6; const im = this.bump(c, E, dt); if (im > 4) { E.hp -= im * 5; this.hurtCar((im - 4) * 0.003); if (E.hp <= 0) { boom(E); say('esc' + nE, [['erez', 'c8_j_e2']]); } } E.ft -= dt; if (E.ft <= 0 && hyp(E.x - c.x, E.z - c.z) < 60) { E.ft = 0.5 + Math.random() * 0.9; const hx = c.x + (Math.random() - 0.5) * 1.8, hy = c.y + 0.9, hz = c.z + (Math.random() - 0.5) * 2.4; try { const f = HLAKit.fx(this.scene); f.tracer(E.x, E.y + 1.2, E.z, hx, hy, hz, { color: 0xffb07a }); f.burst('spark', hx, hy, hz, { n: 2, speed: 3 }); } catch (e) {} this.sfx('gunRifle', { x: E.x, y: E.y + 1, z: E.z, intensity: 0.4 }); this.hurtCar(0.011); } }
        { const im = this.bump(c, K, dt); if (im > 4 && !down) { K.hp -= im * 5; this.hurtCar((im - 4) * 0.003); if (K.hp <= 0) stopK(); } } if (!gunOff) G.tick(dt, c, RS); const dK = hyp(K.x - c.x, K.z - c.z);
        this.label(0, dK > 12 ? this.toScreen(K.x, K.y + 2.6, K.z) : null, t('c8_j_cour') + ' · ' + t('c7_m_m', { n: Math.round(dK) }), '#ff8a7a'); this.chip('jt', t('c8_j_cour'), this.ltr(Math.max(0, Math.round(K.hp / K.hp0 * 100)) + '%'), '#ff5a4a', clamp(K.hp / K.hp0, 0, 1)); this.carChip(false);
        if (!down) { far = dK > 190 ? far + dt : 0; if (far > 2) say('far', [['erez', 'c8_j_e4', { bark: true }]]); if (!over && (far > 9 || K.s > LEN)) { over = true; this.jobEnd8(j, { win: false, why: 'c8_j_f_gone' }); return; } }
        else { const n = dK < 11 && Math.abs(c.vf) < 2.4; if (n !== near) { near = n; this.btns(n ? [{ id: 'bag', label: 'c8_b_bag', keys: ['KeyE'], fn: take }] : [this.jobQuit8(j)], true); } if (n && (this.T.bot || (stopT += dt) > 6)) take(); }
        if (RS.hp < 0.05 && !over) { over = true; this.jobEnd8(j, { win: false, why: 'c8_j_f_car' }); }
      };
      this.winFn = () => { if (!E.dead) boom(E); stopK(); const s = Math.max(20, K.s - 9), m = pa.at(s, {}); K.v = 0; this.putOn(this.car(), pa, s, -1, 0, HIL.ground(m.x, m.z)); ps = s; }; this.info = () => ({ ps: Math.round(ps), len: Math.round(LEN), gap: Math.round(K.s - ps), hp: Math.round(K.hp), e: E.dead ? 0 : Math.round(E.hp), down, seat: G.who, t: r0(tt), car: this.rideS ? Math.round(this.rideS.hp * 100) : 0, v: this.car() ? Math.round(this.car().vf) : 0, over }); this.test = { K, get E() { return E; }, G, pa, stopK };
    }
  };
  const r0 = v => Math.round(v * 10) / 10;
  S.RUN8 = RUN; S.COURSE8 = COURSE; S.KIT8J = { lineOf, atOf, count, talker, sec1, money };   // chapter 9 adds jobs of its own

  def8('h_job', 'il', function () { const j = JOBS.find(q => q.id === this.job8), h = S.HOME8.drive; return j ? { at: j.from || j.at, preset: TIMES[j.tm === undefined ? this.il8().tm : j.tm] } : { at: [h.x, h.z], preset: this.hour8() }; }, function () {
    const j = JOBS.find(q => q.id === this.job8); if (!j || !RUN[j.id]) { this.go('h_free'); return; } if (j.tm !== undefined) this.il8Set({ tm: j.tm }); const p = TIMES[this.il8().tm]; this.ended = true; this.skipFn = null; this.cine(false); this.rollOff8(); this.dropRigs(); this.clearProps(); const W = this.useMap(p, 0); if (!W) return; this.scene = W.scene; this.fadeIn(0.6);
    if (j.id !== 'food' && !j.own && !this.course8(j.id)) { console.error('HCrewStory8: no course for ' + j.id); this.job8 = null; this.go('h_free'); return; } RUN[j.id].call(this, j, W);
  });
})();
