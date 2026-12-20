/* HCrewStory4 (src/heist/crewstory4.js) - chapter 3, mission 4 "LOS ANGELES": the whole mission, step by step, on top of
   the LA modules (HLA map, HLAKit, HGun arenas, HRide, HFly / HSky4). HMission.alt() hands 'crew4' here.
   Header = the API as built; see the end of it for the differences from LA_SPEC.md and the sky contract.

   FLOW (step ids; the checkpoint each one saves in brackets)
     land (land)       the approach film over the basin at dawn (HLA.film('approach') + world.jet.move), the title card, then
                       the meet at the terminal kerb: Sunny, her van, the six walk out (HLA map, the story's own interior)
     cruise (cruise)   HRide 'cruise': Ido drives Sunny's van to the garage, everybody aboard (plain rigs)
     garage (garage)   HGarage: the plan, the bench (loadouts), the range (medal / best kept)
     deal / yardFight (yard)   HYard: the deal with Tooth, then the fight (step turns to yardFight when HYard.phase leaves
                       arrive / deal); combat rigs + the garage's loadouts in, the crate's unlocks + loadouts out
     river (river)     HRide 'wash' in the pickup: Ido drives, Hadar on the MG (player seat 'gunner'), Yoav + Gefen in the cab
     tower (tower)     HTower: Hadar, Ido, Dolev, Gefen up Cobra Tower (Yoav + Nehorai on the overwatch roof: the module's)
     takeoff / dogfight (heli)  HSky4 seg 'takeoff' (step turns to dogfight on HSky4's onEvent 'dogfight')
     airwar (war)      HSky4 seg 'airwar'
     orchid (orchid)   HOrchid (its own disguise / combat rigs)
     lift (lift)       HSky4 seg 'lift'
     escape (escape)   HSky4 seg 'escape'
     outro (outro)     first light on the GOLDEN PELICAN's deck (NESHER parked where HSky4 set her down): the POD opens,
                       the Director's PA (crewstory4b.js)
     results           #hresults (class c4-res) over the last deck shot
   Between steps: a card (local clock + the step's name) and a short he + en dialogue bridge, on an HLA film where it
   helps (yard: the wash at golden hour, tower: downtown at dusk, orchid: the hills at night) or over black.
   An AIR step without window.HSky4 (or HSky4.open() -> false) plays a holding card ("in the air: <segment>", what happens
   there, a film of the city behind it) and continues after ~6 s. Any module missing / refusing to open does the same.
   The same holding card when HSky4 hands the segment back (onDone({ skipped: true, reason }), at any time) and, as a watchdog,
   when HSky4.phase is still 'loading' 20 s after open (real time or the frame's own time, whichever runs faster; the pause
   menu does not count): the story closes HSky4 itself. Once per open, whichever comes first (this.sky = { cp, run, wait,
   skip } while one runs; this.skySkipped[cp] remembers it, so the outro's arrival plays when the escape was a card).

   API AS BUILT
   HCrewStory4.preload(H, prog) -> Promise   HHD + HReal + HLAKit.load + HLA.build(H, { preset: 'dawn', q: H.q }) behind the
                                    loading card; never rejects; gives up waiting after 90 s (the story then plays holding cards)
   begin(H, free)                   (HMission.alt) starts at H.opts.cp (a checkpoint id or a step id) when given, else offers
                                    "continue" when a checkpoint is saved, else the landing. free is ignored (free roam is chapter 3's).
   update(dt) / blips() / safeZone() / onEnterCar() / onExitCar() / fail()   HMission hooks (inert: the mission lives in interiors)
   stop()                           idempotent; closes every LA module this story opened, gives / disposes its rigs, removes its
                                    DOM, H.mods entry and classes; restores camera near / far / fov. Safe when never begun.
   setQuality(q)                    HLAKit first, then HGun, HLA, HRide, HYard, HTower, HOrchid, HGarage, HSky4, HFly (Heist.perf
                                    calls it when H.q drops inside an interior for crew4)
   tip() -> string (a loading tip, he / en, desktop / touch)   savedLabel() -> '' | "<clock> · <step name>" (the picker card)
   pauseStats() -> HTML rows        (main.js, the pause screen)
   cont(yes)                        answers the continue card (true = continue, false = from the start)
   active, step, cp, save, CPS, STEP_CP, CLOCK, T = { fast, bot, god } (mirrored into every module it opens and HLAKit.T.fast)
   test hooks: goto(cp) (a fresh start of that checkpoint), win() (the current module's win() / skips a story scene),
               lose(kind) (the current module's lose()), debug() -> { step, cp, mod, save, playT, ... }
   saved state (localStorage, the story's only keys): kotc_crew4_cp = JSON { v: 1, cp, loadouts, unlocked, stats, medal,
     best, seen, steps (seconds per checkpoint), t (play seconds) }; kotc_crew4_done = '1'; kotc_crew4_best = best score.
     Modules never touch localStorage. kotc_crew4_cp is written when a step starts and removed at the results; persist()
     rewrites it mid-step (same checkpoint; the retries so far, the play time, the step's seconds so far) on every fail card,
     every 15 s of play and at stop() (quit), so quitting and continuing keeps the retries and the time (the score's -250 a
     retry and the 4-retries ending cannot be dodged). load() cleans every field (clean(o): wrong types, unknown weapons, NaN
     fall back to fresh()'s); bestScore() reads kotc_crew4_best as a non-negative integer (a bad value is rewritten at the
     next results). clearHud() empties HHud's objective / help / prompt / banner / toasts at quit and under the continue card.
   rigs: made once per run: HModels.person(id) (plain) and HModels.person(id, { outfit: 'combat' }) for the five, ONE Gefen
     HModels.person('gefen', { outfit: 'combat' }) (the HD scan when HHD is ready) whose rig.setKitLA(on) is switched per
     step (plain in land / cruise / garage / outro), HModels.person('sunny'); lent to every module (members[].rig / crew)
     and disposed at stop(). HCrew stays off.
   holding interior: a black Scene the story puts in H.interior (state 'interior') under every module, so a module's
     close() falls back to black, never to the home city.
   fails: modules' onFail(kind, retry) -> the story's fail card (kind title, auto retry after 2.4 s, Enter / Space / tap now);
     retries are counted into the results.

   DIFFERENCES FROM THE SPEC / THE SKY CONTRACT (what callers must know)
   - The meet of step 1 is at the terminal's landside kerb (2381, 1532), where HRide's cruise starts, not on the apron:
     the van in the meet stands exactly where HRide's own van appears.
   - HSky4 is called with the contract's opts (open(H, { seg, crew, aboard, seat, quality, seen, onEvent, onDone, onFail })
     -> bool, close(), stop(), active, seg, setQuality, T) plus the join's podHp and titled (below); the map is freed only
     at the story's stop() (HLA.stop() runs in Heist.stop()). Without HSky4 each air step is a holding card.
   - Takedowns by faction add HGun kills (garage excluded: the range's cardboard is not a gang), HRide wash kills (all
     Jackals) and HSky4 kills / HFly groundKills; air kills from HSky4 kills.air or HFly airKills.
   - The free-roam marker for mission 4 lives in crewstory.js (m4Pt on the beach boulevard pavement, label 4), next to
     missions 2 and 3; the results' "free roam" button starts chapter 3's free roam like mission 3's.
   - HYard and HTower got fix-level edits so they take the story's rigs (see their headers).
   - The contract names no events: the story's step turns to 'dogfight' on onEvent({ type: 'phase', phase: 'dogfight' })
     or onEvent({ type: 'dogfight' }); other events are ignored. The results' POD condition is result.podHp of the 'lift'
     / 'escape' segments (the last one wins; never reported -> a dash).
   - The outro deck: the story lays its own deck plate (42 x 31.8 m, the yellow pad ring) on the 'ship' pad for the outro; it
     stays under the results and goes with the other props at the next black hold / stop(). Fix round: la.js paints the
     ship's deck the same green-grey, and the map's own H (padMark, the pad's centre) is the pad's one H: the plate's mark
     is the ring only, centred on it (its own H doubled the map's).
   - lastResult (the results object: score, time, stats, medal, steps) is kept on HCrewStory4 for tests / the menu.

   JOIN (the sky lane merged: HSky4 plays the four air steps inside the story; what changed here, what callers must know)
   - index.html loads src/heist/sky4.js after garage.js and before crewstory4.js (heist.js's teardown list had HSky4).
   - openSky(cp) passes, beyond the contract: podHp (escape only, the save's stats.podHp when a continue starts at
     'escape'; inside one page HSky4 carries the lift's POD over itself) and titled: true for heli / war / escape (HSky4
     then skips its own opening title card at a fresh start: the story's bridge card already named the step), false for
     'lift' (the lift has no story bridge: HSky4's "THE ORCHID · 23:40" card is its title). aboard: heli ido / hadar /
     gefen / dolev, lift ido / hadar, else all six (HSky4 does not read it: who rides is fixed per checkpoint). seat 'pilot'.
   - The end of an air step: HSky4 fades to black itself (finish(): 1.1 s), closes with { black: true } and then calls
     onDone; the story's onDone sees HSky4 closed (S.active false) and goes straight to holdBlack -> the next bridge (no
     second fade, no frame of the city between). If HSky4 were still open the old 0.5 s fade + close({ black }) runs.
   - closeMods() (quit, goto, stop) closes HSky4 with { black: true } as well (was undefined: a 0.4 s fade-in of the map).
   - Fail cards: HSky4's kinds are crash / timeout / podLost / friendLost; 'friendLost' in airwar reads "Sunny's garage
     fell" (c4_f_garage, the convoy job's garage: the only friend that can be lost there). With onFail HSky4 shows no card;
     the story's card retries through HSky4's retry() after 2.4 s (or Enter / Space / tap).
   - river: HRide's { type: 'wreck' } event for the player's vehicle shows the story's 'wreck' card (retry null: the card
     only reports) and HRide's own autoReset (2.8 s, a beat after the card) puts the pickup back at its last checkpoint.
     Before the join a wreck in the wash reset silently.
   - CLOCK escape is 23:55 (was 00:10): the escape leaves THE ORCHID straight after the lift (23:40 + ~2 min).
   - The step's 'dogfight' comes from HSky4's { type: 'phase', phase: 'dogfight' }. The checkpoints heli / war / lift /
     escape restore through the same openSky: the bridge film, then HSky4 at the segment's first checkpoint (liftoff /
     war / strain / canyon); HSky4's inner checkpoints (gates, jobs, free, towers ...) are not saved (a continue restarts
     the segment), as in the spec's checkpoint list.

   MEASURED AT THE JOIN (SwiftShader, the page stepped at 1/30 s; bots + god; 0 console / page errors in every run)
   - Real speed (no fast, no skips; the bots play, every film and line runs; high he): land 177 s, cruise 112, garage 356,
     yard (deal + fight) 490, river 110, tower 278, heli (takeoff + dogfight) 182, war 270, orchid 240, lift 94, escape
     517, outro 115; the bridges between ~160 s; total 3101 s = 51.7 min (target 45-55 for a first play). A player who
     aims by hand and retries a few fails will take longer than the bots (estimate 55-65 min); every film can be skipped.
   - Peak per frame, sampled once a game second over whole runs (draw calls / triangles; budget in brackets):
     high he (real speed) 374 / 1.29M, high en 375 / 1.27M (450 / 1.5M): calls peak over airwar's war, triangles over
     the river (HRide over the wash with the city behind); phone 844x390 med en 256 / 665k (260 / 700k): airwar's war /
     escape's wash; low he 154 / 341k (160 / 350k): escape's towers / the cruise. The story's own films stay under
     those: land 176 / 865k, outro 178 / 668k on high; 135 / 612k and 143 / 512k on the phone; 83 / 287k and 80 / 263k
     on low. */
(function () {
  'use strict';

  Object.assign(I18N.he, {
    cp_m4n: 'משימה 4 · חדש', cp_m4n_done: 'משימה 4 · ✓', cp_m4n_best: 'משימה 4 · ✓ · שיא {n}', cp_m4: 'לוס אנג׳לס',
    cp_m4s: 'הכנופיות · המסוק · האורכידאה', cp_m4c: 'להמשיך: {s}',
    cs_m4go: 'משימה 4: לוס אנג׳לס', cs_m4: 'לוס אנג׳לס', cs_m4s: 'משימה 4',
    c4_title: 'לוס אנג׳לס', c4_titleSub: 'פרק 3 · משימה 4', c4_la: 'לוס אנג׳לס',
    c4_tip1: 'טיפ: במוסך של סאני בוחרים לכל אחד שני כלי נשק, ואפשר לחזור למטווח כמה שרוצים.',
    c4_tip2: 'טיפ: Tab מחליף בין חברי הצוות בקרב. לכל אחד יכולת משלו.', c4_tip2T: 'טיפ: הקישו על דיוקן כדי להחליף חבר צוות בקרב.',
    c4_tip3: 'טיפ: ההתקדמות נשמרת בתחילת כל שלב. אפשר לצאת ולהמשיך אחר כך.',
    c4_tip4: 'טיפ: באוויר, גובה הוא חבר. בניינים הם לא.',
    c4_s_land: 'הנחיתה', c4_s_cruise: 'הוואן של סאני', c4_s_garage: 'המוסך', c4_s_yard: 'מגרש הגרוטאות', c4_s_river: 'הוואדי',
    c4_s_tower: 'מגדל הקוברה', c4_s_heli: 'ההמראה', c4_s_war: 'מלחמת הכנופיות', c4_s_orchid: 'האורכידאה', c4_s_lift: 'ההרמה',
    c4_s_escape: 'הבריחה', c4_s_outro: 'הנמל',
    c4_air: 'באוויר', c4_h_heli: 'עידו מטיס את נשר מהגג של מגדל הקוברה, אוסף את יואב ונהוראי מהגג ממול, והמלכה יוצאת לרדוף אחריהם.',
    c4_h_war: 'שלוש עבודות מעל עיר בוערת, ואז מורידים את הצוות בקניון מתחת לאורכידאה.',
    c4_h_lift: 'נשר מרים את הפוד מהחממה על כבל, והגננים פותחים באש מכל הגבעה.',
    c4_h_escape: 'כל העיר באוויר. מורידים את הפוד על הסיפון של שקנאי הזהב.',
    c4_h_other: 'הצוות ממשיך הלאה.',
    c4_contQ: 'להמשיך מאיפה שעצרתם?', c4_cont: 'להמשיך', c4_restart: 'מההתחלה',
    c4_f_wipe: 'כל הצוות למטה', c4_f_crash: 'התרסקתם', c4_f_podLost: 'הפוד אבד', c4_f_timeout: 'נגמר הזמן',
    c4_f_friendLost: 'איבדתם חבר', c4_f_garage: 'המוסך של סאני נפל', c4_f_wreck: 'הרכב הושמד', c4_f_other: 'המשימה נכשלה',
    c4_f_sub: 'חוזרים לנקודת הביקורת האחרונה…', c4_retry: 'שוב',
    c4_passed: 'המשימה הושלמה', c4_resTitle: 'לוס אנג׳לס', c4_resText: 'החוב שולם. פחות או יותר.',
    c4_r_acc: 'דיוק', c4_r_down: 'הוצאו מכלל פעולה', c4_r_downV: 'תנים {a} · קוברות {b} · גננים {c}', c4_r_air: 'הפלות באוויר',
    c4_r_pod: 'מצב הפוד', c4_r_medal: 'מדליית המטווח', c4_m_gold: 'זהב', c4_m_silver: 'כסף', c4_m_bronze: 'ארד', c4_m_none: '—',
    c4_r_take: 'השלל', c4_r_retries: 'ניסיונות חוזרים', c4_r_skips: 'קטעי טיסה שדולגו', c4_r_score: 'ניקוד', c4_r_new: 'שיא חדש!', c4_next: 'המשך יבוא…', c4_free: 'שיטוט חופשי',
    c4_p_step: 'שלב', c4_p_clock: 'השעה בלוס אנג׳לס', c4_p_down: 'הוצאו מכלל פעולה', c4_p_retries: 'ניסיונות חוזרים',
    c4_end1: 'אמרתי לכם. לא התגעגעתי. ספרתי.', c4_end2: 'אפשר עוד טייק? הפעם בלי ליפול.', c4_end3: 'ואת המסוק אני עדיין שומר.',
    c4_fin: 'המשך יבוא',
    // step 1: the approach (over the film) and the meet at the kerb
    c4_a1: 'גבירותיי ורבותיי, מתחילים בהנמכה ללוס אנג׳לס. שש וחצי בבוקר, והחשבון על הדלק נשלח לגפן.',
    c4_a2: 'מי אישר את הכריזה הזאת?', c4_a3: 'שש וחצי? אצלנו בבית זה כבר ערב. אני רעב לארוחת ערב ולארוחת בוקר ביחד.',
    c4_a4: 'תסתכלו על הכבישים. שמונה נתיבים ועדיין פקק.', c4_a5: 'גפן, תזכיר לי למה טסנו לפה?',
    c4_a6: 'ברוכים הבאים ללוס אנג׳לס. העיר שבה אף אחד לא מכיר אותי.', c4_a7: 'שמור את המשפט הזה. עוד נזכיר לך אותו.',
    c4_a8: 'מי מחכה לנו למטה?', c4_a9: 'סאני. חברה ותיקה. היא תעזור לנו.', c4_a10: 'חברה ותיקה, או מישהי שאתה חייב לה כסף?',
    c4_a11: '…למה זה חייב להיות או-או?',
    c4_m1: 'גפן. שמונה עשר אלף דולר.', c4_m2: 'סאני! גם אני התגעגעתי.', c4_m3: 'לא התגעגעתי. ספרתי.', c4_m4: 'אני כבר אוהב אותה.',
    c4_m5: 'שמונה עשר אלף, פלוס ריבית, פלוס הפעם ההיא עם הגמל.', c4_m6: 'איזה גמל?', c4_m7: 'אל תשאל על הגמל.',
    c4_m8: 'יש לי עבודה בשבילכם. אתם סוגרים לי את החוב, ואולי גם יוצאים עם משהו. לוואן.',
    c4_m9: 'אני נוהג. תני מפתחות.', c4_m10: 'ילד טוב. אל תהרוס לי את הוואן.', c4_m11: 'הוא לא מבטיח כלום. תאמיני לי.',
    // the bridges
    c4_y1: 'שן מחכה לכם במגרש הגרוטאות ליד הוואדי. הוא מוכר את הנשק הכי כבד בעיר, והוא לא אוהב הפתעות.',
    c4_y2: 'מי קורא לעצמו "שן"?', c4_y3: 'מי שנשארה לו רק אחת.', c4_y4: 'תנו לי לדבר איתו. אני לא מתמקח. אני מנהל משא ומתן.',
    c4_y5: 'זה אותו דבר, רק עם עניבה.', c4_y6: 'ואם זה משתבש, אני לוקח את הארגז עם הדברים הנוצצים.',
    c4_w1: 'הם באים מכל הכיוונים! לטנדר!', c4_w2: 'תחזיקו חזק. אנחנו יורדים לוואדי.', c4_w3: 'אני על המקלע. שמישהו יביא לי אטמי אוזניים.',
    c4_t1: 'יצאתם חיים? יופי. עכשיו החלק הקשה.',
    c4_t2: 'לקוברות יש מסוק קרב על הגג של המגדל שלהם. שישים קומות. בלי המסוק הזה אין לכם איך להגיע לאורכידאה.',
    c4_t3: 'שישים קומות. יש מעלית?', c4_t4: 'יש מנוף בנייה.', c4_t5: 'זה לא מה ששאלתי.',
    c4_t6: 'אני ונהוראי על הגג ממול, עם הרובים. אתם עולים.', c4_t7: 'ומי מטיס את המסוק?',
    c4_t8: 'אתה, עידו. ראית פעם סרטון הדרכה.', c4_t9: 'חצי סרטון.',
    c4_h1: 'אוקיי. קולקטיב, ציקליק, דוושות. מה כבר יכול להשתבש?', c4_h2: 'אל תגיד את זה!',
    c4_v1: 'התנים והקוברות נלחמים ברחובות. מלחמת כנופיות מלאה, בגללנו.', c4_v2: '"בגללנו" זו מילה חזקה. נגיד… בהשראתנו.',
    c4_v3: 'יש לכם שלוש עבודות לפני האורכידאה. ואז הורדה בקניון.',
    c4_o1: 'הורדתי אתכם בקניון. אני מחכה באוויר.', c4_o2: 'מעילי מלצרים לכולם. אנחנו הצוות של המסיבה.',
    c4_o3: 'אז מותר לי לאכול מהמגשים?', c4_o4: 'אסור לך לאכול מהמגשים.', c4_o5: 'אז למה אני מלצר?',
    c4_o6: 'אני בקשר. הפוד בחממה, מתחת לרצפה. תעשו את זה בשקט.', c4_o7: 'בשקט. ברור. מתי עשינו משהו לא בשקט?',
    c4_l1: 'הכבל מחובר. כולם להחזיק, אני מרים!', c4_l2: 'לאט! זה לא שק תפוחי אדמה, זה ארבעים מיליון דולר!',
    c4_e1: 'יש לנו את הקופסה. עכשיו רק צריך לצאת מפה בחיים.', c4_e2: 'סאני, איפה הספינה?',
    c4_e3: 'בנמל. שקנאי הזהב. תורידו את הפוד על הסיפון ואל תשרטו לי את הצבע.', c4_e4: 'כמה מסוקים אחרינו?', c4_e5: 'אחד.', c4_e6: '…שלושה.',
    // the outro on deck
    c4_d1: 'המכס בדרך. יש לנו עשר דקות.', c4_d2: 'פתחו.', c4_d3: 'מזומן. זהב. ו… גלילי סרט?',
    c4_d4: 'למה שמישהו יחביא סרטים בכספת?', c4_d5: 'אולי אנחנו בסרט.', c4_d6: 'אם אנחנו בסרט, אני רוצה כפיל לפעלולים.',
    c4_d7: 'החלק שלי, החוב, הריבית. והגמל.', c4_d8: 'וכמה נשאר לנו?', c4_d9: 'תלוי אם סופרים את המסוק.', c4_d10: 'את המסוק אני שומר.',
    c4_d11: 'קאט! …יפה מאוד. עוד טייק אחד.', c4_d12: 'מי זה היה?!',
  });
  Object.assign(I18N.en, {
    cp_m4n: 'Mission 4 · NEW', cp_m4n_done: 'Mission 4 · ✓', cp_m4n_best: 'Mission 4 · ✓ · best {n}', cp_m4: 'Los Angeles',
    cp_m4s: 'The gangs · the chopper · the Orchid', cp_m4c: 'Continue: {s}',
    cs_m4go: 'Mission 4: Los Angeles', cs_m4: 'LOS ANGELES', cs_m4s: 'Mission 4',
    c4_title: 'LOS ANGELES', c4_titleSub: 'Chapter 3 · Mission 4', c4_la: 'Los Angeles',
    c4_tip1: 'Tip: at Sunny\'s garage everyone picks two weapons, and the range can be replayed as often as you like.',
    c4_tip2: 'Tip: Tab switches crew members in a fight. Each one has an ability of their own.', c4_tip2T: 'Tip: tap a portrait to switch crew members in a fight.',
    c4_tip3: 'Tip: progress is saved at the start of every step. You can quit and continue later.',
    c4_tip4: 'Tip: in the air, altitude is your friend. Buildings are not.',
    c4_s_land: 'The landing', c4_s_cruise: 'Sunny\'s van', c4_s_garage: 'The garage', c4_s_yard: 'The scrapyard', c4_s_river: 'The wash',
    c4_s_tower: 'Cobra Tower', c4_s_heli: 'The takeoff', c4_s_war: 'The gang war', c4_s_orchid: 'The Orchid', c4_s_lift: 'The lift',
    c4_s_escape: 'The escape', c4_s_outro: 'The port',
    c4_air: 'In the air', c4_h_heli: 'Ido flies NESHER off the roof of Cobra Tower, picks up Yoav and Nehorai from the roof across the street, and the Queen gives chase.',
    c4_h_war: 'Three jobs over a burning city, then the crew drops into the canyon below the Orchid.',
    c4_h_lift: 'NESHER lifts the POD out of the greenhouse on a cable while the Gardeners open fire from the whole hill.',
    c4_h_escape: 'The whole city takes to the air. Set the POD down on the deck of the GOLDEN PELICAN.',
    c4_h_other: 'The crew moves on.',
    c4_contQ: 'Continue where you left off?', c4_cont: 'Continue', c4_restart: 'From the start',
    c4_f_wipe: 'The whole crew is down', c4_f_crash: 'You crashed', c4_f_podLost: 'The POD is lost', c4_f_timeout: 'Out of time',
    c4_f_friendLost: 'You lost a friend', c4_f_garage: 'Sunny\'s garage fell', c4_f_wreck: 'The vehicle is wrecked', c4_f_other: 'Mission failed',
    c4_f_sub: 'Back to the last checkpoint…', c4_retry: 'Retry',
    c4_passed: 'MISSION COMPLETE', c4_resTitle: 'LOS ANGELES', c4_resText: 'The debt is paid. More or less.',
    c4_r_acc: 'Accuracy', c4_r_down: 'Takedowns', c4_r_downV: 'Jackals {a} · Cobras {b} · Gardeners {c}', c4_r_air: 'Air kills',
    c4_r_pod: 'POD condition', c4_r_medal: 'Range medal', c4_m_gold: 'Gold', c4_m_silver: 'Silver', c4_m_bronze: 'Bronze', c4_m_none: '—',
    c4_r_take: 'The take', c4_r_retries: 'Retries', c4_r_skips: 'Flight parts skipped', c4_r_score: 'Score', c4_r_new: 'NEW BEST!', c4_next: 'TO BE CONTINUED…', c4_free: 'Free roam',
    c4_p_step: 'Step', c4_p_clock: 'Local time', c4_p_down: 'Takedowns', c4_p_retries: 'Retries',
    c4_end1: 'Told you. I didn\'t miss you. I counted.', c4_end2: 'Can we do another take? This time without falling.', c4_end3: 'And I\'m still keeping the helicopter.',
    c4_fin: 'TO BE CONTINUED',
    c4_a1: 'Ladies and gentlemen, we are starting our descent into Los Angeles. Six thirty in the morning, and the fuel bill has been sent to Gefen.',
    c4_a2: 'Who approved that announcement?', c4_a3: 'Six thirty? Back home it\'s already evening. I\'m hungry for dinner and breakfast at the same time.',
    c4_a4: 'Look at those roads. Eight lanes and still a traffic jam.', c4_a5: 'Gefen, remind me why we flew here?',
    c4_a6: 'Welcome to Los Angeles. The city where nobody knows me.', c4_a7: 'Hold on to that sentence. We will remind you of it.',
    c4_a8: 'Who is waiting for us down there?', c4_a9: 'Sunny. An old friend. She\'ll help us.', c4_a10: 'An old friend, or someone you owe money to?',
    c4_a11: '…Why does it have to be one or the other?',
    c4_m1: 'Gefen. Eighteen thousand dollars.', c4_m2: 'Sunny! I missed you too.', c4_m3: 'I didn\'t miss you. I counted.', c4_m4: 'I already love her.',
    c4_m5: 'Eighteen thousand, plus interest, plus that time with the camel.', c4_m6: 'What camel?', c4_m7: 'Don\'t ask about the camel.',
    c4_m8: 'I have a job for you. You clear my debt, and maybe you even walk away with something. In the van.',
    c4_m9: 'I\'m driving. Keys.', c4_m10: 'Good boy. Don\'t wreck my van.', c4_m11: 'He promises nothing. Trust me.',
    c4_y1: 'Tooth is waiting for you at the scrapyard by the wash. He sells the heaviest guns in town, and he doesn\'t like surprises.',
    c4_y2: 'Who calls himself "Tooth"?', c4_y3: 'Someone who has only one left.', c4_y4: 'Let me talk to him. I don\'t haggle. I negotiate.',
    c4_y5: 'Same thing, only with a tie.', c4_y6: 'And if it goes wrong, I\'m taking the crate with the shiny things.',
    c4_w1: 'They\'re coming from everywhere! To the pickup!', c4_w2: 'Hold on tight. We\'re going down the wash.', c4_w3: 'I\'m on the gun. Someone get me earplugs.',
    c4_t1: 'You made it out alive? Great. Now the hard part.',
    c4_t2: 'The Cobras keep a gunship on the roof of their tower. Sixty floors. Without that chopper you have no way to reach the Orchid.',
    c4_t3: 'Sixty floors. Is there an elevator?', c4_t4: 'There\'s a construction hoist.', c4_t5: 'That\'s not what I asked.',
    c4_t6: 'Nehorai and I take the roof across the street, with the rifles. You go up.', c4_t7: 'And who flies the chopper?',
    c4_t8: 'You, Ido. You watched a tutorial once.', c4_t9: 'Half a tutorial.',
    c4_h1: 'Okay. Collective, cyclic, pedals. What could possibly go wrong?', c4_h2: 'Don\'t say that!',
    c4_v1: 'The Jackals and the Cobras are fighting in the streets. A full gang war, because of us.', c4_v2: '"Because of us" is a strong phrase. Let\'s say… inspired by us.',
    c4_v3: 'You have three jobs before the Orchid. Then a drop in the canyon.',
    c4_o1: 'Dropped you in the canyon. I\'m waiting in the air.', c4_o2: 'Waiter jackets for everyone. We are the party staff.',
    c4_o3: 'So I can eat from the trays?', c4_o4: 'You can\'t eat from the trays.', c4_o5: 'Then why am I a waiter?',
    c4_o6: 'I\'m on the radio. The POD is in the greenhouse, under the floor. Do it quietly.', c4_o7: 'Quietly. Sure. When did we ever do anything loud?',
    c4_l1: 'Cable\'s hooked. Everyone hold on, I\'m lifting!', c4_l2: 'Slowly! That\'s not a sack of potatoes, that\'s forty million dollars!',
    c4_e1: 'We\'ve got the box. Now we just have to get out of here alive.', c4_e2: 'Sunny, where\'s the ship?',
    c4_e3: 'At the port. The GOLDEN PELICAN. Put the POD down on the deck and don\'t scratch my paint.', c4_e4: 'How many choppers behind us?', c4_e5: 'One.', c4_e6: '…Three.',
    c4_d1: 'Customs are on their way. We have ten minutes.', c4_d2: 'Open it.', c4_d3: 'Cash. Gold. And… film reels?',
    c4_d4: 'Why would anyone hide films in a vault?', c4_d5: 'Maybe we\'re in a movie.', c4_d6: 'If we\'re in a movie, I want a stunt double.',
    c4_d7: 'My cut, the debt, the interest. And the camel.', c4_d8: 'And how much is left for us?', c4_d9: 'Depends if you count the helicopter.', c4_d10: 'I\'m keeping the helicopter.',
    c4_d11: 'Cut! …Very nice. One more take.', c4_d12: 'Who was that?!',
  });

  const IDS = ['yoav', 'hadar', 'ido', 'nehorai', 'dolev', 'gefen'];
  const CPS = ['land', 'cruise', 'garage', 'yard', 'river', 'tower', 'heli', 'war', 'orchid', 'lift', 'escape', 'outro'];
  const STEP_CP = { land: 'land', cruise: 'cruise', garage: 'garage', deal: 'yard', yardFight: 'yard', river: 'river', tower: 'tower', takeoff: 'heli', dogfight: 'heli',
    airwar: 'war', orchid: 'orchid', lift: 'lift', escape: 'escape', outro: 'outro', results: 'outro' };
  const FIRST = { land: 'land', cruise: 'cruise', garage: 'garage', yard: 'deal', river: 'river', tower: 'tower', heli: 'takeoff', war: 'airwar', orchid: 'orchid', lift: 'lift', escape: 'escape', outro: 'outro' };
  const CLOCK = { land: '06:20', cruise: '07:40', garage: '09:00', yard: '17:00', river: '18:10', tower: '19:00', heli: '19:40', war: '21:00', orchid: '23:00', lift: '23:40', escape: '23:55', outro: '05:50' };
  const AIR = { heli: 'takeoff', war: 'airwar', lift: 'lift', escape: 'escape' };
  const KEY_CP = 'kotc_crew4_cp', KEY_DONE = 'kotc_crew4_done', KEY_BEST = 'kotc_crew4_best';
  // (g5) the flight level (HFly: relaxed / normal / ace) is remembered here: read once, written whenever the player changes it
  const KEY_FLY = 'kotc_fly_level', KEY_INTRO = 'kotc_fly_intro';   // (g5) the flight intro card is shown once
  try { const l = localStorage.getItem(KEY_FLY); if (window.HFly && HFly.setLevel && l) HFly.setLevel(l); if (window.HFly && HFly.on) HFly.on('level', e => { try { localStorage.setItem(KEY_FLY, e.level); } catch (x) {} }); } catch (e) {}
  const BASE_UNLOCKED = window.HGun && HGun.LOADOUT && HGun.LOADOUT.unlocked ? HGun.LOADOUT.unlocked.slice() : [];
  // the bridges: what plays before a step opens (a film of the map at that hour, or black) and who says what
  const BR = {
    cruise: { lines: [] },
    garage: { lines: [] },
    yard: { film: 'wash', preset: 'golden', music: 'la_deal', lines: [['sunny', 'c4_y1', { radio: true }], ['yoav', 'c4_y2'], ['sunny', 'c4_y3', { radio: true }], ['gefen', 'c4_y4'], ['hadar', 'c4_y5'], ['dolev', 'c4_y6']] },
    river: { film: 'wash', preset: 'golden', music: 'la_chase', lines: [['yoav', 'c4_w1'], ['ido', 'c4_w2'], ['hadar', 'c4_w3']] },
    tower: { film: 'downtown', preset: 'dusk', music: 'la_heist', lines: [['sunny', 'c4_t1', { radio: true }], ['sunny', 'c4_t2', { radio: true }], ['nehorai', 'c4_t3'], ['sunny', 'c4_t4', { radio: true }], ['nehorai', 'c4_t5'], ['yoav', 'c4_t6'], ['ido', 'c4_t7'], ['gefen', 'c4_t8'], ['ido', 'c4_t9']] },
    heli: { film: 'downtown', preset: 'dusk', music: 'la_air', lines: [['ido', 'c4_h1'], ['dolev', 'c4_h2']] },
    war: { film: 'downtown', preset: 'night', music: 'la_war', lines: [['hadar', 'c4_v1', { radio: true }], ['gefen', 'c4_v2'], ['sunny', 'c4_v3', { radio: true }]] },
    orchid: { film: 'hills', preset: 'night', music: 'la_orchid', lines: [['ido', 'c4_o1', { radio: true }], ['gefen', 'c4_o2'], ['dolev', 'c4_o3'], ['nehorai', 'c4_o4'], ['dolev', 'c4_o5'], ['hadar', 'c4_o6', { radio: true }], ['yoav', 'c4_o7']] },
    lift: { film: 'hills', preset: 'night', music: 'la_heist', lines: [['ido', 'c4_l1'], ['gefen', 'c4_l2']] },
    escape: { film: 'port', preset: 'night', music: 'la_air', lines: [['hadar', 'c4_e1'], ['ido', 'c4_e2'], ['sunny', 'c4_e3', { radio: true }], ['gefen', 'c4_e4'], ['dolev', 'c4_e5'], ['dolev', 'c4_e6']] },
  };
  const HOLD_FILM = { heli: ['downtown', 'dusk'], war: ['downtown', 'night'], lift: ['hills', 'night'], escape: ['port', 'night'] };
  const NEXT = { land: 'cruise', cruise: 'garage', garage: 'yard', yard: 'river', river: 'tower', tower: 'heli', heli: 'war', war: 'orchid', orchid: 'lift', lift: 'escape', escape: 'outro' };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };

  const HCrewStory4 = {
    active: false, H: null, step: null, cp: null, run: 0, jobs: [], save: null, playT: 0, clockT: 0, mod: null, $: null, cur: null,
    T: { fast: false, bot: false, god: false }, CPS, STEP_CP, CLOCK, IDS,

    /* ======================================================================= lifecycle */
    preload(H, prog) {
      let small = 0, smallN = 0, laK = 0;
      const tick = () => { if (prog) { try { prog(clamp(0.25 * (smallN ? small / smallN : 1) + 0.75 * laK, 0, 1)); } catch (e) {} } };
      const jobs = [];
      const add = p => { smallN++; jobs.push(Promise.resolve(p).catch(e => { console.error(e); return false; }).then(v => { small++; tick(); return v; })); };
      for (const k of ['HHD', 'HReal']) { const M = window[k]; if (M && M.load) { try { add(M.load(H)); } catch (e) { console.error(e); } } }
      for (const f of ['crew3_faces.jpg', 'crew4_card.jpg']) add(new Promise(res => { const im = new Image(); im.onload = im.onerror = () => res(true); im.src = 'assets/' + f; }));
      jobs.push((async () => {
        try {
          if (window.HLAKit && HLAKit.load) await HLAKit.load(H);
          if (window.HLA && HLA.build && H.renderer) await HLA.build(H, { preset: 'dawn', q: H.q, onProgress: k => { laK = clamp(k, 0, 1); tick(); } });
        } catch (e) { console.error(e); }
        laK = 1; tick(); return true;
      })());
      return Promise.race([Promise.all(jobs), new Promise(res => setTimeout(res, 90000))]);
    },
    begin(H, free) {
      this.stop();
      this.H = H; this.active = true; this.run++;
      this.jobs = []; this.clockT = 0; this.playT = 0; this.step = null; this.cp = null; this.cur = null; this.failing = false; this.skipFn = null; this.shot = null; this.sceneTick = null; this.props = []; this.sky = null; this.skySkipped = {};
      this.mod = { preUpdate: dt => this.pre(dt), update: dt => this.tick(dt) };
      (H.mods || (H.mods = [])).unshift(this.mod);
      HMission.allowCrime = false; HMission.mode = 'story'; this.mode = 'story';
      if (window.HCrew && HCrew.active && HCrew.stop) { try { HCrew.stop(); } catch (e) {} }
      // the engine wants a hero: a hidden one in the home city, which nobody sees in this mission
      try { H.spawnPlayer(271.7, -176.2, Math.PI); H.player.rig.group.visible = false; } catch (e) {}
      HAI.maxTraffic = 0; HAI.patrols = 0;
      const c = H.camera; this.cam0 = c ? { near: c.near, far: c.far, fov: c.fov } : null;
      this.ui();
      if (HHud.el) HHud.el.classList.add('c4-on');
      this.holdBlack(); HHud.fade(1, 0);
      this.syncT();
      const want = H.opts && H.opts.cp, cp = want ? (CPS.indexOf(want) >= 0 ? want : STEP_CP[want]) : null;
      const saved = this.load();
      if (cp) { this.setSave(saved && saved.cp === cp ? saved : this.fresh()); this.go(cp); return; }
      if (saved && saved.cp && saved.cp !== 'land' && CPS.indexOf(saved.cp) > 0) { this.setSave(saved); this.contCard(); return; }
      this.setSave(this.fresh()); this.go('land');
    },
    stop() {
      const H = this.H;
      if (this.active) { try { this.persist(); } catch (e) { console.error(e); } this.clearHud(); }
      this.run++; this.jobs = []; this.skipFn = null; this.shot = null; this.sceneTick = null; this.failing = false; this.sky = null;
      this.closeMods();
      this.clearProps();
      if (window.HLAKit && HLAKit.sayClear) { try { HLAKit.sayClear(); } catch (e) {} }
      if (window.HAudio) { try { if (HAudio.jet) HAudio.jet({ on: false }); } catch (e) {} }
      if (H) {
        if (H.mods && this.mod) H.mods = H.mods.filter(m => m !== this.mod);
        if (H.interior && (H.interior === this.hold || H.interior === this.mapI)) { H.interior = null; if (H.state === 'interior') H.state = 'play'; }
        const c = H.camera; if (c && this.cam0) { c.near = this.cam0.near; c.far = this.cam0.far; c.fov = this.cam0.fov; try { c.updateProjectionMatrix(); } catch (e) {} }
      }
      this.dropRigs();
      if (HHud.el) HHud.el.classList.remove('c4-on', 'c4-cine');
      if (this.$ && this.$.root) this.$.root.remove();
      this.$ = null;
      const r = document.getElementById('hresults'); if (r && r.classList.contains('c4-res')) r.remove();
      this.hold = null; this.mapI = null; this.mod = null; this.cur = null;
      this.active = false; this.H = null;
    },

    /* ======================================================================= helpers */
    at(sec, fn) { const j = { t: this.clockT + Math.max(0, sec), fn, run: this.run }; this.jobs.push(j); return j; },
    k(sec) { return this.T.fast ? sec * 0.15 : sec; },
    sfx(name, o) { if (window.HAudio) { try { HAudio.sfx(name, o); } catch (e) {} } },
    music(track, i) { if (!window.HAudio) return; try { if (track !== undefined) HAudio.music(track && HAudio.tracks && HAudio.tracks.indexOf(track) < 0 ? 'drive' : track); if (i !== undefined) HAudio.musicIntensity(i); } catch (e) {} },
    ltr(s) { return LANG === 'he' ? '⁦' + s + '⁩' : s; },
    clock(s) { s = Math.max(0, s || 0); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = String(Math.floor(s % 60)).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + ss : m + ':' + ss; },
    stepName(cp) { return t('c4_s_' + cp); },
    say(who, key, o) { if (!window.HLAKit || !HLAKit.say) return 0; try { return HLAKit.say(who, t(key), o || {}) || 0; } catch (e) { console.error(e); return 0; } },
    world() { return window.HLA && HLA.phase === 'ready' && HLA.world ? HLA.world : null; },
    syncT() {
      const T = this.T;
      try { if (window.HLAKit && HLAKit.T) HLAKit.T.fast = !!T.fast; } catch (e) {}
      for (const k of ['HGun', 'HRide', 'HYard', 'HTower', 'HOrchid', 'HGarage', 'HSky4', 'HFly', 'HLA']) { const M = window[k]; if (M && M.T) { M.T.fast = !!T.fast; M.T.bot = !!T.bot; if ('god' in M.T || T.god) M.T.god = !!T.god; } }
    },
    fresh() { return { v: 1, cp: 'land', loadouts: {}, unlocked: [], stats: { shots: 0, hits: 0, kills: { jackal: 0, cobra: 0, gardener: 0 }, air: 0, downs: 0, retries: 0, podHp: null, crate: 0, relaxed: 0, skips: 0 }, medal: null, best: null, seen: {}, steps: {}, t: 0 }; },
    load() {
      const s = ls.get(KEY_CP); if (!s) return null;
      let o = null; try { o = JSON.parse(s); } catch (e) { return null; }
      if (!o || typeof o !== 'object' || o.v !== 1 || CPS.indexOf(o.cp) < 0) return null;
      try { return this.clean(o); } catch (e) { console.error(e); return null; }
    },
    // a loaded save, field by field: what is not the type fresh() makes falls back to fresh()'s value (a hand-edited or an older
    // save must never reach a module as null / a string / an unknown weapon)
    clean(o) {
      const f = this.fresh(), isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
      const num = (v, d, lo, hi) => { const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? +v : NaN; return Number.isFinite(n) ? clamp(n, lo === undefined ? 0 : lo, hi === undefined ? 1e9 : hi) : d; };
      const W = window.HGun && HGun.W, gun = n => typeof n === 'string' && n.length < 40 && (!W || !!W[n]);
      f.cp = o.cp;
      if (isObj(o.loadouts)) for (const id of IDS) { const L = o.loadouts[id]; if (Array.isArray(L)) { const l = L.filter(gun).slice(0, 4); if (l.length) f.loadouts[id] = l; } }
      if (Array.isArray(o.unlocked)) for (const w of o.unlocked) if (gun(w) && f.unlocked.indexOf(w) < 0) f.unlocked.push(w);
      const st = isObj(o.stats) ? o.stats : {}, fs = f.stats;
      for (const k of ['shots', 'hits', 'air', 'downs', 'retries', 'crate', 'relaxed', 'skips']) fs[k] = Math.round(num(st[k], 0));
      if (fs.relaxed > fs.retries) fs.relaxed = fs.retries;
      // (g5) the flight's inner checkpoint (a continue resumes there) and the seat picked for the flights
      if (isObj(o.sky) && CPS.indexOf(o.sky.step) >= 0 && typeof o.sky.seg === 'string' && o.sky.seg.length < 20 && typeof o.sky.cp === 'string' && o.sky.cp.length < 20) { let kp = isObj(o.sky.keep) ? o.sky.keep : null; try { if (kp && JSON.stringify(kp).length > 4000) kp = null; } catch (e) { kp = null; } f.sky = { step: o.sky.step, seg: o.sky.seg, cp: o.sky.cp, keep: kp }; }
      if (o.flySeat === 'gunner') f.flySeat = 'gunner';
      if (fs.hits > fs.shots) fs.hits = fs.shots;
      const kl = isObj(st.kills) ? st.kills : {}; for (const k of ['jackal', 'cobra', 'gardener']) fs.kills[k] = Math.round(num(kl[k], 0));
      fs.podHp = st.podHp === null || st.podHp === undefined ? null : num(st.podHp, null, 0, 1);
      f.medal = ['gold', 'silver', 'bronze'].indexOf(o.medal) >= 0 ? o.medal : null;
      if (isObj(o.best)) { const b = o.best, sc = num(b.score, null), tm = num(b.time, null); if (sc !== null || tm !== null) f.best = { time: tm === null ? 0 : tm, medal: ['gold', 'silver', 'bronze', 'none'].indexOf(b.medal) >= 0 ? b.medal : 'none', score: sc === null ? 0 : sc, acc: num(b.acc, 0, 0, 1) }; }
      if (isObj(o.seen)) for (const k of CPS) if (o.seen[k] === true) f.seen[k] = true;
      if (isObj(o.steps)) for (const k of CPS) { const v = num(o.steps[k], null); if (v !== null) f.steps[k] = Math.round(v); }
      f.t = num(o.t, 0);
      return f;
    },
    bestScore() { const n = parseInt(ls.get(KEY_BEST) || '0', 10); return Number.isFinite(n) && n > 0 ? n : 0; },
    setSave(s) { this.save = s; this.baseT = (s.t || 0) - this.playT; this.unlocks(); },
    store(cp) { const s = this.save; if (!s) return; s.cp = cp; s.t = Math.round(s.t || 0); ls.set(KEY_CP, JSON.stringify(s)); this.persistT = this.playT; },
    // mid-step: the save as it stands (the retries counted so far, the play time, this step's seconds so far) without moving the
    // checkpoint, so quitting and continuing cannot wipe either; on a fail card, at quit (stop) and every 15 s of play
    persist() {
      const s = this.save; this.persistT = this.playT;
      if (!this.active || !s || !this.cp || this.cp === 'land' || s.cp !== this.cp || this.step === 'results' || this.contOn) return;
      const o = JSON.parse(JSON.stringify(s)); o.t = Math.round(o.t || 0); o.steps[this.cp] = Math.round((o.steps[this.cp] || 0) + Math.max(0, this.playT - (this.t0 || 0)));
      ls.set(KEY_CP, JSON.stringify(o)); this.persistT = this.playT;
    },
    savedLabel() { const s = this.load(); return s && s.cp && s.cp !== 'land' ? CLOCK[s.cp] + ' · ' + this.stepName(s.cp) : ''; },
    tip() { const tch = typeof Input !== 'undefined' && Input.touchMode, n = 1 + Math.floor(Math.random() * 4); return t(n === 2 && tch ? 'c4_tip2T' : 'c4_tip' + n); },
    setStep(id) { this.step = id; if (typeof HMission !== 'undefined') HMission.step = id; },

    /* ======================================================================= rigs (made once per run, lent to every module) */
    prep(rig) {
      if (!rig || !rig.group) return rig;
      const g = rig.group; if (g.parent) g.parent.remove(g); g.visible = true; g.scale.set(1, 1, 1); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0);
      try { rig.setPose('idle', 0, 1); } catch (e) {}
      return rig;
    },
    rig(id, set) {
      const R = this.rigs || (this.rigs = { plain: {}, combat: {}, gef: null, sunny: null });
      if (id === 'sunny') { if (!R.sunny) { try { R.sunny = HModels.person('sunny'); } catch (e) { console.error(e); } } return this.prep(R.sunny); }
      if (id === 'gefen') {
        if (!R.gef) { try { R.gef = HModels.person('gefen', { outfit: 'combat' }); } catch (e) { console.error(e); } if (!R.gef) { try { R.gef = window.HHD && HHD.ready ? HHD.person('gefen') : HModels.person('gefen'); } catch (e) { console.error(e); } } }
        try { if (R.gef && R.gef.setKitLA) R.gef.setKitLA(set === 'combat'); } catch (e) {}
        return this.prep(R.gef);
      }
      let r = R[set][id];
      if (!r) { try { r = R[set][id] = HModels.person(id, set === 'combat' ? { outfit: 'combat' } : undefined); } catch (e) { console.error(e); r = null; } }
      return this.prep(r);
    },
    crew(set) { const o = {}; for (const id of IDS) o[id] = this.rig(id, set); return o; },
    dropRigs() {
      const R = this.rigs; if (!R) return;
      const all = [R.gef, R.sunny].concat(Object.values(R.plain), Object.values(R.combat));
      for (const rig of all) {
        if (!rig || !rig.group) continue;
        try { if (rig.group.parent) rig.group.parent.remove(rig.group); } catch (e) {}
        try { if (typeof rig.dispose === 'function') rig.dispose(); } catch (e) {}
        try { const b = rig.hd && rig.shadow; if (b && b.isMesh) { b.geometry.dispose(); b.material.dispose(); } } catch (e) {}
      }
      this.rigs = null;
    },

    /* ======================================================================= interiors: the black hold, the story's own scenes on the LA map */
    holdBlack() {
      const H = this.H; if (!H || !H.T) return;
      if (!this.hold) { const sc = new H.T.Scene(); sc.background = new H.T.Color(0); this.hold = { scene: sc, update: () => {}, camera: () => {}, exposure: 1, grade: 0, bloomTh: 1, pointerLock: false, noSticks: () => true, touchButtons: () => [] }; }
      this.shot = null; this.sceneTick = null; this.clearProps();
      H.interior = this.hold; H.state = 'interior';
      const c = H.camera; if (c && this.cam0) { c.near = this.cam0.near; c.far = this.cam0.far; c.fov = this.cam0.fov; c.updateProjectionMatrix(); }
      if (window.HAudio) { try { if (HAudio.jet) HAudio.jet({ on: false }); } catch (e) {} }
    },
    // the story's own interior on the LA map: a film (HLA.film) or a list of camera moves; o: { preset, film, rate, cams }
    mapOn(o) {
      const H = this.H, W = this.world(); if (!W || !H) return false;
      if (!this.mapI) { this.mapI = { scene: W.scene, update: dt => this.mapTick(dt), camera: (dt, c) => this.mapCam(dt, c), exposure: 1, grade: 0, bloomTh: 1, pointerLock: false, noSticks: () => true, touchButtons: () => [] }; this.focus = { x: 0, y: 0, z: 0 }; }
      this.mapI.scene = W.scene;
      H.interior = this.mapI; H.state = 'interior';
      const c = H.camera; c.near = W.view.near; c.far = W.view.far; c.updateProjectionMatrix();
      if (o.preset) { try { HLA.setTime(o.preset, 0); } catch (e) { console.error(e); } }
      this.shot = { film: o.film || null, t: 0, rate: o.rate || 1, cams: o.cams || null, ci: 0, ct: 0, jet: !!o.jet };
      if (o.film) { try { const f = HLA.film(o.film, 0); this.shot.dur = f.dur || 12; } catch (e) { this.shot.dur = 12; } }
      return true;
    },
    mapTick(dt) {
      const W = this.world(), H = this.H; if (!W || !H) return;
      const s = this.shot;
      if (s) {
        s.t += dt * s.rate;
        if (s.cams) { s.ct += dt; const cm = s.cams[s.ci]; if (cm && cm.auto && s.ct >= cm.dur && s.ci < s.cams.length - 1) { s.ci++; s.ct = 0; } }
        if (s.film && s.jet) { try { const f = HLA.film(s.film, Math.min(s.t, s.dur)), j = f.subject; if (j) { W.jet.move(j.x, j.y, j.z, j.h, j.pitch || 0, j.roll || 0); this.jetSound(j, s); } } catch (e) {} }
      }
      try { W.update(dt, this.focus, H.camera); } catch (e) { console.error(e); }
      try { W.look.update(dt, H.camera); } catch (e) {}
      try { HLAKit.fx(W.scene).update(dt, H.camera); } catch (e) {}
      const li = W.look && W.look.interior; if (li) { this.mapI.exposure = li.exposure; this.mapI.grade = li.grade; this.mapI.bloomTh = li.bloomTh; }
      if (this.sceneTick) { try { this.sceneTick(dt); } catch (e) { console.error(e); this.sceneTick = null; } }
    },
    mapCam(dt, c) {
      const s = this.shot; if (!s) return;
      let p, l, fov;
      if (s.film) { const f = HLA.film(s.film, Math.min(s.t, s.dur)); p = f.pos; l = f.look; fov = f.fov; }
      else if (s.cams && s.cams.length) {
        const cm = s.cams[s.ci], k = ease(clamp(s.ct / Math.max(0.01, cm.dur), 0, 1));
        const a = cm.a, b = cm.b || cm.a, la = cm.la, lb = cm.lb || cm.la;
        p = [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; l = [lerp(la[0], lb[0], k), lerp(la[1], lb[1], k), lerp(la[2], lb[2], k)]; fov = cm.fov || 50;
        if (cm.orbit) { const o = cm.orbit, ang = o.a0 + o.w * (s.ct + (o.t0 || 0)); p = [o.x + Math.cos(ang) * o.r, o.y, o.z + Math.sin(ang) * o.r]; l = [o.x, o.ly, o.z]; }
      } else return;
      c.position.set(p[0], p[1], p[2]); c.lookAt(l[0], l[1], l[2]);
      if (Math.abs(c.fov - fov) > 0.01) { c.fov = fov; c.updateProjectionMatrix(); }
      this.focus.x = l[0]; this.focus.y = l[1]; this.focus.z = l[2];
    },
    jetSound(j, s) {
      if (!window.HAudio || !HAudio.jet) return;
      const c = this.H.camera, d = Math.hypot(c.position.x - j.x, c.position.y - j.y, c.position.z - j.z), ground = s.t >= 14;
      const v = s._jx === undefined ? 70 : Math.hypot(j.x - s._jx, j.z - s._jz) / Math.max(0.001, this._dt || 0.016); s._jx = j.x; s._jz = j.z;
      try { HAudio.jet({ thrust: ground ? (s.t < 18 ? 0.75 : 0.28) : 0.42, speed: clamp(v, 0, 90), ground, dist: d, inside: 0, level: 0.9 }); } catch (e) {}
    },
    clearProps() {
      for (const p of this.props || []) { try { if (p.group && p.group.parent) p.group.parent.remove(p.group); else if (p.parent) p.parent.remove(p); if (p._own && p.dispose) p.dispose(); } catch (e) {} }
      this.props = [];
      const R = this.rigs; if (R) for (const rig of [R.gef, R.sunny].concat(Object.values(R.plain), Object.values(R.combat))) { if (rig && rig.group && rig.group.parent && this.world() && rig.group.parent === this.world().scene) rig.group.parent.remove(rig.group); }
    },
    place(rig, x, z, h, y) { const W = this.world(); if (!rig || !W) return rig; const g = rig.group; g.position.set(x, y === undefined ? W.ground(x, z) : y, z); g.rotation.y = h || 0; g.visible = true; if (g.parent !== W.scene) W.scene.add(g); return rig; },

    /* ======================================================================= the step machine */
    // a checkpoint's bridge (card + lines), then its step. Saves the checkpoint first, so "continue later" lands here.
    go(cp) {
      const H = this.H; if (!this.active || !H) return;
      this.run++; this.jobs = []; this.skipFn = null; this.failing = false; this.stepFails = 0;
      this.closeMods(); this.hideAll(); this.holdBlack(); HHud.setObjective && HHud.setObjective('', []); HHud.help(''); HHud.prompt();
      if (window.HLAKit && HLAKit.sayClear) { try { HLAKit.sayClear(); } catch (e) {} }
      this.cp = cp; this.setStep(FIRST[cp]);
      if (cp !== 'land') this.store(cp);
      this.syncT();
      this.t0 = this.playT;
      if (cp === 'land') { this.openLand(); return; }
      if (cp === 'outro') { this.openOutro(); return; }
      this.bridge(cp, () => this.open(cp));
    },
    open(cp) {
      this.run++; this.jobs = []; this.skipFn = null; this.hideAll(); this.cine(false);
      this.t0 = this.playT;
      if (AIR[cp]) { this.openSky(cp); return; }
      if (cp === 'cruise') this.openCruise();
      else if (cp === 'garage') this.openGarage();
      else if (cp === 'yard') this.openYard();
      else if (cp === 'river') this.openRiver();
      else if (cp === 'tower') this.openTower();
      else if (cp === 'orchid') this.openOrchid();
    },
    // a step is over: bank its time, save the next checkpoint, go on
    advance(cp) {
      if (!this.active) return;
      const s = this.save; if (s && this.cp) s.steps[this.cp] = Math.round((s.steps[this.cp] || 0) + (this.playT - (this.t0 || 0)));
      this.go(cp);
    },
    finish(cp) { const n = NEXT[cp]; if (n) this.advance(n); },
    // the card of a checkpoint, then its lines on a film of the map at that hour (or over black); skippable
    bridge(cp, then) {
      const B = BR[cp] || { lines: [] }, run = this.run;
      let done = false; const end = () => { if (done || run !== this.run) return; done = true; this.skipFn = null; if (window.HLAKit && HLAKit.sayClear) HLAKit.sayClear(); this.cine(false); HHud.fade(1, 0.35); this.at(this.k(0.4), () => then()); };
      this.card(cp, B.lines.length ? 4 : 2.6);
      const film = B.film && this.mapOn({ film: B.film, preset: B.preset, rate: 1 });
      if (film) { const est = B.lines.reduce((a, l) => a + 1.4 + t(l[1]).length * 0.055, 2.5); this.shot.rate = clamp(this.shot.dur / est, 0.4, 1); }
      if (B.music) this.music(B.music, 1);
      this.cine(true);
      HHud.fade(0, 0.6);
      this.skipFn = end;
      this.talk(B.lines, end, B.lines.length ? 1.6 : 2.4);
    },
    // a line sequence on HLAKit.say: each one after the previous is over (+ a beat); done after the last
    talk(lines, done, delay) {
      const run = this.run; let i = 0;
      const next = () => { if (run !== this.run) return; if (i >= lines.length) { if (done) done(); return; } const L = lines[i++]; if (L.fn) { try { L.fn(); } catch (e) { console.error(e); } } const d = L[1] ? this.say(L[0], L[1], L[2]) : (L.wait || 0); this.at(d + this.k(L.gap === undefined ? 0.3 : L.gap), next); };
      this.at(this.k(delay || 0), next);
    },

    /* ======================================================================= step 1: the landing and the meet */
    openLand() {
      this.setStep('land');
      if (!this.mapOn({ preset: 'dawn', film: 'approach', jet: true })) { this.holdCard('land', 4, () => this.finish('land')); return; }
      this.music('la_dawn', 1);
      this.cine(true);
      HHud.fade(0, 1.4);
      const run = this.run; let lines = false, film = false, gone = false;
      const toMeet = () => { if (gone || run !== this.run) return; gone = true; this.skipFn = null; HHud.fade(1, 0.5); this.at(this.k(0.55), () => this.meet()); };
      this.at(this.k(2.2), () => this.title(true));
      this.at(this.k(7.6), () => this.title(false));
      // the cabin talks over the approach; the rest of it is said walking out of the terminal (meet)
      this.talk([['pilot', 'c4_a1', { pa: true }], ['gefen', 'c4_a2'], ['dolev', 'c4_a3'], ['hadar', 'c4_a4'], ['nehorai', 'c4_a5'], ['gefen', 'c4_a6'], ['yoav', 'c4_a7']],
        () => { lines = true; if (film) toMeet(); }, 3);
      this.sceneTick = () => { const s = this.shot; if (s && !film && s.t >= s.dur + 0.6) { film = true; if (lines) toMeet(); } };
      this.skipFn = () => { if (window.HLAKit) HLAKit.sayClear(); this.title(false); this._skipMeetLines = true; toMeet(); };
      this._skipMeetLines = false;
      this.shot.rate = this.T.fast ? 4 : 0.82;
    },
    cut(i) { const s = this.shot; if (s && s.cams && s.cams[i]) { s.ci = i; s.ct = 0; } },
    meet() {
      const W = this.world(); if (!W) { this.finish('land'); return; }
      this.run++; this.jobs = []; this.skipFn = null; if (window.HLAKit) HLAKit.sayClear(); this.title(false);
      try { W.jet.park(); } catch (e) {}
      if (window.HAudio) { try { if (HAudio.jet) HAudio.jet({ on: false }); } catch (e) {} }
      this.mapOn({ preset: null, cams: [] }); try { HLA.setTime('morning', 40); } catch (e) {}
      this.setStep('land');
      const KX = 2381, KZ = 1531, run = this.run;
      // Sunny's van where HRide's own appears, Sunny by its passenger door, the six out of the terminal
      let van = null; try { van = HLAKit.vehicle('van', { color: '#c9b88e', seed: 3, lights: false }); van._own = true; van.group.position.set(KX, W.ground(KX, KZ), KZ); van.group.rotation.y = Math.PI; W.scene.add(van.group); this.props.push(van); } catch (e) { console.error(e); }
      const SX = KX + 2.1, SZ = KZ - 0.6, sun = this.place(this.rig('sunny'), SX, SZ, Math.PI / 2);
      const crew = this.crew('plain'), walk = [];
      const spots = { gefen: [2385.0, 1530.5], yoav: [2386.6, 1532.4], hadar: [2386.3, 1528.6], ido: [2387.8, 1533.8], nehorai: [2387.6, 1527.4], dolev: [2388.4, 1531.0] };
      let i = 0;
      for (const id of ['gefen', 'yoav', 'hadar', 'ido', 'nehorai', 'dolev']) {
        const [tx, tz] = spots[id], sx = tx + 12 + i * 0.9, sz = tz + (i % 2 ? 0.6 : -0.6);
        const r = this.place(crew[id], sx, sz, -Math.PI / 2); if (r) walk.push({ id, r, x: sx, z: sz, tx, tz, v: 1.4 - i * 0.02, ph: i * 0.37, done: false });
        i++;
      }
      const y = W.ground(KX + 2, KZ), G = spots.gefen, mx = (SX + G[0]) / 2, mz = (SZ + G[1]) / 2;
      this.shot.cams = [
        { a: [2377.4, y + 1.45, 1541.5], b: [2378.4, y + 1.55, 1539.2], la: [2397, y + 1.4, 1529.5], lb: [2390, y + 1.4, 1530.5], fov: 46, dur: 12 },
        // Sunny and Gefen side on (the van behind her), then a high three-quarter on the whole group, then the street in front of the van
        { a: [mx + 0.2, y + 1.62, mz - 3.6], b: [mx + 0.1, y + 1.6, mz - 3.1], la: [mx, y + 1.45, mz], lb: [mx, y + 1.45, mz], fov: 40, dur: 16 },
        { a: [2390.2, y + 2.7, 1523.6], b: [2389.6, y + 2.6, 1524.2], la: [2384.6, y + 1.3, 1530.6], lb: [2384.8, y + 1.3, 1530.8], fov: 44, dur: 14 },
        { a: [2379.6, y + 2.2, 1518.5], b: [2380.0, y + 2.8, 1515.5], la: [2383.4, y + 1.3, 1531.0], lb: [2383.4, y + 1.3, 1531.0], fov: 44, dur: 10 },
      ];
      this.cut(0);
      let tt = 0;
      this.sceneTick = dt => {
        tt += dt;
        for (const w of walk) {
          if (!w.done) {
            const dx = w.tx - w.x, dz = w.tz - w.z, d = Math.hypot(dx, dz), st = w.v * dt * (this.T.fast ? 4 : 1);
            if (d <= st) { w.x = w.tx; w.z = w.tz; w.done = true; } else { w.x += dx / d * st; w.z += dz / d * st; w.r.group.rotation.y = Math.atan2(dx, dz); }
            w.r.group.position.set(w.x, W.ground(w.x, w.z), w.z);
            try { w.r.setPose('walk', tt + w.ph, 1); } catch (e) {}
          } else {
            const h = Math.atan2(SX - w.x, SZ - w.z), g = w.r.group; g.rotation.y += Math.atan2(Math.sin(h - g.rotation.y), Math.cos(h - g.rotation.y)) * Math.min(1, dt * 3);
            try { w.r.setPose('idle', tt + w.ph, 1); } catch (e) {}
          }
        }
        if (sun) { try { sun.setPose('crossed', tt, 0.5); } catch (e) { try { sun.setPose('idle', tt, 1); } catch (e2) {} } }
      };
      this.music('la_day', 0);
      HHud.fade(0, 0.8);
      const out = () => { if (run !== this.run) return; this.skipFn = null; HHud.fade(1, 0.6); this.at(this.k(0.7), () => this.finish('land')); };
      this.skipFn = () => { if (window.HLAKit) HLAKit.sayClear(); out(); };
      const C = i2 => ({ fn: () => this.cut(i2), gap: 0 });
      const L = (this._skipMeetLines ? [] : [['ido', 'c4_a8'], ['gefen', 'c4_a9'], ['hadar', 'c4_a10'], ['gefen', 'c4_a11']]).concat([C(1),
        ['sunny', 'c4_m1'], ['gefen', 'c4_m2'], ['sunny', 'c4_m3'], ['dolev', 'c4_m4'], ['sunny', 'c4_m5'], C(2), ['nehorai', 'c4_m6'], ['gefen', 'c4_m7'],
        ['sunny', 'c4_m8'], C(3), ['ido', 'c4_m9'], ['sunny', 'c4_m10'], ['hadar', 'c4_m11']]);
      this.talk(L, () => this.at(this.k(0.8), out), this.T.fast ? 0.5 : 1.4);
    },

    /* ======================================================================= the ground steps (modules) */
    modOpened(name, M) { this.cur = { name, M }; this.cine(false); this.at(this.k(0.3), () => HHud.fade(0, 1.0)); },
    bank(cp, r, kind) {
      const s = this.save && this.save.stats; if (!s || !r) return;
      // a module counts its retries in result.retries AND reports each through onFail (the fail card counted those)
      s.retries += Math.max(0, (r.retries || 0) - (this.stepFails || 0)); this.stepFails = 0;
      const st = r.stats || {};
      if (kind === 'gun') {
        s.shots += st.shots || 0; s.hits += st.hits || 0; s.downs += st.downs || 0;
        if (cp !== 'garage' && st.kills) for (const f of ['jackal', 'cobra', 'gardener']) s.kills[f] += st.kills[f] || 0;
      } else if (kind === 'ride') {
        s.shots += st.shots || 0; s.hits += st.hits || 0;
        if (r.mode === 'wash' || cp === 'river') s.kills.jackal += st.kills || 0;
      } else if (kind === 'sky') {
        s.shots += st.shots || 0; s.hits += st.hits || 0;
        const k = r.kills || {}, gk = st.groundKills || {};
        s.air += k.air !== undefined ? k.air : st.airKills || 0;
        for (const f of ['jackal', 'cobra', 'gardener']) s.kills[f] += k[f] !== undefined ? k[f] : gk[f] || 0;
        if (r.podHp !== undefined && r.podHp !== null && (cp === 'escape' || cp === 'lift')) s.podHp = r.podHp;
        if (Array.isArray(r.skipped)) s.skips += r.skipped.length;   // (g5) parts skipped from the fail card: noted on the results, no points taken
        delete this.save.sky;
      }
    },
    arena(cp, M, opts, kind) {
      const H = this.H, run = this.run;
      const o = Object.assign({ quality: H.q,
        onDone: r => { if (run !== this.run) return; this.cur = null; this.bank(cp, r, kind || 'gun'); if (this.onArena) { try { this.onArena(cp, r || {}); } catch (e) { console.error(e); } } this.holdBlack(); this.finish(cp); },
        onFail: (kind2, retry) => { if (run !== this.run) return; this.failCard(kind2, retry); } }, opts);
      this.holdBlack(); this.syncT();
      let ok = false; if (M) { try { ok = M.open(H, o); } catch (e) { console.error(e); ok = false; } }
      if (!ok) { this.holdBlack(); this.holdCard(cp, 5, () => this.finish(cp)); return; }
      this.modOpened(cp, M);
    },
    lent(set, ids) { return (ids || IDS).map(id => ({ id, rig: this.rig(id, set), loadout: this.save.loadouts[id] ? this.save.loadouts[id].slice() : undefined })); },
    unlocks() { const L = window.HGun && HGun.LOADOUT; if (!L || !L.unlocked) return; L.unlocked.length = 0; for (const w of BASE_UNLOCKED.concat(this.save.unlocked || [])) if (L.unlocked.indexOf(w) < 0) L.unlocked.push(w); },
    seen(cp) { return !!ls.get(KEY_DONE) || !!(this.save && this.save.seen[cp]); },
    openGarage() {
      this.setStep('garage'); this.unlocks();
      const s = this.save;
      this.onArena = (cp, r) => { s.seen.garage = true; if (r.loadouts) s.loadouts = r.loadouts; if (r.medal && r.medal !== 'none') s.medal = r.medal; if (r.best) s.best = r.best; this.unl(r.unlocked); };
      this.arena('garage', window.HGarage, { members: this.lent('plain'), active: 'yoav', loadouts: s.loadouts, unlocked: window.HGun ? HGun.LOADOUT.unlocked.slice() : undefined,
        seen: this.seen('garage'), medal: s.medal || undefined, best: s.best || undefined });
    },
    unl(list) { if (!Array.isArray(list)) return; const s = this.save; for (const w of list) if (BASE_UNLOCKED.indexOf(w) < 0 && s.unlocked.indexOf(w) < 0) s.unlocked.push(w); },
    openYard() {
      this.setStep('deal'); this.unlocks();
      const s = this.save;
      this.onArena = (cp, r) => { s.seen.yard = true; if (r.loadouts) s.loadouts = r.loadouts; this.unl(r.unlocked); if (window.HGun) this.unl(HGun.LOADOUT.unlocked); s.stats.crate = r.crateBy ? 1 : s.stats.crate; };
      this.arena('yard', window.HYard, { members: this.lent('combat'), active: 'yoav', loadouts: s.loadouts, seen: this.seen('yard') });
    },
    openTower() {
      this.setStep('tower'); this.unlocks();
      const s = this.save;
      this.onArena = (cp, r) => { if (r.loadouts) s.loadouts = Object.assign(s.loadouts, r.loadouts); };
      this.arena('tower', window.HTower, { members: this.lent('combat', ['hadar', 'ido', 'dolev', 'gefen']), active: 'hadar', loadouts: s.loadouts });
    },
    openOrchid() {
      this.setStep('orchid'); this.unlocks();
      const s = this.save;
      this.onArena = (cp, r) => { if (r.loadouts) s.loadouts = Object.assign(s.loadouts, r.loadouts); };
      this.arena('orchid', window.HOrchid, { members: IDS.map(id => ({ id, loadout: s.loadouts[id] ? s.loadouts[id].slice() : undefined })), loadouts: s.loadouts });
    },
    ride(cp, opts, preset) {
      const H = this.H, R = window.HRide, W = this.world(), run = this.run;
      this.onArena = null;
      if (!R || !W) { this.holdCard(cp, 5, () => this.finish(cp)); return; }
      try { HLA.setTime(preset, 0); } catch (e) {}
      this.holdBlack(); this.syncT();
      let ok = false;
      // a wreck (the wash): the story's fail card, then HRide's own reset to its last checkpoint (autoReset a beat after the card)
      const onEvent = e => { if (run !== this.run || !e || e.type !== 'wreck' || (e.who && e.who !== 'player')) return; this.failCard('wreck', null); };
      try { ok = R.open(H, Object.assign({ world: W, quality: H.q, onEvent, autoReset: 2.8, onDone: r => { if (run !== this.run) return; this.bank(cp, r, 'ride'); HHud.fade(1, 0.6); this.at(this.k(0.7), () => { this.cur = null; try { R.close(); } catch (e) { console.error(e); } this.holdBlack(); this.finish(cp); }); } }, opts)); } catch (e) { console.error(e); ok = false; }
      if (!ok) { try { R.close(); } catch (e) {} this.holdBlack(); this.holdCard(cp, 5, () => this.finish(cp)); return; }
      this.modOpened(cp, R);
    },
    openCruise() {
      this.setStep('cruise');
      const c = this.crew('plain');
      this.ride('cruise', { mode: 'cruise', vehicle: 'van', seat: 'driver', crew: { driver: { id: 'ido', rig: c.ido }, pax: [{ id: 'sunny', rig: this.rig('sunny') }, { id: 'gefen', rig: c.gefen }, { id: 'yoav', rig: c.yoav }, { id: 'hadar', rig: c.hadar }, { id: 'nehorai', rig: c.nehorai }, { id: 'dolev', rig: c.dolev }] } }, 'morning');
    },
    openRiver() {
      this.setStep('river');
      const c = this.crew('combat');
      this.ride('river', { mode: 'wash', vehicle: 'pickup', seat: 'gunner', crew: { driver: { id: 'ido', rig: c.ido }, gunner: { id: 'hadar', rig: c.hadar }, pax: [{ id: 'yoav', rig: c.yoav }, { id: 'gefen', rig: c.gefen }] } }, 'golden');
    },

    /* ======================================================================= the air steps (THE SKY CONTRACT) */
    openSky(cp) {
      const H = this.H, S = window.HSky4, seg = AIR[cp], run = this.run;
      this.setStep(seg); this.onArena = null;
      if (!S || !S.open || !H.renderer) { this.holdCard(cp, 6, () => this.finish(cp)); return; }
      const aboard = cp === 'heli' ? ['ido', 'hadar', 'gefen', 'dolev'] : cp === 'lift' ? ['ido', 'hadar'] : IDS.slice();
      this.holdBlack(); this.syncT();
      // the POD's condition goes from the lift into the escape (HSky4 keeps it per page; from a saved checkpoint it comes from the save)
      const pod = cp === 'escape' && this.save && typeof this.save.stats.podHp === 'number' ? this.save.stats.podHp : undefined;
      // (g5) a continue resumes the flight at its inner checkpoint (sv), in the seat picked before; the intro card once ever
      const sv = this.skyResume && this.save && this.save.sky && this.save.sky.step === cp && this.save.sky.seg === seg ? this.save.sky : null; this.skyResume = false; if (!sv && this.save) delete this.save.sky;   // only a continue resumes inside the flight
      const seat = this.save && this.save.flySeat === 'gunner' ? 'gunner' : 'pilot';
      const skyEv = ev => { const s = this.save; if (!s) return;
        if ((ev.type === 'checkpoint' || ev.type === 'subCheckpoint') && ev.cp) { s.sky = { step: cp, seg, cp: ev.cp, keep: ev.keep || null }; this.persist(); }
        else if (ev.type === 'seatPick') { if (ev.seat === 'gunner') s.flySeat = 'gunner'; else delete s.flySeat; this.persist(); }
        else if (ev.type === 'intro') ls.set(KEY_INTRO, '1'); };
      // HSky4 could not run the segment (open() -> false, onDone({ skipped }) at any time, or still 'loading' after the watchdog's
      // 20 s): close it, the step's holding card, then on. Once per open, whichever comes first.
      let handed = false;
      const skip = why => {
        if (handed || run !== this.run) return; handed = true; this.sky = null; this.cur = null;
        if (why) console.warn('HCrewStory4: ' + cp + ' plays its holding card (' + why + ')');
        (this.skySkipped || (this.skySkipped = {}))[cp] = true;
        try { if (S.active) S.close({ black: true }); } catch (e) { console.error(e); }
        this.holdBlack(); HHud.setObjective && HHud.setObjective('', []); HHud.fade(1, 0); this.holdCard(cp, 6, () => this.finish(cp));
      };
      let ok = false;
      try {
        ok = S.open(H, { seg, crew: this.crew('combat'), aboard, seat, quality: H.q, seen: this.seen(cp), podHp: pod, titled: cp !== 'lift', cp: sv ? sv.cp : undefined, keep: sv && sv.keep ? sv.keep : undefined, intro: !ls.get(KEY_INTRO),
          onEvent: ev => { if (run !== this.run || !ev) return; skyEv(ev); if ((ev.type === 'phase' && ev.phase === 'dogfight') || ev.type === 'dogfight') this.setStep('dogfight'); },
          // HSky4 fades to black itself (1.1 s) and closes with { black: true } before onDone: no second fade, straight on
          onDone: r => { if (run !== this.run || handed) return; if (r && r.skipped) { skip('skipped: ' + (r.reason || '?')); return; } handed = true; this.sky = null; this.cur = null; if (this.skySkipped) delete this.skySkipped[cp]; this.bank(cp, r || {}, 'sky'); const live = S.active; HHud.fade(1, live ? 0.5 : 0); this.at(live ? this.k(0.6) : 0, () => { try { S.close({ black: true }); } catch (e) { console.error(e); } this.holdBlack(); this.finish(cp); }); },
          onFail: (kind, retry, info) => { if (run !== this.run || handed) return; this.failCard(kind, retry, info); } });
      } catch (e) { console.error(e); ok = false; }
      if (!ok) { skip(); return; }
      if (handed) return;
      this.sky = { cp, run, wait: 0, skip };   // the watchdog (tick): HSky4.phase 'loading' for 20 s of real time -> skip
      this.modOpened(cp, S);
    },
    // no module for this step (or it would not open): a card over a film of the city, then on
    holdCard(cp, sec, then) {
      const run = this.run, fm = HOLD_FILM[cp];
      if (fm) { this.mapOn({ film: fm[0], preset: fm[1], rate: 0.8 }); this.music(cp === 'war' ? 'la_war' : 'la_air', 1); }
      this.cine(true); HHud.fade(0, 0.5);
      const $ = this.$; if (!$) { this.at(this.k(sec), then); return; }
      $.holdK.textContent = AIR[cp] ? t('c4_air') : CLOCK[cp] + ' · ' + t('c4_la'); $.holdN.textContent = this.stepName(cp);
      $.holdT.textContent = t(AIR[cp] ? 'c4_h_' + cp : 'c4_h_other');
      $.hold.classList.add('on'); $.holdBar.style.transition = 'none'; $.holdBar.style.transform = 'scaleX(0)';
      void $.holdBar.offsetWidth; $.holdBar.style.transition = 'transform ' + this.k(sec) + 's linear'; $.holdBar.style.transform = 'scaleX(1)';
      const end = () => { if (run !== this.run) return; this.skipFn = null; $.hold.classList.remove('on'); HHud.fade(1, 0.4); this.at(this.k(0.45), then); };
      this.skipFn = end;
      this.at(this.k(sec), end);
    },

    /* ======================================================================= step 12: the port at dawn, the deck, the POD */
    openOutro() {
      this.setStep('outro');
      if (!this.mapOn({ film: 'port', preset: 'dawn', rate: 0.9 })) { this.at(this.k(1), () => this.results()); return; }
      this.music('la_dawn', 1); this.cine(true); HHud.fade(0, 1.2);
      this.card('outro', 4);
      const run = this.run;
      this.skipFn = () => { if (run !== this.run) return; this.deck(true); };
      this.at(this.k(9.5), () => { if (run === this.run) { HHud.fade(1, 0.5); this.at(this.k(0.55), () => this.deck(false)); } });
    },
    deck(skipped) {
      const W = this.world(), H = this.H; if (!W) { this.results(); return; }
      this.run++; this.jobs = []; this.skipFn = null; if (window.HLAKit) HLAKit.sayClear(); this.hideAll();
      const run = this.run, pad = (W.pads || []).find(p => p.id === 'ship') || { x: 420, y: 14, z: 3200 };
      this.mapOn({ cams: [] });
      const PX = pad.x, PY = pad.y, PZ = pad.z, CX = PX - 2, CZ = PZ + 8.6;
      const plate = this.deckPlate(PX, PY, PZ); if (plate) { W.scene.add(plate); this.props.push({ group: plate, _own: true, dispose: () => plate.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }) }); }
      // NESHER on the pad (rotor winding down), the POD set down on the sea side of it, the six round the POD, Sunny walking up
      let heli = null; try { if (window.HFly && HFly.heli) { heli = HFly.heli('nesher', { H }); heli._own = true; heli.group.position.set(PX + 1, PY, PZ - 1); heli.group.rotation.y = Math.PI / 2; W.scene.add(heli.group); this.props.push(heli); } } catch (e) { console.error(e); heli = null; }
      let pod = null; try { pod = HLAKit.prop('pod'); const g = pod.group || pod; g.position.set(CX, PY, CZ); g.rotation.y = 0; W.scene.add(g); this.props.push(pod.group ? pod : { group: g }); pod = g.userData && g.userData.pod || pod; } catch (e) { console.error(e); pod = null; }
      const loot = this.loot(CX, PY, CZ); if (loot) { W.scene.add(loot); loot.visible = false; this.props.push({ group: loot, _own: true, dispose: () => loot.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }) }); }
      const crew = this.crew('plain'), sp = { gefen: [-2.8, 1.2], yoav: [-1.2, 2.9], hadar: [1.6, 2.6], ido: [2.9, 0.4], nehorai: [-3.2, -1.2], dolev: [0.4, 3.4] };
      for (const id of IDS) { const [dx, dz] = sp[id], x = CX + dx, z = CZ + dz, r = this.place(crew[id], x, z, Math.atan2(CX - x, CZ - z), PY); if (r) r._ph = Math.random() * 3; }
      const SX1 = PX - 6.4, SZ1 = PZ + 11.6; let sunX = PX - 10.5, sunZ = PZ + 12.6;
      const sun = this.place(this.rig('sunny'), sunX, sunZ, Math.atan2(SX1 - sunX, SZ1 - sunZ), PY);
      this.shot.cams = [
        { a: [PX - 9, PY + 2.4, PZ + 21], b: [PX - 7.4, PY + 2.2, PZ + 19.6], la: [CX + 1, PY + 1.3, CZ - 1], lb: [CX + 0.6, PY + 1.25, CZ - 0.6], fov: 46, dur: 20 },
        { a: [CX - 2.6, PY + 1.65, CZ + 3.6], b: [CX - 2.2, PY + 1.6, CZ + 3.2], la: [CX, PY + 0.9, CZ], lb: [CX, PY + 1.0, CZ], fov: 40, dur: 14 },
        { a: [PX + 4.5, PY + 2.8, PZ + 3.4], b: [PX + 4.0, PY + 2.7, PZ + 3.8], la: [CX - 0.5, PY + 1.2, CZ + 1], lb: [CX - 0.8, PY + 1.2, CZ + 1.2], fov: 44, dur: 20 },
        { a: [PX - 14, PY + 5, PZ + 30], b: [PX - 50, PY + 38, PZ + 100], la: [PX, PY + 2, PZ + 4], lb: [PX, PY + 4, PZ], fov: 46, dur: 14 },
      ];
      this.cut(0);
      let tt = 0, open = 0, opening = false, openT = 0, rpm = 0.45;
      this.sceneTick = dt => {
        tt += dt;
        rpm = Math.max(0, rpm - dt * 0.03);
        if (heli && heli.update) { try { heli.update(dt, { rpm, coll: 0, night: false, fx: HLAKit.fx(W.scene), cam: H.camera, land: true }); } catch (e) {} }
        if (opening) { openT += dt; if (open < 1) { open = Math.min(1, open + dt / 2.4); try { if (pod && pod.setOpen) pod.setOpen(ease(open)); } catch (e) {} if (loot) loot.visible = open > 0.3; } }
        if (sun) {
          const dx = SX1 - sunX, dz = SZ1 - sunZ, d = Math.hypot(dx, dz);
          if (d > 0.05) { const st = Math.min(d, dt * 1.2); sunX += dx / d * st; sunZ += dz / d * st; sun.group.position.set(sunX, PY, sunZ); sun.group.rotation.y = Math.atan2(dx, dz); try { sun.setPose('walk', tt, 1); } catch (e) {} }
          else { const h = Math.atan2(CX - sunX, CZ - sunZ), g = sun.group; g.rotation.y += Math.atan2(Math.sin(h - g.rotation.y), Math.cos(h - g.rotation.y)) * Math.min(1, dt * 2); try { sun.setPose('crossed', tt, 0.4); } catch (e) {} }
        }
        const joy = opening && openT > 1.6 && openT < 4.4;
        for (const id of IDS) { const r = crew[id]; if (r && r.group.parent) { try { if (joy && (id === 'dolev' || id === 'nehorai')) r.setPose('cheer', tt * 1.4 + (r._ph || 0), 1); else if (joy && id === 'yoav') r.setPose('point', tt, 1); else r.setPose('idle', tt + (r._ph || 0), 1); } catch (e) {} } }
      };
      HHud.fade(0, 0.9);
      const fin = () => { if (run !== this.run) return; this.skipFn = null; this.fin(); };
      this.skipFn = () => { if (window.HLAKit) HLAKit.sayClear(); fin(); };
      const L = [['sunny', 'c4_d1'], ['gefen', 'c4_d2']]; const o = { fn: () => { opening = true; this.sfx('doorOpen', { vol: 0.6 }); }, wait: this.k(2.4), gap: 0.2 };
      const C = i2 => ({ fn: () => this.cut(i2), gap: 0 });
      this.talk(L.concat([o, C(1), ['yoav', 'c4_d3'], ['nehorai', 'c4_d4'], ['dolev', 'c4_d5'], ['hadar', 'c4_d6'], C(2), ['sunny', 'c4_d7'], ['gefen', 'c4_d8'], ['sunny', 'c4_d9'], ['ido', 'c4_d10'],
        { wait: this.k(0.6) }, C(3), ['director', 'c4_d11', { pa: true }], ['yoav', 'c4_d12']]), () => this.at(this.k(1.2), fin), skipped ? 0.6 : 1.4);
    },
    // the GOLDEN PELICAN's open deck round her pad, as a plate of the story's own (the map's deck there reads as water up close)
    deckPlate(PX, PY, PZ) {
      const T = this.H && this.H.T; if (!T) return null;
      const g = new T.Group();
      const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d');
      c.fillStyle = '#56645a'; c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(' + (i % 2 ? '30,36,32' : '120,128,118') + ',' + (0.05 + Math.random() * 0.08) + ')'; c.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 30, 1 + Math.random() * 3); }
      c.strokeStyle = 'rgba(20,24,22,.55)'; c.lineWidth = 2; for (let x = 0; x <= 512; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 512); c.stroke(); }
      const tex = new T.CanvasTexture(cv); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(5, 4); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
      const top = new T.Mesh(new T.BoxGeometry(42, 0.4, 31.8), new T.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0.15 }));
      top.position.set(PX - 3.5, PY - 0.19, PZ); top.receiveShadow = true; g.add(top);
      const pc = document.createElement('canvas'); pc.width = pc.height = 512; const p = pc.getContext('2d');
      p.strokeStyle = '#f2c21a'; p.lineWidth = 22; p.beginPath(); p.arc(256, 256, 226, 0, 6.3); p.stroke();
      // the ring only: the map's own H (la.js padMark, 3 cm over the deck at the pad's centre) shows inside it; a second H here doubled it
      const pt = new T.CanvasTexture(pc); pt.encoding = T.sRGBEncoding;
      const mk = new T.Mesh(new T.PlaneGeometry(22, 22), new T.MeshStandardMaterial({ map: pt, transparent: true, roughness: 0.7, depthWrite: false }));
      mk.rotation.x = -Math.PI / 2; mk.rotation.z = Math.PI / 2; mk.position.set(PX, PY + 0.02, PZ); mk.receiveShadow = true; g.add(mk);
      return g;
    },
    // what the POD holds: cash bricks, gold bars, three film cans (plain meshes, freed with the scene's props)
    loot(x, y, z) {
      const T = this.H && this.H.T; if (!T) return null;
      const g = new T.Group(); g.position.set(x, y + 0.35, z);
      const cash = new T.MeshStandardMaterial({ color: 0x6f8f5a, roughness: 0.85 }), gold = new T.MeshStandardMaterial({ color: 0xd4a640, metalness: 1, roughness: 0.28 }), can = new T.MeshStandardMaterial({ color: 0x8a8f96, metalness: 0.9, roughness: 0.35 });
      const bx = new T.BoxGeometry(0.32, 0.12, 0.16), gb = new T.BoxGeometry(0.26, 0.08, 0.12), cy = new T.CylinderGeometry(0.2, 0.2, 0.06, 18);
      for (let i = 0; i < 18; i++) { const m = new T.Mesh(i % 3 ? bx : bx.clone(), cash); m.position.set(-0.55 + (i % 4) * 0.34, (Math.floor(i / 8)) * 0.13, -0.3 + (Math.floor(i / 4) % 2) * 0.2); g.add(m); }
      for (let i = 0; i < 10; i++) { const m = new T.Mesh(i ? gb.clone() : gb, gold); m.position.set(0.25 + (i % 3) * 0.28, (Math.floor(i / 6)) * 0.09, 0.15 + (Math.floor(i / 3) % 2) * 0.15); g.add(m); }
      for (let i = 0; i < 3; i++) { const m = new T.Mesh(i ? cy.clone() : cy, can); m.position.set(-0.2 + i * 0.05, 0.3 + i * 0.065, 0.35); m.rotation.z = 0.1 * i; g.add(m); }
      g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      return g;
    },
    fin() {
      const run = this.run, $ = this.$;
      if ($) { $.fin.classList.add('on'); }
      this.sfx('whoosh');
      this.at(this.k(3.2), () => { if (run !== this.run) return; if ($) $.fin.classList.remove('on'); this.results(); });
    },

    /* ======================================================================= results */
    score() {
      const s = this.save.stats, k = s.kills, acc = s.shots > 0 ? s.hits / s.shots : 0, md = { gold: 1500, silver: 900, bronze: 400 }[this.save.medal] || 0;
      const pts = 6000 + (k.jackal + k.cobra + k.gardener) * 25 + s.air * 200 + Math.round(acc * 2500) + (s.podHp === null ? 0 : Math.round(clamp(s.podHp, 0, 1) * 2000)) + md - s.retries * 250;
      return Math.max(0, Math.round(pts / 10) * 10);
    },
    results() {
      const H = this.H; if (!H || !this.active) return;
      const s = this.save, st = s.stats, k = st.kills;
      if (s && this.cp) s.steps[this.cp] = Math.round((s.steps[this.cp] || 0) + (this.playT - (this.t0 || 0)));
      this.run++; this.jobs = []; this.skipFn = null; this.setStep('results'); this.cine(false); this.hideAll();
      HHud.fade(0, 0.4); HHud.setObjective && HHud.setObjective('', []); HHud.help(''); HHud.prompt();
      if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
      this.music('la_dawn', 0);
      const score = this.score(), tm = Math.round(s.t || 0);
      let best = 0, isNew = false;
      ls.set(KEY_DONE, '1'); best = this.bestScore(); if (score > best || String(best) !== ls.get(KEY_BEST)) ls.set(KEY_BEST, String(Math.max(score, best))); if (score > best) isNew = best > 0;
      ls.del(KEY_CP);
      this.lastResult = { score, time: tm, stats: JSON.parse(JSON.stringify(st)), medal: s.medal, steps: Object.assign({}, s.steps) };
      const acc = st.shots > 0 ? Math.round(100 * st.hits / st.shots) : 0, L = x => this.ltr(x);
      const C3 = window.HCrewStory3, face = id => { const f = C3 && C3.FACE && C3.FACE[id], ac = (window.HLAKit && HLAKit.ACC[id]) || '#fff'; if (!f) return `<i style="--ac:${ac}"></i>`; const pos = f[2] > 1 ? f[1] / (f[2] - 1) * 100 : 0; return `<i style="--ac:${ac};background-image:url(assets/${f[0]}.jpg);background-size:${f[2] * 100}% 100%;background-position:${pos}% 0%"></i>`; };
      const medal = t('c4_m_' + (s.medal || 'none')), pod = st.podHp === null || st.podHp === undefined ? '—' : L(Math.round(clamp(st.podHp, 0, 1) * 100) + '%');
      const end = st.retries - (st.relaxed || 0) >= 4 ? ['c4_end2', 'dolev'] : s.medal === 'gold' ? ['c4_end3', 'ido'] : ['c4_end1', 'sunny'];
      const el = document.createElement('section'); el.className = 'screen c4-res'; el.id = 'hresults'; el.style.zIndex = 9;
      el.innerHTML = `<div class="c4-bg"></div><div class="panel"><div class="c4-top"><span class="c4-pass">${t('c4_passed')}</span><h2 class="c4-rt">${t('c4_resTitle')}</h2><p>${t('c4_resText')}</p></div>
        <div class="c4-crew">${IDS.map(face).join('')}</div>
        <div class="statlist">
        <div><span>${t('s_time')}</span><b dir="ltr">${this.clock(tm)}</b></div>
        <div><span>${t('c4_r_acc')}</span><b dir="ltr">${acc}%</b></div>
        <div class="c4-wide"><span>${t('c4_r_down')}</span><b>${t('c4_r_downV', { a: L(k.jackal), b: L(k.cobra), c: L(k.gardener) })}</b></div>
        <div><span>${t('c4_r_air')}</span><b dir="ltr">${st.air}</b></div>
        <div><span>${t('c4_r_pod')}</span><b>${pod}</b></div>
        <div><span>${t('c4_r_medal')}</span><b class="m-${s.medal || 'none'}">${medal}</b></div>
        <div><span>${t('c4_r_retries')}</span><b dir="ltr">${st.retries}</b></div>${st.skips > 0 ? `
        <div><span>${t('c4_r_skips')}</span><b dir="ltr">${st.skips}</b></div>` : ''}
        <div class="c4-take"><span>${t('c4_r_take')}</span><b dir="ltr">$40,000,000</b></div>
        <div class="c4-score"><span>${t('c4_r_score')}</span><b><span dir="ltr">${score.toLocaleString('en-US')}</span>${isNew ? ` <em>${t('c4_r_new')}</em>` : ''}</b></div></div>
        <p class="c4-end"></p><p class="c4-next">${t('c4_next')}</p>
        <button class="btn big" type="button" data-a="menu">${t('quit')}</button><button class="btn" type="button" data-a="free">${t('c4_free')}</button>${window.HCrewStory5 && I18N.he.c4_to5 ? `<button class="btn" type="button" data-a="ch5">${t('c4_to5')}</button>` : ''}</div>`;
      const who = end[1] === 'sunny' ? HLAKit.CAST.sunny.name[LANG === 'he' ? 'he' : 'en'] : t('lk_n_' + end[1]);
      el.querySelector('.c4-end').textContent = '“' + t(end[0]) + '” — ' + who;
      H.stage.appendChild(el);
      this.sfx('missionComplete');
      el.querySelector('[data-a=menu]').addEventListener('click', () => { el.remove(); H.quit(); });
      el.querySelector('[data-a=free]').addEventListener('click', () => { el.remove(); this.toFree(); });
      const b5 = el.querySelector('[data-a=ch5]'); if (b5) b5.addEventListener('click', () => { el.remove(); const Hh = this.H || window.Heist; if (!Hh || !Hh.active) return; const opts = Object.assign({}, Hh.opts, { story: 'crew5', free: false }); delete opts.cp; delete opts.lab; Hh.stop(); Hh.start(opts); }); // the story goes on: chapter 5 opens on this deck
      setTimeout(() => { const bt = el.querySelector('[data-a=menu]'); if (bt && el.isConnected) bt.focus(); }, 60);
    },
    toFree() {
      const H = this.H || window.Heist; if (!H || !H.active) return;
      const opts = Object.assign({}, H.opts, { story: 'crew', free: true }); delete opts.cp; delete opts.lab;
      H.stop(); H.start(opts);
    },

    /* ======================================================================= fail card / continue card */
    failCard(kind, retry, info) {
      const $ = this.$, run = this.run; if (!$) { if (retry) retry(); return; }
      // (g5) a flight retry on "relaxed" is counted (and costs its points) but never brings on the "another take" ending
      if (this.save) { this.save.stats.retries++; if (AIR[this.cp] && window.HFly && HFly.level === 'relaxed') this.save.stats.relaxed = (this.save.stats.relaxed || 0) + 1; } this.stepFails = (this.stepFails || 0) + 1; this.persist();
      this.failing = true;
      // HSky4's 'friendLost' is Sunny's garage (airwar's convoy job); the other kinds read as they are
      const key = kind === 'friendLost' && this.step === 'airwar' ? 'c4_f_garage' : 'c4_f_' + (['wipe', 'crash', 'podLost', 'timeout', 'friendLost', 'wreck'].indexOf(kind) >= 0 ? kind : 'other');
      // (g5) a flight's fail card: one line on what brought NESHER down, and HSky4's offers (the gun seat after 2 fails, a skip after 3);
      // with offers on the card it waits longer before the retry goes by itself (Enter / Space / RETRY still retry at once)
      const offers = info && Array.isArray(info.offers) ? info.offers.filter(o => o && typeof o.fn === 'function' && o.label) : [], dur = offers.length ? 9 : 2.4;
      $.failT.textContent = t(key); $.failS.textContent = info && info.tip ? info.tip : t('c4_f_sub'); $.fail.classList.add('on');
      $.failBar.style.transition = 'none'; $.failBar.style.transform = 'scaleX(0)'; void $.failBar.offsetWidth; $.failBar.style.transition = 'transform ' + this.k(dur) + 's linear'; $.failBar.style.transform = 'scaleX(1)';
      this.sfx('wasted');
      let done = false;
      const close = () => { done = true; this.failing = false; this.failGo = null; $.fail.classList.remove('on'); $.failO.textContent = ''; };
      const go = () => { if (done) return; close(); if (run !== this.run) return; try { if (retry) retry(); } catch (e) { console.error(e); } };
      const pick = o => { if (done) return; close(); if (run !== this.run) return; try { o.fn(); } catch (e) { console.error(e); } };
      $.failO.textContent = '';
      for (const o of offers) { const b = document.createElement('button'); b.type = 'button'; b.dataset.a = String(o.id || ''); b.textContent = o.label; const pk = e => { e.stopPropagation(); e.preventDefault(); pick(o); }; b.addEventListener('pointerdown', pk); b.addEventListener('click', pk); $.failO.appendChild(b); }   // click: Enter on a focused button
      this.failGo = go;
      this.at(this.k(dur), go);
    },
    contCard() {
      const $ = this.$, s = this.save; if (!$) { this.go(s.cp); return; }
      this.holdBlack(); this.clearHud(); HHud.fade(0, 0);
      $.contS.textContent = CLOCK[s.cp] + ' · ' + this.stepName(s.cp); $.cont.classList.add('on');
      this.contOn = true;
      setTimeout(() => { try { if (this.$ && this.contOn) this.$.contY.focus(); } catch (e) {} }, 60);
    },
    cont(yes) {
      if (!this.contOn || !this.$) return; this.contOn = false; this.$.cont.classList.remove('on');
      if (yes) { this.skyResume = true; this.go(this.save.cp); } else { ls.del(KEY_CP); this.setSave(this.fresh()); this.go('land'); }
    },

    /* ======================================================================= per frame */
    pre() {
      if (!this.active || !this.H || this.H.paused) return;
      const P = Input.pressed;
      if (this.contOn) { if (P.has('Enter') || P.has('Space')) { P.delete('Enter'); P.delete('Space'); this.cont(true); } return; }
      if (this.failing && this.failGo) {
        // (g5) the offers on a flight's fail card: Tab / arrows move between the buttons, Enter / Space press the one in focus (else retry)
        const bs = this.$ ? [this.$.failB, ...this.$.failO.querySelectorAll('button')] : [], f = bs.indexOf(document.activeElement);
        if (bs.length > 1 && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].some(k => P.has(k))) { for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) P.delete(k); try { bs[(Math.max(0, f) + 1) % bs.length].focus(); } catch (e) {} }
        if (P.has('Enter') || P.has('Space')) { P.delete('Enter'); P.delete('Space'); if (f > 0) bs[f].dispatchEvent(new Event('pointerdown')); else this.failGo(); } return; }
      if (this.skipFn && !this.cur && (P.has('Enter') || P.has('Space') || this._skipReq)) { this._skipReq = false; P.delete('Enter'); P.delete('Space'); const f = this.skipFn; this.skipFn = null; f(); }
      this._skipReq = false;
      if (this.$) this.$.skip.hidden = !(this.skipFn && !this.cur);
    },
    tick(dt) {
      if (!this.active) return;
      const H = this.H, rdt = H && H.timeScale > 0.05 ? dt / H.timeScale : dt; this._dt = rdt;
      this.clockT += rdt; this.playT += rdt;
      if (this.save && this.step !== 'results' && !this.contOn) this.save.t = this.baseT + this.playT; else this.baseT = (this.save ? this.save.t || 0 : 0) - this.playT;
      if (this.playT - (this.persistT || 0) >= 15) this.persist();
      if (this.jobs.length) {
        const due = this.jobs.filter(j => j.t <= this.clockT); if (due.length) { this.jobs = this.jobs.filter(j => j.t > this.clockT); for (const j of due) if (j.run === this.run) { try { j.fn(); } catch (e) { console.error(e); } } }
      }
      // the step ids inside a module
      if (this.step === 'deal' && window.HYard && HYard.active && ['fight', 'boss', 'crate', 'exit', 'done'].indexOf(HYard.phase) >= 0) this.setStep('yardFight');
      if (this.step === 'takeoff' && window.HSky4 && HSky4.active && HSky4.phase === 'dogfight') this.setStep('dogfight');
      // the sky watchdog: 20 s, real time or the frame's own (unscaled) time, whichever runs faster; a frame's real share is capped
      // at 0.25 s and nothing counts while the game is paused (no tick), so a hidden tab or the pause menu does not set it off
      const sk = this.sky, now = performance.now(), real = this._rt ? Math.min(0.25, Math.max(0, (now - this._rt) / 1000)) : 0; this._rt = now;
      if (sk) {
        if (sk.run !== this.run) this.sky = null;
        else if (window.HSky4 && HSky4.active && HSky4.phase === 'loading') { sk.wait += Math.max(real, rdt); if (sk.wait >= 20) sk.skip('still loading after 20 s'); }
        else sk.wait = 0;
      }
      if (this.T.bot || this.T.fast) this.syncT();
    },

    /* ======================================================================= quality / modules */
    setQuality(q) {
      const set = M => { if (M && M.setQuality) { try { M.setQuality(q); } catch (e) { console.error(e); } } };
      set(window.HLAKit);
      if (window.HGun && HGun.active) set(HGun);
      set(window.HLA);
      for (const k of ['HRide', 'HYard', 'HTower', 'HOrchid', 'HGarage', 'HSky4', 'HFly']) { const M = window[k]; if (M && M.active) set(M); }
    },
    closeMods() {
      for (const k of ['HSky4', 'HRide', 'HYard', 'HTower', 'HOrchid', 'HGarage']) { const M = window[k]; if (M && M.active && M.close) { try { M.close(k === 'HRide' ? undefined : { black: true }); } catch (e) { console.error(e); } } }
      if (window.HFly && HFly.active && HFly.close) { try { HFly.close(); } catch (e) { console.error(e); } }
      if (window.HGun && HGun.active && HGun.close) { try { HGun.close(); } catch (e) { console.error(e); } }
      this.cur = null;
    },

    /* ======================================================================= test hooks */
    goto(cp) { if (!this.active) return; const c = CPS.indexOf(cp) >= 0 ? cp : STEP_CP[cp]; if (!c) return; this.contOn = false; if (this.$) this.$.cont.classList.remove('on'); this.go(c); },
    win() { if (this.contOn) { this.cont(true); return; } if (this.failing && this.failGo) { this.failGo(); return; } const M = this.cur && this.cur.M; if (M && M.win) { try { M.win(); } catch (e) { console.error(e); } return; } if (this.skipFn) { const f = this.skipFn; this.skipFn = null; f(); } },
    lose(kind) { const M = this.cur && this.cur.M; if (M && M.lose) { try { M.lose(kind); } catch (e) { console.error(e); } } },
    debug() { return { active: this.active, step: this.step, cp: this.cp, mod: this.cur && this.cur.name, failing: !!this.failing, cont: !!this.contOn, skip: !!this.skipFn, playT: Math.round(this.playT * 10) / 10, jobs: this.jobs.length, save: this.save, state: this.H && this.H.state, interior: this.H && this.H.interior === this.hold ? 'hold' : this.H && this.H.interior === this.mapI ? 'map' : this.H && this.H.interior ? 'module' : null }; },

    /* ======================================================================= HMission hooks */
    update() {},
    blips() { return []; },
    safeZone() { return true; },
    onEnterCar() {}, onExitCar() {},
    fail() { const H = this.H; if (H && H.player) H.player.hp = 100; },
    pauseStats() {
      const s = this.save || this.fresh(), st = s.stats, k = st.kills, cp = this.cp || 'land';
      const rows = [[t('c4_p_step'), this.stepName(cp)], [t('c4_p_clock'), this.ltr(CLOCK[cp])], [t('s_time'), this.ltr(this.clock(s.t || this.playT))],
        [t('c4_p_down'), this.ltr(String(k.jackal + k.cobra + k.gardener))], [t('c4_p_retries'), this.ltr(String(st.retries))]];
      return rows.map(r => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('') + (window.HFly && HFly.active && HFly.pauseHTML ? HFly.pauseHTML() : '');   // (g5) the flight level + the gunner seat
    },

    /* ======================================================================= UI: cards, letterbox, skip, fail, continue, results */
    // the HUD a quit session may have left (a module's objective panel, help line, prompt, banner, toasts)
    clearHud() { try { if (HHud.setObjective) HHud.setObjective('', []); HHud.help(''); HHud.prompt(); if (HHud.hideBanner) HHud.hideBanner(); const ts = HHud.$ && HHud.$.toasts; if (ts) ts.textContent = ''; } catch (e) {} },
    cine(on) { if (HHud.el) HHud.el.classList.toggle('c4-cine', !!on); if (this.$) this.$.root.classList.toggle('cine', !!on); },
    card(cp, sec) {
      const $ = this.$; if (!$) return; const run = this.run;
      $.cardC.textContent = CLOCK[cp]; $.cardN.textContent = this.stepName(cp); $.cardL.textContent = t('c4_la');
      $.card.classList.add('on');
      this.at(this.k(sec || 4), () => { if (this.$ && run === this.run) this.$.card.classList.remove('on'); });
    },
    title(on) { const $ = this.$; if (!$) return; $.titleS.textContent = t('c4_titleSub') + ' · ' + CLOCK.land; $.titleT.textContent = t('c4_title'); $.title.classList.toggle('on', !!on); },
    hideAll() { const $ = this.$; if (!$) return; for (const k of ['card', 'title', 'hold', 'fail', 'fin']) $[k].classList.remove('on'); },
    CSS: `
    #c4-ui { position:absolute; inset:0; pointer-events:none; z-index:8; font-family:var(--body, system-ui); color:#fff; }
    #c4-ui .c4-lb { position:absolute; left:0; right:0; height:7.5vh; background:#000; transform:scaleY(0); transition:transform .5s cubic-bezier(.3,.7,.2,1); }
    #c4-ui .c4-lb.t { top:0; transform-origin:top; } #c4-ui .c4-lb.b { bottom:0; transform-origin:bottom; }
    #c4-ui.cine .c4-lb { transform:scaleY(1); }
    #hhud.c4-cine > .hh-obj, #hhud.c4-cine > .hh-tr, #hhud.c4-cine > .hh-speed, #hhud.c4-cine > .hh-help, #hhud.c4-cine > .hh-prompt, #hhud.c4-cine > .hh-bl, #hhud.c4-cine > .hh-tl, #hhud.c4-cine > .hh-toasts { opacity:0 !important; transition:opacity .3s; }
    #hhud.c4-on .hh-money { display:none; }
    #c4-ui .c4-card { position:absolute; left:6%; bottom:20%; opacity:0; transform:translateY(10px); transition:opacity .6s, transform .6s; text-shadow:0 2px 14px rgba(0,0,0,.8); }
    [dir="rtl"] #c4-ui .c4-card { left:auto; right:6%; text-align:right; }
    #c4-ui .c4-card.on { opacity:1; transform:none; }
    #c4-ui .c4-card b { display:block; font:400 clamp(40px, 8vh, 76px)/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:4px; color:#ffc94a; }
    #c4-ui .c4-card strong { display:block; font:400 clamp(26px, 5.4vh, 48px)/1.1 'Secular One','Bebas Neue',sans-serif; margin-top:2px; }
    #c4-ui .c4-card span { display:block; font:700 clamp(11px, 2vh, 15px)/1 var(--body, system-ui); letter-spacing:5px; text-transform:uppercase; opacity:.75; margin-top:8px; }
    #c4-ui .c4-title { position:absolute; left:0; right:0; top:34%; text-align:center; opacity:0; transition:opacity 1.2s, letter-spacing 6s ease-out; letter-spacing:6px; }
    #c4-ui .c4-title.on { opacity:1; letter-spacing:14px; }
    #c4-ui .c4-title b { display:block; font:400 clamp(56px, 15vh, 150px)/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:inherit; background:linear-gradient(180deg,#fff6dc,#ffb35c 60%,#ff6a3d); -webkit-background-clip:text; background-clip:text; color:transparent; filter:drop-shadow(0 4px 18px rgba(0,0,0,.55)); }
    #c4-ui .c4-title span { display:block; font:700 clamp(12px, 2.4vh, 18px)/1 var(--body, system-ui); letter-spacing:6px; opacity:.85; margin-top:6px; text-shadow:0 2px 8px #000; }
    #c4-ui .c4-hold, #c4-ui .c4-fail, #c4-ui .c4-cont { position:absolute; left:50%; top:50%; width:min(620px, 86vw); transform:translate(-50%, -46%); opacity:0; transition:opacity .4s, transform .4s; padding:20px 26px 22px; border-radius:16px;
      background:linear-gradient(180deg, rgba(20,14,26,.86), rgba(10,8,14,.92)); border:1px solid rgba(255,201,74,.35); box-shadow:0 12px 48px rgba(0,0,0,.6); text-align:center; }
    #c4-ui .c4-hold.on, #c4-ui .c4-fail.on, #c4-ui .c4-cont.on { opacity:1; transform:translate(-50%, -50%); }
    #c4-ui .c4-cont.on { pointer-events:auto; } #c4-ui .c4-fail.on { pointer-events:auto; }
    #c4-ui .c4-hold small, #c4-ui .c4-cont small { display:block; font:700 13px/1 var(--body, system-ui); letter-spacing:5px; color:#ffc94a; text-transform:uppercase; }
    #c4-ui .c4-hold b, #c4-ui .c4-fail b, #c4-ui .c4-cont b { display:block; font:400 clamp(30px, 7vh, 54px)/1.1 'Secular One','Bebas Neue',sans-serif; margin:8px 0 6px; }
    #c4-ui .c4-hold p, #c4-ui .c4-fail p, #c4-ui .c4-cont p { margin:0 0 12px; font:500 clamp(14px, 2.6vh, 18px)/1.45 var(--body, system-ui); opacity:.9; }
    #c4-ui .c4-bar { height:4px; border-radius:2px; background:rgba(255,255,255,.14); overflow:hidden; }
    #c4-ui .c4-bar i { display:block; height:100%; background:#ffc94a; transform:scaleX(0); transform-origin:left; }
    [dir="rtl"] #c4-ui .c4-bar i { transform-origin:right; }
    #c4-ui .c4-fail { border-color:rgba(255,80,80,.55); } #c4-ui .c4-fail b { color:#ff6b5c; } #c4-ui .c4-fail .c4-bar i { background:#ff6b5c; }
    #c4-ui button { pointer-events:auto; font:800 16px/1 var(--body, system-ui); color:#fff; border-radius:999px; border:1px solid rgba(255,255,255,.4); background:rgba(10,6,14,.6); cursor:pointer; padding:11px 22px; margin:6px 6px 0; }
    #c4-ui .c4-fail:not(.on) button, #c4-ui .c4-cont:not(.on) button { pointer-events:none; }   /* a hidden panel's buttons must not catch taps meant for what is on top (the first-flight card) */
    #c4-ui button.y { background:#ffc94a; color:#1a1208; border-color:#ffc94a; }
    #c4-ui .c4-fail button { margin-top:14px; }
    #c4-ui .c4-offers { display:inline; } #c4-ui .c4-offers button { font-size:15px; }
    #stage.compact #c4-ui .c4-fail { width:600px; transform:translate(-50%, -46%) scale(var(--u,1)); } #stage.compact #c4-ui .c4-fail.on { transform:translate(-50%, -50%) scale(var(--u,1)); } #stage.compact #c4-ui .c4-fail p { font-size:17px; }   /* (g5) the phone: readable tip line and offers */
    #c4-ui .c4-skip { position:absolute; right:24px; bottom:calc(7.5vh + 10px); padding:9px 18px; margin:0; }
    [dir="rtl"] #c4-ui .c4-skip { right:auto; left:24px; }
    #hhud.touch ~ #c4-ui .c4-skip, #c4-ui.touch .c4-skip { padding:13px 26px; font-size:19px; }
    /* (g10) phones: touch targets of at least 48 screen px (--px: stage px per screen px; the fail / continue cards are scaled by --u) at least 10 px apart */
    #stage.compact #c4-ui .c4-skip { min-height:calc(48px * var(--px)); min-width:calc(48px * var(--px)); padding:0 calc(16px * var(--px)); font-size:calc(15px * var(--px)); }
    #stage.compact #c4-ui .c4-cont { width:600px; transform:translate(-50%, -46%) scale(var(--u,1)); } #stage.compact #c4-ui .c4-cont.on { transform:translate(-50%, -50%) scale(var(--u,1)); }
    #stage.compact #c4-ui .c4-fail button, #stage.compact #c4-ui .c4-cont button { min-height:calc(48px * var(--px) / var(--u,1)); min-width:calc(48px * var(--px) / var(--u,1)); margin:calc(5px * var(--px) / var(--u,1)); padding-top:0; padding-bottom:0; }
    #stage.compact #c4-ui .c4-fail button { margin-top:12px; }
    #stage.compact #hhud.c4-on .hh-pause { width:calc(48px * var(--px) / var(--u,1)); height:calc(48px * var(--px) / var(--u,1)); }
    #c4-ui .c4-fin { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:#000; opacity:0; transition:opacity 1s; }
    #c4-ui .c4-fin.on { opacity:1; }
    #c4-ui .c4-fin b { font:400 clamp(44px, 11vh, 110px)/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:10px; color:#ffe2b8; text-shadow:0 0 40px rgba(255,170,60,.55); }
    #hresults.c4-res { -webkit-backdrop-filter:none; backdrop-filter:none; background:transparent; }
    #hresults.c4-res .c4-bg { position:absolute; inset:0; background:radial-gradient(ellipse at 50% 40%, rgba(10,6,16,.35), rgba(6,4,10,.88) 75%); }
    #hresults.c4-res .panel { position:relative; width:920px; max-width:95%; max-height:94vh; overflow:auto; padding:18px 28px 20px; border-color:rgba(255,201,74,.5); box-shadow:0 0 70px rgba(255,150,60,.22), inset 0 0 40px rgba(255,200,120,.05);
      background:linear-gradient(180deg, rgba(34,18,12,.88), rgba(14,9,20,.92)); }
    #hresults.c4-res .c4-pass { display:block; font:400 24px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:5px; color:#ffc94a; }
    #hresults.c4-res h2.c4-rt { font-family:'Bebas Neue','Secular One',sans-serif; letter-spacing:6px; font-size:64px; font-weight:400; margin:0; color:#fff; text-shadow:0 0 34px rgba(255,150,60,.75), 0 4px 0 rgba(0,0,0,.6); }
    [dir="rtl"] #hresults.c4-res .c4-pass, [dir="rtl"] #hresults.c4-res h2.c4-rt { letter-spacing:1px; font-family:'Secular One','Bebas Neue',sans-serif; }
    #hresults.c4-res p { margin:0 0 8px; }
    #hresults.c4-res .c4-crew { display:flex; gap:10px; justify-content:center; margin:6px 0 10px; }
    #hresults.c4-res .c4-crew i { width:48px; height:48px; border-radius:50%; border:2px solid var(--ac); background-color:#111; background-repeat:no-repeat; box-shadow:0 0 12px var(--ac); }
    #hresults.c4-res .statlist { margin:4px 0 10px; font-size:16px; }
    #hresults.c4-res .statlist .c4-wide { grid-column:1 / -1; }
    #hresults.c4-res .statlist .c4-take b { color:#7dffb0; font-size:22px; letter-spacing:1px; }
    #hresults.c4-res .statlist .c4-score b { color:#ffc94a; font-size:20px; } #hresults.c4-res .statlist .c4-score em { font-style:normal; font-size:13px; color:#7dffb0; margin-inline-start:8px; }
    #hresults.c4-res .m-gold { color:#ffd23f; } #hresults.c4-res .m-silver { color:#d8dde6; } #hresults.c4-res .m-bronze { color:#e0a06a; }
    #hresults.c4-res .c4-end { font-style:italic; color:#ffe2b8; margin:0 0 4px; }
    #hresults.c4-res .c4-next { font:400 20px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:3px; color:#ff9a5c; margin:0 0 12px; }
    #hresults.c4-res .btn { margin:0 6px; }
    @media (max-height: 500px) { #hresults.c4-res .panel { padding:10px 18px 12px; } #hresults.c4-res h2.c4-rt { font-size:40px; } #hresults.c4-res .c4-crew i { width:34px; height:34px; } #hresults.c4-res .statlist { font-size:13px; margin:2px 0 6px; } #hresults.c4-res .c4-crew { margin:2px 0 4px; } }
    `,
    ui() {
      const H = this.H; if (!H || !H.stage) return;
      if (!document.getElementById('c4-style')) { const st = document.createElement('style'); st.id = 'c4-style'; st.textContent = this.CSS; document.head.appendChild(st); }
      const old = document.getElementById('c4-ui'); if (old) old.remove();
      const root = document.createElement('div'); root.id = 'c4-ui'; if (typeof Input !== 'undefined' && Input.touchMode) root.classList.add('touch');
      root.innerHTML = `<div class="c4-lb t"></div><div class="c4-lb b"></div>
        <div class="c4-card"><b></b><strong></strong><span></span></div>
        <div class="c4-title"><b></b><span></span></div>
        <div class="c4-hold"><small></small><b></b><p></p><div class="c4-bar"><i></i></div></div>
        <div class="c4-fail"><b></b><p></p><div class="c4-bar"><i></i></div><button type="button" class="y" data-a="retry"></button><span class="c4-offers"></span></div>
        <div class="c4-cont"><small></small><b></b><p></p><button type="button" class="y" data-a="yes"></button><button type="button" data-a="no"></button></div>
        <div class="c4-fin"><b></b></div>
        <button class="c4-skip" type="button" hidden></button>`;
      H.stage.appendChild(root);
      const q = s => root.querySelector(s);
      this.$ = { root, card: q('.c4-card'), cardC: q('.c4-card b'), cardN: q('.c4-card strong'), cardL: q('.c4-card span'), title: q('.c4-title'), titleT: q('.c4-title b'), titleS: q('.c4-title span'),
        hold: q('.c4-hold'), holdK: q('.c4-hold small'), holdN: q('.c4-hold b'), holdT: q('.c4-hold p'), holdBar: q('.c4-hold .c4-bar i'),
        fail: q('.c4-fail'), failT: q('.c4-fail b'), failS: q('.c4-fail p'), failBar: q('.c4-fail .c4-bar i'), failB: q('.c4-fail [data-a=retry]'), failO: q('.c4-fail .c4-offers'),
        cont: q('.c4-cont'), contK: q('.c4-cont small'), contQ: q('.c4-cont b'), contS: q('.c4-cont p'), contY: q('.c4-cont [data-a=yes]'), contN: q('.c4-cont [data-a=no]'),
        fin: q('.c4-fin'), finT: q('.c4-fin b'), skip: q('.c4-skip') };
      const $ = this.$;
      $.skip.textContent = t('skip'); $.failB.textContent = t('c4_retry'); $.contK.textContent = t('c4_title'); $.contQ.textContent = t('c4_contQ'); $.contY.textContent = t('c4_cont'); $.contN.textContent = t('c4_restart'); $.finT.textContent = t('c4_fin');
      const stop = e => { e.stopPropagation(); e.preventDefault(); };
      $.skip.addEventListener('pointerdown', e => { stop(e); this._skipReq = true; });
      $.failB.addEventListener('pointerdown', e => { stop(e); if (this.failGo) this.failGo(); }); $.failB.addEventListener('click', e => { stop(e); if (this.failGo) this.failGo(); });
      $.contY.addEventListener('click', e => { stop(e); this.cont(true); });
      $.contN.addEventListener('click', e => { stop(e); this.cont(false); });
    },
  };
  window.HCrewStory4 = HCrewStory4;
})();
