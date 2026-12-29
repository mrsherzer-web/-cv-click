/* HRide (src/heist/ride.js) - chapter 3 mission 4 "LOS ANGELES", step B7: ground vehicles on HLA (the map is HLA's; this file adds the
   cars, the people in them, the traffic, the gags, the wash's set pieces, the fight, the cameras, the HUD).

   API AS BUILT
   HRide.open(H, opts) -> true | false        (false: no HLAKit / HLA / world; a second open closes the first)
     opts: world (HLA.world; default HLA.world)   mode 'cruise' | 'wash'   vehicle 'van' | 'pickup' (default: van in cruise, pickup in wash)
           crew { driver: { id, rig }, gunner: { id, rig }, pax: [{ id, rig }] }  (rigs are borrowed: parented to the car's seats, given back
             to their old parent / transform on close; missing rigs are simply not drawn)
           seat 'driver' | 'gunner' (the player's seat; gunner only on the pickup)   onEvent(e)   onDone(result)   update(dt) (called each update)
           cruise: from { x, z } / to { x, z } (route ends; default the terminal kerb -> the garage), offLimit (s off the route before 'timeout', 45)
           at { s } | { x, z, h } (start), speed (start speed), seed, rig (use this vehicle rig instead of a new one), color (new rig's paint)
           autoDrive (the AI drives while the player is the driver), autoReset (seconds after a wreck before the reset to the last
           checkpoint; false = never; default 4), quality ('high'|'med'|'low'; default H.q), music (false: leave the score alone),
           banners / objective / help / hud / shake (false: off), noLock (fire without pointer lock)
   HRide.close()  HRide.stop() (= close; idempotent, safe after Heist.stop())   HRide.active   HRide.phase
     phases: cruise 'drive' -> 'arrive' -> 'done'; wash 'ramp' -> 'bikes' -> 'cars' -> 'tech' -> 'tunnel' -> 'outro' -> 'done'
   result (onDone, the 'done' event, HRide._last): { ok, time, retries, phase, stats, mode, hp }
   HRide.stats() -> { time, dist, topSpeed, shots, hits, kills, killsBy { player, ai, other }, bikes, cars, tech, riders, spawned, damage,
     rams, wrecks, gates, trolleys, yoav, reds, speeding, bumps, peds, wrongSide, sidewalk, timeouts, busPassed, cut, jumps, air, horns,
     parked (wash: how many times the player stopped the truck long enough for a call-out), hp, phase, alive, mode, s, len }
   HRide.freeze(on)  (input off, fight paused, the AI keeps the truck in its lane)   HRide.seat('driver'|'gunner', quiet)   HRide.setCrew(crew)   HRide.swapBody(o)
   HRide.cam(null | 'chase' | 'far' | 'hood' | 'gunner' | { pos: [x,y,z], look: [x,y,z], fov, ease, follow })  (follow: pos/look in the car's
     frame [left, up, forward])   HRide.hud(on)   HRide.objective() (re-sends the objective lines to HHud)
   HRide.reset({ at } | { s } | { x, z, h }, wreck, speed)   HRide.timer(sec, tag) (-> 'timeout' { tag })   HRide.say(who, text, o) -> seconds
   HRide.spawn(kind 'bike'|'sedan'|'lowrider'|'suv'|'tech', { tag, behind, d, side, v }) -> id   HRide.foes(tag) -> alive count
   HRide.on(type, fn) -> { remove() }   HRide.setQuality(q)   HRide.sens / sensTouch / invertY
   events (onEvent and HRide.on; { type, ... }): 'arrive' { x, z, time } 'kill' { who (kind | 'techGunner'), tag, by ('player'|'ai'|
     'other'|'gate'|...), x, z, name } 'damage' { hp, amount, kind } 'wreck' { who: 'player', why, x, z } 'seat' { seat, who }
     'gate' { id: 'cp<i>' (a checkpoint every 350 m) | 'flood' (the gate came down), state } 'done' 'allDead' { tag } 'timeout' { tag | why }
     and also 'line' { who, key, text } 'phase' { phase } 'jump' { air } 'reset' { x, z, s } 'red' { x, z } (a red light run) 'use' { what }
     'parked' { n, spawned, s } (wash: the player at the wheel made under 25 m of progress for 8 s; repeats every 16 s while stopped)
   wash tags: 'bikes1' 'bikes2' 'cars' 'cars2' 'tech' 'techB' (+ whatever HRide.spawn gets)
   tests: HRide.T = { fast, bot, god }   HRide.goto(phase)  (wash: ramp bikes cars scaffold tech tunnel gate outro; cruise: drive juice bus shoot
     arrive)   HRide.win()   HRide.lose('wreck'|'timeout')   HRide.shot(name | null)  (chase far hood gunner front side rear top low q34 wheel
     high; the shot rides along with the car)   HRide.debug() -> the session state
   controls: WASD / arrows drive, Space handbrake, C seat (pickup), V camera (gunner: zoom), H horn (van), E use (van: the radio knob, WASH FM ->
     KOYOTE 88.3 -> off; pickup: "Yoav, take him" - a called shot, 6 s between), LMB fire, RMB zoom, mouse looks / aims.
     Touch: the engine's move stick drives (up = gas, down = brake), drag on the right looks, buttons FIRE (drag on it aims) / BRAKE / ZOOM /
     SEAT / CAM / HORN / YOAV or RADIO.

   WHAT IT IS
   cruise: Sunny's van from the airport to the garage (1526 m: north on x = 2381 past the terminal, west on the z = 1340 boulevard, north on
     x = 2181, west on z = 740, into the garage's forecourt). Lawful traffic in both directions on every street of the route and across it at
     the crossings (an IDM-like follower that stops at red lines, brakes for the van, honks, gets bumped), signals on a 37 s cycle, people on
     the crosswalks who dodge, the radio (la_day + the DJ), the banter, the gags (the juice stand "PRESSED & BLESSED" with its vendor, the
     open-top tour bus in the van's lane to overtake, the film shoot that owns the right lane: a lowrider under lights, a dolly, a director who
     yells CUT), lines for speeding / red lights / the wrong side / the sidewalk / the horn. No fail: leaving the route for offLimit seconds
     emits 'timeout' and puts the van back on it.
   wash: the pickup down THE WASH from the yard's ramp (z 452) to past the flood gate (z ~2935), 2.5 km: sloped banks that turn into a wall,
     the low-flow channel (spray), bridges with pillars (colliders; tags on their faces), storm drains, bank graffiti, junk, sixteen shopping
     trolleys that fly when hit, two ramps (z 1150, 2140), a scaffold on the bank that collapses onto whoever is under it (z 1657), the
     culvert tunnel (z 2700-2860, sodium strips) and the flood gate that drops behind the truck and crushes / cuts off the pursuers.
     Jackal pursuers in waves: bikes flank and shoot (riders fall off and tumble), cars ram, the technical with a gunner and a name ('Screw');
     damage by part (rider / gunner / tyres / engine / body): smoke, fire, a tumbling, burning wreck. The pickup has a hull (S.hp 0..1); at 0
     it wrecks and, after autoReset seconds, goes back to the last checkpoint (retries++). Ido drives + Hadar on the MG; the player takes
     either seat (the AI does the other); Yoav and Gefen ride in the cab (Yoav snipes now and then); Nehorai and Dolev talk from the van.
     Stopping does not end the chase: pursuers keep their slots on the truck (foeBrain), and when the player at the wheel stays parked
     (under 25 m of new progress) for 8 s, Yoav calls it out (rd_stop1, then rd_stop2), the HUD warns (rd_go) and a 'stop' wave of bikes
     (plus a free car from the second time) spawns 85 m behind, capped at 3 / 4 / 5 live pursuers on low / med / high; again every 16 s.
     Nothing vanishes in view: dead wrecks and fallen riders are reclaimed or despawned only out of the camera's view (inView: within
     140 m and 66 deg of the view axis) or after 30 s / 10 s, oldest first.
   Session-owner duties (it owns H.interior): world.update(dt, car, camera), look.update + exposure / grade / bloomTh copied each frame,
   fx.update. Every open ends with H.renderer.compile(scene, H.camera). Nothing allocates in the per-update code (scratch objects).

   DIFFERENCES FROM THE SPEC (B7)
   - The cruise starts at the terminal's landside kerb (2381, 1532), not at LM.airport: HLA's airport road ((2381,1340) -> (2560,1340) ->
     (2700,1250)) runs into the terminal's collider (2420..2520 x 1020..1480). It is 1526 m (spec ~1.6 km). opts.from / to override.
   - The wash's tunnel and flood gate are built here (HLA has none) at the south end of the wash, before the tide; the escape is "through
     the tunnel, the gate comes down behind you", then 'done'.
   - Extra API and events beyond the contract (listed above): spawn, foes, timer, hud, objective, seat, setCrew, say, on, debug, the
     'line' 'phase' 'jump' 'reset' 'red' 'use' events, the reset / at / speed / autoDrive / autoReset / offLimit / music options.
   - The wave of cars is two tags ('cars', then the late SUV as 'cars2'), so each allDead fires once.
   - HUD: the ride draws its own panel (#rd-ui: seat / hp / foes chips, help line, speed, heat, minimap, crosshair, subtitles) and uses
     HHud only for setObjective, banner, prompt('') and help('') (cleared on open, as the ride has its own help line).
   - On touch the minimap disc sits in a top corner (top-left in Hebrew, top-right in English; clear of the move stick), as HFly does;
     bottom-left on desktop. Also on touch: the speed readout is at the top centre (desktop: bottom right), the seat / hp / foes chips are
     slimmed and moved off the objective, the help line sits at bottom 162 px and the heat bar under the minimap's side, so none of them
     covers the subtitle box (HLAKit's .lk-sub) or the touch buttons at 844x390 in he and en (s_hudlay.js: 0 overlaps).
   - Budgets (worst views of s_look.js, which include the gunner and cine shots; s_bud.js splits world / ride): high 298 calls / 1.35M
     tris / 8 rigs (wash), 219 / 1.26M / 21 (cruise); phone med 225 / 694k / 8 (wash), 173 / 613k / 17 (cruise); low 116 / 359k / 7
     (wash), 119 / 375k / 8 (cruise). On low the world alone is 334-341k triangles in those views, so the frame is over 350k; the ride's
     own share there is <= 41k (signals, junk and trolleys are distance-windowed instance lists). fx caps are HLAKit's; no lights are
     added (the kit's pooled fx lights only); the shadow is the look's.
*/
(function () {
  'use strict';
  if (typeof I18N === 'undefined') return;
  Object.assign(I18N.he, {
    rd_title_cruise: 'הבוקר הראשון', rd_sub_cruise: 'הוואן של סאני · 07:40 · בדרך למוסך', rd_title_wash: 'הוואדי', rd_sub_wash: 'מרדף · שעת הזהב',
    rd_kmh: 'קמ״ש', rd_seat_driver: 'נהג', rd_seat_gunner: 'מקלע', rd_hull_pickup: 'הטנדר', rd_hull_van: 'הוואן', rd_heat: 'חום', rd_over: 'המקלע התחמם!',
    rd_foes: 'תנים', rd_dist: '{n} מ׳', rd_cp: 'נקודת ביקורת', rd_limit: 'מהירות מותרת',
    rd_help_drive: 'WASD נהיגה · רווח בלם יד · עכבר מסתכל · V מצלמה · H צופר · E רדיו',
    rd_help_drive2: 'WASD נהיגה · רווח בלם יד · C למקלע · V מצלמה · E יואב יורה',
    rd_help_gun: 'עכבר מכוון · לחצן שמאלי יורה · ימני זום · C להגה · E יואב יורה',
    rd_help_touch: 'מקל שמאלי: גז, בלם והגה · גררו בצד ימין להסתכל', rd_help_touchG: 'גררו על אש כדי לכוון · החזיקו כדי לירות',
    rd_t_fire: 'אש', rd_t_hb: 'בלם יד', rd_t_seat: 'מושב', rd_t_cam: 'מצלמה', rd_t_horn: 'צופר', rd_t_zoom: 'זום', rd_t_yoav: 'יואב', rd_t_radio: 'רדיו',
    rd_off: 'חזרו למסלול', rd_wrong: 'נתיב נגדי!', rd_red: 'עברתם באדום', rd_arrive: 'הגעתם למוסך', rd_wreck: 'הטנדר גמור', rd_lost: 'יצאתם מהמסלול יותר מדי זמן',
    rd_ra1: 'קויוטה 88.3, הרוק הכבד של העמק. מי שמחליף תחנה - מפסיד.', rd_ra0: 'שקט. סוף סוף.|רגע, היה טוב עם הפאנק.|סאני, מי שם את הרדיו על הכפתור הזה?', rd_ra2: 'אל תיגעו לי ברדיו. זה רדיו מ-1987.|הכפתור הזה מחזיק את כל הוואן ביחד.|תחנה אחת. תחנה אחת יש בוואן הזה.',
    rd_st0: 'רדיו: WASH FM 101.9', rd_st1: 'רדיו: קויוטה 88.3', rd_stoff: 'רדיו כבוי', rd_ywait: 'יואב טוען', rd_ycall: 'יואב, תוריד אותו!|יואב! זה שלך!|יואב, עכשיו!',
    rd_cam_near: 'מצלמה קרובה', rd_cam_far: 'מצלמה רחוקה', rd_cam_hood: 'מצלמת מכסה מנוע', rd_to_gun: 'הדר על המקלע', rd_to_drive: 'עידו על ההגה',
    rd_o_cruise: 'למוסך של סאני', rd_o_cruise1: 'סעו לפי הקו הצהוב', rd_o_cruise2: 'עוצרים באדום. סאני רצינית.', rd_o_cruise3: 'חנו מול המוסך',
    rd_o_wash: 'בריחה דרך הוואדי', rd_o_wash1: 'תשאירו את התנים מאחור', rd_o_wash2: 'למנהרה בסוף הוואדי', rd_o_tech: 'הטכני של בורג', rd_o_gate: 'עברו את שער ההצפה',
    rd_m_tech: 'בורג', rd_m_gate: 'שער', rd_m_garage: 'מוסך', rd_m_tunnel: 'מנהרה', rd_chain: 'השרשרת!',
    rd_wave1: 'אופנועים', rd_wave1s: 'התנים יורדים לוואדי', rd_wave2: 'מכוניות', rd_wave2s: 'מנסים לדחוף אתכם לקיר', rd_wave3: 'בורג', rd_wave3s: 'הבן דוד של שן, עם מקלע כבד', rd_wave4: 'המנהרה', rd_wave4s: 'שער ההצפה ביציאה',
    rd_done_cruise: 'וגה אנד נובאדי · מוסך ושאר דברים', rd_done_wash: 'יצאתם מהוואדי',
    rd_station: 'WASH FM 101.9', rd_vendor: 'מוכר המיצים', rd_pa: 'עוזר במאי', rd_setdir: 'במאי הפרסומת', rd_driver: 'נהג', rd_tourist: 'תייר', rd_screw: 'בורג',
    rd_sign_juice: 'מיץ בכבישה קרה', rd_sign_tunnel: 'ניקוז 7-ג׳',
    // the radio
    rd_d1: 'בוקר טוב לוס אנג׳לס, זה WASH FM 101.9, השעה שבע וארבעים והשמש בחוץ. שוב.',
    rd_d2: 'דיווח תנועה: כביש 99 הוא חניון. כביש 7 הוא חניון עם נוף. סעו בזהירות. או שבכלל אל תסעו.',
    rd_d3: 'מזג האוויר: שמשי, עשרים וארבע מעלות. מחר: שמשי. מחרתיים: ניחשתם.',
    rd_d4: 'התוכנית בחסות "לחוץ ומבורך", מיצים בכבישה קרה. כי מגיע לכם מיץ שעולה כמו ארוחת צהריים.',
    rd_d5: 'מאזינה מהעמק מדווחת על ואן דהוי שנוסע בדיוק במהירות המותרת. גברתי, זה לא אסור פה. זה חשוד.',
    rd_d6: 'וחוזרים למוזיקה. משהו עצלן, כמו שאתם אוהבים.',
    // the cruise
    rd_c1: 'ברוכים הבאים ללוס אנג׳לס. חגורות. אני לא צוחקת.', rd_c2: 'רגע, אני נוהג? בוואן שלך?', rd_c3: 'גפן אמר שאתה הנהג הכי טוב שהוא מכיר.',
    rd_c4: 'אמרתי שהוא הנהג היחיד שאני מכיר שעוד יש לו רישיון.', rd_c5: 'תשמור על ימין, תעצור באדום ואל תצפור. פה תובעים על צפירה.',
    rd_b1: 'אחי, הכל פה ענק. הכביש ענק, האוטו ענק, הקפה ענק.', rd_b2: 'רק הדירות קטנות.', rd_b3: 'והשכירות ענקית.',
    rd_b4: 'יש פה חומוס?', rd_b5: 'יש "קערת פיוז׳ן ים-תיכונית" בתשעה עשר דולר.', rd_b6: 'פיוז׳ן של מה עם מה?', rd_b7: 'של חומוס עם תשעה עשר דולר.',
    rd_b8: 'סאני, רציתי להגיד תודה על הוואן...', rd_b9: 'אתה עוד חייב לי על הוואן הקודם.', rd_b10: 'זה היה וואן אחר?', rd_b11: 'זה היה וואן אחר, גפן.',
    rd_b12: 'תראו, דקל! עוד דקל! גם הוא דקל!', rd_b13: 'דולב, כל הרחוב זה דקלים.', rd_b14: 'אני יודע. אני פשוט מתרגש.',
    rd_b15: 'אז מה התוכנית, גפן? רק אל תגיד "נאלתר".', rd_b16: 'יש תוכנית. היא על קיר. במוסך. עם חוטים.', rd_b17: 'כל תוכנית עם חוטים נגמרת בבית סוהר.', rd_b18: 'או בסרט. פה זה אותו דבר.',
    rd_b19: 'למה כולם פה מחייכים אלינו?', rd_b20: 'כי אנחנו בוואן הכי מכוער בעיר.', rd_b21: 'הוואן הזה עשה יותר קילומטרים ממך, הדר.', rd_b22: 'ועדיין, אני יותר מהיר ממנו.',
    rd_s1: 'זה מייל לשעה, גאון. תוריד רגל.|אנחנו לא באיילון, עידו.|לאט. יש לנו שישה ישראלים בלי ויזת עבודה ברכב.', rd_s2: 'ארבעים מה? מייל? אז זה כמו שישים וחמש. אני בסדר.',
    rd_r1: 'אדום, עידו. אדום זה לעצור.', rd_r2: 'בתל אביב צהוב זו המלצה.', rd_r3: 'פה זה דו״ח. ואף אחד מכם לא קיים פה על הנייר.',
    rd_rr: 'עידו! זה היה אדום!|אני לא ראיתי את זה. אני לא ראיתי את זה.|עוד אחד כזה ואני נוהגת.',
    rd_hk: 'מה אמרתי על הצופר?|אל תצפור. הם יתבעו.|זה לא תל אביב, עידו.', rd_bp: 'וואו! הביטוח שלי בוכה.|זה היה אוטו של מישהו!|כל אחד מכם עולה לי כסף.',
    rd_sw: 'זו מדרכה! יש עליה אנשים!|עידו, אנשים הולכים שם!', rd_of: 'המוסך בכיוון השני.|לאן אתה נוסע? זה לא בתוכנית.|עידו, הקו הצהוב. תעקוב אחרי הקו הצהוב.', rd_ws: 'ימין! פה נוסעים בימין!|זה נתיב נגדי, עידו!',
    rd_bark_car: 'היי! תלמד לנהוג!|יש לך ביטוח?!|תיירים...|מה אתה עושה?!', rd_bark_ped: 'היי!|תיזהר!|מטורף!',
    rd_j1: 'עצור עצור! מיץ!', rd_j2: 'ארבעה עשר דולר.', rd_j3: 'לליטר?', rd_j4: 'לכוס. עם עובדה מעניינת על קייל.', rd_j5: 'בשוק בארבעה עשר דולר אתה קונה את הדוכן.',
    rd_t1: 'אוטובוס תיירים. הם מצלמים כל דבר שזז.', rd_t2: 'הם מנופפים לי. הם חושבים שאני מפורסם.', rd_t3: 'אתה חייב כסף בשלוש מדינות. אתה מפורסם.', rd_t4: 'לעקוף?', rd_t5: 'משמאל. בעדינות. אני לא רוצה להיות בסטורי של מישהו מאיווה.',
    rd_t6: 'תראו! ואן אמיתי של אל-איי!|תצלם את הבחור עם הקפוצ׳ון!|הלו! היי!',
    rd_f1: 'צילומים. כל יום שלישי מישהו מצלם פה סרט.', rd_f2: 'אולי הם צריכים ניצב? יש לי פנים של קולנוע.', rd_f3: 'יש לך פנים של "לפני" בפרסומת.',
    rd_f4: 'שקט, מצלמים! עוברים משמאל!', rd_f5: 'קאט! קאט!!! מי הזמין את הוואן?!', rd_f6: 'נהדר. עכשיו אנחנו בסרט.', rd_f7: 'אולי זה סימן. אל-איי אוהבת אותנו.',
    rd_a1: 'הגענו. וגה אנד נובאדי. מוסך ושאר דברים.', rd_a2: 'ו"שאר דברים" זה מה בדיוק?', rd_a3: 'היום? אתם.', rd_a4: 'יאללה, נכנסים. יש לי קיר עם חוטים להראות לכם.',
    // the wash
    rd_w1: 'תחזיקו חזק! יורדים!', rd_w2: 'אני על המקלע. מי שמתקרב — מתחרט.', rd_w3: 'זו לא בדיוק היציאה השקטה שתכננתי.', rd_w4: 'אופנועים מאחורינו! ארבעה... שישה!',
    rd_w5: 'גפן! זה הטנדר שלי! אני אמצא אותך!', rd_w6: 'שן, אני אחזיר לך אותו. עם מיכל מלא. כנראה.',
    rd_w7: 'אנחנו מאחוריכם בוואן! טוב, בערך מאחוריכם. הוואן הזה עושה שמונים בירידה.', rd_w8: 'סאני אמרה שאם נשרוט את הוואן היא תשרוט אותנו.',
    rd_kb: 'אחד פחות!|ירד מהאופנוע!|לך תלמד לרכוב.|זה נקרא תאונת עבודה.|עוד אחד נוחת!', rd_kc: 'רכב למטה!|הוא בוער!|ביי ביי, לואו-ריידר.|זה מה שקורה כשנוסעים צמוד.',
    rd_hit: 'הם פוגעים בנו!|הדר, הם יורים על הטנדר!|תכניסי בהם!|הדלת שלי מלאה חורים!', rd_low: 'הטנדר מתפרק!|יש עשן מהמנוע!|עוד קצת והוא נגמר לנו!',
    rd_ram: 'הוא נכנס בנו!|תחזיקו!|הם רוצים אותנו בקיר!', rd_yv: 'עין.|תפוס.|ירייה אחת.|בדיוק בין העיניים של הפנס.',
    rd_e1: 'יש רמפה! בטון שבור!', rd_e2: 'אני רואה. תחזיקו הכל!', rd_e3: 'אני לא צועק! זה... טוב, אני צועק!',
    rd_e4: 'אופנועים על הדפנות! יורדים אלינו!', rd_e5: 'הם מנסים לדחוף אותנו לקיר!', rd_e6: 'הבן דוד שלי בורג בדרך. הוא לא נחמד כמוני.', rd_e7: 'יש בן אדם שקוראים לו בורג?', rd_e8: 'יש בן אדם שקוראים לו שן.',
    rd_e9: 'פיגום מתחת לגשר! עידו, משמאל!', rd_e10: 'אני רואה את הבסיס שלו... תנו לי שנייה.', rd_e11: 'וואו. בנייה בלוס אנג׳לס. בדיוק כמו בבית.', rd_e12: 'רכבים מתחת לפיגום! תודה, עירייה!',
    rd_k1: 'כאן בורג. לקחתם את הטנדר של שן. עכשיו אני לוקח אתכם.', rd_k2: 'יש לו מקלע כמו שלי. רק שלי יותר יפה.', rd_k3: 'הדר, את התותחן! ואז את הצמיגים!',
    rd_k4: 'התותחן שלו הלך לישון.', rd_k5: 'צמיג! הוא מאבד שליטה!', rd_k6: 'בורג השתחרר!', rd_k7: 'אני חושב שזה היה הבן דוד האהוב.',
    rd_q1: 'רמפה שנייה! מי בעד?', rd_q2: 'ראינו את זה מהגשר! זה היה יפה!',
    rd_u1: 'המנהרה! עוד שלוש מאות מטר!', rd_u2: 'בסוף המנהרה יש שער הצפה. ברגע שעברתם — הדר, השרשרת.', rd_u3: 'שרשרת. קיבלתי.',
    rd_u4: 'חושך פה. מישהו נוגע לי ברגל.', rd_u5: 'זו הברך שלי, גפן. אין מקום.', rd_u6: 'השער נפל!', rd_u7: 'גפןןןן!',
    rd_u8: 'שן, תתקשר אליי. יש לי הצעה עסקית.', rd_u9: 'יפה. עכשיו תחזירו לי את הוואן בשלום.', rd_u10: 'הוואן אצל נהוראי ודולב.', rd_u11: '...אוי לא.',
    rd_jk: 'תעצרו!|זה הטנדר של שן!|תפסו אותם!|מימין! מימין!|לא תברחו מהוואדי!',
    rd_stop1: 'למה עצרנו?! סע! עוד רגע הם עלינו!', rd_stop2: 'עוד מהם מאחורינו! סע כבר!|זה לא חניון! סע!|הם סוגרים עלינו! גז!', rd_go: 'סעו! עוד תנים מגיעים מאחור',
  });
  Object.assign(I18N.en, {
    rd_title_cruise: 'FIRST MORNING', rd_sub_cruise: "Sunny's van · 07:40 · to the garage", rd_title_wash: 'THE WASH', rd_sub_wash: 'Chase · golden hour',
    rd_kmh: 'KM/H', rd_seat_driver: 'DRIVER', rd_seat_gunner: 'GUNNER', rd_hull_pickup: 'TRUCK', rd_hull_van: 'VAN', rd_heat: 'HEAT', rd_over: 'GUN OVERHEATED!',
    rd_foes: 'JACKALS', rd_dist: '{n} m', rd_cp: 'Checkpoint', rd_limit: 'Speed limit',
    rd_help_drive: 'WASD drive · Space handbrake · mouse looks · V camera · H horn · E radio',
    rd_help_drive2: 'WASD drive · Space handbrake · C to the gun · V camera · E Yoav shoots',
    rd_help_gun: 'Mouse aims · LMB fires · RMB zoom · C to the wheel · E Yoav shoots',
    rd_help_touch: 'Left stick: gas, brake and steering · drag on the right to look', rd_help_touchG: 'Drag on FIRE to aim · hold it to shoot',
    rd_t_fire: 'FIRE', rd_t_hb: 'BRAKE', rd_t_seat: 'SEAT', rd_t_cam: 'CAM', rd_t_horn: 'HORN', rd_t_zoom: 'ZOOM', rd_t_yoav: 'YOAV', rd_t_radio: 'RADIO',
    rd_off: 'Back to the route', rd_wrong: 'Oncoming lane!', rd_red: 'You ran a red light', rd_arrive: 'You made it to the garage', rd_wreck: 'The truck is done for', rd_lost: 'Off the route for too long',
    rd_ra1: "KOYOTE 88.3, the valley's heavy rock. Whoever changes the station, loses.", rd_ra0: 'Silence. Finally.|Wait, the funk was good.|Sunny, who put the radio on this knob?', rd_ra2: "Don't touch my radio. It's a 1987 radio.|That knob holds the whole van together.|One station. This van has one station.",
    rd_st0: 'Radio: WASH FM 101.9', rd_st1: 'Radio: KOYOTE 88.3', rd_stoff: 'Radio off', rd_ywait: 'Yoav is reloading', rd_ycall: 'Yoav, take him!|Yoav! Yours!|Yoav, now!',
    rd_cam_near: 'Near camera', rd_cam_far: 'Far camera', rd_cam_hood: 'Hood camera', rd_to_gun: 'Hadar on the gun', rd_to_drive: 'Ido at the wheel',
    rd_o_cruise: "To Sunny's garage", rd_o_cruise1: 'Follow the yellow line', rd_o_cruise2: 'Stop at red lights. Sunny means it.', rd_o_cruise3: 'Park in front of the garage',
    rd_o_wash: 'Escape down the wash', rd_o_wash1: 'Keep the Jackals off you', rd_o_wash2: 'Make the tunnel at the end of the wash', rd_o_tech: "Screw's technical", rd_o_gate: 'Get through the flood gate',
    rd_m_tech: 'SCREW', rd_m_gate: 'GATE', rd_m_garage: 'GARAGE', rd_m_tunnel: 'TUNNEL', rd_chain: 'THE CHAIN!',
    rd_wave1: 'BIKES', rd_wave1s: 'The Jackals drop into the wash', rd_wave2: 'CARS', rd_wave2s: 'They want you in the wall', rd_wave3: 'SCREW', rd_wave3s: "Tooth's cousin, with a heavy machine gun", rd_wave4: 'THE TUNNEL', rd_wave4s: 'A flood gate at the far end',
    rd_done_cruise: 'Vega & Nobody · auto and other things', rd_done_wash: 'Out of the wash',
    rd_station: 'WASH FM 101.9', rd_vendor: 'Juice guy', rd_pa: 'PA', rd_setdir: 'Commercial director', rd_driver: 'Driver', rd_tourist: 'Tourist', rd_screw: 'Screw',
    rd_sign_juice: 'COLD-PRESSED JUICE', rd_sign_tunnel: 'DRAIN 7-C',
    rd_d1: "Good morning Los Angeles, this is WASH FM 101.9, it's seven-forty and the sun is out. Again.",
    rd_d2: "Traffic: the 99 is a parking lot. The 7 is a parking lot with a view. Drive safe. Or better, don't drive.",
    rd_d3: 'Weather: sunny, seventy-five. Tomorrow: sunny. The day after: you guessed it.',
    rd_d4: 'This hour comes to you from Pressed & Blessed, cold-pressed juice. Because you deserve juice that costs as much as lunch.',
    rd_d5: "A listener in the Valley reports a sun-bleached van doing exactly the speed limit. Ma'am, that's not illegal here. It's suspicious.",
    rd_d6: 'And back to the music. Something lazy, the way you like it.',
    rd_c1: "Welcome to Los Angeles. Seatbelts. I'm not joking.", rd_c2: "Wait, I'm driving? Your van?", rd_c3: "Gefen says you're the best driver he knows.",
    rd_c4: "I said he's the only driver I know who still has a licence.", rd_c5: "Stay right, stop at red, and don't honk. People here sue over honking.",
    rd_b1: 'Bro, everything here is huge. The road is huge, the cars are huge, the coffee is huge.', rd_b2: 'Only the apartments are small.', rd_b3: 'And the rent is huge.',
    rd_b4: 'Is there hummus here?', rd_b5: "There's a 'Mediterranean fusion bowl'. Nineteen dollars.", rd_b6: 'Fusion of what with what?', rd_b7: 'Of hummus with nineteen dollars.',
    rd_b8: 'Sunny, I wanted to say thanks for the van...', rd_b9: 'You still owe me for the last van.', rd_b10: 'That was a different van?', rd_b11: 'It was a different van, Gefen.',
    rd_b12: 'Look, a palm! Another palm! That one is also a palm!', rd_b13: 'Dolev, the whole street is palms.', rd_b14: "I know. I'm just excited.",
    rd_b15: "So what's the plan, Gefen? Just don't say 'we'll improvise'.", rd_b16: "There is a plan. It's on a wall. In the garage. With string.", rd_b17: 'Every plan with string ends in prison.', rd_b18: "Or in a movie. Here that's the same thing.",
    rd_b19: 'Why is everyone smiling at us?', rd_b20: "Because we're in the ugliest van in the city.", rd_b21: 'This van has done more miles than you, Hadar.', rd_b22: "And I'm still faster.",
    rd_s1: "That's miles an hour, genius. Ease off.|This isn't the Ayalon, Ido.|Slow down. I have six Israelis without work visas in here.", rd_s2: "Forty what? Miles? So that's like sixty-five. I'm fine.",
    rd_r1: 'Red, Ido. Red means stop.', rd_r2: 'In Tel Aviv amber is a suggestion.', rd_r3: "Here it's a ticket. And on paper none of you exist here.",
    rd_rr: 'Ido! That was red!|I did not see that. I did not see that.|One more of those and I am driving.',
    rd_hk: "What did I say about the horn?|Don't honk. They'll sue.|This isn't Tel Aviv, Ido.", rd_bp: "Whoa! My insurance is crying.|That was somebody's car!|Every one of you costs me money.",
    rd_sw: "That's a sidewalk! People walk on it!|Ido, there are people there!", rd_of: "The garage is the other way.|Where are you going? That's not the plan.|Ido, the yellow line. Follow the yellow line.", rd_ws: 'Right! We drive on the right here!|That is oncoming traffic, Ido!',
    rd_bark_car: 'Hey! Learn to drive!|You got insurance?!|Tourists...|What are you doing?!', rd_bark_ped: 'Hey!|Watch it!|Maniac!',
    rd_j1: 'Stop, stop! Juice!', rd_j2: 'Fourteen dollars.', rd_j3: 'For a litre?', rd_j4: 'For a cup. With a fun fact about kale.', rd_j5: 'At the shuk, fourteen dollars buys you the stall.',
    rd_t1: 'Tour bus. They film anything that moves.', rd_t2: "They're waving at me. They think I'm famous.", rd_t3: 'You owe money in three countries. You ARE famous.', rd_t4: 'Overtake?', rd_t5: "On the left. Gently. I don't want to end up in some guy from Iowa's story.",
    rd_t6: 'Look! A real LA van!|Film the guy in the hoodie!|Hello! Hi!',
    rd_f1: "A film shoot. Every Tuesday somebody's shooting a movie here.", rd_f2: 'Maybe they need an extra? I have a movie face.', rd_f3: "You have a 'before' face. From an ad.",
    rd_f4: 'Quiet on set! Go around on the left!', rd_f5: 'CUT! CUT!!! Who booked the van?!', rd_f6: "Great. Now we're in a movie.", rd_f7: "Maybe it's a sign. LA loves us.",
    rd_a1: 'Here we are. Vega & Nobody. Auto, and other things.', rd_a2: "And 'other things' means what, exactly?", rd_a3: 'Today? You lot.', rd_a4: "Come on in. I've got a wall with string to show you.",
    rd_w1: 'Hold on! Going down!', rd_w2: "I'm on the gun. Whoever gets close regrets it.", rd_w3: 'This is not exactly the quiet exit I planned.', rd_w4: 'Bikes behind us! Four... six!',
    rd_w5: "Gefen! That's my truck! I'll find you!", rd_w6: "Tooth, I'll bring it back. Full tank. Probably.",
    rd_w7: "We're behind you in the van! Well, sort of behind you. This van does fifty downhill.", rd_w8: 'Sunny says if we scratch the van she scratches us.',
    rd_kb: 'One less!|Off the bike!|Go learn to ride.|Workplace accident.|Another one lands!', rd_kc: "Car down!|He's burning!|Bye-bye, lowrider.|That's what tailgating gets you.",
    rd_hit: "They're hitting us!|Hadar, they're shooting the truck!|Light them up!|My door is all holes!", rd_low: "The truck is falling apart!|Smoke from the engine!|A bit more and it's done!",
    rd_ram: "He's ramming us!|Hold on!|They want us in the wall!", rd_yv: 'Eye.|Got him.|One shot.|Right between the headlights.',
    rd_e1: 'Ramp! Broken concrete!', rd_e2: 'I see it. Hold on to everything!', rd_e3: "I'm not screaming! That's... okay, I'm screaming!",
    rd_e4: 'Bikes on the banks! Coming down at us!', rd_e5: "They're trying to push us into the wall!", rd_e6: "My cousin Screw is on his way. He's not nice like me.", rd_e7: "There's a guy called Screw?", rd_e8: "There's a guy called Tooth.",
    rd_e9: 'Scaffolding under the bridge! Ido, go left!', rd_e10: 'I can see its base... give me a second.', rd_e11: 'Wow. Construction in LA. Just like home.', rd_e12: 'Cars under the scaffold! Thank you, city council!',
    rd_k1: "This is Screw. You took Tooth's truck. Now I take you.", rd_k2: "He's got a gun like mine. Mine's prettier.", rd_k3: 'Hadar, the gunner! Then the tyres!',
    rd_k4: "His gunner's taking a nap.", rd_k5: "Tyre! He's losing it!", rd_k6: 'Screw came loose!', rd_k7: 'I think that was the favourite cousin.',
    rd_q1: "Second ramp! Who's in?", rd_q2: 'We saw that from the bridge! Beautiful!',
    rd_u1: 'The tunnel! Three hundred metres!', rd_u2: "There's a flood gate at the far end. The moment you're through, Hadar: the chain.", rd_u3: 'The chain. Got it.',
    rd_u4: "It's dark in here. Somebody's touching my leg.", rd_u5: "That's my knee, Gefen. There's no room.", rd_u6: "Gate's down!", rd_u7: 'GEFEEEN!',
    rd_u8: "Tooth, call me. I've got a business proposal.", rd_u9: 'Nice. Now bring my van back in one piece.', rd_u10: 'Nehorai and Dolev have the van.', rd_u11: '...Oh no.',
    rd_jk: "Pull over!|That's Tooth's truck!|Get them!|Right side! Right side!|You can't outrun the wash!",
    rd_stop1: "Why did we stop?! Drive! They'll be on us any second!", rd_stop2: "More of them behind us! Just drive!|This isn't a parking lot! Drive!|They're closing in! Gas!", rd_go: 'Drive! More Jackals are coming up behind',
  });

  /* ================================================================ module state, helpers */
  const HRide = { active: false, phase: 'off', T: { fast: false, bot: false, god: false }, diff: { dmg: 1, acc: 1, hp: 1 }, sens: 0.0023, sensTouch: 0.0055, invertY: false,
    _listeners: [], _last: null, _own: [] };
  let S = null, TH = null;
  const PI = Math.PI, TAU = PI * 2, G = 9.81 * 1.45;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, sat = v => clamp(v, 0, 1), hyp = Math.hypot;
  const sstep = (a, b, x) => { const k = sat((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const wrap = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
  const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
  let _sd = 1; const rnd = () => { _sd = (_sd * 16807) % 2147483647; return (_sd - 1) / 2147483646; }; const rs = (a, b) => a + (b - a) * rnd();
  const tx = (k, p) => { let s = (typeof t === 'function') ? t(k) : undefined; if (s === undefined || s === null || s === k) s = (I18N[typeof LANG !== 'undefined' ? LANG : 'he'] || I18N.en)[k] || I18N.en[k] || k; if (p) for (const n in p) s = s.replace('{' + n + '}', p[n]); return s; };
  const pick = k => { const a = tx(k).split('|'); return a[(rnd() * a.length) | 0]; };
  const EN = () => typeof LANG !== 'undefined' && LANG === 'en';
  const kit = () => (window.HLAKit && HLAKit.vehicle ? HLAKit : null);
  const fast = () => (HRide.T.fast ? 6 : 1);
  const haveAudio = () => !!(window.HAudio && HAudio.sfx);
  function sfx(name, o) { if (!haveAudio()) return; try { if (HAudio.sfxNames && HAudio.sfxNames.indexOf && HAudio.sfxNames.indexOf(name) < 0) return; HAudio.sfx(name, o || {}); } catch (e) {} }
  function loopH(name, o) { if (!window.HAudio || !HAudio.loop) return null; try { return HAudio.loop(name, o || {}) || null; } catch (e) { return null; } }
  function loopSet(key, name, o) { // keep-alive loop handles per key; a dead handle is asked for again
    if (!S) return; let h = S.loops[key]; if (h && h.set(o) !== false) return; h = loopH(name, o); S.loops[key] = h;
  }
  function loopsOff() { if (!S) return; for (const k in S.loops) { const h = S.loops[k]; if (h) { try { h.stop(0.25); } catch (e) {} } } S.loops = {}; }
  function setTH(H) { TH = (H && H.T) || window.THREE || null; return !!TH; }
  function emit(type, o) {
    const ev = o || {}; ev.type = type; ev.ev = type;
    if (S && S.o.onEvent) { try { S.o.onEvent(ev); } catch (e) { console.error('HRide onEvent', type, e); } }
    const LS = HRide._listeners, nL = LS.length; for (let i = 0; i < nL && i < LS.length; i++) { const l = LS[i]; if (l.type !== type && l.type !== '*') continue; try { l.fn(ev); } catch (e) { console.error('HRide.on', type, e); } }
    return ev;
  }
  HRide.on = (type, fn) => { const l = { type, fn }; HRide._listeners.push(l); return { remove() { const i = HRide._listeners.indexOf(l); if (i >= 0) HRide._listeners.splice(i, 1); } }; };
  HRide.off = (type, fn) => { for (let i = HRide._listeners.length - 1; i >= 0; i--) if (HRide._listeners[i].type === type && (!fn || HRide._listeners[i].fn === fn)) HRide._listeners.splice(i, 1); };
  function say(who, key, o) { // a crew / cast line through the kit's subtitle band (falls back to the HUD's own line)
    if (!S) return 0; const text = key.indexOf('rd_') === 0 ? (o && o.pick ? pick(key) : tx(key)) : key;
    if (kit() && HLAKit.say) { try { return HLAKit.say(who, text, o || {}); } catch (e) {} }
    hudSub(who, text); return Math.max(1.6, text.length * 0.06) / fast();
  }
  HRide.say = function (who, text, o) { if (!S) return 0; return say(who, text, o); };

  /* ================================================================ paths: a polyline with arc length; at(s) and near(x, z) */
  function mkPath(pts, closed) {
    const n = pts.length, P = { n, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), s: new Float32Array(n), len: 0, closed: !!closed, hint: 0 };
    for (let i = 0; i < n; i++) { P.x[i] = pts[i][0]; P.y[i] = pts[i][1] || 0; P.z[i] = pts[i][2]; if (i) P.s[i] = P.s[i - 1] + hyp(P.x[i] - P.x[i - 1], P.z[i] - P.z[i - 1]); }
    P.len = P.s[n - 1];
    P.seg = s => { s = clamp(s, 0, P.len); let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P.s[m] <= s) lo = m; else hi = m; } return lo; };
    P.at = (s, o) => { o = o || {}; const i = P.seg(s), j = Math.min(i + 1, n - 1), L = (P.s[j] - P.s[i]) || 1, k = clamp((s - P.s[i]) / L, 0, 1);
      o.x = lerp(P.x[i], P.x[j], k); o.y = lerp(P.y[i], P.y[j], k); o.z = lerp(P.z[i], P.z[j], k); const dx = P.x[j] - P.x[i], dz = P.z[j] - P.z[i], dl = hyp(dx, dz) || 1; o.dx = dx / dl; o.dz = dz / dl; o.h = Math.atan2(o.dx, o.dz); o.i = i; return o; };
    // nearest point: the s and the signed offset (+ = left of travel)
    P.near = (x, z, o, win) => { o = o || {}; let best = 1e18, bs = 0, bd = 0, bi = 0; const a0 = win ? Math.max(0, P.hint - win) : 0, a1 = win ? Math.min(n - 1, P.hint + win) : n - 1;
      for (let i = a0; i < a1; i++) { const ax = P.x[i], az = P.z[i], bx = P.x[i + 1], bz = P.z[i + 1], ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1, k = clamp(((x - ax) * ex + (z - az) * ez) / l2, 0, 1), px = ax + ex * k, pz = az + ez * k, d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
        if (d2 < best) { best = d2; bi = i; bs = P.s[i] + Math.sqrt(l2) * k; const l = Math.sqrt(l2); bd = ((x - px) * (ez / l) - (z - pz) * (ex / l)); } }
      if (win && (bi === a0 || bi === a1 - 1) && (a0 > 0 || a1 < n - 1) && best > 400) return P.near(x, z, o, 0);
      P.hint = bi; o.s = bs; o.d = bd; o.dist = Math.sqrt(best); o.i = bi; return o; };
    return P;
  }
  // rounds the corners of a polyline with arcs of radius r (keeps the end points)
  function roundPath(pts, r, step) {
    if (pts.length < 3) return pts.slice(); const out = [pts[0]]; step = step || 3;
    for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1], d1x = b[0] - a[0], d1z = b[2] - a[2], d2x = c[0] - b[0], d2z = c[2] - b[2], l1 = hyp(d1x, d1z), l2 = hyp(d2x, d2z);
      if (l1 < 0.1 || l2 < 0.1) continue; const u1x = d1x / l1, u1z = d1z / l1, u2x = d2x / l2, u2z = d2z / l2, cr = u1x * u2z - u1z * u2x, dot = u1x * u2x + u1z * u2z;
      if (Math.abs(cr) < 0.02) { out.push(b); continue; } const ang = Math.acos(clamp(dot, -1, 1)), t0 = Math.min(r * Math.tan(ang / 2), l1 * 0.45, l2 * 0.45);
      const p0 = [b[0] - u1x * t0, b[1], b[2] - u1z * t0], p1 = [b[0] + u2x * t0, b[1], b[2] + u2z * t0], m = Math.max(2, Math.ceil(t0 * ang / step));
      for (let k = 0; k <= m; k++) { const q = k / m, ia = 1 - q; out.push([ia * ia * p0[0] + 2 * ia * q * b[0] + q * q * p1[0], b[1], ia * ia * p0[2] + 2 * ia * q * b[2] + q * q * p1[2]]); } }
    out.push(pts[pts.length - 1]); return out;
  }

  /* ================================================================ the car: one arcade model for every wheeled thing (ours, the traffic we touch, the pursuers)
     state on the map: x, y (base on the ground), z, h (heading, 0 = +z), vx / vz (planar velocity), vy, w (yaw rate); ctl = { thr 0..1, brk 0..1, st -1..1 (> 0 right), hb 0..1 } */
  const SPEC = { // vmax m/s, acc m/s2, grip (lateral damping /s), steer (max rad), mass kg, hp (our own scale), h (body height)
    van: { vmax: 33, acc: 5.2, grip: 7.0, steer: 0.62, mass: 2300, hp: 1, h: 2.0, brake: 11 },
    pickup: { vmax: 38, acc: 6.8, grip: 7.6, steer: 0.6, mass: 2500, hp: 1, h: 1.9, brake: 12 },
    sedan: { vmax: 41, acc: 7.4, grip: 7.4, steer: 0.62, mass: 1500, hp: 150, h: 1.5, brake: 12 },
    lowrider: { vmax: 40, acc: 7.0, grip: 7.0, steer: 0.6, mass: 1700, hp: 170, h: 1.3, brake: 11 },
    suv: { vmax: 40, acc: 7.0, grip: 7.2, steer: 0.6, mass: 2200, hp: 200, h: 1.9, brake: 12 },
    truck: { vmax: 30, acc: 4.5, grip: 7.0, steer: 0.55, mass: 6000, hp: 420, h: 2.6, brake: 9 },
    bike: { vmax: 46, acc: 9.5, grip: 9.5, steer: 0.75, mass: 260, hp: 38, h: 1.3, brake: 13 },
    tech: { vmax: 39, acc: 7.2, grip: 7.6, steer: 0.6, mass: 2500, hp: 440, h: 1.9, brake: 12 },
  };
  function mkCar(rig, kind, o) {
    o = o || {}; const d = rig.dims, sp = SPEC[o.spec || kind] || SPEC.sedan;
    return { rig, kind, spec: sp, bike: kind === 'bike', x: o.x || 0, y: o.y || 0, z: o.z || 0, h: o.h || 0, vx: 0, vz: 0, vy: 0, w: 0, vf: 0, vr: 0,
      air: false, airT: 0, pit: 0, rol: 0, gp: 0, gr: 0, leanX: 0, leanZ: 0, bodyY: 0, bodyV: 0, ax: 0, az: 0, steer: 0, spin: 0, slip: 0, gY: 0, land: 0,
      L: d.length, W: d.width, H: sp.h, wb: d.wheelBase, tr: Math.max(0.3, d.track || 0.3), wr: d.wheelRadius || 0.33, ctl: { thr: 0, brk: 0, st: 0, hb: 0 },
      hp: o.hp || sp.hp, hp0: o.hp || sp.hp, flat: 0, onWater: false, wet: 0, bumpT: 0, hitT: -9, wall: 0, tumble: null, dead: false, wash: !!o.wash, solid: true, s: 0, sd: 0, near: {} };
  }
  const _sol = [], _gq = { y: 0, flat: true };
  // the ground under a point for a car at height yRef: the map's ground, our ramps and debris, the flat tops of colliders it can drive onto
  function groundAt(x, z, yRef, cols, ncol) {
    const W = S.world; let g = W.ground(x, z);
    for (const r of S.ramps) { if (!r.on) continue; const lx = x - r.x, lz = z - r.z, u = lx * r.dx + lz * r.dz, v = lx * r.dz - lz * r.dx; if (u < 0 || u > r.len || Math.abs(v) > r.w / 2) continue; const y = r.y + r.hgt * Math.pow(u / r.len, r.curve || 1); if (y > g && y < yRef + 1.4) g = y; }
    if (cols) for (let i = 0; i < ncol; i++) { const c = cols[i]; if (c.flat === false || c.y1 > yRef + 0.6 || c.y1 <= g) continue; if (x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) continue; g = c.y1; }
    return g;
  }
  const _wp = [[0, 0], [0, 0], [0, 0], [0, 0]], _wy = [0, 0, 0, 0];
  function carStep(c, dt, full) {
    const sp = c.spec, ctl = c.ctl, sh = Math.sin(c.h), ch = Math.cos(c.h), fx = sh, fz = ch, rx = -ch, rz = sh;
    // the colliders around (one query a step), the wheels' ground
    const ncol = full ? S.world.solids(c.x, c.z, c.L * 0.6 + 1.5, _sol) : 0;
    const hb = c.wb / 2, ht = c.bike ? 0.25 : c.tr / 2;
    _wp[0][0] = c.x + fx * hb + rx * ht; _wp[0][1] = c.z + fz * hb + rz * ht; _wp[1][0] = c.x + fx * hb - rx * ht; _wp[1][1] = c.z + fz * hb - rz * ht;
    _wp[2][0] = c.x - fx * hb + rx * ht; _wp[2][1] = c.z - fz * hb + rz * ht; _wp[3][0] = c.x - fx * hb - rx * ht; _wp[3][1] = c.z - fz * hb - rz * ht;
    let gs = 0; for (let k = 0; k < 4; k++) { _wy[k] = groundAt(_wp[k][0], _wp[k][1], c.y, _sol, ncol); gs += _wy[k]; }
    const gC = gs / 4, front = (_wy[0] + _wy[1]) / 2, rear = (_wy[2] + _wy[3]) / 2, right = (_wy[0] + _wy[2]) / 2, left = (_wy[1] + _wy[3]) / 2;
    const gp = Math.atan2(front - rear, c.wb), gr = c.bike ? 0 : Math.atan2(left - right, c.tr); // pitch (nose up +), roll (+ = right side up)
    // slope: the ground's fall line pushes the car along it (the wash banks pull it back to the bed)
    const gradF = (front - rear) / c.wb, gradR = c.bike ? 0 : (right - left) / (c.tr || 1);
    let vf = c.vx * fx + c.vz * fz, vr = c.vx * rx + c.vz * rz;
    // vertical: stick to the ground unless it falls away faster than gravity
    const ballY = c.y + c.vy * dt - 0.5 * G * dt * dt;
    if (c.air) { c.vy -= G * dt; c.y += c.vy * dt; c.airT += dt; if (c.y <= gC) { c.land = Math.max(0, -c.vy); c.y = gC; c.air = false; c.vy = 0; } }
    else if (gC < ballY - 0.06 && c.vy > 1.2) { c.air = true; c.airT = 0; c.y = ballY; c.vy -= G * dt; }
    else { const vyG = (gC - c.y) / Math.max(dt, 1e-3); c.vy = clamp(vyG, -30, 30); c.y = gC; }
    c.gY = gC;
    const grounded = !c.air;
    // controls -> forces (grounded only)
    let st = clamp(ctl.st, -1, 1); c.steer = damp(c.steer, st, 9, dt);
    if (grounded) {
      const vmax = sp.vmax * (c.flat ? 0.72 : 1) * (c.hp <= 0 ? 0.4 : 1) * (c.boost || 1), thr = ctl.thr, brk = ctl.brk;
      if (thr > 0.01) { const a = sp.acc * (1 - Math.pow(clamp(vf / vmax, 0, 1), 2)) * thr * (vf < -0.5 ? 2.2 : 1); vf += a * dt; }
      if (brk > 0.01) { if (vf > 0.6) vf = Math.max(0, vf - sp.brake * brk * dt); else vf = Math.max(-9, vf - sp.acc * 0.7 * brk * dt); }
      if (thr < 0.01 && brk < 0.01) vf = damp(vf, 0, 0.25, dt);
      vf -= 0.0011 * vf * Math.abs(vf) * dt;
      if (ctl.hb > 0.1) vf = damp(vf, 0, 0.9 * ctl.hb, dt);
      // gravity along the slope
      vf -= gradF * G * 0.95 * dt; vr -= gradR * G * 0.95 * dt;
      // lateral grip (the handbrake and a flat tyre let the rear go)
      const grip = sp.grip * (ctl.hb > 0.1 ? 0.17 : 1) * (c.flat ? 0.55 : 1) * (c.onWater ? 0.8 : 1);
      const vr0 = vr; vr = damp(vr, 0, grip, dt); c.slip = Math.abs(vr0) > 3.2 ? Math.min(1, (Math.abs(vr0) - 3.2) / 6) : 0;
      // yaw: the bicycle model's rate, eased in; the handbrake swings the tail out
      const vabs = Math.abs(vf), stA = -c.steer * sp.steer / (1 + vabs / 22) + (c.flat ? c.flatPull || 0 : 0), wM = (ctl.hb > 0.1 ? 3.2 : 1) * (c.bike ? 17 : 15) / Math.max(vabs, 5), wT = clamp(vf * Math.tan(stA) / c.wb * (ctl.hb > 0.1 ? 1.65 : 1), -wM, wM); // grip caps the yaw rate (~1.5 g)
      c.w = damp(c.w, wT, ctl.hb > 0.1 ? 4 : 10, dt);
    } else { c.w = damp(c.w, 0, 0.6, dt); c.slip = 0; }
    c.vf = vf; c.vr = vr;
    const nvx = fx * vf + rx * vr, nvz = fz * vf + rz * vr; c.ax = (nvx - c.vx) / Math.max(dt, 1e-3); c.az = (nvz - c.vz) / Math.max(dt, 1e-3); c.vx = nvx; c.vz = nvz;
    c.h = wrap(c.h + c.w * dt); c.x += c.vx * dt; c.z += c.vz * dt;
    // attitude: the ground's pitch / roll, the suspension leaning against the acceleration, a nose-down pitch in the air
    const la = c.ax * fx + c.az * fz, lr = c.ax * rx + c.az * rz;
    if (grounded) { c.gp = damp(c.gp, gp, 16, dt); c.gr = damp(c.gr, gr, 16, dt); }
    else { c.gp = damp(c.gp, clamp(Math.atan2(c.vy, Math.max(4, Math.abs(vf))) * 0.75, -0.5, 0.45), 2.2, dt); c.gr = damp(c.gr, 0, 1.5, dt); }
    c.leanZ = damp(c.leanZ, clamp(-la * 0.006, -0.06, 0.06), 6, dt);
    c.leanX = damp(c.leanX, c.bike ? clamp(-c.w * Math.abs(vf) / G * 0.95, -0.7, 0.7) : clamp(-lr * 0.008, -0.075, 0.075), c.bike ? 5 : 6, dt);
    if (c.land > 0) { c.bodyV -= Math.min(6, c.land) * 0.6; if (c.land > 3 && full) landFx(c); c.land = 0; }
    c.bodyV += (-c.bodyY * 120 - c.bodyV * 11) * dt; c.bodyY += c.bodyV * dt;
    c.spin += vf / (c.wr || 0.35) * dt;
    c.onWater = false; if (c.wash && window.HLA && HLA.washD) { const dd = HLA.washD(c.x, c.z); c.sd = dd; if (Math.abs(dd) < 3.6 && c.y < -9.1) c.onWater = true; }
    return ncol;
  }
  // collisions against boxes (map colliders, our obstacles) and the wash's walls: two circles along the car
  const _cc = [[0, 0], [0, 0]];
  function carCollide(c, dt, ncol, onHit) {
    const fx = Math.sin(c.h), fz = Math.cos(c.h), r = c.bike ? 0.42 : c.W / 2 + 0.04, off = c.bike ? 0.45 : Math.max(0, c.L / 2 - r);
    _cc[0][0] = c.x + fx * off; _cc[0][1] = c.z + fz * off; _cc[1][0] = c.x - fx * off; _cc[1][1] = c.z - fz * off;
    let hit = 0;
    const box = (minX, minZ, maxX, maxZ, y0, y1, ob) => {
      if (y1 < c.y + 0.4 || y0 > c.y + c.H) return;
      for (let k = 0; k < 2; k++) { const px = _cc[k][0], pz = _cc[k][1], qx = clamp(px, minX, maxX), qz = clamp(pz, minZ, maxZ); let nx = px - qx, nz = pz - qz, d = hyp(nx, nz);
        if (d >= r) continue; if (d < 1e-4) { const dl = px - minX, dr = maxX - px, dn = pz - minZ, ds = maxZ - pz, m = Math.min(dl, dr, dn, ds); nx = m === dl ? -1 : m === dr ? 1 : 0; nz = m === dn ? -1 : m === ds ? 1 : 0; d = 0; } else { nx /= d; nz /= d; }
        const pen = r - d; c.x += nx * pen; c.z += nz * pen; _cc[0][0] += nx * pen; _cc[0][1] += nz * pen; _cc[1][0] += nx * pen; _cc[1][1] += nz * pen;
        const vn = c.vx * nx + c.vz * nz; if (vn < 0) { c.vx -= vn * nx * 1.25; c.vz -= vn * nz * 1.25; c.vx *= 0.9; c.vz *= 0.9; const imp = -vn; if (imp > hit) hit = imp; if (onHit) onHit(c, imp, qx, c.y + 0.8, qz, nx, nz, ob); c.w += (k ? -1 : 1) * clamp(imp * 0.05, 0, 1.2) * Math.sign(fx * nz - fz * nx); } }
    };
    for (let i = 0; i < ncol; i++) { const b = _sol[i]; box(b.minX, b.minZ, b.maxX, b.maxZ, b.y0, b.y1, null); }
    for (const o of S.obs) { if (!o.on) continue; if (o.r) { if (Math.abs(o.x - c.x) > o.r + 4 || Math.abs(o.z - c.z) > o.r + 4) continue;
        if (o.y1 < c.y + 0.4 || o.y0 > c.y + c.H) continue;
        for (let k = 0; k < 2; k++) { const px = _cc[k][0], pz = _cc[k][1], dx = px - o.x, dz = pz - o.z, d = hyp(dx, dz) || 1e-3, R = o.r + r; if (d >= R) continue; const nx = dx / d, nz = dz / d, pen = R - d;
          c.x += nx * pen; c.z += nz * pen; _cc[0][0] += nx * pen; _cc[0][1] += nz * pen; _cc[1][0] += nx * pen; _cc[1][1] += nz * pen;
          const vn = c.vx * nx + c.vz * nz; if (vn < 0) { c.vx -= vn * nx * 1.3; c.vz -= vn * nz * 1.3; c.vx *= 0.88; c.vz *= 0.88; if (-vn > hit) hit = -vn; if (onHit) onHit(c, -vn, o.x + nx * o.r, c.y + 0.8, o.z + nz * o.r, nx, nz, o); } } }
      else { if (c.x < o.minX - 4 || c.x > o.maxX + 4 || c.z < o.minZ - 4 || c.z > o.maxZ + 4) continue; box(o.minX, o.minZ, o.maxX, o.maxZ, o.y0, o.y1, o); } }
    // the wash: the banks turn into a wall two thirds of the way up
    if (c.wash && window.HLA && HLA.washD) { const d = HLA.washD(c.x, c.z), lim = S.wallLim ? S.wallLim(c.z) : 29.5; if (Math.abs(d) > lim && c.z > (S.wallZ0 || 560) && !c.noWall) {
        const zz = c.z, m = (HLA.washX(zz + 2) - HLA.washX(zz - 2)) / 4, l = Math.sqrt(1 + m * m), ax = 1 / l, az = -m / l, sg = d > 0 ? -1 : 1, nx = ax * sg, nz = az * sg, pen = Math.abs(d) - lim;
        c.x += nx * pen; c.z += nz * pen; const vn = c.vx * nx + c.vz * nz; if (vn < 0) { c.vx -= vn * nx * 1.3; c.vz -= vn * nz * 1.3; c.vx *= 0.94; c.vz *= 0.94; if (-vn > hit) hit = -vn; if (onHit) onHit(c, -vn, c.x - nx * 1.2, c.y + 0.6, c.z - nz * 1.2, nx, nz, 'wall'); } } }
    return hit;
  }
  // the rig follows the car: the group on the ground (heading, ground pitch / roll), the body leans and bounces, wheels spin and steer
  const _e = { v: null };
  function carPose(c, dt) {
    const g = c.rig.group, b = c.rig.body;
    g.position.set(c.x, c.y, c.z);
    if (c.tumble) { g.rotation.set(c.tumble.p, c.h, c.tumble.r, 'YXZ'); }
    else g.rotation.set(-c.gp, c.h, c.bike ? c.leanX : c.gr, 'YXZ');
    if (b) { b.position.y = (c.rig.bodyY0 || 0) + c.bodyY * (c.bike ? 0.3 : 1); b.rotation.x = c.bike ? 0 : c.leanZ; b.rotation.z = c.bike ? 0 : c.leanX; }
    const ws = c.rig.wheels; if (ws) for (let i = 0; i < ws.length; i++) { const w = ws[i]; if (w.spin) w.spin.rotation.x = c.spin; }
    try { c.rig.setSteer(c.steer); } catch (e) {}
    if (c.rig.shadow) c.rig.shadow.visible = !c.air || c.y - c.gY < 3;
  }
  function landFx(c) { const fx = S.fx; if (!fx) return; fx.burst('dust', c.x, c.y + 0.2, c.z, { n: 8, spread: 1.6, speed: 3, size: 1.6, life: 1.4 }); if (c.land > 6) { fx.burst('spark', c.x, c.y + 0.3, c.z, { n: 10, speed: 6 }); }
    if (c === S.car) { sfx('carCrush', { intensity: clamp(c.land / 14, 0.15, 0.6), x: c.x, y: c.y, z: c.z, vol: 0.6 }); S.cam.trauma = Math.min(1, S.cam.trauma + c.land * 0.04); } }

  /* ================================================================ AI driving: steer toward a point at a speed */
  function driveTo(c, tx0, tz0, vT, dt, o) {
    const dx = tx0 - c.x, dz = tz0 - c.z, d = hyp(dx, dz), a = wrap(Math.atan2(dx, dz) - c.h), vf = c.vf;
    let st = clamp(-a * (o && o.gain || 2.0) - c.w * 0.18, -1, 1); if (vf < -0.5) st = -st;
    c.ctl.st = st; c.ctl.hb = 0;
    const want = Math.abs(a) > 1.6 && d < 14 ? -4 : vT * (Math.abs(a) > 0.9 ? 0.6 : 1);
    if (want > vf + 0.6) { c.ctl.thr = clamp((want - vf) * 0.35 + 0.35, 0, 1); c.ctl.brk = 0; }
    else if (want < vf - 1.2) { c.ctl.thr = 0; c.ctl.brk = clamp((vf - want) * 0.25, 0.15, 1); }
    else { c.ctl.thr = 0.3; c.ctl.brk = 0; }
    return d;
  }

  /* ================================================================ input: keys + mouse under pointer lock; touch: the engine's left stick, a drag on the right half, DOM buttons */
  function newInp() { return { thr: 0, brk: 0, st: 0, hb: false, fire: false, zoom: false, lookX: 0, lookY: 0, seat: false, cam: false, horn: false, use: false }; }
  function bindInput() {
    const H = S.H, cv = H.canvas, L = S.listeners;
    const add = (el, ev, fn, opt) => { if (!el) return; el.addEventListener(ev, fn, opt); L.push([el, ev, fn, opt]); };
    add(cv, 'mousedown', e => { if (!S || Input.touchMode) return; if (!H.mouse.locked && !S.o.noLock) return; if (e.button === 0) S.mb |= 1; else if (e.button === 2) S.mb |= 2; });
    add(window, 'mouseup', e => { if (!S) return; if (e.button === 0) S.mb &= ~1; else if (e.button === 2) S.mb &= ~2; });
    add(window, 'blur', () => { if (S) S.mb = 0; });
    add(cv, 'wheel', e => { if (!S) return; e.preventDefault(); }, { passive: false });
    // the one-shot keys: queued on keydown (not on auto-repeat), taken by the next update
    add(window, 'keydown', e => { if (!S || e.repeat) return; const k = KQ[e.code]; if (k) S.kq[k] = true; });
    add(document, 'pointerlockchange', () => { if (!S) return; if (document.pointerLockElement !== cv) { S.mb = 0; if (S.hadLock && HRide.active && !H.paused && !S.frozen && !Input.touchMode && !(window.HHack && HHack.active) && H.interior === S.int) { try { H.pause(); } catch (e) {} } S.hadLock = false; } else S.hadLock = true; });
  }
  function unbindInput() { for (const l of S.listeners) { try { l[0].removeEventListener(l[1], l[2], l[3]); } catch (e) {} } S.listeners.length = 0; }
  // a key press acts once, however many updates a frame runs
  const KQ = { KeyC: 'c', KeyV: 'v', KeyH: 'h', KeyE: 'e' };
  function edge(k) { const q = S.kq, r = !!q[k]; q[k] = false; return r; }
  function readInput() {
    const I = S.inp, H = S.H, tb = S.tb; I.thr = I.brk = I.st = 0; I.hb = I.fire = I.zoom = false; I.lookX = I.lookY = 0; I.seat = I.cam = I.horn = I.use = false;
    const touch = S.touch = !!Input.touchMode;
    if (H.paused) { S.mb = 0; tb.fire = tb.hb = false; }
    if (S.frozen || H.paused || (window.HHack && HHack.active)) { S.kq.c = S.kq.v = S.kq.h = S.kq.e = false; }
    if (S.frozen || (window.HHack && HHack.active)) { H.mouse.dx = H.mouse.dy = 0; S.mb = 0; S.aimPrev = null; for (const n in tb.p) tb.p[n] = false; tb.dx = tb.dy = 0; return; }
    if (!touch) {
      const spike = Math.abs(H.mouse.dx) > 320 || Math.abs(H.mouse.dy) > 320, k = HRide.sens * fovK();
      I.lookX = spike ? 0 : -H.mouse.dx * k; I.lookY = spike ? 0 : -H.mouse.dy * k * (HRide.invertY ? -1 : 1); H.mouse.dx = H.mouse.dy = 0;
      const up = H.key('KeyW', 'ArrowUp'), dn = H.key('KeyS', 'ArrowDown'); I.thr = up ? 1 : 0; I.brk = dn ? 1 : 0;
      I.st = (H.key('KeyD', 'ArrowRight') ? 1 : 0) - (H.key('KeyA', 'ArrowLeft') ? 1 : 0); I.hb = H.key('Space');
      I.fire = !!(S.mb & 1); I.zoom = !!(S.mb & 2); I.seat = edge('c'); I.cam = edge('v'); I.horn = edge('h'); I.use = edge('e');
    } else {
      H.mouse.dx = H.mouse.dy = 0; const st = Input.sticks.aim, k = HRide.sensTouch * fovK();
      if (st) { if (S.aimPrev && S.aimPrev.id === st.id) { I.lookX = -(st.x - S.aimPrev.x) * k; I.lookY = -(st.y - S.aimPrev.y) * k; S.aimPrev.x = st.x; S.aimPrev.y = st.y; } else S.aimPrev = { id: st.id, x: st.x, y: st.y }; } else S.aimPrev = null;
      I.lookX -= tb.dx * k; I.lookY -= tb.dy * k; tb.dx = tb.dy = 0;
      const m = H.moveInput(); I.st = Math.abs(m.x) > 0.1 ? m.x : 0; I.thr = m.y < -0.15 ? clamp(-m.y * 1.2, 0, 1) : 0; I.brk = m.y > 0.3 ? clamp(m.y * 1.2, 0, 1) : 0;
      I.hb = tb.hb; I.fire = tb.fire; I.zoom = tb.zoomOn; I.seat = tb.p.seat; I.cam = tb.p.cam; I.horn = tb.p.horn; I.use = tb.p.use; for (const n in tb.p) tb.p[n] = false;
    }
    if (HRide.T.bot) { I.thr = I.brk = I.st = 0; I.hb = I.fire = false; I.lookX = I.lookY = 0; }
  }
  function fovK() { const c = S.H.camera; return Math.tan((c.fov || 60) * PI / 360) / Math.tan(31 * PI / 180); }

  /* ================================================================ the crew: borrowed rigs on the seats, posed every frame */
  function borrow(rig) { if (!rig || !rig.group) return; if (S.borrowed.some(b => b.rig === rig)) return; const g = rig.group; S.borrowed.push({ rig, parent: g.parent || null, p: g.position.clone(), r: g.rotation.clone(), s: g.scale.clone(), v: g.visible }); }
  function giveBack(rig) { const i = S.borrowed.findIndex(b => b.rig === rig); if (i < 0) return; const b = S.borrowed[i]; S.borrowed.splice(i, 1); const g = rig.group; if (g.parent) g.parent.remove(g); if (b.parent) b.parent.add(g); g.position.copy(b.p); g.rotation.copy(b.r); g.scale.copy(b.s); g.visible = b.v; }
  function havePose(n) { return !!(window.HModels && ((HModels.LA_POSES && HModels.LA_POSES.indexOf(n) >= 0) || (HModels.POSES && HModels.POSES.indexOf && HModels.POSES.indexOf(n) >= 0))); }
  const PAX_SEATS = { van: ['passenger', 'rearL', 'rearR', 'backL', 'backR', 'rearM', 'backM'], pickup: ['passenger', 'bench', 'bedL', 'bedR'] };
  // seat places in rig space (the kit's seats give the hip point; the bench / bed ones are ours)
  function seatPos(rig, seat) {
    const s = rig.seats || {}; if (s[seat]) return s[seat];
    if (seat === 'bench') { const d = s.driver || [0.42, 0.66, -0.08]; return [0, d[1], d[2] + 0.04]; }
    if (seat === 'bedL') return [0.62, 0.95, -2.35]; if (seat === 'bedR') return [-0.62, 0.95, -2.35];
    return null;
  }
  function seatRig(m, seat) {
    const V = S.car.rig, g = m.rig.group, gun = seat === 'gunner';
    if (gun && V.gun) { if (g.parent !== V.gun.yaw) { if (g.parent) g.parent.remove(g); V.gun.yaw.add(g); } const gp = V.gun.yaw.position, sp = (V.seats && V.seats.gunner) || [0, 0.74, -1.9];
      g.position.set(sp[0] - gp.x, sp[1] - gp.y, sp[2] - gp.z + 0.05); g.rotation.set(0, 0, 0); g.visible = true; m.seat = seat; return; }
    const sp = seatPos(V, seat); if (!sp) { g.visible = false; m.seat = null; return; }
    if (g.parent !== V.body) { if (g.parent) g.parent.remove(g); V.body.add(g); }
    const sh = m.rig.seatHeight || 0.44 * (m.rig.height ? m.rig.height / 1.8 : 1), bed = seat === 'bedL' || seat === 'bedR';
    g.position.set(sp[0], sp[1] - (bed ? 0 : sh) + (bed ? 0 : 0.0), sp[2] - (bed ? 0 : 0.1)); g.rotation.set(0, bed ? (seat === 'bedL' ? -PI / 2 : PI / 2) : 0, 0); g.visible = true; m.seat = seat;
  }
  function setCrew(crew) {
    crew = crew || {}; const old = S.crew, keep = new Set(), V = S.car && S.car.rig; if (!V) return;
    const nc = { driver: crew.driver && crew.driver.rig ? { id: crew.driver.id, rig: crew.driver.rig } : crew.driver ? { id: crew.driver.id, rig: null } : null,
      gunner: crew.gunner ? { id: crew.gunner.id, rig: crew.gunner.rig || null } : null, pax: (crew.pax || []).map(p => ({ id: p.id, rig: p.rig || null })) };
    for (const m of [nc.driver, nc.gunner].concat(nc.pax)) if (m && m.rig) keep.add(m.rig);
    for (const m of [old.driver, old.gunner].concat(old.pax || [])) if (m && m.rig && !keep.has(m.rig) && !(m.own)) giveBack(m.rig);
    S.crew = nc;
    if (nc.driver && nc.driver.rig) { borrow(nc.driver.rig); seatRig(nc.driver, 'driver'); }
    if (nc.gunner && nc.gunner.rig) { if (V.gun) { borrow(nc.gunner.rig); seatRig(nc.gunner, 'gunner'); } else nc.pax.unshift(nc.gunner); }
    const seats = (PAX_SEATS[S.vkind] || PAX_SEATS.van).slice(); for (const m of nc.pax) { if (!m.rig) continue; borrow(m.rig); const st = seats.shift(); if (st) seatRig(m, st); else { m.rig.group.visible = false; m.seat = null; } }
    crewVis();
  }
  function crewVis() { const low = S.q === 'low'; for (const m of S.crew.pax || []) if (m.rig && m.seat) m.rig.group.visible = !low || m.seat === 'passenger'; }
  function crewTick(dt) {
    const t = S.time, c = S.crew, car = S.car; if (!car) return;
    const dr = c.driver; if (dr && dr.rig && dr.seat) { const r = dr.rig; r.steer = clamp(car.steer * 1.1, -1, 1); try { r.setPose((S.o && S.o.driverPose) || 'drive', t, 1); } catch (e) {} r.group.visible = S.cam.vis !== 'hood'; }
    const gm = c.gunner; if (gm && gm.rig && gm.seat === 'gunner') { const r = gm.rig, V = car.rig; if (V.gun) { r.aimYaw = 0; r.aimPitch = -V.gun.pitch.rotation.x; }
      try { r.setPose(havePose('gunner') ? 'gunner' : 'aim2', t, S.gunS.firing ? 0.5 + 0.5 * Math.sin(t * 60) : 0); } catch (e) {} r.group.visible = !(S.seat === 'gunner' && S.cam.vis === 'gunner' && S.cam.close); }
    if (S.q !== 'low' || true) for (const m of c.pax || []) if (m.rig && m.seat && m.rig.group.visible) { const bed = m.seat === 'bedL' || m.seat === 'bedR'; try { m.rig.setPose(bed ? (havePose('rifleCrouch') ? 'rifleCrouch' : 'sit') : 'sit', t + (m.rig.group.id % 7), bed ? 0.2 : 1); } catch (e) {} }
  }

  /* ================================================================ dressing: what a session adds to the map (all of it freed at close)
     the kit's builds land in HLAKit._geos; ours are taken out of that list and disposed by us (props stay in the kit's cache) */
  function ownGeo(fn) { const K = HLAKit, g0 = K._geos.length, r = fn(); const add = K._geos.splice(g0); for (const g of add) S.geos.push(g); return r; }
  function addMesh(g, mat, parent) { const m = ownGeo(() => HLAKit.mesh(g, mat)); (parent || S.grp).add(m); return m; }
  function addProp(name, opts, x, y, z, h, parent) { const p = HLAKit.prop(name, opts || {}); p.position.set(x, y, z); p.rotation.y = h || 0; (parent || S.grp).add(p); return p; }
  // people made here are kept between opens (one set per renderer): a rig's dispose() leaves its textures behind, so they are made once
  const _pc = { r: null, list: [] };
  function person(kind, seed) {
    const R = S.H.renderer; if (_pc.r !== R) { for (const e of _pc.list) { try { if (e.rig.group.parent) e.rig.group.parent.remove(e.rig.group); e.rig.dispose && e.rig.dispose(); } catch (er) {} } _pc.list.length = 0; _pc.r = R; }
    let e = null; for (const q of _pc.list) if (!q.used && q.kind === kind && q.seed === seed) { e = q; break; }
    if (!e) { e = { kind, seed, used: false, rig: HModels.person(kind, { seed }) }; _pc.list.push(e); }
    e.used = true; const g = e.rig.group; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1); g.visible = true; S.cRigs.push(e); return e.rig;
  }
  function releasePeople() { for (const e of S.cRigs) { e.used = false; try { if (e.rig.group.parent) e.rig.group.parent.remove(e.rig.group); } catch (er) {} } S.cRigs.length = 0; }
  function addScatter(list, parent) { if (!list.length) return null; const g = HLAKit.scatter(list); (parent || S.grp).add(g); S.scatters.push(g); return g; }
  const wX = z => HLA.washX(z);
  function gY(x, z) { return S.world.ground(x, z); }

  /* ---- the wash corridor: the line the AI drives (and the bot), which side of the bridge pillars it takes, the set pieces on it */
  const LANE = [[452, 27.5], [520, 27.5], [600, 9], [1095, 9], [1205, -9], [1555, -9], [1615, 9], [2085, 9], [2195, -9], [2655, -9], [2700, 0], [2990, 0]];
  function laneD(z) { if (z <= LANE[0][0]) return LANE[0][1]; for (let i = 1; i < LANE.length; i++) if (z <= LANE[i][0]) { const a = LANE[i - 1], b = LANE[i]; return lerp(a[1], b[1], sstep(a[0], b[0], z)); } return LANE[LANE.length - 1][1]; }
  const WZ = { start: 458, ramp1: 1150, scaf: 1657, ramp2: 2140, tun0: 2700, tun1: 2860, gate: 2866, end: 2935 };
  function washPath() { const pts = []; for (let z = 452; z <= 2990; z += 5) pts.push([wX(z) + laneD(z), 0, z]); return mkPath(pts); }
  // where the bridges cross: their decks are colliders spanning the wash at y -1.3 .. 0; HLA gives their one central pillar no collider
  function findBridges() {
    const out = [], tmp = []; for (let z = 560; z < 2700; z += 3) { const x = wX(z), n = S.world.solids(x, z, 4, tmp);
      for (let i = 0; i < n; i++) { const c = tmp[i]; if (c.y0 > -2.2 && c.y1 < 0.8 && c.maxZ - c.minZ < 45 && c.maxX - c.minX > 12 && c.minX < x && c.maxX > x) { const zc = (c.minZ + c.maxZ) / 2; if (!out.some(b => Math.abs(b.z - zc) < 6)) out.push({ z: zc, w: c.maxZ - c.minZ }); } } }
    return out.sort((a, b) => a.z - b.z);
  }
  function buildWash() {
    const K = HLAKit, P = S.path, g = K.geo(), gr = K.geo(), cc = '#a59f94', cd = '#8d877c';
    S.bridges = findBridges();
    // the bridge pillars: colliders (and a dirty skirt where the water hits them), tags on two of their faces
    const tags = ['jackals', 'tag1', 'cobras', 'tag2', 'sofa', 'tag3', 'jackals', 'vega'];
    S.bridges.forEach((b, i) => { const x = wX(b.z); S.obs.push({ on: true, minX: x - 1.25, maxX: x + 1.25, minZ: b.z - 1.25, maxZ: b.z + 1.25, y0: -12, y1: -1.2, kind: 'pillar' });
      g.col('#6e6a62').rm(0.95, 0).box(x, -9.6, b.z, 2.56, 0.7, 2.56); const tg = tags[i % tags.length], w = tg === 'sofa' ? 2.3 : 2.2, h = tg === 'sofa' ? 1.15 : (tg === 'jackals' || tg === 'cobras' ? 2.1 : 1.1), y0 = -8.4;
      gr.sign(tg, [x + 1.1, y0, b.z - 1.262], [x - 1.1, y0, b.z - 1.262], [x - 1.1, y0 + h, b.z - 1.262], [x + 1.1, y0 + h, b.z - 1.262]);
      if (i % 2) gr.sign(tags[(i + 3) % tags.length], [x + 1.262, y0, b.z + 1.0], [x + 1.262, y0, b.z - 1.0], [x + 1.262, y0 + 1.0, b.z - 1.0], [x + 1.262, y0 + 1.0, b.z + 1.0]); });
    // storm drains in the banks: a headwall, a dark mouth, a grille, a slime streak down to the low-flow channel
    for (let z = 610, side = 1, i = 0; z < 2660; z += 95 + ((i * 37) % 60), side = -side, i++) {
      if (S.bridges.some(b => Math.abs(b.z - z) < 9)) continue; const x0 = wX(z), d = 22.2 * side, x = x0 + d, y = -9, f = -side;
      g.push().tr(x, y, z).ry(side > 0 ? -PI / 2 : PI / 2); // local +z faces the channel
      g.col(cd).rm(0.95, 0).box(0, 0, -0.9, 3.6, 2.5, 1.6); g.col('#0a0b0c').rm(1, 0).box(0, 0.05, 0.0, 2.2, 1.7, 0.2); g.col('#3a3c3e').rm(0.6, 0.6);
      for (let k = -2; k <= 2; k++) g.box(k * 0.42, 0.05, 0.12, 0.07, 1.7, 0.07); g.box(0, 0.86, 0.12, 2.2, 0.07, 0.07);
      g.col('#40483a').rm(0.4, 0).box(0, 0.002, 2.4, 1.3, 0.012, 4.6); g.pop();
      void f; }
    // tags on the banks (laid on the slope, a few cm off it), the Jackals' paw every few hundred metres
    const bank = (d) => -9 + (Math.abs(d) - 22) * 9 / 13;
    for (let z = 700, i = 0; z < 2640; z += 120 + ((i * 53) % 90), i++) { const side = i % 2 ? 1 : -1, tg = ['jackals', 'tag2', 'sofa', 'tag1', 'cobras', 'tag3', 'vega'][i % 7], len = tg === 'jackals' || tg === 'cobras' ? 5 : 7, d0 = 24.5, d1 = 29.5;
      const xa = wX(z) + side * d0, xb = wX(z + len) + side * d0, xc = wX(z + len) + side * d1, xd = wX(z) + side * d1, ya = bank(d0) + 0.06, yc = bank(d1) + 0.06;
      if (side > 0) gr.sign(tg, [xa, ya, z], [xb, ya, z + len], [xc, yc, z + len], [xd, yc, z]); else gr.sign(tg, [xb, ya, z + len], [xa, ya, z], [xd, yc, z], [xc, yc, z + len]); }
    // the two ramps: a broken slab on a rubble pile, rebar out of its lip (on the corridor, over the low-flow channel)
    S.rampDefs = [];
    for (const zr of [WZ.ramp1, WZ.ramp2]) { const s0 = P.near(wX(zr) + laneD(zr), zr).s - 7, a = P.at(s0), len = 8.5, wd = 5.2, hgt = 1.75;
      const r = { on: true, x: a.x, z: a.z, dx: a.dx, dz: a.dz, len, w: wd, y: gY(a.x, a.z) - 0.02, hgt, curve: 1.35, s: s0 }; S.ramps.push(r); S.rampDefs.push(r);
      g.push().tr(a.x, r.y, a.z).ry(a.h); const N = 6, hw = wd / 2; g.col('#9a958c').rm(0.92, 0);
      for (let k = 0; k < N; k++) { const u0 = len * k / N, u1 = len * (k + 1) / N, y0 = hgt * Math.pow(k / N, 1.35), y1 = hgt * Math.pow((k + 1) / N, 1.35);
        g.quad([hw, y0, u0], [-hw, y0, u0], [-hw, y1, u1], [hw, y1, u1]); g.col('#7d786f'); g.quad([-hw, y0 - 0.25, u0], [-hw, y1 - 0.25, u1], [-hw, y1, u1], [-hw, y0, u0]); g.quad([hw, y1 - 0.25, u1], [hw, y0 - 0.25, u0], [hw, y0, u0], [hw, y1, u1]); g.col('#9a958c'); }
      g.col('#7d786f').quad([-hw, hgt - 0.3, len], [hw, hgt - 0.3, len], [hw, hgt, len], [-hw, hgt, len]);
      g.col('#5e5a54').rm(1, 0); for (let k = 0; k < 9; k++) { const u = len * (0.35 + 0.07 * k), sw = 0.7 + ((k * 7) % 5) * 0.25; g.push().tr(((k * 5) % 9 - 4) * 0.55, 0, u).ry(k * 0.7).rz(((k % 3) - 1) * 0.2); g.box(0, -0.2, 0, sw, hgt * Math.pow(u / len, 1.35) * 0.85 + 0.2, sw * 0.8); g.pop(); }
      g.col('#5a3a28').rm(0.6, 0.6); for (let k = 0; k < 6; k++) g.tube([[-hw + 0.5 + k * 0.8, hgt - 0.12, len - 0.05], [-hw + 0.45 + k * 0.82, hgt + 0.25 + (k % 2) * 0.2, len + 0.35]], 0.018, 4, {});
      g.pop(); gr.sign('arrow', ...(() => { const q = []; for (const [u, v] of [[-0.7, 0.4], [0.7, 0.4], [0.7, 1.8], [-0.7, 1.8]]) { const y = hgt * Math.pow(v / len, 1.35) + 0.03; q.push([a.x - a.dz * u + a.dx * v, r.y + y, a.z + a.dx * u + a.dz * v]); } return q; })()); }
    // the culvert at the end: a headwall with one wide mouth, a roof slab, walls, beams and sodium lamps inside, the flood gate at the exit
    const T0 = WZ.tun0, T1 = WZ.tun1, IW = 14, IH = 5.6;
    const sl = 3; for (let z = T0; z < T1; z += sl) { const xa = wX(z), xb = wX(z + sl); g.col(cc).rm(0.95, 0);
      // roof (top at the street, a beam every 9 m), side walls
      g.quad([xb - 36, 0.35, z + sl], [xb + 36, 0.35, z + sl], [xa + 36, 0.35, z], [xa - 36, 0.35, z]);
      g.col('#5f5b55').quad([xa - IW, -9 + IH, z], [xa + IW, -9 + IH, z], [xb + IW, -9 + IH, z + sl], [xb - IW, -9 + IH, z + sl]);
      g.col('#77726a').quad([xa + IW, -9.6, z], [xb + IW, -9.6, z + sl], [xb + IW, -9 + IH, z + sl], [xa + IW, -9 + IH, z]).quad([xb - IW, -9.6, z + sl], [xa - IW, -9.6, z], [xa - IW, -9 + IH, z], [xb - IW, -9 + IH, z + sl]);
      if ((z - T0) % 9 === 0) { g.col('#55524c').box(xa, -9 + IH - 0.55, z + 0.4, IW * 2, 0.55, 0.6); g.col('#ffb35a').rm(0.4, 0, 3.2, 0); g.box(xa + IW - 0.12, -9 + IH - 1.2, z + 1.5, 0.1, 0.16, 1.1).box(xa - IW + 0.12, -9 + IH - 1.2, z + 1.5, 0.1, 0.16, 1.1); g.rm(0.95, 0); } }
    for (const z of [T0, T1]) { const x = wX(z), y1 = 0.35, ty = -9 + IH; g.col(cd).rm(0.95, 0); // headwall around the mouth (both faces)
      g.box(x - (IW + 36) / 2 - 0.0, -9.8, z, 36 - IW, 10.15, 1.2).box(x + (IW + 36) / 2, -9.8, z, 36 - IW, 10.15, 1.2).box(x, ty, z, IW * 2, y1 - ty, 1.2);
      g.col('#c9a41e').rm(0.6, 0).box(x, ty - 0.35, z + (z === T0 ? -0.62 : 0.62), IW * 2, 0.3, 0.05); }
    gr.sign('jackals', [wX(T0) - 6, -9 + IH + 0.3, T0 - 0.62], [wX(T0) - 2, -9 + IH + 0.3, T0 - 0.62], [wX(T0) - 2, -9 + IH + 3.6, T0 - 0.62], [wX(T0) - 6, -9 + IH + 3.6, T0 - 0.62]);
    for (const zc of [T0, T1]) { const x = wX(zc); S.obs.push({ on: true, minX: x - 40, maxX: x - IW, minZ: zc - 0.6, maxZ: zc + 0.6, y0: -12, y1: 2, kind: 'wall' }, { on: true, minX: x + IW, maxX: x + 40, minZ: zc - 0.6, maxZ: zc + 0.6, y0: -12, y1: 2, kind: 'wall' }); }
    S.tunnel = { z0: T0, z1: T1, w: IW }; S.tunMk = { x: wX(T0), z: T0 }; S.wallLim = z => (z > T0 + 0.7 && z < T1 - 0.7 ? IW - 1.1 : 29.5);
    // the flood gate: a steel leaf in a frame over the exit, dropped once the truck is through (a collider from then on)
    const gg = K.geo(), gx = wX(WZ.gate); gg.col('#5d6a70').rm(0.5, 0.7); gg.box(0, 0, 0, IW * 2 - 0.4, IH, 0.35); gg.col('#454f55'); for (let k = 0; k < 7; k++) gg.box(0, 0.3 + k * 0.82, -0.25, IW * 2 - 0.4, 0.16, 0.18);
    for (let k = -6; k <= 6; k++) gg.box(k * 2.1, 0, -0.25, 0.14, IH, 0.2); gg.col('#c9a41e').rm(0.6, 0); for (let k = -6; k <= 6; k += 2) gg.box(k * 2.1 + 1, 0.05, -0.36, 1.0, 0.5, 0.02);
    const gm = addMesh(gg, 'paint'); gm.position.set(gx, -9 + IH - 0.25, WZ.gate); S.gate = { mesh: gm, y0: -9 + IH - 0.25, y1: -9.3, k: 0, state: 'up', x: gx, z: WZ.gate, obs: { on: false, minX: gx - IW, maxX: gx + IW, minZ: WZ.gate - 0.5, maxZ: WZ.gate + 0.5, y0: -12, y1: -2, kind: 'gate' } }; S.obs.push(S.gate.obs);
    g.col('#3e4448').rm(0.5, 0.7); g.box(gx - IW - 0.35, -9.6, WZ.gate, 0.5, IH + 10.2, 0.8).box(gx + IW + 0.35, -9.6, WZ.gate, 0.5, IH + 10.2, 0.8).box(gx, 0.35, WZ.gate, IW * 2 + 1.2, 2.2, 1.6);
    g.col('#c9a41e').rm(0.6, 0).box(gx, 1.6, WZ.gate + 0.81, 6, 0.5, 0.02);
    // the scaffold under the bridge (it comes down across the channel when the truck is past)
    const sz = WZ.scaf, sx = wX(sz) - 6; S.scaf = { grp: new TH.Group(), x: sx, z: sz, state: 'up', t: 0, ang: 0, crushed: false };
    S.scaf.grp.position.set(sx, gY(sx, sz), sz); S.grp.add(S.scaf.grp); const sp = HLAKit.prop('scaffold', { bays: 3, levels: 5, net: true }); sp.rotation.y = PI / 2; sp.position.set(0, 0, 0); S.scaf.grp.add(sp);
    S.scaf.obs = { on: true, minX: sx - 1.2, maxX: sx + 1.2, minZ: sz - 4.5, maxZ: sz + 4.5, y0: -12, y1: 0, kind: 'scaffold' }; S.obs.push(S.scaf.obs);
    // the static dressing, the tags
    addMesh(g, 'paint'); const gm2 = addMesh(gr, K.mat.decal); gm2.castShadow = false; gm2.renderOrder = 4;
    // junk along the bed: tyres, pallets, drums, a dumped sofa, cones by the works, barriers on the bank tops
    const list = [], rr = (i, k) => ((i * 9301 + k * 49297) % 233280) / 233280;
    for (let i = 0; i < 70; i++) { const z = 620 + rr(i, 1) * 2040; if (z > WZ.tun0 - 20) continue; const side = rr(i, 2) > 0.5 ? 1 : -1, d = side * (14 + rr(i, 3) * 7.5), x = wX(z) + d; if (S.bridges.some(b => Math.abs(b.z - z) < 4)) continue;
      const kind = ['tyres', 'pallet', 'drum', 'tyres', 'crate', 'pallets', 'drum', 'cone'][i % 8], opts = kind === 'drum' ? { color: i % 5 } : kind === 'tyres' ? { n: 1 + (i % 3) } : kind === 'pallets' ? { n: 2 } : kind === 'crate' ? { s: 1 } : {};
      list.push({ name: kind, x, y: gY(x, z), z, h: rr(i, 4) * TAU, opts }); }
    for (let i = 0; i < 26; i++) { const z = 640 + i * 78, side = i % 2 ? 1 : -1, x = wX(z) + side * 36.2; list.push({ name: 'barrier', x, y: gY(x, z), z, h: 0, opts: { len: 4 } }); }
    // in chunks along the wash (one scatter per 400 m), shown only near the truck: a short instance list per draw
    S.junk = []; for (let z0 = 600; z0 < 2700; z0 += 400) { const part = list.filter(o => o.z >= z0 && o.z < z0 + 400); const jg = addScatter(part); if (!jg) continue; if (S.q !== 'high') jg.traverse(m => { m.castShadow = false; }); S.junk.push({ g: jg, z0, z1: z0 + 400 }); }
    // shopping trolleys (one instanced mesh; knocked flying when hit)
    buildTrolleys();
  }
  function buildTrolleys() {
    const K = HLAKit, g = K.geo(); g.col('#b9c0c4').rm(0.35, 0.85);
    const L = 0.95, W = 0.55, H0 = 0.42, H1 = 0.98; for (let k = 0; k <= 4; k++) { const z = -L / 2 + L * k / 4, w = W * (0.82 + 0.18 * k / 4); g.box(0, H0, z, w, 0.02, 0.02).box(0, H1, z, w + 0.04, 0.02, 0.02); g.box(-w / 2, H0, z, 0.02, H1 - H0, 0.02).box(w / 2, H0, z, 0.02, H1 - H0, 0.02); }
    for (let k = 0; k <= 5; k++) { const x = -W / 2 + W * k / 5; g.box(x, H0, 0, 0.02, 0.02, L).box(x, H1, 0, 0.02, 0.02, L + 0.04); }
    g.box(0, H0, -L / 2, W, H1 - H0, 0.02); g.col('#c62a22').rm(0.5, 0).box(0, H1 + 0.05, L / 2 + 0.12, W + 0.1, 0.05, 0.05); g.col('#b9c0c4').rm(0.35, 0.85).box(0, H1 - 0.1, L / 2 + 0.06, 0.03, 0.15, 0.12);
    g.col('#2a2a2a').rm(0.8, 0); for (const [x, z] of [[-0.22, -0.36], [0.22, -0.36], [-0.22, 0.36], [0.22, 0.36]]) { g.box(x, 0.03, z, 0.04, H0 - 0.03, 0.04); g.cyl(x, 0, z, 0.06, 0.06, 0.05, 8); }
    const geo = ownGeo(() => g.build()), n = 16, im = new TH.InstancedMesh(geo, K.mat.paint, n); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; S.grp.add(im);
    S.trol = { im, n, list: [], M: new TH.Matrix4(), Q: new TH.Quaternion(), E: new TH.Euler(), P: new TH.Vector3(), Sc: new TH.Vector3(1, 1, 1) };
    const P = S.path; for (let i = 0; i < n; i++) { const s = 260 + i * 140 + (i % 3) * 23, a = P.at(s), off = ((i * 7) % 5 - 2) * 1.6; const x = a.x - a.dz * off, z = a.z + a.dx * off;
      S.trol.list.push({ x, y: gY(x, z), z, h: i * 1.7, p: 0, r: 0, vx: 0, vy: 0, vz: 0, wy: 0, wp: 0, wr: 0, mov: false, hit: false }); }
    S.trol.i0 = 0; S.trol.i1 = n - 1; for (let i = 0; i < n; i++) trolMat(i); im.instanceMatrix.needsUpdate = true;
  }
  function trolMat(i) { const T = S.trol, o = T.list[i]; if (i < T.i0 || i > T.i1) return; T.E.set(o.p, o.h, o.r, 'YXZ'); T.Q.setFromEuler(T.E); T.P.set(o.x, o.y, o.z); T.M.compose(T.P, T.Q, T.Sc); T.im.setMatrixAt(i - T.i0, T.M); }
  function trolTick(dt) {
    const T = S.trol; if (!T) return; let dirty = false; const cars = S.carsAll;
    // only the trolleys near the truck are drawn: they lie in path order, so the near ones are one run of indices, packed from slot 0
    const R = S.q === 'low' ? 120 : S.q === 'med' ? 200 : 380, z = S.car.z; let i0 = T.n, i1 = -1; for (let i = 0; i < T.n; i++) if (Math.abs(T.list[i].z - z) < R) { if (i < i0) i0 = i; i1 = i; }
    if (i0 !== T.i0 || i1 !== T.i1) { T.i0 = i0; T.i1 = i1; T.im.count = Math.max(0, i1 - i0 + 1); for (let i = i0; i <= i1; i++) trolMat(i); dirty = true; }
    for (let i = 0; i < T.n; i++) { const o = T.list[i];
      if (!o.hit) { for (const c of cars) { if (c.dead && !c.tumble) continue; const dx = o.x - c.x, dz = o.z - c.z; if (dx * dx + dz * dz > 6.5) continue; if (Math.abs(o.y - c.y) > 2) continue;
          const sp = hyp(c.vx, c.vz); if (sp < 2) continue; o.hit = o.mov = true; o.vx = c.vx * 1.15 + dx * 2; o.vz = c.vz * 1.15 + dz * 2; o.vy = 3 + sp * 0.22; o.wy = rs(-8, 8); o.wp = rs(-9, 9); o.wr = rs(-9, 9);
          sfx('hitMetal', { x: o.x, y: o.y + 0.6, z: o.z, intensity: 0.5 }); if (S.fx) S.fx.burst('spark', o.x, o.y + 0.6, o.z, { n: 8, speed: 5 }); if (c === S.car) { S.stats.trolleys++; if (S.stats.trolleys === 1) S.sayQ.push(['gefen', 'rd_e11', 0.4]); } break; } }
      if (!o.mov) continue; dirty = true; o.vy -= G * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.h += o.wy * dt; o.p += o.wp * dt; o.r += o.wr * dt;
      const gy = gY(o.x, o.z); if (o.y < gy) { o.y = gy; if (Math.abs(o.vy) < 1.5) { o.vy = 0; o.vx *= 0.6; o.vz *= 0.6; o.wy *= 0.5; o.wp *= 0.3; o.wr *= 0.3; o.p = damp(o.p, Math.round(o.p / (PI / 2)) * PI / 2, 8, dt); o.r = damp(o.r, Math.round(o.r / (PI / 2)) * PI / 2, 8, dt); if (hyp(o.vx, o.vz) < 0.3) o.mov = false; } else { o.vy = -o.vy * 0.35; o.vx *= 0.75; o.vz *= 0.75; } }
      trolMat(i); }
    if (dirty) T.im.instanceMatrix.needsUpdate = true;
  }
  // the scaffold: when the truck is past it, it folds over across the channel; whoever is under it is done
  function scafTick(dt) {
    const F = S.scaf; if (!F || F.state === 'down') return;
    if (F.state === 'up') { if (S.car.z > F.z + 10 && S.mode === 'wash') { F.state = 'fall'; F.t = 0; sfx('metalGroan', { x: F.x, y: -5, z: F.z, duration: 2.2 }); S.sayQ.push(['yoav', 'rd_e12', 0.9]); } return; }
    F.t += dt; const k = Math.min(1, F.t / 1.6); F.ang = (PI / 2 - 0.12) * k * k; F.grp.rotation.z = -F.ang; // falls toward +x (east, the channel)
    if (k >= 1 && F.state === 'fall') { F.state = 'down'; sfx('carCrush', { x: F.x + 4, y: -8, z: F.z, intensity: 0.9 }); if (S.fx) { S.fx.burst('dust', F.x + 4, -8.5, F.z, { n: 30, spread: 6, speed: 4, size: 3, life: 2.5 }); S.fx.burst('debris', F.x + 4, -8.5, F.z, { n: 14, speed: 6 }); }
      S.cam.trauma = Math.min(1, S.cam.trauma + 0.3); F.obs.minX = F.x; F.obs.maxX = F.x + 10.5; F.obs.y1 = -7;
      for (const e of S.foes) if (e.alive && e.car && e.car.x > F.x - 1 && e.car.x < F.x + 11 && Math.abs(e.car.z - F.z) < 6) { e.car.vx *= 0.1; e.car.vz *= 0.1; foeDamage(e, 1e6, 'scaffold', e.car.x, e.car.y + 1, e.car.z); F.crushed = true; } }
  }
  function gateTick(dt) {
    const Gt = S.gate; if (!Gt || Gt.state === 'down') return; if (Gt.state === 'up') { if (S.car.z > Gt.z + 4) { Gt.state = 'drop'; Gt.k = 0; sfx('metalGroan', { x: Gt.x, y: -4, z: Gt.z, duration: 1.4 }); } return; }
    Gt.k = Math.min(1, Gt.k + dt / 0.9 * (Gt.k < 0.05 ? 0.4 : 1)); const y = lerp(Gt.y0, Gt.y1, Gt.k * Gt.k); Gt.mesh.position.y = y;
    if (Gt.k >= 1) { Gt.state = 'down'; Gt.obs.on = true; sfx('carCrush', { x: Gt.x, y: -8, z: Gt.z, intensity: 1 }); if (S.fx) { S.fx.burst('water', Gt.x, -9, Gt.z - 1, { n: 30, spread: 12, speed: 6, size: 2, life: 1.4 }); S.fx.burst('dust', Gt.x, -8.5, Gt.z - 1, { n: 16, spread: 10, speed: 3, size: 2.5 }); }
      S.cam.trauma = Math.min(1, S.cam.trauma + 0.35); emit('gate', { id: 'flood', state: 'down', z: Gt.z }); scriptEv('gateDown'); }
  }
  // spray off the low-flow channel, dust off the dry bed
  function junkTick() { if (!S.junk) return; const z = S.car.z, R = S.q === 'low' ? 140 : S.q === 'med' ? 220 : 520; for (const j of S.junk) j.g.visible = z > j.z0 - R && z < j.z1 + R; }
  function sprayTick(dt, c) {
    const sp = hyp(c.vx, c.vz); c.sprT = (c.sprT || 0) - dt; if (c.air || sp < 6 || c.sprT > 0 || !S.fx) return; c.sprT = c.onWater ? 0.045 : (S.q === 'low' ? 0.22 : 0.11);
    const bx = c.x - Math.sin(c.h) * c.L * 0.45, bz = c.z - Math.cos(c.h) * c.L * 0.45, k = Math.min(1, sp / 25);
    if (c.onWater) S.fx.burst('water', bx, c.y + 0.25, bz, { n: 3 + (k * 5 | 0), dir: [-c.vx * 0.05, 1, -c.vz * 0.05], spread: 1.4, speed: 2 + k * 5, size: 0.9 + k, life: 0.9 });
    else if (c.slip > 0.2 || (S.mode === 'wash' && rnd() < 0.5)) S.fx.burst('dust', bx, c.y + 0.2, bz, { n: 1 + (c.slip > 0.3 ? 2 : 0), spread: 0.8, speed: 1.2, size: 1.2 + k, life: 1.2 });
  }

  /* ================================================================ the Jackals in the wash: dirt bikes that flank and shoot, cars that ram, Screw's technical
     every vehicle and rider comes from a pool made at open (no geometry is built mid-chase) */
  const FOE = { // hp in rounds of the mounted gun; gun: the shooter's weapon; dmg: our hull per hit
    bike: { hp: 7, rider: 2, gun: 'gunSmg', loop: 'smg', rate: 9, burst: [3, 6], pause: [0.7, 1.6], dmg: 0.0042, acc: 0.42, range: 55 },
    sedan: { hp: 24, gun: 'gunRifle', loop: 'rifle', rate: 7, burst: [4, 8], pause: [0.9, 1.8], dmg: 0.0055, acc: 0.38, range: 70 },
    lowrider: { hp: 22, gun: 'gunSmg', loop: 'smg', rate: 10, burst: [5, 9], pause: [0.9, 1.7], dmg: 0.005, acc: 0.36, range: 60 },
    suv: { hp: 32, gun: 'gunRifle', loop: 'rifle', rate: 7, burst: [4, 8], pause: [0.9, 1.8], dmg: 0.0055, acc: 0.38, range: 70 },
    tech: { hp: 70, gunner: 3, tyre: 3, gun: 'gunMounted', loop: 'mounted', rate: 8, burst: [6, 12], pause: [1.2, 2.2], dmg: 0.0085, acc: 0.34, range: 95 },
  };
  const FOE_COL = { bike: ['#1c1c1e', '#7a1a14', '#2b2f36', '#c79a1a', '#2c4a2a'], sedan: ['#2a2a2e', '#4a1e1a'], lowrider: ['#4b1d5c', '#0f3a4a'], suv: ['#151515', '#3b3e42'], tech: ['#5b5a48'] };
  const POOLN = { high: { bike: 5, rig: 12 }, med: { bike: 4, rig: 9 }, low: { bike: 3, rig: 6 } };
  function hpK() { return (HRide.T.fast ? 0.4 : 1) * (HRide.diff.hp || 1); }
  function makePools() {
    const K = HLAKit, n = POOLN[S.q] || POOLN.high; S.pool = { veh: [], rigs: [] };
    const mk = (kind, i) => { const kk = kind === 'tech' ? 'pickup' : kind, rig = K.vehicle(kk, { color: FOE_COL[kind][i % FOE_COL[kind].length], seed: 30 + i, lights: false }); rig.group.visible = false; S.grp.add(rig.group); S.ownRigs.push(rig); S.pool.veh.push({ kind, rig, used: false }); };
    for (let i = 0; i < n.bike; i++) mk('bike', i); mk('lowrider', 0); mk('sedan', 0); mk('suv', 0); mk('tech', 0);
    for (let i = 0; i < n.rig; i++) { const r = person('jackal', i); r.group.visible = false; S.grp.add(r.group); S.pool.rigs.push({ rig: r, used: false }); }
    S.tooth = null;
  }
  // is a point roughly in the camera's view (within 140 m)? wrecks and bodies are only cleared where nobody watches them go
  function inView(x, y, z) { const cam = S.H && S.H.camera; if (!cam) return false; const m = cam.matrixWorld.elements, dx = x - m[12], dy = y - m[13], dz = z - m[14], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    return d < 140 && -(dx * m[8] + dy * m[9] + dz * m[10]) / d > 0.4; }
  // a free pool vehicle; if none, the oldest wreck of that kind out of view (or, failing that, one dead 30 s)
  function takeVeh(kind) { let v = S.pool.veh.find(p => !p.used && p.kind === kind);
    if (!v) { let best = null; for (const e of S.foes) if (!e.alive && e.kind === kind && e.deadT > 3 && (!inView(e.car.x, e.car.y, e.car.z) || e.deadT > 30) && (!best || e.deadT > best.deadT)) best = e; if (best) { despawn(best); v = best.veh; } }
    if (!v || v.used) return null; v.used = true; const r = v.rig; try { r.setWreck(false); r.setDamage(0); } catch (e) {} r.group.visible = true; r.group.rotation.set(0, 0, 0); return v; }
  function takeRig() { let p = S.pool.rigs.find(q => !q.used);
    if (!p) { let bi = -1; for (let i = 0; i < S.fallen.length; i++) { const f = S.fallen[i].fall; if (f.t > 4 && (!inView(f.x, f.y + 0.5, f.z) || f.t > 10) && (bi < 0 || f.t > S.fallen[bi].fall.t)) bi = i; }
      if (bi >= 0) { p = S.fallen[bi].p; freeRig(p); S.fallen.splice(bi, 1); } }
    if (!p) return null; p.used = true; p.rig.group.visible = true; return p; }
  function freeRig(p) { if (!p) return; p.used = false; const g = p.rig.group; if (g.parent !== S.grp) { if (g.parent) g.parent.remove(g); S.grp.add(g); } g.visible = false; g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1); }
  function seatFoeRig(e, p, seat) { const V = e.car.rig, g = p.rig.group;
    if (seat === 'gunner' && V.gun) { if (g.parent !== V.gun.yaw) { if (g.parent) g.parent.remove(g); V.gun.yaw.add(g); } const gp = V.gun.yaw.position, sp = V.seats.gunner || [0, 0.74, -1.9]; g.position.set(sp[0] - gp.x, sp[1] - gp.y, sp[2] - gp.z + 0.05); g.rotation.set(0, 0, 0); return; }
    if (g.parent !== V.body) { if (g.parent) g.parent.remove(g); V.body.add(g); } const sp = (V.seats && (V.seats[seat] || V.seats.driver)) || [0, 0.8, 0], sh = p.rig.seatHeight || 0.43;
    if (seat === 'shooter') { const ps = V.seats.passenger || [-0.45, 0.6, 0]; g.position.set(ps[0] - 0.42, ps[1] - sh + 0.42, ps[2]); g.rotation.set(0, -PI / 2, 0); }
    else g.position.set(sp[0], sp[1] - sh, sp[2] - (e.kind === 'bike' ? 0.05 : 0.1)); if (seat !== 'shooter') g.rotation.set(0, 0, 0); }
  // a pursuer: kind, where on the corridor (s, d), the tag the story waits on, its role
  function spawnFoe(kind, o) {
    const v = takeVeh(kind); if (!v) return null; o = o || {}; const P = S.path, a = P.at(clamp(o.s, 2, P.len - 2)), d = o.d || 0, x = a.x - a.dz * -d, z = a.z + a.dx * -d;
    const F0 = FOE[kind], c = mkCar(v.rig, kind === 'tech' ? 'pickup' : kind, { spec: kind === 'tech' ? 'tech' : kind, x, z, h: o.h !== undefined ? o.h : a.h, wash: true });
    c.y = o.y !== undefined ? o.y : gY(x, z); const sp = o.v !== undefined ? o.v : Math.max(10, hyp(S.car.vx, S.car.vz) * 1.05); c.vx = Math.sin(c.h) * sp; c.vz = Math.cos(c.h) * sp; c.vf = sp; c.noWall = !!o.bank;
    const e = { id: ++S.foeN, kind, tag: o.tag || null, role: o.role || (kind === 'bike' ? 'flank' : kind === 'tech' ? 'tech' : 'ram'), car: c, veh: v, alive: true, hp: F0.hp * hpK(), hp0: F0.hp * hpK(), riders: [], side: o.side || (rnd() < 0.5 ? -1 : 1),
      think: rs(0.2, 0.8), fireT: rs(0.8, 2), burst: 0, shotT: 0, ramT: rs(3, 6), ramOn: 0, lon: o.lon !== undefined ? o.lon : rs(-4, 3), smoke: 0, fire: 0, deadT: 0, gone: false, by: null, bank: !!o.bank, name: o.name || null,
      gunner: kind === 'tech' ? { hp: F0.gunner * hpK(), alive: true } : null, tyres: kind === 'tech' ? { L: F0.tyre * hpK(), R: F0.tyre * hpK() } : null, flatN: 0, gunYaw: 0, gunPitch: 0, loopOn: false, saidHit: false, lastHitT: -9, wobble: rs(0, TAU) };
    const rp = takeRig(); if (rp) { e.riders.push({ p: rp, seat: kind === 'bike' ? 'rider' : 'driver', alive: true, shooter: kind === 'bike', fall: null }); seatFoeRig(e, rp, kind === 'bike' ? 'rider' : 'driver'); }
    if (kind !== 'bike') { const r2 = takeRig(); if (r2) { const gs = kind === 'tech' ? 'gunner' : 'shooter'; e.riders.push({ p: r2, seat: gs, alive: true, shooter: true, fall: null }); seatFoeRig(e, r2, gs); } }
    S.foes.push(e); S.carsAll.push(c); c.foe = e; carPose(c, 0); S.stats.spawned++;
    return e;
  }
  function despawn(e) {
    if (e.gone) return; e.gone = true; e.alive = false; fireLoop(e, false); for (const r of e.riders) freeRig(r.p); e.riders.length = 0;
    e.veh.used = false; e.veh.rig.group.visible = false; try { e.veh.rig.setWreck(false); } catch (er) {}
    const i = S.carsAll.indexOf(e.car); if (i >= 0) S.carsAll.splice(i, 1); const j = S.foes.indexOf(e); if (j >= 0) S.foes.splice(j, 1); if (e.wob) { const k = S.obs.indexOf(e.wob); if (k >= 0) S.obs.splice(k, 1); }
  }
  function foesAlive(tag) { let n = 0; for (const e of S.foes) if (e.alive && (!tag || e.tag === tag)) n++; return n; }
  function checkTag(tag) { if (!tag || !S.tagsLive[tag]) return; if (foesAlive(tag) === 0) { S.tagsLive[tag] = false; emit('allDead', { tag }); scriptEv('allDead', tag); } }

  /* ---- damage to them */
  function foeDamage(e, amt, by, x, y, z, part) {
    if (!e.alive) return; e.lastHitT = S.time; e.by = by;
    if (part === 'rider') { const r = e.riders.find(q => q.alive && q.seat !== 'gunner'); if (r) { r.hp = (r.hp === undefined ? FOE.bike.rider * hpK() : r.hp) - amt; if (r.hp <= 0) { riderDie(e, r, by); if (e.kind === 'bike') { wreckFoe(e, by, true); return; } } } return; }
    if (part === 'gunner' && e.gunner && e.gunner.alive) { e.gunner.hp -= amt; if (e.gunner.hp <= 0) { e.gunner.alive = false; const r = e.riders.find(q => q.seat === 'gunner'); if (r) riderDie(e, r, by); fireLoop(e, false); S.sayQ.push(['hadar', 'rd_k4', 0.3]); emit('kill', { who: 'techGunner', tag: e.tag, by, x: e.car.x, z: e.car.z }); } return; }
    if (part === 'tyreL' || part === 'tyreR') { const k = part === 'tyreL' ? 'L' : 'R'; if (e.tyres && e.tyres[k] > 0) { e.tyres[k] -= amt; if (e.tyres[k] <= 0) { e.flatN++; e.car.flat = 1; e.car.flatPull = (k === 'L' ? 1 : -1) * 0.12; if (S.fx) S.fx.burst('debris', x, y, z, { n: 10, speed: 5 }); sfx('hitMetal', { x, y, z, intensity: 1 }); if (e.flatN === 1) S.sayQ.push(['yoav', 'rd_k5', 0.2]); } } amt *= 0.3; }
    e.hp -= amt * (part === 'engine' ? 1.6 : 1);
    const k = e.hp / e.hp0; try { e.veh.rig.setDamage(clamp(1 - k, 0, 0.85)); } catch (er) {}
    if (e.hp <= 0) wreckFoe(e, by, false);
  }
  function riderDie(e, r, by) {
    if (!r.alive) return; r.alive = false; const g = r.p.rig.group, c = e.car; g.updateWorldMatrix(true, false); const wp = new TH.Vector3(); g.getWorldPosition(wp);
    if (g.parent) g.parent.remove(g); S.grp.add(g); g.position.copy(wp); g.rotation.set(0, c.h + (rnd() < 0.5 ? 0.4 : -0.4), 0);
    r.fall = { x: wp.x, y: wp.y, z: wp.z, vx: c.vx * 0.85 + rs(-2, 2), vy: 3 + rnd() * 2, vz: c.vz * 0.85 + rs(-2, 2), t: 0, spin: rs(-3, 3), pose: ['dieBack', 'dieFront', 'dieRight', 'dieLeft'][(rnd() * 4) | 0] };
    if (!havePose(r.fall.pose)) r.fall.pose = 'fall'; S.fallen.push(r); S.stats.riders++;
    if (S.fx) S.fx.burst('dust', wp.x, wp.y, wp.z, { n: 6, speed: 2 }); if (by === 'player' || by === 'ai') { sfx('hitBody', { x: wp.x, y: wp.y, z: wp.z }); }
  }
  function wreckFoe(e, by, riderShot) {
    if (!e.alive) return; e.alive = false; e.hp = 0; e.deadT = 0; const c = e.car, sp = hyp(c.vx, c.vz); fireLoop(e, false);
    for (const r of e.riders) if (r.alive) riderDie(e, r, by);
    try { if (e.kind !== 'bike') e.veh.rig.setWreck(true); e.veh.rig.setDamage(1); } catch (er) {}
    c.ctl.thr = 0; c.ctl.brk = 0.3; c.ctl.hb = 1; c.ctl.st = rs(-1, 1);
    if (e.kind === 'bike') { c.tumble = { p: 0, r: 0, tr: (rnd() < 0.5 ? 1 : -1) * 1.42, rate: 6, wp: 0 }; }
    else { const roll = sp > 14 && rnd() < 0.7; c.tumble = { p: 0, r: 0, tr: roll ? (rnd() < 0.5 ? 1 : -1) * TAU : 0, rate: 4.5, wp: rs(-0.4, 0.4) }; if (roll) { c.vy = 5.5; c.air = true; c.airT = 0; }
      if (S.fx) S.fx.explosion(c.x, c.y + 0.9, c.z, { r: e.kind === 'tech' ? 7 : 5, big: e.kind === 'tech', scorch: true }); sfx(e.kind === 'tech' ? 'explBig' : 'explSmall', { x: c.x, y: c.y + 1, z: c.z, intensity: e.kind === 'tech' ? 1 : 0.7 }); e.fire = 1; S.cam.trauma = Math.min(1, S.cam.trauma + 0.25); }
    if (e.kind === 'bike' && S.fx) { S.fx.burst('spark', c.x, c.y + 0.3, c.z, { n: 16, speed: 7 }); sfx('hitMetal', { x: c.x, y: c.y, z: c.z, intensity: 1 }); }
    S.stats.kills++; S.stats.killsBy[by === 'player' ? 'player' : by === 'ai' ? 'ai' : 'other']++; if (e.kind === 'bike') S.stats.bikes++; else if (e.kind === 'tech') S.stats.tech = 1; else S.stats.cars++;
    emit('kill', { who: e.kind, tag: e.tag, by: by || 'other', x: c.x, z: c.z, name: e.name });
    if (S.time - S.killSayT > 3.2 && (by === 'player' || by === 'ai')) { S.killSayT = S.time; S.sayQ.push([S.seat === 'gunner' || HRide.T.bot ? 'hadar' : (rnd() < 0.5 ? 'yoav' : 'hadar'), e.kind === 'bike' ? 'rd_kb' : 'rd_kc', 0.15, true]); }
    if (S.hud) S.hud.killM = 0.5;
    scriptEv('kill', e); checkTag(e.tag);
  }
  // fallen riders: a short ballistic arc, a slide, then still
  function fallenTick(dt) {
    for (let i = S.fallen.length - 1; i >= 0; i--) { const r = S.fallen[i], f = r.fall, g = r.p.rig.group; f.t += dt;
      if (f.t < 4) { f.vy -= G * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; const gy = gY(f.x, f.z); if (f.y < gy) { f.y = gy; f.vy = Math.abs(f.vy) > 2 ? -f.vy * 0.25 : 0; f.vx = damp(f.vx, 0, 2.2, dt); f.vz = damp(f.vz, 0, 2.2, dt); if (hyp(f.vx, f.vz) > 4 && S.fx && rnd() < 0.3) S.fx.burst('dust', f.x, f.y + 0.1, f.z, { n: 2, speed: 1 }); }
        g.position.set(f.x, f.y, f.z); g.rotation.y += f.spin * dt * Math.max(0, 1 - f.t); }
      try { r.p.rig.setPose(f.pose, Math.min(f.t, 1.4), 1); } catch (e) {}
      if ((f.t > 10 || (S.car && f.z < S.car.z - 160)) && !inView(f.x, f.y + 0.5, f.z)) { freeRig(r.p); S.fallen.splice(i, 1); } }
  }

  /* ---- their brains: hold a slot by the truck (flank), swing in (ram), keep off the pillars; rubber band on the corridor */
  const _av = { x: 0, z: 0 };
  function avoidPillars(c, tx, tz) {
    _av.x = tx; _av.z = tz; for (const o of S.obs) { if (!o.on || (o.kind !== 'pillar' && o.kind !== 'scaffold' && o.kind !== 'wreck')) continue; const ox = o.r ? o.x : (o.minX + o.maxX) / 2, oz = o.r ? o.z : (o.minZ + o.maxZ) / 2, hw = o.r ? o.r : (o.maxX - o.minX) / 2;
      const dz = oz - c.z; if (dz < -2 || dz > 38) continue; const k = clamp(dz / Math.max(1, tz - c.z), 0, 1), px = c.x + (_av.x - c.x) * k, gap = px - ox, need = hw + c.W * 0.5 + 1.4;
      if (Math.abs(gap) < need) { const sg = Math.abs(c.x - ox) > 0.3 ? Math.sign(c.x - ox) : (gap >= 0 ? 1 : -1); _av.x = ox + sg * (need + 0.6) + (_av.x - px) * 0.2; } }
    return _av;
  }
  function foeBrain(e, dt) {
    const c = e.car, me = S.car, P = S.path; c.near = P.near(c.x, c.z, c.near, 0); const s = c.near.s, ms = S.pathS, spT = hyp(me.vx, me.vz);
    if (c.noWall && Math.abs(HLA.washD(c.x, c.z)) < 26) c.noWall = false; // came down the bank
    // where it wants to be: a slot by the truck, in the truck's frame (lon ahead, lat right)
    const fh = Math.sin(me.h), ch = Math.cos(me.h); let lon = e.lon, lat = e.side * (e.kind === 'bike' ? 5 : 4.6);
    if (e.role === 'ram') { e.ramT -= dt; if (e.ramT <= 0 && !e.ramOn && Math.abs(s - ms) < 9) { e.ramOn = 1.4; e.ramT = rs(4, 7); if (S.time - S.ramSayT > 9) { S.ramSayT = S.time; S.sayQ.push([S.crewId('pax0', 'yoav'), 'rd_ram', 0.1, true]); } } if (e.ramOn > 0) { e.ramOn -= dt; lat = e.side * 0.8; lon = 0.5; } }
    if (e.role === 'tech') { lon = e.gunner && e.gunner.alive ? -14 + Math.sin(S.time * 0.3) * 5 : -6; lat = e.side * 6; if (e.flatN) { lat += Math.sin(S.time * 3 + e.wobble) * 3; } }
    if (e.role === 'flank') { lat += Math.sin(S.time * 0.7 + e.wobble) * 1.2; }
    let tx = me.x + fh * lon - ch * lat, tz = me.z + ch * lon + fh * lat; // right of the truck = (-cos h, sin h)
    // keep inside the bed
    const dW = HLA.washD(tx, tz), lim = S.wallLim ? S.wallLim(tz) - 2 : 19; if (dW > lim) tx -= dW - lim; else if (dW < -lim) tx += -lim - dW;
    // look further ahead along the corridor so they drive the curve, not at the truck
    const ahead = clamp(c.vf * 0.55, 6, 20), gap = (ms + lon) - s; let aimX = tx, aimZ = tz;
    if (gap > ahead + 4) { const a = P.at(s + ahead), off = c.near.d; aimX = a.x - a.dz * off * 0.6; aimZ = a.z + a.dx * off * 0.6; }
    const av = avoidPillars(c, aimX, aimZ);
    let vT = spT + clamp(gap * 0.55, -9, 16); if (gap > 40) { c.boost = 1.28; vT = c.spec.vmax * 1.2; } else c.boost = gap > 15 ? 1.12 : 1;
    if (e.flatN >= 2) vT = Math.min(vT, 18);
    driveTo(c, av.x, av.z, Math.max(0, vT), dt, { gain: e.kind === 'bike' ? 2.4 : 1.9 });
    if (c.near.dist > 60 && gap < -80) e.lost = true;
  }
  // a shooter: bursts at the truck (or the cab); hits hurt the hull; misses crack past, hit the concrete
  const _sh = { x: 0, y: 0, z: 0 };
  function shooterPos(e, r) { const g = r.p.rig.group; g.updateWorldMatrix(true, false); const m = g.matrixWorld.elements; _sh.x = m[12]; _sh.y = m[13] + 1.35; _sh.z = m[14]; return _sh; }
  function foeFire(e, dt) {
    const F0 = FOE[e.kind]; let r = null; for (const q of e.riders) if (q.alive && q.shooter && (e.kind !== 'tech' || q.seat === 'gunner')) { r = q; break; }
    if (!r || S.dead) { fireLoop(e, false); return; }
    const c = e.car, me = S.car, dx = me.x - c.x, dz = me.z - c.z, d = hyp(dx, dz);
    // the technical's gun turns to the truck
    if (e.kind === 'tech' && e.veh.rig.gun) { const yT = wrap(Math.atan2(dx, dz) - c.h), dy = (me.y + 1.4) - (c.y + 2.2); e.gunYaw = e.gunYaw + clamp(wrap(yT - e.gunYaw), -2.2 * dt, 2.2 * dt); e.gunPitch = clamp(-Math.atan2(dy, d), -0.3, 0.5);
      e.veh.rig.gun.yaw.rotation.y = e.gunYaw; e.veh.rig.gun.pitch.rotation.x = e.gunPitch; }
    if (d > F0.range * (S.mode === 'wash' ? 1 : 0)) { fireLoop(e, false); e.burst = 0; return; }
    if (e.burst <= 0) { e.fireT -= dt; fireLoop(e, false); if (e.fireT <= 0 && S.script.hold <= 0) { e.burst = (rs(F0.burst[0], F0.burst[1]) | 0); e.shotT = 0; } return; }
    fireLoop(e, true); e.shotT -= dt;
    while (e.shotT <= 0 && e.burst > 0) { e.shotT += 1 / F0.rate; e.burst--; if (e.burst <= 0) e.fireT = rs(F0.pause[0], F0.pause[1]);
      const p = shooterPos(e, r), spd = hyp(me.vx - c.vx, me.vz - c.vz), acc = F0.acc * (HRide.diff.acc || 1) * clamp(1.15 - d / F0.range, 0.15, 1) * clamp(1.1 - spd / 30, 0.45, 1) * (S.seat === 'gunner' ? 1 : 0.85);
      const hit = rnd() < acc, ox = rs(-1, 1), oy = rs(0.3, 1.8), oz = rs(-2.2, 2.2), fh = Math.sin(me.h), ch = Math.cos(me.h);
      let hx = me.x + ch * ox + fh * oz, hy = me.y + oy, hz = me.z - fh * ox + ch * oz;
      if (!hit) { const k = rs(1.3, 2.4); hx = p.x + (hx - p.x) * k + rs(-2, 2); hz = p.z + (hz - p.z) * k + rs(-2, 2); hy = gY(hx, hz); }
      if (S.fx && (e.shots = (e.shots || 0) + 1) % 2 === 0) S.fx.tracer(p.x, p.y, p.z, hx, hy, hz, { color: '#ffb46a', speed: 260 });
      if (S.fx && e.shots % 4 === 1) S.fx.flash(p.x, p.y, p.z, { color: '#ffb060', power: 0.6, life: 0.05 });
      if (hit) { hurtUs(F0.dmg * (HRide.diff.dmg || 1), 'shot', p.x, p.z); if (S.fx) S.fx.impact('metal', hx, hy, hz, -fh, 0.3, -ch, 0.8); if (rnd() < 0.3) sfx('hitMetal', { x: hx, y: hy, z: hz, intensity: 0.35 }); }
      else { if (S.fx && rnd() < 0.5) S.fx.impact(S.mode === 'wash' ? 'concrete' : 'concrete', hx, hy + 0.02, hz, 0, 1, 0, 0.7); if (d < 30 && rnd() < 0.15) sfx('bulletWhiz', { x: (hx + me.x) / 2, y: me.y + 1.5, z: (hz + me.z) / 2 }); } }
  }
  function fireLoop(e, on) { const key = 'f' + e.id; if (on) { const c = e.car, F0 = FOE[e.kind]; loopSet(key, 'gunAuto', { kind: F0.loop, rate: F0.rate * 60 / 1000, x: c.x, y: c.y + 1.4, z: c.z, level: 1 }); e.loopOn = true; }
    else if (e.loopOn) { e.loopOn = false; const h = S.loops[key]; if (h) { try { h.stop(0.05); } catch (er) {} } S.loops[key] = null; } }
  function foesTick(dt) {
    for (let i = S.foes.length - 1; i >= 0; i--) { const e = S.foes[i], c = e.car;
      if (e.alive) { if (!S.frozen) foeBrain(e, dt); else { c.ctl.thr = 0; c.ctl.brk = 1; }
        // pain shows: smoke, then fire
        const k = e.hp / e.hp0; if (k < 0.55 && S.fx) { e.smoke -= dt; if (e.smoke <= 0) { e.smoke = k < 0.3 ? 0.06 : 0.14; const fx = Math.sin(c.h), fz = Math.cos(c.h); S.fx.burst('smoke', c.x + fx * c.L * 0.35, c.y + 1.1, c.z + fz * c.L * 0.35, { n: 1, speed: 1.2, size: 1.6, life: 1.8, color: k < 0.3 ? '#2a2826' : '#77726a' }); } }
        if (k < 0.28 && e.kind !== 'bike') { try { e.veh.rig.burn(S.fx, dt, 0.6); } catch (er) {} }
        if (!S.frozen) foeFire(e, dt);
        if (e.lost) { e.alive = false; despawn(e); checkTag(e.tag); continue; } }
      else { e.deadT += dt; if (e.fire > 0 && e.kind !== 'bike') { try { e.veh.rig.burn(S.fx, dt, clamp(1 - e.deadT / 14, 0.3, 1)); } catch (er) {} }
        if (c.tumble) { const T = c.tumble; T.r = T.tr === 0 ? T.r : T.r + clamp(T.tr - T.r, -T.rate * dt, T.rate * dt); T.p = damp(T.p, T.wp, 3, dt); }
        if (!e.wob && hyp(c.vx, c.vz) < 1 && e.deadT > 1.5) { e.wob = { on: true, x: c.x, z: c.z, r: e.kind === 'bike' ? 0.6 : c.W * 0.55, y0: c.y - 1, y1: c.y + 1.5, kind: 'wreck' }; S.obs.push(e.wob); }
        if ((e.deadT > 30 || (S.car.z - c.z > 170 && e.deadT > 3)) && !inView(c.x, c.y, c.z)) { despawn(e); continue; } }
      // the physics for all of them, alive or wrecked
      const n = carStep(c, dt, true); carCollide(c, dt, n, onFoeHit);
      if (c.tumble) { const T = c.tumble, lift = Math.abs(Math.sin(T.r)) * (e.kind === 'bike' ? 0.3 : c.W / 2) + Math.max(0, -Math.cos(T.r)) * c.H; c.rig.group.position.y = c.y + lift; }
      carPose(c, dt); if (c.tumble) { const T = c.tumble, lift = Math.abs(Math.sin(T.r)) * (e.kind === 'bike' ? 0.3 : c.W / 2) + Math.max(0, -Math.cos(T.r)) * c.H; c.rig.group.position.y = c.y + lift; }
      sprayTick(dt, c);
      // riders pose
      for (const r of e.riders) if (r.alive) { const rg = r.p.rig; if (r.seat === 'gunner') { rg.aimYaw = 0; rg.aimPitch = -e.gunPitch; try { rg.setPose(havePose('gunner') ? 'gunner' : 'drive', S.time, e.loopOn ? 1 : 0); } catch (er) {} }
        else if (r.seat === 'shooter') { try { rg.setPose(havePose('rifle') ? 'rifle' : 'point', S.time, 1); } catch (er) {} const yT = wrap(Math.atan2(S.car.x - c.x, S.car.z - c.z) - c.h); r.p.rig.group.rotation.y = clamp(yT, -PI * 0.9, -0.2); }
        else { rg.steer = clamp(c.steer, -1, 1); try { rg.setPose('drive', S.time, 1); } catch (er) {} } }
      // engines (the nearest few are heard; HAudio caps the voices)
      if (e.alive && S.q !== 'low') loopSet('e' + e.id, e.kind === 'bike' ? 'bikeEngine' : e.kind === 'tech' ? 'carEngine' : 'carEngine', { kind: e.kind === 'tech' ? 'pickup' : e.kind === 'suv' ? 'suv' : 'muscle', rate: clamp(Math.abs(c.vf) / c.spec.vmax * 0.85 + 0.15, 0, 1), load: c.ctl.thr, x: c.x, y: c.y + 0.6, z: c.z, level: e.kind === 'bike' ? 0.8 : 0.9 });
      else if (S.loops['e' + e.id]) { try { S.loops['e' + e.id].stop(0.4); } catch (er) {} S.loops['e' + e.id] = null; }
    }
    fallenTick(dt);
  }
  // they hit a wall / a pillar / each other: big hits hurt them (a bike goes down)
  function onFoeHit(c, imp, x, y, z, nx, nz, ob) { const e = c.foe; if (!e || !e.alive) return; if (imp > 7) { foeDamage(e, (imp - 7) * (e.kind === 'bike' ? 0.9 : 0.55), 'crash', x, y, z); if (S.fx) S.fx.burst('spark', x, y, z, { n: 8, speed: 5 }); sfx('hitMetal', { x, y, z, intensity: clamp(imp / 20, 0.2, 1) }); }
    if (ob === 'wall' && e.kind === 'bike' && imp > 9) wreckFoe(e, 'crash'); }

  /* ---- car on car: two circles each; mass-weighted push and a bounce; rams hurt the truck */
  function carsCollide(dt) {
    const A = S.carsAll; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j]; if (Math.abs(a.x - b.x) > 9 || Math.abs(a.z - b.z) > 9 || Math.abs(a.y - b.y) > 2.5) continue; carPair(a, b); }
  }
  function carPair(a, b) {
    const ra = a.bike ? 0.5 : a.W / 2, rb = b.bike ? 0.5 : b.W / 2, oa = a.bike ? 0.5 : Math.max(0, a.L / 2 - ra), ob = b.bike ? 0.5 : Math.max(0, b.L / 2 - rb), fa = [Math.sin(a.h), Math.cos(a.h)], fb = [Math.sin(b.h), Math.cos(b.h)];
    let best = 0, bnx = 0, bnz = 0;
    for (let p = -1; p <= 1; p += 2) for (let q = -1; q <= 1; q += 2) { const ax = a.x + fa[0] * oa * p, az = a.z + fa[1] * oa * p, bx = b.x + fb[0] * ob * q, bz = b.z + fb[1] * ob * q, dx = ax - bx, dz = az - bz, d = hyp(dx, dz) || 1e-3, pen = ra + rb - d; if (pen > best) { best = pen; bnx = dx / d; bnz = dz / d; } }
    if (best <= 0) return; const ma = a.spec.mass, mb = b.spec.mass, ka = mb / (ma + mb), kb = ma / (ma + mb);
    a.x += bnx * best * ka; a.z += bnz * best * ka; b.x -= bnx * best * kb; b.z -= bnz * best * kb;
    const rv = (a.vx - b.vx) * bnx + (a.vz - b.vz) * bnz; if (rv >= 0) return; const j = -(1 + 0.25) * rv; a.vx += bnx * j * ka; a.vz += bnz * j * ka; b.vx -= bnx * j * kb; b.vz -= bnz * j * kb;
    a.w += rs(-0.6, 0.6) * Math.min(1, -rv / 10); b.w += rs(-0.6, 0.6) * Math.min(1, -rv / 10); const imp = -rv;
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, my = Math.max(a.y, b.y) + 0.7;
    if (imp > 3) { if (S.fx) S.fx.burst('spark', mx, my, mz, { n: Math.min(14, 3 + imp | 0), speed: 4 }); sfx('hitMetal', { x: mx, y: my, z: mz, intensity: clamp(imp / 16, 0.2, 1) }); }
    for (const [c, o] of [[a, b], [b, a]]) { if (c === S.car) { if (imp > 4) { hurtUs(clamp((imp - 3) * 0.009, 0, 0.09) * (o.foe ? 1 : 0.4) * (HRide.diff.dmg || 1), o.foe ? 'ram' : 'bump', o.x, o.z); S.cam.trauma = Math.min(1, S.cam.trauma + imp * 0.03); S.stats.rams++; } if (o.traffic) bumpTraffic(o, imp); }
      else if (c.foe && c.foe.alive && imp > 5) foeDamage(c.foe, (imp - 5) * (c.bike ? 1.0 : 0.45) * (o === S.car ? 1.4 : 0.5), o === S.car ? 'ram' : 'crash', mx, my, mz); }
  }

  /* ---- damage to us */
  function hurtUs(amt, kind, fx0, fz0) {
    if (S.dead || amt <= 0) return; if (HRide.T.god) amt = 0; S.hp = Math.max(0, S.hp - amt); S.stats.damage += amt; S.hud.hurt = Math.min(1, S.hud.hurt + amt * 9 + 0.05);
    if (fx0 !== undefined) hitFrom(fx0, fz0); try { S.car.rig.setDamage(clamp((1 - S.hp) * 0.9, 0, 0.9)); } catch (e) {}
    if (amt > 0) emit('damage', { hp: S.hp, amount: amt, kind });
    if (kind === 'shot' && S.time - S.hitSayT > 11 && S.mode === 'wash') { S.hitSayT = S.time; S.sayQ.push([rnd() < 0.5 ? S.crewId('pax0', 'yoav') : S.crewId('pax1', 'gefen'), 'rd_hit', 0, true]); }
    if (S.hp < 0.3 && !S.lowSaid) { S.lowSaid = true; S.sayQ.push([S.crewId('driver', 'ido'), 'rd_low', 0, true]); }
    if (S.hp <= 0) { if (S.mode === 'cruise') S.hp = 0.05; else wreckUs(kind); }
  }
  function wreckUs(why) {
    if (S.dead) return; S.dead = true; S.deadT = 0; S.stats.wrecks++; const c = S.car; c.ctl.thr = 0; c.ctl.brk = 0.6; c.ctl.hb = 1;
    if (S.fx) S.fx.explosion(c.x, c.y + 1, c.z, { r: 4, scorch: true }); sfx('explSmall', { x: c.x, y: c.y + 1, z: c.z, intensity: 0.8 }); S.cam.trauma = 1;
    hudWarn('rd_wreck', 3); emit('wreck', { who: 'player', why: why || 'damage', x: c.x, z: c.z });
  }

  /* ---- the mounted gun: ours (pickup); the player or the AI gunner works it */
  function gunState() { return { heat: 0, over: false, firing: false, t: 0, n: 0, think: 0, tgt: null, burst: 0, yaw: 0, pitch: 0, aimErr: 0, ex: 0, ey: 0 }; }
  const _o = new TH0V(), _d = new TH0V(), _q = { t: 0, e: null, part: null, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, mat: 'concrete' };
  function TH0V() { this.x = 0; this.y = 0; this.z = 0; }
  // the ray against every pursuer's box (in its own heading frame), their riders and the technical's gunner and tyres
  function rayFoes(ox, oy, oz, dx, dy, dz, maxT) {
    let bt = maxT, be = null, bp = null;
    for (const e of S.foes) { if (!e.alive) continue; const c = e.car, ex = c.x - ox, ez = c.z - oz; if (Math.abs(ex) > maxT + 6 || Math.abs(ez) > maxT + 6) continue;
      const sh = Math.sin(c.h), ch = Math.cos(c.h); // local: z = forward, x = left
      const lox = (ox - c.x) * ch - (oz - c.z) * sh, loz = (ox - c.x) * sh + (oz - c.z) * ch, loy = oy - c.y - (c.rig.group.position.y - c.y);
      const ldx = dx * ch - dz * sh, ldz = dx * sh + dz * ch, ldy = dy;
      // riders first (spheres around the chest)
      for (const r of e.riders) { if (!r.alive) continue; const p = shooterPos(e, r), px = p.x - ox, py = p.y - 0.45 - oy, pz = p.z - oz, tt = px * dx + py * dy + pz * dz; if (tt < 0 || tt > bt) continue;
        const qx = px - dx * tt, qy = py - dy * tt, qz = pz - dz * tt, rr = e.kind === 'bike' ? 0.55 : 0.48; if (qx * qx + qy * qy + qz * qz < rr * rr) { bt = tt; be = e; bp = r.seat === 'gunner' ? 'gunner' : 'rider'; } }
      const hw = c.bike ? 0.4 : c.W / 2, hl = c.L / 2, y0 = c.bike ? 0.2 : 0.25, y1 = c.bike ? 1.15 : c.H;
      let t0 = 0, t1 = bt; const slab = (o, d, a, b) => { if (Math.abs(d) < 1e-6) return o >= a && o <= b; let ta = (a - o) / d, tb = (b - o) / d; if (ta > tb) { const q = ta; ta = tb; tb = q; } if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; return t0 <= t1; };
      if (!slab(lox, ldx, -hw, hw) || !slab(loy, ldy, y0, y1) || !slab(loz, ldz, -hl, hl)) continue; if (t0 >= bt) continue;
      bt = t0; be = e; const hz = loz + ldz * t0, hy = loy + ldy * t0, hx = lox + ldx * t0;
      bp = hz > hl - 1.3 && hy < 1.25 && !c.bike ? 'engine' : 'body';
      if (e.tyres && hy < 0.95 && Math.abs(Math.abs(hz) - c.wb / 2) < 0.55 && Math.abs(hx) > hw - 0.45) bp = hx > 0 ? 'tyreL' : 'tyreR';
      if (c.bike) bp = 'body'; }
    _q.t = bt; _q.e = be; _q.part = bp; return be ? _q : null;
  }
  function gunMuzzle() { const m = S.car.rig.muzzle; m.updateWorldMatrix(true, false); const e = m.matrixWorld.elements; _o.x = e[12]; _o.y = e[13]; _o.z = e[14]; const l = hyp(e[8], e[9], e[10]) || 1; _d.x = e[8] / l; _d.y = e[9] / l; _d.z = e[10] / l; }
  // turns the gun toward a world point at a limited rate (yaw relative to the truck)
  function gunTrack(gs, x, y, z, dt, rate) {
    const V = S.car.rig, gy = V.gun.yaw; gy.updateWorldMatrix(true, false); const e = gy.matrixWorld.elements, px = e[12], py = e[13] + 0.25, pz = e[14];
    const c = S.car, dx = x - px, dy = y - py, dz = z - pz, yawT = wrap(Math.atan2(dx, dz) - c.h), pitT = clamp(-Math.atan2(dy, hyp(dx, dz)) + c.gp * Math.cos(yawT), -0.62, 0.2);
    const r = (rate || 3.2) * dt; gs.yaw = wrap(gs.yaw + clamp(wrap(yawT - gs.yaw), -r, r)); gs.pitch = gs.pitch + clamp(pitT - gs.pitch, -r * 0.7, r * 0.7);
    gy.rotation.y = gs.yaw; V.gun.pitch.rotation.x = gs.pitch; return Math.abs(wrap(yawT - gs.yaw)) + Math.abs(pitT - gs.pitch);
  }
  const RPM = 560;
  function gunFire(gs, dt, want, by) {
    const ok = want && !gs.over && !S.dead && S.car.rig.gun; gs.firing = !!ok;
    if (!ok) { gs.t = Math.min(gs.t, 0); gs.heat = Math.max(0, gs.heat - dt * (gs.over ? 0.42 : 0.33)); if (gs.over && gs.heat < 0.35) gs.over = false; loopStop('mg'); return; }
    gs.heat = Math.max(0, gs.heat - dt * 0.1); gs.t -= dt; let n = 0;
    while (gs.t <= 0) { gs.t += 60 / RPM; n++; gunShot(gs, by); if (gs.heat >= 1) { gs.over = true; hudWarn('rd_over', 1.4); sfx('dryFire', {}); break; } }
    const c = S.car; loopSet('mg', 'gunAuto', { kind: 'mounted', rate: RPM / 1000, x: _o.x, y: _o.y, z: _o.z, level: 1.1 }); void n; void c;
  }
  function loopStop(k) { const h = S.loops[k]; if (h) { try { h.stop(0.05); } catch (e) {} S.loops[k] = null; } }
  function gunShot(gs, by) {
    gunMuzzle(); gs.n++; gs.heat = Math.min(1, gs.heat + 0.021); S.stats.shots++;
    const spr = 0.0055 + gs.heat * 0.012 + (S.car.air ? 0.01 : 0) + hyp(S.car.w * 0.004, 0), a = rnd() * TAU, r = spr * Math.sqrt(rnd());
    // a spread cone around the barrel
    let dx = _d.x, dy = _d.y, dz = _d.z; const ux = -dz, uz = dx, ul = hyp(ux, uz) || 1; dx += (ux / ul) * Math.cos(a) * r; dz += (uz / ul) * Math.cos(a) * r; dy += Math.sin(a) * r; const dl = hyp(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;
    const ox = _o.x + dx * 0.3, oy = _o.y + dy * 0.3, oz = _o.z + dz * 0.3; let t = 420, hx, hy, hz, mat = null, nx = 0, ny = 1, nz = 0;
    const w = S.world.ray ? S.world.ray({ x: ox, y: oy, z: oz }, { x: dx, y: dy, z: dz }, 420) : null; if (w) { t = w.t; mat = w.mat; nx = w.nx; ny = w.ny; nz = w.nz; }
    const f = rayFoes(ox, oy, oz, dx, dy, dz, t);
    if (f) { t = f.t; const e = f.e; hx = ox + dx * t; hy = oy + dy * t; hz = oz + dz * t; S.stats.hits++; foeDamage(e, 1, by, hx, hy, hz, f.part); if (S.hud) S.hud.hitM = 0.12;
      if (S.fx) S.fx.impact(f.part === 'rider' || f.part === 'gunner' ? 'body' : 'metal', hx, hy, hz, -dx, -dy, -dz, 0.9); if (gs.n % 3 === 0) sfx('hitMetal', { x: hx, y: hy, z: hz, intensity: 0.4 }); }
    else { hx = ox + dx * t; hy = oy + dy * t; hz = oz + dz * t; if (w && S.fx) { S.fx.impact(mat || 'concrete', hx, hy, hz, nx, ny, nz, 1); if (gs.n % 4 === 0) S.fx.decal('hole', hx, hy, hz, nx, ny, nz, 0.22); } }
    if (S.fx) { if (gs.n % 2 === 0) S.fx.tracer(_o.x, _o.y, _o.z, hx, hy, hz, { color: '#ffd68a', speed: 380, width: 0.04 }); if (gs.n % 3 === 1) S.fx.flash(_o.x + _d.x * 0.25, _o.y + _d.y * 0.25, _o.z + _d.z * 0.25, { color: '#ffc070', power: 1.2, life: 0.05 });
      if (gs.n % 3 === 0) { const c = S.car; S.fx.burst('shell', _o.x - _d.x * 0.6, _o.y - 0.15, _o.z - _d.z * 0.6, { n: 1, dir: [Math.cos(c.h), 1, -Math.sin(c.h)], speed: 2.5, floor: c.y + 0.9 }); } }
    if (S.seat === 'gunner' && !HRide.T.bot) S.cam.kick = Math.min(1, (S.cam.kick || 0) + 0.18);
  }
  function aliveRider(list, gunner) { for (let i = 0; i < list.length; i++) { const r = list[i]; if (r.alive && (!gunner || r.seat === 'gunner')) return r; } return null; }
  // the AI gunner (when the player drives, and the bot): picks the most dangerous pursuer it can swing to, leads it a little, fires bursts
  function aiGunner(gs, dt, by) {
    const c = S.car; gs.think -= dt; if (gs.think <= 0 || (gs.tgt && !gs.tgt.alive)) { gs.think = 0.5; let best = null, bs = -1e9;
      for (const e of S.foes) { if (!e.alive) continue; const d = hyp(e.car.x - c.x, e.car.z - c.z); if (d > 85) continue; const sc = (e.kind === 'tech' ? 40 : e.role === 'ram' ? 25 : 12) - d * 0.6 + (e === gs.tgt ? 8 : 0); if (sc > bs) { bs = sc; best = e; } }
      if (best !== gs.tgt) { gs.tgt = best; gs.aimErr = 1; } }
    const e = gs.tgt; if (!e || !e.alive || S.script.hold > 0) { gunFire(gs, dt, false, by); if (!e) gunTrack(gs, c.x + Math.sin(c.h) * 30, c.y + 2, c.z + Math.cos(c.h) * 30, dt, 1.5); return; }
    // aim point: the rider on a bike, the gunner then the tyres on the technical, the engine on a car
    let tx = e.car.x, ty = e.car.y + 1.0, tz = e.car.z; const r0 = aliveRider(e.riders, false);
    if (e.kind === 'bike' && r0) { const p = shooterPos(e, r0); tx = p.x; ty = p.y - 0.5; tz = p.z; }
    else if (e.kind === 'tech' && e.gunner && e.gunner.alive) { const g = aliveRider(e.riders, true); if (g) { const p = shooterPos(e, g); tx = p.x; ty = p.y - 0.4; tz = p.z; } }
    else if (e.kind !== 'bike') { tx += Math.sin(e.car.h) * e.car.L * 0.3; tz += Math.cos(e.car.h) * e.car.L * 0.3; }
    const d = hyp(tx - c.x, tz - c.z), lead = d / 600; tx += (e.car.vx - c.vx) * lead; tz += (e.car.vz - c.vz) * lead;
    gs.aimErr = Math.max(0.25, gs.aimErr - dt * 0.8); const wob = gs.aimErr * (HRide.T.bot ? 0.6 : 1) * 0.9; gs.ex = damp(gs.ex, Math.sin(S.time * 2.3 + gs.n) * wob, 3, dt); gs.ey = damp(gs.ey, Math.cos(S.time * 1.7) * wob * 0.5, 3, dt);
    const off = gunTrack(gs, tx + gs.ex, ty + gs.ey, tz, dt, 2.6);
    gs.burst -= dt; if (gs.burst < -0.7) gs.burst = rs(0.6, 1.4); gunFire(gs, dt, off < 0.12 && gs.burst > 0 && gs.heat < 0.85 && d < 85, by);
  }

  /* ================================================================ the cruise: the route airport -> garage, lawful traffic on lanes, signals that cycle,
     people on the crosswalks, the gags (a juice stand, a tour bus, a film shoot in the right lane) */
  const ART = 11, LOC = 6, ROWA = 15, ROWL = 9, LANE_R = 5.65, LANE_L = 2.0;
  const isArtX = x => { const i = Math.round((x - 81) / 100); return i % 6 === 3; }, isArtZ = z => { const j = Math.round((z - 40) / 100); return j % 6 === 1 || j === 12; };
  function cruiseRoute() {
    const W = S.world, LM = W.lm || HLA.LM, own = S.o.route && S.o.route.length > 1 ? S.o.route.map(p => [p[0], 0, p.length > 2 ? p[2] : p[1]]) : null;   // (chapter 5) opts.route: the caller's own way points
    const b = own ? { x: own[own.length - 1][0], z: own[own.length - 1][2] } : (S.o.to || LM.garage); let r = null;
    // the pick-up: the terminal's landside kerb (x = 2381, the street along the terminal's west face); the map's own airport road runs into the terminal block
    const a = S.o.from || null;
    if (own) r = own; else {
    try { r = a ? W.roads.route(a.x, a.z, b.x, b.z) : W.roads.route(2381, 1340, b.x, b.z); } catch (e) { r = null; }
    if (!r || r.length < 2) r = [[2381, 0, 1340], [b.x, 0, b.z]];
    if (!a) r = [[2381, 0, 1532], [2381, 0, 1440]].concat(r);
    }
    S.route0 = r.map(p => [p[0], 0, p[2]]); const rp = roundPath(S.route0, 14, 2.5); S.cline = mkPath(rp);
    // the drive line: the right lane (the outer lane of a boulevard, the only lane of a street), smoothed round the corners, tapering out into the garage's forecourt
    const C = S.cline, pts = [], tmp = {}, n = Math.floor(C.len / 2.5) + 1, raw = new Float32Array(n), base = new Float32Array(n); // right of travel = (-dz, dx)
    for (let i = 0; i < n; i++) { C.at(i * 2.5, tmp); if (W.laneOff) { raw[i] = W.laneOff(tmp.x, tmp.z, tmp.dx, tmp.dz); continue; } const art = Math.abs(tmp.dz) > Math.abs(tmp.dx) ? isArtX(tmp.x) : isArtZ(tmp.z); raw[i] = art ? LANE_R : LANE_L; }
    for (let i = 0; i < n; i++) { let t = 0, k = 0; for (let j = Math.max(0, i - 8); j <= Math.min(n - 1, i + 8); j++) { t += raw[j]; k++; } base[i] = t / k; }
    S.laneBase = base;
    for (let i = 0; i < n; i++) { const s = i * 2.5; C.at(s, tmp); const off = base[i] * sstep(C.len, C.len - 35, s); pts.push([tmp.x - tmp.dz * off, 0, tmp.z + tmp.dx * off]); }
    S.path = mkPath(pts); S.goal = { x: b.x, z: b.z };
    C.at(0, tmp); S.start = { x: tmp.x - tmp.dz * base[0], z: tmp.z + tmp.dx * base[0], h: Math.atan2(tmp.dx, tmp.dz) };
  }
  const laneBaseAt = s => { const B = S.laneBase; if (!B) return LANE_R; const i = clamp(Math.round(s / 2.5), 0, B.length - 1); return B[i]; };
  // the streets the route runs on (long straight pieces), the crossings on them, which of those have signals
  function cruiseStreets() {
    if (S.world && S.world.noStreets) return [];   // (chapter 8) a real map brings its own traffic; the grid's cars and walkers belong to Los Angeles
    const R = S.route0, out = []; for (let i = 0; i < R.length - 1; i++) { const a = R[i], b = R[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], L = hyp(dx, dz); if (L < 60) continue;
      const ax = Math.abs(dx) < 1 ? 'z' : Math.abs(dz) < 1 ? 'x' : null; if (!ax) continue; out.push({ ax, c: ax === 'z' ? a[0] : a[2], a0: ax === 'z' ? Math.min(a[2], b[2]) : Math.min(a[0], b[0]), a1: ax === 'z' ? Math.max(a[2], b[2]) : Math.max(a[0], b[0]) }); }
    // merge collinear pieces
    for (let i = out.length - 1; i > 0; i--) { const p = out[i - 1], q = out[i]; if (p.ax === q.ax && Math.abs(p.c - q.c) < 1) { p.a0 = Math.min(p.a0, q.a0); p.a1 = Math.max(p.a1, q.a1); out.splice(i, 1); } }
    return out;
  }
  function buildCruise() {
    const K = HLAKit, Q = { high: { cars: 34, peds: 7 }, med: { cars: 22, peds: 4 }, low: { cars: 12, peds: 2 } }[S.q] || { cars: 30, peds: 6 };
    const streets = cruiseStreets(), TR = S.tr = { lanes: [], cars: [], ints: [], ims: [], peds: [], t: 0, sig: [], M: new TH.Matrix4(), Z: new TH.Matrix4().makeScale(0, 0, 0), P: new TH.Vector3(), Qt: new TH.Quaternion(), Sc: new TH.Vector3(1, 1, 1), UP: new TH.Vector3(0, 1, 0), C: new TH.Color() };
    // the crossings along those streets (every 100 m on the grid); signals where an arterial is crossed, and on a few of the locals
    const ints = []; for (const st of streets) { for (let v = Math.ceil((st.a0 - (st.ax === 'z' ? 40 : 81)) / 100) * 100 + (st.ax === 'z' ? 40 : 81); v <= st.a1 + 0.5; v += 100) {
        const x = st.ax === 'z' ? st.c : v, z = st.ax === 'z' ? v : st.c; if (ints.some(q => Math.abs(q.x - x) < 2 && Math.abs(q.z - z) < 2)) continue;
        const artA = isArtX(x), artB = isArtZ(z), big = artA && artB, sig = big || ((Math.round(x + z) / 100 | 0) % 3 === 0 && (artA || artB));
        ints.push({ x, z, hx: isArtX(x) ? ROWA : ROWL, hz: isArtZ(z) ? ROWA : ROWL, sig, off: ((x * 7 + z * 3) % 37 + 37) % 37, st: { x: 'red', z: 'green' }, prev: { x: '', z: '' } }); } }
    // the van's own first crossing: green as it gets there (no red light in its face in the first ten seconds)
    TR.ints = ints.filter(q => q.sig);
    // lanes: each street both ways, two lanes a way on arterials, extended 140 m past the route; one lane a way on the cross streets at the signals
    const addLane = (ax, c, dir, lat, a0, a1, v0, tag) => { const L = { ax, dir, x0: 0, z0: 0, len: a1 - a0, a0, a1, c, lat, h: ax === 'z' ? (dir > 0 ? 0 : PI) : (dir > 0 ? PI / 2 : -PI / 2), cars: [], stops: [], v0, tag: tag || '' };
      // right-hand traffic: moving +z the right is -x; moving -z the right is +x; moving +x the right is +z; moving -x the right is -z
      L.px = ax === 'z' ? c - dir * lat : 0; L.pz = ax === 'x' ? c + dir * lat : 0; TR.lanes.push(L); return L; };
    for (const st of streets) { const art = st.ax === 'z' ? isArtX(st.c) : isArtZ(st.c), a0 = st.a0 - 140, a1 = st.a1 + 140;
      for (const dir of [1, -1]) { addLane(st.ax, st.c, dir, art ? LANE_R : 3, a0, a1, art ? 14 : 11, 'main'); if (art) addLane(st.ax, st.c, dir, LANE_L, a0, a1, 15.5, 'main'); } }
    for (const q of TR.ints) { const crossAx = streets.some(st => st.ax === 'z' && Math.abs(st.c - q.x) < 1 && q.z >= st.a0 - 1 && q.z <= st.a1 + 1) ? 'x' : 'z', art = crossAx === 'x' ? isArtZ(q.z) : isArtX(q.x), cc = crossAx === 'x' ? q.z : q.x, m = crossAx === 'x' ? q.x : q.z;
      for (const dir of [1, -1]) addLane(crossAx, cc, dir, art ? LANE_R : 3, m - 150, m + 150, art ? 13 : 10, 'cross'); }
    // stop lines on every lane at every signal it crosses
    for (const L of TR.lanes) for (const q of TR.ints) { const along = L.ax === 'z' ? q.z : q.x, off = L.ax === 'z' ? Math.abs(L.c - q.x) : Math.abs(L.c - q.z); if (off > 1) continue;
      const half = L.ax === 'z' ? q.hz : q.hx, sStop = L.dir > 0 ? (along - half - 0.6) - L.a0 : L.a1 - (along + half + 0.6); if (sStop < 2 || sStop > L.len - 2) continue; L.stops.push({ s: sStop, q, ax: L.ax }); }
    for (const L of TR.lanes) L.stops.sort((a, b) => a.s - b.s);
    // the film shoot owns the westbound right lane of the last street for 70 m: no traffic spawns in it there
    // traffic cars: instanced LOD meshes, one per kind
    const kinds = [['sedan', 0.5], ['suv', 0.3], ['pickup', 0.2]], cap = Q.cars;
    for (const [kd, share] of kinds) { const v = K.vehicleLOD(kd), n = Math.max(2, Math.ceil(cap * share) + 1), im = new TH.InstancedMesh(v.geometry, v.material, n); im.count = 0; im.frustumCulled = false; im.castShadow = S.q === 'high'; im.receiveShadow = true;
      im.setColorAt(0, TR.C.set('#ffffff')); S.grp.add(im); TR.ims.push({ kd, im, n, cols: v.colors || ['#888888'], len: v.dims ? v.dims.length : 4.8, wid: v.dims ? v.dims.width : 1.9 }); }
    for (let i = 0; i < cap; i++) { const kk = i % 10 < 5 ? 0 : i % 10 < 8 ? 1 : 2, im = TR.ims[kk]; const car = { id: i, kind: kk, col: im.cols[(i * 7) % im.cols.length], lane: null, s: 0, v: 0, x: 0, y: 0, z: 0, h: 0, vx: 0, vz: 0, w: 0, L: im.len, W: im.wid, H: 1.6, bike: false, spec: { mass: 9000 }, traffic: true, stun: 0, hornT: 0, brake: false, on: false };
      TR.cars.push(car); }
    // seed the lanes around the route start, then everywhere
    let ci = 0; const P0 = S.path.at(0); for (const car of TR.cars) { placeTraffic(car, ci++ < cap * 0.5 ? P0 : null); }
    // the signals: three instanced sets (red / amber / green); an instance is shown in the set of its current state
    const sigList = []; for (const q of TR.ints) for (const [ax, dir] of [['z', 1], ['z', -1], ['x', 1], ['x', -1]]) { const h = ax === 'z' ? (dir > 0 ? 0 : PI) : (dir > 0 ? PI / 2 : -PI / 2), D = [Math.sin(h), Math.cos(h)], Rr = [-Math.cos(h), Math.sin(h)];
        const hc = ax === 'z' ? q.hz : q.hx, ho = ax === 'z' ? q.hx : q.hz, x = q.x + D[0] * (hc - 2.2) + Rr[0] * (ho - 3.4), z = q.z + D[1] * (hc - 2.2) + Rr[1] * (ho - 3.4);
        sigList.push({ q, ax, x, y: gY(x, z) + 0.15, z, h: h + PI / 2, arm: (ho - 3.4) > 10 ? 8.5 : 6.5 }); }
    TR.sigList = sigList; TR.sigSets = {};
    for (const stt of ['red', 'amber', 'green']) { const g = addScatter(sigList.map(sg => ({ name: 'signal', x: sg.x, y: sg.y, z: sg.z, h: sg.h, opts: { state: stt, arm: 7.5 } }))); if (!g) continue; const mats = []; g.children.forEach(im => { const arr = []; for (let i = 0; i < im.count; i++) { const m = new TH.Matrix4(); im.getMatrixAt(i, m); arr.push(m); } mats.push(arr); }); TR.sigSets[stt] = { g, mats }; }
    // people on the crosswalks (rigs from a small pool), the gags
    for (let i = 0; i < Q.peds; i++) { const r = person(i % 3 === 2 ? 'guest' : 'civ', 3 + i * 5); r.group.visible = false; S.grp.add(r.group); TR.peds.push({ rig: r, q: null, t: 0, x: 0, z: 0, h: 0, from: 0, to: 0, axis: 'x', side: 1, state: 'off', dodge: null, v: rs(1.2, 1.6) }); }
    buildGags();
    sigTick(0, true);
  }
  const byS = (a, b) => a.s - b.s;
  function laneFree(L, s, gap) { for (const c of L.cars) if (Math.abs(c.s - s) < gap) return false; return true; }
  function lanePos(L, s, o) { const a = L.dir > 0 ? L.a0 + s : L.a1 - s; o.x = L.ax === 'z' ? L.px : a; o.z = L.ax === 'z' ? a : L.pz; return o; }
  const _lp = { x: 0, z: 0 };
  function placeTraffic(car, near) {
    const TR = S.tr, cam = S.H.camera; if (car.lane) { const i = car.lane.cars.indexOf(car); if (i >= 0) car.lane.cars.splice(i, 1); car.lane = null; } car.on = false; if (!TR.lanes.length) return false;   // a route without a single straight street (a freeway, a climb)
    for (let tries = 0; tries < 14; tries++) { const L = TR.lanes[(rnd() * TR.lanes.length) | 0]; if (S.shoot && L.tag === 'main' && L.ax === S.shoot.ax && L.dir === S.shoot.dir && L.lat === LANE_R && Math.abs(L.c - S.shoot.c) < 1) continue;
      let s; if (near) { const along = L.ax === 'z' ? near.z : near.x, at = L.dir > 0 ? along - L.a0 : L.a1 - along; s = clamp(at + rs(-160, 220), 4, L.len - 4); } else s = tries < 8 ? rs(0, 25) : rs(0, L.len);
      lanePos(L, s, _lp); const dx = _lp.x - S.car.x, dz = _lp.z - S.car.z; if (dx * dx + dz * dz < 30 * 30) continue;
      if (!near && tries < 8 && cam) { const cx = _lp.x - cam.position.x, cz = _lp.z - cam.position.z, f = -cam.matrixWorld.elements[8] * cx - cam.matrixWorld.elements[10] * cz; if (f > 0 && cx * cx + cz * cz < 260 * 260) continue; }
      if (!laneFree(L, s, 14)) continue; car.lane = L; car.s = s; car.v = L.v0 * rs(0.7, 1); car.on = true; car.stun = 0; car.v0 = L.v0 * rs(0.85, 1.08); L.cars.push(car); L.cars.sort(byS); return true; }
    return false;
  }
  function sigState(q, ax) { const t = ((S.tr.t + q.off) % 37 + 37) % 37; if (ax === 'z') return t < 14 ? 'green' : t < 17 ? 'amber' : 'red'; return t < 18.5 ? 'red' : t < 32.5 ? 'green' : t < 35.5 ? 'amber' : 'red'; }
  function sigTick(dt, force) {
    const TR = S.tr; TR.t += dt; let dirty = force;
    for (const q of TR.ints) { q.st.x = sigState(q, 'x'); q.st.z = sigState(q, 'z'); if (q.st.x !== q.prev.x || q.st.z !== q.prev.z) { q.prev.x = q.st.x; q.prev.z = q.st.z; dirty = true; } }
    // the three state sets keep only the heads lit that way and near enough (a short instance list: no triangles for hidden heads)
    TR.cullT = (TR.cullT || 0) - dt; if (TR.cullT <= 0) { TR.cullT = 0.5; dirty = true; } if (!dirty) return;
    const c = S.car, R = S.q === 'low' ? 170 : S.q === 'med' ? 260 : 420, R2 = R * R, L = TR.sigList;
    for (const stt in TR.sigSets) { const set = TR.sigSets[stt], ch = set.g.children;
      for (let k = 0; k < ch.length; k++) { const im = ch[k], arr = set.mats[k]; let n = 0;
        for (let i = 0; i < L.length && i < arr.length; i++) { const sg = L[i]; if (sg.q.st[sg.ax] !== stt) continue; const dx = sg.x - c.x, dz = sg.z - c.z; if (dx * dx + dz * dz > R2) continue; im.setMatrixAt(n++, arr[i]); }
        im.count = n; im.instanceMatrix.needsUpdate = true; } }
  }
  // one traffic car: the gap to what is ahead (a car, a red stop line, the van), an IDM-like speed law; recycled out of sight at the lane's end
  function trafficTick(dt) {
    const TR = S.tr, me = S.car, cnt = [0, 0, 0];
    for (const L of TR.lanes) { const cs = L.cars; cs.sort(byS);
      for (let i = 0; i < cs.length; i++) { const c = cs[i], ahead = cs[i + 1] || null; let gap = 1e9, vl = 0;
        if (ahead) { gap = ahead.s - c.s - (ahead.L + c.L) / 2; vl = ahead.v; }
        for (const sp of L.stops) { const ds = sp.s - c.s - c.L / 2; if (ds < -1 || ds > gap) continue; const st = sp.q.st[sp.ax]; if (st === 'red' || (st === 'amber' && ds > c.v * c.v / 9 + 1)) { gap = ds; vl = 0; } break; }
        // the van in its lane ahead (or crossing in front)
        lanePos(L, c.s, _lp); const fx = Math.sin(L.h), fz = Math.cos(L.h), dx = me.x - _lp.x, dz = me.z - _lp.z, lon = dx * fx + dz * fz, lat = -dx * fz + dz * fx;
        if (lon > 0 && lon < 40 && Math.abs(lat) < 2.6) { const g2 = lon - (c.L + me.L) / 2; if (g2 < gap) { gap = g2; vl = Math.max(0, me.vx * fx + me.vz * fz); if (g2 < 9 && c.hornT <= 0 && me.vf < 2 && c.v < 1) { c.hornT = rs(6, 12); sfx('horn', { x: _lp.x, y: 1, z: _lp.z, vol: 0.5 }); } } }
        if (S.bus && S.bus.lane === L && S.bus.s > c.s) { const g3 = S.bus.s - c.s - (c.L + 12) / 2; if (g3 < gap) { gap = g3; vl = S.bus.v; } }
        c.hornT -= dt; if (c.stun > 0) { c.stun -= dt; c.v = damp(c.v, 0, 6, dt); }
        else { const v0 = c.v0, ss = 2.2 + c.v * 1.3 + c.v * (c.v - vl) / 9, acc = 2.4 * (1 - Math.pow(c.v / v0, 4) - (gap < 1e8 ? Math.pow(Math.max(0, ss) / Math.max(0.3, gap), 2) : 0)); c.v = clamp(c.v + clamp(acc, -9, 2.4) * dt, 0, v0); if (gap < 0.4) c.v = 0; }
        c.brake = c.v < 3 && gap < 20; c.s += c.v * dt;
        if (c.s > L.len - 3) { c.recycle = true; continue; }
        lanePos(L, c.s, _lp); c.x = _lp.x; c.z = _lp.z; c.y = gY(c.x, c.z); c.h = L.h; c.vx = fx * c.v; c.vz = fz * c.v; }
    }
    // draw (and park the cars the camera cannot see far away)
    for (const c of TR.cars) { if (c.recycle) { c.recycle = false; placeTraffic(c, null); } if (!c.on) { placeTraffic(c, null); if (!c.on) continue; } const im = TR.ims[c.kind]; if (cnt[c.kind] >= im.n) continue;
      TR.P.set(c.x, c.y + 0.02, c.z); TR.Qt.setFromAxisAngle(TR.UP, c.h); TR.M.compose(TR.P, TR.Qt, TR.Sc); im.im.setMatrixAt(cnt[c.kind], TR.M); im.im.setColorAt(cnt[c.kind], TR.C.set(c.col)); cnt[c.kind]++; }
    for (let k = 0; k < TR.ims.length; k++) { const im = TR.ims[k].im; im.count = cnt[k]; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  }
  // the van touched a traffic car: it stops, honks, someone yells; Sunny groans
  function bumpTraffic(o, imp) { if (o.stun <= 0) { o.stun = 3; o.v = 0; sfx('horn', { x: o.x, y: 1, z: o.z, vol: 0.8 }); S.stats.bumps++; if (S.time - (S.bumpSayT || -9) > 6) { S.bumpSayT = S.time; S.sayQ.push([S.crewId('sunny', 'sunny'), 'rd_bp', 0.3, true]); if (rnd() < 0.6) S.sayQ.push(['driver', 'rd_bark_car', 0.1, true, tx('rd_driver')]); } } void imp; }
  // the van's own cars list for the car-on-car collisions (the near traffic only)
  function trafficNear() { const A = S.carsAll; A.length = 0; A.push(S.car); if (S.bus) A.push(S.bus.car); for (const c of S.tr.cars) if (c.on && Math.abs(c.x - S.car.x) < 14 && Math.abs(c.z - S.car.z) < 14) A.push(c); }

  /* ---- people on the crosswalks: they walk while their road is red for the cars, dive out of the van's way (and complain) */
  function pedTick(dt) {
    const TR = S.tr, me = S.car, sp = hyp(me.vx, me.vz);
    for (const p of TR.peds) { const g = p.rig.group;
      if (p.state === 'off') { // take a crossing ahead of the van, on a crosswalk whose cars have red
        if (rnd() > 0.03) continue; let best = null, bd = 1e9; for (const q of TR.ints) { const dx = q.x - me.x, dz = q.z - me.z, d = dx * dx + dz * dz; if (d > 170 * 170 || d < 20 * 20 || TR.peds.some(o => o !== p && o.q === q && o.state !== 'off')) continue; if (d < bd) { bd = d; best = q; } }
        if (!best) continue; const ax = rnd() < 0.5 ? 'x' : 'z'; if (best.st[ax] !== 'red') continue; // the road along ax is red: walk across it
        p.q = best; p.axis = ax; p.side = rnd() < 0.5 ? 1 : -1; const hw = (ax === 'x' ? best.hz : best.hx) - 3, cw = (ax === 'x' ? best.hx : best.hz) - 1.8; p.from = -p.side * hw; p.to = p.side * hw; p.t = p.from; p.cw = (rnd() < 0.5 ? -1 : 1) * cw;
        p.state = 'walk'; g.visible = true; continue; }
      const q = p.q; if (p.state === 'walk') { p.t += p.side * p.v * dt; if ((p.t - p.to) * p.side > 0) { p.state = 'off'; g.visible = false; continue; }
        // walking across the road along `axis` means moving perpendicular to it
        if (p.axis === 'x') { p.x = q.x + p.cw; p.z = q.z + p.t; p.h = p.side > 0 ? 0 : PI; } else { p.x = q.x + p.t; p.z = q.z + p.cw; p.h = p.side > 0 ? PI / 2 : -PI / 2; }
        const dx = p.x - me.x, dz = p.z - me.z; if (sp > 3 && dx * dx + dz * dz < 5.5 * 5.5 && !p.dodge) { const fx = Math.sin(me.h), fz = Math.cos(me.h), lat = -dx * fz + dz * fx, sd = lat >= 0 ? 1 : -1; p.dodge = { t: 0, vx: -fz * sd * 5.5, vz: fx * sd * 5.5 };
          S.stats.peds++; if (S.time - (S.pedSayT || -9) > 5) { S.pedSayT = S.time; S.sayQ.push(['ped', 'rd_bark_ped', 0, true, tx('rd_tourist')]); S.sayQ.push([S.crewId('sunny', 'sunny'), 'rd_sw', 0.6, true]); } }
        if (p.dodge) { const D = p.dodge; D.t += dt; p.cw += 0; p.x += D.vx * dt * Math.max(0, 1 - D.t); p.z += D.vz * dt * Math.max(0, 1 - D.t); if (p.axis === 'x') p.cw = p.x - q.x; else p.cw = p.z - q.z;
          try { p.rig.setPose(havePose('roll') ? 'roll' : 'fall', Math.min(D.t, 1), 1); } catch (e) {} if (D.t > 1.6) p.dodge = null; }
        else { try { p.rig.setPose('walk', S.time * p.v * 0.8 + p.rig.group.id, 1); } catch (e) {} }
        g.position.set(p.x, gY(p.x, p.z), p.z); g.rotation.y = p.h; }
    }
  }

  /* ---- the gags */
  let _neonC = null;
  function buildGags() {
    const K = HLAKit, C = S.cline, LM = S.world.lm || HLA.LM; S.gags = [];
    if (S.o.gags === false) { S.goalMk = { x: S.goal.x, z: S.goal.z }; return; }   // (chapter 5) opts.gags: false = a plain street, no juice stand / tour bus / film shoot
    // 1. the juice stand on the sidewalk of the first long street (on the van's right), "PRESSED & BLESSED"
    const sj = Math.min(C.len * 0.18, 300), a = C.at(sj), jx = a.x - a.dz * 13.2, jz = a.z + a.dx * 13.2, g = K.geo();
    g.push().tr(jx, gY(jx, jz) + 0.15, jz).ry(a.h + PI / 2); g.col('#f2e6c8').rm(0.7, 0).box(0, 0, 0, 3.2, 1.05, 1.0); g.col('#7ccf5a').box(0, 1.05, 0, 3.3, 0.06, 1.1);
    g.col('#ff9a2a').rm(0.5, 0).sph(-1.0, 1.3, 0.1, 0.22, 0.22, 0.22, 8, 6).sph(-0.55, 1.28, 0.15, 0.2, 0.2, 0.2, 8, 6).col('#ffd84a').sph(1.0, 1.28, 0.0, 0.2, 0.2, 0.2, 8, 6).col('#8dd14a').sph(0.6, 1.26, 0.2, 0.17, 0.17, 0.17, 8, 6);
    g.col('#c8c8c8').rm(0.3, 0.8).cyl(-1.45, 0, -0.75, 0.04, 0.04, 2.6, 6).cyl(1.45, 0, -0.75, 0.04, 0.04, 2.6, 6).cyl(-1.45, 0, 0.55, 0.04, 0.04, 2.3, 6).cyl(1.45, 0, 0.55, 0.04, 0.04, 2.3, 6);
    for (let k = 0; k < 6; k++) g.col(k % 2 ? '#ffffff' : '#ff7a2a').rm(0.8, 0).quad([-1.6 + k * 0.533, 2.6, -0.85], [-1.6 + (k + 1) * 0.533, 2.6, -0.85], [-1.6 + (k + 1) * 0.533, 2.25, 0.75], [-1.6 + k * 0.533, 2.25, 0.75]);
    g.pop(); addMesh(g, 'paint'); const lg = typeof LANG !== 'undefined' ? LANG : ''; let nj = _neonC && _neonC.r === S.H.renderer && _neonC.lang === lg ? _neonC.g : null; // the kit owns the sign's texture: one per renderer + language
    if (!nj) { nj = K.neon(tx('rd_sign_juice'), '#ffb43a', { size: 0.34, back: true }); _neonC = { r: S.H.renderer, lang: lg, g: nj }; } nj.position.set(jx, gY(jx, jz) + 2.95, jz); nj.rotation.y = a.h + PI / 2; S.grp.add(nj);
    const ven = person('civ', 41); ven.group.position.set(jx - a.dz * 0.95, gY(jx, jz) + 0.15, jz + a.dx * 0.95); ven.group.rotation.y = a.h + PI / 2; S.grp.add(ven.group);
    S.gags.push({ id: 'juice', s: sj - 70, at: sj, x: jx, z: jz, done: false, rig: ven, pose: 'point' }); S.juice = S.gags[S.gags.length - 1];
    // 2. the open-top tour bus on the long street north (in the van's lane, slow; overtake it on the left)
    const sb = clamp(C.len * 0.42, 500, C.len - 500), b = C.at(sb); buildBus(b, sb);
    // 3. the film shoot: barriers, cones, a camera on a dolly, lights, a director's chair, the crew; it owns the right lane of the last street
    const ss = clamp(C.len - 380, 300, C.len - 120), c = C.at(ss); buildShoot(c, ss);
    S.goalMk = { x: LM.garage ? LM.garage.x : S.goal.x, z: LM.garage ? LM.garage.z : S.goal.z };
  }
  function buildBus(a, s0) {
    const K = HLAKit, g = K.geo(), Lb = 11.6, Wb = 2.55, Hb = 2.9; g.col('#e8e2d2').rm(0.55, 0.1).box(0, 0.45, 0, Wb, 1.6, Lb).col('#c23a2a').box(0, 2.05, 0, Wb, 0.12, Lb);
    g.col('#2a3036').rm(0.1, 0.3).box(0, 1.25, 0.2, Wb + 0.02, 0.7, Lb - 2.6); g.col('#c23a2a').rm(0.55, 0.1).box(0, 2.17, 0, Wb, 0.95, Lb); g.col('#e8e2d2').box(0, 3.12, 0, Wb + 0.04, 0.08, Lb);
    g.col('#2a3036').rm(0.1, 0.3).box(0, 0.6, Lb / 2 - 0.05, Wb - 0.2, 1.3, 0.12); g.col('#111').rm(0.9, 0); for (const z of [-Lb / 2 + 1.6, Lb / 2 - 1.8]) for (const x of [-Wb / 2, Wb / 2]) g.push().tr(x, 0.5, z).rz(PI / 2).cyl(0, -0.16, 0, 0.5, 0.5, 0.32, 14, { caps: 'bt' }).pop();
    g.col('#fff').rm(0.6, 0).sign('bus', [Wb / 2 + 0.01, 2.2, Lb / 2 - 0.6], [Wb / 2 + 0.01, 2.2, -Lb / 2 + 0.6], [Wb / 2 + 0.01, 3.05, -Lb / 2 + 0.6], [Wb / 2 + 0.01, 3.05, Lb / 2 - 0.6]).sign('bus', [-Wb / 2 - 0.01, 2.2, -Lb / 2 + 0.6], [-Wb / 2 - 0.01, 2.2, Lb / 2 - 0.6], [-Wb / 2 - 0.01, 3.05, Lb / 2 - 0.6], [-Wb / 2 - 0.01, 3.05, -Lb / 2 + 0.6]);
    g.col('#3a2a22').rm(0.8, 0); for (let k = 0; k < 7; k++) g.box(0, 2.25, -Lb / 2 + 1.2 + k * 1.45, Wb - 0.3, 0.5, 0.5);
    g.col('#fff3c0').rm(0.3, 0, 4, 1).box(0.8, 0.75, Lb / 2 + 0.01, 0.3, 0.18, 0.02).box(-0.8, 0.75, Lb / 2 + 0.01, 0.3, 0.18, 0.02);
    const grp = new TH.Group(), m = addMesh(g, 'paint', grp); void m; S.grp.add(grp);
    const tourists = []; const nT = S.q === 'low' ? 1 : S.q === 'med' ? 2 : 4; for (let i = 0; i < nT; i++) { const r = person(i % 2 ? 'guest' : 'civ', 60 + i * 7); r.group.position.set(i % 2 ? 0.55 : -0.55, 2.55 - (r.seatHeight || 0.43), -Lb / 2 + 1.5 + i * 2.6); grp.add(r.group);  tourists.push(r); }
    // its lane: the van's lane on that street, a little ahead of the van's arrival
    const L = S.tr.lanes.find(l => l.tag === 'main' && l.lat === LANE_R && Math.abs(Math.sin(l.h) - a.dx) < 0.1 && Math.abs(Math.cos(l.h) - a.dz) < 0.1 && (l.ax === 'z' ? Math.abs(l.c - a.x) < 12 : Math.abs(l.c - a.z) < 12)) || null;
    const car = { x: a.x, y: 0, z: a.z, h: a.h, vx: 0, vz: 0, w: 0, L: Lb, W: Wb, H: 3.2, bike: false, spec: { mass: 14000 }, traffic: true, stun: 0, hornT: 0, bus: true };
    S.bus = { grp, car, lane: L, s: L ? (L.dir > 0 ? a.z - L.a0 : 0) : 0, v: 0, v0: 8.5, tourists, s0: s0, on: !!L, said: 0, passed: false };
    if (L) { const along = L.ax === 'z' ? a.z : a.x; S.bus.s = L.dir > 0 ? along - L.a0 : L.a1 - along; } grp.visible = !!L;
  }
  function busTick(dt) {
    const B = S.bus; if (!B || !B.on) return; const L = B.lane, me = S.car, fx = Math.sin(L.h), fz = Math.cos(L.h);
    // it pulls away once the van is close; slow (the tourists film everything); it stops at reds like everyone
    const dvx = me.x - B.car.x, dvz = me.z - B.car.z, lon = -(dvx * fx + dvz * fz); let vT = lon > 120 ? 0 : B.v0;
    for (const sp of L.stops) { const ds = sp.s - B.s - 6; if (ds < -1 || ds > 40) continue; const st = sp.q.st[sp.ax]; if (st !== 'green') vT = Math.min(vT, Math.max(0, ds * 0.4)); break; }
    B.v = damp(B.v, vT, 1.2, dt); B.s += B.v * dt; lanePos(L, B.s, _lp); B.car.x = _lp.x; B.car.z = _lp.z; B.car.y = gY(_lp.x, _lp.z); B.car.h = L.h; B.car.vx = fx * B.v; B.car.vz = fz * B.v;
    B.grp.position.set(B.car.x, B.car.y, B.car.z); B.grp.rotation.y = L.h;
    for (let i = 0; i < B.tourists.length; i++) { try { B.tourists[i].setPose(i % 2 ? 'cheer' : 'point', S.time * 1.3 + i, 1); } catch (e) {} B.tourists[i].group.rotation.y = Math.sin(S.time * 0.7 + i) * 0.5 + (lon < 0 ? PI : 0) * 0; }
    if (!B.passed && lon < -8) { B.passed = true; S.stats.busPassed = 1; }
    if (B.s > L.len - 10) { B.on = false; B.grp.visible = false; }
  }
  function buildShoot(a, s0) {
    const K = HLAKit, g = K.geo(), list = [], fx = a.dx, fz = a.dz, rx = -a.dz, rz = a.dx; // right of travel = (rx, rz)
    const P = (lon, lat) => [a.x + fx * lon + rx * lat, a.z + fz * lon + rz * lat];
    // barriers and cones close the right lane for 60 m; the "set": a parked lowrider under lights, the camera on a dolly track facing it
    for (let k = -1; k <= 5; k++) { const [x, z] = P(k * 10, LANE_R - 0.2); list.push({ name: k === -1 || k === 5 ? 'barrier' : 'cone', x, y: gY(x, z), z, h: a.h + PI / 2, opts: k === -1 || k === 5 ? { len: 3.2 } : {} }); }
    for (let k = 0; k < 6; k++) { const [x, z] = P(4 + k * 9, LANE_L + 1.7); list.push({ name: 'cone', x, y: gY(x, z), z, h: 0, opts: {} }); }
    addScatter(list);
    const [cx, cz] = P(30, 8.6), low = K.vehicle('lowrider', { color: '#5a2c6e', seed: 77, lights: true }); low.group.position.set(cx, gY(cx, cz), cz); low.group.rotation.y = a.h + 0.25; S.grp.add(low.group); S.ownRigs.push(low);
    g.col('#2a2a2a').rm(0.5, 0.6); const [tx0, tz0] = P(18, 5.0), [tx1, tz1] = P(42, 5.0); g.box((tx0 + tx1) / 2, gY(tx0, tz0) + 0.02, (tz0 + tz1) / 2, 0.9, 0.06, 24.0);
    const [dx0, dz0] = P(27, 5.0); g.push().tr(dx0, gY(dx0, dz0) + 0.08, dz0).ry(a.h - PI / 2); g.col('#3a3a3c').box(0, 0, 0, 1.1, 0.35, 1.4).cyl(0, 0.35, 0, 0.08, 0.08, 1.0, 8).col('#151515').rm(0.4, 0.3).box(0, 1.35, 0, 0.35, 0.4, 0.7).cyl(0, 1.45, 0.45, 0.12, 0.12, 0.35, 10).pop();
    for (const k of [0, 1, 2]) { const [lx, lz] = P(24 + k * 9, 12.2); g.push().tr(lx, gY(lx, lz) + 0.15, lz).ry(a.h + PI); g.col('#2a2a2a').rm(0.5, 0.6).cyl(0, 0, 0, 0.04, 0.03, 2.8, 6).col('#f4f4f0').rm(0.3, 0, 2.4, 0).box(0, 2.6, 0.12, 1.1, 0.9, 0.12).col('#1a1a1a').rm(0.6, 0).box(0, 2.6, -0.02, 1.2, 1.0, 0.16).pop(); }
    const [chx, chz] = P(15, 12.4); g.push().tr(chx, gY(chx, chz) + 0.15, chz).ry(a.h - PI / 2); g.col('#1a1a1a').rm(0.6, 0).box(0, 0, 0, 0.6, 0.05, 0.05).box(0, 0, 0.5, 0.6, 0.05, 0.05).box(-0.28, 0, 0.25, 0.04, 0.9, 0.04).box(0.28, 0, 0.25, 0.04, 0.9, 0.04).col('#2a2a28').rm(0.9, 0).box(0, 0.5, 0.25, 0.56, 0.03, 0.5).box(0, 0.75, -0.02, 0.56, 0.45, 0.03).col('#ffffff').sign('white', [-0.25, 0.8, -0.04], [0.25, 0.8, -0.04], [0.25, 0.92, -0.04], [-0.25, 0.92, -0.04]).pop();
    addMesh(g, 'paint');
    const crew = []; const spots = [[16, 11.6, 'crossed'], [26, 4.0, 'point'], [21, 9.0, 'earpiece']]; for (let i = 0; i < (S.q === 'low' ? 2 : 3); i++) { const r = person(i === 1 ? 'guest' : 'civ', 90 + i * 11), [x, z] = P(spots[i][0], spots[i][1]); r.group.position.set(x, gY(x, z) + (spots[i][1] > 11 ? 0.15 : 0), z); r.group.rotation.y = a.h - PI / 2 * (i === 1 ? -1 : 1); S.grp.add(r.group); crew.push({ rig: r, pose: havePose(spots[i][2]) ? spots[i][2] : 'idle' }); }
    // their lane is blocked (a stopped-car obstacle the van bounces off); the drive line moves to the left lane there
    const [ox0, oz0] = P(-10, LANE_R), [ox1, oz1] = P(50, LANE_R); S.obs.push({ on: true, minX: Math.min(ox0, ox1) - 1.2, maxX: Math.max(ox0, ox1) + 1.2, minZ: Math.min(oz0, oz1) - 1.2, maxZ: Math.max(oz0, oz1) + 1.2, y0: -1, y1: 1.1, kind: 'shoot' });
    const L = S.tr.lanes.find(l => l.tag === 'main' && l.lat === LANE_R && Math.abs(Math.sin(l.h) - fx) < 0.1 && Math.abs(Math.cos(l.h) - fz) < 0.1);
    S.shoot = { s0: s0 - 10, s1: s0 + 50, crew, ax: L ? L.ax : 'x', dir: L ? L.dir : -1, c: L ? L.c : 0, said: 0, cut: false, lowrider: low };
    for (const c of S.tr.cars) if (c.on && c.lane === L) placeTraffic(c, null);
  }
  function shootTick(dt) { const sh = S.shoot; if (!sh) return; for (const c of sh.crew) { try { c.rig.setPose(sh.cut ? 'point' : c.pose, S.time + c.rig.group.id, 1); } catch (e) {} } }
  // where the driven line sits across the road: the right lane, the left one past the shoot and to overtake the bus
  const _bn = {};
  function cruiseLaneOff(s) { let off = laneBaseAt(s); if (S.shoot && s > S.shoot.s0 - 30 && s < S.shoot.s1 + 10) off = LANE_L; const B = S.bus; if (B && B.on && !B.passed) { const bs = S.cline.near(B.car.x, B.car.z, _bn, 0).s; if (s > bs - 45 && s < bs + 18) off = LANE_L; } return off; }

  /* ================================================================ who drives: the player (keys / stick), the AI (the corridor or the lane), nobody (frozen, wrecked) */
  const _np = {}, _ap = {}, _ap2 = {};
  function playerDrive(dt) {
    const c = S.car, I = S.inp; let thr = I.thr, brk = I.brk;
    // S held while rolling forward brakes; held when stopped it reverses (carStep does both)
    c.ctl.thr = thr; c.ctl.brk = brk; c.ctl.st = I.st; c.ctl.hb = I.hb ? 1 : 0;
    // a touch of steering help at speed (the stick is coarse on a phone)
    if (S.touch) c.ctl.st *= 1 - clamp(Math.abs(c.vf) / 60, 0, 0.35);
  }
  // the AI driver: follows the corridor (wash) or the right lane (cruise) with a look-ahead; speed from the script's pace; stops for reds and traffic
  function aiDrive(dt) {
    const c = S.car, wash = S.mode === 'wash', P = wash ? S.path : S.cline; P.near(c.x, c.z, _np, 40); S.aiS = _np.s;
    const look = clamp(7 + Math.abs(c.vf) * 0.55, 8, 24); P.at(Math.min(P.len, _np.s + look), _ap);
    let tx = _ap.x, tz = _ap.z;
    if (!wash) { let off = cruiseLaneOff(_np.s + look);
      if (S.o.aiRunReds) { // a chase: go round whoever is slow or stopped ahead instead of queueing behind him
        const hx = Math.sin(c.h), hz = Math.cos(c.h), base = off, cand = base > 3.5 ? [base, LANE_L, -LANE_L] : [base, 0.2, -3]; S.aiPassT = (S.aiPassT || 0) - dt;
        const free = o2 => { const ux = _ap.x - _ap.dz * o2 - c.x, uz = _ap.z + _ap.dx * o2 - c.z, ul = hyp(ux, uz) || 1, nx = ux / ul, nz = uz / ul; for (const o of S.tr.cars) { if (!o.on) continue; const dx = o.x - c.x, dz = o.z - c.z, lon = dx * nx + dz * nz; if (lon < 2 || lon > 58 || Math.abs(-dx * nz + dz * nx) > 2.5) continue; const ov = o.vx * hx + o.vz * hz; if (ov < c.vf - 5 || ov < 4) return false; } return true; };
        if (S.aiPassT <= 0) { let pick = base; for (const o2 of cand) if (free(o2)) { pick = o2; break; } if (pick !== S.aiPassO) S.aiPassT = 1.6; S.aiPassO = pick; }
        if (S.aiPassO !== undefined) off = S.aiPassO; }
      else S.aiPassO = undefined;
      tx = _ap.x - _ap.dz * off; tz = _ap.z + _ap.dx * off; }
    let vT = wash ? S.pace : S.limit;
    if (wash) { const av = avoidPillars(c, tx, tz); tx = av.x; tz = av.z; }
    else { // stop lines ahead on the route, traffic ahead in the lane, the end
      const fx = Math.sin(c.h), fz = Math.cos(c.h); for (const q of (S.o.aiRunReds ? [] : S.tr.ints)) { const dx = q.x - c.x, dz = q.z - c.z, lon = dx * fx + dz * fz; if (lon < 4 || lon > 70) continue; if (Math.abs(-dx * fz + dz * fx) > 14) continue;
          const ax = Math.abs(fz) > Math.abs(fx) ? 'z' : 'x', half = ax === 'z' ? q.hz : q.hx, st = q.st[ax], ds = lon - half - 1.2 - c.L / 2; if (ds < -1.5) continue; if (st === 'red' || (st === 'amber' && ds > c.vf * c.vf / 8)) vT = Math.min(vT, Math.max(0, ds * 0.42 - 0.4)); }
      for (const o of S.carsAll) { if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z, lon = dx * fx + dz * fz, lat = -dx * fz + dz * fx; if (lon < 0 || lon > 30 || Math.abs(lat) > 2.2) continue; const gap = lon - (o.L + c.L) / 2, ov = o.vx * fx + o.vz * fz; vT = Math.min(vT, Math.max(0, ov + (gap - 4) * 0.45)); }
      for (const o of S.tr.cars) { if (!o.on) continue; const dx = o.x - c.x, dz = o.z - c.z; if (dx * dx + dz * dz > 900) continue; const lon = dx * fx + dz * fz, lat = -dx * fz + dz * fx; if (lon < 0 || Math.abs(lat) > 2.2) continue; const gap = lon - (o.L + c.L) / 2, ov = o.vx * fx + o.vz * fz; vT = Math.min(vT, Math.max(0, ov + (gap - 4) * 0.45)); }
      const dg = hyp(S.goal.x - c.x, S.goal.z - c.z); if (_np.s > P.len - 60) vT = Math.min(vT, Math.max(0, dg * 0.35 - 0.5));
      if (S.o.aiCorner && vT > 14) { const bend = Math.abs(wrap(P.at(Math.min(P.len, _np.s + look * 1.9), _ap2).h - c.h)); if (bend > 0.55) vT = Math.max(13, vT - (bend - 0.55) * 26); } } // a sharp bend ahead: come off the gas early
    driveTo(c, tx, tz, vT, dt, { gain: 1.7 });
    if (!wash && Math.abs(c.vf) < 0.4 && vT < 0.3) { c.ctl.thr = 0; c.ctl.brk = 0.6; }
    if (!wash) { // nose against a wall while it wants to go: back out with the wheel turned the other way, then carry on
      if (S.aiBack > 0) { S.aiBack -= dt; c.ctl.thr = 0; c.ctl.brk = c.vf > 0.6 ? 0.4 : 1; c.ctl.hb = 0; c.ctl.st = c.vf < -0.5 ? S.aiBackSt : 0; if (S.aiBack <= 0) S.aiStuck = 0; }
      else if (vT > 3 && Math.abs(c.vf) < 0.9) { S.aiStuck = (S.aiStuck || 0) + dt; if (S.aiStuck > 1.1) { S.aiBack = 1.7; S.aiBackSt = c.ctl.st > 0 ? -1 : 1; } }
      else S.aiStuck = 0;
    }
    // a wash drive keeps its speed over the ramps (they are on the line)
  }

  /* ================================================================ the lines: a queue the script fills ([who, key, delay, bark, name]); barks go straight out */
  function crewId(role, def) {
    const c = S.crew; if (role === 'driver') return (c.driver && c.driver.id) || def; if (role === 'gunner') return (c.gunner && c.gunner.id) || def;
    if (role === 'pax0' || role === 'pax1' || role === 'pax2') { const p = c.pax[+role.slice(3)]; return (p && p.id) || def; }
    const all = [c.driver, c.gunner].concat(c.pax); for (const m of all) if (m && m.id === role) return role; return def;
  }
  function seq(lines, gap) { let d = 0; for (const l of lines) { S.sayQ.push([l[0], l[1], d + (l[2] || 0), false, l[3], l[4]]); d = gap === undefined ? 0.25 : gap; } }
  function sayTick(dt) {
    S.sayWait -= dt; const busy = kit() && HLAKit.saying ? HLAKit.saying() : null; if (busy && busy.left > 0.25 && !(S.sayQ.length && S.sayQ[0][3])) return;
    if (!S.sayQ.length) return; const l = S.sayQ[0]; if (l[3]) { S.sayQ.shift(); if (S.time - S.barkT < 1.4) return; S.barkT = S.time; sayLine(l, true); return; }
    if (S.sayWait > 0) return; if (l[2] > 0) { l[2] -= dt; return; } S.sayQ.shift(); const d = sayLine(l, false); S.sayWait = Math.max(0.2, d - 0.15);
  }
  function sayLine(l, bark) { let who = l[0]; const o = { bark: !!bark }; if (l[4]) o.name = l[4]; if (l[5]) o.radio = true;
    if (who === '@sun') who = crewId('sunny', 'sunny'); else if (who === '@drv') who = crewId('driver', 'ido'); else if (who === '@gun') who = crewId('gunner', 'hadar');
    if (who.length > 3 && who[who.length - 1] === 'R') { who = who.slice(0, -1); o.radio = true; }
    if (who === 'dj' || who === 'tooth' || who === 'screw') o.radio = true; let w = who;
    if (who === 'screw') { w = 'jackal'; o.name = tx('rd_screw'); } if (who === 'pa') { w = 'pa'; o.name = tx('rd_pa'); } if (who === 'setdir') { w = 'setdir'; o.name = tx('rd_setdir'); } if (who === 'vendor') { w = 'vendor'; o.name = tx('rd_vendor'); }
    if (who === 'jk') { w = 'jackal'; } const text = l[1].indexOf('rd_') === 0 ? pick(l[1]) : l[1]; emit('line', { who: w, key: l[1], text }); return say(w, text, o); }

  /* ================================================================ the script: the wash's waves and set pieces, the cruise's gags, both endings */
  function scriptEv(kind, arg) {
    if (!S) return; const sc = S.script;
    if (kind === 'kill' && arg && arg.kind === 'tech') { seq([['ido', 'rd_k6', 0.4], ['gefen', 'rd_k7']]); }
    if (kind === 'gateDown') { seq([['hadar', 'rd_u6', 0.1], ['tooth', 'rd_u7', 0.6]]); sc.gate = true;
      for (const e of S.foes) if (e.alive) { if (e.car.z > S.gate.z - 40 && e.car.z < S.gate.z) wreckFoe(e, 'gate'); else { e.lost = true; } } }
    if (kind === 'allDead') { if (arg === 'tech') sc.techDead = true; }
  }
  function once(id) { if (S.script.done[id]) return false; S.script.done[id] = true; return true; }
  function washScript(dt) {
    const sc = S.script, z = S.car.z, c = S.car, sAt = S.pathS;
    if (once('start')) { seq([[crewId('driver', 'ido'), 'rd_w1', 0.6], [crewId('gunner', 'hadar'), 'rd_w2'], ['gefen', 'rd_w3']]); setPhase('ramp'); objective(); }
    if (z > 560 && once('bikes1')) { setPhase('bikes'); banner('rd_wave1', 'rd_wave1s'); S.tagsLive.bikes1 = true; for (let i = 0; i < 3; i++) spawnFoe('bike', { s: sAt - 70 - i * 14, d: (i - 1) * 6, tag: 'bikes1', side: i % 2 ? 1 : -1, lon: -3 + i * 3, v: 26 });
      seq([['yoav', 'rd_w4', 0.4], ['jk', 'rd_jk', 0]]); music(2); }
    if (z > 700 && once('van1')) seq([['nehoraiR', 'rd_w7', 1.5], ['dolevR', 'rd_w8', 0.3]]);
    if (z > 900 && once('bikes2')) { S.tagsLive.bikes2 = true; for (let i = 0; i < 2; i++) { const e = spawnFoe('bike', { s: sAt + 55 + i * 12, d: (i ? -1 : 1) * 33.5, y: 0.2, tag: 'bikes2', bank: true, side: i ? -1 : 1, v: 14 }); if (e) { e.car.h = (i ? 0.55 : -0.55); e.car.vx = Math.sin(e.car.h) * 14; e.car.vz = Math.cos(e.car.h) * 14; } }
      spawnFoe('bike', { s: sAt - 80, d: 4, tag: 'bikes2', v: 28 }); seq([['hadar', 'rd_e4', 0.2, false]]); sc.saidBank = true; }
    if (z > WZ.ramp1 - 90 && once('ramp1')) seq([['yoav', 'rd_e1'], [crewId('driver', 'ido'), 'rd_e2'], ['gefen', 'rd_e3', 1.6]]);
    if (z > 1250 && once('cars')) { setPhase('cars'); banner('rd_wave2', 'rd_wave2s'); S.tagsLive.cars = true; spawnFoe('lowrider', { s: sAt - 75, d: -5, tag: 'cars', side: -1, v: 28 }); spawnFoe('sedan', { s: sAt - 95, d: 5, tag: 'cars', side: 1, v: 28 });
      seq([[crewId('driver', 'ido'), 'rd_e5', 2.5]]); music(3); }
    if (z > 1420 && once('cars2')) { S.tagsLive.cars2 = true; spawnFoe('suv', { s: sAt - 85, d: 0, tag: 'cars2', side: rnd() < 0.5 ? 1 : -1, v: 29 }); }
    if (z > WZ.scaf - 110 && once('scaf')) seq([['hadar', 'rd_e9'], [crewId('driver', 'ido'), 'rd_e10']]);
    if (z > 1740 && once('tooth')) seq([['tooth', 'rd_w5', 0.5], ['gefen', 'rd_w6'], ['tooth', 'rd_e6', 0.5], ['yoav', 'rd_e7'], ['hadar', 'rd_e8']]);
    if (z > 1880 && once('tech')) { setPhase('tech'); banner('rd_wave3', 'rd_wave3s'); S.tagsLive.tech = true; S.tagsLive.techB = true; const t = spawnFoe('tech', { s: sAt - 95, d: 0, tag: 'tech', side: 1, v: 30, name: 'screw' }); S.techE = t;
      spawnFoe('bike', { s: sAt - 70, d: -6, tag: 'techB', side: -1, v: 28 }); if (S.q !== 'low') spawnFoe('bike', { s: sAt - 110, d: 6, tag: 'techB', side: 1, v: 28 });
      seq([['screw', 'rd_k1', 1.0], ['hadar', 'rd_k2'], ['yoav', 'rd_k3']]); objective(); }
    if (z > WZ.ramp2 - 80 && once('ramp2')) seq([[crewId('driver', 'ido'), 'rd_q1']]);
    if (z > WZ.ramp2 + 60 && once('ramp2b')) seq([['nehoraiR', 'rd_q2', 0.4]]);
    if (z > 2420 && once('tun1')) { setPhase('tunnel'); banner('rd_wave4', 'rd_wave4s'); seq([['gefen', 'rd_u1'], ['gefen', 'rd_u2'], ['hadar', 'rd_u3']]); objective(); }
    if (z > WZ.tun0 + 40 && once('tun2')) seq([['gefen', 'rd_u4'], ['yoav', 'rd_u5']]);
    if (sc.gate && z > WZ.end && once('end')) { setPhase('outro'); seq([['gefen', 'rd_u8', 0.8], ['sunnyR', 'rd_u9'], ['gefen', 'rd_u10'], ['sunnyR', 'rd_u11']]); sc.endT = HRide.T.fast ? 2 : 9; objective(); music(1); hudToast(tx('rd_done_wash')); }
    if (sc.endT !== undefined && sc.endT > 0) { sc.endT -= dt; if (sc.endT <= 0) finish(true); }
    // a pace for the AI driver: hurry when the field is empty, steady through the fights, flat out over the ramps
    let pace = 25; if (S.phase === 'tech' && S.techE && S.techE.alive) pace = 22; if (S.phase === 'tunnel') pace = 21; if (z > WZ.end - 30) pace = 14; if (z > WZ.end + 25) pace = 6;
    for (const r of S.rampDefs) { const ds = r.s - sAt; if (ds > -4 && ds < 60) pace = Math.max(pace, 24); }
    if (foesAlive() === 0 && S.phase !== 'tunnel' && S.phase !== 'outro') pace = 28; S.pace = pace;
    // the checkpoints every 350 m (the reset point after a wreck)
    const ci = Math.floor(sAt / 350); if (ci > S.cpI && !S.dead) { S.cpI = ci; S.resetAt = { s: ci * 350 }; S.stats.gates++; emit('gate', { id: 'cp' + ci, i: ci, s: ci * 350, z: S.car.z, state: 'pass' }); if (ci > 0) hudToast(tx('rd_cp')); }
    // Yoav takes a shot from the cab now and then
    sc.yoavT -= dt; if (sc.yoavT <= 0) { sc.yoavT = rs(7, 12) / (HRide.T.fast ? 2 : 1); const call = sc.yoavCall; sc.yoavCall = false; let best = null, bd = 55; for (const e of S.foes) { if (!e.alive) continue; const d = hyp(e.car.x - c.x, e.car.z - c.z); if (d < bd) { bd = d; best = e; } }
      if (best) { sfx('gunRifle', { x: c.x, y: c.y + 1.4, z: c.z, vol: 0.9 }); if (S.fx) S.fx.tracer(c.x, c.y + 1.5, c.z, best.car.x, best.car.y + 1.1, best.car.z, { color: '#fff0c0', speed: 500 });
        if (rnd() < (call ? 0.9 : 0.55)) { foeDamage(best, best.kind === 'bike' ? 99 : 6, 'ai', best.car.x, best.car.y + 1, best.car.z, best.kind === 'bike' ? 'rider' : 'body'); S.stats.yoav++; if (S.time - S.killSayT > 2) S.sayQ.push(['yoav', 'rd_yv', 0.1, true]); } } }
    stopTick(dt);
  }
  // parked with the wheel: the pursuers keep their slots by the truck (their target is in its frame, so they hold station or turn back);
  // after 8 s without 25 m of new ground Yoav calls it out, the HUD says drive, and a fresh run comes up from 85 m behind (again every 16 s)
  function stopTick(dt) {
    const sc = S.script, ph = S.phase, live = ph === 'ramp' || ph === 'bikes' || ph === 'cars' || ph === 'tech' || ph === 'tunnel';
    if (S.seat !== 'driver' || HRide.T.bot || S.o.autoDrive || S.frozen || S.dead || S.finished || sc.gate || !live || sc.markS === undefined) { sc.markS = S.pathS; sc.stopT = 0; return; }
    if (S.pathS > sc.markS + 25) { sc.markS = S.pathS; sc.stopT = 0; return; } if (S.pathS < sc.markS) sc.markS = S.pathS;
    sc.stopT += dt; if (sc.stopT < 8 / fast()) return; sc.stopT = -8 / fast(); const n = sc.stopN = (sc.stopN || 0) + 1, yo = crewId('driver', 'ido') === 'yoav' ? 'hadar' : 'yoav';
    S.sayQ.unshift([yo, n === 1 ? 'rd_stop1' : 'rd_stop2', 0.1, false]); hudWarn('rd_go', 3); S.stats.parked = n; // next in line, ahead of the chatter
    const cap = S.q === 'low' ? 3 : S.q === 'med' ? 4 : 5, car = ['sedan', 'lowrider', 'suv'].find(k => S.pool.veh.some(p => !p.used && p.kind === k)), kinds = n === 1 ? ['bike', 'bike'] : ['bike', car || 'bike', 'bike'];
    let k = 0; for (const kind of kinds) { if (foesAlive() >= cap) break; const e = spawnFoe(kind, { s: S.pathS - 85 - k * 12, d: (k % 2 ? -1 : 1) * 5, tag: 'stop', side: k % 2 ? 1 : -1, v: 26 }); if (e) { S.tagsLive.stop = true; k++; } }
    emit('parked', { n, spawned: k, s: S.pathS });
  }
  // the cruise's beats by distance along the route ('@sun' / '@drv' = whoever is Sunny / at the wheel)
  const BEATS = [
    { id: 'juice', s: 'juice', lines: [['dolev', 'rd_j1'], ['vendor', 'rd_j2'], ['dolev', 'rd_j3'], ['vendor', 'rd_j4'], ['nehorai', 'rd_j5']] },
    { id: 'b1', s: 420, lines: [['dolev', 'rd_b1'], ['nehorai', 'rd_b2'], ['hadar', 'rd_b3']] }, { id: 'd2', s: 560, lines: [['dj', 'rd_d2']] },
    { id: 'b4', s: 650, lines: [['yoav', 'rd_b4'], ['@sun', 'rd_b5'], ['yoav', 'rd_b6'], ['hadar', 'rd_b7']] },
    { id: 'b8', s: 1000, lines: [['gefen', 'rd_b8'], ['@sun', 'rd_b9'], ['gefen', 'rd_b10'], ['@sun', 'rd_b11']] }, { id: 'd3', s: 1120, lines: [['dj', 'rd_d3']] },
    { id: 'b12', s: 1180, lines: [['dolev', 'rd_b12'], ['nehorai', 'rd_b13'], ['dolev', 'rd_b14']] },
    { id: 'shoot1', s: 'shoot1', lines: [['@sun', 'rd_f1'], ['dolev', 'rd_f2'], ['hadar', 'rd_f3']] }, { id: 'shoot2', s: 'shoot2', lines: [['pa', 'rd_f4']] },
    { id: 'd4', s: 1300, lines: [['dj', 'rd_d4']] }, { id: 'b15', s: 1420, lines: [['hadar', 'rd_b15'], ['gefen', 'rd_b16'], ['yoav', 'rd_b17'], ['nehorai', 'rd_b18']] },
    { id: 'd5', s: 1500, lines: [['dj', 'rd_d5']] }, { id: 'b19', s: 1560, lines: [['dolev', 'rd_b19'], ['hadar', 'rd_b20'], ['@sun', 'rd_b21'], ['hadar', 'rd_b22']] },
  ];
  function cruiseScript(dt) {
    const sc = S.script, s = S.pathS, c = S.car, sun = '@sun', drv = '@drv';
    if (S.o.script === false) { if (once('start')) setPhase('drive'); return; }   // (chapter 5) opts.script: false = the caller runs the talk, the goal and the end of the drive
    if (once('start')) { setPhase('drive'); seq([['dj', 'rd_d1', 1.0], [sun, 'rd_c1', 0.3], [drv, 'rd_c2'], [sun, 'rd_c3'], ['gefen', 'rd_c4'], [sun, 'rd_c5'], ['dj', 'rd_d6', 1.5]]); objective(); }
    for (const b of BEATS) { const s0 = b.s === 'juice' ? (S.juice ? S.juice.s : 1e9) : b.s === 'shoot1' ? (S.shoot ? S.shoot.s0 - 150 : 1e9) : b.s === 'shoot2' ? (S.shoot ? S.shoot.s0 - 45 : 1e9) : b.s; if (s > s0 && once(b.id)) seq(b.lines); }
    if (S.bus && S.bus.on) { const B = S.bus, d = hyp(B.car.x - c.x, B.car.z - c.z); if (d < 70 && once('bus')) seq([[sun, 'rd_t1'], ['dolev', 'rd_t2'], ['hadar', 'rd_t3'], [drv, 'rd_t4'], [sun, 'rd_t5']]); if (B.passed && once('bus2')) S.sayQ.push(['tourist', 'rd_t6', 0, true, tx('rd_tourist')]); }
    // manners: speed, reds, the wrong side, the sidewalk, off the route
    const kmh = Math.abs(c.vf) * 3.6; if (kmh > 74) { sc.fastT += dt; if (sc.fastT > 2 && S.time - sc.speedSayT > 25) { sc.speedSayT = S.time; S.stats.speeding++; if (once('s2')) seq([[sun, 'rd_s1'], [drv, 'rd_s2']]); else S.sayQ.push([sun, 'rd_s1', 0, true]); } } else sc.fastT = 0;
    S.cline.near(c.x, c.z, _np, 30); const dRoute = _np.dist, side = _np.d; // + = left of the route's direction
    if (dRoute < 30 && Math.abs(c.vf) > 4) { const fwd = Math.cos(c.h - (S.cline.at(_np.s, _ap2).h)) > 0; if (fwd && side > 1.6 && _np.s > 40 && _np.s < S.cline.len - 40) { sc.wrongT += dt; if (sc.wrongT > 1.6 && S.time - sc.wrongSayT > 14) { sc.wrongSayT = S.time; S.stats.wrongSide++; S.sayQ.push([sun, 'rd_ws', 0, true]); hudWarn('rd_wrong', 1.4); } } else sc.wrongT = 0;
      if (Math.abs(side) > ART + 0.8 && _np.s > 50 && _np.s < S.cline.len - 50 && S.time - sc.swSayT > 12) { sc.swSayT = S.time; S.stats.sidewalk++; S.sayQ.push([sun, 'rd_sw', 0, true]); } }
    if (dRoute > 38) { sc.offT += dt; if (sc.offT > 1 && S.time - sc.offToastT > 6) { sc.offToastT = S.time; hudWarn('rd_off', 2); } if (sc.offT > 18 && once('of' + Math.floor(sc.offT / 18))) S.sayQ.push([sun, 'rd_of', 0, true]);
      if (sc.offT > (S.o.offLimit || 45) / (HRide.T.fast ? 3 : 1)) { sc.offT = 0; S.stats.timeouts++; emit('timeout', { why: 'off', s: _np.s }); hudWarn('rd_lost', 2.5); S.retries++; HRide.reset({ s: _np.s }); } } else sc.offT = Math.max(0, sc.offT - dt * 2);
    // reds: crossing a signal's stop line on red at speed
    for (const q of S.tr.ints) { const dx = c.x - q.x, dz = c.z - q.z; if (Math.abs(dx) > 26 || Math.abs(dz) > 26) { q.inside = 0; continue; } const ax = Math.abs(Math.cos(c.h)) > Math.abs(Math.sin(c.h)) ? 'z' : 'x', hw = ax === 'z' ? q.hz : q.hx, a = ax === 'z' ? dz * Math.sign(Math.cos(c.h)) : dx * Math.sign(Math.sin(c.h));
      if (a > -hw && a < 0 && !q.inside) { q.inside = 1; if (q.st[ax] === 'red' && Math.abs(c.vf) > 4) { S.stats.reds++; emit('red', { x: q.x, z: q.z }); if (once('red1')) seq([[sun, 'rd_r1'], [drv, 'rd_r2'], [sun, 'rd_r3']]); else S.sayQ.push([sun, 'rd_rr', 0, true]); hudWarn('rd_red', 1.6); } } if (a > 2) q.inside = 0; }
    // the film shoot: driving into it, or honking at it
    if (S.shoot && !S.shoot.cut) { const sh = S.shoot; if (S.lastHitKind === 'shoot' || (S.hornT > 0 && s > sh.s0 - 30 && s < sh.s1)) { sh.cut = true; S.stats.cut = 1; seq([['setdir', 'rd_f5'], [sun, 'rd_f6'], ['nehorai', 'rd_f7']]); } else if (s > sh.s1 + 20 && once('shoot3')) seq([['nehorai', 'rd_f7', 0.5]]); }
    // the garage: pull up in front of it
    const dg = hyp(S.goal.x - c.x, S.goal.z - c.z); if (!sc.arrived && dg < 10 && Math.abs(c.vf) < 2.5) { sc.arrived = true; setPhase('arrive'); emit('arrive', { x: c.x, z: c.z, time: S.time }); hudToast(tx('rd_arrive')); seq([[sun, 'rd_a1', 0.4], ['yoav', 'rd_a2'], [sun, 'rd_a3'], ['gefen', 'rd_a4']]); sc.endT = HRide.T.fast ? 2 : 10; objective(); }
    if (sc.endT !== undefined && sc.endT > 0) { sc.endT -= dt; if (sc.endT <= 0) finish(true); }
  }
  function setPhase(p) { if (HRide.phase === p) return; HRide.phase = p; S.phase = p; emit('phase', { phase: p }); }
  function banner(k1, k2) { if (S.o.banners === false) return; try { if (window.HHud && HHud.banner) { HHud.banner(tx(k1), tx(k2)); return; } } catch (e) {} hudToast(tx(k1)); }
  function music(n) { try { if (window.HAudio && HAudio.musicIntensity) HAudio.musicIntensity(n); } catch (e) {} }
  function objective() {
    if (S.o.objective === false) return; const H = window.HHud; if (!H || !H.setObjective) return; let title, lines;
    if (S.mode === 'wash') { const ph = S.phase, tAlive = S.techE && S.techE.alive; title = tx('rd_o_wash');
      lines = [{ t: tx('rd_o_wash1'), done: ph === 'tunnel' || ph === 'outro', cur: ph !== 'tunnel' && ph !== 'outro' }];
      if (S.techE) lines.push({ t: tx('rd_o_tech'), done: !tAlive, cur: !!tAlive });
      lines.push({ t: tx('rd_o_wash2'), done: ph === 'outro', cur: ph === 'tunnel' }); lines.push({ t: tx('rd_o_gate'), done: !!S.script.gate, cur: ph === 'tunnel' }); }
    else { const arr = !!S.script.arrived; title = tx('rd_o_cruise'); lines = [{ t: tx('rd_o_cruise1'), done: arr, cur: !arr }, { t: tx('rd_o_cruise2'), done: arr, cur: false }, { t: tx('rd_o_cruise3'), done: arr, cur: arr }]; }
    try { H.setObjective(title, lines); } catch (e) {}
  }
  // the end of a ride: the result goes to onDone once; the session stays open until the story closes it
  function finish(ok) {
    if (S.finished) return; S.finished = true; setPhase('done'); const res = { ok: !!ok, time: S.time, retries: S.retries, phase: 'done', stats: HRide.stats(), mode: S.mode, hp: S.hp };
    HRide._last = res; emit('done', res); if (S.o.onDone) { try { S.o.onDone(res); } catch (e) { console.error('HRide onDone', e); } }
  }

  /* ================================================================ cameras: chase (lags, swings with the slide, widens with speed), hood, the gunner's
     over-the-shoulder view on the mounted gun (the aim is in world space), a cinematic override (HRide.cam), the contact-sheet shots */
  function camTick(dt, cam) {
    const C = S.cam, c = S.car, I = S.inp, gunner = S.seat === 'gunner' && !!c.rig.gun;
    C.trauma = Math.max(0, C.trauma - dt * 1.5); C.kick = Math.max(0, (C.kick || 0) - dt * 9);
    let fov = 60, px, py, pz, lx, ly, lz, near = 1;
    if (S.shot) { const s = S.shot; if (s.rel) { const R = s.rel, fx = Math.sin(c.h), fz = Math.cos(c.h); px = c.x + fx * R[0] + fz * R[2]; py = c.y + R[1]; pz = c.z + fz * R[0] - fx * R[2]; lx = c.x; ly = c.y + 1.1; lz = c.z; }
      else { px = s.pos[0]; py = s.pos[1]; pz = s.pos[2]; lx = s.look.x; ly = s.look.y; lz = s.look.z; } fov = s.fov; C.vis = 'shot'; }
    else if (C.cine) { const q = C.cine, fx = Math.sin(c.h), fz = Math.cos(c.h); if (q.follow) { const P = q.pos, L = q.look; px = c.x + fx * P[2] + fz * P[0]; py = c.y + P[1]; pz = c.z + fz * P[2] - fx * P[0]; lx = c.x + fx * L[2] + fz * L[0]; ly = c.y + L[1]; lz = c.z + fz * L[2] - fx * L[0]; }
      else { px = q.pos[0]; py = q.pos[1]; pz = q.pos[2]; lx = q.look[0]; ly = q.look[1]; lz = q.look[2]; } fov = q.fov || 50; C.vis = 'cine'; }
    else if (gunner) {
      // the aim: mouse / drag in world yaw + pitch, a soft pull toward a pursuer near the cross (more of it on a phone)
      C.aimYaw = wrap(C.aimYaw + I.lookX); C.aimPitch = clamp(C.aimPitch + I.lookY, -0.5, 0.42); if (I.fire) assist(dt);
      const gy = c.rig.gun.yaw; gy.updateWorldMatrix(true, false); const e = gy.matrixWorld.elements, ax = Math.sin(C.aimYaw) * Math.cos(C.aimPitch), ay = Math.sin(C.aimPitch), az = Math.cos(C.aimYaw) * Math.cos(C.aimPitch), rx = -Math.cos(C.aimYaw), rz = Math.sin(C.aimYaw);
      const back = I.zoom ? 1.6 : 3.4; px = e[12] - ax * back + rx * 0.55; py = e[13] + 1.25 - ay * back * 0.5; pz = e[14] - az * back + rz * 0.55; lx = px + ax * 50; ly = py + ay * 50; lz = pz + az * 50;
      fov = I.zoom ? 30 : 64; near = 0.4; C.vis = 'gunner'; C.close = true; C.zoom = I.zoom;
    } else if (C.mode === 'hood') { // on the bonnet, ahead of the cab
      const b = c.rig.body || c.rig.group; b.updateWorldMatrix(true, false); const e = b.matrixWorld.elements, sp = (c.rig.seats && c.rig.seats.driver) || [0.42, 0.7, 0];
      const hx = 0, hy = c.H * 0.66 + 0.22, hz = c.L / 2 - 1.05; void sp; px = e[0] * hx + e[4] * hy + e[8] * hz + e[12]; py = e[1] * hx + e[5] * hy + e[9] * hz + e[13]; pz = e[2] * hx + e[6] * hy + e[10] * hz + e[14];
      C.yawOff = damp(C.yawOff + I.lookX, 0, Math.abs(I.lookX) > 1e-4 ? 0 : 2.5, dt); const yw = c.h + clamp(C.yawOff, -2, 2); lx = px + Math.sin(yw) * 30; ly = py - 1.2 + clamp(C.pitchOff += I.lookY, -0.4, 0.4) * 20; lz = pz + Math.cos(yw) * 30; C.pitchOff = damp(C.pitchOff, 0, 2, dt);
      fov = 72 + clamp(Math.abs(c.vf) * 0.25, 0, 10); near = 0.25; C.vis = 'hood'; }
    else { // chase
      const sp = hyp(c.vx, c.vz), vh = sp > 3 ? Math.atan2(c.vx, c.vz) : c.h, slide = c.vf > 2 ? wrap(vh - c.h) : 0, base = c.h + clamp(slide * 0.45, -0.5, 0.5) + (c.vf < -1.5 ? PI : 0) * 0;
      if (Math.abs(I.lookX) > 1e-4 || Math.abs(I.lookY) > 1e-4) C.lookT = 1.4; C.lookT -= dt; C.yawOff = wrap(C.yawOff + I.lookX); C.pitchOff = clamp(C.pitchOff + I.lookY, -0.35, 0.5);
      if (C.lookT <= 0) { C.yawOff = damp(C.yawOff, 0, 2.2, dt); C.pitchOff = damp(C.pitchOff, 0, 2.2, dt); }
      C.yaw = C.snap ? base : C.yaw + wrap(base - C.yaw) * (1 - Math.exp(-dt * (c.air ? 1.5 : 4.2)));
      const far = C.mode === 'far', big = S.vkind === 'pickup' ? 1.08 : 1, dist = (far ? 12 : 6.9) * big + clamp(sp * 0.03, 0, 1.2), ht = (far ? 4.4 : 2.7) * big, yw = C.yaw + C.yawOff, pit = 0.16 + C.pitchOff;
      const tx = c.x, ty = c.y + 1.45, tz = c.z; px = tx - Math.sin(yw) * dist * Math.cos(pit); pz = tz - Math.cos(yw) * dist * Math.cos(pit); py = ty + ht * 0.55 + Math.sin(pit) * dist;
      // keep it out of the ground (the wash banks) and under the culvert roof
      const g = gY(px, pz); if (py < g + 1.2) py = g + 1.2; if (S.tunnel && pz > S.tunnel.z0 - 1 && pz < S.tunnel.z1 + 1 && py > -4.2) py = -4.2;
      lx = tx + Math.sin(yw) * 6; ly = ty + 0.4 - C.pitchOff * 3; lz = tz + Math.cos(yw) * 6;
      fov = 57 + clamp(sp * 0.26, 0, 10); C.vis = 'chase'; C.close = false; }
    // smooth the position (the chase), shake, apply
    if (C.vis === 'chase') { if (C.snap || !C.init) { C.px = px; C.py = py; C.pz = pz; C.init = true; } else { const k = 1 - Math.exp(-dt * 12); C.px += (px - C.px) * k; C.py += (py - C.py) * k; C.pz += (pz - C.pz) * k; } px = C.px; py = C.py; pz = C.pz; }
    else if (S.shot || C.cine) { const ease = (S.shot ? S.shot.ease : C.cine.ease) || 0; if (ease > 0 && C.init && !C.shotSnap) { const k = 1 - Math.exp(-dt / ease); C.px += (px - C.px) * k; C.py += (py - C.py) * k; C.pz += (pz - C.pz) * k; px = C.px; py = C.py; pz = C.pz; } else { C.px = px; C.py = py; C.pz = pz; C.shotSnap = false; C.init = true; } }
    else { C.px = px; C.py = py; C.pz = pz; C.init = true; }
    C.snap = false; const tr = C.trauma * C.trauma * (S.o.shake === false ? 0 : 1) + C.kick * 0.04, t = S.time;
    if (tr > 0.001) { px += Math.sin(t * 37.1) * tr * 0.22; py += Math.sin(t * 41.7 + 1) * tr * 0.18; pz += Math.sin(t * 33.3 + 2) * tr * 0.22; }
    cam.position.set(px, py, pz); cam.up.set(0, 1, 0); cam.lookAt(lx, ly, lz); if (tr > 0.001) cam.rotateZ(Math.sin(t * 29.3) * tr * 0.02);
    C.fov = C.fov === undefined ? fov : damp(C.fov, fov, 6, dt); if (Math.abs(cam.fov - C.fov) > 0.01 || cam.near !== near || cam.far !== (S.world.view ? S.world.view.far : 16000)) { cam.fov = C.fov; cam.near = near; cam.far = S.world.view ? S.world.view.far : 16000; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld(true);
  }
  // the gunner's aim point: what the centre of the view is on (a pursuer, the map); the gun turns to it
  function aimPoint() { const cam = S.H.camera, e = cam.matrixWorld.elements, ox = e[12], oy = e[13], oz = e[14], dx = -e[8], dy = -e[9], dz = -e[10];
    let t = 300; const w = S.world.ray ? S.world.ray({ x: ox, y: oy, z: oz }, { x: dx, y: dy, z: dz }, 300) : null; if (w) t = w.t; const f = rayFoes(ox, oy, oz, dx, dy, dz, t); if (f) t = f.t;
    S.aim.x = ox + dx * t; S.aim.y = oy + dy * t; S.aim.z = oz + dz * t; S.aim.e = f ? f.e : null; t = Math.max(t, 6); }
  function assist(dt) { const C = S.cam, c = S.car, k = (S.touch ? 2.6 : 1.0) * dt; let best = null, ba = S.touch ? 0.09 : 0.05;
    for (const e of S.foes) { if (!e.alive) continue; const dx = e.car.x - c.x, dz = e.car.z - c.z, d = hyp(dx, dz); if (d > 110) continue; const a = Math.abs(wrap(Math.atan2(dx, dz) - C.aimYaw)); if (a < ba) { ba = a; best = e; } }
    if (best) { const dx = best.car.x - c.x, dz = best.car.z - c.z; C.aimYaw = wrap(C.aimYaw + wrap(Math.atan2(dx, dz) - C.aimYaw) * Math.min(1, k)); } }

  /* ================================================================ the HUD (rd-): speed, hull, seat, heat, the minimap disc, markers, toasts, hurt arcs, touch buttons */
  const CSS = `
  #rd-ui { position:absolute; inset:0; z-index:5; pointer-events:none; font-family:var(--body, Rubik, sans-serif); color:#fff; overflow:hidden; user-select:none; -webkit-user-select:none; direction:ltr; }
  #rd-ui * { box-sizing:border-box; }
  #hhud.rd-on .hh-bl, #hhud.rd-on .hh-tr, #hhud.rd-on .hh-speed { display:none !important; }
  .rd-top { position:absolute; top:14px; left:640px; transform:translateX(-50%) scale(var(--u, 1)); transform-origin:top center; display:flex; gap:12px; align-items:center; font:700 14px/1 var(--body,sans-serif); letter-spacing:.5px; text-shadow:0 1px 3px #000; }
  .rd-top .hb { width:150px; height:9px; background:rgba(0,0,0,.5); border:1px solid rgba(255,255,255,.35); border-radius:5px; overflow:hidden; } .rd-top .hb i { display:block; height:100%; width:100%; background:linear-gradient(90deg,#ffd23f,#8dff6a); }
  .rd-top .hb.low i { background:linear-gradient(90deg,#ff4a3a,#ffb020); } .rd-top .chip { padding:4px 10px; border-radius:6px; background:rgba(0,0,0,.42); border:1px solid rgba(255,255,255,.3); }
  .rd-top .foes { color:#ff8a6a; display:none; } .rd-top .foes.on { display:block; }
  .rd-spd { position:absolute; right:28px; bottom:20px; text-align:right; text-shadow:0 2px 4px #000; transform:scale(var(--u, 1)); transform-origin:bottom right; }
  .rd-spd b { display:block; font:400 64px/0.9 'Bebas Neue','Secular One',sans-serif; letter-spacing:1px; } .rd-spd small { font:700 13px/1 var(--body,sans-serif); letter-spacing:1.5px; opacity:.85; }
  .rd-spd .lim { display:inline-block; margin-inline-end:10px; padding:2px 7px; border:2px solid #fff; border-radius:5px; background:rgba(255,255,255,.12); font:700 12px/1.2 var(--body,sans-serif); } .rd-spd .lim.over { border-color:#ff5a4a; color:#ff8a7a; }
  .rd-heat { position:absolute; right:28px; bottom:112px; width:170px; text-align:right; font:700 12px/1 var(--body,sans-serif); letter-spacing:1px; display:none; text-shadow:0 1px 2px #000; transform:scale(var(--u, 1)); transform-origin:bottom right; } .rd-heat.on { display:block; }
  .rd-heat .bar { height:8px; margin-top:5px; background:rgba(0,0,0,.5); border:1px solid rgba(255,255,255,.3); border-radius:4px; overflow:hidden; } .rd-heat .bar i { display:block; height:100%; width:0; background:linear-gradient(90deg,#ffd23f,#ff4a3a); } .rd-heat.over { color:#ff5a4a; }
  .rd-map { position:absolute; left:18px; bottom:18px; width:180px; height:180px; border-radius:50%; overflow:hidden; background:rgba(8,10,12,.55); box-shadow:0 0 0 2px rgba(255,255,255,.35), 0 2px 10px rgba(0,0,0,.6); transform:scale(var(--u, 1)); transform-origin:bottom left; } .rd-map canvas { width:100%; height:100%; display:block; }
  .rd-ret { position:absolute; left:640px; top:360px; width:0; height:0; display:none; --c:#fff; } .rd-ret.on { display:block; } .rd-ret.foe { --c:#ff5a4a; } .rd-ret.hot { --c:#ffb020; }
  .rd-ret i { position:absolute; left:-16px; top:-16px; width:32px; height:32px; border:2px solid var(--c); border-radius:50%; box-shadow:0 0 3px #000; } .rd-ret b { position:absolute; left:-2px; top:-2px; width:4px; height:4px; border-radius:50%; background:var(--c); }
  .rd-ret s { position:absolute; background:var(--c); box-shadow:0 0 2px #000; } .rd-ret s.a { left:-30px; top:-1px; width:10px; height:2px; } .rd-ret s.b { left:20px; top:-1px; width:10px; height:2px; } .rd-ret s.c { left:-1px; top:20px; width:2px; height:10px; }
  .rd-hm { position:absolute; left:640px; top:360px; width:0; height:0; opacity:0; } .rd-hm i { position:absolute; width:12px; height:2.5px; background:#fff; left:-6px; top:-1px; box-shadow:0 0 3px #000; }
  .rd-hm i:nth-child(1){transform:rotate(45deg) translate(20px,0)} .rd-hm i:nth-child(2){transform:rotate(135deg) translate(20px,0)} .rd-hm i:nth-child(3){transform:rotate(225deg) translate(20px,0)} .rd-hm i:nth-child(4){transform:rotate(315deg) translate(20px,0)} .rd-hm.kill i { background:#ff4a3a; }
  .rd-mk { position:absolute; left:0; top:0; display:none; --ac:#ff5a4a; } .rd-mk .br { position:absolute; left:-14px; top:-14px; width:28px; height:28px; border:2px solid var(--ac); transform:rotate(45deg); filter:drop-shadow(0 0 1px #000); }
  .rd-mk b { position:absolute; left:-50px; width:100px; top:18px; text-align:center; font:700 calc(12px * var(--u, 1))/1 var(--body,sans-serif); color:var(--ac); text-shadow:0 1px 2px #000; white-space:nowrap; } .rd-mk .hp { position:absolute; left:-18px; top:-24px; width:36px; height:3px; background:rgba(0,0,0,.6); } .rd-mk .hp i { display:block; height:100%; background:var(--ac); }
  .rd-mk.goal { --ac:#ffd23a; } .rd-mk.goal .br { background:rgba(255,210,58,.25); } .rd-mk.edge .br { width:14px; height:14px; left:-7px; top:-7px; border-radius:50%; transform:none; background:var(--ac); } .rd-mk.edge .hp { display:none; }
  .rd-toast { position:absolute; left:640px; top:250px; transform:translateX(-50%) scale(var(--u, 1)); font:400 30px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:1.5px; text-shadow:0 2px 4px #000; opacity:0; transition:opacity .3s; white-space:nowrap; }
  .rd-warn { position:absolute; left:640px; top:206px; transform:translateX(-50%) scale(var(--u, 1)); font:400 34px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:2px; color:#ff4a3a; text-shadow:0 0 8px rgba(0,0,0,.9), 0 2px 2px #000; opacity:0; white-space:nowrap; }
  .rd-help { position:absolute; left:640px; top:calc(48px + 28px * var(--u, 1)); transform:translateX(-50%) scale(var(--u, 1)); transform-origin:top center; font:600 14px/1.3 var(--body,sans-serif); background:rgba(0,0,0,.42); padding:6px 14px; border-radius:8px; text-shadow:0 1px 2px #000; white-space:nowrap; transition:opacity .8s; }
  [dir="rtl"] .rd-help, [dir="rtl"] .rd-toast, [dir="rtl"] .rd-warn, [dir="rtl"] .rd-top { direction:rtl; }
  .rd-arc { position:absolute; left:640px; top:360px; width:0; height:0; opacity:0; } .rd-arc i { position:absolute; left:-70px; top:-140px; width:140px; height:40px; border-top:5px solid #ff3a2a; border-radius:50% 50% 0 0 / 100% 100% 0 0; filter:drop-shadow(0 0 4px #ff3a2a); }
  .rd-hurt { position:absolute; inset:0; opacity:0; background:radial-gradient(ellipse at center, transparent 55%, rgba(200,20,10,.55)); } .rd-fade { position:absolute; inset:0; background:#000; opacity:0; }
  .rd-sub { position:absolute; left:50%; bottom:44px; transform:translateX(-50%); max-width:900px; text-align:center; font:600 22px/1.3 var(--body,sans-serif); text-shadow:0 2px 3px #000; background:rgba(0,0,0,.42); padding:6px 16px; border-radius:8px; display:none; } .rd-sub.on { display:block; }
  .rd-tb { position:absolute; inset:0; display:none; } #rd-ui.touch .rd-tb { display:block; }
  .rd-b { position:absolute; pointer-events:auto; touch-action:none; border-radius:50%; border:2px solid rgba(255,255,255,.55); background:rgba(10,14,20,.42); color:#fff; font:800 15px/1 var(--body,sans-serif); padding:0; outline:none; -webkit-tap-highlight-color:transparent; text-shadow:0 1px 2px #000; }
  .rd-b.on { background:rgba(255,210,63,.45); border-color:#fff; } .rd-b.fire { background:rgba(190,30,20,.55); border-color:#ff9a8a; font-size:19px; } .rd-b.fire.on { background:rgba(255,70,50,.85); } .rd-b[hidden] { display:none; }
  #rd-ui.touch .rd-map { bottom:auto; top:12px; left:auto; right:84px; width:150px; height:150px; transform-origin:top right; } [dir="rtl"] #rd-ui.touch .rd-map { right:auto; left:84px; transform-origin:top left; }
  /* phone: the speed goes under the chips at the top centre (the bottom centre is the subtitles' band), on one line; the help sits above the subtitles */
  #rd-ui.touch .rd-spd { right:auto; left:50%; bottom:auto; top:calc(16px + 30px * var(--u, 1)); transform:translateX(-50%) scale(var(--u, 1)); transform-origin:top center; text-align:center; white-space:nowrap; }
  #rd-ui.touch .rd-spd b { display:inline-block; vertical-align:middle; font-size:38px; } #rd-ui.touch .rd-spd small { display:inline-block; vertical-align:middle; margin-inline-start:6px; } #rd-ui.touch .rd-spd .lim { vertical-align:middle; }
  #rd-ui.touch .rd-top { left:58%; gap:8px; } [dir="rtl"] #rd-ui.touch .rd-top { left:46%; } #rd-ui.touch .rd-top .hb { width:84px; } #rd-ui.touch .rd-top .chip { padding:3px 7px; } #rd-ui.touch .rd-top .hl { display:none; }
  #rd-ui.touch .rd-heat { right:84px; bottom:auto; top:calc(22px + 168px * var(--u, 1)); width:150px; transform-origin:top right; } [dir="rtl"] #rd-ui.touch .rd-heat { right:auto; left:84px; text-align:left; transform-origin:top left; }
  #stage.compact #rd-ui .rd-b:not(.fire):not(.hb) { left:calc(var(--cx) - 44px) !important; top:calc(var(--cy) - 44px) !important; width:88px !important; height:88px !important; font-size:19px; }   /* (g10) phones: every button is at least 44 screen px */
  #rd-ui.touch .rd-help { top:auto; bottom:162px; white-space:normal; max-width:calc(560px / var(--u, 1)); text-align:center; transform-origin:bottom center; }
  `;
  const HUD = { el: null, $: null, c: {}, marks: [], arcs: [], toastT: 0, warnT: 0, helpT: 0, mapT: 0, btn: {} };
  function injectCss() { if (document.getElementById('rd-css')) return; const s = document.createElement('style'); s.id = 'rd-css'; s.textContent = CSS; document.head.appendChild(s); }
  function hudOpen() {
    injectCss(); const H = S.H, el = document.createElement('div'); el.id = 'rd-ui'; HUD.el = el;
    const gun = !!(S.car.rig.gun), CC = gun ? { use: [1060, 440] } : {};   // (g10) phones: where a button's 48 px target sits when it would crowd the fire button
    const B = (n, label, x, y, r, extra) => `<button class="rd-b ${n}" data-b="${n}" tabindex="-1" type="button" style="left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px;--cx:${(CC[n] || [x])[0]}px;--cy:${(CC[n] || [x, y])[1]}px"${extra || ''}>${label}</button>`;
    el.innerHTML = `<div class="rd-marks"></div><div class="rd-ret"><i></i><b></b><s class="a"></s><s class="b"></s><s class="c"></s></div><div class="rd-hm"><i></i><i></i><i></i><i></i></div>
      <div class="rd-top"><span class="hl">${(S.o && S.o.hull) || tx(S.vkind === 'pickup' ? 'rd_hull_pickup' : 'rd_hull_van')}</span><div class="hb"><i></i></div><span class="chip seat"></span><span class="chip foes"></span></div>
      <div class="rd-spd"><span class="lim"></span><b>0</b><small>${tx('rd_kmh')}</small></div><div class="rd-heat"><span>${tx('rd_heat')}</span><div class="bar"><i></i></div></div>
      <div class="rd-map"><canvas width="180" height="180"></canvas></div>
      <div class="rd-warn"></div><div class="rd-toast"></div><div class="rd-help"></div><div class="rd-arc"><i></i></div><div class="rd-arc"><i></i></div><div class="rd-arc"><i></i></div><div class="rd-hurt"></div><div class="rd-sub"></div>
      <div class="rd-tb">${B('fire', tx('rd_t_fire'), 1150, 575, 64, gun ? '' : ' hidden')}${B('hb', tx('rd_t_hb'), 1150, 575, 58, gun ? ' hidden' : '')}${B('zoom', tx('rd_t_zoom'), 1010, 645, 40, gun ? '' : ' hidden')}
        ${B('seat', tx('rd_t_seat'), 1236, 440, 36, gun ? '' : ' hidden')}${B('cam', tx('rd_t_cam'), 1236, 300, 30)}${B('horn', tx('rd_t_horn'), 1010, 645, 40, gun ? ' hidden' : '')}${B('use', tx(S.mode === 'wash' ? 'rd_t_yoav' : 'rd_t_radio'), gun ? 1072 : 1236, gun ? 455 : 440, 34, '')}</div><div class="rd-fade"></div>`;
    (H.stage || document.body).appendChild(el);
    const q = s => el.querySelector(s), qa = s => Array.from(el.querySelectorAll(s));
    HUD.$ = { ret: q('.rd-ret'), hm: q('.rd-hm'), hb: q('.rd-top .hb'), hbI: q('.rd-top .hb i'), seat: q('.rd-top .seat'), foes: q('.rd-top .foes'), spd: q('.rd-spd b'), lim: q('.rd-spd .lim'), heat: q('.rd-heat'), heatI: q('.rd-heat .bar i'),
      map: q('.rd-map canvas'), warn: q('.rd-warn'), toast: q('.rd-toast'), help: q('.rd-help'), arcs: qa('.rd-arc'), hurt: q('.rd-hurt'), marks: q('.rd-marks'), sub: q('.rd-sub'), fade: q('.rd-fade') };
    HUD.c = {}; HUD.marks = []; HUD.arcs = HUD.$.arcs.map(e => ({ el: e, t: 0, a: 0 })); HUD.helpT = S.o.help === false ? 0 : 12; HUD.btn = {};
    const tb = S.tb; for (const b of qa('.rd-b')) { const n = b.dataset.b; HUD.btn[n] = b;
      const down = e => { if (!S) return; e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (er) {} b._pid = e.pointerId; b._x = e.clientX; b._y = e.clientY; Input.touchMode = true; b.classList.add('on');
        if (n === 'fire') tb.fire = true; else if (n === 'hb') tb.hb = true; else if (n === 'zoom') tb.zoomOn = !tb.zoomOn; else tb.p[n] = true; };
      const move = e => { if (!S || b._pid !== e.pointerId) return; if (n === 'fire') { const k = 1280 / ((S.H.stage && S.H.stage.getBoundingClientRect().width) || 1280); tb.dx += (e.clientX - b._x) * k; tb.dy += (e.clientY - b._y) * k; } b._x = e.clientX; b._y = e.clientY; };
      const up = e => { if (b._pid !== e.pointerId) return; b._pid = null; if (n !== 'zoom' || !tb.zoomOn) b.classList.remove('on'); if (!S) return; if (n === 'fire') tb.fire = false; else if (n === 'hb') tb.hb = false; };
      b.addEventListener('pointerdown', down); b.addEventListener('pointermove', move); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', e => e.preventDefault()); }
    const hh = document.getElementById('hhud'); if (hh) hh.classList.add('rd-on'); helpText();
  }
  function hudClose() { if (HUD.el) { HUD.el.remove(); HUD.el = null; } HUD.$ = null; const hh = document.getElementById('hhud'); if (hh) hh.classList.remove('rd-on'); }
  function helpText() { if (!HUD.$) return; const gun = !!S.car.rig.gun; HUD.$.help.textContent = tx(S.touch ? (S.seat === 'gunner' ? 'rd_help_touchG' : 'rd_help_touch') : S.seat === 'gunner' ? 'rd_help_gun' : gun ? 'rd_help_drive2' : 'rd_help_drive'); }
  function hudToast(text) { if (!HUD.$ || !S || S.o.hud === false) return; HUD.$.toast.textContent = text; HUD.$.toast.style.opacity = 1; HUD.toastT = 2.2; }
  function hudWarn(key, sec) { if (!HUD.$) return; HUD.$.warn.textContent = tx(key); HUD.warnT = sec || 1.5; }
  function hudSub(who, text) { if (!HUD.$) return; HUD.$.sub.textContent = text; HUD.$.sub.className = 'rd-sub on'; HUD.subT = 2 + text.length * 0.05; void who; }
  function hitFrom(x, z) { if (!S || !HUD.arcs.length) return; const a = wrap(Math.atan2(x - S.car.x, z - S.car.z) - (S.seat === 'gunner' ? S.cam.aimYaw : S.cam.yaw + S.cam.yawOff)); let b = HUD.arcs[0]; for (const r of HUD.arcs) if (r.t < b.t) b = r; b.t = 0.9; b.a = a; }
  function setT(k, el, v) { if (HUD.c[k] !== v) { HUD.c[k] = v; el.textContent = v; } }
  function setC(k, el, v) { if (HUD.c[k] !== v) { HUD.c[k] = v; el.className = v; } }
  function setS(k, el, p, v) { if (HUD.c[k] !== v) { HUD.c[k] = v; el.style[p] = v; } }
  const _pj = { x: 0, y: 0, on: false, edge: false };
  function project(x, y, z) { const c = S.H.camera, e = c.matrixWorldInverse.elements, p = c.projectionMatrix.elements, vx = e[0] * x + e[4] * y + e[8] * z + e[12], vy = e[1] * x + e[5] * y + e[9] * z + e[13], vz = e[2] * x + e[6] * y + e[10] * z + e[14];
    let nx, ny; const behind = vz > -0.1; if (behind) { const l = hyp(vx, vy) || 1; nx = vx / l * 2; ny = vy / l * 2; } else { nx = p[0] * vx / -vz; ny = p[5] * vy / -vz; }
    _pj.edge = behind || Math.abs(nx) > 0.95 || Math.abs(ny) > 0.92; _pj.on = !_pj.edge; if (_pj.edge) { const k = Math.max(Math.abs(nx) / 0.86, Math.abs(ny) / 0.7); nx /= k; ny /= k; } _pj.x = (nx * 0.5 + 0.5) * 1280; _pj.y = (1 - (ny * 0.5 + 0.5)) * 720; return _pj; }
  function mark(i) { let m = HUD.marks[i]; if (!m) { const d = document.createElement('div'); d.className = 'rd-mk'; d.innerHTML = '<div class="br"></div><div class="hp"><i></i></div><b></b>'; HUD.$.marks.appendChild(d); m = HUD.marks[i] = { el: d, hp: d.children[1].firstChild, b: d.lastChild, c: {} }; } return m; }
  function setMark(i, cls, x, y, txt, hp) { const m = mark(i), c = m.c; if (!c.on) { m.el.style.display = 'block'; c.on = true; } if (c.cls !== cls) { c.cls = cls; m.el.className = 'rd-mk ' + cls; } m.el.style.transform = 'translate(' + (x | 0) + 'px,' + (y | 0) + 'px)';
    if (c.t !== txt) { c.t = txt; m.b.textContent = txt; } const hw = hp === null ? '' : ((hp * 100) | 0) + '%'; if (c.hp !== hw) { c.hp = hw; m.hp.parentNode.style.display = hp === null ? 'none' : ''; m.hp.style.width = hw; } }
  function hudTick(dt) {
    const $ = HUD.$; if (!$) return; const C = HUD.c, H = S.H, c = S.car, show = S.o.hud !== false && !S.shot && (!S.cam.cine || S.cam.cine.hud) && !S.hideHud, touch = S.touch;
    if (C.show !== show) { C.show = show; HUD.el.style.visibility = show ? '' : 'hidden'; } if (!show) return;
    if (C.touch !== touch) { C.touch = touch; HUD.el.classList.toggle('touch', touch); helpText(); }
    const gunner = S.seat === 'gunner' && !!c.rig.gun, kmh = Math.round(Math.abs(c.vf) * 3.6);
    setT('spd', $.spd, String(kmh)); if (S.mode === 'cruise') { const lim = S.world.speedLimit ? S.world.speedLimit(c.x, c.z, c.y) : 65; setT('lim', $.lim, String(lim)); setC('limc', $.lim, 'lim' + (kmh > lim + 9 ? ' over' : '')); } else setC('limc', $.lim, 'lim off');
    if (S.mode !== 'cruise') setS('limd', $.lim, 'display', 'none');
    setS('hb', $.hbI, 'width', ((S.hp * 100) | 0) + '%'); setC('hbc', $.hb, 'hb' + (S.hp < 0.3 ? ' low' : ''));
    setT('seat', $.seat, tx(gunner ? 'rd_seat_gunner' : 'rd_seat_driver') + ' · ' + nameOf(gunner ? crewId('gunner', 'hadar') : crewId('driver', 'ido')));
    const nf = S.mode === 'wash' ? foesAlive() : 0; setC('foesc', $.foes, 'chip foes' + (nf ? ' on' : '')); if (nf) setT('foes', $.foes, tx('rd_foes') + ' ' + nf);
    const gs = S.gunS, heatOn = !!c.rig.gun && S.mode === 'wash'; setC('heatc', $.heat, 'rd-heat' + (heatOn ? ' on' : '') + (gs.over ? ' over' : '')); if (heatOn) setS('heat', $.heatI, 'width', ((gs.heat * 100) | 0) + '%');
    setC('retc', $.ret, 'rd-ret' + (gunner ? ' on' : '') + (S.aim.e ? ' foe' : '') + (gs.over ? ' hot' : ''));
    S.hud.hitM = Math.max(0, S.hud.hitM - dt); S.hud.killM = Math.max(0, S.hud.killM - dt); setS('hm', $.hm, 'opacity', gunner && (S.hud.killM > 0 || S.hud.hitM > 0) ? '1' : '0'); setC('hmc', $.hm, 'rd-hm' + (S.hud.killM > 0 ? ' kill' : ''));
    // toasts, warnings, help, subtitles of our own
    HUD.toastT -= dt; if (HUD.toastT <= 0) setS('to', $.toast, 'opacity', '0'); else setS('to', $.toast, 'opacity', '1');
    HUD.warnT -= dt; setS('wa', $.warn, 'opacity', HUD.warnT > 0 ? ((S.time * 3 | 0) % 2 ? '1' : '0.55') : '0');
    HUD.helpT -= dt; setS('he', $.help, 'opacity', HUD.helpT > 0 ? '1' : '0'); if (HUD.subT !== undefined) { HUD.subT -= dt; if (HUD.subT <= 0) { $.sub.className = 'rd-sub'; HUD.subT = undefined; } }
    // hurt
    S.hud.hurt = Math.max(0, S.hud.hurt - dt * 1.4); setS('hu', $.hurt, 'opacity', S.hud.hurt.toFixed(2));
    for (const a of HUD.arcs) { a.t = Math.max(0, a.t - dt); a.el.style.opacity = a.t.toFixed(2); if (a.t > 0) a.el.style.transform = 'rotate(' + (-a.a * 57.3).toFixed(0) + 'deg)'; }
    // markers: the technical (with its health), the goal (garage / tunnel)
    let i = 0; if (S.techE && S.techE.alive) { const e = S.techE, pj = project(e.car.x, e.car.y + 3.2, e.car.z); setMark(i++, 'foe' + (pj.on ? '' : ' edge'), pj.x, pj.y, tx('rd_m_tech'), clamp(e.hp / e.hp0, 0, 1)); }
    const gm = S.mode === 'cruise' ? S.goalMk : (S.phase === 'tunnel' ? S.tunMk : null);
    if (gm && !S.script.arrived && !S.noGoal) { const d = hyp(gm.x - c.x, gm.z - c.z); if (d < 600) { const pj = project(gm.x, gY(gm.x, gm.z) + 4, gm.z); setMark(i++, 'goal' + (pj.on ? '' : ' edge'), pj.x, pj.y, (S.goalLabel || tx(S.mode === 'cruise' ? 'rd_m_garage' : 'rd_m_tunnel')) + ' · ' + tx('rd_dist', { n: Math.round(d) }), null); } }
    for (; i < HUD.marks.length; i++) { const m = HUD.marks[i]; if (m.c.on) { m.c.on = false; m.el.style.display = 'none'; } }
    mapTick(dt);
  }
  // the minimap disc: the world's map, the route (yellow), pursuers, heading up
  function mapTick(dt) {
    HUD.mapT -= dt; if (HUD.mapT > 0) return; HUD.mapT = S.q === 'low' ? 0.12 : 0.05;
    const cv = HUD.$.map, g = cv.getContext('2d'), sz = 180, c = S.car, R = S.mode === 'wash' ? 260 : 320, k = sz / (2 * R), h = c.h, th = h + PI, ct = Math.cos(th), st = Math.sin(th);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, sz, sz); try { if (S.world.minimap) S.world.minimap(g, { x: c.x, z: c.z, r: R, heading: h, size: sz }); } catch (e) {}
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(8,10,12,.2)'; g.fillRect(0, 0, sz, sz);
    const P = S.mode === 'cruise' ? S.cline : S.path, s0 = S.pathS; g.strokeStyle = S.mode === 'cruise' ? '#ffd23a' : 'rgba(120,200,255,.8)'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); let first = true;
    for (let s = Math.max(0, s0 - 30); s < Math.min(P.len, s0 + R * 1.3); s += 8) { P.at(s, _ap2); const dx = _ap2.x - c.x, dz = _ap2.z - c.z, bx = sz / 2 + (dx * ct - dz * st) * k, by = sz / 2 + (dx * st + dz * ct) * k; if (first) { g.moveTo(bx, by); first = false; } else g.lineTo(bx, by); } if (!S.noGoal) g.stroke();
    const blip = (x, z, col, r) => { const dx = x - c.x, dz = z - c.z; let bx = (dx * ct - dz * st) * k, by = (dx * st + dz * ct) * k; const l = hyp(bx, by), mx = sz / 2 - 6; if (l > mx) { bx *= mx / l; by *= mx / l; } g.fillStyle = col; g.beginPath(); g.arc(sz / 2 + bx, sz / 2 + by, r, 0, TAU); g.fill(); };
    if (S.mode === 'wash') { for (const e of S.foes) if (e.alive) blip(e.car.x, e.car.z, e.kind === 'tech' ? '#ff2a1a' : '#ff7a5a', e.kind === 'tech' ? 5 : 3.5); blip(wX(WZ.tun0), WZ.tun0, '#ffd23a', 4); }
    else if (!S.noGoal) blip(S.goalMk.x, S.goalMk.z, '#ffd23a', 5);
    if (HRide.mapExtra) { try { HRide.mapExtra(g, { x: c.x, z: c.z, ct, st, k, sz, blip }); } catch (e) {} }   // (stage 7) a caller's own line and dot: the map screen's mark
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(sz / 2, sz / 2 - 8); g.lineTo(sz / 2 + 5.5, sz / 2 + 6); g.lineTo(sz / 2, sz / 2 + 3); g.lineTo(sz / 2 - 5.5, sz / 2 + 6); g.closePath(); g.fill();
  }
  const NAMES = { yoav: ['יואב', 'Yoav'], hadar: ['הדר', 'Hadar'], ido: ['עידו', 'Ido'], gefen: ['גפן', 'Gefen'], nehorai: ['נהוראי', 'Nehorai'], dolev: ['דולב', 'Dolev'], sunny: ['סאני', 'Sunny'], erez: ['ארז', 'Erez'] };
  function nameOf(id) { const n = NAMES[id]; if (!n) return id || ''; return EN() ? n[1] : n[0]; }

  /* ================================================================ sound: our engine and tyres, the radio / the score, the bed */
  function audioTick(dt) {
    const c = S.car, H = S.H; if (!haveAudio()) return;
    const rpm = clamp(Math.abs(c.vf) / c.spec.vmax * 0.8 + 0.2 + (c.ctl.thr > 0.1 && c.air ? 0.2 : 0), 0, 1);
    loopSet('eng', 'carEngine', { kind: S.vkind === 'pickup' ? 'pickup' : 'van', rate: S.dead ? 0.1 : rpm, load: S.dead ? 0 : c.ctl.thr, cabin: S.cam.vis === 'hood' ? 1 : 0, level: 1 });
    const sk = (!c.air && (c.slip > 0.1 || (c.ctl.hb > 0.1 && Math.abs(c.vf) > 4))) ? clamp(c.slip + (c.ctl.hb > 0.1 ? 0.35 : 0), 0, 1) : 0;
    if (sk > 0.05 || S.loops.tyre) loopSet('tyre', 'tyreScreech', { level: sk * (c.onWater ? 0.3 : 1), rate: clamp(Math.abs(c.vf) / 30, 0.2, 1), x: c.x, y: c.y, z: c.z });
    S.ambT -= dt; if (S.ambT <= 0 && !(S.world && S.world.ownAmb)) { S.ambT = 1; try { HAudio.ambience(S.mode === 'cruise' ? 0.85 : 0.6, S.mode === 'cruise' ? { la: 1 } : { la: 0.55, yard: 0.15 }); } catch (e) {} }
    void H;
  }

  /* ================================================================ the session: open / one frame / close */
  const CAPS = { high: 1, med: 1, low: 1 };
  function newStats() { return { time: 0, dist: 0, topSpeed: 0, shots: 0, hits: 0, kills: 0, killsBy: { player: 0, ai: 0, other: 0 }, bikes: 0, cars: 0, tech: 0, riders: 0, spawned: 0, damage: 0, rams: 0, wrecks: 0, gates: 0, trolleys: 0, yoav: 0,
    reds: 0, speeding: 0, bumps: 0, peds: 0, wrongSide: 0, sidewalk: 0, timeouts: 0, busPassed: 0, cut: 0, jumps: 0, air: 0, parked: 0 }; }
  HRide.open = function (H, o) {
    if (S) HRide.close(); o = o || {}; H = H || window.Heist; if (!H || !setTH(H)) return false; if (!window.HLAKit || !HLAKit.vehicle || !window.HLA) { console.error('HRide: needs HLAKit and HLA'); return false; }
    const world = o.world || HLA.world || null; if (!world || !world.scene) { console.error('HRide: no world (HLA.build first)'); return false; }
    const mode = o.mode === 'wash' ? 'wash' : 'cruise', vkind = o.vehicle === 'pickup' || o.vehicle === 'van' ? o.vehicle : (mode === 'wash' ? 'pickup' : 'van'), q = CAPS[o.quality] ? o.quality : CAPS[H.q] ? H.q : 'high';
    _sd = (o.seed | 0) || 1234567; const c0 = H.camera, scene = world.scene;
    S = { H, o, world, scene, mode, vkind, q, fx: null, grp: new TH.Group(), geos: [], ownRigs: [], cRigs: [], ownMeshes: [], scatters: [], ramps: [], obs: [], loops: {}, listeners: [], mb: 0, hadLock: false,
      inp: newInp(), tb: { fire: false, hb: false, zoomOn: false, dx: 0, dy: 0, p: { seat: false, cam: false, horn: false, use: false } }, kq: { c: false, v: false, h: false, e: false }, aimPrev: null, touch: !!Input.touchMode,
      crew: { driver: null, gunner: null, pax: [] }, borrowed: [], seat: 'driver', frozen: false, finished: false, hideHud: false, shot: null,
      time: 0, stats: newStats(), hp: 1, dead: false, deadT: 0, retries: 0, resetAt: null, cpI: 0, lowSaid: false, hitSayT: -9, killSayT: -9, ramSayT: -9, barkT: -9, sayQ: [], sayWait: 0, hornT: 0, lastHitKind: null, ambT: 0,
      cam: { mode: o.cam === 'far' || o.cam === 'hood' ? o.cam : 'chase', vis: 'chase', yaw: 0, yawOff: 0, pitchOff: 0, lookT: 0, aimYaw: 0, aimPitch: -0.05, trauma: 0, kick: 0, snap: true, init: false, close: false, cine: null, px: 0, py: 0, pz: 0, fov: undefined, zoom: false, shotSnap: false },
      gunS: gunState(), aim: { x: 0, y: 0, z: 0, e: null }, foes: [], fallen: [], carsAll: [], foeN: 0, tagsLive: {}, techE: null, pace: 24, limit: 15.5, pathS: 0, aiS: 0,
      hud: { hitM: 0, killM: 0, hurt: 0 }, script: { done: {}, hold: 0, yoavT: 6, fastT: 0, speedSayT: -99, wrongT: 0, wrongSayT: -99, swSayT: -99, offT: 0, offToastT: -99, arrived: false, gate: false },
      int: null, prevInt: H.interior || null, prevState: H.state, btn0: null, mod: null, cam0: { fov: c0.fov, near: c0.near, far: c0.far }, hidden: [], phase: 'open', crewId: null };
    S.crewId = crewId; S.grp.name = 'rd-ride'; scene.add(S.grp);
    S.fx = kit() && HLAKit.fx ? HLAKit.fx(scene) : null;
    // the map pieces of this ride
    if (mode === 'wash') S.path = washPath(); else cruiseRoute();
    // our vehicle
    let rig = o.rig && o.rig.group ? o.rig : null; S.ownRig = !rig; if (!rig) { rig = HLAKit.vehicle(vkind, { color: o.color || (vkind === 'van' ? '#c9b88e' : '#7a3b22'), seed: vkind === 'van' ? 3 : 8, lights: mode === 'cruise' }); try { rig.setDamage(vkind === 'van' ? 0.18 : 0.25); } catch (e) {} }
    else S.rigParent0 = rig.group.parent || null, S.rigXf0 = { p: rig.group.position.clone(), r: rig.group.rotation.clone() };
    if (rig.group.parent !== S.grp) { if (rig.group.parent) rig.group.parent.remove(rig.group); S.grp.add(rig.group); }
    const P = mode === 'wash' ? S.path : S.cline, a0 = P.at(o.at && o.at.s !== undefined ? o.at.s : 2);
    S.car = mkCar(rig, vkind, { x: mode === 'wash' ? a0.x : S.path.at(2).x, z: mode === 'wash' ? a0.z : S.path.at(2).z, h: a0.h, wash: mode === 'wash' }); S.car.y = gY(S.car.x, S.car.z); S.car.rig.bodyY0 = rig.body ? rig.body.position.y : 0;
    if (o.at && o.at.x !== undefined) { S.car.x = o.at.x; S.car.z = o.at.z; S.car.h = o.at.h || 0; S.car.y = gY(S.car.x, S.car.z); }
    const v0 = o.speed !== undefined ? o.speed : (mode === 'wash' ? 9 : 0); S.car.vx = Math.sin(S.car.h) * v0; S.car.vz = Math.cos(S.car.h) * v0; S.car.vf = v0;
    S.carsAll.push(S.car); S.resetAt = { s: 0 }; carPose(S.car, 0); S.cam.yaw = S.car.h; S.cam.aimYaw = S.car.h;
    if (S.car.rig.gun) { S.gunS.yaw = 0; S.gunS.pitch = 0; }
    try { if (mode === 'wash') { buildWash(); makePools(); } else buildCruise(); } catch (e) { console.error('HRide build', e); }
    // the interior seam
    S.int = { scene, update: frame, camera: (dt, c) => camera(dt, c), touchButtons: () => _noBtn, pointerLock: true, noSticks: () => false, exposure: 1, grade: 0.3, bloomTh: undefined };
    if (world.look && world.look.interior) { const li = world.look.interior; if (li.exposure !== undefined) S.int.exposure = li.exposure; if (li.grade !== undefined) S.int.grade = li.grade; if (li.bloomTh !== undefined) S.int.bloomTh = li.bloomTh; }
    H.interior = S.int; H.state = 'interior';
    S.btn0 = Input.BTN; Input.BTN = { dash: { x: -9999, y: -9999 }, special: { x: -9999, y: -9999 }, r: 38, hit: 0 };
    S.mod = { preUpdate() {} }; H.mods.unshift(S.mod);
    if (H.extraScenes && H.extraScenes.indexOf(scene) < 0) H.extraScenes.push(scene);
    bindInput(); hudOpen(); try { if (window.HHud && HHud.prompt) HHud.prompt('', ''); if (window.HHud && HHud.help) HHud.help(''); } catch (e) {} /* the ride has its own help line; an empty HHud help shows as a bare grey pill */
    HRide.active = true; HRide.phase = 'open'; HRide._last = null;
    setCrew(o.crew || {}); if (o.seat === 'gunner' && S.car.rig.gun) HRide.seat('gunner', true);
    try { if (window.HAudio && o.music !== false) { HAudio.music(mode === 'cruise' ? 'la_day' : 'la_chase'); music(mode === 'cruise' ? 1 : 1); } } catch (e) {}
    if (S.tr) trafficTick(0); camera(0, H.camera);
    try { if (world.look && world.look.sweep) world.look.sweep(); H.renderer.compile(scene, H.camera); } catch (e) {}
    return true;
  };
  const _noBtn = [];
  // (chapter 5) HRide.goal(x, z, label): move the goal and its minimap marker during a drive; goal(null): no goal, no yellow line (the open city)
  HRide.goal = function (x, z, label) { if (!S) return; if (x == null) { S.noGoal = true; return; } S.noGoal = false; S.goal = { x, z }; S.goalMk = { x, z }; if (label !== undefined) S.goalLabel = label || null; };
  // (chapter 8) HRide.reroute(route): a new way for the drive that is running - the yellow line and the autopilot follow it from here (the open map of Israel: a new destination, a wrong turn)
  HRide.reroute = function (route) {
    if (!S || S.mode !== 'cruise' || !route || route.length < 2) return false; const keep = S.o.route, st = S.start; S.o.route = route;
    try { cruiseRoute(); } catch (e) { console.error(e); S.o.route = keep; return false; }
    S.start = st; S.pathS = 0; if (S.cline) S.cline.hint = 0; if (S.path) S.path.hint = 0; if (S.script) { S.script.markS = undefined; S.script.arrived = false; } return true;
  };
  // E: in the van, the radio's knob (WASH FM -> KOYOTE 88.3 -> off -> ...); in the pickup, "Yoav, take him" (a called shot, 6 s between)
  const RADIO = ['la_day', 'la_fight', null];
  function useAction() {
    if (S.o.onUse) { try { S.o.onUse(); } catch (e) { console.error(e); } return; }   // (chapter 8) a drive with its own use for the key: another country, other stations
    if (S.mode === 'cruise') { S.radio = ((S.radio || 0) + 1) % RADIO.length; const tr = RADIO[S.radio]; try { if (window.HAudio && S.o.music !== false) { HAudio.music(tr, { fade: 0.6 }); if (tr) HAudio.musicIntensity(1); } } catch (e) {}
      sfx('click', { vol: 0.6 }); if (S.radio === 1) S.sayQ.push(['dj', 'rd_ra1', 0.3]); else if (S.radio === 2) S.sayQ.push([rnd() < 0.5 ? 'gefen' : 'hadar', 'rd_ra0', 0.4]); else S.sayQ.push(['@sun', 'rd_ra2', 0.4]);
      hudToast(tx(tr ? (S.radio ? 'rd_st1' : 'rd_st0') : 'rd_stoff')); emit('use', { what: 'radio', station: S.radio }); return; }
    if (S.useCD > 0) { hudToast(tx('rd_ywait')); return; } S.useCD = 6; S.script.yoavT = 0; S.script.yoavCall = true; S.sayQ.push([crewId('driver', 'ido') === 'yoav' ? 'hadar' : 'yoav', 'rd_ycall', 0, true]); emit('use', { what: 'yoav' });
  }
  function frame(dt) {
    if (!S) return; const H = S.H, I = S.inp, c = S.car; dt = Math.min(dt, 0.1); S.time += dt; S.stats.time = S.time;
    readInput();
    if (!S.frozen && !S.dead && !HRide.T.bot) {
      if (I.seat && c.rig.gun && S.mode === 'wash') HRide.seat(S.seat === 'gunner' ? 'driver' : 'gunner');
      if (I.cam) { if (S.seat === 'gunner') { S.tb.zoomOn = !S.tb.zoomOn; } else { S.cam.mode = S.cam.mode === 'chase' ? 'far' : S.cam.mode === 'far' ? 'hood' : 'chase'; S.cam.snap = true; hudToast(tx(S.cam.mode === 'chase' ? 'rd_cam_near' : S.cam.mode === 'far' ? 'rd_cam_far' : 'rd_cam_hood')); } }
      if (I.horn && S.mode === 'cruise') { sfx('horn', { vol: 0.9 }); S.hornT = 1.2; S.stats.horns = (S.stats.horns || 0) + 1; if (once('hk')) S.sayQ.push(['@sun', 'rd_hk', 0.3]); else if (S.time - (S.hkSayT || -9) > 20) { S.hkSayT = S.time; S.sayQ.push(['@sun', 'rd_hk', 0.2, true]); } }
    }
    if (I.use && !S.frozen && !S.dead) useAction();
    S.hornT = Math.max(0, S.hornT - dt); S.useCD = Math.max(0, (S.useCD || 0) - dt);
    // who drives
    if (S.dead || S.frozen || S.finished && S.mode === 'cruise' && S.script.arrived) { c.ctl.thr = 0; c.ctl.brk = S.dead ? 0.5 : 1; c.ctl.st = 0; c.ctl.hb = S.dead ? 1 : 0;
      // a frozen car that has stopped stays put: the brake pedal held at a standstill is reverse gear in carStep
      if (S.frozen && !S.dead && S.mode !== 'wash' && c.vf <= 0.6) { c.ctl.brk = 0; c.ctl.hb = 1; if (Math.hypot(c.vx, c.vz) < 2) { c.vx = 0; c.vz = 0; } }
      if (S.frozen && S.mode === 'wash' && !S.dead) aiDrive(dt); }
    else if (HRide.T.bot || S.seat === 'gunner' || S.o.autoDrive) aiDrive(dt);
    else playerDrive(dt);
    if (S.script.arrived) { c.ctl.thr = 0; c.ctl.brk = 1; }
    // our car
    const air0 = c.air; S.lastHitKind = null; const n = carStep(c, dt, true); carCollide(c, dt, n, onMyHit); if (air0 && !c.air) { if (c.airT > 0.6) { S.stats.jumps++; emit('jump', { air: c.airT }); } }
    if (c.air) S.stats.air += dt; const sp = hyp(c.vx, c.vz); S.stats.dist += sp * dt; S.stats.topSpeed = Math.max(S.stats.topSpeed, sp * 3.6);
    const P = S.mode === 'wash' ? S.path : S.cline; P.near(c.x, c.z, _np2, 30); S.pathS = _np2.s;
    if (S.mode === 'wash') {
      foesTick(dt); carsCollide(dt); trolTick(dt); junkTick(); scafTick(dt); gateTick(dt);
      // the gun: the player on it, or the AI gunner (the bot plays the gunner as the player)
      if (c.rig.gun) { if (S.seat === 'gunner' && !HRide.T.bot && !S.frozen) { aimPoint(); const off = gunTrack(S.gunS, S.aim.x, S.aim.y, S.aim.z, dt, 6.5); gunFire(S.gunS, dt, I.fire && off < 0.5, 'player'); }
        else if (!S.frozen) aiGunner(S.gunS, dt, HRide.T.bot ? 'player' : 'ai'); else gunFire(S.gunS, dt, false, 'ai'); }
      washScript(dt);
    } else {
      sigTick(dt, false); trafficTick(dt); busTick(dt); pedTick(dt); shootTick(dt); trafficNear(); carsCollide(dt); cruiseScript(dt);
      if (S.juice && S.juice.rig) { try { S.juice.rig.setPose(havePose('tray') ? 'tray' : 'point', S.time, 1); } catch (e) {} }
    }
    carPose(c, dt); sprayTick(dt, c); crewTick(dt); sayTick(dt); audioTick(dt);
    if (S.dead) { S.deadT += dt; if (S.fx && (S.deadT * 10 | 0) % 2 === 0) { try { c.rig.burn(S.fx, dt, 0.8); } catch (e) {} }
      const ar = S.o.autoReset === undefined ? 4 : S.o.autoReset; if (ar !== false && S.deadT > (ar === true ? 4 : ar) / (HRide.T.fast ? 3 : 1)) { S.retries++; HRide.reset({ s: S.resetAt.s, wreck: true }); } }
    if (S.timer && S.timer.t > 0) { S.timer.t -= dt; if (S.timer.t <= 0) { S.timer.t = 0; emit('timeout', { tag: S.timer.tag || null }); } }
    if (S && S.o.update) { try { S.o.update(dt); } catch (e) { console.error('HRide update', e); } }
  }
  const _np2 = {};
  function onMyHit(c, imp, x, y, z, nx, nz, ob) {
    if (ob && ob.kind) S.lastHitKind = ob.kind; if (ob === 'wall') S.lastHitKind = 'wall';
    if (imp > 3.5) { S.cam.trauma = Math.min(1, S.cam.trauma + imp * 0.035); if (S.fx) S.fx.burst('spark', x, y, z, { n: Math.min(16, imp | 0), speed: 4 }); sfx(imp > 9 ? 'carCrush' : 'hitMetal', { x, y, z, intensity: clamp(imp / 18, 0.2, 1) }); }
    if (imp > 6 && S.mode === 'wash') hurtUs((imp - 6) * 0.004 * (HRide.diff.dmg || 1), 'crash');
    if (imp > 4 && S.mode === 'cruise' && ob && ob.kind === 'shoot') S.lastHitKind = 'shoot';
  }
  function camera(dt, cam) {
    if (!S) return; camTick(dt, cam);
    const W = S.world; try { if (W.update) W.update(dt, S.car, cam); } catch (e) { console.error('HRide world.update', e); }
    if (S.mode === 'cruise') hideNear();
    if (W.look) { try { W.look.update(dt, cam); const li = W.look.interior; if (li) { if (li.exposure !== undefined) S.int.exposure = li.exposure; if (li.grade !== undefined) S.int.grade = li.grade; if (li.bloomTh !== undefined) S.int.bloomTh = li.bloomTh; } } catch (e) {} }
    if (S.fx && S.fx.update) { try { S.fx.update(dt, cam); } catch (e) {} }
    hudTick(dt);
  }
  // the map's own random near cars and static signals step aside while our lawful traffic and signals run (given back at close)
  function hideNear() { const sc = S.scene; if (!S.nearObjs) { S.nearObjs = []; sc.traverse(o => { if (o.name && (o.name.indexOf('la-near-cars-') === 0 || o.name === 'la-near-signal')) S.nearObjs.push(o); }); }
    for (const o of S.nearObjs) { if (o.visible) { o.visible = false; o.userData.rdHid = true; } } }
  function showNear() { if (!S || !S.nearObjs) return; for (const o of S.nearObjs) if (o.userData.rdHid) { o.visible = true; o.userData.rdHid = false; } }

  HRide.close = function () {
    if (!S) return; const H = S.H;
    if (!HRide._last) HRide._last = { ok: !S.dead && !!S.finished, time: S.time, retries: S.retries, phase: HRide.phase, stats: HRide.stats(), mode: S.mode };
    try { unbindInput(); } catch (e) {} try { hudClose(); } catch (e) {} try { loopsOff(); } catch (e) {}
    try { const i = H.mods.indexOf(S.mod); if (i >= 0) H.mods.splice(i, 1); if (S.btn0) Input.BTN = S.btn0; } catch (e) {}
    try { for (const b of S.borrowed.slice()) giveBack(b.rig); } catch (e) { console.error('HRide giveBack', e); }
    try { showNear(); } catch (e) {} try { if (S.fx && S.fx.clear) S.fx.clear(); } catch (e) {}
    try { const g = S.car.rig.group; if (S.ownRig) { if (g.parent) g.parent.remove(g); S.car.rig.dispose(); } else { if (g.parent) g.parent.remove(g); if (S.rigParent0) { S.rigParent0.add(g); g.position.copy(S.rigXf0.p); g.rotation.copy(S.rigXf0.r); } } } catch (e) {}
    try { releasePeople(); } catch (e) {}
    try { for (const r of S.ownRigs) { try { if (r.group && r.group.parent) r.group.parent.remove(r.group); r.dispose && r.dispose(); } catch (er) {} } for (const m of S.ownMeshes) { try { if (m.parent) m.parent.remove(m); if (m.geometry) m.geometry.dispose(); if (m.material && m.material.dispose) m.material.dispose(); } catch (er) {} }
      for (const sc of S.scatters) { try { if (sc.parent) sc.parent.remove(sc); if (sc.userData.dispose) sc.userData.dispose(); } catch (er) {} } } catch (e) {}
    try { if (S.grp.parent) S.grp.parent.remove(S.grp); for (const g of S.geos) g.dispose(); } catch (e) {}
    try { const c = H.camera, s = S.cam0; c.fov = s.fov; c.near = s.near; c.far = s.far; c.updateProjectionMatrix(); } catch (e) {}
    try { if (H.interior === S.int) { H.interior = S.prevInt; H.state = S.prevInt ? 'interior' : (S.prevState === 'interior' ? 'play' : S.prevState || 'play'); } } catch (e) {}
    try { if (window.HHud && HHud.setObjective && S.o.objective !== false) HHud.setObjective('', []); if (window.HHud && HHud.hideBanner && S.o.banners !== false) HHud.hideBanner(); } catch (e) {}
    S = null; HRide.active = false; HRide.phase = 'off';
    for (const l of HRide._listeners.slice()) if (l.type === 'close') { try { l.fn({ type: 'close', ev: 'close' }); } catch (e) {} }
  };
  HRide.stop = function () { try { HRide.close(); } catch (e) { console.error('HRide.stop', e); } if (S) { try { hudClose(); } catch (e) {} S = null; } HRide.active = false; HRide.phase = 'off'; };

  /* ================================================================ the rest of the API */
  HRide.stats = () => { if (!S) return HRide._last ? HRide._last.stats : null; const s = S.stats; return Object.assign({}, s, { killsBy: Object.assign({}, s.killsBy), hp: S.hp, phase: HRide.phase, alive: S.mode === 'wash' ? foesAlive() : 0, mode: S.mode, s: S.pathS, len: (S.mode === 'wash' ? S.path : S.cline).len }); };
  HRide.seat = function (seat, quiet) { if (!S) return false; if (seat !== 'gunner' && seat !== 'driver') return false; if (seat === 'gunner' && !S.car.rig.gun) return false; if (S.seat === seat) return true;
    S.seat = seat; S.cam.snap = true; if (seat === 'gunner') { S.cam.aimYaw = S.car.h + S.gunS.yaw; S.cam.aimPitch = -0.05; } else { S.cam.yawOff = 0; S.tb.zoomOn = false; }
    S.gunS.firing = false; loopStop('mg'); if (!quiet) hudToast(tx(seat === 'gunner' ? 'rd_to_gun' : 'rd_to_drive')); helpText(); emit('seat', { seat, who: seat === 'gunner' ? crewId('gunner', 'hadar') : crewId('driver', 'ido') }); return true; };
  HRide.setCrew = crew => { if (!S) return false; setCrew(crew); return true; };
  // chapter 9: one drive, two cars of ours. The body under the player is swapped for another one that is already in the scene (the crew gets
  // out first; seat the new one with setCrew). o: { rig, kind ('van' | 'pickup'), spec (a SPEC key or an object), x, z, h, v, y, hp }
  // -> what was left behind: { rig, spec, kind, x, y, z, h, v, hp }
  HRide.swapBody = function (o) {
    if (!S || !S.car || !o || !o.rig || !o.rig.group || !o.rig.dims) return null; const c = S.car, old = { rig: c.rig, spec: c.spec, kind: S.vkind, x: c.x, y: c.y, z: c.z, h: c.h, v: c.vf, hp: S.hp };
    setCrew({}); const rig = o.rig, d = rig.dims, g = rig.group; if (g.parent !== S.grp) { if (g.parent) g.parent.remove(g); S.grp.add(g); }
    c.rig = rig; if (o.spec) c.spec = typeof o.spec === 'string' ? (SPEC[o.spec] || c.spec) : o.spec; if (o.kind) S.vkind = o.kind;
    c.L = d.length; c.W = d.width; c.H = c.spec.h || c.H; c.wb = d.wheelBase; c.tr = Math.max(0.3, d.track || 0.3); c.wr = d.wheelRadius || 0.33; if (rig.bodyY0 === undefined) rig.bodyY0 = rig.body ? rig.body.position.y : 0;
    c.x = o.x; c.z = o.z; c.h = o.h || 0; c.y = o.y !== undefined ? o.y : gY(c.x, c.z); const v = o.v || 0; c.vx = Math.sin(c.h) * v; c.vz = Math.cos(c.h) * v; c.vf = v; c.vr = 0; c.vy = 0; c.w = 0;
    c.air = false; c.airT = 0; c.pit = 0; c.rol = 0; c.steer = 0; c.slip = 0; c.spin = 0; c.tumble = null; c.bodyY = 0; c.bodyV = 0; c.leanX = 0; c.leanZ = 0; c.wall = 0; if (o.hp !== undefined) S.hp = o.hp;
    S.cam.snap = true; S.cam.yaw = c.h; try { carPose(c, 0); } catch (e) {} return old;
  };
  HRide.freeze = on => { if (!S) return false; S.frozen = !!on; if (on) { S.mb = 0; loopStop('mg'); } return true; };
  // HRide.cam(null) back to play; 'chase' | 'far' | 'hood' | 'gunner'; { pos: [x, y, z], look: [x, y, z], fov, ease, follow, hud } (hud: true keeps the driving panel and the touch stick; follow: pos / look in the car's frame: [right, up, forward])
  HRide.cam = function (c) { if (!S) return false; if (!c) { S.cam.cine = null; S.cam.snap = true; return true; } if (typeof c === 'string') { if (c === 'gunner') return HRide.seat('gunner', true); S.cam.cine = null; S.cam.mode = c; S.cam.snap = true; return true; }
    S.cam.cine = { pos: c.pos, look: c.look, fov: c.fov, ease: c.ease || 0, follow: !!c.follow, hud: !!c.hud }; S.cam.shotSnap = !c.ease; return true; };
  HRide.hud = on => { if (!S) return false; S.hideHud = !on; return true; };
  // back onto the line: { s } on the corridor / route, or { x, z, h }; a wreck reset mends the truck to 60 % and clears the pursuers around
  HRide.reset = function (o) { if (!S) return false; o = o || {}; const c = S.car, P = S.mode === 'wash' ? S.path : S.path; let x, z, h;
    if (o.at && o.at.x !== undefined) { x = o.at.x; z = o.at.z; h = o.at.h || 0; } else if (o.x !== undefined) { x = o.x; z = o.z; h = o.h || 0; }
    else { const s = o.s !== undefined ? o.s : (o.at && o.at.s !== undefined ? o.at.s : S.resetAt.s), a = P.at(clamp(s, 2, P.len - 5)); x = a.x; z = a.z; h = a.h; }
    const v0 = o.speed !== undefined ? +o.speed : (S.mode === 'wash' ? 8 : 0); c.x = x; c.z = z; c.h = h; c.y = gY(x, z); c.vx = Math.sin(h) * v0; c.vz = Math.cos(h) * v0; c.vy = 0; c.w = 0; c.air = false; c.tumble = null; c.vf = v0;
    if (S.dead || o.wreck) { S.dead = false; S.hp = Math.max(S.hp, 0.6); try { c.rig.setDamage((1 - S.hp) * 0.9); } catch (e) {} for (const e of S.foes.slice()) if (e.alive && hyp(e.car.x - x, e.car.z - z) < 60) { e.lost = true; } S.lowSaid = false; }
    S.cam.snap = true; S.cam.yaw = h; emit('reset', { x, z, s: S.pathS }); return true; };
  HRide.timer = (sec, tag) => { if (!S) return false; S.timer = sec > 0 ? { t: sec, tag: tag || null } : null; return true; };
  HRide.objective = () => { if (S) objective(); return true; };
  HRide.setQuality = q => { if (!CAPS[q]) return false; if (!S) return true; S.q = q; try { crewVis(); } catch (e) {} return true; };
  // spawn a pursuer from the story (wash): kind 'bike' | 'sedan' | 'lowrider' | 'suv' | 'tech', { tag, behind (m), side }
  HRide.spawn = function (kind, o) { if (!S || S.mode !== 'wash' || !FOE[kind]) return null; o = o || {}; if (o.tag) S.tagsLive[o.tag] = true; const e = spawnFoe(kind, { s: S.pathS - (o.behind || 80), d: o.d || 0, tag: o.tag, side: o.side, v: o.v || 28 }); return e ? e.id : null; };
  HRide.foes = tag => { if (!S) return 0; return foesAlive(tag); };

  /* ---- test hooks: T = { fast, bot, god }, goto(phase), win(), lose(kind), shot(name) */
  HRide.goto = function (phase) { if (!S) return false; phase = String(phase);
    if (S.mode === 'wash') { const Z = { ramp: 470, bikes: 560, cars: 1250, scaffold: WZ.scaf - 120, tech: 1880, tunnel: 2420, gate: WZ.gate - 60, outro: WZ.end - 20 }; if (Z[phase] === undefined) return false;
      for (const e of S.foes.slice()) despawn(e); const s = S.path.near(wX(Z[phase]) + laneD(Z[phase]), Z[phase], {}, 0).s; HRide.reset({ s });
      const order = ['start', 'bikes1', 'van1', 'bikes2', 'ramp1', 'cars', 'cars2', 'scaf', 'tooth', 'tech', 'ramp2', 'ramp2b', 'tun1', 'tun2']; const zs = { start: 0, bikes1: 560, van1: 700, bikes2: 900, ramp1: WZ.ramp1 - 90, cars: 1250, cars2: 1420, scaf: WZ.scaf - 110, tooth: 1740, tech: 1880, ramp2: WZ.ramp2 - 80, ramp2b: WZ.ramp2 + 60, tun1: 2420, tun2: WZ.tun0 + 40 };
      for (const k of order) if (zs[k] < Z[phase] - 1 && k !== 'start') S.script.done[k] = true; S.cpI = Math.floor(s / 350); return true; }
    const Sx = { drive: 0, juice: S.juice ? S.juice.s : 200, bus: S.bus ? S.bus.s0 - 150 : 700, shoot: S.shoot ? S.shoot.s0 - 160 : 1200, arrive: S.cline.len - 40 }; if (Sx[phase] === undefined) return false;
    const s = clamp(Sx[phase], 2, S.cline.len - 5), a = S.cline.at(s); HRide.reset({ x: a.x - a.dz * laneBaseAt(s), z: a.z + a.dx * laneBaseAt(s), h: a.h }); return true; };
  HRide.win = function () { if (!S) return false; if (S.mode === 'wash') { if (!S.script.gate) { HRide.goto('outro'); if (S.gate) { S.gate.state = 'down'; S.gate.mesh.position.y = S.gate.y1; S.gate.obs.on = true; scriptEv('gateDown'); } } S.script.done.end = false; return true; }
    const a = S.cline.at(S.cline.len - 3); HRide.reset({ x: S.goal.x, z: S.goal.z, h: a.h }); return true; };
  HRide.lose = function (kind) { if (!S) return false; kind = kind || 'wreck'; if (kind === 'wreck') { const g = HRide.T.god; HRide.T.god = false; hurtUs(2, 'test'); HRide.T.god = g; return true; }
    if (kind === 'timeout') { emit('timeout', { why: 'test' }); return true; } return false; };
  // contact-sheet cameras: 'chase' 'far' 'hood' 'gunner' 'front' 'side' 'rear' 'top' 'low' 'q34' 'wheel' (null = back to play)
  HRide.shot = function (name) { if (!S) return false; if (!name) { S.shot = null; S.cam.snap = true; return true; }
    if (name === 'chase' || name === 'far' || name === 'hood') { S.shot = null; if (S.seat === 'gunner') HRide.seat('driver', true); S.cam.mode = name; S.cam.snap = true; return true; } if (name === 'gunner') { S.shot = null; return HRide.seat('gunner', true); }
    // [forward, up, left, fov] in the car's frame: the camera rides along
    const V = { front: [11, 2.2, 0, 45], side: [0, 1.8, 10, 45], rear: [-12, 3, 4, 48], top: [2, 24, 0.01, 50], low: [7, 0.6, -4, 52], q34: [9, 3.2, 7, 45], wheel: [1.6, 1.0, -3.4, 55], high: [-30, 22, 0, 50] }[name];
    if (!V) return false; S.shot = { rel: V, fov: V[3], ease: 0 }; S.cam.shotSnap = true; return true; };
  HRide.debug = () => S;

  window.HRide = HRide;
})();
