/* HCrewStory8 - mission 5, the rest of it (src/heist/crewstory8d.js):
   h_tohadera  23:40: the last kilometres into Hadera on the real roads (Route 65, Route 4, HaUman, HaMasger)
   h_garage    the garage behind the roller door: fists only, three rounds, three of the crew
   h_run       out of Hadera with Castel's cars and then the Israeli police behind: HaNassi, HaGiborim, Herbert Samuel, Route 65 and the dirt tracks
   h_case      in the fields: what is in the case, and what is not
   The roads, their names and the tracks are the map's; the garage's inside is this story's own room. */
(function () {
  'use strict';
  const S = window.HCrewStory8; if (!S || !S.def8 || !S.YARD8) return;
  const { clamp, lerp } = S, PI = Math.PI, hyp = Math.hypot, def8 = S.def8, YARD = S.YARD8, LK = S.LK9, HE = LK.HE, ang = (dx, dz) => Math.atan2(dx, dz);
  const YW = (x, z) => { const c = Math.cos(YARD.rot), s = Math.sin(YARD.rot); return [YARD.at[0] + x * c + z * s, YARD.at[1] - x * s + z * c]; };
  const GATE = YARD.gate8 = YW(-19.7, -16), IN = { x: -6042.5, z: -7713.8, h: -1.85 };                    // the street before the gate; Route 65, 4.6 km of road before it
  // the way out: through the town's centre, east on Route 65, then the tracks through the fields south of Pardes Hanna-Karkur
  const VIA = [[-7310, -4813], [-4697, -6324]], OUT = [-2970, -8061];

  C7_TEXT({
    c8_m_yard: ['החצר · רחוב המסגר', 'The yard · HaMasger St'], c8_t_m5: ['היהלומים אצלכם · הכונן חסר', 'You have the diamonds · the drive is missing'],
    c8_5_b4c: ['הדר, יואב ודולב יושבים בקורולה שני רחובות מפה. אם זה מתפוצץ, הם נכנסים.', 'Hadar, Yoav and Dolev are in the Corolla two streets away. If it blows up, they come in.'],
    // the garage (bridge lines)
    c8_g_i1: ['יש פה בלוני גז. אף אחד לא יורה.', 'There are gas cylinders in here. Nobody shoots.'], c8_g_t1: ['בלי נשק? סבבה. בידיים.', 'No guns? Fine. Hands, then.'],
    c8_g_n1: ['הגדול שלי.', 'The big one is mine.'], c8_g_g1: ['אמרתי לכם שאני רוצה ללכת לישון.', 'I told you I wanted to go to sleep.'], c8_g_d1: ['הדלת האחורית פתוחה. לא לשאול איך.', "The back door's open. Don't ask how."],
    c8_g_d2: ['יש מזוודה. אוכל אין.', 'Got the case. No food, though.'], c8_g_e1: ['סירנות. לאוטו, עכשיו.', 'Sirens. To the car, now.'],
    c8_g_o1: ['להפיל את השומרים', 'Take down the guards'], c8_g_o2: ['נהוראי: להפיל את הגדול', 'Nehorai: take down the big one'], c8_g_o3: ['דולב: לקחת את המזוודה', 'Dolev: take the case'],
    // the way out
    c8_r_e1: ['הם מאחורינו!', "They're behind us!"], c8_r_n1: ['ומשטרה. כמובן.', 'And police. Of course.'], c8_r_g1: ['על שוטרים לא יורים. רק נעלמים להם.', "We don't shoot at cops. We just disappear on them."],
    c8_r_i1: ['מחסום על שישים וחמש! יש רווח משמאל!', 'Roadblock on sixty-five! There is a gap on the left!'], c8_r_y1: ['תרדו לשדות אחריי. הם לא יאהבו את זה.', "Follow me down to the fields. They won't like it."],
    c8_r_h1: ['תכבו אורות!', 'Lights off!'], c8_r_g2: ['לא רואים אותנו. שקט.', "They can't see us. Quiet."], c8_r_h: ['הנוסעים יורים על הרכבים של קסטל · Q מחליף לנשק', "Your passengers shoot at Castel's cars · Q takes the gun"], c8_r_hT: ['הנוסעים יורים על הרכבים של קסטל · הכפתור מחליף לנשק', "Your passengers shoot at Castel's cars · the button takes the gun"],
    c8_b_dark: ['כיבוי אורות', 'Lights off'], c8_b_lit: ['הדלקת אורות', 'Lights on'], c8_t_dark: ['המשטרה מאבדת אתכם', 'The police are losing you'], c8_t_clean: ['התנערתם מהמשטרה', 'You lost the police'], c8_l_heat: ['מבוקשות', 'Wanted'], c8_h_darkT: ['כבו את האורות כדי להיעלם', 'Turn the lights off to disappear'],
    c8_m_field: ['השדות', 'The fields'], c8_o5g: ['לפתוח את המזוודה', 'Open the case'], c8_b_open: ['לפתוח', 'Open'],
    // the case
    c8_c_d1: ['נו, תפתח כבר.', 'Go on, open it.'], c8_c_n1: ['וואלה. אמיתיים.', 'Damn. Real ones.'], c8_c_i1: ['והכונן?', 'And the drive?'], c8_c_e1: ['הוא ידע שנגיע לזה.', 'He knew we would get to it.'], c8_c_h1: ['אז תל אביב.', 'Tel Aviv, then.'], c8_c_d2: ['בתל אביב יש אוכל בשעה כזאת.', 'In Tel Aviv there is food at this hour.']
  });

  Object.assign(S, {
    // who sits where tonight: four in the player's car (behind a motorbike the other three drive the Corolla); the last three wait in the Kia, or in the Corolla when the Kia is taken
    night8() { const car = this.il8().car || 'corolla', solo = car === 'bike', four = ['gefen', 'erez', 'ido', 'nehorai']; return { car, solo, four, me: solo ? ['gefen'] : four, cv: solo ? [{ car: 'corolla', crew: ['ido', 'erez', 'nehorai'] }] : [], run: solo ? 'corolla' : car, other: car === 'niro' ? 'corolla' : 'niro' }; },
    // the yard as it is seen from the street, with a fence a car cannot drive through
    // shut: the sliding gate is closed (the open country)
    yardSet8(W, shut) {
      if (shut) { const G = this.geo({ metal: 0.5, rough: 0.55 }), a = YW(-13.55, -16.2), y = HIL.ground(a[0], a[1]), c = this.lin8('#3c4a55'); for (const h of [0.12, 1.05, 1.95]) G.box(0.07, 0.08, 9.8, c, a[0], y + h, a[1], YARD.rot); for (let z = -21; z <= -11.4; z += 0.3) { const p = YW(-13.55, z); G.box(0.035, 1.9, 0.035, c, p[0], y + 0.1, p[1], YARD.rot); } G.done(); }
      const A = this.still8(Object.assign({ build: this.yard8 }, YARD), W), own = []; for (const [z0, z1] of shut ? [[-29.1, 11.9]] : [[-29.1, -21], [-11.4, 11.9]]) for (let z = z0 + 0.8; z < z1; z += 1.5) { const p = YW(-13.5, z), y = HIL.ground(p[0], p[1]); own.push({ x0: p[0] - 0.55, x1: p[0] + 0.55, z0: p[1] - 0.75, z1: p[1] + 0.75, y0: y - 1, y1: y + 2.2 }); }
      HIL.extra.push(...own); this.onLeave(() => { for (const e of own) { const i = HIL.extra.indexOf(e); if (i >= 0) HIL.extra.splice(i, 1); } }); return A;
    },
    // the way out of Hadera, as one line on the map's roads -> { pts [[x, y, z]...], dirt: where the tracks begin (metres) }
    runWay8() {
      const D = HIL.D.R, legs = []; let from = [GATE[0], GATE[1]], n = 0, dirt = 0, len = 0; const pts = [];
      for (const to of VIA.concat([OUT])) { const last = to === OUT, q = HIL.route(from[0], from[1], to[0], to[1], last ? { avoid: e => (D.cls[e] === 8 || (D.fl[e] & 128)) ? 0 : 400 } : {}); if (!q) return null; legs.push(q); from = to; }
      for (const q of legs) { if (++n === legs.length) dirt = len; for (const p of q.pts) { const l = pts[pts.length - 1]; if (l) { const d = hyp(p[0] - l[0], p[2] - l[2]); if (d < 0.3) continue; len += d; } pts.push(p); } } return { pts, dirt, len };
    }
  });

  /* ============================================================================================ 23:40, the way in */
  def8('h_tohadera', 'il', { at: [IN.x, IN.z], preset: 'night' }, function () {
    const run = this.run, N = this.night8(), F = this.save.flags; F.deal = 0; F.gar = 0; this.skipFn = null; this.cine(false); this.rollOff8(); this.dropRigs(); this.clearProps(); const W = this.useMap('night', 0); if (!W) return; this.yardSet8(W);
    let over = false; const said = {}, to = { x: GATE[0], z: GATE[1], n: 'c8_m_yard' };
    const St = this.drive8({ car: N.car, at: IN, speed: 20, to, crew: N.me, free: true, tick: (dt, c, RS) => tick(dt, c, RS) }); if (!St) return; const cv = N.cv.length ? this.convoy8(N.cv) : null, tr = this.traffic8({ n: { high: 6, med: 4, low: 2 }[this.H.q] }); if (cv) for (const c of cv.list) c.v = 20;
    this.fadeIn(0.9); this.card8(5, 4.4); this.obj('c8_o5', ['c8_o5a']); this.tip7('c8_h_way', 7); this.music('st_tense', 0.8); this.amb8(0.3, { night: 1 });
    const L = (who, key) => [who, key, N.me.indexOf(who) >= 0 ? {} : { radio: true }], talk = (id, list) => { if (said[id]) return; said[id] = 1; this.lines(list); };
    const arrive = () => { if (over) return; over = true; this.btns(null); this.tipLine(''); this.cutLines(); this.cut(() => this.go('h_deal'), 0.7); }; let len0 = 0, rem = 1e9;
    const tick = (dt, c, RS) => {
      if (this.failing || over) return; if (cv) cv.tick(dt, c); tr.tick(dt, c); rem = RS.cline.len - RS.pathS; if (!len0) len0 = rem; const done = Math.max(0, len0 - rem); if (RS.o.autoDrive) RS.limit = 24; this.carChip(() => this.go('h_tohadera')); if (this.failing) return;
      if (done > 170) talk('a', [L('gefen', 'c8_5_b1'), 0.4, L('nehorai', 'c8_5_b2'), L('ido', 'c8_5_b3')]); if (done > 1500) talk('b', [L('gefen', N.other === 'niro' ? 'c8_5_b4' : 'c8_5_b4c')]); if (done > 2700) talk('c', [L('erez', 'c8_5_b5'), 0.3, L('nehorai', 'c8_5_b6')]);
      if (hyp(c.x - GATE[0], c.z - GATE[1]) < 15) arrive();
    };
    this.winFn = arrive; this.test = { arrive, rem: () => rem, tr }; this.info = () => { const c = this.car(); return { rem: Math.round(rem), v: c ? +c.vf.toFixed(1) : 0, x: c ? Math.round(c.x) : 0, z: c ? Math.round(c.z) : 0, hp: this.rideS ? Math.round(this.rideS.hp * 100) : 0 }; };
  });

  /* ============================================================================================ the garage */
  const wallPic = (S1, key, w, h, draw) => LK.ctex(S1, key, w, h, draw);
  const TOOLS = S1 => wallPic(S1, 'tools', 512, 192, (c, w, h) => {
    c.fillStyle = '#3f4a3a'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 10; y < h; y += 16) for (let x = 10; x < w; x += 16) c.fillRect(x, y, 3, 3);
    const wr = (x, y, l, k) => { c.save(); c.translate(x, y); c.strokeStyle = '#c3c9cf'; c.lineWidth = 7 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, l); c.stroke(); c.lineWidth = 6 * k; c.beginPath(); c.arc(0, -8 * k, 9 * k, 0.9, 5.4); c.stroke(); c.restore(); };
    for (let i = 0; i < 9; i++) wr(30 + i * 24, 34, 110 - i * 9, 1 - i * 0.05); for (let i = 0; i < 5; i++) { const x = 268 + i * 26; c.fillStyle = ['#c1272d', '#e0a92e', '#2b5f93', '#c1272d', '#23262b'][i]; c.fillRect(x, 30, 13, 44); c.fillStyle = '#c3c9cf'; c.fillRect(x + 4, 74, 5, 66 - i * 6); } c.fillStyle = '#6b4a2a'; c.fillRect(420, 60, 10, 100); c.fillStyle = '#9aa1a8'; c.fillRect(400, 34, 52, 26); c.strokeStyle = '#d8dce0'; c.lineWidth = 6; c.beginPath(); c.arc(484, 90, 20, 0, 7); c.stroke(); });
  const board = (S1, key, w, h, bg, rows) => wallPic(S1, key, w, h, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 8; c.strokeRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; for (const [text, y, size, col] of rows) { c.fillStyle = col; c.font = '700 ' + size + 'px ' + HE; c.fillText(text, W / 2, y * H, W * 0.9); } });
  function garageRoom() {
    const sc = this.useRoom({ bg: 0x07080b, fog: [0x0b0d12, 22, 60], sky: 0xaebad0, gnd: 0x2a2520, amb: 0.42, sun: 0.12, sunC: 0xdfe8ff, exposure: 1.02, grade: 0.2 }), T = this.H.T, K = HLAKit, lin = h => this.lin8(h), bx = (w, h, d, col, x, y, z, o) => this.box(w, h, d, lin(col), x, y, z, o);
    const rep = (key, tex, u, v) => { const e = LK.ctex(this, key, 4, 4, () => {}); if (!e._src) { e._src = 1; e.image = tex.image; e.wrapS = e.wrapT = T.RepeatWrapping; e.repeat.set(u, v); e.needsUpdate = true; } return e; };
    // the shell: a concrete floor, sheet-metal walls on a low block wall, trusses and tubes under the roof
    bx(18.4, 0.2, 14.4, 0x9a968c, 0, -0.2, 0, { mat: this.mat(lin(0xb9b4a8), { map: rep('gfloor', LK.concrete(this), 3, 2.4), rough: 0.7 }), shadow: false });
    const wm = this.mat(lin(0xe6e9ea), { map: rep('gwall', LK.sheet(this, '#8f9a9f'), 5, 2), rough: 0.75, metal: 0.15 }), WL = (w, x, z, ry, y, h) => bx(w, h === undefined ? 5.4 : h, 0.14, 0, x, y || 0, z, { mat: wm, ry, shadow: false });
    WL(18.4, 0, 7.1, 0); WL(14.4, -9.1, 0, PI / 2); WL(14.4, 9.1, 0, PI / 2); WL(2.9, -7.7, -7.1, 0); WL(3.0, -0.5, -7.1, 0); WL(3.9, 7.2, -7.1, 0); WL(18.4, 0, -7.1, 0, 3.6, 1.8); for (const [w, x, z, ry] of [[18, 0, 6.98, 0], [14, -8.98, 0, PI / 2], [14, 8.98, 0, PI / 2]]) bx(w, 1.1, 0.12, 0x5d6d74, x, 0, z, { ry, shadow: false });
    bx(18.4, 0.1, 14.4, 0x2b2f33, 0, 5.4, 0, { shadow: false }); for (const z of [-4.6, 0, 4.6]) { bx(18, 0.16, 0.12, 0x4a4f54, 0, 5.02, z, { shadow: false }); bx(18, 0.1, 0.1, 0x4a4f54, 0, 4.62, z, { shadow: false }); for (let x = -8.4; x < 8.6; x += 1.2) bx(0.05, 0.5, 0.05, 0x4a4f54, x, 4.62, z, { rz: (Math.round(x / 1.2) % 2 ? 1 : -1) * 0.7, shadow: false }); }
    for (const [x, z] of [[-4.6, -3], [0.8, -3], [0.8, 2.6], [6, -3], [6, 2.6], [-4.6, 5]]) { bx(1.7, 0.07, 0.2, 0x8d9298, x, 4.5, z, { shadow: false }); bx(1.6, 0.05, 0.1, 0xffffff, x, 4.45, z, { emissive: 0xe6f0ff, glow: 2.2, shadow: false }); }
    if (this.H.q !== 'low') { this.lamp(0xe6efff, 1.15, 15, 0.8, 4.1, -2.4); this.lamp(0xe6efff, 0.95, 13, 1.6, 4.1, 3.2); this.lamp(0xffc88c, 0.8, 9, -4.4, 2.6, 5.4); } else this.roomL.hemi.intensity = 0.95;
    // the street side: the yard's light under the half-raised door, the other one down
    const dm = this.mat(0xffffff, { map: LK.slats(this), rough: 0.5, metal: 0.4 }); bx(4.2, 2.6, 0.08, 0, -4.1, 1.05, -7.06, { mat: dm, shadow: false }); bx(4.2, 3.6, 0.08, 0, 3.1, 0, -7.06, { mat: dm, shadow: false }); this.box(4.2, 1.1, 0.02, 0x1c2230, -4.1, 0, -7.2, { emissive: 0x6f7f9c, glow: 0.35, shadow: false }); for (const x of [-6.28, -1.92, 0.92, 5.28]) bx(0.16, 3.7, 0.24, 0xb03a2e, x, 0, -7.0, { shadow: false }); for (const x of [-4.1, 3.1]) bx(4.5, 0.18, 0.26, 0xb03a2e, x, 3.62, -7.0, { shadow: false });
    // the back: an office window with a light in it, the back door
    bx(3.0, 1.3, 0.05, 0x2a2622, -4.4, 1.15, 6.98, { shadow: false }); this.box(2.8, 1.1, 0.02, 0x3a2a18, -4.4, 1.25, 6.94, { emissive: 0xffc98a, glow: 0.55, shadow: false }); for (const x of [-5.3, -4.4, -3.5]) bx(0.05, 1.2, 0.05, 0x2a2622, x, 1.2, 6.92, { shadow: false }); bx(1.16, 2.24, 0.08, 0x23272b, 6.4, 0, 6.99, { shadow: false }); const door = new T.Group(); door.position.set(5.88, 0, 6.92); this.own(door); bx(1.04, 2.12, 0.06, 0x4c6a52, 0.52, 0, 0, { parent: door }); bx(0.12, 0.04, 0.08, 0xb9bdc2, 0.92, 1.02, -0.05, { parent: door }); this.box(1.0, 2.08, 0.02, 0x05070c, 6.4, 0, 7.0, { shadow: false });
    this.box(0.5, 0.18, 0.04, 0x0a3a1c, 6.4, 2.36, 6.92, { emissive: 0x2ac46a, glow: 1.0, shadow: false });
    // the lift with a car on it, a second car, a bench with the tools, tyres, drums, the cylinders
    const veh = (kind, color, x, y, z, h, o) => { let r = null; try { r = K.vehicle(kind, Object.assign({ color, seed: 6, lights: false }, o || {})); } catch (e) { return null; } r._own = true; r.group.position.set(x, y, z); r.group.rotation.y = h; sc.add(r.group); this.props.push(r); return r; };
    for (const x of [-6.35, -2.95]) { bx(0.34, 3.5, 0.3, 0x2b5f93, x, 0, 2.2); bx(0.6, 0.05, 0.9, 0x23303c, x, 0, 2.2); bx(0.2, 0.62, 0.36, 0x1d2a36, x + (x < -4 ? 0.2 : -0.2), 1.35, 2.2); for (const z of [1.1, 3.3]) bx(1.1, 0.09, 0.12, 0xe0a92e, x + (x < -4 ? 0.55 : -0.55), 1.62, z, { ry: (x < -4 ? 1 : -1) * (z < 2 ? 0.3 : -0.3) }); } bx(3.7, 0.12, 0.2, 0x2b5f93, -4.65, 3.44, 2.2); veh('il_hatch', '#c9ccd0', -4.65, 1.72, 2.2, 0, { seed: 14 }); veh('il_sedan', '#23364a', 6.1, 0, -2.2, PI, { seed: 11, damage: 0.35 });
    bx(0.72, 0.08, 4.4, 0x7a5a38, -8.55, 0.88, -3.2); bx(0.62, 0.82, 4.2, 0x3a3f44, -8.6, 0.05, -3.2); this.pic(4.0, 1.5, TOOLS(this), -8.97, 1.95, -3.2, { ry: PI / 2, lit: false }); bx(0.3, 0.2, 0.42, 0x2b5f93, -8.5, 0.96, -4.6); bx(0.24, 0.12, 0.3, 0x9aa1a8, -8.46, 0.96, -2.2); bx(0.34, 0.26, 0.5, 0xc1272d, -8.5, 0.96, -1.5);
    const kp = (n, o, x, z, ry) => { let g = null; try { g = K.prop(n, o); } catch (e) { return; } g.position.set(x, 0, z); g.rotation.y = ry || 0; sc.add(g); this.props.push(g); }; kp('tyres', { n: 6 }, 8.3, 4.6, 0); kp('tyres', { n: 6, seed: 4 }, 8.3, 3.7, 1); kp('tyres', { n: 5, seed: 7 }, 8.2, 5.6, 2); kp('drum', { color: 1 }, -8.4, 0.2, 0); kp('drum', { color: 3 }, -8.3, 1.0, 1); kp('drum', { color: 4 }, 0.6, 6.5, 2); kp('pallets', { n: 4 }, 3.0, 6.1, 0);
    for (const [x, col, h] of [[-8.6, 0xb8252b, 1.35], [-8.24, 0x2b5f93, 1.35], [-7.88, 0x2a2d31, 1.1]]) { this.cyl(0.13, h, lin(col), x, 0, 6.5, { rough: 0.35 }); this.cyl(0.13, 0.12, lin(col), x, h, 6.5, { r2: 0.05, rough: 0.35 }); this.cyl(0.05, 0.1, lin(0xb9bdc2), x, h + 0.12, 6.5, {}); } bx(1.2, 0.04, 0.04, 0xb9bdc2, -8.24, 0.8, 6.36, { shadow: false });
    // the engine on its hoist
    bx(0.12, 2.3, 0.12, 0xc1272d, 2.0, 0, 5.5); bx(1.5, 0.12, 0.12, 0xc1272d, 1.5, 2.2, 5.5); for (const z of [5.1, 5.9]) bx(1.6, 0.1, 0.1, 0xc1272d, 1.5, 0.05, z); bx(0.02, 0.7, 0.02, 0x9aa1a8, 0.95, 1.5, 5.5); bx(0.52, 0.46, 0.62, 0x5d6166, 0.95, 1.02, 5.5); bx(0.36, 0.16, 0.5, 0x3a3d41, 0.95, 1.48, 5.5);
    // what hangs on the walls
    this.pic(0.9, 0.9, board(this, 'nosmoke', 256, 256, '#e9e4d8', [['אסור', 0.34, 74, '#c1272d'], ['לעשן', 0.68, 74, '#c1272d']]), -7.2, 2.2, 6.9, { ry: PI, lit: false }); this.pic(1.5, 1.1, board(this, 'prices', 512, 380, '#1d3a2c', [['מחירון', 0.16, 62, '#f4e6b0'], ['טיפול קטן — יקר', 0.38, 44, '#e8ece8'], ['טיפול גדול — יקר מאוד', 0.58, 44, '#e8ece8'], ['ייעוץ — גם עולה', 0.78, 44, '#e8ece8']]), 8.96, 2.5, 0.8, { ry: -PI / 2, lit: false }); this.pic(1.7, 0.5, board(this, 'resp', 512, 150, '#d9a92e', [['ההנהלה לא אחראית לכלום', 0.52, 46, '#16181c']]), -0.6, 2.5, 6.98, { ry: PI, lit: false });
    return { sc, door };
  }
  // where nobody can walk: the lift, the car, the bench, the hoist, the piles along the walls
  const GB = { bounds: { x0: -8.0, x1: 7.7, z0: -6.2, z1: 6.1 }, blocks: [{ x0: -6.6, x1: -2.7, z0: 0.1, z1: 4.3 }, { x0: 5.1, x1: 7.1, z0: -4.6, z1: 0.2 }, { x0: 0.5, x1: 2.4, z0: 4.9, z1: 6.2 }, { x0: 2.3, x1: 3.8, z0: 5.4, z1: 6.4 }], camB: { x0: -8.4, x1: 8.4, z0: -6.6, z1: 6.6 } };
  def8('h_garage', 'il', { at: YARD.at, preset: 'night' }, function () {
    const run = this.run, F = this.save.flags, R = garageRoom.call(this), H = this.H; let ph = F.gar | 0, B = null, doorA = 0, doorT = 0, tt = 0, carry = null, over = false; this.sticks = false; this.walk = null; this.music('st_fight', 1); this.amb8(0.2, { night: 1 });
    const T3 = H.T, held = new T3.Vector3(), cs = this.case8(0, 0, 0, 0, 0, { parent: null }); R.sc.add(cs); this.props.push(cs);
    const inHand = dt => { void dt; const r = carry && this.rigs && this.rigs[carry]; if (!r || !r.handR || !r.group.parent) return; r.handR.updateWorldMatrix(true, false); held.setFromMatrixPosition(r.handR.matrixWorld); cs.position.set(held.x, held.y - 0.3, held.z); cs.rotation.set(0, r.group.rotation.y + PI / 2, 0); };
    // the others fight as well: pairs that trade blows by themselves
    const pairs = [{ a: 'erez', b: 'kasman1', x: -5.4, z: -3.6, h: PI / 2 + 0.3, o: 0 }, { a: 'ido', b: 'kasman6', x: 6.6, z: 2.6, h: 0.4, o: 1.1 }]; const PO = [[0.0, 0.34, 'jab', 'hurt'], [0.5, 0.4, 'cross', 'boxBlock'], [1.3, 0.5, 'boxBlock', 'hook'], [2.1, 0.46, 'hook', 'hurt'], [2.8, 0.44, 'hurt', 'cross']];
    for (const q of pairs) { const sx = Math.sin(q.h) * 0.62, sz = Math.cos(q.h) * 0.62; this.put(q.a, q.x - sx, 0, q.z - sz, q.h, 'box'); this.put(q.b, q.x + sx, 0, q.z + sz, q.h + PI, 'box'); }
    const spar = () => { for (const q of pairs) { if (q.done) { q.dt = Math.min(1, (q.dt || 0) + 0.03); this.pose(q.b, 'dieBack', q.dt); this.pose(q.a, 'guard', 1); continue; } const u = (tt + q.o) % 3.4; let pa = 'box', pb = 'box', k = 1; for (const s of PO) if (u >= s[0] && u < s[0] + s[1]) { pa = s[2]; pb = s[3]; k = (u - s[0]) / s[1]; if (!q.snd && k > 0.4) { q.snd = 1; this.sfx('meleeHit', { vol: 0.2 }); } } if (pa === 'box') q.snd = 0; this.pose(q.a, pa, /hurt|Block/.test(pa) ? 1 : k); this.pose(q.b, pb, /hurt|Block/.test(pb) ? 1 : k); } };
    this.sceneTick = dt => { tt += dt; doorA += clamp(doorT - doorA, -3 * dt, 3 * dt); R.door.rotation.y = -doorA; spar(); if (B) B.tick(dt); this.rigsTick(dt); this.movesTick(dt); inHand(dt); };
    const next = (o, fn) => { if (run !== this.run) return; if (B) { B.end(); B = null; } this.cine(false); this.skipFn = null; B = this.brawl(Object.assign({ onWin: () => { if (run === this.run) fn(); } }, GB, o)); this.winFn = () => { if (B) B.win(); }; this.info = () => Object.assign({ ph }, B ? B.info() : {}); };
    const rest = ids => { for (const id of ids) { const r = this.rigs && this.rigs[id]; if (r) this.pose(id, 'dieBack', 1); } };
    // round one: Gefen in the middle bay
    const one = () => { ph = 0; carry = 'kasman5'; this.put('kasman5', 4.4, 0, 5.3, PI, 'guard'); this.obj('c8_o5', [{ t: 'c8_o5d', done: false, cur: false }, { t: 'c8_g_o1', cur: true }]); next({ hero: 'gefen', x: 0.6, z: -3.6, h: 0, hp: 110, foes: [{ id: 'kasman0', x: -0.9, z: 0.8, kind: 'thug' }, { id: 'kasman4', x: 2.0, z: 1.2, kind: 'quick', delay: 1.4 }, { id: 'kasman7', x: 0.3, z: 3.6, kind: 'thug', delay: 4.5 }] }, () => { F.gar = 1; this.persist(); this.sfx('checkpoint'); mid1(); }); };
    const mid1 = () => { pairs[0].done = true; this.cine(true); this.skipFn = two2; this.put('nehorai', 0.4, 0, -1.4, 0.2, 'crossed'); this.put('kasmanH2', 1.6, 0, 3.2, PI + 0.2, 'guard'); this.cam([-1.7, 1.55, -0.4], [1.5, 1.45, 3.2], 46); this.camTo([-1.4, 1.5, 0.2], [1.6, 1.5, 3.2], 40, 2.6); this.lines([0.5, () => {}, 1.2, () => { this.cam([1.6, 1.5, 0.6], [0.4, 1.5, -1.4], 40); }, ['nehorai', 'c8_g_n1'], two2]); };
    const two2 = () => { if (ph === 1 && B) return; ph = 1; this.cutLines(); this.skipFn = null; carry = 'kasman5'; pairs[0].done = true; this.put('kasman5', 4.4, 0, 5.3, PI, 'guard'); this.toast2('c7_t_ctl', { n: this.nameOf('nehorai') }, '#ffc94a'); this.obj('c8_o5', [{ t: 'c8_g_o1', done: true }, { t: 'c8_g_o2', cur: true }]); next({ hero: 'nehorai', x: 0.4, z: -1.4, h: 0.2, hp: 120, foes: [{ id: 'kasmanH2', x: 1.4, z: 2.2, kind: 'big' }, { id: 'kasman2', x: -1.4, z: 2.0, kind: 'quick', delay: 3 }] }, () => { F.gar = 2; this.persist(); this.sfx('checkpoint'); mid2(); }); };
    // the man with the case makes for the back door, and there is somebody in it
    const mid2 = () => {
      pairs[1].done = true; this.cine(true); this.skipFn = three; this.put('kasman5', 4.4, 0, 5.3, 1.4, 'run'); this.cam([2.4, 1.6, 2.2], [6.2, 1.2, 5.9], 50); this.walkTo('kasman5', 5.9, 5.5, this.T.fast ? 0.2 : 0.8, 'run', () => { doorT = 1.9; this.sfx('crash', { vol: 0.4 }); this.pose('kasman5', 'hurt', 1); });
      this.put('dolev', 6.4, 0, 6.6, PI, 'crossed'); this.lines([1.3, () => { this.cam([4.7, 1.65, 4.2], [6.4, 1.5, 6.6], 38); this.camTo([4.9, 1.6, 4.4], [6.4, 1.5, 6.6], 34, 3); this.toast('c8_t_dolev', '#7dffb0'); }, ['dolev', 'c8_g_d1'], three]);
    };
    const three = () => { if (ph === 2 && B) return; ph = 2; this.cutLines(); this.skipFn = null; doorT = 1.9; doorA = 1.9; pairs[0].done = pairs[1].done = true; carry = null; cs.position.set(3.9, 0.02, 3.2); cs.rotation.set(0, 0.7, 0); this.toast2('c7_t_ctl', { n: this.nameOf('dolev') }, '#ffc94a'); this.obj('c8_o5', [{ t: 'c8_g_o1', done: true }, { t: 'c8_g_o2', done: true }, { t: 'c8_g_o3', cur: true }]); next({ hero: 'dolev', x: 5.6, z: 4.6, h: -2.4, hp: 100, foes: [{ id: 'kasman5', x: 3.6, z: 3.0, kind: 'thug' }, { id: 'kasman3', x: 1.0, z: 0.6, kind: 'quick', delay: 3.5 }] }, () => end()); };
    const end = () => {
      if (over) return; over = true; if (B) { B.end(); B = null; } this.winFn = out; this.cine(true); this.skipFn = out; this.put('dolev', 3.9, 0, 2.6, 0.2, 'carryBag'); carry = 'dolev'; this.put('gefen', 2.4, 0, 0.6, 0.7, 'idle'); this.put('nehorai', 1.2, 0, 1.4, 1.0, 'crossed'); this.put('erez', 0.6, 0, -0.6, 0.9, 'idle'); this.put('ido', 5.2, 0, 1.4, -0.9, 'idle'); pairs.length = 0; rest(['kasman1', 'kasman6']);
      this.cam([2.3, 1.6, 4.9], [3.8, 1.3, 2.4], 44); this.camTo([2.1, 1.6, 4.7], [3.6, 1.3, 2.2], 40, 4); this.lines([0.5, ['dolev', 'c8_g_d2'], () => { this.cam([3.6, 1.65, -1.2], [1.4, 1.45, 0.6], 44); this.siren8(0.12); }, ['gefen', 'c8_g_g1'], ['erez', 'c8_g_e1'], out]);
    };
    const out = () => { if (run !== this.run || this._gOut === run) return; this._gOut = run; this.skipFn = null; this.winFn = null; this.cutLines(); F.gar = 0; this.persist(); this.cut(() => this.go('h_run'), 0.5); };
    this.test = { one, two2, three, end, out, R, get B() { return B; } }; this.info = () => ({ ph }); this.fadeIn(0.6); if (ph === 1) { two2(); return; } if (ph >= 2) { three(); return; }
    // the way in, under the door
    this.cine(true); this.skipFn = () => { this.cutLines(); one(); }; this.winFn = () => { this.cutLines(); one(); }; carry = 'kasman5'; this.put('kasman5', 4.4, 0, 5.3, PI, 'guard'); this.put('gefen', -3.6, 0, -6.2, 0.6, 'idle'); this.put('ido', -2.2, 0, -5.6, 0.5, 'idle'); this.put('erez', -5.0, 0, -5.4, 0.6, 'guard'); this.put('nehorai', -4.4, 0, -4.7, 0.6, 'idle'); this.put('kasman1', -0.6, 0, 2.6, PI, 'crossed'); this.put('kasman0', -0.9, 0, 1.4, PI, 'crossed'); this.put('kasman4', 2.0, 0, 1.6, PI, 'guard'); this.put('kasman7', 0.3, 0, 3.6, PI, 'guard'); this.put('kasman6', 3.4, 0, 2.6, PI, 'crossed'); pairs.hold = true; const q0 = pairs.splice(0, 2), go1 = () => { for (const q of q0) { pairs.push(q); const sx = Math.sin(q.h) * 0.62, sz = Math.cos(q.h) * 0.62; this.put(q.a, q.x - sx, 0, q.z - sz, q.h, 'box'); this.put(q.b, q.x + sx, 0, q.z + sz, q.h + PI, 'box'); } one(); };
    this.skipFn = this.winFn = () => { this.cutLines(); go1(); }; this.cam([-6.2, 2.5, -6.2], [0.4, 1.0, 2.0], 58); this.camTo([-5.4, 2.0, -6.0], [0.6, 1.0, 2.0], 54, 3.4);
    this.lines([1.6, () => { this.cam([-0.5, 1.6, -4.0], [-2.3, 1.45, -5.7], 42); }, ['ido', 'c8_g_i1'], () => { this.cam([-0.2, 1.55, -0.8], [-0.8, 1.5, 1.4], 42); this.pose('kasman0', 'talk', 1); }, ['thug', 'c8_g_t1'], go1]);
  });

  /* ============================================================================================ out of Hadera: Castel's cars, then the police, then the fields */
  try { HIL.clear.push({ x: -3563, z: -7234, r: 24 }); } catch (e) {}
  // a siren somewhere in the town, until the step ends
  S.siren8 = function (v) { const q = x => { try { HAudio.siren(x); } catch (e) {} }; q(v); this.onLeave(() => q(0)); };
  // the map's camera starts at one metre: closer shots need a nearer near plane (useMap puts the map's own back)
  S.close8 = function (on) { const c = this.H.camera, W = this.world(), v = (W && W.view) || { near: 1, far: 72000 }; c.near = on ? 0.06 : v.near; c.far = on ? 24000 : v.far; c.updateProjectionMatrix(); };
  const DEND = 2350;                                       // how far along the tracks the chase ends (metres)
  def8('h_run', 'il', { at: GATE, preset: 'night' }, function () {
    const run = this.run, N = this.night8(), F = this.save.flags, H = this.H; this.skipFn = null; this.cine(false); this.rollOff8(); this.dropRigs(); this.clearProps(); const W = this.useMap('night', 0); if (!W) return; this.yardSet8(W);
    const WY = this.runWay8(); if (!WY) { console.error('HCrewStory8: no way out of Hadera'); return; } const pa = this.path(WY.pts.map(p => [p[0], p[2]]), 7), kL = pa.len / WY.len, DIRT = WY.dirt * kL, END = Math.min(pa.len - 30, DIRT + DEND), route = []; for (let s = 0; s < END + 60; s += 9) { const q = pa.at(Math.min(s, pa.len), {}); route.push([q.x, q.z]); }
    const q0 = pa.at(3, {}), qE = pa.at(END, {}); this.dk = { gy: (x, z, y) => HIL.ground(x, z, y), y: 0 }; HIL.headOn = true; this.onLeave(() => { this.dk = null; HIL.headOn = true; });
    const back = () => this.go('h_run'); let ps = 3, lost = 0, over = false, nF = 0, nP = 0, spF = 4, spP = 0, dark = false, darkT = 0, clean = false, offT = 0, zone = 0, gunOff = false, blk = null; const said = {}, stop = [];
    const St = this.drive8({ car: N.run, at: { x: q0.x, z: q0.z, h: q0.h }, speed: 9, to: { x: qE.x, z: qE.z, n: 'c8_m_field' }, route, crew: N.four, tick: (dt, c, RS) => tick(dt, c, RS) }); if (!St) return;
    const tr = this.traffic8({ n: { high: 5, med: 4, low: 2 }[H.q] }), P = this.pack({ label: t('c8_l_heat'), vmax: 32, tough: 1.0, fire: 0.8, retry: back }); P.stars = 1; this.fadeIn(0.5); this.music('st_chase', 1.2); this.amb8(0.35, { night: 1 }); this.obj('c8_o5', ['c8_o5e']); this.tip7('c8_r_h', 8);
    const foes = () => P.list().filter(p => p.foe), cops = () => P.list().filter(p => p.police);
    const G = this.guns({ driver: 'gefen', seats: [{ id: 'erez', dmg: 10, rate: 0.12, sfx: 'gunRifle' }, { id: 'ido', dmg: 30, rate: 0.62, sfx: 'shotSlam', pellets: 5, wide: 0.05 }], limit: 25, targets: foes, onKill: (b, by) => { P.kill(b); if (by) this.say(by, 'c7_1_k1', { bark: true }); } });
    const C2 = this.CARS8[N.other], fr = this.racer(pa, { kind: C2.kind, color: C2.color, s: 48, lat: 1.2, v: 10, mass: 1700, seed: C2.seed, D: this.dk }); if (fr) ['yoav', 'hadar', 'dolev'].forEach((id, k) => { try { this.seat8(fr.rig, id, ['driver', 'passenger', 'rearL'][k]); } catch (e) {} });
    const talk = (id, list) => { if (said[id]) return; said[id] = 1; this.lines(list); };
    // patrol cars across the right-hand lanes of Route 65, a gap on the left
    const block = s => { const L = []; for (const [ds, lat, dh] of [[0, 3.5, 1.35], [7, -6.4, 0.1]]) { const q = pa.at(s + ds, {}), rx = -Math.cos(q.h), rz = Math.sin(q.h), x = q.x + rx * lat, z = q.z + rz * lat, h = q.h + dh, y = HIL.ground(x, z, HIL.ground(q.x, q.z) + 1.5), r = this.veh('police', null, x, z, h, { y }); if (!r) continue; L.push({ rig: r, on: true, mass: 2600, W: 1.9, L: 4.6, pa: { at: () => ({ h }) }, dir: 1, latV: 0, lat: 0, s: 0, x, z, y, h, v: 0 }); } const cone = []; for (const [ds, lat] of [[-16, 1.9], [-12, 2.4], [-8, 2.9], [-16, 4.6]]) { const q = pa.at(s + ds, {}), x = q.x - Math.cos(q.h) * lat, z = q.z + Math.sin(q.h) * lat; try { const g = HLAKit.prop('cone', {}); g.position.set(x, HIL.ground(x, z, L[0] ? L[0].y + 1.5 : undefined), z); this.own(g, W.scene); cone.push({ g, x, z }); } catch (e) {} } return { s, L, cone, t: 0, tick: (dt, c) => { blk.t += dt; for (const p of L) { try { p.rig.setSiren(blk.t); } catch (e) {} if (hyp(p.x - c.x, p.z - c.z) < 9) { p.v = 0; const im = this.bump(c, p, dt); if (im > 3) { this.hurtCar((im - 2) * 0.004); this.sfx('crash', { vol: 0.5 }); } } } for (const o of cone) if (!o.hit && hyp(o.x - c.x, o.z - c.z) < 1.5) { o.hit = 1; o.g.rotation.z = 1.4; o.g.position.y += 0.12; this.sfx('hitMetal', { vol: 0.3 }); } } }; };
    // the lights go off: whoever is far enough behind loses the car, one after the other
    const bDark = () => this.btns([{ id: 'dark', label: dark ? 'c8_b_lit' : 'c8_b_dark', keys: ['KeyL'], fn: () => { dark = !dark; darkT = 0; try { this.car().rig.setLights(!dark); } catch (e) {} HIL.headOn = !dark; this.sfx('click'); if (dark) this.toast('c8_t_dark', '#9fd0ff'); bDark(); } }], true);
    const lose = p => { P.ch.list = P.ch.list.filter(z => z !== p); stop.push(p); P.stars = Math.max(0, P.stars - 1); };
    const cleaned = () => { if (clean) return; clean = true; P.stars = 0; this.chaseOff(); this.sfx('checkpoint'); this.toast('c8_t_clean', '#7dffb0'); this.music('st_tense', 0.5); this.lines([0.6, ['gefen', 'c8_r_g2']]); };
    const finish = () => { if (over) return; over = true; if (!gunOff) G.end(); this.winFn = null; this.labelsOff(); this.btns(null); this.tipLine(''); this.cutLines(); this.park(true); F.run = 1; this.persist(); this.cut(() => this.go('h_case'), 0.8); };
    this.winFn = () => { if (!clean) { for (const p of foes().slice()) P.kill(p); for (const p of cops().slice()) lose(p); nF = 9; if (!gunOff) { gunOff = true; G.end(); } const c = this.car(); this.putOn(c, pa, DIRT + 60, 0, 12); ps = DIRT + 60; zone = 4; cleaned(); } else { this.putOn(this.car(), pa, END - 20, 0, 8); finish(); } };
    if (this.T.bot || this.T.botGun) this.at(5, () => { if (run === this.run && !over && !gunOff && foes().length) G.seat('erez'); });
    const tick = (dt, c, RS) => {
      if (this.failing || over) return; const q = pa.near(c.x, c.z, ps); if (q.d < 60) { ps = Math.max(ps - 60, q.s); } lost = q.d > 42 ? lost + dt : 0; if (RS.o.autoDrive) RS.limit = this.paceAt(pa, ps, ps > DIRT ? 14 : zone >= 3 ? 27 : 21, 5.2);
      // off the line: a way back to it, a little further on
      if (lost > 1.2) { lost = -2.5; const a = Math.min(END - 5, ps + 240), m = pa.at(a, {}), L = this.way8({ x: c.x, z: c.z, h: c.h }, { x: m.x, z: m.z }); for (let s = a + 12; s < END + 60; s += 12) { const k = pa.at(Math.min(s, pa.len), {}); L.push([k.x, k.z]); } try { if (HRide.reroute(L)) HRide.goal(qE.x, qE.z, t('c8_m_field')); } catch (e) { console.error(e); } }
      tr.tick(dt, c); if (blk) blk.tick(dt, c); if (fr) { const gap = fr.s - ps; this.racerTick(fr, dt, fr.s > END + 24 ? 0 : gap > 6 ? clamp(Math.max(0, c.vf) + (52 - gap) * 0.4, 9, ps > DIRT ? 17 : 33) : clamp(c.vf - 2, 6, 22), 7); this.bump(c, fr, dt); }
      // who is behind: his cars first (four in all), then patrol cars, never more than three together
      spF -= dt; if (nF < 4 && spF <= 0 && foes().length < 2 && P.list().length < 3 && zone < 3) { spF = 7; P.add(nF % 2 ? 'il_sedan' : 'il_cross', nF ? 78 : 40); nF++; }
      if (ps > 1150 && zone < 1) { zone = 1; P.stars = 2; talk('p', [['nehorai', 'c8_r_n1'], 0.4, ['gefen', 'c8_r_g1']]); } if (ps > 2700 && zone < 2) { zone = 2; P.stars = 3; } if (ps > 5600 && zone < 3) { zone = 3; P.stars = 4; nF = Math.max(nF, 4); }
      spP -= dt; if (zone >= 1 && zone < 4 && !clean && spP <= 0 && cops().length < (zone > 1 ? 2 : 1) && P.list().length < 3) { spP = 6; const p = P.add('police', 84); if (p) { p.hp = 1e9; nP++; } }
      if (!said.a) talk('a', [0.8, ['erez', 'c8_r_e1']]);
      if (!blk && ps > 6100 && ps < 6900) { blk = block(7050); talk('b', [['ido', 'c8_r_i1']]); }
      if (!gunOff && nF >= 4 && !foes().length) { gunOff = true; G.end(); if (this.T.bot || this.T.autoD) RS.o.autoDrive = true; }
      for (const p of P.list()) { if (hyp(p.x - c.x, p.z - c.z) > 175) { p.rig.group.visible = false; P.ch.list = P.ch.list.filter(z => z !== p); } }
      if (ps > DIRT - 160 && zone < 4) { zone = 4; if (!gunOff) { gunOff = true; G.end(); if (this.T.bot || this.T.autoD) RS.o.autoDrive = true; } for (const p of foes()) { p.rig.group.visible = false; P.ch.list = P.ch.list.filter(z => z !== p); } this.obj('c8_o5', ['c8_o5e', 'c8_o5f']); P.stars = 4; if (P.ch) P.ch.o.vmax = 15; talk('d', [['yoav', 'c8_r_y1', { radio: true }], 1.2, ['hadar', 'c8_r_h1', { radio: true }], () => { if (!clean) bDark(); }]); if (!cops().length) { const p = P.add('police', 84); if (p) p.hp = 1e9; } }
      if (zone >= 4 && dark && !clean) { darkT += dt; if (darkT > 2.4) { const L = cops().filter(p => hyp(p.x - c.x, p.z - c.z) > 24); if (L.length) { darkT = 0.6; lose(L[0]); } else if (!cops().length) { darkT = 1.2; P.stars = Math.max(0, P.stars - 1); if (P.stars <= 0) cleaned(); } } }
      if (zone >= 4 && !dark && !clean && (this.T.bot || this.T.autoD) && ps > DIRT + 140) { dark = true; try { c.rig.setLights(false); } catch (e) {} HIL.headOn = false; }
      for (const p of stop) { p.v = Math.max(0, p.v - 7 * dt); p.x += Math.sin(p.h) * p.v * dt; p.z += Math.cos(p.h) * p.v * dt; p.rig.group.position.set(p.x, HIL.ground(p.x, p.z), p.z); p.t9 = (p.t9 || 0) + dt; try { p.rig.setSiren(p.t9 < 9 ? p.t9 : -1); } catch (e) {} }
      P.tick(dt, c); if (!gunOff) G.tick(dt, c, RS); this.carChip(back); if (this.failing) return;
      offT += dt; if (ps > END - 14) { if (clean) finish(); else this.label(1, [640, 170], t('c8_h_darkT'), '#ff8a7a'); } else this.label(1, null);
    };
    this.test = { P, G, pa, fr, WY, DIRT, END, block, get blk() { return blk; } }; this.info = () => { const c = this.car(); return { ps: Math.round(ps), end: Math.round(END), dirt: Math.round(DIRT), z: zone, n: foes().length + '/' + cops().length, nF, stars: P.stars, dark, clean, v: c ? Math.round(c.vf) : 0, hp: this.rideS ? Math.round(this.rideS.hp * 100) : 0, seat: G.who, fr: fr ? Math.round(fr.s - ps) : 0 }; };
  });

  /* ============================================================================================ the case is opened on the hood, in the dark fields */
  def8('h_case', 'il', { at: [-3563, -7234], preset: 'night' }, function () {
    const run = this.run, N = this.night8(), F = this.save.flags, H = this.H, T = H.T; this.skipFn = null; this.cine(false); this.rollOff8(); this.dropRigs(); this.clearProps(); const W = this.useMap('night', 0); if (!W) return; this.scene = W.scene;
    const O = [-3563, -7234], HD = 1.388, fx = Math.sin(HD), fz = Math.cos(HD), g = (x, z) => HIL.ground(x, z), P = (x, z) => [O[0] + x * fz + z * fx, O[1] - x * fx + z * fz]; this.focus.x = O[0]; this.focus.z = O[1]; this.focus.y = g(O[0], O[1]); this.ilAt = O.slice();
    const A = this.CARS8[N.run], B = this.CARS8[N.other], pB = P(2.1, 10.2), ca = this.veh(A.kind, A.color, O[0], O[1], HD, { seed: A.seed, lights: true }), cb = this.veh(B.kind, B.color, pB[0], pB[1], HD + PI - 0.22, { seed: B.seed, lights: true });
    // how high the hood is under the case, whatever car it is
    const LZ = ca && ca.dims ? ca.dims.length / 2 : 2.25; let hy = 0.95; const hz = LZ - 0.72; try { ca.group.updateMatrixWorld(true); const q = P(0, hz), y0 = g(O[0], O[1]), ray = new T.Raycaster(new T.Vector3(q[0], y0 + 3, q[1]), new T.Vector3(0, -1, 0), 0, 3), hit = ray.intersectObject(ca.group, true).filter(o => o.object.visible && !o.object.isSprite && o.object.material && !o.object.material.transparent)[0]; if (hit) hy = clamp(hit.point.y - y0, 0.6, 1.4); } catch (e) {}
    const yO = g(O[0], O[1]), cp = P(0, hz), cs = this.case8(cp[0], yO + hy + 0.005, cp[1], HD, 0, { gems: true }), LP = P(0.5, 5.6); this.lamp(0xffe9c8, 3.2, 11, LP[0], yO + 1.9, LP[1]);
    // the paper that lies where the drive should be
    const HF = (S.LK9 && S.LK9.HE) || 'Heebo, Arial, sans-serif', words = t('c8_5_note').split(' '), note = this.tex(640, 420, (c, w, h) => { c.fillStyle = '#efe6cf'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(60,90,150,0.20)'; c.lineWidth = 2; for (let y = 74; y < h; y += 58) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.strokeStyle = 'rgba(190,60,50,0.35)'; c.beginPath(); c.moveTo(LANG === 'he' ? w - 52 : 52, 0); c.lineTo(LANG === 'he' ? w - 52 : 52, h); c.stroke();
      c.fillStyle = '#1b2c66'; c.font = 'italic 600 42px ' + HF; c.textAlign = 'center'; c.direction = LANG === 'he' ? 'rtl' : 'ltr'; const L = []; let l = ''; for (const q of words) { if (c.measureText(l + ' ' + q).width > w - 170) { L.push(l); l = q; } else l = l ? l + ' ' + q : q; } L.push(l); L.forEach((q, i) => { c.save(); c.translate(w / 2 + (i % 2 ? -6 : 6), 118 + i * 58); c.rotate(-0.012 + 0.008 * (i % 3)); c.fillText(q, 0, 0); c.restore(); }); });
    const pap = this.pic(0.17, 0.112, note, 0.145, 0.103, 0.075, { parent: cs, lit: false, rx: -PI / 2 }); if (pap) pap.rotation.z = 0.12;
    const SPOT = { ido: [-1.36, LZ - 0.3, 'crossed'], nehorai: [1.36, LZ - 0.35, 'idle'], erez: [-1.55, LZ + 0.72, 'idle'], dolev: [1.5, LZ + 0.66, 'idle'], hadar: [-2.35, LZ + 1.5, 'crossed'], yoav: [2.3, LZ + 1.45, 'idle'] }, LK = P(0, hz); this.names8(['ido', 'nehorai', 'erez', 'dolev', 'hadar', 'yoav']);
    for (const id in SPOT) { const q = SPOT[id], w = P(q[0], q[1]); this.put(id, w[0], g(w[0], w[1]), w[1], ang(LK[0] - w[0], LK[1] - w[1]), q[2]); }
    const S0 = P(-0.9, LZ + 5.4), r0 = this.put('gefen', S0[0], g(S0[0], S0[1]), S0[1], HD + PI, 'idle'), GP = P(0, LZ + 0.48); let w = null, open = false, lid = 0, lidT = 0; const near = () => w && hyp(w.x - GP[0], w.z - GP[1]) < 1.5;
    const solid = (x, z) => { for (const [cx, cz, h, L] of [[O[0], O[1], HD, LZ], [pB[0], pB[1], HD + PI - 0.22, 2.3]]) { const dx = x - cx, dz = z - cz, a = dx * Math.sin(h) + dz * Math.cos(h), b = dx * Math.cos(h) - dz * Math.sin(h); if (Math.abs(a) < L + 0.25 && Math.abs(b) < 1.15) return true; } for (const id in SPOT) { const q = P(SPOT[id][0], SPOT[id][1]); if (hyp(x - q[0], z - q[1]) < 0.42) return true; } return hyp(x - O[0], z - O[1]) > 34; };
    const doOpen = () => {
      if (open || run !== this.run) return; open = true; this.btns(null); this.label(1, null); this.tipLine(''); this.obj(null); this.cutLines(); if (w) w.off = true; this.cut(() => {
        this.walk = null; this.sticks = false; this.camFn = null; this.cine(true); this.place('gefen', GP[0], g(GP[0], GP[1]), GP[1], HD + PI, 'idle'); const c1 = P(-1.7, LZ + 1.9), c2 = P(0.42, LZ + 0.5), c3 = P(0.05, LZ + 0.05); this.cam([c1[0], yO + 1.95, c1[1]], [LK[0], yO + hy + 0.25, LK[1]], 44);
        const end = () => { if (run !== this.run) return; this.skipFn = null; this.winFn = null; this.cutLines(); F.m5 = 1; this.persist(); this.toast('c8_t_m5', '#ffc94a'); this.cut(() => this.go('h_totlv'), 0.8); };
        this.skipFn = end; this.at(0.7, () => { lid = 1.95; this.sfx('click'); this.sfx('zipBag', { vol: 0.3 }); }); this.at(1.7, () => { this.close8(true); this.camTo([c2[0], yO + hy + 0.82, c2[1]], [LK[0], yO + hy + 0.05, LK[1]], 38, 1.6); this.sfx('checkpoint', { vol: 0.35 }); });
        this.lines([2.6, ['nehorai', 'c8_c_n1'], 0.7, ['ido', 'c8_c_i1'], () => { const q = cs.localToWorld(new T.Vector3(0.145, 0.1, 0.075)); this.camTo([lerp(q.x, c3[0], 0.55), yO + hy + 0.46, lerp(q.z, c3[1], 0.55)], [q.x, q.y, q.z], 34, 1.2); this.music('st_tense', 1); }, 1.5, () => { const q = cs.localToWorld(new T.Vector3(0.145, 0.103, 0.075)); if (pap) { pap.position.y += 0.02; pap.scale.setScalar(1.25); } this.camTo([q.x + fx * 0.05, q.y + 0.34, q.z + fz * 0.05], [q.x, q.y, q.z], 34, 1.1); }, 0.7, ['castel', 'c8_5_note', { radio: true, dur: 6.4 }], 0.5,
          () => { const a = P(-0.5, LZ - 2.2), b = P(0, LZ + 0.7); cs.lid.rotation.x = -0.02; lid = 0; this.sfx('land', { vol: 0.35 }); this.close8(false); this.cam([a[0], yO + 2.0, a[1]], [b[0], yO + 1.35, b[1]], 52); }, 0.6, ['erez', 'c8_c_e1'], 0.4, ['hadar', 'c8_c_h1'], 0.4, ['dolev', 'c8_c_d2'], 0.9], end); }, 0.35);
    };
    this.sceneTick = dt => { this.rigsTick(dt); if (Math.abs(lidT - lid) > 0.002) { lidT += clamp(lid - lidT, -2.6 * dt, 2.6 * dt); cs.lid.rotation.x = -lidT; } if (w && !open) { this.foot8(w); const n = near(); if (n !== w.near9) { w.near9 = n; this.btns(n ? [{ id: 'open', label: 'c8_b_open', keys: ['KeyE'], fn: doOpen }] : null, true); } const p = n ? null : this.toScreen(LK[0], yO + hy + 0.7, LK[1]); this.label(1, p, '◆', '#ffc94a'); } };
    const start = () => { if (run !== this.run || w) return; this.skipFn = null; this.cine(false); this.obj('c8_o5', ['c8_o5g']); w = this.walk8({ x: S0[0], z: S0[1], yaw: HD + PI, rig: r0 }); w.pitch = -0.1; w.wall = solid; this.lines([3.5, ['dolev', 'c8_c_d1', { bark: true }]]); if (this.T.bot) this.at(1.2, doOpen); };
    this.amb8(0.4, { night: 1 }); this.music('st_tense', 0.35); this.cine(true); { const a = P(-7.0, 12.4), b = P(0.2, 3.4); this.cam([a[0], yO + 2.6, a[1]], [b[0], yO + 1.0, b[1]], 46); const a2 = P(-5.8, 11.6); this.camTo([a2[0], yO + 2.3, a2[1]], [b[0], yO + 1.0, b[1]], 46, 3.2); }
    this.fadeIn(0.6); this.skipFn = start; this.at(2.8, start); this.winFn = doOpen; this.test = { cs, ca, cb, pap, P, open: doOpen, get w() { return w; } }; this.info = () => ({ ctl: !!w, open, near: near(), hy: +hy.toFixed(2) });
  });
})();
