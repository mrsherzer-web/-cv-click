/* Chapter 8 "BACK HOME", missions 3 and 4 (src/heist/crewstory8b.js). Mixed into HCrewStory7 (=== HCrewStory8).
   h_land     NO PLACE LIKE HOME: Ben Gurion, the next afternoon. The crew comes out with the suitcases, across the lane to the open car
              park beside the terminal; Gefen walks up to a vehicle and drives it (nothing starts without "Drive home")
   h_road     the drive home on the map's own roads, 73.5 km door to door: out of the airport, the highway, Route 6 north. On the highway -
              and only there - a button offers to cut the inter-city stretch; whoever wants to drives all of it
   h_north    from the last kilometre before the Iron interchange: Wadi Ara and the climb to Katzir. Always driven
   h_katzir   LIKE OLD TIMES: Katzir with no clock running. The house off HaMorag street (invented), a save, other clothes, the streets
   h_kroam    the same free time, after a load or a visit to the house
   h_dorwalk  the car stays on HaAsif, the path leads up to Mitzpe Dor
   h_dor      sunset at the lookout: the coffee kit, the chairs, Victor's message
   Everything on wheels here follows the player's own route (convoy8): nobody is teleported to Katzir ahead of him. */
(function () {
  'use strict';
  const S = window.HCrewStory7; if (!S || !S.def8 || !window.C7_TEXT) return;
  const { clamp, lerp } = S, PI = Math.PI, hyp = Math.hypot, def8 = S.def8, SEVEN = S.SEVEN8, PL = S.PL8, CARS = S.CARS8;
  const ang = (dx, dz) => Math.atan2(dx, dz), ease = k => k * k * (3 - 2 * k), wrap = a => { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; };

  C7_TEXT({
    c8_n_cab: ['נהג מונית', 'Taxi driver'],
    // mission 3: objectives, marks, hints
    c8_o3: ['אין כמו בבית', 'No place like home'], c8_o3a: ['לבחור רכב בחניה', 'Choose a vehicle in the car park'], c8_o3b: ['לנהוג הביתה, לקציר', 'Drive home to Katzir'],
    c8_o3c: ['לצאת מנתב״ג ולעלות על כביש 6 צפונה', 'Leave the airport and take Route 6 north'], c8_o3d: ['ואדי עארה, ואז העלייה לקציר', 'Wadi Ara, then the climb to Katzir'],
    c8_h_land: ['WASD הליכה · Shift ריצה · E ליד רכב', 'WASD walk · Shift run · E by a vehicle'], c8_h_landT: ['הג׳ויסטיק להליכה · ליד רכב מופיע כפתור', 'Stick to walk · a button appears by a vehicle'],
    c8_h_road: ['הקו הצהוב מוביל הביתה. אפשר גם לבחור דרך אחרת, והמסלול יתעדכן · M למפה', 'The yellow line leads home. Take another road if you like, the route follows · M for the map'],
    c8_h_way: ['הקו הצהוב מוביל ליעד. אפשר גם לבחור דרך אחרת, והמסלול יתעדכן · M למפה', 'The yellow line leads to the destination. Take another road if you like, the route follows · M for the map'],
    c8_h_wayT: ['הקו הצהוב מוביל ליעד. אפשר גם לבחור דרך אחרת, והמסלול יתעדכן', 'The yellow line leads to the destination. Take another road if you like, the route follows'],
    c8_h_roadT: ['הקו הצהוב מוביל הביתה. אפשר גם לבחור דרך אחרת, והמסלול יתעדכן', 'The yellow line leads home. Take another road if you like, the route follows'],
    c8_h_jump: ['אפשר לדלג על הכביש המהיר, או להמשיך לנהוג אותו עד הסוף', 'You can skip the highway, or drive all of it'],
    c8_b_drive: ['[E] — לנהוג: {n}', '[E] — Drive: {n}'], c8_b_driveT: ['לנהוג: {n}', 'Drive: {n}'], c8_3_yes: ['נוסעים הביתה', 'Drive home'], c8_3_no: ['רכב אחר', 'Another vehicle'],
    c8_b_jump: ['לדלג על הכביש המהיר · {k} ק״מ', 'Skip the highway · {k} km'], c8_t_north: ['מחלף עירון לפניכם. מפה כבר נוהגים עד הבית.', 'The Iron interchange is ahead. From here we drive all the way home.'],
    c8_h_road3: ['M פותח את המפה: לחיצה על קציר מציעה לדלג על הנסיעה או לנסוע בעצמכם. הקו הצהוב מוביל הביתה.', 'M opens the map: click Katzir to skip the drive or to drive it yourself. The yellow line leads home.'],
    c8_h_road3T: ['הקישו על המפה העגולה ואז על קציר: לדלג על הנסיעה או לנסוע בעצמכם. הקו הצהוב מוביל הביתה.', 'Tap the round map, then Katzir: skip the drive or drive it yourself. The yellow line leads home.'],
    c8_mk_pick: ['לחצו על קציר (או G): לדלג על הנסיעה או לנסוע בעצמכם', 'Click Katzir (or G): skip the drive or drive it yourself'], c8_mk_pickT: ['הקישו על קציר: לדלג על הנסיעה או לנסוע בעצמכם', 'Tap Katzir: skip the drive or drive it yourself'],
    c8_mk_ask: ['הדרך הביתה · עוד {d}', 'The way home · {d} to go'], c8_mk_skip: ['דלג על הנסיעה', 'Skip the drive'], c8_mk_skipS: ['ישר לכניסה לקציר, עם כל החבורה והרכבים', 'Straight to the entrance of Katzir, with the whole crew and the cars'],
    c8_mk_drive: ['סע בעצמך', 'Drive yourself'], c8_mk_driveS: ['מסלול GPS מסומן, וכל הנסיעה נשארת שלך', 'A GPS route is marked, and the whole drive stays yours'], c8_t_gps: ['מסלול GPS לקציר · {d}', 'GPS route to Katzir · {d}'],
    c8_l_skip: ['קציר', 'Katzir'], c8_l_skipS: ['דילגתם על הנסיעה: {k} ק״מ. ההגעה מתחילה עכשיו.', 'The drive was skipped: {k} km. The arrival starts now.'],
    c8_l_jump: ['כביש 6, צפונה', 'Route 6, north'], c8_l_jumpS: ['קוצר קטע בין־עירוני אחד: {k} ק״מ. כל השאר נוהגים.', 'One inter-city stretch is cut: {k} km. The rest is driven.'],
    c8_3_who: ['ברכב: {a}', 'In this one: {a}'], c8_3_cv: ['מאחור: {a}', 'Behind: {a}'], c8_3_alone: ['ברכב: רק גפן', 'In this one: Gefen alone'],
    c8_vd_corolla: ['המשפחתית הקלאסית. יציבה וסלחנית.', 'The classic family car. Steady and forgiving.'], c8_vd_niro: ['של יואב. בקשה אחת: בלי שריטות.', "Yoav's. One request: no scratches."],
    c8_vd_ford: ['של עידו. כבד וחזק, לא אוהב סיבובים חדים.', "Ido's. Heavy and strong, not fond of sharp bends."], c8_vd_mazda: ['נמוכה וזריזה. המהירה מבין המכוניות.', 'Low and quick. The fastest of the cars.'],
    c8_vd_bike: ['מקום אחד. כל השאר נוסעים מאחור.', 'One seat. Everybody else rides behind.'], c8_vd_jeep: ['גבוה ורך. מרגיש טוב גם מחוץ לכביש.', 'Tall and soft. At ease off the road too.'],
    c8_sg_exit: ['יציאה', 'EXIT'], c8_sg_park: ['חניון חורש', 'HORESH CAR PARK'],
    // bridge lines of mission 3 (said over play)
    c8_3_cab: ['נו, זוזו כבר! כל היום יש לי בשבילכם?! יא מכת מדינה!', 'Move it already! You think I have all day for you?! What a plague!'],
    c8_3_y1: ['הנירו שלי. אין עליה, תראו כמה אבק.', 'My Niro. Nothing like her, look at that dust.'], c8_3_i1: ['הטנדר חיכה לי. נאמן יותר מכולכם.', 'The pickup waited for me. More loyal than all of you.'],
    c8_3_y2: ['אנחנו מאחוריך. אל תטוס.', 'We are behind you. Do not fly.'], c8_3_n2: ['תראו, שלטים בעברית. אני מבין הכול!', 'Look, signs in Hebrew. I understand all of it!'],
    c8_3_d3: ['בצומת הראשון עם שווארמה עוצרים.', 'First junction with shawarma, we stop.'], c8_3_g1: ['קודם הביתה. אחר כך שווארמה.', 'Home first. Shawarma after.'],
    c8_3_h2: ['יואב שר עם הרדיו. תצילו אותי.', 'Yoav is singing with the radio. Save me.'], c8_3_i2: ['הטנדר שותה סולר כמו גמל אחרי מדבר.', 'The pickup drinks diesel like a camel after the desert.'],
    c8_3_e1: ['כביש 6. פעם זה היה נראה לי הדרך הכי ארוכה בעולם.', 'Route 6. It used to feel like the longest road in the world.'], c8_3_g2: ['מפה אני יכול לנהוג בעיניים עצומות.', 'From here I could drive with my eyes closed.'],
    c8_3_h3: ['רק אל תנסה.', 'Just do not try it.'], c8_3_g3: ['ואדי עארה. עוד מעט הפנייה לקציר.', 'Wadi Ara. The turn to Katzir is close.'], c8_3_y3: ['אני רואה את ההר. חבר׳ה, אני רואה את ההר!', 'I can see the hill. Guys, I can see the hill!'],
    c8_3_i3: ['העלייה. אם הטנדר מת לי פה, אני הולך ברגל.', 'The climb. If the pickup dies on me here, I am walking.'], c8_3_d4: ['האוזניים נסתמו לי. סימן שהגענו.', 'My ears just popped. That means we are home.'],
    c8_3_r1: ['פעם ראשונה שאנחנו נוהגים ואף אחד לא רודף אחרינו.', 'First time we are driving and nobody is chasing us.'], c8_3_r2: ['תהנה מזה. לא יחזיק הרבה.', 'Enjoy it. It will not last.'],
    c8_3_r3: ['מישהו זוכר איפה המפתח של הבית?', 'Does anybody remember where the house key is?'], c8_3_r4: ['מתחת לעציץ. כמו תמיד.', 'Under the flowerpot. As always.'],
    c8_3_r5: ['באמריקה על כביש כזה היו חמישה נתיבים.', 'In America a road like this would have five lanes.'], c8_3_r6: ['ואף אחד מהם לא מוביל לחומוס טוב.', 'And not one of them leads to good hummus.'],
    c8_3_r7: ['שמתם לב שאף אחד לא מאותת?', 'Notice how nobody signals?'], c8_3_r8: ['לאותת פה זה למסור מידע לאויב.', 'Signalling here is giving information to the enemy.'],
    c8_3_r9: ['אני כבר מריח את השדות.', 'I can smell the fields already.'], c8_3_r10: ['זה הנעליים שלך, דולב.', 'That is your shoes, Dolev.'],
    c8_3_r11: ['עוד מעט ואדי עארה. תגידו שלום לכביש הישר.', 'Wadi Ara soon. Say goodbye to the straight road.'], c8_3_r12: ['סוף סוף סיבובים.', 'Bends at last.'],
    c8_3_r13: ['שקט פה. שקט מדי.', 'It is quiet here. Too quiet.'], c8_3_r14: ['תן לשקט לנהוג קצת, אחי.', 'Let the quiet drive for a while, bro.'],
    c8_3_f1: ['הרכב גמור', 'The car is finished'], c8_3_f1s: ['לא ככה חוזרים הביתה.', 'This is not how you come home.']
  });
  if (S.CHS && S.CHS[8] && S.CHS[8].EXTRA) S.CHS[8].EXTRA.cabbie = ['c8_n_cab', '#ffe08a'];

  /* ============================================================================================ Ben Gurion: the open car park beside the terminal
     A = the west end of one of its aisles, d = along the aisle (ESE), n = to its north side. Both come from the mapped aisle itself. */
  const AIR = { A: [-11965, 43800], d: [0.856, 0.517], n: [0.517, -0.856], go: [-11955, 43825] };
  const ap = (s, o) => [AIR.A[0] + AIR.d[0] * s + AIR.n[0] * o, AIR.A[1] + AIR.d[1] * s + AIR.n[1] * o], bay = (k, sd, e) => ap(-3.45 + k * 3.1 + (e || 0), sd * 5.05), HD = ang(AIR.d[0], AIR.d[1]), HN = ang(-AIR.n[0], -AIR.n[1]);   // heading along the aisle; a car's nose out of a north bay
  const LOT = ['corolla', 'niro', 'ford', 'mazda', 'bike', 'jeep'];                                                                          // the bays, west to east
  // who rides where, for each choice: me = with the player (he drives), cv = the vehicles behind him
  const RIDE = {
    corolla: { me: ['gefen', 'erez', 'nehorai', 'dolev'], cv: [{ car: 'niro', crew: ['yoav', 'hadar'] }, { car: 'ford', crew: ['ido'] }] },
    mazda: { me: ['gefen', 'erez', 'nehorai', 'dolev'], cv: [{ car: 'niro', crew: ['yoav', 'hadar'] }, { car: 'ford', crew: ['ido'] }] },
    jeep: { me: ['gefen', 'erez', 'nehorai', 'dolev'], cv: [{ car: 'niro', crew: ['yoav', 'hadar'] }, { car: 'ford', crew: ['ido'] }] },
    niro: { me: ['gefen', 'yoav', 'nehorai', 'dolev'], cv: [{ car: 'ford', crew: ['ido', 'erez'] }, { car: 'corolla', crew: ['hadar'] }] },
    ford: { me: ['gefen', 'ido'], cv: [{ car: 'niro', crew: ['yoav', 'hadar', 'nehorai', 'dolev'] }, { car: 'corolla', crew: ['erez'] }] },
    bike: { me: ['gefen'], cv: [{ car: 'niro', crew: ['yoav', 'hadar', 'dolev'] }, { car: 'ford', crew: ['ido', 'erez'] }, { car: 'corolla', crew: ['nehorai'] }] }
  };
  S.RIDE8 = RIDE; S.LOT8 = LOT; S.AIR8 = { ap, bay, HN, HD, A: AIR.A, go: AIR.go, lot(W) { return lot8.call(this, W, true); } };
  PL.air.at = AIR.go.slice(); PL.air.lot = [AIR.A[0], AIR.A[1]];

  Object.assign(S, {
    // a flat piece of ground cover that lies on the land: w along `ry`, d across; the picture is drawn once for the whole piece
    pad8(cx, cz, ry, w, d, tex, o) {
      o = o || {}; const T = this.H.T, st = o.step || 2.5, nx = Math.max(1, Math.round(w / st)), nz = Math.max(1, Math.round(d / st)), g = new T.PlaneGeometry(w, d, nx, nz); g.rotateX(-PI / 2); const P = g.attributes.position, c = Math.cos(ry), s = Math.sin(ry), up = o.up === undefined ? 0.03 : o.up;
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), wx = cx + x * c + z * s, wz = cz - x * s + z * c; P.setXYZ(i, wx, HIL.ground(wx, wz) + up, wz); } g.computeVertexNormals();
      const m = new T.Mesh(g, this.mat(o.color === undefined ? 0xffffff : o.color, { map: tex || null, rough: o.rough || 0.95 })); m.material.polygonOffset = true; m.material.polygonOffsetFactor = -2; m.material.polygonOffsetUnits = -2; m.userData.c7 = true; m.receiveShadow = true; if (o.alpha) { m.material.transparent = true; m.material.depthWrite = false; } if (o.parent) o.parent.add(m); else this.own(m); return m;
    },
    // whatever walks or stands on open land keeps its feet on it
    onLand8(ids) { for (const id of ids) { const r = this.rigs && this.rigs[id]; if (r && r.group.parent === this.scene && r.group.visible) { const p = r.group.position, y = HIL.ground(p.x, p.z, p.y + 1); if (isFinite(y)) p.y = y; } } },
    // a suitcase that rolls behind somebody: upright when he stands, tipped towards him when he walks
    roll8(id, color, big, side) { const b = this.bag8(0, 0, 0, 0, color, big); b.rotation.order = 'YXZ'; const q = { id, b, k: 0, s: side || 1, x: 0, z: 0, first: true }; (this._roll || (this._roll = [])).push(q); return q; },
    rolls8(dt) {
      for (const q of this._roll || []) {
        const r = this.rigs && this.rigs[q.id]; if (!r || !r.group.parent) { q.b.visible = false; continue; } const g = r.group, h = g.rotation.y, sx = Math.sin(h), sz = Math.cos(h), mv = hyp(g.position.x - q.x, g.position.z - q.z) > 0.25 * dt && !q.first; q.first = false; q.x = g.position.x; q.z = g.position.z;
        q.k += ((mv ? 1 : 0) - q.k) * Math.min(1, dt * 7); const bk = lerp(0.02, 0.62, q.k), sd = lerp(0.46, 0.3, q.k) * q.s; q.b.visible = g.visible; q.b.position.set(q.x - sx * bk - sz * sd, g.position.y + 0.005, q.z - sz * bk + sx * sd); q.b.rotation.set(q.k * 0.6, h, 0);
      }
    },
    rollOff8() { this._roll = null; },
    // a colour as it is seen (sRGB) for the props of a daylight scene: the engine's materials take their numbers as light
    lin8(h) { return new this.H.T.Color(h).convertSRGBToLinear().getHex(); },
    // other people's parked cars: one low model drawn many times. list: [[x, z, h, colour?], ...]; o: { solid } -> { list, hit(x, z, r) }
    parked8(list, o) {
      o = o || {}; const T = this.H.T, W = this.world(), pos = [], col = [], tri = (a, b, c, k) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) col.push(k[0], k[1], k[2]); }, quad = (a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k); };
      const hexa = (x0, x1, z0, z1, y0, y1, ix, z0t, z1t, k, kt) => { const a = [x0, y0, z0], b = [x1, y0, z0], c = [x1, y0, z1], d = [x0, y0, z1], e = [x0 + ix, y1, z0t], f = [x1 - ix, y1, z0t], g = [x1 - ix, y1, z1t], h = [x0 + ix, y1, z1t]; quad(e, h, g, f, kt || k); quad(d, c, g, h, k); quad(b, a, e, f, k); quad(a, d, h, e, k); quad(c, b, f, g, k); };
      const B = [1, 1, 1], GL = [0.035, 0.045, 0.06], TY = [0.012, 0.012, 0.014], DK = [0.05, 0.05, 0.055], RD = [0.45, 0.02, 0.02], LT = [1.1, 1.1, 1];
      hexa(-0.86, 0.86, -2.12, 2.12, 0.3, 0.62, 0, -2.16, 2.16, B); hexa(-0.86, 0.86, -2.16, 2.16, 0.62, 0.9, 0.07, -2.08, 1.98, B); hexa(-0.79, 0.79, -1.72, 0.98, 0.9, 1.4, 0.16, -1.12, 0.22, GL, B); hexa(-0.84, 0.84, -2.2, 2.2, 0.24, 0.32, 0, -2.18, 2.18, DK);
      for (const sx of [-1, 1]) { for (const z of [-1.32, 1.34]) { const x = sx * 0.8, n = 8; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, b = (i + 1) / n * PI * 2, R = 0.32, p = (q, w) => [x + w, 0.32 + Math.cos(q) * R, z + Math.sin(q) * R]; quad(p(a, -0.1), p(b, -0.1), p(b, 0.1), p(a, 0.1), TY); if (sx > 0) tri([x + 0.1, 0.32, z], p(a, 0.1), p(b, 0.1), DK); else tri([x - 0.1, 0.32, z], p(b, -0.1), p(a, -0.1), DK); } } hexa(sx * 0.62 - 0.17, sx * 0.62 + 0.17, 2.1, 2.17, 0.62, 0.76, 0, 2.08, 2.15, LT); hexa(sx * 0.64 - 0.16, sx * 0.64 + 0.16, -2.19, -2.1, 0.66, 0.8, 0, -2.17, -2.08, RD); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      const im = new T.InstancedMesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.25, side: T.DoubleSide }), list.length), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), V = new T.Vector3(), S1 = new T.Vector3(1, 1, 1), C = new T.Color(), PAL = ['#e4e6e8', '#c4c8cc', '#8d9196', '#26282c', '#f2f2ee', '#5a6066', '#7c1a1e', '#2c4468', '#d9d4c6', '#3b3e44'], L = [];
      list.forEach((q, i) => { const s = Math.sin(q[2]), c = Math.cos(q[2]), y = (f, l) => W.ground(q[0] + s * f + c * l, q[1] + c * f - s * l), yf = y(1.34, 0), yb = y(-1.32, 0), yl = y(0, 0.8), yr = y(0, -0.8); E.set(-Math.atan2(yf - yb, 2.66), q[2], Math.atan2(yl - yr, 1.6)); Q.setFromEuler(E); V.set(q[0], (yf + yb) / 2, q[1]); M.compose(V, Q, S1); im.setMatrixAt(i, M); C.set(q[3] || PAL[(i * 7 + (list.length % 5)) % PAL.length]).convertSRGBToLinear(); im.setColorAt(i, C); L.push({ x: q[0], z: q[1], h: q[2], s, c });
        if (o.solid) { const ex = Math.abs(s) * 2.1 + Math.abs(c) * 0.85, ez = Math.abs(c) * 2.1 + Math.abs(s) * 0.85; this.wall(q[0] - ex, q[1] - ez, q[0] + ex, q[1] + ez, V.y + 1.4, 'car'); } });
      im.frustumCulled = false; im.castShadow = this.H.q !== 'low'; im.receiveShadow = true; im.userData.c7 = true; this.own(im);
      return { list: L, mesh: im, hit: (x, z, r) => { for (const q of L) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.s + dz * q.c) < 2.16 + r && Math.abs(dx * q.c - dz * q.s) < 0.86 + r) return true; } return false; } };
    },
    // the story goes on without a cut, and this is where a retry starts from now on
    mark8(cp, key) { if (this.save && this.save.cp !== cp) { this.cp = cp; this.save.cp = cp; this.persist(); this.sfx('checkpoint', { vol: 0.7 }); if (key) this.toast(key, '#7dffb0'); } },
    names8(ids) { return ids.map(id => this.nameOf(id)).join(' · '); },
    // where the crew goes when the player is in `car`
    ride8(car) { return RIDE[car] || RIDE.corolla; }
  });

  /* ============================================================================================ MISSION 3: Ben Gurion */
  // the lot: asphalt bays on both sides of the aisle, the walkway's end with its canopy and signs, a zebra across the lane, parked cars
  function lot8(W, road) {   // road: only the asphalt and the parked cars (solid), for the drive out of it
    const S = this, G = this.geo(), M = this.geo({ metal: 0.55, rough: 0.4 }), low = this.H.q === 'low';
    const bays = (off, flip) => this.tex(1024, 192, (c, w, h) => {
      c.fillStyle = '#4b4d50'; c.fillRect(0, 0, w, h); let s = 11 + off; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 1500; i++) { c.fillStyle = 'rgba(' + (rnd() < 0.5 ? '20,20,22' : '150,150,150') + ',' + (rnd() * 0.12) + ')'; c.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2); }
      for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(18,18,20,' + (0.1 + rnd() * 0.16) + ')'; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 14, 4 + rnd() * 6, rnd(), 0, 7); c.fill(); }
      c.fillStyle = '#e8e8e4'; const px = w / 62, y0 = flip ? h * 0.5 : 0; for (let x = 0; x <= 62; x += 3.1) c.fillRect(Math.round(x * px) - 1, 0, 3, h); c.fillRect(0, h / 2 - 1, w, 3); if (y0 < 0) c.fillRect(0, y0, w, 1);
    });
    const BT = {}; for (const o of low ? [8.5, -8.5] : [8.5, -8.5, 25.3, -25.3]) { const p = ap(26, o), f = o < 0 ? 1 : 0; this.pad8(p[0], p[1], HD - PI / 2, 62, 11.6, BT[f] || (BT[f] = bays(f ? -1 : 1, !!f)), low ? { step: 5 } : null); }
    if (road) { const L = []; let r = 9; const rn = () => (r = (r * 16807) % 2147483647) / 2147483647; for (const o of [-22.3, -28.3, 22.3, 28.3, -11.4, 11.4]) for (let k = 0; k < 19; k++) { if (rn() < (low ? 0.72 : Math.abs(o) < 12 ? 0.6 : 0.42) || (o === 11.4 && k > 4 && k < 13)) continue; const p = ap(-3.45 + k * 3.1, o); L.push([p[0], p[1], (rn() < 0.5 ? HN : HN + PI) + (rn() - 0.5) * 0.06]); } this.parked8(L, { solid: true }); return null; }
    { const L = []; let r = 5; const rn = () => (r = (r * 16807) % 2147483647) / 2147483647; for (const o of [-22.3, -28.3, 22.3, 28.3, -11.4]) for (let k = 0; k < 19; k++) { if (rn() < (low ? 0.72 : 0.42)) continue; if (o === -11.4 && k < 3) continue; const p = ap(-3.45 + k * 3.1, o); L.push([p[0], p[1], (rn() < 0.5 ? HN : HN + PI) + (rn() - 0.5) * 0.06]); } this.parked8(L); }
    // the walkway's end, 24 m before the aisle: a canopy on posts, glass sides, the signs over it
    const P = ap(-25, 0), y = W.ground(P[0], P[1]), f = (s, o) => ap(-25 + s, o), ry = HD - PI / 2;   // boxes built along the aisle: w runs with d
    const bx = (g, w, h, d, c, s, yy, o) => { const p = f(s, o); g.box(w, h, d, c, p[0], y + yy, p[1], ry); };
    bx(G, 11, 0.12, 5.4, 0x9a9890, -3.2, 0.02, 0); bx(M, 11.6, 0.22, 6.2, 0xd8dcde, -3.2, 3.35, 0); bx(M, 11.7, 0.34, 0.12, 0x2a5f9e, -3.2, 3.28, 3.12); bx(M, 11.7, 0.34, 0.12, 0x2a5f9e, -3.2, 3.28, -3.12);
    for (const s of [-8.4, -5, -1.4, 2]) for (const o of [-2.8, 2.8]) bx(M, 0.16, 3.3, 0.16, 0xb8bdc0, s, 0.05, o); bx(G, 0.3, 3.4, 5.7, 0x767a7c, -8.7, 0.05, 0);
    const gl = (w, h, d, s, yy, o) => { const p = f(s, o); return this.box(w, h, d, 0x9fc4d8, p[0], y + yy, p[1], { ry, rough: 0.12, metal: 0.35, alpha: 0.34, shadow: false }); };
    gl(9.6, 2.5, 0.05, -3.6, 0.5, -2.82); gl(9.6, 2.5, 0.05, -3.6, 0.5, 2.82);
    const ds = f(-8.5, 0); this.box(0.1, 2.7, 3.6, 0x1b2530, ds[0], y + 0.06, ds[1], { ry, rough: 0.1, metal: 0.5, shadow: false }); { const p = f(-8.42, 0); M.box(0.12, 2.8, 0.08, 0xb8bdc0, p[0], y + 0.06, p[1], ry); }
    // signs: exit and the car park's own name, white on blue, both languages
    const sgn = this.tex(1024, 128, (c, w, h) => { c.fillStyle = '#17508f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(7, 7, w - 14, h - 14); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = '700 62px Heebo, Rubik, Arial, sans-serif'; c.fillText(I18N.he.c8_sg_exit + '  ·  ' + I18N.he.c8_sg_park, w * 0.5, h * 0.36); c.font = '600 34px Rubik, Arial, sans-serif'; c.fillText('EXIT  ·  HORESH CAR PARK', w * 0.5, h * 0.76); });
    { const p = f(2.72, 0); this.box(0.14, 0.86, 6.1, 0x17508f, p[0], y + 3.36, p[1], { ry, shadow: false }); const q = f(2.81, 0); this.pic(6.0, 0.78, sgn, q[0], y + 3.79, q[1], { ry: HD, lit: false }); }
    // the zebra over the lane, trolleys, bollards, a bin
    for (let i = -3; i <= 3; i++) { const p = ap(-12.7 + i * 0.05, i * 1.05); const yy = W.ground(p[0], p[1]); G.box(3.4, 0.03, 0.5, 0xeceae2, p[0], yy + 0.012, p[1], ry); }
    for (const o of [-3.6, 3.6]) for (const s of [-16.4, -9.4]) { const p = ap(s, o); G.cyl(0.09, 0.8, 0xe8b820, p[0], W.ground(p[0], p[1]) - 0.05, p[1], 8); }
    for (let i = 0; i < (low ? 2 : 4); i++) { const p = f(0.6 - i * 0.55, 3.7), yy = W.ground(p[0], p[1]); M.box(0.06, 0.9, 0.5, 0xa8b0b6, p[0], yy + 0.12, p[1], ry).box(0.85, 0.05, 0.5, 0xa8b0b6, p[0] + AIR.d[0] * 0.4, yy + 0.16, p[1] + AIR.d[1] * 0.4, ry).box(0.05, 0.05, 0.54, 0x2a5f9e, p[0], yy + 1.02, p[1], ry); }
    { const p = f(1.8, -3.7); G.cyl(0.26, 0.9, 0x3a4a44, p[0], W.ground(p[0], p[1]), p[1], 12); }
    G.done(); M.done();
    // other people's cars, across the aisle and at its far end
    const C = [['il_hatch', '#d8dade', 3, -1], ['il_cross', '#2a2d33', 5, -1], ['il_sedan', '#7a1f24', 8, -1], ['il_van', '#eef0f1', 10, -1], ['il_sedan', '#b8b0a0', 13, 1], ['il_cross', '#8f959b', 14, 1], ['il_hatch', '#3a5a8a', 14, -1], ['il_pickup', '#8a8d90', 16, 1]];
    C.slice(0, low || Input.touchMode ? 3 : this.H.q === 'med' ? 5 : 8).forEach((q, i) => { const p = bay(q[2], q[3]); this.veh(q[0], q[1], p[0], p[1], q[3] > 0 ? HN : HN + PI, { seed: 20 + i, lights: false }); });
    return { P, y };
  }

  def8('h_land', 'il', { at: AIR.A, preset: 'noon' }, function () {
    const run = this.run, W = this.useMap('noon', 0), B = this.T.bot; if (!W) return; this.rollOff8(); this.dropRigs(); this.clearProps();
    const he = LANG === 'he', set = lot8.call(this, W), P = ap(-25, 0); this.focus.x = AIR.A[0]; this.focus.z = AIR.A[1]; this.focus.y = set.y;
    this.cine(true); this.music('il_home', 1); this.amb8(0.35, { airfield: 0.6 }); this.fadeIn(0.9); this.card8(3, 4.4); this.onLeave(() => this.rollOff8());
    // the six vehicles, noses out
    const lot = [], stand = (id, k, e, rig, twin) => { const p = bay(k, 1, e), y = W.ground(p[0], p[1]); if (rig) { rig.group.position.set(p[0], y, p[1]); rig.group.rotation.y = HN; W.scene.add(rig.group); this.props.push(rig); try { rig.setLights(false); } catch (e2) {} } lot.push({ id, name: t(CARS[id].n), x: p[0], z: p[1], y, hl: id === 'bike' ? 1.15 : id === 'ford' ? 2.75 : 2.35, hw: id === 'bike' ? 0.45 : 1.0, twin: !!twin }); };
    LOT.forEach((id, i) => stand(id, 6 + i, id === 'bike' ? -0.75 : 0, this.car8(id).rig)); { let r2 = null; try { r2 = HLAKit.vehicle('il_bike', { color: '#8a1c1c', seed: 4, lights: true }); r2._own = true; } catch (e) { console.error(e); } if (r2) stand('bike', 10, 0.75, r2, true); }   // two motorcycles share a bay
    // the crew: out of the walkway in twos, each with a suitcase, over the zebra, to the cars
    const WALK = { yoav: [-21.5, 1.1, 18.6, 1.55, 0x2c477c, 1], ido: [-22.6, -1.0, 21.9, 1.5, 0x6a5a44, 1], hadar: [-24.6, 0.9, 16.6, -1.2, 0x8e2a4c, 1], erez: [-24.2, -0.7, 12.4, 0.5, 0x34383e, 1], nehorai: [-26.6, 1.0, 26.6, -1.3, 0x5c626a, 0], dolev: [-27.0, -0.8, 28.4, -0.7, 0x3c6a4a, 1] };
    const G0 = ap(-22.9, 0.1), sp = this.T.fast ? 5 : 1; let ctl = false;
    for (const id of Object.keys(WALK)) { const v = WALK[id], p = ap(v[0], v[1]), q = ap(v[2], v[3]); this.place(id, p[0], W.ground(p[0], p[1]), p[1], HD, 'idle'); const r = this.rig(id); if (r && r.c7) r.c7.was = 'idle'; this.roll8(id, this.lin8(v[4]), v[5], id === 'ido' || id === 'erez' ? -1 : 1); this.walkTo(id, q[0], q[1], hyp(q[0] - p[0], q[1] - p[1]) / 1.45, 'walk', () => { const g = this.rig(id); if (!g) return; const to = id === 'yoav' ? ap(18.6, 6) : id === 'ido' ? ap(21.9, 6) : ap(14, 0); g.group.rotation.y = ang(to[0] - q[0], to[1] - q[1]); this.pose(id, { yoav: 'crossed', ido: 'idle', hadar: 'crossed', erez: 'phone', nehorai: 'talk', dolev: 'talk' }[id], id === 'nehorai' ? 0.6 : id === 'dolev' ? 1 : 0.2); }); }
    // the player's Gefen walks the first steps by himself, behind the first two
    this.place('gefen', G0[0], W.ground(G0[0], G0[1]), G0[1], HD, 'walk'); this.roll8('gefen', this.lin8(0x26282e), 1, 1);
    // the taxi that has to wait for all of them
    const dA = [-0.695, 0.719], tx = { x: -11970.7, z: 43788.1, v: 0, on: true, i: 0, h: ang(dA[0], dA[1]) }, cab = this.ilTaxi(); cab.group.position.set(tx.x, W.ground(tx.x, tx.z), tx.z); cab.group.rotation.y = tx.h; W.scene.add(cab.group); this.props.push(cab);
    const LANE = [[-11970.7, 43788.1], [-11990, 43808], [-12013, 43848], [-12055, 43915]]; let cabGo = false, key = '', near = null, pan = false, busy = false, w = null, bt = 0, lt = 0, tA = 0;
    const solid = (x, z) => { for (const c of lot) { const dx = x - c.x, dz = z - c.z, f = dx * Math.sin(HN) + dz * Math.cos(HN), l = dx * Math.cos(HN) - dz * Math.sin(HN); if (Math.abs(f) < c.hl + 0.3 && Math.abs(l) < c.hw + 0.3) return true; } for (const id of Object.keys(WALK)) { const r = this.rigs && this.rigs[id]; if (r && hyp(r.group.position.x - x, r.group.position.z - z) < 0.42) return true; } const s = (x - AIR.A[0]) * AIR.d[0] + (z - AIR.A[1]) * AIR.d[1], o = (x - AIR.A[0]) * AIR.n[0] + (z - AIR.A[1]) * AIR.n[1]; if (s < -31 || s > 78 || Math.abs(o) > 30 || (s < -22.2 && Math.abs(o) > 2.5 && Math.abs(o) < 3.3)) return true; return cab && tx.on && hyp(x - tx.x, z - tx.z) < 1.9; };
    // control: Gefen on foot, with his suitcase, among his friends
    const start = () => {
      if (ctl || run !== this.run) return; ctl = true; this.skipFn = null; this.cine(false); const r = this.rig('gefen'), g = r.group; w = this.walk8({ x: g.position.x, z: g.position.z, yaw: HD, rig: r }); w.wall = solid; w.pitch = -0.08; if (r.c7) r.c7.pose = 'idle';
      this.obj('c8_o3', ['c8_o3a']); this.tip7('c8_h_land', 9);
      this.lines([0.5, () => { this.sfx('horn', { vol: 0.6 }); this.at(this.k(0.32), () => this.sfx('horn', { vol: 0.7 })); }, 0.4, ['cabbie', 'c8_3_cab'], 0.25, ['nehorai', 'c8_3_n1'], () => { cabGo = true; }, 0.3, ['dolev', 'c8_3_d1'], ['hadar', 'c8_3_h1'], ['dolev', 'c8_3_d2'], 1.6, ['yoav', 'c8_3_y1'], 0.8, ['ido', 'c8_3_i1']]);
    };
    this.skipFn = start;
    const c0 = ap(6, -5.2), y0 = W.ground(c0[0], c0[1]); this.cam([c0[0], y0 + 7.5, c0[1]], [P[0], set.y + 5, P[1]], 52); const c1 = ap(-8.5, 3.6); this.camTo([c1[0], y0 + 1.7, c1[1]], [ap(-24, 0)[0], set.y + 1.5, ap(-24, 0)[1]], 44, 4.4); this.at(this.k(4.6), start);
    const choose = c => {
      if (busy || pan) return; pan = true; w.off = true; key = ''; this.sfx('ui'); const Q = RIDE[c.id];
      this.ask8({ title: c.name, text: t('c8_vd_' + c.id), small: (Q.me.length > 1 ? t('c8_3_who', { a: this.names8(Q.me) }) : t('c8_3_alone')) + '<br>' + t('c8_3_cv', { a: this.names8(Q.cv.reduce((a, q) => a.concat(q.crew), [])) }), yes: t('c8_3_yes'), no: t('c8_3_no'),
        onYes: () => { if (busy) return; busy = true; this.il8Set({ car: c.id, cars: CAR_ALL }); this.btns(null); this.labelsOff(); this.tipLine(''); this.sfx('carDoorThunk', { vol: 0.7 }); this.at(this.k(0.35), () => this.sfx('carDoorThunk', { vol: 0.5 })); this.cutLines(); this.cut(() => this.go('h_road'), 0.6); },
        onNo: () => { this.at(0.2, () => { if (run !== this.run || busy) return; pan = false; w.off = false; key = ''; }); } });
    };
    this.sceneTick = dt => {
      tA += dt; this.rigsTick(dt); this.movesTick(dt); this.onLand8(SEVEN);
      if (!ctl) { const g = this.rig('gefen').group; if (tA > 0.4) { g.position.x += AIR.d[0] * 1.45 * sp * dt; g.position.z += AIR.d[1] * 1.45 * sp * dt; } }
      this.rolls8(dt);
      if (cab && cabGo && tx.on) { const q = LANE[Math.min(tx.i + 1, LANE.length - 1)], dx = q[0] - tx.x, dz = q[1] - tx.z, d = hyp(dx, dz); let ok = true; for (const id of SEVEN) { const r = this.rigs[id]; if (!r) continue; const ex = r.group.position.x - tx.x, ez = r.group.position.z - tx.z, f = ex * Math.sin(tx.h) + ez * Math.cos(tx.h), l = Math.abs(ex * Math.cos(tx.h) - ez * Math.sin(tx.h)); if (f > 0 && f < 9 && l < 1.8) ok = false; } tx.v += clamp((ok ? 9 : 0) - tx.v, -9 * dt, 3 * dt); if (tx.v < 0) tx.v = 0; if (d < 4) { if (tx.i < LANE.length - 2) tx.i++; else { tx.on = false; cab.group.visible = false; } } tx.h += clamp(wrap(ang(dx, dz) - tx.h), -1.6 * dt, 1.6 * dt); tx.x += Math.sin(tx.h) * tx.v * dt; tx.z += Math.cos(tx.h) * tx.v * dt; cab.group.position.set(tx.x, W.ground(tx.x, tx.z), tx.z); cab.group.rotation.y = tx.h; if (cab.wheels) for (const v of cab.wheels) if (v.spin) v.spin.rotation.x += tx.v * dt / 0.33; }
      if (!ctl || busy) return; this.foot8(w); near = null; let nd = 9; const fx = Math.sin(w.yaw), fz = Math.cos(w.yaw);
      for (const c of lot) { const dx = c.x - w.x, dz = c.z - w.z, d = hyp(dx, dz); if (d < c.hl + 1.9) { const sc = d - (dx * fx + dz * fz) / (d || 1) * 0.8; if (sc < nd) { nd = sc; near = c; } } }
      const ds = lot.filter(c => !c.twin).map(c => [hyp(c.x - w.x, c.z - w.z), c]).sort((p, q) => p[0] - q[0]); let i = 0;
      for (const [d, c] of ds.slice(0, 2)) { const on = !pan && d < 15 && !(near && near.id !== c.id); this.label(i++, on ? this.toScreen(c.x, c.y + (c.id === 'bike' ? 1.75 : 2.25), c.z) : null, c.name, near && near.id === c.id ? '#7dffb0' : '#ffd23f'); }
      { const [d, c] = ds[0]; this.label(i, pan || d < 15 ? null : this.toScreen(c.x, c.y + 3.2, c.z), t('c8_o3a') + ' · ' + Math.round(d) + (he ? ' מ׳' : ' m'), '#ffd23f'); }
      const k = pan ? 'p' : near ? near.id : '-'; if (k !== key) { key = k; const c = near; this.btns(c && !pan ? [{ id: 'use', text: t(Input.touchMode ? 'c8_b_driveT' : 'c8_b_drive', { n: c.name }), keys: ['KeyE'], noKbd: true, fn: () => choose(c) }] : null, true); }
      if (B) { bt += dt; const c = lot.find(v => v.id === (this.T.car8 || 'corolla')), q = [c.x - AIR.n[0] * (c.hl + 1.0), c.z - AIR.n[1] * (c.hl + 1.0)], dx = q[0] - w.x, dz = q[1] - w.z, d = hyp(dx, dz); if (d > 0.7) { const v = Math.min(d, (this.T.fast ? 9 : 3) * dt); w.x += dx / d * v; w.z += dz / d * v; w.yaw = ang(dx, dz); w.rig.group.position.set(w.x, w.y, w.z); w.rig.group.rotation.y = w.yaw; w.rig.c7.pose = 'walk'; w.y = HIL.ground(w.x, w.z); } else if (bt > this.k(12)) { this.il8Set({ car: c.id, cars: CAR_ALL }); busy = true; this.cut(() => this.go('h_road'), 0.4); } }
    };
    this.test = { lot, choose, walk: () => w }; this.info = () => ({ ctl, x: w ? +w.x.toFixed(1) : 0, z: w ? +w.z.toFixed(1) : 0, y: w ? +w.y.toFixed(1) : 0, near: near ? near.id : null, pan, busy, cab: [Math.round(tx.x), Math.round(tx.z), +tx.v.toFixed(1), tx.on], car: this.il8().car });
  });
  /* ============================================================================================ MISSION 3: the drive home, on the map's own roads
     One drive in two parts. The point where they meet is on Route 6, a kilometre before the Iron interchange: whoever drives everything passes
     it without a cut; the button on the highway cuts to it.
     The map offers Katzir itself all the way (this.mapPick): "skip the drive" goes straight to the arrival, "drive yourself" marks the
     GPS route and leaves every metre to the player. Both, and plain driving with the map never opened, end in the one arrive() below:
     the same step (h_katzir: the friends, the cars, the checkpoint), entered once. */
  const NORTH = { x: 3549.2, z: -8152.8, h: 2.988 }, TAIL = 10474;   // TAIL = metres of road from there to the gate
  function home8(north) {
    const run = this.run, il = this.il8(), Q = RIDE[il.car] || RIDE.corolla, me = Q.me, he = LANG === 'he', G = { x: PL.gate.at[0], z: PL.gate.at[1], n: 'c8_p_katzir' };
    this.skipFn = null; this.jump8 = null; this.cine(false); this.rollOff8(); this.dropRigs(); this.clearProps(); const W = this.useMap(north ? 'golden' : 'noon', 0); if (!W) return;
    const at = north ? NORTH : this.start8(AIR.go[0], AIR.go[1], G); let part = north ? 1 : 0, over = false, bk = '', gold = north, rem = 1e9, len0 = 0, hint = false, said = {}, lt = 0, self = 0;
    const St = this.drive8({ car: il.car, at: { x: at.x, z: at.z, h: at.h }, speed: north ? 24 : 0, to: G, crew: me, free: true, tick: (dt, c, RS) => tick(dt, c, RS) }); if (!St) return;
    const cv = this.convoy8(Q.cv), tr = this.traffic8({}); if (north) for (const c of cv.list) c.v = 24;
    if (!north) lot8.call(this, W, true);
    this.fadeIn(0.6); this.obj('c8_o3', [north ? 'c8_o3d' : 'c8_o3c']); this.tip7('c8_h_road3', 11); this.music('il_home', north ? 1.6 : 1.2); this.amb8(0.3, { wind: 0.4, birds: 0.2 });
    // a line of the road: in the car when its speaker sits in it, over the radio otherwise; need = who must be in one of the cars behind
    const L = (who, key, need) => (need && need.some(id => me.indexOf(id) >= 0) ? null : [who, key, me.indexOf(who) >= 0 ? {} : { radio: true }]);
    const talk = (id, list) => { if (said[id]) return; said[id] = 1; list = list.filter(Boolean); if (list.length) this.lines(list); };
    const both = Q.cv.some(q => q.crew.indexOf('hadar') >= 0 && q.crew.indexOf('yoav') >= 0);
    const jumpK = () => Math.max(0, Math.round((rem - TAIL) / 1000));
    const jump = () => { if (over || part || jumpK() < 2) return; over = true; this.jump8 = { k: jumpK() }; this.btns(null); this.tipLine(''); this.cutLines(); this.sfx('whoosh'); this.cut(() => this.go('h_north'), 0.5); };
    // the one arrival: by road (how is empty) or from the map's "skip the drive" ('map'). Whichever comes first is the only one
    const left = () => (rem < 1e8 ? rem : hyp(G.x - at.x, G.z - at.z));
    const arrive = how => { if (over) return; over = true; this.btns(null); this.tipLine(''); if (how === 'map') { this.jump8 = { k: Math.max(1, Math.round(left() / 1000)), home: true }; this.cutLines(); this.sfx('whoosh'); } this.cut(() => this.go('h_katzir'), how === 'map' ? 0.5 : 0.6); };
    // "drive yourself": a fresh yellow line from where the car is to Katzir (a mark the player put elsewhere goes), nothing else changes
    const gps = () => { if (over) return; self++; this.pin7 = null; this.pinLine = null; this.goal8({ x: G.x, z: G.z, n: G.n }); this.sfx('ui'); this.toast2('c8_t_gps', { d: this.mapDist(left()) }, '#ffc94a'); };
    this.mapPick = { x: G.x, z: G.z, n: t(G.n), can: () => !over && !this.failing, hint: () => t(Input.touchMode ? 'c8_mk_pickT' : 'c8_mk_pick'),
      ask: () => ({ title: t(G.n), text: t('c8_mk_ask', { d: this.mapDist(left()) }), opts: [{ id: 'skip', label: t('c8_mk_skip'), sub: t('c8_mk_skipS'), fn: () => arrive('map') }, { id: 'drive', label: t('c8_mk_drive'), sub: t('c8_mk_driveS'), fn: gps }] }) };
    const north8 = () => { if (part) return; part = 1; this.btns(null); bk = ''; this.mark8('north', 'c8_t_north'); this.obj('c8_o3', ['c8_o3c', 'c8_o3d']); if (!gold) { gold = true; this.time('golden', 30); } };
    if (north) this.lines([1.4, L('gefen', 'c8_3_g2'), L('hadar', 'c8_3_h3')]);
    const tick = (dt, c, RS) => {
      if (this.failing || over) return; const v = Math.abs(c.vf); lt += dt; cv.tick(dt, c); tr.tick(dt, c); rem = RS.cline.len - RS.pathS; if (!len0) len0 = rem; const done = Math.max(0, len0 - rem);
      if (RS.o.autoDrive) RS.limit = this.T.fast ? 34 : 27;
      this.carChip(() => this.go(this.step)); if (this.failing) return;
      if (!part) {
        if (rem < TAIL + 60 || (hyp(c.x - NORTH.x, c.z - NORTH.z) < 60 && Math.cos(c.h - NORTH.h) > 0)) { north8(); }
        else {
          if (done > 90) talk('a', [L('yoav', 'c8_3_y2', ['yoav'])]); if (done > 420) talk('b', [L('nehorai', 'c8_3_n2')]); if (done > 1500) talk('c', [L('dolev', 'c8_3_d3'), L('gefen', 'c8_3_g1')]); if (done > 3000) talk('d', [both ? L('hadar', 'c8_3_h2') : null]);
          const q = HIL.roadAt(c.x, c.z, c.y + 1), hw = !!q && HIL.D.R.cls[q.e] <= 1 && done > 3900 && jumpK() >= 2, kk = hw ? 'j' + jumpK() : lt < 0 ? bk : '';
          if (hw) { lt = -2.5; if (!hint) { hint = true; this.tip7('c8_h_jump', 7); this.obj('c8_o3', ['c8_o3c']); } }
          if (kk !== bk && (hw || lt > 0)) { bk = kk; this.btns(hw ? [{ id: 'jump', text: t('c8_b_jump', { k: jumpK() }), keys: ['KeyT'], alt: true, fn: jump }] : null, true); }
          if (hw && this.T.bot && !this.T.full && jumpK() < 58) { jump(); return; }
          if (hw && jumpK() < 57) talk('e', [L('ido', 'c8_3_i2')]); if (done > 16600) talk('f', [L('erez', 'c8_3_e1')]);
          for (let i = 0; i < ROAD6.length; i++) if (done > 21000 + i * 5200) talk('r' + i, ROAD6[i].map(z => L(z[0], z[1])));
          if (!gold && done > 30000) { gold = true; this.time('golden', 120); }
        }
      } else {
        if (rem < 7900) talk('g', [L('gefen', 'c8_3_g3')]); if (rem < 6200) talk('h', [L('yoav', 'c8_3_y3')]); if (rem < 4600) talk('i', [L('ido', 'c8_3_i3')]); if (rem < 1500) talk('j', [L('dolev', 'c8_3_d4')]);
        if (hyp(c.x - G.x, c.z - G.z) < 26) arrive();
      }
    };
    this.winFn = () => (part ? arrive() : jump()); this.test = { jump, arrive, cv, tr, rem: () => rem, north8, gps, skip: () => arrive('map') };
    this.info = () => { const c = this.car(); return { part, rem: Math.round(rem), jk: jumpK(), v: c ? +c.vf.toFixed(1) : 0, x: c ? Math.round(c.x) : 0, z: c ? Math.round(c.z) : 0, y: c ? Math.round(c.y) : 0, hp: this.rideS ? Math.round(this.rideS.hp * 100) : 0, cv: cv.list.map(q => Math.round(hyp(q.x - (c ? c.x : 0), q.z - (c ? c.z : 0)))), tr: tr.cars.filter(q => q.on).length, bk, cp: this.save && this.save.cp, over, gps: self }; };
  }
  // small talk for whoever drives all of Route 6, one exchange every five kilometres
  const ROAD6 = [[['nehorai', 'c8_3_r1'], ['gefen', 'c8_3_r2']], [['hadar', 'c8_3_r3'], ['yoav', 'c8_3_r4']], [['erez', 'c8_3_r5'], ['dolev', 'c8_3_r6']], [['ido', 'c8_3_r7'], ['gefen', 'c8_3_r8']], [['dolev', 'c8_3_r9'], ['hadar', 'c8_3_r10']], [['yoav', 'c8_3_r11'], ['nehorai', 'c8_3_r12']], [['gefen', 'c8_3_r13'], ['erez', 'c8_3_r14']]];
  def8('h_road', 'il', { at: AIR.go, preset: 'noon' }, function () { home8.call(this, false); });
  def8('h_north', 'il', function () { const j = this.jump8; return { at: [NORTH.x, NORTH.z], preset: 'golden', card: j ? { b: t('c8_l_jump'), s: t('c8_l_jumpS', { k: j.k }) } : null }; }, function () { home8.call(this, true); });
  const CAR_ALL = LOT.slice();
})();
