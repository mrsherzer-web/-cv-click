/* Chapter 8 "BACK HOME", the offer and missions 1 and 2 (src/heist/crewstory8a.js). Mixed into HCrewStory7 (=== HCrewStory8).
   h_open    THE OFFER: Gefen sits down opposite Sunny at the base; she puts the phone on the crate and starts a video call.
             VICTOR BEN-DAVID (invented) in his study: "In Israel."
   h_gather  ONE MORE NIGHT IN AMERICA: Gefen tells the crew, then the night drive through Beverly Hills up the canyon road
   h_estate  the estate at the foot of the hills (an invented place on the map's own canyon road): what was stolen, who holds it;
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
    c8_h_chase: ['להתרחק מהרודפים או להוריד אותם · Q לנשק · W/A/S/D נהיגה', 'Outrun the pursuers or take them out · Q for the guns · W/A/S/D drive'], c8_h_chaseT: ['להתרחק מהרודפים או להוריד אותם · הכפתור מחליף לנשק', 'Outrun the pursuers or take them out · the button switches to the guns'], c8_h_tail: ['קודם להוריד את הזנב.', 'Lose the tail first.'],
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
  const EST = { x: -1681, z: -1803 };   // the estate's gate: on the map's own canyon road, at the foot of the hills (higher up that road climbs a face no car gets up)
  const CANYON = [[-1719, -1660], [-1696, -1682], [-1690, -1728], [-1683, -1781], [-1681, -1803]];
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
    gate8(W, open) {
      const gx = EST.x + 13, gz = EST.z - 2, y = W.ground(gx, gz), ST = 0xb8b0a0;
      for (const s of [-1, 1]) {
        this.box(1.1, 4.2, 1.1, 0xa39a88, gx, y - 0.8, gz + s * 4.3); this.box(0.5, 0.3, 0.5, 0xfff0d0, gx, y + 3.4, gz + s * 4.3, { emissive: 0xffd9a0, glow: 2, shadow: false });
        for (let k = 0; k < 6; k++) { const zc = gz + s * (7.9 + k * 6), yk = W.ground(gx, zc); this.box(0.45, 3.5, 6.2, ST, gx + 0.2, yk - 1.1, zc); this.box(0.6, 0.14, 6.2, 0xa39a88, gx + 0.2, yk + 2.4, zc); }   // the wall steps with the ground
        if (open) this.box(0.12, 2.9, 3.7, 0x1c1c20, gx + 1.75, y + 0.05, gz + s * 3.3, { ry: s * 1.25, metal: 0.6 });                                                         // after the breach: both leaves thrown inward
        else { this.box(0.12, 2.9, 3.74, 0x1c1c20, gx, y + 0.05, gz + s * 1.88, { metal: 0.6 }); this.box(0.16, 0.12, 3.74, 0x8a7a4a, gx, y + 2.95, gz + s * 1.88, { metal: 0.7 }); }
      }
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
      const fr = this.racer(pa, { kind: 'suv', color: '#15181d', s: 58, lat: 2, v: 14, mass: 2100, seed: 4 }); let ps = 6, over = false;   // Yoav, Hadar and Dolev lead the way
      this.lines([1.2, ['yoav', 'c8_1_y0', { radio: true }]]); this.late([0.6, ['nehorai', 'c8_1_n2'], 1.2, ['ido', 'c8_1_i2'], ['erez', 'c8_1_e3']]);
      const arrive = () => { if (over) return; over = true; this.cut(() => this.go('h_estate'), 0.6); }; this.winFn = arrive;
      const tick = (dt, c, RS) => {
        if (this.failing || over) return; const q = pa.near(c.x, c.z, ps); if (q.d < 60) ps = q.s; if (RS.o.autoDrive) RS.limit = this.paceAt(pa, ps, 24, 5.4);
        if (fr) { const gap = fr.s - ps; if (fr.s > pa.len - 90) fr.latT = 4.6; this.racerTick(fr, dt, fr.s > pa.len - 34 ? 0 : gap > 8 ? clamp(Math.max(0, c.vf) + (30 - gap) * 0.5, 9, 30) : clamp(c.vf - 2, 6, 24), 7); this.bump(c, fr, dt); }
        this.carChip(() => { this.skip8 = 'road'; this.go('h_gather'); }); if (hyp(c.x - EST.x, c.z - EST.z) < 24 && Math.abs(c.vf) < 14 || ps > pa.len - 12) arrive();
      };
      if (this.T.bot) St.o.autoDrive = true;   // a calm drive: the test driver waits at the lights like everybody else
      this.test = { fr, pa }; this.info = () => ({ ps: Math.round(ps), len: Math.round(pa.len), v: this.car() ? Math.round(this.car().vf) : 0, y: this.car() ? Math.round(this.car().y) : 0, fr: fr ? [Math.round(fr.s), Math.round(fr.v), +fr.lat.toFixed(1)] : null });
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

  /* ============================================================================================ MISSION 1: the estate */
  // The set, in its own frame: the house to the north (-z), the gate in the south wall (+z), the fountain court between them.
  function estateBuild(A) {
    const ST = 0xbdb6a6, WH = 0xe9e6df, DK = 0x24262b, HG = 0x1f3a24, PV = 0x35363a, IR = 0x17181b, WARM = 0xffd9a0;
    // the drive from the gate, the court round the fountain, the walk to the steps
    A.deco(8.6, 0.03, 23, PV, 0, 0, 28.6); A.deco(19, 0.03, 19, PV, 0, 0, 10); A.deco(15, 0.034, 15, 0x3d3e43, 0, 0, 10); A.deco(6.6, 0.03, 2.2, PV, 0, 0, -0.4);
    for (let i = 0; i < 9; i++) A.deco(0.16, 0.036, 1.5, 0xcfcab8, (i % 2 ? 1 : -1) * 4.1, 0, 20 + i * 2.2);
    // the outer wall, the gate's pillars and its iron leaves
    A.box(-30.4, -30, -30, 40.4, { h: 3.1, color: ST }); A.box(30, -30, 30.4, 40.4, { h: 3.1, color: ST }); A.box(-30, -30.4, 30, -30, { h: 3.1, color: ST }); A.box(-30, 40, -5.2, 40.4, { h: 3.1, color: ST }); A.box(5.2, 40, 30, 40.4, { h: 3.1, color: ST });
    for (const s of [-1, 1]) { A.box(s * 4.6 - 0.5 + (s > 0 ? 0.5 : -0.5), 39.7, s * 4.6 + 0.5 + (s > 0 ? 0.5 : -0.5), 40.7, { h: 4, color: 0xa39a88 }); A.deco(0.6, 0.36, 0.6, 0xfff0d0, s * 5.1, 4, 40.2, { emissive: WARM, glow: 2, shadow: false }); A.lampAt(s * 5.1, 4.4, 39.2, WARM, 1.1, 18); }
    A.box(-4.6, 40.05, 4.6, 40.25, { h: 2.8, color: IR, tag: 'gate', smat: 'metal', metal: 0.6 }); for (let i = 0; i < 9; i++) A.deco(0.1, 3.1, 0.3, 0x2a2b2f, -4 + i, 0, 40.15, { metal: 0.6, tag: 'gate' });
    A.deco(14, 0.03, 9, 0x2c2d31, 0, 0, 45);                                                                   // the road outside
    // the black SUV that came through the gate (a collider; the car itself is put there at the breach)
    A.box(-1.0, 35.9, 1.9, 40.9, { h: 1.9, color: null, cover: 'high', tag: 'ram', smat: 'metal' });
    // the fountain
    A.box(-2.7, 7.3, 2.7, 12.7, { h: 0.7, color: ST, cover: 'low' }); A.deco(4.8, 0.05, 4.8, 0x2a7a9a, 0, 0.66, 10, { emissive: 0x1a6a8a, glow: 0.9, shadow: false }); A.box(-0.45, 9.55, 0.45, 10.45, { h: 2.3, color: ST }); A.deco(1.8, 0.2, 1.8, ST, 0, 2.3, 10); A.deco(0.5, 0.7, 0.5, ST, 0, 2.5, 10); A.lampAt(0, 3.3, 10, 0x9fd8ff, 0.8, 13);
    // the house: two floors of white walls and glass, a flat roof that reaches out over the terrace, a low wing
    A.box(-18, -29.6, 18, -10, { h: 7.6, color: WH }); A.deco(41, 0.45, 28, 0xdcd8cd, 0, 7.6, -17); A.box(18, -29.6, 27.5, -15, { h: 4.3, color: WH }); A.deco(10.5, 0.3, 15.6, 0xdcd8cd, 22.8, 4.3, -22.2);
    for (const x of [-13, -6.6, 6.6, 13]) { A.deco(4.4, 2.5, 0.1, 0xffe2b8, x, 1.0, -9.96, { emissive: 0xffc98a, glow: 0.85, shadow: false, power: true }); A.deco(4.4, 2.1, 0.1, 0x9fb8d8, x, 4.6, -9.96, { emissive: 0x38506e, glow: 0.7, shadow: false }); A.deco(0.1, 2.5, 0.14, DK, x, 1.0, -9.93); }
    A.deco(3.3, 3, 0.12, 0xfff0d8, 0, 0.6, -9.95, { emissive: WARM, glow: 1.1, shadow: false }); A.deco(0.12, 3, 0.16, DK, 0, 0.6, -9.92); A.deco(3.7, 0.2, 0.4, DK, 0, 3.6, -9.9);
    for (const x of [20.6, 24.9]) A.deco(3.4, 2.7, 0.1, 0x3a3d44, x, 0, -14.96, { metal: 0.4 });
    for (const x of [-15, -9, -3.6, 3.6, 9, 15]) A.box(x - 0.28, -3.9, x + 0.28, -3.34, { y0: 0.6, h: 7, color: WH });
    // the terrace with its steps and the wall under its rail
    A.slab(-16, -10, 16, -3, 0.6, 0xcfc9bc); A.ramp(-3.2, -0.6, 3.2, -3, 0, 0.6, 'z', 0xcfc9bc);
    A.box(-16.3, -3.3, -3.2, -3, { h: 1.5, color: ST, cover: 'low' }); A.box(3.2, -3.3, 16.3, -3, { h: 1.5, color: ST, cover: 'low' }); A.box(-16.3, -10, -16, -3.3, { h: 1.5, color: ST, cover: 'low' }); A.box(16, -10, 16.3, -3.3, { h: 1.5, color: ST, cover: 'low' });
    for (const s of [-1, 1]) { A.box(s * 3.5 - 0.3, -3.6, s * 3.5 + 0.3, -0.4, { h: 0.9, color: ST, cover: 'low' }); A.deco(0.5, 0.5, 0.5, 0xfff0d0, s * 3.5, 0.9, -0.7, { emissive: WARM, glow: 1.6, shadow: false }); A.lampAt(s * 3.5, 1.7, -0.5, WARM, 0.8, 11); }
    A.box(-10.4, -6.2, -8.2, -5.2, { y0: 0.6, h: 0.9, color: DK, cover: 'low' }); A.deco(2, 0.5, 0.8, HG, -9.3, 1.5, -5.7); A.box(8.2, -6.2, 10.4, -5.2, { y0: 0.6, h: 0.9, color: DK, cover: 'low' }); A.deco(2, 0.5, 0.8, HG, 9.3, 1.5, -5.7);
    A.deco(2.2, 0.08, 1.2, 0x3a2416, -5.2, 1.3, -7); for (const [dx, dz] of [[-0.9, -0.4], [0.9, -0.4], [-0.9, 0.4], [0.9, 0.4]]) A.deco(0.08, 0.7, 0.08, 0x2a1a10, -5.2 + dx, 0.6, -7 + dz); A.lampAt(-6, 3.6, -6.4, WARM, 0.9, 14); A.lampAt(7, 3.6, -6.4, WARM, 0.9, 14);
    // the pool on the east lawn and its house
    A.box(13, 1.6, 26.4, 11.4, { h: 1.1, color: null, see: true, shoot: true }); A.deco(13.4, 0.26, 9.8, 0xd8d4c8, 19.7, 0, 6.5); A.deco(12.2, 0.05, 8.6, 0x1e90bc, 19.7, 0.24, 6.5, { emissive: 0x1aa0d0, glow: 1.2, shadow: false }); A.lampAt(19.7, 1.4, 6.5, 0x4ac8ff, 0.9, 15);
    for (let i = 0; i < 3; i++) { A.deco(0.7, 0.3, 1.9, 0xf0ece2, 15 + i * 2.2, 0, 13.4); A.deco(0.7, 0.5, 0.2, 0xf0ece2, 15 + i * 2.2, 0.2, 14.3); }
    A.box(20.4, 15.4, 27.4, 20.4, { h: 2.9, color: WH, cover: 'high' }); A.deco(7.6, 0.25, 5.6, 0xdcd8cd, 23.9, 2.9, 17.9); A.deco(2.6, 1.8, 0.1, 0xffe2b8, 22.4, 0.6, 15.36, { emissive: 0xffc98a, glow: 0.6, shadow: false });
    // the west garden: hedges, two statues, the parking pad
    A.box(-26.5, 3.4, -13.5, 4.6, { h: 2.1, color: HG, cover: 'high', smat: 'wood' }); A.box(-22.6, 9, -21.4, 17, { h: 2.1, color: HG, cover: 'high', smat: 'wood' }); A.box(-13.2, 9, -12, 15, { h: 1.2, color: HG, cover: 'low', smat: 'wood' });
    for (const [x, z] of [[-17.2, 12], [12.6, 16.5]]) { A.box(x - 0.65, z - 0.65, x + 0.65, z + 0.65, { h: 1.1, color: ST, cover: 'low' }); A.deco(0.42, 1.25, 0.34, 0xd8d2c2, x, 1.1, z); A.deco(0.3, 0.3, 0.3, 0xd8d2c2, x, 2.35, z); }
    A.deco(9, 0.03, 11, PV, -17.5, 0, 24.5); A.box(-20.5, 20.6, -18.3, 25.6, { h: 1.5, color: null, cover: 'low', smat: 'metal' }); A.box(-16.6, 22.4, -14.4, 27.6, { h: 1.7, color: null, cover: 'low', smat: 'metal' });
    // cover on the lawn between the gate and the court: stone planters with clipped hedges
    for (const [x0, z0, x1, z1] of [[-10, 21.6, -5.6, 22.7], [5.6, 21.6, 10, 22.7], [-15, 30, -10.6, 31.1], [10.6, 30, 15, 31.1], [-21, 31, -19.9, 35.4], [19.4, 24.4, 20.5, 28.8], [-8.6, 2.2, -5, 3.2], [5, 2.2, 8.6, 3.2], [8.6, 14.6, 9.7, 18.6]]) { A.box(x0, z0, x1, z1, { h: 0.75, color: ST, cover: 'low' }); A.deco(Math.abs(x1 - x0) - 0.24, 0.38, Math.abs(z1 - z0) - 0.24, HG, (x0 + x1) / 2, 0.75, (z0 + z1) / 2); }
    // the guard's booth by the gate
    A.box(6.8, 35, 9.8, 38.4, { h: 2.7, color: WH, cover: 'high' }); A.deco(3.4, 0.2, 3.8, DK, 8.3, 2.7, 36.7); A.deco(0.1, 1, 1.6, 0xffe2b8, 6.76, 1.1, 36.7, { emissive: 0xffc98a, glow: 0.9, shadow: false });
    // the crew's car inside the gate (a collider; the car itself is the crew's own)
    A.box(-3.7, 28.1, -1.5, 33.1, { h: 1.5, color: null, cover: 'low', smat: 'metal' });
    // garden lamps along the drive, palms (their trunks stop a bullet)
    for (const [x, z] of [[-5.2, 19], [5.2, 19], [-5.2, 34], [5.2, 27], [-12, -1], [12, -1], [-24, 20], [24, 30]]) { A.deco(0.1, 2.6, 0.1, DK, x, 0, z, { metal: 0.5 }); A.deco(0.34, 0.3, 0.34, 0xfff0d0, x, 2.6, z, { emissive: WARM, glow: 1.7, shadow: false }); A.lampAt(x, 3, z, WARM, 0.75, 12); }
    for (const [x, z, sd] of [[-12.5, 26, 1], [12.5, 25, 2], [-25, 8, 3], [25, -4, 4], [-25, -8, 5], [-8, 16, 6], [24.5, 36, 7], [-25.5, 37, 8]]) { A.box(x - 0.3, z - 0.3, x + 0.3, z + 0.3, { h: 6, color: null }); try { const g = HLAKit.prop('palm', { seed: sd }); g.position.set(x, 0, z); A.scene.add(g); this.props.push(g); } catch (e) { A.deco(0.5, 7, 0.5, 0x5a4a34, x, 0, z); } }
  }
  S.estateBuild = estateBuild;

  def8('h_estate', 'la', null, function () {
    const run = this.run, F = this.save.flags, G = HGun, crown = S.crown, again = !!F.est;
    const A = this.arena({ bounds: [-30, -30, 30, 40.3], yMax: 12, preset: 'night', ground: 0x1b2a1d, shadow: 56, backdrop: [EST.x, EST.z], alt: 2, exposure: 1.2, build: estateBuild, active: 'gefen', peace: true,
      members: [{ id: 'gefen', x: 0.6, z: 2.6, h: PI }, { id: 'erez', x: 2.9, z: 3.8, h: PI }, { id: 'ido', x: -1.8, z: 4.0, h: PI }, { id: 'nehorai', x: -4.0, z: 4.9, h: PI }], onEvent: (ev, A) => event(ev, A), tick: (dt, A) => tick(dt, A) }); if (!A) return; this.armUp(A);
    try { A.sp.set('ram', false); } catch (e) {}
    const V = (k, col, x, z, h, sd, l) => { let r = null; try { r = HLAKit.vehicle(k, { color: col, seed: sd || 4, lights: !!l }); } catch (e) { return null; } r._own = true; r.group.position.set(x, 0, z); r.group.rotation.y = h; A.scene.add(r.group); this.props.push(r); return r; };
    V('sedan', '#101114', -19.4, 23.1, PI, 6); V('sport', '#b8bcc4', -15.5, 25, PI, 2); const ram = V('suv', '#0b0b0d', 0.45, 38.4, PI + 0.22, 3, true); if (ram) { ram.group.visible = false; try { ram.setDamage(0.75); } catch (e) {} }
    const R7 = this.ride7(this.base().ride); if (R7.rig) { R7.rig.group.position.set(-2.6, 0, 30.6); R7.rig.group.rotation.y = 0; A.scene.add(R7.rig.group); this.props.push(R7.rig); }
    try { G.pickup('ammo', -6.8, 0.6, -5.4); G.pickup('health', 6.4, 0.6, -6.6); G.pickup('armor', -3.6, 0, 6.2); G.pickup('ammo', 7.2, 0, 20.4); G.pickup('health', -11.4, 0, 20.4); } catch (e) {}
    // Victor and his four men are the story's own people here (the fight's people are the crew and the Black Crown)
    const CARP = [-0.7, 29.8], WAY = [[6.6, -4.6, 0.6], [1.6, -4.2, 0.6], [1.6, -3.0, 0.6], [1.6, -0.5, 0], [5.6, 4.4, 0], [5.6, 15.4, 0], [1.8, 21.4, 0], [CARP[0], CARP[1], 0]];
    const vr = this.put('victor', 0, 0.6, -4.3, 0, 'smoke'); this.cigar8('victor');
    const gd = [['suit0', -2.7, 0.6, -4.7, 0.2], ['suit1', 2.7, 0.6, -4.7, -0.2], ['suit2', -3.5, 0, 37.2, PI], ['suit3', 3.6, 0, 37.4, PI]].map(([id, x, y, z, h]) => ({ id, r: this.put(id, x, y, z, h, 'guard'), down: 0, x, y, z }));
    let ph = 0, bT = 0, lastT = 0, wi = 0, vT = 0, use = null, cine = false, w2 = false, w2T = 0, shotT = 1.2, waitT = 0, vdead = false; const tags = [];
    this.sceneTick = dt => this.rigsTick(dt);
    const wave = (list, tag, o) => { tags.push(tag); G.wave(list.map(k => k === 'heavy' ? crown('heavy', { solo: true }) : crown(k)), Object.assign({ tag }, o)); };
    const GATE = [[-3.4, 38.2], [3.8, 38.4], [-2.6, 36.4], [3.4, 36.2], [0.6, 35]], SIDE = [[-27.4, 26], [27.4, 23], [-27, 14], [27, 33]];
    const vp = () => { const p = vr ? vr.group.position : { x: 0, y: 0.6, z: -4.3 }; return [p.x, p.y, p.z]; }, vpose = (pose, k) => { if (vr && vr.c7 && vr.c7.pose !== pose) { vr.c7.pose = pose; vr.c7.k = k === undefined ? 1 : k; if (pose === 'smoke') this.cigar8('victor'); else { try { if (vr.cig) vr.cig.visible = false; } catch (e) {} } } };
    const fallG = g => { if (g.down || !g.r) return; g.down = 0.001; g.r.c7.pose = 'dieBack'; g.r.c7.k = 0; this.sfx('hitBody', { vol: 0.5 }); };
    const ob = (L, at, r) => A.obj('c8_o1', L, at, r || 2.2);
    const breach = () => {
      A.sp.set('gate', false); A.hide('gate', true); try { A.sp.set('ram', true); } catch (e) {} if (ram) ram.group.visible = true;
      try { A.fx.explosion(0, 1.4, 39.4, { r: 6, scorch: true }); A.fx.burst('debris', 0, 1.6, 39, { n: 34, speed: 10 }); A.fx.burst('dust', 0, 1, 38, { n: 40, speed: 6, spread: 1.2 }); } catch (e) {}
      this.sfx('explBig'); this.sfx('crash'); this.sfx('alarm', { vol: 0.3 }); if (this.trauma) this.trauma(0.7); fallG(gd[2]); fallG(gd[3]); this.toast('c8_t_breach', '#ff8a7a');
    };
    // the fight: Victor behind the terrace wall, two waves; then the walk to the car under a third
    const fight = () => {
      if (run !== this.run || ph) return; ph = 1; bT = 0; cine = false; F.est = 1; this.persist(); this.skipFn = null; this.cutLines(); this.arenaCine(false); this.sceneTick = dt => this.rigsTick(dt); G.peace(false); G.alert(null);
      if (!ram || !ram.group.visible) breach(); else { fallG(gd[2]); fallG(gd[3]); }
      if (vr) { vr.group.position.set(WAY[0][0], 0.6, WAY[0][1]); vr.group.rotation.y = 0; } vpose('cower');
      for (const [i, x] of [[0, -6.4], [1, 10.8]]) { const g = gd[i]; if (g.r) { g.r.group.position.set(x, 0.6, -4.1); g.r.group.rotation.y = 0; g.r.c7.pose = 'aim'; g.x = x; g.z = -4.1; } }
      this.music('st_fight', 1.2); this.amb(0.45, { battle: 1, night: 1 }); this.fightHelp(); ob(['c8_o1b'], [WAY[0][0], 1.1, WAY[0][1]], 2.4); this.tip7('c8_h_estate', 9);
      this.guard({ label: t('c8_g_victor'), get: () => (vdead ? null : vp()), onDead: () => { vdead = true; vpose('dieBack', 1); this.failCard('c8_f_victor', 'c8_f_victorS'); } });
      wave(['cover', 'rush', 'cover', 'flank', 'cover'], 'w1', { from: GATE, delay: 0.8, gap: 1.0 }); w2T = 20;
      this.lines([1.4, ['gefen', 'c8_1_g2'], 7, ['yoav', 'c8_1_y2', { radio: true }]]);
    };
    const escort = () => { if (ph !== 1) return; ph = 2; bT = 0; wi = 1; this.sfx('checkpoint'); ob(['c8_o1b', 'c8_o1c'], [CARP[0], 0.5, CARP[1]], 2.6); this.say('victor', 'c8_1_v6'); wave(['cover', 'rush', 'heavy', 'flank', 'cover'], 'w3', { from: GATE.concat(SIDE.slice(0, 2)), delay: 2.5, gap: 1.6 }); };
    const atCar = () => { if (ph !== 2) return; ph = 3; bT = 0; vpose('cower'); ob(['c8_o1b', 'c8_o1c', 'c8_o1d'], [-2.6, 0.5, 30.6], 3); this.say('gefen', 'c8_1_g3');
      use = G.use({ x: -1.2, z: 30.6, r: 3, label: t('c8_u_car'), hold: this.T.fast ? 0.2 : 0.9, once: true, bot: true, onUse: () => out() }); };
    const out = () => { if (ph >= 4) return; ph = 4; this.winFn = null; this.labelsOff(); this.chipDel('guard'); this.guarded = null; this.sfx('carDoorThunk'); this.sfx('engineStart'); F.est = 0; this.cut(() => this.go('h_night'), 0.5); };
    const event = (ev, A) => { if (ev.type === 'down' && ev.id) this.say(ev.id === 'gefen' ? 'erez' : 'gefen', 'c7_3_g5', { bark: true }); };
    const tick = (dt, A) => {
      if (cine || ph === 0 || ph >= 4 || this.failing) return; const c = A.cur(), p = vp(); this.guardTick(dt, A);
      // his two men at the terrace wall: they fire at what they can see, and fall as his meter falls
      const hp = this.guarded ? this.guarded.hp : 100; if (hp < 62) fallG(gd[0]); if (hp < 30) fallG(gd[1]);
      for (const g of gd) if (g.down && g.down < 1 && g.r) { g.down = Math.min(1, g.down + dt * 1.5); g.r.c7.k = g.down; }
      shotT -= dt; if (shotT <= 0) { shotT = 0.9 + Math.random() * 0.8; const g = gd[Math.random() < 0.5 ? 0 : 1]; if (g.r && !g.down) { let best = null, bd = 34; try { for (const e of G.actors()) { if (!e.alive || e.team === 0) continue; const d = hyp(e.x - g.x, e.z - g.z); if (d < bd && A.sp.sees([g.x, 2.0, g.z], [e.x, e.y + 1.2, e.z])) { bd = d; best = e; } } } catch (e) {} if (best) { g.r.group.rotation.y = ang(best.x - g.x, best.z - g.z); try { A.fx.tracer(g.x, 2.0, g.z + 0.4, best.x + (Math.random() - 0.5), best.y + 1.1, best.z + (Math.random() - 0.5), { color: 0xffe0a0 }); } catch (e) {} this.sfx('gunRifle', { x: g.x, y: 2, z: g.z, intensity: 0.5 }); if (Math.random() < 0.3) { try { best.hurt ? best.hurt(26, null) : 0; } catch (e) {} } } } }
      if (ph === 1) {
        if (!w2) { w2T -= dt; if (w2T <= 0 || (bT > 6 && G.count('w1') === 0)) { w2 = true; wave(['rush', 'cover', 'shield', 'flank', 'cover', 'rush'], 'w2', { from: GATE.concat(SIDE), delay: 1.2, gap: 1.2 }); bT = 0; } }
        bT += dt; if (w2 && bT > 5 && G.count('w1') === 0 && G.count('w2') === 0) escort();
        if (this.T.bot && w2 && bT > 14) { try { for (const e of G.actors()) if (e.team !== 0) e.kill(null); } catch (e) {} }
      } else if (ph === 2) {
        // he moves from point to point, and only while the player is near
        const q = WAY[wi], near = c ? hyp(c.x - p[0], c.z - p[2]) < 9.5 : false; bT += dt;
        if (!q) atCar(); else if (near || this.T.bot) { const dx = q[0] - p[0], dz = q[1] - p[2], d = hyp(dx, dz), sp = 3.3; if (d < 0.35) wi++; else { const g = vr.group; g.position.x += dx / d * Math.min(d, sp * dt); g.position.z += dz / d * Math.min(d, sp * dt); g.position.y = g.position.z < -0.6 ? 0.6 * clamp((-0.6 - g.position.z) / 2.4, 0, 1) : 0; g.rotation.y = ang(dx, dz); vpose('run'); } waitT = 0; }
        else { vpose('cower'); waitT += dt; if (waitT > 5) { waitT = -6; this.toast('c8_t_wait', '#ffc94a'); } }
      } else if (ph === 3 && this.T.bot) { bT += dt; if (bT > 3) out(); }
      this.label(0, vdead ? null : this.toScreen(p[0], p[1] + 2.05, p[2]), t('c8_m_victor'), '#7dffb0'); this.label(1, ph === 3 ? this.toScreen(-2.6, 2.4, 30.6) : null, t('c8_m_car'), '#7dffb0');
      // the last one of a wave does not get to hide for ever
      let L = []; try { for (const k of tags) L = L.concat(G.actors(k).filter(e => e.alive)); } catch (e) {} if (L.length === 1) { lastT += dt; const e = L[0]; this.label(2, this.toScreen(e.x, e.y + 2.3, e.z), '◆', '#ff5a4a'); if (lastT > (this.T.fast ? 4 : 26)) { lastT = 0; try { e.kill(null); } catch (er) {} } } else { lastT = 0; this.label(2, null); }
    };
    this.winFn = () => { try { for (const e of G.actors()) if (e.team !== 0) e.kill(null); } catch (e) {} if (ph === 0) fight(); out(); };
    this.test = { G, A, fight, escort, atCar, out, vp, get ph() { return ph; } }; this.info = () => ({ ph, wi, foes: (() => { try { return G.count(); } catch (e) { return -1; } })(), hp: this.guarded ? Math.round(this.guarded.hp) : null, v: vp().map(v => +v.toFixed(1)), c: A.cur() ? [Math.round(A.cur().x), Math.round(A.cur().z)] : null });
    this.amb(0.3, { la: 0.4, night: 1 }); this.fadeIn(0.7);
    if (again) { this.music('st_tense', 1); fight(); return; }
    // the meeting (short, and it can be skipped): what was stolen, who holds it; then the gate
    cine = true; this.arenaCine(true); this.music('st_tense', 0.8); this.skipFn = () => { this.cutLines(); fight(); };
    this.cam([8.5, 2.8, 33], [0, 3.2, -8], 46); this.camTo([5.5, 2.3, 22], [0, 2.8, -8], 42, 5);
    this.lines([2.6, () => { vpose('talk'); this.cam([1.7, 2.15, 0.4], [0, 2.1, -4.3], 34); this.camTo([1.3, 2.15, -0.4], [0, 2.12, -4.3], 31, 4); }, ['victor', 'c8_1_v1'],
      () => this.cam([-1.1, 2.2, -1.5], [0, 2.14, -4.3], 30), ['victor', 'c8_1_v2'],
      () => { this.cam([1.5, 2.95, -6.6], [0.4, 1.25, 2.6], 40); this.camTo([1.2, 2.85, -6.2], [0.4, 1.25, 2.6], 37, 4); }, ['victor', 'c8_1_v3'],
      () => this.cam([0.9, 2.2, -2.0], [0, 2.16, -4.3], 27), ['victor', 'c8_1_v4'],
      () => this.cam([-0.5, 1.95, -1.3], [0.6, 1.5, 2.6], 34), ['gefen', 'c8_1_g1'], 0.5,
      () => { this.cam([-8, 2.6, 25], [0, 1.4, 39], 46); breach(); }, 0.9, ['guard', 'c8_1_gd', { radio: true }],
      () => { vpose('startled'); this.cam([2.3, 2.05, 0], [0, 2.1, -4.3], 32); }, ['victor', 'c8_1_v5'], 0.2, fight]);
  });

  /* ============================================================================================ MISSION 1: the night chase */
  def8('h_night', 'la', null, function () {
    const run = this.run, W = this.useMap('night', 0); if (!W) return; const END = [-1119, -660];
    const grid = this.routeTo(CANYON[0][0], CANYON[0][1], END[0], END[1], [[-1719, -1660], [-1519, -1660], [-1419, -1560], [-1419, -760], [-1319, -660], [END[0], END[1]]]), route = CANYON.slice().reverse().concat(grid.slice(1)), pa = this.path(route, 9), q0 = pa.at(10, {}), R7 = this.ride7(this.base().ride);
    this.music('st_chase', 1.2); this.amb(0.4, { la: 1, night: 1 }); this.fadeIn(0.5); this.gate8(W, true);
    const St = this.drive({ route, at: { x: q0.x, z: q0.z, h: q0.h }, speed: 12, rig: R7.rig, crew: ['gefen', 'victor', 'erez', 'ido'], spec: R7.spec, tick: (dt, car, RS) => tick(dt, car, RS) }); if (!St) return;
    HLA.traffic(0.25); this.onLeave(() => HLA.traffic(1)); this.obj('c8_o1', ['c8_o1e']); this.tip7('c8_h_chase', 7); try { HRide.goal(END[0], END[1], t('c8_m_meet')); } catch (e) {}
    const back = () => this.go('h_night'), P = this.pack({ label: t('c8_heat'), vmax: 34, tough: 1.3, retry: back }); P.stars = 0; let sp = 0, spT = 2.5, ps = 10, clean = false, over = false; const NS = 8;
    const G = this.guns({ driver: 'gefen', seats: [{ id: 'erez', dmg: 10, rate: 0.12, sfx: 'gunRifle' }, { id: 'ido', dmg: 30, rate: 0.62, sfx: 'shotSlam', pellets: 5, wide: 0.05 }], limit: 26, targets: () => P.list(), onKill: (b, by) => { P.kill(b); if (by) this.say(by, 'c7_1_k1', { bark: true }); } });
    const fr = this.racer(pa, { kind: 'suv', color: '#15181d', s: 84, lat: 2, v: 18, mass: 2100, seed: 4 });                                                   // Yoav's car, ahead
    this.lines([0.9, ['victor', 'c8_1_v7'], 4.5, ['ido', 'c8_1_i1']]); for (let i = 0; i < 2; i++) { P.add(i ? 'sport' : 'suv', 44 + i * 18); sp++; }
    const finish = () => {
      if (over) return; over = true; G.end(); this.winFn = null; this.labelsOff(); this.park(true); this.save.flags.m1 = 1; this.persist(); this.toast('c8_t_m1', '#7dffb0'); this.sfx('missionComplete', { vol: 0.6 });
      this.lines([0.8, ['victor', 'c8_1_v8'], ['erez', 'c8_1_e2'], 0.5, () => { if (run === this.run) this.cut(() => this.go('h_lax'), 0.7); }]);
    };
    this.winFn = () => { if (!clean) { for (const p of P.list().slice()) P.kill(p); sp = NS; } else { this.putOn(this.car(), pa, pa.len - 24, 0, 8); finish(); } };
    const tick = (dt, car, RS) => {
      if (this.failing || over) return; const q = pa.near(car.x, car.z, ps); if (q.d < 60) ps = q.s; if (RS.o.autoDrive) RS.limit = this.paceAt(pa, ps, 28, 5.6);
      spT -= dt; if (spT <= 0 && sp < NS && P.list().length < 3) { spT = 5.5; sp++; P.add(sp % 3 === 0 ? 'sport' : 'suv', 72); }
      for (const p of P.list()) if (hyp(p.x - car.x, p.z - car.z) > 170) { p.rig.group.visible = false; P.ch.list = P.ch.list.filter(z => z !== p); }
      if (sp >= NS && !P.list().length && !clean) { clean = true; this.obj('c8_o1', ['c8_o1e', 'c8_o1f']); this.say('yoav', 'c8_1_y3', { radio: true }); this.sfx('checkpoint'); }
      if (fr) { const gap = fr.s - ps; if (fr.s > pa.len - 110) fr.latT = 5.2; this.racerTick(fr, dt, fr.s > pa.len - 44 ? 0 : gap > 8 ? clamp(Math.max(0, car.vf) + (60 - gap) * 0.4, 12, 36) : clamp(car.vf - 2, 8, 26), 7); this.bump(car, fr, dt); }
      P.tick(dt, car); G.tick(dt, car, RS); this.carChip(back);
      if (hyp(car.x - END[0], car.z - END[1]) < 26) { if (clean) finish(); else this.label(1, [640, 170], t('c8_h_tail'), '#ff8a7a'); } else this.label(1, null);
    };
    if (this.T.bot) { St.o.autoDrive = true; this.T.autoD = true; this.onLeave(() => { this.T.autoD = false; }); this.at(3, () => { if (run === this.run && !over) G.seat('erez'); }); }
    this.test = { P, G, pa }; this.info = () => ({ ps: Math.round(ps), len: Math.round(pa.len), n: P.list().length, sp, clean, hp: HRide.active ? Math.round(HRide.debug().hp * 100) : 0, seat: G.who, y: this.car() ? Math.round(this.car().y) : 0 });
  });

  /*PART-C*/
})();
