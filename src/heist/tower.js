/* HTower — chapter 3, mission 4 "LOS ANGELES", step A4: COBRA TOWER's top at sunset -> dusk (an HGun arena, three floors + the roof).
 *
 * API AS BUILT
 *   HTower.open(H, opts) -> true | false
 *     opts = { members: [id | { id, loadout }], loadouts: { id: [weapons] }, active: id, phase, quality, onDone(result), onFail(kind, retry) }
 *     needs a running Heist (H.renderer, H.T), HGun and HLAKit (HModels for people / gas cylinders; HFly for the real helicopters, else
 *     in-module stand-ins with the same rig shape). Remembers H.interior / H.state, puts them back in close() (null -> 'play').
 *     Pushes one entry on H.mods (created if missing; removed on close). Never touches localStorage. Calls H.renderer.compile at the end.
 *     Loadouts: opts.loadouts / members[i].loadout, else HGun.LOADOUT.crate.
 *   HTower.close() / stop()   idempotent, safe after Heist.stop()          .active  .phase  .result  .PLAN  .T = { fast, bot, god }
 *   test hooks: goto(phase), win(), lose(kind), shot(name), setQuality(q), retry(), debug()
 *   phases: 'hoist' (film: the cage climbs the east face to floor 58; Enter / Space / the button skip it) -> 'floor58' -> 'floor59'
 *           -> 'floor60' -> 'pad' (the Queen runs to her second helicopter and leaves under fire) -> 'board' (untie four straps,
 *           everyone near NESHER, E at the pilot's door -> finale film) -> 'done'
 *   fail: only a wipe (kind 'wipe'). onFail(kind, retry), or without it retry after 2 s; retry restores the phase's snapshot.
 *   After 2 wipes on one phase the retry eases off: HGun.ease(0.8) (0.7 from the 4th) + a one-line hint (tw_hint / tw_hintT:
 *   cover, ability, T for Yoav); a fresh phase clears both.
 *   result -> onDone: { ok, time, retries, phase, stats (HGun.stats()), kills, downs, accuracy, loadouts, unlocked,
 *                       overwatch: { marks, shots, kills }, queenHeli: { damage 0..1 }, hazards: { glass, gas }, falls, tagged, pilot }
 *   PLAN = { size, origin (map x, z of HLA.LM.tower), base (world y of floor 58 = 230.8), floorY, padH,
 *            points: { pad, padH, hoist, floorY, core, coreStair, scaffold, ramp, crane, craneTop, overwatch, mast, queenHeli, nesher },
 *            floorplate, core, stair, roofSouth, pad, hoistCage, overwatchBox }
 *          arena-local metres: y 0 = floor 58's slab top, floorY = [0, 4, 8, 12] = floors 58, 59, 60 and the roof, the pad deck at
 *          13.2 (= world 244 = HLA.LM.tower.padY), north = -z.
 *
 * HOW IT PLAYS
 *   Each floor: an entry wave, a second wave, riot shields (flank them or blow them up), shotgun
 *   rushers, a heavy from floor 59 on, snipers on the crane platforms. Clearing a floor opens its plywood gates (stairs, scaffold,
 *   plank ramp) and, on 58 and 59, the hoist (hold E at the cage: a fade cut one floor up). Reaching the next floor starts its phase.
 *   Hazards: glass pallets (break -> a small blast), gas cylinders (shoot -> a big blast), fuel drums (HGun.barrel).
 *   Overwatch: T (an HGun.action, key 'KeyT', a button on touch) marks the hostile under the reticle, or the one nearest the middle
 *   of the screen within 9 degrees; a red laser shows the mark and Yoav fires HGun.shot from his perch 0.75 s later with a tracer;
 *   heavies take two shots; a shield is no cover from him; 9 s cooldown; no line from the perch = "no angle" (a bark, no shot).
 *   X stays the member's ability. With T.bot the module marks on its own (snipers first, then heavies).
 *   Falling off an open edge (red tape) is HGun's fall: back at the last safe spot, -25 hp, counted in result.falls; never a fail.
 *
 * DIFFERENCES FROM LA_SPEC A4 (callers must know)
 *   - Light: HLAKit has no 'sunset' preset: 'golden' at open, blending to 'dusk' over 240 s from floor 60 and over 90 s on the pad.
 *   - The second wave is queued (in the snapshot) but held: it comes when 2 of the first are left and 4 s have passed, when 4 are
 *     left after 30 s, or at 75 s (HGun.hurry), so 'left' never jumps up while the first wave is still standing (playtest: floor 60
 *     went 6 -> 10 at 30 s). Its lines play when it comes; the HUD counts both waves from the start.
 *   - Neighbours: the kit's random downtown cluster within 470 m gives way to HLA's own buildings round the tower (its colliders,
 *     101 near COBRA TOWER; a fixed copy of the footprints when HLA is not loaded): glassLit boxes (windows lit by the look),
 *     roof slab, a crown band that glows after dark, a red beacon over 110 m. 4 draw calls (2 on low, towers of 60 m and up).
 *   - #tw-ui is at z-index 4 (under the kit's subtitles and the pause screen; over HGun's HUD).
 *   - T marks with or without aiming (reticle target first, else the nearest hostile within 9 degrees of the screen centre).
 *   - Yoav's shot: HGun caps an AI teammate's one-shot at hp - 1, so a Yoav hit that leaves a target at <= 1 hp finishes it (kill()).
 *   - Yoav and Nehorai are rigs on a lattice antenna across the street (PLAN.points.mast, one perch per floor), not HGun members:
 *     'yoav' / 'nehorai' are filtered out of opts.members; Nehorai (the spotter) is not built on q 'low'.
 *   - The hoist between floors is a use + fade cut (58 -> 59 -> 60), not a ridden lift; the bot takes the stairs (use has bot: false).
 *   - Progress is gated: plywood gates on the routes up open only when the floor is clear (both waves down).
 *   - Crane snipers (tag 'crane') do not count for a floor's clear; 90 s after the Queen is gone the last ones are removed.
 *   - The Queen and her helicopter are not HGun actors: she runs to the west edge and boards; her helicopter is an HGun.target
 *     (damage 0..1, shown on a bar) that strafes the pad with team-1 HGun.shot bursts and leaves after 26 s or at 60 % damage. She
 *     always gets away (the story needs her); result.queenHeli.damage is the score. Her exit is a 3.6 s telephoto cut (the world
 *     holds still); skipped with T.fast / T.bot.
 *   - Boarding: four tie-down straps (hold E at each; a wave comes up the core stair after the second), everyone within 9 m of NESHER,
 *     then E at the pilot's door: the finale (Dolev, or Gefen, tags the tail, Ido takes the pilot's seat, rotors spool), then onDone.
 *   - Helicopters: HFly.heli('nesher') and HFly's attack helicopter when HFly is loaded (debug().heliKind 'HFly'); otherwise the
 *     module's own stand-ins (boxier, same rig interface).
 *   - PLAN carries more than the spec's { size, points: { pad, padH, hoist, floorY } } (all of those are there).
 *   - result carries more than the spec's fields (kills, downs, accuracy, overwatch, queenHeli, hazards, falls, tagged, pilot).
 *   - Loaded by index.html after lakit.js, gun.js and fly.js (the story step).
 *   - STORY INTEGRATION (a fix-level edit by the story step): opts.members[i].rig is lent to HGun (given back on close, never
 *     disposed here), so the story's six rigs play the tower.
 */
const HTower = (function () {
  'use strict';

  /* ================================================================ strings (Hebrew first; English complete). Prefix tw_ */
  try {
    Object.assign(I18N.he, {
      tw_title: 'מגדל הקוברה', tw_sub: 'קומה 58 · שקיעה', tw_skip: 'דלג ⏭',
      // the hoist
      tw_h1: 'שישים קומות במעלית של פועלים. מה כבר יכול להשתבש.', tw_h2: 'כל פעם שאתה אומר את זה משהו משתבש. כל. פעם.',
      tw_h3: 'למה אף אחד לא אמר לי שפה למעלה יש רוח?', tw_h4: 'אתה יחף על פיגום בגובה מאתיים מטר. הרוח זאת לא הבעיה שלך.',
      tw_h5: 'אני בעמדה. על האנטנה בבניין ממול. רואה אתכם.', tw_h6: 'הוא על האנטנה. אני מחזיק לו את הסולם. וגם את הסנדוויץ׳.',
      tw_h7: 'תכוונו על מישהו ותלחצו T — אני מוריד אותו. אחד כל כמה שניות, אני לא מכונת ירייה.', tw_h7t: 'תכוונו על מישהו ותלחצו "סמן" — אני מוריד אותו. אחד כל כמה שניות, אני לא מכונת ירייה.',
      tw_h8: 'מישהו עולה לי במעלית בלי הזמנה. תעלו, תעלו. יש קפה.', tw_h9: 'היא יודעת שאנחנו פה.',
      tw_h10: 'המעלית צפצפה כל הדרך למעלה, הדר. כל העיר יודעת שאנחנו פה.', tw_h11: 'תזכירו לי למה אנחנו גונבים להם את המסוק?',
      tw_h12: 'כי אתה אמרת. במוסך. עם הבוריטו ביד.', tw_h13: 'רגע... זה לא השליח של הפיצה.', tw_h14: 'דווקא יש לנו משלוח.',
      // floor 58
      tw_58a: 'קוברות! יש לנו אורחים בחמישים ושמונה. תהיו נחמדים.', tw_58b: 'נחמדים זה עם מגנים?',
      tw_58c: 'על המגנים: תעקפו מהצד או תזרקו רימון. די לירות לפלסטיק בפרצוף.', tw_58d: 'יש להם ספה. הם לא יכולים להיות כאלה רעים.',
      tw_58e: 'הספה הזאת עלתה יותר מהדירה שלך.', tw_58f: 'קומה אחת. נשארו עוד שתיים ומסוק.', tw_58h: 'מגנים! סוף סוף משהו מעניין.', tw_hint: 'קשה? <kbd>C</kbd> צמוד למחסה · <kbd>X</kbd> יכולת · <kbd>T</kbd> יואב מוריד את המסומן', tw_hintT: 'קשה? לכרוע צמוד למחסה · להפעיל את היכולת · "סמן ליואב" והוא מוריד אותו',
      tw_58g: 'המדרגות בגרעין, הדלת הדרומית. או המעלית, אם אתם אוהבים צפצופים.',
      // floor 59
      tw_59a: 'צלף על העגורן! על המשטח בתורן!', tw_59b: 'תסמנו לי אותו. T.', tw_59bt: 'תסמנו לי אותו.',
      tw_59c: 'בלוני גז ליד עמדת הריתוך. תשתמשו בזה. מרחוק.', tw_59d: 'לפוצץ דברים מרחוק זה הדבר היחיד שאני עושה מרחוק.',
      tw_59e: 'כבד! על מדרגות הפיגום!', tw_59f: 'למה הם תמיד מביאים כבד? מי מביא כבד לאתר בנייה?', tw_59g: 'מישהו צריך להרים את הבלוקים.',
      tw_59h: 'נקי. עלו לשישים. יש מדרגות פיגום בצד המערבי, או הגרעין.',
      // floor 60
      tw_60a: 'שישים קומות טיפסתם בשביל המסוק שלי? מחמיא.', tw_60b: 'טכנית, חמישים ושמונה מהן במעלית.',
      tw_60c: 'שני צלפים על העגורן. אחד ליד התא.', tw_60d: 'בריכה. בגובה מאתיים וארבעים מטר. בלי מים.', tw_60e: 'אני נכנס. תשמרו לי על הנעליים.', tw_60f: 'אין לך נעליים, דולב.',
      tw_60g: 'הכבד בפנטהאוז! הוא ישב לנו על הבריכה!', tw_60h: 'הגג. יש רמפה מקרשים, או המדרגות. המלכה שם למעלה.',
      // the pad
      tw_p1: 'יפה. עכשיו אתם עומדים ליד המסוק שלי. תתרחקו. הוא רגיש.', tw_p2: 'רגיש? המסוק?', tw_p3: 'קוראים לו נשר. ויש לי עוד אחד.',
      tw_p4: 'ברור שיש לה עוד אחד.', tw_p5: 'תהנו מהנוף, בנים. זה הדבר האחרון שתראו.', tw_p6: 'היא בורחת! תירו על המסוק!',
      tw_p7: 'למה המסוק שלה יורה עלינו?!', tw_p8: 'כי זה מה שמסוקים של אנשים רעים עושים, דולב.', tw_p9: 'תשמרו לי עליו חם. אני חוזרת לקחת אותו.',
      tw_p10: 'היא עפה. הגג שלכם.', tw_p11: 'פגעתם לה במסוק! הוא מעשן!', tw_p12: 'היא תחזור עם זה. אני מכיר את הסוג.',
      // boarding
      tw_b1: 'תשחררו את הרצועות. ארבע, אחת בכל פינה.', tw_b2: 'מי בדיוק מטיס את זה?', tw_b3: 'אני. כמו אוטו, רק עם עוד שני צירים.',
      tw_b4: 'עלית על המדרכה הבוקר.', tw_b5: 'למעלה אין מדרכות.', tw_b6: 'עוד קוברות במדרגות! תחזיקו אותם!',
      tw_b7: 'אנחנו מחכים על הגג ממול. תאספו אותנו. בעדינות.', tw_b8: 'אף אחד לא נשאר על הגג. כולם למסוק.',
      tw_b9: 'רגע. רגע. חסר משהו.', tw_b10: 'עכשיו הוא שלנו.', tw_b11: 'סיימת? המלכה חוזרת.', tw_b12: 'חגורות. כולם. אני רציני.',
      tw_b13: 'יואב שואל אם להביא את הסנדוויץ׳.', tw_b14: 'עידו לתא הטייס. רק הוא.', tw_tag: 'מלך הספה',
      // overwatch barks
      tw_ow1: 'רואה אותו.', tw_ow2: 'נשימה... ו—', tw_ow3: 'עליו.', tw_owK1: 'ירד.', tw_owK2: 'אחד פחות.', tw_owK3: 'יואב אומר שזה היה קל.',
      tw_owMiss: 'הוא זז. תסמנו שוב.', tw_owAngle: 'אין לי זווית עליו.', tw_owWait: 'רגע, טוען.', tw_owNone: 'על מה לירות? תכוונו על מישהו.',
      tw_owHeavy: 'הכבד צריך שתיים.', tw_owMove: 'הוא מטפס לפלטפורמה הבאה. אני שונא את האנטנה הזאת.', tw_owShield: 'המגן שלו מפלסטיק. הכדור שלי לא.',
      // falls, hazards
      tw_fall1: 'רשת ביטחון! תודה לתקנות הבנייה!', tw_fall2: 'אף אחד לא ראה את זה.', tw_fall3: 'אני בסדר! אני בסדר! איפה הנשק שלי?',
      tw_glass: 'זכוכית!', tw_gas: 'בלוני גז!', tw_glass2: 'אוי. זה היה חלון של מישהו.',
      // objectives
      tw_o_title: 'מגדל הקוברה', tw_o_hoist: 'עולים לקומה 58', tw_o_clear: 'נקו את קומה {f}', tw_o_left: 'נשארו {n}',
      tw_o_up: 'עלו לקומה {f}: המדרגות בגרעין או המעלית', tw_o_up60: 'עלו לקומה 60: מדרגות הפיגום במערב, הגרעין או המעלית', tw_o_roof: 'לגג: רמפת הקרשים או המדרגות',
      tw_o_sniper: 'צלף על העגורן — סמנו ליואב (T)', tw_o_snipert: 'צלף על העגורן — סמנו ליואב', tw_o_mark: 'יואב על האנטנה: כוונו ולחצו T', tw_o_markt: 'יואב על האנטנה: כוונו ולחצו "סמן"',
      tw_o_pad: 'המלכה בורחת: השתלטו על הגג', tw_o_heli: 'רשות: פגעו במסוק שלה ({p}%)', tw_o_straps: 'שחררו את הרצועות של נשר ({n}/4)',
      tw_o_gather: 'כולם אל המסוק ({n}/{m})', tw_o_pilot: 'E בדלת הטייס', tw_o_pilott: '"השתמש" בדלת הטייס', tw_o_hold: 'החזיקו את הגג',
      // labels, banners
      tw_mark: 'סמן ליואב', tw_untie: 'שחרר רצועה', tw_pilotDoor: 'לתא הטייס', tw_hoistUp: 'מעלית: קומה למעלה', tw_hoistBusy: 'המעלית לא זזה כשיורים',
      tw_w58: 'קומה 58', tw_w58s: 'הלאונג׳ של הקוברות', tw_w59: 'קומה 59', tw_w59s: 'שלד בטון', tw_w60: 'קומה 60', tw_w60s: 'הפנטהאוז שלא נגמר',
      tw_wPad: 'המנחת', tw_wPadS: 'המלכה', tw_wBoard: 'נשר', tw_wBoardS: 'תעלו. כולם.', tw_heliBar: 'המסוק של המלכה',
      tw_flGlass: 'זכוכית!', tw_flGas: 'בלוני גז!', tw_flMark: 'מסומן', tw_flSniper: 'צלף למטה', tw_flHeavy: 'הכבד למטה',
      // signs
      tw_sHoist: 'מעלית — עד 8 איש', tw_sFloor: 'קומה {f}', tw_sLounge: 'הלאונג׳ של המלכה — לא להיכנס', tw_sOut: 'לא עובד', tw_sHelmet: 'חובה קסדה', tw_sOffice: 'משרד אתר',
    });
    Object.assign(I18N.en, {
      tw_title: 'COBRA TOWER', tw_sub: 'Floor 58 · sunset', tw_skip: 'Skip ⏭',
      tw_h1: 'Sixty floors in a builders\' hoist. What could possibly go wrong.', tw_h2: 'Every time you say that, something goes wrong. Every. Time.',
      tw_h3: 'Why did nobody tell me it\'s windy up here?', tw_h4: 'You\'re barefoot on a scaffold two hundred metres up. The wind is not your problem.',
      tw_h5: 'In position. On the antenna across the street. I see you.', tw_h6: 'He\'s on the antenna. I\'m holding his ladder. And his sandwich.',
      tw_h7: 'Aim at someone and press T — I\'ll take him. One every few seconds, I\'m not a machine gun.', tw_h7t: 'Aim at someone and press MARK — I\'ll take him. One every few seconds, I\'m not a machine gun.',
      tw_h8: 'Someone\'s riding my hoist without an invitation. Come on up. There\'s coffee.', tw_h9: 'She knows we\'re here.',
      tw_h10: 'The hoist beeped the whole way up, Hadar. The whole city knows we\'re here.', tw_h11: 'Remind me why we\'re stealing their helicopter?',
      tw_h12: 'Because you said so. In the garage. Burrito in hand.', tw_h13: 'Wait... that\'s not the pizza guy.', tw_h14: 'Actually, we do have a delivery.',
      tw_58a: 'Cobras! We have guests on fifty-eight. Be nice.', tw_58b: 'Nice means riot shields?',
      tw_58c: 'The shields: flank them or toss a grenade. Stop shooting the plastic in the face.', tw_58d: 'They have a couch. They can\'t be all bad.',
      tw_58e: 'That couch cost more than your flat.', tw_58f: 'One floor. Two more and a helicopter.', tw_58h: 'Shields! Finally, something interesting.', tw_hint: 'Tough? <kbd>C</kbd> hug cover · <kbd>X</kbd> ability · <kbd>T</kbd> Yoav takes out your mark', tw_hintT: 'Tough? Crouch against cover · use your ability · "Mark for Yoav" and he takes him out',
      tw_58g: 'Stairs in the core, the south door. Or the hoist, if you like beeping.',
      tw_59a: 'Sniper on the crane! On the mast platform!', tw_59b: 'Mark him for me. T.', tw_59bt: 'Mark him for me.',
      tw_59c: 'Gas cylinders by the welding rig. Use them. From far away.', tw_59d: 'Blowing things up from far away is the only thing I do from far away.',
      tw_59e: 'Heavy! On the scaffold stairs!', tw_59f: 'Why do they always bring a heavy? Who brings a heavy to a building site?', tw_59g: 'Someone has to carry the blocks.',
      tw_59h: 'Clear. Up to sixty. There\'s a scaffold stair on the west face, or the core.',
      tw_60a: 'Sixty floors for my helicopter? I\'m flattered.', tw_60b: 'Technically, fifty-eight of them in the hoist.',
      tw_60c: 'Two snipers on the crane. One by the cab.', tw_60d: 'A pool. Two hundred and forty metres up. No water.', tw_60e: 'I\'m going in. Watch my shoes.', tw_60f: 'You don\'t have shoes, Dolev.',
      tw_60g: 'Heavy in the penthouse! He\'s sitting on the pool!', tw_60h: 'The roof. A plank ramp, or the stairs. The Queen is up there.',
      tw_p1: 'Cute. Now you\'re standing next to my helicopter. Step back. He\'s sensitive.', tw_p2: 'Sensitive? The helicopter?', tw_p3: 'His name is NESHER. And I have another one.',
      tw_p4: 'Of course she has another one.', tw_p5: 'Enjoy the view, boys. It\'s the last thing you\'ll see.', tw_p6: 'She\'s running! Shoot the helicopter!',
      tw_p7: 'Why is her helicopter shooting at us?!', tw_p8: 'Because that\'s what bad people\'s helicopters do, Dolev.', tw_p9: 'Keep him warm for me. I\'m coming back for him.',
      tw_p10: 'She\'s gone. The roof is yours.', tw_p11: 'You hit her chopper! It\'s smoking!', tw_p12: 'She\'ll be back with that thing. I know the type.',
      tw_b1: 'Untie the straps. Four of them, one at each corner.', tw_b2: 'Who exactly is flying this?', tw_b3: 'Me. Like a car, just with two more axes.',
      tw_b4: 'You drove on the sidewalk this morning.', tw_b5: 'There are no sidewalks up there.', tw_b6: 'More Cobras on the stairs! Hold them off!',
      tw_b7: 'We\'re waiting on the roof across the street. Pick us up. Gently.', tw_b8: 'Nobody stays on this roof. Everyone to the helicopter.',
      tw_b9: 'Wait. Wait. Something\'s missing.', tw_b10: 'Now he\'s ours.', tw_b11: 'Done? The Queen is coming back.', tw_b12: 'Seatbelts. Everyone. I\'m serious.',
      tw_b13: 'Yoav wants to know if he should bring the sandwich.', tw_b14: 'Ido in the cockpit. Only him.', tw_tag: 'KING OF THE COUCH',
      tw_ow1: 'Got him.', tw_ow2: 'Breathe... and—', tw_ow3: 'On it.', tw_owK1: 'He\'s down.', tw_owK2: 'One less.', tw_owK3: 'Yoav says that one was easy.',
      tw_owMiss: 'He moved. Mark him again.', tw_owAngle: 'No angle on that one.', tw_owWait: 'Hang on, reloading.', tw_owNone: 'Shoot what? Aim at someone.',
      tw_owHeavy: 'The heavy takes two.', tw_owMove: 'He\'s climbing to the next platform. I hate this antenna.', tw_owShield: 'His shield is plastic. My bullet isn\'t.',
      tw_fall1: 'Safety net! Thank you, building codes!', tw_fall2: 'Nobody saw that.', tw_fall3: 'I\'m fine! I\'m fine! Where\'s my gun?',
      tw_glass: 'Glass!', tw_gas: 'Gas cylinders!', tw_glass2: 'Oops. That was somebody\'s window.',
      tw_o_title: 'COBRA TOWER', tw_o_hoist: 'Going up to floor 58', tw_o_clear: 'Clear floor {f}', tw_o_left: '{n} left',
      tw_o_up: 'Up to floor {f}: the core stairs or the hoist', tw_o_up60: 'Up to floor 60: the scaffold stairs on the west face, the core or the hoist', tw_o_roof: 'To the roof: the plank ramp or the stairs',
      tw_o_sniper: 'Sniper on the crane — mark him for Yoav (T)', tw_o_snipert: 'Sniper on the crane — mark him for Yoav', tw_o_mark: 'Yoav is on the antenna: aim and press T', tw_o_markt: 'Yoav is on the antenna: aim and press MARK',
      tw_o_pad: 'The Queen is running: take the roof', tw_o_heli: 'Optional: hit her helicopter ({p}%)', tw_o_straps: 'Untie NESHER\'s straps ({n}/4)',
      tw_o_gather: 'Everyone to the helicopter ({n}/{m})', tw_o_pilot: 'E at the pilot\'s door', tw_o_pilott: 'USE at the pilot\'s door', tw_o_hold: 'Hold the roof',
      tw_mark: 'Mark for Yoav', tw_untie: 'Untie the strap', tw_pilotDoor: 'Into the cockpit', tw_hoistUp: 'Hoist: one floor up', tw_hoistBusy: 'The hoist won\'t move under fire',
      tw_w58: 'FLOOR 58', tw_w58s: 'The Cobras\' lounge', tw_w59: 'FLOOR 59', tw_w59s: 'Bare concrete', tw_w60: 'FLOOR 60', tw_w60s: 'The unfinished penthouse',
      tw_wPad: 'THE HELIPAD', tw_wPadS: 'The Queen', tw_wBoard: 'NESHER', tw_wBoardS: 'Get in. Everyone.', tw_heliBar: 'THE QUEEN\'S HELICOPTER',
      tw_flGlass: 'Glass!', tw_flGas: 'Gas!', tw_flMark: 'Marked', tw_flSniper: 'Sniper down', tw_flHeavy: 'Heavy down',
      tw_sHoist: 'HOIST — MAX 8 PERSONS', tw_sFloor: 'FLOOR {f}', tw_sLounge: 'QUEEN\'S LOUNGE — KEEP OUT', tw_sOut: 'OUT OF ORDER', tw_sHelmet: 'HARD HATS ONLY', tw_sOffice: 'SITE OFFICE',
    });
  } catch (e) {}

  /* ================================================================ helpers */
  const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, hyp = Math.hypot;
  const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const tx = (k, p) => { let s = (typeof t === 'function') ? t(k, p) : undefined; if (s === undefined || s === null) s = k; return s; };
  const lang = () => (typeof LANG !== 'undefined' && LANG === 'en' ? 'en' : 'he');
  let _rs = 12345; const rnd = () => { _rs = (_rs * 1664525 + 1013904223) >>> 0; return _rs / 4294967296; }; const rr = (a, b) => a + (b - a) * rnd();
  const hasSfx = n => !!(window.HAudio && HAudio.sfxNames && HAudio.sfxNames.indexOf(n) >= 0);
  // a placed one-shot: o = { x, y, z } in ARENA-LOCAL metres (the camera lives in the same frame, so that is HAudio's "world")
  const sfx = (name, o, fb) => { if (!window.HAudio || !HAudio.sfx) return; try { if (hasSfx(name)) HAudio.sfx(name, o || {}); else if (fb && hasSfx(fb)) HAudio.sfx(fb, { vol: o && o.vol, intensity: o && o.intensity }); } catch (e) {} };
  const loopH = (name, o) => { try { return window.HAudio && HAudio.loop ? HAudio.loop(name, o) : null; } catch (e) { return null; } };
  const laPose = n => !!(window.HModels && HModels.POSES && HModels.POSES.indexOf(n) >= 0);
  const pose = (rig, n, fb, tm, k) => { try { rig.setPose(laPose(n) ? n : fb, tm, k === undefined ? 1 : k); } catch (e) {} };
  const kit = () => (window.HLAKit && HLAKit.look ? HLAKit : null);
  const touch = () => { try { return !!(document.getElementById('stage') && document.getElementById('stage').classList.contains('gn-touch')) || !!(window.Input && Input.touchMode); } catch (e) { return false; } };

  /* ================================================================ the plan (arena-local metres; origin = HLA.LM.tower on the map, y 0 = floor 58's slab top;
     north = -z, never rotated). la.js reads window.HTower.PLAN for the tower's exterior, so what the crew fought on is what they fly past. */
  const FY = [0, 4, 8, 12];                    // floor 58, 59, 60, the roof (slab tops)
  const BASE = 230.8;                          // world y of floor 58 (the pad deck 13.2 above it = 244 = HLA.LM.tower.padY)
  const PLAN = {
    size: [46, 46], origin: [140, -120], base: BASE, floorY: FY.slice(), padH: 13.2,
    points: {
      pad: [-11.5, 13.2, -12.5], padH: 13.2, hoist: [24.85, 0, -5.6], floorY: FY.slice(),
      core: [9, 0, 2.5], coreStair: [13.1, 0, 5.8], scaffold: [-25.2, 4, -11], ramp: [-2.8, 8, 14], crane: [12, 0, 26.5], craneTop: [12, 33, 26.5],
      overwatch: [75, -18.8, 25], mast: [63, -18.8, 25], queenHeli: [-28.6, 12.4, -12], nesher: [-11.5, 13.2, -12.5],
    },
    floorplate: [-23, -23, 23, 23], core: [2, -3, 16, 8], stair: [10.6, -2.65, 15.65, 7.65], roofSouth: 8.5,
    pad: [-23, -23, -0.5, -2.5], hoistCage: [23.15, -7.2, 26.55, -4.0], overwatchBox: [59, 11, 91, 39],
  };
  const NESHER_AT = { x: -11.5, y: 13.2, z: -12.5, h: PI / 2 };
  const PERCH = [[60.9, 3, 25.0], [60.9, 7, 25.0], [60.9, 11, 25.0], [60.9, 16, 25.0]]; // Yoav's platforms on the overwatch mast (one per floor)

  /* ================================================================ the module object */
  const M = {
    active: false, phase: 'off', PLAN, T: { fast: false, bot: false, god: false }, result: null,
    H: null, o: null, scene: null, sp: null, look: null, bd: null, fx: null, t: 0, retries: 0, q: 'high',
    _wave: 0, _dispose: [], _mods: null,
  };
  const FAST = () => (M.T.fast ? 6 : 1);

  /* ================================================================ lines: the kit's subtitle line (HGun.say / a duration fallback) */
  function say(who, key, o) {
    const text = tx(key); o = o || {};
    try { if (kit() && HLAKit.say) return HLAKit.say(who, text, o); } catch (e) {}
    try { if (window.HGun && HGun.say) HGun.say(who, text, o); } catch (e) {}
    return clamp(1.15 + String(text).length * 0.058, 1.7, 7) / FAST();
  }

  /* ================================================================ the script runner: a list of steps run on the game dt
     step = ['say', who, key, opts] (waits until the line is over) | ['radio', who, key] | ['wait', s] | ['fn', f] | ['cam', shot] | ['until', f].
     Fast mode divides the waits by 6. */
  function Runner() { this.list = []; this.i = 0; this.w = 0; this.busy = false; }
  Runner.prototype.run = function (list) { this.list = list || []; this.i = 0; this.w = 0; this.busy = this.list.length > 0; };
  Runner.prototype.stop = function () { this.list = []; this.i = 0; this.w = 0; this.busy = false; };
  Runner.prototype.tick = function (dt) {
    let guard = 0;
    while (this.busy && guard++ < 40) {
      if (this.w > 0) { this.w -= dt; return; }
      if (this.i >= this.list.length) { this.busy = false; return; }
      const s = this.list[this.i++], k = s[0];
      if (k === 'say') { const d = say(s[1], s[2], s[3]); this.w = d + 0.12 / FAST(); dt = 0; }
      else if (k === 'radio') { const d = say(s[1], s[2], { radio: true }); this.w = d + 0.12 / FAST(); dt = 0; }
      else if (k === 'wait') { this.w = s[1] / FAST(); dt = 0; }
      else if (k === 'fn') { try { s[1](); } catch (e) { console.error('HTower step', e); } }
      else if (k === 'cam') { try { if (window.HGun) HGun.cam(s[1]); } catch (e) {} }
      else if (k === 'until') { if (!s[1]()) { this.i--; return; } }
    }
  };
  const RUN = new Runner();
  // optional lines during the fight: queued (4 at most), never over the main script
  const RUN2 = { q: [], r: new Runner(), push(list) { if (this.q.length < 4) this.q.push(list); }, tick(dt) { if (!this.r.busy && this.q.length && !RUN.busy) this.r.run(this.q.shift()); this.r.tick(dt); }, stop() { this.q = []; this.r.stop(); } };

  /* ================================================================ the overlay: title card, floor banner, flash, the helicopter bar, skip, letterbox (DOM, class prefix tw) */
  const CSS = `
  #tw-ui { position:absolute; inset:0; pointer-events:none; z-index:4; font-family: var(--body, "Rubik", system-ui, sans-serif); }
  #tw-ui .tw-card { position:absolute; left:50%; top:30%; transform:translate(-50%,-50%); text-align:center; opacity:0; transition: opacity .6s; }
  #tw-ui .tw-card.on { opacity:1; }
  #tw-ui .tw-card b { display:block; font: 900 64px/1 var(--title, "Secular One", "Rubik", system-ui); color:#7dff9a; letter-spacing:.06em; text-shadow: 0 3px 0 #06200e, 0 0 26px rgba(40,255,120,.45), 0 0 30px rgba(0,0,0,.7); }
  #tw-ui .tw-card i { display:block; margin-top:10px; font: 700 20px/1.2 inherit; font-style:normal; color:#f3eadc; letter-spacing:.12em; text-shadow: 0 2px 8px rgba(0,0,0,.8); }
  #tw-ui .tw-card s { display:block; width:46%; height:3px; margin:12px auto 0; background:linear-gradient(90deg, transparent, #2fd468, transparent); text-decoration:none; }
  #tw-ui .tw-wave { position:absolute; left:50%; top:24%; transform:translate(-50%,-50%) scale(.96); text-align:center; opacity:0; transition: opacity .35s, transform .35s; }
  #tw-ui .tw-wave.on { opacity:1; transform:translate(-50%,-50%) scale(1); }
  #tw-ui .tw-wave b { display:block; font: 900 40px/1 var(--title, "Secular One", system-ui); color:#fff; letter-spacing:.14em; text-shadow: 0 2px 0 #06200e, 0 0 18px rgba(40,230,110,.8); }
  #tw-ui .tw-wave i { display:block; margin-top:6px; font: 700 17px/1.2 inherit; font-style:normal; color:#b8ffc8; letter-spacing:.1em; text-shadow: 0 1px 6px rgba(0,0,0,.9); }
  #tw-ui .tw-bar { position:absolute; left:50%; top:108px; transform:translateX(-50%); width:min(40%, 480px); display:none; }
  #tw-ui .tw-bar.on { display:block; }
  #tw-ui .tw-bar h5 { margin:0 0 4px; display:flex; justify-content:space-between; font: 800 13px/1 inherit; letter-spacing:.16em; color:#c8ffd6; text-shadow:0 1px 4px #000; }
  #tw-ui .tw-bar .bar { height:8px; border-radius:5px; background:rgba(6,10,8,.72); border:1px solid rgba(120,255,160,.35); overflow:hidden; }
  #tw-ui .tw-bar .bar u { display:block; height:100%; width:100%; background:linear-gradient(90deg,#0c5a26,#2fd468 60%,#b6ffc8); transition: width .2s; }
  #tw-ui .tw-skip { position:absolute; right:3%; bottom:5%; pointer-events:auto; touch-action:none; display:none; padding:8px 16px; border-radius:20px; border:1px solid rgba(255,255,255,.28); background:rgba(10,10,10,.6); color:#fff; font: 700 15px/1 inherit; cursor:pointer; }
  #tw-ui .tw-skip.on { display:block; }
  #tw-ui .tw-lb { position:absolute; left:0; right:0; height:0; background:#000; transition:height .6s; }
  #tw-ui .tw-lb.t { top:0; } #tw-ui .tw-lb.b { bottom:0; } #tw-ui.film .tw-lb { height:8.5%; }
  #tw-ui .tw-flash { position:absolute; left:50%; top:38%; transform:translate(-50%,-50%); font: 900 30px/1 var(--title, "Secular One", system-ui); color:#fff; letter-spacing:.08em; text-shadow:0 0 16px rgba(40,255,120,.9), 0 2px 0 #000; opacity:0; transition: opacity .25s; }
  #tw-ui .tw-flash.on { opacity:1; }
  #tw-ui .tw-ow { position:absolute; right:2.2%; top:44%; display:flex; align-items:center; gap:8px; padding:6px 10px 6px 8px; border-radius:10px; background:rgba(6,10,8,.6); border:1px solid rgba(120,255,160,.28); color:#d8ffe2; font: 800 13px/1 inherit; letter-spacing:.06em; text-shadow:0 1px 3px #000; opacity:0; transition:opacity .3s; }
  #tw-ui .tw-ow.on { opacity:1; }
  #tw-ui .tw-ow .ring { width:26px; height:26px; border-radius:50%; background:conic-gradient(#2fd468 var(--k,100%), rgba(255,255,255,.12) 0); -webkit-mask: radial-gradient(circle, transparent 7px, #000 8px); mask: radial-gradient(circle, transparent 7px, #000 8px); }
  #tw-ui .tw-ow.cd { color:#9aa89e; } #tw-ui .tw-ow kbd { font: 800 12px/1 monospace; color:#7dff9a; border:1px solid rgba(125,255,154,.5); border-radius:6px; padding:3px 6px; }
  #stage.compact #tw-ui .tw-card b { font-size:84px; } #stage.compact #tw-ui .tw-card i { font-size:28px; }
  #stage.compact #tw-ui .tw-wave b { font-size:54px; } #stage.compact #tw-ui .tw-wave i { font-size:24px; } #stage.compact #tw-ui .tw-skip { font-size:22px; padding:12px 22px; } #stage.compact #tw-ui .tw-skip { padding:0 24px; min-width:calc(48px * var(--px)); line-height:calc(48px * var(--px) - 2px); }
  #stage.compact #tw-ui .tw-bar { top:150px; width:min(52%, 680px); } #stage.compact #tw-ui .tw-bar h5 { font-size:18px; } #stage.compact #tw-ui .tw-ow { font-size:18px; }
  .gn-touch #tw-ui .tw-bar { top:auto; bottom:13%; } .gn-touch #tw-ui .tw-ow { top:auto; bottom:31%; right:auto; left:2.2%; } .gn-touch #tw-ui .tw-ow kbd { display:none; }
  `;
  const ui = {
    $: null,
    open(H) {
      if (this.$) this.close();
      if (!document.getElementById('tw-css')) { const st = document.createElement('style'); st.id = 'tw-css'; st.textContent = CSS; document.head.appendChild(st); }
      const host = (H && H.stage) || document.getElementById('stage') || document.body, root = document.createElement('div'); root.id = 'tw-ui';
      root.innerHTML = '<div class="tw-lb t"></div><div class="tw-lb b"></div><div class="tw-card"><b></b><s></s><i></i></div><div class="tw-wave"><b></b><i></i></div><div class="tw-flash"></div>' +
        '<div class="tw-bar"><h5><span class="nm"></span><span class="pc"></span></h5><div class="bar"><u></u></div></div>' +
        '<div class="tw-ow"><i class="ring"></i><span class="lb"></span><kbd>T</kbd></div><button class="tw-skip" tabindex="-1"></button>';
      host.appendChild(root); const q = s => root.querySelector(s);
      this.$ = { root, card: q('.tw-card'), cardB: q('.tw-card b'), cardI: q('.tw-card i'), wave: q('.tw-wave'), waveB: q('.tw-wave b'), waveI: q('.tw-wave i'), flash: q('.tw-flash'),
        bar: q('.tw-bar'), barN: q('.tw-bar .nm'), barP: q('.tw-bar .pc'), barU: q('.tw-bar u'), ow: q('.tw-ow'), owRing: q('.tw-ow .ring'), owL: q('.tw-ow .lb'),
        skip: q('.tw-skip'), onSkip: null, t: { wave: 0, flash: 0 }, barK: '', owK: '' };
      const $ = this.$;
      $.skip.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if ($.onSkip) $.onSkip(); });
      $.skip.textContent = tx('tw_skip');
    },
    close() { if (!this.$) return; try { this.$.root.remove(); } catch (e) {} this.$ = null; },
    card(on, title, sub) { const $ = this.$; if (!$) return; if (on) { $.cardB.textContent = title; $.cardI.textContent = sub; $.card.classList.add('on'); } else $.card.classList.remove('on'); },
    wave(title, sub, secs) { const $ = this.$; if (!$) return; $.waveB.textContent = title; $.waveI.textContent = sub || ''; $.wave.classList.add('on'); $.t.wave = secs || 2.6; },
    flash(text, secs) { const $ = this.$; if (!$) return; $.flash.textContent = text; $.flash.classList.add('on'); $.t.flash = secs || 1.6; },
    film(on) { if (this.$) this.$.root.classList.toggle('film', !!on); },
    skip(on, fn) { const $ = this.$; if (!$) return; $.onSkip = on ? fn : null; $.skip.classList.toggle('on', !!on); },
    bar(on, k) { const $ = this.$; if (!$) return; if (!on) { $.bar.classList.remove('on'); return; } $.bar.classList.add('on'); const kk = Math.round(k * 100) + lang(); if (kk === $.barK) return; $.barK = kk;
      $.barN.textContent = tx('tw_heliBar'); $.barP.textContent = Math.round(k * 100) + '%'; $.barU.style.width = (clamp(k, 0, 1) * 100).toFixed(1) + '%'; },
    // Yoav's state: on, k = ready share 0..1
    ow(on, k) { const $ = this.$; if (!$) return; const key = on ? (Math.round(k * 40) + lang()) : 'off'; if (key === $.owK) return; $.owK = key; $.ow.classList.toggle('on', !!on); if (!on) return;
      $.ow.style.setProperty('--k', Math.round(k * 100) + '%'); $.ow.classList.toggle('cd', k < 1); $.owL.textContent = tx('tw_mark'); },
    tick(dt) { const $ = this.$; if (!$) return; for (const k of ['wave', 'flash']) if ($.t[k] > 0) { $.t[k] -= dt; if ($.t[k] <= 0) $[k].classList.remove('on'); } },
  };
  // Enter / Space for skip: a CAPTURE listener on window, only while skip is up, so HGun's keys never see them
  function keyCap(e) {
    if (!M.active || !ui.$) return; const $ = ui.$;
    if (M.H && M.H.paused) return; // paused: Enter / Space belong to the pause menu (code-04)
    if ($.onSkip && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) $.onSkip(); }
  }

  /* ================================================================ the build: scene, collision space, art
     Static art is merged per material (a handful of draw calls); props go through HLAKit.scatter (instanced). Every sp box
     and floor comes from the same call as its art, so what stops a bullet is what you see. Space notes:
       - HGun ledges are CLOSED unless sp.edge(..., { open: true }): the slab edges, the stair well and the pad are safe
         except at the marked gaps (no rail, red tape) where a member can walk off: under yMin (-7) he is back at his last
         safe spot with -25 hp (HGun's `fall`), an enemy is gone.
       - the plastic sheets block sight, not bullets (see: false, shoot: true); rails, rebar cages and stud walls are see / shoot
         through; the hoist cage's floor and walls are tagged per floor (only the floor the cage is at is on). */
  const SL = 0.3;                                  // slab thickness
  const COLX = [-22.55, -11, 0, 11, 22.55];        // the column grid (perimeter columns flush with the slab edge)
  const HZ = -5.6, HZ0 = -7.2, HZ1 = -4.0;         // the hoist: cage centre z and its z extent on the east face
  const freeGeo = g => { if (!g) return; try { g.dispose(); } catch (e) {} const K = kit(); if (K && K._geos) { const i = K._geos.indexOf(g); if (i >= 0) K._geos.splice(i, 1); } };

  function build(H, q) {
    const T = H.T, K = kit(), scene = new T.Scene(), sp = HGun.space(); q = q || H.q || 'high';
    scene.name = 'tower';
    const geos = {}, G = k => geos[k] || (geos[k] = K.geo());
    const own = [];                                // geometries / materials / textures this module made (freed in close)
    const scat = [], P = (name, x, y, z, h, opts, s) => scat.push({ name, x, y: y || 0, z, h: h || 0, s: s || 1, opts: opts || {} });
    const art = { glass: [], gas: [], perches: [], lights: [], drums: [] };
    // a solid box with its art in one call: o = sp.box opts (y0, h, cover, mat, see, shoot, tag); art = geo key, col / rm = its paint
    const B = (x0, z0, x1, z1, o, key, col, rm) => { o = o || {}; const s = sp.box(x0, z0, x1, z1, o); if (key) { const y0 = o.y0 || 0, h = o.h === undefined ? 3 : o.h, g = G(key); if (col) g.col(col); if (rm) g.rm(rm[0], rm[1], rm[2] || 0, rm[3] || 0); g.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, h, z1 - z0); } return s; };
    const slab = (x0, z0, x1, z1, y, key) => { sp.floor(x0, z0, x1, z1, y); G(key || 'slab').box((x0 + x1) / 2, y - SL, (z0 + z1) / 2, x1 - x0, SL, z1 - z0); };
    sp.bounds(-31, -31, 31, 31, { yMin: -7, yMax: 40, ground: false });

    /* ---- the three open floors and the roof: slabs around the core (the stair well stays open), the roof only over the north part */
    for (const y of [0, 4, 8]) { slab(-23, -23, 23, -3, y); slab(-23, 8, 23, 23, y); slab(-23, -3, 2, 8, y); slab(16, -3, 23, 8, y); slab(10.6, 3.9, 15.65, 7.65, y); }
    slab(-23, -23, 23, -3, 12, 'roof'); slab(-23, -3, 2, 8, 12, 'roof'); slab(16, -3, 23, 8, 12, 'roof'); slab(-23, 8, 23, 8.5, 12, 'roof'); slab(10.6, 3.9, 15.65, 7.65, 12);
    // floors 55..57 under us (art only: slabs, columns; the curtain wall stops at 55)
    for (const y of [-12, -8, -4]) { const g = G('slab'); g.box(0, y - SL, 0, 46, SL, 46); }

    /* ---- columns: concrete under the roof; on 60's open south part, rebar cages waiting for their pour (they stop you, not bullets) */
    const colAt = (x, z) => !(x > 1.4 && x < 16.6 && z > -3.6 && z < 8.6);
    for (const x of COLX) for (const z of COLX) { if (!colAt(x, z)) continue;
      for (const y of [0, 4, 8]) {
        const open = y === 8 && z > 8.5;
        if (!open) { B(x - 0.45, z - 0.45, x + 0.45, z + 0.45, { y0: y, h: 3.7, cover: 'high', mat: 'concrete' }, 'col'); }
        else { sp.box(x - 0.42, z - 0.42, x + 0.42, z + 0.42, { y0: y, h: 3.4, see: true, shoot: true, mat: 'metal' }); rebarCage(G('rebar'), x, y, z, 3.4); }
      }
      for (const y of [-12, -8, -4]) G('col').box(x, y, z, 0.9, 3.7, 0.9);
    }
    // starter bars poking out of the roof over the columns and out of 60's slab edge
    for (const x of COLX) for (const z of COLX) if (colAt(x, z) && z < 8.5) rebarStub(G('rebar'), x, 12, z);

    /* ---- the core: the lift block (closed, its doors out of order) and the stair shaft (a scissor stair, a door south on 58-60, east on the roof) */
    const W = (x0, z0, x1, z1, y0, h) => B(x0, z0, x1, z1, { y0, h, cover: 'high', mat: 'concrete' }, 'core');
    W(2, -3, 10.6, 8, -6, 21.4);                                                        // the lift block, up to the machine room (15.4)
    W(10.6, -3, 16, -2.65, -6, 21.5);                                                   // the stair's north wall
    W(15.65, -2.65, 16, 4.4, -6, 21.5); W(15.65, 6.8, 16, 7.65, -6, 21.5); W(15.65, 4.4, 16, 6.8, -6, 18); W(15.65, 4.4, 16, 6.8, 14.2, 1.3); // east wall, the roof door
    W(10.6, 7.65, 12.6, 8, -6, 21.5); W(14.8, 7.65, 16, 8, -6, 21.5);                    // south wall, doors at x 12.6..14.8 on 58 / 59 / 60
    for (const r of [[-6, 0], [2.2, 4], [6.2, 8], [10.2, 15.5]]) W(12.6, 7.65, 14.8, 8, r[0], r[1] - r[0]);
    for (const N of [0, 4, 8]) { sp.floor(12.55, 7.6, 14.85, 8.05, N); G('stair').box(13.7, N - 0.3, 7.825, 2.3, 0.3, 0.45); } sp.floor(15.6, 4.35, 16.05, 6.85, 12); G('stair').box(15.825, 11.7, 5.6, 0.45, 0.3, 2.5); // the thresholds
    G('core').box(13.3, 15.5, 2.5, 5.4, 0.25, 11);                                     // the stair house's roof
    for (const N of [0, 4, 8]) {
      sp.floor(13.2, -0.1, 15.65, 3.9, N + 2, N, 'z');                                  // flight A: N at the landing -> N + 2 north
      sp.floor(10.6, -2.65, 15.65, -0.1, N + 2);                                        // the half landing
      sp.floor(10.6, -0.1, 13.05, 3.9, N + 2, N + 4, 'z');                              // flight B: N + 2 -> N + 4 at the next landing
    }
    for (const N of [-8, -4, 0, 4, 8]) stairArt(G('stair'), G('paint'), N);
    // the stair down from 58 is closed (the shaft is open to the void below): a barrier on the landing
    P('barrier', 14.4, 0, 3.7, 0, { len: 2.4, plastic: true });

    /* ---- the perimeter: rails (art; the closed ledges hold people), gaps for the hoist, the scaffold, and three missing rails (open edges) */
    const gaps = {
      0: { e: [[HZ0, HZ1]], n: [[5, 9]], w: [], s: [] },
      4: { e: [[HZ0, HZ1]], w: [[-8.5, -6.5]], s: [[-17, -13]], n: [] },
      8: { e: [[HZ0, HZ1]], w: [[-8.5, -6.5], [12, 16]], s: [], n: [] },
    };
    for (const y of [0, 4, 8]) { const gp = gaps[y];
      railLine(G('rail'), -23, -23, 23, -23, y, gp.n); railLine(G('rail'), -23, 23, 23, 23, y, gp.s);
      railLine(G('rail'), 23, -23, 23, 23, y, gp.e); railLine(G('rail'), -23, -23, -23, 23, y, gp.w); }
    const openEdge = (x0, z0, x1, z1, y) => { sp.edge(x0, z0, x1, z1, y, { open: true }); tape(G('paint'), x0, z0, x1, z1, y); };
    openEdge(5, -23, 9, -23, 0); openEdge(-17, 23, -13, 23, 4); openEdge(-23, 12, -23, 16, 8);
    art.openEdges = [[5, -23, 9, -23, 0], [-17, 23, -13, 23, 4], [-23, 12, -23, 16, 8]];
    // the roof: a concrete parapet (low cover) round the north half, a rail along its south edge over 60 (the ramp lands at x -4..-1.6)
    B(-0.5, -23, 23, -22.7, { y0: 12, h: 1.0, cover: 'low', mat: 'concrete' }, 'parapet'); B(22.7, -22.7, 23, 8.5, { y0: 12, h: 1.0, cover: 'low', mat: 'concrete' }, 'parapet');
    B(-23, -2.5, -22.7, 8.5, { y0: 12, h: 1.0, cover: 'low', mat: 'concrete' }, 'parapet');
    railLine(G('rail'), -23, 8.5, 23, 8.5, 12, [[-4, -1.6]]);

    /* ---- the helipad: a steel deck 1.2 m over the roof (its edges drop to the roof; the west and north ones to the street) */
    sp.floor(-23, -23, -0.5, -2.5, 13.2);
    sp.floor(-0.5, -15, 2.5, -10, 13.2, 12, 'x');                                       // ramp down east
    sp.floor(-14, -2.5, -9, 0.5, 13.2, 12, 'z');                                       // ramp down south
    for (const e of [[-23, -23, -0.5, -23], [-23, -23, -23, -2.5], [-0.5, -23, -0.5, -15], [-0.5, -10, -0.5, -2.5], [-23, -2.5, -14, -2.5], [-9, -2.5, -0.5, -2.5]]) sp.edge(e[0], e[1], e[2], e[3], 13.2, { open: true });
    padArt(G('pad'), G('paint'), G('padLine'));

    /* ---- the hoist on the east face: a mast down the building, a landing gap on every floor; the cage is a moving group (sys) */
    for (const N of [0, 4, 8]) { const tg = 'cage' + N;
      sp.floor(23, HZ0, 26.55, HZ1, N, N, null, { tag: tg });
      sp.box(23, HZ0, 26.55, HZ0 + 0.15, { y0: N, h: 2.5, see: true, shoot: true, mat: 'metal', tag: tg }); sp.box(23, HZ1 - 0.15, 26.55, HZ1, { y0: N, h: 2.5, see: true, shoot: true, mat: 'metal', tag: tg });
      sp.box(26.4, HZ0, 26.55, HZ1, { y0: N, h: 2.5, see: true, shoot: true, mat: 'metal', tag: tg }); }
    mastArt(G('paint'), 27.05, HZ, -70, 15.5, 0.8, '#d8b020');
    art.cage = cageArt(T, K, own);
    scene.add(art.cage);

    /* ---- the scaffold stair on the west face (59 -> 60): two flights round a landing, debris netting outside */
    sp.floor(-27.4, -8.5, -23, -6.5, 4);                                                // bottom bridge (59)
    sp.floor(-27.4, -13.5, -25.3, -8.5, 6, 4, 'z');                                     // flight 1: 6 at its north end -> 4 at the bridge
    sp.floor(-27.4, -15, -23.1, -13.5, 6);                                              // the landing
    sp.floor(-25.2, -13.5, -23.1, -8.5, 6, 8, 'z');                                     // flight 2: 6 -> 8 at the top bridge
    sp.floor(-25.2, -8.5, -23, -6.5, 8);                                                // top bridge (60)
    scaffoldArt(G('paint'), G('plank'), G('net'));

    /* ---- the plank ramp from 60's open terrace up to the roof */
    sp.floor(-4, 8.5, -1.6, 19.5, 12, 8, 'z');
    rampArt(G('plank'), G('paint'));

    /* ---- the tower crane outside the south face: a lattice mast, the jib west over the roof, platforms the snipers lie on */
    sp.floor(10, 23.8, 14, 25.4, 5.6); sp.floor(8.4, 25.3, 10.9, 27.7, 16); sp.floor(10.2, 24, 15.4, 25.4, 24);
    sp.box(11, 25.5, 13, 27.5, { y0: -6, h: 40, see: true, shoot: true, mat: 'metal' });
    craneArt(G('paint'), G('rail'));
    art.crane = { platforms: [[12, 5.6, 24.6], [9.6, 16, 26.5], [12.8, 24, 24.7]] };
    art.hook = hookArt(T, K, own); scene.add(art.hook);

    /* ---- the tower below 58 (curtain wall from the street to 55, three bare floors with netting) and the building across (overwatch) */
    G('cw').box(0, -232, 0, 46.8, 220, 46.8, { skip: 'tb' });
    { const g = G('paint'); g.col('#3a3e42').rm(0.6, 0.5).box(0, -12.4, 0, 47.2, 0.5, 47.2); // the spandrel where the glass ends
      for (const y of [-8, -4]) for (const s of [-1, 1]) { netPanel(G('net'), -23.2, y - 0.2, s * 23.2, 23.2, y + 3.6, s * 23.2); netPanel(G('net'), s * 23.2, y - 0.2, -23.2, s * 23.2, y + 3.6, 23.2); } }
    overwatchArt(G, K, art);

    /* ---- floor dressing (cover + set pieces): 58 the Cobras' lounge, 59 bare concrete, 60 the unfinished penthouse */
    dress58(B, G, P, sp, art, T, K, own, scene); dress59(B, G, P, sp, art, T, K, own, scene); dress60(B, G, P, sp, art, T, K, own, scene); dressRoof(B, G, P, sp, art);

    /* ---- the flapping plastic sheets (one merged mesh on a sheet material with a wind shader) */
    const sheetGeo = K.geo(); sheets(sheetGeo, sp, art);

    /* ---- bake: merged static meshes, the instanced props, the space */
    const MAT = { slab: K.material('concrete', { color: '#bdb7aa' }), col: K.material('concrete', { color: '#c9c3b6' }), core: K.material('concrete', { color: '#b3ada2' }),
      stair: K.material('concrete', { color: '#aaa59a' }), roof: K.material('asphalt', { color: '#6a665e' }), parapet: K.material('concrete', { color: '#c4beb2' }),
      pad: K.material(K.q === 'high' ? 'asphaltOld' : 'asphalt', { color: '#5e6266' }), padLine: 'paint', plank: K.mat.plywood, ply: K.mat.plywood, net: K.material('chainlink', { color: '#3c8a5c' }),
      cw: K.mat.glass, cw2: K.material('glassLit', { color: '#c9d4dc' }), ow: K.material('concrete', { color: '#cfc6b4' }), rebar: 'paint', rail: 'paint', paint: 'paint', block: K.material('concrete', { color: '#a19d94' }),
      corr: K.material('corrugated', { color: '#7f8a84' }), tarp: K.mat.tarp, pool: K.material('concrete', { color: '#d8d4ca' }) };
    const statics = [];
    for (const k in geos) { if (!geos[k].i.length) continue; const m = K.mesh(geos[k], MAT[k] || 'paint'); m.name = 'tw-' + k; if (k === 'cw' || k === 'cw2' || k === 'ow' || k === 'net') { m.castShadow = false; } if (k === 'cw' || k === 'cw2' || k === 'ow') m.receiveShadow = false; m.userData.rlSkip = true; scene.add(m); statics.push(m); own.push(m.geometry); }
    if (sheetGeo.i.length) { const sm = sheetMat(T, K, own), m = K.mesh(sheetGeo, sm); m.name = 'tw-sheets'; m.castShadow = false; m.userData.rlSkip = true; m.renderOrder = 2; scene.add(m); own.push(m.geometry); art.sheets = m; }
    makeGates(T, K, sp, scene, own);
    const scatter = K.scatter(scat, scene);
    if (q !== 'high') scatter.children.forEach(im => { const a = im.geometry.attributes.position.array; let r = 0; for (let i = 0; i < a.length; i += 3) r = Math.max(r, a[i] * a[i] + a[i + 2] * a[i + 2], a[i + 1] * a[i + 1] * 0.5); if (r < 1.7 * 1.7) im.castShadow = false; });
    sp.done();
    return { scene, sp, own, scatter, art };
  }

  /* ================================================================ art helpers (all into the merged geos) */
  function rebarCage(g, x, y, z, h) { g.col('#6a3a22').rm(0.8, 0.5); for (const a of [-0.36, 0.36]) for (const b of [-0.36, 0.36]) g.box(x + a, y, z + b, 0.032, h + 0.9, 0.032);
    for (const a of [-0.12, 0.12]) for (const b of [-0.36, 0.36]) { g.box(x + a, y, z + b, 0.03, h + 0.7, 0.03); g.box(x + b, y, z + a, 0.03, h + 0.7, 0.03); }
    for (let k = 0.25; k < h; k += 0.3) { g.box(x, y + k, z - 0.37, 0.76, 0.02, 0.02).box(x, y + k, z + 0.37, 0.76, 0.02, 0.02).box(x - 0.37, y + k, z, 0.02, 0.02, 0.76).box(x + 0.37, y + k, z, 0.02, 0.02, 0.76); }
    g.col('#2a6a3a').rm(0.7, 0).box(x, y, z, 0.95, 0.06, 0.95); }
  function rebarStub(g, x, y, z) { g.col('#6a3a22').rm(0.8, 0.5); for (const a of [-0.3, 0.3]) for (const b of [-0.3, 0.3]) g.box(x + a, y, z + b, 0.03, 0.9, 0.03); g.col('#e8e0cc').rm(0.6, 0); for (const a of [-0.3, 0.3]) for (const b of [-0.3, 0.3]) g.box(x + a, y + 0.88, z + b, 0.07, 0.07, 0.07); }
  // the scissor stair of one storey N -> N + 4 (treads + the half landing + rails)
  function stairArt(g, gp, N) {
    for (let i = 0; i < 12; i++) { const za = 3.9 - (i + 1) / 3, top = N + (i + 1) / 6; g.box(14.425, top - 0.28, za + 1 / 6, 2.45, 0.28, 1 / 3); }
    g.box(13.125, N + 2 - 0.3, -1.375, 5.05, 0.3, 2.55);
    for (let i = 0; i < 12; i++) { const za = -0.1 + i / 3, top = N + 2 + (i + 1) / 6; g.box(11.825, top - 0.28, za + 1 / 6, 2.45, 0.28, 1 / 3); }
    gp.col('#3a3c3e').rm(0.5, 0.7); gp.box(13.125, N, 1.9, 0.12, 2.0, 4.0, { t: [1, 1], tz: 0 });
    gp.col('#c8a020').rm(0.5, 0.6).tube([[13.125, N + 1.0, 3.9], [13.125, N + 3.0, -0.1]], 0.03, 5, {}).tube([[13.125, N + 3.0, -0.1], [13.125, N + 5.0, 3.9]], 0.03, 5, {}); }
  // a site rail along a slab edge: yellow posts, top + mid rails, a toe board; gaps = [[a, b]] along the edge
  function railLine(g, x0, z0, x1, z1, y, gaps) {
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = alongX ? x1 - x0 : z1 - z0, s0 = alongX ? x0 : z0, segs = []; let a = 0;
    const gs = (gaps || []).map(gp => [gp[0] - s0, gp[1] - s0]).sort((p, q2) => p[0] - q2[0]);
    for (const gp of gs) { if (gp[0] > a) segs.push([a, gp[0]]); a = Math.max(a, gp[1]); } if (a < L) segs.push([a, L]);
    const at = (s, h, inset) => alongX ? [x0 + s, y + h, z0 - Math.sign(z0) * inset] : [x0 - Math.sign(x0) * inset, y + h, z0 + s];
    for (const sg of segs) { const l = sg[1] - sg[0]; if (l < 0.3) continue; const n = Math.max(1, Math.round(l / 2.2));
      g.col('#e0b018').rm(0.5, 0.5); for (let i = 0; i <= n; i++) { const p = at(sg[0] + l * i / n, 0, 0.08); g.box(p[0], y, p[2], 0.06, 1.12, 0.06); }
      for (const h of [1.08, 0.56]) g.tube([at(sg[0], h, 0.08), at(sg[1], h, 0.08)], 0.024, 4, {});
      g.col('#d8d0b8').rm(0.85, 0); const p0 = at(sg[0], 0, 0.06), p1 = at(sg[1], 0, 0.06); g.box((p0[0] + p1[0]) / 2, y, (p0[2] + p1[2]) / 2, alongX ? l : 0.03, 0.15, alongX ? 0.03 : l); }
  }
  // red-white tape across a gap with no rail
  function tape(g, x0, z0, x1, z1, y) { const n = 10; for (let i = 0; i < n; i++) { const k0 = i / n, k1 = (i + 1) / n, sag = 0.12; g.col(i % 2 ? '#e8e4dc' : '#d42a1e').rm(0.6, 0);
      const ya = y + 1.0 - sag * 4 * k0 * (1 - k0), yb = y + 1.0 - sag * 4 * k1 * (1 - k1); g.tube([[lerp(x0, x1, k0), ya, lerp(z0, z1, k0)], [lerp(x0, x1, k1), yb, lerp(z0, z1, k1)]], 0.018, 3, {}); }
    g.col('#3a3a3a').rm(0.6, 0.6); g.box(x0, y, z0, 0.08, 1.05, 0.08).box(x1, y, z1, 0.08, 1.05, 0.08); }
  function netPanel(g, x0, y0, z0, x1, y1, z1) { g.quad([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]); }
  // a lattice mast (the hoist's, the antenna's): four corner tubes and zigzag bracing
  function mastArt(g, x, z, y0, y1, w, col) { const h = w / 2; g.col(col).rm(0.5, 0.6);
    for (const a of [-h, h]) for (const b of [-h, h]) g.box(x + a, y0, z + b, 0.07, y1 - y0, 0.07);
    for (let y = Math.max(y0, -24); y < y1 - 0.8; y += 0.8) { const fl = ((y * 10) | 0) % 2 ? 1 : -1; for (const s of [-h, h]) { g.tube([[x + s, y, z - h * fl], [x + s, y + 0.8, z + h * fl]], 0.018, 3, {}); g.tube([[x - h * fl, y, z + s], [x + h * fl, y + 0.8, z + s]], 0.018, 3, {}); } } }
  // the helipad: a deck on short legs, the yellow circle, the white H, edge lights, a safety net round the street edges
  function padArt(g, gp, gl) {
    g.box(-11.75, 12.9, -12.75, 22.5, 0.3, 20.5); // the deck (x -23..-0.5, z -23..-2.5)
    gp.col('#3a3c40').rm(0.6, 0.6); for (let x = -22; x <= -1; x += 3.5) for (let z = -22; z <= -3.5; z += 3.5) gp.box(x, 12, z, 0.2, 0.9, 0.2);
    gp.box(-11.75, 12.85, -2.6, 22.5, 0.35, 0.18).box(-0.6, 12.85, -12.75, 0.18, 0.35, 20.5);
    // ramps (plates)
    g.push(); g.box(1, 12.6, -12.5, 3, 0.02, 5); g.pop();
    gl.col('#e8c020').rm(0.6, 0); const cx = -11.75, cz = -12.75, R = 8.4;
    for (let i = 0; i < 48; i++) { const a0 = i / 48 * TAU, a1 = (i + 1) / 48 * TAU; gl.quad([cx + Math.cos(a0) * R, 13.215, cz + Math.sin(a0) * R], [cx + Math.cos(a0) * (R - 0.5), 13.215, cz + Math.sin(a0) * (R - 0.5)], [cx + Math.cos(a1) * (R - 0.5), 13.215, cz + Math.sin(a1) * (R - 0.5)], [cx + Math.cos(a1) * R, 13.215, cz + Math.sin(a1) * R]); }
    gl.col('#f2f0ea'); const hx = cx, hz = cz; gl.box(hx - 1.9, 13.2, hz, 0.7, 0.02, 5.2).box(hx + 1.9, 13.2, hz, 0.7, 0.02, 5.2).box(hx, 13.2, hz, 3.1, 0.02, 0.7);
    gl.col('#f2f0ea'); for (let x = -22.6; x < -1; x += 1.6) gl.box(x, 13.2, -22.75, 0.8, 0.02, 0.12).box(x, 13.2, -2.75, 0.8, 0.02, 0.12);
    gp.col('#3a3c40').rm(0.6, 0.6); for (let z = -22.6; z <= -3; z += 2.5) gp.tube([[-23, 13.1, z], [-24.4, 13.35, z]], 0.03, 3, {}); for (let x = -22.6; x <= -1; x += 2.5) gp.tube([[x, 13.1, -23], [x, 13.35, -24.4]], 0.03, 3, {});
    gp.col('#3a3c40').rm(0.5, 0.7).tube([[-24.4, 13.35, -24.4], [-24.4, 13.35, -2.5]], 0.025, 3, {}).tube([[-24.4, 13.35, -24.4], [-0.5, 13.35, -24.4]], 0.025, 3, {});
  }
  function cageArt(T, K, own) {
    const g = K.geo(), x0 = 23.15, x1 = 26.55, z0 = HZ0, z1 = HZ1, cx = (x0 + x1) / 2, cz = HZ, w = x1 - x0, d = z1 - z0;
    g.col('#4a4e52').rm(0.6, 0.6).box(cx, -0.12, cz, w, 0.12, d); g.col('#5a5e60').rm(0.7, 0.4).box(cx, -0.005, cz, w - 0.1, 0.01, d - 0.1);
    g.col('#e0b018').rm(0.45, 0.6); for (const x of [x0 + 0.05, x1 - 0.05]) for (const z of [z0 + 0.05, z1 - 0.05]) g.box(x, 0, z, 0.1, 2.6, 0.1);
    for (const y of [0.05, 1.1, 2.55]) { g.box(cx, y, z0 + 0.05, w, 0.06, 0.06).box(cx, y, z1 - 0.05, w, 0.06, 0.06).box(x1 - 0.05, y, cz, 0.06, 0.06, d); }
    g.col('#3a3e42').rm(0.6, 0.6).box(cx, 2.6, cz, w + 0.1, 0.1, d + 0.1);
    g.col('#d8d4c8').rm(0.5, 0).box(x1 - 0.4, 1.0, z0 + 0.2, 0.3, 0.45, 0.14); g.col('#c42a1a').rm(0.4, 0, 0.6, 0).box(x1 - 0.32, 1.25, z0 + 0.13, 0.06, 0.06, 0.02); g.col('#2aa84a').rm(0.4, 0, 0.6, 0).box(x1 - 0.46, 1.25, z0 + 0.13, 0.06, 0.06, 0.02);
    g.col('#ffb020').rm(0.3, 0, 3.0, 0).cyl(x1 - 0.5, 2.7, z1 - 0.5, 0.12, 0.1, 0.18, 8); // the beacon
    g.col('#3a3e42').rm(0.6, 0.7).box(x1 + 0.12, 0.4, cz, 0.3, 1.8, 1.0); // the drive unit on the mast side
    const m = K.mesh(g, 'paint'); own.push(m.geometry);
    const ng = K.geo(); netPanel(ng, x0, 0.1, z0 + 0.02, x1, 2.5, z0 + 0.02); netPanel(ng, x0, 0.1, z1 - 0.02, x1, 2.5, z1 - 0.02); netPanel(ng, x1 - 0.02, 0.1, z0, x1 - 0.02, 2.5, z1);
    const gate = K.geo(); gate.col('#e0b018').rm(0.45, 0.6).box(x0 + 0.06, 0, cz, 0.06, 2.4, d - 0.2); const nm = K.mesh(ng, K.material('chainlink', { color: '#c8c8c0' })); own.push(nm.geometry);
    const gm = K.mesh(gate, 'paint'); own.push(gm.geometry); gm.name = 'gate';
    const grp = new T.Group(); grp.name = 'tw-cage'; grp.add(m, nm, gm); grp.userData.gate = gm; return grp;
  }
  function scaffoldArt(g, gpl, gn) {
    g.col('#9aa0a4').rm(0.4, 0.85);
    const xs = [-27.5, -25.25, -23.05], zs = [-15.1, -13.5, -11, -8.5, -6.5];
    for (const x of xs) for (const z of zs) g.box(x, -12, z, 0.05, 25.2, 0.05);
    for (let y = -12; y <= 13; y += 2) { for (const x of xs) g.tube([[x, y, -15.1], [x, y, -6.5]], 0.024, 4, {}); for (const z of zs) g.tube([[-27.5, y, z], [-23.05, y, z]], 0.024, 4, {}); }
    for (let y = -11; y <= 9; y += 2) g.tube([[-27.5, y, -15.1], [-27.5, y + 2, -6.5]], 0.02, 3, {});
    for (const y of [4, 8]) { g.col('#e0b018').rm(0.5, 0.5); } // rails at the decks
    g.col('#9aa0a4').rm(0.4, 0.85); for (const y of [5.05, 5.6, 7.05, 9.1]) g.tube([[-27.45, y, -15.05], [-27.45, y, -6.5]], 0.024, 4, {});
    g.tube([[-27.45, 7.1, -15.05], [-23.1, 7.1, -15.05]], 0.024, 4, {});
    // decks and flights (planks)
    gpl.box(-25.2, 3.7, -7.5, 4.4, 0.3, 2.0).box(-24.1, 7.7, -7.5, 2.2, 0.3, 2.0).box(-25.25, 5.7, -14.25, 4.3, 0.3, 1.5);
    gpl.push().tr(-26.35, 5, -11).rx(-Math.atan2(2, 5)).box(0, -0.25, 0, 2.1, 0.25, Math.hypot(2, 5)).pop();
    gpl.push().tr(-24.15, 7, -11).rx(Math.atan2(2, 5)).box(0, -0.25, 0, 2.1, 0.25, Math.hypot(2, 5)).pop();
    // lower decks down the face (empty)
    for (let y = -10; y < 3; y += 2) gpl.box(-25.25, y - 0.05, -10.8, 4.3, 0.05, 8.4);
    // debris netting: outside (west) and the south / north ends
    netPanel(gn, -27.6, -12, -15.2, -27.6, 13, -6.4); netPanel(gn, -27.6, -12, -15.2, -23.05, 13, -15.2);
  }
  function rampArt(g, gp) {
    const L = Math.hypot(11, 4), a = Math.atan2(4, 11);
    g.push().tr(-2.8, 10, 14).rx(a).box(0, -0.12, 0, 2.4, 0.12, L).pop();
    gp.col('#6a5030').rm(0.85, 0); g.push(); g.pop();
    gp.push().tr(-2.8, 10, 14).rx(a); for (let k = -L / 2 + 0.3; k < L / 2; k += 0.45) gp.box(0, 0, k, 2.3, 0.05, 0.06); gp.pop();
    gp.col('#5a4a3a').rm(0.85, 0); for (const x of [-3.9, -1.7]) for (const z of [11, 14, 17]) { const y = 8 + (19.5 - z) / 11 * 4; gp.box(x, 8, z, 0.12, y - 8 - 0.1, 0.12); }
    gp.col('#e0b018').rm(0.5, 0.5); for (const x of [-4.0, -1.6]) gp.tube([[x, 9.05, 19.5], [x, 13.05, 8.5]], 0.025, 4, {});
  }
  function craneArt(g, gr) {
    mastArt(g, 12, 26.5, -60, 24, 2.0, '#e8b818');
    g.col('#e8b818').rm(0.5, 0.6);
    // tie collars to the slab edges
    for (const y of [-0.6, 7.4]) { g.tube([[11, y, 25.5], [11, y, 23]], 0.08, 5, {}).tube([[13, y, 25.5], [13, y, 23]], 0.08, 5, {}); }
    // slewing unit, cab, tower head, jib, counter-jib
    g.col('#3a3e42').rm(0.6, 0.7).cyl(12, 24, 26.5, 1.4, 1.4, 0.8, 16);
    g.col('#e8b818').rm(0.5, 0.6).box(12, 24.8, 26.5, 2.6, 1.0, 2.6);
    g.col('#e8e4da').rm(0.5, 0.2).box(14.0, 24.2, 25.4, 1.8, 2.1, 1.7); g.col('#1c2a34').rm(0.1, 0.6).box(14.0, 24.9, 24.53, 1.5, 1.1, 0.04).box(14.92, 24.9, 25.4, 0.04, 1.1, 1.3);
    g.col('#e8b818').rm(0.5, 0.6); for (const a of [-0.9, 0.9]) for (const b of [-0.9, 0.9]) g.tube([[12 + a, 25.8, 26.5 + b], [12, 33, 26.5]], 0.06, 4, {});
    // jib: a triangular lattice west (x 12 -> -36) at y 26..27.6
    const J0 = 10.8, J1 = -36, y0 = 26, y1 = 27.7;
    for (const z of [26, 27]) g.box((J0 + J1) / 2, y0, z, J0 - J1, 0.12, 0.12); g.box((J0 + J1) / 2, y1, 26.5, J0 - J1, 0.12, 0.12);
    for (let x = J0; x > J1 + 1; x -= 1.6) { g.tube([[x, y0, 26], [x - 0.8, y1, 26.5]], 0.025, 3, {}).tube([[x, y0, 27], [x - 0.8, y1, 26.5]], 0.025, 3, {}).tube([[x - 0.8, y1, 26.5], [x - 1.6, y0, 26]], 0.025, 3, {}).tube([[x - 0.8, y1, 26.5], [x - 1.6, y0, 27]], 0.025, 3, {}); g.box(x, y0, 26.5, 0.04, 0.04, 1.0); }
    // counter-jib east with the counterweights
    g.box(19, 26, 26.5, 12, 0.5, 1.6); g.col('#8a8e90').rm(0.9, 0); for (let i = 0; i < 4; i++) g.box(22.5 + i * 0.85, 24.9, 26.5, 0.8, 1.6, 2.0);
    // pendant ties from the tower head
    g.col('#2a2c2e').rm(0.5, 0.8).tube([[12, 33, 26.5], [-14, 27.7, 26.5]], 0.03, 3, {}).tube([[12, 33, 26.5], [24, 26.5, 26.5]], 0.03, 3, {});
    // platforms (the snipers'): grating + rails
    gr.col('#3a3e42').rm(0.6, 0.7).box(12, 5.3, 24.6, 4, 0.3, 1.6).box(9.65, 15.7, 26.5, 2.5, 0.3, 2.4).box(12.8, 23.7, 24.7, 5.2, 0.3, 1.4);
    gr.col('#e8b818').rm(0.5, 0.6); for (const p of [[10, 14, 23.8, 5.6], [8.4, 10.9, 25.3, 16], [10.2, 15.4, 24, 24]]) gr.tube([[p[0], p[3] + 1.05, p[2]], [p[1], p[3] + 1.05, p[2]]], 0.025, 3, {});
    gr.tube([[8.4, 17.05, 25.3], [8.4, 17.05, 27.7]], 0.025, 3, {});
  }
  function hookArt(T, K, own) { // the trolley on the jib, the hook block on two falls, a bundle of beams that swings
    const g = K.geo(); g.col('#e8b818').rm(0.5, 0.6).box(0, 25.6, 0, 1.4, 0.5, 1.2); g.col('#1c1e20').rm(0.5, 0.8).box(-0.15, 15.0, 0, 0.03, 10.6, 0.03).box(0.15, 15.0, 0, 0.03, 10.6, 0.03);
    g.col('#e8b818').rm(0.5, 0.6).box(0, 14.4, 0, 0.6, 0.7, 0.4); g.col('#2a2c2e').rm(0.5, 0.8).tube([[0, 14.4, 0], [0, 14.0, 0.15], [0, 13.9, 0]], 0.05, 4, {});
    g.col('#2a2c2e').rm(0.6, 0.8).tube([[0, 13.9, 0], [-1.6, 12.6, 0]], 0.02, 3, {}).tube([[0, 13.9, 0], [1.6, 12.6, 0]], 0.02, 3, {});
    g.col('#7a2e22').rm(0.6, 0.5); for (let i = 0; i < 6; i++) g.box(0, 12.1 + (i % 2) * 0.25, -0.5 + (i >> 1) * 0.5, 4.2, 0.22, 0.2);
    const m = K.mesh(g, 'paint'); own.push(m.geometry); const grp = new T.Group(); grp.name = 'tw-hook'; grp.add(m); grp.position.set(-6, 0, 26.5); return grp; }
  // the office block across the street: a curtain-wall box with its roof at -18.8, a lattice antenna with four platforms
  function overwatchArt(G, K, art) {
    const b = PLAN.overwatchBox, cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, w = b[2] - b[0], d = b[3] - b[1], top = -18.8;
    G('cw2').box(cx, -232, cz, w, 232 + top - 1.2, d, { skip: 'b' }); G('ow').box(cx, top - 1.2, cz, w + 0.4, 1.2, d + 0.4); G('ow').box(cx, top, cz, w + 0.4, 1.1, 0.4, { }).box(cx, top, b[1], w + 0.4, 1.1, 0.4);
    const g = G('paint'); g.col('#8a8e90').rm(0.7, 0.4).box(cx + 6, top, cz + 4, 6, 2.2, 4).box(cx - 7, top, cz + 8, 4, 1.6, 3); g.col('#6a6e70').rm(0.6, 0.6).cyl(cx + 9, top, cz - 6, 2.0, 2.0, 4, 12);
    const m = PLAN.points.mast; mastArt(g, m[0], m[2], top, 20, 1.6, '#d8d4cc');
    g.col('#c4321e').rm(0.5, 0.5); for (let y = top + 4; y < 19; y += 6.5) { if (PERCH.some(p => Math.abs(p[1] + 1 - y) < 2.4)) continue; g.box(m[0], y, m[2], 1.66, 1.6, 1.66); }
    g.col('#ff2a1a').rm(0.4, 0, 5, 0).sph(m[0], 20.5, m[2], 0.25, 0.25, 0.25, 6, 3);
    g.col('#3a3e42').rm(0.6, 0.7); for (const p of PERCH) { g.box(p[0] + 0.2, p[1] - 0.15, p[2], 2.6, 0.15, 2.4); g.col('#d8b020').rm(0.5, 0.5).tube([[p[0] - 1.05, p[1] + 1.0, p[2] - 1.15], [p[0] - 1.05, p[1] + 1.0, p[2] + 1.15]], 0.025, 3, {}).col('#3a3e42').rm(0.6, 0.7); art.perches.push(p); }
    g.col('#9aa0a4').rm(0.4, 0.8); for (let y = top; y < 18; y += 0.35) g.box(m[0] + 0.95, y, m[2] + 0.5, 0.04, 0.03, 0.45);
  }

  /* ---- plastic sheets: a quad subdivided down its height, the bottom flaps (aSw.x = amplitude, aSw.z = phase) */
  function sheetQuad(g, x0, z0, x1, z1, yTop, yBot, ph) { const R = 5; for (let r = 0; r < R; r++) { const t0 = r / R, t1 = (r + 1) / R, ya = lerp(yTop, yBot, t0), yb = lerp(yTop, yBot, t1);
      const a0 = 0.32 * t0 * t0, a1 = 0.32 * t1 * t1; const i0 = g.p.length / 3;
      g.sway(a1, 0, ph); g.quad([x0, yb, z0], [x1, yb, z1], [x1, ya, z1], [x0, ya, z0]);
      // the top two vertices of this row get the smaller amplitude
      g.s[(i0 + 2) * 3] = a0; g.s[(i0 + 3) * 3] = a0; } g.sway(null); }
  function sheets(g, sp, art) {
    // perimeter sheets hung outside the rails (north and west faces of 58 / 59), and inner curtains that block sight
    for (const y of [0, 4]) { for (let x = -22; x < 20; x += 3.2) if (!(y === 0 && x > 4 && x < 10)) sheetQuad(g, x, -23.25, x + 3.1, -23.25, y + 3.65, y + 0.25, x * 0.7 + y); }
    for (const y of [0, 4]) for (let z = -22; z < 20; z += 3.2) if (!(y === 4 && z > -9.5 && z < -5.5)) sheetQuad(g, -23.25, z, -23.25, z + 3.1, y + 3.65, y + 0.25, z * 0.6 + y + 1);
    const inner = (x0, z0, x1, z1, y) => { sheetQuad(g, x0, z0, x1, z1, y + 3.65, y + 0.05, x0 + z0); sp.box(Math.min(x0, x1) - 0.03, Math.min(z0, z1) - 0.03, Math.max(x0, x1) + 0.03, Math.max(z0, z1) + 0.03, { y0: y, h: 3.6, see: false, shoot: true, mat: 'cloth' }); };
    inner(-8, -14, -2, -14, 0); inner(17, 12, 17, 18, 0); inner(-14, 6, -8, 6, 4); inner(4, 14, 4, 20, 4); inner(-20, -6, -14, -6, 8);
    art.sheetN = g.i.length / 6;
  }
  function sheetMat(T, K, own) {
    const m = K.mat.sheet.clone(); m.side = T.DoubleSide; const U = K.U;
    m.onBeforeCompile = sh => { sh.uniforms.twTime = U.time; sh.vertexShader = 'attribute vec3 aSw; uniform float twTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float ph = aSw.z + position.x * 0.45 + position.z * 0.45; float f = sin( twTime * 2.3 + ph ) * 0.7 + sin( twTime * 5.9 + ph * 1.9 + position.y * 1.3 ) * 0.3;
        transformed += objectNormal * aSw.x * f * 1.6 + vec3( 0.0, aSw.x * abs( f ) * 0.4, 0.0 ); }`); };
    m.customProgramCacheKey = () => 'twSheet'; own.push(m); return m;
  }

  /* ================================================================ floor dressing: every piece of cover is a box with its art */
  const COVER_LOW = 1.1;
  function glassMat(T, own) { if (glassMat._m && glassMat._r === T) return glassMat._m; const m = new T.MeshStandardMaterial({ color: 0x9cc4c6, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.42, envMapIntensity: 1.6, depthWrite: false, side: T.DoubleSide }); own.push(m); glassMat._m = m; glassMat._r = T; return m; }
  // an A-frame stillage of glass panes: the steel frame is static art, the panes are a mesh the box hides when it breaks
  function glassPallet(B, G, art, T, K, own, scene, x, y, z, alongX, tag) {
    const L = 2.6, D = 1.3, g = G('paint'); g.col('#2c5a8a').rm(0.5, 0.6);
    g.push().tr(x, y, z).ry(alongX ? 0 : PI / 2); g.box(0, 0, 0, L, 0.14, D); for (const s of [-1, 1]) { g.box(s * (L / 2 - 0.05), 0.14, 0, 0.08, 2.05, 0.08); g.tube([[s * (L / 2 - 0.05), 0.14, -D / 2 + 0.05], [s * (L / 2 - 0.05), 2.1, 0], [s * (L / 2 - 0.05), 0.14, D / 2 - 0.05]], 0.035, 4, {}); }
    g.box(0, 2.05, 0, L, 0.08, 0.08); g.pop();
    const pg = K.geo(); pg.col('#ffffff').rm(0.1, 0); pg.push().tr(x, y, z).ry(alongX ? 0 : PI / 2);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { pg.push().tr(0, 0.16, s * (0.12 + i * 0.05)).rx(-s * 0.2); pg.box(0, 0, 0, L - 0.25, 1.85, 0.012); pg.pop(); }
    pg.pop(); const pm = new T.Mesh(pg.build(), glassMat(T, own)); own.push(pm.geometry); pm.renderOrder = 3; pm.castShadow = false; pm.name = 'tw-glass'; scene.add(pm);
    const hx = alongX ? L / 2 : D / 2, hz = alongX ? D / 2 : L / 2;
    const s = B(x - hx, z - hz, x + hx, z + hz, { y0: y, h: 2.1, cover: 'high', mat: 'glass', see: true, breakable: 45, tag, user: pm });
    art.glass.push({ x, y, z, mesh: pm, solid: s, tag });
  }
  function gasPallet(art, scene, x, y, z, h) { if (!window.HModels || !HModels.gasCylinders) return; let g = null; try { g = HModels.gasCylinders(); } catch (e) { g = null; } if (!g) return;
    g.position.set(x, y, z); g.rotation.y = h || 0; scene.add(g); art.gas.push({ grp: g, x, y, z, h: h || 0 }); }
  const couch = (g, x, y, z, ry, L, c) => { g.push().tr(x, y, z).ry(ry); g.col(c).rm(0.75, 0); g.box(0, 0.08, 0, L, 0.38, 0.9).box(0, 0.08, -0.36, L, 0.86, 0.2); for (const s of [-1, 1]) g.box(s * (L / 2 - 0.12), 0.08, 0, 0.24, 0.62, 0.9);
    g.col('#2fd468').rm(0.6, 0).box(0, 0.46, 0.06, L - 0.55, 0.14, 0.7); g.col('#151515').rm(0.5, 0.3); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * (L / 2 - 0.1), 0, b * 0.36, 0.06, 0.08, 0.06); g.pop(); };
  const reel = (g, x, y, z, ry, r, w) => { g.push().tr(x, y + r, z).ry(ry).rz(PI / 2); g.col('#9a7a4e').rm(0.85, 0).cyl(-w / 2, 0, 0, r, r, 0.06, 14, { caps: 'bt' }).cyl(w / 2 - 0.06, 0, 0, r, r, 0.06, 14, { caps: 'bt' }); g.pop();
    g.push().tr(x, y + r, z).ry(ry).rz(PI / 2).tr(0, -w / 2, 0); g.col('#1c1c1e').rm(0.6, 0).cyl(0, 0.06, 0, r * 0.75, r * 0.75, w - 0.12, 14, { caps: '' }); g.pop(); };
  const boards = (g, x, y, z, ry, L, W, h, c) => { g.push().tr(x, y, z).ry(ry); g.col('#8a6a44').rm(0.85, 0); for (const s of [-1, 0, 1]) g.box(s * (L / 2 - 0.2), 0, 0, 0.12, 0.1, W); g.col(c).rm(0.8, 0).box(0, 0.1, 0, L, h - 0.1, W);
    g.col('#2a2a2e').rm(0.5, 0.6); for (const s of [-0.3, 0.3]) g.box(s * L, 0.1, 0, 0.04, h - 0.06, W + 0.02); g.pop(); };
  const lampTri = (g, x, y, z, ry, art) => { g.push().tr(x, y, z).ry(ry); g.col('#2a2c2e').rm(0.5, 0.7); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; g.tube([[Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55], [0, 1.4, 0]], 0.02, 3, {}); } g.tube([[0, 1.4, 0], [0, 2.3, 0]], 0.025, 4, {});
    g.col('#e8b818').rm(0.5, 0.4).box(0, 2.3, 0, 0.62, 0.42, 0.14); g.col('#fff6dc').rm(0.3, 0, 4.0, 0.6).box(0, 2.33, 0.075, 0.54, 0.34, 0.01); g.pop(); art.lights.push([x, y + 2.4, z]); };
  const gen = (g, x, y, z, ry) => { g.push().tr(x, y, z).ry(ry); g.col('#d8b018').rm(0.55, 0.3).box(0, 0.12, 0, 2.0, 1.05, 0.95); g.col('#2a2c2e').rm(0.6, 0.6).box(0, 0, 0, 2.1, 0.14, 1.0).box(0.7, 1.17, 0.2, 0.12, 0.35, 0.12);
    g.col('#1a1a1a').rm(0.4, 0.2).box(-0.55, 0.5, 0.48, 0.6, 0.35, 0.02); g.col('#ff5020').rm(0.4, 0, 1.2, 0).box(-0.3, 0.75, 0.485, 0.05, 0.05, 0.01); g.pop(); };
  const table = (g, x, y, z, ry, w, d, top) => { g.push().tr(x, y, z).ry(ry); g.col(top || '#c8c0b0').rm(0.7, 0).box(0, 0.72, 0, w, 0.04, d); g.col('#2a2c2e').rm(0.5, 0.7); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * (w / 2 - 0.05), 0, b * (d / 2 - 0.05), 0.04, 0.72, 0.04); g.pop(); };
  const shoring = (g, x, y, z) => { g.col('#d06a28').rm(0.6, 0.6); for (const a of [-0.9, 0, 0.9]) for (const b of [-0.9, 0, 0.9]) { g.box(x + a, y, z + b, 0.06, 3.6, 0.06); g.col('#3a3c3e').box(x + a, y, z + b, 0.16, 0.05, 0.16).col('#d06a28'); }
    g.col('#c8a060').rm(0.8, 0); for (const b of [-0.9, 0, 0.9]) g.box(x, y + 3.52, z + b, 2.4, 0.18, 0.08); g.col('#9a9c9e').rm(0.5, 0.7); g.tube([[x - 0.9, y + 0.8, z - 0.9], [x + 0.9, y + 2.6, z - 0.9]], 0.02, 3, {}).tube([[x - 0.9, y + 0.8, z + 0.9], [x + 0.9, y + 2.6, z + 0.9]], 0.02, 3, {}); };
  const rebarBundle = (g, x, y, z, ry, L) => { g.push().tr(x, y, z).ry(ry); g.col('#7a5a3a').rm(0.85, 0).box(-L * 0.3, 0, 0, 0.12, 0.12, 0.9).box(L * 0.3, 0, 0, 0.12, 0.12, 0.9); g.col('#6a3a22').rm(0.8, 0.5);
    for (let i = 0; i < 14; i++) g.box((i % 3) * 0.05, 0.13 + (i % 4) * 0.05, -0.35 + (i % 7) * 0.1, L, 0.03, 0.03); g.pop(); };
  const blocks = (g, x, y, z, ry, h) => { g.push().tr(x, y, z).ry(ry); g.col('#8a6a44').rm(0.85, 0).box(0, 0, 0, 1.2, 0.12, 1.0); g.col('#9e9a92').rm(0.9, 0); for (let r = 0; r < Math.round((h - 0.12) / 0.2); r++) for (let i = 0; i < 3; i++) g.box(-0.4 + i * 0.4, 0.12 + r * 0.2, 0, 0.38, 0.19, 0.96); g.pop(); };
  const blockWall = (B, x0, z0, x1, z1, y, h) => B(x0, z0, x1, z1, { y0: y, h, cover: h > 1.5 ? 'high' : 'low', mat: 'concrete' }, 'block');
  const tv = (g, x, y, z, ry) => { g.push().tr(x, y, z).ry(ry); g.col('#1c1c1e').rm(0.5, 0.3).box(0, 0, 0, 1.6, 0.55, 0.45); g.col('#0a0a0a').rm(0.2, 0.2).box(0, 0.6, 0, 1.9, 1.1, 0.07); g.col('#3ad0ff').rm(0.3, 0, 1.6, 0).box(0, 0.65, 0.04, 1.8, 1.0, 0.01); g.pop(); };

  function dress58(B, G, P, sp, art, T, K, own, scene) {
    const y = 0, g = G('paint');
    // the welcome committee's corner by the hoist: a card table between two cable reels
    B(18.6, -10.0, 19.9, -8.6, { y0: y, h: COVER_LOW, cover: 'low', mat: 'wood' }); reel(g, 19.25, y, -9.3, 0, 0.55, 1.2);
    B(18.6, -3.0, 19.9, -1.6, { y0: y, h: COVER_LOW, cover: 'low', mat: 'wood' }); reel(g, 19.25, y, -2.3, 0, 0.55, 1.2);
    table(g, 19.2, y, -5.9, 0, 0.9, 0.9, '#2a6a3a'); g.col('#f0ece0').rm(0.6, 0); for (let i = 0; i < 5; i++) g.box(19.0 + i * 0.09, 0.765, -5.95 + (i % 2) * 0.12, 0.06, 0.004, 0.09);
    // drywall pallets, glass, crates
    B(15.2, -14.65, 17.8, -13.35, { y0: y, h: 1.05, cover: 'low', mat: 'wood' }); boards(g, 16.5, y, -14, 0, 2.6, 1.3, 1.05, '#e8e4da');
    B(6.7, -13.15, 9.3, -11.85, { y0: y, h: 1.05, cover: 'low', mat: 'wood' }); boards(g, 8, y, -12.5, 0, 2.6, 1.3, 1.05, '#e8e4da');
    glassPallet(B, G, art, T, K, own, scene, 18, y, -17.6, true, 'glass58a'); glassPallet(B, G, art, T, K, own, scene, 5.8, y, -18.5, false, 'glass58b');
    // the site office (a portacabin) NW
    B(-21.4, -21.6, -15.4, -19.1, { y0: y, h: 2.6, cover: 'high', mat: 'metal' }); P('container', -18.4, y, -20.35, 0, { len: 6, color: 3 });
    // generator + work lights by the core
    B(4.9, -6.5, 7.1, -5.5, { y0: y, h: 1.2, cover: 'low', mat: 'metal' }); gen(g, 6, y, -6, 0);
    lampTri(g, -5.5, y, -8.5, 0.6, art); lampTri(g, 8.5, y, 13.5, -2.3, art); lampTri(g, -13.5, y, 1.5, 2.4, art);
    // the lounge (SW): couches round a TV, a pool table, the fridge, the barbecue, a rug
    G('rug').col('#3a1e2e').rm(0.95, 0).box(-15, y + 0.005, 15.5, 7.5, 0.012, 6.5);
    B(-17.4, 16.2, -12.6, 17.2, { y0: y, h: 0.98, cover: 'low', mat: 'wood' }); couch(g, -15, y, 16.7, PI, 4.6, '#1e1e22');
    B(-19.4, 12.8, -18.4, 16.0, { y0: y, h: 0.98, cover: 'low', mat: 'wood' }); couch(g, -18.9, y, 14.4, PI / 2, 3.0, '#1e1e22');
    table(g, -15, y - 0.3, 14.6, 0, 1.6, 0.8, '#2a2a2e'); tv(g, -15, y, 12.1, 0);
    B(-7.4, 15.2, -4.6, 16.8, { y0: y, h: 0.92, cover: 'low', mat: 'wood' }); g.push().tr(-6, y, 16).col('#4a2a18').rm(0.7, 0).box(0, 0, 0, 2.8, 0.78, 1.6).col('#1e6a3a').rm(0.95, 0).box(0, 0.78, 0, 2.5, 0.06, 1.3); g.pop();
    B(-21.3, 19.9, -20.1, 21.1, { y0: y, h: 1.95, cover: 'high', mat: 'metal' }); g.col('#e8e8e4').rm(0.3, 0.3).box(-20.7, y, 20.5, 1.1, 1.9, 1.1); g.col('#2fd468').rm(0.4, 0, 1.2, 0).box(-20.7, y + 1.5, 19.94, 0.6, 0.05, 0.01);
    g.col('#1a1a1a').rm(0.5, 0.6).cyl(-2.5, y, 20.2, 0.42, 0.42, 0.9, 12).col('#3a3a3a').cyl(-2.5, y + 0.9, 20.2, 0.5, 0.45, 0.12, 12);
    g.col('#6a1a1a').rm(0.7, 0).cyl(-9.5, y + 1.6, 12.6, 0.22, 0.22, 1.0, 10, { caps: 'bt' }); g.col('#2a2a2a').rm(0.5, 0.6).box(-9.5, y + 2.6, 12.6, 0.03, 1.1, 0.03);
    // crates and drinks
    for (const c of [[2.4, 14.2, 0.2], [-2.2, -18.2, 1.0], [12.4, 18.6, 0.4], [-20, 5.5, 0.7]]) { B(c[0] - 0.7, c[1] - 0.7, c[0] + 0.7, c[1] + 0.7, { y0: y, h: 1.08, cover: 'low', mat: 'wood' }); P('crate', c[0], y, c[1], c[2], { s: 1.0 }); P('crate', c[0] + 0.1, y + 0.72, c[1] - 0.05, c[2] + 0.3, { s: 0.5 }); }
    for (const d of [[-12.2, 21.0], [3.4, -21.6], [21.4, 12.2]]) { sp.circle(d[0], d[1], 0.32, { y0: y, h: 0.9, cover: 'low', mat: 'metal' }); P('drum', d[0], y, d[1], d[0], { color: 2 }); }
    // the queen's lounge sign, string lights between the columns
    P('stringLights', -11, y + 3.2, 11, 0, { to: [11, 0.2, 0], n: 14, colors: true }); P('stringLights', -22.2, y + 3.25, 11, 0, { to: [11.2, -0.05, 0], n: 14, colors: true }); P('stringLights', -11, y + 3.2, 11, 0, { to: [0, 0.05, 11.2], n: 14, colors: true });
    art.signs = art.signs || []; art.signs.push(['lounge', -11, y + 1.9, 10.53, PI], ['floor', 13.7, y + 2.6, 8.03, 0, 58], ['out', 4.5, y + 1.3, 8.03, 0], ['helmet', 22.4, y + 1.6, -8.2, -PI / 2]);
    art.graffiti = art.graffiti || []; art.graffiti.push(['cobras', 2.6, 2.0, y + 1.9, 4.5, -PI / 2], ['tag2', 2.4, 9.0, y + 1.5, 8.03, 0]);
  }

  function dress59(B, G, P, sp, art, T, K, own, scene) {
    const y = 4, g = G('paint');
    // a forest of shoring under the slab of 60 (west half): stops you, not bullets
    for (const p of [[-16, -16], [-12, -16], [-16, -12], [-19.5, -2], [-15.5, -2], [-8, 16.5], [-4, 16.5]]) { sp.box(p[0] - 1.05, p[1] - 1.05, p[0] + 1.05, p[1] + 1.05, { y0: y, h: 3.7, see: true, shoot: true, mat: 'metal' }); shoring(g, p[0], y, p[1]); }
    // formwork sheets, rebar, cement, a skip, steel
    B(-7.3, -10.6, -4.7, -9.4, { y0: y, h: 1.0, cover: 'low', mat: 'wood' }); boards(g, -6, y, -10, 0, 2.6, 1.22, 1.0, '#c99a5a');
    B(2.7, -16.6, 5.3, -15.4, { y0: y, h: 1.1, cover: 'low', mat: 'wood' }); boards(g, 4, y, -16, 0, 2.6, 1.22, 1.1, '#c99a5a');
    rebarBundle(g, -3, y, 19.5, 0, 6); rebarBundle(g, 18.8, y, 3.5, PI / 2, 5.5);
    for (const c of [[8.2, 14.2], [9.6, 14.2]]) { B(c[0] - 0.62, c[1] - 0.52, c[0] + 0.62, c[1] + 0.52, { y0: y, h: 1.05, cover: 'low', mat: 'wood' }); boards(g, c[0], y, c[1], 0, 1.2, 1.0, 1.05, '#b8b0a0'); }
    B(16.2, 15.1, 19.8, 17.0, { y0: y, h: 1.2, cover: 'low', mat: 'metal' }); g.col('#e8a018').rm(0.6, 0.4).box(18, y, 16.05, 3.4, 1.2, 1.7, { t: [1.08, 1.12] }); g.col('#2a2c2e').box(18, y + 1.18, 16.05, 3.7, 0.08, 1.95);
    B(14.0, 9.4, 18.0, 10.6, { y0: y, h: 0.95, cover: 'low', mat: 'metal' }); g.col('#7a2e22').rm(0.6, 0.5); for (let i = 0; i < 5; i++) g.box(16, y + (i % 2) * 0.3, 9.6 + (i >> 1) * 0.4 + (i % 2) * 0.2, 4.0, 0.3, 0.2);
    // the welding corner: a cart, two cylinder pallets (they blow), sparks
    gasPallet(art, scene, 13.6, y, 19.6, PI); gasPallet(art, scene, -9.8, y, 4.6, 0);
    g.col('#2a5a8a').rm(0.6, 0.4).box(11.5, y, 18.6, 0.8, 0.9, 0.5).col('#1a1a1a').box(11.5, y + 0.9, 18.6, 0.5, 0.35, 0.4);
    glassPallet(B, G, art, T, K, own, scene, 19, y, -12, false, 'glass59a'); glassPallet(B, G, art, T, K, own, scene, -1.5, y, 9.8, true, 'glass59b');
    B(-12.1, -21.5, -9.9, -20.5, { y0: y, h: 1.2, cover: 'low', mat: 'metal' }); gen(g, -11, y, -21, 0);
    lampTri(g, 6.5, y, -9, 0.4, art); lampTri(g, -9.5, y, 9.5, -0.6, art);
    // a mortar mixer and wheelbarrows
    g.col('#d0402a').rm(0.6, 0.3).push().tr(5.5, y + 0.9, 19.5).rz(0.5).cyl(0, -0.45, 0, 0.5, 0.35, 0.9, 12).pop(); g.col('#2a2c2e').box(5.5, y, 19.5, 0.9, 0.5, 0.8);
    sp.circle(5.5, 19.5, 0.6, { y0: y, h: 1.1, cover: 'low', mat: 'metal' });
    art.signs.push(['floor', 13.7, y + 2.6, 8.03, 0, 59], ['helmet', -22.4, y + 1.6, -7.5, PI / 2]); art.graffiti.push(['cobras', 2.4, 2.0, y + 1.8, -1, -PI / 2]);
    art.drums.push([12.2, y, 21.4], [-20.8, y, 8.5]);
  }

  function dress60(B, G, P, sp, art, T, K, own, scene) {
    const y = 8, g = G('paint');
    // north (under the roof): the Cobras' armoury, formwork tables, the war table
    for (const c of [[-17, -17.5, 0], [-17, -14.5, 0], [-13.5, -19.5, PI / 2]]) { B(c[0] - 0.9, c[1] - 0.4, c[0] + 0.9, c[1] + 0.4, { y0: y, h: 1.0, cover: 'low', mat: 'wood' }); P('crateMil', c[0], y, c[1], c[2], { len: 1.7 }); P('crateMil', c[0], y + 0.5, c[1], c[2] + 0.05, { len: 1.7 }); }
    table(g, 6, y, -14, 0.1, 2.2, 1.1, '#3a3a3e'); g.col('#d8d0b8').rm(0.8, 0).box(6, y + 0.765, -14, 1.2, 0.004, 0.8);
    B(3.7, -18.6, 6.3, -17.4, { y0: y, h: 1.1, cover: 'low', mat: 'wood' }); boards(g, 5, y, -18, 0, 2.6, 1.2, 1.1, '#c99a5a');
    glassPallet(B, G, art, T, K, own, scene, 18.4, y, -16, false, 'glass60a');
    for (const p of [[-6, -6], [-2, -6]]) { sp.box(p[0] - 1.05, p[1] - 1.05, p[0] + 1.05, p[1] + 1.05, { y0: y, h: 3.7, see: true, shoot: true, mat: 'metal' }); shoring(g, p[0], y, p[1]); }
    lampTri(g, -9, y, -10, 0.2, art);
    // south (open sky): the half-built penthouse in blockwork, the raised pool shell, stud frames
    blockWall(B, 6, 12, 11.5, 12.25, y, 2.4); blockWall(B, 13, 12, 20, 12.25, y, 1.1); blockWall(B, 6, 12, 6.25, 15, y, 2.4); blockWall(B, 6, 17, 6.25, 21, y, 1.1);
    blockWall(B, 13, 16.5, 17, 16.75, y, 1.1); blockWall(B, 20, 12, 20.25, 15.5, y, 2.4);
    for (const p of [[7, 21.6], [10.5, 21.6]]) { B(p[0] - 0.6, p[1] - 0.5, p[0] + 0.6, p[1] + 0.5, { y0: y, h: 1.1, cover: 'low', mat: 'concrete' }); blocks(g, p[0], y, p[1], 0, 1.1); }
    // the pool shell (x -20..-9, z 12..19): 1.1 m walls, a gap to walk in at the east end
    const pw = (x0, z0, x1, z1) => B(x0, z0, x1, z1, { y0: y, h: 1.1, cover: 'low', mat: 'concrete' }, 'pool');
    pw(-20, 12, -9, 12.3); pw(-20, 18.7, -9, 19); pw(-20, 12.3, -19.7, 18.7); pw(-9.3, 12.3, -9, 14.6); pw(-9.3, 16.6, -9, 18.7);
    G('pool').box(-14.5, y, 15.5, 10.4, 0.06, 6.4); G('water').col('#5a7a74').rm(0.05, 0.2).box(-15.5, y + 0.07, 14.6, 4.2, 0.01, 2.6);
    g.col('#c8ccd0').rm(0.3, 0.9).tube([[-19.4, y + 1.6, 16.4], [-19.4, y + 1.1, 16.4], [-19.6, y + 0.3, 16.4]], 0.025, 4, {}).tube([[-19.4, y + 1.6, 15.8], [-19.4, y + 1.1, 15.8], [-19.6, y + 0.3, 15.8]], 0.025, 4, {});
    // stud frames (see / shoot through), the cement mixer, blocks, gas, glass
    for (const x of [-6, -5.4]) { sp.box(x - 0.05, 10, x + 0.05, 16, { y0: y, h: 3.0, see: true, shoot: true, mat: 'metal' }); }
    g.col('#b8bcc0').rm(0.4, 0.8); for (let z = 10; z <= 16; z += 0.6) g.box(-5.7, y, z, 0.6, 3.0, 0.04); g.box(-5.7, y, 13, 0.6, 0.05, 6).box(-5.7, y + 2.95, 13, 0.6, 0.05, 6);
    B(-0.6, 12.4, 0.6, 13.6, { y0: y, h: 1.1, cover: 'low', mat: 'concrete' }); blocks(g, 0, y, 13, 0.1, 1.1);
    B(16.4, 9.1, 17.6, 10.1, { y0: y, h: 1.1, cover: 'low', mat: 'concrete' }); blocks(g, 17, y, 9.6, 0, 1.1);
    gasPallet(art, scene, 3.5, y, 21.3, 0);
    glassPallet(B, G, art, T, K, own, scene, 2, y, 18.2, true, 'glass60b');
    g.col('#d0402a').rm(0.6, 0.3).push().tr(-7, y + 0.9, 21).rz(0.5).cyl(0, -0.45, 0, 0.5, 0.35, 0.9, 12).pop(); sp.circle(-7, 21, 0.6, { y0: y, h: 1.1, cover: 'low', mat: 'metal' });
    art.signs.push(['floor', 13.7, y + 2.6, 8.03, 0, 60]); art.graffiti.push(['cobras', 3.0, 9.5, y + 1.6, 8.04, 0]);
  }

  function dressRoof(B, G, P, sp, art) {
    const y = 12, g = G('paint');
    // NESHER's body (the rig comes from HFly or a stand-in): high cover, the tail boom, the stub wings
    const nx = NESHER_AT.x, nz = NESHER_AT.z;
    B(nx - 2.6, nz - 1.22, nx + 4.4, nz + 1.22, { y0: 13.2, h: 2.6, cover: 'high', mat: 'metal', tag: 'nesher' });
    B(nx - 8.8, nz - 0.4, nx - 2.6, nz + 0.4, { y0: 13.2, h: 1.6, cover: 'low', mat: 'metal', tag: 'nesher' });
    // roof plant: air handlers (low cover), water tanks (high), the windsock, the fuel corner
    for (const c of [[7.5, -18.5, 3.2, 1.8], [18.5, -11, 1.8, 3.2], [8, -8.5, 2.6, 1.6]]) { B(c[0] - c[2] / 2, c[1] - c[3] / 2, c[0] + c[2] / 2, c[1] + c[3] / 2, { y0: y, h: 1.15, cover: 'low', mat: 'metal' }); g.col('#9aa0a2').rm(0.5, 0.6).box(c[0], y, c[1], c[2], 1.15, c[3]); g.col('#2a2c2e').cyl(c[0], y + 1.15, c[1], 0.45, 0.45, 0.05, 12); }
    for (const p of [[19.2, -19.2], [19.2, -15.6]]) { sp.circle(p[0], p[1], 1.25, { y0: y, h: 2.8, cover: 'high', mat: 'metal' }); g.col('#c8ccd0').rm(0.4, 0.6).cyl(p[0], y + 0.4, p[1], 1.2, 1.2, 2.4, 16); g.col('#3a3e42').box(p[0], y, p[1], 1.6, 0.4, 1.6); }
    g.col('#3a3e42').rm(0.5, 0.7).box(-21.6, y, 0.6, 0.12, 5.5, 0.12); g.col('#ff6a1a').rm(0.6, 0).push().tr(-21.6, y + 5.2, 0.6).ry(-0.6).cyl(0, 0, 0, 0.3, 0.12, 1.6, 8, { caps: '' }).pop();
    art.drums.push([0.9, 12, -20.6], [1.9, 12, -20.9]);
    B(-0.2, -22.4, 2.8, -21.2, { y0: y, h: 1.1, cover: 'low', mat: 'metal' }); g.col('#c42a1a').rm(0.5, 0.4).box(1.3, y, -21.8, 3.0, 1.1, 1.2);
    art.signs.push(['helipad', -0.4, 13.2 + 0.6, -6, PI / 2]);
  }

  /* ================================================================ the helicopters: HFly's rigs when HFly is loaded, else stand-ins of the same
     size with the same rig shape (group, rotor, setTied, setTag, setRotor, setDamage, update(dt, { rpm }), dispose, anchors).
     Rig space: +z nose, +x LEFT, origin on the ground between the skids. */
  const HDIM = { nesher: { rotorR: 7.3, hubY: 3.9, noseZ: 4.6, tailZ: -8.6, width: 2.44 }, cobra2: { rotorR: 5.6, hubY: 3.1, noseZ: 5.0, tailZ: -5.6, width: 1.1 } };
  const NESHER_ANCH = { pilotDoor: [-2.15, 0, 2.2], doorL: [2.25, 0, 0.25], doorR: [-2.25, 0, 0.25] };
  function heliRig(H, kind, o) {
    o = o || {};
    if (window.HFly && HFly.heli && !M._noFly) { try { const r = HFly.heli(kind, Object.assign({ H }, o)); if (r && r.group) { r._hf = true; return r; } } catch (e) { console.warn('HTower: HFly.heli', e); } }
    return standIn(H, kind, o);
  }
  function standIn(H, kind, o) {
    const T = H.T, K = kit(), D = HDIM[kind] || HDIM.nesher, own = [], g = K.geo(), big = kind === 'nesher';
    const dark = big ? '#16181a' : '#121410', neon = '#39ff14';
    if (big) {
      // the cabin: a tapered box, the nose, the engine deck, the tail boom, the fin, the stabiliser, skids, stub wings + pods, door guns
      g.col(dark).rm(0.55, 0.35).box(0, 0.55, 0.6, 2.3, 1.95, 4.8, { t: [0.92, 0.9] }).box(0, 0.75, 3.4, 2.0, 1.5, 1.2, { t: [0.7, 0.55], tz: 0.25 });
      g.box(0, 2.45, -0.4, 1.5, 0.75, 3.6, { t: [0.85, 0.8] }); g.col('#2a2c2e').rm(0.5, 0.6).box(0.6, 2.6, -1.9, 0.5, 0.45, 0.6).box(-0.6, 2.6, -1.9, 0.5, 0.45, 0.6);
      g.col(dark).rm(0.55, 0.35).push().tr(0, 1.75, -1.6).rx(PI / 2 - 0.03).cyl(0, 0, 0, 0.5, 0.22, 7.0, 10).pop();
      g.box(0, 1.6, -8.3, 0.18, 2.4, 1.3, { t: [1, 0.7], tz: -0.3 }); g.box(0, 1.85, -7.2, 2.6, 0.08, 0.7);
      g.col(neon).rm(0.4, 0, 1.4, 0).box(1.16, 1.5, 0.8, 0.02, 0.18, 3.6).box(-1.16, 1.5, 0.8, 0.02, 0.18, 3.6).box(0.1, 2.0, -8.3, 0.02, 0.9, 0.7);
      g.col('#2a2c2e').rm(0.5, 0.7); for (const s of [-1, 1]) { g.tube([[s * 1.35, 0.1, -1.8], [s * 1.35, 0.1, 3.2], [s * 1.35, 0.35, 3.8]], 0.06, 5, {}); g.tube([[s * 1.35, 0.1, -1.0], [s * 1.0, 0.65, -0.8]], 0.05, 4, {}).tube([[s * 1.35, 0.1, 2.3], [s * 1.0, 0.65, 2.1]], 0.05, 4, {}); }
      g.col(dark).rm(0.55, 0.35); for (const s of [-1, 1]) { g.box(s * 1.65, 1.15, -0.4, 1.1, 0.12, 0.8); g.col('#3a3e30').rm(0.6, 0.3).push().tr(s * 2.05, 0.95, -0.1).rx(PI / 2).cyl(0, -0.9, 0, 0.22, 0.22, 1.6, 10, { caps: 'bt' }).pop().col(dark).rm(0.55, 0.35); }
      g.col('#1a1a1a').rm(0.4, 0.8); for (const s of [-1, 1]) g.push().tr(s * 1.3, 1.6, 0.4).rx(PI / 2).cyl(0, 0, 0, 0.06, 0.06, 1.1, 6).pop();
      const gl = K.geo(); gl.col('#ffffff').box(0, 1.1, 3.55, 1.7, 0.95, 0.9, { t: [0.72, 0.5], tz: 0.15 }); for (const s of [-1, 1]) gl.box(s * 1.14, 1.2, 1.9, 0.02, 0.8, 1.3);
      const gm = K.mesh(gl, K.mat.glassV); own.push(gm.geometry);
      var glass = gm;
    } else {
      g.col(dark).rm(0.5, 0.35).box(0, 0.6, 0.3, 1.05, 1.55, 5.4, { t: [0.85, 0.8] }).box(0, 0.85, 3.6, 0.9, 1.0, 1.6, { t: [0.55, 0.5], tz: 0.3 });
      g.push().tr(0, 1.4, -2.2).rx(PI / 2 - 0.04).cyl(0, 0, 0, 0.36, 0.16, 3.6, 8).pop(); g.box(0, 1.2, -5.5, 0.12, 1.8, 0.9, { t: [1, 0.6], tz: -0.25 });
      for (const s of [-1, 1]) { g.box(s * 1.05, 1.0, 0.2, 1.3, 0.1, 0.7); g.col('#2a2e22').rm(0.6, 0.3).push().tr(s * 1.55, 0.78, 0.4).rx(PI / 2).cyl(0, -0.7, 0, 0.17, 0.17, 1.3, 8, { caps: 'bt' }).pop().col(dark).rm(0.5, 0.35); }
      g.col('#1a1a1a').rm(0.4, 0.8).push().tr(0, 0.5, 4.2).rx(PI / 2).cyl(0, 0, 0, 0.05, 0.05, 1.3, 6).pop(); g.box(0, 0.35, 4.0, 0.35, 0.3, 0.5);
      g.col(neon).rm(0.4, 0, 1.4, 0).box(0.53, 1.3, 0.5, 0.02, 0.12, 3.6).box(-0.53, 1.3, 0.5, 0.02, 0.12, 3.6);
      g.col('#2a2c2e').rm(0.5, 0.7); for (const s of [-1, 1]) g.tube([[s * 0.8, 0.08, -1.4], [s * 0.8, 0.08, 2.4], [s * 0.8, 0.3, 2.9]], 0.05, 4, {});
      const gl = K.geo(); gl.col('#ffffff').box(0, 1.6, 1.6, 0.86, 0.7, 2.8, { t: [0.6, 0.85] }); const gm = K.mesh(gl, K.mat.glassV); own.push(gm.geometry); var glass = gm;
    }
    const body = K.mesh(g, 'paint'); own.push(body.geometry);
    // the rotor: hub + 4 blades (a group that spins), the tail rotor
    const rg = K.geo(); rg.col('#2a2c2e').rm(0.5, 0.7).cyl(0, -0.35, 0, 0.18, 0.12, 0.5, 10);
    rg.col('#1a1c1e').rm(0.5, 0.4); for (let i = 0; i < 4; i++) rg.push().ry(i * PI / 2 + PI / 4).box(0, 0, D.rotorR / 2, 0.42, 0.05, D.rotorR).pop();
    const rotor = K.mesh(rg, 'paint'); own.push(rotor.geometry); const rotorG = new T.Group(); rotorG.add(rotor); rotorG.position.set(0, D.hubY, big ? -0.2 : 0.2);
    const tg = K.geo(); tg.col('#1a1c1e').rm(0.5, 0.4); for (let i = 0; i < 2; i++) tg.push().rx(i * PI / 2).box(0, -0.6, -0.05, 0.03, 1.2, 0.18).pop();
    const trm = K.mesh(tg, 'paint'); own.push(trm.geometry); const tail = new T.Group(); tail.add(trm); tail.position.set(big ? 0.15 : 0.1, big ? 2.2 : 1.7, D.tailZ + 0.3);
    // tie-down straps (orange): a blade to the tail, the skids to the deck
    const sg = K.geo(); sg.col('#ff7a1a').rm(0.8, 0); const bl = PI / 4; sg.tube([[Math.sin(bl + PI) * D.rotorR * 0.95, D.hubY - 0.1, -0.2 + Math.cos(bl + PI) * D.rotorR * 0.95], [Math.sin(bl + PI) * D.rotorR * 0.95, 0.02, -0.2 + Math.cos(bl + PI) * D.rotorR * 0.95 - 0.3]], 0.02, 3, {});
    for (const s of [-1, 1]) for (const z of [-1.2, 2.6]) sg.tube([[s * 1.35, 0.12, z], [s * 1.9, 0.0, z]], 0.025, 3, {});
    const straps = K.mesh(sg, 'paint'); own.push(straps.geometry);
    const grp = new T.Group(); grp.name = 'tw-heli-' + kind; grp.add(body, glass, rotorG, tail, straps);
    let tag = null;
    const rig = { kind, group: grp, rotor: rotorG, tail, glass, rpm: 0, damage: 0, rotorR: D.rotorR, hubY: D.hubY, standIn: true, anchors: big ? NESHER_ANCH : { pilotDoor: [-0.9, 0, 1.6] },
      setTied(on) { straps.visible = !!on; if (on) { this.rpm = 0; rotorG.rotation.y = 0; } },
      setTag(on) { if (on && !tag && big) { try { tag = K.graffiti('sofa', 2.2); tag.position.set(-0.5, 1.75, -4.8); tag.rotation.y = -PI / 2; grp.add(tag); } catch (e) {} } if (tag) tag.visible = !!on; },
      setRotor(rpm) { this.rpm = rpm; }, setDamage(k) { this.damage = k; }, setDoor() {},
      update(dt, u) { if (u && u.rpm !== undefined) this.rpm = u.rpm; rotorG.rotation.y += this.rpm * dt * 2.6; tail.rotation.x += this.rpm * dt * 9; },
      dispose() { for (const x of own) { try { if (x.isBufferGeometry) freeGeo(x); else x.dispose(); } catch (e) {} } if (grp.parent) grp.parent.remove(grp); } };
    rig.setTied(!!o.tied); return rig;
  }

  /* ---- NESHER parked on the pad, tied down */
  function makeNesher(H) {
    const r = heliRig(H, 'nesher', { tied: true, rpm: 0 }); if (!r) return null;
    r.group.position.set(NESHER_AT.x, NESHER_AT.y, NESHER_AT.z); r.group.rotation.y = NESHER_AT.h;
    try { if (r.setTied) r.setTied(true); } catch (e) {} try { if (r.setRotor) r.setRotor(0); } catch (e) {}
    M.scene.add(r.group); try { if (kit().casters) kit().casters(r.group); } catch (e) {}
    return r;
  }
  // a rig-space point of NESHER -> arena-local
  const _np = [0, 0, 0];
  function nesherAt(p, out) { out = out || _np; const h = NESHER_AT.h, c = Math.cos(h), s = Math.sin(h); out[0] = NESHER_AT.x + p[0] * c + p[2] * s; out[1] = NESHER_AT.y + p[1]; out[2] = NESHER_AT.z - p[0] * s + p[2] * c; return out; }

  /* ================================================================ systems: the backdrop, the hoist, the barricades, the crane hook, Yoav's overwatch,
     the hazards (glass, gas, drums), the signs, the crew in the rising cage */

  /* ---- the basin 231 m below; the downtown boxes standing where the building across and the crane are go (a box = 24 vertices) */
  function makeBackdrop(K) {
    let bd = null; try { bd = K.backdrop(M.scene, { from: PLAN.origin, height: BASE, inner: 150 }); } catch (e) { console.warn('HTower: backdrop', e); return null; }
    const ob = PLAN.overwatchBox, clr = [[ob[0] - 8, ob[1] - 8, ob[2] + 8, ob[3] + 8], [-45, -45, 45, 45], [-50, 15, 30, 40]];
    // the kit's own downtown is a random cluster: inside NBR_R it gives way to HLA's real towers (makeNeighbours), so the
    // bridge film's skyline carries on into the arena; its crown masts and beacons (in the paint mesh) go with it
    try { const gl = K.mat.glassLit, pm = K.mat.paint; bd.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return;
      if (o.material === pm) { const ix = o.geometry.index, a = o.geometry.attributes.position.array; if (!ix) return; const I = ix.array; let cut = 0;
        for (let t = 0; t + 2 < I.length; t += 3) { let far = false; for (let e = 0; e < 3; e++) { const q = I[t + e] * 3; if (hyp(a[q], a[q + 2]) > NBR_R + 30 || a[q + 1] < 20 - BASE) far = true; } if (far) continue; I[t + 1] = I[t + 2] = I[t]; cut++; }
        if (cut) ix.needsUpdate = true; return; }
      if (o.material !== gl) return; const pa = o.geometry.attributes.position, a = pa.array; let hit = 0;
      for (let v = 0; v + 24 <= pa.count; v += 24) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < 24; k++) { const x = a[(v + k) * 3], z = a[(v + k) * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
        let bad = hyp((x0 + x1) / 2, (z0 + z1) / 2) < NBR_R; for (const c of clr) if (x1 > c[0] && x0 < c[2] && z1 > c[1] && z0 < c[3]) bad = true; if (!bad) continue;
        for (let k = 1; k < 24; k++) { a[(v + k) * 3] = a[v * 3]; a[(v + k) * 3 + 1] = a[v * 3 + 1]; a[(v + k) * 3 + 2] = a[v * 3 + 2]; } hit++; }
      if (hit) { pa.needsUpdate = true; o.geometry.computeBoundingSphere(); } M._bdCut = (M._bdCut | 0) + hit; }); } catch (e) {}
    try { makeNeighbours(K, bd, clr); } catch (e) { console.warn('HTower: neighbours', e); }
    return bd;
  }
  // COBRA TOWER's neighbours: HLA's own building colliders round the tower when the city is loaded, else the same footprints
  // from NBR ([x, z, w, d, top] arena-local metres, from HLA's layout); curtain-wall boxes (HLAKit glassLit: windows light up
  // with the look's lamps) with a roof slab, a crown band that glows after dark and a red beacon on the tall ones.
  // Few draw calls (3 glass tints + 1 paint; 1 + 1 on low, where only towers of 60 m and up are kept); no shadows.
  const NBR_R = 470;
  const NBR = [[-609,-189,76,68,64],[-594,-83,31,50,97],[-636,10,21,55,79],[-582,3,21,54,38],[-608,124,49,32,95],[-488,-394,35,49,82],[-482,12,21,59,49],[-482,203,21,60,82],[-410,-294,54,47,114],[-412,-192,19,65,38],[-415,-107,43,28,129],[-393,9,32,60,64],[-426,98,32,40,174],[-393,315,32,55,53],[-420,400,45,41,114],[-312,-101,49,32,178],[-317,200,32,34,170],[-385,410,17,74,40],[-309,-291,30,51,147],[-298,103,38,43,154],[-302,405,51,45,109],[-220,-289,36,55,126],[-204,-95,55,36,239],[-208,107,44,47,215],[-235,410,24,74,36],[-206,408,27,49,131],[-229,510,35,57,42],[-188,509,35,54,60],[-113,-492,54,48,100],[-135,-287,24,68,39],[-136,-195,21,56,38],[-98,-289,43,29,149],[-109,-197,21,58,45],[-105,-91,31,40,170],[-109,8,40,40,214],[-103,9,56,31,246],[-113,110,50,51,275],[-109,112,40,38,182],[-105,207,44,42,282],[-115,410,33,53,153],[-29,-393,35,49,53],[-6,-285,49,33,164],[-14,-88,37,44,201],[8,110,41,74,41],[-29,112,26,55,318],[3,196,33,37,265],[-22,416,39,27,166],[-12,513,34,48,107],[-29,607,35,66,49],[10,-489,30,52,92],[12,-399,35,53,42],[98,-488,36,56,91],[90,-282,55,37,165],[91,-187,76,65,38],[80,-85,44,48,208],[102,119,32,29,183],[75,210,27,50,198],[64,313,21,51,64],[91,412,76,64,68],[81,515,40,52,108],[169,-488,32,66,49],[163,-399,19,50,57],[188,-392,19,58,49],[188,-178,55,32,151],[163,-94,19,50,75],[182,19,44,43,153],[195,516,46,56,102],[207,-490,32,73,49],[215,10,15,74,41],[200,211,33,54,187],[313,-287,32,57,60],[286,-175,32,36,132],[300,21,50,47,141],[269,110,19,61,45],[294,209,70,62,53],[308,305,33,49,115],[296,491,52,30,87],[367,10,29,74,37],[319,113,19,65,57],[391,-294,21,46,38],[407,-203,38,40,95],[399,2,26,51,120],[398,309,40,53,99],[497,-198,44,43,85],[512,109,35,61,45]];
  function nbrList(clr, low) { const o = PLAN.origin, out = [], H = window.HLA, f = H && H.world && H.world.solids ? H.world.solids : H && H.solids;
    const ok = (x, z, w, d, top) => { if (hyp(x, z) > 650 || top < (low ? 60 : 30) || w > 90 || d > 90) return false; for (const c of clr) if (x + w / 2 > c[0] && x - w / 2 < c[2] && z + d / 2 > c[1] && z - d / 2 < c[3]) return false; return true; };
    if (typeof f === 'function') { try { const L = []; f(o[0], o[1], 650, L); for (const c of L) { if (c.kind !== 'building' || c.y0 > 1) continue; const w = c.maxX - c.minX, d = c.maxZ - c.minZ, x = (c.minX + c.maxX) / 2 - o[0], z = (c.minZ + c.maxZ) / 2 - o[1]; if (ok(x, z, w, d, c.y1)) out.push([x, z, w, d, c.y1]); } } catch (e) { out.length = 0; } }
    M._nbrSrc = out.length >= 12 ? 'hla' : 'list'; if (out.length < 12) { out.length = 0; for (const a of NBR) if (ok(a[0], a[1], a[2], a[3], a[4])) out.push(a); }
    return out; }
  function makeNeighbours(K, bd, clr) {
    const low = M.q === 'low', list = nbrList(clr, low), TINT = low ? ['#ffffff'] : ['#ffffff', '#cfdcea', '#efdcc4'], CROWN = ['#ffffff', '#ffd27a', '#7ad8ff', '#ff6a5a', '#a6ff8a', '#ffb0f0'];
    const gs = TINT.map(() => K.geo()), gp = K.geo(), hh = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
    for (const a of list) { const x = a[0], z = a[1], w = a[2], d = a[3], top = a[4] - BASE, y0 = -BASE - 0.5, g = gs[(hh(x, z, 1) * gs.length) | 0];
      let tw = w, td = d; g.col('#ffffff');
      if (a[4] > 100 && hh(x, z, 2) < 0.45) { const y1 = lerp(y0, top, 0.72 + hh(x, z, 3) * 0.12); g.box(x, y0, z, w, y1 - y0, d, { skip: 'b' }); tw = w * 0.74; td = d * 0.74; g.box(x, y1, z, tw, top - y1, td, { skip: 'tb' }); }
      else g.box(x, y0, z, w, top - y0, d, { skip: 'tb' });
      gp.col('#7d8085').rm(0.9, 0).box(x, top - 0.1, z, tw + 0.3, 0.7, td + 0.3);
      if (!low) gp.col(CROWN[(hh(x, z, 4) * CROWN.length) | 0]).rm(0.5, 0, 1.4, 1).box(x, top - 2.2, z, tw + 0.5, 1.4, td + 0.5, { skip: 'tb' });
      if (!low && a[4] > 60) gp.col('#9a9c9e').rm(0.85, 0).box(x - tw * 0.12, top + 0.6, z + td * 0.08, tw * 0.4, 2.5 + hh(x, z, 5) * 3, td * 0.42);
      if (a[4] > 110) { gp.col('#2a2e34').rm(0.5, 0.6).box(x, top + 0.6, z, 0.35, 5, 0.35); gp.col('#ff2a1a').rm(0.4, 0, 6, 0).sph(x, top + 6, z, 0.9, 0.9, 0.9, 6, 3); } }
    const mk = (g, mat) => { if (!g.i.length) return; const m = K.mesh(g, mat); m.name = 'tw-neighbours'; m.castShadow = false; m.receiveShadow = false; m.userData.rlSkip = true; m.userData.lkNoCast = true; bd.add(m); M._own.push(m.geometry); };
    gs.forEach((g, i) => mk(g, i ? K.material('glassLit', { color: TINT[i] }) : K.mat.glassLit)); mk(gp, 'paint'); M._nbrN = list.length;
  }

  /* ---- the hoist cage: one group that rides the mast; its floor and walls in the space are on only where it stands */
  function cageSet(y) { const C = M.cage; if (!C) return; C.y = C.to = y; cageSpace(); }
  function cageSpace() { const C = M.cage; if (!C) return; for (const N of [0, 4, 8]) { try { M.sp.set('cage' + N, !C.moving && Math.abs(C.y - N) < 0.05); } catch (e) {} } }
  function cageTick(dt) { const C = M.cage, g = M.art && M.art.cage; if (!C || !g) return; const d = C.to - C.y, was = C.moving;
    if (Math.abs(d) > 0.004) { const v = (M.T.fast ? 14 : C.speed || 2.6); C.y += clamp(d, -v * dt, v * dt); C.moving = true; } else { C.y = C.to; C.moving = false; }
    if (was !== C.moving) { cageSpace(); if (C.moving) { if (!C.snd) C.snd = loopH('winch', { x: 24.85, y: C.y + 1, z: HZ, level: 0.9 }); } else { if (C.snd) { try { C.snd.stop(0.3); } catch (e) {} C.snd = null; } sfx('hookClunk', { x: 24.85, y: C.y, z: HZ }); } }
    if (C.snd) try { C.snd.set({ x: 24.85, y: C.y + 1, z: HZ }); } catch (e) {}
    g.position.y = C.y; const gate = g.userData.gate; if (gate) { C.gk = lerp(C.gk || 0, C.moving ? 0 : 1, 1 - Math.exp(-dt * 4)); gate.position.z = -C.gk * 2.6; } }

  /* ---- barricades: plywood boards nailed over the stair doors, the scaffold's top and the ramp, until the floor below is clear */
  const GATES = { g59: { box: [12.6, 7.62, 14.8, 8.06], y: 4, ax: 'x' }, g60: { box: [12.6, 7.62, 14.8, 8.06], y: 8, ax: 'x' }, g60s: { box: [-23.25, -8.5, -22.85, -6.5], y: 8, ax: 'z' },
    groof: { box: [15.62, 4.4, 16.04, 6.8], y: 12, ax: 'z' }, gramp: { box: [-4.1, 19.3, -1.5, 19.75], y: 8, ax: 'x' } };
  function makeGates(T, K, sp, scene, own) { const g = K.geo(); M.gates = {};
    for (const k in GATES) { const G0 = GATES[k], b = G0.box, cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, L = G0.ax === 'x' ? b[2] - b[0] : b[3] - b[1], i0 = g.nv ? g.nv() : 0;
      g.push().tr(cx, G0.y, cz).ry(G0.ax === 'x' ? 0 : PI / 2); g.col('#c8a06a').rm(0.85, 0); g.box(0, 0, 0, L + 0.1, 2.3, 0.04); g.col('#8a6a44').rm(0.85, 0); for (const yy of [0.4, 1.7]) g.box(0, yy, 0.04, L + 0.2, 0.14, 0.05); g.push().rz(0.5).box(0, 0.2, 0.05, 0.12, 2.2, 0.05).pop(); g.pop();
      sp.box(b[0], b[1], b[2], b[3], { y0: G0.y, h: 2.4, cover: 'high', mat: 'wood', tag: 'gate_' + k }); M.gates[k] = { open: false, i0 }; }
    const m = K.mesh(g, K.mat.plywood); m.name = 'tw-gates'; scene.add(m); own.push(m.geometry); M._gateMesh = m;
    // one mesh for all of them: an open gate collapses its share of the vertices (kept in a copy to put back)
    M._gatePos = m.geometry.attributes.position.array.slice(); M._gateOrder = Object.keys(GATES); }
  function gateSet(k, open) { const G1 = M.gates && M.gates[k]; if (!G1 || G1.open === open) return; G1.open = open; try { M.sp.set('gate_' + k, !open); } catch (e) {}
    const m = M._gateMesh; if (!m) return; const keys = M._gateOrder, a = m.geometry.attributes.position.array, P0 = M._gatePos, i = keys.indexOf(k), n = keys.length, per = a.length / n; // every gate has the same vertex count
    for (let j = i * per; j < (i + 1) * per; j++) a[j] = open ? P0[i * per + (j % 3)] : P0[j]; m.geometry.attributes.position.needsUpdate = true;
    if (open) { const b = GATES[k].box; sfx('meleeHit', { x: (b[0] + b[2]) / 2, y: GATES[k].y + 1, z: (b[1] + b[3]) / 2 }, 'hitDirt'); } }
  function gatesFor(ph) { // what is open when a phase starts
    const i = PHASES.indexOf(ph); gateSet('g59', i >= 2); gateSet('g60', i >= 3); gateSet('g60s', i >= 3); gateSet('groof', i >= 4); gateSet('gramp', i >= 4); }

  /* ---- the crane: the hook's bundle of beams swings in the wind; the jib creaks */
  function hookTick(dt) { const h = M.art && M.art.hook; if (!h) return; const t = M.t; h.rotation.z = Math.sin(t * 0.7) * 0.035 + Math.sin(t * 1.9) * 0.01; h.rotation.x = Math.sin(t * 0.53 + 1) * 0.03;
    M._creak = (M._creak || 6) - dt; if (M._creak <= 0) { M._creak = rr(9, 16); sfx('metalGroan', { x: -6, y: 20, z: 26.5, vol: 0.35, duration: 1.8 }); } }

  /* ---- Yoav on the antenna across the street: mark with T while aiming (HGun.action), he takes it from off-screen */
  const OW = { log: [], cd: 0, pend: null, marks: 0, shots: 0, kills: 0, perch: 0, nagT: 0, botT: 4, ac: null, rigs: null, laser: null };
  const OW_CD = 9, _ot = [0, 0, 0];
  function owMake(T, K) {
    OW.cd = 0; OW.pend = null; OW.marks = 0; OW.shots = 0; OW.kills = 0; OW.perch = 0; OW.botT = 4; OW.rigs = {};
    if (window.HModels && HModels.person) for (const id of (M.q === 'low' ? ['yoav'] : ['yoav', 'nehorai'])) { try { const r = HModels.person(id, { outfit: 'combat' }); M.scene.add(r.group); OW.rigs[id] = r; try { if (K.casters) K.casters(r.group); } catch (e) {} } catch (e) {} }
    const lm = new T.MeshBasicMaterial({ color: new T.Color(3, 0.15, 0.1), transparent: true, opacity: 0.55, depthWrite: false, fog: false }); M._dispose.push(lm);
    const lg = new T.BoxGeometry(0.025, 0.025, 1); lg.translate(0, 0, 0.5); M._dispose.push(lg); OW.laser = new T.Mesh(lg, lm); OW.laser.visible = false; OW.laser.renderOrder = 15; OW.laser.userData.rlSkip = true; M.scene.add(OW.laser);
    owPerch(0);
    OW.ac = HGun.action({ id: 'tw-ow', key: 'KeyT', label: tx('tw_mark'), icon: 'eye', cooldown: OW_CD, can: (m, a) => owCan(a, true), onPress: (m, a) => owMark(owPick(a)) });
  }
  function owPerch(i) { OW.perch = clamp(i, 0, PERCH.length - 1); const p = PERCH[OW.perch], R = OW.rigs || {}, h = Math.atan2(-p[0], -p[2]);
    if (R.yoav) { R.yoav.group.position.set(p[0] - 0.35, p[1], p[2] - 0.45); R.yoav.group.rotation.y = h; }
    if (R.nehorai) { R.nehorai.group.position.set(p[0] + 0.45, p[1], p[2] + 0.7); R.nehorai.group.rotation.y = h + 0.25; } }
  const owFrom = () => { const p = PERCH[OW.perch]; _of[0] = p[0] - 0.95; _of[1] = p[1] + 1.05; _of[2] = p[2] - 0.6; return _of; }, _of = [0, 0, 0];
  const owLive = () => M.active && ['floor58', 'floor59', 'floor60', 'pad'].indexOf(M.phase) >= 0 && !M._film;
  const aimY = a => a.y + (a.crouch && !(a.coverK > 0.5) ? 0.8 : 1.2);
  function owSees(a) { const f = owFrom(); try { return M.sp._clearShot(f[0], f[1], f[2], a.x, aimY(a), a.z) || M.sp._clearShot(f[0], f[1], f[2], a.x, aimY(a) + 0.35, a.z); } catch (e) { return true; } }
  function owOk(a) { return a && a.alive && a.hostile !== false && a.team !== 0 && !a.enter && a.rig; }
  // the target: what is under the reticle, else the hostile nearest the middle of the screen (within 9 degrees)
  function owPick(aimed) { if (owOk(aimed)) return aimed; const H = M.H, c = H && H.camera; if (!c) return null; const e = c.matrixWorld.elements, fx = -e[8], fy = -e[9], fz = -e[10], px = e[12], py = e[13], pz = e[14];
    let best = null, bd = Math.cos(9 * PI / 180); for (const a of HGun.actors()) { if (!owOk(a)) continue; const rx = a.x - px, ry = a.y + 1.2 - py, rz = a.z - pz, d = hyp(rx, ry, rz); if (d < 1) continue; const dot = (rx * fx + ry * fy + rz * fz) / d; if (dot > bd) { bd = dot; best = a; } } return best; }
  function owBark(key) { if (M._owBarkT > 0) return; M._owBarkT = 2.2; try { if (kit() && HLAKit.say) HLAKit.say('yoav', tx(key), { radio: true, bark: true }); else say('yoav', key, { radio: true }); } catch (e) {} }
  function owCan(aimed, talk) { if (!owLive() || OW.pend || OW.cd > 0) { if (talk && OW.cd > 0 && owLive()) owBark('tw_owWait'); return false; } const a = owPick(aimed);
    if (!a) { if (talk) owBark('tw_owNone'); return false; } if (!owSees(a)) { if (talk) owBark('tw_owAngle'); return false; } return true; }
  function owMark(a) { if (!owOk(a)) return false; OW.pend = { a, t: M.T.fast ? 0.15 : 0.75, n: a.spawn && a.spawn.ai === 'heavy' ? 2 : 1 }; OW.cd = OW_CD; OW.marks++;
    try { if (OW.ac && HGun.session) { const ac = HGun.session.actions.find(q => q.id === 'tw-ow'); if (ac) ac.cd = OW_CD; } } catch (e) {}
    ui.flash(tx('tw_flMark'), 1.1); sfx('lockTone', { intensity: 1 }); owBark(a.spawn && a.spawn.ai === 'heavy' ? 'tw_owHeavy' : a.spawn && a.spawn.ai === 'shield' ? 'tw_owShield' : 'tw_ow' + (1 + (OW.marks % 3))); return true; }
  function owTick(dt) {
    if (M._owBarkT > 0) M._owBarkT -= dt; if (OW.cd > 0) OW.cd -= dt;
    const R = OW.rigs || {}; if (R.yoav) pose(R.yoav, 'rifleCrouch', 'kneel', M.t, 1); if (R.nehorai) pose(R.nehorai, 'point', 'idle', M.t, 0.6);
    const P = OW.pend, L = OW.laser;
    if (P) { const a = P.a; if (!owOk(a)) { OW.pend = null; if (L) L.visible = false; return; }
      if (L) { const f = owFrom(); L.position.set(f[0], f[1], f[2]); L.lookAt(a.x, a.y + 1.25, a.z); L.scale.z = hyp(a.x - f[0], a.y + 1.25 - f[1], a.z - f[2]); L.visible = true; }
      P.t -= dt; if (P.t <= 0) { const f = owFrom(); OW.shots++; let hit = false; _ot[0] = a.x; _ot[1] = aimY(a); _ot[2] = a.z; const hp0 = a.hp;
        try { hit = HGun.shot(f, _ot, { by: 'yoav', dmg: a.spawn && a.spawn.ai === 'heavy' ? 520 : 420, tracer: true, snd: 'gunSniper' }); } catch (e) {}
        if (a.alive && a.hp < hp0 && a.hp <= 1.01) { try { a.kill(); } catch (e) {} } // HGun spares a target an AI teammate would one-shot (the kill is the player's); Yoav's .50 is not a teammate's rifle
        if (OW.log.length > 11) OW.log.shift(); OW.log.push({ ai: a.spawn && a.spawn.ai, hit: !!hit, alive: a.alive, hp0: Math.round(hp0), hp: Math.round(a.hp), cr: !!a.crouch, ck: +(a.coverK || 0).toFixed(2), y: +a.y.toFixed(1), d: Math.round(hyp(a.x - f[0], a.z - f[2])) });
        if (a.alive && a.hp === hp0 && a.shield && a.spawn && a.spawn.ai === 'shield' && owSees(a)) { try { a.kill(); } catch (e) {} } // his round goes through the plastic
        P.n--; if (!a.alive) { OW.kills++; OW.pend = null; if (L) L.visible = false; RUN2.push([['radio', 'yoav', 'tw_owK' + (1 + (OW.kills % 3))]]); }
        else if (P.n > 0) P.t = M.T.fast ? 0.15 : 0.9; else { OW.pend = null; if (L) L.visible = false; if (!hit) RUN2.push([['radio', 'yoav', 'tw_owMiss']]); } } }
    else if (L) L.visible = false;
    // the bot (and a hands-off test) marks on its own: snipers and heavies first
    if (M.T.bot && owLive()) { OW.botT -= dt; if (OW.botT <= 0) { OW.botT = M.T.fast ? 2 : 6; if (OW.cd <= 0 && !OW.pend) { let best = null, bs = -1; for (const a of HGun.actors()) { if (!owOk(a) || !owSees(a)) continue; const s = (a.spawn && (a.spawn.ai === 'sniper' ? 3 : a.spawn.ai === 'heavy' ? 2 : 1)) || 1; if (s > bs) { bs = s; best = a; } } if (best) owMark(best); } } }
    ui.ow(false, 1); }

  /* ---- hazards: glass stillages (break -> a burst of shards), gas cylinders (shoot them -> a blast), red drums (HGun barrels) */
  const HZ_ST = { glass: 0, gas: 0, drums: 0 };
  function hazardsMake() { HZ_ST.glass = 0; HZ_ST.gas = 0; HZ_ST.drums = 0; const A = M.art; M._gasT = [];
    for (const d of A.drums || []) try { HGun.barrel(d[0], d[1], d[2], { r: 4.6, dmg: 150, tag: 'drum' }); } catch (e) {}
    for (const gp of A.gas || []) gasArm(gp); }
  function gasArm(gp) { if (gp.tgt) { try { gp.tgt.remove(); } catch (e) {} gp.tgt = null; } gp.grp.visible = true; gp.boom = false; for (const c of (gp.grp.cylinders || [])) { if (c.userData.p0) { c.position.copy(c.userData.p0); c.rotation.copy(c.userData.r0); } else { c.userData.p0 = c.position.clone(); c.userData.r0 = c.rotation.clone(); } c.visible = true; }
    try { gp.tgt = HGun.target({ obj: gp.grp, hp: 40, mat: 'metal', tag: 'gas', solid: true, hostile: false, onDead: (part, by) => gasBoom(gp, by) }); } catch (e) { gp.tgt = null; } }
  function gasBoom(gp, by) { if (gp.boom) return; gp.boom = true; HZ_ST.gas++; const x = gp.x, y = gp.y + 0.8, z = gp.z;
    try { HGun.explode(x, y, z, { r: 4.8, dmg: 150, by: by && by.id ? by.id : undefined }); } catch (e) {} sfx('explBig', { x, y, z, intensity: 1.1 });
    try { if (M.fx && M.fx.burst) M.fx.burst('fire', x, y, z, { n: 24 }); } catch (e) {}
    for (const c of (gp.grp.cylinders || [])) { c.visible = rnd() > 0.5; c.rotation.z += rr(-1.4, 1.4); c.position.x += rr(-0.6, 0.6); }
    ui.flash(tx('tw_flGas'), 1.2); if (HZ_ST.gas === 1) RUN2.push([['say', 'dolev', 'tw_gas']]); }
  function onBreak(ev) { if (!ev || ev.mat !== 'glass') return; HZ_ST.glass++; const x = ev.x || 0, y = ev.y || 0, z = ev.z || 0;
    try { HGun.explode(x, y + 1, z, { r: 2.6, dmg: 40 }); } catch (e) {} if (HZ_ST.glass === 1) { ui.flash(tx('tw_flGlass'), 1.2); RUN2.push([['say', 'gefen', 'tw_glass']]); } else if (HZ_ST.glass === 4) RUN2.push([['say', 'ido', 'tw_glass2']]); }

  /* ---- signs: the floor number by the stair door, the lounge, the helmet rule, the helipad (one canvas, laid out at open in the current language) */
  function makeSigns(T, K) { const list = M.art.signs || []; if (!list.length) return;
    const W = 1024, Hc = 512, sc = M.q === 'low' ? 0.5 : 1, cv = document.createElement('canvas'); cv.width = W * sc; cv.height = Hc * sc; const c = cv.getContext('2d'); c.scale(sc, sc); const cell = (i) => [(i % 4) * 256, ((i / 4) | 0) * 128], he = lang() === 'he';
    const TXT = { lounge: [tx('tw_sLounge'), '#2fd468', '#101214'], out: [tx('tw_sOut'), '#ffffff', '#b8261a'], helmet: [tx('tw_sHelmet'), '#101214', '#f2c418'], helipad: ['H', '#101214', '#f2c418'], office: [tx('tw_sOffice'), '#101214', '#e8e4da'] };
    const cells = []; let n = 0; const g = K.geo();
    for (const s of list) { if (n >= 16) break; const kind = s[0]; let txt, fg, bg; if (kind === 'floor') { txt = tx('tw_sFloor', { f: s[5] }); fg = '#101214'; bg = '#e8e4da'; } else if (TXT[kind]) { [txt, fg, bg] = TXT[kind]; } else continue;
      const [cx, cy] = cell(n); c.fillStyle = bg; c.fillRect(cx + 4, cy + 4, 248, 120); c.strokeStyle = fg; c.lineWidth = 5; c.strokeRect(cx + 10, cy + 10, 236, 108);
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = he ? 'rtl' : 'ltr'; let px = 54; c.font = '800 ' + px + 'px "Rubik", "Secular One", system-ui, sans-serif'; while (c.measureText(txt).width > 220 && px > 16) { px -= 3; c.font = '800 ' + px + 'px "Rubik", system-ui, sans-serif'; } c.fillText(txt, cx + 128, cy + 66);
      const w = kind === 'helipad' ? 1.4 : 1.2, h = w / 2, u0 = cx / W, u1 = (cx + 256) / W, v0 = 1 - (cy + 128) / Hc, v1 = 1 - cy / Hc;
      g.push().tr(s[1], s[2], s[3]).ry(s[4]); g.col('#ffffff').rm(0.7, 0); g.quad([-w / 2, -h / 2, 0.01], [w / 2, -h / 2, 0.01], [w / 2, h / 2, 0.01], [-w / 2, h / 2, 0.01], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); g.pop(); n++; cells.push(kind); }
    const tex = new T.CanvasTexture(cv); tex.anisotropy = 4; try { tex.encoding = T.sRGBEncoding; } catch (e) {} M._dispose.push(tex);
    const mat = new T.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0, side: T.DoubleSide }); M._dispose.push(mat);
    let mesh = null; try { mesh = new T.Mesh(g.build(), mat); } catch (e) { return; } mesh.name = 'tw-signs'; mesh.castShadow = false; mesh.userData.rlSkip = true; M.scene.add(mesh); M._dispose.push(mesh.geometry);
    // the Cobras' tags on the core walls
    for (const s of M.art.graffiti || []) { try { const m = K.graffiti(s[0] === 'tag2' ? 'tag2' : 'cobras', s[1]); m.position.set(s[2], s[3], s[4]); m.rotation.y = s[5]; M.scene.add(m); } catch (e) {} } }

  /* ---- the crew riding the cage up in the intro: their rigs drawn at the cage's height (a mods entry runs after HGun posed them) */
  const RIDE = { on: false, ids: [] };
  const rideMod = { update() { if (!RIDE.on || !M.cage || !HGun.active) return; const dy = M.cage.y - M.cage.rideY; for (const m of HGun.members()) { const r = m.actor && m.actor.rig; if (r && r.group) r.group.position.y += dy; } } };

  /* ================================================================ the script: hoist -> floor58 -> floor59 -> floor60 -> pad -> board */
  const PHASES = ['hoist', 'floor58', 'floor59', 'floor60', 'pad', 'board'];
  const CAGE_SPOTS = [[24.1, -6.5], [25.7, -6.5], [24.1, -4.7], [25.7, -4.7]];
  const ENTRY = { floor58: [[21.6, -6.6], [21.6, -4.6], [20.6, -7.4], [20.6, -3.8]], floor59: [[12.9, 9.6], [14.5, 9.6], [12.9, 10.8], [14.5, 10.8]], floor60: [[12.9, 9.6], [14.5, 9.6], [12.9, 10.8], [14.5, 10.8]],
    pad: [[20.4, -6.2], [20.4, -4.6], [21.6, -5.4], [19.4, -5.6]], board: [[-4.5, -6.5], [-3.0, -6.5], [-4.5, -8.0], [-3.0, -8.0]] };
  const FLOOR_Y = { floor58: 0, floor59: 4, floor60: 8, pad: 12, board: 12 };
  // where the next floor starts (the objective point once a floor is clear) and its zone
  const NEXT = { floor58: { ph: 'floor59', at: [13.7, 4, 9.6], key: 'tw_o_up', f: 59 }, floor59: { ph: 'floor60', at: [13.7, 8, 9.6], key: 'tw_o_up60', f: 60 }, floor60: { ph: 'pad', at: [17.6, 12, 5.6], key: 'tw_o_roof', f: 0 } };
  const STAIR_DOWN = y => [12.0, y - 2, -1.4];   // the half landing above a floor: where reinforcements come down from
  const CAM = {
    est: { pos: [58, 6, -40], look: [10, -2, 0], fov: 46, ease: 0 }, cage: { pos: [34, 2.5, -16], look: [24.8, 1.2, -5.6], fov: 48, ease: 0.8 },
    floor58: { pos: [18.2, 1.75, -0.6], look: [24.6, 1.2, -6.2], fov: 50, ease: 0.5 }, cards: { pos: [21.8, 1.6, -3.2], look: [18.6, 1.0, -6.4], fov: 40, ease: 0.4 },
    lounge: { pos: [-4, 2.6, 6], look: [-15, 1, 15], fov: 52 }, f59: { pos: [18, 6.2, 18], look: [-6, 4.5, -4], fov: 56 }, f60: { pos: [6, 10.2, 21], look: [-15, 8.5, 14], fov: 54 },
    crane: { pos: [2, 9.6, 12], look: [12, 18, 25], fov: 50 }, roof: { pos: [21.5, 15.6, -21.5], look: [-11, 13.4, -11], fov: 52 }, pad: { pos: [4, 14.6, -2], look: [-14, 14, -14], fov: 48, ease: 0.6 },
    queen: { pos: [-3.2, 14.9, -3.6], look: [-6.4, 14.6, -6.4], fov: 38, ease: 0.5 }, heli: { pos: [-8, 15.5, -2], look: [-28, 15, -12], fov: 46, ease: 0.6 },
    nesher: { pos: [-2.5, 15.6, -3.0], look: [-12, 14.6, -12.5], fov: 46 }, overwatch: { pos: [55, 4.6, 9], look: [62.4, 3.4, 17], fov: 40 }, city: { pos: [20, 16, -28], look: [-40, -60, -140], fov: 60 },
    hoistTop: { pos: [30, 3.5, -12], look: [22, 0.5, -4], fov: 50 },
  };
  M.stats = { falls: 0 };

  /* ---- the objective box */
  M._obj = function () { if (!HGun.active) return; const ph = M.phase, L = [], tc = touch();
    if (ph === 'hoist') HGun.objective({ title: tx('tw_o_title'), lines: [{ t: tx('tw_o_hoist'), cur: true }], at: null });
    else if (FLOOR_Y[ph] !== undefined && ph.indexOf('floor') === 0) { const f = ph.slice(5), n = HGun.count('f' + f), nx = NEXT[ph];
      if (!M._clear) { L.push({ t: tx('tw_o_clear', { f }), cur: true }); if (n > 0) L.push({ t: tx('tw_o_left', { n }) }); if (HGun.count('crane') > 0) L.push({ t: tx(tc ? 'tw_o_snipert' : 'tw_o_sniper') }); else L.push({ t: tx(tc ? 'tw_o_markt' : 'tw_o_mark') });
        HGun.objective({ title: tx('tw_o_title'), lines: L, at: null }); }
      else { L.push({ t: tx('tw_o_clear', { f }), done: true }); L.push({ t: tx(nx.key, { f: nx.f }), cur: true }); HGun.objective({ title: tx('tw_o_title'), lines: L, at: nx.at, r: 2.2 }); } }
    else if (ph === 'pad') { const n = HGun.count('pad') + HGun.count('crane'); L.push({ t: tx('tw_o_pad'), cur: true }); if (n > 0) L.push({ t: tx('tw_o_left', { n }) });
      if (QH.st !== 'off' && QH.st !== 'gone') L.push({ t: tx('tw_o_heli', { p: Math.round(QH.dmg * 100) }) }); HGun.objective({ title: tx('tw_o_title'), lines: L, at: null }); }
    else if (ph === 'board') { const B0 = M.board || {}; if (B0.straps < 4) { L.push({ t: tx('tw_o_straps', { n: B0.straps | 0 }), cur: true }); const nx = boardNextStrap(); if (HGun.count('board') > 0) L.push({ t: tx('tw_o_hold') });
        HGun.objective({ title: tx('tw_o_title'), lines: L, at: nx ? [nx.x, 13.2, nx.z] : null, r: 1.2 }); }
      else { const g = gathered(); L.push({ t: tx('tw_o_straps', { n: 4 }), done: true }); L.push({ t: tx('tw_o_gather', { n: g[0], m: g[1] }), cur: g[0] < g[1], done: g[0] >= g[1] }); L.push({ t: tx(tc ? 'tw_o_pilott' : 'tw_o_pilot'), cur: g[0] >= g[1] });
        const d = nesherAt(NESHER_ANCH.pilotDoor, []); HGun.objective({ title: tx('tw_o_title'), lines: L, at: [d[0], 13.2, d[2]], r: 1.4 }); } }
    M._objK = objKey(); };
  const objKey = () => M.phase + '|' + (M._clear ? 1 : 0) + '|' + HGun.count() + '|' + (M.board ? M.board.straps + '/' + gathered()[0] : '') + '|' + (QH.st) + '|' + Math.round(QH.dmg * 20) + lang();

  /* ---- entering a phase (fresh or as a retry from the snapshot) */
  function enter(ph, how) { // how: 'fresh' | 'retry' | 'jump'
    M.phase = ph; HGun.goto(ph); M._pt = 0; if (how !== 'retry') { RUN.stop(); RUN2.stop(); try { HGun.ease(1); HGun.hint(null); } catch (e) {} } ui.skip(false); ui.bar(false, 1);
    gatesFor(ph); const F = ENTER[ph]; if (F) F(how); try { M._obj(); } catch (e) { console.error(e); } }
  const music = (name, k) => { try { if (window.HAudio) { if (name && HAudio.music) HAudio.music(name); if (HAudio.musicIntensity && k !== undefined) HAudio.musicIntensity(k); } } catch (e) {} };
  const membersIds = () => HGun.members().map(m => m.id);
  const snap = () => { try { M._snap = HGun.snapshot(); } catch (e) {} };
  function placeCrew(P, y, h) { HGun.members().forEach((m, i) => { const p = P[i % P.length]; try { HGun.teleport(m.id, p[0], p[1], y, h); } catch (e) {} }); }
  const zoneFloor = (y, fn) => HGun.zone([-24, -24, 24, 24, y - 0.1, y + 1.8], fn, { once: true });
  function clearZone() { if (M._zone) { try { M._zone.remove(); } catch (e) {} M._zone = null; } }
  const sp = (o, tag) => HGun.spawn(Object.assign({ tag }, o));

  const ENTER = {
    hoist(how) {
      HGun.peace(true); cageSet(-58); M.cage.to = 0; M.cage.speed = 2.35; M.cage.rideY = 0; RIDE.on = true; placeCrew(CAGE_SPOTS, 0, -PI / 2);
      cardGuards(); if (how === 'retry') return; snap();
      HGun.freeze(true); ui.film(true); M._film = true; ui.card(true, tx('tw_title'), tx('tw_sub')); music('la_fight', 0);
      ui.skip(true, () => hoistDone(true));
      HGun.cam((dt, cam) => { const C = M.cage, k = M._pt, a = -0.9 + k * 0.035; cam.position.set(24.85 + Math.cos(a) * 8.5, C.y + 2.6 - k * 0.02, HZ + Math.sin(a) * 8.5); cam.lookAt(24.6, C.y + 1.0 - Math.min(2, k * 0.08), HZ); cam.fov = 54; cam.updateProjectionMatrix(); });
      RUN.run([['wait', 3.2], ['fn', () => ui.card(false)], ['say', 'ido', 'tw_h1'], ['say', 'hadar', 'tw_h2'], ['say', 'dolev', 'tw_h3'], ['say', 'gefen', 'tw_h4'],
        ['fn', () => HGun.cam(CAM.overwatch)], ['radio', 'yoav', 'tw_h5'], ['radio', 'nehorai', 'tw_h6'], ['radio', 'yoav', touch() ? 'tw_h7t' : 'tw_h7'],
        ['fn', () => HGun.cam((dt, cam) => { const C = M.cage; cam.position.set(31, C.y + 2.2, -13.5); cam.lookAt(24.8, C.y + 1.2, -5.6); cam.fov = 50; cam.updateProjectionMatrix(); })],
        ['until', () => !M.cage.moving && M.cage.y > -0.01], ['fn', () => { RIDE.on = false; HGun.cam(CAM.floor58); }], ['say', 'queen', 'tw_h8', { pa: true }], ['say', 'gefen', 'tw_h9'], ['say', 'dolev', 'tw_h10'],
        ['say', 'ido', 'tw_h11'], ['say', 'gefen', 'tw_h12'], ['cam', CAM.cards], ['say', 'cobra', 'tw_h13'], ['say', 'hadar', 'tw_h14'], ['fn', () => hoistDone(false)]]); },
    floor58(how) { M._clear = false; M._w2 = false; M._wT = 0; HGun.peace(false); RIDE.on = false; if (M.cage.y !== 0) cageSet(0);
      if (how === 'jump') { placeCrew(ENTRY.floor58, 0, -PI / 2); cardGuards(); }
      if (how === 'retry') { HGun.alert('f58'); return; }
      ui.wave(tx('tw_w58'), tx('tw_w58s'), 2.8); music('la_fight', 1); owPerch(0); HGun.alert('f58');
      sp({ kind: 'cobra', ai: 'cover', x: -12.6, z: 17.6, h: 2.4 }, 'f58'); sp({ kind: 'cobra', ai: 'cover', x: -7.8, z: 11.2, h: 2.2 }, 'f58'); sp({ kind: 'cobra', ai: 'rush', weapon: 'BRUTUS 12', x: 1.6, z: -15.2, h: 1.6 }, 'f58');
      sp({ kind: 'cobra', ai: 'flank', x: -18.6, z: -16.6, h: 1.2 }, 'f58'); sp({ kind: 'cobra', ai: 'cover', x: 8.2, z: -13.6, h: 1.8 }, 'f58'); sp({ kind: 'cobra', ai: 'rush', x: -4.6, z: 3.2, h: 1.6 }, 'f58');
      HGun.alert('f58'); HGun.pickup('ammo', 18.2, 0, -12.6); HGun.pickup('health', 6.0, 0, 12.4);
      RUN.run([['say', 'cobra', 'tw_58a', { pa: true }], ['say', 'dolev', 'tw_58b'], ['wait', 5], ['say', 'gefen', 'tw_58d'], ['say', 'ido', 'tw_58e']]); W2.floor58(W2_HOLD); snap(); },
    floor59(how) { M._clear = false; M._w2 = false; M._wT = 0; HGun.peace(false); if (how === 'jump') placeCrew(ENTRY.floor59, 4, 0);
      if (how === 'retry') { HGun.alert('f59'); return; }
      ui.wave(tx('tw_w59'), tx('tw_w59s'), 2.8); music('la_fight', 2); owPerch(1);
      sp({ kind: 'cobra', ai: 'rush', weapon: 'BRUTUS 12', x: -4.4, y: 4, z: 14.4, h: 3 }, 'f59'); sp({ kind: 'cobra', ai: 'rush', weapon: 'BRUTUS 12', x: 4.4, y: 4, z: -12.6, h: 0 }, 'f59');
      sp({ kind: 'cobra', ai: 'cover', x: -14.2, y: 4, z: -10.4, h: 1.2 }, 'f59'); sp({ kind: 'cobra', ai: 'cover', x: -6.6, y: 4, z: 5.4, h: 2.4 }, 'f59'); sp({ kind: 'cobra', ai: 'cover', x: 18.4, y: 4, z: 14.6, h: -2.6 }, 'f59');
      sp({ kind: 'cobraSniper', ai: 'sniper', x: 12.4, y: 5.6, z: 24.7, h: PI }, 'crane');
      HGun.alert('f59'); HGun.alert('crane'); HGun.pickup('ammo', -18.4, 4, 18.4); HGun.pickup('health', 19.2, 4, -14.6); HGun.pickup('frag', -2.0, 4, -18.6);
      RUN.run([['say', 'gefen', 'tw_59a'], ['radio', 'yoav', touch() ? 'tw_59bt' : 'tw_59b'], ['wait', 2], ['radio', 'nehorai', 'tw_59c'], ['say', 'dolev', 'tw_59d']]); W2.floor59(W2_HOLD); snap(); },
    floor60(how) { M._clear = false; M._w2 = false; M._wT = 0; HGun.peace(false); if (how === 'jump') placeCrew(ENTRY.floor60, 8, 0);
      if (how === 'retry') { HGun.alert('f60'); HGun.alert('crane'); return; }
      ui.wave(tx('tw_w60'), tx('tw_w60s'), 2.8); music('la_fight', 2); owPerch(2); try { M.look.set('dusk', M.T.fast ? 1 : 240); } catch (e) {}
      sp({ kind: 'cobraSniper', ai: 'sniper', x: 9.6, y: 16, z: 26.6, h: PI }, 'crane'); if (HGun.count('crane') < 2) sp({ kind: 'cobraSniper', ai: 'sniper', x: 12.4, y: 5.6, z: 24.7, h: PI }, 'crane');
      sp({ kind: 'cobraShield', ai: 'shield', x: -8.6, y: 8, z: 4.2, h: 1.6 }, 'f60'); sp({ kind: 'cobraShield', ai: 'shield', x: 4.4, y: 8, z: 16.4, h: 3 }, 'f60');
      sp({ kind: 'cobra', ai: 'cover', x: -15.6, y: 8, z: 9.6, h: 2.4 }, 'f60'); sp({ kind: 'cobra', ai: 'cover', x: -18.6, y: 8, z: 20.2, h: 1.6 }, 'f60'); sp({ kind: 'cobra', ai: 'rush', x: -2.6, y: 8, z: -14.6, h: 0.4 }, 'f60');
      sp({ kind: 'cobra', ai: 'flank', x: 18.6, y: 8, z: -16.6, h: -0.8 }, 'f60');
      HGun.alert('f60'); HGun.alert('crane'); HGun.pickup('ammo', 19.6, 8, 18.6); HGun.pickup('health', -19.6, 8, -18.6); HGun.pickup('frag', 6.4, 8, -3.6);
      RUN.run([['say', 'queen', 'tw_60a', { pa: true }], ['say', 'ido', 'tw_60b'], ['radio', 'yoav', 'tw_60c'], ['wait', 4], ['say', 'gefen', 'tw_60d'], ['say', 'dolev', 'tw_60e'], ['say', 'hadar', 'tw_60f']]); W2.floor60(W2_HOLD); snap(); },
    pad(how) { HGun.peace(false); if (how === 'jump') placeCrew(ENTRY.pad, 12, -PI / 2 - 0.25); owPerch(3);
      if (how === 'retry') { HGun.alert('pad'); HGun.alert('crane'); if (QH.st === 'arrive' || QH.st === 'wait') queenSkip(); return; }
      ui.wave(tx('tw_wPad'), tx('tw_wPadS'), 2.8); music('la_fight', 3); try { M.look.set('dusk', M.T.fast ? 1 : 90); } catch (e) {}
      queenStart();
      sp({ kind: 'cobraShield', ai: 'shield', x: -4.6, y: 13.2, z: -8.2, h: PI / 2 }, 'pad'); sp({ kind: 'cobraShield', ai: 'shield', x: -4.2, y: 13.2, z: -4.6, h: PI / 2 }, 'pad');
      sp({ kind: 'cobra', ai: 'cover', x: 7.6, y: 12, z: -16.2, h: 2.2 }, 'pad'); sp({ kind: 'cobra', ai: 'cover', x: 1.4, y: 12, z: -19.6, h: 1.6 }, 'pad'); sp({ kind: 'cobra', ai: 'rush', x: -16.4, y: 13.2, z: -19.6, h: 1 }, 'pad');
      sp({ kind: 'cobraHeavy', ai: 'heavy', x: -18.8, y: 13.2, z: -6.4, h: 1.6 }, 'pad');
      HGun.alert('pad'); HGun.alert('crane'); HGun.pickup('ammo', 20.2, 12, -2.6); HGun.pickup('health', 10.4, 12, 6.6);
      snap(); },
    board(how) { HGun.peace(false); if (how === 'jump') { placeCrew(ENTRY.board, 13.2, -PI / 2); queenGone(); }
      if (how === 'retry') { boardUses(); return; }
      M.board = { straps: 0, done: {}, wave: false, door: null, fin: null, uses: [] }; ui.wave(tx('tw_wBoard'), tx('tw_wBoardS'), 2.6); music('la_fight', 1);
      try { for (const a of HGun.actors('crane')) a.kill(); } catch (e) {}
      boardUses(); RUN.run([['say', 'hadar', 'tw_b1'], ['say', 'dolev', 'tw_b2'], ['say', 'ido', 'tw_b3'], ['say', 'gefen', 'tw_b4'], ['say', 'ido', 'tw_b5']]); snap(); },
  };

  /* ---- the hoist's welcome committee */
  function cardGuards() { if (HGun.count('f58') > 0) return; sp({ kind: 'cobra', ai: 'guard', x: 18.3, z: -6.4, h: PI / 2, hostile: false, sleep: true }, 'f58'); sp({ kind: 'cobra', ai: 'rush', x: 19.9, z: -5.0, h: -0.4, hostile: false, sleep: true }, 'f58'); }
  function hoistDone(skip) { if (M.phase !== 'hoist') return; RUN.stop(); M._film = false; ui.card(false); ui.film(false); ui.skip(false); RIDE.on = false; cageSet(0); HGun.cam(null); HGun.freeze(false); M._seen = true;
    if (skip) { try { if (kit() && HLAKit.sayClear) HLAKit.sayClear(); } catch (e) {} } enter('floor58', 'fresh'); }

  /* ---- a floor: the second wave is queued with the first, held (so 'left' only ever counts down: play-01 saw 6 -> 10), and let go when the floor
     thins out (2 up, or 4 after 30 s, or 75 s); then clear -> the way up opens */
  const W2_HOLD = 600;
  const W2 = {
    floor58: hold => { HGun.wave([{ kind: 'cobraShield', ai: 'shield' }, { kind: 'cobra', ai: 'rush' }, { kind: 'cobraShield', ai: 'shield' }, { kind: 'cobra', ai: 'rush', weapon: 'BRUTUS 12' }], { from: [STAIR_DOWN(4)], tag: 'f58', gap: 1.4, delay: hold });
      HGun.wave([{ kind: 'cobra', ai: 'cover' }, { kind: 'cobra', ai: 'flank' }], { from: [[-21.6, 0, -12], [-21.6, 0, 12]], tag: 'f58', delay: hold + 3, gap: 1.2 }); },
    floor59: hold => { HGun.wave([{ kind: 'cobraHeavy', ai: 'heavy', x: -20.4, y: 4, z: -7.5, h: PI / 2, enter: { kind: 'run', from: [-24.2, 8, -7.5], t: 9 } }], { tag: 'f59', delay: hold });
      HGun.wave([{ kind: 'cobra', ai: 'rush' }, { kind: 'cobraShield', ai: 'shield' }, { kind: 'cobra', ai: 'rush' }], { from: [STAIR_DOWN(8)], tag: 'f59', delay: hold + 2, gap: 1.3 }); },
    floor60: hold => { HGun.wave([{ kind: 'cobra', ai: 'rush' }, { kind: 'cobraHeavy', ai: 'heavy' }, { kind: 'cobra', ai: 'rush' }, { kind: 'cobra', ai: 'flank' }], { from: [STAIR_DOWN(12)], tag: 'f60', gap: 1.4, delay: hold }); },
  };
  const W2GO = {
    floor58: () => RUN2.push([['radio', 'nehorai', 'tw_58c'], ['say', 'hadar', 'tw_58h']]),
    floor59: () => { ui.flash(tx('tw_flHeavy'), 1.4); RUN2.push([['say', 'gefen', 'tw_59e'], ['say', 'dolev', 'tw_59f'], ['say', 'ido', 'tw_59g']]); },
    floor60: () => RUN2.push([['say', 'hadar', 'tw_60g']]),
  };
  function floorTick(dt) { const ph = M.phase, f = ph.slice(5), tg = 'f' + f, n = HGun.count(tg); M._wT += dt;
    if (!M._w2) { const up = HGun.actors(tg).length, t = M._wT * FAST(); if ((up <= 2 && t > 4) || (up <= 4 && t > 30) || t > 75) { M._w2 = true; HGun.hurry(tg); W2GO[ph](); M._obj(); } }
    if (M._w2 && !M._clear && n === 0 && M._wT > 6 && !HGun.session.queue.length) { M._clear = true; const nx = NEXT[ph]; gatesFor(nx.ph); ui.flash(tx('tw_w' + (f === '58' ? '58' : f === '59' ? '59' : '60')) + ' ✓', 1.8);
      RUN2.push(ph === 'floor58' ? [['say', 'hadar', 'tw_58f'], ['radio', 'yoav', 'tw_58g']] : ph === 'floor59' ? [['radio', 'yoav', 'tw_59h']] : [['radio', 'yoav', 'tw_60h']]);
      clearZone(); M._zone = zoneFloor(FLOOR_Y[nx.ph], () => { if (M.phase === ph) enter(nx.ph, 'fresh'); }); hoistUse(ph); M._obj(); } }

  /* ---- the hoist as a way up: hold E in the cage on a clear floor (the cage climbs one floor; everyone near rides along) */
  function hoistUse(ph) { if (M._hoistU) { try { M._hoistU.remove(); } catch (e) {} M._hoistU = null; } const y = FLOOR_Y[ph]; if (y === undefined || y >= 8) return;
    M._hoistU = HGun.use({ x: 24.85, y, z: HZ, r: 1.6, label: tx('tw_hoistUp'), hold: 0.6, once: true, bot: false, onUse: () => hoistRide(y) }); }
  function hoistRide(y) { const C = M.cage; if (!C || C.moving) return; const to = y + 4, near = HGun.members().filter(m => !m.down && hyp(m.x - 24.85, m.z - HZ) < 7 && Math.abs(m.y - y) < 1);
    C.to = to; C.speed = 2.2; HGun.fade(0.35, 1); M._ride = { to, ids: near.map(m => m.id), t: 0 }; }
  function rideTick(dt) { const R = M._ride; if (!R) return; R.t += dt; if (R.t > 0.35 || M.T.fast) { cageSet(R.to); R.ids.forEach((id, i) => { const p = CAGE_SPOTS[i % 4]; try { HGun.teleport(id, p[0] - 3.4, p[1], R.to, -PI / 2); } catch (e) {} }); M._ride = null; sfx('hookClunk', { x: 24.85, y: R.to, z: HZ }); } }

  /* ---- the Queen and her second helicopter */
  // her exit as a short cut (not with T.fast / T.bot): the world holds still, a camera on the pad's north edge zooms after her
  function qCut(on) { if (on) { if (M._film || M.T.fast || M.T.bot || !HGun.active) return; M._qcut = { t: 0 }; M._film = true; HGun.freeze(true); ui.film(true);
      HGun.cam((dt, cam) => { const k = M._qcut ? M._qcut.t : 0; cam.position.set(-12 - k * 0.2, 14.7 + k * 0.1, -22.2); cam.lookAt(QH.x, QH.y + 1.2, QH.z); cam.fov = Math.max(14, 42 - k * 8); cam.updateProjectionMatrix(); }); return; }
    if (!M._qcut) return; M._qcut = null; M._film = false; try { HGun.freeze(false); HGun.cam(null); } catch (e) {} ui.film(false); }
  const QH = { st: 'off', t: 0, x: -140, y: 50, z: -40, h: PI, rig: null, tgt: null, dmg: 0, fireT: 0, burst: 0, rpm: 1, q: null, qs: 'off', box: null, snd: null };
  const HOVER = { x: -25.6, y: 12.6, z: -12, h: PI };
  function queenMake(T) {
    if (window.HModels && HModels.person) { try { const r = HModels.person('queen', { seed: 1 }); r.group.visible = false; M.scene.add(r.group); QH.q = r; try { if (kit().casters) kit().casters(r.group); } catch (e) {} } catch (e) { QH.q = null; } }
    const r = heliRig(M.H, 'cobra2', { rpm: 1 }); if (r) { r.group.visible = false; M.scene.add(r.group); QH.rig = r; try { if (kit().casters) kit().casters(r.group); } catch (e) {}
      const hb = new T.Mesh(new T.BoxGeometry(1.5, 1.9, 7.5), new T.MeshBasicMaterial({ visible: false })); hb.position.set(0, 1.25, 0.6); r.group.add(hb); QH.box = hb; M._dispose.push(hb.geometry, hb.material); } }
  function queenStart() { QH.st = 'arrive'; QH.t = 0; QH.dmg = 0; QH.fireT = 3; QH.x = -150; QH.y = 46; QH.z = -70; QH.h = PI * 0.62; QH.qs = 'stand'; QH.qx = -6.2; QH.qz = -6.4; QH.qh = -PI * 0.75;
    if (QH.q) { QH.q.group.visible = true; if (QH.q.group.parent !== M.scene) M.scene.add(QH.q.group); }
    if (QH.rig) { QH.rig.group.visible = true; if (!QH.tgt) try { QH.tgt = HGun.target({ obj: QH.box, hp: 0, mat: 'metal', tag: 'qheli', moving: true, hostile: false, onHit: (part, dmg, by) => { if (by && by.team === 0) QH.dmg = Math.min(1, QH.dmg + dmg / 1600); } }); } catch (e) { QH.tgt = null; } }
    if (!QH.snd) QH.snd = loopH('heliRotor', { x: QH.x, y: QH.y, z: QH.z, level: 1.2, rate: 1 });
    RUN.run([['say', 'queen', 'tw_p1'], ['say', 'dolev', 'tw_p2'], ['say', 'queen', 'tw_p3'], ['say', 'gefen', 'tw_p4'], ['until', () => QH.st !== 'arrive' && QH.st !== 'wait'], ['say', 'queen', 'tw_p5'], ['say', 'hadar', 'tw_p6'],
      ['wait', 5], ['say', 'dolev', 'tw_p7'], ['say', 'hadar', 'tw_p8'], ['until', () => QH.st === 'leave' || QH.st === 'gone'], ['say', 'queen', 'tw_p9', { radio: true }], ['radio', 'yoav', 'tw_p10'],
      ['fn', () => { if (QH.dmg > 0.25) RUN.list.splice(RUN.i, 0, ['radio', 'nehorai', 'tw_p11'], ['say', 'gefen', 'tw_p12']); }]]); }
  function queenSkip() { if (QH.st === 'arrive' || QH.st === 'wait') { QH.st = 'strafe'; QH.t = 0; QH.qs = 'aboard'; } }
  function queenGone() { qCut(false); QH.st = 'gone'; QH.qs = 'gone'; if (QH.q) QH.q.group.visible = false; if (QH.rig) QH.rig.group.visible = false; if (QH.snd) { try { QH.snd.stop(0.5); } catch (e) {} QH.snd = null; } if (QH.tgt) { try { QH.tgt.remove(); } catch (e) {} QH.tgt = null; } ui.bar(false, 1); }
  const _qv = [0, 0, 0];
  function queenTick(dt) { if (QH.st === 'off' || QH.st === 'gone') return; QH.t += dt; const r = QH.rig, F = FAST();
    const go = (x, y, z, k) => { const a = 1 - Math.exp(-dt * k * F); QH.x += (x - QH.x) * a; QH.y += (y - QH.y) * a; QH.z += (z - QH.z) * a; };
    if (QH.st === 'arrive') { go(HOVER.x, HOVER.y + 0.6, HOVER.z, 0.55); QH.h += (HOVER.h - QH.h) * (1 - Math.exp(-dt * 0.9 * F)); if (hyp(QH.x - HOVER.x, QH.z - HOVER.z) < 1.2 || QH.t > 16 / F) { QH.st = 'wait'; QH.t = 0; QH.qs = 'run'; } }
    else if (QH.st === 'wait') { go(HOVER.x, HOVER.y + Math.sin(QH.t * 1.3) * 0.15, HOVER.z, 1.5); if (QH.qs === 'aboard' || QH.t > 9 / F) { QH.qs = 'aboard'; QH.st = 'strafe'; QH.t = 0; } }
    else if (QH.st === 'strafe') { const a = -1.2 + QH.t * 0.05 * F, R = 44, tx0 = -11 + Math.sin(a) * R, tz0 = -12 - Math.cos(a) * R * 0.85; go(tx0, 22 + Math.sin(QH.t * 0.4) * 2, tz0, 0.45);
      const want = Math.atan2(-11 - QH.x, -12 - QH.z); let dh = want - QH.h; while (dh > PI) dh -= TAU; while (dh < -PI) dh += TAU; QH.h += dh * (1 - Math.exp(-dt * 1.4 * F));
      QH.fireT -= dt; if (QH.fireT <= 0 && !M._film) { QH.fireT = QH.burst > 0 ? 0.1 : rr(1.2, 2.0) / F; if (QH.burst <= 0) QH.burst = 4; QH.burst--; heliShoot(); }
      ui.bar(true, 1 - QH.dmg); if (QH.t > 26 / F || QH.dmg >= 0.6) { QH.st = 'leave'; QH.t = 0; qCut(true); } }
    else if (QH.st === 'leave') { go(-260, 70, -240, 0.25); const want = Math.atan2(-260 - QH.x, -240 - QH.z); let dh = want - QH.h; while (dh > PI) dh -= TAU; while (dh < -PI) dh += TAU; QH.h += dh * (1 - Math.exp(-dt * 1.2 * F));
      ui.bar(true, 1 - QH.dmg); if (QH.t > 9 / F) { M.stats.heliDmg = QH.dmg; queenGone(); } }
    if (M._qcut) { M._qcut.t += dt; if (M._qcut.t > 3.6) qCut(false); }
    if (r) { r.group.position.set(QH.x, QH.y, QH.z); r.group.rotation.y = QH.h; r.group.rotation.z = QH.st === 'strafe' ? Math.sin(QH.t * 0.7) * 0.08 : 0; r.group.rotation.x = QH.st === 'leave' ? 0.18 : QH.st === 'arrive' ? -0.12 : 0.04; try { r.update(dt, { rpm: 1 }); } catch (e) {} if (r.setDamage) try { r.setDamage(QH.dmg); } catch (e) {} }
    if (QH.snd) try { QH.snd.set({ x: QH.x, y: QH.y, z: QH.z }); } catch (e) {}
    // the Queen: stands by NESHER's nose, runs to the west edge when her ride hovers, hops onto its skid
    const q = QH.q; if (q) { if (QH.qs === 'stand') { pose(q, 'crossed', 'idle', M.t, 0.4); }
      else if (QH.qs === 'run') { const tx1 = -22.4, tz1 = -11.6, dx = tx1 - QH.qx, dz = tz1 - QH.qz, d = hyp(dx, dz), v = 5.2 * F * dt; if (d > 0.2) { QH.qx += dx / d * Math.min(v, d); QH.qz += dz / d * Math.min(v, d); QH.qh = Math.atan2(dx, dz); pose(q, 'run', 'run', M.t, 1); } else { QH.qs = 'aboard'; } }
      if (QH.qs === 'aboard' && r) { // ride on the skid (rig space: her right side is -x)
        const c = Math.cos(QH.h), s = Math.sin(QH.h), lx = -0.95, lz = 0.6; q.group.position.set(QH.x + lx * c + lz * s, QH.y + 0.25, QH.z - lx * s + lz * c); q.group.rotation.y = QH.h - PI / 2; pose(q, 'idle', 'idle', M.t, 1); }
      else if (QH.qs !== 'gone') { q.group.position.set(QH.qx, 13.2, QH.qz); q.group.rotation.y = QH.qh; } } }
  function heliShoot() { const ms = HGun.members().filter(m => !m.down && !m.away); if (!ms.length || !QH.rig) return; const m = ms[(rnd() * ms.length) | 0], c = Math.cos(QH.h), s = Math.sin(QH.h);
    const gx = QH.x + 4.2 * s, gy = QH.y + 0.4, gz = QH.z + 4.2 * c, e = 2.2; try { HGun.shot([gx, gy, gz], [m.x + rr(-e, e), m.y + rr(0.4, 1.6), m.z + rr(-e, e)], { team: 1, dmg: 8, tracer: true, snd: 'gunMounted' }); } catch (e2) {} }

  /* ---- boarding: four straps, a pilot door */
  const STRAPS = [[2.05, 0, -1.2], [-2.05, 0, -1.2], [2.05, 0, 2.9], [-2.05, 0, 2.9]];
  function boardNextStrap() { const B0 = M.board; if (!B0) return null; for (let i = 0; i < 4; i++) if (!B0.done[i]) { const p = nesherAt(STRAPS[i], []); return { i, x: p[0], z: p[2] }; } return null; }
  function boardUses() { const B0 = M.board; if (!B0) return; for (const u of B0.uses) { try { u.remove(); } catch (e) {} } B0.uses = [];
    for (let i = 0; i < 4; i++) { if (B0.done[i]) continue; const p = nesherAt(STRAPS[i], []); B0.uses.push(HGun.use({ x: p[0], y: 13.2, z: p[2], r: 1.3, label: tx('tw_untie'), hold: 0.8, once: true, onUse: () => strapDone(i) })); }
    if (B0.straps >= 4) pilotDoor(); }
  function strapDone(i) { const B0 = M.board; if (!B0 || B0.done[i]) return; B0.done[i] = true; B0.straps++; sfx('hookClunk', { x: -11.5, y: 13.4, z: -12.5, open: true });
    if (B0.straps === 2 && !B0.wave) { B0.wave = true; HGun.wave([{ kind: 'cobra', ai: 'rush' }, { kind: 'cobra', ai: 'rush', weapon: 'BRUTUS 12' }, { kind: 'cobra', ai: 'flank' }], { from: [STAIR_DOWN(12)], tag: 'board', gap: 1.1 }); RUN2.push([['say', 'gefen', 'tw_b6']]); }
    if (B0.straps >= 4) { try { if (M.nesher && M.nesher.setTied) M.nesher.setTied(false); } catch (e) {} RUN2.push([['radio', 'yoav', 'tw_b7'], ['say', 'hadar', 'tw_b8']]); pilotDoor(); } M._obj(); }
  function gathered() { const ms = HGun.members().filter(m => !m.down && !m.away), d = nesherAt(NESHER_ANCH.pilotDoor, []); let n = 0; for (const m of ms) if (hyp(m.x - d[0], m.z - d[2]) < 9 && m.y > 12.5) n++; return [n, Math.max(1, ms.length)]; }
  function pilotDoor() { const B0 = M.board; if (!B0 || B0.door) return; const d = nesherAt(NESHER_ANCH.pilotDoor, []);
    B0.door = HGun.use({ x: d[0], y: 13.2, z: d[2], r: 1.6, label: tx('tw_pilotDoor'), once: true, can: () => { const g = gathered(); return g[0] >= g[1] && HGun.count('board') === 0; }, onUse: () => boardFinale() }); }
  function boardFinale() { const B0 = M.board; if (!B0 || B0.fin) return; B0.fin = { t: 0 }; HGun.freeze(true); ui.film(true); M._film = true; HGun.peace(true); HGun.fade(0.35, 1);
    const ids = membersIds(), d = nesherAt(NESHER_ANCH.pilotDoor, []);
    // Dolev (or whoever is there) tags the tail first; Ido takes the pilot's seat; the rest climb in
    HGun.cam(CAM.nesher);
    RUN.run([['say', 'ido', 'tw_b9'], ['fn', () => { sfx('sprayCan', { x: -18, y: 14.5, z: -12.5, duration: 1.6 }); try { if (M.nesher.setTag) M.nesher.setTag(true); } catch (e) {} }], ['say', ids.indexOf('dolev') >= 0 ? 'dolev' : 'gefen', 'tw_b10'],
      ['fn', () => { ids.forEach(id => { try { HGun.setAway(id, true); } catch (e) {} }); seatIdo(); sfx('heliStart', { x: -11.5, y: 15, z: -12.5 }); M._spin = 0.001; }],
      ['cam', CAM.pad], ['say', 'hadar', 'tw_b12'], ['radio', 'nehorai', 'tw_b13'], ['say', 'gefen', 'tw_b11'], ['say', 'ido', 'tw_b14'], ['wait', 1.5], ['fn', () => finish(true)]]); void d; }
  function seatIdo() { if (!window.HModels || !HModels.person || !M.nesher) return; try { const r = HModels.person('ido', { outfit: 'combat' }); const s = (M.nesher.seats && M.nesher.seats.pilot) || [-0.56, 0.95, 2.02, 0];
      r.group.position.set(s[0], s[1] - (r.seatHeight || 0.5), s[2]); M.nesher.group.add(r.group); M._pilot = r; pose(r, 'pilot', 'drive', 0, 1); } catch (e) {} }

  /* ---- per-frame */
  function phaseTick(dt) { const ph = M.phase; M._pt += dt;
    if (ph.indexOf('floor') === 0) floorTick(dt);
    else if (ph === 'pad') { if (QH.st === 'gone' && HGun.count('pad') === 0 && HGun.count('crane') === 0 && !RUN.busy && !M._padDone) { M._padDone = true; enter('board', 'fresh'); }
      if (QH.st === 'gone' && M._pt > 90 / FAST()) { try { for (const a of HGun.actors('crane')) a.kill(); } catch (e) {} } }
    else if (ph === 'board') { const B0 = M.board; if (B0 && B0.fin) { B0.fin.t += dt; } }
    if (M._spin > 0 && M.nesher) { M._spin = Math.min(1, M._spin + dt * 0.18 * FAST()); try { M.nesher.update(dt, { rpm: M._spin }); } catch (e) {} if (M._pilot) pose(M._pilot, 'pilot', 'drive', M.t, 1); }
    const k = objKey(); if (k !== M._objK) try { M._obj(); } catch (e) {} }

  function update(dt) { if (!M.active) return; M.t += dt;
    try { const G = HGun.T; if (M.T.fast) { G.fast = true; if (HLAKit.T) HLAKit.T.fast = true; } if (M.T.bot) G.bot = true; if (M.T.god) G.god = true; } catch (e) {}
    RUN.tick(dt); RUN2.tick(dt); ui.tick(dt);
    cageTick(dt); rideTick(dt); hookTick(dt); owTick(dt); queenTick(dt); phaseTick(dt);
    try { if (window.HAudio && HAudio.ambience && (M._ambT = (M._ambT || 0) - dt) <= 0) { M._ambT = 1; HAudio.ambience(1, { la: 0.55, sky: 1, wind: 1, city: 0.6 }); } } catch (e) {}
    if (M._retryT > 0) { M._retryT -= dt; if (M._retryT <= 0) M.retry(); }
    if (M._doneT !== undefined) { M._doneT -= dt; if (M._doneT <= 0) { M._doneT = undefined; const o = M.o, res = M.result; M.close({ black: true }); if (o && o.onDone) { try { o.onDone(res); } catch (e) { console.error(e); } } else try { HHud.fade(0, 0.6); } catch (e) {} } } }

  function onEvent(ev) { if (!M.active) return; const ty = ev.type || ev.ev;
    if (ty === 'wipe') fail('wipe');
    else if (ty === 'restore' && !M._restoring) phaseRetry();
    else if (ty === 'break') onBreak(ev);
    else if (ty === 'fall' && ev.actor && ev.actor.team === 0) { M.stats.falls++; if (M.stats.falls < 9) RUN2.push([['say', ['dolev', 'gefen', 'ido'][M.stats.falls % 3], 'tw_fall' + (1 + (M.stats.falls % 3))]]); } }
  function fail(kind) { if (M._failing) return; M._failing = true; M.retries++; M._wipes[M.phase] = (M._wipes[M.phase] || 0) + 1; const o = M.o || {}; if (o.onFail) { try { o.onFail(kind, () => M.retry()); } catch (e) { console.error(e); } } else M._retryT = 2; }
  function phaseRetry() { const ph = M.phase; RUN.stop(); RUN2.stop(); ui.skip(false); ui.film(false); M._film = false; M._qcut = null; HGun.freeze(false); HGun.cam(null);
    for (const gp of M.art.gas || []) if (gp.boom || !gp.tgt || gp.tgt.dead) gasArm(gp);
    if (ph === 'hoist') { enter('floor58', 'jump'); } else enter(ph, 'retry'); M._failing = false;
    // a phase lost twice: the Cobras ease off a little (-20 %, -30 % from the fourth time) and one line says what helps (play-01)
    const w = M._wipes[M.phase] || 0; if (w >= 2) { try { HGun.ease(w >= 4 ? 0.7 : 0.8); HGun.hint(tx(touch() ? 'tw_hintT' : 'tw_hint'), 10); } catch (e) {} } }
  M.retry = function () { if (!M.active) return false; M._retryT = 0; M._restoring = true; let ok = false; try { ok = HGun.restore(M._snap); } catch (e) { console.error(e); } M._restoring = false; phaseRetry(); M._failing = false; return ok; };

  /* ---- the result */
  function finish(ok) { if (M._doneT !== undefined || M.phase === 'done') return; const st = (HGun.stats && HGun.stats()) || {}; let kills = 0; if (st.kills && st.kills.total !== undefined) kills = st.kills.total | 0; else for (const k in (st.kills || {})) kills += st.kills[k] | 0;
    const lo = {}; try { for (const m of HGun.members()) lo[m.id] = m.actor.slots ? m.actor.slots.map(s => s.name) : []; } catch (e) {}
    M.result = { ok: !!ok, time: +M.t.toFixed(2), retries: M.retries, phase: M.phase, stats: st, kills, downs: st.downs | 0, accuracy: st.shots ? +(st.hits / st.shots).toFixed(3) : 0,
      loadouts: lo, unlocked: (HGun.LOADOUT && HGun.LOADOUT.unlocked || []).slice(), overwatch: { marks: OW.marks, shots: OW.shots, kills: OW.kills },
      queenHeli: { damage: +((M.stats.heliDmg !== undefined ? M.stats.heliDmg : QH.dmg) || 0).toFixed(2) }, hazards: { glass: HZ_ST.glass, gas: HZ_ST.gas }, falls: M.stats.falls | 0, tagged: true, pilot: 'ido' };
    M.phase = 'done'; try { HHud.fade(1, 1.1); } catch (e) {} M._doneT = M.T.fast ? 0.05 : 1.25; }

  /* ---- open / close / stop */
  M.open = function (H, opts) {
    if (M.active) M.stop(); opts = opts || {}; if (!H || !H.renderer || !H.T) return false;
    if (!window.HGun || !kit()) { console.warn('HTower: needs HGun and HLAKit'); return false; }
    const K = kit(), T = H.T; M.H = H; M.o = opts; M.t = 0; M.retries = 0; M._wipes = {}; M.result = null; M._doneT = undefined; M._failing = false; M._retryT = 0; M._clear = false; M._w2 = false; M._film = false; M._padDone = false; M._spin = 0; M._pilot = null; M._ride = null; M._hoistU = null; M._zone = null; M.board = null; M._qcut = null;
    M._dispose = []; M.stats = { falls: 0 }; _rs = 12345; M._prev = { interior: H.interior, state: H.state }; QH.st = 'off'; QH.dmg = 0; QH.q = null; QH.rig = null; QH.tgt = null; QH.snd = null;
    try { if (K.load) K.load(H); } catch (e) {}
    const q = M.q = opts.quality || H.q || 'high';
    const B = build(H, q); M.scene = B.scene; M.sp = B.sp; M.art = B.art; M._own = B.own; M._scatter = B.scatter;
    M.look = K.look(M.scene, 'golden', { shadow: { size: q === 'high' ? 62 : 52 } }); try { M.look.set('golden', 0); } catch (e) {}
    M.bd = makeBackdrop(K);
    try { M.fx = K.fx(M.scene); } catch (e) { M.fx = null; }
    if (H.camera && M.bd && M.bd.userData.far && H.camera.far < M.bd.userData.far) { M._far = H.camera.far; H.camera.far = M.bd.userData.far; H.camera.updateProjectionMatrix(); }
    H.extraScenes.push(M.scene);
    M.cage = { y: 0, to: 0, moving: false, speed: 2.4, rideY: 0, gk: 1, snd: null };
    M.nesher = makeNesher(H); queenMake(T); makeSigns(T, K);
    let ids = (opts.members || ['hadar', 'ido', 'gefen', 'dolev']).map(m => (typeof m === 'string' ? m : m.id)).filter(id => id !== 'yoav' && id !== 'nehorai');
    if (!ids.length) ids = ['hadar', 'ido', 'gefen', 'dolev'];
    const LO = (HGun.LOADOUT && HGun.LOADOUT.crate) || {}, given = {}, lent = {}; for (const m of opts.members || []) { if (m && m.id && m.loadout) given[m.id] = m.loadout; if (m && m.id && m.rig) lent[m.id] = m.rig; } if (opts.loadouts) Object.assign(given, opts.loadouts);
    const ok = HGun.open(H, { scene: M.scene, space: M.sp, look: M.look, members: ids.map((id, i) => ({ id, rig: lent[id] || undefined, x: CAGE_SPOTS[i % 4][0], z: CAGE_SPOTS[i % 4][1], y: 0, h: -PI / 2, loadout: given[id] || LO[id] })),
      active: opts.active && ids.indexOf(opts.active) >= 0 ? opts.active : ids[0], onEvent, update: dt => update(dt), peace: true, quality: q, exposure: 0.92, grade: 0, bloomTh: 1.25 });
    if (!ok) { M._teardown(); return false; }
    M.active = true; cageSet(0); hazardsMake(); owMake(T, K);
    if (!H.mods) H.mods = []; H.mods.push(rideMod); M._mods = rideMod;
    ui.open(H); window.addEventListener('keydown', keyCap, true);
    try { if (window.HAudio && HAudio.ambience) HAudio.ambience(1, { la: 0.55, sky: 1, wind: 1, city: 0.6 }); } catch (e) {}
    try { M.look.sweep(); } catch (e) {}
    const start = PHASES.indexOf(opts.phase) > 0 ? opts.phase : 'hoist'; if (start === 'hoist') enter('hoist', 'fresh'); else M.goto(start);
    try { H.renderer.compile(M.scene, H.camera); } catch (e) {}
    return true; };
  M._teardown = function () { const H = M.H; M.active = false; try { window.removeEventListener('keydown', keyCap, true); } catch (e) {}
    try { RUN.stop(); RUN2.stop(); } catch (e) {} try { ui.close(); } catch (e) {}
    try { if (M.cage && M.cage.snd) M.cage.snd.stop(0.1); } catch (e) {} try { if (QH.snd) QH.snd.stop(0.1); } catch (e) {} QH.snd = null;
    try { if (H && H.mods && M._mods) { const i = H.mods.indexOf(M._mods); if (i >= 0) H.mods.splice(i, 1); } } catch (e) {} M._mods = null;
    try { if (window.HGun && HGun.active) HGun.close(); } catch (e) {}
    for (const r of [M.nesher, QH.rig]) { try { if (r && r.dispose) r.dispose(); } catch (e) {} }
    for (const r of [QH.q, M._pilot, OW.rigs && OW.rigs.yoav, OW.rigs && OW.rigs.nehorai]) { try { if (r) { if (r.group.parent) r.group.parent.remove(r.group); if (r.dispose) r.dispose(); } } catch (e) {} }
    try { if (M.look) M.look.dispose(); } catch (e) {} try { if (M.bd && M.bd.userData.dispose) M.bd.userData.dispose(); } catch (e) {} try { if (M._scatter && M._scatter.userData.dispose) M._scatter.userData.dispose(); } catch (e) {}
    for (const g of (M._own || []).concat(M._dispose || [])) { try { if (g && g.isBufferGeometry) freeGeo(g); else if (g && g.dispose) g.dispose(); } catch (e) {} }
    try { if (H && H.extraScenes) { const i = H.extraScenes.indexOf(M.scene); if (i >= 0) H.extraScenes.splice(i, 1); } } catch (e) {}
    try { if (H && H.camera && M._far) { H.camera.far = M._far; H.camera.updateProjectionMatrix(); } } catch (e) {} M._far = 0;
    try { if (H && M._prev && (H.interior === null || H.interior === undefined || H.interior === (M._prev && M._prev.interior))) { H.interior = M._prev.interior || null; H.state = M._prev.interior ? 'interior' : (M._prev.state === 'interior' ? 'play' : M._prev.state || 'play'); } } catch (e) {}
    M.scene = null; M.sp = null; M.look = null; M.bd = null; M.fx = null; M.nesher = null; M.cage = null; M.gates = null; M._gateMesh = null; M._own = []; M._dispose = []; M._scatter = null; M._snap = null; M._zone = null; M._hoistU = null; M._pilot = null; M.board = null;
    QH.q = null; QH.rig = null; QH.tgt = null; QH.box = null; QH.st = 'off'; OW.rigs = null; OW.laser = null; OW.ac = null; OW.pend = null; RIDE.on = false;
    if (M.phase !== 'done') M.phase = 'off'; };
  M.close = function (o) { if (!M.active && !M.scene) return; M._teardown(); if (!(o && o.black)) try { HHud.fade(0, 0.4); } catch (e) {} };
  M.stop = function () { if (!M.active && !M.scene) return; M._teardown(); };
  M.setQuality = function (q) { M.q = q; try { HGun.setQuality(q); } catch (e) {} try { if (M.look) M.look.shadow({ size: q === 'high' ? 62 : 52 }); } catch (e) {} };

  /* ---- test hooks */
  M.goto = function (ph) { if (!M.active || PHASES.indexOf(ph) < 0) return false; RUN.stop(); RUN2.stop(); try { if (kit() && HLAKit.sayClear) HLAKit.sayClear(); } catch (e) {} ui.card(false); ui.film(false); ui.skip(false); M._film = false; M._qcut = null; HGun.freeze(false); HGun.cam(null); RIDE.on = false; clearZone();
    try { HGun.win(); } catch (e) {} try { for (const a of HGun.actors()) if (a.alive && a.team !== 0) a.kill(); } catch (e) {} try { HGun.session.queue.length = 0; } catch (e) {}
    if (PHASES.indexOf(ph) >= 1) { M._seen = true; cageSet(0); HGun.peace(false); }
    if (PHASES.indexOf(ph) < 4 && QH.st !== 'off') { queenGone(); QH.st = 'off'; }
    enter(ph, 'jump'); return true; };
  M.win = function () { if (!M.active) return false; const ph = M.phase;
    if (ph === 'hoist') { hoistDone(true); return true; }
    if (ph.indexOf('floor') === 0) { HGun.win(); try { HGun.session.queue.length = 0; } catch (e) {} for (const a of HGun.actors('crane')) a.kill(); M._w2 = true; M._wT = 99; floorTick(0); const nx = NEXT[ph]; enter(nx.ph, 'jump'); return true; }
    if (ph === 'pad') { HGun.win(); for (const a of HGun.actors('crane')) a.kill(); if (QH.st !== 'gone') { M.stats.heliDmg = QH.dmg; queenGone(); } RUN.stop(); M._padDone = true; enter('board', 'fresh'); return true; }
    if (ph === 'board') { const B0 = M.board; if (B0) { HGun.win(); for (let i = 0; i < 4; i++) strapDone(i); if (!B0.fin) boardFinale(); else finish(true); } return true; } return false; };
  M.lose = function (kind) { if (!M.active) return false; try { HGun.lose(kind); } catch (e) {} return true; };
  M.shot = function (name) { if (!M.active) return false; const s = CAM[name]; if (!s) { try { return HGun.shotCam(name); } catch (e) { return false; } } HGun.cam(Object.assign({}, s, { ease: 0 })); return true; };
  M.debug = function () { return { phase: M.phase, t: +M.t.toFixed(1), count: HGun.active ? HGun.count() : -1, clear: M._clear, w2: M._w2, cage: M.cage ? +M.cage.y.toFixed(2) : null, queen: { st: QH.st, qs: QH.qs, dmg: +QH.dmg.toFixed(2), x: +QH.x.toFixed(1), y: +QH.y.toFixed(1), z: +QH.z.toFixed(1) },
    ow: { cd: +OW.cd.toFixed(1), marks: OW.marks, shots: OW.shots, kills: OW.kills, perch: OW.perch, log: OW.log.slice(-6) }, board: M.board ? { straps: M.board.straps, door: !!M.board.door, fin: !!M.board.fin, g: gathered() } : null, hz: Object.assign({}, HZ_ST), falls: M.stats.falls, run: RUN.busy, retries: M.retries, heliKind: M.nesher ? (M.nesher._hf ? 'HFly' : 'standIn') : null, bdCut: M._bdCut | 0 }; };

  return M;
})();
window.HTower = HTower;
