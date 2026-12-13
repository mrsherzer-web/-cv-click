/* HOrchid — chapter 3, mission 4 "LOS ANGELES", step A5: THE ORCHID at 23:00 (an HGun arena: the gardens, the service wing, the
 * party upstairs, the gallery bridge and the GREENHOUSE with the POD; battle 3 with the Gardeners).
 *
 * API AS BUILT
 *   HOrchid.open(H, opts) -> true | false
 *     opts = { members: [id | { id, loadout }], loadouts: { id: [weapons] }, active: id, phase, quality, onDone(result), onFail(kind, retry) }
 *     'ido' and 'hadar' are filtered out of members (they are NESHER's pilot and door gunner: radio voices, and Hadar's door gun in
 *     the hook phase); the default ground team is yoav, gefen, nehorai, dolev. Needs a running Heist (H.renderer, H.T), HGun and
 *     HLAKit; HModels for people, the thermal charges and the POD's crowd; HFly for NESHER (else an in-module stand-in with the same
 *     rig shape); HHack for the hack (else a 6 s hold at the console); HAudio optional. HGun keeps H.interior / H.state (it sets
 *     them on open and puts them back on close). Never touches localStorage. Calls H.renderer.compile at the end of open.
 *     Loadouts: opts.loadouts / members[i].loadout, else HGun.LOADOUT.crate.
 *   HOrchid.close() / stop()   idempotent, safe after Heist.stop()         .active  .phase  .result  .PLAN  .T = { fast, bot, god }
 *   test hooks: goto(phase), win(), lose(kind), shot(name), setQuality(q), retry(), debug()
 *     shot names: est gardens door kitchen front party bar dj bridge gh pod console catwalk roof heli hook outside (else HGun.shotCam)
 *   phases: 'approach' (film: NESHER pulls away, the title, the four in the club's staff jackets on the canyon path; Enter / Space /
 *           the button skip it) -> 'party' -> 'greenhouse' -> 'hack' -> 'alarm' -> 'boss' -> 'charges' -> 'blow' (film) -> 'hook'
 *           -> finale film -> 'done'
 *   fail: only a wipe (kind 'wipe'). onFail(kind, retry), or without it retry after 2 s; retry restores the phase's snapshot.
 *   result -> onDone: { ok, time, retries, phase, stats (HGun.stats()), kills, downs, accuracy, loadouts, unlocked,
 *                       quiet (never went loud before the alarm), loudAt (phase), loudWhy ('draw' | 'alert' | 'shot' | 'alarm'),
 *                       card ('spill' | 'taken'), guestsScared, panic, glass (panes broken), benches (benches broken),
 *                       head: { armorBroken, armorT, time }, charges, hack: { fallback, misses, perfect }, hadar: { shots, kills },
 *                       falls, slings }
 *   PLAN = { size, origin (map x, z = HLA.LM.orchid), base (world y of the greenhouse floor = 310), floorY, eave, ridge, catwalk,
 *            greenhouse, roofHole, podLift, club, plinth, levels,
 *            points: { greenhouse, pod, roofHole, pathStart, hover, canyonLZ, console, bridge, serviceDoor, frontDoor, motorCourt,
 *                      party, bar, dj, catwalk } }
 *          arena-local metres, y 0 = the greenhouse / main-room floor (world 310), north = -z, never rotated.
 *
 * HOW IT PLAYS
 *   approach: up the canyon path and three garden terraces (uplit agaves, the reflecting pool) to the service door. Quiet is
 *     optional: the staff disguises carry the four past three calm Gardeners (HGun.peace) as long as they don't draw, shoot or
 *     sprint in a Gardener's sight; the door guard checks names (a short dialogue), the kitchen chef hands out trays, the wine wall,
 *     the back stair up. Going loud is always allowed: the jackets come off (HGun.setRig to the combat kit; Gefen's waistcoat
 *     goes), every Gardener turns hostile, a few more come round the house, the door is kicked in.
 *   party: the main room (LED dance floor, the DJ, the bar, lounges, the balcony) with a crowd of guests (22 high / 9 med / 3 low,
 *     plus the DJ, two waiters on high, the chef in the kitchen). Quiet: spill a drink on the shift lead at the bar (a hold) to lift his
 *     keycard, swipe it at the bridge's reader. Loud: clear the room; the card comes off a fallen guard. At the first shot near the
 *     club (or the alarm) the guests scream and pour out through the lobby and the front doors (they are not HGun actors).
 *   greenhouse: 30 x 18 m of glass, orchids on 16 steel benches under UV bars, misters, the koi channel round the POD's lift; two
 *     Gardeners; the console on the north side (a hold) starts the hack.
 *   hack: HGun.freeze(true) -> HHack.start({ container: H.stage, lang, onDone }) -> freeze(false) (not with T.bot / T.fast: then
 *     the 6 s hold). The four clamps open... and the magnetic backups lock (red rings), the alarm trips.
 *   alarm: red beacons; wave 1 (suits) from the north door and the bridge; wave 2 tactical teams rappel through four roof panes
 *     (glass rain, the sprinklers come on, the floor goes wet); wave 3 shields + tactical from the side doors. Every wall pane (one
 *     breakable solid each) and every bench (breakable low cover) can be shot apart; HGun restores them on a retry.
 *   boss: the Head Gardener ('headGardener', ai heavy, the MINIGUN; hp 1100, armour 700) from the north door; armour plates on his
 *     bones fly off at HGun's armorBreak (a bar shows health with the armour hatched over it); adds from the side doors.
 *   charges: four holds (1.4 s, the member kneels) at the catwalk's corner posts, each puts an HModels.thermalCharge() on its
 *     post with thermalBeep; after the fourth a 4 s fuse ("off the catwalk"). The catwalk has two hatch ladders (east and west):
 *     each foot stands under the catwalk on the moat side and the ladder climbs outward through a hatch, so walking off it toward
 *     the POD never climbs it again (HGun takes a ladder when the mover pushes along it at its foot). The koi moat's kerb is
 *     0.5 m (over HGun's step): the POD's lift is reached by the two footbridges, north and south.
 *   blow (film): four HGun.explode on the truss, the 12 x 12 m roof section falls in as glass; NESHER comes down to hover 24 m up
 *     with its searchlight on the floor.
 *   hook: four slings hang from NESHER's hook; four holds on the POD's roof (the ladder on its west side) clip them to its corner
 *     rings while the last Gardeners come; Hadar on the door gun takes one every few seconds (HGun.shot with a tracer). Then
 *     everybody steps onto the POD's roof (the AI members are held to its corners) -> the finale (the winch takes the strain, the
 *     floor clamps hold: the next step 'lift' opens from exactly there) -> onDone.
 *   The Director talks on the PA throughout. Music: la_orchid (muffled outside the room), la_fight from loud / the alarm, la_heist
 *   from the blow; ambience by where the camera is (outside / the club / the greenhouse); exposure lifts indoors.
 *
 * DIFFERENCES FROM LA_SPEC A5 (callers must know)
 *   - Story fit: the hack opens the four floor clamps, then emergency magnetic clamps lock again, so 'lift' can open "with the POD
 *     still held by its floor clamps".
 *   - The crowd is 22 skinned guests on high, not 60 (the budget of 44 / 26 / 16 skinned rigs per frame holds them with the crew
 *     and the Gardeners); med 9, low 3. Guests are posed rigs, not HGun actors (bullets pass them); they are hidden while the
 *     camera is in the greenhouse, the chef while it is upstairs or in the greenhouse.
 *   - The disguise is HGun.peace + the club's staff outfits; a calm Gardener turns hostile by HGun's own rules (a drawn weapon,
 *     a shot, the player's sprint in his sight). Going loud is one-way for the mission.
 *   - Without HHack (or with T.bot / T.fast) the hack is a 6 s hold at the console ("short the circuit").
 *   - The charges use HGun.use holds (HGun poses the member kneeling while a use is held) and HModels.thermalCharge(); the blast
 *     is HGun.explode (r 3.4, 35 damage: stay off the catwalk) + the kit's explosions, never HBoom.
 *   - Hadar's door gun is scripted (HGun.shot from NESHER's left door anchor), not a mounted gun the player uses.
 *   - The roof section is art only (the roof panes are not solids); the wall panes are the breakable glass.
 *   - PLAN carries more than the spec's { size, points: { greenhouse, pod, roofHole, pathStart } } (all of those are there).
 *   - result carries more than the spec names.
 *   - The back stair (service corridor -> the club) is lit by practicals, not real lights: caged wall lamps on both cheek walls
 *     with warm wall washes, additive pools at the foot and on the flight, a ceiling lamp in the back of house, a lamp at the stair
 *     head and a green exit sign over the door into the main room (with the party's magenta spill at that door). All of it is
 *     merged into the existing per-material meshes: no draw calls or lights added (stair luma on high: foot 25 -> 35, top 29 -> 32).
 *   - keyCap ignores keys while the game is paused (H.paused), so Enter / Space resume the pause menu instead of skipping a film.
 *   - Not loaded by index.html yet (the story step owns it): src/heist/orchid.js after lakit.js, models.js, gun.js (and fly.js,
 *     hack.js if present).
 */
const HOrchid = (function () {
  'use strict';

  /* ================================================================ strings (Hebrew first; English complete). Prefix oc_ */
  try {
    Object.assign(I18N.he, {
      oc_title: 'האורכידאה', oc_sub: '23:00 · הגבעות מעל לוס אנג׳לס', oc_skip: 'דלג ⏭',
      oc_nChef: 'השף', oc_nGuest: 'אורחת', oc_nGuest2: 'אורח', oc_nGard: 'גנן',
      // the drop: NESHER pulls away, the four walk up the canyon path in white jackets
      oc_i1: 'הורדתי אתכם. אני מתרחק ומחכה מעל הקניון. תקראו לי כשיש משהו כבד לסחוב.',
      oc_i2: 'ואם מישהו שם עושה לכם בעיות, יש לי פה מקלע שמשתעמם.',
      oc_i3: 'אחי, הז׳קט הזה מגרד לי בכל הגוף. מי תפר אותו, חתול?',
      oc_i4: 'זה גירוד יקר, דולב. תכבד אותו.',
      oc_i5: 'כללים: אנחנו מלצרים. מלצרים לא רצים, מלצרים לא שולפים, ומלצרים לא אוכלים מהמגשים.',
      oc_i6: 'דולב, הוא אמר את זה עליך.',
      oc_i7: 'טעמתי פעם אחת. זה נקרא בקרת איכות.',
      oc_i8: 'ערב טוב, אורחים יקרים, וברוכים הבאים לאורכידאה. בעוד שלושים דקות: הקרנת בכורה. נא לא לגעת בפרחים. הפרחים נוגעים בכם.',
      oc_i9: 'אני מת על הבמאי הזה. כל משפט שלו נשמע כמו איום עם פסקול.',
      // the gardens
      oc_g1: 'הצוות - בכניסת השירות. מאחור.', oc_g2: 'כמובן, אדוני. תודה, אדוני. ערב נפלא, אדוני.', oc_g3: 'גפן. "אדוני" אחד מספיק.',
      oc_g4: 'בריכה שמשקפת את השמיים.', oc_g5: 'היא משקפת כמה כסף יש להם.', oc_g6: 'אגבות עם תאורה מלמטה. אפילו הקקטוסים פה הולכים לספר.',
      // the service door and the kitchen
      oc_s1: 'שמות?', oc_s2: 'אלמקייס. משמרת לילה. הסוכנות שלחה ארבעה מלצרים. אחד מהם יחף, זה עניין דתי.',
      oc_s3: 'אתה נראה לי מוכר.', oc_s4: 'יש לי פרצוף של מלצר. כולם מכירים אותו ואף אחד לא זוכר.', oc_s5: 'תיכנסו. ובלי לגעת בפרחים.',
      oc_k1: 'אתם! ארבעה מגשים ללאונג׳. טרטר של דג לבן, קציפת זהב, עלה כותרת אחד. זוזו!',
      oc_k2: 'קציפת זהב? אצלי בבית זה נקרא שמן שנשרף.', oc_k3: 'תיקח מגש. זה התפקיד.',
      oc_w1: 'קיר יין. כל בקבוק פה עולה כמו הוואן של סאני.', oc_w2: 'הוואן של סאני עולה פחות מבקבוק, אחי. ראיתי את הוואן.',
      oc_st1: 'גרם המדרגות האחורי עולה לאולם. חיוך של מלצר, צעד של מלצר.',
      // the party
      oc_p1: 'האורכידאה! ידיים למעלה בשביל הבמאי!',
      oc_p2: 'תודה, תודה. מחר בבוקר הסרט החדש שלי יוצא, ואני כבר אוהב אותו יותר מכם.',
      oc_p3: 'הגשר לחממה בצד הצפוני. שני שומרים וקורא כרטיסים. אנחנו צריכים כרטיס.',
      oc_p4: 'אחראי המשמרת. ליד הבר, עם הקוקטייל הירוק. הכרטיס על החגורה.',
      oc_p5: 'יש לי תוכנית.', oc_p6: 'כל פעם שאתה אומר את זה, מישהו נהיה רטוב.',
      oc_c1: 'אופס! אלוהים, סליחה, אדוני. זה רק פטרוזיליה.', oc_c2: 'אל תיגע בי!', oc_c3: 'יש כרטיס.',
      oc_r1: 'רגע. אתה גפן! אתה חייב לבעלי יאכטה.', oc_r2: 'גברתי, אני מלצר. אני חייב לבעלך סלט, מקסימום.',
      oc_b1: 'החממה סגורה. האכלת האורכידאות באחת עשרה וחצי.', oc_b2: 'אנחנו ההאכלה.', oc_b3: 'מה? ...טוב. הוראות של הבמאי.',
      oc_d1: 'מישהו שלף! אנחנו רועשים!', oc_d2: 'טוב, נגמר להיות מלצרים. ז׳קטים למטה.', oc_d3: 'אורחים, לכיוון היציאה. זה לא חלק מהמסיבה!',
      oc_pan: 'הם בורחים דרך החזית. יופי, פחות עדים.', oc_card2: 'השומר של הגשר נפל. תיקחו לו את הכרטיס.',
      // the greenhouse
      oc_gh1: 'וואו. זה כמו סרט טבע, רק בסגול.', oc_gh2: 'אור UV. אל תסתכלו ישר לנורות.',
      oc_gh3: 'מאוחר מדי. אני רואה סגול. הכל סגול. גם אתה סגול, יואב.', oc_gh4: 'והנה היא. ארבעה טון של חלומות.',
      oc_gh5: 'הפוד יושב על ארבעה תפסים ברצפה. הקונסולה בצד הצפוני. אני פותח אותם.',
      oc_gh6: 'אני רואה את הגג שלכם מפה. הוא נוצץ. זה סימן טוב?', oc_gh7: 'אחי, הכל מתפוצץ אם מתאמצים מספיק.',
      // the hack
      oc_h0: 'מתחיל. תשמרו לי על הגב.', oc_hFb: 'אין זמן לאלגנטיות. תחזיקו, אני מקצר את המעגל.',
      oc_h1: 'תפס אחד... שניים... שלושה... ארבעה. פתוחים!', oc_h2: 'רגע. רגע רגע רגע. תפסים מגנטיים של חירום. הם ננעלו מחדש.',
      oc_h3: 'קאט! קאט! זה לא בתסריט שלי!', oc_h4: 'גננים. תנקו לי את הסט.', oc_h5: 'ז׳קטים למטה, חבר׳ה.', oc_h6: 'סוף סוף. זה גירד.',
      oc_h7: 'נשר, יש לנו משהו כבד לסחוב. רק שהוא נעול לרצפה עם מגנטים.', oc_h8: 'מגנטים? אין בעיה. יש לי כננת וחוסר שיקול דעת.',
      // the alarm
      oc_a1: 'דרך הגג! הם באים דרך הגג!', oc_a2: 'ספרינקלרים. הזכוכית חלקה, תיזהרו.', oc_a3: 'אני יחף על זכוכית רטובה. אני חי את החלום.',
      oc_a4: 'שומע יריות מפה. אתם בסדר שם?', oc_a5: 'מעולה! תביא פופקורן!', oc_a6: 'זה סט של שבעה מיליון דולר! תפסיקו לירות על הספסלים!',
      oc_a7: 'תאורן! תן לי אדום!', oc_a8: 'מגנים! מהדלתות הצדדיות!', oc_a9: 'תעקפו אותם. המגן לא מכסה את התחת.',
      // the Head Gardener
      oc_x0: 'תכניסו את הגנן הראשי. כולם למקומות.', oc_x1: 'אתם דורכים לי על השתילים.',
      oc_x2: 'יש לו מיניגאן. למה לגנן יש מיניגאן?', oc_x3: 'השריון קודם. תורידו לו את הלוחות ואז הוא רך.', oc_x4: 'עשבים שוטים, חבר׳ה. הוא בא לנכש.',
      oc_x5: 'השריון נפל! עכשיו!', oc_x6: 'אתם הורסים לי את המערכה השלישית.', oc_x7: 'הספסלים לא יחזיקו! תזוזו!',
      oc_xD: 'עשב שוטה אחד פחות.', oc_xb1: 'גיזום!', oc_xb2: 'זמן השקיה!', oc_xb3: 'לשורשים!', oc_xb4: 'עונת הקטיף!',
      // the charges
      oc_c0: 'מטענים תרמיים על הקורות. ארבע פינות של המעבר העליון. סולמות משני הצדדים.', oc_cD: 'סוף סוף משהו שאני טוב בו.',
      oc_cn1: 'אחד.', oc_cn2: 'שניים.', oc_cn3: 'שלושה.', oc_cn4: 'ארבעה! ארבע שניות! לרדת מהמעבר!',
      oc_cX: 'זה לא ככה שהסצנה בחממה שלי נגמרת.',
      // the roof blows; NESHER
      oc_l1: 'וואו. זה היה הגג? אני רואה אתכם. יורד.', oc_l2: 'יש לי עיניים על כל הגבעה. אף גנן לא מרים ראש.',
      oc_l3: 'אני אמצא אתכם בפוסט-פרודקשן.',
      // the hook
      oc_k0: 'ארבעה כבלים, ארבע טבעות. כל אחד לוקח פינה. עולים על הגג של הפוד.',
      oc_kc1: 'מחובר!', oc_kc2: 'שניים!', oc_kc3: 'שלושה. אחרון!', oc_kc4: 'ארבעה! כולם על הגג של הפוד!',
      oc_kD: 'אם זה נופל, אני לא הייתי פה.', oc_kI: 'תחזיקו חזק. זה הולך להיות כבד.', oc_kH: 'מכסה אתכם. תתרכזו בכבלים.',
      oc_f1: 'וזה... וזה סוף הסרט?', oc_f2: 'זה הטריילר, אחי.',
      // barks
      oc_hd1: 'הדר פה. הורדתי אחד.', oc_hd2: 'עוד אחד. אני מתחיל ליהנות.', oc_hd3: 'גנן בצפון. טופל.',
      oc_glass1: 'זכוכית! ראש למטה!', oc_glass2: 'כל החממה הזאת זה זכוכית אחת גדולה ומחכה.',
      oc_bench: 'ספסל אחד פחות. הבמאי יבכה.', oc_fall: 'זה לא היה חלק מהכוריאוגרפיה.',
      // objectives
      oc_o_title: 'האורכידאה', oc_o_path: 'לעלות בגנים לכניסת השירות', oc_o_quiet: 'שקט: לא לרוץ ולא לשלוף ליד הגננים', oc_o_loud: 'רועשים: הגננים יודעים',
      oc_o_svc: 'להיכנס דרך דלת השירות', oc_o_stair: 'לעלות במדרגות האחוריות לאולם', oc_o_party: 'להשיג את כרטיס אחראי המשמרת (ליד הבר)',
      oc_o_bridge: 'להעביר את הכרטיס בגשר לחממה', oc_o_clearP: 'לנקות את האולם ({n})', oc_o_gh: 'להגיע לקונסולה בצד הצפוני',
      oc_o_hack: 'לפרוץ את התפסים של הפוד', oc_o_hold: 'להחזיק E בקונסולה', oc_o_holdt: 'להחזיק "השתמש" בקונסולה',
      oc_o_alarm: 'להחזיק את החממה ({n})', oc_o_boss: 'להפיל את הגנן הראשי', oc_o_charges: 'להניח מטענים על הקורות ({n}/4)',
      oc_o_off: 'לרדת מהמעבר!', oc_o_hook: 'לחבר את הכבלים לטבעות של הפוד ({n}/4)', oc_o_roof: 'כולם על הגג של הפוד ({n}/{m})',
      oc_o_left: 'נשארו {n}',
      // use labels
      oc_uSpill: 'לשפוך משקה', oc_uCard: 'להעביר כרטיס', oc_uConsole: 'לפרוץ את התפסים', oc_uShort: 'לקצר את המעגל', oc_uCharge: 'להניח מטען', oc_uClip: 'לחבר כבל',
      // banners / flashes / bar
      oc_wApp: 'הגנים', oc_wAppS: 'מלצרים לא רצים', oc_wParty: 'המסיבה', oc_wPartyS: 'שישים אורחים ובמאי', oc_wGh: 'החממה', oc_wGhS: 'אורכידאות, זכוכית ופוד',
      oc_wAlarm: 'אזעקה', oc_wAlarmS: 'הגננים יוצאים לגזום', oc_wBoss: 'הגנן הראשי', oc_wBossS: 'שריון ומיניגאן', oc_wCh: 'המטענים', oc_wChS: 'ארבע פינות',
      oc_wHook: 'הכבלים', oc_wHookS: 'נשר מעל', oc_flLoud: 'רועשים!', oc_flCard: 'כרטיס', oc_flClamp: 'התפסים נפתחו', oc_flArmor: 'השריון נשבר',
      oc_flCharge: 'מטען {n}/4', oc_flClip: 'כבל {n}/4', oc_bossBar: 'הגנן הראשי', oc_quiet: 'שקט', oc_loud: 'רועש',
      oc_sStaff: 'כניסת צוות בלבד', oc_sGh: 'החממה · לא לגעת',
    });
    Object.assign(I18N.en, {
      oc_title: 'THE ORCHID', oc_sub: '23:00 · THE HILLS ABOVE LOS ANGELES', oc_skip: 'Skip ⏭',
      oc_nChef: 'Chef', oc_nGuest: 'Guest', oc_nGuest2: 'Guest', oc_nGard: 'Gardener',
      oc_i1: 'You\'re down. I\'m pulling back to wait over the canyon. Call me when there\'s something heavy to carry.',
      oc_i2: 'And if anyone up there gives you trouble, I\'ve got a door gun here that\'s getting bored.',
      oc_i3: 'Bro, this jacket itches everywhere. Who sewed it, a cat?',
      oc_i4: 'That\'s an expensive itch, Dolev. Respect it.',
      oc_i5: 'Rules: we\'re waiters. Waiters don\'t run, waiters don\'t draw, and waiters don\'t eat off the trays.',
      oc_i6: 'Dolev, he means you.',
      oc_i7: 'I tasted once. It\'s called quality control.',
      oc_i8: 'Good evening, dear guests, and welcome to The Orchid. In thirty minutes: the premiere. Please don\'t touch the flowers. The flowers touch you.',
      oc_i9: 'I love this Director. Every sentence sounds like a threat with a soundtrack.',
      oc_g1: 'Staff use the service entrance. Round the back.', oc_g2: 'Of course, sir. Thank you, sir. Lovely evening, sir.', oc_g3: 'Gefen. One "sir" is enough.',
      oc_g4: 'A pool that reflects the sky.', oc_g5: 'It reflects how much money they have.', oc_g6: 'Uplit agaves. Even the cactuses here have a publicist.',
      oc_s1: 'Names?', oc_s2: 'Elmakayes. Night shift. The agency sent four waiters. One of them is barefoot, it\'s a religious thing.',
      oc_s3: 'You look familiar.', oc_s4: 'I\'ve got a waiter\'s face. Everyone knows it, nobody remembers it.', oc_s5: 'In. And don\'t touch the flowers.',
      oc_k1: 'You! Four trays to the lounge. White fish tartare, gold foam, one petal. Move!',
      oc_k2: 'Gold foam? At my place that\'s called burnt oil.', oc_k3: 'Take a tray. It\'s the job.',
      oc_w1: 'A wine wall. Every bottle here costs as much as Sunny\'s van.', oc_w2: 'Sunny\'s van costs less than a bottle, bro. I\'ve seen the van.',
      oc_st1: 'The back stair goes up to the main room. Waiter\'s smile, waiter\'s walk.',
      oc_p1: 'Orchid! Hands up for the Director!',
      oc_p2: 'Thank you, thank you. Tomorrow morning my new film comes out, and I already love it more than you.',
      oc_p3: 'The bridge to the greenhouse is on the north side. Two guards and a card reader. We need a card.',
      oc_p4: 'The shift lead. By the bar, with the green cocktail. The card\'s on his belt.',
      oc_p5: 'I have a plan.', oc_p6: 'Every time you say that, somebody gets wet.',
      oc_c1: 'Oops! God, so sorry, sir. It\'s only parsley.', oc_c2: 'Don\'t touch me!', oc_c3: 'Got the card.',
      oc_r1: 'Wait. You\'re Gefen! You owe my husband a yacht.', oc_r2: 'Ma\'am, I\'m a waiter. I owe your husband a salad, tops.',
      oc_b1: 'The greenhouse is closed. Orchid feeding is at eleven thirty.', oc_b2: 'We\'re the feeding.', oc_b3: 'What? ...Fine. Director\'s orders.',
      oc_d1: 'Somebody drew! We\'re loud!', oc_d2: 'Right, we\'re done being waiters. Jackets off.', oc_d3: 'Guests, towards the exit. This is not part of the party!',
      oc_pan: 'They\'re running out the front. Good, fewer witnesses.', oc_card2: 'The bridge guard is down. Take his card.',
      oc_gh1: 'Whoa. It\'s like a nature documentary, just purple.', oc_gh2: 'UV light. Don\'t look straight at the lamps.',
      oc_gh3: 'Too late. I see purple. Everything\'s purple. You\'re purple too, Yoav.', oc_gh4: 'And there she is. Four tonnes of dreams.',
      oc_gh5: 'The POD sits on four floor clamps. The console\'s on the north side. I\'ll open them.',
      oc_gh6: 'I can see your roof from here. It\'s sparkly. Is that a good sign?', oc_gh7: 'Bro, anything blows up if you try hard enough.',
      oc_h0: 'Starting. Watch my back.', oc_hFb: 'No time to be elegant. Hold it, I\'m shorting the circuit.',
      oc_h1: 'Clamp one... two... three... four. Open!', oc_h2: 'Wait. Wait wait wait. Emergency magnetic clamps. They just locked again.',
      oc_h3: 'Cut! Cut! That\'s not in my script!', oc_h4: 'Gardeners. Clear my set.', oc_h5: 'Jackets off, boys.', oc_h6: 'Finally. It itched.',
      oc_h7: 'Nesher, we\'ve got something heavy to carry. It\'s just magnetised to the floor.', oc_h8: 'Magnets? No problem. I\'ve got a winch and poor judgement.',
      oc_a1: 'Through the roof! They\'re coming through the roof!', oc_a2: 'Sprinklers. The glass is slippery, careful.', oc_a3: 'I\'m barefoot on wet glass. I\'m living the dream.',
      oc_a4: 'I can hear the shooting from up here. You good?', oc_a5: 'Great! Bring popcorn!', oc_a6: 'This is a seven-million-dollar set! Stop shooting the benches!',
      oc_a7: 'Lighting! Give me red!', oc_a8: 'Shields! From the side doors!', oc_a9: 'Go round them. The shield doesn\'t cover the backside.',
      oc_x0: 'Bring in my Head Gardener. Places, everyone.', oc_x1: 'You\'re stepping on my seedlings.',
      oc_x2: 'He\'s got a minigun. Why does a gardener have a minigun?', oc_x3: 'Armour first. Break his plates, then he\'s soft.', oc_x4: 'Weeds, boys. He\'s here to weed.',
      oc_x5: 'The armour\'s off! Now!', oc_x6: 'You\'re ruining my third act.', oc_x7: 'The benches won\'t hold! Move!',
      oc_xD: 'One weed fewer.', oc_xb1: 'Pruning!', oc_xb2: 'Watering time!', oc_xb3: 'Back to the roots!', oc_xb4: 'Harvest season!',
      oc_c0: 'Thermal charges on the truss. The four corners of the catwalk. Ladders on both sides.', oc_cD: 'Finally, something I\'m good at.',
      oc_cn1: 'One.', oc_cn2: 'Two.', oc_cn3: 'Three.', oc_cn4: 'Four! Four seconds! Off the catwalk!',
      oc_cX: 'This is not how my greenhouse scene ends.',
      oc_l1: 'Whoa. Was that the roof? I see you. Coming down.', oc_l2: 'I\'ve got eyes on the whole hill. No gardener lifts his head.',
      oc_l3: 'I\'ll find you in post-production.',
      oc_k0: 'Four slings, four rings. Everyone takes a corner. Up on the POD\'s roof.',
      oc_kc1: 'Clipped!', oc_kc2: 'Two!', oc_kc3: 'Three. Last one!', oc_kc4: 'Four! Everybody on the POD\'s roof!',
      oc_kD: 'If this drops, I was never here.', oc_kI: 'Hold on tight. This is going to be heavy.', oc_kH: 'I\'ve got you covered. Mind the slings.',
      oc_f1: 'And that\'s... that\'s the end of the film?', oc_f2: 'That\'s the trailer, bro.',
      oc_hd1: 'Hadar here. Took one down.', oc_hd2: 'Another one. I\'m starting to enjoy this.', oc_hd3: 'Gardener on the north side. Handled.',
      oc_glass1: 'Glass! Heads down!', oc_glass2: 'This whole greenhouse is one big pane of glass waiting to happen.',
      oc_bench: 'One bench fewer. The Director will cry.', oc_fall: 'That wasn\'t in the choreography.',
      oc_o_title: 'THE ORCHID', oc_o_path: 'Up through the gardens to the service entrance', oc_o_quiet: 'Quiet: don\'t run or draw near the Gardeners', oc_o_loud: 'Loud: the Gardeners know',
      oc_o_svc: 'In through the service door', oc_o_stair: 'Up the back stair to the main room', oc_o_party: 'Get the shift lead\'s keycard (by the bar)',
      oc_o_bridge: 'Swipe the card at the greenhouse bridge', oc_o_clearP: 'Clear the main room ({n})', oc_o_gh: 'Get to the console on the north side',
      oc_o_hack: 'Hack the POD\'s clamps', oc_o_hold: 'Hold E at the console', oc_o_holdt: 'Hold USE at the console',
      oc_o_alarm: 'Hold the greenhouse ({n})', oc_o_boss: 'Take down the Head Gardener', oc_o_charges: 'Plant charges on the truss ({n}/4)',
      oc_o_off: 'Off the catwalk!', oc_o_hook: 'Clip the slings to the POD\'s rings ({n}/4)', oc_o_roof: 'Everyone onto the POD\'s roof ({n}/{m})',
      oc_o_left: '{n} left',
      oc_uSpill: 'Spill a drink', oc_uCard: 'Swipe the card', oc_uConsole: 'Hack the clamps', oc_uShort: 'Short the circuit', oc_uCharge: 'Plant a charge', oc_uClip: 'Clip the sling',
      oc_wApp: 'THE GARDENS', oc_wAppS: 'Waiters don\'t run', oc_wParty: 'THE PARTY', oc_wPartyS: 'Sixty guests and a Director', oc_wGh: 'THE GREENHOUSE', oc_wGhS: 'Orchids, glass and the POD',
      oc_wAlarm: 'ALARM', oc_wAlarmS: 'The Gardeners come to prune', oc_wBoss: 'THE HEAD GARDENER', oc_wBossS: 'Armour and a minigun', oc_wCh: 'THE CHARGES', oc_wChS: 'Four corners',
      oc_wHook: 'THE SLINGS', oc_wHookS: 'NESHER overhead', oc_flLoud: 'Loud!', oc_flCard: 'Keycard', oc_flClamp: 'Clamps open', oc_flArmor: 'Armour broken',
      oc_flCharge: 'Charge {n}/4', oc_flClip: 'Sling {n}/4', oc_bossBar: 'THE HEAD GARDENER', oc_quiet: 'QUIET', oc_loud: 'LOUD',
      oc_sStaff: 'STAFF ONLY', oc_sGh: 'THE GREENHOUSE · DO NOT TOUCH',
    });
  } catch (e) {}

  /* ================================================================ helpers */
  const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, hyp = Math.hypot;
  const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const tx = (k, p) => { let s = (typeof t === 'function') ? t(k, p) : undefined; if (s === undefined || s === null) s = k; return s; };
  const lang = () => (typeof LANG !== 'undefined' && LANG === 'en' ? 'en' : 'he');
  let _rs = 12345; const rnd = () => { _rs = (_rs * 1664525 + 1013904223) >>> 0; return _rs / 4294967296; }; const rr = (a, b) => a + (b - a) * rnd();
  const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + (c | 0) * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const hasSfx = n => !!(window.HAudio && HAudio.sfxNames && HAudio.sfxNames.indexOf(n) >= 0);
  // a placed one-shot: o = { x, y, z } in ARENA-LOCAL metres (the camera lives in the same frame, so that is HAudio's "world")
  const sfx = (name, o, fb) => { if (!window.HAudio || !HAudio.sfx) return; try { if (hasSfx(name)) HAudio.sfx(name, o || {}); else if (fb && hasSfx(fb)) HAudio.sfx(fb, { vol: o && o.vol, intensity: o && o.intensity }); } catch (e) {} };
  const loopH = (name, o) => { try { return window.HAudio && HAudio.loop ? HAudio.loop(name, o) : null; } catch (e) { return null; } };
  const laPose = n => !!(window.HModels && HModels.POSES && HModels.POSES.indexOf(n) >= 0);
  const pose = (rig, n, fb, tm, k) => { try { rig.setPose(laPose(n) ? n : fb, tm, k === undefined ? 1 : k); } catch (e) {} };
  const kit = () => (window.HLAKit && HLAKit.look ? HLAKit : null);
  const touch = () => { try { return !!(document.getElementById('stage') && document.getElementById('stage').classList.contains('gn-touch')) || !!(window.Input && Input.touchMode); } catch (e) { return false; } };
  const music = (name, k) => { try { if (window.HAudio) { if (name && HAudio.music) HAudio.music(name); if (HAudio.musicIntensity && k !== undefined) HAudio.musicIntensity(k); } } catch (e) {} };
  const muffle = (k, f) => { try { if (window.HAudio && HAudio.muffle) HAudio.muffle(k, f === undefined ? 0.8 : f); } catch (e) {} };

  /* ================================================================ the plan (arena-local metres; origin = HLA.LM.orchid on the map = [-700, -2550],
     y 0 = the greenhouse floor = world 310; north = -z, never rotated). la.js reads window.HOrchid.PLAN for HLA.orchidRoof and
     the hover pad, so the roof the crew blew is the roof NESHER hovers over. */
  const OX = -700, OZ = -2550, BASE = 310;
  const SVC = -4.5, EAVE = 6.5, RIDGE = 9, CAT = 4.2, LIFT = 0.3, POD_S = 2.4;
  const GH = [-15, -39, 15, -21];                 // the greenhouse: x0, z0, x1, z1 (30 x 18)
  const GZ = -30;                                 // its middle line (the POD)
  const HOLE = [-6, -36, 6, -24];                 // the roof section the charges blow out
  const PLAN = {
    size: [106, 144], origin: [OX, OZ], base: BASE, floorY: 0, eave: EAVE, ridge: RIDGE, catwalk: CAT,
    greenhouse: GH.slice(), roofHole: HOLE.slice(), podLift: [-2.6, -32.6, 2.6, -27.4], club: [-26, -12, 26, 18], plinth: [-26, -12, 26, 14],
    levels: { greenhouse: 0, main: 0, service: SVC, terrace3: SVC, terrace2: -9, terrace1: -13, path: -16 },
    points: {
      greenhouse: [0, 0, GZ], pod: [0, LIFT, GZ], roofHole: [0, RIDGE, GZ], pathStart: [34, -16, 87], hover: [0, 24, GZ], canyonLZ: [60, -120, 250],
      console: [0, 0, -35.6], bridge: [0, 0, -16.5], serviceDoor: [19, SVC, 14], frontDoor: [-26, SVC, 0], motorCourt: [-38, SVC, 0], party: [0, 0, -2],
      bar: [-11, 0, 6], dj: [14, 0.45, -3], catwalk: [0, CAT, GZ],
    },
  };
  const CHARGES = [[-5.1, CAT, -35.1, PI], [5.1, CAT, -35.1, PI], [5.1, CAT, -24.9, 0], [-5.1, CAT, -24.9, 0]];   // x, y, z, the way the charge faces
  const RINGS = [[-0.98, -0.98], [0.98, -0.98], [0.98, 0.98], [-0.98, 0.98]];                                        // the POD's corner rings (x, z from its centre)

  /* ================================================================ the module object */
  const M = {
    active: false, phase: 'off', PLAN, T: { fast: false, bot: false, god: false }, result: null,
    H: null, o: null, scene: null, sp: null, look: null, bd: null, fx: null, t: 0, retries: 0, q: 'high',
    _dispose: [], _mods: null, loud: false, loudAt: null,
  };
  const FAST = () => (M.T.fast ? 6 : 1);

  /* ================================================================ lines: the kit's subtitle line (HGun.say / a duration fallback) */
  const NAMES = { chef: 'oc_nChef', guestW: 'oc_nGuest', guestM: 'oc_nGuest2', gard: 'oc_nGard' };
  function say(who, key, o) {
    const text = tx(key); o = o || {};
    if (NAMES[who]) { o = Object.assign({ name: tx(NAMES[who]), color: who === 'chef' ? '#ffd08a' : who === 'gard' ? '#c08cff' : '#e8c8ff' }, o); who = 'gardener'; }
    try { if (kit() && HLAKit.say) return HLAKit.say(who, text, o); } catch (e) {}
    try { if (window.HGun && HGun.say) HGun.say(who, text, o); } catch (e) {}
    return clamp(1.15 + String(text).length * 0.058, 1.7, 7) / FAST();
  }
  function bark(who, key) { try { if (kit() && HLAKit.say) HLAKit.say(who, tx(key), { bark: true }); } catch (e) {} }

  /* ================================================================ the script runner: a list of steps run on the game dt
     step = ['say', who, key, opts] (waits until the line is over) | ['radio', who, key] | ['pa', key] (the Director on the PA) |
     ['wait', s] | ['fn', f] | ['cam', shot] | ['until', f]. Fast mode divides the waits by 6. */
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
      else if (k === 'pa') { const d = say('director', s[1], { pa: true }); this.w = d + 0.12 / FAST(); dt = 0; }
      else if (k === 'wait') { this.w = s[1] / FAST(); dt = 0; }
      else if (k === 'fn') { try { s[1](); } catch (e) { console.error('HOrchid step', e); } }
      else if (k === 'cam') { try { if (window.HGun) HGun.cam(s[1]); } catch (e) {} }
      else if (k === 'until') { if (!s[1]()) { this.i--; return; } }
    }
  };
  const RUN = new Runner();
  // optional lines during the fight: queued (4 at most), never over the main script
  const RUN2 = { q: [], r: new Runner(), push(list) { if (this.q.length < 4) this.q.push(list); }, tick(dt) { if (!this.r.busy && this.q.length && !RUN.busy) this.r.run(this.q.shift()); this.r.tick(dt); }, stop() { this.q = []; this.r.stop(); } };

  /* ================================================================ the overlay: title card, banner, flash, the boss bar, quiet / loud chip, skip, letterbox (DOM, prefix oc) */
  const CSS = `
  #oc-ui { position:absolute; inset:0; pointer-events:none; z-index:31; font-family: var(--body, "Rubik", system-ui, sans-serif); }
  #oc-ui .oc-card { position:absolute; left:50%; top:30%; transform:translate(-50%,-50%); text-align:center; opacity:0; transition: opacity .8s; }
  #oc-ui .oc-card.on { opacity:1; }
  #oc-ui .oc-card b { display:block; font: 900 66px/1 var(--title, "Secular One", "Rubik", system-ui); color:#e6b8ff; letter-spacing:.08em; text-shadow: 0 3px 0 #1a0628, 0 0 28px rgba(190,90,255,.55), 0 0 30px rgba(0,0,0,.7); }
  #oc-ui .oc-card i { display:block; margin-top:10px; font: 700 20px/1.2 inherit; font-style:normal; color:#f3eadc; letter-spacing:.14em; text-shadow: 0 2px 8px rgba(0,0,0,.8); }
  #oc-ui .oc-card s { display:block; width:46%; height:3px; margin:12px auto 0; background:linear-gradient(90deg, transparent, #b45cff, transparent); text-decoration:none; }
  #oc-ui .oc-wave { position:absolute; left:50%; top:24%; transform:translate(-50%,-50%) scale(.96); text-align:center; opacity:0; transition: opacity .35s, transform .35s; }
  #oc-ui .oc-wave.on { opacity:1; transform:translate(-50%,-50%) scale(1); }
  #oc-ui .oc-wave b { display:block; font: 900 40px/1 var(--title, "Secular One", system-ui); color:#fff; letter-spacing:.14em; text-shadow: 0 2px 0 #1a0628, 0 0 18px rgba(190,90,255,.85); }
  #oc-ui .oc-wave i { display:block; margin-top:6px; font: 700 17px/1.2 inherit; font-style:normal; color:#e4ccff; letter-spacing:.1em; text-shadow: 0 1px 6px rgba(0,0,0,.9); }
  #oc-ui .oc-bar { position:absolute; left:50%; top:108px; transform:translateX(-50%); width:min(42%, 500px); display:none; }
  #oc-ui .oc-bar.on { display:block; }
  #oc-ui .oc-bar h5 { margin:0 0 4px; display:flex; justify-content:space-between; font: 800 13px/1 inherit; letter-spacing:.16em; color:#f0dcff; text-shadow:0 1px 4px #000; }
  #oc-ui .oc-bar .bar { position:relative; height:9px; border-radius:5px; background:rgba(10,6,14,.75); border:1px solid rgba(200,140,255,.4); overflow:hidden; }
  #oc-ui .oc-bar .bar u { display:block; height:100%; width:100%; background:linear-gradient(90deg,#5a0c2a,#e0304a 60%,#ffb0b8); transition: width .2s; }
  #oc-ui .oc-bar .bar em { position:absolute; left:0; top:0; height:100%; width:0; background:repeating-linear-gradient(135deg, rgba(200,210,230,.85) 0 6px, rgba(120,130,150,.85) 6px 12px); transition: width .2s; }
  #oc-ui .oc-chip { position:absolute; right:2.2%; top:40%; padding:5px 11px; border-radius:12px; font: 800 13px/1 inherit; letter-spacing:.18em; color:#d8ffe2; background:rgba(6,14,10,.6); border:1px solid rgba(120,255,160,.35); text-shadow:0 1px 3px #000; opacity:0; transition: opacity .4s, color .3s, border-color .3s; }
  #oc-ui .oc-chip.on { opacity:1; } #oc-ui .oc-chip.loud { color:#ffd0d0; border-color:rgba(255,90,90,.6); background:rgba(30,6,6,.6); }
  #oc-ui .oc-skip { position:absolute; right:3%; bottom:5%; pointer-events:auto; touch-action:none; display:none; padding:8px 16px; border-radius:20px; border:1px solid rgba(255,255,255,.28); background:rgba(10,10,10,.6); color:#fff; font: 700 15px/1 inherit; cursor:pointer; }
  #oc-ui .oc-skip.on { display:block; }
  #oc-ui .oc-lb { position:absolute; left:0; right:0; height:0; background:#000; transition:height .6s; }
  #oc-ui .oc-lb.t { top:0; } #oc-ui .oc-lb.b { bottom:0; } #oc-ui.film .oc-lb { height:8.5%; }
  #oc-ui .oc-flash { position:absolute; left:50%; top:38%; transform:translate(-50%,-50%); font: 900 30px/1 var(--title, "Secular One", system-ui); color:#fff; letter-spacing:.08em; text-shadow:0 0 16px rgba(190,90,255,.9), 0 2px 0 #000; opacity:0; transition: opacity .25s; }
  #oc-ui .oc-flash.on { opacity:1; }
  #oc-ui .oc-red { position:absolute; inset:0; background:radial-gradient(ellipse at center, transparent 55%, rgba(255,20,30,.28)); opacity:0; }
  #stage.compact #oc-ui .oc-card b { font-size:86px; } #stage.compact #oc-ui .oc-card i { font-size:28px; }
  #stage.compact #oc-ui .oc-wave b { font-size:54px; } #stage.compact #oc-ui .oc-wave i { font-size:24px; } #stage.compact #oc-ui .oc-skip { font-size:22px; padding:12px 22px; }
  #stage.compact #oc-ui .oc-bar { top:150px; width:min(52%, 680px); } #stage.compact #oc-ui .oc-bar h5 { font-size:18px; } #stage.compact #oc-ui .oc-chip { font-size:18px; }
  .gn-touch #oc-ui .oc-bar { top:auto; bottom:13%; } .gn-touch #oc-ui .oc-chip { top:auto; bottom:31%; right:auto; left:2.2%; }
  `;
  const ui = {
    $: null,
    open(H) {
      if (this.$) this.close();
      if (!document.getElementById('oc-css')) { const st = document.createElement('style'); st.id = 'oc-css'; st.textContent = CSS; document.head.appendChild(st); }
      const host = (H && H.stage) || document.getElementById('stage') || document.body, root = document.createElement('div'); root.id = 'oc-ui';
      root.innerHTML = '<div class="oc-red"></div><div class="oc-lb t"></div><div class="oc-lb b"></div><div class="oc-card"><b></b><s></s><i></i></div><div class="oc-wave"><b></b><i></i></div><div class="oc-flash"></div>' +
        '<div class="oc-bar"><h5><span class="nm"></span><span class="pc"></span></h5><div class="bar"><u></u><em></em></div></div><div class="oc-chip"></div><button class="oc-skip" tabindex="-1"></button>';
      host.appendChild(root); const q = s => root.querySelector(s);
      this.$ = { root, card: q('.oc-card'), cardB: q('.oc-card b'), cardI: q('.oc-card i'), wave: q('.oc-wave'), waveB: q('.oc-wave b'), waveI: q('.oc-wave i'), flash: q('.oc-flash'),
        bar: q('.oc-bar'), barN: q('.oc-bar .nm'), barP: q('.oc-bar .pc'), barU: q('.oc-bar u'), barE: q('.oc-bar em'), chip: q('.oc-chip'), red: q('.oc-red'),
        skip: q('.oc-skip'), onSkip: null, t: { wave: 0, flash: 0 }, barK: '', chipK: '', redK: -1 };
      const $ = this.$;
      $.skip.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if ($.onSkip) $.onSkip(); });
      $.skip.textContent = tx('oc_skip');
    },
    close() { if (!this.$) return; try { this.$.root.remove(); } catch (e) {} this.$ = null; },
    card(on, title, sub) { const $ = this.$; if (!$) return; if (on) { $.cardB.textContent = title; $.cardI.textContent = sub; $.card.classList.add('on'); } else $.card.classList.remove('on'); },
    wave(title, sub, secs) { const $ = this.$; if (!$) return; $.waveB.textContent = title; $.waveI.textContent = sub || ''; $.wave.classList.add('on'); $.t.wave = secs || 2.6; },
    flash(text, secs) { const $ = this.$; if (!$) return; $.flash.textContent = text; $.flash.classList.add('on'); $.t.flash = secs || 1.6; },
    film(on) { if (this.$) this.$.root.classList.toggle('film', !!on); },
    skip(on, fn) { const $ = this.$; if (!$) return; $.onSkip = on ? fn : null; $.skip.classList.toggle('on', !!on); },
    // the boss bar: k = health 0..1, a = armour 0..1 (hatched over the health)
    bar(on, k, a) { const $ = this.$; if (!$) return; if (!on) { $.bar.classList.remove('on'); $.barK = ''; return; } $.bar.classList.add('on'); const kk = Math.round(k * 100) + '|' + Math.round((a || 0) * 100) + lang(); if (kk === $.barK) return; $.barK = kk;
      $.barN.textContent = tx('oc_bossBar'); $.barP.textContent = Math.round(k * 100) + '%'; $.barU.style.width = (clamp(k, 0, 1) * 100).toFixed(1) + '%'; $.barE.style.width = (clamp(a || 0, 0, 1) * clamp(k, 0, 1) * 100).toFixed(1) + '%'; },
    chip(on, loud) { const $ = this.$; if (!$) return; const k = on ? (loud ? 'L' : 'Q') + lang() : 'off'; if (k === $.chipK) return; $.chipK = k; $.chip.classList.toggle('on', !!on); $.chip.classList.toggle('loud', !!loud); if (on) $.chip.textContent = tx(loud ? 'oc_loud' : 'oc_quiet'); },
    red(k) { const $ = this.$; if (!$) return; const v = Math.round(k * 20); if (v === $.redK) return; $.redK = v; $.red.style.opacity = (v / 20).toFixed(2); },
    tick(dt) { const $ = this.$; if (!$) return; for (const k of ['wave', 'flash']) if ($.t[k] > 0) { $.t[k] -= dt; if ($.t[k] <= 0) $[k].classList.remove('on'); } },
  };
  // Enter / Space for skip: a CAPTURE listener on window, only while skip is up, so HGun's keys never see them
  function keyCap(e) {
    if (!M.active || !ui.$) return; const $ = ui.$; if (M.H && M.H.paused) return; // the pause menu's buttons own Enter / Space
    if ($.onSkip && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) $.onSkip(); }
  }

  /* ================================================================ the build: scene, collision space, art
     Static art is merged per material (a couple of dozen draw calls); props go through HLAKit.scatter or own InstancedMeshes.
     Every sp box and floor comes from the same call as its art, so what stops a bullet is what you see. Levels (y):
       the canyon path -16, terrace 1 -13, terrace 2 -9, terrace 3 / the motor court / the plinth -4.5, the main room and the
       greenhouse 0, the truss catwalk 4.2, the POD's roof 2.7. HGun ledges are closed (nobody walks off) unless marked open.
     Doors are tagged solids: 'svcDoor' (the service door), 'bridgeDoor' (the card reader on the gallery bridge), 'northDoor' and
     'sideDoors' (the greenhouse's outer doors, opened by the alarm). Greenhouse panes are breakable solids, one tag each. */
  const freeGeo = g => { if (!g) return; try { g.dispose(); } catch (e) {} const K = kit(); if (K && K._geos) { const i = K._geos.indexOf(g); if (i >= 0) K._geos.splice(i, 1); } };
  const BENCHX = [-13.0, -10.2, -7.4, 7.4, 10.2, 13.0], BENCHZ = [[-37.4, -33.6], [-31.9, -28.1], [-26.4, -22.6]], BENCH_HW = 0.8;
  const RAPPEL = [[-8.8, -32.75], [8.8, -32.75], [-8.8, -27.25], [8.8, -27.25]];
  const SPRINK = []; for (const x of [-12, -6, 0, 6, 12]) for (const z of [-35.5, -30, -24.5]) SPRINK.push([x, 6.1, z]);

  // a PBR material on an m3 photo (map + normal map on med / high); own: { tex: [], mat: [] } freed in close
  function pbrMat(T, K, file, o, own) {
    o = o || {}; const p = { roughness: o.rough === undefined ? 0.8 : o.rough, metalness: o.metal || 0 };
    const map = K.tex('m3/tex_' + file + '.jpg', { srgb: true, tile: o.tile || 2 }); own.tex.push(map); p.map = map;
    if (K.q !== 'low' && o.nrm !== false) { const n = K.tex('m3/nrm_' + file + '.jpg', { tile: o.tile || 2 }); own.tex.push(n); p.normalMap = n; const k = o.nrm || 1; p.normalScale = new T.Vector2(k, k); }
    if (o.color) p.color = new T.Color(o.color).convertSRGBToLinear();
    if (o.env !== undefined) p.envMapIntensity = o.env;
    const m = new T.MeshStandardMaterial(p); m.defines = { LK_AP: '' }; own.mat.push(m); return m;
  }
  // the additive light material: a 256 x 128 atlas, left = a round pool, right = a wall scallop (bright foot, a soft parabola up)
  function addMat(T, K, own) {
    const tex = K.ctex(256, 128, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(150,150,150,1)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
      const im = c.getImageData(128, 0, 128, 128), d = im.data; for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const u = (x - 64) / 64, v = 1 - y / 127, edge = Math.max(0, 1 - Math.abs(u) / Math.max(0.12, 0.25 + v * 0.95)), k = Math.pow(edge, 1.6) * Math.pow(1 - v, 1.3) * (1 + 1.4 * Math.exp(-v * 14)); const val = clamp(k, 0, 1) * 255, i = (y * 128 + x) * 4; d[i] = d[i + 1] = d[i + 2] = val; d[i + 3] = 255; }
      c.putImageData(im, 128, 0); }, { clamp: true, mip: true }); own.tex.push(tex); const ki = K._texs.indexOf(tex); if (ki >= 0) K._texs.splice(ki, 1);
    const m = new T.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, side: T.DoubleSide, toneMapped: true });
    own.mat.push(m); return m;
  }

  function build(H, q) {
    const T = H.T, K = kit(), scene = new T.Scene(), sp = HGun.space(); q = q || H.q || 'high'; _T = T;
    scene.name = 'orchid';
    const geos = {}, G = k => geos[k] || (geos[k] = K.geo());
    const own = [], ownR = { tex: [], mat: [] };       // geometries, and the textures / materials this module made (freed in close)
    const scat = [], P = (name, x, y, z, h, opts, s) => scat.push({ name, x, y: y || 0, z, h: h || 0, s: s || 1, opts: opts || {} });
    const art = { benches: [], doors: {}, lights: [], uv: [], sprink: SPRINK };
    // a solid box with its art in one call: o = sp.box opts (y0, h, cover, mat, see, shoot, tag, breakable, user); key = geo key
    const B = (x0, z0, x1, z1, o, key, col, rm) => { o = o || {}; const s = sp.box(x0, z0, x1, z1, o); if (key) { const y0 = o.y0 || 0, h = o.h === undefined ? 3 : o.h, g = G(key); if (col) g.col(col); if (rm) g.rm(rm[0], rm[1], rm[2] || 0, rm[3] || 0); g.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, h, z1 - z0); } return s; };
    // a walkable floor with its slab (top at y)
    const F = (x0, z0, x1, z1, y, key, th, col) => { sp.floor(x0, z0, x1, z1, y); if (key) { const g = G(key); if (col) g.col(col); else g.col('#ffffff'); g.rm(1, 0); g.box((x0 + x1) / 2, y - (th || 0.3), (z0 + z1) / 2, x1 - x0, th || 0.3, z1 - z0); } };
    // a flight of steps (sp ramp + one box per step): yA at z0 / x0, yB at z1 / x1
    const ST = (x0, z0, x1, z1, yA, yB, ax, key, col) => { sp.floor(x0, z0, x1, z1, yA, yB, ax); const g = G(key || 'trav'), L = ax === 'z' ? z1 - z0 : x1 - x0, n = Math.max(2, Math.ceil(Math.abs(yB - yA) / 0.165)), lo = Math.min(yA, yB) - 0.35;
      g.col(col || '#ffffff').rm(1, 0); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, top = Math.max(lerp(yA, yB, a), lerp(yA, yB, b)) - Math.abs(yB - yA) / n * 0.5;
        if (ax === 'z') g.box((x0 + x1) / 2, lo, z0 + L * (a + b) / 2, x1 - x0, top - lo, L / n); else g.box(x0 + L * (a + b) / 2, lo, (z0 + z1) / 2, L / n, top - lo, z1 - z0); } };
    // walls: along z at x (WZ) or along x at z (WX), thickness t, from y0 up h, with door gaps [[a, b], ...]
    const WZ = (x, z0, z1, y0, h, t, key, gaps, o) => { let a = z0; const segs = []; for (const gp of (gaps || []).slice().sort((p, q2) => p[0] - q2[0])) { if (gp[0] > a) segs.push([a, gp[0]]); a = Math.max(a, gp[1]); } if (a < z1) segs.push([a, z1]);
      for (const s of segs) B(x - t / 2, s[0], x + t / 2, s[1], Object.assign({ y0, h, cover: 'high', mat: 'concrete' }, o || {}), key); };
    const WX = (z, x0, x1, y0, h, t, key, gaps, o) => { let a = x0; const segs = []; for (const gp of (gaps || []).slice().sort((p, q2) => p[0] - q2[0])) { if (gp[0] > a) segs.push([a, gp[0]]); a = Math.max(a, gp[1]); } if (a < x1) segs.push([a, x1]);
      for (const s of segs) B(s[0], z - t / 2, s[1], z + t / 2, Object.assign({ y0, h, cover: 'high', mat: 'concrete' }, o || {}), key); };
    // a lintel over a door gap (art only)
    const LZ = (x, z0, z1, y, h, t, key) => G(key).box(x, y, (z0 + z1) / 2, t, h, z1 - z0);
    const LX = (z, x0, x1, y, h, t, key) => G(key).box((x0 + x1) / 2, y, z, x1 - x0, h, t);
    sp.bounds(-60, -48, 46, 96, { yMin: -24, yMax: 20, ground: false });

    /* ---- 1. the canyon path and the terraced gardens (south: z 14 .. 96) */
    F(22, 78, 44, 92, -16, 'stone', 0.4);                                           // L0: where the path comes up out of the canyon
    ST(30, 66, 34, 78, -13, -16, 'z', 'stone');                                     // R1: steps up to terrace 1
    F(-30, 54, 42, 66, -13, 'dg', 0.4);                                             // T1: decomposed granite between agave beds
    ST(-10, 47, -6, 54, -9, -13, 'z', 'trav');                                      // S1
    F(-30, 34, 36, 47, -9, 'trav', 0.4);                                            // T2: travertine round the reflecting pool
    ST(26, 27, 30, 34, -4.5, -9, 'z', 'trav');                                      // S2
    F(-48, 14, 36, 27, -4.5, 'trav', 0.4);                                          // T3: the lawn (west, art over it) and the service yard (east)
    F(-48, -16, -26, 14, -4.5, 'asph', 0.4);                                        // the motor court
    F(-60, -6, -48, 6, -4.5, 'asph', 0.4);                                          // the drive out (west)
    // the banks between the terraces: solid planted slopes (the steps cut through them)
    const bank = (x0, x1, z0, z1, yTop, yBot) => { B(x0, z0, x1, z1, { y0: yBot - 0.2, h: yTop - yBot + 0.15 }); const g = G('bank'); g.col('#34402a').rm(1, 0); g.quad([x1, yBot, z1], [x0, yBot, z1], [x0, yTop, z0], [x1, yTop, z0]); };
    bank(-30, -10, 47, 54, -9, -13); bank(-6, 36, 47, 54, -9, -13); bank(-30, 26, 27, 34, -4.5, -9); bank(30, 36, 27, 34, -4.5, -9);
    bank(-30, 30, 66, 78, -13, -16); bank(34, 42, 66, 78, -13, -16);
    // retaining walls (travertine) at the foot of each bank, parapets on the top edges
    for (const [x0, x1, z, y] of [[-30, -10, 54, -13], [-6, 36, 54, -13], [-30, 26, 34, -9], [30, 36, 34, -9]]) G('trav').box((x0 + x1) / 2, y - 0.3, z + 0.2, x1 - x0, 0.95, 0.4);
    for (const [x0, x1, z, y] of [[-30, -10, 47, -9], [-6, 36, 47, -9], [-30, 26, 27, -4.5], [30, 36, 27, -4.5]]) G('trav').box((x0 + x1) / 2, y - 0.1, z - 0.2, x1 - x0, 0.55, 0.4);
    // terrace 1: agave beds (low walls) and terrace 2's reflecting pool (a solid rim, the water just under it)
    art.beds = [];
    for (const [x0, z0, x1, z1] of [[-26, 56, -14, 63], [-10, 56, 4, 63], [8, 56, 26, 63], [36, 56, 41, 64]]) { B(x0, z0, x1, z1, { y0: -13, h: 0.42, cover: 'low', mat: 'concrete' }, 'trav'); G('soil').box((x0 + x1) / 2, -12.62, (z0 + z1) / 2, x1 - x0 - 0.3, 0.05, z1 - z0 - 0.3); art.beds.push([x0, z0, x1, z1, -12.57]); }
    B(-4, 38, 30, 44, { y0: -9.6, h: 0.82, mat: 'concrete' }); G('trav').box(13, -9.6, 38.15, 34, 0.82, 0.3).box(13, -9.6, 43.85, 34, 0.82, 0.3).box(-3.85, -9.6, 41, 0.3, 0.82, 5.4).box(29.85, -9.6, 41, 0.3, 0.82, 5.4);
    G('water').box(13, -9.4, 41, 33.4, 0.48, 5.4); art.pool = [-4, 38, 30, 44, -8.92];
    // terrace 3: the lawn west of the service yard, hedges, the balcony's columns
    G('lawn').col('#2c4420').rm(1, 0).box(-17, -4.52, 20.5, 26, 0.03, 12.6);
    // the drive: kerbs, the valet podium
    G('conc').box(-37, -4.5, -16.2, 22, 0.18, 0.4).box(-54, -4.5, -6.2, 12, 0.18, 0.4).box(-54, -4.5, 6.2, 12, 0.18, 0.4);
    B(-31, -9.2, -29.8, -8.4, { y0: -4.5, h: 1.15, cover: 'low', mat: 'wood' }, 'wood');

    /* ---- 2. the plinth (the lower level, y -4.5): the lobby, the staff passage, the service wing */
    const L0 = SVC, WH = 4.15;
    F(-26, -12, -2, 14, L0, 'travF', 0.35);                                          // the lobby
    F(-2, -2, 4, 2, L0, 'conc', 0.35);                                               // the staff passage
    F(4, -2, 26, 2, L0, 'conc', 0.35); F(4, 2, 16, 14, L0, 'tileK', 0.35); F(16, 2, 26, 14, L0, 'conc', 0.35);   // corridor, kitchen, lockers
    ST(21, -10, 25, -2, 0, L0, 'z', 'conc');                                         // the back stair: up north to the back of house
    G('conc').box(23, L0 - 0.3, -11, 4, 0.3, 2);
    ST(-12, -2, -8, 6, 0, L0, 'z', 'travS');                                         // the grand stair: lobby -> main room
    B(-12, -2, -8, 2.3, { y0: L0, h: 1.9, cover: 'high', mat: 'concrete' }, 'stucco');
    // walls: the plinth's outer walls (travertine), the service wing's inner walls (concrete / tile)
    WX(14, -26, 26, L0, WH, 0.4, 'trav', [[18, 20], [-24, -4]]);                    // south: the service door; the lobby's glass front (below)
    WX(-12, -26, 26, L0, WH, 0.4, 'trav');                                          // north
    WZ(26, -12, 14, L0, WH, 0.4, 'trav');                                           // east
    WZ(-26, -12, 14, L0, WH, 0.4, 'trav', [[-3, 3], [-10, -5], [6, 11]]);           // west: the front doors, two glass bays
    LX(14, 18, 20, L0 + 2.6, WH - 2.6, 0.4, 'trav'); LZ(-26, -3, 3, L0 + 2.9, WH - 2.9, 0.4, 'trav');
    // the lobby's glass (see through, stops bullets)
    for (const [x0, x1] of [[-24, -4]]) B(x0, 13.9, x1, 14.1, { y0: L0, h: WH, see: true, mat: 'glass' }, 'glassC');
    for (const [z0, z1] of [[-10, -5], [6, 11]]) B(-26.1, z0, -25.9, z1, { y0: L0, h: WH, see: true, mat: 'glass' }, 'glassC');
    B(-26.1, -3, -25.9, -1.4, { y0: L0, h: 2.9, see: true, mat: 'glass' }, 'glassC'); B(-26.1, 1.4, -25.9, 3, { y0: L0, h: 2.9, see: true, mat: 'glass' }, 'glassC'); // the front doors stand open
    // the core (two solid blocks) and the staff door
    B(-2, -12, 4, -2, { y0: L0, h: WH, cover: 'high', mat: 'concrete' }, 'stucco'); B(-2, 2, 4, 14, { y0: L0, h: WH, cover: 'high', mat: 'concrete' }, 'stucco');
    LZ(-2, -2, 2, L0 + 2.4, WH - 2.4, 0.3, 'stucco');
    // the service wing: the wine wall (glass, the wine room behind it is not walkable), the kitchen and the lockers
    B(4, -12, 20, -2.15, { y0: L0, h: WH, mat: 'concrete' }); B(4, -2.2, 20, -2, { y0: L0, h: WH, see: true, mat: 'glass' }, 'glassC');
    B(20, -12, 21, -2, { y0: L0, h: WH, cover: 'high', mat: 'concrete' }, 'conc'); B(25, -12, 26, -2, { y0: L0, h: WH, cover: 'high', mat: 'concrete' }, 'conc');
    WX(2, 4, 26, L0, WH, 0.25, 'tileW', [[8, 10], [21, 23]]); LX(2, 8, 10, L0 + 2.4, WH - 2.4, 0.25, 'tileW'); LX(2, 21, 23, L0 + 2.4, WH - 2.4, 0.25, 'tileW');
    WZ(16, 2, 14, L0, WH, 0.25, 'tileW', [[9, 11]]); LZ(16, 9, 11, L0 + 2.4, WH - 2.4, 0.25, 'tileW');
    art.doors.svc = B(18, 13.75, 20, 14.05, { y0: L0, h: 2.6, cover: 'high', mat: 'metal', tag: 'svcDoor' });
    // kitchen: two steel islands, the pass, the range along the east wall
    B(6.5, 6, 13.5, 7.2, { y0: L0, h: 0.92, cover: 'low', mat: 'metal' }, 'steel', '#a8aeb4', [0.3, 0.95]); B(6.5, 9.6, 13.5, 10.8, { y0: L0, h: 0.92, cover: 'low', mat: 'metal' }, 'steel');
    B(4.2, 3, 5.0, 13, { y0: L0, h: 0.92, cover: 'low', mat: 'metal' }, 'steel'); B(5, 13.0, 15.8, 13.8, { y0: L0, h: 0.92, cover: 'low', mat: 'metal' }, 'steel');
    // lockers: benches and the locker rows
    B(24.6, 3, 25.8, 12, { y0: L0, h: 2.0, cover: 'high', mat: 'metal' }, 'locker'); B(16.2, 3, 16.9, 8, { y0: L0, h: 2.0, cover: 'high', mat: 'metal' }, 'locker');
    B(19.5, 6, 22.5, 6.5, { y0: L0, h: 0.45, mat: 'wood' }, 'wood');
    // the service yard (outside the service door): bins, crates, a van
    B(28, 16, 30.2, 17.4, { y0: L0, h: 1.3, cover: 'low', mat: 'metal' }); P('dumpster', 29.1, L0, 16.7, 0, { color: 1 });
    B(23, 16.2, 24.4, 17.4, { y0: L0, h: 1.0, cover: 'low', mat: 'wood' }); P('crate', 23.7, L0, 16.8, 0.2, { s: 1.0 });
    B(31.2, 19, 36, 21.4, { y0: L0, h: 2.2, cover: 'high', mat: 'metal' }); art.van = [33.6, L0, 20.2, PI / 2];

    /* ---- 3. the main level (y 0): the main room, the back of house, the balcony (the upper box) */
    const MH = 4.6;
    F(-26, -12, 18, -2, 0, 'marble', 0.35); F(-26, -2, -12, 10, 0, 'marble', 0.35); F(-8, -2, 18, 10, 0, 'marble', 0.35); F(-12, 6, -8, 10, 0, 'marble', 0.35);
    F(18, -12, 21, 10, 0, 'conc', 0.35); F(25, -12, 26, 10, 0, 'conc', 0.35); F(21, -12, 25, -10, 0, 'conc', 0.35); F(21, -2, 25, 10, 0, 'conc', 0.35);
    F(-26, 10, 18, 18, 0, 'teak', 0.45);                                             // the balcony
    ST(-24, 18, -20, 26, 0, L0, 'z', 'trav');                                        // its stair down to the lawn
    for (const x of [-24, -18, -12, -6, 0, 6, 12, 17.6]) B(x - 0.25, 17.3, x + 0.25, 17.8, { y0: L0, h: 4.4, cover: 'high', mat: 'concrete' }, 'stucco');
    // walls: glass north / west / south, the BOH wall, the east wall
    B(-26, -12.15, -1.5, -11.85, { y0: 0, h: MH, see: true, mat: 'glass' }, 'glassC'); B(1.5, -12.15, 18, -11.85, { y0: 0, h: MH, see: true, mat: 'glass' }, 'glassC');
    art.doors.bridge = B(-1.5, -12.2, 1.5, -11.8, { y0: 0, h: 2.6, see: true, mat: 'glass', tag: 'bridgeDoor' }); G('steel').col('#2a2a30').box(0, 2.6, -12, 3, 0.25, 0.4);
    B(-26.15, -12, -25.85, 10, { y0: 0, h: MH, see: true, mat: 'glass' }, 'glassC');
    for (const [x0, x1] of [[-26, -20], [-16, 0], [4, 18]]) B(x0, 9.85, x1, 10.15, { y0: 0, h: MH, see: true, mat: 'glass' }, 'glassC');
    LX(10, -20, -16, 2.8, MH - 2.8, 0.3, 'stucco'); LX(10, 0, 4, 2.8, MH - 2.8, 0.3, 'stucco');
    WZ(18, -12, 10, 0, MH, 0.3, 'stucco', [[-8, -6], [4, 6]]); LZ(18, -8, -6, 2.6, MH - 2.6, 0.3, 'stucco'); LZ(18, 4, 6, 2.6, MH - 2.6, 0.3, 'stucco');
    WZ(26, -12, 10, 0, MH, 0.4, 'stucco'); WX(10, 18, 26, 0, MH, 0.3, 'stucco'); WX(-12, 18, 26, 0, MH, 0.3, 'stucco');
    // the stair hole: a glass balustrade (art; the ledge is closed)
    G('glassC').box(-12.05, 0, 2, 0.06, 1.05, 8).box(-7.95, 0, 2, 0.06, 1.05, 8).box(-10, 0, 6.05, 4, 1.05, 0.06);
    G('steel').col('#c8a868').rm(0.3, 1).box(-12.05, 1.02, 2, 0.08, 0.06, 8).box(-7.95, 1.02, 2, 0.08, 0.06, 8).box(-10, 1.02, 6.05, 4.1, 0.06, 0.08);
    // the room: the DJ riser, the bar and the back bar, lounges, columns
    B(12, -3, 16, 3, { y0: 0, h: 0.45, cover: 'low', mat: 'wood' }, 'wood'); B(12.6, -1.6, 13.4, 1.6, { y0: 0.45, h: 1.0, cover: 'low', mat: 'metal' }, 'steel', '#16161a', [0.4, 0.6]);
    B(-20, 6.6, -2, 7.7, { y0: 0, h: 1.08, cover: 'low', mat: 'wood' }, 'bar'); B(-20, 9.2, -2, 9.85, { y0: 0, h: 2.6, cover: 'high', mat: 'wood' }, 'wood');
    for (const [x0, z0, x1, z1] of [[-25, -10, -23.8, -5], [-25, -2, -23.8, 3], [-21.5, -10.8, -17, -9.9], [-21.5, 2.2, -17, 3.1], [3, 8.4, 9, 9.3]]) B(x0, z0, x1, z1, { y0: 0, h: 0.75, cover: 'low', mat: 'wood' }, 'leather');
    for (const [x, z] of [[-18, -6], [-6, -6.5], [6, -6.5], [-18, 4], [6, 4]]) B(x - 0.35, z - 0.35, x + 0.35, z + 0.35, { y0: 0, h: MH, cover: 'high', mat: 'concrete' }, 'travC');
    // the back of house: shelves, a linen cart
    B(18.3, -11.7, 20.6, -10.9, { y0: 0, h: 2.0, cover: 'high', mat: 'metal' }, 'steel', '#8a9096', [0.5, 0.8]); B(22, 4, 25.6, 5.0, { y0: 0, h: 1.6, cover: 'high', mat: 'metal' }, 'steel');

    /* ---- 4. the gallery bridge over the sunken courtyard, and the courtyard (art) */
    F(-1.5, -21, 1.5, -12, 0, 'travF', 0.5);
    G('trav').box(0, L0 - 0.4, -16.5, 30, 0.4, 9).box(-15.2, L0, -16.5, 0.4, 4.5, 9).box(15.2, L0, -16.5, 0.4, 4.5, 9);
    G('water').box(-8, L0 - 0.02, -16.5, 9, 0.12, 4.5).box(8, L0 - 0.02, -16.5, 9, 0.12, 4.5);
    G('glassC').box(-1.55, 0, -16.5, 0.05, 1.1, 9).box(1.55, 0, -16.5, 0.05, 1.1, 9); G('steel').col('#c8a868').rm(0.3, 1).box(-1.55, 1.08, -16.5, 0.08, 0.06, 9).box(1.55, 1.08, -16.5, 0.08, 0.06, 9);

    /* ---- 5. the greenhouse (y 0): kick wall, steel portals, breakable panes, the gable roof, the outer walkways */
    const [gx0, gz0, gx1, gz1] = GH;
    sp.floor(gx0, gz0, gx1, gz1, 0);
    { const g = G('ghFloor'); g.col('#ffffff').rm(1, 0); g.box(0, -0.5, -36.75, 30, 0.5, 4.5).box(0, -0.5, -23.25, 30, 0.5, 4.5).box(-9.75, -0.5, GZ, 10.5, 0.5, 9).box(9.75, -0.5, GZ, 10.5, 0.5, 9); }
    F(-19, -43, 19, -39, 0, 'travF', 0.5); F(15, -39, 19, -21, 0, 'travF', 0.5); F(-19, -39, -15, -21, 0, 'travF', 0.5);
    F(19, -46, 32, -36, 0, 'asph', 0.5); F(-32, -46, -19, -36, 0, 'asph', 0.5);
    G('trav').box(0, L0, -20.8, 38, 4.5, 0.4);
    // the kick wall (low cover) with the four doorways
    const KW = 0.8, door = { s: [-1.5, 1.5], n: [-1.5, 1.5], e: [-31, -29], w: [-31, -29] };
    WX(gz1, gx0, gx1, 0, KW, 0.3, 'ghKick', [door.s], { cover: 'low' }); WX(gz0, gx0, gx1, 0, KW, 0.3, 'ghKick', [door.n], { cover: 'low' });
    WZ(gx1, gz0, gz1, 0, KW, 0.3, 'ghKick', [door.e], { cover: 'low' }); WZ(gx0, gz0, gz1, 0, KW, 0.3, 'ghKick', [door.w], { cover: 'low' });
    // the doors: the south arch stays open; the north door and the side doors are closed until the alarm
    art.doors.north = B(-1.5, gz0 - 0.12, 1.5, gz0 + 0.12, { y0: 0, h: 2.7, cover: 'high', mat: 'metal', tag: 'northDoor' });
    art.doors.east = B(gx1 - 0.12, -31, gx1 + 0.12, -29, { y0: 0, h: 2.7, cover: 'high', mat: 'metal', tag: 'sideDoors' });
    art.doors.west = B(gx0 - 0.12, -31, gx0 + 0.12, -29, { y0: 0, h: 2.7, cover: 'high', mat: 'metal', tag: 'sideDoors' });
    // panes: one breakable solid per 3 m bay of wall above the kick wall (and over the doors, above the door height)
    art.panes = []; let pn = 0;
    const pane = (x0, z0, x1, z1, y0, h) => { const id = pn++, tag = 'gp' + id, user = paneProxy(art, id); const s = sp.box(x0, z0, x1, z1, { y0, h, see: true, mat: 'glass', breakable: 45, tag, user }); art.panes.push({ x0, z0, x1, z1, y0, h, s, tag }); };
    const DTOP = 2.8;
    for (let x = gx0; x < gx1 - 0.01; x += 3) for (const z of [gz0, gz1]) { const d0 = Math.max(x, -1.5), d1 = Math.min(x + 3, 1.5);
      if (d1 <= d0) { pane(x, z - 0.05, x + 3, z + 0.05, KW, EAVE - KW); continue; }
      pane(x, z - 0.05, x + 3, z + 0.05, DTOP, EAVE - DTOP); if (d0 > x + 0.01) pane(x, z - 0.05, d0, z + 0.05, KW, DTOP - KW); if (d1 < x + 2.99) pane(d1, z - 0.05, x + 3, z + 0.05, KW, DTOP - KW); }
    for (let z = gz0; z < gz1 - 0.01; z += 3) for (const x of [gx0, gx1]) { const d0 = Math.max(z, -31), d1 = Math.min(z + 3, -29);
      if (d1 <= d0) { pane(x - 0.05, z, x + 0.05, z + 3, KW, EAVE - KW); continue; }
      pane(x - 0.05, z, x + 0.05, z + 3, DTOP, EAVE - DTOP); if (d0 > z + 0.01) pane(x - 0.05, z, x + 0.05, d0, KW, DTOP - KW); if (d1 < z + 2.99) pane(x - 0.05, d1, x + 0.05, z + 3, KW, DTOP - KW); }
    // the gable ends (triangles above the eave on x = +-15) are art; the roof panes are art (not solids), the hole section separate
    // steel: portal frames every 3 m along x, purlins, the ridge beam, door frames
    const stl = G('steel'), RL = hyp(9, RIDGE - EAVE); stl.col('#24262b').rm(0.45, 0.85);
    for (let x = gx0; x <= gx1 + 0.01; x += 3) { for (const z of [gz0, gz1]) stl.box(x, 0, z, 0.16, EAVE, 0.16);
      stl.push().tr(x, EAVE, gz0).rx(-Math.atan2(RIDGE - EAVE, 9)).box(0, -0.08, RL / 2, 0.14, 0.16, RL).pop(); stl.push().tr(x, EAVE, gz1).rx(Math.atan2(RIDGE - EAVE, 9)).box(0, -0.08, -RL / 2, 0.14, 0.16, RL).pop();
      stl.tube([[x, EAVE - 0.2, gz0 + 0.3], [x, EAVE + 0.15, GZ - 4], [x, RIDGE - 0.3, GZ]], 0.03, 4).tube([[x, EAVE - 0.2, gz1 - 0.3], [x, EAVE + 0.15, GZ + 4], [x, RIDGE - 0.3, GZ]], 0.03, 4); }
    for (let z = gz0; z <= gz1 + 0.01; z += 3) for (const x of [gx0, gx1]) stl.box(x, 0, z, 0.16, EAVE, 0.16);
    stl.box(0, RIDGE - 0.12, GZ, 30.4, 0.18, 0.22); for (const z of [gz0, gz1]) stl.box(0, EAVE - 0.08, z, 30.4, 0.2, 0.22); for (const x of [gx0, gx1]) stl.box(x, EAVE - 0.08, GZ, 0.22, 0.2, 18.4);
    for (const k of [1, 2]) for (const s of [-1, 1]) { const z = GZ + s * 9 * k / 3, y = lerp(RIDGE, EAVE, k / 3); stl.box(0, y - 0.05, z, 30.2, 0.1, 0.1); }
    for (const z of [gz0, gz1]) stl.box(0, KW, z, 30.2, 0.08, 0.12); for (const x of [gx0, gx1]) stl.box(x, KW, GZ, 0.12, 0.08, 18.2);
    for (const z of [gz0, gz1]) stl.box(0, 2.75, z, 3.2, 0.1, 0.2); for (const x of [gx0, gx1]) stl.box(x, 2.75, -30, 0.2, 0.1, 2.2);
    // the walkways' parapets outside (low travertine) and the service roads' bollards
    G('trav').box(0, 0, -43.2, 38.4, 0.9, 0.4).box(19.2, 0, -32, 0.4, 0.9, 22.4).box(-19.2, 0, -32, 0.4, 0.9, 22.4);
    sp.box(-19.4, -43.4, 19.4, -43.0, { y0: 0, h: 0.9, cover: 'low', mat: 'concrete' }); sp.box(19.0, -36, 19.4, -21, { y0: 0, h: 0.9, cover: 'low', mat: 'concrete' }); sp.box(-19.4, -36, -19.0, -21, { y0: 0, h: 0.9, cover: 'low', mat: 'concrete' });

    /* ---- 6. inside the greenhouse: benches (breakable low cover), the koi moat, the lift and the POD, the console, the catwalk */
    let bi = 0;
    for (let r = 0; r < 3; r++) for (const x of BENCHX) { if (r === 1 && Math.abs(x) < 8) continue; const z0 = BENCHZ[r][0], z1 = BENCHZ[r][1], id = bi++, tag = 'bench' + id;
      const user = benchProxy(art, id), s = sp.box(x - BENCH_HW, z0, x + BENCH_HW, z1, { y0: 0, h: 0.95, cover: 'low', mat: 'metal', breakable: 300, tag, user });
      art.benches.push({ x, z0, z1, s, tag, broken: false }); }
    // the koi moat: a stone kerb ring round the lift (low cover), water inside it; two footbridges (north, south)
    const MO = [-4.5, -34.5, 4.5, -25.5], LI = PLAN.podLift;
    const moat = (x0, z0, x1, z1) => B(x0, z0, x1, z1, { y0: -0.6, h: 1.1, cover: 'low', mat: 'concrete' });   // top 0.5: over a step, so nobody walks on the water
    moat(MO[0], MO[1], -0.8, LI[1]); moat(0.8, MO[1], MO[2], LI[1]); moat(MO[0], LI[3], -0.8, MO[3]); moat(0.8, LI[3], MO[2], MO[3]); moat(MO[0], LI[1], LI[0], LI[3]); moat(LI[2], LI[1], MO[2], LI[3]);
    { const k = G('trav'); k.col('#ffffff').rm(1, 0); const ring = (x0, z0, x1, z1) => { for (const [a0, a1] of [[x0, -0.8], [0.8, x1]]) k.box((a0 + a1) / 2, -0.05, z0 + 0.2, a1 - a0, 0.55, 0.4).box((a0 + a1) / 2, -0.05, z1 - 0.2, a1 - a0, 0.55, 0.4); k.box(x0 + 0.2, -0.05, (z0 + z1) / 2, 0.4, 0.55, z1 - z0 - 0.8).box(x1 - 0.2, -0.05, (z0 + z1) / 2, 0.4, 0.55, z1 - z0 - 0.8); };
      ring(MO[0], MO[1], MO[2], MO[3]); G('tileP').box(0, -0.62, GZ, 8.2, 0.05, 8.2); G('water').box(0, -0.6, GZ, 8.2, 0.42, 8.2); art.moat = MO; }
    F(-0.8, MO[1], 0.8, LI[1], 0.15, 'teak', 0.15); F(-0.8, LI[3], 0.8, MO[3], 0.15, 'teak', 0.15);
    // the lift platform (a steel deck, the four clamp housings) and the POD box (high cover); its roof is a floor, a ladder up its west side
    F(LI[0], LI[1], LI[2], LI[3], LIFT, 'liftD', LIFT + 0.6, '#3a3d42');
    B(-POD_S / 2, GZ - POD_S / 2, POD_S / 2, GZ + POD_S / 2, { y0: LIFT, h: POD_S, cover: 'high', mat: 'metal', tag: 'pod' });
    sp.floor(-POD_S / 2 + 0.05, GZ - POD_S / 2 + 0.05, POD_S / 2 - 0.05, GZ + POD_S / 2 - 0.05, LIFT + POD_S);
    sp.link(-2.05, GZ, LIFT, -0.75, GZ, LIFT + POD_S, { kind: 'ladder', both: true });
    { const g = G('steel'); g.col('#2a2c30').rm(0.5, 0.8); for (const z of [GZ - 0.32, GZ + 0.32]) g.box(-1.32, LIFT, z, 0.05, POD_S + 0.6, 0.05); for (let y = LIFT + 0.3; y < LIFT + POD_S; y += 0.3) g.box(-1.32, y, GZ, 0.05, 0.035, 0.64); }
    // the console (north of the moat): a pedestal with a screen
    B(-0.7, -37.2, 0.7, -36.4, { y0: 0, h: 1.1, cover: 'low', mat: 'metal' }, 'steel', '#1c1e22', [0.4, 0.7]);
    // the catwalk ring at 4.2 (grating; closed ledges = railings), hung from the rafters; two hatch ladders (east / west). Each foot stands
    // under the catwalk on the moat side and the ladder climbs outward through a hatch, so walking off it toward the POD never climbs it
    // again (HGun takes a ladder when the mover pushes along it at its foot)
    for (const [x0, z0, x1, z1] of [[HOLE[0], HOLE[1], HOLE[2], -34.2], [HOLE[0], -25.8, HOLE[2], HOLE[3]], [HOLE[0], -34.2, -4.2, -25.8], [4.2, -34.2, HOLE[2], -25.8]]) { sp.floor(x0, z0, x1, z1, CAT); G('grate').box((x0 + x1) / 2, CAT - 0.08, (z0 + z1) / 2, x1 - x0, 0.08, z1 - z0); }
    sp.link(5.0, GZ, 0, 5.85, GZ, CAT, { kind: 'ladder', both: true }); sp.link(-5.0, GZ, 0, -5.85, GZ, CAT, { kind: 'ladder', both: true });
    { const g = G('steel'); g.col('#3a3c42').rm(0.4, 0.85);
      for (const s of [-1, 1]) { for (const z of [GZ - 0.3, GZ + 0.3]) g.box(s * 5.45, 0, z, 0.05, CAT + 1.0, 0.05); for (let y = 0.3; y < CAT - 0.1; y += 0.3) g.box(s * 5.45, y, GZ, 0.05, 0.035, 0.6);
        // the hatch: a frame round the opening in the grating, its lid folded up against the outer rail
        g.col('#c8a040').rm(0.5, 0.6).box(s * 5.45, CAT - 0.02, GZ - 0.42, 0.9, 0.05, 0.05).box(s * 5.45, CAT - 0.02, GZ + 0.42, 0.9, 0.05, 0.05).box(s * 5.03, CAT - 0.02, GZ, 0.05, 0.05, 0.84).box(s * 5.87, CAT - 0.02, GZ, 0.05, 0.05, 0.84)
          .col('#3a3c42').rm(0.4, 0.85).box(s * 5.93, CAT, GZ, 0.04, 0.8, 0.8); }
      // railings: posts + two rails on the outer and inner edges, gaps at the ladder tops
      const rail = (x0, z0, x1, z1) => { const L = hyp(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.5)); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); g.box(x, CAT, z, 0.05, 1.05, 0.05); } g.tube([[x0, CAT + 1.05, z0], [x1, CAT + 1.05, z1]], 0.025, 4).tube([[x0, CAT + 0.55, z0], [x1, CAT + 0.55, z1]], 0.018, 4); };
      rail(-6, -36, 6, -36); rail(-6, -24, 6, -24); rail(-6, -36, -6, -24); rail(6, -36, 6, -24);
      rail(-4.2, -34.2, 4.2, -34.2); rail(-4.2, -25.8, 4.2, -25.8); rail(-4.2, -34.2, -4.2, -25.8); rail(4.2, -34.2, 4.2, -25.8);
      // hangers from the rafters, and the four corner posts that carry the charges
      for (const x of [-6, -3, 0, 3, 6]) for (const z of [-36, -34.2, -25.8, -24]) { if (Math.abs(x) < 4 && (z === -34.2 || z === -25.8)) continue; const yR = RIDGE - Math.abs(z - GZ) / 9 * (RIDGE - EAVE); g.box(x, CAT, z, 0.03, yR - CAT, 0.03); }
      for (const c of CHARGES) { g.col('#2a2c30').box(c[0], CAT, c[2], 0.22, 1.6, 0.22).col('#3a3c42'); } }

    /* ---- 7. the bake (the rest of the art is in dress()) */
    dress(T, K, q, G, P, art, sp);
    const MAT = {
      stone: pbrMat(T, K, 'travertine', { tile: 3, rough: 0.85, color: '#c9bba4' }, ownR), trav: pbrMat(T, K, 'travertine', { tile: 2.6, rough: 0.8, color: '#e8dcc6' }, ownR),
      dg: K.material('sand', { color: '#b8a888' }), soil: K.material('dirt', { color: '#5a4a3a' }), lawn: 'paint', bank: 'paint',
      water: waterMat(T, ownR), asph: K.material('asphalt', { color: '#4a4a4c' }), conc: K.material('concrete', { color: '#b4aea4' }),
      wood: K.mat.wood, steel: 'paint', locker: K.material('corrugated', { color: '#6a7a84' }),
      marble: pbrMat(T, K, 'marble', { tile: 2.2, rough: 0.18, color: '#2a2630', env: 1.3 }, ownR), teak: pbrMat(T, K, 'teak', { tile: 1.6, rough: 0.6, color: '#c8a080' }, ownR),
      stucco: K.material('stucco', { color: '#f4efe6' }), glassC: clubGlass(T, ownR), bar: K.mat.wood, leather: pbrMat(T, K, 'leather', { tile: 1.2, rough: 0.55, color: '#5a2a5e' }, ownR),
      travC: pbrMat(T, K, 'travertine', { tile: 1.5, rough: 0.6, color: '#d8ccb6' }, ownR), travF: pbrMat(T, K, 'travertine', { tile: 3.2, rough: 0.5, color: '#d8ccb6', env: 1.1 }, ownR),
      travS: pbrMat(T, K, 'travertine', { tile: 1.5, rough: 0.5, color: '#e0d4be' }, ownR), tileK: pbrMat(T, K, 'pooltile', { tile: 1.2, rough: 0.35, color: '#e8eae8' }, ownR),
      tileW: K.material('concrete', { color: '#e6e8e4', rough: 0.5 }), tileP: pbrMat(T, K, 'pooltile', { tile: 1.0, rough: 0.2, color: '#4a7a8a' }, ownR),
      ghFloor: K.material('concrete', { color: '#8a8a86', rough: 0.55 }), ghKick: K.material('concrete', { color: '#c8c2b4' }), liftD: 'paint', grate: grateMat(T, K, ownR),
      leaf: K.mat.leaf, add: addMat(T, K, ownR), emis: 'paint', terrain: 'paint',
    };
    // (geometries of one material key share one mesh)
    const statics = [];
    for (const k in geos) { if (!geos[k].i.length) continue; const mt = MAT[k] || 'paint', m = K.mesh(geos[k], mt); m.name = 'oc-' + k; m.userData.rlSkip = true;
      if (k === 'glassC' || k === 'add' || k === 'water' || k === 'terrain') { m.castShadow = false; } if (k === 'add') { m.receiveShadow = false; m.renderOrder = 8; } if (k === 'glassC') { m.receiveShadow = false; m.renderOrder = 5; }
      if (k === 'terrain' || k === 'bank') m.castShadow = false;
      scene.add(m); statics.push(m); own.push(m.geometry); art['mesh_' + k] = m; }
    art.statics = statics; art.MAT = MAT;
    ghPanes(T, K, scene, art, own, ownR, q); plants(T, K, scene, art, own, ownR, q);
    if (art.sign) { scene.add(art.sign); own.push(art.sign.geometry); }
    const scatter = K.scatter(scat, scene);
    if (q !== 'high') scatter.children.forEach(im => { const a = im.geometry.attributes.position.array; let r = 0; for (let i = 0; i < a.length; i += 3) r = Math.max(r, a[i] * a[i] + a[i + 2] * a[i + 2], a[i + 1] * a[i + 1] * 0.5); if (r < 1.7 * 1.7) im.castShadow = false; });
    sp.done();
    return { scene, sp, own, ownR, scatter, art };
  }

  /* ---- materials of our own */
  function waterMat(T, own) { const m = new T.MeshStandardMaterial({ color: new T.Color(0.006, 0.014, 0.02), roughness: 0.05, metalness: 0.4, envMapIntensity: 1.8 }); m.defines = { LK_AP: '' }; own.mat.push(m); return m; }
  function clubGlass(T, own) { const m = new T.MeshStandardMaterial({ color: new T.Color(0.05, 0.04, 0.035), roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.22, envMapIntensity: 2.0, depthWrite: false, side: T.DoubleSide }); m.defines = { LK_AP: '' }; own.mat.push(m); return m; }
  function grateMat(T, K, own) { const tx = K.ctex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#9aa0a6'; for (let i = 0; i < 8; i++) { c.fillRect(i * 8, 0, 2, h); c.fillRect(0, i * 8, w, 2); } }, { tile: 0.4 }); own.tex.push(tx); const ki = K._texs.indexOf(tx); if (ki >= 0) K._texs.splice(ki, 1);
    const m = new T.MeshStandardMaterial({ map: tx, alphaTest: 0.4, side: T.DoubleSide, roughness: 0.5, metalness: 0.8, color: new T.Color(0.35, 0.36, 0.38) }); m.defines = { LK_AP: '' }; own.mat.push(m);
    const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: tx, alphaTest: 0.4, side: T.DoubleSide }); m.userData.lkDepth = dm; own.mat.push(dm); return m; }

  /* ---- the greenhouse glass: one InstancedMesh of unit panes (walls) + the roof (two slopes of panes) + the gable ends.
     A pane's solid carries a proxy as `user` (HGun hides user.visible on break, and puts it back on restore). */
  function paneProxy(art, id) { return { isObject3D: true, _v: true, get visible() { return this._v; }, set visible(v) { this._v = !!v; paneShow(art, id, !!v); } }; }
  function benchProxy(art, id) { return { isObject3D: true, _v: true, get visible() { return this._v; }, set visible(v) { this._v = !!v; benchShow(art, id, !!v); } }; }
  const _pm = { M: null, Z: null, P: null, Q: null, S: null };
  function paneShow(art, id, on) { const im = art.paneIM; if (!im) return; const p = art.panes[id]; if (!p) return; im.setMatrixAt(id, on ? p.m : _pm.Z); im.instanceMatrix.needsUpdate = true;
    if (!on && !p.gone && M.active) { p.gone = true; glassRain(p); } if (on) p.gone = false; }
  function ghPanes(T, K, scene, art, own, ownR, q) {
    _pm.Z = new T.Matrix4().makeScale(0, 0, 0); const m4 = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3();
    const gm = new T.MeshStandardMaterial({ color: new T.Color(0.55, 0.66, 0.62), roughness: 0.03, metalness: 0.05, transparent: true, opacity: 0.16, envMapIntensity: 2.4, depthWrite: false, side: T.DoubleSide,
      emissive: new T.Color(0.06, 0.012, 0.09) }); gm.defines = { LK_AP: '' }; ownR.mat.push(gm); art.glassMat = gm;
    const box = new T.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0); own.push(box);
    const im = new T.InstancedMesh(box, gm, art.panes.length); im.name = 'oc-panes'; im.castShadow = false; im.receiveShadow = false; im.renderOrder = 6; im.userData.rlSkip = true; im.frustumCulled = false;
    art.panes.forEach((p, i) => { P.set((p.x0 + p.x1) / 2, p.y0, (p.z0 + p.z1) / 2); S.set(Math.max(0.02, p.x1 - p.x0 - 0.06), p.h - 0.04, Math.max(0.02, p.z1 - p.z0 - 0.06)); m4.compose(P, Q, S); p.m = m4.clone(); im.setMatrixAt(i, p.m); });
    im.instanceMatrix.needsUpdate = true; scene.add(im); art.paneIM = im;
    // the roof: panes 3 m (x) by 3 m (along the slope); the hole section (x -6..6) is its own mesh (it blows), four rappel panes hide when they come through
    const g = K.geo(), gh = K.geo(), slope = Math.atan2(RIDGE - EAVE, 9), sl = 9 / Math.cos(slope);
    const roofPane = (G2, x0, x1, side, k0, k1) => { const z0 = GZ + side * 9 * (1 - k0), z1 = GZ + side * 9 * (1 - k1), y0 = lerp(EAVE, RIDGE, k0), y1 = lerp(EAVE, RIDGE, k1);
      if (side > 0) G2.quad2([x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1], [0, 0, 1, 1]); else G2.quad2([x1, y0, z0], [x0, y0, z0], [x0, y1, z1], [x1, y1, z1], [0, 0, 1, 1]); };
    art.roofHole = []; art.rappelPanes = [];
    for (let x = -15; x < 15 - 0.01; x += 3) for (const side of [-1, 1]) for (let k = 0; k < 3; k++) { const inHole = x >= -6 && x + 3 <= 6 && k >= 1, rap = (x === 6 || x === -9) && k === 2;
      if (rap) { const gr = K.geo(); roofPane(gr, x, x + 3, side, k / 3, (k + 1) / 3); const m = K.mesh(gr, gm); m.castShadow = false; m.receiveShadow = false; m.renderOrder = 6; m.userData.rlSkip = true; scene.add(m); own.push(m.geometry); art.rappelPanes.push({ mesh: m, x: x + 1.5, z: GZ + side * 1.5, y: lerp(EAVE, RIDGE, 5 / 6) }); }
      else roofPane(inHole ? gh : g, x, x + 3, side, k / 3, (k + 1) / 3); }
    void sl; g.col('#ffffff'); const rm = K.mesh(g, gm); rm.castShadow = false; rm.receiveShadow = false; rm.renderOrder = 6; rm.name = 'oc-roof'; rm.userData.rlSkip = true; scene.add(rm); own.push(rm.geometry); art.roof = rm;
    const hm = K.mesh(gh, gm); hm.castShadow = false; hm.receiveShadow = false; hm.renderOrder = 6; hm.name = 'oc-roofHole'; hm.userData.rlSkip = true; scene.add(hm); own.push(hm.geometry); art.roofHoleMesh = hm;
    // the gable triangles (x = +-15) and the hole section's steel (it goes with the panes)
    const ga = K.geo(); for (const x of [-15, 15]) { ga.quad2([x, EAVE, -39], [x, EAVE, -21], [x, RIDGE, -30], [x, RIDGE, -30], [0, 0, 1, 1]); }
    const gam = K.mesh(ga, gm); gam.castShadow = false; gam.receiveShadow = false; gam.renderOrder = 6; gam.userData.rlSkip = true; scene.add(gam); own.push(gam.geometry);
  }

  /* ================================================================ the dressing: the hill under and around the club, the light (emissive
     fixtures + additive pools and wall scallops; no lights), the club's rooms, the greenhouse's benches, lamps and orchids, the gardens */
  const ridgeY = x => 300 + 95 * Math.exp(-Math.pow((x + 100) / 500, 2)) + 40 * Math.sin(x * 0.0021 + 1.3) + 28 * Math.sin(x * 0.0057) - 90 * sstep(2600, 4200, Math.abs(x));
  const ridgeZ = x => -2760 - 110 * Math.exp(-Math.pow((x + 100) / 600, 2)) + 90 * Math.sin(x * 0.0013 + 0.4) + 240 * sstep(1500, 4000, Math.abs(x));
  const KROWS = [[-520, 0.55], [0, 1], [190, 0.74], [470, 0.34], [760, 0]];
  // the kit's ridge (no jitter), arena-local
  function kitY(x, z) { const mx = x + OX, mz = z + OZ, d = mz - ridgeZ(mx), yc = ridgeY(mx); let f = 0.55;
    if (d >= 760) f = 0; else if (d > -520) for (let i = 0; i < 4; i++) { const a = KROWS[i], b = KROWS[i + 1]; if (d >= a[0] && d <= b[0]) { f = lerp(a[1], b[1], (d - a[0]) / (b[0] - a[0])); break; } }
    return yc * f - BASE; }
  // the ground profile inside the arena (just under its floors), then the spur: rising north to the crest, falling south to the canyon
  function profY(x, z) {
    if (z >= 78) { let y = -16.45; if (x < 22) y -= (22 - x) * 0.3; if (z > 92) y -= (z - 92) * 1.1; return y; }
    if (z >= 66) return lerp(-13.45, -16.45, (z - 66) / 12); if (z >= 54) return -13.45; if (z >= 47) return lerp(-9.45, -13.45, (z - 47) / 7);
    if (z >= 34) return -9.45; if (z >= 27) return lerp(-4.95, -9.45, (z - 27) / 7); if (z >= -21) return -4.95; return -0.55; }
  function groundY(x, z) {
    const cx = clamp(x, -60, 46), cz = clamp(z, -48, 96), dx = Math.abs(x - cx), dz = z - cz; let y = profY(cx, cz);
    if (dz < 0) y = lerp(y, 27, sstep(0, 246, -dz)); else if (dz > 0) y -= dz * 0.62;
    y -= dx * 0.5 + dx * dx * 0.0042;
    const far = dx + Math.abs(dz); if (far > 0) y += Math.min(1, far / 40) * (2.6 * Math.sin(x * 0.051 + z * 0.032) + 1.4 * Math.sin(x * 0.13 - z * 0.11) + 0.7 * Math.sin(x * 0.31 + z * 0.27));
    const r = hyp(x, z); return lerp(y, kitY(x, z) - 8, sstep(330, 540, r)); }

  function terrain(G) {
    const g = G('terrain'), xs = [], zs = [];
    const axis = (lo, hi, out0, out1, arr) => { for (let v = lo; v <= hi + 0.01; v += 2) arr.push(v); let v = lo, s = 3; while (v > out0) { v -= s; s = Math.min(64, s * 1.22); arr.unshift(v); } v = hi; s = 3; while (v < out1) { v += s; s = Math.min(64, s * 1.22); arr.push(v); } };
    axis(-60, 46, -660, 660, xs); axis(-48, 96, -680, 700, zs);
    zs.push(-21.03, -20.97); zs.sort((a, b) => a - b);
    const nx = xs.length, nz = zs.length, i0 = g.nv(), C = { o: lin3('#3c4024'), b: lin3('#4e4230'), gr: lin3('#4a5040'), rk: lin3('#5c574c'), gd: lin3('#2c4422') };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = xs[i], z = zs[j], y = groundY(x, z), e = 0.6;
      const hx = groundY(x + e, z) - groundY(x - e, z), hz = groundY(x, z + e) - groundY(x, z - e); let n0 = -hx, n1 = 2 * e, n2 = -hz; const l = hyp(n0, n1, n2); n0 /= l; n1 /= l; n2 /= l;
      const inA = x > -60 && x < 46 && z > -48 && z < 96, v = hash(Math.round(x / 7), Math.round(z / 7), 3), w = hash(Math.round(x / 23), Math.round(z / 23), 5);
      let c = v < 0.4 ? C.o : v < 0.7 ? C.b : C.gr; if (n1 < 0.72) c = mix3(c, C.rk, clamp((0.82 - n1) * 3, 0, 1)); if (inA) c = C.gd; c = mul3(c, 0.75 + w * 0.5);
      g._c = c; g.v(x, y, z, n0, n1, n2, x, z); }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = i0 + j * nx + i, b = a + 1, c = a + nx + 1, d = a + nx; g.i.push(a, d, c, a, c, b); }
  }
  let _T = null; const lin3 = h => { const c = new _T.Color(h).convertSRGBToLinear(); return [c.r, c.g, c.b]; };
  const mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

  // additive light: a pool on a floor (facing up) or a scallop on a wall (nx, nz = the wall's outward normal); col linear rgb * k
  function pool(G, x, y, z, r, col, k) { const g = G('add'); g._c = mul3(col, k); g.quad([x - r, y + 0.02, z + r], [x + r, y + 0.02, z + r], [x + r, y + 0.02, z - r], [x - r, y + 0.02, z - r], [0, 0, 0.5, 1]); }
  function scallop(G, x, y, z, nx, nz, w, h, col, k) { const g = G('add'), ox = nx * 0.03, oz = nz * 0.03, tx = -nz * w / 2, tz = nx * w / 2; g._c = mul3(col, k);
    g.quad([x + ox - tx, y, z + oz - tz], [x + ox + tx, y, z + oz + tz], [x + ox + tx, y + h, z + oz + tz], [x + ox - tx, y + h, z + oz - tz], [0.5, 0, 1, 1]); }
  // an emissive fixture (paint, always on): colour * e
  const emis = (G, col, e) => G('emis').col(col).rm(0.5, 0, e, 0);

  function dress(T, K, q, G, P, art, sp) {
    const PURPLE = lin3('#b04cff'), WARM = lin3('#ffb468'), MAG = lin3('#ff3cd8'), AMBER = lin3('#ffcc80'), COOL = lin3('#a8c8ff'), hi = q === 'high', lo = q === 'low';
    terrain(G);
    /* ---- the plinth outside: purple uplight scallops on the travertine, step lights, the sign */
    for (let x = -24.5; x <= 24.6; x += 3) { if (x > -24.5 && x < -4) continue; scallop(G, x, SVC, 14.22, 0, 1, 2.4, 4.2, PURPLE, 0.55); }
    for (let x = -22.5; x <= -5; x += 3.5) scallop(G, x, SVC, 14.22, 0, 1, 1.6, 2.2, WARM, 0.25);
    for (const z of [-10.5, -7.5, 4.5, 7.5, 10.5, 12.8]) scallop(G, -26.22, SVC, z, -1, 0, 2.4, 4.2, PURPLE, 0.55);
    for (let z = -11; z <= 13; z += 3) scallop(G, 26.22, SVC, z, 1, 0, 2.4, 4.2, PURPLE, 0.4);
    // the terraces' retaining walls and the reflecting pool: warm scallops and pools
    for (let x = -28; x < 36; x += 4) { if (x > -11 && x < -5) continue; scallop(G, x, -13, 54.42, 0, 1, 2.2, 1.0, WARM, 0.45); }
    for (let x = -28; x < 26; x += 4) scallop(G, x, -9, 34.42, 0, 1, 2.2, 1.0, WARM, 0.45);
    for (let x = -2; x <= 28; x += 3) { pool(G, x, -9, 37.2, 1.1, WARM, 0.12); pool(G, x, -9, 44.8, 1.1, WARM, 0.12); }
    // step lights along the stairs and the path (small emissive blocks in the cheek walls)
    const stepL = (x0, z0, x1, z1, yA, yB) => { const n = Math.max(2, Math.round(hyp(x1 - x0, z1 - z0) / 1.6)); for (let i = 0; i <= n; i++) { const k = i / n, x = lerp(x0, x1, k), z = lerp(z0, z1, k), y = lerp(yA, yB, k); emis(G, '#ffd8a0', 3).box(x, y + 0.12, z, 0.12, 0.06, 0.18); pool(G, x, y, z, 0.6, WARM, 0.1); } };
    stepL(29.8, 66, 29.8, 78, -13, -16); stepL(34.2, 66, 34.2, 78, -13, -16); stepL(-10.2, 47, -10.2, 54, -9, -13); stepL(-5.8, 47, -5.8, 54, -9, -13); stepL(25.8, 27, 25.8, 34, -4.5, -9); stepL(30.2, 27, 30.2, 34, -4.5, -9);
    stepL(-24.2, 18, -24.2, 26, 0, SVC); stepL(-19.8, 18, -19.8, 26, 0, SVC);
    for (let x = -24; x <= 40; x += 6) { emis(G, '#ffe0b0', 2.4).cyl(x, -13, 60, 0.07, 0.07, 0.55, 6); pool(G, x, -13, 60, 1.4, WARM, 0.16); }
    for (let x = -26; x <= 34; x += 6) { emis(G, '#ffe0b0', 2.4).cyl(x, -9, 35.4, 0.07, 0.07, 0.55, 6); }
    for (let x = -44; x <= 30; x += 6) { emis(G, '#ffe0b0', 2.4).cyl(x, SVC, 26.4, 0.07, 0.07, 0.55, 6); pool(G, x, SVC, 25.6, 1.4, WARM, 0.14); }
    for (const [x, z] of [[-30, -14], [-44, -14], [-30, 12], [-44, 12], [-50, -5.5], [-56, 5.5]]) { emis(G, '#ffe0b0', 2.4).cyl(x, SVC, z, 0.08, 0.08, 0.9, 6); pool(G, x, SVC, z, 2.2, WARM, 0.16); }
    // the service yard: a caged lamp over the door, a cooler, the van
    emis(G, '#fff4e0', 3).box(19, SVC + 2.9, 14.35, 0.5, 0.12, 0.2); pool(G, 19, SVC, 15.6, 2.6, AMBER, 0.28); scallop(G, 19, SVC + 2.2, 14.23, 0, 1, 3.2, 1.9, AMBER, 0.2);
    // the sign by the front doors, the club's name
    try { const sg = K.sign('orchid', 3.0, 1.0, { lit: 1.4, always: true }); sg.position.set(-26.25, SVC + 3.1, 6.0); sg.rotation.y = -PI / 2; art.sign = sg; } catch (e) {}

    /* ---- the upper box: its roof slab (a big cantilever over the balcony), the fascia, vertical fins, the warm glass */
    G('stucco').col('#ffffff').box(0, MAIN_CEIL, 3, 52.6, 0.5, 30.6);
    G('bronze').col('#5a4632').rm(0.4, 0.8).box(0, MAIN_CEIL - 0.05, 18.25, 52.8, 0.6, 0.12).box(-26.35, MAIN_CEIL - 0.05, 3, 0.12, 0.6, 30.8).box(26.35, MAIN_CEIL - 0.05, 3, 0.12, 0.6, 30.8).box(0, MAIN_CEIL - 0.05, -12.25, 52.8, 0.6, 0.12);
    for (let x = -25.4; x < 18; x += 1.2) G('bronze').box(x, 0.05, 10.35, 0.08, MAIN_CEIL - 0.05, 0.45);
    for (let z = -11.4; z < 10; z += 1.2) G('bronze').box(-26.4, 0.05, z, 0.45, MAIN_CEIL - 0.05, 0.08);
    // the canopy's downlights over the balcony and the warm glow pools on the deck; glass balustrade on the deck edge
    for (let x = -24; x <= 16; x += 4) for (const z of [12.5, 16]) { emis(G, '#fff0d8', 4).cyl(x, MAIN_CEIL - 0.02, z, 0.09, 0.09, 0.02, 8, { caps: 'b' }); pool(G, x, 0, z, 1.7, WARM, 0.2); }
    G('glassC').box(-4, 0, 18.0, 44, 1.1, 0.04).box(-26.0, 0, 14, 0.04, 1.1, 8);
    /* ---- inside the main room: the ceiling (coves of warm light), the dance floor, the DJ booth, the bar and its bottles, lounges, art */
    G('ceil').col('#2a2228').rm(0.9, 0).box(-4, MAIN_CEIL - 0.06, -1, 44, 0.06, 22);
    for (const z of [-10.8, 8.8]) emis(G, '#ffcf96', 2.2).box(-4, MAIN_CEIL - 0.12, z, 43, 0.05, 0.12);
    for (const x of [-24.8, 16.8]) emis(G, '#ffcf96', 2.2).box(x, MAIN_CEIL - 0.12, -1, 0.12, 0.05, 21);
    // the dance floor: LED tiles (a static pattern of purple / magenta / blue under frosted glass; the beams move in the systems)
    { const g = G('emis'); for (let i = 0; i < 14; i++) for (let k = 0; k < 10; k++) { const v = hash(i, k, 9), c = v < 0.35 ? '#8a3cff' : v < 0.6 ? '#ff3cb4' : v < 0.8 ? '#3c6cff' : '#200a30'; g.col(c).rm(0.15, 0, v < 0.8 ? 0.38 + hash(k, i, 2) * 0.55 : 0.1, 0).box(-5.5 + i, 0.005, -7.5 + k, 0.94, 0.012, 0.94); } }
    for (let i = 0; i < 6; i++) pool(G, -5 + i * 2.4, MAIN_CEIL - 4.55, -3, 2.4, PURPLE, 0.18);
    // the DJ booth: the decks, two speaker stacks, a light wall behind
    G('steel').col('#101014').rm(0.5, 0.3).box(14.6, 0.45, -2.6, 1.2, 2.4, 1.0).box(14.6, 0.45, 2.6, 1.2, 2.4, 1.0).box(13.0, 1.45, 0, 0.9, 0.08, 3.0);
    emis(G, '#40e0ff', 3).box(13.0, 1.53, -0.6, 0.5, 0.01, 0.5).box(13.0, 1.53, 0.6, 0.5, 0.01, 0.5);
    { const g = G('emis'); for (let k = 0; k < 8; k++) for (let j = 0; j < 4; j++) g.col(['#b04cff', '#ff3cb4', '#ffe8d0', '#3c6cff'][(k + j) % 4]).rm(0.3, 0, 1.1 + hash(k, j, 5) * 0.6, 0).box(15.9, 0.9 + j * 0.85, -3.5 + k, 0.06, 0.7, 0.85); }
    // the bar: an onyx top lit from inside, the back bar's shelves of bottles in amber light
    emis(G, '#ffcf8a', 1.6).box(-11, 1.08, 7.15, 18, 0.04, 1.1); G('bar').col('#ffffff').box(-11, 0, 7.15, 18.1, 0.12, 1.2);
    { const g = G('emis'); for (let s2 = 0; s2 < 3; s2++) { g.col('#ffb050').rm(0.3, 0, 2.2, 0).box(-11, 1.15 + s2 * 0.5, 9.15, 17.6, 0.03, 0.4); for (let x = -19.6; x < -2.3; x += 0.16) { const v = hash(Math.round(x * 10), s2, 4), c = v < 0.3 ? '#3a6a2a' : v < 0.55 ? '#6a2a1a' : v < 0.8 ? '#c8a050' : '#d8d8e0'; g.col(c).rm(0.15, 0, 0.5 + v, 0).cyl(x, 1.18 + s2 * 0.5, 9.3, 0.04, 0.035, 0.3, 5); } } }
    for (let x = -19; x <= -3; x += 2.6) { emis(G, '#ffd090', 3).sph(x, 2.6, 7.15, 0.16, 0.2, 0.16, 8, 4); G('steel').col('#c8a868').rm(0.3, 1).cyl(x, 2.75, 7.15, 0.01, 0.01, MAIN_CEIL - 2.8, 3); pool(G, x, 1.1, 7.15, 0.9, WARM, 0.25); }
    // lounges: low tables, standing lamps
    for (const [x, z] of [[-22, -7.5], [-22, 0.5], [-19, -8.5], [-19, 1.5]]) { G('bronze').col('#2a2420').box(x, 0, z, 1.2, 0.4, 0.8); emis(G, '#ffd8a8', 2.4).cyl(x - 0.9, 1.4, z + 0.8, 0.16, 0.12, 0.3, 8); pool(G, x, 0, z, 1.8, WARM, 0.22); }
    // the gallery's north glass: a row of orchid screens (the Director's movie posters as lit panels)
    { const g = G('emis'); for (let i = 0; i < 4; i++) { g.col(['#ff3cb4', '#8a3cff', '#ffcf96', '#3c6cff'][i]).rm(0.3, 0, 0.9, 0).box(-21 + i * 5, 1.2, -11.7, 3.2, 1.8, 0.04); } }
    // the lobby: a reception desk, a column of orchids, uplights
    B0(sp, -21, 7.5, -17, 8.5, SVC, 1.1, G, 'travC'); emis(G, '#ffd8a8', 1.2).box(-19, SVC + 1.1, 8, 4.1, 0.03, 1.05);
    for (const [x, z] of [[-24, -10], [-24, 12], [-4, -10], [-4, 12]]) { scallop(G, x < -10 ? -25.75 : -2.25, SVC, z, x < -10 ? 1 : -1, 0, 2, 4, WARM, 0.3); }
    G('ceil').col('#efe6d8').box(-14, -0.42, 1, 24, 0.06, 26); for (let x = -23; x <= -5; x += 3) for (let z = -9; z <= 11; z += 4) { emis(G, '#fff0d8', 3).cyl(x, -0.44, z, 0.08, 0.08, 0.02, 6, { caps: 'b' }); pool(G, x, SVC, z, 1.3, WARM, 0.12); }
    // the service wing: strip lights, the kitchen's hood and shelves, the lockers' bench
    for (const [x0, x1, z] of [[5, 25, 0], [5, 15, 5], [5, 15, 11], [17, 25, 8]]) { emis(G, '#f0f6ff', 2.6).box((x0 + x1) / 2, -0.47, z, x1 - x0, 0.05, 0.14); for (let x = x0 + 1; x < x1; x += 3) pool(G, x, SVC, z, 2.1, COOL, 0.2); }
    // the kitchen's and the corridor's walls catch the strips (cool scallops), the pass under a warm heat lamp
    for (let x = 5.5; x < 16; x += 2.5) { scallop(G, x, SVC, 13.95, 0, -1, 2.2, 4.0, COOL, 0.26); scallop(G, x, SVC, 2.05, 0, 1, 2.2, 4.0, COOL, 0.16); }
    for (let z = 3.5; z < 14; z += 2.6) scallop(G, 4.05, SVC, z, 1, 0, 2.2, 4.0, COOL, 0.24);
    for (let x = 17.5; x < 26; x += 2.6) scallop(G, x, SVC, 13.95, 0, -1, 2.2, 4.0, COOL, 0.12);
    // the back stair (x 21..25, up north from the corridor at z -2 to the back of house at z -10): caged wall lamps on both cheeks with their
    // washes, a ceiling lamp over the top and its pool, a green exit sign over the door into the main room (x 18, z -7) and the party's spill
    { const stY = z => -(z + 10) * 0.5625, GREEN = lin3('#3dff8a'), MH0 = 4.6; // MH0: the main floor's ceiling (the build's MH)
      for (const z of [-2.9, -5.3]) { const y = stY(z), ly = Math.min(y + 1.9, -0.75);
        for (const [x, nx] of [[21, 1], [25, -1]]) { emis(G, '#ffd9a8', 3.2).box(x + nx * 0.07, ly, z, 0.12, 0.2, 0.36); G('steel').col('#2a2a2a').box(x + nx * 0.14, ly - 0.02, z, 0.03, 0.26, 0.44);
          scallop(G, x, y - 0.3, z, nx, 0, 2.6, -0.35 - y + 0.3, WARM, 0.5); } }
      pool(G, 23, SVC, -1.2, 1.6, WARM, 0.22);
      for (const z of [-3.3, -5.7]) { const g = G('add'), r = 1.7, yA = stY(z + r) + 0.19, yB = stY(z - r) + 0.19; g._c = mul3(WARM, 0.2); g.quad([23 - r, yA, z + r], [23 + r, yA, z + r], [23 + r, yB, z - r], [23 - r, yB, z - r], [0, 0, 0.5, 1]); } // pools on the flight (on its nosing line)
      emis(G, '#fff0d8', 3).cyl(23, MH0 - 0.06, -9.2, 0.22, 0.22, 0.04, 8, { caps: 'b' }); pool(G, 23, 0, -10.9, 1.7, WARM, 0.3); pool(G, 21.2, 0, -7.6, 1.6, WARM, 0.16);
      scallop(G, 25.78, 0, -9.5, -1, 0, 3, 3.2, WARM, 0.3); scallop(G, 18.17, 0, -9.6, 1, 0, 2.6, 3.0, WARM, 0.22);
      emis(G, '#ffd9a8', 3.2).box(23, 2.3, -11.76, 0.36, 0.2, 0.14); G('steel').col('#2a2a2a').box(23, 2.28, -11.83, 0.44, 0.26, 0.03); scallop(G, 23, 0, -11.83, 0, 1, 3.6, 3.4, WARM, 0.42); // the head of the stair (the wall's face is z -11.85)
      emis(G, '#19e36a', 2.8).box(18.19, 2.92, -7, 0.04, 0.3, 0.74); emis(G, '#f2fff6', 2.2).box(18.22, 2.92, -7.12, 0.02, 0.1, 0.3).box(18.22, 2.92, -6.86, 0.02, 0.18, 0.06);
      scallop(G, 18.17, 2.55, -7, 1, 0, 1.4, 0.9, GREEN, 0.3); pool(G, 18.9, 0, -7, 1.2, MAG, 0.2); scallop(G, 18.17, 0, -7, 1, 0, 2.4, 2.7, MAG, 0.12); }
    for (const x of [7.5, 10, 12.5]) for (const z of [6.6, 10.2]) { emis(G, '#ffb060', 3).cyl(x, SVC + 2.1, z, 0.12, 0.05, 0.16, 8); G('steel').col('#2a2a2a').cyl(x, SVC + 2.26, z, 0.006, 0.006, 1.9, 3); pool(G, x, SVC + 0.93, z, 0.75, WARM, 0.32); }
    G('steel').col('#9aa0a6').rm(0.3, 0.95).box(4.7, -1.6, 8, 1.2, 0.9, 10).box(10, 1.2 - 4.5 + 2.2, 13.4, 10, 0.05, 0.6);
    for (let x = 5.5; x < 15.5; x += 0.7) G('steel').col(['#c84a2a', '#d8d8d8', '#2a2a2a'][Math.floor(hash(Math.round(x * 10), 1, 7) * 3)]).cyl(x, SVC + 0.92, 13.4, 0.16, 0.16, 0.22, 8);
    // the wine wall: racks behind the glass (a lit canvas), the wine room's ceiling glow
    art.wine = [4.2, -2.3, 19.8, SVC + 0.1, 3.9];
    /* ---- the sunken courtyard: a gravel bed, black bamboo, two pools reflecting the bridge's underlights */
    for (let x = -14; x <= 14; x += 2.8) for (const z of [-20.4, -12.6]) if (Math.abs(x) > 2.5) { G('leafs').col('#1e2a14').rm(0.9, 0).cyl(x, SVC, z, 0.05, 0.04, 3.6 + hash(Math.round(x), Math.round(z), 1) * 1.2, 5); }
    for (const z of [-20, -13]) emis(G, '#ffcf96', 2).box(0, -0.52, z, 2.9, 0.04, 0.06);
    pool(G, 0, SVC, -16.5, 3.4, WARM, 0.15);

    /* ---- the greenhouse inside: the UV grow bars over the benches, the misters, sprinkler heads, the console, the clamp housings */
    for (const b of art.benches) { const zc = (b.z0 + b.z1) / 2, L = b.z1 - b.z0;
      for (const sx of [-0.35, 0.35]) { emis(G, '#ff52e8', 3.6).box(b.x + sx, 2.45, zc, 0.07, 0.035, L - 0.4); G('steel').col('#1c1c20').box(b.x + sx, 2.48, zc, 0.12, 0.05, L - 0.3); }
      G('steel').col('#3a3c42').rm(0.4, 0.85).cyl(b.x, 2.5, b.z0 + 0.3, 0.008, 0.008, EAVE - 2.5, 3).cyl(b.x, 2.5, b.z1 - 0.3, 0.008, 0.008, EAVE - 2.5, 3);
      pool(G, b.x, 0.92, zc, 1.6, MAG, 0.22); pool(G, b.x, 0.92, zc - L * 0.3, 1.2, MAG, 0.14); pool(G, b.x, 0.92, zc + L * 0.3, 1.2, MAG, 0.14);
      // the mister pipe along the bench and its nozzles
      G('steel').col('#c8ccd0').rm(0.3, 0.9).tube([[b.x, 2.1, b.z0 + 0.1], [b.x, 2.1, b.z1 - 0.1]], 0.012, 4); }
    for (const x of [-10.2, 10.2, 0]) for (const z of [-36.5, -23.5]) pool(G, x, 0, z, 2.6, MAG, 0.1);
    for (let x = -13; x <= 13; x += 2.6) { pool(G, x, 0, -38.2, 1.0, MAG, 0.08); pool(G, x, 0, -21.8, 1.0, MAG, 0.08); }
    // the kick wall: purple uplight inside, the glass glows from outside
    for (let x = -13.5; x <= 13.5; x += 3) { scallop(G, x, 0, -38.83, 0, 1, 2.6, 6.5, PURPLE, 0.16); scallop(G, x, 0, -21.17, 0, -1, 2.6, 6.5, PURPLE, 0.16); }
    for (const x of [-15.2, 15.2]) for (let z = -37.5; z <= -22.5; z += 3) scallop(G, x, 0, z, x < 0 ? -1 : 1, 0, 2.6, 2.2, PURPLE, 0.3);
    for (let x = -13.5; x <= 13.5; x += 3) { scallop(G, x, 0, -39.17, 0, -1, 2.6, 2.4, PURPLE, 0.3); scallop(G, x, SVC, -20.6, 0, 1, 2.6, 4.4, PURPLE, 0.45); }
    // sprinkler heads on the truss (the water comes on with the alarm), the red beacons
    for (const s of SPRINK) G('steel').col('#c8a040').rm(0.3, 0.9).cyl(s[0], s[1] - 0.08, s[2], 0.04, 0.02, 0.1, 6).col('#8a9096').cyl(s[0], s[1], s[2], 0.012, 0.012, RIDGE - s[1] - 0.6, 3);
    art.beacons = [[-14.6, 5.6, -38.6], [14.6, 5.6, -38.6], [-14.6, 5.6, -21.4], [14.6, 5.6, -21.4], [0, 3.0, -38.8], [0, 3.0, -21.2]];
    // the console: a slanted screen and its glow
    emis(G, '#50e8ff', 1.8).push().tr(0, 1.12, -36.8).rx(-0.6).box(0, 0, 0, 1.1, 0.02, 0.55).pop(); pool(G, 0, 0, -36.2, 1.2, COOL, 0.16);
    // the moat's underwater lights, warm downlight over the POD
    for (const [x, z] of [[-3.6, -33.6], [3.6, -33.6], [-3.6, -26.4], [3.6, -26.4], [0, -34], [0, -26]]) pool(G, x, -0.2, z, 1.6, lin3('#3cd8ff'), 0.22);
    pool(G, 0, LIFT + POD_S + 0.01, GZ, 1.8, WARM, 0.25); pool(G, 0, LIFT, GZ, 3.6, WARM, 0.12);
    // the gable ends: steel signs; the walkways' bollards
    for (let x = -18; x <= 18; x += 6) { emis(G, '#ffe0b0', 2.2).cyl(x, 0, -42.6, 0.07, 0.07, 0.6, 6); pool(G, x, 0, -41.5, 1.6, WARM, 0.12); }
    for (const x of [-17, 17]) { emis(G, '#ffe0b0', 2.2).cyl(x, 0, -26, 0.07, 0.07, 0.6, 6); pool(G, x, 0, -26, 1.6, WARM, 0.12); }
    // the service roads: a gate, a work light
    for (const x of [31.6, -31.6]) { G('steel').col('#2a2c30').box(x, 0, -41, 0.2, 2.4, 10); emis(G, '#fff4e0', 3).box(x * 0.82, 3.0, -44.0, 0.6, 0.12, 0.3); pool(G, x * 0.82, 0, -42, 3.2, AMBER, 0.2); }

    /* ---- the gardens: agaves, bushes, palms, jacarandas, hedges (instanced: HLAKit.scatter and own meshes) */
    art.agaves = []; for (const b of art.beds) { const n = Math.round((b[2] - b[0]) * (b[3] - b[1]) / 5.5); for (let i = 0; i < n; i++) art.agaves.push([lerp(b[0] + 0.8, b[2] - 0.8, hash(i, Math.round(b[0]), 1)), b[4], lerp(b[1] + 0.8, b[3] - 0.8, hash(i, Math.round(b[1]), 2)), hash(i, 3, 3) * TAU, 0.8 + hash(i, 4, 4) * 0.6]); }
    for (const a of art.agaves) { if (hash(Math.round(a[0] * 3), Math.round(a[2] * 3), 8) < 0.5) scallop(G, a[0], a[1], a[2] + 0.5, 0, 1, 1.6, 1.6, WARM, 0.18); }
    for (let i = 0; i < 26; i++) art.agaves.push([lerp(-24, 34, hash(i, 1, 21)), -4.5, 21.5 + hash(i, 2, 21) * 4.5, hash(i, 3, 21) * TAU, 0.6 + hash(i, 4, 21) * 0.5]);
    const palms = [[-46, -15], [-46, 13], [-28, 16], [-30, -15], [36, 24], [41, 60], [-28, 64], [-28, 36], [38, 40], [-52, 8]];
    for (const [x, z, i] of palms.map((p, i) => [p[0], p[1], i])) { const y = groundY(x, z) + 0.45; P('palm', x, y, z, hash(i, 1, 1) * TAU, { h: 17 + hash(i, 2, 2) * 8, lod: lo ? 1 : 0, seed: 1 + (i % 3) }); scallop(G, x, y, z + 0.35, 0, 1, 0.9, 5, WARM, 0.35); }
    for (const [x, z] of [[-40, 30], [24, 74], [-20, 72], [40, -20]]) P('jacaranda', x, groundY(x, z) + 0.4, z, hash(Math.round(x), 1, 3) * TAU, { h: 7, lod: lo ? 1 : 0 });
    for (const [x, z, len, h] of [[-30, 26.5, 16, 1.4], [36, 46.5, 10, 1.2], [-30, 46.6, 18, 1.2], [2, 65.6, 30, 1.0]]) P('hedge', x + len / 2, groundY(x, z) + 0.45, z, PI / 2, { len, h, color: '#2c3e22' });
    // the hillside: chaparral bushes, rocks (own instanced meshes; fewer on low)
    art.bushes = []; const nb = hi ? 460 : lo ? 140 : 280;
    for (let i = 0; i < nb * 3 && art.bushes.length < nb; i++) { const a = hash(i, 7, 11) * TAU, d = 30 + Math.pow(hash(i, 8, 12), 0.7) * 260, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (x > -64 && x < 50 && z > -52 && z < 100) continue; art.bushes.push([x, groundY(x, z), z, hash(i, 9, 13) * TAU, 0.7 + hash(i, 10, 14) * 1.3]); }
  }
  const MAIN_CEIL = 4.6;
  // a box with art only for floors-of-things that also need a solid (reception desks...)
  function B0(sp, x0, z0, x1, z1, y0, h, G, key) { sp.box(x0, z0, x1, z1, { y0, h, cover: 'low', mat: 'wood' }); G(key).col('#ffffff').box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, h, z1 - z0); }

  /* ================================================================ plants and fish: agaves, chaparral, the orchids on the benches, the koi
     (own InstancedMeshes on the kit's paint / leaf materials; per-instance colours) */
  function agaveGeo(K) { const g = K.geo(); g.col('#6a8a7a').rm(0.7, 0); const N = 18;
    for (let i = 0; i < N; i++) { const a = i * 2.39996, k = i / N, tilt = 0.25 + k * 1.05, L = 0.95 - k * 0.3, w = 0.16 - k * 0.04; const ca = Math.cos(a), sa = Math.sin(a), px = -sa, pz = ca;
      const pts = []; for (let j = 0; j <= 3; j++) { const t = j / 3, el = tilt + t * t * 0.5, r = Math.sin(el) * L * t, y = Math.cos(el) * L * t + 0.05; pts.push([ca * r, y, sa * r, w * (1 - t * 0.92)]); }
      g.col(i % 3 ? '#6a8a7a' : '#7a9a84'); for (let j = 0; j < 3; j++) { const p0 = pts[j], p1 = pts[j + 1]; g.quad([p0[0] - px * p0[3] / 2, p0[1], p0[2] - pz * p0[3] / 2], [p0[0] + px * p0[3] / 2, p0[1], p0[2] + pz * p0[3] / 2], [p1[0] + px * p1[3] / 2, p1[1], p1[2] + pz * p1[3] / 2], [p1[0] - px * p1[3] / 2, p1[1], p1[2] - pz * p1[3] / 2]); } }
    return g.build(); }
  function bushGeo(K) { const g = K.geo(); g.rm(0.95, 0);
    for (const [x, y, z, r, c] of [[0, 0.45, 0, 0.75, '#39401f'], [0.5, 0.35, 0.2, 0.55, '#4a4626'], [-0.45, 0.32, -0.15, 0.6, '#323a1c'], [0.1, 0.7, -0.3, 0.45, '#4e5230']]) g.col(c).sph(x, y, z, r, r * 0.8, r, 7, 4);
    return g.build(); }
  function orchidGeo(K) { const g = K.geo(), f = K.geo();
    g.col('#e8e4dc').rm(0.35, 0).cyl(0, 0, 0, 0.055, 0.075, 0.14, 8, { caps: 't' }).col('#3a2a1e').rm(0.95, 0).cyl(0, 0.13, 0, 0.068, 0.068, 0.006, 8);
    g.col('#2e5a26').rm(0.6, 0); for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.3, ca = Math.cos(a), sa = Math.sin(a), px = -sa * 0.05, pz = ca * 0.05; g.quad([px, 0.14, pz], [-px, 0.14, -pz], [ca * 0.24 - px * 0.4, 0.1, sa * 0.24 - pz * 0.4], [ca * 0.24 + px * 0.4, 0.1, sa * 0.24 + pz * 0.4]); }
    const stem = [[0, 0.13, 0], [0.01, 0.35, 0], [0.04, 0.52, 0.01], [0.12, 0.6, 0.02], [0.22, 0.58, 0.03]]; g.col('#3a5a2a').tube(stem, 0.005, 3);
    f.col('#ffffff').rm(0.5, 0); for (let i = 0; i < 6; i++) { const k = i / 5, x = lerp(0.06, 0.24, k), y = lerp(0.56, 0.56, k) + Math.sin(k * 3) * 0.04, z = lerp(0.01, 0.03, k) + (i % 2 ? 0.03 : -0.03), s = 0.04 - k * 0.008;
      for (let p = 0; p < 5; p++) { const a = p / 5 * TAU + i, cx = Math.cos(a) * s, cy = Math.sin(a) * s; f.quad([x, y, z + 0.02], [x + cx - cy * 0.5, y + cy + cx * 0.5, z + 0.03], [x + cx * 1.4, y + cy * 1.4, z + 0.035], [x + cx + cy * 0.5, y + cy - cx * 0.5, z + 0.03]); } }
    return [g.build(), f.build()]; }
  function benchGeo(K) { const g = K.geo(), L = BENCHZ[0][1] - BENCHZ[0][0], W = BENCH_HW * 2;
    g.col('#7a8088').rm(0.35, 0.9).box(0, 0.82, 0, W, 0.06, L).box(0, 0.0, 0, W - 0.1, 0.05, L - 0.1).box(0, 0.12, 0, W - 0.2, 0.03, L - 0.2);
    for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) g.box(sx * (BENCH_HW - 0.06), 0, sz * (L / 2 - 0.06), 0.05, 0.82, 0.05);
    for (const sx of [-1, 1]) g.box(sx * (BENCH_HW - 0.03), 0.76, 0, 0.04, 0.16, L);
    g.col('#4a3426').rm(0.95, 0).box(0, 0.88, 0, W - 0.08, 0.05, L - 0.08); g.col('#2a2a2e').rm(0.6, 0.3); for (let i = 0; i < 10; i++) g.box((i % 2 ? 0.4 : -0.4), 0.88, -L / 2 + L * ((i >> 1) + 0.5) / 5, 0.32, 0.02, 0.32);
    return g.build(); }
  function koiGeo(K) { const g = K.geo(); g.col('#ffffff').rm(0.3, 0).sph(0, 0, 0, 0.07, 0.05, 0.22, 7, 4); g.tri([0, 0, -0.2], [-0.07, 0.02, -0.34], [0.07, 0.02, -0.34]).tri([0, 0, -0.2], [0.07, 0.02, -0.34], [-0.07, 0.02, -0.34]); return g.build(); }

  // three r128 reuses a material's program between instanced meshes with and without instanceColor (no program change on that
  // switch), so every instanced mesh of ours carries instance colours and draws with its own copy of the kit material
  const _icm = {};
  function icMat(K, name, ownR) { if (_icm[name] && _icm[name].userData.ocLive) return _icm[name]; const b = K.mat[name], m = b.clone(); m.defines = Object.assign({}, b.defines); m.onBeforeCompile = b.onBeforeCompile; const ck = b.customProgramCacheKey;
    m.customProgramCacheKey = () => (ck ? ck() : name) + 'IC'; m.userData = Object.assign({}, b.userData, { ocLive: true }); ownR.mat.push(m); m.addEventListener('dispose', () => { m.userData.ocLive = false; }); return (_icm[name] = m); }
  function plants(T, K, scene, art, own, ownR, q) {
    const m4 = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(), C = new T.Color(), UP = new T.Vector3(0, 1, 0), hi = q === 'high';
    const inst = (geo, mat, list, colorFn, name, shadow) => { if (typeof mat !== 'string' && mat.userData && mat.userData.lkOwn) { for (const k of ['paint', 'paint2', 'leaf']) if (K.mat[k] === mat) { mat = icMat(K, k, ownR); break; } } if (!colorFn) colorFn = c => c.setRGB(1, 1, 1); own.push(geo); const im = new T.InstancedMesh(geo, mat, Math.max(1, list.length)); im.name = name; im.castShadow = !!shadow; im.receiveShadow = true; im.userData.rlSkip = true;
      list.forEach((a, i) => { P.set(a[0], a[1], a[2]); Q.setFromAxisAngle(UP, a[3] || 0); const s = a[4] || 1; S.set(s, s, s); m4.compose(P, Q, S); im.setMatrixAt(i, m4); if (colorFn) { colorFn(C, i, a); im.setColorAt(i, C); } });
      im.count = list.length; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; scene.add(im); return im; };
    art.benchIM = inst(benchGeo(K), K.mat.paint, art.benches.map(b => [b.x, 0, (b.z0 + b.z1) / 2, 0, 1]), null, 'oc-benches', true);
    art.benchM = art.benches.map((b, i) => { const m = new T.Matrix4(); art.benchIM.getMatrixAt(i, m); return m; });
    art.agaveIM = inst(agaveGeo(K), K.mat.leaf, art.agaves, (c, i) => c.setRGB(0.8 + hash(i, 1, 31) * 0.4, 0.85 + hash(i, 2, 31) * 0.3, 0.85 + hash(i, 3, 31) * 0.3), 'oc-agaves', hi);
    art.bushIM = inst(bushGeo(K), K.mat.leaf, art.bushes, (c, i) => { const v = 0.6 + hash(i, 4, 32) * 0.7; c.setRGB(v, v * (0.9 + hash(i, 5, 32) * 0.2), v * 0.9); }, 'oc-bushes', false);
    // orchids: ten per bench (two rows of five), white / magenta / violet / blush / lime; a bench's share is hidden when it breaks
    const og = orchidGeo(K), list = [], PAL = [[1, 1, 1], [1.0, 0.25, 0.8], [0.62, 0.3, 1.0], [1.0, 0.75, 0.82], [0.85, 1.0, 0.55], [1, 1, 1], [0.95, 0.45, 1.0]];
    art.benches.forEach((b, bi) => { b.o0 = list.length; const L = b.z1 - b.z0; for (const sx of [-0.4, 0.4]) for (let k = 0; k < 5; k++) list.push([b.x + sx + (hash(bi, k, 41) - 0.5) * 0.12, 0.91, b.z0 + L * (k + 0.5) / 5 + (hash(bi, k, 42) - 0.5) * 0.2, hash(bi * 7 + k, sx > 0 ? 1 : 2, 43) * TAU, 0.9 + hash(bi, k, 44) * 0.35]); b.o1 = list.length; });
    art.orchidList = list;
    art.orchidIM = inst(og[0], K.mat.leaf, list, null, 'oc-orchids', hi);
    art.flowerIM = inst(og[1], K.mat.paint2, list, (c, i) => { const p = PAL[Math.floor(hash(i, 6, 45) * PAL.length)]; c.setRGB(p[0] * 1.6, p[1] * 1.6, p[2] * 1.6); }, 'oc-flowers', false);
    art.orchidM = list.map((a, i) => { const m = new T.Matrix4(); art.orchidIM.getMatrixAt(i, m); return m; });
    // koi: they circle the moat (the systems move them)
    art.koi = []; const nk = q === 'low' ? 4 : 10; for (let i = 0; i < nk; i++) art.koi.push({ a: i / nk * TAU + hash(i, 1, 51), r: 3.5 + hash(i, 2, 51) * 0.3, s: 0.22 + hash(i, 3, 51) * 0.18, dir: i % 3 ? 1 : -1 });
    art.koiIM = inst(koiGeo(K), K.mat.paint, art.koi.map(() => [0, -0.32, GZ, 0, 1]), (c, i) => { const v = hash(i, 9, 52); if (v < 0.45) c.setRGB(1.6, 0.42, 0.06); else if (v < 0.75) c.setRGB(1.6, 1.6, 1.5); else c.setRGB(1.6, 0.9, 0.2); }, 'oc-koi', false);
  }
  function benchShow(art, id, on) { const b = art.benches[id]; if (!b) return; const im = art.orchidIM, fm = art.flowerIM; if (!im) return; b.broken = !on;
    if (art.benchIM) { art.benchIM.setMatrixAt(id, on ? art.benchM[id] : _pm.Z); art.benchIM.instanceMatrix.needsUpdate = true; }
    for (let i = b.o0; i < b.o1; i++) { const m = on ? art.orchidM[i] : _pm.Z; im.setMatrixAt(i, m); fm.setMatrixAt(i, m); } im.instanceMatrix.needsUpdate = true; fm.instanceMatrix.needsUpdate = true;
    if (!on && M.active) benchBroke(b); }

  /* ================================================================ systems: the look (brighter indoors), the POD and its clamps, the crowd, the
     disguise, the club's lights, the greenhouse (beacons, sprinklers, glass, benches, koi, misters), the charges, NESHER and its slings */
  const UPV = { x: 0, y: 1, z: 0 };
  let _v1 = null, _v2 = null, _q1 = null, _m1 = null, _c1 = null;
  function vecs(T) { if (!_v1) { _v1 = new T.Vector3(); _v2 = new T.Vector3(); _q1 = new T.Quaternion(); _m1 = new T.Matrix4(); _c1 = new T.Color(); } }

  /* ---- where the camera is: 'out' | 'club' | 'svc' | 'gh' (drives the exposure, the ambience and the music's muffle) */
  function camWhere(p) { const x = p.x, y = p.y, z = p.z;
    if (x > GH[0] - 0.2 && x < GH[2] + 0.2 && z > GH[1] - 0.2 && z < GH[3] + 0.2 && y > -0.5 && y < RIDGE) return 'gh';
    if (x > -26 && x < 26 && z > -12 && z < 10 && y > -0.2 && y < MAIN_CEIL) return 'club';
    if (x > -26 && x < 26 && z > -12 && z < 14 && y > SVC - 0.2 && y < -0.3) return 'svc';
    return 'out'; }
  const INT = { exposure: 1.15, grade: 0, bloomTh: 0.9 };
  function lookWrap(look) { return { update(dt, cam) { try { look.update(dt, cam); } catch (e) {} const li = look.interior || {}, k = M._inK || 0;
      INT.exposure = (li.exposure || 1.15) * (1 + 0.38 * k) * (M._expK || 1); INT.grade = li.grade || 0; INT.bloomTh = (li.bloomTh || 0.9) * (1 + 0.15 * k); }, interior: INT }; }
  function whereTick(dt) { const c = M.H && M.H.camera; if (!c) return; const w = camWhere(c.position); M._where = w;
    const tk = w === 'club' || w === 'svc' ? 1 : w === 'gh' ? 0.55 : 0; M._inK = lerp(M._inK || 0, tk, 1 - Math.exp(-dt * 2.5));
    const amb = w === 'club' ? { club: M.crowd && M.crowd.panic ? 0.15 : 1, night: 0.2 } : w === 'svc' ? { club: 0.35, night: 0.2 } : w === 'gh' ? { night: 0.55, club: M.loud ? 0 : 0.2 } : { la: 0.35, night: 1, sky: 0.5 };
    if ((M._ambT = (M._ambT || 0) - dt) <= 0 || w !== M._ambW) { M._ambT = 1; M._ambW = w; try { if (window.HAudio && HAudio.ambience) HAudio.ambience(1, amb); } catch (e) {} }
    // the party's music is the club's sound: muffled outside / downstairs, clear in the room; a fight score takes over once it is loud
    const mf = M._musicLoud ? 0 : (w === 'club' ? 0 : w === 'svc' ? 0.6 : w === 'gh' ? 0.55 : 0.85); if (mf !== M._muf) { M._muf = mf; muffle(mf, 0.8); } }

  /* ---- the POD on its lift, the four floor clamps (yellow jaws on the skid's corners) and their magnetic backups (red rings) */
  function podMake(T, K) {
    let pod = null; try { pod = K.prop('pod', { lit: true }); } catch (e) { pod = null; }
    if (pod && pod.group) { pod.group.position.set(0, LIFT, GZ); M.scene.add(pod.group); }
    M.pod = pod; M._ringIx = [0, 1, 2, 3];
    if (pod && pod.rings && pod.rings.length >= 4) { vecs(T); pod.group.updateMatrixWorld(true); const used = {};
      for (let i = 0; i < 4; i++) { let best = -1, bd = 1e9; for (let j = 0; j < pod.rings.length; j++) { if (used[j]) continue; pod.rings[j].getWorldPosition(_v1); const d = hyp(_v1.x - RINGS[i][0], _v1.z - GZ - RINGS[i][1]); if (d < bd) { bd = d; best = j; } } used[best] = true; M._ringIx[i] = best; } }
    const g = K.geo(); g.col('#e0a818').rm(0.5, 0.55).box(0, 0, 0, 0.42, 0.34, 0.42).col('#2a2c30').rm(0.45, 0.85).box(0, 0.34, 0, 0.36, 0.08, 0.36).box(0.16, 0, 0.16, 0.12, 0.5, 0.12);
    const geo = g.build(); M._dispose.push(geo); const im = new T.InstancedMesh(geo, icMat(K, 'paint', M._ownR), 4); im.name = 'oc-clamps'; im.instanceColor = new T.InstancedBufferAttribute(new Float32Array([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]), 3); im.castShadow = true; im.userData.rlSkip = true; M.scene.add(im);
    const mg = new T.RingGeometry(0.2, 0.3, 20); mg.rotateX(-PI / 2); M._dispose.push(mg); const mm = new T.MeshBasicMaterial({ color: new T.Color(3.0, 0.15, 0.12), transparent: true, opacity: 0.9, side: T.DoubleSide, depthWrite: false }); M._dispose.push(mm);
    const mag = new T.InstancedMesh(mg, mm, 4); mag.name = 'oc-mag'; mag.userData.rlSkip = true; mag.visible = false; M.scene.add(mag);
    M.clamps = { im, mag, open: 0, to: 0, mk: 0 }; clampsSet(0); }
  function clampsSet(k) { const C = M.clamps; if (!C) return; vecs(M.H.T); C.open = k;
    for (let i = 0; i < 4; i++) { const sx = i === 0 || i === 3 ? -1 : 1, sz = i < 2 ? -1 : 1, x = sx * (POD_S / 2 + 0.02 + k * 0.35), z = GZ + sz * (POD_S / 2 + 0.02 + k * 0.35);
      _q1.setFromAxisAngle(_v1.set(0, 1, 0), Math.atan2(sx, sz) + PI); _v2.set(x, LIFT, z); _m1.compose(_v2, _q1, _v1.set(1, 1 - k * 0.45, 1)); C.im.setMatrixAt(i, _m1);
      _m1.makeTranslation(sx * (POD_S / 2 - 0.2), LIFT + 0.02, GZ + sz * (POD_S / 2 - 0.2)); C.mag.setMatrixAt(i, _m1); }
    C.im.instanceMatrix.needsUpdate = true; C.mag.instanceMatrix.needsUpdate = true; }
  function clampsTick(dt) { const C = M.clamps; if (!C) return; if (Math.abs(C.to - C.open) > 0.002) clampsSet(C.open + clamp(C.to - C.open, -dt * 0.8, dt * 0.8));
    if (C.mk > 0) { C.mag.visible = true; C.mag.material.opacity = 0.55 + 0.35 * Math.sin(M.t * 7); } else C.mag.visible = false; }

  /* ---- the crowd: guests (skinned rigs, posed here, not HGun actors: bullets pass them), the DJ, two waiters, the chef.
     At the first shot in the club (or the alarm) they scream and pour out: down the grand stair, through the lobby, out the front. */
  // skinned rigs per frame are budgeted (44 / 26 / 16 with the crew and the Gardeners): 22 / 9 / 3 guests, the waiters on high only;
  // the chef shows only while the camera is in the service wing or outside, the club's people only while it is not in the greenhouse
  const CROWD_N = { high: 22, med: 9, low: 3 };
  function crowdMake(T, K) {
    const C = M.crowd = { list: [], panic: false, t: 0, scared: 0, gone: 0, rot: 0 }; if (!window.HModels || !HModels.person) return C;
    const n = CROWD_N[M.q] || 12, spots = [];
    // the dance floor (dance), the bar (barLean / sip / talk, facing the bar), the lounges (sit), the balcony (talk / smoke / laugh)
    for (let i = 0; i < 12; i++) spots.push({ x: -4.5 + (i % 4) * 2.6 + (hash(i, 1, 61) - 0.5) * 1.2, y: 0, z: -6.6 + Math.floor(i / 4) * 2.8 + (hash(i, 2, 61) - 0.5) * 1.0, h: hash(i, 3, 61) * TAU, p: 'dance', area: 'room' });
    for (const [i, x] of [-19.2, -14.6, -6.6, -4.6, -2.8, -13.0].entries()) spots.push({ x, y: 0, z: 5.85, h: 0, p: ['barLean', 'sip', 'talk'][i % 3], area: 'room' });
    // the lounges: seated ON the leather blocks (0.75 high; the group goes down by the rig's seat height)
    for (const [x, z, h] of [[-24.15, -8.5, PI / 2], [-24.15, -6.3, PI / 2], [-24.15, 0.5, PI / 2], [-19.2, -10.15, 0], [-19.2, 2.75, PI]]) spots.push({ x, y: 0.75, z, h, p: 'sit', area: 'room', seat: true });
    for (let i = 0; i < 6; i++) spots.push({ x: -22 + i * 6.5 + hash(i, 5, 61), y: 0, z: 14.5 + hash(i, 6, 61) * 2.5, h: hash(i, 7, 61) * TAU, p: ['talk', 'laugh', 'smoke', 'sip'][i % 4], area: 'balcony' });
    // the order guests are dealt in: a mix of the areas, so a short list still fills the room
    const order = [0, 12, 1, 18, 2, 13, 23, 3, 14, 4, 19, 24, 5, 15, 6, 20, 25, 7, 16, 8, 21, 26, 9, 17, 10, 22, 27, 11, 28];
    for (let k = 0; k < Math.min(n, order.length); k++) { const s = spots[order[k]]; if (!s) continue; let rig = null; try { rig = HModels.person('guest', { seed: 3 + k * 5 }); } catch (e) { rig = null; } if (!rig) continue;
      const y = s.seat ? s.y - (rig.seatHeight || 0.48) : s.y; rig.group.position.set(s.x, y, s.z); rig.group.rotation.y = s.h; M.scene.add(rig.group); C.list.push({ rig, x: s.x, y, z: s.z, h: s.h, p: s.p, seat: !!s.seat, area: s.area, ph: hash(k, 9, 62) * 10, st: 'idle', path: null, pi: 0, spd: 4 + hash(k, 8, 62) * 1.6, d: 0, w: hash(k, 7, 62) }); }
    // the DJ in his booth
    try { const r = HModels.person('guest', { seed: 4 }); r.group.position.set(14.4, 0.45, 0); r.group.rotation.y = -PI / 2; M.scene.add(r.group); C.dj = { rig: r, x: 14.4, y: 0.45, z: 0, h: -PI / 2, p: 'dance', ph: 0.3, st: 'idle', spd: 4.6, area: 'room', dj: true }; C.list.push(C.dj); } catch (e) {}
    // two waiters with trays (they walk between the bar and the lounges), the chef in the kitchen
    if (M.q === 'high') for (let i = 0; i < 2; i++) { try { const r = HModels.person('staff', { seed: i * 2 + 1 }); try { r.tray.visible = true; } catch (e) {} const a = { rig: r, x: -16 + i * 8, y: 0, z: 3.5, h: 0, p: 'tray', ph: i * 3, st: 'loop', spd: 4.2, area: 'room', loop: i ? [[-3, 2.5], [3, -9.8], [10, -9.5], [10, 1.5]] : [[-16.5, 3.5], [-21, -3], [-21, -8.5], [-14, -9.8]], li: 0, waiter: true }; r.group.position.set(a.x, 0, a.z); M.scene.add(r.group); C.list.push(a); } catch (e) {} }
    try { const r = HModels.person('staff', { seed: 5 }); r.group.position.set(10, SVC, 8.4); r.group.rotation.y = PI; M.scene.add(r.group); C.chef = { rig: r, x: 10, y: SVC, z: 8.4, h: PI, p: 'tinker', ph: 1, st: 'idle', spd: 4.4, area: 'kitchen' }; C.list.push(C.chef); } catch (e) {}
    return C; }
  // the way out: from the room down the grand stair, through the lobby and out of the front doors; the balcony takes its own stair
  function fleePath(a) { const j = (a.w - 0.5) * 2.4, out = [[-27, SVC, j * 0.5], [-44, SVC, j * 2], [-62, SVC, j]];
    if (a.area === 'kitchen') return [[14.6, SVC, 8.4], [14.4, SVC, 3.6], [9, SVC, 2.6], [9, SVC, 0], [0, SVC, 0], [-6, SVC, 3.6], [-14, SVC, 4 + j * 0.4]].concat(out);
    if (a.area === 'balcony') return [[a.x, 0, 15.5], [-22 + j * 0.4, 0, 17.6], [-22 + j * 0.4, 0, 18.2], [-22 + j * 0.4, SVC, 25.8], [-40, SVC, 22 + j], [-62, SVC, j]];
    const P = []; if (a.dj) P.push([11.5, 0, 0]);
    if (a.z > -2.2 || a.dj) { if (a.x < -15) P.push([-21, 0, -4]); if (a.x < -12) P.push([-13, 0, -3]); else P.push([-7, 0, -3]); }
    P.push([-10 + j * 0.5, 0, -2.4]); P.push([-10 + j * 0.5, SVC, 6.2]); P.push([-16, SVC, 4 + j]); return P.concat(out); }
  function crowdPanic(why) { const C = M.crowd; if (!C || C.panic) return; C.panic = true; C.t = 0; M.stats.panic = why || 'shot';
    for (const a of C.list) { if (a.st === 'gone') continue; a.st = 'startle'; a.d = 0.25 + a.w * 0.9; a.path = fleePath(a); a.pi = 0; C.scared++; }
    sfx('crowdPanic', { x: -4, y: 1, z: 0, intensity: 1, vol: 1 }); try { if (C.beamG) C.beamG.visible = false; } catch (e) {}
    if (M.phase === 'party' || M.phase === 'approach') RUN2.push([['say', 'yoav', 'oc_pan']]); }
  function crowdTick(dt) { const C = M.crowd; if (!C || !C.list.length) return; C.t += dt; const cam = M.H && M.H.camera, near = cam && (M._where === 'club' || M._where === 'svc' || hyp(cam.position.x, cam.position.z) < 45);
    C.rot = (C.rot + 1) % 3; let i = -1; const W = M._where, showClub = W !== 'gh', showChef = W === 'svc' || W === 'out';
    for (const a of C.list) { i++; if (a.st === 'gone') continue; const r = a.rig; r.group.visible = a.area === 'kitchen' ? showChef : (showClub || a.st === 'run');
      if (a.st === 'idle' || a.st === 'loop') { if (!near || (C.list.length > 10 && (i % 3) !== C.rot)) continue;
        if (a.st === 'loop') { const tg = a.loop[a.li], dx = tg[0] - a.x, dz = tg[1] - a.z, d = hyp(dx, dz); if (d < 0.3) a.li = (a.li + 1) % a.loop.length; else { const s = Math.min(d, 1.3 * dt * 3); a.x += dx / d * s; a.z += dz / d * s; a.h = Math.atan2(dx, dz); }
          r.group.position.set(a.x, a.y, a.z); r.group.rotation.y = a.h; pose(r, 'walk', 'walk', M.t * 1.1 + a.ph, 1); try { r.blendPose('tray', 0, 1, 1, 'upper'); } catch (e) {} continue; }
        const tm = M.t + a.ph; if (a.p === 'dance') { pose(r, 'dance', 'cheer', tm, 1); r.group.rotation.y = a.h + Math.sin(tm * 0.4) * 0.5; } else pose(r, a.p, 'idle', tm, 1);
        continue; }
      if (a.st === 'startle') { a.d -= dt; pose(r, 'startled', 'handsUp', M.t + a.ph, 1); if (a.d <= 0) a.st = 'run'; continue; }
      if (a.st === 'run') { const P = a.path; if (!P || a.pi >= P.length) { a.st = 'gone'; r.group.visible = false; C.gone++; continue; }
        const tg = P[a.pi], dx = tg[0] - a.x, dz = tg[2] - a.z, d = hyp(dx, dz), s = a.spd * dt;
        if (d <= s + 0.05) { a.x = tg[0]; a.z = tg[2]; a.y = tg[1]; a.pi++; a.y0 = a.y; } else { const k = s / d; a.x += dx * k; a.z += dz * k; const y0 = a.y0 === undefined ? a.y : a.y0; a.y = lerp(a.y, tg[1], Math.min(1, s / Math.max(0.01, d))); void y0; a.h = Math.atan2(dx, dz); }
        r.group.position.set(a.x, a.y, a.z); r.group.rotation.y = a.h; pose(r, 'run', 'run', M.t * 1.6 + a.ph, 1); try { r.blendPose('cower', M.t + a.ph, 1, 0.75, 'upper'); } catch (e) {} } } }
  function crowdClear() { const C = M.crowd; if (!C) return; for (const a of C.list) { a.st = 'gone'; if (a.rig) a.rig.group.visible = false; } C.panic = true; }

  /* ---- the disguise: the four start in the club's staff jackets (own rigs); going loud swaps in their combat kit (HGun.setRig) */
  const DIS = { staff: {}, combat: {}, on: false };
  function disguiseMake(ids) { DIS.staff = {}; DIS.combat = {}; DIS.on = false; if (!window.HModels || !HModels.person) return;
    for (const id of ids) { try { DIS.staff[id] = HModels.person(id, { outfit: 'staff' }); } catch (e) { DIS.staff[id] = null; }
      // Gefen (the HD scan) wears the waistcoat over his hoodie: going loud takes it off (setKitLA), no second rig
      if (id === 'gefen') { DIS.combat[id] = null; continue; } try { DIS.combat[id] = HModels.person(id, { outfit: 'combat' }); } catch (e) { DIS.combat[id] = null; } }
    DIS.on = true; }
  function disguiseOff() { if (!DIS.on) return; DIS.on = false; for (const m of HGun.members()) { const r = DIS.combat[m.id], st = DIS.staff[m.id];
      if (r) { try { HGun.setRig(m.id, r); } catch (e) {} } else if (st && st.setKitLA && m.actor && m.actor.rig === st) { try { st.setKitLA(false); } catch (e) {} } } }
  function disguiseDispose() { for (const set of [DIS.staff, DIS.combat]) for (const id in set) { const r = set[id]; if (!r) continue; try { if (r.group.parent) r.group.parent.remove(r.group); } catch (e) {} try { if (r.dispose) r.dispose(); else if (r.mesh && r.mesh.skeleton) r.mesh.skeleton.dispose(); } catch (e) {} } DIS.staff = {}; DIS.combat = {}; }

  /* ---- going loud: once, from a drawn weapon, an alert, a shot or the alarm; the result keeps where it happened */
  function goLoud(why) { if (M.loud) return; M.loud = true; M.loudAt = M.phase; M.stats.loudWhy = why || 'draw';
    try { HGun.peace(false); } catch (e) {} try { HGun.alert(null); } catch (e) {}
    disguiseOff(); ui.chip(true, true); ui.flash(tx('oc_flLoud'), 1.4); M._musicLoud = true; muffle(0, 0.5); music('la_fight', M.phase === 'approach' ? 1 : 2);
    try { if (M.doors) { doorOpen('svc'); } } catch (e) {}
    if (why !== 'alarm') RUN2.push([['say', 'nehorai', 'oc_d1'], ['say', 'gefen', 'oc_d2']]);
    if (M.phase === 'party' && M.crowd && !M.crowd.panic) crowdPanic('loud'); }

  /* ---- doors (solids by tag; their art moves) */
  function doorsMake(T, K) { const mk = (key, x, y, z, w, h, d) => { const g = K.geo(); g.col(key === 'svc' ? '#5a5e64' : '#2a2c30').rm(0.45, 0.8).box(0, 0, 0, w, h, d); if (key === 'bridge') g.col('#c8a868').rm(0.3, 1).box(0, 1.05, d / 2 + 0.02, 0.4, 0.04, 0.04);
      const m = K.mesh(g, 'paint'); m.position.set(x, y, z); M.scene.add(m); M._dispose.push(m.geometry); return { m, x, open: false, k: 0, ax: Math.abs(w) > Math.abs(d) ? 'x' : 'z' }; };
    M.doors = { svc: mk('svc', 19, SVC, 13.9, 2, 2.6, 0.08), north: mk('north', 0, 0, GH[1], 3, 2.7, 0.1), east: mk('east', GH[2], 0, -30, 0.1, 2.7, 2), west: mk('west', GH[0], 0, -30, 0.1, 2.7, 2) };
    // the bridge door is glass (its own panel, the club's glass material) in a bronze frame
    const g = K.geo(); g.col('#c8a868').rm(0.3, 1).box(-1.55, 0, 0, 0.08, 2.62, 0.1).box(1.55, 0, 0, 0.08, 2.62, 0.1).box(0, 2.6, 0, 3.2, 0.08, 0.1); const bm = K.mesh(g, 'paint'); bm.position.set(0, 0, -12); M.scene.add(bm); M._dispose.push(bm.geometry);
    const pg = new T.BoxGeometry(2.96, 2.56, 0.03); pg.translate(0, 1.28, 0); M._dispose.push(pg); const pm = new T.Mesh(pg, M.art.MAT.glassC); pm.position.set(0, 0, -12); pm.renderOrder = 5; pm.userData.rlSkip = true; M.scene.add(pm);
    const hg = K.geo(); hg.col('#c8a868').rm(0.3, 1).box(-1.2, 0.9, 0.03, 0.04, 0.8, 0.04); const hm = K.mesh(hg, 'paint'); pm.add(hm); M._dispose.push(hm.geometry);
    M.doors.bridge = { m: pm, x: 0, open: false, k: 0 }; }
  const DOOR_TAG = { svc: 'svcDoor', bridge: 'bridgeDoor', north: 'northDoor', east: 'sideDoors', west: 'sideDoors' };
  function doorOpen(k, shut) { const D = M.doors && M.doors[k]; if (!D) return; const on = !shut; if (D.open === on) return; D.open = on; try { M.sp.set(DOOR_TAG[k], !on); } catch (e) {}
    if (k === 'east') M.doors.west.open = on; if (k === 'west') M.doors.east.open = on;
    if (on) sfx(k === 'bridge' ? 'vaultClamp' : 'hookClunk', { x: D.x || 0, y: 1, z: 0, open: true, vol: 0.6 }); }
  function doorsTick(dt) { if (!M.doors) return; for (const k in M.doors) { const D = M.doors[k]; const to = D.open ? 1 : 0; if (Math.abs(D.k - to) < 0.001) continue; D.k += clamp(to - D.k, -dt * 1.6, dt * 1.6); if (!D.m) continue;
      if (k === 'svc') D.m.position.x = 19 + D.k * 1.9; else if (k === 'north') D.m.position.x = D.k * 3.0; else if (k === 'bridge') D.m.position.x = D.k * 2.9; else D.m.position.z = -30 + D.k * 2.0; } }

  /* ---- the club's lights: moving beams over the dance floor (additive cones), the wine wall (a lit canvas) */
  // an additive light cone: brighter where its wall faces the eye (a soft volume), fading out within a few metres of the camera
  function coneMat(T, r, g, b, near) { const m = new T.ShaderMaterial({ uniforms: { uC: { value: new T.Color(r, g, b) }, uN: { value: near || 4 } }, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      vertexShader: 'varying vec3 vC; varying vec3 vW; varying vec3 vN; void main(){ vC = color; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform vec3 uC; uniform float uN; varying vec3 vC; varying vec3 vW; varying vec3 vN; void main(){ vec3 e = cameraPosition - vW; float d = length(e); float f = abs(dot(normalize(vN), e / d)); float k = pow(f, 1.4) * smoothstep(uN * 0.25, uN, d); gl_FragColor = vec4(vC * uC * k, 1.0); }' });
    M._dispose.push(m); return m; }
  function clubLights(T, K) {
    const grp = new T.Group(); grp.name = 'oc-beams'; const cone = new T.CylinderGeometry(0.06, 1.3, 1, 18, 1, true); cone.translate(0, -0.5, 0); M._dispose.push(cone);
    const cols = cone.attributes.position, ca = new Float32Array(cols.count * 3); for (let i = 0; i < cols.count; i++) { const k = clamp(-cols.getY(i), 0, 1), v = Math.pow(1 - k, 1.6) * 0.5; ca[i * 3] = ca[i * 3 + 1] = ca[i * 3 + 2] = v; } cone.setAttribute('color', new T.BufferAttribute(ca, 3));
    const beams = []; const C3 = [[0.7, 0.25, 1.0], [1.0, 0.2, 0.75], [0.25, 0.45, 1.0]];
    for (let i = 0; i < (M.q === 'low' ? 3 : 6); i++) { const c = C3[i % 3], mt = coneMat(T, c[0] * 0.42, c[1] * 0.42, c[2] * 0.42, 3);
      const m = new T.Mesh(cone, mt); m.position.set(-5 + (i % 3) * 5, MAIN_CEIL - 0.25, i < 3 ? -6.5 : 0.5); m.scale.set(1, 4.4, 1); m.userData.rlSkip = true; m.renderOrder = 9; grp.add(m); beams.push({ m, ph: i * 1.3 }); }
    M.scene.add(grp); M.crowd.beamG = grp; M.crowd.beams = beams;
    // the wine wall: cubbies of bottle ends, lit warm from behind
    const W = M.art.wine; if (W) { const tex = K.ctex(1024, 256, (c, w, h) => { c.fillStyle = '#1a0e08'; c.fillRect(0, 0, w, h); const cw = 32, chh = 32;
        for (let y = 0; y < h; y += chh) for (let x = 0; x < w; x += cw) { const g = c.createRadialGradient(x + cw / 2, y + chh / 2, 2, x + cw / 2, y + chh / 2, 18); g.addColorStop(0, '#ffb060'); g.addColorStop(1, '#5a2a10'); c.fillStyle = g; c.fillRect(x + 2, y + 2, cw - 4, chh - 4);
          const v = hash(x, y, 71); c.fillStyle = v < 0.45 ? '#16240e' : v < 0.8 ? '#2a0808' : '#3a3010'; c.beginPath(); c.arc(x + cw / 2, y + chh / 2, 11, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,220,170,0.5)'; c.beginPath(); c.arc(x + cw / 2 - 4, y + chh / 2 - 4, 3, 0, TAU); c.fill(); }
        c.fillStyle = '#3a2414'; for (let x = 0; x <= w; x += 128) c.fillRect(x - 3, 0, 6, h); }, { tile: 1 }); M._ownTex.push(tex); const ki = K._texs.indexOf(tex); if (ki >= 0) K._texs.splice(ki, 1);
      const mt = new T.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new T.Color(0.9, 0.75, 0.6), roughness: 0.6 }); mt.defines = { LK_AP: '' }; M._dispose.push(mt);
      const pg = new T.PlaneGeometry(W[2] - W[0], W[4]); M._dispose.push(pg); const pm = new T.Mesh(pg, mt); pm.position.set((W[0] + W[2]) / 2, W[3] + W[4] / 2, W[1]); pm.userData.rlSkip = true; M.scene.add(pm); } }
  function clubTick(dt) { const C = M.crowd; if (!C || !C.beams || !C.beamG.visible) return; if (M._where !== 'club' && M._where !== 'out') return;
    for (const b of C.beams) { const t = M.t * 0.7 + b.ph; b.m.rotation.set(Math.sin(t) * 0.55, 0, Math.cos(t * 1.3) * 0.55); } }

  /* ---- the greenhouse: red beacons (alarm), the sprinklers' rain, the wet floor, glass rain, broken benches, koi, misters */
  function ghMake(T, K) {
    const grp = new T.Group(); grp.name = 'oc-beacons'; grp.visible = false; const bm = new T.MeshBasicMaterial({ color: new T.Color(4, 0.2, 0.12) }); M._dispose.push(bm);
    const bg = new T.CylinderGeometry(0.08, 0.1, 0.18, 10); M._dispose.push(bg); const fan = new T.PlaneGeometry(3.2, 0.9); fan.translate(1.6, 0, 0); M._dispose.push(fan);
    const fm = new T.MeshBasicMaterial({ color: new T.Color(0.8, 0.05, 0.03), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false, map: M.art.MAT.add.map }); M._dispose.push(fm);
    M.beacons = []; for (const b of M.art.beacons) { const g = new T.Group(); g.position.set(b[0], b[1], b[2]); const m = new T.Mesh(bg, bm); g.add(m); const f = new T.Mesh(fan, fm); f.rotation.x = PI / 2; g.add(f); grp.add(g); M.beacons.push(g); }
    M.scene.add(grp); M.beaconG = grp;
    // the sprinklers: streaks of water falling through the hall (a shader on time; only drawn while they are on)
    const N = M.q === 'high' ? 1600 : M.q === 'med' ? 800 : 300, pos = new Float32Array(N * 4 * 3), sd = new Float32Array(N * 4 * 4), idx = new Uint16Array(N * 6);
    for (let i = 0; i < N; i++) { const x = rr(GH[0] + 0.5, GH[2] - 0.5), z = rr(GH[1] + 0.5, GH[3] - 0.5), ph = rnd(), sp2 = 5 + rnd() * 3; for (let k = 0; k < 4; k++) { const j = i * 4 + k; pos[j * 3] = x; pos[j * 3 + 1] = 0; pos[j * 3 + 2] = z; sd[j * 4] = k & 1 ? 1 : -1; sd[j * 4 + 1] = k < 2 ? 0 : 1; sd[j * 4 + 2] = ph; sd[j * 4 + 3] = sp2; }
      idx.set([i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2], i * 6); }
    const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(pos, 3)); rg.setAttribute('aS', new T.BufferAttribute(sd, 4)); rg.setIndex(new T.BufferAttribute(idx, 1)); M._dispose.push(rg);
    const rm = new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'attribute vec4 aS; uniform float uT; varying float vA; void main(){ float H = 6.2; float y = H - mod(uT * aS.w + aS.z * H, H); vec4 mv = modelViewMatrix * vec4(position.x, y + aS.y * 0.34, position.z, 1.0); mv.x += aS.x * 0.006; vA = aS.y * (0.35 + 0.65 * smoothstep(0.0, 1.2, y)) * smoothstep(0.6, 3.5, -mv.z); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float uK; varying float vA; void main(){ gl_FragColor = vec4(vec3(0.55, 0.62, 0.72) * vA * uK * 0.36, 1.0); }' });
    M._dispose.push(rm); const rain = new T.Mesh(rg, rm); rain.frustumCulled = false; rain.visible = false; rain.renderOrder = 10; rain.userData.rlSkip = true; M.scene.add(rain); M.rain = { mesh: rain, mat: rm, k: 0, on: false };
    M._wet = 0; M.glass = 0; M.benchesBroken = 0; M._mistT = 3; }
  function sprinklers(on) { if (!M.rain) return; M.rain.on = !!on; if (on && !M._sprSnd) { M._sprSnd = loopH('sprinkler', { x: 0, y: 5, z: GZ, level: 0.8 }); sfx('sprinkler', { x: 0, y: 5, z: GZ }); } if (!on && M._sprSnd) { try { M._sprSnd.stop(0.6); } catch (e) {} M._sprSnd = null; } }
  function ghTick(dt) {
    const R = M.rain; if (R) { R.k = clamp(R.k + (R.on ? dt * 0.5 : -dt * 0.8), 0, 1); R.mesh.visible = R.k > 0.01 && (M._where === 'gh' || M._where === 'out'); R.mat.uniforms.uT.value = M.t; R.mat.uniforms.uK.value = R.k;
      M._wet = clamp(M._wet + (R.on ? dt * 0.12 : -dt * 0.01), 0, 1); const fm = M.art.MAT.ghFloor; if (fm && fm.isMaterial) { if (M._fm0 === undefined) { M._fm0 = [fm.roughness, fm.envMapIntensity]; } fm.roughness = lerp(M._fm0[0], 0.07, M._wet); fm.envMapIntensity = lerp(M._fm0[1], 2.2, M._wet); }
      if (R.on && M.fx && (M._splT = (M._splT || 0) - dt) <= 0) { M._splT = M.q === 'high' ? 0.12 : 0.3; const s = SPRINK[(rnd() * SPRINK.length) | 0]; try { M.fx.burst('water', s[0] + rr(-1.5, 1.5), 0.05, s[2] + rr(-1.5, 1.5), { n: 2, speed: 1.2, life: 0.5, floor: 0 }); } catch (e) {} } }
    if (M.beaconG && M.beaconG.visible) { for (let i = 0; i < M.beacons.length; i++) M.beacons[i].rotation.y = M.t * 5 + i; ui.red(0.35 + 0.35 * Math.sin(M.t * 6)); }
    // koi
    const K2 = M.art.koi, im = M.art.koiIM; if (K2 && im && (M._where === 'gh' || hyp(M.H.camera.position.x, M.H.camera.position.z - GZ) < 30)) { vecs(M.H.T);
      // a squircle round the lift (the channel is square: 5.2 m deck inside, 8.2 m water outside)
      const sq = (a, R, o) => { const c = Math.cos(a), s2 = Math.sin(a); o[0] = R * Math.sign(c) * Math.sqrt(Math.abs(c)); o[1] = R * Math.sign(s2) * Math.sqrt(Math.abs(s2)); return o; }, p0 = [0, 0], p1 = [0, 0];
      for (let i = 0; i < K2.length; i++) { const f = K2[i]; f.a += dt * f.s * f.dir * (M.loud ? 2.2 : 1) * 0.6; const R = 3.45 + Math.sin(f.a * 3 + i) * 0.12; sq(f.a, R, p0); sq(f.a + 0.05 * f.dir, R, p1);
        _q1.setFromAxisAngle(_v1.set(0, 1, 0), Math.atan2(p1[0] - p0[0], p1[1] - p0[1]) - PI / 2 + Math.sin(M.t * 6 + i) * 0.15); _v2.set(p0[0], -0.3, GZ + p0[1]); _m1.compose(_v2, _q1, _v1.set(1, 1, 1)); im.setMatrixAt(i, _m1); } im.instanceMatrix.needsUpdate = true; }
    // misters: puffs over the benches before the alarm (high / med)
    if (!M.loud && M.q !== 'low' && M.fx && M._where === 'gh' && (M._mistT -= dt) <= 0) { M._mistT = 5 + rnd() * 4; for (const b of M.art.benches) { if (b.broken || rnd() > 0.5) continue; try { M.fx.burst('smoke', b.x, 2.0, (b.z0 + b.z1) / 2, { n: 2, size: 0.7, speed: 0.25, life: 2.6, color: '#d8e6f0' }); } catch (e) {} } } }
  // the rappel ropes: four dark lines from the broken panes to the floor, thrown when wave 2 drops in (sway a little, stay till the roof goes)
  function ropesShow(on) { const T = M.H.T; if (on && !M.ropes) { const g = new T.CylinderGeometry(0.016, 0.016, 1, 5, 1, true); g.translate(0, -0.5, 0); M._dispose.push(g);
      const m = new T.MeshStandardMaterial({ color: 0x1e2418, roughness: 0.9 }); m.defines = { LK_AP: '' }; M._dispose.push(m); M.ropes = [];
      for (const p of RAPPEL) { const y = RIDGE - Math.abs(p[1] - GZ) / 9 * (RIDGE - EAVE) + 0.3, r = new T.Mesh(g, m); r.position.set(p[0], y, p[1]); r.scale.set(1, y, 1); r.castShadow = false; r.userData.rlSkip = true; r.visible = false; M.scene.add(r); M.ropes.push({ m: r, ph: hash(p[0], p[1], 3) * TAU, t: 0 }); } }
    if (M.ropes) for (const r of M.ropes) { r.m.visible = !!on; r.t = 0; } }
  function ropesTick(dt) { if (!M.ropes) return; for (const r of M.ropes) { if (!r.m.visible) continue; r.t += dt; const k = Math.exp(-r.t * 0.35); r.m.rotation.set(Math.sin(M.t * 1.7 + r.ph) * 0.03 * (0.3 + k), 0, Math.cos(M.t * 1.3 + r.ph) * 0.03 * (0.3 + k)); } }
  function glassRain(p) { M.glass = (M.glass | 0) + 1; const x = (p.x0 + p.x1) / 2, z = (p.z0 + p.z1) / 2, y = p.y0 + p.h * 0.5;
    try { if (M.fx) { M.fx.burst('glass', x, y, z, { n: M.q === 'low' ? 10 : 24, speed: 2.4, floor: 0 }); M.fx.burst('glass', x, p.y0 + p.h - 0.3, z, { n: 10, speed: 1.2, floor: 0 }); } } catch (e) {}
    if (M.glass === 1) RUN2.push([['say', 'nehorai', 'oc_glass1']]); else if (M.glass === 8) RUN2.push([['say', 'gefen', 'oc_glass2']]); }
  function benchBroke(b) { M.benchesBroken = (M.benchesBroken | 0) + 1; const x = b.x, z = (b.z0 + b.z1) / 2;
    try { if (M.fx) { M.fx.burst('debris', x, 0.9, z, { n: 16, speed: 3, floor: 0 }); M.fx.burst('debris', x, 1.0, z, { n: 14, speed: 2.4, color: '#ff5ce0', floor: 0 }); M.fx.burst('dust', x, 0.8, z, { n: 6 }); } } catch (e) {}
    sfx('hitMetal', { x, y: 0.8, z }, 'hitConcrete'); if (M.benchesBroken === 1) RUN2.push([['pa', 'oc_a6']]); else if (M.benchesBroken === 5) RUN2.push([['say', 'dolev', 'oc_bench']]); }

  /* ---- the thermal charges on the catwalk's corner posts */
  function chargesMake(T) { M.charges = []; for (let i = 0; i < 4; i++) { const c = CHARGES[i]; let m = null; try { m = HModels.thermalCharge(); } catch (e) { m = null; }
      if (!m) { const g = new T.Mesh(new T.BoxGeometry(0.3, 0.22, 0.07), new T.MeshStandardMaterial({ color: 0x6f7457 })); M._dispose.push(g.geometry, g.material); m = new T.Group(); m.add(g); }
      m.position.set(c[0], CAT + 0.95, c[2] + (c[3] === 0 ? 0.115 : -0.115)); m.rotation.y = c[3]; m.visible = false; M.scene.add(m); M.charges.push({ m, on: false }); } }
  function chargesTick(dt) { if (!M.charges) return; const fuse = M._fuse; for (const c of M.charges) { if (!c.on) continue; try { if (c.m.update) c.m.update(M.t, fuse !== undefined ? 4 : 1); } catch (e) {} } }

  /* ---- NESHER over the open roof: HFly's rig (or a stand-in box), its searchlight, the rotor sound, the four slings */
  function nesherMake(H, T, K) { let r = null;
    if (window.HFly && HFly.heli) { try { r = HFly.heli('nesher', { H, rpm: 1, doors: 1 }); if (r) r._hf = true; } catch (e) { r = null; } }
    if (!r) { const g = new T.Group(), b = K.geo(); b.col('#2a3a2e').rm(0.6, 0.3).box(0, 0.6, 0, 2.4, 2.2, 7).box(0, 1.6, -6, 0.6, 0.6, 6).col('#111').box(0, 3.4, 0, 14, 0.06, 0.4).box(0, 3.4, 0, 0.4, 0.06, 14);
      const m = K.mesh(b, 'paint'); g.add(m); M._dispose.push(m.geometry); r = { group: g, anchors: { hook: [0, 0.5, 0], doorL: [2.25, 0, 0.25] }, update() {}, dispose() {}, _hf: false }; }
    r.group.visible = false; M.scene.add(r.group);
    // the searchlight: an additive cone from the nose down to the floor, and its pool
    const cone = new T.CylinderGeometry(0.25, 5.5, 1, 24, 1, true); cone.translate(0, -0.5, 0); M._dispose.push(cone);
    const cp = cone.attributes.position, ca = new Float32Array(cp.count * 3); for (let i = 0; i < cp.count; i++) { const k = clamp(-cp.getY(i), 0, 1), v = 0.18 * Math.pow(1 - k, 1.3) + 0.02; ca[i * 3] = v; ca[i * 3 + 1] = v * 1.02; ca[i * 3 + 2] = v * 1.08; } cone.setAttribute('color', new T.BufferAttribute(ca, 3));
    const lm = coneMat(T, 1, 1, 1, 7);
    const beam = new T.Mesh(cone, lm); beam.visible = false; beam.renderOrder = 11; beam.userData.rlSkip = true; M.scene.add(beam);
    const pg = new T.PlaneGeometry(11, 11); pg.rotateX(-PI / 2); M._dispose.push(pg); const pm = new T.MeshBasicMaterial({ map: M.art.MAT.add.map, color: new T.Color(0.9, 0.92, 1.0), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }); M._dispose.push(pm);
    // (the pool texture is the left half of the light atlas)
    pm.map = M.art.MAT.add.map; const uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.5); const spot = new T.Mesh(pg, pm); spot.visible = false; spot.renderOrder = 9; spot.userData.rlSkip = true; M.scene.add(spot);
    // the slings: four dark cables (one shared unit cylinder)
    const sg = new T.CylinderGeometry(0.022, 0.022, 1, 5, 1, true); sg.translate(0, 0.5, 0); M._dispose.push(sg); const sm = new T.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.6, metalness: 0.5 }); sm.defines = { LK_AP: '' }; M._dispose.push(sm);
    const slings = []; for (let i = 0; i < 4; i++) { const m = new T.Mesh(sg, sm); m.visible = false; m.castShadow = false; m.userData.rlSkip = true; M.scene.add(m); slings.push({ m, clip: false, sw: hash(i, 1, 81) * TAU }); }
    M.heli = { rig: r, beam, spot, slings, st: 'off', t: 0, x: 0, y: 24, z: GZ, h: -PI / 2, rpm: 1, snd: null, snd2: null, shootT: 3, shots: 0, kills: 0 };
    return r; }
  function heliAt(st) { const N = M.heli; if (!N) return; N.st = st; N.t = 0; const g = N.rig.group;
    if (st === 'off') { g.visible = false; N.beam.visible = false; N.spot.visible = false; for (const s of N.slings) s.m.visible = false; heliSound(false); return; }
    g.visible = true; if (st === 'arrive') { N.x = 70; N.y = 46; N.z = 90; } else { N.x = 0; N.y = 24; N.z = GZ; } heliSound(true); }
  function heliSound(on) { const N = M.heli; if (!N) return; if (on && !N.snd) { N.snd = loopH('heliRotor', { x: N.x, y: N.y, z: N.z, rate: 1, load: 0.6, kind: 'light' }); N.snd2 = loopH('heliTurbine', { x: N.x, y: N.y, z: N.z, rate: 1, level: 0.7 }); }
    if (!on) { for (const k of ['snd', 'snd2']) if (N[k]) { try { N[k].stop(0.5); } catch (e) {} N[k] = null; } } }
  const _hp = [0, 0, 0];
  function heliAnchor(name, out) { const N = M.heli, r = N.rig, a = r.anchors && r.anchors[name]; vecs(M.H.T);
    if (a && a.isObject3D) { r.group.updateMatrixWorld(true); a.getWorldPosition(_v1); } else { const p = a || [0, 0.5, 0]; _v1.set(p[0], p[1], p[2]); r.group.updateMatrixWorld(true); _v1.applyMatrix4(r.group.matrixWorld); }
    out[0] = _v1.x; out[1] = _v1.y; out[2] = _v1.z; return out; }
  function heliTick(dt) { const N = M.heli; if (!N || N.st === 'off') return; N.t += dt; const g = N.rig.group;
    if (N.st === 'leave') { const k = sstep(0, 12 / FAST(), N.t); N.x = lerp(36, 260, k * k); N.y = -6 + k * 70; N.z = lerp(102, 300, k * k); if (k >= 1) { heliAt('off'); return; } }
    if (N.st === 'arrive') { const k = sstep(0, 7 / FAST(), N.t); N.x = lerp(70, 0, k); N.y = lerp(46, 24, k) + Math.sin(k * PI) * 6; N.z = lerp(90, GZ, k); if (k >= 1) { N.st = 'hover'; N.t = 0; } }
    const bob = Math.sin(M.t * 0.9) * 0.35, sway = Math.sin(M.t * 0.53) * 0.25;
    g.position.set(N.x + sway, N.y + bob, N.z + Math.cos(M.t * 0.41) * 0.3); g.rotation.set(Math.sin(M.t * 0.7) * 0.03, N.h + Math.sin(M.t * 0.23) * 0.05, Math.sin(M.t * 0.6) * 0.035);
    try { N.rig.update(dt, { rpm: 1, coll: 0.62, night: true, fx: M.fx }); } catch (e) {}
    for (const k of ['snd', 'snd2']) if (N[k]) try { N[k].set({ x: g.position.x, y: g.position.y, z: g.position.z }); } catch (e) {}
    // the searchlight on the floor round the POD
    const on = N.st === 'hover' && M.phase !== 'off'; N.beam.visible = on; N.spot.visible = on;
    if (on) { const top = heliAnchor('nose', _hp); const tx2 = Math.sin(M.t * 0.3) * 1.2, tz = GZ + Math.cos(M.t * 0.27) * 1.2, L = hyp(top[0] - tx2, top[1], top[2] - tz); vecs(M.H.T);
      N.beam.position.set(top[0], top[1] - 0.4, top[2]); _v1.set(tx2 - top[0], -top[1], tz - top[2]).normalize(); N.beam.quaternion.setFromUnitVectors(_v2.set(0, -1, 0), _v1); N.beam.scale.set(1, L, 1); N.spot.position.set(tx2, 0.04, tz); }
    slingsTick(dt); hadarTick(dt); }
  function slingsTick(dt) { const N = M.heli; if (!N || !M.pod) return; const show = M.phase === 'hook' || M.phase === 'done' || (M.phase === 'blow' && N.st === 'hover'); vecs(M.H.T);
    const hk = heliAnchor('hook', [0, 0, 0]); M.pod.group.updateMatrixWorld(true);
    for (let i = 0; i < 4; i++) { const s = N.slings[i]; s.m.visible = show; if (!show) continue; let ex, ey, ez;
      if (s.clip && M.pod.rings && M.pod.rings[M._ringIx[i]]) { M.pod.rings[M._ringIx[i]].getWorldPosition(_v2); ex = _v2.x; ey = _v2.y; ez = _v2.z; }
      else { const r = RINGS[i], sw = Math.sin(M.t * 1.3 + s.sw) * 0.25; ex = r[0] * 1.25 + sw; ey = LIFT + POD_S + 1.15 + Math.sin(M.t * 2 + i) * 0.05; ez = GZ + r[1] * 1.25 + Math.cos(M.t * 1.1 + s.sw) * 0.25; }
      const sx = hk[0] + RINGS[i][0] * 0.12, sy = hk[1], sz = hk[2] + RINGS[i][1] * 0.12, dx = ex - sx, dy = ey - sy, dz = ez - sz, L = hyp(dx, dy, dz);
      s.m.position.set(sx, sy, sz); _v1.set(dx / L, dy / L, dz / L); s.m.quaternion.setFromUnitVectors(_v2.set(0, 1, 0), _v1); s.m.scale.set(1, L, 1); } }
  // Hadar on the door gun: during the hook he takes a Gardener every few seconds (a scripted shot with a tracer from the door)
  function hadarTick(dt) { const N = M.heli; if (!N || N.st !== 'hover' || M.phase !== 'hook' || M._film) return; N.shootT -= dt; if (N.shootT > 0) return; N.shootT = (M.T.fast ? 0.8 : 2.6) + rnd();
    let best = null, bd = 1e9; for (const a of HGun.actors()) { if (!a.alive || a.team === 0 || a.hostile === false || a.enter) continue; const d = hyp(a.x, a.z - GZ); if (d < bd) { bd = d; best = a; } } if (!best) return;
    const f = heliAnchor('doorL', [0, 0, 0]); const hp0 = best.hp; let hit = false; try { hit = HGun.shot(f, best, { by: 'hadar', dmg: 70, tracer: true }); } catch (e) {} N.shots++;
    if (best.alive && best.hp < hp0 && best.hp <= 1.01) { try { best.kill(); } catch (e) {} }
    if (!best.alive) { N.kills++; if (N.kills <= 3) RUN2.push([['radio', 'hadar', 'oc_hd' + N.kills]]); } void hit; }

  /* ---- the boss's armour: plates on his chest and shoulders (rigid, on his bones) that fly off when HGun breaks the armour */
  function bossPlates(T, K, a) { if (!a || !a.rig || !a.rig.mesh || !a.rig.mesh.skeleton) return null; const bones = a.rig.mesh.skeleton.bones, BN = (window.HModels && HModels.BONES) || { spine: 2, uArmL: 4, uArmR: 6 };
    if (!M._plateGeo) { const g = K.geo(); g.col('#3a3e46').rm(0.35, 0.85).box(0, -0.18, 0, 0.5, 0.42, 0.06).col('#6a1aa8').rm(0.4, 0.3, 0.6, 0).box(0, 0.05, 0.035, 0.12, 0.05, 0.01); M._plateGeo = g.build(); const s = K.geo(); s.col('#3a3e46').rm(0.35, 0.85).sph(0, 0, 0, 0.14, 0.09, 0.16, 8, 4, { t1: PI / 2 }); M._padGeo = s.build(); M._dispose.push(M._plateGeo, M._padGeo); }
    const add = (bone, geo, x, y, z) => { if (!bone) return null; const m = K.mesh(geo, 'paint'); m.position.set(x, y, z); bone.add(m); return m; };
    return [add(bones[BN.spine], M._plateGeo, 0, 0.36, 0.17), add(bones[BN.spine], M._plateGeo, 0, 0.36, -0.15), add(bones[BN.uArmL], M._padGeo, 0, 0.02, 0), add(bones[BN.uArmR], M._padGeo, 0, 0.02, 0)].filter(Boolean); }
  function platesOff() { const B0 = M.boss; if (!B0 || !B0.plates) return; for (const p of B0.plates) { if (!p.visible) continue; p.visible = false; p.getWorldPosition(_v1 || (vecs(M.H.T), _v1)); try { M.fx.burst('debris', _v1.x, _v1.y, _v1.z, { n: 10, speed: 3.4, floor: 0 }); M.fx.burst('spark', _v1.x, _v1.y, _v1.z, { n: 8 }); } catch (e) {} } sfx('hitMetal', { x: B0.a.x, y: 1.4, z: B0.a.z, vol: 1 }, 'hitConcrete'); }
  function platesFree() { const B0 = M.boss; if (!B0 || !B0.plates) return; for (const p of B0.plates) { try { if (p.parent) p.parent.remove(p); } catch (e) {} } B0.plates = null; }

  /* ================================================================ the script: approach -> party -> greenhouse -> hack -> alarm -> boss -> charges -> blow -> hook */
  const PHASES = ['approach', 'party', 'greenhouse', 'hack', 'alarm', 'boss', 'charges', 'blow', 'hook'];
  const ENTRY = {
    approach: [[33, 85, -16, PI], [35, 85, -16, PI], [33, 87.5, -16, PI], [35, 87.5, -16, PI]],
    party: [[22, -9, 0, -PI / 2], [24, -9, 0, -PI / 2], [22, -7.6, 0, -PI / 2], [24, -7.6, 0, -PI / 2]],
    greenhouse: [[-0.6, -17.6, 0, PI], [0.6, -17.6, 0, PI], [-0.6, -16.2, 0, PI], [0.6, -16.2, 0, PI]],
    hack: [[-1.2, -35.5, 0, PI], [1.2, -35.5, 0, PI], [-2.8, -35.4, 0, PI], [2.8, -35.4, 0, PI]],
    boss: [[-2.5, -23.8, 0, PI], [2.5, -23.8, 0, PI], [-5.5, -24, 0, PI], [5.5, -24, 0, PI]],
    charges: [[5.1, -29.0, 0, -PI / 2], [5.1, -31.0, 0, -PI / 2], [-5.1, -29.0, 0, PI / 2], [-5.1, -31.0, 0, PI / 2]],
    hook: [[-2.5, -23.8, 0, PI], [2.5, -23.8, 0, PI], [-2.5, -35.6, 0, 0], [2.5, -35.6, 0, 0]],
  };
  ENTRY.alarm = ENTRY.hack; ENTRY.blow = ENTRY.hook;
  const CAM = {
    est: { pos: [62, 2, 128], look: [4, -4, 10], fov: 42, ease: 0 }, gardens: { pos: [40, -9.5, 58], look: [4, -9.5, 30], fov: 52 }, door: { pos: [24.5, SVC + 1.7, 20], look: [19, SVC + 1.3, 14], fov: 46 },
    kitchen: { pos: [14.6, SVC + 1.8, 12.8], look: [8, SVC + 1.0, 8], fov: 52 }, front: { pos: [-42, SVC + 2.2, 9], look: [-26, SVC + 1.6, 0], fov: 50 },
    party: { pos: [11, 2.5, -1.2], look: [-6, 1.1, -3], fov: 56 }, bar: { pos: [-12.6, 1.65, 1.2], look: [-16.8, 1.25, 6.2], fov: 44 }, dj: { pos: [4, 1.8, 2.5], look: [14.4, 1.9, 0], fov: 44 },
    bridge: { pos: [3.5, 1.8, -8.5], look: [0, 1.3, -14], fov: 50 }, gh: { pos: [12.6, 2.6, -22.6], look: [-2, 1.2, -33], fov: 56 }, pod: { pos: [4.6, 1.6, -25.2], look: [0, 1.5, -30], fov: 50 },
    console: { pos: [2.4, 1.7, -33.6], look: [0, 1.0, -36.8], fov: 46 }, catwalk: { pos: [5.2, 5.9, -24.6], look: [-4, 4.6, -34.5], fov: 54 }, roof: { pos: [9.5, 1.1, -21.8], look: [0, 7.6, -30], fov: 62 },
    heli: { pos: [-13, 2.2, -46], look: [0, 20.5, -30], fov: 42 }, hook: { pos: [4.4, 3.9, -25.6], look: [0, 2.6, -30], fov: 52 }, outside: { pos: [34, 14, -8], look: [0, 4, -30], fov: 50 },
  };
  const NQ = (h, m, l) => (M.q === 'high' ? h : M.q === 'med' ? m : l);
  M.stats = {};

  /* ---- the objective box */
  M._obj = function () { if (!HGun.active) return; const ph = M.phase, L = [], tc = touch(), title = tx('oc_o_title'); let at = null, r = 1.4;
    const quietLine = () => L.push({ t: tx(M.loud ? 'oc_o_loud' : 'oc_o_quiet'), done: M.loud });
    if (ph === 'approach') { if (M._ap === 0) { L.push({ t: tx('oc_o_path'), cur: true }); at = [19, SVC, 15.4]; r = 1.8; } else { L.push({ t: tx('oc_o_svc'), done: true }); L.push({ t: tx('oc_o_stair'), cur: true }); at = [23, 0, -11]; r = 1.6; }
      const n = HGun.count('app') + HGun.count('svc'); if (M.loud && n > 0) L.push({ t: tx('oc_o_left', { n }) }); quietLine(); }
    else if (ph === 'party') { const P0 = M.party || {};
      if (!M.card) { if (M.loud) { L.push({ t: tx('oc_o_clearP', { n: roomCount() }), cur: true }); } else { L.push({ t: tx('oc_o_party'), cur: true }); const c = HGun.actors('captain')[0]; if (c) at = [c.x, 0, c.z - 0.7]; } }
      else { L.push({ t: tx(M.loud ? 'oc_o_clearP' : 'oc_o_party', { n: 0 }), done: true }); if (!P0.swiped) { L.push({ t: tx('oc_o_bridge'), cur: true }); if (M.loud && roomCount() > 0) L.push({ t: tx('oc_o_left', { n: roomCount() }) }); at = [0, 0, -11.0]; } else { L.push({ t: tx('oc_o_gh'), cur: true }); at = [0, 0, -18]; } }
      quietLine(); }
    else if (ph === 'greenhouse') { L.push({ t: tx('oc_o_gh'), cur: true }); const n = hostiles(); if (M.loud && n > 0) L.push({ t: tx('oc_o_left', { n }) }); at = [0, 0, -35.6]; quietLine(); }
    else if (ph === 'hack') { L.push({ t: tx('oc_o_hack'), cur: true }); if (M._hackFb) L.push({ t: tx(tc ? 'oc_o_holdt' : 'oc_o_hold') }); at = M._hackFb ? [0, 0, -35.6] : null; }
    else if (ph === 'alarm') { L.push({ t: tx('oc_o_alarm', { n: HGun.count() }), cur: true }); }
    else if (ph === 'boss') { L.push({ t: tx('oc_o_boss'), cur: true }); const n = HGun.count() - HGun.count('boss'); if (n > 0) L.push({ t: tx('oc_o_left', { n }) }); }
    else if (ph === 'charges') { const C0 = M.ch || { n: 0 }; if (C0.n < 4) { L.push({ t: tx('oc_o_charges', { n: C0.n }), cur: true }); const nx = nextCharge(); if (nx >= 0) { const u = chargeUseAt(nx); at = [u[0], CAT, u[1]]; r = 1.0; } }
      else { L.push({ t: tx('oc_o_charges', { n: 4 }), done: true }); L.push({ t: tx('oc_o_off'), cur: true }); at = [M.ch.offX || 7.4, 0, GZ]; r = 1.6; } }
    else if (ph === 'hook') { const K0 = M.hk || { n: 0 }; if (K0.n < 4) { L.push({ t: tx('oc_o_hook', { n: K0.n }), cur: true }); const nx = nextClip(); if (nx >= 0) { at = [RINGS[nx][0] * 0.8, LIFT + POD_S, GZ + RINGS[nx][1] * 0.8]; r = 0.6; } const n = HGun.count(); if (n > 0) L.push({ t: tx('oc_o_left', { n }) }); }
      else { const g = gathered(); L.push({ t: tx('oc_o_hook', { n: 4 }), done: true }); L.push({ t: tx('oc_o_roof', { n: g[0], m: g[1] }), cur: true }); at = [0, LIFT + POD_S, GZ]; r = 0.9; } }
    else if (ph === 'blow') { L.push({ t: tx('oc_o_charges', { n: 4 }), done: true }); }
    HGun.objective({ title, lines: L, at, r }); M._objK = objKey(); };
  const objKey = () => M.phase + '|' + (M._ap | 0) + '|' + (M.loud ? 1 : 0) + '|' + (M.card ? 1 : 0) + '|' + (M.party && M.party.swiped ? 1 : 0) + '|' + HGun.count() + '|' + (M._hackFb ? 1 : 0) + '|' + (M.ch ? M.ch.n : '') + '|' + (M.hk ? M.hk.n + '/' + gathered()[0] : '') + lang();
  const hostiles = () => { let n = 0; for (const a of HGun.actors()) if (a.hostile !== false) n++; return n; };
  const roomCount = () => HGun.count('captain') + HGun.count('bridge') + HGun.count('party');

  /* ---- entering a phase (fresh, as a retry from the snapshot, or a jump from goto) */
  function enter(ph, how) { M.phase = ph; HGun.goto(ph); M._pt = 0; if (how !== 'retry') { RUN.stop(); RUN2.stop(); } ui.skip(false); if (ph !== 'boss') ui.bar(false, 1);
    const F = ENTER[ph]; if (F) F(how); doorsApply(); try { M._obj(); } catch (e) { console.error(e); } }
  const snap = () => { try { M._snap = HGun.snapshot(); M._snapDoors = {}; for (const k in M.doors) M._snapDoors[k] = M.doors[k].open; } catch (e) {} };
  function placeCrew(ph) { const P = ENTRY[ph]; HGun.members().forEach((m, i) => { const p = P[i % P.length]; try { HGun.teleport(m.id, p[0], p[1], p[2], p[3]); } catch (e) {} }); }
  const sp = (o, tag) => HGun.spawn(Object.assign({ tag }, o));
  function zoneOnce(box, fn) { const z = HGun.zone(box, fn, { once: true }); M._zones.push(z); return z; }
  function clearZones() { for (const z of M._zones) { try { z.remove(); } catch (e) {} } M._zones = []; }
  function useAdd(o) { const u = HGun.use(o); M._uses.push(u); return u; }
  function clearUses() { for (const u of M._uses) { try { u.remove(); } catch (e) {} } M._uses = []; }
  // the doors the phase wants (a retry puts the art back to the snapshot's state; HGun restores the solids)
  function doorsApply() { const D = M.doors; if (!D) return; const ph = PHASES.indexOf(M.phase);
    const want = { svc: ph >= 1 || M._ap >= 1 || M.loud, bridge: ph >= 2 || !!(M.party && M.party.swiped), north: ph >= 4, east: ph >= 5 || !!M._w3, west: ph >= 5 || !!M._w3 };
    for (const k in want) if (want[k] && !D[k].open) doorOpen(k); }
  function peaceFor() { const ph = PHASES.indexOf(M.phase), on = ph <= 3 && !M.loud; HGun.peace(on); if (!on) HGun.alert(null); }

  const ENTER = {
    approach(how) { M._ap = 0; HGun.peace(!M.loud);
      if (how !== 'retry') { spawnApproach(); dialogueZones(); }
      if (how === 'retry') { peaceFor(); if (M._ap === 0 && !M.loud) dialogueZones(); return; }
      ui.chip(true, M.loud); music('la_orchid', 0); muffle(0.85, 0.1); snap();
      if (how === 'jump' || M.T.fast || M.T.bot || M._seen) { ui.wave(tx('oc_wApp'), tx('oc_wAppS'), 2.6); return; }
      // the intro: NESHER pulls away over the canyon, the title, the four in their jackets on the path
      HGun.freeze(true); ui.film(true); M._film = true; ui.card(true, tx('oc_title'), tx('oc_sub')); heliAt('leave');
      ui.skip(true, () => introDone(true));
      HGun.cam((dt, cam) => { const k = M._pt, a = 0.42 - k * 0.012; cam.position.set(34 + Math.sin(a) * 15, -13.4 + k * 0.05, 87 + Math.cos(a) * 15); cam.lookAt(28 - k * 0.6, -11 + k * 0.25, 60 - k * 1.2); cam.fov = 50; cam.updateProjectionMatrix(); });
      RUN.run([['wait', 3.4], ['fn', () => ui.card(false)], ['radio', 'ido', 'oc_i1'], ['radio', 'hadar', 'oc_i2'], ['say', 'dolev', 'oc_i3'], ['say', 'gefen', 'oc_i4'],
        ['fn', () => HGun.cam(CAM.est)], ['say', 'yoav', 'oc_i5'], ['say', 'nehorai', 'oc_i6'], ['say', 'dolev', 'oc_i7'], ['pa', 'oc_i8'], ['say', 'gefen', 'oc_i9'], ['fn', () => introDone(false)]]); },
    party(how) { M._ap = 2; if (how === 'jump') placeCrew('party');
      if (how === 'retry') { peaceFor(); partyUses(); if (M.party && M.party.swiped) bridgeZone(); return; }
      M.party = { swiped: false, spill: null, card: null, t: 0, rec: false }; spawnParty(); partyUses(); peaceFor();
      ui.wave(tx('oc_wParty'), tx('oc_wPartyS'), 2.8); muffle(0, 1.2); music(M.loud ? 'la_fight' : 'la_orchid', M.loud ? 2 : 1);
      if (M.loud) { partyLoudWave(); RUN.run([['pa', 'oc_d3'], ['say', 'nehorai', 'oc_p3']]); }
      else RUN.run([['say', 'dj', 'oc_p1'], ['pa', 'oc_p2'], ['say', 'yoav', 'oc_p3'], ['say', 'nehorai', 'oc_p4'], ['say', 'gefen', 'oc_p5'], ['say', 'dolev', 'oc_p6']]);
      snap(); },
    greenhouse(how) { if (how === 'jump') placeCrew('greenhouse');
      if (how === 'retry') { peaceFor(); ghUses(); return; }
      spawnGh(); ghUses(); peaceFor(); ui.wave(tx('oc_wGh'), tx('oc_wGhS'), 2.8); if (!M.loud) muffle(0.55, 1);
      RUN.run([['say', 'nehorai', 'oc_gh1'], ['say', 'yoav', 'oc_gh2'], ['say', 'dolev', 'oc_gh3'], ['say', 'gefen', 'oc_gh4'], ['say', 'yoav', 'oc_gh5'], ['radio', 'ido', 'oc_gh6'], ['say', 'dolev', 'oc_gh7']]);
      snap(); },
    hack(how) { if (how === 'jump') { placeCrew('hack'); HGun.win(); }
      M._hackFb = false; M._hackRes = null; peaceFor();
      if (how === 'retry') { hackStart(true); return; }
      snap(); hackStart(false); },
    alarm(how) { if (how === 'jump') placeCrew('alarm'); M._w2 = false; M._w3 = false; M._wT = 0; peaceFor(); alarmLook(true);
      if (how === 'retry') { for (const p of M.art.rappelPanes) p.mesh.visible = true; ropesShow(false); return; }
      if (!M.loud) goLoud('alarm'); M._musicLoud = true; music('la_fight', 2); crowdPanic('alarm'); crowdClear(); doorOpen('north');
      ui.wave(tx('oc_wAlarm'), tx('oc_wAlarmS'), 2.8); for (const p of M.art.rappelPanes) p.mesh.visible = true;
      const W = [{ kind: 'gardener', ai: 'cover' }, { kind: 'gardener', ai: 'rush' }, { kind: 'gardener', ai: 'flank' }, { kind: 'gardener', ai: 'cover' }, { kind: 'gardener', ai: 'rush' }, { kind: 'gardener', ai: 'cover' }].slice(0, NQ(6, 5, 4));
      HGun.wave(W, { from: [[0, 0, -41.4], [0, 0, -19.5]], tag: 'alarm', gap: 0.9 });
      RUN.run([['pa', 'oc_a7'], ['say', 'gefen', 'oc_h5'], ['say', 'dolev', 'oc_h6'], ['say', 'yoav', 'oc_h7'], ['radio', 'ido', 'oc_h8'], ['wait', 4], ['radio', 'ido', 'oc_a4'], ['say', 'dolev', 'oc_a5']]);
      snap(); },
    boss(how) { if (how === 'jump') placeCrew('boss'); peaceFor(); alarmLook(true); M._addT = 14; M._adds = 0; M._barkT = 6;
      if (how === 'retry') { bossFind(); return; }
      M.boss = null; ui.wave(tx('oc_wBoss'), tx('oc_wBossS'), 3); music('la_fight', 3); doorOpen('north'); doorOpen('east');
      bossSpawn(); RUN.run([['pa', 'oc_x0'], ['say', 'head', 'oc_x1'], ['say', 'dolev', 'oc_x2'], ['say', 'yoav', 'oc_x3'], ['say', 'gefen', 'oc_x4']]); snap(); },
    charges(how) { if (how === 'jump') placeCrew('charges'); peaceFor(); alarmLook(true); ui.bar(false, 1);
      if (how === 'retry') { const C0 = M.ch; if (C0) { for (let i = 0; i < 4; i++) { M.charges[i].on = !!C0.done[i]; M.charges[i].m.visible = !!C0.done[i]; } C0.n = C0.done.filter(Boolean).length; M._fuse = undefined; } chargeUses(); return; }
      M.ch = { n: 0, done: [false, false, false, false], wave: false, offX: 7.4 }; M._fuse = undefined; for (const c of M.charges) { c.on = false; c.m.visible = false; }
      ui.wave(tx('oc_wCh'), tx('oc_wChS'), 2.6); music('la_fight', 1); chargeUses();
      RUN.run([['say', 'yoav', 'oc_c0'], ['say', 'dolev', 'oc_cD']]); snap(); },
    blow(how) { if (how === 'jump') { placeCrew('blow'); for (const c of M.charges) { c.on = true; c.m.visible = true; } } alarmLook(false); blowStart(); },
    hook(how) { if (how === 'jump') { placeCrew('hook'); roofOpen(true); for (const c of M.charges) c.m.visible = false; } peaceFor(); alarmLook(false);
      if (M.heli && M.heli.st === 'off') heliAt('hover'); else if (M.heli && M.heli.st === 'arrive') { M.heli.st = 'hover'; M.heli.x = 0; M.heli.y = 24; M.heli.z = GZ; }
      if (how === 'retry') { hookUses(); return; }
      M.hk = { n: 0, done: [false, false, false, false], w: 0, fin: null, held: false }; for (const s of M.heli.slings) s.clip = false; music('la_heist', 2); M._musicLoud = true;
      ui.wave(tx('oc_wHook'), tx('oc_wHookS'), 2.6); hookUses(); M._hwT = 6;
      RUN.run([['say', 'yoav', 'oc_k0'], ['radio', 'hadar', 'oc_kH'], ['say', 'dolev', 'oc_kD'], ['radio', 'ido', 'oc_kI']]); snap(); },
  };

  /* ---- approach: three calm Gardeners in the gardens, the lines on the way, the service door */
  function spawnApproach() {
    sp({ kind: 'gardener', ai: 'patrol', x: 4, z: 45.5, y: -9, h: PI / 2, hostile: false, path: [[-2, 45.5, -9], [24, 45.5, -9]] }, 'app');
    sp({ kind: 'gardener', ai: 'guard', x: 27.6, z: 64.6, y: -13, h: 0.3, hostile: false }, 'app');
    sp({ kind: 'gardener', ai: 'guard', x: 21.6, z: 15.6, y: SVC, h: 0.5, hostile: false }, 'svc'); }
  function dialogueZones() { clearZones();
    zoneOnce([20, 58, 44, 70, -13.5, -11], () => { if (!M.loud) RUN2.push([['say', 'gard', 'oc_g1'], ['say', 'gefen', 'oc_g2'], ['say', 'yoav', 'oc_g3']]); });
    zoneOnce([-4, 34, 30, 47.5, -9.5, -7], () => { if (!M.loud) RUN2.push([['say', 'nehorai', 'oc_g4'], ['say', 'dolev', 'oc_g5'], ['say', 'gefen', 'oc_g6']]); });
    zoneOnce([14, 14.2, 26, 21, SVC - 0.5, SVC + 2], () => svcDoor());
    zoneOnce([4, 2.2, 16, 14, SVC - 0.5, SVC + 2], () => { if (!M.loud && M.crowd && M.crowd.chef && M.crowd.chef.st === 'idle') RUN2.push([['say', 'chef', 'oc_k1'], ['say', 'dolev', 'oc_k2'], ['say', 'yoav', 'oc_k3']]); });
    zoneOnce([4, -2, 20, 2, SVC - 0.5, SVC + 2], () => { if (!M.loud) RUN2.push([['say', 'nehorai', 'oc_w1'], ['say', 'dolev', 'oc_w2']]); });
    zoneOnce([21, -3.5, 25, 2, SVC - 0.5, SVC + 2], () => { if (!M.loud) RUN2.push([['say', 'yoav', 'oc_st1']]); });
    zoneOnce([18.2, -12, 26, 10, -0.6, 2.2], () => { if (M.phase === 'approach') enter('party', 'fresh'); });
    zoneOnce([-26, -12, 18, 10, -0.6, 2.2], () => { if (M.phase === 'approach') enter('party', 'fresh'); }); }
  function svcDoor() { if (M._ap >= 1 || M.phase !== 'approach') return;
    if (M.loud || HGun.count('svc') === 0) { M._ap = 1; doorOpen('svc'); M._obj(); return; }
    const g = HGun.actors('svc')[0]; M._svcTalk = true;
    RUN.run([['say', 'gard', 'oc_s1'], ['say', 'yoav', 'oc_s2'], ['say', 'gard', 'oc_s3'], ['say', 'gefen', 'oc_s4'], ['say', 'gard', 'oc_s5'],
      ['fn', () => { M._svcTalk = false; if (M.phase !== 'approach') return; M._ap = 1; doorOpen('svc'); M._obj(); try { if (g && g.alive && !M.loud) g.goto(23.4, 16.6, SVC, { run: false }); } catch (e) {} }]]); }
  function introDone(skip) { if (M.phase !== 'approach' || !M._film) return; RUN.stop(); M._film = false; ui.card(false); ui.film(false); ui.skip(false); HGun.cam(null); HGun.freeze(false); M._seen = true;
    if (skip) { try { if (kit() && HLAKit.sayClear) HLAKit.sayClear(); } catch (e) {} } ui.wave(tx('oc_wApp'), tx('oc_wAppS'), 2.6); M._obj(); }
  function approachLoud() { HGun.wave([{ kind: 'gardener', ai: 'rush' }, { kind: 'gardener', ai: 'cover' }, { kind: 'gardenerTac', ai: 'flank' }].slice(0, NQ(3, 3, 2)), { from: [[-30, SVC, 18], [-40, SVC, 0], [24, SVC, 22]], tag: 'app', delay: 2, gap: 1.2 });
    if (M._ap === 0) { M._ap = 1; doorOpen('svc'); } }

  /* ---- the party: the shift lead's card (spill a drink) or a loud fight; the bridge's card reader */
  function spawnParty() {
    sp({ kind: 'gardener', ai: 'guard', x: -16.8, z: 5.25, y: 0, h: PI, hostile: false }, 'captain');
    sp({ kind: 'gardener', ai: 'guard', x: -2.6, z: -10.9, y: 0, h: 0, hostile: false }, 'bridge'); sp({ kind: 'gardener', ai: 'guard', x: 2.6, z: -10.9, y: 0, h: 0, hostile: false }, 'bridge');
    sp({ kind: 'gardener', ai: 'patrol', x: -18, z: 14, y: 0, h: PI / 2, hostile: false, path: [[-20, 14, 0], [12, 14.5, 0]] }, 'party');
    if (M.q !== 'low') sp({ kind: 'gardener', ai: 'guard', x: -13.4, z: -3.4, y: 0, h: 0.6, hostile: false }, 'party'); }
  function partyLoudWave() { HGun.wave([{ kind: 'gardener', ai: 'rush' }, { kind: 'gardener', ai: 'cover' }, { kind: 'gardenerTac', ai: 'flank' }, { kind: 'gardener', ai: 'cover' }].slice(0, NQ(4, 3, 2)), { from: [[-10, SVC, 9], [-22, 0, 16.5]], tag: 'party', delay: 3, gap: 1.4 }); }
  function partyUses() { const P0 = M.party; if (!P0) return; for (const u of M._uses) { try { u.remove(); } catch (e) {} } M._uses = [];
    if (!M.card) { const c = HGun.actors('captain')[0]; if (c) P0.spill = useAdd({ x: c.x, y: 0, z: c.z - 0.75, r: 1.3, label: tx('oc_uSpill'), hold: 0.4, once: true, can: () => !M.loud && !M.card, onUse: m => spill(m) }); }
    if (!P0.swiped) P0.card = useAdd({ x: 0, y: 0, z: -11.0, r: 1.4, label: tx('oc_uCard'), hold: 0.6, once: true, can: () => M.card && (!M.loud || roomCount() === 0), onUse: m => swipe(m) }); }
  function spill(m) { if (M.card) return; const c = HGun.actors('captain')[0]; M.stats.card = 'spill';
    try { if (M.fx && c) M.fx.burst('water', c.x, 1.25, c.z - 0.2, { n: 14, speed: 1.6, color: '#7cff6a', floor: 0 }); } catch (e) {} sfx('hitGlass', { x: c ? c.x : -16.8, y: 1.2, z: c ? c.z : 5.2, vol: 0.5 });
    const who = m && m.id ? m.id : 'gefen'; RUN.run([['say', who === 'gefen' ? 'gefen' : who, 'oc_c1'], ['say', 'gard', 'oc_c2'], ['say', who === 'gefen' ? 'gefen' : who, 'oc_c3'],
      ['fn', () => { M.card = true; ui.flash(tx('oc_flCard'), 1.4); M._obj(); }], ['wait', 2], ['fn', () => { if (!M.loud && M.party && !M.party.rec) { M.party.rec = true; RUN2.push([['say', 'guestW', 'oc_r1'], ['say', 'gefen', 'oc_r2']]); } }]]); }
  function swipe() { const P0 = M.party; if (!P0 || P0.swiped) return; sfx('vaultClamp', { x: 0, y: 1.2, z: -12, vol: 0.5 });
    const open = () => { P0.swiped = true; doorOpen('bridge'); M._obj(); bridgeZone(); };
    if (M.loud || HGun.count('bridge') === 0) { open(); return; }
    RUN.run([['say', 'gard', 'oc_b1'], ['say', 'dolev', 'oc_b2'], ['say', 'gard', 'oc_b3'], ['fn', () => { open(); for (const a of HGun.actors('bridge')) { try { a.goto(a.x < 0 ? -5.2 : 5.2, -10.2, 0, { run: false }); } catch (e) {} } }]]); }

  function bridgeZone() { zoneOnce([-1.6, -21, 1.6, -13.2, -0.6, 2.2], () => { if (M.phase === 'party') enter('greenhouse', 'fresh'); }); }

  /* ---- the greenhouse: two calm Gardeners among the benches, the console */
  function spawnGh() { sp({ kind: 'gardener', ai: 'guard', x: -11.6, z: -32.8, y: 0, h: PI / 2, hostile: false }, 'gh');
    if (M.q !== 'low') sp({ kind: 'gardener', ai: 'guard', x: 5.5, z: -38.2, y: 0, h: 0, hostile: false }, 'gh'); }
  function ghUses() { clearUses(); useAdd({ x: 0, y: 0, z: -35.6, r: 1.3, label: tx('oc_uConsole'), hold: 0.8, once: true, can: () => !M.loud || hostiles() === 0, onUse: () => { if (M.phase === 'greenhouse') enter('hack', 'fresh'); } }); }

  /* ---- the hack: HHack over a frozen world (nobody fights), or a 6 s hold at the console */
  function hackStart(retry) { clearUses(); HGun.cam(CAM.console); M._film = false;
    const can = window.HHack && HHack.start && !M.T.bot && !M.T.fast;
    if (!retry) RUN.run([['say', 'yoav', can ? 'oc_h0' : 'oc_hFb']]);
    if (can) { try { HGun.freeze(true); try { if (document.exitPointerLock) document.exitPointerLock(); } catch (e) {} M._hackOn = true;
        HHack.start({ container: M.H.stage, lang: lang(), onDone: r => { M._hackOn = false; hackDone(Object.assign({ fallback: false }, r || {})); } }); return; } catch (e) { console.warn('HOrchid: HHack', e); M._hackOn = false; HGun.freeze(false); } }
    M._hackFb = true; HGun.cam(null);
    useAdd({ x: 0, y: 0, z: -35.6, r: 1.4, label: tx('oc_uShort'), hold: 6, once: true, onUse: () => hackDone({ fallback: true }) }); M._obj(); }
  function hackDone(r) { if (M.phase !== 'hack' || M._hackRes) return; M._hackRes = r || { fallback: true }; M.stats.hack = { fallback: !!M._hackRes.fallback, misses: M._hackRes.misses | 0, perfect: !!M._hackRes.perfect };
    try { HGun.freeze(false); } catch (e) {} HGun.cam(CAM.pod); M.clamps.to = 1; sfx('vaultClamp', { x: 0, y: 0.5, z: GZ, vol: 1 }); ui.flash(tx('oc_flClamp'), 1.6);
    RUN.run([['say', 'yoav', 'oc_h1'], ['wait', 0.6], ['fn', () => { M.clamps.to = 0.25; M.clamps.mk = 1; sfx('vaultClamp', { x: 0, y: 0.5, z: GZ, vol: 1 }); sfx('alarmClub', { x: 0, y: 5, z: GZ }); alarmLook(true); }],
      ['say', 'yoav', 'oc_h2'], ['fn', () => HGun.cam(null)], ['pa', 'oc_h3'], ['pa', 'oc_h4'], ['fn', () => { if (M.phase === 'hack') enter('alarm', 'fresh'); }]]); }

  /* ---- the alarm: red beacons, three waves (suits, then tactical teams rappelling through the roof, then shields from the sides) */
  function alarmLook(on) { if (M.beaconG) M.beaconG.visible = !!on; if (!on) ui.red(0); if (on && !M._alarmSnd && PHASES.indexOf(M.phase) >= 3) { M._alarmSnd = loopH('alarmClub', { x: 0, y: 6, z: GZ, level: 0.5 }); } if (!on && M._alarmSnd) { try { M._alarmSnd.stop(0.8); } catch (e) {} M._alarmSnd = null; } }
  function alarmTick(dt) { M._wT += dt; const n = HGun.count();
    if (!M._w2 && (M._wT > 24 / FAST() || (n <= 2 && M._wT > 5))) { M._w2 = true; M._wT = 0;
      const k = NQ(4, 4, 2); for (let i = 0; i < k; i++) { const p = RAPPEL[i], roofY = RIDGE - Math.abs(p[1] - GZ) / 9 * (RIDGE - EAVE);
        sp({ kind: 'gardenerTac', ai: i % 2 ? 'flank' : 'rush', x: p[0], z: p[1], y: 0, h: p[0] < 0 ? PI / 2 : -PI / 2, enter: { kind: 'rappel', from: [p[0], roofY - 0.2, p[1]], t: 2.2 + i * 0.35 } }, 'alarm'); }
      for (const rp of M.art.rappelPanes) { if (!rp.mesh.visible) continue; rp.mesh.visible = false; glassRain({ x0: rp.x - 1.5, x1: rp.x + 1.5, z0: rp.z - 1.5, z1: rp.z + 1.5, y0: rp.y - 1, h: 2 }); }
      sfx('glassBig', { x: 0, y: 8, z: GZ, vol: 1 }); sprinklers(true); ropesShow(true); RUN2.push([['say', 'gefen', 'oc_a1'], ['say', 'yoav', 'oc_a2'], ['say', 'dolev', 'oc_a3']]); M._obj(); }
    else if (M._w2 && !M._w3 && (M._wT > 26 / FAST() || (n <= 2 && M._wT > 6))) { M._w3 = true; M._wT = 0; doorOpen('east');
      HGun.wave([{ kind: 'gardenerShield', ai: 'shield' }, { kind: 'gardenerTac', ai: 'rush' }, { kind: 'gardenerShield', ai: 'shield' }, { kind: 'gardenerTac', ai: 'flank' }, { kind: 'gardenerTac', ai: 'cover' }].slice(0, NQ(5, 4, 3)),
        { from: [[-17.4, 0, -30, PI / 2], [17.4, 0, -30, -PI / 2]], tag: 'alarm', gap: 1.1 }); ui.flash(tx('oc_a8'), 1.6); RUN2.push([['say', 'nehorai', 'oc_a8'], ['say', 'yoav', 'oc_a9']]); M._obj(); }
    else if (M._w3 && n === 0 && M._wT > 4 && !HGun.session.queue.length && !RUN.busy) enter('boss', 'fresh'); }

  /* ---- the Head Gardener: armour plates on his bones (they fly off at armorBreak), a minigun that chews the benches, adds from the side doors */
  const BOSS = { hp: 1100, armor: 700 };
  function bossSpawn() { const a = sp({ kind: 'headGardener', ai: 'heavy', weapon: 'MINIGUN', hp: BOSS.hp, armor: BOSS.armor, x: 0, z: -36.8, y: 0, h: 0, enter: { kind: 'run', from: [0, 0, -42.2], t: 3 } }, 'boss');
    M.boss = { a, plates: null, t: 0, broke: false, half: false, x7: false, b0: M.benchesBroken | 0 }; if (a) { M.boss.plates = bossPlates(M.H.T, kit(), a); try { a.armor0 = BOSS.armor; } catch (e) {} } }
  function bossFind() { const a = HGun.actors('boss')[0]; if (!a) return; const keep = M.boss || {}; platesFree(); M.boss = { a, plates: null, t: keep.t || 0, broke: false, half: !!keep.half, x7: !!keep.x7, b0: keep.b0 | 0 }; M.boss.plates = bossPlates(M.H.T, kit(), a); }
  function bossTick(dt) { const B0 = M.boss; if (!B0 || !B0.a) return; const a = B0.a; B0.t += dt;
    if (a.alive) { ui.bar(true, clamp(a.hp / BOSS.hp, 0, 1), clamp((a.armor || 0) / BOSS.armor, 0, 1));
      if ((M._barkT -= dt) <= 0) { M._barkT = rr(6.5, 9.5) / FAST(); bark('head', 'oc_xb' + (1 + (((M.t * 7) | 0) % 4))); }
      if (!B0.half && a.hp < BOSS.hp * 0.5) { B0.half = true; RUN2.push([['pa', 'oc_x6']]); }
      if (!B0.x7 && (M.benchesBroken | 0) > B0.b0) { B0.x7 = true; RUN2.push([['say', 'yoav', 'oc_x7']]); }
      // adds from the side doors while he lives
      M._addT -= dt; if (M._addT <= 0 && M._adds < NQ(3, 2, 1)) { M._addT = 18 / FAST(); M._adds++; HGun.wave([{ kind: 'gardenerTac', ai: 'flank' }, { kind: 'gardener', ai: 'rush' }], { from: [[-17.4, 0, -30, PI / 2], [17.4, 0, -30, -PI / 2]], tag: 'bossAdd', gap: 1.2 }); } }
    else { ui.bar(false, 0); if (!B0.down) { B0.down = true; B0.downT = M.t; } if (M.phase === 'boss' && HGun.count() === 0 && !RUN.busy && M.t - B0.downT > 2.5 / FAST()) enter('charges', 'fresh'); } }
  function bossArmorOff() { const B0 = M.boss; if (!B0 || B0.broke) return; B0.broke = true; M.stats.armorBroken = true; M.stats.armorT = +B0.t.toFixed(1); platesOff(); ui.flash(tx('oc_flArmor'), 1.6); RUN2.push([['say', 'nehorai', 'oc_x5']]); }

  /* ---- the charges: four holds on the catwalk's corner posts (the member kneels; HGun does that while a use is held), a 4 s fuse */
  const chargeUseAt = i => { const c = CHARGES[i]; return [c[0] + (c[0] < 0 ? 0.75 : -0.75), c[2]]; };
  function nextCharge() { const C0 = M.ch; if (!C0) return -1; let best = -1, bd = 1e9; const cur = HGun.current || (HGun.members()[0] || {}); for (let i = 0; i < 4; i++) { if (C0.done[i]) continue; const u = chargeUseAt(i), d = hyp(u[0] - (cur.x || 0), u[1] - (cur.z || 0)); if (d < bd) { bd = d; best = i; } } return best; }
  function chargeUses() { clearUses(); const C0 = M.ch; if (!C0) return; for (let i = 0; i < 4; i++) { if (C0.done[i]) continue; const u = chargeUseAt(i); useAdd({ x: u[0], y: CAT, z: u[1], r: 1.0, label: tx('oc_uCharge'), hold: 1.4, once: true, onUse: m => chargePlaced(i, m) }); } }
  function chargePlaced(i, m) { const C0 = M.ch; if (!C0 || C0.done[i]) return; C0.done[i] = true; C0.n++; const c = M.charges[i]; c.on = true; c.m.visible = true; const P = CHARGES[i];
    sfx('thermalBeep', { x: P[0], y: CAT + 1, z: P[2], vol: 1 }); ui.flash(tx('oc_flCharge', { n: C0.n }), 1.2); RUN2.push([['say', m && m.id ? m.id : 'dolev', 'oc_cn' + C0.n]]);
    if (C0.n === 2 && !C0.wave) { C0.wave = true; HGun.wave([{ kind: 'gardener', ai: 'rush' }, { kind: 'gardenerTac', ai: 'cover' }].slice(0, NQ(2, 2, 1)), { from: [[0, 0, -41.4], [0, 0, -19.5]], tag: 'charges', gap: 1 }); }
    if (C0.n >= 4) { M._fuse = 4; M._fuseBeep = 0; C0.offX = (m && m.x < 0) ? -7.4 : 7.4; RUN2.push([['pa', 'oc_cX']]); } M._obj(); }
  function fuseTick(dt) { if (M._fuse === undefined || M.phase !== 'charges') return; M._fuse -= dt; M._fuseBeep -= dt;
    if (M._fuseBeep <= 0) { M._fuseBeep = clamp(M._fuse / 8, 0.12, 0.5); for (const P of CHARGES) { sfx('thermalBeep', { x: P[0], y: CAT + 1, z: P[2], vol: 0.6 }); break; } }
    if (M._fuse <= 0) { M._fuse = undefined; enter('blow', 'fresh'); } }

  /* ---- the blow: four charges, the roof section falls in as glass, the night sky; NESHER comes down with its light */
  function roofOpen(on) { const m = M.art.roofHoleMesh; if (m) m.visible = !on; if (on) ropesShow(false); for (const rp of M.art.rappelPanes) if (Math.abs(rp.x) < 6) rp.mesh.visible = !on; M._roofOpen = !!on; }
  function blowStart() { clearUses(); M._film = true; ui.film(true); HGun.cam(CAM.roof); M._blowT = 0;
    for (const P of CHARGES) { try { HGun.explode(P[0], CAT + 0.95, P[2], { r: 3.4, dmg: 35 }); } catch (e) {} try { if (M.fx) M.fx.explosion(P[0], CAT + 0.95, P[2], { r: 3.5, big: true }); } catch (e) {} }
    for (const c of M.charges) { c.on = false; c.m.visible = false; } sfx('explBig', { x: 0, y: 6, z: GZ, vol: 1 }); sfx('glassBig', { x: 0, y: 8, z: GZ, vol: 1 }); sfx('metalGroan', { x: 0, y: 8, z: GZ, vol: 0.8 });
    roofOpen(true); try { if (M.fx) for (let i = 0; i < NQ(10, 6, 3); i++) M.fx.burst('glass', rr(-5.5, 5.5), rr(6.8, 8.8), GZ + rr(-5.5, 5.5), { n: NQ(26, 16, 8), speed: 2.6, floor: 0 }); } catch (e) {}
    try { if (M.fx) for (let i = 0; i < 4; i++) M.fx.burst('debris', rr(-5, 5), 7.5, GZ + rr(-5, 5), { n: 12, speed: 3, floor: 0 }); } catch (e) {}
    HGun.freeze(true); music('la_heist', 1); M._musicLoud = true; heliAt('arrive');
    RUN.run([['wait', 1.6], ['fn', () => HGun.cam(CAM.heli)], ['radio', 'ido', 'oc_l1'], ['until', () => !M.heli || M.heli.st === 'hover'], ['radio', 'hadar', 'oc_l2'], ['pa', 'oc_l3'],
      ['fn', () => { M._film = false; ui.film(false); HGun.cam(null); HGun.freeze(false); if (M.phase === 'blow') enter('hook', 'fresh'); }]]);
    ui.skip(!M.T.bot, () => { RUN.stop(); if (M.heli && M.heli.st === 'arrive') { M.heli.st = 'hover'; M.heli.x = 0; M.heli.y = 24; M.heli.z = GZ; } M._film = false; ui.film(false); HGun.cam(null); HGun.freeze(false); try { if (kit() && HLAKit.sayClear) HLAKit.sayClear(); } catch (e) {} if (M.phase === 'blow') enter('hook', 'fresh'); }); }

  /* ---- the hook: four slings to the POD's corner rings (holds on its roof), the last Gardeners, then everybody on the roof */
  function nextClip() { const K0 = M.hk; if (!K0) return -1; for (let i = 0; i < 4; i++) if (!K0.done[i]) return i; return -1; }
  function hookUses() { clearUses(); const K0 = M.hk; if (!K0) return; for (let i = 0; i < 4; i++) { if (K0.done[i]) continue; useAdd({ x: RINGS[i][0] * 0.8, y: LIFT + POD_S, z: GZ + RINGS[i][1] * 0.8, r: 0.75, label: tx('oc_uClip'), hold: 0.8, once: true, onUse: m => clipDone(i, m) }); } }
  function clipDone(i, m) { const K0 = M.hk; if (!K0 || K0.done[i]) return; K0.done[i] = true; K0.n++; M.heli.slings[i].clip = true; sfx('hookClunk', { x: RINGS[i][0], y: LIFT + POD_S, z: GZ + RINGS[i][1], vol: 1 });
    ui.flash(tx('oc_flClip', { n: K0.n }), 1.2); RUN2.push([['say', m && m.id ? m.id : 'yoav', 'oc_kc' + K0.n]]);
    if (K0.n >= 4) { roofHolds(true); } M._obj(); }
  const ROOF_SPOTS = [[-0.55, -0.55, PI * 0.75], [0.55, -0.55, -PI * 0.75], [0.55, 0.55, -PI * 0.25], [-0.55, 0.55, PI * 0.25]];
  function roofHolds(on) { const K0 = M.hk; if (!K0) return; K0.held = !!on; HGun.members().forEach((m, i) => { if (!m.ai) return; const s = ROOF_SPOTS[i % 4]; try { HGun.hold(m.id, on ? [s[0], LIFT + POD_S, GZ + s[1], s[2]] : null, { fight: true }); } catch (e) {} }); }
  function gathered() { const ms = HGun.members().filter(m => !m.down && !m.away); let n = 0; for (const m of ms) if (m.y > LIFT + POD_S - 0.35 && Math.abs(m.x) < 1.35 && Math.abs(m.z - GZ) < 1.35) n++; return [n, Math.max(1, ms.length)]; }
  function hookTick(dt) { const K0 = M.hk; if (!K0 || K0.fin) return;
    M._hwT -= dt; if (M._hwT <= 0 && K0.w < NQ(2, 2, 1)) { M._hwT = 22 / FAST(); K0.w++; HGun.wave([{ kind: 'gardenerTac', ai: 'rush' }, { kind: 'gardenerTac', ai: 'flank' }, { kind: 'gardener', ai: 'cover' }].slice(0, NQ(3, 2, 2)), { from: [[0, 0, -41.4], [-17.4, 0, -30, PI / 2], [17.4, 0, -30, -PI / 2]], tag: 'hook', gap: 1.2 }); }
    if (K0.n >= 4) { if (!K0.held) roofHolds(true); const g = gathered(); if (g[0] >= g[1] && !RUN.busy) hookFinale(); } }
  function hookFinale() { const K0 = M.hk; if (!K0 || K0.fin) return; K0.fin = { t: 0 }; try { HGun.win(); } catch (e) {} HGun.freeze(true); ui.film(true); M._film = true; HGun.peace(true); HGun.cam(CAM.hook);
    sfx('winch', { x: 0, y: 20, z: GZ, vol: 1 });
    RUN.run([['say', 'nehorai', 'oc_f1'], ['say', 'gefen', 'oc_f2'], ['fn', () => { sfx('cableStrain', { x: 0, y: 4, z: GZ, vol: 1 }); HGun.cam(CAM.outside); }], ['wait', 1.4], ['fn', () => finish(true)]]); }

  /* ---- per-frame */
  function phaseTick(dt) { const ph = M.phase; M._pt += dt;
    if (ph === 'party' && M.party) { M.party.t += dt; if (M.loud && !M.card && roomCount() === 0 && !RUN.busy) { M.card = true; M.stats.card = 'taken'; ui.flash(tx('oc_flCard'), 1.4); RUN2.push([['say', 'nehorai', 'oc_card2']]); }
      if (!M.loud && !M.party.rec && M.party.t > 38 / FAST() && !RUN.busy) { M.party.rec = true; RUN2.push([['say', 'guestW', 'oc_r1'], ['say', 'gefen', 'oc_r2']]); } }
    else if (ph === 'alarm') alarmTick(dt);
    else if (ph === 'charges') fuseTick(dt);
    else if (ph === 'hook') hookTick(dt);
    const k = objKey(); if (k !== M._objK) try { M._obj(); } catch (e) {} }

  function update(dt) { if (!M.active) return; M.t += dt;
    try { const G = HGun.T; if (M.T.fast) { G.fast = true; if (HLAKit.T) HLAKit.T.fast = true; } if (M.T.bot) G.bot = true; if (M.T.god) G.god = true; } catch (e) {}
    RUN.tick(dt); RUN2.tick(dt); ui.tick(dt);
    whereTick(dt); crowdTick(dt); clubTick(dt); ghTick(dt); doorsTick(dt); clampsTick(dt); chargesTick(dt); heliTick(dt); ropesTick(dt); bossTick(dt); phaseTick(dt);
    if (M._retryT > 0) { M._retryT -= dt; if (M._retryT <= 0) M.retry(); }
    if (M._doneT !== undefined) { M._doneT -= dt; if (M._doneT <= 0) { M._doneT = undefined; const o = M.o, res = M.result; M.close({ black: true }); if (o && o.onDone) { try { o.onDone(res); } catch (e) { console.error(e); } } else try { HHud.fade(0, 0.6); } catch (e) {} } } }

  const nearClub = ev => ev && ev.y > SVC - 1.5 && ev.x > -60 && ev.x < 46 && ev.z > -14 && ev.z < 40;
  function onEvent(ev) { if (!M.active) return; const ty = ev.type || ev.ev, ph = PHASES.indexOf(M.phase);
    if (ty === 'wipe') fail('wipe');
    else if (ty === 'restore' && !M._restoring) phaseRetry();
    else if (ty === 'draw' && !M.loud && ph <= 2) { goLoud('draw'); if (ph === 0) approachLoud(); else if (ph === 1) partyLoudWave(); }
    else if (ty === 'alert' && !M.loud && ph <= 2) { goLoud('alert'); if (ph === 0) approachLoud(); else if (ph === 1) partyLoudWave(); }
    else if (ty === 'fire' || ty === 'explode') { if (!M.loud && ph <= 2) { goLoud('shot'); if (ph === 0) approachLoud(); else if (ph === 1) partyLoudWave(); } if (M.crowd && !M.crowd.panic && nearClub(ev)) crowdPanic('shot'); }
    else if (ty === 'armorBreak' && M.boss && ev.actor === M.boss.a) bossArmorOff();
    else if (ty === 'kill') { if (ev.tag === 'boss') { M.stats.headT = +(M.boss ? M.boss.t : 0).toFixed(1); RUN2.push([['say', 'dolev', 'oc_xD']]); } }
    else if (ty === 'fall' && ev.actor && ev.actor.team === 0) { M.stats.falls = (M.stats.falls | 0) + 1; if (M.stats.falls < 6) RUN2.push([['say', 'dolev', 'oc_fall']]); } }
  function fail(kind) { if (M._failing) return; M._failing = true; M.retries++; const o = M.o || {}; if (o.onFail) { try { o.onFail(kind, () => M.retry()); } catch (e) { console.error(e); } } else M._retryT = 2; }
  function phaseRetry() { const ph = M.phase; RUN.stop(); RUN2.stop(); ui.skip(false); ui.film(false); M._film = false; HGun.freeze(false); HGun.cam(null); clearUses();
    try { if (window.HHack && HHack.active) HHack.stop(); } catch (e) {} M._hackOn = false;
    // the door art follows the snapshot's solids
    if (M._snapDoors && M.doors) for (const k in M.doors) { const D = M.doors[k], on = !!M._snapDoors[k]; D.open = on; D.k = on ? 1 : 0; D.k += 0.001 * (on ? -1 : 1); }
    if (ph === 'approach' && M._film) introDone(true);
    if (ph === 'blow') { enter('hook', 'jump'); M._failing = false; return; }
    enter(ph, 'retry'); M._failing = false; }
  M.retry = function () { if (!M.active) return false; M._retryT = 0; M._restoring = true; let ok = false; try { ok = HGun.restore(M._snap); } catch (e) { console.error(e); } M._restoring = false; phaseRetry(); M._failing = false; return ok; };

  /* ---- the result */
  function finish(ok) { if (M._doneT !== undefined || M.phase === 'done') return; const st = (HGun.stats && HGun.stats()) || {}; let kills = 0; if (st.kills && st.kills.total !== undefined) kills = st.kills.total | 0; else for (const k in (st.kills || {})) kills += st.kills[k] | 0;
    const lo = {}; try { for (const m of HGun.members()) lo[m.id] = m.actor.slots ? m.actor.slots.map(s => s.name) : []; } catch (e) {}
    M.result = { ok: !!ok, time: +M.t.toFixed(2), retries: M.retries, phase: M.phase, stats: st, kills, downs: st.downs | 0, accuracy: st.shots ? +Math.min(1, st.hits / st.shots).toFixed(3) : 0,
      loadouts: lo, unlocked: (HGun.LOADOUT && HGun.LOADOUT.unlocked || []).slice(), quiet: !M.loud, loudAt: M.loudAt, loudWhy: M.stats.loudWhy || null, card: M.stats.card || null,
      guestsScared: M.crowd ? M.crowd.scared : 0, panic: M.stats.panic || null, glass: M.glass | 0, benches: M.benchesBroken | 0,
      head: { armorBroken: !!M.stats.armorBroken, armorT: M.stats.armorT || null, time: M.stats.headT || null }, charges: M.ch ? M.ch.n : 0,
      hack: M.stats.hack || { fallback: true, misses: 0, perfect: false }, hadar: M.heli ? { shots: M.heli.shots, kills: M.heli.kills } : { shots: 0, kills: 0 }, falls: M.stats.falls | 0, slings: M.hk ? M.hk.n : 0 };
    M.phase = 'done'; try { HHud.fade(1, 1.1); } catch (e) {} M._doneT = M.T.fast ? 0.05 : 1.25; }

  /* ---- open / close / stop */
  M.open = function (H, opts) {
    if (M.active) M.stop(); opts = opts || {}; if (!H || !H.renderer || !H.T) return false;
    if (!window.HGun || !kit()) { console.warn('HOrchid: needs HGun and HLAKit'); return false; }
    const K = kit(), T = H.T; M.H = H; M.o = opts; M.t = 0; M.retries = 0; M.result = null; M._doneT = undefined; M._failing = false; M._retryT = 0; M._film = false; M._seen = false;
    M._dispose = []; M._ownTex = []; M._zones = []; M._uses = []; M.stats = {}; _rs = 12345; M.loud = false; M.loudAt = null; M.card = false; M.party = null; M.ch = null; M.hk = null; M.boss = null; M._fuse = undefined;
    M._ap = 0; M.ropes = null; M._w2 = false; M._w3 = false; M._musicLoud = false; M._muf = undefined; M._ambW = null; M._inK = 0; M._hackFb = false; M._hackRes = null; M._hackOn = false; M._snap = null; M._snapDoors = null; M._roofOpen = false; M._alarmSnd = null; M._sprSnd = null; M._fm0 = undefined; M._plateGeo = null;
    try { if (K.load) K.load(H); } catch (e) {}
    const q = M.q = opts.quality || H.q || 'high';
    try { const K0 = kit(); M._kitGeo0 = K0 && K0._geos ? new Set(K0._geos) : null; } catch (e) { M._kitGeo0 = null; }
    const B = build(H, q); M.scene = B.scene; M.sp = B.sp; M.art = B.art; M._own = B.own; M._ownR = B.ownR; M._scatter = B.scatter;
    M._look = K.look(M.scene, 'night', { shadow: { size: q === 'high' ? 70 : 56 } }); try { M._look.set('night', 0); } catch (e) {} M.look = lookWrap(M._look);
    try { M.bd = K.backdrop(M.scene, { from: PLAN.origin, height: BASE, inner: 150 }); } catch (e) { console.warn('HOrchid: backdrop', e); M.bd = null; }
    try { M.fx = K.fx(M.scene); } catch (e) { M.fx = null; }
    if (H.camera && M.bd && M.bd.userData.far && H.camera.far < M.bd.userData.far) { M._far = H.camera.far; H.camera.far = M.bd.userData.far; H.camera.updateProjectionMatrix(); }
    H.extraScenes.push(M.scene);
    let ids = (opts.members || ['yoav', 'gefen', 'nehorai', 'dolev']).map(m => (typeof m === 'string' ? m : m.id)).filter(id => id !== 'ido' && id !== 'hadar');
    if (!ids.length) ids = ['yoav', 'gefen', 'nehorai', 'dolev'];
    const LO = (HGun.LOADOUT && HGun.LOADOUT.crate) || {}, given = {}; for (const m of opts.members || []) if (m && m.id && m.loadout) given[m.id] = m.loadout; if (opts.loadouts) Object.assign(given, opts.loadouts);
    disguiseMake(ids); podMake(T, K); crowdMake(T, K); doorsMake(T, K); clubLights(T, K); ghMake(T, K); chargesMake(T); nesherMake(H, T, K);
    const E0 = ENTRY.approach;
    const ok = HGun.open(H, { scene: M.scene, space: M.sp, look: M.look, members: ids.map((id, i) => ({ id, rig: DIS.staff[id] || undefined, x: E0[i % 4][0], z: E0[i % 4][1], y: E0[i % 4][2], h: E0[i % 4][3], loadout: given[id] || LO[id] })),
      active: opts.active && ids.indexOf(opts.active) >= 0 ? opts.active : ids[0], onEvent, update: dt => update(dt), peace: true, quality: q, exposure: 1.15, grade: 0.06, bloomTh: 0.9 });
    if (!ok) { M._teardown(); return false; }
    M.active = true; ui.open(H); ui.chip(true, false); window.addEventListener('keydown', keyCap, true);
    try { if (window.HAudio && HAudio.ambience) HAudio.ambience(1, { la: 0.35, night: 1, sky: 0.5 }); } catch (e) {}
    try { M._look.sweep(); } catch (e) {}
    const start = PHASES.indexOf(opts.phase) > 0 ? opts.phase : 'approach'; if (start === 'approach') enter('approach', 'fresh'); else { enter('approach', 'jump'); M.goto(start); }
    try { H.renderer.compile(M.scene, H.camera); } catch (e) {}
    return true; };
  M._teardown = function () { const H = M.H; M.active = false; try { window.removeEventListener('keydown', keyCap, true); } catch (e) {}
    const mine = new Set(); try { if (M.scene) M.scene.traverse(o => { if (o.geometry) mine.add(o.geometry); }); for (const g of (M._own || []).concat(M._dispose || [])) if (g && g.isBufferGeometry) mine.add(g); } catch (e) {}
    try { RUN.stop(); RUN2.stop(); } catch (e) {} try { ui.close(); } catch (e) {} try { if (window.HHack && HHack.active) HHack.stop(); } catch (e) {}
    for (const s of [M._sprSnd, M._alarmSnd, M.heli && M.heli.snd, M.heli && M.heli.snd2]) { try { if (s) s.stop(0.1); } catch (e) {} } M._sprSnd = null; M._alarmSnd = null;
    try { if (window.HGun && HGun.active) HGun.close(); } catch (e) {}
    try { platesFree(); } catch (e) {}
    try { if (M.heli && M.heli.rig && M.heli.rig.dispose) M.heli.rig.dispose(); } catch (e) {} try { if (M.pod && M.pod.dispose) M.pod.dispose(); } catch (e) {}
    try { for (const c of M.charges || []) { if (c.m.parent) c.m.parent.remove(c.m); if (c.m.dispose) c.m.dispose(); } } catch (e) {}
    try { for (const a of (M.crowd && M.crowd.list) || []) { const r = a.rig; if (!r) continue; if (r.group.parent) r.group.parent.remove(r.group); if (r.dispose) r.dispose(); else if (r.mesh && r.mesh.skeleton) r.mesh.skeleton.dispose(); } } catch (e) {}
    try { disguiseDispose(); } catch (e) {}
    try { if (M._look) M._look.dispose(); } catch (e) {} try { if (M.bd && M.bd.userData.dispose) M.bd.userData.dispose(); } catch (e) {} try { if (M._scatter && M._scatter.userData.dispose) M._scatter.userData.dispose(); } catch (e) {}
    for (const g of (M._own || []).concat(M._dispose || [])) { try { if (g && g.isBufferGeometry) freeGeo(g); else if (g && g.dispose) g.dispose(); } catch (e) {} }
    if (M._ownR) { for (const t of M._ownR.tex) { try { t.dispose(); const K = kit(); if (K && K._texs) { const i = K._texs.indexOf(t); if (i >= 0) K._texs.splice(i, 1); } } catch (e) {} } for (const m of M._ownR.mat) { try { m.dispose(); } catch (e) {} } }
    for (const t of M._ownTex || []) { try { t.dispose(); } catch (e) {} }
    try { if (H && H.extraScenes) { const i = H.extraScenes.indexOf(M.scene); if (i >= 0) H.extraScenes.splice(i, 1); } } catch (e) {}
    try { if (H && H.camera && M._far) { H.camera.far = M._far; H.camera.updateProjectionMatrix(); } } catch (e) {} M._far = 0;
    // the kit registers every geometry it builds (the look's sky, props) and only lets go at its own unload: drop the ones this
    // session added to this scene that are disposed now (no renderer listener left) and not in the kit's caches, so open / close
    // cycles do not grow its list
    try { const K = kit(), g0 = M._kitGeo0; if (K && K._geos && g0) { const cached = new Set(Object.values(K._geoC || {}));
        K._geos = K._geos.filter(g => !mine.has(g) || g0.has(g) || cached.has(g) || (g._listeners && g._listeners.dispose && g._listeners.dispose.length > 0)); } } catch (e) {} M._kitGeo0 = null;
    M.scene = null; M.sp = null; M.look = null; M._look = null; M.bd = null; M.fx = null; M.heli = null; M.pod = null; M.clamps = null; M.crowd = null; M.doors = null; M.charges = null; M.beacons = null; M.beaconG = null; M.rain = null; M.ropes = null; M.boss = null;
    M._own = []; M._ownR = null; M._ownTex = []; M._dispose = []; M._scatter = null; M._snap = null; M._zones = []; M._uses = []; M.art = null;
    if (M.phase !== 'done') M.phase = 'off'; };
  M.close = function (o) { if (!M.active && !M.scene) return; M._teardown(); if (!(o && o.black)) try { HHud.fade(0, 0.4); } catch (e) {} };
  M.stop = function () { if (!M.active && !M.scene) return; M._teardown(); };
  M.setQuality = function (q) { M.q = q; try { HGun.setQuality(q); } catch (e) {} try { if (M._look) M._look.shadow({ size: q === 'high' ? 70 : 56 }); } catch (e) {} };

  /* ---- test hooks */
  M.goto = function (ph) { if (!M.active || PHASES.indexOf(ph) < 0) return false; RUN.stop(); RUN2.stop(); try { if (kit() && HLAKit.sayClear) HLAKit.sayClear(); } catch (e) {}
    ui.card(false); ui.film(false); ui.skip(false); M._film = false; HGun.freeze(false); HGun.cam(null); clearZones(); clearUses(); try { if (window.HHack && HHack.active) HHack.stop(); } catch (e) {} M._hackOn = false;
    try { HGun.win(); } catch (e) {} try { HGun.session.queue.length = 0; } catch (e) {}
    const i = PHASES.indexOf(ph); M._seen = true;
    if (i >= 1) { M._ap = 2; if (M.crowd && !M.crowd.panic && i >= 3) crowdClear(); }
    if (i >= 2) { M.card = true; M.party = M.party || { swiped: true, t: 0, rec: true }; M.party.swiped = true; }
    if (i >= 4) { if (!M.loud) goLoud('alarm'); crowdClear(); M.clamps.to = 0.25; M.clamps.mk = 1; M._w2 = false; M._w3 = false; }
    if (i >= 5) { sprinklers(true); }
    if (i < 7) { roofOpen(false); heliAt('off'); }
    enter(ph, 'jump'); return true; };
  M.win = function () { if (!M.active) return false; const ph = M.phase;
    if (ph === 'approach') { if (M._film) introDone(true); M._ap = 1; doorOpen('svc'); enter('party', 'jump'); return true; }
    if (ph === 'party') { HGun.win(); M.card = true; if (!M.party.swiped) { M.party.swiped = true; doorOpen('bridge'); } enter('greenhouse', 'jump'); return true; }
    if (ph === 'greenhouse') { HGun.win(); enter('hack', 'jump'); return true; }
    if (ph === 'hack') { if (M._hackOn) { try { HHack.stop(); } catch (e) {} M._hackOn = false; } hackDone({ fallback: !!M._hackFb, misses: 0, perfect: true }); RUN.stop(); M.clamps.to = 0.25; M.clamps.mk = 1; enter('alarm', 'fresh'); return true; }
    if (ph === 'alarm') { HGun.win(); M._w2 = M._w3 = true; enter('boss', 'fresh'); return true; }
    if (ph === 'boss') { HGun.win(); ui.bar(false, 0); enter('charges', 'fresh'); return true; }
    if (ph === 'charges') { HGun.win(); for (let i = 0; i < 4; i++) chargePlaced(i, null); M._fuse = undefined; enter('blow', 'fresh'); return true; }
    if (ph === 'blow') { RUN.stop(); M._film = false; ui.film(false); HGun.cam(null); HGun.freeze(false); if (M.heli) { M.heli.st = 'hover'; M.heli.x = 0; M.heli.y = 24; M.heli.z = GZ; } enter('hook', 'fresh'); return true; }
    if (ph === 'hook') { HGun.win(); for (let i = 0; i < 4; i++) clipDone(i, null); HGun.members().forEach((m, i) => { const s = ROOF_SPOTS[i % 4]; try { HGun.teleport(m.id, s[0], GZ + s[1], LIFT + POD_S, s[2]); } catch (e) {} }); hookFinale(); return true; }
    return false; };
  M.lose = function (kind) { if (!M.active) return false; try { HGun.lose(kind); } catch (e) {} return true; };
  M.shot = function (name) { if (!M.active) return false; const s = CAM[name]; if (!s) { try { return HGun.shotCam(name); } catch (e) { return false; } } HGun.cam(Object.assign({}, s, { ease: 0 })); return true; };
  M.debug = function () { return { phase: M.phase, t: +M.t.toFixed(1), count: HGun.active ? HGun.count() : -1, loud: M.loud, loudAt: M.loudAt, ap: M._ap, card: M.card, swiped: !!(M.party && M.party.swiped), where: M._where,
    crowd: M.crowd ? { n: M.crowd.list.length, panic: M.crowd.panic, gone: M.crowd.gone, scared: M.crowd.scared } : null, w2: M._w2, w3: M._w3, boss: M.boss && M.boss.a ? { hp: Math.round(M.boss.a.hp), armor: Math.round(M.boss.a.armor || 0), alive: M.boss.a.alive, broke: M.boss.broke } : null,
    ch: M.ch ? M.ch.n : null, fuse: M._fuse, hk: M.hk ? { n: M.hk.n, g: gathered(), fin: !!M.hk.fin } : null, heli: M.heli ? { st: M.heli.st, kind: M.heli.rig && M.heli.rig._hf ? 'HFly' : 'standIn', shots: M.heli.shots, kills: M.heli.kills } : null,
    glass: M.glass | 0, benches: M.benchesBroken | 0, hackFb: M._hackFb, run: RUN.busy, retries: M.retries, roofOpen: M._roofOpen }; };

  return M;
})();
window.HOrchid = HOrchid;
