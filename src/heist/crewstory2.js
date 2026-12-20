/* Chapter 3 "THE CREW", mission 2 "SHESH-BESH" (שש־בש): the mission script. A night drive in the black lux to the
   LAVA LOUNGE (HBar: the walk-in, drinks, Nehorai and Dolev, the dice duel, the deal), the five of them squeezed into the
   lux to Sami Crypto's villa (HHouse: the stealth job), the getaway (a quiet drive, or stars and a chase with the stock
   police AI), the split in the alley behind the bar per the dice duel, the results, then free roam with the crew.
   Built on HCrew (crew.js), HBar (bar.js), HHouse (house.js), HModels 'nehorai' / 'dolev' + the night kit (models.js),
   HAudio 'lounge' / muffle (haudio.js) and the points in HWorld.crew2 (world.js). No video cuts: in-engine shots only.

   Contract (HMission dispatches to it while HMission.story === 'crew2'):
     begin(H, free)  update(dt) (street 'play' only)  blips()  safeZone(x, z)  onEnterCar(v)  onExitCar(v)  fail(kind)  stop()
   Lab: Heist.start({ story: 'crew2', lab: true }) = the old placeholder (night, the hero and a car downtown, state 'play')
   for opening HBar / HHouse from the console.

   The mission, step by step (this.step):
     intro      the lux outside Ido's at night, the trio aboard (staged shot + title)
     toBar      drive to the LAVA LOUNGE (HWorld.crew2.bar.park)
     barIn      fade -> HBar.open (members = HCrew's rigs)
     bar        HBar owns everything; onDone(result) -> barOut                                   [checkpoint 'bar']
     toVilla    the five in the lux (Ido driving, sober: he says so if anyone drank), car banter
     villaIn    fade -> the night kit -> HHouse.open                                             [checkpoint 'villa']
     house      HHouse owns everything (its own caught / busted retries); onDone(result)
     chase      loud: stars, two cruisers on the tail, lose them (HAI)                            [checkpoint 'getaway']
     toAlley    quiet (or evaded): back to the alley behind the bar                               ['getaway' / 'clear']
     split      the five in the alley: count, split per the dice, lines, MISSION PASSED
     results    #hresults -> free roam (HCrewStory's) or the menu
   Every deferred callback runs on this module's own job clock (real seconds, frozen while paused) and carries the run
   token: a fail, a restore, a quit or a restart drops everything that was pending. */
(function () {
  if (typeof I18N === 'undefined') return;
  Object.assign(I18N.he, {
    c2_title: 'שש־בש', c2_titleSub: 'יואב · הדר · עידו · נהוראי · דולב',
    c2_o_bar: 'סעו ללאבה לאונג׳', c2_o_lounge: 'מצאו את נהוראי ודולב בבר', c2_o_villa: 'סעו לווילה של סמי קריפטו', c2_o_job: 'העבודה בווילה',
    c2_o_lose: 'תאבדו את המשטרה', c2_o_alley: 'חזרו לסמטה מאחורי הבר', c2_o_car: 'חזרו לאוטו, כולם מחכים', c2_o_split: 'מתחלקים',
    c2_lock_car: 'כל החבר׳ה באוטו ביחד', c2_lock_job: 'אין זמן להחלפות עכשיו',
    c2_slow: 'האטו כדי לעצור בסימון', c2_burn: 'האוטו הזה גמור',
    c2_helpKeys: 'WASD נהיגה · רווח בלם יד · Esc הפסקה', c2_helpTouch: 'ג׳ויסטיק: נהיגה · ⛔ בלם יד',
    c2_helpChase: 'תתרחקו מהניידות ותצאו להן מטווח הראייה',
    c2_tip: 'טיפ: בבר אפשר לשתות, אבל מי ששותה מתנדנד. עידו נוהג, אז עידו על לימונדה.',
    c2_tipT: 'טיפ: בבר אפשר לשתות, אבל מי ששותה מתנדנד. עידו נוהג, אז עידו על לימונדה.',
    c2_n_nehorai: 'נהוראי', c2_n_dolev: 'דולב', c2_r_nehorai: 'מכיר את הבית', c2_r_dolev: 'האצבעות',
    c2_l_i1: 'הערב רק יוצאים לשתות. כלום חוץ מזה.', c2_l_i2: 'זה מה שאמרת גם לפני הבנק.',
    c2_l_i3: 'נהוראי ודולב כבר שם. בפינה, ליד הנרגילה, כמו תמיד.', c2_l_i4: 'עידו, אפשר מוזיקה?', c2_l_i5: 'יש מוזיקה. בבר.',
    c2_v1: 'למה אני באמצע?', c2_v2: 'כי באת בכפכפים.',
    c2_v3h: 'עידו… אתה בטוח שאתה בסדר לנהוג?', c2_v3y: 'עידו, שתית משהו?',
    c2_v4a: 'לימונדה. כל הערב. מישהו באוטו הזה צריך להיות המבוגר האחראי.', c2_v4b: 'צ׳ייסר אחד, לפני שעתיים, ואחריו לימונדות. אני הכי פיכח ברחוב.',
    c2_v5: 'ואני על מים עם לימון. מישהו צריך לזכור את התוכנית.',
    c2_v6: 'פה שמאלה. לא, השמאלה השנייה.', c2_v7: 'רגע, נהוראי. סמי בכלל שילם לך על הבריכה?', c2_v8: 'כן. בסמיקוין.', c2_v9: 'אאוץ׳.',
    c2_v10: 'עוד פעם: הדר, דולב ונהוראי בפנים. אני על הספסל מול הבית. עידו באוטו.', c2_v11: 'מנוע דולק, אורות כבויים. אני מקצוען.',
    c2_v12: 'מישהו הביא לי נעליים?', c2_v13: 'בתא מטען. ליד התיקים. כן, הבאנו תיקים.',
    c2_g_q1: 'אף אחד אחרינו. נוסעים יפה, לפי החוק.', c2_g_q2: 'אני מרגיש את השטרות דרך התיק. זה נעים.', c2_g_q3: 'לסמטה מאחורי הבר. שם סופרים.',
    c2_g_l1: 'עידו! סע! סע! סע!', c2_g_l2: 'חגורות. דולב, גם אתה.', c2_g_l3: 'אני באמצע! אין לי חגורה!', c2_g_l4: 'סמי עוד בפיג׳מה. המשטרה ממש לא.',
    c2_g_e1: 'נקי. איבדנו אותם.', c2_g_e2: 'לסמטה מאחורי הבר. סופרים ומתפזרים.',
    c2_l_exit: 'עידו?! לאן אתה הולך? אני עדיין באמצע!',
    c2_s1: 'טוב. סופרים.', c2_s2: 'סך הכול {v}.',
    c2_s_win: 'שישים־ארבעים לכם. הקוביות דיברו.', c2_s_win2: 'אמרתי לך, הקוביות אוהבות אותנו.',
    c2_s_lose: 'ארבעים לכם. שש־בש זה כבוד, אחי.', c2_s_lose2: 'בפעם הבאה אני זורק.',
    c2_s_skip: 'חצי־חצי. כמו ג׳נטלמנים.', c2_s_skip2: 'ג׳נטלמנים בכפכפים.',
    c2_s0: 'סך הכול… אפס. אף לא דולר אחד.', c2_s0b: 'תחלקו איך שבא לכם. אפס זה אפס.', c2_s0c: 'יצאתי בכפכפים בשביל זה?', c2_s0d: 'החסכונות של אמא שלי נשארים אצל סמי. בינתיים.',
    c2_g_q2e: 'התיק קל. ממש קל.', c2_g_q3e: 'לסמטה מאחורי הבר. לא שיש מה לספור.',
    c2_s3: 'ואמא שלי מקבלת את החסכונות בחזרה. במעטפה, בלי שם.', c2_s4: 'אז מי קונה את הסיבוב הבא?', c2_s5: 'אני נוהג.',
    c2_passed: 'המשימה הושלמה', c2_respect: 'כבוד',
    c2_resTitle: 'החלוקה', c2_resText: 'הכסף חזר לשכונה. בערך.', c2_resText0: 'הלילה אין מה לחלק.',
    c2_r_take: 'שלל מהווילה', c2_r_split: 'החלוקה', c2_r_splitV: 'הצוות {a}% · נהוראי ודולב {b}%', c2_r_stealth: 'התגנבות', c2_r_shots: 'צ׳ייסרים',
    c2_r_dice: 'שש־בש', c2_r_getaway: 'בריחה', c2_r_retries: 'ניסיונות חוזרים',
    c2_dice_win: 'ניצחתם את נהוראי', c2_dice_lose: 'נהוראי ניצח', c2_dice_skip: 'בלי קוביות · חצי־חצי',
    c2_get_clean: 'שקטה', c2_get_loud: 'מרדף · {n}★', c2_water: 'מים',
    c2_st0: 'רוחות רפאים', c2_st1: 'כמעט נינג׳ות', c2_st2: 'שכנים רועשים', c2_st3: 'סמי ער לגמרי',
    c2_end_drunk: 'הדר לא זוכר את העבודה. חשבון הבנק זוכר בשבילו.', c2_end_loud: 'סמי קריפטו הגיש תלונה. בסמיקוין.',
    c2_end_lose: 'בפעם הבאה דולב זורק את הקוביות. בכפכפים.', c2_end_ghost: 'סמי יתעורר בבוקר, יבדוק את הכספת ויחשוב שזה באג בבלוקצ׳יין.',
    c2_end_def: 'השכונה קיבלה את הכסף בחזרה. סמי קיבל שיעור בקריפטו: מה שעולה, יורד.',
    c2_end_empty: 'לא לקחנו כלום, לא הפסדנו כלום. סמי ישן על המטבעות שלו עוד לילה אחד.', c2_end_emptyLoud: 'כל הרעש הזה בשביל תיק ריק. סמי הגיש תלונה בכל זאת. בסמיקוין.',
    c2_free: 'שוטטו חופשי עם הצוות',
    c2_p_phase: 'שלב', c2_p_shots: 'צ׳ייסרים', c2_p_take: 'שלל',
    c2_ph_drive: 'בדרך לבר', c2_ph_bar: 'בבר', c2_ph_villa: 'בדרך לווילה', c2_ph_house: 'בווילה', c2_ph_chase: 'מרדף', c2_ph_alley: 'בדרך לסמטה', c2_ph_split: 'החלוקה',
  });
  Object.assign(I18N.en, {
    c2_title: 'SHESH-BESH', c2_titleSub: 'YOAV · HADAR · IDO · NEHORAI · DOLEV',
    c2_o_bar: 'Drive to the LAVA LOUNGE', c2_o_lounge: 'Find Nehorai and Dolev in the bar', c2_o_villa: "Drive to Sami Crypto's villa", c2_o_job: 'The job at the villa',
    c2_o_lose: 'Lose the cops', c2_o_alley: 'Back to the alley behind the bar', c2_o_car: 'Get back in the car, everyone is waiting', c2_o_split: 'The split',
    c2_lock_car: 'The whole gang is in the car together', c2_lock_job: 'No time to switch right now',
    c2_slow: 'Slow down to stop in the marker', c2_burn: 'This car is done for',
    c2_helpKeys: 'WASD drive · Space handbrake · Esc pause', c2_helpTouch: 'Stick: drive · ⛔ handbrake',
    c2_helpChase: 'Get away from the cruisers and out of their sight',
    c2_tip: 'Tip: you can drink in the bar, but whoever drinks, sways. Ido is driving, so Ido is on lemonade.',
    c2_tipT: 'Tip: you can drink in the bar, but whoever drinks, sways. Ido is driving, so Ido is on lemonade.',
    c2_n_nehorai: 'Nehorai', c2_n_dolev: 'Dolev', c2_r_nehorai: 'Knows the house', c2_r_dolev: 'The fingers',
    c2_l_i1: "Tonight we're just going out for a drink. Nothing else.", c2_l_i2: 'That is exactly what you said before the bank.',
    c2_l_i3: 'Nehorai and Dolev are already there. The corner by the hookah, as always.', c2_l_i4: 'Ido, can we have some music?', c2_l_i5: "There's music. At the bar.",
    c2_v1: 'Why am I in the middle?', c2_v2: 'Because you came in flip-flops.',
    c2_v3h: 'Ido… are you sure you are OK to drive?', c2_v3y: 'Ido, did you drink anything?',
    c2_v4a: 'Lemonade. All night. Someone in this car has to be the responsible adult.', c2_v4b: "One shot, two hours ago, then lemonades. I'm the most sober guy on this street.",
    c2_v5: "And I'm on water with lemon. Someone has to remember the plan.",
    c2_v6: 'Left here. No, the other left.', c2_v7: 'Wait, Nehorai. Did Sami ever pay you for the pool?', c2_v8: 'He did. In Samicoin.', c2_v9: 'Ouch.',
    c2_v10: "Once more: Hadar, Dolev and Nehorai inside. I'm on the bench across the street. Ido in the car.", c2_v11: "Engine running, lights off. I'm a professional.",
    c2_v12: 'Did anyone bring my shoes?', c2_v13: 'In the trunk. Next to the bags. Yes, we brought bags.',
    c2_g_q1: 'Nobody behind us. Nice and easy, by the book.', c2_g_q2: 'I can feel the cash through the bag. It feels nice.', c2_g_q3: 'To the alley behind the bar. We count there.',
    c2_g_l1: 'Ido! Go! Go! Go!', c2_g_l2: 'Seatbelts. Dolev, you too.', c2_g_l3: "I'm in the middle! I don't have a seatbelt!", c2_g_l4: "Sami's still in his pyjamas. The cops really aren't.",
    c2_g_e1: 'Clean. We lost them.', c2_g_e2: 'To the alley behind the bar. We count and we scatter.',
    c2_l_exit: "Ido?! Where are you going? I'm still in the middle!",
    c2_s1: 'OK. Counting.', c2_s2: 'That makes {v}.',
    c2_s_win: 'Sixty-forty to you. The dice have spoken.', c2_s_win2: 'Told you, the dice love us.',
    c2_s_lose: 'Forty to you. Shesh-besh is respect, bro.', c2_s_lose2: "Next time I'm throwing.",
    c2_s_skip: 'Fifty-fifty. Like gentlemen.', c2_s_skip2: 'Gentlemen in flip-flops.',
    c2_s0: 'That makes… zero. Not one dollar.', c2_s0b: 'Split it any way you like. Zero is zero.', c2_s0c: 'I came out in flip-flops for this?', c2_s0d: "My mom's savings stay with Sami. For now.",
    c2_g_q2e: "The bag's light. Really light.", c2_g_q3e: "To the alley behind the bar. Not that there's anything to count.",
    c2_s3: 'And my mom gets her savings back. In an envelope, no name.', c2_s4: "So who's buying the next round?", c2_s5: "I'm driving.",
    c2_passed: 'MISSION PASSED', c2_respect: 'RESPECT',
    c2_resTitle: 'THE SPLIT', c2_resText: 'The money went back to the neighbourhood. More or less.', c2_resText0: 'Nothing to split tonight.',
    c2_r_take: 'Villa take', c2_r_split: 'Split', c2_r_splitV: 'crew {a}% · Nehorai & Dolev {b}%', c2_r_stealth: 'Stealth', c2_r_shots: 'Shots',
    c2_r_dice: 'Shesh-besh', c2_r_getaway: 'Getaway', c2_r_retries: 'Retries',
    c2_dice_win: 'You beat Nehorai', c2_dice_lose: 'Nehorai won', c2_dice_skip: 'No dice · fifty-fifty',
    c2_get_clean: 'quiet', c2_get_loud: 'chase · {n}★', c2_water: 'water',
    c2_st0: 'Ghosts', c2_st1: 'Almost ninjas', c2_st2: 'Noisy neighbours', c2_st3: 'Sami is wide awake',
    c2_end_drunk: "Hadar doesn't remember the job. His bank account remembers for him.", c2_end_loud: 'Sami Crypto filed a complaint. In Samicoin.',
    c2_end_lose: 'Next time Dolev throws the dice. In flip-flops.', c2_end_ghost: 'Sami will wake up, check the safe and blame a bug in the blockchain.',
    c2_end_def: 'The neighbourhood got its money back. Sami got a crypto lesson: what goes up comes down.',
    c2_end_empty: 'Nothing taken, nothing lost. Sami sleeps on his coins for one more night.', c2_end_emptyLoud: 'All that noise for an empty bag. Sami filed a complaint anyway. In Samicoin.',
    c2_free: 'Free roam with the crew',
    c2_p_phase: 'Phase', c2_p_shots: 'Shots', c2_p_take: 'Take',
    c2_ph_drive: 'on the way to the bar', c2_ph_bar: 'in the bar', c2_ph_villa: 'on the way to the villa', c2_ph_house: 'at the villa', c2_ph_chase: 'the chase', c2_ph_alley: 'on the way to the alley', c2_ph_split: 'the split',
  });
})();

const HCrewStory2 = {
  H: null, active: false, run: 0, mode: 'story', step: null, cp: null, flags: {}, jobs: [], subs: [], sub: null,
  car: null, goal: null, hold: null, freeze: 0, shotS: null, safe: false, failing: false, $: null, ex: [], props: [], loot: null, sp: null,
  barRes: null, houseRes: null, houseFails: 0, stars: 0, routeT: 0, _objSig: '', _mk: '', _st: null, _stm: null, _subGap: 0, lab: false,
  IDS: ['yoav', 'hadar', 'ido'], EX: ['nehorai', 'dolev'],
  ACC: { yoav: '#ffd23f', hadar: '#5cf2a8', ido: '#4da3ff', nehorai: '#ff8a5c', dolev: '#b7e36a' },
  FACE: { yoav: ['crew_faces', 0, 3], hadar: ['crew_faces', 1, 3], ido: ['crew_faces', 2, 3], nehorai: ['crew2_faces', 0, 2], dolev: ['crew2_faces', 1, 2] },
  OBJ: ['bar', 'lounge', 'villa', 'job', 'alley', 'split'],
  KEYS: ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyE', 'KeyF', 'Enter', 'NumpadEnter',
    'KeyG', 'KeyX', 'KeyH', 'Tab', 'Digit1', 'Digit2', 'Digit3', 'special', 'touchSpecial'],
  // tuning
  C: {
    ARRIVE_R: 9, ARRIVE_SPD: 7.5,   // drive into a marker: radius (m), below this speed (m/s)
    STARS: 3, STARS_PHONE: 2,       // a loud job: wanted level on the getaway (2 if you took Sami's phone: nobody called)
    LOCK_T: 7,                      // seconds the stars stay locked before the cops can be lost
    GRACE: 4,                       // seconds nobody can bust you after a scripted start / a retry
    FALLBACK_TAKE: 42000,           // what the house pays when HHouse is missing (fallback only)
    EST: 3.4,                       // the establishing shot of the villa's street (s)
    SUB_T0: 1.3, SUB_CH: 0.07,      // subtitles: seconds on screen = SUB_T0 + SUB_CH per character (min 2.4 s, touch +10%)
    INTRO: 5.4, BARFRONT: 5.0,      // staged shots: the opening shot, the lux under the LAVA LOUNGE neon (s)
    DARK: 5,                        // a quiet getaway: seconds with the lux's lights off
  },

  /* ======================================================================= lifecycle */
  begin(H, free) {
    this.stop();
    this.H = H; this.active = true; this.run++;
    this.flags = {}; this.jobs = []; this.subs = []; this.sub = null; this._subGap = 9; this._subLast = null; this.hold = null; this.freeze = 0; this.shotS = null; this.safe = false; this.failing = false;
    this.cp = null; this.car = null; this.goal = null; this.barRes = null; this.houseRes = null; this.houseFails = 0; this.stars = 0; this.ex = []; this.props = []; this.loot = null; this.sp = null;
    this._objSig = ''; this._mk = ''; this._camFn = this._camFn || ((dt, c) => this._camApply(dt, c));
    this.lab = !!(H.opts && H.opts.lab);
    this.mod = { preUpdate: dt => this.pre(dt), update: dt => this.tick(dt) };
    (H.mods || (H.mods = [])).unshift(this.mod); // first: a staged shot swallows the input before HCrew reads it
    HMission.allowCrime = false; HMission.mode = 'story'; this.mode = 'story';
    if (this.lab) { this.startLab(); return; }
    if (!free) HWorld.dry = true; // one dry, clear night from the first shot to the split: the city, the bar's street and the villa's agree
    this.ui();
    this.light = null; // the alley bulb / neon spill for the staged shots (added now: no shader hitch later; not on 'low')
    if (H.q !== 'low') { this.light = new H.T.PointLight(0xffb070, 0, 16, 2); this.light.position.set(0, -50, 0); H.scene.add(this.light); }
    if (free) { this.toFree(); return; }
    this.startIntro();
  },
  startLab() { // the old placeholder: night, the hero and a car downtown
    const H = this.H, x = -105, z = 3.5;
    H.spawnPlayer(x + 3, z + 3, Math.PI / 2); H.setPlayerCar(H.makeCar('sports', x, z, Math.PI / 2));
    H.tod = 0; H.todTarget = null; H.applyTod(); HAI.maxTraffic = 8; HAI.patrols = 0; H.state = 'play';
  },
  stop() {
    const H = this.H;
    this.run++; this.jobs = []; this.subs = []; this.sub = null; this.hold = null; this.freeze = 0; this.safe = false; this.failing = false;
    this._unstash();
    if (H) {
      if (H.camOverride === this._camFn) H.camOverride = null;
      if (H.mods) H.mods = H.mods.filter(m => m !== this.mod);
      if (this.light && this.light.parent) this.light.parent.remove(this.light);
    }
    this.lendBack();
    this.light = null; this.shotS = null; this.mod = null; this.sp = null;
    this.dropExtras(); this.dropProps();
    if (H) H.pausable = false;
    if (typeof HWorld !== 'undefined' && HWorld.dry) { HWorld.dry = false; if (H && H.active && H.applyTod) H.applyTod(); } // free roam's own weather from here
    if (HHud.el) HHud.el.classList.remove('c2-cine');
    if (this.$ && this.$.root) this.$.root.remove();
    this.$ = null; this._objSig = ''; this._mk = '';
    const r = document.getElementById('hresults'); if (r && r.classList.contains('c2-res')) r.remove();
    if (typeof HMission !== 'undefined' && HMission.story === 'crew2') { HMission.route = null; HMission.goal = null; }
    this.active = false; this.H = null; this.car = null;
  },

  /* ======================================================================= helpers */
  at(sec, fn) { const j = { t: sec, fn, run: this.run }; this.jobs.push(j); return j; },
  sfx(name, o) { if (window.HAudio) { try { HAudio.sfx(name, o); } catch (e) {} } },
  music(track, k) { if (!window.HAudio) return; try { if (track !== undefined) HAudio.music(track); if (k !== undefined) HAudio.musicIntensity(k); } catch (e) {} },
  hasTrack(n) { return !!(window.HAudio && HAudio.tracks && HAudio.tracks.indexOf(n) >= 0); },
  member(id) { return window.HCrew && HCrew.active ? HCrew.member(id) : null; },
  rigOf(id) { const m = this.member(id); if (m) return m.p.rig; const e = this.ex.find(q => q.id === id); return e ? e.rig : null; },
  hasPose(n) { return !!(window.HModels && HModels.POSES && HModels.POSES.indexOf(n) >= 0); },
  pose(n, fb) { return this.hasPose(n) ? n : fb; },
  nameOf(id) { const k = this.IDS.indexOf(id) >= 0 ? 'cr_s_' + id : 'c2_n_' + id, s = t(k); return s && s !== k ? s : id; },
  inCrewCar() { const p = this.H.player; return !!(p && p.inCar && p.inCar === this.car); },
  spd(v) { return v ? Math.hypot(v.vx, v.vz) : 0; },
  money(n) { return '$' + Math.round(n || 0).toLocaleString('en-US'); },
  ltr(s) { return LANG === 'he' ? '⁦' + s + '⁩' : s; },
  cop(x, z, h) { try { return HAI.spawnPolice(HMission.ctx(), { at: { x, z, h } }); } catch (e) { console.error(e); return null; } },
  marker(x, z, col) {
    const k = x === null || x === undefined ? 'off' : x.toFixed(1) + ',' + z.toFixed(1) + ',' + (col || 0);
    if (k === this._mk) return; this._mk = k;
    if (k === 'off') this.H.setMarker(null); else this.H.setMarker(x, z, col);
  },
  helpFor(text, sec, step) {
    HHud.help(text);
    if (sec) this.at(sec, () => { if (step && this.step !== step) return; const el = HHud.$ && HHud.$.help; if (el && el.textContent === text) HHud.help(''); });
  },
  stageIn() { if (window.HCrew && HCrew.active) { HCrew.closeWheel(false); if (HCrew.focus && HCrew.focus.on) HCrew.setFocus(false); } },
  // a staged shot keeps its set clear: traffic within r metres of (x, z) leaves the world
  clearSet(x, z, r) { for (const v of HAI.traffic.slice()) if (Math.hypot(v.x - x, v.z - z) < r) { const i = HAI.traffic.indexOf(v); if (i >= 0) HAI.traffic.splice(i, 1); HVehicle.remove(v); } },
  holdCar(v, x, z, h) { this.hold = v ? { v, x: x === undefined ? v.x : x, z: z === undefined ? v.z : z, h: h === undefined ? v.h : h } : null; },
  grace(sec, step) { this.safe = true; this.at(sec, () => { if (this.step === step) this.safe = false; }); },
  checkpoint(name, quiet) { this.cp = name; if (!quiet) { HHud.toast(t('h_checkpoint'), '#ffd23f'); this.sfx('checkpoint'); } },
  totalShots() { const s = (this.barRes && this.barRes.shots) || {}; return (s.yoav || 0) + (s.hadar || 0) + (s.ido || 0); },

  /* ---------- the crew in the lux: Ido at the wheel (the player), Hadar in front, Yoav behind him; Nehorai + Dolev (five) ---------- */
  setupDrive(spot, five, kit) {
    const H = this.H;
    this.dropExtras();
    HCrew.setup(H, { members: { ido: { car: { x: spot.x, z: spot.z, h: spot.h, kind: 'lux' }, seat: 'driver' }, hadar: { car: 'ido', seat: 'passenger' }, yoav: { car: 'ido', seat: 'rearL' } }, active: 'ido' });
    HCrew.onSwitch = null; HCrew.canSwitch = null; HCrew.allow(null); HCrew.lock('c2_lock_car');
    this.car = H.car;
    if (this.car) { this.car.inp.handbrake = false; if (this.car.rig.setLights) this.car.rig.setLights(true); }
    for (const id of ['hadar', 'yoav']) { const m = this.member(id); if (m && m.p.rig.bag) m.p.rig.bag.visible = false; }
    if (kit) this.nightKit();
    if (five) this.makeExtras(!!kit);
    return this.car;
  },
  // the night kit for the house: dark everyday clothes (HModels outfit 'night'); Hadar's neck gaiter up. HCrew.setOutfit
  // dresses each of them wherever they are (in the car, on foot); setOutfit(id, null) is back to their own clothes
  nightKit() {
    if (!(window.HModels && HModels.CREW2) || !window.HCrew || !HCrew.active) return;
    for (const id of this.IDS) {
      if (!this.member(id)) continue;
      let rig = null; try { rig = this.H.makePerson(id, { outfit: 'night', masked: id === 'hadar' }); } catch (e) { console.error(e); }
      if (rig) HCrew.setOutfit(id, rig);
    }
  },
  dayClothes() { if (window.HCrew && HCrew.active) for (const id of this.IDS) HCrew.setOutfit(id, null); },
  // Nehorai and Dolev: rigs of our own (the bar builds and frees its own pair), riding in the lux (HCrew.ride) behind the
  // passenger and on the middle seat (a running joke). night: the house kit; day: the photo (Dolev in flip-flops)
  makeExtras(night) {
    this.dropExtras();
    for (const [id, seat] of [['nehorai', 'rearR'], ['dolev', 'mid']]) {
      const rig = this.exRig(id, night); if (!rig) continue;
      const e = { id, rig, seat, ride: null, pose: 'idle', pk: 1, ph: id === 'dolev' ? 1.3 : 2.6 };
      this.ex.push(e);
      if (this.car) this.seatEx(e, this.car, seat);
    }
  },
  exRig(id, night) {
    const H = this.H, known = !!(window.HModels && HModels.CREW2); let rig = null;
    try { rig = known ? H.makePerson(id, night ? { masked: true } : id === 'dolev' ? { shoes: 'flip' } : {}) : H.makePerson('civ', { seed: id === 'dolev' ? 61 : 47 }); } catch (e) { console.error(e); }
    if (rig && rig.backpack) rig.backpack.visible = !!night;
    return rig;
  },
  seatEx(e, car, seat) { e.seat = seat || e.seat; e.ride = window.HCrew && HCrew.active ? HCrew.ride(e.rig, car, e.seat) : null; },
  standEx(e, x, z, h) {
    const H = this.H, g = e.rig.group;
    if (e.ride && window.HCrew) HCrew.unride(e.rig, x, z, h); e.ride = null;
    if (g.parent !== H.scene) H.scene.add(g);
    g.position.set(x, HX.groundY(x, z), z); g.rotation.set(0, h, 0); g.visible = true;
    if (e.rig.shadow) e.rig.shadow.visible = true;
  },
  // the standing ones (HCrew poses the riders; an interior poses the rigs it was given)
  exTick() {
    const H = this.H; if (H.state === 'interior') return;
    for (const e of this.ex) {
      if (e.ride && e.ride.car) continue;
      const rig = e.rig; if (rig.group.parent === H.scene) { try { rig.setPose(e.pose, H.time + e.ph, e.pk); } catch (er) {} }
    }
  },
  dropExtras() {
    for (const e of this.ex || []) {
      const rig = e.rig; if (!rig) continue;
      if (e.ride && e.ride.car && window.HCrew && HCrew.active) HCrew.unride(rig);
      if (rig.group.parent) rig.group.parent.remove(rig.group);
      try { if (rig.mesh && rig.mesh.skeleton && !rig._skDisposed) { rig._skDisposed = true; rig.mesh.skeleton.dispose(); } if (rig.dispose && rig.kind && rig.kind !== 'civ') rig.dispose(); } catch (er) {}
    }
    this.ex = [];
  },
  dropProps() { // the split's crate, stacks and lane dressing: detached and freed (not HModels' shared cash geometry / material)
    for (const o of this.props || []) {
      if (o.parent) o.parent.remove(o);
      o.traverse(m => { if (!m.isMesh || m.userData.shared) return; if (m.geometry) m.geometry.dispose(); for (const q of [].concat(m.material || [])) q.dispose(); });
    }
    this.props = []; this.loot = null;
  },

  /* ---------- GPS + objectives ---------- */
  updateRoute(pos) { const G = this.goal; if (!G) { HMission.route = null; return; } HMission.route = HMission.computeRoute(pos.x, pos.z, G.x, G.z) || [{ x: pos.x, z: pos.z }, G]; },
  setObj(key, cur) {
    const sig = key + '|' + (cur || '') + '|' + LANG;
    if (sig === this._objSig) return; this._objSig = sig;
    const i = this.OBJ.indexOf(key), lines = [];
    for (let k = Math.max(0, i - 1); k < Math.min(this.OBJ.length, i + 3); k++) lines.push({ t: k === i && cur ? t(cur) : t('c2_o_' + this.OBJ[k]), done: k < i, cur: k === i });
    HHud.setObjective(t('c2_title'), lines);
  },

  /* ---------- staged shots (Heist.camOverride, function form: a slow dolly between two poses) ---------- */
  shot(o) { this.stageIn(); this.shotS = Object.assign({ t: 0, dur: 4, fov: 50 }, o); this.H.camOverride = this._camFn; this.cine(true); },
  lendBack() { const L = this._icam; if (!L) return; this._icam = null; L.I.camera = L.base; if (L.nb) L.I.noSticks = L.nb; else delete L.I.noSticks; },
  cine(on) { if (HHud.el) HHud.el.classList.toggle('c2-cine', !!on); },
  endShot(snap) {
    const H = this.H; this.shotS = null; this.cine(false);
    this.lendBack();
    if (H && H.camOverride === this._camFn) H.camOverride = null;
    if (snap && window.HCrew && HCrew.active) HCrew.snapCam();
  },
  _camApply(dt, c) {
    const s = this.shotS, H = this.H; if (!s) return;
    s.t += H.realDt || dt;
    const u = HX.clamp(s.t / s.dur, 0, 1), e = u * u * (3 - 2 * u);
    const f = s.from, g = s.to || s.from, A = s.look, B = s.look2 || s.look;
    c.position.set(f.x + (g.x - f.x) * e, f.y + (g.y - f.y) * e, f.z + (g.z - f.z) * e);
    c.fov = s.fov + ((s.fov2 || s.fov) - s.fov) * e; c.updateProjectionMatrix();
    c.lookAt(A.x + (B.x - A.x) * e, A.y + (B.y - A.y) * e, A.z + (B.z - A.z) * e);
    H.cam.x = c.position.x; H.cam.y = c.position.y; H.cam.z = c.position.z;
  },

  /* ---------- named subtitles with the portrait (in-engine dialogue) ---------- */
  say(id, key, delay, fn, vars) { this.subs.push({ id, key, delay: delay || 0, fn, vars }); },
  subClear() { this.subs = []; this.sub = null; this._subGap = 9; this._subLast = null; if (this.$) this.$.sub.classList.remove('on'); },
  // on screen long enough to read on a phone: ~14 characters a second after a 1.3 s glance, never under 2.4 s (+10% on touch)
  subDur(txt) { const n = String(txt || '').replace(/[\u2066-\u2069]/g, '').length; return Math.max(2.4, this.C.SUB_T0 + n * this.C.SUB_CH) * (Input.touchMode ? 1.1 : 1); },
  subTick(rdt) {
    if (!this.$) return;
    if (this.sub) { this.sub.t += rdt; if (this.sub.t >= this.sub.dur) { this.sub = null; this.$.sub.classList.remove('on'); this._subGap = 0; } return; }
    const q = this.subs[0]; if (!q) return;
    this._subGap += rdt;
    if (this._subGap < (q.id === this._subLast ? 0.25 : 0.45)) return; // a new speaker: a beat longer, so the eye sees the change
    if (q.delay > 0) { q.delay -= rdt; return; }
    this.subs.shift(); this._subLast = q.id;
    if (q.when && !q.when()) { this._subGap = 9; return; } // a line about a moment that has passed (Ido is back at the wheel): dropped
    const txt = t(q.key, q.vars) || '', $ = this.$, f = this.FACE[q.id] || this.FACE.ido;
    $.sub.style.setProperty('--ac', this.ACC[q.id] || '#fff');
    $.subF.style.backgroundImage = `url(assets/${f[0]}.jpg)`; $.subF.style.backgroundSize = (f[2] * 100) + '% 100%'; $.subF.style.backgroundPosition = (f[2] > 1 ? f[1] / (f[2] - 1) * 100 : 0) + '% 0%';
    $.subN.textContent = this.nameOf(q.id); $.subT.textContent = txt;
    $.sub.classList.add('on');
    this.sub = { t: 0, dur: this.subDur(txt) };
    if (q.fn) { try { q.fn(); } catch (e) { console.error(e); } }
  },

  /* ======================================================================= the frame */
  pre() { // mods.preUpdate: a staged shot swallows the player's input (Space / E / F / Enter / a tap on Skip skip it)
    if (!this.active || this.freeze !== 1) { this._skipReq = false; return; }
    const P = Input.pressed;
    if ((this._skipReq || P.has('Space') || P.has('KeyE') || P.has('KeyF') || P.has('Enter') || P.has('NumpadEnter') || P.has('touchSpecial')) && this.skippable()) {
      for (const k of ['Space', 'KeyE', 'KeyF', 'Enter', 'NumpadEnter', 'touchSpecial']) P.delete(k); // (spent: not the car's door once the shot is over)
      this.skipShot();
    }
    this._skipReq = false;
    if (!this.active || this.freeze !== 1) return;
    const st = this._st = [];
    for (const k of this.KEYS) { if (Input.keys.has(k)) { st.push(k); Input.keys.delete(k); } Input.pressed.delete(k); }
    if (Input.sticks && Input.sticks.move) { this._stm = Input.sticks.move; Input.sticks.move = null; }
  },
  // a staged shot can be skipped once it has played a moment (the key that started it is not a skip): the opening shot,
  // the lux under the LAVA LOUNGE neon, the villa's establishing shot (their closing job runs now, with any earlier one),
  // and the split in the lane (straight to the cheer and the results)
  skippable() {
    if (this.step === 'split' && this.sp) return !this.sp.end && this.sp.t > 0.8;
    const j = this._skip; return !!(j && j.run === this.run && this.jobs.indexOf(j) >= 0 && this.shotS && this.shotS.t > 0.4);
  },
  skipShot() {
    const S = this.sp;
    if (this.step === 'split' && S) {
      if (S.end) return;
      this.subClear(); if (S.deal < 0 && this.loot && this.loot.piles.length) S.deal = S.t; // (the stacks still go round)
      S.slap = S.t + 0.25; return;
    }
    const end = this._skip; this._skip = null;
    if (!end || end.run !== this.run || this.jobs.indexOf(end) < 0) return;
    this.subClear(); // (the shot's lines; the closing job queues the drive's own)
    const due = this.jobs.filter(j => j.run === this.run && j.t <= end.t).sort((a, b) => a.t - b.t);
    this.jobs = this.jobs.filter(j => due.indexOf(j) < 0);
    for (const j of due) { if (!this.active || j.run !== this.run) break; try { j.fn(); } catch (e) { console.error(e); } }
  },
  _unstash() {
    if (this._st) { for (const k of this._st) Input.keys.add(k); this._st = null; }
    if (this._stm) { if (Input.sticks && !Input.sticks.move) Input.sticks.move = this._stm; this._stm = null; }
  },
  tick(dt) { // mods.update (every simulated frame, any state): the job clock, holds, the two extra riders, subtitles
    if (!this.active) return;
    const H = this.H, rdt = H.realDt || dt;
    this._unstash();
    if (this.jobs.length) {
      const due = [];
      for (let i = this.jobs.length - 1; i >= 0; i--) { const j = this.jobs[i]; j.t -= rdt; if (j.t <= 0) { this.jobs.splice(i, 1); due.push(j); } }
      for (let i = due.length - 1; i >= 0; i--) { const j = due[i]; if (j.run === this.run && this.active) { try { j.fn(); } catch (e) { console.error(e); } } }
    }
    if (!this.active) return;
    const hd = this.hold;
    if (hd && hd.v && H.state === 'play') {
      const v = hd.v, k = 1 - Math.exp(-7 * dt);
      v.x += (hd.x - v.x) * k; v.z += (hd.z - v.z) * k; v.h += HX.wrapAngle(hd.h - v.h) * k;
      v.vx = v.vz = 0; v.vF = v.vR = 0; v.w = 0; v.inp.throttle = 0; v.inp.handbrake = true;
      HVehicle.sync(v, 0);
    }
    if (this.freeze && H.state === 'play') HHud.prompt();
    if (this.$ && this.$.skip) { const on = this.freeze === 1 && this.skippable(); if (this.$.skip.hidden === on) this.$.skip.hidden = !on; }
    if (this.ex.length) this.exTick();
    if (this.step === 'split' && this.sp && !H.paused) this.splitTick(rdt);
    this.subTick(rdt);
  },

  // HMission.update -> here (street 'play' only)
  update(dt) {
    if (!this.active || this.lab || this.mode !== 'story') return;
    const H = this.H, p = H.player; if (!p) return;
    const pos = p.inCar || p;
    this.routeT -= dt; if (this.routeT <= 0) { this.routeT = 0.6; this.updateRoute(pos); }
    const riding = ['toBar', 'toVilla', 'chase', 'toAlley'].indexOf(this.step) >= 0;
    if (riding && this.car && !this.failing && (this.car.wrecked || !this.car.rig.group.parent) && p.inCar !== this.car) { this.fail('wasted'); return; }
    const W = HWorld.crew2;
    switch (this.step) {
      case 'toBar': this.driveTo('bar', W.bar.park, () => this.arriveBar()); break;
      case 'toVilla': this.driveTo('villa', W.villa.park, () => this.arriveVilla()); break;
      case 'chase':
        if (!this.inCrewCar()) this.backToCar('alley'); else { this.setObj('alley', 'c2_o_lose'); this.marker(null); }
        if (HAI.wanted === 0 && HAI.lockWanted === 0) this.evaded();
        break;
      case 'toAlley': this.driveTo('alley', W.alley.park, () => this.splitScene()); break;
    }
  },
  backToCar(key) { this.setObj(key, 'c2_o_car'); if (this.car && this.car.rig.group.parent) this.marker(this.car.x, this.car.z, 0x4da3ff); },
  driveTo(key, spot, arrive) {
    const H = this.H, p = H.player, C = this.C;
    if (!this.inCrewCar()) { this.backToCar(key); return; }
    this.setObj(key); this.marker(spot.x, spot.z);
    const v = p.inCar, d = Math.hypot(v.x - spot.x, v.z - spot.z);
    if (d < C.ARRIVE_R) {
      if (v.wrecked) { if (!this.flags.burnMsg) { this.flags.burnMsg = true; HHud.toast(t('c2_burn'), '#ff9a8a'); } return; }
      if (this.spd(v) < C.ARRIVE_SPD) arrive();
      else if (!this.flags['slow' + key]) { this.flags['slow' + key] = true; HHud.toast(t('c2_slow'), '#ffd23f'); }
    }
  },
  setStep(s) {
    const W = HWorld.crew2; this.step = s; this.routeT = 0;
    if (s === 'toBar') { this.goal = W.bar.park; this.setObj('bar'); HCrew.lock('c2_lock_car'); }
    else if (s === 'toVilla') { this.goal = W.villa.park; this.setObj('villa'); HCrew.lock('c2_lock_car'); }
    else if (s === 'chase') { this.goal = null; HMission.route = null; this.marker(null); this.setObj('alley', 'c2_o_lose'); HCrew.lock('c2_lock_job'); }
    else if (s === 'toAlley') { this.goal = W.alley.park; this.setObj('alley'); HCrew.lock('c2_lock_car'); }
    else { this.goal = null; HMission.route = null; }
  },

  /* ======================================================================= 1: the night drive to the LAVA LOUNGE */
  startIntro() {
    const H = this.H, s = HWorld.crew2.start;
    HAI.maxTraffic = 10; HAI.patrols = 0;
    this.setupDrive(s, false);
    H.tod = 0; H.todTarget = null; H.applyTod();
    H.state = 'play'; this.step = 'intro'; this.freeze = 1; this.holdCar(this.car, s.x, s.z, s.h); this.clearSet(s.x, s.z, 30);
    this.music('free', 0);
    // low on the road ahead of the lux, slowly rising: the car, the street lamps, the night
    const fx = Math.sin(s.h), fz = Math.cos(s.h), rx = -Math.cos(s.h), rz = Math.sin(s.h);
    const P = (f, r, y) => ({ x: s.x + fx * f - rx * r, y, z: s.z + fz * f - rz * r });
    this.shot({ from: P(8.5, 3.2, 0.9), to: P(6.0, 2.3, 1.5), look: P(0, 0, 0.9), look2: P(-1, 0, 1.1), dur: this.C.INTRO, fov: 44, fov2: 41 });
    this.at(0.5, () => { HHud.banner(t('c2_title'), t('c2_titleSub'), '', 3.4); this.sfx('whoosh'); });
    this.say('ido', 'c2_l_i1', 0.9); this.say('hadar', 'c2_l_i2');
    this._skip = this.at(this.C.INTRO, () => { // (Space / E / tap / the Skip button: skipShot() runs it now)
      this.endShot(true); this.freeze = 0; this.hold = null;
      if (this.car) this.car.inp.handbrake = false;
      this.setStep('toBar');
      this.helpFor(t(Input.touchMode ? 'c2_helpTouch' : 'c2_helpKeys'), 8);
      this.say('yoav', 'c2_l_i3', 1.5); this.say('hadar', 'c2_l_i4', 4); this.say('ido', 'c2_l_i5');
    });
  },
  arriveBar() {
    const W = HWorld.crew2, car = this.car;
    this.setStep('barIn'); this.marker(null); HHud.help(''); this.subClear();
    this.stageIn(); this.freeze = 1; this.holdCar(car, W.bar.park.x, W.bar.park.z, W.bar.park.h);
    HHud.fade(1, 0.55);
    this.at(0.65, () => this.openBar());
  },
  openBar() {
    const H = this.H;
    this.step = 'bar'; this.freeze = 0; this.hold = null; this._objSig = '';
    HCrew.lock('c2_lock_car'); HCrew.closeWheel(false);
    const members = this.IDS.map(id => { const m = this.member(id); return m ? { id, rig: m.p.rig } : null; }).filter(Boolean);
    let ok = false;
    if (window.HBar) { try { ok = HBar.open(H, { members, active: 'ido', onDone: r => this.afterBar(r) }); } catch (e) { console.error(e); ok = false; } }
    if (!ok) { this.afterBar({ shots: { ido: 0, hadar: 0, yoav: 0 }, buzz: 0, buzzBy: {}, water: {}, dice: 'skip', cut: 0.5, rounds: [], time: 0, done: true }); return; }
    this.setObj('lounge'); // at the door: the drive is ticked off (the bar sets its own list once you are inside)
    HHud.fade(0, 0.6);
  },
  afterBar(r) {
    if (!this.active || this.step !== 'bar') return;
    this.barRes = r || { shots: {}, buzz: 0, buzzBy: {}, dice: 'skip', cut: 0.5 };
    this.step = 'barOut'; HHud.fade(1, 0);
    this.at(0, () => this.startVillaDrive(false)); // after HBar.close() (right after this returns): everyone back in the street
  },

  /* ======================================================================= 2: five in the lux to Sami Crypto's villa */
  startVillaDrive(restored) {
    const H = this.H, W = HWorld.crew2, s = W.bar.park;
    if (window.HBar && HBar.active) HBar.close();
    HHud.fade(1, 0);
    H.state = 'play'; H.interior = null;
    this.setupDrive(s, true);
    if (!restored) this.checkpoint('bar');
    HAI.maxTraffic = 10;
    this.step = 'villaStage'; this.freeze = 1; this.holdCar(this.car, s.x, s.z, s.h); this.clearSet(s.x, s.z, 30);
    // from across the street: the lux at the kerb, the LAVA LOUNGE neon behind it
    const d = W.bar.door;
    this.shot({ from: { x: s.x + 7.5, y: 1.25, z: s.z + 10.5 }, to: { x: s.x + 5.2, y: 1.6, z: s.z + 9.2 }, look: { x: d.x, y: 2.6, z: d.z - 0.5 }, look2: { x: s.x + 0.5, y: 1.1, z: s.z }, dur: this.C.BARFRONT, fov: 46 });
    if (this.light) { this.light.color.set(0xff6a3a); this.light.intensity = 1.6; this.light.distance = 14; this.light.position.set(d.x, 3.6, d.z + 1.2); }
    this.music('drive', 0);
    HHud.fade(0, 0.7);
    this.say('dolev', 'c2_v1', 0.5); this.say('nehorai', 'c2_v2');
    this._skip = this.at(this.C.BARFRONT, () => { // (skippable: skipShot)
      if (this.light) this.light.intensity = 0;
      this.endShot(true); this.freeze = 0; this.hold = null; if (this.car) this.car.inp.handbrake = false;
      this.setStep('toVilla');
      this.helpFor(t(Input.touchMode ? 'c2_helpTouch' : 'c2_helpKeys'), 6);
      this.villaBanter();
    });
  },
  villaBanter() {
    const s = (this.barRes && this.barRes.shots) || {}, drank = this.totalShots() > 0;
    if (drank) { // the player drank: the driver is still Ido, and he says so
      const h = (s.hadar || 0) > 0;
      this.say(h ? 'hadar' : 'yoav', h ? 'c2_v3h' : 'c2_v3y', 2.5);
      this.say('ido', (s.ido || 0) > 0 ? 'c2_v4b' : 'c2_v4a'); this.say('yoav', 'c2_v5');
    }
    // the plan first (a short drive: the player may get there before the rest), then why Sami, then the jokes
    this.say('yoav', 'c2_v10', drank ? 1.5 : 2.5); this.say('ido', 'c2_v11');
    this.say('dolev', 'c2_v7', 2); this.say('nehorai', 'c2_v8'); this.say('hadar', 'c2_v9');
    this.say('nehorai', 'c2_v6', 2); this.say('dolev', 'c2_v12', 2.5); this.say('hadar', 'c2_v13');
  },
  arriveVilla() {
    const W = HWorld.crew2;
    this.setStep('villaIn'); this.marker(null); HHud.help(''); this.subClear();
    this.stageIn(); this.freeze = 1; this.holdCar(this.car, W.villa.park.x, W.villa.park.z, W.villa.park.h);
    HHud.fade(1, 0.6);
    this.at(0.7, () => this.openHouse());
  },

  /* ======================================================================= 3: the house job */
  openHouse() {
    const H = this.H;
    this.checkpoint('villa', true);
    this.step = 'house'; this.freeze = 0; this.hold = null; this._objSig = '';
    if (!this.flags.kit) { this.flags.kit = true; this.nightKit(); this.makeExtras(true); }
    HCrew.lock('c2_lock_job'); HCrew.closeWheel(false);
    const rig = id => this.rigOf(id), r = this.barRes || {}, by = r.buzzBy || {};
    const buzz = by.hadar !== undefined ? by.hadar : (r.buzz || 0);
    const inside = ['hadar', 'dolev', 'nehorai'].map(id => ({ id, rig: rig(id) })).filter(q => q.rig);
    const crew = { inside, overwatch: rig('yoav') ? { id: 'yoav', rig: rig('yoav') } : undefined, driver: rig('ido') ? { id: 'ido', rig: rig('ido') } : 'ido' };
    let ok = false;
    if (window.HHouse) {
      try { ok = HHouse.open(H, { crew, active: 'hadar', buzz, onLoud: () => { this.flags.loudSeen = true; }, onDone: res => this.afterHouse(res), onCaught: () => { this.houseFails++; return false; } }); } catch (e) { console.error(e); ok = false; }
    }
    if (!ok) { this.afterHouse({ value: this.C.FALLBACK_TAKE, items: [], safe: false, loud: false, spotted: false, time: 0, stealth: 1, retries: 0, by: {}, phone: false }); return; }
    HHud.fade(0, 0.8);
    this.establish();
  },
  // the city's villa point fades into HHouse's street: a short establishing shot there first (same night, the lux at the
  // kerb across from the villa, lights off), under the house's own title. The house owns the camera in its scene, so we
  // lend its interior.camera our dolly for the shot and hand it back (endShot)
  establish() {
    const H = this.H, I = H.interior; if (!I || typeof I.camera !== 'function' || !window.HHouse || !HHouse.active) return;
    const base = I.camera, nb = I.noSticks, C = HHouse.CAR || { x: -6.5, z: 16.2 }, step = this.step;
    this._icam = { I, base, nb };
    const on = () => !!(this.shotS && this._icam && this._icam.I === I);
    I.camera = (dt, c, m) => { if (on()) this._camApply(dt, c); else base(dt, c, m); };
    I.noSticks = () => on() || !!(nb && nb.call(I)); // no touch sticks / buttons over the shot
    this.freeze = 1;
    // from the far kerb, low, past the lux's tail toward the villa's lit front; easing in toward the gate
    this.shot({ from: { x: C.x + 15.5, y: 1.2, z: C.z + 8.2 }, to: { x: C.x + 13.2, y: 1.65, z: C.z + 6.4 }, look: { x: C.x + 4.5, y: 3.4, z: C.z - 15 },
      look2: { x: C.x + 3.5, y: 2.1, z: C.z - 9 }, dur: this.C.EST, fov: 47, fov2: 43 });
    this._skip = this.at(this.C.EST, () => { if (this.step !== step || !this._icam) return; this.endShot(false); this.freeze = 0; }); // (skippable)
  },
  afterHouse(r) {
    if (!this.active || this.step !== 'house') return;
    this.houseRes = r || { value: 0, loud: false, stealth: 1 };
    this.step = 'houseOut'; HHud.fade(1, 0);
    this.at(0, () => this.startGetaway(false));
  },

  /* ======================================================================= 4: the getaway */
  startGetaway(restored) {
    const H = this.H, W = HWorld.crew2, s = W.villa.park, r = this.houseRes || { value: 0 };
    if (window.HHouse && HHouse.active) HHouse.close();
    if (window.HAudio) { try { HAudio.ambience(0, { crowd: 0, suburb: 0 }); if (HAudio.muffle) HAudio.muffle(0); } catch (e) {} }
    HHud.fade(1, 0);
    H.state = 'play'; H.interior = null;
    if (restored || !this.car || this.car.wrecked || !this.car.rig.group.parent) { this.setupDrive(s, true, true); this.flags.kit = true; }
    else {
      HCrew.lock('c2_lock_car');
      if (HCrew.curId !== 'ido') HCrew.switchTo('ido', { force: true, instant: true });
      HCrew.teleport('ido', s.x, s.z, s.h);
      for (const e of this.ex) this.seatEx(e, this.car, e.seat);
      HCrew.snapCam();
    }
    for (const e of this.ex) if (e.rig.setLoad) e.rig.setLoad(1);
    HMission.money = r.value || 0; HHud.resetMoney(HMission.money);
    if (!restored) this.checkpoint('getaway');
    this.freeze = 0; this.hold = null; if (this.car) this.car.inp.handbrake = false;
    const loud = !!r.loud && this.cp !== 'clear';
    HAI.reset(); HAI.maxTraffic = 12; HAI.patrols = 0;
    if (loud) {
      this.stars = r.phone ? this.C.STARS_PHONE : this.C.STARS;
      HAI.lockWanted = this.stars; HAI.setWanted(this.stars, 'heist');
      const fx = Math.sin(s.h), fz = Math.cos(s.h), rx = -Math.cos(s.h), rz = Math.sin(s.h);
      this.cop(s.x - fx * 55, s.z - fz * 55, s.h); this.cop(s.x - fx * 75 + rx * 3.5, s.z - fz * 75 + rz * 3.5, s.h);
      this.setStep('chase');
      this.grace(this.C.GRACE, 'chase');
      this.at(this.C.LOCK_T, () => { if (this.step === 'chase') HAI.lockWanted = 0; });
      HHud.banner(t('h_wanted'), '', 'busted', 2.2);
      this.music('drive', 3);
      this.helpFor(t('c2_helpChase'), 8, 'chase');
      this.say('yoav', 'c2_g_l1', restored ? 0.8 : 0.3); this.say('ido', 'c2_g_l2'); this.say('dolev', 'c2_g_l3'); this.say('nehorai', 'c2_g_l4', 3);
    } else {
      this.setStep('toAlley');
      this.music('free', 0);
      // a quiet exit: lights off to the end of Sami's street, then on (Ido's "engine running, lights off")
      const car = this.car; if (car && car.rig.setLights) { car.rig.setLights(false); this.at(this.C.DARK, () => { if (this.car === car && car.rig.setLights && car.rig.group.parent) { car.rig.setLights(true); this.sfx('lockTick', { vol: 0.4 }); } }); }
      const empty = !(r.value > 0); // (a job can end with an empty bag: no talk of cash then)
      this.say('ido', 'c2_g_q1', 1.2); this.say('dolev', empty ? 'c2_g_q2e' : 'c2_g_q2', 2); this.say('yoav', empty ? 'c2_g_q3e' : 'c2_g_q3', 2);
    }
    HHud.fade(0, 0.8);
  },
  evaded() {
    if (this.step !== 'chase') return;
    this.checkpoint('clear', true);
    this.setStep('toAlley');
    this.music('free', 1);
    this.say('ido', 'c2_g_e1', 1); this.say('yoav', 'c2_g_e2');
  },

  /* ======================================================================= 5: the split in the alley behind the bar */
  splitScene() {
    const H = this.H, A = HWorld.crew2.alley, car = this.car;
    this.setStep('splitIn'); this.marker(null); HHud.help(''); this.subClear();
    this.stageIn(); this.freeze = 1; this.safe = true; this.holdCar(car, A.park.x, A.park.z, A.park.h);
    HMission.stats.time = H.time - HMission.stats.t0;
    HHud.fade(1, 0.5);
    this.at(0.55, () => {
      this.step = 'split'; this.hold = null;
      HAI.lockWanted = 0; HAI.setWanted(0); for (const c of HAI.police) c.ai.retire = true;
      this.clearSet(A.park.x, A.park.z, 24);
      if (car) { car.x = A.park.x; car.z = A.park.z; car.h = A.park.h; car.vx = car.vz = 0; car.vF = car.vR = 0; car.w = 0; car.inp.throttle = 0; car.inp.handbrake = true; HVehicle.sync(car, 0); }
      const sp = this.splitStaging();
      // back in their own clothes (they changed in the car; the black bags are in the trunk): the five as in the bar
      for (const id of this.IDS) { const q = sp.pos[id]; HCrew.unseat(id, q.x, q.z, q.h); HCrew.setPose(id, 'idle'); }
      this.dayClothes();
      this.dropExtras();
      for (const id of this.EX) { const rig = this.exRig(id, false); if (!rig) continue; const e = { id, rig, seat: null, ride: null, pose: 'idle', pk: 1, ph: id === 'dolev' ? 1.3 : 2.6 }; this.ex.push(e); const q = sp.pos[id]; this.standEx(e, q.x, q.z, q.h); }
      this.buildLoot(sp);
      if (this.light) { const b = sp.bulb; this.light.color.set(0xffb878); this.light.intensity = 2.6; this.light.distance = 11; this.light.position.set(b.x, b.y - 0.15, b.z - 0.35); }
      this.shot(sp.shot);
      H.state = 'done'; H.pausable = true; // the street holds still while they talk (no traffic, no turning toward the player); Esc still pauses
      HHud.setObjective(t('c2_title'), [{ t: t('c2_o_split'), cur: true }]); this._objSig = '';
      // the bar's music through the wall
      if (this.hasTrack('lounge')) { this.music('lounge', 0); try { if (HAudio.muffle) HAudio.muffle(0.85, 0.05); } catch (e) {} } else this.music(null);
      HHud.fade(0, 0.9);
      this.sp = { t: 0, st: sp, deal: -1, slap: 0, end: false };
      const r = this.houseRes || {}, dice = (this.barRes && this.barRes.dice) || 'skip', key = dice === 'win' ? 'win' : dice === 'lose' ? 'lose' : 'skip';
      const a = key === 'lose' ? 'dolev' : 'nehorai', b = key === 'skip' ? 'dolev' : 'hadar';
      this.say('yoav', 'c2_s1', 0.8, () => this.spPose('yoav', 'talk'));
      if (!(r.value > 0)) { // empty-handed (a loud job that ended with nothing in the bags): nothing to deal, no dice talk
        this.say('hadar', 'c2_s0', 0, () => this.spPose('hadar', 'talk'));
        this.say('nehorai', 'c2_s0b', 0.4, () => { this.spPose('nehorai', 'talk'); if (this.step === 'split') this.shot(sp.shotB); });
        this.say('dolev', 'c2_s0c', 0, () => this.spPose('dolev', 'laugh'));
        this.say('nehorai', 'c2_s0d', 0.3, () => this.spPose('nehorai', 'talk'));
        this.say('dolev', 'c2_s4', 0.3, () => { this.spPose('dolev', 'talk'); if (this.step === 'split') this.shot(sp.shotC); });
        this.say('ido', 'c2_s5', 0, () => { this.spPose('ido', 'talk'); this.sp.slap = this.sp.t + 1.6; });
        return;
      }
      this.say('hadar', 'c2_s2', 0, () => { this.spPose('hadar', 'talk'); this.sp.deal = this.sp.t; this.sfx('cash'); }, { v: this.ltr(this.money(r.value || 0)) });
      // the dice talk and the envelope: closer, on Nehorai and Dolev over the crate; then wide again for Ido's punchline
      this.say(a, 'c2_s_' + key, 0.4, () => { this.spPose(a, 'talk'); if (this.step === 'split') this.shot(sp.shotB); });
      this.say(b, 'c2_s_' + key + '2', 0, () => this.spPose(b, 'laugh'));
      this.say('nehorai', 'c2_s3', 0.3, () => this.spPose('nehorai', 'talk'));
      this.say('dolev', 'c2_s4', 0.3, () => { this.spPose('dolev', 'talk'); if (this.step === 'split') this.shot(sp.shotC); });
      this.say('ido', 'c2_s5', 0, () => { this.spPose('ido', 'talk'); this.sp.slap = this.sp.t + 1.6; });
    });
  },
  // the five in a U round the crate under the bar's back door, open toward the camera: Nehorai and Dolev at the far side
  // facing us, Hadar and Yoav at the sides, Ido nearest; the camera from the dark end of the lane, the street lamp and the
  // lux at its mouth behind them
  splitStaging() {
    const A = HWorld.crew2.alley, c = A.spot, m = { x: c.x + 0.55, z: c.z };
    const P = (dx, dz) => ({ x: c.x + dx, z: c.z + dz });
    const pos = { nehorai: P(1.85, 0.62), dolev: P(1.85, -0.62), hadar: P(0.55, -1.32), yoav: P(0.45, 1.32), ido: P(-0.55, 0.95) };
    for (const id in pos) { const q = pos[id]; q.h = Math.atan2(m.x - q.x, m.z - q.z); }
    pos.ido.h += 0.35; // a little open to the camera
    return { c: m, pos, bulb: { x: c.x - 0.9, y: 2.75, z: c.z + 1.93 },
      shot: { from: { x: c.x - 7.2, y: 1.45, z: c.z - 0.75 }, to: { x: c.x - 4.6, y: 1.55, z: c.z - 0.35 }, look: { x: c.x + 1.2, y: 1.2, z: c.z + 0.1 }, look2: { x: c.x + 1.0, y: 1.3, z: c.z }, dur: 14, fov: 42, fov2: 37 },
      // a two-shot of Nehorai and Dolev past Hadar's shoulder, creeping in
      shotB: { from: { x: c.x - 1.2, y: 1.6, z: c.z - 1.3 }, to: { x: c.x - 0.9, y: 1.57, z: c.z - 1.12 }, look: { x: c.x + 1.85, y: 1.47, z: c.z + 0.02 }, dur: 12, fov: 44, fov2: 40 },
      // wide and a little higher from the lane's dark end: all five, the bulb, the lux at the mouth of the lane
      shotC: { from: { x: c.x - 5.4, y: 2.05, z: c.z + 0.55 }, to: { x: c.x - 4.7, y: 1.9, z: c.z + 0.35 }, look: { x: c.x + 0.7, y: 1.15, z: c.z }, dur: 10, fov: 44, fov2: 41 } };
  },
  // a little life in the lane (only while the scene plays): the bar's back door with its caged bulb, a dumpster, empties
  alleyDressing(g, sp) {
    const H = this.H, T = H.T, c = HWorld.crew2.alley.spot, gy = HX.groundY(c.x, c.z), M = (col, o) => new T.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.75 }, o || {}));
    const add = (geo, mat, x, y, z, ry) => { const o = new T.Mesh(geo, mat); o.position.set(x - sp.c.x, y, z - sp.c.z); if (ry) o.rotation.y = ry; g.add(o); return o; };
    const b = sp.bulb, wz = c.z + 2.0; // the lane's north wall (the bar's back) is at z = c.z + 2
    add(new T.BoxGeometry(1.05, 2.15, 0.08), M(0x4a1c1c, { metalness: 0.3, roughness: 0.55 }), b.x, 1.075, wz - 0.04);
    add(new T.BoxGeometry(1.25, 0.1, 0.12), M(0x2a2624), b.x, 2.2, wz - 0.06);
    add(new T.BoxGeometry(0.16, 0.22, 0.14), new T.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false }), b.x, b.y, wz - 0.09);
    add(new T.BoxGeometry(0.2, 0.26, 0.17), M(0x1a1a1a, { wireframe: true }), b.x, b.y, wz - 0.1);
    add(new T.BoxGeometry(1.7, 1.05, 1.0), M(0x2f5a3a, { roughness: 0.6, metalness: 0.35 }), c.x - 3.4, 0.55, c.z - 1.45); // dumpster
    add(new T.BoxGeometry(1.78, 0.08, 1.08), M(0x23402b, { roughness: 0.5, metalness: 0.3 }), c.x - 3.4, 1.11, c.z - 1.45);
    const crateM = M(0x8a2a22, { roughness: 0.7 });
    for (const [dx, y, dz, r] of [[-2.2, 0.17, 1.6, 0.1], [-2.15, 0.5, 1.62, -0.06], [-1.6, 0.17, 1.66, 0.3]]) add(new T.BoxGeometry(0.55, 0.32, 0.38), crateM, c.x + dx, y, c.z + dz, r);
    add(new T.CylinderGeometry(0.05, 0.05, 6, 8), M(0x55585c, { metalness: 0.6, roughness: 0.4 }), c.x + 1.3, 3, wz - 0.07);
    g.position.y = gy; // (the lane is the raised pavement)
  },
  buildLoot(sp) {
    const H = this.H, T = H.T; this.dropProps();
    const g = new T.Group(); g.position.set(sp.c.x, HX.groundY(sp.c.x, sp.c.z), sp.c.z); H.scene.add(g); this.props.push(g);
    const wood = new T.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.85 }), green = new T.MeshStandardMaterial({ color: 0x3f7d4a, roughness: 0.8 });
    const crate = new T.Mesh(new T.BoxGeometry(0.62, 0.46, 0.5), wood); crate.position.y = 0.23; g.add(crate);
    try { this.alleyDressing(g, sp); } catch (e) { console.error(e); }
    let proto = null; const empty = !((this.houseRes || {}).value > 0);
    try { if (!empty && window.HModels && HModels.cashStack) { proto = H.markLinear(HModels.cashStack({ single: true })); proto.userData.shared = true; } } catch (e) { proto = null; }
    const piles = [];
    if (!empty) ['ido', 'hadar', 'yoav', 'nehorai', 'dolev'].forEach((id, k) => {
      const s = proto ? proto.clone(true) : new T.Mesh(new T.BoxGeometry(0.16, 0.08, 0.07), green);
      s.scale.setScalar(1.7); s.position.set(-0.2 + (k % 3) * 0.2, 0.47 + Math.floor(k / 3) * 0.12, -0.1 + Math.floor(k / 3) * 0.18); g.add(s);
      const q = sp.pos[id], to = new T.Vector3((q.x - sp.c.x) * 0.55, 0.98, (q.z - sp.c.z) * 0.55);
      piles.push({ id, o: s, from: s.position.clone(), to });
    });
    H.linearize(g); // (the HModels stacks are marked linear already)
    this.loot = { g, piles };
  },
  spPose(id, pose) {
    const p = this.pose(pose, pose === 'laugh' ? 'cheer' : 'point');
    const e = this.ex.find(q => q.id === id);
    if (e) { e.pose = p; e.pk = 1; } else HCrew.setPose(id, p, 1);
    this.at(2.4, () => { if (this.step !== 'split') return; if (e) { if (e.pose === p) e.pose = 'idle'; } else { const m = this.member(id); if (m && m.pose === p) HCrew.setPose(id, 'idle'); } });
  },
  splitTick(rdt) {
    const S = this.sp; S.t += rdt;
    // the stacks go round the circle, one to each of them, once Hadar says the total
    if (this.loot && S.deal >= 0) {
      this.loot.piles.forEach((pl, k) => { const u = HX.clamp((S.t - S.deal - k * 0.35) / 0.6, 0, 1), e = u * u * (3 - 2 * u); pl.o.position.lerpVectors(pl.from, pl.to, e); pl.o.position.y += Math.sin(e * Math.PI) * 0.25; });
    }
    if (!S.end && !S.slap && S.t > 70) S.slap = S.t; // (the lines did not play: finish anyway)
    if (S.slap && !S.end && S.t >= S.slap) {
      S.end = true;
      for (const id of this.IDS) HCrew.setPose(id, 'cheer', 1);
      for (const e of this.ex) e.pose = this.pose('laugh', 'cheer');
      this.sfx('heistComplete'); this.passedBanner(true);
      this.at(3.2, () => { this.passedBanner(false); this.results(); });
    }
  },
  passedBanner(on) {
    if (!this.$) return; const el = this.$.pass;
    if (on) { el.querySelector('.c2-pt').textContent = t('c2_passed'); el.querySelector('.c2-rl').textContent = t('c2_respect') + ' ' + this.ltr('+100'); el.hidden = false; void el.offsetWidth; el.classList.add('on'); this.sfx('star', { vol: 0.8 }); }
    else { el.classList.remove('on'); setTimeout(() => { if (this.$ && this.$.pass === el && !el.classList.contains('on')) el.hidden = true; }, 500); }
  },

  /* ======================================================================= 6: results -> free roam */
  shares() {
    const r = this.houseRes || {}, b = this.barRes || {}, take = Math.max(0, r.value || 0), cut = typeof b.cut === 'number' ? b.cut : 0.5;
    const crew = Math.round(take * cut), duo = take - crew, each = {};
    for (const id of this.IDS) each[id] = Math.floor(crew / 3);
    each.ido += crew - each.ido * 3; // the driver gets the odd dollars
    each.nehorai = Math.ceil(duo / 2); each.dolev = duo - each.nehorai;
    return { take, cut, crew, duo, each };
  },
  closingLine() {
    const r = this.houseRes || {}, b = this.barRes || {}, s = b.shots || {};
    if (!(r.value > 0)) return r.loud ? 'c2_end_emptyLoud' : 'c2_end_empty';
    if ((s.hadar || 0) >= 4) return 'c2_end_drunk';
    if (r.loud) return 'c2_end_loud';
    if (b.dice === 'lose') return 'c2_end_lose';
    if ((r.stealth || 0) >= 0.9 && r.safe) return 'c2_end_ghost'; // (the safe opened: there is something for Sami to check)
    return 'c2_end_def';
  },
  results() {
    const H = this.H, s = HMission.stats || {}, r = this.houseRes || {}, b = this.barRes || {}, sh = this.shares();
    this.step = 'results'; this.sp = null; H.state = 'done'; H.pausable = false;
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
    HMission.money = sh.crew; HHud.setMoney(HMission.money);
    const el = document.createElement('section'); el.className = 'screen dim c2-res'; el.id = 'hresults'; el.style.zIndex = 9;
    const tm = Math.max(0, s.time || 0), mm = Math.floor(tm / 60), ss = String(Math.floor(tm % 60)).padStart(2, '0');
    const st = HX.clamp(r.stealth === undefined ? 1 : r.stealth, 0, 1), stars = Math.max(1, Math.round(st * 5)), stl = st >= 0.9 ? 0 : st >= 0.7 ? 1 : st >= 0.4 ? 2 : 3;
    const shots = b.shots || {}, shotTxt = ['hadar', 'ido', 'yoav'].map(id => `${this.nameOf(id)} ${id === 'yoav' && !(shots.yoav > 0) ? t('c2_water') : (shots[id] || 0)}`).join(' · ');
    const dice = b.dice === 'win' ? 'c2_dice_win' : b.dice === 'lose' ? 'c2_dice_lose' : 'c2_dice_skip';
    const card = id => {
      const f = this.FACE[id], pos = f[2] > 1 ? f[1] / (f[2] - 1) * 100 : 0, role = this.IDS.indexOf(id) >= 0 ? t('cr_r_' + id) : t('c2_r_' + id);
      return `<div class="c2-card" style="--ac:${this.ACC[id]}"><i style="background-image:url(assets/${f[0]}.jpg);background-size:${f[2] * 100}% 100%;background-position:${pos}% 0%"></i><div><b>${this.nameOf(id)}</b><small>${role}</small><em dir="ltr">${this.money(sh.each[id])}</em></div></div>`;
    };
    el.innerHTML = `<div class="panel"><h2 class="c2-rt">${t('c2_resTitle')}</h2><p>${t(sh.take > 0 ? 'c2_resText' : 'c2_resText0')}</p>
      <div class="c2-crew">${['hadar', 'ido', 'yoav', 'nehorai', 'dolev'].map(card).join('')}</div>
      <div class="statlist"><div><span>${t('c2_r_take')}</span><b dir="ltr">${this.money(sh.take)}</b></div><div><span>${t('c2_r_split')}</span><b>${t('c2_r_splitV', { a: this.ltr(Math.round(sh.cut * 100)), b: this.ltr(Math.round((1 - sh.cut) * 100)) })}</b></div>
      <div><span>${t('c2_r_stealth')}</span><b><span class="c2-stars" dir="ltr">${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}</span> ${t('c2_st' + stl)}</b></div><div><span>${t('s_time')}</span><b dir="ltr">${mm}:${ss}</b></div>
      <div><span>${t('c2_r_shots')}</span><b class="c2-shots"></b></div><div><span>${t('c2_r_dice')}</span><b>${t(dice)}</b></div>
      <div><span>${t('c2_r_getaway')}</span><b>${r.loud ? t('c2_get_loud', { n: this.stars || this.C.STARS }) : t('c2_get_clean')}</b></div><div><span>${t('c2_r_retries')}</span><b dir="ltr">${(r.retries || 0) + (s.busted || 0)}</b></div></div>
      <p class="c2-end"></p>
      <button class="btn big" type="button" data-a="free">${t('c2_free')}</button><button class="btn" type="button" data-a="menu">${t('quit')}</button></div>`;
    el.querySelector('.c2-shots').textContent = shotTxt;
    el.querySelector('.c2-end').textContent = '“' + t(this.closingLine()) + '”';
    H.stage.appendChild(el);
    this.sfx('missionComplete');
    try {
      localStorage.setItem('kotc_crew2_done', '1');
      const best = +(localStorage.getItem('kotc_crew2_best') || 0); if (sh.take > best) localStorage.setItem('kotc_crew2_best', String(sh.take));
    } catch (e) {}
    el.querySelector('[data-a=free]').addEventListener('click', () => { el.remove(); if (this.active) this.toFree(); });
    el.querySelector('[data-a=menu]').addEventListener('click', () => { el.remove(); H.quit(); });
    setTimeout(() => { const bt = el.querySelector('[data-a=free]'); if (bt && el.isConnected) bt.focus(); }, 60);
  },
  // free roam is mission 1's (HCrewStory): our cast and UI step aside, HMission dispatches to it from now on
  toFree() {
    const H = this.H; if (!H) return;
    const money = HMission.money || 0;
    if (window.HBar && HBar.active) HBar.close();
    if (window.HHouse && HHouse.active) HHouse.close();
    if (window.HAudio) { try { if (HAudio.muffle) HAudio.muffle(0); HAudio.ambience(0, { crowd: 0, suburb: 0 }); } catch (e) {} }
    this.endShot(false);
    this.stop(); // (clears this.H)
    HHud.fade(0, 0.4);
    H.state = 'play'; H.interior = null;
    if (window.HCrewStory) {
      HMission.story = 'crew';
      HCrewStory.begin(H, true);
      if (money > HMission.money) { HMission.money = money; HHud.resetMoney(money); }
    }
  },

  /* ======================================================================= fail / restore */
  fail(kind) {
    const H = this.H; if (!this.active || !H) return;
    if (this.lab) { if (H.state === 'play') { HAI.reset(); H.player.hp = 100; } return; }
    if (this.failing || H.state !== 'play') return;
    if (['split', 'splitIn', 'results'].indexOf(this.step) >= 0) return;
    this.failing = true; H.state = 'fail'; if (HMission.stats) HMission.stats.busted++;
    this.run++; this.jobs = []; this.subClear(); this.endShot(false); this.freeze = 0; this.hold = null; this.safe = false;
    if (window.HCrew && HCrew.active) HCrew.closeWheel(false);
    HHud.banner(kind === 'busted' ? t('h_busted') : t('h_wasted'), '', kind, 2.8); HHud.prompt(); HHud.help('');
    if (window.HAudio) { HAudio.sfx(kind); HAudio.music(null); }
    H.doFlash(kind === 'busted' ? 0.1 : 0.6, 0.1, 0.12, 0.5);
    this.at(2.2, () => HHud.fade(1, 0.6));
    this.at(3.0, () => { this.failing = false; this.restore(); HHud.fade(0, 0.6); });
  },
  restore() {
    const H = this.H, W = HWorld.crew2, cp = this.cp;
    this.run++; this.jobs = []; this.subClear(); this.endShot(false); this.freeze = 0; this.hold = null; this.safe = false; this.failing = false;
    if (window.HBar && HBar.active) HBar.close();
    if (window.HHouse && HHouse.active) HHouse.close();
    HHud.prompt(); HHud.help(''); this._objSig = ''; this._mk = ''; this.flags = {};
    HAI.reset(); HAI.maxTraffic = 10; HAI.patrols = 0;
    if (window.HAudio) HAudio.sfx('alarmStop');
    H.timeScale = 1; H.desat = 0; H.todTarget = null; H.tod = 0; H.applyTod();
    H.state = 'play'; H.interior = null;
    if (!cp) { this.setupDrive(W.start, false); this.setStep('toBar'); this.music('free', 0); return; }
    if (cp === 'bar') { this.startVillaDrive(true); return; }
    if (cp === 'villa') { this.setupDrive(W.villa.park, true); this.step = 'house'; this.openHouse(); return; }
    this.startGetaway(true); // 'getaway' (stars again if it was loud) / 'clear' (quiet)
  },

  /* ======================================================================= engine hooks */
  blips() {
    const out = [], H = this.H; if (!this.active || !H || this.lab) return out;
    if (this.goal && this.mode === 'story') out.push({ x: this.goal.x, z: this.goal.z, kind: 'goal', edge: true, label: '★' });
    const p = H.player, mine = p && p.inCar;
    if (window.HCrew && HCrew.active) for (const m of HCrew.members) { if (m.id === HCrew.curId || m.hidden || (mine && m.seatCar === mine)) continue; const v = m.p.inCar || m.seatCar, q = v || m.p; out.push({ x: q.x, z: q.z, col: m.accent, edge: true }); }
    return out;
  },
  safeZone() { return !!(this.safe || this.freeze === 1); },
  onEnterCar() {},
  // Dolev's reaction as Ido steps out: now (ahead of the banter, the line on screen cut short), and only while he is still out
  onExitCar(v) {
    if (this.mode !== 'story' || v !== this.car || this.freeze || !this.ex.length || this.flags.exitLine || ['toVilla', 'chase', 'toAlley'].indexOf(this.step) < 0) return;
    if (this.subs.some(q => q.key === 'c2_l_exit')) return;
    const step = this.step;
    this.subs.unshift({ id: 'dolev', key: 'c2_l_exit', delay: 0.3, when: () => this.step === step && !this.inCrewCar(), fn: () => { this.flags.exitLine = true; } });
    if (this.sub) this.sub.dur = Math.min(this.sub.dur, this.sub.t + 0.5);
  },

  /* ======================================================================= pause stats (main.js shows them on the pause screen) */
  pauseStats() {
    const H = this.H, s = HMission.stats || {}, b = window.HBar && HBar.active ? HBar.result() : this.barRes, sh = (b && b.shots) || {};
    const ph = { intro: 'drive', toBar: 'drive', barIn: 'drive', bar: 'bar', barOut: 'bar', villaStage: 'villa', toVilla: 'villa', villaIn: 'villa', house: 'house', houseOut: 'house', chase: 'chase', toAlley: 'alley', splitIn: 'split', split: 'split' }[this.step] || 'drive';
    const take = window.HHouse && HHouse.active ? (HHouse.result() || {}).value || 0 : HMission.money || 0;
    const tm = Math.max(0, (H.time || 0) - (s.t0 || 0)), mm = Math.floor(tm / 60), ss = String(Math.floor(tm % 60)).padStart(2, '0');
    const rows = [[t('c2_p_phase'), t('c2_ph_' + ph)], [t('c2_p_take'), this.ltr(this.money(take))], [t('s_time'), this.ltr(mm + ':' + ss)],
      [t('c2_p_shots'), ['hadar', 'ido', 'yoav'].map(id => this.nameOf(id) + ' ' + (sh[id] || 0)).join(' · ')], [t('h_s_stars'), '★'.repeat(Math.max(HAI.wanted, s.maxWanted || 0)) || '—']];
    return rows.map(r => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('');
  },

  /* ======================================================================= UI: subtitles with portraits, letterbox, MISSION PASSED */
  CSS: `
  #c2-ui { position:absolute; inset:0; pointer-events:none; z-index:3; }
  #c2-ui .c2-lb { position:absolute; left:0; right:0; height:52px; background:#000; transform:scaleY(0); transition:transform .45s cubic-bezier(.3,.7,.2,1); }
  #c2-ui .c2-lb.t { top:0; transform-origin:top; } #c2-ui .c2-lb.b { bottom:0; transform-origin:bottom; }
  #hhud.c2-cine #c2-ui .c2-lb { transform:scaleY(1); }
  #hhud.c2-cine #hs-ui > :not(.hs-sub) { opacity:0 !important; transition:opacity .3s; }
  #hhud.c2-cine > .hh-obj, #hhud.c2-cine > .hh-tr, #hhud.c2-cine > .hh-speed, #hhud.c2-cine > .hh-help, #hhud.c2-cine > .hh-prompt, #hhud.c2-cine #cr-ui .cr-strip { opacity:0 !important; transition:opacity .3s; }
  #c2-ui .c2-sub { position:absolute; left:50%; bottom:62px; max-width:840px; width:max-content; display:flex; align-items:center; gap:12px; padding:7px 18px 8px 8px; border-radius:12px;
    background:rgba(6,5,14,.68); box-shadow:0 6px 18px rgba(0,0,0,.35); font:600 21px/1.3 var(--body); color:#fff; text-shadow:0 2px 3px #000;
    opacity:0; transform:translate(-50%, 8px) scale(var(--u)); transform-origin:bottom center; transition:opacity .25s, transform .25s; }
  [dir="rtl"] #c2-ui .c2-sub { padding:7px 8px 8px 18px; }
  #c2-ui .c2-sub.on { opacity:1; transform:translate(-50%, 0) scale(var(--u)); }
  #c2-ui .c2-sub i { flex:none; width:42px; height:42px; border-radius:50%; border:2px solid var(--ac); background-color:#111; background-repeat:no-repeat; box-shadow:0 0 12px var(--ac); }
  #c2-ui .c2-sub b { color:var(--ac, #fff); font-weight:900; margin-inline-end:8px; }
  #hhud.touch #c2-ui .c2-sub { bottom:104px; max-width:620px; font-size:19px; }
  #hhud.cr-sky #c2-ui .c2-sub { opacity:0; }
  #c2-ui .c2-pass { position:absolute; left:0; right:0; top:64%; display:flex; justify-content:center; opacity:0; transition:opacity .3s; }
  #c2-ui .c2-pass.on { opacity:1; }
  #c2-ui .c2-skip { position:absolute; right:24px; bottom:12px; pointer-events:auto; font:800 15px/1 var(--body, system-ui); color:#fff; padding:9px 18px; border-radius:999px; border:1px solid rgba(255,255,255,.4); background:rgba(10,6,14,.6); cursor:pointer; }
  [dir="rtl"] #c2-ui .c2-skip { right:auto; left:24px; }
  #hhud.touch #c2-ui .c2-skip { bottom:6px; padding:13px 26px; font-size:19px; }
  #c2-ui .c2-band { position:relative; padding:12px 110px 14px; text-align:center; transform:scaleX(.05); transition:transform .55s cubic-bezier(.2,1,.25,1);
    background:linear-gradient(90deg, rgba(14,5,3,0), rgba(14,5,3,.86) 16%, rgba(14,5,3,.86) 84%, rgba(14,5,3,0)); }
  #c2-ui .c2-band::before, #c2-ui .c2-band::after { content:''; position:absolute; left:12%; right:12%; height:2px; background:linear-gradient(90deg, rgba(255,138,60,0), #ff8a3d, rgba(255,138,60,0)); }
  #c2-ui .c2-band::before { top:0; } #c2-ui .c2-band::after { bottom:0; }
  #c2-ui .c2-pass.on .c2-band { transform:scaleX(1); }
  #c2-ui .c2-pt { display:block; font:400 54px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:4px; color:#ffd23f; text-shadow:0 4px 0 rgba(0,0,0,.6); }
  #c2-ui .c2-rl { display:block; margin-top:6px; font:400 26px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:5px; color:#ff8a5c; }
  [dir="rtl"] #c2-ui .c2-pt, [dir="rtl"] #c2-ui .c2-rl { letter-spacing:1px; font-family:'Secular One','Bebas Neue',sans-serif; }
  #hhud.touch #c2-ui .c2-pass { top:54%; }
  #hresults.c2-res { -webkit-backdrop-filter:none; backdrop-filter:none; background:radial-gradient(ellipse 70% 80% at 50% 50%, rgba(16,6,4,.55), rgba(8,3,6,.84)); }
  #hresults.c2-res .panel { width:920px; max-width:95%; padding:22px 30px 24px; border-color:rgba(255,138,60,.5); box-shadow:0 0 60px rgba(255,120,40,.22), inset 0 0 40px rgba(255,170,90,.06);
    background:linear-gradient(180deg, rgba(36,16,8,.93), rgba(18,8,20,.95)); }
  #hresults.c2-res h2.c2-rt { font-family:'Bebas Neue','Secular One',sans-serif; letter-spacing:3px; font-size:60px; font-weight:400; margin:0 0 2px; color:#ff8a3d; text-shadow:0 4px 0 rgba(0,0,0,.6); }
  #hresults.c2-res p { margin:0 0 10px; }
  #hresults.c2-res .c2-crew { display:flex; gap:8px; margin:4px 0 10px; }
  #hresults.c2-res .c2-card { flex:1; min-width:0; display:flex; align-items:center; gap:8px; padding:8px; border-radius:12px; text-align:start; background:rgba(255,255,255,.05); border:1px solid rgba(255,255,255,.12); border-top:3px solid var(--ac); }
  #hresults.c2-res .c2-card i { flex:none; width:46px; height:46px; border-radius:50%; border:2px solid var(--ac); background-color:#111; background-repeat:no-repeat; box-shadow:0 0 12px var(--ac); }
  #hresults.c2-res .c2-card b { display:block; font-weight:800; font-size:15px; color:#fff; }
  #hresults.c2-res .c2-card small { display:block; color:var(--muted); font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  #hresults.c2-res .c2-card em { display:block; font-style:normal; margin-top:3px; font:400 22px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:1px; color:var(--ac); }
  #hresults.c2-res .statlist { margin:6px 0 10px; font-size:16px; }
  #hresults.c2-res .c2-stars { color:#ffd23f; letter-spacing:1px; }
  #hresults.c2-res .c2-end { font-style:italic; color:#ffd9b8; margin:0 0 14px; }
  #hresults.c2-res .btn { margin:0 6px; }
  `,
  ui() {
    if (!HHud.el) return;
    if (!document.getElementById('c2-style')) { const st = document.createElement('style'); st.id = 'c2-style'; st.textContent = this.CSS; document.head.appendChild(st); }
    if (this.$ && this.$.root) this.$.root.remove();
    const root = document.createElement('div'); root.id = 'c2-ui';
    root.innerHTML = `<div class="c2-lb t"></div><div class="c2-lb b"></div><div class="c2-sub"><i></i><span><b></b><span></span></span></div>
      <div class="c2-pass" hidden><div class="c2-band"><span class="c2-pt"></span><span class="c2-rl"></span></div></div><button class="c2-skip" type="button" hidden></button>`;
    HHud.el.appendChild(root);
    const q = s => root.querySelector(s);
    this.$ = { root, sub: q('.c2-sub'), subF: q('.c2-sub i'), subN: q('.c2-sub b'), subT: q('.c2-sub span span'), pass: q('.c2-pass'), skip: q('.c2-skip') };
    this.$.skip.textContent = t('skip');
    this.$.skip.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); this._skipReq = true; });
  },
};
window.HCrewStory2 = HCrewStory2;
