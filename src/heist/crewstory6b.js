/* Chapter 6 "BLOOD IN HOLLYWOOD" (src/heist/crewstory6b.js): mission 2 "NO WAY BACK" (Yoav drives down the hills, Hadar shoots from
   the bed, the car takes real damage, two ways through, a van to change into), Erez Por's arrival, and mission 3 "CHILDHOOD
   FRIENDS" (the first fight as Erez, Nehorai to protect, the police, seven people in two cars to the garage Erez set up). */
(function () {
  'use strict';
  const S6 = window.HCrewStory6; if (!S6) return;
  const clamp = S6.clamp, lerp = S6.lerp, PI = Math.PI, foe = S6.foe;
  const HILL = { x: 620, z: -1560 }, FORK = { x: 581, z: -1060 }, CR = { x: 981, z: 60 }, SWAP = { x: 972.0, z: -330 }, SWAP_LX = 975.4, BLOCK = { x: 981, z: -700 }, GAR6 = { x: 1281, z: 1640 };
  S6.GAR6 = GAR6; S6.CR = CR;
  const ROUTE_A = [[HILL.x, HILL.z], [581, HILL.z], [FORK.x, FORK.z], [981, -1060], [981, CR.z + 40]];
  const ROUTE_B = [[HILL.x, HILL.z], [581, HILL.z], [FORK.x, FORK.z], [481, -1060], [481, -460], [981, -460], [981, CR.z + 40]];
  const VEH = { pickup: { color: '#3a4046', top: 0.72 }, van: { color: '#d9d4c8', top: 0.8 } };

  if (window.C6_TEXT) C6_TEXT({
    c6_o2: ['אין דרך חזרה', 'No way back'], c6_o2a: ['יואב: רד מהגבעות. Q מעביר להדר, שיורה מהארגז', 'Yoav: get down the hills. Q hands over to Hadar, who shoots from the bed'],
    c6_o2b: ['בחר מסלול בפיצול: השדרה או דרך המסילה', 'Pick a way at the fork: the boulevard or the rail road'], c6_o2c: ['הגע לנקודת המפגש באזור התעשייה', 'Get to the meeting point in the industrial zone'],
    c6_car: ['הרכב', 'CAR'], c6_wanted: ['מבוקשות ★★★★', 'WANTED ★★★★'], c6_wanted2: ['מבוקשות ★★★★★', 'WANTED ★★★★★'],
    c6_b_gun: ['הדר: לירות', 'Hadar: shoot'], c6_b_wheel: ['יואב: להגה', 'Yoav: drive'], c6_b_fire: ['אש', 'Fire'], c6_b_swap: ['להחליף רכב', 'Change car'],
    c6_h_drive: ['WASD נהיגה · רווח בלם יד · Q עוברים להדר', 'WASD drive · Space handbrake · Q switches to Hadar'], c6_h_driveT: ['מקל שמאל נהיגה · הכפתור מעביר להדר', 'Left stick drives · the button hands over to Hadar'],
    c6_h_gun: ['עכבר או חצים מכוונים · רווח או לחיצה יורים · Q חזרה להגה · יואב נוהג', 'Mouse or arrows aim · Space or a click fires · Q back to the wheel · Yoav drives'], c6_h_gunT: ['גררו כדי לכוון · כפתור האש יורה · יואב נוהג', 'Drag to aim · the fire button shoots · Yoav drives'],
    c6_rA: ['השדרה · מהירה, מחסום משטרה', 'THE BOULEVARD · fast, a police block'], c6_rB: ['דרך המסילה · צרה ושקטה', 'THE RAIL ROAD · narrow and quiet'], c6_m_meet: ['נקודת המפגש', 'MEETING POINT'], c6_m_swap: ['ואן חנוי', 'PARKED VAN'],
    c6_n_pol: ['קשר משטרתי', 'Police radio'],
    c6_2_y1: ['תחזיקו חזק. הירידה הזאת לא נבנתה לטנדר עם שישה אנשים.', 'Hold on. This hill was not built for a pickup with six people.'],
    c6_2_d1: ['קיבלתי נקודת מפגש. אזור התעשייה, ליד המסילה. אני מכוון אותך.', 'I got a meeting point. The industrial zone, by the rails. I will guide you.'],
    c6_2_g1: ['ממי קיבלת?', 'Got it from who?'], c6_2_d2: ['אחר כך. סע.', 'Later. Drive.'],
    c6_2_h1: ['שלושה מאחורינו. תן לי זווית ואני מורידה אותם.', 'Three behind us. Give me an angle and I take them off.'],
    c6_2_fork: ['פיצול. שמאלה השדרה, מהירה אבל המשטרה כבר שם. ימינה דרך המסילה, צרה ושקטה.', 'A fork. Left is the boulevard, fast but the police are already there. Right is the rail road, narrow and quiet.'],
    c6_2_pol: ['כל היחידות, ירי בהוליווד הילס. רכב בורח דרומה. מסוק באוויר.', 'All units, shots fired in the Hollywood Hills. A vehicle fleeing south. Air unit is up.'],
    c6_2_heli: ['מסוק. מצוין. חסר רק שידור חי.', 'A helicopter. Great. All we are missing is a live broadcast.'],
    c6_2_dmg1: ['הם מפרקים לי את האוטו!', 'They are taking my car apart!'], c6_2_dmg2: ['יש ואן חנוי בהמשך, מימין. מחליפים רכב או שנשארים פה.', 'There is a parked van ahead, on the right. We change cars or we stay here.'],
    c6_2_swapd: ['ואן. תמיד רציתי למות בוואן.', 'A van. I always wanted to die in a van.'], c6_2_kill: ['אחד פחות.', 'One less.'], c6_2_kill2: ['ביי.', 'Bye.'], c6_2_kill3: ['הבא בתור.', 'Next.'],
    c6_2_block: ['מחסום! יש רווח באמצע!', 'A roadblock! There is a gap in the middle!'], c6_2_rail: ['צר פה. אל תגרד לי את הקירות.', 'It is tight here. Do not scrape the walls.'],
    c6_2_d3: ['עוד שלוש מאות מטר. הוא אמר שיחכה שם.', 'Three hundred metres. He said he would be waiting there.'], c6_2_g2: ['מי זה הוא?!', 'Who is HE?!'],
    c6_2_tyre: ['הצמיג! אין לי הגה!', 'The tyre! I have no steering!'],
    c6_f_car: ['הרכב גמור', 'The car is done'], c6_f_carS: ['עברו להדר והורידו רודפים, או החליפו רכב בזמן.', 'Switch to Hadar and take pursuers off, or change cars in time.'],
    c6_f_caught: ['סגרו עליכם', 'They boxed you in'], c6_f_caughtS: ['אל תעמדו במקום. מי שנעצר, נתפס.', 'Do not stand still. Whoever stops gets caught.'],
    c6_t_seatH: ['הדר על הנשק · יואב נוהג', 'Hadar on the gun · Yoav drives'], c6_t_seatY: ['יואב על ההגה', 'Yoav at the wheel'], c6_t_swap: ['הרכב הוחלף', 'Car changed'],
    c6_t_rA: ['המסלול: השדרה', 'The way: the boulevard'], c6_t_rB: ['המסלול: דרך המסילה', 'The way: the rail road'],
    c6_r_g0: ['נוווו, כוסאמק!', 'Come ooon, damn it!'],
    c6_r_e1: ['תגיד לי יא חתיכת אידיוט, אתה עובר לאמריקה, מסתבך עם חצי מדינה ואפילו טלפון אתה לא מרים?!', 'Tell me, you absolute idiot, you move to America, get in trouble with half the country and you cannot even pick up the phone?!'],
    c6_r_g1: ['ארז?! מה אתה עושה פה יא משוגע?! טסת עד לפה מהארץ בשבילי?', 'Erez?! What are you doing here, you maniac?! You flew all the way from Israel for me?'],
    c6_r_e2: ['שמעתי שאח שלי בצרות. מה חשבת, שאני אשב בבית?', 'I heard my brother was in trouble. What did you think, that I would sit at home?'],
    c6_r_e3: ['יאללה, את החיבוקים נשמור לאחר כך!', 'Come on, we save the hugs for later!'],
    c6_o3: ['חברים מהילדות', 'Childhood friends'], c6_o3a: ['ארז: פרוץ את המצור סביב החבורה', 'Erez: break the siege around the crew'], c6_o3b: ['גל נוסף. הגן על נהוראי', 'Another wave. Protect Nehorai'],
    c6_o3c: ['המשטרה בדרך. הגע לרכב של ארז', 'The police are coming. Get to Erez\'s car'], c6_o3d: ['נער את המשטרה', 'Lose the police'], c6_o3e: ['סע למוסך שארז סידר בדרום העיר', 'Drive to the garage Erez set up in the south of town'],
    c6_t_unlock: ['ארז פור נפתח כדמות שחיקה קבועה', 'Erez Por is now a permanent playable character'], c6_u_car: ['להיכנס לרכב', 'Get in the car'], c6_m_gar: ['המוסך', 'THE GARAGE'],
    c6_3_e1: ['כולם מאחורי משהו! אני פותח לכם דרך.', 'Everybody behind something! I am opening a way for you.'], c6_3_i1: ['מי זה?', 'Who is that?'],
    c6_3_g1: ['חבר ילדות. אל תשאל, הוא יורה טוב.', 'A childhood friend. Do not ask, he shoots well.'], c6_3_d1: ['אמרתי לך שהוא יבוא.', 'I told you he would come.'],
    c6_3_g2: ['אתה קראת לו?!', 'YOU called him?!'], c6_3_d2: ['מישהו היה צריך.', 'Somebody had to.'],
    c6_3_h1: ['עוד רכב מהצד של המסילה!', 'Another car from the rail side!'], c6_3_n1: ['אני בסדר. בערך. תמשיכו.', 'I am fine. Sort of. Keep going.'], c6_3_fence: ['החבית ליד הגדר. פיצוץ שם פותח לנו את החצר.', 'The barrel by the fence. Blow it and the yard opens up for us.'],
    c6_3_h2: ['הצלף על המכולות. שלי.', 'The sniper on the containers. Mine.'],
    c6_3_y1: ['סירנות. הרבה.', 'Sirens. A lot of them.'], c6_3_e2: ['האוטו שלי ורכב השטח שלהם. שבעה אנשים, שני רכבים. זזים.', 'My car and their SUV. Seven people, two cars. We move.'],
    c6_3_e3: ['גפן, נהוראי והדר איתי. השאר עם יואב.', 'Gefen, Nehorai and Hadar with me. The rest with Yoav.'],
    c6_3_e4: ['יש לי מקום בדרום העיר. סידרתי אותו אתמול, לפני שנחתתם לי על הראש.', 'I have a place in the south of town. I set it up yesterday, before you all landed on my head.'],
    c6_3_x1: ['אני מאחוריכם. אל תאבדו אותי.', 'I am right behind you. Do not lose me.'], c6_3_g3: ['מתי הטיסה חזור?', 'When is your flight back?'], c6_3_e5: ['קניתי רק הלוך.', 'I only bought one way.'],
    c6_3_n2: ['אני מדמם לו על הריפוד.', 'I am bleeding on his seats.'], c6_3_e6: ['זה שכור.', 'It is a rental.'],
    c6_f_pol: ['המשטרה עצרה אתכם', 'The police stopped you'], c6_f_polS: ['שברו קו ראייה: סמטאות, פניות, לא בקו ישר.', 'Break their line of sight: alleys, turns, never a straight line.'], c6_h_lose: ['נערו את הניידות: פניות חדות וסמטאות עד שהמד מתרוקן', 'Lose the patrol cars: sharp turns and alleys until the meter empties'],
  });

  /* ============================================================================================ mission 2: the hills */
  S6.def('hills', function () {
    const run = this.run, F = this.save.flags, W0 = this.world(); if (!W0) { this.go('reveal'); return; }
    const res = this.hillsRes || null; this.hillsRes = null;          // a retry after the fork starts again from the fork
    if (!res) { F.veh = 'pickup'; F.route = null; this.persist(); }
    this.time('night', 0); this.music('la_chase', 1.4); this.amb(0.5, { la: 1, night: 1 });
    let kind = res ? res.kind : 'pickup', hp = res ? 0.85 : 1, lastHp = hp, mode = 'drive', route = res && res.route === 'B' ? ROUTE_B : ROUTE_A, forked = false, police = false, spawned = 3, kills = 0, respT = 0, fireT = 0, hadT = 2.5,
      ended = false, swapOn = false, swapped = res ? !!res.swapped : false, smokeT = 0, t0 = 0, vanWall = null, heli = null, spot = null, van = null;
    const said = {}, walls = [], blockRigs = [], aim = { yaw: 0, pitch: -0.05, y0: -1.25, y1: 1.25, p0: -0.4, p1: 0.3, rate: 1.5 }, camO = { pos: [0, 3.1, -0.2], look: [0, 2, -21], fov: 56, ease: 0, follow: true };
    const fx = () => { try { return HLAKit.fx(W0.scene); } catch (e) { return null; } };
    const once = (k, fn) => { if (said[k]) return; said[k] = 1; fn(); };
    const toW = (car, P) => { const fxh = Math.sin(car.h), fzh = Math.cos(car.h); return [car.x + fxh * P[2] + fzh * P[0], car.y + P[1], car.z + fzh * P[2] - fxh * P[0]]; };
    const pivot = () => (kind === 'pickup' ? [0, 2.35, -1.9] : [0, 1.75, -2.75]);
    const buttons = () => {
      const L = [{ id: 'seat', label: mode === 'gun' ? 'c6_b_wheel' : 'c6_b_gun', keys: ['KeyQ'], fn: () => seat(mode === 'gun' ? 'drive' : 'gun') }];
      if (mode === 'gun') L.push({ id: 'fire', label: 'c6_b_fire', keys: ['Space'], hold: true });
      if (swapOn && mode === 'drive') L.push({ id: 'swap', label: 'c6_b_swap', keys: ['KeyF'], fn: () => swap(), alt: true });
      this.btns(L, true);
    };
    const open = (rt, at, speed) => {
      const S = this.drive({ route: rt, at, speed, vehicle: kind, color: VEH[kind].color, gunner: 'hadar', crew: ['yoav', 'gefen', 'nehorai', 'ido', 'dolev'], tick: (dt, car, RS) => tick(dt, car, RS) });
      if (!S) return null;
      S.hp = Math.max(0.05, hp); lastHp = S.hp; try { S.tr.ints = []; for (const L of S.tr.lanes) L.stops = []; } catch (e) {}   // 3 a.m. and a chase: no one waits at the lights
      try { S.car.rig.setDamage(clamp((1 - hp) * 0.9, 0, 0.9)); } catch (e) {}
      for (const w of walls) this.wall(w[0], w[1], w[2], w[3], 3);
      vanWall = van && !swapped ? this.wall(SWAP.x - 1.1, SWAP.z - 2.6, SWAP.x + 1.1, SWAP.z + 2.6, 3) : null;
      try { HRide.goal(CR.x, CR.z - 20, t('c6_m_meet')); } catch (e) {}
      mode = 'drive'; this.lookOn(false); this.reticle(false); buttons(); return S;
    };
    const seat = to => {
      if (ended || this.failing || !HRide.active) return; const S = HRide.debug(); mode = to;
      S.o.autoDrive = to === 'gun'; S.limit = to === 'gun' ? 20.5 : 15.5;
      if (to === 'gun') { aim.yaw = 0; aim.pitch = -0.05; camAim(); HRide.cam(camO); this.lookOn(true); this.reticle(true); this.toast('c6_t_seatH', '#5cf2a8'); this.tipLine(t(Input.touchMode ? 'c6_h_gunT' : 'c6_h_gun')); }
      else { HRide.cam(null); this.lookOn(false); this.reticle(false); this.toast('c6_t_seatY', '#ffd23f'); this.tipLine(''); }
      this.sfx('switchUp'); buttons();
    };
    // the gunner's view: over Hadar's head, looking back along the gun (the car's frame: [right, up, forward])
    const camAim = () => {
      const cp = Math.cos(aim.pitch), d0 = -Math.sin(aim.yaw) * cp, d1 = Math.sin(aim.pitch), d2 = -Math.cos(aim.yaw) * cp, P = pivot(), back = kind === 'pickup' ? 1.7 : 0.1, up = kind === 'pickup' ? 0.75 : 0.45;
      camO.pos[0] = P[0] + Math.sin(aim.yaw) * back; camO.pos[1] = P[1] + up; camO.pos[2] = P[2] + Math.cos(aim.yaw) * back;
      camO.look[0] = camO.pos[0] + d0 * 20; camO.look[1] = camO.pos[1] + d1 * 20; camO.look[2] = camO.pos[2] + d2 * 20;
      return [d0, d1, d2];
    };
    const hurt = a => { if (this.T.god || ended) return; hp = Math.max(0, hp - a); const S = HRide.debug(); if (!S) return; S.hp = Math.max(0.05, hp); lastHp = S.hp; try { S.car.rig.setDamage(clamp((1 - hp) * 0.9, 0, 0.9)); S.hud.hurt = Math.min(1, (S.hud.hurt || 0) + a * 9 + 0.03); } catch (e) {} };
    const addP = (k2, car) => {
      const ch = this.chase; if (!ch) return; const tr = ch.trail, i = Math.max(0, tr.length - 18), q = tr[i];
      const rig = this.veh(k2 === 'police' ? 'police' : 'suv', '#0b0b0d', q[0], q[1], car.h, { seed: 3 + spawned }); if (!rig) return; spawned++;
      ch.list.push({ rig, x: q[0], z: q[1], h: car.h, v: 15, ti: Math.min(tr.length - 1, i + 1), sees: false, sirT: spawned * 0.31, lost: 0, police: k2 === 'police', hp: k2 === 'police' ? 100 : 140 });
    };
    const kill = (p, by) => {
      const ch = this.chase; if (!ch || p.dead) return; p.dead = true; ch.list = ch.list.filter(q => q !== p); kills++;
      const f = fx(); try { if (f) f.explosion(p.x, 1, p.z, { r: 4, scorch: true }); } catch (e) {} this.sfx('explSmall', { x: p.x, y: 1, z: p.z, intensity: 0.8 });
      try { if (p.rig.setWreck) p.rig.setWreck(true); else if (p.rig.setDamage) p.rig.setDamage(1); if (p.rig.setSiren) p.rig.setSiren(-1); } catch (e) {}
      if (by === 'player' || kills % 2 === 1) this.say('hadar', ['c6_2_kill', 'c6_2_kill2', 'c6_2_kill3'][kills % 3], { bark: true });
      respT = 7;
    };
    const shoot = (car, byAI, dir) => {
      const ch = this.chase; if (!ch) return false; const o = toW(car, byAI ? pivot() : camO.pos), g = toW(car, pivot()); let best = null, dx, dy, dz;
      if (byAI) { let bd = 75; for (const p of ch.list) { const d = Math.hypot(p.x - car.x, p.z - car.z); if (p.sees && d < bd) { bd = d; best = p; } } if (!best) return false; const l = Math.hypot(best.x - o[0], car.y + 0.9 - o[1], best.z - o[2]) || 1; dx = (best.x - o[0]) / l; dy = (car.y + 0.9 - o[1]) / l; dz = (best.z - o[2]) / l; }
      else {
        const fxh = Math.sin(car.h), fzh = Math.cos(car.h); dx = fxh * dir[2] + fzh * dir[0]; dy = dir[1]; dz = fzh * dir[2] - fxh * dir[0]; let ba = 1e9;
        for (const p of ch.list) { const vx = p.x - o[0], vy = car.y + 0.9 - o[1], vz = p.z - o[2], al = vx * dx + vy * dy + vz * dz; if (al < 4 || al > 170) continue; const perp = Math.hypot(vx - dx * al, vy - dy * al, vz - dz * al); if (perp < 2.0 + al * 0.014 && al < ba) { ba = al; best = p; } }
      }
      const hit = best && (!byAI || Math.random() < 0.4), len = best ? Math.hypot(best.x - g[0], best.z - g[2]) : 90, f = fx();
      const l2 = Math.hypot(dx, dy, dz) || 1, ex = byAI || !best ? g[0] + dx / l2 * len : best.x, ey = byAI || !best ? g[1] + dy / l2 * len : car.y + 0.9, ez = byAI || !best ? g[2] + dz / l2 * len : best.z;
      try { if (f) { f.tracer(g[0], g[1], g[2], ex, ey, ez, { color: byAI ? 0xbfffd8 : 0xffe9a0 }); if (hit) f.burst('spark', best.x, car.y + 1, best.z, { n: 5, speed: 4 }); } } catch (e) {}
      this.sfx('gunRifle', { x: g[0], y: g[1], z: g[2], intensity: byAI ? 0.5 : 0.8 });
      if (hit) { best.hp -= byAI ? 11 : 10; if (!byAI) { this.sfx('hitMarker'); this.reticle(true, true); } if (best.hp <= 0) kill(best, byAI ? 'ai' : 'player'); }
      return !!hit;
    };
    const swap = () => {
      if (!swapOn || swapped || ended || this.failing) return; const car = this.car(); if (!car) return; swapped = true; swapOn = false;
      this.sfx('door'); HHud.fade(1, 0.25);
      this.at(0.3, () => {
        if (run !== this.run || this.failing) return; const old = { x: car.x, z: car.z, h: car.h };
        kind = 'van'; hp = 1; F.veh = 'van'; this.persist();
        if (van) { try { const g = van.group; if (g.parent) g.parent.remove(g); } catch (e) {} van = null; }
        const S = open(route, { x: SWAP_LX, z: SWAP.z + 3, h: 0 }, 0); if (!S) return;
        const wreck = this.veh('pickup', VEH.pickup.color, old.x + 2.2, old.z - 5, old.h + 0.3, { seed: 8, lights: false }); try { if (wreck) wreck.setDamage(0.85); } catch (e) {}
        const ch = this.chase; if (ch) { const tr = ch.trail; ch.list.forEach((p, i) => { p.ti = Math.max(0, tr.length - 12 - i * 3); p.x = tr[p.ti][0]; p.z = tr[p.ti][1]; p.v = 6; }); ch.caughtT = 0; }
        HHud.fade(0, 0.35); this.toast('c6_t_swap', '#7dffb0'); this.sfx('checkpoint'); this.labelsOff(); this.at(1.2, () => { if (run === this.run) this.say('nehorai', 'c6_2_swapd'); });
      });
    };
    const finish = car => {
      if (ended) return; ended = true; this.winFn = null; this.btns(null); this.reticle(false); this.lookOn(false); this.tipLine(''); this.labelsOff();
      this.sfx('gunSniper'); this.sfx('tyreScreech', { duration: 1.4 }); this.say('yoav', 'c6_2_tyre');
      try { HRide.cam(null); const S = HRide.debug(); S.o.autoDrive = false; S.cam.trauma = 1; car.flat = true; car.flatPull = 0.6; } catch (e) {}
      this.at(this.k(1.1), () => { if (run === this.run) this.cut(() => this.go('reveal'), 0.45); });
    };
    const fail = (key, sub) => { const st = { route: F.route, kind, swapped }; this.failCard(key, sub, () => { this.hillsRes = forked ? st : null; this.go('hills'); }); };
    // the police block on the boulevard (the right lane stays open), the police and the helicopter after the fork
    // southbound traffic keeps to the west half (x 970..981): one car on the kerb, two across the rest; the gap is the outer lane (x ~975)
    const block = () => { for (const b of [[BLOCK.x - 10.1, BLOCK.z - 3, 0, 1.1, 2.4], [BLOCK.x + 0.4, BLOCK.z, PI / 2, 2.4, 1.1], [BLOCK.x + 6.8, BLOCK.z + 5, PI / 2 + 0.25, 2.4, 1.3]]) { const r = this.veh('police', '#fff', b[0], b[1], b[2], { seed: 2 }); if (r) blockRigs.push(r); const w = [b[0] - b[3], b[1] - b[4], b[0] + b[3], b[1] + b[4]]; walls.push(w); this.wall(w[0], w[1], w[2], w[3], 3); } };
    const afterFork = (a, quiet) => {
      forked = true; F.route = a ? 'A' : 'B'; this.persist(); this.labelsOff(); this.obj('c6_o2', ['c6_o2a', 'c6_o2b', 'c6_o2c']);
      if (!quiet) this.toast(a ? 'c6_t_rA' : 'c6_t_rB', '#ffc94a');
      if (a) block();
      police = true; const chs = this.chase; if (chs) { chs.o.siren = true; chs.o.label = t('c6_wanted2'); } respT = 0.5;
      if (!quiet) { this.say('off', 'c6_2_pol', { name: t('c6_n_pol'), radio: true }); this.at(this.k(5.5), () => { if (run === this.run && !ended) this.say('yoav', a ? 'c6_2_heli' : 'c6_2_rail'); }); }
      const car = this.car();
      try { heli = HFly.heli('news', { H: this.H, rpm: 1 }); heli.group.position.set(car.x - 40, 60, car.z - 80); W0.scene.add(heli.group); this.loop('heliRotor', { level: 0.3, vol: 0.25 }); } catch (e) { heli = null; }
      if (heli && this.H.q !== 'low') { try { const T = this.H.T; spot = new T.SpotLight(0xdfe8ff, 2.2, 150, 0.16, 0.6, 1.1); W0.scene.add(spot); W0.scene.add(spot.target); } catch (e) { spot = null; } }
    };
    this.onLeave(() => { try { HAudio.siren(0); } catch (e) {} if (heli) { try { const g = heli.group; if (g.parent) g.parent.remove(g); if (heli.dispose) heli.dispose(); } catch (e) {} } if (spot) { try { W0.scene.remove(spot); W0.scene.remove(spot.target); } catch (e) {} } });
    const tick = (dt, car, RS) => {
      if (ended || this.failing) return; t0 += dt; const chs = this.chase;
      // damage: what the engine took in a crash, what the pursuers shoot
      const d = lastHp - RS.hp; if (d > 0.0005 && !this.T.god) hp = Math.max(0, hp - d * 1.5); RS.hp = Math.max(0.05, hp); lastHp = RS.hp;
      if (chs) { let n = 0, src = null; for (const p of chs.list) { const dc = Math.hypot(p.x - car.x, p.z - car.z); if (p.sees && dc < 55) { n += dc < 18 ? 1.6 : 1; src = p; } }
        if (n) { hurt(dt * 0.0042 * Math.min(4, n)); if (Math.random() < dt * 1.3 * n) { const f = fx(), hx = car.x + (Math.random() - 0.5) * 1.6, hy = car.y + 1 + Math.random() * 0.6, hz = car.z + (Math.random() - 0.5) * 2.4; try { if (f) { f.tracer(src.x, car.y + 1.3, src.z, hx, hy, hz, { color: 0xffb07a }); f.burst('spark', hx, hy, hz, { n: 3, speed: 3 }); } } catch (e) {} this.sfx('hitMetal', { x: hx, y: hy, z: hz, intensity: 0.4 }); } } }
      car.boost = VEH[kind].top * (0.6 + 0.4 * hp);
      this.chip('car', t('c6_car'), this.ltr(Math.round(hp * 100) + '%'), hp < 0.3 ? '#ff5a4a' : hp < 0.6 ? '#ffc94a' : '#7dffb0', hp, hp < 0.3);
      if (hp < 0.45) { smokeT -= dt; if (smokeT <= 0) { smokeT = 0.22; const f = fx(), p = toW(car, [0, 1.1, 1.9]); try { if (f) f.burst('smoke', p[0], p[1], p[2], { n: 2, speed: 1.2 }); } catch (e) {} } }
      if (hp < 0.6) once('d1', () => this.say('yoav', 'c6_2_dmg1')); if (hp < 0.45 && !swapped) once('d2', () => this.say('dolev', 'c6_2_dmg2'));
      if (hp <= 0) { fail('c6_f_car', 'c6_f_carS'); return; }
      // the gun: the player's (Hadar's seat) or Hadar's own while the player drives
      const V = car.rig; let gy = PI, gp = 0;
      if (mode === 'gun') {
        this.aimTick(dt, aim); const I = RS.inp; if (I && !Input.touchMode) { aim.yaw = clamp(aim.yaw + (I.lookX || 0), aim.y0, aim.y1); aim.pitch = clamp(aim.pitch + (I.lookY || 0), aim.p0, aim.p1); }
        if (this.T.bot && chs && chs.list[0]) { const p = chs.list[0], vx = p.x - car.x, vz = p.z - car.z, fxh = Math.sin(car.h), fzh = Math.cos(car.h), r = vx * fzh - vz * fxh, f = vx * fxh + vz * fzh; aim.yaw = clamp(Math.atan2(-r, -f), aim.y0, aim.y1); aim.pitch = -Math.atan2(2.2, Math.hypot(vx, vz)); }
        const dir = camAim(); gy = Math.atan2(dir[0], dir[2]); gp = aim.pitch;
        fireT -= dt; if (fireT < 0.05) this.reticle(true, false);
        if ((this.held('fire') || (RS.mb & 1) || this.T.bot) && fireT <= 0) { fireT = 0.11; shoot(car, false, dir); }
      } else { hadT -= dt; if (hadT <= 0) { hadT = 0.55 + Math.random() * 0.5; shoot(car, true); } }
      if (V && V.gun) { try { V.gun.yaw.rotation.y = gy; V.gun.pitch.rotation.x = -gp; } catch (e) {} }
      // new pursuers come up the trail
      if (chs) { const want = police ? (F.route === 'A' ? 5 : 4) : 3; if (chs.list.length < want && spawned < 16) { respT -= dt; if (respT <= 0) { respT = 5; addP(police && chs.list.filter(p => p.police).length < (F.route === 'A' ? 3 : 2) ? 'police' : 'suv', car); } } }
      // the fork
      if (!forked) {
        const df = Math.hypot(car.x - FORK.x, car.z - FORK.z);
        if (df < 330) { once('fork', () => { this.say('dolev', 'c6_2_fork'); this.obj('c6_o2', ['c6_o2a', 'c6_o2b']); }); this.label(0, this.toScreen(FORK.x + 60, 7, FORK.z), t('c6_rA'), '#ffc94a'); this.label(1, this.toScreen(FORK.x - 60, 7, FORK.z), t('c6_rB'), '#7dffb0'); }
        const a = car.x > FORK.x + 28 && car.z > FORK.z - 40, b = car.x < FORK.x - 28 && car.z > FORK.z - 40;
        if (a || b) { afterFork(a);
          if (b) { route = ROUTE_B; const m = mode, at = { x: car.x, z: car.z, h: car.h }, v = Math.max(6, car.vf); this.at(0, () => { if (run !== this.run || ended || this.failing) return; open(ROUTE_B, at, v); if (m === 'gun') seat('gun'); }); return; } }
      }
      if (blockRigs.length) { const db = car.z - BLOCK.z; if (db > -170 && db < 0 && Math.abs(car.x - BLOCK.x) < 30) once('blk', () => this.say('yoav', 'c6_2_block')); for (let i = 0; i < blockRigs.length; i++) { try { blockRigs[i].setSiren(t0 + i * 0.4); } catch (e) {} } }
      if (heli) { const g = heli.group, tx = car.x - Math.sin(car.h) * 26 + 14, tz = car.z - Math.cos(car.h) * 26, k = 1 - Math.exp(-dt * 0.9); g.position.x += (tx - g.position.x) * k; g.position.z += (tz - g.position.z) * k; g.position.y += (car.y + 32 - g.position.y) * k; g.rotation.y = Math.atan2(car.x - g.position.x, car.z - g.position.z);
        try { heli.update(dt, { rpm: 1 }); } catch (e) {} if (spot) { spot.position.copy(g.position); spot.target.position.set(car.x, car.y, car.z); } }
      // the van to change into
      if (!swapped && van) { const dv = Math.hypot(car.x - SWAP_LX, car.z - SWAP.z); if (dv < 170 && car.z < SWAP.z + 12) this.label(2, this.toScreen(SWAP.x, 3.6, SWAP.z), t('c6_m_swap'), '#7dffb0'); else this.label(2, null); const on = dv < 12 && Math.abs(car.vf) < 4.5 && mode === 'drive'; if (on !== swapOn) { swapOn = on; buttons(); } }
      // the last stretch
      if (Math.abs(car.x - CR.x) < 16 && car.z > CR.z - 330) once('d3', () => this.lines([['dolev', 'c6_2_d3'], ['gefen', 'c6_2_g2']]));
      if (Math.abs(car.x - CR.x) < 18 && car.z > CR.z - 55) finish(car);
    };
    // ---- the start (or the fork again after a fail)
    if (!swapped) van = this.veh('van', VEH.van.color, SWAP.x, SWAP.z, 0, { seed: 6, lights: false });
    const at0 = !res ? { x: HILL.x, z: HILL.z, h: -PI / 2 } : res.route === 'B' ? { x: 479, z: -1000, h: 0 } : { x: 650, z: -1058, h: PI / 2 };
    const S = open(route, at0, 9); if (!S) { this.go('reveal'); return; }
    this.fadeIn(0.7); this.obj('c6_o2', ['c6_o2a']);
    this.tipLine(t(Input.touchMode ? 'c6_h_driveT' : 'c6_h_drive')); this.at(this.k(10), () => { if (run === this.run && mode === 'drive') this.tipLine(''); });
    const ch = this.chaseOn({ n: 3, kind: 'suv', color: '#0b0b0d', label: t('c6_wanted'), col: '#ff5a4a', vmax: 31, range: 140, fill: 1e9, drain: 1e9, start: 55, heat0: 0.8, calm: 1e9, onFull: () => fail('c6_f_caught', 'c6_f_caughtS') });
    if (ch) for (const p of ch.list) p.hp = 140;
    if (res) afterFork(res.route !== 'B', true);
    else { this.card(2, 4.5); this.lines([1.0, ['yoav', 'c6_2_y1'], ['dolev', 'c6_2_d1'], ['gefen', 'c6_2_g1'], ['dolev', 'c6_2_d2'], 1.5, ['hadar', 'c6_2_h1']]); }
    this.winFn = () => { const c = this.car(); if (c) finish(c); };
    this.test = { hurt: a => hurt(a), seat: to => seat(to), swap: () => swap(), nearVan: () => HRide.reset({ x: SWAP_LX, z: SWAP.z - 6, h: 0, speed: 0 }), toFork: side => HRide.reset({ x: FORK.x, z: FORK.z - 90, h: 0, speed: 12 }), nearEnd: () => HRide.reset({ x: CR.x - 5.6, z: CR.z - 120, h: 0, speed: 14 }), aim, shoot: () => shoot(this.car(), false, camAim()) };
    this.info = () => ({ kind, hp: Math.round(hp * 100), mode, route: F.route, forked, police, kills, n: this.chase ? this.chase.list.length : 0, cops: this.chase ? this.chase.list.filter(p => p.police).length : 0, swapOn, swapped, heli: !!heli, ended, res: !!res });
  });

  /* ============================================================================================ Erez arrives */
  S6.def('reveal', function () {
    const run = this.run, F = this.save.flags, kind = F.veh === 'van' ? 'van' : 'pickup', W = this.useMap('night', 0); if (!W) { this.go('friends'); return; }
    this.music('la_war', 0.5); this.amb(0.5, { la: 1, night: 1 }); this.cine(true);
    const gy = W.ground(CR.x, CR.z), X = CR.x, Z = CR.z, T = this.H.T;
    // our car in the fence on the east kerb; their SUV pulls up behind it
    const car = this.veh(kind, VEH[kind].color, X + 5.6, Z + 6, 0.5, { seed: 8 }); try { car.setDamage(0.7); } catch (e) {}
    for (let i = 0; i < 9; i++) this.box(0.08, 2.2, 3.9, 0x4a4f57, X + 8.6 + (i === 4 ? 0.7 : 0), gy, Z - 10 + i * 4, { metal: 0.6, rough: 0.5, alpha: 0.55, ry: i === 4 ? -0.3 : 0 });
    for (let i = 0; i < 10; i++) this.cyl(0.05, 2.4, 0x3a3d44, X + 8.6, gy, Z - 12 + i * 4, { seg: 6 });
    this.lamp(0xffe6c4, 1.5, 22, X + 3, gy + 5, Z + 2); this.lamp(0xfff0dc, 1.3, 18, X - 2, gy + 4.5, Z - 13);
    const suv = this.veh('suv', '#0b0b0d', X + 1.2, Z - 60, 0, { seed: 4 }), mus = this.veh('lowrider', '#0b0b0d', X - 1.4, Z - 92, 0, { seed: 4 });
    const g = this.rig('gefen'); let seated = false;
    try { const sp = (car.seats && car.seats.driver) || [0.42, 0.66, 0], b = car.body || car.group, gg = g.group; if (gg.parent) gg.parent.remove(gg); b.add(gg); gg.visible = true; gg.scale.set(1, 1, 1); gg.position.set(sp[0], sp[1] - 0.43, sp[2] - 0.1); gg.rotation.set(0, 0, 0); g.c6 = { pose: 'drive', k: 1, t0: 0 }; seated = true; } catch (e) { seated = false; }
    if (!seated) this.put('gefen', X + 3.4, gy, Z + 5.4, 0.5, 'tinker');
    this.put('crown1', X + 3.1, gy, Z - 11.4, 0.25, 'rifle').group.visible = false; this.put('crown2', X - 0.8, gy, Z - 11.8, 0.15, 'rifle').group.visible = false;
    const bag = new T.Group(); this.box(0.52, 0.26, 0.26, 0x23262c, 0, 0, 0, { parent: bag }); this.box(0.3, 0.03, 0.05, 0x15171b, 0, 0.26, 0, { parent: bag });
    this.pic(0.2, 0.13, this.tex(128, 80, (c, w, h) => { c.fillStyle = '#f1ead6'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1d22'; c.textAlign = 'center'; c.font = '700 30px system-ui'; c.fillText('LAX', w / 2, 36); c.font = '600 15px system-ui'; c.fillText('TLV > LAX', w / 2, 62); }), -0.27, 0.15, 0.0, { parent: bag, ry: -PI / 2 });
    bag.visible = false; this.own(bag);
    const clearGlass = op => { try { if (mus.glass) mus.glass.visible = op < 0; } catch (e) {} };   // the glass mesh off for the seat shot (its material is shared)
    let st = 0, sz = Z - 60, mz = Z - 92, sx = X + 1.2, sh = 0, sv = 0, hit = false, mv = 0;
    const f = () => { try { return HLAKit.fx(W.scene); } catch (e) { return null; } };
    this.sceneTick = dt => {
      this.rigsTick(dt); this.movesTick(dt);
      if (st >= 1 && !hit && sz < Z - 15) { sz = Math.min(Z - 15, sz + 16 * dt); suv.group.position.z = sz; this.spin(suv, 16, dt); }
      if (st >= 3) { // the black car comes in, hits their SUV on the rear corner and stops
        if (!hit) { mv = 31; mz += mv * dt; if (mz >= sz - 4.4) { hit = true; sv = 15; const F2 = f(); try { if (F2) { F2.explosion(sx - 0.6, 0.9 + gy, sz - 2, { r: 3 }); F2.burst('spark', sx - 0.6, gy + 1, sz - 2, { n: 30, speed: 8 }); F2.burst('glass', sx, gy + 1.3, sz - 1.5, { n: 30, speed: 6 }); } } catch (e) {} this.sfx('crash', { intensity: 1 }); this.sfx('carCrush'); try { suv.setDamage(0.8); } catch (e) {}
          for (const id of ['crown1', 'crown2']) this.pose(id, 'dieBack', 1); } }
        else { mv = Math.max(0, mv - 36 * dt); mz = Math.min(Z - 17.5, mz + mv * dt); try { mus.setBrake(mv > 0.5); } catch (e) {} }
        mus.group.position.z = mz; mus.group.rotation.y = hit ? 0.42 * (1 - mv / 31) : 0; this.spin(mus, mv, dt);
        if (hit && sv > 0) { sv = Math.max(0, sv - 22 * dt); sx += sv * dt * 0.75; sz += sv * dt * 0.5; sh += sv * dt * 0.12; suv.group.position.set(sx, gy, sz); suv.group.rotation.y = sh; }
      }
    };
    const end = () => { if (run !== this.run) return; this.cut(() => this.go('friends'), 0.4); };
    this.skipFn = end;
    const ex = X + 0.6, ez = Z - 18.6;      // where Erez stands when he is out of the car (the driver's side)
    this.cam([X + 7.9, gy + 1.5, Z + 9.8], [X + 5.3, gy + 1.25, Z + 6.3], 34); this.fadeIn(0.5);
    this.lines([0.4, () => { this.sfx('shift'); }, ['gefen', 'c6_r_g0'],
      () => { st = 1; this.cam([X + 6.8, gy + 1.2, Z + 1], [X + 1.5, gy + 1, Z - 14], 40); this.sfx('tyreScreech', { duration: 0.8 }); }, 2.9,
      () => { st = 2; for (const id of ['crown1', 'crown2']) this.rig(id).group.visible = true; this.sfx('door'); this.camTo([X + 5.5, gy + 1.4, Z - 3], [X + 1.5, gy + 1.2, Z - 14], 36, 1.2); }, 1.4,
      () => { st = 3; this.cam([X - 4.8, gy + 0.5, Z - 31], [X - 1.4, gy + 0.8, Z - 110], 30); this.camTo([X - 6.2, gy + 0.8, Z - 27], [X + 0.6, gy + 0.9, Z - 18], 40, 3.0); this.sfx('tyreScreech', { duration: 2.2 }); }, 4.4,
      () => { // the bag with the flight tag on the passenger seat, through a window made clear for the shot
        st = 4; const m = mus.group, a = m.rotation.y, sp = (mus.seats && mus.seats.passenger) || [-0.42, 0.6, 0], W2 = (lx, ly, lz) => [m.position.x + lx * Math.cos(a) + lz * Math.sin(a), gy + ly, m.position.z - lx * Math.sin(a) + lz * Math.cos(a)];
        const b0 = W2(sp[0], sp[1] + 0.02, sp[2] + 0.05); bag.visible = true; bag.position.set(b0[0], b0[1], b0[2]); bag.rotation.y = a; clearGlass(0.06);
        const c0 = W2(sp[0] - 1.5, 1.08, sp[2] + 0.35), c1 = W2(sp[0] - 1.15, 1.0, sp[2] + 0.25); this.lamp(0xfff0dc, 1.0, 3, b0[0], b0[1] + 0.55, b0[2]);
        this.cam(c0, [b0[0], b0[1] + 0.12, b0[2]], 34); this.camTo(c1, [b0[0], b0[1] + 0.12, b0[2]], 26, 1.8); }, 2.0,
      () => { // from his shoes up to his face
        st = 5; bag.visible = false; clearGlass(-1); this.put('erez', ex, gy, ez, 0.25, 'idle'); this.sfx('door'); this.cam([ex + 0.5, gy + 0.14, ez + 1.9], [ex, gy + 0.06, ez], 30); this.camTo([ex + 0.42, gy + 1.63, ez + 1.45], [ex, gy + 1.6, ez], 26, 3.0); }, 3.3,
      ['erez', 'c6_r_e1'],
      () => { if (seated) { const gg = g.group; if (gg.parent) gg.parent.remove(gg); } this.put('gefen', X + 2.2, gy, Z + 2.6, PI + 0.25, 'idle'); this.cam([X + 1.2, gy + 1.6, Z + 0.4], [X + 2.2, gy + 1.5, Z + 2.6], 30); },
      ['gefen', 'c6_r_g1'], () => { this.cam([ex + 0.9, gy + 1.62, ez + 1.7], [ex, gy + 1.58, ez], 28); }, ['erez', 'c6_r_e2'],
      () => { // a short hug in the middle of the road
        const hx = X + 0.9, hz = Z - 8.5; this.cam([X + 6.2, gy + 1.5, Z - 3.4], [hx, gy + 1.2, hz], 34); this.camTo([X + 5.2, gy + 1.5, Z - 4.2], [hx, gy + 1.25, hz], 30, 2.4);
        this.walkTo('erez', hx - 0.1, hz - 0.36, 1.6, 'run', () => { this.rig('erez').group.rotation.y = 0.28; this.pose('erez', 'carry', 0.75); });
        this.walkTo('gefen', hx + 0.1, hz + 0.36, 1.6, 'run', () => { this.rig('gefen').group.rotation.y = 0.28 + PI; this.pose('gefen', 'carry', 0.75); }); }, 3.0,
      () => { const F2 = f(), m = mus.group.position; try { if (F2) { F2.tracer(X + 6, gy + 1.4, Z + 40, m.x + 0.9, gy + 0.9, m.z + 0.6, { color: 0xffb07a }); F2.burst('spark', m.x + 0.9, gy + 0.9, m.z + 0.6, { n: 16, speed: 6 }); } } catch (e) {} this.sfx('ricochet'); this.sfx('hitMetal', { intensity: 1 }); this.pose('erez', 'cover', 1); this.pose('gefen', 'cover', 1); }, 0.35,
      ['erez', 'c6_r_e3'], 0.2], end);
    this.info = () => ({ st, kind, seated, hit });
  });

  /* ============================================================================================ mission 3: the industrial street */
  // local metres: the road runs along z (x -7..7); our car is in the fence on the east kerb; the loading bay is on the west
  function streetBuild(A) {
    const kind = this.save.flags.veh === 'van' ? 'van' : 'pickup', CON = [0x8c3b2e, 0x2f5d7a, 0x3f6b4a, 0x9a7a2c, 0x5b5f68], FEN = { h: 2.3, color: 0x4a4f57, alpha: 0.5, see: true, shoot: true, smat: 'metal' };
    A.deco(14, 0.03, 64, 0x2c2d31, 0, 0, 0); for (let i = -7; i <= 7; i++) A.deco(0.16, 0.035, 2.2, 0xd9c65a, 0, 0, i * 4.2);
    // the edges: the warehouse on the west, walls north / south / east
    A.box(-36, -32, -21, 32, { h: 8, color: 0x6c6a64 }); A.box(-21, -32.4, 36, -32, { h: 0.3, color: null }); A.box(-21, 32, 36, 32.4, { h: 0.3, color: null }); A.box(36, -32, 36.4, 32, { h: 5, color: 0x55575c });
    for (const z of [-22, -6, 10]) A.deco(0.12, 3.4, 5, 0x39465a, -20.9, 0.2, z, { metal: 0.5 });
    // the loading bay: crates, a trailer, pallets
    [[-18.5, -11, 0xb08a4a], [-15.5, -3, 0x8a6a48], [-18.6, 3.5, 0xb08a4a], [-14.6, 9.5, 0x8a6a48], [-11.8, -9, 0xb08a4a]].forEach(c => A.box(c[0] - 0.8, c[1] - 0.8, c[0] + 0.8, c[1] + 0.8, { h: 1.05, color: c[2], cover: 'low', smat: 'wood' }));
    A.box(-13.4, 15, -10.8, 27, { h: 3.6, color: 0xd8d4cc, cover: 'high', smat: 'metal' }); A.box(-17.5, -22, -14.5, -19, { h: 2.6, color: CON[1], cover: 'high', smat: 'metal' });
    A.lampAt(-16.5, 5.4, -1, 0xffe2b0, 1.3, 22); A.deco(0.16, 5.4, 0.16, 0x3a3d44, -20.6, 0, -1);
    // the road: barriers, their wrecked SUV, Erez's car
    const jb = (x, z, rot) => (rot ? A.box(x - 0.3, z - 1.4, x + 0.3, z + 1.4, { h: 0.95, color: 0xb9b6ae, cover: 'low' }) : A.box(x - 1.4, z - 0.3, x + 1.4, z + 0.3, { h: 0.95, color: 0xb9b6ae, cover: 'low' }));
    jb(-4, 1.5); jb(2.5, -2.5); jb(-6.5, -22, true); jb(4.5, 19.5); jb(-3, 22); jb(-9.5, 14, true); jb(0, 12.5); jb(-9, -4, true); jb(-5.5, -8.5);
    A.box(3.7, -14.9, 6.3, -9.9, { h: 1.75, color: null, cover: 'high', smat: 'metal' }); A.box(-2.6, -20.9, -0.2, -16.1, { h: 1.3, color: null, cover: 'low', smat: 'metal' });
    // the fence (bullets and eyes go through) with a gate, the gap our car tore, a stretch the barrel opens; the yard of containers behind it
    A.box(8.9, -32, 9.1, -6, FEN); A.box(8.9, -2, 9.1, 2.5, FEN); A.box(8.9, 9.5, 9.1, 15, FEN); A.box(8.9, 15, 9.1, 20, Object.assign({ tag: 'fenceS' }, FEN)); A.box(8.9, 20, 9.1, 32, FEN);
    A.box(4.4, 3.6, 8.8, 8.4, { h: kind === 'van' ? 2.2 : 1.7, color: null, cover: 'high', smat: 'metal' });
    const cn = (x, z, len, ci, rot, up) => { const w = rot ? len : 2.5, d = rot ? 2.5 : len; A.box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, { y0: up ? 2.6 : 0, h: 2.6, color: CON[ci % CON.length], cover: 'high', smat: 'metal' }); };
    cn(14, -22, 12, 0); cn(14, -22, 12, 1, false, true); cn(21, -6, 6, 2, true); cn(15, 4, 6, 3); cn(28, 6, 12, 4); cn(22, 18, 12, 0, true); cn(13.5, 26, 6, 1, true); cn(30, -18, 12, 2); cn(30, -18, 12, 3, false, true); cn(24, -27, 6, 4, true);
    A.slab(12.75, -28, 15.25, -16, 5.2, null); A.lampAt(22, 6.5, 0, 0xdfe8ff, 1.2, 30); A.deco(0.2, 6.6, 0.2, 0x3a3d44, 22.4, 0, 0);
    A.lampAt(6, 7, -24, 0xffd9a0, 1.2, 30); A.deco(0.2, 7, 0.2, 0x3a3d44, 6.6, 0, -24); A.lampAt(6, 7, 24, 0xffd9a0, 1.2, 30); A.deco(0.2, 7, 0.2, 0x3a3d44, 6.6, 0, 24);
    // where their second car stops (solid once it has)
    A.box(-4.6, -29.4, -2.4, -24.6, { h: 1.75, color: null, cover: 'high', smat: 'metal', tag: 'suv2' });
  }
  const ST_N = [[-1, -30.5], [3, -30.5], [-7, -30]], ST_S = [[-4, 30.5], [4, 30.5], [0, 30.5]], ST_E = [[34, -10], [34, 14], [33, 2]], ST_W = [[-19, -15], [-19, 12]];

  S6.def('friends', function () {
    const F = this.save.flags, G = HGun, kind = F.veh === 'van' ? 'van' : 'pickup', NEH = [2.9, 0, 9.6];
    const A = this.arena({ bounds: [-36, -32.4, 36.4, 32.4], yMax: 12, preset: 'night', ground: 0x3a3b3f, shadow: 50, backdrop: [CR.x, CR.z], alt: 0, exposure: 1.2, build: streetBuild, active: 'erez',
      members: [{ id: 'erez', x: 0.6, z: -18.6, h: 0.2 }, { id: 'gefen', x: 1.2, z: 3, h: PI }, { id: 'ido', x: 2.6, z: 12.2, h: 0 }, { id: 'hadar', x: 0.6, z: 9, h: PI / 2, loadout: ['LONGSHOT', 'VESPER 9'] }, { id: 'dolev', x: 3.2, z: 1.6, h: PI }, { id: 'yoav', x: 1.6, z: 11.2, h: 0 }],
      onEvent: (ev, A) => event(ev, A), tick: (dt, A) => tick(dt, A) });
    if (!A) return;
    // the cars: ours in the fence, their wreck, Erez's black car, later their second SUV
    const prop = (k, col, x, z, h, dmg) => { let r = null; try { r = HLAKit.vehicle(k, { color: col, seed: 4, lights: true }); } catch (e) { return null; } r._own = true; r.group.position.set(x, 0, z); r.group.rotation.y = h; A.scene.add(r.group); this.props.push(r); if (dmg) { try { r.setDamage(dmg); } catch (e) {} } return r; };
    prop(kind, VEH[kind].color, 6.6, 6, 0.5, 0.7); prop('suv', '#0b0b0d', 5.0, -12.4, 0.6, 0.85); prop('lowrider', '#0b0b0d', -1.4, -18.5, 0.42);
    const suv2 = prop('suv', '#0b0b0d', -3.5, -75, 0); A.sp.set('suv2', false);
    const nr = this.put('nehorai', NEH[0], 0, NEH[2], -PI / 2, 'sitLow');
    let ph = 0, s2 = -1, lastT = 0;
    this.music('la_war', 1.5); this.amb(0.6, { night: 1, battle: 1 }); this.card(3, 4.5); this.fadeIn(0.5); this.fightHelp();
    this.toast2('c6_t_ctl', { n: this.nameOf('erez') }, '#e0a15a'); A.obj('c6_o3', ['c6_o3a']);
    this.lines([0.6, ['erez', 'c6_3_e1'], ['ido', 'c6_3_i1'], ['gefen', 'c6_3_g1'], 2.5, ['dolev', 'c6_3_d1'], ['gefen', 'c6_3_g2'], ['dolev', 'c6_3_d2']]);
    this.guard({ label: t('c6_neh'), get: () => NEH, onDead: () => this.failCard('c6_f_neh', 'c6_f_nehS') });
    G.barrel(10.2, 0, 17.5, { r: 6, dmg: 190, tag: 'fb' }); G.barrel(-7.5, 0, 24.5, { r: 6.5, dmg: 190, tag: 'b2' }); G.barrel(19, 0, -8.5, { r: 6, dmg: 190, tag: 'b3' });
    G.wave([foe('cover'), foe('rush'), foe('cover'), foe('flank'), foe('rush'), foe('cover'), foe('cover'), foe('rush')], { from: ST_S.concat(ST_E), tag: 's1', delay: 0.6, gap: 0.9 });
    const wave2 = () => { if (ph !== 0) return; ph = 1; s2 = 0; lastT = 0; this.sfx('tyreScreech', { duration: 1.2 }); A.obj('c6_o3', ['c6_o3a', 'c6_o3b']); this.sfx('checkpoint');
      this.lines([['hadar', 'c6_3_h1'], 3, ['gefen', 'c6_3_fence'], 6, ['nehorai', 'c6_3_n1']]);
      G.wave([foe('cover'), foe('rush'), foe('shield'), foe('cover'), foe('rush'), foe('flank'), foe('heavy', { solo: true }), foe('cover')], { from: ST_N.concat(ST_W), tag: 's2', delay: 2.4, gap: 1.2 });
      try { G.spawn(foe('sniper', { x: 14, z: -20, y: 5.2, h: PI, tag: 's2' })); } catch (e) { console.error(e); } };
    const cops = () => { if (ph !== 1) return; ph = 2; try { HAudio.siren(0.35); } catch (e) {} this.music('la_chase', 1); A.obj('c6_o3', ['c6_o3a', 'c6_o3b', 'c6_o3c'], [0.7, 0.4, -18.4], 2.2); this.sfx('checkpoint');
      this.lines([['yoav', 'c6_3_y1'], ['erez', 'c6_3_e2'], ['erez', 'c6_3_e3']]);
      G.use({ x: 0.7, z: -18.4, r: 2.6, label: t('c6_u_car'), hold: 0.5, once: true, onUse: () => leave(), bot: true }); };
    const leave = () => { if (ph !== 2) return; ph = 3; this.winFn = null; this.guarded = null; this.chipDel('guard'); this.sfx('door'); this.cut(() => this.go('convoy'), 0.5); };
    this.onLeave(() => { try { HAudio.siren(0); } catch (e) {} });
    const event = ev => { if (ev.type === 'allDead') { if (ev.tag === 's1' && ph === 0) this.at(0.8, wave2); else if (ev.tag === 's2' && ph === 1) this.at(0.9, cops); } else if (ev.type === 'barrel' && ev.tag === 'fb') { A.sp.set('fenceS', false); A.hide('fenceS', true); } };
    const tick = (dt, A) => {
      if (s2 >= 0 && s2 < 1.6) { s2 += dt; const k = clamp(s2 / 1.6, 0, 1), e = 1 - (1 - k) * (1 - k); if (suv2) { suv2.group.position.z = lerp(-75, -27, e); this.spin(suv2, 20 * (1 - k), dt); } if (k >= 1) A.sp.set('suv2', true); }
      try { nr.setPose('sitLow', A.t, 1); } catch (e) {}
      // the last man of the second wave never holds the fight up: Hadar takes him
      if (ph === 1 && s2 >= 1.6) { let left = null, n = 0; try { n = G.count('s2'); if (n === 1) left = G.actors('s2').find(a => a.alive) || null; } catch (e) { left = null; }
        if (left) { lastT += dt; if (lastT > (this.T.fast ? 4 : 28)) { lastT = -99; const h = A.member('hadar'); this.say('hadar', 'c6_3_h2', { bark: true }); try { if (h) G.shot([h.x, h.y + 1.5, h.z], left, { by: 'hadar', dmg: 999, tracer: true }); else left.kill('hadar'); } catch (e) { try { left.kill('hadar'); } catch (e2) {} } } } else if (lastT > 0) lastT = 0; }
      this.guardTick(dt, A);
    };
    this.winFn = () => { if (ph === 0 || ph === 1) { G.win(); this.winFn = this._w3; } else if (ph === 2) leave(); }; this._w3 = this.winFn;
    this.info = () => ({ ph, foes: G.count(), cur: G.current && G.current.id, neh: this.guarded ? Math.round(this.guarded.hp) : null });
  });

  /* ============================================================================================ two cars to the garage */
  S6.def('convoy', function () {
    const run = this.run, W = this.world(); if (!W) { this.go('garage'); return; }
    this.time('night', 0); this.music('la_chase', 1.6); this.amb(0.5, { la: 1, night: 1 });
    const route = this.routeTo(CR.x, CR.z, GAR6.x, GAR6.z, [[CR.x, CR.z], [981, 1340], [1281, 1340], [GAR6.x, GAR6.z]]);
    let rig = null; try { rig = HLAKit.vehicle('lowrider', { color: '#0b0b0d', seed: 4, lights: true }); rig._own = true; this.props.push(rig); } catch (e) { rig = null; }
    const S = this.drive({ route, at: { x: CR.x - 1.4, z: CR.z - 8, h: 0 }, speed: 6, rig, vehicle: 'van', crew: ['erez', 'gefen', 'nehorai', 'hadar'], tick: (dt, car) => tick(dt, car) });
    if (!S) { this.go('garage'); return; }
    try { S.tr.ints = []; for (const L of S.tr.lanes) L.stops = []; HRide.goal(null); } catch (e) {}
    this.fadeIn(0.6); this.obj('c6_o3', ['c6_o3d']); this.tipLine(t('c6_h_lose')); this.at(this.k(9), () => { if (run === this.run) this.tipLine(''); });
    // the second car: Yoav in their SUV with Dolev and Ido, on our trail
    const fol = { rig: this.veh('suv', '#0b0b0d', CR.x - 1.4, CR.z - 24, 0, { seed: 5 }), x: CR.x - 1.4, z: CR.z - 24, h: 0, v: 5, trail: [[CR.x - 1.4, CR.z - 16]], lx: CR.x - 1.4, lz: CR.z - 8, ti: 0 };
    let lost = false, arr = false;
    const quiet = () => { try { HAudio.siren(0); } catch (e) {} }; this.onLeave(quiet);
    const free = () => { if (lost) return; lost = true; this.chaseOff(); quiet(); this.sfx('checkpoint'); this.music('la_dawn', 0.5); this.obj('c6_o3', ['c6_o3d', 'c6_o3e']); try { HRide.goal(GAR6.x, GAR6.z, t('c6_m_gar')); } catch (e) {}
      this.time('dawn', 70);
      this.lines([1.2, ['erez', 'c6_3_e4'], ['yoav', 'c6_3_x1', { radio: true }], 2.2, ['gefen', 'c6_3_g3'], ['erez', 'c6_3_e5'], 1.6, ['nehorai', 'c6_3_n2'], ['erez', 'c6_3_e6']]); };
    this.chaseOn({ n: 3, kind: 'police', label: t('c6_heat'), col: '#ff5a4a', vmax: 21, range: 125, fill: 48, drain: 5.5, start: 75, heat0: 0.4, calm: 0.4, siren: true,
      onFull: () => { quiet(); this.failCard('c6_f_pol', 'c6_f_polS'); }, onLost: free });
    const tick = (dt, car) => {
      if (arr || this.failing) return;
      // the follower: on our trail, a gap behind, never left behind for good
      if (Math.hypot(car.x - fol.lx, car.z - fol.lz) > 5) { fol.trail.push([car.x, car.z]); fol.lx = car.x; fol.lz = car.z; if (fol.trail.length > 300) { fol.trail.splice(0, 100); fol.ti = Math.max(0, fol.ti - 100); } }
      { const tr = fol.trail; while (fol.ti < tr.length - 1 && Math.hypot(tr[fol.ti][0] - fol.x, tr[fol.ti][1] - fol.z) < 6) fol.ti++; const tg = tr[Math.min(fol.ti, tr.length - 1)], dx = tg[0] - fol.x, dz = tg[1] - fol.z, dC = Math.hypot(car.x - fol.x, car.z - fol.z);
        let dh = Math.atan2(dx, dz) - fol.h; while (dh > PI) dh -= 2 * PI; while (dh < -PI) dh += 2 * PI; fol.h += clamp(dh, -2.6 * dt, 2.6 * dt);
        const vT = dC < 13 ? Math.max(0, Math.abs(car.vf) - 2) : Math.min(30, 8 + (dC - 13) * 0.8) * (Math.abs(dh) > 0.7 ? 0.6 : 1); fol.v += clamp(vT - fol.v, -16 * dt, 8 * dt);
        if (dC > 150) { const q = tr[Math.max(0, tr.length - 9)]; fol.x = q[0]; fol.z = q[1]; fol.ti = Math.max(0, tr.length - 8); }
        fol.x += Math.sin(fol.h) * fol.v * dt; fol.z += Math.cos(fol.h) * fol.v * dt; if (fol.rig) { const g = fol.rig.group; g.position.set(fol.x, W.ground(fol.x, fol.z), fol.z); g.rotation.y = fol.h; this.spin(fol.rig, fol.v, dt); } }
      if (lost && Math.hypot(car.x - GAR6.x, car.z - GAR6.z) < 24 && Math.abs(car.vf) < 9) { arr = true; this.winFn = null; this.unlockErez(); this.cut(() => this.go('garage'), 0.8); }
    };
    this.winFn = () => { if (!lost) free(); else { try { HRide.reset({ x: GAR6.x, z: GAR6.z - 14, h: 0, speed: 2 }); } catch (e) {} } };
    this.test = { caught: () => { if (this.chase) { this.chase.heat = 1; } } };
    this.info = () => ({ lost, arr, cops: this.chase ? this.chase.list.length : 0, heat: this.chase ? +this.chase.heat.toFixed(2) : null, fol: [Math.round(fol.x), Math.round(fol.z)] });
  });
  // Erez becomes a permanent playable character (kept in the base's save: see crewstory6d.js)
  S6.unlockErez = function () { try { if (this.baseSet) this.baseSet({ erez: 1 }); else { const k = 'kotc_base'; let b = {}; try { b = JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { b = {}; } b.erez = 1; localStorage.setItem(k, JSON.stringify(b)); } } catch (e) {} this.toast('c6_t_unlock', '#e0a15a'); this.sfx('checkpoint'); };
})();
