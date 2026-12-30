/* HCrewStory8 (src/heist/crewstory8k.js) - mission 4 "Like Old Times": the drive through the streets of Katzir to the house of Gefen's parents, free time
   without a limit (the house saves the game and changes his clothes), the evening at Mitzpe Dor; and what later parts use as well: the
   modelled props (assets/il/il_props.ilp, own work: tools/ilprops), the story's own places on the map, the car radio of this country.

   THE HOUSE is invented and stands on a plot that carries no building in the map data; it is nobody's real house and has no address.
   PLACES  S.SETS8 = { id: { at, r, build(world) -> group } }: built when the player comes near, taken down when he is far (HIL.onNear).
*/
(function () {
  'use strict';
  const S = window.HCrewStory7; if (!S || !S.def8 || typeof C7_TEXT !== 'function' || !window.HIL) return;
  const PI = Math.PI, hyp = Math.hypot, { clamp, lerp } = S, def8 = S.def8, PL = S.PL8, ang = (dx, dz) => Math.atan2(dx, dz);

  C7_TEXT({
    c8_b_out: ['לצאת מהרכב', 'Get out'], c8_b_in: ['להיכנס לרכב', 'Get in'], c8_cp_home: ['זמן חופשי בקציר', 'Free time in Katzir'], c8_n_neigh: ['שכן', 'Neighbour'],
    c8_p_shdema: ['רחוב השדמה', 'HaShedema Street'], c8_p_entry: ['הכניסה לקציר', 'The entrance to Katzir'],
    c8_o4: ['משימה 4 · כמו פעם', 'Mission 4 · Like Old Times'],
    c8_o4a: ['לנהוג לבית ההורים של גפן', "Drive to Gefen's parents' house"],
    c8_o4b: ['זמן חופשי בקציר: להסתובב, להיכנס הביתה, לשמור, להחליף בגדים', 'Free time in Katzir: wander, go home, save, change clothes'],
    c8_o4c: ['כשרוצים להתחיל את הערב: לעלות למצפה דור', 'To start the evening: go up to Mitzpe Dor'],
    c8_o4d: ['לקחת כיסא מהטנדר', 'Take a chair from the pickup'], c8_o4e: ['להניח את הכיסא במקום המסומן', 'Put the chair down at the mark'],
    c8_o4f: ['לשבת עם כולם', 'Sit down with everyone'], c8_o4g: ['לשבת כמה שרוצים', 'Stay as long as you like'], c8_o4h: ['לקרוא את ההודעה מוויקטור', "Read Victor's message"],
    c8_h_kroam: ['F לצאת ולהיכנס לרכב · G להחליף יעד · M מפה · בבית: E', 'F get out and in · G next destination · M map · at the house: E'],
    c8_h_kroamT: ['הכפתורים מופיעים ליד הרכב, הבית והמצפה · המפה בכפתור המפה', 'The buttons appear by the car, the house and the lookout · the map button opens the map'],
    c8_h_dor: ['WASD הליכה · E לקחת, להניח, לשבת', 'WASD walk · E take, put down, sit'], c8_h_dorT: ['הג׳ויסטיק להליכה · הכפתור לוקח, מניח ומתיישב', 'Stick to walk · the button takes, puts down and sits'],
    c8_h_sit: ['אפשר להזיז את המבט', 'You can look around'],
    c8_b_home: ['[E] — להיכנס הביתה', '[E] — Go in'], c8_b_homeT: ['להיכנס הביתה', 'Go in'],
    c8_b_dor: ['[E] — לעלות למצפה', '[E] — Go up to the lookout'], c8_b_dorT: ['לעלות למצפה', 'Go up to the lookout'],
    c8_b_take: ['[E] — לקחת כיסא', '[E] — Take a chair'], c8_b_takeT: ['לקחת כיסא', 'Take a chair'], c8_b_put: ['[E] — להניח כאן', '[E] — Put it here'], c8_b_putT: ['להניח כאן', 'Put it here'],
    c8_b_sit: ['[E] — לשבת', '[E] — Sit down'], c8_b_sitT: ['לשבת', 'Sit down'], c8_b_sip: ['לשתות קפה', 'Drink coffee'], c8_b_read: ['לפתוח את ההודעה', 'Open the message'], c8_b_pocket: ['להכניס לכיס', 'Put it away'],
    c8_4_q: ['להתחיל את הערב במצפה דור?', 'Start the evening at Mitzpe Dor?'], c8_4_qs: ['כל החבורה עולה לשם לשקיעה. הזמן החופשי בקציר נגמר כאן, וההתקדמות נשמרת.', 'The whole crew goes up there for the sunset. The free time in Katzir ends here, and your progress is saved.'],
    c8_4_yes: ['לשקיעה', 'To the sunset'], c8_4_no: ['עוד קצת זמן', 'A little longer'],
    c8_hm_t: ['בית ההורים של גפן', "Gefen's parents' house"], c8_hm_save: ['לשמור את המשחק', 'Save the game'], c8_hm_wear: ['להחליף בגדים', 'Change clothes'], c8_hm_eve: ['לצאת למצפה דור: הערב מתחיל', 'Leave for Mitzpe Dor: the evening starts'],
    c8_hm_day: ['הבגדים המקוריים', 'The original clothes'], c8_hm_navy: ['חליפת טרנינג כחולה', 'Navy tracksuit'], c8_hm_olive: ['חליפת טרנינג ירוקה', 'Olive tracksuit'], c8_hm_robe: ['חלוק. בבית מותר', 'Bathrobe. At home you may'], c8_hm_sh: ['משקפי שמש', 'Sunglasses'], c8_hm_note: ['החלוק נשאר לזמן החופשי. למשימות גפן יוצא לבוש.', 'The bathrobe is for free time. Gefen gets dressed for a mission.'],
    c8_hm_on: ['להוריד', 'Take off'], c8_t_saved: ['המשחק נשמר', 'Game saved'], c8_m_t: ['מפת ישראל', 'MAP OF ISRAEL'], c8_t_wet: ['המים עמוקים מדי. צריך לעקוף', 'The water is too deep. Go around'], c8_t_home: ['קציר · זמן חופשי, בלי מגבלה', 'Katzir · free time, no limit'],
    c8_r_a: ['רדיו הרכס 98.4', 'Ridge Radio 98.4'], c8_r_b: ['קול הוואדי 101', 'Voice of the Wadi 101'], c8_r_c: ['גלי לילה 88', 'Night Waves 88'], c8_r_d: ['כביש פתוח 105', 'Open Road 105'], c8_r_off: ['הרדיו כבוי', 'Radio off'],
    // bridge lines (between the scenes of the script, while the player drives or walks)
    c8_4_a1: ['קציר. לפה תמיד חוזרים.', 'Katzir. You always come back here.'], c8_4_a2: ['תריחו את זה. אורנים ואבק.', 'Smell that. Pines and dust.'], c8_4_a3: ['הידיים זוכרות לבד איפה לפנות.', 'My hands remember the turns on their own.'],
    c8_4_a4: ['אני קופץ להגיד שלום בבית. בשקיעה כולם במצפה.', 'Popping home to say hello. Sunset, everyone at the lookout.'], c8_4_a5: ['הפק״ל עליי!', "The coffee kit's on me!"], c8_4_a6: ['כיסאות עליי ועל ארז.', 'Chairs are on me and Erez.'],
    c8_4_a7: ['לך תגיד שלום להורים, אחי. ניפגש למעלה.', 'Go say hello to your parents, bro. Meet you up there.'], c8_4_nb: ['גפן? וואלה, חזרת הביתה!', "Gefen? Walla, you're back home!"],
    c8_4_b1: ['פק״ל קפה, חברים. כמו פעם.', 'Coffee kit, guys. Like old times.'], c8_4_b2: ['ארז, תפוס את הצד השני.', 'Erez, grab the other end.'], c8_4_b3: ['אני תופס, אתה מדבר.', "I'm grabbing. You're talking."],
    c8_4_b4: ['תראו איזה שמיים.', 'Look at that sky.'], c8_4_b5: ['שמיים כאלה אין בהוליווד.', "Hollywood hasn't got a sky like that."], c8_4_b6: ['חנה כמו גדול.', 'Parked like a champion.']
  });

  /* ============================================================================================ the modelled props */
  const PK = { A: null, N: {}, geo: {}, mat: {}, wait: null, ok: false };
  Object.assign(S, {
    kit8() { return PK.wait || (PK.wait = HIL.pack('il_props').then(p => { PK.A = p.A; for (const n of p.meta.nodes) PK.N[n.name] = n; PK.ok = true; return true; }).catch(e => { console.error('props', e); PK.wait = null; return false; })); },
    geo8(name) {
      if (PK.geo[name]) return PK.geo[name]; const m = PK.N[name], T = this.H.T; if (!m) return null; const n = m.nv, p = new Float32Array(n * 3), c = new Float32Array(n * 3), A = PK.A;
      for (let i = 0, a = m.v0 * 3; i < n * 3; i++, a++) { const k = i % 3; p[i] = A.p[a] * m.sc[k] + m.mn[k]; const q = A.c[a] / 255; c[i] = q * q * 4; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(A.n.slice(m.v0 * 3, (m.v0 + n) * 3), 3, true)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setIndex(new T.BufferAttribute(A.i.slice(m.i0, m.i0 + m.ni), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return (PK.geo[name] = g);
    },
    mat8(kind, rough, tint) {
      const key = kind + '|' + rough + '|' + (tint === undefined ? '' : tint); if (PK.mat[key]) return PK.mat[key]; const T = this.H.T, col = tint === undefined ? 0xffffff : this.lin8(tint); let m;
      if (kind === 'light') m = new T.MeshBasicMaterial({ vertexColors: true, color: 0xffffff }); else {
        m = new T.MeshStandardMaterial({ vertexColors: true, color: col, roughness: rough, metalness: kind === 'metal' ? 0.55 : kind === 'glass2' ? 0.3 : 0 });
        if (kind === 'glass') { m.transparent = true; m.opacity = 0.34; m.depthWrite = false; m.metalness = 0.1; m.roughness = 0.08; } if (kind === 'leaf') m.side = T.DoubleSide; if (kind === 'gem') { m.roughness = 0.03; m.metalness = 0.2; m.emissive = new T.Color(0x2a3a48); m.emissiveIntensity = 0.7; } }
      m.name = 'p8' + kind; return (PK.mat[key] = m);
    },
    // one or more nodes of the pack as a group: o { ry, rx, rz, s, parent, tint (for the pieces made in light grey), shadow }
    prop8(names, x, y, z, o) {
      o = o || {}; const T = this.H.T, g = new T.Group(); g.position.set(x, y, z); g.rotation.order = 'YXZ'; g.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); if (o.s) { if (typeof o.s === 'number') g.scale.setScalar(o.s); else g.scale.set(o.s[0], o.s[1], o.s[2]); }
      for (const n of [].concat(names)) { const geo = this.geo8(n), m = PK.N[n]; if (!geo) continue; const me = new T.Mesh(geo, this.mat8(m.kind, m.rough, /^(chairF|trolS|houseW)$/.test(n) ? o.tint : undefined)); me.name = n; me.castShadow = o.shadow !== false && m.kind !== 'light' && m.kind !== 'glass'; me.receiveShadow = m.kind !== 'light'; g.add(me); }
      if (o.parent) o.parent.add(g); else if (o.parent !== null) this.own(g); return g;
    }
  });

  /* ============================================================================================ the story's own places */
  const SETS = S.SETS8 = {}, TX = {};
  const tex8 = (k, w, h, draw) => { if (!TX[k]) { TX[k] = S.tex(w, h, draw); TX[k].c7 = false; } return TX[k]; };
  S.tex8 = tex8;
  HIL.onNear = (W, x, z) => {
    if (!PK.ok || !W || !W.scene || !S.H) return;
    for (const k of Object.keys(SETS)) { const s = SETS[k], d = hyp(s.at[0] - x, s.at[1] - z); if (s.g && s.g.parent !== W.scene) s.g = null;
      if (d < s.r) { if (!s.g) { s.g = new S.H.T.Group(); s.g.name = 'set-' + k; try { s.build(W, s.g); } catch (e) { console.error(e); } W.scene.add(s.g); } } else if (s.g && d > s.r * 1.35) { W.scene.remove(s.g); s.g.traverse(o => { if (o.isMesh && o.userData.pad) { o.geometry.dispose(); o.material.dispose(); } }); s.g = null; } }
    const m = PK.mat['light|0.6|']; if (m) { let k = 0; try { k = HLAKit.U.lamp.value; } catch (e) { k = 0; } m.color.setScalar(0.42 + 1.15 * clamp(k, 0, 1)); }
  };
  const pad = S.padG8 = (g, x, z, ry, w, d, tx, o) => { const m = S.pad8(x, z, ry, w, d, tx, Object.assign({ parent: g }, o)); m.userData.c7 = false; m.userData.pad = true; return m; };

  /* ---- the house of Gefen's parents, where Gefen grew up: an invented one, on a plot the map data leaves empty. The car stands in front of the wing with the door */
  const HX = 10182, HZ = -10623, HY = 388.8, DOOR = [HX + 5.3, HZ + 4.5], DRV = { x: HX + 6.8, z: HZ + 10.4, h: PI };
  S.HOME8 = { x: HX, y: HY, z: HZ, door: DOOR, drive: DRV };
  HIL.extra.push(
    { x0: HX - 5.5, x1: HX + 4, z0: HZ - 4.5, z1: HZ + 3.5, y0: 386, y1: 395.6, roof: true }, { x0: HX + 4, x1: HX + 7.2, z0: HZ - 3, z1: HZ + 2, y0: 386, y1: 392.4, roof: true },
    { x0: HX - 5.8, x1: HX + 0.6, z0: HZ + 3.5, z1: HZ + 7.5, y0: 386, y1: 389.9 }, { x0: HX + 3.8, x1: HX + 6.9, z0: HZ + 2, z1: HZ + 3.4, y0: 386, y1: 389.3 },
    { x0: HX - 13.9, x1: HX + 4.6, z0: HZ + 16.1, z1: HZ + 16.6, y0: 386, y1: 389.6 }, { x0: HX + 9.0, x1: HX + 13.6, z0: HZ + 16.1, z1: HZ + 16.6, y0: 386, y1: 389.6 });
  HIL.clear.push([HX - 15, HZ - 10, HX + 14.5, HZ + 18]);
  HIL.plant.push([HX - 10.2, HZ + 11.2, 3, 1.05], [HX - 11.2, HZ + 3.4, 4, 0.95], [HX - 10.8, HZ - 2.6, 4, 0.9], [HX + 11.4, HZ - 1.8, 3, 0.9], [HX + 11.8, HZ + 8.4, 1, 0.8], [HX - 3.5, HZ - 9.2, 0, 1.05], [HX + 8.6, HZ - 8.6, 1, 0.95]);
  for (let z = -8; z < 15; z += 1.7) HIL.plant.push([HX - 13.8, HZ + z, 7, 0.62 + (Math.abs(z * 7) % 3) * 0.05], [HX + 13.6, HZ + z, 7, 0.6 + (Math.abs(z * 5) % 3) * 0.05]);
  SETS.home = { at: [HX, HZ], r: 1200, build(W, g) {
    const gy = (x, z) => HIL.terrainH(x, z); S.prop8(['houseW', 'houseM', 'houseG', 'houseL', 'houseV'], HX, HY, HZ, { parent: g });
    const wall = (a, b) => { for (let x = a; x < b - 0.1; x += 2.38) S.prop8('gwall', HX + x + 1.19, gy(HX + x + 1.19, HZ + 16.35) + 0.02, HZ + 16.35, { parent: g }); };
    wall(-13.9, 3.0); S.prop8('gwall', HX + 3.4, gy(HX + 3.4, HZ + 16.35) + 0.02, HZ + 16.35, { parent: g }); wall(9.1, 13.5);
    for (const x of [4.75, 8.9]) S.prop8('gpillar', HX + x, gy(HX + x, HZ + 16.35), HZ + 16.35, { parent: g }); S.prop8('ggate', HX + 5.05, gy(HX + 5, HZ + 16) + 0.06, HZ + 16.1, { parent: g, ry: 1.72 }); S.prop8('ggate', HX + 8.6, gy(HX + 8.6, HZ + 16) + 0.06, HZ + 16.1, { parent: g, ry: 1.42 });
    // the drive and the path: grey paving; the garden: a lawn that somebody waters
    const pv = tex8('pave', 512, 512, (c, w, h) => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; c.fillStyle = '#85807a'; c.fillRect(0, 0, w, h); const n = 8, a = w / n; for (let j = 0; j < n * 2; j++) for (let i = -1; i < n; i++) { const v = 148 + r() * 38; c.fillStyle = 'rgb(' + (v | 0) + ',' + (v * 0.96 | 0) + ',' + (v * 0.89 | 0) + ')'; c.fillRect(i * a + (j & 1 ? a / 2 : 0) + 2, j * a / 2 + 2, a - 4, a / 2 - 4); } });
    const lw = tex8('lawn', 512, 512, (c, w, h) => { let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; c.fillStyle = '#4f6a2f'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = r(); c.strokeStyle = 'rgba(' + (60 + v * 70 | 0) + ',' + (95 + v * 62 | 0) + ',' + (34 + v * 28 | 0) + ',.55)'; const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 7, y - 4 - r() * 7); c.stroke(); } for (let i = 0; i < 26; i++) { const g2 = c.createRadialGradient(r() * w, r() * h, 2, r() * w, r() * h, 60); g2.addColorStop(0, 'rgba(150,140,70,.10)'); g2.addColorStop(1, 'rgba(150,140,70,0)'); c.fillStyle = g2; c.fillRect(0, 0, w, h); } });
    pad(g, HX - 0.1, HZ + 3.4, 0, 27.2, 25.6, lw, { up: 0.035 }); pad(g, HX + 6.85, HZ + 10.9, 0, 4.3, 11.4, pv, { up: 0.06 }); pad(g, HX + 5.3, HZ + 4.3, 0, 2.4, 2.4, pv, { up: 0.066 }); pad(g, HX + 6.85, HZ + 17.7, 0, 4.3, 3.4, pv, { up: 0.05, step: 1.2 });
    // under the pergola: a table and three chairs
    const G = S.geo({ rough: 0.7 }), y = HY + 0.3; G.cyl(0.52, 0.035, 0x5c4630, HX - 2.4, y + 0.68, HZ + 5.5, 20).cyl(0.045, 0.68, 0x2b2b2b, HX - 2.4, y, HZ + 5.5, 8).cyl(0.26, 0.03, 0x2b2b2b, HX - 2.4, y, HZ + 5.5, 14).cyl(0.05, 0.13, 0xb8b0a0, HX - 2.55, y + 0.715, HZ + 5.4, 10, 0.06); const gm = G.done(g); if (gm && gm.isMesh) gm.userData.c7 = false; for (const o of g.children) if (o.isMesh) o.userData.c7 = false;
    for (const [x, z, r, c] of [[-3.3, 5.7, 1.45, '#3f5a48'], [-1.5, 5.8, -1.5, '#3f5a48'], [-2.5, 4.5, 0.1, '#7a3a2e']]) S.prop8(['chairF', 'chairM'], HX + x, y, HZ + z, { parent: g, ry: r, tint: c });
  } };

  /* ---- trodden earth: the ground where people have always sat */
  const dirt8 = S.dirt8 = () => tex8('dirt', 512, 512, (c, w, h) => { let s = 21; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; c.clearRect(0, 0, w, h); const im = c.createImageData(w, h), d = im.data; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = (i / w - 0.5) * 2, y = (j / h - 0.5) * 2, a = Math.atan2(y, x), e = 0.78 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7 + 2) + 0.03 * Math.sin(a * 13), q = Math.hypot(x, y), k = clamp((e - q) / 0.24, 0, 1), n = 0.86 + r() * 0.2, o = (j * w + i) * 4; d[o] = 158 * n; d[o + 1] = 130 * n; d[o + 2] = 96 * n; d[o + 3] = 255 * k * k * (3 - 2 * k) * 0.9; } c.putImageData(im, 0, 0);
      for (let i = 0; i < 620; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.36 * w, v = 105 + r() * 90; c.fillStyle = 'rgba(' + (v | 0) + ',' + (v * 0.9 | 0) + ',' + (v * 0.74 | 0) + ',.8)'; c.beginPath(); c.ellipse(w / 2 + Math.cos(a) * q, h / 2 + Math.sin(a) * q, 1 + r() * 3.2, 0.8 + r() * 2, r() * 3, 0, 7); c.fill(); } });

  /* ---- Mitzpe Dor: the mapped viewpoint. The ground where people have always sat is trodden earth, and the view is open */
  const OD = PL.dor.spot, HV = ang(-0.808, 0.59), FV = [Math.sin(HV), Math.cos(HV)], RV = [-FV[1], FV[0]], qd = (a, b) => [OD[0] + RV[0] * a + FV[0] * (b + 1), OD[1] + RV[1] * a + FV[1] * (b + 1)];
  S.DOR8 = { q: qd, h: HV, park: [OD[0] + 20.5, OD[1] - 19.4] };
  HIL.clear.push({ x: OD[0], z: OD[1], r: 13 }, { x: OD[0] + 14, z: OD[1] - 20, r: 11 }, { x: OD[0] + 28, z: OD[1] - 10, r: 9 }, { x: OD[0] + 41, z: OD[1] - 3, r: 8 }, { x: OD[0], z: OD[1], fx: FV[0], fz: FV[1], len: 95, w: 0.62 });
  SETS.dor = { at: OD, r: 900, build(W, g) {
    const dt = dirt8();
    const p = qd(0, 1.2); pad(g, p[0], p[1], HV, 15, 13, dt, { up: 0.05, step: 0.9, alpha: true });
  } };

  /* ============================================================================================ clothes: what Gefen wears in this country (kept in kotc_il; the looks bought in Los Angeles stay as they are) */
  const WEAR = ['day', 'navy', 'olive', 'robe'], CLOTH = { navy: [0.45, 0.75, 1.9, 3.2], olive: [0.95, 1.15, 0.5, 3.4] }, person0 = S.person; S.WEAR8 = WEAR; S.CLOTH8 = CLOTH;
  S.person = function (id) {
    if (id !== 'gefen' || !this.CH || this.CH.n !== 8 || this.land !== 'il') return person0.call(this, id);
    const w = this.il8().wear || {}, free = this.step === 'h_kroam' || (this.CH.FREE && this.CH.FREE[this.step]), o = (w.o === 'robe' && !free) || WEAR.indexOf(w.o) < 0 ? 'day' : w.o; let r = null;
    try { if (o !== 'robe') r = person0.call(this, id); else { r = HModels.person('gefen', { outfit: 'combat' }); if (r.setKitLA) r.setKitLA(false); if (r.setOutfit) r.setOutfit('robe'); }
      const U = r && r.mesh && r.mesh.material && r.mesh.material.userData.hdU, c = CLOTH[o]; if (U && c) { U.hdTint.value = new this.H.T.Vector3(c[0], c[1], c[2]); U.hdLift.value = c[3]; } if (c && c[4] && r && this.jacket9) this.jacket9(r, c[4]); if (w.sh && r && r.setShades) r.setShades(true); } catch (e) { console.error(e); r = null; }
    return r || person0.call(this, id);
  };
  const STN = [['c8_r_a', 'il_home'], ['c8_r_d', 'il_drive'], ['c8_r_b', 'st_drive'], ['c8_r_c', 'st_race'], ['c8_r_off', null]];

  Object.assign(S, {
    // the car radio of this country: E while driving; radioNow8(): the track of the station that is on (null: switched off)
    radioNow8() { return STN[(this._rad8 === undefined ? 1 : this._rad8) % STN.length][1]; },
    radio8() { const n = this._rad8 = ((this._rad8 || 0) + 1) % STN.length; this.sfx('click', { vol: 0.6 }); try { HAudio.music(STN[n][1], { fade: 0.6 }); if (STN[n][1]) HAudio.musicIntensity(1.2); } catch (e) {} this.toast(STN[n][0], '#9fd0ff'); },
    // a kit car standing on the land, tilted to it
    stand8(rig, x, z, h, o) { const W = this.world(), s = Math.sin(h), c = Math.cos(h), y = HIL.ground(x, z), yf = HIL.ground(x + s * 1.35, z + c * 1.35), yb = HIL.ground(x - s * 1.35, z - c * 1.35), yl = HIL.ground(x + c * 0.8, z - s * 0.8), yr = HIL.ground(x - c * 0.8, z + s * 0.8); if (rig.group.parent !== W.scene) { W.scene.add(rig.group); if (!(o && o.keep)) this.props.push(rig); } rig.group.position.set(x, (yf + yb) / 2 * 0.5 + y * 0.5, z); rig.group.rotation.set(-Math.atan2(yf - yb, 2.7), h, Math.atan2(yl - yr, 1.6), 'YXZ'); return rig; },
    // a small thing in somebody's right hand (o.left: the left one): it follows the palm and stays upright (o.up, o.out: metres above the palm / towards the fingers); while the hand drinks it tilts
    hold8(id, obj, o) { const L = this._held8 && this._held8.run === this.run ? this._held8 : (this._held8 = Object.assign([], { run: this.run })); this.world().scene.add(obj); if (this.props.indexOf(obj) < 0) this.props.push(obj); const q = { id, obj, o: o || {} }; L.push(q); return { off() { const i = L.indexOf(q); if (i >= 0) L.splice(i, 1); if (obj.parent) obj.parent.remove(obj); } }; },
    heldTick8() { const L = this._held8; if (!L || L.run !== this.run) return; const v = this._hv8 || (this._hv8 = new this.H.T.Vector3()); for (const q of L) { const r = this.rigs && this.rigs[q.id]; const hd = r && (q.o.left ? r.handL : r.handR); if (!r || !hd || !r.group.parent) { q.obj.visible = false; continue; } hd.updateWorldMatrix(true, false); v.setFromMatrixPosition(hd.matrixWorld); const h = r.group.rotation.y, f = q.o.out === undefined ? 0.045 : q.o.out, s = r.c7 && r.c7.pose === 'sip' ? clamp(r.sipping || 0, 0, 1) : 0; q.obj.visible = r.group.visible; q.obj.position.set(v.x + Math.sin(h) * f, v.y + (q.o.up === undefined ? -0.02 : q.o.up), v.z + Math.cos(h) * f); q.obj.rotation.set(-0.95 * s, h, 0, 'YXZ'); } },
    // a seated person's hand goes somewhere: x to his left, y up, z ahead (metres, in his own space)
    reach8(id, x, y, z) { const r = this.rig(id); if (!r) return; r.reach = { x, y, z }; this.pose(id, 'handshake', 0.79); },
    inCar8(c, x, z, m) { const s = Math.sin(c.h), k = Math.cos(c.h), dx = x - c.x, dz = z - c.z; m = m || 0; return Math.abs(dx * s + dz * k) < 2.45 + m && Math.abs(dx * k - dz * s) < 1.1 + m; },
    /* ---- inside the house: save, change clothes, leave for the evening. R = the open country (roam8); o.rows(B) / o.act(id) add lines of their own */
    homeUI8(R, o) {
      o = o || {}; if (this.p7 || R.busy || R.mode !== 'foot') return; const he = LANG === 'he', w = R.w, b0 = { x: w.x, z: w.z, yaw: w.yaw }, cam0 = this.camFn, P = [HX + 5.35, HZ + 5.6], side = he ? -0.95 : 0.95; let tab = 'main'; R.hold(true); this.tipLine(''); for (let i = 0; i < 5; i++) this.label(i, null);
      const y = HIL.ground(P[0], P[1]), show = () => { const r = this.place('gefen', P[0], y, P[1], 0, 'idle'); w.rig = r; return r; }, swap = () => { const q = this.rigs && this.rigs.gefen; if (q) { if (q.group.parent) q.group.parent.remove(q.group); delete this.rigs.gefen; } show(); this.sfx('robeRustle'); };
      show(); this.cam([P[0] + side * 0.9, y + 1.42, P[1] + 3.7], [P[0] + side, y + 1.04, P[1]], 44); this.camFn = null; this.sfx('carDoorThunk', { vol: 0.25 });
      const end = () => { this.panel7Off(); this.camFn = cam0; w.x = b0.x; w.z = b0.z; w.yaw = b0.yaw; w.rig = this.rig('gefen'); this.place('gefen', w.x, HIL.ground(w.x, w.z), w.z, w.yaw, 'idle'); R.hold(false); if (o.done) o.done(); };
      this.panel7({ side: true, closeKey: 'KeyE', html: B => {
        const wr = this.il8().wear || {}; let h = `<h3>${t('c8_hm_t')}</h3>`;
        if (tab === 'main') { h += `<section><div class="row">${B('save', t('c8_hm_save'))}</div><div class="row">${B('wear', t('c8_hm_wear'))}</div>${o.eve ? `<div class="row">${B('eve', t('c8_hm_eve'))}</div>` : ''}${o.rows ? o.rows(B) : ''}</section>`; }
        else { h += '<section>'; if (WEAR.length > 4) h += this.wearGrid8(B); else for (const k of WEAR) { const on = (wr.o || 'day') === k; h += `<div class="row"><span>${t('c8_hm_' + k)}</span>${B('w_' + k, on ? '✓' : t('c7_b_wear'), { dis: on })}</div>`; } h += `<div class="row"><span>${t('c8_hm_sh')}</span>${B('sh', t(wr.sh ? 'c8_hm_on' : 'c7_b_wear'))}</div><div class="muted">${t('c8_hm_note')}</div></section>`; }
        return h + `<div class="foot">${B('close', t('c7_b_back'), { cls: 'go', key: 'KeyE' })}</div>`;
      }, act: id => {
        if (id === 'close') { if (tab !== 'main') { tab = 'main'; return; } this.at(0, end); return false; }
        if (id === 'save') { this.saveHome8(R); return; } if (id === 'wear') { tab = 'wear'; return; } if (id === 'eve') { this.at(0, () => { end(); o.eve(); }); return false; }
        const wr = Object.assign({}, this.il8().wear || {}); if (id === 'sh') { wr.sh = !wr.sh; this.il8Set({ wear: wr }); swap(); return; } if (id.slice(0, 2) === 'w_') { wr.o = id.slice(2); this.il8Set({ wear: wr }); swap(); return; }
        if (o.act) return o.act(id);
      } });
      this._homeUI = { end };
    },
    // the clothes as a grid of two columns (a long wardrobe)
    wearGrid8(B) { const o = (this.il8().wear || {}).o || 'day'; return '<div class="two">' + WEAR.map(k => B('w_' + k, `<span>${t('c8_hm_' + k)}</span>` + (o === k ? '<b>✓</b>' : ''), { dis: o === k })).join('') + '</div>'; },
    // the save point: the checkpoint (inside the story), the car and where it stands, the clothes; the wallet of both countries is written by itself
    saveHome8(R) { this.il8Set({ sx: Math.round(R.car.x * 10) / 10, sz: Math.round(R.car.z * 10) / 10, sh: Math.round(R.car.h * 100) / 100, shp: Math.round(R.car.hp * 100) / 100 }); if (this.step === 'h_kroam' && this.save) { this.cp = 'home'; this.save.cp = 'home'; this.persist(); } this.sfx('checkpoint', { vol: 0.8 }); this.toast('c8_t_saved', '#7dffb0'); },
    // the places of Katzir a roaming player can head for
    katzir8(eve) {
      const L = [{ id: 'home', n: 'c8_p_home', x: DOOR[0], z: DOOR[1], px: PL.home.at[0] + 8, pz: PL.home.at[1] - 3, r: 3, rf: 2.7, foot: true, btnT: () => t(Input.touchMode ? 'c8_b_homeT' : 'c8_b_home'), act: R => this.homeUI8(R, eve ? { eve } : null) }];
      if (eve) L.push({ id: 'dor', n: 'c8_p_dor', x: OD[0], z: OD[1], px: S.DOR8.park[0], pz: S.DOR8.park[1], r: 14, rf: 11, see: 900, foot: true, btnT: () => t(Input.touchMode ? 'c8_b_dorT' : 'c8_b_dor'), act: () => eve() });
      L.push({ id: 'shdema', n: 'c8_p_shdema', x: SHD[0], z: SHD[1], r: 14, see: 260 }, { id: 'gate', n: 'c8_p_entry', x: PL.gate.at[0], z: PL.gate.at[1], r: 14, see: 260 }); return L;
    }
  });
  const SHD = [9560, -10250];   // the middle of HaShedema street (snapped to the map when it is first used)
  try { HIL.load && Promise.resolve(HIL.load()).then(() => { let b = null, bd = 1e9; const R = HIL.D.R; for (let e = 0; e < R.len.length; e++) { const E = HIL.edge(e); if (E && E.name && E.name[0] === 'השדמה') { const p = (R.p0[e] + (R.pn[e] >> 1)) * 3, d = hyp(R.px[p] - 9560, R.px[p + 2] + 10250); if (d < bd) { bd = d; b = p; } } } if (b !== null) { SHD[0] = R.px[b]; SHD[1] = R.px[b + 2]; } }).catch(() => {}); } catch (e) {}

  /* ============================================================================================ h_katzir: home, through the streets */
  // (the card of a drive that was skipped on the map: the arrival itself is the same step whichever way it was reached)
  def8('h_katzir', 'il', function () { const j = this.jump8; return { at: PL.gate.at, preset: 'golden', card: j && j.home ? { b: t('c8_l_skip'), s: t('c8_l_skipS', { k: j.k }) } : null }; }, function () {
    this.jump8 = null; const run = this.run, il = this.il8(), Q = this.ride8(il.car), me = Q.me, G = { x: PL.home.at[0] + 8, z: PL.home.at[1] - 3, n: 'c8_p_home' }, W = this.useMap('golden', 0); if (!W) return; let over = false; const said = {};
    const L = (who, key) => [who, key, me.indexOf(who) >= 0 ? {} : { radio: true }], talk = (id, list) => { if (!said[id]) { said[id] = 1; this.lines(list); } };
    const drive = () => {
      if (run !== this.run) return; this.skipFn = null; this.cutLines(); this.cine(false); const at = this.start8(PL.gate.at[0], PL.gate.at[1], G);
      const St = this.drive8({ car: il.car, at: { x: at.x, z: at.z, h: at.h }, speed: 8, to: G, crew: me, free: true, tick: (dt, c, RS) => tick(dt, c, RS) }); if (!St) return; const cv = this.convoy8(Q.cv), tr = this.traffic8({ n: this.H.q === 'low' ? 2 : 4 }); for (const c of cv.list) c.v = 8;
      this.fadeIn(0.5); this.obj('c8_o4', ['c8_o4a']); this.tip7('c8_h_road', 7); this.music('il_home', 1.5); let rem = 1e9;
      const tick = (dt, c, RS) => {
        if (this.failing || over) return; cv.tick(dt, c); tr.tick(dt, c); rem = RS.cline.len - RS.pathS; if (RS.o.autoDrive) RS.limit = 14; this.carChip(() => this.go(this.step)); if (this.failing) return; const d = hyp(c.x - G.x, c.z - G.z);
        if (rem < 1150) talk('a', [L('nehorai', 'c8_4_a2')]); if (rem < 760) talk('b', [L('gefen', 'c8_4_a3')]); if (rem < 400) talk('c', [L('yoav', 'c8_4_a4'), L('dolev', 'c8_4_a5')]);
        if (d < 15 || (d < 34 && Math.abs(c.vf) < 1.5)) { over = true; const hp = RS.hp; this.k8Arr = { hp }; this.cut(() => this.go('h_kroam'), 0.45); }
      };
      this.winFn = () => { if (over) return; over = true; this.k8Arr = { hp: 1 }; this.go('h_kroam'); }; this.info = () => { const c = this.car(); return { rem: Math.round(rem), v: c ? +c.vf.toFixed(1) : 0, x: c ? Math.round(c.x) : 0, z: c ? Math.round(c.z) : 0, hp: this.rideS ? Math.round(this.rideS.hp * 100) : 0, tr: tr.cars.filter(q => q.on).length }; };
    };
    // the settlement from the air, the low sun on it
    this.cine(true); this.fadeIn(0.8); this.music('il_home', 1.8); this.amb8(0.35, { wind: 0.5, birds: 0.4 }); this.card8(4, 4.4); const y0 = HIL.ground(10440, -10480); this.cam([9930, y0 + 128, -9960], [10400, y0 + 4, -10450], 46); this.camTo([10110, y0 + 88, -10060], [10425, y0 + 4, -10470], 44, 5.6);
    this.skipFn = drive; this.lines([2.4, ['gefen', 'c8_4_a1'], 0.7, () => this.cut(drive, 0.35)]);
  });

  /* ============================================================================================ h_kroam: free time in Katzir, without a limit */
  def8('h_kroam', 'il', { at: PL.home.at, preset: 'golden' }, function () {
    const run = this.run, il = this.il8(), arr = this.k8Arr, me = this.ride8(il.car).me; this.k8Arr = null; if (!this.useMap('golden', 0)) return; this.cine(false);
    const near = il.sx !== undefined && hyp(il.sx - HX, il.sz - HZ) < 1600 && !arr, at = near ? { x: il.sx, z: il.sz, h: il.sh || 0 } : { x: DRV.x, z: DRV.z, h: DRV.h }, foot = near ? { x: DOOR[0], z: DOOR[1] + 1.6, yaw: 0 } : { x: DRV.x - 1.9, z: DRV.z + 0.4, yaw: PI - 0.25 };
    const eve = () => { if (R.busy) return; R.hold(true); this.ask8({ title: t('c8_4_q'), text: t('c8_4_qs'), yes: t('c8_4_yes'), no: t('c8_4_no'), onYes: () => { R.busy = true; this.k8Car = { id: il.car, x: R.car.x, z: R.car.z, h: R.car.h }; this.cut(() => this.go('h_dor'), 0.5); }, onNo: () => R.hold(false) }); };
    const places = () => this.katzir8(eve); let nb = 0, met = false, walkers = [];
    const R = this.roam8({ at, on: 'foot', foot, car: il.car, crew: ['gefen'], hp: arr ? arr.hp : il.shp || 1, traffic: this.H.q === 'low' ? 2 : 4, places, goal: 'home', scene: dt => scene(dt), extra: () => [] }); if (!R) return;
    this.mark8('home', null); this.fadeIn(0.6); this.obj('c8_o4', [{ t: 'c8_o4a', done: true }, { t: 'c8_o4b', cur: true }, { t: 'c8_o4c' }]); this.tip7('c8_h_kroam', 11); this.music('il_home', 1.2); this.amb8(0.3, { wind: 0.4, birds: 0.5 }); if (arr) this.toast('c8_t_home', '#7dffb0');
    // the friends who came along walk off to their own homes; a neighbour by the wall
    if (arr) { me.filter(q => q !== 'gefen').forEach((id, i) => { const x = DRV.x - 3.4 + i * 1.5, z = HZ + 18.6 + (i % 2) * 0.7; this.place(id, x, HIL.ground(x, z), z, PI, 'idle'); this.at(this.k(3.2 + i * 1.1), () => { if (run !== this.run) return; this.walkTo(id, x - 46 + i * 2, z - 4.2, 30, 'walk', () => { const r = this.rigs && this.rigs[id]; if (r) r.group.visible = false; }); walkers.push(id); }); }); this.lines([1.0, ['erez', me.indexOf('erez') >= 0 ? 'c8_4_a7' : 'c8_4_a7', me.indexOf('erez') >= 0 ? {} : { radio: true }], 0.5, ['ido', 'c8_4_a6', me.indexOf('ido') >= 0 ? {} : { radio: true }]]); }
    const NB = [HX - 8.4, HZ + 18.0]; { const r = this.place('civ3', NB[0], HIL.ground(NB[0], NB[1]), NB[1], 0.6, 'crossed'); if (r) nb = 1; }
    const scene = () => { if (walkers.length || arr) this.onLand8(me.filter(q => q !== 'gefen')); if (nb && !met && R.mode === 'foot' && hyp(R.x - NB[0], R.z - NB[1]) < 7) { met = true; const r = this.rig('civ3'); if (r) { r.group.rotation.y = ang(R.x - NB[0], R.z - NB[1]); this.pose('civ3', 'talk', 0.6); this.at(2.4, () => { if (run === this.run) this.pose('civ3', 'idle'); }); } this.say('neigh', 'c8_4_nb'); } };
    this.winFn = () => { this.go('h_dor'); }; this.test = { R, eve };
    if (this.T.bot) this.at(this.k(6), () => { if (run === this.run) this.go('h_dor'); });
  });

  /* ============================================================================================ h_dor: sunset at Mitzpe Dor */
  def8('h_dor', 'il', { at: OD, preset: 'golden' }, function () {
    const run = this.run, il = this.il8(), W = this.useMap('golden', 0); if (!W) return; const T3 = this.H.T, gy = (x, z) => HIL.ground(x, z), self = this; this.dropRigs(); this.mark8('dor', null); this.time('dusk', 95);
    // the seats: along the edge, facing the view, turned a little to each other (a = to the right, b = forward, turn)
    const SEAT = { gefen: [0, 0, 0], ido: [1.2, 0.14, 0.2], erez: [-1.2, 0.14, -0.2], yoav: [2.32, 0.66, 0.52], hadar: [-2.32, 0.66, -0.52], nehorai: [3.12, 1.62, 1.05], dolev: [-3.05, 1.6, -1.05] }, COL = { gefen: '#2c4a66', ido: '#3f5a48', erez: '#7a3a2e', yoav: '#4a4f57', hadar: '#8a5a2a', nehorai: '#2c4a66' };
    const FIRE = qd(-0.35, 2.25), BAG = qd(1.75, 2.35), at3 = id => { const s = SEAT[id], p = qd(s[0], s[1]); return { x: p[0], z: p[1], h: HV + s[2] }; };
    // the cars: the pickup with the chairs, the Niro on its way up the track, the player's own where he left it
    const blk = [], PU = { x: OD[0] + 7.6, z: OD[1] - 17.2, h: 2.72 }, pick = this.car8('ford').rig, niro = this.car8('niro').rig; this.stand8(pick, PU.x, PU.z, PU.h); blk.push(PU); const TAIL = [PU.x - Math.sin(PU.h) * 3.15, PU.z - Math.cos(PU.h) * 3.15];
    const own = this.k8Car; this.k8Car = null; if (il.car !== 'ford' && il.car !== 'niro') { let q = own && hyp(own.x - OD[0], own.z - OD[1]) < 130 && hyp(own.x - PU.x, own.z - PU.z) > 7 && hyp(own.x - OD[0], own.z - OD[1]) > 9 ? own : { x: OD[0] + 27.5, z: OD[1] - 24.5, h: -0.9 }; const r = this.car8(il.car).rig; this.stand8(r, q.x, q.z, q.h); try { r.setLights(false); } catch (e) {} blk.push(q); }
    const NP = this.path([[53.3, 6.8], [46, -0.2], [35.9, -6], [30.9, -9.8], [23.6, -16.4], [19.4, -20.2]].map(p => [OD[0] + p[0], OD[1] + p[1]]), 5), N = { s: 0, v: 5.4, x: 0, z: 0, h: 0, on: true }; { const k = NP.at(0, {}); N.x = k.x; N.z = k.z; N.h = k.h; this.stand8(niro, N.x, N.z, N.h); } this.seat8(niro, 'yoav', 'driver'); this.seat8(niro, 'hadar', 'passenger'); blk.push(N); try { niro.setLights(true); pick.setLights(false); } catch (e) {}
    // the coffee kit on its flat stone, Dolev's cool box, the chairs waiting folded in the pickup
    { const y = gy(FIRE[0], FIRE[1]); this.cyl(0.3, 0.1, 0x3a342c, FIRE[0], y - 0.03, FIRE[1], { seg: 9, r2: 0.27, rough: 1 }); this.prop8('burner', FIRE[0], y + 0.07, FIRE[1], { ry: 0.7 }); this.prop8('finjan', FIRE[0], y + 0.248, FIRE[1], { ry: 0.4 }); const fl = this.cyl(0.03, 0.045, 0x3a7aff, FIRE[0], y + 0.2, FIRE[1], { alpha: 0.7, emissive: 0x3a7aff, glow: 2.4, seg: 8, r2: 0.012 }); fl.castShadow = false; this.lamp(0xffa860, 0.5, 4, FIRE[0], y + 0.6, FIRE[1]);
      const b = gy(BAG[0], BAG[1]); this.prop8('pkal', BAG[0], b, BAG[1], { ry: HV + 2.4 }); this.prop8('jar', BAG[0] + 0.34, b + 0.005, BAG[1] - 0.1, {}); const cb = at3('dolev'), yb = gy(cb.x, cb.z); this.box(0.52, 0.34, 0.34, this.lin8('#2f6f9a'), cb.x, yb, cb.z, { ry: cb.h, rough: 0.5 }); this.box(0.54, 0.06, 0.36, this.lin8('#e8e6de'), cb.x, yb + 0.34, cb.z, { ry: cb.h, rough: 0.5 }); }
    const cups = {}, chairs = {}, chair = id => { const g = this.prop8(['chairF', 'chairM'], 0, 0, 0, { tint: COL[id] }); chairs[id] = { g, st: 'bed' }; return chairs[id]; };
    ['gefen', 'ido', 'erez', 'yoav', 'hadar', 'nehorai'].forEach((id, i) => { const c = chair(id), g = c.g; pick.group.add(g); g.position.set(-0.45 + (i % 3) * 0.45, 1.02 + Math.floor(i / 3) * 0.2, -1.3); g.rotation.set(-PI / 2, 0, 0); g.scale.set(0.8, 1, 0.26); });
    const take = (id, who) => { const c = chairs[id], r = this.rig(who); c.st = who; const g = c.g; if (g.parent) g.parent.remove(g); r.group.add(g); g.position.set(0, 0.52, 0.34); g.rotation.set(0.12, 0, 0); g.scale.set(1, 1, 0.24); this.sfx('robeRustle', { vol: 0.5 }); };
    const put = id => { const c = chairs[id], g = c.g, q = at3(id); if (g.parent) g.parent.remove(g); W.scene.add(g); if (this.props.indexOf(g) < 0) this.props.push(g); c.st = 'set'; const y = gy(q.x, q.z); g.position.set(q.x, y - 0.01, q.z); g.rotation.set(0, q.h, 0); g.scale.set(1, 1, 1); this.sfx('land', { vol: 0.35 }); };
    // the people
    const P0 = { gefen: [TAIL[0] - 2.2, TAIL[1] + 2.4, 2.4], ido: [TAIL[0] - 0.7, TAIL[1] + 0.3, PU.h], erez: [TAIL[0] + 0.9, TAIL[1] + 0.5, PU.h] };
    for (const id of ['ido', 'erez']) { const p = P0[id]; this.place(id, p[0], gy(p[0], p[1]), p[1], p[2], 'idle'); } { const p = qd(-0.95, 2.0); this.place('dolev', p[0], gy(p[0], p[1]), p[1], ang(FIRE[0] - p[0], FIRE[1] - p[1]), 'kneel'); const n = qd(1.6, 3.6); this.place('nehorai', n[0], gy(n[0], n[1]), n[1], HV + 0.1, 'crossed'); }
    const g0 = this.place('gefen', P0.gefen[0], gy(P0.gefen[0], P0.gefen[1]), P0.gefen[1], P0.gefen[2], 'idle'); this.bandage();
    const SITS = []; this.onLeave(() => { for (const r of SITS) { r.base = undefined; r.seatY = undefined; r.surfY = undefined; r.surfZ = undefined; } });
    const sit = (id, pose, k) => { const r = this.rig(id), q = at3(id); if (!r) return; r.base = 'sitLow'; r.seatY = id === 'dolev' ? 0.4 : 0.39; r.surfY = 0.5; r.surfZ = 0.55; SITS.push(r); if (r.group.parent !== W.scene) { if (r.group.parent) r.group.parent.remove(r.group); } this.place(id, q.x, gy(q.x, q.z), q.z, q.h, pose || 'sitLow', k === undefined ? 0.35 : k); r.group.position.y = gy(q.x, q.z); r.group.visible = true; };
    // Ido and Erez carry two chairs each, talking; the way there and back is their own
    let left = 4, w = null, ph = -1, hold = null, key = null, busy = false, step = 0; const MINE = ['nehorai', 'gefen'];
    const job = (id, list, side) => { const nx = () => { if (run !== this.run) return; const c = list.shift(), p = P0[id]; if (!c) { const q = at3(id); this.walkTo(id, q.x + RV[0] * side * 0.2 - FV[0] * 0.95, q.z + RV[1] * side * 0.2 - FV[1] * 0.95, 1.6, 'walk', () => { const r = this.rig(id); if (r) r.group.rotation.y = HV; this.pose(id, 'crossed'); }); return; }
      const go = () => { take(c, id); const q = at3(c), d = hyp(q.x - p[0], q.z - p[1]); this.walkTo(id, q.x - FV[0] * 0.55, q.z - FV[1] * 0.55, d / 1.55, 'carry', () => { put(c); left--; nx(); }); }, r = this.rig(id), d0 = hyp(r.group.position.x - p[0], r.group.position.z - p[1]); if (d0 > 0.6) this.walkTo(id, p[0], p[1], d0 / 1.9, 'walk', () => { r.group.rotation.y = PU.h; this.at(this.k(0.5), () => { if (run === this.run) go(); }); }); else go(); }; nx(); };
    const blocked = (x, z) => { for (const c of blk) if (this.inCar8(c, x, z, 0.25)) return true; if (hyp(x - FIRE[0], z - FIRE[1]) < 0.7) return true; for (const id of Object.keys(chairs)) if (chairs[id].st === 'set') { const q = at3(id); if (hyp(x - q.x, z - q.z) < 0.5) return true; } const c = at3('dolev'); return hyp(x - c.x, z - c.z) < 0.5; };
    // a ring on the ground where the next thing happens
    const ring = this.cyl(0.62, 0.03, 0xffc94a, 0, 0, 0, { alpha: 0.4, emissive: 0xffc94a, glow: 1.2, seg: 26 }); ring.castShadow = false; ring.visible = false; const mark = p => { ring.visible = !!p; if (p) ring.position.set(p[0], gy(p[0], p[1]) + 0.05, p[1]); };
    const target = () => (ph === 0 ? [TAIL[0], TAIL[1]] : ph === 1 ? [at3(MINE[0]).x, at3(MINE[0]).z] : ph === 2 ? [at3('gefen').x, at3('gefen').z] : null);
    const next = p => { ph = p; key = null; mark(target()); this.obj('c8_o4', [p === 0 ? 'c8_o4d' : p === 1 ? 'c8_o4e' : 'c8_o4f']); };
    const act = () => {
      if (busy) return; if (ph === 0) { take(MINE[0], 'gefen'); w.idle = 'carry'; hold = MINE[0]; next(1); } else if (ph === 1) { const id = MINE.shift(); put(id); hold = null; w.idle = 'idle'; if (id === 'nehorai') { this.say('nehorai', 'c8_4_b5', { bark: true }); } next(MINE.length ? 0 : 2); } else if (ph === 2) { busy = true; this.btns(null); mark(null); this.cut(talk, 0.4); }
    };
    const play = () => {
      if (run !== this.run || ph >= 0) return; this.skipFn = null; this.cutLines(); this.cine(false); if (N.on) { N.on = false; N.s = NP.len; const k = NP.at(NP.len, {}); N.x = k.x; N.z = k.z; N.h = k.h; this.stand8(niro, N.x, N.z, N.h, { keep: 1 }); } arriveN();
      w = this.walk8({ x: P0.gefen[0], z: P0.gefen[1], yaw: 2.6, rig: g0 }); w.pitch = -0.05; w.wall = blocked; this.fadeIn(0.35); this.tip7('c8_h_dor', 9); next(0); job('ido', ['ido', 'yoav'], 1); job('erez', ['erez', 'hadar'], -1); this.lines([2.6, ['ido', 'c8_4_b2'], 0.2, ['erez', 'c8_4_b3'], 5.5, ['hadar', 'c8_4_b4']]);
    };
    // Yoav and Hadar get out and come over
    let outN = false; const arriveN = () => { if (outN) return; outN = true; try { niro.setLights(false); } catch (e) {} this.sfx('carDoorThunk', { vol: 0.7 }); [['yoav', 1.45, 2.6], ['hadar', -1.45, -2.7]].forEach(([id, sd, a]) => { const x = N.x + Math.cos(N.h) * sd, z = N.z - Math.sin(N.h) * sd, r = this.rig(id); if (r.group.parent) r.group.parent.remove(r.group); this.place(id, x, gy(x, z), z, N.h, 'idle'); const m = [OD[0] + (sd > 0 ? 11.4 : 12.6), OD[1] - (sd > 0 ? 12.2 : 14.4)], q = qd(a, sd > 0 ? 3.0 : 2.9); this.walkTo(id, m[0], m[1], hyp(m[0] - x, m[1] - z) / 1.5, 'walk', () => this.walkTo(id, q[0], q[1], hyp(q[0] - m[0], q[1] - m[1]) / 1.5, 'walk', () => { const g = this.rig(id); if (g) g.group.rotation.y = HV; this.pose(id, id === 'hadar' ? 'crossed' : 'idle'); })); }); };
    /* ---- everyone sits: the four lines of the script, the laughter */
    const yS = gy(OD[0], OD[1]), V = (a, b, h, la, lb, lh, f) => { const p = qd(a, b), l = qd(la, lb); this.cam([p[0], Math.max(yS + h, gy(p[0], p[1]) + 0.5), p[1]], [l[0], yS + lh, l[1]], f); }, VT = (a, b, h, la, lb, lh, f, d) => { const p = qd(a, b), l = qd(la, lb); this.camTo([p[0], Math.max(yS + h, gy(p[0], p[1]) + 0.5), p[1]], [l[0], yS + lh, l[1]], f, d); };
    const talk = () => {
      ph = 5; this.walk = null; this.sticks = false; this.camFn = null; this.lookOn(false); this.moves = []; this.lateClear(); this.cutLines(); for (const id of Object.keys(chairs)) if (chairs[id].st !== 'set') put(id); for (const id of ['gefen', 'ido', 'erez', 'yoav', 'hadar', 'nehorai', 'dolev']) sit(id); this.tipLine(''); this.label(0, null); this.cine(true); this.fadeIn(0.5); this.obj(null); this.music('il_home', 2.2); this.amb8(0.35, { wind: 0.6, birds: 0.2, crickets: 0.25 });
      for (const id of ['yoav', 'hadar', 'erez']) this.pose(id, 'sitLow', 0.25); this.skipFn = relax; const R0 = ['gefen', 'ido', 'erez', 'yoav', 'hadar', 'nehorai', 'dolev'];
      this.lines([() => { V(-2.7, -4.6, 1.95, 0.5, 6, 0.9, 50); VT(-2.1, -4.0, 1.85, 0.6, 6, 0.95, 47, 6.5); }, 2.4, () => { V(0.7, 4.1, 1.2, 0, 0, 0.95, 40); VT(0.4, 3.5, 1.2, 0, 0, 0.98, 38, 6); this.pose('gefen', 'talk', 0.4); }, ['gefen', 'c8_4_g1'],
        () => { this.pose('gefen', 'sitLow', 0.35); V(0.3, 3.0, 1.25, 1.25, 0.1, 0.95, 38); this.pose('ido', 'talk', 0.6); }, ['ido', 'c8_4_i1'], () => { this.pose('ido', 'sitLow', 0.4); V(-0.9, 4.3, 1.35, -2.9, 1.5, 0.85, 42); this.reach8('dolev', -0.34, 0.74, 0.62); }, ['dolev', 'c8_4_d1'],
        () => { this.pose('dolev', 'sitLow', 0.8); V(1.1, 3.9, 1.35, 3.1, 1.6, 0.95, 38); jarUp(true); }, ['nehorai', 'c8_4_n1'], () => { V(-0.4, 6.4, 1.75, 0, 0.6, 0.75, 52); VT(-0.2, 7.4, 2.1, 0, 0.6, 0.75, 52, 4.5); for (const id of R0) this.pose(id, 'laugh', 1); this.sfx('laughCrew', { vol: 0.75 }); }, 3.2, () => { for (const id of R0) this.pose(id, 'sitLow', 0.35); jarUp(false); }, () => this.cut(relax, 0.4)]);
    };
    // the jar of "sugar" in Nehorai's hand
    let jar = null; const jarUp = on => { const r = this.rig('nehorai'); if (on) { if (jar) return; this.reach8('nehorai', -0.16, 0.99, 0.5); jar = this.hold8('nehorai', this.prop8('jar', 0, 0, 0, { parent: null }), { up: -0.03 }); } else if (jar) { jar.off(); jar = null; if (r) r.reach = undefined; } }; this.onLeave(() => jarUp(false));
    /* ---- the player sits: the view, the coffee, and after a while the phone */
    const relax = () => {
      if (run !== this.run || ph === 6) return; ph = 6; this.skipFn = null; this.cutLines(); this.cine(false); jarUp(false); for (const id of ['gefen', 'ido', 'erez', 'yoav', 'hadar', 'nehorai', 'dolev']) this.pose(id, 'sitLow', id === 'yoav' ? 0.05 : 0.35); this.fadeIn(0.4); this.lookOn(true); this.sticks = true; for (const id of CUPS) cup(id, true);
      const a = { yaw: HV, pitch: -0.04, y0: HV - 1.25, y1: HV + 1.25, p0: -0.4, p1: 0.45, rate: 0.9 }, q = at3('gefen'); aim = a; this.camFn = (dt, c) => { const cp = Math.cos(a.pitch), dx = Math.sin(a.yaw) * cp, dy = Math.sin(a.pitch), dz = Math.cos(a.yaw) * cp, ex = q.x - dx * 3.1 - Math.cos(a.yaw) * 0.55, ez = q.z - dz * 3.1 + Math.sin(a.yaw) * 0.55; this.putCam(c, [ex, Math.max(gy(q.x, q.z) + 1.72 - dy * 3.1, gy(ex, ez) + 0.5), ez], [q.x + dx * 9, gy(q.x, q.z) + 1.3 + dy * 9, q.z + dz * 9], 54); };
      cups.t = 0; this.obj('c8_o4', ['c8_o4g']); this.tip7('c8_h_sit', 6); step = 1; show(); this.at(this.k(8.5), () => { if (run === this.run && ph === 6) { step = 2; this.sfx('beep'); this.sfx('ui'); this.chip('msg', this.nameOf('victor'), t('c8_4_msgT'), '#ffc94a'); this.obj('c8_o4', ['c8_o4g', 'c8_o4h']); show(); } });
    };
    // the glasses of coffee: in the hand of whoever drinks, and somebody takes a sip every few seconds
    const CUPS = ['gefen', 'erez', 'hadar', 'nehorai', 'yoav'], glass = {}, turns = ['erez', 'hadar', 'nehorai', 'yoav']; let rt = 2.5, sipper = null;
    const cup = (id, on) => { if (on && !glass[id]) glass[id] = this.hold8(id, this.prop8(['glass', 'coffee'], 0, 0, 0, { parent: null, shadow: false }), { up: -0.045 }); else if (!on && glass[id]) { glass[id].off(); delete glass[id]; } };
    const sips = id => { const r = this.rig(id); if (!r) return; this.pose(id, 'sip', 1); if (r.c7) r.c7.t0 = 0.2 - (this.rigT % 5.6); };   // the drink starts now, not somewhere in its cycle
    const round = dt => { rt -= dt; if (rt > 0) return; if (sipper) { this.pose(sipper, 'sitLow', 0.35); sipper = null; rt = 1.6 + Math.random() * 2.4; } else { sipper = turns.shift(); turns.push(sipper); sips(sipper); rt = 2.9; } };
    const phoneUp = on => { const r = this.rig('gefen'); if (!r) return; if (on) this.reach8('gefen', -0.03, 0.8, 0.42); else r.reach = undefined; try { if (r.setPhone) r.setPhone(on); if (r.lookAt) { if (on) { const q = at3('gefen'); r.lookAt(new T3.Vector3(q.x + Math.sin(q.h) * 0.42, gy(q.x, q.z) + 0.72, q.z + Math.cos(q.h) * 0.42), 0.9); } else r.lookAt(null, 0); } } catch (e) {} }; this.onLeave(() => phoneUp(false));
    let aim = null, sip = 0; const drink = () => { if (sip > 0) return; sip = 2.9; sips('gefen'); this.sfx('robeRustle', { vol: 0.3 }); };
    const show = () => { if (step === 1) this.btns([{ id: 'sip', label: 'c8_b_sip', keys: ['KeyE'], fn: drink }], true); else if (step === 2) this.btns([{ id: 'read', label: 'c8_b_read', keys: ['KeyE'], fn: read }, { id: 'sip', label: 'c8_b_sip', keys: ['KeyF'], alt: true, fn: drink }], true); else this.btns([{ id: 'pocket', label: 'c8_b_pocket', keys: ['KeyE'], fn: pocket }], true); };
    // Victor's message: the case, and where tonight's deal is
    const img = new Image(); img.src = 'assets/il/il_case.jpg'; const big = on => { const p = this.$ && this.$.phone; if (p) { p.style.transformOrigin = 'top right'; p.style.transform = on ? 'scale(1.5)' : ''; } }; this.onLeave(() => big(false));
    const read = () => { step = 3; sip = 0; this.chipDel('msg'); cup('gefen', false); phoneUp(true); this.sfx('ui'); big(true); this.phone((c, cw, ch) => { c.fillStyle = '#0d1016'; c.fillRect(0, 0, cw, ch); try { if (img.width) c.drawImage(img, 0, 0, cw, ch); } catch (e) {} const g = c.createLinearGradient(0, ch * 0.45, 0, ch); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.88)'); c.fillStyle = g; c.fillRect(0, 0, cw, ch); c.fillStyle = 'rgba(8,10,14,.72)'; c.fillRect(0, 0, cw, 24); c.direction = LANG === 'he' ? 'rtl' : 'ltr'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#d8b45a'; c.font = '700 13px Rubik, system-ui, sans-serif'; c.fillText(t('c8_n_victor'), cw / 2, 12); c.fillStyle = '#fff'; c.font = '700 14px Rubik, system-ui, sans-serif'; c.fillText(t('c8_4_msg'), cw / 2, ch - 34, cw - 16); c.fillStyle = '#9fd0ff'; c.font = '600 12px Rubik, system-ui, sans-serif'; c.fillText('📍 ' + t('c8_4_msgL'), cw / 2, ch - 13, cw - 16); }, t('c8_4_msgT')); show(); };
    const pocket = () => {
      if (ph !== 6) return; ph = 7; this.btns(null); this.phone(null); big(false); this.sfx('robeRustle'); this.lookOn(false); this.sticks = false; this.camFn = null; this.obj(null); this.cine(true); phoneUp(false); this.pose('gefen', 'sitLow', 0.6); V(1.0, 3.1, 1.25, 0, 0, 0.98, 36); VT(0.8, 2.7, 1.25, 0, 0, 1.0, 34, 4); const end = () => { if (ph === 8) return; ph = 8; this.skipFn = null; this.cut(() => this.go('h_tohadera'), 0.8); }; this.skipFn = end;
      this.lines([0.9, ['gefen', 'c8_4_g2'], 0.3, () => { V(-3.4, -5.6, 2.6, 0.6, 7, 0.4, 52); VT(-4.2, -8.0, 5.2, 0.6, 9, 0.2, 52, 4.4); for (const id of ['ido', 'erez', 'dolev', 'nehorai']) this.pose(id, 'laugh', 0.7); this.sfx('laughCrew', { vol: 0.4 }); }, 3.0, end]);
    };
    this.sceneTick = dt => {
      this.rigsTick(dt); this.movesTick(dt); if (N.on) { const f = NP.len - N.s; N.v = Math.min(5.4, 0.5 + f * 0.55); N.s = Math.min(NP.len, N.s + N.v * dt); const k = NP.at(N.s, {}); N.x = k.x; N.z = k.z; N.h = k.h; this.stand8(niro, N.x, N.z, N.h, { keep: 1 }); try { for (const q of niro.wheels) if (q.spin) q.spin.rotation.x += N.v * dt / 0.34; } catch (e) {} if (f < 0.25) { N.on = false; arriveN(); } }
      if (ph < 5) this.onLand8(['ido', 'erez', 'yoav', 'hadar', 'nehorai', 'dolev'].filter(id => { const r = this.rigs && this.rigs[id]; return r && r.group.parent === W.scene; }));
      this.heldTick8(); if (sip > 0) { sip -= dt; if (sip <= 0 && step < 3) this.pose('gefen', 'sitLow', 0.35); } if (ph === 6) round(dt); if (ph === 6 && aim) this.aimTick(dt, aim);
      if (ph >= 0 && ph < 3 && w && !busy) {
        const p = target(), d = hyp(w.x - p[0], w.z - p[1]), rr = ph === 0 ? 1.9 : ph === 1 ? 1.25 : 1.6, wait = ph === 2 && left > 0;
        if (this.T.bot) { const v = 3.2 * (this.T.fast ? 3 : 1) * dt; if (d > rr * 0.6) { w.x += (p[0] - w.x) / d * v; w.z += (p[1] - w.z) / d * v; w.y = gy(w.x, w.z); } else if (!wait) act(); if (busy || ph >= 5) return; }
        if (hold && w.rig.c7 && w.moving > 0.05) { w.rig.c7.pose = 'carry'; } this.foot8(w); if (hold) { w.speed = Math.min(w.speed, 2.6); if (w.rig.c7) w.rig.c7.pose = 'carry'; }
        const n = d < rr && !wait, k = ph + (n ? 'n' : '-'); this.label(0, this.toScreen(p[0], gy(p[0], p[1]) + 1.25, p[1]), n ? '' : t(ph === 0 ? 'c8_o4d' : ph === 1 ? 'c8_o4e' : 'c8_o4f'), '#ffc94a');
        if (k !== key) { key = k; const T0 = Input.touchMode ? 'T' : ''; this.btns(n ? [{ id: 'use', text: t((ph === 0 ? 'c8_b_take' : ph === 1 ? 'c8_b_put' : 'c8_b_sit') + T0), keys: ['KeyE'], noKbd: true, fn: act }] : null, true); }
      }
      if (this.T.bot && ph === 6 && step === 2) read(); else if (this.T.bot && ph === 6 && step === 3 && !this._pk8) { this._pk8 = 1; this.at(this.k(2), () => { this._pk8 = 0; if (run === this.run) pocket(); }); }
    };
    // the track from above the spot: the Niro climbs up, Yoav parks it; Dolev already has the kit out; and what they came for
    this.cine(true); this.fadeIn(0.8); this.music('il_home', 1.6); this.amb8(0.35, { wind: 0.6, birds: 0.2, crickets: 0.25 }); const VO = (x, z, h, lx, lz, lh, f) => this.cam([OD[0] + x, gy(OD[0] + x, OD[1] + z) + h, OD[1] + z], [OD[0] + lx, gy(OD[0] + lx, OD[1] + lz) + lh, OD[1] + lz], f);
    VO(14.6, -11.4, 1.5, 34, -8, 0.7, 50); this.camTo([OD[0] + 13.4, gy(OD[0] + 13.4, OD[1] - 12.2) + 1.6, OD[1] - 12.2], [OD[0] + 20, gy(OD[0] + 20, OD[1] - 19.6) + 0.75, OD[1] - 19.6], 46, 6); this.skipFn = play;
    this.lines([4.6, ['nehorai', 'c8_4_b6'], () => { const p = qd(1.2, 4.6); V(1.0, 4.7, 1.2, -0.7, 2.0, 0.5, 40); }, ['dolev', 'c8_4_b1'], () => { V(-3.4, -3.2, 2.1, 0.6, 8, 0.7, 52); VT(-2.6, -2.8, 2.0, 0.9, 8, 0.8, 50, 3.4); }, 2.6, () => this.cut(play, 0.3)]);
    this.winFn = () => { if (ph < 5) { busy = true; talk(); } else if (ph === 5) relax(); else pocket(); }; this.test = { act, at3, target, relax, talk, read, pocket, get ph() { return ph; }, get step() { return step; }, get left() { return left; } };
    this.info = () => ({ ph, step, left, hold, x: w ? +w.x.toFixed(1) : 0, z: w ? +w.z.toFixed(1) : 0, chairs: Object.keys(chairs).map(k => k[0] + ':' + chairs[k].st).join(' ') });
  });
})();
