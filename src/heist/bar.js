/* Chapter 3, mission 2 "SHESH-BESH": the LAVA LOUNGE (לאבה לאונג׳) — a smoky stoners' bar. Contract: BAR_SPEC.md section B.
   The walk-in (one continuous follow shot from the pavement past the bouncer into the room), free play inside as any of
   the three (switching), drinking (a buzz that stacks and decays), little interactions, Nehorai + Dolev at the shesh-besh
   table in the corner nook (the user's photo: mustard couches, the low green painted table, the wooden board, turquoise
   walls) with a hookah, the seated conversation, a 3-round dice duel, the deal + the handshake, and walking out.
   Everything is invented (brands, songs, signs). Nobody here is a real person except the five friends' first names.

   API
   HBar.open(H, { members: [{ id, rig }] (yoav / hadar / ido; missing ones are built here), active = 'ido',
                  skipWalkIn = false, ownSwitch = true, onSwitch(id), onDone(result) -> 'keep' keeps the bar open }) -> true
       Builds the street front and the lounge in its own scene, takes over Heist.interior (state 'interior') and moves the
       given rigs into it (close() hands them back where they were, props hidden, pose idle).
       With ownSwitch (default) the bar switches by itself (1-3 / Tab / the crew strip) and swallows HCrew's switch keys
       while open; ownSwitch:false = the story calls setActive() (e.g. from HCrew.onSwitch).
   HBar.setActive(id) -> bool   hand control to that member (refused during the walk-in and the seated scene).
   HBar.close()       -> result leave the interior and free everything (also runs from Heist.stop()).
   HBar.result()      -> { shots: { ido, hadar, yoav }, buzz (0..1, the most buzzed member), buzzBy: { id: 0..1 },
                           dice: 'win' | 'lose' | 'skip' | null, cut (crew share 0.6 | 0.4 | 0.5), rounds: [[you, him]],
                           time (s), water: { id: n }, done (left through the door) }
   HBar.phase  'walkin' | 'play' | 'seat' (the nook scene: talk, duel, deal) | 'out' (walking out) | 'off'
   Test helpers: warp(id, x, z, h), drink(id?) (a whole shot, instantly), skipWalkIn(), sit() (start the nook scene),
   T.force = 'win' | 'lose' | null (rig the dice), T.fast = true (no waits in the scene script), leave(). */
(function () {
  if (typeof I18N === 'undefined') return;
  Object.assign(I18N.he, {
    br_title: 'לאבה לאונג׳', br_sub: 'שש־בש · נרגילה · צ׳ייסרים',
    br_o_find: 'מצאו את נהוראי ודולב', br_o_findSub: 'בפינה, ליד הנרגילה', br_o_drink: 'צ׳ייסר בבר (לא חובה)', br_o_out: 'צאו מהבר עם החבר׳ה',
    br_n_yoav: 'יואב', br_n_hadar: 'הדר', br_n_ido: 'עידו', br_n_nehorai: 'נהוראי', br_n_dolev: 'דולב',
    br_n_bouncer: 'מוטי (סלקטור)', br_n_bar: 'שגיא (ברמן)', br_n_queue: 'בחור בתור', br_n_dj: 'די־ג׳יי שקשוקה', br_n_str: 'שולחן ליד', br_n_toilet: 'מישהו בשירותים',
    br_p_order: 'להזמין צ׳ייסר', br_p_water: 'להזמין מים', br_p_pool: 'מכה בסנוקר', br_p_juke: 'להחליף שיר', br_p_toast: 'להרים כוסית עם השולחן', br_p_dj: 'לבקש שיר',
    br_p_toilet: 'לדפוק על הדלת', br_p_lava: 'לבהות במנורת לבה', br_p_sit: 'לשבת עם נהוראי ודולב', br_p_door: 'לצאת', br_p_leave: 'לצאת לעבודה',
    br_skip: 'דלג ⏭', br_next: 'המשך', br_roll: 'לגלגל!', br_c_roll: 'בוא נגלגל', br_c_half: 'חצי־חצי וזהו',
    br_shots: 'צ׳ייסרים', br_buzz: 'סחרחורת', br_round: 'סיבוב {n}/3', br_you: 'אתם', br_rollYou: 'תורכם לגלגל', br_rollHim: 'נהוראי מגלגל…',
    br_sb: 'שש־בש!', br_dbl: 'דאבל! ×2', br_tie: 'תיקו — עוד פעם', br_rWin: 'הסיבוב שלכם!', br_rLose: 'הסיבוב של נהוראי',
    br_win: 'ניצחתם!', br_winSub: 'אתם קובעים את החלוקה: 60/40', br_lose: 'נהוראי ניצח', br_loseSub: 'החלוקה: 40 לכם, 60 להם', br_half: 'חצי־חצי', br_halfSub: 'חלוקה שווה',
    br_deal: 'יש עסקה!', br_dealSub: 'הווילה של סמי קריפטו',
    br_switchNo: 'לא עכשיו — אתם באמצע משהו', br_cut: 'הברמן הפסיק לכם', br_hic: 'היק!',
    br_help: 'WASD תנועה · Shift מהר · E פעולה · עכבר מבט · 1–3 / Tab החלפה', br_helpT: 'שמאל: תנועה · ימין: מבט · צהוב: פעולה',
    br_helpSeat: 'E / רווח / לחיצה — המשך', br_helpDuel: 'E / רווח — לגלגל', br_helpWalk: 'רווח / E — דילוג',
    // the walk-in
    br_w1: 'רגע, רגע. לאן?', br_w2: 'אנחנו עם נהוראי.', br_w3: 'נהוראי… יאללה, תיכנסו. בלי בלגן.', br_w4: 'אחי! אנחנו מחכים פה שעה!', br_w5: 'תחכה עוד אחת.',
    br_in1: 'וואו. אפשר לחתוך פה את העשן בסכין.', br_in2: 'נהוראי ודולב בפינה. אני מריח נרגילה.',
    // drinking
    br_b_hi1: 'מה שמים?', br_b_hi2: 'עוד אחד?', br_b_hi3: 'ערק, קר כמו הלב של האקסית.', br_b_hi4: 'הבית ממליץ: "לבה" — אל תשאלו מה יש בו.',
    br_b_warn: 'מותק, זה האחרון שלך.', br_b_cut: 'די. מים. על חשבון הבית.', br_b_driver: 'אתה הנהג? קבל ספיישל נהגים — לימונדה בכוס צ׳ייסר.',
    br_b_yoav: 'מים עם לימון, כמו תמיד?', br_y_water: 'מישהו פה צריך לזכור את התוכנית.', br_i_driver: '…זה בעצם טעים.',
    br_r_1a: 'אוףף. זה שורף. עוד אחד.', br_r_1b: 'לחיים!', br_r_1c: 'זה… היה ערק?', br_r_2a: 'וואלה, נכנס חלק.', br_r_2b: 'מישהו הגביר את המוזיקה?',
    br_r_3a: 'אני מרגיש שהרצפה זזה קצת.', br_r_3b: 'הברמן הזה… הוא אח שלי.', br_r_4a: 'אני אוהב אתכם, אתם יודעים את זה?', br_r_4b: 'למה יש שני נהוראים?',
    br_r_5a: 'אני מרגיש מצוין. מ־צו־יין.', br_r_5b: 'מי הזיז את הבר?',
    br_y_hadar: 'הדר, אנחנו עובדים הלילה.', br_h_hands: 'זה בשביל הידיים. שלא ירעדו.', br_y_ido: 'עידו, אתה נוהג אחר כך.', br_y_any: 'תזכרו שיש לנו פגישה.',
    // interactions
    br_pool_in: 'נכנס! ראיתם את זה?!', br_pool_out: '…השולחן עקום.', br_pool_drunk: 'רגע, יש פה שלושה כדורים לבנים?',
    br_juke: 'שיר חדש: "{s}"', br_s1: 'ערק על הירח', br_s2: 'שש־בש בלוז', br_s3: 'לבה בלב', br_s4: 'נרגילה בגשם', br_s5: 'צ׳ייסר של אהבה',
    br_dj1: 'אין בקשות. יש וייב.', br_dj2: 'אחי, אני באמצע בילד־אפ.', br_toilet1: 'תפוס!', br_toilet2: 'עוד שתי דקות! …או עשרים.',
    br_lava1: 'אתם בוהים במנורת לבה כבר דקה.', br_lava2: 'היא… נושמת?', br_str1: 'אחים! בואו, לחיים!', br_str2: 'לחיים! שיהיה לילה טוב!', br_str_y: 'לחיים — עם מים.',
    br_door_early: 'כבר יוצאים? רק נכנסתם.', br_door_wait: 'תסגרו קודם עם נהוראי.',
    // the nook
    br_s_01: 'הנה הם! האגדות. שבו, שבו.', br_s_02: 'שנייה, אני באמצע לנצח אותו.', br_s_03: 'אתה באמצע להפסיד. בכפכפים.', br_s_04: 'הכפכפים זה הסוד. הרגליים צריכות לנשום.',
    br_s_05ido: 'איך אתם משחקים בכזה עשן? אני לא רואה את הקוביות.', br_s_05hadar: 'נו, מי מנצח?', br_s_05yoav: 'אתם יודעים שזה משחק של מזל, נכון?',
    br_s_06: 'שש־בש זה לא מזל, אחי. זה כבוד.', br_s_07: 'טוב. יש לנו עניין לדבר עליו. אבל קודם — שלושה סיבובים, אתה ואני. מי שמנצח קובע את החלוקה.',
    br_s_08: 'והמפסיד מזמין סיבוב.', br_s_09: 'דולב, זוז. תן לאורח לשבת.', br_s_10: 'אני השופט. בלי רמאויות.',
    br_d_win: 'ככה עושים את זה!', br_d_lose: 'הקוביות קרות הערב…', br_d_sb: 'שש־בש! תתכופפו!', br_d_tie: 'תיקו. עוד פעם.',
    br_s_w: 'טוב, טוב. שישים־ארבעים לכם. ואני מזמין.', br_s_l: 'ארבעים לכם, ואתם מזמינים. אל תבכו.', br_s_h: 'חצי־חצי? אתה יודע מה, גם בסדר.',
    br_s_cheers: 'לחיים!', br_s_cheersY: 'לחיים. עם לימון.',
    br_s_11: 'אתם מכירים את סמי קריפטו?', br_s_12: 'זה שמכר לכל השכונה את "סמיקוין"? אמא שלי שמה שם את הקרן השתלמות.',
    br_s_13: 'המטבע ירד לאפס. אבל סמי? סמי קנה וילה. עם בריכה. אני ניקיתי לו את הבריכה כל הקיץ.',
    br_s_14: 'אני מכיר את הבית כמו את הכיס שלי. יש כספת במשרד, מאחורי תמונה של מטבע.', br_s_15: 'וכספות… זה הקטע שלי.',
    br_s_16: 'אז ככה: הדר, דולב ונהוראי בפנים. אני בחוץ, על התצפית. עידו בהגה.', br_s_17: 'מחזירים לשכונה את הכסף. ונשאר קצת גם בשבילנו.',
    br_s_18: 'נו? יש עסק?', br_s_19: 'יש עסק.', br_s_20: 'אני רק מחליף לנעליים.', br_s_21: 'אתה הולך לשדוד בית בכפכפים?', br_s_22: 'שקט יותר.',
  });
  Object.assign(I18N.en, {
    br_title: 'LAVA LOUNGE', br_sub: 'shesh-besh · hookah · shots',
    br_o_find: 'Find Nehorai and Dolev', br_o_findSub: 'In the corner, by the hookah', br_o_drink: 'A shot at the bar (optional)', br_o_out: 'Leave the bar with the crew',
    br_n_yoav: 'Yoav', br_n_hadar: 'Hadar', br_n_ido: 'Ido', br_n_nehorai: 'Nehorai', br_n_dolev: 'Dolev',
    br_n_bouncer: 'Moti (door)', br_n_bar: 'Sagi (bartender)', br_n_queue: 'Guy in the queue', br_n_dj: 'DJ Shakshuka', br_n_str: 'Next table', br_n_toilet: 'Someone in the toilet',
    br_p_order: 'Order a shot', br_p_water: 'Order a water', br_p_pool: 'Take a pool shot', br_p_juke: 'Change the song', br_p_toast: 'Toast with the table', br_p_dj: 'Request a song',
    br_p_toilet: 'Knock on the door', br_p_lava: 'Stare at the lava lamp', br_p_sit: 'Sit with Nehorai and Dolev', br_p_door: 'Go outside', br_p_leave: 'Head out for the job',
    br_skip: 'Skip ⏭', br_next: 'Next', br_roll: 'ROLL!', br_c_roll: "Let's roll", br_c_half: 'Just fifty-fifty',
    br_shots: 'Shots', br_buzz: 'Buzz', br_round: 'Round {n}/3', br_you: 'You', br_rollYou: 'Your roll', br_rollHim: 'Nehorai rolls…',
    br_sb: 'SHESH-BESH!', br_dbl: 'DOUBLES! ×2', br_tie: 'Tie — again', br_rWin: 'Your round!', br_rLose: "Nehorai's round",
    br_win: 'YOU WIN!', br_winSub: 'You set the split: 60/40', br_lose: 'NEHORAI WINS', br_loseSub: 'The split: 40 for you, 60 for them', br_half: 'FIFTY-FIFTY', br_halfSub: 'An even split',
    br_deal: "IT'S A DEAL!", br_dealSub: "Sami Crypto's villa",
    br_switchNo: "Not now — you're in the middle of something", br_cut: 'The bartender cut you off', br_hic: 'Hic!',
    br_help: 'WASD move · Shift hurry · E action · mouse look · 1–3 / Tab switch', br_helpT: 'Left: move · Right: look · Yellow: action',
    br_helpSeat: 'E / Space / click — next', br_helpDuel: 'E / Space — roll', br_helpWalk: 'Space / E — skip',
    br_w1: 'Wait, wait. Where to?', br_w2: "We're with Nehorai.", br_w3: 'Nehorai… go on in. No trouble.', br_w4: "Bro! We've been waiting an hour!", br_w5: 'Wait another one.',
    br_in1: 'Wow. You could cut this smoke with a knife.', br_in2: 'Nehorai and Dolev are in the corner. I can smell the hookah.',
    br_b_hi1: "What'll it be?", br_b_hi2: 'Another one?', br_b_hi3: "Arak. Cold as your ex's heart.", br_b_hi4: 'House special: "the Lava". Don\'t ask what\'s in it.',
    br_b_warn: "Sweetheart, that's your last one.", br_b_cut: "Enough. Water. It's on the house.", br_b_driver: "You're the driver? Driver's special — lemonade in a shot glass.",
    br_b_yoav: 'Water with lemon, like always?', br_y_water: 'Someone here has to remember the plan.', br_i_driver: '…that is actually nice.',
    br_r_1a: 'Ooff. That burns. Another.', br_r_1b: 'Cheers!', br_r_1c: 'Was that… arak?', br_r_2a: 'Smooth. Went right down.', br_r_2b: 'Did someone turn the music up?',
    br_r_3a: 'I think the floor is moving a little.', br_r_3b: "This bartender… he's my brother.", br_r_4a: 'I love you guys, you know that?', br_r_4b: 'Why are there two Nehorais?',
    br_r_5a: 'I feel great. Gre-at.', br_r_5b: 'Who moved the bar?',
    br_y_hadar: "Hadar, we're working tonight.", br_h_hands: "It's for the hands. So they don't shake.", br_y_ido: "Ido, you're driving later.", br_y_any: 'Remember we have a meeting.',
    br_pool_in: 'In! Did you see that?!', br_pool_out: '…the table is crooked.', br_pool_drunk: 'Wait, are there three white balls?',
    br_juke: 'New song: "{s}"', br_s1: 'Arak on the Moon', br_s2: 'Shesh-Besh Blues', br_s3: 'Lava in my Heart', br_s4: 'Hookah in the Rain', br_s5: 'A Chaser of Love',
    br_dj1: 'No requests. Only vibes.', br_dj2: "Bro, I'm in the middle of a build-up.", br_toilet1: 'Occupied!', br_toilet2: 'Two more minutes! …or twenty.',
    br_lava1: "You've been staring at a lava lamp for a minute.", br_lava2: 'Is it… breathing?', br_str1: 'Brothers! Come, cheers!', br_str2: 'Cheers! To a good night!', br_str_y: 'Cheers — with water.',
    br_door_early: 'Leaving already? You just got here.', br_door_wait: 'Close it with Nehorai first.',
    br_s_01: 'There they are! The legends. Sit, sit.', br_s_02: "One sec, I'm in the middle of beating him.", br_s_03: "You're in the middle of losing. In flip-flops.", br_s_04: 'The flip-flops are the secret. Feet need to breathe.',
    br_s_05ido: "How do you play in this smoke? I can't see the dice.", br_s_05hadar: "So who's winning?", br_s_05yoav: "You know it's a game of luck, right?",
    br_s_06: "Shesh-besh isn't luck, bro. It's respect.", br_s_07: 'OK. We have business to talk about. But first — three rounds, you and me. The winner sets the split.',
    br_s_08: 'And the loser buys a round.', br_s_09: 'Dolev, move. Let the guest sit.', br_s_10: "I'm the referee. No cheating.",
    br_d_win: "That's how it's done!", br_d_lose: 'The dice are cold tonight…', br_d_sb: 'SHESH-BESH! Duck!', br_d_tie: 'Tie. Again.',
    br_s_w: "Fine, fine. Sixty-forty to you. And I'm buying.", br_s_l: "Forty for you, and you're buying. Don't cry.", br_s_h: 'Fifty-fifty? You know what, fine.',
    br_s_cheers: 'Cheers!', br_s_cheersY: 'Cheers. With lemon.',
    br_s_11: 'You know Sami Crypto?', br_s_12: 'The guy who sold the whole neighbourhood "Samicoin"? My mom put her savings in it.',
    br_s_13: 'The coin went to zero. But Sami? Sami bought a villa. With a pool. I cleaned that pool all summer.',
    br_s_14: "I know that house like my own pocket. There's a safe in the office, behind a painting of a coin.", br_s_15: 'And safes… are my thing.',
    br_s_16: "So: Hadar, Dolev and Nehorai inside. I'm outside, on overwatch. Ido at the wheel.", br_s_17: 'We give the neighbourhood its money back. And a little stays with us.',
    br_s_18: 'So? Do we have a deal?', br_s_19: 'Deal.', br_s_20: "I'll just change into shoes.", br_s_21: "You're robbing a house in flip-flops?", br_s_22: "They're quieter.",
  });
})();

const HBar = {
  active: false, phase: 'off', H: null, o: null, scene: null, members: [], ci: 0, run: 0, _last: null, T: { force: null, fast: false },
  /* ---------------------------------------------------------------- tuning */
  C: {
    R: 0.27, WALK: 1.85, RUN: 3.4, ACC: 10, TURN: 9,
    // drinking: a shot adds SHOT buzz, absorbed over ABSORB s; buzz decays DECAY/s; the bartender warns as he pours shot no. WARN
    // (= CAP: "that's your last one" comes with the last real shot), then it is water
    SHOT: 0.21, ABSORB: 6, DECAY: 0.006, CAP: 6, WARN: 6, DRIVER_REAL: 1, MAXBUZZ: 1.3,
    ROOM: { x0: -8, x1: 8, z0: -13, z1: 0, h: 3.4 }, DOOR: { x0: 3.9, x1: 5.1, h: 2.3 },
    BARX: -5.0, BARZ0: -9.6, BARZ1: -1.9, ORDER: [-4.3, -6.4],
    TABLE: { x: 6.5, z: -10.7, w: 1.05, d: 0.62 }, NEH: { x: 7.6, z: -10.7 }, DOL: { x: 5.45, z: -10.7 }, // knees clear the table ends (sitLow knees ~0.41-0.49 m ahead)
    POUF: { x: 6.5, z: -9.62 },
    POOL: { x: 1.4, z: -4.1, w: 2.3, d: 1.3 }, JUKE: { x: 7.6, z: -0.75 }, DJ: { x: 0, z: -11.4 }, WC: { x: -5.6, z: -12.75 }, LAVA: { x: 6.72, z: -2.98 },
    STRANGERS: { x: -2.6, z: -2.9 }, EXIT: { x: 4.5, z: -0.55 },
    CROWD: { high: 34, med: 25, low: 13 },
  },
  FACES: { yoav: ['crew_faces', 0, 3], hadar: ['crew_faces', 1, 3], ido: ['crew_faces', 2, 3], nehorai: ['crew2_faces', 0, 2], dolev: ['crew2_faces', 1, 2] },
  ACC: { yoav: '#ffd23f', hadar: '#5cf2a8', ido: '#4da3ff', nehorai: '#ff8a5c', dolev: '#b7e36a', bouncer: '#c9b8ff', bar: '#ffb46a', queue: '#9fb3c8', dj: '#ff4fd8', str: '#ffe08a', toilet: '#9fb3c8' },
  IDS: ['ido', 'hadar', 'yoav'],
  NOOK_I: 1.3, // the paper lantern over the shesh-besh table

  cur() { return this.members[this.ci] || null; },
  member(id) { return this.members.find(m => m.id === id) || null; },
  get curId() { const m = this.cur(); return m ? m.id : null; },
  hasPose(n) { return !!(window.HModels && HModels.POSES && HModels.POSES.indexOf(n) >= 0); },
  pose(n, fb) { return this.hasPose(n) ? n : fb; },
  nameOf(id) { const k = 'br_n_' + id, s = t(k); return s && s !== k ? s : id; },
  sfxHas(n) { return !!(window.HAudio && HAudio.sfxNames && HAudio.sfxNames.indexOf(n) >= 0); },
  sfx(name, fb, o) { if (!window.HAudio) return; try { if (this.sfxHas(name)) HAudio.sfx(name, o); else if (fb) HAudio.sfx(fb, o); } catch (e) {} },
  own(x) { this._own.push(x); return x; },
  bl(rig, n, t, k, w, mask) { try { if (rig.blendPose) rig.blendPose(n, t, k, w, mask); else if (HModels.blendPose) HModels.blendPose(rig, n, t, k, w, mask); } catch (e) {} },
  rnd() { return this._R ? this._R() : Math.random(); },

  /* ======================================================================= lifecycle */
  open(H, o) {
    if (this.active) this.close();
    if (!H || !H.T || !H.renderer || !window.HModels) return false;
    o = o || {}; this.H = H; this.o = o; this.run++;
    this._yaw = undefined; this._wob = 0; this._burn = 0; this._vigO = -1; this._sqb = 0; this._sqc = null; this._camBlend = 0; this._lastCam = null; this._muf = 1; this._ledT = 0; this._frame = 0; this._keys = null; this._slow = false; this._skipReq = false; this._tap = false; this._roll = false; this._choice = -1; this.fp = null; this.cp = null; this.sc = null; this.duel = null; this._hid = null;
    const T = H.T; this.q = H.q || 'high'; this._own = []; this._R = HX.rng(4471); this._cars = []; this._lights = [];
    this.S = { t: 0, time: 0, msg: [], act: null, said: {}, juke: 0, dice: null, cut: 0.5, rounds: [], done: false, dealt: false, cool: {}, beat: 0 };
    this._v = new T.Vector3(); this._v2 = new T.Vector3(); this._v3 = new T.Vector3(); this._q = new T.Quaternion();
    this.scene = new T.Scene();
    this.build(T);
    this.setupMembers(o);
    this.buildCrowd(T);
    this.buildFx(T);
    const self = this;
    this._int = { scene: this.scene, update: dt => self.update(dt), camera: (dt, c, m) => self.camera(dt, c, m), touchButtons: () => self.touchButtons(),
      noSticks: () => self.phase === 'seat' || self.phase === 'walkin', pointerLock: true, exposure: 1.1, grade: 0.34, bloomTh: 0.74 };
    (H.extraScenes || (H.extraScenes = [])).push(this.scene);
    H.interior = this._int; H.state = 'interior';
    H.cam.yaw = Math.PI; H.cam.pitch = 0.16; H.cam.manualT = 0;
    const sm = H.renderer.shadowMap; this._sm = { on: sm.enabled, type: sm.type, auto: sm.autoUpdate };
    if (this.q !== 'low') { sm.enabled = true; sm.type = T.PCFSoftShadowMap; sm.autoUpdate = true; }
    this.active = true;
    this.ownSwitch = o.ownSwitch !== false;
    this.ui();
    HHud.prompt(); if (H.setMarker && H.marker) H.setMarker(null);
    try { if (H.renderer.compile) H.renderer.compile(this.scene, H.camera); } catch (e) {}
    this._mod = { preUpdate: () => { if (this.active) this.grabKeys(); } };
    this._mod2 = { update: () => { if (this.active) this.placeRigs(); } };
    (H.mods || (H.mods = [])).unshift(this._mod); H.mods.push(this._mod2);
    this._wd = setInterval(() => { if (this.active && (!this.H.active || this.H.interior !== this._int)) this.close(); }, 400);
    this.audioStart();
    if (o.skipWalkIn) this.startPlay(true); else this.startWalkIn();
    return true;
  },
  stop() { this.close(); },
  close() {
    if (!this.active) return this._last || null;
    const H = this.H, res = this.result();
    this.active = false; this.phase = 'off'; this.run++;
    clearInterval(this._wd); this._wd = null;
    if (H.mods) for (const md of [this._mod, this._mod2]) { const i = H.mods.indexOf(md); if (i >= 0) H.mods.splice(i, 1); }
    if (H.interior === this._int) { H.interior = null; if (H.state === 'interior') H.state = 'play'; }
    if (this._slow) { H.timeScale = 1; this._slow = false; }
    if (H.renderer && this._sm) { const sm = H.renderer.shadowMap; sm.enabled = this._sm.on; sm.type = this._sm.type; sm.autoUpdate = this._sm.auto; }
    if (window.HAudio) { try { if (HAudio.muffle) HAudio.muffle(0); HAudio.musicIntensity(0); } catch (e) {} }
    if (HHud.ready !== false && HHud.$) { HHud.prompt(); HHud.setObjective('', []); HHud.help(''); HHud.fade(0, 0.3); if (HHud.$.obj) HHud.$.obj.style.visibility = ''; }
    for (const m of this.members) {
      const rig = m.rig, g = rig.group, p = m.prev;
      this.hideProps(rig);
      if (g.parent) g.parent.remove(g);
      g.position.copy(p.pos); g.rotation.set(0, p.rot, 0); g.visible = p.vis;
      if (rig.mesh) rig.mesh.castShadow = !!p.cast;
      rig.base = undefined; rig.reach = undefined;
      try { rig.setPose('idle', 0, 1); } catch (e) {}
      if (!m.mine && p.parent && p.parent !== this.scene) p.parent.add(g);
      else if (m.mine && rig.mesh && rig.mesh.skeleton) { try { rig.mesh.skeleton.dispose(); } catch (e) {} } // a rig built here (no crew lent, the lab) is dropped: free its bone texture
    }
    if (H.extraScenes) { const i = H.extraScenes.indexOf(this.scene); if (i >= 0) H.extraScenes.splice(i, 1); }
    for (const l of this._lights) { if (l.shadow && l.shadow.map) { try { l.shadow.map.dispose(); } catch (e) {} } }
    for (const c of this._cars) { try { if (c.dispose) c.dispose(); } catch (e) {} }
    for (const p of (this.people || []).concat(this.nd ? [this.nd.neh, this.nd.dol] : [], this._dolSpare ? [{ rig: this._dolSpare }] : [])) { try { if (p.rig.mesh && p.rig.mesh.skeleton) p.rig.mesh.skeleton.dispose(); if (p.rig.dispose && p.rig.kind && p.rig.kind !== 'civ') p.rig.dispose(); } catch (e) {} }
    if (this.scene) this.scene.traverse(o2 => { if (o2.isMesh && !o2.isSkinnedMesh && o2.geometry && o2.userData.br) o2.geometry.dispose(); });
    for (const r of this._own) { try { r.dispose(); } catch (e) {} }
    this._own = []; this._cars = []; this._lights = []; this.people = []; this.dice = null;
    if (this.$) { this.$.root.remove(); this.$ = null; }
    this._hid = null; this.members = []; this.scene = null; this.S = null; this.fx = null; this.N = null; this.nd = null; this.bartender = null;
    this._last = res;
    return res;
  },
  result() {
    const S = this.S; if (!S) return this._last || null;
    const shots = {}, buzzBy = {}, water = {}; let mx = 0;
    for (const id of this.IDS) { const m = this.member(id); shots[id] = m ? m.shots : 0; water[id] = m ? m.water : 0; const b = m ? HX.clamp(m.buzz + m.pend, 0, 1) : 0; buzzBy[id] = +b.toFixed(3); mx = Math.max(mx, b); }
    return { shots, buzz: +mx.toFixed(3), buzzBy, water, dice: S.dice, cut: S.cut, rounds: S.rounds.slice(), time: +S.time.toFixed(1), done: !!S.done };
  },

  /* ---------------------------------------------------------------- the crew */
  setupMembers(o) {
    const given = (o.members || []).filter(mm => mm && mm.rig && mm.rig.group);
    this.members = this.IDS.map((id, k) => {
      const gv = given.find(mm => mm.id === id);
      let rig = gv && gv.rig, mine = false;
      if (!rig) { rig = HModels.person(id, {}); rig.fromModels = true; mine = true; }
      const g = rig.group;
      const m = { id, rig, mine, k, prev: { parent: g.parent, pos: g.position.clone(), rot: g.rotation.y, vis: g.visible, cast: rig.mesh ? rig.mesh.castShadow : false },
        x: 0, z: 0, y: 0, h: 0, vx: 0, vz: 0, spd: 0, at: Math.random() * 3, pose: 'idle', pk: 1, busy: 0, seq: null, spot: null, walk: null,
        shots: 0, water: 0, buzz: 0, pend: 0, lastShot: -99, acc: this.ACC[id], stepD: 0 };
      if (g.parent) g.parent.remove(g);
      this.scene.add(g); g.visible = true;
      if (rig.mesh) rig.mesh.castShadow = this.q !== 'low';
      return m;
    });
    const a = this.members.findIndex(m => m.id === (o.active || 'ido'));
    this.ci = a >= 0 ? a : 0;
  },
  // hand props (rig.glass / rig.cig are built lazily by HModels the first time they are read: only touch what we showed)
  showProp(rig, k, on) { if (!rig) return; if (on) (rig._brP || (rig._brP = {}))[k] = true; if (on || (rig._brP && rig._brP[k])) { const p = rig[k]; if (p) p.visible = !!on; } },
  hideProps(rig) { if (rig._brP) { for (const k in rig._brP) { const p = rig[k]; if (p) p.visible = false; } rig._brP = null; } },
  /* ======================================================================= geometry builder
     Static geometry accumulates per material key and is merged into one mesh each. Boxes get world-planar UVs (textures
     tile in metres, UVS = repeats per metre) and a baked face shade; colours are authored in sRGB and linearised here. */
  builder() {
    const T = this.H.T, acc = {}, cc = new Map(), self = this;
    const lin = hex => { let c = cc.get(hex); if (!c) { c = new T.Color(hex).convertSRGBToLinear(); cc.set(hex, c); } return c; };
    const A = key => acc[key] || (acc[key] = { p: [], n: [], u: [], c: [] });
    const F = [[1, 0, 0, [1, -1, 1, 1, -1, -1, 1, 1, -1, 1, 1, 1], 0.8], [-1, 0, 0, [-1, -1, -1, -1, -1, 1, -1, 1, 1, -1, 1, -1], 0.76], [0, 1, 0, [-1, 1, 1, 1, 1, 1, 1, 1, -1, -1, 1, -1], 1],
      [0, -1, 0, [-1, -1, -1, 1, -1, -1, 1, -1, 1, -1, -1, 1], 0.55], [0, 0, 1, [-1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1], 0.9], [0, 0, -1, [1, -1, -1, -1, -1, -1, -1, 1, -1, 1, 1, -1], 0.86]];
    const TRI = [0, 1, 2, 0, 2, 3];
    const b = {
      k: 1,
      // box: centre x/z, bottom y, size w/h/d, sRGB colour, ry = rotation about y
      bx(key, x, y, z, w, h, d, col, ry) {
        const a = A(key), c = lin(col), s = self.UVS[key] || 1, cs = ry ? Math.cos(ry) : 1, sn = ry ? Math.sin(ry) : 0, hw = w / 2, hh = h / 2, hd = d / 2, cy = y + hh, kk = this.k;
        for (let f = 0; f < 6; f++) {
          const fc = F[f], v = fc[3], sh = fc[4] * kk, nx = fc[0] * cs + fc[2] * sn, nz = -fc[0] * sn + fc[2] * cs;
          for (let i = 0; i < 6; i++) {
            const j = TRI[i] * 3, lx = v[j] * hw, ly = v[j + 1] * hh, lz = v[j + 2] * hd, wx = x + lx * cs + lz * sn, wz = z - lx * sn + lz * cs;
            a.p.push(wx, cy + ly, wz); a.n.push(nx, fc[1], nz); a.c.push(c.r * sh, c.g * sh, c.b * sh);
            if (f < 2) a.u.push(wz * s, (cy + ly) * s); else if (f < 4) a.u.push(wx * s, wz * s); else a.u.push(wx * s, (cy + ly) * s);
          }
        }
      },
      bb(key, x0, y0, z0, x1, y1, z1, col) { this.bx(key, (x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, col); },
      // cylinder / cone (r2 = top radius) along ax ('y' default, 'x', 'z'); x,y,z = centre of the base
      cy(key, x, y, z, r, h, col, seg, r2, ax, open) {
        const a = A(key), c = lin(col), kk = this.k; seg = seg || 10; if (r2 === undefined) r2 = r;
        const put = (lx, ly, lz, nx, ny, nz, sh, u, v) => {
          if (ax === 'x') { a.p.push(x + ly, y - lx, z + lz); a.n.push(ny, -nx, nz); } else if (ax === 'z') { a.p.push(x + lx, y - lz, z + ly); a.n.push(nx, -nz, ny); } else { a.p.push(x + lx, y + ly, z + lz); a.n.push(nx, ny, nz); }
          a.c.push(c.r * sh * kk, c.g * sh * kk, c.b * sh * kk); a.u.push(u, v);
        };
        for (let i = 0; i < seg; i++) {
          const a0 = i / seg * 6.2832, a1 = (i + 1) / seg * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), sh0 = 0.78 + 0.18 * s0, sh1 = 0.78 + 0.18 * s1, u0 = i / seg, u1 = (i + 1) / seg;
          put(c0 * r, 0, s0 * r, c0, 0, s0, sh0, u0, 0); put(c0 * r2, h, s0 * r2, c0, 0, s0, sh0, u0, 1); put(c1 * r2, h, s1 * r2, c1, 0, s1, sh1, u1, 1);
          put(c0 * r, 0, s0 * r, c0, 0, s0, sh0, u0, 0); put(c1 * r2, h, s1 * r2, c1, 0, s1, sh1, u1, 1); put(c1 * r, 0, s1 * r, c1, 0, s1, sh1, u1, 0);
          if (!open && r2 > 0.001) { put(0, h, 0, 0, 1, 0, 1, 0.5, 0.5); put(c1 * r2, h, s1 * r2, 0, 1, 0, 1, 0.5 + c1 * 0.5, 0.5 + s1 * 0.5); put(c0 * r2, h, s0 * r2, 0, 1, 0, 1, 0.5 + c0 * 0.5, 0.5 + s0 * 0.5); }
        }
      },
      // low-poly ellipsoid (cushions, pillows, plants, balls); jit = lumpiness
      sp(key, x, y, z, rx, ry, rz, col, jit, nl, ns) {
        const a = A(key), c = lin(col), kk = this.k, NL = nl || 5, NS = ns || 8;
        const P = (la, lo) => { const cl = Math.cos(la), j = 1 + (jit ? (Math.sin(la * 7.3 + lo * 5.1 + x * 3) * jit) : 0); return [Math.cos(lo) * cl * j, Math.sin(la) * j, Math.sin(lo) * cl * j]; };
        const put = q => { a.p.push(x + q[0] * rx, y + q[1] * ry, z + q[2] * rz); a.n.push(q[0], q[1], q[2]); const sh = (0.66 + 0.34 * Math.max(0, q[1] * 0.8 + 0.3)) * kk; a.c.push(c.r * sh, c.g * sh, c.b * sh); a.u.push((x + q[0] * rx) * 2 + (z + q[2] * rz), (y + q[1] * ry) * 2); };
        for (let i = 0; i < NL; i++) for (let j = 0; j < NS; j++) {
          const la0 = -1.5708 + i / NL * 3.1416, la1 = -1.5708 + (i + 1) / NL * 3.1416, lo0 = j / NS * 6.2832, lo1 = (j + 1) / NS * 6.2832;
          const p00 = P(la0, lo0), p01 = P(la0, lo1), p10 = P(la1, lo0), p11 = P(la1, lo1);
          put(p00); put(p10); put(p11); put(p00); put(p11); put(p01);
        }
      },
      // upright quad facing +z rotated by ry; uv = atlas rect [u0, v0, u1, v1]
      qd(key, x, y, z, w, h, ry, uv, col) {
        const a = A(key), c = lin(col === undefined ? 0xffffff : col), kk = this.k, cs = Math.cos(ry || 0), sn = Math.sin(ry || 0), hw = w / 2, hh = h / 2; uv = uv || [0, 0, 1, 1];
        const V = [[-hw, -hh, uv[0], uv[1]], [hw, -hh, uv[2], uv[1]], [hw, hh, uv[2], uv[3]], [-hw, hh, uv[0], uv[3]]];
        for (const i of TRI) { const q = V[i]; a.p.push(x + q[0] * cs, y + q[1], z - q[0] * sn); a.n.push(sn, 0, cs); a.c.push(c.r * kk, c.g * kk, c.b * kk); a.u.push(q[2], q[3]); }
      },
      // flat quad (floor decals, tops): uv rect, or world-planar when uv === 'w'; rot = turn the uv a quarter
      fq(key, x0, z0, x1, z1, y, col, uv, rot) {
        const a = A(key), c = lin(col === undefined ? 0xffffff : col), kk = this.k, s = self.UVS[key] || 1;
        const U = uv === 'w' ? [x0 * s, -z1 * s, x1 * s, -z0 * s] : (uv || [0, 0, 1, 1]);
        const V = rot ? [[x0, z1, U[0], U[3]], [x1, z1, U[0], U[1]], [x1, z0, U[2], U[1]], [x0, z0, U[2], U[3]]] : [[x0, z1, U[0], U[1]], [x1, z1, U[2], U[1]], [x1, z0, U[2], U[3]], [x0, z0, U[0], U[3]]];
        for (const i of TRI) { const q = V[i]; a.p.push(q[0], y, q[1]); a.n.push(0, 1, 0); a.c.push(c.r * kk, c.g * kk, c.b * kk); a.u.push(q[2], q[3]); }
      },
      // a loose cushion / pillow: a rounded-square face (w x h) that is d thick in the middle and pinches to a seam at the rim;
      // its front faces local +z, rx tilts the top back, ry turns it about y; lump = a little crush so no two look the same
      pil(key, x, y, z, w, h, d, col, ry, rx, lump) {
        const a = A(key), c = lin(col), kk = this.k, s = self.UVS[key] || 1, N = 12, n = 4, cs = Math.cos(ry || 0), sn = Math.sin(ry || 0), ct = Math.cos(rx || 0), st = Math.sin(rx || 0), lp = lump || 0, ph = x * 3.1 + z * 1.7;
        const G = []; // (N+1)^2 samples: [lx, ly, lz(front), nx, ny, nz(front), r]
        for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
          let u = i / N * 2 - 1, v = j / N * 2 - 1; let r = Math.pow(Math.pow(Math.abs(u), n) + Math.pow(Math.abs(v), n), 1 / n); if (r > 1) { u /= r; v /= r; r = 1; }
          const q = Math.max(0, 1 - Math.pow(r, 6)), th = d / 2 * Math.sqrt(q) * (1 + lp * Math.sin(u * 2.3 + v * 1.7 + ph)) * (1 - 0.12 * Math.exp(-(u * u + v * v) * 3) * (lp ? 1 : 0));
          const g = r > 1e-4 ? Math.max(-60, -3 * Math.pow(r, 5) / Math.max(0.03, Math.sqrt(q)) * d / 2) : 0, ru = r > 1e-4 ? Math.sign(u) * Math.pow(Math.abs(u), n - 1) * Math.pow(r, 1 - n) : 0, rv = r > 1e-4 ? Math.sign(v) * Math.pow(Math.abs(v), n - 1) * Math.pow(r, 1 - n) : 0;
          let nx = -g * ru / (w / 2), ny = -g * rv / (h / 2), nz = 1; const nl = Math.hypot(nx, ny, nz); G.push([u * w / 2, v * h / 2 - 0.04 * h * (1 - u * u) * (v < 0 ? 1 : 0), th, nx / nl, ny / nl, nz / nl, r]); }
        const put = (q, back) => { const lx = q[0], ly = q[1], lz = back ? -q[2] : q[2], nx = q[3], ny = q[4], nz = back ? -q[5] : q[5];
          const y2 = ly * ct + lz * st, z2 = -ly * st + lz * ct, ny2 = ny * ct + nz * st, nz2 = -ny * st + nz * ct;
          a.p.push(x + lx * cs + z2 * sn, y + y2, z - lx * sn + z2 * cs); a.n.push(nx * cs + nz2 * sn, ny2, -nx * sn + nz2 * cs);
          const sh = (0.7 + 0.3 * Math.max(0, ny2 * 0.7 + 0.35)) * (0.82 + 0.18 * (1 - Math.pow(q[6], 10))) * kk; a.c.push(c.r * sh, c.g * sh, c.b * sh); a.u.push((lx + x * 1.7) * s, (ly + z * 1.3 + (back ? 0.37 : 0)) * s); };
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q00 = G[j * (N + 1) + i], q10 = G[j * (N + 1) + i + 1], q11 = G[(j + 1) * (N + 1) + i + 1], q01 = G[(j + 1) * (N + 1) + i];
          put(q00); put(q10); put(q11); put(q00); put(q11); put(q01); put(q00, 1); put(q11, 1); put(q10, 1); put(q00, 1); put(q01, 1); put(q11, 1); }
      },
      // a tufted seat cushion (axis-aligned): a quilted top of puffy cells (cx x cz) with the seams and buttons sunk `puff`
      // below the crowns, edges rounded off, straight sides down to y0
      tuft(key, x0, z0, x1, z1, y0, y1, col, cx, cz, puff) {
        const a = A(key), c = lin(col), kk = this.k, s = self.UVS[key] || 1, rr = Math.min(0.055, (y1 - y0) * 0.45), RES = 5;
        const H = (px, pz) => { const fu = (px - x0) / (x1 - x0) * cx, fv = (pz - z0) / (z1 - z0) * cz, su = Math.abs(Math.sin(Math.PI * fu)), sv = Math.abs(Math.sin(Math.PI * fv));
          const e = Math.min(px - x0, x1 - px, pz - z0, z1 - pz), drop = e < rr ? rr - Math.sqrt(Math.max(0, rr * rr - (rr - e) * (rr - e))) : 0;
          return y1 + puff * (Math.pow(su, 0.55) * Math.pow(sv, 0.55) - 1) - drop; };
        const nxs = Math.max(2, Math.round(cx * RES)), nzs = Math.max(2, Math.round(cz * RES)), E = 0.004;
        const P = (i, k) => { const px = x0 + (x1 - x0) * i / nxs, pz = z0 + (z1 - z0) * k / nzs, py = H(px, pz); let nx = -(H(Math.min(x1, px + E), pz) - H(Math.max(x0, px - E), pz)) / (2 * E), nz = -(H(px, Math.min(z1, pz + E)) - H(px, Math.max(z0, pz - E))) / (2 * E); const l = Math.hypot(nx, 1, nz); return [px, py, pz, nx / l, 1 / l, nz / l]; };
        const put = q => { a.p.push(q[0], q[1], q[2]); a.n.push(q[3], q[4], q[5]); const sh = (0.62 + 0.38 * Math.pow(Math.max(0, (q[1] - (y1 - puff)) / puff), 0.8)) * kk; a.c.push(c.r * sh, c.g * sh, c.b * sh); a.u.push(q[0] * s * 1.3 + q[2] * 0.2, q[2] * s * 1.3); };
        const rows = []; for (let k = 0; k <= nzs; k++) { const r = []; for (let i = 0; i <= nxs; i++) r.push(P(i, k)); rows.push(r); }
        for (let k = 0; k < nzs; k++) for (let i = 0; i < nxs; i++) { const q00 = rows[k][i], q10 = rows[k][i + 1], q01 = rows[k + 1][i], q11 = rows[k + 1][i + 1]; put(q00); put(q01); put(q11); put(q00); put(q11); put(q10); }
        const side = (qa, qb, nx, nz) => { const lo = (q, y) => [q[0], y, q[2], nx, 0, nz]; const A0 = [qa[0], qa[1], qa[2], nx, 0, nz], B0 = [qb[0], qb[1], qb[2], nx, 0, nz]; put(lo(qa, y0)); put(lo(qb, y0)); put(B0); put(lo(qa, y0)); put(B0); put(A0); };
        for (let i = 0; i < nxs; i++) { side(rows[nzs][i], rows[nzs][i + 1], 0, 1); side(rows[0][i + 1], rows[0][i], 0, -1); }
        for (let k = 0; k < nzs; k++) { side(rows[k][0], rows[k + 1][0], -1, 0); side(rows[k + 1][nxs], rows[k][nxs], 1, 0); }
      },
      // a sagging cable / rope between two points (catenary-ish), radius r
      cable(key, x0, y0, z0, x1, y1, z1, sag, r, col, n) {
        n = n || 10; const pts = [];
        for (let i = 0; i <= n; i++) { const u = i / n; pts.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - sag * 4 * u * (1 - u), z0 + (z1 - z0) * u]); }
        this.tube(key, pts, r, col, 5);
      },
      tube(key, pts, r, col, rs) {
        const a = A(key), c = lin(col), kk = this.k; rs = rs || 5;
        for (let i = 0; i < pts.length - 1; i++) {
          const p = pts[i], q = pts[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.hypot(dx, dy, dz) || 1, tx = dx / L, ty = dy / L, tz = dz / L;
          let ux = 0, uy = 1, uz = 0; if (Math.abs(ty) > 0.9) { ux = 1; uy = 0; }
          let bx = ty * uz - tz * uy, by = tz * ux - tx * uz, bz = tx * uy - ty * ux; const bl = Math.hypot(bx, by, bz); bx /= bl; by /= bl; bz /= bl;
          const nx2 = by * tz - bz * ty, ny2 = bz * tx - bx * tz, nz2 = bx * ty - by * tx;
          for (let j = 0; j < rs; j++) {
            const a0 = j / rs * 6.2832, a1 = (j + 1) / rs * 6.2832, P = (pp, aa) => [pp[0] + (bx * Math.cos(aa) + nx2 * Math.sin(aa)) * r, pp[1] + (by * Math.cos(aa) + ny2 * Math.sin(aa)) * r, pp[2] + (bz * Math.cos(aa) + nz2 * Math.sin(aa)) * r];
            const N = aa => [bx * Math.cos(aa) + nx2 * Math.sin(aa), by * Math.cos(aa) + ny2 * Math.sin(aa), bz * Math.cos(aa) + nz2 * Math.sin(aa)];
            const v = [[P(p, a0), N(a0)], [P(q, a0), N(a0)], [P(q, a1), N(a1)], [P(p, a1), N(a1)]];
            for (const ii of TRI) { const w = v[ii]; a.p.push(w[0][0], w[0][1], w[0][2]); a.n.push(w[1][0], w[1][1], w[1][2]); const sh = (0.7 + 0.3 * Math.max(0, w[1][1])) * kk; a.c.push(c.r * sh, c.g * sh, c.b * sh); a.u.push(j / rs, i / pts.length); }
          }
        }
      },
      // -> meshes (one per material key) into `into`
      flush(into) {
        for (const key in acc) {
          const a = acc[key], mat = self.M[key]; if (!a.p.length || !mat) { delete acc[key]; continue; }
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(a.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(a.n, 3));
          g.setAttribute('uv', new T.Float32BufferAttribute(a.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(a.c, 3));
          g.computeBoundingSphere();
          const m = new T.Mesh(g, mat); m.userData.br = true; m.name = 'br-' + key;
          const soft = self.SOFT.indexOf(key) >= 0;
          m.castShadow = !soft && self.q !== 'low' && self.NOCAST.indexOf(key) < 0; m.receiveShadow = !soft && self.q !== 'low';
          if (soft) m.renderOrder = 3;
          into.add(m); delete acc[key];
        }
      },
    };
    return b;
  },
  UVS: { plaster: 0.45, brick: 0.7, floor: 0.32, tile: 1.25, aqua: 0.4, wood: 0.9, top: 0.55, velvet: 1.1, leather: 0.9, paint: 1.2, felt: 0.8, paver: 0.6, asphalt: 0.22, facade: 0.55 },
  SOFT: ['glass', 'bottle', 'emi', 'neon', 'glow', 'artE', 'shaft', 'water', 'pool'],
  NOCAST: ['floor', 'tile', 'paver', 'asphalt', 'top', 'felt', 'mirror', 'plaster', 'aqua', 'facade', 'ceil'],

  /* ---------------------------------------------------------------- textures + materials (canvas, all invented) */
  mats(T) {
    const H = this.H, own = x => this.own(x), aniso = Math.min(8, (H.renderer.capabilities.getMaxAnisotropy && H.renderer.capabilities.getMaxAnisotropy()) || 4), R = HX.rng(5521);
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
    const tx = (c, rep, lin) => { const x = own(new T.CanvasTexture(c)); x.encoding = lin ? T.LinearEncoding : T.sRGBEncoding; x.anisotropy = aniso; if (rep !== false) x.wrapS = x.wrapT = T.RepeatWrapping; return x; };
    const speck = (g, w, h, n, cols, a0, a1, s0, s1) => { for (let i = 0; i < n; i++) { g.globalAlpha = a0 + R() * (a1 - a0); g.fillStyle = cols[(R() * cols.length) | 0]; const s = s0 + R() * (s1 - s0); g.fillRect(R() * w, R() * h, s, s); } g.globalAlpha = 1; };
    const blot = (g, w, h, n, col, a0, a1, r0, r1) => { for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, r = r0 + R() * (r1 - r0), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col.replace('A', (a0 + R() * (a1 - a0)).toFixed(3))); gr.addColorStop(1, col.replace('A', '0')); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } };
    const X = {};
    // plaster: worn dark wall paint (tinted per wall by vertex colour)
    { const [c, g] = cv(256, 256); g.fillStyle = '#d8d4cf'; g.fillRect(0, 0, 256, 256); blot(g, 256, 256, 40, 'rgba(90,80,70,A)', 0.05, 0.16, 10, 50); speck(g, 256, 256, 3000, ['#fff', '#bbb', '#999'], 0.04, 0.12, 1, 3);
      g.strokeStyle = 'rgba(60,50,40,.12)'; for (let i = 0; i < 6; i++) { g.beginPath(); const x = R() * 256; g.moveTo(x, 0); for (let y = 0; y < 256; y += 16) g.lineTo(x + Math.sin(y * 0.1 + i) * 4, y); g.stroke(); } X.plaster = tx(c); }
    // exposed brick
    { const [c, g] = cv(256, 256); g.fillStyle = '#5a4a40'; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 16; j++) for (let i = -1; i < 5; i++) { const x = i * 64 + (j % 2) * 32, v = 0.75 + R() * 0.4, rr = 150 + R() * 40; g.fillStyle = `rgb(${rr * v | 0},${(70 + R() * 25) * v | 0},${(52 + R() * 18) * v | 0})`; g.fillRect(x + 2, j * 16 + 2, 60, 12); }
      speck(g, 256, 256, 2500, ['#000', '#d9b9a0', '#7a3a2a'], 0.05, 0.2, 1, 3); blot(g, 256, 256, 14, 'rgba(20,14,10,A)', 0.1, 0.3, 20, 60); X.brick = tx(c); }
    // floor: dark poured concrete, scuffs, sticky spills (+ a roughness map: spills are glossy)
    { const [c, g] = cv(512, 512); const [cr, gr2] = cv(512, 512);
      g.fillStyle = '#3c3a39'; g.fillRect(0, 0, 512, 512); blot(g, 512, 512, 60, 'rgba(15,12,10,A)', 0.1, 0.3, 20, 90); speck(g, 512, 512, 9000, ['#5a5856', '#222', '#4a4744'], 0.1, 0.35, 1, 2.5);
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 256); g.lineTo(512, 256); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke();
      gr2.fillStyle = '#c8c8c8'; gr2.fillRect(0, 0, 512, 512); speck(gr2, 512, 512, 3000, ['#fff', '#888'], 0.1, 0.3, 1, 4);
      for (let i = 0; i < 9; i++) { const x = R() * 512, y = R() * 512, n = 3 + (R() * 5 | 0); // a spill: a few overlapping blobs, glossy, barely darker
        for (let k = 0; k < n; k++) { const bx = x + (R() - 0.5) * 50, by = y + (R() - 0.5) * 30, rx = 6 + R() * 26, ry = 4 + R() * 14, a = R() * 3;
          g.save(); g.translate(bx, by); g.rotate(a); g.fillStyle = 'rgba(20,14,10,.07)'; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 6.283); g.fill(); g.restore();
          gr2.save(); gr2.translate(bx, by); gr2.rotate(a); gr2.fillStyle = '#4a4a4a'; gr2.beginPath(); gr2.ellipse(0, 0, rx, ry, 0, 0, 6.283); gr2.fill(); gr2.restore(); } }
      X.floor = tx(c); X.floorR = tx(cr, true, true); }
    // the nook: light grey 40 cm floor tiles (the photo)
    { const [c, g] = cv(128, 128); g.fillStyle = '#9a9892'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#c7c5bf'; g.fillRect(2, 2, 124, 124); speck(g, 128, 128, 1400, ['#b5b3ad', '#d6d4ce', '#a8a6a0'], 0.2, 0.5, 1, 3); blot(g, 128, 128, 5, 'rgba(110,105,95,A)', 0.05, 0.12, 10, 30); X.tile = tx(c); }
    // the nook walls: pale aqua paint, scuffs, a peeling patch
    { const [c, g] = cv(256, 256); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); blot(g, 256, 256, 26, 'rgba(120,140,135,A)', 0.04, 0.12, 10, 50); speck(g, 256, 256, 1500, ['#fff', '#9ab'], 0.04, 0.1, 1, 3);
      g.fillStyle = 'rgba(230,230,225,.8)'; for (let i = 0; i < 4; i++) { g.beginPath(); const x = R() * 220, y = R() * 200; g.moveTo(x, y); for (let k = 0; k < 7; k++) g.lineTo(x + R() * 30, y + R() * 24); g.fill(); } X.aqua = tx(c); }
    // dark varnished wood (counter, tables, panels)
    { const [c, g] = cv(256, 256); for (let r = 0; r < 4; r++) { let x = -((r * 97) % 140); while (x < 256) { const w = 110 + R() * 70, v = 0.8 + R() * 0.3; g.fillStyle = `rgb(${92 * v | 0},${52 * v | 0},${30 * v | 0})`; g.fillRect(x, r * 64, w - 1, 63); g.fillStyle = 'rgba(20,10,4,.6)'; g.fillRect(x + w - 1, r * 64, 1, 64); x += w; } g.fillStyle = 'rgba(15,8,3,.6)'; g.fillRect(0, r * 64 + 63, 256, 1); }
      g.strokeStyle = 'rgba(30,14,6,.25)'; for (let i = 0; i < 90; i++) { const y = R() * 256; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + R() * 5 - 2, 170, y + R() * 5 - 2, 256, y + R() * 3); g.stroke(); } X.wood = tx(c); }
    // the bar top: dark lacquer, wet rings and spills (+ roughness: wet = glossy)
    { const [c, g] = cv(512, 256), [cr, g2] = cv(512, 256); g.fillStyle = '#2a1810'; g.fillRect(0, 0, 512, 256); g.strokeStyle = 'rgba(80,40,18,.25)'; for (let i = 0; i < 60; i++) { const y = R() * 256; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + R() * 6 - 3, 340, y + R() * 6 - 3, 512, y); g.stroke(); }
      g2.fillStyle = '#6a6a6a'; g2.fillRect(0, 0, 512, 256); speck(g2, 512, 256, 1500, ['#999', '#444'], 0.1, 0.3, 1, 4);
      for (let i = 0; i < 46; i++) { const x = R() * 512, y = R() * 256, r = 9 + R() * 12; g.strokeStyle = `rgba(${150 + R() * 60 | 0},${120 + R() * 40 | 0},80,${0.12 + R() * 0.2})`; g.lineWidth = 1.5 + R() * 2; g.beginPath(); g.arc(x, y, r, 0, 6.283 * (0.6 + R() * 0.4)); g.stroke();
        g2.strokeStyle = '#111'; g2.lineWidth = 3 + R() * 2; g2.beginPath(); g2.arc(x, y, r, 0, 6.283); g2.stroke(); if (R() < 0.3) { g2.fillStyle = '#151515'; g2.beginPath(); g2.ellipse(x + 10, y + 4, 18 + R() * 20, 7 + R() * 6, R(), 0, 6.283); g2.fill(); } }
      X.top = tx(c); X.topR = tx(cr, true, true); }
    // mustard crushed velvet (the photo's couches): mottled, darker blotches
    { const [c, g] = cv(256, 256); g.fillStyle = '#dcae30'; g.fillRect(0, 0, 256, 256); blot(g, 256, 256, 60, 'rgba(165,112,8,A)', 0.1, 0.3, 6, 26); blot(g, 256, 256, 50, 'rgba(255,228,125,A)', 0.12, 0.3, 6, 22); speck(g, 256, 256, 5000, ['#f4cf5c', '#b48a1c', '#d0a028'], 0.15, 0.4, 1, 2);
      g.strokeStyle = 'rgba(255,236,160,.10)'; g.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + R() * 40 - 20, y + R() * 30, x + R() * 60 - 30, y + R() * 50); g.stroke(); } X.velvet = tx(c); } // + crushed-pile sheen streaks
    // tan leather: creases + wear
    { const [c, g] = cv(256, 256); g.fillStyle = '#c2aa76'; g.fillRect(0, 0, 256, 256); blot(g, 256, 256, 30, 'rgba(120,80,45,A)', 0.1, 0.25, 10, 40); blot(g, 256, 256, 20, 'rgba(240,215,180,A)', 0.1, 0.3, 8, 30);
      g.strokeStyle = 'rgba(90,60,30,.3)'; for (let i = 0; i < 40; i++) { const x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + R() * 20 - 10, y + R() * 10, x + R() * 40 - 20, y + R() * 16 - 8); g.stroke(); } X.leather = tx(c); }
    // the green painted table: pale, chalky green paint, brush strokes, worn through to an older cream coat and to wood
    { const [c, g] = cv(256, 256); g.fillStyle = '#a6c78e'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 520; i++) { const y = R() * 256, x = R() * 256; g.strokeStyle = ['rgba(196,222,160,.35)', 'rgba(128,176,100,.3)', 'rgba(176,210,140,.4)', 'rgba(222,232,196,.25)'][i % 4]; g.lineWidth = 1 + R() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + R() * 60, y + R() * 4 - 2); g.stroke(); }
      blot(g, 256, 256, 14, 'rgba(226,230,200,A)', 0.25, 0.5, 6, 18); blot(g, 256, 256, 10, 'rgba(90,110,60,A)', 0.06, 0.14, 8, 30);
      for (let i = 0; i < 26; i++) { g.fillStyle = R() < 0.4 ? 'rgba(124,92,58,.75)' : 'rgba(232,226,196,.75)'; g.beginPath(); const x = R() * 256, y = R() * 256; g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x + R() * 11 - 3, y + R() * 8 - 2); g.fill(); } X.paint = tx(c); }
    // facade render + pavement slabs + asphalt + felt
    { const [c, g] = cv(256, 256); g.fillStyle = '#6d6a66'; g.fillRect(0, 0, 256, 256); blot(g, 256, 256, 30, 'rgba(30,28,26,A)', 0.1, 0.3, 10, 60); speck(g, 256, 256, 4000, ['#888', '#444', '#999'], 0.1, 0.3, 1, 3); g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < 256; y += 64) g.fillRect(0, y, 256, 2); X.facade = tx(c); }
    { const [c, g] = cv(128, 128); g.fillStyle = '#4b4946'; g.fillRect(0, 0, 128, 128); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const v = 0.85 + R() * 0.25; g.fillStyle = `rgb(${120 * v | 0},${117 * v | 0},${112 * v | 0})`; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } speck(g, 128, 128, 900, ['#000', '#999'], 0.05, 0.2, 1, 3); blot(g, 128, 128, 6, 'rgba(20,20,20,A)', 0.1, 0.3, 6, 20); X.paver = tx(c); }
    { const [c, g] = cv(128, 128); g.fillStyle = '#26282c'; g.fillRect(0, 0, 128, 128); speck(g, 128, 128, 2600, ['#3d4046', '#17181a', '#4a4b4f'], 0.15, 0.4, 1, 2); X.asphalt = tx(c); }
    { const [c, g] = cv(64, 64); g.fillStyle = '#1e6a48'; g.fillRect(0, 0, 64, 64); speck(g, 64, 64, 900, ['#2a7e58', '#165a3a'], 0.3, 0.6, 1, 2); X.felt = tx(c); }
    { const [c, g] = cv(128, 128), gr = g.createRadialGradient(64, 64, 0, 64, 64, 63); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); X.pool = tx(c, false); }
    this.atlas(T, X, cv, tx, R);
    this.X = X;
    const env = this.makeEnv(T); this._env = env;
    const S = o => own(new T.MeshStandardMaterial(o)), B = o => own(new T.MeshBasicMaterial(o));
    this.M = {
      plaster: S({ map: X.plaster, vertexColors: true, roughness: 0.95, metalness: 0 }),
      brick: S({ map: X.brick, vertexColors: true, roughness: 0.9, metalness: 0 }),
      facade: S({ map: X.facade, vertexColors: true, roughness: 0.92, metalness: 0 }),
      ceil: S({ vertexColors: true, roughness: 1, metalness: 0 }),
      floor: S({ map: X.floor, roughnessMap: X.floorR, vertexColors: true, roughness: 0.6, metalness: 0.05, envMap: env, envMapIntensity: 0.7 }),
      tile: S({ map: X.tile, vertexColors: true, roughness: 0.36, metalness: 0, envMap: env, envMapIntensity: 0.22 }),
      aqua: S({ map: X.aqua, vertexColors: true, roughness: 0.92, metalness: 0 }),
      wood: S({ map: X.wood, vertexColors: true, roughness: 0.42, metalness: 0, envMap: env, envMapIntensity: 0.35 }),
      top: S({ map: X.top, roughnessMap: X.topR, vertexColors: true, roughness: 0.6, metalness: 0.05, envMap: env, envMapIntensity: 1.1 }),
      velvet: S({ map: X.velvet, vertexColors: true, roughness: 1, metalness: 0 }),
      leather: S({ map: X.leather, vertexColors: true, roughness: 0.5, metalness: 0, envMap: env, envMapIntensity: 0.3 }),
      paint: S({ map: X.paint, vertexColors: true, roughness: 0.75, metalness: 0 }),
      felt: S({ map: X.felt, vertexColors: true, roughness: 1, metalness: 0 }),
      paver: S({ map: X.paver, vertexColors: true, roughness: 0.75, metalness: 0, envMap: env, envMapIntensity: 0.3 }),
      asphalt: S({ map: X.asphalt, vertexColors: true, roughness: 0.38, metalness: 0, envMap: env, envMapIntensity: 0.6 }),
      vc: S({ vertexColors: true, roughness: 0.8, metalness: 0 }),
      gloss: S({ vertexColors: true, roughness: 0.25, metalness: 0, envMap: env, envMapIntensity: 0.8 }),
      metal: S({ vertexColors: true, roughness: 0.3, metalness: 0.85, envMap: env, envMapIntensity: 1.1 }),
      mirror: S({ color: 0x8a9098, roughness: 0.05, metalness: 1, envMap: env, envMapIntensity: 1.5 }),
      glass: S({ color: 0x9ab0b8, roughness: 0.04, metalness: 0.2, envMap: env, envMapIntensity: 1.4, transparent: true, opacity: 0.3, depthWrite: false }),
      bottle: S({ vertexColors: true, roughness: 0.06, metalness: 0.1, envMap: env, envMapIntensity: 1.3, emissive: 0x3a1e08, transparent: true, opacity: 0.86 }),
      water: S({ vertexColors: true, roughness: 0.05, metalness: 0, envMap: env, envMapIntensity: 1, transparent: true, opacity: 0.55, depthWrite: false }),
      art: S({ map: X.atlas, vertexColors: true, roughness: 0.65, metalness: 0 }),
      artG: S({ map: X.atlas, vertexColors: true, roughness: 0.3, metalness: 0, envMap: env, envMapIntensity: 0.5 }),
      artE: B({ map: X.atlas, vertexColors: true }),
      pool: B({ map: X.pool, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, fog: false }),
      neon: B({ map: X.atlas, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
      emi: B({ vertexColors: true }),
      board: S({ map: X.board, vertexColors: true, roughness: 0.5, metalness: 0, envMap: env, envMapIntensity: 0.25 }),
    };
    this.M.led = B({ color: 0xffffff }); this.own(this.M.led);
  },
  // the art atlas: posters, neon, signs, labels, the flower decal, the board — `this.P[name]` = uv rect
  atlas(T, X, cv, tx, R) {
    const [ac, g] = cv(1024, 1024), P = {}; this.P = P;
    const pan = (name, x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore(); P[name] = [x / 1024, 1 - (y + h) / 1024, (x + w) / 1024, 1 - y / 1024]; };
    const txt = (s, x, y, font, col, al, dir) => { g.font = font; g.fillStyle = col; g.textAlign = al || 'center'; g.textBaseline = 'middle'; if (dir) g.direction = dir; g.fillText(s, x, y); g.direction = 'inherit'; };
    const neon = (s, x, y, font, col, glow) => { g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = /[֐-׿]/.test(s) ? 'rtl' : 'ltr'; g.shadowColor = col; g.shadowBlur = glow || 18; g.strokeStyle = col; g.lineWidth = 5; g.strokeText(s, x, y); g.shadowBlur = (glow || 18) * 0.5; g.lineWidth = 2; g.strokeStyle = '#fff'; g.strokeText(s, x, y); g.shadowBlur = 0; g.direction = 'inherit'; };
    g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
    // ---- posters (0..512 x 0..384) ----
    pan('p_arak', 0, 0, 128, 192, (w, h) => { g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8331f'; g.beginPath(); g.arc(64, 70, 44, 0, 6.283); g.fill(); g.fillStyle = '#1a1a1a'; g.fillRect(52, 40, 24, 64); g.fillRect(58, 26, 12, 16); txt('ARAK', 64, 130, '900 30px Arial Black, Arial', '#1a1a1a'); txt('NIGHTS', 64, 156, '700 18px Arial', '#c8331f'); txt('כל חמישי', 64, 178, '700 14px Arial', '#1a1a1a', 'center', 'rtl'); });
    pan('p_dj', 128, 0, 128, 192, (w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a0a4a'); gr.addColorStop(1, '#ff3a8a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(64, 64, 36, 0, 6.283); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(56, 60, 10, 0, 6.283); g.arc(74, 66, 8, 0, 6.283); g.fill(); txt('DJ', 64, 120, '900 30px Arial Black, Arial', '#fff'); txt('SHAKSHUKA', 64, 146, '900 15px Arial', '#ffd23f'); txt('LIVE · LIVE · LIVE', 64, 172, '700 11px Arial', '#fff'); });
    pan('p_tour', 256, 0, 128, 192, (w, h) => { g.fillStyle = '#123a2c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#e8d6a8' : '#8a3a1a'; g.beginPath(); g.moveTo(10 + i * 18, 18); g.lineTo(19 + i * 18, 70); g.lineTo(28 + i * 18, 18); g.fill(); } txt('טורניר', 64, 100, '900 24px Arial', '#e8d6a8', 'center', 'rtl'); txt('שש־בש', 64, 130, '900 30px Arial', '#ffd23f', 'center', 'rtl'); txt('פרס: בקבוק ערק', 64, 162, '700 12px Arial', '#e8d6a8', 'center', 'rtl'); });
    pan('p_film', 384, 0, 128, 192, (w, h) => { g.fillStyle = '#101418'; g.fillRect(0, 0, w, h); const gr = g.createRadialGradient(64, 80, 4, 64, 80, 60); gr.addColorStop(0, '#ff8a2a'); gr.addColorStop(1, 'rgba(255,60,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; g.beginPath(); g.ellipse(64, 92, 18, 30, 0, 0, 6.283); g.fill(); g.fillRect(56, 120, 16, 30); txt('THE LAVA MAN', 64, 166, '900 14px Arial Black, Arial', '#ff8a2a'); txt('הוא חם. הוא נוזלי.', 64, 184, '700 10px Arial', '#ddd', 'center', 'rtl'); });
    pan('p_happy', 0, 192, 192, 128, (w, h) => { g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.fillRect(8, 8, w - 16, h - 16); txt('HAPPY HOUR', 96, 34, '900 26px Arial Black, Arial', '#ffd23f'); txt('1+1 על צ׳ייסרים', 96, 70, '900 20px Arial', '#fff', 'center', 'rtl'); txt('18:00–21:00', 96, 100, '700 16px Arial', '#ffd23f'); });
    pan('p_smoke', 192, 192, 128, 128, (w, h) => { g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d22'; g.lineWidth = 10; g.beginPath(); g.arc(64, 54, 38, 0, 6.283); g.moveTo(37, 27); g.lineTo(91, 81); g.stroke(); g.fillStyle = '#333'; g.fillRect(36, 50, 48, 9); txt('העישון אסור', 64, 106, '900 15px Arial', '#222', 'center', 'rtl'); g.save(); g.translate(92, 112); g.rotate(-0.4); g.fillStyle = '#ffd23f'; g.fillRect(-26, -9, 52, 16); txt('כמעט', 0, 0, '900 12px Arial', '#111', 'center', 'rtl'); g.restore(); });
    pan('p_wifi', 320, 192, 128, 64, (w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); txt('WiFi: LAVA_GUEST', 64, 20, '700 12px Arial', '#222'); txt('סיסמה: arak1234', 64, 42, '700 12px Arial', '#222', 'center', 'rtl'); });
    pan('menu', 0, 320, 256, 192, (w, h) => { g.fillStyle = '#1b201d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6b4a2a'; g.lineWidth = 10; g.strokeRect(0, 0, w, h); txt('תפריט', 128, 30, '900 26px Arial', '#f2efe6', 'center', 'rtl');
      [['צ׳ייסר ערק', '18'], ['צ׳ייסר "לבה"', '22'], ['בירה מהחבית', '32'], ['נרגילה', '60'], ['גרעינים', '10'], ['מים', 'חינם :)']].forEach((r, i) => { txt(r[0], 232, 62 + i * 21, '700 15px Arial', ['#f2efe6', '#ffb0c8', '#ffe08a', '#b0f0d0', '#f2efe6', '#a0d8ff'][i], 'right', 'rtl'); txt(r[1], 26, 62 + i * 21, '700 15px Arial', '#f2efe6', 'left'); }); });
    pan('wc', 256, 320, 128, 64, (w, h) => { g.fillStyle = '#1d3d5c'; g.fillRect(0, 0, w, h); txt('שירותים', 64, 32, '900 24px Arial', '#fff', 'center', 'rtl'); });
    pan('exit', 256, 384, 128, 64, (w, h) => { g.fillStyle = '#0f8a3c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(12, 18, 22, 30); g.fillStyle = '#0f8a3c'; g.fillRect(16, 22, 14, 26); g.fillStyle = '#fff'; g.beginPath(); g.arc(26, 27, 3, 0, 6.283); g.fill(); txt('יציאה', 84, 32, '900 22px Arial', '#fff', 'center', 'rtl'); });
    pan('tip', 384, 320, 128, 64, (w, h) => { g.fillStyle = '#f4ead0'; g.fillRect(0, 0, w, h); txt('טיפים = קארמה', 64, 32, '900 16px Arial', '#5a2a10', 'center', 'rtl'); });
    pan('bingo', 384, 384, 128, 128, (w, h) => { g.fillStyle = '#123b46'; g.fillRect(0, 0, w, h); for (const [x, y, n] of [[34, 34, 31], [70, 30, 7], [100, 52, 49], [48, 70, 12]]) { g.fillStyle = '#f4f4ee'; g.beginPath(); g.arc(x, y, 16, 0, 6.283); g.fill(); txt(String(n), x, y + 1, '900 14px Arial', '#123'); } txt('בינגו', 64, 104, '900 26px Arial', '#f4f4ee', 'center', 'rtl'); });
    pan('chess', 256, 448, 128, 64, (w, h) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { g.fillStyle = (i + j) % 2 ? '#1a1410' : '#e8dcc4'; g.fillRect(i * 16, j * 16, 16, 16); } });
    pan('flower', 512, 0, 192, 128, (w, h) => { // the poppy decal on the table edge (transparent background -> drawn on the paint colour)
      g.fillStyle = '#a6c78e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.strokeStyle = 'rgba(196,222,160,.3)'; g.lineWidth = 2; const y = R() * h; g.beginPath(); g.moveTo(R() * w, y); g.lineTo(R() * w, y + 2); g.stroke(); }
      for (const [x, y, r, c] of [[50, 66, 30, '#e0582a'], [92, 52, 26, '#f08a2a'], [132, 72, 30, '#d8402a'], [70, 92, 20, '#f6b23a'], [118, 98, 18, '#e86a2a']]) { for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; g.fillStyle = c; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.55, r * 0.35, a, 0, 6.283); g.fill(); } g.fillStyle = '#3a2210'; g.beginPath(); g.arc(x, y, r * 0.22, 0, 6.283); g.fill(); }
      g.strokeStyle = '#4a7a2a'; g.lineWidth = 4; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(30 + i * 30, 120); g.quadraticCurveTo(40 + i * 28, 100, 50 + i * 26, 80); g.stroke(); } });
    pan('labels', 512, 128, 256, 64, (w, h) => { const L = [['ARAK', '#e8e2d0', '#1a4a8a'], ['ZEV', '#f2f2f2', '#c22'], ['LAVA', '#ff8a2a', '#2a1410'], ['OUZO', '#e8f0f8', '#1a3a6a'], ['RUM', '#d8b070', '#3a1a08'], ['GIN', '#d0f0e8', '#1a5a4a'], ['TEQ', '#f4e0a0', '#6a2a08'], ['BRANDY', '#e0c090', '#4a1a10']];
      L.forEach((l, i) => { g.fillStyle = l[1]; g.fillRect(i * 32 + 2, 4, 28, 56); txt(l[0], i * 32 + 16, 32, '900 9px Arial', l[2]); }); });
    pan('juke', 512, 192, 128, 192, (w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff6a3a'); gr.addColorStop(0.5, '#ffd23f'); gr.addColorStop(1, '#ff3a8a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#1a0a1a'; g.beginPath(); g.arc(64, 70, 46, Math.PI, 0); g.lineTo(110, 130); g.lineTo(18, 130); g.fill(); for (let i = 0; i < 5; i++) { g.fillStyle = '#fff6d8'; g.fillRect(28, 66 + i * 12, 72, 8); } txt('LAVA-BOX', 64, 160, '900 18px Arial Black, Arial', '#1a0a1a'); });
    pan('cig', 640, 192, 128, 192, (w, h) => { g.fillStyle = '#7a1a1a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8e0c8'; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillRect(8 + i * 30, 30 + j * 32, 24, 22); g.fillStyle = ['#c22', '#26a', '#2a6', '#da2'][i]; g.fillRect(10 + i * 30, 32 + j * 32, 20, 6); g.fillStyle = '#e8e0c8'; } txt('סיגריות', 64, 16, '900 15px Arial', '#ffd88a', 'center', 'rtl'); });
    pan('window', 768, 128, 256, 128, (w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#3a1030'); gr.addColorStop(0.5, '#a04020'); gr.addColorStop(1, '#40104a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.55)'; for (const [x, s] of [[40, 1], [90, 0.9], [150, 1.05], [205, 0.95]]) { g.beginPath(); g.arc(x, 62 - 14 * s, 13 * s, 0, 6.283); g.fill(); g.fillRect(x - 20 * s, 66 - 8 * s, 40 * s, 80); } g.filter = 'blur(4px)'; g.drawImage(ac, 768, 128, 256, 128, 0, 0, 256, 128); g.filter = 'none'; });
    pan('shutter', 768, 256, 256, 128, (w, h) => { g.fillStyle = '#5b5e62'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { g.fillStyle = y % 12 ? '#6a6d72' : '#4a4d52'; g.fillRect(0, y, w, 3); } g.font = '900 40px Arial Black, Arial'; g.fillStyle = '#d83a8a'; g.save(); g.translate(60, 70); g.rotate(-0.12); g.fillText('ZIGGY', 0, 0); g.restore(); g.fillStyle = '#3ad8c0'; g.font = '900 26px Arial'; g.fillText('קקטוס', 150, 105); });
    pan('aptw', 768, 384, 128, 128, (w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffd89a'); gr.addColorStop(1, '#c87a3a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(60,30,10,.5)'; g.fillRect(0, 0, 28, h); g.fillRect(100, 0, 28, h); g.fillStyle = '#2a1a10'; g.fillRect(62, 0, 4, h); g.fillRect(0, 62, w, 4); });
    // ---- neon (black background: drawn additively) 0..1024 x 512..768 ----
    pan('n_lava', 0, 512, 512, 128, (w, h) => { neon('LAVA LOUNGE', 300, 66, '900 44px Arial Black, Arial', '#ff6a2a', 20); g.lineWidth = 5; g.strokeStyle = '#ff3a8a'; g.shadowColor = '#ff3a8a'; g.shadowBlur = 16; g.beginPath(); g.moveTo(40, 110); g.lineTo(52, 30); g.quadraticCurveTo(64, 14, 76, 30); g.lineTo(88, 110); g.closePath(); g.stroke(); g.beginPath(); g.arc(64, 84, 9, 0, 6.283); g.stroke(); g.beginPath(); g.arc(62, 52, 6, 0, 6.283); g.stroke(); g.shadowBlur = 0; });
    pan('n_one', 512, 512, 512, 128, (w, h) => { neon('עוד אחד ודי', 256, 64, 'italic 900 70px Arial', '#ff4fae', 24); });
    pan('n_dance', 0, 640, 384, 128, (w, h) => { neon('DANCE  ·  רוקדים', 192, 64, '900 50px Arial', '#3ae8ff', 20); });
    pan('n_open', 384, 640, 256, 128, (w, h) => { neon('OPEN', 128, 50, '900 58px Arial Black, Arial', '#ff3a3a', 18); neon('פתוח', 128, 104, '900 30px Arial', '#3aa8ff', 14); });
    pan('n_bar', 640, 640, 128, 256, (w, h) => { ['B', 'A', 'R'].forEach((s, i) => neon(s, 64, 50 + i * 78, '900 64px Arial Black, Arial', '#ffd23f', 16)); });
    pan('n_heart', 768, 640, 128, 128, (w, h) => { g.lineWidth = 6; g.strokeStyle = '#ff2a5a'; g.shadowColor = '#ff2a5a'; g.shadowBlur = 18; g.beginPath(); g.moveTo(64, 104); g.bezierCurveTo(10, 64, 20, 18, 64, 42); g.bezierCurveTo(108, 18, 118, 64, 64, 104); g.stroke(); g.shadowBlur = 0; });
    pan('n_shesh', 0, 768, 512, 128, (w, h) => { neon('שש־בש קלאב', 256, 64, '900 56px Arial', '#b7e36a', 20); });
    X.atlas = tx(ac, false);
    // the backgammon board (open, seen from above): two halves, 24 points, a burned flower in each half, the hinge in the middle
    { const [c, b] = cv(512, 384); b.fillStyle = '#b98a52'; b.fillRect(0, 0, 512, 384); for (let i = 0; i < 160; i++) { b.strokeStyle = `rgba(${90 + R() * 40 | 0},55,20,.18)`; b.lineWidth = 1; const y = R() * 384; b.beginPath(); b.moveTo(0, y); b.bezierCurveTo(170, y + R() * 8 - 4, 340, y + R() * 8 - 4, 512, y); b.stroke(); }
      b.fillStyle = '#d9b57f'; b.fillRect(20, 20, 220, 344); b.fillRect(272, 20, 220, 344); b.fillStyle = '#7a4a22'; b.fillRect(248, 0, 16, 384);
      for (let hlf = 0; hlf < 2; hlf++) for (let i = 0; i < 6; i++) { const x0 = 20 + hlf * 252 + i * 36.6; for (const top of [true, false]) { b.fillStyle = (i + (top ? 0 : 1)) % 2 ? '#4a2412' : '#efe0c0'; b.beginPath(); if (top) { b.moveTo(x0 + 2, 22); b.lineTo(x0 + 18.3, 168); b.lineTo(x0 + 34.6, 22); } else { b.moveTo(x0 + 2, 362); b.lineTo(x0 + 18.3, 216); b.lineTo(x0 + 34.6, 362); } b.fill(); } }
      b.strokeStyle = 'rgba(70,35,12,.6)'; b.lineWidth = 2; for (const cx of [130, 382]) { for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; b.beginPath(); b.ellipse(cx + Math.cos(a) * 12, 192 + Math.sin(a) * 12, 12, 5, a, 0, 6.283); b.stroke(); } b.beginPath(); b.arc(cx, 192, 5, 0, 6.283); b.stroke(); }
      b.fillStyle = 'rgba(70,35,12,.7)'; b.font = '900 16px Arial'; b.textAlign = 'center'; b.direction = 'rtl'; b.fillText('שש־בש', 130, 378); b.direction = 'inherit';
      X.board = tx(c, false); }
    // dice faces (6 cells, pips) for the duel dice: ivory/black (you) and red/white (Nehorai)
    for (const [k, bg, pip] of [['diceA', '#f4efe2', '#151515'], ['diceB', '#b8141e', '#ffffff']]) { const [c, d] = cv(384, 64); for (let i = 0; i < 6; i++) { d.fillStyle = bg; d.fillRect(i * 64, 0, 64, 64); d.strokeStyle = 'rgba(0,0,0,.25)'; d.lineWidth = 4; d.strokeRect(i * 64 + 2, 2, 60, 60); d.fillStyle = pip;
      const P2 = { 1: [[32, 32]], 2: [[18, 18], [46, 46]], 3: [[16, 16], [32, 32], [48, 48]], 4: [[18, 18], [46, 18], [18, 46], [46, 46]], 5: [[16, 16], [48, 16], [32, 32], [16, 48], [48, 48]], 6: [[18, 14], [46, 14], [18, 32], [46, 32], [18, 50], [46, 50]] }[i + 1];
      for (const [x, y] of P2) { d.beginPath(); d.arc(i * 64 + x, y, i === 0 && k === 'diceA' ? 8 : 6, 0, 6.283); d.fill(); } } X[k] = tx(c, false); }
    // the DJ's LED wall (redrawn at ~12 Hz)
    { const [c, d] = cv(96, 32); this._led = { c, d }; X.led = tx(c, false); X.led.magFilter = T.NearestFilter; X.led.minFilter = T.LinearFilter; }
  },
  makeEnv(T) { // a small room-like reflection map: dark walls, amber bar glow, neon pink, DJ cyan/magenta, warm pendants
    const H = this.H, pm = new T.PMREMGenerator(H.renderer), es = new T.Scene(), tmp = [];
    es.background = new T.Color(0x07050a);
    const add = (w, h, col, x, y, z, rx, ry) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide })); p.position.set(x, y, z); p.rotation.set(rx || 0, ry || 0, 0); es.add(p); tmp.push(p); };
    add(40, 40, 0x0c0a0e, 0, -3, 0, -Math.PI / 2); add(40, 40, 0x060508, 0, 4, 0, Math.PI / 2);
    add(7, 1.6, 0xc8741e, -9, 1.6, 0, 0, Math.PI / 2); add(2.4, 0.5, 0xff3a9a, -8.8, 3, 0, 0, Math.PI / 2); add(4, 2, 0x22c8e8, 0, 1.8, -9, 0, 0); add(2, 1.4, 0xd02ad0, 3, 2.2, -9, 0, 0);
    for (let i = 0; i < 4; i++) add(0.6, 0.6, 0xffc070, -4 + i * 2.2, 3.2, -1, Math.PI / 2, 0);
    add(3, 1.6, 0x8fd0c8, 9, 1.4, -4, 0, -Math.PI / 2); add(2, 1.2, 0xff6a2a, 0, 2.2, 9, 0, Math.PI);
    const rt = pm.fromScene(es, 0.035); pm.dispose();
    for (const m of tmp) { m.geometry.dispose(); m.material.dispose(); }
    this.own(rt);
    return rt.texture;
  },

  /* ======================================================================= the level */
  build(T) {
    const H = this.H, C = this.C, sc = this.scene, low = this.q === 'low', R = HX.rng(812), RM = C.ROOM;
    this.mats(T);
    const b = this.builder(), st = new T.Group(); st.name = 'br-static'; sc.add(st);
    this.boxes = []; this.circles = [];
    const solid = (x0, z0, x1, z1) => this.boxes.push([x0, z0, x1, z1]);
    sc.background = new T.Color(0x06080e);
    this.fog = new T.FogExp2(0x1b1222, 0.03); sc.fog = this.fog;
    // ---------------- floors, walls, ceiling
    b.fq('floor', -8, -8.4, 8, 0, 0, 0xffffff, 'w'); b.fq('floor', -8, -13, 3.4, -8.4, 0, 0xffffff, 'w');
    b.fq('tile', 3.4, -13, 8, -8.4, 0.003, 0x6c6a66, 'w');
    b.bb('gloss', -3, 0, -11, 3, 0.03, -7.5, 0x121016); b.bb('metal', -3.04, 0, -7.5, 3.04, 0.035, -7.44, 0x8a8478); b.bb('metal', 3, 0, -11, 3.04, 0.035, -7.5, 0x8a8478);
    b.bb('brick', -8.25, 0, -13.2, -8, RM.h, 0.3, 0xa89a90);
    b.bb('plaster', -8, 0, -13.25, 3.4, RM.h, -13, 0x4a2733);
    const aquaWall = (x0, z0, x1, z1, y0, y1) => { const lo = Math.min(y1, 0.93), hi = Math.max(y0, 1.03); // pale mint, a blue band at the couch backs (the photo)
      if (lo > y0) b.bb('aqua', x0, y0, z0, x1, lo, z1, 0x8cc6ba); if (y1 > 0.93 && y0 < 1.03) b.bb('aqua', x0, Math.max(y0, 0.93), z0, x1, Math.min(y1, 1.03), z1, 0x2f74a4); if (y1 > hi) b.bb('aqua', x0, hi, z0, x1, y1, z1, 0xa4d6cc); };
    aquaWall(3.4, -13.25, 3.55, -13, 0, RM.h); aquaWall(4.75, -13.25, 8, -13, 0, RM.h); aquaWall(3.55, -13.25, 4.75, -13, 2.2, RM.h);
    aquaWall(8, -13, 8.25, -8.4, 0, RM.h);
    b.bb('plaster', 8, 0, -8.4, 8.25, RM.h, 0, 0x2f2b3d);
    b.bb('vc', 3.55, 0, -14.2, 4.75, 2.2, -13.6, 0x050507); b.bb('vc', 3.4, 0, -14.2, 3.55, 2.2, -13.25, 0x050507); b.bb('vc', 4.75, 0, -14.2, 4.9, 2.2, -13.25, 0x050507);
    // front wall: inner plaster skin + outer brick, holes for the window (x -1.8..1.8, y .95..2.35) and the door (x 3.9..5.1, h 2.3)
    for (const [x0, x1, y0, y1] of [[-8.25, -1.8, 0, RM.h], [-1.8, 1.8, 0, 0.95], [-1.8, 1.8, 2.35, RM.h], [1.8, 3.9, 0, RM.h], [3.9, 5.1, C.DOOR.h, RM.h], [5.1, 8.25, 0, RM.h]]) {
      b.bb('plaster', x0, y0, 0, x1, y1, 0.06, 0x3c2a30); b.bb('brick', x0, y0, 0.06, x1, y1, 0.3, 0x8a6a5c); }
    b.bb('wood', -1.85, 0.9, 0.04, 1.85, 0.95, 0.34, 0x5a3a22); b.bb('metal', -1.85, 2.35, 0.1, 1.85, 2.4, 0.3, 0x2a2a2e);
    b.bb('ceil', -8.25, RM.h, -13.25, 8.25, RM.h + 0.1, 0.3, 0x141116);
    // skirting + dado rail in the dark part, wainscot under the bar's mirror wall
    b.bb('wood', -8, 0, -13, 3.4, 0.12, -12.96, 0x2a1a12); b.bb('wood', 7.96, 0, -8.4, 8, 0.12, 0, 0x2a1a12); b.bb('wood', -8, 0, -0.04, 8, 0.12, 0, 0x2a1a12);
    b.bb('wood', -8, 0.95, -13, 3.4, 1.0, -12.96, 0x3a2416); b.bb('wood', 7.96, 0.95, -8.4, 8, 1.0, 0, 0x3a2416);
    // ceiling clutter: ducts, a cable tray, beams, cables
    b.cy('metal', -7.6, 3.05, -6.2, 0.2, 15.2, 0x6c6e72, 12, undefined, 'x'); b.cy('metal', 5.6, 3.1, -12.4, 0.14, 11.8, 0x6c6e72, 10, undefined, 'z'); // 'z' runs from the base toward +z: -12.4..-0.6, inside the room
    for (let x = -7; x <= 7; x += 2.8) b.bb('wood', x - 0.09, 3.12, -13, x + 0.09, RM.h, 0, 0x1c1410);
    b.bb('metal', -7.6, 2.86, -12.6, -7.3, 2.9, -0.4, 0x3a3a3c);
    for (let i = 0; i < 9; i++) { const z0 = -1 - i * 1.4; b.cable('vc', -7.45, 2.9, z0, -7.45 + R() * 0.2, 2.9, z0 - 1.4, 0.1 + R() * 0.12, 0.012, 0x101010, 6); }
    // ---------------- the street front (the walk-in)
    b.fq('paver', -16, 0.3, 16, 4.3, 0, 0xffffff, 'w'); b.bb('facade', -16, 0, 4.3, 16, 0.14, 4.48, 0x9a958c);
    b.fq('asphalt', -16, 4.48, 16, 12, -0.02, 0xffffff, 'w'); b.bb('facade', -16, -0.02, 12, 16, 0.12, 12.15, 0x9a958c); b.fq('paver', -16, 12.15, 16, 14, 0.12, 0xffffff, 'w');
    for (let x = -14; x < 16; x += 3.2) b.bb('emi', x, -0.015, 8.15, x + 1.6, -0.012, 8.3, 0x7a7466);
    b.bb('facade', -16, 0, 14, 16, 10, 14.3, 0x4a4642); b.bb('brick', -16, 0, -0.02, -8.25, 3.4, 0.3, 0x6a5246); b.bb('brick', 8.25, 0, -0.02, 16, 3.4, 0.3, 0x6a5246);
    b.bb('facade', -16, RM.h, 0.06, 16, 10, 0.3, 0x5c5650);
    for (let fl = 0; fl < 2; fl++) for (let i = 0; i < 9; i++) { const x = -13 + i * 3.3, y = 4.6 + fl * 2.9, lit = R() < 0.45;
      b.qd(lit ? 'artE' : 'art', x, y, 0.31, 1.3, 1.5, 0, this.P.aptw, lit ? (R() < 0.5 ? 0xffd8a0 : 0xa0c0ff) : 0x1a1c22); b.bb('facade', x - 0.75, y - 0.85, 0.3, x + 0.75, y - 0.78, 0.5, 0x8a857c);
      if (R() < 0.4) b.bb('vc', x + 0.7, y - 0.7, 0.3, x + 1.4, y - 0.2, 0.62, 0xd8d8d2); }
    for (let i = 0; i < 9; i++) { const x = -13 + i * 3.3, y = 3.4 + R() * 5; b.qd(R() < 0.35 ? 'artE' : 'art', x, y, 13.98, 1.1, 1.3, Math.PI, this.P.aptw, R() < 0.35 ? 0xffc890 : 0x15161c); }
    b.qd('art', -11, 1.5, 0.32, 4, 2.8, 0, this.P.shutter, 0x9a9aa0); b.qd('art', 11.5, 1.5, 0.32, 4, 2.8, 0, this.P.shutter, 0x8a8a90); b.qd('art', 3, 1.4, 13.97, 5, 2.6, Math.PI, this.P.shutter, 0x7a7a80);
    // the door: frame, the heavy door swung open against the facade, a canopy with downlights, the sign
    b.bb('metal', 3.82, 0, 0.0, 3.9, 2.38, 0.34, 0x18181a); b.bb('metal', 5.1, 0, 0.0, 5.18, 2.38, 0.34, 0x18181a); b.bb('metal', 3.82, 2.3, 0.0, 5.18, 2.38, 0.34, 0x18181a);
    b.bb('metal', 3.6, 2.5, 0.3, 5.4, 2.58, 1.25, 0x1a1a1e); for (const x of [4.0, 5.0]) { b.k = 3; b.cy('emi', x, 2.48, 0.9, 0.05, 0.02, 0xfff0d8, 8); b.k = 1; }
    b.bb('metal', 2.7, 2.72, 0.3, 6.3, 3.6, 0.36, 0x0c0c0e); b.k = 2.6; b.qd('neon', 4.5, 3.16, 0.37, 3.5, 0.875, 0, this.P.n_lava); b.k = 1;
    b.bb('metal', 2.5, 2.55, 0.3, 2.56, 4.15, 1.1, 0x0c0c0e); b.k = 2.2; b.qd('neon', 2.47, 3.35, 0.7, 0.6, 1.5, -Math.PI / 2, this.P.n_bar); b.qd('neon', 2.59, 3.35, 0.7, 0.6, 1.5, Math.PI / 2, this.P.n_bar); b.k = 1;
    // the window: glowing silhouettes from outside, glass, an OPEN neon (mirrored from inside)
    b.k = 1.15; b.qd('artE', 0, 1.65, 0.31, 3.6, 1.4, 0, this.P.window); b.k = 1; b.qd('glass', 0, 1.65, 0.16, 3.6, 1.4, 0);
    b.k = 2.2; b.qd('neon', -0.9, 1.85, 0.24, 0.9, 0.45, 0, this.P.n_open); const po = this.P.n_open; b.qd('neon', -0.9, 1.85, 0.22, 0.9, 0.45, Math.PI, [po[2], po[1], po[0], po[3]]); b.k = 1;
    // street lamp, a bench, a scooter, bins and bags, a planter
    b.cy('metal', -4.6, 0, 4.1, 0.07, 4.7, 0x3a3c40, 8); b.bb('metal', -4.68, 4.62, 2.9, -4.52, 4.7, 4.15, 0x3a3c40); b.bb('metal', -4.78, 4.48, 2.75, -4.42, 4.62, 3.25, 0x2a2a2e); b.k = 3; b.bb('emi', -4.74, 4.46, 2.8, -4.46, 4.48, 3.2, 0xffb060); b.k = 1;
    b.bb('wood', -8.6, 0.42, 0.9, -6.8, 0.48, 1.35, 0x6a4a2a); for (const x of [-8.4, -7.0]) b.bb('metal', x - 0.04, 0, 0.95, x + 0.04, 0.42, 1.3, 0x2a2a2e);
    b.bx('vc', 1.2, 0.18, 3.7, 0.3, 0.45, 1.25, 0x2a5a8a, 0.1); b.cy('vc', 1.17, 0.18, 3.1, 0.17, 0.08, 0x111111, 10, undefined, 'x'); b.cy('vc', 1.24, 0.18, 4.3, 0.17, 0.08, 0x111111, 10, undefined, 'x'); b.cy('metal', 1.2, 0.6, 3.15, 0.02, 0.6, 0x888888, 6);
    for (const [x, z, c] of [[9.6, 0.8, 0x1d6a3a], [10.4, 0.8, 0x1d4a8a]]) { b.bb('vc', x - 0.35, 0, z - 0.3, x + 0.35, 1.1, z + 0.3, c); }
    for (let i = 0; i < 4; i++) b.sp('vc', 10.9 + R() * 0.6, 0.25, 0.9 + R() * 0.5, 0.3, 0.26, 0.28, 0x111214, 0.12);
    b.bb('facade', -2.4, 0, 0.32, -1.9, 0.55, 0.9, 0x6a625a); b.sp('vc', -2.15, 0.7, 0.6, 0.35, 0.3, 0.3, 0x2a5a2a, 0.2);
    // velvet ropes + stanchions (the gate rope is dynamic, see below)
    const posts = [[3.2, 1.75], [5.5, 1.75], [6.7, 1.75], [7.9, 1.75], [9.1, 1.75]];
    for (const [x, z] of posts) { b.cy('metal', x, 0, z, 0.16, 0.03, 0xd8c070, 12); b.cy('metal', x, 0.03, z, 0.028, 0.9, 0xd8c070, 8); b.sp('metal', x, 0.96, z, 0.045, 0.045, 0.045, 0xe8d080); }
    for (let i = 1; i < posts.length - 1; i++) b.cable('vc', posts[i][0], 0.88, posts[i][1], posts[i + 1][0], 0.88, posts[i + 1][1], 0.16, 0.022, 0x8a1020, 10);
    // ---------------- inside: the entrance curtain rail, coat hooks, the cigarette machine, the bar menu
    b.cy('metal', 3.75, 2.32, -0.42, 0.018, 1.5, 0x8a8a8a, 6, undefined, 'x');
    b.bb('art', -7.7, 0, -1.25, -7.05, 1.7, -0.6, 0x9a2020); b.k = 1.2; b.qd('artE', -7.04, 1.15, -0.92, 0.6, 0.9, Math.PI / 2, this.P.cig); b.k = 1; solid(-7.75, -1.3, -6.95, -0.55);
    b.qd('art', -7.97, 1.9, -1.5, 1.6, 1.2, Math.PI / 2, this.P.menu); b.bb('wood', -8, 1.28, -2.33, -7.94, 2.52, -0.67, 0x4a2a14);
    for (let i = 0; i < 5; i++) { b.bb('metal', 6.95 - i * 0.3, 1.7, -0.06, 6.98 - i * 0.3, 1.74, -0.12, 0xb0a080); if (i % 2) b.sp('vc', 6.96 - i * 0.3, 1.45, -0.18, 0.14, 0.3, 0.08, [0x2a3a5a, 0x3a2a2a][i % 2], 0.1); }
    b.qd('art', 6.2, 1.6, -0.08, 0.5, 0.75, Math.PI, this.P.p_arak); b.qd('art', -3.2, 1.7, -0.08, 0.6, 0.9, Math.PI, this.P.p_dj); b.qd('art', 2.6, 1.6, -0.08, 0.9, 0.6, Math.PI, this.P.p_happy);
    // ---------------- the bar: counter, foot rail, back bar, mirror, shelves, bottles, taps, pendants
    const BX = C.BARX, Z0 = C.BARZ0, Z1 = C.BARZ1;
    b.bb('wood', BX - 0.6, 0, Z0, BX, 1.03, Z1, 0x6a4028); for (let z = Z0 + 0.15; z < Z1; z += 0.3) b.bb('wood', BX - 0.02, 0.12, z, BX + 0.012, 0.98, z + 0.1, 0x4a2a18);
    b.bb('top', BX - 0.66, 1.03, Z0 - 0.04, BX + 0.06, 1.08, Z1 + 0.04, 0xffffff); b.bb('wood', BX - 0.66, 1.0, Z0 - 0.62, -8, 1.08, Z0 - 0.04, 0x5a3420); b.bb('wood', BX - 0.66, 0, Z0 - 0.6, -8, 1.0, Z0, 0x5a3420);
    b.bb('wood', BX - 0.66, 0, Z1, -8, 1.08, Z1 + 0.5, 0x5a3420);
    b.k = 2.4; b.bb('emi', BX + 0.04, 1.0, Z0, BX + 0.06, 1.015, Z1, 0xff9a3a); b.k = 1;
    b.cy('metal', BX + 0.13, 0.2, Z0 + 0.1, 0.025, Z1 - Z0 - 0.2, 0xc8a050, 8, undefined, 'z');
    for (let z = Z0 + 0.4; z < Z1; z += 1.2) b.bb('metal', BX, 0.18, z - 0.015, BX + 0.14, 0.22, z + 0.015, 0xc8a050);
    b.bb('wood', -8, 0, Z0 + 0.1, -7.45, 0.95, Z1 - 0.1, 0x3a2416); b.bb('top', -8, 0.95, Z0 + 0.1, -7.4, 0.99, Z1 - 0.1, 0xffffff);
    b.k = 1.3; b.qd('artE', -7.44, 0.5, -3.4, 0.9, 0.75, Math.PI / 2, this.P.aptw, 0x9ad0ff); b.k = 1; // the glowing fridge door
    b.bb('mirror', -8, 1.15, Z0 + 0.5, -7.96, 2.62, Z1 - 0.6, 0xffffff); b.bb('wood', -8, 2.62, Z0 + 0.4, -7.9, 2.72, Z1 - 0.5, 0x2a1a10);
    const BOT = [0x2a6a3a, 0x8a5a1a, 0xd8e8f0, 0x3a2410, 0x5a1a2a, 0xc0d8e0, 0x1a3a6a, 0xa86a1a, 0xe0c040];
    for (const sy of [1.3, 1.78, 2.24]) {
      b.bb('glass', -7.95, sy - 0.02, Z0 + 0.5, -7.62, sy, Z1 - 0.6, 0xffffff); b.k = 2.2; b.bb('emi', -7.94, sy - 0.03, Z0 + 0.5, -7.92, sy - 0.02, Z1 - 0.6, 0xffa040); b.k = 1;
      for (let z = Z0 + 0.62; z < Z1 - 0.7; z += 0.13 + R() * 0.06) { const c = BOT[(R() * BOT.length) | 0], h = 0.22 + R() * 0.12, x = -7.82 + R() * 0.12;
        b.cy('bottle', x, sy, z, 0.036, h, c, 8); b.cy('bottle', x, sy + h, z, 0.036, 0.04, c, 8, 0.014); b.cy('bottle', x, sy + h + 0.04, z, 0.014, 0.06, c, 6); b.cy('vc', x, sy + h + 0.1, z, 0.016, 0.02, 0x222222, 6);
        if (R() < 0.7) { const lb = this.P.labels, li = (R() * 8) | 0, lw = (lb[2] - lb[0]) / 8; b.qd('art', x + 0.037, sy + h * 0.45, z, 0.05, h * 0.42, Math.PI / 2, [lb[0] + li * lw, lb[1], lb[0] + (li + 1) * lw, lb[3]]); } } }
    b.k = 2.4; b.qd('neon', -7.9, 2.98, -5.75, 2.6, 0.62, Math.PI / 2, this.P.n_one); b.k = 1;
    b.bb('metal', BX - 0.42, 1.08, -6.12, BX - 0.26, 1.5, -5.82, 0xc0c4c8); for (let i = 0; i < 4; i++) { const z = -6.08 + i * 0.09; b.cy('metal', BX - 0.22, 1.36, z, 0.008, 0.06, 0xc0c4c8, 6, undefined, 'x'); b.cy('vc', BX - 0.18, 1.36, z, 0.014, 0.14, [0xffd23f, 0x2a6aff, 0xff3a3a, 0x2ad07a][i], 6); }
    b.bb('metal', BX - 0.62, 1.08, -6.35, BX - 0.18, 1.1, -5.65, 0x5a5a5e);
    for (let i = 0; i < 12; i++) b.cy('glass', BX - 0.52 + (i % 3) * 0.07, 1.08, -8.3 + Math.floor(i / 3) * 0.07, 0.022, 0.055, 0xffffff, 7, 0.026);
    b.bb('vc', BX - 0.6, 1.08, -8.42, BX - 0.3, 1.09, -8.02, 0x1a1a1a);
    b.bb('metal', -7.9, 0.99, -2.75, -7.5, 1.25, -2.35, 0x2a2a2e); b.bb('vc', -7.86, 1.25, -2.7, -7.6, 1.3, -2.4, 0x111111);
    b.cy('glass', BX - 0.45, 1.08, -2.4, 0.06, 0.16, 0xffffff, 10); b.qd('art', BX - 0.38, 1.16, -2.4, 0.1, 0.05, Math.PI / 2, this.P.tip); b.sp('vc', BX - 0.45, 1.11, -2.4, 0.04, 0.02, 0.04, 0x3a8a3a, 0.3);
    b.cy('vc', BX - 0.45, 1.08, -3.2, 0.09, 0.07, 0x1a1a1a, 10); for (let i = 0; i < 6; i++) b.sp('vc', BX - 0.45 + (R() - 0.5) * 0.08, 1.15, -3.2 + (R() - 0.5) * 0.08, 0.028, 0.02, 0.028, 0x9ad23a, 0.1);
    for (const z of [-2.9, -4.95, -7.0, -9.0]) { // pendants: cord, shade, bulb
      b.cy('vc', BX - 0.25, 2.28, z, 0.006, RM.h - 2.28, 0x111111, 4); b.cy('metal', BX - 0.25, 2.12, z, 0.2, 0.2, 0x202326, 12, 0.05, undefined, true); b.k = 4; b.sp('emi', BX - 0.25, 2.16, z, 0.05, 0.05, 0.05, 0xffc890); b.k = 1; }
    solid(-8, Z0 - 0.62, BX + 0.06, Z1 + 0.5);
    for (const z of [-3.2, -5.35, -7.45]) { b.cy('metal', BX + 0.28, 0, z, 0.2, 0.02, 0x2a2a2e, 10); b.cy('metal', BX + 0.28, 0.02, z, 0.03, 0.72, 0x9a9ca0, 6); b.cy('metal', BX + 0.28, 0.26, z, 0.16, 0.02, 0x9a9ca0, 10, 0.16, undefined, true); b.cy('leather', BX + 0.28, 0.72, z, 0.19, 0.06, 0x3a1a12, 12); }
    // ---------------- the DJ corner: booth, decks, speakers, truss, LED wall, floor cables
    b.bb('wood', -1.45, 0, -12.4, 1.45, 1.02, -11.6, 0x16141a); b.bb('metal', -1.5, 1.02, -12.45, 1.5, 1.06, -11.55, 0x2a2a2e);
    for (const x of [-0.8, 0.8]) { b.bb('vc', x - 0.25, 1.06, -12.25, x + 0.25, 1.1, -11.8, 0x1a1a1c); b.cy('vc', x, 1.1, -12.02, 0.15, 0.015, 0x0c0c0c, 16); b.cy('metal', x, 1.115, -12.02, 0.03, 0.01, 0xc0c0c0, 8); }
    b.bb('vc', -0.22, 1.06, -12.25, 0.22, 1.12, -11.8, 0x222226); b.k = 3; for (let i = 0; i < 6; i++) b.bb('emi', -0.18 + i * 0.07, 1.12, -11.86, -0.15 + i * 0.07, 1.125, -11.84, [0x3aff8a, 0x3aff8a, 0xffd23f, 0xffd23f, 0xff3a3a, 0x3ae8ff][i]); b.k = 1;
    b.bx('vc', 0.15, 1.06, -12.3, 0.34, 0.02, 0.24, 0x1a1a1e, 0.3); b.bx('artE', 0.15, 1.08, -12.42, 0.32, 0.22, 0.01, 0x3a4a8a, 0.3);
    for (const sx of [-2.3, 2.3]) { b.bb('vc', sx - 0.32, 0, -12.5, sx + 0.32, 1.45, -11.95, 0x121214); b.cy('vc', sx, 0.45, -11.94, 0.24, 0.03, 0x2a2a2e, 14, 0.2, 'z'); b.cy('vc', sx, 1.12, -11.94, 0.1, 0.03, 0x2a2a2e, 10, 0.08, 'z'); solid(sx - 0.36, -12.55, sx + 0.36, -11.9); }
    solid(-1.5, -12.6, 1.5, -11.52); solid(-2.2, -13, 2.2, -12.4);
    b.bb('metal', -2.8, 3.1, -11.5, 2.8, 3.16, -11.44, 0x2a2a2e); b.bb('metal', -2.8, 3.1, -11.2, 2.8, 3.16, -11.14, 0x2a2a2e); for (let x = -2.7; x < 2.8; x += 0.3) b.bx('metal', x, 3.1, -11.32, 0.02, 0.06, 0.34, 0x2a2a2e, 0.6);
    for (const [x0, z0, x1, z1] of [[-1.2, -11.6, -2.3, -11.9], [1.2, -11.6, 2.3, -11.9], [0, -11.55, 0.4, -9.8]]) { b.tube('vc', [[x0, 0.015, z0], [(x0 + x1) / 2 + 0.2, 0.015, (z0 + z1) / 2 + 0.25], [x1, 0.015, z1]], 0.012, 0x0a0a0a, 4); }
    b.bb('vc', 0.12, 0.003, -10.6, 0.3, 0.008, -10.5, 0x9a9a9a); b.bb('vc', 0.25, 0.003, -10.0, 0.45, 0.008, -9.9, 0x9a9a9a);
    // ---------------- the pool table + its lamp
    const P = C.POOL;
    b.bb('wood', P.x - P.w / 2, 0.62, P.z - P.d / 2, P.x + P.w / 2, 0.8, P.z + P.d / 2, 0x4a2414); b.fq('felt', P.x - P.w / 2 + 0.1, P.z - P.d / 2 + 0.1, P.x + P.w / 2 - 0.1, P.z + P.d / 2 - 0.1, 0.802, 0xffffff, 'w');
    for (const [x0, z0, x1, z1] of [[P.x - P.w / 2, P.z - P.d / 2, P.x + P.w / 2, P.z - P.d / 2 + 0.1], [P.x - P.w / 2, P.z + P.d / 2 - 0.1, P.x + P.w / 2, P.z + P.d / 2], [P.x - P.w / 2, P.z - P.d / 2, P.x - P.w / 2 + 0.1, P.z + P.d / 2], [P.x + P.w / 2 - 0.1, P.z - P.d / 2, P.x + P.w / 2, P.z + P.d / 2]]) b.bb('wood', x0, 0.8, z0, x1, 0.86, z1, 0x5a2c18);
    for (const [px, pz] of [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]]) b.cy('vc', P.x + px * (P.w / 2 - 0.09), 0.805, P.z + pz * (P.d / 2 - 0.09), 0.055, 0.06, 0x050505, 10);
    for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.bb('wood', P.x + lx * (P.w / 2 - 0.2) - 0.08, 0, P.z + lz * (P.d / 2 - 0.2) - 0.08, P.x + lx * (P.w / 2 - 0.2) + 0.08, 0.62, P.z + lz * (P.d / 2 - 0.2) + 0.08, 0x3a1c10);
    const BALL = [0xffd23f, 0x2a4aff, 0xff3a2a, 0x7a2aa8, 0xff8a1a, 0x1a8a3a, 0x8a1a1a, 0x111111];
    for (let i = 0; i < 8; i++) b.sp('gloss', P.x + 0.3 + (i % 3) * 0.07 + Math.floor(i / 3) * 0.12, 0.83, P.z - 0.12 + (i % 3) * 0.08 - Math.floor(i / 3) * 0.05, 0.028, 0.028, 0.028, BALL[i], 0, 4, 6);
    b.cy('wood', P.x - 0.6, 0.87, P.z + 0.5, 0.011, 1.45, 0xd8b080, 6, 0.006, 'x');
    b.bb('metal', P.x - 0.8, 1.72, P.z - 0.22, P.x + 0.8, 1.86, P.z + 0.22, 0x1a3a2a); b.k = 3; b.bb('emi', P.x - 0.75, 1.715, P.z - 0.17, P.x + 0.75, 1.72, P.z + 0.17, 0xfff0c8); b.k = 1;
    for (const x of [P.x - 0.6, P.x + 0.6]) b.cy('vc', x, 1.86, P.z, 0.006, RM.h - 1.86, 0x111111, 4);
    solid(P.x - P.w / 2 - 0.02, P.z - P.d / 2 - 0.02, P.x + P.w / 2 + 0.02, P.z + P.d / 2 + 0.02);
    b.bb('wood', -0.02, 0.9, -0.06, 0.02, 2.2, 0, 0x2a1a10); for (let i = 0; i < 4; i++) b.cy('wood', -0.4 + i * 0.25, 0.95, -0.09, 0.011, 1.3, 0xc8a070, 5);
    // ---------------- high tables (standing) with clutter
    this.highT = [[C.STRANGERS.x, C.STRANGERS.z], [-2.4, -6.3], [4.3, -7.3]];
    for (const [x, z] of this.highT) { b.cy('metal', x, 0, z, 0.24, 0.03, 0x1a1a1c, 12); b.cy('metal', x, 0.03, z, 0.035, 1.0, 0x2a2a2e, 8); b.cy('wood', x, 1.0, z, 0.36, 0.05, 0x3a2214, 16);
      b.cy('glass', x + 0.12, 1.05, z + 0.08, 0.05, 0.03, 0xffffff, 10); for (let k = 0; k < 3; k++) b.cy('vc', x + 0.1 + k * 0.012, 1.075, z + 0.08, 0.004, 0.004, 0xeeeeee, 4);
      b.cy('water', x - 0.15, 1.05, z + 0.05, 0.035, 0.12, 0xd8a030, 8); b.cy('vc', x - 0.15, 1.17, z + 0.05, 0.036, 0.02, 0xf4f0e0, 8); this.circles.push([x, z, 0.4]); }
    // ---------------- glasses on every surface: pints at all levels, shot glasses (full and empty), bottles, plastic cups
    const pint = (x, y, z, f) => { b.cy('glass', x, y, z, 0.036, 0.15, 0xffffff, 8, 0.04); if (f > 0) { b.cy('water', x, y + 0.006, z, 0.032, 0.13 * f, 0xd8962a, 8, 0.036); b.cy('vc', x, y + 0.006 + 0.13 * f, z, 0.034 + 0.004 * f, 0.012, 0xf2ecdc, 8); } };
    const shotG = (x, y, z, f) => { b.cy('glass', x, y, z, 0.021, 0.052, 0xffffff, 7, 0.026); if (f) b.cy('water', x, y + 0.004, z, 0.018, 0.03, f === 2 ? 0xc8461a : 0xf0ead8, 6, 0.021); };
    const bottle = (x, y, z, col) => { b.cy('bottle', x, y, z, 0.031, 0.19, col, 8); b.cy('bottle', x, y + 0.19, z, 0.031, 0.045, col, 8, 0.013); b.cy('bottle', x, y + 0.235, z, 0.013, 0.06, col, 6); };
    const cup = (x, y, z) => { b.cy('vc', x, y, z, 0.032, 0.1, 0xc4202a, 8, 0.042); b.cy('vc', x, y + 0.1, z, 0.043, 0.006, 0xf0f0ea, 8); };
    for (const [z, k] of [[-2.85, 0], [-3.58, 1], [-5.0, 2], [-5.5, 3], [-7.05, 0], [-7.75, 1], [-8.75, 2], [-9.25, 3]]) { const x = BX - 0.2;
      if (k === 0) pint(x, 1.08, z, 0.35 + R() * 0.6); else if (k === 1) { shotG(x, 1.08, z, 1); shotG(x + 0.05, 1.08, z - 0.06, 0); shotG(x - 0.02, 1.08, z + 0.07, 2); } else if (k === 2) { pint(x, 1.08, z, 0.2); shotG(x + 0.03, 1.08, z + 0.1, 0); } else { shotG(x, 1.08, z, 0); shotG(x + 0.06, 1.08, z + 0.04, 0); } }
    bottle(BX - 0.5, 1.08, -4.85, 0xd8e8f0); bottle(BX - 0.48, 1.08, -7.55, 0x2a6a3a); bottle(BX - 0.52, 1.08, -3.75, 0x8a5a1a);
    for (const [x, z] of this.highT) { pint(x + 0.06, 1.05, z - 0.17, 0.25 + R() * 0.5); shotG(x - 0.13, 1.05, z - 0.1, 0); shotG(x + 0.2, 1.05, z - 0.02, R() < 0.5 ? 1 : 0); bottle(x - 0.04, 1.05, z + 0.2, [0x2a6a3a, 0x8a5a1a, 0x1a3a6a][(R() * 3) | 0]); }
    pint(1.25, 1.06, -11.72, 0.4); cup(-1.28, 1.06, -11.7); cup(-2.3, 1.45, -12.2); cup(2.22, 1.45, -12.28); cup(2.38, 1.45, -12.12);
    pint(P.x - P.w / 2 + 0.05, 0.86, P.z - P.d / 2 + 0.05, 0.3); shotG(P.x + P.w / 2 - 0.05, 0.86, P.z + P.d / 2 - 0.05, 0);
    pint(-7.4, 1.7, -0.95, 0); shotG(7.5, 1.59, -0.5, 0); shotG(7.62, 1.59, -0.78, 0);
    b.cy('vc', 0.9, 0, -7.6, 0.042, 0.1, 0xc4202a, 8, 0.03, 'x'); b.cy('vc', -1.7, 0.012, -9.3, 0.012, 0.004, 0xd8c060, 6); b.cy('vc', 1.4, 0.012, -9.9, 0.012, 0.004, 0xd8c060, 6); // a kicked cup, bottle caps
    // ---------------- the lounge corner: a red velvet banquette, coffee table, lava lamps, the jukebox
    b.bb('wood', 7.1, 0, -6.7, 8, 0.2, -1.3, 0x2a1410); b.bb('vc', 7.1, 0.2, -6.7, 7.95, 0.44, -1.3, 0x7a1a24); b.bb('vc', 7.7, 0.44, -6.7, 8, 1.05, -1.3, 0x6a1620);
    for (let z = -6.4; z < -1.4; z += 0.55) b.sp('vc', 7.75, 0.95, z, 0.06, 0.06, 0.06, 0x4a0e16);
    solid(7.1, -6.75, 8, -1.25);
    b.bb('wood', 6.2, 0, -5.2, 6.9, 0.4, -2.8, 0x2a1a12); b.bb('top', 6.18, 0.4, -5.22, 6.92, 0.43, -2.78, 0xffffff); solid(6.15, -5.25, 6.95, -2.75);
    for (let i = 0; i < 3; i++) b.cy('water', 6.4 + i * 0.12, 0.43, -4.6 + i * 0.3, 0.035, 0.12, [0xd8a030, 0x7a2a1a, 0xd8a030][i], 8);
    bottle(6.78, 0.43, -4.3, 0xd8e8f0); shotG(6.34, 0.43, -3.92, 0); shotG(6.5, 0.43, -4.95, 1); shotG(6.42, 0.43, -5.02, 0);
    b.cy('glass', 6.7, 0.43, -3.3, 0.06, 0.03, 0xffffff, 10); for (let k = 0; k < 4; k++) b.cy('vc', 6.66 + k * 0.02, 0.45, -3.3, 0.004, 0.004, 0xeeeeee, 4);
    this.lavaPos = [[C.LAVA.x, 0.43, C.LAVA.z], [7.6, 0.62, -7.1]];
    b.cy('wood', 7.6, 0, -7.1, 0.22, 0.6, 0x2a1a12, 10); this.circles.push([7.6, -7.1, 0.28]);
    for (const [x, y, z] of this.lavaPos) { b.cy('metal', x, y, z, 0.07, 0.1, 0xc0a060, 10, 0.05); b.cy('metal', x, y + 0.42, z, 0.05, 0.06, 0xc0a060, 10, 0.02); }
    b.bb('wood', 7.25, 0, -1.05, 7.95, 1.55, -0.25, 0x5a2a1a); b.k = 1.4; b.qd('artE', 7.24, 0.95, -0.65, 0.62, 1.1, -Math.PI / 2, this.P.juke); b.k = 1; b.cy('wood', 7.6, 1.55, -0.65, 0.4, 0.04, 0x5a2a1a, 10, 0.38, 'z'); solid(7.2, -1.1, 8, -0.2);
    b.qd('art', 7.97, 1.8, -4.0, 0.6, 0.9, -Math.PI / 2, this.P.p_film); b.qd('art', 7.97, 1.75, -5.4, 0.5, 0.5, -Math.PI / 2, this.P.p_smoke); b.k = 2.2; b.qd('neon', 7.95, 2.35, -2.7, 0.5, 0.5, -Math.PI / 2, this.P.n_heart); b.k = 1;
    // walls: posters, the DANCE neon, the toilets
    b.qd('art', -7.97, 1.7, -11.0, 0.7, 1.05, Math.PI / 2, this.P.p_tour); b.qd('art', -4.0, 1.7, -12.97, 0.6, 0.9, 0, this.P.p_arak); b.qd('art', -3.2, 1.75, -12.97, 0.6, 0.9, 0, this.P.p_dj);
    b.k = 2.3; b.qd('neon', 0, 2.92, -12.94, 3.2, 0.5, 0, this.P.n_dance); b.k = 1;
    b.bb('wood', -7.25, 0, -13.02, -6.25, 2.1, -12.98, 0x2a2a34); b.bb('metal', -6.38, 0.95, -12.98, -6.3, 1.0, -12.92, 0xb0b0b0); b.k = 1.2; b.qd('artE', -6.75, 2.3, -12.96, 0.5, 0.25, 0, this.P.wc); b.k = 1;
    b.qd('art', -6.75, 1.55, -12.97, 0.25, 0.12, 0, this.P.p_wifi);
    // ---------------- the nook (the photo): couches, the green table, the board, the hookah, the fire exit
    this.buildNook(b, T, solid, R);
    // light pools on the floor / tops under the practicals (additive decals), tea-light candles on the tables
    const pool = (x, z, r, col, y) => b.fq('pool', x - r, z - r, x + r, z + r, y || 0.006, col);
    for (const z of [-2.9, -4.95, -7.0, -9.0]) { pool(BX - 0.25, z, 0.55, 0x6a3a14, 1.086); pool(BX + 0.5, z, 1.1, 0x3a2410); }
    pool(-6.4, -5.75, 2.2, 0x4a0a2a); pool(-0.9, 0.6, 1.0, 0x3a0808); pool(C.TABLE.x, C.TABLE.z, 1.5, 0x3a2008); pool(7.5, -12.4, 1.3, 0x2a1606); pool(P.x, P.z, 1.7, 0x2a2a1a, 0.81);
    pool(-1.7, -9.6, 1.4, 0x3a0a32, 0.034); pool(1.7, -9.6, 1.4, 0x08323a, 0.034); pool(0, -8.6, 1.8, 0x1a0a2a, 0.034); pool(C.LAVA.x, C.LAVA.z, 0.7, 0x4a1a06); pool(7.6, -7.1, 0.6, 0x4a1a06);
    pool(4.5, 1.6, 1.6, 0x3a1a0a); pool(4.0, 0.9, 0.7, 0x4a4030); pool(5.0, 0.9, 0.7, 0x4a4030); pool(-4.6, 3.0, 2.4, 0x3a2408); pool(7.6, -0.6, 0.9, 0x4a2a08);
    this.candles = [];
    for (const [x, z, y] of this.highT.map(h => [h[0] - 0.05, h[1] - 0.12, 1.05]).concat([[6.45, -3.7, 0.43], [C.TABLE.x - 0.2, C.TABLE.z + 0.26, 0.46]])) {
      b.cy('glass', x, y, z, 0.025, 0.04, 0xffffff, 8); b.k = 3; b.cy('emi', x, y + 0.012, z, 0.006, 0.012, 0xffc070, 5); b.k = 1; this.candles.push([x, y + 0.03, z]); pool(x, z, 0.3, 0x4a2a0a, y + 0.002); }
    // a cigarette left in each ashtray (a thin wisp rises from it)
    this.wisps = this.highT.map(h => [h[0] + 0.12, 1.08, h[1] + 0.08]).concat([[6.7, 0.46, -3.3], [C.TABLE.x + 0.41, 0.49, C.TABLE.z + 0.25]]);
    for (const w of this.wisps) { b.cy('vc', w[0] - 0.02, w[1] - 0.01, w[2], 0.004, 0.05, 0xf4f0e6, 5, undefined, 'x'); b.k = 2.5; b.sp('emi', w[0] + 0.03, w[1] - 0.006, w[2], 0.005, 0.005, 0.005, 0xff5a1a, 0, 3, 4); b.k = 1; }
    // a planter wall between the dance floor and the nook
    b.bb('wood', 3.2, 0, -13, 3.6, 0.9, -9.1, 0x3a2416); for (let z = -12.8; z < -9.2; z += 0.45) b.sp('vc', 3.4, 1.1 + R() * 0.15, z, 0.28, 0.32, 0.26, [0x2a5a2a, 0x3a6a2a, 0x1e4a24][(R() * 3) | 0], 0.25);
    solid(3.15, -13, 3.65, -9.05);
    b.flush(st);
    this.static = st;
    H.linearize(sc);
    this.buildDynamic(T);
    this.buildLights(T);
    // the crew's car at the kerb + a scooter-sized nothing: the car rig is already linear
    try { const car = HModels.car('lux', {}); car.group.position.set(-6.9, 0, 5.55); car.group.rotation.y = Math.PI / 2; sc.add(car.group); this._cars.push(car); } catch (e) {}
  },
  // the photo's corner: L of mustard crushed-velvet couches, a tan leather loveseat, the low green painted table with the
  // flower decal, the open wooden backgammon board mid-game, a folded chessboard, phones, a plate, the ashtray, glasses,
  // garinim shells, the bingo box, the hookah, the glass fire-exit door with push bars, a paper lantern
  buildNook(b, T, solid, R) {
    const C = this.C, RM_H = C.ROOM.h, TB = C.TABLE, ty = 0.46, x0 = TB.x - TB.w / 2, x1 = TB.x + TB.w / 2, z0 = TB.z - 0.35, z1 = TB.z + 0.35;
    // the L of mustard velvet couches (the photo): a velvet plinth, deep tufted seat cushions, big soft back pillows leaning on a
    // low back frame. The back couch runs along the back wall to x 7.3, the east couch (Nehorai's) along the east wall from the corner
    const SEAT = 0.41, pillow = (x, z, w, ry, i) => { const j = Math.sin(i * 12.9898 + x * 78.233) * 0.5, j2 = Math.sin(i * 39.34 + z * 11.1) * 0.5;
      b.pil('velvet', x, 0.67 + 0.02 * j2, z, w * (0.97 + 0.04 * j), 0.52 + 0.04 * j2, 0.21, 0xf2dc9c, ry + 0.06 * j, 0.27 + 0.07 * j2, 0.08); };
    const seats = (x0, z0, x1, z1, along, n) => { for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n;
      if (along === 'x') b.tuft('velvet', HX.lerp(x0, x1, u0) + 0.008, z0, HX.lerp(x0, x1, u1) - 0.008, z1, 0.17, SEAT, 0xffffff, 3, 2, 0.04);
      else b.tuft('velvet', x0, HX.lerp(z0, z1, u0) + 0.008, x1, HX.lerp(z0, z1, u1) - 0.008, 0.17, SEAT, 0xffffff, 2, 3, 0.04);
      const bx0 = along === 'x' ? HX.lerp(x0, x1, u0) : x0, bx1 = along === 'x' ? HX.lerp(x0, x1, u1) : x1, bz0 = along === 'x' ? z0 : HX.lerp(z0, z1, u0), bz1 = along === 'x' ? z1 : HX.lerp(z0, z1, u1);
      for (let a2 = 1; a2 < (along === 'x' ? 3 : 2); a2++) for (let c2 = 1; c2 < (along === 'x' ? 2 : 3); c2++) // the buttons, sunk in the seams
        b.sp('vc', HX.lerp(bx0, bx1, a2 / (along === 'x' ? 3 : 2)), SEAT - 0.038, HX.lerp(bz0, bz1, c2 / (along === 'x' ? 2 : 3)), 0.011, 0.007, 0.011, 0x6a4a0c); } };
    // back couch: plinth, back frame, 3 seat cushions, 3 pillows
    b.bb('velvet', 4.9, 0, -12.97, 7.3, 0.17, -12.06, 0xdcb24e); b.bb('vc', 4.92, 0, -12.07, 7.28, 0.03, -12.05, 0x1a1206);
    b.bb('velvet', 4.9, 0.17, -13.0, 8.0, 0.64, -12.84, 0xc89a3a); b.bb('velvet', 4.9, 0.17, -12.84, 4.98, 0.6, -12.06, 0xc89a3a);
    seats(4.98, -12.84, 7.3, -12.08, 'x', 3);
    for (let i = 0; i < 3; i++) pillow(HX.lerp(4.98, 7.3, (i + 0.5) / 3), -12.71, (7.3 - 4.98) / 3 - 0.05, 0, i);
    // east couch: plinth, back frame along the wall, a square corner seat + 4 seat cushions, pillows (the corner one turned in)
    b.bb('velvet', 7.3, 0, -12.97, 7.97, 0.17, -8.76, 0xdcb24e); b.bb('vc', 7.29, 0, -12.97, 7.31, 0.03, -8.76, 0x1a1206);
    b.bb('velvet', 7.84, 0.17, -12.84, 8.0, 0.64, -8.62, 0xc89a3a);
    seats(7.32, -12.84, 7.84, -12.08, 'z', 1); seats(7.32, -12.06, 7.84, -8.84, 'z', 4);
    pillow(7.5, -12.6, 0.62, -Math.PI / 4, 7);
    for (let i = 0; i < 4; i++) pillow(7.71, HX.lerp(-12.06, -8.84, (i + 0.5) / 4), (12.06 - 8.84) / 4 - 0.05, -Math.PI / 2, i + 3);
    // the rolled arm at the open end
    b.bb('velvet', 7.3, 0.17, -8.84, 8.0, 0.52, -8.62, 0xc89a3a); b.cy('velvet', 7.3, 0.56, -8.73, 0.12, 0.7, 0xe8cc84, 14, undefined, 'x');
    solid(7.28, -13, 8, -8.58); solid(4.85, -13, 7.3, -12.0);
    // Dolev's tan leather loveseat (back toward -x): plinth, two plump seat cushions, two back cushions, padded arms
    b.bb('vc', 4.45, 0, -11.75, 5.7, 0.14, -9.65, 0x3a2414);
    b.tuft('leather', 4.72, -11.53, 5.7, -10.71, 0.14, 0.41, 0xffffff, 1, 1, 0.03); b.tuft('leather', 4.72, -10.69, 5.7, -9.87, 0.14, 0.41, 0xffffff, 1, 1, 0.03);
    b.bb('leather', 4.45, 0.14, -11.75, 4.73, 0.86, -9.65, 0xe0c8a0);
    b.pil('leather', 4.84, 0.66, -11.12, 0.78, 0.48, 0.24, 0xf4e4c4, Math.PI / 2 + 0.05, 0.24, 0.05); b.pil('leather', 4.84, 0.66, -10.28, 0.78, 0.48, 0.24, 0xf4e4c4, Math.PI / 2 - 0.04, 0.26, 0.05);
    for (const az of [-11.65, -9.75]) { b.bb('leather', 4.45, 0.14, az - 0.1, 5.7, 0.56, az + 0.1, 0xd8bf9a); b.cy('leather', 4.45, 0.58, az, 0.1, 1.25, 0xe8d2ac, 12, undefined, 'x'); }
    solid(4.4, -11.8, 5.72, -9.6);
    // the pouf (where the active member sits for the talk)
    b.cy('leather', C.POUF.x, 0, C.POUF.z, 0.28, 0.38, 0x8a5a3a, 14); b.cy('leather', C.POUF.x, 0.38, C.POUF.z, 0.28, 0.02, 0x7a4a2e, 14, 0.24);
    this.circles.push([C.POUF.x, C.POUF.z, 0.3]);
    // the low green painted table: chipped top with the flower decal, apron, turned legs, an H-stretcher
    b.bb('paint', x0, ty - 0.04, z0, x1, ty, z1, 0xffffff); b.fq('art', TB.x + 0.08, z1 - 0.2, TB.x + 0.42, z1 - 0.02, ty + 0.0015, 0xffffff, this.P.flower);
    b.bb('paint', x0 + 0.05, ty - 0.12, z0 + 0.05, x1 - 0.05, ty - 0.04, z1 - 0.05, 0xd8f0c0);
    for (const [lx, lz] of [[x0 + 0.08, z0 + 0.08], [x1 - 0.08, z0 + 0.08], [x0 + 0.08, z1 - 0.08], [x1 - 0.08, z1 - 0.08]]) {
      b.cy('paint', lx, 0, lz, 0.04, 0.05, 0xd0e8b0, 8); b.cy('paint', lx, 0.05, lz, 0.04, 0.05, 0xffffff, 8, 0.055); b.cy('paint', lx, 0.1, lz, 0.055, 0.05, 0xffffff, 8, 0.03);
      b.cy('paint', lx, 0.15, lz, 0.03, 0.07, 0xffffff, 8, 0.05); b.cy('paint', lx, 0.22, lz, 0.05, 0.06, 0xffffff, 8, 0.035); b.bx('paint', lx, 0.28, lz, 0.075, 0.14, 0.075, 0xffffff); }
    b.bb('paint', x0 + 0.08, 0.1, z0 + 0.06, x0 + 0.1, 0.14, z1 - 0.06, 0xd8f0c0); b.bb('paint', x1 - 0.1, 0.1, z0 + 0.06, x1 - 0.08, 0.14, z1 - 0.06, 0xd8f0c0); b.bb('paint', x0 + 0.1, 0.1, TB.z - 0.02, x1 - 0.1, 0.14, TB.z + 0.02, 0xd8f0c0);
    solid(x0 - 0.02, z0 - 0.02, x1 + 0.02, z1 + 0.02);
    // the board: open, two trays, a rim, the hinge; checkers mid-game
    const bz = TB.z + 0.06, bw = 0.56, bd = 0.4, BX0 = TB.x - bw / 2, BZ0 = bz - bd / 2; this.boardAt = { x: TB.x, y: ty + 0.012, z: bz, w: bw, d: bd };
    b.bb('wood', BX0, ty, BZ0, BX0 + bw, ty + 0.012, BZ0 + bd, 0xc89a62); b.fq('board', BX0 + 0.012, BZ0 + 0.012, BX0 + bw - 0.012, BZ0 + bd - 0.012, ty + 0.0125, 0xffffff, [0, 0, 1, 1]);
    for (const [ax0, az0, ax1, az1] of [[BX0, BZ0, BX0 + bw, BZ0 + 0.012], [BX0, BZ0 + bd - 0.012, BX0 + bw, BZ0 + bd], [BX0, BZ0, BX0 + 0.012, BZ0 + bd], [BX0 + bw - 0.012, BZ0, BX0 + bw, BZ0 + bd], [TB.x - 0.008, BZ0, TB.x + 0.008, BZ0 + bd]]) b.bb('wood', ax0, ty, az0, ax1, ty + 0.03, az1, 0xa87a48);
    b.bb('metal', TB.x - 0.004, ty + 0.03, BZ0 + 0.06, TB.x + 0.004, ty + 0.034, BZ0 + 0.1, 0xc8b070); b.bb('metal', TB.x - 0.004, ty + 0.03, BZ0 + bd - 0.1, TB.x + 0.004, ty + 0.034, BZ0 + bd - 0.06, 0xc8b070);
    const pt = i => { const hlf = i < 12 ? 0 : 1, k = i % 12, side = k < 6 ? 0 : 1, kk = k % 6; return [BX0 + 0.012 + (side ? 0.288 : 0.024) + kk * 0.0402 + 0.02, side]; };
    const stacks = [[0, 2, 'w'], [5, 4, 'b'], [7, 3, 'b'], [11, 4, 'w'], [12, 3, 'b'], [16, 2, 'w'], [18, 4, 'w'], [20, 2, 'b'], [23, 2, 'b'], [9, 2, 'w']];
    for (const [i, n, c] of stacks) { const [x] = pt(i % 12), top = i < 12; for (let k = 0; k < n; k++) b.cy('gloss', x, ty + 0.0125, (top ? BZ0 + 0.03 : BZ0 + bd - 0.03) + (top ? 1 : -1) * k * 0.033, 0.016, 0.008, c === 'w' ? 0xf0e6d0 : 0x5a2412, 12); }
    b.cy('gloss', TB.x + 0.03, ty + 0.043, bz - 0.02, 0.016, 0.008, 0x5a2412, 12);
    // the folded chessboard at the back, a plate, two phones, the ashtray with butts, glasses, tea with mint, garinim
    b.bb('wood', TB.x - 0.2, ty, z0 + 0.02, TB.x + 0.2, ty + 0.02, z0 + 0.13, 0xc8a070); b.fq('art', TB.x - 0.19, z0 + 0.025, TB.x + 0.19, z0 + 0.125, ty + 0.0205, 0xffffff, this.P.chess, true);
    b.cy('gloss', TB.x + 0.33, ty, z0 + 0.12, 0.11, 0.012, 0xf6f6f2, 16, 0.12);
    b.bb('gloss', TB.x - 0.47, ty, z0 + 0.05, TB.x - 0.39, ty + 0.008, z0 + 0.2, 0x0a0a0c); b.bb('gloss', TB.x + 0.38, ty, bz - 0.06, TB.x + 0.46, ty + 0.008, bz + 0.09, 0x0a0a0c);
    b.cy('glass', TB.x + 0.41, ty, z1 - 0.1, 0.05, 0.028, 0xffffff, 10); for (let k = 0; k < 5; k++) b.cy('vc', TB.x + 0.38 + k * 0.012, ty + 0.025, z1 - 0.1 + (k % 2) * 0.01, 0.0045, 0.0045, 0xf0ece0, 4);
    b.cy('water', TB.x - 0.41, ty, z1 - 0.17, 0.025, 0.07, 0xc89a30, 8, 0.03); b.cy('water', TB.x - 0.34, ty, z1 - 0.1, 0.034, 0.12, 0xb06a2a, 8); b.sp('vc', TB.x - 0.34, ty + 0.13, z1 - 0.1, 0.02, 0.015, 0.02, 0x3a8a3a, 0.4);
    b.bb('vc', TB.x - 0.46, ty, z0 + 0.22, TB.x - 0.32, ty + 0.002, z0 + 0.36, 0xf2f2ee); for (let i = 0; i < 18; i++) b.sp('vc', TB.x - 0.44 + R() * 0.1, ty + 0.006, z0 + 0.24 + R() * 0.1, 0.008, 0.003, 0.005, R() < 0.5 ? 0x2a2a26 : 0xe8e4d8, 0.2, 3, 4);
    // the bingo box on the couch
    b.bx('vc', 7.56, 0.395, -9.25, 0.28, 0.07, 0.28, 0x123b46); b.fq('art', 7.425, -9.385, 7.695, -9.115, 0.467, 0xffffff, this.P.bingo);
    // the fire exit: brown metal frame, glass, push bars, the green sign
    b.bb('metal', 3.55, 0, -12.99, 3.6, 2.2, -12.9, 0x6b5a43); b.bb('metal', 4.7, 0, -12.99, 4.75, 2.2, -12.9, 0x6b5a43); b.bb('metal', 3.55, 2.15, -12.99, 4.75, 2.2, -12.9, 0x6b5a43); b.bb('metal', 4.13, 0, -12.99, 4.17, 2.15, -12.92, 0x6b5a43);
    for (const y of [0.75, 1.45]) b.bb('metal', 3.6, y, -12.97, 4.7, y + 0.06, -12.93, 0x6b5a43);
    b.qd('glass', 4.15, 1.1, -12.95, 1.1, 2.1, 0); b.cy('metal', 3.65, 1.02, -12.86, 0.02, 1.0, 0xc8c8c8, 6, undefined, 'x');
    b.k = 1.5; b.qd('artE', 4.15, 2.42, -12.97, 0.44, 0.22, 0, this.P.exit); b.k = 1;
    b.bb('vc', 5.05, 1.38, -12.99, 5.17, 1.5, -12.95, 0xc82020); b.bb('vc', 7.97, 1.22, -9.6, 8, 1.3, -9.52, 0xf0f0ea);
    b.k = 2.2; b.qd('neon', 7.96, 2.45, -10.8, 1.6, 0.4, -Math.PI / 2, this.P.n_shesh); b.k = 1;
    // the paper lantern over the table
    b.cy('vc', TB.x, 2.4, TB.z, 0.006, RM_H - 2.4, 0x111111, 4); b.k = 1.6; b.sp('emi', TB.x, 2.18, TB.z, 0.24, 0.22, 0.24, 0xffc48a, 0, 6, 10); b.k = 1;
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.cy('vc', TB.x + Math.cos(a) * 0.235, 2.04, TB.z + Math.sin(a) * 0.235, 0.004, 0.3, 0x6a4a2a, 3); } // the bamboo ribs
    // string lights over the couches (east wall + back wall): warm bulbs on a sagging cable, the room's other practical
    this.bulbs = [];
    const string = (ax, az, bx2, bz2, n) => { b.cable('vc', ax, 2.5, az, bx2, 2.5, bz2, 0.16, 0.006, 0x14100c, 10);
      for (let i = 1; i < n; i++) { const u = i / n, x = HX.lerp(ax, bx2, u), z = HX.lerp(az, bz2, u), y = 2.5 - 0.16 * 4 * u * (1 - u) - 0.035; b.k = 3.2; b.sp('emi', x, y, z, 0.022, 0.028, 0.022, 0xffc070, 0, 4, 5); b.k = 1; this.bulbs.push([x, y, z]); } };
    string(7.92, -12.92, 7.92, -10.8, 7); string(7.92, -10.8, 7.92, -8.5, 7); string(4.9, -12.92, 7.92, -12.92, 10);
    // the alley behind the glass fire exit: a dim blue glow (a lamp out there), so the door reads as glass at night
    b.bb('emi', 3.58, 0.05, -13.62, 4.72, 2.15, -13.6, 0x0d1424); b.k = 2; b.bb('emi', 3.7, 1.95, -13.61, 4.6, 2.1, -13.59, 0x30486e); b.k = 1;
    // the hookah base and stem (the coals and the hose are dynamic)
    const hx = 7.0, hz = -11.55; this.hookahAt = { x: hx, z: hz };
    b.sp('glass', hx, 0.13, hz, 0.12, 0.13, 0.12, 0xffffff, 0, 6, 10); b.sp('water', hx, 0.09, hz, 0.1, 0.07, 0.1, 0x2a9a9a, 0, 5, 10);
    b.cy('metal', hx, 0.24, hz, 0.014, 0.42, 0xc8b070, 8); b.cy('metal', hx, 0.3, hz, 0.03, 0.025, 0xc8b070, 8); b.cy('metal', hx, 0.48, hz, 0.025, 0.02, 0xc8b070, 8);
    b.cy('metal', hx, 0.6, hz, 0.1, 0.012, 0xb8b8b8, 14); b.cy('vc', hx, 0.612, hz, 0.04, 0.05, 0x8a3a1a, 10, 0.05); b.cy('metal', hx, 0.66, hz, 0.06, 0.004, 0xd8d8d8, 10);
    b.cy('metal', hx + 0.02, 0.32, hz + 0.02, 0.012, 0.06, 0xc8b070, 6, 0.012, 'x');
    this.circles.push([hx, hz, 0.18]);
  },
  // moving parts: the curtain, the gate rope, pool balls, lava wax, the hookah coals + hose, glasses, dice, the DJ's LEDs + beams
  buildDynamic(T) {
    const sc = this.scene, own = x => this.own(x), C = this.C, N = this.N = {};
    const S = o => own(new T.MeshStandardMaterial(o)), B = o => own(new T.MeshBasicMaterial(o)), G = g => own(g);
    const lin = hex => new T.Color(hex).convertSRGBToLinear();
    const mk = (geo, mat, x, y, z, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); (parent || sc).add(m); return m; };
    // the entrance curtain: two pleated velvet halves on the rail (slide apart when someone walks through)
    const cMat = S({ color: lin(0x6a1020), roughness: 0.95, map: this.X.velvet }), pl = G(new T.BoxGeometry(0.1, 2.26, 0.05));
    N.curtain = [-1, 1].map(sd => { const g = new T.Group(); g.position.set(C.EXIT.x + sd * 0.31, 0.04, -0.42); for (let i = 0; i < 6; i++) { const m = mk(pl, cMat, (i - 2.5) * 0.105, 1.13, (i % 2) * 0.04 - 0.02, g); m.castShadow = this.q !== 'low'; } sc.add(g); return { g, sd, o: 0 }; });
    // the gate rope: a pivot at the post by the door; the bouncer swings it open
    const rope = new T.CatmullRomCurve3([new T.Vector3(0, 0, 0), new T.Vector3(-0.6, -0.12, 0), new T.Vector3(-1.15, -0.17, 0), new T.Vector3(-1.7, -0.12, 0), new T.Vector3(-2.3, 0, 0)]);
    N.gate = new T.Group(); N.gate.position.set(5.5, 0.88, 1.75); sc.add(N.gate); mk(G(new T.TubeGeometry(rope, 16, 0.022, 6, false)), S({ color: lin(0x8a1020), roughness: 0.85 }), 0, 0, 0, N.gate);
    mk(G(new T.SphereGeometry(0.03, 8, 6)), S({ color: lin(0xd8c070), roughness: 0.3, metalness: 0.9 }), -2.3, 0, 0, N.gate);
    // the front door: hinged at the bouncer's side, opens outward (closed while you are inside, so the room stays a room)
    N.door = new T.Group(); N.door.position.set(3.9, 0, 0.3); sc.add(N.door);
    const dw = S({ color: lin(0x3a2418), map: this.X.wood, roughness: 0.45, envMap: this._env, envMapIntensity: 0.5 }), dm = S({ color: lin(0xc8a050), roughness: 0.25, metalness: 0.9, envMap: this._env, envMapIntensity: 1.1 });
    mk(G(new T.BoxGeometry(1.18, 2.27, 0.055)), dw, 0.59, 1.15, 0, N.door).castShadow = this.q !== 'low';
    mk(G(new T.BoxGeometry(1.06, 0.22, 0.012)), dm, 0.59, 0.13, 0.034, N.door); mk(G(new T.CylinderGeometry(0.014, 0.014, 0.62, 8)), dm, 1.03, 1.08, 0.07, N.door);
    for (const y of [0.8, 1.36]) mk(G(new T.BoxGeometry(0.02, 0.02, 0.05)), dm, 1.03, y, 0.05, N.door);
    const port = mk(G(new T.CircleGeometry(0.13, 18)), B({ color: lin(0xff7a3a).multiplyScalar(0.9) }), 0.59, 1.6, 0.029, N.door); port.userData.port = true;
    mk(G(new T.TorusGeometry(0.135, 0.016, 6, 18)), dm, 0.59, 1.6, 0.03, N.door);
    // pool: the cue ball and the ball you go for
    const ballG = G(new T.SphereGeometry(0.028, 12, 8)), P = C.POOL;
    N.cue = mk(ballG, S({ color: lin(0xf4f2ea), roughness: 0.2, envMap: this._env, envMapIntensity: 0.6 }), P.x - 0.55, 0.83, P.z + 0.05);
    N.ball = mk(ballG, S({ color: lin(0xff3a2a), roughness: 0.2, envMap: this._env, envMapIntensity: 0.6 }), P.x + 0.05, 0.83, P.z - 0.1);
    N.pool = { t: -1, x0: 0, z0: 0, x1: 0, z1: 0, inP: false };
    // lava lamps: a glowing glass cone + wax blobs that rise and sink
    const lavaG = G(new T.CylinderGeometry(0.035, 0.07, 0.32, 12, 1, true)), blobG = G(new T.SphereGeometry(1, 10, 8));
    const lavaGl = B({ color: lin(0xff5a1a).multiplyScalar(0.55), transparent: true, opacity: 0.75, depthWrite: false, blending: T.AdditiveBlending }), wax = B({ color: lin(0xffb030).multiplyScalar(1.9) });
    N.lava = this.lavaPos.map(([x, y, z], i) => { mk(lavaG, lavaGl, x, y + 0.26, z); const bl = []; for (let k = 0; k < 3; k++) { const m = mk(blobG, wax, x, y + 0.2, z); bl.push({ m, ph: k * 2.1 + i, sp: 0.18 + k * 0.05 }); } return { x, y, z, bl }; });
    // hookah: coals (glow when someone draws), the hose (rebuilt in place), the mouthpiece
    N.coalMat = B({ color: lin(0xff5a1a).multiplyScalar(1.4) });
    const hk = this.hookahAt; N.coal = []; for (let i = 0; i < 3; i++) N.coal.push(mk(G(new T.BoxGeometry(0.022, 0.016, 0.022)), N.coalMat, hk.x - 0.025 + i * 0.025, 0.672, hk.z + (i % 2) * 0.02 - 0.01));
    const HS = 18, HR = 6, hp = new Float32Array((HS + 1) * HR * 3), idx = [];
    for (let i = 0; i < HS; i++) for (let j = 0; j < HR; j++) { const a = i * HR + j, b2 = i * HR + (j + 1) % HR, c = (i + 1) * HR + j, d = (i + 1) * HR + (j + 1) % HR; idx.push(a, c, b2, b2, c, d); }
    const hg = G(new T.BufferGeometry()); hg.setAttribute('position', new T.BufferAttribute(hp, 3)); hg.setAttribute('normal', new T.BufferAttribute(new Float32Array(hp.length), 3)); hg.setIndex(idx);
    N.hose = mk(hg, S({ color: lin(0x3a2a5a), roughness: 0.6, envMap: this._env, envMapIntensity: 0.3 })); N.hose.frustumCulled = false; N.hoseN = { S: HS, R: HR };
    N.mouth = mk(G(new T.CylinderGeometry(0.01, 0.012, 0.12, 6)), S({ color: lin(0xc8b070), roughness: 0.3, metalness: 0.9 }));
    // glasses on the bar: the one the bartender pours, the empties you leave behind
    const shotG = G(new T.CylinderGeometry(0.026, 0.022, 0.06, 10)), liqG = G(new T.CylinderGeometry(0.021, 0.019, 0.035, 10));
    const glassM = S({ color: lin(0xc8d8e0), roughness: 0.05, metalness: 0.1, envMap: this._env, envMapIntensity: 1.3, transparent: true, opacity: 0.45, depthWrite: false });
    N.arak = B({ color: lin(0xf4f0e0), transparent: true, opacity: 0.85 }); N.lemon = B({ color: lin(0xf0e060), transparent: true, opacity: 0.85 }); N.water = B({ color: lin(0xc8e8f8), transparent: true, opacity: 0.5 });
    N.served = mk(shotG, glassM, 0, 1.11, 0); N.served.visible = false; N.servedLiq = mk(liqG, N.arak, 0, -0.008, 0, N.served);
    N.pourB = new T.Group(); N.pourB.visible = false; sc.add(N.pourB); // grip at the origin, neck along +y
    const bm = S({ color: lin(0xd8e8f0), roughness: 0.06, metalness: 0.1, envMap: this._env, envMapIntensity: 1.3, transparent: true, opacity: 0.72 });
    mk(G(new T.CylinderGeometry(0.034, 0.034, 0.2, 10)), bm, 0, 0.05, 0, N.pourB); mk(G(new T.CylinderGeometry(0.013, 0.034, 0.05, 10)), bm, 0, 0.175, 0, N.pourB);
    mk(G(new T.CylinderGeometry(0.012, 0.013, 0.07, 8)), bm, 0, 0.235, 0, N.pourB); mk(G(new T.BoxGeometry(0.05, 0.08, 0.012)), S({ color: lin(0xe8e2d0), roughness: 0.7 }), 0, 0.04, 0.034, N.pourB);
    const stG = G(new T.CylinderGeometry(0.0035, 0.0045, 1, 5)); stG.translate(0, 0.5, 0); N.stream = mk(stG, B({ color: lin(0xf4f0e0), transparent: true, opacity: 0.6 })); N.stream.visible = false;
    N.empties = []; for (let i = 0; i < 12; i++) { const m = mk(shotG, glassM, 0, 1.11, 0); m.visible = false; N.empties.push(m); } N.ei = 0;
    // the dice: two ivory (you) and two red (Nehorai), each its own box so a face can be relabelled
    N.dice = []; for (let i = 0; i < 4; i++) { const g = G(new T.BoxGeometry(0.026, 0.026, 0.026)); const m = mk(g, S({ map: this.X[i < 2 ? 'diceA' : 'diceB'], roughness: 0.35, envMap: this._env, envMapIntensity: 0.4 })); m.visible = false; m.castShadow = this.q !== 'low'; const d = { m, g, vals: [1, 6, 2, 5, 3, 4] }; N.dice.push(d); this.relabel(d, 2, 1); }
    // the DJ's LED wall and the strip on the booth, three moving beams from the truss
    N.led = mk(G(new T.PlaneGeometry(4.2, 1.45)), B({ map: this.X.led, color: new T.Color(1.5, 1.5, 1.5) }), 0, 2.05, -12.95);
    N.ledStrip = mk(G(new T.BoxGeometry(2.9, 0.035, 0.01)), this.M.led, 0, 0.9, -11.595);
    const beamG = G(new T.CylinderGeometry(0.03, 0.55, 5.5, 14, 1, true)); beamG.translate(0, -2.75, 0);
    N.beams = [-1.7, 0, 1.7].map((x, i) => { const mat = own(this.shaftMat(T, true)); const m = mk(beamG, mat, x, 3.08, -11.3); m.renderOrder = 4; return { m, mat, ph: i * 2.1 }; });
    // static light shafts under the practicals (one merged mesh)
    const b = this.builder(); this.M.shaft = own(this.shaftMat(T, false));
    for (const z of [-2.9, -4.95, -7.0, -9.0]) b.cy('shaft', C.BARX - 0.25, 0.05, z, 0.85, 2.05, 0x8a5a2a, 14, 0.12, undefined, true);
    b.cy('shaft', P.x, 0.82, P.z, 0.95, 0.9, 0x4a4a30, 14, 0.5, undefined, true); b.cy('shaft', C.TABLE.x, 0.46, C.TABLE.z, 0.95, 1.52, 0x2e1c0c, 14, 0.2, undefined, true);
    for (const x of [4.0, 5.0]) b.cy('shaft', x, 0.0, 0.9, 0.5, 2.46, 0x5a4a38, 12, 0.04, undefined, true);
    b.cy('shaft', -4.6, 0, 3.0, 2.0, 4.44, 0x5a3a14, 14, 0.12, undefined, true);
    b.flush(sc); sc.traverse(o2 => { if (o2.name === 'br-shaft') o2.renderOrder = 4; });
    // double vision: a soft half-res copy of the frame from a slightly turned camera, faded over the view
    if (this.q !== 'low' && this.H.bloom) {
      const W = Math.max(64, (this.H.W || 1280) >> 1), Hh = Math.max(36, (this.H.H || 720) >> 1);
      N.ghostRT = own(new T.WebGLRenderTarget(W, Hh, { type: this.H.hdrType || T.UnsignedByteType, depthBuffer: true }));
      N.ghost = mk(G(new T.PlaneGeometry(1, 1)), B({ map: N.ghostRT.texture, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
      N.ghost.renderOrder = 1000; N.ghost.frustumCulled = false; N.ghost.visible = false; N.ghostCam = new T.PerspectiveCamera(60, 16 / 9, 0.05, 80);
    }
    this.H.markLinear(sc);
  },
  // additive light shafts: fade toward the floor and at the silhouette (view-dependent), colour per vertex or a uniform
  shaftMat(T, uni) {
    return new T.ShaderMaterial({
      uniforms: { uK: { value: 1 }, uCol: { value: new T.Color(1, 1, 1) } }, vertexColors: !uni, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
      vertexShader: `varying vec3 vC; varying float vV; varying vec3 vN; varying vec3 vP;
        void main() { ${uni ? 'vC = vec3(1.0);' : 'vC = color;'} vV = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uK; uniform vec3 uCol; varying vec3 vC; varying float vV; varying vec3 vN; varying vec3 vP;
        void main() { float f = abs(dot(normalize(vN), normalize(-vP))); float a = pow(f, 1.8) * pow(vV, 1.5) * uK; float n = smoothstep(0.3, 2.5, length(vP)); gl_FragColor = vec4(vC * uCol * a * n, 1.0); }`,
    });
  },
  // die faces in BoxGeometry order (+x, -x, +y, -y, +z, -z) -> uv cells; relabel so that face f shows value v (opposites sum to 7)
  relabel(d, f, v) {
    const opp = f ^ 1, rest = [0, 1, 2, 3, 4, 5].filter(i => i !== f && i !== opp), left = [1, 2, 3, 4, 5, 6].filter(n => n !== v && n !== 7 - v);
    d.vals[f] = v; d.vals[opp] = 7 - v; d.vals[rest[0]] = left[0]; d.vals[rest[1]] = 7 - left[0]; const l2 = left.filter(n => n !== left[0] && n !== 7 - left[0]); d.vals[rest[2]] = l2[0]; d.vals[rest[3]] = 7 - l2[0];
    const uv = d.g.attributes.uv; if (!d.u0) d.u0 = uv.array.slice();
    for (let fi = 0; fi < 6; fi++) { const c = d.vals[fi] - 1; for (let k = 0; k < 4; k++) { const i = fi * 4 + k; uv.setXY(i, (c + d.u0[i * 2]) / 6, d.u0[i * 2 + 1]); } }
    uv.needsUpdate = true;
  },
  buildLights(T) {
    const sc = this.scene, low = this.q === 'low', L = this.L = {}, C = this.C, add = l => { sc.add(l); this._lights.push(l); return l; };
    const P = (col, int, dist, x, y, z) => { const l = new T.PointLight(col, int, dist, 2); l.position.set(x, y, z); return add(l); };
    L.hemi = add(new T.HemisphereLight(0x5a6a90, 0x1a1418, 0.6));
    L.bar = low ? [P(0xffb060, 2.6, 9.5, C.BARX - 0.3, 2.1, -5.9)] : [P(0xffb060, 2.0, 5.2, C.BARX - 0.25, 2.05, -3.4), P(0xffb060, 2.0, 5.2, C.BARX - 0.25, 2.05, -6.0), P(0xffb060, 2.0, 5.2, C.BARX - 0.25, 2.05, -8.6)];
    if (!low) L.back = P(0xff8a2a, 1.3, 4.2, -7.45, 1.75, -5.8);
    const Pl = C.POOL, sp = L.pool = add(new T.SpotLight(0xffe2b0, 2.4, 7.5, 0.95, 0.6, 2)); sp.position.set(Pl.x, 1.7, Pl.z); sp.target.position.set(Pl.x, 0, Pl.z); sc.add(sp.target);
    if (!low) { sp.castShadow = true; const ms = this.q === 'high' ? 1024 : 512; sp.shadow.mapSize.set(ms, ms); sp.shadow.bias = -0.0006; sp.shadow.normalBias = 0.02; sp.shadow.camera.near = 0.2; sp.shadow.camera.far = 7; }
    L.dj = low ? [P(0xff2ad4, 1.8, 9, 0, 2.6, -10)] : [P(0xff2ad4, 1.7, 8, -2, 2.6, -10), P(0x2ae8ff, 1.7, 8, 2, 2.6, -10)];
    L.nook = P(0xffc08a, this.NOOK_I, 3.7, C.TABLE.x, 2.1, C.TABLE.z);
    if (!low) { L.string = P(0xffa860, 0.6, 2.7, 7.5, 2.35, -12.5); L.coal = P(0xff5a1a, 0.3, 2.3, this.hookahAt.x, 0.8, this.hookahAt.z); }
    L.out = low ? [P(0xffa850, 2.6, 13, -4.6, 4.3, 3.1)] : [P(0xffa850, 2.6, 13, -4.6, 4.3, 3.1), P(0xff5a3a, 2.4, 7, 4.5, 3.0, 1.5)];
    // inside, the street lights become the lava-lamp glow and the pink neon spill (moving a light never recompiles)
    L.outIn = [[0xff5a1a, 1.2, 4, 6.6, 0.9, -4.0], [0xff3a9a, 1.1, 5.5, -7.2, 2.8, -5.75]];
  },

  /* ---------------------------------------------------------------- haze, smoke, glows: one instanced billboard mesh */
  buildFx(T) {
    const low = this.q === 'low', NH = low ? 26 : this.q === 'med' ? 46 : 64, NS = low ? 44 : this.q === 'med' ? 90 : 110, R = HX.rng(99);
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    for (let i = 0; i < 40; i++) { const x = 40 + R() * 48, y = 40 + R() * 48, r = 14 + R() * 30, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,255,255,${0.12 + R() * 0.1})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
    const gg = g.createRadialGradient(192, 64, 0, 192, 64, 62); gg.addColorStop(0, 'rgba(255,255,255,1)'); gg.addColorStop(0.18, 'rgba(255,255,255,.45)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gg; g.fillRect(128, 0, 128, 128);
    const tex = this.own(new T.CanvasTexture(c));
    const glows = this.glowList();
    const n = NH + NS + glows.length, base = this.own(new T.PlaneGeometry(1, 1)), geo = this.own(new T.InstancedBufferGeometry());
    geo.index = base.index; geo.setAttribute('position', base.attributes.position); geo.setAttribute('uv', base.attributes.uv);
    const iPos = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3), iCol = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), iSR = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    iPos.setUsage(T.DynamicDrawUsage); iCol.setUsage(T.DynamicDrawUsage); iSR.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('iPos', iPos); geo.setAttribute('iCol', iCol); geo.setAttribute('iSR', iSR); geo.instanceCount = n;
    const mat = this.own(new T.ShaderMaterial({
      uniforms: { map: { value: tex } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      vertexShader: `attribute vec3 iPos; attribute vec4 iCol; attribute vec3 iSR; varying vec2 vUv; varying vec4 vCol; varying float vK;
        void main() { vUv = vec2(uv.x * 0.5 + (iSR.z > 0.5 ? 0.5 : 0.0), uv.y); vec4 mv = modelViewMatrix * vec4(iPos, 1.0); float c = cos(iSR.y), s = sin(iSR.y);
          mv.xy += vec2(position.x * c - position.y * s, position.x * s + position.y * c) * iSR.x;
          vK = iSR.z > 0.5 ? 1.0 : smoothstep(0.25, 1.6, -mv.z) * smoothstep(0.0, 0.6 * iSR.x, -mv.z); vCol = iCol; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec4 vCol; varying float vK;
        void main() { float a = texture2D(map, vUv).a * vCol.a * vK; gl_FragColor = vec4(vCol.rgb * a, 1.0); }`,
    }));
    const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 5; this.scene.add(mesh);
    const haze = []; for (let i = 0; i < NH; i++) { const top = i < NH * 0.55; haze.push({ x: -7.5 + R() * 15.5, y: top ? 2.5 + R() * 0.7 : 1.1 + R() * 1.2, z: -12.6 + R() * 12.2, s: top ? (low ? 1.6 + R() * 1.8 : 2.3 + R() * 1.6) : 1.4 + R() * 1.6, r: R() * 6.28, vr: (R() - 0.5) * 0.08, ph: R() * 6.28, a: top ? 0.085 + R() * 0.065 : 0.035 + R() * 0.035 }); }
    const smoke = []; for (let i = 0; i < NS; i++) smoke.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: 1, s0: 0.1, s1: 0.6, r: 0, vr: 0, a: 0.2 });
    this.fx = { mesh, iPos, iCol, iSR, haze, smoke, glows, NH, NS, si: 0, emit: this.emitters(), col: [0, 0, 0], cnt: 0 };
    this.fx.outE = this.fx.emit.filter(e => e.tag === 'out'); this.fx.coalE = this.fx.emit.find(e => e.tag === 'coal') || null; this.fx.spillE = this.fx.emit.find(e => e.tag === 'spill') || null; if (this.fx.spillE) this.fx.spillE.k = 0;
  },
  glowList() { // halos around practical lights: [x, y, z, size, hex, intensity, kind] (kind: 0 steady, 1 DJ pulse, 2 flicker, 3 outside only)
    const C = this.C, L = [];
    for (const z of [-2.9, -4.95, -7.0, -9.0]) L.push([C.BARX - 0.25, 2.12, z, 0.7, 0xffb060, 0.4, 0]);
    L.push([C.POOL.x, 1.68, C.POOL.z, 1.4, 0xfff0c8, 0.25, 0], [C.TABLE.x, 2.18, C.TABLE.z, 0.62, 0xffb070, 0.26, 0], [4.15, 2.42, -12.86, 0.6, 0x2aff7a, 0.22, 0]);
    (this.bulbs || []).forEach((p, i) => { if (i % 2 === 0) L.push([p[0] - 0.02, p[1], p[2], 0.26, 0xffa850, 0.32, 0]); });
    for (const [x, y, z] of this.lavaPos) L.push([x, y + 0.28, z, 0.55, 0xff5a1a, 0.5, 2]);
    L.push([-7.85, 2.98, -5.75, 2.6, 0xff4fae, 0.22, 2], [0, 2.92, -12.85, 3.0, 0x3ae8ff, 0.18, 0], [7.9, 2.45, -10.8, 1.4, 0xb7e36a, 0.2, 0], [7.9, 2.35, -2.7, 0.8, 0xff2a5a, 0.3, 2]);
    L.push([-1.7, 3.05, -11.3, 0.5, 0xffffff, 0.6, 1], [0, 3.05, -11.3, 0.5, 0xffffff, 0.6, 1], [1.7, 3.05, -11.3, 0.5, 0xffffff, 0.6, 1]);
    for (const c of this.candles || []) L.push([c[0], c[1], c[2], 0.22, 0xffb060, 0.5, 2]);
    L.push([4.5, 3.1, 0.6, 3.4, 0xff6a2a, 0.3, 3], [-4.6, 4.45, 3.0, 1.6, 0xffb060, 0.55, 3], [4.0, 2.46, 0.9, 0.35, 0xfff0d8, 0.6, 3], [5.0, 2.46, 0.9, 0.35, 0xfff0d8, 0.6, 3], [2.53, 3.35, 0.7, 1.2, 0xffd23f, 0.25, 3], [-0.9, 1.85, 0.4, 1.1, 0xff3a3a, 0.25, 0]);
    return L.map(g => ({ x: g[0], y: g[1], z: g[2], s: g[3], c: new this.H.T.Color(g[4]).convertSRGBToLinear(), k: g[5], kind: g[6] }));
  },
  emitters() { // what the haze picks up its colour from: [x, y, z, radius, hex, strength] (the DJ two pulse with the beat)
    const C = this.C, E = [];
    for (const z of [-3.4, -6.0, -8.6]) E.push([C.BARX - 0.3, 2.0, z, 3.4, 0xffa040, 0.55]);
    E.push([-7.6, 2.9, -5.75, 3.4, 0xff4fae, 0.6], [-2, 2.6, -10, 4.5, 0xff2ad4, 0.7], [2, 2.6, -10, 4.5, 0x2ae8ff, 0.7], [0, 2.2, -12.4, 3.2, 0x8a6aff, 0.4],
      [C.POOL.x, 1.6, C.POOL.z, 2.6, 0xfff0c8, 0.4], [C.TABLE.x, 2.05, C.TABLE.z, 2.7, 0xffa050, 0.42], [7.4, 2.35, -12.2, 2.6, 0xff9a50, 0.4], [4.15, 2.2, -12.7, 1.5, 0x2aff7a, 0.16], [6.6, 0.9, -4.0, 2.8, 0xff5a1a, 0.45], [7.6, 1.0, -0.7, 2.2, 0xff8a2a, 0.3],
      [-4.4, 3.05, -5.8, 4.2, 0xff9a40, 0.35], [-1.2, 3.1, -8.6, 4.8, 0xc040ff, 0.4], [1.6, 3.1, -7.2, 4.2, 0x30c0ff, 0.3], [4.5, 3.1, 1.0, 4, 0xff5a2a, 0.5, 'out'], [-4.6, 4.3, 3.0, 6, 0xffa850, 0.5, 'out'], [this.hookahAt.x, 0.95, this.hookahAt.z, 1.4, 0xff5a1a, 0.3, 'coal'], [4.5, 1.4, -0.1, 2.6, 0xff5a8a, 0.5, 'spill']);
    return E.map(e => ({ x: e[0], y: e[1], z: e[2], r: e[3], c: new this.H.T.Color(e[4]).convertSRGBToLinear().multiplyScalar(e[5]), k: 1, tag: e[6] || '' }));
  },

  /* ======================================================================= the crowd
     ~28 civilians (fewer on med / low) in groups with small loops: at the bar on stools or leaning, talking circles at the
     high tables (a speaker at a time, laughs, toasts), dancers, the DJ, couch smokers, pool, a walker, the toilet queue, the
     bartender; outside: the bouncer and the queue (walk-in only). Nehorai + Dolev play in the nook. */
  // 17 looks, each used at most twice (HModels caches one geometry per seed: the twins share it and stand far apart)
  SEEDS: [3, 22, 8, 33, 11, 52, 17, 57, 41, 66, 45, 83, 70, 97, 79, 110, 124, 130, 141, 152, 163, 177, 188],
  buildCrowd(T) {
    const C = this.C, BX = C.BARX, P = C.POOL, PI = Math.PI, n = C.CROWD[this.q] || C.CROWD.high;
    const ring = (cx, cz, k, i, r) => { const a = i / k * 6.283 + 0.4; const x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; return [x, z, Math.atan2(cx - x, cz - z)]; };
    const grp = (id) => (this._grp[id] || (this._grp[id] = { id, ms: [], spk: 0, next: 2, laugh: 0, toast: 20 + Math.random() * 25, toastT: -1 }));
    this._grp = {};
    // [role, x, z, h, extra]  — in priority order: quality keeps the first n
    const D = [ // packed where it matters: the bar (a second row waiting for drinks) and the dance floor in front of the DJ
      ['bartender', -6.6, -5.9, PI / 2, {}], ['dj', 0, -12.08, 0, {}],
      ['stool', BX + 0.28, -3.2, -PI / 2, { drink: 1 }], ['lean', BX + 0.15, -9.2, -PI / 2, { v: 1, smoke: 1 }],
      ...[0, 1, 2].map(i => ['table', ...ring(C.STRANGERS.x, C.STRANGERS.z, 3, i, 0.62), { g: 'A', drink: 1, smoke: i === 1 }]),
      ['dance', -0.9, -9.0, 0.3, { e: 0.9, drink: 1 }], ['dance', 0.9, -8.7, -0.4, { e: 0.7 }],
      ...[0, 1].map(i => ['table', ...ring(-3.42, -5.3, 2, i, 0.47), { g: 'E', drink: i === 0, vape: i === 1 }]),
      ['stool', BX + 0.28, -5.35, -PI / 2, { smoke: 1 }],
      ['couch', 7.38, -2.45, -PI / 2, { smoke: 1, g: 'C' }], ['couch', 7.38, -3.55, -PI / 2, { drink: 1, g: 'C' }],
      ...[0, 1].map(i => ['table', ...ring(-2.4, -6.3, 2, i, 0.58), { g: 'B', drink: 1, smoke: i === 0 }]),
      ['dance', -2.0, -10.1, 0.8, { e: 1.0 }], ['dance', 1.9, -10.0, -0.9, { e: 0.8, drink: 1 }], ['dance', 0.1, -10.2, 0.1, { e: 1.1 }],
      ['dance', -0.55, -10.95, 0.15, { e: 1.15, drink: 1 }],
      ['pool', P.x - P.w / 2 - 0.42, P.z + 0.05, PI / 2, {}], ['pool2', P.x + 0.5, P.z + 1.25, PI, { drink: 1 }],
      ['stool', BX + 0.28, -7.45, -PI / 2, { drink: 1 }], ['lean', BX + 0.2, -2.25, PI / 2, { v: 3, drink: 1 }],
      ['dance', 1.2, -11.0, -0.3, { e: 0.95 }],
      ...[0, 1].map(i => ['table', ...ring(4.3, -7.3, 2, i, 0.58), { g: 'D', drink: 1, vape: i === 1 }]),
      ['walker', -3.6, -1.4, PI, {}], ['wc', -6.3, -12.25, PI, {}],
      ['couch', 7.38, -5.25, -PI / 2, { drink: 1, g: 'C' }], ['lean', BX + 0.2, -8.45, PI, { v: 2, smoke: 1 }],
      ['dance', -1.3, -8.0, 0.2, { e: 0.6, drink: 1 }], ['dance', -2.5, -8.75, 0.6, { e: 0.85 }],
      ['lean', 2.88, -10.4, -PI / 2, { v: 3, smoke: 1 }], ['dance', 2.45, -8.95, -0.7, { e: 0.75, drink: 1 }],
    ].slice(0, n);
    const O = [['bouncer', 2.95, 1.05, 0.9, {}], ['queue', 6.2, 1.0, -PI / 2, { smoke: 1 }], ['queue', 7.25, 1.05, -PI / 2, { phone: 1 }], ['queue', 8.3, 0.95, -PI / 2, {}]];
    this.people = [];
    let si = 0;
    const add = (d, out) => {
      const seed = d[0] === 'bouncer' ? 26 : this.SEEDS[si++ % this.SEEDS.length];
      const rig = HModels.person('civ', { seed }); rig.fromModels = true;
      const p = { i: this.people.length, rig, role: d[0], x: d[1], z: d[2], h: d[3], x0: d[1], z0: d[2], h0: d[3], o: d[4], out: !!out, at: Math.random() * 9, ph: Math.random() * 6.28,
        act: null, actT: 0, next: 2 + Math.random() * 8, smoke: !!d[4].smoke, vape: !!d[4].vape, drink: !!d[4].drink, puffT: 0, k: 0, spd: 0, g: null };
      if (d[4].g) { p.g = grp(d[4].g); p.g.ms.push(p); }
      if (p.role === 'stool') { rig.base = 'stool'; rig.surfY = 1.08; }
      if (p.role === 'couch') { rig.base = 'sitLow'; rig.seatY = 0.44; rig.surfY = 0.43; }
      if (p.role === 'bouncer') rig.group.scale.setScalar(1.12);
      if (p.smoke) this.showProp(rig, 'cig', true); else if (p.drink) this.showProp(rig, 'glass', true);
      if (rig.mesh) rig.mesh.castShadow = this.q === 'high' && !out;
      rig.group.position.set(p.x, 0, p.z); rig.group.rotation.y = p.h; this.scene.add(rig.group);
      if (['stool', 'lean', 'table', 'couch', 'dance', 'wc', 'pool', 'pool2', 'queue', 'bouncer'].indexOf(p.role) >= 0) this.circles.push([p.x, p.z, p.role === 'stool' ? 0.3 : 0.28, p]);
      this.people.push(p); return p;
    };
    D.forEach(d => add(d, false)); O.forEach(d => add(d, true));
    this.bartender = this.people.find(p => p.role === 'bartender') || null;
    if (this.bartender) Object.assign(this.bartender, { tz: -5.9, serve: null, home: -5.9 });
    const w = this.people.find(p => p.role === 'walker');
    if (w) Object.assign(w, { path: [[-3.6, -1.4], [-3.9, -7.8], [-6.0, -11.9], [-3.9, -7.8], [-0.2, -6.3], [3.0, -1.6]], pi: 0, wait: 0 });
    // Nehorai + Dolev (the photo): Dolev on the leather loveseat, Nehorai on the mustard couch with the hookah hose
    const has = !!(HModels.CREW2 && HModels.CREW2.nehorai);
    const mkNd = (id, x, z, h, opts) => { const rig = HModels.person(has ? id : 'civ', has ? opts : { seed: id === 'dolev' ? 61 : 44 }); rig.fromModels = true; rig.base = 'sitLow'; rig.surfY = 0.47;
      rig.group.position.set(x, 0, z); rig.group.rotation.y = h; this.scene.add(rig.group); if (rig.mesh) rig.mesh.castShadow = this.q !== 'low';
      return { id, rig, x, z, h, x0: x, z0: z, h0: h, act: 'sit', actT: 0, ph: 0, k: 1, puffT: 0, at: 0, spd: 0 }; };
    // Dolev is barefoot in the nook (the photo), his flip-flops kicked off by the loveseat; he steps into them when he gets up
    this.nd = { neh: mkNd('nehorai', C.NEH.x, C.NEH.z, -PI / 2, {}), dol: mkNd('dolev', C.DOL.x, C.DOL.z, PI / 2, { shoes: 'bare' }), turn: 0, turnT: 0, game: true };
    this.nd.neh.rig.seatY = 0.37; this.nd.dol.rig.seatY = 0.4;
    this._dolSpare = null; this.nd.dol.flip = false;
    if (has) { const sp = HModels.person('dolev', { shoes: 'flip' }); sp.fromModels = true; sp.base = 'sitLow'; sp.surfY = 0.47; sp.seatY = 0.4; sp.group.visible = false; this.scene.add(sp.group); if (sp.mesh) sp.mesh.castShadow = this.q !== 'low'; this._dolSpare = sp; }
    this.flipFlops(T);
    this._frus = new T.Frustum(); this._pm = new T.Matrix4(); this._sph = new T.Sphere(new T.Vector3(), 1.1); this._frame = 0;
  },
  // per-frame: LOD by distance + frustum (off-screen / far people pose less often; t is absolute so loops stay in phase)
  animPeople(dt) {
    const S = this.S, H = this.H, cam = H.camera, t = S.t, fr = ++this._frame, inside = this.phase !== 'walkin' || this.S.wk > 11.5;
    this._pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this._frus.setFromProjectionMatrix(this._pm);
    const cx = cam.position.x, cz = cam.position.z, beat = S.beat, A = this.cur(), moving = !!(A && A.spd > 0.4 && (this.phase === 'play' || this.phase === 'out'));
    for (const g of Object.values(this._grp)) this.groupStep(g, dt);
    for (const p of this.people) {
      const rig = p.rig, g = rig.group;
      if (p.out) { g.visible = this.phase === 'walkin' && !inside; if (!g.visible) continue; }
      if (A && this.GLANCE[p.role]) { // a glance at whoever squeezes past (the drunker you are, the more people look)
        if (p.glD > 0) p.glD -= dt; else if (p.glT > 0) p.glT -= dt;
        if (moving && !(p.glCd > t) && Math.abs(p.x - A.x) < 2.5 && Math.abs(p.z - A.z) < 2.5 && Math.hypot(p.x - A.x, p.z - A.z) < (A.buzz > 0.6 ? 2.4 : 1.7)) {
          if (Math.random() < 0.45 + A.buzz * 0.3) { p.glD = 0.15; p.glT = 1.2 + Math.random() * 1.4; p.glCd = t + 10 + Math.random() * 8; } else p.glCd = t + 4; }
        p.gl = (p.gl || 0) + ((p.glT > 0 && !(p.glD > 0) ? 1 : 0) - (p.gl || 0)) * Math.min(1, dt * 4);
      }
      if (p.role === 'walker' || p.role === 'bartender') this.moverStep(p, dt);
      const d = Math.hypot(p.x - cx, p.z - cz); this._sph.center.set(p.x, 1, p.z);
      const vis = this._frus.intersectsSphere(this._sph), skip = !vis ? 7 : d > 15 ? 3 : d > 8 ? 2 : 1;
      if ((fr + p.i) % skip) continue;
      g.position.set(p.x, 0, p.z); g.rotation.y = p.h;
      this.posePerson(p, t, dt * skip, beat);
      if ((p.smoke || p.vape) && rig.puff > 0.15 && d < 18 && vis) { p.puffT -= dt * skip; if (p.puffT <= 0) { p.puffT = p.vape ? 0.14 : 0.2; this.puffAt(rig, (p.vape ? 0.9 : 0.65) * rig.puff, p.vape ? 'vape' : false); } }
    }
  },
  groupStep(g, dt) { // a talking circle: one speaker at a time, laughs that spread, now and then a toast
    g.next -= dt; if (g.next <= 0) { g.spk = (g.spk + 1 + ((Math.random() * (g.ms.length - 1)) | 0)) % Math.max(1, g.ms.length); g.next = 2.5 + Math.random() * 4; if (Math.random() < 0.3) g.laugh = 1.6; }
    if (g.laugh > 0) g.laugh -= dt;
    g.toast -= dt; if (g.toast <= 0 && g.toastT < 0 && g.ms.length > 1 && g.ms[0].role === 'table') { g.toastT = 0; g.toast = 40 + Math.random() * 40; }
    if (g.toastT >= 0) { const was = g.toastT; g.toastT += dt; const near = this.cur() && Math.hypot(this.cur().x - g.ms[0].x, this.cur().z - g.ms[0].z) < 7;
      if (near && was < 0.25 && g.toastT >= 0.25) this.sfx('glassClink', 'coin', { vol: 0.5 }); if (near && was < 1.2 && g.toastT >= 1.2) this.sfx('shotSlam', null, { vol: 0.35 });
      if (g.toastT > 1.9) { g.toastT = -1; g.laugh = 1.4; } }
  },
  posePerson(p, t, dt, beat) {
    const rig = p.rig, ph = p.ph, g = p.g;
    switch (p.role) {
      case 'stool': {
        p.next -= dt; if (p.next <= 0) { p.act = ['sip', 'stool', 'talk', p.smoke ? 'smoke' : 'sip'][(Math.random() * 4) | 0]; p.next = 5 + Math.random() * 7; }
        const a = p.act || 'stool'; if (a === 'stool') rig.setPose(this.pose('stool', 'sit'), t + ph, 0.75); else rig.setPose(this.pose(a, 'sit'), t + ph, a === 'talk' ? 0.6 : 1); break; }
      case 'lean': rig.setPose(this.pose('barLean', 'lean'), t + ph, p.o.v || 1); if (this.hasPose('sip')) this.bl(rig, p.smoke ? 'smoke' : 'sip', t + ph, 1, 1, 'armR'); break;
      case 'table': case 'couch': {
        if (g && g.toastT >= 0 && p.drink) { this.showProp(rig, 'glass', true); rig.setPose(this.pose('shot', 'cheer'), t, HX.clamp(g.toastT / 1.6, 0, 1)); break; }
        const spk = g && g.ms[g.spk] === p, laugh = g && g.laugh > 0 && (p.i % 3 !== 0 || g.laugh > 0.9);
        if (laugh && this.hasPose('laugh')) rig.setPose('laugh', t + ph, 0.8 + 0.4 * Math.sin(p.i));
        else rig.setPose(this.pose('talk', 'idle'), t + ph, spk ? 1 : 0.15);
        if ((p.smoke || p.vape) && this.hasPose('smoke')) this.bl(rig, 'smoke', t + ph, 1, 1, 'armR'); else if (p.drink && this.hasPose('sip') && !spk) this.bl(rig, 'sip', t + ph * 2, 1, 1, 'armR');
        if (p.role === 'table') rig.group.rotation.z = Math.sin((this.S.bph || 0) * Math.PI + p.i) * 0.014;
        break; }
      case 'dance': rig.bpm = this.S.bpm || 104; rig.setPose(this.pose('dance', 'idle'), t + ph * 0.2, (p.o.e || 1) * (0.85 + 0.25 * beat)); break;
      case 'dj': rig.bpm = this.S.bpm || 104; rig.setPose(this.pose('dance', 'idle'), t, 0.35); this.bl(rig, 'type', t, 1, 0.85, 'upper'); if ((t % 16) > 14.6) this.bl(rig, 'cheer', t, 1, Math.sin(((t % 16) - 14.6) / 1.4 * Math.PI), 'upper'); break;
      case 'pool': { const c = (t + ph) % 9; if (c < 4.5) { rig.setPose(this.pose('crouch', 'kneel'), t + ph, 0.32); this.bl(rig, 'point', t, 1, 0.9, 'upper'); } else rig.setPose(this.pose('talk', 'idle'), t + ph, 0.2); break; }
      case 'pool2': rig.setPose(this.pose('talk', 'idle'), t + ph, ((t + ph) % 9) > 4.5 ? 0.9 : 0.1); if (this.hasPose('sip')) this.bl(rig, 'sip', t + ph, 1, 1, 'armR'); break;
      case 'walker': case 'bartender': {
        p.at += dt * (p.spd > 0.2 ? p.spd / 1.35 : 1);
        if (p.spd > 0.2) rig.setPose('walk', p.at, 1);
        else if (p.role === 'bartender' && p.pourK > 0.02) { rig.setPose('idle', t + ph, 1); this.bl(rig, 'point', t, 1, 0.8 * p.pourK, 'armR'); }
        else if (p.role === 'bartender' && p.serve) rig.setPose(this.pose('talk', 'idle'), t, p.serve.k || 0.7);
        else rig.setPose('idle', t + ph, 1);
        break; }
      case 'wc': rig.setPose(this.hasPose('phone') ? 'phone' : 'idle', t + ph, 1); break;
      case 'queue': if (p.o.phone && this.hasPose('phone')) rig.setPose('phone', t + ph, 1); else { rig.setPose(this.pose('talk', 'idle'), t + ph, (p.i % 2) ? 0.4 : 0.1); if (p.smoke && this.hasPose('smoke')) this.bl(rig, 'smoke', t + ph, 1, 1, 'armR'); } break;
      case 'bouncer': { const w = this.S.bouncer || 0; if (w > 0) { rig.setPose('point', t, w); } else rig.setPose('idle', t + ph, 1); break; }
      default: rig.setPose('idle', t + ph, 1);
    }
    if (p.gl > 0.01 && rig.bones && rig.bones[3]) { // the glance: head + a bit of spine toward the crew (or the walk-in camera)
      const A = this.cur(), c = this.H.camera.position, tx = this.phase === 'walkin' || !A ? c.x : A.x, tz = this.phase === 'walkin' || !A ? c.z : A.z;
      const yaw = HX.clamp(HX.wrapAngle(Math.atan2(tx - p.x, tz - p.z) - p.h), -1.7, 1.7), gl = p.gl * p.gl * (3 - 2 * p.gl);
      rig.bones[3].rotation.y += HX.clamp(yaw * 0.62, -0.95, 0.95) * gl; rig.bones[2].rotation.y += HX.clamp(yaw * 0.38, -0.6, 0.6) * gl;
    }
  },
  moverStep(p, dt) { // the walker loops its path (and waits for you); the bartender walks behind the counter to whoever he serves
    if (p.role === 'walker') {
      if (p.wait > 0) { p.wait -= dt; p.spd = 0; return; }
      const w = p.path[(p.pi + 1) % p.path.length], dx = w[0] - p.x, dz = w[1] - p.z, d = Math.hypot(dx, dz);
      if (d < 0.2) { p.pi = (p.pi + 1) % p.path.length; if (p.pi === 2 || p.pi === 4) p.wait = 3 + Math.random() * 5; return; }
      const A = this.cur(); let sp = 1.15; if (A && this.phase !== 'walkin') { const ax = A.x - p.x, az = A.z - p.z, ad = Math.hypot(ax, az); if (ad < 1.0 && (ax * dx + az * dz) > 0) sp = 0; }
      p.spd = sp; if (sp > 0) { p.x += dx / d * sp * dt; p.z += dz / d * sp * dt; p.h = this.turn(p.h, Math.atan2(dx, dz), 6 * dt); }
      return;
    }
    // bartender
    const B = p; if (!B.serve) { B.next -= dt; if (B.next <= 0) { const zs = this.people.filter(q => q.role === 'stool' || q.role === 'lean').map(q => q.z); B.serve = { z: zs.length ? zs[(Math.random() * zs.length) | 0] : -5.9, t: 2.5 + Math.random() * 3, k: 0.6 }; B.next = 6 + Math.random() * 9; } }
    const tz = B.serve ? B.serve.z : B.home, dz = tz - B.z;
    if (Math.abs(dz) > 0.08) { const sp = Math.min(1.5, Math.abs(dz) * 3); B.spd = sp; B.z += Math.sign(dz) * Math.min(Math.abs(dz), sp * dt); B.h = this.turn(B.h, dz > 0 ? 0 : Math.PI, 8 * dt); B.x = HX.lerp(B.x, -6.6, Math.min(1, dt * 4)); B.pour = 0; }
    else { B.spd = 0; B.h = this.turn(B.h, Math.PI / 2, 6 * dt); B.x = HX.lerp(B.x, B.serve ? -6.05 : -6.6, Math.min(1, dt * 3));
      if (B.serve && !B.serve.player) { const S2 = B.serve; S2.at = (S2.at || 0) + dt; B.pour = S2.at > 0.35 && S2.at < 1.7 ? 1 : 0; B.pourAt = B.pourAt || {}; B.pourAt.x = this.C.BARX - 0.22; B.pourAt.z = S2.z; S2.t -= dt; if (S2.t <= 0) { B.serve = null; B.pour = 0; } } }
  },
  // Nehorai + Dolev mid-game (before you sit): dice, move checkers, hookah drags, sunk back, laughs
  animNd(dt) {
    const nd = this.nd, t = this.S.t, N = nd.neh, D = nd.dol;
    if (this.phase === 'seat') { this.hose(dt); return; } // the scene script poses them
    if (this.phase === 'out' || this.phase === 'leaving') { // after the deal they get up and walk out with you
      for (const p of [N, D]) { p.rig.base = undefined; if (this.phase === 'out') this.follow(p, dt); p.at += dt * (p.spd > 0.2 ? p.spd / 1.35 : 1);
        p.rig.setPose(p.spd > 0.2 ? 'walk' : 'idle', p.spd > 0.2 ? p.at : t + (p === N ? 0 : 1.7), 1); const g = p.rig.group; g.position.set(p.x, 0, p.z); g.rotation.y = p.h; }
      this.hose(dt); return;
    }
    nd.turnT -= dt;
    if (nd.turnT <= 0) { nd.turn = (nd.turn + 1) % 4; nd.turnT = [2.6, 3.0, 2.6, 3.0][nd.turn]; }
    const turnP = nd.turn < 2 ? D : N, other = turnP === D ? N : D, u = 1 - nd.turnT / [2.6, 3.0, 2.6, 3.0][nd.turn];
    this.setReach(turnP, 0.06);
    if (nd.turn % 2 === 0) turnP.rig.setPose(this.pose('dice', 'sit'), t, HX.clamp(u * 1.1, 0, 1)); else turnP.rig.setPose(this.pose('board', 'sit'), t, (u * 2) % 1);
    if (other === N) N.rig.setPose(this.pose('hookah', 'sit'), t, 1); else other.rig.setPose(this.pose('sitLow', 'sit'), t, 0.95 + 0.1 * Math.sin(t));
    if (N.rig.puff > 0.15) { N.puffT -= dt; if (N.puffT <= 0) { N.puffT = 0.2; this.puffAt(N.rig, 0.42 * N.rig.puff, true); } }
    this.hose(dt);
  },
  setReach(p, dx) { // the board point in rig space (rig faces the table centre from the side)
    const b = this.boardAt, s = Math.sin(p.h), c = Math.cos(p.h), wx = b.x - p.x, wz = (b.z + dx) - p.z;
    p.rig.reach = { x: wx * c - wz * s, y: b.y + 0.01, z: Math.min(0.76, wx * s + wz * c - 0.1) }; // seated ~1 m from the board: the near half is in reach
  },
  // the hookah hose: from the stem port to the hand that holds it (or resting on the couch), rebuilt in place
  hose() {
    const N = this.N, nd = this.nd, rig = nd.neh.rig, hk = this.hookahAt, v = this._v, a = N.hose.geometry.attributes.position, S = N.hoseN.S, Rr = N.hoseN.R;
    const p0x = hk.x + 0.05, p0y = 0.32, p0z = hk.z + 0.02; let p2x = 7.42, p2y = 0.43, p2z = -11.25, holding = false;
    if (rig.handR && (rig.pose === 'hookah' || this._hoseHold)) { rig.handR.getWorldPosition(v); p2x = v.x; p2y = v.y; p2z = v.z; holding = true; }
    const p1x = (p0x + p2x) / 2, p1y = Math.min(p0y, p2y) - 0.18, p1z = (p0z + p2z) / 2;
    const pos = a.array; let px = 0, py = 0, pz = 0;
    for (let i = 0; i <= S; i++) {
      const u = i / S, w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u, x = w0 * p0x + w1 * p1x + w2 * p2x, y = w0 * p0y + w1 * p1y + w2 * p2y, z = w0 * p0z + w1 * p1z + w2 * p2z;
      const tx = 2 * (1 - u) * (p1x - p0x) + 2 * u * (p2x - p1x), ty = 2 * (1 - u) * (p1y - p0y) + 2 * u * (p2y - p1y), tz = 2 * (1 - u) * (p1z - p0z) + 2 * u * (p2z - p1z), tl = Math.hypot(tx, ty, tz) || 1;
      let bx = tz / tl, bz = -tx / tl; const bl = Math.hypot(bx, bz) || 1; bx /= bl; bz /= bl; const nx = (ty / tl) * bz, ny = (tz / tl) * bx - (tx / tl) * bz, nz = -(ty / tl) * bx;
      for (let j = 0; j < Rr; j++) { const an = j / Rr * 6.283, cs = Math.cos(an) * 0.011, sn = Math.sin(an) * 0.011, k = (i * Rr + j) * 3; pos[k] = x + bx * cs + nx * sn; pos[k + 1] = y + ny * sn; pos[k + 2] = z + bz * cs + nz * sn; }
      if (i === S) { px = tx / tl; py = ty / tl; pz = tz / tl; }
    }
    a.needsUpdate = true; N.hose.geometry.computeVertexNormals();
    N.mouth.position.set(p2x + px * 0.04, p2y + py * 0.04, p2z + pz * 0.04); N.mouth.lookAt(p2x + px, p2y + py, p2z + pz); N.mouth.rotateX(Math.PI / 2);
    // the coals breathe with the draw
    const dr = holding ? (rig.drag || 0) : 0; N.coalMat.color.setRGB(1.2 + dr * 2.2, 0.25 + dr * 0.35, 0.04);
    const L = this.L; if (L && L.coal) { const tt = this.S.t; this._coal = HX.lerp(this._coal || 0, dr, 0.12); L.coal.intensity = 0.32 + this._coal * 1.5 + 0.05 * Math.sin(tt * 11) * Math.sin(tt * 4.3); }
    if (this.fx && this.fx.emit && this.fx.coalE) this.fx.coalE.k = 0.4 + (this._coal || 0) * 1.6;
    if (dr > 0.3 && !this._bubT && this.camNear(hk.x, hk.z, 7)) { this._bubT = 0.6; this.sfx('hookahBubble', null, { vol: 0.4 }); } if (this._bubT) { this._bubT -= this.H.realDt || 0.016; if (this._bubT <= 0) this._bubT = 0; }
  },
  camNear(x, z, r) { const c = this.H.camera.position; return Math.hypot(c.x - x, c.z - z) < r; },

  /* ======================================================================= the frame */
  update(dt) {
    if (!this.active) return;
    const H = this.H, S = this.S, rdt = H.realDt || dt;
    S.time += rdt;
    if (dt <= 0) { this.placeRigs(); return; }
    S.t += dt;
    this.beatStep(dt);
    if (this.phase === 'walkin') this.walkinStep(dt, rdt);
    else if (this.phase === 'play' || this.phase === 'out') this.playStep(dt, rdt);
    else if (this.phase === 'seat') this.sceneStep(dt, rdt);
    else if (this.phase === 'leaving') { S.leaveT -= rdt; if (S.leaveT <= 0) { this.finish(); return; } }
    for (const m of this.members) this.buzzStep(m, dt);
    this.animMembers(dt);
    this.animPeople(dt);
    this.animNd(dt);
    this.animProps(dt);
    this.fxStep(dt);
    this.hud(rdt);
  },
  beatStep(dt) {
    const S = this.S; S.bpm = S.bpm || 104; S.bph = (S.bph || 0) + dt * S.bpm / 60; const f = S.bph % 1; S.beat = Math.pow(1 - f, 3);
  },
  /* ---------------------------------------------------------------- the walk-in: one continuous shot from the pavement */
  WALK_CAM: [ // a low steadicam behind the crew (chest height, looking up at the door and the sign), a rise for the reveal
    [0.0, [-6.4, 1.12, 9.4], [-2.4, 1.3, 2.6]], [3.0, [-3.0, 1.18, 7.2], [0.4, 1.45, 2.4]], [5.4, [0.4, 1.24, 5.7], [3.1, 1.62, 1.5]],
    [7.4, [1.8, 1.28, 4.7], [3.8, 1.66, 1.2]], [9.6, [3.25, 1.3, 3.9], [4.5, 1.45, 0.4]], [11.6, [4.45, 1.36, 2.0], [4.5, 1.42, -2.5]],
    [12.4, [4.5, 1.4, 0.15], [4.5, 1.4, -4.0]], [13.2, [4.45, 1.48, -0.8], [2.0, 1.3, -7.5]], // centred in the door opening until past the wall [15.2, [3.6, 2.35, -1.8], [-1.0, 1.0, -8.0]], [16.6, [4.3, 2.1, -1.2], [4.3, 1.3, -4.6]],
  ],
  WALK_PATH: { // [x, z, release time] — the crew holds at the bouncer until the rope opens
    ido: { s: [-2.2, 2.55], p: [[2.1, 2.5, 7.1], [4.45, 1.2, 0], [4.5, -0.7, 0], [4.4, -3.4, 0]] },
    hadar: { s: [-3.15, 2.95], p: [[1.35, 2.95, 7.35], [4.55, 1.3, 0], [4.55, -0.7, 0], [3.4, -3.6, 0]] },
    yoav: { s: [-3.9, 2.3], p: [[0.75, 2.35, 7.6], [4.4, 1.3, 0], [4.45, -0.7, 0], [5.5, -3.7, 0]] },
  },
  startWalkIn() {
    const S = this.S; this.phase = 'walkin'; S.wk = 0; S.cues = 0; S.lightsIn = false;
    for (const m of this.members) { const w = this.WALK_PATH[m.id]; m.x = w.s[0]; m.z = w.s[1]; m.h = Math.PI / 2; m.wp = 0; m.spd = 0; }
    this.H.cam.yaw = Math.PI; this.fogK(0); this._int.exposure = 1.0; S.door = 0; S.doorTo = 0;
    HHud.banner(t('br_title'), t('br_sub'), '', 3.2);
    if (this.$) this.$.skip.hidden = false;
    HHud.help(Input.touchMode ? '' : t('br_helpWalk'));
    this.cursor(true);
  },
  // the scripted parts have buttons (Skip, the lines, the choice, ROLL!): no pointer lock there (as house.js does for its mini-games)
  cursor(on) { if (this._int) this._int.pointerLock = !on; if (on && document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} } },
  walkinStep(dt, rdt) {
    const S = this.S, wk = (S.wk += dt), H = this.H;
    if (H.actionPressed() || H.pressed('Space') || this._skipReq) { this._skipReq = false; if (wk > 0.4) { this.skipWalkIn(); return; } }
    // the crew walks: hold at the bouncer until the release time, then in through the door
    for (const m of this.members) {
      const w = this.WALK_PATH[m.id], tgt = w.p[m.wp]; if (!tgt) { m.spd = 0; continue; }
      const dx = tgt[0] - m.x, dz = tgt[1] - m.z, d = Math.hypot(dx, dz);
      if (d < 0.12) { if (m.wp === 0 && wk < tgt[2]) { m.spd = 0; m.h = this.turn(m.h, m.id === 'ido' ? 0.55 : 1.2, 3 * dt); continue; } m.wp++; continue; }
      const sp = 1.32; m.spd = sp; m.x += dx / d * Math.min(d, sp * dt); m.z += dz / d * Math.min(d, sp * dt); m.h = this.turn(m.h, Math.atan2(dx, dz), 7 * dt);
    }
    // cues: lines, the rope, the queue complaining, through the door, the music opening up
    const cue = (n, at, fn) => { if (S.cues < n && wk >= at) { S.cues = n; fn(); } };
    cue(1, 4.4, () => { this.sayNow('bouncer', 'br_w1', 1.5); S.bouncer = 0.7; });
    cue(2, 5.6, () => { this.sayNow('yoav', 'br_w2', 1.2); S.bouncer = 0; });
    cue(3, 6.7, () => { this.sayNow('bouncer', 'br_w3', 1.6); S.bouncer = 1; S.gate = 0; });
    cue(4, 8.2, () => { this.sayNow('queue', 'br_w4', 1.4); S.bouncer = 0; });
    cue(5, 8.9, () => { S.doorTo = 1; S.bouncer = 0.55; this.sfx('barDoor', 'door', { vol: 0.65 }); this.muffleTo(0.42, 0.45); H.cam.shake = Math.max(H.cam.shake || 0, 0.12); });
    cue(6, 9.6, () => { this.sayNow('hadar', 'br_w5', 1.1); S.bouncer = 0; });
    cue(7, 11.2, () => { this.muffleTo(0, 1.3); });
    cue(8, 12.1, () => { this.lightsInside(); this.glanceAll(4.5, -0.6, 7.5); });
    cue(9, 13.4, () => { this.sayNow('ido', 'br_in1', 1.8); });
    cue(10, 13.9, () => { S.doorTo = 0; });
    cue(11, 15.2, () => { this.sayNow('yoav', 'br_in2', 2.0); });
    if (S.gate !== undefined && S.gate < 1) S.gate = Math.min(1, S.gate + dt * 1.4);
    this.doorStep(dt);
    // eyes adjusting: a dip in the doorway, then the room opens up; the haze thickens
    const ex = wk < 11.2 ? 1.0 : wk < 12.0 ? HX.lerp(1.0, 0.62, (wk - 11.2) / 0.8) : HX.lerp(0.62, 1.1, HX.clamp((wk - 12.0) / 2.4, 0, 1));
    this._int.exposure = ex; this.fogK(HX.clamp((wk - 11.0) / 1.6, 0, 1));
    if (wk >= 16.6) this.startPlay(false);
  },
  doorStep(dt) {
    const S = this.S, N = this.N, F = this.fx, L = this.L; if (!N || !N.door) return;
    const was = S.door || 0, to = S.doorTo || 0; S.door = to > was ? Math.min(to, was + dt / 0.85) : Math.max(to, was - dt / 1.1);
    if (was > 0.05 && S.door <= 0.05 && to === 0) this.sfx('doorLatch', 'door', { vol: 0.3 });
    const open = S.door, inside = S.lightsIn, wk = this.phase === 'walkin' ? S.wk : 0, pass = HX.clamp((wk - 10.2) / 1.2, 0, 1); // pass: the lens going through the door
    // smoke rolls out over the threshold while the door is open (lit by the canopy and the room behind it); it stops as the lens comes through
    if (F && open > 0.3 && !inside && pass < 1) { F.dt0 = (F.dt0 || 0) - dt; if (F.dt0 <= 0) { F.dt0 = this.q === 'low' ? 0.2 : 0.09; const p = F.smoke[F.si = (F.si + 1) % F.smoke.length], r = Math.random;
      Object.assign(p, { on: true, x: 4.5 + (r() - 0.5) * 0.9, y: 0.7 + r() * 1.45, z: -0.05, vx: (r() - 0.5) * 0.18, vy: 0.05 + r() * 0.09, vz: 0.4 + r() * 0.35, t: 0, life: 4.6, s0: 0.3, s1: 1.8, r: r() * 6.28, vr: (r() - 0.5) * 0.4, a: 0.3, c: null }); } }
    if (F && F.spillE) F.spillE.k = inside ? 0 : open * (0.7 + 0.5 * S.beat);
    // the light from the room spills onto the pavement (med/high: the neon's light moves into the doorway and pulses with the beat)
    const l = L.out[1]; if (l && !inside) { const u = open * open * (3 - 2 * open); l.position.set(4.5, HX.lerp(3.0, 1.45, u), HX.lerp(1.5, 0.1, u)); l.distance = HX.lerp(7, 6, u); l.intensity = HX.lerp(2.4, 1.45 + 0.75 * S.beat, u) * (1 - 0.55 * pass); // passing right by it: not a white-hot shirt
      const pal = (S.bph || 0) % 2 < 1; l.color.setRGB(1, HX.lerp(0.35, pal ? 0.48 : 0.62, u), HX.lerp(0.23, pal ? 0.45 : 0.28, u)); }
  },
  // people look up when the crew walks in (and when you squeeze past them): the head + a little of the spine turn to you
  glanceAll(x, z, r) { for (const p of this.people) { if (p.out || !this.GLANCE[p.role] || Math.hypot(p.x - x, p.z - z) > r) continue; if (Math.random() < 0.75) { p.glD = Math.random() * 1.3; p.glT = 1.6 + Math.random() * 1.8; } } },
  GLANCE: { stool: 1, lean: 1, table: 1, couch: 1, pool2: 1, queue: 1, dance: 1, wc: 1 },
  skipWalkIn() { if (this.phase === 'walkin') { this.muffleTo(0, 0.3); this.startPlay(true); } },
  startPlay(skipped) {
    const S = this.S, C = this.C;
    this.phase = 'play'; S.wk = 99; S.gate = 1; S.bouncer = 0; S.doorTo = 0; if (skipped) S.door = 0; S.playT0 = S.time; this.cursor(false);
    if (this.$) this.$.skip.hidden = true;
    this.lightsInside(); this.fogK(1); this._int.exposure = 1.1; this.muffleTo(0, skipped ? 0.2 : 0.8);
    const spots = { ido: [4.4, -3.4], hadar: [3.4, -3.6], yoav: [5.5, -3.7] };
    for (const m of this.members) { if (skipped || m.wp < 3) { const s = spots[m.id]; m.x = s[0]; m.z = s[1]; } m.h = Math.PI; m.spd = 0; m.wp = 9; }
    const A = this.cur(); this.H.cam.yaw = Math.PI; this.H.cam.pitch = 0.16; this.fp = null; this.cp = null; this._camBlend = skipped ? 0 : 1;
    for (const m of this.members) if (m !== A) this.goHang(m);
    this.objective();
    HHud.help(Input.touchMode ? t('br_helpT') : t('br_help'));
    if (skipped) HHud.banner(t('br_title'), t('br_sub'), '', 2.4);
  },
  // where the others hang out (Hadar leans at the bar beside order gap 1, never on it)
  HANG: { hadar: [[3.0, -2.0], [-1.0, -2.0], [-4.05, -1.6], [-4.05, -3.8], [-4.85, -3.76, -Math.PI / 2, 'lean']], yoav: [[5.4, -2.0, -2.6, 'idle']], ido: [[3.6, -5.6], [3.0, -6.4, 2.4, 'idle']] },
  goHang(m) { const p = this.HANG[m.id]; if (!p) return; m.walk = { pts: p.map(q => q.slice()), i: 0, stuck: 0 }; m.spot = null; },
  lightsInside() {
    const S = this.S, L = this.L; if (S.lightsIn) return; S.lightsIn = true;
    L.out.forEach((l, i) => { const d = L.outIn[i]; if (!d) { l.intensity = 0; return; } l.color.setHex(d[0]); l.intensity = d[1]; l.distance = d[2]; l.position.set(d[3], d[4], d[5]); });
    L.hemi.color.setHex(0x3b3150); L.hemi.groundColor.setHex(0x160e12); L.hemi.intensity = 0.55;
    for (const p of this.people) if (p.out) p.rig.group.visible = false;
    this.audioInside();
  },
  fogK(k) { if (this.fog) this.fog.density = HX.lerp(0.012, this.q === 'low' ? 0.026 : 0.032, k); },
  /* ---------------------------------------------------------------- free play */
  playStep(dt, rdt) {
    const H = this.H, S = this.S, A = this.cur();
    if (S.door > 0) this.doorStep(dt);
    this.switchKeys();
    if (A.seq) this.seqStep(A, dt, rdt); else this.control(A, dt);
    for (const m of this.members) if (m !== A) { if (m.seq) this.seqStep(m, dt, rdt); else this.memberAI(m, dt); }
    if (!A.seq) this.interactions(A);
    else { S.act = null; HHud.prompt(); }
  },
  control(A, dt) {
    const H = this.H, C = this.C, cam = H.cam, e = HX.clamp(A.buzz, 0, 1.2);
    const mv = H.moveInput(), mag = Math.min(1, mv.mag);
    const run = mag > 0.05 && (H.key('ShiftLeft', 'ShiftRight') || (!mv.keys && Input.touchMode && mag > 0.97));
    const sp = (run ? C.RUN : C.WALK) * (1 - e * 0.12) * Math.min(1, mag * 1.15);
    const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), rx = -Math.cos(cam.yaw), rz = Math.sin(cam.yaw);
    let wx = (fx * -mv.y + rx * mv.x), wz = (fz * -mv.y + rz * mv.x); const wl = Math.hypot(wx, wz); if (wl > 1e-3) { wx /= wl; wz /= wl; }
    if (e > 0.05 && wl > 1e-3) { const sw = (Math.sin(this.S.t * 1.3) * 0.7 + Math.sin(this.S.t * 0.53 + 1) * 0.5) * e * 0.32; const c = Math.cos(sw), s = Math.sin(sw); const tx = wx * c - wz * s; wz = wx * s + wz * c; wx = tx; }
    const k = 1 - Math.exp(-(C.ACC - e * 4) * dt), tvx = wx * sp * (wl > 1e-3 ? 1 : 0), tvz = wz * sp * (wl > 1e-3 ? 1 : 0);
    A.vx += (tvx - A.vx) * k; A.vz += (tvz - A.vz) * k;
    const ox = A.x, oz = A.z;
    if (Math.abs(A.vx) + Math.abs(A.vz) > 1e-3) this.moveBy(A, A.vx * dt, A.vz * dt);
    const moved = Math.hypot(A.x - ox, A.z - oz); A.spd = moved / Math.max(dt, 1e-4); A.run = run;
    if (A.spd > 0.2) { A.h = this.turn(A.h, Math.atan2(A.vx, A.vz), C.TURN * (1 - e * 0.5) * dt); A.spot = null; }
    A.stepD += moved; if (A.stepD > (run ? 0.9 : 0.68)) { A.stepD = 0; this.footstep(A); }
  },
  footstep(A) { if (!window.HAudio || !HAudio.step) return; try { HAudio.step({ surface: A.x > 3.4 && A.z < -8.4 ? 'marble' : 'concrete', vol: 0.45 }); } catch (e) {} },
  memberAI(m, dt) { // inactive crew: walk to where they hang out (or follow you out), then stand there
    if (this.phase === 'out') { this.follow(m, dt); return; }
    const w = m.walk; if (!w) { m.spd = 0; return; }
    const p = w.pts[w.i]; if (!p) { m.walk = null; m.spd = 0; return; }
    const dx = p[0] - m.x, dz = p[1] - m.z, d = Math.hypot(dx, dz);
    if (d < 0.15) { w.i++; if (w.i >= w.pts.length) { m.walk = null; m.spd = 0; if (p[2] !== undefined) m.h = p[2]; m.spot = p[3] || null; } return; }
    const sp = 1.35, ox = m.x, oz = m.z; this.moveBy(m, dx / d * Math.min(d, sp * dt), dz / d * Math.min(d, sp * dt));
    m.spd = Math.hypot(m.x - ox, m.z - oz) / dt; m.h = this.turn(m.h, Math.atan2(dx, dz), 7 * dt);
    if (m.spd < 0.15) { w.stuck += dt; if (w.stuck > 1.2) { m.x = p[0]; m.z = p[1]; w.stuck = 0; } } else w.stuck = 0;
  },
  follow(m, dt) { // after the deal: everyone drifts after the active member toward the door
    const A = this.cur(), k = m.fslot !== undefined ? m.fslot : this.members.indexOf(m), ang = A.h + Math.PI + (k % 2 ? 0.7 : -0.7), r = 1.0 + Math.floor(k / 2) * 0.7;
    const tx = A.x + Math.sin(ang) * r, tz = A.z + Math.cos(ang) * r, dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz);
    if (d < 0.35) { m.spd = 0; m.h = this.turn(m.h, Math.atan2(A.x - m.x, A.z - m.z), 4 * dt); return; }
    const sp = Math.min(2.4, d * 1.6), ox = m.x, oz = m.z; this.moveBy(m, dx / d * sp * dt, dz / d * sp * dt);
    m.spd = Math.hypot(m.x - ox, m.z - oz) / dt; m.h = this.turn(m.h, Math.atan2(dx, dz), 7 * dt);
    if (d > 6 && !this.camNear(m.x, m.z, 3)) { m.x = A.x - Math.sin(A.h) * 1.2; m.z = A.z - Math.cos(A.h) * 1.2; }
  },
  turn(a, b, k) { return a + HX.wrapAngle(b - a) * Math.min(1, k); },
  // collisions: the room box (+ the doorway while walking in/out), furniture boxes, circles (people, round tables)
  moveBy(a, dx, dz) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
    for (let i = 0; i < n; i++) { a.x += dx / n; a.z += dz / n; this.resolve(a); }
  },
  resolve(a) {
    const C = this.C, R = C.R, RM = C.ROOM;
    a.x = HX.clamp(a.x, RM.x0 + R, RM.x1 - R); a.z = HX.clamp(a.z, RM.z0 + R, RM.z1 - R - 0.08);
    for (const b of this.boxes) {
      const cx = HX.clamp(a.x, b[0], b[2]), cz = HX.clamp(a.z, b[1], b[3]), dx = a.x - cx, dz = a.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= R * R) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (R - d) / d; a.x += dx * k; a.z += dz * k; }
      else { const l = a.x - b[0], r = b[2] - a.x, f = a.z - b[1], bk = b[3] - a.z, m = Math.min(l, r, f, bk); if (m === l) a.x = b[0] - R; else if (m === r) a.x = b[2] + R; else if (m === f) a.z = b[1] - R; else a.z = b[3] + R; }
    }
    for (const c of this.circles) {
      const p = c[3]; const cx = p ? p.x : c[0], cz = p ? p.z : c[1]; if (p && (p.out || !p.rig.group.visible)) continue;
      const dx = a.x - cx, dz = a.z - cz, d = Math.hypot(dx, dz), rr = c[2] + R * 0.8; if (d < rr && d > 1e-5) { a.x = cx + dx / d * rr; a.z = cz + dz / d * rr; }
    }
    for (const m of this.members) { if (m === a || this.phase === 'seat') continue; const dx = a.x - m.x, dz = a.z - m.z, d = Math.hypot(dx, dz), rr = R * 1.6; if (d < rr && d > 1e-5) { a.x = m.x + dx / d * rr; a.z = m.z + dz / d * rr; } }
  },
  // the crew's poses: walking, standing, at the bar, the scripted ones (seq / the scene set m.pose / m.pk themselves)
  animMembers(dt) {
    const t = this.S.t;
    for (const m of this.members) {
      const rig = m.rig;
      m.at += dt * (m.spd > 0.2 ? m.spd / (m.spd > 2.6 ? 4.0 : 1.35) : 1);
      if (m.scene) { this.poseScene(m, t); continue; }
      if (m.seq && m.seq.pose) { const p = m.seq.pose; rig.base = p[3] || undefined; rig.setPose(this.pose(p[0], 'idle'), p[1] !== undefined ? p[1] : t, p[2]); if (p[4]) this.bl(rig, p[4][0], t, p[4][1], p[4][2], p[4][3]); }
      else if (m.spd > 0.2) { rig.base = undefined; rig.setPose(m.spd > 2.6 ? 'run' : 'walk', m.at, 1); }
      else if (m.spot === 'lean') { rig.base = undefined; rig.setPose(this.pose('barLean', 'lean'), t, 1); }
      else { rig.base = undefined; const e = HX.clamp(m.buzz, 0, 1.2); rig.setPose('idle', t + m.k, 1); if (e > 0.35) { const g = rig.group; g.rotation.z = Math.sin(t * 0.9 + m.k) * 0.035 * e; g.rotation.x = Math.sin(t * 0.7 + m.k) * 0.025 * e; } }
    }
  },
  placeRigs() { // after every module (HCrew may touch the rigs it owns): put the crew where the bar has them
    if (!this.active) return;
    for (const m of this.members) { const g = m.rig.group; if (g.parent !== this.scene) this.scene.add(g); g.visible = true; g.position.set(m.x, m.y || 0, m.z); g.rotation.y = m.h; if (m.spd > 0.2 || m.scene || m.seq || m.buzz < 0.35) { g.rotation.x = 0; g.rotation.z = 0; } }
  },
  /* ---------------------------------------------------------------- the camera */
  camera(dt, c, mouse) {
    if (!this.active) return;
    const H = this.H, rdt = H.realDt || dt;
    if (this.phase === 'walkin') { this.camHide(null); this.walkCam(c); }
    else if (this.phase === 'seat' && this.sc && this.sc.cam) { this.camHide(null); this.sceneCam(c, rdt); }
    else this.followCam(c, mouse, rdt);
    this.ghost(c);
  },
  walkCam(c) {
    const K = this.WALK_CAM, t = HX.clamp(this.S.wk, 0, K[K.length - 1][0]); let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
    const u = (t - K[i][0]) / Math.max(1e-3, K[i + 1][0] - K[i][0]), cr = (a, b, cc, d, s) => { const s2 = s * s, s3 = s2 * s; return 0.5 * ((2 * b) + (-a + cc) * s + (2 * a - 5 * b + 4 * cc - d) * s2 + (-a + 3 * b - 3 * cc + d) * s3); };
    const P = j => K[HX.clamp(j, 0, K.length - 1)];
    const pos = [0, 1, 2].map(k => cr(P(i - 1)[1][k], P(i)[1][k], P(i + 1)[1][k], P(i + 2)[1][k], u)), look = [0, 1, 2].map(k => cr(P(i - 1)[2][k], P(i)[2][k], P(i + 1)[2][k], P(i + 2)[2][k], u));
    // handheld: a slow drift, the operator's footfalls, a breath of roll (calms down once inside)
    const w = this.S.wk, hk = w < 13 ? 1 : HX.lerp(1, 0.45, HX.clamp((w - 13) / 2, 0, 1));
    pos[0] += (Math.sin(w * 0.71) * 0.035 + Math.sin(w * 1.93 + 1) * 0.012) * hk; pos[1] += (Math.sin(w * 1.13 + 2) * 0.02 + Math.abs(Math.sin(w * 3.7)) * 0.012 - 0.006) * hk; pos[2] += Math.sin(w * 0.53 + 4) * 0.03 * hk;
    look[0] += Math.sin(w * 0.62 + 3) * 0.06 * hk; look[1] += Math.sin(w * 0.87) * 0.035 * hk;
    c.position.set(pos[0], pos[1], pos[2]); c.fov = 50; c.updateProjectionMatrix(); c.lookAt(look[0], look[1], look[2]); c.rotateZ((Math.sin(w * 0.41) * 0.012 + Math.sin(w * 1.7 + 0.5) * 0.004) * hk);
    const cam = this.H.cam; cam.x = pos[0]; cam.y = pos[1]; cam.z = pos[2]; this._lastCam = { x: pos[0], y: pos[1], z: pos[2], lx: look[0], ly: look[1], lz: look[2] };
  },
  followCam(c, mouse, rdt) {
    const H = this.H, cam = H.cam, A = this.cur(), RM = this.C.ROOM; if (!A) return;
    const e = HX.clamp(A.buzz, 0, 1.2), sens = 1 - e * 0.35;
    let manual = false;
    if (mouse.dx || mouse.dy) { cam.yaw -= mouse.dx * 0.0026 * sens; cam.pitch = HX.clamp(cam.pitch + mouse.dy * 0.0021 * sens, -0.25, 0.85); manual = true; }
    const look = Input.stickVec('aim', 10); if (look && look.mag > 0) { cam.yaw -= look.x * 2.4 * sens * rdt; cam.pitch = HX.clamp(cam.pitch + look.y * 1.3 * rdt, -0.25, 0.85); manual = true; }
    cam.manualT = manual ? 1.6 : Math.max(0, (cam.manualT || 0) - rdt);
    if (cam.manualT <= 0 && A.spd > 1 && Input.touchMode) cam.yaw += HX.wrapAngle(A.h - cam.yaw) * (1 - Math.exp(-1.1 * rdt));
    // the drunk camera lags behind the input
    if (this._yaw === undefined) this._yaw = cam.yaw; this._yaw += HX.wrapAngle(cam.yaw - this._yaw) * (1 - Math.exp(-(16 - 11 * Math.min(1, e)) * rdt));
    if (!this.fp) this.fp = { x: A.x, z: A.z, x0: A.x, z0: A.z, t: 1, d: 1 };
    const f = this.fp; f.t = Math.min(f.d, f.t + rdt); const u = f.t / f.d, ee = u * u * (3 - 2 * u); f.x = HX.lerp(f.x0, A.x, ee); f.z = HX.lerp(f.z0, A.z, ee);
    const ty = 1.5 - (A.seq && A.seq.low ? 0.25 : 0), dist = 2.75, yaw = this._yaw, cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    let cx = f.x - Math.sin(yaw) * cp * dist, cz = f.z - Math.cos(yaw) * cp * dist, cy = ty + sp * dist + 0.15;
    // stay inside the room (a box: shorten the boom along the ray)
    let k = 1; const lim = (v0, v1, lo, hi) => { if (v1 < lo) k = Math.min(k, (lo - v0) / (v1 - v0)); if (v1 > hi) k = Math.min(k, (hi - v0) / (v1 - v0)); };
    lim(f.x, cx, RM.x0 + 0.2, RM.x1 - 0.2); lim(f.z, cz, RM.z0 + 0.2, RM.z1 - 0.62); lim(ty, cy, 0.35, RM.h - 0.2);
    k = HX.clamp(k, 0.15, 1); cx = f.x + (cx - f.x) * k; cz = f.z + (cz - f.z) * k; cy = ty + (cy - ty) * k;
    // the crowd: pull the boom in front of anyone standing between you and the lens (the hide pass below does the rest)
    const kp = this.boomClear(f.x, f.z, ty, cx, cz, cy, A); if (kp < 1) { cx = f.x + (cx - f.x) * kp; cz = f.z + (cz - f.z) * kp; cy = ty + (cy - ty) * kp; }
    if (!this.cp) this.cp = { x: cx, y: cy, z: cz };
    const P = this.cp, kk = 1 - Math.exp(-(14 - 6 * Math.min(1, e)) * rdt); P.x = HX.lerp(P.x, cx, kk); P.y = HX.lerp(P.y, cy, kk); P.z = HX.lerp(P.z, cz, kk);
    let px = P.x, py = P.y, pz = P.z, lx = f.x, ly = ty, lz = f.z;
    // from the end of the walk-in: ease out of the last crane position
    if (this._camBlend > 0 && this._lastCam) { this._camBlend = Math.max(0, this._camBlend - rdt / 1.3); const b = this._camBlend * this._camBlend * (3 - 2 * this._camBlend), L = this._lastCam; px = HX.lerp(px, L.x, b); py = HX.lerp(py, L.y, b); pz = HX.lerp(pz, L.z, b); lx = HX.lerp(lx, L.lx, b); ly = HX.lerp(ly, L.ly, b); lz = HX.lerp(lz, L.lz, b); }
    // a framed shot while ordering / playing pool / toasting (blended in and out)
    const sq = A.seq && A.seq.cam; this._sqb = HX.clamp((this._sqb || 0) + (sq ? rdt : -rdt) / 0.55, 0, 1); if (sq) this._sqc = sq;
    if (this._sqb > 0 && this._sqc) { const b = this._sqb * this._sqb * (3 - 2 * this._sqb), Q = this._sqc; px = HX.lerp(px, Q[0], b); py = HX.lerp(py, Q[1], b); pz = HX.lerp(pz, Q[2], b); lx = HX.lerp(lx, Q[3], b); ly = HX.lerp(ly, Q[4], b); lz = HX.lerp(lz, Q[5], b); if (!sq && this._sqb <= 0) this._sqc = null; }
    const t = this.S.t, sw = e * 0.09, swx = (Math.sin(t * 0.83) + Math.sin(t * 1.9) * 0.3) * sw, swy = Math.sin(t * 1.21) * sw * 0.55;
    const sh = cam.shake || 0; cam.shake = Math.max(0, sh - rdt * 1.5); const s = sh * sh * 0.3;
    c.position.set(px + (Math.random() - 0.5) * s, py + (Math.random() - 0.5) * s, pz + (Math.random() - 0.5) * s);
    c.fov = 62 + Math.sin(t * 0.47) * 3.5 * e; c.updateProjectionMatrix();
    c.lookAt(lx + swx, ly + 0.05 + swy, lz);
    if (e > 0.02) c.rotateZ(Math.sin(t * 0.61) * 0.055 * e);
    if (this._wob > 0) { const w = this._wob * this._wob, tt = this.S.time; this._wob = Math.max(0, this._wob - rdt * 0.8); c.rotateZ(Math.sin(tt * 7.5) * 0.065 * w); c.rotateX(Math.sin(tt * 5.3 + 1) * 0.03 * w); c.fov += 4.5 * w * (0.6 + 0.4 * Math.sin(tt * 4)); c.updateProjectionMatrix(); }
    cam.x = c.position.x; cam.y = c.position.y; cam.z = c.position.z;
    this.camHide(c.position, lx, ly, lz, A);
  },
  // people a ray from the target back to the camera would pass through: the boom fraction that stops just in front of the first one
  boomClear(x0, z0, y0, x1, z1, y1, A) {
    const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz; if (L2 < 1e-4) return 1; const L = Math.sqrt(L2), ux = dx / L, uz = dz / L; let k = 1;
    const test = (ox, oz) => { const r = 0.3, rx = ox - x0, rz = oz - z0, s = rx * ux + rz * uz; if (s < 0.35 || s > L + r) return; const pp = rx * uz - rz * ux; if (pp >= r || pp <= -r) return;
      const s0 = s - Math.sqrt(r * r - pp * pp); if (y0 + (y1 - y0) * Math.max(0, s0) / L > 1.9) return; k = Math.min(k, Math.max(0, (s0 - 0.1) / L)); };
    for (const p of this.people) if (!p.out && (p.rig.group.visible || p._ch)) test(p.x, p.z);
    for (const m of this.members) if (m !== A) test(m.x, m.z);
    if (this.nd) { test(this.nd.neh.x, this.nd.neh.z); test(this.nd.dol.x, this.nd.dol.z); }
    return Math.max(k, 0.38);
  },
  // never look through a body: anyone still between the lens and the target (or right at the lens) is hidden for this frame
  camHide(cp, lx, ly, lz, A) {
    const H = this._hid || (this._hid = []); for (const g of H) g.visible = true; H.length = 0;
    for (const p of this.people) p._ch = false;
    if (!cp || cp.y > 2.15) return;
    const dx = lx - cp.x, dz = lz - cp.z, L = Math.hypot(dx, dz) || 1e-3, ux = dx / L, uz = dz / L;
    const occ = (ox, oz) => { const rx = ox - cp.x, rz = oz - cp.z, d = Math.hypot(rx, rz); if (d < 0.42) return true; const s = rx * ux + rz * uz; if (s < 0 || s > L - 0.3) return false; const pp = rx * uz - rz * ux; return pp < 0.24 && pp > -0.24 && cp.y + (ly - cp.y) * s / L < 1.85; };
    const hide = (g, p) => { if (!g.visible) return; g.visible = false; H.push(g); if (p) p._ch = true; };
    for (const p of this.people) if (!p.out && occ(p.x, p.z)) hide(p.rig.group, p);
    for (const m of this.members) if (m !== A && occ(m.x, m.z)) hide(m.rig.group);
  },
  // the nook scene: film-style shots (cuts between them, a slow drift inside each)
  sceneCam(c, rdt) {
    const sc = this.sc, A = this.cur(), N = this.nd.neh, D = this.nd.dol, k = sc.camT; let p, l;
    switch (sc.cam) {
      case 'neh': p = [5.3, 1.12, -10.12]; l = [N.x, 0.88, N.z]; break;
      case 'dol': p = [7.72, 1.12, -10.05]; l = [D.x, 0.86, D.z]; break;
      case 'you': if (A.x < 6) { p = [7.72, 1.12, -10.05]; l = [A.x, 0.9, A.z]; } else { p = [6.95, 1.18, -11.4]; l = [A.x, 0.92, A.z]; } break;
      case 'board': p = [6.95, 1.85, -9.4]; l = [6.5, 0.46, -10.66]; break;
      case 'hands': p = [6.5, 1.38, -10.3]; l = [6.5, 1.24, -9.1]; break; // the clasp sits under the 'Deal!' banner, above the line
      case 'crew': p = [6.45, 1.15, -10.0]; l = [5.75, 0.82, -12.3]; break;
      case 'feet': { const fx = Math.sin(D.h), fz = Math.cos(D.h);
        if (D.scene && !D.scene.base) { l = [D.x + fx * 0.12, 0.05, D.z + fz * 0.12]; p = [D.x + fx * 0.8 + fz * 0.3, 0.5, D.z + fz * 0.8 - fx * 0.3]; break; } // standing: from in front, low
        l = [D.x + fx * 0.48 - fz * 0.3, 0.1, D.z + fz * 0.48 + fx * 0.3]; p = [D.x + fx * 0.62 - fz * 1.35, 0.62, D.z + fz * 0.62 + fx * 1.35]; break; } // seated: low, past the loveseat's arm: the kicked-off pair in front, his bare feet
      case 'stand': p = [4.55, 1.64, -6.65]; l = [6.6, 1.05, -8.85]; break; // after the handshake: everyone up
      default: p = [7.55, 1.6, -8.35]; l = [6.35, 0.62, -10.9];
    }
    const dx = l[0] - p[0], dy = l[1] - p[1], dz = l[2] - p[2], push = Math.min(0.14, k * 0.025), d = Math.hypot(dx, dy, dz) || 1, sw = Math.sin(k * 0.35) * 0.04;
    c.position.set(p[0] + dx / d * push + sw * (dz / d), p[1] + dy / d * push, p[2] + dz / d * push - sw * (dx / d));
    c.fov = sc.cam === 'board' ? 42 : 50; c.updateProjectionMatrix(); c.lookAt(l[0], l[1], l[2]);
    const sh = this.H.cam.shake || 0; this.H.cam.shake = Math.max(0, sh - rdt * 1.5); if (sh > 0.01) c.position.y += (Math.random() - 0.5) * sh * sh * 0.1;
    const cam = this.H.cam; cam.x = c.position.x; cam.y = c.position.y; cam.z = c.position.z;
  },
  // double vision: render a turned copy at half res into a texture and fade it over the view
  ghost(c) {
    const N = this.N; if (!N || !N.ghost) return;
    const A = this.cur(), e = this.phase === 'walkin' ? 0 : HX.clamp(A ? A.buzz : 0, 0, 1.2), a = HX.clamp((e - 0.18) / 0.7, 0, 1) * 0.42;
    if (a < 0.01) { N.ghost.visible = false; return; }
    const H = this.H, r = H.renderer, gc = N.ghostCam, t = this.S.t;
    c.updateMatrixWorld();
    gc.fov = c.fov; gc.aspect = c.aspect; gc.near = c.near; gc.far = c.far; gc.updateProjectionMatrix();
    gc.position.copy(c.position); gc.quaternion.copy(c.quaternion);
    const off = (0.014 + 0.022 * e) * (0.65 + 0.35 * Math.sin(t * 0.8)); gc.rotateY(off); gc.rotateX(off * 0.4 * Math.sin(t * 1.3)); gc.updateMatrixWorld();
    N.ghost.visible = false;
    const prev = r.getRenderTarget(), au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    r.setRenderTarget(N.ghostRT); r.clear(); r.render(this.scene, gc); r.setRenderTarget(prev); r.shadowMap.autoUpdate = au;
    const d = 0.25, hh = 2 * d * Math.tan(c.fov * Math.PI / 360), v = this._v.set(0, 0, -d).applyQuaternion(c.quaternion);
    N.ghost.position.copy(c.position).add(v); N.ghost.quaternion.copy(c.quaternion); N.ghost.scale.set(hh * c.aspect, hh, 1); N.ghost.material.opacity = a; N.ghost.visible = true;
  },
  /* ---------------------------------------------------------------- props, lights, haze */
  animProps(dt) {
    const S = this.S, N = this.N, t = S.t, L = this.L, beat = S.beat;
    // the curtain parts for anyone in the doorway (and the walk-in camera)
    let near = 0; const ex = this.C.EXIT.x, ez = -0.42, chk = (x, z) => { const d = Math.hypot(x - ex, z - ez); if (d < 1.4) near = Math.max(near, 1 - Math.max(0, d - 0.6) / 0.8); };
    for (const m of this.members) chk(m.x, m.z); if (this.phase === 'walkin') chk(this.H.cam.x, this.H.cam.z);
    for (const cu of N.curtain) { cu.o += (near - cu.o) * Math.min(1, dt * 5); cu.g.position.x = ex + cu.sd * (0.31 + cu.o * 0.36); cu.g.scale.x = 1 - cu.o * 0.42; cu.g.rotation.z = cu.sd * Math.sin(t * 2.3) * 0.01 * cu.o; }
    if (N.door) { const u = S.door || 0, e = u * u * (3 - 2 * u); N.door.rotation.y = -e * 1.95; }
    if (S.gate !== undefined) N.gate.rotation.y = (S.gate * S.gate * (3 - 2 * S.gate)) * Math.PI * 0.48;
    this.pourStep(dt);
    // lava wax
    for (const l of N.lava) for (const b of l.bl) { const u = 0.5 + 0.5 * Math.sin(t * b.sp + b.ph); b.m.position.set(l.x + Math.sin(t * 0.3 + b.ph) * 0.008, l.y + 0.14 + u * 0.24, l.z); const s = 0.016 + 0.012 * Math.sin(b.ph * 3); b.m.scale.set(s, s * (1.2 + 0.5 * Math.abs(Math.cos(t * b.sp + b.ph))), s); }
    // pool shot animation
    const pl = N.pool; if (pl.t >= 0) { pl.t += dt; const P = this.C.POOL;
      if (pl.t < 0.35) { const u = pl.t / 0.35; N.cue.position.set(HX.lerp(pl.cx0, pl.x0 - 0.06, u), 0.83, HX.lerp(pl.cz0, pl.z0, u)); }
      else if (pl.t < 1.6) { const u = HX.clamp((pl.t - 0.35) / 1.1, 0, 1), e2 = 1 - (1 - u) * (1 - u); N.ball.position.set(HX.lerp(pl.x0, pl.x1, e2), 0.83, HX.lerp(pl.z0, pl.z1, e2)); if (pl.inP && u >= 1) N.ball.visible = false; }
      else if (pl.t > 4.5) { pl.t = -1; N.ball.visible = true; N.ball.position.set(P.x + (Math.random() - 0.5) * 1.2, 0.83, P.z + (Math.random() - 0.5) * 0.6); N.cue.position.set(P.x - 0.55, 0.83, P.z + 0.05); } }
    // the DJ: LEDs, beams, the two coloured lights on the beat
    const pal = [[[1, 0.1, 0.8], [0.1, 0.9, 1]], [[1, 0.5, 0.05], [1, 0.1, 0.3]], [[0.3, 1, 0.4], [0.6, 0.2, 1]]][(S.juke || 0) % 3];
    if (L.dj[0]) { L.dj[0].intensity = 1.1 + 1.1 * beat; L.dj[0].color.setRGB(pal[0][0], pal[0][1], pal[0][2]); } if (L.dj[1]) { L.dj[1].intensity = 1.1 + 1.1 * (1 - beat) * 0.8; L.dj[1].color.setRGB(pal[1][0], pal[1][1], pal[1][2]); }
    const ci = Math.floor(S.bph || 0) % 2; this.M.led.color.setRGB(pal[ci][0] * 1.6, pal[ci][1] * 1.6, pal[ci][2] * 1.6);
    for (const b of N.beams) { b.m.rotation.set(Math.sin(t * 0.6 + b.ph) * 0.55 + 0.35, 0, Math.cos(t * 0.45 + b.ph) * 0.6); const c = pal[(Math.floor((S.bph || 0) / 4) + (b.ph > 1 ? 1 : 0)) % 2]; b.mat.uniforms.uCol.value.setRGB(c[0] * 0.09, c[1] * 0.09, c[2] * 0.09); b.mat.uniforms.uK.value = 0.6 + 0.6 * beat; }
    this._ledT = (this._ledT || 0) - dt; if (this._ledT <= 0) { this._ledT = 1 / 12; this.drawLed(pal); }
    // the street lights inside flicker a little (lava + neon)
    if (S.lightsIn) { const o = L.out; if (o[0]) o[0].intensity = 1.1 + 0.15 * Math.sin(t * 2.3) + 0.08 * Math.sin(t * 7.1); if (o[1]) o[1].intensity = 1.05 + (Math.random() < 0.01 ? -0.6 : 0); }
    L.nook.intensity = this._nookI || this.NOOK_I;
  },
  pourStep(dt) {
    const B = this.bartender, N = this.N; if (!B || !N.pourB) return;
    B.pourK = HX.clamp((B.pourK || 0) + (B.pour ? dt * 3.5 : -dt * 3), 0, 1);
    if (B.pourK <= 0.01 || !B.rig.handR || !B.pourAt) { N.pourB.visible = false; N.stream.visible = false; return; }
    const v = this._v3, hp = this._v; B.rig.group.updateMatrixWorld(); B.rig.handR.getWorldPosition(hp);
    const gx = B.pourAt.x, gy = 1.17, gz = B.pourAt.z, k = B.pourK * B.pourK * (3 - 2 * B.pourK);
    v.set(gx - hp.x, gy - hp.y, gz - hp.z).normalize(); const up = this._v2.set(0, 1, 0); v.lerp(up, 1 - k).normalize();
    N.pourB.visible = true; N.pourB.position.copy(hp); N.pourB.quaternion.setFromUnitVectors(up, v);
    const tip = up.copy(v).multiplyScalar(0.27).add(hp), dx = gx - tip.x, dy = gy - 0.02 - tip.y, dz = gz - tip.z, L = Math.hypot(dx, dy, dz);
    N.stream.visible = !!B.pourAt.liq && k > 0.85 && dy < 0 && L < 0.9; if (N.stream.visible) { N.stream.position.copy(tip); N.stream.scale.set(1, L, 1); N.stream.quaternion.setFromUnitVectors(this._v2.set(0, 1, 0), v.set(dx / L, dy / L, dz / L)); }
  },
  drawLed(pal) {
    const { c, d } = this._led, S = this.S, t = S.t, w = c.width, h = c.height, col = (p, k) => `rgb(${(p[0] * 255 * k) | 0},${(p[1] * 255 * k) | 0},${(p[2] * 255 * k) | 0})`;
    d.fillStyle = '#000'; d.fillRect(0, 0, w, h);
    const mode = Math.floor(t / 8) % 3;
    if (mode === 0) { for (let i = 0; i < 24; i++) { const v = (0.3 + 0.7 * Math.abs(Math.sin(i * 0.7 + t * 3 + Math.sin(i) * 2))) * (0.5 + 0.5 * S.beat); const bh = Math.round(v * h); d.fillStyle = col(i % 2 ? pal[0] : pal[1], 1); d.fillRect(i * 4, h - bh, 3, bh); } }
    else if (mode === 1) { d.fillStyle = col(pal[0], 0.9); d.font = '900 20px Arial Black, Arial'; d.textBaseline = 'middle'; const x = w - ((t * 30) % (w + 120)); d.fillText('LAVA LOUNGE', x, h / 2 + 1); }
    else { for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const v = Math.sin(x * 0.15 + t * 2) + Math.sin(y * 0.3 - t * 1.5) + Math.sin((x + y) * 0.1 + t); if (v > 0.6) { d.fillStyle = col(v > 1.6 ? pal[1] : pal[0], 0.6 + 0.4 * S.beat); d.fillRect(x, y, 3, 3); } } }
    this.X.led.needsUpdate = true;
  },
  puffAt(rig, a, big) { // a smoke puff out of the mouth (exhale)
    const F = this.fx; if (!F) return; const v = this._v2;
    if (rig.mouthAnchor) rig.mouthAnchor.getWorldPosition(v); else v.set(rig.group.position.x, 1.6, rig.group.position.z);
    const h = rig.group.rotation.y, p = F.smoke[F.si = (F.si + 1) % F.smoke.length], vp = big === 'vape', sp = big ? (vp ? 0.65 : 0.5) : 0.3;
    Object.assign(p, { on: true, x: v.x, y: v.y, z: v.z, vx: Math.sin(h) * sp + (Math.random() - 0.5) * 0.1, vy: 0.14 + Math.random() * 0.12, vz: Math.cos(h) * sp + (Math.random() - 0.5) * 0.1, t: 0, life: vp ? 5.2 : big ? 5.4 : 4.4, s0: vp ? 0.14 : big ? 0.12 : 0.08, s1: vp ? 1.6 : big ? 1.3 : 0.9, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.8, a: (vp ? 0.62 : big ? 0.5 : 0.36) * a, c: null });
  },
  fxStep(dt) {
    const F = this.fx; if (!F) return;
    const S = this.S, t = S.t, P = F.iPos.array, Cc = F.iCol.array, SR = F.iSR.array, E = F.emit, beat = S.beat, col = F.col, inside = S.lightsIn;
    E[4].k = 0.5 + 0.9 * beat; E[5].k = 0.5 + 0.9 * (1 - beat); for (const e of F.outE) e.k = inside ? 0.25 : 1;
    const light = (x, y, z) => { col[0] = 0.006; col[1] = 0.004; col[2] = 0.009; for (const e of E) { const dx = x - e.x, dy = y - e.y, dz = z - e.z, d2 = dx * dx + dy * dy + dz * dz, r2 = e.r * e.r; if (d2 < r2) { const f = 1 - Math.sqrt(d2) / e.r, w = f * f * e.k; col[0] += e.c.r * w; col[1] += e.c.g * w; col[2] += e.c.b * w; } } };
    let i = 0;
    const put = (x, y, z, s, r, kind, cr, cg, cb, a) => { const j = i * 3, q = i * 4; P[j] = x; P[j + 1] = y; P[j + 2] = z; SR[j] = s; SR[j + 1] = r; SR[j + 2] = kind; Cc[q] = cr; Cc[q + 1] = cg; Cc[q + 2] = cb; Cc[q + 3] = a; i++; };
    // the haze: slow drifting layers that take the colour of the lights they are near
    const upd = (F.cnt++ % 2) === 0;
    for (const h of F.haze) {
      h.x += Math.sin(t * 0.05 + h.ph) * 0.06 * dt + 0.02 * dt; h.z += Math.cos(t * 0.04 + h.ph * 1.3) * 0.05 * dt; h.y += Math.sin(t * 0.13 + h.ph) * 0.02 * dt; h.r += h.vr * dt;
      if (h.x > 7.6) h.x = -7.6; if (h.z < -12.7) h.z = -0.4; if (h.z > -0.3) h.z = -12.6;
      if (upd || !h.c) { light(h.x, h.y, h.z); h.c = h.c || [0, 0, 0]; h.c[0] = col[0]; h.c[1] = col[1]; h.c[2] = col[2]; }
      put(h.x, h.y, h.z, h.s * (1 + 0.08 * Math.sin(t * 0.3 + h.ph)), h.r, 0, h.c[0], h.c[1], h.c[2], h.a * (inside ? 1 : 0.6));
    }
    // the forgotten cigarettes in the ashtrays: a thin wisp now and then
    F.wt = (F.wt || 0) - dt; if (F.wt <= 0 && this.wisps) { F.wt = 0.35; const w = this.wisps[(Math.random() * this.wisps.length) | 0], p = F.smoke[F.si = (F.si + 1) % F.smoke.length];
      Object.assign(p, { on: true, x: w[0] + 0.03, y: w[1] + 0.01, z: w[2], vx: (Math.random() - 0.5) * 0.04, vy: 0.22, vz: (Math.random() - 0.5) * 0.04, t: 0, life: 3.4, s0: 0.03, s1: 0.32, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 1.2, a: 0.22, c: null }); }
    const cpos = this.H.camera.position;
    for (const p of F.smoke) {
      if (!p.on) { put(0, -50, 0, 0, 0, 0, 0, 0, 0, 0); continue; }
      p.t += dt; if (p.t >= p.life) { p.on = false; put(0, -50, 0, 0, 0, 0, 0, 0, 0, 0); continue; }
      const u = p.t / p.life; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - dt * 1.2; p.vz *= 1 - dt * 1.2; p.vy = p.vy * (1 - dt * 0.5) + dt * 0.05; p.r += p.vr * dt;
      if (p.y > 2.75 && inside) { p.vy *= 1 - Math.min(1, dt * 3); p.vx += Math.sin(p.r) * dt * 0.05; p.vz += Math.cos(p.r) * dt * 0.05; if (p.y > 3.2) p.y = 3.2; }
      if ((F.cnt + p.r * 10 | 0) % 3 === 0 || !p.c) { light(p.x, p.y, p.z); p.c = p.c || [0, 0, 0]; p.c[0] = Math.min(0.2, col[0] + 0.05); p.c[1] = Math.min(0.2, col[1] + 0.05); p.c[2] = Math.min(0.2, col[2] + 0.055); } // additive: a cap, so overlapping exhales stay smoke, not a glowing ball
      const dc = Math.hypot(p.x - cpos.x, p.y - cpos.y, p.z - cpos.z), a = p.a * Math.sin(Math.PI * Math.min(1, u * 1.4 + 0.05)) * (1 - u * 0.4) * HX.clamp((dc - 0.6) / (this.phase === 'walkin' ? 2.6 : 1.6), 0, 1); // fades in front of the lens (more on the walk-in: the lens goes through the door's smoke)
      put(p.x, p.y, p.z, HX.lerp(p.s0, p.s1, Math.sqrt(u)), p.r, 0, p.c[0], p.c[1], p.c[2], a);
    }
    const cp = cpos;
    for (const g of F.glows) {
      const gd = Math.hypot(g.x - cp.x, g.y - cp.y, g.z - cp.z), near = HX.clamp((gd - 0.35 - 0.9 * g.s) / (0.8 * g.s + 0.4), 0, 1); if (near <= 0) { put(0, -50, 0, 0, 0, 1, 0, 0, 0, 0); continue; } // a lens right under a halo would be washed out by it (slots are sequential: park it)
      let k = g.k * near; if (g.kind === 1) k *= 0.3 + 1.2 * beat; else if (g.kind === 2) k *= 0.85 + 0.15 * Math.sin(t * 9 + g.x * 3) * Math.sin(t * 3.3 + g.z);
      put(g.x, g.y, g.z, g.s, 0, 1, g.c.r * k, g.c.g * k, g.c.b * k, 1);
    }
    F.iPos.needsUpdate = true; F.iCol.needsUpdate = true; F.iSR.needsUpdate = true;
  },
  /* ---------------------------------------------------------------- audio */
  audioStart() {
    const A = window.HAudio; if (!A) return;
    this._lounge = !!(A.tracks && A.tracks.indexOf('lounge') >= 0); this._crowd = this.sfxHas('glassClink');
    try {
      if (this._lounge) { A.music('lounge'); A.musicIntensity(1); if (A.muffle) A.muffle(1); }
      else A.music(null);
      A.ambience(0.45, { rain: 0, wind: 0.15, club: this._lounge ? 0 : 0.9, crowd: 0.25 });
    } catch (e) {}
  },
  audioInside() {
    const A = window.HAudio; if (!A) return;
    try { if (!this._lounge) { A.music(A.tracks && A.tracks.indexOf('free') >= 0 ? 'free' : null); A.musicIntensity(1); }
      A.ambience(this._crowd ? 0.6 : 0.12, { rain: 0, wind: 0, club: 0, crowd: 1 }); } catch (e) {}
  },
  muffleTo(k, dur) { // HAudio.muffle(0..1) when the audio module has it: tweened from here (real time)
    const A = window.HAudio; if (!A || !A.muffle) return; const run = this.run, k0 = this._muf === undefined ? 1 : this._muf, t0 = performance.now();
    const step = () => { if (this.run !== run || !this.active) return; const u = Math.min(1, (performance.now() - t0) / (dur * 1000)); this._muf = HX.lerp(k0, k, u); try { A.muffle(this._muf); } catch (e) {} if (u < 1) requestAnimationFrame(step); };
    step();
  },

  /* ======================================================================= interactions */
  ICON: { order: '🥃', pool: '🎱', juke: '🎵', toast: '🥂', dj: '🎧', toilet: '🚽', lava: '🌋', sit: '🎲', door: '🚪', leave: '🚪' },
  interactions(A) {
    const C = this.C, S = this.S, H = this.H; let best = null, bd = 99;
    const cand = (kind, x, z, r, label, d0) => { const d = d0 !== undefined ? d0 : Math.hypot(A.x - x, A.z - z); if (d < r && d < bd) { best = { kind, x, z, label }; bd = d; } };
    if (this.phase === 'play') {
      if (A.x < C.BARX + 0.95 && C.ORDER.some(z => Math.abs(A.z - z) < 1.15)) cand('order', C.BARX + 0.15, A.z, 1.2, A.id === 'yoav' ? 'br_p_water' : 'br_p_order', A.x - C.BARX - 0.2);
      const P = C.POOL, pdx = Math.max(Math.abs(A.x - P.x) - P.w / 2, 0), pdz = Math.max(Math.abs(A.z - P.z) - P.d / 2, 0); cand('pool', P.x, P.z, 0.75, 'br_p_pool', Math.hypot(pdx, pdz) + 0.05);
      cand('juke', C.JUKE.x - 0.6, C.JUKE.z, 1.1, 'br_p_juke');
      if (!(S.cool.toast > S.time)) cand('toast', C.STRANGERS.x, C.STRANGERS.z, 1.55, 'br_p_toast');
      cand('dj', C.DJ.x, -11.15, 1.7, 'br_p_dj'); cand('toilet', -6.75, -12.6, 1.25, 'br_p_toilet'); cand('lava', C.LAVA.x - 0.75, C.LAVA.z, 1.0, 'br_p_lava'); // from the open side of the coffee table (the lamp stands on it)
      cand('sit', C.POUF.x, C.POUF.z + 0.15, 1.75, 'br_p_sit'); cand('door', C.EXIT.x, C.EXIT.z, 1.0, 'br_p_door');
    } else if (this.phase === 'out') cand('leave', C.EXIT.x, C.EXIT.z, 1.3, 'br_p_leave');
    S.act = best;
    if (best) HHud.prompt(Input.touchMode ? '' : 'E', t(best.label)); else HHud.prompt();
    if (best && H.actionPressed()) this.doAct(A, best);
  },
  doAct(A, a) {
    const S = this.S; HHud.prompt(); S.act = null;
    if (a.kind === 'sit') { this.sit(); return; }
    if (a.kind === 'leave') { this.leave(); return; }
    if (a.kind === 'door') { if (S.time - (S.playT0 || 0) < 20) this.sayNow('bouncer', 'br_door_early', 2); else { const o = this.members.find(m => m !== A && m.id === 'yoav') || this.members.find(m => m !== A); this.sayNow(o ? o.id : A.id, 'br_door_wait', 2); } return; }
    A.seq = { kind: a.kind, t: 0, st: 0, a, pose: ['idle', undefined, 1] }; A.vx = A.vz = 0; A.spd = 0;
    if (a.kind === 'toast') S.cool.toast = S.time + 25;
  },
  // what the bartender puts in front of this member: 'shot' | 'water' (Yoav, or cut off) | 'lemon' (the driver's special)
  drinkKind(m) { const C = this.C; if (m.id === 'yoav') return 'water'; if (m.id === 'ido' && m.shots >= C.DRIVER_REAL) return 'lemon'; if (m.shots >= C.CAP) return 'water'; return 'shot'; },
  seqStep(m, dt, rdt) {
    const s = m.seq, H = this.H, C = this.C, N = this.N, S = this.S; s.t += dt;
    const face = (x, z, k) => { m.h = this.turn(m.h, Math.atan2(x - m.x, z - m.z), (k || 8) * dt); };
    const glide = (x, z, sp) => { const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz); if (d > 0.02) { const st = Math.min(d, (sp || 1.6) * dt); m.x += dx / d * st; m.z += dz / d * st; m.spd = 0; } return d; };
    const done = () => { m.seq = null; m.spd = 0; };
    switch (s.kind) {
      case 'order': {
        const B = this.bartender;
        if (s.st === 0) { // step up to a free gap at the counter, catch the bartender's eye
          if (s.slot === undefined) { s.slot = this.orderSlot(m); s.kind2 = this.drinkKind(m); if (B) B.serve = { z: s.slot, player: true, k: 0.8, t: 99 }; }
          const gx = C.BARX + 0.15, d = this.stepTo(m, gx, s.slot, 1.5, dt);
          if (d > 0.06) { m.h = this.turn(m.h, Math.atan2(gx - m.x, s.slot - m.z), 9 * dt); s.pose = ['walk', m.at, 1]; } else { m.h = this.turn(m.h, -Math.PI / 2, 8 * dt); m.spd = 0; s.pose = [this.pose('barLean', 'lean'), undefined, 1]; }
          s.cam = [C.BARX + 1.45, 1.52, s.slot + 0.5, C.BARX - 0.45, 1.18, s.slot - 0.25];
          const ready = !B || (Math.abs(B.z - s.slot) < 0.15 && B.spd < 0.1);
          if ((ready && d < 0.06 && s.t > 0.5) || s.t > 5) { s.st = 1; s.t0 = s.t; m.spd = 0;
            if (d >= 0.06) { s.slot = HX.clamp(m.z, C.BARZ0 + 0.4, C.BARZ1 - 0.4); if (B && B.serve) B.serve.z = s.slot; } // blocked: the pour comes to where they stand
            // the reverse shot: from behind the counter, past the bartender's shoulder, onto the drinker's face, the glass, the gulp
            s.cam2 = [C.BARX - 1.25, 1.62, s.slot - 0.95, C.BARX + 0.1, 1.28, s.slot + 0.12];
            const n = m.shots, k2 = s.kind2, hi = (S.said.hi = (S.said.hi || 0) + 1) - 1, line = m.id === 'yoav' ? 'br_b_yoav' : k2 === 'lemon' ? 'br_b_driver' : (k2 === 'water' ? 'br_b_cut' : n === C.WARN - 1 ? 'br_b_warn' : (n === 0 ? ['br_b_hi1', 'br_b_hi4', 'br_b_hi3'] : ['br_b_hi2', 'br_b_hi3', 'br_b_hi1'])[hi % 3]);
            this.sayNow('bar', line, 2.2); if (k2 === 'water' && m.id !== 'yoav') HHud.toast(t('br_cut'), '#ffb46a'); }
        } else if (s.st === 1) { // the pour
          const u = s.t - s.t0; if (s.cam2) s.cam = s.cam2; if (!N.served.visible) { N.served.visible = true; N.served.position.set(C.BARX - 0.14, 1.11, s.slot); N.servedLiq.material = s.kind2 === 'shot' ? N.arak : s.kind2 === 'lemon' ? N.lemon : N.water; N.servedLiq.visible = false; this.sfx('pour', 'pop', { vol: 0.5 }); }
          if (B) { B.pour = u > 0.08 && u < 1.25 ? 1 : 0; B.pourAt = { x: C.BARX - 0.14, z: s.slot, liq: N.servedLiq.material }; }
          if (u > 0.75) N.servedLiq.visible = true;
          if (u > 1.4) { s.st = 2; s.t0 = s.t; N.served.visible = false; if (B) B.pour = 0; this.showProp(m.rig, 'glass', true); if (m.rig.glass && m.rig.glass.liquid) m.rig.glass.liquid.visible = true; this.sfx('glassClink', 'coin', { vol: 0.35 }); }
        } else if (s.st === 2) { // down it
          const k = HX.clamp((s.t - s.t0) / 1.6, 0, 1); s.pose = [this.pose('shot', 'cheer'), undefined, k]; s.low = true;
          if (k >= 0.45 && !s.gulp) { s.gulp = true; this.sfx('gulp', null, { vol: 0.5 }); if (m.rig.glass && m.rig.glass.liquid) m.rig.glass.liquid.visible = false; }
          if (k >= 0.75 && !s.slam) { s.slam = true; this.sfx('shotSlam', 'impact', { vol: 0.4 }); this.showProp(m.rig, 'glass', false); this.putEmpty(s.slot);
            if (s.kind2 === 'shot') { H.doFlash && H.doFlash(1, 0.72, 0.4, 0.1 + 0.03 * m.shots); H.cam.shake = 0.25 + 0.05 * m.shots; if (m === this.cur()) { this._wob = 1; this._burn = 1; } s.exh = s.t + 0.55; } }
          if (s.exh && s.t >= s.exh) { s.exh = 0; this.sfx('exhale', null, { vol: 0.4 }); }
          if (k >= 1) { s.st = 3; s.t0 = s.t; this.drank(m, s.kind2); }
        } else { s.pose = [this.pose('barLean', 'lean'), undefined, 1]; if (s.t - s.t0 > 0.9) { if (B) B.serve = null; m.spot = 'lean'; done(); } }
        break; }
      case 'pool': {
        const P = C.POOL; face(P.x, P.z, 10); if (!s.cam) { const sd = m.z > P.z ? 1 : -1; s.cam = [P.x + (m.x > P.x ? -0.6 : 0.6), 1.5, P.z + sd * 2.3, P.x, 0.82, P.z]; }
        s.pose = s.t < 1.5 ? [this.pose('crouch', 'kneel'), undefined, 0.32, undefined, ['point', 1, 0.9, 'upper']] : ['idle', undefined, 1]; s.low = s.t < 1.5;
        if (s.t > 0.95 && !s.hit) { s.hit = true; this.poolShot(m); this.sfx('poolBreak', 'impact', { vol: 0.35 }); }
        if (s.t > 2.4 && !s.said) { s.said = true; this.sayNow(m.id, m.buzz > 0.55 ? 'br_pool_drunk' : N.pool.inP ? 'br_pool_in' : 'br_pool_out', 2); }
        if (s.t > 2.8) done(); break; }
      case 'juke': {
        face(C.JUKE.x, C.JUKE.z, 10); s.pose = ['point', undefined, 1];
        if (s.t > 0.55 && !s.hit) { s.hit = true; S.juke = (S.juke || 0) + 1; S.bpm = [104, 96, 112][S.juke % 3]; const song = t('br_s' + (1 + (S.juke - 1) % 5)); HHud.toast(t('br_juke', { s: song }), '#ffd23f'); this.sfx('ui', null, { vol: 0.5 }); try { if (window.HAudio) HAudio.musicIntensity(1 + S.juke % 3); } catch (e) {} }
        if (s.t > 1.2) done(); break; }
      case 'toast': {
        const T0 = C.STRANGERS, g = this._grp.A;
        if (s.st === 0) { const a = Math.atan2(m.x - T0.x, m.z - T0.z); glide(T0.x + Math.sin(a) * 0.95, T0.z + Math.cos(a) * 0.95, 1.4); face(T0.x, T0.z, 10); s.pose = ['idle', undefined, 1]; if (!s.cam) s.cam = [T0.x + Math.sin(a + 1.1) * 2.3, 1.6, T0.z + Math.cos(a + 1.1) * 2.3, T0.x, 1.15, T0.z];
          if (s.t > 0.6) { s.st = 1; s.t0 = s.t; s.kind2 = this.drinkKind(m); this.sayNow('str', 'br_str1', 1.6); if (g) { g.toastT = 0.0; } this.showProp(m.rig, 'glass', true); if (m.rig.glass && m.rig.glass.liquid) m.rig.glass.liquid.visible = true; } }
        else if (s.st === 1) { const k = HX.clamp((s.t - s.t0 - 0.2) / 1.6, 0, 1); s.pose = [this.pose('shot', 'cheer'), undefined, k];
          if (k > 0.45 && !s.gulp) { s.gulp = true; this.sfx('gulp', null, { vol: 0.4 }); if (m.rig.glass && m.rig.glass.liquid) m.rig.glass.liquid.visible = false; }
          if (k >= 1) { s.st = 2; s.t0 = s.t; this.showProp(m.rig, 'glass', false); this.drank(m, s.kind2, true); this.sayNow(m.id === 'yoav' ? 'yoav' : 'str', m.id === 'yoav' ? 'br_str_y' : 'br_str2', 1.8); } }
        else { s.pose = [this.pose('laugh', 'idle'), undefined, 0.7]; if (s.t - s.t0 > 1.2) done(); }
        break; }
      case 'dj': face(C.DJ.x, C.DJ.z, 8); s.pose = [this.pose('talk', 'idle'), undefined, 1]; if (!s.said) { s.said = true; this.sayNow('dj', (S.said.dj = ((S.said.dj || 0) + 1)) % 2 ? 'br_dj1' : 'br_dj2', 2); } if (s.t > 1.6) done(); break;
      case 'toilet': face(-6.75, -13, 8); s.pose = ['point', undefined, s.t < 0.9 ? 0.6 + 0.4 * Math.abs(Math.sin(s.t * 9)) : 0];
        if (!s.k1 && s.t > 0.2) { s.k1 = true; this.sfx('door', null, { vol: 0.25 }); } if (!s.said && s.t > 0.8) { s.said = true; this.sayNow('toilet', 'br_toilet1', 1.2); this.say('toilet', 'br_toilet2', 1.3); } if (s.t > 1.3) done(); break;
      case 'lava': face(C.LAVA.x, C.LAVA.z, 4); s.pose = ['idle', undefined, 1]; s.low = true; if (!s.said) { s.said = true; this.say(m.id, 'br_lava2', 2.2); this.sayNow(this.members.find(o => o !== m).id, 'br_lava1', 2.0); } if (s.t > 3.0) done(); break;
      default: done();
    }
  },
  // the order gap for m: the nearest one nobody of the crew stands in (if both are taken, the nearest one's occupant steps back)
  orderSlot(m) {
    const C = this.C, gx = C.BARX + 0.15, by = C.ORDER.slice().sort((a, b) => Math.abs(a - m.z) - Math.abs(b - m.z));
    const who = z => this.members.find(o => o !== m && Math.hypot(o.x - gx, o.z - z) < 0.5);
    const free = by.find(z => !who(z)); if (free !== undefined) return free;
    const z = by[0], o = who(z); if (o && !o.seq) { o.walk = { pts: [[C.BARX + 1.0, z + (z > -5.35 ? 0.5 : -0.5), Math.PI / 2, 'idle']], i: 0, stuck: 0 }; o.spot = null; }
    return z;
  },
  // walk toward (x, z): other people and the crew block the way (pushed around them), the counter does not (they lean on it)
  stepTo(m, x, z, sp, dt) {
    const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz); if (d <= 0.02) { m.spd = 0; return d; }
    const st = Math.min(d, sp * dt), ox = m.x, oz = m.z; m.x += dx / d * st; m.z += dz / d * st;
    const R = this.C.R;
    for (const c of this.circles) { const p = c[3]; if (!p || p.out || !p.rig.group.visible) continue; const ex = m.x - p.x, ez = m.z - p.z, e = Math.hypot(ex, ez), rr = c[2] + R * 0.8; if (e < rr && e > 1e-5) { m.x = p.x + ex / e * rr; m.z = p.z + ez / e * rr; } }
    for (const o of this.members) { if (o === m) continue; const ex = m.x - o.x, ez = m.z - o.z, e = Math.hypot(ex, ez), rr = R * 1.6; if (e < rr && e > 1e-5) { m.x = o.x + ex / e * rr; m.z = o.z + ez / e * rr; } }
    m.spd = Math.hypot(m.x - ox, m.z - oz) / Math.max(dt, 1e-4);
    return Math.hypot(x - m.x, z - m.z);
  },
  putEmpty(z) { const N = this.N, m = N.empties[N.ei++ % N.empties.length]; m.visible = true; m.position.set(this.C.BARX - 0.1 - Math.random() * 0.12, 1.11, z + (Math.random() - 0.5) * 0.3); },
  // a drink went down: shots, buzz (absorbed over a few seconds), funny reactions, the crew's comments
  drank(m, kind, toast) {
    const C = this.C;
    if (kind !== 'shot') { m.water++; if (toast === 'round') return; if (!toast) this.say(m.id, m.id === 'yoav' ? 'br_y_water' : kind === 'lemon' ? 'br_i_driver' : 'br_r_1b', 0.5); this.objective(); return; }
    m.shots++; m.pend += C.SHOT; m.lastShot = this.S.t;
    if (toast === 'round') return;
    const n = m.shots, R = ['br_r_1a', 'br_r_1b', 'br_r_1c', 'br_r_2a', 'br_r_2b', 'br_r_3a', 'br_r_3b', 'br_r_4a', 'br_r_4b', 'br_r_5a', 'br_r_5b'], pick = n <= 1 ? [0, 1, 2] : n === 2 ? [3, 4] : n === 3 ? [5, 6] : n === 4 ? [7, 8] : [9, 10];
    if (!toast) this.say(m.id, R[pick[(Math.random() * pick.length) | 0]], 0.4);
    if (n === 1 && m.id === 'hadar' && this.member('yoav')) { this.say('yoav', 'br_y_hadar', 0.6); this.say('hadar', 'br_h_hands', 0.4); }
    if (n === 1 && m.id === 'ido' && this.member('yoav')) this.say('yoav', 'br_y_ido', 0.6);
    if (n === 3 && this.member('yoav') && m.id !== 'yoav') this.say('yoav', 'br_y_any', 0.6);
    this.objective();
  },
  poolShot(m) {
    const N = this.N, P = this.C.POOL, e = HX.clamp(m.buzz, 0, 1), pk = [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]].map(([a, b]) => [P.x + a * (P.w / 2 - 0.09), P.z + b * (P.d / 2 - 0.09)]);
    const bx = N.ball.position.x, bz = N.ball.position.z, tgt = pk[(Math.random() * pk.length) | 0], inP = Math.random() < 0.62 - e * 0.4;
    const ex = inP ? tgt[0] : HX.lerp(bx, tgt[0], 0.55) + (Math.random() - 0.5) * 0.25, ez = inP ? tgt[1] : HX.lerp(bz, tgt[1], 0.55) + (Math.random() - 0.5) * 0.2;
    Object.assign(N.pool, { t: 0, cx0: N.cue.position.x, cz0: N.cue.position.z, x0: bx, z0: bz, x1: HX.clamp(ex, P.x - P.w / 2 + 0.1, P.x + P.w / 2 - 0.1), z1: HX.clamp(ez, P.z - P.d / 2 + 0.1, P.z + P.d / 2 - 0.1), inP });
  },
  buzzStep(m, dt) {
    const C = this.C;
    if (m.pend > 0) { const a = Math.min(m.pend, dt * C.SHOT / C.ABSORB); m.pend -= a; m.buzz += a; }
    m.buzz = HX.clamp(m.buzz - C.DECAY * dt, 0, C.MAXBUZZ);
    if (m === this.cur() && (this.phase === 'play' || this.phase === 'out') && m.buzz > 0.5) {
      if (Math.random() < dt * 0.03 * m.buzz) { HHud.toast(t('br_hic'), m.acc); this.sfx('pop', null, { vol: 0.25 }); this.H.cam.shake = Math.max(this.H.cam.shake || 0, 0.25); }
      this.S.drunkT = (this.S.drunkT || 30) - dt; if (this.S.drunkT <= 0 && !m.seq) { this.S.drunkT = 28 + Math.random() * 20; this.say(m.id, ['br_r_4a', 'br_r_4b', 'br_r_5a', 'br_r_5b', 'br_r_3a'][(Math.random() * 5) | 0], 0.2); }
    }
  },
  /* ---------------------------------------------------------------- switching */
  grabKeys() { // before HCrew sees them: the bar owns 1-3 / Tab while it is open
    const P = Input.pressed, k = this._keys || (this._keys = { tab: false, n: 0 });
    k.tab = false; k.n = 0; // only this frame's press counts: switchKeys() runs later in this same update (a press in the walk-in is dropped)
    if (!this.ownSwitch) return;
    if (P.has('Tab')) { k.tab = true; P.delete('Tab'); }
    for (let i = 1; i <= 3; i++) if (P.has('Digit' + i)) { k.n = i; P.delete('Digit' + i); }
  },
  // 1-3 pick the same member as everywhere else in chapter 3 (HCrew's order: 1 Yoav, 2 Hadar, 3 Ido); Tab = the next one in that order
  keyIds() { const ids = window.HCrew && Array.isArray(HCrew.IDS) && HCrew.IDS.length === 3 ? HCrew.IDS : ['yoav', 'hadar', 'ido']; return ids; },
  switchKeys() { const k = this._keys; if (!k) return; const ids = this.keyIds();
    if (k.tab) { const ks = ids.filter(id => this.member(id)), i = ks.indexOf(this.curId); if (ks.length > 1) this.setActive(ks[(i + 1) % ks.length], true); }
    else if (k.n) { const id = ids[k.n - 1]; if (id && this.member(id)) this.setActive(id, true); }
    k.tab = false; k.n = 0; },
  setActive(id, user) {
    if (!this.active) return false;
    const k = this.members.findIndex(m => m.id === id); if (k < 0 || k === this.ci) return false;
    const F = this.cur(), D = this.members[k];
    if ((this.phase !== 'play' && this.phase !== 'out') || F.seq || D.seq) { if (user) HHud.toast(t('br_switchNo'), '#ffb46a'); return false; }
    F.vx = F.vz = 0; F.spd = 0; F.walk = null; D.walk = null; D.vx = D.vz = 0;
    this.ci = k;
    if (this.fp) { this.fp.x0 = this.fp.x; this.fp.z0 = this.fp.z; this.fp.t = 0; this.fp.d = 0.55; }
    this.cp = null; this.H.cam.yaw = D.h; this._yaw = D.h; this.H.cam.pitch = 0.16;
    this.H.doFlash && this.H.doFlash(1, 1, 1, 0.3);
    if (!(window.HCrew && HCrew.active)) this.sfx('whoosh', null, { intensity: 0.4, vol: 0.5 });
    HHud.prompt(); this.objective();
    try { if (this.o.onSwitch) this.o.onSwitch(id); } catch (e) { console.error(e); }
    return true;
  },

  /* ======================================================================= the nook: talk, the duel, the deal, the handshake */
  sit() {
    if (!this.active || this.phase !== 'play') return false;
    const A = this.cur(), S = this.S; A.seq = null; A.walk = null; for (const m of this.members) { m.seq = null; m.walk = null; this.hideProps(m.rig); }
    this.phase = 'seat'; S.act = null; HHud.prompt(); HHud.help(Input.touchMode ? '' : t('br_helpSeat')); this.cursor(true);
    this.sc = { i: -1, t: 0, steps: this.script(A), cam: 'wide', camT: 0, spk: null };
    this.layout('talk'); this.H.renderer.shadowMap.needsUpdate = true;
    // the shadow light follows the scene (moving a light never recompiles)
    const sp = this.L.pool, TB = this.C.TABLE; sp.position.set(TB.x - 0.4, 2.7, TB.z + 0.9); sp.target.position.set(TB.x, 0.3, TB.z); sp.angle = 0.75; sp.intensity = 0.55; sp.color.setHex(0xffc08a); this._nookI = this.NOOK_I * 0.85;
    this.sfx('chairScrape', null, { vol: 0.4 });
    this.nextStep();
    return true;
  },
  script(A) {
    const Y = !!this.member('yoav'), seq = [
      { cut: () => this.layout('talk') },
      { cam: 'wide', say: ['nehorai', 'br_s_01'] }, { cam: 'dol', say: ['dolev', 'br_s_02'] }, { cam: 'neh', say: ['nehorai', 'br_s_03'] },
      { cam: 'feet', say: ['dolev', 'br_s_04'] }, { cam: 'you', say: [A.id, 'br_s_05' + A.id] }, { cam: 'neh', say: ['nehorai', 'br_s_06'], hookah: 1 },
      { cam: 'neh', say: ['nehorai', 'br_s_07'] }, { cam: 'dol', say: ['dolev', 'br_s_08'] },
      { cam: 'wide', choice: ['br_c_roll', 'br_c_half'] },
    ];
    return seq;
  },
  afterChoice(roll) {
    const S = this.S, sc = this.sc, Y = !!this.member('yoav'), A = this.cur(), more = [];
    if (roll) more.push({ cut: () => this.layout('duel') }, { cam: 'neh', say: ['nehorai', 'br_s_09'] }, { cam: 'dol', say: ['dolev', 'br_s_10'] }, { cam: 'board', duel: true },
      { cam: 'neh', say: ['nehorai', 'win'] });
    else { S.dice = 'skip'; S.cut = 0.5; HHud.banner(t('br_half'), t('br_halfSub'), '', 2.4); more.push({ cam: 'neh', say: ['nehorai', 'br_s_h'] }); }
    more.push({ cam: 'wide', drink: true }, { cam: 'dol', say: ['dolev', 'br_s_cheers'] });
    if (Y) more.push({ cam: 'crew', say: ['yoav', 'br_s_cheersY'] });
    more.push({ cut: () => this.layout('deal') }, { cam: 'neh', say: ['nehorai', 'br_s_11'] }, { cam: 'dol', say: ['dolev', 'br_s_12'] }, { cam: 'neh', say: ['nehorai', 'br_s_13'] },
      { cam: 'neh', say: ['nehorai', 'br_s_14'] }, { cam: 'dol', say: ['dolev', 'br_s_15'] });
    if (Y) more.push({ cam: 'crew', say: ['yoav', 'br_s_16'] });
    more.push({ cam: 'neh', say: ['nehorai', 'br_s_17'] }, { cam: 'neh', say: ['nehorai', 'br_s_18'] }, { cut: () => this.layout('stand') }, { cam: 'hands', shake: true, say: [A.id, 'br_s_19'] },
      { cam: 'stand', say: ['dolev', 'br_s_20'] }, { cut: () => this.dolevFlip(true) }, { cam: 'stand', say: [this.member('hadar') ? 'hadar' : A.id, 'br_s_21'] }, { cam: 'feet', say: ['dolev', 'br_s_22'] }, { end: true });
    sc.steps.splice(sc.i + 1, 0, ...more);
  },
  nextStep() {
    const sc = this.sc; sc.i++; sc.t = 0; sc.cutDone = false; this._tap = false; this._choice = -1;
    const st = sc.steps[sc.i]; sc.step = st; if (!st) { this.endScene(); return; }
    if (st.cam && st.cam !== sc.cam) { sc.cam = st.cam; sc.camT = 0; }
    if (st.cut) HHud.fade(1, 0.2);
    if (st.say) {
      let key = st.say[1]; if (key === 'win') key = this.S.dice === 'win' ? 'br_s_w' : 'br_s_l';
      const txt = t(key); sc.dur = this.T.fast ? 0.05 : Math.max(1.6, 1.3 + txt.length * 0.055); sc.spk = st.say[0]; this.subtitle(st.say[0], txt, sc.dur + 0.3);
    } else sc.spk = null;
    if (st.choice) { this.subtitle(null); this.showChoice(st.choice); } // the two options replace the last line (on a phone they would sit on it)
    if (st.duel) this.duelStart();
    if (st.shake) this.S.shakeT = 0;
    if (st.drink) this.roundStart();
    if (st.end) this.endScene();
  },
  advancePressed() { const H = this.H, a = H.actionPressed() || H.pressed('Space') || this._tap; this._tap = false; return a; },
  sceneStep(dt, rdt) {
    const sc = this.sc, st = sc.step, H = this.H; if (!st) return;
    sc.t += rdt; sc.camT += rdt;
    this.switchKeys();
    if (st.cut) { if (!sc.cutDone && sc.t >= 0.22) { sc.cutDone = true; st.cut(); HHud.fade(0, 0.3); } if (sc.t >= 0.45) this.nextStep(); }
    else if (st.choice) {
      let c = this._choice; const ok = sc.t > 0.5 || this.T.fast; // a beat to read the two options (mashing E through the lines must not pick one)
      if (this.T.fast || (ok && (H.actionPressed() || H.pressed('Space')))) c = 0; else if (ok && H.pressed('KeyQ', 'Backspace')) c = 1;
      if (c >= 0) { this.hideChoice(); this.sfx('ui', null, { vol: 0.4 }); this.afterChoice(c === 0); this.nextStep(); }
    } else if (st.duel) { if (this.duelStep(dt, rdt)) this.nextStep(); }
    else if (st.drink) { if (this.roundStep(rdt)) this.nextStep(); }
    else if (st.shake) { this.shakeStep(dt, rdt); if (sc.t >= Math.max(sc.dur, 2.9) || (sc.t > 3 && this.advancePressed())) this.nextStep(); }
    else if (st.say) { if (sc.t >= sc.dur + (this.T.fast ? 0 : 0.35) || (sc.t > 0.35 && this.advancePressed())) this.nextStep(); }
    const t = this.S.t; this.poseScene(this.nd.neh, t); this.poseScene(this.nd.dol, t);
    for (const p of [this.nd.neh, this.nd.dol]) { const g = p.rig.group; g.position.set(p.x, 0, p.z); g.rotation.y = p.h; }
    if (this.nd.neh.rig.puff > 0.15) { const N = this.nd.neh; N.puffT -= dt; if (N.puffT <= 0) { N.puffT = 0.2; this.puffAt(N.rig, 0.42 * N.rig.puff, true); } }
  },
  // the pair of blue flip-flops on the nook floor (a separate little group: hidden once Dolev has them on)
  flipFlops(T) {
    const own = x => this.own(x), g = new T.Group(), lin = hex => new T.Color(hex).convertSRGBToLinear();
    const sole = own(new T.MeshStandardMaterial({ color: lin(0x2a5fa8), roughness: 0.7, metalness: 0 })), strap = own(new T.MeshStandardMaterial({ color: lin(0xe9e6dc), roughness: 0.6, metalness: 0 }));
    const sg = own(new T.CylinderGeometry(0.05, 0.05, 0.014, 16)), st = own(new T.CylinderGeometry(0.006, 0.006, 0.075, 5));
    for (const [x, z, ry, sd] of [[5.96, -10.12, 0.5, 1], [6.12, -9.9, -0.75, -1]]) {
      const f = new T.Group(); f.position.set(x, 0.007, z); f.rotation.y = ry; g.add(f);
      const m = new T.Mesh(sg, sole); m.scale.set(0.92, 1, 2.2); f.add(m); m.receiveShadow = true;
      const toe = new T.Mesh(sg, sole); toe.scale.set(1.08, 1, 0.9); toe.position.z = 0.065; f.add(toe);
      for (const s2 of [-1, 1]) { const b2 = new T.Mesh(st, strap); b2.position.set(s2 * 0.026 + sd * 0.004, 0.024, 0.045); b2.rotation.set(Math.PI / 2 - 0.5, 0, s2 * 0.55); f.add(b2); }
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = this.q !== 'low'; });
    this.scene.add(g); this.N.flops = g;
  },
  // Dolev puts his flip-flops on: swap in the rig built with them and take the pair off the floor
  dolevFlip(on) {
    const D = this.nd && this.nd.dol, sp = this._dolSpare; if (this.N && this.N.flops) this.N.flops.visible = !on;
    if (!D || !sp || D.flip === !!on) return;
    const old = D.rig; sp.base = old.base; sp.seatY = old.seatY; sp.surfY = old.surfY; sp.reach = old.reach;
    sp.group.position.copy(old.group.position); sp.group.rotation.copy(old.group.rotation); sp.group.visible = true; old.group.visible = false;
    this.hideProps(old); D.rig = sp; this._dolSpare = old; D.flip = !!on;
  },
  // where everyone sits / stands for each part of the scene
  layout(kind) {
    const C = this.C, A = this.cur(), N = this.nd.neh, D = this.nd.dol, others = this.members.filter(m => m !== A), PI = Math.PI;
    const put = (p, x, z, h, pose, k, base, seatY, extra) => { p.x = x; p.z = z; p.h = h; p.spd = 0; p.scene = Object.assign({ pose, k, base, seatY }, extra || {}); };
    const couch = [[5.35, -12.32], [6.15, -12.32], [6.85, -12.32]];
    if (kind === 'talk' || kind === 'deal') {
      put(A, C.POUF.x, C.POUF.z, PI, 'sitLow', 0.75, 'sitLow', 0.4);
      others.forEach((m, i) => put(m, couch[i][0], couch[i][1], 0, 'sitLow', 0.25, 'sitLow', 0.37));
      put(N, C.NEH.x, C.NEH.z, -PI / 2, kind === 'deal' ? 'sitLow' : 'hookah', kind === 'deal' ? 1.25 : 1, 'sitLow', 0.37, { idle: kind === 'deal' ? 'lean' : 'hookah' });
      put(D, C.DOL.x, C.DOL.z, PI / 2, 'sitLow', kind === 'deal' ? 1.2 : 1, 'sitLow', 0.4);
      this.setReach(D, 0.06); this.setReach(N, 0.06);
      if (kind === 'deal') { A.scene.k = 1.1; const L = this.L.pool, TB = this.C.TABLE; L.position.set(TB.x - 0.4, 2.7, TB.z + 0.9); }
    } else if (kind === 'duel') {
      put(A, C.DOL.x, C.DOL.z, PI / 2, 'sitLow', 1, 'sitLow', 0.4); this.setReach(A, -0.06);
      others.forEach((m, i) => put(m, couch[i][0], couch[i][1], 0, 'sitLow', 0.4, 'sitLow', 0.37));
      put(D, couch[2][0], couch[2][1], 0, 'sitLow', 0.5, 'sitLow', 0.37);
      put(N, C.NEH.x, C.NEH.z, -PI / 2, 'sitLow', 1, 'sitLow', 0.37); this.setReach(N, 0.06);
    } else if (kind === 'stand') {
      for (const p of this.members.concat([N, D])) { this.hideProps(p.rig); p.rig.reach = undefined; } // no board to reach for: the handshake pose meets at chest height
      put(A, 6.03, -9.1, PI / 2, 'handshake', 0); put(N, 6.97, -9.1, -PI / 2, 'handshake', 0);
      put(D, 7.1, -8.2, -1.0, 'idle', 1); others.forEach((m, i) => put(m, [5.45, 5.05][i], [-8.75, -9.25][i], [2.2, 1.9][i], 'idle', 1)); // D clear of the east couch
    }
  },
  poseScene(p, t) {
    const s = p.scene; if (!s) return; const rig = p.rig, sc = this.sc, spk = sc && sc.spk, me = p.id || (p === this.nd.neh ? 'nehorai' : 'dolev');
    rig.base = s.base; if (s.seatY !== undefined) rig.seatY = s.seatY;
    let pose = s.pose, k = s.k, tt = s.tt !== undefined ? s.tt : t + (p.k || 0);
    if (spk === me && (pose === 'sitLow' || pose === 'hookah' || pose === 'idle')) { pose = 'talk'; k = 1; }
    else if (pose === 'hookah' && sc && sc.step && sc.step.say && spk !== me && s.idle !== 'hookah') pose = 'sitLow';
    if (s.laugh > 0) { pose = 'laugh'; k = 0.9; }
    rig.setPose(this.pose(pose, s.base ? 'sit' : 'idle'), tt, k);
  },
  /* ---------------------------------------------------------------- the round of shots (the loser buys) */
  roundStart() { this.S.roundT = 0; for (const p of this.members.concat([this.nd.neh, this.nd.dol])) { this.showProp(p.rig, 'glass', true); if (p.rig.glass && p.rig.glass.liquid) p.rig.glass.liquid.visible = true; } },
  roundStep(rdt) {
    const S = this.S, was = S.roundT, u = (S.roundT += rdt), k = HX.clamp((u - 0.3) / 1.7, 0, 1);
    for (const p of this.members.concat([this.nd.neh, this.nd.dol])) { if (p.scene) { p.scene.pose = 'shot'; p.scene.k = k; p.scene.tt = undefined; } if (k > 0.5 && p.rig.glass && p.rig.glass.liquid) p.rig.glass.liquid.visible = false; }
    if (was < 0.45 && u >= 0.45) this.sfx('glassClink', 'coin', { vol: 0.6 }); if (was < 1.6 && u >= 1.6) { this.sfx('shotSlam', 'impact', { vol: 0.4 }); this.H.doFlash && this.H.doFlash(1, 0.75, 0.4, 0.12); }
    if (u >= 2.4) {
      for (const p of this.members.concat([this.nd.neh, this.nd.dol])) { this.showProp(p.rig, 'glass', false); if (p.scene) { p.scene.pose = 'sitLow'; p.scene.k = 0.6; } }
      for (const m of this.members) this.drank(m, this.drinkKind(m), 'round');
      return true;
    }
    return false;
  },
  /* ---------------------------------------------------------------- the handshake: slow motion, the deal */
  shakeStep(dt, rdt) {
    const S = this.S, A = this.cur(), N = this.nd.neh, D = this.nd.dol, was = S.shakeT, u = (S.shakeT += rdt), k = HX.clamp(u / 0.75, 0, 1);
    A.scene.pose = N.scene.pose = 'handshake'; A.scene.k = N.scene.k = k; A.scene.tt = N.scene.tt = u > 0.8 ? (u - 0.8) * 2 : 0;
    if (was < 0.72 && u >= 0.72) { this.sfx('handshakeSlap', 'impact', { vol: 0.6 }); this.H.doFlash && this.H.doFlash(1, 0.9, 0.6, 0.35); this.H.cam.shake = 0.3; this.H.timeScale = 0.35; this._slow = true; HHud.banner(t('br_deal'), t('br_dealSub'), '', 2.6); this.sfx('crowdCheer', 'cheer', { vol: 0.5 }); this.S.dealt = true;
      D.scene.pose = 'cheer'; for (const m of this.members) if (m !== A && m.scene) m.scene.pose = 'cheer'; }
    if (was < 1.9 && u >= 1.9 && this._slow) { this.H.timeScale = 1; this._slow = false; }
    if (u > 2.2) { D.scene.pose = 'laugh'; D.scene.k = 0.9; }
  },
  endScene() {
    const A = this.cur(), S = this.S, N = this.nd.neh, D = this.nd.dol;
    if (this._slow) { this.H.timeScale = 1; this._slow = false; }
    this.phase = 'out'; this.sc = null; HHud.fade(0, 0.3); this.hideChoice(); this.duelUi(false); this.subtitle(null);
    for (const m of this.members) { m.scene = null; m.rig.base = undefined; m.walk = null; }
    A.h = Math.PI * 0.95;
    const fs = this.members.filter(m => m !== A); fs.forEach((m, i) => { m.fslot = i; });
    this.dolevFlip(true);
    for (const [p, i] of [[N, 2], [D, 3]]) { p.scene = null; p.rig.base = undefined; p.fslot = i; p.nd = true; p.walk = null; }
    for (const d of this.N.dice) d.m.visible = false;
    const sp = this.L.pool, P = this.C.POOL; sp.color.setHex(0xffe2b0); sp.position.set(P.x, 1.7, P.z); sp.target.position.set(P.x, 0, P.z); sp.angle = 0.95; sp.intensity = 2.4; this._nookI = 0;
    this.fp = null; this.cp = null; this.H.cam.yaw = A.h; this._yaw = A.h; this.H.cam.pitch = 0.16;
    S.dealt = true; this.cursor(false);
    this.objective(); HHud.help(Input.touchMode ? t('br_helpT') : t('br_help'));
  },
  leave() { // through the door: fade out, report, close (unless the story keeps it)
    if (!this.active || this.phase === 'leaving') return;
    const S = this.S; S.done = true; this.phase = 'leaving'; S.leaveT = this.T.fast ? 0.05 : 0.75; HHud.prompt(); HHud.fade(1, 0.6); this.sfx('barDoor', 'door', { vol: 0.5 }); this.muffleTo(1, 0.7);
  },
  finish() {
    const res = this.result(); let keep = false;
    try { if (this.o.onDone) keep = this.o.onDone(res) === 'keep'; } catch (e) { console.error(e); }
    if (!this.active) return;
    if (keep) { this.phase = 'out'; HHud.fade(0, 0.4); this.muffleTo(0, 0.4); } else { this.close(); }
  },
  /* ---------------------------------------------------------------- the dice duel: 3 rounds against Nehorai */
  duelStart() { this.duel = { round: 1, w: [0, 0], st: 'ready', t: 0, you: null, him: null, thrown: false, dec: false }; this.duelUi(true); this.S.rounds = []; HHud.help(Input.touchMode ? '' : t('br_helpDuel')); },
  duelStep(dt, rdt) {
    const D = this.duel, A = this.cur(), N = this.nd.neh, rel = (window.HModels && HModels.DICE_RELEASE) || 0.58; D.t += rdt;
    this.dicePlay(rdt);
    switch (D.st) {
      case 'ready': A.scene.pose = 'sitLow'; A.scene.k = 1.1; N.scene.pose = 'sitLow'; N.scene.k = 1;
        if (D.t > 0.25 && (this.advancePressed() || this._roll || this.T.fast)) { this._roll = false; D.st = 'you'; D.t = 0; D.thrown = false; this.sfx('diceRoll', 'pop', { vol: 0.4 }); this.hideDice(); }
        break;
      case 'you': case 'him': {
        const p = D.st === 'you' ? A : N, k = HX.clamp(D.t / (this.T.fast ? 0.3 : 1.25), 0, 1);
        p.scene.pose = 'dice'; p.scene.k = k; p.scene.tt = undefined;
        if (k >= rel && !D.thrown) { D.thrown = true; this.throwDice(p, D.st === 'you' ? 0 : 2); this.H.cam.shake = 0.12; }
        if (k >= 1 && this.diceDone(D.st === 'you' ? 0 : 2)) { const v = this.diceVals(D.st === 'you' ? 0 : 2); if (D.st === 'you') { D.you = v; D.st = 'him'; D.t = this.T.fast ? 0 : -0.6; D.thrown = false; } else { D.him = v; D.st = 'result'; D.t = 0; this.roundResult(); } p.scene.pose = 'sitLow'; p.scene.k = 1; }
        break; }
      case 'result':
        if (D.t > (this.T.fast ? 0.05 : 2.4) || (D.t > 0.8 && this.advancePressed())) {
          if (D.dec) { D.dec = false; D.round++; }
          if (D.round > 3) D.st = 'done';
          else { D.st = 'ready'; D.t = 0; }
          this.duelUiUpdate();
        }
        break;
      case 'done': {
        const win = D.w[0] > D.w[1]; this.S.dice = win ? 'win' : 'lose'; this.S.cut = win ? 0.6 : 0.4;
        HHud.banner(t(win ? 'br_win' : 'br_lose'), t(win ? 'br_winSub' : 'br_loseSub'), '', 2.4); this.sfx(win ? 'crowdCheer' : 'pop', win ? 'cheer' : null, { vol: 0.5 });
        this.duelUi(false); HHud.help(Input.touchMode ? '' : t('br_helpSeat')); return true; }
    }
    this.duelUiUpdate();
    return false;
  },
  score(v) { const a = v[0], b = v[1]; if ((a === 6 && b === 5) || (a === 5 && b === 6)) return 100; return a === b ? (a + b) * 2 : a + b; },
  roundResult() {
    const D = this.duel, a = this.score(D.you), b = this.score(D.him), N = this.nd.neh, S = this.S;
    S.rounds.push([D.you.slice(), D.him.slice()]);
    let key, msg;
    if (a === b) { key = 'br_d_tie'; msg = 'br_tie'; }
    else if (a > b) { D.w[0]++; D.dec = true; key = a === 100 ? 'br_d_sb' : 'br_d_lose'; msg = a === 100 ? 'br_sb' : 'br_rWin'; N.scene.laugh = 0; }
    else { D.w[1]++; D.dec = true; key = b === 100 ? 'br_d_sb' : 'br_d_win'; msg = b === 100 ? 'br_sb' : 'br_rLose'; N.scene.laugh = 0; }
    D.msg = t(msg) + ((a !== 100 && b !== 100 && (D.you[0] === D.you[1] || D.him[0] === D.him[1])) ? ' · ' + t('br_dbl') : '');
    this.subtitle('nehorai', t(key), 2.2); this.sc.spk = 'nehorai';
    this.sfx(a > b ? 'crowdCheer' : 'pop', a > b ? null : null, { vol: 0.35 });
    if (a === 100 || b === 100) { this.H.cam.shake = 0.35; this.H.doFlash && this.H.doFlash(1, 0.85, 0.3, 0.3); }
  },
  // dice: thrown from the roller's hand into his half of the board; the whole flight is simulated first (rigid cube,
  // corner impulses, friction, the board's rim), then played back — so a die can be relabelled to show a forced value
  throwDice(p, i0) {
    const N = this.N, b = this.boardAt, v = this._v, D = this.duel, half = i0 === 0 ? (p.x < b.x ? -1 : 1) : (p.x < b.x ? -1 : 1);
    if (p.rig.handR) p.rig.handR.getWorldPosition(v); else v.set(p.x + Math.sin(p.h) * 0.35, 0.75, p.z + Math.cos(p.h) * 0.35);
    const x0 = half < 0 ? b.x - b.w / 2 + 0.024 : b.x + 0.016, x1 = half < 0 ? b.x - 0.016 : b.x + b.w / 2 - 0.024, z0 = b.z - b.d / 2 + 0.024, z1 = b.z + b.d / 2 - 0.024;
    let force = null; const f = this.T.force, r = D.round - 1;
    if (f) { const good = [[6, 4], [5, 5], [6, 5]][r % 3], bad = [[2, 1], [3, 1], [2, 1]][r % 3]; force = (i0 === 0) === (f === 'win') ? good : bad; }
    const sim = this.simDice([N.dice[i0], N.dice[i0 + 1]], { x: v.x, y: Math.max(v.y, b.y + 0.12), z: v.z }, { x0, x1, z0, z1, y: b.y + 0.0012 }, (x0 + x1) / 2, (z0 + z1) / 2);
    for (let k = 0; k < 2; k++) { const d = N.dice[i0 + k]; d.frames = sim[k].frames; d.n = sim[k].n; d.pt = 0; d.hits = sim[k].hits; d.hi = 0; d.m.visible = true;
      if (force) this.relabel(d, sim[k].up, force[k]); d.val = d.vals[sim[k].up]; }
  },
  simDice(dice, from, B, tx, tz) {
    const T = this.H.T, s = 0.013, invI = 6 / Math.pow(2 * s, 2), g = -9.8, e = 0.32, mu = 0.45, dts = 1 / 480, out = [];
    const st = dice.map((d, k) => {
      const ax = tx + (k ? 0.04 : -0.04) + (Math.random() - 0.5) * 0.06, az = tz + (Math.random() - 0.5) * 0.1, ft = 0.32 + Math.random() * 0.06;
      const p = new T.Vector3(from.x + (k ? 0.015 : -0.015), from.y, from.z + (k ? 0.01 : -0.01)), vel = new T.Vector3((ax - p.x) / ft, ((B.y + 0.05) - p.y - 0.5 * g * ft * ft) / ft, (az - p.z) / ft);
      const q = new T.Quaternion().setFromEuler(new T.Euler(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28)), w = new T.Vector3((Math.random() - 0.5) * 50, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 50);
      return { p, v: vel, q, w, rest: 0, done: false, frames: new Float32Array(240 * 7), n: 0, hits: [] };
    });
    const C8 = []; for (let i = 0; i < 8; i++) C8.push(new T.Vector3(i & 1 ? s : -s, i & 2 ? s : -s, i & 4 ? s : -s));
    const c = new T.Vector3(), r = new T.Vector3(), vp = new T.Vector3(), tmp = new T.Vector3(), n = new T.Vector3(), tq = new T.Quaternion(), tan = new T.Vector3();
    const contact = (S, nx, ny, nz, depth, cx, cy, cz, frame) => {
      n.set(nx, ny, nz); r.set(cx - S.p.x, cy - S.p.y, cz - S.p.z); vp.copy(S.w).cross(r).add(S.v); const vn = vp.dot(n);
      if (vn < 0) {
        tmp.copy(r).cross(n); const j = -(1 + (Math.abs(vn) < 0.15 ? 0 : e)) * vn / (1 + invI * tmp.lengthSq());
        S.v.addScaledVector(n, j); S.w.addScaledVector(tmp, j * invI);
        tan.copy(vp).addScaledVector(n, -vn); const tl = tan.length();
        if (tl > 1e-5) { tan.divideScalar(tl); tmp.copy(r).cross(tan); const jt = Math.max(-mu * j, -tl / (1 + invI * tmp.lengthSq())); S.v.addScaledVector(tan, jt); S.w.addScaledVector(tmp, jt * invI); }
        if (-vn > 0.35 && (!S.hits.length || frame - S.hits[S.hits.length - 1] > 4)) S.hits.push(frame);
      }
      S.p.addScaledVector(n, depth * 0.6);
    };
    for (let step = 0, fr = 0; step < 480 * 3.2 && st.some(S => !S.done); step++) {
      for (const S of st) {
        if (S.done) continue;
        S.v.y += g * dts; S.p.addScaledVector(S.v, dts);
        tq.set(S.w.x * dts * 0.5, S.w.y * dts * 0.5, S.w.z * dts * 0.5, 0).multiply(S.q); S.q.x += tq.x; S.q.y += tq.y; S.q.z += tq.z; S.q.w += tq.w; S.q.normalize();
        let low = 9;
        for (const k of C8) { c.copy(k).applyQuaternion(S.q).add(S.p); low = Math.min(low, c.y - B.y);
          if (c.y < B.y) contact(S, 0, 1, 0, B.y - c.y, c.x, c.y, c.z, fr);
          if (c.x < B.x0) contact(S, 1, 0, 0, B.x0 - c.x, c.x, c.y, c.z, fr); if (c.x > B.x1) contact(S, -1, 0, 0, c.x - B.x1, c.x, c.y, c.z, fr);
          if (c.z < B.z0 && c.y < B.y + 0.04) contact(S, 0, 0, 1, B.z0 - c.z, c.x, c.y, c.z, fr); if (c.z > B.z1 && c.y < B.y + 0.04) contact(S, 0, 0, -1, c.z - B.z1, c.x, c.y, c.z, fr); }
        if (low < 0.004) { S.v.multiplyScalar(1 - dts * 2.2); S.w.multiplyScalar(1 - dts * 3.5); }
        if (S.v.length() < 0.02 && S.w.length() < 0.6 && low < 0.003) { S.rest += dts; if (S.rest > 0.18) S.done = true; } else S.rest = 0;
      }
      // the two dice knock each other (spheres)
      const a = st[0], b2 = st[1]; if (a && b2) { tmp.copy(b2.p).sub(a.p); const d = tmp.length(), rr = s * 2.2; if (d < rr && d > 1e-6) { tmp.divideScalar(d); const push = (rr - d) / 2; a.p.addScaledVector(tmp, -push); b2.p.addScaledVector(tmp, push); const rv = vp.copy(b2.v).sub(a.v).dot(tmp); if (rv < 0) { a.v.addScaledVector(tmp, rv * 0.8); b2.v.addScaledVector(tmp, -rv * 0.8); } } }
      if (step % 8 === 0) { for (const S of st) { if (S.n >= 240) continue; const o = S.n * 7; S.frames[o] = S.p.x; S.frames[o + 1] = S.p.y; S.frames[o + 2] = S.p.z; S.frames[o + 3] = S.q.x; S.frames[o + 4] = S.q.y; S.frames[o + 5] = S.q.z; S.frames[o + 6] = S.q.w; S.n++; } fr++; }
    }
    // settle: snap the face that points up exactly up, keep the yaw; rest on the board
    const NRM = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (const S of st) {
      let up = 2, best = -2; NRM.forEach((nn, i) => { tmp.set(nn[0], nn[1], nn[2]).applyQuaternion(S.q); if (tmp.y > best) { best = tmp.y; up = i; } });
      tmp.set(NRM[up][0], NRM[up][1], NRM[up][2]).applyQuaternion(S.q); tq.setFromUnitVectors(tmp, n.set(0, 1, 0)); const qf = tq.multiply(S.q).clone();
      const pf = { x: HX.clamp(S.p.x, B.x0 + s, B.x1 - s), y: B.y + s, z: HX.clamp(S.p.z, B.z0 + s, B.z1 - s) }, q0 = S.q.clone();
      for (let i = 1; i <= 8 && S.n < 240; i++) { const u = i / 8, qq = q0.clone().slerp(qf, u), o = S.n * 7; S.frames[o] = HX.lerp(S.p.x, pf.x, u); S.frames[o + 1] = HX.lerp(S.p.y, pf.y, u); S.frames[o + 2] = HX.lerp(S.p.z, pf.z, u); S.frames[o + 3] = qq.x; S.frames[o + 4] = qq.y; S.frames[o + 5] = qq.z; S.frames[o + 6] = qq.w; S.n++; }
      out.push({ frames: S.frames, n: S.n, up, hits: S.hits });
    }
    return out;
  },
  dicePlay(rdt) {
    for (const d of this.N.dice) {
      if (!d.frames || !d.m.visible) continue;
      d.pt += rdt * (this.T.fast ? 20 : 1); const f = Math.min(d.n - 1, d.pt * 60), i = Math.floor(f), j = Math.min(d.n - 1, i + 1), u = f - i, a = d.frames, o = i * 7, o2 = j * 7;
      d.m.position.set(HX.lerp(a[o], a[o2], u), HX.lerp(a[o + 1], a[o2 + 1], u), HX.lerp(a[o + 2], a[o2 + 2], u));
      this._q.set(a[o + 3], a[o + 4], a[o + 5], a[o + 6]); d.m.quaternion.copy(this._q); if (u > 0) { this._q.set(a[o2 + 3], a[o2 + 4], a[o2 + 5], a[o2 + 6]); d.m.quaternion.slerp(this._q, u); }
      while (d.hi < d.hits.length && d.hits[d.hi] <= f) { d.hi++; this.sfx('checker', 'pop', { vol: 0.25 }); }
    }
  },
  diceDone(i0) { const N = this.N; return [N.dice[i0], N.dice[i0 + 1]].every(d => d.frames && d.pt * 60 >= d.n - 1); },
  diceVals(i0) { const N = this.N; return [N.dice[i0].val, N.dice[i0 + 1].val]; },
  hideDice() { for (const d of this.N.dice) { d.m.visible = false; d.frames = null; } },
  // test helpers
  warp(id, x, z, h) { const m = this.member(id); if (!m) return false; m.x = x; m.z = z; if (h !== undefined) m.h = h; m.walk = null; m.vx = m.vz = 0; if (m === this.cur()) { this.fp = null; this.cp = null; } return true; },
  drink(id) { const m = id ? this.member(id) : this.cur(); if (!m) return null; const k = this.drinkKind(m); this.drank(m, k); m.buzz += m.pend; m.pend = 0; return k; },

  /* ======================================================================= HUD: crew strip, subtitles with portraits, choices, the duel */
  ui() {
    if (!document.getElementById('br-style')) { const st = document.createElement('style'); st.id = 'br-style'; st.textContent = this.CSS + this.dieCss(); document.head.appendChild(st); }
    const root = document.createElement('div'); root.id = 'br-ui';
    const crew = this.keyIds().map((id, k) => { const m = this.member(id); if (!m) return ''; const f = this.FACES[m.id], fx = f[2] > 1 ? f[1] / (f[2] - 1) * 100 : 0; // in key order, labelled with the key
      return `<div class="br-m" data-id="${m.id}" style="--ac:${m.acc};--img:url(assets/${f[0]}.jpg);--fx:${fx}%;--fs:${f[2] * 100}%"><i></i><div><b>${this.nameOf(m.id)}</b><small></small><em><u></u></em></div><kbd>${k + 1}</kbd></div>`; }).join('');
    const die = '<span class="br-die" data-v="0">' + '<i></i>'.repeat(9) + '</span>';
    const side = (cls, id) => { const f = this.FACES[id] || this.FACES.nehorai, fx = f[2] > 1 ? f[1] / (f[2] - 1) * 100 : 0; return `<div class="br-side ${cls}"><i class="pf" style="--img:url(assets/${f[0]}.jpg);--fx:${fx}%;--fs:${f[2] * 100}%;--ac:${this.ACC[id]}"></i><b></b><div class="dd">${die}${die}</div><em>–</em><u class="w"><s></s><s></s><s></s></u></div>`; };
    root.innerHTML = `<div class="br-tap"></div><div class="br-crew">${crew}</div><div class="br-sub"><i class="pf"></i><div><b></b><span></span></div></div>
      <div class="br-choice"><button data-c="0"><kbd>E</kbd><span></span></button><button data-c="1"><kbd>Q</kbd><span></span></button></div>
      <div class="br-duel"><div class="br-dh"></div><div class="br-row">${side('you', this.curId || 'ido')}<div class="vs">VS</div>${side('him', 'nehorai')}</div><div class="br-msg"></div><button class="br-roll"></button></div>
      <button class="br-skip"></button>`;
    root.insertAdjacentHTML('afterbegin', '<div class="br-vig"></div>');
    const host = HHud.el || this.H.stage; host.insertBefore(root, host.firstChild);
    const q = s => root.querySelector(s);
    this.$ = { root, crew: q('.br-crew'), sub: q('.br-sub'), subP: q('.br-sub .pf'), subN: q('.br-sub b'), subT: q('.br-sub span'), choice: q('.br-choice'), duel: q('.br-duel'), dh: q('.br-dh'), msg: q('.br-msg'), roll: q('.br-roll'), skip: q('.br-skip'), tap: q('.br-tap'),
      you: q('.br-side.you'), him: q('.br-side.him'), vig: q('.br-vig') };
    this.$.skip.textContent = t('br_skip'); if (!Input.touchMode) this.$.skip.insertAdjacentHTML('beforeend', '<kbd>Space</kbd>'); this.$.skip.hidden = true; this.$.roll.textContent = t('br_roll');
    this.$.crew.querySelectorAll('.br-m').forEach(el => el.addEventListener('pointerdown', e => { e.stopPropagation(); this.setActive(el.dataset.id, true); }));
    this.$.skip.addEventListener('pointerdown', e => { e.stopPropagation(); this._skipReq = true; });
    this.$.roll.addEventListener('pointerdown', e => { e.stopPropagation(); this._roll = true; });
    this.$.tap.addEventListener('pointerdown', e => { e.stopPropagation(); this._tap = true; });
    this.$.choice.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', e => { e.stopPropagation(); this._choice = +b.dataset.c; }));
    this._sub = null;
  },
  dieCss() { const P = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }; let s = ''; for (const v in P) s += P[v].map(c => `#br-ui .br-die[data-v="${v}"] i:nth-child(${c})`).join(',') + '{opacity:1}'; return s; },
  objective() {
    const S = this.S; if (!S) return; const any = this.members.some(m => m.shots + m.water > 0);
    if (S.dealt) HHud.setObjective(t('br_title'), [{ t: t('br_o_find'), done: true }, { t: t('br_o_out'), cur: true }]);
    else HHud.setObjective(t('br_title'), [{ t: t('br_o_find') + ' · ' + t('br_o_findSub'), cur: true }, { t: t('br_o_drink'), done: any }]);
  },
  // subtitles: who (crew id / nehorai / dolev / bouncer / bar / ...) in their colour, with a portrait when there is one
  subtitle(who, text, dur) {
    const $ = this.$; if (!$) return;
    if (!who) { $.sub.classList.remove('on'); this._sub = null; return; }
    this._sub = { until: this.S.time + (dur || 2.5) };
    const f = this.FACES[who], ac = this.ACC[who] || '#ffffff';
    $.sub.style.setProperty('--ac', ac); $.subN.textContent = this.nameOf(who); $.subT.textContent = text;
    if (f) { $.subP.style.display = ''; $.subP.style.setProperty('--img', `url(assets/${f[0]}.jpg)`); $.subP.style.setProperty('--fx', (f[2] > 1 ? f[1] / (f[2] - 1) * 100 : 0) + '%'); $.subP.style.setProperty('--fs', f[2] * 100 + '%'); }
    else $.subP.style.display = 'none';
    $.sub.classList.remove('on'); void $.sub.offsetWidth; $.sub.classList.add('on');
  },
  sayNow(who, key, dur) { const s = t(key); this.subtitle(who, s, dur || Math.max(1.6, 1.2 + s.length * 0.05)); },
  say(who, key, delay) { const q = this.S.msg; if (q.length > 4 || q.some(m => m.key === key)) return; q.push({ who, key, d: delay || 0.3 }); },
  showChoice(keys) { const $ = this.$; if (!$) return; const bs = $.choice.querySelectorAll('button'); keys.forEach((k, i) => { bs[i].querySelector('span').textContent = t(k); bs[i].querySelector('kbd').style.display = Input.touchMode ? 'none' : ''; }); $.choice.classList.add('on'); this._choice = -1; },
  hideChoice() { if (this.$) this.$.choice.classList.remove('on'); },
  duelUi(on) { if (!this.$) return; this.$.duel.classList.toggle('on', !!on); if (on) { this.$.you.querySelector('b').textContent = this.nameOf(this.curId); this.$.him.querySelector('b').textContent = this.nameOf('nehorai'); const f = this.FACES[this.curId], pf = this.$.you.querySelector('.pf'); pf.style.setProperty('--img', `url(assets/${f[0]}.jpg)`); pf.style.setProperty('--fx', (f[1] / (f[2] - 1) * 100) + '%'); pf.style.setProperty('--fs', f[2] * 100 + '%'); pf.style.setProperty('--ac', this.ACC[this.curId]); this._dk = ''; } },
  duelUiUpdate() {
    const D = this.duel, $ = this.$; if (!D || !$) return;
    const key = [D.st, D.round, D.w.join(), (D.you || []).join(), (D.him || []).join()].join('|'); if (key === this._dk) return; this._dk = key;
    $.dh.textContent = t('br_round', { n: Math.min(3, D.round) });
    const set = (el, v, wins, cls) => { const ds = el.querySelectorAll('.br-die'); ds.forEach((d, i) => { const nv = v ? String(v[i]) : '0'; if (d.dataset.v !== nv) { d.dataset.v = nv; d.classList.remove('pop'); void d.offsetWidth; if (v) d.classList.add('pop'); } }); el.querySelector('em').textContent = v ? (this.score(v) === 100 ? t('br_sb') : String(this.score(v))) : '–'; el.querySelectorAll('.w s').forEach((s, i) => s.classList.toggle('on', i < wins)); el.classList.toggle('turn', cls); };
    set($.you, D.st === 'ready' || D.st === 'you' ? null : D.you, D.w[0], D.st === 'ready' || D.st === 'you');
    set($.him, D.st === 'result' || D.st === 'done' ? D.him : null, D.w[1], D.st === 'him');
    $.roll.classList.toggle('on', D.st === 'ready'); $.roll.textContent = t('br_roll') + (Input.touchMode ? '' : '  [E]');
    $.msg.textContent = D.st === 'result' ? D.msg : D.st === 'ready' ? t('br_rollYou') : D.st === 'him' ? t('br_rollHim') : '';
  },
  hud(rdt) {
    const $ = this.$, S = this.S; if (!$) return;
    // the subtitle queue (lines said in free play wait their turn)
    if (this._sub && S.time > this._sub.until) { this._sub = null; $.sub.classList.remove('on'); }
    if (!this._sub && S.msg.length && this.phase !== 'seat') { const m = S.msg[0]; m.d -= rdt; if (m.d <= 0) { S.msg.shift(); this.sayNow(m.who, m.key); } }
    $.tap.classList.toggle('on', this.phase === 'seat');
    { const A0 = this.cur(), bz = A0 && this.phase !== 'walkin' ? HX.clamp(A0.buzz, 0, 1) : 0; this._burn = Math.max(0, (this._burn || 0) - rdt * 0.45); const o = Math.max(this._burn * this._burn * 0.62, (bz - 0.15) * 0.4);
      if (Math.abs(o - (this._vigO || 0)) > 0.01) { this._vigO = o; $.vig.style.opacity = Math.max(0, o).toFixed(3); } }
    this._hudT = (this._hudT || 0) - rdt; if (this._hudT > 0) return; this._hudT = 1 / 15;
    const A = this.cur(), free = this.phase === 'play' || this.phase === 'out';
    if (HHud.$ && HHud.$.obj) { const v = this.phase === 'seat' ? 'hidden' : ''; if (HHud.$.obj.style.visibility !== v) HHud.$.obj.style.visibility = v; } // the duel panel / the choice own the top
    { let lift = ''; const pr = HHud.$ && HHud.$.prompt; // a line said in free play sits above the action prompt (and the touch look-stick), never on it
      if (free && this._sub) { const rr = $.root.getBoundingClientRect(), sk = rr.height / Math.max(1, $.root.offsetHeight) || 1; let b = 0;
        if (pr && !pr.hidden) { const r = pr.getBoundingClientRect(); if (r.height) b = (rr.bottom - r.top) / sk + 10; }
        if (Input.touchMode) b = Math.max(b, 142); if (b) lift = Math.round(b) + 'px'; }
      if ($.sub.style.bottom !== lift) $.sub.style.bottom = lift; }
    $.crew.classList.toggle('hide', this.phase === 'walkin' || this.phase === 'seat');
    $.crew.querySelectorAll('.br-m').forEach(el => { const m = this.member(el.dataset.id); if (!m) return; el.classList.toggle('cur', m === A);
      el.querySelector('em u').style.width = Math.round(HX.clamp(m.buzz, 0, 1) * 100) + '%'; const sm = el.querySelector('small'), s = (m.shots ? '🥃×' + m.shots : '') + (m.water ? (m.shots ? ' · ' : '') + '💧×' + m.water : ''); if (sm.textContent !== s) sm.textContent = s; });
  },
  touchButtons() {
    if (this.phase !== 'play' && this.phase !== 'out') return [];
    const B = Input.BTN, a = this.S.act; if (!B || !B.special) return [];
    return [{ x: B.special.x, y: B.special.y, r: B.r, label: a ? this.ICON[a.kind] || '✋' : '✋', col: '#ffd23f', on: !!a }];
  },
  CSS: `
  #br-ui { position:absolute; inset:0; pointer-events:none; font-family: var(--body, system-ui); color:#fff; }
  #br-ui .br-vig { position:absolute; inset:0; pointer-events:none; opacity:0; background: radial-gradient(ellipse 75% 70% at 50% 48%, rgba(0,0,0,0) 52%, rgba(110,28,8,.42) 80%, rgba(50,8,2,.78) 100%); }
  #br-ui .br-tap { position:absolute; inset:0; display:none; pointer-events:auto; }
  #br-ui .br-tap.on { display:block; }
  #br-ui .br-crew { position:absolute; right:18px; top:250px; display:flex; flex-direction:column; gap:7px; transform: scale(var(--u,1)); transform-origin: top right; transition: opacity .3s; }
  #br-ui .br-crew.hide { opacity:0; pointer-events:none; }
  #hhud.touch #br-ui .br-crew { top:228px; } /* clear of the move stick */
  [dir="rtl"] #br-ui .br-crew { right:auto; left:18px; transform-origin: top left; }
  #br-ui .br-m { pointer-events:auto; display:flex; align-items:center; gap:9px; padding:5px 12px 5px 5px; border-radius:999px; background: rgba(14,8,18,.72); border:1px solid rgba(255,255,255,.1); cursor:pointer; min-width:150px; }
  [dir="rtl"] #br-ui .br-m { padding:5px 5px 5px 12px; }
  #br-ui .br-m.cur { border-color: var(--ac); box-shadow: 0 0 0 1px var(--ac), 0 0 16px color-mix(in srgb, var(--ac) 45%, transparent); background: rgba(24,12,30,.88); }
  #br-ui .br-m i, #br-ui .pf { width:36px; height:36px; border-radius:50%; flex:none; background: #223 var(--img) var(--fx,0%) 0% / var(--fs,300%) 100% no-repeat; box-shadow: 0 0 0 2px var(--ac); display:block; }
  #br-ui .br-m div { flex:1; min-width:0; }
  #br-ui .br-m b { display:block; font: 800 15px/1.1 var(--body, system-ui); }
  #br-ui .br-m small { display:block; font: 600 11px/1.3 var(--body, system-ui); color: rgba(255,225,200,.85); white-space:nowrap; min-height:12px; }
  #br-ui .br-m em { display:block; height:4px; margin-top:3px; border-radius:2px; background: rgba(255,255,255,.12); overflow:hidden; }
  #br-ui .br-m em u { display:block; height:100%; width:0; background: linear-gradient(90deg, #ffd23f, #ff7a3a, #ff3a8a); transition: width .4s; }
  #br-ui .br-m kbd { font: 700 11px/1 monospace; color: rgba(255,255,255,.5); }
  #hhud.touch ~ * #br-ui .br-m kbd, .touch #br-ui .br-m kbd { display:none; }
  #br-ui .br-sub { position:absolute; left:50%; bottom:118px; transform: translateX(-50%) translateY(8px); max-width:72%; display:flex; align-items:center; gap:12px; padding:10px 18px 10px 10px; border-radius:16px;
    background: linear-gradient(90deg, rgba(10,6,14,.82), rgba(10,6,14,.62)); border:1px solid color-mix(in srgb, var(--ac,#fff) 35%, transparent); opacity:0; transition: opacity .2s, transform .2s; }
  [dir="rtl"] #br-ui .br-sub { padding:10px 10px 10px 18px; }
  #br-ui .br-sub.on { opacity:1; transform: translateX(-50%); }
  #br-ui .br-sub .pf { width:52px; height:52px; box-shadow: 0 0 0 2px var(--ac,#fff); }
  #br-ui .br-sub b { display:block; font: 900 14px/1.1 var(--body, system-ui); color: var(--ac,#fff); letter-spacing:.5px; margin-bottom:3px; }
  #br-ui .br-sub span { display:block; font: 600 20px/1.35 var(--body, system-ui); text-shadow: 0 2px 4px #000; }
  #br-ui .br-choice { position:absolute; left:50%; bottom:200px; transform: translateX(-50%) scale(var(--u,1)); display:none; gap:14px; pointer-events:auto; }
  #br-ui .br-choice.on { display:flex; }
  #br-ui .br-choice button { font: 800 19px/1 var(--body, system-ui); color:#fff; padding:14px 22px; border-radius:14px; border:2px solid rgba(255,255,255,.35); background: rgba(20,10,26,.85); cursor:pointer; display:flex; gap:10px; align-items:center; }
  #br-ui .br-choice button:first-child { border-color:#ffd23f; box-shadow: 0 0 18px rgba(255,210,63,.35); }
  #br-ui .br-choice kbd { font: 700 12px/1 monospace; padding:3px 6px; border-radius:5px; background: rgba(255,255,255,.15); }
  #br-ui .br-duel { position:absolute; left:50%; top:16px; transform: translateX(-50%) scale(var(--u,1)); transform-origin: top center; display:none; flex-direction:column; align-items:center; gap:8px; padding:12px 18px; border-radius:18px;
    background: radial-gradient(120% 140% at 50% 0%, rgba(60,30,14,.92), rgba(12,8,10,.9)); border:1px solid rgba(255,200,120,.3); box-shadow: 0 8px 30px rgba(0,0,0,.5); pointer-events:auto; direction:ltr; }
  #br-ui .br-duel.on { display:flex; }
  #br-ui .br-dh { font: 900 13px/1 var(--body, system-ui); letter-spacing:3px; color:#ffcf8a; }
  #br-ui .br-row { display:flex; align-items:center; gap:16px; }
  #br-ui .vs { font: 400 26px/1 'Bebas Neue', Impact, sans-serif; color: rgba(255,255,255,.45); }
  #br-ui .br-side { display:flex; flex-direction:column; align-items:center; gap:5px; min-width:150px; padding:8px 10px; border-radius:12px; border:1px solid transparent; transition: border-color .2s, background .2s; }
  #br-ui .br-side.turn { border-color: rgba(255,210,63,.6); background: rgba(255,210,63,.07); }
  #br-ui .br-side .pf { width:42px; height:42px; }
  #br-ui .br-side b { font: 800 14px/1 var(--body, system-ui); }
  #br-ui .br-side .dd { display:flex; gap:8px; }
  #br-ui .br-side em { font: 400 28px/1 'Bebas Neue', Impact, sans-serif; color:#ffd23f; font-style:normal; min-height:28px; }
  #br-ui .br-side .w { display:flex; gap:5px; text-decoration:none; } #br-ui .br-side .w s { width:10px; height:10px; border-radius:50%; background: rgba(255,255,255,.15); text-decoration:none; }
  #br-ui .br-side .w s.on { background:#7dffb0; box-shadow: 0 0 8px #7dffb0; }
  #br-ui .br-die { width:46px; height:46px; border-radius:9px; background: linear-gradient(145deg, #fffaf0, #d9d1c0); box-shadow: inset 0 -3px 0 rgba(0,0,0,.18), 0 3px 8px rgba(0,0,0,.4); display:grid; grid-template-columns: repeat(3,1fr); grid-template-rows: repeat(3,1fr); padding:6px; box-sizing:border-box; }
  #br-ui .br-side.him .br-die { background: linear-gradient(145deg, #e0303a, #9a0e18); }
  #br-ui .br-die i { width:9px; height:9px; border-radius:50%; background:#151515; justify-self:center; align-self:center; opacity:0; }
  #br-ui .br-side.him .br-die i { background:#fff; }
  #br-ui .br-die[data-v="0"] { opacity:.25; }
  #br-ui .br-die.pop { animation: br-pop .45s cubic-bezier(.2,1.6,.4,1); }
  @keyframes br-pop { 0% { transform: scale(.3) rotate(-40deg); } 100% { transform: scale(1) rotate(0); } }
  #br-ui .br-msg { font: 800 16px/1.2 var(--body, system-ui); color:#ffe8c0; min-height:19px; }
  #br-ui .br-roll { display:none; font: 900 20px/1 var(--body, system-ui); letter-spacing:1px; color:#1a0f05; padding:12px 26px; border-radius:999px; border:0; background: linear-gradient(180deg, #ffe27a, #ffb52a); box-shadow: 0 0 22px rgba(255,190,60,.55); cursor:pointer; animation: br-pulse 1.1s ease-in-out infinite; }
  #br-ui .br-roll.on { display:block; }
  @keyframes br-pulse { 50% { transform: scale(1.06); } }
  #br-ui .br-skip { position:absolute; right:24px; bottom:28px; pointer-events:auto; font: 800 15px/1 var(--body, system-ui); color:#fff; padding:10px 18px; border-radius:999px; border:1px solid rgba(255,255,255,.4); background: rgba(10,6,14,.6); cursor:pointer; }
  [dir="rtl"] #br-ui .br-skip { right:auto; left:24px; }
  #br-ui .br-skip kbd { font: 700 11px/1 monospace; margin-inline-start:9px; padding:2px 6px; border-radius:5px; background: rgba(255,255,255,.16); vertical-align:2px; }
  #hhud.touch #br-ui .br-skip { font-size:20px; padding:14px 28px; bottom:20px; }
  /* phones: the duel is a slim strip along the top, so the board, the dice and the throwing hands stay in view */
  #stage.compact #br-ui .br-duel { top:6px; flex-direction:row; flex-wrap:wrap; justify-content:center; align-items:center; gap:4px 12px; padding:6px 12px; border-radius:14px; max-width:92%; }
  #stage.compact #br-ui .br-dh { width:100%; text-align:center; font-size:11px; letter-spacing:2px; }
  #stage.compact #br-ui .br-row { gap:8px; }
  #stage.compact #br-ui .br-side { flex-direction:row; min-width:0; gap:6px; padding:3px 6px; }
  #stage.compact #br-ui .br-side .pf { width:28px; height:28px; }
  #stage.compact #br-ui .br-side b { display:none; }
  #stage.compact #br-ui .br-side .dd { gap:4px; }
  #stage.compact #br-ui .br-die { width:28px; height:28px; padding:4px; border-radius:6px; }
  #stage.compact #br-ui .br-die i { width:6px; height:6px; }
  #stage.compact #br-ui .br-side em { font-size:22px; min-height:22px; min-width:26px; text-align:center; }
  #stage.compact #br-ui .br-side .w { flex-direction:column; gap:3px; } #stage.compact #br-ui .br-side .w s { width:7px; height:7px; }
  #stage.compact #br-ui .vs { font-size:18px; }
  #stage.compact #br-ui .br-msg { font-size:13px; min-height:15px; }
  #stage.compact #br-ui .br-roll { font-size:17px; padding:10px 22px; }
  #stage.compact #br-ui .br-sub span { font-size:17px; } #stage.compact #br-ui .br-sub { bottom:150px; max-width:84%; }
  `,
};
window.HBar = HBar;
