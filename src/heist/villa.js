/* Chapter 3, mission 3 "GEFEN": GEFEN'S VILLA (HVilla) — section F of GEFEN_SPEC.md (the jet is air.js, HAir).
   Night on Key Island: a modern cliff-top villa over the sea. The arrival (a crane shot over the motor court), free roam as
   any of the six (switching 1-6 / Tab / the crew strip), small interactions (the bar, the fridge, the glass garage with
   Gefen's other two cars, the fireplace switch, the painting, the look-out over the bay, the cinema door), the crew's idle
   life, and THE PITCH in the home cinema: Gefen's slides on the projector screen (Los Angeles, THE ORCHID, THE GREENHOUSE,
   the Director, the take, the roles with portraits, the flight), two rounds of questions, the reactions and the hands-in vote.
   Everything is invented (the club, the "Director", brands, art). Only the six friends' names are real.

   API
   HVilla.open(H, { members: [{ id, rig }] (yoav hadar ido nehorai dolev gefen; missing ones are built here — Gefen through
                    HModels.person('gefen') = the HD scan when HHD is ready), active = 'gefen', skipArrive = false,
                    ownSwitch = true, onSwitch(id), onDone(result) }) -> true
       onDone(result) is called once after the hands-in, with the villa already closed and the screen black (HHud.fade(1)):
       the story fades back in from whatever it opens next (HAir.open does that itself).
       Builds the villa in its own scene and takes over Heist.interior (state 'interior'); the given rigs are moved in and
       handed back on close (parent, position, rotation, visibility, cast flag), props hidden, pose idle.
       With HReal loaded it switches to the 'interior' preset (+ a room probe and the moon as its one shadow light) and puts
       the previous preset back on close.
   HVilla.setActive(id) -> bool       hand control to that member (refused in the arrival and the pitch)
   HVilla.close() -> result           leave and free everything (also from Heist.stop() via stop(), and by a watchdog if
                                      Heist drops the interior)
   HVilla.result() -> { questions: [ids], vote: bool, time (s), seen: [interaction ids], drinks, done }
   HVilla.phase   'arrive' | 'roam' | 'pitch' | 'vote' | 'done' | 'off'
   Test hooks: HVilla.T = { fast: false (no waits in the scripts), auto: false (the pitch answers itself) },
     skipArrive(), warp(id, x, z, h), pitch() (start it now), act(kind) (run an interaction as the active member),
     shot(name) (a named framing for screenshots), pick(i) (answer the open question). */
(function () {
  'use strict';
  if (typeof I18N === 'undefined') return;
  Object.assign(I18N.he, {
    vl_title: 'הווילה של גפן', vl_sub: 'קי איילנד · 23:40',
    vl_n_yoav: 'יואב', vl_n_hadar: 'הדר', vl_n_ido: 'עידו', vl_n_nehorai: 'נהוראי', vl_n_dolev: 'דולב', vl_n_gefen: 'גפן',
    vl_o_look: 'הסתובבו בווילה', vl_o_lookN: 'גיליתם {n}/{m}', vl_o_cinema: 'גפן מחכה לכם בקולנוע', vl_o_cinemaSub: 'הדלת בקצה הסלון',
    vl_o_pitch: 'המצגת של גפן', vl_o_vote: 'ידיים פנימה',
    vl_p_bar: 'למזוג משהו', vl_p_fridge: 'לפתוח את המקרר', vl_p_cars: 'להסתכל על המכוניות', vl_p_fireOn: 'להדליק את האח', vl_p_fireOff: 'לכבות את האח',
    vl_p_art: 'להסתכל על הציור', vl_p_view: 'להסתכל על המפרץ', vl_p_cinema: 'להיכנס לקולנוע (המצגת)', vl_p_piano: 'לנגן משהו',
    vl_help: 'WASD תנועה · Shift מהר · E פעולה · עכבר מבט · 1–6 / Tab החלפה', vl_helpT: 'שמאל: תנועה · ימין: מבט · צהוב: פעולה',
    vl_helpScene: 'E / רווח / לחיצה — המשך', vl_helpPick: '1 / 2 / 3 — לבחור שאלה', vl_helpVote: 'E — ידיים פנימה', vl_helpVoteT: 'הקישו על המסך — ידיים פנימה',
    vl_skip: 'דלג ⏭', vl_switchNo: 'לא עכשיו', vl_seen: 'גיליתם: {s}',
    vl_s_bar: 'הבר', vl_s_fridge: 'המקרר', vl_s_cars: 'האוסף', vl_s_fire: 'האח', vl_s_art: 'הציור', vl_s_view: 'הנוף', vl_s_piano: 'הפסנתר',
    vl_q_title: 'שאלו את גפן', vl_vote: 'ידיים פנימה!', vl_deal: 'יש עסקה', vl_dealSub: 'לוס אנג׳לס · 02:00',
    // the arrival
    vl_a1: 'ברוכים הבאים אליי. תורידו נעליים… סתם. דולב, אתה כבר יחף, אחלה.',
    vl_a2: 'וואו. זה בית או מלון?', vl_a3: 'זה בית. המלון עוד בבנייה.',
    vl_a4: 'רגע, המוסך מזכוכית?', vl_a5: 'שגם האוטואים יראו את הים. גם להם מגיע.',
    vl_a6: 'גפן, אמרת בטלפון שיש לך "משהו". מה המשהו?', vl_a7: 'תסתובבו, תשתו משהו. עוד כמה דקות — בקולנוע. יש לי מצגת.',
    vl_a8: 'מצגת? באנו לשדוד או להירשם לקורס?',
    // the interactions (per member where it matters)
    vl_bar_yoav: 'מים עם לימון. מישהו צריך להיות צלול בשביל המצגת.', vl_bar_hadar: 'וויסקי בן עשרים וחמש. הוא יותר מבוגר ממני.',
    vl_bar_ido: 'אני נוהג. …רגע, אנחנו בבית. אז וויסקי.', vl_bar_nehorai: 'יש פה ערק? …אין ערק. איזה מין בית זה?',
    vl_bar_dolev: 'אני רק לוקח קרח. חם לי ברגליים.', vl_bar_gefen: 'הבית מזמין. תמיד.',
    vl_fr_1: 'שמפניה, שמפניה, קוויאר… ושקשוקה מאתמול. סוף סוף משהו נורמלי.', vl_fr_2: 'המקרר הזה גדול יותר מהמטבח של אמא שלי.',
    vl_fr_gefen: 'אל תיגעו בסושי. הוא לטיסה.',
    vl_car_1: 'אחי… עוד שני נוקס. אחד לבן, ואחד בצבע של… כסף.', vl_car_2: 'אמרתי לכם — יש לי עוד שניים. את השחור הטבעתי היום בבריכה.',
    vl_car_3: 'אני לא בוכה. נכנס לי משהו לעין.', vl_car_g: 'הלבן לימי ראשון. הכסוף לחתונות.',
    vl_fire_on: 'אח, כשבחוץ עשרים ושמונה מעלות. כי אפשר.', vl_fire_off: 'יותר טוב. הזעתי כמו בחקירה.',
    vl_art_1: 'כמה זה עלה?', vl_art_2: 'יותר מהאוטו.', vl_art_3: 'אני יכול לצייר לך כזה עם הרגל.', vl_art_4: 'דולב, אתה מצייר הכול עם הרגל.',
    vl_view_1: 'כל העיר שם. ומעבר לים, רחוק־רחוק — לוס אנג׳לס.', vl_view_2: 'משם רואים את כל השדרה. איפה שהיה המרדף שלך.', vl_view_3: 'נוף של מיליון דולר. בערך ארבעים מיליון פחות ממה שצריך.',
    vl_piano_1: 'אני יודע לנגן רק "יונתן הקטן".', vl_piano_2: 'זה פסנתר של חצי מיליון. נגן משהו יותר יקר.',
    // idle barks when you walk past
    vl_b_hadar: 'אתם מכירים את ההרגשה שאתם עשירים לרגע? זה ככה. רק בלי הכסף.',
    vl_b_nehorai: 'יש לו מקרר שמדבר. הוא אמר לי שאני מחזיק את הדלת פתוחה יותר מדי.',
    vl_b_ido: 'אל תדברו איתי. אני עם האוטואים.', vl_b_yoav: 'ספרתי את החלונות. שלושים ושניים. מי צריך שלושים ושניים חלונות?',
    vl_b_dolev: 'המים פה חמים. הבריכה מחוממת. גפן, אני גר פה עכשיו.', vl_b_gefen: 'יפה, נכון? בלילה רואים את כל קו החוף.',
    vl_b_cin: 'נו? מתי מתחילים? אני כבר בקולנוע.',
    // the pitch
    vl_p01: 'טוב. שבו. טלפונים על שקט. יואב, גם אתה.', vl_p02: 'אני רושם הערות.',
    vl_p03: 'קוראים לזה "אורכידאה".',
    vl_p04: 'לוס אנג׳לס. חמש־עשרה שעות טיסה. שמש, דקלים, ואנשים שמשלמים מיליון דולר על כלב.', vl_p05: 'אני אוהב כלבים.',
    vl_p06: 'זאת "האורכידאה". מועדון פרטי בגבעות של הוליווד. בלי שלט, בלי אתר. נכנסים רק אם מישהו מכיר אותך.',
    vl_p07: 'ומישהו מכיר אותך?', vl_p08: 'כולם מכירים אותי. ראיתם את החדשות היום.',
    vl_p09: 'ומתחת למועדון — "החממה". כספת. שם הכוכבים שומרים את מה שרשויות המס לא אמורות לראות.',
    vl_p10: 'כספת? עכשיו אתה מדבר בשפה שלי.',
    vl_q1a: 'איך נכנסים לשם בכלל?', vl_q1b: 'של מי המקום הזה?', vl_q1c: 'יש שם בריכה?',
    vl_r1a1: 'דרך הדלת הראשית. עם חיוך. את השאר אני מסביר במטוס.', vl_r1a2: 'אני אוהב תוכניות שמתחילות בחיוך.',
    vl_r1b1: 'מפיק. אף אחד לא יודע איך קוראים לו. קוראים לו "הבמאי".', vl_r1b2: 'אה. זה בכלל לא מפחיד.',
    vl_r1c1: 'בלוס אנג׳לס תמיד יש בריכה.', vl_r1c2: 'אני בפנים.', vl_r1c3: 'עוד לא שמעת כלום ואתה כבר בפנים.',
    vl_p11: 'הבמאי. אף אחד לא ראה אותו. אפילו לא בתמונה. הוא אוהב שקט, סרטים ישנים, וכסף של אחרים.',
    vl_p12: 'ומה שיש בחממה…', vl_p13: 'ארבעים מיליון דולר.',
    vl_p14: 'כמה אפסים זה?', vl_p15: 'שבעה.', vl_p16: 'פיוווו…',
    vl_q2a: 'איך מתחלקים?', vl_q2b: 'ומה אם משהו משתבש?', vl_q2c: 'יש אוכל בטיסה?',
    vl_r2a1: 'שווה בשווה. שישה חלקים. אני לא סמי קריפטו.', vl_r2a2: 'אני כבר אוהב את התוכנית הזאת.',
    vl_r2b1: 'אז יש תוכנית ב׳. ואם גם היא משתבשת — יש לי עוד שני אוטואים.', vl_r2b2: 'זה… לא עונה על השאלה.',
    vl_r2c1: 'שמפניה, סושי וקוויאר.', vl_r2c2: 'ושקשוקה?', vl_r2c3: 'אני אבקש מהדיילת.',
    vl_p17: 'כל אחד והתפקיד שלו. יואב — התוכנית. הדר — השרירים. עידו — ההגה. נהוראי — הכספת. דולב — בפנים, כמלצר.',
    vl_p18: 'למה אני מלצר?', vl_p19: 'כי רק אתה נראה רגוע גם יחף. ואני — אני חבר במועדון.',
    vl_p20: 'מטוס פרטי ממריא הלילה בשתיים. ארבע־איקס־ג׳י־אי־אף. שלי.', vl_p21: 'יש לך מטוס?!',
    vl_p22: 'מה, לטוס במסחרי? עם כל המשטרה הזאת?',
    vl_p23: 'אז? מי בפנים?',
    vl_v_yoav: 'בפנים.', vl_v_hadar: 'בפנים. ברור.', vl_v_ido: 'אני נוהג.', vl_v_nehorai: 'בשביל הכספת.', vl_v_dolev: 'בשביל הבריכה.',
    vl_v_gefen: 'שלוש, ארבע —', vl_v_all: 'לוס אנג׳לס!',
    // slides
    vl_sl_proj: 'פרויקט', vl_sl_orchid: 'אורכידאה', vl_sl_conf: 'סודי · לעיני הצוות בלבד',
    vl_sl_la: 'לוס אנג׳לס', vl_sl_laSub: '15 שעות טיסה · 12,000 ק״מ',
    vl_sl_club: 'האורכידאה', vl_sl_clubSub: 'מועדון חברים פרטי · גבעות הוליווד', vl_sl_club2: 'בלי שלט · בלי אתר · רק בהזמנה',
    vl_sl_gh: 'החממה', vl_sl_ghSub: 'הכספת מתחת למועדון', vl_sl_gh2: 'מה שהכוכבים לא מראים לרשויות המס',
    vl_sl_dir: 'הבמאי', vl_sl_dirSub: 'הבעלים. מפיק. אין שם. אין תמונה.',
    vl_sl_take: 'השלל', vl_sl_takeSub: 'הערכה שמרנית',
    vl_sl_crew: 'הצוות', vl_r_gefen: 'הפנים · חבר מועדון', vl_r_yoav: 'התוכנית', vl_r_hadar: 'השרירים', vl_r_ido: 'ההגה', vl_r_nehorai: 'הכספת', vl_r_dolev: 'בפנים · מלצר',
    vl_sl_fly: 'הטיסה', vl_sl_flySub: 'הלילה · 02:00 · מסלול 3', vl_sl_in: 'בפנים?',
  });
  Object.assign(I18N.en, {
    vl_title: "GEFEN'S VILLA", vl_sub: 'Key Island · 23:40',
    vl_n_yoav: 'Yoav', vl_n_hadar: 'Hadar', vl_n_ido: 'Ido', vl_n_nehorai: 'Nehorai', vl_n_dolev: 'Dolev', vl_n_gefen: 'Gefen',
    vl_o_look: 'Look around the villa', vl_o_lookN: 'Found {n}/{m}', vl_o_cinema: 'Gefen is waiting in the cinema', vl_o_cinemaSub: 'The door at the end of the living room',
    vl_o_pitch: "Gefen's pitch", vl_o_vote: 'Hands in',
    vl_p_bar: 'Pour a drink', vl_p_fridge: 'Open the fridge', vl_p_cars: 'Check out the cars', vl_p_fireOn: 'Light the fireplace', vl_p_fireOff: 'Put the fire out',
    vl_p_art: 'Look at the painting', vl_p_view: 'Look across the bay', vl_p_cinema: 'Go into the cinema (the pitch)', vl_p_piano: 'Play something',
    vl_help: 'WASD move · Shift faster · E action · mouse look · 1–6 / Tab switch', vl_helpT: 'Left: move · right: look · yellow: action',
    vl_helpScene: 'E / Space / tap — next', vl_helpPick: '1 / 2 / 3 — pick a question', vl_helpVote: 'E — hands in', vl_helpVoteT: 'Tap the screen — hands in',
    vl_skip: 'Skip ⏭', vl_switchNo: 'Not now', vl_seen: 'Found: {s}',
    vl_s_bar: 'the bar', vl_s_fridge: 'the fridge', vl_s_cars: 'the collection', vl_s_fire: 'the fireplace', vl_s_art: 'the painting', vl_s_view: 'the view', vl_s_piano: 'the piano',
    vl_q_title: 'Ask Gefen', vl_vote: 'HANDS IN!', vl_deal: "IT'S A DEAL", vl_dealSub: 'Los Angeles · 02:00',
    vl_a1: "Welcome to my place. Shoes off… kidding. Dolev, you're already barefoot, great.",
    vl_a2: 'Whoa. Is this a house or a hotel?', vl_a3: "It's a house. The hotel's still being built.",
    vl_a4: 'Wait, the garage is glass?', vl_a5: 'So the cars can see the sea too. They deserve it.',
    vl_a6: 'Gefen, on the phone you said you had "something". What something?', vl_a7: 'Look around, grab a drink. In a few minutes — the cinema. I made slides.',
    vl_a8: 'Slides? Did we come to rob something or sign up for a course?',
    vl_bar_yoav: 'Water with lemon. Someone has to be sober for the slides.', vl_bar_hadar: "Twenty-five-year-old whisky. It's older than me.",
    vl_bar_ido: "I'm driving. …wait, we're home. Whisky, then.", vl_bar_nehorai: 'Any arak? …No arak. What kind of house is this?',
    vl_bar_dolev: "Just the ice. My feet are hot.", vl_bar_gefen: 'The house is buying. Always.',
    vl_fr_1: "Champagne, champagne, caviar… and yesterday's shakshuka. Finally something normal.", vl_fr_2: "This fridge is bigger than my mom's kitchen.",
    vl_fr_gefen: "Don't touch the sushi. It's for the flight.",
    vl_car_1: 'Bro… two more NOXes. A white one, and one the colour of… money.', vl_car_2: 'Told you — I have two more. The black one I drowned in a pool today.',
    vl_car_3: "I'm not crying. Something got in my eye.", vl_car_g: 'The white one is for Sundays. The silver one for weddings.',
    vl_fire_on: "A fireplace, when it's twenty-eight degrees out. Because we can.", vl_fire_off: 'Better. I was sweating like in an interrogation.',
    vl_art_1: 'How much was that?', vl_art_2: 'More than the car.', vl_art_3: 'I could paint you one with my foot.', vl_art_4: 'Dolev, you do everything with your feet.',
    vl_view_1: "The whole city's over there. And across the ocean, far, far away — Los Angeles.", vl_view_2: 'You can see the whole boulevard from here. Where your chase was.', vl_view_3: 'A million-dollar view. About forty million short of what we need.',
    vl_piano_1: 'I only know "Twinkle Twinkle".', vl_piano_2: "That's a half-million-dollar piano. Play something more expensive.",
    vl_b_hadar: "You know that feeling when you're rich for a moment? It's like this. Minus the money.",
    vl_b_nehorai: 'His fridge talks. It told me I keep the door open too long.',
    vl_b_ido: "Don't talk to me. I'm with the cars.", vl_b_yoav: 'I counted the windows. Thirty-two. Who needs thirty-two windows?',
    vl_b_dolev: "The water's warm. The pool is heated. Gefen, I live here now.", vl_b_gefen: 'Nice, right? At night you see the whole coastline.',
    vl_b_cin: "So? When do we start? I'm already in the cinema.",
    vl_p01: 'Okay. Sit. Phones on silent. Yoav, you too.', vl_p02: "I'm taking notes.",
    vl_p03: 'It\'s called "Orchid".',
    vl_p04: 'Los Angeles. A fifteen-hour flight. Sun, palms, and people who pay a million dollars for a dog.', vl_p05: 'I like dogs.',
    vl_p06: 'This is "The Orchid". A private club in the Hollywood Hills. No sign, no website. You only get in if somebody knows you.',
    vl_p07: 'And somebody knows you?', vl_p08: 'Everybody knows me. You saw the news today.',
    vl_p09: 'And under the club — "The Greenhouse". A vault. Where the stars keep what the tax man shouldn\'t see.',
    vl_p10: 'A vault? Now you\'re speaking my language.',
    vl_q1a: 'How do we even get in?', vl_q1b: 'Whose place is it?', vl_q1c: 'Is there a pool?',
    vl_r1a1: "Through the front door. With a smile. The rest I'll explain on the plane.", vl_r1a2: 'I like plans that start with a smile.',
    vl_r1b1: 'A producer. Nobody knows his name. They call him "the Director".', vl_r1b2: 'Oh. That\'s not scary at all.',
    vl_r1c1: "In Los Angeles there's always a pool.", vl_r1c2: "I'm in.", vl_r1c3: "You haven't heard anything yet and you're in.",
    vl_p11: 'The Director. Nobody has seen him. Not even a photo. He likes quiet, old movies, and other people\'s money.',
    vl_p12: "And what's in the Greenhouse…", vl_p13: 'Forty million dollars.',
    vl_p14: 'How many zeros is that?', vl_p15: 'Seven.', vl_p16: 'Wheeew…',
    vl_q2a: 'How do we split it?', vl_q2b: 'And if something goes wrong?', vl_q2c: 'Is there food on the flight?',
    vl_r2a1: "Equal split. Six shares. I'm not Sami Crypto.", vl_r2a2: 'I already love this plan.',
    vl_r2b1: "Then there's plan B. And if that goes wrong too — I have two more cars.", vl_r2b2: "That… doesn't answer the question.",
    vl_r2c1: 'Champagne, sushi and caviar.', vl_r2c2: 'And shakshuka?', vl_r2c3: "I'll ask the cabin crew.",
    vl_p17: 'Everyone has a job. Yoav — the plan. Hadar — the muscle. Ido — the wheel. Nehorai — the vault. Dolev — inside, as a waiter.',
    vl_p18: 'Why am I the waiter?', vl_p19: "Because you're the only one who looks calm barefoot. And me — I'm a member of the club.",
    vl_p20: 'A private jet takes off tonight at two. Four-X-G-E-F. Mine.', vl_p21: 'You have a JET?!',
    vl_p22: 'What, fly commercial? With all those cops around?',
    vl_p23: "So? Who's in?",
    vl_v_yoav: "I'm in.", vl_v_hadar: 'In. Obviously.', vl_v_ido: "I'm driving.", vl_v_nehorai: 'For the vault.', vl_v_dolev: 'For the pool.',
    vl_v_gefen: 'One, two, three —', vl_v_all: 'LOS ANGELES!',
    vl_sl_proj: 'PROJECT', vl_sl_orchid: 'ORCHID', vl_sl_conf: 'CONFIDENTIAL · CREW EYES ONLY',
    vl_sl_la: 'LOS ANGELES', vl_sl_laSub: '15 h flight · 12,000 km',
    vl_sl_club: 'THE ORCHID', vl_sl_clubSub: 'Private members\' club · Hollywood Hills', vl_sl_club2: 'No sign · no website · invitation only',
    vl_sl_gh: 'THE GREENHOUSE', vl_sl_ghSub: 'The vault under the club', vl_sl_gh2: "What the stars don't show the tax man",
    vl_sl_dir: 'THE DIRECTOR', vl_sl_dirSub: 'The owner. A producer. No name. No photo.',
    vl_sl_take: 'THE TAKE', vl_sl_takeSub: 'conservative estimate',
    vl_sl_crew: 'THE CREW', vl_r_gefen: 'The face · club member', vl_r_yoav: 'The plan', vl_r_hadar: 'The muscle', vl_r_ido: 'The wheel', vl_r_nehorai: 'The vault', vl_r_dolev: 'Inside · waiter',
    vl_sl_fly: 'THE FLIGHT', vl_sl_flySub: 'Tonight · 02:00 · runway 3', vl_sl_in: 'IN?',
  });

  /* ======================================================================= the kit (HVilla.kit — air.js builds on it too)
     Textures from assets/ (shared images, per-repeat textures), PBR material helpers, a static-geometry builder (merged per
     material, world-planar UVs in metres, per-vertex tint/AO), glass that adds its reflection over what is behind it, soft
     contact shadows, the crew roster, the DOM overlay (subtitles with portraits, choices, crew strip, letterbox, title
     card), and the on-foot walker (collisions, floors, follow camera with a boom that stops at walls). */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrapA = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
  const KIT = {
    clamp, lerp, sstep, wrapA,
    IDS: ['yoav', 'hadar', 'ido', 'nehorai', 'dolev', 'gefen'],
    FACES: { yoav: ['crew_faces', 0, 3], hadar: ['crew_faces', 1, 3], ido: ['crew_faces', 2, 3], nehorai: ['crew2_faces', 0, 2], dolev: ['crew2_faces', 1, 2], gefen: ['crew3_faces', 0, 1] },
    ACC: { yoav: '#ffd23f', hadar: '#5cf2a8', ido: '#4da3ff', nehorai: '#ff8a5c', dolev: '#b7e36a', gefen: '#ffc94a' },
    _img: {}, _texs: [],
    T: null, H: null,
    setup(H) { this.H = H; this.T = H.T; this.q = H.q || 'high'; try { this.aniso = Math.min(this.q === 'high' ? 8 : 4, H.renderer.capabilities.getMaxAnisotropy()); } catch (e) { this.aniso = 1; } },
    rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; },
    lin(hex) { return new this.T.Color(hex).convertSRGBToLinear(); },
    faceCss(id) { const f = this.FACES[id] || this.FACES.gefen, fx = f[2] > 1 ? f[1] / (f[2] - 1) * 100 : 0; return `--img:url(assets/${f[0]}.jpg);--fx:${fx}%;--fs:${f[2] * 100}%;--ac:${this.ACC[id] || '#fff'}`; },
    sfxHas(n) { return !!(window.HAudio && HAudio.sfxNames && HAudio.sfxNames.indexOf(n) >= 0); },
    sfx(name, fb, o) { if (!window.HAudio) return; try { if (this.sfxHas(name)) HAudio.sfx(name, o); else if (fb && this.sfxHas(fb)) HAudio.sfx(fb, o); } catch (e) {} },
    hasPose(n) { return !!(window.HModels && HModels.POSES && HModels.POSES.indexOf(n) >= 0); },
    pose(n, fb) { return this.hasPose(n) ? n : fb; },
    // The HD scan (HHD) plays mocap for idle / walk / run and retargets every other stock pose as a whole body; it has no
    // layered blends (its hidden proxy is a stock civilian rig). So while one of our scenes borrows him, his setPose /
    // blendPose are queued and resolved once per frame by hdFlush: standing + an overlay (talk, point, handshake, sip...) ->
    // that pose retargeted whole; seated / leaning + an overlay -> small additive moves on the proxy's arms (documented:
    // "tweak rig.bones after setPose, Gefen follows at render time"). hdWrap(rig, false) puts his own methods back.
    isHD(rig) { return !!(rig && rig.crew === 'gefen' && rig.boneWorld && rig.bones); },
    hdArms(rig, on) {
      if (!this.isHD(rig)) return;
      if (on && !rig._kitSP) {
        const K = this; rig._kitSP = rig.setPose; rig._kitBP = rig.blendPose; rig._kitQ = null;
        rig.setPose = function (n, tt, k) { K.hdFlush(this); this._kitQ = { n: n || 'idle', tt: tt || 0, k: k === undefined ? 1 : k, ov: [] }; return this; };
        rig.blendPose = function (n, tt, k, w, mask) { if (this._kitQ) this._kitQ.ov.push([n, tt || 0, k === undefined ? 1 : k, w === undefined ? 1 : w, mask]); return this; };
      } else if (!on && rig._kitSP) { this.hdFlush(rig); rig.setPose = rig._kitSP; rig.blendPose = rig._kitBP; delete rig._kitSP; delete rig._kitBP; delete rig._kitQ; }
    },
    hdFlush(rig) {
      const q = rig && rig._kitQ; if (!q || !rig._kitSP) return; rig._kitQ = null;
      let n = q.n, tt = q.tt, k = q.k, rest = q.ov;
      if (n === 'idle') { let best = null; for (const o of q.ov) if (o[3] > 0.3 && (!best || o[3] > best[3])) best = o;
        if (best) { n = best[0]; tt = best[1]; k = best[2] * Math.min(1, best[3] * 1.15); rest = q.ov.filter(o => o !== best); } }
      rig._kitSP.call(rig, n, tt, k);
      if (n === 'idle' || n === 'walk' || n === 'run' || n === 'hidden') return;
      const B = rig.bones; if (!B || !B[7]) return;
      for (const o of rest) { const w = o[3], t2 = o[1]; if (w < 0.05) continue;
        if (o[0] === 'talk' || o[0] === 'laugh') { B[5].rotation.x -= w * (0.5 + 0.3 * Math.sin(t2 * 2.3)); B[5].rotation.y += w * 0.25 * Math.sin(t2 * 1.6); B[7].rotation.x -= w * (0.3 + 0.25 * Math.sin(t2 * 1.7 + 2)); B[3].rotation.y += w * 0.1 * Math.sin(t2 * 1.1); B[3].rotation.x += w * 0.05 * Math.sin(t2 * 3.3); }
        else if (o[0] === 'sip' || o[0] === 'cheer' || o[0] === 'victory') { B[6].rotation.x -= w * 0.75; B[7].rotation.x -= w * 1.25; }
        else if (o[0] === 'point') { B[6].rotation.x -= w * 1.15; B[6].rotation.z -= w * 0.25; B[7].rotation.x -= w * 0.15; }
      }
      rig._dirty = true;
    },
    /* ---- textures: one Image per file, any number of textures (repeats / encodings) on it */
    img(file) {
      let r = this._img[file];
      if (!r) {
        r = this._img[file] = { im: new Image(), ok: false, texs: [], cbs: [] };
        r.im.onload = () => { r.ok = true; for (const t of r.texs) t.needsUpdate = true; for (const f of r.cbs) { try { f(r.im); } catch (e) {} } r.cbs = []; };
        r.im.onerror = () => { r.bad = true; };
        r.im.src = 'assets/' + file;
      }
      return r;
    },
    whenImg(file, fn) { const r = this.img(file); if (r.ok) fn(r.im); else r.cbs.push(fn); },
    // tex('m3/tex_marble.jpg', { srgb, tile: metres per repeat (the builder's UVs are metres), ru, rv })
    tex(file, o) {
      const T = this.T; o = o || {};
      const r = this.img(file), t = new T.Texture(r.im);
      t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = o.srgb ? T.sRGBEncoding : T.LinearEncoding;
      const tl = o.tile || 1; t.repeat.set(o.ru || 1 / tl, o.rv || 1 / tl);
      t.anisotropy = this.aniso || 1; t.minFilter = T.LinearMipmapLinearFilter;
      if (r.ok) t.needsUpdate = true; r.texs.push(t); this._texs.push(t);
      return t;
    },
    // a canvas texture drawn when (if given) an image has loaded: ctex(w, h, draw(ctx, img?, w, h), { file, srgb, tile })
    ctex(w, h, draw, o) {
      const T = this.T; o = o || {};
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const t = new T.CanvasTexture(cv); t.encoding = o.srgb === false ? T.LinearEncoding : T.sRGBEncoding;
      t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; const tl = o.tile || 1; t.repeat.set(o.ru || 1 / tl, o.rv || 1 / tl);
      t.anisotropy = this.aniso || 1;
      const ctx = cv.getContext('2d');
      const run = im => { try { draw(ctx, im, w, h); t.needsUpdate = true; } catch (e) { console.error(e); } };
      if (o.file) this.whenImg(o.file, run); else run(null);
      this._texs.push(t); t.canvas = cv; t.ctx = ctx;
      return t;
    },
    freeTextures() { for (const t of this._texs) { try { t.dispose(); } catch (e) {} } this._texs = []; for (const k in this._img) this._img[k].texs = []; },
    /* ---- materials (colours are sRGB hex, converted here; maps by name from assets/m3) */
    std(o) {
      const T = this.T; o = o || {};
      const M = o.phys ? T.MeshPhysicalMaterial : T.MeshStandardMaterial;
      const m = new M({ color: this.lin(o.color || '#ffffff'), roughness: o.rough !== undefined ? o.rough : 0.6, metalness: o.metal || 0, vertexColors: o.vc !== false });
      if (o.map) m.map = typeof o.map === 'string' ? this.tex('m3/tex_' + o.map + '.jpg', { srgb: true, tile: o.tile || 1 }) : o.map;
      if (o.nrm && this.q !== 'low') { m.normalMap = typeof o.nrm === 'string' ? this.tex('m3/nrm_' + o.nrm + '.jpg', { tile: o.tile || 1 }) : o.nrm; const ns = o.ns !== undefined ? o.ns : 0.6; m.normalScale.set(ns, -ns); }
      if (o.rmap) m.roughnessMap = o.rmap;
      if (o.emissive) { m.emissive = this.lin(o.emissive); m.emissiveIntensity = o.emI !== undefined ? o.emI : 1; }
      if (o.emap) m.emissiveMap = o.emap;
      if (o.envI !== undefined) m.envMapIntensity = o.envI;
      if (o.side) m.side = o.side === 2 ? T.DoubleSide : o.side === 1 ? T.BackSide : T.FrontSide;
      if (o.transparent) { m.transparent = true; m.opacity = o.opacity !== undefined ? o.opacity : 1; m.depthWrite = !!o.depthWrite; }
      if (o.alphaTest) m.alphaTest = o.alphaTest;
      if (o.phys) { if (o.cc !== undefined) { m.clearcoat = o.cc; m.clearcoatRoughness = o.ccr !== undefined ? o.ccr : 0.08; } if (o.sheen) m.sheen = this.lin(o.sheen); }
      if (o.flat) m.flatShading = true;
      m.userData.lin = true; m.userData.cast = o.cast !== false; m.userData.recv = o.recv !== false;
      return m;
    },
    basic(o) { const T = this.T; o = o || {}; const m = new T.MeshBasicMaterial({ color: this.lin(o.color || '#ffffff'), vertexColors: !!o.vc, map: o.map || null, transparent: !!o.transparent, opacity: o.opacity !== undefined ? o.opacity : 1, depthWrite: o.depthWrite !== undefined ? o.depthWrite : !o.transparent, side: o.side === 2 ? T.DoubleSide : T.FrontSide, fog: o.fog !== undefined ? o.fog : false, toneMapped: o.toneMapped !== undefined ? o.toneMapped : true });
      if (o.add) m.blending = T.AdditiveBlending; if (o.mul) { m.blending = T.MultiplyBlending; m.premultipliedAlpha = true; } m.userData.lin = true; m.userData.cast = false; return m; },
    // glass: what is behind shows through (1 - opacity), its own reflection is ADDED on top (premultiplied), no fog
    glass(o) {
      const T = this.T; o = o || {};
      const m = this.std({ color: o.tint || '#0c1114', rough: o.rough !== undefined ? o.rough : 0.02, metal: 0, vc: false, envI: o.envI !== undefined ? o.envI : 1.6, cast: false });
      m.transparent = true; m.opacity = o.op !== undefined ? o.op : 0.16; m.depthWrite = false; m.fog = false;
      m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.blendSrcAlpha = T.OneFactor; m.blendDstAlpha = T.OneMinusSrcAlphaFactor;
      m.side = o.side === 2 ? T.DoubleSide : T.FrontSide;
      m.userData.glass = true; m.userData.rlNoCast = true;
      return m;
    },
    /* ---- static geometry builder: per-key arrays merged into one mesh each ---- */
    builder() {
      const T = this.T, acc = {}, K = this;
      const A = key => acc[key] || (acc[key] = { p: [], n: [], u: [], c: [] });
      const tmp = new T.Vector3(), tn = new T.Vector3();
      const col = (o, ao) => { const c = o && o.c; let r = 1, g = 1, b = 1; if (Array.isArray(c)) { r = c[0]; g = c[1]; b = c[2]; } else if (typeof c === 'number') { r = g = b = c; } return [r * ao, g * ao, b * ao]; };
      const B = {
        acc,
        // axis-aligned box from (x0,y0,z0) to (x1,y1,z1), rotated o.ry about its centre (or about o.p = [px, pz]);
        // UVs = world metres (+ o.uo [du, dv]); o.ao darkens the bottom vertices; o.skip = 'py ny ...' faces left out
        box(key, x0, y0, z0, x1, y1, z1, o) {
          o = o || {}; const a = A(key);
          const cx = o.p ? o.p[0] : (x0 + x1) / 2, cz = o.p ? o.p[1] : (z0 + z1) / 2, ry = o.ry || 0, cs = Math.cos(ry), sn = Math.sin(ry);
          const uo = o.uo || [0, 0], ao = o.ao !== undefined ? o.ao : 1, aoT = o.aoTop !== undefined ? o.aoTop : 1, sk = o.skip || '';
          const tr = (x, z) => { const dx = x - cx, dz = z - cz; return [cx + dx * cs + dz * sn, cz - dx * sn + dz * cs]; };
          const nr = (nx, nz) => [nx * cs + nz * sn, -nx * sn + nz * cs];
          const face = (name, nx, ny, nz, P, U) => {
            if (sk.indexOf(name) >= 0) return;
            const [rnx, rnz] = nr(nx, nz);
            const idx = [0, 1, 2, 0, 2, 3];
            for (const i of idx) {
              const v = P[i], [wx, wz] = tr(v[0], v[2]);
              a.p.push(wx, v[1], wz); a.n.push(rnx, ny, rnz); a.u.push(U[i][0] + uo[0], U[i][1] + uo[1]);
              const k = v[1] <= y0 + 1e-6 ? ao : v[1] >= y1 - 1e-6 ? aoT : 1; const c = col(o, k); a.c.push(c[0], c[1], c[2]);
            }
          };
          // +x
          face('px', 1, 0, 0, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [[-z1, y0], [-z0, y0], [-z0, y1], [-z1, y1]]);
          face('nx', -1, 0, 0, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [[z0, y0], [z1, y0], [z1, y1], [z0, y1]]);
          face('py', 0, 1, 0, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]]);
          face('ny', 0, -1, 0, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
          face('pz', 0, 0, 1, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
          face('nz', 0, 0, -1, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [[-x1, y0], [-x0, y0], [-x0, y1], [-x1, y1]]);
          return B;
        },
        // a centred box: centre x,z, bottom y, size w h d
        bx(key, x, y, z, w, h, d, o) { return B.box(key, x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, o); },
        // any BufferGeometry, transformed by a Matrix4 (or [x,y,z, ry, sx, sy, sz]); o.uvs = [su, sv] scale, o.planar = world-planar UVs
        geo(key, g, m, o) {
          o = o || {}; const a = A(key);
          if (Array.isArray(m)) { const q = new T.Quaternion().setFromEuler(new T.Euler(m[4] || 0, m[3] || 0, m[5] || 0)); m = new T.Matrix4().compose(new T.Vector3(m[0], m[1], m[2]), q, new T.Vector3(m[6] || 1, m[7] || 1, m[8] || 1)); }
          const gg = g.index ? g.toNonIndexed() : g;
          const P = gg.attributes.position, N = gg.attributes.normal, U = gg.attributes.uv, nm = new T.Matrix3().getNormalMatrix(m);
          const su = o.uvs ? o.uvs[0] : 1, sv = o.uvs ? o.uvs[1] : 1, ao = o.ao !== undefined ? o.ao : 1, aoY = o.aoY !== undefined ? o.aoY : -1e9;
          for (let i = 0; i < P.count; i++) {
            tmp.fromBufferAttribute(P, i).applyMatrix4(m); a.p.push(tmp.x, tmp.y, tmp.z);
            if (N) { tn.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); } else tn.set(0, 1, 0); a.n.push(tn.x, tn.y, tn.z);
            if (o.planar) { const ax = Math.abs(tn.x), ay = Math.abs(tn.y), az = Math.abs(tn.z); if (ay >= ax && ay >= az) a.u.push(tmp.x, -tmp.z); else if (ax >= az) a.u.push(-tmp.z * Math.sign(tn.x || 1), tmp.y); else a.u.push(tmp.x * Math.sign(tn.z || 1), tmp.y); }
            else if (U) a.u.push(U.getX(i) * su, U.getY(i) * sv); else a.u.push(0, 0);
            const c = col(o, tmp.y <= aoY ? ao : 1); a.c.push(c[0], c[1], c[2]);
          }
          if (gg !== g) gg.dispose();
          return B;
        },
        cyl(key, x, y, z, r, h, seg, o) { const g = new T.CylinderGeometry(o && o.r2 !== undefined ? o.r2 : r, r, h, seg || 16, 1, !!(o && o.open)); g.translate(0, h / 2, 0); B.geo(key, g, [x, y, z, o && o.ry || 0], o); g.dispose(); return B; },
        // a flat quad from 4 corners (counter-clockwise seen from the front), UV = world planar
        quad(key, P, o) { const a = A(key); const v1 = new T.Vector3().subVectors(new T.Vector3(...P[1]), new T.Vector3(...P[0])), v2 = new T.Vector3().subVectors(new T.Vector3(...P[2]), new T.Vector3(...P[0])), n = v1.cross(v2).normalize();
          for (const i of [0, 1, 2, 0, 2, 3]) { const p = P[i]; a.p.push(p[0], p[1], p[2]); a.n.push(n.x, n.y, n.z); const ax = Math.abs(n.x), ay = Math.abs(n.y); if (ay > 0.7) a.u.push(p[0], -p[2]); else if (ax > Math.abs(n.z)) a.u.push(-p[2] * Math.sign(n.x), p[1]); else a.u.push(p[0] * Math.sign(n.z || 1), p[1]); const c = col(o, 1); a.c.push(c[0], c[1], c[2]); }
          return B; },
        // merge everything into meshes: mats = { key: material }; returns { key: mesh }
        finish(parent, mats) {
          const out = {};
          for (const key in acc) {
            const a = acc[key]; if (!a.p.length) continue; const m = mats[key]; if (!m) { console.warn('vl: no material', key); continue; }
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(a.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(a.n, 3));
            g.setAttribute('uv', new T.Float32BufferAttribute(a.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(a.c, 3));
            g.computeBoundingSphere(); g.computeBoundingBox();
            const mesh = new T.Mesh(g, m); mesh.name = 'vl-' + key; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
            mesh.castShadow = m.userData.cast !== false && !m.transparent; mesh.receiveShadow = m.userData.recv !== false && !m.userData.glass;
            if (m.userData.glass || m.transparent) mesh.userData.rlNoCast = true;
            mesh.userData.vlOwn = true; parent.add(mesh); out[key] = mesh;
            a.p = a.n = a.u = a.c = null;
          }
          return out;
        },
      };
      return B;
    },
    /* ---- soft decals: contact shadows and light pools share one radial texture */
    radial() {
      if (this._rad) return this._rad;
      this._rad = this.ctex(128, 128, (c, im, w, h) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.72)'); g.addColorStop(0.7, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, { srgb: false, clamp: true });
      this._rad.repeat.set(1, 1); return this._rad;
    },
    // a downlight's scallop on a wall: bright cusp at the top fading down in a parabola (the classic architectural wall wash)
    scallop() {
      if (this._scl) return this._scl;
      this._scl = this.ctex(128, 256, (c, im, w, h) => {
        const d = c.createImageData(w, h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const u = (x + 0.5) / w * 2 - 1, v = (y + 0.5) / h; // v 0 top .. 1 bottom
          const cusp = 0.06 + u * u * 0.55, inside = sstep(cusp - 0.05, cusp + 0.12, v);
          const fall = Math.exp(-Math.max(0, v - cusp) * 2.6) * (1 - sstep(0.55, 1.0, Math.abs(u))) * (1 - sstep(0.75, 1, v));
          const a = clamp(inside * fall * 1.15, 0, 1), i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = Math.round(a * 255);
        }
        c.putImageData(d, 0, 0);
      }, { srgb: false, clamp: true });
      this._scl.repeat.set(1, 1); return this._scl;
    },
    // decal sets: K.decals(parent, kind 'shadow' | 'light') -> { add(x, y, z, w, d, a, ry, col, axis), finish() } one mesh each
    decals(parent, kind, tex) {
      const T = this.T, K = this, pts = [], uvs = [], cols = [];
      const D = {
        add(x, y, z, w, d, a, ry, colHex, axis) {
          const c = colHex ? K.lin(colHex) : { r: 1, g: 1, b: 1 }, cs = Math.cos(ry || 0), sn = Math.sin(ry || 0);
          const corners = [[-w / 2, -d / 2, 0, 1], [w / 2, -d / 2, 1, 1], [w / 2, d / 2, 1, 0], [-w / 2, d / 2, 0, 0]];
          const P = corners.map(([u, v, tu, tv]) => {
            if (axis === 'x') return [x, y - v, z + u * cs, tu, tv];      // on a wall facing +-x: u along z, v down
            if (axis === 'z') return [x + u * cs, y - v, z, tu, tv];      // on a wall facing +-z
            return [x + u * cs + v * sn, y, z - u * sn + v * cs, tu, tv]; // flat on a floor
          });
          for (const i of [0, 1, 2, 0, 2, 3]) { const p = P[i]; pts.push(p[0], p[1], p[2]); uvs.push(p[3], p[4]); cols.push(c.r * a, c.g * a, c.b * a, a); }
          return D;
        },
        finish() {
          if (!pts.length) return null;
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); g.setAttribute('color', new T.Float32BufferAttribute(cols, 4));
          const m = new T.MeshBasicMaterial({ map: tex || K.radial(), vertexColors: true, transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, toneMapped: true });
          if (kind === 'shadow') { m.blending = T.CustomBlending; m.blendSrc = T.ZeroFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.color.setRGB(0, 0, 0); m.opacity = 1; }
          else { m.blending = T.AdditiveBlending; }
          m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; m.userData.lin = true;
          const mesh = new T.Mesh(g, m); mesh.renderOrder = kind === 'shadow' ? 1 : 2; mesh.matrixAutoUpdate = false; mesh.userData.vlOwn = true; mesh.userData.rlSkip = true; mesh.frustumCulled = false;
          parent.add(mesh); return mesh;
        },
      };
      return D;
    },
    /* ---- the DOM overlay (prefix 'vl' / 'ai3') ---- */
    css(p) { return `
  #${p}-ui { position:absolute; inset:0; pointer-events:none; font-family: var(--body, system-ui); color:#fff; z-index:3; }
  #${p}-ui .${p}-tap { position:absolute; inset:0; display:none; pointer-events:auto; }
  #${p}-ui .${p}-tap.on { display:block; }
  #${p}-ui .${p}-lb { position:absolute; left:0; right:0; height:0; background:#000; transition: height .9s cubic-bezier(.4,0,.2,1); }
  #${p}-ui .${p}-lb.t { top:0; } #${p}-ui .${p}-lb.b { bottom:0; }
  #${p}-ui.lb .${p}-lb { height: 10.5%; }
  #${p}-ui .${p}-crew { position:absolute; right:16px; top:236px; display:flex; flex-direction:column; gap:6px; transform: scale(var(--u,1)); transform-origin: top right; transition: opacity .35s; }
  [dir="rtl"] #${p}-ui .${p}-crew { right:auto; left:16px; transform-origin: top left; }
  #${p}-ui.lb .${p}-crew, #${p}-ui .${p}-crew.hide { opacity:0; pointer-events:none; }
  #${p}-ui .${p}-m { pointer-events:auto; display:flex; align-items:center; gap:8px; padding:4px 11px 4px 4px; border-radius:999px; background: rgba(8,9,14,.66); border:1px solid rgba(255,255,255,.1); cursor:pointer; min-width:118px; backdrop-filter: blur(4px); }
  [dir="rtl"] #${p}-ui .${p}-m { padding:4px 4px 4px 11px; }
  #${p}-ui .${p}-m.cur { border-color: var(--ac); box-shadow: 0 0 0 1px var(--ac), 0 0 14px color-mix(in srgb, var(--ac) 40%, transparent); background: rgba(16,16,24,.86); }
  #${p}-ui .pf { width:32px; height:32px; border-radius:50%; flex:none; background: #223 var(--img) var(--fx,0%) 0% / var(--fs,300%) 100% no-repeat; box-shadow: 0 0 0 2px var(--ac); display:block; }
  #${p}-ui .${p}-m b { font: 800 14px/1 var(--body, system-ui); flex:1; }
  #${p}-ui .${p}-m kbd { font: 700 11px/1 monospace; color: rgba(255,255,255,.45); }
  #hhud.touch #${p}-ui .${p}-m kbd { display:none; }
  #${p}-ui .${p}-sub { position:absolute; left:50%; bottom:13%; transform: translateX(-50%) translateY(8px); max-width:min(78%, 900px); display:flex; align-items:center; gap:12px; padding:9px 18px 9px 9px;
    border-radius:14px; background: linear-gradient(90deg, rgba(6,7,12,.84), rgba(6,7,12,.66)); border:1px solid color-mix(in srgb, var(--ac,#fff) 32%, transparent); opacity:0; transition: opacity .2s, transform .2s; }
  [dir="rtl"] #${p}-ui .${p}-sub { padding:9px 9px 9px 18px; }
  #${p}-ui .${p}-sub.on { opacity:1; transform: translateX(-50%) translateY(0); }
  #${p}-ui .${p}-sub .pf { width:44px; height:44px; }
  #${p}-ui .${p}-sub b { display:block; font: 800 13px/1.2 var(--body, system-ui); color: var(--ac,#fff); letter-spacing:.02em; }
  #${p}-ui .${p}-sub span { display:block; font: 600 19px/1.32 var(--body, system-ui); text-shadow: 0 1px 2px rgba(0,0,0,.6); }
  #${p}-ui .${p}-choice { position:absolute; left:50%; bottom:14%; transform: translateX(-50%); display:none; flex-direction:column; gap:8px; width:min(62%, 620px); }
  #${p}-ui .${p}-choice.on { display:flex; }
  #${p}-ui .${p}-choice h4 { margin:0 0 2px; font: 800 13px/1 var(--body, system-ui); letter-spacing:.14em; text-transform:uppercase; color: rgba(255,214,140,.9); text-align:center; }
  #${p}-ui .${p}-choice button { pointer-events:auto; display:flex; align-items:center; gap:12px; padding:11px 16px; border-radius:12px; border:1px solid rgba(255,255,255,.16); background: rgba(8,9,14,.8); color:#fff; font: 700 18px/1.25 var(--body, system-ui); text-align:start; cursor:pointer; backdrop-filter: blur(5px); }
  #${p}-ui .${p}-choice button:hover { border-color: #ffc94a; background: rgba(30,24,10,.86); }
  #${p}-ui .${p}-choice button .pf { width:30px; height:30px; }
  #${p}-ui .${p}-choice kbd { font: 800 13px/1 monospace; color:#ffc94a; border:1px solid rgba(255,201,74,.5); border-radius:6px; padding:3px 6px; }
  #hhud.touch #${p}-ui .${p}-choice kbd { display:none; }
  #${p}-ui .${p}-skip { position:absolute; right:22px; bottom:22px; pointer-events:auto; display:none; padding:8px 14px; border-radius:999px; border:1px solid rgba(255,255,255,.25); background: rgba(0,0,0,.45); color:#fff; font: 700 14px/1 var(--body, system-ui); cursor:pointer; }
  [dir="rtl"] #${p}-ui .${p}-skip { right:auto; left:22px; }
  #${p}-ui .${p}-skip.on { display:block; }
  #${p}-ui .${p}-skip kbd { margin-inline-start:8px; font: 700 11px/1 monospace; opacity:.6; }
  #${p}-ui .${p}-card { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; opacity:0; transition: opacity 1.4s; text-align:center; }
  #${p}-ui .${p}-card.on { opacity:1; }
  #${p}-ui .${p}-card h1 { margin:0; font: 900 clamp(34px, 6.2vw, 84px)/1 var(--display, var(--body, system-ui)); letter-spacing:.06em; text-shadow: 0 2px 30px rgba(0,0,0,.7); }
  #${p}-ui .${p}-card h1 i { font-style:normal; color:#ffc94a; }
  #${p}-ui .${p}-card p { margin:14px 0 0; font: 700 clamp(14px, 1.6vw, 20px)/1.3 var(--body, system-ui); letter-spacing:.32em; text-transform:uppercase; color: rgba(255,236,200,.82); }
  #${p}-ui .${p}-hint { position:absolute; left:50%; bottom:5.5%; transform:translateX(-50%); font: 700 13px/1 var(--body, system-ui); color: rgba(255,255,255,.62); letter-spacing:.04em; opacity:0; transition: opacity .3s; white-space:nowrap; }
  #${p}-ui .${p}-hint.on { opacity:1; }
  /* phones (the 1280x720 stage is scaled down to ~0.5): everything larger in stage px */
  #stage.compact #${p}-ui .${p}-sub { bottom:15%; max-width:90%; padding:10px 22px 10px 12px; gap:14px; } [dir="rtl"] #stage.compact #${p}-ui .${p}-sub { padding:10px 12px 10px 22px; }
  #stage.compact #${p}-ui .${p}-sub span { font-size:27px; line-height:1.3; } #stage.compact #${p}-ui .${p}-sub b { font-size:18px; } #stage.compact #${p}-ui .${p}-sub .pf { width:60px; height:60px; }
  #stage.compact #${p}-ui .${p}-choice { width:min(88%, 1040px); bottom:4%; gap:10px; } #stage.compact #${p}-ui .${p}-choice h4 { font-size:19px; }
  #stage.compact #${p}-ui .${p}-choice button { font-size:25px; padding:15px 20px; gap:14px; } #stage.compact #${p}-ui .${p}-choice button .pf { width:44px; height:44px; } #stage.compact #${p}-ui .${p}-choice kbd { font-size:17px; }
  #stage.compact #${p}-ui .${p}-crew { top:118px; --u:1.45; }
  #stage.compact #${p}-ui .${p}-skip { padding:15px 26px; font-size:23px; } #stage.compact #${p}-ui .${p}-hint { font-size:23px; bottom:4%; }
  #stage.compact #${p}-ui .${p}-card h1 { font-size:100px; } #stage.compact #${p}-ui .${p}-card p { font-size:27px; }
`; },
    // build the overlay: ids = the crew strip order (keys 1..n); returns $ with helpers
    ui(p, ids, host, names, onPick, onSkip, onTap, onSwitch) {
      const K = this;
      if (!document.getElementById(p + '-style')) { const st = document.createElement('style'); st.id = p + '-style'; st.textContent = this.css(p); document.head.appendChild(st); }
      const root = document.createElement('div'); root.id = p + '-ui';
      const crew = ids.map((id, k) => `<div class="${p}-m" data-id="${id}" style="${K.faceCss(id)}"><i class="pf"></i><b>${names(id)}</b><kbd>${k + 1}</kbd></div>`).join('');
      root.innerHTML = `<div class="${p}-tap"></div><div class="${p}-lb t"></div><div class="${p}-lb b"></div><div class="${p}-crew">${crew}</div>
        <div class="${p}-sub"><i class="pf"></i><div><b></b><span></span></div></div>
        <div class="${p}-choice"><h4></h4>${[0, 1, 2].map(i => `<button data-c="${i}"><kbd>${i + 1}</kbd><i class="pf"></i><span></span></button>`).join('')}</div>
        <div class="${p}-card"><h1></h1><p></p></div><div class="${p}-hint"></div><button class="${p}-skip"></button>`;
      (host || document.body).insertBefore(root, (host || document.body).firstChild);
      const q = s => root.querySelector(s);
      const $ = { root, p, crew: q(`.${p}-crew`), sub: q(`.${p}-sub`), subP: q(`.${p}-sub .pf`), subN: q(`.${p}-sub b`), subT: q(`.${p}-sub span`), choice: q(`.${p}-choice`), card: q(`.${p}-card`), hint: q(`.${p}-hint`), skip: q(`.${p}-skip`), tap: q(`.${p}-tap`) };
      $.crew.querySelectorAll(`.${p}-m`).forEach(el => el.addEventListener('pointerdown', e => { e.stopPropagation(); if (onSwitch) onSwitch(el.dataset.id); }));
      $.choice.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', e => { e.stopPropagation(); if (onPick) onPick(+b.dataset.c); }));
      $.skip.addEventListener('pointerdown', e => { e.stopPropagation(); if (onSkip) onSkip(); });
      $.tap.addEventListener('pointerdown', e => { e.stopPropagation(); if (onTap) onTap(); });
      $.sub$ = { until: 0 };
      $.say = (who, text, nameText) => {
        if (!who) { $.sub.classList.remove('on'); return; }
        $.sub.setAttribute('style', K.faceCss(who)); $.subN.textContent = nameText || names(who); $.subT.textContent = text;
        $.subP.style.display = K.FACES[who] ? '' : 'none';
        $.sub.classList.remove('on'); void $.sub.offsetWidth; $.sub.classList.add('on');
      };
      $.choose = (title, opts) => { // opts [{ text, who }]
        if (!opts) { $.choice.classList.remove('on'); return; }
        $.choice.querySelector('h4').textContent = title || '';
        const bs = $.choice.querySelectorAll('button'); bs.forEach((b, i) => { const o = opts[i]; b.style.display = o ? '' : 'none'; if (!o) return; b.querySelector('span').textContent = o.text; const pf = b.querySelector('.pf'); if (o.who) { pf.style.display = ''; pf.setAttribute('style', K.faceCss(o.who)); } else pf.style.display = 'none'; });
        $.choice.classList.add('on');
      };
      $.letterbox = on => root.classList.toggle('lb', !!on);
      $.cardShow = (h, sub, on) => { if (h !== undefined && h !== null) $.card.querySelector('h1').innerHTML = h; if (sub !== undefined && sub !== null) $.card.querySelector('p').textContent = sub; $.card.classList.toggle('on', !!on); };
      $.hintShow = txt => { if (txt) { $.hint.textContent = txt; $.hint.classList.add('on'); } else $.hint.classList.remove('on'); };
      $.skipShow = on => { $.skip.classList.toggle('on', !!on); };
      $.tapOn = on => $.tap.classList.toggle('on', !!on);
      $.cur = id => $.crew.querySelectorAll(`.${p}-m`).forEach(el => el.classList.toggle('cur', el.dataset.id === id));
      $.crewShow = on => $.crew.classList.toggle('hide', !on);
      return $;
    },
    // a ShaderMaterial that ends like three's own (tone mapping + output encoding) and, with depthA, writes the view depth
    // into alpha the way HReal's opaque materials do (its depth of field reads it); p.depthA needs a 'varying float vDA'
    shm(p) {
      const T = this.T, q = Object.assign({}, p), dA = q.depthA; delete q.depthA;
      let fs = q.fragmentShader; const i = fs.lastIndexOf('}');
      q.fragmentShader = fs.slice(0, i) + '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n' + (dA ? 'gl_FragColor.a = vDA;\n' : '') + fs.slice(i);
      const m = new T.ShaderMaterial(q); m.userData.vlOwn = true; m.userData.lin = true; m.userData.rlSkip = true; return m;
    },
    DA_V: 'varying float vDA;\n', DA_SET: 'vDA = -mvPosition.z / (-mvPosition.z + 40.0);\n',
    /* ---- the on-foot walker: a member { x, z, y, h, vx, vz, spd } moves with collisions against boxes [x0,z0,x1,z1,(yTop)],
       circles [x, z, r] and a floor function floorY(x, z) -> y | null (null = not walkable) ---- */
    walk(W, A, dt, cam, sp) {
      const H = W.H, mv = H.moveInput(), mag = Math.min(1, mv.mag);
      const run = mag > 0.05 && (H.key('ShiftLeft', 'ShiftRight') || (!mv.keys && Input.touchMode && mag > 0.97));
      const v = (run ? (sp && sp.run || 4.6) : (sp && sp.walk || 1.55)) * Math.min(1, mag * 1.15);
      const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), rx = -Math.cos(cam.yaw), rz = Math.sin(cam.yaw);
      let wx = fx * -mv.y + rx * mv.x, wz = fz * -mv.y + rz * mv.x; const wl = Math.hypot(wx, wz); if (wl > 1e-3) { wx /= wl; wz /= wl; }
      const k = 1 - Math.exp(-9 * dt), tvx = wl > 1e-3 ? wx * v : 0, tvz = wl > 1e-3 ? wz * v : 0;
      A.vx += (tvx - A.vx) * k; A.vz += (tvz - A.vz) * k;
      const ox = A.x, oz = A.z;
      if (Math.abs(A.vx) + Math.abs(A.vz) > 1e-3) this.moveBy(W, A, A.vx * dt, A.vz * dt);
      const moved = Math.hypot(A.x - ox, A.z - oz); A.spd = moved / Math.max(dt, 1e-4); A.run = run;
      if (A.spd > 0.2) A.h = A.h + wrapA(Math.atan2(A.vx, A.vz) - A.h) * Math.min(1, 10 * dt);
      A.stepD = (A.stepD || 0) + moved; if (A.stepD > (run ? 0.95 : 0.7)) { A.stepD = 0; if (W.footstep) W.footstep(A); }
      return moved;
    },
    moveBy(W, a, dx, dz) { const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1)); for (let i = 0; i < n; i++) { const px = a.x, pz = a.z; a.x += dx / n; a.z += dz / n; this.resolve(W, a, px, pz); } },
    resolve(W, a, px, pz) {
      const R = W.R || 0.28;
      // the floor: step onto anything within 0.32 m; refuse holes / cliffs (go back along the axis that caused it)
      if (W.floorY) {
        const y0 = a.y || 0; let y = W.floorY(a.x, a.z);
        if (y === null || Math.abs(y - y0) > 0.36) { const yx = W.floorY(a.x, pz), yz = W.floorY(px, a.z);
          if (yx !== null && Math.abs(yx - y0) <= 0.36) { a.z = pz; y = yx; } else if (yz !== null && Math.abs(yz - y0) <= 0.36) { a.x = px; y = yz; } else { a.x = px; a.z = pz; y = y0; } }
        a.y = y;
      }
      const ay = a.y || 0;
      for (const b of W.boxes) {
        if (b[4] !== undefined && ay >= b[4] - 0.05) continue;    // a low block you stand on top of
        if (b[5] !== undefined && ay + 1.7 < b[5]) continue;       // something above the head
        const cx = clamp(a.x, b[0], b[2]), cz = clamp(a.z, b[1], b[3]), dx = a.x - cx, dz = a.z - cz, d2 = dx * dx + dz * dz;
        if (d2 >= R * R) continue;
        if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (R - d) / d; a.x += dx * k; a.z += dz * k; }
        else { const l = a.x - b[0], r = b[2] - a.x, f = a.z - b[1], bk = b[3] - a.z, m = Math.min(l, r, f, bk); if (m === l) a.x = b[0] - R; else if (m === r) a.x = b[2] + R; else if (m === f) a.z = b[1] - R; else a.z = b[3] + R; }
      }
      for (const c of W.circles || []) { const dx = a.x - c[0], dz = a.z - c[1], d = Math.hypot(dx, dz), rr = c[2] + R; if (d < rr && d > 1e-5) { a.x = c[0] + dx / d * rr; a.z = c[1] + dz / d * rr; } }
      if (W.members) for (const m of W.members) { if (m === a || m.seated || m.ghost) continue; const dx = a.x - m.x, dz = a.z - m.z, d = Math.hypot(dx, dz), rr = R * 1.55; if (d < rr && d > 1e-5) { a.x = m.x + dx / d * rr; a.z = m.z + dz / d * rr; } }
    },
    // walk an AI member toward (x, z) (straight line, slides along walls); returns the distance left
    stepTo(W, m, x, z, sp, dt) {
      const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz);
      if (d < 0.05) { m.spd = 0; return d; }
      const s = Math.min(d, sp * dt), ox = m.x, oz = m.z; this.moveBy(W, m, dx / d * s, dz / d * s);
      m.spd = Math.hypot(m.x - ox, m.z - oz) / Math.max(dt, 1e-4); if (m.spd > 0.1) m.h = m.h + wrapA(Math.atan2(dx, dz) - m.h) * Math.min(1, 8 * dt);
      m.stuck = m.spd < sp * 0.25 ? (m.stuck || 0) + dt : 0;
      return Math.hypot(x - m.x, z - m.z);
    },
    // segment (camera boom) vs the camera boxes [x0,y0,z0,x1,y1,z1]: the smallest hit fraction (1 = clear)
    boom(boxes, ox, oy, oz, ex, ey, ez) {
      let tmin = 1; const dx = ex - ox, dy = ey - oy, dz = ez - oz;
      for (const b of boxes) {
        let t0 = 0, t1 = 1, ok = true;
        const ax = [[ox, dx, b[0], b[3]], [oy, dy, b[1], b[4]], [oz, dz, b[2], b[5]]];
        for (const [o, d, lo, hi] of ax) {
          if (Math.abs(d) < 1e-7) { if (o < lo || o > hi) { ok = false; break; } continue; }
          let ta = (lo - o) / d, tb = (hi - o) / d; if (ta > tb) { const s = ta; ta = tb; tb = s; }
          if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) { ok = false; break; }
        }
        if (ok && t0 > 0 && t0 < tmin) tmin = t0;
      }
      return tmin;
    },
  };

  /* ======================================================================= HVilla
     Layout (metres; y up; the sea is to the SOUTH = +z, the land / motor court to the north = -z; the city across the bay
     to the west = -x, the moon over the open sea to the south-east):
       great room   x -6..10, z -8..2, 6.4 m high (glass wall to the sea at z 2, sliders open x 0.8..6.2); sunken lounge
                    x -4.2..3.4, z -4.2..0.6 (0.45 down, a perimeter step); fireplace wall x -6.35..-5.65, z -5.2..0.2;
                    bar alcove under the mezzanine (x -6..3, z -8..-6.3, slab at 3.0-3.3); piano; the art on the east wall
       kitchen      x -17..-6, z -8..2 (3.3 m), island + pendants, the tall walnut wall with the fridge, dining table
       vestibule    x 4.4..10, z -12.5..-8 (pivot door at x 6.2..7.8 in the north wall; glass east wall into the garage
                    with a glass slider at z -11..-9.6)
       garage       x 10..20, z -15..-8.3, glass sectional door to the motor court; Gefen's two other NOXes
       cinema       x 10.4..18, z -8..1.5 (3.4 m), door at x 10.4, z -6.9..-5.7; screen on the east wall
       terrace      z 2..13, travertine; infinity pool x -1.5..14.5, z 6.2..12.4 (vanishing edge at 12.4); loungers,
                    the covered outdoor lounge under the upper box's cantilever (x -17..-6, to z 5.5) with a fire table
       motor court  z -36..-12.5, x -2..24; Ido's car; reflecting pool along the entry path
       upper box    x -17..-6, z -15.5..5.5, y 3.3..6.9 (white render, glass band; not enterable) */
  const HVilla = {
    active: false, phase: 'off', run: 0, kit: KIT,
    T: { fast: false, auto: false },
    C: {
      R: 0.28, WALK: 1.5, RUN: 4.4,
      GR: { x0: -6, x1: 10, z0: -8, z1: 2, h: 6.4 },
      KD: { x0: -17, x1: -6, z0: -8, z1: 2, h: 3.3 },
      VS: { x0: 4.4, x1: 10, z0: -12.5, z1: -8, h: 3.3 },
      GA: { x0: 10, x1: 20, z0: -15, z1: -8.3, h: 3.6 },
      CI: { x0: 10.4, x1: 18, z0: -8, z1: 1.5, h: 3.4 },
      PIT: { x0: -4.2, x1: 3.4, z0: -4.2, z1: 0.6, d: 0.45, band: 0.6 },
      POOL: { x0: -1.5, x1: 14.5, z0: 6.2, z1: 12.4, d: 1.45 },
      UP: { x0: -17, x1: -6, z0: -15.5, z1: 5.5, y0: 3.3, y1: 6.9 },
      EDGE: 13.0, SEA: -44,
      DOOR: { x0: 6.2, x1: 7.8, z: -12.5 }, CIN_DOOR: { x: 10.2, z0: -6.9, z1: -5.7 },
      SCREEN: { x: 17.6, z: -3.25, w: 5.4, y0: 0.62 },
      // the spots of the interactions [x, z, radius, kind]
      ACTS: [[-1.7, -5.55, 1.2, 'bar'], [-15.6, -6.9, 1.15, 'fridge'], [9.4, -10.2, 1.4, 'cars'], [-4.95, -2.4, 1.3, 'fire'], [8.9, -1.6, 1.3, 'art'],
        [16.4, 12.25, 1.2, 'view'], [8.3, -1.95, 1.1, 'piano'], [10.05, -6.3, 1.0, 'cinema']],
      SEEN: ['bar', 'fridge', 'cars', 'fire', 'art', 'view', 'piano'],
      // where the inactive crew hang out (x, z, h, activity)
      HANG: { hadar: [-2.4, -5.25, Math.PI, 'barLean'], nehorai: [-10.4, -2.75, Math.PI, 'island'], ido: [13.2, -11.9, -Math.PI / 2, 'cars'],
        yoav: [2.85, -1.55, -Math.PI / 2, 'sofa'], dolev: [4.4, 6.32, Math.PI, 'poolEdge'], gefen: [3.2, 1.55, 0, 'view'] },
      // the cinema seats (x, z, y of the seat surface): row 1 (front, x 14.3) and row 2 on the riser (x 12.35)
      SEATS: [[14.3, -4.55, 0.44], [14.3, -3.25, 0.44], [14.3, -1.95, 0.44], [12.35, -4.55, 0.79], [12.35, -3.25, 0.79], [12.35, -1.95, 0.79]],
      SEAT_OF: { yoav: 1, hadar: 0, ido: 2, nehorai: 4, dolev: 5, gefen: 3 },
      ARRIVE: { x: 7.2, z: -21.5 },
    },
    cur() { return this.members ? this.members[this.ci] || null : null; },
    member(id) { return this.members ? this.members.find(m => m.id === id) || null : null; },
    get curId() { const m = this.cur(); return m ? m.id : null; },
    nameOf(id) { const k = 'vl_n_' + id, s = t(k); return s && s !== k ? s : id; },
    own(x) { this._own.push(x); return x; },
    bl(rig, n, tt, k, w, mask) { try { if (rig.blendPose) rig.blendPose(n, tt, k, w, mask); else if (HModels.blendPose) HModels.blendPose(rig, n, tt, k, w, mask); } catch (e) {} },

    /* ---------------------------------------------------------------- lifecycle */
    open(H, o) {
      if (this.active) this.close();
      if (!H || !H.T || !H.renderer || !window.HModels) return false;
      o = o || {}; this.H = H; this.o = o; this.run++;
      KIT.setup(H); const T = H.T; this.q = H.q || 'high';
      this._own = []; this._lights = []; this._cars = []; this._hid = []; this.fp = null; this.cp = null; this.sc = null; this._yaw = undefined; this._keys = null; this._tap = false; this._tapOn = undefined; this._skipReq = false; this._pick = -1; this._slow = false;
      this.S = { t: 0, time: 0, seen: {}, seenList: [], drinks: 0, fire: 1, fireT: 1, fridge: 0, fridgeT: 0, msg: [], said: {}, questions: [], vote: false, done: false, act: null, dim: 0, dimT: 0, bark: {} };
      this.scene = new T.Scene();
      this.W = { H, R: this.C.R, boxes: [], circles: [], floorY: (x, z) => this.floorY(x, z), members: null, footstep: a => this.footstep(a) };
      this.camBoxes = [];
      this.build(T);
      this.buildEnv(T);
      this.setupMembers(o);
      this.W.members = this.members;
      const self = this;
      this._int = { scene: this.scene, update: dt => self.update(dt), camera: (dt, c, m) => self.camera(dt, c, m), touchButtons: () => self.touchButtons(),
        noSticks: () => self.phase !== 'roam', pointerLock: true, exposure: 1.0, grade: 0.12, bloomTh: 0.9 };
      (H.extraScenes || (H.extraScenes = [])).push(this.scene);
      H.interior = this._int; H.state = 'interior';
      H.cam.yaw = 0; H.cam.pitch = 0.14; H.cam.manualT = 0;
      this.active = true; this.phase = 'arrive';
      this.ownSwitch = o.ownSwitch !== false;
      this.lightRig(T);
      this.ui();
      HHud.prompt(); if (H.setMarker && H.marker) H.setMarker(null);
      try { if (H.renderer.compile) H.renderer.compile(this.scene, H.camera); } catch (e) {}
      this._mod = { preUpdate: () => { if (this.active) this.grabKeys(); } };
      this._mod2 = { update: () => { if (this.active) this.placeRigs(); } };
      (H.mods || (H.mods = [])).unshift(this._mod); H.mods.push(this._mod2);
      this._wd = setInterval(() => { if (this.active && (!this.H.active || this.H.interior !== this._int)) this.close(); }, 400);
      this.audioStart();
      if (o.skipArrive) this.startRoam(true); else this.startArrive();
      return true;
    },
    stop() { this.close(); },
    close(co) {
      if (!this.active) return this._last || null;
      const H = this.H, res = this.result();
      this.active = false; this.phase = 'off'; this.run++;
      clearInterval(this._wd); this._wd = null;
      if (H.mods) for (const md of [this._mod, this._mod2]) { const i = H.mods.indexOf(md); if (i >= 0) H.mods.splice(i, 1); }
      if (H.interior === this._int) { H.interior = null; if (H.state === 'interior') H.state = 'play'; }
      if (this._slow) { H.timeScale = 1; this._slow = false; }
      this.lightRigOff();
      if (window.HAudio) { try { if (HAudio.muffle) HAudio.muffle(0); HAudio.musicIntensity(0); HAudio.ambience(0); } catch (e) {} }
      if (HHud.ready !== false && HHud.$) { HHud.prompt(); HHud.setObjective('', []); HHud.help(''); HHud.fade(co && co.black ? 1 : 0, 0.3); }
      for (const g of this._hid) g.visible = true; this._hid = [];
      for (const m of this.members || []) {
        const rig = m.rig, g = rig.group, p = m.prev;
        this.hideProps(rig); if (rig.lookAt) { try { rig.lookAt(null); } catch (e) {} }
        if (g.parent) g.parent.remove(g);
        g.position.copy(p.pos); g.rotation.set(0, p.rot, 0); g.visible = p.vis;
        if (rig.mesh) rig.mesh.castShadow = !!p.cast;
        rig.base = undefined; rig.reach = undefined; rig.seatY = undefined; rig.surfY = undefined; rig.surfZ = undefined;
        KIT.hdArms(rig, false);
        try { rig.setPose('idle', 0, 1); } catch (e) {}
        if (!m.mine && p.parent && p.parent !== this.scene) p.parent.add(g);
        else if (m.mine) { try { if (rig.dispose && rig.hd) rig.dispose(); else if (rig.mesh && rig.mesh.skeleton) rig.mesh.skeleton.dispose(); } catch (e) {} }
      }
      if (H.extraScenes) { const i = H.extraScenes.indexOf(this.scene); if (i >= 0) H.extraScenes.splice(i, 1); }
      for (const c of this._cars) { try { if (c.dispose) c.dispose(); if (c.group && c.group.parent) c.group.parent.remove(c.group); } catch (e) {} }
      if (this.scene) this.scene.traverse(o2 => { if (o2.userData.vlOwn) { if (o2.geometry) o2.geometry.dispose(); const ms = o2.material ? (Array.isArray(o2.material) ? o2.material : [o2.material]) : []; for (const m of ms) m.dispose(); } });
      for (const r of this._own) { try { r.dispose(); } catch (e) {} }
      KIT.freeTextures();
      if (this.$) { this.$.root.remove(); this.$ = null; }
      if (this.slides) { this.slides = null; }
      this._own = []; this._cars = []; this._lights = []; this.members = []; this.scene = null; this.S = null; this.L = null; this.N = null; this.sc = null;
      this._last = res;
      return res;
    },
    result() {
      const S = this.S; if (!S) return this._last || null;
      return { questions: S.questions.slice(), vote: !!S.vote, time: +S.time.toFixed(1), seen: S.seenList.slice(), drinks: S.drinks, done: !!S.done };
    },

    /* ---------------------------------------------------------------- the crew */
    setupMembers(o) {
      const given = (o.members || []).filter(mm => mm && mm.rig && mm.rig.group), C = this.C;
      this.members = KIT.IDS.map((id, k) => {
        const gv = given.find(mm => mm.id === id);
        let rig = gv && gv.rig, mine = false;
        if (!rig) { rig = HModels.person(id, {}); rig.fromModels = true; mine = true; }
        KIT.hdArms(rig, true);
        const g = rig.group;
        const m = { id, rig, mine, k, prev: { parent: g.parent, pos: g.position.clone(), rot: g.rotation.y, vis: g.visible, cast: rig.mesh ? rig.mesh.castShadow : false },
          x: 0, z: 0, y: 0, h: 0, vx: 0, vz: 0, spd: 0, at: Math.random() * 3, pose: null, seq: null, walk: null, stepD: 0, acc: KIT.ACC[id], seated: false, scene: null, talkT: 0 };
        if (g.parent) g.parent.remove(g);
        this.scene.add(g); g.visible = true;
        if (rig.mesh) { rig.mesh.castShadow = this.q !== 'low'; rig.mesh.receiveShadow = true; }
        const hg = C.HANG[id]; if (hg) { m.x = hg[0]; m.z = hg[1]; m.h = hg[2]; m.hang = hg[3]; m.y = this.floorY(m.x, m.z) || 0; }
        return m;
      });
      const a = this.members.findIndex(m => m.id === (o.active || 'gefen'));
      this.ci = a >= 0 ? a : 5;
    },
    showProp(rig, k, on) { if (!rig) return; if (on) (rig._vlP || (rig._vlP = {}))[k] = true; if (on || (rig._vlP && rig._vlP[k])) { const p = rig[k]; if (p) p.visible = !!on; } },
    hideProps(rig) { if (rig._vlP) { for (const k in rig._vlP) { const p = rig[k]; if (p) p.visible = false; } rig._vlP = null; } },

    /* ---------------------------------------------------------------- materials */
    mats(T) {
      const K = KIT, q = this.q, hi = q === 'high', M = {};
      const cs = hi ? 2048 : 1024;
      // book-matched Carrara slabs 1.6 m (four rotations of the scan on one canvas, honed joints)
      const marble = K.ctex(cs, cs, (c, im, w, h) => { const s = w / 2; const rot = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
        for (let i = 0; i < 4; i++) { const x = (i % 2) * s, y = Math.floor(i / 2) * s; c.save(); c.translate(x + s / 2, y + s / 2); c.rotate(rot[i]); if (i === 1 || i === 2) c.scale(-1, 1); c.drawImage(im, -s / 2, -s / 2, s, s); c.restore(); }
        c.fillStyle = 'rgba(255,252,246,0.10)'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(122,118,112,0.55)'; c.lineWidth = Math.max(1.5, w / 1100);
        for (let k = 0; k <= 2; k++) { c.beginPath(); c.moveTo(k * s, 0); c.lineTo(k * s, h); c.stroke(); c.beginPath(); c.moveTo(0, k * s); c.lineTo(w, k * s); c.stroke(); } }, { file: 'm3/tex_marble.jpg', tile: 3.2 });
      // Nero Marquina for the bar top / the cinema accents: the same scan inverted and darkened
      const black = K.ctex(512, 512, (c, im, w, h) => { c.drawImage(im, 0, 0, w, h); const d = c.getImageData(0, 0, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) { const l = (a[i] + a[i + 1] + a[i + 2]) / 3, v = Math.pow(1 - l / 255, 2.2) * 150 + 9; a[i] = v; a[i + 1] = v * 0.98; a[i + 2] = v * 0.96; } c.putImageData(d, 0, 0); }, { file: 'm3/tex_marble.jpg', tile: 1.4 });
      // white render: the pastel stucco scan desaturated and lifted
      const render = K.ctex(512, 512, (c, im, w, h) => { c.drawImage(im, 0, 0, w, h); const d = c.getImageData(0, 0, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) { const l = (a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11), v = 205 + (l - 200) * 0.45; a[i] = v + 3; a[i + 1] = v + 1; a[i + 2] = v - 2; } c.putImageData(d, 0, 0); }, { file: 'm3/tex_stucco.jpg', tile: 3 });
      // bouclé / linen: tiny loops (procedural)
      const bou = K.ctex(256, 256, (c, im, w, h) => { const R = K.rng(77); c.fillStyle = '#e7e0d3'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const x = R() * w, y = R() * h, r = 1 + R() * 2.2, v = 200 + R() * 50; c.fillStyle = `rgba(${v},${v - 6},${v - 16},0.55)`; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill(); } }, { tile: 0.35 });
      // the lounge rug: hand-knotted wool, a darker border
      const rug = K.ctex(512, 512, (c, im, w, h) => { const R = K.rng(9); c.fillStyle = '#b9ab98'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const x = R() * w, y = R() * h, v = 150 + R() * 60; c.fillStyle = `rgba(${v + 10},${v},${v - 14},0.35)`; c.fillRect(x, y, 2, 2); }
        c.strokeStyle = 'rgba(70,58,46,0.85)'; c.lineWidth = 16; c.strokeRect(20, 20, w - 40, h - 40); c.strokeStyle = 'rgba(70,58,46,0.4)'; c.lineWidth = 3; c.strokeRect(46, 46, w - 92, h - 92); }, { clamp: true });
      rug.repeat.set(1, 1);
      // the cinema's acoustic wall: dark fabric panels with V-grooves
      const fab = K.ctex(256, 256, (c, im, w, h) => { const R = K.rng(5); c.fillStyle = '#4d444c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = 58 + R() * 30; c.fillStyle = `rgba(${v},${v - 3},${v + 6},0.5)`; c.fillRect(R() * w, R() * h, 1.5, 1.5); } c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(0, 0, 5, h); c.fillRect(0, 0, w, 3); }, { tile: 1.2 });
      const grass = K.ctex(256, 256, (c, im, w, h) => { const R = K.rng(21); c.fillStyle = '#1d2414'; c.fillRect(0, 0, w, h); for (let i = 0; i < 7000; i++) { const g = 40 + R() * 50; c.fillStyle = `rgba(${g * 0.55},${g},${g * 0.35},0.6)`; c.fillRect(R() * w, R() * h, 1, 3); } }, { tile: 1.5 });
      M.floor = K.std({ map: marble, nrm: 'marble', tile: 1.6, ns: 0.1, rough: 0.16, envI: 1.0 });
      M.floor.normalMap && M.floor.normalMap.repeat.set(1 / 1.6, 1 / 1.6);
      M.plaster = K.std({ color: '#ebe7df', rough: 0.9, nrm: 'stucco', tile: 3, ns: 0.1, envI: 0.5 });
      M.ceil = K.std({ color: '#e2ded6', rough: 0.95, envI: 0.3 });
      M.concrete = K.std({ map: 'concrete', nrm: 'concrete', tile: 2.4, color: '#dedad3', rough: 0.84, ns: 0.85, envI: 0.45 });
      M.walnut = K.std({ map: 'walnut', nrm: 'walnut', tile: 1.3, color: '#e0d6cc', rough: 0.42, ns: 0.35, envI: 0.8 });
      M.slat = K.std({ map: 'walnut', tile: 0.9, color: '#cdbfb2', rough: 0.5, envI: 0.6 });
      M.trav = K.std({ map: 'travertine', nrm: 'travertine', tile: 2.4, rough: 0.7, ns: 0.6, envI: 0.5 });
      M.coping = K.std({ map: 'travertine', nrm: 'travertine', tile: 1.2, color: '#f6efe4', rough: 0.62, ns: 0.5, envI: 0.5 });
      M.teak = K.std({ map: 'teak', nrm: 'teak', tile: 1.1, rough: 0.58, ns: 0.5, envI: 0.5 });
      M.bou = K.std({ map: bou, color: '#ffffff', rough: 0.97, envI: 0.2 });
      M.cushion = K.std({ color: '#ece8e0', rough: 0.95, envI: 0.2, map: bou });
      M.cushionG = K.std({ color: '#8e8a84', rough: 0.95, envI: 0.2, map: bou });
      M.leather = K.std({ map: 'leather', nrm: 'leather', tile: 0.6, color: '#efe6d8', rough: 0.5, ns: 0.45, envI: 0.7 });
      M.cine = K.std({ map: 'leather', nrm: 'leather', tile: 0.5, color: '#5a3d2b', rough: 0.42, ns: 0.5, envI: 0.9 });
      M.bronze = K.std({ color: '#2c2723', metal: 0.75, rough: 0.36, envI: 1.0 });
      M.brass = K.std({ color: '#c8a066', metal: 1, rough: 0.27, envI: 1.1 });
      M.steel = K.std({ color: '#a7acb2', metal: 1, rough: 0.22, envI: 1.0 });
      M.lacquer = K.std({ color: '#060607', rough: 0.07, phys: true, cc: 1, ccr: 0.04, envI: 1.2 });
      M.nero = K.std({ map: black, rough: 0.1, envI: 1.1 });
      // the motor court: honed basalt slabs 1.2 x 0.6 m in a running bond, tight dark joints, a little tone variation
      const paver = K.ctex(512, 512, (c, im, w, h) => { const R = K.rng(77); c.fillStyle = '#1a1a1c'; c.fillRect(0, 0, w, h);
        for (let r = 0; r < 4; r++) for (let k = -1; k < 2; k++) { const x = (k + (r % 2) * 0.5) * 256, y = r * 128, v = 96 + R() * 34; c.fillStyle = `rgb(${v},${v - 2},${v - 5})`; c.fillRect(x + 2, y + 2, 252, 124);
          for (let i = 0; i < 260; i++) { const g = v + (R() - 0.5) * 34; c.fillStyle = `rgba(${g},${g},${g - 3},0.35)`; c.fillRect(x + 2 + R() * 250, y + 2 + R() * 122, 1 + R() * 3, 1 + R() * 2); } } }, { tile: 2.4 });
      M.pave = K.std({ map: paver, nrm: 'concrete', tile: 2.4, color: '#9a968f', rough: 0.5, ns: 0.55, envI: 0.7 });
      M.rock = K.std({ map: 'concrete', nrm: 'concrete', tile: 9, color: '#a39888', rough: 0.96, ns: 1.4, envI: 0.25 });
      M.soil = K.std({ map: grass, rough: 1, envI: 0.15 });
      M.render = K.std({ map: render, nrm: 'stucco', tile: 3, rough: 0.9, ns: 0.25, envI: 0.4 });
      M.rug = K.std({ map: rug, rough: 1, envI: 0.1 });
      M.fabric = K.std({ map: fab, rough: 0.97, envI: 0.1 });
      // the cinema carpet: deep wine wool with a woven lattice
      const crp = K.ctex(256, 256, (c, im, w, h) => { const R = K.rng(77); c.fillStyle = '#34131b'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = R(); c.fillStyle = v > 0.5 ? 'rgba(92,38,48,0.35)' : 'rgba(16,5,9,0.4)'; c.fillRect(R() * w, R() * h, 2, 2); }
        c.strokeStyle = 'rgba(150,104,70,0.2)'; c.lineWidth = 2; for (let i = -1; i < 3; i++) { c.beginPath(); c.moveTo(i * 128, 0); c.lineTo(i * 128 + 256, 256); c.stroke(); c.beginPath(); c.moveTo(i * 128 + 256, 0); c.lineTo(i * 128, 256); c.stroke(); }
        c.fillStyle = 'rgba(176,132,88,0.3)'; for (let x = 0; x <= 256; x += 64) for (let y = 0; y <= 256; y += 64) if (((x + y) / 64) % 2 === 0) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } }, { tile: 1.1 });
      M.carpet = K.std({ map: crp, rough: 1, envI: 0.08 });
      M.cineCeil = K.std({ color: '#0d0d12', rough: 1, envI: 0.05 });
      M.velvet = K.std({ color: '#050506', rough: 1, envI: 0 });
      M.gconc = K.std({ map: 'concrete', nrm: 'concrete', tile: 3.2, color: '#8d8a86', rough: 0.32, ns: 0.25, envI: 0.9 }); // polished garage slab
      M.fridgeIn = K.basic({ color: '#e8f2ff' }); M.fridgeIn.color.multiplyScalar(1.6);
      M.glass = K.glass({ tint: '#0b1013', op: 0.13, envI: 1.9 });
      M.glassB = K.glass({ tint: '#12201c', op: 0.2, envI: 1.4 });
      M.glassF = K.glass({ tint: '#2b2a26', op: 0.55, envI: 0.8, rough: 0.35 }); // frosted (service windows)
      const led = (hex, k) => { const m = K.basic({ color: hex }); m.color.multiplyScalar(k); return m; };
      M.ledW = led('#ffd9a8', 3.2); M.ledS = led('#ffe2bd', 1.6); M.ledC = led('#e9f1ff', 3.0); M.ledA = led('#ffb066', 2.2); M.down = led('#fff1dc', 5.5);
      M.globe = K.std({ color: '#f3d8b0', rough: 0.3, emissive: '#ffc98c', emI: 1.6, envI: 0.6 });
      M.windowWarm = K.basic({ color: '#ffcf96' }); M.windowWarm.color.multiplyScalar(0.55);
      M.black = K.std({ color: '#0d0d0f', rough: 0.55, envI: 0.4 });
      M.white = K.std({ color: '#f4f2ee', rough: 0.4, envI: 0.6 });
      M.water = K.std({ color: '#030608', rough: 0.03, metal: 0, envI: 1.6, vc: false }); // the reflecting pool
      return M;
    },

    /* ---------------------------------------------------------------- the house */
    build(T) {
      const C = this.C, K = KIT, M = this.M = this.mats(T), b = K.builder(), hi = this.q === 'high';
      const W = this.W, cam = this.camBoxes;
      const wall = (x0, z0, x1, z1, y0, y1, o) => { o = o || {}; if (o.walk !== false && y0 < 1.6) W.boxes.push([x0, z0, x1, z1]); if (o.cam !== false) cam.push([x0 - 0.05, y0, z0 - 0.05, x1 + 0.05, y1, z1 + 0.05]); };
      const slab = (key, x0, z0, x1, z1, y0, y1, o) => { b.box(key, x0, y0, z0, x1, y1, z1, o); if (!o || o.cam !== false) cam.push([x0, y0, z0, x1, y1, z1]); };
      this.anim = []; this.N = {};
      /* ---- floors ---- */
      const P = C.PIT, G = C.GR;
      b.box('floor', G.x0, -0.3, G.z0, G.x1, 0, P.z0); b.box('floor', G.x0, -0.3, P.z1, G.x1, 0, G.z1);
      b.box('floor', G.x0, -0.3, P.z0, P.x0, 0, P.z1); b.box('floor', P.x1, -0.3, P.z0, G.x1, 0, P.z1);
      const ib = P.band; // the step band and the pit floor
      b.box('floor', P.x0, -0.6, P.z0, P.x1, -0.225, P.z0 + ib); b.box('floor', P.x0, -0.6, P.z1 - ib, P.x1, -0.225, P.z1);
      b.box('floor', P.x0, -0.6, P.z0 + ib, P.x0 + ib, -0.225, P.z1 - ib); b.box('floor', P.x1 - ib, -0.6, P.z0 + ib, P.x1, -0.225, P.z1 - ib);
      b.box('floor', P.x0 + ib, -0.7, P.z0 + ib, P.x1 - ib, -0.45, P.z1 - ib);
      // toe-kick light under the top step nosing (the pit glows at its edges)
      for (const [x0, z0, x1, z1] of [[P.x0, P.z0, P.x1, P.z0 + 0.02], [P.x0, P.z1 - 0.02, P.x1, P.z1], [P.x0, P.z0, P.x0 + 0.02, P.z1], [P.x1 - 0.02, P.z0, P.x1, P.z1]]) b.box('ledS', x0, -0.05, z0, x1, -0.03, z1);
      b.box('floor', C.KD.x0, -0.3, C.KD.z0, C.KD.x1, 0, C.KD.z1);
      b.box('floor', C.VS.x0, -0.3, C.VS.z0, C.VS.x1, 0, C.VS.z1);
      b.box('gconc', C.GA.x0, -0.3, C.GA.z0, C.GA.x1, 0, C.GA.z1 + 0.3);
      b.box('carpet', C.CI.x0, -0.3, C.CI.z0, C.CI.x1, 0, C.CI.z1);
      b.box('carpet', C.CI.x0, 0, C.CI.z0 + 0.1, 13.3, 0.35, C.CI.z1 - 0.1); b.box('ledA', 13.3, 0.05, C.CI.z0 + 0.1, 13.32, 0.07, C.CI.z1 - 0.1);
      b.box('rug', P.x0 + 0.95, -0.449, P.z0 + 0.95, P.x1 - 0.95, -0.44, P.z1 - 0.95);
      /* ---- the great room shell ---- */
      // north wall (board-formed concrete), the header over the vestibule opening
      b.box('concrete', G.x0, 0, -8.35, 4.4, G.h, G.z0); wall(G.x0, -8.35, 4.4, G.z0, 0, G.h);
      b.box('plaster', 4.4, 3.3, -8.35, G.x1, G.h, G.z0); cam.push([4.4, 3.3, -8.35, G.x1, G.h, G.z0]);
      // the west wall above the kitchen (the upper box's east face) and the fireplace wall
      b.box('plaster', -6.2, 3.3, G.z0, G.x0, G.h, G.z1); cam.push([-6.2, 3.3, G.z0, G.x0, G.h, G.z1]);
      b.box('concrete', -6.35, 0, -5.2, -5.65, G.h, 0.2, { skip: 'px' }); wall(-6.35, -5.2, -5.65, 0.2, 0, G.h);
      // its east face with the firebox opening (z -3.5..-1.3, y 0.42..1.0)
      const fz0 = -3.5, fz1 = -1.3, fy0 = 0.42, fy1 = 1.0;
      b.quad('concrete', [[-5.65, 0, 0.2], [-5.65, 0, -5.2], [-5.65, fy0, -5.2], [-5.65, fy0, 0.2]]);
      b.quad('concrete', [[-5.65, fy1, 0.2], [-5.65, fy1, -5.2], [-5.65, G.h, -5.2], [-5.65, G.h, 0.2]]);
      b.quad('concrete', [[-5.65, fy0, 0.2], [-5.65, fy0, fz1], [-5.65, fy1, fz1], [-5.65, fy1, 0.2]]);
      b.quad('concrete', [[-5.65, fy0, fz0], [-5.65, fy0, -5.2], [-5.65, fy1, -5.2], [-5.65, fy1, fz0]]);
      b.box('black', -6.0, fy0, fz0, -5.66, fy0 + 0.01, fz1); b.box('black', -6.02, fy0, fz0, -6.0, fy1, fz1); b.box('black', -6.0, fy1 - 0.01, fz0, -5.66, fy1, fz1);
      b.box('black', -6.0, fy0, fz0 - 0.01, -5.66, fy1, fz0); b.box('black', -6.0, fy0, fz1, -5.66, fy1, fz1 + 0.01);
      b.box('steel', -5.75, fy0 + 0.01, fz0 + 0.04, -5.68, fy0 + 0.05, fz1 - 0.04); // the burner tray lip
      // the floating hearth bench
      b.box('concrete', -5.65, 0.06, -5.2, -5.15, 0.38, 0.2, { ao: 0.85 }); W.boxes.push([-5.65, -5.2, -5.15, 0.2]);
      b.box('ledS', -5.16, 0.05, -5.15, -5.15, 0.06, 0.15);
      // the east wall: walnut fins full height, the flush pivot door to the cinema (z -6.9..-5.7)
      const D = C.CIN_DOOR;
      b.box('walnut', 9.95, 0, G.z0, 10.2, G.h, D.z0); b.box('walnut', 9.95, 0, D.z1, 10.2, G.h, 2.0); b.box('walnut', 9.95, 3.0, D.z0, 10.2, G.h, D.z1);
      wall(9.95, G.z0, 10.45, D.z0, 0, G.h); wall(9.95, D.z1, 10.45, 2.0, 0, G.h); cam.push([9.95, 3.0, D.z0, 10.45, G.h, D.z1]);
      for (let z = G.z0 + 0.1; z < 1.95; z += 0.14) { if (z > D.z0 - 0.06 && z < D.z1 + 0.06) continue; if (z > -3.55 && z < 0.35) continue; b.box('slat', 9.89, 0, z, 9.95, G.h, z + 0.045); }
      // the art panel zone: a plaster gallery panel set into the fins (z -3.5..0.3)
      b.box('plaster', 9.9, 0, -3.55, 9.95, G.h, 0.35);
      // the cinema door leaf (pivot, flush walnut)
      const dg = new T.Group(); dg.position.set(10.08, 0, D.z0 + 0.25); this.scene.add(dg);
      const dm = new T.Mesh(new T.BoxGeometry(0.07, 2.98, D.z1 - D.z0 - 0.02), M.walnut); dm.position.set(0, 1.49, (D.z1 - D.z0) / 2 - 0.25); dm.castShadow = true; dm.receiveShadow = true; dm.userData.vlOwn = true; dg.add(dm);
      const dh = new T.Mesh(new T.BoxGeometry(0.03, 1.4, 0.03), M.bronze); dh.position.set(-0.06, 1.1, D.z1 - D.z0 - 0.38); dh.userData.vlOwn = true; dg.add(dh);
      this.N.cinDoor = dg; this.N.cinDoorA = 0;
      // the ceiling: a 0.5 m slab with three linear LED slots, the overhang to the south (z to 3.4)
      slab('ceil', -6.2, G.z0 - 0.35, 10.45, 3.4, G.h, G.h + 0.5);
      b.box('render', -6.2, G.h, 2.0, 10.45, G.h + 0.5, 3.4, { skip: 'ny' }); // the edge band outside
      for (const z of [-5.0, -1.6, 1.0]) b.box('ledW', -5.6, G.h - 0.012, z - 0.03, 9.4, G.h - 0.002, z + 0.03);
      // a cove along the north wall (indirect up-light grazing the concrete)
      b.box('ledW', 3.2, G.h - 0.25, -7.98, 9.8, G.h - 0.23, -7.9);
      // downlights in the overhang soffit
      for (let x = -5; x <= 9.5; x += 2.1) b.cyl('down', x, 6.399, 2.75, 0.07, 0.002, 12);
      /* ---- the mezzanine: slab, walnut fascia, glass balustrade, bronze cap ---- */
      slab('plaster', G.x0, G.z0, 3.0, -6.3, 3.0, 3.3);
      b.box('walnut', G.x0, 2.98, -6.32, 3.02, 3.32, -6.28);
      b.box('glassB', G.x0, 3.3, -6.31, 3.0, 4.38, -6.29); b.box('bronze', G.x0, 4.38, -6.33, 3.0, 4.42, -6.27); b.box('glassB', 2.98, 3.3, G.z0, 3.0, 4.38, -6.3);
      for (let x = -5.2; x <= 2.4; x += 1.25) b.cyl('down', x, 2.999, -7.15, 0.05, 0.002, 10);
      /* ---- the bar alcove: back-bar (backlit onyx + bottles), Nero counter with a lit onyx front, stools ---- */
      b.box('walnut', -4.6, 0, -7.98, 1.2, 0.9, -7.55, { ao: 0.7 }); b.box('nero', -4.62, 0.9, -7.99, 1.22, 0.94, -7.5);
      this.N.backbar = this.onyxPanel(T, -4.5, 1.05, -7.97, 5.6, 1.85, 'z');
      for (const y of [1.45, 1.95, 2.45]) b.box('bronze', -4.5, y, -7.96, 1.1, y + 0.02, -7.62);
      b.box('nero', -4.25, 1.06, -6.66, 0.85, 1.12, -5.94); b.box('walnut', -4.2, 0, -6.6, 0.8, 1.06, -6.5, { ao: 0.7 });
      this.N.barFront = this.onyxPanel(T, -4.2, 0.08, -5.96, 5.0, 0.96, 'z+');
      b.box('ledA', -4.2, 0.02, -5.99, 0.8, 0.035, -5.95);
      W.boxes.push([-4.3, -8.0, 0.9, -5.92]); cam.push([-4.3, 0, -6.7, 0.9, 1.12, -5.92]);
      for (let i = 0; i < 4; i++) { const x = -3.4 + i * 1.15; b.cyl('bronze', x, 0, -5.42, 0.2, 0.012, 20); b.cyl('bronze', x, 0, -5.42, 0.025, 0.72, 8); b.cyl('leather', x, 0.72, -5.42, 0.21, 0.07, 20); b.geo('bronze', new T.TorusGeometry(0.17, 0.008, 6, 20), [x, 0.3, -5.42, 0, Math.PI / 2]); W.circles.push([x, -5.42, 0.2]); }
      // bottles and glasses on the counter
      this.N.bottles = [];
      for (let i = 0; i < 5; i++) { const x = -3.9 + i * 0.22; b.cyl('nero', x, 1.12, -6.3, 0.035, 0.26, 10); }
      /* ---- the sunken lounge: an L of built-in sofas (bouclé), cushions, a travertine block table, side lamps ---- */
      const sy = -0.45, sx1 = P.x1 - ib, sz0 = P.z0 + ib;
      b.box('bou', sx1 - 0.95, sy, sz0, sx1, sy + 0.42, P.z1 - ib - 0.1, { ao: 0.6 }); b.box('bou', sx1 - 0.25, sy + 0.42, sz0, sx1, sy + 0.86, P.z1 - ib - 0.1);
      b.box('bou', P.x0 + ib + 0.1, sy, sz0, sx1 - 0.95, sy + 0.42, sz0 + 0.95, { ao: 0.6 }); b.box('bou', P.x0 + ib + 0.1, sy + 0.42, sz0, sx1 - 0.25, sy + 0.86, sz0 + 0.25);
      W.boxes.push([sx1 - 0.95, sz0, sx1, P.z1 - ib - 0.1, -0.03], [P.x0 + ib + 0.1, sz0, sx1 - 0.95, sz0 + 0.95, -0.03]);
      for (let i = 0; i < 4; i++) b.box('cushion', sx1 - 0.92, sy + 0.42, sz0 + 1.05 + i * 0.86, sx1 - 0.3, sy + 0.56, sz0 + 1.85 + i * 0.86, { ry: 0.02 * (i - 1.5) });
      for (let i = 0; i < 4; i++) b.box('cushion', P.x0 + ib + 0.2 + i * 0.9, sy + 0.42, sz0 + 0.3, P.x0 + ib + 1.0 + i * 0.9, sy + 0.56, sz0 + 0.92);
      for (const [x, z, ry] of [[sx1 - 0.42, sz0 + 0.55, 0.6], [sx1 - 0.35, -0.6, -0.25], [-2.2, sz0 + 0.35, 0.1]]) b.box('cushionG', x - 0.22, sy + 0.5, z - 0.08, x + 0.22, sy + 0.9, z + 0.08, { ry });
      b.box('trav', -1.6, sy, -2.55, 0.5, sy + 0.36, -1.25, { ao: 0.55 }); W.boxes.push([-1.6, -2.55, 0.5, -1.25, -0.09]);
      b.box('brass', -0.6, sy + 0.36, -2.0, -0.2, sy + 0.42, -1.85); b.cyl('nero', 0.1, sy + 0.36, -1.6, 0.11, 0.05, 20);
      // a floor lamp in the corner (bronze arc, linen drum)
      b.cyl('bronze', sx1 - 0.5, sy, sz0 + 0.4, 0.16, 0.02, 20); b.cyl('bronze', sx1 - 0.5, sy, sz0 + 0.4, 0.012, 1.7, 6); b.cyl('globe', sx1 - 0.5, sy + 1.55, sz0 + 0.4, 0.2, 0.28, 24, { open: true });
      /* ---- the piano (lacquer) by the glass ---- */
      const pg = new T.Group(); pg.position.set(7.8, 0, -0.4); pg.rotation.y = -0.35;
      const pianoShape = new T.Shape(); pianoShape.moveTo(-0.75, -0.8); pianoShape.lineTo(0.75, -0.8); pianoShape.lineTo(0.75, 0.25); pianoShape.bezierCurveTo(0.75, 0.9, 0.2, 1.0, 0.1, 1.2); pianoShape.bezierCurveTo(0.0, 1.5, -0.2, 1.75, -0.75, 1.75); pianoShape.lineTo(-0.75, -0.8);
      const pgeo = new T.ExtrudeGeometry(pianoShape, { depth: 0.32, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 18 }); pgeo.rotateX(Math.PI / 2); pgeo.translate(0, 1.0, 0);
      const pm = new T.Matrix4().makeRotationY(-0.35).setPosition(7.8, 0, -0.4);
      b.geo('lacquer', pgeo, pm); pgeo.dispose();
      const pmat = (x, y, z, w, h, d, key) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); b.geo(key, g, pm); g.dispose(); };
      pmat(0, 0.6, -0.92, 1.5, 0.08, 0.28, 'lacquer'); pmat(0, 0.66, -0.93, 1.36, 0.03, 0.16, 'white'); pmat(0, 0.69, -0.86, 1.36, 0.008, 0.06, 'black');
      for (const [x, z] of [[-0.65, -0.65], [0.65, -0.65], [-0.45, 1.5]]) pmat(x, 0, z, 0.09, 0.68, 0.09, 'lacquer');
      pmat(0, 0, -0.55, 0.3, 0.06, 0.3, 'brass'); pmat(0, 0, -1.25, 0.9, 0.48, 0.35, 'lacquer');
      W.boxes.push([7.0, -1.6, 8.8, 1.2]);
      /* ---- the art: a large canvas (painted here) with a picture light ---- */
      this.N.art = this.artPanel(T, 9.88, 2.8, -1.6, 3.4, 2.6);
      b.box('brass', 9.7, 4.25, -2.6, 9.86, 4.29, -0.6); // the picture light bar
      b.box('ledW', 9.72, 4.24, -2.55, 9.8, 4.25, -0.65);
      // a sculpture on a plinth
      b.box('plaster', 8.4, 0, -5.1, 9.0, 0.95, -4.5, { ao: 0.75 }); W.boxes.push([8.35, -5.15, 9.05, -4.45]);
      b.geo('bronze', new T.TorusKnotGeometry(0.17, 0.045, 80, 10, 2, 3), [8.7, 1.27, -4.8, 0.4]);
      /* ---- the south glass wall (jumbo panes, bronze mullions, a transom at the mezzanine line; sliders open 0.8..6.2) ---- */
      const mull = (x, y0, y1) => b.box('bronze', x - 0.03, y0, 1.94, x + 0.03, y1, 2.06);
      for (const x of [-6, -3.4, -0.8, 0.8, 6.2, 8.1, 10]) mull(x, 0, G.h);
      b.box('bronze', -6, 3.27, 1.94, 10, 3.33, 2.06); b.box('bronze', -6, 0, 1.94, 10, 0.03, 2.06); b.box('bronze', -6, G.h - 0.04, 1.94, 10, G.h, 2.06);
      const pane = (x0, x1, y0, y1, z) => b.box('glass', x0, y0, (z || 2) - 0.008, x1, y1, (z || 2) + 0.008);
      for (const [x0, x1] of [[-6, -3.4], [-3.4, -0.8], [-0.8, 0.8], [6.2, 8.1], [8.1, 10]]) { pane(x0 + 0.03, x1 - 0.03, 0.03, 3.27); pane(x0 + 0.03, x1 - 0.03, 3.33, G.h - 0.04); }
      pane(0.83, 6.17, 3.33, G.h - 0.04);
      pane(6.25, 8.05, 0.03, 3.27, 1.86); pane(6.3, 8.0, 0.03, 3.27, 1.78); mull(6.2, 0, 3.27); // the open sliders stacked
      wall(-6, 1.9, 0.8, 2.1, 0, G.h); wall(6.2, 1.9, 10, 2.1, 0, G.h); cam.push([0.8, 3.27, 1.9, 6.2, G.h, 2.1]);
      b.box('bronze', 0.8, -0.005, 1.97, 6.2, 0.004, 2.03); // the flush track
      /* ---- the kitchen + dining ---- */
      const KD = C.KD;
      b.box('plaster', KD.x0 - 0.3, 0, KD.z0, KD.x0, KD.h, KD.z1); wall(KD.x0 - 0.3, KD.z0, KD.x0, KD.z1, 0, KD.h);
      b.box('concrete', KD.x0, 0, KD.z0 - 0.35, KD.x1, KD.h, KD.z0); wall(KD.x0, KD.z0 - 0.35, KD.x1, KD.z0, 0, KD.h);
      slab('ceil', KD.x0 - 0.3, KD.z0 - 0.35, KD.x1, KD.z1 + 0.1, KD.h, KD.h + 0.3);
      for (const z of [-5.6, -1.2]) b.box('ledW', KD.x0 + 0.6, KD.h - 0.012, z - 0.025, KD.x1 - 0.6, KD.h - 0.002, z + 0.025);
      // the tall walnut wall: fridge (two doors), ovens, the cooking niche (marble splash, floating shelf), tall stores
      const kz = KD.z0, kd = 0.66;
      b.box('walnut', KD.x0, 0, kz, -14.9, 3.0, kz + kd, { skip: 'pz' }); b.box('walnut', -14.85, 0, kz, -13.7, 3.0, kz + kd);
      b.box('black', -14.6, 0.85, kz + kd, -13.95, 1.5, kz + kd + 0.005); b.box('black', -14.6, 1.6, kz + kd, -13.95, 2.1, kz + kd + 0.005); b.box('ledC', -14.5, 1.47, kz + kd + 0.004, -14.05, 1.48, kz + kd + 0.006);
      b.box('walnut', -13.6, 0.08, kz, -9.1, 0.88, kz + kd, { ao: 0.7 }); b.box('black', -13.6, 0, kz + 0.06, -9.1, 0.08, kz + kd - 0.06);
      b.box('floor', -13.62, 0.88, kz, -9.08, 0.92, kz + kd + 0.02); b.box('floor', -13.6, 0.92, kz, -9.1, 1.55, kz + 0.03);
      b.box('walnut', -13.6, 1.55, kz, -9.1, 1.6, kz + 0.32); b.box('ledW', -13.5, 1.545, kz + 0.25, -9.2, 1.55, kz + 0.29);
      b.box('walnut', -13.6, 1.95, kz, -9.1, 3.0, kz + 0.38);
      b.box('walnut', -9.0, 0, kz, -6.5, 3.0, kz + kd);
      for (let x = -16.95; x < -6.5; x += 0.6) { if (x > -13.65 && x < -9.05) continue; b.box('bronze', x + 0.27, 0.9, kz + kd, x + 0.29, 1.6, kz + kd + 0.025); } // slim pulls
      b.box('walnut', KD.x0, 3.0, kz, -6.5, KD.h, kz + 0.4, { c: 0.85 });
      W.boxes.push([KD.x0, kz, -6.5, kz + kd + 0.04]); cam.push([KD.x0, 0, kz, -6.5, 3.0, kz + kd]);
      // the fridge interior (shown when the doors open) and its two door leaves (pivot at the outer edges)
      b.box('fridgeIn', -16.35, 0.1, kz + 0.04, -14.95, 2.85, kz + 0.06);
      for (let i = 0; i < 4; i++) b.box('glassB', -16.35, 0.55 + i * 0.55, kz + 0.06, -14.95, 0.57 + i * 0.55, kz + kd - 0.08);
      for (let i = 0; i < 7; i++) b.cyl(i % 3 ? 'nero' : 'brass', -16.2 + i * 0.18, 1.12, kz + 0.32, 0.04, 0.3, 8);
      const fd = (px, sgn) => { const g = new T.Group(); g.position.set(px, 0, kz + kd); this.scene.add(g); const m = new T.Mesh(new T.BoxGeometry(0.7, 2.9, 0.06), M.walnut); m.position.set(sgn * 0.35, 1.5, 0.03); m.castShadow = true; m.receiveShadow = true; m.userData.vlOwn = true; g.add(m);
        const hb = new T.Mesh(new T.BoxGeometry(0.02, 0.9, 0.025), M.bronze); hb.position.set(sgn * 0.66, 1.25, 0.07); hb.userData.vlOwn = true; g.add(hb); return g; };
      this.N.fridge = [fd(-16.4, 1), fd(-14.9, -1)];
      // the island: waterfall marble over walnut, a black-glass induction top, three stools
      b.box('floor', -12.6, 0.88, -4.9, -8.4, 0.94, -3.7); b.box('floor', -12.6, 0, -4.9, -12.54, 0.88, -3.7); b.box('floor', -8.46, 0, -4.9, -8.4, 0.88, -3.7);
      b.box('walnut', -12.5, 0.1, -4.8, -8.5, 0.88, -3.95, { ao: 0.65 });
      b.box('lacquer', -11.6, 0.94, -4.75, -10.6, 0.945, -4.25);
      W.boxes.push([-12.65, -4.95, -8.35, -3.65]); cam.push([-12.6, 0, -4.9, -8.4, 0.94, -3.7]);
      for (let i = 0; i < 3; i++) { const x = -11.7 + i * 1.25; b.cyl('bronze', x, 0, -3.25, 0.18, 0.012, 18); b.cyl('bronze', x, 0, -3.25, 0.022, 0.66, 8); b.cyl('leather', x, 0.66, -3.25, 0.2, 0.07, 20); W.circles.push([x, -3.25, 0.18]); }
      // pendants over the island: blown-glass globes on bronze rods
      for (let i = 0; i < 3; i++) { const x = -11.9 + i * 1.5; b.cyl('bronze', x, 2.18, -4.3, 0.006, KD.h - 2.18, 6); b.geo('globe', new T.SphereGeometry(0.17, 20, 14), [x, 2.05, -4.3]); b.cyl('bronze', x, 2.2, -4.3, 0.05, 0.05, 12); }
      // dining: a walnut slab table on two slab legs, eight chairs, a linear pendant
      b.box('walnut', -12.9, 0.72, -0.58, -8.7, 0.77, 0.58); b.box('walnut', -12.5, 0, -0.45, -12.44, 0.72, 0.45, { ao: 0.6 }); b.box('walnut', -9.16, 0, -0.45, -9.1, 0.72, 0.45, { ao: 0.6 });
      W.boxes.push([-12.9, -0.58, -8.7, 0.58]);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const x = -12.3 + i * 1.05, z = s * 0.95; b.box('walnut', x - 0.24, 0.0, z - 0.22, x + 0.24, 0.42, z + 0.22, { ao: 0.6, skip: 'ny' }); b.box('cushion', x - 0.23, 0.42, z - 0.21, x + 0.23, 0.48, z + 0.21); b.box('walnut', x - 0.24, 0.42, z + s * 0.17, x + 0.24, 0.88, z + s * 0.22); W.circles.push([x, z, 0.24]); }
      b.box('bronze', -12.6, 1.86, -0.04, -9.0, 1.9, 0.04); b.box('ledW', -12.55, 1.857, -0.02, -9.05, 1.86, 0.02); b.cyl('bronze', -12.3, 1.9, 0, 0.004, KD.h - 1.9, 4); b.cyl('bronze', -9.3, 1.9, 0, 0.004, KD.h - 1.9, 4);
      // kitchen glass wall
      for (const x of [-17, -14.25, -11.5, -8.75, -6]) b.box('bronze', x - 0.03, 0, 1.94, x + 0.03, KD.h, 2.06);
      b.box('bronze', KD.x0, 0, 1.94, KD.x1, 0.03, 2.06);
      for (const [x0, x1] of [[-17, -14.25], [-14.25, -11.5], [-11.5, -8.75], [-8.75, -6]]) pane(x0 + 0.03, x1 - 0.03, 0.03, KD.h);
      wall(KD.x0, 1.9, KD.x1, 2.1, 0, KD.h);
      /* ---- the vestibule: concrete, the walnut pivot door, a sidelight, the glass wall into the garage ---- */
      const VS = C.VS, DR = C.DOOR;
      b.box('concrete', VS.x0 - 0.2, 0, VS.z0, VS.x0, VS.h, G.z0 - 0.35); wall(VS.x0 - 0.2, VS.z0, VS.x0, G.z0 - 0.35, 0, VS.h);
      slab('ceil', VS.x0 - 0.2, -15.0, VS.x1, VS.z1 - 0.35, VS.h, VS.h + 0.32);
      b.box('render', VS.x0 - 0.2, VS.h, -15.0, VS.x1, VS.h + 0.32, -14.9);
      b.box('concrete', VS.x0, 0, VS.z0 - 0.22, DR.x0, VS.h, VS.z0); b.box('concrete', 9.85, 0, VS.z0 - 0.22, VS.x1 + 0.1, VS.h, VS.z0); b.box('concrete', DR.x0, 3.0, VS.z0 - 0.22, 9.85, VS.h, VS.z0);
      wall(VS.x0, VS.z0 - 0.22, DR.x0, VS.z0, 0, VS.h); wall(DR.x1, VS.z0 - 0.22, VS.x1 + 0.1, VS.z0, 0, VS.h);
      b.box('bronze', DR.x1, 0, VS.z0 - 0.14, DR.x1 + 0.05, 3.0, VS.z0 - 0.08); b.box('glass', DR.x1 + 0.05, 0, VS.z0 - 0.12, 9.85, 3.0, VS.z0 - 0.1); b.box('bronze', DR.x1, 2.96, VS.z0 - 0.14, 9.85, 3.0, VS.z0 - 0.08);
      for (let x = VS.x0 + 0.8; x < 9.6; x += 1.4) b.cyl('down', x, VS.h - 0.001, -13.9, 0.06, 0.002, 10);
      for (let x = VS.x0 + 0.8; x < 9.6; x += 1.6) b.cyl('down', x, VS.h - 0.001, -10.2, 0.06, 0.002, 10);
      const pv = new T.Group(); pv.position.set(DR.x0 + 0.32, 0, VS.z0 - 0.11); this.scene.add(pv);
      const pvm = new T.Mesh(new T.BoxGeometry(DR.x1 - DR.x0 - 0.02, 2.98, 0.09), M.walnut); pvm.position.set((DR.x1 - DR.x0) / 2 - 0.32, 1.49, 0); pvm.castShadow = true; pvm.receiveShadow = true; pvm.userData.vlOwn = true; pv.add(pvm);
      const pvh = new T.Mesh(new T.BoxGeometry(0.035, 1.8, 0.05), M.brass); pvh.position.set(DR.x1 - DR.x0 - 0.5, 1.2, -0.07); pvh.userData.vlOwn = true; pv.add(pvh);
      this.N.pivot = pv; this.N.pivotA = 0;
      // the console + a ceramic bowl, and the glass wall to the garage with its slider open (z -11..-9.6)
      b.box('walnut', VS.x0 + 0.02, 0.78, -11.9, VS.x0 + 0.45, 0.84, -9.0); b.box('walnut', VS.x0 + 0.02, 0, -11.9, VS.x0 + 0.06, 0.78, -9.0, { ao: 0.6 });
      b.geo('white', new T.SphereGeometry(0.2, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), [VS.x0 + 0.24, 1.05, -10.4]);
      W.boxes.push([VS.x0, -11.9, VS.x0 + 0.47, -9.0]);
      for (const z of [VS.z0, -11.0, -9.6, VS.z1 - 0.35]) b.box('bronze', 9.97, 0, z - 0.03, 10.03, VS.h, z + 0.03);
      b.box('glass', 9.99, 0, VS.z0, 10.01, VS.h, -11.0); b.box('glass', 9.99, 0, -9.6, 10.01, VS.h, VS.z1 - 0.35); b.box('glass', 9.88, 0, -10.95, 9.9, VS.h - 0.02, -9.65); // the slider parked
      wall(9.95, VS.z0, 10.05, -11.0, 0, VS.h); wall(9.95, -9.6, 10.05, VS.z1 - 0.35, 0, VS.h);
      /* ---- the garage: polished slab, concrete, a lit glass sectional door, linear LEDs, the two cars ---- */
      const GA = C.GA;
      b.box('concrete', GA.x1, 0, GA.z0, GA.x1 + 0.3, GA.h, GA.z1 + 0.3); wall(GA.x1, GA.z0, GA.x1 + 0.3, GA.z1 + 0.3, 0, GA.h);
      slab('ceil', GA.x0, GA.z0 - 0.1, GA.x1 + 0.3, GA.z1 + 0.3, GA.h, GA.h + 0.35);
      b.box('render', GA.x0, GA.h, GA.z0 - 0.1, GA.x1 + 0.3, GA.h + 0.35, GA.z0, { skip: 'ny' });
      b.box('concrete', 9.85, VS.h, VS.z0, 10.05, GA.h, GA.z1 + 0.3); b.box('concrete', 9.85, 0, GA.z0, 10.05, GA.h, VS.z0); wall(9.85, GA.z0, 10.05, VS.z0, 0, GA.h);
      for (const z of [-13.8, -11.6, -9.4]) b.box('ledC', GA.x0 + 0.6, GA.h - 0.012, z - 0.03, GA.x1 - 0.6, GA.h - 0.002, z + 0.03);
      for (let x = GA.x0; x <= GA.x1 + 0.01; x += 2.5) b.box('bronze', x - 0.03, 0, GA.z0 - 0.06, x + 0.03, 3.25, GA.z0 + 0.06);
      for (let y = 0; y <= 3.25; y += 0.65) b.box('bronze', GA.x0, y - 0.02, GA.z0 - 0.06, GA.x1, y + 0.02, GA.z0 + 0.06);
      b.box('glass', GA.x0, 0, GA.z0 - 0.01, GA.x1, 3.25, GA.z0 + 0.01); b.box('concrete', GA.x0, 3.25, GA.z0 - 0.06, GA.x1 + 0.3, GA.h, GA.z0 + 0.06);
      wall(GA.x0, GA.z0 - 0.1, GA.x1, GA.z0 + 0.1, 0, GA.h);
      b.box('concrete', GA.x0, 0, GA.z1, GA.x1 + 0.3, GA.h, GA.z1 + 0.26); wall(GA.x0, GA.z1, GA.x1 + 0.3, GA.z1 + 0.3, 0, GA.h);
      // a tool wall: perforated black panel with a few objects; a wall-mounted charger with a blue LED
      b.box('black', 19.95, 0.9, -14.2, 20.0, 2.4, -10.2); b.box('ledC', 19.94, 0.9, -12.95, 19.96, 2.4, -12.9);
      /* ---- the cinema: acoustic fabric, a black-velvet screen wall, the star ceiling, six recliners, the projector ---- */
      const CI = C.CI;
      b.box('fabric', 10.2, 0, CI.z0, 10.45, CI.h, D.z0); b.box('fabric', 10.2, 0, D.z1, 10.45, CI.h, CI.z1); b.box('fabric', 10.2, 3.0, D.z0, 10.45, CI.h, D.z1);
      b.box('fabric', CI.x0, 0, CI.z1, CI.x1 + 0.3, CI.h, CI.z1 + 0.3); wall(CI.x0, CI.z1, CI.x1 + 0.3, CI.z1 + 0.3, 0, CI.h);
      b.box('fabric', CI.x0, 0, CI.z0 - 0.04, CI.x1 + 0.3, CI.h, CI.z0, { skip: 'nz' }); wall(CI.x0, CI.z0 - 0.3, CI.x1 + 0.3, CI.z0, 0, CI.h);
      b.box('velvet', CI.x1 - 0.3, 0, CI.z0, CI.x1 + 0.3, CI.h, CI.z1); wall(CI.x1 - 0.3, CI.z0, CI.x1 + 0.3, CI.z1, 0, CI.h);
      slab('cineCeil', CI.x0, CI.z0 - 0.3, CI.x1 + 0.3, CI.z1 + 0.3, CI.h, CI.h + 0.3);
      // the exterior of the cinema box + its roof edge (seen from the terrace)
      b.box('concrete', CI.x0 - 0.2, 0, CI.z1 + 0.3, CI.x1 + 0.3, CI.h + 0.3, CI.z1 + 0.32, { skip: 'nz' });
      b.box('concrete', CI.x1 + 0.3, 0, CI.z0 - 0.3, CI.x1 + 0.32, CI.h + 0.3, CI.z1 + 0.32, { skip: 'nx' });
      b.box('render', 10.0, CI.h + 0.3, CI.z0 - 0.3, CI.x1 + 0.35, CI.h + 0.55, CI.z1 + 0.4);
      // wall sconces on both side walls: a bronze blade with a light slot up and down (their washes are decals, dimmed for the pitch)
      this.N.sconce = [];
      for (const [zw, s] of [[CI.z0, 1], [CI.z1, -1]]) for (const x of [11.7, 13.5, 15.3, 16.9]) {
        b.box('walnut', x - 0.2, 0.1, s > 0 ? zw : zw - 0.03, x + 0.2, CI.h - 0.16, s > 0 ? zw + 0.03 : zw);
        b.box('bronze', x - 0.2, 0, s > 0 ? zw : zw - 0.035, x + 0.2, 0.1, s > 0 ? zw + 0.035 : zw);
        b.box('bronze', x - 0.05, 1.82, s > 0 ? zw + 0.03 : zw - 0.1, x + 0.05, 2.18, s > 0 ? zw + 0.1 : zw - 0.03);
        b.box('ledA', x - 0.04, 2.18, s > 0 ? zw + 0.042 : zw - 0.088, x + 0.04, 2.187, s > 0 ? zw + 0.088 : zw - 0.042);
        b.box('ledA', x - 0.04, 1.813, s > 0 ? zw + 0.042 : zw - 0.088, x + 0.04, 1.82, s > 0 ? zw + 0.088 : zw - 0.042);
        this.N.sconce.push([x, zw + s * 0.034, s]);
      }
      // a recessed cove where the side walls meet the star ceiling (a warm line of light grazing the fabric)
      for (const [zw, s] of [[CI.z0, 1], [CI.z1, -1]]) {
        b.box('cineCeil', CI.x0 + 0.05, CI.h - 0.16, s > 0 ? zw : zw - 0.16, CI.x1 - 0.3, CI.h, s > 0 ? zw + 0.16 : zw);
        b.box('ledA', CI.x0 + 0.1, CI.h - 0.168, s > 0 ? zw + 0.11 : zw - 0.14, CI.x1 - 0.35, CI.h - 0.16, s > 0 ? zw + 0.14 : zw - 0.11);
      }
      // the riser front LED + aisle step lights are in the floors above; the seats
      this.N.seats = [];
      for (const [sx, sz, sy2] of C.SEATS) this.recliner(b, T, sx, sz, sy2 - 0.44);
      // the projector in its hush box at the back wall
      b.box('black', 10.45, 2.55, -3.6, 10.95, 2.95, -2.9); b.cyl('glassB', 10.95, 2.75, -3.25, 0.06, 0.04, 16, { ry: 0 });
      /* ---- the upper box (white render), its glazing band, the service block below it (north) ---- */
      const U = C.UP;
      b.box('render', U.x0 - 0.2, U.y0, U.z0, U.x1, U.y1, U.z1, { skip: '' }); cam.push([U.x0 - 0.2, U.y0, U.z0, U.x1, U.y1, U.z1]);
      // the ribbon window on its south face with a warm room behind sheer curtains, and on its west face
      this.N.ribbon = this.roomGlow(T, U.x0 + 0.6, U.y0 + 0.75, U.z1 + 0.012, U.x1 - U.x0 - 1.2, 1.7, 'z');
      for (let x = U.x0 + 0.6; x <= U.x1 - 0.55; x += 2.7) b.box('bronze', x - 0.03, U.y0 + 0.7, U.z1, x + 0.03, U.y0 + 2.5, U.z1 + 0.05);
      b.box('bronze', U.x0 + 0.55, U.y0 + 0.7, U.z1, U.x1 - 0.55, U.y0 + 0.75, U.z1 + 0.05); b.box('bronze', U.x0 + 0.55, U.y0 + 2.45, U.z1, U.x1 - 0.55, U.y0 + 2.5, U.z1 + 0.05);
      // the cantilever soffit over the outdoor lounge: downlights
      for (let x = U.x0 + 1.2; x < U.x1 - 0.8; x += 2.2) for (const z of [3.2, 4.7]) b.cyl('down', x, U.y0 - 0.001, z, 0.06, 0.002, 10);
      b.box('render', U.x0 - 0.2, 0, U.z0, U.x1, U.y0, C.KD.z0 - 0.35); wall(U.x0 - 0.2, U.z0, U.x1, C.KD.z0 - 0.35, 0, U.y0);
      this.roomGlow(T, U.x1 + 0.012, 0.9, -13.5, 3.2, 0.9, 'x', 0.35);
      /* ---- the terrace: travertine, the coping, the infinity edge, glass balustrades, loungers, the covered lounge ---- */
      const PO = C.POOL, E = C.EDGE;
      b.box('trav', -19.5, -0.3, 2.0, 21.5, 0, PO.z0 - 0.4); b.box('trav', -19.5, -0.3, PO.z0 - 0.4, PO.x0 - 0.4, 0, E); b.box('trav', PO.x1 + 0.4, -0.3, PO.z0 - 0.4, 21.5, 0, E);
      b.box('trav', -19.5, -0.3, 2.0, -6.2, 0, 2.0); // (no-op seam guard)
      b.box('coping', PO.x0 - 0.4, -0.3, PO.z0 - 0.4, PO.x1 + 0.4, 0.01, PO.z0); b.box('coping', PO.x0 - 0.4, -0.3, PO.z0, PO.x0, 0.01, PO.z1); b.box('coping', PO.x1, -0.3, PO.z0, PO.x1 + 0.4, 0.01, PO.z1);
      b.box('black', PO.x0, -0.52, PO.z1, PO.x1, -0.07, PO.z1 + 0.08); // the vanishing weir lip
      b.box('rock', PO.x0 - 0.4, -1.8, PO.z1 + 0.08, PO.x1 + 0.4, -0.5, PO.z1 + 0.7); b.box('coping', PO.x0 - 0.4, -0.3, PO.z1, PO.x0, 0.01, E); b.box('coping', PO.x1, -0.3, PO.z1, PO.x1 + 0.4, 0.01, E);
      // the deck edge band + the drop
      b.box('rock', -19.5, -6, E, PO.x0 - 0.4, -0.3, E + 0.4); b.box('rock', PO.x1 + 0.4, -6, E, 21.5, -0.3, E + 0.4);
      const bal = (x0, z0, x1, z1) => { b.box('glassB', x0, 0, z0, x1, 1.08, z1); b.box('bronze', x0 - 0.01, 0, z0 - 0.02, x1 + 0.01, 0.06, z1 + 0.02); wall(x0, z0, x1, z1, 0, 1.08, { cam: false }); };
      bal(-19.4, E - 0.12, PO.x0 - 0.4, E - 0.1); bal(PO.x1 + 0.4, E - 0.12, 21.4, E - 0.1); bal(-19.42, 2.1, -19.4, E - 0.1); bal(21.4, 2.1, 21.42, E - 0.1);
      // step lights along the deck edge (tiny warm bricks) and their pools
      this.N.stepL = [];
      for (let x = -18.5; x < 21; x += 2.4) { if (x > PO.x0 - 1 && x < PO.x1 + 1) continue; b.box('ledW', x - 0.08, 0.002, E - 0.4, x + 0.08, 0.012, E - 0.36); this.N.stepL.push([x, E - 0.5]); }
      // loungers (teak + white cushions) facing the sea, side tables, a closed umbrella
      for (let i = 0; i < 4; i++) { const x = -13.6 + i * 2.0; this.lounger(b, T, x, 9.2); W.boxes.push([x - 0.4, 8.1, x + 0.4, 10.3]); if (i % 2) { b.cyl('teak', x - 1.0, 0, 9.8, 0.22, 0.42, 16); W.circles.push([x - 1.0, 9.8, 0.22]); } }
      b.cyl('bronze', -16.8, 0, 9.2, 0.3, 0.05, 20); b.cyl('teak', -16.8, 0, 9.2, 0.025, 2.6, 8); b.cyl('cushion', -16.8, 1.0, 9.2, 0.09, 1.5, 16, { r2: 0.02 }); W.circles.push([-16.8, 9.2, 0.3]);
      // the covered outdoor lounge under the cantilever: an L sofa, a long fire table, an outdoor rug
      b.box('rug', -15.6, 0.001, 2.5, -8.2, 0.008, 5.3, { c: 0.75 });
      b.box('teak', -15.4, 0, 2.6, -14.5, 0.36, 5.2, { ao: 0.6 }); b.box('cushionG', -15.35, 0.36, 2.65, -14.55, 0.52, 5.15); b.box('cushionG', -15.4, 0.52, 2.65, -15.15, 0.88, 5.15);
      b.box('teak', -14.5, 0, 4.4, -9.6, 0.36, 5.2, { ao: 0.6 }); b.box('cushionG', -14.5, 0.36, 4.45, -9.65, 0.52, 5.15); b.box('cushionG', -14.5, 0.52, 4.95, -9.65, 0.88, 5.2);
      W.boxes.push([-15.45, 2.55, -14.45, 5.25], [-14.5, 4.35, -9.55, 5.25]);
      b.box('concrete', -13.6, 0, 3.05, -10.4, 0.38, 3.75, { ao: 0.7 }); b.box('black', -13.3, 0.38, 3.25, -10.7, 0.39, 3.55); W.boxes.push([-13.6, 3.05, -10.4, 3.75]);
      b.box('glassB', -13.35, 0.39, 3.22, -10.65, 0.62, 3.23); b.box('glassB', -13.35, 0.39, 3.57, -10.65, 0.62, 3.58);
      /* ---- grounds: the motor court, the courtyard garden, planting beds, the driveway, the cliff ---- */
      b.box('pave', -6.2, -0.3, -36, 24, 0, VS.z0 - 0.22); b.box('pave', 10, -0.3, GA.z0, 24, 0, -7.9);
      b.box('soil', -19.5, -0.3, -36, -6.2, 0, U.z0); b.box('soil', -6.2, -0.3, VS.z0 - 0.22, VS.x0 - 0.2, -0.02, G.z0 - 0.35);
      b.box('soil', 20.3, -0.3, -7.9, 21.5, 0, 2.0); b.box('soil', -19.5, -0.3, U.z0, U.x0 - 0.2, 0, 2.0);
      b.box('soil', -19.5, -0.3, 2.0, -17.6, 0.12, E - 0.5); W.boxes.push([-19.5, 2.0, -17.6, E - 0.5, 0.12]);
      // the reflecting pool along the entry path, stepping stones over it
      b.box('black', 1.6, -0.25, -30, 4.2, -0.06, -14.2); b.box('coping', 1.4, -0.3, -30.2, 4.4, 0.02, -30); b.box('coping', 1.4, -0.3, -14.2, 4.4, 0.02, -14.0); b.box('coping', 1.4, -0.3, -30, 1.6, 0.02, -14.2); b.box('coping', 4.2, -0.3, -30, 4.4, 0.02, -14.2);
      const rp = new T.Mesh(new T.PlaneGeometry(2.6, 15.8), M.water); rp.rotation.x = -Math.PI / 2; rp.position.set(2.9, -0.04, -22.1); rp.userData.vlOwn = true; rp.receiveShadow = true; this.scene.add(rp);
      W.boxes.push([1.4, -30.2, 4.4, -14.0]);
      for (let z = -28.5; z < -14.5; z += 2.2) { b.box('trav', 2.2, -0.12, z, 3.6, 0.04, z + 0.9, { c: 0.82 }); b.box('ledW', 2.3, -0.13, z + 0.9, 3.5, -0.12, z + 0.92); }
      // a low wall of board-formed concrete with a slot of light and the house number "18" in brass
      b.box('concrete', -6.2, 0, -32.5, 1.2, 1.1, -32.2); b.box('ledW', -6.1, 0.06, -32.21, 1.1, 0.08, -32.19);
      b.box('brass', -1.5, 0.45, -32.21, -1.38, 0.85, -32.18); b.box('brass', -1.2, 0.45, -32.21, -1.0, 0.85, -32.18);
      W.boxes.push([-6.2, -32.5, 1.2, -32.2]);
      // the street side: a board-formed concrete wall, two piers with lantern slots, the sliding gate of bronze slats
      b.box('soil', -19.5, -0.3, -38, 24, -0.01, -36);
      b.box('concrete', -19.5, 0, -36.6, 5.4, 2.3, -36.3); b.box('concrete', 12.6, 0, -36.6, 24, 2.3, -36.3); b.box('bronze', -19.5, 2.3, -36.64, 5.4, 2.34, -36.26); b.box('bronze', 12.6, 2.3, -36.64, 24, 2.34, -36.26);
      for (const x of [5.4, 11.8]) { b.box('concrete', x, 0, -36.75, x + 0.8, 2.75, -36.05); b.box('ledW', x + 0.14, 1.52, -36.048, x + 0.66, 1.57, -36.04); b.box('bronze', x - 0.05, 2.75, -36.8, x + 0.85, 2.8, -36.0); }
      for (let x = 6.26; x < 11.76; x += 0.14) b.box('bronze', x, 0.1, -36.44, x + 0.07, 2.2, -36.4);
      b.box('bronze', 6.2, 0.04, -36.47, 11.8, 0.1, -36.37); b.box('bronze', 6.2, 2.2, -36.47, 11.8, 2.27, -36.37);
      W.boxes.push([-19.5, -36.8, 24, -36.0]);
      // bollards along the drive
      for (let z = -34.5; z < -16; z += 4.5) for (const x of [-1.2, 23.5]) { b.cyl('bronze', x, 0, z, 0.07, 0.7, 10); b.cyl('ledW', x, 0.55, z, 0.071, 0.06, 10); }
      // the cliff: the pad's edge falls to the sea (displaced strips) — south, east and west
      this.cliff(b, T);
      // close the edges of the slabs and set up the floors' lookup
      this.meshes = b.finish(this.scene, M);
      for (const k in this.meshes) { const m = this.meshes[k]; if (k === 'rock' || k === 'soil' || k === 'pave') m.castShadow = false; }
      this.decor(T);
      this.cars(T);
    },
    floorY(x, z) {
      const C = this.C, P = C.PIT, PO = C.POOL;
      if (x < -19.4 || x > 21.4 || z < -35.5 || z > C.EDGE - 0.15) return null;
      if (x > PO.x0 - 0.05 && x < PO.x1 + 0.05 && z > PO.z0 - 0.05 && z < PO.z1 + 0.6) return null;
      if (x > P.x0 && x < P.x1 && z > P.z0 && z < P.z1) { const ib = P.band; return (x > P.x0 + ib && x < P.x1 - ib && z > P.z0 + ib && z < P.z1 - ib) ? -0.45 : -0.225; }
      if (x > C.CI.x0 && x < 13.3 && z > C.CI.z0 && z < C.CI.z1) return 0.35;
      if (x > -19.5 && x < -17.6 && z > 2.0 && z < C.EDGE - 0.5) return 0.12;
      return 0;
    },

    /* ---------------------------------------------------------------- set pieces */
    // backlit onyx (amber, veined); with bottles silhouetted on the back-bar. A plane facing +z at z.
    onyxPanel(T, x0, y0, z, w, h, kind) {
      const K = KIT, bottles = kind === 'z';
      const tex = K.ctex(bottles ? 1024 : 1024, bottles ? 340 : 200, (c, im, W2, H2) => {
        const R = K.rng(bottles ? 31 : 32), g = c.createLinearGradient(0, 0, W2, 0); g.addColorStop(0, '#7a3e12'); g.addColorStop(0.5, '#c7782d'); g.addColorStop(1, '#7a3e12');
        c.fillStyle = g; c.fillRect(0, 0, W2, H2);
        for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(${255},${200 + R() * 55},${120 + R() * 80},${0.08 + R() * 0.18})`; c.lineWidth = 2 + R() * 18; c.beginPath(); let px = R() * W2, py = R() * H2; c.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (R() - 0.5) * 260; py += (R() - 0.5) * 90; c.lineTo(px, py); } c.stroke(); }
        for (let i = 0; i < 25; i++) { c.strokeStyle = `rgba(60,24,6,${0.15 + R() * 0.3})`; c.lineWidth = 1 + R() * 3; c.beginPath(); let px = R() * W2, py = R() * H2; c.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (R() - 0.5) * 200; py += (R() - 0.5) * 70; c.lineTo(px, py); } c.stroke(); }
        if (bottles) { // three shelves of bottles: dark glass with rim light, some coloured
          const rows = [0.94, 0.66, 0.39];
          for (const r of rows) { let x = 10; while (x < W2 - 30) { const bw = 18 + R() * 16, bh = 70 + R() * 70, by = r * H2, col = ['rgba(20,10,4,0.92)', 'rgba(40,70,40,0.85)', 'rgba(90,30,10,0.85)', 'rgba(25,25,40,0.9)', 'rgba(140,90,30,0.7)'][Math.floor(R() * 5)];
            c.fillStyle = col; c.beginPath(); c.moveTo(x, by); c.lineTo(x, by - bh * 0.6); c.quadraticCurveTo(x, by - bh * 0.75, x + bw * 0.35, by - bh * 0.8); c.lineTo(x + bw * 0.35, by - bh); c.lineTo(x + bw * 0.65, by - bh); c.lineTo(x + bw * 0.65, by - bh * 0.8); c.quadraticCurveTo(x + bw, by - bh * 0.75, x + bw, by - bh * 0.6); c.lineTo(x + bw, by); c.fill();
            c.fillStyle = 'rgba(255,230,190,0.35)'; c.fillRect(x + 2, by - bh * 0.58, 2, bh * 0.5); if (R() < 0.4) { c.fillStyle = 'rgba(240,230,210,0.55)'; c.fillRect(x + 3, by - bh * 0.4, bw - 6, bh * 0.16); }
            x += bw + 4 + R() * 10; } c.fillStyle = 'rgba(30,26,22,0.95)'; c.fillRect(0, r * H2, W2, 5); }
        }
        const v = c.createLinearGradient(0, 0, 0, H2); v.addColorStop(0, 'rgba(0,0,0,0.35)'); v.addColorStop(0.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.25)'); c.fillStyle = v; c.fillRect(0, 0, W2, H2);
      }, { clamp: true });
      tex.repeat.set(1, 1);
      const m = K.basic({ map: tex }); m.color.setRGB(1.25, 1.25, 1.25); m.userData.vlOwn = true;
      const mesh = new T.Mesh(new T.PlaneGeometry(w, h), m); mesh.position.set(x0 + w / 2, y0 + h / 2, z + 0.004); mesh.userData.vlOwn = true; this.scene.add(mesh);
      return mesh;
    },
    // the painting: a big gestural abstract (ochre, ink, bone) on a deep canvas, facing -x
    artPanel(T, x, y, z, w, h) {
      const K = KIT;
      const tex = K.ctex(1024, 784, (c, im, W2, H2) => {
        const R = K.rng(1919); c.fillStyle = '#e9e2d4'; c.fillRect(0, 0, W2, H2);
        for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(${200 + R() * 40},${190 + R() * 40},${170 + R() * 40},0.15)`; c.fillRect(R() * W2, R() * H2, 3, 3); }
        const stroke = (col, wd, pts, a) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = wd; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 4) c.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]); c.stroke(); c.globalAlpha = 1; };
        c.fillStyle = 'rgba(196,128,52,0.9)'; c.fillRect(W2 * 0.08, H2 * 0.12, W2 * 0.46, H2 * 0.58);
        c.fillStyle = 'rgba(176,96,38,0.55)'; c.fillRect(W2 * 0.1, H2 * 0.15, W2 * 0.4, H2 * 0.5);
        stroke('#141210', 70, [W2 * 0.18, H2 * 0.86, W2 * 0.35, H2 * 0.3, W2 * 0.62, H2 * 0.22], 0.95);
        stroke('#141210', 46, [W2 * 0.5, H2 * 0.92, W2 * 0.7, H2 * 0.6, W2 * 0.88, H2 * 0.12], 0.9);
        stroke('#2a2420', 22, [W2 * 0.06, H2 * 0.4, W2 * 0.4, H2 * 0.55, W2 * 0.95, H2 * 0.48], 0.7);
        stroke('#f6f1e6', 34, [W2 * 0.62, H2 * 0.8, W2 * 0.75, H2 * 0.75, W2 * 0.9, H2 * 0.86], 0.85);
        stroke('#7b2a16', 14, [W2 * 0.7, H2 * 0.28, W2 * 0.78, H2 * 0.4, W2 * 0.84, H2 * 0.32], 0.8);
        for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(20,18,16,${R() * 0.5})`; c.beginPath(); c.arc(W2 * (0.4 + R() * 0.5), H2 * (0.1 + R() * 0.3), R() * 4, 0, 6.3); c.fill(); }
      }, { clamp: true });
      tex.repeat.set(1, 1);
      const m = KIT.std({ map: tex, rough: 0.85, vc: false, envI: 0.3 }); m.userData.vlOwn = true;
      const g = new T.Mesh(new T.BoxGeometry(0.06, h, w), [KIT.std({ color: '#e9e2d4', rough: 0.9, vc: false }), m, m, m, m, m]);
      // BoxGeometry face order: +x, -x, +y, -y, +z, -z; the painted face faces -x
      g.material = [KIT.std({ color: '#d9d2c4', rough: 0.9, vc: false }), m, KIT.std({ color: '#d9d2c4', rough: 0.9, vc: false }), KIT.std({ color: '#d9d2c4', rough: 0.9, vc: false }), KIT.std({ color: '#d9d2c4', rough: 0.9, vc: false }), KIT.std({ color: '#d9d2c4', rough: 0.9, vc: false })];
      g.position.set(x - 0.03, y, z); g.userData.vlOwn = true; g.castShadow = true; g.receiveShadow = true; this.scene.add(g);
      return g;
    },
    recliner(b, T, x, z, y0) { // faces +x (the screen)
      b.box('cine', x - 0.42, y0, z - 0.4, x + 0.38, y0 + 0.32, z + 0.4, { ao: 0.5 });
      b.box('cine', x - 0.34, y0 + 0.32, z - 0.3, x + 0.36, y0 + 0.46, z + 0.3);
      b.geo('cine', new T.BoxGeometry(0.22, 0.78, 0.6), [x - 0.42, y0 + 0.78, z, 0, 0, 0.18]);
      b.geo('cine', new T.BoxGeometry(0.16, 0.24, 0.6), [x - 0.5, y0 + 1.12, z, 0, 0, 0.18]);
      for (const s of [-1, 1]) { b.box('cine', x - 0.42, y0, z + s * 0.4 - 0.08, x + 0.36, y0 + 0.62, z + s * 0.4 + 0.08); b.cyl('brass', x + 0.22, y0 + 0.6, z + s * 0.4, 0.045, 0.03, 12, { open: true }); }
      b.box('ledA', x - 0.4, y0 + 0.012, z - 0.42, x + 0.34, y0 + 0.02, z - 0.41);
      this.W.boxes.push([x - 0.45, z - 0.48, x + 0.4, z + 0.48, y0 + 0.4]);
    },
    lounger(b, T, x, z) { // faces +z (the sea), centre x, z
      b.box('teak', x - 0.36, 0.0, z - 1.0, x + 0.36, 0.08, z + 1.0, { ao: 0.6 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('teak', x + sx * 0.3 - 0.03, 0, z + sz * 0.9 - 0.03, x + sx * 0.3 + 0.03, 0.3, z + sz * 0.9 + 0.03);
      b.box('teak', x - 0.36, 0.26, z - 0.3, x + 0.36, 0.32, z + 1.0); b.box('cushion', x - 0.33, 0.32, z - 0.25, x + 0.33, 0.4, z + 0.98);
      b.geo('teak', new T.BoxGeometry(0.72, 0.06, 0.78), [x, 0.52, z - 0.62, 0, 0.62]); b.geo('cushion', new T.BoxGeometry(0.66, 0.08, 0.72), [x, 0.58, z - 0.6, 0, 0.62]);
      b.box('cushion', x - 0.18, 0.4, z + 0.7, x + 0.18, 0.47, z + 0.92); // a folded towel
    },
    // a lit room behind glass: warm light through sheer curtains (folds), a plane on a facade + glass in front
    roomGlow(T, x, y, z, w, h, axis, k) {
      const K = KIT;
      const tex = K.ctex(512, 128, (c, im, W2, H2) => { const R = K.rng(Math.round(w * 13)); const g = c.createLinearGradient(0, 0, 0, H2); g.addColorStop(0, '#ffcf98'); g.addColorStop(0.7, '#e29a58'); g.addColorStop(1, '#8a4c22'); c.fillStyle = g; c.fillRect(0, 0, W2, H2);
        for (let i = 0; i < W2; i += 3) { const v = 0.5 + 0.5 * Math.sin(i * 0.21 + Math.sin(i * 0.05) * 2); c.fillStyle = `rgba(255,240,220,${0.08 + v * 0.18})`; c.fillRect(i, 0, 2, H2); }
        for (let i = 0; i < 5; i++) { const x0 = R() * W2, ww = 30 + R() * 80; const gg = c.createLinearGradient(x0, 0, x0 + ww, 0); gg.addColorStop(0, 'rgba(60,30,12,0)'); gg.addColorStop(0.5, `rgba(60,30,12,${0.25 + R() * 0.35})`); gg.addColorStop(1, 'rgba(60,30,12,0)'); c.fillStyle = gg; c.fillRect(x0, H2 * 0.25, ww, H2 * 0.75); }
      }, { clamp: true });
      tex.repeat.set(1, 1);
      const m = K.basic({ map: tex }); m.color.multiplyScalar(k || 0.75);
      const mesh = new T.Mesh(new T.PlaneGeometry(w, h), m); mesh.userData.vlOwn = true;
      if (axis === 'z') mesh.position.set(x + w / 2, y + h / 2, z); else { mesh.rotation.y = Math.PI / 2; mesh.position.set(x, y + h / 2, z + w / 2); }
      this.scene.add(mesh);
      const gl = new T.Mesh(new T.PlaneGeometry(w, h), this.M.glass); gl.position.copy(mesh.position); gl.rotation.copy(mesh.rotation); gl.translateZ(0.02); gl.userData.vlOwn = true; gl.renderOrder = 3; this.scene.add(gl);
      return mesh;
    },
    // the terrain around the pad: a heightfield that drops to the sea on the south / east / west, land to the north
    cliff(b, T) {
      const C = this.C, SEA = C.SEA, x0 = -19.5, x1 = 21.5, z0 = -36, z1 = C.EDGE + 0.4;
      const N = this.q === 'low' ? 70 : 100, S = 220, cx = 1, cz = -8, step = S / N;
      const noise = (x, z) => Math.sin(x * 0.13 + Math.sin(z * 0.07) * 2.1) * Math.cos(z * 0.11 + x * 0.03) + 0.5 * Math.sin(x * 0.37 + z * 0.29) * Math.sin(z * 0.41 - x * 0.17);
      const H = (x, z) => {
        const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1), d = Math.hypot(dx, dz);
        if (d <= 0.01) return -3.0;
        const north = sstep(-2, 8, (z0 - z)) * (1 - sstep(0, 6, dx));
        const cl = -0.4 - (SEA + 6) * -1 * (1 - Math.exp(-d / 7)) * 0.86 - d * 0.25 + noise(x, z) * Math.min(1, d / 6) * 2.2;
        const land = -0.4 - d * 0.04 + noise(x * 0.6, z * 0.6) * Math.min(1, d / 10) * 0.8;
        return Math.max(SEA - 9, lerp(cl, land, north));
      };
      const g = new T.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx, z = p.getZ(i) + cz; p.setXYZ(i, x, H(x, z), z); }
      g.computeVertexNormals();
      const a = b.acc.rock || (b.box('rock', 0, -60, 0, 0.01, -59.99, 0.01), b.acc.rock), v0 = a.c.length / 3;
      b.geo('rock', g, new T.Matrix4(), { planar: true });
      g.dispose();
      // per-vertex tint: pale limestone on the steep faces, scrub on the gentle tops, dark + wet near the waterline
      for (let i = v0; i < a.c.length / 3; i++) { const y = a.p[i * 3 + 1], ny = a.n[i * 3 + 1], steep = 1 - sstep(0.55, 0.85, ny), wet = 1 - sstep(SEA + 0.5, SEA + 3.5, y), veg = (1 - steep) * sstep(SEA + 6, SEA + 14, y);
        let r = lerp(0.62, 0.8, steep), gg = lerp(0.6, 0.72, steep), bb = lerp(0.5, 0.64, steep); r = lerp(r, 0.2, veg * 0.85); gg = lerp(gg, 0.27, veg * 0.85); bb = lerp(bb, 0.15, veg * 0.85); const wk = lerp(1, 0.42, wet); a.c[i * 3] = r * wk; a.c[i * 3 + 1] = gg * wk; a.c[i * 3 + 2] = bb * wk; }
      this.terrainH = H;
    },

    /* ---------------------------------------------------------------- decor: plants, fire, glows, decals, the screen */
    decor(T) {
      const K = KIT, M = this.M, C = this.C, sc = this.scene, hi = this.q === 'high', lo = this.q === 'low';
      this.uT = { value: 0 }; // shared time for shaders
      /* -- fire: the linear fireplace and the fire table -- */
      this.fires = [];
      const fireMat = (k) => {
        const m = KIT.shm({ uniforms: { uT: this.uT, uK: { value: k }, uOn: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
          fragmentShader: `uniform float uT; uniform float uK; uniform float uOn; varying vec2 vUv;
            float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
            float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
            float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ s += a * n(p); p *= 2.03; a *= 0.5; } return s; }
            void main(){
              vec2 uv = vUv; float y = uv.y;
              float edge = smoothstep(0.0, 0.06, uv.x) * smoothstep(1.0, 0.94, uv.x);
              float f = fbm(vec2(uv.x * 18.0 * uK, y * 2.2 - uT * 2.6)) ;
              float tongues = fbm(vec2(uv.x * 7.0 * uK + 3.1, y * 1.3 - uT * 1.7));
              float shape = (1.0 - y) * (0.55 + 0.9 * tongues) - y * 0.35 + f * 0.5 - 0.35;
              float a = smoothstep(0.0, 0.35, shape) * edge * uOn;
              vec3 c = mix(vec3(1.0, 0.32, 0.05), vec3(1.0, 0.78, 0.38), smoothstep(0.15, 0.75, shape));
              c = mix(c, vec3(0.25, 0.45, 1.0), smoothstep(0.12, 0.0, y) * 0.8);
              gl_FragColor = vec4(c * a * 2.6, a);
            }` });
        m.userData.vlOwn = true; return m;
      };
      const fp = new T.Mesh(new T.PlaneGeometry(2.1, 0.5), fireMat(1)); fp.rotation.y = Math.PI / 2; fp.position.set(-5.86, 0.46 + 0.25, -2.4); fp.userData.vlOwn = true; fp.renderOrder = 4; sc.add(fp);
      const fp2 = fp.clone(); fp2.position.x = -5.92; fp2.scale.y = 0.8; fp2.position.y = 0.66; fp2.material = fireMat(1.3); sc.add(fp2);
      this.fires.push(fp, fp2);
      const ft = new T.Mesh(new T.PlaneGeometry(2.5, 0.32), fireMat(1.4)); ft.position.set(-12, 0.39 + 0.16, 3.4); ft.userData.vlOwn = true; ft.renderOrder = 4; sc.add(ft);
      const ft2 = ft.clone(); ft2.rotation.y = Math.PI; ft2.material = fireMat(1.1); sc.add(ft2); this.fireTable = [ft, ft2];
      // ember glow bed under the flames
      const emb = new T.Mesh(new T.PlaneGeometry(0.22, 2.1), K.basic({ color: '#ff5a14' })); emb.material.color.multiplyScalar(2.2); emb.rotation.set(-Math.PI / 2, 0, 0); emb.position.set(-5.84, fp.position.y - 0.24, -2.4); emb.userData.vlOwn = true; sc.add(emb); this.fires.push(emb);
      /* -- palms (bark trunk with an uplight, fronds), an olive tree in the courtyard, grasses -- */
      this.plants(T);
      /* -- the cinema: stars in the ceiling, the screen (slides), the projector beam -- */
      const st = [], CI = C.CI, R = K.rng(404);
      for (let i = 0; i < (lo ? 160 : 420); i++) st.push(CI.x0 + 0.2 + R() * (CI.x1 - CI.x0 - 0.4), CI.h - 0.004, CI.z0 + 0.2 + R() * (CI.z1 - CI.z0 - 0.4));
      this.cineStars = this.starPoints(T, st, 2.2, 0.55);
      this.slides = this.makeSlides(T);
      const S = C.SCREEN, sh = S.w / 2.35;
      const scr = new T.Mesh(new T.PlaneGeometry(S.w, sh), this.slides.mat); scr.rotation.y = -Math.PI / 2; scr.position.set(S.x, S.y0 + sh / 2, S.z); scr.userData.vlOwn = true; sc.add(scr); this.screen = scr;
      const fr = KIT.builder(); fr.box('velvet', S.x + 0.006, S.y0 - 0.12, S.z - S.w / 2 - 0.12, S.x + 0.09, S.y0 + sh + 0.12, S.z + S.w / 2 + 0.12); fr.finish(sc, M);
      this.beam = this.makeBeam(T, new T.Vector3(10.98, 2.75, -3.25), scr);
      /* -- glows (halo sprites on bright fixtures) -- */
      this.halos(T);
      /* -- decals: contact shadows, light pools, wall washes -- */
      const sh2 = K.decals(sc, 'shadow');
      sh2.add(-0.55, -0.445, -1.9, 3.0, 2.1, 0.55).add(2.4, -0.445, -1.6, 1.4, 5.4, 0.5).add(-0.4, -0.445, -3.2, 6.4, 1.4, 0.5);
      sh2.add(-10.5, 0.004, -4.3, 5.0, 2.0, 0.55).add(-10.8, 0.004, 0, 5.0, 2.6, 0.45).add(7.8, 0.004, -0.2, 2.6, 3.0, 0.55, -0.35).add(8.7, 0.004, -4.8, 1.0, 1.0, 0.6);
      sh2.add(-1.7, 0.004, -6.3, 5.6, 1.1, 0.5).add(4.65, 0.004, -10.4, 0.8, 3.2, 0.45).add(-11.9, 0.004, 4.4, 6.4, 2.6, 0.5).add(-12, 0.004, 3.4, 3.6, 1.2, 0.55);
      for (let i = 0; i < 4; i++) sh2.add(-13.6 + i * 2.0, 0.004, 9.2, 1.0, 2.4, 0.5);
      for (const [sx, sz, sy] of C.SEATS) sh2.add(sx, sy - 0.44 + 0.004, sz, 1.0, 1.0, 0.55);
      sh2.add(-15.6, 0.004, -7.0, 1.6, 0.8, 0.0);
      this.shadowDecals = sh2.finish();
      const lp = K.decals(sc, 'light');
      for (let x = -5; x <= 9.5; x += 2.1) lp.add(x, 0.006, 2.75, 1.7, 1.7, 0.12, 0, '#ffd2a0');
      for (let x = C.UP.x0 + 1.2; x < C.UP.x1 - 0.8; x += 2.2) for (const z of [3.2, 4.7]) lp.add(x, 0.008, z, 1.6, 1.6, 0.1, 0, '#ffd2a0');
      for (const [x, z] of this.N.stepL) lp.add(x, 0.006, z, 0.9, 0.6, 0.28, 0, '#ffc888');
      for (const z of [-13.8, -11.6, -9.4]) lp.add(15, 0.006, z, 9.0, 1.6, 0.1, 0, '#dfe9ff');
      lp.add(15, 0.006, -17.6, 12.5, 7.5, 0.34, 0, '#dce6ff'); // the garage glass spilling onto the court
      lp.add(7.0, 0.006, -14.4, 8.0, 5.0, 0.3, 0, '#ffd09a'); // under the entry canopy
      for (let x = C.VS.x0 + 0.8; x < 9.6; x += 1.4) lp.add(x, 0.006, -13.9, 1.4, 1.4, 0.12, 0, '#ffd2a0');
      lp.add(-10.5, 0.946, -4.3, 4.2, 1.3, 0.16, 0, '#ffcc8e'); // the pendants on the island top
      lp.add(-10.8, 0.776, 0, 3.6, 1.2, 0.12, 0, '#ffcc8e');
      lp.add(-11.4, 0.883, -7.1, 4.5, 0.6, 0.35, 0, '#ffcf96'); // under-shelf strip on the worktop
      lp.add(-1.7, 1.125, -6.3, 4.8, 0.7, 0.14, 0, '#ffb870'); // the bar top
      for (let z = -34.5; z < -16; z += 4.5) for (const x of [-1.2, 23.5]) lp.add(x, 0.006, z, 3.8, 3.8, 0.3, 0, '#ffc888');
      lp.add(-2.5, 0.006, -32.0, 8.0, 1.2, 0.12, 0, '#ffcf96');
      for (const x of [5.8, 12.2]) lp.add(x, 0.006, -35.3, 2.6, 2.2, 0.26, 0, '#ffd2a0');
      lp.add(9.2 - 0.558 * 6.2, 0.007, -24.2 - 0.83 * 6.2, 4.6, 8.5, 0.42, -2.55, '#e8eeff'); lp.add(9.2 - 0.558 * 3.4, 0.007, -24.2 - 0.83 * 3.4, 2.6, 2.6, 0.5, -2.55, '#f2f5ff'); // the lux's headlights on the basalt
      lp.add(9.2 + 0.558 * 3.3, 0.007, -24.2 + 0.83 * 3.3, 3.4, 2.6, 0.3, -2.55, '#ff2414'); // and its tail lights
      this.lightDecals = lp.finish();
      // wall washes: the cove grazing the north concrete wall (great room), the back-bar downlights, uplights on the service block
      const ww = K.decals(sc, 'light', K.scallop());
      for (let x = 3.6; x < 9.8; x += 1.05) ww.add(x, 5.1, -7.99, 1.4, 2.6, 0.32, 0, '#ffcf98', 'z');
      for (let x = -5.2; x <= 2.4; x += 1.25) ww.add(x, 2.2, -7.5, 1.1, 1.6, 0.3, 0, '#ffc580', 'z');
      for (let x = -16; x < -6.5; x += 1.9) ww.add(x, 1.3, -15.53, 1.6, 2.6, 0.13, 0, '#ffd3a0', 'z');
      // in-ground uplights grazing the board-formed concrete: the courtyard face of the great room, the entry wall
      for (const x of [-4.6, -2.2, 0.4, 2.9]) ww.add(x, 2.6, -8.37, 1.5, -5.2, 0.34, 0, '#ffd2a0', 'z');
      for (const x of [4.9, 5.7, 8.4, 9.3]) ww.add(x, 1.55, -12.74, 0.9, -3.1, 0.3, 0, '#ffd2a0', 'z');
      for (const x of [11.2, 13.6, 16.0, 18.4]) ww.add(x, 1.8, -15.12, 1.2, -3.5, 0.16, 0, '#dfe8ff', 'z');
      for (let z = -11.2; z < -8.5; z += 1.3) ww.add(4.41, 2.2, z, 1.0, 1.6, 0.2, 0, '#ffd3a0', 'x');
      for (let x = -17.5; x < 23.5; x += 3.1) { if (x > 4.4 && x < 13.6) continue; ww.add(x, 1.15, -36.29, 1.7, -2.3, 0.3, 0, '#ffd2a0', 'z'); }
      for (const x of [5.8, 12.2]) ww.add(x, 0.75, -36.04, 1.1, 1.5, 0.3, 0, '#ffd9a8', 'z');
      this.washDecals = ww.finish();
      if (this.washDecals) this.washDecals.material.side = T.DoubleSide;
      // the cinema's house lights: each sconce washes the fabric up and down, the cove grazes it from the ceiling (one set, dimmed for the pitch)
      const cw = K.decals(sc, 'light', K.scallop());
      for (const [x, z] of this.N.sconce) { cw.add(x, 1.813 - 0.95, z, 1.7, 1.9, 0.5, 0, '#ffc892', 'z'); cw.add(x, 2.187 + 0.6, z, 1.5, -1.2, 0.42, 0, '#ffc892', 'z'); }
      for (const zw of [C.CI.z0 + 0.004, C.CI.z1 - 0.004]) for (let x = C.CI.x0 + 0.9; x < C.CI.x1 - 0.6; x += 1.25) cw.add(x, C.CI.h - 0.16 - 0.55, zw, 1.6, 1.1, 0.16, 0, '#ffc892', 'z');
      this.cineWash = cw.finish();
      // the pool the presenter's spot throws on the carpet (pitch only)
      const pp = K.decals(sc, 'light'); pp.add(this.PRESENT[0] - 0.25, 0.006, this.PRESENT[1] - 0.2, 2.6, 2.6, 0.34, 0, '#ffdcb0');
      this.pinPool = pp.finish(); if (this.pinPool) this.pinPool.material.color.setScalar(0);
    },
    starPoints(T, pts, size, bright) {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
      const ph = []; const R = KIT.rng(pts.length); for (let i = 0; i < pts.length / 3; i++) ph.push(R() * 6.28, 0.6 + R() * 0.8); g.setAttribute('ph', new T.Float32BufferAttribute(ph, 2));
      const m = KIT.shm({ uniforms: { uT: this.uT, uS: { value: size }, uB: { value: bright }, uDim: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
        vertexShader: 'attribute vec2 ph; uniform float uT; uniform float uS; varying float vA; void main(){ vA = 0.55 + 0.45 * sin(uT * ph.y * 2.0 + ph.x); vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = uS * ph.y; gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform float uB; uniform float uDim; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(vec3(1.0, 0.95, 0.85) * a * vA * uB * uDim, a); }' });
      const p = new T.Points(g, m); p.userData.vlOwn = true; p.frustumCulled = false; this.scene.add(p); return p;
    },
    makeBeam(T, apex, scr) {
      const S = this.C.SCREEN, sh = S.w / 2.35, x = S.x - 0.02, y0 = S.y0, y1 = S.y0 + sh, z0 = S.z - S.w / 2, z1 = S.z + S.w / 2;
      const corners = [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], pos = [], uv = [];
      for (let i = 0; i < 4; i++) { const a = corners[i], c = corners[(i + 1) % 4]; pos.push(apex.x, apex.y, apex.z, a[0], a[1], a[2], c[0], c[1], c[2]); uv.push(0, 0, 1, 0, 1, 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      const m = KIT.shm({ uniforms: { uT: this.uT, uC: { value: new T.Color(1, 1, 1) }, uK: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
        vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vW = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW,1.0); }',
        fragmentShader: `uniform float uT; uniform vec3 uC; uniform float uK; varying vec2 vUv; varying vec3 vW;
          float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
          void main(){ float along = vUv.x; float dust = 0.75 + 0.25 * sin(vW.y * 9.0 + uT * 0.7) * sin(vW.z * 7.0 - uT * 0.5);
            float sp = step(0.9965, h(floor(vW * 60.0) + floor(uT * 3.0))) * 2.5;
            float a = (0.05 * (1.0 - along * 0.75) * dust + sp * 0.02) * uK; gl_FragColor = vec4(uC * a, a); }` });
      const mesh = new T.Mesh(g, m); mesh.userData.vlOwn = true; mesh.frustumCulled = false; mesh.renderOrder = 5; this.scene.add(mesh); return mesh;
    },
    halos(T) {
      const K = KIT, tex = K.radial(), pos = [], col = [], sz = [];
      const add = (x, y, z, s, hex, k) => { const c = K.lin(hex); pos.push(x, y, z); col.push(c.r * k, c.g * k, c.b * k); sz.push(s); };
      for (let i = 0; i < 3; i++) add(-11.9 + i * 1.5, 2.05, -4.3, 0.9, '#ffcf96', 0.45);
      add(this.C.PIT.x1 - 0.6 - 0.5, -0.45 + 1.62, this.C.PIT.z0 + 0.6 + 0.4, 0.9, '#ffd9a8', 0.35);
      for (let z = -34.5; z < -16; z += 4.5) for (const x of [-1.2, 23.5]) add(x, 0.58, z, 0.5, '#ffc888', 0.5);
      for (const x of [-4.6, -2.2, 0.4, 2.9]) add(x, 0.04, -8.55, 0.22, '#ffd2a0', 1.2);
      for (const x of [4.9, 5.7, 8.4, 9.3]) add(x, 0.04, -12.92, 0.2, '#ffd2a0', 1.2);
      for (let z = -28.5; z < -14.5; z += 2.2) add(2.9, -0.02, z + 0.62, 0.35, '#ffcf96', 0.35);
      for (const x of [5.8, 12.2]) add(x, 1.545, -36.0, 0.55, '#ffd9a8', 0.5);
      add(10.98, 2.75, -3.25, 0.5, '#e8f0ff', 0.0); this._projHalo = pos.length / 3 - 1;
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('sz', new T.Float32BufferAttribute(sz, 1));
      const m = KIT.shm({ uniforms: { uTex: { value: tex }, uH: { value: 540 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true,
        vertexShader: 'attribute float sz; uniform float uH; varying vec3 vC; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = min(sz * uH / max(0.3, -mv.z) * 0.9, uH * 0.11); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform sampler2D uTex; varying vec3 vC; void main(){ float a = texture2D(uTex, gl_PointCoord).a; a *= a; gl_FragColor = vec4(vC * a, a); }' });
      const p = new T.Points(g, m); p.userData.vlOwn = true; p.frustumCulled = false; p.renderOrder = 6; this.scene.add(p); this.haloPts = p;
    },
    plants(T) {
      const K = KIT, M = this.M, sc = this.scene, lo = this.q === 'low';
      // the frond: a leaflet comb on a canvas (alpha), a curved strip
      const frondTex = K.ctex(256, 512, (c, im, W2, H2) => { c.clearRect(0, 0, W2, H2); c.strokeStyle = '#3d4a25'; c.lineWidth = 5; c.beginPath(); c.moveTo(W2 / 2, H2); c.lineTo(W2 / 2, 0); c.stroke();
        for (let y = H2 - 8; y > 6; y -= 7) { const L = (W2 / 2 - 6) * Math.sin((y / H2) * Math.PI * 0.95 + 0.1); for (const s of [-1, 1]) { const g = 70 + Math.random() * 40; c.strokeStyle = `rgb(${g * 0.55},${g * 0.75},${g * 0.32})`; c.lineWidth = 3.2; c.beginPath(); c.moveTo(W2 / 2, y); c.quadraticCurveTo(W2 / 2 + s * L * 0.5, y - 10, W2 / 2 + s * L, y + 14); c.stroke(); } } }, { clamp: true });
      frondTex.repeat.set(1, 1);
      const frondM = K.std({ map: frondTex, rough: 0.75, vc: false, side: 2, alphaTest: 0.45, envI: 0.25 }); frondM.emissive = K.lin('#3a2c12'); frondM.emissiveIntensity = 0.5; frondM.userData.vlOwn = true;
      const barkM = K.std({ map: 'bark', nrm: 'bark', tile: 1, rough: 0.9, vc: false, envI: 0.2 }); barkM.map.repeat.set(3, 6); if (barkM.normalMap) barkM.normalMap.repeat.set(3, 6);
      barkM.userData.vlOwn = true;
      // the in-ground uplight on each trunk: the bark again, added on top, strongest at the foot and gone by mid height
      const upM = new T.MeshBasicMaterial({ map: barkM.map, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      upM.userData.vlOwn = true; upM.userData.lin = true;
      const upC = K.lin('#ffb46c');
      this.palmGeo = [];
      const palm = (x, z, hgt, lean, rot) => {
        const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push(new T.Vector3(x + Math.sin(rot) * lean * u * u * hgt * 0.18, u * hgt, z + Math.cos(rot) * lean * u * u * hgt * 0.18)); }
        const curve = new T.CatmullRomCurve3(pts), tg = new T.TubeGeometry(curve, 16, 0.2, 9, false);
        const pa = tg.attributes.position; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i), u = Math.max(0, Math.min(1, y / hgt)), cx = curve.getPoint(Math.max(0, Math.min(1, u))); const k = lerp(1.35, 0.72, Math.pow(u, 0.6)); pa.setX(i, cx.x + (pa.getX(i) - cx.x) * k); pa.setZ(i, cx.z + (pa.getZ(i) - cx.z) * k); }
        tg.computeVertexNormals();
        const tm = new T.Mesh(tg, barkM); tm.castShadow = true; tm.receiveShadow = true; tm.userData.vlOwn = true; sc.add(tm);
        { const cc = new Float32Array(pa.count * 3); for (let i = 0; i < pa.count; i++) { const u = Math.max(0, Math.min(1, pa.getY(i) / hgt)), k = 1.9 * Math.pow(Math.max(0, 1 - u / 0.62), 2.2); cc[i * 3] = upC.r * k; cc[i * 3 + 1] = upC.g * k; cc[i * 3 + 2] = upC.b * k; }
          tg.setAttribute('color', new T.BufferAttribute(cc, 3)); const um = new T.Mesh(tg, upM); um.userData.vlOwn = true; um.userData.rlSkip = true; um.renderOrder = 2; sc.add(um); }
        const top = curve.getPoint(1), n = lo ? 10 : 16, fg = [];
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2 + Math.random() * 0.3, droop = 0.25 + Math.random() * 0.55 + (i % 3 === 0 ? -0.35 : 0), len = 2.4 + Math.random() * 0.9;
          const g = new T.PlaneGeometry(1.0, len, 1, 8); g.translate(0, len / 2, 0);
          const ps = g.attributes.position; for (let j = 0; j < ps.count; j++) { const y = ps.getY(j), u = Math.max(0, y / len); ps.setZ(j, -Math.pow(u, 1.8) * len * droop * 0.9); ps.setX(j, ps.getX(j) * (1 - u * 0.25)); ps.setY(j, y * (1 - u * droop * 0.25)); }
          g.computeVertexNormals();
          const m = new T.Matrix4().makeRotationX(-Math.PI / 2 + 0.55 - droop * 0.3); m.premultiply(new T.Matrix4().makeRotationY(a)); m.setPosition(top.x, top.y - 0.1, top.z);
          g.applyMatrix4(m); fg.push(g);
        }
        const merged = this.mergeGeos(T, fg); const fm = new T.Mesh(merged, frondM); fm.castShadow = true; fm.userData.vlOwn = true; sc.add(fm);
        const boot = new T.Mesh(new T.SphereGeometry(0.34, 10, 8), barkM); boot.scale.set(1, 1.3, 1); boot.position.set(top.x, top.y - 0.15, top.z); boot.userData.vlOwn = true; sc.add(boot);
        this.W.circles.push([x, z, 0.32]);
      };
      palm(-18.4, 3.6, 7.8, 1.2, 0.8); palm(-18.6, 10.8, 9.2, 1.6, 1.4); palm(20.8, 5.5, 8.4, 1.1, -0.9);
      palm(-0.9, -33.8, 8.8, 0.9, 2.6); palm(16.5, -33.6, 9.6, 1.4, -2.2); palm(22.4, -24, 7.6, 1.0, -1.8);
      palm(2.6, -39.6, 10.4, 1.2, 0.6); palm(20.2, -39.2, 9.2, 1.0, -0.5); palm(-12.5, -39.8, 9.8, 1.3, 1.1);
      // the olive tree in the courtyard: a twisted trunk, a silver-green canopy of leaf cards
      const leafTex = K.ctex(128, 128, (c, im, W2, H2) => { c.clearRect(0, 0, W2, H2); const R = K.rng(3); for (let i = 0; i < 40; i++) { const x = R() * W2, y = R() * H2, a = R() * 6.28, g = 90 + R() * 60; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = `rgb(${g * 0.72},${g * 0.82},${g * 0.62})`; c.beginPath(); c.ellipse(0, 0, 9, 2.4, 0, 0, 6.3); c.fill(); c.restore(); } }, { clamp: true });
      leafTex.repeat.set(1, 1);
      const leafM = K.std({ map: leafTex, rough: 0.8, vc: false, side: 2, alphaTest: 0.4, envI: 0.3 }); leafM.emissive = K.lin('#4a4a30'); leafM.emissiveIntensity = 0.25; leafM.userData.vlOwn = true;
      const ox = -0.6, oz = -10.3;
      const opts = [new T.Vector3(ox, 0, oz), new T.Vector3(ox + 0.2, 0.9, oz + 0.1), new T.Vector3(ox - 0.15, 1.7, oz - 0.1), new T.Vector3(ox + 0.25, 2.4, oz + 0.2)];
      const ot = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(opts), 12, 0.16, 8, false), barkM); ot.castShadow = true; ot.userData.vlOwn = true; sc.add(ot);
      const lg = [], R = K.rng(88);
      for (const [cx, cy, cz, r] of [[ox, 3.0, oz, 1.3], [ox + 1.0, 2.7, oz + 0.3, 0.9], [ox - 0.9, 2.8, oz - 0.2, 0.95], [ox + 0.2, 3.5, oz - 0.5, 0.8], [ox - 0.3, 2.6, oz + 0.8, 0.8]])
        for (let i = 0; i < (lo ? 18 : 36); i++) { const g = new T.PlaneGeometry(0.55, 0.55); const u = R() * 6.28, v = Math.acos(2 * R() - 1), rr = r * Math.cbrt(R()); g.rotateX(R() * 3); g.rotateY(R() * 6.28); g.translate(cx + Math.sin(v) * Math.cos(u) * rr, cy + Math.cos(v) * rr * 0.6, cz + Math.sin(v) * Math.sin(u) * rr); lg.push(g); }
      const om = new T.Mesh(this.mergeGeos(T, lg), leafM); om.castShadow = true; om.userData.vlOwn = true; sc.add(om);
      this.W.circles.push([ox, oz, 0.3]);
      // grasses (crossed alpha cards) in the beds: the terrace's west planter, the courtyard, along the drive
      const grassTex = K.ctex(128, 256, (c, im, W2, H2) => { c.clearRect(0, 0, W2, H2); const R2 = K.rng(12); for (let i = 0; i < 70; i++) { const x = W2 / 2 + (R2() - 0.5) * W2 * 0.5, lean = (R2() - 0.5) * 80, g = 90 + R2() * 70; c.strokeStyle = `rgb(${g * 0.8},${g * 0.85},${g * 0.5})`; c.lineWidth = 1.5 + R2() * 2; c.beginPath(); c.moveTo(x, H2); c.quadraticCurveTo(x + lean * 0.3, H2 * 0.5, x + lean, H2 * (0.05 + R2() * 0.35)); c.stroke(); } }, { clamp: true });
      grassTex.repeat.set(1, 1);
      const grassM = K.std({ map: grassTex, rough: 0.85, vc: false, side: 2, alphaTest: 0.4, envI: 0.2 }); grassM.emissive = K.lin('#3a3420'); grassM.emissiveIntensity = 0.3; grassM.userData.vlOwn = true;
      grassM.onBeforeCompile = s => { s.uniforms.uT = this.uT; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float sw = uv.y * uv.y; transformed.x += sin(uT * 1.3 + position.x * 0.7 + position.z * 0.5) * 0.06 * sw; transformed.z += cos(uT * 1.1 + position.x * 0.4) * 0.04 * sw;'); };
      const gg = [], R3 = K.rng(55);
      const clump = (x, z, s) => { for (let k = 0; k < 2; k++) { const g = new T.PlaneGeometry(0.9 * s, 0.85 * s); g.translate(0, 0.42 * s, 0); g.rotateY(k * Math.PI / 2 + R3()); g.translate(x, 0, z); gg.push(g); } };
      const nG = lo ? 0.45 : 1;
      for (let i = 0; i < 40 * nG; i++) clump(-19.1 + R3() * 1.3, 2.3 + R3() * 10, 0.8 + R3() * 0.6);
      for (let i = 0; i < 46 * nG; i++) clump(-5.8 + R3() * 10, -12.3 + R3() * 3.9, 0.6 + R3() * 0.7);
      for (let i = 0; i < 60 * nG; i++) clump(-18.5 + R3() * 11.5, -35 + R3() * 18.5, 0.6 + R3() * 0.6);
      const gm = new T.Mesh(this.mergeGeos(T, gg), grassM); gm.userData.vlOwn = true; gm.receiveShadow = true; sc.add(gm);
      grassM.customProgramCacheKey = () => 'vlgrass';
    },
    mergeGeos(T, list) {
      let n = 0; for (const g of list) n += (g.index ? g.index.count : g.attributes.position.count);
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
      for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; const p = g.attributes.position, nn = g.attributes.normal, u = g.attributes.uv;
        for (let i = 0; i < p.count; i++) { P[(o + i) * 3] = p.getX(i); P[(o + i) * 3 + 1] = p.getY(i); P[(o + i) * 3 + 2] = p.getZ(i); if (nn) { N[(o + i) * 3] = nn.getX(i); N[(o + i) * 3 + 1] = nn.getY(i); N[(o + i) * 3 + 2] = nn.getZ(i); } if (u) { U[(o + i) * 2] = u.getX(i); U[(o + i) * 2 + 1] = u.getY(i); } }
        o += p.count; if (g !== g0) g.dispose(); g0.dispose(); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.computeBoundingSphere(); return g;
    },
    cars(T) {
      const sc = this.scene, W = this.W;
      const add = (rig, x, z, h) => { rig.group.position.set(x, 0, z); rig.group.rotation.y = h; sc.add(rig.group); this._cars.push(rig); rig.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return rig; };
      const nox = (col) => { try { if (window.HHD && HHD.ready && HHD.car) { const r = HHD.car('nox', { color: col }); if (r) return r; } } catch (e) {} return HModels.car('sports', { color: col }); };
      this.noxW = add(nox(0xf1f1ee), 13.1, -9.95, -Math.PI / 2); this.noxS = add(nox(0x8e0f18), 13.1, -13.55, -Math.PI / 2);
      for (const r of [this.noxW, this.noxS]) { try { r.setLights && r.setLights(false); } catch (e) {} }
      W.boxes.push([10.6, -11.05, 15.6, -8.85], [10.6, -14.65, 15.6, -12.45]);
      this.lux = add(HModels.car('lux', {}), 9.2, -24.2, -2.55); try { this.lux.setLights(true); } catch (e) {}
      W.boxes.push([7.6, -26.9, 10.8, -21.5]);
    },

    /* ---------------------------------------------------------------- the night outside: sky, moon, sea, the city across the bay */
    // the moon over the open sea to the south-east (az from north, clockwise; el above the horizon)
    MOON: { az: 2.25, el: 0.42 },
    moonDir(T) { const m = this.MOON, c = Math.cos(m.el); return new T.Vector3(Math.sin(m.az) * c, Math.sin(m.el), -Math.cos(m.az) * c); },
    buildEnv(T) {
      const K = KIT, sc = this.scene, C = this.C, q = this.q, lo = q === 'low', hi = q === 'high';
      sc.fog = new T.FogExp2(K.lin('#0b1020').getHex(), 0.0032); sc.background = new T.Color(0, 0, 0);
      const pano = K.tex('m3/sky_night.jpg', { srgb: true }); pano.wrapT = T.ClampToEdgeWrapping; pano.repeat.set(1, 1); pano.minFilter = T.LinearFilter; pano.generateMipmaps = false;
      this.pano = pano; const md = this.moonDir(T); this.mDir = md;
      const PANO_GLSL = `uniform sampler2D tPano; uniform float uAz; uniform float uGain;
        vec3 pano(vec3 d){ float az = atan(d.x, -d.z); float u = fract(uAz + az / 6.2831853); float v = 0.39 + asin(clamp(d.y, -1.0, 1.0)) / 3.14159265;
          vec3 c = texture2D(tPano, vec2(u, clamp(v, 0.002, 0.998))).rgb; return pow(c, vec3(2.2)) * uGain; }`;
      const panoU = () => ({ tPano: { value: pano }, uAz: { value: 0.67 }, uGain: { value: 1.25 } });
      /* -- the sky dome: the night panorama (its glow sits over the city to the west), extra stars, the moon -- */
      const dome = new T.Mesh(new T.SphereGeometry(900, 48, 24), K.shm({ uniforms: Object.assign(panoU(), { uMoon: { value: md }, uT: this.uT }), side: T.BackSide, depthWrite: false, fog: false,
        vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
        fragmentShader: PANO_GLSL + `uniform vec3 uMoon; uniform float uT; varying vec3 vDir;
          float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
          void main(){ vec3 d = normalize(vDir); vec3 c = pano(d) * (0.85 + 0.15 * smoothstep(0.0, 0.5, d.y));
            // a finer star field over the photo's (twinkling a touch), fading into the horizon haze
            vec3 g = floor(d * 420.0); float s = h3(g); float tw = 0.75 + 0.25 * sin(uT * (1.5 + s * 4.0) + s * 40.0);
            vec3 f = fract(d * 420.0) - 0.5; float st = step(0.9965, s) * smoothstep(0.42, 0.0, length(f)) * smoothstep(0.02, 0.3, d.y) * tw;
            c += vec3(0.85, 0.9, 1.0) * st * (0.6 + 2.4 * h3(g + 3.1));
            // the moon: a lit disc with soft maria, a tight bloom and a wide halo in the haze
            float m = dot(d, uMoon); vec3 mx = normalize(cross(uMoon, vec3(0.0, 1.0, 0.0))), my = cross(mx, uMoon);
            vec2 mp = vec2(dot(d, mx), dot(d, my)) / 0.0105; float r = length(mp);
            float mar = 0.82 + 0.18 * sin(mp.x * 5.1 + 1.3) * sin(mp.y * 4.3 - 0.4) + 0.08 * sin(mp.x * 13.0 + mp.y * 9.0);
            c += vec3(1.0, 0.96, 0.88) * smoothstep(1.0, 0.94, r) * 9.0 * mar * (0.85 + 0.15 * sqrt(max(0.0, 1.0 - r * r)));
            c += vec3(0.62, 0.7, 0.95) * (pow(max(m, 0.0), 2600.0) * 0.9 + pow(max(m, 0.0), 160.0) * 0.12 + pow(max(m, 0.0), 12.0) * 0.035);
            gl_FragColor = vec4(c, 1.0); }` }));
      dome.renderOrder = -10; dome.frustumCulled = false; dome.userData.vlOwn = true; dome.onBeforeRender = (r, s, cam) => { dome.position.copy(cam.position); dome.updateMatrixWorld(); };
      sc.add(dome); this.dome = dome;
      /* -- the sea: 44 m below the deck, long swell + chop, sky + moon reflections, a glitter path -- */
      const seaG = new T.PlaneGeometry(9000, 9000, 1, 1); seaG.rotateX(-Math.PI / 2);
      const sea = new T.Mesh(seaG, K.shm({ uniforms: Object.assign(panoU(), { uMoon: { value: md }, uT: this.uT, uFog: { value: K.lin('#0b1020') } }), fog: false,
        vertexShader: 'varying vec3 vW; varying float vDA; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; ' + K.DA_SET + ' gl_Position = projectionMatrix * mvPosition; }',
        fragmentShader: PANO_GLSL + `uniform vec3 uMoon; uniform float uT; uniform vec3 uFog; varying vec3 vW; varying float vDA;
          float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
          void main(){
            vec3 E = cameraPosition - vW; float dist = length(E); vec3 V = E / dist; vec2 p = vW.xz; float t = uT;
            float k = 1.0 / (1.0 + dist * 0.0022); vec2 g = vec2(0.0);
            // a long south-westerly swell, wind chop on top, and a fine ripple (all fading with distance against aliasing)
            g += vec2(0.62, 0.78) * cos(dot(p, vec2(0.62, 0.78)) * 0.045 + t * 0.55) * 0.05;
            g += vec2(-0.35, 0.94) * cos(dot(p, vec2(-0.35, 0.94)) * 0.11 + t * 0.9) * 0.04;
            g += vec2(0.9, 0.43) * cos(dot(p, vec2(0.9, 0.43)) * 0.23 - t * 1.3) * 0.035 * k;
            vec2 q = p * 0.35 + vec2(t * 0.12, t * 0.07); g += (vec2(n2(q), n2(q + 17.3)) - 0.5) * 0.16 * k;
            vec2 q2 = p * 1.1 - vec2(t * 0.2, -t * 0.15); g += (vec2(n2(q2 + 5.1), n2(q2 + 9.7)) - 0.5) * 0.12 * k * k;
            vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
            float nv = max(dot(N, V), 0.0), fres = 0.02 + 0.98 * pow(1.0 - nv, 5.0);
            vec3 R = reflect(-V, N); R.y = abs(R.y);
            vec3 sky = pano(R);
            float m = max(dot(R, uMoon), 0.0);
            vec3 moon = vec3(1.0, 0.95, 0.85) * (pow(m, 900.0) * 60.0 + pow(m, 120.0) * 2.2 + pow(m, 18.0) * 0.12);
            vec3 deep = vec3(0.0025, 0.006, 0.011);
            vec3 c = deep * (1.0 - fres) + sky * fres + moon * (0.25 + fres);
            float fg = 1.0 - exp(-dist * 0.00042); c = mix(c, pano(normalize(vec3(-V.x, 0.004, -V.z))) * 0.9 + uFog * 0.2, fg * 0.85);
            gl_FragColor = vec4(c, 1.0); }`, depthA: true }));
      sea.position.y = C.SEA; sea.frustumCulled = false; sea.userData.vlOwn = true; sea.onBeforeRender = (r, s, cam) => { sea.position.x = Math.round(cam.position.x / 50) * 50; sea.position.z = Math.round(cam.position.z / 50) * 50; sea.updateMatrixWorld(); };
      sc.add(sea); this.sea = sea;
      // surf where the cliff meets the sea: a foam ribbon that breathes with the swell
      this.surf(T);
      /* -- the far shore: hills in silhouette (west: the city across the bay; north: the land behind the villa) -- */
      this.shore(T);
      /* -- the pool: a tiled basin lit by its own lamps (caustics, absorption) under a reflective, rippling surface -- */
      this.pool(T);
    },
    surf(T) {
      const K = KIT, C = this.C, H = this.terrainH; if (!H) return;
      const pts = [], N = 220;
      // walk the waterline: for each angle around the pad, march outwards until the terrain dips under the sea
      for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a); let r = 10, found = false;
        for (; r < 105; r += 0.5) { const x = 1 + dx * r, z = -8 + dz * r; if (H(x, z) <= C.SEA + 0.15) { found = true; break; } }
        pts.push(found ? [1 + dx * r, -8 + dz * r] : null); }
      const pos = [], uv = [];
      for (let i = 0; i < N; i++) { const a = pts[i], b = pts[(i + 1) % N]; if (!a || !b) continue; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 8) continue;
        const nA = [a[0] - 1, a[1] + 8], nB = [b[0] - 1, b[1] + 8], la = Math.hypot(...nA), lb = Math.hypot(...nB);
        const w = 5.5, A0 = [a[0] - nA[0] / la * 1.0, a[1] - nA[1] / la * 1.0], A1 = [a[0] + nA[0] / la * w, a[1] + nA[1] / la * w], B0 = [b[0] - nB[0] / lb * 1.0, b[1] - nB[1] / lb * 1.0], B1 = [b[0] + nB[0] / lb * w, b[1] + nB[1] / lb * w];
        const y = C.SEA + 0.05, u0 = i / N * 60, u1 = (i + 1) / N * 60;
        pos.push(A0[0], y, A0[1], A1[0], y, A1[1], B1[0], y, B1[1], A0[0], y, A0[1], B1[0], y, B1[1], B0[0], y, B0[1]); uv.push(u0, 0, u0, 1, u1, 1, u0, 0, u1, 1, u1, 0); }
      if (!pos.length) return;
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      const m = K.shm({ uniforms: { uT: this.uT }, transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uT; varying vec2 vUv;
          float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
          void main(){ float br = 0.5 + 0.5 * sin(uT * 0.55 + vUv.x * 0.7); float edge = vUv.y;
            float wash = smoothstep(0.55 + 0.35 * br, 0.0, edge) * smoothstep(0.0, 0.12, edge + 0.05);
            float lace = n2(vec2(vUv.x * 3.0, edge * 9.0 - uT * 0.4)) * n2(vec2(vUv.x * 7.0 + 3.0, edge * 15.0 + uT * 0.3));
            float a = wash * smoothstep(0.12, 0.45, lace) * 0.55; gl_FragColor = vec4(vec3(0.5, 0.56, 0.62) * a, a); }` });
      const mesh = new T.Mesh(g, m); mesh.userData.vlOwn = true; mesh.renderOrder = 1; this.scene.add(mesh);
    },
    shore(T) {
      const K = KIT, C = this.C, sc = this.scene, R = K.rng(2024), lo = this.q === 'low', hi = this.q === 'high';
      const SEA = C.SEA, OX = 1, OZ = -8, at = (az, r, y) => [OX + Math.sin(az) * r, y, OZ - Math.cos(az) * r];
      const ridge = (az0, az1, r, base, amp, seed, dark) => { // a band of silhouette triangles from the sea up to a noisy ridge line
        const pos = [], cols = [], n = 160, Rr = K.rng(seed);
        const ph = [Rr() * 6, Rr() * 6, Rr() * 6];
        const hf = u => { const e = Math.sin(u * Math.PI); return base + amp * e * (0.55 + 0.25 * Math.sin(u * 17 + ph[0]) + 0.15 * Math.sin(u * 43 + ph[1]) + 0.05 * Math.sin(u * 131 + ph[2])); };
        for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, a0 = az0 + (az1 - az0) * u0, a1 = az0 + (az1 - az0) * u1;
          const p0 = at(a0, r, SEA - 2), p1 = at(a1, r, SEA - 2), t0 = at(a0, r, SEA + hf(u0)), t1 = at(a1, r, SEA + hf(u1));
          pos.push(...p0, ...t0, ...t1, ...p0, ...t1, ...p1); for (let k = 0; k < 6; k++) cols.push(dark[0], dark[1], dark[2]); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
        const m = new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide }); m.userData.lin = true; m.userData.vlOwn = true;
        const mesh = new T.Mesh(g, m); mesh.userData.vlOwn = true; mesh.renderOrder = -9; sc.add(mesh); return hf;
      };
      // west: the far side of the bay (4.6 km); north: the ridge behind the villa (0.7 km)
      const hW = ridge(-2.55, -0.62, 4600, 6, 210, 7, [0.006, 0.008, 0.014]);
      ridge(-0.95, 1.05, 700, 38, 70, 9, [0.004, 0.005, 0.008]);
      /* -- the city lights: the shoreline strip, the hills above it, a cluster of towers, the coast road -- */
      const pos = [], col = [], sz = [], ph = [];
      const C1 = K.lin('#ffae5a'), C2 = K.lin('#ffe2b8'), C3 = K.lin('#dfe8ff'), C4 = K.lin('#ff3b2e'), C5 = K.lin('#7dffb0');
      const pick = () => { const r = R(); return r < 0.6 ? C1 : r < 0.86 ? C2 : r < 0.97 ? C3 : r < 0.985 ? C4 : C5; };
      const add = (p, c, s, k, tw) => { pos.push(p[0], p[1], p[2]); col.push(c.r * k, c.g * k, c.b * k); sz.push(s); ph.push(tw === undefined ? R() * 6.28 : tw, R()); };
      const N = lo ? 1800 : hi ? 6200 : 3800;
      const shoreR = az => 2600 + 700 * Math.sin(az * 3.1 + 1.2) + 260 * Math.sin(az * 9.7);
      for (let i = 0; i < N; i++) {
        const az = -2.45 + R() * 1.7, rs = shoreR(az), inl = Math.pow(R(), 2.2) * 1900, r = rs + inl, u = (az + 2.55) / 1.93;
        const ridgeY = hW(Math.max(0, Math.min(1, u))) * (r / 4600), y = SEA + 3 + Math.min(ridgeY * 0.92, inl * 0.11 * (0.6 + 0.6 * R()));
        add(at(az, r, y), pick(), 2.0 + R() * 2.2, 1.4 + R() * 2.2);
      }
      // downtown: a few towers by the water (columns of window lights) with red beacons on the tallest
      this._beacons = [];
      for (let tw = 0; tw < (lo ? 5 : 11); tw++) { const az = -1.72 + (R() - 0.5) * 0.24, r = shoreR(az) + 120 + R() * 380, hgt = 40 + R() * 150, w = 18 + R() * 16;
        for (let j = 0; j < hgt / 3.6; j++) for (let k = 0; k < 4; k++) if (R() < 0.62) { const p = at(az + (k - 1.5) * w / r / 4, r, SEA + 6 + j * 3.6); add(p, R() < 0.75 ? C2 : C3, 1.1 + R() * 0.8, 0.5 + R() * 0.8); }
        if (hgt > 110) { const p = at(az, r, SEA + 10 + hgt); this._beacons.push(pos.length / 3); add(p, C4, 3.2, 3.5, -1); } }
      // the coast road around the bay: sodium lamps every ~35 m, from under the cliff to the city
      const road = [];
      for (let i = 0; i < 140; i++) { const u = i / 139, az = lerp(-0.62, -1.55, u), r = lerp(130, shoreR(-1.55) - 80, Math.pow(u, 0.8)), y = SEA + 9 + Math.sin(u * 9) * 5 + u * 6; road.push(at(az, r, y)); add(at(az, r, y), C1, 2.3, 2.4, 0); }
      this._road = road;
      // car headlights / tail lights on that road (moved every frame)
      this._carL0 = pos.length / 3; const nCars = lo ? 6 : 16; this._carsL = [];
      for (let i = 0; i < nCars; i++) { const dir = i % 2 ? 1 : -1; this._carsL.push({ u: R(), v: (0.004 + R() * 0.003) * dir }); add([0, -999, 0], dir > 0 ? K.lin('#fff2dc') : K.lin('#ff3020'), 2.0, dir > 0 ? 3.2 : 2.2, 0); }
      // a yacht at anchor in the bay and a lit ship far out
      const yacht = at(-0.35 + 2.25, 380, SEA + 1.2);
      for (let k = 0; k < 7; k++) add([yacht[0] + (k - 3) * 1.6, yacht[1], yacht[2]], C2, 1.6, 1.6, 0);
      add([yacht[0], yacht[1] + 14, yacht[2]], C3, 2.4, 2.5, 0); add([yacht[0] - 6, yacht[1] + 1.5, yacht[2]], C4, 1.8, 2.0, 0);
      const ship = at(2.9, 5200, SEA + 4); for (let k = 0; k < 18; k++) add([ship[0] + (k - 9) * 9, ship[1] + (k % 3) * 2.5, ship[2]], C2, 1.4, 1.1, 0);
      // houses on the ridge behind the villa
      for (let i = 0; i < (lo ? 30 : 80); i++) { const az = -0.9 + R() * 1.9; add(at(az, 640 + R() * 50, SEA + 40 + R() * 45), R() < 0.8 ? C1 : C2, 1.6 + R(), 0.8 + R() * 1.2); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('sz', new T.Float32BufferAttribute(sz, 1)); g.setAttribute('ph', new T.Float32BufferAttribute(ph, 2));
      const m = KIT.shm({ uniforms: { uT: this.uT, uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true, fog: false,
        vertexShader: `attribute float sz; attribute vec2 ph; uniform float uT; uniform float uPx; varying vec3 vC;
          void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = -mv.z;
            float tw = ph.x < 0.0 ? step(0.5, fract(uT * 0.5)) : 0.82 + 0.18 * sin(uT * (2.0 + ph.y * 5.0) + ph.x) * step(2000.0, d);
            float haze = exp(-d * 0.0001); vC = color * tw * haze; gl_PointSize = max(1.5, sz * uPx * (0.7 + 0.3 * haze)); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: 'varying vec3 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); a *= a; gl_FragColor = vec4(vC * a, a); }' });
      const P = new T.Points(g, m); P.frustumCulled = false; P.userData.vlOwn = true; P.renderOrder = -8; sc.add(P); this.city = P;
      P.onBeforeRender = (r) => { m.uniforms.uPx.value = Math.max(1, r.getDrawingBufferSize(this._dbs || (this._dbs = new T.Vector2())).y / 600); };
      /* -- their reflections on the water: broken vertical columns of light (flat quads pointing at the villa) -- */
      const sp = [], su = [], sc2 = [], nS = lo ? 40 : 120;
      const addS = (x, z, w, len, c, k) => { const dx = OX - x, dz = OZ - z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, px = -uz * w / 2, pz = ux * w / 2, ex = x + ux * len, ez = z + uz * len, y = SEA + 0.08;
        const P4 = [[x - px, y, z - pz, 0, 0], [x + px, y, z + pz, 1, 0], [ex + px * 1.6, y, ez + pz * 1.6, 1, 1], [ex - px * 1.6, y, ez - pz * 1.6, 0, 1]];
        for (const i of [0, 1, 2, 0, 2, 3]) { const p = P4[i]; sp.push(p[0], p[1], p[2]); su.push(p[3], p[4]); sc2.push(c.r * k, c.g * k, c.b * k); } };
      for (let i = 0; i < nS; i++) { const j = Math.floor(R() * Math.min(N, pos.length / 3)); const x = pos[j * 3], y = pos[j * 3 + 1], z = pos[j * 3 + 2]; if (y > SEA + 40) continue; const d = Math.hypot(x - OX, z - OZ); addS(x, z, 9 + R() * 14, d * (0.25 + R() * 0.3), R() < 0.7 ? C1 : C2, 0.5 + R() * 0.6); }
      for (const p of road) if (R() < 0.35) addS(p[0], p[2], 3, Math.hypot(p[0] - OX, p[2] - OZ) * 0.4, C1, 0.55);
      addS(yacht[0], yacht[2], 10, 220, C2, 0.7);
      const gs = new T.BufferGeometry(); gs.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); gs.setAttribute('uv', new T.Float32BufferAttribute(su, 2)); gs.setAttribute('color', new T.Float32BufferAttribute(sc2, 3));
      const ms = KIT.shm({ uniforms: { uT: this.uT }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true, fog: false,
        vertexShader: 'varying vec2 vUv; varying vec3 vC; varying vec3 vW; void main(){ vUv = uv; vC = color; vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
        fragmentShader: `uniform float uT; varying vec2 vUv; varying vec3 vC; varying vec3 vW;
          float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          void main(){ float x = abs(vUv.x - 0.5) * 2.0, along = vUv.y;
            float band = h2(vec2(floor(along * 70.0 + sin(uT * 0.7 + vW.x * 0.01) * 2.0), floor(vW.x * 0.05 + vW.z * 0.05)));
            float a = smoothstep(1.0, 0.1, x) * smoothstep(1.0, 0.0, along) * smoothstep(0.0, 0.04, along) * step(0.45, band) * (0.5 + 0.5 * sin(uT * 1.7 + along * 40.0 + vW.z * 0.02));
            gl_FragColor = vec4(vC * a * 0.55, a); }` });
      const S = new T.Mesh(gs, ms); S.frustumCulled = false; S.userData.vlOwn = true; S.renderOrder = -7; sc.add(S);
    },
    // the coast road traffic (called from update)
    shoreTick(dt) {
      if (!this.city || !this._carsL) return;
      const a = this.city.geometry.attributes.position, road = this._road, n = road.length - 1;
      for (let i = 0; i < this._carsL.length; i++) { const c = this._carsL[i]; c.u += c.v * dt; if (c.u > 1) c.u -= 1; if (c.u < 0) c.u += 1;
        const f = c.u * n, j = Math.floor(f), k = f - j, p0 = road[j], p1 = road[Math.min(n, j + 1)];
        a.setXYZ(this._carL0 + i, lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k) - 3, lerp(p0[2], p1[2], k)); }
      a.needsUpdate = true;
    },
    pool(T) {
      const K = KIT, C = this.C, PO = C.POOL, sc = this.scene, yb = -PO.d, ys = -0.06;
      this.poolLamps = []; for (let x = PO.x0 + 1.6; x < PO.x1 - 1; x += 3.2) this.poolLamps.push(new T.Vector3(x, -0.62, PO.z0 + 0.02));
      while (this.poolLamps.length < 5) this.poolLamps.push(new T.Vector3(0, -50, 0));
      const tile = K.tex('m3/tex_pooltile.jpg', { srgb: true, tile: 1 });
      const L = this.poolLamps.slice(0, 5);
      // the basin (inner faces only)
      const pos = [], nrm = [];
      const q = (P, n) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...P[i]); nrm.push(...n); } };
      q([[PO.x0, yb, PO.z1], [PO.x1, yb, PO.z1], [PO.x1, yb, PO.z0], [PO.x0, yb, PO.z0]], [0, 1, 0]);
      q([[PO.x0, yb, PO.z0], [PO.x1, yb, PO.z0], [PO.x1, 0, PO.z0], [PO.x0, 0, PO.z0]], [0, 0, 1]);
      q([[PO.x1, yb, PO.z1], [PO.x0, yb, PO.z1], [PO.x0, -0.07, PO.z1], [PO.x1, -0.07, PO.z1]], [0, 0, -1]);
      q([[PO.x0, yb, PO.z1], [PO.x0, yb, PO.z0], [PO.x0, 0, PO.z0], [PO.x0, 0, PO.z1]], [1, 0, 0]);
      q([[PO.x1, yb, PO.z0], [PO.x1, yb, PO.z1], [PO.x1, 0, PO.z1], [PO.x1, 0, PO.z0]], [-1, 0, 0]);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3));
      const CAUST = `float caust(vec2 p, float t){ vec2 q = p * 1.7; float c = 0.0;
          for (int i = 0; i < 3; i++){ q += vec2(sin(q.y * 1.3 + t * 0.8), cos(q.x * 1.1 - t * 0.6)) * 0.55; c += 1.0 / (1.0 + 18.0 * abs(sin(q.x * 1.2 + q.y * 0.9))); }
          return c / 3.0; }`;
      const bm = K.shm({ uniforms: { tTile: { value: tile }, uT: this.uT, uL: { value: L }, uOn: { value: 1 } },
        vertexShader: 'varying vec3 vW; varying vec3 vN; varying float vDA; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal; vec4 mvPosition = viewMatrix * w; ' + K.DA_SET + ' gl_Position = projectionMatrix * mvPosition; }',
        fragmentShader: `uniform sampler2D tTile; uniform float uT; uniform vec3 uL[5]; uniform float uOn; varying vec3 vW; varying vec3 vN; varying float vDA;
          ${CAUST}
          void main(){
            vec2 uv = abs(vN.y) > 0.5 ? vW.xz : (abs(vN.x) > 0.5 ? vec2(vW.z, vW.y) : vec2(vW.x, vW.y));
            vec3 tl = pow(texture2D(tTile, uv / 1.2).rgb, vec3(2.2));
            vec3 Li = vec3(0.0); float lamp = 0.0;
            for (int i = 0; i < 5; i++){ vec3 d = vW - uL[i]; float r = length(d); vec3 dir = d / max(r, 1e-3);
              float cone = smoothstep(-0.35, 0.55, dir.z); float ndl = clamp(dot(vN, -dir) * 0.8 + 0.2, 0.0, 1.0);
              Li += cone * ndl * 2.2 / (1.0 + r * r * 0.32); lamp += smoothstep(0.13, 0.09, r) * step(0.5, vN.z); }
            float depth = clamp(-vW.y, 0.0, 2.0);
            float ca = caust(vW.xz + vec2(vW.y * 0.3), uT) * (0.6 + 0.4 * smoothstep(0.2, 1.0, depth));
            vec3 c = tl * (Li * vec3(0.62, 0.96, 1.0) * (0.55 + 1.35 * ca) * uOn + vec3(0.012, 0.03, 0.04));
            c *= exp(-depth * vec3(0.55, 0.16, 0.12));
            c += vec3(0.75, 0.95, 1.0) * lamp * 6.0 * uOn;
            gl_FragColor = vec4(c, 1.0); }`, depthA: true });
      const basin = new T.Mesh(g, bm); basin.userData.vlOwn = true; basin.renderOrder = 0; sc.add(basin); this.basin = basin;
      // the water surface (slightly past the vanishing edge so it covers the weir lip)
      const wg = new T.PlaneGeometry(PO.x1 - PO.x0, PO.z1 + 0.09 - PO.z0, 1, 1); wg.rotateX(-Math.PI / 2); wg.translate((PO.x0 + PO.x1) / 2, ys, (PO.z0 + PO.z1 + 0.09) / 2);
      const wm = K.shm({ uniforms: { tPano: { value: this.pano }, uAz: { value: 0.67 }, uGain: { value: 1.25 }, uMoon: { value: this.mDir }, uT: this.uT, uL: { value: L }, uOn: { value: 1 }, uHouse: { value: 1 } },
        transparent: true, depthWrite: false, fog: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
        vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `uniform sampler2D tPano; uniform float uAz; uniform float uGain; uniform vec3 uMoon; uniform float uT; uniform vec3 uL[5]; uniform float uOn; uniform float uHouse; varying vec3 vW;
          vec3 pano(vec3 d){ float az = atan(d.x, -d.z); float u = fract(uAz + az / 6.2831853); float v = 0.39 + asin(clamp(d.y, -1.0, 1.0)) / 3.14159265; return pow(texture2D(tPano, vec2(u, clamp(v, 0.002, 0.998))).rgb, vec3(2.2)) * uGain; }
          void main(){
            vec3 E = cameraPosition - vW; float dist = length(E); vec3 V = E / dist; vec2 p = vW.xz; float t = uT;
            vec2 g = vec2(cos(p.x * 2.1 + t * 1.3 + sin(p.y * 1.7)), sin(p.y * 2.4 - t * 1.1 + cos(p.x * 1.3))) * 0.03;
            g += vec2(cos(p.x * 5.3 - p.y * 3.1 + t * 2.3), sin(p.x * 4.1 + p.y * 5.7 - t * 2.1)) * 0.016;
            g += vec2(cos(p.y * 11.7 + t * 3.1 + p.x * 2.0), sin(p.x * 13.3 - t * 2.7 + p.y)) * 0.007 / (1.0 + dist * 0.1);
            vec3 N = normalize(vec3(g.x, 1.0, g.y));
            float nv = max(dot(N, V), 0.0), fres = 0.02 + 0.98 * pow(1.0 - nv, 5.0);
            vec3 R = reflect(-V, N); R.y = max(R.y, 0.0);
            vec3 refl = pano(R);
            float m = max(dot(R, uMoon), 0.0); refl += vec3(1.0, 0.95, 0.85) * (pow(m, 1400.0) * 40.0 + pow(m, 90.0) * 0.6);
            // the lit glass of the house across the deck (north) and its warm downlights
            float hz = smoothstep(0.1, -0.7, R.z) * smoothstep(0.42, 0.04, R.y);
            refl += vec3(1.0, 0.68, 0.38) * hz * 0.55 * uHouse * (0.7 + 0.3 * sin(R.x * 40.0 + 1.3) * sin(R.x * 13.0));
            vec3 glow = vec3(0.0); for (int i = 0; i < 5; i++){ vec2 d = p - uL[i].xz; glow += vec3(0.06, 0.42, 0.5) / (1.0 + dot(d, d) * 0.45); }
            vec3 c = refl * fres + glow * (1.0 - fres) * 0.35 * uOn;
            gl_FragColor = vec4(c, fres * 0.92); }` });
      const water = new T.Mesh(wg, wm); water.userData.vlOwn = true; water.renderOrder = 2; sc.add(water); this.water = water;
      // the light the pool throws up onto the terrace, the people and the soffit
      this._poolLightPos = new T.Vector3((PO.x0 + PO.x1) / 2, 0.35, (PO.z0 + PO.z1) / 2);
    },

    /* ---------------------------------------------------------------- lights */
    lightRig(T) {
      const H = this.H, K = KIT, sc = this.scene, q = this.q, hi = q === 'high', lo = q === 'low', L = this.L = {};
      // HReal's interior look (filmic grade, depth of field on high) + reflections captured from the house
      this._realPrev = null;
      if (window.HReal) { try { this._realPrev = HReal.on ? HReal.preset : null; HReal.enable(H, 'interior'); this._real = true; } catch (e) { console.error(e); this._real = false; } }
      // the moon: the one shadow caster (soft, cool), aimed at the whole pad
      const moon = new T.DirectionalLight(K.lin('#a3b4e6').getHex(), 0.42); const md = this.mDir;
      moon.position.set(1 + md.x * 90, md.y * 90, -10 + md.z * 90); moon.target.position.set(1, 0, -10); sc.add(moon); sc.add(moon.target); L.moon = moon;
      this._shadow = null;
      if (!lo) {
        if (window.HReal && HReal.shadowLight) this._shadow = HReal.shadowLight(moon, { size: hi ? 2048 : 1024, cam: 31, near: 20, far: 200, bias: -0.0006, normalBias: 0.03, radius: 3 });
        else { moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); const c = moon.shadow.camera; c.left = c.bottom = -31; c.right = c.top = 31; c.near = 20; c.far = 200; c.updateProjectionMatrix(); this._smPrev = H.renderer.shadowMap.enabled; H.renderer.shadowMap.enabled = true; }
      }
      L.hemi = new T.HemisphereLight(K.lin('#3e4c80').getHex(), K.lin('#100e14').getHex(), 0.5); sc.add(L.hemi);
      const pl = (key, hex, x, y, z, I, dist, tiers) => { if (tiers.indexOf(q[0]) < 0) return null; const l = new T.PointLight(K.lin(hex).getHex(), I, dist, 2); l.position.set(x, y, z); sc.add(l); L[key] = l; l.userData.I = I; return l; };
      pl('lounge', '#ffc48a', -0.6, 3.4, -1.8, 1.25, 12, 'hml');
      pl('bar', '#ffb878', -1.6, 2.4, -5.4, 0.9, 7, 'hm');
      pl('art', '#ffd2a0', 6.2, 3.6, -3.0, 0.75, 10, 'h');
      pl('kitchen', '#ffc896', -11, 2.5, -2.2, 1.1, 11, 'hml');
      pl('fire', '#ff7a2a', -5.15, 0.75, -2.4, 1.3, 6.5, 'hm');
      pl('pool', '#5fe3ff', this._poolLightPos.x, 0.35, this._poolLightPos.z, 1.35, 12, 'hml');
      pl('vest', '#ffcf9e', 7.1, 2.8, -10.3, 0.85, 7.5, 'hm');
      pl('garage', '#e4ecff', 15, 3.2, -11.7, 0.95, 10.5, 'hm');
      pl('cine', '#ffc08a', 13.9, 2.95, -3.25, 2.7, 13, 'hml');
      pl('screen', '#8aa8ff', 16.2, 1.5, -3.25, 0.0, 10, 'hml');
      { // the presenter's key light (pitch only): a ceiling pin spot, so it lights Gefen and the carpet and not the star ceiling
        const sp = new T.SpotLight(K.lin('#ffd9b0').getHex(), 0, 7.5, 0.5, 0.75, 1.2); sp.position.set(15.45, 3.3, -1.5); sp.target.position.set(this.PRESENT[0] - 0.1, 1.15, this.PRESENT[1] - 0.05); sc.add(sp); sc.add(sp.target); L.pin = sp; }
      pl('firetable', '#ff8a3a', -12, 0.85, 3.4, 0.9, 6, 'h');
      pl('court', '#ffcf9e', 7.0, 3.1, -15.6, 2.1, 17, 'hml');
      pl('spill', '#cfdcff', 14.6, 2.3, -17.4, 1.15, 13, 'hm'); // the lit garage through its glass wall
      pl('palm', '#ffb36a', -0.9, 0.6, -32.6, 0.6, 9, 'h');
      // the room probe: glossy marble / lacquer / glass reflect the lit house (captured once the textures are in)
      this._probe = null; this._probeT = 0.6;
      // what the lights do over time (fire flicker, the pitch dim)
      this._fl = 0;
    },
    probe() {
      const T = this.H.T;
      try {
        if (this._probe) { this._probe.update(); return; }
        if (window.HReal && HReal.room) this._probe = HReal.room(this.scene, { probe: new T.Vector3(1.5, 1.7, -2.5), size: 18, far: 400, intensity: 0.62 });
      } catch (e) { console.error(e); }
    },
    lightTick(dt) {
      const L = this.L, S = this.S; if (!L) return;
      const t = S.t; this._fl = (this._fl || 0) + dt;
      const fk = S.fire, fl = 0.78 + 0.12 * Math.sin(t * 13.1) + 0.08 * Math.sin(t * 23.7 + 1.1) + 0.06 * Math.sin(t * 5.3);
      if (L.fire) L.fire.intensity = L.fire.userData.I * fk * fl;
      if (L.firetable) L.firetable.intensity = L.firetable.userData.I * (0.85 + 0.15 * Math.sin(t * 11.3 + 2));
      const dim = S.dim; // 0 = lights up .. 1 = the pitch (the cinema goes dark, the screen lights the room)
      if (L.cine) L.cine.intensity = L.cine.userData.I * (1 - 0.62 * dim);
      if (this.slides) this.slides.mat.uniforms.uHouse.value = 1 - dim;
      if (L.pin) L.pin.intensity = 2.1 * dim;
      if (this.cineWash) this.cineWash.material.color.setScalar(1 - 0.6 * dim);
      if (this.pinPool) this.pinPool.material.color.setScalar(dim);
      if (this.cineStars) this.cineStars.material.uniforms.uDim.value = 1 + dim * 0.6;
      if (this._probeT > 0) { this._probeT -= dt; if (this._probeT <= 0) this.probe(); }
      if (this._probeT2 !== undefined && this._probeT2 > 0) { this._probeT2 -= dt; if (this._probeT2 <= 0) this.probe(); }
    },
    lightRigOff() {
      if (this._shadow) { try { this._shadow.release(); } catch (e) {} this._shadow = null; }
      if (this._smPrev !== undefined) { this.H.renderer.shadowMap.enabled = this._smPrev; this._smPrev = undefined; }
      if (this._probe) { try { this._probe.dispose(); } catch (e) {} this._probe = null; }
      if (window.HReal && this._real) { try { HReal.cine(); if (this._realPrev) HReal.enable(this.H, this._realPrev); else HReal.disable(); } catch (e) { console.error(e); } }
      this._real = false; this._realPrev = null;
      this.L = null;
    },

    /* ---------------------------------------------------------------- the projector slides */
    makeSlides(T) {
      const K = KIT, W = 1280, Hh = 545, self = this;
      const cv = K.ctex(W, Hh, () => {}, { clamp: true }); cv.repeat.set(1, 1); cv.minFilter = T.LinearFilter; cv.generateMipmaps = false;
      const imgs = {}; for (const n of ['la', 'orchid', 'blueprint']) { const tx = K.tex('m3/art_' + n + '.jpg', { srgb: true }); tx.wrapS = tx.wrapT = T.ClampToEdgeWrapping; tx.repeat.set(1, 1); tx.minFilter = T.LinearFilter; tx.generateMipmaps = false; imgs[n] = tx; }
      const mat = K.shm({ uniforms: { tImg: { value: imgs.la }, uRect: { value: new T.Vector4(0, 0, 1, 1) }, uImgK: { value: 0 }, uImgA: { value: 0.55 }, tTxt: { value: cv }, uB: { value: 0 }, uBg: { value: new T.Color(0.01, 0.01, 0.012) }, uT: this.uT, uIdle: { value: 1 }, uHouse: { value: 1 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform sampler2D tImg; uniform vec4 uRect; uniform float uImgK; uniform float uImgA; uniform sampler2D tTxt; uniform float uB; uniform vec3 uBg; uniform float uT; uniform float uIdle; uniform float uHouse; varying vec2 vUv;
          void main(){
            vec3 base = uBg;
            vec2 iu = uRect.xy + vUv * uRect.zw; vec3 im = pow(texture2D(tImg, iu).rgb, vec3(2.2));
            base = mix(base, im * uImgA, uImgK);
            vec4 tx = texture2D(tTxt, vUv); vec3 tl = pow(tx.rgb, vec3(2.2));
            vec3 c = mix(base, tl, tx.a);
            float hot = 1.0 - 0.28 * dot(vUv - 0.5, vUv - 0.5) * 2.4;
            c *= hot * uB * 2.2;
            // the dark screen still shows the faint grey of the fabric
            c += vec3(0.010, 0.010, 0.012) * uIdle + vec3(0.215, 0.205, 0.19) * uHouse * mix(0.22, 1.0, uIdle) * (1.0 - 0.5 * dot(vUv - 0.5, vUv - 0.5)); // a matte white screen under the house lights
            gl_FragColor = vec4(c, 1.0); }` });
      const font = (() => { try { const s = getComputedStyle(document.documentElement); return (s.getPropertyValue('--display') || s.getPropertyValue('--body') || '').trim() || 'system-ui, sans-serif'; } catch (e) { return 'system-ui, sans-serif'; } })();
      const bodyF = (() => { try { return (getComputedStyle(document.documentElement).getPropertyValue('--body') || '').trim() || 'system-ui, sans-serif'; } catch (e) { return 'system-ui, sans-serif'; } })();
      const he = () => (window.I18N && (I18N.lang === 'he' || document.documentElement.dir === 'rtl'));
      const S = { i: -1, t: 0, dur: 1, fade: 0, dirty: true, num: 0, numT: 0, glow: new T.Color(0.6, 0.7, 1) };
      const faces = id => { const f = K.FACES[id]; if (!f) return null; const r = K.img(f[0] + '.jpg'); return r.ok ? { im: r.im, i: f[1], n: f[2] } : null; };
      for (const id of K.IDS) faces(id);
      for (const f of ['crew_faces.jpg', 'crew2_faces.jpg', 'crew3_faces.jpg']) K.whenImg(f, () => { if (S.i === 7 || S.i === 9) S.dirty = true; });
      // per slide: image, Ken Burns from/to rects, glow colour (the light it throws into the room)
      const SL = [
        { img: null, glow: '#202838' },                                   // 0 standby
        { img: 'orchid', a: [0.1, 0.12, 0.8, 0.8], b: [0.05, 0.06, 0.9, 0.9], dimImg: 0.28, glow: '#b05a9a' }, // 1 title
        { img: 'la', a: [0.0, 0.08, 0.86, 0.86], b: [0.1, 0.02, 0.8, 0.8], dimImg: 0.75, glow: '#ff9a5a' },     // 2 LA
        { img: 'orchid', a: [0.04, 0.04, 0.92, 0.92], b: [0.12, 0.1, 0.78, 0.78], dimImg: 0.7, glow: '#c06aa8' }, // 3 the club
        { img: 'blueprint', a: [0.0, 0.0, 1, 1], b: [0.14, 0.12, 0.72, 0.72], dimImg: 0.7, glow: '#4a8aff' },     // 4 the greenhouse
        { img: null, glow: '#3a3030' },                                   // 5 the director
        { img: null, glow: '#4ad08a' },                                   // 6 the take
        { img: null, glow: '#ffc068' },                                   // 7 the crew
        { img: null, glow: '#7aa0ff' },                                   // 8 the flight
        { img: null, glow: '#ffc94a' },                                   // 9 in?
      ];
      const draw = () => {
        const c = cv.ctx, i = S.i, rtl = he(); c.clearRect(0, 0, W, Hh); if (i < 0) return;
        c.save(); c.direction = rtl ? 'rtl' : 'ltr'; c.textBaseline = 'alphabetic';
        const txt = (s, x, y, sz, col, al, wgt, sp, f) => { c.font = `${wgt || 900} ${sz}px ${f || font}`; c.fillStyle = col; c.textAlign = al || 'center'; try { c.letterSpacing = (sp || 0) + 'px'; } catch (e) {} c.fillText(s, x, y); };
        const shade = (a) => { const g = c.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, `rgba(0,0,0,${a * 0.3})`); g.addColorStop(0.55, `rgba(0,0,0,${a * 0.1})`); g.addColorStop(1, `rgba(0,0,0,${a})`); c.fillStyle = g; c.fillRect(0, 0, W, Hh); };
        const tag = (s, x, y, col) => { c.font = `800 17px ${bodyF}`; c.textAlign = 'left'; const w = c.measureText(s).width + 26; c.fillStyle = col || 'rgba(255,201,74,0.92)'; c.fillRect(x, y - 22, w, 32); c.fillStyle = '#111'; c.direction = 'ltr'; c.fillText(s, x + 13, y); c.direction = rtl ? 'rtl' : 'ltr'; };
        const corner = () => { c.font = `700 15px ${bodyF}`; c.fillStyle = 'rgba(255,255,255,0.45)'; c.textAlign = 'left'; c.direction = 'ltr'; c.fillText('ORCHID · ' + String(i).padStart(2, '0') + ' / 09', 34, Hh - 28); c.textAlign = 'right'; c.fillText('4X-GEF', W - 34, Hh - 28); c.direction = rtl ? 'rtl' : 'ltr'; };
        const portrait = (id, x, y, r, ring) => { const f = faces(id); c.save(); c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.closePath(); c.fillStyle = '#1b1e26'; c.fill(); c.clip();
          if (f) { const cw = f.im.width / f.n, ch = f.im.height, s = Math.min(cw, ch); c.drawImage(f.im, f.i * cw + (cw - s) / 2, 0, s, s, x - r, y - r, r * 2, r * 2); } c.restore();
          c.lineWidth = 4; c.strokeStyle = ring || K.ACC[id]; c.beginPath(); c.arc(x, y, r + 2, 0, 6.2832); c.stroke(); };
        if (i === 0) { txt('GEFEN', W / 2, Hh / 2 + 8, 34, 'rgba(255,255,255,0.10)', 'center', 900, 18); }
        else if (i === 1) { shade(0.6); txt(t('vl_sl_proj'), W / 2, Hh * 0.42, 40, 'rgba(255,236,200,0.85)', 'center', 800, 16); txt(t('vl_sl_orchid'), W / 2, Hh * 0.64, 150, '#ffffff', 'center', 900, 10); tag(t('vl_sl_conf'), W / 2 - 170, Hh * 0.82, 'rgba(255,90,90,0.9)'); }
        else if (i === 2) { shade(0.75); txt(t('vl_sl_la'), rtl ? W - 64 : 64, Hh - 120, 110, '#fff', rtl ? 'right' : 'left', 900, 4); txt(t('vl_sl_laSub'), rtl ? W - 68 : 68, Hh - 70, 30, 'rgba(255,230,200,0.9)', rtl ? 'right' : 'left', 700); corner(); }
        else if (i === 3) { shade(0.8); txt(t('vl_sl_club'), rtl ? W - 64 : 64, Hh - 130, 96, '#fff', rtl ? 'right' : 'left', 900, 3); txt(t('vl_sl_clubSub'), rtl ? W - 68 : 68, Hh - 82, 30, 'rgba(255,220,240,0.92)', rtl ? 'right' : 'left', 700); txt(t('vl_sl_club2'), rtl ? W - 68 : 68, Hh - 44, 22, 'rgba(255,255,255,0.6)', rtl ? 'right' : 'left', 600, 1, bodyF); corner(); }
        else if (i === 4) { shade(0.7); txt(t('vl_sl_gh'), rtl ? W - 64 : 64, 110, 88, '#fff', rtl ? 'right' : 'left', 900, 3); txt(t('vl_sl_ghSub'), rtl ? W - 68 : 68, 156, 30, 'rgba(190,220,255,0.95)', rtl ? 'right' : 'left', 700); tag('B2 · 40m²', rtl ? 64 : W - 220, Hh - 60, 'rgba(120,180,255,0.9)'); corner(); }
        else if (i === 5) { // a silhouette with a question mark: nobody has a photo
          const g = c.createRadialGradient(W * 0.72, Hh * 0.5, 10, W * 0.72, Hh * 0.5, 300); g.addColorStop(0, 'rgba(120,100,90,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, Hh);
          c.fillStyle = '#060606'; c.beginPath(); c.arc(W * 0.72, Hh * 0.36, 70, 0, 6.3); c.fill(); c.beginPath(); c.moveTo(W * 0.72 - 150, Hh); c.quadraticCurveTo(W * 0.72 - 140, Hh * 0.56, W * 0.72, Hh * 0.55); c.quadraticCurveTo(W * 0.72 + 140, Hh * 0.56, W * 0.72 + 150, Hh); c.fill();
          txt('?', W * 0.72, Hh * 0.47, 120, 'rgba(255,255,255,0.75)', 'center', 900); txt(t('vl_sl_dir'), rtl ? W * 0.42 : 70, Hh * 0.45, 84, '#fff', rtl ? 'right' : 'left', 900, 3); txt(t('vl_sl_dirSub'), rtl ? W * 0.42 : 72, Hh * 0.45 + 50, 26, 'rgba(255,255,255,0.7)', rtl ? 'right' : 'left', 600, 0, bodyF); corner(); }
        else if (i === 6) { const n = Math.round(S.num), s = '$' + n.toLocaleString('en-US');
          txt(t('vl_sl_take'), W / 2, Hh * 0.27, 40, 'rgba(150,255,190,0.85)', 'center', 800, 14); c.direction = 'ltr'; txt(s, W / 2, Hh * 0.62, 150, '#eafff0', 'center', 900, 2); c.direction = rtl ? 'rtl' : 'ltr'; txt(t('vl_sl_takeSub'), W / 2, Hh * 0.78, 26, 'rgba(255,255,255,0.55)', 'center', 600, 3, bodyF); corner(); }
        else if (i === 7) { txt(t('vl_sl_crew'), W / 2, 86, 46, 'rgba(255,214,140,0.95)', 'center', 900, 12);
          const ids = ['gefen', 'yoav', 'hadar', 'ido', 'nehorai', 'dolev'], ord = rtl ? ids : ids; for (let k = 0; k < 6; k++) { const id = ord[k], x = rtl ? W - (120 + k * 208) : 120 + k * 208, y = 248; portrait(id, x, y, 72);
            txt(self.nameOf(id), x, y + 120, 34, '#fff', 'center', 900); txt(t('vl_r_' + id), x, y + 158, 21, K.ACC[id], 'center', 700, 0, bodyF); } corner(); }
        else if (i === 8) { // the jet's tail, the registration, the time
          c.save(); c.translate(W * 0.73, Hh * 0.55); c.fillStyle = '#e9ecf2'; c.beginPath(); c.moveTo(-260, 150); c.lineTo(-40, 150); c.lineTo(110, -150); c.lineTo(20, -150); c.closePath(); c.fill();
          c.fillStyle = '#c99a3a'; c.beginPath(); c.moveTo(-140, 150); c.lineTo(-60, 150); c.lineTo(70, -110); c.lineTo(30, -110); c.closePath(); c.fill(); c.fillStyle = '#e9ecf2'; c.fillRect(-40, -175, 240, 26);
          c.fillStyle = '#20242c'; c.font = `900 34px ${font}`; c.textAlign = 'center'; c.direction = 'ltr'; c.fillText('4X-GEF', -100, 120); c.restore(); c.direction = rtl ? 'rtl' : 'ltr';
          txt(t('vl_sl_fly'), rtl ? W * 0.45 : 70, Hh * 0.34, 54, 'rgba(180,205,255,0.95)', rtl ? 'right' : 'left', 900, 10); c.direction = 'ltr'; txt('02:00', rtl ? W * 0.45 : 64, Hh * 0.66, 170, '#fff', rtl ? 'right' : 'left', 900, 2); c.direction = rtl ? 'rtl' : 'ltr';
          txt(t('vl_sl_flySub'), rtl ? W * 0.45 : 70, Hh * 0.8, 28, 'rgba(255,255,255,0.7)', rtl ? 'right' : 'left', 700, 2, bodyF); corner(); }
        else if (i === 9) { const ids = ['yoav', 'hadar', 'ido', 'nehorai', 'dolev', 'gefen']; for (let k = 0; k < 6; k++) { c.globalAlpha = 0.85; portrait(ids[k], W / 2 + (k - 2.5) * 150, Hh * 0.74, 46); } c.globalAlpha = 1; txt(t('vl_sl_in'), W / 2, Hh * 0.5, 190, '#ffc94a', 'center', 900, 8); }
        c.restore(); cv.needsUpdate = true;
      };
      const ease = x => x * x * (3 - 2 * x);
      return {
        mat, cv, S,
        set(i, dur) { if (i === S.i) return; S.next = i; S.dur = dur || 8; S.fadeOut = S.i >= 0 ? 0.22 : 0.001; },
        on: false, power(on) { this.on = !!on; },
        update(dt) {
          const u = mat.uniforms;
          if (S.next !== undefined) { // a quick dip to black between slides (the projector's shutter)
            S.fadeOut -= dt; u.uB.value = Math.max(0, u.uB.value - dt / 0.22);
            if (S.fadeOut <= 0) { S.i = S.next; S.next = undefined; S.t = 0; S.num = 0; const sl = SL[S.i] || SL[0]; S.sl = sl;
              if (sl.img) { u.tImg.value = imgs[sl.img]; u.uImgK.value = 1; u.uImgA.value = sl.dimImg || 0.6; } else u.uImgK.value = 0; S.glow.set(sl.glow).convertSRGBToLinear(); S.dirty = true; }
          } else if (this.on) u.uB.value = Math.min(1, u.uB.value + dt / 0.5); else u.uB.value = Math.max(0, u.uB.value - dt / 0.8);
          u.uIdle.value = 1 - u.uB.value;
          S.t += dt; const sl = S.sl;
          if (sl && sl.img) { const k = ease(Math.min(1, S.t / Math.max(3, S.dur))), a = sl.a, b = sl.b; u.uRect.value.set(lerp(a[0], b[0], k), 1 - lerp(a[1], b[1], k) - lerp(a[3], b[3], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)); }
          if (S.i === 6) { const k = Math.min(1, S.t / 2.6), e = 1 - Math.pow(1 - k, 3), n = 40000000 * e; if (Math.abs(n - S.num) > 1) { S.num = n; S.numT -= dt; if (S.numT <= 0 || k >= 1) { S.numT = 1 / 24; S.dirty = true; } } }
          if (S.dirty) { S.dirty = false; draw(); }
        },
        glow() { return S.glow; },
        bright() { return mat.uniforms.uB.value; },
        redraw() { S.dirty = true; },
      };
    },

    /* ---------------------------------------------------------------- the overlay, audio, steps */
    ui() {
      const host = HHud.el || this.H.stage || document.body;
      this.$ = KIT.ui('vl', KIT.IDS, host, id => this.nameOf(id), i => this.pick(i), () => { this._skipReq = true; }, () => { this._tap = true; }, id => this.setActive(id, true));
      this.$.skip.textContent = t('vl_skip');
      this.$.cur(this.curId); this.$.crewShow(false);
    },
    audioStart() {
      const A = window.HAudio; if (!A) return;
      try {
        const tr = A.tracks || [];
        A.music(tr.indexOf('villa') >= 0 ? 'villa' : tr.indexOf('lounge') >= 0 ? 'lounge' : null); A.musicIntensity(1);
        if (A.muffle) A.muffle(0.55);
        A.ambience(0.4, { rain: 0, wind: 0.25, crickets: 0.55, birds: 0, booms: 0 });
      } catch (e) {}
    },
    footstep(a) {
      if (!window.HAudio || !HAudio.step) return; const C = this.C, x = a.x, z = a.z;
      const inCine = x > C.CI.x0 && x < C.CI.x1 && z > C.CI.z0 && z < C.CI.z1;
      const inside = (x > -17 && x < 10 && z > -8.4 && z < 2) || (x > C.VS.x0 && x < C.VS.x1 && z > C.VS.z0 && z < C.VS.z1);
      try { HAudio.step({ surface: inCine ? 'carpet' : inside ? 'marble' : 'concrete', vol: a === this.cur() ? 0.42 : 0.16 }); } catch (e) {}
    },
    say(who, key, o) {
      const s = t(key); this.$.say(who, s); this.S.said[key] = true;
      const m = this.member(who); if (m) { m.talkT = Math.max(m.talkT || 0, Math.min(6, 1.2 + s.length * 0.05)); }
      this._subT = (o && o.hold) || Math.min(7, 1.6 + s.length * 0.055);
      return this._subT;
    },
    lineDur(key) { return this.T.fast ? 0.05 : Math.min(6.5, 1.5 + t(key).length * 0.058); },

    /* ---------------------------------------------------------------- the frame */
    update(dt) {
      if (!this.active) return;
      const S = this.S, H = this.H; if (dt <= 0) { this.placeRigs(); return; }
      S.t += dt; S.time += dt; this.uT.value = S.t;
      if (this._subT > 0) { this._subT -= dt; if (this._subT <= 0) this.$.say(null); }
      { const tp = this.phase !== 'roam'; if (this._tapOn !== tp && this.$ && this.$.tapOn) { this._tapOn = tp; this.$.tapOn(tp); } } // staged parts: a tap on the screen = E (phones have no button there)
      // doors, the fridge, the fire, the light level of the cinema
      this.doors(dt);
      S.fire += (S.fireT - S.fire) * Math.min(1, dt * 1.6);
      for (const f of this.fires || []) if (f.material.uniforms) f.material.uniforms.uOn.value = S.fire; else f.visible = S.fire > 0.08;
      S.dim += (S.dimT - S.dim) * Math.min(1, dt * 0.9);
      this.lightTick(dt); this.shoreTick(dt);
      if (this.slides) { this.slides.update(dt); const L = this.L; if (L && L.screen) { const b = this.slides.bright(); L.screen.color.copy(this.slides.glow()).lerp(this._scrW || (this._scrW = new this.H.T.Color(0.62, 0.66, 0.8)), 0.42); L.screen.intensity = 3.0 * b; } if (this.beam) this.beam.material.uniforms.uK.value = this.slides.bright(); if (this.haloPts) { const c = this.haloPts.geometry.attributes.color; const b = this.slides.bright() * 0.9; c.setXYZ(this._projHalo, b, b, b * 1.05); c.needsUpdate = true; } }
      if (this.phase === 'arrive') this.arriveTick(dt);
      else if (this.phase === 'roam') this.roamTick(dt);
      else if (this.phase === 'pitch' || this.phase === 'vote') this.pitchTick(dt);
      else if (this.phase === 'done') this.doneTick(dt);
      if (!this.active) return;
      this.poseMembers(dt);
      this.placeRigs();
    },
    doors(dt) {
      const N = this.N, C = this.C, near = (x, z, r) => this.members.some(m => !m.ghost && (m.x - x) * (m.x - x) + (m.z - z) * (m.z - z) < r * r);
      const pvT = this.phase === 'arrive' ? (this.ar && this.ar.t > 6.0 ? 1 : 0) : near(7.0, -12.5, 2.6) ? 1 : 0;
      N.pivotA += (pvT - N.pivotA) * Math.min(1, dt * 1.8); N.pivot.rotation.y = -1.35 * sstep(0, 1, N.pivotA);
      const cdT = (this.phase === 'roam' && near(C.CIN_DOOR.x, (C.CIN_DOOR.z0 + C.CIN_DOOR.z1) / 2, 2.0)) || this._cinOpen ? 1 : 0;
      N.cinDoorA += (cdT - N.cinDoorA) * Math.min(1, dt * 2.2); N.cinDoor.rotation.y = 1.4 * sstep(0, 1, N.cinDoorA);
      const S = this.S; if (S.fridgeT > 0) S.fridgeT -= dt;
      const fT = S.fridgeT > 0 ? 1 : 0; S.fridge += (fT - S.fridge) * Math.min(1, dt * 2.5);
      N.fridge[0].rotation.y = -1.9 * sstep(0, 1, S.fridge); N.fridge[1].rotation.y = 1.9 * sstep(0, 1, S.fridge);
    },

    /* ---------------------------------------------------------------- the arrival */
    startArrive() {
      const H = this.H, S = this.S; this.phase = 'arrive';
      const P = { gefen: [7.6, -21.0, Math.PI], yoav: [8.5, -21.7, Math.PI], hadar: [6.7, -22.2, Math.PI], ido: [9.7, -22.3, Math.PI], nehorai: [7.8, -22.9, Math.PI], dolev: [6.3, -21.2, Math.PI] };
      for (const m of this.members) { const p = P[m.id]; m.x = p[0]; m.z = p[1]; m.h = p[2]; m.y = 0; m.spd = 0; m.seq = null; m.walk = null; m.seated = false; m.ghost = true; }
      this.ar = { t: 0, li: 0, ci: -1, end: 27.5,
        lines: [[5.4, 'gefen', 'vl_a1'], [8.7, 'nehorai', 'vl_a2'], [10.8, 'gefen', 'vl_a3'], [13.0, 'ido', 'vl_a4'], [15.1, 'gefen', 'vl_a5'], [18.2, 'yoav', 'vl_a6'], [21.2, 'gefen', 'vl_a7'], [24.2, 'hadar', 'vl_a8']],
        cuts: [0, 4.6, 12.0, 17.2] };
      this.$.letterbox(true); this.$.skipShow(true); this.$.crewShow(false);
      this.$.cardShow(t('vl_title'), t('vl_sub'), true);
      HHud.fade(1, 0); setTimeout(() => { if (this.active) HHud.fade(0, 1.6); }, 60);
      HHud.help(t('vl_helpScene')); HHud.setObjective('', []);
      if (window.HReal && this._real) HReal.cine({ letterbox: 0, dof: { focus: 30, range: 12, max: 6 } });
    },
    arriveTick(dt) {
      const A = this.ar, H = this.H; A.t += dt * (this.T.fast ? 8 : 1);
      // input: E / Space / tap jumps to the next line, skip leaves the scene
      const adv = H.actionPressed() || H.pressed('Space') || this._tap; this._tap = false;
      if (this._skipReq) { this._skipReq = false; this.startRoam(true); return; }
      if (adv && A.li < A.lines.length) { const nt = A.lines[A.li][0]; if (nt > A.t) A.t = nt; }
      // the cuts (and where everyone is at each one)
      let ci = 0; for (let i = 0; i < A.cuts.length; i++) if (A.t >= A.cuts[i]) ci = i;
      if (ci !== A.ci) { A.ci = ci; this.arriveCut(ci); }
      while (A.li < A.lines.length && A.t >= A.lines[A.li][0]) { const L = A.lines[A.li++]; this.say(L[1], L[2]); }
      if (A.t > 4.2) this.$.cardShow(null, null, false);
      // walking: everyone heads to their mark for this shot
      for (const m of this.members) { if (!m.mark) continue; const d = KIT.stepTo(this.W, m, m.mark[0], m.mark[1], m.markSp || 1.25, dt * (this.T.fast ? 8 : 1)); if (d < 0.08 && m.mark[2] !== undefined) m.h += wrapA(m.mark[2] - m.h) * Math.min(1, dt * 3); }
      if (A.t >= A.end) this.startRoam(false);
    },
    arriveCut(ci) {
      const set = (id, x, z, h, mx, mz, mh, sp) => { const m = this.member(id); if (x !== null) { m.x = x; m.z = z; m.h = h; m.y = this.floorY(x, z) || 0; } m.mark = [mx, mz, mh]; m.markSp = sp || 1.25; };
      if (ci === 0) { this.shotTo('establish'); }
      else if (ci === 1) { this.shotTo('court');
        set('gefen', null, 0, 0, 7.1, -13.9, Math.PI, 1.3); set('yoav', null, 0, 0, 7.9, -14.6, Math.PI, 1.25); set('hadar', null, 0, 0, 6.3, -14.8, Math.PI, 1.2);
        set('ido', null, 0, 0, 8.5, -15.6, Math.PI, 1.15); set('nehorai', null, 0, 0, 7.2, -15.8, Math.PI, 1.2); set('dolev', null, 0, 0, 6.0, -16.0, Math.PI, 1.1); }
      else if (ci === 2) { this.shotTo('vest');
        set('gefen', 8.0, -9.3, 1.9, 8.55, -9.35, 2.1, 0.9); set('ido', 8.0, -10.9, Math.PI / 2, 9.15, -10.55, Math.PI / 2, 1.0); set('yoav', 7.0, -11.6, 1.2, 7.7, -11.5, 1.3);
        set('hadar', 6.9, -12.1, 0.6, 7.3, -11.2, 1.0, 0.8); set('nehorai', 8.3, -11.9, 0.9, 8.9, -11.75, 1.3, 0.8); set('dolev', 6.3, -11.0, 1.3, 6.7, -10.6, 1.5, 0.7); }
      else if (ci === 3) { this.shotTo('grArrive');
        set('gefen', 5.6, -4.6, Math.PI, 5.4, -3.2, Math.PI, 1.1); set('yoav', 6.4, -8.2, Math.PI * 0.95, 4.5, -5.2, 0.35); set('hadar', 7.2, -8.6, Math.PI, 5.3, -5.9, 0.05);
        set('ido', 8.0, -9.0, Math.PI, 6.4, -5.8, -0.4); set('nehorai', 6.8, -9.4, Math.PI, 7.0, -4.9, -0.75); set('dolev', 5.6, -8.8, Math.PI, 3.8, -4.3, 0.8); }
    },
    skipArrive() { if (this.active && this.phase === 'arrive') this.startRoam(true); },

    /* ---------------------------------------------------------------- free roam */
    startRoam(skipped) {
      const H = this.H, S = this.S, C = this.C;
      this.phase = 'roam'; this.ar = null; this.forceShot = null; this.cshot = null;
      this.$.letterbox(false); this.$.skipShow(false); this.$.cardShow(null, null, false); this.$.crewShow(true); this.$.cur(this.curId);
      if (window.HReal && this._real) HReal.cine({ letterbox: 0 });
      if (skipped) { HHud.fade(1, 0); setTimeout(() => { if (this.active) HHud.fade(0, 0.8); }, 80); this.$.say(null); }
      // where the arrival left everyone (or, skipped, the same marks)
      const G = { gefen: [5.4, -3.2, Math.PI], yoav: [4.5, -5.2, 0.35], hadar: [5.3, -5.9, 0.05], ido: [6.4, -5.8, -0.4], nehorai: [7.0, -4.9, -0.75], dolev: [3.8, -4.3, 0.8] };
      for (const m of this.members) { if (skipped || m.ghost) { const g = G[m.id]; m.x = g[0]; m.z = g[1]; m.h = g[2]; m.y = this.floorY(m.x, m.z) || 0; } m.ghost = false; m.mark = null; m.seq = null; m.spd = 0; m.vx = m.vz = 0; m.idle = null; this.planHang(m); }
      const A = this.cur(); A.path = null; A.at = 0;
      H.cam.yaw = A.h; this._yaw = A.h; H.cam.pitch = 0.16; this.fp = null; this.cp = null; this._camBlend = skipped ? 0 : 1;
      this.objective(); HHud.help(Input.touchMode ? t('vl_helpT') : t('vl_help'));
      this._roamT = 0; this._nudge = 0;
    },
    // the route from where a member stands to their hang-out spot (simple waypoints through the doorways)
    planHang(m) {
      const C = this.C, hg = C.HANG[m.id]; if (!hg) return;
      const R = { hadar: [[2.0, -5.3], [-2.4, -5.72]], nehorai: [[1.5, -5.25], [-4.9, -5.6], [-7.2, -5.7], [-7.7, -3.2], [-10.4, -3.45]],
        ido: [[6.8, -8.6], [7.8, -10.3], [10.05, -10.3], [10.5, -11.75], [13.2, -11.75]], yoav: [[4.0, -1.6], [2.2, -1.55]],
        dolev: [[4.6, -1.0], [3.6, 1.7], [3.9, 4.6], [4.4, 5.6]], gefen: [[4.4, 0.2], [3.4, 2.4]] };
      m.path = (R[m.id] || [[hg[0], hg[1]]]).map(p => p.slice()); m.hangH = m.id === 'dolev' ? 0 : m.id === 'gefen' ? 0 : hg[2]; m.atHang = false; m.stuckT = 0;
    },
    roamTick(dt) {
      const H = this.H, S = this.S, A = this.cur(), C = this.C; this._roamT += dt;
      this.switchKeys();
      // the player's member: walk (unless a little scene runs), the interaction prompt
      if (A.seq) this.seqTick(A, dt);
      else {
        if (A.seated) this.unseat(A);
        KIT.walk(this.W, A, dt, { yaw: this._yaw === undefined ? H.cam.yaw : this._yaw }, { walk: C.WALK, run: C.RUN });
        // the nearest thing to do
        let best = null, bd = 1e9; for (const a of C.ACTS) { const d = Math.hypot(A.x - a[0], A.z - a[1]); if (d < a[2] && d < bd) { bd = d; best = a; } }
        S.act = best ? { kind: best[3], x: best[0], z: best[1] } : null;
        if (S.act) { HHud.prompt(Input.touchMode ? '' : 'E', this.actLabel(S.act.kind)); if (H.actionPressed() || this._tap) { this._tap = false; this.act(S.act.kind); } }
        else HHud.prompt();
      }
      this._tap = false;
      // the rest of the crew live their own evening
      for (const m of this.members) if (m !== A) this.aiTick(m, dt);
      // the pitch nudge: after a few discoveries (or a while), the cinema
      const ready = S.seenList.length >= 3 || this._roamT > 85;
      if (ready && !this._cineReady) { this._cineReady = true; this.objective(); HHud.toast(t('vl_o_cinema'), '#ffc94a'); }
      if (this._cineReady) { this._nudge += dt; if (this._nudge > 32 && !S.said.vl_b_cin) { this.say('yoav', 'vl_b_cin'); } }
      // barks: walking past someone
      for (const m of this.members) { if (m === A || m.seq || !m.atHang) continue; const d = Math.hypot(m.x - A.x, m.z - A.z);
        m.look = d < 3.2 ? A : null;
        if (d < 2.3 && !S.bark[m.id] && !A.seq && (this._subT || 0) <= 0) { S.bark[m.id] = true; this.say(m.id, 'vl_b_' + m.id); } }
    },
    unseat(m) { m.seated = false; const r = m.rig; r.base = undefined; r.seatY = undefined; },
    aiTick(m, dt) {
      if (m.seq) { this.seqTick(m, dt); return; }
      if (m.path && m.path.length) {
        if (m.seated) this.unseat(m);
        const p = m.path[0], d = KIT.stepTo(this.W, m, p[0], p[1], 1.25, dt);
        if (d < 0.18) m.path.shift();
        if (m.stuck > 2.2) { m.x = p[0]; m.z = p[1]; m.path.shift(); m.stuck = 0; m.y = this.floorY(m.x, m.z) || 0; } // a ghost step past a jam
        if (!m.path.length) { m.atHang = true; m.spd = 0; this.settle(m); }
        return;
      }
      m.spd = 0;
      if (m.atHang && !m.look) m.h += wrapA(m.hangH - m.h) * Math.min(1, dt * 2.5);
      else if (m.look && !m.seated && m.hang !== 'barLean' && m.hang !== 'island') { const a = Math.atan2(m.look.x - m.x, m.look.z - m.z); m.h += wrapA(a - m.h) * Math.min(1, dt * 1.6); }
    },
    // arriving at the hang-out: sit down / lean on the counter
    settle(m) {
      const r = m.rig, C = this.C;
      if (m.id === 'yoav') { m.seated = true; m.x = 2.2; m.z = -1.55; m.h = -Math.PI / 2; m.y = -0.45; r.base = 'sitLow'; r.seatY = 0.5; }
      else if (m.id === 'dolev') { m.seated = true; m.x = 4.4; m.z = 5.92; m.h = 0; m.y = -0.42; r.base = 'sitLow'; r.seatY = 0.42; }
      else if (m.id === 'hadar') { m.x = -2.4; m.z = -5.74; m.h = Math.PI; }
      else if (m.id === 'nehorai') { m.x = -10.4; m.z = -3.48; m.h = Math.PI; }
    },
    actLabel(k) { return k === 'fire' ? t(this.S.fireT > 0.5 ? 'vl_p_fireOff' : 'vl_p_fireOn') : t('vl_p_' + k); },
    objective() {
      const S = this.S, n = S.seenList.length, m = this.C.SEEN.length;
      if (this.phase === 'roam') HHud.setObjective(t('vl_o_look'), [{ t: t('vl_o_lookN', { n, m }), done: n >= m, cur: !this._cineReady }, { t: t('vl_o_cinema'), cur: !!this._cineReady }]);
      else if (this.phase === 'pitch') HHud.setObjective(t('vl_o_pitch'), []);
      else if (this.phase === 'vote') HHud.setObjective(t('vl_o_vote'), []);
      else HHud.setObjective('', []);
    },
    seen(kind) { const S = this.S; if (S.seen[kind] || this.C.SEEN.indexOf(kind) < 0) return; S.seen[kind] = true; S.seenList.push(kind); HHud.toast(t('vl_seen', { s: t('vl_s_' + kind) }), '#ffc94a'); this.objective(); },

    /* ---------------------------------------------------------------- interactions: small scripted moments */
    act(kind) {
      const A = this.cur(); if (!A || A.seq || this.phase !== 'roam') return false;
      const S = this.S, id = A.id, other = (want, alt) => (want !== id ? want : alt);
      if (kind === 'cinema') { this.startPitch(); return true; }
      const P = { bar: [-1.7, -5.72, Math.PI], fridge: [-15.65, -6.75, Math.PI], cars: [9.2, -10.3, Math.PI / 2], fire: [-4.85, -2.4, -Math.PI / 2], art: [8.75, -1.6, Math.PI / 2], view: [16.3, 12.2, 0.25], piano: [8.3, -1.95, -0.35] }[kind];
      const lines = [];
      let pose = null, dur = 3, cam = null, fx = null;
      if (kind === 'bar') { S.drinks++; lines.push([0.7, id, 'vl_bar_' + id]); pose = ['barLean', 1]; dur = 4.2; cam = [0.6, 1.55, -3.4, -1.9, 1.25, -6.3]; fx = { glass: true }; }
      else if (kind === 'fridge') { S.fridgeT = 6; lines.push([0.6, id, id === 'gefen' ? 'vl_fr_1' : S.said.vl_fr_1 ? 'vl_fr_2' : 'vl_fr_1']); if (id !== 'gefen') lines.push([3.4, 'gefen', 'vl_fr_gefen']); dur = id !== 'gefen' ? 6.2 : 3.6; cam = [-13.4, 1.7, -4.6, -15.6, 1.4, -7.6]; KIT.sfx('door', null, { vol: 0.25 }); }
      else if (kind === 'cars') { if (id === 'gefen') { lines.push([0.5, id, 'vl_car_g']); dur = 3.6; } else { lines.push([0.5, id, 'vl_car_1'], [3.6, 'gefen', 'vl_car_2'], [7.0, 'ido', 'vl_car_3']); dur = 9.6; } cam = [8.7, 1.5, -8.95, 13.2, 0.75, -11.9]; }
      else if (kind === 'fire') { S.fireT = S.fireT > 0.5 ? 0 : 1; lines.push([0.4, id, S.fireT ? 'vl_fire_on' : 'vl_fire_off']); pose = ['point', 1]; dur = 2.4; KIT.sfx('whoosh', null, { vol: 0.3, intensity: 0.3 }); }
      else if (kind === 'art') { lines.push([0.4, id === 'gefen' ? 'yoav' : id, 'vl_art_1'], [2.4, 'gefen', 'vl_art_2'], [4.3, 'dolev', 'vl_art_3'], [6.4, other('hadar', 'nehorai'), 'vl_art_4']); dur = 8.6; cam = [6.6, 1.55, -0.3, 9.9, 2.4, -1.9]; }
      else if (kind === 'view') { lines.push([0.6, id, 'vl_view_1'], [4.2, other('ido', 'nehorai'), 'vl_view_2'], [7.6, other('yoav', 'hadar'), 'vl_view_3']); dur = 10.6; cam = [17.4, 1.9, 10.6, -60, -18, 80]; }
      else if (kind === 'piano') { lines.push([0.8, id, 'vl_piano_1'], [3.6, other('hadar', 'gefen'), 'vl_piano_2']); pose = ['type', 1]; dur = 6.2; cam = [6.6, 1.45, -3.2, 8.2, 0.9, -1.5]; fx = { notes: true }; }
      A.seq = { kind, t: 0, dur, lines, li: 0, spot: P, pose, cam, fx, arrived: false };
      HHud.prompt(); this.seen(kind);
      return true;
    },
    seqTick(m, dt) {
      const q = m.seq; if (!q) return;
      if (!q.arrived && q.spot) { const d = KIT.stepTo(this.W, m, q.spot[0], q.spot[1], 1.4, dt); if (d > 0.12 && m.stuck < 1.2) return; q.arrived = true; m.spd = 0; m.vx = m.vz = 0; }
      if (q.spot) m.h += wrapA(q.spot[2] - m.h) * Math.min(1, dt * 5);
      const adv = m === this.cur() && (this.H.actionPressed() || this.H.pressed('Space') || this._tap); this._tap = false;
      if (adv && q.li < q.lines.length) { const nt = q.lines[q.li][0]; if (nt > q.t) q.t = nt; }
      else if (adv && q.li >= q.lines.length) q.t = Math.max(q.t, q.dur - 0.3);
      q.t += dt * (this.T.fast ? 6 : 1);
      while (q.li < q.lines.length && q.t >= q.lines[q.li][0]) { const L = q.lines[q.li++]; this.say(L[1], L[2]); }
      if (q.fx && q.fx.glass) this.showProp(m.rig, 'glass', q.t > 0.9 && q.t < q.dur - 0.2);
      if (q.fx && q.fx.notes) { const k = Math.floor(q.t * 3); if (k !== q.nk && q.t < 3.2) { q.nk = k; KIT.sfx('ui', 'beep', { vol: 0.18 }); } }
      if (q.t >= q.dur) { m.seq = null; this.hideProps(m.rig); }
    },
    // test hooks
    warp(id, x, z, h) { const m = this.member(id); if (!m) return; m.x = x; m.z = z; if (h !== undefined) m.h = h; m.y = this.floorY(x, z) || 0; m.path = null; m.seq = null; if (m === this.cur()) { this.fp = null; this.cp = null; if (h !== undefined) { this.H.cam.yaw = h; this._yaw = h; } } },

    /* ---------------------------------------------------------------- switching */
    grabKeys() {
      const P = Input.pressed, k = this._keys || (this._keys = { tab: false, n: 0 }); k.tab = false; k.n = 0;
      if (!this.ownSwitch) return;
      if (P.has('Tab')) { k.tab = true; P.delete('Tab'); }
      for (let i = 1; i <= 6; i++) if (P.has('Digit' + i)) { k.n = i; P.delete('Digit' + i); }
    },
    switchKeys() { const k = this._keys; if (!k) return; const ids = KIT.IDS;
      if (k.tab) this.setActive(ids[(ids.indexOf(this.curId) + 1) % ids.length], true); else if (k.n) this.setActive(ids[k.n - 1], true);
      k.tab = false; k.n = 0; },
    setActive(id, user) {
      if (!this.active) return false;
      const k = this.members.findIndex(m => m.id === id); if (k < 0) return false; if (k === this.ci) return true;
      const F = this.cur(), D = this.members[k];
      if (this.phase !== 'roam' || F.seq || D.seq) { if (user) HHud.toast(t('vl_switchNo'), '#ffb46a'); return false; }
      F.vx = F.vz = 0; F.spd = 0; D.vx = D.vz = 0; D.path = null; D.atHang = false;
      // the one you leave goes back to what they were doing
      this.planHang(F); F.path = [[F.x, F.z]].concat(F.path || []); if (F.id === 'gefen' && this._cineReady) F.path = [[F.x, F.z]];
      if (D.seated) this.unseat(D);
      this.ci = k;
      if (this.fp) { this.fp.x0 = this.fp.x; this.fp.z0 = this.fp.z; this.fp.t = 0; this.fp.d = 0.55; }
      this.cp = null; this.H.cam.yaw = D.h; this._yaw = D.h; this.H.cam.pitch = 0.16;
      KIT.sfx('whoosh', null, { intensity: 0.4, vol: 0.45 });
      this.$.cur(id); HHud.prompt(); this.objective();
      if (this.o.onSwitch) { try { this.o.onSwitch(id); } catch (e) {} }
      return true;
    },

    /* ---------------------------------------------------------------- the rigs */
    poseMembers(dt) {
      const t = this.S.t, A = this.cur();
      for (const m of this.members) {
        const r = m.rig; m.at += dt * (m.spd > 0.2 ? m.spd / (m.spd > 2.6 ? 4.0 : 1.35) : 1);
        // the HD scan: keep its joint quaternions unit length (its mocap layer reads them back when the clip time stands still)
        if (m.hdB === undefined) { m.hdB = null; if (r.crew === 'gefen') r.group.traverse(o => { if (o.isSkinnedMesh && o.skeleton) m.hdB = o.skeleton.bones; }); }
        if (m.hdB) for (const bn of m.hdB) bn.quaternion.normalize();
        if (m.talkT > 0) m.talkT -= dt;
        const talk = m.talkT > 0 ? Math.min(1, m.talkT * 2) : 0;
        try {
          if (m.scene) { this.scenePose(m, t); }
          else if (m.spd > 0.2) { r.base = undefined; r.setPose(m.spd > 2.6 ? 'run' : 'walk', m.at, 1); }
          else if (m.seq && m.seq.arrived && m.seq.pose) { r.setPose(KIT.pose(m.seq.pose[0], 'idle'), m.seq.pose[0] === 'barLean' || m.seq.pose[0] === 'type' ? (m.seq.pose[1] || 1) : t, m.seq.pose[1]); if (m.seq.fx && m.seq.fx.glass && m.seq.t > 1) this.bl(r, 'sip', t, 1, 0.9, 'armR'); }
          else if (m.seated) { r.setPose(KIT.pose('sitLow', 'sit'), t + m.k, m.id === 'dolev' ? 0.15 : 0.35); }
          else if (m.atHang && (m.hang === 'barLean' || m.hang === 'island')) { r.base = undefined; r.setPose(KIT.pose('barLean', 'lean'), 1, 1); }
          else if (m.atHang && m.hang === 'cars') { r.base = undefined; const c = (t + m.k * 3) % 14; r.setPose(c > 10 && c < 13 ? KIT.pose('crouch', 'idle') : 'idle', c > 10 && c < 13 ? Math.min(1, (c - 10) * 2, (13 - c) * 2) : t, 1); }
          else { r.base = undefined; r.setPose('idle', t + m.k, 1); }
          if (talk > 0.05 && m.spd < 0.2 && !m.scene) this.bl(r, 'talk', t, 0.8, talk * 0.85, 'upper');
        } catch (e) {}
        KIT.hdFlush(r);
        if (r.lookAt) { try { const L = m.lookAtP || (m.look ? m.look.rig.group : null); r.lookAt(L ? this.headOf(L) : null, 0.8); } catch (e) {} }
      }
    },
    headOf(o) { const v = this._hv || (this._hv = new this.H.T.Vector3()); if (o.isVector3) return o; o.getWorldPosition(v); v.y += 1.6; return v; },
    placeRigs() {
      if (!this.active) return;
      for (const m of this.members) { const g = m.rig.group; if (g.parent !== this.scene) this.scene.add(g); g.visible = !m.hidden; g.position.set(m.x, m.y || 0, m.z); g.rotation.set(0, m.h, 0); }
    },

    /* ---------------------------------------------------------------- the camera */
    camera(dt, c, mouse) {
      if (!this.active) return;
      const rdt = this.H.realDt || dt;
      if (this.forceShot) { this.camHide(null); this.applyShot(c, this.forceShot, 1); return; }
      if (this.cshot) { this.camHide(null); this.shotCam(c, rdt); return; }
      this.followCam(c, mouse, rdt);
    },
    // named framings: [px, py, pz, lx, ly, lz, fov] + a second pose the camera drifts to over the shot
    SHOTS: {
      establish: { a: [30, 16, 44, 4, 1.5, -5, 40], b: [19, 10, 31, 5, 1.2, -6, 40], dur: 4.8, dof: 34 },
      court: { a: [3.6, 1.45, -28.6, 8.6, 1.9, -13.0, 50], b: [4.3, 1.42, -25.4, 8.2, 1.75, -13.4, 44], dur: 7.6, dof: 11, dofR: 10 }, // behind them, the lit house ahead: they walk up to it and turn round
      vest: { a: [6.2, 1.52, -8.85, 11.4, 1.05, -10.75, 40], b: [6.55, 1.5, -8.95, 11.4, 1.05, -10.75, 39], dur: 5.4, dof: 4.6, dofR: 5.5 },
      grArrive: { a: [8.6, 1.65, 1.3, 5.2, 1.35, -5.0, 48], b: [7.9, 1.6, 0.5, 5.2, 1.3, -5.0, 48], dur: 10.5, dofOn: 'gefen' },
      // screenshot framings (HVilla.shot(name))
      gr: { a: [8.6, 1.7, 1.4, -3.5, 1.4, -5.5, 62] }, grBack: { a: [-4.8, 1.7, -6.9, 8.0, 1.2, 1.5, 62] }, lounge: { a: [3.6, 1.2, 0.9, -3.0, 0.4, -3.6, 58] },
      kitchen: { a: [-7.2, 1.65, 1.2, -13.5, 1.1, -5.5, 60] }, bar: { a: [1.6, 1.5, -2.6, -2.6, 1.3, -6.9, 56] }, garage: { a: [8.2, 1.55, -8.8, 15.5, 0.8, -12.2, 56] },
      courtW: { a: [3.5, 1.4, -29.5, 9.5, 2.2, -12.0, 56] }, house: { a: [14.5, 2.6, -30.5, 4.0, 3.2, -10.0, 56] },
      terrace: { a: [16.5, 1.8, 11.5, -2.0, 1.0, 2.5, 58] }, pool: { a: [-2.6, 1.7, 5.2, 12.0, -1.0, 12.6, 58] }, view: { a: [17.4, 1.9, 10.6, -60, -18, 80, 54] },
      sea: { a: [3.0, 1.6, 4.0, 40, -6, 100, 60] }, cinema: { a: [11.0, 1.9, -0.6, 17.7, 1.4, -3.6, 58] }, cliff: { a: [45, 6, 48, 2, -6, 0, 50] }, aerial: { a: [32, 26, 40, 2, 0, -8, 46] },
    },
    shotTo(name, o) { const S = this.SHOTS[name] || name; this.cshot = { def: S, t: 0, dur: S.dur || 6 }; this.camHide(null);
      if (window.HReal && this._real) { if (S.dofOn) HReal.cine({ letterbox: 0, dof: { focus: this.member(S.dofOn) ? this.member(S.dofOn).rig.group : 6, range: 1.6, max: 7 }, shake: 0.5 }); else if (S.dof) HReal.cine({ dof: { focus: S.dof, range: S.dofR || 14, max: 5 }, shake: 0.3 }); else if (o !== 'keep') HReal.cine({ letterbox: 0, shake: 0.25 }); } },
    shot(name) { const S = this.SHOTS[name]; if (!S) return false; this.forceShot = S; return true; },
    applyShot(c, S, k) {
      const a = S.a, b = S.b || S.a, e = k * k * (3 - 2 * k);
      c.position.set(lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)); c.fov = lerp(a[6] || 55, b[6] || 55, e); c.updateProjectionMatrix();
      c.lookAt(lerp(a[3], b[3], e), lerp(a[4], b[4], e), lerp(a[5], b[5], e));
      const cam = this.H.cam; cam.x = c.position.x; cam.y = c.position.y; cam.z = c.position.z;
      this._lastCam = { x: c.position.x, y: c.position.y, z: c.position.z, lx: lerp(a[3], b[3], e), ly: lerp(a[4], b[4], e), lz: lerp(a[5], b[5], e) };
    },
    shotCam(c, rdt) {
      const s = this.cshot; s.t += rdt; const D = s.def;
      if (D.fn) { D.fn.call(this, c, s.t); return; }
      this.applyShot(c, D, Math.min(1, s.t / Math.max(0.1, s.dur)));
    },
    followCam(c, mouse, rdt) {
      const H = this.H, cam = H.cam, A = this.cur(); if (!A) return;
      let manual = false;
      if (mouse.dx || mouse.dy) { cam.yaw -= mouse.dx * 0.0026; cam.pitch = clamp(cam.pitch + mouse.dy * 0.0021, -0.3, 0.9); manual = true; }
      const look = Input.stickVec('aim', 10); if (look && look.mag > 0) { cam.yaw -= look.x * 2.4 * rdt; cam.pitch = clamp(cam.pitch + look.y * 1.3 * rdt, -0.3, 0.9); manual = true; }
      cam.manualT = manual ? 1.6 : Math.max(0, (cam.manualT || 0) - rdt);
      if (cam.manualT <= 0 && A.spd > 1 && Input.touchMode) cam.yaw += wrapA(A.h - cam.yaw) * (1 - Math.exp(-1.1 * rdt));
      if (this._yaw === undefined) this._yaw = cam.yaw; this._yaw += wrapA(cam.yaw - this._yaw) * (1 - Math.exp(-16 * rdt));
      if (!this.fp) this.fp = { x: A.x, z: A.z, y: A.y || 0, x0: A.x, z0: A.z, t: 1, d: 1 };
      const f = this.fp; f.t = Math.min(f.d, f.t + rdt); const u = f.t / f.d, ee = u * u * (3 - 2 * u); f.x = lerp(f.x0, A.x, ee); f.z = lerp(f.z0, A.z, ee); f.y += ((A.y || 0) - f.y) * Math.min(1, rdt * 6);
      const ty = f.y + 1.52 - (A.seated ? 0.45 : 0), dist = 2.9, yaw = this._yaw, cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
      // over the right shoulder
      const sx = Math.cos(yaw) * -0.38, sz = -Math.sin(yaw) * -0.38;
      const ox = f.x + sx, oz = f.z + sz;
      let cx = ox - Math.sin(yaw) * cp * dist, cz = oz - Math.cos(yaw) * cp * dist, cy = ty + sp * dist + 0.12;
      // the boom stops short of walls / ceilings / glass
      const kb = KIT.boom(this.camBoxes, ox, ty, oz, cx, cy, cz); if (kb < 1) { const k = Math.max(0.12, kb - 0.08); cx = ox + (cx - ox) * k; cy = ty + (cy - ty) * k; cz = oz + (cz - oz) * k; }
      if (!this.cp) this.cp = { x: cx, y: cy, z: cz };
      const P = this.cp, kk = 1 - Math.exp(-14 * rdt); P.x = lerp(P.x, cx, kk); P.y = lerp(P.y, cy, kk); P.z = lerp(P.z, cz, kk);
      // never let the smoothing drag the lens through a wall: re-check the smoothed point
      const kb2 = KIT.boom(this.camBoxes, ox, ty, oz, P.x, P.y, P.z); if (kb2 < 1) { const k = Math.max(0.1, kb2 - 0.06); P.x = ox + (P.x - ox) * k; P.y = ty + (P.y - ty) * k; P.z = oz + (P.z - oz) * k; }
      let px = P.x, py = P.y, pz = P.z, lx = ox, ly = ty, lz = oz;
      if (this._camBlend > 0 && this._lastCam) { this._camBlend = Math.max(0, this._camBlend - rdt / 1.4); const b = this._camBlend * this._camBlend * (3 - 2 * this._camBlend), L = this._lastCam; px = lerp(px, L.x, b); py = lerp(py, L.y, b); pz = lerp(pz, L.z, b); lx = lerp(lx, L.lx, b); ly = lerp(ly, L.ly, b); lz = lerp(lz, L.lz, b); }
      // a framed shot while an interaction plays (blended in / out)
      const sq = A.seq && A.seq.arrived && A.seq.cam; this._sqb = clamp((this._sqb || 0) + (sq ? rdt : -rdt) / 0.6, 0, 1); if (sq) this._sqc = sq;
      if (this._sqb > 0 && this._sqc) { const b = this._sqb * this._sqb * (3 - 2 * this._sqb), Q = this._sqc; px = lerp(px, Q[0], b); py = lerp(py, Q[1], b); pz = lerp(pz, Q[2], b); lx = lerp(lx, Q[3], b); ly = lerp(ly, Q[4], b); lz = lerp(lz, Q[5], b); if (!sq && this._sqb <= 0) this._sqc = null; }
      c.position.set(px, py, pz); c.fov = 60; c.updateProjectionMatrix(); c.lookAt(lx, ly + 0.04, lz);
      cam.x = px; cam.y = py; cam.z = pz;
      this.camHide(c.position, lx, ly, lz, A);
    },
    camHide(cp, lx, ly, lz, A) {
      for (const m of this.members) m.hidden = false;
      if (!cp) return;
      const dx = lx - cp.x, dz = lz - cp.z, L = Math.hypot(dx, dz) || 1e-3, ux = dx / L, uz = dz / L;
      for (const m of this.members) { if (m === A) continue; const rx = m.x - cp.x, rz = m.z - cp.z, d = Math.hypot(rx, rz); if (d < 0.45) { m.hidden = true; continue; }
        const s = rx * ux + rz * uz; if (s < 0 || s > L - 0.3) continue; const pp = rx * uz - rz * ux; if (pp < 0.26 && pp > -0.26 && cp.y + (ly - cp.y) * s / L < 1.9) m.hidden = true; }
      if (A && Math.hypot(A.x - cp.x, A.z - cp.z) < 0.32) A.hidden = true;
    },
    touchButtons() {
      if (this.phase === 'roam') { const B = Input.BTN, a = this.S.act; if (!B || !B.special) return []; return [{ x: B.special.x, y: B.special.y, r: B.r, label: a ? ({ bar: '🥃', fridge: '🧊', cars: '🚗', fire: '🔥', art: '🖼', view: '🌊', piano: '🎹', cinema: '🎬' }[a.kind] || '✋') : '✋', col: '#ffc94a', on: !!a }]; }
      if (this.phase === 'vote') { const B = Input.BTN; if (!B || !B.special) return []; return [{ x: B.special.x, y: B.special.y, r: B.r, label: '🤝', col: '#ffc94a', on: true }]; }
      return [];
    },

    /* ---------------------------------------------------------------- the pitch (the home cinema) */
    PRESENT: [16.85, -0.15, -1.95],   // where Gefen stands to present (x, z, heading)
    startPitch() {
      if (!this.active) return false;
      if (this.phase === 'arrive') this.startRoam(true);
      if (this.phase !== 'roam') return false;
      const S = this.S, C = this.C;
      this.phase = 'pitch'; HHud.prompt(); this.$.crewShow(false); this.$.letterbox(true); this.$.skipShow(true);
      HHud.fade(1, 0.35); this._blackT = 0.4;
      // everyone to their seat (the front row, the riser), Gefen up front by the screen
      for (const m of this.members) {
        m.seq = null; m.path = null; m.spd = 0; m.vx = m.vz = 0; m.look = null; m.lookAtP = null; this.hideProps(m.rig);
        if (m.id === 'gefen') { const P = this.PRESENT; m.x = P[0]; m.z = P[1]; m.h = P[2]; m.y = 0.0; m.seated = false; m.rig.base = undefined; m.scene = { kind: 'present' }; continue; }
        const st = C.SEATS[C.SEAT_OF[m.id]]; m.x = st[0] - 0.08; m.z = st[1]; m.h = Math.PI / 2; m.y = st[2] + 0.02 - (m.rig.seatHeight || 0.79); m.seated = false; m.rig.base = undefined; m.scene = { kind: 'seat' };
      }
      this._cinOpen = false; S.dimT = 1; this.slides.power(true); this.slides.set(0, 4);
      const st = [['cam', 'cineWide'], ['wait', 0.9], ['say', 'gefen', 'vl_p01'], ['say', 'yoav', 'vl_p02'],
        ['slide', 1, 7], ['cam', 'screen'], ['wait', 0.5], ['say', 'gefen', 'vl_p03'],
        ['slide', 2, 12], ['cam', 'gefen'], ['say', 'gefen', 'vl_p04'], ['cam', 'single:dolev'], ['say', 'dolev', 'vl_p05'],
        ['slide', 3, 14], ['cam', 'screen'], ['say', 'gefen', 'vl_p06'], ['cam', 'single:hadar'], ['say', 'hadar', 'vl_p07'], ['cam', 'gefen'], ['say', 'gefen', 'vl_p08'],
        ['slide', 4, 12], ['cam', 'screenSide'], ['say', 'gefen', 'vl_p09'], ['cam', 'single:nehorai'], ['say', 'nehorai', 'vl_p10'],
        ['cam', 'crew'], ['choose', 1],
        ['slide', 5, 9], ['cam', 'gefen'], ['say', 'gefen', 'vl_p11'], ['cam', 'crew'], ['say', 'nehorai', 'vl_p12'],
        ['slide', 6, 8], ['cam', 'screen'], ['wait', 1.2], ['say', 'gefen', 'vl_p13'], ['cam', 'single:ido'], ['say', 'ido', 'vl_p14'], ['cam', 'gefen'], ['say', 'gefen', 'vl_p15'], ['cam', 'crew'], ['say', 'dolev', 'vl_p16'],
        ['choose', 2],
        ['slide', 7, 12], ['cam', 'screen'], ['say', 'gefen', 'vl_p17'], ['cam', 'single:dolev'], ['say', 'dolev', 'vl_p18'], ['cam', 'gefen'], ['say', 'gefen', 'vl_p19'],
        ['slide', 8, 10], ['cam', 'screenSide'], ['say', 'gefen', 'vl_p20'], ['cam', 'crew'], ['say', 'hadar', 'vl_p21'], ['cam', 'gefen'], ['say', 'gefen', 'vl_p22'],
        ['slide', 9, 8], ['cam', 'cineWide'], ['say', 'gefen', 'vl_p23'], ['vote']];
      this.pt = { steps: st, i: 0, hold: 0.45, choosing: 0, t: 0 };
      this.objective(); HHud.help(t('vl_helpScene'));
      if (window.HAudio) { try { HAudio.musicIntensity(0); if (HAudio.muffle) HAudio.muffle(0.85); } catch (e) {} }
      KIT.sfx('door', null, { vol: 0.3 });
      return true;
    },
    // the questions: [asker, question key, replies [[who, key]...]]
    QS: {
      1: [['yoav', 'vl_q1a', [['gefen', 'vl_r1a1'], ['yoav', 'vl_r1a2']]], ['hadar', 'vl_q1b', [['gefen', 'vl_r1b1'], ['ido', 'vl_r1b2']]], ['dolev', 'vl_q1c', [['gefen', 'vl_r1c1'], ['dolev', 'vl_r1c2'], ['hadar', 'vl_r1c3']]]],
      2: [['nehorai', 'vl_q2a', [['gefen', 'vl_r2a1'], ['nehorai', 'vl_r2a2']]], ['yoav', 'vl_q2b', [['gefen', 'vl_r2b1'], ['yoav', 'vl_r2b2']]], ['ido', 'vl_q2c', [['gefen', 'vl_r2c1'], ['nehorai', 'vl_r2c2'], ['gefen', 'vl_r2c3']]]],
    },
    pitchTick(dt) {
      const H = this.H, P = this.pt; if (this._blackT > 0) { this._blackT -= dt; if (this._blackT <= 0) HHud.fade(0, 0.9); }
      if (this.phase === 'vote') { this.voteTick(dt); return; }
      if (!P) return;
      P.t += dt;
      const adv = H.actionPressed() || H.pressed('Space') || this._tap; this._tap = false;
      if (this._skipReq) { this._skipReq = false; this.skipPitch(); return; }
      if (P.choosing) {
        let k = -1; for (let i = 1; i <= 3; i++) if (H.pressed('Digit' + i, 'Numpad' + i)) k = i - 1;
        if (this._keys && this._keys.n >= 1 && this._keys.n <= 3) { k = this._keys.n - 1; this._keys.n = 0; }
        if (this.T.auto || this.T.fast) { P.autoT = (P.autoT || 0) + dt; if (P.autoT > 0.4) k = 0; }
        if (k >= 0) this.pick(k);
        return;
      }
      if (adv && P.hold > 0.15 && P.cur === 'say') P.hold = 0;
      P.hold -= dt * (this.T.fast ? 20 : 1);
      while (P.hold <= 0 && !P.choosing && P.i < P.steps.length && this.phase === 'pitch') this.pitchStep(P.steps[P.i++]);
    },
    pitchStep(s) {
      const P = this.pt; P.cur = s[0];
      if (s[0] === 'say') { this.say(s[1], s[2]); P.hold = this.lineDur(s[2]) + 0.2; this._speaker = s[1]; }
      else if (s[0] === 'wait') P.hold = this.T.fast ? 0 : s[1];
      else if (s[0] === 'slide') { this.slides.set(s[1], s[2]); const g = this.member('gefen'); if (g && g.scene) g.scene.point = this.S.t; }
      else if (s[0] === 'cam') this.shotTo(this.pitchShot(s[1]));
      else if (s[0] === 'choose') { P.choosing = s[1]; P.autoT = 0; const Q = this.QS[s[1]]; this.$.choose(t('vl_q_title'), Q.map(q => ({ text: t(q[1]), who: q[0] }))); HHud.help(Input.touchMode ? '' : t('vl_helpPick')); this.$.say(null); }
      else if (s[0] === 'vote') this.startVote();
    },
    pick(i) {
      if (!this.active) return;
      const P = this.pt; if (!P || !P.choosing) return;
      const Q = this.QS[P.choosing], q = Q[Math.max(0, Math.min(Q.length - 1, i))];
      this.S.questions.push(q[1].replace('vl_', ''));
      this.$.choose(null); HHud.help(t('vl_helpScene'));
      const add = [['cam', 'single:' + q[0]], ['say', q[0], q[1]], ['cam', 'gefen']];
      q[2].forEach((r, k) => { if (k > 0 && r[0] !== 'gefen') add.push(['cam', 'single:' + r[0]]); else if (k > 0) add.push(['cam', 'gefen']); add.push(['say', r[0], r[1]]); });
      P.steps.splice(P.i, 0, ...add); P.choosing = 0; P.hold = 0.1;
      KIT.sfx('ui', null, { vol: 0.35 });
    },
    skipPitch() { // answer with the first options and go straight to the hands-in
      const P = this.pt; if (!P) return;
      if (P.choosing) this.$.choose(null);
      for (const n of [1, 2]) if (!this.S.questions.some(q => q.indexOf('q' + n) === 0)) this.S.questions.push(this.QS[n][0][1].replace('vl_', ''));
      this.slides.set(9, 8); P.i = P.steps.length; P.choosing = 0; this.$.say(null); this.startVote();
    },
    // camera framings for the pitch (computed from where people are)
    pitchShot(name) {
      const C = this.C, g = this.member('gefen');
      if (name.indexOf('single:') === 0) { const m = this.member(name.slice(7)); if (!m) return 'cineWide'; if (m.id === 'gefen') return this.pitchShot('gefen');
        const st = C.SEATS[C.SEAT_OF[m.id]], hy = st[2] + 0.78, side = st[1] > -3.25 ? 1 : -1;
        return { a: [st[0] + 1.75, hy + 0.12, st[1] + 0.55 * side, st[0] + 0.1, hy, st[1], 36], b: [st[0] + 1.6, hy + 0.1, st[1] + 0.5 * side, st[0] + 0.1, hy, st[1], 35], dur: 6, dofOn: m.id }; }
      if (name === 'gefen') return { a: [14.7, 1.45, -1.75, g.x, 1.55, g.z, 38], b: [14.95, 1.47, -1.6, g.x, 1.56, g.z, 37], dur: 7, dofOn: 'gefen' };
      if (name === 'screen') return { a: [12.6, 1.72, -3.25, 17.7, 1.6, -3.25, 50], b: [13.3, 1.7, -3.25, 17.7, 1.62, -3.25, 49], dur: 9, dof: this.screenPt(), dofR: 3.5 };
      if (name === 'screenSide') return { a: [15.3, 1.42, -0.65, 17.7, 1.55, -4.2, 52], b: [15.5, 1.42, -0.85, 17.7, 1.55, -4.0, 51], dur: 8, dof: this.screenPt(), dofR: 4 };
      if (name === 'crew') return { a: [17.15, 1.5, -4.75, 12.6, 0.95, -2.9, 54], b: [17.15, 1.52, -4.55, 12.6, 0.95, -3.0, 53], dur: 8, dof: 3.6, dofR: 3.2 };
      // the wide: from the back corner over the riser: the two rows, the screen, Gefen beside it
      return { a: [10.8, 2.42, -0.85, 17.6, 1.2, -4.0, 60], b: [10.98, 2.34, -1.1, 17.6, 1.26, -3.9, 58], dur: 9, dof: 6.5, dofR: 8 };
    },
    scenePose(m, t) {
      const r = m.rig, sc = m.scene, talk = m.talkT > 0 ? Math.min(1, m.talkT * 2) : 0;
      if (sc.kind === 'seat') {
        r.base = undefined; r.setPose('sit', t + m.k, 1);
        if (talk > 0.05) this.bl(r, 'talk', t, 0.9, talk * 0.8, 'upper');
        else if (m.react > 0) { m.react -= 1 / 60; this.bl(r, 'laugh', t, 0.7, Math.min(1, m.react), 'upper'); }
        if (r.lookAt) { const sp = this._speaker && this._speaker !== m.id ? this.member(this._speaker) : null; m.lookAtP = sp ? this.headOf(sp.rig.group).clone() : this.screenPt(); }
      } else if (sc.kind === 'present') {
        r.base = undefined; const pt = sc.point !== undefined ? this.S.t - sc.point : 9;
        if (KIT.isHD(r)) { r.setPose('talk', t, talk * 0.95); if (pt < 1.6) this.bl(r, 'point', t, 1, Math.sin(Math.min(1, pt / 1.6) * Math.PI), 'armR'); }
        else { r.setPose('idle', t, 1); if (pt < 1.6) this.bl(r, KIT.pose('point', 'talk'), t, 1, Math.sin(Math.min(1, pt / 1.6) * Math.PI), 'armR');
          if (talk > 0.05) this.bl(r, 'talk', t, 1.0, talk, 'upper'); }
        if (r.lookAt) { const sp = this._speaker && this._speaker !== 'gefen' ? this.member(this._speaker) : null; m.lookAtP = sp ? this.headOf(sp.rig.group).clone() : (pt < 1.4 ? this.screenPt() : new this.H.T.Vector3(12.8, 1.1, -3.2)); }
      } else if (sc.kind === 'circle') {
        r.base = undefined; r.reach = sc.reach; const k = sc.k || 0; sc.k = Math.min(sc.in ? 1 : 0, k + (sc.in ? 1 / 40 : 0));
        if (sc.cheer) r.setPose(KIT.pose('cheer', 'victory'), t + m.k, 1);
        else { r.setPose('idle', t + m.k, 1); if (sc.k > 0.01) this.bl(r, 'handshake', t, sc.k, 1, 'armR'); }
        if (talk > 0.05 && !sc.cheer) this.bl(r, 'talk', t, 0.6, talk * 0.5, 'armL');
        if (r.lookAt) m.lookAtP = sc.cheer ? null : new this.H.T.Vector3(this.CIRCLE[0], 1.0, this.CIRCLE[1]);
      }
    },
    screenPt() { const T = this.H.T; return this._sp || (this._sp = new T.Vector3(this.C.SCREEN.x, 1.7, this.C.SCREEN.z)); },

    /* ---------------------------------------------------------------- hands in */
    CIRCLE: [15.55, -3.25, 0.6],
    startVote() {
      const S = this.S, C = this.C; this.phase = 'vote'; this.$.say(null); this.$.choose(null); this.$.skipShow(false);
      HHud.fade(1, 0.3); this._blackT = 0.35;
      const [cx, cz, R] = this.CIRCLE, A = this.cur();
      // the order round the circle; the active member's hand goes in last but one (Gefen counts it in)
      const ids = ['gefen', 'yoav', 'hadar', 'ido', 'nehorai', 'dolev'];
      ids.forEach((id, k) => { const m = this.member(id), a = k / 6 * Math.PI * 2 + 0.3; m.x = cx + Math.sin(a) * R; m.z = cz + Math.cos(a) * R; m.y = 0; m.h = Math.atan2(cx - m.x, cz - m.z); m.seated = false; m.rig.base = undefined;
        m.scene = { kind: 'circle', in: false, k: 0, reach: { x: 0.03, y: 1.0, z: 0.5 } }; });
      const auto = ids.filter(id => id !== 'gefen' && id !== A.id);
      this.vt = { t: 0, auto, ai: 0, order: 0, need: false, step: 0 };
      this.slides.set(9, 8); S.dimT = 0.3;
      this.shotTo(this.voteShot('wide'));
      HHud.help(''); this.objective();
    },
    voteShot(n) {
      const [cx, cz] = this.CIRCLE;
      if (n === 'top') return { a: [cx - 0.3, 2.25, cz + 0.22, cx + 0.05, 1.0, cz, 58], b: [cx - 0.26, 2.1, cz + 0.18, cx + 0.05, 1.02, cz, 56], dur: 6, dof: 1.2 };
      if (n === 'low') return { a: [cx - 2.6, 0.75, cz + 1.0, cx + 0.6, 1.35, cz - 0.2, 46], b: [cx - 2.3, 0.7, cz + 0.85, cx + 0.6, 1.4, cz - 0.2, 44], dur: 6 };
      return { a: [12.1, 1.85, -0.7, cx + 0.4, 1.15, cz - 0.3, 52], b: [12.6, 1.8, -1.0, cx + 0.4, 1.15, cz - 0.3, 50], dur: 10 };
    },
    handIn(m, key) { const sc = m.scene; sc.in = true; sc.reach.y = 0.98 + this.vt.order * 0.055; sc.reach.x = 0.02 * ((this.vt.order % 2) ? 1 : -1); this.vt.order++; if (key) this.say(m.id, key); KIT.sfx('pop', null, { vol: 0.2 }); },
    voteTick(dt) {
      const V = this.vt, H = this.H, A = this.cur(); if (!V) return;
      V.t += dt * (this.T.fast ? 6 : 1);
      const adv = H.actionPressed() || H.pressed('Space') || this._tap; this._tap = false; this._skipReq = false;
      if (V.step === 0) { // the others, one by one
        if (V.t > 0.9 + V.ai * 1.55 && V.ai < V.auto.length) { const m = this.member(V.auto[V.ai++]); this.handIn(m, 'vl_v_' + m.id); if (V.ai === 3) this.shotTo(this.voteShot('top')); }
        if (V.ai >= V.auto.length && V.t > 0.9 + V.ai * 1.55) { V.step = 1; V.t = 0; HHud.help(Input.touchMode ? '🤝' : t('vl_helpVote')); this.$.hintShow(t(Input.touchMode ? 'vl_helpVoteT' : 'vl_helpVote')); }
      } else if (V.step === 1) { // you
        if (adv || this.T.auto || this.T.fast) { this.$.hintShow(null); HHud.help(''); V.step = 2; V.t = 0; this.handIn(A, A.id === 'gefen' ? 'vl_v_gefen' : 'vl_v_' + A.id); this.S.vote = true; }
      } else if (V.step === 2) {
        if (A.id !== 'gefen' && !V.g && V.t > 1.4) { V.g = true; this.handIn(this.member('gefen'), 'vl_v_gefen'); }
        const tAll = A.id !== 'gefen' ? 3.0 : 1.7;
        if (V.t > tAll) { V.step = 3; V.t = 0;
          this.$.say(A.id, t('vl_v_all'), KIT.IDS.map(id => this.nameOf(id)).join(' · '));
          for (const m of this.members) { m.scene.cheer = true; m.react = 1; }
          this.shotTo(this.voteShot('low')); KIT.sfx('heistComplete', 'missionComplete', { vol: 0.6 }); H.cam.shake = 0.3;
          if (window.HAudio) { try { HAudio.musicIntensity(2); if (HAudio.muffle) HAudio.muffle(0.3); } catch (e) {} } }
      } else if (V.step === 3) {
        if (V.t > 1.6 && !V.b) { V.b = true; HHud.banner(t('vl_deal'), t('vl_dealSub'), 'gold', 3.4); }
        if (V.t > 5.2 || (this.T.fast && V.t > 1)) this.finish();
      }
    },
    finish() {
      if (this.phase === 'done') return;
      this.phase = 'done'; this.S.done = true; this.$.say(null); HHud.fade(1, 1.1); this._doneT = this.T.fast ? 0.05 : 1.25; this.$.skipShow(false);
    },
    doneTick(dt) {
      if (this._doneT === undefined) return; this._doneT -= dt;
      if (this._doneT <= 0) { this._doneT = undefined; const o = this.o, res = this.result(); this.close({ black: true }); if (o && o.onDone) { try { o.onDone(res); } catch (e) { console.error(e); } } else HHud.fade(0, 0.6); }
    },
    // test hook: start the pitch now
    pitch() { if (!this.active) return false; if (this.phase === 'arrive') this.startRoam(true); return this.startPitch(); },
  };

  window.HVilla = HVilla;
})();
