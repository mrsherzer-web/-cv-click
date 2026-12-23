/* Chapter 6 "BLOOD IN HOLLYWOOD" (src/heist/crewstory6c.js): mission 4 "FORTY MILLION REASONS TO DIE" (06:15 in Erez's garage:
   the emblem, the folder, THE BLACK CROWN, the decision) and mission 5 "THE FIRST TERRITORY" (the Crown's compound: Gefen leads,
   Erez beside him, Ido covers and pulls people out, Hadar from a height, Dolev takes the vehicles, Nehorai on the radio; the
   manager's run with Yoav at the wheel; the showdown with Valen). The folder viewer here is shared with the 23:38 scene. */
(function () {
  'use strict';
  const S6 = window.HCrewStory6; if (!S6) return;
  const clamp = S6.clamp, lerp = S6.lerp, PI = Math.PI, foe = S6.foe;
  const CPD = { x: 1581, z: 1640 }, BS = { x: 2181, z: 740 };          // the compound (south of town) and Valen's chop shop
  S6.CPD = CPD;
  try { if (window.HLAKit && HLAKit.CAST && !HLAKit.CAST.erez) HLAKit.CAST.erez = { name: { he: 'ארז', en: 'Erez' }, color: '#e0a15a' }; } catch (e) {}   // Erez's own barks in a fight carry his name
  // Erez's HUD portrait (assets/crew7_faces.jpg: a head-and-shoulders render of his 3D model). It joins the crew's portrait table only once the
  // picture has really loaded, so a build without the file keeps his initial in the fight chips and a subtitle box without a face
  S6.erezFace = () => new Promise(res => { const K = window.HVilla && HVilla.kit; if (!K || !K.FACES || !K.ACC || K.FACES.erez) return res(true);
    const im = new Image(); im.onerror = () => res(false); im.onload = () => { K.FACES.erez = ['crew7_faces', 0, 1]; K.ACC.erez = '#e0a15a'; res(true); }; im.src = 'assets/crew7_faces.jpg'; });

  if (window.C6_TEXT) C6_TEXT({
    gn_n_erez: ['ארז', 'Erez'],
    // ---- mission 4
    c6_o4: ['ארבעים מיליון סיבות למות', 'Forty million reasons to die'], c6_o4a: ['גפן: גש לספסל ובחן את התיקייה של ארז', 'Gefen: go to the bench and look through Erez\'s folder'],
    c6_o4b: ['דפדף בתיקייה עד הסוף', 'Go through the folder to the end'],
    c6_m_folder: ['התיקייה', 'THE FOLDER'], c6_b_folder: ['לבחון את התיקייה', 'Look at the folder'], c6_b_prev: ['הקודם', 'Back'], c6_b_next: ['הבא', 'Next'], c6_b_close: ['לסגור', 'Close'],
    c6_h_walk: ['WASD הליכה · חצים או גרירה מסובבים מבט · E פעולה', 'WASD walk · arrows or a drag turn the view · E acts'], c6_h_walkT: ['מקל שמאל הליכה · גרירה מסובבת מבט', 'Left stick walks · a drag turns the view'],
    c6_fold_t: ['תיקייה מרכב הרודפים', 'A folder from the pursuers\' car'],
    c6_4_nA: ['בוקר טוב לוס אנג׳לס. הסרט שהוקרן אמש בבכורה עדיין מסעיר את העיר. בלילה דווח על ירי בהוליווד הילס.', 'Good morning Los Angeles. The film screened at last night\'s premiere is still shaking the city. Shots were reported overnight in the Hollywood Hills.'],
    c6_4_nB: ['בוקר טוב לוס אנג׳לס. הסליל של הבכורה נעלם אמש והאולפן מסרב להגיב. בלילה דווח על ירי בהוליווד הילס.', 'Good morning Los Angeles. Last night\'s premiere reel vanished and the studio will not comment. Shots were reported overnight in the Hollywood Hills.'],
    c6_4_yA: ['הקרנו להם את זה בפרצוף. עכשיו הם מחזירים.', 'We screened it in their faces. Now they hit back.'], c6_4_yB: ['לקחנו להם את הסליל. עכשיו הם רוצים את הראש שלנו.', 'We took their reel. Now they want our heads.'],
    c6_4_i1: ['זה מהבחור שנפל ליד הבריכה. אותו סמל כמו בתיקייה.', 'This is off the guy who went down by the pool. The same mark as in the folder.'],
    c6_4_e1: ['אתם בכלל יודעים ממי גנבתם את הכסף הזה?', 'Do you even know who you stole that money from?'], c6_4_g1: ['מהבמאי. למה?', 'From the Director. Why?'],
    c6_4_e2: ['הבמאי הזה הוא בסך הכול בן אדם שעובד בשביל מישהו הרבה יותר גדול.', 'That Director is just a man who works for somebody a lot bigger.'],
    c6_4_e3: ['תסתכל בעצמך. מצאתי את זה ברכב של אלה שרדפו אחריכם.', 'See for yourself. I found it in the car of the ones chasing you.'],
    c6_4_p1: ['אותו כתר. על התוקף ועל התיקייה.', 'The same crown. On the attacker and in the folder.'],
    c6_4_p2: ['מועדונים, מחסנים, חניונים. חצי מהעיר משלמת להם.', 'Clubs, warehouses, car parks. Half the city pays them.'],
    c6_4_p3: ['ארבעים מיליון. והם היו שלהם.', 'Forty million. And it was theirs.'], c6_4_p4: ['שני מיליון על גפן? ועליי רק חצי?', 'Two million for Gefen? And only half for me?'],
    c6_4_h1: ['זה מה שמעניין אותך עכשיו?', 'That is what you care about right now?'],
    c6_4_d1: ['אז מה עכשיו? חוזרים לארץ?', 'So what now? We go back home?'],
    c6_4_g2: ['הם נכנסו אלינו הביתה. ירו בנהוראי. כמעט הרגו את כולנו. אנחנו לא חוזרים לשום מקום. מעכשיו הם אלה שצריכים לפחד.', 'They came into our home. They shot Nehorai. They almost killed all of us. We are not going anywhere. From now on, they are the ones who should be afraid.'],
    c6_4_e4: ['הנה הגפן שאני מכיר מגיל קטן.', 'There is the Gefen I have known since we were kids.'],
    c6_4_n1: ['רק תביאו לי משהו לאכול בדרך חזרה.', 'Just bring me something to eat on the way back.'],
    c6_pg1: ['הכתר השחור', 'THE BLACK CROWN'], c6_pg1s: ['סמל מאחד התוקפים · סמל מהתיקייה · זהים', 'A mark off one of the attackers · a mark from the folder · the same'],
    c6_pg2: ['מה הם מחזיקים בעיר', 'What they hold in the city'], c6_pg2s: ['מועדונים · מחסנים · עסקים · כל נקודה משלמת לכתר', 'Clubs · warehouses · businesses · every pin pays the Crown'],
    c6_pg3: ['ספר החשבונות', 'The ledger'], c6_pg3a: ['40,000,000 $', '$40,000,000'], c6_pg3b: ['בעלים: הכתר השחור', 'Owner: THE BLACK CROWN'], c6_pg3c: ['הופקד אצל: הבמאי', 'Held by: the Director'], c6_pg3d: ['נגנב', 'STOLEN'],
    c6_pg4: ['פרס על ראשם', 'A price on their heads'], c6_pg4s: ['חיים או מתים · לפנות למנהל המתחם בדרום העיר', 'Dead or alive · see the compound manager, south of town'],
    c6_biz: [['VELVET · מועדון · הוליווד', 'VELVET · club · Hollywood'], ['HARBOR 9 · מחסנים · הנמל', 'HARBOR 9 · warehouses · the harbour'], ['NOIR · מועדון · השדרה', 'NOIR · club · the boulevard'], ['מתחם אחסון · דרום העיר', 'A storage compound · south of town'], ['חניון 24 · מרכז העיר', 'CAR PARK 24 · downtown'], ['שטיפת רכב · מזרח העיר', 'A car wash · east of town'], ['בית קלפים · וסט סייד', 'A card house · west side']],
    // ---- mission 5
    c6_o5: ['הטריטוריה הראשונה', 'The first territory'], c6_o5a: ['גפן: נקה את החצר', 'Gefen: clear the yard'], c6_o5b: ['פוצץ את המכלית ליד הקיר: דרך חדשה למחסן', 'Blow the tanker by the wall: a new way into the warehouse'],
    c6_o5c: ['נקה את המחסן', 'Clear the warehouse'], c6_o5d: ['דולב: השתלט על מוסך הרכבים', 'Dolev: take the vehicle bay'],
    c6_u_bay: ['לפרוץ את המוסך', 'Crack the bay'], c6_t_dolev: ['רק דולב יודע לפרוץ את זה · מקש 6 או Tab מחליפים לדולב', 'Only Dolev can crack this · key 6 or Tab switches to Dolev'],
    c6_t_cars: ['שלושה רכבים נלקחו למוסך החבורה', 'Three vehicles taken for the crew\'s garage'], c6_t_route: ['הפיצוץ פתח דרך חדשה וחסם את המעבר המערבי', 'The blast opened a new way in and closed the west lane'],
    c6_5_g1: ['ארז איתי. עידו, תחזיק לנו את הגב. הדר למעלה.', 'Erez with me. Ido, hold our backs. Hadar up high.'], c6_5_e1: ['כמו בשכונה. רק עם יותר כדורים.', 'Like back in the neighbourhood. Just with more bullets.'],
    c6_5_h1: ['אני על המכולות. יש לי את כל החצר.', 'I am on the containers. I have the whole yard.'], c6_5_n0: ['אני על הקשר. אני רואה אותם במצלמות שלהם. תקשיבו לי.', 'I am on the radio. I see them on their own cameras. Listen to me.'],
    c6_5_n1: ['אחד מאחורי המכולה הכחולה. סימנתי לכם.', 'One behind the blue container. I marked him.'], c6_5_n2: ['יש לכם אחד מימין. גבוה.', 'You have one on your right. High up.'],
    c6_5_n3: ['עוד אחד בפנים, ליד המדפים.', 'Another one inside, by the shelves.'], c6_5_n4: ['המכלית צמודה לקיר. כדור אחד ואין קיר.', 'The tanker is right against the wall. One bullet and there is no wall.'],
    c6_5_h2: ['אף אחד לא יורה במכלית? טוב, אני.', 'Nobody is shooting the tanker? Fine, me.'], c6_5_i1: ['אני בא אליך! אל תזוז!', 'I am coming to you! Do not move!'],
    c6_5_d1: ['תנו לי שתי דקות עם המנעול הזה.', 'Give me two minutes with that lock.'], c6_5_d2: ['פתוח. שלושה רכבים, כולם שלנו.', 'Open. Three cars, all of them ours.'],
    c6_5_n5: ['זה המנהל! הוא התחבא במוסך! הוא בורח ברכב!', 'That is the manager! He was hiding in the bay! He is driving out!'], c6_5_y1: ['הוא שלי. גפן, ארז, לאוטו!', 'He is mine. Gefen, Erez, in the car!'],
    c6_5_h3: ['הצלף על הגג. שלי.', 'The one on the roof. Mine.'],
    c6_o6: ['המנהל בורח', 'The manager runs'], c6_o6a: ['יואב: תפוס את המנהל. התנגש בו או הישאר צמוד', 'Yoav: catch the manager. Ram him or stay on him'],
    c6_mgr: ['המנהל', 'MANAGER'], c6_m_mgr: ['המנהל', 'THE MANAGER'], c6_h_chase: ['WASD נהיגה · התנגש ברכב שלו · ארז וגפן יורים כשאתה קרוב', 'WASD drive · ram his car · Erez and Gefen shoot when you are close'], c6_h_chaseT: ['מקל שמאל נהיגה · התנגש ברכב שלו · ארז וגפן יורים כשאתה קרוב', 'Left stick drives · ram his car · Erez and Gefen shoot when you are close'],
    c6_6_y1: ['תחזיקו חזק. אני הולך לנשק לו את הפגוש.', 'Hold on. I am going to kiss his bumper.'], c6_6_e1: ['תתקרב. אני לא יורה מכאן בשביל ספורט.', 'Get closer. I do not shoot from here for sport.'],
    c6_6_g1: ['עוד אחד! הוא כבר מתנדנד!', 'One more! He is already wobbling!'], c6_6_n1: ['הוא נוסע לשטיפת רכב במזרח העיר. זה העסק של מישהו גדול.', 'He is heading to a car wash east of town. Somebody big owns that place.'],
    c6_6_y2: ['נגמר לו.', 'He is done.'], c6_6_y3: ['הוא הגיע לפנינו. הם יחכו לנו.', 'He got there before us. They will be waiting for us.'],
    c6_f_lost: ['המנהל ברח', 'The manager got away'], c6_f_lostS: ['אל תאבד אותו: פחות ממאתיים מטר, והתנגש כשאפשר.', 'Do not lose him: stay under two hundred metres, and ram when you can.'],
    c6_o7: ['העימות', 'The showdown'], c6_o7a: ['גפן: הורד את ואלן', 'Gefen: take Valen down'], c6_o7b: ['הוא קרא לכולם. החזיקו מעמד', 'He called everyone in. Hold on'], c6_o7c: ['ואלן על המסלול העליון', 'Valen is up on the catwalk'],
    c6_7_v1: ['ארבעים מיליון, ילד. אתה יודע כמה זה בשבילנו? עודף.', 'Forty million, kid. You know what that is to us? Change.'], c6_7_g1: ['אז לא תתגעגעו.', 'Then you will not miss it.'],
    c6_7_v2: ['באתם לעיר שלי, נכנסתם למתחם שלי, ועכשיו אתם במוסך שלי.', 'You came into my city, into my compound, and now you are in my shop.'], c6_7_e1: ['הוא מדבר הרבה.', 'He talks a lot.'],
    c6_7_v3: ['תביאו את כולם!', 'Get everybody in here!'], c6_7_v4: ['למעלה! תכסו אותי!', 'Up top! Cover me!'], c6_7_e2: ['הוא שלך, גפן.', 'He is yours, Gefen.'],
    c6_7_m1: ['הוא מחכה לכם בפנים. ואלן. אני רק מנהל מחסן.', 'He is waiting for you inside. Valen. I just run a warehouse.'],
    c6_7_g2: ['תגיד לכתר שהמחסן בדרום עבר בעלות.', 'Tell the Crown the warehouse in the south changed hands.'], c6_7_e3: ['זה היה שלהם. עכשיו זה שלנו.', 'That was theirs. Now it is ours.'],
    c6_7_i1: ['יש פה כספת. ונשקים. הרבה.', 'There is a safe here. And guns. A lot of them.'], c6_t_terr: ['טריטוריה ראשונה: המחסן בדרום העיר', 'First territory: the warehouse in the south of town']
  });

  /* ============================================================================================ the folder viewer (shared) */
  let cssOn = false;
  const css = () => {
    if (cssOn) return; cssOn = true; const st = document.createElement('style');
    st.textContent = `.c6-fold { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(4,5,8,.6); pointer-events:none; }
      .c6-fold-in { display:flex; flex-direction:column; align-items:center; gap:6px; max-width:92%; margin-bottom:60px; }
      .c6-fold canvas { display:block; max-width:100%; max-height:62vh; width:auto; height:auto; border-radius:4px; box-shadow:0 24px 70px rgba(0,0,0,.7); }
      .c6-fold-h { font:600 18px Rubik, 'Secular One', system-ui, sans-serif; color:#ffc94a; letter-spacing:.5px; }
      .c6-fold-n { font:600 14px system-ui, sans-serif; color:#cfd3dc; }
      @media (max-height: 500px) { .c6-fold-in { margin-bottom:70px; } .c6-fold canvas { max-height:56vh; } .c6-fold-h { font-size:14px; } }`;
    document.head.appendChild(st);
  };
  const he = () => LANG === 'he';
  // text on a page canvas in the reading direction; o: { size, w (weight), color, font, al ('s' start | 'c' centre | 'e' end), max }
  const say = (c, s, x, y, o) => { o = o || {}; c.font = (o.w || 600) + ' ' + (o.size || 22) + 'px ' + (o.font || 'Rubik, system-ui, sans-serif'); c.fillStyle = o.color || '#1d1e22'; c.textBaseline = 'middle'; c.direction = he() ? 'rtl' : 'ltr';
    c.textAlign = o.al === 'c' ? 'center' : (o.al === 'e') === he() ? 'left' : 'right'; if (!he() && o.al !== 'c') c.textAlign = o.al === 'e' ? 'right' : 'left'; c.fillText(s, x, y, o.max || 2000); };
  const paper = (c, w, h, tone) => { c.fillStyle = tone || '#e9e2cf'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(80,60,30,' + (Math.random() * 0.05) + ')'; c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 30, 1); } c.strokeStyle = 'rgba(60,45,20,.25)'; c.lineWidth = 2; c.strokeRect(10, 10, w - 20, h - 20); };
  const crown = (c, x, y, s, fill, edge) => { c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(-50, 30); c.lineTo(-56, -22); c.lineTo(-28, 4); c.lineTo(0, -40); c.lineTo(28, 4); c.lineTo(56, -22); c.lineTo(50, 30); c.closePath(); c.fillStyle = fill || '#0c0c0e'; c.fill(); c.lineWidth = 3.5 / s; c.strokeStyle = edge || '#c9a24a'; c.stroke(); c.fillRect(-50, 34, 100, 10); c.strokeRect(-50, 34, 100, 10); for (const px of [-56, 0, 56]) { c.beginPath(); c.arc(px, px ? -26 : -44, 5, 0, 6.3); c.fillStyle = edge || '#c9a24a'; c.fill(); } c.restore(); };
  const stamp = (c, s, x, y, rot, col) => { c.save(); c.translate(x, y); c.rotate(rot); c.strokeStyle = col; c.lineWidth = 5; c.font = '800 44px Rubik, system-ui, sans-serif'; const tw = c.measureText(s).width + 36; c.strokeRect(-tw / 2, -34, tw, 68); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 2); c.restore(); };
  S6.page = { say, paper, crown, stamp };

  Object.assign(S6, {
    // pages: [{ draw(c, w, h), line: ['who', 'key'] | null, fn() }]; o: { title, done() }. A / D (or the buttons) turn pages, E closes once all are seen.
    folderUI(pages, o) {
      const $ = this.$, run = this.run; if (!$) return null; css(); o = o || {};
      const el = document.createElement('div'); el.className = 'c6-fold'; el.innerHTML = '<div class="c6-fold-in"><div class="c6-fold-h"></div><canvas width="880" height="560"></canvas><div class="c6-fold-n"></div></div>';
      $.root.insertBefore(el, $.root.firstChild);
      const cv = el.querySelector('canvas'), cx = cv.getContext('2d'), hd = el.querySelector('.c6-fold-h'), nn = el.querySelector('.c6-fold-n'); hd.textContent = o.title || '';
      let i = 0, open = true; const seen = new Set();
      const btns = () => this.btns([{ id: 'prev', label: 'c6_b_prev', keys: ['KeyA', 'ArrowLeft'], fn: () => turn(-1), off: i === 0 }, { id: 'next', label: 'c6_b_next', keys: ['KeyD', 'ArrowRight'], fn: () => turn(1), off: i === pages.length - 1 },
        { id: 'close', label: 'c6_b_close', keys: ['KeyE'], fn: () => close(), off: seen.size < pages.length, alt: true }], true);
      const show = () => {
        cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, 880, 560); try { pages[i].draw(cx, 880, 560); } catch (e) { console.error(e); }
        nn.textContent = this.ltr((i + 1) + ' / ' + pages.length); this.sfx('click', { vol: 0.5 });
        if (!seen.has(i)) { seen.add(i); const p = pages[i]; if (p.line) this.say(p.line[0], p.line[1], p.line[2]); if (p.fn) { try { p.fn(); } catch (e) { console.error(e); } } }
        btns();
      };
      const turn = d => { if (!open) return; const n = clamp(i + d, 0, pages.length - 1); if (n === i) return; i = n; show(); };
      const close = () => { if (!open || seen.size < pages.length) return; open = false; el.remove(); this.btns(null); if (o.done) o.done(); };
      this.onLeave(() => { open = false; el.remove(); });
      show();
      // the bot turns the pages by itself
      if (this.T.bot) { const auto = () => { if (run !== this.run || !open) return; if (i < pages.length - 1) turn(1); else { close(); return; } this.at(this.k(1.4), auto); }; this.at(this.k(1.4), auto); }
      return { get i() { return i; }, turn, close, get open() { return open; } };
    },
    // a vehicle standing in one of our own rooms
    carProp(kind, color, x, z, h, o) {
      let r = null; o = o || {}; try { r = HLAKit.vehicle(kind, { color, seed: o.seed || 4, lights: !!o.lights }); } catch (e) { console.error(e); return null; }
      r._own = true; r.group.position.set(x, o.y || 0, z); r.group.rotation.y = h || 0; this.scene.add(r.group); this.props.push(r); if (o.dmg) { try { r.setDamage(o.dmg); } catch (e) {} } return r;
    },
    // a route along the map's streets as a polyline: length and a point at s
    poly(route) {
      const seg = []; let L = 0; for (let i = 1; i < route.length; i++) { const a = route[i - 1], b = route[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push({ a, b, l, s: L }); L += l; }
      return { len: L, at: (s, o) => { s = clamp(s, 0, L); let k = seg.length - 1; for (let i = 0; i < seg.length; i++) if (s <= seg[i].s + seg[i].l) { k = i; break; } const g = seg[k], u = g.l ? (s - g.s) / g.l : 0; o = o || {}; o.x = lerp(g.a[0], g.b[0], u); o.z = lerp(g.a[1], g.b[1], u); o.h = Math.atan2(g.b[0] - g.a[0], g.b[1] - g.a[1]); o.toEnd = g.s + g.l - s; o.next = seg[k + 1] || null; return o; },
        near: (x, z) => { let best = 0, bd = 1e9; for (const g of seg) { const dx = g.b[0] - g.a[0], dz = g.b[1] - g.a[1], u = clamp(((x - g.a[0]) * dx + (z - g.a[1]) * dz) / (g.l * g.l || 1), 0, 1), px = g.a[0] + dx * u, pz = g.a[1] + dz * u, d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; best = g.s + g.l * u; } } return best; } };
    },
    // the upgrades bought at the base: the crew's armour at the start of a fight (crewstory6d.js keeps the base)
    armUp(A) { try { const b = this.base ? this.base() : null; const n = b && b.up ? (b.up.vest | 0) : 0; if (!n) return; for (const m of HGun.members()) for (let k = 0; k < n; k++) HGun.give(m.id, 'armor'); } catch (e) {} },
    carArmor() { try { const b = this.base ? this.base() : null; return 1 - 0.18 * (b && b.up ? (b.up.plate | 0) : 0); } catch (e) { return 1; } }
  });

  /* ============================================================================================ mission 4: 06:15, Erez's garage */
  S6.def('garage', function () {
    const run = this.run, F = this.save.flags, ch = this.save.choice === 'B' ? 'B' : 'A';
    const G = this.garageSet({}); const bench = G.bench;
    try { this.roomL.hemi.intensity = 0.3; this.roomL.sun.intensity = 0.16; this.roomI.exposure = 0.86; } catch (e) {}   // 06:15: a grey morning through the door, one lamp over the bench
    this.carProp('lowrider', '#0b0b0d', 3.4, -1.0, 0.2); this.carProp('suv', '#0b0b0d', 6.8, 3.4, -0.35, { dmg: 0.6 });
    // the TV on the wall with the morning news, the emblem and the folder on the bench
    const tv = this.tex(512, 288, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1a2a44'); g.addColorStop(1, '#0b1220'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#d33a2c'; c.fillRect(0, h - 58, w, 58); c.fillStyle = '#fff'; c.font = '700 26px Rubik, system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch === 'A' ? 'PREMIERE SHOCK' : 'PREMIERE REEL MISSING', w / 2, h - 29); c.font = '600 18px system-ui'; c.fillText('LIVE · 06:15', 70, 26); c.fillStyle = 'rgba(255,255,255,.15)'; for (let i = 0; i < 9; i++) c.fillRect(30 + i * 52, 70 + (i % 3) * 30, 40, 90 - (i % 3) * 30); });
    this.box(2.3, 1.36, 0.08, 0x111216, -5.2, 2.2, -6.82); this.pic(2.16, 1.22, tv, -5.2, 2.88, -6.76); this.lamp(0x7fa0ff, 0.6, 5, -5.2, 2.6, -5.8);
    const emb = this.tex(128, 128, (c, w, h) => { c.fillStyle = '#e9e2cf'; c.fillRect(0, 0, w, h); crown(c, 64, 70, 0.8); });
    this.pic(0.22, 0.22, emb, bench[0] - 0.9, 0.93, -6.15, { rx: -PI / 2, lit: false }); this.pic(0.22, 0.22, emb, bench[0] - 0.4, 0.93, -6.05, { rx: -PI / 2, lit: false });
    const fold = this.box(0.34, 0.04, 0.46, 0x15161a, bench[0] + 0.7, 0.9, -6.15);
    // the crew: Nehorai on the sofa with Hadar at his shoulder, Dolev on the bonnet, Yoav by the wall, Ido and Erez at the bench
    this.put('nehorai', -6.6, 0.05, -5.25, 0, 'sit'); this.put('hadar', -5.55, 0, -4.55, -2.3, 'kneel');
    this.put('dolev', 3.78, 0.4, 0.86, 0.2, 'sit'); this.put('yoav', 8.6, 0, -1.5, -PI / 2, 'crossed');
    const E = [bench[0] + 2.0, -4.6]; this.put('ido', bench[0] - 0.7, 0, -5.35, PI, 'tinker'); this.put('erez', E[0], 0, E[1], 0.3, 'crossed');
    const g0 = this.put('gefen', 1.8, 0, 3.6, PI, 'idle');
    this.music('creep', 0.4); this.amb(0.2, { night: 0 }); this.card(4, 4.5);
    this.sceneTick = dt => { this.rigsTick(dt); this.movesTick(dt); };
    let stage = 0, fUI = null;
    const ending = () => {
      stage = 3; this.walk = null; this.sticks = false; this.lookOn(false); this.btns(null); this.labelsOff(); this.cine(true);
      this.put('gefen', bench[0] + 0.2, 0, -3.6, 0.5, 'idle');
      this.cam([bench[0] + 3.6, 1.7, -1.6], [bench[0] - 1.2, 1.3, -5.4], 40); this.camTo([bench[0] + 2.8, 1.65, -2.2], [bench[0] - 1.2, 1.3, -5.4], 36, 5);
      this.lines([0.4, () => { this.cam([2.0, 1.45, 3.6], [3.78, 1.25, 0.86], 34); }, ['dolev', 'c6_4_d1'],
        () => { this.cam([bench[0] + 0.7, 1.62, -1.75], [bench[0] + 0.2, 1.58, -3.6], 32); this.pose('gefen', 'talk'); }, ['gefen', 'c6_4_g2'],
        () => { this.cam([E[0] - 0.3, 1.65, E[1] + 2.0], [E[0], 1.62, E[1]], 30); this.pose('erez', 'idle'); this.pose('gefen', 'idle'); }, ['erez', 'c6_4_e4'], 0.5,
        () => { this.cam([-4.6, 1.4, -2.6], [-6.6, 0.9, -5.25], 36); }, ['nehorai', 'c6_4_n1'], 0.6], () => { if (run === this.run) this.cut(() => this.go('assault'), 0.6); });
    };
    const openFolder = () => {
      if (stage !== 1) return; stage = 2; this.btns(null); this.labelsOff(); this.walk.off = true; fold.visible = false; this.obj('c6_o4', ['c6_o4a', 'c6_o4b']);
      this.cam([bench[0] + 0.9, 1.75, -4.4], [bench[0] + 0.7, 0.9, -6.15], 40);
      fUI = this.folderUI([
        { draw: (c, w, h) => { paper(c, w, h); crown(c, w * 0.3, h * 0.47, 2.1); crown(c, w * 0.7, h * 0.47, 2.1, '#141416', '#b8913e'); c.strokeStyle = '#a3291f'; c.lineWidth = 4; c.setLineDash([12, 8]); c.beginPath(); c.moveTo(w * 0.42, h * 0.47); c.lineTo(w * 0.58, h * 0.47); c.stroke(); c.setLineDash([]); say(c, 'THE BLACK CROWN', w / 2, 70, { al: 'c', size: 40, w: 800, font: "'Bebas Neue', Rubik, sans-serif" }); say(c, t('c6_pg1s'), w / 2, h - 70, { al: 'c', size: 22 }); }, line: ['ido', 'c6_4_p1'] },
        { draw: (c, w, h) => { paper(c, w, h); say(c, t('c6_pg2'), he() ? w - 40 : 40, 52, { size: 32, w: 800 }); c.fillStyle = '#d8d0b8'; c.fillRect(40, 90, w - 80, h - 170); c.strokeStyle = 'rgba(60,50,30,.35)'; c.lineWidth = 1; for (let x = 60; x < w - 40; x += 46) { c.beginPath(); c.moveTo(x, 90); c.lineTo(x + 30, h - 80); c.stroke(); } for (let y = 110; y < h - 80; y += 40) { c.beginPath(); c.moveTo(40, y); c.lineTo(w - 40, y + 12); c.stroke(); }
            const L = t('c6_biz'), P = [[170, 150], [690, 420], [430, 210], [520, 360], [330, 300], [700, 200], [150, 400]]; L.forEach((s, k) => { const p = P[k % P.length]; c.fillStyle = '#a3291f'; c.beginPath(); c.arc(p[0], p[1], 9, 0, 6.3); c.fill(); crown(c, p[0], p[1] - 22, 0.18); say(c, s, p[0] + (he() ? -16 : 16), p[1] + 2, { size: 15, w: 700, color: '#2a2214' }); });
            say(c, t('c6_pg2s'), w / 2, h - 44, { al: 'c', size: 20 }); }, line: ['erez', 'c6_4_p2'] },
        { draw: (c, w, h) => { paper(c, w, h, '#efe9d8'); say(c, t('c6_pg3'), he() ? w - 40 : 40, 52, { size: 32, w: 800 }); c.strokeStyle = 'rgba(40,60,120,.35)'; for (let y = 100; y < h - 40; y += 34) { c.beginPath(); c.moveTo(40, y); c.lineTo(w - 40, y); c.stroke(); }
            const r = [['c6_pg3a', 56, '#1d1e22'], ['c6_pg3b', 28, '#1d1e22'], ['c6_pg3c', 28, '#1d1e22']]; r.forEach((q, k) => say(c, t(q[0]), w / 2, 170 + k * 80, { al: 'c', size: q[1], w: 800, color: q[2], font: k === 0 ? "'Courier New', monospace" : undefined })); crown(c, w / 2, 430, 0.6); stamp(c, t('c6_pg3d'), w * 0.74, h * 0.72, -0.22, 'rgba(176,36,28,.85)'); }, line: ['gefen', 'c6_4_p3'] },
        { draw: (c, w, h) => { paper(c, w, h); say(c, t('c6_pg4'), w / 2, 52, { al: 'c', size: 34, w: 800, color: '#7a1b14' }); const ids = ['gefen', 'ido', 'hadar', 'yoav', 'dolev', 'nehorai'], cash = ['$2,000,000', '$1,000,000', '$1,000,000', '$1,000,000', '$1,000,000', '$1,000,000'];
            ids.forEach((id, k) => { const col = k % 3, row = (k / 3) | 0, x = 110 + col * 255, y = 100 + row * 210; c.fillStyle = '#2b2c31'; c.fillRect(x, y, 150, 130); c.fillStyle = '#5b5e66'; c.beginPath(); c.arc(x + 75, y + 52, 28, 0, 6.3); c.fill(); c.fillRect(x + 35, y + 86, 80, 44); c.strokeStyle = '#a3291f'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 8, y + 8); c.lineTo(x + 142, y + 122); c.stroke(); say(c, this.nameOf(id), x + 75, y + 150, { al: 'c', size: 20, w: 800 }); say(c, cash[k], x + 75, y + 176, { al: 'c', size: 18, w: 700, color: '#7a1b14', font: "'Courier New', monospace" }); });
            say(c, t('c6_pg4s'), w / 2, h - 30, { al: 'c', size: 18 }); }, line: ['yoav', 'c6_4_p4'], fn: () => this.at(this.k(2.6), () => { if (run === this.run) this.say('hadar', 'c6_4_h1'); }) }
      ], { title: t('c6_fold_t'), done: ending });
    };
    const control = () => {
      if (run !== this.run || stage !== 0) return; stage = 1; this.cine(false); this.cutLines(); this.skipFn = null;
      const w = this.walker({ x: 1.4, z: -2.2, yaw: -2.69, rig: this.rig('gefen'), speed: 2.6, eye: 1.55, dist: 3.4, fov: 58, bounds: { x0: -9.4, x1: 9.4, z0: -6.4, z1: 6.4 },
        blocks: [{ x0: -3.3, x1: 0.9, z0: -6.65, z1: -5.75 }, { x0: -7.55, x1: -5.65, z0: -6.4, z1: -5.0 }, { x0: 2.3, x1: 4.5, z0: -3.8, z1: 1.8 }, { x0: 5.6, x1: 8.0, z0: 1.0, z1: 5.8 }, { x0: 7.9, x1: 9.3, z0: -6.5, z1: -6.0 }, { x0: -2.3, x1: -1.5, z0: -5.8, z1: -4.9 }, { x0: E[0] - 0.4, x1: E[0] + 0.4, z0: E[1] - 0.4, z1: E[1] + 0.4 }, { x0: -6.0, x1: -5.1, z0: -5.0, z1: -4.1 }, { x0: 8.2, x1: 9.0, z0: -1.9, z1: -1.1 }] });
      this.obj('c6_o4', ['c6_o4a']); this.tipLine(t(Input.touchMode ? 'c6_h_walkT' : 'c6_h_walk')); this.at(this.k(8), () => { if (run === this.run && stage === 1) this.tipLine(''); });
      let near = false;
      this.sceneTick = dt => {
        this.rigsTick(dt); this.movesTick(dt); if (stage !== 1) return;
        if (this.T.bot) { const tx = bench[0] + 0.7, tz = -4.6, d = Math.hypot(tx - w.x, tz - w.z); if (d > 0.3) { const s = Math.min(d, 2.6 * dt * (this.T.fast ? 3 : 1)); w.x += (tx - w.x) / d * s; w.z += (tz - w.z) / d * s; w.rig.group.position.set(w.x, 0, w.z); } }
        const d = Math.hypot(w.x - (bench[0] + 0.7), w.z - (-5.0)); this.label(0, d > 1.6 ? this.toScreen(bench[0] + 0.7, 1.45, -6.15) : null, t('c6_m_folder'), '#ffc94a');
        const nn = d < 1.6; if (nn !== near) { near = nn; this.btns(nn ? [{ id: 'folder', label: 'c6_b_folder', keys: ['KeyE'], fn: openFolder }] : null); }
        if (nn && this.T.bot) openFolder();
      };
    };
    // the opening: the news (by chapter 5's choice), the emblem, Erez's question
    this.cine(true); this.fadeIn(0.8);
    this.cam([7.6, 2.6, 5.6], [-1.5, 1.0, -4.5], 48); this.camTo([6.6, 2.3, 4.4], [-1.5, 1.0, -4.5], 44, 8);
    this.skipFn = () => { this.cutLines(); this.put('gefen', 1.4, 0, -2.2, -2.69, 'idle'); this.pose('erez', 'crossed'); this.fadeIn(0.4); control(); };
    this.lines([0.6, () => { this.cam([-3.2, 1.7, -3.0], [-5.2, 2.7, -6.8], 40); this.sfx('click'); }, ['news', ch === 'A' ? 'c6_4_nA' : 'c6_4_nB'], ['yoav', ch === 'A' ? 'c6_4_yA' : 'c6_4_yB'],
      () => { this.cam([bench[0] + 1.6, 1.6, -3.9], [bench[0] - 0.7, 1.0, -6.0], 36); }, ['ido', 'c6_4_i1'],
      () => { this.cam([E[0] - 0.5, 1.66, E[1] + 2.1], [E[0], 1.6, E[1]], 32); this.pose('erez', 'talk'); }, ['erez', 'c6_4_e1'],
      () => { this.walkTo('gefen', 1.4, -2.2, 2.2, 'walk'); this.cam([3.6, 1.7, -3.6], [1.2, 1.5, -1.8], 34); }, ['gefen', 'c6_4_g1'],
      () => { this.cam([E[0] + 0.6, 1.64, E[1] + 1.9], [E[0], 1.6, E[1]], 30); }, ['erez', 'c6_4_e2'], ['erez', 'c6_4_e3'], 0.3], () => { this.skipFn = null; if (run === this.run && stage === 0) { this.put('gefen', 1.4, 0, -2.2, -2.69, 'idle'); this.pose('erez', 'crossed'); control(); } });
    this.winFn = () => { if (stage === 1) openFolder(); else if (stage === 2 && fUI) { while (fUI.open && fUI.i < 3) fUI.turn(1); fUI.close(); } else if (this.skipFn) this.skipFn(); };
    this.info = () => ({ stage, near: !!this.btn('folder'), page: fUI ? fUI.i : -1, ch, wx: this.walk ? Math.round(this.walk.x * 10) / 10 : null, wz: this.walk ? Math.round(this.walk.z * 10) / 10 : null });
    void g0; void F;
  });

  /* ============================================================================================ mission 5: the compound */
  // local metres, north = -z. The gate (south, z 34) is where we come in; the warehouse fills the north-west (x -36..4, z -32..-8),
  // the vehicle bay the north-east (x 12..38, z -32..-10), the yard of containers between. The tanker stands against the
  // warehouse's south wall; its blast opens the wall (tag hole) and drops a container stack across the west lane.
  function compoundBuild(A) {
    const WALL = 0x4f4d48, CON = [0x7a3328, 0x2a5270, 0x375e40, 0x8a6c26, 0x4d5159];
    A.deco(80, 0.03, 68, 0x3a3b3f, 0, 0, 0);
    A.box(-40, -34.4, 40, -34, { h: 4, color: WALL }); A.box(-40.4, -34, -40, 34, { h: 4, color: WALL }); A.box(40, -34, 40.4, 34, { h: 4, color: WALL });
    A.box(-40, 34, -4, 34.4, { h: 3, color: WALL }); A.box(4, 34, 40, 34.4, { h: 3, color: WALL }); A.box(-4, 34.6, 4, 35, { h: 3, color: null });
    A.deco(4.2, 2.4, 0.15, 0x1d1f24, -2.6, 0, 32.4, { ry: 0.9, rz: 1.45 });     // the gate leaf on the ground
    // the warehouse
    const ww = (x0, z0, x1, z1, o) => A.box(x0, z0, x1, z1, Object.assign({ h: 7, color: 0x5c5953, smat: 'concrete' }, o || {}));
    ww(-36, -32.4, 4, -32); ww(-36.4, -32, -36, -8); ww(4, -32, 4.4, -8);
    ww(-36, -8.4, -20, -8); ww(-20, -8.4, -14, -8, { tag: 'hole', color: 0x66615a }); ww(-14, -8.4, -11, -8); ww(-5, -8.4, 4, -8);
    A.box(-11, -8.3, -5, -8.1, { h: 4.2, color: 0x3d4a5c, smat: 'metal', tag: 'door' }); A.deco(6, 2.8, 0.25, 0x7d7a72, -8, 4.2, -8.2);
    for (const x of [-30, -18, -6]) A.deco(0.3, 0.3, 24, 0x4a4d55, x, 6.8, -20, { metal: 0.5 });
    [[-32, -27, -22, -25.6], [-32, -20.4, -22, -19], [-16, -27, -6, -25.6], [-16, -20.4, -6, -19]].forEach(s => { A.box(s[0], s[1], s[2], s[3], { h: 3.2, color: 0x5a6070, cover: 'high', smat: 'metal' }); for (let x = s[0] + 1; x < s[2]; x += 2.2) A.deco(1.6, 0.8, 1.0, 0xb08a4a, x, 1.2, (s[1] + s[3]) / 2); });
    [[-26, -13], [-9, -13.5], [-1, -22], [-30, -12], [-14, -30]].forEach(p => A.box(p[0] - 0.8, p[1] - 0.8, p[0] + 0.8, p[1] + 0.8, { h: 1.05, color: 0x8a6a48, cover: 'low', smat: 'wood' }));
    // the office floor up the stairs (y 4) and its glass front
    A.slab(-36, -32, -23.6, -24, 4, 0x6a6560); A.ramp(-26, -14, -23.6, -24, 0, 4, 'z', 0x6a6a6a);
    A.box(-36, -24.2, -26, -24, { y0: 4, h: 1.0, color: 0x3a3d44, cover: 'low', smat: 'metal', see: true, shoot: true }); A.deco(10, 2.2, 0.06, 0x9fd8e8, -31, 5, -24.1, { alpha: 0.3 });
    A.lampAt(-20, 6.4, -20, 0xffe2b0, 1.2, 24); A.lampAt(-6, 6.4, -14, 0xffe2b0, 1.0, 20);
    // the yard: containers, barriers, the stack that falls, the tanker
    const cn = (x, z, len, ci, rot, up, o) => { const w = rot ? len : 2.5, d = rot ? 2.5 : len; return A.box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, Object.assign({ y0: up ? 2.6 : 0, h: 2.6, color: CON[ci % CON.length], cover: 'high', smat: 'metal' }, o || {})); };
    cn(-26, 4, 12, 0, true, false, { tag: 'stack' }); cn(-26, 4, 12, 1, true, true, { tag: 'stack' });
    cn(-28, 7.6, 12, 0, true, false, { tag: 'fallen' }); { const m = A.deco(12, 2.6, 2.5, CON[1], -28.5, 0.4, 10.2, { ry: 0.18, rz: 0.35 }); if (m) (A.tags.fallen || (A.tags.fallen = [])).push(m); } A.hide('fallen', true);
    cn(-8, 12, 6, 1); cn(10, 6, 12, 2, true); cn(22, 16, 12, 3); cn(22, 16, 12, 4, false, true); A.slab(20.75, 10, 23.25, 22, 5.2, null);
    cn(-18, 22, 6, 4, true); cn(26, -2, 6, 0); cn(32, 22, 6, 2);
    const jb = (x, z, rot) => (rot ? A.box(x - 0.3, z - 1.4, x + 0.3, z + 1.4, { h: 0.95, color: 0xb9b6ae, cover: 'low' }) : A.box(x - 1.4, z - 0.3, x + 1.4, z + 0.3, { h: 0.95, color: 0xb9b6ae, cover: 'low' }));
    jb(0, 18); jb(-10, 25); jb(14, 25); jb(-4, 3); jb(6, -3, true); jb(-32, 18, true); jb(30, 8);
    A.box(-21, -4.6, -13, -1.4, { h: 3, color: null, cover: 'high', smat: 'metal', tag: 'tankC' });
    // the vehicle bay: walls, the gate Dolev opens
    const bw = (x0, z0, x1, z1, o) => A.box(x0, z0, x1, z1, Object.assign({ h: 4.4, color: 0x6a6f78, smat: 'metal' }, o || {}));
    bw(12, -32.4, 38, -32); bw(38, -32, 38.4, -10); bw(11.6, -32, 12, -10); bw(12, -10.4, 18, -10); bw(30, -10.4, 38, -10);
    A.box(18, -10.3, 30, -10.1, { h: 4.2, color: 0x2f3540, smat: 'metal', tag: 'bayGate' });
    A.lampAt(24, 4.2, -20, 0xdfe8ff, 1.0, 22); A.lampAt(0, 7, 20, 0xffd9a0, 1.1, 30); A.deco(0.2, 7, 0.2, 0x3a3d44, 0.4, 0, 20); A.lampAt(-24, 7, 16, 0xffd9a0, 1.0, 26); A.deco(0.2, 7, 0.2, 0x3a3d44, -23.6, 0, 16);
    // our two cars outside the gate's gap
    A.box(-3.6, 29.2, 0.6, 32.0, { h: 1.3, color: null, cover: 'high', smat: 'metal' }); A.box(1.6, 29.6, 5.8, 32.6, { h: 1.75, color: null, cover: 'high', smat: 'metal' });
  }
  const Y_FROM = [[-30, -4], [-4, -4], [30, -6], [36, 4], [-36, 14], [36, 18]], B_FROM = [[-17, -12], [-26, -14], [-10, -16]], IN_FROM = [[-30, -28], [-10, -28], [0, -14], [-20, -30], { x: -32, y: 4, z: -28 }, { x: -28, y: 4, z: -30 }];

  S6.def('assault', function () {
    const F = this.save.flags, G = HGun, run = this.run;
    if (F.bay) { this.go('manager'); return; }     // a reload after the bay: straight to the chase
    const A = this.arena({ bounds: [-40, -34, 40, 34], yMax: 14, preset: 'night', ground: 0x2e2f33, shadow: 56, backdrop: [CPD.x, CPD.z], alt: 0, exposure: 1.02, build: compoundBuild, active: 'gefen',
      members: [{ id: 'gefen', x: 0, z: 26, h: PI }, { id: 'erez', x: 2.6, z: 26.6, h: PI }, { id: 'ido', x: -2.6, z: 27, h: PI }, { id: 'hadar', x: 22, z: 15, y: 5.2, h: PI, loadout: ['LONGSHOT', 'VESPER 9'] }, { id: 'dolev', x: 4.8, z: 28.4, h: PI }],
      onEvent: (ev, A) => event(ev, A), tick: (dt, A) => tick(dt, A) });
    if (!A) return;
    this.armUp(A); A.sp.set('fallen', false); try { G.hold('hadar', [22, 5.2, 15, PI], { fight: true }); } catch (e) {}
    const prop = (k, col, x, z, h, o) => { let r = null; try { r = HLAKit.vehicle(k, { color: col, seed: 4, lights: !!(o && o.lights) }); } catch (e) { return null; } r._own = true; r.group.position.set(x, 0, z); r.group.rotation.y = h; A.scene.add(r.group); this.props.push(r); return r; };
    prop('lowrider', '#0b0b0d', -1.5, 30.6, PI); prop('suv', '#0b0b0d', 3.7, 31.1, PI + 0.2);
    const tanker = prop('truck', '#9a9da3', -17, -3, PI / 2); prop('suv', '#0b0b0d', 20, -21, 0.1); prop('van', '#1b1c20', 26.5, -24, -0.1); const mcar = prop('sedan', '#141518', 33, -18, -0.2, { lights: true });
    let ph = 0, lastT = 0, tankT = 0, markT = 14, markE = null, markK = 0, bayUse = null, bayT = 0;
    this.music('la_war', 1.4); this.amb(0.6, { night: 1, battle: 1 }); this.card(5, 4.5); this.fadeIn(0.6); this.fightHelp();
    A.obj('c6_o5', ['c6_o5a']);
    this.lines([0.8, ['gefen', 'c6_5_g1'], ['erez', 'c6_5_e1'], ['hadar', 'c6_5_h1'], 1, ['nehorai', 'c6_5_n0', { radio: true }]]);
    G.barrel(-17, 0, -0.9, { r: 9, dmg: 320, tag: 'tank' }); G.barrel(8, 0, 14.5, { r: 6, dmg: 190, tag: 'b1' }); G.barrel(-30, 0, -15, { r: 6, dmg: 190, tag: 'b2' });
    G.wave([foe('cover'), foe('rush'), foe('cover'), foe('flank'), foe('rush'), foe('cover'), foe('shield'), foe('cover'), foe('rush')], { from: Y_FROM, tag: 'y1', delay: 1.2, gap: 0.9 });
    try { G.spawn(foe('sniper', { x: 10, z: 6, y: 2.6, h: PI, tag: 'y1' })); } catch (e) { console.error(e); }
    const blast = () => {   // the tanker goes: the wall opens, the stack falls across the west lane
      if (ph !== 1) return; ph = 2; A.hide('hole', true); A.sp.set('hole', false); A.hide('stack', true); A.sp.set('stack', false); A.hide('fallen', false); A.sp.set('fallen', true); A.sp.set('tankC', false);
      try { if (tanker) { tanker.setWreck(true); tanker.group.rotation.z = 0.25; } } catch (e) {}
      try { if (A.fx) { A.fx.explosion(-17, 1.5, -3, { r: 9, scorch: true }); A.fx.burst('debris', -17, 2, -8, { n: 40, speed: 9 }); A.fx.burst('dust', -26, 1, 6, { n: 30, speed: 5 }); } } catch (e) {}
      this.sfx('explBig'); this.sfx('carCrush'); this.toast('c6_t_route', '#ffc94a'); A.obj('c6_o5', ['c6_o5a', 'c6_o5b', 'c6_o5c'], [-17, 0, -8], 2.5);
      G.wave([foe('rush'), foe('cover'), foe('flank'), foe('rush')], { from: B_FROM, tag: 'yb', delay: 2.2, gap: 0.8 });
      G.wave([foe('cover'), foe('shield'), foe('cover'), foe('rush'), foe('heavy', { solo: true }), foe('cover'), foe('flank')], { from: IN_FROM, tag: 'in', delay: 7, gap: 1.3 });
      this.lines([2.2, ['erez', 'c6_5_e1b'], 2]);
    };
    const bay = () => {
      if (ph !== 2) return; ph = 3; bayT = A.t; A.obj('c6_o5', ['c6_o5a', 'c6_o5b', 'c6_o5c', 'c6_o5d'], [24, 0, -8], 2.2); this.say('dolev', 'c6_5_d1'); this.sfx('checkpoint');
      if (this.T.bot) { try { G.setActive('dolev'); } catch (e) {} }
      let warned = 0;
      bayUse = G.use({ x: 24, z: -7.6, r: 2.4, label: t('c6_u_bay'), hold: this.T.fast ? 0.3 : 2.2, once: true, bot: true,
        can: m => { const ok = m && m.id === 'dolev'; if (!ok && A.t - warned > 6) { warned = A.t; this.toast('c6_t_dolev', '#ffc94a'); } return ok; },
        onUse: () => opened() });
    };
    const opened = () => {   // the gate rolls up; the manager was hiding in there and drives out
      if (ph !== 3) return; ph = 4; A.hide('bayGate', true); A.sp.set('bayGate', false); F.bay = 1; F.cars = 3; this.persist(); this.toast('c6_t_cars', '#7dffb0'); this.sfx('door');
      this.arenaCine(true); let tt = 0; const p0 = [33, -18], p1 = [24, -4], p2 = [41, 20];
      this.cam([14, 1.7, 2], [28, 1, -14], 44);
      this.sceneTick = dt => { tt += dt; if (!mcar) return; const k = clamp(tt / 1.4, 0, 1), k2 = clamp((tt - 1.4) / 1.6, 0, 1), g = mcar.group; if (k < 1) { g.position.set(lerp(p0[0], p1[0], k), 0, lerp(p0[1], p1[1], k)); g.rotation.y = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]); } else { g.position.set(lerp(p1[0], p2[0], k2), 0, lerp(p1[1], p2[1], k2)); g.rotation.y = Math.atan2(p2[0] - p1[0], p2[1] - p1[1]); } this.spin(mcar, 14, dt); this.cam([14 + k2 * 4, 1.7, 2 + k2 * 6], [g.position.x, 0.9, g.position.z], 44); };
      this.sfx('tyreScreech', { duration: 1.6 });
      this.lines([0.6, ['nehorai', 'c6_5_n5', { radio: true }], ['dolev', 'c6_5_d2'], ['yoav', 'c6_5_y1', { radio: true }]], () => { if (run === this.run) this.cut(() => this.go('manager'), 0.5); });
    };
    const event = (ev, A) => {
      if (ev.type === 'allDead') { if (ev.tag === 'y1' && ph === 0) this.at(0.8, () => { if (ph !== 0) return; ph = 1; tankT = 0; A.obj('c6_o5', ['c6_o5a', 'c6_o5b'], [-17, 1, -3], 3); this.say('nehorai', 'c6_5_n4', { radio: true }); this.sfx('checkpoint'); });
        else if (ev.tag === 'in' && ph === 2 && G.count('yb') === 0) this.at(0.9, bay); else if (ev.tag === 'yb' && ph === 2 && G.count('in') === 0) this.at(0.9, bay); }
      else if (ev.type === 'barrel' && ev.tag === 'tank') { if (ph <= 1) { ph = 1; blast(); } }
      else if (ev.type === 'down' && ev.id && ev.id !== 'ido') this.say('ido', 'c6_5_i1', { bark: true });
    };
    const tick = (dt, A) => {
      if (ph === 3 && this.T.bot && A.t - bayT > 14) opened();   // the bot never stalls on the bay
      if (ph === 1) { tankT += dt; if (tankT > (this.T.fast || this.T.bot ? 3 : 25)) { tankT = -99; this.say('hadar', 'c6_5_h2', { bark: true }); try { G.explode(-17, 1, -0.9, { r: 9, dmg: 320, by: 'hadar' }); } catch (e) {} if (ph === 1) blast(); } }
      // Nehorai marks one of them from the cameras now and then
      if (ph < 4) { markT -= dt; if (markT <= 0) { markT = 20; const cur = A.cur(); let best = null, bd = 0; try { for (const e of G.actors()) { if (!e.alive) continue; const d = cur ? Math.hypot(e.x - cur.x, e.z - cur.z) : 0; if (d > 14 && d > bd) { bd = d; best = e; } } } catch (e) {} if (best) { markE = best; markK = 5; this.say('nehorai', ['c6_5_n1', 'c6_5_n2', 'c6_5_n3'][(A.t | 0) % 3], { radio: true, bark: true }); } } }
      if (markE) { markK -= dt; if (markK <= 0 || !markE.alive) { markE = null; this.label(3, null); } else this.label(3, this.toScreen(markE.x, markE.y + 2.3, markE.z), '◆', '#ff5a4a'); }
      // the last man of a wave never holds the fight up
      const tag = ph === 0 ? 'y1' : ph === 2 ? (G.count('in') ? 'in' : 'yb') : null;
      if (tag) { let left = null; try { if (G.count(tag) === 1) left = G.actors(tag).find(a => a.alive) || null; } catch (e) { left = null; }
        if (left) { lastT += dt; if (lastT > (this.T.fast ? 4 : 30)) { lastT = -99; const h = A.member('hadar'); this.say('hadar', 'c6_5_h3', { bark: true }); try { if (h) G.shot([h.x, h.y + 1.5, h.z], left, { by: 'hadar', dmg: 999, tracer: true }); else left.kill(null); } catch (e) { try { left.kill(null); } catch (e2) {} } } } else if (lastT > 0) lastT = 0; }
    };
    this.onLeave(() => { this.label(3, null); if (bayUse) { try { bayUse.remove(); } catch (e) {} } });
    this.winFn = () => { if (ph === 0) { try { for (const e of G.actors('y1')) e.kill(null); } catch (e) {} } else if (ph === 1) { ph = 1; blast(); } else if (ph === 2) { try { for (const e of G.actors()) e.kill(null); } catch (e) {} } else if (ph === 3) opened(); };
    this.info = () => ({ ph, foes: (() => { try { return G.count(); } catch (e) { return -1; } })(), cur: G.current ? G.current.id : null, hole: !!(A.sp && ph >= 2), bay: !!F.bay });
  });
  if (window.C6_TEXT) C6_TEXT({ c6_5_e1b: ['זה מה שנקרא לדפוק על הדלת.', 'That is what I call knocking on the door.'] });

  /* ============================================================================================ the manager's run */
  S6.def('manager', function () {
    const run = this.run, F = this.save.flags, W0 = this.world(); if (!W0) { this.go('boss'); return; }
    const fb = [[CPD.x, CPD.z], [1581, 1340], [1881, 1340], [1881, 740], [BS.x, BS.z]];
    const route = this.routeTo(CPD.x, CPD.z, BS.x, BS.z, fb), P = this.poly(route), mp = {};
    this.time('night', 0); this.music('la_chase', 1.2); this.amb(0.5, { la: 1, night: 1 });
    let rig = null; try { rig = HLAKit.vehicle('suv', { color: '#0b0b0d', seed: 5, lights: true }); } catch (e) { rig = null; }
    P.at(0, mp); const S = this.drive({ route, at: { x: mp.x, z: mp.z, h: mp.h }, speed: 8, rig, vehicle: 'van', crew: ['yoav', 'gefen', 'erez'], tick: (dt, car, RS) => tick(dt, car, RS) });
    if (!S) { this.go('boss'); return; }
    try { S.tr.ints = []; for (const L of S.tr.lanes) L.stops = []; } catch (e) {}
    // the manager: his own car on the same streets, 45 m ahead
    let ms = 45, mv = 14, mhp = 1, stun = 0, hitT = 0, shotT = 0, farT = 0, ended = false, hits = 0, said = {};
    P.at(ms, mp); const mc = this.veh('sedan', '#141518', mp.x, mp.z, mp.h, { seed: 9 });
    const once = (k, fn) => { if (said[k]) return; said[k] = 1; fn(); };
    const armK = this.carArmor();
    this.fadeIn(0.6); this.obj('c6_o6', ['c6_o6a']); this.tipLine(t(Input.touchMode ? 'c6_h_chaseT' : 'c6_h_chase')); this.at(this.k(9), () => { if (run === this.run) this.tipLine(''); });
    this.lines([0.8, ['yoav', 'c6_6_y1'], 2, ['nehorai', 'c6_6_n1', { radio: true }], 3, ['erez', 'c6_6_e1']]);
    try { HRide.goal(BS.x, BS.z, t('c6_m_mgr')); } catch (e) {}
    const fx = () => { try { return HLAKit.fx(W0.scene); } catch (e) { return null; } };
    const end = how => {
      if (ended) return; ended = true; F.mgr = how; this.persist(); this.labelsOff(); this.chipDel('mgr'); this.winFn = null;
      if (how === 'caught') { this.sfx('crash', { intensity: 1 }); this.sfx('tyreScreech', { duration: 1.2 }); this.say('yoav', 'c6_6_y2'); try { mc.setDamage(0.9); } catch (e) {} }
      else this.say('yoav', 'c6_6_y3');
      this.at(this.k(2.2), () => { if (run === this.run) this.cut(() => this.go('boss'), 0.5); });
    };
    const tick = (dt, car, RS) => {
      if (ended || this.failing || !mc) return;
      // his drive: fast on the straights, slower into the corners, slower still when hit
      const bot = this.T.bot, top = bot ? 12.5 : 23.5; P.at(ms, mp); const corner = mp.next && mp.toEnd < 26 ? 10.5 : top, tv = stun > 0 ? 6 : Math.min(top, corner);
      stun = Math.max(0, stun - dt); mv += clamp(tv - mv, -12 * dt, 6 * dt); ms += mv * dt; P.at(ms, mp);
      const g = mc.group, LO = 3.2; mp.x += -Math.cos(mp.h) * LO; mp.z += Math.sin(mp.h) * LO; g.position.set(mp.x, W0.ground(mp.x, mp.z), mp.z);   // in the lane to the right of the centre line let dh = mp.h - g.rotation.y; while (dh > PI) dh -= 2 * PI; while (dh < -PI) dh += 2 * PI; g.rotation.y += dh * Math.min(1, dt * 7) + (stun > 0 ? Math.sin(stun * 18) * 0.04 : 0); this.spin(mc, mv, dt);
      if (ms >= P.len - 2) { end('reached'); return; }
      const d = Math.hypot(car.x - mp.x, car.z - mp.z);
      if (bot) { try { const cs = P.near(car.x, car.z), ahead = (typeof cs === 'number' ? cs : (cs && cs.s) || 0) > ms + 3; RS.limit = ahead ? 3 : d > 14 ? 19 : mv + 2.5; } catch (e) {} }   // the test bot stays on his tail instead of passing him
      // a ram: close and closing
      hitT -= dt; if (d < 4.6 && hitT <= 0 && Math.abs(car.vf) > 4) { hitT = 1.1; hits++; stun = 1.0; ms += 2.5; mhp -= 0.14 + clamp((Math.abs(car.vf) - mv) * 0.01, 0, 0.08); car.vf *= 0.72; try { RS.cam.trauma = Math.min(1, (RS.cam.trauma || 0) + 0.6); RS.hp = Math.max(0.05, RS.hp - 0.03 * armK); } catch (e) {} this.sfx('crash', { intensity: 0.8 }); const f = fx(); try { if (f) f.burst('spark', (car.x + mp.x) / 2, 0.8, (car.z + mp.z) / 2, { n: 24, speed: 7 }); } catch (e) {} if (hits === 2) once('g1', () => this.say('gefen', 'c6_6_g1')); }
      // Gefen and Erez shoot from the windows when he is close
      shotT -= dt; if (d < 32 && shotT <= 0) { shotT = 0.42; mhp -= 0.007; const f = fx(); try { if (f) { f.tracer(car.x, 1.6, car.z, mp.x + (Math.random() - 0.5), 1.0, mp.z + (Math.random() - 0.5), { color: 0xffe9a0 }); f.burst('spark', mp.x, 1.0, mp.z, { n: 3, speed: 3 }); } } catch (e) {} this.sfx('gunRifle', { x: car.x, y: 1.5, z: car.z, intensity: 0.5 }); }
      this.chip('mgr', t('c6_mgr'), this.ltr(Math.round(Math.max(0, mhp) * 100) + '%'), mhp < 0.35 ? '#7dffb0' : '#ffb07a', Math.max(0, mhp), false);
      this.label(0, this.toScreen(mp.x, 3.0, mp.z), t('c6_m_mgr') + ' · ' + this.ltr(Math.round(d) + ' m'), d > 160 ? '#ff5a4a' : '#ffb07a');
      if (mhp <= 0) { end('caught'); return; }
      if (d > 220) { farT += dt; if (farT > 7 && !this.T.god) { ended = true; this.failCard('c6_f_lost', 'c6_f_lostS'); } } else farT = Math.max(0, farT - dt * 2);
    };
    this.winFn = () => end('caught');
    this.test = { near: () => { P.at(ms - 14, mp); HRide.reset({ x: mp.x, z: mp.z, h: mp.h, speed: 14 }); }, far: () => { P.at(Math.max(0, ms - 400), mp); HRide.reset({ x: mp.x, z: mp.z, h: mp.h, speed: 0 }); } };
    this.info = () => ({ mhp: Math.round(mhp * 100), hits, ms: Math.round(ms), len: Math.round(P.len), d: this.car() ? Math.round(Math.hypot(this.car().x - mp.x, this.car().z - mp.z)) : null, ended, farT: Math.round(farT * 10) / 10 });
  });

  /* ============================================================================================ the showdown: Valen in his chop shop */
  function shopBuild(A) {
    const WALL = 0x75736c;
    A.deco(60, 0.03, 52, 0x48494d, 0, 0, 0);
    A.box(-30, -26.4, 30, -26, { h: 7, color: WALL }); A.box(-30.4, -26, -30, 26, { h: 7, color: WALL }); A.box(30, -26, 30.4, 26, { h: 7, color: WALL });
    A.box(-30, 26, -6, 26.4, { h: 7, color: WALL }); A.box(6, 26, 30, 26.4, { h: 7, color: WALL }); A.box(-6, 26.6, 6, 27, { h: 7, color: null }); A.deco(12, 1.2, 0.3, 0x2f3540, 0, 5.8, 26.2);
    // the lifts with cars up on them, tyre stacks, the paint booth, the office box
    for (const x of [-14, 0, 14]) { A.box(x - 2.6, -6, x + 2.6, -2, { h: 1.9, color: null, cover: 'high', smat: 'metal' }); A.deco(0.4, 2.2, 0.4, 0xd8b23a, x - 2.2, 0, -4); A.deco(0.4, 2.2, 0.4, 0xd8b23a, x + 2.2, 0, -4); }
    [[-22, 6], [-8, 10], [8, 9], [22, 5], [-18, -14], [18, -15], [-4, 16], [12, 18]].forEach(p => { A.box(p[0] - 0.7, p[1] - 0.7, p[0] + 0.7, p[1] + 0.7, { h: 1.0, color: 0x1e1f22, cover: 'low', smat: 'wood' }); });
    A.box(-28, -20, -20, -12, { h: 3.4, color: 0x9aa1aa, cover: 'high', smat: 'metal' }); A.box(20, -21, 28, -14, { h: 3, color: 0x5b5f68, cover: 'high', smat: 'concrete' });
    A.box(-4, -16, 4, -14.6, { h: 1.1, color: 0x3a2c22, cover: 'low', smat: 'wood' });
    // the catwalk along the back wall (y 3.6) and its two stairs
    A.slab(-28, -25.6, 28, -22, 3.6, 0x55585f); A.box(-26, -22.2, 26, -22, { y0: 3.6, h: 1.0, color: 0x3a3d44, cover: 'low', smat: 'metal', see: true, shoot: true });
    A.ramp(-30, -8, -28, -22, 0, 3.6, 'z', 0x6a6a6a); A.ramp(28, -8, 30, -22, 0, 3.6, 'z', 0x6a6a6a);
    A.lampAt(-12, 6.6, -8, 0xffe2b0, 1.2, 24); A.lampAt(12, 6.6, -8, 0xffe2b0, 1.2, 24); A.lampAt(0, 6.6, 12, 0xdfe8ff, 1.0, 24);
    for (let i = 0; i < 6; i++) A.deco(0.2, 0.2, 52, 0x4a4d55, -25 + i * 10, 6.9, 0, { metal: 0.5 });
  }
  S6.def('boss', function () {
    const F = this.save.flags, G = HGun, run = this.run, reached = F.mgr === 'reached';
    const A = this.arena({ bounds: [-30, -26, 30, 26], yMax: 12, preset: 'night', ground: 0x404145, shadow: 44, backdrop: [BS.x, BS.z], alt: 0, exposure: 1.16, build: shopBuild, active: 'gefen',
      members: [{ id: 'gefen', x: 0, z: 20, h: PI }, { id: 'erez', x: 3, z: 20.6, h: PI }, { id: 'yoav', x: -3, z: 21, h: PI }, { id: 'ido', x: 5.6, z: 22, h: PI }],
      onEvent: (ev, A) => event(ev, A), tick: (dt, A) => tick(dt, A) });
    if (!A) return;
    this.armUp(A);
    const prop = (k, col, x, z, h, dmg) => { let r = null; try { r = HLAKit.vehicle(k, { color: col, seed: 6, lights: false }); } catch (e) { return null; } r._own = true; r.group.position.set(x, 0, z); r.group.rotation.y = h; A.scene.add(r.group); this.props.push(r); if (dmg) { try { r.setDamage(dmg); } catch (e) {} } return r; };
    for (const x of [-14, 0, 14]) { const r = prop(['sedan', 'lowrider', 'suv'][(x / 14 + 1) | 0], ['#7a2a22', '#2f5d7a', '#c9c5bb'][(x / 14 + 1) | 0], x, -4, PI / 2); if (r) r.group.position.y = 1.9; }
    prop('suv', '#0b0b0d', -1, 23.6, PI + 0.1); if (reached) prop('sedan', '#141518', 22, 10, 0.6, 0.6); else prop('sedan', '#141518', -20, 21, 2.4, 0.9);
    if (!reached) { this.put('crown9', -17, 0, 22, PI / 2, 'handsUp'); this.sceneTick = dt => this.rigsTick(dt); }
    let ph = 0, boss = null, hp0 = 1, lastT = 0, cineT = 0;
    this.music('la_war', 1.2); this.amb(0.55, { night: 1, battle: 1 }); this.fadeIn(0.5);
    // Valen and his people
    try { boss = G.spawn(foe('heavy', { kind: 'gardenerHeavy', x: 0, z: -15.6, h: 0, hp: 1400, armor: 320, weapon: 'HAMSA', tag: 'boss' })); hp0 = boss ? boss.hp : 1; } catch (e) { console.error(e); boss = null; }
    const guards = [foe('cover', { x: -10, z: -10 }), foe('cover', { x: 10, z: -10 }), foe('sniper', { x: -16, z: -24, y: 3.6, h: 0 }), foe('sniper', { x: 16, z: -24, y: 3.6, h: 0 })];
    if (reached) guards.push(foe('cover', { x: 20, z: 6 }), foe('rush', { x: -22, z: 2 }));
    for (const g of guards) { try { G.spawn(Object.assign({ tag: 'g0' }, g)); } catch (e) { console.error(e); } }
    // the opening words, frozen
    this.arenaCine(true); this.cam([4.5, 2.0, 12], [0, 1.6, -15.6], 40); this.camTo([3, 1.9, 6], [0, 1.7, -15.6], 30, 4);
    const fight = () => { if (ph !== 0 || run !== this.run) return; ph = 1; this.arenaCine(false); this.fightHelp(); A.obj('c6_o7', ['c6_o7a']); this.cutLines(); this.skipFn = null; };
    this.skipFn = fight;
    this.lines([0.5, ...(reached ? [] : [() => { this.cam([-13.5, 1.7, 19], [-17, 1.2, 22], 36); }, ['manager', 'c6_7_m1']]),
      () => { this.cam([3, 1.9, 6], [0, 1.7, -15.6], 30); }, ['boss', 'c6_7_v1'], () => { this.cam([-1.5, 1.7, 16.6], [0, 1.6, 20], 32); }, ['gefen', 'c6_7_g1'],
      () => { this.cam([2.2, 1.8, -8], [0, 1.7, -15.6], 30); }, ['boss', 'c6_7_v2'], () => { this.cam([1.6, 1.7, 17.6], [3, 1.6, 20.6], 32); }, ['erez', 'c6_7_e1'], 0.3], fight);
    const event = (ev, A) => {
      if (ev.type === 'kill' && ev.actor === boss) won();
      else if (ev.type === 'down' && ev.id && ev.id !== 'ido') this.say('ido', 'c6_5_i1', { bark: true });
    };
    const won = () => {
      if (ph >= 5) return; ph = 5; try { for (const e of G.actors()) if (e !== boss) e.kill(null); } catch (e) {}
      this.arenaCine(true); const gm = A.member('gefen'), gx = gm ? clamp(gm.x, -24, 24) : 0, gz = gm ? clamp(gm.z, -18, 20) : 8;
      try { G.teleport('gefen', gx, gz, 0, PI); G.teleport('erez', gx + 1.3, gz + 0.5, 0, PI - 0.3); G.teleport('ido', gx - 1.4, gz + 0.9, 0, PI + 0.3); } catch (e) {}
      this.cam([gx + 0.6, 1.65, gz - 4.2], [gx, 1.45, gz + 0.3], 40); this.camTo([gx + 0.3, 1.62, gz - 3.4], [gx, 1.45, gz + 0.3], 36, 6); this.sfx('checkpoint'); this.music('la_dawn', 1.5);
      const rw = this.baseReward ? this.baseReward('compound') : null;
      this.lines([0.8, ['gefen', 'c6_7_g2'], ['erez', 'c6_7_e3'], ['ido', 'c6_7_i1'], () => { this.toast('c6_t_terr', '#7dffb0'); if (rw) this.toast2('c6_t_reward', rw, '#ffc94a'); }, 2.2],
        () => { if (run === this.run) this.cut(() => this.go('party'), 0.7); });
    };
    const tick = (dt, A) => {
      if (!boss || ph === 0 || ph >= 5) return; const k = boss.alive ? boss.hp / hp0 : 0;
      if (ph === 1 && k < 0.7) { ph = 2; this.say('boss', 'c6_7_v3'); A.obj('c6_o7', ['c6_o7a', 'c6_o7b']); G.wave([foe('rush'), foe('cover'), foe('flank'), foe('rush'), foe('shield')], { from: [[-28, 8], [28, 8], [-28, -6], [28, -6]], tag: 'b1', delay: 1, gap: 0.9 }); }
      else if (ph === 2 && k < 0.4) { ph = 3; this.say('boss', 'c6_7_v4'); A.obj('c6_o7', ['c6_o7a', 'c6_o7b', 'c6_o7c']); try { if (A.fx) A.fx.burst('smoke', boss.x, 1, boss.z, { n: 30, speed: 3 }); G.teleport(boss, 0, -23.8, 3.6, 0); } catch (e) {} G.wave([foe('rush'), foe('cover'), foe('rush'), foe('flank')], { from: [[-28, 12], [28, 12], [-20, 20], [20, 20]], tag: 'b2', delay: 1.4, gap: 1 }); }
      else if (ph === 3 && k < 0.15) { ph = 4; try { if (A.fx) A.fx.burst('dust', boss.x, 4, boss.z, { n: 20, speed: 4 }); G.teleport(boss, 0, -12, 0, 0); } catch (e) {} this.say('erez', 'c6_7_e2'); }
      // a guard who hides forever does not hold the fight up once Valen is down to his last legs
      if (ph >= 3) { let n = 0; try { n = G.count() - (boss.alive ? 1 : 0); } catch (e) {} if (n > 0 && n <= 2) { lastT += dt; if (lastT > (this.T.fast ? 4 : 30)) { lastT = 0; try { for (const e of G.actors()) if (e !== boss) { e.kill(null); break; } } catch (e) {} } } else lastT = 0; }
      void cineT;
    };
    this.winFn = () => { if (ph === 0) fight(); else if (boss && boss.alive) { try { boss.kill(null); } catch (e) {} won(); } };
    this.info = () => ({ ph, boss: boss ? Math.round((boss.alive ? boss.hp : 0) / hp0 * 100) : null, foes: (() => { try { return G.count(); } catch (e) { return -1; } })(), reached, cur: G.current ? G.current.id : null });
  });
  if (window.C6_TEXT) C6_TEXT({ c6_t_reward: ['נוסף לבסיס: {s}', 'Added to the base: {s}'] });
})();
