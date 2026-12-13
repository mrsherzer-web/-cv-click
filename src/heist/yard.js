/* HYard — JACKAL SALVAGE: the deal with Tooth and gang battle 1 (chapter 3, mission 4 "LOS ANGELES", LA_SPEC A3).
   On HGun (on-foot combat, the bot, waves, targets, snapshots) + HLAKit (look, backdrop, props, vehicles, fx, subtitles).
   Everything here is invented: the yard, the gang, the signs, every line. No binary assets: canvas textures only.

   API AS BUILT
     HYard.open(H, opts) -> true | false        H = Heist (running: H.renderer / H.T; false when the engine is stopped or
                                                HGun / HLAKit are missing). opts:
         members   ['yoav', 'hadar', 'ido', 'gefen'] (default; ids or { id }). 'nehorai' / 'dolev' are taken out of the
                   list: they always come later, in the van, in wave 3 (HGun.addMember), with or without being listed.
         active    the member under control (default the first)
         phase     start straight in a later phase ('deal' | 'fight' | 'boss' | 'crate' | 'exit'), like goto()
         quality   'high' | 'med' | 'low' (default H.q)
         seen      true: the deal is skippable the first time too (it is anyway once seen in this page session)
         onDone(result)        called once, after close(), with the screen left black (the villa pattern)
         onFail(kind, retry)   on a wipe (kind 'wipe'); call retry() to restart the current phase. Without it: retry in 2 s.
     HYard.close()   HYard.stop() (both idempotent, safe after Heist.stop())   HYard.setQuality(q)
     HYard.active  HYard.phase ('off' | 'arrive' | 'deal' | 'fight' | 'boss' | 'crate' | 'exit' | 'done')  HYard.result
     HYard.retries  HYard.PLAN  HYard.T = { fast, bot, god } (mirrored into HGun.T and HLAKit.T.fast every frame)
     HYard.retry()   restart the current phase from its snapshot now (what onFail's retry calls)
     Test hooks:  goto(phase)  win() (the current phase is won: arrive -> deal, deal -> the break, fight -> every wave
                  cleared + the van in, boss -> the technical down, crate -> opened, exit -> the drive out / the result)  lose(kind) (the
                  crew goes down -> wipe -> onFail)  shot(name) (a fixed camera: est gate wide tooth crew gefen yard low
                  crane shed tower over wash street office clearing; any other name goes to HGun.shot)  debug() -> state
     Result: { ok, time (s of play), retries, phase: 'exit', stats (HGun.stats()), kills, downs, accuracy (hits / shots),
               crane: { used, drops, kills, techHits }, loadouts: { id: [weapon names] }, unlocked: [weapon names],
               crateBy (member id), choices: ['a'|'b'|'c', 'a'|'b'|'c'] (the two deal choices), boss: { down: 'hp' |
               'tyres' | 'engine' | 'crane' | 'win', gunners (how many gunners were shot off) } }
     HYard.PLAN = { size: [110, 90], origin: [790, 420] (map metres, HLA.LM.yard), points { gate, washRamp, crane, crate,
               office, crusher, tower, shed, northGate, van, tooth, cab, clearing, street }, walls { h, gate, northGate,
               washGate }, ring (the technical's lap), crane, shed, office, crusher }: arena-local metres, north = -z, the
               west wall on the wash's east bank, the street gate in the east wall (x = 55), the ramp at the SW corner.

   THE PHASES
     arrive  the street, the gate opens, the walk in to the clearing (Jackal guards asleep at their posts, peace);
             walking off / drawing on them breaks the deal early.
     deal    the scene with Tooth (cameras, he / en lines, two choices on the HUD: 1-3 or a tap); skippable once seen.
             It ends with the double-cross: Tooth runs for his truck, the guards wake, the east gate slams.
     fight   wave 1 (the guards + rushers from the stacks), wave 2 (the sniper on the crusher tower + one on container
             C2, two heavies one at a time (the second when the first is down), a shield, flankers), wave 3 (runners through the shed and over its catwalk, more from north
             and west; at 7 s the van rams the street gate: Nehorai + Dolev join). Pickups between waves; barrels.
     boss    Tooth's technical laps the yard (a rounded-rectangle road): the gunner (shoot him off: 2 replacements at
             most, 9 s apart), the tyres (3 flats and it stalls), the engine (the hood: x0.8, it burns), the body (x1).
             The crate opens from here on (SHOFAR to whoever opens it, 4 rockets). The crane: climb to the cab (E at the
             levers) or shoot the red release box on the magnet: the car drops (520 to people under it, 720 to the
             technical). Adds at hp < 62 % / 2 flats / 55 s.
     crate   Tooth climbs out with his hands up, the lines, the crate (if not opened yet): the weapons in hand
             (HGun.LOADOUT.crate via setLoadout; HAMSA / SABABA 40 / SHOFAR unlocked).
     exit    E at the truck: a cutscene, everyone in Tooth's pickup (Ido drives, Hadar on the gun), out of the wash
             gate and down the ramp into the wash; the van behind. Then the result.

   DIFFERENCES FROM THE SPEC / THE SHARED CONVENTIONS (callers must know)
     - open() takes more opts than { members, active, onDone }: phase, quality, seen, onFail (see above).
     - The result carries more than "time, kills, downs, accuracy, crane": stats, retries, loadouts, unlocked, crateBy,
       choices, boss. `crane` is an object ({ used, ... }), not a boolean.
     - Nehorai and Dolev are never members before the van, whatever `members` says.
     - A wipe restarts the CURRENT phase; inside `fight` that is the current wave (one snapshot per wave), in `boss`
       the technical is reset to full. HGun itself also restores 3.5 s after a wipe when nobody calls retry: the
       retry offered to onFail stays valid either way. After 2 wipes of the same wave (or the boss) the retry eases off:
       HGun.ease(0.8) (0.7 from the 4th) and a one-line hint (yd_hint / yd_hintT on touch: cover, ability, Tab); both are
       cleared when the next wave starts.
     - Light: the arena opens ~60 % of the way from 'noon' to 'golden' (the bridge film before it is golden) and is fully
       golden ~100 s later. The arrival camera frames the gate's sign under the title card; the card has a soft dark backing.
     - #yd-ui is at z-index 4 (under the kit's subtitles and the pause screen; over HGun's HUD).
     - The deal guards spawn asleep and non-hostile (HGun alerts a calm actor that sees a sprinting member).
     - Tooth is a scripted rig (HModels 'tooth'), not an HGun actor: he cannot be shot.
     - The crane cab use point is `bot: false` (the bot never climbs; it still may shoot the release box).
     - The exit is a cutscene (no player driving): the drive down THE WASH is the next step's.
     - shot(name) uses the yard's own camera names first.
     - The basin floor of HLAKit.backdrop is drawn first without depth writes while the yard is open, so the 9 m deep
       wash shows under it (the shared material is put back after each draw).
     - Off 'high' the car stacks away from the clearing are merged crushed-car slabs, the scatter uses fewer variants
       and only props bigger than a man cast shadows (the budgets: see NOTES).
     - Retries / budgets / dt: gameplay runs on dt only; T.fast + T.bot finishes in about 7 500 - 10 000 updates.

   STORY INTEGRATION (fix-level edits by the story step, crewstory4.js)
     - opts.members may be [{ id, rig, loadout }] and opts.loadouts { id: [w1, w2] }: the rigs are lent to HGun (given back on
       close, never disposed here), nehorai / dolev keep theirs for the van (HGun.addMember); the loadouts are the bench's picks.
     - The crate changes only the members whose crate kit differs from the start kit (hadar, dolev): the bench's picks of the
       others are kept.

   Strings: I18N.he / I18N.en, prefix yd_ (157 keys each). CSS prefix yd. window.HYard at the end. */
const HYard = (function () {
  'use strict';
  if (typeof I18N !== 'undefined') {
  Object.assign(I18N.he, {
    yd_title: 'גרוטאות התנים', yd_sub: 'מזרח לוס אנג׳לס · ליד הוואדי · 17:00', yd_office: 'משרד', yd_noDog: 'זהירות! אין כלב', yd_shed: 'סדנה',
    yd_o_title: 'גרוטאות התנים', yd_hint: 'קשה? <kbd>C</kbd> צמוד למחסה · <kbd>X</kbd> יכולת · <kbd>Tab</kbd> חבר אחר כשנופלים', yd_hintT: 'קשה? לכרוע צמוד למחסה · להפעיל את היכולת · כשנופלים, לגעת בחבר בפס הצוות',
    yd_o_walk: 'היכנסו ולכו אל שן, באמצע המגרש', yd_o_peace: 'הנשקים בפנים. שלום, שלום.', yd_o_deal: 'העסקה',
    yd_o_w1: 'מארב! תחזיקו מעמד', yd_o_w2: 'גל שני: צלף על מגדל המגרסה', yd_o_w3: 'גל שלישי: הם באים דרך הסדנה', yd_o_left: 'נשארו {n}',
    yd_o_sniper: 'הורידו את הצלף על המגדל', yd_o_crane: 'רשות: המנוף — ירו בתיבה האדומה או טפסו לתא', yd_o_van: 'נהוראי ודולב בדרך',
    yd_o_boss: 'הטנדר של שן', yd_o_boss1: 'המקלען · הצמיגים · המנוע', yd_o_boss2: 'רשות: פתחו את הארגז — יש בו רקטות', yd_o_boss2d: 'השופר אצלכם', yd_o_rest: 'עוד {n} תנים',
    yd_o_crate: 'פתחו את הארגז', yd_o_exit: 'לטנדר. יורדים לוואדי', yd_o_exit2: 'עוד תנים בדרך, על אופנועים',
    yd_p_crate: 'לפתוח את הארגז', yd_p_crane: 'לשחרר את המגנט', yd_p_truck: 'לעלות לטנדר', yd_skip: 'דלגו', yd_choose: '1-3 · לחצו',
    yd_w1: 'גל 1 מתוך 3', yd_w2: 'גל 2 מתוך 3', yd_w3: 'גל 3 מתוך 3', yd_wSub1: 'מארב בין הערימות', yd_wSub2: 'הצלף והכבדים', yd_wSub3: 'דרך הסדנה', yd_bossB: 'שן', yd_bossSub: 'טנדר עם מקלע כבד',
    yd_bossBar: 'הטנדר של שן', yd_pGun: 'מקלען', yd_pTyres: 'צמיגים', yd_pEngine: 'מנוע',
    yd_clear: 'המגרש שלכם', yd_unlock: 'נפתחו: חמסה · סבבה 40 · שופר', yd_craneHit: 'המנוף: {n}', yd_craneTruck: 'פגיעה ישירה בטנדר!', yd_gunnerDown: 'המקלען ירד!', yd_tyre: 'צמיג!', yd_engine: 'המנוע בוער!',
    yd_c_pick: 'מי עונה לו?', yd_c_pick2: 'איך יוצאים מזה?',
    yd_c1a: 'יואב: ״סיכמנו על מאה חמישים.״', yd_c1b: 'הדר: ״מאה חמישים. ואני לא חוזר פעמיים.״', yd_c1c: 'עידו: ״מאתיים זה כולל משלוח?״',
    yd_c2a: 'גפן: ״אני יכול לסדר לך מחיר חבר.״', yd_c2b: 'יואב: ״שלוש מאות, ולא נפגשנו.״', yd_c2c: 'עידו: ״אולי פשוט נלך לאוטו?״',
    // the walk in
    yd_a1: 'גרוטאות התנים. חמישה כוכבים ברשת. כל הביקורות נכתבו באיומים.', yd_a2: 'כולם זוכרים: נכנסים, משלמים, לוקחים ארגז, יוצאים. גפן לא מדבר.', yd_a3: 'אני? אני בכלל לא פה. אף אחד פה לא מכיר אותי.',
    yd_a4: 'סופר שבעה על הערימות. שמונה. תשע. טוב, הפסקתי לספור.', yd_a5: 'תזכרו: שן אוהב כסף ושונא הפתעות. אל תהיו הפתעה.', yd_a6: 'רגע, למה אין פה כלב? בכל מגרש גרוטאות יש כלב.', yd_a7: 'אל תשאל.',
    yd_a8: 'אנחנו בוואן בחוץ. נהוראי אכל את הגרעינים שהחבאתי.', yd_a9: 'הם היו על הדשבורד. זה לא נקרא להחביא.',
    // the deal
    yd_d1: 'אז אתם החברים של סאני. הישראלים.', yd_d1b: 'רואים עלינו?', yd_d1c: 'אתם היחידים שנכנסים לפה ושואלים איפה השירותים.',
    yd_d2: 'ארגז אחד. שלושה צעצועים. מאתיים אלף, מזומן.',
    yd_d3a: 'סיכמנו על מאה חמישים.', yd_d3a2: 'סיכמתם עם סאני. סאני לא פה. מאתיים.',
    yd_d3b: 'מאה חמישים. ואני לא חוזר פעמיים.', yd_d3b2: 'וואו, הביאו ארון. מאתיים ועשר, על הטון.',
    yd_d3c: 'מאתיים זה כולל משלוח?', yd_d3c2: 'זה כולל שאתם יוצאים מפה על הרגליים.',
    yd_d4: 'סבבה. קודם רואים סחורה.', yd_d5: 'שופר. חמסה. סבבה ארבעים. הכול חדש. הכול נפל ממשאית.', yd_d6: 'אני רוצה את הגדול.',
    yd_d7: 'שאלה קטנה: יש על זה אחריות?', yd_d7b: 'האחריות היא שאתה לא שואל על האחריות.',
    yd_d8a: 'סליחה, הארגז הזה עץ מלא או סנדוויץ׳? שואל בשביל העיצוב.', yd_d8: 'רגע. אני מכיר את הקול הזה.', yd_d9: 'אתה ההוא מהשלט על הפריוויי. ״גפן נכסים״.',
    yd_d10: 'זה הבן אדם שקנה לנו את המגרש הישן ועשה ממנו מלון. לכלבים!', yd_d11: 'ספא בוטיק לכלבים. חמישה כוכבים.', yd_d12: 'הכלב שלי עבר לגור שם! הוא לא עונה לי לטלפונים!', yd_d12b: 'אז זה מסביר את הכלב.',
    yd_d13: 'אמרת שאף אחד פה לא מכיר אותך.', yd_d14: 'אמרתי שאף אחד פה לא מחבב אותי.',
    yd_d15a: 'אני יכול לסדר לך מחיר חבר. עשרה אחוז על הסוויטה.', yd_d15a2: 'עשרה. אחוז.',
    yd_d15b: 'שלוש מאות אלף, ולא נפגשנו.', yd_d15b2: 'יש דברים שכסף לא קונה. למשל את בוסטר.',
    yd_d15c: 'אולי פשוט נלך לאוטו?', yd_d15c2: 'אתם לא הולכים לשום מקום.',
    yd_d16: 'מחיר חדש. הכול: הכסף, הוואן, והנעליים שלו.', yd_d17: 'הנעליים האלה עבודת יד—', yd_d18: 'תנים! ארוחת ערב!',
    yd_d19: 'אז… מה התוכנית?', yd_d20: 'תוכנית ב׳. לא למות.',
    // the fight
    yd_f1: 'למחסה! הארגז נשאר אצלנו!', yd_f2: 'אני מוכן לפתוח מחדש את עניין ההנחה!', yd_f3: 'השער נסגר. אנחנו נעולים פה איתם.',
    yd_f3b: 'אנחנו בחוץ. דולב לחץ על משהו בוואן ועכשיו הרדיו מנגן רק ג׳אז.', yd_f3c: 'זאת תחנה טובה.',
    yd_f4: 'מה זה הרעש הזה? אמרתי לא להיות הפתעה!', yd_f5: 'הפתענו.',
    yd_f6: 'צלף על המגדל של המגרסה. תישארו נמוך.', yd_f7: 'תסתכלו על המנוף. יש מכונית על המגנט… והם כל הזמן עוברים מתחתיה.',
    yd_f8: 'חניה כפולה!', yd_f8b: 'זה היה רכב יפה. הייתי קונה.', yd_f8c: 'המנוף חוזר להביא עוד אחת. יש פה שירות.',
    yd_f9: 'תביאו את כולם! דרך הסדנה!', yd_f10: 'הם יוצאים מהסדנה. עיניים ימינה!', yd_f11: 'הצלף ירד. אפשר לנשום.',
    yd_v1: 'חבר׳ה, צריכים הסעה? כי אנחנו נכנסים.', yd_v2: 'נהוראי, זה שער.', yd_v3: 'בדיוק.', yd_v4: 'דפקנו בדלת. אף אחד לא ענה.', yd_v5: 'סאני תהרוג אתכם על הוואן.',
    yd_v6: 'שמעתי בום. זה היה הוואן שלי?', yd_v7: 'אני אשלם.', yd_v8: 'אתה כבר חייב לי.',
    // the boss
    yd_b1: 'אף אחד לא נוגע לי בארגז!', yd_b2: 'זה טנדר עם מקלע כבד. אני רוצה אחד כזה.', yd_b3: 'המקלען, הצמיגים, המנוע. תבחרו.', yd_b4: 'הארגז! שמישהו יפתח אותו — יש שם רקטות!',
    yd_b5: 'שופר! תקיעה גדולה!', yd_b6: 'אאוץ׳! זאת הייתה השן הטובה שלי!', yd_b7: 'פנצ׳ר! עכשיו הוא נוהג כמוך, דולב.', yd_b7b: 'היי!', yd_b8: 'המנוע שלו בוער!', yd_b9: 'מי צריך רקטות כשיש מנוף.',
    yd_b10: 'הוא בא בסיבוב! תרדו מהדרך!', yd_b11: 'תנים! עליהם!', yd_b12: 'טוב, טוב! די! קחו את הארגז!', yd_b13: 'קחו גם את הטנדר. רק לא לגעת במקלע, הוא על שם אמא שלי.',
    yd_b14: 'המקלען למטה!', yd_b15: 'שמישהו יעלה על המקלע!', yd_b16: 'הוא בלי מקלען. עכשיו!',
    // the crate
    yd_k1: 'חמסה, חמסה, חמסה.', yd_k2: 'כתוב פה ״לא לשימוש בתוך הבית״.', yd_k3: 'אז אנחנו בסדר.', yd_k4: 'שופר. ארבע רקטות. מי שלוקח — לא יורה ליד הפנים שלי.',
    yd_k5: 'כמה אני חייב לך, שן?', yd_k6: 'תחזיר לי את הכלב.', yd_k7: 'זה כבר תלוי בו.',
    // the exit
    yd_x1: 'יש לכם עוד תנים בדרך. הרבה. על אופנועים. לא דרך השער — תרדו ברמפה לוואדי!', yd_x2: 'הטנדר. אני נוהג.', yd_x3: 'אני על המקלע.', yd_x4: 'ואנחנו?', yd_x5: 'אתם בוואן, מאחורינו.',
    yd_x6: 'לוואן אין פגוש.', yd_x7: 'גם בלמים אין לו, אז זה מתקזז.', yd_x8: 'תחזיקו חזק. ואדי זה כמו כביש, רק בלי חוקים.',
  });
  Object.assign(I18N.en, {
    yd_title: 'JACKAL SALVAGE', yd_sub: 'East Los Angeles · by the wash · 17:00', yd_office: 'OFFICE', yd_noDog: 'BEWARE! NO DOG', yd_shed: 'WORKSHOP',
    yd_o_title: 'JACKAL SALVAGE', yd_hint: 'Tough? <kbd>C</kbd> hug cover · <kbd>X</kbd> ability · <kbd>Tab</kbd> another member when you go down', yd_hintT: 'Tough? Crouch against cover · use your ability · when you go down, tap a friend on the crew strip',
    yd_o_walk: 'Walk in and find Tooth, in the middle of the yard', yd_o_peace: 'Weapons stay holstered. Nice and friendly.', yd_o_deal: 'The deal',
    yd_o_w1: 'Ambush! Hold on', yd_o_w2: 'Second wave: a sniper on the crusher tower', yd_o_w3: 'Third wave: they are coming through the workshop', yd_o_left: '{n} left',
    yd_o_sniper: 'Take out the sniper on the tower', yd_o_crane: 'Optional: the crane — shoot the red box or climb to the cab', yd_o_van: 'Nehorai and Dolev are on their way',
    yd_o_boss: "Tooth's technical", yd_o_boss1: 'The gunner · the tyres · the engine', yd_o_boss2: 'Optional: open the crate — it has rockets', yd_o_boss2d: 'The SHOFAR is yours', yd_o_rest: '{n} more Jackals',
    yd_o_crate: 'Open the crate', yd_o_exit: 'To the pickup. Down into the wash', yd_o_exit2: 'More Jackals inbound, on bikes',
    yd_p_crate: 'Open the crate', yd_p_crane: 'Release the magnet', yd_p_truck: 'Get in the pickup', yd_skip: 'Skip', yd_choose: '1-3 · tap',
    yd_w1: 'WAVE 1 OF 3', yd_w2: 'WAVE 2 OF 3', yd_w3: 'WAVE 3 OF 3', yd_wSub1: 'Ambush among the stacks', yd_wSub2: 'The sniper and the heavies', yd_wSub3: 'Through the workshop', yd_bossB: 'TOOTH', yd_bossSub: 'A pickup with a heavy machine gun',
    yd_bossBar: "TOOTH'S TECHNICAL", yd_pGun: 'Gunner', yd_pTyres: 'Tyres', yd_pEngine: 'Engine',
    yd_clear: 'THE YARD IS YOURS', yd_unlock: 'Unlocked: HAMSA · SABABA 40 · SHOFAR', yd_craneHit: 'The crane: {n}', yd_craneTruck: 'Direct hit on the technical!', yd_gunnerDown: 'Gunner down!', yd_tyre: 'Tyre!', yd_engine: 'The engine is burning!',
    yd_c_pick: 'Who answers him?', yd_c_pick2: 'How do you get out of this?',
    yd_c1a: 'Yoav: "We agreed on one-fifty."', yd_c1b: 'Hadar: "One-fifty. I don\'t say things twice."', yd_c1c: 'Ido: "Does two hundred include delivery?"',
    yd_c2a: 'Gefen: "I can do you a friends-and-family rate."', yd_c2b: 'Yoav: "Three hundred, and we never met."', yd_c2c: 'Ido: "Maybe we just walk to the car?"',
    yd_a1: 'Jackal Salvage. Five stars online. Every review written at gunpoint.', yd_a2: 'Everybody remember: in, pay, take a crate, out. Gefen does not talk.', yd_a3: "Me? I'm not even here. Nobody here knows me.",
    yd_a4: "I count seven on the stacks. Eight. Nine. Okay, I've stopped counting.", yd_a5: "Remember: Tooth loves money and hates surprises. Don't be a surprise.", yd_a6: 'Wait, why is there no dog? Every scrapyard has a dog.', yd_a7: "Don't ask.",
    yd_a8: "We're in the van outside. Nehorai ate the sunflower seeds I hid.", yd_a9: "They were on the dashboard. That's not hiding.",
    yd_d1: "So you're Sunny's friends. The Israelis.", yd_d1b: 'Is it that obvious?', yd_d1c: "You're the only ones who walk in here and ask where the bathroom is.",
    yd_d2: 'One crate. Three toys. Two hundred grand, cash.',
    yd_d3a: 'We agreed on one-fifty.', yd_d3a2: 'You agreed with Sunny. Sunny is not here. Two hundred.',
    yd_d3b: "One-fifty. I don't say things twice.", yd_d3b2: 'Ooh, they brought a wardrobe. Two-ten, for the tone.',
    yd_d3c: 'Does two hundred include delivery?', yd_d3c2: 'It includes you walking out of here.',
    yd_d4: 'Fine. We see the goods first.', yd_d5: 'A SHOFAR. A HAMSA. A SABABA 40. All new. All fell off a truck.', yd_d6: 'I want the big one.',
    yd_d7: 'Quick question: is there a warranty on these?', yd_d7b: "The warranty is you don't ask about the warranty.",
    yd_d8a: 'Sorry, is the crate solid wood or veneer? Asking for the décor.', yd_d8: 'Hold on. I know that voice.', yd_d9: 'You\'re the guy from the billboard on the freeway. "GEFEN PROPERTIES".',
    yd_d10: 'This is the man who bought our old yard and turned it into a hotel. For dogs!', yd_d11: 'A boutique canine spa. Five stars.', yd_d12: "My dog moved in there! He doesn't return my calls!", yd_d12b: 'Well, that explains the dog.',
    yd_d13: 'You said nobody here knows you.', yd_d14: 'I said nobody here likes me.',
    yd_d15a: 'I can do you a friends-and-family rate. Ten percent off the suite.', yd_d15a2: 'Ten. Percent.',
    yd_d15b: 'Three hundred grand, and we never met.', yd_d15b2: "Some things money can't buy. Booster, for one.",
    yd_d15c: 'Maybe we just walk to the car?', yd_d15c2: "You're not walking anywhere.",
    yd_d16: 'New price. Everything: the cash, the van, and his shoes.', yd_d17: 'These shoes are handmade—', yd_d18: 'Jackals! Dinner!',
    yd_d19: 'So… the plan?', yd_d20: "Plan B. Don't die.",
    yd_f1: 'Cover! The crate stays with us!', yd_f2: "I'm willing to revisit the discount!", yd_f3: "The gate's shut. We're locked in here with them.",
    yd_f3b: "We're outside. Dolev pressed something in the van and now the radio only plays jazz.", yd_f3c: "It's a good station.",
    yd_f4: "What is that noise? I said don't be a surprise!", yd_f5: 'We surprised.',
    yd_f6: 'Sniper on the crusher tower. Stay low.', yd_f7: "Look at the crane. There's a car on that magnet… and they keep walking right under it.",
    yd_f8: 'Double parking!', yd_f8b: 'That was a nice car. I would have bought it.', yd_f8c: "The crane's going back for another one. That's service.",
    yd_f9: 'Bring everybody! Through the workshop!', yd_f10: "They're coming out of the workshop. Eyes right!", yd_f11: 'Sniper down. You can breathe.',
    yd_v1: "Guys, need a lift? Because we're coming in.", yd_v2: "Nehorai, that's a gate.", yd_v3: 'Exactly.', yd_v4: 'We knocked. Nobody answered.', yd_v5: "Sunny's going to kill you for the van.",
    yd_v6: 'I heard a bang. Was that my van?', yd_v7: "I'll pay.", yd_v8: 'You already owe me.',
    yd_b1: 'Nobody touches my crate!', yd_b2: "That's a pickup with a heavy machine gun. I want one.", yd_b3: 'The gunner, the tyres, the engine. Take your pick.', yd_b4: 'The crate! Somebody open it — there are rockets in there!',
    yd_b5: 'SHOFAR! Long blast!', yd_b6: 'Ow! That was my good tooth!', yd_b7: 'Flat tyre! Now he drives like you, Dolev.', yd_b7b: 'Hey!', yd_b8: 'His engine is on fire!', yd_b9: 'Who needs rockets when you have a crane.',
    yd_b10: "He's coming round! Off the road!", yd_b11: 'Jackals! Get them!', yd_b12: 'Okay, okay! Stop! Take the crate!', yd_b13: "Take the truck too. Just don't touch the gun, it's named after my mother.",
    yd_b14: "The gunner's down!", yd_b15: 'Somebody get on the gun!', yd_b16: "He's got no gunner. Now!",
    yd_k1: 'Hamsa, hamsa, hamsa.', yd_k2: 'It says "not for indoor use".', yd_k3: "Then we're fine.", yd_k4: "The SHOFAR. Four rockets. Whoever takes it doesn't fire it next to my face.",
    yd_k5: 'What do I owe you, Tooth?', yd_k6: 'Give me my dog back.', yd_k7: "That's really up to him.",
    yd_x1: 'You have more Jackals inbound. A lot. On bikes. Not the gate — take the ramp down into the wash!', yd_x2: "The pickup. I'm driving.", yd_x3: "I'm on the gun.", yd_x4: 'What about us?', yd_x5: "You're in the van, right behind us.",
    yd_x6: 'The van has no bumper.', yd_x7: 'It has no brakes either, so it evens out.', yd_x8: 'Hold on. A wash is like a road, only without the rules.',
  });
  }

  /* ================================================================ helpers */
  const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, hyp = Math.hypot;
  const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const wrapA = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
  const tx = (k, p) => { let s = (typeof t === 'function') ? t(k, p) : undefined; if (s === undefined || s === null) s = k; return s; };
  const lang = () => (typeof LANG !== 'undefined' && LANG === 'en' ? 'en' : 'he');
  let _rs = 12345; const rnd = () => { _rs = (_rs * 1664525 + 1013904223) >>> 0; return _rs / 4294967296; }; const rr = (a, b) => a + (b - a) * rnd();
  const rng = seed => { let s = (seed >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  const hasSfx = n => !!(window.HAudio && HAudio.sfxNames && HAudio.sfxNames.indexOf(n) >= 0);
  // a placed one-shot: o = { x, y, z (arena-local) ... }; positions go to HAudio in WORLD = arena-local (the arena is built at the origin)
  const sfx = (name, o, fb) => { if (!window.HAudio || !HAudio.sfx) return; try { if (hasSfx(name)) HAudio.sfx(name, o || {}); else if (fb && hasSfx(fb)) HAudio.sfx(fb, { vol: o && o.vol, intensity: o && o.intensity }); } catch (e) {} };
  const loopH = (name, o) => { try { return window.HAudio && HAudio.loop ? HAudio.loop(name, o) : null; } catch (e) { return null; } };
  const laPose = n => !!(window.HModels && HModels.POSES && HModels.POSES.indexOf(n) >= 0);
  const pose = (rig, n, fb, tm, k) => { try { rig.setPose(laPose(n) ? n : fb, tm, k === undefined ? 1 : k); } catch (e) {} };
  const kit = () => (window.HLAKit && HLAKit.look ? HLAKit : null);

  /* ================================================================ the plan (arena-local metres; origin = HLA.LM.yard, north = -z, never rotated)
     la.js builds the yard's exterior from this (window.HYard.PLAN), so what the crew fought in is what they later fly over. */
  const PLAN = {
    size: [110, 90], origin: [790, 420],
    points: { gate: [55, 0, 0], washRamp: [-55, 0, 37.5], crane: [-28.25, 9.2, 14], crate: [0, 0, -1], office: [50, 0, -13.5], crusher: [-27, 0, -21], tower: [-32.3, 6, -15.5],
      shed: [23, 0, 16], northGate: [40, 0, -45], van: [49, 0, 0], tooth: [-2.4, 0, -1], cab: [-3.5, 7, 17.8], clearing: [0, 0, 0], street: [66, 0, 0] },
    walls: { h: 3.6, gate: [-4.8, 4.8], northGate: [36, 44], washGate: [33.5, 41.5] },
    ring: { hx: 40, hz: 30, r: 9, w: 8 },                // the technical's lap: a rounded rectangle, centre line, 8 m of dirt road
    crane: { x0: -53, x1: -3.5, z: 14, y: 9.2, legZ: 3 }, // a gantry: two A-frame legs, the girder along x, a trolley with the magnet
    shed: [12, 8, 34, 24, 6.5], office: [46, -18, 54, -9, 3], crusher: [-32, -24, -22, -18, 3.4],
  };
  const RING = PLAN.ring;
  const RLEN = (() => { const a = RING.hx - RING.r, b = RING.hz - RING.r; return 4 * a + 4 * b + TAU * RING.r; })();
  // the technical's lap, clockwise seen from above (north = up): s = 0 at the middle of the east side going south (+z)
  function ringAt(s, out) {
    const hx = RING.hx, hz = RING.hz, r = RING.r, a = hx - r, b = hz - r, q = PI * r / 2; s = ((s % RLEN) + RLEN) % RLEN;
    const seg = [b, q, 2 * a, q, 2 * b, q, 2 * a, q, b]; let i = 0; while (i < seg.length - 1 && s > seg[i]) { s -= seg[i]; i++; }
    let x, z, h;
    const arc = (cx, cz, a0) => { const an = a0 + s / r; x = cx + Math.cos(an) * r; z = cz + Math.sin(an) * r; h = Math.atan2(-Math.sin(an), Math.cos(an)); }; // tangent of a clockwise-in-plan turn (angle grows)
    if (i === 0) { x = hx; z = s; h = 0; }
    else if (i === 1) arc(a, b, 0);
    else if (i === 2) { x = a - s; z = hz; h = -PI / 2; }
    else if (i === 3) arc(-a, b, PI / 2);
    else if (i === 4) { x = -hx; z = b - s; h = PI; }
    else if (i === 5) arc(-a, -b, PI);
    else if (i === 6) { x = -a + s; z = -hz; h = PI / 2; }
    else if (i === 7) arc(a, -b, -PI / 2);
    else { x = hx; z = -b + s; h = 0; }
    out.x = x; out.z = z; out.h = h; out.corner = (i % 2) === 1; return out;
  }
  // nearest s on the ring to a point (coarse search then refine)
  const _rp = { x: 0, z: 0, h: 0 };
  function ringS(x, z) { let bs = 0, bd = 1e9; for (let s = 0; s < RLEN; s += 2) { ringAt(s, _rp); const d = hyp(_rp.x - x, _rp.z - z); if (d < bd) { bd = d; bs = s; } } return bs; }
  function ringDist(x, z) { // distance from the lap's centre line
    const r = RING.r, qx = Math.abs(x) - (RING.hx - r), qz = Math.abs(z) - (RING.hz - r);
    if (qx <= 0 && qz <= 0) return r + Math.min(-qx, -qz);
    return Math.abs(hyp(Math.max(qx, 0), Math.max(qz, 0)) - r);
  }
  const onRoad = (x, z, m) => ringDist(x, z) < RING.w / 2 + (m || 0); // within the dirt lap (+ margin m)

  /* ================================================================ the module object */
  const Y = {
    active: false, phase: 'off', PLAN, T: { fast: false, bot: false, god: false }, result: null,
    H: null, o: null, scene: null, sp: null, look: null, bd: null, fx: null, t: 0, rt: 0, retries: 0, stepT: 0,
    _wave: 0, _seen: false, _ui: null, _keys: null, _dispose: [], _mats: [], _texs: [], _loops: {},
  };
  const FAST = () => (Y.T.fast ? 6 : 1);

  /* ================================================================ lines: the kit's subtitle line (HGun.say / a DOM fallback) */
  function say(who, key, o) {
    const text = tx(key); o = o || {};
    try { if (kit() && HLAKit.say) return HLAKit.say(who, text, o); } catch (e) {}
    try { if (window.HGun && HGun.say) HGun.say(who, text, o); } catch (e) {}
    return clamp(1.15 + String(text).length * 0.058, 1.7, 7) / FAST();
  }
  const radio = (who, key) => say(who, key, { radio: true });
  const bark = (who, key) => say(who, key, { bark: true });

  /* ================================================================ the script runner: a list of steps run on the game dt
     step = ['say', who, key, opts] (waits until the line is over) | ['wait', s] | ['fn', f] | ['cam', shot] | ['choice', titleKey, [[who, key, val]...], f(val)]
            | ['until', f] | ['par', f] (call f, go on at once). Fast mode divides the waits by 6. */
  function Runner() { this.list = []; this.i = 0; this.w = 0; this.busy = false; this.choice = null; }
  Runner.prototype.run = function (list) { this.list = list || []; this.i = 0; this.w = 0; this.busy = this.list.length > 0; this.choice = null; };
  Runner.prototype.stop = function () { this.list = []; this.i = 0; this.w = 0; this.busy = false; if (this.choice) { ui.choose(null); this.choice = null; } };
  Runner.prototype.tick = function (dt) {
    let guard = 0;
    while (this.busy && guard++ < 40) {
      if (this.w > 0) { this.w -= dt; return; }
      if (this.choice) { if (this.choice.val === null) { if (Y.T.bot || Y._autoPick) { this.pick(Y._autoPick ? Y._autoPick(this.choice) : 0); } else return; } const c = this.choice; this.choice = null; ui.choose(null); if (c.f) c.f(c.val); continue; }
      if (this.i >= this.list.length) { this.busy = false; return; }
      const s = this.list[this.i++], k = s[0];
      if (k === 'say') { const d = say(s[1], s[2], s[3]); this.w = d + 0.12 / FAST(); dt = 0; }
      else if (k === 'radio') { const d = say(s[1], s[2], { radio: true }); this.w = d + 0.12 / FAST(); dt = 0; }
      else if (k === 'wait') { this.w = s[1] / FAST(); dt = 0; }
      else if (k === 'fn') { try { s[1](); } catch (e) { console.error('HYard step', e); } }
      else if (k === 'cam') { try { if (window.HGun) HGun.cam(s[1]); } catch (e) {} }
      else if (k === 'until') { if (!s[1]()) { this.i--; return; } }
      else if (k === 'choice') { this.choice = { title: s[1], opts: s[2], f: s[3], val: null }; ui.choose(tx(s[1]), s[2].map(q => ({ who: q[0], text: tx(q[1]) })), i => this.pick(i)); }
    }
  };
  Runner.prototype.pick = function (i) { if (!this.choice || this.choice.val !== null) return; const o = this.choice.opts[clamp(i | 0, 0, this.choice.opts.length - 1)]; this.choice.val = o[2] === undefined ? i : o[2]; ui.choose(null); };
  const RUN = new Runner();

  /* ================================================================ the overlay: title card, wave banner, boss bar, choices, skip (DOM, class prefix yd) */
  const CSS = `
  #yd-ui { position:absolute; inset:0; pointer-events:none; z-index:4; font-family: var(--body, "Rubik", system-ui, sans-serif); }
  #yd-ui .yd-card { position:absolute; left:50%; top:30%; transform:translate(-50%,-50%); text-align:center; opacity:0; transition: opacity .6s; padding:22px 64px; background:radial-gradient(ellipse at center, rgba(12,7,4,.5) 0, rgba(12,7,4,.32) 45%, rgba(12,7,4,0) 72%); }
  #yd-ui .yd-card.on { opacity:1; }
  #yd-ui .yd-card b { display:block; font: 900 64px/1 var(--title, "Secular One", "Rubik", system-ui); color:#f4a640; letter-spacing:.06em; text-shadow: 0 3px 0 #2a1406, 0 0 28px rgba(0,0,0,.65); }
  #yd-ui .yd-card i { display:block; margin-top:10px; font: 700 20px/1.2 inherit; font-style:normal; color:#f3eadc; letter-spacing:.12em; text-shadow: 0 2px 8px rgba(0,0,0,.8); }
  #yd-ui .yd-card s { display:block; width:46%; height:3px; margin:12px auto 0; background:linear-gradient(90deg, transparent, #c4561e, transparent); text-decoration:none; }
  #yd-ui .yd-wave { position:absolute; left:50%; top:24%; transform:translate(-50%,-50%) scale(.96); text-align:center; opacity:0; transition: opacity .35s, transform .35s; }
  #yd-ui .yd-wave.on { opacity:1; transform:translate(-50%,-50%) scale(1); }
  #yd-ui .yd-wave b { display:block; font: 900 40px/1 var(--title, "Secular One", system-ui); color:#fff; letter-spacing:.14em; text-shadow: 0 2px 0 #3a1404, 0 0 18px rgba(196,86,30,.85); }
  #yd-ui .yd-wave i { display:block; margin-top:6px; font: 700 17px/1.2 inherit; font-style:normal; color:#ffcf8a; letter-spacing:.1em; text-shadow: 0 1px 6px rgba(0,0,0,.9); }
  #yd-ui .yd-boss { position:absolute; left:50%; top:108px; transform:translateX(-50%); width:min(46%, 560px); display:none; }
  #yd-ui .yd-boss.on { display:block; }
  #yd-ui .yd-boss h5 { margin:0 0 4px; display:flex; justify-content:space-between; font: 800 13px/1 inherit; letter-spacing:.16em; color:#ffd9a8; text-shadow:0 1px 4px #000; }
  #yd-ui .yd-boss .bar { height:9px; border-radius:5px; background:rgba(10,8,6,.72); border:1px solid rgba(255,190,120,.35); overflow:hidden; }
  #yd-ui .yd-boss .bar u { display:block; height:100%; width:100%; background:linear-gradient(90deg,#8a1d0e,#e0571c 60%,#ffb347); transition: width .2s; }
  #yd-ui .yd-boss .parts { display:flex; gap:10px; justify-content:center; margin-top:5px; }
  #yd-ui .yd-boss .parts span { font: 700 12px/1 inherit; color:#f0e4d4; padding:3px 7px; border-radius:6px; background:rgba(10,8,6,.62); border:1px solid rgba(255,255,255,.14); text-shadow:0 1px 3px #000; }
  #yd-ui .yd-boss .parts span.dead { color:#9a8f84; text-decoration: line-through; border-color: rgba(120,255,160,.4); }
  #yd-ui .yd-boss .parts em { font-style:normal; color:#ffb347; margin-inline-start:4px; }
  #yd-ui .yd-choice { position:absolute; left:50%; bottom:22%; transform:translateX(-50%); display:none; flex-direction:column; gap:7px; width:min(60%, 640px); }
  #yd-ui .yd-choice.on { display:flex; }
  #yd-ui .yd-choice h4 { margin:0 0 2px; font: 800 13px/1 inherit; letter-spacing:.16em; color:#ffc27a; text-align:center; text-shadow:0 1px 4px #000; }
  #yd-ui .yd-choice button { pointer-events:auto; touch-action:none; display:flex; align-items:center; gap:12px; padding:10px 15px; border-radius:12px; border:1px solid rgba(255,255,255,.16); background:rgba(14,10,8,.84); color:#fff; font: 700 17px/1.25 inherit; text-align:start; cursor:pointer; }
  #yd-ui .yd-choice button:hover { border-color:#f4a640; background:rgba(40,22,10,.9); }
  #yd-ui .yd-choice button .pf { width:30px; height:30px; flex:none; border-radius:50%; background-image:var(--img); background-size:var(--fs) 100%; background-position:var(--fx) 30%; box-shadow:0 0 0 2px var(--ac,#fff); }
  #yd-ui .yd-choice kbd { font: 800 12px/1 monospace; color:#f4a640; border:1px solid rgba(244,166,64,.5); border-radius:6px; padding:3px 6px; }
  #yd-ui .yd-skip { position:absolute; right:3%; bottom:5%; pointer-events:auto; touch-action:none; display:none; padding:8px 16px; border-radius:20px; border:1px solid rgba(255,255,255,.28); background:rgba(10,10,10,.6); color:#fff; font: 700 15px/1 inherit; cursor:pointer; }
  #yd-ui .yd-skip.on { display:block; }
  #yd-ui .yd-lb { position:absolute; left:0; right:0; height:0; background:#000; transition:height .6s; }
  #yd-ui .yd-lb.t { top:0; } #yd-ui .yd-lb.b { bottom:0; } #yd-ui.film .yd-lb { height:8.5%; }
  #yd-ui .yd-flash { position:absolute; left:50%; top:38%; transform:translate(-50%,-50%); font: 900 30px/1 var(--title, "Secular One", system-ui); color:#fff; letter-spacing:.08em; text-shadow:0 0 16px rgba(255,120,40,.9), 0 2px 0 #000; opacity:0; transition: opacity .25s; }
  #yd-ui .yd-flash.on { opacity:1; }
  #stage.compact #yd-ui .yd-card b { font-size:84px; } #stage.compact #yd-ui .yd-card i { font-size:28px; }
  #stage.compact #yd-ui .yd-wave b { font-size:54px; } #stage.compact #yd-ui .yd-wave i { font-size:24px; }
  #stage.compact #yd-ui .yd-choice { width:min(84%, 1000px); bottom:20%; } #stage.compact #yd-ui .yd-choice button { font-size:25px; padding:15px 20px; } #stage.compact #yd-ui .yd-choice button .pf { width:44px; height:44px; }
  #stage.compact #yd-ui .yd-choice kbd { display:none; } #stage.compact #yd-ui .yd-skip { font-size:22px; padding:12px 22px; }
  #stage.compact #yd-ui .yd-boss { top:150px; width:min(58%, 760px); } #stage.compact #yd-ui .yd-boss h5 { font-size:18px; } #stage.compact #yd-ui .yd-boss .parts span { font-size:17px; }
  .gn-touch #yd-ui .yd-boss { top:auto; bottom:12%; left:50%; }
  .gn-touch #yd-ui .yd-choice kbd { display:none; }
  `;
  const ui = {
    $: null,
    open(H) {
      if (this.$) this.close();
      if (!document.getElementById('yd-css')) { const st = document.createElement('style'); st.id = 'yd-css'; st.textContent = CSS; document.head.appendChild(st); }
      const host = (H && H.stage) || document.getElementById('stage') || document.body, root = document.createElement('div'); root.id = 'yd-ui';
      root.innerHTML = '<div class="yd-lb t"></div><div class="yd-lb b"></div><div class="yd-card"><b></b><s></s><i></i></div><div class="yd-wave"><b></b><i></i></div><div class="yd-flash"></div>' +
        '<div class="yd-boss"><h5><span class="nm"></span><span class="pc"></span></h5><div class="bar"><u></u></div><div class="parts"><span class="g"></span><span class="ty"></span><span class="en"></span></div></div>' +
        '<div class="yd-choice"><h4></h4>' + [0, 1, 2].map(i => '<button tabindex="-1" data-c="' + i + '"><kbd>' + (i + 1) + '</kbd><i class="pf"></i><span></span></button>').join('') + '</div><button class="yd-skip" tabindex="-1"></button>';
      host.appendChild(root); const q = s => root.querySelector(s);
      this.$ = { root, card: q('.yd-card'), cardB: q('.yd-card b'), cardI: q('.yd-card i'), wave: q('.yd-wave'), waveB: q('.yd-wave b'), waveI: q('.yd-wave i'), flash: q('.yd-flash'), boss: q('.yd-boss'), bossN: q('.yd-boss .nm'), bossP: q('.yd-boss .pc'), bossU: q('.yd-boss u'),
        pG: q('.parts .g'), pT: q('.parts .ty'), pE: q('.parts .en'), choice: q('.yd-choice'), skip: q('.yd-skip'), onPick: null, onSkip: null, t: { card: 0, wave: 0, flash: 0 }, bossK: '' };
      const $ = this.$;
      $.choice.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if ($.onPick) $.onPick(+b.dataset.c); }));
      $.skip.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if ($.onSkip) $.onSkip(); });
      $.skip.textContent = tx('yd_skip');
    },
    close() { if (!this.$) return; try { this.$.root.remove(); } catch (e) {} this.$ = null; },
    card(on, title, sub) { const $ = this.$; if (!$) return; if (on) { $.cardB.textContent = title; $.cardI.textContent = sub; $.card.classList.add('on'); } else $.card.classList.remove('on'); },
    wave(title, sub, secs) { const $ = this.$; if (!$) return; $.waveB.textContent = title; $.waveI.textContent = sub || ''; $.wave.classList.add('on'); $.t.wave = secs || 2.6; },
    flash(text, secs) { const $ = this.$; if (!$) return; $.flash.textContent = text; $.flash.classList.add('on'); $.t.flash = secs || 1.6; },
    film(on) { if (this.$) this.$.root.classList.toggle('film', !!on); },
    skip(on, fn) { const $ = this.$; if (!$) return; $.onSkip = on ? fn : null; $.skip.classList.toggle('on', !!on); },
    choose(title, opts, onPick) { const $ = this.$; if (!$) return; if (!opts) { $.choice.classList.remove('on'); $.onPick = null; return; }
      $.choice.querySelector('h4').textContent = (title || '') + ' · ' + tx('yd_choose'); $.onPick = onPick;
      const VK = window.HVilla && HVilla.kit;
      $.choice.querySelectorAll('button').forEach((b, i) => { const o = opts[i]; b.style.display = o ? '' : 'none'; if (!o) return; b.querySelector('span').textContent = o.text; const pf = b.querySelector('.pf');
        if (o.who && VK && VK.faceCss) { pf.setAttribute('style', VK.faceCss(o.who)); pf.style.display = ''; } else pf.style.display = 'none'; });
      $.choice.classList.add('on'); },
    boss(on, st) { const $ = this.$; if (!$) return; if (!on) { $.boss.classList.remove('on'); return; } $.boss.classList.add('on');
      const k = [Math.round(st.k * 100), st.gun, st.tyres, st.engine, lang()].join('|'); if (k === $.bossK) return; $.bossK = k;
      $.bossN.textContent = tx('yd_bossBar'); $.bossP.textContent = Math.max(0, Math.round(st.k * 100)) + '%'; $.bossU.style.width = (clamp(st.k, 0, 1) * 100).toFixed(1) + '%';
      $.pG.innerHTML = tx('yd_pGun') + (st.gun ? '' : '<em>×</em>'); $.pG.classList.toggle('dead', !st.gun);
      $.pT.innerHTML = tx('yd_pTyres') + '<em>' + st.tyres + '/4</em>'; $.pT.classList.toggle('dead', st.tyres <= 1);
      $.pE.innerHTML = tx('yd_pEngine') + '<em>' + Math.max(0, Math.round(st.engine * 100)) + '%</em>'; $.pE.classList.toggle('dead', st.engine <= 0); },
    tick(dt) { const $ = this.$; if (!$) return; for (const k of ['wave', 'flash']) if ($.t[k] > 0) { $.t[k] -= dt; if ($.t[k] <= 0) $[k].classList.remove('on'); } },
  };
  // 1-3 for the choices and Enter / Space for skip: a CAPTURE listener on window, only while a choice / skip is up, so HGun's crew keys never see them
  function keyCap(e) {
    if (!Y.active || !ui.$) return; const $ = ui.$;
    if (Y.H && Y.H.paused) return; // paused: Enter / Space / 1-3 belong to the pause menu (code-04)
    if ($.onPick && /^Digit[1-3]$/.test(e.code)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) $.onPick(+e.code.slice(5) - 1); return; }
    if ($.onSkip && (e.code === 'Enter' || e.code === 'Space') && !$.onPick) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) $.onSkip(); }
  }

  /* ================================================================ the build: scene, collision space, art
     Everything static is merged per material (a handful of draw calls); props go through HLAKit.scatter (instanced).
     sp boxes and the art come from the same calls, so what blocks a bullet is what you see. */
  const STACK_H = { 1: 0.9, 2: 1.6, 3: 2.2, 4: 2.85 }; // the collision tops follow the kit's carStack (cars squashed to 0.5-0.62)
  const SLAB_COL = ['#7a2e22', '#3a4a5e', '#8c8880', '#2e4434', '#6e5a3a', '#4a3040', '#a09a8e', '#5a2a1e', '#2a2e34', '#7a6a4a'];
  // a stack of crushed cars as plain slabs (med far / low): one merged mesh, about 30 triangles a car
  function slabStack(g, x, z, n, alongX, seed) { const r = rng(seed * 977 + n * 31 + Math.round(x * 13 + z * 7) + 5000), step = STACK_H[n] / n; let y = 0;
    for (let i = 0; i < n; i++) { const H = step + 0.04, L = 4.25 + r() * 0.5, W = 1.7 + r() * 0.14, c = SLAB_COL[(r() * SLAB_COL.length) | 0];
      g.push().tr(x + (r() - 0.5) * 0.25, y, z + (r() - 0.5) * 0.35).ry((alongX ? PI / 2 : 0) + (r() - 0.5) * 0.12 + (r() > 0.5 ? PI : 0)).rz((r() - 0.5) * 0.06);
      g.col(c).rm(0.72, 0.35).box(0, 0, 0, W, H * 0.6, L, { t: [0.97, 0.985] }); g.col('#1c1e20').rm(0.35, 0.2).box(0, H * 0.6, -0.15, W * 0.86, H * 0.34, L * 0.44, { t: [0.82, 0.66] });
      g.col(c).rm(0.72, 0.35).box(0, H * 0.6, -0.15 + L * 0.13, W * 0.87, H * 0.36, L * 0.18, { t: [0.84, 0.6] }); g.col('#26221e').rm(0.9, 0).box(0, 0.02, L * 0.34, W * 1.01, H * 0.22, 0.5).box(0, 0.02, -L * 0.34, W * 1.01, H * 0.22, 0.5);
      g.pop(); y += step; } }
  function build(H, q) {
    const T = H.T, K = kit(), scene = new T.Scene(), sp = HGun.space(); q = q || H.q || 'high';
    scene.name = 'yard';
    const geos = {}, G = k => geos[k] || (geos[k] = K.geo());
    const own = []; // geometries / materials / textures this module made (freed in close)
    const B = (x0, z0, x1, z1, o, art, col, rm) => { o = o || {}; const s = sp.box(x0, z0, x1, z1, o); if (art) { const y0 = o.y0 || 0, h = o.h === undefined ? 3 : o.h, g = G(art); if (col) g.col(col); if (rm) g.rm(rm[0], rm[1]); g.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, h, z1 - z0); } return s; };
    const scat = []; // HLAKit.scatter list
    const P = (name, x, z, h, opts, y, s) => { opts = opts || {}; if (q !== 'high') { if (name === 'drum') opts = { color: (opts.color | 0) % 2 }; if (name === 'pallets') opts = { n: 4 }; if (name === 'wreck') opts = { kind: (opts.kind | 0) % 2, rust: 1 }; if (name === 'palm' && opts.h) { s = (s || 1) * opts.h / 19; opts = { h: 19, lod: 1 }; } } scat.push({ name, x, y: y || 0, z, h: h || 0, s: s || 1, opts }); };
    const lin = c => new T.Color(c).convertSRGBToLinear();
    const art = { stacks: [] };
    sp.bounds(-55, -45, 75, 45, { yMin: -12 });

    /* ---- ground: the yard's dirt, the lap, the clearing pad, the gate apron, the street outside */
    const quadY = (g, x0, z0, x1, z1, y) => g.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
    quadY(G('dirt'), -55, -45, 55, 45, 0);
    { const g = G('road'), N = 220, w = RING.w / 2, a = { x: 0, z: 0, h: 0 }, b = { x: 0, z: 0, h: 0 }; // the dirt lap, a darker oily band
      for (let i = 0; i < N; i++) { ringAt(i / N * RLEN, a); ringAt((i + 1) / N * RLEN, b); const ca = Math.cos(a.h), sa = Math.sin(a.h), cb = Math.cos(b.h), sb = Math.sin(b.h);
        g.quad([a.x + ca * w, 0.012, a.z - sa * w], [a.x - ca * w, 0.012, a.z + sa * w], [b.x - cb * w, 0.012, b.z + sb * w], [b.x + cb * w, 0.012, b.z - sb * w]); }
      quadY(g, 36, -45, 44, -26, 0.012); } // the entry road from the north gate
    quadY(G('pad'), -9, -8, 9, 7, 0.02); quadY(G('pad'), 44, -6, 55, 6, 0.02);
    // outside the gate: the sidewalk, the street, the far sidewalk (the street runs north-south past the yard)
    G('kerb').box(56.5, 0, 0, 3, 0.15, 520); G('kerb').box(71.25, 0, 0, 2.5, 0.15, 520); quadY(G('asph'), 58, -260, 70, 260, 0.005);
    { const g = G('paint'); g.col('#e8e2cc').rm(0.7, 0); for (let z = -258; z < 258; z += 9) g.box(64, 0.006, z, 0.14, 0.004, 4.2); g.col('#d8b43c'); g.box(58.35, 0.006, 0, 0.12, 0.004, 516); g.box(69.65, 0.006, 0, 0.12, 0.004, 516); }
    // the street is closed at both ends of the block (jersey barriers + a cone line): what the bounds clamp is what you see
    for (const z of [-44.2, 44.2]) { for (let x = 57; x < 74; x += 2.1) P('barrier', x, z, PI / 2, { len: 2 }); }
    sp.box(55, -45.2, 75, -44.6, { h: 1.1, cover: 'low', mat: 'concrete' }); sp.box(55, 44.6, 75, 45.2, { h: 1.1, cover: 'low', mat: 'concrete' });
    // across the street: warehouses with roll-up doors (collision only up to the bounds)
    sp.box(72.6, -45, 75, 45, { h: 7, mat: 'concrete' });
    { const g = G('paint'), gw = G('wallA');
      for (let i = 0; i < 7; i++) { const z0 = -120 + i * 36, L = 33 + (i % 2) * 2, hh = 6.5 + (i % 3) * 1.6; g.col(['#c9b89a', '#b8b0a2', '#d4c4a0', '#a8a090'][i % 4]).rm(0.85, 0).box(86, 0, z0 + L / 2, 26, hh, L);
        g.col('#6a6058').box(72.95, 0, z0 + L / 2, 0.2, 0.5, L); // plinth
        for (let k = 0; k < 3; k++) { const zc = z0 + 6 + k * 10; gw.box(72.9, 0, zc, 0.12, 4.2, 4.6); g.col('#3a3632').box(72.88, 4.2, zc, 0.16, 0.25, 4.9); }
        g.col('#f2ead8').rm(0.6, 0, 1.2, 1); g.box(72.86, hh - 1.6, z0 + L / 2, 0.06, 0.06, L * 0.6); }
      // neighbouring lots north and south of the yard: low sheds behind block walls
      for (const zz of [-1, 1]) for (let i = 0; i < 4; i++) { const x0 = -48 + i * 26, z0 = zz < 0 ? -78 : 50, hh = 5 + (i % 2) * 2.5; g.col(['#b8ab94', '#9e9a90', '#c4b49a', '#8e9490'][(i + (zz > 0 ? 2 : 0)) % 4]).rm(0.85, 0).box(x0 + 11, 0, z0 + 14, 20, hh, 26); g.col('#5a524a').box(x0 + 11, hh, z0 + 14, 20.4, 0.3, 26.4); }
      g.col('#a49c90').rm(0.9, 0); g.box(0, 0, -46.2, 110, 2.2, 0.25); g.box(0, 0, 46.2, 110, 2.2, 0.25); }

    /* ---- the perimeter: corrugated walls on a concrete footing, steel posts, razor wire; the gates are separate (dynamic) */
    const WH = PLAN.walls.h, wallSeg = (x0, z0, x1, z1, key) => { // along x or z, 0.3 thick collision, the panel art in the middle
      const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = alongX ? x1 - x0 : z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      sp.box(alongX ? x0 : cx - 0.15, alongX ? cz - 0.15 : z0, alongX ? x1 : cx + 0.15, alongX ? cz + 0.15 : z1, { h: WH, mat: 'metal' });
      G(key).box(cx, 0.3, cz, alongX ? L : 0.08, WH - 0.3, alongX ? 0.08 : L); G('conc').box(cx, 0, cz, alongX ? L : 0.34, 0.32, alongX ? 0.34 : L);
      const g = G('paint'); g.col('#4a4e52').rm(0.55, 0.7); const n = Math.max(1, Math.round(L / 3));
      for (let i = 0; i <= n; i++) { const t2 = i / n, px = alongX ? x0 + L * t2 : cx, pz = alongX ? cz : z0 + L * t2; g.box(px, 0.3, pz, 0.12, WH - 0.15, 0.12); g.tube([[px, WH + 0.1, pz], [px + (alongX ? 0 : -0.25), WH + 0.55, pz + (alongX ? -0.25 : 0)]], 0.02, 4, {}); }
      g.col('#8a8e90').rm(0.4, 0.9); for (let k = 0; k < 2; k++) { const o2 = -0.12 - k * 0.12; g.tube(alongX ? [[x0, WH + 0.3 + k * 0.14, cz + o2], [x1, WH + 0.3 + k * 0.14, cz + o2]] : [[cx + o2, WH + 0.3 + k * 0.14, z0], [cx + o2, WH + 0.3 + k * 0.14, z1]], 0.018, 3, {}); }
      if (alongX) for (let x = x0 + 0.4; x < x1; x += 0.55) g.tube([[x, WH + 0.33, cz - 0.08], [x + 0.2, WH + 0.52, cz - 0.24], [x + 0.4, WH + 0.33, cz - 0.08]], 0.012, 3, {});
      else for (let z = z0 + 0.4; z < z1; z += 0.55) g.tube([[cx - 0.08, WH + 0.33, z], [cx - 0.24, WH + 0.52, z + 0.2], [cx - 0.08, WH + 0.33, z + 0.4]], 0.012, 3, {});
    };
    // north wall (the gate for the technical at x 36..44), south wall, east wall (the street gate at z -4.8..4.8)
    wallSeg(-55, -44.85, -20, -44.85, 'wallA'); wallSeg(-20, -44.85, 12, -44.85, 'wallB'); wallSeg(12, -44.85, 36, -44.85, 'wallC'); wallSeg(44, -44.85, 55, -44.85, 'wallA');
    wallSeg(-55, 44.85, -18, 44.85, 'wallB'); wallSeg(-18, 44.85, 20, 44.85, 'wallA'); wallSeg(20, 44.85, 55, 44.85, 'wallC');
    wallSeg(54.85, -45, 54.85, -4.8, 'wallA'); wallSeg(54.85, 4.8, 54.85, 45, 'wallB');
    // the gates' collision (the leaves are moving parts: sp.set(tag, closed))
    sp.box(54.7, -4.8, 55.0, 4.8, { h: 3.4, mat: 'metal', tag: 'gate' }); sp.box(36, -45.25, 44, -44.95, { h: 3.5, mat: 'metal', tag: 'ngate' }); sp.box(-55.2, 33.5, -54.8, 41.5, { h: 2.8, mat: 'metal', see: true, shoot: true, tag: 'wgate' });
    // gate posts and the arch with the sign
    { const g = G('paint'); g.col('#3a3c40').rm(0.5, 0.75); for (const z of [-5.05, 5.05]) g.box(54.85, 0, z, 0.4, 5.9, 0.4); g.box(54.85, 5.5, 0, 0.3, 0.4, 10.5);
      for (const x of [36, 44]) g.box(x, 0, -44.85, 0.35, 3.9, 0.35); }
    // the west side: chain-link on the wash's bank (see and shoot through it), the wash gate is separate
    { const fh = 2.6, g = G('paint'), gc = G('chain'), seg = (z0, z1) => { sp.box(-55.2, z0, -54.8, z1, { h: 3, mat: 'metal', see: true, shoot: true });
        g.col('#8e9296').rm(0.45, 0.8); for (let z = z0; z <= z1 + 0.01; z += 3) g.tube([[-55, 0, z], [-55, fh + 0.4, z], [-55.25, fh + 0.62, z]], 0.035, 5, {});
        g.tube([[-55, fh, z0], [-55, fh, z1]], 0.025, 5, {}); for (let k = 0; k < 3; k++) g.tube([[-55.05 - k * 0.07, fh + 0.12 + k * 0.1, z0], [-55.05 - k * 0.07, fh + 0.12 + k * 0.1, z1]], 0.008, 3, {});
        gc.quad([-55, 0.05, z0], [-55, 0.05, z1], [-55, fh, z1], [-55, fh, z0]); G('conc').box(-55, 0, (z0 + z1) / 2, 0.3, 0.12, z1 - z0); };
      seg(-45, 33.5); seg(41.5, 45); }

    /* ---- the wash beyond the west fence: the sloped concrete bank, the channel floor 9 m down, the low-flow trough, the far bank */
    { const g = G('wash'), Z0 = -300, Z1 = 300, D = 9, xb = -55.3, xf = xb - D, W = 52, xw = xf - W, xw2 = xw - D;
      const r0 = 33.5, r1 = 78, rw = 6.2, xr = xb - 0.4 - rw; // the ramp down the bank from the yard's south-west gate: a cut along the bank, heading south
      g.quad([xb, 0, r0], [xb, 0, Z0], [xf, -D, Z0], [xf, -D, r0]); g.quad([xb, 0, Z1], [xb, 0, r1], [xf, -D, r1], [xf, -D, Z1]); // the east bank (faces west-up) either side of the ramp
      g.quad([xr, 0.03, r0], [xr, -D + 0.03, r1], [xb, -D + 0.03, r1], [xb, 0.03, r0]); g.tri([xb, 0, r0], [xb, -D, r1], [xb, 0, r1]); g.tri([xr, 0.03, r0], [xr, -D, r0], [xr, -D, r1]); quadY(g, xf, r0, xr, r1, -D);
      quadY(g, xw, Z0, xf, Z1, -D); g.quad([xw, -D, Z1], [xw, -D, Z0], [xw2, 0, Z0], [xw2, 0, Z1]); quadY(g, xw2 - 40, Z0, xw2, Z1, 0);
      const cx = (xf + xw) / 2, gp = G('paint'); gp.col('#3a4a44').rm(0.12, 0.1); gp.box(cx, -D + 0.01, 0, 3.2, 0.02, Z1 - Z0); // the low-flow water (wet, dark, glossy)
      G('conc').box(cx - 1.8, -D, 0, 0.4, 0.25, Z1 - Z0); G('conc').box(cx + 1.8, -D, 0, 0.4, 0.25, Z1 - Z0);
      gp.col('#cfcab8').rm(0.8, 0); for (let z = -280; z < 280; z += 40) gp.box(xb - 0.3, -0.6, z, 0.06, 0.6, 2.2); // drain outlets, the old flood marks
      const sk = G('paint'); sk.col('#2c2a28').rm(0.9, 0); for (let z = -250; z < 250; z += 23) sk.box(xf + 1.2 + (z % 3), -D, z, 0.6, 0.05, 1.8); }

    /* ---- the office shack (NE, by the gate): a portable office on blocks, barred windows, AC, steps, the empty doghouse */
    { const o = PLAN.office, x0 = o[0], z0 = o[1], x1 = o[2], z1 = o[3], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, g = G('paint');
      sp.box(x0, z0, x1, z1, { h: 3.4, cover: 'high', mat: 'metal' });
      g.col('#6a6a66').rm(0.9, 0); for (const xx of [x0 + 0.6, x1 - 0.6]) for (const zz of [z0 + 0.6, cz, z1 - 0.6]) g.box(xx, 0, zz, 0.4, 0.4, 0.4);
      g.col('#e4dccb').rm(0.7, 0.1).box(cx, 0.4, cz, x1 - x0, 2.6, z1 - z0); g.col('#b8462a').box(cx, 2.55, cz, x1 - x0 + 0.02, 0.18, z1 - z0 + 0.02); g.col('#9a958a').box(cx, 3.0, cz, x1 - x0 + 0.3, 0.12, z1 - z0 + 0.3);
      for (const zz of [z0 + 1.8, z1 - 1.8]) { g.col('#22282c').rm(0.15, 0.2).box(x0 - 0.01, 1.3, zz, 0.04, 0.9, 1.4); g.col('#5a5e60').rm(0.5, 0.8); for (let k = 0; k < 5; k++) g.box(x0 - 0.06, 1.25, zz - 0.6 + k * 0.3, 0.03, 1.0, 0.03); }
      g.col('#7a5a3a').rm(0.8, 0).box(x0 - 0.01, 0.42, cz, 0.05, 2.05, 0.95); g.col('#c8c0a8').box(x0 - 0.04, 1.25, cz + 0.32, 0.04, 0.06, 0.12);
      g.col('#8c8a84').rm(0.9, 0).box(x0 - 0.9, 0, cz, 1.4, 0.2, 1.4).box(x0 - 0.75, 0.2, cz, 1.1, 0.2, 1.3);
      g.col('#a8aca8').rm(0.5, 0.6).box(x1 + 0.35, 1.6, cz + 2.2, 0.6, 0.7, 0.9); g.col('#3a3c3e').box(x1 + 0.66, 1.65, cz + 2.2, 0.02, 0.6, 0.8);
      g.col('#d8d0b8').rm(0.6, 0, 1.4, 1).box(x0 - 0.12, 2.46, cz, 0.08, 0.08, 0.5); // the lamp over the door
      // the doghouse with nobody in it, a chain, a full bowl
      const dx = x0 - 1.7, dz = z1 + 2.4; sp.box(dx - 0.65, dz - 0.6, dx + 0.65, dz + 0.6, { h: 1.05, cover: 'low', mat: 'wood' });
      g.col('#8a5a36').rm(0.85, 0).box(dx, 0, dz, 1.2, 0.7, 1.1); g.col('#6a3a26'); g.push().tr(dx, 0.7, dz).rz(0.6).box(-0.32, 0, 0, 0.75, 0.05, 1.2).pop().push().tr(dx, 0.7, dz).rz(-0.6).box(0.32, 0, 0, 0.75, 0.05, 1.2).pop();
      g.col('#1a1412').box(dx - 0.61, 0.05, dz, 0.02, 0.45, 0.42); g.col('#9a9ea2').rm(0.4, 0.9).tube([[dx - 0.6, 0.1, dz + 0.3], [dx - 1.1, 0.02, dz + 0.6], [dx - 1.6, 0.02, dz + 0.2]], 0.015, 3, {});
      g.col('#c8302a').rm(0.4, 0.3).cyl(dx - 1.0, 0, dz - 0.5, 0.16, 0.13, 0.08, 10); g.col('#7a4a26').rm(0.9, 0).cyl(dx - 1.0, 0.07, dz - 0.5, 0.12, 0.12, 0.012, 8);
      art.office = { x0, z0, x1, z1, cx, cz, dog: [dx, dz] }; }

    /* ---- the workshop shed (SE inside the lap): walls with three openings, a catwalk on the south wall, stairs, a lift with a car */
    { const s = PLAN.shed, x0 = s[0], z0 = s[1], x1 = s[2], z1 = s[3], Hh = s[4], gw = G('shedW'), g = G('paint'), t3 = 0.25;
      const wall = (a0, b0, a1, b1, alongX, at, y0, h) => { const bx0 = alongX ? a0 : at - t3 / 2, bz0 = alongX ? at - t3 / 2 : a0, bx1 = alongX ? a1 : at + t3 / 2, bz1 = alongX ? at + t3 / 2 : a1;
        sp.box(bx0, bz0, bx1, bz1, { y0: y0 || 0, h: h || Hh, mat: 'metal' }); gw.box((bx0 + bx1) / 2, y0 || 0, (bz0 + bz1) / 2, bx1 - bx0, h || Hh, bz1 - bz0); };
      wall(x0, 0, 16, 0, true, z0); wall(24, 0, x1, 0, true, z0); wall(16, 0, 24, 0, true, z0, 4.6, Hh - 4.6); // north: the big door, rolled up
      wall(x0, 0, 28, 0, true, z1); wall(29.8, 0, x1, 0, true, z1); wall(28, 0, 29.8, 0, true, z1, 2.2, Hh - 2.2); // south: the back door
      wall(z0, 0, z1, 0, false, x0); wall(z0, 0, 12, 0, false, x1); wall(13.8, 0, z1, 0, false, x1); wall(12, 0, 13.8, 0, false, x1, 2.2, Hh - 2.2); // east: a side door
      sp.box(x0, z0, x1, z1, { y0: Hh, h: 0.35, mat: 'metal' }); // the roof stops shots, sight and the camera
      G('roof').push().tr((x0 + x1) / 2, Hh, (z0 + z1) / 2).box(0, 0, -4, x1 - x0 + 0.6, 0.06, 8.4, { t: [1, 1] }).box(0, 0, 4, x1 - x0 + 0.6, 0.06, 8.4).pop();
      g.col('#8a6a3e').rm(0.6, 0.5).box(20, 4.55, z0 - 0.05, 8.2, 0.55, 0.5); g.col('#2a2c2e').rm(0.5, 0.8); for (const x of [15.9, 24.1]) g.box(x, 0, z0, 0.2, 4.6, 0.3); // the rolled door + its guides
      g.col('#3a3e42').rm(0.5, 0.8); for (let x = x0 + 4; x < x1; x += 5.5) for (const z of [z0 + 0.3, z1 - 0.3]) g.box(x, 0, z, 0.22, Hh, 0.22); // columns
      for (let x = x0 + 2; x < x1; x += 3.6) { g.col('#d8e4e2').rm(0.3, 0, 0.25, 0); g.box(x, Hh - 1.4, z0 - 0.13, 2.4, 0.7, 0.02); g.box(x, Hh - 1.4, z1 + 0.13, 2.4, 0.7, 0.02); } // translucent strip windows
      G('conc').box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0 - 0.3, 0.03, z1 - z0 - 0.3); // the slab
      // catwalk + landing + stairs (multi-level: the floor at 3.2)
      const cwY = 3.2; sp.floor(x0 + 0.25, 21.4, x1 - 0.25, z1 - 0.2, cwY); sp.floor(12.4, 16.5, 14.4, 21.4, cwY); sp.floor(12.4, 10, 14.4, 16.5, 0, cwY, 'z');
      sp.box(14.4, 21.3, x1 - 0.25, 21.4, { y0: cwY, h: 1.05, cover: 'low', mat: 'metal', see: true }); sp.box(14.4, 16.5, 14.5, 21.4, { y0: cwY, h: 1.05, cover: 'low', mat: 'metal', see: true });
      g.col('#4a4e50').rm(0.55, 0.75).box((x0 + 0.25 + x1 - 0.25) / 2, cwY - 0.3, 22.6, x1 - x0 - 0.5, 0.3, 2.4).box(13.4, cwY - 0.3, 18.95, 2, 0.3, 4.9);
      g.col('#d8a024').rm(0.5, 0.4); for (let x = 14.6; x < x1; x += 1.6) g.box(x, cwY, 21.35, 0.05, 1.05, 0.05); g.box((14.4 + x1) / 2, cwY + 1.0, 21.35, x1 - 14.4, 0.06, 0.06).box((14.4 + x1) / 2, cwY + 0.5, 21.35, x1 - 14.4, 0.04, 0.04);
      g.box(14.45, cwY + 1.0, 18.95, 0.06, 0.06, 4.9); for (let z = 16.6; z < 21.4; z += 1.6) g.box(14.45, cwY, z, 0.05, 1.05, 0.05);
      g.col('#4a4e50').rm(0.55, 0.75); for (let i = 0; i < 13; i++) { const z = 10 + i * 0.5; g.box(13.4, (i + 1) * cwY / 13 - 0.06, z + 0.25, 1.9, 0.06, 0.5); } g.col('#3a3c3e'); g.push().tr(12.45, 0, 10).rx(-Math.atan2(cwY, 6.5)).box(0, 0, 3.6, 0.08, 0.3, 7.25).pop().push().tr(14.35, 0, 10).rx(-Math.atan2(cwY, 6.5)).box(0, 0, 3.6, 0.08, 0.3, 7.25).pop();
      for (let x = 16; x < x1; x += 5.5) { g.col('#3a3e42').box(x, 0, 22.55, 0.16, cwY - 0.3, 0.16); }
      // inside: the lift with a lowrider on it, workbenches with tools, a parts shelf, drums, an engine on a hoist
      B(23.2, 12.4, 28.8, 14.6, { h: 1.15, cover: 'low', mat: 'metal' }); g.col('#c8302a').rm(0.5, 0.5).box(23.6, 0, 13.5, 0.35, 2.3, 0.35).box(28.4, 0, 13.5, 0.35, 2.3, 0.35); g.col('#3a3c3e').box(26, 1.55, 12.6, 5, 0.12, 0.2).box(26, 1.55, 14.4, 5, 0.12, 0.2);
      art.liftCar = { x: 26, y: 1.6, z: 13.5 };
      for (const bz of [9.4, 15.4]) { B(32.4, bz - 0.9, 33.75, bz + 0.9, { h: 0.95, cover: 'low', mat: 'wood' }); g.col('#6a5a44').rm(0.8, 0).box(33.07, 0.85, bz, 1.35, 0.1, 1.8); g.col('#3a3a3a').box(33.07, 0, bz, 1.2, 0.85, 1.6);
        g.col('#c84a2a').rm(0.4, 0.6).box(33.2, 0.95, bz - 0.4, 0.5, 0.28, 0.35); g.col('#2a4a7a').box(32.9, 0.95, bz + 0.45, 0.3, 0.12, 0.5); g.col('#5a5e62').rm(0.5, 0.8).box(33.7, 0.95, bz, 0.04, 1.3, 1.7); }
      B(18, 16.2, 21, 17, { h: 2.2, cover: 'high', mat: 'metal' }); g.col('#3c5a6e').rm(0.6, 0.6); for (let y = 0.1; y < 2.2; y += 0.55) g.box(19.5, y, 16.6, 3, 0.05, 0.8); for (const x of [18.05, 20.95]) for (const z of [16.25, 16.95]) g.box(x, 0, z, 0.05, 2.2, 0.05);
      g.col('#8a7a5a').rm(0.85, 0); for (let i = 0; i < 9; i++) g.box(18.2 + (i % 3) * 1, 0.15 + Math.floor(i / 3) * 0.55, 16.6, 0.8, 0.35, 0.6);
      B(30.3, 18.2, 31.9, 19.8, { h: 1.0, cover: 'low', mat: 'metal' }); g.col('#e0b42a').rm(0.5, 0.5).tube([[31.1, 0, 19], [31.1, 2.6, 19], [29.4, 2.6, 19]], 0.08, 6, {}); g.col('#4a4a4a').rm(0.5, 0.7).box(29.4, 1.1, 19, 0.8, 0.7, 0.6);
      for (const d of [[16.2, 12.0], [16.9, 12.4], [31.7, 22.9]]) P('drum', d[0], d[1], rnd() * 6, { color: 2 });
      art.shed = { x0, z0, x1, z1 }; }

    /* ---- the crusher (NW inside the lap) and its tower: the sniper's perch, a ladder; bales of crushed cars beside it */
    { const c = PLAN.crusher, x0 = c[0], z0 = c[1], x1 = c[2], z1 = c[3], Hh = c[4], g = G('paint'), gr = G('rust');
      sp.box(x0, z0, x1, z1, { h: Hh, cover: 'high', mat: 'metal' });
      gr.box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, Hh, z1 - z0); g.col('#d8a024').rm(0.6, 0.4).box((x0 + x1) / 2, Hh - 0.4, z1 + 0.02, x1 - x0, 0.4, 0.04).box((x0 + x1) / 2, Hh - 0.4, z0 - 0.02, x1 - x0, 0.4, 0.04);
      g.col('#2a2a28').rm(0.6, 0.6); for (let x = x0 + 1; x < x1; x += 2) g.box(x, Hh, (z0 + z1) / 2, 0.25, 0.9, z1 - z0 - 0.4); // the hopper's ribs
      g.col('#4a4c4e').rm(0.45, 0.85).cyl(x1 + 0.4, 0.6, z0 + 1.4, 0.35, 0.35, 1.8, 10, { caps: 'bt' }); g.col('#aab0b4').cyl(x1 + 0.4, 2.4, z0 + 1.4, 0.16, 0.16, 1.2, 8);
      g.col('#2c3e4a').rm(0.5, 0.4).box(x1 + 0.6, 0.9, (z0 + z1) / 2 + 0.8, 0.5, 1.1, 0.9); g.col('#ffd040').rm(0.4, 0, 1.6, 0).box(x1 + 0.86, 1.6, (z0 + z1) / 2 + 0.6, 0.02, 0.1, 0.1);
      g.col('#e0b020').rm(0.5, 0.2); for (let x = x0 + 0.3; x < x1; x += 0.6) g.push().tr(x, 0.25, z1 + 0.03).rz(0.6).box(0, 0, 0, 0.3, 0.12, 0.02).pop();
      art.crusher = { x0, z0, x1, z1, Hh };
      // the tower: four legs, a platform at 6 m with a rail (low cover), a sunshade, the ladder on its east side
      const tx0 = -34, tz0 = -17.4, tx1 = -30.6, tz1 = -13.6, TY = 6;
      sp.floor(tx0, tz0, tx1, tz1, TY); for (const xx of [tx0, tx1 - 0.3]) for (const zz of [tz0, tz1 - 0.3]) sp.box(xx, zz, xx + 0.3, zz + 0.3, { h: TY, mat: 'metal' });
      sp.box(tx0, tz0, tx1, tz0 + 0.1, { y0: TY, h: 1.05, cover: 'low', mat: 'metal', see: true }); sp.box(tx0, tz1 - 0.1, tx1, tz1, { y0: TY, h: 1.05, cover: 'low', mat: 'metal', see: true }); sp.box(tx0, tz0, tx0 + 0.1, tz1, { y0: TY, h: 1.05, cover: 'low', mat: 'metal', see: true });
      sp.box(tx1 - 0.1, tz0, tx1, -16.2, { y0: TY, h: 1.05, cover: 'low', mat: 'metal', see: true }); sp.box(tx1 - 0.1, -14.8, tx1, tz1, { y0: TY, h: 1.05, cover: 'low', mat: 'metal', see: true });
      sp.link(-29.9, -15.5, 0, -31.1, -15.5, TY, { kind: 'ladder', both: true });
      g.col('#d8a024').rm(0.55, 0.45); for (const xx of [tx0 + 0.15, tx1 - 0.15]) for (const zz of [tz0 + 0.15, tz1 - 0.15]) g.box(xx, 0, zz, 0.24, TY, 0.24);
      for (const yy of [2, 4]) { g.box((tx0 + tx1) / 2, yy, tz0 + 0.15, tx1 - tx0, 0.12, 0.12).box((tx0 + tx1) / 2, yy, tz1 - 0.15, tx1 - tx0, 0.12, 0.12).box(tx0 + 0.15, yy, (tz0 + tz1) / 2, 0.12, 0.12, tz1 - tz0); }
      g.col('#5a5c5e').rm(0.6, 0.7).box((tx0 + tx1) / 2, TY - 0.3, (tz0 + tz1) / 2, tx1 - tx0 + 0.2, 0.3, tz1 - tz0 + 0.2);
      g.col('#d8a024').rm(0.55, 0.45); for (const e of [[tx0, tz0, tx1, tz0], [tx0, tz1, tx1, tz1], [tx0, tz0, tx0, tz1]]) { g.tube([[e[0], TY + 1.05, e[1]], [e[2], TY + 1.05, e[3]]], 0.035, 5, {}); g.tube([[e[0], TY + 0.55, e[1]], [e[2], TY + 0.55, e[3]]], 0.025, 4, {}); }
      g.col('#7a2a1a').rm(0.7, 0.2).box((tx0 + tx1) / 2, TY + 2.4, (tz0 + tz1) / 2, tx1 - tx0 + 0.6, 0.08, tz1 - tz0 + 0.6); g.col('#3a3c3e').rm(0.5, 0.8); for (const xx of [tx0 + 0.1, tx1 - 0.1]) g.box(xx, TY, tz0 + 0.1, 0.07, 2.4, 0.07).box(xx, TY, tz1 - 0.1, 0.07, 2.4, 0.07);
      g.col('#4a4c4e').rm(0.5, 0.8).box(tx1 + 0.35, 0, -15.95, 0.06, TY + 1.1, 0.06).box(tx1 + 0.35, 0, -15.05, 0.06, TY + 1.1, 0.06); for (let y = 0.3; y < TY + 0.9; y += 0.3) g.box(tx1 + 0.35, y, -15.5, 0.05, 0.04, 0.9);
      g.col('#5a6a6e').rm(0.4, 0.6).box(tx0 + 0.6, TY, tz0 + 0.6, 0.7, 1.0, 0.5); // a control box on the deck
      art.tower = { x: -32.3, y: TY, z: -15.5 };
      // bales: crushed car cubes stacked beside the crusher (cover at two heights)
      const bale = (x, z, n) => { B(x - 0.7, z - 0.7, x + 0.7, z + 0.7, { h: n * 1.25, cover: n > 1 ? 'high' : 'low', mat: 'metal' }); for (let i = 0; i < n; i++) art.bales.push([x + (rnd() - 0.5) * 0.12, i * 1.25, z + (rnd() - 0.5) * 0.12, rnd() * 0.3 - 0.15, (rnd() * 6) | 0]); };
      art.bales = []; bale(-19.3, -23.4, 2); bale(-17.9, -23.4, 1); bale(-19.3, -21.9, 1); bale(-16.5, -23.4, 2); bale(-20.6, -16, 1); }

    /* ---- containers: a long red one, a 12 m one with a perch on top (ladder), an open 6 m one */
    { const cont = (x, z, len, alongX, color, open, top) => { const L = len === 12 ? 12.19 : 6.06, W = 2.44, hx = alongX ? L / 2 : W / 2, hz = alongX ? W / 2 : L / 2;
        if (open) { // open doors at its south end: the walls stay, people can step in
          const hz2 = hz; sp.box(x - hx, z - hz2, x + hx, z - hz2 + 0.2, { h: 2.6, mat: 'metal' }); sp.box(x - hx, z - hz2, x - hx + 0.2, z + hz2, { h: 2.6, cover: 'high', mat: 'metal' }); sp.box(x + hx - 0.2, z - hz2, x + hx, z + hz2, { h: 2.6, cover: 'high', mat: 'metal' }); sp.box(x - hx, z - hz2, x + hx, z + hz2, { y0: 2.45, h: 0.15, mat: 'metal' }); }
        else sp.box(x - hx, z - hz, x + hx, z + hz, { h: 2.59, cover: 'high', mat: 'metal' });
        if (top) sp.floor(x - hx, z - hz, x + hx, z + hz, 2.59);
        P('container', x, z, alongX ? PI / 2 : 0, { color, len, open: !!open }); };
      cont(18.1, -20, 12, true, 0); cont(29, -15.9, 12, false, 4, false, true); cont(19, -12, 6, false, 1, true);
      sp.link(29, -8.6, 0, 29, -10.4, 2.59, { kind: 'ladder', both: true });
      const g = G('paint'); g.col('#4a4c4e').rm(0.5, 0.8).box(28.55, 0, -9.7, 0.06, 2.9, 0.06).box(29.45, 0, -9.7, 0.06, 2.9, 0.06); for (let y = 0.3; y < 2.8; y += 0.3) g.box(29, y, -9.7, 0.9, 0.04, 0.05);
      art.perch = { x: 29, y: 2.59, z: -15.9 }; }

    /* ---- the gantry crane: two A-frame legs on bogies, the girder at 9.2 m, the operator's cab on the east leg (a ladder up) */
    { const c = PLAN.crane, g = G('paint'), gr = G('rust'), Y0 = c.y, LZ = c.legZ;
      for (const x of [c.x0, c.x1]) { for (const zz of [c.z - LZ, c.z + LZ]) { sp.box(x - 0.6, zz - 0.9, x + 0.6, zz + 0.9, { h: 1.1, cover: 'low', mat: 'metal' }); g.col('#2a2c2e').rm(0.6, 0.7).box(x, 0, zz, 1.1, 0.8, 1.8); g.col('#d8a024').rm(0.55, 0.45).tube([[x, 0.8, zz], [x, Y0 - 0.4, c.z + (zz - c.z) * 0.15]], 0.22, 8, {}); }
        g.col('#d8a024').box(x, Y0 - 0.6, c.z, 0.8, 0.5, LZ * 0.5 + 0.8); g.col('#b8861c').tube([[x, 3.2, c.z - LZ * 0.72], [x, 3.2, c.z + LZ * 0.72]], 0.12, 6, {}); }
      gr.box((c.x0 + c.x1) / 2, Y0 - 0.2, c.z - 0.7, c.x1 - c.x0 + 2, 1.2, 0.5).box((c.x0 + c.x1) / 2, Y0 - 0.2, c.z + 0.7, c.x1 - c.x0 + 2, 1.2, 0.5);
      g.col('#d8a024').rm(0.55, 0.45).box((c.x0 + c.x1) / 2, Y0 + 1.0, c.z, c.x1 - c.x0 + 2, 0.14, 1.9); for (let x = c.x0; x < c.x1; x += 2.2) g.push().tr(x, Y0 - 0.2, c.z - 0.95).rz(0.75).box(0, 0, 0, 0.1, 1.7, 0.1).pop().push().tr(x, Y0 - 0.2, c.z + 0.95).rz(-0.75).box(0, 0, 0, 0.1, 1.7, 0.1).pop();
      g.col('#2a2c2e').rm(0.4, 0.9); g.box((c.x0 + c.x1) / 2, Y0 - 0.25, c.z - 0.7, c.x1 - c.x0, 0.08, 0.14).box((c.x0 + c.x1) / 2, Y0 - 0.25, c.z + 0.7, c.x1 - c.x0, 0.08, 0.14);
      // the cab: a floor at 7 m on the east leg's south side, a rail, a roof, the controls (the use point)
      const cx0 = -4.8, cx1 = -2.2, cz0 = 15.0, cz1 = 17.6, CY = 7;
      sp.floor(cx0, cz0, cx1, cz1, CY); sp.box(cx0, cz0, cx1, cz0 + 0.1, { y0: CY, h: 1.1, cover: 'low', mat: 'metal', see: true }); sp.box(cx0, cz1 - 0.1, cx1, cz1, { y0: CY, h: 1.1, cover: 'low', mat: 'metal', see: true }); sp.box(cx0, cz0, cx0 + 0.1, cz1, { y0: CY, h: 1.1, cover: 'low', mat: 'metal', see: true });
      sp.box(cx1 - 0.1, cz0, cx1, 15.9, { y0: CY, h: 1.1, cover: 'low', mat: 'metal', see: true }); sp.box(cx1 - 0.1, 16.9, cx1, cz1, { y0: CY, h: 1.1, cover: 'low', mat: 'metal', see: true });
      sp.link(-1.5, 16.4, 0, -2.7, 16.4, CY, { kind: 'ladder', both: true });
      g.col('#4a4e50').rm(0.55, 0.75).box((cx0 + cx1) / 2, CY - 0.3, (cz0 + cz1) / 2, cx1 - cx0, 0.3, cz1 - cz0); g.col('#d8a024').rm(0.55, 0.45);
      for (const e of [[cx0, cz0, cx1, cz0], [cx0, cz1, cx1, cz1], [cx0, cz0, cx0, cz1]]) g.tube([[e[0], CY + 1.1, e[1]], [e[2], CY + 1.1, e[3]]], 0.035, 5, {});
      g.box((cx0 + cx1) / 2, Y0 - 0.25, (cz0 + cz1) / 2, cx1 - cx0 + 0.3, 0.1, cz1 - cz0 + 0.3); for (const xx of [cx0 + 0.05, cx1 - 0.05]) for (const zz of [cz0 + 0.05, cz1 - 0.05]) g.box(xx, CY, zz, 0.07, Y0 - 0.25 - CY, 0.07);
      g.col('#3a4a56').rm(0.45, 0.5).box(cx0 + 0.45, CY, 16.3, 0.6, 1.05, 0.9); g.col('#e03020').rm(0.4, 0, 1.2, 0).box(cx0 + 0.76, CY + 1.0, 16.1, 0.02, 0.08, 0.08); g.col('#30d040').box(cx0 + 0.76, CY + 1.0, 16.5, 0.02, 0.08, 0.08);
      g.col('#4a4c4e').rm(0.5, 0.8).box(-1.5, 0, 15.95, 0.06, CY + 1.1, 0.06).box(-1.5, 0, 16.85, 0.06, CY + 1.1, 0.06); for (let y = 0.3; y < CY + 0.9; y += 0.3) g.box(-1.5, y, 16.4, 0.05, 0.04, 0.9);
      art.cab = { x: cx0 + 0.9, y: CY, z: 16.3 };
      // the pile the crane takes its cars from (west strip): wrecks lying around, low cover
      B(-52.4, 1.2, -46.2, 8.8, { h: 1.1, cover: 'low', mat: 'metal' }); }

    /* ---- the car stacks: lanes and cover at many heights; each stack is one box (people never stand on them) */
    const stack = (x, z, n, alongX) => { const hw = alongX ? 2.55 : 1.08, hd = alongX ? 1.08 : 2.55; B(x - hw, z - hd, x + hw, z + hd, { h: STACK_H[n], cover: n > 1 ? 'high' : 'low', mat: 'metal' }); art.stacks.push([x, z, n, alongX]); };
    // inside the lap
    stack(-14, -21, 3, false); stack(-26, -9.5, 2, true); stack(-18.5, -13, 3, true); stack(-33, -6, 2, false); stack(-11, -13.5, 1, true);
    stack(0, -21, 3, true); stack(-6.5, -19, 2, false); stack(13, -13, 2, true); stack(24, -13.5, 3, false); stack(33.4, -3.2, 2, false);
    stack(28, -6.2, 2, true); stack(28, 6.2, 2, true); stack(18, -5.6, 1, true); stack(16, 5.2, 1, true);
    stack(-29, 20.6, 3, true); stack(-22, 21, 2, true); stack(-15, 20.6, 3, true); stack(-29, 8.4, 2, true); stack(-20, 8.4, 3, true); stack(-12, 9.6, 1, true); stack(-1, 22.6, 2, true);
    stack(-25.5, 3.2, 2, false); stack(-14, -3.8, 1, false);
    // outside the lap: the strips along the walls
    for (const z of [-38, -33, -27.4]) stack(49.5, z, [3, 2, 4][Math.abs(z | 0) % 3], true);
    for (const z of [9, 14.2, 20.6, 27, 33.2, 39.4]) stack(49.5, z, [2, 3, 2, 3, 4, 3][Math.round(z) % 6], true);
    for (const x of [-38, -31, -24, -17, -10, -3, 4, 11, 18, 25, 31.8]) stack(x, 39.6, [3, 2, 4, 3, 2, 3, 4, 2, 3, 2, 3][Math.round((x + 38) / 7) % 11], true);
    for (const x of [-44, -37, -30, -23, -16, -9, -2, 5, 12, 19, 26]) stack(x, -39.6, [2, 4, 3, 3, 2, 4, 3, 2, 3, 4, 2][Math.round((x + 44) / 7) % 11], true);
    for (const z of [-40, -33, -26, -19, -12, -5, 23, 29]) stack(-49.6, z, [3, 2, 4, 3, 2, 3, 2, 3][Math.round((z + 40) / 7) % 8], false);
    // single wrecks: low cover (burnt shells: no glass, shots pass the cabin, so the box is the body line)
    const wreck = (x, z, alongX, kind) => { const hw = alongX ? 2.45 : 1.0, hd = alongX ? 1.0 : 2.45; B(x - hw, z - hd, x + hw, z + hd, { h: 1.1, cover: 'low', mat: 'metal' }); P('wreck', x, z, alongX ? PI / 2 + (rnd() - 0.5) * 0.06 : (rnd() > 0.5 ? PI : 0) + (rnd() - 0.5) * 0.06, { kind, rust: 1 }); };
    wreck(-7, 3.8, false, 0); wreck(7.5, -5.6, true, 2); wreck(22, 2.6, true, 1); wreck(2.6, 13.4, true, 0); wreck(7, 20, false, 2); wreck(-46.3, -1.5, false, 1);
    // the crane's pile (art only on the box above)
    for (const w of [[-50.5, 2.8, 0.2, 0], [-48.2, 5.2, PI / 2 + 0.1, 1], [-50.8, 7.4, -0.3, 2]]) P('wreck', w[0], w[1], w[2], { kind: w[3], rust: 1 });

    /* ---- the clearing: the crate on its pallet, a forklift, a burn barrel, tyre stacks, pallets, a folding table */
    { const g = G('paint'), cr = PLAN.points.crate;
      sp.box(cr[0] - 1.0, cr[2] - 0.5, cr[0] + 1.0, cr[2] + 0.5, { h: 0.78, cover: 'low', mat: 'wood' });
      P('pallet', cr[0], cr[2], 0); art.crateAt = [cr[0], 0.15, cr[2]];
      // the forklift (NW of the clearing)
      B(-5.2, -13.2, -2.8, -10.4, { h: 2.1, cover: 'high', mat: 'metal' });
      g.col('#e0a018').rm(0.55, 0.3).box(-4, 0.25, -11.6, 1.2, 1.0, 2.2); g.col('#2a2a2a').rm(0.9, 0); for (const xx of [-4.6, -3.4]) for (const zz of [-12.4, -10.9]) g.push().tr(xx, 0.3, zz).rz(PI / 2).cyl(0, -0.12, 0, 0.3, 0.3, 0.24, 10, { caps: 'bt' }).pop();
      g.col('#3a3c3e').rm(0.5, 0.8); for (const xx of [-4.5, -3.5]) g.box(xx, 0, -10.4, 0.1, 2.2, 0.1); g.box(-4, 2.1, -11.4, 1.2, 0.06, 1.6); g.box(-4.3, 0.05, -10.0, 0.12, 0.04, 1.1).box(-3.7, 0.05, -10.0, 0.12, 0.04, 1.1);
      g.col('#2a2a2a').box(-4, 1.25, -12.1, 0.5, 0.5, 0.5);
      for (const t of [[3.4, -11.6], [5.2, -14.8], [-8.4, -6.8], [6.4, 5.6], [-32.5, 12], [40.6 + 6.4, 4.6], [9.5, 14.8]]) { B(t[0] - 0.45, t[1] - 0.45, t[0] + 0.45, t[1] + 0.45, { h: 1.0, cover: 'low', mat: 'metal' }); P('tyres', t[0], t[1], rnd() * 6, { n: 4 }); }
      // the burn barrel (fire in the yard's corner of the clearing) and a folding table with Tooth's cash counter
      sp.circle(-5.6, -5.0, 0.35, { h: 0.95, cover: 'low', mat: 'metal' }); P('drum', -5.6, -5.0, 0, { color: 4 }); art.fire = [-5.6, 0.95, -5.0];
      B(-4.0, 3.9, -2.6, 4.7, { h: 0.78, cover: 'low', mat: 'wood' }); g.col('#3a3c3e').rm(0.6, 0.6).box(-3.3, 0.72, 4.3, 1.4, 0.04, 0.8); g.col('#2a2c2e'); for (const xx of [-3.9, -2.7]) g.box(xx, 0, 4.3, 0.04, 0.72, 0.7);
      g.col('#2a6a3a').rm(0.6, 0).box(-3.0, 0.76, 4.2, 0.3, 0.12, 0.16); g.col('#c8c0a8').box(-3.6, 0.76, 4.4, 0.18, 0.08, 0.12);
      for (const p of [[-7.2, -2.6, 3], [8.6, 2.4, 5], [44.8, -8.4, 4], [10.8, -17.6, 6]]) { B(p[0] - 0.6, p[1] - 0.6, p[0] + 0.6, p[1] + 0.6, { h: p[2] * 0.146 + 0.1, cover: p[2] * 0.146 > 0.8 ? 'low' : null, mat: 'wood' }); P('pallets', p[0], p[1], rnd() * 0.3, { n: p[2] }); } }

    /* ---- the rest of the dressing: drums, dumpsters, a portaloo, poles and flood lamps, palms beyond the walls */
    { for (const d of [[-30.2, -11.4], [-29.4, -11.9], [11.6, -16.9], [-9.2, 12.4], [45.6, -5.4], [-24.2, 17.4], [35.2, 9.6], [-46.4, 18.2], [46.2, 24]]) { sp.circle(d[0], d[1], 0.32, { h: 0.9, cover: 'low', mat: 'metal' }); P('drum', d[0], d[1], rnd() * 6, { color: (rnd() * 5) | 0 }); }
      B(51.7, 44.6 - 2.1, 54.3, 44.6, { h: 1.6, cover: 'low', mat: 'metal' }); P('dumpster', 53, 43.5, PI, { color: 0 }); B(8.2, 10.6, 10.2, 12.4, { h: 1.5, cover: 'low', mat: 'metal' }); P('dumpster', 9.2, 11.5, PI / 2, { color: 2 });
      B(52.9, 6.6, 54.4, 8.1, { h: 2.3, cover: 'high', mat: 'plant' }); P('portaloo', 53.65, 7.35, -PI / 2, { color: 0 });
      for (const p of [[-52, -42.5], [52, -42.5], [-52, 42.5], [52, 42.5], [-10, -42.8], [30, 42.6]]) { sp.circle(p[0], p[1], 0.22, { h: 10, mat: 'wood' }); P('pole', p[0], p[1], 0, { h: 10.5 }); art.lamps = art.lamps || []; art.lamps.push(p); }
      for (let z = -170; z <= 170; z += 34) P('pole', 56.6, z + 7, PI / 2, { h: 10.5, wires: [0, 34] });
      for (let z = -150; z <= 160; z += 24) P('palm', 71.4, z + 4, rnd() * 6, { h: 18 + (Math.abs(z * 7) % 6), lod: 1 });
      for (let z = -160; z <= 160; z += 31) P('palm', -128 + (z % 3), z, rnd() * 6, { h: 17 + (Math.abs(z * 3) % 7), lod: 1 });
      for (const p of [[-30, -60], [8, -64], [36, 58], [-6, 61]]) P('palmDate', p[0], p[1], rnd() * 6, { h: 9, lod: 1 }); }
    // flood lamps on the poles (emissive heads that follow the look's lamps) and string lights over the office
    { const g = G('paint'); for (const p of art.lamps) { const ix = p[0] > 0 ? -1 : 1, iz = p[1] > 0 ? -1 : 1; g.col('#2a2c2e').rm(0.5, 0.7).box(p[0] + ix * 0.4, 9.2, p[1] + iz * 0.4, 0.7, 0.4, 0.5); g.col('#fff2d0').rm(0.4, 0, 2.2, 1).box(p[0] + ix * 0.4, 9.15, p[1] + iz * 0.4, 0.6, 0.04, 0.4); }
      P('stringLights', 45.8, -18.2, 0, { to: [0, 0, 9.4], n: 10 }, 3.1); }

    /* ---- signs and tags: the arch sign, the jackal emblem on the walls and the shed, tags, the office and dog signs (canvas) */
    const signs = [];
    const sgn = K.sign('salvage', 6.6, 1.65, { lit: 0.6 }); sgn.position.set(55.05, 6.25, 0); sgn.rotation.y = PI / 2; signs.push(sgn);
    const sgn2 = K.sign('salvage', 6.6, 1.65, { lit: 0.6 }); sgn2.position.set(54.65, 6.25, 0); sgn2.rotation.y = -PI / 2; signs.push(sgn2);
    const gf = (name, w, x, y, z, ry) => { const m = K.graffiti(name, w); m.position.set(x, y, z); m.rotation.y = ry; signs.push(m); };
    gf('jackals', 3.2, 54.75, 1.9, -12, -PI / 2); gf('jackals', 3.4, 29, 2.6, 7.86, PI); gf('tag1', 3, 54.75, 1.4, 16, -PI / 2); gf('tag2', 2.6, -12, 1.5, -44.7, 0); gf('tag3', 2.4, 30, 1.3, 44.7, PI);
    gf('jackals', 2.6, -27, 2.0, -24.03, PI); gf('tag2', 2.2, 34.15, 1.5, 18, PI / 2); gf('tag1', 2.4, -40, 1.5, 44.7, PI); gf('jackals', 2.2, 54.92, 1.8, 14, PI / 2); gf('tag3', 2.6, 72.86, 1.6, -18, -PI / 2);
    // painted signs (a canvas this module owns): OFFICE, BEWARE! NO DOG, WORKSHOP — in the player's language
    { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 384; const c = cv.getContext('2d'), F = (px) => '900 ' + px + 'px "Secular One", "Rubik", "Arial Hebrew", system-ui, sans-serif';
      const panel = (y, h, bg, fg, text, px, edge) => { c.fillStyle = bg; c.fillRect(0, y, 512, h); if (edge) { c.strokeStyle = edge; c.lineWidth = 10; c.strokeRect(8, y + 8, 496, h - 16); } c.fillStyle = fg; c.font = F(px); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 256, y + h / 2 + 4, 470); for (let i = 0; i < 220; i++) { c.fillStyle = 'rgba(80,50,30,' + (Math.random() * 0.18) + ')'; c.fillRect(Math.random() * 512, y + Math.random() * h, 2 + Math.random() * 7, 1 + Math.random() * 3); } };
      panel(0, 128, '#e8e0cc', '#2a2220', tx('yd_office'), 74, '#2a2220'); panel(128, 128, '#e8c230', '#1a1410', tx('yd_noDog'), 58, '#1a1410'); panel(256, 128, '#2e5a3a', '#f0ead8', tx('yd_shed'), 70, '#f0ead8');
      const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4; const mat = new T.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0.05 }); own.push(tex, mat);
      const pl = (row, w, h, x, y, z, ry) => { const gg = new T.PlaneGeometry(w, h), u = gg.attributes.uv; const v0 = 1 - (row + 1) / 3, v1 = 1 - row / 3; u.setXY(0, 0, v1); u.setXY(1, 1, v1); u.setXY(2, 0, v0); u.setXY(3, 1, v0); own.push(gg); const m = new T.Mesh(gg, mat); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; signs.push(m); };
      const o = art.office; pl(0, 1.6, 0.4, o.x0 - 0.04, 2.75, o.cz, -PI / 2); pl(1, 1.0, 0.25, o.dog[0] - 0.63, 0.9, o.dog[1], -PI / 2); pl(1, 1.3, 0.33, 54.78, 1.9, -7.2, -PI / 2); pl(2, 3.2, 0.8, 20, 5.3, 7.85, PI); }
    for (const m of signs) scene.add(m);

    // the stacks and bales through the kit's scatter: a few variants per height so neighbours differ
    for (const s of art.stacks) { const n = s[2], v = (Math.abs(Math.round(s[0] * 7 + s[1] * 13)) % 3); if (!(q === 'high' || (q === 'med' && hyp(s[0], s[1] + 2) < 25))) { slabStack(G('paint'), s[0], s[1], n, s[3], v); continue; } scat.push({ name: 'carStack', x: s[0], y: 0, z: s[1], h: (s[3] ? PI / 2 : 0) + (v === 1 ? PI : 0), s: 1, opts: { n, seed: q === 'high' ? v : 0 } }); }
    // bales: one merged mesh of crushed-car cubes (paint)
    { const g = G('paint'), cols = ['#7a3a2a', '#3a4a6a', '#8a8a86', '#2a4a3a', '#6a5a3a', '#4a2a3a']; for (const b of art.bales) { g.push().tr(b[0], b[1], b[2]).ry(b[3]); g.col(cols[b[4]]).rm(0.7, 0.5).box(0, 0, 0, 1.38, 1.22, 1.38); g.col('#2a2826').rm(0.8, 0.4); for (let k = 0; k < 4; k++) g.box(0, 0.15 + k * 0.28, 0.7, 1.3, 0.05, 0.02); g.col('#9aa0a4').rm(0.3, 0.9).box(0.3, 0.5, 0.7, 0.25, 0.18, 0.02); g.pop(); }
    }
    /* ---- bake: merged static meshes, the instanced props, the space */
    const MAT = { paint: 'paint', wallA: K.material('corrugated', { color: '#bdb6aa' }), wallB: K.material('corrugated', { color: '#b0623a' }), wallC: K.material('rust'), shedW: K.material('corrugated', { color: '#8a958e' }), roof: K.material('corrugated', { color: '#77746e' }),
      conc: K.mat.concrete, pad: K.material('concrete', { color: '#aba79c', tile: 7 }), dirt: K.material('dirt', { tile: 9 }), road: K.material('dirt', { color: '#5a4636', tile: 7 }), asph: K.mat.asphaltOld, kerb: K.mat.kerb, chain: K.mat.chainlink, wash: K.mat.concreteWash, rust: K.mat.rust };
    const statics = [];
    for (const k in geos) { if (!geos[k].i.length) continue; const m = K.mesh(geos[k], MAT[k] || 'paint'); m.name = 'yd-' + k; if (k === 'dirt' || k === 'road' || k === 'pad' || k === 'asph' || k === 'wash' || k === 'kerb') { m.castShadow = false; } if (k === 'wash') m.userData.rlSkip = true; scene.add(m); statics.push(m); own.push(m.geometry); }
    const scatter = K.scatter(scat, scene);
    art.scatKeys = {}; for (const it of scat) { const k = it.name + '|' + JSON.stringify(it.opts); art.scatKeys[k] = (art.scatKeys[k] || 0) + 1; }
    // off high, only the props bigger than a man cast shadows (each caster is one more draw in the shadow pass)
    if (q !== 'high') scatter.children.forEach(im => { const a = im.geometry.attributes.position.array; let r = 0; for (let i = 0; i < a.length; i += 3) r = Math.max(r, a[i] * a[i] + a[i + 2] * a[i + 2], a[i + 1] * a[i + 1] * 0.5); if (r < 1.7 * 1.7) im.castShadow = false; });
    sp.done();
    return { scene, sp, own, scatter, art };
  }

  /* ================================================================ the moving parts: gates, the crane, the crate, Tooth, the technical, the van
     Every system keeps its state on Y and ticks on the game dt only. Positions are arena-local = world (the arena sits at the origin). */
  const crewActor = () => { try { const m = HGun.members().find(q => !q.ai); return m ? m.actor : null; } catch (e) { return null; } };
  const PSEUDO = { x: 0, y: 1.2, z: 0, team: 1, id: 'tooth', faction: 'jackal' }; // the technical's MG as a "by" for actor.hurt
  const freeGeo = g => { if (!g) return; try { g.dispose(); } catch (e) {} const K = kit(); if (K && K._geos) { const i = K._geos.indexOf(g); if (i >= 0) K._geos.splice(i, 1); } };

  /* ---- gates: the street gate (two swing leaves; the van knocks them flat), the north gate (sliding), the wash gate (chain-link) */
  function makeGates() {
    const T = Y.H.T, K = kit(), scene = Y.scene, corr = K.material('corrugated', { color: '#8a4a26' }), G = {};
    const leaf = (L, Hh, dir, chain) => { const grp = new T.Group(), gf = K.geo(), gc = K.geo();
      gf.col('#3a3c40').rm(0.5, 0.75); const zc = dir * L / 2; gf.box(0, 0.1, zc, 0.1, 0.1, L).box(0, Hh, zc, 0.1, 0.1, L).box(0, 0.1, dir * 0.05, 0.1, Hh, 0.1).box(0, 0.1, dir * (L - 0.05), 0.1, Hh, 0.1); gf.tube([[0, 0.2, dir * 0.1], [0, Hh, dir * (L - 0.1)]], 0.03, 4, {});
      if (chain) gc.quad([0, 0.15, dir > 0 ? 0 : -L], [0, 0.15, dir > 0 ? L : 0], [0, Hh, dir > 0 ? L : 0], [0, Hh, dir > 0 ? 0 : -L]); else gc.box(0, 0.15, zc, 0.05, Hh - 0.1, L - 0.1);
      const mf = K.mesh(gf, 'paint'), mc = K.mesh(gc, chain ? K.mat.chainlink : corr); grp.add(mf, mc); Y._dispose.push(mf.geometry, mc.geometry); scene.add(grp); return grp; };
    G.e1 = leaf(4.75, 3.3, 1); G.e1.position.set(54.85, 0, -4.8); G.e2 = leaf(4.75, 3.3, -1); G.e2.position.set(54.85, 0, 4.8);
    const sg = K.sign('salvage', 2.6, 0.65, {}); sg.position.set(0.08, 1.9, 2.4); sg.rotation.y = PI / 2; G.e1.add(sg);
    G.n = leaf(8.1, 3.4, 1); G.n.position.set(36, 0, -45.1); G.n.rotation.y = PI / 2; // along +x from x 36
    G.w = leaf(8, 2.6, 1, true); G.w.position.set(-55, 0, 33.5);
    G.st = { e: 'open', eK: 1, n: 'closed', nK: 0, w: 'closed', wK: 0, ram: 0 };
    Y.gates = G; gatesSet('e', true, true); return G;
  }
  function gatesSet(which, open, now) { const G = Y.gates; if (!G) return; G.st[which] = open ? 'open' : 'closed'; if (now) G.st[which + 'K'] = open ? 1 : 0;
    const tag = which === 'e' ? 'gate' : which === 'n' ? 'ngate' : 'wgate'; try { Y.sp.set(tag, !open); } catch (e) {} if (!now && which !== 'w') sfx('metalGroan', { x: which === 'e' ? 55 : 40, y: 1.5, z: which === 'e' ? 0 : -45, vol: 0.8 }); }
  function gatesRam() { const G = Y.gates; if (!G || G.st.ram) return; G.st.ram = 1e-3; G.st.e = 'rammed'; try { Y.sp.set('gate', false); } catch (e) {}
    sfx('carCrush', { x: 55, y: 1, z: 0, kind: 'drop', vol: 1 }, 'explSmall'); if (Y.fx) { Y.fx.burst('dust', 55, 0.6, 0, { n: 26, spread: 2.4, speed: 5, size: 1.2, life: 1.4 }); Y.fx.burst('sparks', 55, 1.4, -1, { n: 30, spread: 1.6, speed: 9 }); Y.fx.burst('debris', 55, 1.2, 0, { n: 14, speed: 7 }); } }
  function gatesTick(dt) { const G = Y.gates; if (!G) return; const s = G.st, mv = (k, want) => { s[k] += clamp(want - s[k], -dt * 0.7, dt * 0.7); };
    if (s.ram > 0) { s.ram = Math.min(1, s.ram + dt * 2.2); const k = s.ram, ease = 1 - (1 - k) * (1 - k); // knocked inward and flat
      G.e1.rotation.set(0, -ease * 1.95, 0); G.e1.rotateOnAxis(new Y.H.T.Vector3(0, 0, 1), ease * 1.48); G.e1.position.set(54.85 - ease * 2.2, ease * 0.05, -4.8 + ease * 0.6);
      G.e2.rotation.set(0, ease * 2.2, 0); G.e2.rotateOnAxis(new Y.H.T.Vector3(0, 0, 1), -ease * 1.5); G.e2.position.set(54.85 - ease * 3.1, ease * 0.05, 4.8 - ease * 0.4); }
    else { mv('eK', s.e === 'open' ? 1 : 0); G.e1.rotation.y = -s.eK * PI / 2 * 0.96; G.e2.rotation.y = s.eK * PI / 2 * 0.96; }
    mv('nK', s.n === 'open' ? 1 : 0); G.n.position.x = 36 - s.nK * 8.2; mv('wK', s.w === 'open' ? 1 : 0); G.w.rotation.y = -s.wK * PI / 2 * 0.9; }

  /* ---- the crane: a trolley on the girder, a cable, the magnet with a car; shoot the red box or use the cab and the car drops */
  function makeCrane() {
    const T = Y.H.T, K = kit(), c = PLAN.crane, scene = Y.scene, CR = { st: 'hover', x: -30, tx: -30, my: 6.6, ty: 6.6, car: null, carKind: 0, fall: null, left: 3, drops: 0, kills: 0, techHits: 0, wait: 0, dir: 1, rel: null, use: null, landed: [], park: null };
    const g = K.geo(); g.col('#d8a024').rm(0.55, 0.45).box(0, -0.75, 0, 2.2, 0.6, 2.4); g.col('#2a2c2e').rm(0.5, 0.8).box(0, -0.2, 0, 2.4, 0.2, 2.2); for (const sx of [-0.9, 0.9]) for (const sz of [-0.7, 0.7]) g.cyl(sx, -0.12, sz, 0.14, 0.14, 0.1, 8);
    g.col('#3a3c3e').cyl(0, -1.2, 0, 0.3, 0.3, 0.45, 10);
    CR.trolley = K.mesh(g, 'paint'); CR.trolley.position.set(CR.x, c.y - 0.25, c.z); scene.add(CR.trolley); Y._dispose.push(CR.trolley.geometry);
    const gcab = K.geo(); gcab.col('#1c1e20').rm(0.35, 0.9).box(0, 0, 0, 0.06, 1, 0.06); CR.cable = K.mesh(gcab, 'paint'); scene.add(CR.cable); Y._dispose.push(CR.cable.geometry);
    const gm = K.geo(); gm.col('#2e3032').rm(0.4, 0.8).cyl(0, 0, 0, 1.05, 1.05, 0.42, 16, { caps: 'bt' }); gm.col('#5a5e60').cyl(0, 0.42, 0, 0.3, 0.3, 0.3, 10); gm.col('#d8a024').rm(0.5, 0.4).box(0, 0.05, 0, 2.3, 0.08, 0.16);
    CR.magnet = K.mesh(gm, 'paint'); scene.add(CR.magnet); Y._dispose.push(CR.magnet.geometry);
    const gr = K.geo(); gr.col('#d02018').rm(0.4, 0.2, 0.6, 0).box(0, 0, 0, 0.42, 0.34, 0.34); gr.col('#f0e6d0').box(0, 0.08, 0.172, 0.3, 0.06, 0.01);
    CR.relBox = K.mesh(gr, 'paint'); CR.relBox.position.set(1.12, 0.05, 0); CR.magnet.add(CR.relBox); Y._dispose.push(CR.relBox.geometry);
    Y.crane = CR; craneLoad(true); return CR;
  }
  function craneLoad(now) { const CR = Y.crane, K = kit(); if (!CR || CR.left <= 0) return;
    CR.carKind = (CR.carKind + 1) % 3; const car = K.prop('wreck', { kind: CR.carKind, rust: 1 }); car.rotation.y = PI / 2; Y.scene.add(car); CR.car = car;
    if (now) { CR.st = 'hover'; CR.x = CR.tx = -30; CR.my = CR.ty = 6.6; } else { CR.st = 'fetch'; }
    craneArm(); }
  function craneArm() { const CR = Y.crane; if (!CR || !window.HGun || !HGun.active) return; if (CR.rel) { try { CR.rel.remove(); } catch (e) {} CR.rel = null; }
    CR.rel = HGun.target({ obj: CR.relBox, hp: 24, tag: 'craneRel', moving: true, hostile: false, solid: false, mat: 'metal', onDead: () => craneDrop('shot') });
    if (!CR.use) CR.use = HGun.use({ x: -4.0, y: 7, z: 16.3, r: 1.3, label: tx('yd_p_crane'), bot: false, can: () => !!(Y.crane && Y.crane.car && Y.crane.st === 'hover'), onUse: () => craneDrop('cab') }); }
  function craneDrop(how) { const CR = Y.crane; if (!CR || !CR.car || CR.fall) return; const y0 = CR.car.position.y; CR.fall = { car: CR.car, v: 0, y: y0, how }; CR.car = null; CR.left--; CR.drops++; CR.st = 'wait'; CR.wait = 3.5;
    if (CR.rel) { try { CR.rel.remove(); } catch (e) {} CR.rel = null; } sfx('craneMagnet', { x: CR.x, y: CR.my, z: PLAN.crane.z, kind: 'off' }, 'radioChirp'); Y.stats.crane = true; }
  function craneLand(f) { const CR = Y.crane, x = f.car.position.x, z = f.car.position.z, gy = f.gy; f.car.position.y = gy; f.car.rotation.z = (rnd() - 0.5) * 0.12; f.car.rotation.x = (rnd() - 0.5) * 0.08;
    sfx('carCrush', { x, y: gy, z, kind: 'drop', vol: 1 }, 'explBig'); if (Y.fx) { Y.fx.burst('dust', x, gy + 0.4, z, { n: 34, spread: 3.2, speed: 6, size: 1.6, life: 1.8 }); Y.fx.burst('debris', x, gy + 0.6, z, { n: 18, speed: 8 }); Y.fx.burst('sparks', x, gy + 0.4, z, { n: 24, speed: 9 }); }
    const by = crewActor(); let kills = 0;
    try { for (const a of HGun.actors()) { if (!a.alive) continue; if (Math.abs(a.x - x) < 2.9 && Math.abs(a.z - z) < 1.6 + 0.4 && a.y < gy + 3) { a.hurt(520, by || undefined); if (!a.alive) kills++; } } } catch (e) {}
    try { for (const m of HGun.members()) { if (m.down) continue; const d = hyp(m.x - x, m.z - z); if (d < 3.2) m.actor.hurt(d < 1.8 ? 60 : 25, Object.assign({}, PSEUDO, { x, y: gy + 2, z })); } } catch (e) {}
    const TK = Y.tech; if (TK && TK.on && hyp(TK.x - x, TK.z - z) < 3.6) { techDamage(720, 'crane'); CR.techHits++; ui.flash(tx('yd_craneTruck'), 1.8); say('gefen', 'yd_b9'); }
    CR.kills += kills; if (kills) ui.flash(tx('yd_craneHit', { n: kills }), 1.6);
    // the car stays: low cover (a late box). On the lap it is in the technical's way: he ploughs it aside
    const id = 'ccar' + CR.landed.length; Y.sp.box(x - 2.4, z - 1.0, x + 2.4, z + 1.0, { h: 1.2, cover: 'low', mat: 'metal', tag: id });
    CR.landed.push({ car: f.car, x, z, id, road: onRoad(x, z, 1.5), swept: false });
    if (CR.drops === 1 && Y.phase === 'fight') RUN2.push([['say', 'ido', 'yd_f8'], ['say', 'gefen', 'yd_f8b'], ['say', 'hadar', 'yd_f8c']]); }
  function craneTick(dt) { const CR = Y.crane; if (!CR) return; const c = PLAN.crane;
    if (CR.fall) { const f = CR.fall; if (f.gy === undefined) f.gy = Math.max(0, Y.sp.ground(f.car.position.x, f.car.position.z, f.car.position.y) || 0); f.v += 22 * dt; f.car.position.y -= f.v * dt; f.car.rotation.z += dt * 0.25; if (f.car.position.y <= f.gy) { CR.fall = null; craneLand(f); } }
    if (CR.st === 'wait') { CR.wait -= dt; if (CR.wait <= 0) { if (CR.left > 0) craneLoad(false); else CR.st = 'done'; } }
    if (CR.st === 'fetch') { CR.tx = -49; const atX = Math.abs(CR.x + 49) < 0.2; CR.ty = atX ? 3.4 : 6.6; if (atX && CR.my < 3.6) { CR.st = 'lift'; sfx('craneMagnet', { x: CR.x, y: 3, z: c.z, kind: 'grab' }); } }
    else if (CR.st === 'lift') { CR.ty = 6.6; if (CR.my > 6.4) { CR.st = 'hover'; craneArm(); } }
    else if (CR.st === 'hover') { CR.ty = 6.6; if (CR.park !== null && CR.park !== undefined) CR.tx = CR.park; else { if (CR.x > -8) CR.dir = -1; if (CR.x < -44) CR.dir = 1; CR.tx = CR.x + CR.dir * 3; } }
    const vx = CR.st === 'hover' && CR.park === null ? 1.3 : 3.2; CR.x += clamp(CR.tx - CR.x, -vx * dt, vx * dt); CR.my += clamp(CR.ty - CR.my, -1.6 * dt, 1.6 * dt);
    if (CR.st === 'done' || CR.st === 'wait') CR.ty = 7.4;
    CR.trolley.position.set(CR.x, c.y - 0.25, c.z); const top = c.y - 1.7, bot = CR.my + 0.72; CR.cable.position.set(CR.x, bot, c.z); CR.cable.scale.set(1, Math.max(0.1, top - bot), 1);
    const sw = Math.sin(Y.t * 0.9) * 0.03; CR.magnet.position.set(CR.x + sw, CR.my, c.z); CR.magnet.rotation.y = Math.sin(Y.t * 0.37) * 0.08;
    if (CR.car) { CR.car.position.set(CR.x + sw, CR.st === 'fetch' && Math.abs(CR.x + 49) > 0.3 ? 0.02 : CR.my - 1.38, c.z);
      if (CR.st === 'fetch' && Math.abs(CR.x + 49) > 0.3) CR.car.position.x = -49; }
    // a wreck on the lap: the technical ploughs it aside the first time he reaches it
    const TK = Y.tech; if (TK && TK.on && TK.state === 'lap') for (const L of CR.landed) { if (!L.road || L.swept) continue; if (hyp(TK.x - L.x, TK.z - L.z) < 4.2) { L.swept = true; L.sw = 0; techDamage(110, 'ram'); Y.sp.set(L.id, false); sfx('carCrush', { x: L.x, y: 0.5, z: L.z, kind: 'drop' }); if (Y.fx) Y.fx.burst('sparks', L.x, 0.8, L.z, { n: 30, speed: 10 });
        const nx = L.x < 0 ? -1 : 1; L.to = [L.x + (Math.abs(L.x) > 30 ? nx * 6.5 : 0), L.z + (Math.abs(L.x) > 30 ? 0 : (L.z < 0 ? -6.5 : 6.5))]; } }
    for (const L of CR.landed) if (L.swept && L.sw < 1) { L.sw = Math.min(1, L.sw + dt * 2.4); L.car.position.x = lerp(L.x, L.to[0], L.sw); L.car.position.z = lerp(L.z, L.to[1], L.sw); L.car.rotation.y = PI / 2 + L.sw * 0.9; L.car.rotation.z = Math.sin(L.sw * PI) * 0.5;
      if (L.sw >= 1) { const x = L.to[0], z = L.to[1]; Y.sp.box(x - 2.4, z - 2.4, x + 2.4, z + 2.4, { h: 1.2, cover: 'low', mat: 'metal', tag: L.id + 'b' }); } }
  }

  /* ---- the crate: a wooden case on the pallet with the lid on hinges; inside, the three new weapons */
  function makeCrate() {
    const T = Y.H.T, K = kit(), at = PLAN.points.crate, grp = new T.Group(), g = K.geo(), gl = K.geo(); grp.position.set(at[0], 0.15, at[2]);
    g.col('#6a5a3a').rm(0.85, 0).box(0, 0, 0, 1.84, 0.08, 0.92); for (const s of [-1, 1]) { g.box(0, 0.08, s * 0.43, 1.84, 0.54, 0.06); g.box(s * 0.89, 0.08, 0, 0.06, 0.54, 0.8); }
    g.col('#4e4228').box(0, 0.12, -0.47, 1.9, 0.06, 0.02).box(0, 0.5, -0.47, 1.9, 0.06, 0.02).box(0, 0.12, 0.47, 1.9, 0.06, 0.02).box(0, 0.5, 0.47, 1.9, 0.06, 0.02);
    g.col('#2a2a26').rm(0.6, 0).box(-0.4, 0.24, 0.462, 0.7, 0.16, 0.004).box(0.45, 0.24, 0.462, 0.3, 0.16, 0.004); g.col('#c8b070').rm(0.9, 0).box(0, 0.08, 0, 1.7, 0.04, 0.78); // straw
    gl.col('#6e5e3e').rm(0.85, 0).box(0, 0, 0.46, 1.88, 0.06, 0.92); gl.col('#4e4228').box(0, 0.06, 0.2, 1.88, 0.03, 0.08).box(0, 0.06, 0.72, 1.88, 0.03, 0.08); gl.col('#2a2a26').rm(0.6, 0).box(0, 0.062, 0.46, 0.9, 0.004, 0.3);
    const body = K.mesh(g, 'paint'), lid = new T.Group(), lm = K.mesh(gl, 'paint'); lid.add(lm); lid.position.set(0, 0.62, -0.46); grp.add(body, lid); Y._dispose.push(body.geometry, lm.geometry);
    const inside = new T.Group(); grp.add(inside); let i = 0;
    for (const w of ['SHOFAR', 'HAMSA', 'SABABA 40']) { let m = null; try { m = HGun.weaponModel(w); } catch (e) {} if (m) { m.position.set(0, 0.3, -0.24 + i * 0.25); m.rotation.set(0, PI / 2, PI / 2 * 0); m.scale.setScalar(0.95); inside.add(m); } i++; }
    Y.scene.add(grp); Y.crate = { grp, lid, inside, open: 0, want: 0, opened: false, by: null, use: null }; return Y.crate;
  }
  function crateTick(dt) { const C = Y.crate; if (!C) return; C.open += clamp(C.want - C.open, -dt * 1.4, dt * 1.4); C.lid.rotation.x = -C.open * 1.95; }
  function crateUse(on) { const C = Y.crate; if (!C) return; if (C.use) { try { C.use.remove(); } catch (e) {} C.use = null; } if (!on || C.opened) return;
    const at = PLAN.points.crate; C.use = HGun.use({ x: at[0] + 1.3, y: 0, z: at[2], r: 1.9, label: tx('yd_p_crate'), hold: 1.1, once: true, onUse: m => crateOpen(m && m.id) }); }
  function crateOpen(id) { const C = Y.crate; if (!C || C.opened) return; C.opened = true; C.want = 1; C.by = id || (crewActor() && crewActor().id) || 'hadar'; sfx('metalGroan', { x: 0, y: 0.6, z: -1, vol: 0.6 });
    if (C.use) { try { C.use.remove(); } catch (e) {} C.use = null; }
    try { HGun.give(C.by, 'SHOFAR', 4); } catch (e) {} applyCrateLoadouts(); ui.flash(tx('yd_unlock'), 2.6);
    if (Y.phase === 'boss') { Y._obj(); RUN2.push([['say', C.by === 'dolev' ? 'dolev' : C.by, 'yd_b5']]); } }
  function applyCrateLoadouts() { try { const L = HGun.LOADOUT; for (const m of HGun.members()) { const want = (L.crate && L.crate[m.id]) || null; if (!want) continue; if (L.start && L.start[m.id] && L.start[m.id].join('|') === want.join('|')) continue; // (story integration) the bench's picks stay const cur = m.actor.slots ? m.actor.slots.map(s => s.name) : []; const sh = cur.indexOf('SHOFAR') >= 0;
        if (want.join('|') !== cur.filter(n => n !== 'SHOFAR').join('|')) { HGun.setLoadout(m.id, want); if (sh) HGun.give(m.id, 'SHOFAR', 4); } }
      if (L.unlocked) for (const w of (L.crateWeapons || [])) if (L.unlocked.indexOf(w) < 0) L.unlocked.push(w); } catch (e) { console.warn('HYard loadouts', e); } }

  /* ---- Tooth (a cast rig of ours, never an HGun actor: he is not to be shot in the deal, and he drives the technical) */
  function makeTooth() { if (!window.HModels || !HModels.person) return null; let rig = null; try { rig = HModels.person('tooth', { seed: 1 }); } catch (e) { return null; }
    const p = PLAN.points.tooth; rig.group.position.set(p[0], 0, p[2]); rig.group.rotation.y = PI / 2; Y.scene.add(rig.group);
    Y.tooth = { rig, x: p[0], z: p[2], h: PI / 2, pose: 'crossed', k: 0.3, path: null, pi: 0, run: false, seat: false, hide: false }; return Y.tooth; }
  function toothGo(to, onDone) { const TO = Y.tooth; if (!TO) return; let p = null; try { p = Y.sp.path([TO.x, 0, TO.z], [to[0], 0, to[1]]); } catch (e) {} TO.path = p && p.length ? p.map(q => [q.x, q.z]) : [[to[0], to[1]]]; TO.path.push([to[0], to[1]]); TO.pi = 0; TO.run = true; TO.done = onDone || null; }
  function toothTick(dt) { const TO = Y.tooth; if (!TO || TO.seat) return; const rig = TO.rig;
    if (TO.run && TO.path) { const q = TO.path[TO.pi]; if (!q) { TO.run = false; if (TO.done) { const f = TO.done; TO.done = null; f(); } } else { const dx = q[0] - TO.x, dz = q[1] - TO.z, d = hyp(dx, dz), v = 5.6 * dt; if (d < v + 0.05) { TO.x = q[0]; TO.z = q[1]; TO.pi++; } else { TO.x += dx / d * v; TO.z += dz / d * v; TO.h = Math.atan2(dx, dz); } } }
    rig.group.position.set(TO.x, Y.sp.ground(TO.x, TO.z, 1) || 0, TO.z); rig.group.rotation.y = TO.h; rig.group.visible = !TO.hide;
    pose(rig, TO.run ? 'run' : TO.pose, 'idle', Y.t, TO.run ? 1 : TO.k); }

  /* ---- the technical: Tooth's pickup with a heavy MG on the bed, a gunner of ours, a lap of the yard
     HGun.target with hp 0 (it never dies inside HGun) and parts: the gunner, four tyres, the engine. Our own hp: body x1, engine x0.8,
     tyres x0.3 (a tyre at 0 = a flat), the gunner x0. Down when the engine dies, our hp runs out, or three tyres are flat. */
  const TECH_HP = 1600;
  function makeTech() { const T = Y.H.T, K = kit(); let rig = null; try { rig = K.vehicle('pickup', { color: '#2a2622', seed: 3, damage: 0.25 }); } catch (e) { return null; }
    rig.setLights(true); rig.group.visible = false; Y.scene.add(rig.group);
    const bx = new T.Mesh(new T.BoxGeometry(1.9, 1.15, 5.2), new T.MeshBasicMaterial()); bx.visible = false; bx.position.set(0, 1.12, 0); rig.body.add(bx); Y._dispose.push(bx.geometry, bx.material);
    const TK = Y.tech = { rig, box: bx, on: false, state: 'off', x: 40, z: -70, h: 0, s: 0, v: 0, hp: TECH_HP, flats: 0, flat: {}, engine: 1, eng0: 380, tgt: null, gunner: null, gunnerOn: false, gunT: 0, gunnerBack: 0, gunners: 0,
      fireT: 4, teleT: 0, burstT: 0, shotT: 0, yaw: 0, pitch: 0, mg: null, eng: null, wob: 0, path: null, pi: 0, wrecked: false, tilt: 0, enterK: 0, ouch: false, said: {} };
    techGunner(true); return TK; }
  // Tooth at the wheel (from the boss on; until then he is on foot)
  function toothSeat() { const TK = Y.tech, TO = Y.tooth; if (!TK || !TO || TO.seat) return; const r = TO.rig, s = TK.rig.seats.driver; TO.seat = true; TO.run = false; TO.hide = false; if (r.group.parent) r.group.parent.remove(r.group);
    r.group.position.set(s[0], s[1] - (r.seatHeight || 0.5), s[2]); r.group.rotation.set(0, 0, 0); TK.rig.body.add(r.group); r.group.visible = true; pose(r, 'drive', 'sit', 0, 1); }
  function techGunner(on) { const TK = Y.tech; if (!TK) return; const s = TK.rig.seats.gunner;
    if (on) { if (!TK.gunner) { try { TK.gunner = HModels.person('jackal', { seed: 5 + TK.gunners }); } catch (e) { TK.gunner = null; } if (TK.gunner) TK.rig.body.add(TK.gunner.group); }
      if (TK.gunner) { TK.gunner.group.position.set(s[0], s[1], s[2] - 0.15); TK.gunner.group.rotation.set(0, 0, 0); TK.gunner.group.visible = true; } TK.gunnerOn = true; TK.gunT = 0; TK.fireT = 2.5;
      if (TK.tgt) { const p = TK.tgt.parts.find(q => q.name === 'gunner'); if (p) { p.hp = p.hp0; p.dead = false; } } }
    else { TK.gunnerOn = false; TK.burstT = 0; TK.teleT = 0; mgOff(TK); } }
  function techArm() { const TK = Y.tech; if (!TK || !HGun.active) return; if (TK.tgt) { try { TK.tgt.remove(); } catch (e) {} } const P = TK.rig.parts;
    TK.tgt = HGun.target({ obj: TK.box, hp: 0, tag: 'tech', solid: true, moving: true, hostile: true, knock: true, mat: 'metal',
      parts: [{ name: 'gunner', obj: P.gunner, hp: 110, mul: 0 }, { name: 'tyreFL', obj: P.tyreFL, hp: 70 }, { name: 'tyreFR', obj: P.tyreFR, hp: 70 }, { name: 'tyreRL', obj: P.tyreRL, hp: 70 }, { name: 'tyreRR', obj: P.tyreRR, hp: 70 }, { name: 'engine', obj: P.engine, hp: TK.eng0, mul: 0.8 }],
      onHit: (part, dmg) => { if (!TK.on || TK.wrecked) return; const k = part === 'gunner' ? 0 : part.indexOf('tyre') === 0 ? 0.3 : part === 'engine' ? 0.8 : 1; if (k) techDamage(dmg * k, part); if (part === 'engine') TK.engine = Math.max(0, TK.engine - dmg / TK.eng0); if (dmg >= 120 && !TK.ouch) { TK.ouch = true; RUN2.push([['say', 'tooth', 'yd_b6']]); } },
      onDead: part => { if (!TK.on || TK.wrecked) return; if (part === 'gunner') { if (TK.gunner) { TK.fallG = { rig: TK.gunner, k: 0 }; TK.gunner = null; } techGunner(false); TK.gunnerBack = TK.gunners < 2 ? 9 : -1; TK.gunners++; ui.flash(tx('yd_gunnerDown'), 1.4); RUN2.push([['say', 'hadar', 'yd_b14'], ['say', 'yoav', 'yd_b16']]); }
        else if (part.indexOf('tyre') === 0) { TK.flat[part] = true; TK.flats++; ui.flash(tx('yd_tyre'), 1.0); const w = TK.rig.parts[part]; if (w) w.scale.set(1, 0.82, 0.82); if (TK.flats === 1) RUN2.push([['say', 'ido', 'yd_b7'], ['say', 'dolev', 'yd_b7b']]); if (TK.flats >= 3) techDown('tyres'); }
        else if (part === 'engine') { TK.engine = 0; ui.flash(tx('yd_engine'), 1.4); RUN2.push([['say', 'nehorai', 'yd_b8']]); techDown('engine'); } } }); }
  function techDamage(d, why) { const TK = Y.tech; if (!TK || !TK.on || TK.wrecked) return; TK.hp -= d; if (TK.hp <= 0) { TK.hp = 0; techDown(why || 'hp'); } }
  function techDown(why) { const TK = Y.tech; if (!TK || TK.wrecked) return; TK.wrecked = true; TK.downWhy = why; TK.state = 'stall'; techGunner(false); if (TK.gunner) { TK.fallG = { rig: TK.gunner, k: 0 }; TK.gunner = null; }
    if (TK.tgt) { TK.tgt.hostile = false; } sfx('explSmall', { x: TK.x, y: 1, z: TK.z }); if (Y.fx) { Y.fx.burst('smoke', TK.x, 1.6, TK.z, { n: 20, speed: 2 }); Y.fx.burst('sparks', TK.x, 1.0, TK.z, { n: 24, speed: 8 }); } Y._techDown = 1e-3; }
  // the lap: s grows clockwise; the truck slows into the corners, a flat tyre makes it wander
  function techTick(dt) { const TK = Y.tech; if (!TK) return; const rig = TK.rig, T = Y.H.T;
    if (TK.fallG) { const f = TK.fallG; f.k = Math.min(1, f.k + dt * 1.4); pose(f.rig, 'dieBack', 'idle', Y.t, f.k); f.rig.group.position.x = Math.sin(f.k * PI * 0.5) * 1.6; f.rig.group.position.y = TK.rig.seats.gunner[1] * (1 - f.k * f.k) - f.k * 0.1; if (f.k >= 1) { f.t = (f.t || 0) + dt; if (f.t > 4) { f.rig.group.visible = false; TK.fallG = null; } } }
    if (!TK.on) return;
    if (TK.state === 'enter') { // in through the north gate, south along x = 40 onto the lap
      TK.z += TK.v * dt; TK.v = Math.min(11, TK.v + dt * 6); TK.x = 40; TK.h = 0; if (TK.z >= -21) { TK.state = 'lap'; TK.s = RLEN - (RING.hz - RING.r); } }
    else if (TK.state === 'lap') { const P = _tp; ringAt(TK.s + 7, P); const corner = P.corner, flatK = 1 - 0.16 * TK.flats, engK = 0.55 + 0.45 * Math.max(0.15, TK.engine), want = (corner ? 6.6 : 10.5) * flatK * engK * (Y.T.fast ? 1 : 1);
      TK.v += clamp(want - TK.v, -dt * 7, dt * 3.4); TK.s = (TK.s + TK.v * dt) % RLEN; ringAt(TK.s, P); TK.wob += dt * (2.2 + TK.v * 0.2);
      const off = TK.flats ? Math.sin(TK.wob) * 0.35 * TK.flats : 0, ch = Math.cos(P.h), sh = Math.sin(P.h); TK.x = P.x + ch * off; TK.z = P.z - sh * off; TK.h = P.h + (TK.flats ? Math.sin(TK.wob * 1.3) * 0.05 * TK.flats : 0); rig.setSteer(corner ? -0.55 : 0); }
    else if (TK.state === 'stall') { TK.v = Math.max(0, TK.v - dt * 7); if (TK.v > 0) { const P = _tp; TK.s = (TK.s + TK.v * dt) % RLEN; ringAt(TK.s, P); TK.x = P.x; TK.z = P.z; TK.h = P.h; } rig.setBrake(TK.v > 0.1); rig.setSteer(0); }
    else if (TK.state === 'drive' && TK.path) { const q = TK.path[TK.pi]; if (!q) { TK.v = 0; } else { const dx = q[0] - TK.x, dz = q[2] - TK.z, d = hyp(dx, dz), v = TK.v * dt; TK.v = Math.min(TK.vmax || 9, TK.v + dt * 4); if (d < v + 0.1) { TK.x = q[0]; TK.z = q[2]; TK.y = q[1]; TK.pi++; } else { TK.x += dx / d * v; TK.z += dz / d * v; TK.y = lerp(TK.y || 0, q[1], clamp(v / Math.max(d, 0.01), 0, 1)); TK.h = TK.h + wrapA(Math.atan2(dx, dz) - TK.h) * clamp(dt * 5, 0, 1); } } }
    const gy = TK.state === 'drive' ? (TK.y || 0) : 0; rig.group.position.set(TK.x, gy, TK.z); rig.group.rotation.set(TK.state === 'drive' && TK.pitchK ? TK.pitchK : 0, TK.h, 0);
    const spin = TK.v * dt / (rig.dims.wheelRadius || 0.4); for (const w of rig.wheels) w.spin.rotation.x += spin; rig.body.rotation.z = TK.flats ? Math.sin(TK.wob * 2) * 0.02 : 0;
    if (TK.wrecked) TK.burnT = (TK.burnT || 0) + dt; else TK.burnT = 0;
    // down: it burns for a few seconds, then only smokes (the crew drive it out of here)
    if (TK.wrecked && (TK.burnT > 6 || Y.phase === 'exit')) { TK.smT = (TK.smT || 0) - dt; if (TK.smT <= 0 && Y.fx && rig.parts.engine) { TK.smT = 0.22; if (!_tv) { _tv = new Y.H.T.Vector3(); _tm = new Y.H.T.Vector3(); } const p = rig.parts.engine.getWorldPosition(_tv); Y.fx.burst('smoke', p.x, p.y + 0.6, p.z, { n: 2 }); } }
    else if (TK.engine < 0.55 || TK.wrecked) rig.burn(Y.fx, dt, TK.wrecked ? 1 : 0.6 - TK.engine); rig.setDamage(clamp(0.25 + (1 - TK.hp / TECH_HP) * 0.75, 0, 1));
    if (!_tv) { _tv = new T.Vector3(); _tm = new T.Vector3(); }
    for (const k in TK.flat) if (TK.flat[k] && TK.v > 2 && Y.fx && rnd() < dt * 14) { const p = TK.rig.parts[k].getWorldPosition(_tv); Y.fx.burst('sparks', p.x, 0.15, p.z, { n: 3, speed: 5 }); }
    if (TK.eng) { if (TK.wrecked && TK.v < 0.3 && TK.state !== 'drive') { try { TK.eng.stop(0.8); } catch (e) {} TK.eng = null; } else try { TK.eng.set({ x: TK.x, y: 1, z: TK.z, rate: clamp(0.25 + TK.v / 14, 0, 1), load: TK.state === 'drive' || TK.v > 6 ? 0.8 : 0.4 }); } catch (e) {} }
    // the gunner: turns the gun toward the player (or the nearest of the crew he can see), telegraphs, then a burst
    if (TK.gunnerBack > 0 && !TK.wrecked) { TK.gunnerBack -= dt; if (TK.gunnerBack <= 0) { techGunner(true); RUN2.push([['say', 'tooth', 'yd_b15']]); } }
    if (TK.gunnerOn && !TK.wrecked && TK.gunner) techGun(dt); else mgOff(TK);
  }
  const _tp = { x: 0, z: 0, h: 0 }; let _tv = null, _tm = null;
  function mgOff(TK) { if (TK.mg) { try { TK.mg.stop(0.06); } catch (e) {} TK.mg = null; } }
  function techGun(dt) { const TK = Y.tech, rig = TK.rig, T = Y.H.T; if (!_tv) { _tv = new T.Vector3(); _tm = new T.Vector3(); }
    let tg = null, best = 1e9; try { for (const m of HGun.members()) { if (m.down || m.away) continue; const d = hyp(m.x - TK.x, m.z - TK.z) * (m.ai ? 1.35 : 1); if (d < best && d < 70) { best = d; tg = m; } } } catch (e) {}
    const mz = rig.muzzle ? rig.muzzle.getWorldPosition(_tm) : _tm.set(TK.x, 2.2, TK.z);
    let wy = TK.yaw, wp = 0; if (tg) { const dx = tg.x - mz.x, dz = tg.z - mz.z, dy = tg.y + 1.2 - mz.y; wy = wrapA(Math.atan2(dx, dz) - TK.h); wp = -Math.atan2(dy, hyp(dx, dz)); }
    TK.yaw += clamp(wrapA(wy - TK.yaw), -dt * 1.7, dt * 1.7); TK.pitch += clamp(wp - TK.pitch, -dt * 1.5, dt * 1.5); TK.yaw = clamp(TK.yaw, -2.6, 2.6);
    if (rig.gun) { rig.gun.yaw.rotation.y = TK.yaw; rig.gun.pitch.rotation.x = clamp(TK.pitch, -0.5, 0.35); } if (TK.gunner) { TK.gunner.group.rotation.y = TK.yaw; TK.gunner.aimPitch = -TK.pitch; pose(TK.gunner, 'gunner', 'idle', Y.t, TK.burstT > 0 ? 0.6 + Math.sin(Y.t * 60) * 0.4 : 0); }
    const aimed = tg && Math.abs(wrapA(wy - TK.yaw)) < 0.2;
    if (TK.burstT > 0) { TK.burstT -= dt; TK.shotT -= dt; if (!TK.mg) TK.mg = loopH('gunAuto', { kind: 'mounted', rate: 0.62, x: mz.x, y: mz.y, z: mz.z }); else try { if (TK.mg.set({ x: mz.x, y: mz.y, z: mz.z, rate: 0.62 }) === false) TK.mg = null; } catch (e) {}
      while (TK.shotT <= 0 && TK.burstT > 0) { TK.shotT += 0.125; techShot(tg, mz); } }
    else if (TK.teleT > 0) { TK.teleT -= dt; if (TK.teleT <= 0) { TK.burstT = 1.6; TK.shotT = 0; } mgOff(TK); }
    else { mgOff(TK); TK.fireT -= dt; if (TK.fireT <= 0 && aimed && best < 62) { TK.teleT = 0.7; TK.fireT = rr(4.2, 6.2); sfx('radioChirp', { x: mz.x, y: mz.y, z: mz.z, vol: 0.5 }); if (Y.fx) Y.fx.flash(mz.x, mz.y, mz.z, { color: 0xffc080, power: 0.4, life: 0.25 }); } }
  }
  function techShot(tg, mz) { const TK = Y.tech; if (!tg) return; const a = tg.actor, d = hyp(a.x - mz.x, a.z - mz.z), acc = clamp(0.5 - d / 140, 0.14, 0.46) * (HGun.diff ? HGun.diff.acc || 1 : 1) * (Y.H && Y.H.touch ? 0.78 : 1);
    const sp2 = (1 - acc) * 1.6, ty = a.y + (a.crouch ? 0.8 : 1.2), tx2 = a.x + (rnd() - 0.5) * sp2, tz = a.z + (rnd() - 0.5) * sp2, ty2 = ty + (rnd() - 0.5) * sp2 * 0.6;
    let hit = null; try { hit = Y.sp.ray([mz.x, mz.y, mz.z], [tx2 + (tx2 - mz.x) * 0.2, ty2 + (ty2 - mz.y) * 0.2, tz + (tz - mz.z) * 0.2], { mode: 'shot', actors: true, ignore: TK.tgt }); } catch (e) { hit = null; }
    let ex = tx2, ey = ty2, ez = tz; if (hit) { ex = hit.x; ey = hit.y; ez = hit.z; }
    if (hit && hit.actor && hit.actor.team === 0) { PSEUDO.x = mz.x; PSEUDO.y = mz.y; PSEUDO.z = mz.z; try { hit.actor.hurt(9 * (HGun.diff ? HGun.diff.dmg || 1 : 1), PSEUDO); } catch (e) {} }
    else if (hit && Y.fx) Y.fx.impact(hit.mat || 'metal', ex, ey, ez, hit.nx || 0, hit.ny || 1, hit.nz || 0, 1);
    if (Y.fx) { if ((TK.shots = (TK.shots || 0) + 1) % 2 === 0) Y.fx.tracer(mz.x, mz.y, mz.z, ex, ey, ez, { color: 0xffb070, speed: 300, width: 0.05 }); Y.fx.flash(mz.x, mz.y, mz.z, { color: 0xffc080, power: 0.9, life: 0.05 }); }
    if (!TK.mg) sfx('gunRifle', { x: mz.x, y: mz.y, z: mz.z, vol: 0.7 }); }
  function techStart() { const TK = Y.tech; if (!TK) return; toothSeat(); TK.on = true; TK.state = 'enter'; TK.x = 40; TK.z = -62; TK.v = 8; TK.h = 0; TK.rig.group.visible = true; gatesSet('n', true); techArm();
    if (!TK.eng) TK.eng = loopH('carEngine', { kind: 'pickup', x: TK.x, y: 1, z: TK.z }); }
  function techStop() { const TK = Y.tech; if (!TK) return; for (const k of ['mg', 'eng']) if (TK[k]) { try { TK[k].stop(0.2); } catch (e) {} TK[k] = null; } }

  /* ---- the van: down the street, right through the gate, Nehorai and Dolev out of it */
  const VAN_L0 = 61, VAN_L1 = 9 * PI / 2, VAN_L2 = 6.2, VAN_LEN = VAN_L0 + VAN_L1 + VAN_L2;
  function vanAt(s, o) { if (s <= VAN_L0) { o.x = 64; o.z = -70 + s; o.h = 0; } else if (s <= VAN_L0 + VAN_L1) { const a = (s - VAN_L0) / 9; o.x = 55 + 9 * Math.cos(a); o.z = -9 + 9 * Math.sin(a); o.h = Math.atan2(-Math.sin(a), Math.cos(a)); } else { o.x = 55 - (s - VAN_L0 - VAN_L1); o.z = 0; o.h = -PI / 2; } return o; }
  function makeVan() { const T = Y.H.T, K = kit(); let rig = null; try { rig = K.vehicle('van', { color: '#d8d0bc', seed: 2, lights: true }); } catch (e) { return null; } rig.group.visible = false; Y.scene.add(rig.group);
    const bx = new T.Mesh(new T.BoxGeometry(1.95, 1.7, 5.0), new T.MeshBasicMaterial()); bx.visible = false; bx.position.set(0, 1.25, 0); rig.body.add(bx); Y._dispose.push(bx.geometry, bx.material);
    Y.van = { rig, box: bx, on: false, s: 0, v: 0, x: 64, z: -70, h: 0, done: false, tgt: null, eng: null, rammed: false }; return Y.van; }
  function vanStart() { const VN = Y.van; if (!VN || VN.on) return; VN.on = true; VN.s = 0; VN.v = 15; VN.rig.group.visible = true; VN.eng = loopH('carEngine', { kind: 'van', x: 64, y: 1, z: -70 });
    try { VN.tgt = HGun.target({ obj: VN.box, hp: 0, tag: 'van', solid: true, moving: true, hostile: false, knock: 'enemy', mat: 'metal' }); } catch (e) {} }
  function vanTick(dt) { const VN = Y.van; if (!VN || !VN.on || VN.done) return; const o = _vo;
    const left = VAN_LEN - VN.s; VN.v = Math.min(VN.s < VAN_L0 - 4 ? 16 : 12, Math.sqrt(2 * 11 * Math.max(0, left)) + 0.2); VN.s = Math.min(VAN_LEN, VN.s + VN.v * dt); vanAt(VN.s, o); VN.x = o.x; VN.z = o.z; VN.h = o.h;
    VN.rig.group.position.set(o.x, 0, o.z); VN.rig.group.rotation.y = o.h; VN.rig.setSteer(VN.s > VAN_L0 && VN.s < VAN_L0 + VAN_L1 ? 0.7 : 0); VN.rig.setBrake(left < 8);
    for (const w of VN.rig.wheels) w.spin.rotation.x += VN.v * dt / (VN.rig.dims.wheelRadius || 0.36);
    if (!VN.rammed && VN.x < 57.6 && VN.s > VAN_L0) { VN.rammed = true; gatesRam(); VN.rig.setDamage(0.5); Y._shake = 0.5; }
    if (VN.eng) try { VN.eng.set({ x: o.x, y: 1, z: o.z, rate: clamp(0.3 + VN.v / 18, 0, 1), load: left < 8 ? 0.1 : 0.9 }); } catch (e) {}
    if (VN.s >= VAN_LEN - 0.01) { VN.done = true; VN.v = 0; VN.rig.setBrake(false); if (VN.eng) { try { VN.eng.stop(1.2); } catch (e) {} VN.eng = null; } if (Y._onVan) { const f = Y._onVan; Y._onVan = null; f(); } } }
  const _vo = { x: 0, z: 0, h: 0 };

  /* ---- a second runner for barks that may overlap the main script (crane, boss parts): one line at a time, queued */
  const RUN2 = { q: [], r: new Runner(), push(list) { if (this.q.length < 4) this.q.push(list); }, tick(dt) { if (!this.r.busy && this.q.length && !RUN.busy) this.r.run(this.q.shift()); this.r.tick(dt); }, stop() { this.q = []; this.r.stop(); } };

  /* ================================================================ the script: phases arrive -> deal -> fight (3 waves) -> boss -> crate -> exit */
  const PHASES = ['arrive', 'deal', 'fight', 'boss', 'crate', 'exit'];
  const START = [[61.6, -1.9], [62.3, 0.2], [61.7, 2.3], [63.5, 1.1], [64.2, -0.9], [64.6, 2.6]];
  const MARKS = [[2.7, -2.9], [3.6, -0.7], [2.6, 1.5], [4.8, 2.4], [5.6, -2.2], [6.0, 0.6]];
  const FROM_ALL = [[-12, -36], [8, -36], [-46, -14], [-46, 22], [24, 36], [-14, 36]], FROM_N = [[-12, -36], [8, -36], [26, -36]], FROM_W = [[-46, -14], [-46, 22], [-14, 36]];
  const CAM = {
    est: { pos: [80, 17, 31], look: [28, 1, -4], fov: 50, ease: 0 }, gate: { pos: [67.5, 2.1, -8.5], look: [55, 6, 0], fov: 42, ease: 2.6 }, // the arch sign sits under the title card (look-12)
    wide: { pos: [9.8, 2.7, 7.2], look: [-1.5, 1.3, -1.5], fov: 46, ease: 0.6 }, tooth: { pos: [0.4, 1.78, 0.6], look: [-2.4, 1.85, -1.1], fov: 40, ease: 0.5 },
    crew: { pos: [-1.1, 1.7, -2.8], look: [3.6, 1.5, 0.2], fov: 42, ease: 0.5 }, gefen: { pos: [2.1, 1.72, 4.5], look: [4.8, 1.6, 2.4], fov: 38, ease: 0.5 },
    yard: { pos: [6.5, 5.6, 10.5], look: [-6, 1.6, -8], fov: 55, ease: 0.8 }, low: { pos: [-0.3, 0.85, 0.5], look: [-2.4, 2.0, -1.0], fov: 38, ease: 0.4 },
    crane: { pos: [-14, 3.2, 4], look: [-30, 6, 14], fov: 50 }, shed: { pos: [8, 2.4, 2], look: [22, 2, 16], fov: 50 }, tower: { pos: [-18, 2.2, -4], look: [-32, 5, -16], fov: 48 },
    over: { pos: [62, 34, 50], look: [0, 0, 0], fov: 55 }, wash: { pos: [-70, -5.5, 92], look: [-58, -1.5, 42], fov: 55 }, street: { pos: [70, 2, 20], look: [55, 3, 0], fov: 55 },
    office: { pos: [36, 2.2, -4], look: [48, 1.6, -12], fov: 50 }, clearing: { pos: [10.5, 5, -11.5], look: [0, 0.6, -1], fov: 48 },
  };
  Y.stats = { crane: false };

  /* ---- the objective box */
  Y._obj = function () { if (!HGun.active) return; const ph = Y.phase, L = [];
    if (ph === 'arrive') HGun.objective({ title: tx('yd_o_title'), lines: [{ t: tx('yd_o_walk'), cur: true }, { t: tx('yd_o_peace') }], at: [3.4, 0, -0.6], r: 3 });
    else if (ph === 'deal') HGun.objective({ title: tx('yd_o_title'), lines: [{ t: tx('yd_o_deal'), cur: true }], at: null });
    else if (ph === 'fight') { const n = Y._wave; L.push({ t: tx('yd_o_w' + n), cur: true }); const c = HGun.count('w' + n); if (c > 0) L.push({ t: tx('yd_o_left', { n: c }) });
      if (n === 2 && Y._sniper && Y._sniper.alive) L.push({ t: tx('yd_o_sniper') }); if (n >= 2 && Y.crane && Y.crane.left > 0) L.push({ t: tx('yd_o_crane') }); if (n === 3 && Y.van && !Y.van.done) L.push({ t: tx('yd_o_van') });
      HGun.objective({ title: tx('yd_o_title'), lines: L, at: null }); }
    else if (ph === 'boss') { L.push({ t: tx('yd_o_boss1'), cur: true }); L.push({ t: tx(Y.crate && Y.crate.opened ? 'yd_o_boss2d' : 'yd_o_boss2'), done: !!(Y.crate && Y.crate.opened) }); const c = HGun.count('boss'); if (c > 0) L.push({ t: tx('yd_o_rest', { n: c }) });
      HGun.objective({ title: tx('yd_o_boss'), lines: L, at: null }); }
    else if (ph === 'crate') HGun.objective({ title: tx('yd_o_title'), lines: [{ t: tx('yd_o_crate'), cur: !(Y.crate && Y.crate.opened), done: !!(Y.crate && Y.crate.opened) }], at: Y.crate && Y.crate.opened ? null : [1.4, 0, -1], r: 1.6 });
    else if (ph === 'exit') { const d = Y._door || [40, 0, 0]; HGun.objective({ title: tx('yd_o_title'), lines: [{ t: tx('yd_o_exit'), cur: true }, { t: tx('yd_o_exit2') }], at: d, r: 1.6 }); }
    Y._objK = ph + Y._wave + HGun.count() + (Y.crate && Y.crate.opened ? 1 : 0) + (Y.van && Y.van.done ? 1 : 0) + (Y._sniper && Y._sniper.alive ? 1 : 0); };

  /* ---- entering a phase (fresh or as a retry from the snapshot) */
  function enter(ph, how) { // how: 'fresh' | 'retry' | 'jump'
    Y.phase = ph; HGun.goto(ph); Y._pt = 0; if (how !== 'retry') { RUN.stop(); RUN2.stop(); try { HGun.ease(1); HGun.hint(null); } catch (e) {} } ui.boss(false); ui.skip(false);
    const F = ENTER[ph]; if (F) F(how); try { Y._obj(); } catch (e) {} }
  const music = (name, k) => { try { if (window.HAudio) { if (name && HAudio.music) HAudio.music(name); if (HAudio.musicIntensity && k !== undefined) HAudio.musicIntensity(k); } } catch (e) {} };
  const membersIds = () => HGun.members().map(m => m.id);
  const snap = () => { try { Y._snap = HGun.snapshot(); } catch (e) {} };

  const ENTER = {
    arrive(how) {
      gatesSet('e', true, true); HGun.peace(true); placeCrew(START, -PI / 2); spawnGuards();
      if (how === 'retry') return; snap();
      HGun.freeze(true); ui.film(true); ui.card(true, tx('yd_title'), tx('yd_sub')); music('la_deal', 0);
      Y._zone = HGun.zone({ x: 3.4, z: -0.6, r: 5.2 }, () => { if (Y.phase === 'arrive') enter('deal', 'fresh'); }, { once: true });
      RUN.run([['cam', CAM.est], ['wait', 2.6], ['cam', CAM.gate], ['wait', 2.4], ['fn', () => { ui.card(false); ui.film(false); HGun.freeze(false); HGun.cam(null); }],
        ['say', 'ido', 'yd_a1'], ['say', 'hadar', 'yd_a2'], ['say', 'gefen', 'yd_a3'], ['wait', 1.2], ['say', 'yoav', 'yd_a4'], ['radio', 'sunny', 'yd_a5'],
        ['until', () => nearDog()], ['say', 'ido', 'yd_a6'], ['say', 'gefen', 'yd_a7'], ['wait', 1.5], ['radio', 'dolev', 'yd_a8'], ['radio', 'nehorai', 'yd_a9']]); },
    deal(how) {
      HGun.peace(true); HGun.freeze(true); ui.film(true); if (Y._zone) { try { Y._zone.remove(); } catch (e) {} Y._zone = null; }
      HGun.fade(0.35, 1); placeCrew(MARKS, -PI / 2); const TO = Y.tooth; if (TO) { TO.x = PLAN.points.tooth[0]; TO.z = PLAN.points.tooth[2]; TO.h = PI / 2; TO.pose = 'crossed'; TO.hide = false; TO.run = false; }
      for (const id of membersIds()) try { HGun.hold(id, null); } catch (e) {}
      if (Y._seen || (Y.o && Y.o.seen)) ui.skip(true, () => { RUN.stop(); dealBreak(); });
      const c1 = v => Y._choices.push(v) && RUN.list.splice(RUN.i, 0, ...({ a: [['say', 'yoav', 'yd_d3a'], ['cam', CAM.tooth], ['say', 'tooth', 'yd_d3a2']], b: [['say', 'hadar', 'yd_d3b'], ['cam', CAM.tooth], ['say', 'tooth', 'yd_d3b2']], c: [['say', 'ido', 'yd_d3c'], ['cam', CAM.tooth], ['say', 'tooth', 'yd_d3c2']] }[v] || []));
      const c2 = v => Y._choices.push(v) && RUN.list.splice(RUN.i, 0, ...({ a: [['say', 'gefen', 'yd_d15a'], ['cam', CAM.tooth], ['say', 'tooth', 'yd_d15a2']], b: [['say', 'yoav', 'yd_d15b'], ['cam', CAM.tooth], ['say', 'tooth', 'yd_d15b2']], c: [['say', 'ido', 'yd_d15c'], ['cam', CAM.tooth], ['say', 'tooth', 'yd_d15c2']] }[v] || []));
      Y._dealStage = 0;
      RUN.run([['cam', CAM.wide], ['wait', 0.6], ['cam', CAM.tooth], ['say', 'tooth', 'yd_d1'], ['cam', CAM.crew], ['say', 'ido', 'yd_d1b'], ['cam', CAM.tooth], ['say', 'tooth', 'yd_d1c'], ['say', 'tooth', 'yd_d2'],
        ['cam', CAM.crew], ['choice', 'yd_c_pick', [['yoav', 'yd_c1a', 'a'], ['hadar', 'yd_c1b', 'b'], ['ido', 'yd_c1c', 'c']], c1],
        ['cam', CAM.crew], ['say', 'yoav', 'yd_d4'], ['fn', () => { if (Y.crate) Y.crate.want = 0.55; }], ['cam', CAM.wide], ['say', 'tooth', 'yd_d5'], ['cam', CAM.crew], ['say', 'hadar', 'yd_d6'], ['say', 'ido', 'yd_d7'], ['cam', CAM.tooth], ['say', 'tooth', 'yd_d7b'],
        ['cam', CAM.gefen], ['say', 'gefen', 'yd_d8a'], ['fn', () => { if (Y.crate) Y.crate.want = 0; }], ['cam', CAM.tooth], ['say', 'tooth', 'yd_d8'], ['say', 'tooth', 'yd_d9'], ['cam', CAM.yard], ['say', 'tooth', 'yd_d10'], ['cam', CAM.gefen], ['say', 'gefen', 'yd_d11'],
        ['cam', CAM.tooth], ['say', 'tooth', 'yd_d12'], ['cam', CAM.crew], ['say', 'ido', 'yd_d12b'], ['say', 'yoav', 'yd_d13'], ['cam', CAM.gefen], ['say', 'gefen', 'yd_d14'],
        ['cam', CAM.crew], ['choice', 'yd_c_pick2', [['gefen', 'yd_c2a', 'a'], ['yoav', 'yd_c2b', 'b'], ['ido', 'yd_c2c', 'c']], c2],
        ['cam', CAM.tooth], ['say', 'tooth', 'yd_d16'], ['cam', CAM.gefen], ['say', 'gefen', 'yd_d17'], ['cam', CAM.low], ['fn', () => { if (Y.tooth) { Y.tooth.pose = 'idle'; } }], ['say', 'tooth', 'yd_d18', { dur: 1.6 }],
        ['fn', () => dealBreak()]]); },
    fight(how) {
      if (how !== 'retry') { Y._wave = Y._wave || 1; waveStart(Y._wave, how); }
      else { if (Y._wave === 1) HGun.alert('w1'); HGun.peace(false); } },
    boss(how) {
      HGun.peace(false); gatesSet('e', !!(Y.gates && Y.gates.st.ram), true); techReset(); crateUse(true); if (Y.crane) Y.crane.park = -40;
      if (how === 'jump') { vanArrived(true); }
      if (how !== 'retry') { ui.wave(tx('yd_bossB'), tx('yd_bossSub'), 3); music('la_fight', 3); HGun.pickup('ammo', -4, 0, -4.6); HGun.pickup('health', 6.2, 0, 3.8); HGun.pickup('frag', 2.4, 0, -7.4); Y._adds = false; }
      techStart(); snap();
      if (how !== 'retry') RUN.run([['say', 'tooth', 'yd_b1'], ['say', 'dolev', 'yd_b2'], ['say', 'yoav', 'yd_b3'], ['wait', 2], ['say', 'hadar', 'yd_b4']]); },
    crate(how) {
      ui.boss(false); music('la_deal', 1); if (Y.crane) Y.crane.park = null; HGun.peace(false); if (how === 'jump') vanArrived(true);
      if (Y.crate && Y.crate.opened) crateLines(); else { crateUse(true); RUN.run([['say', 'hadar', 'yd_b4']]); } },
    exit(how) {
      if (Y.crate && !Y.crate.opened) crateOpen(null); if (how === 'jump') vanArrived(true);
      const TK = Y.tech; if (TK && !TK.wrecked) { TK.on = true; TK.wrecked = true; TK.state = 'stall'; TK.v = 0; TK.rig.group.visible = true; }
      if (TK) { const d = [TK.x - Math.sin(TK.h) * 4.3, 0, TK.z - Math.cos(TK.h) * 4.3]; Y._door = d; // at the tailgate: clear of the truck's (axis-aligned) collision box at any heading
        if (Y._truckUse) { try { Y._truckUse.remove(); } catch (e) {} } Y._truckUse = HGun.use({ x: d[0], z: d[2], r: 2.4, label: tx('yd_p_truck'), once: true, onUse: () => exitGo() }); }
      RUN.run([['radio', 'sunny', 'yd_x1'], ['fn', () => Y._obj()]]); },
  };

  function placeCrew(P, h) { const ms = HGun.members(); ms.forEach((m, i) => { const p = P[i % P.length]; try { HGun.teleport(m.id, p[0], p[1], Y.sp.ground(p[0], p[1], 1) || 0, h); } catch (e) {} }); }
  function nearDog() { const o = Y.art.office; try { return HGun.members().some(m => hyp(m.x - o.dog[0], m.z - o.dog[1]) < 9 || m.x < 30); } catch (e) { return true; } }
  const GUARDS = [{ kind: 'jackal', ai: 'cover', x: -7.2, z: -10.2, h: 0.6 }, { kind: 'jackal', ai: 'guard', x: -12.4, z: 2.2, h: 1.4 }, { kind: 'jackal', ai: 'cover', x: 9.0, z: -8.4, h: -0.8 },
    { kind: 'jackal', ai: 'cover', x: -31.4, y: 6, z: -16.0, h: 1.2 }, { kind: 'jackal', ai: 'cover', x: 29.0, y: 2.59, z: -17.6, h: -1.6 }, { kind: 'jackalShield', ai: 'shield', x: 12.6, z: 2.4, h: -1.4 }, { kind: 'jackal', ai: 'rush', x: -3.0, z: 9.0, h: 2.6 }];
  function spawnGuards() { if (HGun.count('w1') > 0) return; for (const g of GUARDS) HGun.spawn(Object.assign({ tag: 'w1', hostile: false, sleep: true }, g)); }

  // the deal breaks: weapons out, the gate slams, Tooth runs for his truck
  function dealBreak() { if (Y.phase !== 'deal' && Y.phase !== 'arrive') return; Y._seen = true; ui.skip(false); ui.film(false); RUN.stop(); HGun.freeze(false); HGun.cam(null); HGun.peace(false); HGun.alert('w1');
    gatesSet('e', false); if (Y.crate) Y.crate.want = 0; if (Y.tooth) { Y.tooth.pose = 'idle'; toothGo([40, -50], () => { if (Y.tooth) Y.tooth.hide = true; gatesSet('n', false); }); gatesSet('n', true); }
    music('la_fight', 1); Y._wave = 1; enter('fight', 'fresh'); }

  function waveStart(n, how) { Y._wave = n; Y._waveT = 0; Y._waveDone = false; if (how !== 'retry') try { HGun.ease(1); HGun.hint(null); } catch (e) {} const tg = 'w' + n; ui.wave(tx('yd_w' + n), tx('yd_wSub' + n), 2.8); music(null, Math.min(3, n));
    if (n === 1) { if (how === 'jump') spawnGuards(); HGun.alert('w1'); barrels(); HGun.wave([{ kind: 'jackal', ai: 'rush' }, { kind: 'jackal', ai: 'cover' }, { kind: 'jackal', ai: 'flank' }, { kind: 'jackal', ai: 'cover' }, { kind: 'jackal', ai: 'rush' }], { from: FROM_ALL, tag: tg, delay: 3, gap: 0.9 });
      RUN.run([['say', 'yoav', 'yd_f1'], ['say', 'gefen', 'yd_f2'], ['say', 'hadar', 'yd_f3'], ['radio', 'nehorai', 'yd_f3b'], ['radio', 'dolev', 'yd_f3c']]); }
    else if (n === 2) { Y._sniper = HGun.spawn({ kind: 'jackal', ai: 'sniper', x: -31.8, y: 6, z: -16.4, h: 2.2, tag: tg }); HGun.spawn({ kind: 'jackal', ai: 'cover', x: 29.2, y: 2.59, z: -14.6, h: -1.4, tag: tg });
      HGun.wave([{ kind: 'jackalHeavy', ai: 'heavy', solo: true }, { kind: 'jackal', ai: 'cover' }, { kind: 'jackal', ai: 'rush' }, { kind: 'jackal', ai: 'flank' }, { kind: 'jackalShield', ai: 'shield' }, { kind: 'jackal', ai: 'cover' }, { kind: 'jackalHeavy', ai: 'heavy', solo: true }], { from: FROM_ALL, tag: tg, delay: 2, gap: 1.1 }); // one heavy at a time (solo): the second comes when the first is down
      HGun.pickup('ammo', 3, 0, 6); HGun.pickup('health', -6, 0, -6.4);
      RUN.run([['radio', 'sunny', 'yd_f4'], ['say', 'ido', 'yd_f5'], ['say', 'yoav', 'yd_f6'], ['wait', 4], ['say', 'ido', 'yd_f7']]); }
    else { const SH = [[20, 17], [26, 19.5], [16, 12.5], [30.5, 15]], L = SH.map((p, i) => ({ kind: 'jackal', ai: i % 2 ? 'flank' : 'cover', x: p[0], z: p[1], enter: { kind: 'run', from: [28.9, 0, 30 + i * 0.8], t: 10 } }));
      L.push({ kind: 'jackal', ai: 'cover', x: 22, y: 3.2, z: 22.6, enter: { kind: 'run', from: [28.9, 0, 33], t: 12 } });
      HGun.wave(L, { tag: tg, delay: 1.5, gap: 1.3 }); HGun.wave([{ kind: 'jackal', ai: 'cover' }, { kind: 'jackal', ai: 'rush' }, { kind: 'jackalHeavy', ai: 'heavy' }, { kind: 'jackal', ai: 'rush' }], { from: FROM_N.concat(FROM_W), tag: tg, delay: 9, gap: 1.2 });
      HGun.pickup('ammo', 14, 0, -6.4); HGun.pickup('health', -10, 0, 14.6);
      if (!(Y.van && Y.van.done)) Y._vanT = 7;
      RUN.run([['say', 'tooth', 'yd_f9', { pa: true }], ['say', 'yoav', 'yd_f10']]); }
    snap(); }
  function barrels() { if (Y._barrels) return; Y._barrels = true; for (const b of [[-9.6, -15.6], [14.6, -9.6], [-21.8, 5.2], [3.8, 17.2], [26.4, -10.6], [-16.2, -25.2], [44.8, 14.2], [-33.4, 9.2]]) HGun.barrel(b[0], 0, b[1], { r: 5, dmg: 150 }); }
  function vanArrived(now) { const VN = Y.van; if (!VN) return; if (now && !VN.done) { VN.on = true; VN.rig.group.visible = true; VN.s = VAN_LEN; VN.done = true; vanAt(VAN_LEN, VN); VN.rig.group.position.set(VN.x, 0, VN.z); VN.rig.group.rotation.y = VN.h; if (Y.gates && !Y.gates.st.ram) { Y.gates.st.ram = 1; Y.gates.st.e = 'rammed'; try { Y.sp.set('gate', false); } catch (e) {} }
      if (!VN.tgt) try { VN.tgt = HGun.target({ obj: VN.box, hp: 0, tag: 'van', solid: true, moving: true, hostile: false, knock: 'enemy', mat: 'metal' }); } catch (e) {} }
    const ids = membersIds(), L = Y._lend || {}; if (ids.indexOf('nehorai') < 0) HGun.addMember({ id: 'nehorai', x: VN.x - 0.8, z: VN.z + 2.3, h: -PI / 2, rig: (L.nehorai || {}).rig, loadout: (L.nehorai || {}).loadout }); if (ids.indexOf('dolev') < 0) HGun.addMember({ id: 'dolev', x: VN.x - 0.6, z: VN.z - 2.3, h: -PI / 2, rig: (L.dolev || {}).rig, loadout: (L.dolev || {}).loadout });
    if (Y.crate && Y.crate.opened) applyCrateLoadouts(); }

  function techReset() { const TK = Y.tech; if (!TK) return; TK.hp = TECH_HP; TK.flats = 0; TK.flat = {}; TK.engine = 1; TK.wrecked = false; TK.gunnerBack = 0; TK.gunners = 0; TK.ouch = false; TK.v = 0; TK.yaw = 0; TK.pitch = 0;
    for (const k of ['tyreFL', 'tyreFR', 'tyreRL', 'tyreRR']) { const w = TK.rig.parts[k]; if (w) w.scale.set(1, 1, 1); } techGunner(true); Y._techDown = 0; if (Y.tooth) { Y.tooth.hide = false; } }
  function crateLines() { RUN.run([['say', 'hadar', 'yd_k1'], ['say', 'dolev', 'yd_k2'], ['say', 'nehorai', 'yd_k3'], ['say', 'yoav', 'yd_k4'], ['say', 'gefen', 'yd_k5'], ['say', 'tooth', 'yd_k6'], ['say', 'gefen', 'yd_k7'], ['fn', () => { if (Y.phase === 'crate') enter('exit', 'fresh'); }]]); }

  // Tooth gives up: the truck stalls, he climbs out with his hands up
  function toothOut() { const TK = Y.tech, TO = Y.tooth; if (!TK || !TO || !TO.seat) return; const r = TK.rig, d = new Y.H.T.Vector3(r.door.x + 0.3, 0, r.door.z); r.group.updateWorldMatrix(true, false); d.applyMatrix4(r.group.matrixWorld);
    r.body.remove(TO.rig.group); Y.scene.add(TO.rig.group); TO.seat = false; TO.x = d.x; TO.z = d.z; TO.h = TK.h + PI / 2; TO.pose = 'handsUp'; TO.k = 1; TO.hide = false; }

  // the exit: everyone in the pickup (Ido drives, Hadar on the gun), out of the wash gate and down the ramp; the van behind
  function exitGo() { if (Y.phase !== 'exit' || Y._exit) return; Y._exit = { t: 0 }; HGun.freeze(true); HGun.fade(0.5, 1); ui.film(true); gatesSet('w', true);
    const TK = Y.tech, r = TK.rig, ids = membersIds();
    try { const seat = (id, s, ps) => { if (ids.indexOf(id) < 0 || !HModels.person) return null; const p = HModels.person(id, { outfit: 'combat' }); const q = r.seats[s]; p.group.position.set(q[0], q[1] - (ps === 'drive' ? (p.seatHeight || 0.5) : 0), q[2] - (s === 'gunner' ? 0.15 : 0)); r.body.add(p.group); pose(p, ps, 'idle', 0, 0); return p; };
      Y._riders = [seat('ido', 'driver', 'drive'), seat('hadar', 'gunner', 'gunner'), seat('yoav', 'passenger', 'drive')].filter(Boolean); } catch (e) { Y._riders = []; }
    if (Y.tooth) Y.tooth.hide = true;
    const pts = [], P = { x: 0, z: 0, h: 0 }; let s = TK.s; const sw = (RLEN - (RING.hz - RING.r)) - (2 * (RING.hx - RING.r) + PI * RING.r / 2) * 0 ; // follow the lap to the south-west corner
    const sTo = (RING.hz - RING.r) + PI * RING.r / 2 + 2 * (RING.hx - RING.r); let guard = 0; while (guard++ < 400) { ringAt(s, P); pts.push([P.x, 0, P.z]); const ds = ((sTo - s) % RLEN + RLEN) % RLEN; if (ds < 2.5) break; s += 2.5; }
    void sw; pts.push([-38, 0, 33], [-48, 0, 37.4], [-55.4, 0, 37.6], [-58.6, -0.3, 40.4], [-58.7, -3.2, 54], [-58.7, -8.95, 78.5], [-62, -9, 100], [-70, -9, 140]);
    TK.path = pts; TK.pi = 0; TK.state = 'drive'; TK.v = 0; TK.vmax = 11; TK.y = 0; TK.wrecked = true; TK.gunnerOn = false; r.setLights(true); r.setWreck(false);
    if (!TK.eng) TK.eng = loopH('carEngine', { kind: 'pickup', x: TK.x, y: 1, z: TK.z });
    HGun.members().forEach((m, i) => { try { HGun.teleport(m.id, 42 + i * 0.9, 43.4, 0, 0); } catch (e) {} });
    HGun.cam((dt, cam) => { const k = Y._exit ? Y._exit.t : 0, hx = Math.sin(TK.h), hz = Math.cos(TK.h), y = TK.y || 0; cam.position.set(TK.x - hx * 9 + hz * 3.5, y + 3.6, TK.z - hz * 9 - hx * 3.5); cam.lookAt(TK.x + hx * 4, y + 1.2, TK.z + hz * 4); cam.fov = 52; cam.updateProjectionMatrix(); void k; });
    RUN.run([['say', 'ido', 'yd_x2'], ['say', 'hadar', 'yd_x3'], ['radio', 'dolev', 'yd_x4'], ['say', 'yoav', 'yd_x5'], ['radio', 'nehorai', 'yd_x6'], ['radio', 'dolev', 'yd_x7'], ['say', 'ido', 'yd_x8']]); }
  function exitTick(dt) { const E = Y._exit; if (!E) return; E.t += dt; const TK = Y.tech; for (const p of Y._riders || []) pose(p, p === Y._riders[1] ? 'gunner' : 'drive', 'idle', Y.t, 0);
    TK.pitchK = 0; const q = TK.path[TK.pi], pq = TK.path[TK.pi - 1]; if (q && pq && q[1] < pq[1] - 0.2) TK.pitchK = 0.17;
    if (!E.end && (TK.pi >= TK.path.length - 2 || E.t > (Y.T.fast ? 9 : 26)) && !RUN.busy) { E.end = true; finish(true); } }

  /* ---- per-frame */
  function phaseTick(dt) { const ph = Y.phase; Y._pt += dt;
    if (ph === 'fight') { const n = Y._wave, c = HGun.count('w' + n); Y._waveT += dt;
      if (Y._vanT > 0) { Y._vanT -= dt; if (Y._vanT <= 0) { vanStart(); Y._onVan = () => { vanArrived(false); RUN2.push([['say', 'dolev', 'yd_v4'], ['say', 'hadar', 'yd_v5'], ['radio', 'sunny', 'yd_v6'], ['say', 'nehorai', 'yd_v7'], ['radio', 'sunny', 'yd_v8']]); Y._obj(); };
        RUN2.push([['radio', 'nehorai', 'yd_v1'], ['radio', 'dolev', 'yd_v2'], ['radio', 'nehorai', 'yd_v3']]); } }
      if (n === 2 && Y._sniper && !Y._sniper.alive && !Y._sniperSaid) { Y._sniperSaid = true; RUN2.push([['say', 'yoav', 'yd_f11']]); }
      if (c === 0 && Y._waveT > 2 && !Y._waveDone && (n < 3 || (Y.van && Y.van.done))) { Y._waveDone = true; Y._next = 3.2; }
      if (Y._waveDone && Y._next > 0) { Y._next -= dt; if (Y._next <= 0) { if (n < 3) waveStart(n + 1, 'fresh'); else enter('boss', 'fresh'); } } }
    else if (ph === 'boss') { const TK = Y.tech; if (TK) ui.boss(true, { k: TK.hp / TECH_HP, gun: !!TK.gunnerOn, tyres: 4 - TK.flats, engine: TK.engine });
      if (TK && !Y._adds && (TK.hp < TECH_HP * 0.62 || TK.flats >= 2 || Y._pt > 55)) { Y._adds = true; HGun.wave([{ kind: 'jackal', ai: 'rush' }, { kind: 'jackal', ai: 'cover' }, { kind: 'jackal', ai: 'flank' }, { kind: 'jackal', ai: 'rush' }], { from: [[-46, -14], [24, 36], [8, -36]], tag: 'boss', gap: 1.2 }); RUN2.push([['say', 'tooth', 'yd_b11']]); }
      if (TK && TK.state === 'lap' && TK.v > 7 && !Y._b10 && Y._pt > 20) { Y._b10 = true; RUN2.push([['say', 'yoav', 'yd_b10']]); }
      if (TK && TK.wrecked) Y._adds = true; // no reinforcements once he has given up
      if (Y._techDown > 0) { Y._techDown += dt; if (Y._techDown > 2.2 && Y.tooth && Y.tooth.seat) { toothOut(); RUN.stop(); RUN.run([['say', 'tooth', 'yd_b12'], ['say', 'tooth', 'yd_b13']]); } }
      if (TK && TK.wrecked && Y._techDown > 3 && HGun.count('boss') === 0 && !RUN.busy) { ui.flash(tx('yd_clear'), 2.4); enter('crate', 'fresh'); } }
    else if (ph === 'crate') { if (Y.crate && Y.crate.opened && !Y._crateSaid) { Y._crateSaid = true; crateLines(); } }
    else if (ph === 'exit') exitTick(dt);
    const k = ph + Y._wave + HGun.count() + (Y.crate && Y.crate.opened ? 1 : 0) + (Y.van && Y.van.done ? 1 : 0) + (Y._sniper && Y._sniper.alive ? 1 : 0); if (k !== Y._objK) try { Y._obj(); } catch (e) {} }

  function update(dt) { if (!Y.active) return; Y.t += dt;
    try { const G = HGun.T; if (Y.T.fast) { G.fast = true; if (HLAKit.T) HLAKit.T.fast = true; } if (Y.T.bot) G.bot = true; if (Y.T.god) G.god = true; } catch (e) {}
    RUN.tick(dt); RUN2.tick(dt); ui.tick(dt);
    gatesTick(dt); craneTick(dt); crateTick(dt); toothTick(dt); techTick(dt); vanTick(dt); phaseTick(dt);
    if (Y._retryT > 0) { Y._retryT -= dt; if (Y._retryT <= 0) Y.retry(); }
    if (Y._doneT !== undefined) { Y._doneT -= dt; if (Y._doneT <= 0) { Y._doneT = undefined; const o = Y.o, res = Y.result; Y.close({ black: true }); if (o && o.onDone) { try { o.onDone(res); } catch (e) { console.error(e); } } else try { HHud.fade(0, 0.6); } catch (e) {} } } }

  function onEvent(ev) { if (!Y.active) return; const ty = ev.type;
    if (ty === 'wipe') fail('wipe');
    else if (ty === 'restore' && !Y._restoring) phaseRetry();
    else if ((ty === 'alert' || ty === 'fire') && (Y.phase === 'arrive') && Y._pt > 1) { if (HGun.actors('w1').some(a => a.hostile)) { Y.phase = 'deal'; dealBreak(); } } }
  // touch: HGun puts gn-touch on the stage while it is open on a touch screen (Input is a script-level const, not on window)
  const touchUI = () => { try { return document.getElementById('stage').classList.contains('gn-touch') || (typeof Input !== 'undefined' && !!Input.touchMode); } catch (e) { return false; } };
  function fail(kind) { if (Y._failing) return; Y._failing = true; Y.retries++; const wk = Y.phase + (Y.phase === 'fight' ? Y._wave : ''); Y._wipes[wk] = (Y._wipes[wk] || 0) + 1; const o = Y.o || {}; if (o.onFail) { try { o.onFail(kind, () => Y.retry()); } catch (e) { console.error(e); } } else Y._retryT = 2; }
  function phaseRetry() { const ph = Y.phase; RUN.stop(); RUN2.stop(); ui.skip(false); ui.film(false); HGun.freeze(false); HGun.cam(null);
    if (ph === 'fight' && Y._wave === 1) HGun.alert('w1'); if (ph === 'boss') { enter('boss', 'retry'); } if (ph === 'arrive' || ph === 'deal') { enter('arrive', 'retry'); Y.phase = 'arrive'; HGun.goto('arrive'); } Y._failing = false;
    // a wave lost twice: the Jackals ease off a little (-20 %, -30 % from the fourth time) and one line says what helps (play-01)
    const w = Y._wipes[ph + (ph === 'fight' ? Y._wave : '')] || 0; if (w >= 2 && (ph === 'fight' || ph === 'boss')) { try { HGun.ease(w >= 4 ? 0.7 : 0.8); HGun.hint(tx(touchUI() ? 'yd_hintT' : 'yd_hint'), 10); } catch (e) {} } }
  Y.retry = function () { if (!Y.active) return false; Y._retryT = 0; Y._restoring = true; let ok = false; try { ok = HGun.restore(Y._snap); } catch (e) { console.error(e); } Y._restoring = false; phaseRetry(); Y._failing = false; return ok; };

  /* ---- the result */
  function finish(ok) { if (Y._doneT !== undefined || Y.phase === 'done') return; const st = (HGun.stats && HGun.stats()) || {}; let kills = 0; for (const k in (st.kills || {})) kills += st.kills[k] | 0;
    const lo = {}; try { for (const m of HGun.members()) lo[m.id] = m.actor.slots ? m.actor.slots.map(s => s.name) : []; } catch (e) {}
    const CR = Y.crane || {};
    Y.result = { ok: !!ok, time: +Y.t.toFixed(2), retries: Y.retries, phase: Y.phase, stats: st, kills, downs: st.downs | 0, accuracy: st.shots ? +(st.hits / st.shots).toFixed(3) : 0,
      crane: { used: !!Y.stats.crane, drops: CR.drops | 0, kills: CR.kills | 0, techHits: CR.techHits | 0 }, loadouts: lo, unlocked: (HGun.LOADOUT && HGun.LOADOUT.unlocked || []).slice(), crateBy: Y.crate ? Y.crate.by : null,
      choices: Y._choices || [], boss: Y.tech ? { down: Y.tech.downWhy || null, gunners: Y.tech.gunners } : null };
    Y.phase = 'done'; try { HHud.fade(1, 1.1); } catch (e) {} Y._doneT = Y.T.fast ? 0.05 : 1.25; }

  /* ---- open / close / stop */
  Y.open = function (H, opts) {
    if (Y.active) Y.stop(); opts = opts || {}; if (!H || !H.renderer || !H.T) return false; // the engine is not running (Heist.start first)
    if (!window.HGun || !kit()) { console.warn('HYard: needs HGun and HLAKit'); return false; }
    const K = kit(); Y.H = H; Y.o = opts; Y.t = 0; Y.retries = 0; Y._wipes = {}; Y.result = null; Y._doneT = undefined; Y._wave = 0; Y._exit = null; Y._failing = false; Y._retryT = 0; Y._barrels = false; Y._adds = false; Y._b10 = false; Y._sniper = null; Y._sniperSaid = false; Y._crateSaid = false; Y._techDown = 0; Y._vanT = 0; Y._choices = [];
    Y._dispose = []; Y.stats = { crane: false }; _rs = 12345; Y._prev = { interior: H.interior, state: H.state };
    try { if (K.load) K.load(H); } catch (e) {}
    const q = Y.q = opts.quality || H.q || 'high';
    const B = build(H, q); Y.scene = B.scene; Y.sp = B.sp; Y.art = B.art; Y._own = B.own; Y._scatter = B.scatter;
    // 17:00, sliding into the golden hour: the arena opens ~60 % of the way from noon to golden (the bridge film before it is
    // golden, so the cut keeps its warm light; look-11) and reaches full golden ~100 s later, during the deal / the first wave
    Y.look = K.look(Y.scene, 'noon', { shadow: { size: q === 'high' ? 52 : 42 } }); try { Y.look.set('golden', 240); Y.look.update(140, H.camera); } catch (e) {}
    try { Y.bd = K.backdrop(Y.scene, { from: PLAN.origin, height: 0, inner: 150 }); } catch (e) { Y.bd = null; }
    // the basin floor lies at y -0.6 and would roof over the wash (its bed is 9 m down): draw it first and let it write no depth,
    // so everything of the yard (the wash included) paints over it; the shared material is put back right after each draw
    try { const bm = K.mat.basin; if (Y.bd) Y.bd.traverse(o => { if (o.isMesh && o.material === bm) { o.renderOrder = -10; o.onBeforeRender = () => { bm.depthWrite = false; }; o.onAfterRender = () => { bm.depthWrite = true; }; } }); } catch (e) {}
    try { Y.fx = K.fx(Y.scene); } catch (e) { Y.fx = null; }
    if (H.camera && Y.bd && Y.bd.userData.far && H.camera.far < Y.bd.userData.far) { Y._far = H.camera.far; H.camera.far = Y.bd.userData.far; H.camera.updateProjectionMatrix(); }
    H.extraScenes.push(Y.scene);
    makeGates(); makeCrate(); makeTooth(); makeTech(); makeVan();
    // (story integration) rigs and loadouts lent by the story: members [{ id, rig, loadout }] (nehorai / dolev too: they are kept for the van), opts.loadouts { id: [w1, w2] }
    Y._lend = {}; for (const m of opts.members || []) if (m && typeof m === 'object' && m.id) Y._lend[m.id] = { rig: m.rig || undefined, loadout: m.loadout || (opts.loadouts && opts.loadouts[m.id]) || undefined };
    if (opts.loadouts) for (const id in opts.loadouts) { if (!Y._lend[id]) Y._lend[id] = {}; if (!Y._lend[id].loadout) Y._lend[id].loadout = opts.loadouts[id]; }
    let ids = (opts.members || ['yoav', 'hadar', 'ido', 'gefen']).map(m => (typeof m === 'string' ? m : m.id)).filter(id => id !== 'nehorai' && id !== 'dolev'); // those two come in the van
    if (!ids.length) ids = ['yoav', 'hadar', 'ido', 'gefen'];
    const ok = HGun.open(H, { scene: Y.scene, space: Y.sp, look: Y.look, members: ids.map((id, i) => ({ id, x: START[i % 6][0], z: START[i % 6][1], h: -PI / 2, rig: (Y._lend[id] || {}).rig, loadout: (Y._lend[id] || {}).loadout })), active: opts.active && ids.indexOf(opts.active) >= 0 ? opts.active : ids[0],
      onEvent, update: dt => update(dt), peace: true, quality: q, exposure: 0.95, grade: 0, bloomTh: 1.2 });
    if (!ok) { Y._teardown(); return false; }
    Y.active = true; makeCrane(); Y.sp.set('ngate', true); Y.sp.set('wgate', true);
    ui.open(H); window.addEventListener('keydown', keyCap, true);
    try { if (window.HAudio && HAudio.ambience) HAudio.ambience(1, { la: 0.4, yard: 1 }); } catch (e) {}
    try { Y.look.sweep(); } catch (e) {}
    const start = PHASES.indexOf(opts.phase) > 0 ? opts.phase : 'arrive'; if (start === 'arrive') enter('arrive', 'fresh'); else Y.goto(start);
    try { H.renderer.compile(Y.scene, H.camera); } catch (e) {}
    return true; };
  Y._teardown = function () { const H = Y.H; Y.active = false; try { window.removeEventListener('keydown', keyCap, true); } catch (e) {}
    try { RUN.stop(); RUN2.stop(); } catch (e) {} try { ui.close(); } catch (e) {}
    try { techStop(); if (Y.van && Y.van.eng) Y.van.eng.stop(0.1); } catch (e) {}
    try { if (window.HGun && HGun.active) HGun.close(); } catch (e) {}
    for (const r of [Y.tech, Y.van]) { try { if (r && r.rig) r.rig.dispose(); } catch (e) {} }
    try { if (Y.look) Y.look.dispose(); } catch (e) {} try { if (Y.bd && Y.bd.userData.dispose) Y.bd.userData.dispose(); } catch (e) {} try { if (Y._scatter && Y._scatter.userData.dispose) Y._scatter.userData.dispose(); } catch (e) {}
    for (const g of (Y._own || []).concat(Y._dispose || [])) { try { if (g && g.isBufferGeometry) freeGeo(g); else if (g && g.dispose) g.dispose(); } catch (e) {} }
    try { if (H && H.extraScenes) { const i = H.extraScenes.indexOf(Y.scene); if (i >= 0) H.extraScenes.splice(i, 1); } } catch (e) {}
    try { if (H && H.camera && Y._far) { H.camera.far = Y._far; H.camera.updateProjectionMatrix(); } } catch (e) {} Y._far = 0;
    try { if (H && Y._prev && (H.interior === null || H.interior === undefined || H.interior === (Y._prev && Y._prev.interior))) { H.interior = Y._prev.interior || null; H.state = Y._prev.interior ? 'interior' : (Y._prev.state === 'interior' ? 'play' : Y._prev.state || 'play'); } } catch (e) {}
    Y.scene = null; Y.sp = null; Y.look = null; Y.bd = null; Y.fx = null; Y.tech = null; Y.van = null; Y.crane = null; Y.crate = null; Y.tooth = null; Y.gates = null; Y._own = []; Y._dispose = []; Y._scatter = null; Y._snap = null; Y._zone = null; Y._truckUse = null; Y._riders = null;
    if (Y.phase !== 'done') Y.phase = 'off'; };
  Y.close = function (o) { if (!Y.active && !Y.scene) return; Y._teardown(); if (!(o && o.black)) try { HHud.fade(0, 0.4); } catch (e) {} };
  Y.stop = function () { if (!Y.active && !Y.scene) return; Y._teardown(); };
  Y.setQuality = function (q) { Y.q = q; try { HGun.setQuality(q); } catch (e) {} try { if (Y.look) Y.look.shadow({ size: q === 'high' ? 52 : 42 }); } catch (e) {} };

  /* ---- test hooks */
  Y.goto = function (ph) { if (!Y.active || PHASES.indexOf(ph) < 0) return false; RUN.stop(); RUN2.stop(); ui.card(false); ui.film(false); ui.skip(false); HGun.freeze(false); HGun.cam(null);
    if (PHASES.indexOf(ph) >= 2) { Y._seen = true; if (Y.tooth && !Y.tooth.seat) Y.tooth.hide = true; gatesSet('e', false, true); HGun.peace(false); barrels(); placeCrew(MARKS, -PI / 2); }
    try { HGun.win(); } catch (e) {} try { for (const a of HGun.actors()) if (a.alive && a.team !== 0) a.kill(); } catch (e) {}
    if (ph === 'fight') { Y._wave = 1; enter('fight', 'jump'); }
    else if (ph === 'boss') { Y._wave = 3; enter('boss', 'jump'); }
    else if (ph === 'crate' || ph === 'exit') { const TK = Y.tech; if (TK) { TK.on = true; TK.rig.group.visible = true; TK.state = 'stall'; TK.wrecked = true; TK.v = 0; ringAt(RLEN - 12, TK); TK.s = RLEN - 12; techGunner(false); if (Y.tooth && Y.tooth.seat) toothOut(); } enter(ph, 'jump'); }
    else enter(ph, 'jump'); return true; };
  Y.win = function () { if (!Y.active) return false; const ph = Y.phase;
    if (ph === 'arrive') { enter('deal', 'fresh'); return true; } if (ph === 'deal') { RUN.stop(); dealBreak(); return true; }
    if (ph === 'fight') { HGun.win(); Y._wave = 3; if (Y.van && !Y.van.done) vanArrived(true); Y._waveDone = true; Y._next = 0.01; return true; }
    if (ph === 'boss') { if (Y.tech) Y.tech.hp = 0; techDown('win'); HGun.win(); Y._techDown = 2.3; Y._adds = true; return true; }
    if (ph === 'crate') { crateOpen(null); return true; } if (ph === 'exit') { if (!Y._exit) exitGo(); else finish(true); return true; } return false; };
  Y.lose = function (kind) { if (!Y.active) return false; try { HGun.lose(kind); } catch (e) {} return true; };
  Y.shot = function (name) { if (!Y.active) return false; const s = CAM[name]; if (!s) { try { return HGun.shot(name); } catch (e) { return false; } } HGun.cam(Object.assign({}, s, { ease: 0 })); return true; };
  Y.debug = function () { const TK = Y.tech, CR = Y.crane; return { phase: Y.phase, wave: Y._wave, t: +Y.t.toFixed(1), count: HGun.active ? HGun.count() : -1, tech: TK ? { state: TK.state, hp: Math.round(TK.hp), flats: TK.flats, engine: +TK.engine.toFixed(2), x: +TK.x.toFixed(1), z: +TK.z.toFixed(1), gunner: TK.gunnerOn } : null,
    crane: CR ? { st: CR.st, x: +CR.x.toFixed(1), left: CR.left, drops: CR.drops } : null, van: Y.van ? { on: Y.van.on, done: Y.van.done } : null, run: RUN.busy, retries: Y.retries }; };

  return Y;
})();
window.HYard = HYard;
