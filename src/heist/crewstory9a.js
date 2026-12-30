/* HCrewStory9, part A (src/heist/crewstory9a.js) - chapter 9, missions 1 and 2.

   1  THINGS WE SHOULDN'T HAVE SEEN  n_drive  (cp m1)     14:30, Nehorai's room. The drive: six folders of photos, documents, recordings and
                                                           security clips that the player browses; Gefen asks for the last one, PROJECT 40M
                                     n_window (cp win)    TARGETS - ISRAEL: surveillance pictures of the seven; the curtain; the black jeep
   2  WELCOME TO OUR NEIGHBORHOOD    n_tail   (cp m2)     Gefen in the Corolla, Yoav and Erez in the Niro: tail the jeep through Katzir
                                     n_chase  (cp chase)  it bolts: the streets, the gate, the access road down, the forest tracks; two of the
                                                           Scorpion's cars join; Erez shoots from the Niro
                                     n_forest (cp forest) on foot between the trees, two fist fights, the envelope with the red scorpion
                                     n_shlomi (cp scorp)  16:45, the estate on the Carmel: Shlomi, backgammon, Victor on the phone

   THE PICTURES in TARGETS - ISRAEL are stills of this game's own models: Gefen at his parents' door is taken on the map, Erez at a fuel
   station and Ido in the pickup in a small scene built for the picture (no station is added to the map), and the one at the Couch Spot is
   the picture the opening (crewstory9.js, n_open) took that very morning and kept in kotc_c9_spot.
   THE COURSE of mission 2 is real: Sderot HaAmirim, HaShdema, HaMagal, HaMagov, HaAsif, Katzir's gate, the access road, then the dirt
   tracks north-west of it (map data), all through HIL.route. The run and the fights are on the real slope at the track's end.
   ONE DRIVE, TWO CARS: [Tab] swaps the body under the player (HRide.swapBody); the other car follows as a racer of the kit.
   Lines marked "bridge" are small ones of mine between the script's own; everything else is the script, word for word. */
(function () {
  'use strict';
  const S = window.HCrewStory9; if (!S || !S.def9 || !window.C7_TEXT || !window.HIL) return;
  const PI = Math.PI, hyp = Math.hypot, clamp = S.clamp, lerp = S.lerp, def9 = S.def9, NEHO = S.NEHO9, CARS = S.CARS8, SEVEN = S.SEVEN8, ang = (x, z) => Math.atan2(x, z);
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } } };
  const L2 = p => (LANG === 'he' ? p[0] : p[1]), HE = () => LANG === 'he';

  C7_TEXT({
    c9_o1: ['הכונן של ויקטור', "Victor's drive"], c9_o1a: ['לדפדף בתיקיות שבכונן', 'Browse the folders on the drive'], c9_o1b: ['לפתוח את PROJECT 40M ולקרוא את המסמכים', 'Open PROJECT 40M and read the documents'],
    c9_o1c: ['לעבור על התמונות ב־TARGETS — ISRAEL', 'Go through the pictures in TARGETS — ISRAEL'], c9_o1d: ['ארז: להזיז את הווילון', 'Erez: move the curtain'],
    c9_b_curt: ['הזז את הווילון', 'Move the curtain'], c9_h_dsk: ['חצים או W A S D: קבצים ותיקיות', 'Arrows or W A S D: files and folders'], c9_h_dskT: ['הקש על תיקייה ועל קובץ', 'Tap a folder, then a file'],
    c9_k_photo: ['תמונה', 'PHOTO'], c9_k_doc: ['מסמך', 'DOCUMENT'], c9_k_rec: ['הקלטה', 'RECORDING'], c9_k_clip: ['סרטון אבטחה', 'SECURITY CLIP'], c9_k_lock: ['נעול', 'LOCKED'],
    // mission 1. n1 and g0 are bridge lines; the rest is the script
    c9_1_n1: ['מחובר. אף אחד לא נוגע במקלדת חוץ ממני.', "It's in. Nobody touches the keyboard but me."], c9_1_g0: ['נהוראי, תפתח את האחרונה. PROJECT 40M.', 'Nehorai, open the last one. PROJECT 40M.'],
    c9_1_y1: ['אז כל החרא הזה התחיל בגלל המזוודה ההיא?', 'So all this shit started because of that suitcase?'], c9_1_g1: ['הפוד, אחי. הלוואי שזאת הייתה מזוודה.', 'The pod, bro. I wish it had been a suitcase.'],
    c9_1_i1: ['התמונה הזאת מלפני שמונה שעות.', 'This picture is from eight hours ago.'], c9_1_e1: ['גפן… בוא רגע לחלון.', 'Gefen… come to the window for a second.'], c9_1_g2: ['יואב, תביא את המפתחות.', 'Yoav, get the keys.'],
    // the drive: captions and what the files say (invented papers of an invented organisation)
    c9_d_tg: ['TARGETS — ISRAEL · נפתח עכשיו', 'TARGETS — ISRAEL · opened just now']
  });

  /* ============================================================================================ pictures of our own models */
  // a small scene of its own (nothing of the map): build(sc, T, lend, B) places things and returns { p, l, fov }. lend(group): a rig of the story is lent
  // to the picture and goes back where it was. B(w, h, d, colour, x, y, z): a box that is thrown away with the scene
  // a still is made inside one frame, and the detailed bodies (Gefen, Erez) blend their standing / walking poses over real time: at that moment they are
  // not settled. So a still poses them with a pose that is set at once.
  const pz = S.pz9 = (r, pose, t, k) => { if (!r) return r; const loco = pose === 'idle' || pose === 'walk' || pose === 'run'; try { if (r.hd && loco) r.setPose('talk', t || 0.4, 0.15); else r.setPose(pose, t || 0.4, k === undefined ? 1 : k); } catch (e) {} return r; };
  // a picture of the scene that is on (the map), from a point of its own: a far plane that keeps the sky in
  S.snap9 = function (w, h, p, l, fov, sky) {
    const H = this.H, T = H.T, R = H.renderer, cv = document.createElement('canvas'); cv.width = w; cv.height = h; if (!R || !this.scene) return cv;
    const cam = new T.PerspectiveCamera(fov || 30, w / h, 0.2, 9000); cam.position.set(p[0], p[1], p[2]); cam.lookAt(l[0], l[1], l[2]);
    const rt = new T.WebGLRenderTarget(w, h, { depthBuffer: true }); rt.texture.encoding = T.sRGBEncoding; const prev = R.getRenderTarget(), buf = new Uint8Array(w * h * 4);
    // the country's sky is not part of the scene (the game paints it by itself), so the picture is taken on a clear ground and laid over a sky of its own
    const cc = new T.Color(), ca = R.getClearAlpha(); R.getClearColor(cc);
    try { R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(this.scene, cam); R.readRenderTargetPixels(rt, 0, 0, w, h, buf); } catch (e) { console.error(e); } R.setClearColor(cc, ca); R.setRenderTarget(prev);
    try { const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, h), sk = sky || ['#6f9fd0', '#d5e2ea']; g.addColorStop(0, sk[0]); g.addColorStop(1, sk[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
      const t2 = document.createElement('canvas'); t2.width = w; t2.height = h; const c2 = t2.getContext('2d'), img = c2.createImageData(w, h); for (let y = 0; y < h; y++) img.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
      for (let i = 3; i < img.data.length; i += 4) img.data[i] = img.data[i] > 8 ? 255 : 0; c2.putImageData(img, 0, 0); c.drawImage(t2, 0, 0); } catch (e) { console.error(e); }
    rt.dispose(); return cv;
  };
  S.still9 = function (w, h, o, build) {
    const H = this.H, T = H.T, R = H.renderer, cv = document.createElement('canvas'); cv.width = w; cv.height = h; o = o || {}; if (!R) return cv;
    const sc = new T.Scene(); sc.background = new T.Color(o.bg === undefined ? 0xa9bccf : o.bg); if (o.fog) sc.fog = new T.Fog(o.fog[0], o.fog[1], o.fog[2]);
    sc.add(new T.HemisphereLight(0xe6eeff, 0x5a5346, o.amb === undefined ? 0.9 : o.amb)); const sun = new T.DirectionalLight(0xfff1dc, o.sun === undefined ? 1.15 : o.sun); sun.position.set(-4, 7, 5); sc.add(sun);
    const back = [], lend = g => { back.push([g, g.parent, g.position.clone(), g.rotation.clone(), g.visible]); sc.add(g); g.visible = true; return g; };
    const B = (bw, bh, bd, col, x, y, z, ry) => { const m = new T.Mesh(new T.BoxGeometry(bw, bh, bd), new T.MeshStandardMaterial({ color: col, roughness: 0.86, metalness: 0.03 })); m.position.set(x, y + bh / 2, z); if (ry) m.rotation.y = ry; m.userData.s9 = true; sc.add(m); return m; };
    let q = null; try { q = build(sc, T, lend, B); } catch (e) { console.error(e); } q = q || { p: [0, 1.6, 6], l: [0, 1.2, 0], fov: 30 };
    const cam = new T.PerspectiveCamera(q.fov || 30, w / h, 0.1, 500); cam.position.set(q.p[0], q.p[1], q.p[2]); cam.lookAt(q.l[0], q.l[1], q.l[2]);
    const rt = new T.WebGLRenderTarget(w, h, { depthBuffer: true }); rt.texture.encoding = T.sRGBEncoding; const prev = R.getRenderTarget(), buf = new Uint8Array(w * h * 4);
    try { R.setRenderTarget(rt); R.clear(); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, w, h, buf); } catch (e) { console.error(e); } R.setRenderTarget(prev);
    try { const c = cv.getContext('2d'), img = c.createImageData(w, h); for (let y = 0; y < h; y++) img.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255; c.putImageData(img, 0, 0); } catch (e) { console.error(e); }
    rt.dispose(); if (q.after) { try { q.after(); } catch (e) { console.error(e); } }
    for (const b of back) { const g = b[0]; if (g.parent) g.parent.remove(g); if (b[1]) b[1].add(g); g.position.copy(b[2]); g.rotation.copy(b[3]); g.visible = b[4]; }
    sc.traverse(ob => { if (ob.isMesh && ob.userData.s9) { try { ob.geometry.dispose(); ob.material.dispose(); } catch (e) {} } });
    return cv;
  };
  // the look of a picture somebody took from far away without asking: washed colours, grain, dark corners, frame marks, a stamp
  const spy9 = S.spy9 = (src, tag, w, h) => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); const sw = src.width || w, sh = src.height || h, k = Math.max(w / sw, h / sh); try { c.drawImage(src, (w - sw * k) / 2, (h - sh * k) / 2, sw * k, sh * k); } catch (e) { c.fillStyle = '#20242a'; c.fillRect(0, 0, w, h); }
    try { c.globalCompositeOperation = 'saturation'; c.fillStyle = 'rgba(128,128,128,0.6)'; c.fillRect(0, 0, w, h); } catch (e) {} c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(46,66,56,0.16)'; c.fillRect(0, 0, w, h);
    let s = 7; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647; c.fillStyle = 'rgba(255,255,255,0.07)'; for (let i = 0; i < 1100; i++) c.fillRect(rn() * w, rn() * h, 1.6, 1.6); c.fillStyle = 'rgba(0,0,0,0.09)'; for (let i = 0; i < 1100; i++) c.fillRect(rn() * w, rn() * h, 1.6, 1.6);
    const g = c.createRadialGradient(w / 2, h / 2, h * 0.34, w / 2, h / 2, h * 0.9); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.62)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2; const m = 14, L = 26; for (const [x, y, sx, sy] of [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]]) { c.beginPath(); c.moveTo(x + sx * L, y); c.lineTo(x, y); c.lineTo(x, y + sy * L); c.stroke(); }
    c.font = '600 ' + Math.round(h / 24) + 'px ui-monospace, Menlo, Consolas, monospace'; c.fillStyle = '#ffd24a'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(tag, m + 10, h - m - 9); c.fillStyle = '#ff5a4a'; c.beginPath(); c.arc(w - m - 14, m + 14, 5, 0, 7); c.fill();
    return cv;
  };
  const faceOf = function (id, w, h, bg) { return this.still9(w, h, { bg: bg === undefined ? 0x7c8794 : bg, amb: 0.95 }, (sc, T, lend) => { const r = this.rig(id); if (!r) return null; lend(r.group); r.group.position.set(0, 0, 0); r.group.rotation.set(0, 0.28, 0); r.group.scale.set(1, 1, 1); pz(r, 'crossed', 0.4, 1); const hh = (r.height || 1.78) - 0.16; return { p: [0.22, hh + 0.03, 1.22], l: [0, hh, 0], fov: 24 }; }); };

  // the pictures of TARGETS - ISRAEL, made once in a sitting (the map must be the scene on screen: the first one is taken on it)
  S.targets9 = function () {
    if (S._tg9 && S._tg9.run9) return S._tg9; const T9 = S._tg9 = { run9: 1 }, W = 640, Hh = 360, gy = (x, z) => HIL.ground(x, z);
    // 1. the seven, one by one: a contact sheet
    try { const cv = document.createElement('canvas'); cv.width = 800; cv.height = 450; const c = cv.getContext('2d'); c.fillStyle = '#14171c'; c.fillRect(0, 0, 800, 450); const N = ['GEFEN', 'EREZ', 'IDO', 'YOAV', 'HADAR', 'NEHORAI', 'DOLEV'], ids = ['gefen', 'erez', 'ido', 'yoav', 'hadar', 'nehorai', 'dolev'];
      ids.forEach((id, i) => { const f = spy9(faceOf.call(this, id, 180, 200), 'T-0' + (i + 1), 180, 200), row = i < 4 ? 0 : 1, col = row ? i - 4 : i, x = (row ? 110 : 16) + col * 196, y = 14 + row * 220; c.drawImage(f, x, y); c.fillStyle = '#ffd24a'; c.font = '600 13px ui-monospace, Menlo, monospace'; c.textAlign = 'left'; c.fillText(N[i] + ' · KATZIR', x + 2, y + 214); });
      T9.seven = cv; } catch (e) { console.error(e); }
    // 2. Gefen leaves his parents' house: a long lens from down the street, on the map
    try { const d = S.HOME8.door, r = this.put('gefen', d[0] + 0.4, gy(d[0] + 0.4, d[1] + 1.6), d[1] + 1.6, 0.2, 'talk', 0.15); pz(r, 'walk', 0.3, 1); const y = gy(d[0], d[1]); T9.home = spy9(this.snap9(W, Hh, [d[0] + 9, y + 2.2, d[1] + 34], [d[0], y + 1.2, d[1] + 1], 14), 'KATZIR · 07:41 · T-01', 800, 450); } catch (e) { console.error(e); }
    // 3. Erez at a fuel station: a scene for the picture alone (a canopy, two pumps, a car; no brand, nothing on the map)
    try { T9.erez = spy9(this.still9(W, Hh, { bg: 0xb4c6d6, fog: [0xb4c6d6, 40, 140] }, (sc, T, lend, B) => {
      B(60, 0.1, 44, 0x3c3e42, 0, -0.1, 0); B(11, 0.38, 6.4, 0xeef0f2, 0, 4.4, 0); B(11.1, 0.16, 6.5, 0x2a9d8f, 0, 4.3, 0); for (const x of [-4.6, 4.6]) B(0.34, 4.4, 0.34, 0xd8dadc, x, 0, 0);
      for (const x of [-1.9, 1.9]) { B(2.6, 0.16, 1.0, 0xb9bcc0, x, 0, 0); B(0.62, 1.55, 0.44, 0x2b2e33, x, 0.16, 0); B(0.5, 0.42, 0.46, 0xe9ecef, x, 1.1, 0); }
      B(9, 3.2, 5, 0xd6d0c4, 13, 0, -9); B(9.2, 0.3, 5.2, 0x8a8f96, 13, 3.2, -9); B(30, 1.1, 0.3, 0x9aa39a, -6, 0, -14);
      const car = HLAKit.vehicle('il_hatch', { color: '#9aa0a6', seed: 4, lights: false }); car.group.position.set(-1.9, 0, 2.3); car.group.rotation.y = PI / 2; sc.add(car.group);
      const r = this.rig('erez'); lend(r.group); r.group.position.set(-0.7, 0, 0.75); r.group.rotation.set(0, -2.4, 0); r.group.scale.set(1, 1, 1); try { r.setPose('phone', 0.3, 1); } catch (e) {}
      B(0.5, 6, 0.5, 0x1a1c20, 7.4, 0, 21.5);
      return { p: [9.5, 2.3, 24], l: [-0.6, 1.25, 0.9], fov: 13, after: () => { sc.remove(car.group); try { car.dispose(); } catch (e) {} } }; }), 'ROAD 65 · 11:23 · T-02', 800, 450); } catch (e) { console.error(e); }
    // 4. Ido in the pickup, through the windscreen
    try { T9.ido = spy9(this.still9(W, Hh, { bg: 0xaebfce, fog: [0xaebfce, 30, 120] }, (sc, T, lend, B) => {
      B(80, 0.1, 9, 0x45474b, 0, -0.1, 0); B(80, 0.12, 2.2, 0x9a958a, 0, -0.08, -5.6); B(80, 1.3, 0.35, 0xd8d2c6, 0, 0, -7); for (let i = -4; i <= 4; i++) B(2.6, 2.6 + (i * 7 % 3) * 0.5, 2.2, 0x44603a, i * 7 + 2, 1.1, -8.6);
      const C = CARS.ford, car = HLAKit.vehicle(C.kind, { color: C.color, seed: C.seed, lights: false }); car.group.position.set(0, 0, -1.6); car.group.rotation.y = PI / 2 - 0.12; sc.add(car.group); const r = this.seat8(car, 'ido', 'driver');
      return { p: [17.5, 1.75, 2.8], l: [0.6, 1.28, -1.5], fov: 11, after: () => { if (r && r.group.parent) r.group.parent.remove(r.group); sc.remove(car.group); try { car.dispose(); } catch (e) {} } }; }), 'KATZIR · 16:05 · T-03', 800, 450); } catch (e) { console.error(e); }
    // 5. the Couch Spot, that morning: the picture the opening took. Without one (a save from before it existed) the place is taken now, from here
    T9.spot = null; const u = ls.get('kotc_c9_spot'), TAG = 'FOREST · 06:12 · ALL';
    if (S._spot9) T9.spot = spy9(S._spot9, TAG, 800, 450);
    else if (u && /^data:image\//.test(u)) { const im = new Image(); im.onload = () => { T9.spot = spy9(im, TAG, 800, 450); if (T9.onSpot) T9.onSpot(); }; im.src = u; }
    else { try { T9.spot = spy9(this.still9(W, Hh, { bg: 0xc9b9a6, fog: [0xc9b9a6, 30, 110], amb: 0.8, sun: 0.9 }, (sc, T, lend, B) => {
      B(120, 0.1, 120, 0x6a6048, 0, -0.1, 0); let s = 5; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const a = rn() * 6.28, d = 9 + rn() * 26, x = Math.sin(a) * d, z = Math.cos(a) * d - 6, hh = 5 + rn() * 4; B(0.4, hh, 0.4, 0x4a3a2a, x, 0, z); B(2.6, 2.4, 2.6, 0x35512f, x, hh - 1.2, z); B(1.7, 1.6, 1.7, 0x3d5c35, x, hh + 1.0, z); }
      B(2.3, 0.45, 0.95, 0x6b4a3a, 0, 0, -2.4); B(2.3, 0.55, 0.25, 0x5a3d30, 0, 0.45, -2.8); B(0.7, 0.16, 0.7, 0x2a2622, 0, 0, 0.2); B(0.3, 0.3, 0.3, 0xff9a3a, 0, 0.14, 0.2);
      SEVEN.forEach((id, i) => { const r = this.rig(id); if (!r) return; lend(r.group); const a = -1.9 + i * 0.63, d = 2.7; r.group.position.set(Math.sin(a) * d, 0, 0.2 + Math.cos(a) * d * 0.8 - 1.2); r.group.rotation.set(0, a + PI, 0); r.group.scale.set(1, 1, 1); pz(r, i % 3 === 0 ? 'crossed' : i % 3 === 1 ? 'idle' : 'sip', 0.3 + i, 1); });
      return { p: [-17, 5.5, 26], l: [0, 0.9, -0.6], fov: 13 }; }), TAG, 800, 450); } catch (e) { console.error(e); } }
    // faces for two of the folders
    try { T9.victor = faceOf.call(this, 'victor', 360, 450, 0x3d4149); T9.castel = faceOf.call(this, 'castel', 360, 450, 0x4a443c); } catch (e) { console.error(e); }
    return T9;
  };

  /* ============================================================================================ the drive: what is on it */
  // every paper here is invented, like the organisation it belongs to. rows are [he, en]
  const FOLD = [
    { n: 'BLACK CROWN — LOS ANGELES', files: [
      { n: 'crown_mark.png', k: 'photo', pic: 'crown', cap: ['הסמל של הארגון. הוא מופיע על כל קובץ בכונן.', "The organisation's mark. It is on every file in the drive."] },
      { n: 'la_structure.pdf', k: 'doc', head: 'BLACK CROWN · LOS ANGELES', stamp: 'INTERNAL', rows: [['ארבעה תאים. כל תא מכיר רק את הראש שלו.', 'Four cells. Each cell knows only its own head.'], ['מקורות: מועדונים, הנמל, חברות קש.', 'Sources: clubs, the port, shell companies.'], ['כל סכום מעל מיליון עובר דרך הבמאי.', 'Every sum over a million goes through the Director.']] },
      { n: 'call_0412.wav', k: 'rec', len: 19, rows: [['קול 1: המשלוח יצא?', 'Voice 1: Did the shipment leave?'], ['קול 2: יצא. הכסף אצל הבמאי עד שהעסקה נסגרת.', 'Voice 2: It left. The money sits with the Director until the deal closes.'], ['קול 1: ואם משהו משתבש?', 'Voice 1: And if something goes wrong?'], ['קול 2: בלוס אנג׳לס שום דבר לא משתבש.', 'Voice 2: Nothing goes wrong in Los Angeles.']] },
      { n: 'port_gate4.mp4', k: 'clip', scene: 'gate', tag: 'L.A. PORT · GATE 4' }] },
    { n: 'ISRAEL OPERATIONS', files: [
      { n: 'routes_il.pdf', k: 'doc', head: 'ISRAEL OPERATIONS', stamp: 'NORTH', scorp: true, rows: [['נמל חיפה: כניסת הסחורה.', 'Haifa port: the goods come in.'], ['הצפון והשרון: מועדונים, מוסכים, חברות הובלה.', 'The north and the Sharon: clubs, garages, haulage firms.'], ['תל אביב: הכספים.', 'Tel Aviv: the money.'], ['השותף בצפון חותם בסימן שלו ולא בשם.', 'The partner in the north signs with his mark, not his name.']] },
      { n: 'haifa_port.jpg', k: 'photo', pic: 'port', cap: ['נמל חיפה, רציף המכולות. צולם מהכרמל.', 'Haifa port, the container quay. Taken from the Carmel.'] },
      { n: 'meeting_north.wav', k: 'rec', len: 17, rows: [['קול 1: המטען הבא נכנס דרך חיפה.', 'Voice 1: The next load comes in through Haifa.'], ['קול 2: ומי שומר עליו?', 'Voice 2: And who guards it?'], ['קול 1: העקרב. כמו תמיד.', 'Voice 1: The Scorpion. As always.']] },
      { n: 'yard_cam2.mp4', k: 'clip', scene: 'yard', tag: 'HADERA IND. · CAM 2' }] },
    { n: 'VICTOR BEN DAVID', files: [
      { n: 'victor.jpg', k: 'photo', pic: 'victor', cap: ['ויקטור בן דוד. בוורלי הילס.', 'Victor Ben David. Beverly Hills.'] },
      { n: 'profile_vbd.pdf', k: 'doc', head: 'VICTOR BEN DAVID', stamp: 'FOUNDER', rows: [['עשרים וחמש שנה בבוורלי הילס. איש עסקים.', 'Twenty-five years in Beverly Hills. A businessman.'], ['אחד מהאנשים שהקימו את הכתר השחור.', 'One of the men who founded the Black Crown.'], ['כל החלטה גדולה עוברת דרכו.', 'Every big decision goes through him.']] },
      { n: 'vbd_voice.wav', k: 'rec', len: 12, rows: [['ויקטור: הכונן הזה לא יוצא מהכספת.', 'Victor: This drive does not leave the safe.'], ['ויקטור: מי שמחזיק בו, מחזיק בכולנו.', 'Victor: Whoever holds it, holds all of us.']] }] },
    { n: 'AVI CASTEL', files: [
      { n: 'castel.jpg', k: 'photo', pic: 'castel', cap: ['אבי קסטל. תל אביב.', 'Avi Castel. Tel Aviv.'] },
      { n: 'readme_castel.txt', k: 'doc', head: 'README', rows: [['אם מישהו קורא את זה, הכונן כבר לא אצלי.', 'If someone is reading this, the drive is no longer with me.'], ['כל מה שיש כאן אמיתי. שמרתי אותו לימים רעים.', 'Everything in here is real. I kept it for bad days.'], ['א. ק.', 'A. C.']] },
      { n: 'tlv_door.mp4', k: 'clip', scene: 'club', tag: 'TEL AVIV · DOOR CAM' }] },
    { n: 'THE DIRECTOR', files: [
      { n: 'director_role.pdf', k: 'doc', head: 'THE DIRECTOR', stamp: 'CUSTODIAN', rows: [['שומר הכספים של לוס אנג׳לס.', 'The keeper of the Los Angeles money.'], ['סכום שמחכה לעסקה יושב אצלו עד שהיא נסגרת.', 'A sum that waits for a deal sits with him until it closes.'], ['PROJECT 40M: בהחזקתו.', 'PROJECT 40M: in his keeping.']] },
      { n: 'transfers.pdf', k: 'doc', head: 'TRANSFER LOG', table: [['03/02', '2,400,000', 'OUT'], ['11/02', '6,100,000', 'OUT'], ['27/02', '9,000,000', 'OUT'], ['— —', '40,000,000', 'HOLD · PROJECT 40M']], rows: [] },
      { n: 'director_call.wav', k: 'rec', len: 15, rows: [['הבמאי: הכסף אצלי עד שויקטור אומר אחרת.', 'The Director: The money stays with me until Victor says otherwise.'], ['קול: והוא יגיד?', 'Voice: And will he?'], ['הבמאי: כשהישראלים יחתמו.', 'The Director: When the Israelis sign.']] }] },
    { n: 'PROJECT 40M', key: true, files: [
      { n: '40m_summary.pdf', k: 'doc', head: 'PROJECT 40M', stamp: 'ADVANCE', must: true, rows: [['40 מיליון דולר. מקדמה.', '40 million dollars. An advance.'], ['חלק מעסקה של מאות מיליונים בין ויקטור בן דוד לארגוני פשע בישראל.', 'Part of a deal worth hundreds of millions between Victor Ben David and crime organisations in Israel.'], ['הבמאי שומר על הכסף עד שהעסקה מושלמת.', 'The Director keeps the money until the deal is complete.']] },
      { n: '40m_status.pdf', k: 'doc', head: 'PROJECT 40M · STATUS', stamp: 'DISRUPTED', red: true, must: true, rows: [['הכסף נגנב בלוס אנג׳לס. העסקה נעצרה.', 'The money was stolen in Los Angeles. The deal has stopped.'], ['מי לקח: צוות קטן. לא ידוע מי שלח אותם.', 'Who took it: a small crew. Nobody knows who sent them.'], ['הערה: הם לא ידעו מה הם לוקחים.', 'Note: they did not know what they were taking.']] },
      { n: 'pod_last_seen.mp4', k: 'clip', scene: 'pod', tag: 'CARGO POD · LAST SEEN' }] },
    { n: 'TARGETS — ISRAEL', hid: true, files: [
      { n: 'targets_all.jpg', k: 'photo', pic: 'seven', cap: ['שבעה שמות. שבעה פרצופים. כולם בקציר.', 'Seven names. Seven faces. All of them in Katzir.'] },
      { n: 'T-01_home.jpg', k: 'photo', pic: 'home', cap: ['גפן יוצא מהבית של ההורים.', "Gefen leaving his parents' house."] },
      { n: 'T-02_fuel.jpg', k: 'photo', pic: 'erez', cap: ['ארז בתחנת דלק.', 'Erez at a fuel station.'] },
      { n: 'T-03_pickup.jpg', k: 'photo', pic: 'ido', cap: ['עידו בטנדר.', 'Ido in the pickup.'] },
      { n: 'ALL_0612.jpg', k: 'photo', pic: 'spot', last: true, cap: ['ספוט ספה. היום, 06:12.', 'The Couch Spot. Today, 06:12.'] }] }
  ];
  const ICON = { photo: '▣', doc: '▤', rec: '◉', clip: '▶' };

  /* ---- drawing a file on the 800 x 450 screen */
  const mono = px => '600 ' + px + 'px ui-monospace, Menlo, Consolas, monospace', sans = (px, w) => (w || 500) + ' ' + px + 'px Rubik, "Secular One", system-ui, sans-serif';
  const crown = (c, x, y, s, col) => { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; c.beginPath(); c.moveTo(-50, 30); c.lineTo(-58, -26); c.lineTo(-30, 2); c.lineTo(-14, -40); c.lineTo(0, 0); c.lineTo(14, -40); c.lineTo(30, 2); c.lineTo(58, -26); c.lineTo(50, 30); c.closePath(); c.fill(); c.fillRect(-52, 36, 104, 12); c.restore(); };
  // the red scorpion (our own drawing): a body of beads, two claws, a tail that curls over
  const scorp = S.scorp9 = (c, x, y, s, col) => { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(0, 10 + i * 9, 13 - i * 1.6, 6.5, 0, 0, 7); c.fill(); } c.beginPath(); c.ellipse(0, -2, 15, 10, 0, 0, 7); c.fill();
    c.lineWidth = 5; c.beginPath(); c.moveTo(0, 50); c.bezierCurveTo(34, 64, 52, 30, 40, 4); c.bezierCurveTo(34, -12, 20, -18, 14, -30); c.stroke(); c.beginPath(); c.moveTo(14, -30); c.lineTo(4, -34); c.lineTo(16, -42); c.closePath(); c.fill();
    for (const sd of [-1, 1]) { c.lineWidth = 4.5; c.beginPath(); c.moveTo(sd * 12, -6); c.quadraticCurveTo(sd * 30, -14, sd * 30, -30); c.stroke(); c.beginPath(); c.ellipse(sd * 31, -38, 7, 11, sd * 0.3, 0, 7); c.fill(); c.lineWidth = 3; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(sd * 12, 10 + i * 10); c.lineTo(sd * 30, 16 + i * 13); c.stroke(); } }
    c.restore(); };
  const wrap = (c, text, x, y, mw, lh, rtl) => { const ws = String(text).split(' '); let ln = '', n = 0; c.textAlign = rtl ? 'right' : 'left'; try { c.direction = rtl ? 'rtl' : 'ltr'; } catch (e) {} for (const w of ws) { const tt = ln ? ln + ' ' + w : w; if (c.measureText(tt).width > mw && ln) { c.fillText(ln, x, y + n * lh); n++; ln = w; } else ln = tt; } if (ln) { c.fillText(ln, x, y + n * lh); n++; } try { c.direction = 'ltr'; } catch (e) {} return n; };
  const paper = (c, w, h, f) => { c.fillStyle = '#e9e4d6'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(120,100,70,0.05)'; for (let y = 8; y < h; y += 7) c.fillRect(0, y, w, 1); crown(c, w - 90, 78, 0.62, 'rgba(20,20,24,0.14)');
    c.fillStyle = '#17181c'; c.font = mono(24); c.textAlign = 'left'; c.fillText(f.head || '', 44, 62); c.fillRect(44, 76, w - 88, 2); const rtl = HE(); let y = 128; c.font = sans(23, 500);
    for (const r of f.rows || []) { y += wrap(c, L2(r), rtl ? w - 48 : 48, y, w - 110, 33, rtl) * 33 + 16; }
    if (f.table) { c.font = mono(20); c.textAlign = 'left'; f.table.forEach((r, i) => { const yy = 132 + i * 46; c.fillStyle = i === f.table.length - 1 ? '#a3181f' : '#17181c'; c.fillText(r[0], 60, yy); c.fillText(r[1], 190, yy); c.fillText(r[2], 400, yy); c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(56, yy + 14, w - 112, 1); }); }
    if (f.scorp) scorp(c, HE() ? 120 : w - 120, h - 96, 1.0, '#b3202a');
    if (f.stamp) { c.save(); c.translate(f.scorp ? (HE() ? w - 150 : 150) : w - 150, h - 74); c.rotate(-0.16); c.strokeStyle = f.red ? '#b3202a' : '#3a4a7a'; c.fillStyle = c.strokeStyle; c.lineWidth = 4; c.globalAlpha = 0.78; c.font = mono(28); c.textAlign = 'center'; const tw = c.measureText(f.stamp).width + 34; c.strokeRect(-tw / 2, -30, tw, 46); c.fillText(f.stamp, 0, 4); c.restore(); } };
  const cover = (c, im, w, h) => { const sw = im.width, sh = im.height, k = Math.max(w / sw, h / sh); c.drawImage(im, (w - sw * k) / 2, (h - sh * k) / 2, sw * k, sh * k); };
  const photo = (c, w, h, f, T9) => { c.fillStyle = '#0c0e12'; c.fillRect(0, 0, w, h); const p = f.pic;
    if (p === 'crown') { const g = c.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 360); g.addColorStop(0, '#2a2c33'); g.addColorStop(1, '#08090c'); c.fillStyle = g; c.fillRect(0, 0, w, h); crown(c, w / 2, h / 2 - 10, 2.1, '#d8b45a'); c.fillStyle = '#d8b45a'; c.font = mono(22); c.textAlign = 'center'; c.fillText('B L A C K   C R O W N', w / 2, h - 60); }
    else if (p === 'port') { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f0a868'); g.addColorStop(0.55, '#c9728a'); g.addColorStop(1, '#2a3550'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#1b2334'; c.fillRect(0, 300, w, 150); c.fillStyle = 'rgba(255,200,140,0.25)'; for (let i = 0; i < 26; i++) c.fillRect(30 + i * 30, 312 + (i % 5) * 9, 16, 2);
      c.fillStyle = '#141a26'; for (let i = 0; i < 5; i++) { const x = 90 + i * 150; c.fillRect(x, 150, 8, 150); c.fillRect(x + 46, 150, 8, 150); c.fillRect(x - 60, 138, 190, 12); c.fillRect(x + 14, 96, 6, 44); c.beginPath(); c.moveTo(x + 17, 96); c.lineTo(x - 60, 138); c.lineTo(x + 130, 138); c.closePath(); c.strokeStyle = '#141a26'; c.lineWidth = 3; c.stroke(); }
      c.fillRect(0, 270, 330, 34); c.fillRect(40, 240, 60, 30); const cc = ['#7a2f2a', '#2d5a7a', '#7a6a2a', '#3a6a4a']; for (let i = 0; i < 20; i++) { c.fillStyle = cc[i % 4]; c.fillRect(380 + (i % 10) * 40, 268 - Math.floor(i / 10) * 17, 38, 16); } c.fillStyle = '#141a26'; c.fillRect(370, 286, 420, 16); }
    else { const im = p === 'spot' ? T9.spot : T9[p]; if (im) cover(c, im, w, h); else { c.fillStyle = '#2a2f38'; c.font = mono(22); c.textAlign = 'center'; c.fillText('· · ·', w / 2, h / 2); } } };
  const rec = (c, w, h, f, tm) => { c.fillStyle = '#0b0d12'; c.fillRect(0, 0, w, h); const len = f.len || 16, u = Math.min(1, tm / len), n = 96; c.fillStyle = '#1b2030'; c.fillRect(40, 60, w - 80, 110);
    for (let i = 0; i < n; i++) { const a = Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.37 + 1) * Math.sin(i * 0.11 + 2)) * 46 + 4, on = i / n < u; c.fillStyle = on ? '#ffc94a' : '#465070'; c.fillRect(48 + i * ((w - 96) / n), 115 - a, 4, a * 2); }
    c.fillStyle = '#ff5a4a'; c.fillRect(40 + (w - 80) * u, 54, 2, 122); c.font = mono(18); c.fillStyle = '#9fb0d0'; c.textAlign = 'left'; const mm = s => '00:' + String(Math.floor(s)).padStart(2, '0'); c.fillText(mm(Math.min(len, tm)) + ' / ' + mm(len), 40, 204);
    const rtl = HE(), rows = f.rows || [], per = len / (rows.length + 0.4); let y = 250; c.font = sans(22, 500); rows.forEach((r, i) => { if (tm < i * per + 0.4) return; c.fillStyle = i === Math.min(rows.length - 1, Math.floor((tm - 0.4) / per)) && tm < len ? '#ffffff' : '#aab2c4'; y += wrap(c, L2(r), rtl ? w - 44 : 44, y, w - 100, 30, rtl) * 30 + 10; }); };
  const clip = (c, w, h, f, tm) => { const sc = f.scene; c.fillStyle = '#10151a'; c.fillRect(0, 0, w, h); c.save();
    if (sc === 'gate') { c.fillStyle = '#1c242b'; c.fillRect(0, 250, w, 200); c.fillStyle = '#2b363f'; c.fillRect(0, 236, w, 16); for (const x of [250, 540]) { c.fillStyle = '#39454f'; c.fillRect(x, 90, 16, 160); } c.fillStyle = '#39454f'; c.fillRect(250, 90, 306, 14); c.fillStyle = 'rgba(255,220,150,0.16)'; c.beginPath(); c.moveTo(400, 104); c.lineTo(250, 430); c.lineTo(560, 430); c.closePath(); c.fill();
      for (let i = 0; i < 2; i++) { const x = ((tm * 62 + i * 520) % 1200) - 240; c.fillStyle = '#58656f'; c.fillRect(x, 262 + i * 46, 170, 58); c.fillStyle = '#3d4850'; c.fillRect(x + 172, 284 + i * 46, 46, 36); c.fillStyle = '#0c0f12'; for (const wx of [24, 124, 188]) { c.beginPath(); c.arc(x + wx, 322 + i * 46, 12, 0, 7); c.fill(); } } }
    else if (sc === 'yard') { c.fillStyle = '#1b2228'; c.fillRect(0, 200, w, 250); c.fillStyle = '#2a333a'; c.fillRect(60, 70, 420, 150); c.fillStyle = '#10161a'; for (let i = 0; i < 3; i++) c.fillRect(90 + i * 130, 110, 100, 110); c.fillStyle = '#4c5860'; c.fillRect(540, 240, 190, 70); c.fillRect(730, 262, 44, 48); c.fillStyle = '#0c0f12'; for (const wx of [570, 690, 752]) { c.beginPath(); c.arc(wx, 312, 13, 0, 7); c.fill(); }
      const px = 140 + ((tm * 26) % 360), py = 300 + Math.sin(tm * 6) * 2; c.fillStyle = '#c8d0d6'; c.fillRect(px - 5, py - 40, 10, 26); c.beginPath(); c.arc(px, py - 46, 6, 0, 7); c.fill(); c.fillRect(px - 5, py - 14, 4, 16); c.fillRect(px + 1, py - 14, 4, 16); c.fillStyle = '#7a6a4a'; c.fillRect(px + 6, py - 34, 14, 12); }
    else if (sc === 'club') { c.fillStyle = '#161a22'; c.fillRect(0, 0, w, h); c.fillStyle = '#232a36'; c.fillRect(260, 60, 280, 330); c.fillStyle = '#0a0c10'; c.fillRect(330, 150, 140, 240); c.fillStyle = 'rgba(255,90,160,' + (0.5 + 0.3 * Math.sin(tm * 5)) + ')'; c.fillRect(300, 92, 200, 26); c.fillStyle = '#1b2029'; c.fillRect(0, 390, w, 60);
      for (let i = 0; i < 4; i++) { const u = ((tm * 0.22 + i * 0.25) % 1), x = 120 + u * 290, y = 388; c.globalAlpha = u > 0.86 ? (1 - u) * 7 : 1; c.fillStyle = '#b9c2cc'; c.fillRect(x - 6, y - 52, 12, 32); c.beginPath(); c.arc(x, y - 60, 7, 0, 7); c.fill(); c.fillRect(x - 6, y - 20, 5, 20); c.fillRect(x + 1, y - 20, 5, 20); c.globalAlpha = 1; } c.fillStyle = '#e8ecf0'; c.fillRect(486, 336, 14, 34); c.beginPath(); c.arc(493, 328, 8, 0, 7); c.fill(); }
    else { c.fillStyle = '#18202a'; c.fillRect(0, 300, w, 150); c.fillStyle = '#28323c'; c.fillRect(180, 280, 440, 24); const up = Math.min(120, Math.max(0, (tm % 9) - 2) * 30); c.fillStyle = '#566472'; c.fillRect(300, 170 - up, 200, 110); c.fillStyle = '#3d4955'; c.fillRect(300, 170 - up, 200, 14); c.fillRect(392, 196 - up, 16, 60); c.fillStyle = '#d8b45a'; c.font = mono(20); c.textAlign = 'center'; c.fillText('40M', 400, 262 - up);
      c.strokeStyle = '#8a97a4'; c.lineWidth = 3; c.beginPath(); c.moveTo(400, 0); c.lineTo(400, 170 - up); c.stroke(); c.beginPath(); c.moveTo(330, 170 - up); c.lineTo(400, 120 - up); c.lineTo(470, 170 - up); c.stroke(); }
    c.restore(); c.fillStyle = 'rgba(0,0,0,0.22)'; for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1); c.fillStyle = 'rgba(160,220,190,0.05)'; c.fillRect(0, (tm * 90) % h, w, 26);
    c.font = mono(18); c.fillStyle = '#e8f0e8'; c.textAlign = 'left'; c.fillText(f.tag || '', 24, 34); const s = Math.floor(tm * 24); c.textAlign = 'right'; c.fillText('02:14:' + String(10 + Math.floor(tm) % 50).padStart(2, '0') + ':' + String(s % 24).padStart(2, '0'), w - 24, h - 20); if (Math.floor(tm * 2) % 2 === 0) { c.fillStyle = '#ff4a3a'; c.beginPath(); c.arc(w - 30, 28, 7, 0, 7); c.fill(); } c.fillStyle = '#e8f0e8'; c.fillText('REC', w - 46, 34); };

  const css9 = () => { if (document.getElementById('c9-css')) return; const st = document.createElement('style'); st.id = 'c9-css'; st.textContent = `
    #stage:has(#c7-ui.touch:not(.ride):not(.gun) .chip) #hhud.c7-on .hh-toasts { right:300px; } [dir="rtl"] #stage:has(#c7-ui.touch:not(.ride):not(.gun) .chip) #hhud.c7-on .hh-toasts { right:auto; left:300px; }   /* on a phone the meters stand where the short messages begin; in a car the free place is under the meters */
    #stage:has(#c7-ui.touch.ride .chip) #hhud.c7-on .hh-toasts { top:262px; right:calc(92px + 150px * var(--u, 1)); } [dir="rtl"] #stage:has(#c7-ui.touch.ride .chip) #hhud.c7-on .hh-toasts { right:auto; left:calc(92px + 150px * var(--u, 1)); }
    .c9-dsk { position:absolute; inset:0; display:flex; align-items:flex-start; justify-content:center; padding-top:58px; box-sizing:border-box; background:rgba(3,5,9,.72); pointer-events:none; z-index:4; }
    .c9-dsk-in { width:1230px; max-width:97%; height:520px; display:flex; flex-direction:column; background:#0d1016; border:1px solid #2a3344; border-radius:10px; overflow:hidden; box-shadow:0 22px 70px rgba(0,0,0,.75); pointer-events:auto; font:500 14px ui-monospace, Menlo, Consolas, monospace; color:#cfd6e4; }
    .c9-dsk-bar { display:flex; align-items:center; gap:14px; height:34px; padding:0 14px; background:#161b26; border-bottom:1px solid #2a3344; flex:none; } .c9-dsk-bar b { color:#ffc94a; font-weight:700; } .c9-dsk-bar span { color:#8ea0c0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .c9-dsk-bar u { margin-inline-start:auto; text-decoration:none; color:#ffc94a; font:600 14px Rubik, system-ui, sans-serif; white-space:nowrap; } .c9-dsk-bar i { font-style:normal; color:#6b7a96; white-space:nowrap; }
    .c9-dsk-body { flex:1; display:flex; min-height:0; }
    .c9-dsk-fold, .c9-dsk-files { display:flex; flex-direction:column; gap:3px; padding:8px 6px; overflow:auto; flex:none; border-inline-end:1px solid #222a38; } .c9-dsk-fold { width:262px; } .c9-dsk-files { width:252px; background:#0a0d12; }
    .c9-dsk button { all:unset; box-sizing:border-box; display:flex; align-items:center; gap:7px; width:100%; min-height:34px; padding:5px 8px; border-radius:6px; cursor:pointer; color:#cfd6e4; font:500 13.5px ui-monospace, Menlo, Consolas, monospace; white-space:nowrap; overflow:hidden; }
    .c9-dsk button i { font-style:normal; color:#ffc94a; flex:none; width:16px; text-align:center; } .c9-dsk button em { margin-inline-start:auto; font-style:normal; font-size:11px; color:#7b89a4; flex:none; }
    .c9-dsk button.on { background:#243150; color:#fff; } .c9-dsk button.seen { color:#8f9bb2; } .c9-dsk button.on.seen { color:#fff; } .c9-dsk button.lock { opacity:.38; } .c9-dsk button.key { box-shadow:inset 0 0 0 2px #ffc94a; animation:c9k 1.1s ease-in-out infinite; } .c9-dsk button.red { color:#ff8a7a; }
    @keyframes c9k { 50% { box-shadow:inset 0 0 0 2px rgba(255,201,74,.25); } }
    .c9-dsk-view { flex:1; min-width:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; padding:10px; background:#07090d; } .c9-dsk-view canvas { display:block; max-width:100%; max-height:calc(100% - 44px); width:auto; height:auto; border-radius:4px; box-shadow:0 8px 30px rgba(0,0,0,.6); }
    .c9-dsk-cap { min-height:30px; font:500 17px Rubik, system-ui, sans-serif; color:#e9edf5; text-align:center; }
    .c9-dsk.touch { padding-top:24px; } .c9-dsk.touch .c9-dsk-in { width:1236px; height:548px; } .c9-dsk.touch button { min-height:58px; font-size:19px; padding:5px 10px; } .c9-dsk.touch button em { display:none; } .c9-dsk.touch .c9-dsk-fold { width:350px; } .c9-dsk.touch .c9-dsk-files { width:290px; } .c9-dsk.touch .c9-dsk-bar { height:46px; font-size:17px; } .c9-dsk.touch .c9-dsk-bar u { font-size:19px; } .c9-dsk.touch .c9-dsk-bar i { display:none; } .c9-dsk.touch .c9-dsk-cap { font-size:23px; min-height:36px; }
    .c9-env { position:absolute; inset:0; z-index:4; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:10px; background:rgba(3,5,9,.7); pointer-events:none; } .c9-env canvas { max-width:74%; max-height:66%; border-radius:6px; box-shadow:0 22px 70px rgba(0,0,0,.8); }
    .c9-cap { position:absolute; left:44px; bottom:150px; font:400 30px 'Secular One','Bebas Neue',sans-serif; color:#fff; text-shadow:0 0 5px rgba(0,0,0,.8), 0 2px 12px rgba(0,0,0,.9); letter-spacing:.5px; opacity:0; transition:opacity .6s; pointer-events:none; } .c9-cap.on { opacity:1; } .c9-cap small { display:block; font:600 17px Rubik, system-ui, sans-serif; color:#ffd45e; letter-spacing:1.5px; text-shadow:0 0 2px #000, 0 0 5px rgba(0,0,0,.95), 0 1px 12px rgba(0,0,0,.95); }
    [dir=rtl] .c9-cap, .c9-cap[dir=rtl] { left:auto; right:44px; text-align:right; }
    #c7-ui.touch .c9-cap { bottom:182px; } #c7-ui.touch .acts:not(:empty) ~ .c9-cap { bottom:310px; } #c7-ui.touch.ride .c9-cap { left:44px; right:auto; bottom:290px; } #c7-ui.touch.gun .acts button[data-a="down"] { transform:translate(-350px, 0); }`; document.head.appendChild(st); };
  S.css9 = css9;
  // a place-and-hour line at the edge of a cutscene
  S.cap9 = function (text, small, sec) { const $ = this.$; if (!$) return; css9(); $.root.querySelectorAll('.c9-cap').forEach(q => q.remove()); const el = document.createElement('div'); el.className = 'c9-cap'; el.dir = HE() ? 'rtl' : 'ltr'; el.innerHTML = '<small></small><span></span>'; el.firstChild.textContent = small || ''; el.lastChild.textContent = text; $.root.appendChild(el); requestAnimationFrame(() => el.classList.add('on')); const run = this.run; this.onLeave(() => el.remove()); setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 700); void run; }, (this.T.fast ? 0.6 : (sec || 4.5)) * 1000); };

  /* ---- the window on Nehorai's screen. o: { open [folder indexes that can be opened], at [fi, i], onSee(f, U), T9 } -> U { tick(dt), sel(fi, i), unlock(fi), key(fi, on), close(), seen (Set of 'fi:i'), n(fi) } */
  S.disk9 = function (o) {
    const $ = this.$, me = this; if (!$) return null; css9(); o = o || {}; const T9 = o.T9 || {};
    const el = document.createElement('div'); el.className = 'c9-dsk'; el.dir = 'ltr'; el.innerHTML = '<div class="c9-dsk-in"><div class="c9-dsk-bar"><b>VBD_BACKUP (E:)</b><span></span><u></u><i></i></div><div class="c9-dsk-body"><div class="c9-dsk-fold"></div><div class="c9-dsk-files"></div><div class="c9-dsk-view"><canvas width="800" height="450"></canvas><div class="c9-dsk-cap"></div></div></div></div>';
    ((this.H && this.H.stage) || $.root).appendChild(el); if (Input.touchMode) el.classList.add('touch');
    const fo = el.querySelector('.c9-dsk-fold'), fl = el.querySelector('.c9-dsk-files'), cv = el.querySelector('canvas'), cx = cv.getContext('2d'), cap = el.querySelector('.c9-dsk-cap'), pth = el.querySelector('.c9-dsk-bar span'), hint = el.querySelector('.c9-dsk-bar i'), goal = el.querySelector('.c9-dsk-bar u');
    const open = new Set(o.open || [0, 1, 2, 3, 4, 5]), keyF = new Set(), U = { el, seen: new Set(), fi: -1, i: -1, tm: 0, off: false }; hint.textContent = t(Input.touchMode ? 'c9_h_dskT' : 'c9_h_dsk');
    const stop = e => { e.preventDefault(); e.stopPropagation(); };
    const folders = () => { fo.textContent = ''; FOLD.forEach((F, fi) => { if (F.hid && !open.has(fi)) return; const b = document.createElement('button'); b.type = 'button'; b.className = (fi === U.fi ? 'on ' : '') + (open.has(fi) ? '' : 'lock ') + (keyF.has(fi) ? 'key ' : '') + (F.hid ? 'red' : ''); b.innerHTML = '<i>▸</i><span></span>'; b.lastChild.textContent = F.n; b.addEventListener('pointerdown', e => { stop(e); U.sel(fi, 0, true); }); fo.appendChild(b); }); };
    const files = () => { fl.textContent = ''; const F = FOLD[U.fi]; if (!F) return; F.files.forEach((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = (i === U.i ? 'on ' : '') + (U.seen.has(U.fi + ':' + i) ? 'seen' : ''); b.innerHTML = '<i></i><span></span><em></em>'; b.children[0].textContent = ICON[f.k]; b.children[1].textContent = f.n; b.children[2].textContent = t('c9_k_' + f.k); b.addEventListener('pointerdown', e => { stop(e); U.sel(U.fi, i, true); }); fl.appendChild(b); }); };
    const draw = () => { const F = FOLD[U.fi], f = F && F.files[U.i]; if (!f) return; try { if (f.k === 'doc') paper(cx, 800, 450, f); else if (f.k === 'photo') photo(cx, 800, 450, f, T9); else if (f.k === 'rec') rec(cx, 800, 450, f, U.tm); else clip(cx, 800, 450, f, U.tm); } catch (e) { console.error(e); } };
    U.sel = (fi, i, user) => { if (U.off || !FOLD[fi]) return false; if (!open.has(fi)) { if (user) me.sfx('ui', { vol: 0.4 }); return false; } const F = FOLD[fi]; i = clamp(i, 0, F.files.length - 1); if (fi === U.fi && i === U.i) return true; const nf = fi !== U.fi; U.fi = fi; U.i = i; U.tm = 0; U.seen.add(fi + ':' + i); const f = F.files[i];
      if (nf) folders(); files(); pth.textContent = '\\ ' + F.n + ' \\ ' + f.n; cap.dir = HE() ? 'rtl' : 'ltr'; cap.textContent = f.cap ? L2(f.cap) : ''; draw(); if (user) me.sfx(f.k === 'photo' ? 'click' : 'ui', { vol: 0.5 }); if (o.onSee) { try { o.onSee(f, U, F); } catch (e) { console.error(e); } } return true; };
    U.n = fi => { let n = 0; FOLD[fi].files.forEach((f, i) => { if (U.seen.has(fi + ':' + i)) n++; }); return n; };
    U.goal = tx => { goal.dir = HE() ? 'rtl' : 'ltr'; goal.textContent = tx || ''; }; U.unlock = fi => { open.add(fi); folders(); }; U.key = (fi, on) => { if (on) keyF.add(fi); else keyF.delete(fi); folders(); };
    U.step = (df, di) => { if (U.off) return; if (df) { let fi = U.fi; for (let k = 0; k < FOLD.length; k++) { fi = (fi + df + FOLD.length) % FOLD.length; if (open.has(fi)) break; } U.sel(fi, 0, true); } else U.sel(U.fi, U.i + di, true); };
    U.tick = dt => { if (U.off) return; U.tm += dt; const F = FOLD[U.fi], f = F && F.files[U.i]; if (f && (f.k === 'rec' || f.k === 'clip' || (f.pic === 'spot' && !U._sp && T9.spot))) { if (f.pic === 'spot') U._sp = 1; draw(); } };
    const KD = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
    const kd = e => { if (U.off || !el.isConnected || (me.H && me.H.paused) || me.failing) return; const q = KD[e.code]; if (!q) return; e.preventDefault(); e.stopPropagation(); U.step(q[0], q[1]); }; window.addEventListener('keydown', kd, true);
    U.close = () => { if (U.off) return; U.off = true; window.removeEventListener('keydown', kd, true); el.remove(); }; this.onLeave(U.close);
    folders(); const a = o.at || [0, 0]; U.sel(a[0], a[1]); return U;
  };

  /* ============================================================================================ Nehorai's room */
  // 7.3 x 5.7 m. The desk and three screens on the far wall (-z), the window in the right wall (+x), the door behind. -> { cur(k): the curtain, 0 shut .. 1 open }
  function room9() {
    this.useRoom({ bg: 0x0a0c10, amb: 0.66, sun: 0.4, sunC: 0xffe9c8, sky: 0xa8b4cc, gnd: 0x3a3228, grade: 0.18, exposure: 1.15 });
    const b = (w, h, d, c, x, y, z, o) => this.box(w, h, d, c, x, y, z, o), WALL = 0xd6d1c6;
    b(7.6, 0.1, 6.0, 0x8a7458, 0, -0.1, 0, { shadow: false }); b(7.6, 0.1, 6.0, 0xe9e6de, 0, 2.7, 0, { shadow: false });
    b(7.6, 2.7, 0.12, WALL, 0, 0, -2.86); b(0.12, 2.7, 6.0, WALL, -3.66, 0, 0); b(7.6, 2.7, 0.12, WALL, 0, 0, 2.86);
    b(0.12, 2.7, 1.9, WALL, 3.66, 0, -1.95); b(0.12, 2.7, 2.1, WALL, 3.66, 0, 1.85); b(0.12, 0.95, 1.9, WALL, 3.66, 0, -0.1); b(0.12, 0.45, 1.9, WALL, 3.66, 2.25, -0.1);
    const sky = this.tex(64, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#bfe0ff'); g.addColorStop(0.6, '#e9f3ff'); g.addColorStop(1, '#b7c9a6'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    this.pic(2.6, 1.7, sky, 3.95, 1.6, -0.1, { ry: -PI / 2 }); this.lamp(0xfff0d0, 0.9, 7, 3.0, 1.7, -0.1);
    b(0.06, 1.34, 0.06, 0xf2f0ea, 3.6, 0.95, -0.1); b(0.06, 0.06, 1.9, 0xf2f0ea, 3.6, 1.58, -0.1);
    const cuA = b(0.04, 1.5, 1.02, 0xb8a98c, 3.54, 0.86, -0.6, { rough: 1 }), cuB = b(0.04, 1.5, 1.02, 0xb8a98c, 3.54, 0.86, 0.42, { rough: 1 }); b(0.05, 0.05, 2.3, 0x4a4038, 3.54, 2.38, -0.1);
    b(4.4, 0.02, 2.8, 0x33415e, -0.4, 0, 0.2, { shadow: false });
    // the desk, three screens, the drive with its blue light
    b(3.4, 0.06, 0.9, 0x3b2f25, -0.4, 0.74, -2.3); for (const x of [-2.02, 1.22]) b(0.06, 0.74, 0.84, 0x2c231c, x, 0, -2.3); b(0.5, 0.5, 0.6, 0x15171c, 0.9, 0.0, -2.3);
    const desk = this.tex(512, 288, (c, w, h) => { c.fillStyle = '#0d1016'; c.fillRect(0, 0, w, h); c.fillStyle = '#161b26'; c.fillRect(0, 0, w, 22); c.fillStyle = '#ffc94a'; c.font = '700 13px monospace'; c.fillText('VBD_BACKUP (E:)', 10, 16); FOLD.slice(0, 6).forEach((F, i) => { c.fillStyle = '#ffc94a'; c.fillRect(22, 40 + i * 38, 26, 20); c.fillStyle = '#cfd6e4'; c.font = '600 15px monospace'; c.fillText(F.n, 60, 56 + i * 38); }); });
    const code = this.tex(256, 160, (c, w, h) => { c.fillStyle = '#081018'; c.fillRect(0, 0, w, h); let s = 5; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let y = 10; y < h; y += 9) { c.fillStyle = ['#5dff8a', '#4da3ff', '#9fb0d0'][(y / 9 | 0) % 3]; c.fillRect(8 + (rn() * 3 | 0) * 10, y, 30 + rn() * 150, 3); } });
    this.pic(1.25, 0.7, desk, -0.4, 1.42, -2.62); b(1.3, 0.75, 0.04, 0x101216, -0.4, 1.045, -2.65); b(0.1, 0.28, 0.1, 0x101216, -0.4, 0.8, -2.62);
    for (const sx of [-1, 1]) { this.pic(0.9, 0.56, code, -0.4 + sx * 1.18, 1.36, -2.56, { ry: -sx * 0.32 }); b(0.94, 0.6, 0.04, 0x101216, -0.4 + sx * 1.19, 1.06, -2.59, { ry: -sx * 0.32 }); b(0.08, 0.26, 0.08, 0x101216, -0.4 + sx * 1.18, 0.8, -2.58); }
    b(0.52, 0.03, 0.18, 0x1a1c22, -0.4, 0.8, -2.08); b(0.09, 0.03, 0.13, 0x1a1c22, 0.08, 0.8, -2.08); b(0.2, 0.02, 0.12, 0x23262d, -1.0, 0.8, -2.1, { emissive: 0x2a6aff, glow: 0.6 });
    this.lamp(0x9fc4ff, 0.75, 5, -0.4, 1.5, -1.9);
    b(0.5, 0.06, 0.5, 0x22252c, -0.4, 0.46, -1.45); b(0.5, 0.56, 0.06, 0x22252c, -0.4, 0.5, -1.2); this.cyl(0.05, 0.46, 0x15171a, -0.4, 0, -1.45);
    // a bed, a couch, shelves with books, posters, the door, the ceiling light
    b(2.0, 0.42, 1.0, 0x2f3a55, 2.3, 0, 2.2); b(2.0, 0.16, 1.0, 0xe9e4da, 2.3, 0.42, 2.2); b(0.5, 0.14, 0.9, 0xf4f1ea, 3.0, 0.58, 2.2);
    b(0.9, 0.44, 2.2, 0x4a3f36, -3.1, 0, 0.9); b(0.24, 0.5, 2.2, 0x40362e, -3.44, 0.44, 0.9); for (const z of [0.2, 0.92, 1.64]) b(0.7, 0.14, 0.66, 0x5a4c40, -3.05, 0.44, z);
    b(0.3, 1.9, 1.5, 0x3b2f25, -3.45, 0, -1.9); for (let i = 0; i < 4; i++) b(0.26, 0.03, 1.4, 0x2c231c, -3.44, 0.4 + i * 0.44, -1.9);
    let s = 3; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 4; i++) for (let k = 0; k < 9; k++) b(0.2, 0.22 + rn() * 0.12, 0.08 + rn() * 0.06, [0x7a2f2a, 0x2d5a7a, 0x7a6a2a, 0x3a6a4a, 0xd8d2c4][(i * 3 + k) % 5], -3.42, 0.43 + i * 0.44, -2.5 + k * 0.15);
    const poster = (col, txt) => this.tex(128, 180, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,0.85)'; c.font = '700 20px sans-serif'; c.textAlign = 'center'; c.fillText(txt, w / 2, h - 20); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 5; c.beginPath(); c.arc(w / 2, 70, 34, 0, 7); c.stroke(); });
    this.pic(0.6, 0.85, poster('#22304a', 'KATZIR FC'), 1.9, 1.6, -2.79, { lit: false }); this.pic(0.6, 0.85, poster('#5a2430', 'LAN 2019'), 2.7, 1.55, -2.79, { lit: false }); this.pic(0.9, 0.6, poster('#2a4a3a', 'HOME'), -1.6, 1.7, 2.79, { ry: PI, lit: false });
    b(0.9, 2.05, 0.06, 0x6b5a48, 1.6, 0, 2.8); b(0.5, 0.04, 0.5, 0xf4f1ea, 0, 2.64, 0, { emissive: 0xfff2d8, glow: 0.9 }); this.lamp(0xfff0dc, 0.55, 9, 0, 2.3, 0.2);
    return { cur(k) { cuB.position.z = 0.42 + 0.8 * k; cuB.scale.z = 1 - 0.5 * k; void cuA; } };
  }
  // where each of the seven is in the room: [x, z, heading, pose]
  const SEAT = { nehorai: [-0.4, -1.42, PI, 'type'], gefen: [0.55, -1.0, PI + 0.3, 'crossed'], yoav: [-1.45, -0.95, PI - 0.35, 'idle'], hadar: [1.55, -1.25, PI + 0.55, 'idle'], ido: [-2.2, 0.3, PI - 0.75, 'crossed'], dolev: [-0.3, 0.3, PI, 'sip'], erez: [2.55, 0.1, PI + 1.0, 'idle'] };
  function seat9() { for (const id of SEVEN) { const p = SEAT[id]; this.put(id, p[0], 0, p[1], p[2], p[3]); } }
  const CAM = { wide: [[2.9, 1.95, 2.3], [-0.6, 1.1, -1.8], 52], screen: [[0.3, 1.6, -0.5], [-0.4, 1.38, -2.6], 40], faces: [[-0.4, 1.5, -2.5], [-0.1, 1.42, 0.2], 66], yoav: [[-0.95, 1.6, -2.4], [-1.45, 1.6, -0.95], 34], gefen: [[0.15, 1.6, -2.4], [0.55, 1.62, -1.0], 32], ido: [[-1.1, 1.62, -1.7], [-2.2, 1.68, 0.3], 32], erez: [[0.8, 1.6, 1.2], [3.3, 1.42, -0.1], 44] };
  const HAT = { at: [NEHO.x, NEHO.z], preset: 'noon' };
  const mapHere = function () { const W = this.useMap('noon', 0); if (!W) return null; this.scene = W.scene; this.focus.x = NEHO.x; this.focus.z = NEHO.z; this.focus.y = NEHO.y; this.ilAt = [NEHO.x, NEHO.z]; return W; };

  /* ============================================================================================ 1. THINGS WE SHOULDN'T HAVE SEEN */
  def9('n_drive', HAT, function () {
    const run = this.run; this.skipFn = null; this.cine(false); this.rollOff8(); this.dropRigs(); this.clearProps(); if (!mapHere.call(this)) return; this.il8Set({ tm: 1 });
    let T9 = S._tg9 || {}, U = null, asked = false, done = false, dwell = 0, ui = 0;
    // outside, half past two: the house, the cars in the street
    try { const st = (id, x, z, h) => { const r = this.car8(id).rig; this.stand8(r, x, z, h); try { r.setLights(false); } catch (e) {} }; st('corolla', NEHO.drive.x, NEHO.drive.z, NEHO.drive.h); st('niro', NEHO.at[0] - 9, NEHO.at[1] + 3.2, PI / 2); st('ford', NEHO.at[0] + 8, NEHO.at[1] + 3.2, PI / 2); } catch (e) { console.error(e); }
    const next = () => { if (done || run !== this.run) return; done = true; if (U) U.close(); this.cutLines(); this.btns(null); this.cut(() => this.go('n_window'), 0.4); };
    const inside = () => { if (run !== this.run) return; T9 = this.targets9(); this.clearProps(); room9.call(this); seat9.call(this); this.sceneTick = dt => { this.rigsTick(dt); this.movesTick(dt); if (U) { U.tick(dt); watch(dt); } };
      this.cine(true); this.cam.apply(this, CAM.wide); this.camTo([2.2, 1.8, 1.7], [-0.5, 1.15, -1.9], 48, 7); this.fadeIn(0.5); this.music('st_tense', 0.35);
      this.lines([0.7, ['nehorai', 'c9_1_n1'], 0.35], () => { if (run !== this.run || done) return; this.cine(false); this.cam.apply(this, CAM.screen); this.obj(null); U = this.disk9({ T9, open: [0, 1, 2, 3, 4, 5], at: [0, 0] }); if (U) U.goal(t('c9_o1a')); this.sfx('hackOk', { vol: 0.5 }); }); };
    // the player browses; after a few files Gefen asks for the last folder; its two papers read, the two lines of the script
    const watch = dt => { if (done) return; ui += dt; const in40 = U.fi === 5, must = FOLD[5].files.every((f, i) => !f.must || U.seen.has('5:' + i));
      if (!asked && (in40 || U.seen.size >= 5 || ui > 50)) { asked = true; U.key(5, true); U.goal(t('c9_o1b')); if (!in40) this.say('gefen', 'c9_1_g0'); }
      if (must && in40) { dwell += dt; if (dwell > 3.2 && !U.told) { U.told = true; U.key(5, false); this.lines([['yoav', 'c9_1_y1'], 0.25, ['gefen', 'c9_1_g1'], 0.6], next); } } };
    this.cine(true); this.fadeIn(0.8); this.card9(1, 4.2); this.music('il_home', 0.4); this.amb8(0.3, { birds: 0.5, wind: 0.2 });
    const gx = NEHO.gate[0], gz = NEHO.gate[1]; this.cam([gx - 13, NEHO.y + 3.4, gz - 15], [NEHO.x, NEHO.y + 2.2, NEHO.z], 46); this.camTo([gx - 9, NEHO.y + 2.9, gz - 12], [NEHO.x, NEHO.y + 2.4, NEHO.z], 42, 5);
    this.sceneTick = dt => { this.rigsTick(dt); }; this.at(this.k(3.4), () => { if (run === this.run && !done) this.cut(inside, 0.4); });
    this.skipFn = next; this.winFn = next; this.info = () => ({ m: 1, ui: !!U, seen: U ? U.seen.size : 0, fi: U ? U.fi : -1, i: U ? U.i : -1, asked, done, pics: Object.keys(T9).filter(k => T9[k] && k !== 'run9') }); this.test = { get U() { return U; }, get T9() { return T9; } };
  });

  // the jeep's place in the street before it drives off (metres along mission 2's course)
  const JEEP0 = 86;
  def9('n_window', HAT, function () {
    const run = this.run; this.skipFn = null; this.cine(false); this.rollOff8(); this.dropRigs(); this.clearProps(); if (!mapHere.call(this)) return; this.il8Set({ tm: 1 });
    const CO = course9.call(this); let T9 = S._tg9 || {}, U = null, hit = false, done = false, cur = 0, curT = 0, J = null, R = null;
    const next = () => { if (done || run !== this.run) return; done = true; if (U) U.close(); this.cutLines(); this.btns(null); this.cut(() => this.go('n_tail'), 0.45); };
    // out of the window: the black jeep at the end of the street
    const outside = () => { if (run !== this.run || done) return; if (!mapHere.call(this) || !CO) { next(); return; } const pa = CO.pa; this.dk = { gy: (x, z, y) => HIL.ground(x, z, y), y: NEHO.y }; this.onLeave(() => { this.dk = null; });
      J = jeep9.call(this, pa, JEEP0); if (!J) { next(); return; } const y = J.y; this.cine(true); this.fadeIn(0.35);
      this.cam([NEHO.x - 7.5, NEHO.y + 4.4, NEHO.z - 3], [J.x, y + 1.0, J.z], 15); this.camTo([NEHO.x - 7.5, NEHO.y + 4.4, NEHO.z - 3], [J.x, y + 1.0, J.z], 9, 6);
      this.lines([0.9, ['erez', 'c9_1_e1'], 0.5, () => { J.go = true; this.sfx('engineStart', { vol: 0.5 }); const q = pa.at(JEEP0 + 26, {}); this.camTo([NEHO.x - 7.5, NEHO.y + 4.4, NEHO.z - 3], [q.x, y + 1.0, q.z], 11, 3.2); }, 1.5, ['gefen', 'c9_1_g2'], 0.35], next); };
    const curtain = () => { if (curT > 0 || done) return; curT = 1; this.btns(null); this.sfx('robeRustle', { vol: 0.7 }); this.obj(null); this.at(this.k(1.0), () => { if (run === this.run && !done) this.cut(outside, 0.3); }); };
    // the last picture: nobody speaks, then Ido
    const spot = () => { if (hit) return; hit = true; this.music(undefined, 0); this.skipFn = null; this.at(this.k(2.6), () => { if (run !== this.run || done) return; if (U) U.close(); this.obj(null); this.cine(true); this.cam.apply(this, CAM.faces); this.camTo([-0.4, 1.5, -2.2], [-0.1, 1.44, 0.2], 58, 5);
      this.lines([1.3, () => this.cam.apply(this, CAM.ido), ['ido', 'c9_1_i1'], 0.6, () => { this.cine(false); this.cam.apply(this, CAM.erez); this.pose('erez', 'idle'); this.obj('c9_o1', ['c9_o1c', 'c9_o1d']); this.btns([{ id: 'curt', label: 'c9_b_curt', keys: ['KeyE'], fn: curtain }], true); if (this.T.bot) this.at(0.6, curtain); }]); }); };
    const begin = () => { if (run !== this.run || done) return; T9 = this.targets9(); this.clearProps(); R = room9.call(this); seat9.call(this);
      this.sceneTick = dt => { this.rigsTick(dt); this.movesTick(dt); if (U) U.tick(dt); if (curT > 0 && R) { cur = Math.min(1, cur + dt / 0.7); R.cur(cur); } if (J && J.go) this.racerTick(J, dt, 7.5, 2.6); };
      this.cine(false); this.cam.apply(this, CAM.screen); this.fadeIn(0.5); this.music('st_tense', 0.5); this.obj(null); this.toast('c9_d_tg', '#ff8a7a'); this.sfx('ui');
      U = this.disk9({ T9, open: [0, 1, 2, 3, 4, 5, 6], at: [6, 0], onSee: f => { if (f.last) spot(); } }); if (U) U.goal(t('c9_o1c')); T9.onSpot = () => { if (U) U.tick(0); }; };
    this.sceneTick = dt => { this.rigsTick(dt); }; this.at(0.25, begin);
    this.skipFn = next; this.winFn = next; this.info = () => ({ m: 1, win: 1, fi: U ? U.fi : -1, i: U ? U.i : -1, hit, cur, done, jeep: J ? [Math.round(J.x), Math.round(J.z)] : null }); this.test = { get U() { return U; }, get T9() { return T9; }, curtain, spot };
  });

  /* ============================================================================================ 2. WELCOME TO OUR NEIGHBORHOOD */
  C7_TEXT({
    c9_o2a: ['לעקוב אחרי הג׳יפ השחור. לא קרוב מדי ולא רחוק מדי', 'Tail the black jeep. Not too close, not too far'], c9_o2b: ['לא לאבד את הג׳יפ', "Don't lose the jeep"], c9_o2c: ['להגיע אל הג׳יפ', 'Get to the jeep'],
    c9_o2d: ['לרדוף אחריהם ברגל', 'Chase them on foot'], c9_o2e: ['גפן: להפיל את הראשון', 'Gefen: put the first one down'], c9_o2f: ['ארז: להפיל את השני', 'Erez: put the second one down'], c9_o2g: ['לחפש אצל מי שנפל', 'Search the man who went down'],
    c9_c_run: ['המרחק מהבורח', 'Gap to the runner'],
    c9_c_gap: ['הג׳יפ', 'JEEP'], c9_c_sus: ['חשד', 'SUSPICION'], c9_c_foe: ['רודף', 'PURSUER'], c9_m: ['{n} מ׳', '{n} m'], c9_b_car: ['רכב: {n}', 'Car: {n}'], c9_b_search: ['חפש', 'Search'], c9_b_env: ['המשך', 'Continue'],
    c9_h_tail: ['[F] מחליף בין הקורולה של גפן לנירו של יואב וארז', "[F] switches between Gefen's Corolla and the Niro of Yoav and Erez"], c9_h_tailT: ['הכפתור ״רכב״ מחליף בין הקורולה של גפן לנירו של יואב וארז', "The Car button switches between Gefen's Corolla and the Niro of Yoav and Erez"],
    c9_h_chase: ['בנירו: [Q] עובר לארז ולרובה · [F] מחליף רכב', 'In the Niro: [Q] moves to Erez and the rifle · [F] switches car'], c9_h_chaseT: ['בנירו: ״אל ארז״ עובר לרובה · ״רכב״ מחליף רכב', 'In the Niro: the Erez button takes the rifle · Car switches car'],
    c9_f_lost: ['הג׳יפ נעלם', 'The jeep got away'], c9_f_lostS: ['נשארים בטווח ראייה. אם רכב אחד נתקע, עוברים לשני.', 'Stay within sight. If one car is stuck, switch to the other.'], c9_t_made: ['הם זיהו את המעקב!', 'They have spotted the tail!'],
    c9_t_ctl: ['עכשיו: {n}', 'Now: {n}'], c9_t_dirt: ['דרך עפר', 'Dirt track'],
    // bridge lines of mine (barks while driving)
    c9_2_y0: ['אנחנו מאחוריך, גפן. אל תיצמד אליו.', "We're right behind you, Gefen. Don't sit on his tail."], c9_2_e0: ['הוא קלט אותנו!', "He's made us!"], c9_2_y1: ['יש לנו חברה מאחור!', "We've got company behind!"], c9_2_e9: ['אחד פחות!', 'One down!'], c9_2_g0: ['הוא יורד לשטח!', "He's going off-road!"],
    c9_2_e5: ['הם בורחים ליער!', "They're running for the forest!"],
    // the script
    c9_2_e1: ['אלה לא האנשים של קסטל.', "These aren't Castel's people."], c9_2_g1: ['אז של מי הם?', 'Then whose are they?'],
    c9_2_v1: ['אמרת לי שתוך שעתיים הכונן אצלך.', 'You told me the drive would be in your hands within two hours.'], c9_2_s1: ['ויקטור, תרגיע. מה אתה נלחץ משבעה ילדים?', 'Victor, relax. Why are you sweating over seven kids?'],
    c9_2_v2: ['גם ריקו דיבר ככה. תשאל אותו איך זה נגמר.', 'Rico talked like that too. Ask him how that ended.'], c9_2_v2x: ['גם ריקו דיבר ככה. היום הוא כבר לא מדבר.', "Rico talked like that too. He doesn't talk at all these days."], c9_2_s2: ['תביאו לי את הילד הזה.', 'Bring me that kid.'],
    c9_cap_est: ['אחוזה בכרמל, חיפה', 'An estate on the Carmel, Haifa'], c9_cap_shl: ['שלומי ״העקרב״ אזולאי', 'SHLOMI AZULAY'], c9_cap_shlS: ['בן 43 · ראש ארגון פשע בצפון', '“THE SCORPION” · 43 · RUNS CRIME IN THE NORTH'], c9_ph_v: ['ויקטור', 'VICTOR'], c9_ph_on: ['שיחה פעילה', 'ON CALL']
  });
  const lineOf = (pa, a, b, d) => { const L = []; for (let s = a; s < b; s += d || 10) { const q = pa.at(Math.min(s, pa.len), {}); L.push([q.x, q.z]); } const q = pa.at(Math.min(b, pa.len), {}); L.push([q.x, q.z]); return L; };
  const atOf = (pa, s, lat) => { const q = pa.at(s, {}); return { x: q.x - Math.cos(q.h) * (lat || 0), z: q.z + Math.sin(q.h) * (lat || 0), h: q.h }; };

  // the course, all of it real roads: the boulevard at Nehorai's gate, west and round by HaShdema, HaMagal, HaMagov and HaAsif to Katzir's gate (the tail and
  // the first half of the chase); then the access road down to where the tarmac ends and the forest tracks north-west of Katzir, to the bend where the jeep goes off
  const VIA = [[9546, -10536], [9403, -10354], [9661, -10340], [9937, -10373], [10074, -10494], [10479, -10535], [10733, -10331], [8919, -9980]];
  function course9() {
    if (S._co9) return S._co9; const pts = []; let acc = 0, sG = 0;
    for (let i = 0; i + 1 < VIA.length; i++) { const a = VIA[i], b = VIA[i + 1]; let q = null; try { q = HIL.route(a[0], a[1], b[0], b[1], {}); } catch (e) { q = null; } if (!q || !q.pts || q.pts.length < 2) return null;
      for (const p of q.pts) { const l = pts[pts.length - 1]; if (!l) pts.push([p[0], p[2]]); else { const d = hyp(p[0] - l[0], p[2] - l[1]); if (d > 0.3) { pts.push([p[0], p[2]]); acc += d; } } } if (i === VIA.length - 3) sG = acc; }
    const pa = this.path(pts, 7); if (!pa || !(pa.len > 3000)) return null; let g = sG; try { const q = pa.near(VIA[VIA.length - 2][0], VIA[VIA.length - 2][1], sG); if (q && Math.abs(q.s - sG) < 120) g = q.s; } catch (e) {}
    const e = pa.at(pa.len - 1, {});
    return (S._co9 = { pa, gate: g, bolt: 1250, dirt: Math.min(pa.len - 500, g + 1340), off: pa.len - 22, end: { x: e.x, z: e.z, h: e.h } });
  }
  S.course9 = course9;
  function jeep9(pa, s, v) {
    let rig = null; try { rig = HLAKit.vehicle('il_jeep', { color: '#0b0c0f', seed: 9, lights: false }); } catch (e) { console.error(e); return null; } const q = pa.at(s, {});
    return this.racer(pa, { rig, s, lat: 1.5, v: v || 0, mass: 2300, D: this.dk, y: HIL.ground(q.x, q.z), W: rig.dims.width, L: rig.dims.length, grip: 8.4 });
  }

  // one function, two checkpoints: st0 0 = the tail from Nehorai's street, 1 = from the moment the jeep bolts
  function pursuit(st0) {
    const run = this.run, CO = course9.call(this); this.skipFn = null; this.cine(false); this.rollOff8(); this.dropRigs(); this.clearProps();
    if (!CO) { console.error('chapter 9: the course of mission 2 could not be routed'); this.at(0.1, () => { if (run === this.run) this.go('n_forest'); }); return; }
    const W = this.useMap('noon', 0); if (!W) return; this.scene = W.scene; this.il8Set({ tm: 1 });
    const pa = CO.pa, gy = (x, z) => HIL.ground(x, z), fx = () => HLAKit.fx(this.scene), said = {}, bark = (id, who, key) => { if (said[id] || over) return; said[id] = 1; this.say(who, key, { bark: true }); };
    const HK = this.T.hurt9 || 1; let covT = 2, stage = st0, ps = st0 ? CO.bolt - 34 : 18, over = false, me = 'gefen', M = null, G = null, swT = 0, lost = 0, sus = 0, tt = 0, jt = 0, hintT = 0, tick = () => {};
    const v0 = st0 ? 11 : 0, q0 = pa.at(ps, {}); this.dk = { gy: (x, z, y) => HIL.ground(x, z, y), y: gy(q0.x, q0.z) }; this.onLeave(() => { this.dk = null; });
    const NI = this.car8('niro'), CREW = { gefen: ['gefen'], yoav: ['yoav', 'erez'] }, HP = { gefen: 1, yoav: 1 }, SPEC = {}, SEATS = ['driver', 'passenger'];
    const St = this.drive8({ car: 'corolla', at: atOf(pa, ps, 1.4), speed: v0, to: null, route: lineOf(pa, Math.max(0, ps - 10), pa.len, 9), crew: CREW.gefen, tick: (dt, c, RS) => tick(dt, c, RS) });
    if (!St || !NI.rig) { this.at(0.1, () => { if (run === this.run) this.go('n_forest'); }); return; }
    { const RS = HRide.debug(); SPEC.gefen = RS.car.spec; SPEC.yoav = Object.assign({}, RS.car.spec, CARS.niro.spec); }
    M = this.racer(pa, { rig: NI.rig, s: Math.max(4, ps - 13), lat: 1.4, v: v0, mass: 1550, D: this.dk, y: this.dk.y, W: NI.rig.dims.width, L: NI.rig.dims.length, grip: 9 });
    CREW.yoav.forEach((id, i) => this.seat8(NI.rig, id, SEATS[i]));
    const J = jeep9.call(this, pa, st0 ? CO.bolt + 30 : 120, st0 ? 15 : 9); if (!M || !J) { this.at(0.1, () => { if (run === this.run) this.go('n_forest'); }); return; }
    this.seat8(J.rig, 'scorp1', 'driver'); this.seat8(J.rig, 'scorp2', 'passenger');
    const kd = e => { if (e.code === 'Tab') e.preventDefault(); }; window.addEventListener('keydown', kd); this.onLeave(() => window.removeEventListener('keydown', kd));
    const STOPS = [[505, 4.2], [905, 3.4]], SW = String(this.T.swap9 || '').split('/').map(Number).filter(n => n > 0); let stopI = 0, stopT = 0, swI = 0;

    // the cars that join: they ram and they shoot; they can be rammed back, or shot by Erez from the Niro
    const E = [];
    const foe = (kind, color, back, hp) => { let rig = null; try { rig = HLAKit.vehicle(kind, { color, seed: 11 + E.length, lights: false }); } catch (e) { return null; } const s = Math.max(6, ps - back), q = pa.at(s, {});
      const p = this.racer(pa, { rig, s, lat: -1.5, v: Math.max(15, this.car().vf + 6), mass: 1500, D: this.dk, y: gy(q.x, q.z), W: rig.dims.width, L: rig.dims.length, grip: 9.6 }); if (!p) return null; p.hp = hp; p.hp0 = hp; p.ft = 2; p.r = 1.9; p.side = E.length % 2 ? 1 : -1; p.rt = 4 + Math.random() * 3; p.ram = 0; E.push(p); return p; };
    const boom = p => { if (p.dead) return; p.dead = true; p.on = false; p.v = 0; try { fx().explosion(p.x, p.y + 1, p.z, { r: 3.2, scorch: true }); } catch (e) {} this.sfx('explSmall', { x: p.x, y: p.y + 1, z: p.z }); try { if (p.rig.setWreck) p.rig.setWreck(true); } catch (e) {} bark('dn' + E.indexOf(p), 'erez', 'c9_2_e9'); };
    // on the track their road cars cannot keep up: one slides off in its own dust and stays there
    const stall = p => { if (p.dead) return; p.dead = true; p.slide = 1.4; p.latT = p.lat + (p.lat > 0 ? 5 : -5); p.spin = 1.9; try { fx().burst('dust', p.x, p.y + 0.4, p.z, { n: 14, speed: 5 }); } catch (e) {} this.sfx('tyreScreech', { x: p.x, y: p.y, z: p.z }); };

    /* ---- Gefen <-> Yoav: the body under the player changes, the other car goes on as a racer */
    const swapBtn = () => ({ id: 'car', text: t('c9_b_car', { n: this.nameOf(me === 'gefen' ? 'yoav' : 'gefen') }), keys: ['KeyF', 'Tab'], fn: () => swap() });
    const buttons = () => { if (over || stage > 1) { if (!G) this.btns(null); return; } if (G) G.buttons(); else this.btns([swapBtn()], true); };
    const gunsOn = () => { if (G || me !== 'yoav' || stage !== 1 || over) return; G = this.guns({ driver: 'yoav', seats: [{ id: 'erez', dmg: 22, rate: 0.13, sfx: 'gunRifle' }], limit: 24, camUp: 1.7, targets: () => { const c = this.car(); return E.filter(p => !p.dead && hyp(p.x - c.x, p.z - c.z) < 95); }, extra: () => [swapBtn()], onKill: (p, by) => { boom(p); if (by) this.sfx('hitMarker'); } }); G.buttons(); };
    const gunsOff = () => { if (!G) return; G.end(); G = null; try { HRide.debug().o.autoDrive = !!(this.T.bot || this.T.autoD); } catch (e) {} };
    const swap = () => {
      if (over || stage > 1 || swT > 0 || this.failing || !HRide.active || !M || !M.on) return false; const RS = HRide.debug(), to = me === 'gefen' ? 'yoav' : 'gefen', was = me; gunsOff(); HP[was] = RS.hp;
      const old = HRide.swapBody({ rig: M.rig, kind: 'van', spec: SPEC[to], x: M.x, z: M.z, h: M.h, v: M.v, y: M.y, hp: HP[to] }); if (!old) { buttons(); return false; }
      HRide.setCrew({ driver: { id: CREW[to][0], rig: this.rig(CREW[to][0]) }, pax: CREW[to].slice(1).map(id => ({ id, rig: this.rig(id) })) }); for (const id of CREW[to]) { const r = this.rig(id); if (r) r.c7 = null; }
      CREW[was].forEach((id, i) => this.seat8(old.rig, id, SEATS[i]));
      const q = pa.near(old.x, old.z, ps); M.rig = old.rig; M.W = old.rig.dims.width; M.L = old.rig.dims.length; M.mass = was === 'gefen' ? 1300 : 1550; M.s = q.s; M.lat = clamp(q.lat, -7, 7); M.latT = clamp(q.lat, -1.6, 1.6); M.latV = 0; M.v = Math.max(0, old.v); M.y = old.y; M.spin = 0; M.pit = 0; this.racerPut(M, 0);
      try { old.rig.setDamage(clamp((1 - HP[was]) * 0.9, 0, 0.9)); RS.car.rig.setDamage(clamp((1 - HP[to]) * 0.9, 0, 0.9)); } catch (e) {}
      me = to; swT = 1.1; ps = pa.near(RS.car.x, RS.car.z, ps).s; this.dk.y = RS.car.y; this.sfx('switchUp'); this.toast2('c9_t_ctl', { n: this.nameOf(me) }, '#ffc94a'); gunsOn(); buttons(); return true;
    };

    const toChase = early => {
      if (stage !== 0) return; stage = 1; this.step = 'n_chase'; this.cp = 'chase'; if (this.save) { this.save.cp = 'chase'; this.persist(); }
      this.sfx('checkpoint'); this.sfx('tyreScreech', { x: J.x, y: J.y, z: J.z }); this.music('il_chase', 0.85); this.chipDel('sus'); this.obj('c9_n2', ['c9_o2a', 'c9_o2b']); if (early) this.toast('c9_t_made', '#ff8a7a'); bark('made', 'erez', 'c9_2_e0');
      this.tip7('c9_h_chase', 9); jt = 0; gunsOn(); buttons();
    };
    // the end of the road for the jeep: it slides off the track's last bend and stops against the slope
    const jeepOff = () => { if (stage !== 1) return; stage = 2; J.slide = 2.2; J.latT = J.lat - 6.5; J.spin = 2.4; this.sfx('tyreScreech', { x: J.x, y: J.y, z: J.z }); this.sfx('crash', { x: J.x, y: J.y, z: J.z }); try { fx().burst('dust', J.x, J.y + 0.4, J.z, { n: 18, speed: 6 }); } catch (e) {}
      for (const p of E) if (!p.dead) stall(p); gunsOff(); this.btns(null); this.labelsOff(); this.chipDel('gap'); this.obj('c9_n2', ['c9_o2a', 'c9_o2b', 'c9_o2c']); this.music(undefined, 0.6); jt = 0; };
    const finish = () => { if (over) return; over = true; S._fo9 = 0; gunsOff(); this.btns(null); this.labelsOff(); this.chipDel('gap'); this.chipDel('sus'); this.tipLine(''); this.park(true); this.cut(() => { if (run === this.run) this.go('n_forest'); }, 0.5); };
    const fail = () => { if (over || this.failing || this.T.god) return; over = true; gunsOff(); this.park(true); this.failCard('c9_f_lost', 'c9_f_lostS'); };

    tick = (dt, c, RS) => {
      if (over || this.failing) return; tt += dt; jt += dt; swT = Math.max(0, swT - dt); const q = pa.near(c.x, c.z, ps); if (q.d < 70) ps = Math.max(ps - 40, q.s); this.dk.y = c.y; HP[me] = RS.hp;
      const gap = hyp(J.x - c.x, J.z - c.z), gs = J.s - ps, onDirt = J.s > CO.dirt, bot = !!(this.T.bot || this.T.autoD);
      // the jeep
      if (stage === 0) { let vJ = 10.6 - clamp((gs - 70) * 0.07, 0, 4.2); const sp = STOPS[stopI]; if (sp && J.s > sp[0] - 16) { if (J.s < sp[0] - 1.5) vJ = Math.min(vJ, 1.5 + (sp[0] - J.s) * 0.45); else { stopT += dt; vJ = 0; if (stopT > sp[1]) { stopI++; stopT = 0; } } }
        this.racerTick(J, dt, vJ, 3.2); if (gap < 27) sus = Math.min(1, sus + dt * (0.14 + (27 - gap) / 27 * 0.5)); else if (gap > 36) sus = Math.max(0, sus - dt * 0.1);
        if (gap > 165 || gs < -20) lost += dt; else lost = Math.max(0, lost - dt * 2); if (lost > 8) { fail(); return; } if (sus >= 1) toChase(true); else if (J.s >= CO.bolt) toChase(false); if (tt > 2.5) bark('y0', 'yoav', 'c9_2_y0'); }
      else if (stage === 1) { const cap = (J.s < CO.gate ? 19.5 : onDirt ? 16.5 : 27) + clamp((14 - gs) * 0.8, 0, 15); this.racerTick(J, dt, clamp(Math.max(9, c.vf) + (58 - gs) * 0.32, 9, cap), 6.4); if (Math.random() < dt * 0.25) J.latT = 0.6 + Math.random() * 1.6;
        if (gs > 240 || gs < -150) lost += dt; else lost = Math.max(0, lost - dt * 2); if (lost > 8) { fail(); return; } if (onDirt && !said.dirt) { bark('dirt', 'gefen', 'c9_2_g0'); this.toast('c9_t_dirt', '#ffd23f'); } if (J.s >= CO.off) jeepOff(); }
      else { if (J.slide > 0) { J.slide -= dt; J.spin = Math.max(J.spin, 0.85); this.racerTick(J, dt, 0, 1); J.roll = lerp(J.roll || 0, 0.16, 1 - Math.exp(-3 * dt)); if (Math.random() < dt * 9) { try { fx().burst('dust', J.x, J.y + 0.3, J.z, { n: 3, speed: 3 }); } catch (e) {} } } else { J.v = 0; if (Math.random() < dt * 5) { try { fx().burst('smoke', J.x + Math.sin(J.h) * 1.6, J.y + 1.2, J.z + Math.cos(J.h) * 1.6, { n: 2, speed: 1.2 }); } catch (e) {} } }
        if ((gap < 42 && c.vf < 16) || gap < 22 || jt > 16) { finish(); return; } }
      this.bump(c, J, dt);
      // the other car of ours keeps close behind, a lane apart
      if (M.on) { const want = M.s > ps ? ps + 14 : ps - 15, dm = want - M.s, far = hyp(M.x - c.x, M.z - c.z); this.racerTick(M, dt, far > 140 ? 30 : clamp(Math.max(0, c.vf) + dm * 0.55, 0, 31), 7.5); if (Math.abs(M.s - ps) < 9) M.latT = q.lat > 0 ? -1.6 : 1.6; else if (Math.random() < dt * 0.3) M.latT = 1.3; const im = this.bump(c, M, dt); if (im > 5) this.sfx('hitMetal', { vol: 0.5 }); }
      // theirs
      if (stage === 1) { if (!E.length && jt > 5 && J.s < CO.dirt - 500) { if (foe('il_cross', '#3b0d12', 85, 150)) bark('y1', 'yoav', 'c9_2_y1'); } if (E.length === 1 && ps > CO.gate + 120 && J.s < CO.dirt - 250) foe('il_sedan', '#111216', 95, 170); if (E.length === 2 && E[0].dead && E[1].dead && J.s < CO.dirt - 700 && !E[1].slide) { if (foe('il_van', '#23252a', 100, 190)) bark('y1b', 'yoav', 'c9_2_y1'); } }
      for (let i = 0; i < E.length; i++) { const p = E[i];
        if (p.dead) { if (p.slide > 0) { p.slide -= dt; this.racerTick(p, dt, 0, 1); } continue; }
        if (p.s > CO.dirt + 40) { stall(p); continue; } const ds = ps - p.s; p.rt -= dt; if (p.ram > 0) p.ram -= dt; else if (p.rt <= 0 && Math.abs(ds) < 26) { p.ram = 2.7; p.rt = 5.5 + Math.random() * 4; }
        if (p.ram > 0) { this.racerTick(p, dt, clamp(Math.max(8, c.vf) + (ds - 0.4) * 0.95, 6, 34), 9); p.latT = p.ram > 1.2 ? clamp(q.lat + p.side * 2.7, -5.5, 5.5) : clamp(q.lat, -4, 4); }
        else { this.racerTick(p, dt, clamp(Math.max(8, c.vf) + (ds - 8) * 0.55, 6, 31), 7.2); p.latT = Math.abs(ds) < 12 ? clamp(q.lat + p.side * 0.9, -3, 3) : p.side * 1.5; }
        const im = this.bump(c, p, dt); if (im > 2.2) { p.hp -= im * (p.ram > 0 ? 2.5 : 9); this.hurtCar(clamp(im, 0, 8) * 0.0035 * HK); if (p.ram > 0) p.ram = Math.min(p.ram, 0.3); this.sfx('crash', { x: p.x, y: p.y, z: p.z, vol: 0.6 }); if (p.hp <= 0) { boom(p); continue; } } if (M.on) this.bump(M, p, dt);
        p.ft -= dt; if (p.ft <= 0 && hyp(p.x - c.x, p.z - c.z) < 55) { p.ft = 1.1 + Math.random() * 1.4; const hx = c.x + (Math.random() - 0.5) * 1.8, hy = c.y + 0.9, hz = c.z + (Math.random() - 0.5) * 2.4; try { const f = fx(); f.tracer(p.x, p.y + 1.2, p.z, hx, hy, hz, { color: 0xffb07a }); f.burst('spark', hx, hy, hz, { n: 2, speed: 3 }); } catch (e) {} this.sfx('gunRifle', { x: p.x, y: p.y + 1, z: p.z, intensity: 0.4 }); this.hurtCar(0.0045 * HK); }
        try { p.rig.setDamage(clamp(1 - p.hp / p.hp0, 0, 0.9)); } catch (e) {} this.label(1 + i, this.toScreen(p.x, p.y + 2.3, p.z), t('c9_c_foe') + ' ' + Math.max(0, Math.round(p.hp / p.hp0 * 100)) + '%', '#ff8a7a'); }
      for (let i = 0; i < 3; i++) if (!E[i] || E[i].dead) this.label(1 + i, null);
      if (stage === 1 && me === 'gefen' && M.on) { covT -= dt; if (covT <= 0) { covT = 1.3 + Math.random() * 0.9; let b = null, bd = 60; for (const p of E) { if (p.dead) continue; const d = hyp(p.x - M.x, p.z - M.z); if (d < bd) { bd = d; b = p; } }
        if (b) { const hit = Math.random() < 0.45; try { const f = fx(); f.tracer(M.x, M.y + 1.3, M.z, b.x + (hit ? 0 : 2.5), b.y + 0.9, b.z + (hit ? 0 : 2.5), { color: 0xffe9a0 }); if (hit) f.burst('spark', b.x, b.y + 0.9, b.z, { n: 4, speed: 4 }); } catch (e) {} this.sfx('gunRifle', { x: M.x, y: M.y + 1.2, z: M.z, intensity: 0.4 }); if (hit) { b.hp -= 8; if (b.hp <= 0) boom(b); } } } }
      // the driver's helper: bots, and the Niro while the player is on the rifle
      if (bot || (G && G.who)) { RS.o.autoDrive = true; RS.limit = stage === 0 ? clamp(J.v + (gs - 55) * 0.25, 3, 14) : stage === 1 ? Math.min(this.paceAt(pa, ps, 27, 5.4), Math.max(9, J.v + (gs - 32) * 0.3)) : 9; }
      if (swI < SW.length && tt > SW[swI]) { swI++; swap(); }
      if (G) G.tick(dt, c, RS);
      // the screen
      if (stage < 2) { this.label(0, this.toScreen(J.x, J.y + 2.7, J.z), t('c9_c_gap') + ' · ' + t('c9_m', { n: Math.round(gap) }), stage ? '#ffd23f' : '#ffffff'); this.chip('gap', t('c9_c_gap'), this.ltr(t('c9_m', { n: Math.round(gap) })), stage === 0 ? (gap < 27 ? '#ff5a4a' : gap > 120 ? '#ffd23f' : '#7dffb0') : (gs > 170 ? '#ff5a4a' : '#ffd23f'), stage === 0 ? clamp(1 - gap / 165, 0, 1) : clamp(1 - gs / 240, 0, 1), stage === 0 ? gap > 130 : gs > 180);
        if (stage === 0) this.chip('sus', t('c9_c_sus'), Math.round(sus * 100) + '%', sus > 0.6 ? '#ff5a4a' : '#ffd23f', sus, sus > 0.6); }
      this.carChip(); hintT += dt;
    };

    this.cine(false); this.fadeIn(0.7); this.music(st0 ? 'il_chase' : 'st_tense', st0 ? 0.85 : 0.45); this.amb8(0.25, { wind: 0.3, birds: 0.3 }); if (!st0) this.card9(2, 4);
    this.obj('c9_n2', st0 ? ['c9_o2a', 'c9_o2b'] : ['c9_o2a']); this.tip7(st0 ? 'c9_h_chase' : 'c9_h_tail', 10); buttons(); if (st0) { stage = 1; }
    this.winFn = () => { if (over) return; finish(); };
    this.info = () => { const c = this.car(); return { m: 2, stage, me, ps: Math.round(ps), js: Math.round(J.s), len: Math.round(pa.len), gap: c ? Math.round(hyp(J.x - c.x, J.z - c.z)) : 0, sus: Math.round(sus * 100), v: c ? Math.round(c.vf) : 0, jv: Math.round(J.v), mate: [Math.round(M.s), Math.round(M.v)], foes: E.map(p => p.dead ? 0 : Math.round(p.hp)), hp: [Math.round(HP.gefen * 100), Math.round(HP.yoav * 100)], seat: G ? G.who || 'drv' : null, gate: Math.round(CO.gate), dirt: Math.round(CO.dirt), over, lost: Math.round(lost * 10) / 10 }; };
    this.test = { J, E, get M() { return M; }, get G() { return G; }, pa, CO, swap, toChase, jeepOff, foe, boom };
  }
  def9('n_tail', { at: [NEHO.at[0], NEHO.at[1]], preset: 'noon' }, function () { pursuit.call(this, 0); });
  def9('n_chase', { at: [9920, -10297], preset: 'noon' }, function () { pursuit.call(this, 1); });

  /* ============================================================================================ the forest: the run, two fights, the envelope */
  // The way of the run was chosen on the map: from the bend where the jeep leaves the track, due west and downhill, forest all the way and no road
  // (about 24 m of height lost in 150 m). A strip is kept clear of the map's own trees so that the way can be seen; what stands in it is put there by hand.
  const FO = { x: 8911, z: -9980, h: -PI / 2, len: 150, w: 3.6 }, fw = (x, s) => [FO.x - s, FO.z + x];   // lateral x (left of the runner = south), s metres down the strip
  HIL.clear.push([FO.x - FO.len - 2, FO.z - 6.5, FO.x + 5, FO.z + 6.5]); HIL.clear.push([FO.x - FO.len - 22, FO.z - 11, FO.x - FO.len, FO.z + 11]); HIL.clear.push([FO.x - 1, FO.z + 5, FO.x + 15, FO.z + 22]);
  { let s = 17; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let d = 6; d < FO.len + 18; d += 7) for (const sd of [-1, 1]) { const p = fw(sd * (6.4 + rn() * 2.2), d + rn() * 4); HIL.plant.push([p[0], p[1], rn() < 0.7 ? 0 : rn() < 0.5 ? 2 : 7, 0.85 + rn() * 0.4]); } }
  const OBS = [[16, -3.6, 3.6, 'jump'], [29, -3.6, 0.3, 'solid'], [41, -0.5, 3.6, 'solid'], [53, -3.6, 3.6, 'low'], [66, -3.6, 3.6, 'jump'], [78, -3.6, -0.3, 'solid'], [89, 0.5, 3.6, 'solid'], [101, -3.6, 3.6, 'jump'], [113, -3.6, 3.6, 'low'], [125, -1.5, 1.5, 'solid'], [137, -3.6, 3.6, 'jump']];

  def9('n_forest', { at: [8919, -9980], preset: 'noon' }, function () {
    const run = this.run, CO = course9.call(this), T = this.H.T, gy = (x, z) => HIL.ground(x, z); this.skipFn = null; this.cine(false); this.rollOff8(); this.dropRigs(); this.clearProps();
    const W = this.useMap('noon', 0); if (!W) return; this.scene = W.scene; this.il8Set({ tm: 1 });
    const o0 = fw(0, 0); this.focus.x = o0[0]; this.focus.z = o0[1]; this.focus.y = gy(o0[0], o0[1]); this.ilAt = [o0[0], o0[1]];
    // what is left of the chase: the jeep off the track's last bend, our two cars behind it, Yoav staying with them
    try { const pa = CO && CO.pa, at = (s, lat) => atOf(pa, s, lat), w = pa ? at(pa.len - 13, -5.2) : { x: FO.x + 7, z: FO.z + 14, h: 0 };
      const jr = HLAKit.vehicle('il_jeep', { color: '#0b0c0f', seed: 9, lights: false, damage: 0.6 }); jr._own = true; this.own(jr.group); this.props[this.props.length - 1] = jr; jr.group.position.set(w.x, gy(w.x, w.z) + 0.05, w.z); jr.group.rotation.set(0.05, w.h + 0.9, 0.17); this.wreck9 = { x: w.x, z: w.z };
      if (pa) { const a = at(pa.len - 36, 1.1), b = at(pa.len - 46, -1.2); this.stand8(this.car8('corolla').rig, a.x, a.z, a.h); this.stand8(this.car8('niro').rig, b.x, b.z, b.h); const y = at(pa.len - 42, -3.4); this.put('yoav', y.x, gy(y.x, y.z), y.z, ang(w.x - y.x, w.z - y.z), 'phone'); }
    } catch (e) { console.error(e); }
    // what stands in the strip
    const node = (x, s, ry) => { const p = fw(x, s), g = new T.Group(); g.position.set(p[0], gy(p[0], p[1]), p[1]); g.rotation.y = FO.h + (ry || 0); this.own(g); return g; };
    const BARK = 0x4f3b2a, ROCK = 0x6a665c, obs = OBS.map(q => ({ s: q[0], x0: q[1], x1: q[2], t: q[3], h: 0.5, snd: q[3] === 'solid' ? 'hit' : 'crash' }));
    for (const q of obs) { const mid = (q.x0 + q.x1) / 2, wd = q.x1 - q.x0, g = node(mid, q.s);
      if (q.t === 'jump') { this.cyl(0.27, wd + 1.4, BARK, 0, 0.02, 0, { rz: PI / 2, seg: 9, r2: 0.22, parent: g }); for (const x of [-wd * 0.3, wd * 0.22]) this.cyl(0.05, 0.5, BARK, x, 0.3, 0.1, { rx: 0.9, seg: 5, parent: g }); }
      else if (q.t === 'low') { this.cyl(0.2, wd + 2.6, BARK, 0, 1.34, 0, { rz: PI / 2 - 0.07, seg: 9, r2: 0.15, parent: g }); for (const sd of [-1, 1]) this.cyl(0.24, 1.6, BARK, sd * (wd / 2 + 0.5), 0, 0, { seg: 8, parent: g }); for (let i = 0; i < 5; i++) this.box(0.5, 0.36, 0.5, 0x3d5a2e, -wd * 0.4 + i * wd * 0.2, 1.52, (i % 2) * 0.2 - 0.1, { parent: g, shadow: false }); }
      else if (wd > 3.2) { for (let i = 0; i < 3; i++) this.box(1.3 + (i % 2) * 0.5, 0.8 + (i % 3) * 0.3, 1.1, ROCK, -wd / 2 + 0.75 + i * (wd - 1.5) / 2, -0.12, (i % 2) * 0.3 - 0.15, { ry: 0.3 + i * 0.7, rz: 0.08, parent: g }); }
      else { this.box(wd * 0.9, 1.25, 1.5, ROCK, 0, -0.15, 0, { ry: 0.4, rz: 0.06, parent: g }); this.box(wd * 0.5, 0.7, 0.9, ROCK, wd * 0.2, 0.9, 0.1, { ry: 1.1, parent: g }); } }
    const said = {}, bark = (id, who, key) => { if (said[id]) return; said[id] = 1; this.say(who, key, { bark: true }); };
    let R = null, B = null, part = 0, sparT = 0, env = null, fought = false;
    const C0 = fw(0, FO.len + 10), BND = { x0: C0[0] - 8, x1: C0[0] + 8, z0: C0[1] - 8.5, z1: C0[1] + 3.2 };
    const POS = { g: fw(-0.6, FO.len + 5.5), m1: fw(-0.8, FO.len + 10.5), e: fw(5.6, FO.len + 6.5), m2: fw(5.8, FO.len + 9.2) }, back = FO.h + PI;
    const PO = [[0.0, 0.34, 'jab', 'hurt'], [0.5, 0.36, 'boxBlock', 'cross'], [1.0, 0.42, 'hook', 'hurt'], [1.6, 0.34, 'slip', 'jab'], [2.1, 0.4, 'cross', 'boxBlock'], [2.7, 0.5, 'hurt', 'hook']];
    const spar = (a, b, tm) => { const u = tm % 3.3; let pa2 = 'box', pb = 'box', k = 1; for (const q of PO) if (u >= q[0] && u < q[0] + q[1]) { pa2 = q[2]; pb = q[3]; k = (u - q[0]) / q[1]; } const ra = this.rigs[a], rb = this.rigs[b]; if (ra && ra.c7) { ra.c7.pose = pa2; ra.c7.k = k; } if (rb && rb.c7) { rb.c7.pose = pb; rb.c7.k = k; } };
    const put2 = (id, p, h, pose, k) => this.put(id, p[0], gy(p[0], p[1]), p[1], h, pose, k);
    const laid = []; this.onLeave(() => { for (const g of laid) { g.rotation.x = 0; g.rotation.order = 'XYZ'; } });
    const done = () => { if (this.failing) return; this.cutLines(); if (env) { env.remove(); env = null; } if (B) { B.end(); B = null; } this.btns(null); S._fo9 = 0; this.cut(() => { if (run === this.run) this.go('n_shlomi'); }, 0.5); };

    /* ---- the envelope */
    const paper = () => { const cv = document.createElement('canvas'); cv.width = 720; cv.height = 460; const c = cv.getContext('2d'); c.fillStyle = '#e8dcc0'; c.fillRect(0, 0, 720, 460); c.strokeStyle = 'rgba(90,70,40,0.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(360, 250); c.lineTo(720, 0); c.stroke(); c.beginPath(); c.moveTo(0, 460); c.lineTo(300, 215); c.moveTo(720, 460); c.lineTo(420, 215); c.stroke();
      c.fillStyle = 'rgba(120,96,60,0.10)'; for (let i = 0; i < 60; i++) c.fillRect((i * 97) % 720, (i * 53) % 460, 34, 2); S.scorp9(c, 360, 236, 2.3, '#b3202a'); c.strokeStyle = '#b3202a'; c.lineWidth = 4; c.beginPath(); c.arc(360, 262, 124, 0, 7); c.stroke(); return cv; };
    const showEnv = () => { const $ = this.$; S.css9(); this.sfx('zipBag', { vol: 0.6 }); if ($) { env = document.createElement('div'); env.className = 'c9-env'; env.appendChild(paper()); ((this.H && this.H.stage) || $.root).appendChild(env); this.onLeave(() => { if (env) { env.remove(); env = null; } }); }
      this.btns([{ id: 'ok', label: 'c9_b_env', keys: ['KeyE', 'Enter'], fn: talk }], true); if (this.T.bot) this.at(0.7, talk); };
    const talk = () => { if (said.talk) return; said.talk = 1; if (env) { env.remove(); env = null; } this.btns(null); this.obj(null); this.cine(true); this.pose('gefen', 'idle'); const g = POS.g, e = [g[0] + 1.3, g[1] - 1.2];
      this.put('erez', e[0], gy(e[0], e[1]), e[1], ang(g[0] - e[0], g[1] - e[1]), 'idle'); this.put('gefen', g[0], gy(g[0], g[1]), g[1], ang(e[0] - g[0], e[1] - g[1]), 'idle');
      const y = gy(g[0], g[1]); this.cam([g[0] + 3.3, y + 1.7, g[1] + 2.6], [g[0] + 0.5, y + 1.45, g[1] - 0.6], 40); this.camTo([g[0] + 2.8, y + 1.65, g[1] + 2.2], [g[0] + 0.5, y + 1.45, g[1] - 0.6], 36, 6);
      this.lines([0.5, ['erez', 'c9_2_e1'], 0.4, ['gefen', 'c9_2_g1'], 0.9], done); };
    const search = () => { if (said.search) return; said.search = 1; this.btns(null); this.labelsOff(); const m = POS.m1, g = [m[0] + 0.9, m[1] + 0.2]; this.put('gefen', g[0], gy(g[0], g[1]), g[1], ang(m[0] - g[0], m[1] - g[1]), 'kneel'); this.sfx('robeRustle', { vol: 0.6 }); this.at(this.k(0.9), () => { if (run === this.run) showEnv(); }); };
    const after = () => { if (B) { B.end(); B = null; } fought = true; this.camFn = null; this.cine(false); this.music('st_tense', 0.3); this.obj('c9_n2', ['c9_o2d', 'c9_o2e', 'c9_o2f', 'c9_o2g']); 
      // the two men lie where they fell, laid along the slope (a body laid flat sinks into a hillside); Gefen goes down on a knee by the first one
      const lay = id => { const r = this.rigs[id]; if (!r) return null; const g = r.group, x = g.position.x, z = g.position.z, h = g.rotation.y, y0 = gy(x, z), y1 = gy(x - Math.sin(h) * 1.7, z - Math.cos(h) * 1.7); g.rotation.order = 'YXZ'; g.rotation.x = Math.atan2(y1 - y0, 1.7); g.position.y = y0 + 0.05; laid.push(g); if (r.c7) { r.c7.pose = 'fall'; r.c7.k = 1; } return [x - Math.sin(h) * 0.9, (y0 + y1) / 2, z - Math.cos(h) * 0.9]; };
      const r1 = this.rigs.scorp1, h1 = r1 ? r1.group.rotation.y : 0, m = lay('scorp1') || [POS.m1[0], gy(POS.m1[0], POS.m1[1]), POS.m1[1]]; lay('scorp2'); const y = m[1], dx = -Math.sin(h1), dz = -Math.cos(h1), nx = Math.cos(h1), nz = -Math.sin(h1);
      const gx = m[0] + nx * 0.85, gz = m[2] + nz * 0.85, ex = m[0] - nx * 1.7 + dx * 0.5, ez = m[2] - nz * 1.7 + dz * 0.5;
      this.put('gefen', gx, gy(gx, gz), gz, ang(m[0] - gx, m[2] - gz), 'kneel'); this.put('erez', ex, gy(ex, ez), ez, ang(m[0] - ex, m[2] - ez), 'idle');
      this.cam([m[0] + dx * 3.3 + nx * 2.5, y + 1.8, m[2] + dz * 3.3 + nz * 2.5], [m[0], y + 0.5, m[2]], 40); this.camTo([m[0] + dx * 2.8 + nx * 2.2, y + 1.55, m[2] + dz * 2.8 + nz * 2.2], [m[0], y + 0.5, m[2]], 36, 5); this.btns([{ id: 'srch', label: 'c9_b_search', keys: ['KeyE'], fn: search }], true); if (this.T.bot) this.at(0.6, search); };
    /* ---- the two fights: Gefen first, then the player is Erez */
    const round2 = () => { if (B) { B.end(); B = null; } part = 3; this.obj('c9_n2', ['c9_o2d', 'c9_o2e', 'c9_o2f']); this.toast2('c9_t_ctl', { n: this.nameOf('erez') }, '#ffc94a'); this.sfx('switchUp'); this.put('gefen', POS.g[0] - 2.5, gy(POS.g[0] - 2.5, POS.g[1] - 4), POS.g[1] - 4, ang(POS.e[0] - POS.g[0] + 2.5, POS.e[1] - POS.g[1] + 4), 'hurt', 0.35);
      const e = this.rigs.erez, m = this.rigs.scorp2, ex = e ? e.group.position.x : POS.e[0], ez = e ? e.group.position.z : POS.e[1], mx = m ? m.group.position.x : POS.m2[0], mz = m ? m.group.position.z : POS.m2[1];
      B = this.brawl({ hero: 'erez', x: ex, z: ez, h: ang(mx - ex, mz - ez), hp: 100, ground: gy, help: false, bounds: { x0: C0[0] - 8, x1: C0[0] + 8, z0: C0[1] - 3, z1: C0[1] + 10.5 }, foes: [{ id: 'scorp2', kind: 'quick', x: mx, z: mz, hp: 62 }], onWin: () => { if (run === this.run) this.at(this.k(0.9), after); } }); this.winFn = () => { if (B) B.win(); }; };
    const fight = () => { if (run !== this.run) return; part = 2; S._fo9 = 1; R = null; this.camFn = null; this.chipDel('gap'); this.chipDel('st'); this.labelsOff(); this.cine(false); this.fadeIn(0.4); this.music('st_fight', 0.85); this.obj('c9_n2', ['c9_o2d', 'c9_o2e']);
      put2('erez', POS.e, FO.h, 'box'); put2('scorp2', POS.m2, back, 'box');
      B = this.brawl({ hero: 'gefen', x: POS.g[0], z: POS.g[1], h: FO.h, hp: 100, ground: gy, bounds: BND, foes: [{ id: 'scorp1', kind: 'thug', x: POS.m1[0], z: POS.m1[1], hp: 66 }], onWin: () => { if (run === this.run) this.at(this.k(0.7), round2); } }); this.winFn = () => { if (B) B.win(); }; };

    /* ---- the run */
    const begin = () => {
      part = 1; const cam = { x: 0, y: 0, on: false }, jmp = s => { for (const q of obs) if (q.t === 'jump' && Math.abs(q.s - s) < 1.5) return (1 - Math.abs(q.s - s) / 1.5) * 0.85; return 0; };
      const side = (id, x, s, pose) => { const r = this.rigs[id]; if (!r) return; const p = fw(x, s), j = jmp(s); r.group.position.set(p[0], gy(p[0], p[1]) + j, p[1]); r.group.rotation.y = FO.h; if (r.c7) { r.c7.pose = j > 0.05 ? 'jump' : pose; r.c7.k = 1; } r.group.visible = true; };
      put2('scorp2', fw(0, 17), FO.h, 'run'); put2('erez', fw(-1.2, -3), FO.h, 'run');
      R = this.runner({ hero: 'gefen', target: 'scorp1', gapKey: 'c9_c_run', len: FO.len, w: FO.w, speed: 7.3, gap: 14, obs, retry: () => this.go('n_forest'), onStumble: () => bark('st', 'erez', 'c9_2_e5'),
        tick: (dt, r) => { const hg = this.rigs.gefen && this.rigs.gefen.group, tg = this.rigs.scorp1 && this.rigs.scorp1.group;
          if (hg) { const p = fw(hg.position.x, hg.position.z); hg.position.set(p[0], gy(p[0], p[1]) + hg.position.y, p[1]); hg.rotation.y += FO.h; }
          if (tg) { const p = fw(tg.position.x, tg.position.z); tg.position.set(p[0], gy(p[0], p[1]) + tg.position.y, p[1]); tg.rotation.y = FO.h; }
          side('scorp2', r.tx * 0.9, r.s + r.gap + 2.7, 'run'); side('erez', r.x * 0.5 - 1.1, r.s - 3.3, r.v < 0.6 ? 'idle' : 'run'); if (r.s > 8) bark('run', 'erez', 'c9_2_e5'); },
        onEnd: () => { this.cut(fight, 0.3); } });
      this.camFn = (dt, c) => { const k = cam.on ? 1 - Math.exp(-6 * dt) : 1; cam.x = lerp(cam.x, R.x * 0.7, k); const p = fw(cam.x, R.s - 4.8), l = fw(cam.x * 0.8 + R.tx * 0.12, R.s + 5), hp = fw(R.x, R.s), yh = gy(hp[0], hp[1]); cam.y = cam.on ? lerp(cam.y, Math.max(gy(p[0], p[1]) + 2.0, yh + 2.45), k) : Math.max(gy(p[0], p[1]) + 2.0, yh + 2.45); cam.on = true; this.putCam(c, [p[0], cam.y, p[1]], [l[0], gy(l[0], l[1]) + 1.2 + R.y * 0.3, l[1]], 62); };
      this.obj('c9_n2', ['c9_o2d']); this.winFn = () => { if (R) R.s = FO.len; };
    };
    this.sceneTick = dt => { this.rigsTick(dt); if (R && part === 1) R.tick(dt); if (B) B.tick(dt); sparT += dt; if (part === 2) spar('erez', 'scorp2', sparT); this.movesTick(dt); this.heldTick8(); };
    this.fadeIn(0.6); this.music('il_chase', 0.7); this.amb8(0.3, { wind: 0.5, birds: 0.4 });
    if (S._fo9 === 1) { put2('gefen', POS.g, FO.h, 'box'); put2('scorp1', POS.m1, back, 'box'); fight(); } else begin();
    this.info = () => ({ m: 2, part, run: R ? R.info() : null, B: B ? { hp: Math.round(B.h.hp), foes: B.F.map(f => Math.round(f.hp)) } : null, fought, env: !!env, said: Object.keys(said) });
    S._obs9 = obs; this.onLeave(() => { S._obs9 = null; });
    this.test = { get R() { return R; }, get B() { return B; }, fight, round2, after, search, talk, done };
  });

  /* ============================================================================================ 16:45, the estate on the Carmel */
  // An invented house on an invented plot high on the ridge (no address, no real building): a terrace, the pool, a board by the water, and far
  // below it the bay, the port and the hills across. The terrace is a set of its own; the same set serves mission 7.
  const bayView = function () {
    return this.tex(2048, 512, (c, w, h) => { const H0 = h * 0.38; let s = 9; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
      let g = c.createLinearGradient(0, 0, 0, H0); g.addColorStop(0, '#7fa9cf'); g.addColorStop(0.55, '#c7d3d2'); g.addColorStop(1, '#f1d9b0'); c.fillStyle = g; c.fillRect(0, 0, w, H0);
      c.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 9; i++) { const x = rn() * w, y = 30 + rn() * 90; c.beginPath(); c.ellipse(x, y, 90 + rn() * 120, 9 + rn() * 9, 0, 0, 7); c.fill(); }
      // the hills across the bay, the far shore
      c.fillStyle = '#93a3b4'; c.beginPath(); c.moveTo(0, H0); for (let x = 0; x <= w; x += 32) c.lineTo(x, H0 - 10 - Math.sin(x * 0.004) * 7 - Math.sin(x * 0.013 + 1) * 4 - (x > w * 0.55 ? (x - w * 0.55) * 0.012 : 0)); c.lineTo(w, H0); c.closePath(); c.fill();
      c.fillStyle = '#b9c2c4'; c.fillRect(0, H0 - 3, w, 4); for (let i = 0; i < 120; i++) { c.fillStyle = i % 3 ? '#e4e0d6' : '#cfd3d2'; c.fillRect(rn() * w, H0 - 4 + rn() * 3, 5 + rn() * 9, 2); }
      // the bay
      g = c.createLinearGradient(0, H0, 0, h * 0.52); g.addColorStop(0, '#8fb9cf'); g.addColorStop(1, '#3f7fa6'); c.fillStyle = g; c.fillRect(0, H0, w, h * 0.52 - H0);
      c.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 260; i++) c.fillRect(rn() * w, H0 + 3 + rn() * (h * 0.13), 6 + rn() * 16, 1.2);
      for (let i = 0; i < 7; i++) { const x = 180 + rn() * (w - 360), y = H0 + 12 + rn() * 34; c.fillStyle = '#2d3640'; c.fillRect(x, y, 46, 4); c.fillStyle = '#b4472f'; c.fillRect(x + 4, y - 3, 30, 3); c.fillStyle = '#e8e6e0'; c.fillRect(x + 36, y - 6, 7, 6); }
      // the port: the breakwater, the quays, cranes, stacks of containers
      const P0 = h * 0.5; c.fillStyle = '#8f8a80'; c.fillRect(w * 0.2, P0 - 5, w * 0.62, 3); c.fillStyle = '#7d8086'; c.fillRect(w * 0.16, P0, w * 0.7, 16);
      const CC = ['#b5402e', '#2f6f9a', '#d9a13a', '#3d7f58', '#d7d3c8', '#7a3f8a']; for (let i = 0; i < 420; i++) { c.fillStyle = CC[(rn() * 6) | 0]; c.fillRect(w * 0.17 + rn() * w * 0.66, P0 + 2 + ((rn() * 4) | 0) * 3, 9, 2.6); }
      for (let i = 0; i < 11; i++) { const x = w * 0.2 + i * w * 0.058 + rn() * 20; c.strokeStyle = i % 2 ? '#c23b2e' : '#2b4a78'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, P0 + 2); c.lineTo(x, P0 - 30); c.moveTo(x + 12, P0 + 2); c.lineTo(x + 12, P0 - 30); c.moveTo(x - 14, P0 - 29); c.lineTo(x + 34, P0 - 29); c.moveTo(x + 6, P0 - 38); c.lineTo(x + 34, P0 - 29); c.moveTo(x + 6, P0 - 38); c.lineTo(x - 14, P0 - 29); c.stroke(); }
      for (const x of [w * 0.3, w * 0.52, w * 0.7]) { c.fillStyle = '#26303c'; c.fillRect(x, P0 - 9, 150, 8); c.fillStyle = '#9c3a2a'; c.fillRect(x + 4, P0 - 2, 142, 3); c.fillStyle = '#e9e6de'; c.fillRect(x + 118, P0 - 20, 22, 11); }
      // the town below, climbing toward us
      c.fillStyle = '#a9a595'; c.fillRect(0, P0 + 16, w, h - P0 - 16);
      for (let i = 0; i < 1500; i++) { const y = P0 + 14 + rn() * rn() * (h - P0 - 14), k = 0.5 + (y - P0) / (h - P0) * 2.2, x = rn() * w; c.fillStyle = ['#ece7da', '#ddd5c4', '#c9bca4', '#f4f0e6', '#b9b3a4'][(rn() * 5) | 0]; c.fillRect(x, y, 8 * k, 5 * k); c.fillStyle = 'rgba(40,46,56,0.35)'; c.fillRect(x + 1, y + 1.4 * k, 6 * k, 0.9 * k); }
      for (let i = 0; i < 380; i++) { const y = P0 + 22 + rn() * (h - P0 - 22), k = 0.5 + (y - P0) / (h - P0) * 2.2; c.fillStyle = i % 2 ? '#48663f' : '#5d7a4a'; c.beginPath(); c.ellipse(rn() * w, y, 7 * k, 4 * k, 0, 0, 7); c.fill(); }
      g = c.createLinearGradient(0, H0 - 30, 0, h); g.addColorStop(0, 'rgba(244,222,184,0.55)'); g.addColorStop(0.25, 'rgba(244,222,184,0.22)'); g.addColorStop(1, 'rgba(244,222,184,0)'); c.fillStyle = g; c.fillRect(0, H0 - 30, w, h - H0 + 30); });
  };
  function terrace9() {
    const T = this.H.T; this.useRoom({ bg: 0xbfd0dc, fog: [0xe9d4b0, 140, 520], amb: 0.62, sun: 1.05, sunC: 0xffe2b4, sky: 0xdfe8f2, gnd: 0x9a8a70, grade: 0.3, exposure: 0.9, bloomTh: 0.94 });
    if (this.roomL && this.roomL.sun) this.roomL.sun.position.set(-7, 6, -4);
    const b = (w, h, d, c, x, y, z, o) => this.box(w, h, d, c, x, y, z, o);
    // the stone floor (its joints drawn), the pool with its rim and steps
    const tile = this.tex(256, 256, (c, w, h) => { c.fillStyle = '#cdbd9a'; c.fillRect(0, 0, w, h); let s = 3; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(' + (150 + rn() * 70 | 0) + ',' + (135 + rn() * 60 | 0) + ',' + (100 + rn() * 50 | 0) + ',0.16)'; c.fillRect(rn() * w, rn() * h, 3 + rn() * 9, 2 + rn() * 4); } c.strokeStyle = 'rgba(90,78,58,0.55)'; c.lineWidth = 3; c.strokeRect(0, 0, w, h); c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke(); });
    tile.wrapS = tile.wrapT = T.RepeatWrapping; tile.repeat.set(14, 9); const fm = this.mat(0xffffff, { rough: 0.9 }); fm.map = tile; b(34, 0.2, 22, 0xffffff, 0, -0.2, 0, { mat: fm, shadow: false });
    b(9.8, 0.1, 5.2, 0xefe6d2, -6.2, -0.08, -2.2, { shadow: false }); b(9, 0.07, 4.4, 0x1c9cc0, -6.2, -0.04, -2.2, { rough: 0.12, emissive: 0x0f6f92, glow: 0.4, shadow: false });
    for (let i = 0; i < 3; i++) b(1.6, 0.05, 0.34, 0x7fd0e2, -2.6 + i * 0.001, -0.03 + i * 0.004, -3.9 + i * 0.36, { rough: 0.2, shadow: false });
    // the house: sandstone, tall dark glass, a wooden pergola, bougainvillea
    b(20, 6.6, 0.5, 0xdccdb0, 4, 0, 9.2); b(20.6, 0.34, 1.8, 0xcbbb9c, 4, 6.6, 8.8); for (let i = 0; i < 4; i++) { b(2.5, 3.1, 0.12, 0x16222c, -2.6 + i * 4.2, 0.15, 8.9, { rough: 0.15, emissive: 0x2b4a60, glow: 0.22 }); b(2.8, 0.14, 0.34, 0x7a5c3c, -2.6 + i * 4.2, 3.3, 8.86); }
    for (let i = 0; i < 6; i++) b(0.16, 0.2, 5.4, 0x6f5236, -4.6 + i * 3.4, 3.7, 6.2); for (const x of [-4.6, 12.4]) b(0.22, 3.7, 0.22, 0x6f5236, x, 0, 3.6);
    for (let i = 0; i < 16; i++) b(0.7 + (i % 3) * 0.3, 0.5, 0.5, i % 4 ? 0xc0397a : 0xd95a9a, 11.2 + (i % 4) * 0.5, 2.6 + ((i / 4) | 0) * 0.42, 8.7 - (i % 3) * 0.2, { shadow: false, ry: i });
    // the edge of the terrace: glass and steel, then the drop; hedges and cypresses at the sides
    for (let i = -8; i <= 8; i++) { b(1.9, 1.0, 0.03, 0xbfe3ee, i * 2, 0.05, -10.6, { alpha: 0.22, rough: 0.08, shadow: false }); b(0.06, 1.1, 0.06, 0x8f959c, i * 2 - 1, 0, -10.6); } b(34, 0.05, 0.09, 0x8f959c, 0, 1.08, -10.6);
    for (const x of [-16.4, 16.4]) { b(1.1, 1.5, 20, 0x2f5a34, x, 0, 0); for (let i = 0; i < 5; i++) { this.cyl(0.62, 5.4 + (i % 2) * 0.8, 0x26492c, x, 0, -8 + i * 4.2, { seg: 7, r2: 0.05 }); } }
    for (const [x, z] of [[-11.2, 5.2], [13.6, -1.5], [-13.6, -7.2], [9.6, 6.8]]) { this.cyl(0.42, 0.62, 0xb9683f, x, 0, z, { seg: 10, r2: 0.5 }); b(0.9, 0.7, 0.9, 0x3f7a3f, x, 0.56, z, { ry: 0.6, shadow: false }); }
    // the view
    const vw = this.pic(360, 90, bayView.call(this), 0, 2.4 + 0.38 * 90 - 45, -150); vw.material.fog = false; this.lamp(0xffe0b0, 0.35, 30, 1.6, 4, -1.5);
    // the table by the pool: the board with its points and checkers, two chairs, the parasol, glasses, the telephone lying on the table
    b(1.0, 0.05, 1.0, 0x5a4332, 1.6, 0.7, -1.2); this.cyl(0.06, 0.7, 0x2b2622, 1.6, 0, -1.2); b(0.62, 0.035, 0.5, 0x6b4a2c, 1.6, 0.75, -1.2); b(0.56, 0.01, 0.44, 0xd9c8a0, 1.6, 0.785, -1.2); b(0.03, 0.02, 0.44, 0x3a2a1c, 1.6, 0.79, -1.2);
    for (let i = 0; i < 12; i++) { const sd = i < 6 ? -1 : 1, k = i % 6; b(0.035, 0.012, 0.16, k % 2 ? 0x7a1f24 : 0x22252a, 1.6 + sd * (0.06 + k * 0.042), 0.792, -1.2 + ((i % 2) ? 0.13 : -0.13), { shadow: false }); }
    for (let i = 0; i < 8; i++) this.cyl(0.017, 0.012, i % 2 ? 0xf2efe6 : 0x1b1b1d, 1.42 + (i % 4) * 0.045, 0.795 + ((i / 4) | 0) * 0.012, -1.33 + (i % 3) * 0.04, { seg: 10 });
    for (const [x, ry] of [[0.75, PI / 2], [2.45, -PI / 2]]) { b(0.5, 0.06, 0.5, 0xf2ece0, x, 0.44, -1.2); b(0.06, 0.5, 0.5, 0xf2ece0, x + (ry > 0 ? -0.24 : 0.24), 0.5, -1.2); for (const dz of [-0.2, 0.2]) for (const dx of [-0.2, 0.2]) this.cyl(0.02, 0.44, 0x8a8f96, x + dx, 0, -1.2 + dz, { seg: 6 }); }
    this.cyl(0.03, 2.5, 0xd9d6cf, 2.3, 0, -2.4, { seg: 8 }); this.cyl(1.7, 0.34, 0xb3202a, 2.3, 2.42, -2.4, { r2: 0.06, seg: 12 });
    const ph = b(0.07, 0.012, 0.15, 0x101216, 1.86, 0.776, -0.98, { ry: 0.5, emissive: 0x2c5a96, glow: 0.2 });
    for (const [x, z] of [[1.3, -0.86], [1.9, -1.52]]) this.cyl(0.03, 0.1, 0xd9a040, x, 0.775, z, { seg: 8, alpha: 0.7 });
    // palms, loungers with towels, a cart with bottles
    for (const [x, z, hh] of [[-12.6, 4.5, 5.6], [10.5, -7.6, 4.8], [14.2, 3, 6], [-10.2, -8.4, 4.4]]) { this.cyl(0.18, hh, 0x7a6650, x, 0, z, { seg: 7, r2: 0.12 }); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b(0.36, 0.05, 2.7, 0x2f6a35, x + Math.sin(a) * 1.15, hh - 0.25, z + Math.cos(a) * 1.15, { ry: a, rx: 0.42, shadow: false }); } }
    for (const z of [-5.4, -3.2, 1.6]) { b(0.72, 0.26, 1.9, 0xf7f3ea, -11.6, 0, z); b(0.72, 0.06, 0.7, 0xf7f3ea, -11.6, 0.32, z + 1.05, { rx: -0.6 }); b(0.6, 0.03, 1.0, z > 0 ? 0xb3202a : 0x1d6f8a, -11.6, 0.27, z - 0.3, { shadow: false }); }
    b(0.9, 0.04, 0.5, 0x8a8f96, 5.2, 0.8, -3.6); b(0.9, 0.04, 0.5, 0x8a8f96, 5.2, 0.35, -3.6); for (const dx of [-0.42, 0.42]) for (const dz of [-0.22, 0.22]) this.cyl(0.018, 0.84, 0x8a8f96, 5.2 + dx, 0, -3.6 + dz, { seg: 6 }); for (let i = 0; i < 5; i++) this.cyl(0.035, 0.26, [0x2f6f3a, 0x7a3a1c, 0xd9d2c0, 0x1c3a5a, 0x8a1f24][i], 4.9 + i * 0.15, 0.84, -3.6 + (i % 2) * 0.1, { seg: 8, r2: 0.016 });
    return { phone: ph };
  }
  S.terrace9 = terrace9;
  // a seat at the board: the body sits on the chair and its hands work on the board
  const chair9 = (r, on) => { if (!r) return; if (on) { r.base = 'sitLow'; r.seatY = 0.47; r.surfY = 0.8; r.surfZ = 0.52; } else { r.base = undefined; r.seatY = undefined; r.surfY = undefined; r.surfZ = undefined; r.reach = undefined; } };
  def9('n_shlomi', { at: [NEHO.x, NEHO.z], preset: 'noon' }, function () {
    const run = this.run; this.skipFn = null; this.cine(true); this.rollOff8(); this.dropRigs(); this.clearProps(); const SET = terrace9.call(this); let end = false, tm = 0, mode = 'play', spk = 0;
    const sh = this.put('shlomi', 0.78, 0, -1.2, PI / 2, 'sitLow', 0.9), man = this.put('scorp3', 2.42, 0, -1.2, -PI / 2, 'sitLow', 0.8); chair9(sh, true); chair9(man, true); this.onLeave(() => { chair9(sh, false); chair9(man, false); });
    this.put('scorp4', -1.8, 0, 5.2, PI + 0.5, 'guard'); this.put('scorpH5', 7.4, 0, 4.6, PI - 0.7, 'guard'); this.put('scorp6', -8.6, 0, 6.4, PI - 0.2, 'idle');
    // the game goes on by itself: one rattles and throws, moves two checkers, then the other. When Shlomi talks he talks with his hands
    const turn = 5.2, play = (r, mine) => { if (!r || !r.c7) return; const u = ((tm + (mine ? 0 : turn)) % (turn * 2)); if (u < 1.5) { r.c7.pose = 'dice'; r.c7.k = u / 1.5; } else if (u < 3.0) { r.c7.pose = 'board'; r.c7.k = (u - 1.5) / 1.5; } else if (u < 4.4) { r.c7.pose = 'board'; r.c7.k = (u - 3.0) / 1.4; } else { r.c7.pose = 'sitLow'; r.c7.k = 0.9; } };
    const TG = S._tg9 || {}, pic = this.tex(256, 160, (c, w, h) => { c.fillStyle = '#1b1e24'; c.fillRect(0, 0, w, h); if (TG.home) c.drawImage(TG.home, 0, 0, w, h); else { c.fillStyle = '#39424e'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd24a'; c.font = '600 16px monospace'; c.fillText('KATZIR · T-01', 12, 150); } });
    const card = this.pic(0.2, 0.125, pic, 1.5, 0.802, -0.84, { rx: -PI / 2, lit: false }); card.rotation.z = 0.4;
    this.sceneTick = dt => { tm += dt; this.rigsTick(dt); this.movesTick(dt); if (mode === 'play') { play(sh, true); play(man, false); } else { play(man, false); if (sh && sh.c7) { if (mode === 'talk') { sh.c7.pose = 'talk'; sh.c7.k = 0.85; } else if (mode === 'look') { sh.c7.pose = 'sitLow'; sh.c7.k = 1.25; } else { sh.c7.pose = 'sitLow'; sh.c7.k = 0.55; } } }
      if (spk > 0) { try { SET.phone.material.emissiveIntensity = 0.7 + Math.sin(tm * 9) * 0.3; } catch (e) {} } };
    const next = () => { if (end || run !== this.run) return; end = true; this.cutLines(); this.phone(null); this.cut(() => { if (run === this.run) this.go('n_friday'); }, 0.5); };
    const vic = on => { spk = on ? 1 : 0; try { if (!on) SET.phone.material.emissiveIntensity = 0.2; this.phone(on ? (c, w, h) => { c.fillStyle = '#0d1016'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8b45a'; c.font = '700 ' + Math.round(h * 0.085) + 'px sans-serif'; c.textAlign = 'center'; c.fillText('VICTOR BEN DAVID', w / 2, h * 0.46); c.fillStyle = '#7dffb0'; c.font = '600 ' + Math.round(h * 0.07) + 'px sans-serif'; c.fillText('\u25cf ' + t('c9_ph_on'), w / 2, h * 0.66); } : null, on ? t('c9_ph_v') : ''); } catch (e) {} };
    this.onLeave(() => { try { this.phone(null); } catch (e) {} });
    this.fadeIn(0.9); this.music('il_club', 0.35); this.amb8(0.2, { wind: 0.3, birds: 0.2 }); this.cap9(t('c9_cap_est'), '16:45', 5); this.sfx('glassClink', { vol: 0.4 });
    this.cam([8.6, 3.3, 6.2], [0.4, 1.0, -3.2], 40); this.camTo([5.6, 2.2, 2.9], [1.2, 0.95, -1.6], 34, 6.5);
    this.lines([3.2, () => { this.sfx('phoneRing', { vol: 0.7 }); spk = 1; }, 1.3, () => { this.sfx('phoneRing', { vol: 0.7 }); this.cam([3.5, 1.3, -2.75], [0.85, 1.02, -1.2], 30); this.camTo([3.25, 1.27, -2.55], [0.85, 1.02, -1.2], 27, 9); mode = 'wait'; }, 0.9,
      () => { this.sfx('click'); vic(true); }, 0.3, ['victor', 'c9_2_v1', { radio: true }], 0.2, () => { mode = 'talk'; this.cap9(t('c9_cap_shl'), t('c9_cap_shlS'), 4); }, ['shlomi', 'c9_2_s1'], () => { mode = 'wait'; }, 0.3, ['victor', this.rico9() ? 'c9_2_v2x' : 'c9_2_v2', { radio: true }], 0.8,
      () => { vic(false); this.sfx('phoneHangup', { vol: 0.7 }); mode = 'look'; this.cam([1.78, 1.52, -0.5], [1.5, 0.8, -0.86], 30); this.camTo([1.72, 1.24, -0.58], [1.5, 0.8, -0.85], 22, 3.2); }, 2.3,
      () => { this.cam([3.3, 1.25, -2.35], [0.85, 1.06, -1.2], 25); mode = 'talk'; }, ['shlomi', 'c9_2_s2'], () => { mode = 'wait'; }, 1.1], next);
    this.skipFn = next; this.winFn = next; this.info = () => ({ m: 2, shlomi: 1, rico: !!this.rico9(), end, mode });
  });
})();
