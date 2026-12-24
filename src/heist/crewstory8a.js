/* Chapter 8 "BACK HOME", the offer and missions 1 and 2 (src/heist/crewstory8a.js). Mixed into HCrewStory7 (=== HCrewStory8).
   h_open    THE OFFER: Gefen sits down opposite Sunny at the base; she puts the phone on the crate and starts a video call.
             VICTOR BEN-DAVID (invented) in his study: "In Israel."
   h_gather  ONE MORE NIGHT IN AMERICA: Gefen tells the crew, then the night drive through Beverly Hills up the canyon road
   h_estate  the estate on the hilltop (an invented place on the map's own canyon road): what was stolen, who holds it;
             the Black Crown rams the gate; Victor has to be kept alive and walked to the car
   h_night   down the canyon and through the streets of Beverly Hills with the Black Crown behind
   h_lax     THE FLIGHT HOME: the apron at 06:45, the notice before boarding (nothing starts without "Board the plane")
   h_flight  the cabin, the map of Israel is built, the coast of Tel Aviv, the title
   Beverly Hills here is the LA map's own flat grid north of Century City and the canyon road that climbs out of it. */
(function () {
  'use strict';
  const S = window.HCrewStory7; if (!S || !S.def8 || !window.C7_TEXT) return;
  const { clamp, lerp } = S, PI = Math.PI, hyp = Math.hypot, def8 = S.def8, SEVEN = S.SEVEN8, PL = S.PL8;
  const ang = (dx, dz) => Math.atan2(dx, dz), ease = k => k * k * (3 - 2 * k);

  C7_TEXT({
    c8_p0: ['בסיס החבורה · לוס אנג׳לס', "The crew's base · Los Angeles"],
    c8_o_name: ['ויקטור בן־דוד', 'Victor Ben-David'], c8_o_dial: ['מחייג…', 'Calling…'], c8_o_live: ['שיחת וידאו', 'Video call'],
    // mission 1: objectives, marks, hints
    c8_o1: ['עוד לילה אחד באמריקה', 'One more night in America'], c8_o1a: ['לנסוע לאחוזה של ויקטור בבוורלי הילס', "Drive to Victor's estate in Beverly Hills"],
    c8_o1b: ['להדוף את הכתר השחור ולשמור על ויקטור', 'Hold off the Black Crown and keep Victor alive'], c8_o1c: ['להישאר ליד ויקטור וללוות אותו אל הרכב', 'Stay close to Victor and walk him to the car'],
    c8_o1d: ['להיכנס לרכב ולצאת מהאחוזה', 'Get in the car and leave the estate'], c8_o1e: ['לנער את הרודפים ברחובות בוורלי הילס', 'Shake the pursuers in the streets of Beverly Hills'], c8_o1f: ['להגיע לנקודת המפגש', 'Reach the meeting point'],
    c8_m_bh: ['בוורלי הילס', 'BEVERLY HILLS'], c8_m_estate: ['האחוזה של ויקטור', "Victor's estate"], c8_m_meet: ['נקודת המפגש', 'Meeting point'], c8_m_victor: ['ויקטור', 'VICTOR'], c8_m_car: ['הרכב', 'THE CAR'],
    c8_g_victor: ['ויקטור', 'Victor'], c8_u_car: ['לרכב, יוצאים מפה', 'To the car, we are leaving'], c8_heat: ['הכתר השחור', 'THE BLACK CROWN'],
    c8_f_victor: ['ויקטור נפגע', 'Victor was hit'], c8_f_victorS: ['הוא חייב לצאת מהאחוזה חי.', 'He has to leave the estate alive.'],
    c8_h_estate: ['אויב שרואה את ויקטור מוריד לו את המד. כשהוא זז, הוא זז רק כשאתה לידו.', 'An enemy who can see Victor drains his meter. When he moves, he moves only while you are near him.'],
    c8_t_breach: ['השער נפרץ', 'The gate is breached'], c8_t_m1: ['ויקטור בחוץ. מחר טסים.', 'Victor is out. Tomorrow we fly.'], c8_t_wait: ['ויקטור מחכה לך', 'Victor is waiting for you'],
    // bridge lines of mission 1 (said over play)
    c8_1_y0: ['אנחנו לפניכם. תעלו אחרינו בכביש של ההר.', 'We are ahead of you. Follow us up the hill road.'],
    c8_1_n2: ['בוורלי הילס. פה אפילו הפחים נראים יקרים.', 'Beverly Hills. Even the trash cans look expensive here.'],
    c8_1_i2: ['מה אומרים למיליונר? שלום? ערב טוב?', 'What do you say to a millionaire? Hello? Good evening?'], c8_1_e3: ['אומרים לו כמה.', 'You tell him how much.'],
    c8_1_y2: ['אנחנו בחוץ עם הרכבים! יש פה ג׳יפים שחורים בכל הרחוב!', 'We are outside with the cars! Black jeeps all over the street!'],
    c8_1_g3: ['נהוראי, אתה עם יואב. ויקטור, אתה איתי.', 'Nehorai, you ride with Yoav. Victor, you are with me.'],
    c8_1_y3: ['נקי מאחוריכם. תמשיכו ישר, אנחנו מחכים בפינה.', 'Clear behind you. Keep going straight, we are waiting at the corner.'],
    // mission 2
    c8_o2: ['טיסה הביתה', 'The flight home'], c8_o2a: ['לגשת אל המטוס', 'Walk to the plane'], c8_m_jet: ['המטוס', 'THE PLANE'], c8_m_sunny: ['סאני', 'SUNNY'],
    c8_b_board: ['[E] — לעלות למטוס', '[E] — Board the plane'], c8_b_boardT: ['לעלות למטוס', 'Board the plane'],
    c8_h_lax: ['WASD הליכה · Shift ריצה · E ליד המדרגות', 'WASD walk · Shift run · E by the stairs'], c8_h_laxT: ['הג׳ויסטיק להליכה · הכפתור מופיע ליד המדרגות', 'Stick to walk · the button appears by the stairs'],
    c8_t_kept: ['לוס אנג׳לס נשמרה: {c} · {n} רכבים · {b} עסקים', 'Los Angeles is saved: {c} · {n} vehicles · {b} businesses'],
    c8_2_y1: ['תעירו אותי כשרואים את הים.', 'Wake me when you can see the sea.'], c8_2_i1: ['אתה מסמן את הקלפים.', 'You are marking the cards.'], c8_2_h1: ['שקט, אני בשיר.', 'Quiet, I am in the middle of a song.'],
    c8_2_g2: ['תסתכלו למטה. זה החוף שלנו.', 'Look down. That is our coast.']
  });

  /* ============================================================================================ what the scenes share */
  const EST = { x: -1733, z: -2017 };   // the hilltop: a node of the map's own canyon road
  const CANYON = [[-1719, -1660], [-1696, -1682], [-1690, -1728], [-1683, -1781], [-1678, -1835], [-1679, -1885], [-1688, -1932], [-1708, -1976], [-1733, -2017]];
  S.EST8 = EST;

  Object.assign(S, {
    // a video call's frame round the picture (the phone on the crate, seen full screen): a caption, a clock that runs, the caller's own picture
    call8(on, o) {
      if (this._call) { this._call.remove(); this._call = null; } if (!on || !this.$) return; o = o || {};
      const d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:14px 74px;border:16px solid #0a0b0e;border-radius:54px;box-shadow:0 0 0 400px #050608, inset 0 0 90px rgba(0,0,0,.7);pointer-events:none;';
      d.innerHTML = `<div style="position:absolute;top:46px;left:30px;font:700 17px system-ui;color:#7dffb0;text-shadow:0 1px 3px #000">● <span>0:00</span></div><div dir="auto" style="position:absolute;top:46px;right:30px;font:600 16px system-ui;color:#dfe4ea;text-shadow:0 1px 3px #000">${t('c8_o_call')}</div>`;
      if (o.pip) { const c = document.createElement('canvas'); c.width = 150; c.height = 188; try { c.getContext('2d').drawImage(o.pip, 0, 0, 150, 188); } catch (e) {} c.style.cssText = 'position:absolute;right:26px;bottom:52px;width:120px;height:150px;border-radius:14px;border:2px solid rgba(255,255,255,.55);box-shadow:0 6px 20px rgba(0,0,0,.6)'; d.appendChild(c); }
      this.$.root.insertBefore(d, this.$.root.firstChild); this._call = d; this._callT = d.querySelector('span'); this.onLeave(() => { if (this._call === d) { d.remove(); this._call = null; } });
    },
    // a still of the scene as it stands, from any point (a phone's screen, the caller's own small picture)
    photo8(w, h, p, l, fov) {
      const H = this.H, T3 = H.T, R = H.renderer, cv = document.createElement('canvas'); cv.width = w; cv.height = h; if (!R || !this.scene) return cv;
      const cam = new T3.PerspectiveCamera(fov || 30, w / h, 0.05, 300); cam.position.set(p[0], p[1], p[2]); cam.lookAt(l[0], l[1], l[2]);
      const rt = new T3.WebGLRenderTarget(w, h, { depthBuffer: true }); rt.texture.encoding = T3.sRGBEncoding; const prev = R.getRenderTarget(), buf = new Uint8Array(w * h * 4);
      try { R.setRenderTarget(rt); R.clear(); R.render(this.scene, cam); R.readRenderTargetPixels(rt, 0, 0, w, h, buf); } catch (e) { console.error(e); } R.setRenderTarget(prev);
      try { const c = cv.getContext('2d'), img = c.createImageData(w, h); for (let y = 0; y < h; y++) img.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255; c.putImageData(img, 0, 0); } catch (e) { console.error(e); }
      rt.dispose(); return cv;
    },
    // a cigar in place of the kit's cigarette (the same hand prop, so the smoking pose carries it)
    cigar8(id) {
      const r = this.rig(id); if (!r) return null; let cg = null; try { cg = r.cig; } catch (e) { cg = null; } if (!cg) return null; const T3 = this.H.T;
      if (!cg.userData.cigar) {
        cg.userData.cigar = 1; for (const m of cg.children) m.visible = false;
        const b = new T3.Mesh(new T3.CylinderGeometry(0.0098, 0.0088, 0.104, 9), this.mat(0x4a2b17, { rough: 0.9 })); b.position.y = 0.03;
        const band = new T3.Mesh(new T3.CylinderGeometry(0.0104, 0.0104, 0.011, 9), this.mat(0xd8b45a, { rough: 0.4, metal: 0.6 })); band.position.y = 0.004;
        const tm = new T3.MeshBasicMaterial({ color: 0xff6a1a }); tm.color.multiplyScalar(2.4); const tip = new T3.Mesh(new T3.CylinderGeometry(0.0092, 0.0092, 0.005, 9), tm); tip.position.y = 0.0845;
        cg.add(b, band, tip);
      }
      cg.visible = true; return cg;
    },
    // VICTOR'S STUDY (invented): the other end of the call. It stands far outside the base's walls, in the same scene; he sits at x = X facing +z
    study8(X) {
      const G = this.geo(), M = this.geo({ metal: 0.5, rough: 0.35 });
      G.box(7, 0.1, 6.4, 0x24160f, X, -0.1, 0).box(7, 3.6, 0.2, 0x1b1a1f, X, 0, -3).box(0.2, 3.6, 6.4, 0x211f25, X - 3.5, 0, 0).box(0.2, 3.6, 6.4, 0x211f25, X + 3.5, 0, 0).box(7, 0.2, 6.4, 0x121114, X, 3.6, 0).box(7, 3.6, 0.2, 0x1b1a1f, X, 0, 3.2);
      // the window behind him: a city at night (drawn here)
      const tx = this.tex(512, 256, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a0f24'); g.addColorStop(0.55, '#1a1430'); g.addColorStop(1, '#2a1a22'); c.fillStyle = g; c.fillRect(0, 0, w, h); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 9; i++) { const x = 20 + rnd() * (w - 60), bh = 26 + rnd() * 64, bw = 16 + rnd() * 24; c.fillStyle = '#0c0d18'; c.fillRect(x, h * 0.56 - bh, bw, bh + 4); for (let j = 0; j < 9; j++) { c.fillStyle = 'rgba(255,210,150,' + (0.3 + rnd() * 0.5) + ')'; c.fillRect(x + 2 + rnd() * (bw - 5), h * 0.56 - bh + 3 + rnd() * (bh - 6), 2, 2); } }
        for (let i = 0; i < 460; i++) { const y = h * (0.56 + rnd() * 0.44), a = 0.25 + rnd() * 0.7; c.fillStyle = ['rgba(255,214,150,' + a + ')', 'rgba(255,170,90,' + a + ')', 'rgba(170,200,255,' + a + ')'][i % 3]; const r = rnd() < 0.08 ? 2.4 : 1.1; c.fillRect(rnd() * w, y, r, r); }
      });
      this.pic(4.6, 2.1, tx, X, 1.95, -2.88, {}); for (const dx of [-2.3, -0.77, 0.77, 2.3]) M.box(0.06, 2.16, 0.08, 0x2a2a30, X + dx, 0.88, -2.86); M.box(4.7, 0.06, 0.1, 0x2a2a30, X, 0.86, -2.86).box(4.7, 0.06, 0.1, 0x2a2a30, X, 3.0, -2.86);
      // the desk, the leather chair, shelves, a lamp, a glass
      G.box(2.3, 0.07, 0.95, 0x3a2416, X, 0.74, 0.78).box(2.1, 0.74, 0.06, 0x2c1a10, X, 0, 1.2).box(0.08, 0.74, 0.9, 0x2c1a10, X - 1.08, 0, 0.78).box(0.08, 0.74, 0.9, 0x2c1a10, X + 1.08, 0, 0.78);
      G.box(0.7, 0.1, 0.62, 0x160d09, X, 0.4, -0.02).box(0.66, 0.78, 0.12, 0x160d09, X, 0.42, -0.38).box(0.56, 0.2, 0.11, 0x1b110c, X, 1.2, -0.385).box(0.08, 0.24, 0.5, 0x160d09, X - 0.37, 0.5, -0.05).box(0.08, 0.24, 0.5, 0x160d09, X + 0.37, 0.5, -0.05).box(0.46, 0.4, 0.46, 0x100c0a, X, 0, -0.02);
      for (const s of [-1, 1]) { G.box(0.34, 2.6, 1.5, 0x2c1a10, X + s * 3.2, 0, -1.6); for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) G.box(0.08, 0.3 + ((i * 3 + j) % 3) * 0.04, 0.16, [0x5a1a1a, 0x1a2a4a, 0x3a3a2a, 0x2a1a3a, 0x6a5a3a][(i + j * 2) % 5], X + s * 3.0, 0.3 + i * 0.6, -2.2 + j * 0.19); }
      M.box(0.16, 0.02, 0.16, 0x8a7a4a, X + 0.86, 0.81, 0.62).box(0.02, 0.36, 0.02, 0x8a7a4a, X + 0.86, 0.83, 0.62); this.box(0.2, 0.13, 0.2, 0xe8c890, X + 0.86, 1.18, 0.62, { emissive: 0xffb860, glow: 0.55, shadow: false });
      M.cyl(0.035, 0.09, 0xd8e4ea, X - 0.62, 0.81, 0.7).box(0.34, 0.025, 0.24, 0x101114, X - 0.2, 0.81, 0.95); G.done(); M.done();
      this.lamp(0xffc98a, 0.95, 9, X - 1.6, 2.0, 2.1); this.lamp(0xffb060, 0.5, 4, X + 0.86, 1.3, 0.7); this.lamp(0x6a86c8, 0.6, 8, X + 1.9, 2.4, -2.0);
    },
    // the estate's gate at the roadside, on the map: where the drive there ends and the chase begins
    gate8(W) {
      const gx = EST.x + 13, gz = EST.z - 2, y = W.ground(gx, gz), ST = 0xb8b0a0;
      for (const s of [-1, 1]) { this.box(1.1, 4.2, 1.1, 0xa39a88, gx, y - 0.8, gz + s * 4.3); this.box(0.5, 0.3, 0.5, 0xfff0d0, gx, y + 3.4, gz + s * 4.3, { emissive: 0xffd9a0, glow: 2, shadow: false }); this.box(0.45, 3.6, 12, ST, gx + 0.2, y - 1.2, gz + s * 10.8); }
      this.box(18, 0.5, 7.6, 0x3a3a3e, gx + 1, y - 0.42, gz); this.lamp(0xffd9a0, 1.5, 30, gx - 2, y + 4.2, gz);
      this.sign('BEN-DAVID', 2.4, 0.5, gx - 0.57, y + 1.7, gz + 4.3, { ry: -PI / 2, bg: '#1a1a1c', fg: '#d8b45a' });
      // the house behind it (the estate itself is its own set)
      const hx = gx + 34; this.box(24, 7.4, 13, 0xe9e6df, hx, y - 1, gz); this.box(26, 0.4, 15, 0xdedad0, hx, y + 6.4, gz); for (let i = 0; i < 4; i++) this.box(0.1, 2.6, 2.2, 0xffd9a0, hx - 12.06, y + 1 + (i > 1 ? 3.1 : 0), gz - 3.2 + (i % 2) * 6.4, { emissive: 0xffc98a, glow: 0.9, shadow: false });
    }
  });

  /* ============================================================================================ THE OFFER */
  def8('h_open', 'la', null, function () {
    const run = this.run, T3 = this.H.T, pre = this.wTime(), night = pre === 'night' || pre === 'dusk', HM = this.home7({ night, pre }), ST = HM.ST, X = 64;
    this.cine(true); this.music('st_drive', 0.35); this.amb(0.2, { la: 0.5 }); this.fadeIn(0.8); this.card8(0, 3.4);
    for (const [id, x, z, h, p] of [['erez', -6.2, -6.45, PI, 'idle'], ['yoav', 8.4, -6.3, PI, 'idle'], ['hadar', -6.8, 4.2, PI, 'phone'], ['ido', -7.55, -2.45, -2.14, 'box'], ['nehorai', ST.nehorai[0], ST.nehorai[1], ST.nehorai[2], 'sit'], ['dolev', ST.dolev[0], ST.dolev[1], ST.dolev[2], 'sit']]) this.place(id, x, 0, z, h, p);
    this.place('sunny', 5.25, 0, 3.6, -PI / 2, 'sit'); const gr = this.place('gefen', 1.6, 0, 1.4, 0.7, 'walk'); this.bandage();
    // the phone on the crate: its small screen shows the call
    let im = null, pip = null; const RL = this.roomL || {}, L0 = [RL.hemi ? RL.hemi.intensity : 0, RL.sun ? RL.sun.intensity : 0], dim = k => { if (RL.hemi) RL.hemi.intensity = L0[0] * k; if (RL.sun) RL.sun.intensity = L0[1] * k; };
    const draw = (c, on) => {
      const w = 240, h = 480; c.fillStyle = '#0b0d12'; c.fillRect(0, 0, w, h);
      if (on) { try { if (im) c.drawImage(im, 0, 60, w, 300); } catch (e) {} c.fillStyle = 'rgba(8,10,14,.86)'; c.fillRect(0, 0, w, 60); c.fillRect(0, 360, w, 120); }
      else { c.fillStyle = '#d8b45a'; c.beginPath(); c.arc(w / 2, 190, 62, 0, 7); c.fill(); c.fillStyle = '#15120a'; c.font = '700 64px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('V', w / 2, 194); }
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 24px Rubik, Arial, sans-serif'; c.fillText(t('c8_o_name'), w / 2, on ? 392 : 300, 226);
      c.fillStyle = on ? '#7dffb0' : '#aab3c0'; c.font = '500 18px Rubik, Arial, sans-serif'; c.fillText(t(on ? 'c8_o_live' : 'c8_o_dial'), w / 2, on ? 422 : 334, 226); c.fillStyle = '#e0483c'; c.beginPath(); c.arc(w / 2, 454, 16, 0, 7); c.fill();
    };
    const scr = this.tex(240, 480, c => draw(c, 0)), ph = new T3.Group(); ph.position.set(4.4, 0.605, 3.6); ph.rotation.y = -PI / 2; ph.visible = false; this.own(ph);
    this.box(0.086, 0.172, 0.01, 0x0b0c10, 0, 0.012, 0, { parent: ph, rx: -0.32, metal: 0.4, shadow: false }); this.pic(0.078, 0.156, scr, 0, 0.098, 0.0062, { parent: ph, rx: -0.32 }); this.box(0.05, 0.1, 0.008, 0x191a1e, 0, 0.0, -0.036, { parent: ph, rx: 0.5, shadow: false });
    // the other end: his study
    this.study8(X); const vr = this.rig('victor'); if (vr) { vr.base = 'stool'; vr.seatY = 0.5; vr.surfY = 0.81; } this.place('victor', X, 0, -0.02, 0, 'smoke'); this.cigar8('victor');
    this.onLeave(() => { if (vr) { vr.base = undefined; vr.seatY = undefined; vr.surfY = undefined; } if (gr) { gr.group.rotation.order = 'XYZ'; gr.group.rotation.x = 0; } });
    let ct = 0, lean = 0, leanTo = 0, fxS = null, pf = 0; try { fxS = HLAKit.fx(this.scene); } catch (e) { fxS = null; }
    this.sceneTick = dt => {
      this.rigsTick(dt); this.movesTick(dt); if (this._call && this._callT) { ct += dt; this._callT.textContent = Math.floor(ct / 60) + ':' + String(Math.floor(ct % 60)).padStart(2, '0'); }
      if (lean !== leanTo && gr) { lean += clamp(leanTo - lean, -dt * 0.4, dt * 0.4); gr.group.rotation.x = -lean; }
      if (fxS) { try { fxS.update(dt); } catch (e) {} if (vr && vr.puff > 0.5 && vr.mouthAnchor) { pf -= dt; if (pf <= 0) { pf = 0.16; const p = vr.mouthAnchor.getWorldPosition(new T3.Vector3()); try { fxS.burst('smoke', p.x, p.y, p.z + 0.05, { n: 1, dir: [0.1, 0.5, 1], spread: 0.25, speed: 0.3, size: 0.07, life: 2.2, color: 0xbfbab2 }); } catch (e) {} } } }
    };
    const end = () => { if (run !== this.run) return; this.skipFn = null; this.cut(() => { this.call8(false); this.go('h_gather'); }, 0.5); };
    this.skipFn = () => { this.cutLines(); end(); };
    const DIM = Math.min(1, 0.16 / Math.max(0.05, L0[0])), V = (p, l, f) => { if (!pip) pip = this.photo8(150, 188, [4.72, 1.26, 3.74], [3.55, 1.2, 3.6], 30); dim(DIM); if (!this._call) this.call8(true, { pip }); this.cam(p, l, f); }, B = (p, l, f) => { dim(1); this.call8(false); this.cam(p, l, f); };
    this.cam([-1.4, 1.8, -0.4], [4.2, 1.0, 3.5], 44); this.camTo([0.2, 1.6, 1.0], [4.4, 1.0, 3.6], 40, 3.2);
    this.walkTo('gefen', 3.38, 3.5, 2.2, 'walk', () => { this.put('gefen', 3.55, 0, 3.6, PI / 2, 'sit'); if (gr) gr.group.rotation.order = 'YXZ'; this.sfx('cloth'); });
    this.lines([{ hold: 2.6 }, () => B([5.95, 1.42, 4.6], [3.55, 1.1, 3.6], 36), ['gefen', 'c8_o_g1'],
      () => { ph.visible = true; this.sfx('land', { vol: 0.25 }); B([3.78, 1.02, 2.95], [4.4, 0.72, 3.6], 30); this.camTo([3.9, 0.96, 3.08], [4.4, 0.72, 3.6], 25, 2.4); }, 0.5, () => this.sfx('phoneDial', { vol: 0.7 }), { hold: 1.7 },
      () => { dim(DIM); im = this.photo8(240, 300, [X + 0.08, 1.3, 1.75], [X, 1.24, 0], 30); dim(1); draw(scr.ctx, 1); scr.needsUpdate = true; this.sfx('beep'); }, 0.7,
      () => { ct = 0; V([X + 0.22, 1.34, 2.6], [X, 1.2, 0], 30); this.camTo([X + 0.12, 1.32, 2.3], [X, 1.22, 0], 27, 9); }, ['victor', 'c8_o_v1'],
      () => B([5.6, 1.3, 4.35], [3.55, 1.15, 3.6], 30), ['gefen', 'c8_o_g2'],
      () => { this.pose('victor', 'talk', 0.5); V([X - 0.5, 1.3, 2.4], [X, 1.2, 0], 28); this.camTo([X - 0.4, 1.3, 2.2], [X, 1.22, 0], 26, 8); }, ['victor', 'c8_o_v2'],
      () => B([5.7, 1.25, 4.2], [3.55, 1.15, 3.6], 28), ['gefen', 'c8_o_g3'],
      () => V([X + 0.35, 1.3, 2.2], [X, 1.22, 0], 26), ['victor', 'c8_o_v3'],
      () => B([5.5, 1.3, 4.4], [3.55, 1.15, 3.6], 28), ['gefen', 'c8_o_g4'],
      () => { this.pose('victor', 'smoke'); V([X + 0.05, 1.33, 1.95], [X, 1.3, 0], 22); this.camTo([X + 0.03, 1.34, 1.6], [X, 1.32, 0], 20, 4); }, 0.6, ['victor', 'c8_o_v4'],
      () => this.music('il_home', 0.6), 0.9,
      () => { leanTo = 0.16; B([5.05, 1.25, 4.55], [3.5, 1.18, 3.6], 30); this.camTo([4.75, 1.22, 4.4], [3.5, 1.2, 3.6], 26, 4); }, 1.1, ['gefen', 'c8_o_g5'], 0.6,
      () => { this.pose('victor', 'talk', 0.5); V([X + 0.2, 1.33, 2.4], [X, 1.22, 0], 28); }, ['victor', 'c8_o_v5'], 0.4, end]);
    this.info = () => ({ call: !!this._call, lean: +lean.toFixed(2), ph: ph.visible, on: !!im });
  });

  /* ============================================================================================ MISSION 1: the crew hears it, the drive */
  def8('h_gather', 'la', null, function () {
    const run = this.run, direct = this.skip8 === 'road'; this.skip8 = null;
    const road = () => {
      if (run !== this.run) return; this.skipFn = null; this.cine(false); this.dropRigs(); const W = this.useMap('night', 0); if (!W) { this.go('h_estate'); return; } this.clearProps();
      const grid = this.routeTo(-1819, -360, CANYON[0][0], CANYON[0][1], [[-1819, -360], [-1819, -960], [-1719, -1060], [-1719, -1660]]), route = grid.concat(CANYON.slice(1)), pa = this.path(route, 9), s0 = pa.at(6, {}), R7 = this.ride7(this.base().ride);
      const St = this.drive({ route, at: { x: s0.x, z: s0.z, h: s0.h }, speed: 8, rig: R7.rig, crew: ['gefen', 'erez', 'ido', 'nehorai'], spec: R7.spec, tick: (dt, c, RS) => tick(dt, c, RS) }); if (!St) return;
      HLA.traffic(0.4); this.onLeave(() => HLA.traffic(1)); this.fadeIn(0.5); this.obj('c8_o1', ['c8_o1a']); this.tip7('c7_h_drive', 6); this.music('st_drive', 1.1); this.amb(0.4, { la: 1, night: 1 }); try { HRide.goal(EST.x, EST.z, t('c8_m_estate')); } catch (e) {}
      this.gate8(W);
      const fr = this.racer(pa, { kind: 'suv', color: '#15181d', s: 40, lat: 0, v: 8, mass: 2100, seed: 4 }); let ps = 6, over = false;   // Yoav, Hadar and Dolev lead the way
      this.lines([1.2, ['yoav', 'c8_1_y0', { radio: true }]]); this.late([0.6, ['nehorai', 'c8_1_n2'], 1.2, ['ido', 'c8_1_i2'], ['erez', 'c8_1_e3']]);
      const arrive = () => { if (over) return; over = true; this.cut(() => this.go('h_estate'), 0.6); }; this.winFn = arrive;
      const tick = (dt, c, RS) => {
        if (this.failing || over) return; const q = pa.near(c.x, c.z, ps); if (q.d < 60) ps = q.s; if (RS.o.autoDrive) RS.limit = this.paceAt(pa, ps, 24, 5.4);
        if (fr) { this.racerTick(fr, dt, fr.s > pa.len - 30 ? 0 : clamp(19 - (fr.s - ps - 26) * 0.12, 8, 27), 6); this.bump(c, fr, dt); }
        this.carChip(() => { this.skip8 = 'road'; this.go('h_gather'); }); if (hyp(c.x - EST.x, c.z - EST.z) < 24 && Math.abs(c.vf) < 14 || ps > pa.len - 12) arrive();
      };
      if (this.T.bot) { St.o.autoDrive = true; this.T.autoD = true; this.onLeave(() => { this.T.autoD = false; }); }
      this.info = () => ({ ps: Math.round(ps), len: Math.round(pa.len), v: this.car() ? Math.round(this.car().vf) : 0, y: this.car() ? Math.round(this.car().y) : 0 });
    };
    if (direct) { road(); return; }
    const HM = this.home7({ night: true, pre: 'night' }), ST = HM.ST;
    this.cine(true); this.music('st_drive', 0.6); this.amb(0.2, { la: 0.5, night: 1 }); this.fadeIn(0.7); this.card8(1, 4.2);
    for (const id of SEVEN) if (id !== 'gefen') this.place(id, ST[id][0], 0, ST[id][1], ST[id][2], 'sit'); this.place('gefen', 0.95, 0, -8.85, PI + 0.3, 'crossed'); this.place('sunny', 3.3, 0, 2.6, -2.2, 'phone'); this.bandage();
    this.sceneTick = dt => { this.rigsTick(dt); this.movesTick(dt); };
    const next = () => { if (run === this.run) this.cut(road, 0.45); }; this.skipFn = () => { this.cutLines(); next(); };
    this.cam([1.9, 1.75, -7.3], [-0.6, 0.9, -11.3], 50); this.camTo([1.6, 1.65, -7.6], [-0.6, 0.95, -11.3], 46, 5);
    this.lines([1.2, () => this.cam([-0.2, 1.3, -10.95], [0.95, 1.45, -8.85], 38), ['gefen', 'c8_1_g0'],
      () => this.cam([-1.3, 1.1, -9.5], [-2.86, 0.98, -9.7], 36), ['dolev', 'c8_1_d1'],
      () => this.cam([-1.3, 1.1, -10.6], [-2.86, 0.98, -10.86], 36), ['nehorai', 'c8_1_n1'],
      () => this.cam([-1.75, 1.15, -9.9], [-2.16, 1.02, -11.7], 36), ['yoav', 'c8_1_y1'],
      () => this.cam([-0.65, 1.15, -9.9], [-1.08, 1.02, -11.7], 34), ['erez', 'c8_1_e1'],
      () => { this.laughs(['dolev', 'ido', 'yoav', 'nehorai', 'hadar']); this.cam([1.7, 1.65, -7.5], [-0.6, 0.95, -11.3], 48); }, 1.6, next]);
  });

  /*PART-B*/
})();
