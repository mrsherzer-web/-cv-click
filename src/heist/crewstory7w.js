/* Stage 7 "STREET RULES": MISSION PASSED, the rewards, and the free roam after the couch (src/heist/crewstory7w.js).
   end      the results card over the seven on the new couch; the rewards go to the shared base save (kotc_base)
   world    the warehouse from the inside, on foot: the couch, the books, the garage, the wardrobe, the bag, the big gate; Q changes who you are
   city     the streets by car: the beach, the street race, the club, the side job; Q changes the driver, G the destination
   w_tune   Yoav's garage on the crew's own money        w_club   the club that was Rico's
   w_hit    the side job of the ending where Rico died   w_stash  the side job of the ending where he lived
   Nothing here writes a checkpoint: the story's save is finished and stays finished. Mixed into HCrewStory7. */
(function () {
  'use strict';
  const S7 = window.HCrewStory7; if (!S7 || !window.C7_TEXT) return;
  const { clamp, lerp, wrap, ang, ease } = S7, PI = Math.PI, hyp = Math.hypot, CPD = S7.CPD, BASE = S7.BASE, foe = S7.foe, crown = S7.crown, SEVEN = ['gefen', 'erez', 'ido', 'yoav', 'hadar', 'nehorai', 'dolev'];
  const money = c => '$' + Math.round(c).toLocaleString('en-US');
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, lsDel = k => { try { localStorage.removeItem(k); } catch (e) {} };

  C7_TEXT({
    // the menu, the results
    ch7w: ['עולם פתוח · הבסיס, העסקים והעיר', 'Free roam · the base, the businesses and the city'],
    c7_e_pass: ['🏆 MISSION PASSED', '🏆 MISSION PASSED'], c7_e_t: ['STREET RULES — חוקי הרחוב', 'STREET RULES'], c7_e_s: ['שבעה חברים מהבית. עיר אחת. ספה אחת.', 'Seven friends from home. One city. One couch.'],
    c7_e_end: ['סאני מחכה בבסיס, ליד ה־S הצהוב: עבודה אחת, עשרים וחמישה מיליון דולר.', 'Sunny is waiting at the base, by the yellow S: one job, twenty-five million dollars.'],
    c7_e_r1: ['כסף מהשוד', 'Heist money'], c7_e_r2: ['זכייה במרוץ', 'Race winnings'], c7_e_r3: ['נדל״ן', 'Real estate'], c7_e_r3v: ['מועדון הלילה של ריקו', 'Rico\'s night club'], c7_e_r4: ['טריטוריות', 'Territory'], c7_e_r4v: ['אזור נוסף בדרום העיר', 'One more area in the south of the city'],
    c7_e_r5: ['רכבים', 'Vehicles'], c7_e_r5v: ['מכוניות ספורט ורכבים משופרים', 'Sports cars and tuned rides'], c7_e_r6: ['לבוש', 'Outfits'], c7_e_r6v: ['סקינים חדשים לחבורה', 'New skins for the crew'], c7_e_r7: ['עסקים', 'Business'], c7_e_r7v: ['הכנסה מנכסים · {c} לדקה', 'Income from property · {c} a minute'],
    c7_e_r8: ['עולם פתוח', 'Open world'], c7_e_r8v: ['מרוצים, ביליארד, כדורסל ואופנועי ים', 'Races, pool, basketball and jet skis'], c7_e_r9: ['בסיס', 'Base'], c7_e_r9v: ['המחסן שודרג · הספה החדשה', 'The warehouse upgraded · the new couch'],
    c7_e_r10: ['ריקו וגה', 'Rico Vega'], c7_e_r11: ['קופת החבורה', 'Crew cash'], c7_e_r12: ['זמן משחק', 'Play time'], c7_e_go: ['להמשיך בתור גפן', 'Continue as Gefen'], c7_e_menu: ['לתפריט', 'Main menu'],
    // the base
    c7_w_o: ['הבסיס', 'The base'], c7_w_oa: ['להסתובב חופשי · השער הגדול מוביל לעיר', 'Walk around freely · the big gate leads to the city'],
    c7_w_h: ['WASD הליכה · Shift ריצה · E שימוש · Q להחליף דמות · M מפה', 'WASD walk · Shift run · E use · Q switch character · M map'], c7_w_hT: ['מקל שמאל הליכה · גרירה מימין מסתכלת · הכפתורים למטה', 'Left stick walks · drag on the right to look · buttons below'],
    c7_w_sCouch: ['הספה', 'THE COUCH'], c7_w_sBiz: ['העסקים', 'BUSINESS'], c7_w_sGar: ['המוסך', 'GARAGE'], c7_w_sCloset: ['ארון הבגדים', 'WARDROBE'], c7_w_sGym: ['אימון', 'TRAINING'], c7_w_sFridge: ['המקרר', 'FRIDGE'], c7_w_sGate: ['לעיר', 'TO THE CITY'],
    c7_w_bSit: ['לשבת', 'Sit down'], c7_w_bUp: ['לקום', 'Get up'], c7_w_bBiz: ['לפתוח את הספרים', 'Open the books'], c7_w_bGar: ['לבחור רכב', 'Pick a ride'], c7_w_bCloset: ['להחליף בגדים', 'Change clothes'], c7_w_bGym: ['לנסוע להתאמן בחוף', 'Go train at the beach'], c7_w_bBeer: ['בירה', 'A beer'], c7_w_bGate: ['לצאת לעיר', 'Drive out'], c7_w_bNews: ['חדשות', 'The news'],
    c7_w_k1: ['מי מזמין פיצה? אני משלם. סתם, גפן משלם.', 'Who is ordering pizza? I am paying. Kidding, Gefen is.'], c7_w_k3: ['מי שנוגע לי בסירים, אוכל בחוץ.', 'Whoever touches my pots eats outside.'], c7_w_k4: ['עוד בורג אחד והיא טסה.', 'One more bolt and she flies.'], c7_w_k5: ['הספרים מאוזנים. לשם שינוי.', 'The books balance. For a change.'],
    c7_w_k6: ['שק אחד. אפס תירוצים.', 'One bag. Zero excuses.'], c7_w_k7: ['הספה הזאת יותר נוחה מהמיטה שלי.', 'This couch is comfier than my bed.'], c7_w_beer: ['לחיים.', 'Cheers.'], c7_w_sun1: ['הוא התקשר שוב. הוא לא אוהב לחכות.', 'He called again. He does not like waiting.'], c7_w_g1: ['שיחכה. קודם נחים.', 'Let him wait. First we rest.'],
    c7_n_news: ['חדשות ערוץ 9', 'CHANNEL 9 NEWS'], c7_w_nA1: ['גופתו של ריקו וגה, ראש כנופיית לוס דיאבלוס, נמצאה הלילה על גג חניון בדרום העיר.', 'The body of Rico Vega, head of the Los Diablos gang, was found tonight on a car park roof in the south of the city.'],
    c7_w_nA2: ['המשטרה מתגברת את הסיורים בשכונה. לפי מקורות, אנשיו שנותרו נשבעו לנקום.', 'Police are stepping up patrols in the area. Sources say what is left of his men have sworn revenge.'],
    c7_w_nB1: ['ריקו וגה, ראש לוס דיאבלוס, נעלם מהעיר. המועדון שלו ומתחם המכוניות החליפו בעלים בן לילה.', 'Rico Vega, head of Los Diablos, has vanished from the city. His club and his car lot changed hands overnight.'],
    c7_w_nB2: ['חלק מאנשי הכנופיה עזבו את לוס אנג׳לס. במשטרה מדברים על שקט יחסי בדרום.', 'Some of the gang have left Los Angeles. Police speak of relative quiet in the south.'],
    c7_w_n3: ['ובנושא אחר: שוד המשאית בכביש המהיר עדיין לא פוענח.', 'In other news: the freeway truck robbery remains unsolved.'], c7_w_n4: ['שמעתם? ״לא פוענח״. אנחנו מקצוענים.', 'Hear that? "Unsolved". We are professionals.'],
    // the books
    c7_bz_t: ['העסקים של החבורה', 'THE CREW\'S BUSINESS'], c7_bz_cash: ['קופה', 'Cash'], c7_bz_wait: ['הכנסה שמחכה', 'Income waiting'], c7_bz_take: ['לאסוף', 'Collect'], c7_bz_rate: ['{c} לדקה · נצבר עד 60 דקות', '{c} a minute · builds up for 60 minutes'],
    c7_bz_h1: ['נכסים', 'PROPERTY'], c7_bz_club: ['מועדון הלילה', 'The night club'], c7_bz_lot: ['מתחם המכוניות', 'The car lot'], c7_bz_s1: ['דרום העיר · אזור א׳', 'South side · zone 1'], c7_bz_s2: ['דרום העיר · אזור ב׳', 'South side · zone 2'], c7_bz_up: ['שדרוג · {c}', 'Upgrade · {c}'], c7_bz_max: ['מקסימום', 'MAX'], c7_bz_per: ['{c} לדקה', '{c} / min'],
    c7_bz_h2: ['עבודות', 'JOBS'], c7_bz_jA: ['נקמת הדיאבלוס', 'The Diablos\' revenge'], c7_bz_jAs: ['שיירה שלהם מחפשת אתכם. לחסל אותה לפני שהיא מגיעה לבסיס', 'A convoy of theirs is looking for you. Finish it before it reaches the base'],
    c7_bz_jB: ['המחסן של הכתר', 'The Crown\'s stash'], c7_bz_jBs: ['המידע של ריקו: כספת של הכתר השחור במתחם ישן', 'Rico\'s tip: a Black Crown safe in an old lot'], c7_bz_go: ['לצאת', 'Go'], c7_bz_again: ['שוב', 'Again'], c7_bz_done: ['בוצע', 'done'],
    c7_bz_race: ['מרוץ רחוב בווניס', 'Venice street race'], c7_bz_raceS: ['דמי כניסה {c} · מקום ראשון {p}', 'Entry {c} · first place {p}'], c7_bz_mark: ['לסמן כיעד', 'Set as destination'], c7_bz_rep: ['מוניטין', 'Reputation'],
    c7_bz_repA: ['מפחדים מכם. הדיאבלוס שנותרו מחפשים נקמה, והמשטרה ערה', 'They fear you. What is left of the Diablos wants revenge, and the police are awake'], c7_bz_repB: ['מכבדים אתכם. ריקו עזב, חלק מאנשיו איתו, והכתר השחור חשוף', 'They respect you. Rico is gone, some of his men with him, and the Black Crown is exposed'],
    c7_bz_replay: ['לשחק שוב את שלב 7', 'Replay stage 7'], c7_bz_sure: ['להתחיל את הסיפור מההתחלה? הנכסים והכסף נשארים.', 'Start the story over? Property and cash stay.'], c7_bz_yes: ['כן, מההתחלה', 'Yes, from the start'], c7_bz_no: ['לא', 'No'],
    c7_t_inc: ['נאסף {c}', 'Collected {c}'], c7_t_up: ['{n} · רמה {l}', '{n} · level {l}'], c7_t_dest: ['היעד: {n}', 'Destination: {n}'],
    // the garage
    c7_g_t: ['המוסך', 'THE GARAGE'], c7_g_h: ['הרכב שנבחר יוצא איתכם לעיר', 'The ride you pick is the one you drive out in'], c7_g_race: ['מכונית המרוץ של יואב', 'Yoav\'s race car'], c7_g_prize: ['מכונית הפרס', 'The prize car'], c7_g_rico: ['המכונית של ריקו', 'Rico\'s car'], c7_g_suv: ['הג׳יפ', 'The SUV'], c7_g_lowrider: ['הלואו־ריידר', 'The lowrider'],
    c7_g_pick: ['לבחור', 'Take it'], c7_g_tune: ['שדרוגים וצבע · מכונית המרוץ', 'Upgrades and paint · the race car'],
    // the city
    c7_c_o: ['לוס אנג׳לס', 'Los Angeles'], c7_c_oa: ['לנסוע לאן שבא לכם · G מחליף יעד · M מפה', 'Drive wherever you like · G changes the destination · M map'], c7_c_oaT: ['לנסוע לאן שבא לכם · הקשה על המפה העגולה: מפת העיר', 'Drive wherever you like · tap the round map for the city map'],
    c7_c_h: ['WASD נהיגה · רווח בלם יד · V מצלמה · G יעד · M מפה · Q נהג · E כניסה', 'WASD drive · Space handbrake · V camera · G destination · M map · Q driver · E enter'], c7_c_hT: ['מקל שמאל נהיגה · למטה: יעד, נהג, כניסה', 'Left stick drives · below: destination, driver, enter'],
    c7_c_dest: ['יעד', 'DESTINATION'], c7_d_base: ['הבסיס', 'The base'], c7_d_beach: ['חוף סנטה מוניקה', 'Santa Monica beach'], c7_d_race: ['מרוץ הרחוב בווניס', 'Venice street race'], c7_d_club: ['המועדון שלנו', 'Our club'], c7_d_jobA: ['נקמת הדיאבלוס', 'The Diablos\' revenge'], c7_d_jobB: ['המחסן של הכתר', 'The Crown\'s stash'],
    c7_c_bDest: ['להחליף יעד', 'Next destination'], c7_c_bDrv: ['להחליף נהג', 'Switch driver'], c7_c_bIn: ['להיכנס', 'Enter'], c7_c_bRace: ['להירשם למרוץ · {c}', 'Enter the race · {c}'], c7_c_bJob: ['להתחיל את העבודה', 'Start the job'],
    c7_t_fee: ['דמי כניסה {c}', 'Entry fee {c}'], c7_t_tow: ['הרכב נגרר לבסיס · {c}', 'The car was towed to the base · {c}'], c7_t_amb: ['הדיאבלוס מצאו אתכם!', 'The Diablos found you!'], c7_t_ambOk: ['המארב חוסל · {c}', 'Ambush cleared · {c}'], c7_t_ambOff: ['התנערתם מהם', 'You shook them off'],
    c7_t_rw: ['מקום {n} · {c}', 'Place {n} · {c}'], c7_t_rw0: ['מקום {n} · בלי פרס הפעם', 'Place {n} · no prize this time'], c7_b_quitR: ['לפרוש מהמרוץ', 'Leave the race'], c7_t_nofee: ['חסר כסף לדמי הכניסה', 'Not enough cash for the entry fee'],
    c7_c_k1: ['מי נתן לו לנהוג?', 'Who let him drive?'], c7_c_k2: ['אפשר מוזיקה? משהו מהבית.', 'Music, please? Something from home.'], c7_c_k3: ['תאט. אנחנו לא במרדף. לשם שינוי.', 'Slow down. We are not in a chase. For once.'], c7_c_k4: ['אחרי זה אוכלים. אני מבשל.', 'After this we eat. I cook.'],
    c7_w_beach: ['החוף', 'The beach'], c7_w_beachA: ['כל הפעילויות פתוחות · הרכב מחכה ליד המסעדה', 'Every activity is open · the car waits by the restaurant'], c7_w_car: ['חזרה לרכב', 'Back to the car'],
    // the club
    c7_k_o: ['המועדון', 'The club'], c7_k_oa: ['המועדון של ריקו שלכם עכשיו', 'Rico\'s club is yours now'], c7_k_sBar: ['הבר', 'THE BAR'], c7_k_sDj: ['עמדת הדי־ג׳יי', 'DJ BOOTH'], c7_k_sOut: ['יציאה', 'EXIT'], c7_k_bBar: ['הקופה של המועדון', 'The club\'s till'], c7_k_bDj: ['להחליף שיר', 'Next track'], c7_k_bOut: ['לצאת לרכב', 'Back to the car'],
    c7_k_b1: ['בוס. הכול מתקתק.', 'Boss. Everything is running.'], c7_k_d1: ['סוף סוף מועדון שמכניסים אותי אליו.', 'Finally a club that lets me in.'],
    // the two side jobs
    c7_s_t: ['המחסן של הכתר', 'THE CROWN\'S STASH'], c7_s_s: ['משימת צד · המידע של ריקו', 'Side mission · Rico\'s tip'], c7_s_oa: ['לנקות את המתחם מאנשי הכתר השחור', 'Clear the Black Crown out of the lot'], c7_s_ob: ['נהוראי: לפרוץ את הכספת במשרד', 'Nehorai: crack the safe in the office'],
    c7_s_n1: ['לפי ריקו, הכספת במשרד. תנו לי דקה שקטה ואני בפנים.', 'According to Rico the safe is in the office. Give me one quiet minute and I am in.'], c7_s_g1: ['קודם מנקים. אחר כך סופרים.', 'First we clean up. Then we count.'], c7_s_h1: ['עוד גל מהשער!', 'Another wave from the gate!'],
    c7_s_n2: ['פתוח. כסף, ומחברת עם שמות. הרבה שמות.', 'Open. Cash, and a notebook of names. A lot of names.'], c7_s_g2: ['המחברת שווה יותר מהכסף. הביתה.', 'The notebook is worth more than the cash. Home.'], c7_u_safe: ['לפרוץ את הכספת', 'Crack the safe'], c7_m_safe: ['הכספת', 'THE SAFE'], c7_t_job: ['העבודה הושלמה · {c}', 'Job done · {c}'],
    c7_hit_t: ['נקמת הדיאבלוס', 'THE DIABLOS\' REVENGE'], c7_hit_s: ['משימת צד · מי שנשאר מהכנופיה', 'Side mission · what is left of the gang'], c7_hit_oa: ['לחסל את כל רכבי השיירה', 'Destroy every car in the convoy'], c7_hit_c: ['רכבים שחוסלו', 'CARS DESTROYED'],
    c7_hit_y1: ['שישה רכבים מאחורינו. הם לא באו לדבר.', 'Six cars behind us. They did not come to talk.'], c7_hit_g1: ['גם אנחנו לא. הדר, ארז: חלונות.', 'Neither did we. Hadar, Erez: windows.'], c7_hit_e1: ['אחרי זה אף אחד לא מחפש אותנו יותר.', 'After this nobody comes looking for us again.'], c7_hit_g2: ['זהו. הרחוב שקט.', 'That is it. The street is quiet.']
  });

  /* ============================================================================================ what the ending gives, the income, the rides */
  const BIZ = { club: { n: 'c7_bz_club', rate: 2500, up: [0, 0, 400000, 900000] }, lot: { n: 'c7_bz_lot', rate: 1500, up: [0, 0, 250000, 600000] } }, FEE = 10000, PRIZE = [0, 60000, 25000, 10000], JOBPAY = { A: 150000, B: 400000 };
  const RIDES = {
    race: { n: 'c7_g_race' }, prize: { n: 'c7_g_prize', spec: { vmax: 47, acc: 10.6, grip: 8.6, steer: 0.63, mass: 1380, hp: 1, h: 1.2, brake: 15 } },
    rico: { n: 'c7_g_rico', kind: 'sport', color: '#5a0a12', seed: 9, spec: { vmax: 46, acc: 11, grip: 8.8, steer: 0.62, mass: 1450, hp: 1, h: 1.3, brake: 14.5 } },
    suv: { n: 'c7_g_suv', kind: 'suv', color: '#1d2a20', seed: 4, spec: { vmax: 38, acc: 7.8, grip: 7.8, steer: 0.58, mass: 2300, hp: 1, h: 1.6, brake: 12.5 } },
    lowrider: { n: 'c7_g_lowrider', kind: 'lowrider', color: '#4a1030', seed: 4, spec: { vmax: 36, acc: 8, grip: 8.4, steer: 0.6, mass: 1700, hp: 1, h: 1.4, brake: 13 } }
  };
  const TIMES = ['morning', 'noon', 'golden', 'dusk', 'night', 'dawn'];
  Object.assign(S7, {
    BIZ7: BIZ, RIDES7: RIDES,
    // once: the club, the lot, the second zone, the couch, the skins, the cars. The choice is kept as the latest one made
    reward7(choice) {
      const b = this.base(), ch = choice === 'B' ? 'B' : choice === 'A' ? 'A' : (b.rico || 'A'), now = Date.now();
      if (!b.c7) {
        b.c7 = 1; b.couch = 1; b.biz = Object.assign({ club: 1, lot: 1 }, b.biz || {}); if (!b.terr.south) b.terr.south = { owner: 'crew', since: now }; if (!b.terr.south2) b.terr.south2 = { owner: 'crew', since: now };
        b.skins = Array.from(new Set((b.skins || []).concat(['night', 'white', 'vest']))); b.cars7 = Array.from(new Set((b.cars7 || []).concat(['race', 'suv', 'lowrider']))); if (!b.last) b.last = now; if (!b.ride) b.ride = 'race';
      }
      b.rico = ch; if (ch === 'A' && (b.cars7 || []).indexOf('rico') < 0) b.cars7 = (b.cars7 || []).concat(['rico']);
      this.baseSet(b); return b;
    },
    rate7(b) { b = b || this.base(); const z = b.biz || {}; return (b.terr && b.terr.south ? 1000 : 0) + (b.terr && b.terr.south2 ? 1500 : 0) + (z.club | 0) * BIZ.club.rate + (z.lot | 0) * BIZ.lot.rate; },
    income7(b) { b = b || this.base(); const min = Math.max(0, (Date.now() - (b.last || Date.now())) / 60000); return Math.floor(Math.min(60, min)) * this.rate7(b); },
    collect7() { const b = this.base(), c = this.income7(b); if (c <= 0) return 0; b.cash += c; b.last = Date.now(); this.baseSet(b); this.sfx('cash'); this.toast2('c7_t_inc', { c: this.ltr(money(c)) }, '#7dffb0'); return c; },
    rides7(b) { b = b || this.base(); const own = b.cars7 || []; return Object.keys(RIDES).filter(k => own.indexOf(k) >= 0); },
    // the ride the crew drives: { id, rig, spec, name }
    ride7(id, noRig) {
      const b = this.base(), L = this.rides7(b); if (L.indexOf(id) < 0) id = L.indexOf(b.ride) >= 0 ? b.ride : (L[0] || 'lowrider'); const R = RIDES[id]; let rig = null, spec = null;
      if (id === 'race') { const u = this.tune(); spec = this.tuneSpec(u); if (!noRig) rig = this.carRig(u); }
      else { spec = Object.assign({}, R.spec); if (!noRig) { try { rig = id === 'prize' ? this.prizeCar() : HLAKit.vehicle(R.kind, { color: R.color, seed: R.seed, lights: true }); } catch (e) { console.error(e); rig = null; } if (rig) rig._own = true; } }
      return { id, rig, spec, name: t(R.n) };
    },
    // the story is over and this is the roam: a save of our own that is never written
    roam7() {
      this.ended = true; const d = this.done(), s = this.save || (this.save = this.fresh()); if (s.choice !== 'A' && s.choice !== 'B') s.choice = d.last === 'B' || (!d.last && this.base().rico === 'B') ? 'B' : 'A';
      Object.assign(s.flags, { beach: 1, hub4: 1, car1: 1, tuned: 1 }); const b = this.base(); if (!b.c7 || b.rico !== s.choice) this.reward7(s.choice); return s.choice;
    },
    wTime() { return TIMES[(this.wN | 0) % TIMES.length]; }
  });

  /* ============================================================================================ the warehouse after the story; the books; the garage */
  Object.assign(S7, {
    css7w() { if (document.getElementById('c7-css7w')) return; const st = document.createElement('style'); st.id = 'c7-css7w'; st.textContent = '#hresults.c7-res .c7-cons { color:#ffc94a; font-size:15px; margin:0 0 6px; } #hresults.c7-res .statlist b { text-align:end; }'; document.head.appendChild(st); },
    // the room with the lounge open, the lift's pad, the wardrobe corner. { HS (homeSet's points and the two gates), ST (the seats of the seven) }
    home7(o) {
      o = o || {}; const HS = this.homeSet({ couch: 'none', night: !!o.night, car: false, open: 1, gate: true }), ST = this.lounge7(), G = this.geo(), M = this.geo({ metal: 0.6, rough: 0.3 }), L = this.geo({ basic: true });
      this.box(2.6, 0.12, 4.6, 0x2a2b2f, 7, 0, -2.6, { metal: 0.5 });
      for (const z of [-0.6, 3.2]) M.box(0.06, 1.8, 0.06, 0xa8a4a0, -10.5, 0, z); M.box(0.05, 0.05, 3.9, 0xa8a4a0, -10.5, 1.8, 1.3); for (let i = 0; i < 11; i++) G.box(0.44, 0.9, 0.09, [0x8a2a2a, 0x22283a, 0xd8d0c0, 0x2a4a3a, 0x15161a][i % 5], -10.5, 0.86, -0.4 + i * 0.27);
      M.box(0.05, 1.9, 0.9, 0x20242a, -10.8, 0.2, 4.6); L.box(0.02, 1.7, 0.74, 0x3a4a5a, -10.76, 0.3, 4.6); G.done(); M.done(); L.done();
      // what is outside the big gate: the street's light, a strip of asphalt
      const sky = { morning: 0x8fa6bd, noon: 0x9fb6cc, golden: 0xc08a4a, dusk: 0x4a3440, night: 0x0a1020, dawn: 0x80707e }[o.pre] || 0x8fa6bd; this.box(11, 6, 0.1, sky, 5.5, 0, 10.4, { emissive: sky, glow: 0.9, shadow: false }); this.box(11, 0.1, 3, 0x202123, 5.5, -0.1, 9.4, {});
      return { HS, ST };
    },
    // o: { side, close(), job(choice) }
    bizPanel7(o) {
      o = o || {}; let sure = false; const cash = c => this.ltr(money(c));
      return this.panel7({ side: !!o.side, closeKey: 'KeyE', html: B => {
        const b = this.base(), z = b.biz || {}, ch = b.rico === 'B' ? 'B' : 'A', inc = this.income7(b), jd = b.side && b.side['c7' + ch];
        if (sure) return `<h3>${t('c7_bz_replay')}</h3><div class="muted">${t('c7_bz_sure')}</div><div class="foot">${B('yes', t('c7_bz_yes'), { cls: 'go' })}${B('no', t('c7_bz_no'))}</div>`;
        let h = `<h3>${t('c7_bz_t')}</h3><div>${t('c7_bz_cash')}: <span class="cash">${cash(b.cash)}</span></div><div class="muted">${t('c7_bz_rep')}: ${t('c7_bz_rep' + ch)}</div>`;
        h += `<div class="grid"><section><div class="row"><span>${t('c7_bz_wait')}: <b class="cash">${cash(inc)}</b></span>${B('take', t('c7_bz_take'), { dis: inc <= 0 })}</div><div class="muted">${t('c7_bz_rate', { c: cash(this.rate7(b)) })}</div>`;
        h += `<h4 style="margin-top:8px">${t('c7_bz_h1')}</h4>` + ['club', 'lot'].map(k => { const lv = z[k] | 0, c = BIZ[k].up[lv + 1]; return `<div class="row"><span>${t(BIZ[k].n)} ${this.pips(lv, 3)}<br><span class="muted">${t('c7_bz_per', { c: cash(lv * BIZ[k].rate) })}</span></span>${lv >= 3 ? `<span class="muted" style="flex:0 0 auto">${t('c7_bz_max')}</span>` : B('up_' + k, t('c7_bz_up', { c: cash(c) }), { dis: b.cash < c })}</div>`; }).join('');
        h += `<div class="row"><span>${t('c7_bz_s1')}</span><span class="muted" style="flex:0 0 auto">${t('c7_bz_per', { c: cash(1000) })}</span></div><div class="row"><span>${t('c7_bz_s2')}</span><span class="muted" style="flex:0 0 auto">${t('c7_bz_per', { c: cash(1500) })}</span></div></section>`;
        h += `<section><h4>${t('c7_bz_h2')}</h4><div class="row"><span>${t('c7_bz_j' + ch)}${jd ? ' ✓' : ''}<br><span class="muted">${t('c7_bz_j' + ch + 's')} · ${cash(this.jobPay7(ch))}</span></span>${B('job', t(jd ? 'c7_bz_again' : 'c7_bz_go'))}</div>`;
        h += `<div class="row"><span>${t('c7_bz_race')}<br><span class="muted">${t('c7_bz_raceS', { c: cash(FEE), p: cash(PRIZE[1]) })}</span></span>${B('race', t('c7_bz_mark'))}</div><div class="row" style="margin-top:10px">${B('replay', t('c7_bz_replay'), { key: 'none' })}</div></section></div>`;
        return h + `<div class="foot">${B('close', t('c7_b_back'), { cls: 'go', key: 'KeyE' })}</div>`;
      }, act: id => {
        const b = this.base();
        if (id === 'close') { if (o.close) this.at(0, o.close); return false; }
        if (id === 'take') { this.collect7(); return true; }
        if (id.indexOf('up_') === 0) { const k = id.slice(3), z = b.biz || (b.biz = {}), lv = z[k] | 0, c = BIZ[k].up[lv + 1]; if (lv >= 3 || !c || b.cash < c) return true; b.cash -= c; z[k] = lv + 1; this.baseSet(b); this.sfx('purchase'); this.toast2('c7_t_up', { n: t(BIZ[k].n), l: lv + 1 }, '#7dffb0'); return true; }
        if (id === 'job') { const c = b.rico === 'B' ? 'B' : 'A'; if (o.job) this.at(0, () => o.job(c)); return false; }
        if (id === 'race') { this.wDest = 'race'; this.toast2('c7_t_dest', { n: t('c7_d_race') }, '#ffc94a'); return true; }
        if (id === 'replay') { sure = true; return true; } if (id === 'no') { sure = false; return true; }
        if (id === 'yes') { this.at(0, () => this.replay7()); return false; }
        return true;
      } });
    },
    replay7() { this.panel7Off(); this.ended = false; this.wN = 0; this.seat7 = 0; this.setSave(this.fresh()); this.cut(() => this.go('open'), 0.4); },
    // o: { close(), pick(id), tune() }
    garPanel7(o) {
      o = o || {};
      const bars = s => [(s.vmax - 34) / 15, (s.acc - 6) / 7, (s.grip - 6.5) / 4].map(k => `<div class="bar"><i style="width:${Math.round(clamp(k, 0.05, 1) * 100)}%"></i></div>`).join('');
      return this.panel7({ side: true, closeKey: 'KeyE', html: B => {
        const b = this.base(), L = this.rides7(b), cur = L.indexOf(b.ride) >= 0 ? b.ride : L[0];
        return `<h3>${t('c7_g_t')}</h3><div class="muted">${t('c7_g_h')}</div><section><div class="row muted"><span>${t('c7_st_v')}</span><span>${t('c7_st_a')}</span><span>${t('c7_st_g')}</span></div>` + L.map(k => { const r = this.ride7(k, true); return `<div class="row"><span>${r.name}</span>${B('r_' + k, k === cur ? '✓' : t('c7_g_pick'), { dis: k === cur })}</div><div class="row">${bars(r.spec)}</div>`; }).join('') + `</section><div class="foot">${B('tune', t('c7_g_tune'), { key: 'none' })}${B('close', t('c7_b_back'), { cls: 'go', key: 'KeyE' })}</div>`;
      }, act: id => {
        if (id === 'close') { if (o.close) this.at(0, o.close); return false; } if (id === 'tune') { if (o.tune) this.at(0, o.tune); return false; }
        if (id.indexOf('r_') === 0) { const b = this.base(); b.ride = id.slice(2); this.baseSet(b); this.sfx('carDoorThunk', { vol: 0.5 }); if (o.pick) o.pick(b.ride); } return true;
      } });
    }
  });

  /* ============================================================================================ MISSION PASSED */
  S7.def('end', function () {
    const H = this.H, s = this.save; if (!H) return; const ch = s.choice === 'B' ? 'B' : 'A';
    const d = this.done(); d.done = true; d.t = Math.round(s.t || this.playT); d[ch] = (d[ch] | 0) + 1; d.last = ch; lsSet('kotc_crew7_done', JSON.stringify(d)); lsDel('kotc_crew7_cp'); this.ended = true;
    const b = this.reward7(ch); this.wN = 0; this.wWho = 'gefen'; this.wDest = null;
    // behind the card: Gefen's shoulder, his friends, the room (the couch scene's last shot)
    const ST = this.home7({ pre: 'morning' }).ST; for (const id of SEVEN) { this.place(id, ST[id][0], 0, ST[id][1], ST[id][2], 'sit'); this.bottle7(id); } this.bandage(); this.place('sunny', 2.5, 0, -8.9, -2.5, 'idle');
    this.sceneTick = dt => this.rigsTick(dt); this.cam([-0.55, 1.65, -12.55], [0.35, 1.15, -8.4], 58); this.cine(false); this.music('st_drive', 0.6); this.amb(0.25, { la: 0.5 }); this.sfx('heistComplete');
    this.css7w(); const old = document.getElementById('hresults'); if (old) old.remove();
    const el = document.createElement('section'); el.id = 'hresults'; el.className = 'screen c7-res'; el.style.zIndex = 9;
    const rows = [[t('c7_e_r1'), this.ltr('$3,000,000')], [t('c7_e_r2'), this.ltr('$500,000')], [t('c7_e_r3'), t('c7_e_r3v')], [t('c7_e_r4'), t('c7_e_r4v')], [t('c7_e_r5'), t('c7_e_r5v')], [t('c7_e_r6'), t('c7_e_r6v')], [t('c7_e_r7'), t('c7_e_r7v', { c: this.ltr(money(this.rate7(b))) })],
      [t('c7_e_r8'), t('c7_e_r8v')], [t('c7_e_r9'), t('c7_e_r9v')], [t('c7_e_r10'), t('c7_ch' + ch)], [t('c7_e_r11'), this.ltr(money(b.cash))], [t('c7_e_r12'), this.ltr(this.clock(s.t || this.playT))]];
    const cons = (ch === 'A' ? ['c7_v_a1', 'c7_v_a2', 'c7_v_a3'] : ['c7_v_b1', 'c7_v_b2', 'c7_v_b3']).map(k => t(k)).join(' · ');
    el.innerHTML = `<div class="c7-bg"></div><div class="panel"><span class="c7-pass">${t('c7_e_pass')}</span><h2>${t('c7_e_t')}</h2><p>${t('c7_e_s')}</p>
      <div class="statlist">${rows.map(r => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div><p class="c7-cons">${cons}</p><p class="c7-end">${t('c7_e_end')}</p>
      <button class="btn big" type="button" data-a="world">${t('c7_e_go')}</button><button class="btn" type="button" data-a="menu">${t('c7_e_menu')}</button></div>`;
    H.stage.appendChild(el); this.tipLine(''); this.clearHud(); this.btns(null); if (this.$) this.$.card.classList.remove('on'); try { HHud.fade(0, this.k(0.8)); } catch (e) {}
    const go = () => { if (!el.isConnected) return; el.remove(); this.seat7 = 1; this.go('world'); };
    el.querySelector('[data-a=menu]').addEventListener('click', () => { el.remove(); H.quit(); }); el.querySelector('[data-a=world]').addEventListener('click', go);
    this.onLeave(() => { if (el.isConnected) el.remove(); }); setTimeout(() => { const bt = el.querySelector('[data-a=world]'); if (bt && el.isConnected) { try { bt.focus({ preventScroll: true }); } catch (e) {} } }, 60);
    this.winFn = go; this.info = () => ({ results: true, choice: ch, cash: this.base().cash, rate: this.rate7(), rides: this.rides7().join() });
  });

  /* ============================================================================================ the base from the inside */
  S7.def('world', function () {
    const run = this.run, ch = this.roam7(), pre = this.wTime(), night = pre === 'night' || pre === 'dusk', HM = this.home7({ night, pre }), HS = HM.HS, ST = HM.ST;
    this.cine(false); this.music('st_drive', 0.45); this.amb(0.22, { la: 0.5 }); this.fadeIn(0.6); this.obj('c7_w_o', this.CHS[8] && this.sunnyPanel8 && !this.isDone(8) ? [{ t: 'c7_w_oa', cur: true }, { t: 'c8_w_ob', cur: true }] : ['c7_w_oa']); this.tip7('c7_w_h', 10);
    const SPOT = { gefen: [0.6, -8.7, 0, 'idle'], erez: [-6.2, -6.45, PI, 'idle'], yoav: [8.4, -6.3, PI, 'idle'], hadar: [-6.8, 4.2, PI, 'phone'], ido: [-7.55, -2.45, -2.14, 'box'], nehorai: [ST.nehorai[0], ST.nehorai[1], ST.nehorai[2], 'sit'], dolev: [ST.dolev[0], ST.dolev[1], ST.dolev[2], 'sit'] };
    const IN = { shop: [-9.3, 0.9, -PI / 2], gym: [-7.3, -3.9, -1.2], tune: [4.7, -2.6, PI / 2], gate: [5.5, 5.2, PI] }, upOf = id => { const q = ST[id]; return q[2] ? [-1.8, q[1], PI / 2] : [clamp(q[0] * 0.8, -1.9, 1.9), -9.2, 0]; };
    const from = this.actAt, sitNow = !!this.seat7; this.actAt = null; this.seat7 = 0;
    let who = SEVEN.indexOf(this.wWho) >= 0 ? this.wWho : 'gefen', seated = false, busy = false, pan = false, key = '', near = null, camD = 3.4, tk = 12, bi = (this.wN | 0), car = null, sc = null, newsOn = false, gate = 0, bt = 0; const beers = {};
    for (const id of SEVEN) { const p = sitNow ? [ST[id][0], ST[id][1], ST[id][2], 'sit'] : SPOT[id]; this.place(id, p[0], 0, p[1], p[2], p[3]); if (sitNow) { this.bottle7(id); beers[id] = 1; } } this.bandage();
    if (sitNow) this.place('sunny', 2.5, 0, -8.9, -2.5, 'idle'); else this.place('sunny', 3.3, 0, 2.6, -2.2, 'phone');
    const SUN = sitNow ? [2.5, -8.9] : [3.3, 2.6], has8 = !!(this.CHS[8] && this.sunnyPanel8); let sHint = false;   // (chapter 8) she is the way into "Back Home": the yellow S
    const st0 = IN[from] || (who === 'nehorai' || who === 'dolev' ? upOf(who) : SPOT[who]);
    const blocks = [{ x0: -11.5, x1: -4.0, z0: -13.5, z1: -7.9 }, { x0: 4.0, x1: 11.5, z0: -13.5, z1: -7.9 }, { x0: -3.8, x1: -2.55, z0: -11.6, z1: -8.8 }, { x0: -3.8, x1: 3.08, z0: -12.9, z1: -11.45 }, { x0: 2.75, x1: 3.8, z0: -12.9, z1: -12.15 }, { x0: -0.95, x1: 0.95, z0: -10.55, z1: -9.85 }, { x0: 3.5, x1: 4.2, z0: -11.5, z1: -8.9 },
      { x0: -9.25, x1: -4.4, z0: -8, z1: -7.05 }, { x0: 6.9, x1: 10.3, z0: -8, z1: -6.9 }, { x0: 6.1, x1: 6.7, z0: -7.7, z1: -7.1 }, { x0: 9.75, x1: 10.85, z0: -5.65, z1: -5.15 }, { x0: 9.85, x1: 10.55, z0: -4.15, z1: -3.45 }, { x0: 5.9, x1: 8.1, z0: -4.9, z1: -0.3 }, { x0: -7.65, x1: -5.95, z0: 2.75, z1: 3.65 }, { x0: 3.4, x1: 5.4, z0: 3.2, z1: 4.0 }, { x0: -8.6, x1: -8.2, z0: -3.2, z1: -2.8 }, { x0: -11, x1: -10.2, z0: -0.8, z1: 5.2 }];
    const w = this.walker({ x: st0[0], z: st0[1], y: 0, yaw: st0[2], rig: this.rig(who), speed: 3, eye: 1.55, dist: 3.4, fov: 60, bounds: { x0: -10.55, x1: 10.55, z0: -12.5, z1: 7.55 }, blocks }); this.put(who, w.x, 0, w.z, w.yaw, 'idle');
    // the camera stays inside the walls: the room and the niche are two boxes
    const inside = (x, z) => (x > -10.7 && x < 10.7 && z > -7.75 && z < 7.75) || (x > -3.85 && x < 3.85 && z > -12.75 && z < -7.3);
    const camW = (dt, c) => { const cp = Math.cos(w.pitch), dx = Math.sin(w.yaw) * cp, dy = Math.sin(w.pitch), dz = Math.cos(w.yaw) * cp; let d = w.dist; while (d > 0.7 && !inside(w.x - dx * d, w.z - dz * d)) d -= 0.25; camD = d < camD ? d : Math.min(d, camD + dt * 3); this.putCam(c, [w.x - dx * camD, clamp(w.y + w.eye + 0.9 - dy * camD, 0.5, w.z < -7.9 ? 4.0 : 5.5), w.z - dz * camD], [w.x, w.y + w.eye - 0.2, w.z], w.fov); };
    this.camFn = camW;
    const seatCam = id => { const q = ST[id]; return q[2] ? { p: [q[0] - 0.83, 1.65, q[1] + 0.55], l: [q[0] + 3.3, 1.15, q[1] - 0.35] } : { p: [q[0] - 0.55, 1.65, q[1] - 0.83], l: [q[0] + 0.35, 1.15, q[1] + 3.3] }; };
    const lift = () => { if (car) { try { if (car.group.parent) car.group.parent.remove(car.group); if (car.dispose) car.dispose(); } catch (e) {} this.props = this.props.filter(p => p !== car); car = null; } car = this.ride7(this.base().ride).rig; if (car) { car.group.position.set(7, 0.14, -2.6); car.group.rotation.y = PI; this.scene.add(car.group); this.props.push(car); } }; lift();
    const sit = () => { if (busy || seated || pan) return; seated = true; w.off = true; const q = ST[who]; this.put(who, q[0], 0, q[1], q[2], 'sit'); sc = seatCam(who); this.camFn = null; this.camHere(); this.camTo(sc.p, sc.l, 58, 0.9); this.sfx('cloth'); key = ''; };
    const stand = () => { if (busy || !seated) return; busy = true; key = ''; this.cut(() => { busy = false; seated = false; const p = upOf(who); w.x = p[0]; w.z = p[1]; w.yaw = p[2]; w.pitch = 0; w.off = false; this.put(who, w.x, 0, w.z, w.yaw, 'idle'); camD = 1.4; this.camFn = camW; key = ''; try { HHud.fade(0, 0.25); } catch (e) {} }, 0.2); };
    const swap = () => { if (busy || seated || pan) return; const o = this.rig(who); if (o && o.c7) o.c7.pose = 'idle'; who = SEVEN[(SEVEN.indexOf(who) + 1) % 7]; this.wWho = who; const r = this.rig(who); if (!r) return; const p = r.c7 && r.c7.pose === 'sit' ? upOf(who) : [r.group.position.x, r.group.position.z, r.group.rotation.y]; w.x = p[0]; w.z = p[1]; w.yaw = p[2]; w.pitch = 0; w.rig = r; this.put(who, w.x, 0, w.z, w.yaw, 'idle'); camD = 1.4; this.sfx('whoosh', { vol: 0.3 }); this.toast2('c7_t_ctl', { n: this.nameOf(who) }, '#7dffb0'); key = ''; };
    const leave = step => { if (busy) return; busy = true; w.off = true; key = ''; this.panel7Off(); this.actBack = 'world'; this.wWho = who; this.sfx('ui'); this.cut(() => this.go(step), 0.35); };
    const shut = () => { this.at(0.2, () => { if (run !== this.run) return; pan = false; w.off = seated; key = ''; }); };
    const openBiz = () => { if (pan || busy) return; pan = true; w.off = true; key = ''; this.bizPanel7({ close: shut, job: c => leave(c === 'B' ? 'w_stash' : 'w_hit') }); };
    const openGar = () => { if (pan || busy) return; pan = true; w.off = true; key = ''; this.garPanel7({ close: shut, pick: lift, tune: () => leave('w_tune') }); };
    // (chapter 8) Sunny's window: "start the mission" or "continue in the open world". Nothing starts without the first of the two
    const talk = () => { if (pan || busy || seated || who !== 'gefen') return; pan = true; w.off = true; key = ''; this.sfx('ui'); const sr = this.rig('sunny'); if (sr && sr.group) { sr.group.rotation.y = Math.atan2(w.x - SUN[0], w.z - SUN[1]); if (sr.c7) sr.c7.pose = 'idle'; }
      this.sunnyPanel8({ close: shut, go: fly => { busy = true; key = ''; this.wWho = who; this.from8 = fly ? 'air' : null; this.cut(() => { if (run !== this.run) return; const C8 = this.CHS[8], s8 = this.load(8); this.chapterGo(8, fly ? { free: true } : (s8 && s8.cp && C8.CPS.indexOf(s8.cp) > 0 ? { cp: s8.cp } : {})); }, 0.45); } }); };
    const beer = () => { if (busy || pan) return; this.sfx('glassClink', { vol: 0.6 }); if (!beers[who]) { beers[who] = 1; this.bottle7(who); } w.idle = 'sip'; this.say(who, 'c7_w_beer', { bark: true }); this.at(2.6, () => { if (run === this.run) w.idle = null; }); };
    const news = () => { if (newsOn || busy) return; newsOn = true; this.sfx('beep'); const o = { name: t('c7_n_news'), radio: true }; this.lines([['off', 'c7_w_n' + ch + '1', o], ['off', 'c7_w_n' + ch + '2', o], 0.4, ['off', 'c7_w_n3', o], ['dolev', 'c7_w_n4'], ['all', 'c7_7_all'], () => { newsOn = false; }]); };
    const out = () => { if (busy || pan) return; busy = true; w.off = true; key = ''; this.wWho = who; this.sfx('winch', { vol: 0.6 }); gate = 0.0001; this.at(this.k(1.3), () => { if (run === this.run) this.cut(() => { this.wN = (this.wN | 0) + 1; this.cityAt = null; this.go('city'); }, 0.4); }); };
    const STN = [{ id: 'couch', x: 0, z: -9.3, r: 1.5, l: [0, 1.5, -11.6], lab: 'c7_w_sCouch', btn: 'c7_w_bSit', fn: sit }, { id: 'biz', x: -6.8, z: 4.4, r: 1.5, l: [-6.8, 1.5, 3.2], lab: 'c7_w_sBiz', btn: 'c7_w_bBiz', fn: openBiz }, { id: 'gar', x: 4.9, z: -2.6, r: 1.7, l: [7, 2.2, -2.6], lab: 'c7_w_sGar', btn: 'c7_w_bGar', fn: openGar },
      { id: 'closet', x: -9.6, z: 1.3, r: 1.6, l: [-10.5, 2.3, 1.3], lab: 'c7_w_sCloset', btn: 'c7_w_bCloset', fn: () => leave('act_shop') }, { id: 'gym', x: -7.4, z: -3.7, r: 1.3, l: [-8.4, 2.5, -3], lab: 'c7_w_sGym', btn: 'c7_w_bGym', fn: () => leave('act_gym') },
      { id: 'fridge', x: 2.7, z: -11.0, r: 0.8, l: [3.2, 2.2, -12.4], lab: 'c7_w_sFridge', btn: 'c7_w_bBeer', fn: beer }, { id: 'gate', x: 5.5, z: 6.4, r: 2.3, l: [5.5, 2.8, 7.8], lab: 'c7_w_sGate', btn: 'c7_w_bGate', fn: out }];
    if (has8) STN.push({ id: 'sunny', x: SUN[0], z: SUN[1], r: 1.9, l: [SUN[0], 2.0, SUN[1]], lab: 'c8_s_mark', fn: talk, who: 'gefen', s: true });
    const setBtns = () => {
      const k = (seated ? 'S' : near ? near.id : '-') + who + (pan ? 'P' : '') + (busy ? 'B' : ''); if (k === key) return; key = k; if (pan || busy) { this.btns(null); return; } const L = [];
      if (seated) { L.push({ id: 'up', label: 'c7_w_bUp', keys: ['KeyE'], fn: stand }); L.push({ id: 'news', label: 'c7_w_bNews', keys: ['KeyR'], alt: true, fn: news }); } else { if (near) L.push(near.s ? { id: 'use', text: t(Input.touchMode ? 'c8_b_sunnyT' : 'c8_b_sunny'), keys: ['KeyE'], noKbd: true, fn: near.fn } : { id: 'use', label: near.btn, keys: ['KeyE'], fn: near.fn }); L.push({ id: 'who', label: 'c7_b_who', keys: ['KeyQ'], alt: true, fn: swap }); }
      if (this.world()) L.push({ id: 'map', label: 'c7_m_btn', keys: ['KeyM'], alt: true, above: true, fn: () => this.mapOpen() });
      this.btns(L, true);
    };
    if (sitNow) { seated = true; w.off = true; const q = ST[who]; this.put(who, q[0], 0, q[1], q[2], 'sit'); this.bottle7(who); sc = seatCam(who); this.camFn = null; this.cam(sc.p, sc.l, 58); }   // (chapter 8) the two lines that stood here are now the end of the couch scene (Gefen: "I'll come when I'm ready")
    const BARK = [['erez', 'c7_w_k3'], ['yoav', 'c7_w_k4'], ['dolev', 'c7_w_k1'], ['hadar', 'c7_w_k5'], ['ido', 'c7_w_k6'], ['nehorai', 'c7_w_k7']];
    this.sceneTick = dt => {
      if (!seated && !pan && !busy) { w.speed = Input.keys.has('ShiftLeft') || (Input.touchMode && w.moving > 0.92) ? 5.4 : 3; if (w.rig && w.rig.c7 && w.moving > 0.3 && w.speed > 4) w.rig.c7.pose = 'run'; }
      this.rigsTick(dt); if (gate > 0 && gate < 1) { gate = Math.min(1, gate + dt / this.k(1.3)); HS.gate.position.y = ease(gate) * 4.3; }
      near = null; let bd = 1e9; STN.forEach((q, i) => { const d = hyp(w.x - q.x, w.z - q.z), on = !seated && d < q.r && (!q.who || q.who === who);
        if (q.s) { this.sMark8(pan || busy ? null : this.toScreen(q.l[0], q.l[1], q.l[2]), on); const off = !seated && !pan && !busy && d < q.r && q.who !== who; if (off && !sHint) this.tip7('c8_s_only', 5); sHint = off; }   // the yellow S shows from anywhere in the base
        else this.label(i, seated || pan || busy || d > 11 ? null : this.toScreen(q.l[0], q.l[1], q.l[2]), t(q.lab), on ? '#7dffb0' : '#ffffff'); if (on && d < bd) { bd = d; near = q; } });
      setBtns(); if (busy) return;
      tk -= dt; if (tk <= 0 && !pan && !newsOn) { tk = 26; const q = BARK[bi++ % BARK.length]; if (q[0] !== who) { this.say(q[0], q[1], { bark: true }); if (q[0] === 'dolev') this.at(3.4, () => { if (run === this.run) this.say('all', 'c7_7_all', { bark: true }); }); } }
      if (this.T.bot) { bt += dt; if (seated && bt > 1.5) stand(); else if (!seated && bt > 4) out(); }
    };
    // the city map from the base: a place or a mark picked here is where the gate leads
    const isPlace = id => ORDER.indexOf(id) >= 0;
    this.mapApi = { places: () => ORDER.map(id => { const q = DEST[id === 'job' ? 'job' + ch : id]; return { id, n: q.n, x: q.x, z: q.z }; }), cur: () => (this.wDest === 'pin' && this.pin7 ? 'pin' : isPlace(this.wDest) ? this.wDest : 'beach'), back: () => (isPlace(this.wDest) ? this.wDest : 'beach'), can: () => !busy && !pan,
      set: (id, pin) => { if (id === 'pin') { if (!pin) return false; this.pin7 = { x: pin.x, z: pin.z }; } else { if (!isPlace(id)) return false; this.pin7 = null; } this.wDest = id; this.toast('c7_m_gate', '#ffc94a'); return true; } };
    this.onLeave(() => { if (this.sMark8) this.sMark8(null); });
    this.winFn = out; this.test = { sit, stand, swap, openBiz, openGar, out, leave, news, beer, w, STN, lift, talk, SUN };
    this.info = () => ({ who, seated, near: near && near.id, p: [Math.round(w.x * 10) / 10, Math.round(w.z * 10) / 10], pre, ch, cash: this.base().cash, ride: this.base().ride, pan, busy, sunny: has8 });
  });

  /* ============================================================================================ Yoav's garage, on the crew's money */
  S7.def('w_tune', function () {
    const run = this.run; this.roam7(); this.cine(false); this.tuneRoom(); this.fadeIn(0.4); this.music('st_drive', 0.7); this.place('yoav', -2.6, 0, -1.6, 0.7, 'crossed'); this.sceneTick = dt => this.rigsTick(dt);
    const back = () => { this.tipLine(''); this.actAt = 'tune'; this.cut(() => this.go('world'), 0.35); }, P = this.tuneUI({ done: back, title: 'c7_tn_t', go: 'c7_b_back', closeKey: 'KeyE' }); this.winFn = () => P.act('close');
    if (this.T.bot) this.at(1.5, () => { if (run === this.run && this.p7) P.act('close'); }); this.info = () => ({ tune: this.tune(), cash: this.base().cash });
  });

  /* ============================================================================================ more words: the city, the club, the two jobs */
  C7_TEXT({
    c7_c_bSkip: ['לקפוץ ליעד', 'Jump to destination'], c7_t_cops: ['המשטרה עליכם · להתנער ממנה', 'Police on you · shake them off'], c7_t_gun: ['Q מעביר אתכם לנשק · הרכב ממשיך לבד', 'Q puts you on the gun · the car drives itself'], c7_t_gunT: ['הכפתור למטה מעביר אתכם לנשק · הרכב ממשיך לבד', 'The button below puts you on the gun · the car drives itself'],
    c7_c_amb: ['לוס דיאבלוס', 'LOS DIABLOS'], c7_k_tr0: ['♪ לילה בוויגה', '♪ Night at Vega'], c7_k_tr1: ['♪ מערבה עם השקיעה', '♪ West with the Sunset'], c7_k_tr2: ['♪ קו הזינוק', '♪ Start Line'], c7_k_tr3: ['♪ חוקי הרחוב', '♪ Street Rules'],
    c7_k_g1: ['הערב הכי טוב שהיה פה.', 'Best night this place ever had.'], c7_n_bar: ['הברמן', 'BARTENDER'], c7_n_guest: ['אורחת', 'GUEST'], c7_k_who: ['להחליף דמות', 'Switch character'],
    c7_hit_o: ['נקמת הדיאבלוס', 'The Diablos\' revenge'], c7_s_o: ['המחסן של הכתר', 'The Crown\'s stash'], c7_s_e1: ['הכתר השחור לא יאהב את זה.', 'The Black Crown will not like this.'], c7_s_f: ['כולם נפלו', 'Everyone is down'],
    c7_s_fS: ['להישאר מאחורי מחסה ולהחליף דמות כשמישהו נפגע.', 'Stay behind cover and switch character when somebody is hit.']
  });

  /* ============================================================================================ the city by car */
  const ARROW = '↑↖←↙↓↘→↗', ORDER = ['beach', 'race', 'club', 'job', 'base'], lane = (x, z, h) => ({ x: x - Math.cos(h) * 2.6, z: z + Math.sin(h) * 2.6, h });
  // where each place is (x, z, r); at: where a jump there puts the car; out: where the car waits when you come back out
  const DEST = {
    base: { n: 'c7_d_base', x: CPD.x, z: CPD.z - 6, r: 30, at: lane(CPD.x, CPD.z + 78, PI), out: lane(CPD.x, CPD.z - 6, PI) },
    beach: { n: 'c7_d_beach', x: -2919, z: 262, r: 34, at: lane(-2919, 172, 0), out: lane(-2919, 250, PI) },
    race: { n: 'c7_d_race', x: -2921, z: 385, r: 30, at: lane(-2921, 318, 0), out: lane(-2921, 372, PI) },
    club: { n: 'c7_d_club', x: 1181, z: 1090, r: 30, at: lane(1181, 1168, PI), out: lane(1181, 1090, PI) },
    jobA: { n: 'c7_d_jobA', x: 1581, z: 1490, r: 30, at: lane(1581, 1566, PI), out: lane(1581, 1490, PI) },
    jobB: { n: 'c7_d_jobB', x: 1181, z: 1190, r: 30, at: lane(1181, 1266, PI), out: lane(1181, 1190, PI) } };
  S7.DEST7 = DEST;

  S7.def('city', function () {
    const run = this.run, ch = this.roam7(), pre = this.wTime(), dark = pre === 'night' || pre === 'dusk', wet = dark && (this.wN | 0) % 3 === 2, W = this.useMap(pre, 0); if (!W) return;
    const D = { beach: DEST.beach, race: DEST.race, club: DEST.club, job: DEST['job' + ch], base: DEST.base }, from = this.cityAt || DEST.base.out; this.cityAt = null;
    this.cine(false); this.music('st_drive', 0.9); this.amb(0.45, { la: 1, night: dark ? 1 : 0 }); if (wet) this.rain(0.7, { amb: 0.5 }); this.fadeIn(0.6); this.obj('c7_c_o', ['c7_c_oa']); this.tip7('c7_c_h', 10);
    let drv = SEVEN.indexOf(this.wWho) >= 0 ? this.wWho : 'gefen', dn = D[this.wDest] ? this.wDest : 'beach', bkey = '', busy = false, near = null, P = null, G = null, amb = null, ambN = 0, ambT = ch === 'A' ? 50 + Math.random() * 25 : 1e9, barkT = 20, bi = (this.wN | 0), chipK = '';
    const crewOf = d => [d].concat(SEVEN.filter(x => x !== d).slice(0, 3)), goal = () => { const q = D[dn]; try { HRide.goal(q.x, q.z, t(q.n)); } catch (e) {} };
    // a mark from the map screen: a destination like the others, gone once the car is there (or another place is picked)
    const pinQ = p => ({ n: 'c7_m_pin', x: p.x, z: p.z, r: 24, pin: true }); let pinM = null, back = 'beach';
    const pinShow = () => { const q = D.pin; if (!q) { if (pinM) pinM.visible = false; return; } if (!pinM) { pinM = this.cyl(2.4, 16, 0xffc94a, q.x, 0, q.z, { alpha: 0.2, emissive: 0xffc94a, glow: 0.7, seg: 18 }); pinM.castShadow = false; } pinM.position.set(q.x, W.ground(q.x, q.z) + 8, q.z); pinM.visible = true; };
    const dropPin = () => { delete D.pin; this.pin7 = null; if (pinM) pinM.visible = false; };
    if (this.pin7 && this.wDest === 'pin') { D.pin = pinQ(this.pin7); dn = 'pin'; } else { this.pin7 = null; back = dn; }
    // the yellow line: the streets' own way from where the car is to the destination
    const way = (p, q) => {
      let r = null; if (hyp(q.x - p.x, q.z - p.z) > 140) { try { r = W.roads.route(p.x, p.z, q.x, q.z).map(v => [v[0], v[2]]); } catch (e) { r = null; } }
      if (!r || r.length < 2) return [[p.x, p.z], [p.x + Math.sin(p.h) * 60, p.z + Math.cos(p.h) * 60]];
      if (r.length > 2 && ((r[0][0] - p.x) * (r[1][0] - r[0][0]) + (r[0][1] - p.z) * (r[1][1] - r[0][1]) < 0 || hyp(r[0][0] - p.x, r[0][1] - p.z) < 4)) r.shift();
      let n = r.length; if (n > 2 && (r[n - 1][0] - r[n - 2][0]) * (q.x - r[n - 1][0]) + (r[n - 1][1] - r[n - 2][1]) * (q.z - r[n - 1][1]) < 0) { r.pop(); n--; }
      if (hyp(r[n - 1][0] - q.x, r[n - 1][1] - q.z) > 4) r.push([q.x, q.z]); return [[p.x, p.z]].concat(r);
    };
    // the driving module's own hint bar: only with touch, and only the first time the city opens (it tells you how to look around); it would
    // come back for 12 s after every new destination or driver. With keys no drive of this stage shows it (see drive())
    let opened = 0;
    const reopen = (at, speed, hp) => {
      const c = this.car(), p = at || (c ? { x: c.x, z: c.z, h: c.h } : DEST.base.out), R = this.ride7(this.base().ride); bkey = ''; chipK = '';
      const S = this.drive({ route: way(p, D[dn]), at: { x: p.x, z: p.z, h: p.h }, speed: speed || 0, rig: R.rig, crew: crewOf(drv), spec: R.spec, help: Input.touchMode && !opened++ ? undefined : false, tick: (dt, car, RS) => tick(dt, car, RS) }); if (!S) return null;
      if (hp !== undefined && hp < 1) { S.hp = hp; try { S.car.rig.setDamage(clamp((1 - hp) * 0.9, 0, 0.9)); } catch (e) {} } goal(); if (this.T.bot) S.o.autoDrive = true; return S;
    };
    const setBtns = () => {
      if (amb && G) return; const k = (near || '-') + dn + drv + (busy ? 'B' : ''); if (k === bkey) return; bkey = k; if (busy) { this.btns(null); return; } const L = [];
      if (near) L.push({ id: 'in', text: near === 'race' ? t('c7_c_bRace', { c: this.ltr(money(FEE)) }) : t(near === 'job' ? 'c7_c_bJob' : 'c7_c_bIn'), keys: ['KeyE'], fn: () => enter(near) });
      L.push({ id: 'dest', label: 'c7_c_bDest', keys: ['KeyG'], alt: !!near, fn: next }); if (dn !== 'pin') L.push({ id: 'skip', label: 'c7_c_bSkip', keys: ['KeyT'], alt: true, fn: skip }); L.push({ id: 'drv', label: 'c7_c_bDrv', keys: ['KeyQ'], alt: true, fn: swap }); this.btns(L, true);
    };
    const enter = id => {
      if (busy || amb || !D[id]) return; const b = this.base();
      if (id === 'race') { if (b.cash < FEE) { this.toast('c7_t_nofee', '#ff6b5c'); this.sfx('uiPop'); return; } b.cash -= FEE; this.baseSet(b); this.toast2('c7_t_fee', { c: this.ltr(money(FEE)) }, '#ffc94a'); this.sfx('purchase'); }
      busy = true; setBtns(); this.park(true); this.wWho = drv; this.wDest = dn; this.sfx('carDoorThunk'); this.chipDel('dest'); this.labelsOff();
      this.cut(() => { if (id === 'base') { this.actAt = 'gate'; this.go('world'); } else if (id === 'beach') { while (['dusk', 'night', 'dawn'].indexOf(this.wTime()) >= 0) this.wN = (this.wN | 0) + 1; this.actAt = 'eat'; this.go('dayoff'); } else if (id === 'race') { while (this.wTime() !== 'night') this.wN = (this.wN | 0) + 1; this.raceRes = null; this.go('race'); } else if (id === 'club') this.go('w_club'); else this.go(ch === 'B' ? 'w_stash' : 'w_hit'); }, 0.4);
    };
    const next = () => { if (busy || amb) return; if (dn === 'pin') { dropPin(); dn = back; } else dn = ORDER[(ORDER.indexOf(dn) + 1) % ORDER.length]; back = dn; this.wDest = dn; this.sfx('ui'); this.toast2('c7_t_dest', { n: t(D[dn].n) }, '#ffc94a'); const c = this.car(), RS = this.rideS; reopen(null, c ? c.vf : 0, RS ? RS.hp : 1); };
    const skip = () => { if (busy || amb || dn === 'pin') return; const c = this.car(), q = D[dn]; if (c && hyp(c.x - q.x, c.z - q.z) < 170) return; busy = true; setBtns(); const hp = this.rideS ? this.rideS.hp : 1; this.sfx('whoosh'); this.cut(() => { busy = false; const h = q.at.h; reopen(lane(q.x - Math.sin(h) * 24, q.z - Math.cos(h) * 24, h), 5, hp); this.fadeIn(0.4); }, 0.35); };
    const swap = () => { if (busy || amb) return; drv = SEVEN[(SEVEN.indexOf(drv) + 1) % 7]; this.wWho = drv; this.toast2('c7_t_ctl', { n: this.nameOf(drv) }, '#7dffb0'); const RS = this.rideS, c = this.car(); reopen(null, c ? c.vf : 0, RS ? RS.hp : 1); };
    const tow = car => {
      if (busy) return; if (amb) ambEnd(null); busy = true; setBtns(); this.park(true); try { HLAKit.fx(this.scene).explosion(car.x, car.y + 1, car.z, { r: 3 }); } catch (e) {} this.sfx('explSmall');
      const b = this.base(), fee = Math.min(5000, b.cash | 0); b.cash -= fee; this.baseSet(b); this.toast2('c7_t_tow', { c: this.ltr(money(fee)) }, '#ff6b5c'); this.chipDel('dest'); this.labelsOff(); this.at(this.k(1.8), () => { if (run === this.run) this.cut(() => { this.actAt = 'gate'; this.go('world'); }, 0.5); });
    };
    // the ending where Rico died: what is left of his men, and more police than before
    const ambOn = () => {
      const cops = ambN++ % 3 === 2; P = this.pack({ label: cops ? undefined : t('c7_c_amb'), vmax: cops ? 34 : 37, tough: 0.75, fire: cops ? 0.5 : 0.7, retry: false }); if (!P || !P.add) { P = null; ambT = 60; return; }
      P.stars = cops ? 4 : 3; amb = { cops, max: cops ? 2 : 3, sp: 0, spT: 0, kills: 0, far: 0, t: 0 }; const crew = crewOf(drv);
      G = this.guns({ driver: drv, seats: [{ id: crew[1], dmg: 11, rate: 0.12, sfx: 'gunRifle' }, { id: crew[2], dmg: 46, rate: 0.7, wide: 0.02, sfx: 'gunSniper' }], limit: 30, targets: () => (P ? P.list() : []), onKill: (p, by) => { if (!P) return; P.kill(p); if (amb) amb.kills++; if (by) this.say(by, 'c7_1_k1', { bark: true }); } });
      this.toast(cops ? 'c7_t_cops' : 'c7_t_amb', '#ff6b5c'); this.alarm7(0.6, 3.1); this.music('st_chase', 1.2); this.tip7('c7_t_gun', 6); bkey = '';
    };
    const ambEnd = win => {
      const a = amb; amb = null; try { if (G) G.end(); } catch (e) {} G = null; this.chaseOff(); P = null; bkey = ''; ambT = 110 + Math.random() * 60; this.music('st_drive', 1.5); if (win === null || !a) return;
      if (win && !a.cops && a.kills) { const pay = 15000 * a.kills, b = this.base(); b.cash += pay; this.baseSet(b); this.sfx('cash'); this.toast2('c7_t_ambOk', { c: this.ltr(money(pay)) }, '#7dffb0'); } else this.toast('c7_t_ambOff', '#7dffb0');
    };
    const ambTick = (dt, car, RS) => {
      amb.t += dt; const tr = (P.ch && P.ch.trail) || [], L = P.list();
      if (amb.sp < amb.max && tr.length >= 17) { amb.spT -= dt; if (amb.spT <= 0) { amb.spT = 2.4; P.add(amb.cops ? 'police' : amb.sp % 2 ? 'sport' : 'suv', 80); amb.sp++; } }
      P.tick(dt, car); G.tick(dt, car, RS); let far = L.length > 0; for (const p of L) if (hyp(p.x - car.x, p.z - car.z) < 240) far = false; amb.far = far ? amb.far + dt : 0;
      if (amb.sp >= amb.max && !L.length) ambEnd(true); else if (amb.far > 6 || amb.t > 160) ambEnd(false);
    };
    const tick = (dt, car, RS) => {
      if (!car || busy) return; const v = Math.abs(car.vf || 0); if (RS.hp <= 0.056) { tow(car); return; }
      near = null; ORDER.forEach((id, i) => { const q = D[id], d = hyp(q.x - car.x, q.z - car.z); this.label(i, id !== dn && d < 420 && !amb ? this.toScreen(q.x, W.ground(q.x, q.z) + 7, q.z) : null, t(q.n), '#ffffff'); if (d < q.r && v < 7 && !amb) near = id; });
      const q = D[dn], d = hyp(q.x - car.x, q.z - car.z), a = wrap(ang(q.x - car.x, q.z - car.z) - car.h), txt = ARROW[((Math.round(a / (PI / 4)) % 8) + 8) % 8] + ' ' + (d >= 995 ? (d / 1000).toFixed(1) + ' km' : Math.round(d / 10) * 10 + ' m') + (near === dn ? ' ✓' : '');
      if (txt !== chipK) { chipK = txt; this.chip('dest', t(q.n), this.ltr(txt), near === dn ? '#7dffb0' : '#ffc94a'); }
      if (dn === 'pin' && d < q.r && !amb) { busy = true; this.toast('c7_m_here', '#ffc94a'); this.sfx('uiPop'); this.at(0.03, () => { if (run !== this.run) return; busy = false; dropPin(); dn = back; this.wDest = dn; chipK = ''; bkey = ''; const c = this.car(), R2 = this.rideS; reopen(null, c ? c.vf : 0, R2 ? R2.hp : 1); }); return; }
      if (amb) ambTick(dt, car, RS); else {
        if (v > 8 && !near) ambT -= dt; if (ambT <= 0) ambOn();
        barkT -= dt; if (barkT <= 0) { barkT = 36 + Math.random() * 18; const pax = crewOf(drv).slice(1), k = 'c7_c_k' + (1 + bi++ % 4), who = k === 'c7_c_k4' ? (pax.indexOf('erez') >= 0 ? 'erez' : null) : pax[bi % pax.length]; if (who && (k !== 'c7_c_k3' || v > 22)) this.say(who, k, { bark: true }); }
      }
      setBtns(); if (this.T.bot && near && near === dn && !amb) enter(near);
    };
    if (!reopen(from, 0)) return;
    for (const id of ORDER) { const q = D[id], m = this.cyl(2.4, 16, 0xffc94a, q.x, W.ground(q.x, q.z), q.z, { alpha: 0.2, emissive: 0xffc94a, glow: 0.7, seg: 18 }); m.castShadow = false; }
    pinShow();
    this.mapApi = { places: () => ORDER.map(id => ({ id, n: D[id].n, x: D[id].x, z: D[id].z })), cur: () => dn, back: () => back, can: () => !busy,
      set: (id, pin) => { if (busy || amb) return false; if (id === 'pin') { if (!pin) return false; this.pin7 = { x: pin.x, z: pin.z }; D.pin = pinQ(this.pin7); } else { if (ORDER.indexOf(id) < 0) return false; dropPin(); back = id; }
        dn = id; this.wDest = dn; pinShow(); chipK = ''; bkey = ''; this.sfx('ui'); this.toast2('c7_t_dest', { n: t(D[dn].n) }, '#ffc94a'); const c = this.car(), R2 = this.rideS; reopen(null, c ? c.vf : 0, R2 ? R2.hp : 1); return true; } };
    this.winFn = () => skip(); this.test = { enter, next, skip, swap, reopen, D, amb: () => { ambT = 0; }, guns: () => G, pack: () => P };
    this.info = () => { const c = this.car(); return { drv, dn, near, pin: D.pin ? [Math.round(D.pin.x), Math.round(D.pin.z)] : null, amb: amb ? [amb.sp, amb.kills, P ? P.list().length : 0] : null, d: c ? Math.round(hyp(D[dn].x - c.x, D[dn].z - c.z)) : -1, v: c ? Math.round(c.vf) : 0, hp: this.rideS ? Math.round(this.rideS.hp * 100) : 0, cash: this.base().cash, pre, ride: this.base().ride, ch }; };
  });

  /* ============================================================================================ the club that was Rico's */
  S7.def('w_club', function () {
    const run = this.run; this.roam7(); this.cine(false); this.useRoom({ bg: 0x05030a, amb: 0.36, sun: 0.14, sunC: 0xff6a8a, sky: 0x6a4a8a, gnd: 0x1a0a10, fog: [0x07040c, 18, 60], grade: 0.24, exposure: 1.14 }); const tl = this.clubSet(null), TR = ['st_club', 'st_drive', 'st_race', 'st_chase'];
    let who = SEVEN.indexOf(this.wWho) >= 0 ? this.wWho : 'gefen', tr = 0, busy = false, pan = false, key = '', near = null, camD = 3.4, bT = 0, kT = 9, kN = 0; this.music(TR[0], 1); this.amb(0.2, {}); this.fadeIn(0.6); this.obj('c7_k_o', ['c7_k_oa']); this.tip7('c7_w_h', 8);
    const pals = who === 'dolev' ? ['erez', 'ido'] : ['dolev', who === 'erez' ? 'ido' : 'erez'], here = [who].concat(pals); this.place(pals[0], -13.7, 0, -2.4, -PI / 2, 'sip'); this.place(pals[1], -13.7, 0, 1.8, -PI / 2 - 0.3, 'talk'); this.place('staff1', -16.6, 0, 0, PI / 2, 'idle'); this.place('staff2', 0, 1.0, -12.95, 0, 'cheer');
    const NG = this.H.q === 'low' ? 5 : 9; for (let i = 0; i < NG; i++) { const a = i * 2.4, r = 1.7 + (i % 3) * 1.5; this.place('guest' + i, Math.sin(a) * r, 0, Math.cos(a) * r - 0.4, a + PI, i % 4 === 3 ? 'cheer' : 'dance', 0.7 + (i % 3) * 0.2); }
    const blocks = [{ x0: -9.45, x1: -8.55, z0: -6.45, z1: -5.55 }, { x0: -9.45, x1: -8.55, z0: 5.55, z1: 6.45 }, { x0: 8.15, x1: 9.05, z0: -6.45, z1: -5.55 }, { x0: 8.15, x1: 9.05, z0: 5.55, z1: 6.45 }, { x0: -13.1, x1: -10.1, z0: 9.9, z1: 12.1 }, { x0: -7.9, x1: -4.9, z0: 10.3, z1: 12.5 }, { x0: 4.9, x1: 7.9, z0: 10.3, z1: 12.5 }];
    const w = this.walker({ x: 0, z: 11.6, y: 0, yaw: PI, rig: this.rig(who), speed: 3, eye: 1.55, dist: 3.4, fov: 60, bounds: { x0: -14.2, x1: 11.1, z0: -10.2, z1: 13.5 }, blocks }); this.put(who, w.x, 0, w.z, w.yaw, 'idle');
    this.camFn = (dt, c) => { const cp = Math.cos(w.pitch), dx = Math.sin(w.yaw) * cp, dy = Math.sin(w.pitch), dz = Math.cos(w.yaw) * cp; let d = w.dist; while (d > 0.7 && (Math.abs(w.x - dx * d) > 17.6 || Math.abs(w.z - dz * d) > 13.6)) d -= 0.25; camD = d < camD ? d : Math.min(d, camD + dt * 3); this.putCam(c, [w.x - dx * camD, clamp(w.y + w.eye + 0.9 - dy * camD, 0.5, 5.6), w.z - dz * camD], [w.x, w.y + w.eye - 0.2, w.z], w.fov); };
    const shut = () => { this.at(0.2, () => { if (run !== this.run) return; pan = false; w.off = false; key = ''; }); }, till = () => { if (pan || busy) return; pan = true; w.off = true; key = ''; this.bizPanel7({ close: shut, job: () => { pan = false; w.off = false; key = ''; } }); };
    const dj = () => { if (busy || pan) return; tr = (tr + 1) % TR.length; this.music(TR[tr], 0.6); this.sfx('tvClick'); this.toast('c7_k_tr' + tr, '#ff4a8a'); };
    const out = () => { if (busy || pan) return; busy = true; w.off = true; key = ''; this.wWho = who; this.sfx('door'); this.cut(() => { this.cityAt = DEST.club.out; this.go('city'); }, 0.4); };
    const swap = () => { if (busy || pan) return; const o = this.rig(who); if (o && o.c7) o.c7.pose = 'idle'; who = here[(here.indexOf(who) + 1) % here.length]; this.wWho = who; const r = this.rig(who); if (!r) return; w.x = clamp(r.group.position.x, -13.4, 11); w.z = r.group.position.z; w.yaw = r.group.rotation.y; w.pitch = 0; w.rig = r; this.put(who, w.x, 0, w.z, w.yaw, 'idle'); camD = 1.4; this.sfx('whoosh', { vol: 0.3 }); this.toast2('c7_t_ctl', { n: this.nameOf(who) }, '#7dffb0'); key = ''; };
    const STN = [{ id: 'bar', x: -13.7, z: -0.3, r: 1.7, l: [-15.1, 2.3, 0], lab: 'c7_k_sBar', btn: 'c7_k_bBar', fn: till }, { id: 'dj', x: 0, z: -9.7, r: 2, l: [0, 3.2, -12.2], lab: 'c7_k_sDj', btn: 'c7_k_bDj', fn: dj }, { id: 'out', x: 0, z: 13, r: 1.6, l: [0, 2.6, 14], lab: 'c7_k_sOut', btn: 'c7_k_bOut', fn: out }];
    this.sceneTick = dt => {
      if (!pan && !busy) { w.speed = Input.keys.has('ShiftLeft') || (Input.touchMode && w.moving > 0.92) ? 5.4 : 3; if (w.rig && w.rig.c7 && w.moving > 0.3 && w.speed > 4) w.rig.c7.pose = 'run'; } this.rigsTick(dt); tl(dt);
      near = null; let bd = 1e9; STN.forEach((q, i) => { const d = hyp(w.x - q.x, w.z - q.z), on = d < q.r; this.label(i, pan || busy ? null : this.toScreen(q.l[0], q.l[1], q.l[2]), t(q.lab), on ? '#7dffb0' : '#ffffff'); if (on && d < bd) { bd = d; near = q; } });
      const k = (near ? near.id : '-') + who + (pan ? 'P' : '') + (busy ? 'B' : ''); if (k !== key) { key = k; if (pan || busy) this.btns(null); else { const L = []; if (near) L.push({ id: 'use', label: near.btn, keys: ['KeyE'], fn: near.fn }); L.push({ id: 'who', label: 'c7_k_who', keys: ['KeyQ'], alt: true, fn: swap }); this.btns(L, true); } }
      if (busy) return; kT -= dt; if (kT <= 0 && !pan) { kT = 30; if (who !== 'dolev' && (kN++ % 2 === 0)) this.say('dolev', 'c7_k_d1', { bark: true }); else this.say('host', 'c7_k_g1', { bark: true, name: t('c7_n_guest') }); }
      if (this.T.bot) { bT += dt; if (bT > 5) out(); }
    };
    this.lines([1.2, ['host', 'c7_k_b1', { name: t('c7_n_bar') }]]); this.winFn = out; this.test = { till, dj, out, swap, w, STN }; this.info = () => ({ who, near: near && near.id, tr, pan, p: [Math.round(w.x * 10) / 10, Math.round(w.z * 10) / 10] });
  });

  /* ============================================================================================ the two side jobs. Each ending opens one of them; the first run pays in full, a repeat a quarter */
  S7.jobPay7 = function (c) { const b = this.base(); return b.side && b.side['c7' + c] ? JOBPAY[c] / 4 : JOBPAY[c]; };
  S7.jobDone7 = function (c) { const b = this.base(), pay = this.jobPay7(c); b.cash += pay; b.side['c7' + c] = 1; this.baseSet(b); this.toast2('c7_t_job', { c: this.ltr(money(pay)) }, '#7dffb0'); return pay; };
  // the ending where Rico died: what is left of his men comes for the crew
  const HIT = [[1581, 1640], [1581, 1340], [1181, 1340], [1181, 940], [1981, 940], [1981, 1540], [1681, 1540], [1681, 1240], [1381, 1240], [1381, 1040]];
  S7.def('w_hit', function () {
    const run = this.run; this.roam7(); const W = this.useMap(this.wTime(), 0); if (!W) return; const pa = this.path(HIT, 10), q0 = pa.at(6, {}), R = this.ride7(this.base().ride), N = 6, back = () => this.go('w_hit');
    this.cine(false); this.music('st_chase', 1.4); this.fadeIn(0.4); this.title('c7_hit_t', 3.5, 'c7_hit_s'); let kills = 0, sp = 0, spT = 3, ps = 6, over = false;
    const S = this.drive({ route: HIT, at: { x: q0.x, z: q0.z, h: q0.h }, speed: 14, rig: R.rig, crew: ['yoav', 'gefen', 'hadar', 'erez'], spec: R.spec, tick: (dt, c, RS) => tick(dt, c, RS) }); if (!S) return;
    HLA.traffic(0.4); this.onLeave(() => HLA.traffic(1)); this.obj('c7_hit_o', ['c7_hit_oa']); this.tip7('c7_t_gun', 7); const P = this.pack({ label: t('c7_c_amb'), vmax: 38, tough: 1, fire: 0.8, retry: back }); P.stars = 4;
    const G = this.guns({ driver: 'yoav', seats: [{ id: 'gefen', dmg: 11, rate: 0.12, sfx: 'gunRifle' }, { id: 'hadar', dmg: 46, rate: 0.7, wide: 0.02, sfx: 'gunSniper' }, { id: 'erez', dmg: 24, rate: 0.3, sfx: 'gunRifle' }], limit: 30, targets: () => P.list(), onKill: (p, by) => { P.kill(p); kills++; this.sfx('checkpoint'); if (by) this.say(by, 'c7_1_k1', { bark: true }); } });
    this.lines([1, ['yoav', 'c7_hit_y1'], ['gefen', 'c7_hit_g1']]);
    const finish = () => {
      if (over) return; over = true; G.end(); this.winFn = null; this.chipDel('kills'); const c = this.car(); this.cityAt = c ? { x: c.x, z: c.z, h: c.h } : null; this.jobDone7('A'); this.sfx('heistComplete'); this.music('st_drive', 2);
      this.lines([0.6, ['erez', 'c7_hit_e1'], ['gefen', 'c7_hit_g2'], 0.4, () => this.cut(() => this.go('city'), 0.6)]);
    };
    const tick = (dt, car, RS) => {
      if (this.failing || over) return; const q = pa.near(car.x, car.z, ps); if (q.d < 60) ps = q.s; if (RS.o.autoDrive) RS.limit = ps > pa.len - 40 ? 0 : this.paceAt(pa, ps, 30, 6.4);
      spT -= dt; if (spT <= 0 && sp < N && P.list().length < 3) { spT = 3.6; sp++; P.add(sp % 3 === 0 ? 'sport' : 'suv', 78); }
      for (const p of P.list()) if (hyp(p.x - car.x, p.z - car.z) > 220) { p.rig.group.visible = false; P.ch.list = P.ch.list.filter(z => z !== p); sp--; }
      P.tick(dt, car); G.tick(dt, car, RS); this.carChip(back); this.chip('kills', t('c7_hit_c'), this.ltr(kills + ' / ' + N), '#ffc94a', kills / N); if (kills >= N) finish();
    };
    if (this.T.bot) { S.o.autoDrive = true; this.T.autoD = true; this.onLeave(() => { this.T.autoD = false; }); this.at(4, () => { if (run === this.run && !over) G.seat('gefen'); }); }
    this.winFn = finish; this.test = { P, G, pa }; this.info = () => ({ kills, sp, n: P.list().length, ps: Math.round(ps), len: Math.round(pa.len), hp: this.rideS ? Math.round(this.rideS.hp * 100) : 0, seat: G.who, v: this.car() ? Math.round(this.car().vf) : 0 });
  });

  // the ending where Rico lived: his tip, a Black Crown safe in the old car lot
  S7.def('w_stash', function () {
    const run = this.run; this.roam7(); const G = HGun, pre = this.wTime(), dark = pre === 'night' || pre === 'dusk';
    const A = this.arena({ bounds: [-26, -26, 26, 26], yMax: 9, preset: pre, ground: 0x1d1e21, shadow: 50, backdrop: [1181, 1240], alt: 0, exposure: dark ? 1.18 : 1, build: S7.lotBuild, active: 'gefen', members: [{ id: 'gefen', x: 0, z: 23.4, h: PI }, { id: 'nehorai', x: -3, z: 24, h: PI }, { id: 'erez', x: 3, z: 24, h: PI }, { id: 'hadar', x: 5.4, z: 24.4, h: PI, loadout: ['LONGSHOT', 'VESPER 9'] }], onEvent: () => {}, tick: (dt, A) => tick(dt, A) }); if (!A) return;
    this.armUp(A); for (const c of A.cars || []) this.setCar(c[0], c[1], c[2], c[3], c[4]); for (const [x, z] of [[-15.4, 12.4], [11.4, 1.4], [-2.4, -11.4]]) G.barrel(x, 0, z, { r: 5.5, dmg: 180, tag: 'b' }); try { G.pickup('ammo', -9, 0, 18); G.pickup('health', 14.6, 0, 11.6); G.pickup('armor', 16, 0, -21); } catch (e) {}
    try { const m = this.box(1.1, 1.4, 0.9, 0x2a2d33, -22.6, 0, -23.2, { metal: 0.7, rough: 0.4 }), d = this.box(0.06, 0.5, 0.5, 0xc8a020, -22.02, 0.5, -23.2, { metal: 0.8, rough: 0.3 }); A.scene.add(m); A.scene.add(d); } catch (e) {}
    this.music('st_fight', 1.2); this.fadeIn(0.6); this.fightHelp(); this.title('c7_s_t', 3.5, 'c7_s_s');
    const EF = [[-24, 22], [24, 22], [24, -6], [-24, -10], [18, -24], [-8, -24]], tags = [], st = {}; let ph = 0, bT = 0, tW = 0;
    const CW = (tag, l, o) => { tags.push(tag); HGun.wave(l.map(k => (k === 'heavy' ? crown('heavy', { solo: true }) : crown(k))), Object.assign({ from: EF, tag, gap: 1.1 }, o)); };
    CW('s1', ['cover', 'rush', 'cover', 'flank', 'cover', 'rush'], { delay: 1, gap: 0.9 }); A.obj('c7_s_o', ['c7_s_oa']); this.lines([1.2, ['nehorai', 'c7_s_n1'], ['gefen', 'c7_s_g1']]);
    const safe = () => {
      if (ph !== 0) return; ph = 1; bT = 0; A.obj('c7_s_o', ['c7_s_oa', 'c7_s_ob'], [-19.4, 0.5, -23.4], 2.4); this.toast2('c7_t_ctl', { n: this.nameOf('nehorai') }, '#7dffb0'); try { G.setActive('nehorai'); } catch (e) {} this.lines([['hadar', 'c7_s_h1']]); CW('s2', ['rush', 'cover', 'shield', 'rush', 'flank'], { delay: 2.5, gap: 1.6 });
      G.use({ x: -19.4, z: -23.2, r: 2.6, label: t('c7_u_safe'), hold: this.T.fast ? 0.3 : 4, once: true, bot: true, can: m => m && m.id === 'nehorai', onUse: () => cracked() });
    };
    const cracked = () => {
      if (ph !== 1) return; ph = 2; this.winFn = null; this.labelsOff(); this.sfx('hackOk'); this.sfx('bigCash'); for (const e of G.actors()) try { e.kill(null); } catch (er) {} this.jobDone7('B'); this.music('st_drive', 2);
      this.lines([['nehorai', 'c7_s_n2'], ['gefen', 'c7_s_g2'], ['erez', 'c7_s_e1'], 0.3, () => this.cut(() => { this.cityAt = DEST.jobB.out; this.go('city'); }, 0.6)]);
    };
    const tick = (dt, A) => {
      const c = A.cur(); if (!c || ph === 2) return; tW += dt; const clear = this.lastMan(tags, st, dt, 4);
      if (ph === 0) { if (clear && tW > 9) safe(); if (this.T.bot) { bT += dt; if (bT > 16) safe(); } }
      else { this.label(0, this.toScreen(-19.4, 2.4, -23.2), t('c7_m_safe'), '#7dffb0'); if (this.T.bot) { bT += dt; if (bT > 14) cracked(); } }
    };
    this.winFn = () => { if (ph === 0) safe(); else cracked(); }; this.test = { G, A, safe, cracked }; this.info = () => ({ ph, foes: G.count(), cur: G.current && G.current.id, c: A.cur() ? [Math.round(A.cur().x), Math.round(A.cur().z)] : null, cash: this.base().cash });
  });

  /* ============================================================================================ the street race again, for money (the race step calls these when the story is over) */
  S7.raceEnd7 = function (place) {
    const run = this.run, pay = PRIZE[place] || 0, b = this.base(); b.cash += pay; b.best = b.best || {}; if (!b.best.race7 || place < b.best.race7) b.best.race7 = place; this.baseSet(b);
    if (pay) { this.sfx('cash'); this.toast2('c7_t_rw', { n: place, c: this.ltr(money(pay)) }, '#7dffb0'); } else this.toast2('c7_t_rw0', { n: place }, '#ffc94a');
    this.at(this.k(2.4), () => { if (run === this.run) this.cut(() => { this.cityAt = DEST.race.out; this.go('city'); }, 0.5); });
  };
  S7.raceQuit7 = function () { this.cut(() => { this.cityAt = DEST.race.out; this.go('city'); }, 0.4); };
})();
