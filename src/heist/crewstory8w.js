/* HCrewStory8 - mission 6, the first half (src/heist/crewstory8w.js):
   h_totlv   01:30: the last kilometres into Tel Aviv on its real streets: Rokach, HaTa'arukha, HaYarkon, Eliezer Peri, Herbert Samuel
   h_levana  on foot from the kerb to the door, past the cars and the queue
   h_club    Avi Castel's club: up to the VIP floor, the talk, the attack, the drive, three friends to bring out
   h_lot     the car park under it
   The streets, the promenade and the beach are the map's; the club "Levana" (moon) is invented and stands on open sand. */
(function () {
  'use strict';
  const S = window.HCrewStory8; if (!S || !S.def8 || !S.still8) return;
  const { clamp, lerp } = S, PI = Math.PI, hyp = Math.hypot, def8 = S.def8, SEVEN = S.SEVEN8, LK = S.LK9, HE = LK.HE, ang = (dx, dz) => Math.atan2(dx, dz);
  const CLUB = S.CLUB8 = { at: [-21880, 34890], rot: 0, y0: 2.4, bounds: [-38, -70, 36, -20] }, CW = (x, z) => [CLUB.at[0] + x, CLUB.at[1] + z];
  const IN6 = { x: -20040, z: 32641, h: -1.512 }, GO6 = { x: -21846, z: 34845 };            // on Rokach boulevard, 3.3 km before the club; the kerb at its door
  HIL.clear.push([CLUB.at[0] - 38, CLUB.at[1] - 68, CLUB.at[0] + 27, CLUB.at[1] - 22]);

  C7_TEXT({
    c8_m_lev: ['המועדון ״לבנה״ · הטיילת', 'Club "Levana" · the promenade'], c8_o6: ['תל אביב לא ישנה', 'Tel Aviv never sleeps'],
    c8_o6a: ['לנסוע למועדון של קסטל, על הטיילת', "Drive to Castel's club on the promenade"], c8_o6b: ['להיכנס למועדון', 'Go into the club'], c8_o6c: ['גפן: לעלות לקומת ה־VIP', 'Gefen: go up to the VIP floor'], c8_o6d: ['לקחת את הכונן', 'Take the drive'],
    c8_o6e: ['לחלץ את הדר, יואב ודולב', 'Get Hadar, Yoav and Dolev out'], c8_o6f: ['לצאת בדלת השירות לחניון', 'Leave through the service door to the car park'], c8_o6g: ['להגיע לאוטו', 'Get to the car'],
    c8_cp_lot: ['החניון', 'The car park'],
    c8_h_walk: ['W A S D — הליכה · Shift — ריצה · העכבר — מבט', 'W A S D — walk · Shift — run · mouse — look'], c8_h_walkT: ['המקל השמאלי — הליכה, עד הסוף — ריצה · גרירה — מבט', 'Left stick — walk, all the way — run · drag — look'],
    // the way in (bridge lines)
    c8_6_b1: ['אחת וחצי בלילה, והעיר הזאת רק מתחילה.', 'Half past one, and this city is only getting started.'], c8_6_b2: ['המועדון שלו, האנשים שלו, החוף שלו. זאת לא פגישה, זה הסלון שלו.', "His club, his people, his beach. That's not a meeting, that's his living room."],
    c8_6_b3: ['אז נתנהג כמו אורחים.', "Then we'll behave like guests."], c8_6_b4: ['אני כבר בפנים, ליד הדי־ג׳יי. ליד רמקול אף אחד לא שואל שאלות.', "I'm already inside, next to the DJ. Nobody asks questions next to a speaker."],
    c8_6_b5: ['ואני בשולחן. צלחת פירות פה עולה מאה ושמונים שקל. מאה ושמונים!', "And I've got a table. A fruit plate here is a hundred and eighty shekels. A hundred and eighty!"], c8_6_b6: ['תבקש קבלה.', 'Ask for a receipt.'],
    // the door
    c8_6_f1: ['תסתכלו על האוטואים האלה. אחד מהם עולה יותר מבית.', 'Look at these cars. One of them costs more than a house.'], c8_6_f2: ['לא נוגעים. אנחנו אורחים.', "Don't touch. We're guests."],
    c8_6_f3: ['יש רשימה.', 'There is a list.'], c8_6_f4: ['תגיד לו שגפן פה.', 'Tell him Gefen is here.'], c8_6_f5: ['הוא אמר לתת לכם להיכנס. עם כל מה שעליכם.', "He said to let you in. With everything you're carrying."], c8_b_enter: ['להיכנס למועדון', 'Go into the club'],
    // inside
    c8_6_i1: ['אני על הבר. אם תצטרכו אותי, אני פה.', "I'm at the bar. If you need me, I'm here."], c8_6_i2: ['רק הוא עולה. אתם מחכים פה.', 'Only he goes up. You wait here.'], c8_6_i3: ['משהו לא מוצא חן בעיניך, אתה צועק ואנחנו למעלה.', "Anything you don't like, you shout and we're up there."],
    c8_m_vip: ['קומת ה־VIP', 'VIP floor'], c8_m_castel: ['אבי קסטל', 'Avi Castel'], c8_u_castel: ['לדבר עם קסטל', 'Talk to Castel'], c8_h_vip: ['המדרגות משני צדי הבר עולות ל־VIP', 'The stairs on both sides of the bar go up to the VIP floor'],
    // the attack
    c8_6_k1: ['המזוודה והכונן! לא משאירים אף אחד!', 'The case and the drive! Leave nobody!'], c8_6_c5: ['עכשיו אתה מאמין לי?', 'Do you believe me now?'], c8_6_e1: ['קסטל בורח!', "Castel's getting away!"], c8_6_g5: ['עזוב אותו. קודם הכונן!', 'Leave him. The drive first!'],
    c8_6_g6: ['הכונן אצלי. עכשיו החברים שלנו.', "I've got the drive. Now our friends."], c8_m_drive: ['הכונן', 'The drive'], c8_u_drive: ['לקחת את הכונן', 'Take the drive'], c8_u_free: ['לחלץ את {n}', 'Get {n} out'], c8_t_drive: ['הכונן אצלכם', 'You have the drive'], c8_t_in: ['{n} איתכם', '{n} is with you'],
    c8_6_h1: ['לקח לכם זמן.', 'Took you long enough.'], c8_6_y1: ['אני עם הגב לבר. תורידו אותם מהמדרגות!', "I've got my back to the bar. Take them off the stairs!"], c8_6_d1: ['הצלתי את הפירות.', 'I saved the fruit.'], c8_6_n1: ['כיבו את האור! להישאר ביחד!', "They've killed the lights! Stay together!"],
    c8_6_i4: ['יש דלת שירות ליד הבר. היא יורדת לחניון.', 'There is a service door next to the bar. It goes down to the car park.'], c8_m_serv: ['דלת השירות', 'Service door'], c8_u_serv: ['לרדת לחניון', 'Go down to the car park'], c8_l_way: ['יציאת שירות', 'STAFF EXIT'],
    // the car park
    c8_6_l1: ['אני כבר בחוץ. תנו לי עשר דקות, יש לי רעיון עם משאית.', "I'm already outside. Give me ten minutes, I have an idea with a lorry."], c8_6_l2: ['דולב, לא עכשיו.', 'Dolev, not now.'], c8_6_l3: ['דווקא עכשיו.', 'Exactly now.'], c8_6_l4: ['עוד רכב יורד מהרחוב!', 'Another car coming down from the street!'], c8_6_l5: ['אני ויואב לוקחים את הרכב השני. ניפגש בספוט.', "Yoav and I take the other car. We'll meet at the spot."],
    c8_u_car6: ['לאוטו', 'Into the car'], c8_l_exit: ['יציאה', 'EXIT']
  });

  Object.assign(S, {
    // friends who walk behind the walker, in his steps. list [{ id, back (m), side (m), pose }] -> { on, tick(dt) }
    follow8(w, list) {
      const tr = [[w.x, w.z, w.yaw]], F = { on: true, list };
      F.tick = dt => {
        const l = tr[tr.length - 1]; if (hyp(w.x - l[0], w.z - l[1]) > 0.35) { tr.push([w.x, w.z, ang(w.x - l[0], w.z - l[1])]); if (tr.length > 60) tr.shift(); }
        for (const f of list) {
          const r = this.rigs && this.rigs[f.id]; if (!r) continue; const g = r.group, n = tr.length - 1 - Math.round(f.back / 0.35); let q = tr[Math.max(0, n)], tx = q[0], tz = q[1]; if (n < 0) { tx -= Math.sin(tr[0][2]) * -n * 0.35; tz -= Math.cos(tr[0][2]) * -n * 0.35; } tx -= Math.cos(q[2]) * f.side; tz += Math.sin(q[2]) * f.side; if (f.to) { tx = f.to[0]; tz = f.to[1]; }
          const dx = tx - g.position.x, dz = tz - g.position.z, d = hyp(dx, dz), v = F.on && d > 0.28 ? clamp(d * 1.7, 0.5, d > 4 || w.speed > 4 ? 5.8 : 3.3) : 0; f.v = lerp(f.v || 0, v, 1 - Math.exp(-7 * dt)); const st = Math.min(d, f.v * dt);
          if (f.v > 0.3 && d > 0.05) { g.position.x += dx / d * st; g.position.z += dz / d * st; let e = ang(dx, dz) - g.rotation.y; while (e > PI) e -= PI * 2; while (e < -PI) e += PI * 2; g.rotation.y += e * Math.min(1, dt * 8); } else if (f.face !== undefined) g.rotation.y = f.face; g.position.y = HIL.ground(g.position.x, g.position.z, g.position.y + 1); if (r.c7) { r.c7.pose = f.v > 4 ? 'run' : f.v > 0.35 ? 'walk' : f.pose || 'idle'; r.c7.k = 1; }
        }
      };
      return F;
    },
    // somebody of the story goes down where he stands
    fall8(id) { const r = this.rigs && this.rigs[id]; if (!r || !r.c7 || r.c7.fell) return; r.c7.fell = true; r.base = undefined; r.c7.pose = 'dieBack'; let k = 0; r.c7.k = 0; const mv = { tick: dt => { k = Math.min(1, k + dt * 1.6); r.c7.k = k; if (k >= 1) mv.done = true; } }; (this.moves || (this.moves = [])).push(mv); this.onLeave(() => { r.c7.fell = false; }); this.sfx('hitBody', { vol: 0.5 }); }
  });

  /* ============================================================================================ the club from outside */
  // the face of the moon: seas and craters, on a disc
  const moonTex = S1 => LK.ctex(S1, 'moon', 512, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h); const g = c.createRadialGradient(w * 0.42, h * 0.4, 20, w / 2, h / 2, w / 2); g.addColorStop(0, '#fffdf2'); g.addColorStop(0.7, '#f1e7c9'); g.addColorStop(1, '#cdb98a'); c.fillStyle = g; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 2, 0, 7); c.fill(); c.save(); c.clip();
    for (const [x, y, r, a] of [[180, 170, 86, 0.2], [300, 140, 60, 0.17], [330, 250, 74, 0.2], [210, 300, 58, 0.14], [390, 330, 40, 0.16], [130, 300, 34, 0.13], [270, 400, 44, 0.12]]) { const q = c.createRadialGradient(x, y, 4, x, y, r); q.addColorStop(0, `rgba(110,96,70,${a * 2.2})`); q.addColorStop(0.75, `rgba(120,104,76,${a * 1.5})`); q.addColorStop(1, 'rgba(120,104,76,0)'); c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    for (let i = 0; i < 46; i++) { const a = (i * 2.399), d = Math.sqrt((i + 0.5) / 46) * 238, x = w / 2 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d, r = 4 + (i * 37 % 11) * 1.5; c.fillStyle = 'rgba(96,82,58,0.26)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,252,236,0.55)'; c.lineWidth = 1.6; c.beginPath(); c.arc(x + 1.2, y + 1.2, r, 0.3, 2.6); c.stroke(); } c.restore(); });
  const wood = S1 => LK.ctex(S1, 'deck', 256, 256, (c, w, h) => { c.fillStyle = '#6d5338'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const v = 84 + (i * 53 % 26); c.fillStyle = `rgb(${v + 22},${v - 2},${v - 30})`; c.fillRect(i * 32 + 1, 0, 30, h); for (let k = 0; k < 10; k++) { c.fillStyle = `rgba(30,18,8,${0.08 + (k * i % 5) * 0.03})`; c.fillRect(i * 32 + 2 + (k * 13 % 28), (k * 71 + i * 40) % h, 1.4, 60); } c.fillStyle = 'rgba(12,8,4,0.8)'; c.fillRect(i * 32 + 31, 0, 1.6, h); c.fillRect(i * 32, (i * 97) % h, 32, 1.6); } });
  // the glass front: light moving behind it and people dancing against the light
  const glassTex = S1 => LK.ctex(S1, 'levglass', 1024, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0); [['#3a0c5a', 0], ['#a0186a', 0.16], ['#ff5a7a', 0.3], ['#ffb45a', 0.42], ['#ffd890', 0.5], ['#ff8a5a', 0.6], ['#8a2ac0', 0.74], ['#2a4ae0', 0.88], ['#101a5a', 1]].forEach(([q, k]) => g.addColorStop(k, q)); c.fillStyle = g; c.fillRect(0, 0, w, h); const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(4,2,10,0.75)'); v.addColorStop(0.45, 'rgba(4,2,10,0.12)'); v.addColorStop(1, 'rgba(4,2,10,0.5)'); c.fillStyle = v; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { c.save(); c.translate(80 + i * 108, -10); c.rotate((i % 3 - 1) * 0.3); const b = c.createLinearGradient(0, 0, 0, 150); b.addColorStop(0, 'rgba(255,240,220,0.5)'); b.addColorStop(1, 'rgba(255,240,220,0)'); c.fillStyle = b; c.beginPath(); c.moveTo(-3, 0); c.lineTo(3, 0); c.lineTo(20, 150); c.lineTo(-20, 150); c.fill(); c.restore(); }
    c.fillStyle = '#07040c'; for (let i = 0; i < 74; i++) { const x = (i * 137.5) % w, s = 0.8 + (i * 7 % 5) * 0.08, y = h; c.beginPath(); c.arc(x, y - 46 * s, 5.4 * s, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 9 * s, y); c.lineTo(x - 8 * s, y - 34 * s); c.quadraticCurveTo(x, y - 44 * s, x + 8 * s, y - 34 * s); c.lineTo(x + 9 * s, y); c.fill(); if (i % 3 === 0) { c.lineWidth = 3.4 * s; c.strokeStyle = '#07040c'; c.beginPath(); c.moveTo(x + 7 * s, y - 34 * s); c.lineTo(x + 13 * s, y - 50 * s); c.lineTo(x + 9 * s, y - 62 * s); c.stroke(); } } });
  const wash = S1 => LK.ctex(S1, 'levwash', 512, 64, (c, w, h) => { c.fillStyle = '#17131c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 20; i++) { const x = (i + 0.5) * w / 20, g = c.createRadialGradient(x, h, 2, x, h, 58); g.addColorStop(0, 'rgba(255,226,196,0.85)'); g.addColorStop(0.5, 'rgba(230,176,170,0.3)'); g.addColorStop(1, 'rgba(230,176,170,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } });
  const doorTex = S1 => LK.ctex(S1, 'levdoor', 256, 192, (c, w, h) => { const g = c.createRadialGradient(w / 2, h * 0.55, 6, w / 2, h * 0.55, w * 0.62); g.addColorStop(0, '#ffe2a8'); g.addColorStop(0.35, '#e0608a'); g.addColorStop(0.75, '#3a1050'); g.addColorStop(1, '#0c0414'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,220,240,0.5)'; for (let i = 0; i < 5; i++) { const k = 1 - i * 0.17; c.lineWidth = 3.4 * k; c.strokeRect(w / 2 - w * 0.46 * k, h * 0.56 - h * 0.5 * k, w * 0.92 * k, h * 0.96 * k); } });
  const halo = S1 => LK.ctex(S1, 'halo', 128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); const g = c.createRadialGradient(64, 64, 18, 64, 64, 64); g.addColorStop(0, 'rgba(255,236,190,0.85)'); g.addColorStop(0.4, 'rgba(255,214,150,0.3)'); g.addColorStop(1, 'rgba(255,200,130,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const KX = z => 27.7 - (z + 45) * 0.14;                                                   // where the parked cars stand along the pavement
  const SPORT = [['#c8a020', -51.4, 3], ['#8e1420', -55.0, 5], ['#e8eaec', -38.4, 8], ['#101114', -34.8, 6], ['#1a4a9a', -58.6, 9], ['#c85a10', -31.2, 2]];
  function frontBuild(A) {
    const T = this.H.T, g = A.g, P = A.root, q = this.H.q, G = this.geo({ rough: 0.6 }), M = this.geo({ metal: 0.7, rough: 0.32 }), LT = [0, 1, 2, 3].map(() => this.geo({ basic: true })); let f = -9; for (const x of [-30, -18, -5.5]) for (const z of [-63, -45, -27]) f = Math.max(f, g(x, z)); f += 0.16; A.f = f;
    // the white pavilion: a glass front between fins, a wall washed with light over it
    G.box(28.8, 11.2, 38, 0x5a5660, -19.6, f - 3, -45); G.box(31.4, 0.42, 40.6, 0x8a868e, -19.2, f + 8.1, -45); G.box(30.2, 0.3, 39.4, 0x3a3640, -19.4, f - 0.14, -45);
    A.glass = this.pic(38, 4.1, glassTex(this), -5.14, f + 2.06, -45, { ry: PI / 2, parent: P }); A.wash = this.pic(38, 3.9, wash(this), -5.14, f + 6.1, -45, { ry: PI / 2, parent: P });
    for (let i = 0; i <= 20; i++) { const z = -64 + i * 1.9; if (Math.abs(z + 45) < 2.4) continue; G.box(0.62, 8.2, 0.14, 0x9a969e, -4.86, f, z); LT[i % 4].box(0.05, 7.8, 0.05, [0xff7a5a, 0xffd08a, 0xe05ad0, 0x6a7aff][i % 4], -4.52, f + 0.15, z); }
    // the door under its canopy, the moon and the name
    this.pic(4.4, 3.3, doorTex(this), -4.98, f + 1.66, -45, { ry: PI / 2, parent: P }); for (const s of [-1, 1]) { G.box(0.9, 4.0, 0.5, 0x16141c, -4.7, f, -45 + s * 2.5); M.cyl(0.07, 3.5, 0xb08a4a, -0.9, g(-0.9, -45 + s * 2.6) - 0.05, -45 + s * 2.6); } M.box(4.6, 0.24, 6.4, 0x17151d, -2.8, f + 3.42, -45); LT[1].box(0.06, 0.1, 6.4, 0xffd08a, -0.47, f + 3.42, -45); for (const s of [-1, 1]) LT[1].box(4.6, 0.08, 0.05, 0xffd08a, -2.8, f + 3.44, -45 + s * 3.2);
    const disc = (r, tx, x, y, z, add) => { const m = new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false, depthWrite: !add, blending: add ? T.AdditiveBlending : T.NormalBlending })); m.userData.c7 = true; m.position.set(x, y, z); m.rotation.y = PI / 2; this.own(m, P); return m; };
    A.halo = disc(5.4, halo(this), -3.7, f + 7.0, -45, true); A.moon = disc(2.5, moonTex(this), -3.4, f + 7.0, -45, false);
    this.sign('לבנה · LEVANA', 5.8, 0.92, -0.42, f + 4.02, -45, { ry: PI / 2, parent: P, bg: '#17151d', fg: '#ffe6b4' });
    // the way to it: planks from the promenade, brass posts with ropes, lights at the edge
    A.pad(-5, -47.5, 27, -42.5, wood(this), 2.4, { up: 0.05 }); for (const z of [-47.7, -42.3]) for (let i = 0; i < 7; i++) { const x = -2.6 + i * 2.3, y = g(x, z); M.cyl(0.045, 1.0, 0xb08a3a, x, y, z, 8).cyl(0.16, 0.04, 0xb08a3a, x, y, z, 12); if (i < 6) G.box(2.3, 0.045, 0.045, 0x4a0c16, x + 1.15, (y + g(x + 2.3, z)) / 2 + 0.8, z); }
    for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const x = -3.4 + i * 2.05, z = -45 + s * 2.3; LT[i % 4].box(0.36, 0.03, 0.1, 0xffc27a, x, g(x, z) + 0.07, z); }
    // beside it: low beds, bar tables on the sand
    for (const [x, z] of [[12, -52], [6, -53.6], [12, -38], [6, -36.4]]) { const y = g(x, z); G.box(2.2, 0.3, 1.0, 0x8a8478, x, y, z).box(2.0, 0.16, 0.9, 0xa49c8e, x, y + 0.3, z).box(0.3, 0.6, 1.0, 0x8a8478, x - 1.0, y + 0.3, z); M.cyl(0.32, 0.5, 0x2a2830, x + 1.9, y, z, 12); LT[2].box(0.12, 0.16, 0.12, 0xffc27a, x + 1.9, y + 0.5, z); }
    for (const [x, z] of q === 'low' ? [[17, -50], [17, -40]] : [[17, -50], [17, -40], [4.6, -51], [4.6, -39]]) { try { A.prop('palmDate', x, z, x + z, {}, { ghost: true }); } catch (e) {} LT[1].box(0.3, 0.05, 0.3, 0xffd9a0, x + 0.6, g(x, z) + 0.02, z); }
    G.done(P); M.done(P); A.lt = LT.map(l => l.done(P));
    // the cars at the kerb
    A.cars = []; for (const [c, z, sd] of SPORT.slice(0, q === 'low' ? 3 : q === 'med' ? 5 : 6)) { const x = KX(z), h = -PI / 2 + 0.42 * (z < -45 ? 1 : -1), r = A.car('il_sport', c, x, z, h, { seed: sd, lights: sd % 2 === 1 }); if (r) A.cars.push([x, z, h]); }
    A.beat = tt => { const b = Math.floor(tt * 4.2); A.lt.forEach((m, k) => { if (m) m.material.color.setScalar((b + k) % 4 < 2 ? 1 : 0.35); }); const e = 1 - (tt * 2.1 % 1); if (A.glass) A.glass.material.color.setScalar(0.62 + e * 0.38); if (A.moon) A.moon.material.color.setScalar(0.9 + e * 0.1); if (A.halo) A.halo.material.opacity = 0.55 + e * 0.35; };
  }
  // the front as a set on the map, with what stops a car and a walker
  S.front8 = function (W) {
    const A = this.still8(Object.assign({ build: frontBuild }, CLUB), W), own = [], ex = (x0, z0, x1, z1, h) => { const y = HIL.ground(CLUB.at[0] + (x0 + x1) / 2, CLUB.at[1] + (z0 + z1) / 2); own.push({ x0: CLUB.at[0] + x0, x1: CLUB.at[0] + x1, z0: CLUB.at[1] + z0, z1: CLUB.at[1] + z1, y0: y - 2, y1: y + h }); };
    ex(-34, -64, -4.6, -26, 9); for (const z of [-47.7, -42.3]) ex(-2.7, z - 0.08, 11.3, z + 0.08, 1); for (const [x, z, h] of A.cars || []) { const a = Math.abs(Math.sin(h)), b = Math.abs(Math.cos(h)); ex(x - 2.1 * a - 0.5 * b, z - 2.1 * b - 0.75 * a, x + 2.1 * a + 0.5 * b, z + 2.1 * b + 0.75 * a, 1.2); }
    HIL.extra.push(...own); this.onLeave(() => { for (const e of own) { const i = HIL.extra.indexOf(e); if (i >= 0) HIL.extra.splice(i, 1); } }); return A;
  };
  // the people outside it: two of his men at the door, a queue behind the rope
  S.queue8 = function (n) {
    const at = (id, x, z, h, p, k) => { const w = CW(x, z); return this.put(id, w[0], HIL.ground(w[0], w[1]) + (z > -47.5 && z < -42.5 ? 0.05 : 0), w[1], h, p, k); }; at('kasman2', -3.4, -47.0, PI / 2, 'guard'); at('kasman6', -3.4, -43.0, PI / 2, 'crossed');
    const P = ['phone', 'laugh', 'idle', 'talk', 'crossed', 'laugh', 'phone', 'talk']; for (let i = 0; i < n; i++) at((i % 3 ? 'guest' : 'civ') + (30 + i), -0.6 + i * 1.12, -48.7 - (i % 2) * 0.35, -PI / 2 + (i % 2 ? 0.9 : -0.7), P[i % 8], 0.7);
  };

  /* ============================================================================================ 01:30, the way in */
  def8('h_totlv', 'il', { at: [IN6.x, IN6.z], preset: 'night' }, function () {
    const run = this.run, N = this.night8(), F = this.save.flags; F.club8 = 0; F.lot8 = 0; this.skipFn = null; this.cine(false); this.rollOff8(); this.dropRigs(); this.clearProps(); const W = this.useMap('night', 0); if (!W) return; const A = this.front8(W);
    let over = false, crowd = false, rem = 1e9, len0 = 0, tt = 0; const said = {}, to = { x: GO6.x, z: GO6.z, n: 'c8_m_lev' };
    const St = this.drive8({ car: N.car, at: IN6, speed: 16, to, crew: N.me, free: true, tick: (dt, c, RS) => tick(dt, c, RS) }); if (!St) return; const cv = N.cv.length ? this.convoy8(N.cv) : null, tr = this.traffic8({ n: { high: 7, med: 5, low: 3 }[this.H.q] }); if (cv) for (const c of cv.list) c.v = 16;
    this.fadeIn(0.9); this.card8(6, 4.4); this.obj('c8_o6', ['c8_o6a']); this.tip7('c8_h_road', 7); this.music('il_drive', 1.4); this.amb(0.35, { night: 1, sea: 0.3 });
    const L = (who, key) => [who, key, N.me.indexOf(who) >= 0 ? {} : { radio: true }], talk = (id, list) => { if (said[id]) return; said[id] = 1; this.lines(list); };
    const arrive = () => { if (over) return; over = true; this.btns(null); this.tipLine(''); this.cutLines(); this.cut(() => this.go('h_levana'), 0.7); };
    const tick = (dt, c, RS) => {
      if (this.failing || over) return; tt += dt; if (cv) cv.tick(dt, c); tr.tick(dt, c); rem = RS.cline.len - RS.pathS; if (!len0) len0 = rem; const done = Math.max(0, len0 - rem); if (RS.o.autoDrive) RS.limit = 19; this.carChip(() => this.go('h_totlv')); if (this.failing) return;
      const d = hyp(c.x - GO6.x, c.z - GO6.z); if (d < 420) { A.beat(tt); if (!crowd) { crowd = true; this.queue8(this.H.q === 'low' ? 4 : 7); this.music('il_club', 0); } } this.rigsTick(dt);
      if (done > 120) talk('a', [L('nehorai', 'c8_6_b1'), 0.5, L('erez', 'c8_6_b2'), L('gefen', 'c8_6_b3')]); if (done > 900) talk('b', [L('hadar', 'c8_6_b4'), 0.4, L('dolev', 'c8_6_b5'), L('ido', 'c8_6_b6')]);
      if (d < 15 && Math.abs(c.vf) < 12) arrive();
    };
    this.winFn = arrive; this.test = { A, tr, arrive }; this.info = () => { const c = this.car(); return { rem: Math.round(rem), len0: Math.round(len0), v: c ? Math.round(c.vf) : 0, hp: this.rideS ? Math.round(this.rideS.hp * 100) : 0, x: c ? Math.round(c.x) : 0, z: c ? Math.round(c.z) : 0, hits: tr.hits }; };
  });

  /* ============================================================================================ on foot to the door */
  def8('h_levana', 'il', { at: [GO6.x, GO6.z], preset: 'night' }, function () {
    const run = this.run, N = this.night8(); this.skipFn = null; this.cine(false); this.rollOff8(); this.dropRigs(); this.clearProps(); const W = this.useMap('night', 0); if (!W) return; this.scene = W.scene; const A = this.front8(W), C = this.car8(N.car), K0 = CW(29.0, -44.6);
    this.focus.x = K0[0]; this.focus.z = K0[1]; this.focus.y = HIL.ground(K0[0], K0[1]); this.ilAt = K0.slice(); this.queue8({ high: 9, med: 7, low: 4 }[this.H.q]);
    if (C && C.rig) { const p = CW(32.2, -44.0), g = C.rig.group; g.position.set(p[0], HIL.ground(p[0], p[1]), p[1]); g.rotation.set(0, -0.152, 0); W.scene.add(g); this.props.push(C.rig); try { C.rig.setLights(false); } catch (e) {} }
    { const y = A.f + CLUB.y0, p = CW(-1.6, -45), q = CW(9, -45); this.lamp(0xffc890, 2.4, 20, p[0], y + 3.1, p[1]); if (this.H.q !== 'low') { const k = CW(24.4, -52.5); this.lamp(0xff8aa8, 1.6, 26, q[0], y + 5.2, q[1]); this.lamp(0xffe0b4, 2.2, 17, k[0], HIL.ground(k[0], k[1]) + 4.4, k[1]); } }
    const PUT = { gefen: [29.0, -44.6], erez: [30.0, -46.6], ido: [30.2, -42.9], nehorai: [30.9, -47.6] }; for (const id in PUT) { const p = CW(PUT[id][0], PUT[id][1]); this.put(id, p[0], HIL.ground(p[0], p[1]), p[1], -PI / 2, 'idle'); }
    let w = null, fl = null, tt = 0, over = false, door = false, key = null, say3 = 0, mu = -1; const D = CW(-3.6, -45);
    const wall = (x, z) => { const lx = x - CLUB.at[0], lz = z - CLUB.at[1]; return lx < -4.1 || lx > 34.5 || lz < -66 || lz > -22 || (Math.abs(lz + 47) < 0.5 && Math.abs(lx + 3.4) < 0.5) || (Math.abs(lz + 43) < 0.5 && Math.abs(lx + 3.4) < 0.5) || (Math.abs(lx - 32.2) < 1.2 && Math.abs(lz + 44) < 2.5); };
    const enter = () => { if (over || run !== this.run) return; over = true; this.btns(null); this.labelsOff(); this.tipLine(''); this.cutLines(); if (w) w.off = true; this.sfx('door'); this.music('il_club', 1.2); this.cut(() => this.go('h_club'), 0.5); };
    const start = () => { if (run !== this.run || w) return; this.skipFn = null; this.cine(false); this.obj('c8_o6', ['c8_o6b']); w = this.walk8({ x: K0[0], z: K0[1], yaw: -PI / 2, rig: this.rig('gefen') }); w.pitch = -0.02; w.wall = wall; fl = this.follow8(w, [{ id: 'erez', back: 1.7, side: -0.85 }, { id: 'ido', back: 1.9, side: 0.85 }, { id: 'nehorai', back: 3.1, side: -0.2 }]); this.tip7('c8_h_walk', 7); this.lines([0.4, ['nehorai', 'c8_6_f1'], ['erez', 'c8_6_f2']]); };
    this.sceneTick = dt => {
      tt += dt; A.beat(tt); if (w && fl) { this.foot8(w); fl.tick(dt); } this.rigsTick(dt); if (!w || over) return; const d = hyp(w.x - D[0], w.z - D[1]);
      const m = d < 9 ? 1 : 0; if (m !== mu) { mu = m; this.music('il_club', m ? 1 : 0.3); }
      if (d < 6.2 && !say3) { say3 = 1; this.cutLines(); this.lines([['guard', 'c8_6_f3'], ['gefen', 'c8_6_f4'], 0.7, ['guard', 'c8_6_f5'], () => { door = true; key = null; }]); }
      const k = door && d < 3.4 ? 'd' : '-'; if (k !== key) { key = k; this.btns(k === 'd' ? [{ id: 'enter', label: 'c8_b_enter', keys: ['KeyE'], fn: enter }] : null, true); }
      this.label(0, k === 'd' ? null : this.toScreen(D[0], HIL.ground(D[0], D[1]) + 2.6, D[1]), t('c8_m_lev').split(' · ')[0] + (d > 12 ? ' · ' + Math.round(d) + (LANG === 'he' ? ' מ׳' : ' m') : ''), '#ffd23f');
      if (this.T.bot) { const dx = D[0] + 1.6 - w.x, dz = D[1] - w.z, q = hyp(dx, dz); if (q > 0.5) { const v = Math.min(q, (this.T.fast ? 9 : 3) * dt); w.x += dx / q * v; w.z += dz / q * v; w.yaw = ang(dx, dz); w.y = HIL.ground(w.x, w.z); w.rig.group.position.set(w.x, w.y, w.z); w.rig.group.rotation.y = w.yaw; w.rig.c7.pose = 'walk'; } else if (door) enter(); }
    };
    this.cine(true); this.music('il_club', 0.3); this.amb(0.45, { night: 1, sea: 0.7, crowd: 0.4 }); { const a = CW(39, -73), b = CW(-3, -46), c = CW(33.4, -48.6), e = CW(0, -45); this.cam([a[0], 15, a[1]], [b[0], 8.6, b[1]], 50); this.camTo([c[0], 5.4, c[1]], [e[0], 6.0, e[1]], 52, 4.6); }
    this.fadeIn(0.7); this.skipFn = start; this.at(this.k(4.8), start); this.winFn = enter; this.test = { A, enter, get w() { return w; } }; this.info = () => ({ ctl: !!w, x: w ? +(w.x - CLUB.at[0]).toFixed(1) : 0, z: w ? +(w.z - CLUB.at[1]).toFixed(1) : 0, door, over });
  });
  S.LEV9 = { moonTex, wood, halo };
})();
