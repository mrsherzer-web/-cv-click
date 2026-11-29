/* Chapter 4 "THE BATTLE OF KATZIR" (הקרב על קציר) — the director (HMultiStory): the whole chapter from the title card to
   the results screen. Ido Hayedna walks up the Katzir road (MRoad), falls between universes (MTunnel), lands on the hill
   above Katzir in the middle of an invasion, meets TITAN (himself, armoured) and, gadget by gadget and wave by wave, saves
   the village with every other Ido. Built on the chapter-4 modules: MCore (kernel), MKatzir (world), MFX (effects),
   MHero + MHud (hero, HUD), MSwarm (enemies), MAllies (Titan and the other Idos), MRoad, MTunnel.

   Contract (HMission dispatches to it while HMission.story === 'multi'):
     begin(H, free)  update(dt)  blips()  safeZone()  fail(kind)  pauseStats()  stop()
   Lab: Heist.start({ story: 'multi', lab: true }) (or ?lab in the URL) opens the old module lab: the battle scene with
   every gadget and no waves (HMultiStory.wave(n) spawns n scouts, HMultiStory.ctx is the kernel context).

   The chapter (this.step):
     cut 'walk' (0–2 s of assets/multi.mp4) -> road (MRoad: the walk, the glitches, the portal) -> cut 'fall' (2–12.9 s)
     -> tunnel (MTunnel.open) -> the battle is built -> cut 'land' (12.9–23.25 s: dissolve, landing, the saucers, Titan)
     -> the battle beats (this.BEATS):
        wake      Titan: "Catch." -> the pulse glove
        pulse     lesson: three scouts                                                     [checkpoint]
        boots     lesson: jet jump + hover
        w1        wave 1 scouts                                                            [checkpoint]
        shield    lesson: block / reflect                                                  [checkpoint]
        w2        wave 2 the landing: walkers on the houses, the Katzir bar                 [checkpoint]
        missiles  lesson: paint and launch                                                 [checkpoint]
        w3        wave 3 bombers + mix                                                     [checkpoint]
        beam      lesson: the mega beam on a line of walkers                               [checkpoint]
        w4        wave 4 the Overseer                                                      [checkpoint]
        boss      the mothership: pods; its doom beam -> Titan takes it for Ido and goes down; the tokens -> every Ido
                  arrives (allies.assemble) -> cut 'team' (23.29–25.33 s)                  [checkpoint]
        boss2     with everybody: the remaining pods                                       [checkpoint]
        finale    the core opens; everybody pours energy into Ido's mega beam; the core blows, wrecks rain
     -> victory -> outro (the line-up on the hill, goodbyes through portals, Titan leaves him the glove) -> home (back on
     the road at sunset, our universe) -> results (score, time, saucers, Katzir saved %, rank; kotc_multi_*).
   Fail: hero down -> Titan revives him where he fell (the village pays for the lost seconds). Katzir falls (its bar
   empties) -> retry the beat from its checkpoint. Every deferred callback runs on this module's own clock (real seconds,
   frozen while paused or in a cut) and carries the run token: a fail, a retry, a skip, a quit drops everything pending. */
(function () {
  if (typeof I18N === 'undefined') return;
  const L = s => '⁦' + s + '⁩'; // keeps Latin keys in one piece inside Hebrew text
  Object.assign(I18N.he, {
    mx_sub: 'פרק 4 · עידו הידנה',
    mx_tip: 'טיפ: הרימו את המגן בדיוק כשהיריה פוגעת, והיא עפה בחזרה אל מי שירה. פי שלוש.',
    mx_tipT: 'טיפ: על המסך הכפפה יורה לבד כשהאגודל הימני מכוון על אויב.',
    mx_o_pulse: 'הפילו את הסיירים', mx_o_pulseS: 'החזיקו את הכפתור השמאלי כדי לירות', mx_o_pulseT: 'כוונו עם האגודל הימני: הכפפה יורה לבד',
    mx_o_boots: 'זנקו עם מגפי הסילון', mx_o_bootsS: 'רווח באוויר: זינוק · החזיקו רווח: ריחוף', mx_o_bootsT: 'כפתור הקפיצה פעמיים, והחזיקו לריחוף',
    mx_o_shield: 'חסמו יריות עם המגן', mx_o_shieldS: 'קליק ימני או ' + L('Q') + '. תזמון מושלם מחזיר את היריה', mx_o_shieldT: 'כפתור המגן. תזמון מושלם מחזיר את היריה',
    mx_o_parry: 'החזירו יריה', mx_o_parryS: 'הרימו את המגן ממש לפני שהיריה פוגעת', mx_o_parryT: 'לחצו על המגן ממש לפני שהיריה פוגעת',
    mx_l_s5: 'יפה. עכשיו תרים אותו ממש לפני שזה פוגע. לא קודם.',
    mx_l_p4S: 'תכוון אליהם ותחזיק את הכפתור השמאלי. הם לא יורידו את עצמם.', mx_l_p4T: 'תכוון אליהם ותחזיק את כפתור הירי. הם לא יורידו את עצמם.', mx_l_p5: 'טוב, את אלה אני לקחתי. את הבאים אתה מוריד.', mx_r_battle: 'קרב',
    mx_o_msl: 'סמנו מטרות ושגרו טילים', mx_o_mslS: 'החזיקו ' + L('E') + ' לסימון (עד 6), שחררו לשיגור', mx_o_mslT: 'החזיקו את כפתור הטילים לסימון, שחררו לשיגור',
    mx_o_beam: 'ירו במגה־קרן', mx_o_beamS: L('R') + ' כשהיא טעונה. היא שורפת כל מה שבקו', mx_o_beamT: 'הכפתור הסגול כשהוא טעון. היא שורפת כל מה שבקו',
    mx_o_w1: 'הדפו את הסיירים', mx_o_w2: 'עצרו את ההולכים לפני שהם מגיעים לבתים', mx_o_w3: 'הפילו את המפציצים',
    mx_o_w3S: 'צאו מהעיגולים האדומים', mx_o_w4: 'הפילו את המשגיח', mx_o_w4S: 'ירו בעין כשהיא נפתחת',
    mx_o_boss: 'הורידו את התותחים של ספינת האם', mx_o_bossS: 'כל תותח שנופל מאט את הקרן על הכפר', mx_o_pods: 'תותחים שנשארו: {n}',
    mx_o_final: 'הקרן של כל העידואים', mx_o_finalS: 'לחצו ' + L('R'), mx_o_finalT: 'געו בכפתור הסגול',
    mx_o_home: 'לכו הביתה', mx_o_townS: 'הפס של קציר למעלה: אם הוא מתרוקן, הכפר נופל',
    mx_wn1: 'סיור', mx_wn2: 'נחיתה', mx_wn3: 'מפציצים', mx_wn4: 'המשגיח', mx_wn5: 'ספינת האם', mx_train: 'אימון',
    mx_lost: 'קציר נפלה', mx_lostSub: 'עוד פעם את הגל הזה', mx_saved: 'קציר ניצלה!', mx_savedSub: 'הנחיל נסוג. השמיים נקיים.',
    mx_cleared: 'הגל נהדף', mx_home: 'קציר · היקום שלנו', mx_homeSub: 'שקיעה. שקט. חשוד.', mx_skip: 'דלגו',
    mx_resTitle: 'קציר ניצלה', mx_resText: 'כל העידואים חזרו הביתה. חוץ מאחד, שעדיין לא מבין מה קרה.',
    mx_r_score: 'ניקוד', mx_r_saucers: 'אויבים שהופלו', mx_r_town: 'קציר ניצלה', mx_r_tokens: 'אסימונים מהנפילה', mx_r_parry: 'החזרות מגן',
    mx_r_downs: 'נפילות', mx_r_rank: 'דרגה', mx_r_best: 'שיא', mx_r_new: 'שיא חדש!', mx_r_retries: 'ניסיונות חוזרים',
    mx_rk_S: 'סופר־עידו', mx_rk_A: 'המגן של קציר', mx_rk_B: 'עידו טוב', mx_rk_C: 'עדיין עידו',
    mx_again: 'שחקו שוב', mx_menu: 'לתפריט', mx_ps_wave: 'גל', mx_ps_saucers: 'הופלו', mx_ps_town: 'קציר', mx_ps_score: 'ניקוד', mx_ps_road: 'בדרך לגבעה', mx_ps_fall: 'נופלים בין היקומים',
    // the battle, in-engine (named subtitles)
    mx_l_w1: 'אין זמן להסברים. קציר נופלת.', mx_l_w2: 'קציר? הקציר שלי? עם הכיכר והזית?', mx_l_w3: 'אותה קציר, יקום אחר. תתפוס!',
    mx_l_p1: 'כפפת פולס. מכוונים ויורים. כמו במשחקים שאמא אמרה שהם בזבוז זמן.', mx_l_p2: 'וואו. אני… טוב בזה?', mx_l_p3: 'אתה אני. ברור שאתה טוב בזה.',
    mx_l_b1: 'מגפי סילון. עוד קפיצה באוויר, ותחזיק כדי לרחף.', mx_l_b2: 'אני עף! אמא! אני עף!', mx_l_b3: 'אתה מרחף. לעוף זה קורס מתקדם.',
    mx_l_1a: 'הנה הם באים. תשאיר לי כמה.', mx_l_1b: 'כמה זה כמה?', mx_l_1c: 'גל ראשון בכיס. תנשום.',
    mx_l_s1: 'מגן אנרגיה. תרים אותו בדיוק כשהיריה מגיעה, והיא חוזרת לשולח.', mx_l_s2: 'החזרתי לו! ראית?!', mx_l_s3: 'ראיתי. אל תתרגל.', mx_l_s4: 'מספיק להתגונן. הם נוחתים!',
    mx_l_2a: 'הם נוחתים ליד הבתים! הפס של קציר למעלה: אם הוא מתרוקן, הפסדנו את הכפר.', mx_l_2b: 'זה הבית של הגננת שלי!', mx_l_2c: 'ההולכים התקפלו. כמו כיסא פלסטיק בחתונה.',
    mx_l_m1: 'טילי נחיל. מסמנים עד שש מטרות, משחררים, והם עושים את השאר.', mx_l_m2: 'שש בבת אחת! איפה היית כל החיים שלי?', mx_l_m3: 'ביקום אחר. שאלה הבאה.',
    mx_l_3a: 'מפציצים! עיגול אדום על הקרקע: לצאת ממנו. ולהפיל אותם לפני שהם יורים.', mx_l_3b: 'אני צריך לשתות משהו.', mx_l_3c: 'אחרי. זה תמיד אחרי.',
    mx_l_r1: 'המגה־קרן טעונה. תכוון לשורה של הולכים ותן בראש.', mx_l_r2: '…אוקיי, זה היה קצת מוגזם.', mx_l_r3: 'אין דבר כזה מוגזם. כל הפלה טוענת אותה מחדש.',
    mx_l_4a: 'המשגיח. הלוחות שלו חוסמים יריות. כשהעין למטה נפתחת, תירה בעין!', mx_l_4b: 'הוא קורא לחברים!', mx_l_4c: 'יפה. עכשיו תסתכל למעלה.', mx_l_4d: 'למה תמיד צריך להסתכל למעלה?',
    mx_l_5a: 'ספינת האם. שישה תותחים מתחת לבטן. מורידים אותם אחד־אחד.', mx_l_5b: 'היא טוענת קרן על הכפר! כל תותח שנופל מאט אותה!',
    mx_l_f1: 'עידו! זוז!!!', mx_l_f2: 'טיטאן!!', mx_l_f3: 'אני בסדר. …אני לא בסדר.', mx_l_f4: 'האסימונים מהנפילה. תזרוק אותם לשמיים.',
    mx_l_f5: 'אלה? חשבתי שזה מגנטים למקרר.', mx_l_f6: 'לא תפסת אף אחד? …טוב שאני תמיד סוחב ספייר.',
    mx_l_t1: 'אוקיי. עכשיו אני בסדר. כולם, לתותחים!', mx_l_t2: 'זה הכי הרבה עידו שהיה אי פעם במקום אחד.',
    mx_l_x1: 'הליבה חשופה! כל העידואים: תנו לעידו את כל הכוח!', mx_l_x2: 'אוקיי. אוקיי. בואו נעשה את זה.', mx_l_x3: '…עשינו את זה.', mx_l_x4: 'אתה עשית את זה. אנחנו רק החזקנו לך את הקרן.',
    mx_l_o1: 'תשמור את הכפפה. אף פעם לא יודעים מתי קציר תצטרך אותך.', mx_l_o2: 'ואם אני אצטרך אותך?', mx_l_o3: 'אתה תמיד צריך אותי. אני אתה.',
    mx_l_h1: '…זה היה אמיתי?', mx_l_h2: 'כן. זה היה אמיתי.', mx_l_h3: 'אמא בחיים לא תאמין לי.',
    mx_j_king: 'מי העז לפלוש לממלכה שלי? …רגע, זאת לא הממלכה שלי. לא משנה, לקחתי.', mx_j_striker: 'מישהו הזמין צלחות? אני בועט אותן מהאוויר.',
    mx_j_captain: 'הגעתי! סליחה על האיחור, היה פקק בין היקומים.', mx_j_blaze: 'חם פה, או שזה רק אני? …זה אני.',
    mx_j_astro: 'כוח המשיכה פה מבאס. בואו נתקן את זה.', mx_j_giant: 'מישהו צריך הרמה?', mx_j_ceo: 'אל דאגה, יש ביטוח. אני מתקשר לסוכן.',
    mx_g_king: 'ממלכה נחמדה. קצת קטנה.', mx_g_striker: 'ניצחנו בחוץ. שלוש־אפס.', mx_g_blaze: 'סליחה על הדשא.', mx_g_ceo: 'שלחתי לכולכם זימון לישיבת סיכום.',
    mx_b_d1: 'קום, עידו! אני בדרך!', mx_b_d2: 'נפלת? גם אני נופל. קום.', mx_b_d3: 'אני מחייה אותך. אל תלך לאור.',
    mx_b_h1: 'איבדנו בית! תשמור על השאר!', mx_b_h2: 'עוד בית נפל! לכפר!', mx_b_cell: 'קח תא. תודה אחר כך.', mx_b_last: 'אני על האחרון.',
    mx_b_retry: 'עוד פעם, מההתחלה של הגל. הפעם בלי לשבור בתים.', mx_b_doom: 'הקרן נורתה על הכפר!',
    mx_c_bomber: 'מפציץ בדרך! תפיל אותו לפני שהוא מסמן!', mx_c_walker: 'הולכים נוחתים ליד הבתים!', mx_c_scout: 'סיירים עולים מהכפר!', mx_c_elite: 'המשגיח פותח את העין!',
  });
  Object.assign(I18N.en, {
    mx_sub: 'CHAPTER 4 · IDO HAYEDNA',
    mx_tip: 'Tip: raise the shield right as a shot lands and it flies back at the shooter. Triple damage.',
    mx_tipT: 'Tip: on touch the glove fires by itself while the right thumb aims at an enemy.',
    mx_o_pulse: 'Shoot down the scouts', mx_o_pulseS: 'Hold the left mouse button to fire', mx_o_pulseT: 'Aim with your right thumb: the glove fires by itself',
    mx_o_boots: 'Boost with the jet boots', mx_o_bootsS: 'Space in the air: boost · hold Space: hover', mx_o_bootsT: 'Jump button twice, hold it to hover',
    mx_o_shield: 'Block shots with the shield', mx_o_shieldS: 'Right click or Q. Perfect timing sends the shot back', mx_o_shieldT: 'Shield button. Perfect timing sends the shot back',
    mx_o_parry: 'Send a shot back', mx_o_parryS: 'Raise the shield right before the shot lands', mx_o_parryT: 'Tap the shield right before the shot lands',
    mx_l_s5: 'Good. Now raise it right before it hits. Not earlier.',
    mx_l_p4S: "Point at them and hold the left button. They won't shoot themselves down.", mx_l_p4T: "Point at them and hold the fire button. They won't shoot themselves down.", mx_l_p5: 'Fine, I took those. The next ones are yours.', mx_r_battle: 'Battle',
    mx_o_msl: 'Paint targets and launch missiles', mx_o_mslS: 'Hold E to paint (up to 6), let go to launch', mx_o_mslT: 'Hold the missile button to paint, let go to launch',
    mx_o_beam: 'Fire the mega beam', mx_o_beamS: 'R when it is charged. It burns everything in the line', mx_o_beamT: 'The violet button when charged. It burns everything in the line',
    mx_o_w1: 'Push back the scouts', mx_o_w2: 'Stop the walkers before they reach the houses', mx_o_w3: 'Bring down the bombers',
    mx_o_w3S: 'Get out of the red circles', mx_o_w4: 'Bring down the Overseer', mx_o_w4S: 'Shoot the eye when it opens',
    mx_o_boss: "Destroy the mothership's cannon pods", mx_o_bossS: 'Every pod you drop slows the beam on the village', mx_o_pods: 'Pods left: {n}',
    mx_o_final: 'The beam of every Ido', mx_o_finalS: 'Press R', mx_o_finalT: 'Tap the violet button',
    mx_o_home: 'Walk home', mx_o_townS: "Katzir's bar is up top: if it empties, the village falls",
    mx_wn1: 'SCOUTS', mx_wn2: 'LANDING', mx_wn3: 'BOMBERS', mx_wn4: 'THE OVERSEER', mx_wn5: 'THE MOTHERSHIP', mx_train: 'TRAINING',
    mx_lost: 'KATZIR HAS FALLEN', mx_lostSub: 'This wave, one more time', mx_saved: 'KATZIR IS SAVED!', mx_savedSub: 'The Swarm is retreating. The sky is clear.',
    mx_cleared: 'WAVE CLEARED', mx_home: 'KATZIR · OUR UNIVERSE', mx_homeSub: 'Sunset. Quiet. Suspicious.', mx_skip: 'Skip',
    mx_resTitle: 'KATZIR IS SAVED', mx_resText: 'Every Ido went home. Except one, who still has no idea what just happened.',
    mx_r_score: 'Score', mx_r_saucers: 'Enemies down', mx_r_town: 'Katzir saved', mx_r_tokens: 'Tokens from the fall', mx_r_parry: 'Shield reflects',
    mx_r_downs: 'Times down', mx_r_rank: 'Rank', mx_r_best: 'Best', mx_r_new: 'NEW BEST!', mx_r_retries: 'Retries',
    mx_rk_S: 'SUPER-IDO', mx_rk_A: "KATZIR'S SHIELD", mx_rk_B: 'A GOOD IDO', mx_rk_C: 'STILL IDO',
    mx_again: 'Play again', mx_menu: 'Menu', mx_ps_wave: 'Wave', mx_ps_saucers: 'Down', mx_ps_town: 'Katzir', mx_ps_score: 'Score', mx_ps_road: 'On the way up the hill', mx_ps_fall: 'Falling between universes',
    mx_l_w1: 'No time to explain. Katzir is falling.', mx_l_w2: 'Katzir? MY Katzir? With the roundabout and the olive tree?', mx_l_w3: 'Same Katzir, different universe. Catch!',
    mx_l_p1: 'Pulse glove. Aim and shoot. Like the games Mom said were a waste of time.', mx_l_p2: 'Whoa. Am I… good at this?', mx_l_p3: "You're me. Of course you're good at this.",
    mx_l_b1: 'Jet boots. Jump again in the air, and hold it to hover.', mx_l_b2: "I'm flying! Mom! I'm FLYING!", mx_l_b3: "You're hovering. Flying is an advanced course.",
    mx_l_1a: 'Here they come. Leave some for me.', mx_l_1b: "How many is 'some'?", mx_l_1c: 'First wave down. Breathe.',
    mx_l_s1: 'Energy shield. Raise it right as the shot arrives and it goes back to sender.', mx_l_s2: 'I sent it back! Did you see that?!', mx_l_s3: "I saw. Don't get used to it.", mx_l_s4: "Enough defending. They're landing!",
    mx_l_2a: "They're landing by the houses! Katzir's bar is up top: if it empties, we lose the village.", mx_l_2b: "That's my kindergarten teacher's house!", mx_l_2c: 'The walkers folded. Like plastic chairs at a wedding.',
    mx_l_m1: 'Swarm missiles. Paint up to six targets, let go, and they do the rest.', mx_l_m2: 'Six at once! Where have you been all my life?', mx_l_m3: 'Another universe. Next question.',
    mx_l_3a: 'Bombers! Red circle on the ground: get out of it. And drop them before they fire.', mx_l_3b: 'I need a drink.', mx_l_3c: "After. It's always after.",
    mx_l_r1: 'The mega beam is charged. Aim at a row of walkers and let it rip.', mx_l_r2: '…OK, that was a bit much.', mx_l_r3: 'No such thing. Every kill charges it back up.',
    mx_l_4a: 'The Overseer. Its plates block shots. When the eye underneath opens, shoot the eye!', mx_l_4b: "It's calling friends!", mx_l_4c: 'Nice. Now look up.', mx_l_4d: "Why is it always 'look up'?",
    mx_l_5a: 'The mothership. Six cannon pods under the belly. We take them down one by one.', mx_l_5b: "It's charging a beam at the village! Every pod we drop slows it down!",
    mx_l_f1: 'Ido! MOVE!!!', mx_l_f2: 'TITAN!!', mx_l_f3: "I'm fine. …I'm not fine.", mx_l_f4: 'The tokens from the fall. Throw them at the sky.',
    mx_l_f5: 'These? I thought they were fridge magnets.', mx_l_f6: "You didn't catch a single one? …Good thing I always carry spares.",
    mx_l_t1: "OK. NOW I'm fine. Everyone, the pods!", mx_l_t2: 'This is the most Ido ever gathered in one place.',
    mx_l_x1: 'The core is open! All Idos: give Ido everything you have!', mx_l_x2: "OK. OK. Let's do this.", mx_l_x3: '…We did it.', mx_l_x4: 'You did it. We just held the beam for you.',
    mx_l_o1: 'Keep the glove. You never know when Katzir will need you.', mx_l_o2: 'And if I need you?', mx_l_o3: "You always need me. I'm you.",
    mx_l_h1: '…Was that real?', mx_l_h2: 'Yeah. That was real.', mx_l_h3: 'Mom is never going to believe this.',
    mx_j_king: "Who dares invade my kingdom? …Wait, this isn't my kingdom. Whatever, I'm taking it.", mx_j_striker: 'Somebody order saucers? I volley those.',
    mx_j_captain: "Here! Sorry I'm late, traffic between universes.", mx_j_blaze: "Is it hot in here, or is it just me? …It's me.",
    mx_j_astro: "The gravity here is a drag. Let's fix that.", mx_j_giant: 'Somebody need a lift?', mx_j_ceo: "Relax, we're insured. I'm calling my agent.",
    mx_g_king: 'Nice kingdom. A bit small.', mx_g_striker: 'Away win. Three-nil.', mx_g_blaze: 'Sorry about the lawn.', mx_g_ceo: "I've sent everyone a debrief invite.",
    mx_b_d1: "Get up, Ido! I'm coming!", mx_b_d2: 'You fell? I fall too. Get up.', mx_b_d3: "I'm reviving you. Don't go into the light.",
    mx_b_h1: 'We lost a house! Protect the rest!', mx_b_h2: 'Another house down! To the village!', mx_b_cell: 'Grab a cell. Thank me later.', mx_b_last: "I've got the last one.",
    mx_b_retry: 'Again, from the top of the wave. This time, no breaking houses.', mx_b_doom: 'The beam hit the village!',
    mx_c_bomber: 'Bomber inbound! Drop it before it marks!', mx_c_walker: 'Walkers dropping by the houses!', mx_c_scout: 'Scouts coming up from the village!', mx_c_elite: 'The Overseer is opening its eye!',
  });
})();

const HMultiStory = {
  H: null, active: false, lab: false, run: 0, ctx: null, step: null, bi: -1, clock: 0, jobs: [], waits: [], mod: null, $: null,
  ti: null, ghosts: null, cells: [], cnt: {}, st: null, cp: null, fight: false, failing: false, shotS: null, sceneEnd: null,
  tun: null, townOn: false, townQ: -1, bossBar: null, t0: 0, bt0: 0, _alT: 0, _barkT: 0, _hoverT: 0, _lowT: 0, _stuckT: 0, waveN: 0, _subEnd: 0, _idleT: 0,
  SRC: 'assets/multi.mp4',
  // every second of the user's video once, in order
  CUTS: { walk: [0, 2.0], fall: [2.0, 12.9], land: [12.9, 23.25], team: [23.29, 25.33] },
  CAPS: {
    he: {
      walk: [[0, 'עידו: עוד יום רגיל בקציר.']],
      fall: [[2.15, 'עידו: …מה זה?'], [3.45, 'עידו: למה העלה עומד באוויר?!'], [5.1, 'עידו: אאאאאאא!'], [7.7, 'עידו: זה… אני? עם כתר?!'],
        [8.9, 'עידו: אני כדורגלן? אמא תשמח.'], [10.25, 'עידו: אני עף?!'], [11.3, 'עידו: אני עשוי מאש?!'], [11.85, 'עידו: מנכ״ל?! אסטרונאוט?! ברור.']],
      land: [[12.95, 'עידו: אאאאאאא!!!'], [14.5, ''], [16.1, 'עידו: אוקיי. אני חי. איפה אני?'], [17.6, 'עידו: זאת קציר?! מה עושות צלחות מעופפות מעל קציר?!'],
        [19.7, 'טיטאן: עידו.'], [20.25, 'עידו: …עידו?'], [20.85, 'טיטאן: כן. אני אתה, רק עם תקציב. ובלי סבלנות.']],
      team: [[23.3, 'עידו: זה הכי הרבה עידו שהיה אי פעם במקום אחד.']],
    },
    en: {
      walk: [[0, 'Ido: Just another normal day in Katzir.']],
      fall: [[2.15, 'Ido: …what is that?'], [3.45, 'Ido: Why is that leaf just hanging in the air?!'], [5.1, 'Ido: AAAAAAH!'], [7.7, 'Ido: Is that… me? With a CROWN?!'],
        [8.9, "Ido: I'm a footballer? Mom's gonna love this."], [10.25, 'Ido: I can FLY?!'], [11.3, "Ido: I'm made of FIRE?!"], [11.85, 'Ido: A CEO?! An astronaut?! Sure.']],
      land: [[12.95, 'Ido: AAAAAAAH!!!'], [14.5, ''], [16.1, "Ido: OK. I'm alive. Where am I?"], [17.6, 'Ido: Is that KATZIR?! Why are there flying saucers over Katzir?!'],
        [19.7, 'Titan: Ido.'], [20.25, 'Ido: …Ido?'], [20.85, "Titan: Yes. I'm you, with a budget. And no patience."]],
      team: [[23.3, 'Ido: This is the most Ido ever gathered in one place.']],
    },
  },
  BEATS: ['wake', 'pulse', 'boots', 'w1', 'shield', 'w2', 'missiles', 'w3', 'beam', 'w4', 'boss', 'boss2', 'finale'],
  CPS: ['pulse', 'w1', 'shield', 'w2', 'missiles', 'w3', 'beam', 'w4', 'boss', 'boss2'],
  FAIL_T: 0.3, // Katzir falls when the village's total hp drops below this; the bar shows (townHp - FAIL_T) / (1 - FAIL_T)
  ALLY_IDS: ['king', 'striker', 'captain', 'blaze', 'astro', 'giant', 'ceo'],
  ACC: { ido: 0x4da3ff, titan: 0xb48cff, king: 0xffd23f, striker: 0x5cf2a8, captain: 0xff5a6e, blaze: 0xff9a3c, astro: 0xe8f4ff, ceo: 0xc9b89a, giant: 0x9fb4c8 },
  // swarm.tune per beat (hp is read when a unit spawns; dmg / town / aggro are live)
  TUNE: {
    pulse: { hp: 0.6, dmg: 0.35, town: 0.3, aggro: 0.5 }, boots: { hp: 1, dmg: 0.5, town: 0.5, aggro: 0.6 },
    w1: { hp: 0.9, dmg: 1.05, town: 0.7, aggro: 1.3 }, shield: { hp: 3.2, dmg: 0.3, town: 0.3, aggro: 1.4 },
    w2: { hp: 1, dmg: 1.15, town: 1.05, aggro: 1.4 }, missiles: { hp: 0.8, dmg: 0.5, town: 0.5, aggro: 0.8 },
    w3: { hp: 1, dmg: 1.2, town: 1.05, aggro: 1.45 }, beam: { hp: 1, dmg: 0.5, town: 0.5, aggro: 0.8 },
    w4: { hp: 1.15, dmg: 1.2, town: 0.95, aggro: 1.5 }, boss: { hp: 1.3, dmg: 1.1, town: 0.9, aggro: 1.35 }, boss2: { hp: 1.3, dmg: 1.2, town: 0.95, aggro: 1.4 },
    finale: { hp: 1, dmg: 0, town: 0, aggro: 0.2 },
  },
  // Titan supports, the hero carries: his damage per beat (MAllies tune.titanDmg); in the lessons he holds his fire
  TITAN_DMG: { w1: 0.5, w2: 0.55, w3: 0.6, w4: 0.65, boss: 0.8, boss2: 1, finale: 1 },
  LESSONS: ['pulse', 'boots', 'shield', 'missiles', 'beam'],

  // the waves: the swarm's tested presets, each with a little more on top (the stakes rise)
  WAVES: {
    w1: ['scouts', []],
    w2: ['landing', [{ kind: 'scout', n: 2, delay: 26, target: 'hero', from: 'village' }, { kind: 'walker', n: 2, delay: 9, target: 'town' }]],
    w3: ['bombers', [{ kind: 'scout', n: 3, delay: 24, target: 'mix' }]],
    w4: ['elite', [{ kind: 'walker', n: 3, delay: 6, target: 'town' }]],
  },
  waveDef(id) {
    const w = this.WAVES[id], P = window.MSwarm && MSwarm.PRESETS && MSwarm.PRESETS[w[0]];
    return P ? { name: P.name || w[0], groups: P.groups.concat(w[1]) } : w[0];
  },

  /* ======================================================================= lifecycle */
  begin(H, free) {
    this.stop();
    this.H = H; this.active = true; this.run++; this.clock = 0; this.jobs = []; this.waits = []; this._subEnd = 0;
    this.lab = !!(H.opts && H.opts.lab) || /[?&]lab\b/.test(location.search || '');
    if (typeof HAI !== 'undefined') { HAI.maxTraffic = 0; HAI.patrols = 0; }
    this.mod = { update: dt => this.tick(dt) }; (H.mods || (H.mods = [])).push(this.mod);
    this.ui();
    if (this.lab) { this.beginLab(H); return; }
    this.st = { score: 0, kills: 0, downs: 0, retries: 0, tokens: 0, town: 1, time: 0, done: false };
    this.t0 = H.time; this.tokens = []; this.cnt = {};
    H.state = 'cut'; H.tod = 2; H.todTarget = null; if (H.applyTod) H.applyTod();
    this.step = 'intro'; HHud.fade(1, 0);
    this.music('village', 'free', 0);
    this.cut('walk', () => this.road());
  },
  // the module lab (phase 1): the battle scene with every gadget and no waves
  beginLab(H) {
    const T = H.T, scene = new T.Scene(); (H.extraScenes || (H.extraScenes = [])).push(scene);
    const ctx = this.ctx = MCore.create(H, scene); ctx.director = this;
    MKatzir.build(ctx, { set: 'battle', quality: H.q }); MFX.init(ctx); MHud.init(ctx); MSwarm.init(ctx);
    const p = ctx.world.points.hilltop; MHero.spawn(ctx, { x: p.x, z: p.z, h: p.h, gadgets: ['pulse', 'boots', 'shield', 'missiles', 'beam'] });
    MAllies.init(ctx);
    H.tod = 2; H.todTarget = null; H.applyTod();
    H.interior = { scene, pointerLock: true, exposure: 1, grade: 0, bloomTh: 1.15, touchButtons: () => [],
      update: (dt) => { ctx.step(dt); ctx.world.update(dt); ctx.hero.update(dt); if (ctx.allies && ctx.allies.update) ctx.allies.update(dt); ctx.swarm.update(dt); ctx.fx.update(dt); ctx.hud.update(dt); },
      camera: (dt, cam, mouse) => ctx.hero.camera(dt, cam, mouse) };
    H.state = 'interior'; this.step = 'lab'; this.t0 = H.time;
    if (window.HAudio) HAudio.music(null);
  },
  wave(n) { const c = this.ctx; return c && c.swarm && c.swarm.wave ? c.swarm.wave({ groups: [{ kind: 'scout', n: n || 5 }] }) : 0; },
  update() {}, blips() { return []; }, safeZone() { return false; },
  fail(kind) { if (kind === 'town') this.failTown(); },
  pauseStats() {
    const H = this.H, s = this.st, row = (k, v) => `<div><span>${k}</span><b dir="ltr">${v}</b></div>`;
    const sec = this.st ? this.st.time : Math.max(0, (H ? H.time : 0) - this.t0), tm = Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0');
    if (this.lab || !s) return row(t('s_time'), tm);
    let out = row(t('s_time'), tm);
    if (this.step === 'road' || this.step === 'intro') return out + row(t('ch4'), t('mx_ps_road'));
    if (this.step === 'fall' || this.step === 'tunnel') return out + row(t('ch4'), t('mx_ps_fall'));
    const c = this.ctx, town = c && c.world && c.world.townHp ? Math.round(c.world.townHp() * 100) : 100;
    if (this.waveN) out += row(t('mx_ps_wave'), this.waveN + ' / 5');
    return out + row(t('mx_ps_saucers'), s.kills) + row(t('mx_ps_town'), town + '%') + row(t('mx_ps_score'), Math.round(s.score).toLocaleString('en-US'));
  },
  stop() {
    const H = this.H;
    this.run++; this.jobs = []; this.waits = []; this.sceneEnd = null; this.shotS = null; this.fight = false; this.failing = false;
    if (window.MRoad && MRoad.active) { try { MRoad.close(); } catch (e) { console.error(e); } }
    if (window.MTunnel && MTunnel.active) { try { MTunnel.close(); } catch (e) { console.error(e); } }
    this.disposeBattle();
    if (H) { if (H.mods) H.mods = H.mods.filter(m => m !== this.mod); H.timeScale = 1; }
    if (HHud.el) HHud.el.classList.remove('mx-on', 'mx-cine');
    const sty = document.getElementById('mx-style'); if (sty) sty.remove();
    if (this.$ && this.$.root) this.$.root.remove();
    const r = document.getElementById('hresults'); if (r && r.classList.contains('mx-res')) r.remove();
    this.$ = null; this.mod = null; this.active = false; this.H = null; this.ctx = null; this.step = null; this.bi = -1; this.waveN = 0;
  },
  disposeBattle() {
    const c = this.ctx;
    if (this.ti && this.ti.dispose) { try { this.ti.dispose(); } catch (e) { console.error(e); } }
    this.ti = null; this.ghostsEnd(true); this.cellsClear();
    if (c) { for (const k of ['hero', 'allies', 'swarm', 'hud', 'fx', 'world']) { try { if (c[k] && c[k].dispose) c[k].dispose(); } catch (e) { console.error(e); } } }
    if (window.MCore && MCore.ctx === c) MCore.destroy();
  },

  /* ======================================================================= helpers */
  tick(dt) {
    if (!this.active || !this.H) return;
    const H = this.H, rd = H.realDt || dt; this.clock += rd;
    if (this.st && !this.st.done && this.step !== 'intro' && this.step !== 'lab') this.st.time += rd; // the chapter's clock: frozen in cuts and pauses
    if (this.jobs.length) {
      const js = this.jobs; this.jobs = [];
      for (const j of js) { if (j.run !== this.run) continue; if (j.t <= this.clock) { try { j.fn(); } catch (e) { console.error(e); } } else this.jobs.push(j); }
    }
    if (this.waits.length) {
      const ws = this.waits; this.waits = [];
      for (const w of ws) {
        if (w.run !== this.run) continue; let ok = false;
        try { ok = !!w.cond(); } catch (e) { console.error(e); ok = true; }
        if (ok) { try { w.fn(false); } catch (e) { console.error(e); } }
        else if (w.t > 0 && this.clock >= w.t) { try { w.fn(true); } catch (e) { console.error(e); } }
        else this.waits.push(w);
      }
    }
    if (this.sceneEnd && H.pressed('Enter', 'NumpadEnter')) this.skipScene();
  },
  at(sec, fn) { this.jobs.push({ t: this.clock + sec, fn, run: this.run }); },
  // fn(timedOut) runs once cond() is true, or after `timeout` s (0 = never)
  when(cond, fn, timeout) { this.waits.push({ cond, fn, run: this.run, t: timeout ? this.clock + timeout : 0 }); },
  sfx(name, fb, o) { if (!window.HAudio) return; const n = HAudio.sfxNames && HAudio.sfxNames.indexOf(name) >= 0 ? name : fb; if (n) HAudio.sfx(n, o || {}); },
  music(name, fb, inten) { if (!window.HAudio) return; if (!name) { HAudio.music(null); return; } const tr = HAudio.tracks || []; HAudio.music(tr.indexOf(name) >= 0 ? name : fb); if (inten !== undefined && HAudio.musicIntensity) HAudio.musicIntensity(inten); },
  tk(key) { if (!Input.touchMode || !I18N[LANG]) return key; for (const k of [key + 'T', key.replace(/S$/, 'T')]) if (k !== key && I18N[LANG][k]) return k; return key; }, // the touch wording when there is one (mx_o_xS -> mx_o_xT)
  subDur(txt) { return Math.max(2.2, Math.min(7, 1.5 + String(txt || '').length * 0.06)); },
  // a story line never cuts the one on screen short: it waits its turn (a bark of the allies for at most ~1 s). Returns the seconds until it is over.
  say(who, key, vars) {
    const c = this.ctx, txt = t(key, vars); if (!c || !c.hud || !c.hud.say) return 3;
    const d = this.subDur(txt), mine = this._subEnd > this.clock, other = !mine && c.hud.subLeft ? Math.min(1.2, c.hud.subLeft()) : 0;
    const wait = Math.max(0, mine ? this._subEnd - this.clock - 0.3 : other - 0.3), nm = who === 'giant' ? 'big' : who, r = this.run;
    this._subEnd = this.clock + wait + d;
    const q = this._subSeq || 0;
    if (wait < 0.05) c.hud.say(nm, txt, d); else this.at(wait, () => { if (r === this.run && q === (this._subSeq || 0) && this.ctx && this.ctx.hud) this.ctx.hud.say(nm, txt, d); });
    return wait + d;
  },
  subClear() { this._subEnd = 0; this._subSeq = (this._subSeq || 0) + 1; const c = this.ctx; if (c && c.hud && c.hud.say) c.hud.say(null); },
  // a dialogue: [[who, key], ...] one after the other; done() after the last one
  talk(lines, done) {
    const r = this.run; let i = 0;
    const next = () => { if (r !== this.run) return; if (i >= lines.length) { if (done) done(); return; } const l = lines[i++]; if (!l) { next(); return; } const d = this.say(l[0], l[1]); this.at(Math.max(1.4, d * 0.92) + (l[2] || 0.1), next); };
    next();
  },
  bark(who, key, gap) { if (this.clock < this._barkT || this._subEnd - this.clock > 2.8) return; this._barkT = this.clock + (gap || 7); this.say(who, key); },   // a bark waits for a story line about to end, else it is dropped
  obj(key, subKey, vars) { const c = this.ctx; if (c && c.hud) c.hud.objective(key ? t(key, vars) : '', subKey ? t(this.tk(subKey)) : ''); },

  /* ---------- cutscenes (segments of assets/multi.mp4) ---------- */
  cut(name, done) {
    const H = this.H, r = this.run, [a, b] = this.CUTS[name], caps = (this.CAPS[LANG] || this.CAPS.he)[name] || [];
    if (window.HAudio) HAudio.duck(true);
    this.subClear();
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
    HHud.playCut(a, b, caps, () => { if (this.run !== r || !this.active || !H.active) return; if (window.HAudio) HAudio.duck(false); if (done) done(); }, this.SRC);
  },
  /* ---------- scripted camera (a slow dolly; points may be functions) ---------- */
  shot(o) { this.shotS = Object.assign({ t: 0, dur: 4, fov: 50 }, o); this.cine(true); },
  endShot() { this.shotS = null; this.cine(false); },
  cine(on) { if (HHud.el) HHud.el.classList.toggle('mx-cine', !!on); const c = this.ctx; if (c && c.hud && c.hud.show) c.hud.show(!on); },
  camApply(cam) {
    const s = this.shotS, P = v => (typeof v === 'function' ? v() : v);
    s.t += this.H.realDt || 0; const k = s.dur > 0 ? Math.min(1, s.t / s.dur) : 1, e = k * k * (3 - 2 * k);
    const a = P(s.from), b = s.to ? P(s.to) : a, la = P(s.look), lb = s.look2 ? P(s.look2) : la;
    const sh = this.ctx && this.ctx.fx ? (this.ctx.fx.shakeAmt || 0) * 0.35 : 0, j = () => (Math.random() - 0.5) * sh;
    cam.position.set(a.x + (b.x - a.x) * e + j(), a.y + (b.y - a.y) * e + j(), a.z + (b.z - a.z) * e + j());
    if (cam.fov !== s.fov) { cam.fov = s.fov; cam.updateProjectionMatrix(); }
    cam.up.set(0, 1, 0); cam.lookAt(la.x + (lb.x - la.x) * e, la.y + (lb.y - la.y) * e, la.z + (lb.z - la.z) * e);
  },
  // a camera spot around the subject p (directions [dx, dz], tried in order, each at dist, 0.75 dist, 0.55 dist; `up` above p)
  // that sees p: no house, wall, ridge or olive canopy in between. The first that works, else a high one above the first direction.
  clearCam(p, dirs, dist, up) {
    const c = this.ctx, w = c.world; let fb = null;
    for (const [ux, uz] of dirs) {
      const l = Math.hypot(ux, uz) || 1;
      for (const k of [1, 0.75, 0.55]) {
        const x = p.x + ux / l * dist * k, z = p.z + uz / l * dist * k, y = Math.max(p.y + up, c.groundY(x, z) + 1.1);
        const dx = x - p.x, dy = y - p.y, dz = z - p.z, d = Math.hypot(dx, dy, dz) || 1;
        const bad = (w.rayBlock && w.rayBlock(x, y, z, p.x, p.y, p.z)) || (w.rayCanopy && w.rayCanopy(p.x, p.y, p.z, dx / d, dy / d, dz / d, d) >= 0);
        if (!bad) return { x, y, z };
        if (!fb) fb = { x, y: y + 4, z };
      }
    }
    return fb;
  },
  replay() { try { return localStorage.getItem('kotc_multi_done') === '1'; } catch (e) { return false; } },

  /* ---------- skippable in-engine scenes ---------- */
  scene(end) { this.sceneEnd = end; if (this.$) this.$.skip.hidden = false; this.barks(false); },
  barks(on) { const A = this.ctx && this.ctx.allies; if (A && 'barks' in A) A.barks = !!on; }, // the allies' battle barks stay quiet while the story talks
  sceneDone() { this.sceneEnd = null; if (this.$) this.$.skip.hidden = true; },
  skipScene() {
    const end = this.sceneEnd; if (!end) return; this.sceneDone();
    this.run++; this.jobs = []; this.waits = [];
    this.subClear();
    try { end(); } catch (e) { console.error(e); }
  },

  /* ======================================================================= 1: the road, the fall */
  road() {
    const H = this.H, r = this.run; this.step = 'road';
    let opened = false;
    const done = () => { if (r !== this.run || this.step !== 'road') return; this.fall(); };
    if (window.MRoad && MRoad.open) { try { opened = MRoad.open(H, { onDone: done }); } catch (e) { console.error(e); opened = false; } }
    if (this.step !== 'road') return; // a placeholder road finished at once
    if (!opened) { this.fall(); return; }
    this.ctx = MRoad.ctx || null; // the console / smoke test reach the live context through HMultiStory.ctx
    if (this.replay()) this.scene(() => { if (this.step === 'road') this.fall(); });   // played it before: the walk can be skipped
    HHud.fade(0, 0.6);
    HHud.banner(t('ch4'), t('mx_sub'), '', 3.4);
  },
  fall() {
    const H = this.H; this.step = 'fall'; this.sceneDone();
    if (window.MRoad && MRoad.active) { try { MRoad.close(); } catch (e) { console.error(e); } }
    this.ctx = null; H.state = 'cut'; H.interior = null; H.timeScale = 1; HHud.fade(1, 0);
    this.music('rift', 'drive', 1);
    this.cut('fall', () => this.tunnel());
  },
  tunnel() {
    const H = this.H, r = this.run; this.step = 'tunnel';
    let fin = false;
    const done = (res, skipped) => {
      if (fin || (!skipped && r !== this.run)) return; fin = true; this.sceneDone();
      this.tun = res || {}; this.tokens = Array.isArray(this.tun.tokens) ? this.tun.tokens.slice() : [];
      if (!skipped && this.tun.time) { try { localStorage.setItem('kotc_multi_tok', JSON.stringify(this.tokens)); } catch (e) {} }
      if (this.st) this.st.tokens = this.tokens.length;
      if (window.MTunnel && MTunnel.active && MTunnel.close) { try { MTunnel.close(); } catch (e) { console.error(e); } }
      HHud.fade(1, 0);
      this.at(0.05, () => this.landing()); // one frame: the tunnel's interior is gone before the battle is built
    };
    let live = false;
    if (window.MTunnel && MTunnel.open) { try { live = MTunnel.open(H, { onDone: done }); } catch (e) { console.error(e); live = false; } }
    if (fin) return;
    if (!live) { done({ sparks: 0, hits: 0, tokens: [], time: 0 }); return; }
    if (this.replay()) this.scene(() => {   // a replay: skip the fall, keep the tokens of the last real one (all five if none was kept)
      let tok = null; try { tok = JSON.parse(localStorage.getItem('kotc_multi_tok') || 'null'); } catch (e) { tok = null; }
      done({ sparks: 0, hits: 0, tokens: Array.isArray(tok) ? tok : ['king', 'striker', 'captain', 'blaze', 'astro'], time: 0, skipped: true }, true);
    });
    HHud.fade(0, 0.4);
  },
  landing() {
    this.step = 'land';
    try { this.buildBattle(); } catch (e) { console.error(e); }
    this.cut('land', () => { HHud.fade(0, 0.5); this.beat(0); });
  },

  /* ======================================================================= 2: the battle */
  buildBattle() {
    const H = this.H, T = H.T, scene = new T.Scene(); (H.extraScenes || (H.extraScenes = [])).push(scene);
    const ctx = this.ctx = MCore.create(H, scene); ctx.director = this;
    const w = MKatzir.build(ctx, { set: 'battle', quality: H.q });
    MFX.init(ctx); MHud.init(ctx); MSwarm.init(ctx);
    const p = w.points, hp = p.hilltop;
    const hero = MHero.spawn(ctx, { x: hp.x, z: hp.z, h: hp.h, gadgets: [] });
    MAllies.init(ctx);
    this.bt0 = H.time; this.cells = []; this.ghosts = null; this.townOn = false; this.townQ = -1; this.bossBar = null; this.waveN = 0;
    this._alT = 0; this._barkT = 0; this._callT = 0; this._hoverT = 0; this._lowT = 0; this._stuckT = 0; this._idleT = 0; this._iq = null; this.cp = null;
    const cnt = this.cnt = {};
    for (const ev of ['gadget', 'jet', 'parry', 'block', 'missiles', 'ult', 'ultNotReady', 'heroUp', 'bossOpen', 'doom', 'lock'])
      ctx.on(ev, () => { cnt[ev] = (cnt[ev] || 0) + 1; });
    ctx.on('kill', (e, info) => this.onKill(e, info));
    ctx.on('heroDown', () => { cnt.heroDown = (cnt.heroDown || 0) + 1; this.onHeroDown(); });
    ctx.on('houseDown', () => { cnt.houseDown = (cnt.houseDown || 0) + 1; if (this.fight) this.bark('titan', Math.random() < 0.5 ? 'mx_b_h1' : 'mx_b_h2', 9); });
    ctx.on('bossPhase', n => { cnt['phase' + n] = 1; });
    ctx.on('elite', (what) => { if (what === 'half' && this.fight) this.bark('titan', 'mx_l_4b', 5); });
    ctx.on('doom', (stage) => { if (stage === 'fire' && this.fight) this.bark('titan', 'mx_b_doom', 3); });
    // the stand-in Titan calls the targets (the real one barks by itself)
    ctx.on('swarmSpawn', (e) => {
      if (!this.fight || !e || (this.ti && this.ti.real) || this.clock < this._callT) return;
      const k = e.kind === 'bomber' ? 'mx_c_bomber' : e.kind === 'walker' && (this.step === 'w2' || this.step === 'w3') ? 'mx_c_walker' : null;
      if (k && this.clock > this._barkT) { this._callT = this.clock + 14; this.bark('titan', k, 4); }
    });
    hero.enable(false); hero.invuln = true;
    ctx.hud.show(false); ctx.hud.town(false); ctx.hud.score(0);
    ctx.swarm.backdrop(44);
    this.mkTitan();
    H.interior = { scene, pointerLock: true, exposure: (w.env && w.env.exposure) || 1, grade: 0, bloomTh: (w.env && w.env.bloomTh) || 1.15, touchButtons: () => [],
      noSticks: () => !!this.shotS || !(this.ctx && this.ctx.hero && this.ctx.hero.enabled),   // no joystick rings over the scenes
      update: dt => this.bUpdate(dt), camera: (dt, cam, mouse) => this.bCamera(dt, cam, mouse) };
    H.state = 'interior'; H.timeScale = 1;
    this.wakeStage();
    try { if (H.renderer && H.renderer.compile) H.renderer.compile(scene, H.camera); } catch (e) { /* first frame compiles */ }
  },
  bUpdate(dt) {
    const c = this.ctx; if (!c || !c.world) return;
    c.step(dt); c.world.update(dt); c.hero.update(dt);
    if (c.allies && c.allies.update) c.allies.update(dt);
    if (this.ti && this.ti.update) this.ti.update(dt);
    this.ghostsUpdate(dt);
    c.swarm.update(dt); c.fx.update(dt);
    this.dirUpdate(dt);
    c.hud.update(dt);
  },
  bCamera(dt, cam, mouse) { const c = this.ctx; if (!c) return; if (this.shotS) this.camApply(cam); else c.hero.camera(dt, cam, mouse); },
  // the per-frame referee: the Katzir bar and its fall, boss bars, pickups, Titan's cells, the allies strip, stuck waves
  dirUpdate(dt) {
    const c = this.ctx, w = c.world, sw = c.swarm, hud = c.hud, hero = c.hero, rd = this.H.realDt || dt;
    const th = w.townHp(), k = Math.max(0, Math.min(1, (th - this.FAIL_T) / (1 - this.FAIL_T)));
    if (this.townOn) { const q = Math.round(k * 200) / 200; if (q !== this.townQ) { this.townQ = q; hud.town(q); } }
    if (this.fight && !this.failing && th < this.FAIL_T) { this.failTown(); return; }
    // bars: the Overseer or the mothership
    const B = sw.boss;
    if (this.bossBar === 'mother' && B) hud.boss(sw.name('mothership'), B.hpK ? B.hpK() : 1, B.charge || 0);
    else if (this.bossBar === 'elite') { const e = sw.list.find(x => x.kind === 'elite'); if (e) hud.boss(sw.name('elite'), e.hp / e.maxHp); else { hud.boss(null); this.bossBar = null; } }
    // cells on the ground
    for (let i = this.cells.length - 1; i >= 0; i--) {
      const cl = this.cells[i]; cl.t -= dt;
      const h = cl.h, dx = h.x - hero.x, dz = h.z - hero.z;
      if (hero.alive && dx * dx + dz * dz < 3.2 && Math.abs(h.y - hero.y) < 2.5) { try { h.collect(); } catch (e) {} this.applyCell(cl.kind); this.cells.splice(i, 1); }
      else if (cl.t <= 0 || !h.alive) { try { h.end(); } catch (e) {} this.cells.splice(i, 1); }
    }
    if (this.fight) {
      if (hero.hovering) this._hoverT += dt;
      // is Ido playing? (moved, looked around or shot in the last 8 s)
      const iq = this._iq || (this._iq = { x: hero.x, z: hero.z, y: hero.yaw, p: hero.pitch, s: 0 }), sh = hero.stats ? hero.stats.shots : 0;
      if (Math.abs(hero.x - iq.x) + Math.abs(hero.z - iq.z) > 0.03 || Math.abs(hero.yaw - iq.y) + Math.abs(hero.pitch - iq.p) > 0.004 || sh !== iq.s || hero.state === 'beam') { const was = this._idleT > 8; this._idleT = 0; if (was) this.holdTitan(); }
      else { const was = this._idleT > 8; this._idleT += rd; if (!was && this._idleT > 8) this.holdTitan(); }
      iq.x = hero.x; iq.z = hero.z; iq.y = hero.yaw; iq.p = hero.pitch; iq.s = sh;
      // Titan throws a cell when Ido is hurting (not too often)
      this._lowT -= dt;
      if (hero.alive && hero.hp < hero.maxHp * 0.35 && this._lowT <= 0 && this.ti && !this.ti.downed && !this.ti.real) { /* the real Titan throws his own (MAllies TUNE.autoCells) */ this._lowT = 22; this.dropCell('hp'); this.bark('titan', 'mx_b_cell', 4); }
      // a wave that will not end (a walker stuck between houses): Titan takes the last ones out
      if (this.waveLive && sw.alive() + sw.pending() <= 2 && sw.alive() > 0 && this._idleT < 8) {
        this._stuckT += dt;
        if (this._stuckT > 40) { this._stuckT = 0; this.bark('titan', 'mx_b_last', 1); for (const e of sw.list.slice()) if (!e.boss) c.hurt(e, e.hp + 1, { src: this.ti ? this.ti.ent : null, kind: 'titan', x: e.x, y: e.y, z: e.z }); }
      } else this._stuckT = 0;
    }
    // the allies strip on the HUD
    this._alT -= rd;
    if (this._alT <= 0) { this._alT = 0.4; hud.allies(this.allyList()); }
  },
  onKill(e, info) {
    if (!e || e.team !== 'bad' || !this.st) return;
    if (this.step === 'lab') return;
    this.st.score += e.score || 0;
    if (this.ctx && info && info.src === this.ctx.hero) this.cnt.heroKill = (this.cnt.heroKill || 0) + 1;
    if (!e.part && e.kind !== 'mothership') this.st.kills++;
    if (this.ctx && this.ctx.hud) this.ctx.hud.score(this.st.score);
  },
  onHeroDown() {
    const c = this.ctx, hero = c.hero, r = this.run;
    if (!this.fight || this.failing) { this.at(0.3, () => { if (hero.state === 'down') hero.revive(1); }); return; }
    this.st.downs++;
    this.bark('titan', ['mx_b_d1', 'mx_b_d2', 'mx_b_d3'][this.st.downs % 3], 0.5);
    this.at(2.4, () => {
      if (hero.state !== 'down') return;
      if (this.ti && !this.ti.downed) this.ti.revive(() => {});
      this.at(4.5, () => { if (r === this.run && hero.state === 'down') hero.revive(0.6); });
    });
  },
  applyCell(kind) {
    const hero = this.ctx.hero;
    if (kind === 'hp') hero.heal(40); else if (kind === 'energy') hero.addEnergy(0.7); else if (kind === 'ult') hero.addUlt(0.3);
    else { hero.heal(20); hero.addEnergy(0.4); }
  },
  // a cell from Titan near the hero (the real Titan throws his own)
  dropCell(kind) {
    const c = this.ctx, hero = c.hero;
    if (this.ti && this.ti.real && this.ti.real.dropCell) { try { this.ti.real.dropCell(kind); return; } catch (e) { console.error(e); } }
    const a = hero.h + (Math.random() - 0.5) * 1.6, d = 3 + Math.random() * 1.5, x = hero.x + Math.sin(a) * d, z = hero.z + Math.cos(a) * d;
    const s = c.world.solid(x, z, 0.6), gx = s.x, gz = s.z;
    if (!c.fx.pickup) return;
    const h = c.fx.pickup(gx, c.groundY(gx, gz) + 1.1, gz, { kind: kind === 'hp' || kind === 'energy' || kind === 'ult' ? kind : 'cell' });
    if (h) this.cells.push({ h, kind, t: 28 });
  },
  cellsClear() { for (const cl of this.cells || []) { try { cl.h.end(); } catch (e) {} } this.cells = []; },
  allyList() {
    const out = [], ti = this.ti, A = this.ctx && this.ctx.allies;
    if (ti) { const e = ti.ent; out.push({ id: 'titan', hp: e && e.maxHp ? Math.max(0, e.hp / e.maxHp) : 1, down: !!ti.downed }); }
    if (A && Array.isArray(A.list) && A.list.length) {
      for (const a of A.list) { if (!a || a.id === 'titan' || a.kind === 'titan' || a.state === 'gone' || a.state === 'leave') continue; const e = a.ent || a; out.push({ id: a.who || (a.id === 'giant' ? 'big' : a.id), hp: e.maxHp ? Math.max(0, e.hp / e.maxHp) : 1, down: e.alive === false || a.mode === 'down' || a.state === 'downed' }); }
    } else if (this.ghosts) for (const g of this.ghosts) out.push({ id: g.id, hp: 1 });
    return out;
  },
  setTune(name) {
    const sw = this.ctx.swarm, k = this.TUNE[name]; if (sw && sw.tune && k) Object.assign(sw.tune, k);
    const A = this.ctx.allies; if (A && A.tune && this.TITAN_DMG[name] !== undefined) A.tune.titanDmg = this.TITAN_DMG[name];
    this.holdTitan();
  },
  // Titan's trigger: quiet in the lessons, and while Ido stands there doing nothing (he backs Ido up, he does not play for him)
  holdTitan() { const ti = this.ti; if (ti && ti.hold) ti.hold(this.LESSONS.indexOf(this.step) >= 0 || (this.fight && this._idleT > 8)); },
  fightOn(on) {
    const c = this.ctx; this.fight = !!on;
    if (on) { c.hero.enable(true); c.hero.invuln = false; c.hero.setPose(null); this.endShot(); c.hud.show(true); this.barks(true); }
  },
  // a wave with the run token; next() when it is cleared
  runWave(def, next) {
    const r = this.run, sw = this.ctx.swarm; this.waveLive = true; this._stuckT = 0;
    sw.wave(def, () => { if (r !== this.run) return; this.waveLive = false; next(); });
  },
  // a short breather between waves: cells, the villagers put out some fires
  breather(next, sec) {
    const c = this.ctx, w = c.world;
    for (const h of w.houses) if (h.state !== 'ruined' && h.hp < h.maxHp) h.repair(0.12);
    this.dropCell('hp'); this.dropCell('energy');
    this.at(sec || 3.5, next);
  },
  next() { this.beat(this.bi + 1); },
  beat(i, retry) {
    if (!this.ctx) return;
    this.bi = i; const name = this.BEATS[i]; this.step = name; this.waveLive = false;
    if (!name) return;
    if (this.CPS.indexOf(name) >= 0 && !retry) this.checkpoint();
    this.setTune(name);
    const f = this['b_' + name]; if (f) f.call(this, !!retry);
  },
  checkpoint() {
    const c = this.ctx, hero = c.hero, B = c.swarm.boss;
    this.cp = { bi: this.bi, houses: c.world.houses.map(h => (h.ent.alive ? h.ent.hp : 0)), score: this.st.score, kills: this.st.kills, ult: hero.ult,
      pods: B && B.pods ? B.pods.length : 6, assembled: !!this.assembled };
  },

  /* ---------- Titan: the real one (MAllies) or a stand-in rig, behind one adapter ---------- */
  mkTitan() {
    const c = this.ctx, A = c.allies, L = c.world.points.titanLand, hp = c.world.points.hilltop;
    const h = Math.atan2(hp.x - L.x, hp.z - L.z);
    let real = null;
    if (A && A.spawnTitan) { try { real = A.spawnTitan({ x: L.x, z: L.z, h, mode: 'script' }); } catch (e) { console.error(e); real = null; } }
    this.ti = real ? this.realTitan(real) : this.standInTitan(L.x, L.z, h);
  },
  realTitan(R) {
    const me = this, call = (fn, ...a) => { if (typeof R[fn] !== 'function') return undefined; try { return R[fn](...a); } catch (e) { console.error(e); return undefined; } };
    const ti = {
      real: R, _d: false, get downed() { return this._d || R.state === 'downed'; }, get ent() { return R.ent || null; }, get x() { return R.x; }, get z() { return R.z; },
      mode(m) { call('setMode', m); },
      hold(on) { R.hold = !!on; },   // no shots (the lessons' targets are the hero's)
      // an instant move: MAllies re-spawning an existing Titan teleports him (mode 'down' keeps him kneeling)
      place(x, z, h) {
        const A = me.ctx.allies, vis = R.data && R.data.visorT;
        if (A && typeof A.spawnTitan === 'function') { try { A.spawnTitan({ x, z, h, mode: this.downed ? 'down' : R.mode && R.mode !== 'down' ? R.mode : 'idle', visor: !!vis }); return; } catch (e) { console.error(e); } }
        if (typeof R.goTo === 'function') call('goTo', x, z, { fly: true, speed: 30 });
      },
      face(x, z) { call('face', x, z); }, visor(o) { call('setVisor', o); },
      give(id, cb) { let ok = false; const fin = () => { if (ok) return; ok = true; me.ctx.hero.give(id); if (cb) cb(); }; if (typeof R.give === 'function') { call('give', id, fin); me.at(5, fin); } else fin(); },
      down(cb) { this._d = true; if (typeof R.down === 'function') call('down', cb); else if (cb) cb(); },
      up() { this._d = false; call('up'); },
      revive(cb) { let ok = false; const fin = () => { if (ok) return; ok = true; const h = me.ctx.hero; if (h.state === 'down') h.revive(0.6); if (cb) cb(); }; if (typeof R.revive === 'function') { call('revive', fin); me.at(5, fin); } else fin(); },
      shield(dur) { if (typeof R.shieldHero === 'function') call('shieldHero', dur); else return me.standInShield(this, dur); },
      channel(on) { call('channel', on); },
      leave(cb) { if (!me.alliesCall('dismiss', () => { if (cb) cb(); }, { titan: true, ids: ['titan'] }) && cb) cb(); },
      update: null, dispose() { /* MAllies owns it */ },
    };
    return ti;
  },
  // the stand-in Titan (allies.js not there yet): an armoured rig that follows Ido, shoots, throws gadgets, revives
  standInTitan(x, z, h) {
    const me = this, c = this.ctx, H = this.H, fx = c.fx;
    const kind = window.HModels && HModels.MULTI && HModels.MULTI.titan ? 'titan' : 'hero';
    let rig = null; try { rig = H.makePerson(kind); } catch (e) { console.error(e); rig = H.makePerson('hero'); }
    if (rig.group.parent) rig.group.parent.remove(rig.group); c.scene.add(rig.group);
    rig.group.rotation.order = 'YXZ'; if (kind !== 'titan') rig.group.scale.setScalar(1.15);
    const hasDown = kind === 'titan';
    const s = {
      real: null, rig, kind, x, z, h, feet: c.groundY(x, z), downed: false, mm: 'script', t: 0, fireT: 1.5, spd: 0, beam: null, shieldFx: null, shieldT: 0, gone: false,
      ent: c.add({ team: 'good', kind: 'titan', keep: true, invuln: true, x, y: c.groundY(x, z) + 1.1, z, r: 0.95, hp: 400, maxHp: 400 }),
      mode(m) { this.mm = m; }, hold(on) { this.held = !!on; },
      place(px, pz, ph) { this.x = px; this.z = pz; if (ph !== undefined) this.h = ph; this.feet = c.groundY(px, pz); this.gone = false; rig.group.visible = true; },
      face(px, pz) { this.h = Math.atan2(px - this.x, pz - this.z); },
      visor(o) { if (rig.setVisor) { try { rig.setVisor(o); } catch (e) {} } },
      hand(out) { const rx = -Math.cos(this.h), rz = Math.sin(this.h); out.x = this.x + rx * 0.45 + Math.sin(this.h) * 0.5; out.y = this.feet + 1.5; out.z = this.z + rz * 0.45 + Math.cos(this.h) * 0.5; return out; },
      give(id, cb) {
        const hero = c.hero, o = this.hand({}); this.face(hero.x, hero.z);
        const d = Math.hypot(hero.x - o.x, hero.z - o.z), tt = Math.max(0.35, d / 10);
        const p = fx.shoot ? fx.shoot({ x: o.x, y: o.y, z: o.z, tx: hero.x, ty: hero.y + 0.35, tz: hero.z, speed: 10, kind: 'orb', team: 'good', dmg: 0, color: 0xb48cff, size: 0.55, life: 4, homing: hero, turn: 10, muzzle: false }) : null;
        me.sfx('whoosh', 'whoosh', { vol: 0.5 });
        me.at(tt, () => { if (p) p.alive = false; if (fx.spark) fx.spark(hero.x, hero.y + 0.4, hero.z, 16, 0xb48cff); hero.give(id); if (cb) cb(); });
      },
      down(cb) { this.downed = true; if (cb) me.at(1, cb); },
      up() { this.downed = false; },
      revive(cb) {
        const hero = c.hero, a = hero.h + 1.2; this.place(hero.x + Math.sin(a) * 1.6, hero.z + Math.cos(a) * 1.6); this.face(hero.x, hero.z);
        const o = this.hand({}); if (fx.lightning) fx.lightning(o.x, o.y, o.z, hero.x, hero.y, hero.z, { color: 0x5cf2a8, dur: 0.6 });
        me.at(0.9, () => { if (hero.state === 'down') hero.revive(0.6); if (cb) cb(); });
      },
      shield(dur) { me.standInShield(this, dur); },
      channel(on) { if (on) { if (!this.beam && fx.beam) this.beam = fx.beam({ color: 0xb48cff, width: 0.55 }); } else if (this.beam) { this.beam.end(); this.beam = null; } },
      leave(cb) { const g = c.groundY(this.x, this.z); if (fx.portal) { const pt = fx.portal(this.x, g + 1.6, this.z, { radius: 1.5, yaw: this.h, color: 0xb48cff }); me.at(1.4, () => { rig.group.visible = false; this.gone = true; me.at(0.4, () => pt.close(0.5)); }); } else { rig.group.visible = false; this.gone = true; } if (cb) me.at(1.5, cb); },
      pick() {
        let best = null, bs = 1e18; const ox = this.x, oy = this.feet + 1.6, oz = this.z, w = c.world;
        c.each('bad', e => {
          if (e.boss || e.invuln || e.noAim || e.kind === 'eye') return;
          const dx = e.x - ox, dy = e.y - oy, dz = e.z - oz; let d2 = dx * dx + dy * dy + dz * dz; if (d2 > 80 * 80) return;
          if (e.tgt && e.tgt.team === 'town') d2 *= 0.45; if (e.kind === 'pod') d2 *= 0.6;
          if (d2 < bs && !(w.rayBlock && w.rayBlock(ox, oy, oz, e.x, e.y, e.z))) { bs = d2; best = e; }
        });
        return best;
      },
      update(dt) {
        if (this.gone) return;
        const hero = c.hero; this.t += dt;
        let tx = this.x, tz = this.z, moving = false;
        if ((this.mm === 'fight' || this.mm === 'follow') && !this.downed) {
          const hh = hero.h, rx = -Math.cos(hh), rz = Math.sin(hh); tx = hero.x + rx * 3.2 - Math.sin(hh) * 1.4; tz = hero.z + rz * 3.2 - Math.cos(hh) * 1.4;
          const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz);
          if (d > 30) { const so = c.world.solid(tx, tz, 0.6); this.place(so.x, so.z); }
          else if (d > 0.8) { const sp = Math.min(10, d * 2.4), st = Math.min(d, sp * dt), so = c.world.solid(this.x + dx / d * st, this.z + dz / d * st, 0.55); this.x = so.x; this.z = so.z; moving = sp > 1; this.spd = sp; if (!this.tgt) this.h = Math.atan2(dx, dz); }
        }
        this.feet = c.groundY(this.x, this.z);
        // the shoulder cannon / repulsors
        if (this.mm === 'fight' && !this.downed) {
          this.fireT -= dt;
          if (this.fireT <= 0 && !this.held) {
            const e = this.pick(); this.tgt = e; this.fireT = e ? 0.85 + Math.random() * 0.5 : 0.5;
            if (e && fx.shoot) { this.face(e.x, e.z); const o = this.hand({}); fx.shoot({ x: o.x, y: o.y + 0.25, z: o.z, tx: e.x, ty: e.y, tz: e.z, speed: 95, team: 'good', dmg: 9, color: 0xb48cff, kind: 'bolt', size: 0.26, owner: this.ent }); me.sfx('pulse', 'pop', { vol: 0.22, pitch: 0.7 }); }
          }
        } else this.tgt = null;
        const pose = this.downed ? (hasDown ? 'down' : 'idle') : moving ? (this.spd > 4.5 ? 'run' : 'walk') : 'idle';
        if (rig.setPose) { try { rig.setPose(pose, this.t, this.downed && hasDown ? 0.6 : 1); } catch (e) { rig.setPose('idle', this.t, 1); } }
        rig.group.position.set(this.x, this.feet + (this.downed && !hasDown ? 0.25 : 0), this.z); rig.group.rotation.y = this.h; rig.group.rotation.x = this.downed && !hasDown ? 0.9 : 0;
        if (rig.update) { try { rig.update(this.t); } catch (e) {} }
        if (rig.glow) { try { rig.glow(this.downed ? 0.15 : 1); } catch (e) {} }
        this.ent.x = this.x; this.ent.y = this.feet + 1.1; this.ent.z = this.z;
        if (this.beam) { const tg = me.finPoint(), o = this.hand({}); if (tg) this.beam.set(o.x, o.y, o.z, tg.x, tg.y, tg.z, true); }
      },
      dispose() { this.channel(false); c.remove(this.ent); if (rig.group.parent) rig.group.parent.remove(rig.group); if (rig.dispose) { try { rig.dispose(); } catch (e) {} } },
    };
    return s;
  },
  // Titan throws himself in front of Ido: a bubble over both (works for any Titan without shieldHero)
  standInShield(ti, dur) {
    const c = this.ctx, hero = c.hero, B = c.swarm.boss;
    if (ti && ti.place && !ti.real) { const bx = B ? B.x : hero.x, bz = B ? B.z : hero.z - 10, a = Math.atan2(bx - hero.x, bz - hero.z); ti.place(hero.x + Math.sin(a) * 1.4, hero.z + Math.cos(a) * 1.4, a); }
    if (!c.fx.shield) return;
    const sh = c.fx.shield(null, { radius: 2.6, color: 0xb48cff }); sh.group.position.set(hero.x, hero.feet + 1.2, hero.z); sh.set(true);
    this.at(dur || 4, () => { try { sh.burst ? sh.burst() : sh.end(); } catch (e) {} this.at(0.6, () => { try { sh.end(); } catch (e) {} }); });
  },
  // the point everybody pours energy into during the finale
  finPoint() { const tg = this.finTarget; if (!tg) return null; if (tg.alive === false) return null; return tg; },

  /* ---------- the other Idos without allies.js: portals that fight (stand-ins) ---------- */
  ghostsStart() { if (!this.ghosts) this.ghosts = []; },
  ghostOpen(id, i) {
    const c = this.ctx, P = c.world.points.alliesPortals, p = P[i % P.length], y = c.groundY(p.x, p.z) + 2.4;
    const g = { id, x: p.x, y, z: p.z, portal: c.fx.portal ? c.fx.portal(p.x, y, p.z, { radius: 1.7, yaw: p.h || 0, color: this.ACC[id] || 0xb48cff }) : null, fireT: 1 + i * 0.35, beam: null };
    this.ghostsStart(); this.ghosts.push(g); this.sfx('allyArrive', 'riser', { vol: 0.5 });
    if (c.fx.spark) c.fx.spark(p.x, y, p.z, 24, this.ACC[id] || 0xffffff);
  },
  ghostsUpdate(dt) {
    const gs = this.ghosts; if (!gs || !gs.length) return;
    const c = this.ctx, fx = c.fx, fp = this.finPoint();
    for (const g of gs) {
      if (g.beam) { if (fp) g.beam.set(g.x, g.y, g.z, fp.x, fp.y, fp.z, true); continue; }
      if (!this.fight) continue;
      g.fireT -= dt; if (g.fireT > 0) continue; g.fireT = 0.75 + Math.random() * 0.6;
      let best = null, bs = 1e18;
      c.each('bad', e => { if (e.boss || e.invuln || e.kind === 'eye') return; const dx = e.x - g.x, dy = e.y - g.y, dz = e.z - g.z; let d2 = dx * dx + dy * dy + dz * dz; if (e.kind === 'pod') d2 *= 0.3; if (d2 < bs) { bs = d2; best = e; } });
      if (best && fx.shoot) fx.shoot({ x: g.x, y: g.y, z: g.z, tx: best.x, ty: best.y, tz: best.z, speed: 80, team: 'good', dmg: 14, color: this.ACC[g.id] || 0xffffff, kind: g.id === 'blaze' ? 'flame' : g.id === 'striker' ? 'ball' : 'bolt', size: 0.3, muzzle: false });
    }
  },
  ghostsChannel(on) { const c = this.ctx; for (const g of this.ghosts || []) { if (on && !g.beam && c.fx.beam) g.beam = c.fx.beam({ color: this.ACC[g.id] || 0xffffff, width: 0.4 }); else if (!on && g.beam) { g.beam.end(); g.beam = null; } } },
  ghostsEnd(instant) {
    for (const g of this.ghosts || []) { try { if (g.beam) g.beam.end(); if (g.portal) { if (instant && g.portal.end) g.portal.end(); else g.portal.close(0.6); } } catch (e) {} }
    this.ghosts = null;
  },
  alliesCall(fn, ...a) { const A = this.ctx && this.ctx.allies; if (!A || typeof A[fn] !== 'function') return false; try { A[fn](...a); return true; } catch (e) { console.error(e); return false; } },

  /* ======================================================================= the beats */
  wakeStage() {
    const c = this.ctx, p = c.world.points, hp = p.hilltop, L = p.titanLand, hero = c.hero;
    const hT = Math.atan2(L.x - hp.x, L.z - hp.z), tx = hp.x + Math.sin(hT) * 2.3, tz = hp.z + Math.cos(hT) * 2.3;
    hero.teleport(hp.x, hp.z, hT); hero.enable(false); hero.invuln = true;
    this.ti.place(tx, tz, hT + Math.PI); this.ti.visor(true); this.ti.mode('script');
    const gy = c.groundY(hp.x, hp.z), fx = Math.sin(hT), fz = Math.cos(hT), rx = -Math.cos(hT), rz = Math.sin(hT), ty = c.groundY(tx, tz);
    this.shot({ from: { x: hp.x - fx * 2.3 + rx * 0.85, y: gy + 1.95, z: hp.z - fz * 2.3 + rz * 0.85 }, to: { x: hp.x - fx * 1.6 + rx * 0.7, y: gy + 1.85, z: hp.z - fz * 1.6 + rz * 0.7 },
      look: { x: tx + rx * 0.2, y: ty + 1.85, z: tz + rz * 0.2 }, fov: 38, dur: 10 });
  },
  b_wake() {
    const c = this.ctx, hero = c.hero;
    this.music('battle', 'drive', 1);
    if (window.HAudio && HAudio.ambience) HAudio.ambience(0.35, { rain: 0, wind: 0.5, booms: 1 });
    let gone = false;
    const go = () => {
      if (gone) return; gone = true; this.sceneDone(); this.subClear();
      if (!hero.has('pulse')) hero.give('pulse');
      this.ti.visor(false); this.ti.mode('fight');
      const v = c.world.points.village; hero.look(Math.atan2(v.x - hero.x, v.z - hero.z), 0.1);
      this.next();
    };
    this.scene(go);
    this.talk([['titan', 'mx_l_w1'], ['ido', 'mx_l_w2'], ['titan', 'mx_l_w3']], () => this.ti.give('pulse', () => this.at(0.5, go)));
  },
  b_pulse(retry) {
    const c = this.ctx; this.fightOn(true); c.hud.wave(t('mx_train'));
    this.obj('mx_o_pulse', 'mx_o_pulseS');
    if (!retry) this.say('titan', 'mx_l_p1');
    // Titan holds his fire: the three are Ido's. A hint if nothing happens; after a long while Titan takes them after all
    const k0 = this.cnt.heroKill || 0, r = this.run;
    this.at(22, () => { if (r === this.run && this.step === 'pulse' && (this.cnt.heroKill || 0) === k0) this.say('titan', this.tk('mx_l_p4S')); });
    this.at(45, () => { if (r === this.run && this.step === 'pulse' && this.ti && this.ti.hold) this.ti.hold(false); });
    this.runWave({ name: 'first', groups: [{ kind: 'scout', n: 3, target: 'hero', gap: 1.6, from: 'village' }] }, () => {
      this.talk((this.cnt.heroKill || 0) - k0 >= 2 ? [['ido', 'mx_l_p2'], ['titan', 'mx_l_p3']] : [['titan', 'mx_l_p5']], () => this.next());
    });
  },
  b_boots() {
    const c = this.ctx, hero = c.hero; this.fight = true;
    this.obj('mx_o_boots', 'mx_o_bootsS'); this.say('titan', 'mx_l_b1');
    this.at(0.6, () => this.ti.give('boots', () => {
      const base = this.cnt.jet || 0; this._hoverT = 0;
      this.when(() => (this.cnt.jet || 0) > base && this._hoverT > 0.6, () => this.talk([['ido', 'mx_l_b2'], ['titan', 'mx_l_b3']], () => this.next()), 20);
    }));
    if (hero.hp < hero.maxHp) hero.heal(hero.maxHp);
  },
  b_w1(retry) {
    const c = this.ctx; this.fightOn(true); this.waveN = 1; c.hud.wave(1, t('mx_wn1')); this.sfx('waveStart', 'horn', { vol: 0.8 }); this.obj('mx_o_w1');
    this.music('battle', 'drive', 1);
    if (retry) this.say('titan', 'mx_b_retry'); else this.talk([['titan', 'mx_l_1a'], ['ido', 'mx_l_1b']]);
    this.runWave(this.waveDef('w1'), () => { this.cleared(); this.talk([['titan', 'mx_l_1c']], () => this.breather(() => this.next(), 1.5)); });
  },
  // a lesson drill: keeps a few practice enemies on the field until done() says so
  drill(def, until, then, timeout) {
    const sw = this.ctx.swarm, D = () => (typeof def === 'function' ? def() : def); let lastSpawn = -9;
    sw.wave(D());
    this.when(() => { if (until()) return true; if (sw.alive() === 0 && sw.pending() === 0 && this.clock - lastSpawn > 4) { lastSpawn = this.clock; sw.wave(D()); } return false; }, then, timeout);
  },
  b_shield(retry) {
    const c = this.ctx; this.fightOn(true); c.hud.wave(t('mx_train')); this.waveN = 1;
    this.obj('mx_o_shield', 'mx_o_shieldS');
    // two practice scouts close in front: they open fire from their first second (the gun glows, then three bolts, every ~2 s)
    // and take a while to shoot down; Titan holds his fire. One block, then the parry; done on a parry (or plenty of blocks)
    const hero = c.hero, def = () => {
      const v = c.world.points.village, a = Math.atan2(v.x - hero.x, v.z - hero.z), gy = c.groundY(hero.x, hero.z);
      return { name: 'drill', groups: [{ kind: 'scout', n: 2, target: 'hero', gap: 0.8, from: { x: hero.x + Math.sin(a) * 28, y: gy + 17, z: hero.z + Math.cos(a) * 28 }, opts: { cd: 0.5 } }] };
    };
    const lesson = () => {
      const bP = this.cnt.parry || 0, bB = this.cnt.block || 0; let stage = 0;
      this.drill(def, () => {
        if ((this.cnt.parry || 0) > bP) return true;
        const b = (this.cnt.block || 0) - bB;
        if (stage === 0 && b >= 1) { stage = 1; this.say('titan', 'mx_l_s5'); this.obj('mx_o_parry', 'mx_o_parryS'); }
        return b >= 8;
      }, () => this.talk((this.cnt.parry || 0) > bP ? [['ido', 'mx_l_s2'], ['titan', 'mx_l_s3']] : [['titan', 'mx_l_s4']], () => this.next()), 42);
    };
    if (c.hero.has('shield')) { if (retry) this.say('titan', 'mx_b_retry'); lesson(); }
    else { this.say('titan', 'mx_l_s1'); this.at(0.5, () => this.ti.give('shield', lesson)); }
  },
  b_w2(retry) {
    const c = this.ctx; this.fightOn(true); this.waveN = 2; c.hud.wave(2, t('mx_wn2')); this.sfx('waveStart', 'horn', { vol: 0.8 }); this.obj('mx_o_w2', 'mx_o_townS');
    this.townOn = true; this.townQ = -1; this.music('battle', 'drive', 2);
    if (retry) this.say('titan', 'mx_b_retry'); else this.talk([['titan', 'mx_l_2a'], ['ido', 'mx_l_2b']]);
    this.runWave(this.waveDef('w2'), () => { this.cleared(); this.talk([['titan', 'mx_l_2c']], () => this.breather(() => this.next(), 1.5)); });
  },
  b_missiles(retry) {
    const c = this.ctx; this.fightOn(true); c.hud.wave(t('mx_train'));
    this.obj('mx_o_msl', 'mx_o_mslS');
    const lesson = () => {
      const b = this.cnt.missiles || 0;
      this.drill({ name: 'drill', groups: [{ kind: 'scout', n: 5, target: 'hero', gap: 0.35, from: 'village' }] },
        () => (this.cnt.missiles || 0) > b,
        () => this.talk([['ido', 'mx_l_m2'], ['titan', 'mx_l_m3']], () => this.next()), 26);
    };
    if (c.hero.has('missiles')) { if (retry) this.say('titan', 'mx_b_retry'); lesson(); }
    else { this.say('titan', 'mx_l_m1'); this.at(0.5, () => this.ti.give('missiles', lesson)); }
  },
  b_w3(retry) {
    const c = this.ctx; this.fightOn(true); this.waveN = 3; c.hud.wave(3, t('mx_wn3')); this.sfx('waveStart', 'horn', { vol: 0.8 }); this.obj('mx_o_w3', 'mx_o_w3S'); this.townOn = true;
    this.music('battle', 'drive', 2);
    if (retry) this.say('titan', 'mx_b_retry'); else this.say('titan', 'mx_l_3a');
    this.runWave(this.waveDef('w3'), () => { this.cleared(); this.talk([['ido', 'mx_l_3b'], ['titan', 'mx_l_3c']], () => this.breather(() => this.next(), 1.5)); });
  },
  b_beam(retry) {
    const c = this.ctx, hero = c.hero; this.fightOn(true); c.hud.wave(t('mx_train')); this.townOn = true;
    this.obj('mx_o_beam', 'mx_o_beamS');
    const lesson = () => {
      hero.addUlt(1); const b = this.cnt.ult || 0;
      this.drill({ name: 'drill', groups: [{ kind: 'walker', n: 4, target: 'hero', gap: 0.5 }] },
        () => (this.cnt.ult || 0) > b,
        () => this.at(2.5, () => this.talk([['ido', 'mx_l_r2'], ['titan', 'mx_l_r3']], () => this.next())), 28);
    };
    if (hero.has('beam')) { if (retry) this.say('titan', 'mx_b_retry'); lesson(); }
    else { this.say('titan', 'mx_l_r1'); this.at(0.5, () => this.ti.give('beam', lesson)); }
  },
  b_w4(retry) {
    const c = this.ctx; this.fightOn(true); this.waveN = 4; c.hud.wave(4, t('mx_wn4')); this.sfx('waveStart', 'horn', { vol: 0.8 }); this.obj('mx_o_w4', 'mx_o_w4S'); this.townOn = true;
    this.music('battle', 'drive', 2);
    if (retry) this.say('titan', 'mx_b_retry'); else this.say('titan', 'mx_l_4a');
    this.runWave(this.waveDef('w4'), () => { this.bossBar = null; c.hud.boss(null); this.cleared(); this.talk([['titan', 'mx_l_4c'], ['ido', 'mx_l_4d']], () => this.breather(() => this.next(), 2)); });
    this.at(0.5, () => { this.bossBar = 'elite'; });
  },
  b_boss(retry) {
    const c = this.ctx, sw = c.swarm; this.fightOn(true); this.waveN = 5; c.hud.wave(5, t('mx_wn5')); this.sfx('waveStart', 'horn', { vol: 0.8 }); this.townOn = true;
    this.obj('mx_o_boss', 'mx_o_bossS'); this.music('battle', 'drive', 3); this.assembled = false;
    if (sw.boss) sw.clear();
    sw.spawn('mothership', { arrive: !retry, pods: 6, podHp: 380 }); const B = sw.boss;   // tougher pods: the fight outlasts its scenes
    if (!B) { this.beat(this.BEATS.indexOf('finale')); return; }
    B.autoDoom = true; B.autoOpen = false; B.chargeRate = 1 / 22; B.rainOnDeath = true;   // the beam on the village builds where it can be seen (and heard: mx_l_5b) before Titan falls if (B.escorts) Object.assign(B.escorts, { every: 13, n: 2, max: 4 });
    this.bossBar = 'mother';
    if (retry) this.say('titan', 'mx_b_retry'); else this.talk([['titan', 'mx_l_5a']]);
    const t1 = this.clock; let warned = false;
    this.when(() => {
      if (!warned && B.charge > 0.42) { warned = true; this.bark('titan', 'mx_l_5b', 1); }
      return B.phase >= 1 && (B.pods.length <= 4 || B.charge >= 0.8 || this.clock - t1 > 80);
    }, () => this.titanFall());
  },
  titanFall() {
    const c = this.ctx, sw = c.swarm, B = sw.boss, hero = c.hero, ti = this.ti; if (!B) { this.next(); return; }
    this.fight = false; this.step = 'titanFall'; hero.invuln = true; hero.enable(false); if (hero.state === 'beam' && hero.endBeam) hero.endBeam(); if (hero.state === 'down') hero.revive(1);
    if (B.doom) B.cancelDoom(); B.autoDoom = false; Object.assign(sw.tune, { aggro: 0.15, dmg: 0, town: 0 });
    if (ti.hold) ti.hold(false);
    // staged on the clean hilltop (a white flash hides the move): Ido faces the mothership, Titan steps in between
    if (c.fx.flash) c.fx.flash(0xffffff, 0.6);
    const hp = c.world.points.hilltop, a = Math.atan2(B.x - hp.x, B.z - hp.z), dx = Math.sin(a), dz = Math.cos(a), px = dz, pz = -dx;
    const gy = c.groundY(hp.x, hp.z), tx = hp.x + dx * 2.4, tz = hp.z + dz * 2.4, mx = (hp.x + tx) / 2, mz = (hp.z + tz) / 2;
    hero.teleport(hp.x, hp.z, a); hero.look(a, -0.25); hero.setPose(null);
    ti.mode('script'); ti.place(tx, tz, a); ti.face(tx + dx * 20, tz + dz * 20);
    // the doom lands well beyond Titan: a slim beam with no fireballs, his shield is what we see
    B.fireDoom({ target: { x: tx + dx * 9, z: tz + dz * 9 }, dmg: 0, heroDmg: 0, radius: 4, windup: 1.3, hold: 1.9, quiet: true, width: 4 });
    this.say('titan', 'mx_l_f1'); ti.shield(3.4);
    // side-on and a little above the pair, from the side that sees both
    const P = { x: mx, y: gy + 1.4, z: mz }, cam = this.clearCam(P, [[px, pz], [-px, -pz], [px - dx * 0.7, pz - dz * 0.7], [-px - dx * 0.7, -pz - dz * 0.7], [-dx, -dz]], 8, 1.3);
    this.shot({ from: cam, to: { x: cam.x + (mx - cam.x) * 0.12, y: cam.y - 0.2, z: cam.z + (mz - cam.z) * 0.12 }, look: { x: mx, y: gy + 1.2, z: mz }, look2: { x: mx + dx * 2, y: gy + 2.2, z: mz + dz * 2 }, fov: 52, dur: 3.2 });
    let gone = false;
    const go = () => { if (gone) return; gone = true; this.sceneDone(); if (!ti.downed) ti.down(); hero.setPose(null); this.assemble(); };
    this.scene(go);
    this.at(3.2, () => {
      // the aftermath: the smoke is gone, Titan on one knee, Ido kneels beside him
      ti.down(); this.sfx('heroDown', 'crash', { vol: 0.7 }); if (c.fx.clear) c.fx.clear();
      const kx = tx - dx * 0.9 + px * 1.1, kz = tz - dz * 0.9 + pz * 1.1;
      hero.teleport(kx, kz, Math.atan2(tx - kx, tz - kz)); hero.setPose('kneel');
      const m2 = { x: (kx + tx) / 2, y: gy + 0.9, z: (kz + tz) / 2 };
      const cam2 = this.clearCam(m2, [[dx + px * 0.9, dz + pz * 0.9], [dx - px * 0.9, dz - pz * 0.9], [px, pz], [-px, -pz]], 4.6, 0.8);
      this.shot({ from: cam2, to: { x: cam2.x + (m2.x - cam2.x) * 0.18, y: cam2.y - 0.15, z: cam2.z + (m2.z - cam2.z) * 0.18 }, look: m2, fov: 46, dur: 8 });
      this.talk([['ido', 'mx_l_f2'], ['titan', 'mx_l_f3'], ['titan', 'mx_l_f4'], this.tokens.length ? ['ido', 'mx_l_f5'] : ['titan', 'mx_l_f6']], go);
    });
  },
  assemble() {
    const c = this.ctx, hero = c.hero, A = c.allies, ids = this.ALLY_IDS, P = c.world.points;
    this.step = 'assemble';
    let gone = false;
    const go = () => { if (gone) return; gone = true; this.sceneDone(); if (!A.assemble && !(this.ghosts && this.ghosts.length)) ids.forEach((id, i) => this.ghostOpen(id, i)); this.cut('team', () => this.afterTeam()); };
    this.scene(go);
    if (c.fx.flash) c.fx.flash(0xb48cff, 0.6); this.sfx('variantJoin', 'star', { vol: 0.8 });
    // staged on the hilltop, Ido facing the portals' arc (hidden by the flash), Titan down beside him
    const ap = P.alliesPortals, cx = ap.reduce((s, p) => s + p.x, 0) / ap.length, cz = ap.reduce((s, p) => s + p.z, 0) / ap.length, gy = c.groundY(cx, cz), hp = P.hilltop;
    const a = Math.atan2(cx - hp.x, cz - hp.z), dx = Math.sin(a), dz = Math.cos(a), px = dz, pz = -dx;
    hero.teleport(hp.x, hp.z, a); hero.enable(false); hero.setPose('cast');
    this.ti.place(hp.x - px * 2.2 - dx * 0.6, hp.z - pz * 2.2 - dz * 0.6, a + 0.6);
    const hy = c.groundY(hp.x, hp.z);
    this.shot({ from: { x: hp.x - dx * 4.5 + px * 3.6, y: hy + 2.1, z: hp.z - dz * 4.5 + pz * 3.6 }, to: { x: hp.x - dx * 5.5 + px * 3.0, y: hy + 2.4, z: hp.z - dz * 5.5 + pz * 3.0 }, look: { x: hp.x + dx * 9, y: gy + 2.2, z: hp.z + dz * 9 }, fov: 54, dur: 30 });
    if (A && typeof A.assemble === 'function') {
      // arrivals 2.6 s apart; each joke waits for the one before it, and the team cut comes once the last one has been read
      this.alliesCall('assemble', ids, (id, a) => { if (gone) return; this.say(id, 'mx_j_' + id); if (a) this.tokenBolt(a.x, (a.y || 0) + 1.2, a.z, this.ACC[id]); }, () => this.at(Math.max(1.2, this._subEnd - this.clock + 0.2), go), { gap: 2.6 });
      this.at(ids.length * 5 + 8, go);
    } else {
      ids.forEach((id, i) => this.at(0.5 + i * 2.1, () => { this.ghostOpen(id, i); this.say(id, 'mx_j_' + id); const g = this.ghosts[this.ghosts.length - 1]; if (g) this.tokenBolt(g.x, g.y, g.z, this.ACC[id]); }));
      this.at(0.5 + ids.length * 2.1 + 1.2, go);
    }
  },
  // a token leaves Ido's hand for every Ido that comes through
  tokenBolt(x, y, z, col) {
    const c = this.ctx, h = c.hero; if (!c.fx.lightning || !Number.isFinite(x)) return;
    const m = h.muzzle({}); c.fx.lightning(m.x, m.y + 0.3, m.z, x, y, z, { color: col || 0xffd23f, dur: 0.5 });
    if (c.fx.spark) c.fx.spark(m.x, m.y + 0.3, m.z, 10, col || 0xffd23f); this.sfx('tokenGet', 'coin', { vol: 0.5 });
  },
  afterTeam() {
    const c = this.ctx; this.assembled = true;
    this.ti.up(); this.ti.mode('fight'); c.hero.setPose(null);
    this.alliesCall('setMode', 'fight');
    this.beat(this.BEATS.indexOf('boss2'));
    this.say('titan', 'mx_l_t1');
  },
  b_boss2(retry) {
    const c = this.ctx, sw = c.swarm; this.fightOn(true); this.waveN = 5; c.hud.wave(5, t('mx_wn5')); this.sfx('waveStart', 'horn', { vol: 0.8 }); this.townOn = true; this.bossBar = 'mother';
    if (retry || !sw.boss) {
      if (sw.boss) sw.clear();
      sw.spawn('mothership', { arrive: false, pods: Math.max(1, this.cp ? this.cp.pods : 4), podHp: 230 });
      this.say('titan', 'mx_b_retry');
      if (!(c.allies && c.allies.assemble) && !(this.ghosts && this.ghosts.length)) this.ALLY_IDS.forEach((id, i) => this.ghostOpen(id, i));
      this.alliesCall('setMode', 'fight');
    }
    const B = sw.boss; if (!B) { this.next(); return; }
    B.autoDoom = true; B.autoOpen = false; B.chargeRate = 1 / 36; B.charge = Math.max(0.35, Math.min(B.charge || 0, 0.5));   // the beam on the village winds up once more: the stake of the last pods
    let n0 = -1;
    this.when(() => { const n = B.pods.length; if (n !== n0) { n0 = n; this.obj('mx_o_pods', 'mx_o_bossS', { n }); } return B.phase >= 2 || n === 0; }, () => this.next());
  },
  b_finale() {
    const c = this.ctx, sw = c.swarm, B = sw.boss, hero = c.hero; this.townOn = true;
    this.fight = false; hero.invuln = true; this._firing = false; this.finTarget = null;
    if (!B || !B.core) { this.victory(); return; }
    if (B.doom) B.cancelDoom(); B.autoDoom = false; B.autoOpen = false;
    if (hero.state === 'beam' && hero.endBeam) hero.endBeam();   // a beam still running from the fight is not the finale's
    if (hero.state === 'down') hero.revive(1);
    // the climax is played on the clean hilltop (a white flash hides the move), Ido looking up at the core
    { const hp = c.world.points.hilltop, a = Math.atan2(B.x - hp.x, B.z - hp.z), ty = (B.core && Number.isFinite(B.core.y) ? B.core.y : B.y) - (c.groundY(hp.x, hp.z) + 1.6);
      if (c.fx.flash) c.fx.flash(0xffffff, 0.6); hero.teleport(hp.x, hp.z, a); hero.look(a, -Math.atan2(ty, Math.hypot(B.x - hp.x, B.z - hp.z))); }
    this.subClear(); this.say('titan', 'mx_l_x1');
    this.at(1.0, () => { if (!B.open && B.openCore) B.openCore(); });
    if (!hero.has('beam')) hero.give('beam', true);
    hero.ult = 0.99; hero.enable(true); this.obj('mx_o_final', 'mx_o_finalS');
    const bU = this.cnt.ultNotReady || 0, bF = this.cnt.ult || 0;
    this.at(2.0, () => this.when(() => (this.cnt.ultNotReady || 0) > bU || (this.cnt.ult || 0) > bF || hero.state === 'beam', () => this.fireFinal(), 9));
  },
  fireFinal() {
    if (this._firing) return; this._firing = true;
    const c = this.ctx, sw = c.swarm, B = sw.boss, hero = c.hero, core = B && B.core;
    if (!core || !core.alive) { this.coreBlown(); return; }
    if (!B.open && B.openCore) B.openCore();
    this.finTarget = core; this.obj('');
    this.say('ido', 'mx_l_x2');
    this.ti.channel(true); this.alliesCall('channel', true); this.ghostsChannel(true);
    if (hero.state === 'beam' && hero.endBeam) hero.endBeam();   // the player's own R: the scripted beam takes over at once
    if (!hero.megaBeam({ target: core, power: 1.6, dur: 5, color: 0xffffff })) { hero.revive(1); this.at(0.4, () => { this._firing = false; this.fireFinal(); }); return; }
    this.when(() => !B.core || !core.alive || B.phase >= 3, () => this.coreBlown(), 6.5);
    this.at(6.6, () => { if (core.alive) { if (B.openCore && !B.open) B.openCore(); c.hurt(core, core.hp + 1, { src: hero, kind: 'beam', x: core.x, y: core.y, z: core.z }); } });
  },
  coreBlown() {
    if (this.step === 'blown' || this.step === 'victory') return; this.step = 'blown';
    const c = this.ctx, H = this.H, sw = c.swarm;
    this.ti.channel(false); this.alliesCall('channel', false); this.ghostsChannel(false); this.finTarget = null;
    H.timeScale = 0.35; if (c.fx.flash) c.fx.flash(0xffffff, 0.5);
    this.at(1.5, () => { H.timeScale = 1; });
    this.at(1.0, () => this.talk([['ido', 'mx_l_x3'], ['titan', 'mx_l_x4']]));
    this.when(() => !sw.boss || sw.boss.phase >= 4, () => this.at(1.5, () => this.victory()), 10);
  },
  victory() {
    if (this.step === 'victory' || this.step === 'outro' || this.step === 'home' || this.step === 'results') return;
    const c = this.ctx, H = this.H; this.step = 'victory'; this.fight = false; this.waveLive = false; H.timeScale = 1;
    this.st.town = c.world.townHp(); this.st.done = true;
    c.hud.wave(null); c.hud.boss(null); this.bossBar = null; this.obj(''); this.townOn = false; c.hud.town(false);
    c.hero.invuln = true; c.hero.enable(false); this.waveN = 5; this.barks(false); this.subClear();
    { // from high on the hill, over the allies' heads, down onto the village as the sky clears
      const P = c.world.points, hp = P.hilltop, v = P.village, gh = c.groundY(hp.x, hp.z), gv = c.groundY(v.x, v.z), a = Math.atan2(v.x - hp.x, v.z - hp.z), dx = Math.sin(a), dz = Math.cos(a);
      this.shot({ from: { x: hp.x - dx * 3 + dz * 6, y: gh + 10, z: hp.z - dz * 3 - dx * 6 }, to: { x: hp.x + dx * 4 + dz * 4, y: gh + 8.5, z: hp.z + dz * 4 - dx * 4 }, look: { x: v.x, y: gv + 16, z: v.z }, look2: { x: v.x, y: gv + 5, z: v.z }, fov: 50, dur: 4.8 });
    }
    // the sky clears
    if (c.world.fadeTime) c.world.fadeTime('noon', 7); if (c.world.setSmoke) c.world.setSmoke(-0.4);
    HHud.banner(t('mx_saved'), t('mx_savedSub'), '', 3.4); this.music('triumph', 'free', 2); this.sfx('victory', 'missionComplete');
    this.at(4.6, () => this.outro());
  },
  outro() {
    const c = this.ctx, hero = c.hero, P = c.world.points, HL = P.heroLine; this.step = 'outro';
    let gone = false; const go = () => { if (gone) return; gone = true; this.sceneDone(); this.home(); };
    this.scene(go);
    HHud.fade(1, 0.6);
    this.at(0.7, () => {
      hero.enable(false); const sp = HL.spots, s2 = sp[3] || sp[0], s3 = sp[4] || sp[1] || s2;
      hero.teleport(s2.x, s2.z, s2.h || 0); hero.setPose('victory');
      this.ti.up(); this.ti.mode('script'); this.ti.place(s3.x, s3.z, s3.h || 0); this.ti.visor(true);
      if (!this.alliesCall('lineup', () => {}, { instant: true })) { /* stand-ins stay in their portals */ }   // under the fade: nobody walks through the shot
      const cm = HL.cam, mx = (s2.x + s3.x) / 2, mz = (s2.z + s3.z) / 2, bl = Math.hypot(cm.x - mx, cm.z - mz) || 1, ux = (cm.x - mx) / bl, uz = (cm.z - mz) / bl, ly = c.groundY(mx, mz);
      const at = (d, h) => { const x = mx + ux * d, z = mz + uz * d; return { x, y: Math.max(ly + h, c.groundY(x, z) + 0.45), z }; };
      this.shot({ from: at(10.5, 1.9), to: at(5, 1.0), look: { x: mx, y: ly + 1.45, z: mz }, look2: { x: mx, y: ly + 1.75, z: mz }, fov: 46, dur: 16 });
      HHud.fade(0, 0.8);
      this.at(1.2, () => this.talk([['king', 'mx_g_king'], ['striker', 'mx_g_striker'], ['blaze', 'mx_g_blaze'], ['ceo', 'mx_g_ceo'], ['titan', 'mx_l_o1'], ['ido', 'mx_l_o2'], ['titan', 'mx_l_o3']], () => {
        this.alliesCall('dismiss', () => {}); this.ghostsEnd(false); this.ti.leave();
        this.at(2.6, () => { HHud.fade(1, 0.8); this.at(1, go); });
      }));
    });
  },
  home() {
    const c = this.ctx, w = c.world, sw = c.swarm, hero = c.hero, P = w.points; this.step = 'home';
    HHud.fade(1, 0); this.endShot(); c.hud.show(false); this.subClear(); this.finTarget = null;
    sw.clear(true); if (c.fx.clear) c.fx.clear(true); this.cellsClear(); this.ghostsEnd(true);
    if (this.ti) { if (this.ti.real) { this.alliesCall('setMode', 'idle'); const R = this.ti.real; if (R.rig && R.rig.group) R.rig.group.visible = false; } else if (this.ti.rig) { this.ti.rig.group.visible = false; this.ti.gone = true; } }
    if (c.allies && Array.isArray(c.allies.list)) for (const a of c.allies.list) if (a && a.rig && a.rig.group) a.rig.group.visible = false;
    w.repairAll(1); w.setTime('dusk'); if (w.setSmoke) w.setSmoke(-1); if (c.fx.relight) c.fx.relight();
    for (const g of ['boots', 'shield', 'missiles', 'beam']) hero.take(g);
    if (hero.state === 'down' || !hero.alive) hero.revive(1); else hero.heal(hero.maxHp); hero.setPose(null); hero.invuln = true;
    const rp = P.roadPath, a = rp[rp.length - 1], b = rp[Math.max(0, rp.length - 6)];
    hero.teleport(a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z)); hero.enable(true);
    this.obj('mx_o_home');
    HHud.fade(0, 1.4); HHud.banner(t('mx_home'), t('mx_homeSub'), '', 4.2);
    this.music('village', 'free', 0); if (window.HAudio && HAudio.ambience) HAudio.ambience(0.5, { rain: 0, wind: 0.3, birds: 1, crickets: 1 });
    this.at(4, () => this.talk([['ido', 'mx_l_h1']], () => {
      const m = hero.muzzle({}); if (c.fx.spark) c.fx.spark(m.x, m.y, m.z, 18, 0x4da3ff); this.sfx('pulse', 'pop', { vol: 0.4 });
      this.at(0.8, () => this.talk([['ido', 'mx_l_h2'], ['ido', 'mx_l_h3']], () => this.at(1.2, () => { HHud.fade(1, 1); this.at(1.1, () => this.results()); })));
    }));
  },
  cleared() { const c = this.ctx; if (c.hud.pop) c.hud.pop(t('mx_cleared'), '#5cf2a8'); this.sfx('waveClear', 'checkpoint', { vol: 0.7 }); },

  /* ======================================================================= fail / retry */
  failTown() {
    const c = this.ctx; if (this.failing || !c || !this.cp) return;
    this.failing = true; this.fight = false; this.waveLive = false;
    this.run++; this.jobs = []; this.waits = []; this.sceneDone(); this.endShot();
    c.hero.enable(false); c.hero.invuln = true; this.subClear();
    this.st.retries++;
    HHud.banner(t('mx_lost'), t('mx_lostSub'), 'wasted', 2.8); this.sfx('houseCollapse', 'wasted', { vol: 0.8 });
    if (window.HAudio) HAudio.musicIntensity(0);
    this.at(2.3, () => HHud.fade(1, 0.6));
    this.at(3.0, () => { this.failing = false; this.restore(); this.at(0.2, () => HHud.fade(0, 0.6)); });
  },
  restore() {
    const c = this.ctx, cp = this.cp, H = this.H; if (!c || !cp) return;
    const w = c.world, sw = c.swarm, hero = c.hero, hp = w.points.hilltop;
    this.run++; this.jobs = []; this.waits = []; this.sceneDone(); this.endShot(); H.timeScale = 1; this._firing = false; this.finTarget = null;
    sw.clear(); if (c.fx.clear) c.fx.clear(); this.cellsClear();
    // the village as it was when the beat started, and never below 60 %
    w.houses.forEach((h, i) => { const s = cp.houses[i]; if (s > 0) { h.repair(1); h.ent.hp = s; } });
    if (w.townHp() < 0.6) for (const h of w.houses) if (h.state !== 'ruined') h.repair(0.3);
    this.st.score = cp.score; this.st.kills = cp.kills; c.hud.score(this.st.score);
    hero.teleport(hp.x, hp.z, hp.h); hero.revive(1); hero.ult = cp.ult; hero.setPose(null);
    if (this.ti) { this.ti.up(); const a = hp.h + 1.3; this.ti.place(hp.x + Math.sin(a) * 3, hp.z + Math.cos(a) * 3, hp.h); this.ti.mode('fight'); this.ti.channel(false); }
    this.ghostsChannel(false);
    if (window.HAudio) HAudio.musicIntensity(this.waveN >= 4 ? 3 : 2);
    this.beat(cp.bi, true);
  },

  /* ======================================================================= results */
  results() {
    const H = this.H, c = this.ctx, s = this.st; if (!H || !c) return;
    this.step = 'results'; this.fight = false; this.sceneDone(); c.hero.enable(false); this.subClear(); this.obj('');
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
    HHud.fade(0, 0.6);
    const town = Math.max(0, Math.min(1, s.town || 0)), sec = Math.max(0, s.time || 0), hs = c.hero.stats || {};
    const tokens = s.tokens || 0, parries = hs.parries || 0;
    const bTown = Math.round(town * 100) * 100, bTok = tokens * 500, bTime = Math.round(Math.max(0, 900 - sec) * 5), bPar = parries * 50, bPen = s.downs * 300 + s.retries * 500;
    const score = Math.max(0, Math.round(s.score + bTown + bTok + bTime + bPar - bPen));
    const rank = town >= 0.85 && s.downs === 0 && s.retries === 0 ? 'S' : town >= 0.7 && s.downs <= 2 && s.retries <= 1 ? 'A' : town >= 0.5 ? 'B' : 'C';
    let best = 0, bestRank = '', isNew = false;
    try {
      best = +(localStorage.getItem('kotc_multi_best') || 0); bestRank = localStorage.getItem('kotc_multi_rank') || '';
      localStorage.setItem('kotc_multi_done', '1');
      if (score > best) { localStorage.setItem('kotc_multi_best', String(score)); isNew = best > 0; best = score; }
      if (!bestRank || 'SABC'.indexOf(rank) < 'SABC'.indexOf(bestRank)) { localStorage.setItem('kotc_multi_rank', rank); bestRank = rank; }
      const bt = +(localStorage.getItem('kotc_multi_time') || 0); if (!bt || sec < bt) localStorage.setItem('kotc_multi_time', String(Math.round(sec)));
    } catch (e) {}
    const mm = Math.floor(sec / 60), ss = String(Math.floor(sec % 60)).padStart(2, '0'), num = n => Math.round(n).toLocaleString('en-US');
    const el = document.createElement('section'); el.className = 'screen dim mx-res'; el.id = 'hresults'; el.style.zIndex = 9;
    el.innerHTML = `<div class="panel"><h2 class="mx-rt">${t('mx_resTitle')}</h2><p>${t('mx_resText')}</p>
      <p class="mx-bd">${[[t('mx_r_battle'), s.score], [t('mx_r_town'), bTown], [t('mx_r_tokens'), bTok], [t('s_time'), bTime], [t('mx_r_parry'), bPar], [t('mx_r_downs') + ' / ' + t('mx_r_retries'), -bPen]].filter((r, i) => i < 2 || r[1]).map(r => `<span>${r[0]} <b dir="ltr">${r[1] < 0 ? '−' + num(-r[1]) : (r !== undefined && r[0] === t('mx_r_battle') ? '' : '+') + num(r[1])}</b></span>`).join(' · ')}</p>
      <div class="mx-rank mx-rk-${rank}"><b>${rank}</b><div><small>${t('mx_r_rank')}</small><span>${t('mx_rk_' + rank)}</span></div><div class="mx-sc"><small>${t('mx_r_score')}${isNew ? ' · <em>' + t('mx_r_new') + '</em>' : ''}</small><span dir="ltr">${num(score)}</span></div></div>
      <div class="statlist"><div><span>${t('s_time')}</span><b dir="ltr">${mm}:${ss}</b></div><div><span>${t('mx_r_saucers')}</span><b dir="ltr">${s.kills}</b></div>
      <div><span>${t('mx_r_town')}</span><b dir="ltr">${Math.round(town * 100)}%</b></div><div><span>${t('mx_r_tokens')}</span><b dir="ltr">${tokens} / 5</b></div>
      <div><span>${t('mx_r_parry')}</span><b dir="ltr">${parries}</b></div><div><span>${t('mx_r_downs')}</span><b dir="ltr">${s.downs}</b></div>
      <div><span>${t('mx_r_retries')}</span><b dir="ltr">${s.retries}</b></div><div><span>${t('mx_r_best')}</span><b dir="ltr">${num(best)}${bestRank ? ' · ' + bestRank : ''}</b></div></div>
      <button class="btn big" type="button" data-a="again">${t('mx_again')}</button><button class="btn" type="button" data-a="menu">${t('mx_menu')}</button></div>`;
    H.stage.appendChild(el);
    this.st.final = score; this.st.rank = rank;
    this.sfx('missionComplete', 'star', { vol: 0.8 });
    el.querySelector('[data-a=again]').addEventListener('click', () => { const o = H.opts; el.remove(); H.stop(); Heist.start(o); });
    el.querySelector('[data-a=menu]').addEventListener('click', () => { el.remove(); H.quit(); });
    setTimeout(() => { const b = el.querySelector('[data-a=again]'); if (b && el.isConnected) b.focus(); }, 60);
  },

  /* ======================================================================= UI */
  ui() {
    if (!document.getElementById('mx-style')) { const st = document.createElement('style'); st.id = 'mx-style'; st.textContent = this.CSS; document.head.appendChild(st); }
    const host = HHud.el || (this.H && this.H.stage); if (!host) return;
    const root = document.createElement('div'); root.className = 'mx-root';
    root.innerHTML = '<div class="mx-bar mx-top"></div><div class="mx-bar mx-bot"></div><button class="btn ghost mx-skip" type="button" hidden></button>';
    host.insertBefore(root, host.firstChild);
    const skip = root.querySelector('.mx-skip'); skip.textContent = t('mx_skip') + (Input.touchMode ? ' ›' : ' ⏎');
    skip.addEventListener('click', (e) => { e.stopPropagation(); this.skipScene(); });
    this.$ = { root, skip };
    if (HHud.el) HHud.el.classList.add('mx-on');
  },
  CSS: `
  #hhud.mx-on .hh-tr, #hhud.mx-on .hh-bl, #hhud.mx-on .hh-obj, #hhud.mx-on .hh-speed, #hhud.mx-on .hh-radar, #hhud.mx-on .hh-help, #hhud.mx-on .hh-prompt { display:none !important; }
  .mx-root { position:absolute; inset:0; pointer-events:none; }
  .mx-bar { position:absolute; left:0; right:0; height:0; background:#000; transition:height .6s ease; }
  .mx-top { top:0; } .mx-bot { bottom:0; }
  #hhud.mx-cine .mx-bar { height:8.5%; }
  #hhud.mx-on.mx-cine .mh-sub { bottom:1.5%; }   /* in a scene the lines sit on the letterbox bar, off the actors */
  .mx-skip { position:absolute; bottom:calc(8.5% + 14px); inset-inline-end:26px; pointer-events:auto; font-size:calc(15px * var(--u, 1)); padding:7px 16px; opacity:.8; z-index:3; }
  .mx-skip:hover { opacity:1; }
  #hresults.mx-res { -webkit-backdrop-filter:none; backdrop-filter:none; background:radial-gradient(ellipse 70% 80% at 50% 50%, rgba(18,8,34,.55), rgba(6,3,14,.85)); }
  #hresults.mx-res .panel { width:820px; max-width:94%; max-height:96%; overflow:auto; padding:22px 32px 24px; border-color:rgba(180,140,255,.55); box-shadow:0 0 60px rgba(150,110,255,.25), inset 0 0 40px rgba(180,140,255,.07); }
  #hresults.mx-res h2.mx-rt { font-family:'Bebas Neue','Secular One',sans-serif; letter-spacing:3px; font-size:60px; font-weight:400; margin:0 0 4px; color:#c9a8ff; text-shadow:0 0 24px rgba(150,110,255,.6), 0 4px 0 rgba(0,0,0,.6); }
  #hresults.mx-res p { margin:0 0 12px; }
  #hresults.mx-res .mx-rank { display:flex; align-items:center; gap:16px; margin:4px 0 12px; padding:10px 16px; border-radius:16px; background:rgba(255,255,255,.05); border:1px solid rgba(255,255,255,.12); text-align:start; }
  #hresults.mx-res .mx-rank > b { flex:none; width:64px; height:64px; border-radius:50%; display:grid; place-items:center; font:400 46px/1 'Bebas Neue','Secular One',sans-serif; color:#120a20; background:#b48cff; box-shadow:0 0 22px rgba(180,140,255,.7); }
  #hresults.mx-res .mx-rk-S > b { background:#ffd23f; box-shadow:0 0 26px rgba(255,210,63,.8); }
  #hresults.mx-res .mx-rk-A > b { background:#5cf2a8; box-shadow:0 0 22px rgba(92,242,168,.6); }
  #hresults.mx-res .mx-rk-C > b { background:#9aa3b5; box-shadow:none; }
  #hresults.mx-res .mx-rank small { display:block; color:var(--muted); font-size:13px; }
  #hresults.mx-res .mx-rank span { display:block; font-weight:800; font-size:20px; color:#fff; }
  #hresults.mx-res .mx-rank .mx-sc { margin-inline-start:auto; text-align:end; }
  #hresults.mx-res .mx-rank .mx-sc span { font:400 38px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:1px; color:#c9a8ff; }
  #hresults.mx-res .mx-rank em { font-style:normal; color:#ffd23f; font-weight:800; }
  #hresults.mx-res .statlist { margin:6px 0 16px; font-size:17px; }
  #hresults.mx-res .btn { margin:0 6px; }
  #stage.compact #hresults.mx-res .panel { padding:12px 18px 14px; }
  #stage.compact #hresults.mx-res h2.mx-rt { font-size:40px; }
  #hresults.mx-res p.mx-bd { font-size:14px; color:var(--muted); margin:-6px 0 8px; } #hresults.mx-res p.mx-bd b { color:#e8dcff; font-weight:800; }
  #stage.compact #hresults.mx-res p { font-size:13px; margin:0 0 4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  #stage.compact #hresults.mx-res p.mx-bd { font-size:12px; margin:0 0 4px; }
  #stage.compact #hresults.mx-res .mx-rank { margin:2px 0 6px; padding:6px 12px; }
  #stage.compact #hresults.mx-res .statlist { font-size:14px; margin:2px 0 8px; }
  `,
};
window.HMultiStory = HMultiStory;

// The chapter-4 loading screen: the chapter's own poster and a chapter-4 tip (wraps HHud.loading from here, so chapters 2-3 are untouched)
(function () {
  if (typeof HHud === 'undefined' || HHud._mxLoad) return;
  const base = HHud.loading; HHud._mxLoad = true;
  HHud.loading = function (on, title, text, tip, p) {
    const mx = !!(on && window.Heist && Heist.opts && Heist.opts.story === 'multi' && title !== ':(');
    if (mx && tip !== undefined && typeof t === 'function') tip = t(Input.touchMode ? 'mx_tipT' : 'mx_tip');
    base.call(this, on, title, text, tip, p);
    const l = this.$ && this.$.load; if (!l || !on) return;
    if (mx) l.style.backgroundImage = 'url(assets/multi_poster.jpg)';
  };
})();
