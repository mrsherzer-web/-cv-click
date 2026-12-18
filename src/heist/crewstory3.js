/* Chapter 3 "THE CREW", mission 3 "GEFEN" (גפן): the mission script. The five friends on Yoav's couch watch CHANNEL 99
   (HNews) until the breaking chase turns out to be their friend Gefen Elmakayes; Yoav calls ("גפן, צריך עזרה?") and the
   game switches to Gefen on Ocean Drive at golden hour (the sky switch): his black NOX, the scissor door, the cockpit,
   two cruisers boxing him in (HBeach), the chase through the city under the CHANNEL 99 chopper with Yoav on speaker,
   the jump into the CORALINA's pool (HPool), the swim, the robe-and-shades walk past the search to Ido's black lux, the
   dusk drive over the causeway to Key Island, Gefen's villa at night and the Los Angeles pitch (HVilla), the 02:00 jet
   (HAir), the results. Built on HHD (the scanned Gefen + the NOX + the cockpit camera), HReal (the golden / dusk look,
   depth of field), HCrew (the drive), HAudio's mission-3 voices and the stock police AI. No video cuts: in-engine only.

   Contract (HMission dispatches to it while HMission.story === 'crew3'):
     preload(H, progress) -> Promise (behind the loading screen: HHD, HReal, HNews assets)
     begin(H, free)  update(dt) (street 'play' only)  blips()  safeZone(x, z)  onEnterCar(v)  onExitCar(v)  fail(kind)
     stop()  pauseStats()
   Options: Heist.start({ story: 'crew3', cp: 'news' | 'chase' | 'pool' | 'drive' | 'villa' | 'jet' }) starts at that
   checkpoint (tests); { lab: true } = a bare sunset boulevard with a hero and a car, state 'play', for the modules' own
   harnesses.

   The mission, step by step (this.step):
     news       HNews owns everything; onDone(result) -> the switch
     sky        the camera climbs out over the city, crosses it and drops on the boulevard          [checkpoint 'news']
     gefen      staged: Gefen on the phone by the café, the NOX at the kerb
     toCar      on foot as Gefen: get in the NOX (E at the car)
     enter      staged: the scissor door, the cockpit, the engine, the two cruisers box him in
     boxed      control: get out of the box (nobody can bust you until you move)                    [checkpoint 'chase']
     chase      three locked stars, the news chopper + its live picture, Yoav on speaker: through the city, back to
                the sea, into the CORALINA's gate at speed
     jump       HPool's slow-motion launch into the pool
     pool       HPool: swim out, robe + shades, past the search to the street exit                  [checkpoint 'pool']
     pickup     staged: Ido's black lux at the kerb, Hadar beside him, Gefen in the back
     toVilla    Ido drives south and over the causeway while the sun goes down (Ido / Hadar can switch) [cp 'drive']
     villa      HVilla owns everything; onDone(result)                                              [checkpoint 'villa']
     jet        HAir owns everything; onDone(result)                                                [checkpoint 'jet']
     results    #hresults -> chapter 3's free roam (a fresh start) or the menu
   Every deferred callback runs on this module's own job clock (real seconds, frozen while paused) and carries the run
   token: a fail, a restore, a quit or a restart drops everything that was pending. */
(function () {
  if (typeof I18N === 'undefined') return;
  Object.assign(I18N.he, {
    c3_title: 'גפן', c3_titleSub: 'יואב · הדר · עידו · נהוראי · דולב · וגפן',
    c3_tip: 'טיפ: בחדשות בוחרים בדיחה עם 1 / 2 / 3. בנוקס, V מחליף למבט מתוך הקוקפיט.',
    c3_tipT: 'טיפ: בחדשות נוגעים בבדיחה כדי לבחור. בנוקס, הכפתור 👁 מחליף למבט מתוך הקוקפיט.',
    c3_n_gefen: 'גפן', c3_n_cop: 'משטרה', c3_n_tv: 'ערוץ 99', c3_r_gefen: 'הטייקון', c3_phone: '📞',
    c3_nameG: 'גפן אלמקייס', c3_whereG: 'אושן דרייב · שעת הזהב', c3_whereD: 'קי איילנד · בין ערביים',
    c3_o_car: 'היכנסו לנוקס', c3_o_escape: 'צאו מהמלכוד', c3_o_club: 'סעו לקורלינה: שם המסוק מאבד אתכם', c3_o_gate: 'דרך השער של הקורלינה, בלי להאט',
    c3_o_back: 'חזרו לנוקס', c3_o_villa: 'סעו לווילה של גפן בקי איילנד', c3_o_lux: 'חזרו לאוטו של עידו',
    c3_p_enter: 'להיכנס לנוקס', c3_view: '👁', c3_skipNews: 'דלגו על החדשות ⏭',
    c3_helpWalk: 'WASD תנועה · Shift ריצה · E כניסה לרכב · עכבר מבט', c3_helpWalkT: 'ג׳ויסטיק: תנועה · 🚗 כניסה לרכב · גרירה: מבט',
    c3_helpDrive: 'WASD נהיגה · S רוורס · רווח בלם יד · V קוקפיט · Esc הפסקה', c3_helpDriveT: 'ג׳ויסטיק: נהיגה (למטה: רוורס) · ⛔ בלם יד · 👁 קוקפיט',
    c3_helpLux: 'WASD נהיגה · רווח בלם יד · E יציאה · 2 הדר / 3 עידו: החלפה (מחוץ לאוטו)', c3_helpLuxT: 'ג׳ויסטיק: נהיגה · ⛔ בלם יד · הפרצופים למעלה: החלפה',
    c3_hintCar: 'הנוקס חונה ליד המדרכה. גשו לדלת הנהג', c3_hintBox: 'צאו ברוורס ועקפו אותם', c3_hintGate: 'השער של הקורלינה משמאל: היכנסו בו בגז',
    c3_block: 'מחסום על השדרה! ימינה, דרך העיר', c3_timeWarn: 'כל העיר נסגרת עליכם! עוד דקה', c3_lock_car: 'גפן יושב מאחורה ונהנה מהנוף', c3_lock_now: 'לא עכשיו',
    c3_f_time: 'סגרו את כל השדרה', c3_f_pool: 'השוטרים סגרו את המועדון ותפסו אותו', c3_caught: 'תפסו את גפן', c3_burn: 'האוטו הזה גמור', c3_sand: 'החול בולע את הנוקס! חזרו לכביש',
    // the boulevard
    c3_g1: 'שנייה, יואב. מביאים לי קפה.', c3_g2: 'קפה?! יש מעליך מסוק בשידור חי!', c3_g3: 'אז שיצלם את הפרופיל הטוב שלי.',
    c3_g4: 'גפן. לאוטו. עכשיו.', c3_g5: 'אתה לחוץ, אחי. זה לא בריא.',
    c3_g6: 'שמתי אותך על רמקול. תגיד שלום לשתים־עשרה צילינדרים.', c3_g6b: 'שלום. עכשיו סע!',
    c3_cop1: 'נהג הרכב השחור! לכבות מנוע ולצאת עם הידיים למעלה!', c3_g7: 'תמיד צועקים. אף פעם לא מבקשים יפה.',
    c3_y1: 'רוורס, גפן! רוורס, ואז צפונה!',
    // the chase
    c3_y2: 'המסוק של ערוץ 99 מראה לשוטרים איפה אתה. כל עוד הוא רואה אותך, הם לא עוזבים.',
    c3_h1: 'אחי, אתה נראה מעולה בטלוויזיה! תנופף!',
    c3_y3: 'יש מחסום על השדרה. ימינה, לתוך העיר. אני מחזיר אותך לים.',
    c3_y4: 'בקצה הצפוני של החוף יש מועדון, הקורלינה. יש שם בריכה עם דק מקורה. מתחת לגג, המסוק לא רואה כלום.',
    c3_g8: 'הקורלינה? יש לי שם שולחן קבוע.',
    c3_d1: 'יש שם בריכה? כי אם יש בריכה, אני בא.',
    c3_n1: 'בשידור כתוב "חשוד מסוכן". גפן, אתה חשוד מסוכן!', c3_g9: 'מסוכן? אני בקושי ער.',
    c3_i1: 'איי! תיזהר עם האוטו! …סליחה. רפלקס של נהג.',
    c3_y5: 'הנה השער של הקורלינה, משמאל! אל תאט!', c3_g10: 'רגע. אמרת לא להאט?', c3_y6: 'אמרתי לחנות מתחת לגג! לא לק—',
    c3_tv1: 'הרכב החשוד נוסע צפונה על אושן דרייב, ואנחנו איתו בשידור חי.',
    // the pool
    c3_p1: '…חניתי.', c3_p2: 'הטלפון נרטב. סוף סוף קצת שקט.',
    c3_p3: 'עידו והדר מחכים ביציאה לרחוב. רק לא לרוץ.', c3_h2: 'עידו ואני בדרך. נחכה לך באוטו השחור, ביציאה מהמועדון לרחוב.',
    c3_p4: 'חלוק, משקפיים. עכשיו אני סתם עוד עשיר ליד בריכה.',
    // the pickup + the drive
    c3_k1: 'מה אתה לובש?!', c3_k2: 'חלוק של הקורלינה. חמישה כוכבים.', c3_k2w: 'קפוצ׳ון רטוב. אל תשאל.',
    c3_k3: 'ואיפה הנוקס?', c3_k4: 'בבריכה.', c3_k5: '…בבריכה. אוטו של שלושה מיליון. בבריכה.',
    c3_k6: 'יש לי עוד שניים. סע, עידו. לקי איילנד.',
    c3_v1: 'יואב, נהוראי ודולב במונית מאחורינו. דולב כבר שואל אם יש לך בריכה.', c3_v2: 'יש שתיים.',
    c3_v3: 'גפן, אתה מרטיב לי את המושבים. זה עור.', c3_v4: 'תשלח לי חשבון.', c3_v5: 'אני אשלח. עם מע״מ.',
    c3_v6: 'תגיד, למה בכלל רדפו אחריך?', c3_v7: 'חניתי באדום־לבן.', c3_v8: 'ובשביל זה מסוק?!', c3_v9: 'זה היה האדום־לבן של תחנת המשטרה.',
    c3_v10: 'האורות על הצוק, בסוף הגשר. זה הבית.', c3_v11: 'זה לא בית. זה שכונה.', c3_v12: 'חכו שתשמעו מה יש לי להציע לכם בפנים.',
    c3_sw1: 'הדר?! מי אישר לך לנהוג באוטו שלי?', c3_sw2: 'גפן אמר שמותר.', c3_sw3: 'לא אמרתי כלום. אני נהנה מהנוף.',
    c3_exit: 'אני בחלוק באמצע הרחוב. אל תשאירו אותי פה.', c3_exitW: 'אני רטוב, בקפוצ׳ון, באמצע הרחוב. אל תשאירו אותי פה.',
    // results
    c3_passed: 'המשימה הושלמה', c3_respect: 'כבוד', c3_resTitle: 'גפן', c3_resText: 'המטוס באוויר. לוס אנג׳לס מחכה.',
    c3_r_jokes: 'בדיחות שהצחיקו', c3_r_jokesV: '{n} מתוך {m}', c3_r_chase: 'זמן המרדף', c3_r_cops: 'ניידות על הזנב', c3_r_heli: 'המסוק ראה אותך',
    c3_r_jump: 'הקפיצה לבריכה', c3_r_jumpV: '{n} קמ״ש', c3_r_disguise: 'התחפושת', c3_dis1: 'חלוק ומשקפיים, אף אחד לא זיהה', c3_dis2: 'חלוק ומשקפיים, ובכל זאת זיהו', c3_dis3: 'קפוצ׳ון רטוב, בסטייל', c3_dis4: 'קפוצ׳ון רטוב, ורדפו אחריך',
    c3_r_q: 'שאלות לגפן', c3_r_retries: 'ניסיונות חוזרים', c3_r_score: 'ניקוד', c3_r_new: 'שיא חדש!', c3_none: 'אין',
    c3_end1: 'נוחתים, לוקחים ארבעים מיליון, חוזרים לארוחת שישי.', c3_end2: 'בפעם הבאה אני חונה בחניון.', c3_end3: 'מישהו ישלם לי על הניקוי של המושבים?', c3_end4: 'אמרתי לכם שהכול בשליטה.',
    c3_endBy: 'גפן', c3_endByIdo: 'עידו', c3_free: 'שוטטות חופשית', c3_next: 'המשך יבוא: לוס אנג׳לס',
    c3_p_phase: 'שלב', c3_ph_news: 'החדשות', c3_ph_street: 'אושן דרייב', c3_ph_chase: 'המרדף', c3_ph_pool: 'הקורלינה', c3_ph_drive: 'בדרך לקי איילנד', c3_ph_villa: 'הווילה', c3_ph_jet: 'המטוס',
    c3_p_jokes: 'בדיחות שהצחיקו', c3_p_chase: 'זמן המרדף',
  });
  Object.assign(I18N.en, {
    c3_title: 'GEFEN', c3_titleSub: 'Yoav · Hadar · Ido · Nehorai · Dolev · and Gefen',
    c3_tip: 'Tip: pick a joke during the news with 1 / 2 / 3. In the NOX, V switches to the cockpit view.',
    c3_tipT: 'Tip: tap a joke to pick it during the news. In the NOX, the 👁 button switches to the cockpit view.',
    c3_n_gefen: 'Gefen', c3_n_cop: 'Police', c3_n_tv: 'Channel 99', c3_r_gefen: 'The Tycoon', c3_phone: '📞',
    c3_nameG: 'Gefen Elmakayes', c3_whereG: 'Ocean Drive · golden hour', c3_whereD: 'Key Island · dusk',
    c3_o_car: 'Get in the NOX', c3_o_escape: 'Break out of the box', c3_o_club: "Get to the CORALINA: that's where the chopper loses you", c3_o_gate: "Through the CORALINA's gate, don't slow down",
    c3_o_back: 'Get back to the NOX', c3_o_villa: "Drive to Gefen's villa on Key Island", c3_o_lux: "Get back to Ido's car",
    c3_p_enter: 'Get in the NOX', c3_view: '👁', c3_skipNews: 'Skip the news ⏭',
    c3_helpWalk: 'WASD move · Shift run · E get in · mouse look', c3_helpWalkT: 'Stick: move · 🚗 get in · drag: look',
    c3_helpDrive: 'WASD drive · S reverse · Space handbrake · V cockpit · Esc pause', c3_helpDriveT: 'Stick: drive (down: reverse) · ⛔ handbrake · 👁 cockpit',
    c3_helpLux: 'WASD drive · Space handbrake · E get out · 2 Hadar / 3 Ido: switch (out of the car)', c3_helpLuxT: 'Stick: drive · ⛔ handbrake · the faces up top: switch',
    c3_hintCar: "The NOX is parked at the kerb. Go to the driver's door", c3_hintBox: 'Reverse out, then around them', c3_hintGate: "The CORALINA's gate is on the left: take it at speed",
    c3_block: 'Roadblock on the boulevard! Right, through the city', c3_timeWarn: 'The whole city is closing in! One minute', c3_lock_car: "Gefen's in the back seat. Enjoying the view", c3_lock_now: 'Not now',
    c3_f_time: 'They sealed the whole boulevard', c3_f_pool: 'They locked the club down and found him', c3_caught: 'They got Gefen', c3_burn: 'This car is done', c3_sand: 'The sand is swallowing the NOX! Back on the road',
    c3_g1: "One sec, Yoav. They're bringing my coffee.", c3_g2: "Coffee?! There's a chopper over you, live on air!", c3_g3: 'Then it can film my good side.',
    c3_g4: 'Gefen. Car. Now.', c3_g5: "You're stressed, bro. It's not healthy.",
    c3_g6: "You're on speaker. Say hi to twelve cylinders.", c3_g6b: 'Hi. Now drive!',
    c3_cop1: 'Driver of the black car! Engine off, step out with your hands up!', c3_g7: 'Always shouting. They never ask nicely.',
    c3_y1: 'Reverse, Gefen! Reverse, then north!',
    c3_y2: "The Channel 99 chopper shows the cops where you are. As long as it sees you, they won't let go.",
    c3_h1: 'Bro, you look great on TV! Wave!',
    c3_y3: "There's a roadblock on the boulevard. Right, into the city. I'll bring you back to the sea.",
    c3_y4: "North end of the beach there's a club, the CORALINA. A pool with a covered deck. Under a roof the chopper is blind.",
    c3_g8: 'The CORALINA? I have a regular table there.',
    c3_d1: "Is there a pool? Because if there's a pool, I'm coming.",
    c3_n1: 'The caption says "dangerous suspect". Gefen, you\'re a dangerous suspect!', c3_g9: "Dangerous? I'm barely awake.",
    c3_i1: "Ow! Watch the car! …sorry. Driver's reflex.",
    c3_y5: "That's the CORALINA's gate, on the left! Don't slow down!", c3_g10: "Wait. Did you say don't slow down?", c3_y6: 'I said park under the roof! Not ju—',
    c3_tv1: "The suspect vehicle is heading north on Ocean Drive, and we're following it live.",
    c3_p1: '…parked.', c3_p2: "My phone's soaked. Finally, some quiet.",
    c3_p3: "Ido and Hadar are waiting at the street exit. Just don't run.", c3_h2: "Ido and I are on our way. We'll wait at the club's street exit, in the black car.",
    c3_p4: "A robe, shades. Now I'm just another rich guy by a pool.",
    c3_k1: 'What are you wearing?!', c3_k2: 'A CORALINA robe. Five stars.', c3_k2w: "A wet hoodie. Don't ask.",
    c3_k3: "And where's the NOX?", c3_k4: 'In the pool.', c3_k5: '…in the pool. A three-million-dollar car. In the pool.',
    c3_k6: 'I have two more. Drive, Ido. Key Island.',
    c3_v1: "Yoav, Nehorai and Dolev are in a cab behind us. Dolev's already asking if you have a pool.", c3_v2: 'I have two.',
    c3_v3: "Gefen, you're soaking my seats. That's leather.", c3_v4: 'Send me the bill.', c3_v5: 'I will. Plus tax.',
    c3_v6: 'So why were they even chasing you?', c3_v7: 'I parked on a red-and-white kerb.', c3_v8: 'And that gets you a helicopter?!', c3_v9: "It was the police station's red-and-white kerb.",
    c3_v10: "The lights on the cliff, end of the bridge. That's the house.", c3_v11: "That's not a house. That's a neighbourhood.", c3_v12: "Wait till you hear what I'm offering you inside.",
    c3_sw1: 'Hadar?! Who said you could drive my car?', c3_sw2: 'Gefen said it was fine.', c3_sw3: "I said nothing. I'm enjoying the view.",
    c3_exit: "I'm in a bathrobe in the middle of the street. Don't leave me here.", c3_exitW: "I'm soaked, in a hoodie, in the middle of the street. Don't leave me here.",
    c3_passed: 'MISSION PASSED', c3_respect: 'RESPECT', c3_resTitle: 'GEFEN', c3_resText: 'Wheels up. Los Angeles is waiting.',
    c3_r_jokes: 'Jokes that landed', c3_r_jokesV: '{n} of {m}', c3_r_chase: 'Chase time', c3_r_cops: 'Cruisers on your tail', c3_r_heli: 'The chopper had eyes on you',
    c3_r_jump: 'The pool jump', c3_r_jumpV: '{n} km/h', c3_r_disguise: 'The disguise', c3_dis1: 'Robe and shades, nobody noticed', c3_dis2: 'Robe and shades, spotted anyway', c3_dis3: 'A wet hoodie, in style', c3_dis4: 'A wet hoodie, and they chased you',
    c3_r_q: 'Questions for Gefen', c3_r_retries: 'Retries', c3_r_score: 'Score', c3_r_new: 'New best!', c3_none: 'None',
    c3_end1: 'We land, we take forty million, we are back for Friday dinner.', c3_end2: "Next time I'm using the car park.", c3_end3: 'Is anyone paying for my seats?', c3_end4: 'I told you everything was under control.',
    c3_endBy: 'Gefen', c3_endByIdo: 'Ido', c3_free: 'Free roam', c3_next: 'To be continued: Los Angeles',
    c3_p_phase: 'Stage', c3_ph_news: 'The news', c3_ph_street: 'Ocean Drive', c3_ph_chase: 'The chase', c3_ph_pool: 'The CORALINA', c3_ph_drive: 'To Key Island', c3_ph_villa: 'The villa', c3_ph_jet: 'The jet',
    c3_p_jokes: 'Jokes that landed', c3_p_chase: 'Chase time',
  });

const HCrewStory3 = {
  active: false, H: null, mode: 'story', step: null, cp: null, run: 0, jobs: [], subs: [], sub: null, flags: {}, lab: false,
  car: null, lux: null, gef: null, goal: null, hold: null, freeze: 0, shotS: null, safe: false, failing: false, $: null,
  newsRes: null, poolRes: null, villaRes: null, airRes: null, chase: null, stats: null, rb: [], box: null, seated: false, cock: null, cockView: false, doorA: null, rider: null,
  routeT: 0, _objSig: '', _mk: '', _st: null, _stm: null, _subGap: 0, _filter: '',
  CPS: ['news', 'chase', 'pool', 'drive', 'villa', 'jet'],
  ACC: { yoav: '#ffd23f', hadar: '#5cf2a8', ido: '#4da3ff', nehorai: '#ff8a5c', dolev: '#b7e36a', gefen: '#ffc94a', cop: '#8fb4ff', tv: '#ff5a5a' },
  FACE: { yoav: ['crew_faces', 0, 3], hadar: ['crew_faces', 1, 3], ido: ['crew_faces', 2, 3], nehorai: ['crew2_faces', 0, 2], dolev: ['crew2_faces', 1, 2], gefen: ['crew3_faces', 0, 1] },
  OBJ: ['car', 'escape', 'club', 'villa'],
  KEYS: ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyE', 'KeyF', 'Enter', 'NumpadEnter',
    'KeyG', 'KeyX', 'KeyH', 'KeyV', 'KeyC', 'Tab', 'Digit1', 'Digit2', 'Digit3', 'special', 'touchSpecial'],
  // tuning
  C: {
    APT: { x: -105, z: 35 },          // "Yoav's apartment": where the sky switch climbs out of the city
    SKY: 5.2,                         // the sky switch (s)
    GEFEN: 18, ENTER: 30, PICKUP: 36, ARRIVE: 12, // the staged scenes cut on their dialogue; these are only the latest they may end (s)
    STARS: 3, GRACE: 6, BOX_SAFE: 12, // the chase: locked stars; seconds nobody can bust you after a retry (from the fade-in) / in the box
    CHASE_T: 120, POOL_T: 300,        // the limits: the boulevard is sealed (the way round is ~800 m: 35-70 s at the wheel; the warning at one minute left) / the club is locked down (s)
    WPS: [{ x: 280, z: -140 }, { x: 70, z: -140 }, { x: 70, z: 70 }, { x: 280, z: 70 }], // the way round the roadblock: into the city and back to the sea
    BLOCK: { x: 280, z: -102, h: Math.PI }, // the roadblock on Ocean Drive, facing the NOX
    VILLA: { x: 902, z: 0 }, ARRIVE_R: 15, // the end of the causeway on Key Island
    SUB_T0: 1.1, SUB_CH: 0.06,        // subtitles: seconds on screen = SUB_T0 + SUB_CH per character (min 2.3 s, touch +10%)
  },

  /* ======================================================================= lifecycle */
  // behind the loading screen (Heist.start awaits it): the scanned Gefen + the NOX, the sky / textures, the news set's
  // images and clip. Never rejects, never hangs the loading screen (everything has a fallback).
  preload(H, prog) {
    const jobs = []; let n = 0;
    const add = p => jobs.push(Promise.resolve(p).catch(() => false).then(v => { n++; if (prog) { try { prog(n / jobs.length); } catch (e) {} } return v; }));
    for (const k of ['HHD', 'HReal', 'HNews']) { const M = window[k]; if (M && M.load) { try { add(M.load(H)); } catch (e) { console.error(e); } } }
    for (const f of ['crew3_faces.jpg', 'm3/art_la.jpg']) add(new Promise(res => { const im = new Image(); im.onload = im.onerror = () => res(true); im.src = 'assets/' + f; }));
    return Promise.race([Promise.all(jobs), new Promise(res => setTimeout(res, 30000))]);
  },
  begin(H, free) {
    this.stop();
    this.H = H; this.active = true; this.run++;
    this.flags = {}; this.jobs = []; this.subs = []; this.sub = null; this._subGap = 9; this._subLast = null; this.hold = null; this.freeze = 0; this.shotS = null; this.safe = false; this.failing = false;
    this.cp = null; this.car = null; this.lux = null; this.gef = null; this.goal = null; this.rb = []; this.box = null; this.seated = false; this.cock = null; this.cockView = false; this.doorA = null; this.rider = null; this.pk = null;
    this.newsRes = null; this.poolRes = null; this.villaRes = null; this.airRes = null; this.chase = null;
    this.stats = { retries: 0, chaseT: 0, seenT: 0, cops: 0, jump: 0 };
    this._objSig = ''; this._mk = ''; this._filter = ''; this._camFn = this._camFn || ((dt, c) => this._camApply(dt, c)); this._postFn = this._postFn || ((dt, c) => this.camPost(dt, c));
    this.lab = !!(H.opts && H.opts.lab);
    this.mod = { preUpdate: dt => this.pre(dt), update: dt => this.tick(dt) };
    (H.mods || (H.mods = [])).unshift(this.mod); // first: a staged shot swallows the input before anything reads it
    HMission.allowCrime = false; HMission.mode = 'story'; this.mode = 'story';
    if (this.lab) { this.startLab(); return; }
    H.camPost = this._postFn;
    this.ui();
    HHud.fade(1, 0);
    this.cityBase();
    const cp = H.opts && H.opts.cp;
    if (cp && this.CPS.indexOf(cp) >= 0) { this.cp = cp; this.restore(); this.at(0.5, () => HHud.fade(0, 0.8)); return; }
    this.startNews();
  },
  startLab() { // a bare sunset boulevard: the hero and a car at Gefen's spot (the modules' own harnesses build on it)
    const H = this.H, s = this.startPt();
    H.spawnPlayer(s.x, s.z, s.h); H.setPlayerCar(H.makeCar('sports', s.x + 3, s.z - 4, 0));
    HWorld.dry = false; H.tod = 1; H.todTarget = null; H.applyTod(); HAI.maxTraffic = 8; HAI.patrols = 0; H.state = 'play';
  },
  stop() {
    const H = this.H;
    this.run++; this.jobs = []; this.subs = []; this.sub = null; this.hold = null; this.freeze = 0; this.safe = false; this.failing = false;
    this._unstash();
    this.cockOff(); this.poseAs(null); this.dropBlocks(); this.roofLook(false);
    if (H) {
      if (H.camOverride === this._camFn) H.camOverride = null;
      if (H.camPost === this._postFn) H.camPost = null;
      if (H.mods) H.mods = H.mods.filter(m => m !== this.mod);
      if (H.canvas) H.canvas.style.filter = '';
      H.pausable = false;
    }
    this.cineFx(null);
    for (const k of ['HNews', 'HVilla', 'HAir']) { const M = window[k]; if (M && M.active && M.close) { try { M.close(); } catch (e) { console.error(e); } } }
    for (const k of ['HPool', 'HBeach']) { const M = window[k]; if (M && M.clear && (M.built || M.active)) { try { M.clear(); } catch (e) { console.error(e); } } }
    if (typeof HExtras !== 'undefined') HExtras.noHeli = false;
    if (window.HAudio) { try { if (HAudio.engineVoice) HAudio.engineVoice(null); if (HAudio.underwater) HAudio.underwater(0, 0); if (HAudio.muffle) HAudio.muffle(0); if (HAudio.jet) HAudio.jet({ on: false }); HAudio.ambience(0, {}); } catch (e) {} }
    this.dropGefen();
    this.shotS = null; this.mod = null; this.car = null; this.lux = null; this.rb = []; this.box = null; this.chase = null; this.rider = null; this.pk = null;
    if (HHud.el) HHud.el.classList.remove('c3-cine', 'c3-drive', 'c3-quiet', 'c3-sky', 'c3-on', 'c3-car');
    if (this.$ && this.$.root) this.$.root.remove();
    this.$ = null; this._objSig = ''; this._mk = '';
    const r = document.getElementById('hresults'); if (r && r.classList.contains('c3-res')) r.remove();
    if (typeof HMission !== 'undefined' && HMission.story === 'crew3') { HMission.route = null; HMission.goal = null; }
    this.active = false; this.H = null;
  },

  /* ======================================================================= helpers */
  at(sec, fn) { const j = { t: sec, fn, run: this.run }; this.jobs.push(j); return j; },
  sfx(name, o) { if (window.HAudio) { try { HAudio.sfx(name, o); } catch (e) {} } },
  music(track, k) { if (!window.HAudio) return; try { if (track !== undefined) HAudio.music(track && this.hasTrack(track) ? track : track ? 'drive' : null); if (k !== undefined) HAudio.musicIntensity(k); } catch (e) {} },
  hasTrack(n) { return !!(window.HAudio && HAudio.tracks && HAudio.tracks.indexOf(n) >= 0); },
  bed(o, lvl) { if (window.HAudio) { try { HAudio.ambience(lvl === undefined ? 0.6 : lvl, o || {}); } catch (e) {} } },
  real(preset) { if (window.HReal && HReal.enable) { try { HReal.enable(this.H, preset); return true; } catch (e) { console.error(e); } } return false; },
  cineFx(o) { if (window.HReal && HReal.on && HReal.cine) { try { if (o) HReal.cine(o); else HReal.cine(); } catch (e) {} } },
  nameOf(id) { const k = ['yoav', 'hadar', 'ido'].indexOf(id) >= 0 ? 'cr_s_' + id : id === 'nehorai' || id === 'dolev' ? 'c2_n_' + id : 'c3_n_' + id, s = t(k); return s && s !== k ? s : id; },
  spd(v) { return v ? Math.hypot(v.vx, v.vz) : 0; },
  ltr(s) { return LANG === 'he' ? '⁦' + s + '⁩' : s; },
  clock(s) { s = Math.max(0, s || 0); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); },
  startPt() { return (window.HBeach && HBeach.start) || { x: 271.7, z: -176.2, h: Math.PI }; },
  carPt() { return (window.HBeach && HBeach.carSpot) || { x: 274.5, z: -178.6, h: 0 }; },
  gatePt() { return (window.HPool && HPool.gate) || { x: 288, z: 165 }; },
  pickPt() { return (window.HPool && HPool.pickup) || { x: 286, z: 205, h: Math.PI }; },
  inNox() { const p = this.H.player; return !!(p && p.inCar && p.inCar === this.car); },
  inLux() { const p = this.H.player; return !!(p && p.inCar && p.inCar === this.lux); },
  cop(x, z, h) { try { return HAI.spawnPolice(HMission.ctx(), { at: { x, z, h } }); } catch (e) { console.error(e); return null; } },
  // car-local point (f metres ahead, l metres to the driver's side, at height y) -> world
  P(v, f, l, y) { const s = Math.sin(v.h), c = Math.cos(v.h); return { x: v.x + l * c + f * s, y: y || 0, z: v.z - l * s + f * c }; },
  marker(x, z, col) {
    // up close the place itself (and the E prompt) is the cue: the tall beam would stand across the whole frame
    const p = this.H && this.H.player, q = p && (p.inCar || p);
    if (x !== null && x !== undefined && q && Math.hypot(q.x - x, q.z - z) < 14) x = null;
    const k = x === null || x === undefined ? 'off' : x.toFixed(1) + ',' + z.toFixed(1) + ',' + (col || 0);
    if (k === this._mk) return; this._mk = k;
    if (k === 'off') this.H.setMarker(null); else this.H.setMarker(x, z, col);
  },
  helpFor(text, sec, step) {
    HHud.help(text);
    if (sec) this.at(sec, () => { if (step && this.step !== step) return; const el = HHud.$ && HHud.$.help; if (el && el.textContent === text) HHud.help(''); });
  },
  stageIn() { if (window.HCrew && HCrew.active) { HCrew.closeWheel(false); if (HCrew.focus && HCrew.focus.on) HCrew.setFocus(false); } },
  clearSet(x, z, r) { for (const v of HAI.traffic.slice()) if (Math.hypot(v.x - x, v.z - z) < r) { const i = HAI.traffic.indexOf(v); if (i >= 0) HAI.traffic.splice(i, 1); HVehicle.remove(v); } },
  // staged shots on the pavement: the strollers of that stretch stay out of the lens (back at a cut, never in view)
  walkers(off) { const B = window.HBeach; if (!B || !B.people) return; for (const o of B.people) { if (o.kind !== 'walk' && o.kind !== 'jog') continue; o.hide = !!off && o.x < 279 && o.z > -232 && o.z < -128; } },
  holdCar(v, x, z, h) { this.hold = v ? { v, x: x === undefined ? v.x : x, z: z === undefined ? v.z : z, h: h === undefined ? v.h : h } : null; },
  grace(sec, step) { this.safe = true; this.at(sec, () => { if (this.step === step) this.safe = false; }); },
  checkpoint(name, quiet) { this.cp = name; if (!quiet) { HHud.toast(t('h_checkpoint'), '#ffd23f'); this.sfx('checkpoint'); } },

  /* ---------- Gefen: the player's rig on the boulevard and in the pool (the scan when HHD is loaded) ---------- */
  makeGefen(x, z, h) {
    const H = this.H;
    if (!this.gef) { try { this.gef = H.makePerson('gefen'); } catch (e) { console.error(e); this.gef = H.makePerson('civ', { seed: 7 }); } }
    const rig = this.gef, g = rig.group;
    this.seated = false; this.poseAs(null);
    if (g.parent !== H.scene) H.scene.add(g);
    g.rotation.set(0, 0, 0); g.visible = true; if (rig.shadow) rig.shadow.visible = true;
    const old = H.player;
    if (!old || old.crew || old.rig !== rig) {
      if (old && !old.crew && old.rig && old.rig !== rig && old.rig.group.parent) old.rig.group.parent.remove(old.rig.group);
      H.player = { rig, hp: 100 };
    }
    H.spawnPlayer(x, z, h); H.player.hp = 100;
    try { if (rig.setOutfit && rig.outfitHD === 'robe') rig.setOutfit('hoodie'); if (rig.setShades) rig.setShades(false); if (rig.setWet) rig.setWet(0); if (rig.setPhone) rig.setPhone(false); if (rig.lookAt) rig.lookAt(null); if (rig.setHeadHidden) rig.setHeadHidden(false); rig.setPose('idle', 0, 1); } catch (e) {}
    H.syncPlayer();
    return rig;
  },
  dropGefen() {
    const rig = this.gef; this.gef = null; this.seated = false; if (!rig) return;
    try { if (rig.group.parent) rig.group.parent.remove(rig.group); if (rig.dispose) rig.dispose(); else if (rig.mesh && rig.mesh.skeleton) rig.mesh.skeleton.dispose(); } catch (e) {}
  },
  // a standing pose for the player's rig while the engine keeps asking for 'idle' (the phone at his ear in the staged shot)
  poseAs(name) {
    const rig = this.gef; if (!rig) return;
    if (!name) { if (rig._c3Pose) { rig.setPose = rig._c3Pose; rig._c3Pose = null; } return; }
    if (!rig._c3Pose) rig._c3Pose = rig.setPose;
    const base = rig._c3Pose, ok = !!(window.HModels && HModels.POSES && HModels.POSES.indexOf(name) >= 0);
    rig.setPose = function (n, tt, k) { return base.call(rig, ok && n === 'idle' ? name : n, tt, n === 'idle' ? 1 : k); };
  },
  // Gefen in the NOX's bucket seat (for the cockpit shots and the cockpit view; the canopy hides him from outside)
  seatGef(on) {
    const H = this.H, rig = this.gef, v = this.car; if (!rig) return;
    if (on && v && v.rig && v.rig.group.parent) {
      const par = v.rig.body || v.rig.group, s = (v.rig.seats && (v.rig.seats.driver || v.rig.seats[0])) || [0.4, 0.42, 0.1];
      const sx = s.x !== undefined ? s.x : s[0], sy = s.y !== undefined ? s.y : s[1], sz = s.z !== undefined ? s.z : s[2];
      if (rig.group.parent !== par) par.add(rig.group);
      rig.group.position.set(sx, sy - (rig.seatHeight || 0.44), sz); rig.group.rotation.set(0, 0, 0); rig.group.visible = true;
      if (rig.shadow) rig.shadow.visible = false;
      try { rig.setPose(this.drivePose(), H.time, 1); } catch (e) {}
      this.seated = true; return;
    }
    if (this.seated || rig.group.parent !== H.scene) {
      this.seated = false; if (rig.setHeadHidden) rig.setHeadHidden(false);
      H.scene.add(rig.group); rig.group.rotation.set(0, 0, 0);
      const p = H.player; if (p && p.rig === rig) { rig.group.visible = !p.inCar; if (!p.inCar) H.syncPlayer(); }
      if (rig.shadow) rig.shadow.visible = true;
    }
  },
  drivePose() { return window.HModels && HModels.POSES && HModels.POSES.indexOf('drive') >= 0 ? 'drive' : 'sit'; },
  cockOff() { const v = this.car; this.cock = null; if (v && window.HHD && HHD.cockpitCam) { try { HHD.cockpitCam(v, null); } catch (e) {} } },
  // Heist.camPost: after the engine's own camera, before the render (the in-car shots and the cockpit view)
  camPost(dt, c) {
    if (!this.active || !this.car || !(window.HHD && HHD.cockpitCam)) return;
    const H = this.H, mode = this.cock || (this.cockView && this.inNox() && H.state === 'play' && !this.freeze ? 'pov' : null);
    if (!mode) { if (this._cockOn) { this._cockOn = false; this.cockOff(); if (!this.cock && !this.freeze) this.seatGef(false); } return; }
    if (!this.car.rig || !this.car.rig.isNox) return;
    if (!this.seated) this.seatGef(true);
    this._cockOn = true;
    try { HHD.cockpitCam(this.car, c, H.realDt || dt, { mode, look: this.car.inp ? -(this.car.inp.steer || 0) * 0.5 : 0, hold: true }); } catch (e) { console.error(e); this.cock = null; this.cockView = false; }
  },

  /* ---------- GPS + objectives ---------- */
  setObj(key, cur) {
    const sig = key + '|' + (cur || '') + '|' + LANG;
    if (sig === this._objSig) return; this._objSig = sig;
    const i = this.OBJ.indexOf(key), lines = [];
    for (let k = Math.max(0, i - 1); k < Math.min(this.OBJ.length, i + 2); k++) lines.push({ t: k === i && cur ? t(cur) : t('c3_o_' + this.OBJ[k]), done: k < i, cur: k === i });
    HHud.setObjective(t('c3_title'), lines);
  },
  // the route: to the next way-point, then along the rest of them, then to the goal
  updateRoute(pos) {
    const G = this.goal; if (!G) { HMission.route = null; return; }
    const W = this.chase && this.step === 'chase' ? this.C.WPS.slice(this.chase.wp) : [], pts = W.concat([G]);
    let out = [], a = pos;
    for (const b of pts) { const seg = HMission.computeRoute(a.x, a.z, b.x, b.z) || [{ x: a.x, z: a.z }, { x: b.x, z: b.z }]; out = out.concat(out.length ? seg.slice(1) : seg); a = b; }
    // the search starts at the road node nearest the car, which can be behind it: no hook backwards at the start
    while (out.length > 2 && (out[1].x - out[0].x) * (out[2].x - out[1].x) + (out[1].z - out[0].z) * (out[2].z - out[1].z) < 0) out.splice(1, 1);
    HMission.route = out;
  },

  /* ---------- staged shots (Heist.camOverride, function form: a slow dolly between two poses, or a path) ---------- */
  shot(o) { this.stageIn(); this.shotS = Object.assign({ t: 0, dur: 4, fov: 50 }, o); this.H.camOverride = this._camFn; this.cine(true); },
  cine(on) { if (HHud.el) HHud.el.classList.toggle('c3-cine', !!on); },
  quiet(on) { if (HHud.el) HHud.el.classList.toggle('c3-quiet', !!on); },
  endShot() {
    const H = this.H; this.shotS = null; this.cine(false);
    if (H && H.camOverride === this._camFn) H.camOverride = null;
    if (H && H.canvas && this._filter) { H.canvas.style.filter = ''; this._filter = ''; }
  },
  _camApply(dt, c) {
    const s = this.shotS, H = this.H; if (!s) return;
    s.t += H.realDt || dt;
    const u = HX.clamp(s.t / s.dur, 0, 1), e = u * u * (3 - 2 * u);
    if (s.path) { s.path(u, c); H.cam.x = c.position.x; H.cam.y = c.position.y; H.cam.z = c.position.z; return; }
    const f = s.from, g = s.to || s.from, A = s.look, B = s.look2 || s.look;
    c.position.set(f.x + (g.x - f.x) * e, f.y + (g.y - f.y) * e, f.z + (g.z - f.z) * e);
    c.fov = s.fov + ((s.fov2 || s.fov) - s.fov) * e; c.updateProjectionMatrix();
    c.lookAt(A.x + (B.x - A.x) * e, A.y + (B.y - A.y) * e, A.z + (B.z - A.z) * e);
    H.cam.x = c.position.x; H.cam.y = c.position.y; H.cam.z = c.position.z;
  },
  // the follow camera straight behind whoever the player is now (after a staged shot)
  snapCam() {
    const H = this.H, p = H.player; if (!p) return;
    if (window.HCrew && HCrew.active) { HCrew.snapCam(); return; }
    H.cam.yaw = p.inCar ? p.inCar.h : p.h; H.cam.pitch = 0.22; H.cam.manualT = 0;
  },

  /* ---------- named subtitles with the portrait (in-engine dialogue; ph = over the phone's speaker) ---------- */
  say(id, key, delay, fn, o) { this.subs.push(Object.assign({ id, key, delay: delay || 0, fn }, o || {})); },
  // a cue: runs when the lines before it have been said (the staged shots cut on the dialogue, not on a clock)
  then(fn, delay) { this.subs.push({ cue: true, delay: delay || 0, fn }); },
  subClear() { this.subs = []; this.sub = null; this._subGap = 9; this._subLast = null; if (this.$) this.$.sub.classList.remove('on'); },
  subDur(txt) { const n = String(txt || '').replace(/[⁦-⁩]/g, '').length; return Math.max(2.3, this.C.SUB_T0 + n * this.C.SUB_CH) * (Input.touchMode ? 1.1 : 1); },
  subTick(rdt) {
    if (!this.$) return;
    if (this.sub) { this.sub.t += rdt; if (this.sub.t >= this.sub.dur) { this.sub = null; this.$.sub.classList.remove('on'); this._subGap = 0; } return; }
    const q = this.subs[0]; if (!q) return;
    this._subGap += rdt;
    if (this._subGap < (q.cue ? 0.2 : q.id === this._subLast ? 0.25 : 0.45)) return;
    if (q.delay > 0) { q.delay -= rdt; return; }
    this.subs.shift();
    if (q.cue) { try { q.fn(); } catch (e) { console.error(e); } return; }
    this._subLast = q.id;
    if (q.when && !q.when()) { this._subGap = 9; return; }
    const txt = t(q.key, q.vars) || '', $ = this.$, f = this.FACE[q.id];
    $.sub.style.setProperty('--ac', this.ACC[q.id] || '#fff');
    $.sub.classList.toggle('noface', !f); $.sub.classList.toggle('ph', !!q.ph);
    if (f) { $.subF.style.backgroundImage = `url(assets/${f[0]}.jpg)`; $.subF.style.backgroundSize = (f[2] * 100) + '% 100%'; $.subF.style.backgroundPosition = (f[2] > 1 ? f[1] / (f[2] - 1) * 100 : 0) + '% 0%'; }
    $.subN.textContent = this.nameOf(q.id) + (q.ph ? ' ' + t('c3_phone') : ''); $.subT.textContent = txt;
    $.sub.classList.add('on');
    this.sub = { t: 0, dur: this.subDur(txt) };
    if (q.ph) this.sfx('lockTick', { vol: 0.18 });
    if (q.fn) { try { q.fn(); } catch (e) { console.error(e); } }
  },

  /* ======================================================================= the frame */
  action(P) { return P.has('KeyE') || P.has('KeyF') || P.has('Enter') || P.has('NumpadEnter') || P.has('touchSpecial'); },
  spend(P) { for (const k of ['KeyE', 'KeyF', 'Enter', 'NumpadEnter', 'touchSpecial']) P.delete(k); },
  pre() { // mods.preUpdate: a staged shot swallows the player's input (Space / E / F / Enter / a tap on Skip skip it)
    if (!this.active) { this._skipReq = false; return; }
    const H = this.H, P = Input.pressed, p = H.player;
    if (this.freeze !== 1) {
      this._skipReq = false;
      if (H.state !== 'play' || !p || this.lab) return;
      // the cockpit view (V / C / the eye button) while driving the NOX
      if ((P.has('KeyV') || P.has('KeyC') || this._viewReq) && this.inNox() && this.car.rig && this.car.rig.isNox && (this.step === 'boxed' || this.step === 'chase')) { this.cockView = !this.cockView; this.sfx('lockTick', { vol: 0.4 }); }
      this._viewReq = false; P.delete('KeyV'); P.delete('KeyC');
      // on foot: the only car to get into is the story's (the NOX: our own scissor-door scene; the lux)
      if (!p.inCar && this.action(P)) {
        const own = this.step === 'toVilla' ? this.lux : this.car, near = own && own.rig.group.parent && !own.wrecked && Math.hypot(p.x - own.x, p.z - own.z) < 4.4;
        if (this.step === 'toCar') { this.spend(P); if (near) this.startEnter(); }
        else if (['boxed', 'chase', 'toVilla'].indexOf(this.step) >= 0 && !(near && H.nearestCar(3.6) === own)) this.spend(P);
      }
      return;
    }
    if ((this._skipReq || P.has('Space') || this.action(P)) && this.skippable()) { P.delete('Space'); this.spend(P); this.skipShot(); }
    this._skipReq = false;
    if (!this.active || this.freeze !== 1) return;
    const st = this._st = [];
    for (const k of this.KEYS) { if (Input.keys.has(k)) { st.push(k); Input.keys.delete(k); } Input.pressed.delete(k); }
    if (Input.sticks && Input.sticks.move) { this._stm = Input.sticks.move; Input.sticks.move = null; }
  },
  // a staged shot can be skipped once it has played a moment: its closing job runs now, with any earlier one
  skippable() { const j = this._skip; return !!(j && j.run === this.run && this.jobs.indexOf(j) >= 0 && this.shotS && this.shotS.t > 0.5); },
  skipShot() {
    const end = this._skip; this._skip = null;
    if (!end || end.run !== this.run || this.jobs.indexOf(end) < 0) return;
    this.subClear();
    const due = this.jobs.filter(j => j.run === this.run && j.t <= end.t).sort((a, b) => a.t - b.t);
    this.jobs = this.jobs.filter(j => due.indexOf(j) < 0);
    this._skipping = true;
    for (const j of due) { if (!this.active || j.run !== this.run) break; try { j.fn(); } catch (e) { console.error(e); } }
    this._skipping = false;
  },
  _unstash() {
    if (this._st) { for (const k of this._st) Input.keys.add(k); this._st = null; }
    if (this._stm) { if (Input.sticks && !Input.sticks.move) Input.sticks.move = this._stm; this._stm = null; }
  },
  tick(dt) { // mods.update (every simulated frame, any state): the job clock, holds, the door, the seated rig, subtitles
    if (!this.active) return;
    const H = this.H, rdt = H.realDt || dt;
    this._unstash();
    if (this.jobs.length) {
      const due = [];
      for (let i = this.jobs.length - 1; i >= 0; i--) { const j = this.jobs[i]; j.t -= rdt; if (j.t <= 0) { this.jobs.splice(i, 1); due.push(j); } }
      for (let i = due.length - 1; i >= 0; i--) { const j = due[i]; if (j.run === this.run && this.active) { try { j.fn(); } catch (e) { console.error(e); } } }
    }
    if (!this.active || this.lab) return;
    const hd = this.hold;
    if (hd && hd.v && H.state === 'play') {
      const v = hd.v, k = 1 - Math.exp(-(hd.soft || 7) * dt);
      v.x += (hd.x - v.x) * k; v.z += (hd.z - v.z) * k; v.h += HX.wrapAngle(hd.h - v.h) * k;
      v.vx = v.vz = 0; v.vF = v.vR = 0; v.w = 0; v.inp.throttle = 0; v.inp.handbrake = true;
      HVehicle.sync(v, 0);
    }
    const D = this.doorA;
    if (D && D.car && D.car.rig && D.car.rig.setDoor) {
      D.k += (D.to > D.k ? 1 : -1) * rdt / D.dur; const end = D.to > D.from ? D.k >= D.to : D.k <= D.to;
      if (end) { D.k = D.to; this.doorA = null; }
      const e = D.k * D.k * (3 - 2 * D.k); try { D.car.rig.setDoor('L', e); } catch (er) { this.doorA = null; }
    }
    if (this.seated && this.gef) { try { this.gef.setPose(this.drivePose(), H.time, 1); } catch (e) {} }
    if (this.pk) this.pkTick(rdt);
    if (this.freeze && H.state === 'play') HHud.prompt();
    if (this.$) {
      const sk = this.freeze === 1 && this.skippable(); if (this.$.skip.hidden === sk) this.$.skip.hidden = !sk;
      const vw = !!(Input.touchMode && !this.freeze && H.state === 'play' && this.inNox() && (this.step === 'boxed' || this.step === 'chase') && window.HHD && HHD.ready && !!(this.car.rig && this.car.rig.isNox)); if (this.$.view.hidden === vw) this.$.view.hidden = !vw;
      const ns = this.step === 'news' && !!this.flags.newsSkip && !H.paused; if (this.$.news.hidden === ns) this.$.news.hidden = !ns;
    }
    if (this.step === 'jump' || this.step === 'pool') this.poolTick(rdt);
    this.subTick(rdt);
  },

  // HMission.update -> here (street 'play' only)
  update(dt) {
    if (!this.active || this.lab || this.mode !== 'story') return;
    const H = this.H, p = H.player; if (!p) return;
    const pos = p.inCar || p;
    if (HHud.el && HHud.el.classList.contains('c3-car') !== !!p.inCar) HHud.el.classList.toggle('c3-car', !!p.inCar);
    this.routeT -= dt; if (this.routeT <= 0) { this.routeT = 0.5; this.updateRoute(pos); }
    switch (this.step) {
      case 'toCar': this.toCarTick(p); break;
      case 'boxed': case 'chase': this.chaseTick(dt, p, pos); break;
      case 'toVilla': this.driveTick(dt, p, pos); break;
    }
  },

  /* ======================================================================= 1: the news on Yoav's couch */
  cityBase() { // sunset, wet streets, the player (Gefen) at his spot from the first frame: the street exists under the news
    const H = this.H, s = this.startPt();
    HWorld.dry = false; H.tod = 1; H.todTarget = null; H.applyTod();
    HAI.reset(); HAI.maxTraffic = 0; HAI.patrols = 0;
    if (typeof HExtras !== 'undefined') HExtras.noHeli = true; // the only helicopter in this mission is CHANNEL 99's
    this.makeGefen(s.x, s.z, s.h);
    H.state = 'play'; this.freeze = 1;
  },
  startNews() {
    const H = this.H; this.step = 'news'; this._objSig = '';
    let ok = false;
    if (window.HNews) { try { ok = HNews.open(H, { active: 'yoav', onDone: r => this.afterNews(r) }); } catch (e) { console.error(e); ok = false; } }
    if (!ok) { this.afterNews({ jokes: 0, picks: [], time: 0, done: false }); return; }
    this.freeze = 0;
    try { this.flags.newsSkip = !!localStorage.getItem('kotc_crew3_seen'); } catch (e) {}
    this.at(0.3, () => { HHud.fade(0, 1.6); HHud.banner(t('c3_title'), t('c3_titleSub'), '', 3.8); this.sfx('whoosh'); });
  },
  skipNews() { // (only once the news has been watched to the end before)
    if (this.step !== 'news' || this.flags.newsOut) return;
    this.flags.newsOut = true; HHud.fade(1, 0.45);
    this.at(0.55, () => { let r = null; try { r = window.HNews && HNews.result ? HNews.result() : null; } catch (e) {} this.afterNews(Object.assign({ jokes: 0, picks: [] }, r || {}, { skipped: true })); });
  },
  afterNews(r) {
    if (!this.active || this.step !== 'news') return;
    this.newsRes = r || { jokes: 0, picks: [] };
    // the skip (offered once the news was watched to the end) keeps that watch's jokes: a convenience, not a penalty
    try {
      if (!(r && r.skipped)) { localStorage.setItem('kotc_crew3_seen', '1'); if (r) localStorage.setItem('kotc_crew3_jokes', JSON.stringify({ n: r.jokes || 0, m: (r.picks || []).length })); }
      else if (!r.jokes) { const k = JSON.parse(localStorage.getItem('kotc_crew3_jokes') || 'null'); if (k) this.newsRes = Object.assign({}, r, { jokes: k.n || 0, pickN: k.m || 0 }); }
    } catch (e) {}
    this.step = 'newsOut'; HHud.fade(1, 0);
    this.at(0, () => this.startSwitch(false)); // after HNews has finished its own frame
  },

  /* ======================================================================= 2: the switch: up out of the city, down on the boulevard */
  // the living street: the golden look, the beach set's crowd, the club, Gefen at his spot, the NOX at the kerb
  cityLive(o) {
    const H = this.H, s = this.startPt(), c = this.carPt(); o = o || {};
    if (window.HNews && HNews.active) HNews.close();
    H.state = 'play'; H.interior = null; H.timeScale = 1;
    HWorld.dry = false; H.tod = 1; H.todTarget = null; H.applyTod();
    this.real('golden');
    try { if (window.HBeach) { if (o.fresh && HBeach.built) HBeach.clear(); HBeach.build(H); } } catch (e) { console.error(e); }
    try { if (window.HPool) HPool.build(H); } catch (e) { console.error(e); }
    this.rb = []; this.box = null;
    HAI.reset(); HAI.maxTraffic = 0; HAI.patrols = 0; HAI.lockWanted = 0;
    if (typeof HExtras !== 'undefined') HExtras.noHeli = true;
    this.cockOff(); this.cockView = false; this.doorA = null;
    if (window.HCrew && HCrew.active) HCrew.stop();
    this.rider = null;
    this.makeGefen(s.x, s.z, s.h);
    this.walkers(!o.fresh && o.nox !== false);
    if (this.lux) { this.dropCar(this.lux); this.lux = null; }
    if (this.car && (o.nox === false || this.car.wrecked || !this.car.rig.group.parent || (window.HPool && HPool.sunk === this.car))) { if (!(window.HPool && HPool.sunk === this.car)) this.dropCar(this.car); this.car = null; }
    if (o.nox !== false) {
      if (!this.car) this.car = H.makeCar('nox', c.x, c.z, c.h);
      const v = this.car; v.x = c.x; v.z = c.z; v.h = c.h; v.vx = v.vz = 0; v.vF = v.vR = 0; v.w = 0; v.inp.throttle = 0; v.inp.steer = 0; v.inp.handbrake = true;
      if (HVehicle.repair) HVehicle.repair(v);
      HVehicle.sync(v, 0); H.setPlayerCar(v);
      if (v.rig.setDoor) v.rig.setDoor('L', 0);
      if (v.rig.setLights) v.rig.setLights(true);
    } else { H.car = null; HVehicle.player = null; }
    this.bed({ beach: 1 }); this.music(null);
    this.goal = null; HMission.route = null; this.marker(null); this._objSig = '';
    HHud.setObjective('', []); HHud.help(''); HHud.prompt();
  },
  dropCar(v) {
    const H = this.H; if (!v) return;
    if (H.car === v) { H.car = null; HVehicle.player = null; }
    if (H.cars) H.cars = H.cars.filter(o => o !== v); if (H.parked) H.parked = H.parked.filter(o => o !== v);
    try { HVehicle.remove(v); } catch (e) {}
  },
  startSwitch(restored) {
    const H = this.H;
    HHud.fade(1, 0);
    this.cityLive({ fresh: restored });
    this.cp = 'news';
    this.step = 'sky'; this.freeze = 1;
    const o = this.shotOpen();
    if (restored) { // a retry: straight to Gefen at the café
      H.camOverride = { x: o.x, y: o.y, z: o.z, lx: o.lx, ly: o.ly, lz: o.lz, fov: o.fov };
      this.at(0.45, () => { HHud.fade(0, 0.7); this.gefenScene(); });
      return;
    }
    // GTA-style: straight up out of the city, across it, down on the boulevard (the picture drained of colour up high)
    const A = this.C.APT, ss = (a, b, x) => { const u = HX.clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
    const hx = o.x + 7, hz = o.z + 16; // the drop starts over the road, clear of the palms and the awnings
    const path = (u, c) => {
      const up = ss(0, 0.3, u), go = ss(0.18, 0.72, u), dn = ss(0.6, 1, u), on = ss(0.7, 1, u);
      const top = 70 + 270 * up;
      const x0 = A.x + (hx - A.x) * go, z0 = A.z + (hz - A.z) * go;
      const x = x0 + (o.x - x0) * on, z = z0 + (o.z - z0) * on, y = top + (o.y - top) * dn;
      c.position.set(x, y, z);
      const k = ss(0.74, 1, u), dx = x, dy = y - 80, dz = z - 2.5; // looking down, the top of the frame to the south (the way the shot ends)
      c.fov = 58 + (o.fov - 58) * dn; c.updateProjectionMatrix();
      c.lookAt(dx + (o.lx - dx) * k, dy + (o.ly - dy) * k, dz + (o.lz - dz) * k);
      const g = Math.sin(Math.PI * HX.clamp(u / 0.86, 0, 1)), f = g > 0.02 ? `saturate(${(1 - 0.72 * g).toFixed(2)}) brightness(${(1 + 0.08 * g).toFixed(2)})` : '';
      if (f !== this._filter && H.canvas) { H.canvas.style.filter = f; this._filter = f; }
    };
    this.shot({ path, dur: this.C.SKY, fov: 58 });
    this.roofLook(true);
    if (HHud.el) HHud.el.classList.add('c3-sky');
    this.at(0.4, () => { HHud.fade(0, 0.55); this.sfx(this.has('skyWhoosh') ? 'skyWhoosh' : 'whoosh', { duration: this.C.SKY - 0.7 }); });
    this.at(0.4 + this.C.SKY * 0.62, () => this.sfx('switchDown'));
    this._skip = this.at(0.4 + this.C.SKY, () => { if (HHud.el) HHud.el.classList.remove('c3-sky'); this.gefenScene(); });
  },
  has(n) { return !!(window.HAudio && HAudio.sfxNames && HAudio.sfxNames.indexOf(n) >= 0); },
  // the sky switch looks straight down on the city: the roofs get gravel, tar seams and patched membrane in the low
  // sun instead of the night roofs' flat near-black (put back as the camera lands on the boulevard)
  roofLook(on) {
    const m = window.HWorld && HWorld.mats && HWorld.mats.roof; if (!m || !this.H) return;
    const lin = hex => new this.H.T.Color(hex).convertSRGBToLinear();
    if (on && !this._roof) {
      this._roof = { c: m.color.clone(), map: m.map, r: m.roughness, e: m.emissive ? m.emissive.clone() : null };
      m.color.copy(lin(0xc9bfb3)); m.map = this._roofTex || (this._roofTex = this.roofTex()); m.roughness = 0.97; if (m.emissive) m.emissive.copy(lin(0x2a221c)); m.needsUpdate = true;
    } else if (!on && this._roof) {
      const o = this._roof; this._roof = null; m.color.copy(o.c); m.map = o.map; m.roughness = o.r; if (m.emissive && o.e) m.emissive.copy(o.e); m.needsUpdate = true;
    }
  },
  roofTex() {
    const T = this.H.T, c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#9d958b'; x.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 14000; k++) { const v = Math.random() * 70 - 35, a = 0.35 + Math.random() * 0.4; x.fillStyle = `rgba(${157 + v},${149 + v},${139 + v},${a})`; x.fillRect(Math.random() * 256, Math.random() * 256, 1 + (Math.random() < 0.3), 1); }
    for (let k = 0; k < 7; k++) { x.fillStyle = `rgba(${k % 2 ? 205 : 120},${k % 2 ? 198 : 112},${k % 2 ? 186 : 104},0.32)`; x.fillRect(Math.random() * 200, Math.random() * 200, 30 + Math.random() * 60, 20 + Math.random() * 50); }
    x.strokeStyle = 'rgba(38,34,32,0.55)'; x.lineWidth = 2;
    for (let k = 0; k <= 4; k++) { x.beginPath(); x.moveTo(k * 64, 0); x.lineTo(k * 64, 256); x.stroke(); x.beginPath(); x.moveTo(0, k * 64 + 20); x.lineTo(256, k * 64 + 20); x.stroke(); }
    for (let k = 0; k < 5; k++) { const px = 20 + Math.random() * 210, py = 20 + Math.random() * 210; x.fillStyle = 'rgba(60,56,54,0.7)'; x.fillRect(px, py, 9, 9); x.fillStyle = 'rgba(200,196,190,0.6)'; x.fillRect(px + 2, py + 2, 5, 5); } // vents
    const tx = new T.CanvasTexture(c); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.encoding = T.sRGBEncoding; tx.anisotropy = 4; return tx;
  },
  shotOpen() { return (window.HBeach && HBeach.shots && HBeach.shots.opening) || { x: 270.9, y: 1.8, z: -171.4, lx: 275.4, ly: 1.0, lz: -187.0, fov: 55 }; },

  /* ======================================================================= 3: Gefen on the boulevard, the NOX, the box */
  gefenScene() {
    const H = this.H, o = this.shotOpen(), rig = this.gef;
    if (H.canvas && this._filter) { H.canvas.style.filter = ''; this._filter = ''; }
    if (HHud.el) HHud.el.classList.remove('c3-sky');
    this.roofLook(false);
    this.step = 'gefen'; this.freeze = 1;
    try { if (rig.setPhone) rig.setPhone(true); } catch (e) {}
    this.poseAs('phone');
    // first his face: a slow push-in from the kerb side, the low sun keying him (the friend from the photo, phone at
    // his ear) with the name card in the lower third; then the video's shot, easing in over his shoulder
    const s = this.startPt(), g = { x: s.x, z: s.z, h: s.h };
    this.shot({ from: this.P(g, 2.7, -0.75, 1.5), to: this.P(g, 2.05, -0.5, 1.47), look: this.P(g, 0, 0.05, 1.42), look2: this.P(g, 0, 0, 1.52), dur: 3.8, fov: 36, fov2: 33 });
    this.cineFx({ dof: { focus: rig.group, range: 2.2, max: 7 }, shake: 0.2, ease: 0.5 });
    this.at(0.5, () => HHud.banner(t('c3_nameG'), t('c3_whereG'), 'c3-lt', 3.1));
    this.at(3.8, () => { if (this.step !== 'gefen') return;
      this.shot({ from: { x: o.x, y: o.y, z: o.z }, to: { x: o.x + 0.3, y: o.y - 0.14, z: o.z - 1.1 }, look: { x: o.lx, y: o.ly, z: o.lz }, look2: { x: o.lx - 0.7, y: o.ly + 0.25, z: o.lz }, dur: 8, fov: o.fov, fov2: o.fov - 6 });
      this.cineFx({ dof: { focus: rig.group, range: 4.5, max: 6 }, shake: 0.3, ease: 0.6 }); });
    this.say('gefen', 'c3_g1', 0.9); this.say('yoav', 'c3_g2', 0, null, { ph: 1 }); this.say('gefen', 'c3_g3'); this.then(() => this.toCar(), 0.1);
    this._skip = this.at(this.C.GEFEN, () => this.toCar());
  },
  toCar() {
    const H = this.H; if (this.step !== 'gefen') return;
    this.jobs = this.jobs.filter(j => j !== this._skip); this._skip = null;
    this.endShot(); this.cineFx(null); this.freeze = 0; this.hold = null; this.step = 'toCar';
    H.cam.yaw = Math.PI * 1.11; H.cam.pitch = 0.2; H.cam.manualT = 0; // from the kerb: him, the NOX beyond, the café out of the lens
    this.setObj('car');
    this.helpFor(t(Input.touchMode ? 'c3_helpWalkT' : 'c3_helpWalk'), 9, 'toCar');
    this.say('yoav', 'c3_g4', 0.6, null, { ph: 1 }); this.say('gefen', 'c3_g5');
    this.at(16, () => { if (this.step === 'toCar') HHud.toast(t('c3_hintCar'), '#ffd23f'); });
  },
  toCarTick(p) {
    const v = this.car; if (!v) return;
    const d = this.P(v, 0.2, 1.7, 0); this.marker(d.x, d.z, 0xffc94a);
    this.goal = null;
    if (!p.inCar && Math.hypot(p.x - v.x, p.z - v.z) < 4.4) { HMission.promptBusy = true; HHud.prompt(Input.touchMode ? '🚗' : 'E', t('c3_p_enter')); }
    if (p.inCar === v) this.startChase(false); // (he got in some other way)
  },
  // E at the NOX: the scissor door rises, he drops into the bucket seat, the V12 wakes up, the door comes down, and
  // through the windscreen the two cruisers slide in
  startEnter() {
    const H = this.H, v = this.car, p = H.player, rig = this.gef, C = this.C;
    if (!v || this.step !== 'toCar') return;
    this.step = 'enter'; this.freeze = 1; this.subClear(); this.marker(null); HHud.prompt(); HHud.help(''); if (HHud.hideBanner) HHud.hideBanner();
    this.poseAs(null); try { if (rig.setPhone) rig.setPhone(false); } catch (e) {}
    this.holdCar(v);
    // (cut on action) he stands at the driver's door, a step back from the door's swing
    const d = this.P(v, -0.45, 1.95, 0); p.x = d.x; p.z = d.z; p.vx = p.vz = 0; p.h = Math.atan2(v.x - p.x, v.z + 0.3 - p.z); H.syncPlayer();
    const A = this.P(v, 5.2, 4.3, 0.78), B = this.P(v, 4.5, 3.6, 1.0), L = this.P(v, 0.2, 0.9, 0.95), L2 = this.P(v, 0.1, 0.5, 0.9);
    this.shot({ from: A, to: B, look: L, look2: L2, dur: 1.5, fov: 40, fov2: 38 });
    this.cineFx({ dof: { focus: v.rig.group, range: 3.5, max: 7 }, shake: 0.25, ease: 0.4 });
    this.at(0.2, () => { this.doorA = { car: v, k: 0, from: 0, to: 1, dur: 0.95 }; this.sfx(this.has('scissorDoor') ? 'scissorDoor' : 'door'); });
    this.at(1.45, () => { // inside: seated, the door still up behind him
      if (!p.inCar) H.enterCar(v);
      this.seatGef(true); this.cock = 'side';
    });
    this.at(2.0, () => { this.doorA = { car: v, k: 1, from: 1, to: 0, dur: 0.8 }; this.sfx(this.has('scissorDoor') ? 'scissorDoor' : 'door', { close: true }); });
    this.at(2.85, () => this.sfx(this.has('carDoorThunk') ? 'carDoorThunk' : 'door'));
    this.at(3.1, () => this.sfx(this.has('hyperStart') ? 'hyperStart' : 'engineStart'));
    // the rest cuts on the lines: his face as Yoav answers, the windscreen as the cruisers slide in, the box from outside
    this.say('gefen', 'c3_g6', 3.7, () => this.at(1.7, () => { if (this.step === 'enter' && this.cock === 'side') this.cock = 'face'; }));
    this.say('yoav', 'c3_g6b', 0, () => this.at(0.8, () => { if (this.step === 'enter' && this.cock) { this.cock = 'pov'; this.boxIn(); } }), { ph: 1 });
    this.then(() => { // outside: the box from behind the NOX
      if (this.step !== 'enter') return;
      this.walkers(false);
      if (!this.box) this.boxIn();
      this.cock = null; this.cockOff();
      const s = (window.HBeach && HBeach.shots && HBeach.shots.boxin) || this.P(v, -6, 7, 2.1), a = this.P(v, 9.6, 0.5, 0.9);
      this.shot({ from: { x: s.x, y: s.y, z: s.z }, to: { x: s.x - 0.5, y: s.y - 0.25, z: s.z + 1.2 }, look: { x: a.x, y: 0.9, z: a.z }, dur: 7.5, fov: 50, fov2: 46 });
      this.cineFx({ dof: { focus: v.rig.group, range: 9, max: 5 }, shake: 0.5, ease: 0.3 });
      this.sfx('megaphone', { vol: 0.9 });
      this.say('cop', 'c3_cop1', 0.1); this.say('gefen', 'c3_g7'); this.then(() => this.endEnter(), 0.1);
    }, 1.5);
    this._skip = this.at(C.ENTER, () => this.endEnter());
  },
  endEnter() {
    const H = this.H, v = this.car, p = H.player; if (this.step !== 'enter' || !v) return;
    this.jobs = this.jobs.filter(j => j !== this._skip); this._skip = null;
    if (!p.inCar) H.enterCar(v);
    if (!this.box) this.boxIn();
    this.doorA = null; if (v.rig.setDoor) v.rig.setDoor('L', 0);
    this.cock = null; this.cockOff(); this.seatGef(false);
    this.endShot(); this.cineFx(null); this.freeze = 0; this.hold = null; v.inp.handbrake = false;
    this.snapCam();
    this.startChase(false);
  },
  boxIn() {
    const v = this.car; if (this.box || !v) return;
    this.clearSet(v.x, v.z, 70);
    try { this.box = window.HBeach && HBeach.boxIn ? HBeach.boxIn(v, { cops: true }) : null; } catch (e) { console.error(e); }
    if (!this.box) { const a = this.P(v, 7, 1.5, 0), b = this.P(v, -9, 3.6, 0); this.cop(a.x, a.z, v.h + Math.PI / 2); this.cop(b.x, b.z, v.h); this.box = { cars: [] }; }
  },

  /* ======================================================================= 4: the chase under the news chopper */
  startChase(restored) {
    const H = this.H, v = this.car, C = this.C, p = H.player;
    this.subClear(); this._objSig = ''; this.walkers(false);
    this.checkpoint('chase', !!restored);
    this.chase = { t: 0, seen: 0, cops: 0, x0: v.x, z0: v.z, wp: 0, said: {}, hits: 0, warn: false, pool: false };
    HAI.maxTraffic = H.q === 'low' ? 5 : 8; HAI.patrols = 0;
    HAI.lockWanted = C.STARS; HAI.setWanted(C.STARS, 'heist');
    if (typeof HExtras !== 'undefined') HExtras.noHeli = true;
    try { if (window.HBeach && HBeach.heliTarget) HBeach.heliTarget(p, { keepWanted: true, pip: true }); } catch (e) { console.error(e); }
    if (!this.rb.length && window.HBeach && HBeach.roadblock) { try { const B = C.BLOCK, r = HBeach.roadblock(B.x, B.z, B.h, { width: 11 }); if (r) { this.rb.push(r); this.sealBlock(r); } } catch (e) { console.error(e); } }
    this.goal = this.gatePt(); this.routeT = 0;
    this.music('golden', 2);
    HHud.banner(t('h_wanted'), '', 'busted', 2.2);
    if (restored) { // back on the boulevard, rolling north, two cruisers on the tail
      v.x = 283.2; v.z = -196; v.h = 0; v.vx = 0; v.vz = 13; v.vF = 13; v.inp.handbrake = false; HVehicle.sync(v, 0);
      if (!p.inCar) { H.enterCar(v); }
      this.seatGef(false); this.snapCam();
      this.cop(283, -262, 0); this.cop(279.5, -282, 0); // ~70 m back: a beat to take in the street before they close in
      this.step = 'chase'; this.chase.x0 = -999; this.chase.retry = true; this.grace(C.GRACE + 1.1, 'chase'); // (counted from the end of the fade-in)
      Object.assign(this.chase.said, { y2: 1, y3: 1, n1: 1 }); // a retry: the directions only, the jokes were for the first time
      this.say('yoav', 'c3_y3', 1.2, null, { ph: 1 });
    } else {
      this.step = 'boxed'; this.safe = true;
      this.at(C.BOX_SAFE, () => { if (this.step === 'boxed' || this.step === 'chase') this.safe = false; });
      this.say('yoav', 'c3_y1', 0.2, null, { ph: 1 });
      this.at(7, () => { if (this.step === 'boxed') HHud.toast(t('c3_hintBox'), '#ffd23f'); });
    }
    this.setObj(this.step === 'boxed' ? 'escape' : 'club');
    let help = t(Input.touchMode ? 'c3_helpDriveT' : 'c3_helpDrive'); if (!(this.car && this.car.rig && this.car.rig.isNox)) help = help.replace(/ · (?:V|👁) [^·]*?(?= ·|$)/, ''); // no HD car (assets failed): no cockpit
    this.helpFor(help, 9);
  },
  chaseTick(dt, p, pos) {
    const H = this.H, v = this.car, K = this.chase, C = this.C, G = this.gatePt(); if (!v || !K) return;
    if (!this.failing && (v.wrecked || !v.rig.group.parent) && p.inCar !== v) { this.fail('wasted'); return; }
    if (v.wrecked && !this.flags.burnMsg) { this.flags.burnMsg = true; HHud.toast(t('c3_burn'), '#ff9a8a'); }
    K.t += dt;
    if (this.inNox()) this.sandDrag(v, dt);
    const sees =window.HBeach && HBeach.heliSees ? !!HBeach.heliSees(pos.x, pos.z) : true; if (sees) K.seen += dt;
    let n = 0; for (const c of HAI.police) if (!c.wrecked && Math.hypot(c.x - pos.x, c.z - pos.z) < 120) n++; K.cops = Math.max(K.cops, n);
    const dG = Math.hypot(pos.x - G.x, pos.z - G.z);
    if (this.step === 'boxed') {
      if (!this.inNox()) { this.setObj('escape', 'c3_o_back'); this.marker(v.x, v.z, 0xffc94a); return; }
      this.setObj('escape'); this.marker(null);
      if (Math.hypot(v.x - K.x0, v.z - K.z0) > 15) { this.step = 'chase'; this.at(1.5, () => { if (this.step === 'chase') this.safe = false; }); this._objSig = ''; }
      return;
    }
    // the way round: tick the way-points off as he passes them
    // (a later one counts for the ones before it: he found his own way through the city; north of the roadblock line,
    // any way-point further from the gate than he is counts as passed)
    for (let j = C.WPS.length - 1; j >= K.wp; j--) { const w = C.WPS[j]; if (Math.hypot(pos.x - w.x, pos.z - w.z) < 34 || (pos.z > C.BLOCK.z + 12 && dG < Math.hypot(w.x - G.x, w.z - G.z) - 30)) { K.wp = j + 1; this.routeT = 0; break; } }
    if (!this.inNox()) { this.setObj('club', 'c3_o_back'); this.marker(v.x, v.z, 0xffc94a); }
    else { this.setObj('club', dG < 150 ? 'c3_o_gate' : undefined); this.marker(G.x, G.z, 0xffc94a); }
    // Yoav on speaker, the couch behind him
    const S = K.said, once = (k, fn) => { if (!S[k]) { S[k] = 1; fn(); } };
    if (K.t > 1.2) once('y2', () => { this.say('yoav', 'c3_y2', 0, null, { ph: 1 }); this.say('hadar', 'c3_h1', 0.4, null, { ph: 1 }); });
    if (pos.z > -168 && pos.x > 262 && K.wp < 2) once('y3', () => { this.say('yoav', 'c3_y3', 0, null, { ph: 1 }); HHud.toast(t('c3_block'), '#ffd23f'); });
    if (K.wp >= 2 || K.t > 22 || (K.retry && K.t > 7)) once('y4', () => { this.say('yoav', 'c3_y4', 0.5, null, { ph: 1 }); if (!K.retry) { this.say('gefen', 'c3_g8'); this.say('dolev', 'c3_d1', 0.3, null, { ph: 1 }); } this.say('hadar', 'c3_h2', 0.6, null, { ph: 1 }); });
    if (K.wp >= 3 || K.t > 48) once('n1', () => { this.say('nehorai', 'c3_n1', 0.5, null, { ph: 1 }); this.say('gefen', 'c3_g9'); });
    if (v.damage > 0.25 && K.t > 6) once('i1', () => this.say('ido', 'c3_i1', 0.2, null, { ph: 1 }));
    if (dG < 150 && pos.x > 262 && this.inNox()) once('y5', () => { this.subClear(); this.say('yoav', 'c3_y5', 0, null, { ph: 1 }); this.say('gefen', 'c3_g10'); HHud.toast(t('c3_hintGate'), '#ffd23f'); });
    // the club opens up as he gets near: its gate launches the car by itself (HPool.jump)
    if (dG < 230 && !K.pool) { K.pool = true; this.openPool('jump'); }
    this.music(undefined, HAI.seen ? 3 : 2);
    if (!K.warn && K.t > C.CHASE_T - 60) { K.warn = true; HHud.toast(t('c3_timeWarn'), '#ff9a8a'); this.sfx('alarmTick'); }
    if (K.t > C.CHASE_T) this.fail('busted', 'c3_f_time');
  },

  /* ======================================================================= 5: the CORALINA: the jump, the pool, the search */
  openPool(from) {
    const H = this.H; let ok = false;
    const cbs = { from, music: false, onJump: () => this.onJump(), onLanded: () => this.onLanded(), onSpotted: () => this.onSpotted(),
      onCaught: () => this.fail('caught'), onExit: r => this.poolExit(r) };
    if (window.HPool) { try { ok = HPool.open(H, cbs); } catch (e) { console.error(e); ok = false; } }
    this.flags.noPool = !ok;
    return ok;
  },
  onJump() {
    const H = this.H, K = this.chase, v = this.car;
    if (!this.active || (this.step !== 'chase' && this.step !== 'boxed')) return;
    if (K) { this.stats.chaseT = K.t; this.stats.seenT = K.seen; this.stats.cops = K.cops; }
    this.stats.jump = Math.round(this.spd(v) * 3.6);
    this.step = 'jump'; this.safe = true; this.subClear(); this.say('yoav', 'c3_y6', 0.15, null, { ph: 1 }); this.goal = null; HMission.route = null; this.marker(null); HHud.help('');
    this.quiet(true);
    { const ow = HAI.onWanted; HAI.onWanted = null; try { HAI.lockWanted = 0; HAI.setWanted(0, 'pool'); } finally { HAI.onWanted = ow; } }
    this.cockView = false; this.cock = null; this.cockOff(); this.seatGef(false);
    try { if (window.HBeach && HBeach.pip) HBeach.pip(false); } catch (e) {}
    this.dropBlocks();
    H.pausable = true;
    this.music('party', 1);
    this.pool = { t: 0, said: {} };
  },
  onLanded() {
    const H = this.H; if (!this.active || (this.step !== 'jump' && this.step !== 'chase')) return;
    this.step = 'pool'; this.safe = false; H.pausable = false; this.quiet(false);
    this.checkpoint('pool');
    this.pool = this.pool || { t: 0, said: {} };
    try { if (window.HBeach && HBeach.heliTarget) HBeach.heliTarget(null); } catch (e) {}
    this.waitLux();
    this.say('gefen', 'c3_p1', 0.5); this.say('gefen', 'c3_p2', 2.2);
  },
  onSpotted() { this.music(undefined, 3); },
  // Ido's black lux at the street exit, lights on (the cast gets in at the cut)
  waitLux() {
    const H = this.H, s = this.pickPt();
    if (this.lux && this.lux.rig.group.parent && !this.lux.wrecked) return this.lux;
    try { this.lux = H.makeCar('lux', s.x, s.z, s.h, { color: 0x0b0b0e }); } catch (e) { console.error(e); this.lux = null; return null; }
    const v = this.lux; v.inp.handbrake = true; if (v.rig.setLights) v.rig.setLights(true); HVehicle.sync(v, 0);
    return v;
  },
  poolTick(rdt) {
    const H = this.H, P = this.pool; if (!P || this.step !== 'pool' || this.failing || H.state !== 'play') return;
    P.t += rdt;
    const S = P.said, HP = window.HPool;
    if (HP && HP.phase === 'search' && !S.cops) { S.cops = 1; this.say('gefen', 'c3_p3', 2.4); }
    if (HP && HP.disguised && !S.robe) { S.robe = 1; this.say('gefen', 'c3_p4', 1.4); this.music(undefined, 2); }
    if (H.camOverride && H.camOverride !== this._camFn && !H.camOverride.radar) H.camOverride.radar = true; // the club's play camera keeps the radar: Ido's blip at the street exit
    if (this.flags.noPool) { this.poolExit({}); return; }
    if (P.t > this.C.POOL_T) this.fail('caught', 'c3_f_pool');
  },
  dropBlocks() { for (const r of this.rb) { try { r.remove(); } catch (e) {} } this.rb = []; },
  // the roadblock closes Ocean Drive wall to wall: a second rank (a cruiser nosed onto each kerb, sawhorses on the
  // sidewalk and the promenade) and, right behind the line, a solid strip from the shop fronts to the sea wall, so
  // ramming it only wrecks the NOX: the way north is through the city (the beach's sea wall closes the east side)
  sealBlock(r) {
    const B = this.C.BLOCK, z = B.z, cars = [];
    for (const [x, dz, h] of [[272.8, 1.7, -Math.PI / 2 + 0.3], [288.6, 1.7, Math.PI / 2 - 0.3]]) {
      try { const v = HBeach.cruiser(x, z + dz, h); HBeach.toHAI(v); HBeach.copCars.push(v); r.cars.push(v); cars.push(v); } catch (e) { console.error(e); }
    }
    const src = r.group && r.group.children.find(o => o.type === 'Group');
    if (src) for (const x of [270.4, 291.7]) {
      const b = src.clone(); b.position.set(x, 0, z + 3.9); r.group.add(b);
      b.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'SphereGeometry' && r.flashers) r.flashers.push(o); });
    }
    const wall = HX.addBox(269.25, z + 3.6, 292.8, z + 4.2, 1.2, 'wall');
    const seal = { cars, remove: () => { HX.boxes = HX.boxes.filter(b => b !== wall); for (const [, a] of HX.cells) a.b = a.b.filter(b => b !== wall); } };
    this.rb.push(seal);
    return seal;
  },
  // dry beach sand: a 700 hp supercar on street tyres digs in and crawls (the only way round the roadblock's east end)
  sandDrag(v, dt) {
    if (!v || v.x < 293.6 || (v.z > 138 && v.z < 224)) return false;
    const k = Math.exp(-3.2 * dt); v.vx *= k; v.vz *= k;
    if (!this.flags.sandMsg) { this.flags.sandMsg = true; HHud.toast(t('c3_sand'), '#ffd23f'); }
    if (window.HFX3 && HFX3.puff && Math.hypot(v.vx, v.vz) > 3 && Math.random() < dt * 8) HFX3.puff(v.x - Math.sin(v.h) * 2, 0.2, v.z - Math.cos(v.h) * 2, 0, 0, 0.8);
    return true;
  },
  poolExit(r) {
    if (!this.active || this.step !== 'pool') return;
    this.poolRes = r || {}; this.step = 'poolOut'; this.freeze = 1; this.subClear();
    HHud.fade(1, 0.5);
    this.at(0.65, () => this.startDrive(false));
  },

  /* ======================================================================= 6: Ido's lux: the dusk drive to Key Island */
  startDrive(restored) {
    const H = this.H, s = this.pickPt(), r = this.poolRes || {}, C = this.C;
    if (window.HPool && HPool.active) HPool.close();
    HHud.fade(1, 0);
    H.state = 'play'; H.interior = null; H.timeScale = 1; H.pausable = false;
    this.endShot(); this.cineFx(null); this.subClear(); this.dropBlocks(); this.quiet(false);
    if (H.camOverride) H.camOverride = null;
    try { if (window.HBeach && HBeach.heliTarget) HBeach.heliTarget(null); } catch (e) {}
    HAI.reset(); HAI.lockWanted = 0; HAI.patrols = 0; HAI.maxTraffic = H.q === 'low' ? 6 : 10;
    this.checkpoint('drive', true);
    const v = this.waitLux(); if (!v) { this.openVilla(false); return; }
    v.x = s.x; v.z = s.z; v.h = s.h; v.vx = v.vz = 0; v.vF = v.vR = 0; v.w = 0; if (HVehicle.repair) HVehicle.repair(v); HVehicle.sync(v, 0);
    // the cast: Ido at the wheel (the player), Hadar beside him; Gefen still on the pavement in whatever he walked out in
    const rig = this.gef;
    if (rig) { try { if (r.disguised === false && rig.outfitHD === 'robe' && rig.setOutfit) { rig.setOutfit('hoodie'); if (rig.setShades) rig.setShades(false); } if (restored && r.disguised && rig.setOutfit) { rig.setOutfit('robe'); if (rig.setShades) rig.setShades(true); } if (rig.setWet) rig.setWet(r.disguised ? 0.25 : 0.7); } catch (e) {} }
    const old = H.player; if (old && old.rig === rig) { old.inCar = null; }
    HCrew.setup(H, { members: { ido: { car: v, seat: 'driver' }, hadar: { car: 'ido', seat: 'passenger' } }, active: 'ido' });
    HCrew.canSwitch = null; HCrew.allow(['ido', 'hadar']); HCrew.lock('c3_lock_now');
    HCrew.onSwitch = (from, to) => this.onSwitch(from, to);
    const L = this.lux = H.car || v;
    if (L.rig.setLights) L.rig.setLights(false); // (on again when Ido pulls out; their glow would swim in the shallow focus)
    this.rider = null; this.pk = null;
    if (rig) { // he comes out of the club's street exit and walks to the back door on the kerb side
      const to = this.P(L, -0.75, -1.4, 0), from = { x: to.x + 3.5, z: to.z - 0.25 }, g = rig.group;
      if (g.parent !== H.scene) H.scene.add(g);
      g.visible = true; g.rotation.set(0, Math.atan2(to.x - from.x, to.z - from.z), 0); g.position.set(from.x, HX.groundY(from.x, from.z), from.z);
      if (rig.shadow) rig.shadow.visible = true;
      try { if (rig.lookAt) rig.lookAt(null); rig.setPose('idle', 0, 1); } catch (e) {}
      this.pk = { rig, from, to, t: 0, t0: 0.9, dur: 3.2, ph: 0, h: g.rotation.y, in: false };
    }
    H.todTarget = null; H.tod = 0.94; H.applyTod(); this.dusk = 0;
    this.bed({ beach: 0.7 }); this.music('golden', 0);
    this.step = 'pickup'; this.freeze = 1; this.holdCar(L, s.x, s.z, s.h); this.clearSet(s.x, s.z, 40);
    // shot 1: low by the front wing, along the kerb: him coming out of the CORALINA
    const A = this.P(L, 3.7, -2.25, 1.0), B = this.P(L, 3.25, -1.75, 1.1), K = this.pk, tr = { x: 0, z: 0, on: false };
    this.shot({ dur: 5.5, fov: 34, path: (u, c) => {
      const e = u * u * (3 - 2 * u), gp = K ? K.rig.group.position : this.P(L, -0.75, -1.4, 0);
      if (!tr.on) { tr.on = true; tr.x = gp.x; tr.z = gp.z; } else { tr.x += (gp.x - tr.x) * 0.12; tr.z += (gp.z - tr.z) * 0.12; }
      c.position.set(A.x + (B.x - A.x) * e, A.y + (B.y - A.y) * e, A.z + (B.z - A.z) * e); c.fov = 34 - 2 * e; c.updateProjectionMatrix();
      c.lookAt(tr.x - 0.25, 1.18, tr.z);
    } });
    this.cineFx({ dof: { focus: rig ? rig.group : L.rig.group, range: 2.6, max: 6 }, shake: 0.22, ease: 0.3 });
    this.at(0.3, () => HHud.fade(0, 0.8));
    this.say('ido', 'c3_k1', 2.3); this.say('gefen', r.disguised ? 'c3_k2' : 'c3_k2w');
    this.then(() => { // shot 2: through the windscreen: Ido and Hadar, him at the back door
      if (this.step !== 'pickup') return;
      const A2 = this.P(L, 3.95, -1.5, 1.3), B2 = this.P(L, 3.5, -1.15, 1.3), K2 = this.P(L, 0.2, -0.1, 1.08);
      this.shot({ from: A2, to: B2, look: K2, dur: 9, fov: 36, fov2: 34 });
      this.cineFx({ dof: { focus: L.rig.group, range: 2.6, max: 5 }, shake: 0.2, ease: 0.25 });
    }, 0.15);
    this.say('hadar', 'c3_k3', 0.5); this.say('gefen', 'c3_k4'); this.say('ido', 'c3_k5');
    this.then(() => { // shot 3: he gets in; from behind, the lights come on
      if (this.step !== 'pickup') return;
      this.pkIn();
      const A3 = this.P(L, -6.6, -1.7, 1.55), B3 = this.P(L, -6.9, -0.6, 1.9), K3 = this.P(L, 1.5, 0, 0.9);
      this.shot({ from: A3, to: B3, look: K3, dur: 5, fov: 44, fov2: 48 });
      this.cineFx({ dof: { focus: L.rig.group, range: 7, max: 3.5 }, shake: 0.2, ease: 0.25 });
    }, 0.1);
    this.say('gefen', 'c3_k6', 0.9);
    this.then(() => this.toVilla(), 0.15);
    this._skip = this.at(C.PICKUP, () => this.toVilla());
  },
  // Gefen takes the back seat (the cut covers the door)
  pkIn() {
    const K = this.pk, L = this.lux; if (K) K.in = true;
    if (!this.rider && this.gef && L && window.HCrew && HCrew.active) { try { this.rider = HCrew.ride(this.gef, L, 'rearR'); this.sfx(this.has('carDoorThunk') ? 'carDoorThunk' : 'door'); } catch (e) { console.error(e); } }
  },
  pkTick(rdt) { // the walk to the car (the rig is nobody's player here)
    const K = this.pk, H = this.H; if (!K || K.in || this.step !== 'pickup') return;
    K.t += rdt;
    const u = HX.clamp((K.t - K.t0) / K.dur, 0, 1), e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u), g = K.rig.group, len = Math.hypot(K.to.x - K.from.x, K.to.z - K.from.z);
    const x = K.from.x + (K.to.x - K.from.x) * e, z = K.from.z + (K.to.z - K.from.z) * e, spd = u > 0 && u < 1 ? 4 * Math.min(u, 1 - u) * len / K.dur : 0;
    const L = this.lux, want = u >= 1 && L ? Math.atan2(L.x - x, L.z + 0.6 - z) : Math.atan2(K.to.x - K.from.x, K.to.z - K.from.z);
    K.h += HX.wrapAngle(want - K.h) * Math.min(1, rdt * 5);
    g.position.set(x, HX.groundY(x, z), z); g.rotation.y = K.h;
    try { if (spd > 0.25) { K.ph += rdt * spd / 4.2; K.rig.setPose('walk', K.ph, HX.clamp(spd / 4.2, 0.3, 1)); } else K.rig.setPose('idle', H.time, 1); } catch (er) {}
  },
  toVilla() {
    const H = this.H, v = this.lux; if (this.step !== 'pickup') return;
    this.jobs = this.jobs.filter(j => j !== this._skip); this._skip = null;
    this.pkIn(); this.pk = null;
    if (v && v.rig.setLights) v.rig.setLights(true);
    this.endShot(); this.cineFx(null); this.subClear(); this.freeze = 0; this.hold = null; if (v) v.inp.handbrake = false;
    HCrew.lock(null); this.snapCam();
    this.step = 'toVilla'; this.goal = this.C.VILLA; this.routeT = 0; this.setObj('villa');
    this.helpFor(t(Input.touchMode ? 'c3_helpLuxT' : 'c3_helpLux'), 8, 'toVilla');
    // the boulevard: the seats first; who follows in the taxi if the road leaves room for it
    this.say('ido', 'c3_v3', 1.6); this.say('gefen', 'c3_v4'); this.say('ido', 'c3_v5');
    this.say('hadar', 'c3_v1', 1.2); this.say('gefen', 'c3_v2');
  },
  onSwitch(from, to) {
    if (this.step !== 'toVilla' || this.flags.swLine) return; this.flags.swLine = true;
    if (to === 'hadar') { this.subs.unshift({ id: 'ido', key: 'c3_sw1', delay: 0.5 }, { id: 'hadar', key: 'c3_sw2', delay: 0 }, { id: 'gefen', key: 'c3_sw3', delay: 0 }); }
  },
  driveTick(dt, p, pos) {
    const H = this.H, C = this.C; this.lux = (window.HCrew && HCrew.active && HCrew.member('ido') && HCrew.member('ido').seatCar) || this.lux;
    const v = this.lux, F = this.flags; if (!v) return;
    if (!this.failing && (v.wrecked || !v.rig.group.parent) && p.inCar !== v) { this.fail('wasted'); return; }
    // the sun goes down with the distance covered: south along the boulevard, then east over the causeway
    const k = HX.clamp((205 - pos.z) / 205, 0, 1) * 0.3 + HX.clamp((pos.x - HX.BRIDGE_X0) / 540, 0, 1) * 0.7; this.dusk = Math.max(this.dusk || 0, k);
    H.todTarget = 0.94 - 0.5 * this.dusk; H.todRate = 0.8;
    if (!this.inLux()) {
      this.setObj('villa', 'c3_o_lux'); this.marker(v.x, v.z, 0x4da3ff);
      if (!F.exitLine && !this.subs.some(q => q.key === 'c3_exit' || q.key === 'c3_exitW')) { F.exitLine = true; this.subs.unshift({ id: 'gefen', key: (this.poolRes || {}).disguised ? 'c3_exit' : 'c3_exitW', delay: 0.4, when: () => this.step === 'toVilla' && !this.inLux() }); }
      return;
    }
    this.setObj('villa'); this.marker(C.VILLA.x, C.VILLA.z);
    const onBridge = pos.x > HX.BRIDGE_X0 + 22;
    if (onBridge && !F.why) { F.why = true; this.dropWaiting(['c3_v1', 'c3_v3']); this.say('hadar', 'c3_v6', 0.6); this.say('gefen', 'c3_v7'); this.say('hadar', 'c3_v8'); this.say('gefen', 'c3_v9'); }
    if (pos.x > 640 && !F.cause) { // the island in sight (whatever small talk was still waiting gives way)
      F.cause = true; this.dropWaiting(['c3_v1', 'c3_v3', 'c3_v6']);
      HHud.banner(t('c3_whereD'), '', 'c3-lt', 2.6); this.say('gefen', 'c3_v10', 0.8); this.say('ido', 'c3_v11'); this.say('gefen', 'c3_v12'); this.music(undefined, 1);
    }
    if (v.wrecked) { if (!F.burnMsg) { F.burnMsg = true; HHud.toast(t('c3_burn'), '#ff9a8a'); } return; }
    if (Math.hypot(pos.x - C.VILLA.x, pos.z - C.VILLA.z) < C.ARRIVE_R) this.arriveVilla();
  },
  // an exchange that has not started yet is dropped whole; one that has, finishes (an answer never loses its question)
  dropWaiting(firsts) {
    const G = [['c3_v1', 'c3_v2'], ['c3_v3', 'c3_v4', 'c3_v5'], ['c3_v6', 'c3_v7', 'c3_v8', 'c3_v9']];
    for (const g of G) if (firsts.indexOf(g[0]) >= 0 && this.subs.some(q => q.key === g[0])) this.subs = this.subs.filter(q => g.indexOf(q.key) < 0);
  },
  // the gate of the villa: the lux rolls to a stop, the last lines finish, the night comes down
  arriveVilla() {
    const H = this.H, v = this.lux, C = this.C; if (this.step !== 'toVilla') return;
    this.step = 'villaIn'; this.freeze = 1; this.marker(null); HHud.help(''); HHud.prompt(); this.stageIn();
    this.goal = null; HMission.route = null;
    this.clearSet(v.x, v.z, 130); HAI.maxTraffic = 0; // the traffic that followed over the causeway would park in the lens
    const sp = this.spd(v), fx = Math.sin(v.h), fz = Math.cos(v.h), d = HX.clamp(sp * 0.45, 1.5, 13);
    this.holdCar(v, v.x + fx * d, v.z + fz * d, v.h); this.hold.soft = 2.2;
    // from the island, low by the drive, looking back: the lux rolls up out of the causeway with the city lights across
    // the water behind it (the old garage at the end of the road stays behind the lens; HVilla opens on the house)
    const A = this.P(v, d + 15, -2.8, 0.75), B = this.P(v, d + 12.5, -2.3, 0.95), K = this.P(v, d - 1, 0.2, 1.0), K2 = this.P(v, d - 3, 0.2, 1.25);
    this.shot({ from: A, to: B, look: K, look2: K2, dur: 7, fov: 40, fov2: 36 });
    this.cineFx({ shake: 0.2, ease: 0.5 });
    H.todTarget = 0.36; H.todRate = 0.25;
    const out = () => { if (this.step !== 'villaIn' || this.flags.arrOut) return; this.flags.arrOut = true; this.jobs = this.jobs.filter(j => j !== this._skip); this._skip = null; HHud.fade(1, 0.9); this.at(1.1, () => this.openVilla(false)); };
    this.then(out, 0.6);
    this._skip = this.at(C.ARRIVE, out);
  },

  /* ======================================================================= 7: Gefen's villa, the pitch; 8: the 02:00 jet */
  openVilla(restored) {
    const H = this.H, C = this.C;
    HHud.fade(1, 0);
    this.checkpoint('villa', true);
    this.endShot(); this.cineFx(null); this.subClear(); this.freeze = 0; this.hold = null; this.goal = null; HMission.route = null; this.marker(null); HHud.help(''); HHud.prompt(); this._objSig = '';
    // the street goes quiet behind the black: the cast leaves it, the night comes down
    if (window.HCrew && HCrew.active) { try { if (this.rider && this.gef) HCrew.unride(this.gef); } catch (e) {} HCrew.stop(); }
    this.rider = null;
    try { if (window.HPool && HPool.active) HPool.close(); if (window.HBeach && HBeach.heliTarget) HBeach.heliTarget(null); } catch (e) {}
    HAI.reset(); HAI.maxTraffic = 0; HAI.patrols = 0;
    H.state = 'play'; H.interior = null; H.camOverride = null; H.todTarget = null; H.tod = 0.3; H.applyTod();
    this.makeGefen(C.VILLA.x - 8, 3, Math.PI / 2); if (this.gef) this.gef.group.visible = false;
    H.car = null; HVehicle.player = null;
    this.bed({}, 0); this.music(null);
    this.step = 'villa';
    let ok = false;
    if (window.HVilla) { try { ok = HVilla.open(H, { active: 'gefen', onDone: r => this.afterVilla(r) }); } catch (e) { console.error(e); ok = false; } }
    if (!ok) { this.afterVilla({ questions: [], vote: true, time: 0, seen: [] }); return; }
    this.freeze = 0;
    this.at(0.3, () => HHud.fade(0, 1.2));
  },
  afterVilla(r) {
    if (!this.active || this.step !== 'villa') return;
    this.villaRes = r || { questions: [], vote: true };
    this.step = 'villaOut'; HHud.fade(1, 0);
    this.at(0, () => this.openAir(false));
  },
  openAir(restored) {
    const H = this.H;
    if (window.HVilla && HVilla.active) HVilla.close();
    this.checkpoint('jet', true);
    this.subClear(); this.freeze = 0; this._objSig = '';
    this.step = 'jet';
    let ok = false;
    if (window.HAir) { try { ok = HAir.open(H, { active: 'gefen', onDone: r => this.afterAir(r) }); } catch (e) { console.error(e); ok = false; } }
    if (!ok) { this.afterAir({ time: 0, seated: true }); return; }
    if (restored) this.at(0.3, () => HHud.fade(0, 1.2));
  },
  afterAir(r) {
    if (!this.active || this.step !== 'jet') return;
    this.airRes = r || {};
    this.step = 'airOut'; HHud.fade(1, 0);
    this.at(0.05, () => this.results());
  },

  /* ======================================================================= 9: results */
  score() {
    const n = this.newsRes || {}, s = this.stats, p = this.poolRes || {}, v = this.villaRes || {};
    const jokes = n.jokes || 0, q = (v.questions || []).length, seen = (v.seen || []).length;
    let pts = 2000 + jokes * 250 + Math.max(0, 1500 - Math.round((s.chaseT || 200) * 8)) + Math.min(120, s.jump || 0) * 5
      + (p.disguised ? 500 : 0) + (p.spotted ? 0 : 500) + q * 150 + seen * 60 - (s.retries || 0) * 300;
    return Math.max(0, Math.round(pts / 10) * 10);
  },
  closingLine() {
    const s = this.stats, p = this.poolRes || {};
    if ((s.retries || 0) >= 2) return ['c3_end2', 'gefen'];
    if (!p.disguised) return ['c3_end3', 'ido'];
    if (!p.spotted && (s.retries || 0) === 0) return ['c3_end4', 'gefen'];
    return ['c3_end1', 'gefen'];
  },
  results() {
    const H = this.H, st = HMission.stats || {}, n = this.newsRes || {}, s = this.stats, p = this.poolRes || {}, v = this.villaRes || {};
    if (window.HAir && HAir.active) HAir.close();
    this.step = 'results'; H.state = 'done'; H.pausable = false; this.subClear();
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
    HHud.fade(1, 0); HHud.setObjective('', []); HHud.help(''); HHud.prompt();
    if (window.HAudio) { try { if (HAudio.jet) HAudio.jet({ on: false }); } catch (e) {} }
    this.music('flight', 1);
    const score = this.score(), tm = Math.max(0, (H.time || 0) - (st.t0 || 0));
    let best = 0, isNew = false;
    try { localStorage.setItem('kotc_crew3_done', '1'); best = +(localStorage.getItem('kotc_crew3_best') || 0); if (score > best) { localStorage.setItem('kotc_crew3_best', String(score)); isNew = best > 0; } } catch (e) {} // (a record only when an earlier best was beaten)
    const picks = n.pickN || (n.picks || []).length || (window.HNews && HNews.JOKES ? HNews.JOKES.length : 5), seenPct = s.chaseT > 0 ? Math.round(100 * HX.clamp(s.seenT / s.chaseT, 0, 1)) : 0;
    const dis = p.disguised ? (p.spotted ? 'c3_dis2' : 'c3_dis1') : (p.spotted ? 'c3_dis4' : 'c3_dis3'), cl = this.closingLine();
    const L = x => this.ltr(x);
    const card = id => { const f = this.FACE[id], pos = f[2] > 1 ? f[1] / (f[2] - 1) * 100 : 0; return `<i style="--ac:${this.ACC[id]};background-image:url(assets/${f[0]}.jpg);background-size:${f[2] * 100}% 100%;background-position:${pos}% 0%"></i>`; };
    const el = document.createElement('section'); el.className = 'screen c3-res'; el.id = 'hresults'; el.style.zIndex = 9;
    el.innerHTML = `<div class="c3-bg"></div><div class="panel"><div class="c3-top"><span class="c3-pass">${t('c3_passed')}</span><h2 class="c3-rt">${t('c3_resTitle')}</h2><p>${t('c3_resText')}</p></div>
      <div class="c3-crew">${['yoav', 'hadar', 'ido', 'nehorai', 'dolev', 'gefen'].map(card).join('')}</div>
      <div class="statlist">
      <div><span>${t('c3_r_jokes')}</span><b>${t('c3_r_jokesV', { n: L(n.jokes || 0), m: L(picks) })}</b></div>
      <div><span>${t('c3_r_chase')}</span><b dir="ltr">${this.clock(s.chaseT)}</b></div>
      <div><span>${t('c3_r_cops')}</span><b dir="ltr">${s.cops || 0}</b></div>
      <div><span>${t('c3_r_heli')}</span><b dir="ltr">${seenPct}%</b></div>
      <div><span>${t('c3_r_jump')}</span><b>${t('c3_r_jumpV', { n: L(s.jump || 0) })}</b></div>
      <div><span>${t('c3_r_disguise')}</span><b>${t(dis)}</b></div>
      <div><span>${t('c3_r_q')}</span><b dir="ltr">${(v.questions || []).length}</b></div>
      <div><span>${t('s_time')}</span><b dir="ltr">${this.clock(tm)}</b></div>
      <div><span>${t('c3_r_retries')}</span><b dir="ltr">${s.retries || 0}</b></div>
      <div class="c3-score"><span>${t('c3_r_score')}</span><b><span dir="ltr">${score.toLocaleString('en-US')}</span>${isNew ? ` <em>${t('c3_r_new')}</em>` : ''}</b></div></div>
      <p class="c3-end"></p><p class="c3-next">${t('c3_next')}</p>
      <button class="btn big" type="button" data-a="menu">${t('quit')}</button><button class="btn" type="button" data-a="free">${t('c3_free')}</button></div>`;
    el.querySelector('.c3-end').textContent = '“' + t(cl[0]) + '” — ' + t(cl[1] === 'ido' ? 'c3_endByIdo' : 'c3_endBy');
    H.stage.appendChild(el);
    this.sfx('missionComplete');
    el.querySelector('[data-a=menu]').addEventListener('click', () => { el.remove(); H.quit(); });
    el.querySelector('[data-a=free]').addEventListener('click', () => { el.remove(); this.toFree(); });
    setTimeout(() => { const bt = el.querySelector('[data-a=menu]'); if (bt && el.isConnected) bt.focus(); }, 60);
  },
  // free roam is chapter 3's own (mission 1's city, the LAVA LOUNGE and all): a fresh start of it
  toFree() {
    const H = this.H || window.Heist; if (!H || !H.active) return;
    const opts = Object.assign({}, H.opts, { story: 'crew', free: true }); delete opts.cp; delete opts.lab;
    H.stop(); H.start(opts);
  },

  /* ======================================================================= fail / restore */
  fail(kind, why) {
    const H = this.H; if (!this.active || !H) return;
    if (this.lab) { if (H.state === 'play') { HAI.reset(); H.player.hp = 100; } return; }
    if (this.failing) return;
    if (['toCar', 'enter', 'boxed', 'chase', 'jump', 'pool', 'pickup', 'toVilla'].indexOf(this.step) < 0) { if (H.state === 'play' && H.player) { H.player.hp = 100; HAI.reset(); } return; }
    if (kind !== 'caught' && H.state !== 'play') return;
    this.failing = true; H.state = 'fail'; H.timeScale = 1; this.stats.retries++; if (HMission.stats) HMission.stats.busted++;
    this.run++; this.jobs = []; this.subClear(); this.endShot(); this.cineFx(null); this.quiet(false); this.freeze = 0; this.hold = null; this.safe = false; this.cockView = false; this.cock = null; this.cockOff();
    if (window.HCrew && HCrew.active) HCrew.closeWheel(false);
    const bust = kind !== 'wasted';
    HHud.banner(kind === 'caught' ? t('c3_caught') : bust ? t('h_busted') : t('h_wasted'), why ? t(why) : '', bust ? 'busted' : 'wasted', 2.8); HHud.prompt(); HHud.help('');
    if (window.HAudio) { HAudio.sfx(bust ? 'busted' : 'wasted'); HAudio.music(null); }
    H.doFlash(bust ? 0.1 : 0.6, 0.1, 0.12, 0.5);
    this.at(2.2, () => HHud.fade(1, 0.6));
    this.at(3.0, () => { this.failing = false; this.restore(); });
  },
  restore() {
    const H = this.H, cp = this.cp;
    this.run++; this.jobs = []; this.subClear(); this.endShot(); this.cineFx(null); this.freeze = 0; this.hold = null; this.safe = false; this.failing = false; this.cock = null; this.cockView = false; this.doorA = null; this.pk = null;
    for (const k of ['HNews', 'HVilla', 'HAir']) { const M = window[k]; if (M && M.active && M.close) { try { M.close(); } catch (e) { console.error(e); } } }
    if (window.HPool && HPool.active) { try { HPool.close(); } catch (e) { console.error(e); } }
    this.dropBlocks();
    HHud.fade(1, 0); HHud.prompt(); HHud.help(''); this._objSig = ''; this._mk = ''; this.flags = { newsSkip: this.flags.newsSkip }; this.quiet(false);
    HAI.reset(); HAI.lockWanted = 0;
    if (window.HAudio) { try { HAudio.sfx('alarmStop'); if (HAudio.underwater) HAudio.underwater(0, 0); if (HAudio.muffle) HAudio.muffle(0); } catch (e) {} }
    H.timeScale = 1; H.pausable = false; H.state = 'play'; H.interior = null; if (H.camOverride) H.camOverride = null;
    if (H.player) H.player.hp = 100;
    if (!cp) { this.cityBase(); this.startNews(); return; }
    if (cp === 'news') { this.startSwitch(true); return; }
    if (cp === 'villa') { this.openVilla(true); return; }
    if (cp === 'jet') { HHud.fade(1, 0); this.makeGefen(this.C.VILLA.x - 8, 3, Math.PI / 2); this.gef.group.visible = false; this.openAir(true); return; }
    if (cp === 'chase') { this.cityLive({ fresh: true }); this.startChase(true); }
    else if (cp === 'pool') {
      this.cityLive({ fresh: true, nox: false });
      this.step = 'pool'; this.pool = { t: 0, said: {} }; this.music('party', 1);
      if (!this.openPool('pool')) { this.poolRes = {}; this.startDrive(true); return; }
      this.waitLux();
    } else { this.cityLive({ fresh: true, nox: false }); this.startDrive(true); return; } // 'drive'
    this.at(0.4, () => HHud.fade(0, 0.7));
  },

  /* ======================================================================= engine hooks */
  blips() {
    const out = [], H = this.H; if (!this.active || !H || this.lab) return out;
    if (this.goal && this.mode === 'story') out.push({ x: this.goal.x, z: this.goal.z, kind: 'goal', edge: true, label: '★' });
    const he = window.HBeach && HBeach.heli; if (he && he.active && !he.leave && (this.step === 'boxed' || this.step === 'chase')) out.push({ x: he.x, z: he.z, col: '#ff5a5a', edge: true, label: '99' });
    if (this.step === 'pool' && this.lux) out.push({ x: this.lux.x, z: this.lux.z, col: '#4da3ff', edge: true });
    return out;
  },
  safeZone() { return !!(this.safe || this.freeze === 1); },
  onEnterCar() {},
  onExitCar(v) { if (v === this.car) { this.cockView = false; this.cockOff(); this.seatGef(false); } },

  /* ======================================================================= pause stats (main.js shows them on the pause screen) */
  pauseStats() {
    const H = this.H, s = HMission.stats || {}, n = window.HNews && HNews.active && HNews.result ? HNews.result() : this.newsRes;
    const ph = { news: 'news', newsOut: 'news', sky: 'street', gefen: 'street', toCar: 'street', enter: 'street', boxed: 'chase', chase: 'chase', jump: 'pool', pool: 'pool', poolOut: 'pool', pickup: 'drive', toVilla: 'drive', villaIn: 'drive', villa: 'villa', villaOut: 'villa', jet: 'jet', airOut: 'jet' }[this.step] || 'news';
    const tm = Math.max(0, (H.time || 0) - (s.t0 || 0)), ct = this.chase && (this.step === 'chase' || this.step === 'boxed') ? this.chase.t : this.stats.chaseT;
    const rows = [[t('c3_p_phase'), t('c3_ph_' + ph)], [t('s_time'), this.ltr(this.clock(tm))], [t('c3_p_jokes'), this.ltr(String((n && n.jokes) || 0))], [t('c3_p_chase'), ct > 0 ? this.ltr(this.clock(ct)) : '—'],
      [t('h_s_stars'), '★'.repeat(Math.max(HAI.wanted, s.maxWanted || 0)) || '—']];
    return rows.map(r => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('');
  },

  /* ======================================================================= UI: subtitles with portraits, letterbox, skip, the cockpit button */
  CSS: `
  #c3-ui { position:absolute; inset:0; pointer-events:none; z-index:3; }
  #c3-ui .c3-lb { position:absolute; left:0; right:0; height:56px; background:#000; transform:scaleY(0); transition:transform .5s cubic-bezier(.3,.7,.2,1); }
  #c3-ui .c3-lb.t { top:0; transform-origin:top; } #c3-ui .c3-lb.b { bottom:0; transform-origin:bottom; }
  #hhud.c3-cine #c3-ui .c3-lb { transform:scaleY(1); }
  #hhud.c3-sky #c3-ui .c3-lb { transform:scaleY(0); }
  #hhud.c3-cine > .hh-obj, #hhud.c3-cine > .hh-tr, #hhud.c3-cine > .hh-speed, #hhud.c3-cine > .hh-help, #hhud.c3-cine > .hh-prompt, #hhud.c3-cine > .hh-bl, #hhud.c3-cine > .hh-tl,
  #hhud.c3-quiet > .hh-obj, #hhud.c3-quiet > .hh-tr, #hhud.c3-quiet > .hh-speed, #hhud.c3-quiet > .hh-help, #hhud.c3-quiet > .hh-prompt, #hhud.c3-quiet > .hh-bl, #hhud.c3-quiet > .hh-tl, #hhud.c3-quiet > .hh-toasts { opacity:0 !important; transition:opacity .3s; }
  #hhud.c3-on .hh-money { display:none; }
  #hhud .hh-banner.c3-lt { top:auto; bottom:15%; left:auto; right:6%; text-align:right; } #hhud .hh-banner.c3-lt h2 { font-size:74px; } #hhud .hh-banner.c3-lt p { font-size:36px; margin-top:4px; } /* name cards: the lower third, off the subject */
  #hhud .bc-pip { inset-inline-end:auto; right:auto; left:22px; bottom:118px; } #hhud.c3-cine .bc-pip, #hhud.c3-quiet .bc-pip { visibility:hidden; }
  #c3-ui .c3-sub { position:absolute; left:50%; bottom:64px; max-width:860px; width:max-content; display:flex; align-items:center; gap:12px; padding:7px 18px 8px 8px; border-radius:12px;
    background:rgba(8,6,14,.7); box-shadow:0 6px 18px rgba(0,0,0,.35); font:600 21px/1.3 var(--body); color:#fff; text-shadow:0 2px 3px #000;
    opacity:0; transform:translate(-50%, 8px) scale(var(--u)); transform-origin:bottom center; transition:opacity .25s, transform .25s; }
  [dir="rtl"] #c3-ui .c3-sub { padding:7px 8px 8px 18px; }
  #c3-ui .c3-sub.on { opacity:1; transform:translate(-50%, 0) scale(var(--u)); }
  #c3-ui .c3-sub i { flex:none; width:42px; height:42px; border-radius:50%; border:2px solid var(--ac); background-color:#111; background-repeat:no-repeat; box-shadow:0 0 12px var(--ac); }
  #c3-ui .c3-sub.noface i { display:none; } #c3-ui .c3-sub.noface { padding:8px 18px; }
  #c3-ui .c3-sub.ph { border:1px solid rgba(255,255,255,.16); } #c3-ui .c3-sub.ph i { border-style:dashed; }
  #c3-ui .c3-sub b { color:var(--ac, #fff); font-weight:900; margin-inline-end:8px; white-space:nowrap; }
  #hhud.touch #c3-ui .c3-sub { bottom:104px; max-width:640px; font-size:19px; }
  /* a phone at the wheel: the chase camera puts the car in the lower middle, so the radio talks from the side, under the top band */
  #hhud.touch.c3-car:not(.c3-cine) #c3-ui .c3-sub { top:28%; bottom:auto; left:auto; right:1.5%; max-width:36%; font-size:15px; padding-block:4px 5px; transform-origin:top right; transform:translateY(-6px) scale(var(--u)); }
  [dir="rtl"] #hhud.touch.c3-car:not(.c3-cine) #c3-ui .c3-sub { right:auto; left:1.5%; transform-origin:top left; }
  #hhud.touch.c3-car:not(.c3-cine) #c3-ui .c3-sub.on { transform:scale(var(--u)); }
  #hhud.touch.c3-car:not(.c3-cine) #c3-ui .c3-sub i { width:32px; height:32px; }
  #hhud.c3-cine.touch #c3-ui .c3-sub { bottom:66px; }
  #c3-ui button { position:absolute; pointer-events:auto; font:800 15px/1 var(--body, system-ui); color:#fff; border-radius:999px; border:1px solid rgba(255,255,255,.4); background:rgba(10,6,14,.6); cursor:pointer; }
  #c3-ui .c3-skip { right:24px; bottom:12px; padding:9px 18px; }
  [dir="rtl"] #c3-ui .c3-skip { right:auto; left:24px; }
  #hhud.touch #c3-ui .c3-skip { bottom:6px; padding:13px 26px; font-size:19px; }
  #c3-ui .c3-news { left:20px; top:16px; padding:8px 16px; font-size:14px; opacity:.75; z-index:30; }
  [dir="rtl"] #c3-ui .c3-news { left:auto; right:20px; }
  #hhud.touch #c3-ui .c3-news { padding:12px 20px; font-size:17px; }
  #c3-ui .c3-view { right:150px; bottom:150px; width:64px; height:64px; padding:0; font-size:28px; }
  #c3-ui .c3-view.on { background:rgba(255,201,74,.35); border-color:#ffc94a; }
  #hresults.c3-res { -webkit-backdrop-filter:none; backdrop-filter:none; background:#05040a; }
  #hresults.c3-res .c3-bg { position:absolute; inset:0; background:linear-gradient(180deg, rgba(6,4,12,.35), rgba(6,4,12,.82)), url(assets/m3/art_la.jpg) center / cover no-repeat; animation:c3-push 24s ease-out both; }
  @keyframes c3-push { from { transform:scale(1.08); } to { transform:scale(1); } }
  #hresults.c3-res .panel { position:relative; width:900px; max-width:95%; padding:20px 30px 22px; border-color:rgba(255,201,74,.5); box-shadow:0 0 70px rgba(255,170,60,.22), inset 0 0 40px rgba(255,200,120,.05);
    background:linear-gradient(180deg, rgba(30,18,10,.9), rgba(14,9,20,.93)); }
  #hresults.c3-res .c3-pass { display:block; font:400 24px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:5px; color:#ffc94a; }
  #hresults.c3-res h2.c3-rt { font-family:'Bebas Neue','Secular One',sans-serif; letter-spacing:4px; font-size:62px; font-weight:400; margin:0; color:#fff; text-shadow:0 0 34px rgba(255,180,70,.75), 0 4px 0 rgba(0,0,0,.6); }
  [dir="rtl"] #hresults.c3-res .c3-pass, [dir="rtl"] #hresults.c3-res h2.c3-rt { letter-spacing:1px; font-family:'Secular One','Bebas Neue',sans-serif; }
  #hresults.c3-res p { margin:0 0 8px; }
  #hresults.c3-res .c3-crew { display:flex; gap:10px; justify-content:center; margin:6px 0 10px; }
  #hresults.c3-res .c3-crew i { width:50px; height:50px; border-radius:50%; border:2px solid var(--ac); background-color:#111; background-repeat:no-repeat; box-shadow:0 0 12px var(--ac); }
  #hresults.c3-res .statlist { margin:4px 0 10px; font-size:16px; }
  #hresults.c3-res .statlist .c3-score b { color:#ffc94a; font-size:20px; } #hresults.c3-res .statlist .c3-score em { font-style:normal; font-size:13px; color:#7dffb0; margin-inline-start:8px; }
  #hresults.c3-res .c3-end { font-style:italic; color:#ffe2b8; margin:0 0 4px; }
  #hresults.c3-res .c3-next { font:400 20px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:3px; color:#ff9a5c; margin:0 0 12px; }
  #hresults.c3-res .btn { margin:0 6px; }
  `,
  ui() {
    if (!HHud.el) return;
    if (!document.getElementById('c3-style')) { const st = document.createElement('style'); st.id = 'c3-style'; st.textContent = this.CSS; document.head.appendChild(st); }
    if (this.$ && this.$.root) this.$.root.remove();
    const root = document.createElement('div'); root.id = 'c3-ui';
    root.innerHTML = `<div class="c3-lb t"></div><div class="c3-lb b"></div><div class="c3-sub"><i></i><span><b></b><span></span></span></div>
      <button class="c3-skip" type="button" hidden></button><button class="c3-news" type="button" hidden></button><button class="c3-view" type="button" hidden></button>`;
    HHud.el.appendChild(root); HHud.el.classList.add('c3-on');
    const q = s => root.querySelector(s);
    this.$ = { root, sub: q('.c3-sub'), subF: q('.c3-sub i'), subN: q('.c3-sub b'), subT: q('.c3-sub span span'), skip: q('.c3-skip'), news: q('.c3-news'), view: q('.c3-view') };
    this.$.skip.textContent = t('skip'); this.$.news.textContent = t('c3_skipNews'); this.$.view.textContent = t('c3_view');
    const stop = e => { e.stopPropagation(); e.preventDefault(); };
    this.$.skip.addEventListener('pointerdown', e => { stop(e); this._skipReq = true; });
    this.$.news.addEventListener('pointerdown', e => { stop(e); this.skipNews(); });
    this.$.view.addEventListener('pointerdown', e => { stop(e); this._viewReq = true; });
  },
};
window.HCrewStory3 = HCrewStory3;
})();
