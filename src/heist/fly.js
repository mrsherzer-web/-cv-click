/* HFly — chapter 3, mission 4 "LOS ANGELES": the helicopter (section B4 of LA_SPEC.md). HEADER PLACEHOLDER (written at the end). */
(function () {
  'use strict';
  if (typeof I18N === 'undefined') return;
  Object.assign(I18N.he, {
    fl_alt: 'גובה', fl_spd: 'קמ״ש', fl_hull: 'מסוק', fl_gun: 'מיניגאן', fl_rkt: 'רקטות', fl_flr: 'נורים', fl_hot: 'רותח!', fl_reload: 'טוען…',
    fl_lock: 'ננעלים עליכם', fl_missile: 'טיל! נורים!', fl_pull: 'למשוך למעלה!', fl_bounds: 'חוזרים לעיר', fl_low: 'נזק כבד',
    fl_seat_pilot: 'טייס', fl_seat_gunner: 'מקלען', fl_auto: 'טייס אוטומטי', fl_autoland: 'נחיתה אוטומטית', fl_landed: 'על הקרקע',
    fl_p_start: 'החזיקו רווח — מתניעים', fl_p_startT: 'החזיקו ▲ — מתניעים', fl_p_lift: 'החזיקו רווח — ממריאים', fl_p_liftT: 'החזיקו ▲ — ממריאים',
    fl_starting: 'מתניעים… {n}%', fl_notflat: 'אי אפשר לנחות פה', fl_toofast: 'מהר מדי לנחיתה', fl_blade: 'הרוטור!',
    fl_load: 'מטען', fl_cable: 'כבל', fl_hooked: 'מחובר!', fl_lost: 'המטען אבד', fl_delivered: 'המטען הונח', fl_strain: 'הכבל מתוח!', fl_released: 'שוחרר',
    fl_hookdown: 'הוו למטה', fl_hookup: 'הוו למעלה', fl_gate: 'שער {a}/{b}', fl_hover: 'להחזיק ריחוף', fl_pad: 'מנחת', fl_m: 'מ׳',
    fl_cam_chase: 'מצלמה: מאחור', fl_cam_cockpit: 'מצלמה: תא הטייס', fl_down: 'המסוק נפל', fl_repair: 'מתקנים…',
    fl_help: 'עכבר — לאן טסים · W/S קדימה/אחורה · A/D הצידה · רווח למעלה · Shift למטה · לחצן שמאלי מיניגאן · ימני רקטות · F נורים · E נחיתה · V מצלמה · C מושב · G וו',
    fl_helpT: 'שמאל: טסים · גוררים בצד ימין: מכוונים · ▲▼ גובה · הכפתור האדום יורה',
    fl_helpG: 'עכבר — מכוונים · לחצן שמאלי מיניגאן · C חזרה לטייס',
    fl_t_gun: 'אש', fl_t_rkt: 'רקטות', fl_t_flr: 'נורים', fl_t_seat: 'מושב', fl_t_hook: 'וו', fl_t_land: 'נחיתה', fl_t_cam: 'מצלמה', fl_t_use: 'פעולה',
    fl_f_jackal: 'התנים', fl_f_cobra: 'הקוברות', fl_f_gardener: 'הגננים', fl_f_enemy: 'אויב',
    // the door gunner's calls (variants split by |)
    fl_g_air: 'מסוק בשעה {n}!|יש לנו חברה, שעה {n}!|מסוק שלהם, שעה {n}. שלי.', fl_g_ground: 'יורים עלינו מלמטה, שעה {n}!|מקלע על הגג, שעה {n}!|למטה, שעה {n}. מטפל.',
    fl_g_launcher: 'משאית טילים, שעה {n}! אל תרחף לי!|משגר בשעה {n}!', fl_g_kill: 'ירד!|הלך!|אחד פחות.|זה היה יקר להם.', fl_g_killAir: 'מסוק למטה!|הוא בדרך לחניון. מלמעלה.|שלום ולא להתראות!',
    fl_g_hot: 'המקלע רותח, שנייה!|קנה אדום! נותן לו לנשום.', fl_g_arc: 'תסובב אותי, אני לא רואה אותו!|תן לי צד, עידו!', fl_g_miss: 'תחזיק ישר שנייה!|אתה טס כמו שאתה חונה!',
    fl_p_hit: 'אכלנו!|פוגעים בנו!|היי! זה מסוק חדש!', fl_p_hard: 'עוד אחת כזאת ואנחנו הולכים ברגל.|המסוק לא אוהב את זה!', fl_p_lock: 'ננעלים עלינו!|מישהו שם אוהב אותנו יותר מדי.',
    fl_p_flare: 'נורים בחוץ!|זיקוקים!', fl_p_missile: 'טיל! טיל!|טיל בדרך, להחזיק חזק!', fl_p_dodge: 'עבר לידנו!|הלך לחפש מישהו אחר.', fl_p_crash: 'זה לא היה ברוטור, נכון?|סליחה! בניין קפץ לי.',
    fl_p_blade: 'זה הרוטור! תתרחק מהקיר!', fl_p_land: 'נגענו. בעדינות, כמו חנייה ברוורס.|על הקרקע.', fl_p_lift: 'עולים!|ממריאים. תחזיקו בכובעים.',
  });
  Object.assign(I18N.en, {
    fl_alt: 'ALT', fl_spd: 'KM/H', fl_hull: 'HULL', fl_gun: 'MINIGUN', fl_rkt: 'ROCKETS', fl_flr: 'FLARES', fl_hot: 'HOT!', fl_reload: 'RELOADING…',
    fl_lock: 'LOCKING ON YOU', fl_missile: 'MISSILE! FLARES!', fl_pull: 'PULL UP!', fl_bounds: 'TURN BACK', fl_low: 'HEAVY DAMAGE',
    fl_seat_pilot: 'PILOT', fl_seat_gunner: 'GUNNER', fl_auto: 'AUTOPILOT', fl_autoland: 'AUTO-LAND', fl_landed: 'ON THE GROUND',
    fl_p_start: 'Hold Space — start the engine', fl_p_startT: 'Hold ▲ — start the engine', fl_p_lift: 'Hold Space — lift off', fl_p_liftT: 'Hold ▲ — lift off',
    fl_starting: 'Engine start… {n}%', fl_notflat: "Can't land here", fl_toofast: 'Too fast to land', fl_blade: 'ROTOR!',
    fl_load: 'LOAD', fl_cable: 'CABLE', fl_hooked: 'HOOKED!', fl_lost: 'LOAD LOST', fl_delivered: 'LOAD DOWN', fl_strain: 'CABLE STRAIN!', fl_released: 'RELEASED',
    fl_hookdown: 'Hook down', fl_hookup: 'Hook up', fl_gate: 'Gate {a}/{b}', fl_hover: 'HOLD THE HOVER', fl_pad: 'PAD', fl_m: 'm',
    fl_cam_chase: 'Camera: chase', fl_cam_cockpit: 'Camera: cockpit', fl_down: 'HELICOPTER DOWN', fl_repair: 'Repairing…',
    fl_help: 'Mouse — where you fly · W/S forward/back · A/D strafe · Space up · Shift down · LMB minigun · RMB rockets · F flares · E land · V camera · C seat · G hook',
    fl_helpT: 'Left: fly · drag on the right: aim · ▲▼ height · the red button fires',
    fl_helpG: 'Mouse — aim · LMB minigun · C back to the pilot seat',
    fl_t_gun: 'FIRE', fl_t_rkt: 'RKT', fl_t_flr: 'FLARE', fl_t_seat: 'SEAT', fl_t_hook: 'HOOK', fl_t_land: 'LAND', fl_t_cam: 'CAM', fl_t_use: 'USE',
    fl_f_jackal: 'JACKALS', fl_f_cobra: 'COBRAS', fl_f_gardener: 'GARDENERS', fl_f_enemy: 'HOSTILE',
    fl_g_air: "Chopper, {n} o'clock!|We've got company, {n} o'clock!|Their bird, {n} o'clock. Mine.", fl_g_ground: "Taking fire from below, {n} o'clock!|MG on the roof, {n} o'clock!|Down there, {n} o'clock. On it.",
    fl_g_launcher: "Missile truck, {n} o'clock! Do not hover!|Launcher, {n} o'clock!", fl_g_kill: "He's down!|Gone!|One less.|That was expensive for them.", fl_g_killAir: "Chopper down!|He's headed for the car park. From above.|Bye. Don't write.",
    fl_g_hot: 'Gun is cooking, one sec!|Red barrels! Letting it breathe.', fl_g_arc: "Turn me, I can't see him!|Give me a side, Ido!", fl_g_miss: 'Hold it steady for a second!|You fly like you park!',
    fl_p_hit: "We're hit!|They're hitting us!|Hey! This helicopter is new!", fl_p_hard: "One more like that and we're walking.|The helicopter does not like that!", fl_p_lock: "They're locking on!|Somebody down there likes us too much.",
    fl_p_flare: 'Flares out!|Fireworks!', fl_p_missile: 'Missile! Missile!|Missile inbound, hold on!', fl_p_dodge: 'That one went past!|It went looking for somebody else.', fl_p_crash: 'That was not the rotor, right?|Sorry! A building jumped out.',
    fl_p_blade: "That's the rotor! Get off the wall!", fl_p_land: 'Touchdown. Gentle, like reverse parking.|On the ground.', fl_p_lift: 'Going up!|Lifting off. Hold on to your hats.',
  });

  const PI = Math.PI, TAU = PI * 2, G9 = 9.81, EMPTY = Object.freeze({});
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, sat = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const wrap = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
  const damp = (k, dt) => 1 - Math.exp(-k * dt), sstep = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const hyp = Math.hypot, rnd = Math.random, rs = () => rnd() * 2 - 1;
  const tx = (k, p) => { let s = (typeof t === 'function') ? t(k) : undefined; if (s === undefined || s === null) s = k; if (p) for (const n in p) s = s.replace('{' + n + '}', p[n]); return s; };
  const pick = (k, p) => { const a = tx(k, p).split('|'); return a[(rnd() * a.length) | 0]; };
  const kit = () => (window.HLAKit && HLAKit._r && HLAKit.geo ? HLAKit : null);
  const sfxOK = n => !!(window.HAudio && HAudio.sfx && (!HAudio.sfxNames || HAudio.sfxNames.indexOf(n) >= 0));
  let TH = null; // THREE of the running renderer
  const F = { active: false, phase: 'off', T: { fast: false, bot: false, god: false }, sens: 0.0023, sensTouch: 0.0052, invertY: false, assist: 1, _listeners: [], _own: [], _last: null };
  let S = null; // the session

  /* fixed numbers of the NESHER (rig space: +z nose, +x left, origin on the ground between the skids). The stand-in other modules
     use before this file exists is a black box of these sizes with the same anchors. seats = [x, floor y, z, heading in rig space]. */
  const DIM = {
    nesher: { rotorR: 7.3, hubY: 3.9, length: 13.2, lengthAll: 17.2, floorY: 0.95, skidTrack: 2.7, padR: 11, width: 2.44, height: 4.35, noseZ: 4.6, tailZ: -8.6, mass: 5200,
      anchors: { pilotDoor: [-2.15, 0, 2.2], doorL: [2.25, 0, 0.25], doorR: [-2.25, 0, 0.25], hook: [0, 0.5, 0], nose: [0, 1.3, 4.6] },
      seats: { pilot: [-0.56, 0.95, 2.02, 0], copilot: [0.56, 0.95, 2.02, 0], gunL: [0.4, 0.95, 0.35, PI / 2], gunR: [-0.4, 0.95, 0.35, -PI / 2],
        pax0: [0.86, 0.95, -1.78, 0], pax1: [0.29, 0.95, -1.78, 0], pax2: [-0.29, 0.95, -1.78, 0], pax3: [-0.86, 0.95, -1.78, 0] },
      eye: [-0.56, 2.16, 2.1], gunPivot: [1.26, 2.1, 0.35], chin: [0, 0.6, 3.72], pods: [2.02, 0.52, -0.42] },
    cobra2: { rotorR: 5.6, hubY: 3.1, length: 10.6, width: 1.1, height: 3.4, r: 3.6 },
    gardener: { rotorR: 5.9, hubY: 3.2, length: 11.4, width: 1.7, height: 3.5, r: 4.0 },
    news: { rotorR: 5.0, hubY: 3.0, length: 9.4, width: 1.6, height: 3.3, r: 3.4 },
  };
  F.DIM = DIM;
  const FACTION = { jackal: { col: '#d2611c', dark: '#3a2a20' }, cobra: { col: '#39ff14', dark: '#10140f' }, gardener: { col: '#9a5cf0', dark: '#0c0c10' }, ally: { col: '#4da3ff', dark: '#203040' }, enemy: { col: '#ff5a4a', dark: '#201010' } };
  F.FACTION = FACTION;
  const own = o => { F._own.push(o); return o; };
  const V3 = () => new TH.Vector3();
  let _v = null; // scratch vectors, made at the first open / heli()
  function scratch() { if (_v && _v.T === TH) return _v; _v = { T: TH, a: V3(), b: V3(), c: V3(), d: V3(), e: V3(), f: V3(), q: new TH.Quaternion(), q2: new TH.Quaternion(), m: new TH.Matrix4(), eu: new TH.Euler(0, 0, 0, 'YXZ'), col: new TH.Color() }; return _v; }
  function setTH(H) { H = H || window.Heist; if (H && H.T) TH = H.T; else if (window.THREE) TH = window.THREE; return TH; }

  /* ======================================================================= models
     Every helicopter is a few meshes on the kit's vertex-colour PBR paint: a lofted hull (stations along z, a super-ellipse ring at
     each), a blur disc + real blades for each rotor, pivots for the guns. rig space: +z nose, +x left, origin on the ground. */
  function ringPt(st, a, out) { const c = Math.cos(a), s = Math.sin(a), e = st[4], cy = (st[2] + st[3]) / 2, hh = (st[3] - st[2]) / 2; out[0] = Math.sign(c) * Math.pow(Math.abs(c), e) * st[1]; out[1] = cy + Math.sign(s) * Math.pow(Math.abs(s), e) * hh; out[2] = st[0]; return out; }
  function stAt(tab, z) { for (let i = 0; i < tab.length - 1; i++) { const a = tab[i], b = tab[i + 1]; if (z <= a[0] && z >= b[0]) { const k = (a[0] - z) / ((a[0] - b[0]) || 1); return [z, lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k), lerp(a[4], b[4], k)]; } } return z > tab[0][0] ? tab[0] : tab[tab.length - 1]; }
  // hull(g, gg, tab, K, cls, cols, o): cls(i, k) -> 0 open | 2 glass (into gg, or a dark glossy paint when gg is null) | any other key of cols = [colour, rough, metal, emissive]
  function hull(g, gg, tab, K, cls, cols, o) {
    o = o || EMPTY; const sub = o.sub || 1, cls0 = cls;
    if (sub > 1) { const t2 = []; for (let i = 0; i < tab.length - 1; i++) { const p0 = tab[Math.max(0, i - 1)], p1 = tab[i], p2 = tab[i + 1], p3 = tab[Math.min(tab.length - 1, i + 2)]; t2.push(p1);
        const m = [(p1[0] + p2[0]) / 2]; for (let j = 1; j < 5; j++) { const li = (p1[j] + p2[j]) / 2, cr = (-p0[j] + 9 * p1[j] + 9 * p2[j] - p3[j]) / 16; m.push(clamp(li + (cr - li) * 0.6, Math.min(p1[j], p2[j]) - 0.03, Math.max(p1[j], p2[j]) + 0.03)); } t2.push(m); }
      t2.push(tab[tab.length - 1]); tab = t2; K *= sub; cls = (i, k) => cls0((i / sub) | 0, (k / sub) | 0); }
    const R = tab.length, P = [], N = [], p = [0, 0, 0];
    for (let i = 0; i < R; i++) { const row = []; for (let k = 0; k < K; k++) { ringPt(tab[i], k / K * TAU, p); row.push([p[0], p[1], p[2]]); } P.push(row); }
    for (let i = 0; i < R; i++) { const row = [], cy = (tab[i][2] + tab[i][3]) / 2; for (let k = 0; k < K; k++) {
      const a = P[i][(k + K - 1) % K], b = P[i][(k + 1) % K], c = P[Math.max(0, i - 1)][k], d = P[Math.min(R - 1, i + 1)][k], q = P[i][k];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = hyp(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      if (nx * q[0] + ny * (q[1] - cy) < 0) { nx = -nx; ny = -ny; nz = -nz; } row.push([nx, ny, nz]); } N.push(row); }
    const emit = (G, i, k, inner) => { const k2 = (k + 1) % K, A = P[i][k], B = P[i][k2], C = P[i + 1][k2], D = P[i + 1][k], nA = N[i][k], s = inner ? -1 : 1, off = inner ? 0.035 : 0;
      const v = (q, n) => G.v(q[0] - n[0] * off, q[1] - n[1] * off, q[2] - n[2] * off, n[0] * s, n[1] * s, n[2] * s, q[2], q[1] + q[0] * 0.5);
      const a = v(A, nA), b = v(B, N[i][k2]), c = v(C, N[i + 1][k2]), d = v(D, N[i + 1][k]);
      const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2];
      if (((uy * vz - uz * vy) * nA[0] + (uz * vx - ux * vz) * nA[1] + (ux * vy - uy * vx) * nA[2]) * s > 0) G.i.push(a, b, c, a, c, d); else G.i.push(a, c, b, a, d, c); };
    const edges = {}, edge = (i0, k0, i1, k1) => { edges[i0 + ',' + k0 + ',' + i1 + ',' + k1] = [i0, k0, i1, k1]; }, posts = o.posts || [];
    for (let i = 0; i < R - 1; i++) for (let k = 0; k < K; k++) { const c = cls(i, k), k2 = (k + 1) % K; if (!c) continue;
      if (c === 2) {
        if (gg) emit(gg, i, k, false); else { g.col('#06090c').rm(0.07, 0.1); emit(g, i, k, false); }
        if (o.frames !== false) { if (i % sub === 0) edge(i, k, i, k2); if (i === R - 2 || cls(i + 1, k) !== 2) edge(i + 1, k, i + 1, k2); if (cls(i, (k + K - 1) % K) !== 2 || (k % sub === 0 && posts.indexOf(k / sub) >= 0)) edge(i, k, i + 1, k); if (cls(i, k2) !== 2) edge(i, k2, i + 1, k2); }
      } else { const cc = cols[c] || cols[1]; g.col(cc[0]).rm(cc[1], cc[2], cc[3] || 0); emit(g, i, k, false); if (cols.in) { g.col(cols.in[0]).rm(cols.in[1], cols.in[2]); emit(g, i, k, true); } } }
    g.col(o.frameCol || '#0a0b0c').rm(0.45, 0.4);
    for (const key in edges) { const e = edges[key], a = P[e[0]][e[1]], b = P[e[2]][e[3]], na = N[e[0]][e[1]], nb = N[e[2]][e[3]]; g.tube([[a[0] + na[0] * 0.012, a[1] + na[1] * 0.012, a[2] + na[2] * 0.012], [b[0] + nb[0] * 0.012, b[1] + nb[1] * 0.012, b[2] + nb[2] * 0.012]], o.frameR || 0.024, 4); }
    return { P, N };
  }
  // a patch of the same surface pushed out by `off` (a door, a livery strip): quads of ring angles a0..a1 between z0 and z1
  function patch(g, tab, z0, z1, a0, a1, nz, na, off, uv, both) {
    const p = [0, 0, 0], q = [0, 0, 0], row = [];
    for (let i = 0; i <= nz; i++) { const z = lerp(z0, z1, i / nz), st = stAt(tab, z), r = [];
      for (let j = 0; j <= na; j++) { const a = lerp(a0, a1, j / na); ringPt(st, a, p); ringPt(st, a + 0.02, q); let nx = q[1] - p[1], ny = -(q[0] - p[0]); const l = hyp(nx, ny) || 1; nx /= l; ny /= l; r.push([p[0] + nx * off, p[1] + ny * off, z, nx, ny]); } row.push(r); }
    for (let i = 0; i < nz; i++) for (let j = 0; j < na; j++) { const A = row[i][j], B = row[i][j + 1], C = row[i + 1][j + 1], D = row[i + 1][j];
      const u0 = uv ? lerp(uv[0], uv[2], i / nz) : A[2], u1 = uv ? lerp(uv[0], uv[2], (i + 1) / nz) : D[2], v0 = uv ? lerp(uv[1], uv[3], j / na) : A[1], v1 = uv ? lerp(uv[1], uv[3], (j + 1) / na) : B[1];
      const a = g.v(A[0], A[1], A[2], A[3], A[4], 0, u0, v0), b = g.v(B[0], B[1], B[2], B[3], B[4], 0, u0, v1), c = g.v(C[0], C[1], C[2], C[3], C[4], 0, u1, v1), d = g.v(D[0], D[1], D[2], D[3], D[4], 0, u1, v0);
      // outward winding: (B - A) x (D - A) must follow the normal
      const ux = B[0] - A[0], uy = B[1] - A[1], vz = D[2] - A[2], f = (uy * vz) * A[3] + (-ux * vz) * A[4] > 0;
      if (f) g.i.push(a, b, c, a, c, d); else g.i.push(a, c, b, a, d, c);
      if (both) { const a2 = g.v(A[0], A[1], A[2], -A[3], -A[4], 0, u0, v0), b2 = g.v(B[0], B[1], B[2], -B[3], -B[4], 0, u0, v1), c2 = g.v(C[0], C[1], C[2], -C[3], -C[4], 0, u1, v1), d2 = g.v(D[0], D[1], D[2], -D[3], -D[4], 0, u1, v0); if (f) g.i.push(a2, c2, b2, a2, d2, c2); else g.i.push(a2, b2, c2, a2, c2, d2); } }
  }
  // a rotor blade along +x from r0 to r1 (chord along z, drooping `droop` m at the tip), with a coloured tip band
  function blade(g, r0, r1, chord, th, droop, col, tip) {
    const n = 5, rings = []; for (let i = 0; i <= n; i++) { const k = i / n, x = lerp(r0, r1, k), y = -droop * k * k, c = chord * (i === 0 ? 0.55 : 1), tw = (1 - k) * 0.14; rings.push([[x, y + c * 0.5 * tw, -c * 0.5], [x, y + th * 0.5, -c * 0.12], [x, y - c * 0.5 * tw, c * 0.5], [x, y - th * 0.5, -c * 0.12]]); }
    g.col(col).rm(0.55, 0.3); g.loft(rings.slice(0, n), { closed: true, flat: true, cap0: true }); g.col(tip || col); g.loft(rings.slice(n - 1), { closed: true, flat: true, cap1: true });
  }
  const BLK = '#121417', BLK2 = '#1a1d21', GRN = '#39ff14', MET = '#5a5d61', INT = '#1b1d20', OLV = '#2c3226';
  const NES_TAB = [[4.6, 0.16, 1.1, 1.46, 1], [4.35, 0.55, 0.86, 1.78, 0.9], [3.9, 0.9, 0.72, 2.16, 0.75], [3.3, 1.1, 0.66, 2.5, 0.6], [2.6, 1.2, 0.64, 2.7, 0.5], [1.45, 1.22, 0.64, 2.75, 0.45],
    [-0.95, 1.22, 0.64, 2.75, 0.45], [-2.4, 1.18, 0.68, 2.72, 0.5], [-3.2, 0.95, 0.95, 2.66, 0.6], [-4.0, 0.6, 1.45, 2.58, 0.8], [-4.8, 0.4, 1.78, 2.52, 1], [-8.1, 0.2, 2.22, 2.62, 1], [-8.6, 0.06, 2.38, 2.56, 1]];
  const NK = 20; // quads 0..9: the upper half from the left waist over the top to the right waist; 10..19: the lower half back round
  function nesCls(i, k) {
    const up = k <= 9, m = up ? Math.min(k, 9 - k) : Math.min(k - 10, 19 - k);
    if (i === 0) return 3;
    if (i === 1) return up && m >= 1 ? 2 : 3;
    if (i === 2 || i === 3) return up ? 2 : (m === 1 || m === 2) ? 2 : 1;
    if (i === 4) return up && m <= 2 ? 2 : 1;
    if (i === 5) return m <= 1 ? 0 : 1;
    if (i === 6) return up && m === 0 ? 2 : 4;
    return i >= 10 ? 1 : 4;
  }
  function minigun(K_, short) { // pivot at the origin, firing along +z; returns { body, barrels } builders
    const g = K_.geo(), b = K_.geo(), L = short ? 0.5 : 0.72;
    g.col('#1a1b1d').rm(0.45, 0.6); g.box(0, -0.075, -0.16, 0.13, 0.15, 0.56); g.col('#2a2c2f'); g.push().tr(0, 0, 0.12).rx(PI / 2).cyl(0, 0, 0, 0.075, 0.075, 0.1, 10, { caps: 'bt' }).pop();
    g.col('#232527'); g.push().tr(0.1, 0.0, -0.2).rx(PI / 2).cyl(0, 0, 0, 0.05, 0.05, 0.22, 8, { caps: 'bt' }).pop();                       // the drive motor
    if (!short) { g.col('#141516').rm(0.6, 0.3); g.box(0.085, -0.07, -0.5, 0.03, 0.16, 0.03); g.box(-0.085, -0.07, -0.5, 0.03, 0.16, 0.03); g.box(0, -0.01, -0.5, 0.2, 0.025, 0.03); g.box(0, -0.02, -0.44, 0.05, 0.04, 0.1);
      g.col('#3a3524').rm(0.6, 0.5); g.tube([[-0.07, -0.02, -0.1], [-0.16, -0.12, -0.12], [-0.2, -0.34, -0.16], [-0.2, -0.62, -0.2]], 0.045, 6);                 // the ammunition chute
      g.col('#1a1b1d').rm(0.5, 0.6); g.box(0, -0.2, 0, 0.04, 0.14, 0.04); g.box(0.09, -0.2, 0, 0.02, 0.2, 0.05); g.box(-0.09, -0.2, 0, 0.02, 0.2, 0.05); g.box(0, -0.215, 0, 0.2, 0.025, 0.05); }
    b.col('#232528').rm(0.35, 0.85); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.push().tr(Math.cos(a) * 0.042, Math.sin(a) * 0.042, 0.2).rx(PI / 2).cyl(0, 0, 0, 0.013, 0.013, L, 5, { caps: 't' }).pop(); }
    b.col('#17181a'); for (const z of [0.3, 0.2 + L * 0.62, 0.2 + L - 0.05]) b.push().tr(0, 0, z).rx(PI / 2).cyl(0, 0, 0, 0.064, 0.064, 0.03, 10, { caps: 'bt' }).pop();
    return { body: g, barrels: b, len: 0.2 + L };
  }
  function rocketPod(g, x, y, z, len, r, col) { // a seven-tube pod along z, its mouth at z + len / 2
    g.push().tr(x, y, z); g.col(col).rm(0.5, 0.4); g.push().tr(0, 0, -len / 2).rx(PI / 2).cyl(0, 0, 0, r, r, len, 12, { caps: '' }).pop();
    g.push().tr(0, 0, -len / 2).rx(-PI / 2).cyl(0, 0, 0, r, r * 0.35, 0.3, 12, { caps: 't' }).pop();
    g.col('#2a2c2f'); g.push().tr(0, 0, len / 2).rx(PI / 2).cyl(0, 0, 0, r, r, 0.001, 12, { caps: 't' }).pop();
    g.col('#030303').rm(0.9, 0); for (let i = 0; i < 7; i++) { const a = i / 6 * TAU, rr = i === 6 ? 0 : r * 0.62; g.push().tr(Math.cos(a) * rr, Math.sin(a) * rr, len / 2 + 0.004).rx(PI / 2).cyl(0, 0, 0, r * 0.24, r * 0.24, 0.001, 8, { caps: 't' }).pop(); }
    g.col(col).rm(0.5, 0.4); g.box(0, r - 0.02, 0, 0.07, 0.2, len * 0.5); g.pop();
  }
  // unlit materials shared by every rig of one renderer: the rotor blur disc, the lamps, the livery
  const MAT = { r: null };
  function mats() {
    const K_ = kit(), T = TH; if (MAT.r === (K_ && K_._r) && MAT.disc) return MAT;
    MAT.r = K_._r; MAT.list = [];
    MAT.discMake = (nb) => { const m = K_.shader({ transparent: true, depthWrite: false, side: T.DoubleSide, depthA: false,
      uniforms: { uA: { value: 0 }, uPh: { value: 0 }, uC: { value: new T.Color(0.05, 0.05, 0.055) }, uN: { value: nb } },
      vertexShader: 'varying vec2 vP; void main() { vP = uv; vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * mvPosition; }',
      fragmentShader: 'uniform float uA; uniform float uPh; uniform float uN; uniform vec3 uC; varying vec2 vP;\nvoid main() { float r = length( vP ); if ( r > 1.0 || r < 0.045 ) discard; float a = atan( vP.y, vP.x );\nfloat lob = pow( 0.5 + 0.5 * cos( ( a - uPh ) * uN ), 2.5 ); float lob2 = pow( 0.5 + 0.5 * cos( ( a + uPh * 0.37 ) * uN ), 6.0 );\nfloat al = uA * ( 0.085 + 0.25 * lob + 0.08 * lob2 ) * smoothstep( 1.0, 0.95, r ) * smoothstep( 0.045, 0.1, r ) * ( 0.55 + 0.45 * r );\nfloat tip = smoothstep( 0.925, 0.955, r ) * smoothstep( 0.995, 0.97, r );\nvec3 col = mix( uC, uC * vec3( 9.0, 7.0, 1.2 ), tip * 0.8 ); al += uA * tip * 0.2;\ngl_FragColor = vec4( col, al ); }' });
      MAT.list.push(m); return m; };
    MAT.disc = true;
    MAT.lamp = K_.shader({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, depthA: false,
      uniforms: { uT: { value: 0 }, uK: { value: 1 }, uLand: { value: 0 } },
      vertexShader: 'attribute vec4 aL; attribute vec3 aB; uniform float uT; uniform float uK; uniform float uLand; varying vec2 vU; varying vec3 vC;\nvoid main() { vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 ); float on = aB.x > 0.0 ? step( fract( uT / aB.x + aB.z ), aB.y ) + step( fract( uT / aB.x + aB.z + 0.12 ), aB.y ) * step( 1.5, aB.x ) : ( aB.x < 0.0 ? uLand : 1.0 );\nfloat s = aL.w * ( 1.0 + ( - mvPosition.z ) * 0.02 ) * ( 0.4 + 0.6 * min( on, 1.0 ) ); mvPosition.xy += uv * s; vU = uv; vC = aL.rgb * min( on, 1.0 ) * uK; gl_Position = projectionMatrix * mvPosition; }',
      fragmentShader: 'varying vec2 vU; varying vec3 vC;\nvoid main() { float d = dot( vU, vU ); float a = exp( - d * 6.0 ) * 0.55 + exp( - d * 60.0 ) * 2.4; a *= smoothstep( 1.0, 0.6, d ); gl_FragColor = vec4( vC * a, 1.0 ); }' });
    MAT.pool = K_.shader({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, depthA: false, uniforms: { uK: { value: 0 } },
      vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * mvPosition; }',
      fragmentShader: 'uniform float uK; varying vec2 vU;\nvoid main() { float d = dot( vU, vU ); gl_FragColor = vec4( vec3( 1.0, 0.94, 0.8 ) * uK * exp( - d * 3.2 ) * smoothstep( 1.0, 0.7, d ), 1.0 ); }' });
    MAT.list.push(MAT.lamp, MAT.pool);
    // the livery: one canvas (the cobra along the boom, THE VULTURE on the nose, the emblem, the call sign)
    MAT.liveryTex = K_.ctex(1024, 256, (c, w, h) => {
      c.clearRect(0, 0, w, h); c.lineCap = 'round'; c.lineJoin = 'round';
      // the cobra: tail at the left, the hooded head at the right (0..700 x 0..128)
      const yy = x => 64 + Math.sin(x * 0.021) * 17 * (0.25 + 0.75 * Math.min(1, x / 240));
      for (const [lw, col] of [[42, '#06140a'], [34, '#39ff14']]) { c.strokeStyle = col; c.beginPath(); for (let x = 14; x <= 560; x += 6) { c.lineWidth = lw * (0.3 + 0.7 * Math.min(1, x / 300)); if (x === 14) c.moveTo(x, yy(x)); else c.lineTo(x, yy(x)); } c.stroke();
        c.beginPath(); c.lineWidth = lw; for (let x = 200; x <= 560; x += 6) { if (x === 200) c.moveTo(x, yy(x)); else c.lineTo(x, yy(x)); } c.stroke(); }
      c.fillStyle = '#0c3a10'; for (let x = 40; x < 560; x += 26) { const y = yy(x), s = 7 * (0.4 + 0.6 * Math.min(1, x / 300)); c.beginPath(); c.moveTo(x - s, y); c.lineTo(x, y - s); c.lineTo(x + s, y); c.lineTo(x, y + s); c.fill(); }
      c.fillStyle = '#06140a'; c.beginPath(); c.ellipse(606, 62, 74, 56, 0, 0, TAU); c.fill(); c.fillStyle = '#39ff14'; c.beginPath(); c.ellipse(606, 62, 66, 49, 0, 0, TAU); c.fill();       // the hood
      c.fillStyle = '#0c3a10'; c.beginPath(); c.ellipse(590, 62, 38, 30, 0, 0, TAU); c.fill(); c.fillStyle = '#39ff14'; c.beginPath(); c.ellipse(596, 62, 26, 19, 0, 0, TAU); c.fill();
      c.fillStyle = '#06140a'; c.beginPath(); c.moveTo(640, 34); c.lineTo(694, 50); c.lineTo(700, 62); c.lineTo(694, 76); c.lineTo(640, 92); c.closePath(); c.fill();                            // the head
      c.fillStyle = '#39ff14'; c.beginPath(); c.moveTo(644, 40); c.lineTo(688, 53); c.lineTo(693, 62); c.lineTo(688, 72); c.lineTo(644, 86); c.closePath(); c.fill();
      c.fillStyle = '#fff36b'; c.beginPath(); c.ellipse(668, 53, 6, 4, 0.3, 0, TAU); c.fill(); c.fillStyle = '#000'; c.fillRect(667, 49, 2.5, 8);
      c.strokeStyle = '#ff3b6b'; c.lineWidth = 3; c.beginPath(); c.moveTo(694, 63); c.lineTo(716, 60); c.moveTo(706, 62); c.lineTo(720, 68); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(676, 72); c.lineTo(680, 86); c.lineTo(684, 71); c.fill();
      // THE VULTURE (the nose), twice: once to read from each side
      c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = '900 46px "Secular One", "Rubik", Impact, system-ui, sans-serif';
      c.fillStyle = '#06140a'; c.fillText('THE VULTURE', 258, 172); c.fillStyle = '#d8dccf'; c.fillText('THE VULTURE', 255, 169);
      c.font = '900 30px "Secular One", "Rubik", "Arial Hebrew", system-ui, sans-serif'; c.fillStyle = '#39ff14'; c.fillText('נשר', 255, 222); c.fillRect(120, 204, 80, 4); c.fillRect(310, 204, 80, 4);
      // the emblem: a cobra coiled round a tower
      c.save(); c.translate(900, 64); c.fillStyle = '#06140a'; c.beginPath(); c.arc(0, 0, 60, 0, TAU); c.fill(); c.strokeStyle = '#39ff14'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 54, 0, TAU); c.stroke();
      c.fillStyle = '#1d2a1f'; c.fillRect(-9, -40, 18, 80); c.fillStyle = '#39ff14'; for (let i = 0; i < 6; i++) c.fillRect(-5, -34 + i * 13, 10, 3);
      c.lineWidth = 9; c.beginPath(); for (let i = 0; i <= 40; i++) { const k = i / 40, a = k * 13, x = Math.sin(a) * (22 - k * 6), y = 40 - k * 66; if (!i) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke();
      c.beginPath(); c.ellipse(4, -34, 15, 11, -0.4, 0, TAU); c.fill(); c.restore();
      // the call sign and the stencils
      c.font = '900 40px "Secular One", "Rubik", Impact, system-ui, sans-serif'; c.fillStyle = '#9aa39a'; c.fillText('CB-07', 640, 170); c.font = '700 17px system-ui, sans-serif'; c.fillStyle = '#c9a21a'; c.fillText('▲ DANGER · ROTOR ▲', 640, 214); c.fillText('סכנה · רוטור זנב', 640, 238);
      c.fillStyle = '#c9a21a'; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(800 + i * 24, 150); c.lineTo(812 + i * 24, 150); c.lineTo(800 + i * 24, 180); c.lineTo(788 + i * 24, 180); c.fill(); }
      c.font = '700 20px system-ui, sans-serif'; c.fillStyle = '#d8dccf'; c.fillText('RESCUE →', 880, 214); c.fillText('NO STEP', 880, 240);
    }, { clamp: true });
    MAT.livery = new T.MeshStandardMaterial({ map: MAT.liveryTex, emissiveMap: MAT.liveryTex, emissive: new T.Color(0.35, 0.35, 0.35), transparent: true, alphaTest: 0.04, roughness: 0.5, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false });
    MAT.livery.defines = { LK_AP: '' }; MAT.list.push(MAT.livery);
    MAT.glass = K_.mat.glassV.clone(); MAT.glass.defines = { LK_AP: '' }; MAT.glass.opacity = 0.3; MAT.glass.color.setRGB(0.02, 0.035, 0.03); MAT.list.push(MAT.glass);
    return MAT;
  }
  function freeMats() { if (MAT.list) for (const m of MAT.list) { try { m.dispose(); } catch (e) {} } MAT.r = null; MAT.disc = null; MAT.list = null; MAT.panelC = null; }
  function discMesh(R, nb) { // a flat ring whose y grows with the radius: scale.y = R * tan(coning)
    const T = TH, n = 40, pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); pos.push(0, 0, 0, c * R, 1, s * R); uv.push(0, 0, c, s); }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); own(g);
    const m = new T.Mesh(g, mats().discMake(nb)); m.frustumCulled = false; m.renderOrder = 6; m.userData.rlSkip = true; m.scale.y = 0.001; return m;
  }
  function lampMesh(list) { // [x, y, z, r, g, b, size, period, duty, phase]: period 0 = steady, < 0 = the landing light
    const T = TH, pos = [], uv = [], aL = [], aB = [], idx = [];
    list.forEach((l, i) => { for (const c of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(l[0], l[1], l[2]); uv.push(c[0], c[1]); aL.push(l[3], l[4], l[5], l[6]); aB.push(l[7] || 0, l[8] || 0, l[9] || 0); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('aL', new T.Float32BufferAttribute(aL, 4)); g.setAttribute('aB', new T.Float32BufferAttribute(aB, 3)); g.setIndex(idx); own(g);
    const m = new T.Mesh(g, mats().lamp); m.frustumCulled = false; m.renderOrder = 7; m.userData.rlSkip = true; return m;
  }
  const anchor = (parent, p, h) => { const o = new TH.Object3D(); o.position.set(p[0], p[1], p[2]); if (h) o.rotation.y = h; o.x = p[0]; o.y = p[1]; o.z = p[2]; o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; parent.add(o); return o; };
  function gunRig(K_, parent, at, h, short) {
    const T = TH, mg = minigun(K_, short), mount = new T.Group(), yaw = new T.Group(), pitch = new T.Group(), spin = new T.Group();
    mount.position.set(at[0], at[1], at[2]); mount.rotation.y = h; parent.add(mount); mount.add(yaw); yaw.add(pitch);
    const body = K_.mesh(mg.body, 'paint'); pitch.add(body); const bar = K_.mesh(mg.barrels, 'paint'); spin.add(bar); pitch.add(spin);
    const muzzle = new T.Object3D(); muzzle.position.set(0, 0, mg.len + 0.04); pitch.add(muzzle);
    return { mount, yaw, pitch, barrels: spin, muzzle, spin: 0, heat: 0, body, bar };
  }

  /* ---- the NESHER */
  function buildNesher(o) {
    const K_ = kit(), T = TH, M = mats(), D = DIM.nesher, group = new T.Group(), detail = new T.Group(); group.name = 'nesher'; group.add(detail);
    const g = K_.geo(), gg = K_.geo(), cols = { 1: [BLK, 0.42, 0.4], 3: ['#08090a', 0.28, 0.5], 4: [BLK2, 0.48, 0.35], in: [INT, 0.85, 0.05] };
    hull(g, gg, NES_TAB, NK, nesCls, cols, { posts: [5], sub: 2 });
    g.col('#08090a').rm(0.3, 0.5); g.push().tr(0, 1.28, 4.6).rx(PI / 2).sph(0, 0, 0, 0.16, 0.1, 0.18, 8, 3, { t1: PI / 2 }).pop();                                       // the nose cap
    // door sills, the floor, the rear bulkhead
    g.col(INT).rm(0.9, 0.1); g.quad([-1.17, 0.95, 3.5], [1.17, 0.95, 3.5], [1.17, 0.95, -2.36], [-1.17, 0.95, -2.36]); g.quad([1.14, 0.95, -2.36], [-1.14, 0.95, -2.36], [-1.14, 2.68, -2.36], [1.14, 2.68, -2.36]);
    g.col('#2a2c30').rm(0.5, 0.7); for (const s of [1, -1]) { g.box(s * 1.2, 0.86, 0.25, 0.06, 0.1, 2.4); g.box(s * 1.21, 2.5, 0.25, 0.05, 0.06, 2.4); g.box(s * 1.19, 0.9, -2.1, 0.05, 0.04, 2.3); }
    // the engine cowl: two turbines side by side, intakes, exhausts, the mast
    const CW = [[1.75, 0.5, 2.5, 3.02, 0.9], [1.5, 0.78, 2.5, 3.34, 0.7], [0.6, 0.86, 2.5, 3.44, 0.6], [-1.6, 0.84, 2.5, 3.4, 0.6], [-3.0, 0.62, 2.5, 3.12, 0.7], [-4.3, 0.3, 2.3, 2.72, 1]];
    hull(g, null, CW, 14, (i, k) => (k <= 6 ? (i === 0 ? 5 : 1) : 0), { 1: [BLK2, 0.5, 0.4], 5: ['#0a0b0c', 0.4, 0.5] }, { frames: false });
    g.col('#020202').rm(0.9, 0.1); for (const s of [1, -1]) g.push().tr(s * 0.36, 3.0, 1.66).rx(PI / 2 - 0.25).cyl(0, 0, 0, 0.2, 0.2, 0.01, 10, { caps: 't' }).pop();
    g.col('#34363a').rm(0.4, 0.85); for (const s of [1, -1]) { g.tube([[s * 0.42, 3.12, -2.7], [s * 0.6, 3.22, -3.3], [s * 0.86, 3.3, -3.75]], 0.17, 8, { cap1: false }); g.col('#020202').rm(0.95, 0); g.push().tr(s * 0.84, 3.295, -3.72).ry(s * 0.5).rx(PI / 2 - 0.15).cyl(0, 0, 0, 0.14, 0.14, 0.01, 8, { caps: 't' }).pop(); g.col('#34363a').rm(0.4, 0.85); }
    g.col(BLK2).rm(0.5, 0.4); g.cyl(0, 3.38, 0, 0.3, 0.24, 0.2, 12, { caps: 't' }); g.col(MET).rm(0.35, 0.9); g.cyl(0, 3.5, 0, 0.09, 0.09, 0.4, 8); g.cyl(0, 3.62, 0, 0.3, 0.3, 0.035, 12, { caps: 'bt' });
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; g.tube([[Math.cos(a) * 0.27, 3.64, Math.sin(a) * 0.27], [Math.cos(a + 0.5) * 0.3, 3.88, Math.sin(a + 0.5) * 0.3]], 0.014, 4); }
    // the tail: fin, stabilisers, the tail-rotor gearbox, the skid
    g.col(BLK).rm(0.5, 0.35); g.extrude([[-7.35, 2.5], [-8.3, 2.42], [-8.78, 4.28], [-8.32, 4.34], [-7.95, 3.3]], -0.05, 0.05);
    for (const s of [1, -1]) { g.push().tr(s * 0.16, 2.36, -6.7); g.loft([[[0, 0.02, 0.38], [0, 0.05, 0], [0, 0.02, -0.38], [0, -0.03, 0]], [[s * 1.35, 0.02, 0.22], [s * 1.35, 0.04, -0.06], [s * 1.35, 0.02, -0.34], [s * 1.35, -0.01, -0.06]]], { closed: true, flat: true, cap1: true }); g.pop(); }
    g.col(MET).rm(0.4, 0.8); g.push().tr(0.05, 3.75, -8.45).rz(-PI / 2).cyl(0, 0, 0, 0.1, 0.08, 0.2, 8).pop(); g.col('#1a1b1d').rm(0.5, 0.5); g.tube([[0, 2.3, -7.6], [0, 1.95, -8.2], [0, 1.88, -8.42]], 0.028, 5, { cap1: true });
    g.col(GRN).rm(0.5, 0, 0.55, 0); g.box(0, 4.3, -8.55, 0.11, 0.05, 0.46); for (const s of [1, -1]) g.box(s * 1.5, 2.375, -6.75, 0.03, 0.035, 0.3);                                             // neon trims
    // skids, cross tubes, steps
    g.col('#1b1c1e').rm(0.45, 0.6); for (const s of [1, -1]) { g.tube([[s * 1.35, 0.06, -2.5], [s * 1.35, 0.06, 2.2], [s * 1.35, 0.13, 2.62], [s * 1.35, 0.36, 2.98]], 0.06, 8, { cap0: true, cap1: true }); g.box(s * 1.35, 0.0, -0.2, 0.16, 0.025, 3.6);
      g.box(s * 1.33, 0.5, 0.3, 0.26, 0.03, 1.5); g.box(s * 1.33, 0.5, 2.15, 0.22, 0.03, 0.5); }
    for (const z of [1.55, -1.6]) g.tube([[-1.35, 0.08, z], [-1.2, 0.4, z], [-0.75, 0.66, z], [0.75, 0.66, z], [1.2, 0.4, z], [1.35, 0.08, z]], 0.05, 7);
    // stub wings + the two seven-tube pods, pylons, wing-tip rails
    for (const s of [1, -1]) { g.col(BLK2).rm(0.5, 0.4); g.push().tr(s * 1.12, 0.8, -1.3); g.loft([[[0, 0.09, 0.62], [0, 0.11, 0], [0, 0.05, -0.62], [0, -0.03, 0]], [[s * 1.3, 0.0, 0.42], [s * 1.3, 0.035, 0.02], [s * 1.3, 0.0, -0.44], [s * 1.3, -0.045, 0.02]]], { closed: true, flat: true, cap1: true }); g.pop();
      rocketPod(g, s * D.pods[0], D.pods[1], -1.22, 1.6, 0.25, '#1c1e21'); g.col(GRN).rm(0.5, 0, 0.5, 0); g.push().tr(s * D.pods[0], D.pods[1], -0.9).rx(PI / 2).cyl(0, 0, 0, 0.256, 0.256, 0.05, 12, { caps: '' }).pop(); }
    // the hook, antennas, pitot tubes, the wire cutters, the search light, door-gun posts and ammunition boxes, handles
    g.col(MET).rm(0.4, 0.85); g.box(0, 0.5, 0, 0.16, 0.16, 0.22); g.tube([[0, 0.5, 0], [0, 0.42, 0.02], [0.05, 0.36, 0.02], [0.05, 0.42, -0.04]], 0.022, 5);
    g.col('#101112').rm(0.5, 0.5); g.tube([[0, 2.5, -5.6], [0, 3.5, -6.1]], 0.012, 4, { cap1: true }); g.box(0, 0.44, -1.6, 0.02, 0.22, 0.3); g.tube([[0.3, 1.36, 4.5], [0.3, 1.36, 4.95]], 0.014, 4, { cap1: true }); g.tube([[-0.3, 1.36, 4.5], [-0.3, 1.36, 4.95]], 0.014, 4, { cap1: true });
    g.extrude([[2.55, 2.72], [2.95, 2.62], [2.62, 3.1]], -0.012, 0.012); g.extrude([[4.2, 0.82], [3.85, 0.74], [4.28, 0.5]], -0.012, 0.012);
    g.col('#2a2c2f').rm(0.3, 0.8); g.push().tr(0.42, 0.62, 3.32).rx(PI / 2 + 0.5).cyl(0, 0, 0, 0.1, 0.12, 0.12, 10, { caps: 'b' }).pop(); g.col('#fff6da').rm(0.2, 0, 1.2, 1); g.push().tr(0.42, 0.565, 3.42).rx(PI / 2 + 0.5).cyl(0, 0, 0, 0.1, 0.1, 0.005, 10, { caps: 't' }).pop();
    g.col('#1a1b1d').rm(0.45, 0.6); for (const s of [1, -1]) { g.tube([[s * 1.12, 0.95, 0.35], [s * 1.2, 1.5, 0.35], [s * D.gunPivot[0], D.gunPivot[1] - 0.2, 0.35]], 0.035, 6); g.tube([[s * 1.12, 0.95, 0.75], [s * 1.21, 1.52, 0.37]], 0.02, 4);
      g.col('#3a3524').rm(0.6, 0.4); g.box(s * 0.92, 0.95, 0.95, 0.3, 0.26, 0.42); g.col('#1a1b1d').rm(0.45, 0.6); g.box(s * 1.235, 1.5, 2.0, 0.02, 0.03, 0.2); }
    // the cockpit: seats, the panel housing, the console, pedals
    for (const s of [1, -1]) { const x = s * 0.56, z = 2.02; g.col('#202226').rm(0.7, 0.2); g.box(x, 0.95, z - 0.02, 0.5, 0.3, 0.5); g.col(OLV).rm(0.9, 0); g.box(x, 1.29, z + 0.0, 0.46, 0.1, 0.46);
      g.push().tr(x, 1.37, z - 0.25).rx(-0.14); g.box(0, 0, 0, 0.46, 0.66, 0.09); g.col('#202226').rm(0.7, 0.2); g.box(0, 0.66, 0, 0.26, 0.2, 0.08); g.box(0.26, -0.1, 0.12, 0.03, 0.6, 0.34); g.box(-0.26, -0.1, 0.12, 0.03, 0.6, 0.34); g.pop();
      g.col('#141516').rm(0.6, 0.5); for (const p of [0.1, -0.1]) { g.box(x + p, 1.1, z + 0.74, 0.09, 0.1, 0.03); g.box(x + p, 0.95, z + 0.76, 0.02, 0.16, 0.02); } }
    g.col('#141517').rm(0.7, 0.2); g.push().tr(0, 1.42, 3.16); g.box(0, 0, 0, 1.56, 0.5, 0.3, { t: [1, 0.75], tz: 0.05 }); g.box(0, 0.5, -0.1, 1.6, 0.03, 0.42); g.pop(); g.box(0, 0.95, 2.6, 0.3, 0.5, 0.9); g.box(0, 0.95, 3.1, 0.5, 0.5, 0.3);
    g.col('#2c2e31').rm(0.5, 0.4); g.box(0, 1.45, 2.6, 0.26, 0.012, 0.8); g.col('#39ff14').rm(0.5, 0, 1.4, 0); for (let i = 0; i < 6; i++) g.box(-0.08 + (i % 3) * 0.08, 1.462, 2.35 + ((i / 3) | 0) * 0.3, 0.03, 0.004, 0.03); g.col('#ff8a2a').rm(0.5, 0, 1.4, 0); for (let i = 0; i < 3; i++) g.box(-0.08 + i * 0.08, 1.462, 2.5, 0.03, 0.004, 0.03);
    // the cabin: a four-seat sling bench against the bulkhead, grab rails, a first-aid box, a fire bottle
    g.col('#2a2c30').rm(0.5, 0.7); g.tube([[-1.1, 1.36, -1.56], [1.1, 1.36, -1.56]], 0.02, 5); g.tube([[-1.1, 2.2, -2.3], [1.1, 2.2, -2.3]], 0.02, 5); for (const x of [-1.1, -0.57, 0, 0.57, 1.1]) g.tube([[x, 0.95, -1.58], [x, 1.36, -1.56], [x, 1.4, -2.3], [x, 2.2, -2.3]], 0.016, 4);
    g.col(OLV).rm(0.95, 0); g.box(0, 1.36, -1.8, 2.2, 0.035, 0.46); g.push().tr(0, 1.42, -2.28).rx(-0.08); g.box(0, 0, 0, 2.2, 0.74, 0.03); g.pop();
    g.col('#2a2c30').rm(0.5, 0.7); g.tube([[-0.9, 2.6, 1.3], [-0.9, 2.6, -0.8]], 0.016, 4); g.tube([[0.9, 2.6, 1.3], [0.9, 2.6, -0.8]], 0.016, 4); g.col('#b3261e').rm(0.5, 0.2); g.cyl(1.0, 0.95, -2.2, 0.07, 0.07, 0.34, 8); g.col('#d8dccf').rm(0.6, 0); g.box(-0.95, 1.9, -2.33, 0.3, 0.22, 0.06);
    const body = K_.mesh(g, 'paint'); body.name = 'body'; group.add(body);
    const glass = new T.Mesh(gg.build(), M.glass); glass.renderOrder = 5; glass.name = 'glass'; group.add(glass);
    // the instrument panel (a canvas) + the sticks
    const pc = document.createElement('canvas'); pc.width = 512; pc.height = 160; const ptex = new T.CanvasTexture(pc); ptex.encoding = T.sRGBEncoding; ptex.generateMipmaps = false; ptex.minFilter = T.LinearFilter; own(ptex);
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute([0.75, 1.445, 3.0, -0.75, 1.445, 3.0, -0.75, 1.9, 3.055, 0.75, 1.9, 3.055], 3)); pg.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); pg.setIndex([0, 1, 2, 0, 2, 3]); own(pg);
    const pmat = own(new T.MeshBasicMaterial({ map: ptex })); pmat.defines = { LK_AP: '' }; const panel = new T.Mesh(pg, pmat); panel.userData.rlSkip = true; detail.add(panel);
    const sg = K_.geo(); sg.col('#111213').rm(0.5, 0.5); for (const s of [1, -1]) { const x = s * 0.56; sg.tube([[x, 0, 0], [x, 0.3, -0.04], [x, 0.52, -0.05]], 0.016, 5); sg.col('#060606'); sg.tube([[x, 0.5, -0.05], [x, 0.64, -0.07]], 0.024, 6, { cap1: true }); sg.col('#111213'); }
    const sticks = K_.mesh(sg, 'paint'); sticks.position.set(0, 0.95, 2.45); detail.add(sticks);
    const cg = K_.geo(); cg.col('#111213').rm(0.5, 0.5); for (const s of [1, -1]) { const x = s * 0.56 + 0.27; cg.tube([[x, 0, 0], [x, 0.3, 0.2]], 0.016, 5); cg.col('#060606'); cg.tube([[x, 0.3, 0.2], [x, 0.38, 0.3]], 0.026, 6, { cap1: true }); cg.col('#111213'); }
    const colls = K_.mesh(cg, 'paint'); colls.position.set(0, 1.12, 1.85); detail.add(colls);
    // the livery (an alpha decal on the hull) and Dolev's tag
    const lg = K_.geo(); lg.col('#ffffff');
    for (const s of [1, -1]) { const a = s > 0 ? 0 : PI, f = s > 0 ? 1 : -1;
      patch(lg, NES_TAB, -8.0, -4.9, a - 0.9 * f, a + 0.9 * f, 8, 2, 0.008, [0.02, 0.5, 0.44, 1.0]); patch(lg, NES_TAB, -4.9, -2.5, a - 0.62 * f, a + 0.66 * f, 5, 3, 0.008, [0.44, 0.5, 0.705, 1.0]);       // the cobra, head toward the nose
      patch(lg, NES_TAB, s > 0 ? 4.3 : 2.75, s > 0 ? 2.75 : 4.3, a - 0.52 * f, a - 0.1 * f, 5, 2, 0.01, [0.04, 0.02, 0.46, 0.48]);                                                                         // THE VULTURE
      patch(lg, NES_TAB, s > 0 ? -1.2 : -2.2, s > 0 ? -2.2 : -1.2, a - 0.42 * f, a - 0.18 * f, 2, 1, 0.01, [0.53, 0.26, 0.72, 0.42]);                                                                        // the call sign
    }
    for (const s of [1, -1]) { const x = s * 0.83; lg.push().tr(x, 3.0, -0.6); const v = [[0, -0.3, s > 0 ? 0.5 : -0.5], [0, -0.3, s > 0 ? -0.5 : 0.5], [-s * 0.06, 0.3, s > 0 ? -0.5 : 0.5], [-s * 0.06, 0.3, s > 0 ? 0.5 : -0.5]]; lg.quad(v[0], v[1], v[2], v[3], [0.82, 0.52, 0.94, 0.98]); lg.pop(); }
    const livery = new T.Mesh(lg.build(), M.livery); livery.renderOrder = 3; livery.userData.lkNoCast = true; group.add(livery);
    const tag = new T.Group(); tag.visible = false; group.add(tag);
    if (K_.graffiti) for (const s of [1, -1]) { const m = K_.graffiti('sofa', 2.6, 0.62); m.position.set(s * 0.345, 2.16, -6.2); m.rotation.y = s * PI / 2; m.rotation.x = -0.0; m.rotation.z = s * 0.125; tag.add(m); }
    // sliding doors
    const doors = {};
    for (const s of [1, -1]) { const dg = K_.geo(), a = s > 0 ? 0 : PI, f = s > 0 ? 1 : -1; dg.col(BLK2).rm(0.55, 0.3); patch(dg, NES_TAB, 1.43, -0.93, a - 0.63 * f, a + 0.02 * f, 1, 3, 0.03, null, true); patch(dg, NES_TAB, 1.43, 1.05, a + 0.02 * f, a + 0.63 * f, 1, 3, 0.03, null, true); patch(dg, NES_TAB, -0.55, -0.93, a + 0.02 * f, a + 0.63 * f, 1, 3, 0.03, null, true);
      dg.col('#06090c').rm(0.07, 0.1); patch(dg, NES_TAB, 1.05, -0.55, a + 0.02 * f, a + 0.63 * f, 1, 3, 0.03, null, true); dg.col('#2a2c2f').rm(0.4, 0.7); dg.box(s * 1.27, 1.6, 1.2, 0.03, 0.04, 0.16);
      const m = K_.mesh(dg, 'paint'); m.name = 'door' + (s > 0 ? 'L' : 'R'); group.add(m); doors[s > 0 ? 'L' : 'R'] = m; }
    // rotors
    const rotor = new T.Group(); rotor.position.set(0, D.hubY, 0); group.add(rotor); const rg = K_.geo(), spinG = new T.Group(); rotor.add(spinG);
    rg.col(MET).rm(0.35, 0.9); rg.cyl(0, -0.12, 0, 0.2, 0.16, 0.2, 10, { caps: 'bt' }); rg.cyl(0, 0.08, 0, 0.1, 0.03, 0.12, 8);
    for (let i = 0; i < 4; i++) { rg.push().ry(i * PI / 2); rg.col('#2a2c2f').rm(0.4, 0.8); rg.box(0.38, -0.05, 0, 0.5, 0.09, 0.16); rg.tube([[0.2, -0.1, 0.12], [0.55, -0.02, 0.2]], 0.014, 4); blade(rg, 0.6, D.rotorR, 0.46, 0.055, 0.3, '#0c0d0e', '#c9a21a'); rg.pop(); }
    const blades = K_.mesh(rg, 'paint'); spinG.add(blades); const disc = discMesh(D.rotorR, 4); rotor.add(disc);
    const tail = new T.Group(); tail.position.set(0.26, 3.75, -8.45); group.add(tail); const tg = K_.geo(), tspin = new T.Group(); tail.add(tspin);
    tg.col(MET).rm(0.35, 0.9); tg.push().rz(-PI / 2).cyl(0, -0.03, 0, 0.07, 0.07, 0.1, 8, { caps: 'bt' }).pop(); for (let i = 0; i < 2; i++) { tg.push().rx(i * PI).rz(PI / 2); blade(tg, 0.1, 1.35, 0.2, 0.03, 0, '#0c0d0e', '#b3261e'); tg.pop(); }
    const tblades = K_.mesh(tg, 'paint'); tspin.add(tblades); const tdisc = discMesh(1.35, 2); tdisc.rotation.z = PI / 2; tdisc.scale.y = 0.001; tail.add(tdisc);
    // rotor tie-downs (parked)
    const tieG = K_.geo(); tieG.col('#b3261e').rm(0.8, 0); for (const s of [1, -1]) { tieG.tube([[0, 3.6, s * 7.2], [0, 2.0, s * (s > 0 ? 4.4 : 6.6)], [0, s > 0 ? 1.5 : 2.4, s * (s > 0 ? 4.5 : 6.4)]], 0.012, 4); tieG.box(0, 2.6, s * (s > 0 ? 5.4 : 6.9), 0.01, 0.3, 0.12); }
    const tied = K_.mesh(tieG, 'paint2'); tied.visible = false; tied.castShadow = false; group.add(tied);
    // guns
    const guns = { L: gunRig(K_, group, D.gunPivot, PI / 2), R: gunRig(K_, group, [-D.gunPivot[0], D.gunPivot[1], D.gunPivot[2]], -PI / 2) }; guns.L.side = 1; guns.R.side = -1;
    const cgm = K_.geo(); cgm.col('#141517').rm(0.4, 0.6); cgm.sph(0, 0.04, 0, 0.2, 0.2, 0.2, 10, 5, { t0: PI * 0.4 }); const chinBall = K_.mesh(cgm, 'paint');
    const chin = gunRig(K_, group, D.chin, 0, true); chin.yaw.add(chinBall); chin.pitch.position.y = -0.1;
    // lamps: nav red (left) / green (right) on the wing tips, a white tail lamp, red beacons, white strobes, the landing light
    const lamps = lampMesh([[2.46, 0.82, -1.3, 1, 0.08, 0.05, 0.11, 0, 0, 0], [-2.46, 0.82, -1.3, 0.1, 1, 0.25, 0.11, 0, 0, 0], [0, 2.47, -8.62, 1, 1, 0.9, 0.09, 0, 0, 0],
      [0, 4.38, -8.5, 1, 0.1, 0.06, 0.26, 1.1, 0.09, 0], [0, 0.42, -0.9, 1, 0.1, 0.06, 0.24, 1.1, 0.09, 0.5], [2.46, 0.86, -1.5, 1, 1, 1, 0.3, 1.6, 0.035, 0.2], [-2.46, 0.86, -1.5, 1, 1, 1, 0.3, 1.6, 0.035, 0.2],
      [0.42, 0.55, 3.45, 1, 0.95, 0.82, 0.5, -1, 0, 0]]); group.add(lamps);
    const poolG = own(new T.PlaneGeometry(1, 1)); poolG.rotateX(-PI / 2); const pool = new T.Mesh(poolG, M.pool); pool.visible = false; pool.renderOrder = 4; pool.userData.rlSkip = true; pool.frustumCulled = false;
    const anchors = {}; for (const k in D.anchors) anchors[k] = anchor(group, D.anchors[k]);
    const seats = {}; for (const k in D.seats) seats[k] = anchor(group, D.seats[k], D.seats[k][3]);
    seats.list = [seats.pilot, seats.copilot, seats.pax0, seats.pax1, seats.pax2, seats.pax3];
    const podM = { L: anchor(group, [D.pods[0], D.pods[1], -0.4]), R: anchor(group, [-D.pods[0], D.pods[1], -0.4]) };
    const exh = [anchor(group, [0.9, 3.32, -3.8]), anchor(group, [-0.9, 3.32, -3.8])], eye = anchor(group, D.eye);
    K_.casters(group); glass.castShadow = false; livery.castShadow = false; lamps.castShadow = false; disc.castShadow = false; tdisc.castShadow = false; panel.castShadow = false;
    const rig = { kind: 'nesher', group, body, glass, detail, rotor, rotorSpin: spinG, blades, disc, tail, tailSpin: tspin, tailBlades: tblades, tailDisc: tdisc, guns, chin, pods: podM, doors, anchors, seats, exhaust: exh, eye, lamps, pool, panel, sticks, colls, livery, tag, tied, dim: D,
      rpm: 0, ang: 0, ph: 0, damage: 0, door: { L: 0, R: 0 }, panelT: 0, smokeT: 0, pc, ptex, r: 4.2, tris: (g.tris + gg.tris + rg.tris + tg.tris + lg.tris) | 0, rotorR: D.rotorR, hubY: D.hubY, lampK: 1, land: 0 };
    rig.setDoor = function (side, k) { for (const sd of (side === 'L' || side === 'R') ? [side] : ['L', 'R']) { const m = doors[sd], s = sd === 'L' ? 1 : -1; k = sat(k); rig.door[sd] = k; m.position.set(s * 0.075 * Math.min(1, k * 6), 0, -2.36 * sstep(0.1, 1, k)); } };
    rig.setTag = function (on) { tag.visible = !!on; };
    rig.setTied = function (on) { tied.visible = !!on; if (on) { rig.rpm = 0; spinG.rotation.y = PI / 2; } };
    rig.setDamage = function (k) { rig.damage = sat(k); };
    rig.setRotor = function (rpm) { rig.rpm = sat(rpm); rotorVis(rig); };
    rig.update = function (dt, st) { heliTick(rig, dt, st || EMPTY); };
    rig.dispose = function () { if (group.parent) group.parent.remove(group); if (pool.parent) pool.parent.remove(pool); for (const m of [disc, tdisc]) { try { m.material.dispose(); } catch (e) {} } };
    group.userData.rig = rig; rig.setDoor('L', o.doors === undefined ? 1 : o.doors); rig.setDoor('R', o.doors === undefined ? 1 : o.doors); rotorVis(rig); drawPanel(rig, null); if (o.tag) rig.setTag(true); if (o.tied) rig.setTied(true);
    return rig;
  }
  function rotorVis(rig) {
    const k = rig.rpm, a = sstep(0.16, 0.62, k); rig.blades.visible = k < 0.6; if (rig.disc) { rig.disc.visible = a > 0.01; rig.disc.material.uniforms.uA.value = a; }
    if (rig.tailBlades) rig.tailBlades.visible = k < 0.45; if (rig.tailDisc) { rig.tailDisc.visible = a > 0.01; rig.tailDisc.material.uniforms.uA.value = a * 0.9; }
  }
  // per-frame animation of any helicopter rig. st = { rpm, coll, tiltX, tiltZ, night, fx, cam (camera), cockpit, panel: {...}, stickX, stickY, land }
  function heliTick(rig, dt, st) {
    if (st.rpm !== undefined) rig.rpm = st.rpm; const k = rig.rpm, K_ = kit();
    rig.ang += k * 34 * dt; rig.ph += dt * (k > 0.8 ? -1.9 : k * 9); rig.rotorSpin.rotation.y = rig.ang; rotorVis(rig);
    const sunK = K_ && K_.U && K_.U.sunC && K_.U.sunC.value ? Math.min(1.4, (K_.U.sunC.value.r + K_.U.sunC.value.g + K_.U.sunC.value.b) * 0.22 + (K_.U.amb.value.r + K_.U.amb.value.g + K_.U.amb.value.b) * 0.3) : 0.6;
    if (rig.disc) { const u = rig.disc.material.uniforms; u.uPh.value = rig.ph; u.uC.value.setRGB(0.012 + 0.05 * sunK, 0.012 + 0.05 * sunK, 0.014 + 0.055 * sunK); rig.disc.scale.y = Math.max(0.001, rig.rotorR * Math.tan(0.02 + 0.055 * k * (0.5 + 0.5 * (st.coll === undefined ? 0.5 : st.coll)))); }
    rig.rotor.rotation.x = (st.tiltX || 0); rig.rotor.rotation.z = (st.tiltZ || 0);
    if (rig.tailSpin) { rig.tailSpin.rotation.x = rig.ang * 4.3; if (rig.tailDisc) { const u = rig.tailDisc.material.uniforms; u.uPh.value = -rig.ph * 1.7; u.uC.value.copy(rig.disc.material.uniforms.uC.value); rig.tailDisc.scale.y = 0.001; } }
    for (const gk of ['L', 'R']) { const gn = rig.guns && rig.guns[gk]; if (gn && gn.spin) { gn.barrels.rotation.z += gn.spin * 40 * dt; } }
    if (rig.lamps) { const u = rig.lamps.material.uniforms; u.uT.value = st.t !== undefined ? st.t : (u.uT.value + dt); u.uK.value = rig.lampK = lerp(0.9, 3.2, sat(st.night === undefined ? 0.5 : st.night)); u.uLand.value = rig.land = st.land || 0; }
    if (rig.sticks) { rig.sticks.rotation.x = (st.stickY || 0) * 0.1; rig.sticks.position.x = -(st.stickX || 0) * 0.04; rig.colls.rotation.x = -0.25 + (st.coll === undefined ? 0.4 : st.coll) * 0.3; }
    if (rig.pc) { rig.panelT -= dt; if (rig.panelT <= 0 && (st.panel || st.cockpit)) { rig.panelT = st.cockpit ? 0.1 : 0.7; drawPanel(rig, st.panel || null); } }
    if (rig.detail && st.cam) { const p = rig.group.position, c = st.cam.position; rig.detail.visible = (p.x - c.x) * (p.x - c.x) + (p.y - c.y) * (p.y - c.y) + (p.z - c.z) * (p.z - c.z) < 90 * 90; }
    // damage: grey smoke from 0.35, black from 0.6, flames from 0.8; turbine haze while the engines run
    const fx = st.fx; if (fx && rig.exhaust) { rig.smokeT -= dt; if (rig.smokeT <= 0) { const d = rig.damage, V = scratch(), near = !st.cam || st.cam.position.distanceToSquared(rig.group.position) < 400 * 400; rig.smokeT = d > 0.35 ? 0.09 : 0.09;
      if (near) { const e = rig.exhaust[(rnd() * rig.exhaust.length) | 0]; e.getWorldPosition(V.a);
        if (d > 0.35) { fx.burst('smoke', V.a.x, V.a.y, V.a.z, { n: 1, size: 1.1 + d * 1.5, life: 1.2 + d * 1.2, speed: 1.5, color: d > 0.6 ? '#1c1c1c' : '#77787a', dir: [0, 1, 0], spread: 0.6 }); if (d > 0.8) fx.burst('fire', V.a.x, V.a.y - 0.2, V.a.z, { n: 2, size: 1.6, life: 0.4, speed: 2, dir: [0, 1, 0], spread: 0.7 }); }
        else if (k > 0.5 && st.haze !== false) fx.burst('smoke', V.a.x, V.a.y, V.a.z, { n: 1, size: 1.1, life: 0.42, speed: 5, color: '#26272a', dir: [e.position.x > 0 ? 0.5 : -0.5, 0.35, -1], spread: 0.25 }); } } }
  }
  // the instrument panel canvas: p = { pitch, roll, alt, agl, spd, vs, h, torque, rpm, hp, lock, heat, low, fire, rockets, flares }
  function drawPanel(rig, p) {
    const c = rig.pc.getContext('2d'), W = 512, Hh = 160; p = p || { pitch: 0, roll: 0, alt: 0, agl: 0, spd: 0, vs: 0, h: 0, torque: 0, rpm: rig.rpm, hp: 1, off: true };
    c.fillStyle = '#0b0c0d'; c.fillRect(0, 0, W, Hh); c.strokeStyle = '#26282b'; c.lineWidth = 2; c.strokeRect(3, 3, W - 6, Hh - 6);
    const on = !p.off && (p.rpm === undefined || p.rpm > 0.1), gl = on ? 1 : 0.18;
    const dial = (x, y, r, v, label, col, max) => { c.fillStyle = '#050606'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = '#3a3d41'; c.lineWidth = 2; c.stroke(); c.globalAlpha = gl; c.strokeStyle = '#8f969c'; c.lineWidth = 1.5;
      for (let i = 0; i <= 10; i++) { const a = PI * 0.75 + i / 10 * PI * 1.5; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82); c.lineTo(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95); c.stroke(); }
      const a = PI * 0.75 + sat(v / max) * PI * 1.5; c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); c.stroke(); c.fillStyle = '#aab1b7'; c.font = '700 9px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(label, x, y + r * 0.62); c.globalAlpha = 1; };
    // the pilot's side is the right half of the canvas (he sits on the right)
    { const x = 388, y = 78, r = 54; c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.globalAlpha = gl; c.translate(x, y); c.rotate(-(p.roll || 0)); const py = (p.pitch || 0) * 120;
      c.fillStyle = '#2f6fb3'; c.fillRect(-90, -180 - py, 180, 180); c.fillStyle = '#6b4a25'; c.fillRect(-90, -py, 180, 180); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(-90, -py); c.lineTo(90, -py); c.stroke();
      c.lineWidth = 1; for (const d of [-20, -10, 10, 20]) { const yy = -py - d * 2.1; c.beginPath(); c.moveTo(-14, yy); c.lineTo(14, yy); c.stroke(); } c.restore(); c.globalAlpha = gl; c.strokeStyle = '#ffd23a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x - 10, y); c.lineTo(x, y + 7); c.lineTo(x + 10, y); c.lineTo(x + 30, y); c.stroke(); c.globalAlpha = 1;
      c.strokeStyle = '#3a3d41'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
    dial(468, 44, 32, p.spd * 3.6, 'KM/H', '#fff', 260); dial(468, 116, 32, Math.abs(p.agl), 'RAD ALT', p.agl < 12 ? '#ff5a4a' : '#fff', 300); dial(302, 44, 30, p.torque * 100, 'TORQUE', p.torque > 0.92 ? '#ff5a4a' : '#39ff14', 110); dial(302, 116, 30, (p.rpm || 0) * 100, 'ROTOR', '#39ff14', 110);
    // the centre: heading, the tactical screen, the warning lights
    c.fillStyle = '#04100a'; c.fillRect(150, 14, 112, 96); c.strokeStyle = '#3a3d41'; c.lineWidth = 2; c.strokeRect(150, 14, 112, 96); c.globalAlpha = gl; c.strokeStyle = '#1f7a2c'; c.lineWidth = 1; for (let i = 1; i < 4; i++) { c.beginPath(); c.arc(206, 62, i * 15, 0, TAU); c.stroke(); } c.beginPath(); c.moveTo(206, 16); c.lineTo(206, 108); c.moveTo(152, 62); c.lineTo(260, 62); c.stroke();
    c.fillStyle = '#39ff14'; c.font = '700 11px system-ui, sans-serif'; c.textAlign = 'left'; c.fillText('COBRA TAC', 154, 26); c.textAlign = 'right'; c.fillText(String(Math.round((((-(p.h || 0) * 180 / PI) + 180) % 360 + 360) % 360)).padStart(3, '0') + '°', 258, 26); c.beginPath(); c.moveTo(206, 55); c.lineTo(201, 68); c.lineTo(211, 68); c.fill();
    if (p.blips) { c.fillStyle = '#ff5a4a'; for (const b of p.blips) c.fillRect(206 + b[0] * 44 - 2, 62 - b[1] * 44 - 2, 4, 4); } c.globalAlpha = 1;
    const warn = (x, y, txt, onW, col) => { c.fillStyle = onW && on ? col : '#1a1b1d'; c.fillRect(x, y, 50, 15); c.fillStyle = onW && on ? '#000' : '#3a3d41'; c.font = '700 9px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(txt, x + 25, y + 11); };
    warn(152, 118, 'LOCK', p.lock, '#ff5a4a'); warn(210, 118, 'FIRE', p.fire, '#ff5a4a'); warn(152, 137, 'LOW ALT', p.low, '#ffb020'); warn(210, 137, 'GUN HOT', p.heat > 0.8, '#ffb020');
    // the left: fuel, engine temperatures, the stores
    c.globalAlpha = gl; for (let i = 0; i < 4; i++) { const x = 22 + i * 30, v = [0.82, 0.78, 0.55 + (p.torque || 0) * 0.35, 0.5 + (p.torque || 0) * 0.3][i]; c.fillStyle = '#050606'; c.fillRect(x, 16, 16, 92); c.fillStyle = i < 2 ? '#39ff14' : (v > 0.86 ? '#ff5a4a' : '#ffb020'); c.fillRect(x + 3, 16 + 92 * (1 - v), 10, 92 * v); c.fillStyle = '#aab1b7'; c.font = '700 8px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(['F1', 'F2', 'T1', 'T2'][i], x + 8, 119); }
    c.fillStyle = '#39ff14'; c.font = '700 12px system-ui, sans-serif'; c.textAlign = 'left'; c.fillText('RKT ' + (p.rockets === undefined ? 14 : p.rockets), 20, 138); c.fillText('FLR ' + (p.flares === undefined ? 3 : p.flares), 80, 138); c.fillText('HULL ' + Math.round((p.hp === undefined ? 1 : p.hp) * 100), 20, 152); c.globalAlpha = 1;
    rig.ptex.needsUpdate = true;
  }

  /* ---- the others: Queen's light attack helicopter, the Gardeners' sleek black one (big: the Director's), the news bird */
  const LIGHT = {
    cobra2: { tab: [[5.0, 0.1, 1.2, 1.4, 1], [4.4, 0.36, 0.95, 1.6, 0.9], [3.5, 0.52, 0.8, 2.0, 0.7], [2.3, 0.55, 0.78, 2.45, 0.6], [1.0, 0.55, 0.8, 2.6, 0.6], [-0.6, 0.52, 0.85, 2.5, 0.65], [-1.8, 0.36, 1.2, 2.2, 0.8], [-5.2, 0.14, 1.75, 2.1, 1], [-5.6, 0.05, 1.85, 2.02, 1]],
      cls: (i, k, K) => (i >= 1 && i <= 3 && k >= 1 && k <= K / 2 - 2 ? 2 : i === 0 ? 3 : 1), cols: { 1: ['#2c8436', 0.42, 0.35], 3: ['#0c0d0e', 0.4, 0.4] }, trim: '#b6ff3a', hub: 3.1, R: 5.6, nb: 2, fin: [[-4.7, 2.0], [-5.5, 1.95], [-5.95, 3.35], [-5.55, 3.4], [-5.1, 2.6]], tr: [0.16, 2.95, -5.6, 0.95], skid: 0.95, wing: [0.5, 1.25, 0.2, 1.25], pod: [1.35, 1.0, 0.6], chin: [0, 0.78, 3.9], cowl: [0.42, 2.5, 3.0, 1.2, -1.6] },
    gardener: { tab: [[5.4, 0.08, 1.25, 1.4, 1], [4.8, 0.42, 0.95, 1.7, 0.95], [3.8, 0.74, 0.72, 2.15, 0.8], [2.4, 0.86, 0.66, 2.5, 0.7], [0.6, 0.86, 0.66, 2.55, 0.65], [-1.2, 0.8, 0.72, 2.5, 0.7], [-2.6, 0.5, 1.15, 2.3, 0.9], [-5.3, 0.2, 1.7, 2.15, 1], [-6.0, 0.16, 1.72, 2.12, 1]],
      cls: (i, k, K) => (i >= 1 && i <= 3 && k >= 1 && k <= K / 2 - 2 ? 2 : (i === 4 && (k === 0 || k === K / 2 - 1)) ? 2 : 1), cols: { 1: ['#08080a', 0.28, 0.6], 3: ['#08080a', 0.28, 0.6] }, trim: '#9a5cf0', hub: 3.2, R: 5.9, nb: 5, fin: [[-5.2, 2.1], [-6.0, 2.0], [-6.5, 3.3], [-6.0, 3.4], [-5.5, 2.7]], fen: [0, 2.35, -5.75, 0.55], gear: true, wing: [0.8, 1.0, -0.2, 1.1], pod: [1.6, 0.86, 0.2], chin: [0, 0.74, 4.2], cowl: [0.6, 2.45, 3.02, 1.0, -2.2] },
    news: { tab: [[4.3, 0.1, 1.2, 1.4, 1], [3.8, 0.5, 0.85, 1.8, 0.9], [2.9, 0.78, 0.7, 2.3, 0.75], [1.6, 0.82, 0.68, 2.5, 0.65], [0.0, 0.8, 0.7, 2.5, 0.65], [-1.2, 0.5, 1.2, 2.3, 0.9], [-4.6, 0.14, 1.75, 2.05, 1], [-5.0, 0.05, 1.82, 1.98, 1]],
      cls: (i, k, K) => (i >= 1 && i <= 2 && k >= 0 && k <= K / 2 - 1 ? 2 : (i === 3 && (k <= 1 || (k >= K / 2 - 2 && k <= K / 2 - 1))) ? 2 : 1), cols: { 1: ['#d9dde2', 0.4, 0.2], 3: ['#d9dde2', 0.4, 0.2] }, trim: '#2a6fd0', hub: 3.0, R: 5.0, nb: 3, fin: [[-4.2, 2.0], [-4.9, 1.95], [-5.3, 3.2], [-4.95, 3.25], [-4.55, 2.5]], tr: [0.14, 2.8, -5.0, 0.8], skid: 1.0, cam: [0, 0.6, 3.2], cowl: [0.5, 2.45, 2.92, 0.8, -1.4] },
  };
  function buildLight(kind, o) {
    const K_ = kit(), T = TH, L = LIGHT[kind], D = DIM[kind], K = 14, group = new T.Group(), g = K_.geo(), big = o.big ? 1.28 : 1; group.name = kind;
    const cols = { 1: L.cols[1].slice(), 3: L.cols[3].slice() }; if (o.color) cols[1][0] = o.color;
    hull(g, null, L.tab, K, (i, k) => L.cls(i, k, K), cols, { frameR: 0.02, sub: 2 });
    const C = L.cowl; hull(g, null, [[C[3] + 0.3, C[0] * 0.5, C[1], C[2] - 0.3, 0.9], [C[3], C[0], C[1], C[2], 0.7], [C[4], C[0] * 0.9, C[1], C[2] - 0.04, 0.7], [C[4] - 1.0, C[0] * 0.4, C[1] - 0.2, C[2] - 0.5, 1]], 10, (i, k) => (k <= 4 ? 1 : 0), { 1: [cols[1][0], cols[1][1], cols[1][2]] }, { frames: false });
    g.col(cols[1][0]).rm(cols[1][1], cols[1][2]); g.extrude(L.fin, -0.04, 0.04); g.col(MET).rm(0.4, 0.85); g.cyl(0, C[2] - 0.05, 0, 0.07, 0.07, L.hub - C[2] + 0.05, 8);
    g.col(L.trim).rm(0.5, 0, 0.6, 0); { const f = L.fin; g.box(0, f[3][1] - 0.02, (f[2][0] + f[3][0]) / 2, 0.09, 0.05, Math.abs(f[2][0] - f[3][0])); } for (const s of [1, -1]) patch(g, L.tab, L.tab[1][0], L.tab[L.tab.length - 2][0], (s > 0 ? 0 : PI) - 0.07, (s > 0 ? 0 : PI) + 0.07, 10, 1, 0.006);
    if (L.skid) { g.col('#1b1c1e').rm(0.45, 0.6); for (const s of [1, -1]) g.tube([[s * L.skid, 0.05, -1.5], [s * L.skid, 0.05, 1.9], [s * L.skid, 0.25, 2.4]], 0.05, 6, { cap0: true, cap1: true }); for (const z of [1.2, -0.9]) g.tube([[-L.skid, 0.07, z], [-L.skid * 0.6, 0.7, z], [L.skid * 0.6, 0.7, z], [L.skid, 0.07, z]], 0.04, 6); }
    if (L.gear) { g.col('#141517').rm(0.5, 0.5); for (const p of [[0.9, -0.6], [-0.9, -0.6], [0, 3.6]]) { g.tube([[p[0], 0.7, p[1]], [p[0], 0.3, p[1]]], 0.05, 6); g.push().tr(p[0], 0.24, p[1]).rz(PI / 2).cyl(0, -0.07, 0, 0.24, 0.24, 0.14, 10, { caps: 'bt' }).pop(); } }
    if (L.wing) { const w = L.wing; for (const s of [1, -1]) { g.col(cols[1][0]).rm(cols[1][1], cols[1][2]); g.push().tr(s * w[0], w[1], w[2]); g.loft([[[0, 0.06, 0.45], [0, 0.08, 0], [0, 0.03, -0.45], [0, -0.03, 0]], [[s * w[3], 0, 0.3], [s * w[3], 0.03, 0], [s * w[3], 0, -0.32], [s * w[3], -0.04, 0]]], { closed: true, flat: true, cap1: true }); g.pop(); rocketPod(g, s * L.pod[0], L.pod[1] - 0.24, L.pod[2], 1.3, 0.2, '#1a1b1d'); } }
    if (L.cam) { g.col('#141517').rm(0.3, 0.6); g.sph(L.cam[0], L.cam[1], L.cam[2], 0.24, 0.24, 0.24, 10, 6); g.col('#06090c').rm(0.05, 0.2); g.push().tr(L.cam[0], L.cam[1], L.cam[2] + 0.2).rx(PI / 2).cyl(0, 0, 0, 0.1, 0.1, 0.06, 8, { caps: 't' }).pop(); }
    if (L.fen) { const f = L.fen; g.col(cols[1][0]).rm(cols[1][1], cols[1][2]); g.push().tr(f[0], f[1], f[2]).rz(PI / 2).cyl(0, -0.09, 0, f[3] + 0.12, f[3] + 0.12, 0.18, 14, { caps: '' }).pop(); g.col('#020202').rm(0.9, 0); g.push().tr(f[0], f[1], f[2]).rz(PI / 2).cyl(0, -0.05, 0, f[3], f[3], 0.1, 14, { caps: 'bt' }).pop(); }
    if (kind === 'news' && K_.sign) { /* no brand: a blue cheat line is the whole livery */ }
    const body = K_.mesh(g, 'paint'); group.add(body);
    const rotor = new T.Group(); rotor.position.set(0, L.hub, 0); group.add(rotor); const spinG = new T.Group(); rotor.add(spinG); const rg = K_.geo(); rg.col(MET).rm(0.35, 0.9); rg.cyl(0, -0.08, 0, 0.14, 0.12, 0.16, 8, { caps: 'bt' });
    for (let i = 0; i < L.nb; i++) { rg.push().ry(i / L.nb * TAU); blade(rg, 0.3, L.R, 0.34, 0.045, 0.2, '#0c0d0e', L.trim); rg.pop(); }
    const blades = K_.mesh(rg, 'paint'); spinG.add(blades); const disc = discMesh(L.R, L.nb); rotor.add(disc);
    let tail = null, tspin = null, tblades = null, tdisc = null;
    if (L.tr) { tail = new T.Group(); tail.position.set(L.tr[0], L.tr[1], L.tr[2]); group.add(tail); tspin = new T.Group(); tail.add(tspin); const tg = K_.geo(); for (let i = 0; i < 2; i++) { tg.push().rx(i * PI).rz(PI / 2); blade(tg, 0.06, L.tr[3], 0.15, 0.025, 0, '#0c0d0e', '#b3261e'); tg.pop(); } tblades = K_.mesh(tg, 'paint'); tspin.add(tblades); tdisc = discMesh(L.tr[3], 2); tdisc.rotation.z = PI / 2; tail.add(tdisc); }
    const chin = L.chin ? gunRig(K_, group, L.chin, 0, true) : null;
    const lamps = lampMesh([[D.width / 2 + 0.4, 1.3, 0, 1, 0.08, 0.05, 0.1, 0, 0, 0], [-D.width / 2 - 0.4, 1.3, 0, 0.1, 1, 0.25, 0.1, 0, 0, 0], [0, L.fin[3][1] + 0.05, L.fin[3][0], 1, 0.1, 0.06, 0.3, 1.0, 0.09, kind === 'news' ? 0.3 : 0.7], [0, 0.6, 0, 1, 1, 1, 0.3, 1.7, 0.04, 0.4]]); group.add(lamps);
    const podM = L.pod ? { L: anchor(group, [L.pod[0], L.pod[1] - 0.24, L.pod[2] + 0.7]), R: anchor(group, [-L.pod[0], L.pod[1] - 0.24, L.pod[2] + 0.7]) } : null;
    const exh = [anchor(group, [0, C[2] - 0.1, C[4] - 0.6])], nose = anchor(group, [0, 1.3, L.tab[0][0]]);
    K_.casters(group); disc.castShadow = false; if (tdisc) tdisc.castShadow = false; lamps.castShadow = false;
    if (big !== 1) group.scale.setScalar(big);
    const rig = { kind, group, body, rotor, rotorSpin: spinG, blades, disc, tail, tailSpin: tspin, tailBlades: tblades, tailDisc: tdisc, chin, guns: null, pods: podM, anchors: { nose }, exhaust: exh, lamps, dim: D, rpm: 1, ang: rnd() * 6, ph: rnd() * 6, damage: 0, smokeT: 0, r: D.r * big, rotorR: L.R, hubY: L.hub * big, tris: (g.tris + rg.tris) | 0 };
    rig.setDamage = k => { rig.damage = sat(k); }; rig.setRotor = rpm => { rig.rpm = sat(rpm); rotorVis(rig); }; rig.update = (dt, st) => heliTick(rig, dt, st || EMPTY); rig.setDoor = rig.setTag = rig.setTied = () => {};
    rig.dispose = () => { if (group.parent) group.parent.remove(group); for (const m of [disc, tdisc]) if (m) { try { m.material.dispose(); } catch (e) {} } };
    group.userData.rig = rig; rotorVis(rig); return rig;
  }
  // without the kit: a black box of the right size with a rotor disc and the same anchors / seats / gun pivots
  function buildStandIn(kind, o) {
    const T = TH, D = DIM[kind] || DIM.nesher, nes = kind === 'nesher', group = new T.Group(), L = D.length, W = D.width, Hh = D.height - 1.2;
    const mat = own(new T.MeshStandardMaterial({ color: kind === 'cobra2' ? 0x1c4a1a : kind === 'news' ? 0xd9dde2 : 0x0d0e10, roughness: 0.5, metalness: 0.3 })), mk = (w, h, d, x, y, z) => { const m = new T.Mesh(own(new T.BoxGeometry(w, h, d)), mat); m.position.set(x, y, z); m.castShadow = true; group.add(m); return m; };
    const body = mk(W, Hh * 0.62, L * 0.55, 0, 0.65 + Hh * 0.31, L * 0.08); mk(W * 0.3, 0.6, L * 0.45, 0, 0.65 + Hh * 0.55, -L * 0.4); mk(0.1, 1.6, 0.9, 0, D.hubY - 0.5, -L * 0.6);
    const rotor = new T.Group(); rotor.position.y = D.hubY; group.add(rotor); const spinG = new T.Group(); rotor.add(spinG);
    const dm = own(new T.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false })), disc = new T.Mesh(own(new T.CircleGeometry(D.rotorR, 24)), dm); disc.rotation.x = -PI / 2; rotor.add(disc);
    const blades = new T.Mesh(own(new T.BoxGeometry(D.rotorR * 2, 0.05, 0.4)), mat); spinG.add(blades);
    const mkGun = (at, h) => { const mount = new T.Group(), yaw = new T.Group(), pitch = new T.Group(), spin = new T.Group(), muzzle = new T.Object3D(); mount.position.set(at[0], at[1], at[2]); mount.rotation.y = h; group.add(mount); mount.add(yaw); yaw.add(pitch); pitch.add(spin); muzzle.position.z = 0.9; pitch.add(muzzle); const b = new T.Mesh(own(new T.BoxGeometry(0.1, 0.1, 0.9)), mat); b.position.z = 0.4; pitch.add(b); return { mount, yaw, pitch, barrels: spin, muzzle, spin: 0 }; };
    const gp = nes ? D.gunPivot : [W / 2, 1.5, 0], guns = nes ? { L: mkGun(gp, PI / 2), R: mkGun([-gp[0], gp[1], gp[2]], -PI / 2) } : null, chin = mkGun(nes ? D.chin : [0, 0.7, L * 0.35], 0);
    const A = nes ? D.anchors : { nose: [0, 1.3, L * 0.4] }, anchors = {}; for (const k in A) anchors[k] = anchor(group, A[k]); const seats = {}; if (nes) { for (const k in D.seats) seats[k] = anchor(group, D.seats[k], D.seats[k][3]); seats.list = [seats.pilot, seats.copilot, seats.pax0, seats.pax1, seats.pax2, seats.pax3]; }
    const pd = nes ? D.pods : [W / 2 + 0.6, 1, 0.5], pods = { L: anchor(group, [pd[0], pd[1], pd[2]]), R: anchor(group, [-pd[0], pd[1], pd[2]]) };
    const rig = { kind, group, body, rotor, rotorSpin: spinG, blades, disc: null, guns, chin, pods, anchors, seats, exhaust: [anchor(group, [0, D.hubY - 0.6, -2])], eye: anchor(group, nes ? D.eye : [0, 2, 1]), dim: D, rpm: 0, ang: 0, damage: 0, smokeT: 0, r: nes ? 4.2 : D.r, rotorR: D.rotorR, hubY: D.hubY, standIn: true, door: { L: 1, R: 1 }, tris: 60 };
    rig.setDoor = rig.setTag = rig.setTied = () => {}; rig.setDamage = k => { rig.damage = sat(k); }; rig.setRotor = r => { rig.rpm = sat(r); disc.visible = r > 0.2; blades.visible = r < 0.6; };
    rig.update = (dt, st) => { st = st || EMPTY; if (st.rpm !== undefined) rig.rpm = st.rpm; rig.ang += rig.rpm * 34 * dt; spinG.rotation.y = rig.ang; disc.visible = rig.rpm > 0.2; blades.visible = rig.rpm < 0.6; if (st.fx && rig.damage > 0.35) { rig.smokeT -= dt; if (rig.smokeT <= 0) { rig.smokeT = 0.08; const V = scratch(); rig.exhaust[0].getWorldPosition(V.a); st.fx.burst('smoke', V.a.x, V.a.y, V.a.z, { n: 1, size: 3, life: 2 }); } } };
    rig.dispose = () => { if (group.parent) group.parent.remove(group); };
    group.userData.rig = rig; rig.setRotor(o.rpm || 0); return rig;
  }
  F.heli = function (kind, opts) {
    const o = opts || {}; if (!setTH(o.H)) return null; scratch(); kind = DIM[kind] ? kind : (kind === 'director' ? 'gardener' : 'nesher'); if (opts && opts.kind === 'director') o.big = true;
    let rig = null; if (kit() && !o.standIn) { try { rig = kind === 'nesher' ? buildNesher(o) : buildLight(kind, o); } catch (e) { console.error('HFly.heli', kind, e); rig = null; } }
    if (!rig) rig = buildStandIn(kind, o);
    if (o.rpm !== undefined) rig.setRotor(o.rpm); if (o.damage) rig.setDamage(o.damage);
    return rig;
  };

  /* ======================================================================= the flat test world
     HFly.testWorld(H, { preset = 'dusk', backdrop = true, seed }) -> world: exactly the adapter of B4 (what HLA provides), on a flat
     basin with one hill, a downtown block of towers, a sky-bridge to fly under, roof pads, a ship deck and a road loop.
     world.dispose() frees it. Test hook only: the game flies on HLA. */
  F.testWorld = function (H, o) {
    o = o || {}; if (!setTH(H)) return null; scratch(); const T = TH, K_ = kit(), scene = new T.Scene(); scene.name = 'fly-test';
    const B = { minX: -2200, minZ: -2200, maxX: 2200, maxZ: 2200, ceil: 800 }, cols = [];
    const hill = (x, z) => { const dx = x + 900, dz = z + 1100; return 90 * Math.exp(-(dx * dx + dz * dz) / (300 * 300)) + 30 * Math.exp(-((x + 1300) * (x + 1300) + (z + 700) * (z + 700)) / (200 * 200)); };
    const ground = (x, z) => hill(x, z);
    const add = (x, z, w, d, y0, y1, flat, kind) => { const c = { minX: x - w / 2, minZ: z - d / 2, maxX: x + w / 2, maxZ: z + d / 2, y0, y1, flat: flat !== false, kind: kind || 'building' }; cols.push(c); return c; };
    let sd = o.seed || 7; const rr = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const LM = { tower: { x: 140, z: -120, padY: 244 }, overwatch: { x: 215, z: -95, y: 212 }, garage: { x: 1650, z: 700 }, ship: { x: 420, z: 1900, deckY: 14 }, airport: { x: 1500, z: 1250 }, canyon: { x: -640, z: -1500, y: 0 }, orchid: { x: -900, z: -1100, y: 0 }, yard: { x: 790, z: 420 } };
    LM.canyon.y = ground(LM.canyon.x, LM.canyon.z); LM.orchid.y = ground(LM.orchid.x, LM.orchid.z);
    // downtown: a 7 x 7 grid of blocks, 110 m apart, some left empty; the two landmark roofs are fixed
    const towers = [];
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const x = i * 110 + 30, z = j * 110 - 10; if ((i === 1 && j === -1) || (i === 2 && j === -1)) continue; if (rr() < 0.22) continue;
      const w = 34 + rr() * 30, d = 34 + rr() * 30, h = 36 + rr() * rr() * 190 * (1 - Math.min(1, hyp(i, j) / 5) * 0.6); towers.push([x, z, w, d, h, (rr() * 4) | 0]); }
    towers.push([LM.tower.x, LM.tower.z, 46, 46, LM.tower.padY, 4], [LM.overwatch.x, LM.overwatch.z, 30, 34, LM.overwatch.y, 5], [-600, 500, 60, 60, 120, 1], [-700, 560, 50, 40, 80, 2], [900, -700, 70, 50, 150, 0], [1000, -640, 40, 40, 60, 3]);
    for (const t of towers) add(t[0], t[1], t[2], t[3], 0, t[4], true, 'building');
    const bridge = add(-545, 530, 50, 10, 58, 64, true, 'bridge');                                             // the sky-bridge between the two western towers: fly under it
    add(LM.ship.x, LM.ship.z, 44, 190, 0, LM.ship.deckY, true, 'ship'); add(LM.garage.x + 30, LM.garage.z, 26, 18, 0, 7, true, 'building');
    const pads = [{ id: 'tower', x: LM.tower.x, y: LM.tower.padY, z: LM.tower.z, r: 13, h: 0 }, { id: 'overwatch', x: LM.overwatch.x, y: LM.overwatch.y, z: LM.overwatch.z, r: 11, h: 0 }, { id: 'garage', x: LM.garage.x, y: 0, z: LM.garage.z, r: 14, h: 0 },
      { id: 'canyon', x: LM.canyon.x, y: LM.canyon.y, z: LM.canyon.z, r: 14, h: 0 }, { id: 'orchid', x: LM.orchid.x, y: LM.orchid.y + 40, z: LM.orchid.z, r: 12, h: 0 }, { id: 'ship', x: LM.ship.x, y: LM.ship.deckY, z: LM.ship.z + 40, r: 14, h: 0 }, { id: 'airport', x: LM.airport.x, y: 0, z: LM.airport.z, r: 16, h: 0 }];
    // roads: a loop round downtown and a boulevard to the garage and the airport
    const nodes = [[-420, -430], [0, -430], [420, -430], [420, 0], [420, 430], [0, 430], [-420, 430], [-420, 0], [900, 500], [1400, 640], [1650, 730], [1560, 1150]].map(p => ({ x: p[0], y: ground(p[0], p[1]), z: p[1] }));
    const edges = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [4, 8], [8, 9], [9, 10], [10, 11]].map(e => ({ a: e[0], b: e[1], w: e[0] >= 4 && e[1] >= 8 ? 22 : 16, kind: e[1] >= 8 ? 'boulevard' : 'street' }));
    const nearNode = (x, z) => { let b = 0, bd = 1e18; nodes.forEach((n, i) => { const d = (n.x - x) * (n.x - x) + (n.z - z) * (n.z - z); if (d < bd) { bd = d; b = i; } }); return b; };
    const route = (ax, az, bx, bz) => { const s = nearNode(ax, az), e = nearNode(bx, bz), prev = new Array(nodes.length).fill(-1), seen = new Array(nodes.length).fill(false), qu = [s]; seen[s] = true;
      while (qu.length) { const n = qu.shift(); if (n === e) break; for (const ed of edges) { const m = ed.a === n ? ed.b : ed.b === n ? ed.a : -1; if (m >= 0 && !seen[m]) { seen[m] = true; prev[m] = n; qu.push(m); } } }
      const out = []; for (let n = e; n >= 0; n = prev[n]) out.unshift([nodes[n].x, nodes[n].y, nodes[n].z]); return out; };
    // ---- geometry
    const own_ = [];
    if (K_) {
      const g = K_.geo(), PAL = ['#8a8f96', '#6f7a86', '#9a948a', '#5d6670', '#3b4046', '#7b8087'];
      for (const t of towers) { const [x, z, w, d, h, ci] = t; g.col(PAL[ci % PAL.length]).rm(0.55, 0.15); g.box(x, 0, z, w, h, d, { skip: 'b' }); g.col('#2b2e33').rm(0.8, 0.1); g.box(x, h, z, w - 3, 0.5, d - 3, { skip: 'b' });
        const nf = Math.floor(h / 4); g.col('#1a2330').rm(0.12, 0.5, 0.0, 1); for (let f = 1; f < nf; f++) { const y = f * 4; g.quad([x - w / 2 + 1, y, z + d / 2 + 0.05], [x + w / 2 - 1, y, z + d / 2 + 0.05], [x + w / 2 - 1, y + 2.4, z + d / 2 + 0.05], [x - w / 2 + 1, y + 2.4, z + d / 2 + 0.05]); g.quad([x + w / 2 - 1, y, z - d / 2 - 0.05], [x - w / 2 + 1, y, z - d / 2 - 0.05], [x - w / 2 + 1, y + 2.4, z - d / 2 - 0.05], [x + w / 2 - 1, y + 2.4, z - d / 2 - 0.05]);
          g.quad([x + w / 2 + 0.05, y, z + d / 2 - 1], [x + w / 2 + 0.05, y, z - d / 2 + 1], [x + w / 2 + 0.05, y + 2.4, z - d / 2 + 1], [x + w / 2 + 0.05, y + 2.4, z + d / 2 - 1]); g.quad([x - w / 2 - 0.05, y, z - d / 2 + 1], [x - w / 2 - 0.05, y, z + d / 2 - 1], [x - w / 2 - 0.05, y + 2.4, z + d / 2 - 1], [x - w / 2 - 0.05, y + 2.4, z - d / 2 + 1]); }
        g.col('#ffd9a0').rm(0.5, 0, 2.2, 1); for (let f = 1; f < nf; f++) if (rr() < 0.5) { const y = f * 4 + 0.3, u = (rr() - 0.5) * (w - 8), l = 3 + rr() * 8; g.quad([x + u, y, z + d / 2 + 0.08], [x + u + l, y, z + d / 2 + 0.08], [x + u + l, y + 1.8, z + d / 2 + 0.08], [x + u, y + 1.8, z + d / 2 + 0.08]); g.quad([x + w / 2 + 0.08, y, z + u * d / w + l], [x + w / 2 + 0.08, y, z + u * d / w], [x + w / 2 + 0.08, y + 1.8, z + u * d / w], [x + w / 2 + 0.08, y + 1.8, z + u * d / w + l]); }
        if (ci < 4 && w > 40) { g.col('#55585c').rm(0.6, 0.5); g.box(x + w * 0.2, h + 0.5, z - d * 0.2, 6, 2.5, 5); g.box(x - w * 0.25, h + 0.5, z + d * 0.2, 3, 1.6, 3); } }
      g.col('#3c4148').rm(0.6, 0.3); g.box(-545, 58, 530, 50, 6, 10); g.col('#1a2330').rm(0.12, 0.5, 0, 1); g.quad([-568, 59.5, 535.06], [-522, 59.5, 535.06], [-522, 63, 535.06], [-568, 63, 535.06]); g.quad([-522, 59.5, 524.94], [-568, 59.5, 524.94], [-568, 63, 524.94], [-522, 63, 524.94]);
      g.col('#3a4a58').rm(0.6, 0.4); g.box(LM.ship.x, 0, LM.ship.z, 44, 13.6, 190, { t: [1, 1] }); g.col('#6a7076').rm(0.8, 0.1); g.box(LM.ship.x, 13.6, LM.ship.z, 44, 0.4, 190); g.col('#d8dccf').rm(0.6, 0.1); g.box(LM.ship.x, 14, LM.ship.z - 70, 30, 16, 22); g.col('#8a5a3a').rm(0.7, 0.2); g.box(LM.garage.x + 30, 0, LM.garage.z, 26, 7, 18);
      // pad markings: a ring and an H
      for (const p of pads) { if (p.id === 'orchid') continue; const y = p.y + 0.06; g.col('#e8e2c8').rm(0.7, 0, 0.25, 1); const n = 28; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 0.7) / n * TAU, r0 = p.r - 1.2, r1 = p.r - 0.5; g.quad([p.x + Math.cos(a0) * r0, y, p.z + Math.sin(a0) * r0], [p.x + Math.cos(a0) * r1, y, p.z + Math.sin(a0) * r1], [p.x + Math.cos(a1) * r1, y, p.z + Math.sin(a1) * r1], [p.x + Math.cos(a1) * r0, y, p.z + Math.sin(a1) * r0]); }
        for (const b of [[-2.2, 0, 0.9, 6], [2.2, 0, 0.9, 6], [0, 0, 4.4, 0.9]]) g.quad([p.x + b[0] - b[2] / 2, y, p.z + b[1] + b[3] / 2], [p.x + b[0] + b[2] / 2, y, p.z + b[1] + b[3] / 2], [p.x + b[0] + b[2] / 2, y, p.z + b[1] - b[3] / 2], [p.x + b[0] - b[2] / 2, y, p.z + b[1] - b[3] / 2]); }
      // roads
      g.col('#2a2c30').rm(0.9, 0); for (const e of edges) { const a = nodes[e.a], b = nodes[e.b], dx = b.x - a.x, dz = b.z - a.z, l = hyp(dx, dz), nx = -dz / l * e.w / 2, nz = dx / l * e.w / 2, n = Math.max(1, Math.round(l / 40));
        for (let i = 0; i < n; i++) { const x0 = a.x + dx * i / n, z0 = a.z + dz * i / n, x1 = a.x + dx * (i + 1) / n, z1 = a.z + dz * (i + 1) / n; g.quad([x0 - nx, ground(x0 - nx, z0 - nz) + 0.08, z0 - nz], [x0 + nx, ground(x0 + nx, z0 + nz) + 0.08, z0 + nz], [x1 + nx, ground(x1 + nx, z1 + nz) + 0.08, z1 + nz], [x1 - nx, ground(x1 - nx, z1 - nz) + 0.08, z1 - nz]); } }
      const city = K_.mesh(g, 'paint'); city.userData.rlSkip = true; city.castShadow = true; scene.add(city);
      // the ground: a displaced plane (fine near the hill is not needed: 44 m cells)
      const pg = new T.PlaneGeometry(B.maxX - B.minX + 1600, B.maxZ - B.minZ + 1600, 120, 120); pg.rotateX(-PI / 2); const pp = pg.attributes.position, uv = pg.attributes.uv; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i); pp.setY(i, ground(x, z)); uv.setXY(i, x, z); } pg.computeVertexNormals(); own_.push(pg);
      const gm = new T.Mesh(pg, K_.material ? K_.material('concrete', { color: '#8d8a80', tile: 18 }) : K_.mat.concrete); gm.receiveShadow = true; gm.userData.rlSkip = true; scene.add(gm);
    } else {
      const gm = new T.Mesh(new T.PlaneGeometry(6000, 6000), new T.MeshStandardMaterial({ color: 0x6a6860, roughness: 1 })); gm.rotation.x = -PI / 2; scene.add(gm); own_.push(gm.geometry, gm.material);
      const bm = new T.MeshStandardMaterial({ color: 0x7d838a, roughness: 0.6 }), bg = new T.BoxGeometry(1, 1, 1); own_.push(bm, bg); for (const c of cols) { const m = new T.Mesh(bg, bm); m.scale.set(c.maxX - c.minX, c.y1 - c.y0, c.maxZ - c.minZ); m.position.set((c.minX + c.maxX) / 2, (c.y0 + c.y1) / 2, (c.minZ + c.maxZ) / 2); scene.add(m); }
      scene.add(new T.HemisphereLight(0xbfd4ff, 0x60584c, 0.9)); const dl = new T.DirectionalLight(0xffe2b8, 1.4); dl.position.set(-300, 400, 200); scene.add(dl); scene.background = new T.Color(0x7f9bc0);
    }
    let look = null, bd = null;
    if (K_ && K_.look) { look = K_.look(scene, o.preset || 'dusk', { shadow: { size: 110, depth: 900, height: 160 }, cityDir: 200 }); if (o.backdrop !== false && K_.backdrop) { try { bd = K_.backdrop(scene, { from: [0, 0], height: 0, radius: 7600, inner: 3100, palms: false }); } catch (e) { console.error(e); bd = null; } } }
    // the pre-rendered map
    const MS = 512, mc = document.createElement('canvas'); mc.width = mc.height = MS; { const c = mc.getContext('2d'), k = MS / (B.maxX - B.minX), X = x => (x - B.minX) * k, Z = z => (z - B.minZ) * k;
      c.fillStyle = '#1d2226'; c.fillRect(0, 0, MS, MS); for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(90,110,70,' + (0.1 + i * 0.05) + ')'; c.beginPath(); c.arc(X(-900), Z(-1100), (330 - i * 50) * k, 0, TAU); c.fill(); }
      c.strokeStyle = '#4a5058'; c.lineCap = 'round'; for (const e of edges) { c.lineWidth = Math.max(1.5, e.w * k * 1.6); c.beginPath(); c.moveTo(X(nodes[e.a].x), Z(nodes[e.a].z)); c.lineTo(X(nodes[e.b].x), Z(nodes[e.b].z)); c.stroke(); }
      for (const cl of cols) { c.fillStyle = cl.kind === 'ship' ? '#5d7386' : cl.kind === 'bridge' ? '#6a6f76' : '#7f858c'; c.fillRect(X(cl.minX), Z(cl.minZ), Math.max(2, (cl.maxX - cl.minX) * k), Math.max(2, (cl.maxZ - cl.minZ) * k)); }
      c.strokeStyle = '#e8e2c8'; c.lineWidth = 1.5; for (const p of pads) { c.beginPath(); c.arc(X(p.x), Z(p.z), 4, 0, TAU); c.stroke(); } }
    const hitO = { t: 0, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, mat: 'concrete' };
    const world = {
      scene, view: { near: 0.5, far: 9000 }, ground, bounds: B, pads, lm: LM, look, test: true, cols,
      solids(x, z, r, out) { out.length = 0; for (let i = 0; i < cols.length; i++) { const c = cols[i]; if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) out.push(c); } return out.length; },
      // terrain + colliders; the returned object is reused: copy what you keep
      ray(o_, d, max) {
        let best = max === undefined ? 1e9 : max, nx = 0, ny = 1, nz = 0, mat = 'concrete', hit = false; const ox = o_.x, oy = o_.y, oz = o_.z, dx = d.x, dy = d.y, dz = d.z;
        for (let i = 0; i < cols.length; i++) { const c = cols[i]; let t0 = 0, t1 = best, ax = -1, sg = 0;
          for (let a = 0; a < 3; a++) { const o1 = a === 0 ? ox : a === 1 ? oy : oz, d1 = a === 0 ? dx : a === 1 ? dy : dz, mn = a === 0 ? c.minX : a === 1 ? c.y0 : c.minZ, mx = a === 0 ? c.maxX : a === 1 ? c.y1 : c.maxZ;
            if (Math.abs(d1) < 1e-9) { if (o1 < mn || o1 > mx) { t0 = 1; t1 = 0; break; } continue; }
            let ta = (mn - o1) / d1, tb = (mx - o1) / d1, s = -1; if (ta > tb) { const q = ta; ta = tb; tb = q; s = 1; } if (ta > t0) { t0 = ta; ax = a; sg = s; } if (tb < t1) t1 = tb; if (t0 > t1) break; }
          if (t0 <= t1 && t0 > 0 && t0 < best && ax >= 0) { best = t0; hit = true; nx = ax === 0 ? sg : 0; ny = ax === 1 ? sg : 0; nz = ax === 2 ? sg : 0; mat = c.kind === 'ship' ? 'metal' : 'concrete'; } }
        // the terrain: sphere-trace the height field
        let t = 0; for (let k = 0; k < 48 && t < best; k++) { const px = ox + dx * t, py = oy + dy * t, pz = oz + dz * t, gh = ground(px, pz), dh = py - gh; if (dh < 0.05) { best = t; hit = true; nx = 0; ny = 1; nz = 0; mat = 'dirt'; break; } if (dy >= 0 && dh > 130) break; t += Math.max(0.6, dh * (dy < -0.05 ? Math.min(1, 0.5 / -dy + 0.3) : 0.8)); }
        if (!hit) return null; hitO.t = best; hitO.x = ox + dx * best; hitO.y = oy + dy * best; hitO.z = oz + dz * best; hitO.nx = nx; hitO.ny = ny; hitO.nz = nz; hitO.mat = mat; return hitO;
      },
      roads: { nodes, edges, route },
      minimap(ctx, m) { const k = m.size / (2 * m.r), mk = (B.maxX - B.minX) / MS; ctx.save(); ctx.translate(m.size / 2, m.size / 2); if (m.heading !== null && m.heading !== undefined) ctx.rotate(m.heading + PI); ctx.scale(k * mk, k * mk); ctx.drawImage(mc, -(m.x - B.minX) / mk, -(m.z - B.minZ) / mk); ctx.restore(); },
      update(dt, focus, camera) {},
      dispose() { try { if (bd && bd.userData.dispose) bd.userData.dispose(); } catch (e) {} try { const fx = scene.userData.lkFx; if (fx && fx.dispose) fx.dispose(); } catch (e) {} try { if (look) look.dispose(); } catch (e) {} for (const x of own_) { try { x.dispose(); } catch (e) {} } const i = H.extraScenes ? H.extraScenes.indexOf(scene) : -1; if (i >= 0) H.extraScenes.splice(i, 1); },
    };
    if (H.extraScenes && H.extraScenes.indexOf(scene) < 0) H.extraScenes.push(scene);
    return world;
  };
  window.HFly = F;
})();
