/* HGarage — VEGA & NOBODY AUTO: Sunny's garage, the plan wall, the loadout bench and the shooting range
   (chapter 3, mission 4 "LOS ANGELES", LA_SPEC A6).
   On HGun (on-foot, the bot, targets, the mounted gun, snapshots) + HLAKit (look, backdrop, props, vehicles, fx, subtitles).
   Everything here is invented: the garage, the range, the signs, every line. No binary assets: canvas textures only.

   API AS BUILT
   HGarage.open(H, opts) -> true | false        (false without H.renderer / HGun / HLAKit; remembers H.interior / H.state)
     opts.members   [id | { id, rig, loadout }]   default the six (HGun ids); the story lends its rigs here
     opts.active    id of the member played first (default 'yoav')
     opts.loadouts  { id: [w1, w2] } (a member's own .loadout wins; else HGun.LOADOUT.start)
     opts.unlocked  [weapon names] the bench offers (default HGun.LOADOUT.unlocked); HGun.LOADOUT.crateWeapons show greyed ("at the Jackals")
     opts.phase     start phase: 'arrive' (default) | 'roam' | 'plan' | 'bench' | 'range' | 'course' | 'leave'   (replay = { phase: 'course' })
     opts.seen      true: skip the arrive film (start in roam)
     opts.medal / opts.best   the saved best medal ('gold' | 'silver' | 'bronze') and best run { time, medal, score, acc } (shown, kept, improved)
     opts.quality   'high' | 'med' | 'low' (default H.q)
     opts.onDone(result)   called once, after the module has closed itself (close({ black: true }): the screen stays black for the story)
     opts.onFail(kind, retry)   optional: the story's fail card; call retry() to restore. Without it the module retries by itself after 2 s.
   HGarage.close({ black })  puts H.interior / H.state back (null -> 'play'); fades in unless black.   HGarage.stop()  idempotent teardown.
   HGarage.setQuality(q)   HGarage.active   HGarage.phase ('off' | the seven | 'done')   HGarage.result   HGarage.medal   HGarage.best
   result = { ok, time, retries, phase, stats: HGun.stats(), medal ('gold' | 'silver' | 'bronze' | 'none': the best this visit or the saved one),
              best { time, medal, score, acc } | null, course { time, pen, skips, score, acc, medal, runs } | null (the last run),
              loadouts { id: [w1, w2] }, unlocked [..], choices ['a' | 'b' | 'c' x3] (the plan-wall jokes), tutorial { steps, done: [ids], skipped: [ids] },
              gags { id: true } (what was poked at in roam), cardboard (hits on cardboard Gefen) }
   Phases
     arrive  film: the van comes in off the street, Sunny (who rode in it on the cruise and hopped out at the street) opens the gate,
             fourteen lines; skippable (Skip / Enter / Space).
     roam    free walk (HGun, peace): use-points for the gags (coffee, lift, radio, couch, the debt board, the lowrider, the vending machine, the van);
             the plan wall in the office moves on. The roam starts with the player clear of the van (if the active member stands within
             4.6 m of the van's door, they are moved to (-5.6, 9.9) facing the plan wall), so the camera is never inside the van.
     plan    Gefen's pitch in three beats; after each beat the player picks who answers (three jokes, 1-3 / tap); skippable.
     bench   use Sunny's bench (bay 2): the loadout screen (members 1-6 / Tab / Q / E, slots left/right, weapons up/down or tap, Default, Done = Enter),
             each member's two weapons with stats he / en and a 3D turntable of the weapon in the slot (gold for the owner's signature gun).
     range   the back lot: the tutorial (below), then the start post for the course.
     course  a timed run of 7 stations (lanes, the log wall, cover, the kill-house, the grenade pit, the MG movers, the bell); 3-2-1; a station can be
             skipped after 9 s for +10 s; hitting cardboard Gefen costs +5 s. Medals: gold <= 72 s, silver <= 98 s, bronze <= 135 s.
     leave   the post runs the course again (replayable), the bench stays open, the van ends the visit (a short film, then onDone).
   Tutorial (29 steps on desktop, 29 on touch: 'shoulder' is desktop only, 'auto' touch only): move, look, fire, aim, reload, swap, pick (a pickup),
     pop (pop-up steel), sprint, vault, cover, peek, roll, melee (Gary the dummy), shoulder | auto, house (kill-house), nade (the pit), mount (the MG),
     mover, dismount, revive (a member is knocked down for it), pause, switch, then each member's ability once (ab_<id>, only members in the session).
     Each step: a card with the desktop or the touch wording (by Input.touchMode at the step), a check, Skip after 5 s (Enter / the button).
   Test hooks: T = { fast, bot, god }; goto(phase); win() (finishes the current phase: skip a film, end the tutorial, end the course, leave);
     lose(kind) (forces a wipe: HGun.lose); shot(name) (a CAM shot: est street forecourt office wall bays bench lowrider van range lanes house pit
     mg course top back gary; else HGun.shot); debug(); retry(); CAM, STEPS, STATIONS, MEDAL, PHASES.
   BUDGETS (measured on the worst of 16 named shots, stepped headless Chromium, ANGLE software GL; draw calls incl. the shadow pass / triangles /
     skinned rigs / GPU textures = HLAKit's + the garage's atlas): high 254 / 256k / 7 / 54 + 5 MB, med (and phone 844 x 390) 198 / 212k / 7 / 37 + 5 MB,
     low 129 / 113k / 7 / 18 + 4 MB. Point lights: none of its own (fx owns the pool). Gefen's HD scan (17 MB) is the story's rig, not counted here.
     T.fast + bot plays all seven phases in about 4 500 updates at dt 1/30 (29 tutorial steps, the course in about 21 s, gold).
   DIFFERENCES FROM THE SPEC (A6)
     - Extra opts: phase, seen, loadouts, unlocked, medal, best, quality, onFail (the spec names members / active / onDone).
     - Extra result fields beyond { ok, time, retries, phase, stats, medal, loadouts }: best, course, unlocked, choices, tutorial, gags, cardboard.
       result.time is the whole visit; the course time is result.course.time.
     - No enemies, so the only fail is a wipe (own grenades, or lose()): the retry restores the snapshot and puts the crew back on the range /
       restarts the course. lose(kind) ignores kind.
     - The tutorial adds steps the conventions imply: pick (pickup), pause, auto (touch) and revive (a member is knocked down on purpose).
     - The module never touches localStorage: the story saves { medal, best, loadouts }.
     - No REPORT.md (the lead asked for the API here instead). */
const HGarage = (function () {
  'use strict';
  if (typeof I18N !== 'undefined') {
  Object.assign(I18N.he, {
    gr_title: 'המוסך של סאני', gr_sub: 'מזרח לוס אנג׳לס · 09:00', gr_skip: 'דלג', gr_choose: 'בחרו', gr_open: 'פתוח',
    // arrive
    gr_a1: 'לאט, עידו! זה שער, לא מסלול המראה.', gr_a2: 'נכנסתי, לא?', gr_a3: 'עם שני סנטימטרים מכל צד. בפעם הבאה אני נוהגת.',
    gr_a4: 'סאני! האדם האהוב עליי באמריקה.', gr_a5: 'אתה חייב לי כסף.', gr_a6: 'ועדיין האהובה.',
    gr_a7: 'רגע. "וגה אנד נובאדי". מי זה נובאדי?', gr_a8: 'השותף שלי. עושה את כל העבודה, לא לוקח שקל.', gr_a9: 'אז הוא כמוני.', gr_a10: 'לא. הוא מחזיר חובות.',
    gr_a11: 'שנייה. אז נובאדי זה בעצם… אף אחד.', gr_a12: 'סוף סוף מישהו פה קורא אנגלית. קפה בפנים, הקיר מוכן. ואל תיגעו בלואורייד.',
    gr_a13: 'מה זה לואורייד?', gr_a14: 'הדבר היחיד פה ששווה יותר מכם.',
    // roam: the use points and the gags
    gr_u_coffee: 'קפה', gr_u_lift: 'להציץ מתחת לאוטו', gr_u_radio: 'הרדיו', gr_u_couch: 'הספה', gr_u_debt: 'לוח החובות', gr_u_low: 'הלואורייד', gr_u_vend: 'מכונת שתייה', gr_u_van: 'הוואן',
    gr_g_coffee1: 'זה קפה או שמן מנוע?', gr_g_coffee2: 'כן.', gr_g_coffee3: 'אני מרגיש את הלב שלי בכפות הרגליים.', gr_g_coffee4: 'זה אומר שהוא עובד.',
    gr_g_lift1: 'יש פה בורג אחד שלא מחובר לכלום.', gr_g_lift2: 'זה בורג ספייר. ואל תיגע בכפתור של המעלית. יש לה מצבי רוח.',
    gr_g_radioOff: 'מי כיבה לי את הרדיו?', gr_g_radioOn: 'קיי־נאדה 98.7. התחנה היחידה בעיר בלי פרסומות. ובלי מאזינים.',
    gr_g_couchD: 'מלך הספה, בממלכה חדשה. הנתינים: שלוש כריות.', gr_g_couch1: 'הספה הזאת ראתה דברים.', gr_g_couch2: 'בעיקר את נובאדי ישן עליה.',
    gr_g_debt1: 'גפן חייב: מנוע, שתי דלתות, "הלוואה קטנה", ועוד "הלוואה קטנה"…', gr_g_debt2: 'בצד השני של הלוח יש המשך.',
    gr_g_debtG: 'זה לא חוב. זו השקעה לטווח ארוך.', gr_g_debtG2: 'ארוך מאוד.',
    gr_g_low1: 'רק לחצתי על כפתור אחד!', gr_g_low2: 'אמרתי. לא. לגעת.',
    gr_g_vend1: 'שמתי דולר ושום דבר לא יצא.', gr_g_vend2: 'היא לא עובדת מ־98. הקופה הכי רווחית במוסך.',
    gr_g_van1: 'קודם התוכנית. אחר כך נוסעים.',
    // the plan
    gr_p1: 'טוב. עיניים לקיר.', gr_p2: 'יש פה חוט אדום. זה אומר שזה רציני.', gr_p3: 'זה אומר שסאני קנתה חוט אדום.', gr_p3b: 'ואתה חייב לי עליו.',
    gr_p4: 'במועדון "האורכידאה", בגבעות, מתחת לחממת זכוכית, יש קובייה. הפוד.', gr_p5: 'שני מטר וארבעים של זכוכית משוריינת ופלדה. בפנים: מזומן וזהב. ארבעה טון.',
    gr_p6: 'ואיך פותחים אותה?', gr_p7: 'לא פותחים. אי אפשר לפרוץ אותה במקום. אז לוקחים את כולה.',
    gr_c1: 'מי עונה לגפן?', gr_c1a: 'מה, בוואן?', gr_c1a2: 'הוואן בקושי מחזיק את גפן.', gr_c1b: 'אני יכול להרים ארבעה טון. רגשית.', gr_c1b2: 'זה בדיוק הכוח שאני צריך. בשלב אחר.',
    gr_c1c: 'ארבעה טון זה בערך פיל. אמרתי פיל כדי שדולב יבין.', gr_c1c2: 'הבנתי. פיל של כסף.',
    gr_p8: 'אז מה מרים ארבעה טון דרך גג של חממה?', gr_p9: 'מנוף?', gr_p10: 'מסוק. מסוק כבד. לקוברות יש אחד. קוראים לו "נשר".',
    gr_p11: 'אני הטסתי פעם מסוק.', gr_p12: 'במשחק.', gr_p13: 'זה נחשב.',
    gr_c2: 'מי עונה לעידו?', gr_c2a: 'יש לנו ביטוח על זה?', gr_c2a2: 'ביטוח אין. ביטחון יש.', gr_c2b: 'מסוק זה בסך הכול אוטו עם עוד ציר, נכון עידו?', gr_c2b2: 'עם עוד שניים. אבל תודה על האמון.',
    gr_c2c: 'אני שומר מקום ליד החלון.', gr_c2c2: 'אין חלון. יש דלת עם מקלע.',
    gr_p14: 'כדי לקחת להם את המסוק צריך נשק כבד. התנים מוכרים. היום, בחמש, בגרוטאות.', gr_p15: 'ובשביל הגג של החממה: מטענים. בום קטן, חור גדול.',
    gr_p16: 'והתנים מכירים אותך?', gr_p17: 'אף אחד פה לא מכיר אותי.', gr_p18: 'נובאדי מכיר אותך.',
    gr_c3: 'ומה עכשיו?', gr_c3a: 'שאלה אחת: מי משלם על כל זה?', gr_c3a2: 'סאני מאמינה בי.', gr_c3a3: 'סאני רושמת.',
    gr_c3b: 'ואחרי שיש לנו פוד, מסוק ונשק כבד?', gr_c3b2: 'אז אנחנו הכנופיה השלישית בעיר.', gr_c3c: 'מה תוכנית ב׳?', gr_c3c2: 'אין תוכנית ב׳. יש את דולב.', gr_c3c3: 'אני תוכנית ב׳!',
    gr_p19: 'יופי. עכשיו לשולחן שלי. מי שהולך לתנים עם אקדח מים לא חוזר.', gr_p20: 'ואחר כך למטווח. סאני תלמד אתכם. היא הייתה…', gr_p21: 'אני עדיין.',
    // the wall (canvas)
    gr_w_title: 'התוכנית', gr_w_airport: 'ואן דורה', gr_w_garage: 'סאני', gr_w_yard: 'התנים', gr_w_tower: 'מגדל הקוברה', gr_w_orchid: 'האורכידאה', gr_w_port: 'הנמל',
    gr_w_n1: '1. נשק כבד: התנים, 17:00', gr_w_n2: '2. מסוק: ה"נשר" של הקוברות', gr_w_n3: '3. הגג: מטענים', gr_w_n4: '4. הפוד: 4 טון. מרימים, לא פותחים', gr_w_n5: 'אין תוכנית ב׳', gr_w_n6: 'ב׳ = דולב',
    gr_w_pod: 'הפוד', gr_w_heli: 'נשר', gr_w_tooth: 'שן', gr_w_queen: 'המלכה', gr_w_dir: 'הבמאי?', gr_w_gard: 'הגננים', gr_w_99: '99', gr_w_sea: 'האוקיינוס',
    gr_d_title: 'גפן חייב:', gr_d_l1: 'מנוע V8 · 2,400$', gr_d_l2: 'שתי דלתות · 600$', gr_d_l3: '"הלוואה קטנה" · 1,000$', gr_d_l4: 'עוד "הלוואה קטנה" · 1,000$', gr_d_l5: 'חוט אדום · 4$', gr_d_l6: 'גפן מקרטון · 40$', gr_d_tot: 'סה״כ: הרבה',
    gr_sg_office: 'משרד', gr_sg_range: 'מטווח', gr_sg_bay1: 'עמדה 1', gr_sg_bay2: 'עמדה 2', gr_sg_nosmoke: 'אסור לעשן. כן, גם אתה, נובאדי.', gr_sg_hours: 'פתוח 7–19 · א׳–ו׳',
    gr_sg_rules: 'כללי המטווח', gr_sg_r1: '1. יורים רק על פלדה', gr_sg_r2: '2. לא על סאני', gr_sg_r3: '3. על גארי מותר', gr_sg_r4: '4. גפן מקרטון: 40$', gr_cb: 'אל תירו!', gr_sg_pit: 'הבור', gr_sg_best: 'שיא המסלול',
    // the bench
    gr_b_title: 'השולחן של סאני', gr_b_sub: 'שני נשקים לכל אחד · מה שאפור מחכה אצל התנים', gr_b_slot1: 'עיקרי', gr_b_slot2: 'משני', gr_b_jackals: 'אצל התנים',
    gr_b_dmg: 'נזק', gr_b_rate: 'קצב', gr_b_range: 'טווח', gr_b_acc: 'דיוק', gr_b_mag: 'מחסנית', gr_b_hand: 'תמרון', gr_b_default: 'ברירת מחדל', gr_b_done: 'סיימתי',
    gr_b_keys: '1–6 חבר · ←→ תא · ↑↓ נשק · Enter סיום', gr_b_inuse: 'כבר בתא השני', gr_b_gold: 'זהב', gr_b_frags: 'רימונים: {n}',
    gr_b1: 'שניים לכל אחד. מה שאפור עוד אצל התנים.', gr_b2: 'שלי מזהב.', gr_b3: 'שלך צבוע בזהב.', gr_b4: 'למטווח. מאחורה.', gr_bp1: 'בחירה טובה.', gr_bp2: 'אממ. בסדר.', gr_bp3: 'מעניין.', gr_bp4: 'הוא יודע מה הוא עושה. לפעמים.',
    // the range
    gr_r1: 'ברוכים הבאים למטווח. הכללים: יורים רק על הפלדה. לא על הקרטון. לא עליי.', gr_r2: 'מה עם גפן מקרטון?', gr_r3: 'במיוחד לא עליו. הוא עלה לי ארבעים דולר.',
    gr_t_step: 'שלב {n}/{m}', gr_t_skip: 'דלג', gr_t_skipIn: 'דילוג בעוד {s}', gr_t_prog: '{n}/{m}',
    gr_t_move: 'תנועה', gr_td_move: 'WASD: הליכה. לכו לנתיב 3, ליד השולחן.', gr_tm_move: 'אגודל שמאל על חצי המסך השמאלי: מקל התנועה. לכו לנתיב 3.', gr_ts_move: 'נתיב שלוש. ליד השולחן. בקצב שלכם.',
    gr_t_look: 'מבט', gr_td_look: 'הזיזו את העכבר (קליק על המשחק נועל אותו).', gr_tm_look: 'גררו אצבע על חצי המסך הימני.', gr_ts_look: 'תסתכלו מסביב. הסוללה, הגג, השמיים. שום דבר לא יקפוץ עליכם. עדיין.',
    gr_t_fire: 'ירי', gr_td_fire: 'לחצן שמאלי: ירי. פגעו בצלחת הכתומה הקרובה.', gr_tm_fire: 'הכפתור האדום הגדול יורה (גוררים אותו כדי לכוון). פגעו בצלחת הכתומה.', gr_ts_fire: 'כתום זה מה שיורים בו. הצלחת הקרובה.',
    gr_t_aim: 'כיוון', gr_td_aim: 'החזיקו לחצן ימני כדי לכוון, ופגעו בצלחת הרחוקה.', gr_tm_aim: 'כפתור הטבעת מכוון (נגיעה פותחת, נגיעה סוגרת). פגעו בצלחת הרחוקה.', gr_ts_aim: 'עכשיו הרחוקה. ארבעים מטר. מכוונים, לא מתפללים.',
    gr_t_reload: 'טעינה', gr_td_reload: 'R: טעינה.', gr_tm_reload: 'כפתור החיצים העגולים טוען.', gr_ts_reload: 'מחסנית מלאה לפני שצריך. לא אחרי.',
    gr_t_swap: 'החלפת נשק', gr_td_swap: 'Q או גלגלת העכבר.', gr_tm_swap: 'כפתור האקדח מחליף נשק.', gr_ts_swap: 'יש לכם שניים. תכירו את השני.',
    gr_t_pop: 'מטרות קופצות', gr_td_pop: 'שלוש מטרות קמות. הפילו את שלושתן.', gr_tm_pop: 'שלוש מטרות קמות. הפילו את שלושתן.', gr_ts_pop: 'אלה קמות. אתם מפילים.',
    gr_t_sprint: 'ריצה', gr_td_sprint: 'החזיקו Shift תוך כדי תנועה. רוצו לקיר הבולים.', gr_tm_sprint: 'דחפו את המקל עד הסוף קדימה. רוצו לקיר הבולים.', gr_ts_sprint: 'לקיר הבולים. בריצה. אני סופרת.',
    gr_t_vault: 'מעל המכשול', gr_td_vault: 'רווח מול הקיר הנמוך: קופצים מעליו.', gr_tm_vault: 'כפתור הגלגול מול הקיר הנמוך: קופצים מעליו.', gr_ts_vault: 'מעל. לא מסביב. ראיתי את זה.',
    gr_t_cover: 'מחסה', gr_td_cover: 'C ליד בלוקי הבטון: נצמדים למחסה.', gr_tm_cover: 'כפתור הכריעה ליד הבלוקים: נצמדים למחסה.', gr_ts_cover: 'הבטון הזה אוהב אתכם. תתחבקו.',
    gr_t_peek: 'מהמחסה', gr_td_peek: 'במחסה, כיוון או ירי מרימים אתכם. הפילו את השלוש.', gr_tm_peek: 'במחסה, AIM או FIRE מרימים אתכם. הפילו את השלוש.', gr_ts_peek: 'עולים, יורים, יורדים. כמו בעבודה.',
    gr_t_roll: 'גלגול', gr_td_roll: 'רווח (רחוק מקירות): גלגול.', gr_tm_roll: 'כפתור הגלגול.', gr_ts_roll: 'גלגול. לא בשביל היופי. בשביל הכדורים.',
    gr_t_melee: 'מכה', gr_td_melee: 'F: מכה. בגארי.', gr_tm_melee: 'כפתור האגרוף. בגארי.', gr_ts_melee: 'זה גארי. גארי עשוי מצמיגים. תרביצו לגארי.',
    gr_t_shoulder: 'כתף', gr_td_shoulder: 'V: המצלמה עוברת לכתף השנייה.', gr_tm_shoulder: '', gr_ts_shoulder: 'משמאל העולם נראה אחרת. תנסו.',
    gr_t_house: 'בית הדיקט', gr_td_house: 'נקו את בית הדיקט: ארבע פלדות. לא את גפן מקרטון.', gr_tm_house: 'נקו את בית הדיקט: ארבע פלדות. לא את גפן מקרטון.', gr_ts_house: 'בית הדיקט. חדר, פינה, חדר. תפגעו בגפן מקרטון ואני מוסיפה לחוב שלו.',
    gr_t_nade: 'רימון', gr_td_nade: 'G זורק לאן שמסתכלים (מבט גבוה, זריקה רחוקה). לתוך הבור.', gr_tm_nade: 'כפתור הרימון. לתוך הבור.', gr_ts_nade: 'הבור. כל מה שבתוכו כבר מת פעם אחת.',
    gr_t_mount: 'מקלע', gr_td_mount: 'E ליד המקלע: עולים עליו.', gr_tm_mount: 'כפתור השימוש ליד המקלע.', gr_ts_mount: 'המקלע. של נובאדי. הוא לא משתמש בו.',
    gr_t_mover: 'מטרה נעה', gr_td_mover: 'פגעו במטרה שנוסעת על המסילה.', gr_tm_mover: 'פגעו במטרה שנוסעת על המסילה.', gr_ts_mover: 'היא זזה. אתם לא. תובילו אותה קצת.',
    gr_t_dismount: 'לרדת', gr_td_dismount: 'E שוב: יורדים מהמקלע.', gr_tm_dismount: 'כפתור השימוש שוב.', gr_ts_dismount: 'עכשיו תעזבו אותו. הוא לא בא איתכם.',
    gr_t_revive: 'להרים חבר', gr_td_revive: 'החזיקו E ליד {n}.', gr_tm_revive: 'החזיקו את כפתור השימוש ליד {n}.', gr_ts_revive: 'הוא למטה. תרימו אותו.', gr_trip: 'אופס. מעדתי על שק חול.',
    gr_t_switch: 'החלפת חבר', gr_td_switch: '1–6 או Tab.', gr_tm_switch: 'נגיעה בפרצוף בפס הצוות.', gr_ts_switch: 'אתם שישה. כל אחד עובד אחרת. תחליפו.',
    gr_t_ab: '{ab} · {n}', gr_td_ab: '{k}: {n}. ואז X.', gr_td_abHere: 'X: היכולת.', gr_tm_ab: 'נגיעה ב{n} בפס, ואז כפתור ה־X.', gr_tm_abHere: 'כפתור ה־X: היכולת.',
    gr_ts_ab_yoav: 'יואב. העין. רואה דרך קירות.', gr_ts_ab_hadar: 'הדר. ריתוק. כולם מורידים ראש.', gr_ts_ab_ido: 'עידו. פוקוס. הזמן מאט, והמטרה הזאת מהירה.',
    gr_ts_ab_gefen: 'גפן. הטיפ. מסמן את מה ששווה כפול.', gr_ts_ab_nehorai: 'נהוראי. חובש. מרים ומרפא את כולם.', gr_ts_ab_dolev: 'דולב. אופס. צרור רימונים. מול הבור, ורק מול הבור.',
    gr_tk_yoav: 'שלוש בתוך הבית. ואחד מקרטון שמסתכל עליי.', gr_tk_hadar: 'אפילו הפלדה מפחדת ממך.', gr_tk_ido: 'אני רואה את הכדורים.', gr_tk_ido2: 'אתה רואה כפול. תשתה מים.',
    gr_tk_gefen: 'צלחת זהב. כמו הרובה.', gr_tk_gefen2: 'גם היא צבועה.', gr_tk_gefenHit: 'כפול! אמרתי לכם.', gr_tk_nehorai: 'מישהו צריך פלסטר? מישהו? אני משתעמם.', gr_tk_dolev: 'אופס.', gr_tk_dolev2: 'בגלל זה קוראים לזה ככה.',
    gr_ok1: 'יפה.', gr_ok2: 'לא רע.', gr_ok3: 'ככה.', gr_ok4: 'נובאדי היה עושה את זה יותר מהר.', gr_ok5: 'הבא.', gr_sk1: 'דילגתם. אני רושמת.',
    gr_gary1: 'גארי סולח לך.', gr_gary2: 'גארי ראה דברים יותר גרועים.', gr_cb1: 'היי! זה הפרצוף שלי!', gr_cb2: 'ארבעים דולר. לחוב.',
    // the course
    gr_k0: 'עכשיו המסלול. הכול ביחד, נגד השעון. פעמון בסוף.', gr_k0b: 'מה מקבל המנצח?', gr_k0c: 'אחוז הנחה על החוב שלך.', gr_k0d: 'אני מתחיל.',
    gr_k_title: 'המסלול', gr_k_go: 'צא!', gr_k_pen: '+{s} שנ׳', gr_k_skipSt: 'דלג על התחנה (+10 שנ׳)',
    gr_s1: 'נתיבים: 5 צלחות', gr_s2: 'קיר הבולים: מעל', gr_s3: 'מחסה: 3 קופצות', gr_s4: 'בית הדיקט: 4 פלדות', gr_s5: 'הבור: רימון', gr_s6: 'מקלע: 2 נעות', gr_s7: 'הפעמון',
    gr_m_gold: 'זהב', gr_m_silver: 'כסף', gr_m_bronze: 'ארד', gr_m_none: 'בלי מדליה', gr_k_time: 'זמן', gr_k_score: 'ניקוד', gr_k_best: 'שיא', gr_k_acc: 'דיוק', gr_k_hits: 'פגיעות',
    gr_k_need: 'זהב {g} · כסף {s} · ארד {b}', gr_k_new: 'שיא חדש!',
    gr_km_gold: 'זהב. אוקיי. אני מודה. התרשמתי.', gr_km_silver: 'כסף. לא רע בכלל.', gr_km_bronze: 'ארד. התנים יורים יותר לאט מזה. אני מקווה.', gr_km_none: 'אוקיי. יש עוד זמן עד חמש.',
    // leave
    gr_l1: 'הוואן מלא דלק. אל תחזירו אותו עם חורים.', gr_l2: 'חורים זה בגלל התנים, לא בגללנו.', gr_l3: 'אז תחזירו אותו בלי תנים.',
    gr_x1: 'לגרוטאות. בחמש. ותזכרו: אף אחד שם לא מכיר אותי.', gr_x2: 'בהצלחה. ותחזירו לי את הוואן.', gr_x3: 'ואת נובאדי?', gr_x4: 'נובאדי נשאר פה.',
    // objectives and prompts
    gr_o_title: 'המוסך של סאני', gr_o_arrive: 'הגעתם', gr_o_wall: 'לקיר התוכנית במשרד: גפן מסביר', gr_o_roam: 'רשות: תסתובבו. אבל לא בלואורייד.', gr_o_bench: 'לשולחן של סאני (עמדה 2): בחרו נשקים',
    gr_o_range: 'למטווח, מאחורי המוסך', gr_o_tut: 'אימון · {n}/{m}', gr_o_course: 'המסלול: נגד השעון', gr_o_leave: 'לוואן: נוסעים לגרוטאות התנים', gr_o_replay: 'רשות: המסלול שוב (העמוד ליד הדלת האחורית)',
    gr_o_rebench: 'רשות: להחליף נשק אצל סאני', gr_o_best: 'השיא: {t} · {m}', gr_o_startC: 'לעמוד ההתחלה ליד הדלת האחורית',
    gr_p_wall: 'התוכנית', gr_p_bench: 'השולחן של סאני', gr_p_course: 'להתחיל את המסלול', gr_p_bell: 'לצלצל בפעמון', gr_p_van: 'לעלות לוואן',
  });
  Object.assign(I18N.en, {
    gr_title: "SUNNY'S GARAGE", gr_sub: 'East LA · 9:00 AM', gr_skip: 'Skip', gr_choose: 'pick one', gr_open: 'OPEN',
    gr_a1: "Easy, Ido! It's a gate, not a runway.", gr_a2: 'I got in, didn\'t I?', gr_a3: 'With an inch to spare on each side. Next time I drive.',
    gr_a4: 'Sunny! My favourite person in America.', gr_a5: 'You owe me money.', gr_a6: 'And still my favourite.',
    gr_a7: 'Wait. "Vega & Nobody". Who\'s Nobody?', gr_a8: 'My partner. Does all the work, never takes a dime.', gr_a9: "So he's like me.", gr_a10: 'No. He pays his debts.',
    gr_a11: 'Hold on. So Nobody is actually… nobody.', gr_a12: "Finally, one of you reads English. Coffee's inside, the wall's ready. And nobody touches the lowrider.",
    gr_a13: "What's a lowrider?", gr_a14: 'The only thing here worth more than you.',
    gr_u_coffee: 'Coffee', gr_u_lift: 'Look under the car', gr_u_radio: 'The radio', gr_u_couch: 'The couch', gr_u_debt: 'The debt board', gr_u_low: 'The lowrider', gr_u_vend: 'Vending machine', gr_u_van: 'The van',
    gr_g_coffee1: 'Is this coffee or engine oil?', gr_g_coffee2: 'Yes.', gr_g_coffee3: 'I can feel my heart in my feet.', gr_g_coffee4: 'That means it works.',
    gr_g_lift1: "There's a bolt here that isn't attached to anything.", gr_g_lift2: "That's a spare. And don't touch the lift button. It has moods.",
    gr_g_radioOff: 'Who turned off my radio?', gr_g_radioOn: 'K-NADA 98.7. The only station in town with no ads. And no listeners.',
    gr_g_couchD: 'The King of the Couch, in a new kingdom. Subjects: three cushions.', gr_g_couch1: 'This couch has seen things.', gr_g_couch2: 'Mostly Nobody, asleep on it.',
    gr_g_debt1: 'Gefen owes: one engine, two doors, "a small loan", another "small loan"…', gr_g_debt2: 'It continues on the back.',
    gr_g_debtG: "That's not debt. That's a long-term investment.", gr_g_debtG2: 'Very long.',
    gr_g_low1: 'I only pressed one button!', gr_g_low2: "I said. Don't. Touch.",
    gr_g_vend1: 'I put in a dollar and nothing came out.', gr_g_vend2: "It hasn't worked since '98. Best earner in the shop.",
    gr_g_van1: 'Plan first. Then we drive.',
    gr_p1: 'Right. Eyes on the wall.', gr_p2: "There's red string. That means it's serious.", gr_p3: 'It means Sunny bought red string.', gr_p3b: 'And you owe me for it.',
    gr_p4: "At THE ORCHID, up in the hills, under a glass greenhouse, there's a cube. The POD.", gr_p5: 'Two point four metres of armoured glass and steel. Inside: cash and gold. Four tonnes.',
    gr_p6: 'And how do we open it?', gr_p7: "We don't. You can't crack it in place. So we take the whole thing.",
    gr_c1: 'Who answers Gefen?', gr_c1a: 'What, in the van?', gr_c1a2: 'The van can barely hold Gefen.', gr_c1b: 'I can lift four tonnes. Emotionally.', gr_c1b2: "That's exactly the strength I need. For a different stage.",
    gr_c1c: 'Four tonnes is about an elephant. I said elephant so Dolev gets it.', gr_c1c2: 'Got it. An elephant of money.',
    gr_p8: 'So what lifts four tonnes through a greenhouse roof?', gr_p9: 'A crane?', gr_p10: 'A helicopter. A heavy one. The Cobras have one. They call it NESHER.',
    gr_p11: 'I flew a helicopter once.', gr_p12: 'In a game.', gr_p13: 'It counts.',
    gr_c2: 'Who answers Ido?', gr_c2a: 'Are we insured for this?', gr_c2a2: 'Insured, no. Assured, yes.', gr_c2b: "A helicopter's just a car with one more axis, right, Ido?", gr_c2b2: 'Two more. But thanks for the faith.',
    gr_c2c: 'I call the window seat.', gr_c2c2: "There's no window. There's a door with a machine gun.",
    gr_p14: "To take their helicopter we need heavy weapons. The Jackals sell them. Today, five o'clock, at the scrapyard.", gr_p15: 'And for the greenhouse roof: charges. Small boom, big hole.',
    gr_p16: 'And the Jackals know you?', gr_p17: 'Nobody here knows me.', gr_p18: 'Nobody knows you.',
    gr_c3: 'And now?', gr_c3a: 'One question: who pays for all this?', gr_c3a2: 'Sunny believes in me.', gr_c3a3: 'Sunny writes it down.',
    gr_c3b: 'And once we have a POD, a helicopter and heavy weapons?', gr_c3b2: "Then we're the third gang in town.", gr_c3c: "What's plan B?", gr_c3c2: "There's no plan B. There's Dolev.", gr_c3c3: "I'm plan B!",
    gr_p19: "Good. Now, my bench. Whoever goes to the Jackals with a water pistol doesn't come back.", gr_p20: 'Then the range. Sunny will teach you. She used to be…', gr_p21: 'I still am.',
    gr_w_title: 'THE PLAN', gr_w_airport: 'VAN DORA', gr_w_garage: "SUNNY'S", gr_w_yard: 'JACKALS', gr_w_tower: 'COBRA TOWER', gr_w_orchid: 'THE ORCHID', gr_w_port: 'THE PORT',
    gr_w_n1: '1. Heavy weapons: Jackals, 5 PM', gr_w_n2: "2. Chopper: the Cobras' NESHER", gr_w_n3: '3. The roof: charges', gr_w_n4: "4. The POD: 4 t. Lift, don't crack", gr_w_n5: 'NO PLAN B', gr_w_n6: 'B = Dolev',
    gr_w_pod: 'THE POD', gr_w_heli: 'NESHER', gr_w_tooth: 'TOOTH', gr_w_queen: 'QUEEN', gr_w_dir: 'THE DIRECTOR?', gr_w_gard: 'GARDENERS', gr_w_99: '99', gr_w_sea: 'PACIFIC',
    gr_d_title: 'GEFEN OWES:', gr_d_l1: 'V8 engine · $2,400', gr_d_l2: 'Two doors · $600', gr_d_l3: '"Small loan" · $1,000', gr_d_l4: 'Another "small loan" · $1,000', gr_d_l5: 'Red string · $4', gr_d_l6: 'Cardboard Gefen · $40', gr_d_tot: 'TOTAL: A LOT',
    gr_sg_office: 'OFFICE', gr_sg_range: 'RANGE', gr_sg_bay1: 'BAY 1', gr_sg_bay2: 'BAY 2', gr_sg_nosmoke: 'NO SMOKING. YES, YOU TOO, NOBODY.', gr_sg_hours: 'OPEN 7–7 · MON–SAT',
    gr_sg_rules: 'RANGE RULES', gr_sg_r1: '1. Shoot steel only', gr_sg_r2: '2. Not Sunny', gr_sg_r3: '3. Gary is fine', gr_sg_r4: '4. Cardboard Gefen: $40', gr_cb: "DON'T SHOOT!", gr_sg_pit: 'THE PIT', gr_sg_best: 'COURSE RECORD',
    gr_b_title: "SUNNY'S BENCH", gr_b_sub: 'Two weapons each · greyed out = at the Jackals', gr_b_slot1: 'Primary', gr_b_slot2: 'Secondary', gr_b_jackals: 'at the Jackals',
    gr_b_dmg: 'Damage', gr_b_rate: 'Rate', gr_b_range: 'Range', gr_b_acc: 'Accuracy', gr_b_mag: 'Magazine', gr_b_hand: 'Handling', gr_b_default: 'Default', gr_b_done: 'Done',
    gr_b_keys: '1–6 member · ←→ slot · ↑↓ weapon · Enter done', gr_b_inuse: 'already in the other slot', gr_b_gold: 'gold', gr_b_frags: 'Frags: {n}',
    gr_b1: "Two each. What's grey is still at the Jackals.", gr_b2: "Mine's gold.", gr_b3: 'Yours is gold paint.', gr_b4: 'To the range. Out back.', gr_bp1: 'Good choice.', gr_bp2: 'Hm. Fine.', gr_bp3: 'Interesting.', gr_bp4: 'He knows what he\'s doing. Sometimes.',
    gr_r1: 'Welcome to the range. Rules: shoot the steel. Not the cardboard. Not me.', gr_r2: 'What about the cardboard Gefen?', gr_r3: 'Especially not him. He cost me forty bucks.',
    gr_t_step: 'Step {n}/{m}', gr_t_skip: 'Skip', gr_t_skipIn: 'Skip in {s}', gr_t_prog: '{n}/{m}',
    gr_t_move: 'Move', gr_td_move: 'WASD to walk. Go to lane 3, by the table.', gr_tm_move: 'Left thumb, left half of the screen: the move stick. Go to lane 3.', gr_ts_move: 'Lane three. By the table. In your own time.',
    gr_t_look: 'Look', gr_td_look: 'Move the mouse (click the game to lock it).', gr_tm_look: 'Drag a finger on the right half of the screen.', gr_ts_look: 'Look around. The berm, the roof, the sky. Nothing will jump you. Yet.',
    gr_t_fire: 'Fire', gr_td_fire: 'Left mouse button fires. Hit the near orange plate.', gr_tm_fire: 'The big red button fires (drag it to steer). Hit the orange plate.', gr_ts_fire: 'Orange is what you shoot. The near plate.',
    gr_t_aim: 'Aim', gr_td_aim: 'Hold the right mouse button to aim, then hit the far plate.', gr_tm_aim: 'The ring button aims (tap on, tap off). Hit the far plate.', gr_ts_aim: "Now the far one. Forty metres. Aim, don't pray.",
    gr_t_reload: 'Reload', gr_td_reload: 'R reloads.', gr_tm_reload: 'The round-arrows button reloads.', gr_ts_reload: 'A full mag before you need it. Not after.',
    gr_t_swap: 'Switch weapon', gr_td_swap: 'Q or the mouse wheel.', gr_tm_swap: 'The gun button switches weapons.', gr_ts_swap: 'You have two. Meet the other one.',
    gr_t_pop: 'Pop-ups', gr_td_pop: 'Three targets stand up. Drop all three.', gr_tm_pop: 'Three targets stand up. Drop all three.', gr_ts_pop: 'These stand up. You knock them down.',
    gr_t_sprint: 'Sprint', gr_td_sprint: 'Hold Shift while moving. Run to the log wall.', gr_tm_sprint: 'Push the stick all the way forward. Run to the log wall.', gr_ts_sprint: "To the log wall. Running. I'm counting.",
    gr_t_vault: 'Vault', gr_td_vault: 'Space at the low wall: over you go.', gr_tm_vault: 'The roll button at the low wall: over you go.', gr_ts_vault: 'Over. Not around. I saw that.',
    gr_t_cover: 'Cover', gr_td_cover: 'C at the concrete blocks: you stick to cover.', gr_tm_cover: 'The crouch button at the blocks: you stick to cover.', gr_ts_cover: 'That concrete loves you. Hug it.',
    gr_t_peek: 'From cover', gr_td_peek: 'In cover, aim or fire to pop up. Drop all three.', gr_tm_peek: 'In cover, AIM or FIRE pops you up. Drop all three.', gr_ts_peek: 'Up, shoot, down. Like at work.',
    gr_t_roll: 'Roll', gr_td_roll: 'Space (away from walls) rolls.', gr_tm_roll: 'The roll button.', gr_ts_roll: 'Roll. Not for style. For bullets.',
    gr_t_melee: 'Melee', gr_td_melee: 'F to strike. Hit Gary.', gr_tm_melee: 'The fist button. Hit Gary.', gr_ts_melee: 'This is Gary. Gary is made of tyres. Hit Gary.',
    gr_t_shoulder: 'Shoulder', gr_td_shoulder: 'V moves the camera to the other shoulder.', gr_tm_shoulder: '', gr_ts_shoulder: 'The world looks different from the left. Try it.',
    gr_t_house: 'The plywood house', gr_td_house: 'Clear the plywood house: four steels. Not the cardboard Gefen.', gr_tm_house: 'Clear the plywood house: four steels. Not the cardboard Gefen.', gr_ts_house: 'The plywood house. Room, corner, room. Hit the cardboard Gefen and it goes on his tab.',
    gr_t_nade: 'Grenade', gr_td_nade: 'G throws where you look (look higher, throw farther). Into the pit.', gr_tm_nade: 'The grenade button. Into the pit.', gr_ts_nade: 'The pit. Everything in there has died once already.',
    gr_t_mount: 'Mounted gun', gr_td_mount: 'E at the gun to take it.', gr_tm_mount: 'The USE button at the gun.', gr_ts_mount: "The MG. Nobody's. He never uses it.",
    gr_t_mover: 'Moving target', gr_td_mover: 'Hit the target running on the rail.', gr_tm_mover: 'Hit the target running on the rail.', gr_ts_mover: "It moves. You don't. Lead it a little.",
    gr_t_dismount: 'Let go', gr_td_dismount: 'E again to let go.', gr_tm_dismount: 'USE again.', gr_ts_dismount: "Now let go of it. It isn't coming with you.",
    gr_t_revive: 'Revive', gr_td_revive: 'Hold E next to {n}.', gr_tm_revive: 'Hold USE next to {n}.', gr_ts_revive: "He's down. Pick him up.", gr_trip: 'Oops. Tripped on a sandbag.',
    gr_t_switch: 'Switch member', gr_td_switch: '1–6 or Tab.', gr_tm_switch: 'Tap a face on the crew strip.', gr_ts_switch: 'There are six of you. Each one works differently. Switch.',
    gr_t_ab: '{ab} · {n}', gr_td_ab: '{k}: {n}. Then X.', gr_td_abHere: 'X: the ability.', gr_tm_ab: 'Tap {n} on the strip, then the X button.', gr_tm_abHere: 'The X button: the ability.',
    gr_ts_ab_yoav: 'Yoav. The Eye. Sees through walls.', gr_ts_ab_hadar: "Hadar. Suppress. Everyone keeps their head down.", gr_ts_ab_ido: 'Ido. Focus. Time slows down, and that target is fast.',
    gr_ts_ab_gefen: "Gefen. The Tip. Marks what's worth double.", gr_ts_ab_nehorai: 'Nehorai. Medic. Picks everyone up and patches them.', gr_ts_ab_dolev: 'Dolev. Oops. A cluster of grenades. Facing the pit, and only the pit.',
    gr_tk_yoav: 'Three in the house. And a cardboard one staring at me.', gr_tk_hadar: 'Even the steel is scared of you.', gr_tk_ido: 'I can see the bullets.', gr_tk_ido2: "You're seeing double. Drink some water.",
    gr_tk_gefen: 'A gold plate. Like the rifle.', gr_tk_gefen2: "That's paint too.", gr_tk_gefenHit: 'Double! Told you.', gr_tk_nehorai: "Anyone need a plaster? Anyone? I'm getting bored.", gr_tk_dolev: 'Oops.', gr_tk_dolev2: "That's why it's called that.",
    gr_ok1: 'Nice.', gr_ok2: 'Not bad.', gr_ok3: 'Like that.', gr_ok4: "Nobody would've done it faster.", gr_ok5: 'Next.', gr_sk1: "Skipped. I'm writing that down.",
    gr_gary1: 'Gary forgives you.', gr_gary2: "Gary's seen worse.", gr_cb1: "Hey! That's my face!", gr_cb2: 'Forty dollars. On the tab.',
    gr_k0: 'Now the course. All of it, against the clock. Bell at the end.', gr_k0b: 'What does the winner get?', gr_k0c: 'One percent off your debt.', gr_k0d: "I'll go first.",
    gr_k_title: 'THE COURSE', gr_k_go: 'GO!', gr_k_pen: '+{s} s', gr_k_skipSt: 'Skip station (+10 s)',
    gr_s1: 'Lanes: 5 plates', gr_s2: 'Log wall: over', gr_s3: 'Cover: 3 pop-ups', gr_s4: 'Plywood house: 4 steels', gr_s5: 'The pit: a grenade', gr_s6: 'MG: 2 movers', gr_s7: 'The bell',
    gr_m_gold: 'GOLD', gr_m_silver: 'SILVER', gr_m_bronze: 'BRONZE', gr_m_none: 'NO MEDAL', gr_k_time: 'Time', gr_k_score: 'Score', gr_k_best: 'Best', gr_k_acc: 'Accuracy', gr_k_hits: 'Hits',
    gr_k_need: 'Gold {g} · silver {s} · bronze {b}', gr_k_new: 'New record!',
    gr_km_gold: "Gold. Okay. I'll admit it. I'm impressed.", gr_km_silver: 'Silver. Not bad at all.', gr_km_bronze: 'Bronze. The Jackals shoot slower than that. I hope.', gr_km_none: "Okay. There's still time before five.",
    gr_l1: "The van's fuelled up. Don't bring it back with holes.", gr_l2: 'Holes would be the Jackals, not us.', gr_l3: 'Then bring it back without Jackals.',
    gr_x1: "To the scrapyard. Five o'clock. And remember: nobody there knows me.", gr_x2: 'Good luck. And bring my van back.', gr_x3: 'And Nobody?', gr_x4: 'Nobody stays here.',
    gr_o_title: "Sunny's garage", gr_o_arrive: 'You made it', gr_o_wall: 'The plan wall in the office: Gefen explains', gr_o_roam: 'Optional: look around. Not the lowrider.', gr_o_bench: "Sunny's bench (bay 2): pick your weapons",
    gr_o_range: 'To the range, out back', gr_o_tut: 'Training · {n}/{m}', gr_o_course: 'The course: against the clock', gr_o_leave: 'To the van: off to JACKAL SALVAGE', gr_o_replay: 'Optional: the course again (the post by the back door)',
    gr_o_rebench: "Optional: change weapons at Sunny's bench", gr_o_best: 'Best: {t} · {m}', gr_o_startC: 'To the start post by the back door',
    gr_p_wall: 'The plan', gr_p_bench: "Sunny's bench", gr_p_course: 'Start the course', gr_p_bell: 'Ring the bell', gr_p_van: 'Get in the van',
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
  const sfx = (name, o, fb) => { if (!window.HAudio || !HAudio.sfx) return; try { if (hasSfx(name)) HAudio.sfx(name, o || {}); else if (fb && hasSfx(fb)) HAudio.sfx(fb, { vol: o && o.vol }); } catch (e) {} };
  const loopH = (name, o) => { try { return window.HAudio && HAudio.loop ? HAudio.loop(name, o) : null; } catch (e) { return null; } };
  const laPose = n => !!(window.HModels && HModels.POSES && HModels.POSES.indexOf(n) >= 0);
  const pose = (rig, n, fb, tm, k) => { try { rig.setPose(laPose(n) ? n : fb, tm, k === undefined ? 1 : k); } catch (e) {} };
  const kit = () => (window.HLAKit && HLAKit.look ? HLAKit : null);
  const IDS = ['yoav', 'hadar', 'ido', 'gefen', 'nehorai', 'dolev'];
  const nameOf = id => tx('gn_n_' + id) !== 'gn_n_' + id ? tx('gn_n_' + id) : (({ he: { yoav: 'יואב', hadar: 'הדר', ido: 'עידו', gefen: 'גפן', nehorai: 'נהוראי', dolev: 'דולב', sunny: 'סאני' }, en: { yoav: 'Yoav', hadar: 'Hadar', ido: 'Ido', gefen: 'Gefen', nehorai: 'Nehorai', dolev: 'Dolev', sunny: 'Sunny' } })[lang()][id] || id);
  const fmtT = s => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1); };

  /* ================================================================ the plan (local metres; origin = HLA.LM.garage, north = -z, never rotated) */
  const PLAN = {
    origin: [1650, 700], size: [68, 76.4], bounds: [-34, -50, 34, 26.4],
    building: [-26, -6, 16, 10], roofY: 5.2, office: [-26, -6, -13, 10], bays: [-13, -6, 16, 10],
    points: {
      forecourt: [0, 0, 17.5], van: [-6.75, 0, 16.2, PI], gate: [-6.75, 0, 25], street: [0, 0, 33], office: [-19.5, 0, 2], wall: [-19.5, 0, -4.3], officeDoor: [-19.5, 0, 10],
      bays: [1.5, 0, 2], bench: [12.5, 0, -4.25], turntable: [12.5, 0.99, -5.42], lift1: [-6.75, 0, 2], lift2: [6.25, 0, 2], backDoor: [0, 0, -6], lowrider: [12.6, 0, 18.4],
      range: [0, 0, -12.5], firingLine: [0, 0, -14.3], lanes: [-8, -4, 0, 4, 8], plates: [-24, -32, -44], rail: [-10, -38.6, 10], berm: [0, 0, -48],
      logWall: [-13.2, 0, -12], cover: [-21.5, 0, -11.6], gary: [-11.6, 0, -20.6], house: [-24.5, 0, -38.8], houseDoor: [-16.2, 0, -34.7],
      pit: [23.5, 0, -38.5], throwLine: [23.5, 0, -27.6], mg: [29, 0, -18], start: [13.2, 0, -8.6], pad: [2, 0, -30], audience: [0, 0, -9.6],
    },
  };
  const P_ = PLAN.points;

  /* ================================================================ the module object */
  const M = {
    active: false, phase: 'off', PLAN, T: { fast: false, bot: false, god: false }, result: null,
    H: null, o: null, scene: null, sp: null, look: null, bd: null, fx: null, t: 0, retries: 0, q: 'high',
    _dispose: [], _uses: [], _choices: [],
  };
  const FAST = () => (M.T.fast ? 6 : 1);

  /* ================================================================ lines: the kit's subtitle line */
  function say(who, key, o) {
    const text = typeof key === 'string' && key.indexOf('gr_') === 0 ? tx(key, o && o.p) : String(key); o = o || {};
    try { if (kit() && HLAKit.say) return HLAKit.say(who, text, o); } catch (e) {}
    try { if (window.HGun && HGun.say) HGun.say(who, text, o); } catch (e) {}
    return clamp(1.15 + String(text).length * 0.058, 1.7, 7) / FAST();
  }

  /* ================================================================ the script runner (the yard's): a list of steps run on the game dt
     ['say', who, key, opts] (waits until the line is over) | ['wait', s] | ['fn', f] | ['cam', shot] | ['until', f]
     | ['choice', titleKey, [[who, key, val]...], f(val)]. Fast mode divides the waits by 6. */
  function Runner(name) { this.name = name; this.list = []; this.i = 0; this.w = 0; this.busy = false; this.choice = null; }
  Runner.prototype.run = function (list) { this.list = list || []; this.i = 0; this.w = 0; this.busy = this.list.length > 0; this.choice = null; };
  Runner.prototype.stop = function () { this.list = []; this.i = 0; this.w = 0; this.busy = false; if (this.choice) { ui.choose(null); this.choice = null; } };
  Runner.prototype.insert = function (steps) { if (steps && steps.length) this.list.splice(this.i, 0, ...steps); };
  Runner.prototype.tick = function (dt) {
    let guard = 0;
    while (this.busy && guard++ < 40) {
      if (this.w > 0) { this.w -= dt; return; }
      if (this.choice) { if (this.choice.val === null) { if (M.T.bot) this.pick(M._botPick === undefined ? 0 : M._botPick); else return; } const c = this.choice; this.choice = null; ui.choose(null); if (c.f) c.f(c.val); continue; }
      if (this.i >= this.list.length) { this.busy = false; return; }
      const s = this.list[this.i++], k = s[0];
      if (k === 'say') { const d = say(s[1], s[2], s[3]); this.w = d + 0.12 / FAST(); dt = 0; }
      else if (k === 'radio') { const d = say(s[1], s[2], { radio: true }); this.w = d + 0.12 / FAST(); dt = 0; }
      else if (k === 'wait') { this.w = s[1] / FAST(); dt = 0; }
      else if (k === 'fn') { try { s[1](); } catch (e) { console.error('HGarage step', e); } }
      else if (k === 'cam') { try { if (window.HGun) HGun.cam(s[1] ? Object.assign({}, s[1]) : null); } catch (e) {} }
      else if (k === 'until') { if (!s[1]()) { this.i--; return; } }
      else if (k === 'choice') { this.choice = { title: s[1], opts: s[2], f: s[3], val: null }; ui.choose(tx(s[1]), s[2].map(q => ({ who: q[0], text: tx(q[1]) })), i => this.pick(i)); }
    }
  };
  Runner.prototype.pick = function (i) { if (!this.choice || this.choice.val !== null) return; const o = this.choice.opts[clamp(i | 0, 0, this.choice.opts.length - 1)]; this.choice.val = o[2] === undefined ? i : o[2]; ui.choose(null); };
  const RUN = new Runner('main'), RUN2 = new Runner('side'); // RUN: films and the pitch; RUN2: gags and remarks (dropped when RUN talks)

  /* ================================================================ the overlay (DOM, class prefix gr): title card, letterbox, choices, skip,
     the tutorial card, the course clock and countdown, the medal card, the bench. Laid out in the stage's 1280 x 720 logical px. */
  const CSS = `
  #gr-ui { position:absolute; inset:0; pointer-events:none; z-index:31; font-family: var(--body, "Rubik", system-ui, sans-serif); color:#f4efe6; }
  #gr-ui kbd { font: 800 12px/1 monospace; color:#ffb547; border:1px solid rgba(255,181,71,.55); border-radius:6px; padding:3px 6px; background:rgba(0,0,0,.25); }
  #gr-ui .gr-card { position:absolute; left:50%; top:30%; transform:translate(-50%,-50%); text-align:center; opacity:0; transition: opacity .6s; }
  #gr-ui .gr-card.on { opacity:1; }
  #gr-ui .gr-card b { display:block; font: 900 62px/1 var(--title, "Secular One", "Rubik", system-ui); color:#ffcf6e; letter-spacing:.05em; text-shadow: 0 3px 0 #3a2208, 0 0 28px rgba(0,0,0,.65); }
  #gr-ui .gr-card i { display:block; margin-top:10px; font: 700 20px/1.2 inherit; font-style:normal; letter-spacing:.12em; text-shadow: 0 2px 8px rgba(0,0,0,.85); }
  #gr-ui .gr-card s { display:block; width:46%; height:3px; margin:12px auto 0; background:linear-gradient(90deg, transparent, #3fc1b0, transparent); text-decoration:none; }
  #gr-ui .gr-lb { position:absolute; left:0; right:0; height:0; background:#000; transition:height .6s; }
  #gr-ui .gr-lb.t { top:0; } #gr-ui .gr-lb.b { bottom:0; } #gr-ui.film .gr-lb { height:8.5%; }
  #gr-ui .gr-flash { position:absolute; left:50%; top:36%; transform:translate(-50%,-50%); font: 900 32px/1 var(--title, "Secular One", system-ui); letter-spacing:.06em; text-shadow:0 0 16px rgba(255,170,60,.9), 0 2px 0 #000; opacity:0; transition: opacity .25s; white-space:nowrap; }
  #gr-ui .gr-flash.on { opacity:1; }
  #gr-ui .gr-choice { position:absolute; left:50%; bottom:23%; transform:translateX(-50%); display:none; flex-direction:column; gap:7px; width:min(62%, 660px); }
  #gr-ui .gr-choice.on { display:flex; }
  #gr-ui .gr-choice h4 { margin:0 0 2px; font: 800 13px/1 inherit; letter-spacing:.16em; color:#ffcf6e; text-align:center; text-shadow:0 1px 4px #000; }
  #gr-ui .gr-choice button { pointer-events:auto; touch-action:none; display:flex; align-items:center; gap:12px; padding:10px 15px; border-radius:12px; border:1px solid rgba(255,255,255,.16); background:rgba(12,14,16,.86); color:#fff; font: 700 17px/1.25 inherit; text-align:start; cursor:pointer; }
  #gr-ui .gr-choice button:hover { border-color:#ffb547; background:rgba(40,30,14,.92); }
  #gr-ui .pf { width:30px; height:30px; flex:none; border-radius:50%; background-color:#333; background-image:var(--img); background-size:var(--fs) 100%; background-position:var(--fx) 30%; box-shadow:0 0 0 2px var(--ac,#fff); }
  #gr-ui .gr-skip { position:absolute; right:3%; bottom:5%; pointer-events:auto; touch-action:none; display:none; padding:8px 16px; border-radius:20px; border:1px solid rgba(255,255,255,.28); background:rgba(10,10,10,.6); color:#fff; font: 700 15px/1 inherit; cursor:pointer; }
  #gr-ui .gr-skip.on { display:block; }
  /* the tutorial card */
  #gr-ui .gr-tut { position:absolute; left:50%; top:112px; transform:translateX(-50%); width:min(46%, 560px); display:none; padding:10px 14px 11px; border-radius:14px; background:linear-gradient(180deg, rgba(14,18,20,.9), rgba(10,12,14,.82)); border:1px solid rgba(63,193,176,.35); box-shadow:0 6px 22px rgba(0,0,0,.45); }
  #gr-ui .gr-tut.on { display:block; }
  #gr-ui .gr-tut header { display:flex; align-items:center; gap:10px; font: 800 12px/1 inherit; letter-spacing:.14em; color:#8fe3d6; }
  #gr-ui .gr-tut header .bar { flex:1; height:4px; border-radius:2px; background:rgba(255,255,255,.12); overflow:hidden; } #gr-ui .gr-tut header .bar u { display:block; height:100%; width:0; background:#3fc1b0; transition:width .3s; }
  #gr-ui .gr-tut h3 { margin:7px 0 4px; font: 800 22px/1.1 var(--title, "Secular One", system-ui); color:#ffcf6e; display:flex; align-items:center; gap:10px; }
  #gr-ui .gr-tut h3 em { font: 800 15px/1 inherit; font-style:normal; color:#fff; padding:3px 8px; border-radius:8px; background:rgba(63,193,176,.25); }
  #gr-ui .gr-tut p { margin:0; font: 600 16px/1.35 inherit; color:#efe9df; }
  #gr-ui .gr-tut .ft { display:flex; justify-content:flex-end; margin-top:7px; min-height:26px; }
  #gr-ui .gr-tut .sk { pointer-events:auto; touch-action:none; padding:5px 12px; border-radius:14px; border:1px solid rgba(255,255,255,.24); background:rgba(255,255,255,.06); color:#fff; font: 700 13px/1 inherit; cursor:pointer; display:flex; gap:7px; align-items:center; }
  #gr-ui .gr-tut .sk[disabled] { opacity:.45; cursor:default; }
  #gr-ui .gr-tut.ok { border-color:#3fc1b0; } #gr-ui .gr-tut.ok h3::after { content:'✓'; color:#3fc1b0; margin-inline-start:auto; font-size:26px; }
  /* the course clock, countdown and medal card */
  #gr-ui .gr-clock { position:absolute; left:50%; top:114px; transform:translateX(-50%); display:none; text-align:center; }
  #gr-ui .gr-clock.on { display:block; }
  #gr-ui .gr-clock b { display:block; font: 900 40px/1 var(--title, "Secular One", system-ui); font-variant-numeric: tabular-nums; letter-spacing:.04em; text-shadow:0 2px 0 #000, 0 0 14px rgba(0,0,0,.6); direction:ltr; }
  #gr-ui .gr-clock i { display:block; font: 700 14px/1.2 inherit; font-style:normal; color:#ffcf6e; text-shadow:0 1px 4px #000; margin-top:3px; }
  #gr-ui .gr-clock .pen { position:absolute; left:100%; top:4px; margin-left:10px; font: 900 20px/1 inherit; color:#ff6a4a; opacity:0; transition:opacity .3s; text-shadow:0 1px 4px #000; white-space:nowrap; } #gr-ui .gr-clock .pen.on { opacity:1; }
  #gr-ui .gr-clock .sk { pointer-events:auto; touch-action:none; margin-top:8px; padding:5px 12px; border-radius:14px; border:1px solid rgba(255,255,255,.24); background:rgba(10,10,10,.55); color:#fff; font: 700 13px/1 inherit; cursor:pointer; display:none; gap:7px; align-items:center; }
  #gr-ui .gr-clock .sk.on { display:inline-flex; }
  #gr-ui .gr-count { position:absolute; left:50%; top:40%; transform:translate(-50%,-50%) scale(1); font: 900 110px/1 var(--title, "Secular One", system-ui); color:#fff; text-shadow:0 0 30px rgba(63,193,176,.9), 0 4px 0 #000; opacity:0; }
  #gr-ui .gr-count.on { opacity:1; animation: grPop .5s ease-out; } @keyframes grPop { from { transform:translate(-50%,-50%) scale(1.6); opacity:.2; } to { transform:translate(-50%,-50%) scale(1); opacity:1; } }
  #gr-ui .gr-medal { position:absolute; left:50%; top:44%; transform:translate(-50%,-50%); display:none; min-width:360px; padding:18px 26px 16px; border-radius:18px; background:rgba(10,12,14,.9); border:1px solid rgba(255,255,255,.16); text-align:center; box-shadow:0 10px 40px rgba(0,0,0,.6); }
  #gr-ui .gr-medal.on { display:block; }
  #gr-ui .gr-medal .md { width:86px; height:86px; margin:0 auto 8px; border-radius:50%; display:flex; align-items:center; justify-content:center; font: 900 38px/1 var(--title, system-ui); color:#2a1a04; box-shadow: inset 0 -6px 0 rgba(0,0,0,.25), 0 0 26px var(--glow, transparent); background: var(--mc, #555); }
  #gr-ui .gr-medal h2 { margin:0; font: 900 34px/1 var(--title, "Secular One", system-ui); letter-spacing:.08em; color: var(--mc, #ddd); }
  #gr-ui .gr-medal .rows { display:grid; grid-template-columns:1fr 1fr; gap:6px 18px; margin:12px 0 6px; font: 700 16px/1.2 inherit; }
  #gr-ui .gr-medal .rows span { color:#a9b4b2; text-align:start; } #gr-ui .gr-medal .rows b { text-align:end; direction:ltr; font-variant-numeric: tabular-nums; }
  #gr-ui .gr-medal .new { color:#3fc1b0; font: 800 15px/1 inherit; letter-spacing:.12em; margin-top:4px; }
  #gr-ui .gr-medal small { display:block; margin-top:6px; color:#8a9391; font: 600 13px/1.2 inherit; }
  /* the bench */
  #gr-ui .gr-bench { position:absolute; inset:0; display:none; pointer-events:none; }
  #gr-ui .gr-bench.on { display:block; }
  #gr-ui .gr-bench .hd { position:absolute; left:24px; top:18px; right:24px; display:flex; align-items:baseline; gap:16px; text-shadow:0 2px 8px #000; }
  #gr-ui .gr-bench .hd b { font: 900 32px/1 var(--title, "Secular One", system-ui); color:#ffcf6e; letter-spacing:.04em; } #gr-ui .gr-bench .hd i { font: 600 15px/1.2 inherit; font-style:normal; color:#e6dfd2; }
  #gr-ui .gr-bench .mem { position:absolute; inset-inline-start:24px; top:76px; width:236px; display:flex; flex-direction:column; gap:6px; }
  #gr-ui .gr-bench .mem button { pointer-events:auto; touch-action:none; display:flex; align-items:center; gap:10px; padding:7px 10px; border-radius:12px; border:1px solid rgba(255,255,255,.12); background:rgba(12,14,16,.8); color:#fff; text-align:start; cursor:pointer; font: 700 15px/1.15 inherit; }
  #gr-ui .gr-bench .mem button.on { border-color:var(--ac,#ffb547); background:rgba(40,32,18,.92); box-shadow:0 0 0 1px var(--ac,#ffb547) inset; }
  #gr-ui .gr-bench .mem button .pf { width:38px; height:38px; } #gr-ui .gr-bench .mem button div { flex:1; min-width:0; } #gr-ui .gr-bench .mem button small { display:block; font: 600 11.5px/1.25 inherit; color:#b8b2a6; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; direction:ltr; text-align:start; }
  #gr-ui .gr-bench .mem kbd { flex:none; }
  #gr-ui .gr-bench .pan { position:absolute; inset-inline-end:24px; top:76px; bottom:22px; width:452px; display:flex; flex-direction:column; gap:8px; padding:12px 14px; border-radius:16px; background:rgba(10,12,14,.86); border:1px solid rgba(255,255,255,.12); pointer-events:auto; }
  #gr-ui .gr-bench .pan h3 { margin:0; display:flex; align-items:center; gap:10px; font: 800 19px/1.1 inherit; } #gr-ui .gr-bench .pan h3 small { font: 600 13px/1.2 inherit; color:#8fe3d6; }
  #gr-ui .gr-bench .slots { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
  #gr-ui .gr-bench .slots button { touch-action:none; padding:8px 10px; border-radius:12px; border:1px solid rgba(255,255,255,.14); background:rgba(255,255,255,.04); color:#fff; text-align:start; cursor:pointer; }
  #gr-ui .gr-bench .slots button.on { border-color:#ffb547; background:rgba(255,181,71,.12); } #gr-ui .gr-bench .slots button span { display:block; font: 700 11px/1 inherit; letter-spacing:.14em; color:#ffcf6e; } #gr-ui .gr-bench .slots button b { display:block; margin-top:5px; font: 800 17px/1.1 inherit; direction:ltr; text-align:start; }
  #gr-ui .gr-bench .list { display:flex; flex-direction:column; gap:3px; overflow:hidden; }
  #gr-ui .gr-bench .list button { touch-action:none; display:grid; grid-template-columns: 1.3fr 1fr 64px; align-items:center; gap:8px; padding:6px 10px; border-radius:9px; border:1px solid transparent; background:rgba(255,255,255,.03); color:#fff; text-align:start; cursor:pointer; font: 700 14px/1.1 inherit; }
  #gr-ui .gr-bench .list button b { direction:ltr; text-align:start; font-weight:800; } #gr-ui .gr-bench .list button i { font-style:normal; color:#b8b2a6; font-size:12.5px; }
  #gr-ui .gr-bench .list button.hi { border-color:rgba(255,181,71,.7); background:rgba(255,181,71,.1); } #gr-ui .gr-bench .list button.cur { box-shadow: inset 3px 0 0 #3fc1b0; } #gr-ui .gr-bench .list button.other { opacity:.55; }
  #gr-ui .gr-bench .list button.lock { opacity:.38; cursor:default; } #gr-ui .gr-bench .list button.lock i { color:#ff9a7a; }
  #gr-ui .gr-bench .list button u { height:5px; border-radius:3px; background:rgba(255,255,255,.12); position:relative; overflow:hidden; } #gr-ui .gr-bench .list button u::after { content:''; position:absolute; inset:0; width:var(--w,0); background:#8fe3d6; }
  #gr-ui .gr-bench .stats { display:grid; grid-template-columns: 82px 1fr 52px; gap:5px 10px; align-items:center; font: 700 13px/1 inherit; padding-top:6px; border-top:1px solid rgba(255,255,255,.08); }
  #gr-ui .gr-bench .stats span { color:#b8b2a6; } #gr-ui .gr-bench .stats em { font-style:normal; direction:ltr; text-align:end; font-variant-numeric: tabular-nums; }
  #gr-ui .gr-bench .stats u { height:8px; border-radius:4px; background:rgba(255,255,255,.1); position:relative; overflow:hidden; } #gr-ui .gr-bench .stats u::after { content:''; position:absolute; inset:0; width:var(--w,0); background:linear-gradient(90deg, #3fc1b0, #ffcf6e); border-radius:4px; transition:width .25s; }
  #gr-ui .gr-bench .stats u.cmp::before { content:''; position:absolute; top:0; bottom:0; left:var(--c,0); width:2px; background:#fff; z-index:1; }
  #gr-ui .gr-bench .note { min-height:16px; font: 600 12.5px/1.2 inherit; color:#ff9a7a; }
  #gr-ui .gr-bench .btns { margin-top:auto; display:flex; gap:8px; align-items:center; } #gr-ui .gr-bench .btns small { flex:1; color:#8a9391; font: 600 11.5px/1.3 inherit; }
  #gr-ui .gr-bench .btns button { touch-action:none; padding:9px 16px; border-radius:12px; border:1px solid rgba(255,255,255,.2); background:rgba(255,255,255,.06); color:#fff; font: 800 15px/1 inherit; cursor:pointer; }
  #gr-ui .gr-bench .btns button.go { background:#ffb547; color:#1a1206; border-color:#ffb547; }
  #gr-ui .gr-bench .wn { position:absolute; left:292px; right:500px; top:84px; text-align:center; text-shadow:0 2px 10px #000; }
  #gr-ui .gr-bench .wn b { display:block; font: 900 34px/1 var(--title, "Secular One", system-ui); direction:ltr; } #gr-ui .gr-bench .wn i { display:block; margin-top:5px; font: 700 15px/1 inherit; font-style:normal; color:#8fe3d6; letter-spacing:.1em; }
  [dir=rtl] #gr-ui .gr-bench .wn, #gr-ui.rtl .gr-bench .wn { left:500px; right:292px; }
  /* phones: the stage scales down, so everything grows */
  #stage.compact #gr-ui .gr-card b { font-size:84px; } #stage.compact #gr-ui .gr-card i { font-size:28px; }
  #stage.compact #gr-ui .gr-choice { width:min(84%, 1000px); bottom:20%; } #stage.compact #gr-ui .gr-choice button { font-size:25px; padding:15px 20px; } #stage.compact #gr-ui .pf { width:44px; height:44px; }
  #stage.compact #gr-ui kbd { display:none; } #stage.compact #gr-ui .gr-skip { font-size:22px; padding:0 22px; min-width:calc(48px * var(--px)); line-height:calc(48px * var(--px) - 2px); }   /* (g10) 48 screen px tall */
  #stage.compact #gr-ui .gr-tut { width:min(50%, 620px); top:172px; left:50%; padding:12px 16px; } /* touch: up top, away from both thumbs (a stray tap must not skip a step) */ #stage.compact #gr-ui .gr-tut header { font-size:16px; } #stage.compact #gr-ui .gr-tut h3 { font-size:28px; } #stage.compact #gr-ui .gr-tut p { font-size:21px; } #stage.compact #gr-ui .gr-tut .sk { font-size:19px; padding:9px 18px; }
  #stage.compact #gr-ui .gr-clock { top:auto; bottom:30%; left:34%; } #stage.compact #gr-ui .gr-clock b { font-size:56px; } #stage.compact #gr-ui .gr-clock i { font-size:19px; } #stage.compact #gr-ui .gr-clock .sk { font-size:19px; padding:9px 18px; }
  #stage.compact #gr-ui .gr-medal { transform:translate(-50%,-50%) scale(1.35); }
  #stage.compact #gr-ui .gr-bench .hd b { font-size:40px; } #stage.compact #gr-ui .gr-bench .hd i { display:none; }
  #stage.compact #gr-ui .gr-bench .mem { width:250px; top:70px; gap:5px; } #stage.compact #gr-ui .gr-bench .mem button { font-size:20px; padding:6px 10px; } #stage.compact #gr-ui .gr-bench .mem button small { display:none; } #stage.compact #gr-ui .gr-bench .mem .pf { width:46px; height:46px; }
  #stage.compact #gr-ui .gr-bench .pan { width:560px; top:70px; bottom:12px; padding:10px 14px; gap:6px; } #stage.compact #gr-ui .gr-bench .pan h3 { font-size:24px; } #stage.compact #gr-ui .gr-bench .pan h3 small { display:none; }
  #stage.compact #gr-ui .gr-bench .slots button b { font-size:21px; } #stage.compact #gr-ui .gr-bench .slots button span { font-size:14px; }
  #stage.compact #gr-ui .gr-bench .list { gap:2px; } #stage.compact #gr-ui .gr-bench .list button { font-size:18px; padding:5px 10px; } #stage.compact #gr-ui .gr-bench .list button i { font-size:15px; }
  #stage.compact #gr-ui .gr-bench .stats { grid-template-columns: 100px 1fr 60px; font-size:16px; gap:4px 10px; } #stage.compact #gr-ui .gr-bench .btns small { display:none; } #stage.compact #gr-ui .gr-bench .btns button { font-size:21px; padding:11px 22px; }
  #stage.compact #gr-ui .gr-bench .wn { left:290px; right:600px; top:76px; } #stage.compact #gr-ui .gr-bench .wn b { font-size:40px; }
  #stage.compact #gr-ui.rtl .gr-bench .wn { left:600px; right:290px; }
  .gn-touch #gr-ui kbd { display:none; }
  `;
  const ui = {
    $: null,
    open(H) {
      if (this.$) this.close();
      if (!document.getElementById('gr-css')) { const st = document.createElement('style'); st.id = 'gr-css'; st.textContent = CSS; document.head.appendChild(st); }
      const host = (H && H.stage) || document.getElementById('stage') || document.body, root = document.createElement('div'); root.id = 'gr-ui'; if (lang() === 'he') root.classList.add('rtl');
      root.innerHTML = '<div class="gr-lb t"></div><div class="gr-lb b"></div><div class="gr-card"><b></b><s></s><i></i></div><div class="gr-flash"></div>' +
        '<div class="gr-tut"><header><span class="n"></span><div class="bar"><u></u></div><span class="pg"></span></header><h3><span class="tt"></span><em></em></h3><p></p><div class="ft"><button class="sk" tabindex="-1"><span></span><kbd>Enter</kbd></button></div></div>' +
        '<div class="gr-clock"><b>0:00.0</b><span class="pen"></span><i></i><button class="sk" tabindex="-1"><span></span><kbd>Enter</kbd></button></div><div class="gr-count"></div>' +
        '<div class="gr-medal"><div class="md"></div><h2></h2><div class="rows"></div><div class="new"></div><small></small></div>' +
        '<div class="gr-bench"></div>' +
        '<div class="gr-choice"><h4></h4>' + [0, 1, 2].map(i => '<button tabindex="-1" data-c="' + i + '"><kbd>' + (i + 1) + '</kbd><i class="pf"></i><span></span></button>').join('') + '</div><button class="gr-skip" tabindex="-1"></button>';
      host.appendChild(root); const q = s => root.querySelector(s);
      this.$ = { root, card: q('.gr-card'), cardB: q('.gr-card b'), cardI: q('.gr-card i'), flash: q('.gr-flash'), choice: q('.gr-choice'), skip: q('.gr-skip'),
        tut: q('.gr-tut'), tutN: q('.gr-tut .n'), tutPg: q('.gr-tut .pg'), tutBar: q('.gr-tut .bar u'), tutT: q('.gr-tut .tt'), tutE: q('.gr-tut h3 em'), tutP: q('.gr-tut p'), tutSk: q('.gr-tut .sk'), tutSkT: q('.gr-tut .sk span'),
        clock: q('.gr-clock'), clockB: q('.gr-clock b'), clockI: q('.gr-clock i'), pen: q('.gr-clock .pen'), clockSk: q('.gr-clock .sk'), clockSkT: q('.gr-clock .sk span'), count: q('.gr-count'), medal: q('.gr-medal'), bench: q('.gr-bench'),
        onPick: null, onSkip: null, onTutSkip: null, onStSkip: null, t: { flash: 0, pen: 0, count: 0, medal: 0 }, k: {} };
      const $ = this.$, tap = (el, f) => el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(e); });
      $.choice.querySelectorAll('button').forEach(b => tap(b, () => { if ($.onPick) $.onPick(+b.dataset.c); }));
      tap($.skip, () => { if ($.onSkip) $.onSkip(); });
      tap($.tutSk, () => { if ($.onTutSkip && !$.tutSk.disabled) $.onTutSkip(); });
      tap($.clockSk, () => { if ($.onStSkip) $.onStSkip(); });
      $.skip.textContent = tx('gr_skip');
    },
    close() { if (!this.$) return; try { this.$.root.remove(); } catch (e) {} this.$ = null; },
    card(on, title, sub) { const $ = this.$; if (!$) return; if (on) { $.cardB.textContent = title; $.cardI.textContent = sub; $.card.classList.add('on'); } else $.card.classList.remove('on'); },
    flash(text, secs, color) { const $ = this.$; if (!$) return; $.flash.textContent = text; $.flash.style.color = color || '#fff'; $.flash.classList.add('on'); $.t.flash = secs || 1.6; },
    film(on) { if (this.$) this.$.root.classList.toggle('film', !!on); },
    skip(on, fn) { const $ = this.$; if (!$) return; $.onSkip = on ? fn : null; $.skip.classList.toggle('on', !!on); },
    choose(title, opts, onPick) { const $ = this.$; if (!$) return; if (!opts) { $.choice.classList.remove('on'); $.onPick = null; return; }
      $.choice.querySelector('h4').textContent = (title || '') + ' · ' + tx('gr_choose'); $.onPick = onPick;
      const VK = window.HVilla && HVilla.kit;
      $.choice.querySelectorAll('button').forEach((b, i) => { const o = opts[i]; b.style.display = o ? '' : 'none'; if (!o) return; b.querySelector('span').textContent = o.text; const pf = b.querySelector('.pf');
        if (o.who && VK && VK.faceCss && IDS.indexOf(o.who) >= 0) { pf.setAttribute('style', VK.faceCss(o.who)); pf.style.display = ''; } else pf.style.display = 'none'; });
      $.choice.classList.add('on'); },
    // the tutorial card: only what changed is written (no per-frame DOM churn)
    tut(on, st) { const $ = this.$; if (!$) return; if (!on) { if ($.k.tut !== 'off') { $.k.tut = 'off'; $.tut.classList.remove('on'); $.onTutSkip = null; } return; }
      const key = [st.n, st.m, st.title, st.hint, st.prog, st.ok ? 1 : 0, st.skipIn, lang()].join('|'); if (key === $.k.tut) return; $.k.tut = key;
      $.tut.classList.add('on'); $.tut.classList.toggle('ok', !!st.ok); $.tutN.textContent = tx('gr_t_step', { n: st.n, m: st.m }); $.tutPg.textContent = ''; $.tutBar.style.width = (clamp((st.n - 1) / st.m, 0, 1) * 100).toFixed(1) + '%';
      $.tutT.textContent = st.title; $.tutE.textContent = st.prog || ''; $.tutE.style.display = st.prog ? '' : 'none'; $.tutP.textContent = st.hint;
      $.tutSk.disabled = st.skipIn > 0; $.tutSkT.textContent = st.skipIn > 0 ? tx('gr_t_skipIn', { s: st.skipIn }) : tx('gr_t_skip'); $.tutSk.style.visibility = st.ok ? 'hidden' : ''; },
    clock(on, time, sub, skipOn) { const $ = this.$; if (!$) return; if (!on) { if ($.k.clock !== 'off') { $.k.clock = 'off'; $.clock.classList.remove('on'); } return; }
      const tt = fmtT(time); if ($.k.clock !== tt) { $.k.clock = tt; $.clock.classList.add('on'); $.clockB.textContent = tt; }
      if ($.k.clockI !== sub) { $.k.clockI = sub; $.clockI.textContent = sub || ''; }
      const sk = skipOn ? 1 : 0; if ($.k.clockSk !== sk) { $.k.clockSk = sk; $.clockSk.classList.toggle('on', !!skipOn); $.clockSkT.textContent = tx('gr_k_skipSt'); } },
    pen(text) { const $ = this.$; if (!$) return; $.pen.textContent = text; $.pen.classList.add('on'); $.t.pen = 1.4; },
    count(text) { const $ = this.$; if (!$) return; $.count.classList.remove('on'); void $.count.offsetWidth; $.count.textContent = text; $.count.classList.add('on'); $.t.count = 0.9; },
    medal(on, r) { const $ = this.$; if (!$) return; if (!on) { $.medal.classList.remove('on'); return; }
      const C = { gold: ['#ffd35a', 'rgba(255,211,90,.55)', '1'], silver: ['#d6dde2', 'rgba(214,221,226,.45)', '2'], bronze: ['#d08a52', 'rgba(208,138,82,.45)', '3'], none: ['#55595c', 'transparent', '–'] }[r.medal] || ['#555', 'transparent', '–'];
      $.medal.style.setProperty('--mc', C[0]); $.medal.style.setProperty('--glow', C[1]); $.medal.querySelector('.md').textContent = C[2]; $.medal.querySelector('h2').textContent = tx('gr_m_' + r.medal);
      $.medal.querySelector('.rows').innerHTML = '<span>' + tx('gr_k_time') + '</span><b>' + fmtT(r.time) + (r.pen ? ' <small style="display:inline;color:#ff6a4a">(+' + r.pen + ')</small>' : '') + '</b><span>' + tx('gr_k_score') + '</span><b>' + r.score + '</b><span>' + tx('gr_k_acc') + '</span><b>' + Math.round(r.acc * 100) + '%</b><span>' + tx('gr_k_best') + '</span><b>' + fmtT(r.best) + '</b>';
      $.medal.querySelector('.new').textContent = r.isBest ? tx('gr_k_new') : ''; $.medal.querySelector('small').textContent = tx('gr_k_need', { g: fmtT(MEDAL.gold), s: fmtT(MEDAL.silver), b: fmtT(MEDAL.bronze) });
      $.medal.classList.add('on'); $.t.medal = 6.5; },
    tick(dt) { const $ = this.$; if (!$) return; const T_ = $.t;
      if (T_.flash > 0) { T_.flash -= dt; if (T_.flash <= 0) $.flash.classList.remove('on'); }
      if (T_.pen > 0) { T_.pen -= dt; if (T_.pen <= 0) $.pen.classList.remove('on'); }
      if (T_.count > 0) { T_.count -= dt; if (T_.count <= 0) $.count.classList.remove('on'); }
      if (T_.medal > 0) { T_.medal -= dt; if (T_.medal <= 0) $.medal.classList.remove('on'); } },
  };
  // 1-3 for the choices, Enter / Space for a film skip, Enter for a tutorial / station skip, the bench keys: a CAPTURE listener on window,
  // acting only while that piece is up, so HGun's crew keys (1-6, Space, ...) never see them then
  function keyCap(e) {
    if (!M.active || !ui.$) return; const $ = ui.$, eat = () => { e.preventDefault(); e.stopPropagation(); };
    if (M.H && M.H.paused) return;
    if (BENCH.on) { const k = e.code; if (/^Digit[1-6]$/.test(k) || k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight' || k === 'Enter' || k === 'NumpadEnter' || k === 'Tab' || k === 'KeyQ' || k === 'KeyE') { eat(); if (!e.repeat || /^Arrow/.test(k)) benchKey(k); } return; }
    if ($.onPick && /^Digit[1-3]$/.test(e.code)) { eat(); if (!e.repeat) $.onPick(+e.code.slice(5) - 1); return; }
    if ($.onSkip && (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && !$.onPick) { eat(); if (!e.repeat) $.onSkip(); return; }
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat) { if ($.onTutSkip && !$.tutSk.disabled && $.tut.classList.contains('on')) { eat(); $.onTutSkip(); return; } if ($.onStSkip && $.clockSk.classList.contains('on')) { eat(); $.onStSkip(); return; } }
  }

  /* ================================================================ the canvas atlas (1024 x 1024, one texture, one draw call for every board and sign)
     the plan wall, the debt board, the range rules, the cardboard Gefen (alpha cut-out) and the small signs, in the player's language */
  const AT = { wall: [0, 0, 1024, 512], debt: [0, 512, 512, 256], rules: [0, 768, 512, 256], cb: [512, 512, 256, 512],
    office: [768, 512, 256, 64], bay1: [768, 576, 256, 64], bay2: [768, 640, 256, 64], range: [768, 704, 256, 64], smoke: [768, 768, 256, 64], hours: [768, 832, 256, 64], pit: [768, 896, 256, 64], sola: [768, 960, 256, 64] };
  const atUV = k => { const r = AT[k]; return [r[0] / 1024, 1 - (r[1] + r[3]) / 1024, (r[0] + r[2]) / 1024, 1 - r[1] / 1024]; };
  // where the six places sit on the map (HLA.LM, map metres; north = -z)
  const MAPPTS = [['airport', 2700, 1250], ['garage', 1650, 700], ['yard', 790, 420], ['tower', 140, -120], ['orchid', -700, -2550], ['port', 300, 3050]];
  const WASH = [[820, -1800], [780, -600], [700, 300], [640, 1400], [520, 2500], [420, 3000]], FWY = [[-3400, 950], [-1500, 820], [-300, 620], [600, 640], [1800, 380], [3400, -200]];
  function drawAtlas(cv) {
    const c = cv.getContext('2d'), R = rng(77), he = lang() === 'he';
    const F = (w, px, fam) => w + ' ' + px + 'px ' + (fam || '"Secular One", "Rubik", "Arial Hebrew", system-ui, sans-serif'), MK = '"Rubik", "Arial Hebrew", system-ui, sans-serif';
    c.clearRect(0, 0, 1024, 1024); c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = he ? 'rtl' : 'ltr';
    const speck = (x, y, w, h, n, col, a, s) => { for (let i = 0; i < n; i++) { c.fillStyle = col.replace('A', (R() * a).toFixed(3)); c.fillRect(x + R() * w, y + R() * h, s * (0.5 + R()), s * (0.5 + R())); } };
    const text = (s, x, y, px, col, w, maxW, fam) => { c.fillStyle = col; c.font = F(w || 900, px, fam); c.fillText(s, x, y, maxW); };
    const wrap = (s, x, y, px, col, maxW, lh, fam, w) => { c.font = F(w || 700, px, fam); const words = String(s).split(' '); let line = '', yy = y; const lines = [];
      for (const wd of words) { const tt = line ? line + ' ' + wd : wd; if (c.measureText(tt).width > maxW && line) { lines.push(line); line = wd; } else line = tt; } if (line) lines.push(line);
      yy = y - (lines.length - 1) * lh / 2; c.fillStyle = col; for (const l of lines) { c.fillText(l, x, yy, maxW); yy += lh; } };
    const rot = (x, y, a, f) => { c.save(); c.translate(x, y); c.rotate(a); f(); c.restore(); };

    /* ---- the plan wall: cork, a hand-drawn map with the six places, polaroids, notes, red string */
    { const [X, Y, W, Hh] = AT.wall; c.fillStyle = '#b4834f'; c.fillRect(X, Y, W, Hh); speck(X, Y, W, Hh, 5200, 'rgba(70,40,15,A)', 0.35, 2.2); speck(X, Y, W, Hh, 2600, 'rgba(240,200,150,A)', 0.25, 1.8);
      // title
      rot(X + 300, Y + 34, -0.02, () => { text(tx('gr_w_title'), 0, 0, 44, '#1b1714', 900, 420); c.strokeStyle = '#1b1714'; c.lineWidth = 4; c.beginPath(); c.moveTo(-140, 24); c.lineTo(150, 22); c.stroke(); });
      // the map: paper, sea, hills, the wash, the 99, downtown, pins
      const mx = X + 30, my = Y + 66, mw = 500, mh = 420; c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(mx + 6, my + 7, mw, mh); c.fillStyle = '#efe6cf'; c.fillRect(mx, my, mw, mh); speck(mx, my, mw, mh, 900, 'rgba(120,100,60,A)', 0.12, 2);
      const S_ = Math.min(mw, mh) / 7600, cx0 = mx + mw / 2 + 10, cz0 = my + mh / 2 - 10, mp = (x, z) => [cx0 + x * S_, cz0 + z * S_];
      { const a = mp(-3500, -3500), b = mp(-3200, 3500); c.fillStyle = '#8fb3c6'; c.fillRect(mx, my, Math.max(0, b[0] - mx), mh); const s2 = mp(-3500, 3350); c.fillRect(mx, s2[1], mw, my + mh - s2[1]);
        c.fillStyle = '#3f6a86'; c.font = F(700, 13, MK); rot(mx + 14, my + mh / 2, -PI / 2, () => c.fillText(tx('gr_w_sea'), 0, 0)); }
      { const a = mp(-3500, -3500), b = mp(3500, -2150); c.fillStyle = 'rgba(150,145,95,.55)'; c.fillRect(Math.max(mx, a[0]), my, mx + mw - Math.max(mx, a[0]), b[1] - my); c.strokeStyle = 'rgba(90,85,50,.45)'; c.lineWidth = 1.2;
        for (let i = 0; i < 26; i++) { const x = mx + 40 + i * 18, y = my + 8 + (i % 3) * 9; c.beginPath(); c.moveTo(x, y + 14); c.lineTo(x + 7, y); c.lineTo(x + 14, y + 14); c.stroke(); } }
      const poly = (pts, col, w, dash) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); pts.forEach((p, i) => { const q = mp(p[0], p[1]); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.stroke(); c.setLineDash([]); };
      poly(WASH, '#5f8fb2', 4); poly(FWY, '#c8553a', 5); { const q = mp(-300, 620); c.fillStyle = '#fff'; c.strokeStyle = '#c8553a'; c.lineWidth = 2; c.beginPath(); c.arc(q[0], q[1] - 16, 12, 0, TAU); c.fill(); c.stroke(); text(tx('gr_w_99'), q[0], q[1] - 15, 12, '#c8553a', 900); }
      { const q = mp(140, -120); c.fillStyle = 'rgba(60,60,70,.55)'; for (let i = 0; i < 12; i++) c.fillRect(q[0] - 18 + (i % 4) * 10, q[1] - 14 + ((i / 4) | 0) * 10, 7, 7); }
      MAPPTS.forEach((p, i) => { const q = mp(p[1], p[2]); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(q[0] + 2, q[1] + 3, 11, 0, TAU); c.fill(); c.fillStyle = p[0] === 'orchid' ? '#7a3fb0' : p[0] === 'garage' ? '#2f8f88' : '#d23a2a'; c.beginPath(); c.arc(q[0], q[1], 11, 0, TAU); c.fill();
        text(String(i + 1), q[0], q[1] + 1, 14, '#fff', 900); const lab = tx('gr_w_' + p[0]); c.font = F(800, 14, MK); const lw = c.measureText(lab).width + 10, ly = q[1] + (p[0] === 'yard' ? -24 : 22);
        c.fillStyle = 'rgba(255,250,235,.92)'; c.fillRect(q[0] - lw / 2, ly - 9, lw, 18); text(lab, q[0], ly + 1, 14, '#1b1714', 800, 200, MK); });
      // the polaroids
      const PH = [['pod', X + 610, Y + 120, -0.06], ['heli', X + 760, Y + 105, 0.05], ['tooth', X + 905, Y + 128, -0.03], ['queen', X + 620, Y + 318, 0.04], ['gard', X + 770, Y + 330, -0.05], ['dir', X + 912, Y + 312, 0.07]];
      const pic = (k) => { // a 116 x 96 picture centred on 0, 0 (drawn, not photographed)
        c.fillStyle = '#2a2e33'; c.fillRect(-58, -58, 116, 96);
        if (k === 'pod') { c.fillStyle = '#3a6a5a'; c.fillRect(-58, -58, 116, 96); c.fillStyle = 'rgba(200,240,255,.45)'; c.fillRect(-30, -40, 60, 60); c.strokeStyle = '#d8e8f0'; c.lineWidth = 3; c.strokeRect(-30, -40, 60, 60); c.fillStyle = '#e8c040'; for (let i = 0; i < 6; i++) c.fillRect(-22 + (i % 3) * 15, -2 - ((i / 3) | 0) * 9, 13, 7); c.fillStyle = '#9adf9a'; c.fillRect(-20, -32, 16, 10); }
        else if (k === 'heli') { c.fillStyle = '#9fb8c8'; c.fillRect(-58, -58, 116, 96); c.fillStyle = '#16181a'; c.beginPath(); c.ellipse(-4, -6, 34, 14, 0, 0, TAU); c.fill(); c.fillRect(20, -10, 36, 6); c.fillRect(-50, -26, 100, 3); c.fillRect(-6, -24, 4, 10); c.fillStyle = '#5adc7a'; c.fillRect(-20, -8, 22, 3); c.fillStyle = '#16181a'; c.fillRect(-22, 8, 3, 8); c.fillRect(10, 8, 3, 8); c.fillRect(-28, 15, 48, 3); }
        else if (k === 'tooth') { c.fillStyle = '#b5703a'; c.fillRect(-58, -58, 116, 96); c.fillStyle = '#5a2a1a'; c.beginPath(); c.ellipse(0, -8, 40, 22, 0, 0, PI); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 7; i++) c.fillRect(-30 + i * 9, -8, 7, 9); c.fillStyle = '#ffd040'; c.fillRect(-3, -8, 7, 9); c.fillRect(15, -8, 7, 9); }
        else if (k === 'queen') { c.fillStyle = '#1a2a1e'; c.fillRect(-58, -58, 116, 96); c.fillStyle = '#4af07a'; c.beginPath(); c.moveTo(-28, 6); c.lineTo(-28, -26); c.lineTo(-14, -10); c.lineTo(0, -32); c.lineTo(14, -10); c.lineTo(28, -26); c.lineTo(28, 6); c.closePath(); c.fill(); c.strokeStyle = '#4af07a'; c.lineWidth = 4; c.beginPath(); c.arc(0, 22, 10, PI, TAU * 0.98); c.stroke(); }
        else if (k === 'gard') { c.fillStyle = '#111'; c.fillRect(-58, -58, 116, 96); c.fillStyle = '#26262a'; c.fillRect(-34, -40, 68, 78); c.fillStyle = '#9a5ad0'; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(-12 + Math.cos(i * 1.26) * 6, -22 + Math.sin(i * 1.26) * 6, 6, 3.5, i * 1.26, 0, TAU); c.fill(); } c.fillStyle = '#e8d8f0'; c.beginPath(); c.arc(-12, -22, 2.5, 0, TAU); c.fill(); }
        else if (k === 'dir') { c.fillStyle = '#3a3a3a'; c.fillRect(-58, -58, 116, 96); c.fillStyle = '#d8d2c4'; c.beginPath(); c.moveTo(-34, -16); c.lineTo(10, -34); c.lineTo(10, 10); c.lineTo(-34, -8); c.closePath(); c.fill(); c.fillRect(-42, -18, 9, 12); text('?', 32, -10, 46, '#ffcf6e', 900); }
      };
      for (const p of PH) rot(p[1], p[2], p[3], () => { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-64, -60, 134, 156); c.fillStyle = '#f6f3ea'; c.fillRect(-68, -66, 136, 156); pic(p[0]); text(tx('gr_w_' + p[0]), 0, 62, 19, '#1b1714', 800, 126, MK); });
      // notes (the plan's four steps, NO PLAN B)
      const NT = [['n1', X + 600, Y + 452, 0.04, '#ffe97a'], ['n2', X + 760, Y + 446, -0.03, '#ffd0e0'], ['n3', X + 912, Y + 452, 0.05, '#c8f0a8'], ['n4', X + 420, Y + 452, -0.04, '#ffe97a'], ['n5', X + 960, Y + 40, 0.08, '#ff9a7a'], ['n6', X + 840, Y + 34, -0.06, '#c8e8ff']];
      for (const n of NT) rot(n[1], n[2], n[3], () => { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-70, -32, 146, 70); c.fillStyle = n[4]; c.fillRect(-74, -36, 146, 68); wrap(tx('gr_w_' + n[0]), -1, -1, 15, '#1b1714', 132, 17, MK, 800); });
      // red string: map pins to the pictures, pushpins at both ends
      const pinAt = k => { const p = MAPPTS.find(q => q[0] === k); return mp(p[1], p[2]); }, phAt = k => { const p = PH.find(q => q[0] === k); return [p[1], p[2] - 62]; };
      c.strokeStyle = '#c4161c'; c.lineWidth = 2.4; c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowOffsetY = 2; c.shadowBlur = 2;
      for (const s of [['orchid', 'pod'], ['tower', 'heli'], ['yard', 'tooth'], ['tower', 'queen'], ['orchid', 'gard'], ['orchid', 'dir']]) { const a = pinAt(s[0]), b = phAt(s[1]); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 30, b[0], b[1]); c.stroke(); }
      c.shadowColor = 'transparent'; for (const p of PH) { c.fillStyle = '#e02a2a'; c.beginPath(); c.arc(p[1], p[2] - 62, 5, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(p[1] - 1.5, p[2] - 63.5, 1.6, 0, TAU); c.fill(); }
    }
    /* ---- the debt board: a whiteboard in three colours of marker */
    { const [X, Y, W, Hh] = AT.debt; c.fillStyle = '#f2f2ee'; c.fillRect(X, Y, W, Hh); c.fillStyle = 'rgba(160,170,180,.25)'; for (let i = 0; i < 9; i++) c.fillRect(X + R() * W, Y + R() * Hh, 60 + R() * 120, 3 + R() * 6);
      text(tx('gr_d_title'), X + W / 2, Y + 30, 32, '#c22a2a', 900, W - 30);
      const L = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6']; L.forEach((k, i) => { const y = Y + 66 + i * 24; c.font = F(700, 18, MK); c.fillStyle = '#1f3c8a'; c.textAlign = he ? 'right' : 'left'; c.fillText(tx('gr_d_' + k), he ? X + W - 24 : X + 24, y, W - 120); c.textAlign = 'center'; });
      c.strokeStyle = '#1f3c8a'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { const x0 = he ? X + 30 + i * 22 : X + W - 120 + i * 22; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x0 + k * 4, Y + 70); c.lineTo(x0 + k * 4, Y + 92); c.stroke(); } c.beginPath(); c.moveTo(x0 - 3, Y + 90); c.lineTo(x0 + 16, Y + 72); c.stroke(); }
      text(tx('gr_d_tot'), X + W / 2, Y + 226, 26, '#1a7a3a', 900, W - 40); c.strokeStyle = '#1a7a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(X + 130, Y + 243); c.lineTo(X + W - 130, Y + 241); c.moveTo(X + 136, Y + 249); c.lineTo(X + W - 136, Y + 248); c.stroke(); }
    /* ---- the range rules: a painted plywood board */
    { const [X, Y, W, Hh] = AT.rules; c.fillStyle = '#c9a872'; c.fillRect(X, Y, W, Hh); speck(X, Y, W, Hh, 800, 'rgba(110,70,30,A)', 0.25, 3); c.fillStyle = '#1f4a46'; c.fillRect(X + 10, Y + 10, W - 20, Hh - 20);
      text(tx('gr_sg_rules'), X + W / 2, Y + 44, 34, '#ffcf6e', 900, W - 40); ['r1', 'r2', 'r3', 'r4'].forEach((k, i) => text(tx('gr_sg_' + k), X + W / 2, Y + 92 + i * 38, 25, '#f4efe6', 800, W - 50, MK)); }
    /* ---- the cardboard Gefen (cut out: the rest of the cell stays transparent) */
    { const [X, Y] = AT.cb, cx = X + 128; c.save(); c.lineJoin = 'round';
      const body = () => { c.beginPath(); c.moveTo(cx - 42, Y + 470); c.lineTo(cx - 36, Y + 300); c.lineTo(cx - 62, Y + 292); c.lineTo(cx - 70, Y + 190); c.lineTo(cx - 92, Y + 150); c.lineTo(cx - 74, Y + 138); c.lineTo(cx - 40, Y + 170); c.lineTo(cx - 34, Y + 140); c.lineTo(cx - 30, Y + 116);
        c.arc(cx, Y + 86, 40, PI * 0.78, PI * 0.22, false); c.lineTo(cx + 34, Y + 140); c.lineTo(cx + 64, Y + 150); c.lineTo(cx + 92, Y + 104); c.lineTo(cx + 108, Y + 112); c.lineTo(cx + 80, Y + 176); c.lineTo(cx + 62, Y + 292); c.lineTo(cx + 36, Y + 300); c.lineTo(cx + 42, Y + 470); c.closePath(); };
      c.fillStyle = '#a57b4c'; body(); c.lineWidth = 16; c.strokeStyle = '#a57b4c'; c.stroke(); c.fill();
      c.fillStyle = '#1f2a44'; c.fillRect(cx - 40, Y + 296, 80, 170); c.fillStyle = '#151d30'; c.fillRect(cx - 3, Y + 320, 6, 146); // jeans
      c.fillStyle = '#e86a2a'; c.beginPath(); c.moveTo(cx - 60, Y + 296); c.lineTo(cx - 66, Y + 160); c.lineTo(cx - 34, Y + 136); c.lineTo(cx + 34, Y + 136); c.lineTo(cx + 62, Y + 160); c.lineTo(cx + 60, Y + 296); c.closePath(); c.fill();
      c.fillStyle = '#ffe9c0'; for (let i = 0; i < 16; i++) { const fx = cx - 50 + (i % 4) * 30 + (i % 2) * 6, fy = Y + 160 + ((i / 4) | 0) * 34; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(fx + Math.cos(k * 1.26) * 5, fy + Math.sin(k * 1.26) * 5, 3.6, 0, TAU); c.fill(); } }
      c.strokeStyle = '#ffd24a'; c.lineWidth = 4; c.beginPath(); c.arc(cx, Y + 136, 24, 0.15 * PI, 0.85 * PI); c.stroke(); // the chain
      c.fillStyle = '#c99063'; c.beginPath(); c.arc(cx, Y + 88, 34, 0, TAU); c.fill(); c.fillRect(cx - 9, Y + 112, 18, 20); // face, neck
      c.fillStyle = '#c99063'; c.beginPath(); c.ellipse(cx + 96, Y + 104, 12, 15, 0.3, 0, TAU); c.fill(); c.fillRect(cx + 92, Y + 82, 7, 18); // the thumbs-up
      c.fillStyle = '#c99063'; c.beginPath(); c.ellipse(cx - 84, Y + 150, 12, 12, 0, 0, TAU); c.fill();
      c.fillStyle = '#1a1410'; c.beginPath(); c.ellipse(cx, Y + 62, 38, 20, 0, PI, TAU); c.fill(); for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(cx - 30 + i * 12, Y + 58, 8, 0, TAU); c.fill(); } // hair
      c.fillStyle = '#111'; c.fillRect(cx - 28, Y + 80, 24, 12); c.fillRect(cx + 4, Y + 80, 24, 12); c.fillRect(cx - 6, Y + 82, 12, 4); c.fillStyle = 'rgba(120,200,255,.6)'; c.fillRect(cx - 25, Y + 82, 8, 3); c.fillRect(cx + 7, Y + 82, 8, 3); // shades
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(cx, Y + 104, 17, 8, 0, 0, PI); c.fill(); c.strokeStyle = '#6a2a1a'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#ffd24a'; c.fillRect(cx + 4, Y + 104, 5, 5);
      c.fillStyle = '#f4efe6'; c.fillRect(cx - 70, Y + 470, 140, 34); c.strokeStyle = '#a57b4c'; c.lineWidth = 4; c.strokeRect(cx - 70, Y + 470, 140, 34); text(tx('gr_cb'), cx, Y + 488, 22, '#c4161c', 900, 130);
      c.restore(); }
    /* ---- small signs */
    const sign = (k, bg, fg, s, px, edge, fam) => { const [X, Y, W, Hh] = AT[k]; c.fillStyle = bg; c.fillRect(X, Y, W, Hh); if (edge) { c.strokeStyle = edge; c.lineWidth = 5; c.strokeRect(X + 5, Y + 5, W - 10, Hh - 10); } text(s, X + W / 2, Y + Hh / 2 + 2, px, fg, 900, W - 24, fam); speck(X, Y, W, Hh, 60, 'rgba(60,40,20,A)', 0.2, 2); };
    sign('office', '#2f8f88', '#f4efe6', tx('gr_sg_office'), 38, '#f4efe6'); sign('bay1', '#f4efe6', '#1b1714', tx('gr_sg_bay1'), 38, '#1b1714'); sign('bay2', '#f4efe6', '#1b1714', tx('gr_sg_bay2'), 38, '#1b1714');
    sign('range', '#ffcf3a', '#1b1714', (he ? '← ' : '') + tx('gr_sg_range') + (he ? '' : ' →'), 38, '#1b1714'); sign('smoke', '#c4161c', '#fff', tx('gr_sg_nosmoke'), 19, '#fff', MK); sign('hours', '#1b1714', '#ffcf6e', tx('gr_sg_hours'), 24, null, MK);
    sign('pit', '#ffcf3a', '#1b1714', '⚠ ' + tx('gr_sg_pit'), 36, '#1b1714');
    { const [X, Y, W, Hh] = AT.sola; c.fillStyle = '#b8141c'; c.fillRect(X, Y, W, Hh); c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.moveTo(X, Y + 46); c.bezierCurveTo(X + 80, Y + 20, X + 170, Y + 70, X + 256, Y + 36); c.stroke(); c.save(); c.direction = 'ltr'; text('SOLA COLA', X + W / 2, Y + 28, 34, '#fff', 900, W - 20, '"Georgia", serif'); c.restore(); }
  }

  /* ================================================================ the build: scene, collision space, static art
     Everything static is merged per material (a handful of draw calls); props go through HLAKit.scatter (instanced);
     the boards and signs are one atlas mesh. sp boxes and the art come from the same calls where it matters. */
  function build(H, q) {
    const T = H.T, K = kit(), scene = new T.Scene(), sp = HGun.space(); q = q || H.q || 'high';
    scene.name = 'garage';
    const geos = {}, G = k => geos[k] || (geos[k] = K.geo());
    const own = []; // geometries / materials / textures this module made (freed in close)
    const B = (x0, z0, x1, z1, o, art, col, rm) => { o = o || {}; const s = sp.box(x0, z0, x1, z1, o); if (art) { const y0 = o.y0 || 0, h = o.h === undefined ? 3 : o.h, g = G(art); if (col) g.col(col); if (rm) g.rm(rm[0], rm[1]); g.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, h, z1 - z0); } return s; };
    const scat = [], P = (name, x, z, h, opts, y, s) => { scat.push({ name, x, y: y || 0, z, h: h || 0, s: s || 1, opts: opts || {} }); };
    const quadY = (g, x0, z0, x1, z1, y) => g.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
    const art = { lights: [] }, hi = q === 'high', lo = q === 'low';
    // soft decals (oil on the concrete, scorch in the pit): one transparent mesh over a 256 px sheet of four blotches, instead of hard dark discs
    const stains = [], stain = (x, z, s, k, y) => stains.push([x, z, s, k | 0, y || 0.02]);
    const [BX0, BZ0, BX1, BZ1] = PLAN.building, RY = PLAN.roofY;
    sp.bounds(-34, -50, 34, 26.4, { yMin: -3 });

    /* ---- ground: the street and the sidewalks (art), the forecourt, the driveway, the bays, the office, the back lot, the range pad */
    quadY(G('asph'), -160, 28.5, 160, 41, 0.004); G('kerb').box(0, 0, 26.95, 320, 0.15, 3.1); G('kerb').box(0, 0, 42.5, 320, 0.15, 3);
    { const g = G('paint'); g.col('#e8e2cc').rm(0.7, 0); for (let x = -156; x < 156; x += 9) g.box(x, 0.006, 34.75, 4.2, 0.004, 0.14); g.col('#d8b43c'); g.box(0, 0.006, 28.8, 316, 0.004, 0.12); g.box(0, 0.006, 40.7, 316, 0.004, 0.12);
      g.col('#bdb7aa').rm(0.85, 0); g.box(-6.75, 0, 26.95, 11.2, 0.152, 3.1, { t: [1, 0.2], tz: -1.2 }); } // the dropped kerb at the gate
    quadY(G('lot'), -34, 10, 34, 25.4, 0.012); quadY(G('asph2'), 16, -6, 34, 10, 0.012); quadY(G('lot'), -34, -6, -26, 10, 0.012); quadY(G('dirt'), -34, -50, 34, -6, 0.01);
    quadY(G('slab'), -13, -6, 16, 10, 0.03); quadY(G('pad'), -11.5, -16.6, 11.5, -6, 0.022);
    // around the lot (beyond the walls): neighbours' asphalt and dirt, so the backdrop's basin never shows next to us
    quadY(G('asph2'), -160, -170, -34, 28.5, -0.01); quadY(G('asph2'), 34, -170, 160, 28.5, -0.01); quadY(G('dirt'), -34, -170, 34, -50, -0.01); quadY(G('asph2'), -160, 43.9, 160, 120, -0.01);
    { const g = G('paint'); // the office floor: retro checker vinyl; the forecourt's painted bays and oil; the lift bays' yellow lines
      for (let x = -26; x < -13; x += 0.6) for (let z = -6; z < 10; z += 0.6) { g.col((Math.round((x + 26) / 0.6) + Math.round((z + 6) / 0.6)) % 2 ? '#d9d2c0' : '#7a3a2e').rm(0.45, 0); quadY(g, x, z, Math.min(x + 0.6, -13), Math.min(z + 0.6, 10), 0.035); }
      g.col('#f0e8d0').rm(0.7, 0); for (const x of [-12.2, -1.3, 1.3, 11.2]) g.box(x, 0.013, 17.6, 0.12, 0.004, 9.4); for (const x of [18, 23, 28, 33]) g.box(x, 0.013, 21.6, 0.12, 0.004, 6.6);
      g.col('#d8b43c'); for (const lx of [-6.75, 6.25]) { g.box(lx - 2.6, 0.034, 2, 0.1, 0.004, 6.2); g.box(lx + 2.6, 0.034, 2, 0.1, 0.004, 6.2); g.box(lx, 0.034, -1.1, 5.3, 0.004, 0.1); g.box(lx, 0.034, 5.1, 5.3, 0.004, 0.1); }
      const R = rng(9); for (let i = 0; i < 22; i++) { const x = R() < 0.5 ? -6.75 + rr(-2, 2) : 6.25 + rr(-2, 2), z = rr(-3, 8), s = 0.5 + R() * 1.1; stain(x, z, s, R() * 4, 0.034); }
      for (let i = 0; i < 12; i++) { const x = rr(-14, 14), z = rr(12, 22), s = 0.5 + R() * 1.2; stain(x, z, s, R() * 4, 0.018); }
      // lane numbers and the firing line on the range pad, the throw line at the pit
      g.col('#f2f0e8').rm(0.7, 0); g.box(0, 0.024, -14.0, 22, 0.004, 0.12); g.col('#d8b43c'); g.box(23.5, 0.014, -28.9, 9, 0.004, 0.14);
      for (let i = 0; i < 5; i++) { const x = P_.lanes[i]; g.col('#f2f0e8'); g.box(x - 0.18, 0.024, -12.9, 0.08, 0.004, 0.55).box(x + 0.18, 0.024, -12.9, 0.08, 0.004, 0.55); for (let k = 0; k <= i; k++) g.box(x - 0.3 + k * 0.15, 0.024, -12.1, 0.07, 0.004, 0.4); } }

    /* ---- the perimeter: block walls with razor wire (west, north, east), chain-link on the street with a sliding gate */
    { const gw = G('block'), g = G('paint'), WH = 2.6, wall = (x0, z0, x1, z1) => { const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, L = ax ? x1 - x0 : z1 - z0;
        sp.box(ax ? x0 : cx - 0.15, ax ? cz - 0.15 : z0, ax ? x1 : cx + 0.15, ax ? cz + 0.15 : z1, { h: 3, mat: 'concrete' }); gw.box(cx, 0, cz, ax ? L : 0.25, WH, ax ? 0.25 : L);
        g.col('#8a857a').rm(0.85, 0).box(cx, WH, cz, ax ? L + 0.02 : 0.33, 0.08, ax ? 0.33 : L + 0.02); g.col('#8a8e90').rm(0.4, 0.9);
        for (let k = 0; k < 2; k++) g.tube(ax ? [[x0, WH + 0.25 + k * 0.16, cz], [x1, WH + 0.25 + k * 0.16, cz]] : [[cx, WH + 0.25 + k * 0.16, z0], [cx, WH + 0.25 + k * 0.16, z1]], 0.018, 3, {});
        if (hi) { if (ax) for (let x = x0 + 0.3; x < x1; x += 0.55) g.tube([[x, WH + 0.2, cz], [x + 0.2, WH + 0.48, cz + 0.12], [x + 0.4, WH + 0.2, cz]], 0.01, 3, {}); else for (let z = z0 + 0.3; z < z1; z += 0.55) g.tube([[cx, WH + 0.2, z], [cx + 0.12, WH + 0.48, z + 0.2], [cx, WH + 0.2, z + 0.4]], 0.01, 3, {}); }
        g.col('#5e5a52').rm(0.9, 0); const n = Math.max(1, Math.round(L / 4)); for (let i = 0; i <= n; i++) { const u = i / n; g.box(ax ? x0 + L * u : cx, 0, ax ? cz : z0 + L * u, 0.4, WH + 0.12, 0.4); } };
      wall(-34.15, -50.15, -34.15, 25.2); wall(34.15, -50.15, 34.15, 25.2); wall(-34.15, -50.15, 34.15, -50.15);
      // the street fence: chain-link on posts, the gate opening x -12.4 .. -1.1 (a sliding leaf, see makeGate)
      const gc = G('chain'), FH = 2.2, fence = (x0, x1) => { sp.box(x0, 25.05, x1, 25.35, { h: 2.6, mat: 'metal', see: true, shoot: true }); g.col('#8e9296').rm(0.45, 0.85);
        for (let x = x0; x <= x1 + 0.01; x += 2.5) g.tube([[x, 0, 25.2], [x, FH + 0.3, 25.2]], 0.035, 6, {}); g.tube([[x0, FH, 25.2], [x1, FH, 25.2]], 0.025, 5, {}); g.tube([[x0, 0.12, 25.2], [x1, 0.12, 25.2]], 0.02, 5, {});
        gc.quad([x0, 0.08, 25.2], [x1, 0.08, 25.2], [x1, FH, 25.2], [x0, FH, 25.2]); };
      fence(-34, -12.4); fence(-1.1, 34); g.col('#3c4044').rm(0.5, 0.8); for (const x of [-12.55, -0.95]) g.box(x, 0, 25.2, 0.22, 2.8, 0.22);
      sp.box(-12.4, 25.0, -1.1, 25.4, { h: 2.6, mat: 'metal', see: true, shoot: true, tag: 'gate' }); }

    /* ---- the building: stucco outside (a teal band, Sunny's colours), painted block inside, a parapet with the sign, openings for two bay doors,
       the office door and windows, the back door; a tar roof on steel joists; the office has a drop ceiling at 3.2 m */
    const EXT = '#e6d2b0', INB = '#cfcbc2', INO = '#e6dec6', TEAL = '#2f8f88';
    const seg = (ax, a0, a1, c, y0, h, out, inCol, extK) => { if (a1 - a0 < 0.01 || h <= 0) return; const L = a1 - a0, m = (a0 + a1) / 2, t = 0.125, ge = G(extK || 'stucco'), gi = G('paint');
      if (ax) { ge.box(m, y0, c + out * t / 2, L, h, t); gi.col(inCol).rm(0.9, 0).box(m, y0, c - out * t / 2, L, h, t); } else { ge.box(c + out * t / 2, y0, m, t, h, L); gi.col(inCol).rm(0.9, 0).box(c - out * t / 2, y0, m, t, h, L); } };
    const wcol = (ax, a0, a1, c, y0, h, o) => { if (a1 - a0 < 0.01) return; sp.box(ax ? a0 : c - 0.125, ax ? c - 0.125 : a0, ax ? a1 : c + 0.125, ax ? c + 0.125 : a1, Object.assign({ y0, h, mat: 'concrete' }, o || {})); };
    const wall = (ax, a0, a1, c, out, inCol, holes) => { // holes: [[a0, a1, y0, y1, kind: 'door' | 'win']] along the wall
      let a = a0; holes = (holes || []).slice().sort((p, q) => p[0] - q[0]);
      for (const ho of holes) { seg(ax, a, ho[0], c, 0, RY, out, inCol); wcol(ax, a, ho[0], c, 0, RY); seg(ax, ho[0], ho[1], c, ho[3], RY - ho[3], out, inCol); wcol(ax, ho[0], ho[1], c, ho[3], RY - ho[3]);
        if (ho[2] > 0) { seg(ax, ho[0], ho[1], c, 0, ho[2], out, inCol); wcol(ax, ho[0], ho[1], c, 0, ho[2]); }
        if (ho[4] === 'win') { const gg = G('glass'); if (ax) gg.box((ho[0] + ho[1]) / 2, ho[2], c, ho[1] - ho[0], ho[3] - ho[2], 0.03); else gg.box(c, ho[2], (ho[0] + ho[1]) / 2, 0.03, ho[3] - ho[2], ho[1] - ho[0]); wcol(ax, ho[0], ho[1], c, ho[2], ho[3] - ho[2], { mat: 'glass', see: true });
          const g = G('paint'); g.col('#3a3c3e').rm(0.45, 0.7); const fr = (x, y, z, w, h, d) => g.box(x, y, z, w, h, d); if (ax) { fr((ho[0] + ho[1]) / 2, ho[2] - 0.06, c, ho[1] - ho[0] + 0.1, 0.08, 0.32); fr((ho[0] + ho[1]) / 2, ho[3], c, ho[1] - ho[0] + 0.1, 0.06, 0.28); for (let x = ho[0]; x <= ho[1] + 0.01; x += (ho[1] - ho[0]) / Math.max(1, Math.round((ho[1] - ho[0]) / 1.3))) fr(x, ho[2], c, 0.06, ho[3] - ho[2], 0.1); }
          else { fr(c, ho[2] - 0.06, (ho[0] + ho[1]) / 2, 0.32, 0.08, ho[1] - ho[0] + 0.1); fr(c, ho[3], (ho[0] + ho[1]) / 2, 0.28, 0.06, ho[1] - ho[0] + 0.1); } }
        a = ho[1]; }
      seg(ax, a, a1, c, 0, RY, out, inCol); wcol(ax, a, a1, c, 0, RY); };
    // south (street side): the office window, door, window; the bays' two doors
    wall(true, BX0 - 0.125, -13.125, BZ1, 1, INO, [[-25, -21, 0.95, 2.45, 'win'], [-20.2, -18.8, 0, 2.25, 'door'], [-17.6, -14, 0.95, 2.45, 'win']]);
    wall(true, -13.125, BX1 + 0.125, BZ1, 1, INB, [[-10, -3.5, 0, 4.2, 'door'], [3, 9.5, 0, 4.2, 'door']]);
    // north: the back door into the range; west, east; the office / bays partition with its door near the front
    wall(true, BX0 - 0.125, BX1 + 0.125, BZ0, -1, INB, [[-1, 1, 0, 2.3, 'door'], [-21.7, -17.3, 1.4, 2.2, 'win']]);
    wall(false, BZ0, BZ1, BX0, -1, INO, [[2, 4.2, 1.1, 2.3, 'win']]); wall(false, BZ0, BZ1, BX1, 1, INB, [[-2, 2, 1.6, 3.2, 'win']]);
    { seg(false, BZ0 + 0.125, BZ1 - 0.125, -13, 0, 3.2, 1, INB, 'paint'); G('paint').col(INO); seg(false, BZ0 + 0.125, BZ1 - 0.125, -13, 3.2, RY - 3.2, 1, INB, 'paint'); } // (both faces painted inside)
    wcol(false, BZ0, 6.4, -13, 0, RY); wcol(false, 7.8, BZ1, -13, 0, RY); wcol(false, 6.4, 7.8, -13, 2.3, RY - 2.3);
    // the parapet on the street face and the teal band, the roof slab, joists, the office drop ceiling
    { const g = G('stucco'); g.box(-5, RY, BZ1 + 0.06, 42.5, 1.25, 0.25); const gp = G('paint'); gp.col(TEAL).rm(0.7, 0.05); gp.box(-5, 0, BZ1 + 0.135, 42.5, 0.75, 0.02).box(-5, RY + 1.08, BZ1 + 0.2, 42.7, 0.17, 0.12);
      gp.box(BX0 - 0.135, 0, 2, 0.02, 0.75, 16.25).box(BX1 + 0.135, 0, 2, 0.02, 0.75, 16.25).box(-5, 0, BZ0 - 0.135, 42.5, 0.75, 0.02);
      gp.col('#4a4846').rm(0.95, 0).box(-5, RY, 2, 42.6, 0.28, 16.6); gp.col('#7a7468').rm(0.9, 0).box(-5, RY + 0.28, 2, 42.4, 0.05, 16.4); // the tar roof, its gravel top
      gp.col('#3a3e42').rm(0.5, 0.7); for (let x = -12; x < 16; x += 3.2) gp.box(x, RY - 0.42, 2, 0.16, 0.42, 16); for (let x = -25; x < -13; x += 3) gp.box(x, RY - 0.3, 2, 0.12, 0.3, 16);
      gp.col('#e8e6e0').rm(0.85, 0).box(-19.5, 3.2, 2, 12.75, 0.05, 15.75); gp.col('#b8b4aa'); for (let x = -25.4; x < -13; x += 1.2) gp.box(x, 3.18, 2, 0.04, 0.02, 15.75); for (let z = -5.4; z < 10; z += 1.2) gp.box(-19.5, 3.18, z, 12.75, 0.02, 0.04);
      gp.col('#fff8e8').rm(0.5, 0, 1.6, 0); for (const x of [-23.1, -16.5]) for (const z of [-3, 2.4, 7.2]) gp.box(x, 3.15, z, 1.15, 0.04, 0.55); // ceiling panels (lit)
      // AC units and a vent on the roof (seen from the range and the street)
      gp.col('#b8bcbc').rm(0.5, 0.6).box(-20, RY + 0.33, -1, 1.6, 0.9, 1.2).box(4, RY + 0.33, 0, 1.6, 0.9, 1.2); gp.col('#2a2c2e').box(-20, RY + 1.2, -1, 0.9, 0.04, 0.9).box(4, RY + 1.2, 0, 0.9, 0.04, 0.9); gp.col('#9a9e9e').cyl(9, RY + 0.33, 5, 0.3, 0.3, 0.8, 10); }
    // the bay doors: rolled up drums, guides; the office's glass door (open), the back door (a steel door, open)
    { const g = G('paint'); for (const d of [[-10, -3.5], [3, 9.5]]) { const cx = (d[0] + d[1]) / 2, w = d[1] - d[0]; g.col('#9aa0a4').rm(0.45, 0.8); g.push().tr(d[0] - 0.05, 4.62, BZ1 - 0.45).rz(-PI / 2).cyl(0, 0, 0, 0.34, 0.34, w + 0.1, 14, { caps: 'bt' }).pop();
        g.col('#3a3e42').box(cx, 4.2, BZ1 - 0.2, w + 0.3, 0.08, 0.32); for (const x of [d[0] - 0.06, d[1] + 0.06]) g.box(x, 0, BZ1 - 0.2, 0.12, 4.3, 0.16); g.col('#d8b43c').rm(0.7, 0).box(cx, 0.03, BZ1, w, 0.006, 0.2); }
      g.col('#3a3c3e').rm(0.4, 0.7); g.push().tr(-20.2, 0, BZ1 - 0.06).ry(-1.25).box(0.7, 0, 0, 1.4, 2.2, 0.05).pop(); G('glass').push().tr(-20.2, 0, BZ1 - 0.06).ry(-1.25).box(0.7, 0.15, 0, 1.2, 1.9, 0.02).pop();
      g.col('#5a6e78').rm(0.5, 0.6); g.push().tr(1, 0, BZ0 - 0.06).ry(-1.2).box(-1, 0, 0, 2, 2.25, 0.06).pop(); g.col('#cfd2d4').box(-0.9, 1.0, BZ0 - 0.4, 0.05, 0.05, 0.25); }

    /* ---- the office: the plan wall (frame + shelf), the desk, the couch, the coffee counter, the fridge, cabinets, the water cooler */
    { const g = G('paint');
      g.col('#5a3a22').rm(0.7, 0); g.box(-19.5, 0.78, BZ0 + 0.16, 4.7, 0.08, 0.06).box(-19.5, 3.02, BZ0 + 0.16, 4.7, 0.08, 0.06).box(-21.82, 0.78, BZ0 + 0.16, 0.08, 2.32, 0.06).box(-17.18, 0.78, BZ0 + 0.16, 0.08, 2.32, 0.06);
      g.col('#3a2a1a').box(-19.5, 0.72, BZ0 + 0.3, 2.2, 0.04, 0.3); g.col('#c4161c').rm(0.5, 0.1).box(-19.9, 0.76, BZ0 + 0.3, 0.12, 0.03, 0.03); g.col('#1f3c8a').box(-19.6, 0.76, BZ0 + 0.28, 0.12, 0.03, 0.03); g.col('#1a7a3a').box(-19.3, 0.76, BZ0 + 0.31, 0.12, 0.03, 0.03);
      // the desk with a screen, keyboard, papers, a mug; the chair
      B(-17.6, 5.55, -14.4, 6.45, { h: 0.78, cover: 'low', mat: 'wood' }); g.col('#6e4a2e').rm(0.6, 0).box(-16, 0.72, 6, 3.2, 0.06, 0.9); g.col('#4a3020').box(-16, 0, 6.38, 3.1, 0.72, 0.04).box(-17.55, 0, 6, 0.06, 0.72, 0.85).box(-14.45, 0, 6, 0.06, 0.72, 0.85);
      g.col('#1c1e20').rm(0.4, 0.3).box(-16.2, 0.78, 6.15, 0.6, 0.42, 0.06).box(-16.2, 0.78, 6.18, 0.1, 0.1, 0.18); g.col('#4a8ab0').rm(0.3, 0, 1.4, 0).box(-16.2, 0.83, 6.115, 0.54, 0.34, 0.01);
      g.col('#2a2c2e').rm(0.5, 0.2).box(-16.2, 0.78, 5.8, 0.48, 0.02, 0.16); g.col('#f2efe6').rm(0.9, 0).box(-15.2, 0.78, 5.85, 0.3, 0.01, 0.4).box(-15.0, 0.79, 5.9, 0.3, 0.01, 0.4); g.col('#c4161c').rm(0.4, 0.1).cyl(-14.8, 0.78, 6.1, 0.045, 0.045, 0.1, 10);
      g.col('#202224').rm(0.5, 0.3).cyl(-16.1, 0, 5.0, 0.3, 0.05, 0.08, 8).cyl(-16.1, 0.08, 5.0, 0.03, 0.03, 0.38, 6); g.col('#3a2a20').rm(0.6, 0).box(-16.1, 0.46, 5.0, 0.5, 0.08, 0.5).box(-16.1, 0.5, 4.78, 0.5, 0.55, 0.06);
      // the couch on the west wall: worn brown vinyl, three cushions
      B(-25.875, 1.5, -24.95, 4.5, { h: 0.85, cover: 'low', mat: 'wood' }); g.col('#5a3a26').rm(0.55, 0.05).box(-25.45, 0, 3, 0.9, 0.42, 3).box(-25.75, 0.42, 3, 0.25, 0.5, 3).box(-25.45, 0.42, 1.6, 0.9, 0.2, 0.2).box(-25.45, 0.42, 4.4, 0.9, 0.2, 0.2);
      g.col('#6a4630'); for (const z of [2.05, 3, 3.95]) g.box(-25.35, 0.42, z, 0.62, 0.12, 0.88); g.col('#b8462a').box(-25.6, 0.5, 4.0, 0.16, 0.35, 0.35);
      // the coffee counter, the machine, mugs, a microwave; the fridge
      B(-25.875, -5.875, -25.2, -2.9, { h: 0.92, cover: 'low', mat: 'wood' }); g.col('#8a6a4a').rm(0.7, 0).box(-25.54, 0, -4.39, 0.62, 0.88, 2.96); g.col('#cfc8b8').rm(0.4, 0.1).box(-25.54, 0.88, -4.39, 0.68, 0.04, 3.0);
      g.col('#2a2c2e').rm(0.35, 0.6).box(-25.6, 0.92, -4.8, 0.38, 0.5, 0.34); g.col('#9a9ea2').box(-25.45, 0.95, -4.8, 0.14, 0.12, 0.12); g.col('#ff4a2a').rm(0.4, 0, 2, 0).box(-25.41, 1.3, -4.68, 0.01, 0.03, 0.03);
      g.col('#e8e4da').rm(0.5, 0); for (const z of [-4.2, -4.05, -3.9]) g.cyl(-25.5, 0.92, z, 0.04, 0.04, 0.1, 8); g.col('#d8d8d0').rm(0.4, 0.3).box(-25.55, 0.92, -3.3, 0.45, 0.3, 0.5);
      B(-25.875, -2.75, -25.05, -1.95, { h: 1.85, cover: 'high', mat: 'metal' }); g.col('#e4e2da').rm(0.4, 0.2).box(-25.46, 0, -2.35, 0.78, 1.82, 0.76); g.col('#9a9ea2').box(-25.05, 0.9, -2.05, 0.03, 0.6, 0.04);
      g.col('#ffcf3a').rm(0.7, 0).box(-25.06, 1.3, -2.4, 0.005, 0.12, 0.12); g.col('#4a8ab0').box(-25.06, 1.5, -2.55, 0.005, 0.12, 0.1);
      // filing cabinets and a water cooler by the partition, a calendar, a framed photo, a plant
      B(-13.95, -5.875, -13.25, -4.3, { h: 1.35, cover: 'high', mat: 'metal' }); g.col('#7a8478').rm(0.5, 0.5).box(-13.6, 0, -5.1, 0.68, 1.33, 1.5); g.col('#c8ccc8'); for (let k = 0; k < 4; k++) g.box(-13.95, 0.22 + k * 0.32, -5.1, 0.02, 0.03, 0.2);
      g.col('#5a96c8').rm(0.2, 0).cyl(-14.1, 1.0, -3.6, 0.15, 0.15, 0.45, 10); g.col('#e8e8e2').rm(0.5, 0).box(-14.1, 0, -3.6, 0.34, 1.0, 0.34);
      g.col('#f4efe6').rm(0.9, 0).box(-25.86, 1.4, 6.5, 0.02, 0.6, 0.45); g.col('#c4161c').box(-25.85, 1.85, 6.5, 0.02, 0.12, 0.45);
      g.col('#2a2c2e').box(-13.14, 1.5, 8.6, 0.03, 0.5, 0.7); g.col('#b89a60').box(-13.16, 1.55, 8.6, 0.01, 0.4, 0.6);
      g.col('#8a5a3a').rm(0.8, 0).cyl(-14, 0, 9.4, 0.22, 0.18, 0.4, 10); }
    /* ---- the bays: the two lifts, tool chests, the compressor, the tyre rack, an engine on a stand, the radio, SUNNY'S BENCH with its pegboard and turntable */
    { const g = G('paint');
      for (const lx of [-6.75, 6.25]) for (const dx of [-2.1, 2.1]) { const x = lx + dx; sp.box(x - 0.2, 1.75, x + 0.2, 2.25, { h: 3.6, cover: 'high', mat: 'metal' }); g.col('#c4302a').rm(0.45, 0.6).box(x, 0, 2, 0.36, 3.55, 0.42); g.col('#2a2c2e').box(x, 0, 2, 0.6, 0.06, 0.7).box(x, 3.55, 2, 0.4, 0.08, 0.46);
        g.col('#d8b43c').rm(0.6, 0.4); for (let k = 0; k < 6; k++) g.box(x, 0.4 + k * 0.5, 2 + (dx > 0 ? -0.22 : 0.22), 0.3, 0.06, 0.02); }
      g.col('#2a2c2e').rm(0.5, 0.6); for (const dz of [-1, 1]) { g.box(-6.75 - 1.1, 1.62, 2 + dz * 0.9, 1.9, 0.08, 0.16).box(-6.75 + 1.1, 1.62, 2 + dz * 0.9, 1.9, 0.08, 0.16); g.box(6.25 - 1.15, 0.08, 2 + dz * 0.95, 1.8, 0.08, 0.16).box(6.25 + 1.15, 0.08, 2 + dz * 0.95, 1.8, 0.08, 0.16); }
      g.col('#3a3a3a').box(4.15 - 0.05, 3.5, 2, 4.3, 0.12, 0.12); g.box(-8.85 - 0.05, 3.5, 2, 4.3, 0.12, 0.12); // the lifts' top bars
      const chest = (x, z, w, h, col) => { sp.box(x - w / 2, z - 0.33, x + w / 2, z + 0.33, { h, cover: h < 1.2 ? 'low' : 'high', mat: 'metal' }); g.col(col).rm(0.35, 0.55).box(x, 0.1, z, w, h - 0.1, 0.62); g.col('#c8ccd0'); const n = Math.max(3, Math.round(h / 0.18)); for (let k = 1; k < n; k++) g.box(x, 0.1 + k * (h - 0.1) / n, z + 0.315, w * 0.92, 0.012, 0.015); g.col('#2a2a2a').rm(0.6, 0.2); for (const dx of [-w / 2 + 0.08, w / 2 - 0.08]) g.cyl(x + dx, 0, z, 0.05, 0.05, 0.1, 6); };
      chest(-11.2, -5.4, 1.4, 1.15, '#c4302a'); chest(-9.6, -5.4, 1.0, 1.55, '#c4302a'); chest(2.4, -5.4, 1.2, 1.0, '#2a5a9a'); g.col('#6a6e72').rm(0.5, 0.5).box(-11.2, 1.15, -5.4, 1.2, 0.04, 0.5);
      // the radio on the blue chest (the gag), an old boombox
      g.col('#1c1e20').rm(0.4, 0.4).box(2.4, 1.0, -5.45, 0.62, 0.3, 0.2); g.col('#9a9ea2').cyl(2.22, 1.15, -5.34, 0.08, 0.08, 0.01, 12).cyl(2.58, 1.15, -5.34, 0.08, 0.08, 0.01, 12); g.box(2.4, 1.3, -5.45, 0.5, 0.03, 0.03); art.radio = [2.4, 1.15, -5.3];
      // the compressor, hoses, the tyre rack, an engine on a stand, an oil drain, a creeper, a jack, a fan
      sp.circle(14.8, 8.8, 0.55, { h: 1.1, cover: 'low', mat: 'metal' }); g.col('#c4302a').rm(0.4, 0.5).push().tr(14.8, 0.55, 8.8).rx(PI / 2).cyl(0, -0.6, 0, 0.38, 0.38, 1.2, 12, { caps: 'bt' }).pop(); g.col('#2a2c2e').box(14.8, 0.95, 8.8, 0.5, 0.35, 0.4); g.col('#1a1a1a').tube([[14.5, 0.9, 8.4], [13.2, 0.02, 7.9], [12, 0.02, 8.6], [11.5, 0.5, 9.4]], 0.02, 5, {});
      B(15.0, -4.5, 15.85, 3.5, { h: 2.6, cover: 'high', mat: 'metal' }); g.col('#4a4e52').rm(0.5, 0.7); for (const y of [0.3, 1.3, 2.3]) g.box(15.42, y, -0.5, 0.8, 0.05, 8); for (const z of [-4.4, -0.5, 3.4]) g.box(15.42, 0, z, 0.8, 2.6, 0.06);
      for (const y of [0.33, 1.33]) for (let z = -4; z < 3.2; z += 0.36) { g.col('#1a1a1c').rm(0.85, 0).push().tr(15.4, y + 0.32, z).rz(PI / 2).cyl(0, -0.11, 0, 0.32, 0.32, 0.22, 12, { caps: 'bt' }).pop(); }
      sp.circle(1.5, 5.2, 0.6, { h: 1.1, cover: 'low', mat: 'metal' }); g.col('#3a3c3e').rm(0.5, 0.7).cyl(1.5, 0, 5.2, 0.5, 0.5, 0.06, 4).cyl(1.5, 0.06, 5.2, 0.06, 0.06, 0.7, 6); g.col('#6a6e72').rm(0.4, 0.8).box(1.5, 0.72, 5.2, 0.7, 0.45, 0.55); g.col('#4a4e52').box(1.5, 1.17, 5.2, 0.5, 0.18, 0.35).box(1.15, 0.8, 5.2, 0.12, 0.3, 0.5);
      g.col('#d8b43c').rm(0.5, 0.3).cyl(-3.2, 0, -1.5, 0.3, 0.3, 0.12, 10); g.col('#2a2c2e').box(-2, 0.02, 6.5, 0.45, 0.08, 1.1); g.col('#c4302a').rm(0.4, 0.5).box(10.6, 0, 6.2, 0.35, 0.2, 1.1);
      // SUNNY'S BENCH: a heavy steel-topped bench, a pegboard of outlined tools, a vise, a lamp, cans, the turntable (its platter is a moving part)
      B(10.2, BZ0 + 0.125, 14.8, BZ0 + 0.95, { h: 0.95, cover: 'low', mat: 'metal' }); g.col('#3a3e42').rm(0.4, 0.75).box(12.5, 0.88, -5.46, 4.6, 0.07, 0.84); g.col('#5a4030').rm(0.7, 0).box(12.5, 0, -5.46, 4.5, 0.86, 0.78);
      g.col('#2a2c2e').rm(0.5, 0.6); for (const x of [10.3, 14.7]) g.box(x, 0, -5.46, 0.08, 0.88, 0.8);
      g.col('#c8b48a').rm(0.85, 0).box(12.5, 1.15, BZ0 + 0.14, 4.4, 1.5, 0.03); g.col('#8a7a5a'); for (let x = 10.45; x < 14.6; x += 0.12) for (let y = 1.22; y < 2.6; y += 0.12) g.box(x, y, BZ0 + 0.156, 0.015, 0.015, 0.005);
      const R2 = rng(31); g.col('#2a2c2e').rm(0.4, 0.7); for (let i = 0; i < 26; i++) { const x = 10.6 + (i % 13) * 0.3, y = 1.45 + ((i / 13) | 0) * 0.62, l = 0.18 + R2() * 0.3; g.col(['#2a2c2e', '#c4302a', '#2a5a9a', '#9a9ea2'][(R2() * 4) | 0]).box(x, y - l / 2, BZ0 + 0.18, 0.04 + R2() * 0.05, l, 0.03); }
      g.col('#3a4a5a').rm(0.4, 0.7).box(10.65, 0.95, -5.3, 0.3, 0.16, 0.25).box(10.65, 1.11, -5.3, 0.36, 0.08, 0.12); // the vise
      g.col('#2a2c2e').tube([[14.4, 0.95, -5.7], [14.4, 1.8, -5.6], [13.6, 2.15, -5.2]], 0.02, 5, {}); g.col('#fff2d0').rm(0.4, 0, 2.2, 0).cyl(13.6, 2.0, -5.2, 0.14, 0.05, 0.14, 10);
      g.col('#d8b43c').rm(0.4, 0.4).cyl(14.2, 0.95, -5.2, 0.06, 0.06, 0.16, 8); g.col('#c4302a').cyl(14.05, 0.95, -5.55, 0.05, 0.05, 0.12, 8); g.col('#2a2c2e').rm(0.3, 0.5).cyl(12.5, 0.95, -5.42, 0.36, 0.36, 0.03, 20); // the turntable's base
      // fluorescent tubes over both bays and the bench
      g.col('#2a2c2e').rm(0.5, 0.5); const tubes = [[-6.75, -2], [-6.75, 6], [6.25, -2], [6.25, 6], [12.5, -4.2], [0, 2]]; for (const t of tubes) { g.box(t[0], 4.55, t[1], 2.5, 0.06, 0.22); for (const dx of [-1.1, 1.1]) g.box(t[0] + dx, 4.6, t[1], 0.02, RY - 0.42 - 4.6, 0.02); }
      g.col('#f6fbff').rm(0.4, 0, 2.4, 0); for (const t of tubes) g.box(t[0], 4.5, t[1], 2.36, 0.05, 0.1); }

    /* ---- the forecourt: the vending machine (SOLA COLA, out of order since '98), a bench, the air station, a pole, a palm row on the street, the price board */
    { const g = G('paint');
      B(-24.85, 10.2, -23.95, 11.0, { h: 1.9, cover: 'high', mat: 'metal' }); g.col('#b8141c').rm(0.4, 0.3).box(-24.4, 0, 10.6, 0.9, 1.9, 0.8); g.col('#1a1a1a').rm(0.15, 0.1).box(-24.48, 0.35, 11.0, 0.6, 1.1, 0.02); g.col('#d8d0c0').rm(0.4, 0.4).box(-24.04, 0.8, 11.0, 0.12, 0.5, 0.02);
      const R3 = rng(5); for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { g.col(['#b8141c', '#f0a020', '#2a8a3a', '#2a5aa0'][(R3() * 4) | 0]).rm(0.3, 0.1).cyl(-24.7 + k * 0.14, 0.42 + r * 0.26, 10.9, 0.035, 0.035, 0.18, 6); }
      art.vend = [-24.4, 0, 11.4];
      B(-17.4, 10.3, -15.4, 10.9, { h: 0.5, cover: null, mat: 'wood' }); g.col('#6e4a2e').rm(0.8, 0).box(-16.4, 0.42, 10.6, 2, 0.06, 0.5); g.col('#2a2c2e').rm(0.5, 0.6).box(-17.2, 0, 10.6, 0.06, 0.42, 0.45).box(-15.6, 0, 10.6, 0.06, 0.42, 0.45); g.col('#9a9ea2').cyl(-14.8, 0, 10.7, 0.12, 0.12, 0.7, 10);
      sp.circle(29, 14.5, 0.3, { h: 1.4, mat: 'metal' }); g.col('#2a6aa0').rm(0.4, 0.4).box(29, 0, 14.5, 0.45, 1.4, 0.35); g.col('#e8e4da').box(29, 1.0, 14.68, 0.35, 0.25, 0.01); g.col('#1a1a1a').tube([[29.1, 0.7, 14.7], [29.6, 0.2, 15.2], [29.3, 0.02, 15.9]], 0.02, 5, {});
      // the street side: palms, poles with wires, two street lamps, a hydrant, a bus bench
      for (const x of [-29, -15.5, 2, 18.5, 31]) P('palm', x, 26.9 + (x % 2) * 0.2, rnd() * 6, { h: 17 + Math.abs(x * 7) % 6, lod: q === 'high' ? 0 : 1 });
      for (const x of [-150, -110, -70, -36, 0, 36, 70, 110, 150]) P('pole', x, 28.15, 0, { h: 10.5, wires: [36, 0] }); for (const x of [-22, 12]) P('lamp', x, 28.0, 0, { h: 8, arm: 2.4, kerb: 0.15 }); P('hydrant', 7.5, 27.9, 0, {});
      for (const x of [-120, -86, -60, 46, 74, 104, 140]) P('palm', x, 27.2, rnd() * 6, { h: 18 + Math.abs(x) % 6, lod: 1 });
      // tyres for sale by the east wall, the lowrider's spot, a jacaranda in the corner
      for (const p of [[17.1, 8.7, 5], [17.1, 7.4, 4], [17.15, 6.1, 6], [18.3, 8.9, 3]]) { B(p[0] - 0.42, p[1] - 0.42, p[0] + 0.42, p[1] + 0.42, { h: p[2] * 0.24, cover: p[2] * 0.24 > 1.2 ? 'high' : 'low', mat: 'body' }); P('tyres', p[0], p[1], rnd() * 6, { n: p[2] }); }
      sp.circle(29.5, 21.8, 0.4, { h: 6, mat: 'plant' }); P('jacaranda', 29.5, 21.8, 1.2, { h: 8.5, lod: q === 'high' ? 0 : 1 }); P('drum', -31.5, 12.5, 0, { color: 1 }); sp.circle(-31.5, 12.5, 0.32, { h: 0.9, cover: 'low', mat: 'metal' });
      // the west alley: pallets, drums, an old van shell
      for (const p of [[-31.8, -3.5, 5], [-31.6, -1.8, 3], [-29.8, 7.6, 4]]) { B(p[0] - 0.62, p[1] - 0.62, p[0] + 0.62, p[1] + 0.62, { h: p[2] * 0.146 + 0.1, cover: 'low', mat: 'wood' }); P('pallets', p[0], p[1], rnd() * 0.3, { n: p[2] }); }
      B(-32.9, 1.0, -28.9, 5.8, { h: 2.2, cover: 'high', mat: 'metal' }); P('wreck', -30.9, 3.4, PI * 0.02, { kind: 3, rust: 0.7 }); }

    /* ---- the east driveway: a container, the dumpster, a portaloo by the range, drums */
    { B(31.4, -5.2, 33.9, 0.9, { h: 2.6, cover: 'high', mat: 'metal' }); P('container', 32.65, -2.15, 0, { color: 2, len: 6 });
      B(30.4, 5.6, 32.4, 7.6, { h: 1.5, cover: 'low', mat: 'metal' }); P('dumpster', 31.4, 6.6, -PI / 2, { color: 1 });
      B(31.2, -12.6, 32.8, -11.0, { h: 2.3, cover: 'high', mat: 'plant' }); P('portaloo', 32, -11.8, -PI / 2, { color: 1 });
      for (const d of [[18.2, -4.6, 0], [18.9, -4.9, 2], [24.5, 9.3, 3]]) { sp.circle(d[0], d[1], 0.32, { h: 0.9, cover: 'low', mat: 'metal' }); P('drum', d[0], d[1], rnd() * 6, { color: d[2] }); }
      for (const d of [[15.2, -2.2, 4], [15.2, -1.3, 1]]) { sp.circle(d[0] - 0.6, d[1], 0.3, { h: 0.9, mat: 'metal' }); P('drum', d[0] - 0.6, d[1], rnd() * 6, { color: d[2] }); } }

    /* ---- the range: the canopy over the firing line, five lanes of steel, pop-ups, the mover rail, the berm; the log wall, the cover blocks, Gary,
       the plywood kill-house, the grenade pit, the MG nest, the start post with its bell */
    { const g = G('paint'), gc = G('canopy');
      for (const x of [-10.8, -3.6, 3.6, 10.8]) for (const z of [-8.9, -16.2]) { sp.circle(x, z, 0.12, { h: 3.4, mat: 'metal' }); g.col('#3a3e42').rm(0.5, 0.7).box(x, 0, z, 0.16, z > -10 ? 3.42 : 3.06, 0.16); }
      gc.push().tr(0, 3.25, -12.55).rx(-0.05).box(0, 0, 0, 22.6, 0.06, 7.9).pop(); g.col('#3a3e42').rm(0.5, 0.7); g.box(0, 3.36, -8.9, 22, 0.14, 0.14).box(0, 3.0, -16.2, 22, 0.14, 0.14);
      // the shooting tables (low cover), ammo cans on them, ear muffs
      for (const x of P_.lanes) { B(x - 0.78, -15.75, x + 0.78, -15.1, { h: 0.9, cover: 'low', mat: 'wood' }); g.col('#8a6a46').rm(0.75, 0).box(x, 0.84, -15.42, 1.56, 0.06, 0.65); g.col('#5a4030'); for (const dx of [-0.7, 0.7]) g.box(x + dx, 0, -15.42, 0.07, 0.84, 0.6);
        g.col('#4a5a3a').rm(0.5, 0.5).box(x - 0.45, 0.9, -15.5, 0.32, 0.2, 0.16); g.col('#1c1e20').rm(0.4, 0.2).box(x + 0.4, 0.9, -15.4, 0.16, 0.1, 0.12); g.col('#d8b43c').box(x + 0.4, 0.98, -15.4, 0.2, 0.03, 0.04);
        g.col('#d8d2c4').rm(0.8, 0); for (let k = 0; k < 2; k++) g.box(x + (k ? 1.55 : -1.55) / 2 * 1.3, 0, -16.6, 0.04, 1.1, 0.04); }
      // the berm: a dirt bank with a tyre wall, the bullet trap
      { const gd = G('berm'); gd.box(0, 0, -48.6, 30, 3.6, 3, { t: [1, 0.45], tz: -0.6 }); sp.box(-15, -50, 15, -47.1, { h: 3.6, mat: 'dirt' }); if (!lo) for (let x = -13.5; x <= 13.5; x += 1.5) P('tyres', x, -47.3, rnd() * 6, { n: 3 }, 0); }
      // steel stands: a frame per round plate (the plates are moving parts), pop-up bases, the rail
      g.col('#4a4e52').rm(0.55, 0.65);
      for (let li = 0; li < 5; li++) for (let r = 0; r < 3; r++) { const x = P_.lanes[li], z = P_.plates[r], top = [1.75, 1.95, 2.25][r]; g.box(x - 0.42, 0, z, 0.06, top, 0.06).box(x + 0.42, 0, z, 0.06, top, 0.06).box(x, top - 0.05, z, 0.9, 0.06, 0.06); g.col('#5a5248').rm(0.95, 0).box(x, 0, z, 1.1, 0.06, 0.4); g.col('#4a4e52').rm(0.55, 0.65); }
      g.col('#3a3e42').rm(0.5, 0.7); g.box(0, 0.1, P_.rail[1], 21.4, 0.08, 0.08); for (let x = -10.5; x <= 10.5; x += 1.5) g.box(x, 0, P_.rail[1], 0.12, 0.1, 0.9); g.col('#5a5248').rm(0.95, 0).box(0, 0, P_.rail[1] - 0.8, 22, 0.5, 0.3);
      for (const e of [-10.7, 10.7]) g.col('#d8b43c').rm(0.6, 0.2).box(e, 0, P_.rail[1], 0.3, 0.5, 0.3);
      // the log wall (vault) and the vault link for the AI's paths
      { const lw = P_.logWall; B(lw[0] - 0.3, -16, lw[0] + 0.3, -8, { h: 1.0, cover: 'low', mat: 'wood' }); const gw = G('paint'); gw.col('#7a5a3a').rm(0.85, 0);
        for (let k = 0; k < 3; k++) gw.push().tr(lw[0] + (k % 2 ? 0.04 : -0.04), 0.17 + k * 0.32, -16).rx(PI / 2).cyl(0, 0, 0, 0.17, 0.17, 8, 10, { caps: 'bt' }).pop(); gw.col('#4a3a2a'); for (const z of [-15.6, -12, -8.4]) gw.box(lw[0], 0, z, 0.7, 1.05, 0.12);
        sp.link(lw[0] + 1.0, -12, 0, lw[0] - 1.0, -12, 0, { kind: 'vault' }); sp.link(lw[0] + 1.0, -9.5, 0, lw[0] - 1.0, -9.5, 0, { kind: 'vault' }); }
      // the cover blocks (low cover facing north) and a jersey barrier; Gary's post
      { const gb = G('conc'); for (let k = 0; k < 4; k++) { const x = -24.1 + k * 1.5; gb.box(x, 0, -12.95, 1.42, 1.1, 0.6); } sp.box(-24.85, -13.25, -18.85, -12.65, { h: 1.1, cover: 'low', mat: 'concrete' }); }
      // the kill-house: plywood walls on 2x4 studs, open to the sky; two rooms, a baffle; spray-painted letters
      { const gp = G('ply'), gs = G('paint'), W = (x0, z0, x1, z1) => { const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0); sp.box(ax ? x0 : x0 - 0.08, ax ? z0 - 0.08 : z0, ax ? x1 : x0 + 0.08, ax ? z0 + 0.08 : z1, { h: 2.5, mat: 'wood' }); gp.box((x0 + x1) / 2, 0, (z0 + z1) / 2, ax ? x1 - x0 : 0.1, 2.5, ax ? 0.1 : z1 - z0);
          gs.col('#8a6a46').rm(0.85, 0); const L = ax ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(L / 1.2)); for (let i = 0; i <= n; i++) { const u = i / n; gs.box(ax ? x0 + L * u : x0, 0, ax ? z0 : z0 + L * u, 0.09, 2.5, 0.09); } gs.box((x0 + x1) / 2, 2.46, (z0 + z1) / 2, ax ? L : 0.12, 0.06, ax ? 0.12 : L); };
        W(-32, -46, -17, -46); W(-32, -31.5, -17, -31.5); W(-32, -46, -32, -31.5); W(-17, -46, -17, -35.4); W(-17, -34.0, -17, -31.5); W(-24.5, -46, -24.5, -40.6); W(-24.5, -39.2, -24.5, -31.5); W(-21.2, -39, -17, -39);
        gs.col('#2a2c2e').rm(0.7, 0); gs.box(-17, 2.2, -34.7, 0.14, 0.3, 1.4); gs.col('#ffcf3a').rm(0.7, 0).box(-16.93, 2.25, -34.7, 0.01, 0.2, 1.0);
        gs.col('#6a5a46').rm(0.8, 0).box(-28.6, 0, -43.8, 1.6, 0.75, 0.8); sp.box(-29.4, -44.2, -27.8, -43.4, { h: 0.75, cover: 'low', mat: 'wood' }); gs.col('#7a6a5a').box(-21.5, 0, -44.6, 1.9, 0.25, 0.95); }
      // Gary: a stack of tyres on a post with a bucket head and hose arms (a moving part: see makeGary); his collision
      sp.circle(P_.gary[0], P_.gary[2], 0.45, { h: 1.7, mat: 'wood' });
      // the grenade pit: sandbag walls (low on the throw side), scorched dirt, the burnt wreck; the sign
      { const gs = G('bags'), bag = (x0, z0, x1, z1, h) => { const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = ax ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(L / 0.62)), rows = Math.round(h / 0.2);
          sp.box(ax ? x0 : x0 - 0.35, ax ? z0 - 0.35 : z0, ax ? x1 : x0 + 0.35, ax ? z0 + 0.35 : z1, { h, cover: h < 1.2 ? 'low' : 'high', mat: 'sand' });
          for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const u = (i + (r % 2 ? 0.5 : 0)) / n; if (u > 1.0001) continue; const x = ax ? x0 + L * u : x0, z = ax ? z0 : z0 + L * u; gs.push().tr(x, r * 0.2, z).ry(ax ? 0 : PI / 2).box(0, 0, 0, 0.6, 0.21, 0.36, { t: [0.86, 0.8] }).pop(); } };
        bag(17, -32, 30, -32, 0.8); bag(17, -45, 30, -45, 1.4); bag(17, -45, 17, -32, 1.4); bag(30, -45, 30, -32, 1.4);
        const R4 = rng(12); for (let i = 0; i < 9; i++) { const s = 1.4 + R4() * 2.0; stain(18.5 + R4() * 10, -43.5 + R4() * 10, s, R4() * 4, 0.03); }
        B(24.9, -42.6, 28.3, -39.6, { h: 1.4, cover: 'high', mat: 'metal' }); P('wreck', 26.6, -41.1, 1.4, { kind: 0, rust: 1 }); for (const p of [[19.4, -43.4], [28.6, -34.0]]) P('tyres', p[0], p[1], rnd() * 6, { n: 3 }); }
      // the MG nest: a horseshoe of sandbags open to the south-east
      { const gs = G('bags'), m = P_.mg, h0 = Math.atan2(-29, -20.6); for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const a = h0 - 1.35 + i * 0.34 + (r % 2 ? 0.17 : 0); gs.push().tr(m[0] + Math.sin(a) * 1.55, r * 0.21, m[2] + Math.cos(a) * 1.55).ry(a + PI / 2).box(0, 0, 0, 0.62, 0.22, 0.36, { t: [0.86, 0.8] }).pop(); }
        for (let i = 0; i < 4; i++) { const a = h0 - 1.2 + i * 0.8; sp.circle(m[0] + Math.sin(a) * 1.5, m[2] + Math.cos(a) * 1.5, 0.5, { h: 0.85, cover: 'low', mat: 'sand' }); } }
      // the start post: a timber post with a ship's bell; the record board is a canvas of its own (see makeBoard)
      { const s = P_.start; sp.circle(s[0], s[2], 0.15, { h: 2.4, mat: 'wood' }); g.col('#6a4a2e').rm(0.85, 0).box(s[0], 0, s[2], 0.18, 2.5, 0.18).box(s[0] + 0.3, 2.3, s[2], 0.7, 0.1, 0.12); g.col('#2a2c2e').rm(0.6, 0.4).box(s[0], 0, s[2], 0.5, 0.06, 0.5); }
      // floodlights on the canopy, a picnic table for the ones waiting, a hose reel, cones
      g.col('#2a2c2e').rm(0.5, 0.6); for (const x of [-9, 9]) g.box(x, 3.0, -16.1, 0.5, 0.3, 0.35); g.col('#fff2d0').rm(0.4, 0, 1.4, 1).box(-9, 3.0, -16.29, 0.42, 0.22, 0.01).box(9, 3.0, -16.29, 0.42, 0.22, 0.01);
      B(-29.4, -12.2, -26.6, -10.8, { h: 0.78, cover: 'low', mat: 'wood' }); g.col('#8a6a46').rm(0.8, 0).box(-28, 0.72, -11.5, 2.8, 0.06, 1.0).box(-28, 0.42, -12.35, 2.8, 0.05, 0.3).box(-28, 0.42, -10.65, 2.8, 0.05, 0.3); g.col('#5a4030'); for (const x of [-29.2, -26.8]) g.box(x, 0, -11.5, 0.08, 0.72, 1.6);
      P('stringLights', -31.5, -9.2, 0, { to: [7, 0.4, 0], n: 9 }, 2.9); sp.circle(-31.5, -9.2, 0.1, { h: 3, mat: 'wood' }); sp.circle(-24.5, -9.2, 0.1, { h: 3, mat: 'wood' }); g.col('#6a4a2e').rm(0.85, 0).box(-31.5, 0, -9.2, 0.12, 3.1, 0.12).box(-24.5, 0, -9.2, 0.12, 3.1, 0.12);
      sp.circle(-28.6, -14.6, 0.5, { h: 6, mat: 'plant' }); P('jacaranda', -28.6, -14.6, 2.4, { h: 7.5, lod: q === 'high' ? 0 : 1 });
      for (const c of [[-12.2, -11.0], [-12.2, -13.0], [-17.2, -34.4], [-17.2, -35.2], [20.4, -27.6], [26.6, -27.6]]) P('cone', c[0], c[1], rnd() * 6, {});
      for (const d of [[-30.5, -33.2, 4], [-18.2, -45.2, 0], [19.0, -8.6, 2], [-33.2, -24, 3], [-33.0, -25.2, 1]]) { sp.circle(d[0], d[1], 0.32, { h: 0.9, cover: 'low', mat: 'metal' }); P('drum', d[0], d[1], rnd() * 6, { color: d[2] }); }
      P('crateMil', -9.6, -9.6, PI / 2, { len: 1.2 }); sp.box(-10.0, -10.2, -9.2, -9.0, { h: 0.5, cover: null, mat: 'wood' }); P('crateMil', 9.8, -9.6, PI / 2, { len: 1.2 }); sp.box(9.4, -10.2, 10.2, -9.0, { h: 0.5, cover: null, mat: 'wood' });
      for (const x of [-13, 13]) for (const z of [-48.6]) { sp.circle(x, z + 1.6, 0.22, { h: 9, mat: 'metal' }); P('pole', x, z + 1.6, 0, { h: 9 }); } }

    /* ---- the neighbours: warehouses west / north / east, across the street a taqueria, a tyre shop and a body shop, with signs from the kit's atlas */
    { const g = G('nbr'), gp = G('paint'), signs = [];
      const shed = (x0, z0, x1, z1, h, col, roof) => { g.col(col).rm(0.9, 0).box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, h, z1 - z0); gp.col(roof || '#6a6660').rm(0.9, 0.1).box((x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0 + 0.4, 0.3, z1 - z0 + 0.4); };
      shed(-72, -40, -36, 22, 8.5, '#c9b89a'); shed(-70, -110, -38, -56, 7, '#b8b0a2'); shed(-30, -96, 6, -54, 6, '#d4c4a0'); shed(10, -104, 40, -56, 9, '#a8a090'); shed(38, -48, 74, -6, 7.5, '#bfae92', '#5a5248'); shed(38, -2, 66, 22, 5.5, '#d8c8aa');
      // across the street: three shops with awnings and roll-up shutters
      const shop = (x0, x1, h, col, aw, ad) => { shed(x0, 44.3, x1, 64, h, col); gp.col(aw).rm(0.7, 0).push().tr((x0 + x1) / 2, 3.1, 44.0).rx(0.35).box(0, 0, 0, x1 - x0 - 1, 0.05, 1.6).pop();
        gp.col('#8a8e90').rm(0.5, 0.7); for (let x = x0 + 1.5; x < x1 - 2; x += 4.5) gp.box(x + 1.6, 0, 44.28, 3.2, 2.8, 0.05);
        const s = K.sign(ad, Math.min(7, x1 - x0 - 2), Math.min(7, x1 - x0 - 2) / 4, { lit: 0.4 }); s.position.set((x0 + x1) / 2, h - 1.3, 44.24); s.rotation.y = PI; signs.push(s); };
      shop(-40, -22, 6.5, '#e0a060', '#2a8a3a', 'ad1'); shop(-20, -2, 5.5, '#d8d2c4', '#c4302a', 'ad4'); shop(2, 22, 7, '#9ab8c0', '#2a5aa0', 'ad6'); shop(24, 44, 6, '#e8d8b0', '#7a3a8a', 'ad2');
      P('billboard', 12, 60, PI, { ad: 3, lit: 1 }, 7); for (const s of signs) scene.add(s); art.signs = signs; }

    /* ---- the facade: the VEGA sign on the parapet, the OPEN neon, the atlas boards and signs, graffiti */
    { const sg = K.sign('vega', 9.5, 2.375, { lit: 0.5 }); sg.position.set(-5.5, RY + 0.62, BZ1 + 0.2); scene.add(sg); art.vega = sg;
      try { const n = K.neon(tx('gr_open'), '#ff3d6e', { size: 0.42, back: true }); n.position.set(-23, 1.95, BZ1 - 0.1); scene.add(n); art.neon = n; } catch (e) {}
      try { const gf = K.graffiti('vega', 3.2); gf.position.set(BX0 - 0.15, 2.0, 1.5); gf.rotation.y = -PI / 2; scene.add(gf); const g2 = K.graffiti('tag2', 2.4); g2.position.set(-34.0, 1.3, -30); g2.rotation.y = PI / 2; scene.add(g2); const g3 = K.graffiti('tag1', 2.2); g3.position.set(34.0, 1.4, -26); g3.rotation.y = -PI / 2; scene.add(g3); } catch (e) {}
      const ga = G('atlas'), cell = (k, cx, cy, cz, w, h, ry) => { const c = Math.cos(ry || 0), s = Math.sin(ry || 0), dx = c * w / 2, dz = -s * w / 2; ga.quad([cx - dx, cy - h / 2, cz - dz], [cx + dx, cy - h / 2, cz + dz], [cx + dx, cy + h / 2, cz + dz], [cx - dx, cy + h / 2, cz - dz], atUV(k)); };
      ga.col('#ffffff').rm(0.75, 0);
      cell('wall', -19.5, 1.92, BZ0 + 0.14, 4.6, 2.3, 0); cell('debt', -13.145, 1.6, 3.2, 1.6, 0.8, -PI / 2); cell('rules', -10.68, 1.75, -12.5, 1.6, 0.8, PI / 2);
      cell('office', -19.5, 2.72, BZ1 + 0.14, 1.4, 0.35, 0); cell('bay1', -6.75, 4.7, BZ1 + 0.14, 1.6, 0.4, 0); cell('bay2', 6.25, 4.7, BZ1 + 0.14, 1.6, 0.4, 0); cell('smoke', -0.25, 2.5, BZ1 + 0.14, 2.2, 0.55, 0);
      cell('hours', -15.8, 1.25, BZ1 + 0.13, 1.0, 0.25, 0); cell('range', BX1 + 0.14, 2.6, 7.5, 1.4, 0.35, PI / 2); cell('range', 0, 2.75, BZ0 + 0.14, 1.4, 0.35, 0); cell('smoke', 12.5, 2.85, BZ0 + 0.16, 1.6, 0.4, 0);
      cell('pit', 23.5, 1.05, -31.62, 1.4, 0.35, 0); cell('sola', -24.4, 1.66, 11.011, 0.86, 0.215, 0);
      // the cardboard Gefen: a standee in room B, facing the partition door (east)
      ga.push().tr(-30.6, 0.05, -36.6).ry(PI / 2); ga.quad([-0.46, 0, 0], [0.46, 0, 0], [0.46, 1.84, 0], [-0.46, 1.84, 0], atUV('cb')); ga.pop(); G('paint').col('#a57b4c').rm(0.9, 0).push().tr(-30.6, 0, -36.6).ry(PI / 2).box(0, 0, -0.18, 0.5, 0.05, 0.4).box(0, 0, -0.12, 0.05, 0.9, 0.04, { t: [1, 1] }).pop(); }

    /* ---- bake: merged static meshes, the instanced props, the atlas */
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024; drawAtlas(cv);
    const atex = new T.CanvasTexture(cv); atex.encoding = T.sRGBEncoding; atex.anisotropy = q === 'low' ? 1 : 4; if (q === 'low') { atex.generateMipmaps = false; atex.minFilter = T.LinearFilter; } /* low: 4 MB, no mip chain (the arena's 24 MB) */ const amat = new T.MeshStandardMaterial({ map: atex, roughness: 0.8, metalness: 0.02, alphaTest: 0.5, side: T.DoubleSide }); own.push(atex, amat);
    // tinted copies share the kit's textures; the tiling is done in the UVs (a material({ tile }) copy clones three 512-1024 px textures: GPU memory)
    const MAT = { paint: 'paint', stucco: K.material('stucco', { color: '#ecd8b6' }), block: K.material('concrete', { color: '#b0aa9c' }), lot: K.material('concrete', { color: '#bdb7aa' }), slab: K.material('concrete', { color: '#8f8a80' }),
      pad: K.material('concrete', { color: '#a8a296' }), conc: K.mat.concrete, asph: K.mat.asphalt, asph2: K.mat.asphaltOld, kerb: K.mat.kerb, dirt: K.mat.dirt, berm: K.material('dirt', { color: '#8a6a4a' }),
      chain: K.mat.chainlink, glass: K.mat.glass, canopy: K.material('corrugated', { color: '#7a8a80' }), ply: K.mat.plywood, bags: K.material('sand', { color: '#cdb98e' }), nbr: K.material('stucco', { color: '#d8ccb4' }), atlas: amat };
    const TILE = { block: 2.2, lot: 5, slab: 3, pad: 4, dirt: 7, berm: 3, bags: 1.4 };
    if (stains.length) { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'), R5 = rng(31);
      for (let k = 0; k < 4; k++) { const ox = (k % 2) * 128 + 64, oy = (k >> 1) * 128 + 64; for (let j = 0; j < 8; j++) { const a = R5() * 6.283, d = j ? 6 + R5() * 26 : 0, x = ox + Math.cos(a) * d, y = oy + Math.sin(a) * d, r = j ? 12 + R5() * 20 : 30 + R5() * 12;
          const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(14,12,10,0.5)'); gr.addColorStop(0.55, 'rgba(18,16,14,0.3)'); gr.addColorStop(1, 'rgba(24,22,20,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, 6.284); c.fill(); } }
      const tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding; const n = stains.length, pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), uv = new Float32Array(n * 8), idx = [];
      stains.forEach((st, i) => { const [x, z, sz, k, y] = st, a = (x * 7.3 + z * 3.1) % 6.283, ca = Math.cos(a) * sz, sa = Math.sin(a) * sz, u0 = (k % 2) * 0.5, v0 = (k >> 1) * 0.5;
        const P4 = [[-ca + sa, -sa - ca], [ca + sa, sa - ca], [ca - sa, sa + ca], [-ca - sa, -sa + ca]], U4 = [[u0, v0], [u0 + 0.5, v0], [u0 + 0.5, v0 + 0.5], [u0, v0 + 0.5]];
        for (let j = 0; j < 4; j++) { pos.set([x + P4[j][0], y, z + P4[j][1]], i * 12 + j * 3); nor.set([0, 1, 0], i * 12 + j * 3); uv.set(U4[j], i * 8 + j * 2); } const b0 = i * 4; idx.push(b0, b0 + 2, b0 + 1, b0, b0 + 3, b0 + 2); });
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeBoundingSphere();
      const mat = new T.MeshStandardMaterial({ map: tx, transparent: true, depthWrite: false, roughness: 0.6, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const me = new T.Mesh(geo, mat); me.name = 'gr-stains'; me.castShadow = false; me.receiveShadow = true; me.renderOrder = 1; scene.add(me); own.push(geo, mat, tx); }
    const statics = [];
    for (const k in geos) { if (!geos[k].i.length) continue;
      if (TILE[k] && MAT[k] && MAT[k].map) { const f = (1 / TILE[k]) / (MAT[k].map.repeat.x || 1), u = geos[k].u; for (let i = 0; i < u.length; i++) u[i] *= f; }
      const m = K.mesh(geos[k], MAT[k] || 'paint'); m.name = 'gr-' + k; if (k === 'dirt' || k === 'lot' || k === 'slab' || k === 'pad' || k === 'asph' || k === 'asph2' || k === 'kerb' || k === 'atlas') m.castShadow = false; if (k === 'nbr' && !hi) m.castShadow = false; scene.add(m); statics.push(m); own.push(m.geometry); }
    const scatter = K.scatter(scat, scene);
    if (q !== 'high') scatter.children.forEach(im => { const a = im.geometry.attributes.position.array; let r = 0; for (let i = 0; i < a.length; i += 3) r = Math.max(r, a[i] * a[i] + a[i + 2] * a[i + 2], a[i + 1] * a[i + 1] * 0.5); if (r < 1.7 * 1.7) im.castShadow = false; });
    sp.done();
    return { scene, sp, own, scatter, art, statics };
  }

  /* ================================================================ moving parts: steel, Gary, the bell, the turntable, the gate, the van, the lowrider, Sunny */
  const isTouch = () => !!((window.HGun && HGun.session && HGun.session.touch) || (window.Input && Input.touchMode));
  const cur = () => { const s = window.HGun && HGun.session; return s && s.cur ? s.cur : null; };
  const memberA = id => { const s = window.HGun && HGun.session; if (!s) return null; for (const m of s.members) if (m.id === id) return m; return null; };

  /* ---- steel: three instanced meshes (round plates, pop-up silhouettes, movers on the rail), one invisible proxy per plate as an
     HGun target with hp 0 (never dies; onHit on every hit). Orange = armed (shoot it), off-white = idle, gold = Gefen's. */
  const STEEL = { items: [], ims: {}, grp: null, own: [], col: null, onHit: null, hitsArmed: 0, shotsArmed: 0 };
  const SCOL = { idle: '#cfc9bc', armed: '#ff6a12', gold: '#ffc21a', flash: '#ffffff' };
  function steelGeo(K, kind) {
    const g = K.geo();
    if (kind === 'disc') { g.col('#ffffff').rm(0.42, 0.55); g.push().tr(0, -0.42, 0).rx(PI / 2).cyl(0, -0.013, 0, 0.24, 0.24, 0.026, 22).pop(); g.col('#2a2a2a').rm(0.6, 0.6); for (const x of [-0.11, 0.11]) g.box(x, -0.22, 0, 0.014, 0.22, 0.014); g.box(0, -0.03, 0, 0.3, 0.03, 0.03); }
    else { const y0 = kind === 'mov' ? 0.36 : 0.1; g.col('#ffffff').rm(0.42, 0.55); g.box(0, y0, 0, 0.46, 0.6, 0.022).box(0, y0 + 0.6, 0, 0.34, 0.08, 0.022).box(0, y0 + 0.68, 0, 0.2, 0.24, 0.022);
      g.col('#262626').rm(0.6, 0.6).box(0, y0 - 0.1, -0.03, 0.5, 0.1, 0.06).box(0, y0 - 0.02, -0.04, 0.06, 0.3, 0.02);
      if (kind === 'mov') { g.col('#303234').rm(0.5, 0.6).box(0, 0.08, 0, 0.8, 0.18, 0.5); g.col('#141414').rm(0.8, 0); for (const x of [-0.3, 0.3]) g.push().tr(x, 0.08, 0).rz(PI / 2).cyl(0, -0.05, 0.16, 0.08, 0.08, 0.1, 10).cyl(0, -0.05, -0.16, 0.08, 0.08, 0.1, 10).pop(); } }
    return g.build();
  }
  function makeSteel() {
    const H = M.H, T = H.T, K = kit(); STEEL.items = []; STEEL.ims = {}; STEEL.own = []; STEEL.hitsArmed = 0; STEEL.shotsArmed = 0; STEEL.onHit = null;
    STEEL.grp = new T.Group(); STEEL.grp.name = 'gr-steel'; M.scene.add(STEEL.grp); STEEL.col = new T.Color();
    const pg = new T.BoxGeometry(1, 1, 1), pm = new T.MeshBasicMaterial({ color: 0xff00ff }); STEEL.own.push(pg, pm); STEEL.pg = pg; STEEL.pm = pm;
    const add = (kind, x, y, z, h, grp, extra) => { const it = Object.assign({ kind, x, y, z, h, grp, i: 0, st: 'idle', a: 0, av: 0, want: 0, gold: false, v: 0, lo: 0, hi: 0, dir: 1, flash: 0, moved: true, piv: new T.Object3D(), px: null, tgt: null }, extra || {});
      it.piv.rotation.order = 'YXZ'; it.piv.position.set(x, y, z); it.piv.rotation.y = h; STEEL.grp.add(it.piv);
      it.px = new T.Mesh(pg, pm); it.px.visible = false; if (kind === 'disc') { it.px.scale.set(0.5, 0.5, 0.07); it.px.position.set(0, -0.42, 0); } else { it.px.scale.set(0.5, 0.95, 0.09); it.px.position.set(0, kind === 'mov' ? 0.82 : 0.56, 0); } it.piv.add(it.px);
      STEEL.items.push(it); return it; };
    // the lanes: three rows of hanging plates (the stands are static art)
    for (let li = 0; li < 5; li++) for (let r = 0; r < 3; r++) { const top = [1.75, 1.95, 2.25][r]; add('disc', P_.lanes[li], top - 0.08, P_.plates[r], 0, 'lane', { lane: li, row: r }); }
    // pop-ups in the field, at the cover, in the plywood house (each faces where the shooter comes from)
    const face = (x, z, fx, fz) => Math.atan2(fx - x, fz - z);
    [[-6, -28], [-2, -30.5], [2, -27.5], [6, -30], [10, -28.5], [-10, -30]].forEach((p, i) => add('sil', p[0], 0, p[1], face(p[0], p[1], p[0] * 0.3, -14), 'field', { n: i, want: 1, a: -1.45 }));
    [[-23, -23], [-20.5, -25.5], [-17.5, -23.5]].forEach((p, i) => add('sil', p[0], 0, p[1], face(p[0], p[1], -21.5, -12.4), 'cover', { n: i, want: 1, a: -1.45 }));
    [[-23.4, -32.4, -17, -34.7], [-18.4, -45.2, -22.8, -38], [-31.2, -44.8, -24.5, -39.9], [-26.2, -32.4, -24.5, -39.9]].forEach((p, i) => add('sil', p[0], 0, p[1], face(p[0], p[1], p[2], p[3]), 'house', { n: i, want: 1, a: -1.45 }));
    for (let i = 0; i < 2; i++) add('mov', -9 + i * 9, 0, P_.rail[1], face(0, P_.rail[1], 0, -14) * 0 + 0, 'mover', { n: i, v: 2.4, lo: -10, hi: 10, dir: i ? -1 : 1, want: 0 });
    // the instanced meshes (one per shape; colours per instance)
    const mat = K.mat.paint;
    for (const kind of ['disc', 'sil', 'mov']) { const list = STEEL.items.filter(it => it.kind === kind); if (!list.length) continue; const geo = steelGeo(K, kind); STEEL.own.push(geo);
      const im = new T.InstancedMesh(geo, mat, list.length); im.name = 'gr-steel-' + kind; im.frustumCulled = false; im.castShadow = M.q !== 'low'; im.receiveShadow = true; im.instanceMatrix.setUsage(T.DynamicDrawUsage);
      list.forEach((it, i) => { it.i = i; it.im = im; }); STEEL.ims[kind] = im; M.scene.add(im); }
    for (const it of STEEL.items) { steelPose(it); setSteelCol(it); }
    for (const k in STEEL.ims) { STEEL.ims[k].instanceMatrix.needsUpdate = true; if (STEEL.ims[k].instanceColor) STEEL.ims[k].instanceColor.needsUpdate = true; }
    // targets (after HGun.open): hp 0, hostile only while armed (the bot shoots what is hostile)
    for (const it of STEEL.items) { it.piv.updateMatrixWorld(true);
      try { it.tgt = HGun.target({ obj: it.px, hp: 0, mat: 'metal', tag: 'steel', solid: false, moving: true, hostile: false, onHit: (part, dmg, by) => steelHit(it, dmg, by) }); if (it.tgt) it.tgt.hostile = false; } catch (e) { it.tgt = null; } }
  }
  function steelPose(it) { const p = it.piv; if (it.kind === 'mov') p.position.x = it.x; p.rotation.x = it.a; p.updateMatrix(); it.im && it.im.setMatrixAt(it.i, p.matrix); it.moved = false; }
  function setSteelCol(it) { if (!it.im) return; STEEL.col.set(it.flash > 0 ? SCOL.flash : it.gold && it.st === 'armed' ? SCOL.gold : it.st === 'armed' ? SCOL.armed : SCOL.idle); it.im.setColorAt(it.i, STEEL.col); if (it.im.instanceColor) it.im.instanceColor.needsUpdate = true; }
  function arm(it, on, o) { if (!it) return; o = o || {}; it.st = on ? 'armed' : 'idle'; it.gold = !!(on && o.gold); if (it.kind === 'sil') it.want = on ? 0 : (o.keepUp ? 0 : 1); if (it.kind === 'mov') { it.v = o.v || it.v || 2.4; }
    if (it.tgt) { it.tgt.hostile = !!on; } setSteelCol(it); }
  const steelOf = (grp, n) => { for (const it of STEEL.items) if (it.grp === grp && (n === undefined || it.n === n || (it.lane !== undefined && it.lane * 3 + it.row === n))) return it; return null; };
  const steelGrp = grp => STEEL.items.filter(it => it.grp === grp);
  function steelAllIdle() { for (const it of STEEL.items) arm(it, false); }
  function steelHit(it, dmg, by) {
    if (it.kind === 'disc') it.av += clamp(dmg, 4, 30) * 0.32; else if (it.kind === 'mov') it.av += 1.2; else if (it.want === 0) it.av -= 0.9;
    const s = window.HGun && HGun.session, mine = by && s && by === s.cur;
    sfx('hitMetal', { x: it.piv.position.x, y: 1.2, z: it.piv.position.z, pitch: 1.35 + rnd() * 0.5, vol: 0.9 }, 'meleeHit');
    if (it.st !== 'armed') return; const wasGold = it.gold;
    it.st = 'idle'; it.gold = false; it.flash = 0.16; if (it.kind === 'sil') it.want = 1; if (it.tgt) it.tgt.hostile = false; setSteelCol(it); STEEL.hitsArmed++;
    if (STEEL.onHit) { try { STEEL.onHit(it, wasGold, mine, by); } catch (e) { console.error('HGarage steel', e); } }
  }
  function steelTick(dt) {
    let dirty = false; const ims = STEEL.ims;
    for (const it of STEEL.items) {
      if (it.flash > 0) { it.flash -= dt; if (it.flash <= 0) setSteelCol(it); }
      if (it.kind === 'disc') { if (Math.abs(it.a) > 1e-4 || Math.abs(it.av) > 1e-4) { it.av += (-it.a * 38 - it.av * 2.6) * dt; it.a = clamp(it.a + it.av * dt, -0.6, 1.25); it.moved = true; } else if (it.a !== 0) { it.a = 0; it.av = 0; it.moved = true; } }
      else if (it.kind === 'sil') { const tgt = it.want ? -1.45 : 0; if (Math.abs(it.a - tgt) > 1e-3 || Math.abs(it.av) > 1e-3) { if (it.want) { it.av -= 16 * dt; it.a += it.av * dt; if (it.a <= tgt) { it.a = tgt; it.av = Math.abs(it.av) > 1.2 ? -it.av * 0.22 : 0; } }
          else { it.av = 0; it.a = Math.min(0, it.a + 4.2 * dt); } it.moved = true; } }
      else if (it.kind === 'mov') { if (it.st === 'armed' || it.run) { it.x += it.v * it.dir * dt; if (it.x > it.hi) { it.x = it.hi; it.dir = -1; } if (it.x < it.lo) { it.x = it.lo; it.dir = 1; } it.moved = true; }
        if (Math.abs(it.av) > 1e-3 || Math.abs(it.a) > 1e-3) { it.av += (-it.a * 30 - it.av * 3) * dt; it.a += it.av * dt * 0.4; it.moved = true; } }
      if (it.moved) { steelPose(it); dirty = true; it.im && (it.im._d = true); }
    }
    if (dirty) for (const k in ims) if (ims[k]._d) { ims[k].instanceMatrix.needsUpdate = true; ims[k]._d = false; }
  }

  /* ---- Gary: a stack of tyres with a bucket for a head, hose arms and a painted smile. He forgives everyone. */
  function makeGary() { const T = M.H.T, K = kit(), g = K.geo(), p = P_.gary;
    g.col('#3a2a1e').rm(0.85, 0).box(0, 0, 0, 0.08, 1.2, 0.08); g.col('#161618').rm(0.88, 0); for (let k = 0; k < 3; k++) g.ring(0, 0.16 + k * 0.25, 0, 0.3, 0.12, 16, 7, 'y');
    g.col('#c4302a').rm(0.5, 0.1).cyl(0, 0.92, 0, 0.17, 0.21, 0.3, 14, { caps: 't' }); g.col('#f2efe6').rm(0.5, 0).box(-0.07, 1.06, 0.185, 0.04, 0.04, 0.01).box(0.07, 1.06, 0.185, 0.04, 0.04, 0.01);
    g.col('#f2efe6'); for (let i = 0; i < 5; i++) { const u = (i - 2) / 2; g.box(u * 0.08, 0.97 - Math.cos(u * 0.9) * 0.02 + 0.02 * Math.abs(u), 0.195, 0.035, 0.018, 0.01); }
    g.col('#2a6a3a').rm(0.5, 0.1).tube([[-0.2, 0.78, 0], [-0.45, 0.7, 0.1], [-0.55, 0.5, 0.18]], 0.035, 6, {}).tube([[0.2, 0.78, 0], [0.42, 0.9, 0.08], [0.5, 1.1, 0.12]], 0.035, 6, {});
    g.col('#f0a020').rm(0.6, 0).box(-0.02, 0.58, 0.29, 0.16, 0.12, 0.01); // a name tag
    const m = K.mesh(g, 'paint'); m.castShadow = M.q !== 'low'; const grp = new T.Group(); grp.add(m); grp.position.set(p[0], 0, p[2]); grp.rotation.y = Math.atan2(0 - p[0], -14 - p[2]) * 0 + 0.55; M.scene.add(grp); M._dispose.push(m.geometry);
    M.gary = { grp, a: 0, av: 0, b: 0, bv: 0, hits: 0 }; }
  function garyHit(k) { const G = M.gary; if (!G) return; G.av += 2.2 * (k || 1); G.bv += (rnd() - 0.5) * 2.4 * (k || 1); G.hits++; sfx('meleeHit', { x: P_.gary[0], y: 1, z: P_.gary[2], vol: 0.8 }); }
  function garyTick(dt) { const G = M.gary; if (!G) return; if (Math.abs(G.a) + Math.abs(G.av) + Math.abs(G.b) + Math.abs(G.bv) < 1e-4) return; G.av += (-G.a * 30 - G.av * 2.4) * dt; G.a += G.av * dt; G.bv += (-G.b * 24 - G.bv * 2.2) * dt; G.b += G.bv * dt; G.grp.rotation.x = -G.a * 0.18; G.grp.rotation.z = G.b * 0.15; }

  /* ---- the bell on the start post, the turntable on Sunny's bench (the weapon on show turns on it) */
  function makeBell() { const T = M.H.T, K = kit(), g = K.geo(), s = P_.start; g.col('#c89a3a').rm(0.28, 0.9).cyl(0, -0.2, 0, 0.15, 0.06, 0.2, 16, { caps: 't' }).cyl(0, 0, 0, 0.03, 0.03, 0.04, 6); g.col('#5a4a3a').rm(0.6, 0.4).tube([[0, -0.2, 0], [0, -0.32, 0.02]], 0.012, 4, {});
    const m = K.mesh(g, 'paint'), grp = new T.Group(); grp.add(m); grp.position.set(s[0] + 0.55, 2.28, s[2]); M.scene.add(grp); M._dispose.push(m.geometry); M.bell = { grp, a: 0, av: 0 }; }
  function bellRing() { const B = M.bell; if (!B) return; B.av += 7; sfx('cabinDing', { x: P_.start[0], y: 2.2, z: P_.start[2], vol: 1, pitch: 0.62 }, 'checkpoint'); }
  function bellTick(dt) { const B = M.bell; if (!B || Math.abs(B.a) + Math.abs(B.av) < 1e-4) return; B.av += (-B.a * 26 - B.av * 1.4) * dt; B.a += B.av * dt; B.grp.rotation.x = B.a * 0.5; }
  function makeTurntable() { const T = M.H.T, K = kit(), g = K.geo(), p = P_.turntable; g.col('#1c1d1f').rm(0.35, 0.6).cyl(0, 0, 0, 0.33, 0.33, 0.03, 28); g.col('#c4302a').rm(0.45, 0.2).cyl(0, 0.03, 0, 0.06, 0.06, 0.1, 10); g.col('#d8b43c').rm(0.4, 0.5); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.box(Math.sin(a) * 0.3, 0.03, Math.cos(a) * 0.3, 0.02, 0.004, 0.04); }
    const m = K.mesh(g, 'paint'), grp = new T.Group(); grp.add(m); grp.position.set(p[0], p[1] - 0.04, p[2]); M.scene.add(grp); M._dispose.push(m.geometry); M.tt = { grp, gun: null, name: '', a: 0 }; }
  function ttShow(name, gold) { const TT = M.tt; if (!TT) return; if (TT.name === name + (gold ? '*' : '')) return; if (TT.gun) { TT.grp.remove(TT.gun); TT.gun = null; } TT.name = name + (gold ? '*' : '');
    let gm = null; try { gm = name ? HGun.weaponModel(name, { gold: !!gold }) : null; } catch (e) { gm = null; } if (!gm) return;
    // lay it on its side across the platter, centred, a little above it
    const T = M.H.T, b = new T.Box3().setFromObject(gm), sz = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3()), s = clamp(0.62 / Math.max(sz.x, sz.y, sz.z, 0.01), 0.5, 1.6), w = new T.Group();
    gm.position.set(-c.x, -c.y, -c.z); w.add(gm); w.scale.setScalar(s); w.position.y = 0.16 + sz.y * s * 0.5; w.rotation.y = PI / 2; TT.grp.add(w); TT.gun = w; }
  function ttTick(dt) { const TT = M.tt; if (!TT) return; TT.a += dt * 0.7; TT.grp.rotation.y = TT.a; }

  /* ---- the sliding gate (a chain-link leaf on rollers), opened by Sunny's remote */
  function makeGate() { const T = M.H.T, K = kit(), g = K.geo(), gc = K.geo(), x0 = -12.4, x1 = -1.1, z = 25.0, H2 = 2.15;
    g.col('#6a6e72').rm(0.4, 0.8); g.tube([[x0, 0.12, z], [x1, 0.12, z]], 0.035, 6, {}).tube([[x0, H2, z], [x1, H2, z]], 0.035, 6, {}); for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 4) g.tube([[x, 0.1, z], [x, H2 + 0.02, z]], 0.03, 6, {});
    g.tube([[x0, 0.12, z], [x0 + 2.8, H2, z]], 0.02, 4, {}); g.col('#2a2a2a').rm(0.6, 0.5); for (const x of [x0 + 0.5, x1 - 0.5]) g.push().tr(x, 0.06, z).rz(PI / 2).cyl(0, -0.03, 0, 0.06, 0.06, 0.06, 10).pop();
    g.col('#c4302a').rm(0.6, 0).box((x0 + x1) / 2, 1.2, z + 0.03, 0.9, 0.3, 0.01); // a red plate on the leaf
    gc.quad([x0, 0.12, z], [x1, 0.12, z], [x1, H2, z], [x0, H2, z]);
    const grp = new T.Group(), m1 = K.mesh(g, 'paint'), m2 = K.mesh(gc, K.mat.chainlink); m2.castShadow = false; grp.add(m1, m2); M.scene.add(grp); M._dispose.push(m1.geometry, m2.geometry);
    M.gate = { grp, k: 0, want: 0, snd: 0 }; }
  function gateSet(open) { const G = M.gate; if (!G) return; if (G.want !== (open ? 1 : 0)) { G.want = open ? 1 : 0; sfx('metalGroan', { x: -6.75, y: 1, z: 25, vol: 0.5, duration: 2.2 }, 'whoosh'); } }
  function gateTick(dt) { const G = M.gate; if (!G) return; if (G.k === G.want) return; G.k = G.want ? Math.min(1, G.k + dt / 3.2) : Math.max(0, G.k - dt / 3.2); G.grp.position.x = -sstep(0, 1, G.k) * 10.6; try { M.sp.set('gate', G.k < 0.35); } catch (e) {} }

  /* ---- the van: in from the street, a right turn through the gate, nose to the bays */
  const VR = 5.75, VL0 = 51, VL1 = PI / 2 * VR, VL2 = 27.25 - 16.2, VLEN = VL0 + VL1 + VL2;
  function vanAt(s, o) { if (s < VL0) { o.x = 50 - s; o.z = 33; o.h = -PI / 2; } else if (s < VL0 + VL1) { const a = (s - VL0) / VR; o.x = -1 - VR * Math.sin(a); o.z = 27.25 + VR * Math.cos(a); o.h = Math.atan2(-Math.cos(a), -Math.sin(a)); } else { o.x = -6.75; o.z = 27.25 - (s - VL0 - VL1); o.h = PI; } return o; }
  const _vo = { x: 0, z: 0, h: 0 };
  function makeVan() { const K = kit(); let rig = null; try { rig = K.vehicle('van', { color: '#d8d0bc', seed: 2, lights: true }); } catch (e) { return null; } M.scene.add(rig.group);
    M.van = { rig, s: VLEN, v: 0, x: -6.75, z: 16.2, h: PI, on: false, out: false, eng: null, done: null }; vanPlace(); return M.van; }
  function vanPlace() { const VN = M.van; if (!VN) return; VN.rig.group.position.set(VN.x, 0, VN.z); VN.rig.group.rotation.y = VN.h; }
  function vanDrive(onDone) { const VN = M.van; if (!VN) { if (onDone) onDone(); return; } VN.s = 0; VN.v = 13; VN.on = true; VN.out = false; VN.done = onDone || null; VN.rig.group.visible = true; try { VN.rig.setLights(true); } catch (e) {}
    VN.eng = loopH('carEngine', { kind: 'van', x: 50, y: 1, z: 33 }); }
  function vanLeave(onDone) { const VN = M.van; if (!VN) { if (onDone) onDone(); return; } VN.s = VLEN; VN.v = 0; VN.v2 = 0; VN.d = 0; VN.on = true; VN.out = true; VN.done = onDone || null; if (!VN.eng) VN.eng = loopH('carEngine', { kind: 'van', x: VN.x, y: 1, z: VN.z }); }
  // in: along the line to the bay; out: reverse out along it to the street, then away west
  function vanTick(dt) { const VN = M.van; if (!VN || !VN.on) return; const o = _vo; let dir = 1, steer = 0, sp = 0;
    if (!VN.out) { const left = VLEN - VN.s; VN.v = Math.min(VN.s < VL0 - 6 ? 13 : 6.5, Math.sqrt(2 * 5 * Math.max(0, left)) + 0.25); VN.s = Math.min(VLEN, VN.s + VN.v * dt); vanAt(VN.s, o); sp = VN.v; steer = VN.s > VL0 && VN.s < VL0 + VL1 ? 0.7 : 0; }
    else if (VN.s > VL0) { VN.v = Math.min(VN.v + 2.5 * dt, 3.4); VN.s = Math.max(VL0, VN.s - VN.v * dt); vanAt(VN.s, o); sp = VN.v; dir = -1; steer = VN.s < VL0 + VL1 ? 0.7 : 0; }
    else { VN.v2 = Math.min(VN.v2 + 3.6 * dt, 12); VN.d += VN.v2 * dt; o.x = -1 - VN.d; o.z = 33; o.h = -PI / 2; sp = VN.v2; }
    VN.x = o.x; VN.z = o.z; VN.h = o.h; vanPlace(); try { VN.rig.setSteer(steer); VN.rig.setBrake(!VN.out && VLEN - VN.s < 6); } catch (e) {}
    for (const w of VN.rig.wheels) w.spin.rotation.x += dir * sp * dt / ((VN.rig.dims && VN.rig.dims.wheelRadius) || 0.36);
    if (VN.eng) try { VN.eng.set({ x: o.x, y: 1, z: o.z, rate: clamp(0.3 + sp / 16, 0, 1), load: 0.6 }); } catch (e) {}
    const end = VN.out ? VN.d > 70 : VN.s >= VLEN - 0.01; if (end) { VN.on = false; VN.v = 0; try { VN.rig.setBrake(false); } catch (e) {} if (VN.eng) { try { VN.eng.stop(1.2); } catch (e) {} VN.eng = null; } if (VN.done) { const f = VN.done; VN.done = null; f(); } } }

  /* ---- the lowrider: Sunny's pride (nobody touches it); its hydraulics have a mind of their own */
  function makeLow() { const K = kit(), p = P_.lowrider; let rig = null; try { rig = K.vehicle('lowrider', { color: '#6a1838', seed: 4 }); } catch (e) { try { rig = K.vehicle('sedan', { color: '#6a1838', seed: 4 }); } catch (e2) { return null; } }
    rig.group.position.set(p[0], 0, p[2]); rig.group.rotation.y = -2.5; M.scene.add(rig.group); const d = rig.dims || { len: 5.4, width: 2 };
    const h = -2.5, L = (d.len || 5.4) * 0.32; for (const k of [-1, 0, 1]) { try { M.sp.circle(p[0] + Math.sin(h) * L * k, p[2] + Math.cos(h) * L * k, 1.05, { h: 1.3, cover: 'low', mat: 'metal', tag: 'low' }); } catch (e) {} }
    M.low = { rig, t: 0, on: 0, y0: rig.body ? rig.body.position.y : 0 }; return M.low; }
  function lowBounce() { const L = M.low; if (!L) return; L.on = 3.4; L.t = 0; sfx('metalGroan', { x: P_.lowrider[0], y: 0.8, z: P_.lowrider[2], vol: 0.6, duration: 1.2 }, 'whoosh'); }
  function lowTick(dt) { const L = M.low; if (!L || !L.rig.body) return; if (L.on <= 0) return; L.on -= dt; L.t += dt; const b = L.rig.body, k = clamp(L.on / 3.4, 0, 1), s = Math.abs(Math.sin(L.t * 7.5));
    b.position.y = L.y0 + s * 0.38 * k; b.rotation.x = Math.sin(L.t * 7.5 + 0.8) * 0.06 * k; b.rotation.z = Math.sin(L.t * 3.7) * 0.03 * k; if (s > 0.98 && L._s <= 0.98) sfx('carDoorThunk', { x: P_.lowrider[0], y: 0.5, z: P_.lowrider[2], vol: 0.4 * k + 0.1, pitch: 1.3 }); L._s = s;
    if (L.on <= 0) { b.position.y = L.y0; b.rotation.x = 0; b.rotation.z = 0; } }

  /* ---- Sunny: Sunny Vega, mechanic, armourer, the crew's bank; walks on the space's paths, talks when it is her line */
  function makeSunny() { if (!window.HModels || !HModels.person) return null; let rig = null; try { rig = HModels.person('sunny', { seed: 1 }); } catch (e) { return null; } if (!rig) return null;
    M.scene.add(rig.group); M.sunny = { rig, x: -3.2, z: 20.5, h: PI * 0.8, pose: 'idle', k: 0.3, path: null, pi: 0, run: false, done: null, look: null, hide: false }; sunnyPlace(); return M.sunny; }
  function sunnyAt(x, z, h, ps) { const SN = M.sunny; if (!SN) return; SN.x = x; SN.z = z; SN.h = h === undefined ? SN.h : h; SN.path = null; SN.run = false; if (ps) SN.pose = ps; sunnyPlace(); }
  function sunnyGo(to, onDone, ps) { const SN = M.sunny; if (!SN) { if (onDone) onDone(); return; } let p = null; try { p = M.sp.path([SN.x, 0, SN.z], [to[0], 0, to[1]]); } catch (e) {} SN.path = p && p.length ? p.map(q => [q.x, q.z]) : []; SN.path.push([to[0], to[1]]); SN.pi = 0; SN.run = true; SN.done = onDone || null; SN.endH = to[2]; SN.endPose = ps || 'idle'; }
  function sunnyPlace() { const SN = M.sunny; if (!SN) return; SN.rig.group.position.set(SN.x, 0, SN.z); SN.rig.group.rotation.y = SN.h; SN.rig.group.visible = !SN.hide; }
  function sunnyTick(dt) { const SN = M.sunny; if (!SN) return;
    if (SN.run && SN.path) { const q = SN.path[SN.pi]; if (!q) { SN.run = false; if (SN.endH !== undefined) SN.h = SN.endH; SN.pose = SN.endPose || 'idle'; if (SN.done) { const f = SN.done; SN.done = null; f(); } }
      else { const dx = q[0] - SN.x, dz = q[1] - SN.z, d = hyp(dx, dz), v = (M.T.fast ? 4.2 : 1.6) * dt; if (d < v + 0.04) { SN.x = q[0]; SN.z = q[1]; SN.pi++; } else { SN.x += dx / d * v; SN.z += dz / d * v; SN.h += wrapA(Math.atan2(dx, dz) - SN.h) * Math.min(1, dt * 10); } } }
    else if (SN.look) { const s = window.HGun && HGun.session, a = SN.look === 'cur' ? (s && s.cur) : null; if (a) { const th = Math.atan2(a.x - SN.x, a.z - SN.z); SN.h += wrapA(th - SN.h) * Math.min(1, dt * 3); } }
    sunnyPlace(); let talk = false; try { const sg = kit() && HLAKit.saying ? HLAKit.saying() : null; talk = !!(sg && sg.who === 'sunny' && sg.left > 0); } catch (e) {}
    pose(SN.rig, SN.run ? 'walk' : talk && SN.pose === 'idle' ? 'talk' : SN.pose, 'idle', M.t, SN.run ? 1 : SN.k); }

  /* ---- Yoav's eye on steel: rings over the house plates that show through the plywood while the ability lasts */
  function makeRings() { const T = M.H.T, cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.strokeStyle = '#7ff0ff'; c.lineWidth = 9; c.shadowColor = '#7ff0ff'; c.shadowBlur = 14; c.beginPath(); c.arc(64, 64, 44, 0, TAU); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(64, 64, 26, 0, TAU); c.stroke();
    const tex = new T.CanvasTexture(cv), mat = new T.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true, color: 0xffffff, fog: false }); M._dispose.push(tex, mat); const grp = new T.Group(); grp.visible = false; M.scene.add(grp); const list = [];
    for (const it of steelGrp('house')) { const s = new T.Sprite(mat); s.renderOrder = 30; s.scale.set(0.9, 0.9, 1); s.position.set(it.x, 1.25, it.z); grp.add(s); list.push(s); }
    const s2 = new T.Sprite(mat); s2.renderOrder = 30; s2.scale.set(0.9, 0.9, 1); s2.position.set(-30.6, 1.3, -36.6); grp.add(s2); list.push(s2); M.rings = { grp, list, mat, t: 0 }; }
  function ringsTick(dt) { const R = M.rings; if (!R) return; const s = window.HGun && HGun.session, on = !!(s && s.eyeT > 0) && (M.phase === 'range' || M.phase === 'course'); R.grp.visible = on; if (!on) return; R.t += dt; R.mat.opacity = 0.65 + Math.sin(R.t * 6) * 0.25; R.mat.rotation = R.t * 0.8; }

  /* ================================================================ Sunny's bench: the loadout screen
     Two slots per member, any unlocked weapon in either (the crate weapons show greyed: "at the Jackals"); a 3D turntable of the weapon on
     the bench; stats against what is in the slot now. Keys: 1-6 / Q / E / Tab member, arrows slot + weapon, Enter done. Touch: tap. */
  const BENCH = { on: false, mi: 0, slot: 0, ids: [], los: {}, el: null, onDone: null, botT: 0, note: '', noteT: 0, said: 0, changed: 0 };
  const WD = () => (window.HGun && HGun.W) || {};
  const unlockedList = () => { const u = (M.o && M.o.unlocked) || (HGun.LOADOUT && HGun.LOADOUT.unlocked) || []; return u.filter(n => WD()[n]); };
  const crateList = () => ((HGun.LOADOUT && HGun.LOADOUT.crateWeapons) || ['HAMSA', 'SABABA 40', 'SHOFAR']).filter(n => WD()[n] && unlockedList().indexOf(n) < 0);
  const isGold = (id, name) => id === 'gefen' && (name === 'ARAK-15' || name === 'VESPER 9' || name === 'VESPER 9 x2');
  const clsName = w => { const k = 'gn_c_' + w.cls, s = tx(k); return s !== k ? s : tx('gn_c_' + String(w.cls).replace(/\d+$/, '')); };
  // stats 0..1 (bars) and the number shown beside each
  function wStats(name) { const w = WD()[name]; if (!w) return null; const pj = w.proj, shot = pj ? (pj.dmg || 0) : w.dmg * (w.pellets || 1);
    return [
      ['gr_b_dmg', Math.sqrt(clamp(shot / 180, 0, 1)), (w.pellets > 1 ? w.dmg + '×' + w.pellets : String(Math.round(shot)))],
      ['gr_b_rate', clamp(w.rpm / 900, 0.04, 1), String(w.rpm)],
      ['gr_b_range', pj ? 0.55 : Math.sqrt(clamp(w.r1 / 160, 0, 1)), pj ? '~40 m' : Math.round(w.r1) + ' m'],
      ['gr_b_acc', clamp(1 - Math.log10(1 + (w.aim || 0.5) * 4) / Math.log10(11.4) * 0.92, 0.05, 1), Math.round(clamp(1 - Math.log10(1 + (w.aim || 0.5) * 4) / Math.log10(11.4) * 0.92, 0.05, 1) * 100) + '%'],
      ['gr_b_mag', Math.sqrt(clamp(w.mag / 100, 0.01, 1)), String(w.mag)],
      ['gr_b_hand', clamp(((w.move || 1) - 0.8) / 0.2 * 0.55 + (1 - clamp(w.reload / 4, 0, 1)) * 0.25 + (1 - clamp((w.draw || 0.4) / 0.8, 0, 1)) * 0.2, 0.05, 1), ''] ].map(r => { if (r[0] === 'gr_b_hand') r[2] = Math.round(r[1] * 100) + '%'; return r; }); }
  const power = name => { const s = wStats(name); return s ? (s[0][1] * 0.4 + s[1][1] * 0.25 + s[2][1] * 0.2 + s[3][1] * 0.15) : 0; };
  function loadoutsNow() { const lo = {}; try { for (const m of HGun.members()) lo[m.id] = m.actor && m.actor.slots ? m.actor.slots.map(s => s.name) : (m.actor && m.actor.loadout ? m.actor.loadout.slice() : []); } catch (e) {} return lo; }

  function benchOpen(onDone) { if (!ui.$ || BENCH.on) return; BENCH.on = true; BENCH.onDone = onDone || null; BENCH.botT = 0; BENCH.changed = 0; BENCH.note = '';
    try { HGun.freeze(true); } catch (e) {} try { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } catch (e) {} try { HGun.hud(false); HGun.objective(null); } catch (e) {}
    { const a0 = cur(); if (a0 && hyp(a0.x - P_.turntable[0], a0.z - P_.turntable[2]) < 3.2) { BENCH.back = [a0.id, a0.x, a0.z, a0.h]; try { HGun.teleport(a0.id, 10.0, -3.1, 0, 2.2); } catch (e) {} } else BENCH.back = null; }
    BENCH.ids = HGun.members().map(m => m.id); BENCH.los = loadoutsNow(); const c = cur(); BENCH.mi = Math.max(0, BENCH.ids.indexOf(c ? c.id : 'gefen')); BENCH.slot = 0;
    const el = ui.$.bench; BENCH.el = el; const VK = window.HVilla && HVilla.kit;
    el.innerHTML = '<div class="hd"><b>' + tx('gr_b_title') + '</b><i>' + tx('gr_b_sub') + '</i></div><div class="mem">' + BENCH.ids.map((id, i) => '<button tabindex="-1" data-m="' + i + '"' + (VK && VK.faceCss ? ' style="' + VK.faceCss(id) + '"' : '') + '><i class="pf"></i><div>' + nameOf(id) + '<small></small></div><kbd>' + (i + 1) + '</kbd></button>').join('') + '</div>' +
      '<div class="pan"><h3><span></span><small></small></h3><div class="slots"><button tabindex="-1" data-s="0"><span>' + tx('gr_b_slot1') + '</span><b></b></button><button tabindex="-1" data-s="1"><span>' + tx('gr_b_slot2') + '</span><b></b></button></div>' +
      '<div class="list"></div><div class="stats"></div><div class="note"></div><div class="btns"><small>' + (isTouch() ? '' : tx('gr_b_keys')) + '</small><button tabindex="-1" class="df">' + tx('gr_b_default') + '</button><button tabindex="-1" class="go">' + tx('gr_b_done') + '</button></div></div><div class="wn"><b></b><i></i></div>';
    const tap = (q, f) => el.querySelectorAll(q).forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(b); }));
    tap('.mem button', b => { BENCH.mi = +b.dataset.m; BENCH.slot = 0; benchRender(); sfx('click'); }); tap('.slots button', b => { BENCH.slot = +b.dataset.s; benchRender(); sfx('click'); });
    tap('.btns .df', () => benchDefault()); tap('.btns .go', () => benchClose());
    el.classList.add('on'); benchRender(); benchCam(); }
  function benchCam() { const p = P_.turntable, rtl = lang() === 'he', compact = !!(M.H && M.H.stage && M.H.stage.classList && M.H.stage.classList.contains('compact'));
    try { HGun.cam((dt, cam) => { const t = M.t, sx = (rtl ? -1 : 1) * (compact ? 0.2 : 0.14); cam.position.set(p[0] + Math.sin(t * 0.18) * 0.18, p[1] + 0.52, p[2] + 1.42); cam.lookAt(p[0] + sx, p[1] + 0.12, p[2]); cam.fov = compact ? 46 : 40; cam.updateProjectionMatrix(); }); } catch (e) {} }
  function benchRender() { const el = BENCH.el; if (!el || !BENCH.on) return; const id = BENCH.ids[BENCH.mi], lo = BENCH.los[id] || [], W_ = WD();
    el.querySelectorAll('.mem button').forEach((b, i) => { const mid = BENCH.ids[i]; b.classList.toggle('on', i === BENCH.mi); b.querySelector('small').textContent = (BENCH.los[mid] || []).join(' · '); });
    el.querySelector('.pan h3 span').textContent = nameOf(id); el.querySelector('.pan h3 small').textContent = tx('gn_ab_' + id) + ' · ' + tx('gr_b_frags', { n: (HGun.LOADOUT && HGun.LOADOUT.frags && HGun.LOADOUT.frags[id]) || 2 });
    el.querySelectorAll('.slots button').forEach((b, i) => { b.classList.toggle('on', i === BENCH.slot); b.querySelector('b').textContent = (lo[i] || '—') + (isGold(id, lo[i]) ? ' ★' : ''); });
    const inSlot = lo[BENCH.slot], other = lo[1 - BENCH.slot], list = unlockedList(), locked = crateList(); const L = el.querySelector('.list');
    L.innerHTML = list.concat(locked).map(n => { const w = W_[n], lk = locked.indexOf(n) >= 0; return '<button tabindex="-1" data-w="' + n + '" class="' + (n === inSlot ? 'hi cur' : '') + (n === other ? ' other' : '') + (lk ? ' lock' : '') + '"><b>' + n + '</b><i>' + (lk ? tx('gr_b_jackals') : clsName(w)) + '</i><u style="--w:' + (power(n) * 100).toFixed(0) + '%"></u></button>'; }).join('');
    L.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); benchPick(b.dataset.w); }));
    const st = wStats(inSlot), S_ = el.querySelector('.stats'); S_.innerHTML = st ? st.map(r => '<span>' + tx(r[0]) + '</span><u style="--w:' + (r[1] * 100).toFixed(0) + '%"></u><em>' + r[2] + '</em>').join('') : '';
    el.querySelector('.note').textContent = BENCH.note || ''; el.querySelector('.wn b').textContent = inSlot || ''; el.querySelector('.wn i').textContent = inSlot && W_[inSlot] ? clsName(W_[inSlot]) + (isGold(id, inSlot) ? ' · ' + tx('gr_b_gold') : '') : '';
    ttShow(inSlot, isGold(id, inSlot)); }
  function benchPick(name) { const id = BENCH.ids[BENCH.mi], lo = (BENCH.los[id] || []).slice(); if (!name || !WD()[name]) return;
    if (crateList().indexOf(name) >= 0) { BENCH.note = tx('gr_b_jackals') + ' · ' + name; sfx('click', { pitch: 0.6 }); benchRender(); return; }
    if (lo[BENCH.slot] === name) return; BENCH.note = '';
    if (lo[1 - BENCH.slot] === name) { lo[1 - BENCH.slot] = lo[BENCH.slot]; BENCH.note = tx('gr_b_inuse'); } lo[BENCH.slot] = name; BENCH.los[id] = lo; BENCH.changed++;
    try { HGun.setLoadout(id, lo); } catch (e) {} sfx('click'); if (BENCH.said < 2 && !RUN.busy) { BENCH.said++; RUN2.run([['say', 'sunny', ['gr_bp1', 'gr_bp2', 'gr_bp3', 'gr_bp4'][(BENCH.changed + BENCH.mi) % 4]]]); } benchRender(); }
  function benchStep(d) { const id = BENCH.ids[BENCH.mi], list = unlockedList(), lo = BENCH.los[id] || []; let i = list.indexOf(lo[BENCH.slot]); i = (i + d + list.length) % list.length; benchPick(list[i]); }
  function benchDefault() { const st = (HGun.LOADOUT && HGun.LOADOUT.start) || {}, id = BENCH.ids[BENCH.mi], d = (M._lo0 && M._lo0[id]) || st[id]; if (!d) return; BENCH.los[id] = d.slice(); try { HGun.setLoadout(id, d.slice()); } catch (e) {} BENCH.note = ''; sfx('click'); benchRender(); }
  function benchKey(k) { if (!BENCH.on) return; const rtl = lang() === 'he';
    if (/^Digit[1-6]$/.test(k)) { const i = +k.slice(5) - 1; if (i < BENCH.ids.length) { BENCH.mi = i; BENCH.slot = 0; sfx('click'); benchRender(); } }
    else if (k === 'Tab' || k === 'KeyE') { BENCH.mi = (BENCH.mi + 1) % BENCH.ids.length; BENCH.slot = 0; sfx('click'); benchRender(); }
    else if (k === 'KeyQ') { BENCH.mi = (BENCH.mi + BENCH.ids.length - 1) % BENCH.ids.length; BENCH.slot = 0; sfx('click'); benchRender(); }
    else if (k === 'ArrowLeft' || k === 'ArrowRight') { BENCH.slot = (k === 'ArrowRight') !== rtl ? 1 : 0; sfx('click'); benchRender(); }
    else if (k === 'ArrowUp') benchStep(-1); else if (k === 'ArrowDown') benchStep(1);
    else if (k === 'Enter' || k === 'NumpadEnter') benchClose(); }
  function benchClose() { if (!BENCH.on) return; BENCH.on = false; if (BENCH.el) { BENCH.el.classList.remove('on'); BENCH.el.innerHTML = ''; } BENCH.el = null; ttShow(null);
    M._lo = loadoutsNow(); try { if (BENCH.back) HGun.teleport(BENCH.back[0], BENCH.back[1], BENCH.back[2], 0, BENCH.back[3]); } catch (e) {} BENCH.back = null; try { HGun.cam(null); HGun.hud(true); HGun.freeze(false); if (M._obj) HGun.objective(M._obj); } catch (e) {} sfx('click'); const f = BENCH.onDone; BENCH.onDone = null; if (f) f(); }
  function benchTick(dt) { if (!BENCH.on) return; if (M.T.bot) { BENCH.botT += dt; // the bot: one change for show (a member's second slot), then done
      if (BENCH.botT > 0.6 / FAST() && !BENCH._bot1) { BENCH._bot1 = true; const i = BENCH.ids.indexOf('ido'); if (i >= 0) { BENCH.mi = i; BENCH.slot = 1; benchRender(); benchPick('VESPER 9 x2'); } }
      if (BENCH.botT > 1.6 / FAST()) benchClose(); } }

  /* ================================================================ more lines (the steps added with the flow) */
  if (typeof I18N !== 'undefined') {
    Object.assign(I18N.he, {
      gr_t_pick: 'איסוף', gr_td_pick: 'עברו מעל לוח השריון על הרצפה. (נשק על הרצפה אוספים עם E.)', gr_tm_pick: 'עברו מעל לוח השריון על הרצפה. (נשק על הרצפה: כפתור השימוש.)', gr_ts_pick: 'שריון. מתנה ממני. החוב עובר לגפן.',
      gr_t_auto: 'ירי אוטומטי', gr_td_auto: '', gr_tm_auto: 'כפתור AUTO: יורה לבד כשהכוונת על מטרה. נגיעה מדליקה, נגיעה מכבה.', gr_ts_auto: 'בטלפון יש לכם עוזר. אל תתרגלו.',
      gr_t_pause: 'הפסקה', gr_td_pause: 'Esc או P: הפסקה. (קליק על המשחק מחזיר את העכבר.)', gr_tm_pause: 'כפתור ההפסקה למעלה: הפסקה.',
      gr_o_tutDone: 'האימון הושלם', gr_k_station: 'תחנה {n}/{m} · {s}', gr_k_ready: 'מוכנים?', gr_t_done: 'סיימתם את האימון', gr_t_skipped: 'דילגתם: {n}',
      gr_cam: 'מצלמה', gr_u_wall: 'קיר התוכנית', gr_u_bench: 'השולחן של סאני', gr_u_post: 'המסלול', gr_u_bell: 'הפעמון',
      gr_nopit: 'לא פה. מול הבור.', gr_bestNo: 'עוד אין שיא',
    });
    Object.assign(I18N.en, {
      gr_t_pick: 'Pick-ups', gr_td_pick: 'Walk over the armour plate on the floor. (Weapons on the floor are picked up with E.)', gr_tm_pick: 'Walk over the armour plate on the floor. (Weapons on the floor: the USE button.)', gr_ts_pick: "Armour. A gift from me. Gefen's paying.",
      gr_t_auto: 'Auto-fire', gr_td_auto: '', gr_tm_auto: 'The AUTO button fires by itself while the reticle is on a target. Tap on, tap off.', gr_ts_auto: "On a phone you get a helper. Don't get used to it.",
      gr_t_pause: 'Pause', gr_td_pause: 'Esc or P: pause. (Click the game to grab the mouse again.)', gr_tm_pause: 'The pause button at the top: pause.',
      gr_o_tutDone: 'Training complete', gr_k_station: 'Station {n}/{m} · {s}', gr_k_ready: 'Ready?', gr_t_done: 'Training complete', gr_t_skipped: 'Skipped: {n}',
      gr_cam: 'Camera', gr_u_wall: 'The plan wall', gr_u_bench: "Sunny's bench", gr_u_post: 'The course', gr_u_bell: 'The bell',
      gr_nopit: 'Not here. Facing the pit.', gr_bestNo: 'No record yet',
    });
  }

  /* ================================================================ the flow: phases, films, the tutorial, the course
     arrive (the van in, Sunny, the lines) -> roam (free; the plan wall in the office starts the pitch) -> plan (Gefen's pitch, three
     choices) -> bench (Sunny's loadout screen) -> range (the tutorial: small checked steps, each skippable after a few seconds)
     -> course (timed, three medals) -> leave (into the van; the course and the bench stay open). */
  const PHASES = ['arrive', 'roam', 'plan', 'bench', 'range', 'course', 'leave'];
  const MEDAL = { gold: 72, silver: 98, bronze: 135 };
  const SKIP_T = 5, ST_SKIP_T = 9; // s before a tutorial step / a course station can be skipped
  const PIT = [17.4, -44.6, 29.6, -32.4];
  const MARKS = { // where the others wait: [x, z, h]
    arrive: [[-4.7, 15.3], [-3.5, 16.7], [-2.5, 14.9], [-4.3, 18.2], [-2.2, 17.9], [-1.3, 16.1]],
    wall: [[-21.6, -2.6], [-20.3, -1.8], [-18.7, -1.8], [-17.4, -2.6], [-22.6, -1.2], [-16.3, -1.2]],
    audience: [[-6.2, -9.6], [-3.8, -9.4], [-1.4, -9.6], [1.2, -9.4], [3.6, -9.6], [6.0, -9.4]],
    van: [[-4.6, 15.0], [-3.4, 16.4], [-2.4, 14.6], [-4.4, 18.0], [-2.2, 17.6], [-1.2, 15.8]],
  };
  const SUNNY = { arrive: [-1.5, 12.6], gate: [-3.2, 20.6], wall: [-17.2, -4.6], bench: [9.35, -4.5], range: [-5.2, -11.0], post: [14.5, -9.6], van: [-3.0, 12.6] };
  const curId = () => { const a = cur(); return a ? a.id : null; };
  const inSes = id => { try { return HGun.members().some(m => m.id === id); } catch (e) { return false; } };
  const near = (a, p, r) => !!(a && p && hyp(a.x - p[0], a.z - p[2]) < r);
  const facing = (x, z, tx_, tz_) => Math.atan2(tx_ - x, tz_ - z);
  const music = (name, k) => { try { if (window.HAudio) { if (HAudio.music) HAudio.music(name || null); if (HAudio.musicIntensity && k !== undefined) HAudio.musicIntensity(k); } } catch (e) {} };

  // the others go to marks and stay (the player's member is left alone)
  function holdOthers(list, faceTo, o) { o = o || {}; let i = 0; const c = curId();
    for (const m of HGun.members()) { if (m.id === c && !o.all) continue; const p = list[i++ % list.length], h = p[2] !== undefined ? p[2] : faceTo ? facing(p[0], p[1], faceTo[0], faceTo[1]) : PI;
      try { HGun.hold(m.id, [p[0], 0, p[1], h], { walk: !!o.walk }); } catch (e) {} if (o.tp) try { HGun.teleport(m.id, p[0], p[1], 0, h); } catch (e) {} } }
  function releaseAll() { try { for (const m of HGun.members()) HGun.hold(m.id, null); } catch (e) {} }
  function refill(id) { const a = memberA(id || curId()); if (!a || !a.slots) return; for (const s of a.slots) { try { if (s.d && s.d.reserve > 0) s.reserve = Math.max(s.reserve, s.d.reserve); } catch (e) {} } }
  function clearObj() { M._obj = null; try { HGun.objective(null); } catch (e) {} }
  function setObj(titleKey, lines, at, r) { M._obj = { title: tx(titleKey), lines: lines || [], at: at || null, r: r || 1.0 }; try { HGun.objective(BENCH.on ? null : M._obj); } catch (e) {} }

  /* ---- the speaker camera for the films: over the listeners' shoulders onto whoever talks; a cut when the speaker changes */
  const TC = { on: false, who: null, init: false, wide: null, hold: 0 };
  function posOf(who, out) { if (who === 'sunny') { const SN = M.sunny; if (!SN || SN.hide) return null; out[0] = SN.x; out[1] = 0; out[2] = SN.z; return out; }
    if (IDS.indexOf(who) < 0) return null; const a = memberA(who); if (!a || a.away) return null; out[0] = a.x; out[1] = a.y || 0; out[2] = a.z; return out; }
  const _sp = [0, 0, 0], _q = [0, 0, 0];
  function talkCam(wide) { TC.wide = wide; TC.who = undefined; TC.init = false; TC.on = true;
    HGun.cam((dt, cam) => { const T = M.H.T; if (!TC.p) { TC.p = new T.Vector3(); TC.l = new T.Vector3(); TC.tp = new T.Vector3(); TC.tl = new T.Vector3(); }
      let who = null; try { const sg = HLAKit.saying && HLAKit.saying(); who = sg && sg.left > 0 ? sg.who : null; } catch (e) {}
      const W = TC.wide; let cut = false;
      if (who && posOf(who, _sp)) { // the listeners: everyone else within 7 m
        let cx = 0, cz = 0, n = 0; for (const m of HGun.members()) { if (m.id === who || m.actor.away) continue; const d = hyp(m.x - _sp[0], m.z - _sp[2]); if (d < 7.5 && d > 0.6) { cx += m.x; cz += m.z; n++; } }
        if (who !== 'sunny' && M.sunny && !M.sunny.hide) { const d = hyp(M.sunny.x - _sp[0], M.sunny.z - _sp[2]); if (d < 7.5) { cx += M.sunny.x * 2; cz += M.sunny.z * 2; n += 2; } }
        if (n) { cx /= n; cz /= n; } else { cx = W.pos[0]; cz = W.pos[2]; }
        // a medium single of the speaker from the listeners' side, 30-40 degrees off their axis (the side that is clear of people)
        let dx = cx - _sp[0], dz = cz - _sp[2]; const d = hyp(dx, dz) || 1; dx /= d; dz /= d;
        if (who !== TC.who) { let best = null, bs = -1e9; for (const a of [0.6, -0.6, 1.0, -1.0, 0.3, -0.3]) { const c_ = Math.cos(a), s_ = Math.sin(a), ux = dx * c_ - dz * s_, uz = dz * c_ + dx * s_; let sc = -Math.abs(a) * 2 + (a * (TC.side || 1) < 0 ? 0.5 : 0);
            const px = _sp[0] + ux * 3.2, pz = _sp[2] + uz * 3.2; // people near the line of sight block it
            for (const m of HGun.members()) { if (m.id === who) continue; const qx = m.x - _sp[0], qz = m.z - _sp[2], t = clamp((qx * ux + qz * uz) / 3.2, 0, 1); if (t <= 0.05) continue; const ex = _sp[0] + ux * 3.2 * t - m.x, ez = _sp[2] + uz * 3.2 * t - m.z; if (hyp(ex, ez) < 0.55) sc -= 6; }
            if (who !== 'sunny' && M.sunny && !M.sunny.hide) { const qx = M.sunny.x - _sp[0], qz = M.sunny.z - _sp[2], t = clamp((qx * ux + qz * uz) / 3.2, 0, 1); if (t > 0.05 && hyp(_sp[0] + ux * 3.2 * t - M.sunny.x, _sp[2] + uz * 3.2 * t - M.sunny.z) < 0.55) sc -= 6; }
            try { const r = M.sp.ray([_sp[0], 1.5, _sp[2]], [px, 1.55, pz], { mode: 'sight', actors: false }); if (r) sc -= 3; } catch (e) {}
            if (sc > bs) { bs = sc; best = a; } } TC.ang = best === null ? 0.6 : best; TC.side = TC.ang > 0 ? 1 : -1; }
        { const a = TC.ang || 0.6, c_ = Math.cos(a), s_ = Math.sin(a), ux = dx * c_ - dz * s_, uz = dz * c_ + dx * s_; TC.tp.set(_sp[0] + ux * 3.2, 1.58, _sp[2] + uz * 3.2); TC.tl.set(_sp[0] - uz * 0.1, (_sp[1] || 0) + 1.42, _sp[2] + ux * 0.1); }
        // keep it out of walls: from the speaker's head toward the camera spot
        try { const r = M.sp.ray([TC.tl.x, TC.tl.y, TC.tl.z], [TC.tp.x, TC.tp.y, TC.tp.z], { mode: 'sight', actors: false }); if (r) { const ex = r.x - TC.tl.x, ey = r.y - TC.tl.y, ez = r.z - TC.tl.z, el = hyp(ex, ey, ez) || 1, k = Math.max(1.3, el - 0.3) / el; TC.tp.set(TC.tl.x + ex * k, TC.tl.y + ey * k, TC.tl.z + ez * k); } } catch (e) {}
        if (who !== TC.who) cut = true;
      } else { TC.tp.set(W.pos[0], W.pos[1], W.pos[2]); TC.tl.set(W.look[0], W.look[1], W.look[2]); if (who !== TC.who && TC.who !== undefined && TC.who) cut = true; }
      if (!TC.init || cut) { TC.p.copy(TC.tp); TC.l.copy(TC.tl); TC.init = true; } else { const k = 1 - Math.exp(-dt * 1.6); TC.p.lerp(TC.tp, k); TC.l.lerp(TC.tl, k); }
      TC.who = who; cam.position.copy(TC.p); cam.position.y += Math.sin(M.t * 0.6) * 0.012; cam.lookAt(TC.l); cam.fov = who ? 31 : (W.fov || 46); cam.updateProjectionMatrix(); }); }
  function fixedCam(pos, look, fov, drift) { const p0 = pos.slice(), l0 = look.slice(); let t = 0;
    HGun.cam((dt, cam) => { t += dt; const d = drift || [0, 0, 0]; cam.position.set(p0[0] + d[0] * t, p0[1] + d[1] * t, p0[2] + d[2] * t); cam.lookAt(l0[0], l0[1], l0[2]); cam.fov = fov || 46; cam.updateProjectionMatrix(); }); }
  const CAM = { // fixed shots (shot(name)); [pos, look, fov]
    est: [[16, 3.4, 40.5], [-6, 3.6, 12], 52], street: [[10, 2.0, 37.5], [-6.75, 1.4, 30], 50], forecourt: [[3.8, 1.75, 21.8], [-3.2, 1.35, 14.8], 46],
    office: [[-15.0, 2.1, 8.6], [-22, 1.3, -2.5], 60], wall: [[-19.5, 1.95, -2.4], [-19.5, 1.85, -5.86], 52], bays: [[13.5, 3.0, 9.0], [-2, 1.0, -2], 62],
    bench: [[12.5, 1.55, -2.6], [12.5, 1.0, -5.4], 50], lowrider: [[8.5, 1.4, 22.4], [12.6, 0.8, 18.4], 48], van: [[0.5, 1.6, 22.0], [-6.75, 1.2, 15.5], 48],
    range: [[0, 4.2, -6.4], [0, 1.0, -30], 60], lanes: [[1.6, 1.7, -13.0], [0, 1.5, -34], 50], house: [[-12.5, 4.4, -26.5], [-24.5, 0.6, -39], 56], pit: [[21.0, 2.6, -25.0], [23.5, 0.4, -38.5], 54],
    mg: [[31.6, 2.2, -15.0], [16, 0.8, -32], 56], course: [[24, 6.5, -2.0], [-6, 0, -30], 58], top: [[0.01, 58, 4], [0, 0, -10], 56], back: [[0, 2.2, -45.5], [0, 2.2, 6], 60], gary: [[-9.6, 1.5, -18.0], [-11.6, 1.0, -20.6], 46],
  };

  /* ---- phases */
  function enter(ph, how) { M.phase = ph; M._pt = 0; M._phHow = how || 'fresh'; try { HGun.phase = ph; } catch (e) {}
    if (ph === 'arrive') arriveGo(); else if (ph === 'roam') roamGo(); else if (ph === 'plan') planGo(); else if (ph === 'bench') benchGo(); else if (ph === 'range') rangeGo(); else if (ph === 'course') courseGo(); else if (ph === 'leave') leaveGo(); }

  /* ---- arrive: the van comes in off the street, Sunny opens the gate, the six climb out */
  function arriveGo() { const fast = M.T.fast; HGun.peace(true); HGun.freeze(true); HGun.hud(false); ui.film(true); M._film = 'arrive';
    // the six wait out of sight behind the building until the van stops
    HGun.members().forEach((m, i) => { try { HGun.teleport(m.id, -4 + i * 1.6, -24, 0, PI); } catch (e) {} });
    if (M.gate) { M.gate.k = 0; M.gate.want = 0; M.gate.grp.position.x = 0; try { M.sp.set('gate', true); } catch (e) {} }
    sunnyAt(SUNNY.gate[0], SUNNY.gate[1], 0.4, 'idle'); if (M.sunny) M.sunny.look = null;
    const VN = M.van; let opened = false;
    fixedCam(CAM.street[0], CAM.street[1], 50); M._camFollowVan = true;
    ui.card(true, tx('gr_title'), tx('gr_sub')); M._cardT = fast ? 0.5 : 3.6; ui.skip(true, () => skipFilm());
    music('la_day', 0);
    vanDrive(() => arrived());
    M._vanGate = () => { if (!opened && VN && VN.s > 18) { opened = true; gateSet(true); RUN2.run([['say', 'sunny', 'gr_a1']]); } };
    function arrived() { M._camFollowVan = false; M._vanGate = null; if (M.phase !== 'arrive') return;
      HGun.members().forEach((m, i) => { const p = MARKS.arrive[i % 6]; try { HGun.teleport(m.id, -5.25, 15.6 + (i % 3) * 0.6, 0, PI / 2); HGun.hold(m.id, [p[0], 0, p[1], facing(p[0], p[1], SUNNY.arrive[0], SUNNY.arrive[1])], { walk: true }); } catch (e) {} });
      sunnyGo([SUNNY.arrive[0], SUNNY.arrive[1], facing(SUNNY.arrive[0], SUNNY.arrive[1], -3.3, 16.4)]);
      sfx('carDoorThunk', { x: -5.5, y: 1, z: 16, vol: 0.9 });
      talkCam({ pos: CAM.forecourt[0], look: CAM.forecourt[1], fov: 46 });
      RUN.run([['wait', 0.9], ['say', 'ido', 'gr_a2'], ['say', 'sunny', 'gr_a3'], ['say', 'gefen', 'gr_a4'], ['say', 'sunny', 'gr_a5'], ['say', 'gefen', 'gr_a6'],
        ['say', 'yoav', 'gr_a7'], ['say', 'sunny', 'gr_a8'], ['say', 'gefen', 'gr_a9'], ['say', 'sunny', 'gr_a10'], ['say', 'dolev', 'gr_a11'], ['say', 'sunny', 'gr_a12'], ['say', 'nehorai', 'gr_a13'], ['say', 'sunny', 'gr_a14'],
        ['wait', 0.4], ['fn', () => endFilm()]]); } }
  function skipFilm() { const f = M._film; if (!f) return; RUN.stop(); RUN2.stop(); try { if (HLAKit.sayClear) HLAKit.sayClear(); } catch (e) {} if (f === 'arrive') { const VN = M.van; if (VN && VN.on) { VN.s = VLEN; VN.on = false; vanAt(VN.s, VN); vanPlace(); if (VN.eng) { try { VN.eng.stop(0.2); } catch (e) {} VN.eng = null; } VN.done = null; } gateSet(true);
      HGun.members().forEach((m, i) => { const p = MARKS.arrive[i % 6]; try { HGun.teleport(m.id, p[0], p[1], 0, facing(p[0], p[1], SUNNY.arrive[0], SUNNY.arrive[1])); } catch (e) {} }); sunnyAt(SUNNY.arrive[0], SUNNY.arrive[1], facing(SUNNY.arrive[0], SUNNY.arrive[1], -3.3, 16.4), 'idle'); }
    if (f === 'plan') { planEnd(true); return; } if (f === 'leave') { leaveEnd(); return; } endFilm(); }
  function endFilm() { const f = M._film; M._film = null; ui.skip(false); ui.film(false); ui.card(false); HGun.cam(null); HGun.freeze(false); HGun.hud(true); TC.on = false;
    if (f === 'arrive') { M._seen = true; enter('roam'); } }

  /* ---- roam: free walk in peace; the gags; the plan wall starts the pitch */
  const GAGS = [
    ['coffee', [-24.6, 0, -4.4], 1.4, (id) => [['say', id, 'gr_g_coffee1'], ['say', 'sunny', 'gr_g_coffee2'], ['say', id, 'gr_g_coffee3'], ['say', 'sunny', 'gr_g_coffee4']]],
    ['lift', [-6.75, 0, 2.0], 1.8, (id) => [['say', id, 'gr_g_lift1'], ['say', 'sunny', 'gr_g_lift2']]],
    ['radio', [2.4, 0, -4.5], 1.4, () => { M._radio = !M._radio; music(M._radio ? 'la_day' : null, 0); sfx('tvClick', { x: 2.4, y: 1.1, z: -5.3 }, 'click'); return [['say', 'sunny', M._radio ? 'gr_g_radioOn' : 'gr_g_radioOff']]; }],
    ['couch', [-24.4, 0, 3.0], 1.5, (id) => id === 'dolev' ? [['say', 'dolev', 'gr_g_couchD'], ['say', 'sunny', 'gr_g_couch2']] : [['say', id, 'gr_g_couch1'], ['say', 'sunny', 'gr_g_couch2']]],
    ['debt', [-13.9, 0, 3.2], 1.4, (id) => id === 'gefen' ? [['say', 'gefen', 'gr_g_debtG'], ['say', 'sunny', 'gr_g_debtG2']] : [['say', id, 'gr_g_debt1'], ['say', 'sunny', 'gr_g_debt2'], ['say', 'gefen', 'gr_g_debtG'], ['say', 'sunny', 'gr_g_debtG2']]],
    ['low', [10.4, 0, 19.6], 2.0, (id) => { lowBounce(); return [['wait', 0.6], ['say', id, 'gr_g_low1'], ['say', 'sunny', 'gr_g_low2']]; }],
    ['vend', [-24.4, 0, 11.9], 1.3, (id) => [['say', id, 'gr_g_vend1'], ['say', 'sunny', 'gr_g_vend2']]],
    ['van', [-5.2, 0, 16.2], 1.6, () => (M.phase === 'leave' ? null : [['say', 'sunny', 'gr_g_van1']])],
  ];
  function makeGags() { for (const g of GAGS) { const key = 'gr_u_' + g[0];
      const u = HGun.use({ x: g[1][0], z: g[1][2], r: g[2], label: tx(key), bot: false, tag: 'gag', can: () => !RUN.busy && !BENCH.on && M.phase !== 'course' && !(g[0] === 'van' && M.phase === 'leave'), onUse: (m) => { const lines = g[3](m && m.id ? m.id : curId()); if (lines && lines.length && !RUN.busy) RUN2.run(lines); M.stats.gags[g[0]] = (M.stats.gags[g[0]] | 0) + 1; } });
      if (u) M._uses.push(u); } }
  function roamGo() { HGun.peace(true); HGun.freeze(false); HGun.cam(null); releaseAll(); music('la_day', 0); M._radio = true;
    // the film leaves the player at the van's side door: put him a step clear of it, facing the plan wall (else the camera starts in the van's panel)
    { const a = cur(); if (a && hyp(a.x + 6.75, a.z - 16.2) < 4.6) { const px = -5.6, pz = 9.9; try { HGun.teleport(a.id, px, pz, 0, facing(px, pz, -19.5, -4.1)); } catch (e) {} } }
    sunnyGo([SUNNY.wall[0], SUNNY.wall[1], facing(SUNNY.wall[0], SUNNY.wall[1], -19.5, -2)]);
    if (!M._wallUse) { M._wallUse = HGun.use({ x: -19.5, z: -4.1, r: 1.7, label: tx('gr_p_wall'), tag: 'wall', can: () => M.phase === 'roam' && !RUN.busy, onUse: () => { if (M.phase === 'roam') enter('plan'); } }); if (M._wallUse) M._uses.push(M._wallUse); }
    setObj('gr_o_title', [tx('gr_o_wall'), { t: tx('gr_o_roam') }], [-19.5, 0, -4.1], 1.2); }

  /* ---- plan: Gefen's pitch at the wall, three beats, a choice in each */
  const PLAN_CAMS = { wall: [[-19.5, 1.9, -2.1], [-19.5, 1.9, -5.86], 46], map: [[-19.1, 1.95, -3.7], [-19.1, 1.95, -5.86], 40], group: [[-15.4, 2.0, 1.4], [-20.2, 1.35, -3.0], 54] };
  function planGo() { const fast = M.T.fast; HGun.freeze(true); HGun.hud(false); ui.film(true); M._film = 'plan'; ui.skip(true, () => skipFilm()); M._choices = [];
    clearObj(); if (M._wallUse) M._wallUse.enable(false);
    // Gefen at the wall's east side, the others in a loose arc facing it; Sunny leans on the cabinets
    const c = curId(); let i = 0; for (const m of HGun.members()) { if (m.id === 'gefen') { HGun.teleport('gefen', -16.9, -4.7, 0, facing(-16.9, -4.7, -20, -1.6)); continue; } const p = MARKS.wall[i++ % 6]; HGun.teleport(m.id, p[0], p[1], 0, facing(p[0], p[1], -19.2, -5.6)); try { HGun.hold(m.id, [p[0], 0, p[1], facing(p[0], p[1], -19.2, -5.6)]); } catch (e) {} }
    try { HGun.hold('gefen', [-16.9, 0, -4.7, facing(-16.9, -4.7, -20, -1.6)]); } catch (e) {} void c;
    sunnyAt(-14.3, -2.4, facing(-14.3, -2.4, -19, -3), 'crossed'); music('la_day', 0);
    const wideCam = { pos: PLAN_CAMS.group[0], look: PLAN_CAMS.group[1], fov: 54 };
    const wall = () => fixedCam(PLAN_CAMS.wall[0], PLAN_CAMS.wall[1], 46, [0, 0, -0.05]), map = () => fixedCam(PLAN_CAMS.map[0], PLAN_CAMS.map[1], 40, [0.04, 0, 0]), talk = () => talkCam(wideCam);
    const ch = (n, title, opts) => ['choice', title, opts, v => { M._choices[n] = v; RUN.insert(planReply(n, v)); }];
    RUN.run([['fn', wall], ['say', 'gefen', 'gr_p1'], ['fn', talk], ['say', 'dolev', 'gr_p2'], ['say', 'yoav', 'gr_p3'], ['say', 'sunny', 'gr_p3b'],
      ['fn', map], ['say', 'gefen', 'gr_p4'], ['say', 'gefen', 'gr_p5'], ['fn', talk], ['say', 'nehorai', 'gr_p6'], ['say', 'gefen', 'gr_p7'],
      ch(0, 'gr_c1', [['ido', 'gr_c1a', 'a'], ['hadar', 'gr_c1b', 'b'], ['yoav', 'gr_c1c', 'c']]),
      ['fn', wall], ['say', 'gefen', 'gr_p8'], ['fn', talk], ['say', 'dolev', 'gr_p9'], ['say', 'gefen', 'gr_p10'], ['say', 'ido', 'gr_p11'], ['say', 'hadar', 'gr_p12'], ['say', 'ido', 'gr_p13'],
      ch(1, 'gr_c2', [['nehorai', 'gr_c2a', 'a'], ['gefen', 'gr_c2b', 'b'], ['dolev', 'gr_c2c', 'c']]),
      ['fn', map], ['say', 'gefen', 'gr_p14'], ['say', 'gefen', 'gr_p15'], ['fn', talk], ['say', 'yoav', 'gr_p16'], ['say', 'gefen', 'gr_p17'], ['say', 'sunny', 'gr_p18'],
      ch(2, 'gr_c3', [['yoav', 'gr_c3a', 'a'], ['nehorai', 'gr_c3b', 'b'], ['hadar', 'gr_c3c', 'c']]),
      ['say', 'sunny', 'gr_p19'], ['say', 'gefen', 'gr_p20'], ['say', 'sunny', 'gr_p21'], ['wait', 0.3], ['fn', () => planEnd(false)]]); }
  function planReply(n, v) { const R = [
      { a: [['say', 'sunny', 'gr_c1a2']], b: [['say', 'gefen', 'gr_c1b2']], c: [['say', 'dolev', 'gr_c1c2']] },
      { a: [['say', 'ido', 'gr_c2a2']], b: [['say', 'ido', 'gr_c2b2']], c: [['say', 'hadar', 'gr_c2c2']] },
      { a: [['say', 'gefen', 'gr_c3a2'], ['say', 'sunny', 'gr_c3a3']], b: [['say', 'gefen', 'gr_c3b2']], c: [['say', 'gefen', 'gr_c3c2'], ['say', 'dolev', 'gr_c3c3']] } ];
    return (R[n] && R[n][v]) || []; }
  function planEnd(skipped) { if (M.phase !== 'plan') return; RUN.stop(); for (let i = 0; i < 3; i++) if (!M._choices[i]) M._choices[i] = 'a'; M._film = null; ui.skip(false); ui.film(false); ui.choose(null);
    HGun.cam(null); HGun.freeze(false); HGun.hud(true); releaseAll(); M._planSeen = true; enter('bench', skipped ? 'skip' : 'fresh'); }

  /* ---- bench: walk to Sunny's bench in bay 2, the loadout screen */
  function benchGo() { HGun.peace(true); sunnyGo([SUNNY.bench[0], SUNNY.bench[1], PI / 2]);
    if (!M._benchUse) { M._benchUse = HGun.use({ x: P_.bench[0], z: P_.bench[2], r: 1.5, label: tx('gr_p_bench'), tag: 'bench', can: () => !BENCH.on && !RUN.busy && M.phase !== 'course' && !M._film,
      onUse: () => { const first = M.phase === 'bench'; benchOpen(() => { if (first && M.phase === 'bench') { RUN2.stop(); RUN.run([['say', 'sunny', 'gr_b4']]); enter('range'); } });
        if (first && !RUN.busy) RUN2.run([['say', 'sunny', 'gr_b1'], ['say', 'gefen', 'gr_b2'], ['say', 'sunny', 'gr_b3']]); } }); if (M._benchUse) M._uses.push(M._benchUse); }
    setObj('gr_o_title', [tx('gr_o_bench')], [P_.bench[0], 0, P_.bench[2]], 1.1); }

  /* ---- range: the tutorial, one small checked step at a time */
  const TUT = { on: false, i: 0, list: [], st: null, done: [], skipped: [], okT: 0, intro: false };
  const steelSet = (grp, idx) => { const L = steelGrp(grp); return idx ? idx.map(i => L[i]).filter(Boolean) : L; };
  const STEPS = [
    { id: 'move', at: [0, 0, -14.3], r: 1.25, check: s => near(cur(), s.at, s.r) },
    { id: 'look', setup: s => { const S = HGun.session; s.y0 = S.cam.yaw; s.p0 = S.cam.pitch; s.acc = 0; }, tick: (s) => { const S = HGun.session; s.acc += Math.abs(wrapA(S.cam.yaw - s.y0)) + Math.abs(S.cam.pitch - s.p0) * 1.4; s.y0 = S.cam.yaw; s.p0 = S.cam.pitch; s.prog = Math.min(1, s.acc / 2.2); }, check: s => s.acc > 2.2, bar: true },
    { id: 'fire', at: [0, 0, -14.3], steel: () => [steelOf('lane', 2 * 3 + 0)], need: 1 },
    { id: 'aim', at: [0, 0, -14.3], steel: () => [steelOf('lane', 2 * 3 + 2)], need: 1, ev: { aim: 1 }, check: s => s.hits >= 1 && s.evs.aim },
    { id: 'reload', ev: { reload: 1 } },
    { id: 'swap', ev: { weapon: 1 } },
    { id: 'pick', setup: s => { const a = cur(); if (a) a.armor = Math.min(a.armor || 0, 20); const p = a ? [a.x + Math.sin(a.h) * 2.2, a.z + Math.cos(a.h) * 2.2] : [2.2, -13]; const g = M.sp.ground(p[0], p[1], 2); s.pk = HGun.pickup('armor', p[0], g === null ? 0 : g, p[1], { ttl: 0 }); s.at = [p[0], 0, p[1]]; }, ev: { pickup: 1 }, end: s => { try { if (s.pk && s.pk.remove) s.pk.remove(); } catch (e) {} } },
    { id: 'pop', at: [0, 0, -14.3], steel: () => steelSet('field', [0, 2, 4]), need: 3 },
    { id: 'sprint', at: [-11.9, 0, -12.0], r: 1.4, tick: s => { const a = cur(); if (a && a.sprint) s.sp = true; }, check: s => s.sp && near(cur(), s.at, s.r) },
    { id: 'vault', at: [-14.8, 0, -12.0], r: 1.2, ev: { vault: 1 }, check: s => s.evs.vault || (cur() && cur().x < -14.1 && s.east) , tick: s => { const a = cur(); if (a && a.x > -12.7) s.east = true; } },
    { id: 'cover', at: [-21.6, 0, -12.0], r: 1.1, ev: { cover: 1 } },
    { id: 'peek', steel: () => steelSet('cover'), need: 3 },
    { id: 'roll', ev: { roll: 1 } },
    { id: 'melee', at: [-11.6, 0, -19.4], r: 1.3, ev: { gary: 1 } },
    { id: 'shoulder', desk: true, tick: s => { const S = HGun.session; if (s.side0 === undefined) s.side0 = S.cam.side; if (S.cam.side !== s.side0) s.ok = true; }, check: s => s.ok },
    { id: 'auto', touch: true, tick: s => { if (s.a0 === undefined) s.a0 = !!HGun.autoFire; if (!!HGun.autoFire !== s.a0) s.ok = true; }, check: s => s.ok },
    { id: 'house', at: [-15.8, 0, -34.7], r: 1.6, steel: () => steelSet('house'), need: 4, atNeed: false },
    { id: 'nade', at: [23.5, 0, -27.6], r: 1.6, setup: s => { const a = cur(); if (a && a.frags < 1) HGun.give(a.id, 'FRAG', 1); }, ev: { pit: 1 } },
    { id: 'mount', at: [28.4, 0, -17.3], r: 1.4, ev: { mount: 1 } },
    { id: 'mover', steel: () => steelGrp('mover'), need: 2 },
    { id: 'dismount', ev: { dismount: 1 }, check: s => s.evs.dismount || !(cur() && cur().mount) },
    { id: 'revive', setup: s => tripStart(s), tick: s => tripTick(s), ev: { revive: 1 }, p: () => ({ n: nameOf(TUT.trip || 'hadar') }), end: () => { try { if (TUT.trip) { const a = memberA(TUT.trip); if (a && (a.down || a.out)) HGun.reviveAll(); } } catch (e) {} } },
    { id: 'pause', ev: {}, check: s => s.t > (M.T.fast ? 0.4 : 3.2), soft: true },
    { id: 'switch', ev: { switch: 1 } },
  ].concat(IDS.map(id => ({ id: 'ab_' + id, ab: id, ev: { ability: 1 } })));
  function tutList() { const touch = isTouch(); return STEPS.filter(s => !(s.desk && touch) && !(s.touch && !touch) && (!s.ab || inSes(s.ab))); }
  function rangeGo() { HGun.peace(true); HGun.freeze(false); HGun.cam(null); releaseAll(); music(null);
    sunnyGo([SUNNY.range[0], SUNNY.range[1], facing(SUNNY.range[0], SUNNY.range[1], 0, -14)]);
    setObj('gr_o_title', [tx('gr_o_range')], [0, 0, -11.2], 1.6);
    if (M._rangeZone) { try { M._rangeZone.remove(); } catch (e) {} } M._rangeZone = HGun.zone([-11.3, -17, 11.3, -8.4], () => { if (M.phase === 'range' && !TUT.intro) rangeIntro(); }, { once: true }); }
  function rangeIntro() { TUT.intro = true; HGun.peace(false); holdOthers(MARKS.audience, null, { walk: false }); clearObj();
    RUN.run([['say', 'sunny', 'gr_r1'], ['say', 'dolev', 'gr_r2'], ['say', 'sunny', 'gr_r3'], ['fn', () => tutStart()]]); }
  function tutStart() { TUT.on = true; TUT.list = tutList(); TUT.i = -1; TUT.done = []; TUT.skipped = []; tutNext(); }
  function tutNext() { const prev = TUT.st; if (prev) { try { if (prev.def.end) prev.def.end(prev); } catch (e) {} for (const it of prev.arms || []) arm(it, false); }
    TUT.i++; TUT.okT = 0; if (TUT.i >= TUT.list.length) { tutEnd(); return; }
    const d = TUT.list[TUT.i], s = { def: d, id: d.id, t: 0, hits: 0, evs: {}, at: d.at || null, r: d.r || 1.4, arms: [], prog: 0, botT: 0, skipIn: SKIP_T };
    TUT.st = s; refill(); if (d.setup) { try { d.setup(s); } catch (e) { console.error('HGarage tut', e); } }
    if (d.steel) { s.arms = d.steel().filter(Boolean); for (const it of s.arms) arm(it, true, { keepUp: false }); }
    if (d.ab) abilitySetup(s);
    const line = d.ab ? 'gr_ts_ab_' + d.ab : 'gr_ts_' + d.id; if (tx(line) !== line && tx(line)) { RUN2.stop(); RUN2.run([['say', 'sunny', line]]); }
    setObj('gr_o_title', [tx('gr_o_tut', { n: TUT.i + 1, m: TUT.list.length }), { t: tutTitle(s), cur: true }], s.at ? s.at : null, s.r * 0.8);
    sfx('click', { pitch: 1.4, vol: 0.5 }); }
  function tutTitle(s) { const d = s.def; if (d.ab) return tx('gr_t_ab', { ab: tx('gn_ab_' + d.ab), n: nameOf(d.ab) }); return tx('gr_t_' + d.id); }
  function tutHint(s) { const d = s.def, touch = isTouch();
    if (d.ab) { const here = curId() === d.ab, order = (HGun.session && HGun.session.order) || IDS, k = order.indexOf(d.ab) + 1; return tx((touch ? 'gr_tm_' : 'gr_td_') + (here ? 'abHere' : 'ab'), { k: k || '', n: nameOf(d.ab) }); }
    return tx((touch ? 'gr_tm_' : 'gr_td_') + d.id, d.p ? d.p() : undefined); }
  function abilitySetup(s) { const id = s.def.ab;
    if (id === 'dolev') { try { HGun.hold('dolev', [23.5, 0, -27.4, PI]); } catch (e) {} s.at = [23.5, 0, -27.4]; }
    if (id === 'ido') { const it = steelGrp('mover')[0]; if (it) { arm(it, true, { v: 6.5 }); s.arms.push(it); } }
    if (id === 'yoav') { for (const it of steelGrp('house')) { arm(it, true); s.arms.push(it); } } }
  function tutEv(ev) { const s = TUT.st; if (!TUT.on || !s || TUT.okT > 0) return; const ty = ev.type, mine = ev.actor && ev.actor === cur();
    if (ty === 'aim' && ev.on && mine) s.evs.aim = 1;
    if ((ty === 'reload' || ty === 'roll' || ty === 'vault' || ty === 'pickup') && mine) s.evs[ty] = 1;
    if (ty === 'weapon' && mine && s.id === 'swap') s.evs.weapon = 1;
    if (ty === 'cover' && ev.on && mine) s.evs.cover = 1;
    if (ty === 'mount' && mine) { if (ev.on) s.evs.mount = 1; else s.evs.dismount = 1; }
    if (ty === 'revive') s.evs.revive = 1;
    if (ty === 'switch' && ev.user) s.evs.switch = 1;
    if (ty === 'ability' && s.def.ab && ev.name === s.def.ab) { s.evs.ability = 1; abilityQuip(s.def.ab); }
    if (ty === 'melee' && mine && M.gary) { const a = cur(), p = P_.gary; if (hyp(a.x - p[0], a.z - p[2]) < 2.4) { garyHit(1); s.evs.gary = 1; if (!RUN.busy) RUN2.run([['say', 'sunny', M.gary.hits % 2 ? 'gr_gary1' : 'gr_gary2']]); } }
    if (ty === 'explode' && ev.x > PIT[0] && ev.x < PIT[2] && ev.z > PIT[1] && ev.z < PIT[3]) s.evs.pit = 1; }
  function abilityQuip(id) { const L = { yoav: [['say', 'yoav', 'gr_tk_yoav']], hadar: [['say', 'sunny', 'gr_tk_hadar']], ido: [['say', 'ido', 'gr_tk_ido'], ['say', 'hadar', 'gr_tk_ido2']],
      gefen: [['say', 'gefen', 'gr_tk_gefen'], ['say', 'sunny', 'gr_tk_gefen2']], nehorai: [['say', 'nehorai', 'gr_tk_nehorai']], dolev: [['say', 'dolev', 'gr_tk_dolev'], ['say', 'sunny', 'gr_tk_dolev2']] }[id];
    if (id === 'gefen') { const it = steelOf('lane', 2 * 3 + 1); if (it) { arm(it, true, { gold: true }); M._goldPlate = it; } }
    if (L) { RUN2.stop(); RUN2.run(L); } }
  function tripStart(s) { let best = null, bd = 1e9; const a = cur(); for (const m of HGun.members()) { if (m.id === (a && a.id) || m.down) continue; const d = a ? hyp(m.x - a.x, m.z - a.z) : 0; if (d < bd) { bd = d; best = m; } }
    TUT.trip = best ? best.id : null; s.sub = 'come'; if (!best || !a) { s.evs.revive = 1; return; }
    s.tp = [a.x + Math.sin(a.h + 0.6) * 2.3, a.z + Math.cos(a.h + 0.6) * 2.3]; const g = M.sp.ground(s.tp[0], s.tp[1], 2); if (g === null) s.tp = [a.x - 1.6, a.z + 1.2];
    try { HGun.hold(best.id, [s.tp[0], 0, s.tp[1], facing(s.tp[0], s.tp[1], a.x, a.z)]); } catch (e) {} }
  function tripTick(s) { if (s.sub !== 'come' || !TUT.trip) return; const m = memberA(TUT.trip); if (!m) { s.evs.revive = 1; return; }
    if (hyp(m.x - s.tp[0], m.z - s.tp[1]) < 0.9 || s.t > 6) { s.sub = 'down'; const god = HGun.T.god; HGun.T.god = false; try { m.inv = 0; m.armor = 0; m.hurt(1e6); } catch (e) {} HGun.T.god = god; try { HGun.hold(TUT.trip, null); } catch (e) {}
      if (!m.down) s.evs.revive = 1; RUN2.stop(); RUN2.run([['say', TUT.trip, 'gr_trip'], ['say', 'sunny', 'gr_ts_revive']]); } }
  function tutTick(dt) { const s = TUT.st; if (!TUT.on || !s) return; const d = s.def; s.t += dt;
    if (TUT.okT > 0) { TUT.okT -= dt; if (TUT.okT <= 0) tutNext(); else ui.tut(true, { n: TUT.i + 1, m: TUT.list.length, title: tutTitle(s), hint: tutHint(s), prog: '', ok: true, skipIn: 0 }); return; }
    if (d.tick) { try { d.tick(s, dt); } catch (e) {} }
    if (s.arms.length && d.need) { s.hits = s.arms.filter(it => it.st !== 'armed').length; s.prog = s.hits / d.need; }
    let ok = false; if (d.check) ok = !!d.check(s); else if (d.need) ok = s.hits >= d.need; else if (d.ev) { const k = Object.keys(d.ev); ok = k.length ? k.every(q => s.evs[q]) : true; }
    if (M.T.bot && !ok) { const a = cur(), there = !s.at || near(a, s.at, Math.max(1.6, s.r + 0.3)); if (there) s.botT += dt; if (s.botT > (d.need ? 6 : 0.7) / FAST() * (d.need ? 1 : 1) || s.t > 14) ok = true; }
    if (ok) { TUT.done.push(s.id); TUT.okT = (M.T.fast ? 0.15 : 0.9); sfx('checkpoint', { vol: 0.5 }, 'click'); if (!d.soft && rnd() < 0.42 && !RUN.busy && !RUN2.busy) RUN2.run([['say', 'sunny', 'gr_ok' + (1 + ((rnd() * 5) | 0))]]); return; }
    const skipIn = Math.max(0, Math.ceil(SKIP_T / FAST() - s.t)); s.skipIn = skipIn;
    const prog = d.need ? tx('gr_t_prog', { n: s.hits, m: d.need }) : d.bar ? Math.round(s.prog * 100) + '%' : '';
    ui.$ && (ui.$.onTutSkip = () => tutSkip()); ui.tut(true, { n: TUT.i + 1, m: TUT.list.length, title: tutTitle(s), hint: tutHint(s), prog, ok: false, skipIn }); }
  function tutSkip() { const s = TUT.st; if (!TUT.on || !s || TUT.okT > 0 || s.t < SKIP_T / FAST()) return; TUT.skipped.push(s.id); if (!RUN.busy && TUT.skipped.length % 3 === 1) RUN2.run([['say', 'sunny', 'gr_sk1']]); sfx('click', { pitch: 0.8 }); tutNext(); }
  function tutEnd() { TUT.on = false; TUT.st = null; ui.tut(false); steelAllIdle(); if (M._goldPlate) { arm(M._goldPlate, false); M._goldPlate = null; } releaseAll(); try { HGun.reviveAll(); } catch (e) {}
    ui.flash(tx('gr_t_done'), 2.2, '#8fe3d6'); holdOthers(MARKS.audience);
    RUN.run([['wait', 0.6], ['say', 'sunny', 'gr_k0'], ['say', 'dolev', 'gr_k0b'], ['say', 'sunny', 'gr_k0c'], ['say', 'gefen', 'gr_k0d'], ['fn', () => coursePost()]]); }
  function coursePost() { sunnyGo([SUNNY.post[0], SUNNY.post[1], facing(SUNNY.post[0], SUNNY.post[1], 0, -20)]); makePost();
    setObj('gr_o_title', [tx('gr_o_startC'), { t: tx('gr_o_course') }], [P_.start[0] - 0.9, 0, P_.start[2] + 0.4], 1.0); M._coursePending = true; }
  function makePost() { if (M._postUse) return; M._postUse = HGun.use({ x: P_.start[0] - 0.9, z: P_.start[2] + 0.4, r: 1.5, label: tx('gr_p_course'), tag: 'post', can: () => !CR.on && !RUN.busy && !BENCH.on && !M._film && (M.phase === 'range' || M.phase === 'leave'), onUse: () => enter('course') });
    if (M._postUse) M._uses.push(M._postUse); }

  /* ---- course: against the clock; 7 stations; the bell ends it */
  const CR = { on: false, i: 0, t: 0, pen: 0, stT: 0, arms: [], s0: null, count: 0, done: false, gefenHits: 0 };
  const STATIONS = [
    { k: 'gr_s1', at: [0, 0, -14.3], r: 1.6, steel: () => steelSet('lane').filter(it => it.row === 1) },
    { k: 'gr_s2', at: [-14.9, 0, -12.0], r: 1.3, check: () => { const a = cur(); return a && a.x < -14.0 && a.z > -16.5 && a.z < -7.5; } },
    { k: 'gr_s3', at: [-21.6, 0, -12.0], r: 1.3, steel: () => steelSet('cover') },
    { k: 'gr_s4', at: [-15.8, 0, -34.7], r: 1.6, steel: () => steelSet('house') },
    { k: 'gr_s5', at: [23.5, 0, -27.6], r: 1.6, pit: true },
    { k: 'gr_s6', at: [28.4, 0, -17.3], r: 1.4, steel: () => steelGrp('mover'), mv: 3.4 },
    { k: 'gr_s7', at: [P_.start[0] - 0.9, 0, P_.start[2] + 0.4], r: 1.3, bell: true },
  ];
  function courseGo() { M._coursePending = false; CR.on = true; CR.i = -1; CR.t = 0; CR.pen = 0; CR.count = M.T.fast ? 0.6 : 3.2; CR.done = false; CR.cnt = 4; CR.gefenHits = 0; CR.skips = 0; HGun.peace(false); RUN2.stop();
    const a = cur(); if (a) { HGun.teleport(a.id, P_.start[0] - 0.9, P_.start[2] - 0.6, 0, PI * 1.12); refill(a.id); if (a.frags < 2) HGun.give(a.id, 'FRAG', 2 - a.frags); }
    holdOthers(MARKS.audience, null, { tp: false }); steelAllIdle(); sunnyAt(SUNNY.post[0], SUNNY.post[1], facing(SUNNY.post[0], SUNNY.post[1], 0, -20), 'idle');
    const st = HGun.stats() || {}; CR.s0 = { shots: st.shots | 0, hits: st.hits | 0 }; HGun.freeze(true); music('la_fight', 1);
    setObj('gr_o_course', [tx('gr_k_ready')], null); ui.clock(true, 0, tx('gr_k_need', { g: fmtT(MEDAL.gold), s: fmtT(MEDAL.silver), b: fmtT(MEDAL.bronze) }), false); }
  function courseStation(i) { for (const it of CR.arms) arm(it, false); CR.arms = []; CR.i = i; CR.stT = 0; CR.botT = 0; const S_ = STATIONS[i]; if (!S_) return;
    if (S_.steel) { CR.arms = S_.steel().filter(Boolean); for (const it of CR.arms) arm(it, true, { v: S_.mv }); } CR.pit = false;
    setObj('gr_o_course', [tx('gr_k_station', { n: i + 1, m: STATIONS.length, s: tx(S_.k) })], S_.at, S_.r * 0.8);
    if (S_.bell && !M._bellUse) { M._bellUse = HGun.use({ x: S_.at[0], z: S_.at[2], r: 1.4, label: tx('gr_p_bell'), tag: 'bell', can: () => CR.on && STATIONS[CR.i] && STATIONS[CR.i].bell, onUse: () => { bellRing(); courseEnd(); } }); if (M._bellUse) M._uses.push(M._bellUse); }
    if (M._bellUse) M._bellUse.enable(!!S_.bell); if (M._postUse) M._postUse.enable(false); }
  function courseTick(dt) { if (!CR.on) return;
    if (CR.count > 0) { const n = Math.ceil(CR.count / (M.T.fast ? 0.2 : 1)); CR.count -= dt; const n2 = Math.ceil(Math.max(0, CR.count) / (M.T.fast ? 0.2 : 1));
      if (n2 !== CR.cnt) { CR.cnt = n2; if (n2 > 0) { ui.count(String(n2)); sfx('beep', { vol: 0.6 }, 'click'); } } void n;
      if (CR.count <= 0) { ui.count(tx('gr_k_go')); bellRing(); sfx('beep', { vol: 0.8, pitch: 1.6 }, 'click'); HGun.freeze(false); courseStation(0); } return; }
    if (CR.done) return; CR.t += dt; CR.stT += dt; const S_ = STATIONS[CR.i]; if (!S_) return;
    let ok = false; if (S_.steel) ok = CR.arms.length && CR.arms.every(it => it.st !== 'armed'); else if (S_.check) ok = S_.check(); else if (S_.pit) ok = CR.pit; else if (S_.bell) ok = false;
    if (M.T.bot && !ok && !S_.bell) { if (near(cur(), S_.at, S_.r + 1.6) || S_.steel) CR.botT += dt; if (CR.botT > (S_.steel ? 7 : 0.8) / FAST() || CR.stT > 16) ok = true; }
    if (ok) { sfx('checkpoint', { vol: 0.6 }, 'click'); ui.flash('✓ ' + tx(S_.k), 1.0, '#8fe3d6'); courseStation(CR.i + 1); }
    const skipOn = !S_.bell && CR.stT > ST_SKIP_T / FAST(); if (ui.$) ui.$.onStSkip = () => { if (CR.on && !CR.done && STATIONS[CR.i] && !STATIONS[CR.i].bell && CR.stT > ST_SKIP_T / FAST()) { CR.pen += 10; CR.skips++; ui.pen(tx('gr_k_pen', { s: 10 })); courseStation(CR.i + 1); } };
    ui.clock(true, CR.t + CR.pen, tx('gr_k_station', { n: CR.i + 1, m: STATIONS.length, s: tx(S_.k) }), skipOn); }
  function courseEv(ev) { if (!CR.on || CR.done || CR.count > 0) return; const S_ = STATIONS[CR.i]; if (!S_) return;
    if (ev.type === 'explode' && S_.pit && ev.x > PIT[0] && ev.x < PIT[2] && ev.z > PIT[1] && ev.z < PIT[3]) CR.pit = true; }
  function courseEnd() { if (!CR.on || CR.done) return; CR.done = true; for (const it of CR.arms) arm(it, false); CR.arms = []; steelAllIdle();
    const st = HGun.stats() || {}, shots = (st.shots | 0) - CR.s0.shots, hits = (st.hits | 0) - CR.s0.hits, acc = shots > 0 ? clamp(hits / shots, 0, 1) : 0, time = +(CR.t + CR.pen).toFixed(2);
    const medal = time <= MEDAL.gold ? 'gold' : time <= MEDAL.silver ? 'silver' : time <= MEDAL.bronze ? 'bronze' : 'none';
    const score = Math.max(0, Math.round(12000 - time * 60 + acc * 3000 - CR.skips * 400));
    const rank = m => ['none', 'bronze', 'silver', 'gold'].indexOf(m); const prev = M.best; const isBest = !prev || time < prev.time;
    if (isBest) M.best = { time, medal, score, acc: +acc.toFixed(3) }; if (!M.medal || rank(medal) > rank(M.medal)) M.medal = medal;
    M.course = { time, pen: CR.pen, skips: CR.skips, score, acc: +acc.toFixed(3), medal, runs: (M.course ? M.course.runs : 0) + 1 };
    ui.clock(false); ui.medal(true, { medal, time, pen: CR.pen, score, acc, best: M.best.time, isBest }); music('la_day', 0);
    RUN2.stop(); RUN.run([['wait', 1.2], ['say', 'sunny', 'gr_km_' + medal], ['fn', () => { CR.on = false; enter('leave', 'course'); }]]); }

  /* ---- leave: the van; the course and the bench stay open */
  function leaveGo() { HGun.peace(true); releaseAll(); makePost(); if (M._postUse) M._postUse.enable(true); if (M._bellUse) M._bellUse.enable(false);
    sunnyGo([SUNNY.van[0], SUNNY.van[1], facing(SUNNY.van[0], SUNNY.van[1], -5, 16)]);
    if (!M._vanUse) { M._vanUse = HGun.use({ x: -5.1, z: 15.4, r: 1.6, label: tx('gr_p_van'), tag: 'van', can: () => M.phase === 'leave' && !RUN.busy && !BENCH.on && !M._film, onUse: () => leaveFilm() }); if (M._vanUse) M._uses.push(M._vanUse); }
    if (!M._leaveSaid) { M._leaveSaid = true; RUN.run([['wait', 0.4], ['say', 'sunny', 'gr_l1'], ['say', 'hadar', 'gr_l2'], ['say', 'sunny', 'gr_l3']]); }
    const best = M.best ? tx('gr_o_best', { t: fmtT(M.best.time), m: tx('gr_m_' + M.best.medal) }) : tx('gr_bestNo');
    setObj('gr_o_title', [tx('gr_o_leave'), { t: tx('gr_o_replay') }, { t: tx('gr_o_rebench') }, { t: best }], [-5.1, 0, 15.4], 1.2); }
  function leaveFilm() { if (M._film) return; M._film = 'leave'; HGun.freeze(true); HGun.hud(false); ui.film(true); ui.skip(true, () => skipFilm()); clearObj();
    holdOthers(MARKS.van, [SUNNY.van[0], SUNNY.van[1]], { all: true, tp: true }); talkCam({ pos: CAM.van[0], look: CAM.van[1], fov: 48 });
    RUN.run([['say', 'gefen', 'gr_x1'], ['say', 'sunny', 'gr_x2'], ['say', 'nehorai', 'gr_x3'], ['say', 'sunny', 'gr_x4'], ['fn', () => leaveDrive()]]); }
  function leaveDrive() { // everyone in (off-screen, in the office), the doors, the van backs out and goes west
    HGun.members().forEach((m, i) => { try { HGun.hold(m.id, null); HGun.teleport(m.id, -20 + (i % 3) * 1.2, 2 + ((i / 3) | 0) * 1.2, 0, 0); } catch (e) {} });
    sfx('carDoorThunk', { x: -5.5, y: 1, z: 16, vol: 1 }); fixedCam(CAM.street[0], [-6, 1.2, 24], 50); M._camFollowVan = true; sunnyAt(-1.2, 21.6, -PI / 2, 'idle'); if (M.sunny) M.sunny.look = null;
    vanLeave(() => leaveEnd()); M._leaveT = M.T.fast ? 3 : 14; }
  function leaveEnd() { if (M.phase !== 'leave' || M._ending) return; M._ending = true; RUN.stop(); M._camFollowVan = false; finish(true); }

  /* ---- per frame */
  function update(dt) { if (!M.active) return; M.t += dt; M._pt += dt;
    try { const G = HGun.T; if (M.T.fast) { G.fast = true; if (HLAKit.T) HLAKit.T.fast = true; } if (M.T.bot) G.bot = true; if (M.T.god) G.god = true; } catch (e) {}
    RUN.tick(dt); if (RUN.busy && RUN2.busy) RUN2.stop(); RUN2.tick(dt); ui.tick(dt);
    steelTick(dt); garyTick(dt); bellTick(dt); ttTick(dt); gateTick(dt); vanTick(dt); lowTick(dt); sunnyTick(dt); ringsTick(dt); benchTick(dt);
    if (M._cardT > 0) { M._cardT -= dt; if (M._cardT <= 0) ui.card(false); }
    if (M._vanGate) M._vanGate();
    if (M._camFollowVan && M.van) { try { const c = M.H.camera, V_ = M.van; c.lookAt(V_.x, 1.3, V_.z); } catch (e) {} }
    if (M._leaveT > 0) { M._leaveT -= dt; if (M._leaveT <= 0) leaveEnd(); }
    if (M.phase === 'range') tutTick(dt); else if (TUT.st) { /* left the range mid-step (goto) */ }
    courseTick(dt);
    if (M._goldPlate && M._goldPlate.st !== 'armed') { M._goldPlate = null; ui.flash('×2', 1.2, '#ffc21a'); if (!RUN.busy) RUN2.run([['say', 'gefen', 'gr_tk_gefenHit']]); }
    // the cardboard Gefen: hitting it costs (the course: +5 s)
    if (M._doneT !== undefined) { M._doneT -= dt; if (M._doneT <= 0) { M._doneT = undefined; const o = M.o, res = M.result; M.close({ black: true }); if (o && o.onDone) { try { o.onDone(res); } catch (e) { console.error(e); } } else try { HHud.fade(0, 0.6); } catch (e) {} } }
    if (M._retryT > 0) { M._retryT -= dt; if (M._retryT <= 0) M.retry(); }
    try { if (window.HAudio && HAudio.ambience && M._ambT === undefined) { M._ambT = 0; HAudio.ambience(1, { la: 0.6 }); } } catch (e) {} }
  function cbHit(by) { const s = window.HGun && HGun.session; if (!s || by !== s.cur) return; M.stats.cardboard++; sfx('hitMetal', { x: -30.6, y: 1.2, z: -36.6, pitch: 0.7 }, 'pop');
    if (CR.on && !CR.done && CR.count <= 0) { CR.pen += 5; ui.pen(tx('gr_k_pen', { s: 5 })); }
    if (!RUN.busy && M.t - (M._cbT || -9) > 4) { M._cbT = M.t; RUN2.run([['say', 'gefen', 'gr_cb1'], ['say', 'sunny', 'gr_cb2']]); } }
  function onEvent(ev) { if (!M.active) return; const ty = ev.type;
    if (ty === 'wipe') fail('wipe');
    else if (ty === 'restore' && !M._restoring) phaseRetry();
    tutEv(ev); courseEv(ev);
    if (ty === 'draw' && M.phase === 'roam' && !RUN.busy && M.t - (M._drawT || -9) > 8) { M._drawT = M.t; RUN2.run([['say', 'sunny', 'gr_g_van1']]); } }
  function fail(kind) { if (M._failing) return; M._failing = true; M.retries++; const o = M.o || {}; if (o.onFail) { try { o.onFail(kind, () => M.retry()); } catch (e) { console.error(e); } } else M._retryT = M.T.fast ? 0.35 : 2; }
  function phaseRetry() { M._failing = false; try { HGun.reviveAll(); } catch (e) {} if (M.phase === 'course') { CR.on = false; ui.clock(false); enter('course', 'retry'); }
    else if (M.phase === 'range') { const a = cur(); if (a) try { HGun.teleport(a.id, 0, -10.4, 0, PI); refill(a.id); } catch (e) {} if (TUT.intro) holdOthers(MARKS.audience, null, { tp: true }); } // the snapshot is the forecourt: put the crew back on the range
    else if (M.phase === 'bench' || M.phase === 'leave') { const a = cur(); if (a) try { HGun.teleport(a.id, 1.0, 2.0, 0, 0); } catch (e) {} } }
  M.retry = function () { if (!M.active) return false; M._retryT = 0; M._restoring = true; let ok = false; try { ok = HGun.restore(M._snap); } catch (e) { console.error(e); } M._restoring = false; phaseRetry(); return ok; };

  /* ---- the result */
  function finish(ok) { if (M._doneT !== undefined || M.phase === 'done') return; const st = (HGun.stats && HGun.stats()) || {};
    M.result = { ok: !!ok, time: +M.t.toFixed(2), retries: M.retries, phase: M.phase, stats: st, medal: M.medal || 'none', best: M.best ? Object.assign({}, M.best) : null, course: M.course ? Object.assign({}, M.course) : null,
      loadouts: loadoutsNow(), unlocked: ((M.o && M.o.unlocked) || (HGun.LOADOUT && HGun.LOADOUT.unlocked) || []).slice(), choices: (M._choices || []).slice(),
      tutorial: { steps: TUT.list.length, done: TUT.done.slice(), skipped: TUT.skipped.slice() }, gags: Object.assign({}, M.stats.gags), cardboard: M.stats.cardboard };
    M.phase = 'done'; try { HHud.fade(1, 1.1); } catch (e) {} M._doneT = M.T.fast ? 0.05 : 1.25; }

  /* ---- open / close / stop */
  M.open = function (H, opts) {
    if (M.active) M.stop(); opts = opts || {}; if (!H || !H.renderer || !H.T) return false;
    if (!window.HGun || !kit()) { console.warn('HGarage: needs HGun and HLAKit'); return false; }
    const K = kit(); M.H = H; M.o = opts; M.t = 0; M._pt = 0; M.retries = 0; M.result = null; M._doneT = undefined; M._retryT = 0; M._failing = false; M._film = null; M._choices = []; M._uses = []; M._dispose = [];
    M._wallUse = M._benchUse = M._postUse = M._bellUse = M._vanUse = null; M._leaveSaid = false; M._ending = false; M._leaveT = 0; M._cardT = 0; M._vanGate = null; M._camFollowVan = false; M._coursePending = false; M._goldPlate = null; M._ambT = undefined; M._obj = null;
    M.medal = opts.medal || null; M.best = opts.best && opts.best.time ? Object.assign({}, opts.best) : (M._sessBest || null); M.course = null; M.stats = { gags: {}, cardboard: 0 };
    TUT.on = false; TUT.st = null; TUT.intro = false; TUT.list = []; TUT.done = []; TUT.skipped = []; CR.on = false; CR.arms = []; BENCH.on = false; _rs = 12345; M._prev = { interior: H.interior, state: H.state };
    try { if (K.load) K.load(H); } catch (e) {}
    const q = M.q = opts.quality || H.q || 'high';
    const B = build(H, q); M.scene = B.scene; M.sp = B.sp; M.art = B.art; M._own = B.own; M._scatter = B.scatter;
    M.look = K.look(M.scene, 'morning', { shadow: { size: q === 'high' ? 46 : 38 } });
    try { M.bd = K.backdrop(M.scene, { from: PLAN.origin, height: 0, inner: 150 }); } catch (e) { M.bd = null; }
    try { const bm = K.mat.basin; if (M.bd) M.bd.traverse(o => { if (o.isMesh && o.material === bm) { o.renderOrder = -10; o.onBeforeRender = () => { bm.depthWrite = false; }; o.onAfterRender = () => { bm.depthWrite = true; }; } }); } catch (e) {}
    try { M.fx = K.fx(M.scene); } catch (e) { M.fx = null; }
    if (H.camera && M.bd && M.bd.userData.far && H.camera.far < M.bd.userData.far) { M._far = H.camera.far; H.camera.far = M.bd.userData.far; H.camera.updateProjectionMatrix(); }
    H.extraScenes.push(M.scene);
    makeGate(); makeVan(); makeLow(); makeSunny(); makeGary(); makeBell(); makeTurntable();
    const all = (opts.members || IDS).map(m => (typeof m === 'string' ? { id: m } : m)).filter(m => m && IDS.indexOf(m.id) >= 0); const mem = all.length ? all : IDS.map(id => ({ id }));
    const LO = opts.loadouts || {}; M._lo0 = {}; for (const m of mem) { const lo = m.loadout || LO[m.id] || (HGun.LOADOUT && HGun.LOADOUT.start && HGun.LOADOUT.start[m.id]); if (lo) M._lo0[m.id] = lo.slice(); }
    const act = opts.active && mem.some(m => m.id === opts.active) ? opts.active : (mem.some(m => m.id === 'yoav') ? 'yoav' : mem[0].id);
    const ok = HGun.open(H, { scene: M.scene, space: M.sp, look: M.look, members: mem.map((m, i) => ({ id: m.id, rig: m.rig, x: MARKS.arrive[i % 6][0], z: MARKS.arrive[i % 6][1], h: 0, loadout: M._lo0[m.id] })), active: act,
      onEvent, update: dt => update(dt), peace: true, quality: q, exposure: 1.0, grade: 0, bloomTh: 1.2 });
    if (!ok) { M._teardown(); return false; }
    M.active = true; makeSteel(); makeRings(); makeGags();
    try { M._cb = HGun.target({ box: [-31.0, 0.05, -36.95, -30.25, 1.9, -36.25], hp: 0, mat: 'wood', tag: 'cardboard', solid: false, onHit: (p, d, by) => cbHit(by) }); } catch (e) { M._cb = null; }
    try { M._mg = HGun.mounted({ x: P_.mg[0], z: P_.mg[2], h: Math.atan2(-29, -20.6), arc: 1.3, kind: 'MOUNTED', tag: 'mg' }); } catch (e) { M._mg = null; }
    ui.open(H); window.addEventListener('keydown', keyCap, true);
    try { M.look.sweep(); } catch (e) {}
    try { M._snap = HGun.snapshot(); } catch (e) { M._snap = null; }
    const start = PHASES.indexOf(opts.phase) > 0 ? opts.phase : 'arrive'; if (start === 'arrive' && !opts.seen) enter('arrive'); else if (start === 'arrive') { M._seen = true; enter('roam'); } else M.goto(start);
    try { H.renderer.compile(M.scene, H.camera); } catch (e) {}
    return true; };
  M._teardown = function () { const H = M.H; M.active = false; try { window.removeEventListener('keydown', keyCap, true); } catch (e) {}
    try { RUN.stop(); RUN2.stop(); } catch (e) {} try { if (BENCH.on) { BENCH.on = false; BENCH.el = null; } } catch (e) {} try { ui.close(); } catch (e) {}
    TUT.on = false; TUT.st = null; CR.on = false; CR.arms = [];
    try { if (M.van && M.van.eng) M.van.eng.stop(0.1); } catch (e) {} try { music(null); } catch (e) {}
    try { if (window.HGun && HGun.active) HGun.close(); } catch (e) {}
    for (const r of [M.van, M.low]) { try { if (r && r.rig) r.rig.dispose(); } catch (e) {} }
    try { if (M.sunny && M.sunny.rig) { if (M.sunny.rig.group.parent) M.sunny.rig.group.parent.remove(M.sunny.rig.group); if (M.sunny.rig.mesh && M.sunny.rig.mesh.skeleton) M.sunny.rig.mesh.skeleton.dispose(); } } catch (e) {}
    try { if (M.look) M.look.dispose(); } catch (e) {} try { if (M.bd && M.bd.userData.dispose) M.bd.userData.dispose(); } catch (e) {} try { if (M._scatter && M._scatter.userData.dispose) M._scatter.userData.dispose(); } catch (e) {}
    for (const g of (M._own || []).concat(M._dispose || [], STEEL.own || [])) { try { if (g && g.dispose) g.dispose(); } catch (e) {} }
    try { if (H && H.extraScenes) { const i = H.extraScenes.indexOf(M.scene); if (i >= 0) H.extraScenes.splice(i, 1); } } catch (e) {}
    try { if (H && H.camera && M._far) { H.camera.far = M._far; H.camera.updateProjectionMatrix(); } } catch (e) {} M._far = 0;
    try { if (H && M._prev && (H.interior === null || H.interior === undefined || H.interior === (M._prev && M._prev.interior))) { H.interior = M._prev.interior || null; H.state = M._prev.interior ? 'interior' : (M._prev.state === 'interior' ? 'play' : M._prev.state || 'play'); } } catch (e) {}
    if (M.best) M._sessBest = M.best;
    M.scene = null; M.sp = null; M.look = null; M.bd = null; M.fx = null; M.van = null; M.low = null; M.sunny = null; M.gary = null; M.bell = null; M.tt = null; M.gate = null; M.rings = null; M._own = []; M._dispose = []; M._scatter = null; M._snap = null; M._uses = [];
    STEEL.items = []; STEEL.ims = {}; STEEL.own = []; M._cb = null; M._mg = null; M._rangeZone = null;
    if (M.phase !== 'done') M.phase = 'off'; };
  M.close = function (o) { if (!M.active && !M.scene) return; M._teardown(); if (!(o && o.black)) try { HHud.fade(0, 0.4); } catch (e) {} };
  M.stop = function () { if (!M.active && !M.scene) return; M._teardown(); };
  M.setQuality = function (q) { M.q = q; try { HGun.setQuality(q); } catch (e) {} try { if (M.look) M.look.shadow({ size: q === 'high' ? 46 : 38 }); } catch (e) {} };

  /* ---- test hooks */
  M.goto = function (ph) { if (!M.active || PHASES.indexOf(ph) < 0) return false; RUN.stop(); RUN2.stop(); ui.card(false); ui.film(false); ui.skip(false); ui.choose(null); ui.tut(false); ui.clock(false); ui.medal(false); M._film = null; M._camFollowVan = false;
    if (BENCH.on) { BENCH.onDone = null; benchClose(); } HGun.freeze(false); HGun.cam(null); HGun.hud(true); TUT.on = false; TUT.st = null; CR.on = false; steelAllIdle(); releaseAll();
    const idx = PHASES.indexOf(ph);
    if (idx >= 1) { M._seen = true; const VN = M.van; if (VN && VN.on) { VN.on = false; if (VN.eng) { try { VN.eng.stop(0.1); } catch (e) {} VN.eng = null; } } if (VN) { VN.s = VLEN; vanAt(VN.s, VN); vanPlace(); } gateSet(true); if (M.gate) { M.gate.k = 1; M.gate.grp.position.x = -10.6; try { M.sp.set('gate', false); } catch (e) {} } }
    if (idx >= 3) { M._planSeen = true; for (let i = 0; i < 3; i++) if (!M._choices[i]) M._choices[i] = 'a'; if (M._wallUse) M._wallUse.enable(false); }
    const tp = { arrive: null, roam: MARKS.arrive, plan: MARKS.wall, bench: [[11.6, -3.4], [10.6, -2.6], [12.6, -2.4], [13.6, -3.0], [9.8, -3.2], [14.2, -2.2]], range: [[0, -10.4], [-1.4, -9.6], [1.4, -9.6], [-2.8, -9.4], [2.8, -9.4], [0, -8.6]], course: null, leave: MARKS.van }[ph];
    if (tp) HGun.members().forEach((m, i) => { const p = tp[i % tp.length]; try { HGun.teleport(m.id, p[0], p[1], 0, ph === 'range' ? PI : 0); } catch (e) {} });
    if (ph === 'course') { TUT.intro = true; makePost(); }
    if (ph === 'leave') { makePost(); }
    if (ph === 'range') { TUT.intro = false; }
    enter(ph, 'jump'); if (ph === 'range') rangeIntro(); return true; };
  M.win = function () { if (!M.active) return false; const ph = M.phase;
    if (ph === 'arrive') { skipFilm(); return true; } if (ph === 'roam') { enter('plan'); return true; } if (ph === 'plan') { planEnd(true); return true; }
    if (ph === 'bench') { if (BENCH.on) benchClose(); else { enter('range'); } return true; }
    if (ph === 'range') { if (!TUT.intro) { rangeIntro(); RUN.stop(); tutStart(); } if (TUT.on) { TUT.i = TUT.list.length - 1; tutNext(); } else if (M._coursePending || RUN.busy) { RUN.stop(); enter('course'); } return true; }
    if (ph === 'course') { if (CR.done || !CR.on) { RUN.stop(); CR.on = false; enter('leave', 'course'); return true; } if (CR.count > 0) { CR.count = 0.0001; } if (CR.i < 0) CR.i = 0; courseEnd(); return true; }
    if (ph === 'leave') { if (!M._film) leaveFilm(); else leaveEnd(); return true; } return false; };
  M.lose = function (kind) { if (!M.active) return false; try { HGun.lose(kind); } catch (e) {} return true; };
  M.shot = function (name) { if (!M.active) return false; const s = CAM[name]; if (!s) { try { return HGun.shot(name); } catch (e) { return false; } } HGun.cam({ pos: s[0], look: s[1], fov: s[2], ease: 0 }); return true; };
  M.debug = function () { const a = cur(); return { phase: M.phase, t: +M.t.toFixed(1), film: M._film, run: RUN.busy, run2: RUN2.busy, bench: BENCH.on, tut: TUT.st ? { i: TUT.i, n: TUT.list.length, id: TUT.st.id, t: +TUT.st.t.toFixed(1), hits: TUT.st.hits } : null,
    course: CR.on ? { i: CR.i, t: +CR.t.toFixed(1), pen: CR.pen, count: +CR.count.toFixed(2) } : null, cur: a ? { id: a.id, x: +a.x.toFixed(1), z: +a.z.toFixed(1) } : null, medal: M.medal, best: M.best, retries: M.retries }; };
  M.CAM = CAM; M.STEPS = STEPS; M.STATIONS = STATIONS; M.MEDAL = MEDAL; M.PHASES = PHASES;

  return M;
})();
window.HGarage = HGarage;
