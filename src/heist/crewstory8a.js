/* Chapter 8 "BACK HOME", the offer and missions 1 and 2 (src/heist/crewstory8a.js). Mixed into HCrewStory7 (=== HCrewStory8).
   h_open    THE OFFER: Gefen sits down opposite Sunny at the base; she puts the phone on the crate and starts a video call.
             VICTOR BEN-DAVID (invented) in his study: "In Israel."
   h_gather  ONE MORE NIGHT IN AMERICA: Gefen tells the crew, then the night drive through Beverly Hills up the canyon road
   h_estate  the estate at the foot of the hills (an invented place on the map's own canyon road): what was stolen, who holds it;
             the Black Crown rams the gate; Victor has to be kept alive and walked to the car
   h_night   down the canyon and through the streets of Beverly Hills with the Black Crown behind
   h_lax     THE FLIGHT HOME: the apron at 06:45, the notice before boarding (nothing starts without "Board the plane")
   h_flight  the cabin: cards, the meals, the song, the sleeper, the window
   h_coast   the map of Israel is built; the approach over the sea to the coast of Tel Aviv, the title, what Los Angeles holds is checked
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
      if (cine || ph === 0 || ph >= 4 || this.failing) return; const c = A.cur(), p = vp(); this.guardTick(dt, A); this.soft8(dt, A);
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

  /* ============================================================================================ MISSION 2: THE FLIGHT HOME */
  // the map's parked jet: its nose points west (-x), its left side (the door's side) faces +z
  const JET = { x: 2770, z: 1160 }, DOOR = { x: JET.x - 8, y: 2.22 }, FOOT = { x: JET.x - 8, z: JET.z + 4.8 };
  const hull = y => 1.3 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 2.9) / 1.365, 2)));   // the hull's half width at a height
  const KEEP_NOT = /^kotc_(il$|crew8_|lang$|mute$|multi_)/;                              // not Los Angeles' own: Israel, this chapter's checkpoint, settings
  // the approach over the sea (the real one to the airport's main landing runway crosses the shore at Tel Aviv heading south-east)
  const APP = { dx: 0.875, dz: 0.485, end: [-21720, 33700], len: 1980, at: [-21560, 33790], foc: [-20760, 34240] };
  C7_TEXT({
    c8_2_bk: ['[E] — חזרה', '[E] — Back'], c8_t_fixed: ['שוחזרו {n} רשומות של לוס אנג׳לס', '{n} Los Angeles records were restored'],
    c8_2_su: ['נו, לך כבר. אני מחזיקה פה הכול.', 'Go on already. I have everything covered here.']   // bridge (Sunny, when he walks up to her before boarding)
  });

  Object.assign(S, {
    // everything saved outside this chapter: the shared wallet (money, cars, weapons, businesses, turf) and every chapter's progress
    laKeep8() { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf('kotc_') === 0 && !KEEP_NOT.test(k)) o[k] = localStorage.getItem(k); } } catch (e) {} return o; },
    // after the flight: whatever differs from what was held at boarding is put back -> how many entries had to be restored
    laCheck8(snap) { if (!snap) return 0; let n = 0; try { for (const k of Object.keys(snap)) if (localStorage.getItem(k) !== snap[k]) { localStorage.setItem(k, snap[k]); n++; } } catch (e) {} return n; },
    keptLine8() {
      const b = this.base(), z = b.biz || {}, te = b.terr || {}, nb = Object.keys(z).filter(k => z[k]).length + Object.keys(te).filter(k => te[k] && te[k].owner === 'crew').length;
      const nc = (this.rides7 ? this.rides7(b).length : 0) + (Array.isArray(b.cars) ? b.cars.length : 0); return t('c8_t_kept', { c: this.ltr('$' + Math.round(b.cash).toLocaleString('en-US')), n: nc, b: nb });
    },
    // the open door of the parked jet and its steps down to the apron (the map's jet has no door of its own) -> the steps' footprint
    airstair8() {
      const T3 = this.H.T, g = new T3.Group(); g.position.set(DOOR.x, 0, JET.z); this.own(g);
      const y0 = DOOR.y, y1 = 3.96, N = 5, n = 9, rise = y0 / (n + 1), run = 0.35, zs = hull(y0) + 0.08;
      for (let i = 0; i < N; i++) {   // the doorway: the lit cabin through the hull's curve, a dark rim round it
        const a = y0 + (y1 - y0) * i / N, b = y0 + (y1 - y0) * (i + 1) / N, za = hull(a), zb = hull(b), len = hyp(zb - za, b - a), rx = Math.atan2(zb - za, b - a), cy = (a + b) / 2, cz = (za + zb) / 2;
        this.box(1.1, len + 0.03, 0.04, 0x17191d, 0, cy - (len + 0.03) / 2, cz + 0.012, { parent: g, rx, shadow: false });
        this.box(0.94, len + 0.01, 0.05, 0x4a3520, 0, cy - (len + 0.01) / 2, cz + 0.03, { parent: g, rx, emissive: 0xffc27a, glow: 0.6, shadow: false });
      }
      for (let i = 0; i < n; i++) this.box(0.8, 0.05, run - 0.03, 0xcfc9bb, 0, y0 - rise * (i + 1) - 0.05, zs + run * (i + 0.5), { parent: g, metal: 0.3 });
      const sl = Math.atan2(rise, run), SL = hyp(run * n, rise * n), zc = zs + run * n / 2, yc = y0 - rise * (n + 1) / 2;
      for (const sx of [-0.43, 0.43]) {
        this.box(0.05, 0.16, SL + 0.3, 0xf1f0ec, sx, yc - 0.22, zc, { parent: g, rx: sl });
        this.box(0.035, 0.035, SL + 0.25, 0xb9bdc2, sx, yc + 0.86, zc, { parent: g, rx: sl, metal: 0.7, rough: 0.3 });
        for (const k of [0, 0.5, 1]) { const j = k * (n - 1); this.box(0.03, 0.9, 0.03, 0xb9bdc2, sx, y0 - rise * (j + 1), zs + run * (j + 0.5), { parent: g, metal: 0.7, rough: 0.3 }); }
      }
      this.box(1.5, 0.02, 2.2, 0x7a1620, 0, 0.012, zs + run * n + 1.1, { parent: g, shadow: false });   // the mat at the foot
      const l = this.lamp(0xffd2a0, 0.9, 9, DOOR.x, 3.1, JET.z + 1.9); void l;
      return { x0: DOOR.x - 0.5, x1: DOOR.x + 0.5, z0: JET.z + 1.2, z1: JET.z + zs + run * n - 0.1 };
    },
    // how high the steps stand at a point (0 off them)
    stairY8(x, z) { const y0 = DOOR.y, n = 9, rise = y0 / (n + 1), run = 0.35, zs = hull(y0) + 0.08, u = (z - JET.z - zs) / run; return Math.abs(x - DOOR.x) < 0.5 && u < n ? clamp(y0 - rise * Math.ceil(Math.max(0, u) + 0.001), 0, y0) : 0; },
    // a bag standing on the ground
    bag8(x, y, z, ry, color, big) { const T3 = this.H.T, g = new T3.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; this.own(g); const w = big ? 0.5 : 0.4, h = big ? 0.74 : 0.56, d = big ? 0.3 : 0.24;
      this.box(w, h, d, color, 0, 0.06, 0, { parent: g, rough: 0.6 }); this.box(w + 0.01, 0.03, d + 0.01, 0x1a1b1e, 0, 0.06 + h * 0.5, 0, { parent: g, shadow: false }); this.box(0.03, 0.3, 0.02, 0x2a2c30, -0.1, 0.06 + h, 0, { parent: g, metal: 0.6 }); this.box(0.03, 0.3, 0.02, 0x2a2c30, 0.1, 0.06 + h, 0, { parent: g, metal: 0.6 }); this.box(0.26, 0.03, 0.03, 0x2a2c30, 0, 0.33 + h, 0, { parent: g, metal: 0.6 });
      for (const sx of [-1, 1]) this.box(0.05, 0.06, 0.05, 0x101114, sx * (w / 2 - 0.05), 0, 0, { parent: g, shadow: false }); return g; },
    // something worn on a head (dark lenses, headphones): pieces on the head bone, taken off when the step ends
    wear8(id, kind) {
      const r = this.rig(id); let hb = null; try { hb = r && r.mouthAnchor && r.mouthAnchor.parent; } catch (e) { hb = null; } if (!hb) return null; const T3 = this.H.T, g = new T3.Group(); hb.add(g);
      const M = (w, h, d, c, x, y, z, o) => { const m = new T3.Mesh(new T3.BoxGeometry(w, h, d), this.mat(c, o)); m.position.set(x, y, z); m.userData.c7 = true; g.add(m); return m; };
      if (kind === 'shades') { for (const sx of [-1, 1]) { M(0.062, 0.044, 0.012, 0x0b0c0e, sx * 0.04, 0.152, 0.116, { rough: 0.15, metal: 0.6 }); M(0.008, 0.012, 0.1, 0x0b0c0e, sx * 0.086, 0.158, 0.064); } M(0.03, 0.01, 0.012, 0x0b0c0e, 0, 0.16, 0.116); }
      else { for (const sx of [-1, 1]) { M(0.035, 0.082, 0.082, 0x1c1d21, sx * 0.104, 0.142, 0.012, { rough: 0.5 }); M(0.012, 0.1, 0.03, 0x1c1d21, sx * 0.1, 0.212, 0.012).rotation.z = sx * 0.34; } M(0.19, 0.022, 0.034, 0x1c1d21, 0, 0.268, 0.012, { rough: 0.5 }); for (const sx of [-1, 1]) M(0.012, 0.05, 0.05, 0xd8b45a, sx * 0.124, 0.142, 0.012, { metal: 0.7, rough: 0.3 }); }
      this.onLeave(() => { try { hb.remove(g); g.traverse(ob => { if (ob.isMesh) { ob.geometry.dispose(); ob.material.dispose(); } }); } catch (e) {} });
      return g;
    },
    // the jet in the air over Israel: the parked one's own shape where it could be copied, else a plain one of the same colours
    jet8(geo) {
      const T3 = this.H.T, g = new T3.Group(); let m = null;
      if (geo) { try { m = HLAKit.mesh(geo, 'paint'); } catch (e) { m = null; } if (!m) { try { m = new T3.Mesh(geo, new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.15 })); } catch (e) { m = null; } } }
      if (m) { m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; m.position.y = -2.9; g.add(m); }
      else {
        const P = { parent: g, shadow: false }, body = this.cyl(1.3, 22, 0xf1f0ec, 0, -11, 0, Object.assign({ rx: PI / 2, rough: 0.3 }, P)); body.position.set(0, 0, 0.5);
        const nose = this.cyl(1.3, 4.5, 0xf1f0ec, 0, 0, 0, Object.assign({ r2: 0.12, rx: PI / 2, rough: 0.3 }, P)); nose.position.set(0, -0.1, 13.7); const tail = this.cyl(0.4, 6, 0xf1f0ec, 0, 0, 0, Object.assign({ r2: 1.3, rx: PI / 2, rough: 0.3 }, P)); tail.position.set(0, 0.35, -13.4);
        for (const sx of [-1, 1]) { const wg = this.box(14, 0.22, 3.4, 0xe8e6e0, 0, 0, 0, P); wg.position.set(sx * 7.4, -0.55, -1.2); wg.rotation.y = sx * 0.36; wg.rotation.z = sx * 0.05; const en = this.cyl(0.6, 4.6, 0xe8e6e0, 0, 0, 0, Object.assign({ rx: PI / 2 }, P)); en.position.set(sx * 2.2, 0.7, -8.5); }
        const fin = this.box(0.2, 5, 3.6, 0x2c2e33, 0, 0, 0, P); fin.position.set(0, 3.6, -11.2); fin.rotation.x = -0.5; const st = this.box(8.8, 0.14, 1.9, 0x2c2e33, 0, 0, 0, P); st.position.set(0, 6.2, -14);
      }
      this.own(g); return g;
    }
  });

  /* ---- the apron, 06:45 */
  def8('h_lax', 'la', null, function () {
    const run = this.run, W = this.useMap('dawn', 0); if (!W) return; const B = this.T.bot;
    this.cine(false); this.music('st_drive', 0.3); this.amb(0.5, { airfield: 1 }); this.fadeIn(1.0); this.card8(2, 4.2); try { W.jet.park(); } catch (e) {}
    const stairs = this.airstair8(), SUN = [FOOT.x - 3.1, FOOT.z + 9.8], G0 = [FOOT.x - 15, FOOT.z + 26];   // he starts 30 m out; the straight line to the steps is kept clear
    // who waits where: the six by the steps with their bags, Victor's man at the foot, Sunny by her car on the way
    const CREW = [['erez', FOOT.x - 2.85, FOOT.z + 0.9, -2.3, 'talk', 0.5], ['ido', FOOT.x - 3.95, FOOT.z + 1.65, 0.9, 'idle', 1], ['yoav', FOOT.x + 0.35, FOOT.z + 4.25, 2.9, 'phone', 1], ['hadar', FOOT.x + 1.8, FOOT.z + 3.35, -2.6, 'crossed', 0.2], ['nehorai', FOOT.x - 4.9, FOOT.z + 4.1, -1.1, 'talk', 1.1], ['dolev', FOOT.x - 6.25, FOOT.z + 4.45, 2.0, 'talk', 0.7]];
    const blocks = [{ x0: JET.x - 15.4, x1: JET.x + 15.4, z0: JET.z - 1.75, z1: JET.z + 1.75 }, { x0: JET.x - 2.7, x1: JET.x + 4.4, z0: JET.z - 14.3, z1: JET.z + 14.3 }, stairs];
    for (const [id, x, z, h, p, k] of CREW) { this.place(id, x, 0, z, h, p, k); blocks.push({ x0: x - 0.12, x1: x + 0.12, z0: z - 0.12, z1: z + 0.12 }); }
    this.place('suit1', FOOT.x + 2.15, 0, FOOT.z + 1.45, -2.4, 'guard', 0.4); blocks.push({ x0: FOOT.x + 2.03, x1: FOOT.x + 2.27, z0: FOOT.z + 1.33, z1: FOOT.z + 1.57 });
    const sr = this.place('sunny', SUN[0], 0, SUN[1], 2.5, 'crossed', 0.2); blocks.push({ x0: SUN[0] - 0.12, x1: SUN[0] + 0.12, z0: SUN[1] - 0.12, z1: SUN[1] + 0.12 }); this.bandage();
    for (const [x, z, ry, c, big] of [[FOOT.x - 3.4, FOOT.z + 0.5, 0.4, 0x23364a, 1], [FOOT.x - 4.6, FOOT.z + 2.2, -0.5, 0x3a3d42, 0], [FOOT.x + 0.9, FOOT.z + 4.9, 0.9, 0x6b2a22, 1], [FOOT.x + 2.5, FOOT.z + 3.6, 0.2, 0x1d1f23, 0], [FOOT.x - 5.5, FOOT.z + 4.7, 1.3, 0x2f4a36, 1], [FOOT.x - 6.9, FOOT.z + 5.1, -0.8, 0x4a4032, 1]]) { this.bag8(x, 0, z, ry, c, big); blocks.push({ x0: x - 0.05, x1: x + 0.05, z0: z - 0.05, z1: z + 0.05 }); }
    // the cars that brought them: the crew's own, Sunny's, Victor's
    const cars = [[null, G0[0] - 4.4, G0[1] - 1.4, PI, 2.6, 1.2], ['sport', FOOT.x - 1.5, FOOT.z + 13.6, 2.62, 2.5, 1.1], ['suv', FOOT.x - 15.5, FOOT.z - 1.5, PI / 2, 2.7, 1.2]];
    for (const [kind, x, z, h, hl, hw] of cars) {
      let c = null; if (kind) c = this.veh(kind, kind === 'suv' ? '#15181d' : '#e9e2d0', x, z, h, { seed: kind === 'suv' ? 4 : 9, lights: false });
      else { try { const R = this.ride7(this.base().ride); if (R && R.rig) { c = R.rig; c.group.position.set(x, W.ground(x, z), z); c.group.rotation.y = h; W.scene.add(c.group); this.props.push(c); } } catch (e) { console.error(e); } }
      if (c) { const r = Math.max(hl * Math.abs(Math.sin(h)) + hw * Math.abs(Math.cos(h)), 1.3), q = Math.max(hl * Math.abs(Math.cos(h)) + hw * Math.abs(Math.sin(h)), 1.3); blocks.push({ x0: x - r, x1: x + r, z0: z - q, z1: z + q }); }
    }
    const yaw0 = Math.atan2(FOOT.x - G0[0], FOOT.z - G0[1]), w = this.walker({ x: G0[0], z: G0[1], y: 0, yaw: yaw0, rig: this.rig('gefen'), speed: 3, eye: 1.55, dist: 4.2, fov: 58, bounds: { x0: 2700, x1: 2850, z0: 1100, z1: 1240 }, blocks });
    this.put('gefen', w.x, 0, w.z, w.yaw, 'idle'); this.obj('c8_o2', ['c8_o2a']); this.tip7('c8_h_lax', 9);
    const jetS = d => { try { if (window.HAudio && HAudio.jet) HAudio.jet({ thrust: 0.25, speed: 0, ground: true, dist: d, inside: 0, level: 0.5 }); } catch (e) {} };
    this.onLeave(() => { try { if (window.HAudio && HAudio.jet) HAudio.jet({ on: false }); } catch (e) {} });
    let key = '', busy = false, pan = false, bt = 0, said = false, up = null, upT = 0;
    const board = () => {
      if (busy) return; busy = true; pan = false; w.off = true; this.walk = null; this.sticks = false; this.lookOn(false); this.btns(null); this.labelsOff(); this.tipLine(''); this.cine(true);
      this._keep8 = this.laKeep8();                                             // what Los Angeles holds, as it stands at the foot of the steps
      const gx = FOOT.x + 0.1, gz = FOOT.z + 0.5, sx = FOOT.x - 1.5, sz = FOOT.z + 2.4, gh = Math.atan2(sx - gx, sz - gz);
      this.put('gefen', gx, 0, gz, gh, 'idle'); this.put('sunny', sx, 0, sz, gh + PI, 'talk', 0.6); this.obj('c8_o2', []);
      const end = () => { if (run !== this.run) return; this.skipFn = null; this.sfx('jetDoor', { vol: 0.6 }); this.cut(() => this.go('h_flight'), 0.7); };
      this.skipFn = () => { this.cutLines(); end(); };
      this.cam([gx + 1.7, 1.66, gz - 0.9], [sx, 1.46, sz], 40);
      this.lines([0.5, ['sunny', 'c8_2_s1'], () => { this.pose('sunny', 'crossed', 0.2); this.pose('gefen', 'talk', 0.5); this.cam([sx - 0.9, 1.62, sz + 1.5], [gx, 1.5, gz], 38); }, ['gefen', 'c8_2_g1'], 0.35, () => {
        if (run !== this.run) return; this.pose('gefen', 'walk'); this.cam([FOOT.x - 9.5, 1.9, FOOT.z + 6.5], [FOOT.x, 1.9, JET.z + 2.2], 36); this.camTo([FOOT.x - 8.2, 2.2, FOOT.z + 5.4], [FOOT.x, 2.1, JET.z + 2.0], 34, 3.4);
        up = this.rig('gefen'); upT = 0; up.group.position.set(FOOT.x, 0, FOOT.z + 0.4); up.group.rotation.y = PI;
        for (const [id, x, z] of CREW) { const d = hyp(x - FOOT.x, z - FOOT.z); this.walkTo(id, FOOT.x + (x - FOOT.x) * 0.3, FOOT.z + 0.9 + (z - FOOT.z) * 0.35, 2.2 + d * 0.25, 'walk'); }
        this.at(this.k(3.1), end);
      }]);
    };
    const ask = () => { if (busy || pan) return; pan = true; w.off = true; key = ''; this.sfx('ui'); this.ask8({ title: t('c8_2_noteT'), text: t('c8_2_note'), yes: t('c8_2_board'), no: t('c8_2_wait'), onYes: board, onNo: () => { this.at(0.2, () => { if (run !== this.run || busy) return; pan = false; w.off = false; key = ''; }); } }); };
    this.sceneTick = dt => {
      this.rigsTick(dt); this.movesTick(dt); const dj = hyp(w.x - JET.x, w.z - JET.z); jetS(Math.max(6, dj));
      if (up) { upT += dt; const g = up.group, z = Math.max(JET.z + 1.25, FOOT.z + 0.4 - upT * 1.25); g.position.z = z; g.position.y = this.stairY8(FOOT.x, z); if (z < JET.z + 1.3) g.visible = false; return; }
      if (busy) return;
      if (!w.off) { w.speed = Input.keys.has('ShiftLeft') || Input.keys.has('ShiftRight') || (Input.touchMode && w.moving > 0.92) ? 5.6 : 3; if (w.rig && w.rig.c7 && w.moving > 0.3 && w.speed > 4) w.rig.c7.pose = 'run'; }
      const df = hyp(w.x - FOOT.x, w.z - (FOOT.z + 0.7)), ds = hyp(w.x - SUN[0], w.z - SUN[1]), near = df < 2.5;
      if (sr && ds < 9) { sr.group.rotation.y = Math.atan2(w.x - SUN[0], w.z - SUN[1]); if (ds < 3.2 && !said && !pan) { said = true; this.pose('sunny', 'talk', 0.6); this.say('sunny', 'c8_2_su', { bark: true }); this.at(2.6, () => { if (run === this.run && !busy) this.pose('sunny', 'crossed', 0.2); }); } }
      this.label(0, pan ? null : this.toScreen(FOOT.x, 4.9, JET.z + 1.4), t('c8_m_jet') + (near ? '' : ' · ' + Math.round(df) + (LANG === 'he' ? ' מ׳' : ' m')), near ? '#7dffb0' : '#ffd23f');
      this.label(1, pan || ds > 40 ? null : this.toScreen(SUN[0], 2.05, SUN[1]), t('c8_m_sunny'), '#ffd23a');
      const k = pan ? 'p' : near ? 'n' : '-'; if (k !== key) { key = k; this.btns(near && !pan ? [{ id: 'use', text: t(Input.touchMode ? 'c8_b_boardT' : 'c8_b_board'), keys: ['KeyE'], noKbd: true, fn: ask }] : null, true); }
      if (B) { bt += dt; const dx = FOOT.x - w.x, dz = FOOT.z + 0.9 - w.z, d = hyp(dx, dz); if (d > 0.6) { const sp = Math.min(d, 9 * dt); w.x += dx / d * sp; w.z += dz / d * sp; w.yaw = Math.atan2(dx, dz); w.rig.group.position.set(w.x, 0, w.z); w.rig.group.rotation.y = w.yaw; w.rig.c7.pose = 'run'; } else if (bt > 1.2 && !busy) board(); }
    };
    this.info = () => ({ x: +w.x.toFixed(1), z: +w.z.toFixed(1), df: +hyp(w.x - FOOT.x, w.z - (FOOT.z + 0.7)).toFixed(1), pan, busy, off: !!w.off, key, keep: this._keep8 ? Object.keys(this._keep8).length : 0 });
  });

  /* ---- in the air: the cabin */
  def8('h_flight', 'la', null, function () {
    const run = this.run, T3 = this.H.T;
    try { const W0 = this.world(), jm = W0 && W0.jet && W0.jet.group && W0.jet.group.children[0]; if (jm && jm.geometry && !this._jetGeo8) this._jetGeo8 = jm.geometry.clone(); } catch (e) { this._jetGeo8 = null; }
    const sc = this.useRoom({ bg: 0x9cc4ec, fog: [0xc6dcee, 1600, 9500], sky: 0xe8edf4, gnd: 0x5a4a3a, amb: 0.33, sunC: 0xfff0d8, sun: 0.4, exposure: 0.95, grade: 0.08, bloomTh: 1.06 });   // no bloom here: the bright windows would wash the whole cabin
    { const c = this.H.camera; c.far = 9800; c.updateProjectionMatrix(); try { this.roomL.sun.position.set(-6, 5, -3); } catch (e) {} }   // the room mode ends at 400 m; the sky outside these windows does not
    this.cine(true); this.music('st_drive', 0.2); this.amb(0); this.fadeIn(1.0);
    const WALL = 0xe4ddd0, LOWW = 0xc4b9a6, LEATHER = 0x8a5226, LEATH2 = 0x6e3f1c, WOOD = 0x40271a, DARK = 0x1e1b19, GOLD = 0xc9a24a, HX = 1.3, HY = 2.02, HZ = 6.4, WY = 1.18, WP = 1.3;
    // outside: the sky, the sea far below with the shore ahead, a broken deck of cloud over it, puffs that drift past the windows
    const basic = (map, o) => new T3.MeshBasicMaterial(Object.assign({ map, toneMapped: false }, o || {}));
    { const sky = new T3.Mesh(new T3.SphereGeometry(9000, 24, 14), basic(this.tex(8, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1c4c9c'); g.addColorStop(0.3, '#3f7fd0'); g.addColorStop(0.46, '#8fbdea'); g.addColorStop(0.5, '#c8dff2'); g.addColorStop(0.54, '#d9e8f3'); g.addColorStop(1, '#d9e8f3'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), { side: T3.BackSide, fog: false })); sky.userData.c7 = true; this.own(sky); }
    const rnd = s0 => { let s = s0; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
    const seaT = this.tex(512, 512, (c, w, h) => { const r = rnd(11), shore = x => h * 0.3 + 10 * Math.sin(x * 0.021) + 6 * Math.sin(x * 0.06 + 1.3);
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3f86b4'); g.addColorStop(1, '#1f5f92'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(255,255,255,0.07)'; c.lineWidth = 1; for (let i = 0; i < 240; i++) { const x = r() * w, y = h * 0.3 + r() * h * 0.7, q = 6 + r() * 22; c.beginPath(); c.moveTo(x, y); c.lineTo(x + q, y + 1); c.stroke(); }
      c.fillStyle = '#8c8660'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); for (let x = w; x >= 0; x -= 4) c.lineTo(x, shore(x)); c.closePath(); c.fill();                          // the land ahead
      for (let i = 0; i < 520; i++) { const x = r() * w, y = r() * (shore(x) - 5); c.fillStyle = r() < 0.5 ? 'rgba(84,112,62,0.7)' : r() < 0.6 ? 'rgba(214,210,200,0.8)' : 'rgba(150,124,84,0.6)'; const q = 2 + r() * 7; c.fillRect(x, y, q, q * (0.5 + r())); }
      for (let i = 0; i < 380; i++) { const x = r() * w, y = shore(x) - 3 - r() * 26; c.fillStyle = 'rgba(232,229,222,0.85)'; c.fillRect(x, y, 1.5 + r() * 3, 1.5 + r() * 3); }        // the city at the water
      c.strokeStyle = '#eadfb8'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= w; x += 4) { const y = shore(x); if (x) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();       // the beach
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1.2; c.beginPath(); for (let x = 0; x <= w; x += 4) { const y = shore(x) + 2.6; if (x) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); });
    const sea = new T3.Mesh(new T3.PlaneGeometry(16000, 16000), basic(seaT)); sea.rotation.x = -PI / 2; sea.position.set(0, -900, -1200); sea.userData.c7 = true; this.own(sea);
    const deckT = this.tex(512, 512, (c, w, h) => { const r = rnd(7); c.clearRect(0, 0, w, h); const blob = (x, y, q, a) => { for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { const g = c.createRadialGradient(x + ox, y + oy, 1, x + ox, y + oy, q); g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(0.6, 'rgba(250,252,255,' + (a * 0.7) + ')'); g.addColorStop(1, 'rgba(245,250,255,0)'); c.fillStyle = g; c.fillRect(x + ox - q, y + oy - q, q * 2, q * 2); } };
      for (let i = 0; i < 46; i++) { const cx = r() * w, cy = r() * h, n = 5 + ((r() * 7) | 0); for (let j = 0; j < n; j++) blob(cx + (r() - 0.5) * 90, cy + (r() - 0.5) * 60, 18 + r() * 34, 0.95); }
      c.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, q = 8 + r() * 26; const g = c.createRadialGradient(x, y, 1, x, y, q); g.addColorStop(0, 'rgba(160,182,206,0.45)'); g.addColorStop(1, 'rgba(160,182,206,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); } c.globalCompositeOperation = 'source-over'; });
    deckT.wrapS = deckT.wrapT = T3.RepeatWrapping; deckT.repeat.set(5, 5);
    const deckM = basic(deckT, { transparent: true, depthWrite: false, opacity: 1 }), deck = new T3.Mesh(new T3.PlaneGeometry(14000, 14000), deckM); deck.rotation.x = -PI / 2; deck.position.y = -300; deck.renderOrder = 2; deck.userData.c7 = true; this.own(deck);
    const puffT = this.tex(128, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.5, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    const puffs = []; { const r = rnd(3), pm = new T3.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false, fog: false, toneMapped: false });
      for (let i = 0; i < 30; i++) { const sp = new T3.Sprite(pm), side = i % 2 ? 1 : -1, q = 70 + r() * 170; sp.scale.set(q * 2.4, q, 1); sp.position.set(side * (260 + r() * 900), -150 + r() * 110, -1400 + r() * 2800); sp.userData.v = 95 + r() * 50; sp.renderOrder = 3; this.own(sp); puffs.push(sp); } }
    // the shell: the carpet, walls with a window every 1.3 m, the canted upper panels, the ceiling with its light strips, the two bulkheads
    this.box(HX * 2, 0.06, HZ * 2, 0x1c2130, 0, -0.06, 0, { rough: 0.95, shadow: false }); this.box(0.56, 0.012, HZ * 2, 0x283046, 0, 0, 0, { rough: 0.95, shadow: false });
    const winT = this.tex(128, 128, (c, w, h) => { c.fillStyle = '#e4ddd0'; c.fillRect(0, 0, w, h); const x0 = 17, y0 = 21, x1 = w - 17, y1 = h - 21, q = 26, path = () => { c.beginPath(); c.moveTo(x0 + q, y0); c.arcTo(x1, y0, x1, y1, q); c.arcTo(x1, y1, x0, y1, q); c.arcTo(x0, y1, x0, y0, q); c.arcTo(x0, y0, x1, y0, q); c.closePath(); };
      c.globalCompositeOperation = 'destination-out'; path(); c.fill(); c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#9c917c'; c.lineWidth = 6; path(); c.stroke(); });
    const winM = new T3.MeshStandardMaterial({ map: winT, alphaTest: 0.5, roughness: 0.8, side: T3.DoubleSide });
    for (const sx of [-1, 1]) {
      this.box(0.06, WY - 0.2, HZ * 2, LOWW, sx * (HX + 0.03), 0, 0, { rough: 0.85, shadow: false }); this.box(0.03, 0.07, HZ * 2, WOOD, sx * (HX - 0.015), WY - 0.3, 0, { rough: 0.4, shadow: false }); this.box(0.012, 0.012, HZ * 2, GOLD, sx * (HX - 0.036), WY - 0.31, 0, { rough: 0.3, metal: 0.8, shadow: false });
      this.box(0.06, 0.3, HZ * 2, WALL, sx * (HX + 0.03), WY + 0.2, 0, { rough: 0.85, shadow: false });
      const cant = this.box(0.68, 0.05, HZ * 2, 0xece6da, sx * (HX - 0.27), 1.85, 0, { rough: 0.9, shadow: false }); cant.rotation.z = -sx * 0.66; this.box(0.05, 0.02, HZ * 2, 0xfff3d8, sx * 0.66, HY - 0.04, 0, { emissive: 0xffe9c0, glow: 1.0, shadow: false });
      for (let z = -HZ + 1.2; z < HZ - 0.5; z += WP) { this.box(0.06, 0.42, WP - 0.46, WALL, sx * (HX + 0.03), WY - 0.21, z + WP / 2, { rough: 0.85, shadow: false }); const m = new T3.Mesh(new T3.PlaneGeometry(0.5, 0.46), winM); m.position.set(sx * (HX - 0.005), WY, z); m.rotation.y = -sx * PI / 2; m.userData.c7 = true; this.own(m); }
      this.box(0.06, 0.42, 0.97, WALL, sx * (HX + 0.03), WY - 0.21, -HZ + 0.485, { rough: 0.85, shadow: false });
    }
    this.box(1.4, 0.05, HZ * 2, 0xefeadf, 0, HY, 0, { rough: 0.9, shadow: false });
    for (const sz of [-1, 1]) { this.box(HX * 2, HY, 0.08, 0xd9d0bf, 0, 0, sz * HZ, { rough: 0.85, shadow: false }); this.box(0.72, 1.82, 0.03, sz < 0 ? 0x33241a : WOOD, sz < 0 ? 0 : -0.4, 0, sz * (HZ - 0.05), { rough: 0.45, shadow: false }); }
    this.box(1.3, 0.92, 0.6, WOOD, 0.55, 0, HZ - 0.4, { rough: 0.4 }); this.box(1.34, 0.03, 0.64, 0x1d1c1b, 0.55, 0.92, HZ - 0.4, { rough: 0.25, metal: 0.3 });
    for (const z of [-4.2, -0.4, 3.4]) this.lamp(0xffe2bc, 0.2, 7, 0, 1.8, z);
    // seats: a chair (the sitter faces its local +z), a divan along a wall
    const chair = (x, z, h) => { const g = new T3.Group(); g.position.set(x, 0, z); g.rotation.y = h; this.own(g); const P = { parent: g, rough: 0.5 };
      this.box(0.4, 0.14, 0.4, DARK, 0, 0, 0, { parent: g, metal: 0.4 }); this.box(0.58, 0.3, 0.56, LEATHER, 0, 0.14, 0.02, P); this.box(0.56, 0.8, 0.13, LEATHER, 0, 0.4, -0.33, Object.assign({ rx: -0.14 }, P)); this.box(0.34, 0.2, 0.1, LEATH2, 0, 1.12, -0.44, Object.assign({ rx: -0.14 }, P));
      for (const sx of [-1, 1]) { this.box(0.09, 0.2, 0.5, LEATH2, sx * 0.335, 0.44, 0, P); this.box(0.1, 0.015, 0.5, WOOD, sx * 0.335, 0.64, 0, { parent: g, rough: 0.35, shadow: false }); } return g; };
    const divan = (x, z, len, sx) => { this.box(0.66, 0.3, len, LEATHER, x, 0.14, z, { rough: 0.5 }); this.box(0.6, 0.14, len - 0.1, DARK, x, 0, z, { metal: 0.3 }); this.box(0.14, 0.52, len, LEATH2, x + sx * 0.28, 0.44, z, { rough: 0.5 }); for (const k of [-1, 1]) this.box(0.66, 0.24, 0.1, LEATH2, x, 0.44, z + k * (len / 2 - 0.05), { rough: 0.5 }); };
    chair(-0.86, -3.6, PI); chair(-0.86, -1.7, PI); chair(0.86, -4.5, PI); chair(0.86, -2.5, 0); chair(0.86, -0.9, PI); chair(0.86, 1.0, PI); divan(-0.95, 1.6, 2.2, -1); divan(0.95, 3.75, 2.3, 1);
    // the card table (Erez and Ido), the low table with the meals (Nehorai and Dolev)
    this.box(0.62, 0.035, 0.72, WOOD, 0.86, 0.63, -1.7, { rough: 0.25 }); this.box(0.64, 0.008, 0.74, GOLD, 0.86, 0.622, -1.7, { rough: 0.3, metal: 0.8, shadow: false }); this.box(0.1, 0.63, 0.1, DARK, 0.86, 0, -1.7, { metal: 0.5 });
    for (let i = 0; i < 5; i++) { const cd = this.box(0.058, 0.002, 0.086, 0xf7f5ee, 0.76 + i * 0.05, 0.667, -1.86, { shadow: false, rough: 0.5 }); cd.rotation.y = -0.3 + i * 0.15; } for (let i = 0; i < 4; i++) { const cd = this.box(0.058, 0.002, 0.086, i % 2 ? 0x8e1420 : 0x1d3a6a, 0.78 + i * 0.055, 0.667, -1.52, { shadow: false, rough: 0.5 }); cd.rotation.y = PI + 0.2 - i * 0.12; }
    this.box(0.06, 0.03, 0.088, 0x8e1420, 1.04, 0.665, -1.7, { shadow: false }); for (const [x, z, c, n] of [[0.66, -1.78, 0xc8321e, 5], [0.7, -1.7, 0x1e7a4a, 3], [1.02, -1.56, 0x24507a, 2]]) this.cyl(0.02, 0.006 * n, c, x, 0.665, z, { seg: 10 });
    this.box(0.42, 0.03, 1.3, WOOD, 0.02, 0.47, 1.6, { rough: 0.25 }); for (const z of [1.1, 2.1]) this.box(0.08, 0.47, 0.08, DARK, 0.02, 0, z, { metal: 0.5 });
    for (const [z, full] of [[1.2, 1], [2.02, 0]]) { this.box(0.34, 0.014, 0.26, 0x8f949a, 0.0, 0.5, z, { metal: 0.3, rough: 0.5, shadow: false }); this.cyl(0.085, 0.012, 0xf4f4f0, -0.05, 0.514, z - 0.02, { seg: 18 }); if (full) this.cyl(0.06, 0.02, 0xcaa46a, -0.05, 0.526, z - 0.02, { seg: 12 }); this.cyl(0.028, 0.08, 0xdfe6ea, 0.12, 0.514, z + 0.08, { seg: 10 }); }
    for (let i = 0; i < 2; i++) this.box(0.17, 0.035, 0.12, 0xc9ccd0, 0.1, 0.514 + i * 0.036, 2.3, { metal: 0.6, rough: 0.35, shadow: false });
    // the seven
    const SEAT = [];
    const sit = (id, x, z, h, pose, k, o) => { const r = this.rig(id); if (!r) return null; r.base = 'sitLow'; r.seatY = 0.44; if (o) { r.surfY = o.surfY; r.surfZ = o.surfZ; } SEAT.push(r); return this.place(id, x, 0, z, h, pose, k); };
    this.onLeave(() => { for (const r of SEAT) { r.base = undefined; r.seatY = undefined; r.surfY = undefined; r.surfZ = undefined; } });
    sit('gefen', -0.86, -3.58, PI + 0.3, 'sitLow', 0.25); this.bandage();
    sit('erez', 0.86, -2.48, 0, 'board', () => (this.rigT * 0.3) % 1, { surfY: 0.665, surfZ: 0.6 }); sit('ido', 0.86, -0.92, PI, 'sitLow', 1.15, { surfY: 0.665, surfZ: 0.6 });
    sit('nehorai', -0.92, 1.15, PI / 2 + 0.2, 'talk', 0.2); sit('dolev', -0.92, 2.05, PI / 2 - 0.25, 'sitLow', 1.0);
    sit('hadar', 0.86, 1.02, PI, 'sitLow', 0.05); this.wear8('hadar', 'phones');
    { const r = this.rig('yoav'); if (r) { this.place('yoav', 0.95, 0.44, 3.8, 0, 'sleep', 1); this.wear8('yoav', 'shades');   // asleep under a blanket
        for (const [w, hh, len, z, ry, rz, c] of [[0.6, 0.3, 0.62, 3.66, 0.03, 0.03, 0x22335a], [0.57, 0.25, 0.5, 4.2, -0.04, -0.03, 0x1f3054], [0.52, 0.2, 0.46, 4.66, 0.03, 0.04, 0x22335a]]) { const b = this.box(w, hh, len, c, 0.95, 0.44, z, { rough: 0.97, shadow: false }); b.rotation.y = ry; b.rotation.z = rz; }
        const f = this.box(0.6, 0.05, 0.2, 0x3d5a96, 0.95, 0.735, 3.42, { rough: 0.95, shadow: false }); f.rotation.x = 0.22; } }
    const jetS = () => { try { if (window.HAudio && HAudio.jet) HAudio.jet({ thrust: 0.6, speed: 230, ground: false, inside: 1, dist: 0, level: 0.5 }); } catch (e) {} };
    this.onLeave(() => { try { if (window.HAudio && HAudio.jet) HAudio.jet({ on: false }); } catch (e) {} });
    let nod = 0, gy = 0.8, gyT = 0.8, clear = 0; const gr0 = this.rig('gefen'), WIN = new T3.Vector3(-9, 0.2, -8.5), CREW = new T3.Vector3(0.7, 1.15, -1.2);
    const look = on => { gyT = on ? 0.8 : -0.5; try { if (gr0 && gr0.lookAt) gr0.lookAt(on ? WIN : CREW, 1); } catch (e) {} }; look(true); this.onLeave(() => { try { if (gr0 && gr0.lookAt) gr0.lookAt(null); } catch (e) {} });   // his head: out of the window, or back to the others
    this.sceneTick = dt => {
      this.rigsTick(dt); this.movesTick(dt); jetS(); deckT.offset.y += dt * 0.07; seaT.offset.y += dt * 0.0036;   // the cloud runs back under us, the shore comes nearer
      for (const p of puffs) { p.position.z += p.userData.v * dt; if (p.position.z > 1400) p.position.z -= 2800; }
      deckM.opacity = lerp(deckM.opacity, clear ? 0.1 : 1, 1 - Math.exp(-dt * 1.4)); if (clear) for (const p of puffs) p.material.opacity = Math.max(0.25, p.material.opacity - dt * 0.5);
      nod += dt; const hr = this.rig('hadar'); if (hr && hr.c7 && hr.c7.pose === 'sitLow') { try { hr.mouthAnchor.parent.rotation.x += 0.07 * Math.sin(nod * 5.4); } catch (e) {} }
      gy = lerp(gy, gyT, 1 - Math.exp(-dt * 3)); if (gr0 && !gr0.lookAt) { try { gr0.mouthAnchor.parent.rotation.y += gy; } catch (e) {} }
    };
    seaT.wrapS = seaT.wrapT = T3.ClampToEdgeWrapping;
    const end = () => { if (run !== this.run) return; this.skipFn = null; this.cut(() => this.go('h_coast'), 0.6); };
    this.skipFn = () => { this.cutLines(); end(); };
    const OUT = [-1.02, 1.24, -3.72];   // at his window, looking out
    this.cam([0.1, 1.55, -5.6], [0, 0.95, 3], 62); this.camTo([0.1, 1.5, -4.7], [0, 0.95, 3], 60, 3.0); this.at(this.k(0.5), () => { if (run === this.run) this.sfx('cabinDing', { vol: 0.5 }); });
    this.lines([2.3,
      () => { this.cam([0.22, 1.28, -0.62], [0.86, 1.08, -2.48], 46); }, 0.5, () => { this.pose('erez', 'talk', 1.1); this.sfx('pop', { vol: 0.25 }); }, ['erez', 'c8_2_e1'],
      () => { this.pose('erez', 'laugh', 0.7); this.pose('ido', 'talk', 1.2); this.cam([-0.55, 1.22, -2.75], [0.86, 1.02, -0.95], 44); }, ['ido', 'c8_2_i1'],
      () => { this.pose('ido', 'sitLow', 1.15); this.pose('erez', 'board', () => (this.rigT * 0.3) % 1); this.cam([0.5, 1.22, 2.42], [-0.92, 0.98, 1.55], 60); this.pose('nehorai', 'talk', 0.9); }, 0.3, ['nehorai', 'c8_2_n1'],
      () => { this.pose('nehorai', 'talk', 0.2); this.pose('dolev', 'talk', 1.0); }, ['dolev', 'c8_2_d1'], () => { this.pose('dolev', 'sitLow', 1.25); this.pose('nehorai', 'talk', 1.3); }, ['nehorai', 'c8_2_n2'],
      () => { this.pose('nehorai', 'talk', 0.3); this.cam([-0.2, 1.24, -0.1], [0.86, 1.1, 1.0], 42); }, 0.7, () => this.pose('hadar', 'talk', 0.7), ['hadar', 'c8_2_h1'],
      () => { this.pose('hadar', 'sitLow', 0.05); this.cam([-0.25, 1.42, 2.9], [0.95, 0.62, 3.55], 50); }, 0.4, ['yoav', 'c8_2_y1'],
      () => { this.music('il_home', 0.6); this.cam([-2.6, 1.3, -4.6], [-0.95, 1.18, -3.65], 17); this.camTo([-2.52, 1.28, -4.76], [-0.95, 1.18, -3.65], 16, 3.2); }, 2.4,     // Gefen at his window, seen from outside
      () => { this.cam(OUT, [-9, -1.1, -9.5], 54); this.camTo(OUT, [-9, -1.8, -10.5], 50, 4.2); }, 3.2,                                                                              // what he sees: the clouds
      () => { this.sfx('cabinDing', { vol: 0.55 }); this.cam([0, 1.5, 4.9], [0, 1.08, -3], 50); this.camTo([0, 1.46, 3.9], [0, 1.08, -3], 48, 4.5); }, 0.6, ['pilot', 'c8_2_pl', { radio: true }],
      () => { clear = 1; look(false); this.music('il_home', 1.4); this.pose('gefen', 'talk', 0.8); this.cam([-0.12, 1.2, -4.6], [-0.9, 1.16, -3.62], 38); }, ['gefen', 'c8_2_g2'],
      () => { look(true); this.pose('gefen', 'sitLow', 0.25); for (const id of ['erez', 'ido', 'nehorai', 'dolev']) this.pose(id, 'sitLow', 0.5); this.cam(OUT, [-7, -3.2, -9.5], 52); this.camTo(OUT, [-7, -4.4, -9.5], 48, 3.2); }, 2.8], end);   // the sea, and the shore ahead
    this.info = () => ({ cabin: 1, puffs: puffs.length, geo: !!this._jetGeo8, deck: +deckM.opacity.toFixed(2) }); void sc;
  });

  /* ---- over the coast of Tel Aviv: the title */
  def8('h_coast', 'il', { at: APP.foc, preset: 'noon', r1: 4 }, function () {
    const run = this.run, W = this.useMap('noon', 0); if (!W) return; const T3 = this.H.T; this.onLeave(() => { try { if (HIL.wide) HIL.wide(0); } catch (e) {} });
    const fixed = this.laCheck8(this._keep8); this._keep8 = null; this.il8Set({ open: 1 });
    this.cine(true); this.music('il_home', 3); this.amb(0); this.fadeIn(1.4); try { if (HIL.plates) HIL.plates(true); } catch (e) {}
    const jet = this.jet8(this._jetGeo8), geo = this._jetGeo8; this._jetGeo8 = null; this.onLeave(() => { try { if (geo) geo.dispose(); } catch (e) {} try { if (window.HAudio && HAudio.jet) HAudio.jet({ on: false }); } catch (e) {} });
    const h = Math.atan2(APP.dx, APP.dz), S0 = [APP.end[0] - APP.dx * APP.len, APP.end[1] - APP.dz * APP.len], V = 98, lx = APP.dz, lz = -APP.dx;   // (lx, lz): to the left of the heading
    let tt = 0; const ttl = document.createElement('div'); ttl.className = 'c8-ttl'; ttl.dir = 'ltr'; ttl.innerHTML = '<b></b><span></span><i></i>'; const kept = ttl.querySelector('i'); kept.dir = LANG === 'he' ? 'rtl' : 'ltr'; ttl.querySelector('b').textContent = t('c8_2_ttl1'); { const sp = ttl.querySelector('span'); sp.textContent = t('c8_2_ttl2'); sp.dir = LANG === 'he' ? 'rtl' : 'ltr'; }
    this.css8(); if (this.$) this.$.root.appendChild(ttl); this.onLeave(() => ttl.remove());
    const pos = s => [S0[0] + APP.dx * s, 560 - s * 0.05, S0[1] + APP.dz * s];
    this.camFn = (dt, c) => {
      const s = Math.min(tt * V, APP.len + 600), p = pos(s), k = clamp(tt / 15, 0, 1), back = lerp(58, 40, k), side = lerp(20, 10, k), upY = lerp(13, 9, k);
      jet.position.set(p[0], p[1], p[2]); jet.rotation.set(0.035, h, 0.04 * Math.sin(tt * 0.5), 'YXZ');
      const e = [p[0] - APP.dx * back + lx * side, p[1] + upY, p[2] - APP.dz * back + lz * side], l = [p[0] + APP.dx * 260 - lx * 40, p[1] - 86, p[2] + APP.dz * 260 - lz * 40];
      this.putCam(c, e, l, lerp(46, 40, k)); const f = this.focus; f.x = APP.foc[0]; f.y = 0; f.z = APP.foc[1];   // the map keeps building the shore ahead, not the sea under the camera
    };
    const done = () => { if (run !== this.run) return; this.skipFn = null; this.cut(() => this.go('h_land'), 0.9); };
    this.skipFn = () => { this.cutLines(); done(); };
    this.sceneTick = dt => { tt += dt; try { if (window.HAudio && HAudio.jet) HAudio.jet({ thrust: 0.38, speed: V, ground: false, inside: 0, dist: 55, level: 0.6 }); } catch (e) {} };
    this.at(this.k(2.4), () => { if (run === this.run) ttl.classList.add('on'); });
    this.at(this.k(6.2), () => { if (run !== this.run) return; kept.textContent = this.keptLine8() + (fixed ? ' · ' + t('c8_t_fixed', { n: fixed }) : ''); kept.classList.add('on'); });   // what the notice at the steps promised, with the real numbers
    this.at(this.k(12.4), () => { if (run === this.run) ttl.classList.remove('on'); });
    this.at(this.k(14.2), done);
    this.info = () => ({ coast: 1, tt: +tt.toFixed(1), fixed, jet: !!jet, open: this.il8().open });
  });
})();
