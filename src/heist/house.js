/* Chapter 3, mission 2 "SHESH-BESH": the house job — Sami Crypto's villa at night. Contract: BAR_SPEC.md section C.
   A stealth GAME: every mechanic is abstract (noise rings, sight meters, two timing mini-games). Everything is invented.

   API
   HHouse.open(H, { crew: { inside: [{ id, rig }], overwatch?: { id, rig }, driver?: 'ido' | { id, rig } }, active,
                    buzz = 0 (0..1 from the bar: camera sway, louder steps, a shakier hand in the mini-games),
                    ownSwitch = true, onLoud(), onDone(result), onSwitch(id), onCaught(kind) -> true = the story handles it })
       -> true. Builds the street front, the yard and the two-floor villa in its own scene, takes over Heist.interior
       (state 'interior') and moves the given rigs into it (close() hands them back where they were). Without `crew` it
       builds its own rigs (hadar + dolev + nehorai inside, yoav on overwatch, ido at the wheel). Everyone on the inside
       team is playable; the others follow, wait and loot what you mark. With ownSwitch (default) the house switches by
       itself (1-4 / Tab / the crew strip) and swallows HCrew's switch keys while open; ownSwitch:false = the story calls
       setActive() itself.
   HHouse.setActive(id) -> bool     hand control to that member (inside team or the overwatch).
   HHouse.close()       -> result   leave the interior and free everything (also runs when Heist stops).
   HHouse.result()      -> { value, items: [{ id, name, value }], safe, loud, spotted, time, stealth (0..1), weight,
                             retries, by: { [id]: value }, dog, camera, phone }
   HHouse.restart()     back to the last checkpoint (the street at the start, then the front hall once you are in).
   HHouse.phase  'play' | 'mini' (a mini-game is open) | 'caught' | 'out' | 'off'
   HHouse.owner.st 'sleep' -> 'stir' -> 'sit' -> 'search' -> 'back' -> 'sleep'; 'chase' once it went loud.
   Test helpers: noise(x, z, L, r, amt), wake(stage), solve() (finish the open mini-game), warp(id, x, z, L),
   take(lootId, memberId), leave(), cutPower(), treat(), goLoud(why). */
(function () {
  if (typeof I18N === 'undefined') return;
  Object.assign(I18N.he, {
    hs_title: 'הווילה של סמי קריפטו',
    hs_o_in: 'היכנסו לבית בלי להעיר אף אחד', hs_o_safe: 'הכספת במשרד, מאחורי התמונה', hs_o_loot: 'שלל בתיקים: {v}', hs_o_out: 'חזרו לרכב כשמספיק לכם', hs_o_run: 'לרכב! עכשיו!',
    hs_p_take: '{n} · {v} · {w} ק״ג', hs_p_door: 'לפתוח את הדלת', hs_p_close: 'לסגור את הדלת', hs_p_lock: 'נעול · לפרוץ את המנעול', hs_p_key: 'לפתוח עם המפתח',
    hs_p_slide: 'להזיז את הוויטרינה', hs_p_window: 'לטפס דרך החלון', hs_p_paint: 'להזיז את התמונה', hs_p_safe: 'לפצח את הכספת', hs_p_leave: 'לנסוע מכאן',
    hs_p_gnome: 'להרים את הגמד', hs_p_gate: 'לפתוח את השער', hs_p_full: 'התיק מלא', hs_p_cut: 'לנתק את החשמל', hs_p_floor: 'להחליף קומה',
    hs_st_sneak: 'התגנבות', hs_st_walk: 'הליכה', hs_st_run: 'ריצה', hs_kg: 'ק״ג', hs_full: 'התיק מלא!', hs_treats: 'חטיפים',
    hs_ow_sleep: 'סמי ישן', hs_ow_stir: 'סמי מתהפך…', hs_ow_sit: 'סמי התיישב במיטה!', hs_ow_search: 'סמי קם לבדוק!', hs_ow_back: 'סמי חוזר לישון', hs_ow_chase: 'סמי רודף אחריכם!',
    hs_police: 'משטרה בעוד', hs_dog_alert: 'הכלב התעורר', hs_dog_bark: 'הכלב נובח!', hs_dog_eat: 'הכלב עסוק בחטיף', hs_noTreat: 'נגמרו החטיפים', hs_dogFar: 'תתקרבו לכלב',
    hs_cam: 'המצלמה קלטה אתכם!', hs_camSub: 'לסמי הגיעה התראה לטלפון', hs_mlight: 'אור תנועה! בהתגנבות הוא לא נדלק',
    hs_pw_on: 'החשמל מנותק · {n}', hs_pw_cd: 'נטען · {n}', hs_pw_ready: 'ניתוק חשמל מוכן',
    hs_caught: 'נתפסתם!', hs_caughtSub: 'סמי תפס אתכם על חם', hs_busted: 'המשטרה הגיעה', hs_bustedSub: 'לא הספקתם להגיע לרכב', hs_retry: 'מנסים שוב מהנקודה האחרונה…',
    hs_loud: 'הלך השקט!', hs_loudSub: 'רוצו לרכב!', hs_done: 'יצאתם נקי!', hs_doneSub: 'סמי לא יבין מה קרה עד הבוקר', hs_doneLoud: 'יצאתם ברעש',
    hs_mg_lock: 'מנעול', hs_mg_lockH: 'לחצו כשהמחוג על הקשת הירוקה', hs_mg_safe: 'כספת', hs_mg_safeH: 'סובבו לאט · כשהחוגה ירוקה — נעלו',
    hs_mg_miss: 'פספוס! זה עשה רעש', hs_mg_ok: 'נפתח!', hs_mg_set: 'נעל', hs_mg_pin: 'פין {n}/{m}', hs_mg_num: 'מספר {n}/{m}', hs_mg_dolev: 'דולב היה עושה את זה מהר יותר',
    hs_sw_wait: 'מחכים כאן', hs_sw_follow: 'באים אחריכם', hs_marked: '{n} ייקח את זה', hs_noone: 'אין מי שפנוי עם מקום בתיק', hs_noReach: 'אף אחד לא יכול להגיע לזה עכשיו', hs_gaveUp: '{n}: אין לי איך להגיע לשם', hs_p_heavy: 'כבד מדי · נשארו {n} ק״ג בתיק', hs_heavy: 'כבד מדי! נשארו רק {n} ק״ג בתיק', hs_p_empty: 'התיקים עוד ריקים', hs_empty: 'לא נוסעים עם תיקים ריקים — קחו משהו קודם', hs_keyGot: 'מפתח לדלת הראשית!',
    hs_ov_title: 'תצפית', hs_ov_floor0: 'קומת קרקע', hs_ov_floor1: 'קומה שנייה',
    hs_help: 'WASD תנועה · Shift ריצה · רווח/C התגנבות · T פנס · E פעולה · Q שותף ייקח / חכו־בואו · R חטיף לכלב · 1–4 / Tab החלפה',
    hs_helpT: 'שמאל: תנועה · ימין: מבט · צהוב: פעולה · לבן: התגנבות',
    hs_helpO: 'יואב בתצפית ולא זז · WASD חזרה לפנים · רווח קומה · E ניתוק חשמל · 1–4 / Tab החלפה', hs_helpOT: 'יואב בתצפית ולא זז · ג׳ויסטיק: חזרה לפנים · צהוב: ניתוק חשמל · לבן: קומה', hs_ov_back: 'חזרה ל{n}', hs_ov_in: 'יואב רק צופה · WASD מחזיר לבית', hs_ov_inT: 'יואב רק צופה · הג׳ויסטיק מחזיר לבית',
    hs_noise: 'רעש', hs_creak: 'מדרגה חורקת!', hs_cash: 'שלל',
    hs_n_yoav: 'יואב', hs_n_hadar: 'הדר', hs_n_ido: 'עידו', hs_n_nehorai: 'נהוראי', hs_n_dolev: 'דולב', hs_n_sami: 'סמי',
    hs_l_keys: 'ארנק ומפתחות', hs_l_sneak1: 'סניקרס "אייר־מון"', hs_l_console: 'קונסולת משחקים', hs_l_trophy: 'פסל "יזם השנה"', hs_l_tablet: 'טאבלט', hs_l_laptop1: 'לפטופ',
    hs_l_jar: 'צנצנת עוגיות (מלאה שטרות)', hs_l_espresso: 'מכונת אספרסו', hs_l_wallet: 'ארנק קריפטו', hs_l_laptop2: 'לפטופ של העסק', hs_l_rig: 'מכונת כרייה',
    hs_l_cash: 'חבילות מזומן', hs_l_cold: 'ארנק קר "סמיקוין"', hs_l_gold: 'מטבעות זהב', hs_l_drone: 'רחפן', hs_l_vr: 'משקפי VR', hs_l_gpu: 'כרטיס מסך', hs_l_laptop3: 'לפטופ גיימינג',
    hs_l_sneak2: 'סניקרס מהדורה מוגבלת', hs_l_sneak3: 'סניקרס זהב', hs_l_bag: 'תיק מעצבים', hs_l_watch: 'קופסת שעונים', hs_l_jewel: 'שרשראות זהב', hs_l_phone: 'הטלפון של סמי',
    hs_l_roll: 'גליל שטרות', hs_l_brush: 'מברשת שיניים מוזהבת', hs_l_speaker: 'רמקול חכם', hs_l_bottle: 'בקבוק ויסקי יקר',
    hs_b_start: 'הוויטרינה מאחור תמיד פתוחה. רק לא להעיר את פיצ׳ר.', hs_b_start2: 'אני על התצפית. המצלמה מעל הדלת זזה — תתזמנו.', hs_b_start3: 'בשקט. נכנסים, לוקחים, יוצאים.',
    hs_b_inside: 'וואו. לדים בכל מקום. אפס טעם.', hs_b_creak: 'אמרתי לכם! המדרגה הזאת חורקת!', hs_b_stairs: 'המדרגות המסומנות חורקות. רק בהתגנבות.',
    hs_b_stir: 'ששש… הוא מתהפך.', hs_b_sit: 'אל תזוזו. הוא התיישב.', hs_b_search: 'הוא קם! תתחבאו!', hs_b_back: 'חוזר לישון. נשמנו.',
    hs_b_dog: 'הכלב! תזרקו לו חטיף!', hs_b_dogCalm: 'ילד טוב, פיצ׳ר.', hs_b_safe: 'כספת "פורט־נוקס 3"? חמודה. תנו לי דקה.', hs_b_safeOpen: 'פתוח. הכסף של כל השכונה, יא אללה.',
    hs_b_heavy: 'התיק כבד. אני זז כמו סבתא.', hs_b_phone: 'לקחתי לו את הטלפון. שינסה להתקשר למשטרה עכשיו.', hs_b_loud: 'נשרפנו! כולם לרכב!',
    hs_b_cam: 'המצלמה תפסה אתכם. הוא קיבל התראה.', hs_b_power: 'מנתק חשמל. יש לכם עשרים שניות.', hs_b_key: 'מפתח מתחת לגמד. קלאסי.', hs_b_office: 'המשרד נעול. דולב, זה שלך.',
    hs_b_painting: 'תזיזו את התמונה של המטבע. הכספת מאחוריה.', hs_b_gaming: 'החדר של המחשבים למעלה. שם הכסף הקטן.', hs_b_out: 'יש מספיק? אני מניע.',
    hs_s_who: 'מי שם?', hs_s_dog: 'פיצ׳ר? זה אתה?', hs_s_hear: 'אני שומע אתכם…', hs_s_cat: 'בטח החתול של השכנים.', hs_s_thief: 'גנבים! גנבים בבית!', hs_s_phone: 'איפה הטלפון שלי?!',
    hs_s_dream1: 'ממ… לקנות בירידה…', hs_s_dream2: 'טו דה מון…', hs_s_police: 'משטרה? פרצו לי לבית! סמטת המטבע 7!',
  });
  Object.assign(I18N.en, {
    hs_title: "SAMI CRYPTO'S VILLA",
    hs_o_in: 'Get inside without waking anyone', hs_o_safe: 'The safe is in the office, behind the painting', hs_o_loot: 'Loot in the bags: {v}', hs_o_out: 'Back to the car when you have had enough', hs_o_run: 'To the car! Now!',
    hs_p_take: '{n} · {v} · {w} kg', hs_p_door: 'Open the door', hs_p_close: 'Close the door', hs_p_lock: 'Locked · pick the lock', hs_p_key: 'Open with the key',
    hs_p_slide: 'Slide the patio door', hs_p_window: 'Climb through the window', hs_p_paint: 'Move the painting', hs_p_safe: 'Crack the safe', hs_p_leave: 'Drive away',
    hs_p_gnome: 'Lift the gnome', hs_p_gate: 'Open the gate', hs_p_full: 'Bag is full', hs_p_cut: 'Cut the power', hs_p_floor: 'Switch floor',
    hs_st_sneak: 'SNEAK', hs_st_walk: 'WALK', hs_st_run: 'RUN', hs_kg: 'kg', hs_full: 'The bag is full!', hs_treats: 'Treats',
    hs_ow_sleep: 'Sami is asleep', hs_ow_stir: 'Sami is stirring…', hs_ow_sit: 'Sami sat up in bed!', hs_ow_search: 'Sami is up, looking around!', hs_ow_back: 'Sami is going back to bed', hs_ow_chase: 'Sami is after you!',
    hs_police: 'POLICE IN', hs_dog_alert: 'The dog is awake', hs_dog_bark: 'The dog is barking!', hs_dog_eat: 'The dog is busy with the treat', hs_noTreat: 'Out of treats', hs_dogFar: 'Get closer to the dog',
    hs_cam: 'The camera caught you!', hs_camSub: "Sami's phone just pinged", hs_mlight: "Motion light! It won't trip if you sneak",
    hs_pw_on: 'Power out · {n}', hs_pw_cd: 'Recharging · {n}', hs_pw_ready: 'Power cut ready',
    hs_caught: 'CAUGHT!', hs_caughtSub: 'Sami got his hands on you', hs_busted: 'THE POLICE ARE HERE', hs_bustedSub: "You didn't make it to the car", hs_retry: 'Back to the last checkpoint…',
    hs_loud: 'IT WENT LOUD!', hs_loudSub: 'Run for the car!', hs_done: 'OUT CLEAN!', hs_doneSub: "Sami won't know what happened until morning", hs_doneLoud: 'OUT — LOUDLY',
    hs_mg_lock: 'LOCK', hs_mg_lockH: 'Press when the needle is on the green arc', hs_mg_safe: 'SAFE', hs_mg_safeH: 'Turn slowly · when the dial glows green, lock it in',
    hs_mg_miss: 'Miss! That made noise', hs_mg_ok: 'Open!', hs_mg_set: 'LOCK IN', hs_mg_pin: 'Pin {n}/{m}', hs_mg_num: 'Number {n}/{m}', hs_mg_dolev: 'Dolev would be faster at this',
    hs_sw_wait: 'Holding here', hs_sw_follow: 'Right behind you', hs_marked: '{n} will grab it', hs_noone: 'Nobody free with room in the bag', hs_noReach: 'Nobody can get to that right now', hs_gaveUp: "{n}: I can't get there", hs_p_heavy: 'Too heavy · {n} kg left in the bag', hs_heavy: 'Too heavy! Only {n} kg left in the bag', hs_p_empty: 'The bags are still empty', hs_empty: "We don't drive off with empty bags. Take something first", hs_keyGot: 'A key to the front door!',
    hs_ov_title: 'OVERWATCH', hs_ov_floor0: 'Ground floor', hs_ov_floor1: 'Upper floor',
    hs_help: 'WASD move · Shift run · Space/C sneak · T torch · E action · Q partner grabs it / wait–follow · R dog treat · 1–4 / Tab switch',
    hs_helpT: 'Left: move · Right: look · Yellow: action · White: sneak',
    hs_helpO: 'Yoav watches, he does not move · WASD back inside · Space floor · E cut the power · 1–4 / Tab switch', hs_helpOT: 'Yoav watches, he does not move · Stick: back inside · Yellow: cut the power · White: floor', hs_ov_back: 'Back to {n}', hs_ov_in: 'Yoav only watches · WASD takes you back', hs_ov_inT: 'Yoav only watches · the stick takes you back',
    hs_noise: 'NOISE', hs_creak: 'Creaky step!', hs_cash: 'LOOT',
    hs_n_yoav: 'Yoav', hs_n_hadar: 'Hadar', hs_n_ido: 'Ido', hs_n_nehorai: 'Nehorai', hs_n_dolev: 'Dolev', hs_n_sami: 'Sami',
    hs_l_keys: 'Wallet and keys', hs_l_sneak1: '"Air-Moon" sneakers', hs_l_console: 'Game console', hs_l_trophy: '"Founder of the Year" statue', hs_l_tablet: 'Tablet', hs_l_laptop1: 'Laptop',
    hs_l_jar: 'Cookie jar (full of cash)', hs_l_espresso: 'Espresso machine', hs_l_wallet: 'Crypto wallet', hs_l_laptop2: 'Business laptop', hs_l_rig: 'Mining rig',
    hs_l_cash: 'Bricks of cash', hs_l_cold: '"Samicoin" cold wallet', hs_l_gold: 'Gold coins', hs_l_drone: 'Drone', hs_l_vr: 'VR headset', hs_l_gpu: 'Graphics card', hs_l_laptop3: 'Gaming laptop',
    hs_l_sneak2: 'Limited-edition sneakers', hs_l_sneak3: 'Gold sneakers', hs_l_bag: 'Designer bag', hs_l_watch: 'Watch box', hs_l_jewel: 'Gold chains', hs_l_phone: "Sami's phone",
    hs_l_roll: 'Roll of bills', hs_l_brush: 'Gold-plated toothbrush', hs_l_speaker: 'Smart speaker', hs_l_bottle: 'Fancy whisky',
    hs_b_start: "The patio door out back is always open. Just don't wake Feature.", hs_b_start2: "I'm on overwatch. The camera over the door sweeps — time it.", hs_b_start3: 'Quiet. In, grab, out.',
    hs_b_inside: 'Wow. LED strips everywhere. Zero taste.', hs_b_creak: 'I told you! That step creaks!', hs_b_stairs: 'The marked steps creak. Sneak over them.',
    hs_b_stir: 'Shh… he is turning over.', hs_b_sit: "Don't move. He's sitting up.", hs_b_search: "He's up! Hide!", hs_b_back: 'Back to bed. Breathe.',
    hs_b_dog: 'The dog! Toss him a treat!', hs_b_dogCalm: 'Good boy, Feature.', hs_b_safe: 'A "Fort-Nox 3"? Cute. Give me a minute.', hs_b_safeOpen: "Open. The whole neighbourhood's money. Wow.",
    hs_b_heavy: 'This bag is heavy. I move like a grandma.', hs_b_phone: 'Got his phone. Let him try calling the cops now.', hs_b_loud: "We're burned! Everyone to the car!",
    hs_b_cam: 'Camera got you. He just got an alert.', hs_b_power: 'Cutting the power. You have twenty seconds.', hs_b_key: 'A key under the gnome. Classic.', hs_b_office: "The office is locked. Dolev, that's you.",
    hs_b_painting: 'Move the coin painting. The safe is behind it.', hs_b_gaming: 'The computer room is upstairs. Small stuff, big money.', hs_b_out: "Got enough? I'm starting the engine.",
    hs_s_who: "Who's there?", hs_s_dog: 'Feature? Is that you?', hs_s_hear: 'I can hear you…', hs_s_cat: "Probably the neighbours' cat.", hs_s_thief: 'Thieves! Thieves in my house!', hs_s_phone: "Where's my phone?!",
    hs_s_dream1: 'Mm… buy the dip…', hs_s_dream2: 'to the moon…', hs_s_police: 'Police? Someone broke into my house! 7 Coin Alley!',
  });
})();

const HHouse = {
  active: false, phase: 'off', H: null, o: null, S: null, members: [], ci: 0, owner: null, dog: null, mg: null, scene: null, run: 0, _last: null,
  /* ---------------------------------------------------------------- tuning */
  C: {
    R: 0.28, WALK: 2.6, SNEAK: 1.3, RUN: 4.8, ACC: 12, FH: 3,
    // noise radius in metres per surface: [sneak, walk, run]
    NOISE: { tile: [0.9, 3.8, 8.5], wood: [1.0, 4.0, 9], rug: [0.3, 1.4, 4.5], grass: [0.3, 1.8, 5], paver: [0.7, 3.0, 7.5], gravel: [1.4, 4.6, 9], asphalt: [0.6, 2.6, 7], stair: [1.0, 4.2, 9] },
    STEP: [0.5, 0.72, 1.15],              // metres per footstep: sneak, walk, run
    WALLPEN: 2.6, LEVELPEN: 3.2,          // a wall between = +2.6 m of distance, a floor = +3.2 m
    WAKE: { step: 0.06, creak: 0.34, door: 0.12, miss: 0.16, bark: 0.07, cam: 0.72, take: 0.03, mlight: 0.12, glass: 0.4 },
    STIR: 0.3, SIT: 0.62, UP: 1.0, DECAY: 0.018,   // owner suspicion thresholds, decay per second while asleep
    SEE: { dark: 3.2, lit: 10, fov: 0.95, fill: 1.15, drain: 0.45 },
    OWNER_WALK: 1.35, OWNER_RUN: 4.0, CATCH: 0.8, SEARCH_T: 24, POLICE: 40, POLICE_NOPHONE: 75,
    BAG: 16, BAG_HADAR: 24, SLOW: 0.4,   // kg per bag; speed lost with a full bag
    DOG: { smell: [1.5, 3.4, 5.5], calm: 100, eat: 7, bark: 1.1, speed: 3.2 }, TREATS: 3,
    CAM: { half: 0.36, range: 6.4, sweep: 0.7, period: 9, fill: 0.85 }, MLIGHT_T: 7, MLIGHT_SPEED: 1.75,
    POWER_T: 20, POWER_CD: 60,
    // the stairs: x0..x1 wide, from zb (bottom, floor 0) up to zt (top, floor 1)
    ST: { x0: 1.6, x1: 2.7, zb: 4.4, zt: 0.5, n: 14 }, CREAKS: [3, 7, 10],
    HOUSE: { x0: -8, x1: 8, z0: -6, z1: 5 }, LOT: { x0: -13, x1: 13, z0: -17, z1: 11 },
    POOL: { x0: -7, x1: 2, z0: -14.5, z1: -10.5 },
  },
  // id, prop, level, x, y (above that floor), z, value ($), kg, [gate]
  LOOT: [
    ['keys', 'bowl', 0, -1.2, 0.86, 4.5, 350, 0.3], ['sneak1', 'sneakers', 0, 1.05, 0.02, 4.55, 900, 1.1], ['console', 'console', 0, -7.7, 0.52, -0.2, 1500, 3.2],
    ['trophy', 'trophy', 0, -7.7, 0.52, 2.4, 2600, 2.4], ['tablet', 'tablet', 0, -5.5, 0.42, 1.4, 800, 0.5], ['speaker', 'speaker', 0, -2.0, 0.02, -5.5, 600, 1.8],
    ['jar', 'jar', 0, -0.4, 0.92, -5.7, 3200, 0.5], ['espresso', 'espresso', 0, 4.6, 0.92, -5.7, 1300, 7], ['bottle', 'bottle', 0, 1.9, 0.92, -3.1, 900, 1.4],
    ['laptop2', 'laptop', 0, 5.0, 0.76, 4.0, 2400, 2.2], ['wallet', 'hwallet', 0, 6.2, 0.76, 4.05, 6000, 0.1], ['rig', 'rig', 0, 3.45, 0.02, 1.0, 4200, 11],
    ['cash', 'cash', 0, 2.95, 1.2, 2.55, 42000, 6, 'safe'], ['cold', 'hwallet', 0, 2.95, 1.47, 2.4, 18000, 0.1, 'safe'], ['gold', 'gold', 0, 2.95, 1.47, 2.75, 9000, 3, 'safe'],
    ['gpu', 'gpu', 1, 5.6, 0.76, -5.45, 2500, 1.2], ['laptop3', 'laptop', 1, 3.6, 0.76, -5.5, 2800, 2.5], ['vr', 'vr', 1, 7.4, 0.5, -2.4, 700, 0.6], ['drone', 'drone', 1, 6.6, 0.78, 4.4, 1400, 1.5],
    ['sneak2', 'sneakers', 1, -7.7, 1.02, 3.2, 1200, 1], ['sneak3', 'sneakers', 1, -7.7, 1.47, 2.3, 1500, 1], ['bag', 'bag', 1, -4.6, 0.92, 3.3, 3000, 1.2],
    ['watch', 'watchbox', 1, -1.85, 0.92, -4.9, 9000, 0.8], ['jewel', 'jewel', 1, -1.85, 0.92, -4.3, 4000, 0.3], ['phone', 'phone', 1, -7.75, 0.56, -3.95, 600, 0.2],
    ['roll', 'roll', 1, -7.75, 0.56, -1.05, 2500, 0.2], ['brush', 'brush', 1, 0.9, 0.9, -5.7, 150, 0.1], ['laptop1', 'laptop', 1, 0.6, 0.78, 4.55, 2000, 2],
  ],
  // rooms (overwatch labels, owner search, Nehorai's marks): id, level, x0, z0, x1, z1
  ROOMS: [['entry', 0, -1.5, 0.5, 1.6, 5], ['living', 0, -8, -6, -1.5, 5], ['kitchen', 0, -1.5, -6, 8, 0.5], ['office', 0, 2.7, 0.5, 8, 5],
    ['hall', 1, -1.5, -1.5, 8, 5], ['master', 1, -8, -6, -1.5, 1.5], ['closet', 1, -8, 1.5, -1.5, 5], ['bath', 1, -1.5, -6, 2, -1.5], ['gaming', 1, 2, -6, 8, -1.5], ['guest', 1, 2.7, 0.5, 8, 5]],
  START: [[-4.2, 13.2], [-5.4, 12.6], [-6.6, 13.2]], CAR: { x: -6.5, z: 16.2, h: Math.PI / 2 }, YOAV: { x: 3.2, z: 22.4, h: Math.PI },
  BED: { x: -6.95, z: -2.5 }, DOGHOUSE: { x: 10.2, z: -14.2 },
  FACES: { yoav: ['crew_faces', 0, 3], hadar: ['crew_faces', 1, 3], ido: ['crew_faces', 2, 3], nehorai: ['crew2_faces', 0, 2], dolev: ['crew2_faces', 1, 2] },
  ACC: { yoav: '#7fd4ff', hadar: '#ff5d6c', ido: '#ffd23f', nehorai: '#ff8a5c', dolev: '#b7e36a', sami: '#e9d9a8' },

  cur() { return this.members[this.ci] || null; },
  member(id) { return this.members.find(m => m.id === id) || null; },
  get curId() { const m = this.cur(); return m ? m.id : null; },
  hasPose(n) { return !!(window.HModels && HModels.POSES && HModels.POSES.indexOf(n) >= 0); },
  pose(n, fb) { return this.hasPose(n) ? n : fb; },
  nameOf(id) { const k = 'hs_n_' + id, s = t(k); return s && s !== k ? s : id; },
  money(v) { return '⁦$' + Math.round(v).toLocaleString('en-US') + '⁩'; },
  sfx(name, fb, o) { if (!window.HAudio) return; try { const ok = HAudio.sfxNames && HAudio.sfxNames.indexOf(name) >= 0; if (ok) HAudio.sfx(name, o); else if (fb) HAudio.sfx(fb, o); } catch (e) {} },
  own(x) { this._own.push(x); return x; },

  /* ======================================================================= lifecycle */
  open(H, o) {
    if (this.active) this.close();
    if (!H || !H.T || !H.renderer || !window.HModels) return false;
    o = o || {}; this.H = H; this.o = o; this.run++;
    const T = H.T; this.q = H.q || 'high'; this._own = []; this.cp = null; this.cs = null; this.mg = null; this._cars = [];
    this.buzz = HX.clamp(+o.buzz || 0, 0, 1); this.retries = 0;
    this._v = new T.Vector3(); this._v2 = new T.Vector3();
    this.scene = new T.Scene();
    this.build(T);
    this.setupMembers(o);
    this.buildActors(T);
    this.navBuild();
    this.reset(true);
    const self = this;
    this._int = { scene: this.scene, update: dt => self.update(dt), camera: (dt, c, m) => { self.camera(dt, c, m); self.cull(c); }, touchButtons: () => self.touchButtons(), noSticks: () => !!self.mg,
      pointerLock: true, exposure: this.EXP.out, grade: 0.32, bloomTh: 0.78 };
    (H.extraScenes || (H.extraScenes = [])).push(this.scene);
    H.interior = this._int; H.state = 'interior';
    H.cam.yaw = Math.PI; H.cam.pitch = 0.2; H.cam.manualT = 0;
    const sm = H.renderer.shadowMap; this._sm = { on: sm.enabled, type: sm.type, auto: sm.autoUpdate };
    if (this.q !== 'low') { sm.enabled = true; sm.type = T.PCFSoftShadowMap; sm.autoUpdate = true; }
    this.active = true; this.phase = 'play';
    this.ownSwitch = o.ownSwitch !== false;
    this.ui();
    HHud.prompt(); if (H.setMarker && H.marker) H.setMarker(null);
    if (window.HAudio) { try { HAudio.music(HAudio.tracks && HAudio.tracks.indexOf('creep') >= 0 ? 'creep' : 'stealth'); HAudio.musicIntensity(0); HAudio.ambience(0.5, { rain: 0, wind: 0.25, suburb: 1 }); } catch (e) {} }
    try { if (H.renderer.compile) H.renderer.compile(this.scene, H.camera); } catch (e) {}
    // runs first (steals the switch keys from HCrew) and last (re-places the rigs after every other module)
    this._mod = { preUpdate: () => { if (this.active) this.grabKeys(); } };
    this._mod2 = { update: () => { if (this.active) this.placeRigs(); } };
    (H.mods || (H.mods = [])).unshift(this._mod); H.mods.push(this._mod2);
    this._wd = setInterval(() => { if (this.active && (!this.H.active || this.H.interior !== this._int)) this.close(); }, 400);
    HHud.banner(t('hs_title'), '', '', 2.6);
    this.say('nehorai', 'hs_b_start', 1.0); this.say('yoav', 'hs_b_start2', 5.0); this.say('hadar', 'hs_b_start3', 9.0);
    return true;
  },
  stop() { this.close(); },
  close() {
    if (!this.active) return this._last || null;
    const H = this.H, res = this.result();
    this.active = false; this.phase = 'off'; this.run++;
    clearInterval(this._wd); this._wd = null;
    this.endMini(false, true);
    if (H.mods) for (const md of [this._mod, this._mod2]) { const i = H.mods.indexOf(md); if (i >= 0) H.mods.splice(i, 1); }
    if (H.interior === this._int) { H.interior = null; if (H.state === 'interior') H.state = 'play'; }
    if (H.renderer && this._sm) { const sm = H.renderer.shadowMap; sm.enabled = this._sm.on; sm.type = this._sm.type; sm.autoUpdate = this._sm.auto; }
    if (this.S && this.S.alarmOn && window.HAudio) { try { HAudio.sfx('alarmStop'); } catch (e) {} }
    if (window.HAudio) { try { HAudio.musicIntensity(0); } catch (e) {} }
    if (HHud.ready !== false && HHud.$) { HHud.prompt(); HHud.setObjective('', []); HHud.help(''); HHud.fade(0, 0.3); }
    const back = this.members.concat(this.driver ? [this.driver] : []);
    for (const m of back) {
      const rig = m.rig, g = rig.group, p = m.prev;
      if (m.bagG && m.bagG.parent) m.bagG.parent.remove(m.bagG);
      if (m.torchG && m.torchG.parent) m.torchG.parent.remove(m.torchG);
      if (g.parent) g.parent.remove(g);
      g.position.copy(p.pos); g.rotation.set(0, p.rot, 0); g.visible = p.vis;
      if (rig.mesh) { rig.mesh.castShadow = !!p.cast; rig.mesh.receiveShadow = !!p.recv; }
      if (rig.torch) rig.torch.visible = false;
      if (rig.bag && p.bagVis !== undefined) rig.bag.visible = p.bagVis;
      try { rig.setPose('idle', 0, 1); } catch (e) {}
      if (!m.mine && p.parent && p.parent !== this.scene) p.parent.add(g);
    }
    if (H.extraScenes) { const i = H.extraScenes.indexOf(this.scene); if (i >= 0) H.extraScenes.splice(i, 1); }
    for (const l of this._lights || []) { if (l.shadow && l.shadow.map) { try { l.shadow.map.dispose(); } catch (e) {} } }
    for (const c of this._cars) { try { if (c.dispose) c.dispose(); } catch (e) {} }
    if (this.scene) this.scene.traverse(o2 => { if (o2.isMesh && !o2.isSkinnedMesh && o2.geometry && o2.userData.hs) o2.geometry.dispose(); });
    this._fl = null; this._layM = []; this._lootR = null;
    for (const r of this._own) { try { r.dispose(); } catch (e) {} }
    // the rigs the house made itself (Sami, a lab crew, a fallback driver): free their skeletons' bone textures (lent rigs go back untouched)
    const made = back.filter(m => m.mine).map(m => m.rig).concat(this.owner ? [this.owner.rig] : []);
    for (const rig of made) { try { if (rig.dispose) rig.dispose(); else if (rig.mesh && rig.mesh.skeleton) rig.mesh.skeleton.dispose(); if (rig.group && rig.group.parent) rig.group.parent.remove(rig.group); } catch (e) {} }
    this._own = []; this._cars = []; this._lights = [];
    if (this.$) { this.$.root.remove(); this.$ = null; }
    if (HHud.el && HHud.el.classList) HHud.el.classList.remove('hs-open', 'hs-pr', 'hs-ovm');
    this.members = []; this.driver = null; this.scene = null; this.owner = null; this.dog = null; this.S = null; this.loot = null; this.doors = null; this.nav = null;
    this._last = res;
    return res;
  },

  /* ---------------------------------------------------------------- the team */
  setupMembers(o) {
    const crew = o.crew || {}, list = [];
    const known = id => (HModels.CREW && HModels.CREW.indexOf(id) >= 0) || (HModels.CREW2 && HModels.CREW2[id]);
    const mk = (id, opts) => { const r = HModels.person(known(id) ? id : 'civ', Object.assign({ seed: id.length * 7 + 3 }, opts)); r.fromModels = true; return r; };
    let inside = (crew.inside || []).filter(mm => mm && mm.rig && mm.rig.group).map(mm => ({ id: mm.id, rig: mm.rig, role: 'in' }));
    if (!inside.length) inside = ['hadar', 'dolev', 'nehorai'].map(id => ({ id, rig: mk(id, { masked: true }), role: 'in', mine: true }));
    for (const mm of inside.slice(0, 3)) list.push(mm);
    if (crew.overwatch && crew.overwatch.rig) list.push({ id: crew.overwatch.id || 'yoav', rig: crew.overwatch.rig, role: 'ov' });
    else if (!o.crew) list.push({ id: 'yoav', rig: mk('yoav', {}), role: 'ov', mine: true });
    this.members = list.map((mm, k) => {
      const rig = mm.rig, g = rig.group;
      const m = { id: mm.id || ('m' + k), rig, role: mm.role, mine: !!mm.mine, k,
        prev: { parent: g.parent, pos: g.position.clone(), rot: g.rotation.y, vis: g.visible, cast: rig.mesh ? rig.mesh.castShadow : false, recv: rig.mesh ? rig.mesh.receiveShadow : false, bagVis: rig.bag ? rig.bag.visible : false },
        x: 0, z: 0, y: 0, L: 0, h: 0, vx: 0, vz: 0, at: Math.random() * 3, stance: 'walk', torch: false, stepD: 0, busy: 0, busyPose: 'kneel', spd: 0,
        w: 0, v: 0, items: [], cap: mm.id === 'hadar' ? this.C.BAG_HADAR : this.C.BAG, ai: { mode: 'follow', path: null, pi: 0, loot: null, replan: 0, stuck: 0, gx: 0, gz: 0, gl: 0 },
        acc: this.ACC[mm.id] || '#ffffff', inCar: false };
      if (g.parent) g.parent.remove(g);
      this.scene.add(g); g.visible = true;
      if (rig.mesh) { rig.mesh.castShadow = this.q !== 'low'; rig.mesh.receiveShadow = this.q !== 'low'; }
      return m;
    });
    const act = this.members.findIndex(m => m.id === o.active && m.role === 'in');
    this.ci = act >= 0 ? act : 0;
    // the driver waits behind the wheel
    const d = crew.driver || (!o.crew ? 'ido' : null);
    this.driver = null;
    if (d) {
      const given = typeof d === 'object' && d.rig, rig = given ? d.rig : mk(typeof d === 'object' ? d.id || 'ido' : d, {});
      this.driver = { id: typeof d === 'object' ? d.id || 'ido' : d, rig, mine: !given, prev: { parent: rig.group.parent, pos: rig.group.position.clone(), rot: rig.group.rotation.y, vis: rig.group.visible, cast: rig.mesh ? rig.mesh.castShadow : false, recv: rig.mesh ? rig.mesh.receiveShadow : false } };
      if (rig.group.parent) rig.group.parent.remove(rig.group);
      this.scene.add(rig.group); rig.group.visible = true;
    }
  },

  /* ======================================================================= geometry builder
     Static geometry is accumulated per "layer|material" and merged into one mesh each. Layers: y yard + street, g ground
     floor (merged into y: neither is ever hidden), u upper floor, r roof. Boxes get world-planar UVs (textures tile in metres) and a baked face shade. */
  builder() {
    const T = this.H.T, acc = {}, cc = this._cc || (this._cc = new Map()), self = this;
    const lin = hex => { let c = cc.get(hex); if (!c) { c = new T.Color(hex).convertSRGBToLinear(); cc.set(hex, c); } return c; };
    // the ground floor and the yard are never hidden (only the upper floor + roof, in the overwatch view): one mesh per material for both
    const A = key => { if (key.charCodeAt(0) === 103) key = 'y' + key.slice(1); return acc[key] || (acc[key] = { p: [], n: [], u: [], c: [] }); };
    const F = [[1, 0, 0, [1, -1, 1, 1, -1, -1, 1, 1, -1, 1, 1, 1], 0.78], [-1, 0, 0, [-1, -1, -1, -1, -1, 1, -1, 1, 1, -1, 1, -1], 0.74], [0, 1, 0, [-1, 1, 1, 1, 1, 1, 1, 1, -1, -1, 1, -1], 1],
      [0, -1, 0, [-1, -1, -1, 1, -1, -1, 1, -1, 1, -1, -1, 1], 0.5], [0, 0, 1, [-1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1], 0.9], [0, 0, -1, [1, -1, -1, -1, -1, -1, -1, 1, -1, 1, 1, -1], 0.84]];
    const TRI = [0, 1, 2, 0, 2, 3];
    const b = {
      k: 1, acc,
      // box: centre x/z, bottom y; col hex; ry rotation about y
      bx(key, x, y, z, w, h, d, col, ry) {
        const a = A(key), c = lin(col), s = self.UVS[key.split('|')[1]] || 1, cs = ry ? Math.cos(ry) : 1, sn = ry ? Math.sin(ry) : 0, hw = w / 2, hh = h / 2, hd = d / 2, cy = y + hh, kk = this.k;
        for (let f = 0; f < 6; f++) {
          const fc = F[f], v = fc[3], sh = fc[4] * kk, nx = fc[0] * cs + fc[2] * sn, nz = -fc[0] * sn + fc[2] * cs;
          for (let i = 0; i < 6; i++) {
            const j = TRI[i] * 3, lx = v[j] * hw, ly = v[j + 1] * hh, lz = v[j + 2] * hd;
            a.p.push(x + lx * cs + lz * sn, cy + ly, z - lx * sn + lz * cs); a.n.push(nx, fc[1], nz); a.c.push(c.r * sh, c.g * sh, c.b * sh);
            if (f < 2) a.u.push((z + lz) * s, (cy + ly) * s); else if (f < 4) a.u.push((x + lx) * s, (z + lz) * s); else a.u.push((x + lx) * s, (cy + ly) * s);
          }
        }
      },
      bb(key, x0, y0, z0, x1, y1, z1, col) { this.bx(key, (x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, col); },
      // cylinder / cone (r2 = top radius) along ax ('y' default, 'x', 'z'); x,y,z = centre of the base
      cy(key, x, y, z, r, h, col, seg, r2, ax) {
        const a = A(key), c = lin(col), kk = this.k; seg = seg || 10; if (r2 === undefined) r2 = r;
        const put = (lx, ly, lz, nx, ny, nz, sh) => {
          if (ax === 'x') { a.p.push(x + ly, y - lx, z + lz); a.n.push(ny, -nx, nz); } else if (ax === 'z') { a.p.push(x + lx, y - lz, z + ly); a.n.push(nx, -nz, ny); } else { a.p.push(x + lx, y + ly, z + lz); a.n.push(nx, ny, nz); }
          a.c.push(c.r * sh * kk, c.g * sh * kk, c.b * sh * kk); a.u.push(lx + lz, ly);
        };
        for (let i = 0; i < seg; i++) {
          const a0 = i / seg * 6.2832, a1 = (i + 1) / seg * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), sh0 = 0.72 + 0.2 * s0, sh1 = 0.72 + 0.2 * s1;
          put(c0 * r, 0, s0 * r, c0, 0, s0, sh0); put(c0 * r2, h, s0 * r2, c0, 0, s0, sh0); put(c1 * r2, h, s1 * r2, c1, 0, s1, sh1);
          put(c0 * r, 0, s0 * r, c0, 0, s0, sh0); put(c1 * r2, h, s1 * r2, c1, 0, s1, sh1); put(c1 * r, 0, s1 * r, c1, 0, s1, sh1);
          if (r2 > 0.001) { put(0, h, 0, 0, 1, 0, 1); put(c1 * r2, h, s1 * r2, 0, 1, 0, 1); put(c0 * r2, h, s0 * r2, 0, 1, 0, 1); }
        }
      },
      // low-poly ellipsoid (bushes, tree crowns, cushions)
      sp(key, x, y, z, rx, ry, rz, col, jit) {
        const a = A(key), c = lin(col), kk = this.k, NL = 5, NS = 8, R = self._R;
        const P = (la, lo) => { const cl = Math.cos(la), j = 1 + (jit ? (Math.sin(la * 7.3 + lo * 5.1) * jit) : 0); return [Math.cos(lo) * cl * j, Math.sin(la) * j, Math.sin(lo) * cl * j]; };
        const put = q => { a.p.push(x + q[0] * rx, y + q[1] * ry, z + q[2] * rz); a.n.push(q[0], q[1], q[2]); const sh = (0.62 + 0.38 * Math.max(0, q[1] * 0.8 + 0.3)) * kk; a.c.push(c.r * sh, c.g * sh, c.b * sh); a.u.push(q[0] * 2 + q[2], q[1] * 2); };
        for (let i = 0; i < NL; i++) for (let j = 0; j < NS; j++) {
          const la0 = -1.5708 + i / NL * 3.1416, la1 = -1.5708 + (i + 1) / NL * 3.1416, lo0 = j / NS * 6.2832, lo1 = (j + 1) / NS * 6.2832;
          const p00 = P(la0, lo0), p01 = P(la0, lo1), p10 = P(la1, lo0), p11 = P(la1, lo1);
          put(p00); put(p10); put(p11); put(p00); put(p11); put(p01);
        }
      },
      // upright quad facing +z (rotated by ry) with explicit UVs [u0, v0, u1, v1] — prints, screens, labels
      qd(key, x, y, z, w, h, ry, uv, col) {
        const a = A(key), c = lin(col === undefined ? 0xffffff : col), kk = this.k, cs = Math.cos(ry || 0), sn = Math.sin(ry || 0), hw = w / 2, hh = h / 2; uv = uv || [0, 0, 1, 1];
        const V = [[-hw, -hh, uv[0], uv[1]], [hw, -hh, uv[2], uv[1]], [hw, hh, uv[2], uv[3]], [-hw, hh, uv[0], uv[3]]];
        for (const i of TRI) { const q = V[i]; a.p.push(x + q[0] * cs, y + q[1], z - q[0] * sn); a.n.push(sn, 0, cs); a.c.push(c.r * kk, c.g * kk, c.b * kk); a.u.push(q[2], q[3]); }
      },
      // flat quad on the floor (rugs, decals, light pools): UV 0..1 across it (or an atlas rect)
      fq(key, x0, z0, x1, z1, y, col, uv) {
        const a = A(key), c = lin(col === undefined ? 0xffffff : col), kk = this.k; uv = uv || [0, 0, 1, 1];
        const V = [[x0, z1, uv[0], uv[1]], [x1, z1, uv[2], uv[1]], [x1, z0, uv[2], uv[3]], [x0, z0, uv[0], uv[3]]];
        for (const i of TRI) { const q = V[i]; a.p.push(q[0], y, q[1]); a.n.push(0, 1, 0); a.c.push(c.r * kk, c.g * kk, c.b * kk); a.u.push(q[2], q[3]); }
      },
      // any flat quad (4 points, counter-clockwise seen from its front), UV 0..1 across it
      q4(key, P4, col) {
        const a = A(key), c = lin(col === undefined ? 0xffffff : col), kk = this.k, U = [[0, 0], [1, 0], [1, 1], [0, 1]];
        for (const i of TRI) { const q = P4[i]; a.p.push(q[0], q[1], q[2]); a.n.push(0, 1, 0); a.c.push(c.r * kk, c.g * kk, c.b * kk); a.u.push(U[i][0], U[i][1]); }
      },
      // append another builder's vertices (a prop built at the origin), turned by ry and moved to x, y, z -> [first vertex, count]
      put(key, s, x, y, z, ry) {
        const a = A(key), st = a.p.length / 3, cs = Math.cos(ry || 0), sn = Math.sin(ry || 0), P = s.p, N = s.n;
        for (let i = 0; i < P.length; i += 3) { const px = P[i], pz = P[i + 2], nx = N[i], nz = N[i + 2]; a.p.push(x + px * cs + pz * sn, y + P[i + 1], z - px * sn + pz * cs); a.n.push(nx * cs + nz * sn, N[i + 1], -nx * sn + nz * cs); }
        for (const v of s.u) a.u.push(v); for (const v of s.c) a.c.push(v);
        return [st, P.length / 3];
      },
      // -> meshes. Props: one Group, a mesh per material. The static world (groups): ONE mesh per material for all the layers, its
      // vertices in layer order y (yard + ground floor), u (upper floor), r (roof); the overwatch view hides the upper floor / the roof
      // with the draw range (ovView). self._fl['layer|mat'] = { m, base } says where each layer's vertices start.
      flush(groups) {
        const out = groups ? null : new T.Group(), mk = (mat, name, P, N, U, Cc) => {
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
          g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3));
          const m = new T.Mesh(g, self.M[mat]); m.userData.hs = true; m.name = 'hs-' + name;
          const soft = ['gl', 'emi', 'artE', 'water', 'glow', 'pwr', 'pwrG', 'pwrA', 'moonP', 'wash'].indexOf(mat) >= 0;
          m.castShadow = !soft && mat !== 'pud' && self.q !== 'low'; m.receiveShadow = !soft && self.q !== 'low'; if (['gl', 'water', 'glow', 'pwrG', 'moonP', 'wash'].indexOf(mat) >= 0) m.renderOrder = 2;
          if (mat === 'moonP') self._moonP = (self._moonP || []).concat([m]);
          return m;
        };
        if (!groups) {
          for (const key in acc) { const a = acc[key], k = key.split('|'); if (a.p.length && self.M[k[1]]) out.add(mk(k[1], key, a.p, a.n, a.u, a.c)); delete acc[key]; }
          return out;
        }
        const byMat = {};
        for (const key in acc) { const k = key.split('|'); if (acc[key].p.length && self.M[k[1]]) (byMat[k[1]] || (byMat[k[1]] = {}))[k[0]] = acc[key]; delete acc[key]; }
        self._fl = self._fl || {}; self._layM = self._layM || [];
        for (const mat in byMat) {
          const Ls = byMat[mat], P = [], N = [], U = [], Cc = [], lay = [0, 0, 0];
          ['y', 'u', 'r'].forEach((l, i) => { const a = Ls[l]; if (!a) return; self._fl[l + '|' + mat] = { base: P.length / 3 }; lay[i] = a.p.length / 3;
            for (const v of a.p) P.push(v); for (const v of a.n) N.push(v); for (const v of a.u) U.push(v); for (const v of a.c) Cc.push(v); });
          const m = mk(mat, mat, P, N, U, Cc); m.userData.lay = lay; groups.y.add(m); self._layM.push(m);
          for (const l of ['y', 'u', 'r']) if (self._fl[l + '|' + mat] && !self._fl[l + '|' + mat].m) self._fl[l + '|' + mat].m = m;
        }
        return out;
      },
    };
    return b;
  },
  UVS: { stucco: 0.5, tile: 0.625, wood: 0.83, grass: 0.5, paver: 1, hedge: 0.7 },

  /* ---------------------------------------------------------------- textures + materials */
  mats(T) {
    const H = this.H, own = x => this.own(x), aniso = Math.min(8, (H.renderer.capabilities.getMaxAnisotropy && H.renderer.capabilities.getMaxAnisotropy()) || 4), R = HX.rng(771);
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
    const tx = (c, rep) => { const x = own(new T.CanvasTexture(c)); x.encoding = T.sRGBEncoding; x.anisotropy = aniso; if (rep !== false) x.wrapS = x.wrapT = T.RepeatWrapping; return x; };
    const speck = (g, w, h, n, cols, a0, a1, s0, s1) => { for (let i = 0; i < n; i++) { g.globalAlpha = a0 + R() * (a1 - a0); g.fillStyle = cols[(R() * cols.length) | 0]; const s = s0 + R() * (s1 - s0); g.fillRect(R() * w, R() * h, s, s); } g.globalAlpha = 1; };
    const X = {};
    { const [c, g] = cv(256, 256); g.fillStyle = '#e9e6de'; g.fillRect(0, 0, 256, 256); speck(g, 256, 256, 5200, ['#ffffff', '#cfcabd', '#b9b3a4', '#f4f1ea'], 0.05, 0.16, 1, 3); speck(g, 256, 256, 26, ['#a9a294'], 0.03, 0.07, 14, 40); X.stucco = tx(c); }
    { const [c, g] = cv(256, 256); g.fillStyle = '#c9c3b8'; g.fillRect(0, 0, 256, 256); speck(g, 256, 256, 700, ['#d8d2c8', '#b8b1a5', '#e2ddd4'], 0.05, 0.14, 6, 30); g.fillStyle = '#7b756b'; for (const p of [0, 128]) { g.fillRect(p, 0, 2, 256); g.fillRect(0, p, 256, 2); } X.tile = tx(c); }
    { const [c, g] = cv(256, 256); for (let r = 0; r < 4; r++) { let x = -((r * 97) % 140); while (x < 256) { const w = 110 + R() * 70, v = 0.82 + R() * 0.3; g.fillStyle = `rgb(${150 * v | 0},${112 * v | 0},${74 * v | 0})`; g.fillRect(x, r * 64, w - 1, 63); g.fillStyle = 'rgba(40,24,10,.5)'; g.fillRect(x + w - 1, r * 64, 1, 64); x += w; } g.fillStyle = 'rgba(30,18,8,.55)'; g.fillRect(0, r * 64 + 63, 256, 1); }
      g.strokeStyle = 'rgba(60,36,14,.16)'; for (let i = 0; i < 90; i++) { const y = R() * 256; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + R() * 5 - 2, 170, y + R() * 5 - 2, 256, y + R() * 3); g.stroke(); } X.wood = tx(c); }
    { const [c, g] = cv(128, 128); g.fillStyle = '#6a9a60'; g.fillRect(0, 0, 128, 128); speck(g, 128, 128, 3200, ['#84b276', '#52805a', '#9cc28c', '#46704e'], 0.2, 0.55, 1, 2.4); X.grass = tx(c); }
    { const [c, g] = cv(128, 128); g.fillStyle = '#6e665e'; g.fillRect(0, 0, 128, 128); const cols = ['#b3a698', '#a4978a', '#bfb3a6', '#ac8f80']; for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { g.fillStyle = cols[(R() * 4) | 0]; g.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14); if (i === 3 && j % 2) g.fillRect(1 - 16, j * 16 + 1, 30, 14); } speck(g, 128, 128, 500, ['#000', '#fff'], 0.03, 0.08, 1, 3); X.paver = tx(c); }
    { const [c, g] = cv(128, 128); g.fillStyle = '#3d6a36'; g.fillRect(0, 0, 128, 128); speck(g, 128, 128, 900, ['#5c9450', '#2b4f27', '#6fa85e', '#244422'], 0.35, 0.8, 3, 7); X.hedge = tx(c); }
    { const [c, g] = cv(128, 128); g.fillStyle = '#b9b4ab'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#7a7268'; g.lineWidth = 5; g.strokeRect(7, 7, 114, 114); g.lineWidth = 1.5; g.strokeRect(15, 15, 98, 98);
      g.fillStyle = '#8b8378'; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = 28 + i * 24, y = 28 + j * 24; g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 8, y); g.lineTo(x, y + 8); g.lineTo(x - 8, y); g.fill(); } speck(g, 128, 128, 900, ['#fff', '#000'], 0.03, 0.09, 1, 2); X.rug = tx(c, false); }
    { const [c, g] = cv(128, 128); g.fillStyle = '#5fc6de'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(235,255,255,.75)'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { const x = R() * 128, y = R() * 128; g.beginPath(); for (let k = 0; k < 3; k++) for (const [ox, oy] of [[0, 0], [128, 0], [-128, 0], [0, 128], [0, -128]]) { g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + 14, y + oy + (i % 2 ? 9 : -9), x + ox + 26, y + oy + (i % 3 - 1) * 5); } g.stroke(); } X.water = tx(c); }
    { const [c, g] = cv(64, 64); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); X.glow = tx(c, false); }
    { const [c, g] = cv(64, 64); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 29, 0, 6.2832); g.stroke(); X.ring = tx(c, false); }
    { const [c, g] = cv(64, 64); g.fillStyle = '#fff'; g.font = '900 44px Rubik, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Z', 32, 34); X.zz = tx(c, false); }
    { const [c, g] = cv(64, 64); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 2); g.lineTo(35, 29); g.lineTo(62, 32); g.lineTo(35, 35); g.lineTo(32, 62); g.lineTo(29, 35); g.lineTo(2, 32); g.lineTo(29, 29); g.fill(); X.glint = tx(c, false); }
    // ---- the art atlas: prints, screens, labels (all invented) ----
    const [ac, g] = cv(1024, 1024), P = {}; this.P = P;
    const pan = (name, x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore(); P[name] = [x / 1024, 1 - (y + h) / 1024, (x + w) / 1024, 1 - y / 1024]; };
    const txt = (s, x, y, font, col, al) => { g.font = font; g.fillStyle = col; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
    g.fillStyle = '#888'; g.fillRect(0, 0, 1024, 1024);
    pan('moon', 0, 0, 512, 384, (w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#120a2e'); gr.addColorStop(1, '#3a1458'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.6})`; g.fillRect(R() * w, R() * h * 0.7, 2, 2); }
      g.fillStyle = '#f3e7b6'; g.beginPath(); g.arc(400, 92, 62, 0, 6.2832); g.fill(); g.fillStyle = 'rgba(160,140,90,.35)'; for (const [cx, cy, r] of [[380, 80, 12], [420, 110, 16], [404, 60, 8]]) { g.beginPath(); g.arc(cx, cy, r, 0, 6.2832); g.fill(); }
      let px = 30, py = 330; for (let i = 0; i < 11; i++) { const up = i !== 4 && i !== 7, hh = 18 + R() * 30; g.fillStyle = up ? '#34e07a' : '#ff5468'; py += up ? -hh * 0.62 : hh * 0.4; g.fillRect(px, py, 16, hh); g.fillRect(px + 7, py - 9, 2, hh + 18); px += 27; }
      g.save(); g.translate(318, 150); g.rotate(-0.72); g.fillStyle = '#ecebf2'; g.fillRect(-12, -40, 24, 62); g.beginPath(); g.moveTo(-12, -40); g.lineTo(0, -66); g.lineTo(12, -40); g.fill(); g.fillStyle = '#ff5468'; g.fillRect(-20, 6, 8, 20); g.fillRect(12, 6, 8, 20); g.fillStyle = '#ffb53a'; g.beginPath(); g.moveTo(-9, 22); g.lineTo(0, 58); g.lineTo(9, 22); g.fill(); g.restore();
      txt('TO THE MOON', 256, 348, '900 46px Arial Black, Arial, sans-serif', '#ffffff'); txt('SAMICOIN', 96, 36, '700 20px Arial, sans-serif', '#f3d26a'); });
    pan('logo', 512, 0, 256, 256, (w, h) => { g.fillStyle = '#15171c'; g.fillRect(0, 0, w, h); const gr = g.createRadialGradient(118, 96, 8, 128, 108, 82); gr.addColorStop(0, '#fff1b0'); gr.addColorStop(1, '#c8962a'); g.fillStyle = gr; g.beginPath(); g.arc(128, 108, 78, 0, 6.2832); g.fill(); g.strokeStyle = '#8a641a'; g.lineWidth = 5; g.beginPath(); g.arc(128, 108, 64, 0, 6.2832); g.stroke(); txt('S', 128, 112, '900 96px Arial Black, Arial, sans-serif', '#7a560f'); txt('HODL', 128, 222, '900 40px Arial Black, Arial, sans-serif', '#f3d26a'); });
    pan('board', 512, 256, 512, 256, (w, h) => { g.fillStyle = '#f2f3f1'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9aa0a6'; g.lineWidth = 8; g.strokeRect(0, 0, w, h); txt('ROADMAP', 100, 34, '700 30px Arial, sans-serif', '#1d4fa8');
      const st = ['Q1: קהילה', 'Q2: הייפ', 'Q3: ???', 'Q4: למבו']; st.forEach((s, i) => { txt(s, 76 + i * 122, 96, '700 22px Arial, sans-serif', i === 2 ? '#c22' : '#222'); if (i < 3) { g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); g.moveTo(124 + i * 122, 96); g.lineTo(150 + i * 122, 96); g.stroke(); } });
      g.strokeStyle = '#1a9a4a'; g.lineWidth = 5; g.beginPath(); g.moveTo(40, 226); g.lineTo(120, 200); g.lineTo(170, 210); g.lineTo(260, 150); g.lineTo(300, 135); g.stroke(); g.strokeStyle = '#d22'; g.beginPath(); g.moveTo(300, 135); g.lineTo(330, 236); g.stroke(); txt('רק זמני!!', 410, 190, '700 30px Arial, sans-serif', '#d22'); });
    pan('chart', 0, 384, 384, 224, (w, h) => { g.fillStyle = '#070b12'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(80,110,150,.25)'; g.lineWidth = 1; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * 48, 0); g.lineTo(i * 48, h); g.moveTo(0, i * 28); g.lineTo(w, i * 28); g.stroke(); }
      g.strokeStyle = '#ff4860'; g.lineWidth = 3; g.beginPath(); let y = 40; g.moveTo(0, y); for (let x = 8; x < w; x += 8) { y += x < 120 ? (R() - 0.6) * 10 : (R() - 0.25) * 9; y = HX.clamp(y, 14, 205); g.lineTo(x, y); } g.stroke(); txt('SAMI  −99.8%', 250, 30, '700 26px Arial, sans-serif', '#ff4860'); });
    pan('clock', 384, 384, 128, 64, (w, h) => { g.fillStyle = '#060606'; g.fillRect(0, 0, w, h); txt('03:07', 64, 34, '700 44px Courier New, monospace', '#ff2a1c'); });
    pan('plaque', 384, 448, 128, 96, (w, h) => { g.fillStyle = '#1c3d70'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); txt('7', 64, 38, '900 52px Arial, sans-serif', '#fff'); txt('סמטת המטבע', 64, 78, '700 17px Arial, sans-serif', '#fff'); });
    pan('grind', 0, 608, 256, 320, (w, h) => { g.fillStyle = '#101010'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff7a1a'; g.fillRect(18, 18, w - 36, 6); g.fillRect(18, h - 24, w - 36, 6); txt('RISE', 128, 96, '900 80px Arial Black, Arial, sans-serif', '#fff'); txt('&', 128, 160, '900 56px Arial Black, Arial, sans-serif', '#ff7a1a'); txt('GRIND', 128, 232, '900 68px Arial Black, Arial, sans-serif', '#fff'); });
    pan('cert', 256, 608, 256, 192, (w, h) => { g.fillStyle = '#f1e8d0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b08a3a'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); txt('תעודת הוקרה', 128, 48, '700 26px Arial, sans-serif', '#3a2c10'); txt('יזם השנה', 128, 92, '900 34px Arial, sans-serif', '#8a5a10'); txt('מוענק על ידי: סמי', 128, 132, '400 16px Arial, sans-serif', '#3a2c10'); g.fillStyle = '#c22'; g.beginPath(); g.arc(206, 154, 16, 0, 6.2832); g.fill(); });
    pan('pizza', 512, 512, 192, 192, (w, h) => { g.fillStyle = '#c9a66e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b02a22'; g.lineWidth = 6; g.beginPath(); g.arc(96, 84, 52, 0, 6.2832); g.stroke(); txt('פיצה ירח', 96, 86, '900 26px Arial, sans-serif', '#b02a22'); txt('חם · טרי · עגול', 96, 164, '700 15px Arial, sans-serif', '#7a4a22'); });
    pan('whey', 704, 512, 128, 192, (w, h) => { g.fillStyle = '#121212'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd21e'; g.fillRect(0, 40, w, 60); txt('MEGA', 64, 58, '900 26px Arial Black, Arial, sans-serif', '#111'); txt('WHEY', 64, 84, '900 26px Arial Black, Arial, sans-serif', '#111'); txt('5 KG', 64, 136, '900 30px Arial, sans-serif', '#ffd21e'); txt('וניל־בוטנים', 64, 170, '700 14px Arial, sans-serif', '#ddd'); });
    pan('mat', 832, 512, 192, 96, (w, h) => { g.fillStyle = '#6b4a2c'; g.fillRect(0, 0, w, h); speck(g, w, h, 500, ['#8a6238', '#4a321c'], 0.3, 0.6, 1, 3); txt('ברוכים הבאים', 96, 50, '900 24px Arial, sans-serif', '#1a120a'); });
    pan('merch', 832, 608, 192, 128, (w, h) => { g.fillStyle = '#b89462'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, 56, w, 14); txt('SAMICOIN', 96, 30, '900 26px Arial, sans-serif', '#3a2a12'); txt('MERCH · 500 יח׳', 96, 100, '700 16px Arial, sans-serif', '#3a2a12'); });
    pan('books', 512, 704, 320, 96, (w, h) => { let x = 0; const cols = ['#8a2f2a', '#26466e', '#d8c27a', '#2f6a4a', '#1c1c20', '#b4532a', '#e8e4da', '#5a3a7a']; while (x < w) { const bw = 12 + R() * 16; g.fillStyle = cols[(R() * cols.length) | 0]; g.fillRect(x, R() * 14, bw - 1, h); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 3, 30 + R() * 20, bw - 7, 3); x += bw; } });
    pan('fridge', 256, 800, 256, 224, (w, h) => { g.fillStyle = '#b9bdc2'; g.fillRect(0, 0, w, h); const cols = ['#e33', '#3a7', '#f5c518', '#39f', '#fff', '#f7a']; for (let i = 0; i < 9; i++) { g.save(); g.translate(30 + R() * 190, 24 + R() * 170); g.rotate((R() - 0.5) * 0.5); g.fillStyle = cols[i % 6]; g.fillRect(-16, -12, 32 + R() * 14, 24 + R() * 10); g.restore(); } g.fillStyle = '#fffbe8'; g.fillRect(150, 110, 70, 90); for (let i = 0; i < 6; i++) { g.fillStyle = '#556'; g.fillRect(158, 122 + i * 12, 30 + R() * 26, 2); } });
    pan('nosig', 512, 800, 256, 160, (w, h) => { g.fillStyle = '#05070c'; g.fillRect(0, 0, w, h); txt('NO SIGNAL', 128, 80, '700 22px Arial, sans-serif', '#2a3b5a'); });
    pan('gg', 768, 800, 256, 224, (w, h) => { g.fillStyle = '#0c0620'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e04dff'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(128 + (i - 4) * 12, 120); g.lineTo(128 + (i - 4) * 60, h); g.stroke(); g.beginPath(); g.moveTo(0, 120 + i * i * 2.2); g.lineTo(w, 120 + i * i * 2.2); g.stroke(); } txt('GG', 128, 66, '900 86px Arial Black, Arial, sans-serif', '#3ff0ff'); });
    pan('sign', 0, 928, 256, 96, (w, h) => { g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#c22'; g.fillRect(0, 0, w, 10); txt('זהירות! כלב מתוק', 128, 40, '900 24px Arial, sans-serif', '#222'); txt('(אבל נובח)', 128, 72, '700 18px Arial, sans-serif', '#555'); });
    // the neighbours' windows at 2 a.m.: a lamp behind a curtain, light through blinds, a TV in a dark room; a coin-chart print
    pan('winlit', 768, 0, 128, 128, (w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffd9a0'); gr.addColorStop(1, '#c9712c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(110,52,18,.85)'; for (let i = 0; i < 5; i++) g.fillRect(i * 9, 0, 6, h); g.fillStyle = 'rgba(90,40,12,.6)'; g.fillRect(84, 0, 44, h); g.fillStyle = 'rgba(60,30,10,.9)'; g.fillRect(0, 0, w, 6); g.fillRect(60, 6, 3, h); });
    pan('winblind', 896, 0, 128, 128, (w, h) => { g.fillStyle = '#2a1a0c'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(255,196,120,' + (0.55 + 0.35 * Math.sin(y * 0.05)) + ')'; g.fillRect(0, y, w, 4); } });
    pan('wintv', 768, 128, 128, 128, (w, h) => { g.fillStyle = '#0a1024'; g.fillRect(0, 0, w, h); const gr = g.createRadialGradient(64, 54, 4, 64, 54, 80); gr.addColorStop(0, '#7f9cff'); gr.addColorStop(1, 'rgba(30,50,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#05070e'; g.beginPath(); g.ellipse(64, 128, 70, 40, 0, Math.PI, 0); g.fill(); g.beginPath(); g.arc(46, 84, 12, 0, 6.2832); g.fill(); });
    pan('coins', 896, 128, 128, 128, (w, h) => { g.fillStyle = '#0d0f14'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a2f3a'; g.lineWidth = 1; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(0, i * 16); g.lineTo(w, i * 16); g.stroke(); }
      let y = 96; for (let x = 8; x < 120; x += 9) { const up = R() < 0.55, hh = 6 + R() * 18; g.fillStyle = up ? '#2ee07a' : '#ff4a5e'; y += up ? -hh * 0.5 : hh * 0.4; y = HX.clamp(y, 20, 112); g.fillRect(x, y, 6, hh); g.fillRect(x + 2.5, y - 5, 1, hh + 10); } txt('BTC/SAMI', 40, 12, '700 13px Arial, sans-serif', '#d8dce6'); });
    X.atlas = tx(ac, false);
    this.X = X;
    const env = this.makeEnv(T), envX = this.envX = this.makeEnvExt(T), S = o => own(new T.MeshStandardMaterial(o)), B = o => own(new T.MeshBasicMaterial(o));
    this.M = {
      stucco: S({ map: X.stucco, vertexColors: true, roughness: 0.95, metalness: 0 }),
      tile: S({ map: X.tile, vertexColors: true, roughness: 0.18, metalness: 0, envMap: env, envMapIntensity: 0.55 }),
      wood: S({ map: X.wood, vertexColors: true, roughness: 0.48, metalness: 0, envMap: env, envMapIntensity: 0.22 }),
      grass: S({ map: X.grass, vertexColors: true, roughness: 0.78, metalness: 0, envMap: envX, envMapIntensity: 0.18 }),     // dew
      paver: S({ map: X.paver, vertexColors: true, roughness: 0.46, metalness: 0, envMap: envX, envMapIntensity: 0.5 }),      // damp pavers
      hedge: S({ map: X.hedge, vertexColors: true, roughness: 1, metalness: 0 }),
      rug: S({ map: X.rug, vertexColors: true, roughness: 1, metalness: 0 }),
      vc: S({ vertexColors: true, roughness: 0.85, metalness: 0 }),
      vcg: S({ vertexColors: true, roughness: 0.24, metalness: 0.7, envMap: env, envMapIntensity: 0.9 }),
      gl: S({ color: 0x0b131d, roughness: 0.04, metalness: 0.9, envMap: envX, envMapIntensity: 1.6, transparent: true, opacity: 0.5, depthWrite: false }),
      emi: B({ vertexColors: true }),
      art: S({ map: X.atlas, vertexColors: true, roughness: 0.7, metalness: 0 }),
      artE: B({ map: X.atlas, vertexColors: true }),
      water: S({ map: X.water, color: 0x2aa6c6, emissive: 0x1a9cc4, emissiveMap: X.water, emissiveIntensity: 1.25, roughness: 0.05, metalness: 0.2, envMap: envX, envMapIntensity: 1.0, transparent: true, opacity: 0.88 }),
      glow: B({ map: X.glow, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.5 }),
    };
    X.water.repeat.set(1, 1);
  },
  makeEnv(T) {
    const H = this.H, pm = new T.PMREMGenerator(H.renderer), es = new T.Scene(), tmp = [];
    es.background = new T.Color(0x04060a);
    const add = (w, h, col, x, y, z, rx, ry) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide })); p.position.set(x, y, z); p.rotation.set(rx || 0, ry || 0, 0); es.add(p); tmp.push(p); };
    add(30, 30, 0x0a0c12, 0, -2, 0, -Math.PI / 2); add(30, 30, 0x101622, 0, 5, 0, Math.PI / 2);
    add(5, 3, 0x34446e, 0, 1.5, -9, 0, 0); add(3, 2.4, 0x223258, 9, 1.4, 0, 0, -Math.PI / 2); add(2.2, 1.2, 0x5a34b8, -9, 1.2, 2, 0, Math.PI / 2); add(1.2, 2, 0x6a4a30, 3, 1.6, 9, 0, Math.PI);
    const rt = pm.fromScene(es, 0.03); pm.dispose();
    for (const m of tmp) { m.geometry.dispose(); m.material.dispose(); }
    this.own(rt);
    return rt.texture;
  },
  // the night outside as a reflection map: a dark dome, the moon, the sodium lamps, the city glow low on the horizon
  makeEnvExt(T) {
    const H = this.H, pm = new T.PMREMGenerator(H.renderer), es = new T.Scene(), tmp = [], MO = this.MOON;
    es.background = new T.Color(0x04060c);
    const add = (w, h, col, x, y, z) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); es.add(p); tmp.push(p); };
    add(40, 40, 0x0e1626, 0, 9, 0); add(40, 40, 0x050608, 0, -6, 0);
    for (const [x, z] of [[0, -14], [0, 14], [-14, 0], [14, 0]]) add(28, 2.2, 0x2a2026, x, 0.6, z);   // the city's glow at the horizon
    add(2.2, 2.2, 0xb8c8f0, MO.x * 12, MO.y * 12, MO.z * 12);
    add(1.4, 0.6, 0xffa040, -7, 4.5, 6); add(1.4, 0.6, 0xff9a3a, 9, 4.5, 6); add(1.0, 0.5, 0xff9a3a, 2, 4.5, -9);
    const rt = pm.fromScene(es, 0.02); pm.dispose();
    for (const m of tmp) { m.geometry.dispose(); m.material.dispose(); }
    this.own(rt);
    return rt.texture;
  },
  // the sky dome (equirect on the sphere's UVs): deep blue overhead, the city's orange glow at the horizon, the moon's halo,
  // a little cloud lit at the edges near the moon
  skyTex(T, cv, tx, R) {
    const W = 1024, Hh = 512, [c, g] = cv(W, Hh), MO = this.MOON;
    const gr = g.createLinearGradient(0, 0, 0, Hh);
    gr.addColorStop(0, '#020309'); gr.addColorStop(0.28, '#040812'); gr.addColorStop(0.43, '#0b1326'); gr.addColorStop(0.5, '#1d2034'); gr.addColorStop(0.535, '#12141e'); gr.addColorStop(1, '#06070a');
    g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    const hz = g.createLinearGradient(0, Hh * 0.38, 0, Hh * 0.505); hz.addColorStop(0, 'rgba(120,70,40,0)'); hz.addColorStop(1, 'rgba(128,76,46,0.42)'); g.fillStyle = hz; g.fillRect(0, Hh * 0.38, W, Hh * 0.13);
    const phi = Math.atan2(MO.z, -MO.x), u = ((phi / 6.2832) % 1 + 1) % 1, v = 1 - Math.acos(MO.y) / Math.PI, mx = u * W, my = (1 - v) * Hh;
    for (const ox of [0, -W, W]) { const mgl = g.createRadialGradient(mx + ox, my, 4, mx + ox, my, 240); mgl.addColorStop(0, 'rgba(150,175,230,0.4)'); mgl.addColorStop(0.3, 'rgba(70,95,150,0.16)'); mgl.addColorStop(1, 'rgba(30,40,70,0)'); g.fillStyle = mgl; g.fillRect(0, 0, W, Hh); }
    for (let i = 0; i < 60; i++) {
      const near = i < 30, cx = near ? mx + (R() - 0.5) * 460 : R() * W, cy = near ? my + (R() - 0.45) * 120 : Hh * (0.18 + R() * 0.3), rw = 34 + R() * 100, rh = 5 + R() * 13;
      const dm = Math.hypot(Math.min(Math.abs(cx - mx), W - Math.abs(cx - mx)) / W * 3, (cy - my) / Hh * 2), lit = Math.max(0, 1 - dm * 1.5);
      const col = lit > 0.05 ? `rgba(${100 + 100 * lit | 0},${110 + 105 * lit | 0},${140 + 95 * lit | 0},${0.2 + 0.42 * lit})` : `rgba(${40 + (cy > Hh * 0.4 ? 34 : 0)},${42 + (cy > Hh * 0.4 ? 16 : 0)},56,0.42)`;
      for (const ox of [0, -W, W]) { const x0 = cx + ox; if (x0 + rw < 0 || x0 - rw > W) continue; const rg = g.createRadialGradient(x0, cy, 0, x0, cy, rw); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(x0, cy); g.scale(1, rh / rw); g.fillStyle = rg; g.beginPath(); g.arc(0, 0, rw, 0, 6.2832); g.fill(); g.restore(); }
    }
    return tx(c, false);
  },
  // extra textures + materials on top of mats(): Jerusalem stone, the moon-window light pool, the sky
  mats2(T) {
    const own = x => this.own(x), R = HX.rng(913), X = this.X, M = this.M;
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
    const tx = (c, rep) => { const x = own(new T.CanvasTexture(c)); x.encoding = T.sRGBEncoding; if (rep !== false) x.wrapS = x.wrapT = T.RepeatWrapping; return x; };
    { const [c, g] = cv(128, 128); g.fillStyle = '#8f846f'; g.fillRect(0, 0, 128, 128); for (let j = 0; j < 4; j++) { let x = -(j % 2) * 22; while (x < 128) { const w = 30 + R() * 22, v = 0.85 + R() * 0.25; g.fillStyle = `rgb(${214 * v | 0},${198 * v | 0},${166 * v | 0})`; g.fillRect(x + 1, j * 32 + 1, w - 2, 30); x += w; } }
      for (let i = 0; i < 900; i++) { g.globalAlpha = 0.08 + R() * 0.12; g.fillStyle = R() < 0.5 ? '#fff' : '#6a5e48'; g.fillRect(R() * 128, R() * 128, 1 + R() * 2, 1 + R() * 2); } g.globalAlpha = 1; X.stone = tx(c); }
    { const [c, g] = cv(128, 128); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,.25)'); g.fillStyle = gr;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) g.fillRect(10 + i * 37, 10 + j * 56, 32, 50); g.filter = 'blur(3px)'; g.drawImage(c, 0, 0); X.win = tx(c, false); }
    X.sky = this.skyTex(T, cv, tx, R);
    { const [c, g] = cv(128, 64); g.fillStyle = '#7d7a74'; g.fillRect(0, 0, 128, 64); for (let i = 0; i < 1600; i++) { g.fillStyle = ['#8c8983', '#6c6964', '#9a968e', '#5d5b57'][(R() * 4) | 0]; g.fillRect(R() * 128, R() * 64, 2, 2); } X.gravel = tx(c); }
    { const [c, g] = cv(128, 128); g.fillStyle = '#2b2d31'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 2600; i++) { g.globalAlpha = 0.1 + R() * 0.25; g.fillStyle = R() < 0.5 ? '#45474c' : '#1c1d20'; g.fillRect(R() * 128, R() * 128, 1.5, 1.5); } g.globalAlpha = 1; X.asphalt = tx(c); }
    const S = o => own(new T.MeshStandardMaterial(o)), B = o => own(new T.MeshBasicMaterial(o));
    M.stone = S({ map: X.stone, vertexColors: true, roughness: 0.62, metalness: 0, envMap: this.envX, envMapIntensity: 0.3 });
    M.gravel = S({ map: X.gravel, vertexColors: true, roughness: 1, metalness: 0 });
    M.asphalt = S({ map: X.asphalt, vertexColors: true, roughness: 0.4, metalness: 0, envMap: this.envX, envMapIntensity: 0.75 });  // a damp road: the lamps smear on it
    M.moonP = B({ map: X.win, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.32, polygonOffset: true, polygonOffsetFactor: -2 });
    M.glow.polygonOffset = true; M.glow.polygonOffsetFactor = -2;
    this.UVS.stone = 0.9; this.UVS.gravel = 0.6; this.UVS.asphalt = 0.25;
    // overlays drawn on top of everything: noise rings, x-ray outlines, cones
    M.ring = B({ map: X.ring, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0.8 });
    M.cone = B({ color: 0xfff1d0, transparent: true, depthWrite: false, opacity: 0.07, blending: T.AdditiveBlending, side: T.DoubleSide });
    M.camCone = B({ color: 0xff3a3a, transparent: true, depthWrite: false, opacity: 0.16, side: T.DoubleSide });
    M.xray = B({ color: 0xff3048, transparent: true, depthTest: false, depthWrite: false, opacity: 0.8 });
    M.xrayDog = B({ color: 0xffa020, transparent: true, depthTest: false, depthWrite: false, opacity: 0.8 });
    M.glint = B({ map: X.glint, color: 0xfff3c8, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    M.zz = B({ map: X.zz, color: 0xbfd8ff, transparent: true, depthWrite: false, opacity: 0.8 });
    M.mark = B({ color: 0xff8a5c, transparent: true, depthWrite: false, opacity: 0.22, side: T.DoubleSide });
    // night dressing: the moon's face, lamp halos, facade up-light washes, the TV light under Sami's door, pool caustics
    { const [c, g] = cv(128, 128); const gr = g.createRadialGradient(56, 54, 6, 64, 64, 66); gr.addColorStop(0, '#fffdf2'); gr.addColorStop(0.8, '#ece6d2'); gr.addColorStop(1, '#c9c2ac'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      g.fillStyle = 'rgba(150,146,130,.45)'; for (const [x, y, r] of [[44, 46, 16], [70, 38, 11], [80, 70, 19], [50, 84, 10], [92, 50, 7]]) { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); } X.moon = tx(c, false); }
    { const [c, g] = cv(64, 128); for (let y = 0; y < 128; y++) { const t = 1 - y / 128, hw = 3 + 29 * Math.pow(t, 0.8), a = Math.pow(1 - t, 1.5) * 0.95 + 0.04; const lg = g.createLinearGradient(32 - hw, 0, 32 + hw, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, `rgba(255,255,255,${a})`); lg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = lg; g.fillRect(32 - hw, y, hw * 2, 1); }
      X.wash = tx(c, false); }
    { const [c, g] = cv(64, 32); const lg = g.createLinearGradient(0, 0, 64, 0); lg.addColorStop(0, 'rgba(255,255,255,1)'); lg.addColorStop(0.12, 'rgba(255,255,255,.55)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = lg; g.fillRect(0, 2, 64, 28);
      g.globalCompositeOperation = 'destination-in'; const vg = g.createLinearGradient(0, 0, 0, 32); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(0.25, 'rgba(0,0,0,1)'); vg.addColorStop(0.75, 'rgba(0,0,0,1)'); vg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = vg; g.fillRect(0, 0, 64, 32); X.leak = tx(c, false); }
    { const [c, g] = cv(128, 128); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.6; g.filter = 'blur(0.6px)';
      for (let i = 0; i < 30; i++) { const x = R() * 128, y = R() * 128, r = 8 + R() * 14; for (const ox of [0, -128, 128]) for (const oy of [0, -128, 128]) { g.beginPath(); for (let k = 0; k <= 20; k++) { const a = k / 20 * 6.2832, rr = r * (0.78 + 0.22 * Math.sin(a * 3 + i) + 0.1 * Math.sin(a * 5 + i * 2)); const px = x + ox + Math.cos(a) * rr, py = y + oy + Math.sin(a) * rr * 0.8; if (k) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); } }
      X.caus = tx(c); }
    M.halo = own(new T.SpriteMaterial({ map: X.glow, color: 0xffa24a, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.55 }));
    M.wash = B({ map: X.wash, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.75, polygonOffset: true, polygonOffsetFactor: -2 });
    M.leak = B({ map: X.leak, color: 0x7f9cff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.6, polygonOffset: true, polygonOffsetFactor: -3 });
    M.caus = B({ map: X.caus, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.26 });
    { const [c, g] = cv(128, 64); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 64); g.filter = 'blur(5px)'; g.fillStyle = '#fff';
      for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(22 + i * 14 + R() * 8, 32 + (R() - 0.5) * 14, 10 + R() * 12, 7 + R() * 8, R() * 3, 0, 6.2832); g.fill(); } X.pud = tx(c, false); }
    M.pud = S({ color: 0x07090c, roughness: 0.05, metalness: 0.15, envMap: this.envX, envMapIntensity: 1.7, alphaMap: X.pud, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  },

  /* ======================================================================= the level */
  build(T) {
    const H = this.H, C = this.C, sc = this.scene, low = this.q === 'low';
    this._env = null; this._wins = []; this._moonP = [];
    this.mats(T); this._env = this.M.tile.envMap; this.mats2(T);
    sc.fog = new T.FogExp2(0x080c18, 0.017);
    const G = { y: new T.Group(), g: new T.Group(), u: new T.Group(), r: new T.Group() }; this.G = G;
    for (const k in G) sc.add(G[k]);
    this.cols = [[], []]; this.doors = []; this.acts = []; this.creakZ = [];
    const b = this.builder(); this._b = b;
    const solid = (L, x0, z0, x1, z1, h, wall, glass) => { const c = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), h: h || 3, wall: !!wall, glass: !!glass, on: true }; this.cols[L].push(c); return c; };
    this.solid = solid;
    const IN = 0.5, OUT = 1;
    /* ---- walls: axis 'x' = runs along x at z = c; 'z' = runs along z at x = c. holes: [a0, a1, kind, sill, head] */
    const wall = (L, axis, c, a0, a1, holes, o) => {
      o = o || {}; const th = o.th || 0.16, y0 = L * C.FH + (o.y0 || 0), y1 = L * C.FH + (o.y1 || 2.8), lay = o.lay || (L ? 'u' : 'g'), col = o.col || 0xe8e4dc, key = lay + '|stucco';
      const box = (s, e, ya, yb, k2, cc) => { if (e - s < 0.005 || yb - ya < 0.005) return; if (axis === 'x') b.bx(k2 || key, (s + e) / 2, ya, c, e - s, yb - ya, th, cc || col); else b.bx(k2 || key, c, ya, (s + e) / 2, th, yb - ya, e - s, cc || col); };
      const coll = (s, e, gl) => axis === 'x' ? solid(L, s, c - th / 2, e, c + th / 2, 3, true, gl) : solid(L, c - th / 2, s, c + th / 2, e, 3, true, gl);
      const hs = (holes || []).slice().sort((p, q) => p[0] - q[0]);
      let s = a0;
      b.k = o.ext ? OUT : IN;
      for (const hl of hs) {
        box(s, hl[0], y0, y1); coll(s, hl[0]);
        const kind = hl[2], sill = hl[3] !== undefined ? hl[3] : 0.9, head = hl[4] !== undefined ? hl[4] : (kind === 'win' ? 2.2 : kind === 'arch' ? 2.45 : 2.15);
        if (kind === 'win') {
          box(hl[0], hl[1], y0, y0 + sill); coll(hl[0], hl[1], true); if (o.ext && o.out) this._wins.push([L, axis, c, hl[0], hl[1], sill, head, o.out]);
          const mid = (hl[0] + hl[1]) / 2, w = hl[1] - hl[0], hh = head - sill;
          b.k = 1;
          if (axis === 'x') { b.bx(lay + '|gl', mid, y0 + sill, c, w, hh, 0.03, 0xffffff); b.bx(lay + '|vcg', mid, y0 + sill - 0.03, c, w + 0.06, 0.05, th + 0.1, 0x3a3d42); b.bx(lay + '|vcg', mid, y0 + head, c, w, 0.05, th + 0.02, 0x3a3d42); b.bx(lay + '|vcg', mid, y0 + sill, c, 0.05, hh, th + 0.02, 0x3a3d42); }
          else { b.bx(lay + '|gl', c, y0 + sill, mid, 0.03, hh, w, 0xffffff); b.bx(lay + '|vcg', c, y0 + sill - 0.03, mid, th + 0.1, 0.05, w + 0.06, 0x3a3d42); b.bx(lay + '|vcg', c, y0 + head, mid, th + 0.02, 0.05, w, 0x3a3d42); b.bx(lay + '|vcg', c, y0 + sill, mid, th + 0.02, hh, 0.05, 0x3a3d42); }
          if (o.ext && o.out) { // the roller-shutter box over the window, the shutter part-way down (an Israeli classic)
            const dn = hl[5] !== undefined ? hl[5] : 0.25, sy = y0 + head, so = o.out * (th / 2 + 0.09);
            if (axis === 'x') { b.bx(lay + '|vc', mid, sy, c + so, w + 0.1, 0.22, 0.18, 0xd8d6d0); if (dn > 0) for (let i = 0; i < Math.round(hh * dn / 0.06); i++) b.bx(lay + '|vc', mid, sy - 0.06 * (i + 1), c + so * 0.8, w, 0.05, 0.03, i % 2 ? 0xc9c6be : 0xbebab1); }
            else { b.bx(lay + '|vc', c + so, sy, mid, 0.18, 0.22, w + 0.1, 0xd8d6d0); if (dn > 0) for (let i = 0; i < Math.round(hh * dn / 0.06); i++) b.bx(lay + '|vc', c + so * 0.8, sy - 0.06 * (i + 1), mid, 0.03, 0.05, w, i % 2 ? 0xc9c6be : 0xbebab1); }
          }
          b.k = o.ext ? OUT : IN;
          box(hl[0], hl[1], y0 + head, y1);
        } else if (kind === 'open') { /* full-height gap */ } else { box(hl[0], hl[1], y0 + head, y1); }
        s = hl[1];
      }
      box(s, a1, y0, y1); coll(s, a1);
      // skirting (interior walls) + the stone plinth outside
      if (o.sk !== false && !o.ext) { b.k = IN; let s2 = a0; for (const hl of hs) { if (hl[2] !== 'win') { box2(s2, hl[0]); s2 = hl[1]; } } box2(s2, a1); }
      function box2(p, q) { if (q - p < 0.02) return; if (axis === 'x') b.bx(lay + '|vc', (p + q) / 2, y0, c, q - p, 0.08, th + 0.024, 0xf2efe8); else b.bx(lay + '|vc', c, y0, (p + q) / 2, th + 0.024, 0.08, q - p, 0xf2efe8); }
      if (o.ext && o.out && L === 0) { b.k = OUT; let s2 = a0; for (const hl of hs) { if (hl[2] !== 'win') { stoneP(s2, hl[0]); s2 = hl[1]; } else { stoneP(s2, hl[1]); s2 = hl[1]; } } stoneP(s2, a1);
        function stoneP(p, q) { if (q - p < 0.02) return; const so = o.out * (th / 2 + 0.03); if (axis === 'x') b.bx('y|stone', (p + q) / 2, -0.05, c + so, q - p, 0.85, 0.06, 0xffffff); else b.bx('y|stone', c + so, -0.05, (p + q) / 2, 0.06, 0.85, q - p, 0xffffff); } }
      b.k = 1;
    };
    this._wall = wall;
    const X0 = C.HOUSE.x0, X1 = C.HOUSE.x1, Z0 = C.HOUSE.z0, Z1 = C.HOUSE.z1, ST = C.ST;
    /* ---------------- ground + street ---------------- */
    b.k = 1;
    { const LT = C.LOT, PL = C.POOL;   // the lawn, with the pool cut out of it (the water sits below the lawn's top)
      b.bb('y|grass', LT.x0, -0.06, LT.z0, LT.x1, -0.03, PL.z0, 0xffffff); b.bb('y|grass', LT.x0, -0.06, PL.z1, LT.x1, -0.03, LT.z1, 0xffffff);
      b.bb('y|grass', LT.x0, -0.06, PL.z0, PL.x0, -0.03, PL.z1, 0xffffff); b.bb('y|grass', PL.x1, -0.06, PL.z0, LT.x1, -0.03, PL.z1, 0xffffff); }
    b.bb('y|asphalt', -60, -0.1, 13.6, 60, -0.06, 21.4, 0x9a9a9a);
    for (let x = -58; x < 60; x += 6) b.bb('y|emi', x, -0.06, 17.44, x + 3, -0.055, 17.56, 0x5a5a50);        // dashed centre line
    b.bb('y|paver', -60, -0.06, 11.15, 60, 0.06, 13.45, 0xb8b2a8); b.bb('y|stone', -60, -0.1, 13.4, 60, 0.07, 13.62, 0xdddddd);  // sidewalk + curb
    b.bb('y|paver', -60, -0.06, 21.55, 60, 0.06, 24, 0xb8b2a8); b.bb('y|stone', -60, -0.1, 21.38, 60, 0.07, 21.6, 0xdddddd);
    // the houses across the street + both neighbours (dark silhouettes, a lit window or two)
    const hood = [[-30, 24.5, -16, 34, 6.4], [-14, 24.5, -2, 33, 7], [0.5, 24.5, 13, 33, 6.2], [15, 24.5, 30, 34, 6.8], [-30, -16, -16, 9, 6.6], [16, -18, 30, 9, 7], [-30, -32, 30, -20, 6.5]];
    for (const hh of hood) { b.bb('y|stucco', hh[0], 0, hh[1] + 1.6, hh[2], hh[4], hh[3], 0x9aa0a8); b.bb('y|vc', hh[0] - 0.2, hh[4], hh[1] + 1.4, hh[2] + 0.2, hh[4] + 0.25, hh[3] + 0.2, 0x5d5f63); }
    for (const hh of hood.slice(0, 4)) { b.bb('y|stone', hh[0], 0, hh[1], hh[2], 1.5, hh[1] + 0.3, 0xffffff); b.bb('y|hedge', hh[0] + 0.3, 1.5, hh[1] + 0.05, hh[2] - 0.3, 1.95, hh[1] + 0.45, 0xffffff); }
    this.hoodWindows(b, hood);
    b.bx('y|wood', this.YOAV.x, 0.4, this.YOAV.z + 0.1, 1.8, 0.06, 0.45, 0xffffff); for (const dx of [-0.75, 0.75]) b.bx('y|vcg', this.YOAV.x + dx, 0, this.YOAV.z + 0.1, 0.06, 0.4, 0.4, 0x3a3d42); b.bx('y|wood', this.YOAV.x, 0.5, this.YOAV.z + 0.36, 1.8, 0.4, 0.05, 0xffffff);
    // neighbour walls (tall, plastered, a hedge on top) around the lot
    b.k = 0.9;
    b.bb('y|stucco', C.LOT.x0 - 0.25, 0, C.LOT.z0, C.LOT.x0, 2.1, C.LOT.z1, 0xe2ddd2); b.bb('y|stucco', C.LOT.x1, 0, C.LOT.z0, C.LOT.x1 + 0.25, 2.1, C.LOT.z1, 0xe2ddd2);
    b.bb('y|stucco', C.LOT.x0, 0, C.LOT.z0 - 0.25, C.LOT.x1, 2.1, C.LOT.z0, 0xe2ddd2);
    for (const [x0, z0, x1, z1] of [[C.LOT.x0 - 0.3, C.LOT.z0, C.LOT.x0 + 0.1, C.LOT.z1], [C.LOT.x1 - 0.1, C.LOT.z0, C.LOT.x1 + 0.3, C.LOT.z1], [C.LOT.x0, C.LOT.z0 - 0.3, C.LOT.x1, C.LOT.z0 + 0.1]]) b.sp('y|hedge', (x0 + x1) / 2, 2.25, (z0 + z1) / 2, (x1 - x0) / 2 + 0.1, 0.35, (z1 - z0) / 2 + 0.1, 0xffffff, 0.12);
    solid(0, C.LOT.x0 - 0.3, C.LOT.z0, C.LOT.x0, C.LOT.z1, 2.2, true); solid(0, C.LOT.x1, C.LOT.z0, C.LOT.x1 + 0.3, C.LOT.z1, 2.2, true); solid(0, C.LOT.x0, C.LOT.z0 - 0.3, C.LOT.x1, C.LOT.z0, 2.2, true);
    // the street side: a low stone wall with a hedge on it, the pedestrian gate, the sliding driveway gate
    b.k = 1;
    const FZ = C.LOT.z1;
    for (const [a, c] of [[C.LOT.x0, -0.65], [0.65, 4]]) { b.bb('y|stone', a, 0, FZ - 0.25, c, 0.65, FZ + 0.15, 0xffffff); b.sp('y|hedge', (a + c) / 2, 1.05, FZ - 0.05, (c - a) / 2, 0.5, 0.42, 0xffffff, 0.14); solid(0, a, FZ - 0.4, c, FZ + 0.2, 1.6, true); }
    b.bb('y|stone', 9, 0, FZ - 0.25, C.LOT.x1, 0.65, FZ + 0.15, 0xffffff); b.sp('y|hedge', 11, 1.05, FZ - 0.05, 2, 0.5, 0.42, 0xffffff, 0.14); solid(0, 9, FZ - 0.4, C.LOT.x1, FZ + 0.2, 1.6, true);
    for (let x = 4.1; x < 9; x += 0.16) b.bb('y|vcg', x, 0.05, FZ - 0.08, x + 0.09, 1.7, FZ + 0.02, 0x2c2e32);
    b.bb('y|vcg', 4, 1.62, FZ - 0.1, 9, 1.72, FZ + 0.04, 0x2c2e32); b.bb('y|vcg', 4, 0.05, FZ - 0.1, 9, 0.15, FZ + 0.04, 0x2c2e32);
    solid(0, 4, FZ - 0.3, 9, FZ + 0.2, 1.7, true);
    for (const x of [-0.85, 0.85, 3.85, 9.2]) b.bx('y|stone', x, 0, FZ - 0.05, 0.4, 1.35, 0.45, 0xffffff);
    b.qd('y|art', -1.3, 1.05, FZ + 0.18, 0.62, 0.24, 0, this.P.sign); b.qd('y|art', 0.85, 1.05, FZ + 0.18, 0.3, 0.22, 0, this.P.plaque);
    b.bb('y|vc', -2.2, 0, FZ + 0.25, -1.75, 1.0, FZ + 0.6, 0x3c4046); b.bb('y|vc', -1.45, 0, FZ + 0.25, -1.0, 1.0, FZ + 0.6, 0x2f5a3a); // the bins
    solid(0, -2.25, FZ + 0.2, -0.95, FZ + 0.65, 1, false);
    /* ---------------- the yard ---------------- */
    // paths: the front path, the driveway, the patio, gravel along the sides
    b.bb('y|paver', -0.75, -0.04, Z1, 0.75, 0.01, FZ - 0.25, 0xffffff); b.bb('y|paver', 4, -0.04, Z1 + 0.2, 9, 0.01, FZ - 0.25, 0xd6d0c6);
    b.bb('y|paver', -8.6, -0.04, -9.6, 8.6, 0.01, Z0, 0xffffff);
    b.bb('y|gravel', X1, -0.035, -9.6, X1 + 1.3, 0.0, Z1 + 0.2, 0xffffff); b.bb('y|gravel', X0 - 1.3, -0.035, -9.6, X0, 0.0, Z1 + 0.2, 0xffffff);
    b.bb('y|paver', 0.75, -0.04, Z1, 4, 0.01, Z1 + 0.9, 0xffffff); b.bb('y|paver', -8.6, -0.04, Z1, -0.75, 0.01, Z1 + 0.7, 0xffffff);
    // the pool
    const P = C.POOL;
    b.bb('y|stone', P.x0 - 0.35, -0.03, P.z0 - 0.35, P.x1 + 0.35, 0.04, P.z0, 0xf4efe4); b.bb('y|stone', P.x0 - 0.35, -0.03, P.z1, P.x1 + 0.35, 0.04, P.z1 + 0.35, 0xf4efe4);
    b.bb('y|stone', P.x0 - 0.35, -0.03, P.z0, P.x0, 0.04, P.z1, 0xf4efe4); b.bb('y|stone', P.x1, -0.03, P.z0, P.x1 + 0.35, 0.04, P.z1, 0xf4efe4);
    b.bb('y|tile', P.x0, -1.62, P.z0, P.x1, -1.5, P.z1, 0x6fc2dc); b.bb('y|tile', P.x0, -1.5, P.z0, P.x0 + 0.05, -0.02, P.z1, 0x7fcbe2); b.bb('y|tile', P.x1 - 0.05, -1.5, P.z0, P.x1, -0.02, P.z1, 0x7fcbe2);
    b.bb('y|tile', P.x0, -1.5, P.z0, P.x1, -0.02, P.z0 + 0.05, 0x7fcbe2); b.bb('y|tile', P.x0, -1.5, P.z1 - 0.05, P.x1, -0.02, P.z1, 0x7fcbe2);
    b.bb('y|water', P.x0, -0.16, P.z0, P.x1, -0.14, P.z1, 0xffffff);
    for (let i = 0; i < 3; i++) b.bx('y|vcg', P.x1 - 0.6, -0.1 - i * 0.3, P.z1 - 0.12, 0.5, 0.04, 0.2, 0xcfd3d8);  // the pool ladder
    b.cy('y|vcg', P.x1 - 0.82, -1.2, P.z1 + 0.1, 0.025, 2.1, 0xcfd3d8, 6); b.cy('y|vcg', P.x1 - 0.38, -1.2, P.z1 + 0.1, 0.025, 2.1, 0xcfd3d8, 6);
    b.fq('y|glow', P.x0 + 1, P.z0 + 0.4, P.x1 - 1, P.z1 - 0.4, -0.13, 0x30a8d0);
    // loungers, the patio set, the BBQ, the pergola, plants
    for (const x of [-5.5, -3.6, -1.7]) { b.bx('y|vc', x, 0.18, P.z1 + 1.25, 0.7, 0.12, 1.9, 0xefeae0); b.bx('y|vc', x, 0.3, P.z1 + 0.5, 0.7, 0.5, 0.15, 0xefeae0); b.bx('y|vc', x, 0, P.z1 + 1.25, 0.62, 0.18, 1.7, 0x8a8f96); solid(0, x - 0.38, P.z1 + 0.3, x + 0.38, P.z1 + 2.2, 0.5); }
    b.bx('y|vc', -7.55, 0, -7.7, 0.85, 0.42, 2.2, 0x4b4f55); b.bx('y|vc', -7.88, 0.42, -7.7, 0.2, 0.45, 2.2, 0x4b4f55); b.bx('y|vc', -7.45, 0.42, -7.7, 0.6, 0.1, 2.0, 0xd9d3c4);
    b.bx('y|vc', -4.6, 0, -8.5, 0.85, 0.42, 0.8, 0x4b4f55); b.bx('y|vc', -4.6, 0.42, -8.82, 0.85, 0.4, 0.18, 0x4b4f55); b.bx('y|wood', -6.0, 0, -7.7, 1.0, 0.36, 0.6, 0xffffff);
    solid(0, -8.0, -8.8, -7.1, -6.6, 0.9); solid(0, -6.5, -8.0, -5.5, -7.4, 0.4); solid(0, -5.05, -8.95, -4.15, -8.1, 0.8);
    b.bx('y|vcg', 3.4, 0, -8.2, 1.3, 0.95, 0.6, 0x2a2c30); b.bx('y|vcg', 3.4, 0.95, -8.2, 1.3, 0.25, 0.6, 0x3a3c42); b.cy('y|vcg', 4.35, 0, -8.1, 0.17, 1.0, 0xd8dde4, 10); solid(0, 2.7, -8.55, 4.55, -7.85, 1.2);
    for (let x = -8; x <= -1; x += 1.75) b.bx('y|wood', x, 0, -9.1, 0.14, 2.7, 0.14, 0xffffff);
    b.bb('y|wood', -8.1, 2.7, -9.2, -0.9, 2.86, -9.0, 0xffffff); for (let x = -7.8; x <= -1.1; x += 0.45) b.bb('y|wood', x, 2.86, -9.2, x + 0.08, 2.98, Z0, 0xffffff);
    for (let x = -8; x <= -1; x += 1.75) solid(0, x - 0.1, -9.2, x + 0.1, -9.0, 3, false);
    const palm = (x, z, hgt) => { for (let i = 0; i < 6; i++) b.cy('y|wood', x + Math.sin(i * 0.5) * 0.06, i * hgt / 6, z, 0.2 - i * 0.015, hgt / 6 + 0.02, 0x8a7a62, 7); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; b.sp('y|hedge', x + Math.cos(a) * 1.0, hgt + 0.05 - (i % 2) * 0.15, z + Math.sin(a) * 1.0, 1.1, 0.12, 0.35, 0xb9d39a); } solid(0, x - 0.25, z - 0.25, x + 0.25, z + 0.25, 3); };
    palm(-11.2, -15.3, 6.2); palm(5.6, -15.6, 5.4); palm(-11.6, 9.2, 5.8);
    const bush = (x, z, r, hgt) => { b.sp('y|hedge', x, hgt * 0.55, z, r, hgt * 0.6, r, 0xffffff, 0.2); solid(0, x - r * 0.8, z - r * 0.8, x + r * 0.8, z + r * 0.8, hgt); };
    bush(-6, 8.6, 1.6, 2.6); b.cy('y|wood', -6, 0, 8.6, 0.16, 1.4, 0x7a6a52, 7); // the olive tree (a squat crown)
    bush(11.7, -9, 1.1, 2.2); bush(-12, -6, 0.9, 1.6); bush(-12, -2.5, 0.9, 1.8); bush(12, 2.5, 0.8, 1.6); bush(-3.6, 9.6, 0.7, 1.0); bush(2.8, 9.6, 0.7, 1.0);
    for (const [x, z] of [[-7.6, 5.7], [-5.2, 5.7], [-3.2, 5.7], [5.2, 5.7], [7.4, 5.7]]) b.sp('y|hedge', x, 0.32, z, 0.45, 0.38, 0.4, 0xffffff, 0.2);
    // the dog's corner: kennel, bowl, a chewed ball
    const DH = this.DOGHOUSE;
    b.bx('y|wood', DH.x, 0, DH.z, 1.2, 0.9, 1.0, 0xc9a27a); b.bx('y|vc', DH.x, 0.9, DH.z - 0.25, 1.35, 0.06, 0.62, 0x7a3a2a); b.bx('y|vc', DH.x, 0.9, DH.z + 0.25, 1.35, 0.06, 0.62, 0x7a3a2a);
    b.bx('y|emi', DH.x - 0.6, 0.08, DH.z + 0.1, 0.02, 0.5, 0.5, 0x050505); solid(0, DH.x - 0.6, DH.z - 0.5, DH.x + 0.6, DH.z + 0.5, 1);
    b.cy('y|vcg', DH.x - 1.2, 0, DH.z + 1.0, 0.16, 0.08, 0xc0392b, 10); b.sp('y|vc', DH.x - 1.6, 0.07, DH.z + 0.6, 0.07, 0.07, 0.07, 0xd4e83a);
    // Sami's AC units on the west side, the gas bottles, the water heater pipes
    for (const z of [-4, -2.6, 1.5]) { b.bx('y|vc', X0 - 0.45, 0, z, 0.55, 0.75, 0.95, 0xe6e6e2); b.cy('y|vc', X0 - 0.74, 0.37, z, 0.27, 0.02, 0x2a2a2a, 12, undefined, 'x'); solid(0, X0 - 0.75, z - 0.5, X0, z + 0.5, 0.8); }
    for (const z of [-5.2, -4.85]) b.cy('y|vcg', X1 + 0.35, 0, z, 0.16, 1.1, 0x9aa6b0, 10); solid(0, X1, -5.45, X1 + 0.55, -4.6, 1.1);
    // the gnome (the spare key lives under it)
    b.sp('y|vc', 1.4, 0.15, Z1 + 0.6, 0.13, 0.15, 0.12, 0x2f5fb0); b.sp('y|vc', 1.4, 0.36, Z1 + 0.6, 0.09, 0.09, 0.09, 0xf0c8a8); b.cy('y|vc', 1.4, 0.42, Z1 + 0.6, 0.09, 0.2, 0xd8342c, 8, 0); b.sp('y|vc', 1.4, 0.3, Z1 + 0.68, 0.07, 0.08, 0.04, 0xf4f4f4);
    /* ---------------- the house shell ---------------- */
    const E = { ext: true, th: 0.25, y1: 3.0 }, E1 = { ext: true, th: 0.25, y0: 0, y1: 3.5 };
    // ground floor exterior
    wall(0, 'x', Z1, X0, X1, [[-6.8, -3.2, 'win', 0.45, 2.3, 0.2], [-0.5, 0.5, 'door'], [4.6, 6.6, 'win', 0.9, 2.2, 0.5]], Object.assign({ out: 1 }, E));
    wall(0, 'x', Z0, X0, X1, [[-6.6, -3.4, 'door'], [0.5, 3.5, 'win', 1.05, 2.15, 0], [6, 7, 'door']], Object.assign({ out: -1 }, E));
    wall(0, 'z', X0, Z0 + 0.125, Z1 - 0.125, [[-4.5, -3.0, 'win', 0.9, 2.2, 0.6]], Object.assign({ out: -1 }, E));
    wall(0, 'z', X1, Z0 + 0.125, Z1 - 0.125, [[-4.5, -2.5, 'win', 1.05, 2.15, 0.3], [2.2, 3.6, 'win', 0.95, 2.2, 0]], Object.assign({ out: 1 }, E));
    // upper floor exterior (to the parapet)
    wall(1, 'x', Z1, X0, X1, [[-7, -5.5, 'win', 0.9, 2.2, 0.7], [-0.8, 0.8, 'win', 0.9, 2.2, 0], [4.4, 6.6, 'win', 0.9, 2.2, 0.4]], Object.assign({ out: 1 }, E1));
    wall(1, 'x', Z0, X0, X1, [[-6.5, -3.5, 'win', 0.6, 2.25, 0.15], [-0.4, 0.4, 'win', 1.6, 2.2, 0], [4, 6.5, 'win', 0.9, 2.2, 0.85]], Object.assign({ out: -1 }, E1));
    wall(1, 'z', X0, Z0 + 0.125, Z1 - 0.125, [[0.2, 1.2, 'win', 0.9, 2.2, 0.5]], Object.assign({ out: -1 }, E1));
    wall(1, 'z', X1, Z0 + 0.125, Z1 - 0.125, [[1.8, 3.6, 'win', 0.9, 2.2, 0.6], [-4.5, -3, 'win', 0.9, 2.2, 0.95]], Object.assign({ out: 1 }, E1));
    // ground floor interior
    wall(0, 'z', -1.5, 0.5, Z1 - 0.125, [[1.6, 3.8, 'arch']]);
    wall(0, 'x', 0.5, 1.52, X1 - 0.125, [[4.2, 5.1, 'door']]);
    wall(0, 'z', 2.7, 0.58, Z1 - 0.125, []);
    b.k = IN; b.bx('g|stucco', -1.5, 0, 0.5, 0.36, 2.8, 0.36, 0xe8e4dc); solid(0, -1.68, 0.32, -1.32, 0.68, 3, true); b.k = 1;   // the column where living meets kitchen
    // upper floor interior
    wall(1, 'z', -1.5, Z0 + 0.125, Z1 - 0.125, [[-1.3, -0.4, 'door']]);
    wall(1, 'x', 1.5, X0 + 0.125, -1.58, [[-3.2, -2.2, 'open']]);
    wall(1, 'x', -1.5, -1.42, X1 - 0.125, [[0.0, 0.9, 'door'], [3.6, 4.5, 'door']]);
    wall(1, 'z', 2, Z0 + 0.125, -1.58, []);
    wall(1, 'x', 0.5, 2.62, X1 - 0.125, [[4.4, 5.3, 'door']]);
    wall(1, 'z', 2.7, 0.58, Z1 - 0.125, []);
    // floors, ceilings, the roof
    b.k = 1;
    b.bb('g|tile', X0, -0.12, Z0, X1, 0.0, Z1, 0xe6e2da);
    b.bb('u|stucco', X0, 2.8, Z0, ST.x0, 2.95, Z1, 0xf2f0ea); b.bb('u|stucco', ST.x1, 2.8, Z0, X1, 2.95, Z1, 0xf2f0ea); b.bb('u|stucco', ST.x0, 2.8, Z0, ST.x1, 2.95, ST.zt, 0xf2f0ea); b.bb('u|stucco', ST.x0, 2.8, ST.zb, ST.x1, 2.95, Z1, 0xf2f0ea);
    b.bb('u|wood', X0, 2.95, Z0, ST.x0, 3.0, Z1, 0xffffff); b.bb('u|wood', ST.x1, 2.95, Z0, X1, 3.0, Z1, 0xffffff); b.bb('u|wood', ST.x0, 2.95, Z0, ST.x1, 3.0, ST.zt, 0xffffff); b.bb('u|wood', ST.x0, 2.95, ST.zb, ST.x1, 3.0, Z1, 0xffffff);
    b.bb('u|tile', -1.5, 3.0, Z0, 2, 3.01, -1.5, 0xd8dde0);                                        // the bathroom floor
    b.bb('r|stucco', X0, 5.8, Z0, X1, 5.95, Z1, 0xf2f0ea);
    b.bb('r|gravel', X0, 5.95, Z0, X1, 6.05, Z1, 0xffffff);
    b.bb('r|stucco', X0 - 0.05, 6.0, Z0 - 0.05, X1 + 0.05, 6.5, Z0 + 0.15, 0xf2efe8); b.bb('r|stucco', X0 - 0.05, 6.0, Z1 - 0.15, X1 + 0.05, 6.5, Z1 + 0.05, 0xf2efe8);
    b.bb('r|stucco', X0 - 0.05, 6.0, Z0, X0 + 0.15, 6.5, Z1, 0xf2efe8); b.bb('r|stucco', X1 - 0.15, 6.0, Z0, X1 + 0.05, 6.5, Z1, 0xf2efe8);
    b.bb('r|stucco', X0 - 0.12, 2.95, Z1, X1 + 0.12, 3.12, Z1 + 0.14, 0xf6f3ec);                    // the band between floors
    // the solar water heater + the AC units on the roof
    b.bx('r|vcg', 3.5, 6.05, -2, 2.0, 0.08, 1.3, 0x1a2436); b.bx('r|vc', 3.5, 6.6, -1.2, 1.8, 0.5, 0.55, 0xeae8e2); b.cy('r|vc', 2.5, 6.85, -1.2, 0.28, 2.0, 0xeae8e2, 10, undefined, 'x');
    for (let i = 0; i < 4; i++) b.bx('r|vc', 3.5 - 0.8 + i * 0.5, 6.05, -1.2, 0.05, 0.55, 0.05, 0x9a9a9a);
    for (const x of [-5, -3.6]) b.bx('r|vc', x, 6.05, 2.5, 0.9, 0.7, 0.4, 0xe6e6e2);
    // the front: an entrance canopy, the number, the lamp + the camera brackets, a doormat
    b.bb('y|vc', -1.3, 2.55, Z1 + 0.05, 1.3, 2.65, Z1 + 1.2, 0x2e3034); b.qd('y|art', 1.25, 1.75, Z1 + 0.14, 0.4, 0.3, 0, this.P.plaque);
    b.fq('y|art', -0.55, Z1 + 0.15, 0.55, Z1 + 0.75, 0.012, 0xffffff, this.P.mat);
    // the stairs: 14 steps with a light wooden tread, a glass banister on the open side
    b.k = IN;
    const n = ST.n, run = (ST.zb - ST.zt) / n;
    for (let i = 0; i < n; i++) { const z1 = ST.zb - i * run, z0 = z1 - run, y = (i + 1) * C.FH / n; b.bb('g|wood', ST.x0, y - 0.05, z0, ST.x1, y, z1, 0xffffff); b.bb('g|stucco', ST.x0 + 0.02, 0, z0, ST.x1 - 0.02, y - 0.05, z1, 0xe8e4dc);
      if (C.CREAKS.indexOf(i) >= 0) { b.bb('g|emi', ST.x0 + 0.15, y + 0.002, z0 + 0.04, ST.x0 + 0.3, y + 0.006, z1 - 0.04, 0xd97a2a); this.creakZ.push((z0 + z1) / 2); } }
    b.k = 1;
    b.bb('g|gl', ST.x0 - 0.02, 0.2, ST.zt, ST.x0 + 0.01, 3.95, ST.zb - 0.9, 0xffffff); b.bb('g|vcg', ST.x0 - 0.04, 3.95, ST.zt, ST.x0 + 0.04, 4.0, ST.zb, 0x8c9096);
    for (let i = 0; i < 6; i++) { const z = ST.zb - 0.3 - i * 0.65, y = (ST.zb - z) / (ST.zb - ST.zt) * C.FH; b.bb('g|vcg', ST.x0 - 0.04, y + 0.9, z - 0.33, ST.x0 + 0.04, y + 0.95, z + 0.33, 0x8c9096); }
    b.bb('u|gl', ST.x0 - 0.02, 3.0, ST.zb - 0.05, ST.x1, 4.0, ST.zb - 0.02, 0xffffff); b.bb('u|vcg', ST.x0 - 0.04, 3.95, ST.zb - 0.07, ST.x1, 4.0, ST.zb, 0x8c9096);
    solid(0, ST.x0 - 0.07, ST.zt, ST.x0 + 0.03, ST.zb - 1.0, 3, false); solid(1, ST.x0 - 0.07, ST.zt, ST.x0 + 0.03, ST.zb, 1, false, true); solid(1, ST.x0, ST.zb - 0.08, ST.x1, ST.zb + 0.02, 1, false, true);
    this.furnish(b, solid, IN);
    this.nightDressing(b, solid);
    this.clutter(b);
    // ---- doors ----
    const D = (id, L, axis, c, a0, a1, kind, lock) => this.doors.push({ id, L, axis, c, a0, a1, kind, lock: lock || null, locked: !!lock, open: 0, target: 0, box: null, pivot: null });
    D('front', 0, 'x', Z1, -0.5, 0.5, 'hinge', 'key'); D('slider', 0, 'x', Z0, -6.6, -3.4, 'slide'); D('back', 0, 'x', Z0, 6, 7, 'hinge', 'pick'); D('office', 0, 'x', 0.5, 4.2, 5.1, 'hinge', 'pick');
    D('master', 1, 'z', -1.5, -1.3, -0.4, 'hinge'); D('bath', 1, 'x', -1.5, 0.0, 0.9, 'hinge'); D('gaming', 1, 'x', -1.5, 3.6, 4.5, 'hinge'); D('guest', 1, 'x', 0.5, 4.4, 5.3, 'hinge');
    D('gate', 0, 'x', FZ, -0.65, 0.65, 'gate');
    this.doors.find(d => d.id === 'guest').open = 1; this.doors.find(d => d.id === 'guest').target = 1;
    for (const d of this.doors) this.makeDoor(T, d);
    // ---- sky: gradient dome, the moon, stars ----
    const sky = new T.Mesh(this.own(new T.SphereGeometry(180, 24, 12)), this.own(new T.MeshBasicMaterial({ map: this.X.sky, side: T.BackSide, fog: false, depthWrite: false })));
    sky.renderOrder = -10; sc.add(sky);
    const MO = this.MOON, moon = new T.Mesh(this.own(new T.CircleGeometry(3.4, 28)), this.own(new T.MeshBasicMaterial({ map: this.X.moon, color: 0xfff8e6, fog: false, depthWrite: false })));
    moon.position.set(MO.x * 165, MO.y * 165, MO.z * 165); moon.lookAt(0, 0, 0); moon.renderOrder = -8; sc.add(moon);
    const mg = new T.Mesh(this.own(new T.PlaneGeometry(56, 56)), this.own(new T.MeshBasicMaterial({ map: this.X.glow, color: 0x5d76b4, transparent: true, opacity: 0.42, fog: false, depthWrite: false, blending: T.AdditiveBlending })));
    mg.position.copy(moon.position).multiplyScalar(0.99); mg.lookAt(0, 0, 0); mg.renderOrder = -9; sc.add(mg);
    { const R = HX.rng(55), p = []; for (let i = 0; i < 420; i++) { const a = R() * 6.283, e = 0.15 + R() * 1.3; p.push(Math.cos(a) * Math.cos(e) * 170, Math.sin(e) * 170, Math.sin(a) * Math.cos(e) * 170); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); this.own(g);
      sc.add(new T.Points(g, this.own(new T.PointsMaterial({ color: 0xcfd8ff, size: 0.9, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 })))); }
    this.lights(T);
    // cars: the crew's lux on the street (Ido at the wheel), Sami's toy in the driveway
    const car = HModels.car('lux', {}); car.group.position.set(this.CAR.x, 0, this.CAR.z); car.group.rotation.y = this.CAR.h; sc.add(car.group); this._cars.push(car); this.carRig = car;
    try { car.setLights && car.setLights(false); } catch (e) {}
    const sami = HModels.car('sports', { color: 0xe9e6df }); sami.group.position.set(6.5, 0, 8.2); sami.group.rotation.y = Math.PI; sc.add(sami.group); this._cars.push(sami);
    for (const c of this._cars) this.parkWheels(c);
    solid(0, 5.45, 5.9, 7.55, 10.5, 1.3, false);
    { const cx = this.CAR.x, cz = this.CAR.z; solid(0, cx - 2.5, cz - 0.95, cx + 2.5, cz + 0.95, 1.4, false); }
    this.nightInterior(T);
    // the loot props go into the static meshes too (a taken one is collapsed to a point, see lootSync)
    this._lootR = this.LOOT.map(r => { const raw = this.prop(r[1], true), ry = r[0] === 'cold' || r[0] === 'phone' ? 0.4 : 0, rs = [];
      for (const key in raw) { const k = (r[2] ? 'u' : 'y') + key.slice(1); rs.push([k].concat(b.put(k, raw[key], r[3], r[2] * 3 + r[4], r[5], ry))); } return rs; });
    // the static world out of the builder: one mesh per material (the street lamps, the night dressing and the loot included)
    this._fl = {}; this._layM = [];
    b.flush(G);
    for (const rs of this._lootR) for (const q of rs) { const f = this._fl[q[0]], o = (f.base + q[1]) * 3; q.push(f.m.geometry.attributes.position.array.slice(o, o + q[2] * 3)); }
    H.linearize(sc);
    // the interior is darker than the night outside: the hemisphere (and, on low, the moon) are scaled down inside the walls
    this.nightU = { box: { value: new T.Vector4(C.HOUSE.x0 + 0.06, C.HOUSE.z0 + 0.06, C.HOUSE.x1 - 0.06, C.HOUSE.z1 - 0.06) }, k: { value: new T.Vector3(this.q === 'high' ? 1 : 0, this.AMB_IN, this.q === 'low' ? this.AMB_UP_LOW : 0) } };
    for (const k in G) G[k].traverse(o => { if (o.isMesh) this.nightPatch(o.material); });
    if (this._moonP) for (const m of this._moonP) m.visible = this.q !== 'high';   // high: the real moon shadow draws the window patches
  },
  // a parked car's wheels (+ brake calipers) never turn here: draw them as one mesh per material in the car's frame
  parkWheels(car) {
    const T = this.H.T; if (!car || !car.group || !car.wheels || !car.wheels.length) return;
    const g = car.group; g.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(g.matrixWorld).invert(), rel = new T.Matrix4(), by = new Map(), src = [];
    for (const w of car.wheels) w.pivot.traverse(o => { if (o.isMesh && o.visible && o.geometry && !Array.isArray(o.material)) src.push(o); });
    const names = src.length ? Object.keys(src[0].geometry.attributes).filter(n => ['position', 'normal', 'uv', 'color'].indexOf(n) >= 0) : [];
    if (!src.length || names.indexOf('position') < 0 || src.some(o => names.some(n => !o.geometry.attributes[n]) || o.geometry.morphAttributes.position)) return;
    for (const o of src) {
      rel.multiplyMatrices(inv, o.matrixWorld);
      const gg = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); gg.applyMatrix4(rel);
      const flip = rel.determinant() < 0, a = by.get(o.material) || { mesh: o, d: {} }; by.set(o.material, a);
      for (const n of names) { const at = gg.attributes[n], k = at.itemSize, arr = at.array, out = a.d[n] || (a.d[n] = []);
        for (let t = 0; t < at.count; t += 3) for (const j of flip ? [0, 2, 1] : [0, 1, 2]) for (let c = 0; c < k; c++) out.push(arr[(t + j) * k + c]); }
      gg.dispose();
    }
    for (const [mat, a] of by) {
      const geo = this.own(new T.BufferGeometry());
      for (const n of names) geo.setAttribute(n, new T.Float32BufferAttribute(a.d[n], src[0].geometry.attributes[n].itemSize));
      const m = new T.Mesh(geo, mat); m.name = 'wheels'; m.castShadow = a.mesh.castShadow; m.receiveShadow = a.mesh.receiveShadow; m.renderOrder = a.mesh.renderOrder; g.add(m);
    }
    for (const w of car.wheels) w.pivot.visible = false;
  },
  /* ---------------------------------------------------------------- the night: neighbours, standby lights, the interior's glow */
  HEMI: 0.2, AMB_IN: 0.7, AMB_UP_LOW: 2.2, EXP: { out: 1.2, in: 1.65, ov: 1.15 },
  hoodWindows(b, hood) {
    const R = HX.rng(321), P = this.P;
    const win = (x, y, z, w, h, ry, r) => {
      if (r < 0.1) b.qd('y|artE', x, y, z, w, h, ry, P.winlit, 0xffffff);
      else if (r < 0.15) b.qd('y|artE', x, y, z, w, h, ry, P.winblind, 0xd8d8d8);
      else if (r < 0.19) b.qd('y|artE', x, y, z, w, h, ry, P.wintv, 0xffffff);
      else b.qd('y|vcg', x, y, z, w, h, ry, null, 0x141a26);
    };
    for (const hh of hood.slice(0, 4)) { const zf = hh[1] + 1.6 - 0.03; for (let fl = 0; fl < 2; fl++) for (let x = hh[0] + 1.8; x < hh[2] - 1.0; x += 2.8) win(x, 1.6 + fl * 3, zf, 1.3, 1.25, Math.PI, R()); }
    for (let z = -13; z < 8; z += 3.2) { win(-16 + 0.03, 4.6, z, 1.2, 1.2, Math.PI / 2, R()); win(16 - 0.03, 4.6, z, 1.2, 1.2, -Math.PI / 2, R()); }  // only the upper floors show over the walls
    for (let x = -27; x < 28; x += 3.4) win(x, 4.5, -20 + 0.03, 1.3, 1.2, 0, R());
  },
  nightDressing(b, solid) {
    const C = this.C, Z1 = C.HOUSE.z1, Z0 = C.HOUSE.z0, FZ = C.LOT.z1; b.k = 1;
    // facade up-lights on a timer: a recessed fixture, a warm wash up the stone
    for (const [x, z, ry] of [[-7.7, Z1 + 0.2, 0], [-2.0, Z1 + 0.2, 0], [2.0, Z1 + 0.2, 0], [7.7, Z1 + 0.2, 0], [-7.6, Z0 - 0.2, Math.PI], [4.75, Z0 - 0.2, Math.PI], [7.62, Z0 - 0.2, Math.PI]]) {
      const s = ry ? -1 : 1;
      b.cy('y|vcg', x, -0.02, z + s * 0.3, 0.09, 0.08, 0x22252a, 10); b.cy('y|emi', x, 0.06, z + s * 0.3, 0.06, 0.006, 0xfff0d0, 10);
      b.qd('y|wash', x, 1.75, z, 1.5, 3.5, ry, [0, 0, 1, 1], 0xffc88a);
      b.fq('y|glow', x - 0.5, z + s * 0.3 - 0.5, x + 0.5, z + s * 0.3 + 0.5, 0.012, 0x5a4020);
    }
    // the driveway bollards, lanterns on the gate pillars
    for (const z of [6.4, 8.4, 10.3]) { b.cy('y|vcg', 3.75, 0, z, 0.07, 0.62, 0x26282c, 10); b.cy('y|emi', 3.75, 0.5, z, 0.072, 0.08, 0xfff1d6, 10); b.fq('y|glow', 3.75 - 0.8, z - 0.8, 3.75 + 0.8, z + 0.8, 0.012, 0x6a5a40); solid(0, 3.65, z - 0.1, 3.85, z + 0.1, 0.62, false); }
    for (const x of [-0.85, 0.85]) { b.bx('y|vcg', x, 1.35, FZ - 0.05, 0.22, 0.04, 0.22, 0x26282c); b.bx('y|emi', x, 1.39, FZ - 0.05, 0.16, 0.18, 0.16, 0xffd9a0); b.bx('y|vcg', x, 1.57, FZ - 0.05, 0.24, 0.04, 0.24, 0x26282c); b.fq('y|glow', x - 1.1, FZ - 1.2, x + 1.1, FZ + 1.0, 0.014, 0x6a4a24); }
    // damp patches by the curb (the sprinklers ran at midnight): the lamps and the moon smear in them
    for (const [x, z, w, d] of [[-8.2, 14.05, 2.4, 0.7], [-2.6, 13.95, 1.6, 0.55], [5.6, 14.1, 2.8, 0.8], [11.2, 14.0, 1.8, 0.6], [-5.8, 20.95, 2.2, 0.6], [8.4, 21.0, 1.9, 0.55], [-11.0, 12.3, 1.3, 0.7], [-0.2, 12.2, 1.1, 0.5]])
      b.fq('y|pud', x - w / 2, z - d / 2, x + w / 2, z + d / 2, z > 13.5 && z < 21.5 ? -0.055 : 0.065, 0xffffff);
  },
  // a lived-in mess that tells who lives here: shoes kicked off at the door, cables everywhere, coin charts on the walls
  clutter(b) {
    const P = this.P, k0 = b.k; b.k = 0.5;
    const pair = (lay, x, y, z, ry, c1, c2) => { for (const s of [-1, 1]) { const dx = Math.cos(ry) * s * 0.07, dz = -Math.sin(ry) * s * 0.07; b.bx(lay + '|vc', x + dx, y, z + dz, 0.1, 0.035, 0.28, c1, ry + s * 0.12); b.bx(lay + '|vc', x + dx, y + 0.035, z + dz - Math.cos(ry) * 0.03, 0.09, 0.06, 0.18, c2, ry + s * 0.12); } };
    pair('g', 0.3, 0, 4.3, 0.5, 0xf2f2f2, 0x1a1a1a); pair('g', 0.62, 0, 4.05, -0.9, 0x2a2a2a, 0xd23a3a); pair('g', -0.62, 0, 4.5, 0.2, 0x1a1a1a, 0x1a1a1a);   // the door: sneakers, a pair of slides
    const cable = (lay, y, pts, col) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], l = Math.hypot(x1 - x0, z1 - z0); b.bx(lay + '|vc', (x0 + x1) / 2, y, (z0 + z1) / 2, 0.018, 0.012, l + 0.01, col, Math.atan2(x1 - x0, z1 - z0)); } };
    cable('g', 0.002, [[-7.45, 2.1], [-7.1, 2.4], [-6.95, 2.9], [-6.7, 3.05]], 0x111111);                                     // the controller, to the bean bag
    cable('g', 0.002, [[-7.45, 0.3], [-7.0, 0.1], [-6.4, 0.25], [-6.1, 0.9]], 0x1a1a1a);
    b.bx('g|vc', -6.9, 0, 0.18, 0.32, 0.04, 0.07, 0xe8e8e4, 0.3);                                                             // a power strip
    cable('u', 3.002, [[3.4, -5.2], [3.7, -4.7], [4.3, -4.8], [5.0, -4.6]], 0x111111); cable('u', 3.002, [[5.2, -5.2], [5.6, -4.9], [6.3, -5.0], [6.9, -5.5]], 0x1a1a1a);
    cable('u', 3.002, [[6.0, -5.2], [6.2, -4.5], [6.0, -4.0]], 0x2a2a2a);
    b.k = 0.9;
    b.qd('u|art', 2.09, 4.45, -2.35, 0.95, 0.75, Math.PI / 2, P.coins); b.bb('u|vc', 2.06, 4.05, -2.85, 2.085, 4.85, -1.85, 0xd8dce0);   // a whiteboard of coin charts
    b.qd('g|art', 4.75, 1.6, 0.6, 0.62, 0.62, 0, P.coins); b.bb('g|vc', 4.42, 1.27, 0.585, 5.08, 1.93, 0.6, 0x15171c);              // a framed chart in the office
    for (let i = 0; i < 3; i++) b.cy('g|vcg', 1.42 + i * 0.09, 0.92, -2.78 + (i % 2) * 0.06, 0.033, 0.12, i ? 0x2aa86a : 0xd8d8d8, 8);   // energy drinks on the island
    b.bx('g|vc', 4.25, 0.92, -5.7, 0.3, 0.24, 0.18, 0xc9b48a, 0.2); b.bx('g|vc', 4.25, 1.16, -5.7, 0.31, 0.02, 0.19, 0xb89f72, 0.2);  // a takeaway bag
    b.k = k0;
  },
  // the master bedroom TV left on (crypto news), its light leaking under the door; on low, the moon's window patches
  nightInterior(T) {
    const C = this.C, MO = this.MOON, b = this._b; b.k = 1;
    const scr = new T.Mesh(this.own(new T.PlaneGeometry(1.3, 0.72)), this.own(new T.MeshBasicMaterial({ map: this.X.atlas, color: 0xffffff })));
    const ch = this.P.chart, uv = scr.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) > 0.5 ? ch[2] : ch[0], uv.getY(i) > 0.5 ? ch[3] : ch[1]);
    scr.rotation.y = -Math.PI / 2; scr.position.set(-1.645, 4.325, -2.5); this.G.u.add(scr); this.tvScr = scr;
    b.fq('u|pwrG', -4.4, -3.5, -1.7, -1.5, 3.012, 0x1a2660);
    const lk = new T.Mesh(this.own(new T.PlaneGeometry(0.85, 0.95)), this.M.leak); lk.rotation.x = -Math.PI / 2; lk.position.set(-1.075, 3.016, -0.85); lk.renderOrder = 3; this.G.u.add(lk); this.leak = lk;
    this._mdoor = this.doors.find(d => d.id === 'master');
    // the pool's caustics dancing on the back wall (either side of the slider)
    this.causM = [];
    for (const [x0, x1] of [[-8.0, -6.7], [-3.3, 0.4]]) {
      const g = this.own(new T.PlaneGeometry(x1 - x0, 2.6, 4, 2)), col = []; for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) + 1.3, u = (g.attributes.position.getX(i) + (x1 - x0) / 2) / (x1 - x0), k = (y < 0.1 ? 0.35 : y < 1.4 ? 1 : 0) * Math.min(1, u * 4, (1 - u) * 4); col.push(0.42 * k, 0.9 * k, 1.0 * k); }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      const uv2 = g.attributes.uv; for (let i = 0; i < uv2.count; i++) uv2.setXY(i, (uv2.getX(i) * (x1 - x0) + x0) * 0.45, uv2.getY(i) * 2.6 * 0.45);
      const m = new T.Mesh(g, this.M.caus); m.rotation.y = Math.PI; m.position.set((x0 + x1) / 2, 1.3, C.HOUSE.z0 - 0.21); m.renderOrder = 2; this.G.y.add(m); this.causM.push(m);
    }
    // the moon through the windows: projected patches (low/med; high gets them from the moon's shadow map)
    const wins = (this._wins || []).concat([[0, 'x', C.HOUSE.z0, -6.6, -3.4, 0.05, 2.15, -1]]);
    for (const [L, axis, c, a0, a1, sill, head, out] of wins) {
      if (axis === 'x' ? out * MO.z <= 0 : out * MO.x <= 0) continue;
      const f = L * C.FH, P4 = [[a0, sill], [a1, sill], [a1, head], [a0, head]].map(([a, h]) => { const s = h / MO.y; return axis === 'x' ? [a - MO.x * s, f + 0.013, c - MO.z * s] : [c - MO.x * s, f + 0.013, a - MO.z * s]; });
      const e1x = P4[1][0] - P4[0][0], e1z = P4[1][2] - P4[0][2], e2x = P4[2][0] - P4[0][0], e2z = P4[2][2] - P4[0][2];
      if (e1z * e2x - e1x * e2z < 0) P4.reverse();
      b.q4((L ? 'u' : 'g') + '|moonP', P4, 0x9fb4ff);
    }
  },
  // scale the hemisphere (and, on low, the moon) down inside the house: a shader patch on the house's own materials
  nightPatch(mat) {
    if (!mat || !mat.isMeshStandardMaterial || mat.userData.hsN) return;
    const T = this.H.T, U = this.nightU, lfb = T.ShaderChunk && T.ShaderChunk.lights_fragment_begin;
    const dl = 'getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );', hl = 'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometry );';
    if (!lfb || lfb.indexOf(dl) < 0 || lfb.indexOf(hl) < 0) return;      // a different three.js: leave the material alone
    mat.userData.hsN = true; this._patched = (this._patched || 0) + 1;
    const chunk = lfb.replace(dl, dl + ' directLight.color *= hsMoonK;').replace(hl, 'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometry ) * hsAmbK;');
    mat.onBeforeCompile = sh => {
      sh.uniforms.hsBox = U.box; sh.uniforms.hsK = U.k;
      sh.vertexShader = 'varying vec3 vHsW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvHsW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'varying vec3 vHsW;\nuniform vec4 hsBox;\nuniform vec3 hsK;\n' + sh.fragmentShader.replace('#include <lights_fragment_begin>',
        'float hsIn = step(hsBox.x, vHsW.x) * step(vHsW.x, hsBox.z) * step(hsBox.y, vHsW.z) * step(vHsW.z, hsBox.w) * step(vHsW.y, 5.9);\n\tfloat hsMoonK = mix(1.0, hsK.x, hsIn), hsAmbK = mix(1.0, hsK.y + hsK.z * step(2.98, vHsW.y), hsIn);\n' + chunk);
    };
    mat.customProgramCacheKey = () => 'hsNight2';
    mat.needsUpdate = true;
  },
  // the torch's dusty beam (med/high): brighter along the axis, motes drifting through it
  beamMat(T) {
    const U = this.beamU = { uTime: { value: 0 }, uK: { value: 1 }, uCol: { value: new T.Color(0xffe8cc).convertSRGBToLinear() } };
    return this.own(new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
      vertexShader: 'varying vec2 vUv; varying float vF; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform float uTime, uK; uniform vec3 uCol; varying vec2 vUv; varying float vF;
        float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }
        void main(){
          float along = vUv.y, fall = pow(along, 1.7) * smoothstep(0.0, 0.3, along), edge = pow(vF, 2.0);
          vec2 q = vec2(vUv.x * 22.0, vUv.y * 10.0);
          float dust = n2(q + vec2(uTime * 0.08, -uTime * 0.12)) * 0.6 + n2(q * 2.7 + vec2(-uTime * 0.15, uTime * 0.06)) * 0.4;
          float motes = smoothstep(0.86, 0.98, n2(q * 4.6 + vec2(uTime * 0.25, uTime * 0.1)));
          float a = fall * edge * (0.035 + 0.06 * dust + 0.3 * motes) * uK;
          gl_FragColor = vec4(uCol * a, 1.0); }` }));
  },
  // per frame: eye adaptation in/out, the moon-shadow cadence, the TV flicker + the leak, the pool, the dust
  nightStep(dt) {
    const L = this.L, S = this.S, I = this._int, t = S.t; if (!L || !I) return;
    const cam = this.H.cam, inn = this.inHouse(cam.x || 0, cam.z || 0, 0.1), tgt = this.ov ? this.EXP.ov : inn ? this.EXP.in : this.EXP.out;
    I.exposure += (tgt - I.exposure) * (1 - Math.exp(-1.8 * Math.min(0.1, dt)));
    if (L.moon.castShadow) { const A = this.cur(), out = A && !this.inHouse(A.x, A.z, 0.2); this._msN = (this._msN || 0) + 1; const every = out ? 1 : 4; if (this._msN % every === 0 || this._doorMove) L.moon.shadow.needsUpdate = true; this._doorMove = false; }
    const pw = S.power > 0 ? 0 : 1, cut = ((t * 0.37) % 1) < 0.07 ? 0.5 : 1, fl = (0.74 + 0.14 * Math.sin(t * 7.3) * Math.sin(t * 2.1) + 0.08 * Math.sin(t * 23.0)) * cut * pw;
    if (this.tvScr) { const v = pw ? 0.25 + 0.75 * fl : 0.02; this.tvScr.material.color.setRGB(v, v, v); }
    if (L.tv) L.tv.intensity = (S.loud ? 0.3 : 0.8) * fl;
    if (this.leak) { const d = this._mdoor, k = 0.7 * fl * Math.max(0, 1 - (d ? d.open : 0) * 3); this.leak.material.opacity = k; this.leak.visible = k > 0.01; }
    if (this.X.water) this.X.water.offset.set(t * 0.011, t * 0.006);
    if (this.X.caus) this.X.caus.offset.set(Math.sin(t * 0.23) * 0.25 + t * 0.012, Math.cos(t * 0.19) * 0.18 + t * 0.004);
    if (this.beamU) this.beamU.uTime.value = t;
  },
  makeDoor(T, d) {
    const C = this.C, y0 = d.L * C.FH, w = d.a1 - d.a0, lay = d.id === 'gate' ? 'y' : d.L ? 'u' : 'g';
    const piv = new T.Group(), mats = this.M;
    const leaf = (mat, col, ww, hh, th, ox) => { const m = new T.Mesh(this.own(new T.BoxGeometry(ww, hh, th)), mat === 'gl' ? mats.gl : this.own(new T.MeshStandardMaterial({ color: col, roughness: 0.6, metalness: mat === 'metal' ? 0.6 : 0 }))); m.position.set(ox, hh / 2, 0); m.castShadow = this.q !== 'low'; m.receiveShadow = this.q !== 'low'; return m; };
    // several metal bars of one colour as one mesh (one draw call): [w, h, d, centre x, centre y]
    const bars = (col, list) => {
      const P = [], N = [], U = [];
      for (const [ww, hh, th, x, y] of list) { const g0 = new T.BoxGeometry(ww, hh, th), g = g0.toNonIndexed(), at = g.attributes; g0.dispose();
        for (let i = 0; i < at.position.count; i++) { P.push(at.position.getX(i) + x, at.position.getY(i) + y, at.position.getZ(i)); N.push(at.normal.getX(i), at.normal.getY(i), at.normal.getZ(i)); U.push(at.uv.getX(i), at.uv.getY(i)); }
        g.dispose(); }
      const geo = this.own(new T.BufferGeometry()); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
      const m = new T.Mesh(geo, this.own(new T.MeshStandardMaterial({ color: col, roughness: 0.6, metalness: 0.6 }))); m.castShadow = this.q !== 'low'; m.receiveShadow = this.q !== 'low'; return m;
    };
    if (d.kind === 'slide') {
      const hw = w / 2, gp = new T.Mesh(this.own(new T.BoxGeometry(hw - 0.08, 2.05, 0.03)), mats.gl); gp.position.set(hw / 2, 1.075, 0); piv.add(gp);
      piv.add(bars(0x3a3d42, [[0.05, 2.15, 0.07, 0.02, 1.075], [0.05, 2.15, 0.07, hw - 0.02, 1.075], [hw, 0.05, 0.07, hw / 2, 0.025], [hw, 0.05, 0.07, hw / 2, 2.125]]));   // the frame
      piv.position.set(d.a0 + hw, y0, d.c); // the moving half slides over the fixed one
      const fixed = new T.Mesh(this.own(new T.BoxGeometry(hw - 0.08, 2.05, 0.03)), mats.gl); fixed.position.set(d.a0 + hw / 2, y0 + 1.075, d.c - 0.06); this.G.g.add(fixed);
      d.slide = hw;
    } else if (d.kind === 'gate') {
      const L8 = []; for (let i = 0; i < 8; i++) L8.push([0.06, 1.5, 0.05, 0.08 + i * (w - 0.12) / 7, 0.75]);
      piv.add(bars(0x2c2e32, L8.concat([[w, 0.06, 0.06, w / 2, 1.45], [w, 0.06, 0.06, w / 2, 0.15]])));   // the bars + two rails
      piv.position.set(d.a0, 0, d.c);
    } else {
      const ext = d.id === 'front' || d.id === 'back', col = d.id === 'front' ? 0x2b2522 : ext ? 0x6d6a66 : 0xf1eee8;
      const lf = leaf('wood', col, w - 0.02, 2.13, 0.05, w / 2); piv.add(lf);
      const hdl = new T.Mesh(this.own(new T.BoxGeometry(0.14, 0.025, 0.12)), this.own(new T.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.3, metalness: 0.9 }))); hdl.position.set(w - 0.1, 1.02, 0); piv.add(hdl);
      if (d.id === 'front') { const strip = leaf('metal', 0xb8a070, 0.04, 1.6, 0.06, w * 0.75); strip.position.y = 1.05; piv.add(strip); }
      if (d.axis === 'x') piv.position.set(d.a0, y0, d.c); else { piv.position.set(d.c, y0, d.a0); piv.rotation.y = -Math.PI / 2; }
    }
    if (d.axis === 'z' && d.kind === 'hinge') { /* already rotated */ }
    d.pivot = piv; d.base = piv.rotation.y; d.px = piv.position.x;
    if (d.kind === 'hinge') { // the frame (architrave) around the opening
      const b = this._b, ext = d.id === 'front' || d.id === 'back', col = ext ? 0x3a3d42 : 0xf4f2ec, key = lay + '|' + (ext ? 'vcg' : 'vc'), k0 = b.k; b.k = ext ? 1 : 0.6;
      if (d.axis === 'x') { b.bx(key, d.a0 - 0.04, y0, d.c, 0.08, 2.2, 0.24, col); b.bx(key, d.a1 + 0.04, y0, d.c, 0.08, 2.2, 0.24, col); b.bx(key, (d.a0 + d.a1) / 2, y0 + 2.15, d.c, w + 0.16, 0.08, 0.24, col); }
      else { b.bx(key, d.c, y0, d.a0 - 0.04, 0.24, 2.2, 0.08, col); b.bx(key, d.c, y0, d.a1 + 0.04, 0.24, 2.2, 0.08, col); b.bx(key, d.c, y0 + 2.15, (d.a0 + d.a1) / 2, 0.24, 0.08, w + 0.16, col); }
      b.k = k0;
    }
    this.G[lay].add(piv);
    const th = 0.2;
    d.box = d.axis === 'x' ? this.solid(d.L, d.a0, d.c - th / 2, d.a1, d.c + th / 2, d.kind === 'gate' ? 1.6 : 3, true, d.kind === 'slide') : this.solid(d.L, d.c - th / 2, d.a0, d.c + th / 2, d.a1, 3, true);
    d.box.door = d;
    d.x = d.axis === 'x' ? (d.a0 + d.a1) / 2 : d.c; d.z = d.axis === 'x' ? d.c : (d.a0 + d.a1) / 2;
  },
  /* ---------------------------------------------------------------- furniture, clutter, the LED glow (lived in, a bit tacky) */
  furnish(b, solid, IN) {
    const T = this.H.T, P = this.P, M = this.M;
    M.pwr = this.own(new T.MeshBasicMaterial({ vertexColors: true }));                 // standby LEDs, screens, strips: dark in a power cut
    M.pwrG = this.own(new T.MeshBasicMaterial({ map: this.X.glow, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }));
    M.pwrA = this.own(new T.MeshBasicMaterial({ map: this.X.atlas, vertexColors: true }));
    const F = (L, x0, z0, x1, z1, y0, y1, col, mat, coll) => { b.bb((L ? 'u' : 'g') + '|' + (mat || 'vc'), x0, L * 3 + y0, z0, x1, L * 3 + y1, z1, col); if (coll) solid(L, x0, z0, x1, z1, y1, false); };
    const Y = L => L * 3;
    const glowW = (L, axis, c, a, y, w, h, col, side) => { // a soft glow quad on a wall (LED spill): axis 'x' = wall at z=c facing side, 'z' = wall at x=c
      const lay = L ? 'u' : 'g'; if (axis === 'x') b.qd(lay + '|pwrG', a, Y(L) + y, c + side * 0.02, w, h, side > 0 ? 0 : Math.PI, [0, 0, 1, 1], col); else b.qd(lay + '|pwrG', c + side * 0.02, Y(L) + y, a, w, h, side > 0 ? Math.PI / 2 : -Math.PI / 2, [0, 0, 1, 1], col); };
    const pool = () => {};   // the moon's window patches are cast from the real windows in nightInterior()
    b.k = IN;
    /* ===== entry ===== */
    F(0, -1.42, 4.1, -1.02, 4.92, 0, 0.82, 0x3a2a20, 'wood', true); F(0, -1.42, 4.1, -1.0, 4.92, 0.82, 0.86, 0x2a2a2a);
    b.bx('g|gl', -1.4, 1.1, 4.5, 0.02, 0.9, 0.7, 0xffffff);
    F(0, 0.72, 4.62, 1.52, 4.95, 0, 0.45, 0x6b5a48, 'wood', true);
    for (let i = 0; i < 4; i++) { b.bx('g|vc', 0.85 + i * 0.2, 0.45, 4.78, 0.11, 0.08, 0.26, [0xf2f2f2, 0x1a1a1a, 0xd23a3a, 0x2a6ad2][i]); b.bx('g|vc', 0.85 + i * 0.2, 0.2, 4.78, 0.11, 0.08, 0.26, [0x2a2a2a, 0xf2f2f2, 0xf2c23a, 0x6a6a6a][i]); }
    for (const [x, c] of [[-1.15, 0x1d2a3a], [-0.85, 0x7a6a4a]]) b.bx('g|vc', x, 1.05, 4.88, 0.24, 0.75, 0.12, c);
    b.cy('g|vc', -1.1, 0, 0.85, 0.2, 0.38, 0xd9d4ca, 10, 0.16); b.sp('g|hedge', -1.1, 0.95, 0.85, 0.42, 0.55, 0.42, 0x7fbf6a, 0.3); solid(0, -1.35, 0.65, -0.85, 1.05, 1.2);
    /* ===== living room ===== */
    F(0, -7.95, -0.8, -7.45, 3.4, 0, 0.5, 0xf2f2f2, 'vcg', true);
    b.bb('g|vc', -7.93, 0.9, -0.05, -7.86, 2.42, 2.65, 0x111215); b.bb('g|pwr', -7.86, 0.95, 0.0, -7.85, 2.37, 2.6, 0x07080b);
    b.bb('g|pwr', -7.85, 0.93, 2.5, -7.84, 0.95, 2.54, 0xff2a20);                               // the TV's standby LED
    glowW(0, 'z', -7.95, 1.3, 1.65, 3.6, 2.4, 0x7a3dff, 1); glowW(0, 'z', -7.95, 1.3, 0.25, 4.6, 0.5, 0x5a2aff, 1);
    b.bb('g|pwr', -7.95, 2.78, -0.8, -7.9, 2.8, 3.4, 0x9a5cff);                                  // the LED strip in the cove
    b.fq('g|rug', -7.2, -1.2, -3.6, 3.8, 0.008, 0xffffff);
    F(0, -5.6, -0.6, -3.3, 0.4, 0, 0.42, 0x6a6d72, 'vc', true); F(0, -4.3, 0.4, -3.3, 3.4, 0, 0.42, 0x6a6d72, 'vc', true);
    F(0, -3.52, -0.6, -3.3, 3.4, 0.42, 0.88, 0x63666b); F(0, -5.6, -0.62, -3.3, -0.4, 0.42, 0.75, 0x63666b);
    for (let i = 0; i < 4; i++) b.bx('g|vc', -3.9, 0.42, -0.1 + i * 0.95, 0.75, 0.12, 0.88, 0x74777c);
    b.sp('g|vc', -3.75, 0.72, 2.9, 0.12, 0.2, 0.2, 0xd8b23a); b.sp('g|vc', -3.75, 0.7, 0.1, 0.12, 0.2, 0.2, 0x2a2a2a); b.bx('g|vc', -4.9, 0.42, -0.1, 0.9, 0.06, 0.7, 0x8a2a3a); // cushions, a throw
    F(0, -6.1, 0.7, -4.9, 2.1, 0, 0.36, 0x2a2a2c, 'vc', true); F(0, -6.12, 0.68, -4.88, 2.12, 0.36, 0.4, 0xf2f0ea, 'vcg');
    b.bx('g|vc', -5.9, 0.4, 1.9, 0.25, 0.02, 0.18, 0x222222); b.cy('g|vcg', -5.2, 0.4, 0.95, 0.05, 0.12, 0x2aa86a, 8); b.cy('g|vcg', -5.05, 0.4, 1.0, 0.035, 0.18, 0xe8e0c8, 8);   // remote, energy drink, a bottle
    b.cy('g|vcg', -3.15, 0, -1.05, 0.15, 0.03, 0x2a2a2a, 10); b.cy('g|vcg', -3.15, 0, -1.05, 0.02, 1.9, 0x2a2a2a, 6); b.sp('g|vc', -3.6, 1.92, -1.05, 0.22, 0.12, 0.22, 0x2a2a2a); solid(0, -3.3, -1.2, -3.0, -0.9, 2);
    b.cy('g|vc', -7.4, 0, 4.4, 0.25, 0.45, 0x2a2a2a, 10, 0.2); b.sp('g|hedge', -7.4, 1.2, 4.4, 0.55, 0.75, 0.55, 0x6fb35a, 0.35); solid(0, -7.7, 4.1, -7.1, 4.7, 1.6);
    b.qd('g|art', -2.35, 1.55, 4.86, 1.2, 0.9, Math.PI, P.moon); b.bb('g|vc', -2.98, 1.08, 4.86, -1.72, 2.02, 4.9, 0xd4b45a);
    b.qd('g|art', -7.88 + 0.01, 1.6, -3.75, 0.8, 0.8, Math.PI / 2, P.logo);
    // a bar cart by the column (bottles catching the torch)
    F(0, -2.6, -1.1, -2.0, -0.6, 0, 0.82, 0xc9a24a, 'vcg', true); for (let i = 0; i < 5; i++) b.cy('g|gl', -2.5 + i * 0.11, 0.82, -0.85, 0.04, 0.28 + (i % 2) * 0.06, 0xffffff, 8);
    pool(0, -6.4, 3.4, -1.7, 4.75); pool(0, -7.4, -4.6, -6.1, -2.9);
    /* ===== kitchen + dining ===== */
    F(0, -1.3, -5.98, 5.6, -5.38, 0, 0.86, 0x34363a, 'vc', true); F(0, -1.32, -5.98, 5.62, -5.34, 0.86, 0.92, 0xeeeae2, 'vcg');
    F(0, -1.3, -5.98, 0.4, -5.6, 1.5, 2.3, 0x34363a); F(0, 3.6, -5.98, 5.6, -5.6, 1.5, 2.3, 0x34363a);
    b.bb('g|pwr', -1.3, 1.48, -5.62, 0.4, 1.5, -5.6, 0xfff2dc); b.bb('g|pwr', 3.6, 1.48, -5.62, 5.6, 1.5, -5.6, 0xfff2dc);    // under-cabinet strip (left on)
    b.fq('g|pwrG', -1.3, -5.95, 5.6, -5.4, 0.93, 0xffe2b8);
    b.bx('g|vcg', 2.0, 0.92, -5.68, 0.7, 0.02, 0.4, 0x9aa0a6); b.cy('g|vcg', 2.0, 0.92, -5.86, 0.02, 0.35, 0xc9ccd0, 6);
    for (let i = 0; i < 3; i++) { b.cy('g|art', 2.9 + i * 0.28, 0.92, -5.75, 0.12, 0.32, 0xffffff, 10); }
    b.cy('g|vc', 3.9, 0.92, -5.75, 0.09, 0.18, 0xd04a2a, 8); b.bx('g|vc', 5.1, 0.92, -5.75, 0.4, 0.3, 0.3, 0x2a2a2a);      // a kettle, the microwave
    F(0, 7.2, -1.4, 7.9, -0.4, 0, 1.85, 0xb9bdc2, 'vcg', true); b.qd('g|art', 7.19, 0.9, -0.9, 0.8, 0.7, -Math.PI / 2, P.fridge);
    b.bb('g|pwr', 7.18, 1.25, -1.25, 7.19, 1.45, -1.1, 0x4ac8ff); b.fq('g|pwrG', 5.9, -1.9, 7.2, -0.1, 0.01, 0x2a7ad0);
    F(0, 0.4, -3.6, 3.0, -2.6, 0, 0.86, 0x2f3135, 'vc', true); F(0, 0.35, -3.65, 3.05, -2.55, 0.86, 0.92, 0xf0ede6, 'vcg');
    for (const x of [0.9, 1.7, 2.5]) { b.cy('g|vcg', x, 0, -2.2, 0.03, 0.68, 0x2a2a2a, 6); b.cy('g|vc', x, 0.66, -2.2, 0.19, 0.06, 0x8a6a4a, 10); }
    b.bx('g|vc', 0.9, 0.92, -3.1, 0.45, 0.05, 0.45, 0xc9a66e); b.fq('g|art', 0.68, -3.32, 1.12, -2.88, 0.972, 0xffffff, P.pizza); b.bx('g|vc', 0.95, 0.97, -3.05, 0.45, 0.05, 0.45, 0xc9a66e);
    for (let i = 0; i < 3; i++) b.cy('g|art', 2.55 + (i % 2) * 0.2, 0.92 + (i > 1 ? 0.36 : 0), -3.35 + (i === 1 ? 0.25 : 0), 0.12, 0.34, 0xffffff, 10);
    F(0, 4.2, -3.3, 6.8, -2.3, 0.72, 0.77, 0x8a6240, 'wood'); for (const [x, z] of [[4.3, -3.2], [6.7, -3.2], [4.3, -2.4], [6.7, -2.4]]) b.bx('g|vc', x, 0, z, 0.06, 0.72, 0.06, 0x2a2a2a); solid(0, 4.2, -3.3, 6.8, -2.3, 0.77);
    for (const x of [4.7, 5.5, 6.3]) for (const s of [-1, 1]) { const z = -2.8 + s * 0.78; b.bx('g|vc', x, 0, z, 0.44, 0.45, 0.44, 0x2a2a2a); b.bx('g|vc', x, 0.45, z + s * 0.2, 0.44, 0.45, 0.05, 0x3a3a3a); solid(0, x - 0.22, z - 0.22, x + 0.22, z + 0.22, 0.9); }
    for (const x of [4.9, 6.1]) { b.cy('g|vc', x, 1.9, -2.8, 0.005, 0.9, 0x111111, 4); b.cy('g|vcg', x, 1.75, -2.8, 0.2, 0.15, 0x1a1a1a, 10, 0.05); }
    for (let i = 0; i < 4; i++) { const bx = 7.25 + (i % 2) * 0.05, by = i * 0.42; b.bx('g|vc', bx, by, -5.3, 0.62, 0.42, 0.5, 0xb89462); b.qd('g|art', bx - 0.32, by + 0.21, -5.3, 0.42, 0.28, -Math.PI / 2, P.merch); } solid(0, 6.9, -5.6, 7.6, -5.0, 1.7);
    pool(0, 1.6, -0.1, 2.4, 0.4);
    /* ===== office ===== */
    F(0, 4.3, 3.6, 6.9, 4.4, 0.72, 0.76, 0x101215, 'vcg'); for (const [x, z] of [[4.35, 3.65], [6.85, 3.65], [4.35, 4.35], [6.85, 4.35]]) b.bx('g|vcg', x, 0, z, 0.05, 0.72, 0.05, 0x2a2a2a); solid(0, 4.3, 3.6, 6.9, 4.4, 0.76);
    for (const [x, r] of [[4.9, 0.25], [5.6, 0], [6.3, -0.25]]) { b.bx('g|vc', x, 0.76, 4.3, 0.08, 0.22, 0.08, 0x1a1a1a); b.bx('g|vc', x, 0.98, 4.3, 0.66, 0.4, 0.04, 0x111111, r); b.qd('g|pwrA', x - Math.sin(r) * 0.03, 1.18, 4.3 - 0.025, 0.6, 0.34, Math.PI + r, P.chart, 0x6a6a6a); }
    b.fq('g|pwrG', 4.4, 3.2, 6.8, 4.3, 0.77, 0xff4860);
    b.cy('g|vc', 5.6, 0, 3.1, 0.3, 0.05, 0x1a1a1a, 10); b.cy('g|vc', 5.6, 0.05, 3.1, 0.03, 0.4, 0x2a2a2a, 6); b.bx('g|vc', 5.6, 0.45, 3.1, 0.55, 0.08, 0.55, 0x2a2a2a); b.bx('g|vc', 5.6, 0.5, 2.85, 0.55, 0.7, 0.08, 0x2a2a2a); solid(0, 5.3, 2.8, 5.9, 3.4, 1.1);
    F(0, 7.55, 3.8, 7.95, 4.9, 0, 2.0, 0x3a2a20, 'wood', true); for (let i = 0; i < 4; i++) b.qd('g|art', 7.54, 0.3 + i * 0.48, 4.35, 1.05, 0.36, -Math.PI / 2, P.books);
    b.qd('g|art', 6.6, 1.55, 0.6, 1.8, 0.9, 0, P.board); b.qd('g|art', 3.6, 1.95, 0.6, 0.5, 0.38, 0, P.cert);
    b.bx('g|vcg', 3.02, 0.95, 2.55, 0.46, 0.8, 0.72, 0x3a3d42);                                          // the wall safe (its door is a pivot)
    b.bb('g|vc', 2.8, 0.98, 2.22, 3.23, 1.72, 2.88, 0x16181b);
    b.fq('g|rug', 3.0, 1.6, 6.8, 3.4, 0.008, 0xbbbbbb);
    pool(0, 4.9, 3.6, 7.1, 4.8);
    /* ===== upstairs hall ===== */
    F(1, -0.7, 4.35, 0.9, 4.9, 0.72, 0.76, 0xd8d4cc, 'vcg'); for (const x of [-0.65, 0.85]) b.bx('u|vc', x, 3, 4.62, 0.05, 0.72, 0.5, 0x2a2a2a); solid(1, -0.7, 4.35, 0.9, 4.9, 0.76);
    b.qd('u|art', -1.41, 4.55, 2.6, 1.1, 0.65, Math.PI / 2, P.chart); b.bb('u|vc', -1.43, 4.18, 2.03, -1.41, 4.92, 3.17, 0x111111);
    b.cy('u|vc', 1.1, 3, -1.0, 0.22, 0.5, 0xe8e2d8, 10, 0.18); b.sp('u|hedge', 1.1, 4.0, -1.0, 0.35, 0.55, 0.35, 0x7fbf6a, 0.3); solid(1, 0.85, -1.25, 1.35, -0.75, 1.3);
    b.fq('u|rug', -1.0, 0.0, 1.1, 4.2, 3.008, 0x9a9a9a);
    pool(1, -0.4, 3.6, 1.6, 4.7);
    /* ===== master bedroom ===== */
    F(1, -8, -3.6, -7.85, -1.4, 0, 1.3, 0x4a4d52); F(1, -7.85, -3.55, -5.8, -1.45, 0, 0.42, 0x2e2f33, 'vc', true); F(1, -7.85, -3.5, -5.85, -1.5, 0.42, 0.6, 0xe9e6df, 'vc');
    b.bb('u|vc', -6.9, 3.6, -3.55, -5.8, 3.66, -1.45, 0x2a3a5a);                                     // the duvet kicked down
    for (const z of [-3.0, -2.0]) b.sp('u|vc', -7.55, 3.68, z, 0.22, 0.09, 0.38, 0xf4f2ec);
    for (const z0 of [-4.2, -1.3]) F(1, -7.95, z0, -7.5, z0 + 0.5, 0, 0.55, 0x2e2f33, 'vc', true);
    b.qd('u|pwrA', -7.6, 3.62, -4.15 + 0.0, 0.18, 0.09, Math.PI / 2, P.clock); b.fq('u|pwrG', -7.95, -4.6, -7.2, -3.6, 3.56, 0xff3a2a);
    b.cy('u|vc', -7.72, 3.55, -0.88, 0.04, 0.12, 0xf2f2f2, 8);                                     // a shaker on the night stand
    b.qd('u|art', -7.94, 4.75, -2.5, 0.85, 1.05, Math.PI / 2, P.grind);
    F(1, -2.1, -5.4, -1.6, -3.8, 0, 0.9, 0x3a2a20, 'wood', true); b.bx('u|gl', -1.62, 4.1, -4.6, 0.02, 0.9, 0.8, 0xffffff);
    b.bb('u|vc', -1.63, 3.9, -3.2, -1.58, 4.75, -1.8, 0x111215); b.bb('u|pwr', -1.64, 3.92, -1.95, -1.635, 3.94, -1.9, 0xff2a20);
    b.fq('u|rug', -7.3, -4.4, -4.5, -0.6, 3.008, 0xd0c8be);
    for (const [x, z, w, d, c] of [[-4.2, -2.1, 0.6, 0.45, 0x2a2a3a], [-3.5, -3.4, 0.5, 0.35, 0x8a2a2a], [-5.2, 0.6, 0.55, 0.4, 0xdcdcdc]]) b.bx('u|vc', x, 3.0, z, w, 0.05, d, c, 0.4); // clothes on the floor
    pool(1, -7.4, 0.3, -5.9, 1.4);
    /* ===== walk-in closet: the sneaker wall ===== */
    for (let i = 0; i < 4; i++) { const y = 0.55 + i * 0.45; F(1, -7.95, 1.9, -7.5, 4.7, y, y + 0.03, 0xf2f2f2);
      b.bb('u|pwr', -7.52, 3 + y + 0.03, 1.9, -7.5, 3 + y + 0.05, 4.7, 0xbfe8ff);
      for (let j = 0; j < 7; j++) { const z = 2.05 + j * 0.38; if ((i === 1 && j === 3) || (i === 2 && j === 1)) continue; b.bx('u|vc', -7.72, 3 + y + 0.03, z, 0.3, 0.11, 0.12, [0xf2f2f2, 0x1a1a1a, 0xd23a3a, 0x2a6ad2, 0x3ac27a, 0xf2c23a, 0x8a5adf][(i * 3 + j) % 7]); } }
    glowW(1, 'z', -7.95, 3.3, 1.5, 2.8, 2.2, 0x6fb8ff, 1); solid(1, -7.95, 1.9, -7.5, 4.7, 2.2);
    F(1, -5.2, 2.8, -4.0, 3.8, 0, 0.88, 0xf2f0ea, 'vcg', true);
    b.bb('u|vcg', -7.3, 4.75, 4.82, -2.0, 4.78, 4.85, 0xc9ccd0); for (let i = 0; i < 16; i++) b.bx('u|vc', -7.1 + i * 0.33, 3.85, 4.75, 0.06, 0.9 + (i % 3) * 0.12, 0.42, [0x1a1a1a, 0xf2f2f2, 0x6a7a8a, 0xb8a070, 0x2a3a5a][i % 5]); solid(1, -7.3, 4.5, -2.0, 4.95, 2);
    pool(1, -6.8, 3.6, -5.2, 4.7);
    /* ===== bathroom ===== */
    F(1, -1.4, -5.92, 0.3, -5.1, 0, 0.55, 0xf4f4f2, 'vcg', true); b.bb('u|water', -1.3, 3.45, -5.85, 0.2, 3.47, -5.2, 0xbfe8ff);
    F(1, 0.4, -5.95, 1.9, -5.45, 0, 0.85, 0x6a5a48, 'wood', true); F(1, 0.38, -5.97, 1.92, -5.43, 0.85, 0.9, 0xf2f2f2, 'vcg'); b.bx('u|gl', 1.15, 4.05, -5.96, 1.3, 0.9, 0.02, 0xffffff);
    b.bx('u|vcg', 1.6, 3.0, -3.0, 0.4, 0.42, 0.55, 0xf4f4f2); b.bx('u|vcg', 1.6, 3.42, -2.75, 0.4, 0.35, 0.15, 0xf4f4f2); solid(1, 1.35, -3.3, 1.85, -2.65, 0.8);
    for (const c of [0xe8d8c8, 0x3a6a8a]) b.bx('u|vc', -1.4, 4.0, c === 0xe8d8c8 ? -3.6 : -4.1, 0.06, 0.7, 0.4, c);
    /* ===== gaming room ===== */
    F(1, 2.6, -5.95, 6.6, -5.15, 0.72, 0.76, 0x111214, 'vc'); for (const x of [2.65, 6.55]) b.bx('u|vc', x, 3.0, -5.55, 0.06, 0.72, 0.75, 0x111214); solid(1, 2.6, -5.95, 6.6, -5.15, 0.76);
    for (const [x, r] of [[3.9, -0.3], [4.6, 0], [5.3, 0.3]]) { b.bx('u|vc', x, 3.76, -5.75, 0.6, 0.38, 0.04, 0x111111, r); b.qd('u|pwrA', x + Math.sin(r) * 0.03, 3.95, -5.75 + 0.025, 0.56, 0.32, r, P.gg, 0x5a5a5a); }
    b.bb('u|pwr', 2.6, 3.74, -5.16, 6.6, 3.76, -5.14, 0x2ae8ff); b.fq('u|pwrG', 2.4, -5.1, 6.8, -3.8, 3.01, 0x2a9aff);
    b.bb('u|pwr', 2.1, 5.76, -5.9, 7.9, 5.79, -5.85, 0xff3bd0); b.bb('u|pwr', 2.1, 5.76, -1.65, 7.9, 5.79, -1.6, 0x29e0ff);
    glowW(1, 'x', -6, 5.0, 5.2, 5.8, 1.4, 0xff3bd0, 1); glowW(1, 'x', -1.5, 5.0, 5.2, 5.8, 1.4, 0x29e0ff, -1);
    b.cy('u|vc', 4.6, 3.0, -4.4, 0.32, 0.06, 0x1a1a1a, 8); b.cy('u|vc', 4.6, 3.06, -4.4, 0.04, 0.4, 0x2a2a2a, 6); b.bx('u|vc', 4.6, 3.46, -4.4, 0.6, 0.1, 0.6, 0xc22a3a); b.bx('u|vc', 4.6, 3.5, -4.1, 0.58, 0.9, 0.12, 0x1a1a1a); b.bx('u|vc', 4.6, 3.75, -4.06, 0.3, 0.5, 0.06, 0xc22a3a); solid(1, 4.25, -4.75, 4.95, -4.0, 1.4);
    F(1, 7.1, -2.7, 7.7, -2.1, 0, 0.48, 0x2a2a2a, 'vc', true); b.sp('u|vc', 6.4, 3.3, -2.3, 0.5, 0.32, 0.5, 0x3a2a5a, 0.1); solid(1, 6.0, -2.7, 6.8, -1.9, 0.6);
    b.qd('u|art', 2.09, 4.6, -3.8, 1.0, 0.9, Math.PI / 2, P.gg);
    F(1, 7.3, -5.9, 7.9, -5.1, 0, 0.85, 0x1a1a1a, 'vc', true); b.bb('u|pwr', 7.28, 3.1, -5.85, 7.3, 3.8, -5.15, 0x3ab0ff);
    b.fq('u|rug', 3.0, -5.0, 6.4, -2.4, 3.008, 0x5a4a7a);
    /* ===== guest room (nobody's ever slept here) ===== */
    F(1, 2.75, 2.0, 4.85, 3.6, 0, 0.5, 0xe2ded4, 'vc', true); b.bx('u|vc', 3.0, 3.5, 2.8, 0.3, 0.12, 1.3, 0xf4f2ec); F(1, 2.72, 2.0, 2.8, 3.6, 0, 1.1, 0x8a7a68, 'wood');
    F(1, 5.9, 4.2, 7.3, 4.9, 0.72, 0.76, 0xd8d4cc, 'vcg'); for (const x of [5.95, 7.25]) b.bx('u|vc', x, 3, 4.55, 0.05, 0.72, 0.6, 0x2a2a2a); solid(1, 5.9, 4.2, 7.3, 4.9, 0.76);
    b.bx('u|vc', 7.2, 3.0, 1.3, 0.5, 0.15, 1.1, 0x1a1a1a); b.bx('u|vc', 7.2, 3.15, 1.6, 0.1, 0.9, 0.1, 0x2a2a2a); b.bx('u|vc', 7.2, 3.95, 1.55, 0.45, 0.06, 0.25, 0x2a2a2a); b.bx('u|vc', 7.2, 3.55, 1.05, 0.25, 0.08, 0.3, 0x1a1a1a); solid(1, 6.9, 0.7, 7.5, 1.9, 1);
    for (let i = 0; i < 5; i++) b.cy('u|art', 3.2 + (i % 3) * 0.28, 3 + (i > 2 ? 0.36 : 0), 4.6 - (i % 2) * 0.1, 0.13, 0.36, 0xffffff, 10); solid(1, 2.9, 4.3, 3.9, 4.9, 0.8);
    // two suitcases stood against the wall beside the door (clear of the doorway: the room is reached through it)
    b.bx('u|vc', 3.25, 3.0, 0.74, 0.5, 0.7, 0.3, 0x2a2a3a); b.bx('u|vc', 3.78, 3.0, 0.74, 0.45, 0.55, 0.28, 0xb83a3a); solid(1, 2.95, 0.55, 4.05, 0.92, 0.7);
    for (let i = 0; i < 3; i++) { b.bx('u|vc', 6.0 + i * 0.05, 3 + i * 0.42, 2.0, 0.62, 0.42, 0.5, 0xb89462); b.qd('u|art', 6.0 + i * 0.05, 3.21 + i * 0.42, 1.74, 0.42, 0.28, Math.PI, P.merch); } solid(1, 5.65, 1.7, 6.4, 2.3, 1.3);
    pool(1, 4.8, 3.6, 7.0, 4.75);
    this.details(b, solid, IN);
    b.k = 1;
    /* ===== outside: lamp fittings over the doors (motion lights), the camera bracket ===== */
    for (const [x, y, z] of [[0, 2.45, 5.3], [8.25, 2.6, -1], [-2, 2.6, -6.25]]) b.bx('y|vcg', x, y, z, 0.3, 0.14, 0.18, 0x2a2c30);
  },
  // the small things that make it read as a real home
  details(b, solid, IN) {
    b.k = IN;
    // flush ceiling lights (off) in every room
    for (const [L, x, z] of [[0, -4.8, -2.6], [0, -4.8, 2.6], [0, 0, 2.6], [0, 1.6, -3.1], [0, 5.3, 2.7], [1, 0, 2.6], [1, -4.8, -2.3], [1, -4.8, 3.2], [1, 0.2, -3.8], [1, 5, -3.8], [1, 5.3, 2.8], [1, 4.5, -0.5]]) {
      b.cy((L ? 'u' : 'g') + '|vc', x, L * 3 + 2.74, z, 0.19, 0.05, 0xf4f2ee, 14); b.cy((L ? 'u' : 'g') + '|vc', x, L * 3 + 2.72, z, 0.15, 0.02, 0xdedad2, 14); }
    // Israeli split AC units high on the walls, a green standby LED each
    for (const [L, x, z, ry] of [[0, -2.4, -5.86, 0], [1, -5.2, 1.34, Math.PI], [1, 6.4, -1.66, Math.PI], [0, 6.2, 0.66, 0]]) {
      const lay = L ? 'u' : 'g'; b.bx(lay + '|vc', x, L * 3 + 2.25, z + (ry ? -0.04 : 0.04), 0.92, 0.28, 0.2, 0xf2f2f0, ry); b.bx(lay + '|pwr', x + 0.3, L * 3 + 2.3, z + (ry ? -0.15 : 0.15), 0.03, 0.02, 0.01, 0x3aff6a); }
    // curtains: linen in the living room, heavy blackout in the bedroom, the guest room
    for (const [L, x, z, w, h, col] of [[0, -7.1, 4.84, 0.45, 2.6, 0xd8d2c4], [0, -2.9, 4.84, 0.45, 2.6, 0xd8d2c4], [1, -6.9, -5.84, 0.5, 2.6, 0x2e3a4a], [1, -3.1, -5.84, 0.5, 2.6, 0x2e3a4a], [1, 4.1, 4.84, 0.4, 2.5, 0xb8c4b0], [1, 6.9, 4.84, 0.4, 2.5, 0xb8c4b0]]) {
      const lay = L ? 'u' : 'g'; for (let i = 0; i < 3; i++) b.bx(lay + '|vc', x - w / 2 + (i + 0.5) * w / 3, L * 3 + 0.05, z + (i % 2 ? 0.03 : -0.03), w / 3 + 0.02, h, 0.06, col); b.bx(lay + '|vcg', x, L * 3 + 2.68, z, w + 0.1, 0.03, 0.03, 0x8a8a8a); }
    // kitchen: the cooktop, a fruit bowl, a dish rack
    b.bx('g|vcg', -0.95, 0.92, -5.68, 0.6, 0.01, 0.5, 0x0a0a0c); for (const [dx, dz] of [[-0.14, -0.12], [0.14, -0.12], [-0.14, 0.12], [0.14, 0.12]]) b.cy('g|vc', -0.95 + dx, 0.93, -5.68 + dz, 0.08, 0.002, 0x2a2a2e, 12);
    b.cy('g|vcg', 2.3, 0.92, -2.95, 0.16, 0.07, 0xd8d2c4, 12, 0.2); for (const [dx, dz, c] of [[0, 0, 0xe8a02a], [0.06, 0.05, 0xd8342c], [-0.06, 0.04, 0x9ac23a], [0.02, -0.06, 0xe8a02a]]) b.sp('g|vc', 2.3 + dx, 1.03, -2.95 + dz, 0.045, 0.045, 0.045, c);
    // the robot vacuum dock in the entry (a blinking LED), a scooter helmet on the bench
    b.bx('g|vc', -1.2, 0, 1.6, 0.28, 0.1, 0.12, 0x1a1a1a); b.cy('g|vc', -0.95, 0, 1.75, 0.17, 0.08, 0x2a2a2c, 14); b.bx('g|pwr', -1.2, 0.1, 1.67, 0.02, 0.005, 0.02, 0x3ab0ff);
    b.sp('g|vc', 1.2, 0.52, 4.8, 0.14, 0.11, 0.15, 0xf2f2f2);
    // the living room: a game controller + cans on the coffee table, a gaming bean bag
    b.bx('g|vc', -5.7, 0.4, 1.0, 0.15, 0.04, 0.1, 0x1a1a1a); for (let i = 0; i < 4; i++) b.cy('g|vcg', -5.5 + (i % 2) * 0.08, 0.4 + (i > 1 ? 0.12 : 0), 1.55 + (i % 2 ? 0.02 : 0), 0.033, 0.12, i % 3 ? 0x2aa86a : 0xe8e8e8, 8);
    b.sp('g|vc', -6.6, 0.3, 3.4, 0.45, 0.32, 0.45, 0x1a1a2a, 0.1); solid(0, -7.0, 3.0, -6.2, 3.8, 0.6);
    // upstairs: a laundry basket, a towel on the bed, chargers glowing
    b.cy('u|vc', -2.0, 3, 0.9, 0.22, 0.45, 0xd8cfb8, 10, 0.25); b.sp('u|vc', -2.0, 3.45, 0.9, 0.2, 0.06, 0.2, 0x5a7aa8);
    b.bb('u|pwr', -7.7, 3.56, -1.18, -7.66, 3.57, -1.14, 0x3aff8a);
    b.k = 1;
    // outside: solar path lights, the e-scooter, a mailbox, the garden hose, the outdoor shower, pergola string lights
    for (let z = 6.2; z < 10.6; z += 1.4) for (const x of [-0.95, 0.95]) { b.cy('y|vcg', x, 0, z, 0.03, 0.32, 0x2a2a2a, 6); b.cy('y|emi', x, 0.32, z, 0.05, 0.04, 0xbfe0ff, 8); b.fq('y|glow', x - 0.35, z - 0.35, x + 0.35, z + 0.35, 0.012, 0x6a90c8); }
    b.bx('y|vc', -2.6, 0.08, 10.2, 0.16, 0.05, 0.95, 0x1a1a1a); b.cy('y|vcg', -2.6, 0.12, 10.62, 0.02, 1.0, 0x3a3a3a, 6); b.bx('y|vc', -2.6, 1.1, 10.62, 0.5, 0.03, 0.03, 0x1a1a1a); b.cy('y|vc', -2.6, 0.02, 9.8, 0.1, 0.06, 0x1a1a1a, 10, undefined, 'x'); b.cy('y|vc', -2.6, 0.02, 10.6, 0.1, 0.06, 0x1a1a1a, 10, undefined, 'x');
    solid(0, -2.75, 9.7, -2.45, 10.75, 1);
    b.bx('y|vcg', 1.25, 0.65, 11.2, 0.36, 0.42, 0.18, 0xb8b2a8); b.bx('y|vc', 1.25, 0.86, 11.3, 0.25, 0.02, 0.005, 0x1a1a1a);
    b.cy('y|vc', 8.4, 0.4, 3.9, 0.22, 0.1, 0x2a6a3a, 14, undefined, 'x'); b.cy('y|vc', 8.4, 0.4, 3.9, 0.08, 0.12, 0x3a8a4a, 10, undefined, 'x');
    b.cy('y|vcg', 2.8, 0, -10.0, 0.04, 2.2, 0xc9ccd0, 8); b.bx('y|vcg', 2.8, 2.15, -10.15, 0.06, 0.04, 0.3, 0xc9ccd0); b.cy('y|vcg', 2.8, 2.08, -10.3, 0.1, 0.03, 0xc9ccd0, 10); solid(0, 2.65, -10.15, 2.95, -9.85, 2);
    for (let i = 0; i < 18; i++) { const x = -7.9 + i * 0.4, z = -9.1 + Math.sin(i * 0.7) * 0.04; b.sp('y|emi', x, 2.62 - Math.abs(Math.sin(i * 0.39)) * 0.12, z, 0.035, 0.045, 0.035, 0xffc878); }
    b.fq('y|glow', -8.2, -10.2, -0.8, -7.6, 0.015, 0x6a4a20);
  },
  /* ---------------------------------------------------------------- loot props (each its own small group: it vanishes when taken) */
  prop(kind, raw) {
    const b = this.builder(), P = this.P; b.k = 0.9;
    switch (kind) {
      case 'bowl': b.cy('y|vcg', 0, 0, 0, 0.13, 0.05, 0x2a2a2a, 10, 0.16); b.bx('y|vc', 0.02, 0.05, 0, 0.12, 0.02, 0.09, 0x6a4a2a); b.bx('y|vcg', -0.05, 0.06, 0.02, 0.06, 0.01, 0.025, 0xd0d4d8); break;
      case 'sneakers': for (const s of [-0.07, 0.07]) { b.bx('y|vc', s, 0, 0, 0.1, 0.04, 0.29, 0xf4f4f4); b.bx('y|vc', s, 0.04, -0.02, 0.1, 0.07, 0.22, kind === 'sneakers' ? 0x2a6ad2 : 0); b.bx('y|vc', s, 0.04, 0.09, 0.09, 0.04, 0.08, 0xd2d23a); } break;
      case 'console': b.bx('y|vc', 0, 0, 0, 0.3, 0.07, 0.26, 0x101114); b.bx('y|pwr', 0.12, 0.071, 0.1, 0.03, 0.004, 0.03, 0x3ab0ff); b.bx('y|vc', 0.25, 0, 0.05, 0.14, 0.05, 0.09, 0x1a1a1a); break;
      case 'trophy': b.bx('y|vc', 0, 0, 0, 0.16, 0.06, 0.16, 0x2a2a2a); b.cy('y|vcg', 0, 0.06, 0, 0.03, 0.18, 0xd8b23a, 8); b.sp('y|vcg', 0, 0.32, 0, 0.11, 0.09, 0.11, 0xe8c24a); break;
      case 'tablet': b.bx('y|vc', 0, 0, 0, 0.18, 0.01, 0.25, 0x1a1a1a); b.bx('y|pwr', 0, 0.011, 0, 0.16, 0.001, 0.22, 0x0a0c12); break;
      case 'speaker': b.cy('y|vc', 0, 0, 0, 0.11, 0.95, 0x2a2a2c, 12); b.cy('y|pwr', 0, 0.95, 0, 0.09, 0.01, 0x2ae8ff, 12); break;
      case 'jar': b.cy('y|gl', 0, 0, 0, 0.11, 0.24, 0xffffff, 10); b.cy('y|vc', 0, 0.02, 0, 0.09, 0.18, 0x5a9a5a, 10); b.cy('y|vc', 0, 0.24, 0, 0.1, 0.04, 0xb8862a, 10); break;
      case 'espresso': b.bx('y|vcg', 0, 0, 0, 0.32, 0.38, 0.38, 0xc9ccd0); b.bx('y|vc', 0, 0.12, 0.17, 0.12, 0.1, 0.06, 0x1a1a1a); b.bx('y|pwr', 0.1, 0.3, 0.191, 0.04, 0.02, 0.002, 0x3aff8a); break;
      case 'bottle': b.cy('y|gl', 0, 0, 0, 0.05, 0.24, 0xffffff, 8); b.cy('y|vc', 0, 0.01, 0, 0.045, 0.16, 0xb8661a, 8); b.cy('y|vc', 0, 0.24, 0, 0.018, 0.09, 0x2a2a2a, 6); break;
      case 'laptop': b.bx('y|vcg', 0, 0, 0, 0.34, 0.02, 0.24, 0x8a8f96); b.bx('y|vcg', 0, 0.02, -0.11, 0.34, 0.22, 0.015, 0x8a8f96, 0.0); b.bx('y|pwr', 0, 0.035, -0.1, 0.3, 0.18, 0.002, 0x0a1020); break;
      case 'hwallet': b.bx('y|vc', 0, 0, 0, 0.09, 0.015, 0.05, 0x1a1a1a); b.bx('y|vcg', 0, 0.015, 0, 0.05, 0.003, 0.03, 0xd8b23a); break;
      case 'rig': for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.bx('y|vcg', s * 0.28, 0, (i - 1.5) * 0.3, 0.025, 0.7, 0.025, 0x9aa0a6);
        b.bx('y|vcg', 0, 0.68, 0, 0.6, 0.03, 0.95, 0x9aa0a6); for (let i = 0; i < 6; i++) { b.bx('y|vc', 0, 0.71, -0.4 + i * 0.16, 0.5, 0.2, 0.04, 0x1a1a1a); b.bx('y|pwr', 0.22, 0.86, -0.4 + i * 0.16, 0.03, 0.03, 0.045, i % 2 ? 0x3aff8a : 0x2ae8ff); }
        b.bx('y|vc', 0, 0.2, 0, 0.4, 0.15, 0.3, 0x2a2a2a); break;
      case 'cash': for (let i = 0; i < 6; i++) b.bx('y|vc', (i % 2) * 0.17 - 0.085, Math.floor(i / 2) * 0.09, 0, 0.16, 0.085, 0.3, 0x7aa86a); for (let i = 0; i < 3; i++) b.bx('y|vc', 0, i * 0.09 + 0.03, 0, 0.36, 0.025, 0.06, 0xe8d8a8); break;
      case 'gold': for (let i = 0; i < 4; i++) b.cy('y|vcg', (i % 2) * 0.07 - 0.035, Math.floor(i / 2) * 0.025, (i % 3) * 0.03, 0.03, 0.02, 0xf0c24a, 10); b.bx('y|vc', 0.12, 0, 0, 0.12, 0.05, 0.08, 0x3a2a5a); break;
      case 'gpu': b.bx('y|vc', 0, 0, 0, 0.3, 0.05, 0.12, 0x1a1a1a); for (const x of [-0.08, 0.08]) b.cy('y|vc', x, 0.05, 0, 0.045, 0.005, 0x3a3a3a, 10); b.bx('y|pwr', 0, 0.051, 0.058, 0.25, 0.006, 0.004, 0xff3bd0); break;
      case 'vr': b.bx('y|vc', 0, 0, 0, 0.19, 0.1, 0.11, 0xf2f2f2); b.bx('y|vc', 0, 0.02, 0.06, 0.17, 0.06, 0.02, 0x1a1a1a); break;
      case 'drone': b.bx('y|vc', 0, 0, 0, 0.18, 0.06, 0.18, 0x2a2a2c); for (const [x, z] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) { b.bx('y|vc', x / 2, 0.03, z / 2, 0.2, 0.015, 0.02, 0x2a2a2c, Math.atan2(z, x)); b.cy('y|vc', x, 0.05, z, 0.07, 0.006, 0x5a5a5a, 10); } break;
      case 'bag': b.bx('y|vc', 0, 0, 0, 0.34, 0.25, 0.14, 0xc9a27a); b.bx('y|vcg', 0, 0.25, 0, 0.2, 0.08, 0.02, 0xd8b23a); break;
      case 'watchbox': b.bx('y|wood', 0, 0, 0, 0.32, 0.09, 0.18, 0xffffff); b.bx('y|gl', 0, 0.09, 0, 0.3, 0.01, 0.16, 0xffffff); for (let i = 0; i < 4; i++) b.cy('y|vcg', -0.11 + i * 0.075, 0.05, 0, 0.025, 0.03, 0xd8d8d0, 10); break;
      case 'jewel': for (let i = 0; i < 3; i++) b.cy('y|vcg', -0.05 + i * 0.05, 0, (i - 1) * 0.04, 0.07, 0.012, 0xf0c24a, 12, 0.06); break;
      case 'phone': b.bx('y|vc', 0, 0, 0, 0.075, 0.01, 0.155, 0x1a1a1a); b.bx('y|pwr', 0, 0.0105, 0, 0.068, 0.001, 0.145, 0x101a30); break;
      case 'roll': b.cy('y|vc', 0, 0, 0, 0.035, 0.11, 0x7aa86a, 8, undefined, 'x'); b.cy('y|vc', 0.0, 0, 0, 0.037, 0.02, 0xe84a3a, 8, undefined, 'x'); break;
      case 'brush': b.bx('y|vcg', 0, 0, 0, 0.02, 0.02, 0.19, 0xf0c24a); b.bx('y|vc', 0, 0.02, 0.08, 0.018, 0.02, 0.03, 0xf4f4f4); break;
      default: b.bx('y|vc', 0, 0, 0, 0.2, 0.2, 0.2, 0x888888);
    }
    return raw ? b.acc : b.flush();
  },

  // the loot props are part of the static meshes (no draw call of their own): a taken one has its vertices collapsed to one
  // point (nothing is drawn), a restored one gets them back; only the changed span of the position buffer is re-uploaded
  lootSync() {
    if (!this.loot || !this._fl) return;
    const dirty = new Map();
    for (const it of this.loot) {
      const show = !it.taken; if (it.shown === show) continue; it.shown = show;
      for (const [key, st, n, save] of it.rng) {
        const f = this._fl[key]; if (!f || !f.m) continue;
        const at = f.m.geometry.attributes.position, arr = at.array, o = (f.base + st) * 3;
        if (show) arr.set(save, o); else for (let i = o; i < o + n * 3; i += 3) { arr[i] = save[0]; arr[i + 1] = save[1]; arr[i + 2] = save[2]; }
        const d = dirty.get(at) || [Infinity, 0]; d[0] = Math.min(d[0], o); d[1] = Math.max(d[1], o + n * 3); dirty.set(at, d);
      }
    }
    for (const [at, d] of dirty) {
      const r = at.updateRange; if (r.count > 0) { const e = Math.max(r.offset + r.count, d[1]); r.offset = Math.min(r.offset, d[0]); r.count = e - r.offset; } else { r.offset = d[0]; r.count = d[1] - d[0]; }   // a span not uploaded yet: grow it
      at.needsUpdate = true;
    }
  },

  /* ---------------------------------------------------------------- lights (a fixed set: counts never change, so no shader recompiles) */
  /* ~2 a.m.: a low moon behind the house (long shadows toward the street), sodium lamps on the street, the villa dark
     but for its standby + garden lights. MOON = unit vector toward the moon. */
  MOON: { x: -0.26, y: 0.55, z: -0.793 },
  LAMPS: [[-11.5, 12.8, 1], [13.5, 12.8, 1], [1.5, 22.2, -1]],       // sodium street lamps: x, z, facing (+1 = arm over the road toward +z)
  lights(T) {
    const sc = this.scene, low = this.q === 'low', hi = this.q === 'high', L = this.L = {}; this._lights = [];
    const add = l => { sc.add(l); this._lights.push(l); if (l.target) sc.add(l.target); return l; };
    const MO = this.MOON;
    // (light colours are not linearised by the engine: these are linear values, kept low for a night)
    L.hemi = add(new T.HemisphereLight(0x2a3f6e, 0x0a0c10, this.HEMI));
    L.moon = add(new T.DirectionalLight(0x5a7ad8, 0.27)); L.moon.target.position.set(0, 0, 1); L.moon.position.set(MO.x * 60, MO.y * 60, 1 + MO.z * 60);
    if (hi) { // high: the moon is the outdoor shadow light (static world, refreshed on a cadence, see nightStep); med/low: masked + decals
      const s = L.moon.shadow, n = 2048; L.moon.castShadow = true; s.mapSize.set(n, n); s.bias = -0.0005; s.normalBias = 0.05;
      const c = s.camera; c.left = -31; c.right = 31; c.top = 31; c.bottom = -31; c.near = 2; c.far = 130; c.updateProjectionMatrix();
      s.autoUpdate = false; s.needsUpdate = true;
    }
    L.torch = add(new T.SpotLight(0xffeedd, 0, 18, 0.5, 0.82, 1.5));
    if (!low) { const s = L.torch.shadow; L.torch.castShadow = true; s.mapSize.set(hi ? 1024 : 512, hi ? 1024 : 512); s.bias = -0.0008; s.normalBias = 0.02; s.camera.near = 0.15; s.camera.far = 18; }
    L.otorch = add(new T.SpotLight(0xfff6e4, 0, 13, 0.42, 0.7, 1.6));
    L.pool = add(new T.PointLight(0x2ad8ff, 1.1, 11, 1.6)); L.pool.position.set(-2.5, 0.25, -12.5);   // the underwater light, bouncing on the patio + the back wall
    L.street = add(new T.PointLight(0xff9a40, 1.5, 14, 2)); L.street.position.set(-11.5, 4.9, 13.6);
    L.motion = add(new T.PointLight(0xfff2d8, 0, 11, 1.4));
    L.house = add(new T.PointLight(0xfff1dc, 0, 14, 1.2)); L.house.position.set(-2, 2.3, 0);       // the lights come on when it goes loud
    if (!low) {
      L.led = add(new T.PointLight(0x8a4dff, 0.65, 7, 1.6)); L.led.position.set(-7.2, 1.6, 1.3);
      L.led2 = add(new T.PointLight(0x29c8ff, 0.8, 6.5, 1.6)); L.led2.position.set(5, 5.2, -3.8);
      L.fridge = add(new T.PointLight(0x7fc8ff, 0.45, 3.8, 1.6)); L.fridge.position.set(6.9, 1.2, -0.9);
      L.house2 = add(new T.PointLight(0xfff1dc, 0, 13, 1.2)); L.house2.position.set(0, 5.3, -1);    // loud: upstairs; otherwise the torch's bounce
      L.street2 = add(new T.PointLight(0xff9a40, 1.5, 14, 2)); L.street2.position.set(13.5, 4.9, 13.6);
      L.tv = add(new T.SpotLight(0x7f9cff, 1.1, 7.5, 1.2, 1.0, 1.6)); L.tv.position.set(-1.8, 4.3, -2.5); L.tv.target.position.set(-6.5, 3.3, -2.5);  // Sami fell asleep with the TV on
    }
    // the street lamps (poles, sodium heads, the pools on the asphalt), their halos
    const b = this._b; b.k = 1;
    for (const [x, z, f] of this.LAMPS) {
      b.cy('y|vcg', x, 0, z, 0.09, 5.3, 0x34373c, 8); b.cy('y|vcg', x, 0, z, 0.16, 0.5, 0x34373c, 8);
      b.bx('y|vcg', x, 5.1, z + f * 0.45, 0.07, 0.07, 0.9, 0x34373c); b.bx('y|vcg', x, 4.98, z + f * 0.85, 0.34, 0.14, 0.62, 0x2c2f34);
      b.bx('y|emi', x, 4.95, z + f * 0.85, 0.26, 0.03, 0.5, 0xffa24a);
      b.fq('y|glow', x - 5.5, z + f * 0.85 - 5.5, x + 5.5, z + f * 0.85 + 5.5, 0.02, 0xa8541a);
      b.fq('y|glow', x - 2.2, z + f * 0.85 - 2.2, x + 2.2, z + f * 0.85 + 2.2, 0.025, 0x6a3410);
      const h = new T.Sprite(this.M.halo); h.position.set(x, 4.9, z + f * 0.85); h.scale.setScalar(1.35); h.renderOrder = 3; sc.add(h);
      this.solid(0, x - 0.18, z - 0.18, x + 0.18, z + 0.18, 5, false);
    }
  },

  /* ======================================================================= actors: the owner, the dog, the camera, the fixtures, overlays */
  buildActors(T) {
    const sc = this.scene, M = this.M, low = this.q === 'low';
    // Sami Crypto, asleep upstairs
    const orig = HModels.person('civ', { seed: 4242 }); orig.fromModels = true; sc.add(orig.group); if (orig.mesh) { orig.mesh.castShadow = !low; orig.mesh.receiveShadow = !low; }
    this.owner = { rig: orig, x: 0, z: 0, y: 3, L: 1, h: 0, st: 'sleep', sus: 0, seen: 0, t: 0, at: 0, path: null, pi: 0, tx: 0, tz: 0, tL: 1, look: 0, lastN: null, snoreT: 2, line: 0, chaseT: 0, sp: 0, tired: 0 };
    // the dog: a stocky low-poly mutt called Feature
    const dg = new T.Group(), dm = this.own(new T.MeshStandardMaterial({ color: 0xb98a52, roughness: 0.9 })), dd = this.own(new T.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.9 }));
    const part = (geo, mat, x, y, z, par) => { const m = new T.Mesh(this.own(geo), mat); m.position.set(x, y, z); m.castShadow = !low; (par || dg).add(m); return m; };
    const body = part(new T.BoxGeometry(0.34, 0.3, 0.72), dm, 0, 0.48, 0);
    const head = new T.Group(); head.position.set(0, 0.66, 0.4); dg.add(head);
    part(new T.BoxGeometry(0.26, 0.24, 0.26), dm, 0, 0, 0.04, head); part(new T.BoxGeometry(0.16, 0.13, 0.18), dm, 0, -0.05, 0.22, head); part(new T.BoxGeometry(0.07, 0.05, 0.04), dd, 0, -0.01, 0.31, head);
    const earL = part(new T.BoxGeometry(0.06, 0.13, 0.05), dd, 0.1, 0.15, -0.02, head), earR = part(new T.BoxGeometry(0.06, 0.13, 0.05), dd, -0.1, 0.15, -0.02, head);
    const legs = []; for (const [x, z] of [[0.12, 0.26], [-0.12, 0.26], [0.12, -0.26], [-0.12, -0.26]]) { const p = new T.Group(); p.position.set(x, 0.42, z); dg.add(p); part(new T.BoxGeometry(0.09, 0.42, 0.09), dm, 0, -0.21, 0, p); legs.push(p); }
    const tail = new T.Group(); tail.position.set(0, 0.6, -0.36); dg.add(tail); part(new T.BoxGeometry(0.05, 0.05, 0.28), dm, 0, 0.04, -0.13, tail);
    sc.add(dg);
    this.dog = { g: dg, body, head, earL, earR, legs, tail, x: 0, z: 0, h: 0, st: 'sleep', alert: 0, t: 0, barkT: 0, eatT: 0, calmT: 0, sp: 0, at: 0, barks: 0, tx: 0, tz: 0, bowl: null };
    // the security camera over the front door + its sweep cone on the ground
    const cam = new T.Group(); cam.position.set(-1.35, 2.75, 5.32); sc.add(cam);
    part(new T.BoxGeometry(0.12, 0.12, 0.28), this.own(new T.MeshStandardMaterial({ color: 0xe8e8e4, roughness: 0.4 })), 0, 0, 0.1, cam);
    const lens = part(new T.CylinderGeometry(0.04, 0.04, 0.03, 10), this.own(new T.MeshBasicMaterial({ color: 0x101010 })), 0, 0, 0.25, cam); lens.rotation.x = Math.PI / 2;
    const led = part(new T.BoxGeometry(0.025, 0.025, 0.01), this.own(new T.MeshBasicMaterial({ color: 0xff2020 })), 0.04, 0.04, 0.24, cam);
    const fan = []; const C = this.C.CAM, N = 10; fan.push(0, 0, 0); for (let i = 0; i <= N; i++) { const a = -C.half + i / N * 2 * C.half; fan.push(Math.sin(a) * C.range, 0, Math.cos(a) * C.range); }
    const idx = []; for (let i = 1; i <= N; i++) idx.push(0, i, i + 1);
    const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fan, 3)); fg.setIndex(idx); this.own(fg);
    const cone = new T.Mesh(fg, M.camCone); cone.position.set(-1.35, 0.05, 5.32); cone.renderOrder = 3; sc.add(cone);
    this.camS = { g: cam, led, cone, pan: 0, fill: 0, cool: 0, hits: 0 };
    // motion-light fixtures
    this.mls = [[0, 2.45, 5.3, 0, 8, 4.4], [8.25, 2.6, -1, 10.5, -1, 4.2], [-2, 2.6, -6.25, -2, -8.5, 5.2]].map(([x, y, z, cx, cz, r]) => {
      const m = new T.Mesh(this.own(new T.BoxGeometry(0.22, 0.05, 0.12)), this.own(new T.MeshBasicMaterial({ color: 0x2a2a28 }))); m.position.set(x, y - 0.06, z); sc.add(m);
      return { x, y, z, cx, cz, r, t: 0, m };
    });
    // noise rings (pooled), the torch cone, glints, loot props
    this.rings = []; for (let i = 0; i < 6; i++) { const r = new T.Mesh(this.own(new T.PlaneGeometry(2, 2)), M.ring.clone()); this.own(r.material); r.rotation.x = -Math.PI / 2; r.visible = false; r.renderOrder = 4; sc.add(r); this.rings.push({ m: r, t: 1, r: 1, col: 0 }); }
    const cg = this.own(new T.CylinderGeometry(0.06, 1.7, 6, 18, 1, true)); cg.translate(0, -3, 0); cg.rotateX(-Math.PI / 2);
    this.beamU = null; this.beam = new T.Mesh(cg, low ? M.cone : this.beamMat(T)); this.beam.renderOrder = 5; this.beam.visible = false; sc.add(this.beam);
    this.obeam = new T.Mesh(cg, M.cone); this.obeam.renderOrder = 5; this.obeam.visible = false; sc.add(this.obeam);
    this.loot = this.LOOT.map((r, i) => {
      const rng = this._lootR[i];   // its vertices in the static meshes: [layer|material, first vertex, count, the positions]
      const gl = new T.Sprite(M.glint); gl.scale.setScalar(0.3); gl.position.set(r[3], r[2] * 3 + r[4] + 0.2, r[5]); gl.renderOrder = 6; sc.add(gl);
      return { id: r[0], kind: r[1], L: r[2], x: r[3], y: r[2] * 3 + r[4], z: r[5], value: r[6], kg: r[7], gate: r[8] || null, rng, shown: true, gl, taken: false, by: null, mark: null, ph: Math.random() * 6 };
    });
    // the painting over the safe + the safe door
    { const b = this.builder(); b.k = 0.8; b.qd('y|art', 0, 0, 0, 0.9, 0.9, Math.PI / 2, this.P.logo); b.bx('y|vc', -0.02, -0.5, 0, 0.03, 1.0, 1.0, 0xc9a24a); const pg = b.flush(); pg.position.set(2.82, 1.45, 2.55); this.G.g.add(pg); this.painting = pg; }
    { const piv = new T.Group(); piv.position.set(3.25, 0.98, 2.22); const door = new T.Mesh(this.own(new T.BoxGeometry(0.04, 0.74, 0.66)), this.own(new T.MeshStandardMaterial({ color: 0x4a4e54, roughness: 0.35, metalness: 0.8 }))); door.position.set(0.0, 0.37, 0.33); piv.add(door);
      const dial = new T.Mesh(this.own(new T.CylinderGeometry(0.07, 0.07, 0.03, 16)), this.own(new T.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.3, metalness: 0.9 }))); dial.rotation.z = Math.PI / 2; dial.position.set(0.03, 0.42, 0.33); piv.add(dial);
      piv.visible = true; this.G.g.add(piv); this.safeDoor = piv; this.safeDial = dial; }
    // the owner's "Z"s, the x-ray markers for the overwatch view
    this.zz = new T.Sprite(M.zz); this.zz.scale.setScalar(0.35); sc.add(this.zz);
    const xr = (mat, r, h) => { const g = new T.Group(); const c = new T.Mesh(this.own(new T.CylinderGeometry(r, r, h, 10)), mat); c.position.y = h / 2; g.add(c); const s = new T.Mesh(this.own(new T.SphereGeometry(r * 1.1, 10, 8)), mat); s.position.y = h + r * 0.6; g.add(s); g.renderOrder = 9; g.traverse(o => { o.renderOrder = 9; }); g.visible = false; sc.add(g); return g; };
    this.xOwner = xr(M.xray, 0.3, 1.5); this.xDog = xr(M.xrayDog, 0.24, 0.5);
    const vf = new T.Mesh(fg, M.xray); vf.visible = false; vf.renderOrder = 9; sc.add(vf); this.xCone = vf;
    // Nehorai's room marks (orange floor tints for rooms with valuables), only in the overwatch view
    this.marks = this.ROOMS.map(r => { const m = new T.Mesh(this.own(new T.PlaneGeometry(r[4] - r[2] - 0.3, r[5] - r[3] - 0.3)), M.mark); m.rotation.x = -Math.PI / 2; m.position.set((r[2] + r[4]) / 2, r[1] * 3 + 0.05, (r[3] + r[5]) / 2); m.visible = false; m.renderOrder = 8; sc.add(m); return { id: r[0], L: r[1], m, r }; });
    // the team's overwatch dots
    for (const m of this.members) { const d = new T.Mesh(this.own(new T.CircleGeometry(0.35, 16)), this.own(new T.MeshBasicMaterial({ color: new T.Color(m.acc).convertSRGBToLinear(), transparent: true, opacity: 0.85, depthTest: false }))); d.rotation.x = -Math.PI / 2; d.visible = false; d.renderOrder = 10; sc.add(d); m.dot = d; }
    // a duffel for every inside member: visible once there is something in it
    for (const m of this.members) {
      if (m.role !== 'in') continue;
      const rig = m.rig;
      if (rig.bag) { m.bagG = null; m.bag = rig.bag; }
      else { const bg = new T.Group(), mesh = new T.Mesh(this.own(new T.BoxGeometry(0.34, 0.4, 0.2)), this.own(new T.MeshStandardMaterial({ color: 0x15171b, roughness: 0.7 }))); mesh.position.set(0, 1.15, -0.2); bg.add(mesh); rig.group.add(bg); m.bagG = bg; m.bag = bg; }
      m.bag.visible = false;
    }
  },

  /* ======================================================================= state, checkpoints */
  reset(first) {
    const C = this.C;
    this.S = { t: 0, loud: false, spotted: false, alarmOn: false, police: -1, power: 0, powerCd: 0, key: false, gnome: false, painting: false, safe: false, safeT: 0, treats: C.TREATS, phone: false,
      inside: false, cpIn: false, camHits: 0, maxSus: 0, msg: [], ovFloor: 0, failT: 0, outT: 0, said: {}, creakI: -1 };
    for (const d of this.doors) { d.locked = !!d.lock; d.open = d.target = d.id === 'guest' ? 1 : 0; this.doorPose(d); }
    for (const it of this.loot) { it.taken = false; it.by = null; it.mark = null; }
    this.lootSync();
    this.painting.position.z = 2.55; this.safeDoor.rotation.y = 0;
    const st = this.START;
    this.members.forEach((m, k) => {
      m.items = []; m.w = 0; m.v = 0; m.vx = m.vz = 0; m.busy = 0; m.torch = false; m.stance = 'walk'; m.inCar = false; m.y = 0; m.L = 0;
      m.ai.mode = 'follow'; m.ai.path = null; m.ai.loot = null;
      if (m.role === 'ov') { m.x = this.YOAV.x; m.z = this.YOAV.z; m.h = this.YOAV.h; }
      else { const j = k === this.ci ? 0 : 1 + (k > this.ci ? k - 1 : k); const p = st[Math.min(j, st.length - 1)]; m.x = p[0]; m.z = p[1]; m.h = Math.PI; }
      if (m.bag) m.bag.visible = false;
    });
    if (this.cur().role !== 'in') this.ci = this.members.findIndex(m => m.role === 'in');
    this.lastIn = this.ci;
    this.ownerReset(); this.dogReset(true);
    this.camS.fill = 0; this.camS.cool = 0; this.camS.hits = 0;
    for (const l of this.mls) l.t = 0;
    this.cp = null; this.cs = null; this.fp = null;
    this.cpSave = null; if (this.G) this.ovView(this.cur().role === 'ov');
    this.mg = null;
    if (!first) this.navBuild();
  },
  ownerReset() {
    const O = this.owner; O.st = 'sleep'; O.sus = 0; O.seen = 0; O.t = 0; O.path = null; O.lastN = null; O.x = -6.0; O.z = this.BED.z + 0.25; O.y = 3; O.L = 1; O.h = 0; O.sp = 0; O.chaseT = 0; O.tired = 0;
  },
  dogReset(full) {
    const D = this.dog, DH = this.DOGHOUSE; D.x = DH.x - 1.1; D.z = DH.z + 0.6; D.h = -Math.PI / 2; D.alert = 0; D.barkT = 0; D.eatT = 0; D.sp = 0; D.st = full || D.st !== 'calm' ? 'sleep' : 'calm'; if (full) { D.calmT = 0; D.barks = 0; }
  },
  // the checkpoint: taken once you are first inside (and again after the safe opens)
  saveCp() {
    const s = this.S;
    this.cpSave = { loot: this.loot.map(it => [it.taken, it.by]), mem: this.members.map(m => ({ x: m.x, z: m.z, y: m.y, L: m.L, h: m.h, items: m.items.slice(), w: m.w, v: m.v, torch: m.torch })), ci: this.ci,
      doors: this.doors.map(d => [d.locked, d.target]), key: s.key, gnome: s.gnome, painting: s.painting, safe: s.safe, treats: s.treats, phone: s.phone, dog: this.dog.st === 'calm' ? 'calm' : 'sleep', camHits: s.camHits, t: s.t };
  },
  restart() {
    if (!this.active) return;
    const cp = this.cpSave;
    this.endMini(false, true);
    if (this.S.alarmOn && window.HAudio) { try { HAudio.sfx('alarmStop'); } catch (e) {} }
    if (!cp) { this.reset(false); this.retries++; this.phase = 'play'; this.lightsLoud(false); this.powerOn(); return; }
    const s = this.S; s.loud = false; s.spotted = false; s.alarmOn = false; s.police = -1; s.powerCd = 0; s.failT = 0; s.outT = 0; this.powerOn();
    s.key = cp.key; s.gnome = cp.gnome; s.painting = cp.painting; s.safe = cp.safe; s.treats = cp.treats; s.phone = cp.phone; s.camHits = cp.camHits;
    this.loot.forEach((it, i) => { it.taken = cp.loot[i][0]; it.by = cp.loot[i][1]; it.mark = null; }); this.lootSync();
    this.members.forEach((m, i) => { const q = cp.mem[i]; Object.assign(m, { x: q.x, z: q.z, y: q.y, L: q.L, h: q.h, w: q.w, v: q.v, torch: q.torch }); m.items = q.items.slice(); m.vx = m.vz = 0; m.busy = 0; m.inCar = false; m.ai.mode = 'follow'; m.ai.path = null; m.ai.loot = null; if (m.bag) m.bag.visible = m.w > 0; });
    this.doors.forEach((d, i) => { d.locked = cp.doors[i][0]; d.target = d.open = cp.doors[i][1]; this.doorPose(d); });
    this.painting.position.z = s.painting ? 3.45 : 2.55; this.safeDoor.rotation.y = s.safe ? -1.9 : 0;
    this.ci = cp.ci; if (this.cur().role === 'in') this.lastIn = this.ci; this.ownerReset(); this.dogReset(false); if (cp.dog === 'calm') { this.dog.st = 'calm'; this.dog.calmT = 60; }
    this.camS.fill = 0; this.camS.cool = 0;
    this.lightsLoud(false); this.cp = null; this.cs = null; this.fp = null; this.ovView(this.cur().role === 'ov');
    this.retries++; this.phase = 'play'; this.navBuild();
    if (window.HAudio) { try { HAudio.musicIntensity(0); } catch (e) {} }
  },

  /* ======================================================================= space: heights, levels, collisions */
  inStair(x, z) { const S = this.C.ST; return x > S.x0 && x < S.x1 && z > S.zt && z < S.zb; },
  stairH(z) { const S = this.C.ST; return HX.clamp((S.zb - z) / (S.zb - S.zt), 0, 1) * this.C.FH; },
  inPool(x, z) { const P = this.C.POOL; return x > P.x0 - 0.1 && x < P.x1 + 0.1 && z > P.z0 - 0.1 && z < P.z1 + 0.1; },
  inHouse(x, z, m) { const B = this.C.HOUSE; m = m || 0; return x > B.x0 + m && x < B.x1 - m && z > B.z0 + m && z < B.z1 - m; },
  // where can an actor stand at (x, z) coming from level L at height y? -> level or -1
  _hp: { h: 0, L: 0 },
  probe(x, z, L, y) {
    const o = this._hp;
    if (this.inStair(x, z)) { o.h = this.stairH(z); o.L = o.h > 1.5 ? 1 : 0; }
    else { o.L = L; o.h = L === 0 && this.inPool(x, z) ? -1.5 : L * this.C.FH; if (L === 1 && !this.inHouse(x, z, -0.05)) o.h = -9; }
    return Math.abs(o.h - y) <= 0.5 ? o : null;
  },
  resolve(x, z, r, L, out) {
    const cs = this.cols[L];
    for (let it = 0; it < 2; it++) {
      for (let i = 0; i < cs.length; i++) {
        const b = cs[i]; if (!b.on) continue;
        if (x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r) continue;
        const cx = HX.clamp(x, b.x0, b.x1), cz = HX.clamp(z, b.z0, b.z1); let dx = x - cx, dz = z - cz; const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 < 1e-8) { // centre inside: out through the nearest face
          const l = x - b.x0, rr = b.x1 - x, t = z - b.z0, bb = b.z1 - z, m = Math.min(l, rr, t, bb);
          if (m === l) x = b.x0 - r; else if (m === rr) x = b.x1 + r; else if (m === t) z = b.z0 - r; else z = b.z1 + r;
        } else { const d = Math.sqrt(d2), k = (r - d) / d; x += dx * k; z += dz * k; }
      }
    }
    out.x = x; out.z = z; return out;
  },
  _ro: { x: 0, z: 0 },
  // move an actor by (dx, dz) with sliding, steps, stairs and walls
  moveBy(a, dx, dz, r) {
    r = r || this.C.R;
    let p = this.probe(a.x + dx, a.z + dz, a.L, a.y), nx = a.x + dx, nz = a.z + dz;
    if (!p) { p = this.probe(a.x + dx, a.z, a.L, a.y); nx = a.x + dx; nz = a.z; }
    if (!p) { p = this.probe(a.x, a.z + dz, a.L, a.y); nx = a.x; nz = a.z + dz; }
    if (!p) return false;
    const L = p.L, o = this.resolve(nx, nz, r, L, this._ro), q = this.probe(o.x, o.z, L, p.h);
    if (!q) return false;
    a.x = o.x; a.z = o.z; a.y = q.h; a.L = q.L; return true;
  },
  // segment vs boxes on level L. mode 'sight': walls (not glass) + tall furniture (+ low furniture if low); 'cam': walls + glass; returns hit fraction (1 = clear)
  seg(L, x0, z0, x1, z1, mode, low) {
    const cs = this.cols[L], dx = x1 - x0, dz = z1 - z0; let best = 1;
    for (let i = 0; i < cs.length; i++) {
      const b = cs[i]; if (!b.on) continue;
      if (mode === 'sight') { if (b.glass) continue; if (!b.wall && b.h < (low ? 0.72 : 1.5)) continue; }
      else if (mode === 'cam') { if (!b.wall && b.h < 2) continue; }
      else if (mode === 'wall') { if (!b.wall) continue; }
      let t0 = 0, t1 = best;
      if (Math.abs(dx) < 1e-9) { if (x0 < b.x0 || x0 > b.x1) continue; } else { let a = (b.x0 - x0) / dx, c = (b.x1 - x0) / dx; if (a > c) { const s = a; a = c; c = s; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) continue; }
      if (Math.abs(dz) < 1e-9) { if (z0 < b.z0 || z0 > b.z1) continue; } else { let a = (b.z0 - z0) / dz, c = (b.z1 - z0) / dz; if (a > c) { const s = a; a = c; c = s; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) continue; }
      if (t0 < best) best = t0;
    }
    return best;
  },
  wallsBetween(L, x0, z0, x1, z1) { // how many walls a sound passes through (capped)
    const cs = this.cols[L], dx = x1 - x0, dz = z1 - z0; let n = 0;
    for (let i = 0; i < cs.length && n < 4; i++) {
      const b = cs[i]; if (!b.on || !b.wall) continue;
      let t0 = 0, t1 = 1;
      if (Math.abs(dx) < 1e-9) { if (x0 < b.x0 || x0 > b.x1) continue; } else { let a = (b.x0 - x0) / dx, c = (b.x1 - x0) / dx; if (a > c) { const s = a; a = c; c = s; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) continue; }
      if (Math.abs(dz) < 1e-9) { if (z0 < b.z0 || z0 > b.z1) continue; } else { let a = (b.z0 - z0) / dz, c = (b.z1 - z0) / dz; if (a > c) { const s = a; a = c; c = s; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) continue; }
      n++;
    }
    return n;
  },
  surf(x, z, L) {
    if (this.inStair(x, z)) return 'stair';
    if (this.inHouse(x, z)) {
      if (L === 1) { if (x > -1.5 && x < 2 && z < -1.5) return 'tile'; if ((x > -7.3 && x < -4.5 && z > -4.4 && z < -0.6) || (x > -1 && x < 1.1 && z > 0 && z < 4.2) || (x > 3 && x < 6.4 && z > -5 && z < -2.4)) return 'rug'; return 'wood'; }
      if ((x > -7.2 && x < -3.6 && z > -1.2 && z < 3.8) || (x > 3 && x < 6.8 && z > 1.6 && z < 3.4)) return 'rug'; return 'tile';
    }
    if (z > 13.5) return 'asphalt';
    if (z > 11.1 || (z < -6 && z > -9.6 && Math.abs(x) < 8.6) || (Math.abs(x) < 0.8 && z > 5) || (x > 4 && x < 9 && z > 5) || (z > 5 && z < 5.9 && x > -8.6 && x < 4)) return 'paver';
    if ((x > 8 && x < 9.3) || (x < -8 && x > -9.3)) return z > -9.6 && z < 5.2 ? 'gravel' : 'grass';
    return 'grass';
  },

  /* ======================================================================= navigation: a 0.5 m grid per floor, BFS */
  NAV: { x0: -13.5, z0: -17.5, cs: 0.5, nx: 56, nz: 84 },
  navBuild() {
    const N = this.NAV, R = 0.21;
    const cells = N.nx * N.nz, ok = [new Uint8Array(cells), new Uint8Array(cells)];
    const doorsOff = [];
    for (const d of this.doors) if (!d.locked && d.box.on) { d.box.on = false; doorsOff.push(d.box); }
    for (let L = 0; L < 2; L++) {
      const cs = this.cols[L];
      for (let j = 0; j < N.nz; j++) for (let i = 0; i < N.nx; i++) {
        const x = N.x0 + (i + 0.5) * N.cs, z = N.z0 + (j + 0.5) * N.cs;
        if (L === 1 && !this.inHouse(x, z, 0.1)) continue;
        if (this.inStair(x, z)) { if ((this.stairH(z) > 1.5 ? 1 : 0) !== L) continue; }
        else if (L === 0 && this.inPool(x, z)) continue;
        let free = true;
        for (let k = 0; k < cs.length; k++) { const b = cs[k]; if (!b.on) continue; if (x > b.x0 - R && x < b.x1 + R && z > b.z0 - R && z < b.z1 + R) { const cx = HX.clamp(x, b.x0, b.x1), cz = HX.clamp(z, b.z0, b.z1); if ((x - cx) * (x - cx) + (z - cz) * (z - cz) < R * R) { free = false; break; } } }
        if (free) ok[L][j * N.nx + i] = 1;
      }
    }
    for (const b of doorsOff) b.on = true;
    this.nav = { ok, prev: new Int32Array(cells * 2), q: new Int32Array(cells * 2), seen: new Uint16Array(cells * 2), stamp: 0 };
  },
  cellOf(x, z) { const N = this.NAV, i = Math.floor((x - N.x0) / N.cs), j = Math.floor((z - N.z0) / N.cs); if (i < 0 || j < 0 || i >= N.nx || j >= N.nz) return -1; return j * N.nx + i; },
  nearCell(x, z, L) { // the nearest walkable cell to a point that is not behind a wall
    const N = this.NAV, c = this.cellOf(x, z); if (c < 0) return -1; const ok = this.nav.ok[L]; if (ok[c]) return c;
    const i0 = c % N.nx, j0 = (c / N.nx) | 0, cand = this._nc || (this._nc = []); cand.length = 0;
    for (let dj = -4; dj <= 4; dj++) for (let di = -4; di <= 4; di++) { const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= N.nx || j >= N.nz) continue; const k = j * N.nx + i; if (!ok[k]) continue; const cx = N.x0 + (i + 0.5) * N.cs, cz = N.z0 + (j + 0.5) * N.cs; cand.push([(cx - x) * (cx - x) + (cz - z) * (cz - z), k, cx, cz]); }
    cand.sort((a, b) => a[0] - b[0]);
    for (let n = 0; n < cand.length && n < 12; n++) { const q = cand[n]; if (this.seg(L, x, z, q[2], q[3], 'wall') >= 0.999) return q[1]; }
    return cand.length ? cand[0][1] : -1;
  },
  // -> [{x, z, L}] or null. Nodes are L * cells + cell; a step into or out of the stairs may change the level
  // near: when the goal cannot be reached, a path to the reachable cell closest to it (Sami walks up to a locked door)
  findPath(x0, z0, L0, x1, z1, L1, near) {
    const N = this.NAV, nav = this.nav, cells = N.nx * N.nz;
    const s = this.nearCell(x0, z0, L0), g = this.nearCell(x1, z1, L1); if (s < 0 || g < 0) return null;
    const S = L0 * cells + s, Gn = L1 * cells + g;
    nav.stamp = (nav.stamp + 1) & 0xffff; if (!nav.stamp) { nav.seen.fill(0); nav.stamp = 1; }
    const st = nav.stamp, q = nav.q, prev = nav.prev, seen = nav.seen;
    let qh = 0, qt = 0; q[qt++] = S; seen[S] = st; prev[S] = -1;
    let found = S === Gn, best = S, bd = 1e9; const gIn = this.inHouse(x1, z1);
    while (qh < qt && !found) {
      const n = q[qh++], L = n >= cells ? 1 : 0, c = n - L * cells, i = c % N.nx, j = (c / N.nx) | 0;
      for (let d = 0; d < 8; d++) {
        const di = [1, -1, 0, 0, 1, 1, -1, -1][d], dj = [0, 0, 1, -1, 1, -1, 1, -1][d], ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= N.nx || jj >= N.nz) continue;
        const cc = jj * N.nx + ii, x = N.x0 + (ii + 0.5) * N.cs, z = N.z0 + (jj + 0.5) * N.cs;
        let LL = L;
        if (this.inStair(x, z)) LL = this.stairH(z) > 1.5 ? 1 : 0;
        if (!nav.ok[LL][cc]) continue;
        // a step nobody can take: the standing heights differ by more than one stair step (an upper-floor cell beside the
        // stairwell is not linked to the low steps below it, nor a mid-flight step to the hall floor beside it)
        const h0 = this.navH(N.x0 + (i + 0.5) * N.cs, N.z0 + (j + 0.5) * N.cs, L);
        if (Math.abs(this.navH(x, z, LL) - h0) > 0.45) continue;
        if (d >= 4 && (!this.navOk(ii, j, L, h0) || !this.navOk(i, jj, L, h0))) continue;
        const nn = LL * cells + cc; if (seen[nn] === st) continue;
        seen[nn] = st; prev[nn] = n; q[qt++] = nn; if (nn === Gn) { found = true; break; }
        if (near) { const dy = this.navH(x, z, LL) - L1 * this.C.FH, e = (x - x1) * (x - x1) + (z - z1) * (z - z1) + dy * dy * 4 + (this.inHouse(x, z) !== gIn ? 30 : 0); if (e < bd) { bd = e; best = nn; } }
      }
    }
    if (!found && !(near && best !== S)) return null;
    const end = found ? Gn : best, out = []; let n = end;
    while (n >= 0) { const L = n >= cells ? 1 : 0, c = n - L * cells; out.push({ x: N.x0 + (c % N.nx + 0.5) * N.cs, z: N.z0 + (((c / N.nx) | 0) + 0.5) * N.cs, L }); n = prev[n]; }
    out.reverse();
    // string-pull on one level (never across the stairs)
    const sm = [out[0]]; let a = 0;
    for (let k = 2; k < out.length; k++) { const A = out[a], B = out[k]; if (A.L !== B.L || this.inStair(B.x, B.z) || this.inStair(A.x, A.z) || !this.gridLos(A, B)) { sm.push(out[k - 1]); a = k - 1; } }
    if (out.length > 1) sm.push(out[out.length - 1]);
    if (found) sm.push({ x: x1, z: z1, L: L1, end: true }); else sm[sm.length - 1].end = true;
    return sm;
  },
  navH(x, z, L) { return this.inStair(x, z) ? this.stairH(z) : L * this.C.FH; },   // the standing height of a nav cell
  navOk(i, j, L, h) { // is grid cell (i, j) walkable within a step of height h (a diagonal's corner cells; a stair cell is at its own level)
    const N = this.NAV, x = N.x0 + (i + 0.5) * N.cs, z = N.z0 + (j + 0.5) * N.cs, LL = this.inStair(x, z) ? (this.stairH(z) > 1.5 ? 1 : 0) : L;
    return !!this.nav.ok[LL][j * N.nx + i] && Math.abs(this.navH(x, z, LL) - h) <= 0.45;
  },
  gridLos(A, B) { const n = Math.ceil(Math.hypot(B.x - A.x, B.z - A.z) / 0.25), ok = this.nav.ok[A.L]; for (let i = 1; i < n; i++) { const c = this.cellOf(A.x + (B.x - A.x) * i / n, A.z + (B.z - A.z) * i / n); if (c < 0 || !ok[c]) return false; } return true; },

  /* ======================================================================= the frame */
  grabKeys() { // before HCrew sees them: the house owns 1-4 / Tab while it is open
    const P = Input.pressed, k = this._keys || (this._keys = { tab: false, n: 0 });
    k.tab = false; k.n = 0;
    if (!this.ownSwitch) return;
    if (P.has('Tab')) { k.tab = true; P.delete('Tab'); }
    for (let i = 1; i <= 4; i++) if (P.has('Digit' + i)) { k.n = i; P.delete('Digit' + i); }
  },
  update(dt) {
    if (!this.active) return;
    const H = this.H, S = this.S, rdt = H.realDt || dt;
    if (dt <= 0) { this.placeRigs(); return; }
    S.t += dt;
    if (this.phase === 'caught') { S.failT -= rdt; if (S.failT <= 0) { HHud.fade(0, 0.6); this.restart(); } this.animate(dt); return; }
    if (this.phase === 'out') {
      S.outT -= rdt; if (S.outT <= 0) { this.finish(); return; }
      const car = this.carRig, e = Math.max(0, 2.6 - S.outT - 0.7); if (car && car.group) car.group.position.x = this.CAR.x + 1.6 * e * e;   // the lux pulls away
      if (!S.outFade && S.outT < 1.25) { S.outFade = true; HHud.fade(1, 1.15); }
      this.animate(dt); return;
    }
    const A = this.cur();
    if (this.mg) this.miniStep(dt, rdt);
    else {
      this.inputs(A);
      if (A.role === 'ov') this.overwatchStep(A, dt); else this.control(A, dt);
    }
    for (const m of this.members) if (m !== A && m.role === 'in') this.aiStep(m, dt);
    this.ownerStep(dt); this.dogStep(dt); this.camStep(dt); this.mlStep(dt); this.timers(dt);
    this.animate(dt);
    // checkpoint: the first time the active member is inside
    if (!S.cpIn && A.role === 'in' && this.inHouse(A.x, A.z, 0.3) && !S.loud) { S.cpIn = true; this.saveCp(); this.say('hadar', 'hs_b_inside', 0.6); }
    this.hud(rdt);
  },
  inputs(A) {
    const H = this.H, k = this._keys || {};
    if (k.n) { const m = this.members[k.n - 1]; if (m) this.setActive(m.id); }
    else if (k.tab) this.setActive(this.members[(this.ci + 1) % this.members.length].id);
    if (A.role !== 'in') return;
    if (H.pressed('KeyT')) this.toggleTorch();
    if (H.pressed('Space', 'KeyC')) this.toggleSneak();
    if (H.pressed('KeyQ')) this.command();
    if (H.pressed('KeyR')) this.treat();
  },
  toggleTorch() { const A = this.cur(); if (!A || A.role !== 'in') return; A.torch = !A.torch; this.sfx('click', 'ui', { vol: 0.5 }); },
  toggleSneak() { const A = this.cur(); if (!A || A.role !== 'in') return; A.stance = A.stance === 'sneak' ? 'walk' : 'sneak'; },

  /* ---------------------------------------------------------------- the active member */
  control(A, dt) {
    const H = this.H, C = this.C, cam = H.cam;
    if (A.busy > 0) { A.busy -= dt; A.vx *= 0.8; A.vz *= 0.8; if (A.busy <= 0 && A.after) { const f = A.after; A.after = null; f(); } this.interactions(A, true); return; }
    const mv = H.moveInput(), mag = Math.min(1, mv.mag);
    const run = mag > 0.05 && (H.key('ShiftLeft', 'ShiftRight') || (!mv.keys && Input.touchMode && mag > 0.97 && A.stance !== 'sneak'));
    A.run = run;
    const st = run ? 'run' : A.stance, base = st === 'run' ? C.RUN : st === 'sneak' ? C.SNEAK : C.WALK;
    const load = A.w / A.cap, sp = base * (1 - C.SLOW * load * (A.id === 'hadar' ? 0.6 : 1)) * (1 - this.buzz * 0.12) * Math.min(1, mag * 1.15);   // the house keeps its stances (walk / sneak / run): noise, sight, smell and the HUD go by them, so the stick does not ramp a walk into a run here
    const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), rx = -Math.cos(cam.yaw), rz = Math.sin(cam.yaw);
    let wx = (fx * -mv.y + rx * mv.x), wz = (fz * -mv.y + rz * mv.x); const wl = Math.hypot(wx, wz); if (wl > 1e-3) { wx /= wl; wz /= wl; }
    if (this.buzz > 0 && wl > 1e-3) { const sw = Math.sin(this.S.t * 1.7) * this.buzz * 0.25; const c = Math.cos(sw), s = Math.sin(sw); const tx = wx * c - wz * s; wz = wx * s + wz * c; wx = tx; }
    const k = 1 - Math.exp(-C.ACC * dt), tvx = wx * sp * (wl > 1e-3 ? 1 : 0), tvz = wz * sp * (wl > 1e-3 ? 1 : 0);
    A.vx += (tvx - A.vx) * k; A.vz += (tvz - A.vz) * k;
    const ox = A.x, oz = A.z;
    if (Math.abs(A.vx) + Math.abs(A.vz) > 1e-3) this.moveBy(A, A.vx * dt, A.vz * dt);
    const moved = Math.hypot(A.x - ox, A.z - oz); A.spd = moved / dt;
    if (A.spd > 0.2) A.h = this.turn(A.h, Math.atan2(A.vx, A.vz), 10 * dt);
    else if (A.torch) A.h = this.turn(A.h, cam.yaw, 4 * dt);
    // footsteps -> noise (the stealth tuning's cadence: a step each time STEP metres are passed); the pose's gait phase is
    // derived from the same count, so the planted foot lands with the footstep sound + the noise ring
    A.stepD += moved;
    const si = st === 'run' ? 2 : st === 'sneak' ? 0 : 1;
    if (A.stepD > C.STEP[si]) { A.stepD = 0; A.stepN = (A.stepN || 0) + 1; this.footstep(A, si); }
    A.gp = Math.PI * ((A.stepN || 0) + Math.min(1, A.stepD / C.STEP[si]));
    this.interactions(A, false);
  },
  turn(a, b, k) { return a + HX.wrapAngle(b - a) * Math.min(1, k); },
  footstep(A, si) {
    const C = this.C, s = this.surf(A.x, A.z, A.L);
    let r = C.NOISE[s][si] * (1 + this.buzz * 0.35), amt = C.WAKE.step, creak = false;
    if (s === 'stair') {
      const i = Math.floor((C.ST.zb - A.z) / ((C.ST.zb - C.ST.zt) / C.ST.n));
      if (C.CREAKS.indexOf(i) >= 0 && this.S.creakI !== i) { this.S.creakI = i; creak = true; r = si === 0 ? 3.6 : 9.5; amt = si === 0 ? C.WAKE.creak * 0.25 : C.WAKE.creak; if (si) { this.toast(t('hs_creak'), '#ffb347'); this.say('nehorai', 'hs_b_creak', 0.4, true); } }
      else if (C.CREAKS.indexOf(i) < 0) this.S.creakI = -1;
    }
    this.noise(A.x, A.z, A.L, r, amt, creak ? 'creak' : 'step');
    if (window.HAudio && HAudio.step) {
      const map = { tile: 'marble', wood: 'concrete', rug: 'carpet', grass: 'carpet', paver: 'concrete', gravel: 'concrete', asphalt: 'concrete', stair: 'concrete' };
      if (creak) this.sfx('footCreak', 'door', { vol: si ? 0.6 : 0.25 });
      else if (this.sfxHas('footSoft') && si === 0) this.sfx('footSoft', null, { vol: 0.5 });
      else { try { HAudio.step({ surface: map[s] || 'concrete', vol: [0.25, 0.55, 0.9][si] }); } catch (e) {} }
    }
  },
  sfxHas(n) { return !!(window.HAudio && HAudio.sfxNames && HAudio.sfxNames.indexOf(n) >= 0); },

  /* ---------------------------------------------------------------- noise: rings you can see; the owner and the dog listen */
  noise(x, z, L, r, amt, kind) {
    const C = this.C, S = this.S;
    if (kind !== 'quiet') this.ring(x, L * C.FH + (this.inStair(x, z) ? 0 : 0) + 0.06, z, r, kind === 'creak' || kind === 'miss' ? 1 : 0);
    this._lastNoise = r;
    // the owner (a light sleeper: hears twice as far as a ring reaches)
    const O = this.owner;
    if (O && O.st !== 'chase') {
      const inBed = O.st === 'sleep' || O.st === 'stir' || O.st === 'sit', ox = inBed ? -7.3 : O.x, oz = inBed ? this.BED.z + 0.25 : O.z;
      const d = Math.hypot(ox - x, oz - z) + this.wallsBetween(O.L, ox, oz, x, z) * C.WALLPEN + Math.abs(O.L - L) * C.LEVELPEN, R2 = r * 2;
      let k = d < R2 ? 1 - d / R2 : 0;
      if (kind === 'miss') k = Math.max(k, 0.5); // a metallic clank carries up the stairs
      if (k > 0) {
        const mul = O.st === 'sleep' ? 1 : 1.35; O.sus += amt * k * mul;
        if (k > 0.12 || O.st !== 'sleep') O.lastN = { x, z, L, t: S.t };
      }
    }
    // the dog (outside; hears the yard and through the back of the house)
    const D = this.dog;
    if (D && D.st !== 'eat' && D.st !== 'calm') {
      const din = this.inHouse(x, z) ? 1 : 0, d = Math.hypot(D.x - x, D.z - z) + (din ? C.WALLPEN * 1.5 : 0) + L * C.LEVELPEN;
      if (d < r * 1.6) { D.alert += (1 - d / (r * 1.6)) * (kind === 'step' ? 0.22 : 0.5); D.tx = x; D.tz = z; }
    }
  },
  ring(x, y, z, r, col) {
    let best = this.rings[0]; for (const g of this.rings) if (g.t >= 1) { best = g; break; } else if (g.t > best.t) best = g;
    best.t = 0; best.r = Math.max(0.4, r); best.m.position.set(x, y, z); best.m.visible = true; best.m.material.color.setHex(col ? 0xffa040 : 0xbfe0ff);
  },

  /* ---------------------------------------------------------------- interactions (E) */
  interactions(A, busy) {
    const H = this.H, S = this.S; let best = null, bs = 1e9;
    const fx = Math.sin(A.h), fz = Math.cos(A.h);
    const consider = (x, z, L, reach, act) => {
      if (L !== A.L && !(this.inStair(A.x, A.z))) return; const dx = x - A.x, dz = z - A.z, d = Math.hypot(dx, dz); if (d > reach) return;
      const facing = d > 0.01 ? (dx * fx + dz * fz) / d : 1; const sc = d - facing * 0.6; if (sc < bs) { bs = sc; best = act; }
    };
    if (!busy) {
      for (const it of this.loot) { if (it.taken || (it.gate === 'safe' && !S.safe)) continue; consider(it.x, it.z, it.L, 1.35, { kind: 'loot', it }); }
      for (const d of this.doors) { const near = d.axis === 'x' ? { x: HX.clamp(A.x, d.a0 + 0.2, d.a1 - 0.2), z: d.c } : { x: d.c, z: HX.clamp(A.z, d.a0 + 0.2, d.a1 - 0.2) }; consider(near.x, near.z, d.L, 1.45, { kind: 'door', d }); }
      if (!S.gnome) consider(1.4, 5.6, 0, 1.2, { kind: 'gnome' });
      if (!S.painting) consider(3.0, 2.55, 0, 1.3, { kind: 'paint' }); else if (!S.safe) consider(3.3, 2.55, 0, 1.3, { kind: 'safe' });
      consider(8.55, 2.9, 0, 1.2, { kind: 'window', out: true }); consider(7.45, 2.9, 0, 1.0, { kind: 'window', out: false });
      if (S.cpIn || S.loud) { const cdx = this.CAR.x, cdz = this.CAR.z - 1.15; consider(cdx, cdz, 0, 2.2, { kind: 'car' }); }
    }
    this.act = best;
    let text = null;
    if (best) {
      const it = best.it, d = best.d;
      if (best.kind === 'loot') text = A.w + it.kg > A.cap ? (A.w < A.cap - 0.05 ? t('hs_p_heavy', { n: this.kgLeft(A) }) : t('hs_p_full')) : t('hs_p_take', { n: t('hs_l_' + it.id), v: this.money(it.value), w: it.kg });
      else if (best.kind === 'door') text = d.locked ? (d.lock === 'key' && S.key ? t('hs_p_key') : t('hs_p_lock')) : d.target > 0.5 ? t('hs_p_close') : d.kind === 'slide' ? t('hs_p_slide') : d.kind === 'gate' ? t('hs_p_gate') : t('hs_p_door');
      else if (best.kind === 'gnome') text = t('hs_p_gnome'); else if (best.kind === 'paint') text = t('hs_p_paint'); else if (best.kind === 'safe') text = t('hs_p_safe');
      else if (best.kind === 'window') text = t('hs_p_window'); else if (best.kind === 'car') text = this.emptyHanded() ? t('hs_p_empty') : t('hs_p_leave');
    }
    HHud.prompt(text ? (Input.touchMode ? '✋' : 'E') : null, text); this._promptOn = !!text;
    if (best && !busy && H.actionPressed()) this.doAct(A, best);
  },
  doAct(A, a) {
    const S = this.S, C = this.C;
    if (a.kind === 'loot') { if (A.w + a.it.kg > A.cap) { this.toast(A.w < A.cap - 0.05 ? t('hs_heavy', { n: this.kgLeft(A) }) : t('hs_full'), '#ff8a5c'); return; } this.busy(A, 0.75, this.pose('pick', 'kneel'), () => this.take(a.it.id, A.id)); return; }
    if (a.kind === 'door') {
      const d = a.d;
      if (d.locked) { if (d.lock === 'key' && S.key) { d.locked = false; this.sfx('doorLatch', 'door', { vol: 0.5 }); this.navBuild(); this.openDoor(d, true, A); } else this.startMini('lock', d); return; }
      this.openDoor(d, d.target < 0.5, A); return;
    }
    if (a.kind === 'gnome') { this.busy(A, 0.6, 'kneel', () => { S.gnome = true; S.key = true; this.toast(t('hs_keyGot'), '#ffd23f'); this.say('nehorai', 'hs_b_key', 0.3); this.sfx('lootGrab', 'coin'); }); return; }
    if (a.kind === 'paint') { this.busy(A, 0.5, 'point', () => { S.painting = true; this.sfx('chairScrape', 'scrape', { vol: 0.4 }); this.noise(A.x, A.z, 0, 2, 0.02, 'step'); }); return; }
    if (a.kind === 'safe') { this.startMini('safe', null); return; }
    if (a.kind === 'window') { const tx = a.out ? 7.4 : 8.6; this.busy(A, 0.55, 'kneel', () => { A.x = tx; A.z = 2.9; A.vx = A.vz = 0; this.noise(A.x, A.z, 0, 2.6, 0.04, 'step'); this.sfx('scrape', null, { vol: 0.4 }); this.cp = null; this.cs = null; }); return; }
    if (a.kind === 'car') { if (this.emptyHanded()) { this.toast(t('hs_empty'), '#ff8a5c'); this.sfx('ui', null, { vol: 0.3 }); return; } this.leave(); }
  },
  kgLeft(A) { return Math.max(0, Math.round((A.cap - A.w) * 10) / 10); },
  // nothing in the bags and the job is still quiet: the car will not leave yet (a loud job may run for it empty-handed)
  emptyHanded() { return !this.S.loud && !this.members.some(m => m.role === 'in' && (m.v || 0) > 0); },
  busy(A, t0, pose, fn) { A.busy = t0; A.busyPose = pose; A.after = fn; A.busyT = t0; },
  openDoor(d, open, who) {
    d.target = open ? 1 : 0;
    const sneak = who && who.stance === 'sneak' && who === this.cur();
    if (d.kind === 'gate') { this.sfx('doorCreak', 'door', { vol: 0.5 }); this.noise(d.x, d.z, d.L, sneak ? 3 : 5, this.C.WAKE.door, 'step'); }
    else { this.sfx(d.kind === 'slide' ? 'doorLatch' : 'doorCreak', 'door', { vol: sneak ? 0.35 : 0.6 }); if (who === this.cur()) this.noise(d.x, d.z, d.L, sneak ? 1.6 : 3.4, this.C.WAKE.door, 'step'); }
  },
  doorPose(d) { const o = d.open; if (d.kind === 'slide') d.pivot.position.x = d.px - o * d.slide; else d.pivot.rotation.y = d.base + (d.axis === 'z' ? -1 : 1) * o * 1.62; d.box.on = o < 0.5; },
  take(id, mid) {
    const it = this.loot.find(l => l.id === id), m = this.member(mid); if (!it || it.taken || !m) return false;
    if (m.w + it.kg > m.cap) return false;
    it.taken = true; it.by = mid; it.gl.visible = false; it.mark = null; this.lootSync();
    m.items.push(id); m.w += it.kg; m.v += it.value; if (m.bag) m.bag.visible = true;
    this.sfx('lootGrab', 'coin', { vol: 0.6 }); this.sfx('zipBag', null, { vol: 0.4 });
    if (m === this.cur()) { this.noise(it.x, it.z, it.L, 1.4, this.C.WAKE.take, 'step'); this.toast('+' + this.money(it.value) + ' · ' + t('hs_l_' + id), '#7dffb0'); }
    if (id === 'phone') { this.S.phone = true; this.say(mid, 'hs_b_phone', 0.4); }
    if (m.w > m.cap * 0.75 && !this.S.said['heavy' + mid]) { this.S.said['heavy' + mid] = 1; this.say(mid, 'hs_b_heavy', 0.6, true); }
    return true;
  },

  /* ---------------------------------------------------------------- partners: follow, wait, loot what you mark, run to the car */
  command() {
    const A = this.cur(), it = this.act && this.act.kind === 'loot' && !this.act.it.mark ? this.act.it : this.lookLoot(A);
    if (it) {
      let best = null, bd = 1e9, room = false;
      for (const m of this.members) { if (m === A || m.role !== 'in' || m.inCar || m.ai.mode === 'loot' || m.ai.mode === 'exit') continue; if (m.w + it.kg > m.cap) continue; room = true;
        const p = this.findPath(m.x, m.z, m.L, it.x, it.z, it.L); if (!p) continue;   // a locked door / another floor with no way round
        let d = 0; for (let k = 1; k < p.length; k++) d += Math.hypot(p[k].x - p[k - 1].x, p[k].z - p[k - 1].z); if (d < bd) { bd = d; best = m; } }
      if (!best) { this.toast(t(room ? 'hs_noReach' : 'hs_noone'), '#ff8a5c'); return; }
      best.ai.mode = 'loot'; best.ai.loot = it.id; best.ai.path = null; best.ai.fails = 0; it.mark = best.id;
      this.toast(t('hs_marked', { n: this.nameOf(best.id) }), best.acc); this.sfx('whisper', 'ui', { vol: 0.5 }); return;
    }
    // no item: wait here / follow me; it also calls back a partner sent for loot
    const wait = !this.members.some(m => m !== A && m.role === 'in' && m.ai.mode === 'wait');
    for (const m of this.members) if (m !== A && m.role === 'in' && !m.inCar && m.ai.mode !== 'exit') { this.dropLoot(m); m.ai.mode = wait ? 'wait' : 'follow'; m.ai.path = null; }
    this.toast(t(wait ? 'hs_sw_wait' : 'hs_sw_follow'), '#cfe3ff'); this.sfx('whisper', 'ui', { vol: 0.5 });
  },
  lookLoot(A) { // the item the torch / the camera points at, within 7 m on this floor, that you can see (no wall or closed door between)
    const cam = this.H.cam, fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw); let best = null, bs = 0.93;
    for (const it of this.loot) { if (it.taken || it.mark || it.L !== A.L || (it.gate === 'safe' && !this.S.safe)) continue; const dx = it.x - A.x, dz = it.z - A.z, d = Math.hypot(dx, dz); if (d > 7 || d < 0.01) continue; const c = (dx * fx + dz * fz) / d; if (c > bs && this.seg(A.L, A.x, A.z, it.x - dx / d * 0.25, it.z - dz / d * 0.25, 'wall') >= 0.999) { bs = c; best = it; } }
    return best;
  },
  dropLoot(m) { if (m.ai.mode !== 'loot') return; const it = this.loot.find(l => l.id === m.ai.loot); if (it && it.mark === m.id) it.mark = null; m.ai.loot = null; },
  aiStep(m, dt) {
    const A = this.cur(), C = this.C, ai = m.ai, S = this.S;
    if (m.inCar) return;
    if (m.busy > 0) { m.busy -= dt; if (m.busy <= 0 && m.after) { const f = m.after; m.after = null; f(); } m.spd = 0; return; }
    if (S.loud && ai.mode !== 'exit') { ai.mode = 'exit'; ai.path = null; }
    let gx = m.x, gz = m.z, gL = m.L, stop = 0.2, run = false;
    if (ai.mode === 'exit') { gx = this.CAR.x + 1.5; gz = this.CAR.z - 1.3; gL = 0; run = true; if (Math.hypot(m.x - gx, m.z - gz) < 1.0) { m.inCar = true; return; } }
    else if (ai.mode === 'loot') {
      const it = this.loot.find(l => l.id === ai.loot);
      if (!it || it.taken) { ai.mode = 'follow'; ai.path = null; if (it) it.mark = null; }
      else { gx = it.x; gz = it.z; gL = it.L; stop = 0.75; if (Math.hypot(m.x - gx, m.z - gz) < 0.9 && m.L === it.L) { m.h = Math.atan2(gx - m.x, gz - m.z); m.busy = 0.8; m.busyPose = this.pose('pick', 'kneel'); m.after = () => { this.take(it.id, m.id); ai.mode = 'follow'; ai.path = null; }; return; } }
    }
    if (ai.mode === 'follow') {
      if (A.role !== 'in') { gx = m.x; gz = m.z; gL = m.L; }
      else { const bx = A.x - Math.sin(A.h) * (1.1 + m.k * 0.5), bz = A.z - Math.cos(A.h) * (1.1 + m.k * 0.5); gx = bx; gz = bz; gL = A.L; stop = 0.6;
        if (this.inStair(bx, bz)) gL = this.stairH(bz) > 1.5 ? 1 : 0; else if (this.inStair(A.x, A.z)) { gx = A.x; gz = A.z; }
        if (Math.hypot(m.x - A.x, m.z - A.z) < 1.9 + m.k * 0.4 && m.L === A.L) { gx = m.x; gz = m.z; } }
    }
    if (ai.mode === 'wait') { gx = m.x; gz = m.z; gL = m.L; }
    const d = Math.hypot(gx - m.x, gz - m.z) + Math.abs(gL - m.L) * 4;
    if (d < stop) { m.vx = m.vz = 0; m.spd = 0; ai.path = null; m.stance = (this.owner.st !== 'sleep' || ai.mode === 'wait') ? 'sneak' : A.stance === 'sneak' ? 'sneak' : 'walk'; return; }
    ai.replan -= dt;
    if (!ai.path || ai.replan <= 0 || Math.hypot(ai.gx - gx, ai.gz - gz) > 1.5 || ai.gl !== gL) {
      ai.path = this.findPath(m.x, m.z, m.L, gx, gz, gL); ai.pi = 1; ai.replan = 1.2 + m.k * 0.2; ai.gx = gx; ai.gz = gz; ai.gl = gL;
      if (!ai.path) {
        m.spd = 0; ai.replan = 1.5;
        // sent for an item nobody can reach any more (a door was shut behind it): give up and come back
        if (ai.mode === 'loot' && (ai.fails = (ai.fails || 0) + 1) >= 2) { this.dropLoot(m); ai.mode = 'follow'; ai.replan = 0; this.toast(t('hs_gaveUp', { n: this.nameOf(m.id) }), m.acc || '#ff8a5c'); }
        return;
      }
      ai.fails = 0;
    }
    const P = ai.path; while (ai.pi < P.length - 1 && Math.hypot(P[ai.pi].x - m.x, P[ai.pi].z - m.z) < 0.35) ai.pi++;
    const w = P[Math.min(ai.pi, P.length - 1)]; let dx = w.x - m.x, dz = w.z - m.z; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
    const far = d > 6 || run; m.stance = far ? 'walk' : A.stance; const sp = (run ? C.RUN * 0.95 : far ? C.WALK * 1.15 : A.stance === 'sneak' ? C.SNEAK * 1.05 : C.WALK) * (1 - C.SLOW * 0.5 * m.w / m.cap);
    m.run = run;
    const ox = m.x, oz = m.z;
    // a partner opens a closed (unlocked) door in the way, silently
    for (const dd of this.doors) if (dd.L === m.L && !dd.locked && dd.target < 0.5 && Math.hypot(dd.x - m.x, dd.z - m.z) < 0.9) dd.target = 1;
    const ok = this.moveBy(m, dx * sp * dt, dz * sp * dt);
    if (!ok || Math.hypot(m.x - ox, m.z - oz) < sp * dt * 0.25) ai.stuck = (ai.stuck || 0) + dt; else ai.stuck = 0;
    if (ai.stuck > 1.2) { ai.path = null; ai.stuck = 0; ai.replan = 0; this.unstick(m, w); }
    m.spd = Math.hypot(m.x - ox, m.z - oz) / dt; m.vx = (m.x - ox) / dt; m.vz = (m.z - oz) / dt;
    if (m.spd > 0.1) m.h = this.turn(m.h, Math.atan2(dx, dz), 8 * dt);
  },

  // an actor that has not got anywhere for a while: put it on the nearest free nav cell, or on the waypoint it was heading
  // for, but never back onto the spot it is stuck on, and only where it can stand at its height
  unstick(a, w) {
    const N = this.NAV, cand = [], f = this.nearCell(a.x, a.z, a.L);
    if (f >= 0) cand.push([N.x0 + (f % N.nx + 0.5) * N.cs, N.z0 + (((f / N.nx) | 0) + 0.5) * N.cs]);
    if (w && w.L === a.L && Math.hypot(w.x - a.x, w.z - a.z) < 1.2) cand.push([w.x, w.z]);
    for (const [x, z] of cand) {
      if (Math.hypot(x - a.x, z - a.z) < 0.1) continue;
      const p = this.probe(x, z, a.L, a.y); if (!p) continue;
      a.x = x; a.z = z; a.y = p.h; a.L = p.L; return true;
    }
    return false;
  },

  /* ---------------------------------------------------------------- Sami: asleep -> stirring -> sitting up -> searching -> back to bed; the chase */
  ownerStep(dt) {
    const O = this.owner, C = this.C, S = this.S, A = this.cur();
    O.t += dt;
    if (O.st !== 'chase') S.maxSus = Math.max(S.maxSus, O.sus);
    if (O.st === 'sleep' || O.st === 'stir') O.sus = Math.max(0, O.sus - C.DECAY * dt);
    else if (O.st === 'sit') O.sus = Math.max(0, O.sus - C.DECAY * 0.6 * dt);
    const to = st => { O.st = st; O.t = 0; this.ownerTell(st); };
    switch (O.st) {
      case 'sleep':
        O.snoreT -= dt; if (O.snoreT <= 0) { O.snoreT = 3.4; if (this.cur().L === 1 || Math.hypot(A.x - O.x, A.z - O.z) < 9) this.sfx('snore', null, { vol: HX.clamp(1 - Math.hypot(A.x - O.x, A.z - O.z) / 12, 0.05, 0.8) }); if (Math.random() < 0.04) this.sub('sami', Math.random() < 0.5 ? 'hs_s_dream1' : 'hs_s_dream2'); }
        if (O.sus >= C.STIR) to('stir'); break;
      case 'stir': if (O.sus >= C.SIT) to('sit'); else if (O.sus < C.STIR * 0.6 && O.t > 2) to('sleep'); break;
      case 'sit':
        O.look = Math.sin(O.t * 0.8) * 0.9;
        this.sight(dt);
        if (O.sus >= C.UP && O.t > 1.2) { to('search'); O.searchT = C.SEARCH_T; O.path = null; O.x = -5.4; O.z = this.BED.z + 1.3; O.h = Math.PI / 2; }
        else if ((O.sus < C.STIR && O.t > 4) || (O.t > 11 && O.sus < C.UP)) { O.sus = Math.min(O.sus, C.STIR * 0.9); to('sleep'); }
        break;
      case 'search': case 'back': this.ownerWalk(dt); this.sight(dt); break;
      case 'chase': this.ownerChase(dt); break;
    }
  },
  ownerTell(st) {
    const map = { stir: ['hs_ow_stir', 'hs_b_stir', 'nehorai'], sit: ['hs_ow_sit', 'hs_b_sit', 'yoav'], search: ['hs_ow_search', 'hs_b_search', 'yoav'], back: ['hs_ow_back', 'hs_b_back', 'nehorai'], chase: ['hs_ow_chase', null, null] }[st];
    if (st === 'sit') { this.sub('sami', 'hs_s_who'); this.sfx('wakeGasp', null, { vol: 0.6 }); }
    if (st === 'search') { this.sub('sami', Math.random() < 0.5 ? 'hs_s_hear' : 'hs_s_dog'); this.sfx('footSoft', null, { vol: 0.5 }); }
    if (st === 'back') this.sub('sami', 'hs_s_cat');
    if (st === 'stir') this.sfx('chairScrape', null, { vol: 0.2 });
    if (map) { this.toast(t(map[0]), st === 'back' ? '#9fd0ff' : '#ffb347'); if (map[1]) this.say(map[2], map[1], 0.5, true); }
    if (window.HAudio) { try { HAudio.musicIntensity({ sleep: 0, stir: 1, sit: 1.6, search: 2.2, back: 1, chase: 3 }[st] || 0); } catch (e) {} }
  },
  ownerWalk(dt) {
    const O = this.owner, C = this.C, S = this.S;
    if (O.st === 'search') {
      O.searchT -= dt;
      if (O.searchT <= 0 && O.sus < C.UP * 1.25) { O.st = 'back'; O.t = 0; O.path = null; this.ownerTell('back'); }
      O.sus = Math.max(C.SIT * 0.9, O.sus - 0.01 * dt);
    }
    let gx, gz, gL;
    if (O.st === 'back') { gx = -5.4; gz = this.BED.z + 1.3; gL = 1; if (Math.hypot(O.x - gx, O.z - gz) < 0.4 && O.L === 1) { O.st = 'sleep'; O.t = 0; O.sus = C.STIR * 0.5; O.x = -6.0; O.z = this.BED.z + 0.25; O.y = 3; this.ownerTell('sleep'); return; } }
    else { const n = O.lastN || { x: -2, z: -0.5, L: 1 }; gx = HX.clamp(n.x, -7.6, 7.6); gz = HX.clamp(n.z, -5.6, 4.6); gL = n.L; }
    if (!O.path || Math.hypot((O.gx || 0) - gx, (O.gz || 0) - gz) > 1 || O.repl <= 0) { O.path = this.findPath(O.x, O.z, O.L, gx, gz, gL, true); O.pi = 1; O.gx = gx; O.gz = gz; O.repl = 2; }
    O.repl -= dt;
    const P = O.path;
    if (!P || O.pi >= P.length) { O.h += dt * 1.2 * Math.sin(O.t * 0.7); O.sp = 0; return; }
    while (O.pi < P.length - 1 && Math.hypot(P[O.pi].x - O.x, P[O.pi].z - O.z) < 0.3) O.pi++;
    const w = P[O.pi]; let dx = w.x - O.x, dz = w.z - O.z; const dl = Math.hypot(dx, dz);
    if (dl < 0.25 && O.pi >= P.length - 1) { O.pi = P.length; O.sp = 0; return; }
    dx /= dl || 1; dz /= dl || 1;
    for (const d of this.doors) if (d.L === O.L && !d.locked && d.target < 0.5 && Math.hypot(d.x - O.x, d.z - O.z) < 1.0) { d.target = 1; this.sfx('doorCreak', 'door', { vol: 0.35 }); }
    const ox = O.x, oz = O.z; this.moveBy(O, dx * C.OWNER_WALK * dt, dz * C.OWNER_WALK * dt, 0.3);
    O.sp = Math.hypot(O.x - ox, O.z - oz) / dt; if (O.sp > 0.1) O.h = this.turn(O.h, Math.atan2(dx, dz), 6 * dt);
    O.stuck = O.sp < C.OWNER_WALK * 0.25 ? (O.stuck || 0) + dt : 0;
    if (O.stuck > 1.5) { O.stuck = 0; O.path = null; this.unstick(O, w); }
    if (O.st === 'search' && O.sp > 0.3) { O.stepT = (O.stepT || 0) - dt; if (O.stepT <= 0) { O.stepT = 0.62; const A = this.cur(); const dd = Math.hypot(A.x - O.x, A.z - O.z) + Math.abs(A.L - O.L) * 3; if (dd < 12) this.sfx('footSoft', null, { vol: HX.clamp(1 - dd / 12, 0.05, 0.7) }); } }
  },
  // who Sami, the camera, the motion lights and the dog watch for: the active member, or, while you watch from the van as
  // Yoav, the inside member you played last (the team holds still; detection and the chase go on)
  watched() {
    const A = this.cur(); if (A && A.role === 'in') return A;
    const m = this.members[this.lastIn]; if (m && m.role === 'in' && !m.inCar) return m;
    return this.members.find(q => q.role === 'in' && !q.inCar) || null;
  },
  // can Sami see the active member? (the partners never give you away)
  sight(dt) {
    const O = this.owner, C = this.C, A = this.watched(), S = this.S;
    if (!A || A.role !== 'in' || A.inCar) { O.seen = Math.max(0, O.seen - C.SEE.drain * dt); return; }
    const sitting = O.st === 'sit', ey = sitting ? 0.9 : 1.6;
    let vis = 0;
    const sameL = A.L === O.L || (this.inStair(A.x, A.z) && Math.abs(A.y - O.y) < 1.6);
    if (sameL) {
      const dx = A.x - O.x, dz = A.z - O.z, d = Math.hypot(dx, dz);
      const lit = A.torch || S.loud || this.mlLit(A), range = lit ? C.SEE.lit : C.SEE.dark * (A.stance === 'sneak' && !A.run ? 0.7 : 1);
      const fh = O.h + (sitting ? O.look : 0), cosA = d > 0.01 ? (dx * Math.sin(fh) + dz * Math.cos(fh)) / d : 1;
      if (d < range && (cosA > Math.cos(C.SEE.fov) || d < 1.3)) {
        const clear = this.seg(O.L, O.x, O.z, A.x, A.z, 'sight', A.stance === 'sneak' && !A.run && A.spd < 1.5) >= 0.999;
        if (clear) vis = (1.3 - d / range) * (A.stance === 'sneak' && !A.run ? 0.6 : 1) * (lit ? 1.25 : 1);
      }
    }
    if (vis > 0) { O.seen += vis * C.SEE.fill * dt; O.lastN = { x: A.x, z: A.z, L: A.L, t: S.t }; O.sus = Math.max(O.sus, C.UP); }
    else O.seen = Math.max(0, O.seen - C.SEE.drain * dt);
    if (O.seen >= 1) { O.seen = 1; this.goLoud('seen'); }
  },
  ownerChase(dt) {
    const O = this.owner, C = this.C, A = this.watched();
    O.chaseT += dt; O.tired = Math.min(0.45, O.chaseT / 60);
    if (!A || A.role !== 'in' || A.inCar) { O.sp = 0; return; }
    const inLot = A.z < this.C.LOT.z1 - 0.3, gx = inLot ? A.x : HX.clamp(A.x, -0.4, 0.4), gz = inLot ? A.z : this.C.LOT.z1 - 0.8;
    O.repl = (O.repl || 0) - dt;
    if (!O.path || O.repl <= 0) { O.path = this.findPath(O.x, O.z, O.L, gx, gz, inLot ? A.L : 0, true); O.pi = 1; O.repl = 0.5; }
    const P = O.path; let dx, dz;
    if (P && O.pi < P.length) { while (O.pi < P.length - 1 && Math.hypot(P[O.pi].x - O.x, P[O.pi].z - O.z) < 0.3) O.pi++; const w = P[O.pi]; dx = w.x - O.x; dz = w.z - O.z; }
    else { dx = gx - O.x; dz = gz - O.z; }
    const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
    for (const d of this.doors) if (d.L === O.L && d.target < 0.5 && Math.hypot(d.x - O.x, d.z - O.z) < 1.1) { d.target = 1; d.locked = false; }
    const ox = O.x, oz = O.z, sp = C.OWNER_RUN * (1 - O.tired);
    this.moveBy(O, dx * sp * dt, dz * sp * dt, 0.3);
    O.sp = Math.hypot(O.x - ox, O.z - oz) / dt; O.h = this.turn(O.h, Math.atan2(dx, dz), 8 * dt);
    O.stuck = O.sp < sp * 0.25 ? (O.stuck || 0) + dt : 0;
    if (O.stuck > 1.2) { O.stuck = 0; O.path = null; O.repl = 0; this.unstick(O, P && O.pi < P.length ? P[O.pi] : null); }
    if (Math.hypot(A.x - O.x, A.z - O.z) < C.CATCH && Math.abs(A.y - O.y) < 1) this.fail('caught');
  },
  goLoud(why) {
    const S = this.S, O = this.owner;
    if (S.loud || this.phase !== 'play') return;
    S.loud = true; S.spotted = true; this.endMini(false, true);
    O.st = 'chase'; O.t = 0; O.path = null; O.chaseT = 0; if (O.y > 2.5 && O.L === 1 && Math.hypot(O.x + 6, O.z - this.BED.z) < 1.2) { O.x = -5.4; O.z = this.BED.z + 1.3; }
    S.police = S.phone ? this.C.POLICE_NOPHONE : this.C.POLICE;
    this.sub('sami', 'hs_s_thief'); setTimeout(() => { if (this.active && this.S === S) this.sub('sami', S.phone ? 'hs_s_phone' : 'hs_s_police'); }, 2200);
    HHud.banner(t('hs_loud'), t('hs_loudSub'), 'red', 2.6); this.say('hadar', 'hs_b_loud', 1.2, true);
    S.alarmOn = true; if (window.HAudio) { try { HAudio.sfx(this.sfxHas('alarmHouse') ? 'alarmHouse' : 'alarm', { level: 0.55 }); HAudio.musicIntensity(3); } catch (e) {} }
    this.lightsLoud(true); this.ownerTell('chase');
    if (this.H.cam) this.H.cam.shake = 0.4;
    try { if (this.o.onLoud) this.o.onLoud(why); } catch (e) { console.error(e); }
  },
  lightsLoud(on) {
    const L = this.L; L.house.intensity = on ? 1.7 : 0; L.hemi.intensity = on ? this.HEMI * 1.6 : this.HEMI;
    if (L.house2) { L.house2.intensity = on ? 1.5 : 0; L.house2.position.set(0, 5.3, -1); L.house2.distance = 13; L.house2.color.setHex(0xfff1dc); }
    if (this.nightU) this.nightU.k.value.y = on ? 0.85 : this.AMB_IN;   // the lights are on inside
  },

  /* ---------------------------------------------------------------- Feature the dog */
  dogStep(dt) {
    const D = this.dog, C = this.C, A = this.watched(), S = this.S; D.t += dt;
    const near = A && A.role === 'in' && A.L === 0 && !this.inHouse(A.x, A.z) && !A.inCar;
    const dA = near ? Math.hypot(A.x - D.x, A.z - D.z) : 99;
    if (D.st === 'eat') { D.eatT -= dt; D.sp = 0; if (D.eatT <= 0) { D.st = 'calm'; D.calmT = C.DOG.calm; this.say('hadar', 'hs_b_dogCalm', 0.2, true); } return this.dogPose(dt); }
    if (D.st === 'calm') { D.calmT -= dt; if (D.calmT <= 0) { D.st = 'sleep'; D.alert = 0; } D.sp = 0; return this.dogPose(dt); }
    if (S.power > 0 && D.st === 'sleep') { /* sleeps through it */ }
    // smell: you get close
    if (near && dA < C.DOG.smell[A.run ? 2 : A.stance === 'sneak' ? 0 : 1]) { D.alert += dt * (D.st === 'sleep' ? 0.5 : 1.4); D.tx = A.x; D.tz = A.z; }
    D.alert = Math.max(0, D.alert - dt * (D.st === 'bark' ? 0.08 : 0.12));
    if (D.st === 'sleep' && D.alert > 0.5) { D.st = 'alert'; D.t = 0; this.toast(t('hs_dog_alert'), '#ffb347'); this.sfx('dogGrowl', null, { vol: 0.6 }); }
    if (D.st === 'alert') { if (D.alert > 1) { D.st = 'bark'; D.t = 0; this.toast(t('hs_dog_bark'), '#ff6a5a'); this.say('nehorai', 'hs_b_dog', 0.3, true); } else if (D.alert < 0.2 && D.t > 3) D.st = 'sleep'; }
    if (D.st === 'bark') {
      D.barkT -= dt; if (D.barkT <= 0) { D.barkT = C.DOG.bark; D.barks++; this.sfx('dogBark', null, { vol: 0.8 }); this.owner.sus += C.WAKE.bark; this.owner.lastN = this.owner.lastN || { x: 3, z: -5.5, L: 0, t: S.t }; this.ring(D.x, 0.1, D.z, 7, 1); }
      if (!near || dA > 9) { if (D.t > 6 && D.alert < 0.4) { D.st = 'alert'; D.t = 0; } } else { D.alert = Math.max(D.alert, 1.05); D.t = 0; }
    }
    // move: toward the noise / you, within the back yard
    let tx = D.x, tz = D.z, sp = 0;
    if (D.st === 'alert') { tx = D.tx; tz = D.tz; sp = 1.2; }
    if (D.st === 'bark' && near) { const k = Math.max(0, dA - 1.6) / (dA || 1); tx = D.x + (A.x - D.x) * k; tz = D.z + (A.z - D.z) * k; sp = C.DOG.speed; }
    if (D.st === 'sleep') { tx = this.DOGHOUSE.x - 1.1; tz = this.DOGHOUSE.z + 0.6; sp = 1.0; }
    tx = HX.clamp(tx, -12.4, 12.4); tz = HX.clamp(tz, -16.4, -6.6);
    const dx = tx - D.x, dz = tz - D.z, dl = Math.hypot(dx, dz);
    if (dl > 0.3 && sp > 0) { const ox = D.x, oz = D.z, st = Math.min(dl, sp * dt); const a = { x: D.x, z: D.z, y: 0, L: 0 }; this.moveBy(a, dx / dl * st, dz / dl * st, 0.32); D.x = HX.clamp(a.x, -12.5, 12.5); D.z = HX.clamp(a.z, -16.5, -6.5); D.sp = Math.hypot(D.x - ox, D.z - oz) / dt; D.h = this.turn(D.h, Math.atan2(dx, dz), 6 * dt); }
    else { D.sp = 0; if (D.st !== 'sleep' && near) D.h = this.turn(D.h, Math.atan2(A.x - D.x, A.z - D.z), 4 * dt); }
    this.dogPose(dt);
  },
  dogPose(dt) {
    const D = this.dog, g = D.g; D.at += dt * (2 + D.sp * 3);
    g.position.set(D.x, 0, D.z); g.rotation.y = D.h;
    const lying = D.st === 'sleep' || (D.st === 'calm' && D.sp < 0.1) || D.st === 'eat';
    const s = Math.sin(D.at * 2.2) * Math.min(1, D.sp) * 0.6;
    D.legs.forEach((l, i) => { l.rotation.x = lying ? (i < 2 ? -1.35 : 1.35) : (i % 2 ? s : -s) * (i < 2 ? 1 : -1); });
    D.body.position.y = lying ? 0.2 : 0.48; D.head.position.y = lying ? (D.st === 'eat' ? 0.22 : 0.36) : 0.66 + (D.st === 'bark' ? Math.abs(Math.sin(D.t * 6)) * 0.05 : 0);
    D.head.rotation.x = D.st === 'eat' ? 0.6 : D.st === 'bark' ? -0.25 : 0; D.head.position.z = 0.4;
    for (const l of D.legs) l.position.y = lying ? 0.2 : 0.42;
    D.tail.position.y = lying ? 0.26 : 0.6; D.tail.rotation.y = D.st === 'calm' || D.st === 'eat' ? Math.sin(D.t * 12) * 0.6 : 0; D.tail.rotation.x = D.st === 'bark' || D.st === 'alert' ? -0.5 : 0.2;
    D.earL.rotation.z = D.earR.rotation.z = D.st === 'alert' || D.st === 'bark' ? 0 : 0.5;
  },
  treat() {
    const A = this.cur(), D = this.dog, S = this.S; if (!A || A.role !== 'in') return;
    if (S.treats <= 0) { this.toast(t('hs_noTreat'), '#ff8a5c'); return; }
    const d = Math.hypot(A.x - D.x, A.z - D.z); if (d > 4.5 || A.L !== 0) { this.toast(t('hs_dogFar'), '#cfe3ff'); return; }
    S.treats--; D.st = 'eat'; D.eatT = this.C.DOG.eat; D.alert = 0; D.t = 0; this.toast(t('hs_dog_eat'), '#7dffb0'); this.sfx('pop', null, { vol: 0.4 });
  },

  /* ---------------------------------------------------------------- the camera over the door, motion lights, the power, the police */
  camStep(dt) {
    const K = this.camS, C = this.C.CAM, S = this.S, A = this.watched(), off = S.power > 0;
    K.pan = Math.sin(S.t * 2 * Math.PI / C.period) * C.sweep;
    K.g.rotation.y = K.pan; K.cone.rotation.y = K.pan; K.cone.visible = !off && !this.ovHidesCone; K.led.visible = !off && (S.t % 1.2) < 0.6;
    K.cool = Math.max(0, K.cool - dt);
    let inCone = false;
    if (!off && K.cool <= 0 && A && A.role === 'in' && A.L === 0 && A.z > 5.2 && !A.inCar) {
      const dx = A.x - K.g.position.x, dz = A.z - K.g.position.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz);
      if (d < C.range && Math.abs(HX.wrapAngle(a - K.pan)) < C.half && this.seg(0, K.g.position.x, K.g.position.z + 0.3, A.x, A.z, 'sight') >= 0.999) inCone = true;
    }
    if (inCone) K.fill += dt * C.fill * (A.run ? 1.6 : A.stance === 'sneak' ? 0.55 : 1) * (A.torch ? 1.6 : 1) * (this.mlLit(A) ? 1.5 : 1);
    else K.fill = Math.max(0, K.fill - dt * 0.6);
    K.in = inCone;
    if (K.fill >= 1) { K.fill = 0; K.cool = 10; K.hits++; S.camHits++; this.owner.sus = Math.max(this.owner.sus, this.owner.sus + this.C.WAKE.cam); this.owner.lastN = { x: 0, z: 4.2, L: 0, t: S.t }; HHud.banner(t('hs_cam'), t('hs_camSub'), 'red', 2.2); this.say('yoav', 'hs_b_cam', 0.5, true); this.sfx('beep', null, { vol: 0.6 }); }
  },
  mlLit(A) { for (const l of this.mls) if (l.t > 0 && Math.hypot(A.x - l.cx, A.z - l.cz) < l.r + 1) return true; return false; },
  mlStep(dt) {
    const S = this.S, A = this.watched(), L = this.L; let on = null;
    for (const l of this.mls) {
      l.t = Math.max(0, l.t - dt);
      if (S.power <= 0 && A && A.role === 'in' && A.L === 0 && !this.inHouse(A.x, A.z) && A.spd > this.C.MLIGHT_SPEED && Math.hypot(A.x - l.cx, A.z - l.cz) < l.r) {
        if (l.t <= 0) { this.sfx('motionLight', 'click', { vol: 0.5 }); this.owner.sus += this.C.WAKE.mlight; this.toast(t('hs_mlight'), '#ffd23f'); }
        l.t = this.C.MLIGHT_T;
      }
      if (S.power > 0) l.t = 0;
      if (l.t > 0 && (!on || l.t > on.t)) on = l;
      l.m.material.color.setHex(l.t > 0 ? 0xfff4d8 : 0x2a2a28);
    }
    if (on) { L.motion.position.set(on.x, on.y - 0.3, on.z + (on.z > 0 ? 0.6 : on.z < -6 ? -0.6 : 0)); if (on.x > 8) L.motion.position.x += 0.6; L.motion.intensity = 2.6 * Math.min(1, on.t * 2); } else L.motion.intensity = 0;
  },
  cutPower() {
    const S = this.S; if (S.power > 0 || S.powerCd > 0) return false;
    S.power = this.C.POWER_T; S.powerCd = this.C.POWER_CD + this.C.POWER_T; this.sfx('powerCut', 'impact', { vol: 0.4 }); this.say('yoav', 'hs_b_power', 0.2, true);
    this.M.pwr.color.setScalar(0.04); this.M.pwrG.opacity = 0; this.M.pwrA.color.setScalar(0.04); this.powerLights(false);
    return true;
  },
  powerOn() { // the power is back (the cut ran out, or a restart): standby LEDs, screens, strips and their glow
    if (this.S) this.S.power = 0;
    if (this.M.pwr) { this.M.pwr.color.setScalar(1); this.M.pwrG.opacity = 0.55; this.M.pwrA.color.setScalar(1); }
    this.powerLights(true);
  },
  powerLights(on) { const L = this.L; if (L.led) { L.led.intensity = on ? 0.65 : 0; L.led2.intensity = on ? 0.8 : 0; L.fridge.intensity = on ? 0.45 : 0; } },
  timers(dt) {
    const S = this.S;
    if (S.power > 0) { S.power -= dt; if (S.power <= 0) this.powerOn(); }
    if (S.powerCd > 0) S.powerCd = Math.max(0, S.powerCd - dt);
    if (S.police > 0) { S.police -= dt; if (S.police <= 0) { S.police = 0; this.fail('busted'); } }
    // the doors swing
    for (const d of this.doors) if (Math.abs(d.open - d.target) > 0.001) { d.open += Math.sign(d.target - d.open) * Math.min(Math.abs(d.target - d.open), dt * 2.2); this.doorPose(d); this._doorMove = true; }
    // the painting slides, the safe door swings
    const pz = this.S.painting ? 3.45 : 2.55; this.painting.position.z += (pz - this.painting.position.z) * Math.min(1, dt * 5);
    const sr = this.S.safe ? -1.9 : 0; this.safeDoor.rotation.y += (sr - this.safeDoor.rotation.y) * Math.min(1, dt * 3);
    // queued subtitles
    if (S.msg.length) { const m = S.msg[0]; m.d -= dt; if (m.d <= 0) { S.msg.shift(); this.showSub(m.who, t(m.key)); } }
  },
  fail(kind) {
    if (this.phase !== 'play' && this.phase !== 'mini') return;
    this.endMini(false, true);
    this.phase = 'caught'; this.S.failT = 2.6;
    HHud.banner(t(kind === 'busted' ? 'hs_busted' : 'hs_caught'), t(kind === 'busted' ? 'hs_bustedSub' : 'hs_caughtSub') + ' · ' + t('hs_retry'), 'red', 2.4);
    this.sfx(kind === 'busted' ? 'busted' : 'impact', 'impact', { vol: 0.7 });
    HHud.fade(1, 1.6);
    let handled = false; try { if (this.o.onCaught) handled = this.o.onCaught(kind) === true; } catch (e) { console.error(e); }
    if (handled) this.S.failT = 1e9;
  },
  leave() {
    if (this.phase !== 'play') return;
    this.phase = 'out'; this.S.outT = 2.6; this.S.outFade = false; HHud.prompt(); this._promptOn = false;
    try { if (this.carRig && this.carRig.setLights) this.carRig.setLights(true); } catch (e) {}
    const r = this.result(), loud = this.S.loud;
    HHud.banner(t(loud ? 'hs_doneLoud' : 'hs_done'), loud ? t('hs_loudSub') : t('hs_doneSub'), loud ? 'red' : '', 2.2);
    this.sfx('engineStart', 'door', { vol: 0.7 });
    for (const m of this.members) if (m.role === 'in') m.inCar = true;
  },
  finish() {
    const r = this.result(); this.phase = 'done';
    let keep = false; try { if (this.o.onDone) keep = this.o.onDone(r) === 'keep'; } catch (e) { console.error(e); }
    if (!keep && this.active) this.close();
  },
  result() {
    const S = this.S, items = [], by = {}; let value = 0, weight = 0;
    for (const m of this.members) { by[m.id] = m.v || 0; value += m.v || 0; weight += m.w || 0; for (const id of m.items || []) { const it = (this.loot || []).find(l => l.id === id); if (it) items.push({ id, name: t('hs_l_' + id), value: it.value }); } }
    if (!S) return { value: 0, items: [], safe: false, loud: false, spotted: false, time: 0, stealth: 1, weight: 0, retries: 0, by: {}, dog: 0, camera: 0, phone: false };
    const stealth = HX.clamp(1 - (S.spotted ? 0.45 : 0) - (S.loud ? 0.15 : 0) - Math.min(0.25, S.maxSus * 0.2) - S.camHits * 0.08 - Math.min(0.15, (this.dog ? this.dog.barks : 0) * 0.02), 0, 1);
    return { value, items, safe: !!S.safe, loud: !!S.loud, spotted: !!S.spotted, time: Math.round(S.t), stealth: Math.round(stealth * 100) / 100, weight: Math.round(weight * 10) / 10, retries: this.retries, by, dog: this.dog ? this.dog.barks : 0, camera: S.camHits, phone: !!S.phone };
  },

  /* ======================================================================= rigs, props, the torch, glints, rings */
  animate(dt) {
    const S = this.S, A = this.cur(), L = this.L, cam = this.H.cam;
    // gaits: one footfall per STEP metres; a pose's clock comes from the gait phase (gp: a footfall at every multiple of pi),
    // so the planted foot lands with the footstep sound + noise ring, and the stride (k) matches the step length
    const C = this.C, GA = (window.HModels && HModels.GAIT) || {}, CAD = this.CAD;
    for (const m of this.members) {
      const rig = m.rig; m.at += dt;
      if (m.role === 'ov') { rig.setPose('sit', S.t, 1); continue; }
      if (m.inCar) continue;
      const si = m.run ? 2 : m.stance === 'sneak' ? 0 : 1, mv = (m.spd || 0) > 0.25 && !(m.busy > 0);
      if (m !== A) m.gp = (m.gp || 0) + Math.PI * (m.spd || 0) * dt / C.STEP[si];      // the active member's advances in control()
      let p = 'idle', k = 1, tt = m.at;
      if (m.busy > 0) { p = m.busyPose || 'kneel'; k = 1; }
      else if (mv) {
        if (m.run) p = 'run'; else if (m.stance === 'sneak') p = this.pose('sneak', 'walk'); else if (m.w > m.cap * 0.5) p = this.pose('carryBag', 'walk'); else if (m.torch) p = this.pose('flash', 'walk'); else p = 'walk';
        const cad = CAD[p] || 0.92; tt = ((m.gp || 0) + Math.PI / 2) / (6.2832 * cad);
        k = GA[p] ? HX.clamp(C.STEP[si] * 2 * cad / GA[p], 0.3, 1.2) : HX.clamp(C.STEP[si] / (p === 'run' ? 1.2 : 0.72), 0.5, 1.1);
      }
      else if (m === A && m.torch && this.hasPose('flash')) { p = 'flash'; k = 0; }       // standing, the torch held out where they look
      else if (m.stance === 'sneak' || (m !== A && this.owner.st !== 'sleep')) p = this.pose('crouch', 'idle');
      if (m === A && m.torch) { rig.aimYaw = HX.clamp(HX.wrapAngle(cam.yaw - m.h), -1.2, 1.2); rig.aimPitch = -0.18 - Math.max(0, cam.pitch - 0.2) * 0.6; }
      try { rig.setPose(p, tt, k); } catch (e) { rig.setPose('idle', m.at, 1); }
      if (rig.torch) rig.torch.visible = !!m.torch;
    }
    if (this.driver) { try { this.driver.rig.setPose('drive', S.t, 1); } catch (e) {} }
    // the owner
    const O = this.owner, orig = O.rig; O.at += dt * (0.6 + O.sp * 1.3);
    if (O.st === 'sleep' || O.st === 'stir') { orig.setPose('idle', O.t, 1); }
    else if (O.st === 'sit') { orig.setPose('sit', O.t, 1); }
    else if (O.st === 'chase') orig.setPose(O.sp > 0.3 ? 'run' : this.pose('startled', 'point'), O.at, 1);
    else orig.setPose(O.sp > 0.2 ? 'walk' : 'idle', O.at, 1);
    this.zz.visible = O.st === 'sleep'; if (this.zz.visible) { const u = (S.t * 0.4) % 1; this.zz.position.set(-7.5 + u * 0.3, 4.1 + u * 0.7, this.BED.z); this.zz.material.opacity = 0.85 * Math.sin(u * Math.PI); }
    // the torch light follows the active member's aim, from the torch in the hand (the hero light; its bounce lights the room softly)
    this.placeRigs();
    const tOn = A && A.role === 'in' && A.torch && !A.inCar;
    L.torch.intensity = tOn ? 2.4 : 0; this.beam.visible = !!tOn;
    if (L.torch.castShadow) L.torch.shadow.autoUpdate = !!tOn;      // off: no shadow pass (the light stays in the scene: no shader recompiles)
    if (tOn) {
      const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), py = -0.18 - Math.max(0, cam.pitch - 0.2) * 0.6, an = A.rig.flashAnchor, v = this._v;
      let hx = A.x + Math.sin(A.h) * 0.3 + Math.cos(A.h) * 0.16, hz = A.z + Math.cos(A.h) * 0.3 - Math.sin(A.h) * 0.16, hy = A.y + 1.2;
      if (an && an.getWorldPosition) { an.updateWorldMatrix(true, false); an.getWorldPosition(v); if (Math.abs(v.x - A.x) + Math.abs(v.z - A.z) < 1.2 && Math.abs(v.y - A.y - 1.1) < 0.7) { hx = v.x + fx * 0.1; hy = v.y + py * 0.1; hz = v.z + fz * 0.1; } }  // just past the lens: the hand never shadows its own beam
      L.torch.position.set(hx, hy, hz); L.torch.target.position.set(hx + fx * 6, hy + py * 6, hz + fz * 6); L.torch.target.updateMatrixWorld();
      this.beam.position.set(hx, hy, hz); this.beam.lookAt(hx + fx, hy + py, hz + fz); if (!this.beamU) this.beam.material.opacity = 0.1;
      if (L.house2 && !S.loud) {
        const fl = A.L * C.FH, sW = this.seg(A.L, hx, hz, hx + fx * 9, hz + fz * 9, 'cam') * 9, sF = py < -0.01 ? (hy - fl) / -py : 99, sd = Math.min(sW, sF, 9);
        L.house2.position.set(hx + fx * (sd - 0.45), Math.max(fl + 0.3, hy + py * sd + 0.35), hz + fz * (sd - 0.45)); L.house2.distance = 4.8; L.house2.color.setHex(0xffdcb8); L.house2.intensity = 0.5 * Math.max(0, 1 - sd / 11);
      }
    } else if (L.house2 && !S.loud) L.house2.intensity = 0;
    // Sami's torch while he searches or chases
    const oOn = O.st === 'search' || O.st === 'back' || O.st === 'chase';
    L.otorch.intensity = oOn ? 2.4 : 0; this.obeam.visible = oOn;
    if (oOn) { const fx = Math.sin(O.h), fz = Math.cos(O.h), hx = O.x + fx * 0.3, hz = O.z + fz * 0.3, hy = O.y + 1.25; L.otorch.position.set(hx, hy, hz); L.otorch.target.position.set(hx + fx * 6, hy - 1.1, hz + fz * 6); L.otorch.target.updateMatrixWorld(); this.obeam.position.set(hx, hy, hz); this.obeam.lookAt(hx + fx, hy - 0.18, hz + fz); }
    // glints: in the beam, close, Nehorai's eye, or on the overwatch screen
    const neh = A && A.id === 'nehorai', ov = this.ov;
    for (const it of this.loot) {
      if (it.taken || (it.gate === 'safe' && !S.safe)) { it.gl.visible = false; continue; }
      let k = 0;
      if (ov) k = 0.8;
      else if (A && A.role === 'in' && (it.L === A.L || this.inStair(A.x, A.z))) {
        const dx = it.x - A.x, dz = it.z - A.z, d = Math.hypot(dx, dz);
        if (d < 2.2) k = 0.7 * (1 - d / 2.2) + 0.25;
        if (tOn && d < 10) { const c = (dx * Math.sin(cam.yaw) + dz * Math.cos(cam.yaw)) / (d || 1); if (c > 0.86) k = Math.max(k, (c - 0.86) / 0.14 * (1 - d / 10) * 1.2 + 0.2); }
        if (neh && d < 7) k = Math.max(k, 0.35);
      }
      it.gl.visible = k > 0.02; if (it.gl.visible) { const tw = 0.75 + 0.25 * Math.sin(S.t * 5 + it.ph); it.gl.scale.setScalar((0.16 + k * 0.32) * tw * (it.mark ? 1.3 : 1)); it.gl.material.opacity = 1; }
    }
    // noise rings
    for (const g of this.rings) { if (g.t >= 1) continue; g.t = Math.min(1, g.t + dt * 1.6); const e = 1 - Math.pow(1 - g.t, 2); g.m.scale.setScalar(g.r * e); g.m.material.opacity = 0.75 * (1 - g.t); if (g.t >= 1) g.m.visible = false; }
    this.nightStep(dt);
  },
  CAD: { walk: 0.92, run: 1.45, carry: 0.92, sneak: 0.7, flash: 0.85, carryBag: 0.9 },   // pose cycles per second of pose time (models.js)
  placeRigs() {
    if (!this.active || !this.members) return;
    for (const m of this.members) { const g = m.rig.group; if (g.parent !== this.scene) this.scene.add(g); g.visible = !m.inCar; g.position.set(m.x, m.y, m.z); g.rotation.set(0, m.h, 0);
      if (m.role === 'ov') g.position.y = 0.46 - (m.rig.seatHeight || 0.45); }
    if (this.driver) { const d = this.driver, g = d.rig.group, car = this.carRig; if (g.parent !== this.scene) this.scene.add(g); const s = car.seats && car.seats.driver; if (s) { const v = this._v.set(s[0], s[1] - (d.rig.seatHeight || 0.45), s[2]); car.group.localToWorld(v); g.position.copy(v); g.rotation.set(0, this.CAR.h, 0); } }
    const O = this.owner, og = O.rig.group;
    if (O.st === 'sleep' || O.st === 'stir') { og.rotation.set(-Math.PI / 2, Math.PI / 2, O.st === 'stir' ? Math.sin(O.t * 3) * 0.08 : 0, 'YXZ'); og.position.set(-5.95, 3.62, this.BED.z + 0.25); }
    else if (O.st === 'sit') { og.rotation.set(0, Math.PI / 2 + O.look * 0.5, 0, 'YXZ'); og.position.set(-7.35, 3.6 - (O.rig.seatHeight || 0.45), this.BED.z + 0.25); O.h = Math.PI / 2; }
    else { og.rotation.set(0, O.h, 0, 'YXZ'); og.position.set(O.x, O.y, O.z); }
    if (O.st === 'sleep' || O.st === 'stir' || O.st === 'sit') { O.x = -6.0; O.z = this.BED.z + 0.25; O.y = 3; O.L = 1; }
  },

  /* ======================================================================= the camera */
  // the house hides the dog from a camera on its other side: then its eleven parts are not drawn at all (nor cast a moon shadow
  // there). The box is the house shrunk by more than the dog's size, so no part of it can show past a corner or over the parapet.
  cull(c) {
    const D = this.dog; if (!D || !D.g || !c) return;
    const B = this.C.HOUSE, p = c.position, g = D.g.position, m = 0.65;
    const hits = y => { // the segment camera -> (dog x, y, dog z) through the box (slab test)
      let t0 = 0, t1 = 1; const o = [p.x, p.y, p.z], d = [g.x - p.x, y - p.y, g.z - p.z], lo = [B.x0 + m, 0, B.z0 + m], hi = [B.x1 - m, 5.8, B.z1 - m];
      for (let i = 0; i < 3; i++) {
        if (Math.abs(d[i]) < 1e-6) { if (o[i] < lo[i] || o[i] > hi[i]) return false; continue; }
        let a = (lo[i] - o[i]) / d[i], b = (hi[i] - o[i]) / d[i]; if (a > b) { const t = a; a = b; b = t; }
        t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return false;
      }
      return true;
    };
    D.g.visible = !!this.ov || this.inHouse(p.x, p.z, -0.3) || !(hits(g.y + 0.02) && hits(g.y + 1.0));   // overwatch: the upper floor may be hidden
  },
  camera(dt, c, mouse) {
    if (!this.active) return;
    const H = this.H, cam = H.cam, A = this.cur(), rdt = H.realDt || dt; if (!A) return;
    if (A.role === 'ov') return this.ovCamera(dt, c, mouse);
    let manual = false;
    if (!this.mg) {
      if (mouse.dx || mouse.dy) { cam.yaw -= mouse.dx * 0.0026; cam.pitch = HX.clamp(cam.pitch + mouse.dy * 0.0026 * 0.8, -0.2, 0.9); manual = true; }
      const look = Input.stickVec('aim', 10); if (look && look.mag > 0) { cam.yaw -= look.x * 2.6 * rdt; cam.pitch = HX.clamp(cam.pitch + look.y * 1.4 * rdt, -0.2, 0.9); manual = true; }
    }
    cam.manualT = manual ? 1.6 : Math.max(0, (cam.manualT || 0) - rdt);
    if (!this.fp) this.fp = { x: A.x, y: A.y, z: A.z, x0: A.x, y0: A.y, z0: A.z, t: 1, d: 1 };
    const f = this.fp; f.t = Math.min(f.d, f.t + rdt); const u = f.t / f.d, e = u * u * (3 - 2 * u);
    f.x = HX.lerp(f.x0, A.x, e); f.z = HX.lerp(f.z0, A.z, e); f.y = HX.lerp(f.y0, A.y, e);
    const spd = Math.hypot(A.vx, A.vz);
    if (cam.manualT <= 0 && spd > 1 && Input.touchMode) cam.yaw += HX.wrapAngle(A.h - cam.yaw) * (1 - Math.exp(-1.1 * rdt));
    if (this.phase === 'out' && this.exitCam(c)) return;
    // the boom: shorter inside (eased, no pop at the door), lower when crouched, pulled in at once by a wall and let out gently
    const inside = this.inHouse(A.x, A.z), crouch = A.stance === 'sneak' && !A.run;
    const cs = this.cs || (this.cs = { d: inside ? 3.0 : 4.4, h: crouch ? 1.15 : 1.45, k: 1 });
    cs.d += ((inside ? 3.0 : 4.4) - cs.d) * (1 - Math.exp(-3 * rdt)); cs.h += ((crouch ? 1.15 : 1.45) - cs.h) * (1 - Math.exp(-6 * rdt));
    const ty = f.y + cs.h, dist = cs.d;
    // the painting / the safe / what is in it, right in front of her: swing the boom ~35 deg round (to the roomier side)
    // and look between her and it, so her back does not hide the payoff
    const fo = this.focusObj(A); if (fo) { if (!cs.fo || cs.fo.id !== fo.id) cs.fs = this.focusSide(A, fo, cam.yaw, dist); cs.fo = fo; }
    cs.fk = (cs.fk || 0) + ((fo ? 1 : 0) - (cs.fk || 0)) * (1 - Math.exp(-4 * rdt)); if (!fo && cs.fk < 0.01) cs.fo = null;
    const fk = cs.fo ? cs.fk : 0, yaw = cam.yaw + fk * 0.62 * (cs.fs || 1);
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    let cx = f.x - Math.sin(yaw) * cp * dist, cz = f.z - Math.cos(yaw) * cp * dist, cy = ty + sp * dist + 0.2;
    const L = A.L, hit = this.seg(L, f.x, f.z, cx, cz, 'cam'), hk = hit < 1 ? Math.max(0.1, hit - 0.1) : 1;
    cs.k = hk < cs.k ? hk : cs.k + (hk - cs.k) * (1 - Math.exp(-3.5 * rdt));
    cx = f.x + (cx - f.x) * cs.k; cz = f.z + (cz - f.z) * cs.k; cy = HX.lerp(ty + 0.25, cy, cs.k);
    // a short boom (tight rooms): slide over the right shoulder, so the room and not the back of the head fills the frame
    const shT = HX.clamp((2.2 - dist * cs.k) / 1.4, 0, 1) * 0.42; cs.sh = (cs.sh || 0) + (shT - (cs.sh || 0)) * (1 - Math.exp(-5 * rdt));
    const rgx = -Math.cos(cam.yaw), rgz = Math.sin(cam.yaw); cx += rgx * cs.sh; cz += rgz * cs.sh;
    this.camClear(L, f, cx, cz); cx = this._cc2.x; cz = this._cc2.z;
    if (this.inStair(A.x, A.z)) cy = HX.clamp(cy, A.y + 0.45, 5.55);        // the stairwell is open: follow the climb, no level pop
    else if (this.inHouse(cx, cz, -0.1)) cy = HX.clamp(cy, L * 3 + 0.5, L * 3 + 2.62); else cy = Math.max(cy, 0.4);
    if (!this.cp) this.cp = { x: cx, y: cy, z: cz };
    const P = this.cp, k = 1 - Math.exp(-16 * rdt);
    P.x = HX.lerp(P.x, cx, k); P.y = HX.lerp(P.y, cy, k); P.z = HX.lerp(P.z, cz, k);
    { const h2 = this.seg(L, f.x, f.z, P.x, P.z, 'cam'); if (h2 < 1) { const k2 = Math.max(0.1, h2 - 0.1); P.x = f.x + (P.x - f.x) * k2; P.z = f.z + (P.z - f.z) * k2; } }
    const sw = this.buzz * 0.06, swx = Math.sin(this.S.t * 0.9) * sw, swy = Math.sin(this.S.t * 1.3) * sw * 0.5;
    const sh = (cam.shake || 0); cam.shake = Math.max(0, sh - rdt * 1.5); const s = sh * sh * 0.3;
    c.position.set(P.x + (Math.random() - 0.5) * s, P.y + (Math.random() - 0.5) * s, P.z + (Math.random() - 0.5) * s);
    c.fov = 62; c.updateProjectionMatrix();
    let lx = f.x + swx - Math.cos(cam.yaw) * cs.sh * 0.85, ly = ty + 0.05 + swy, lz = f.z + Math.sin(cam.yaw) * cs.sh * 0.85;
    if (fk > 0) { const F = cs.fo, w = 0.5 * fk; lx = HX.lerp(lx, F.x, w); ly = HX.lerp(ly, F.y, w); lz = HX.lerp(lz, F.z, w); }
    c.lookAt(lx, ly, lz);
    cam.x = P.x; cam.y = P.y; cam.z = P.z;
  },
  focusObj(A) {
    const a = this.act; if (!a || this.mg || A.role !== 'in') return null;
    let o = null;
    if (a.kind === 'paint') o = { id: 'paint', x: 2.85, y: 1.45, z: 2.55 };
    else if (a.kind === 'safe') o = { id: 'safe', x: 2.9, y: 1.3, z: 2.55 };
    else if (a.kind === 'loot' && a.it.gate === 'safe') o = { id: 'safe', x: a.it.x, y: a.it.y, z: a.it.z };
    return o && Math.hypot(o.x - A.x, o.z - A.z) < 1.8 ? o : null;
  },
  focusSide(A, fo, yaw, dist) { // +1 / -1: the side with more room for the swung boom
    let best = 1, bh = -1;
    for (const sg of [1, -1]) { const y = yaw + 0.62 * sg, h = this.seg(A.L, A.x, A.z, A.x - Math.sin(y) * dist, A.z - Math.cos(y) * dist, 'cam'); if (h > bh + 0.05) { bh = h; best = sg; } }
    return best;
  },

  // keep the lens ~25 cm off any wall beside the boom (tight rooms: no near-plane peeking through)
  _cc2: { x: 0, z: 0 },
  camClear(L, f, cx, cz) {
    const r = 0.25, cols = this.cols[L];
    for (let it = 0; it < 2; it++) for (let i = 0; i < cols.length; i++) {
      const b = cols[i]; if (!b.on || !(b.wall || b.h >= 2)) continue;
      if (cx < b.x0 - r || cx > b.x1 + r || cz < b.z0 - r || cz > b.z1 + r) continue;
      const qx = HX.clamp(cx, b.x0, b.x1), qz = HX.clamp(cz, b.z0, b.z1), dx = cx - qx, dz = cz - qz, d = Math.hypot(dx, dz);
      if (d > 1e-4) { if (d < r) { cx = qx + dx / d * r; cz = qz + dz / d * r; } } else { cx = HX.lerp(cx, f.x, 0.5); cz = HX.lerp(cz, f.z, 0.5); }
    }
    this._cc2.x = cx; this._cc2.z = cz;
  },
  // leaving: a low shot from the road as the lux pulls away with its lights on, the villa dark behind it
  exitCam(c) {
    const car = this.carRig; if (!car || !car.group) return false;
    const g = car.group.position, CA = this.CAR;
    c.position.set(CA.x + 9.2, 1.15, CA.z + 3.4); c.fov = 50; c.updateProjectionMatrix(); c.lookAt(g.x + 1.2, 0.9, g.z - 0.4);
    const cam = this.H.cam; cam.x = c.position.x; cam.y = c.position.y; cam.z = c.position.z;
    return true;
  },

  /* ======================================================================= switching + the overwatch */
  setActive(id) {
    if (!this.active || this.phase === 'caught' || this.phase === 'out') return false;
    const k = this.members.findIndex(m => m.id === id); if (k < 0 || k === this.ci || this.mg) return false;
    const F = this.cur(), D = this.members[k];
    if (D.inCar) return false;
    if (F) { F.vx = F.vz = 0; F.spd = 0; F.run = false; if (F.role === 'in') { F.ai.mode = this.S.loud ? 'exit' : 'follow'; F.ai.path = null; this.lastIn = this.ci; } }
    this.ci = k; D.ai.path = null; D.busy = 0; D.after = null;
    this.ovView(D.role === 'ov'); if (D.role === 'ov') { this._ovArm = false; this.toast(t(Input.touchMode ? 'hs_ov_inT' : 'hs_ov_in'), '#7fd4ff'); }
    if (this.fp && D.role === 'in') { this.fp.x0 = this.fp.x; this.fp.y0 = this.fp.y; this.fp.z0 = this.fp.z; this.fp.t = 0; this.fp.d = 0.5; }
    else this.fp = null;
    this.cp = null; this.cs = null; if (D.role === 'in') { this.H.cam.yaw = D.h; this.H.cam.pitch = 0.2; }
    this.H.doFlash && this.H.doFlash(1, 1, 1, 0.35);
    if (!(window.HCrew && HCrew.active)) this.sfx('whoosh', null, { intensity: 0.4, vol: 0.5 });
    HHud.prompt(); this._promptOn = false; this._hk = {};
    try { if (this.o.onSwitch) this.o.onSwitch(id); } catch (e) { console.error(e); }
    return true;
  },
  ovView(on) {
    this.ov = on; const G = this.G, fl = this.S.ovFloor;
    G.r.visible = !on; G.u.visible = !on || fl === 1;
    for (const m of this._layM || []) { const c = m.userData.lay; m.geometry.setDrawRange(0, on ? (fl === 1 ? c[0] + c[1] : c[0]) : Infinity); }   // the static world: upper floor / roof by draw range
    this.xOwner.visible = this.xDog.visible = on;
    for (const m of this.members) if (m.dot) m.dot.visible = false;
    for (const mk of this.marks) mk.m.visible = false;
    this.xCone.visible = false;
    if (!on) this.owner.rig.group.visible = true;
  },
  overwatchStep(A, dt) {
    const H = this.H, S = this.S;
    // Yoav cannot walk: pushing the stick / WASD means "I want to walk", so hand control back to the inside member you played
    // last (armed only after the move input has been let go once, so a held key from the switch does not bounce you back)
    const mv = H.moveInput();
    if (!this._ovArm) { if (mv.mag < 0.1) this._ovArm = true; }
    else if (mv.mag > 0.35) { const W = this.watched(); if (W && this.setActive(W.id)) { this.toast(t('hs_ov_back', { n: this.nameOf(W.id) }), '#7fd4ff'); return; } }
    if (H.pressed('Space', 'PageUp', 'PageDown')) { S.ovFloor = S.ovFloor ? 0 : 1; this.ovView(true); this.sfx('ui', null, { vol: 0.5 }); }
    if (H.actionPressed()) { if (!this.cutPower()) this.sfx('ui', null, { vol: 0.3 }); }
    HHud.prompt(Input.touchMode ? '⚡' : 'E', S.power > 0 ? t('hs_pw_on', { n: Math.ceil(S.power) }) : S.powerCd > 0 ? t('hs_pw_cd', { n: Math.ceil(S.powerCd) }) : t('hs_p_cut'));
    const fl = S.ovFloor, O = this.owner, D = this.dog;
    const lying = O.st === 'sleep' || O.st === 'stir'; this.xOwner.position.set(O.x, O.y + (lying ? 0.55 : 0), O.z); this.xOwner.rotation.set(lying ? Math.PI / 2 : 0, lying ? -Math.PI / 2 : 0, 0, 'YXZ');
    const up = O.L === 1 && !this.inStair(O.x, O.z); O.rig.group.visible = !(fl === 0 && up); this.zz.visible = this.zz.visible && fl === 1;
    this.xDog.position.set(D.x, 0, D.z);
    const awake = O.st !== 'sleep' && O.st !== 'stir';
    this.xCone.visible = awake; if (awake) { this.xCone.position.set(O.x, O.y + 0.06, O.z); this.xCone.rotation.y = O.h + (O.st === 'sit' ? O.look : 0); this.xCone.scale.set(0.9, 1, 0.9); }
    for (const m of this.members) if (m.dot) { m.dot.visible = m.role === 'in' && !m.inCar && (m.L === fl || this.inStair(m.x, m.z)); m.dot.position.set(m.x, m.y + 0.08, m.z); }
    for (const mk of this.marks) mk.m.visible = mk.L === fl && this.loot.some(it => !it.taken && it.L === mk.L && it.x > mk.r[2] && it.x < mk.r[4] && it.z > mk.r[3] && it.z < mk.r[5]);
    // the team holds still while Yoav watches
  },
  ovCamera(dt, c) {
    const fl = this.S.ovFloor, k = 1 - Math.exp(-6 * (this.H.realDt || dt));
    if (!this.cp) this.cp = { x: 0, y: 30, z: 8.5 };
    const P = this.cp; P.x = HX.lerp(P.x, 0, k); P.y = HX.lerp(P.y, 17.5 + fl * 3, k); P.z = HX.lerp(P.z, 6.5, k);
    c.position.set(P.x, P.y, P.z); c.fov = 50; c.updateProjectionMatrix(); c.lookAt(0, fl * 3, -2.2);
    const cam = this.H.cam; cam.x = P.x; cam.y = P.y; cam.z = P.z;
  },

  /* ======================================================================= the two mini-games (abstract, quick, keyboard / mouse / touch) */
  startMini(kind, door) {
    const A = this.cur(), dolev = A.id === 'dolev';
    if (kind === 'safe' && !this.S.said.safe) { this.S.said.safe = 1; if (dolev) this.say('dolev', 'hs_b_safe', 0.1, true); }
    if (!dolev && !this.S.said['dl' + kind]) { this.S.said['dl' + kind] = 1; this.toast(t('hs_mg_dolev'), '#b7e36a'); }
    const R = Math.random;
    this.mg = kind === 'lock'
      ? { kind, door, n: door && door.id === 'office' ? 4 : 3, done: 0, ang: R() * 6.28, spd: 2.4, dir: 1, arc: R() * 6.28, w: (dolev ? 1.0 : 0.62), shake: 0, t: 0, msg: 0 }
      : { kind, n: 3, nums: [10 + ((R() * 80) | 0), 5 + ((R() * 90) | 0), 10 + ((R() * 80) | 0)], i: 0, val: 0, vel: 0, tol: dolev ? 2.4 : 1.4, shake: 0, t: 0, inTol: false, drag: null };
    this.phase = 'mini'; this._int.pointerLock = false; if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
    A.busy = 1e6; A.busyPose = this.pose('pick', 'kneel'); A.after = null;
    HHud.prompt(); this._promptOn = false; this.mgOpen();
  },
  endMini(ok, silent) {
    const g = this.mg; if (!g) return;
    this.mg = null; if (this.phase === 'mini') this.phase = 'play'; if (this._int) this._int.pointerLock = true;
    const A = this.cur(); if (A) { A.busy = 0; A.after = null; }
    if (this.$ && this.$.mg) this.$.mg.classList.remove('on');
    if (!ok || silent) return;
    if (g.kind === 'lock') { const d = g.door; d.locked = false; this.sfx('lockOpen', 'accessGranted', { vol: 0.5 }); this.navBuild(); this.openDoor(d, true, A); this.toast(t('hs_mg_ok'), '#7dffb0'); if (d.id === 'office') this.say('nehorai', 'hs_b_painting', 0.8); }
    else { this.S.safe = true; this.sfx('safeOpen', 'hackOk', { vol: 0.6 }); this.say('dolev', 'hs_b_safeOpen', 0.5, true); this.toast(t('hs_mg_ok'), '#7dffb0'); if (!this.S.loud) this.saveCp(); }
  },
  solve() { const g = this.mg; if (!g) return false; this.endMini(true); return true; },
  miniStep(dt, rdt) {
    const g = this.mg, H = this.H; g.t += rdt; g.shake = Math.max(0, g.shake - rdt * 3);
    const press = H.pressed('KeyE', 'Space', 'Enter', 'KeyF') || Input.pressed.has('touchSpecial') || this._mgTap; this._mgTap = false;
    if (H.pressed('Backspace') || this._mgCancel || (g.kind === 'lock' && (H.pressed('KeyW', 'KeyS') || (Input.stickVec('move') && Input.stickVec('move').mag > 0.6)))) { this._mgCancel = false; this.endMini(false); return; }
    if (g.kind === 'lock') {
      g.ang += g.spd * g.dir * rdt + (this.buzz ? Math.sin(g.t * 9) * this.buzz * 0.03 : 0);
      if (press) {
        if (Math.abs(HX.wrapAngle(g.ang - g.arc)) < g.w / 2) { g.done++; this.sfx('lockTick', 'beep', { vol: 0.5 }); if (g.done >= g.n) { this.endMini(true); return; } g.arc = g.ang + 1.6 + Math.random() * 3; g.spd *= 1.16; g.w *= 0.86; g.dir = -g.dir; }
        else this.mgMiss(g);
      }
    } else {
      // keys turn it; a finger or the mouse drags it round (the touch move stick is not used here: a drag on the left half
      // of the screen would also make one, and it kept the dial running after the finger stopped)
      const want = (H.key('KeyD', 'ArrowRight') ? 1 : 0) - (H.key('KeyA', 'ArrowLeft') ? 1 : 0);
      g.vel = want ? HX.lerp(g.vel, want * (g.hold > 0.6 ? 26 : 9), 1 - Math.exp(-10 * rdt)) : 0; g.hold = want ? (g.hold || 0) + rdt : 0;
      g.val = (g.val + g.vel * rdt + 100) % 100;
      const diff = Math.abs(((g.val - g.nums[g.i] + 150) % 100) - 50), inT = diff <= g.tol;
      if (inT && !g.inTol) this.sfx('safeDial', 'type', { vol: 0.5 });
      g.inTol = inT;
      if (press) { if (inT) { g.i++; this.sfx('lockTick', 'beep', { vol: 0.6 }); if (g.i >= g.n) { this.endMini(true); return; } } else this.mgMiss(g); }
      this.safeDial.rotation.x = -g.val / 100 * 6.283;
    }
    this.mgRender();
  },
  mgMiss(g) {
    const A = this.cur(); g.shake = 1; g.misses = (g.misses || 0) + 1; this.toast(t('hs_mg_miss'), '#ff6a5a');
    this.sfx('scrape', 'impact', { vol: 0.35 }); this.noise(A.x, A.z, A.L, 6, 0.09, 'miss');
    if (g.kind === 'lock') g.done = Math.max(0, g.done - 1);
  },

  /* ======================================================================= HUD */
  CSS: `
  #hs-ui { position:absolute; inset:0; pointer-events:none; font-family: var(--body, system-ui); color:#fff; }
  #hs-ui .hs-crew { position:absolute; right:18px; top:250px; display:flex; flex-direction:column; gap:7px; transform: scale(var(--u,1)); transform-origin: top right; }
  [dir="rtl"] #hs-ui .hs-crew { right:auto; left:18px; transform-origin: top left; }
  #hs-ui .hs-m { pointer-events:auto; display:flex; align-items:center; gap:9px; padding:5px 12px 5px 5px; border-radius:999px; background: rgba(8,12,20,.72); border:1px solid rgba(255,255,255,.1); cursor:pointer; min-width:150px; }
  [dir="rtl"] #hs-ui .hs-m { padding:5px 5px 5px 12px; }
  #hs-ui .hs-m.cur { border-color: var(--ac); box-shadow: 0 0 0 1px var(--ac), 0 0 16px color-mix(in srgb, var(--ac) 45%, transparent); background: rgba(14,20,32,.88); }
  #hs-ui .hs-m i { width:36px; height:36px; border-radius:50%; flex:none; background: #223 var(--img) var(--fx,0%) 0% / var(--fs,300%) 100% no-repeat; box-shadow: 0 0 0 2px var(--ac); }
  #hs-ui .hs-m div { flex:1; min-width:0; }
  #hs-ui .hs-m b { display:block; font: 800 15px/1.1 var(--body, system-ui); }
  #hs-ui .hs-m small { display:block; font: 600 11px/1.2 var(--body, system-ui); color: rgba(210,225,255,.7); white-space:nowrap; }
  #hs-ui .hs-m em { display:block; height:4px; margin-top:4px; border-radius:2px; background: rgba(255,255,255,.12); overflow:hidden; }
  #hs-ui .hs-m em u { display:block; height:100%; width:0; background: var(--ac); }
  #hs-ui .hs-m kbd { font: 700 11px/1 monospace; color: rgba(255,255,255,.5); }
  #hs-ui .hs-own { position:absolute; left:50%; top:14px; transform: translateX(-50%) scale(var(--u,1)); transform-origin: top center; display:flex; align-items:center; gap:10px; padding:7px 16px; border-radius:999px; background: rgba(8,12,20,.74); border:1px solid rgba(255,255,255,.1); white-space:nowrap; }
  #hs-ui .hs-own .ic { font-size:20px; width:24px; text-align:center; }
  #hs-ui .hs-own span { font: 700 15px/1 var(--body, system-ui); }
  #hs-ui .hs-own em { width:90px; height:6px; border-radius:3px; background: rgba(255,255,255,.12); overflow:hidden; }
  #hs-ui .hs-own em u { display:block; height:100%; width:0; background: linear-gradient(90deg,#7fd4ff,#ffd23f,#ff5a4a); }
  #hs-ui .hs-own.hot { border-color:#ff5a4a; box-shadow: 0 0 18px rgba(255,80,60,.45); }
  #hs-ui .hs-pol { position:absolute; left:50%; top:62px; transform: translateX(-50%) scale(var(--u,1)); transform-origin: top center; font: 400 38px/1 'Bebas Neue', Impact, sans-serif; color:#ff5a6a; letter-spacing:1px; text-shadow: 0 0 12px rgba(255,60,80,.7); display:none; direction:ltr; }
  #hs-ui .hs-pol small { font: 800 13px/1 var(--body, system-ui); letter-spacing:2px; margin: 0 8px; vertical-align: middle; }
  #hs-ui .hs-eye { position:absolute; left:50%; top:30%; width:64px; height:64px; margin-left:-32px; border-radius:50%; opacity:0; transition: opacity .15s; background: conic-gradient(#ff4d5e calc(var(--k,0) * 360deg), rgba(10,14,22,.6) 0); display:flex; align-items:center; justify-content:center; }
  #hs-ui .hs-eye::after { content:'👁'; font-size:26px; width:50px; height:50px; border-radius:50%; background: rgba(10,14,22,.85); display:flex; align-items:center; justify-content:center; }
  #hs-ui .hs-eye.cam { background: conic-gradient(#ffb02e calc(var(--k,0) * 360deg), rgba(10,14,22,.6) 0); }
  #hs-ui .hs-eye.cam::after { content:'📷'; }
  #hs-ui .hs-bot { position:absolute; left:50%; bottom:18px; transform: translateX(-50%) scale(var(--u,1)); transform-origin: bottom center; display:flex; align-items:center; gap:14px; padding:8px 16px; border-radius:16px; background: rgba(8,12,20,.72); border:1px solid rgba(255,255,255,.1); white-space:nowrap; }
  #hs-ui .hs-st { font: 900 14px/1 var(--body, system-ui); letter-spacing:2px; padding:5px 10px; border-radius:8px; background: rgba(255,255,255,.1); min-width:86px; text-align:center; }
  #hs-ui .hs-st.sneak { background:#2a6a4a; } #hs-ui .hs-st.run { background:#8a2a2a; }
  #hs-ui .hs-nz { display:flex; flex-direction:column; gap:3px; } #hs-ui .hs-nz small { font: 800 10px/1 var(--body, system-ui); letter-spacing:2px; color: rgba(210,225,255,.7); }
  #hs-ui .hs-nz em { width:110px; height:7px; border-radius:4px; background: rgba(255,255,255,.12); overflow:hidden; } #hs-ui .hs-nz em u { display:block; height:100%; width:0; background: linear-gradient(90deg,#9fe0ff,#ffd23f,#ff5a4a); transition: width .12s; }
  #hs-ui .hs-ic { font-size:18px; opacity:.35; } #hs-ui .hs-ic.on { opacity:1; }
  #hs-ui .hs-tot { font: 400 30px/1 'Bebas Neue', Impact, sans-serif; color:#7dffb0; direction:ltr; } #hs-ui .hs-kg { font: 700 12px/1 var(--body, system-ui); color: rgba(210,225,255,.8); direction:ltr; }
  #hs-ui .hs-sub { position:absolute; left:50%; bottom: calc(26px + 60px * var(--u,1)); width:max-content; max-width:840px; transform: translateX(-50%) scale(var(--u,1)); transform-origin: bottom center; text-align:center; font: 600 20px/1.35 var(--body, system-ui); text-shadow: 0 2px 4px #000, 0 0 10px #000; opacity:0; transition: opacity .25s; }
  #hs-ui .hs-sub.on { opacity:1; } #hs-ui .hs-sub b { font-weight:900; margin: 0 6px; }
  #hs-ui .hs-ov { position:absolute; left:50%; top:62px; transform: translateX(-50%) scale(var(--u,1)); transform-origin: top center; font: 900 14px/1 var(--body, system-ui); letter-spacing:4px; color:#7fd4ff; text-shadow: 0 0 10px rgba(127,212,255,.7); display:none; }
  #hs-ui .hs-ov small { display:block; margin-top:6px; letter-spacing:1px; color:#fff; font-weight:600; text-align:center; }
  #hs-ui .hs-ovf { position:absolute; inset:0; display:none; background: repeating-linear-gradient(0deg, rgba(127,212,255,.05) 0 2px, transparent 2px 4px); box-shadow: inset 0 0 120px rgba(20,60,100,.6); }
  #hs-ui .hs-tb { position:absolute; right:150px; display:none; flex-direction:column; gap:12px; top:300px; pointer-events:auto; }
  [dir="rtl"] #hs-ui .hs-tb { right:150px; }
  #hs-ui .hs-tb button { width:66px; height:66px; border-radius:50%; border:2px solid rgba(255,255,255,.5); background: rgba(10,14,22,.6); color:#fff; font-size:26px; }
  #hs-ui .hs-tb button.on { border-color:#ffd23f; box-shadow: 0 0 14px rgba(255,210,63,.6); }
  #hhud.touch #hs-ui .hs-tb { display:flex; }
  #hs-ui .hs-mg { position:absolute; inset:0; display:none; align-items:center; justify-content:center; background: radial-gradient(ellipse at center, rgba(4,6,12,.35), rgba(4,6,12,.8)); pointer-events:auto; touch-action:none; }
  #hs-ui .hs-mg.on { display:flex; }
  #hs-ui .hs-mgb { display:flex; flex-direction:column; align-items:center; gap:12px; transform: scale(var(--u,1)); }
  #hs-ui .hs-mgb h3 { margin:0; font: 900 20px/1 var(--body, system-ui); letter-spacing:4px; color:#b7e36a; }
  #hs-ui .hs-mgb p { margin:0; font: 600 15px/1.3 var(--body, system-ui); color: rgba(220,230,255,.85); max-width:340px; text-align:center; }
  #hs-ui .hs-mgb svg { width:260px; height:260px; overflow:visible; }
  #hs-ui .hs-mgb .row { display:flex; gap:10px; align-items:center; }
  #hs-ui .hs-mgb .pin { width:16px; height:16px; border-radius:50%; border:2px solid rgba(255,255,255,.5); }
  #hs-ui .hs-mgb .pin.on { background:#7dffb0; border-color:#7dffb0; box-shadow: 0 0 10px #7dffb0; }
  #hs-ui .hs-mgb button { pointer-events:auto; font: 800 16px/1 var(--body, system-ui); padding:12px 20px; border-radius:12px; border:0; background:#ffd23f; color:#111; min-width:60px; }
  #hs-ui .hs-mgb button.x { background: rgba(255,255,255,.14); color:#fff; }
  #hs-ui .hs-mgb.shake { animation: hsShake .3s; } @keyframes hsShake { 25% { transform: translateX(-8px) scale(var(--u,1)); } 75% { transform: translateX(8px) scale(var(--u,1)); } }
  #hhud.touch #hs-ui .hs-m { min-width:0; } #hhud.touch #hs-ui .hs-m div { display:none; }
  /* phones: the crew portraits start below the pause button (top 18 + 84u, 52u tall), so a tap on one switches to her */
  #hhud.touch #hs-ui .hs-crew { top: calc(28px + 136px * var(--u,1)); gap:5px; }
  /* the bottom bands, from the bottom up: the status bar; the crew's subtitle (19 px x the stage scale on a phone, as the
     story's); the E prompt. The help line takes the prompt's band while no prompt shows, and clears after a few seconds */
  #hhud.touch #hs-ui .hs-bot { bottom:8px; } #hhud.touch #hs-ui .hs-sub { bottom: calc(14px + 60px * var(--u,1)); max-width:620px; font-size:19px; }
  #hhud.hs-open .hh-prompt, #hhud.hs-open .hh-help { bottom: calc(32px + 114px * var(--u,1)); }
  #hhud.hs-open.touch .hh-prompt, #hhud.hs-open.touch .hh-help { bottom: calc(20px + 112px * var(--u,1)); }
  #hhud.hs-open.hs-pr:not(.hs-ovm) .hh-help { visibility:hidden; }
  #hhud.hs-open.hs-ovm .hh-help { bottom:18px; } #hhud.hs-open.hs-ovm.touch .hh-help { bottom:8px; }
  /* toasts: centred under Sami's bar (and the police clock), off the crew column and the touch buttons */
  #hhud.hs-open .hh-toasts, [dir] #hhud.hs-open .hh-toasts { left:50%; right:auto; top: calc(70px + 44px * var(--u,1)); transform: translateX(-50%); align-items:center; }
  #hhud.hs-open .hh-toasts .hh-toast:nth-last-child(n+3) { display:none; }
  #hhud.hs-open.hs-ovm .hh-toasts, [dir] #hhud.hs-open.hs-ovm .hh-toasts { top: calc(80px + 70px * var(--u,1)); }   /* under the OVERWATCH title */
  `,
  ui() {
    if (!document.getElementById('hs-style')) { const st = document.createElement('style'); st.id = 'hs-style'; st.textContent = this.CSS; document.head.appendChild(st); }
    const root = document.createElement('div'); root.id = 'hs-ui';
    const crew = this.members.map((m, k) => { const f = this.FACES[m.id] || ['crew_faces', 0, 3]; const fx = f[2] > 1 ? f[1] / (f[2] - 1) * 100 : 0;
      return `<div class="hs-m" data-id="${m.id}" style="--ac:${m.acc};--img:url(assets/${f[0]}.jpg);--fx:${fx}%;--fs:${f[2] * 100}%"><i></i><div><b></b><small></small><em><u></u></em></div><kbd>${k + 1}</kbd></div>`; }).join('');
    root.innerHTML = `<div class="hs-ovf"></div><div class="hs-crew">${crew}</div><div class="hs-own"><span class="ic">💤</span><span class="tx"></span><em><u></u></em></div><div class="hs-pol"><small></small><b>0:40</b></div>
      <div class="hs-eye"></div><div class="hs-ov"></div><div class="hs-sub"></div>
      <div class="hs-bot"><span class="hs-st"></span><div class="hs-nz"><small></small><em><u></u></em></div><span class="hs-ic tor">🔦</span><span class="hs-ic tre">🦴<small></small></span><div><div class="hs-tot">$0</div><div class="hs-kg"></div></div></div>
      <div class="hs-tb"><button class="b-tor">🔦</button><button class="b-cmd">👥</button><button class="b-tre">🦴</button></div>
      <div class="hs-mg"><div class="hs-mgb"><h3></h3><p></p><svg viewBox="-130 -130 260 260"></svg><div class="row pins"></div><div class="row"><button class="go"></button><button class="x">✕</button></div></div></div>`;
    const host = HHud.el || this.H.stage; host.insertBefore(root, host.firstChild);
    if (HHud.el && HHud.el.classList) { HHud.el.classList.add('hs-open'); HHud.el.classList.remove('hs-pr', 'hs-ovm'); }
    const q = s => root.querySelector(s);
    this.$ = { root, crew: q('.hs-crew'), own: q('.hs-own'), ownIc: q('.hs-own .ic'), ownT: q('.hs-own .tx'), ownB: q('.hs-own em u'), pol: q('.hs-pol'), polL: q('.hs-pol small'), polT: q('.hs-pol b'),
      eye: q('.hs-eye'), ov: q('.hs-ov'), ovf: q('.hs-ovf'), sub: q('.hs-sub'), st: q('.hs-st'), nzL: q('.hs-nz small'), nz: q('.hs-nz em u'), tor: q('.hs-ic.tor'), tre: q('.hs-ic.tre small'), treI: q('.hs-ic.tre'), tot: q('.hs-tot'), kg: q('.hs-kg'), bot: q('.hs-bot'),
      tb: q('.hs-tb'), mg: q('.hs-mg'), mgb: q('.hs-mgb'), mgH: q('.hs-mgb h3'), mgP: q('.hs-mgb p'), svg: q('.hs-mgb svg'), pins: q('.pins'), go: q('.hs-mgb .go'), x: q('.hs-mgb .x') };
    this.$.crew.querySelectorAll('.hs-m').forEach(el => el.addEventListener('pointerdown', e => { e.stopPropagation(); this.setActive(el.dataset.id); }));
    q('.b-tor').addEventListener('click', () => this.toggleTorch()); q('.b-cmd').addEventListener('click', () => this.command()); q('.b-tre').addEventListener('click', () => this.treat());
    this.$.go.addEventListener('pointerdown', e => { e.stopPropagation(); this._mgTap = true; });
    this.$.x.addEventListener('pointerdown', e => { e.stopPropagation(); this._mgCancel = true; });
    // the dial: drag around it (mouse or finger); the lock: tap anywhere
    this.$.mg.addEventListener('pointerdown', e => { const g = this.mg; if (!g) return; if (g.kind === 'lock') { this._mgTap = true; return; } const r = this.$.svg.getBoundingClientRect(); g.drag = { a: Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) }; });
    this.$.mg.addEventListener('pointermove', e => { const g = this.mg; if (!g || !g.drag) return; const r = this.$.svg.getBoundingClientRect(), a = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)); g.val = (g.val + HX.wrapAngle(a - g.drag.a) / 6.283 * 100 + 100) % 100; g.drag.a = a; });
    const up = () => { if (this.mg) this.mg.drag = null; }; this.$.mg.addEventListener('pointerup', up); this.$.mg.addEventListener('pointercancel', up);
    this.$.mg.addEventListener('wheel', e => { const g = this.mg; if (g && g.kind === 'safe') { g.val = (g.val + Math.sign(e.deltaY) + 100) % 100; e.preventDefault(); } }, { passive: false });
    this._hk = {};
    HHud.setObjective(t('hs_title'), [{ t: t('hs_o_in'), cur: true }]);
  },
  mgOpen() {
    const g = this.mg, $ = this.$; if (!$) return;
    $.mgH.textContent = t(g.kind === 'lock' ? 'hs_mg_lock' : 'hs_mg_safe'); $.mgP.textContent = t(g.kind === 'lock' ? 'hs_mg_lockH' : 'hs_mg_safeH');
    $.go.textContent = g.kind === 'lock' ? '✋' : t('hs_mg_set');
    $.pins.innerHTML = Array.from({ length: g.n }, () => '<i class="pin"></i>').join('');
    let s = '';
    if (g.kind === 'lock') s = '<circle r="100" fill="rgba(10,14,22,.85)" stroke="rgba(255,255,255,.25)" stroke-width="3"/><path class="arc" fill="none" stroke="#7dffb0" stroke-width="16" stroke-linecap="round"/><circle r="14" fill="#c9ccd0"/><line class="nd" x1="0" y1="0" x2="0" y2="-108" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/>';
    else { s = '<circle class="rim" r="112" fill="rgba(10,14,22,.9)" stroke="#556" stroke-width="8"/><g class="dl">'; for (let i = 0; i < 100; i += 5) { const a = -i / 100 * 6.283, r0 = i % 10 ? 92 : 86; /* numbered anticlockwise: turning the dial clockwise counts up */ s += `<line x1="${Math.sin(a) * r0}" y1="${-Math.cos(a) * r0}" x2="${Math.sin(a) * 100}" y2="${-Math.cos(a) * 100}" stroke="#ccd" stroke-width="${i % 10 ? 2 : 3}"/>`; if (!(i % 10)) s += `<text x="${Math.sin(a) * 72}" y="${-Math.cos(a) * 72 + 5}" fill="#dde" font-size="14" text-anchor="middle" font-family="monospace">${i}</text>`; } s += '<circle r="40" fill="#2a2d33" stroke="#889" stroke-width="3"/></g><path d="M0,-124 L-9,-138 L9,-138 Z" fill="#ffd23f"/><text class="nv" y="8" fill="#fff" font-size="22" text-anchor="middle" font-family="monospace">00</text>'; }
    $.svg.innerHTML = s; $.mg.classList.add('on'); this._mgArc = null;
  },
  mgRender() {
    const g = this.mg, $ = this.$; if (!$ || !g) return;
    const pins = $.pins.children, done = g.kind === 'lock' ? g.done : g.i; for (let i = 0; i < pins.length; i++) pins[i].classList.toggle('on', i < done);
    if (g.shake > 0.9) { $.mgb.classList.remove('shake'); void $.mgb.offsetWidth; $.mgb.classList.add('shake'); g.shake = 0.89; }
    if (g.kind === 'lock') {
      const nd = $.svg.querySelector('.nd'); nd.setAttribute('transform', `rotate(${g.ang * 57.2958})`);
      const key = g.arc.toFixed(3) + g.w.toFixed(3);
      if (this._mgArc !== key) { this._mgArc = key; const a0 = g.arc - g.w / 2, a1 = g.arc + g.w / 2, r = 100; $.svg.querySelector('.arc').setAttribute('d', `M${Math.sin(a0) * r},${-Math.cos(a0) * r} A${r},${r} 0 0 1 ${Math.sin(a1) * r},${-Math.cos(a1) * r}`); }
    } else {
      $.svg.querySelector('.dl').setAttribute('transform', `rotate(${g.val * 3.6})`);   // the dial turns with the finger / the D key
      const diff = Math.abs(((g.val - g.nums[g.i] + 150) % 100) - 50), feel = HX.clamp(1 - diff / 14, 0, 1);
      const rim = $.svg.querySelector('.rim'); rim.setAttribute('stroke', g.inTol ? '#7dffb0' : `rgb(${85 + feel * 120 | 0},${85 + feel * 150 | 0},${102 - feel * 30 | 0})`); rim.setAttribute('stroke-width', 8 + feel * 6);
      $.svg.querySelector('.nv').textContent = String(Math.round(g.val) % 100).padStart(2, '0');
      if (feel > 0.5 && !g.inTol) $.svg.style.transform = `translate(${(Math.random() - 0.5) * feel * 3}px,0)`; else $.svg.style.transform = '';
    }
  },
  hud(rdt0) {
    const $ = this.$; if (!$) return;
    this._hudAcc = (this._hudAcc || 0) + rdt0; if (this._hudAcc < 0.066) return; const rdt = this._hudAcc; this._hudAcc = 0;
    const S = this.S, A = this.cur(), O = this.owner, hk = this._hk || (this._hk = {}), set = (k, v, fn) => { if (hk[k] !== v) { hk[k] = v; fn(v); } };
    // crew strip
    for (const m of this.members) {
      const el = $.crew.querySelector(`[data-id="${m.id}"]`); if (!el) continue;
      set('c' + m.id, (m === A ? 1 : 0) + '|' + (m.inCar ? 1 : 0), () => { el.classList.toggle('cur', m === A); el.style.opacity = m.inCar ? 0.5 : 1; });
      const info = m.role === 'ov' ? (S.power > 0 ? t('hs_pw_on', { n: Math.ceil(S.power) }) : S.powerCd > 0 ? t('hs_pw_cd', { n: Math.ceil(S.powerCd) }) : t('hs_pw_ready')) : (m.w.toFixed(1) + ' / ' + m.cap + ' ' + t('hs_kg') + (m.role === 'in' && m !== A ? ' · ' + t(m.ai.mode === 'wait' ? 'hs_sw_wait' : 'hs_sw_follow') : ''));
      set('i' + m.id, info, v => { el.querySelector('b').textContent = this.nameOf(m.id) + (m.role === 'ov' ? ' · ' + t('hs_ov_title') : ''); el.querySelector('small').textContent = v; el.querySelector('em u').style.width = (m.role === 'ov' ? (S.powerCd > 0 ? 100 - S.powerCd / (this.C.POWER_CD + this.C.POWER_T) * 100 : 100) : m.w / m.cap * 100) + '%'; });
    }
    // Sami
    const st = O.st, ic = { sleep: '💤', stir: '〰️', sit: '❗', search: '🔦', back: '💤', chase: '🚨' }[st] || '💤';
    set('ow', st, () => { $.ownIc.textContent = ic; $.ownT.textContent = t('hs_ow_' + st); $.own.classList.toggle('hot', st === 'search' || st === 'chase' || st === 'sit'); });
    set('owb', Math.round(HX.clamp(O.sus / this.C.UP, 0, 1) * 50), v => { $.ownB.style.width = (v * 2) + '%'; });
    set('pol', S.police > 0 ? Math.ceil(S.police) : -1, v => { $.pol.style.display = v > 0 ? 'block' : 'none'; if (v > 0) { $.polL.textContent = t('hs_police'); $.polT.textContent = Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0'); } });
    // the eye: Sami (red) or the camera (amber)
    const se = O.seen, ce = this.camS.fill, eyeK = se > 0.02 ? se : ce > 0.02 ? ce : 0;
    set('eye', Math.round(eyeK * 40) + (se > 0.02 ? 's' : 'c'), () => { $.eye.style.opacity = eyeK > 0 ? 1 : 0; $.eye.style.setProperty('--k', eyeK.toFixed(3)); $.eye.classList.toggle('cam', !(se > 0.02)); });
    // the bottom bar
    const ov = A.role === 'ov';
    set('ov', ov ? 1 : 0, v => { $.ov.style.display = v ? 'block' : 'none'; $.ovf.style.display = v ? 'block' : 'none'; $.bot.style.display = v ? 'none' : 'flex'; $.tb.style.visibility = v ? 'hidden' : 'visible';
      if (HHud.el) HHud.el.classList.toggle('hs-ovm', !!v);
      this._help = t(v ? (Input.touchMode ? 'hs_helpOT' : 'hs_helpO') : (Input.touchMode ? 'hs_helpT' : 'hs_help')); this._helpT = 9; HHud.help(this._help); });
    // the help line fades after a few seconds (it comes back each time you switch between the van and the house)
    if (this._helpT > 0) { this._helpT -= rdt; if (this._helpT <= 0) { const el = HHud.$ && HHud.$.help; if (el && el.textContent === this._help) HHud.help(''); } }
    set('pr', this._promptOn ? 1 : 0, v => { if (HHud.el) HHud.el.classList.toggle('hs-pr', !!v); });
    if (ov) set('ovf', S.ovFloor, v => { $.ov.innerHTML = ''; $.ov.textContent = t('hs_ov_title'); const s = document.createElement('small'); s.textContent = t(v ? 'hs_ov_floor1' : 'hs_ov_floor0'); $.ov.appendChild(s); });
    else {
      const stc = A.run ? 'run' : A.stance;
      set('st', stc, v => { $.st.textContent = t('hs_st_' + v); $.st.className = 'hs-st ' + v; });
      set('nzl', 1, () => { $.nzL.textContent = t('hs_noise'); });
      this._nz = Math.max((this._lastNoise || 0) / 9.5, (this._nz || 0) - rdt * 0.5); this._lastNoise = 0;
      set('nz', Math.round(this._nz * 30), v => { $.nz.style.width = Math.min(100, v / 30 * 100) + '%'; });
      set('tor', A.torch ? 1 : 0, v => { $.tor.classList.toggle('on', !!v); $.tb.querySelector('.b-tor').classList.toggle('on', !!v); });
      set('tre', S.treats, v => { $.tre.textContent = v; $.treI.classList.toggle('on', v > 0); });
      let tot = 0; for (const m of this.members) tot += m.v || 0;
      set('tot', tot, v => { $.tot.textContent = this.money(v); });
      set('kg', A.w.toFixed(1) + '/' + A.cap, v => { $.kg.textContent = v + ' ' + t('hs_kg'); });
    }
    // objectives (cheap: only when something changes)
    let tot = 0; for (const m of this.members) tot += m.v || 0;
    const ok = S.loud ? 'L' : (S.cpIn ? 1 : 0) + '|' + (S.safe ? 1 : 0) + '|' + tot;
    set('obj', ok, () => {
      if (S.loud) { HHud.setObjective(t('hs_title'), [{ t: t('hs_o_run'), cur: true }]); return; }
      HHud.setObjective(t('hs_title'), [{ t: t('hs_o_in'), done: S.cpIn, cur: !S.cpIn }, { t: t('hs_o_safe'), done: S.safe, cur: S.cpIn && !S.safe }, { t: t('hs_o_loot', { v: this.money(tot) }), done: tot > 0 }, { t: t('hs_o_out'), cur: tot > 0 }]);
    });
    if (this._subT > 0) { this._subT -= rdt; if (this._subT <= 0) $.sub.classList.remove('on'); }
  },
  toast(text, col) { try { HHud.toast(text, col); } catch (e) {} },
  // a crew line (queued) / Sami's line (now)
  say(who, key, delay, prio) { const q = this.S.msg; if (q.length > 3 && !prio) return; if (q.some(m => m.key === key)) return; q.push({ who, key, d: delay || 0.3 }); },
  sub(who, key) { this.showSub(who, t(key)); },
  showSub(who, text) {
    const $ = this.$; if (!$) return;
    $.sub.innerHTML = '<b></b><span></span>'; const b = $.sub.querySelector('b'); b.textContent = (who === 'sami' ? t('hs_n_sami') : this.nameOf(who)) + ':'; b.style.color = this.ACC[who] || '#fff';
    $.sub.querySelector('span').textContent = text; $.sub.classList.add('on'); this._subT = 3.4;
  },
  touchButtons() {
    const B = Input.BTN, A = this.cur(); if (!A || this.mg) return [];
    if (A.role === 'ov') return [{ x: B.special.x, y: B.special.y, r: B.r, label: '⚡', col: '#ffd23f', on: this.S.power <= 0 && this.S.powerCd <= 0 }, { x: B.dash.x, y: B.dash.y, r: B.r, label: '⇅', col: '#ffffff' }];
    return [{ x: B.special.x, y: B.special.y, r: B.r, label: '✋', col: '#ffd23f', on: !!this.act }, { x: B.dash.x, y: B.dash.y, r: B.r, label: A.stance === 'sneak' ? '🚶' : '🤫', col: '#ffffff', on: A.stance === 'sneak' }];
  },

  /* ======================================================================= test / story helpers */
  wake(stage) { const O = this.owner, C = this.C; if (stage === 'chase' || stage === 'loud') { this.goLoud('test'); return; } O.sus = { stir: C.STIR + 0.01, sit: C.SIT + 0.01, search: C.UP + 0.05 }[stage] || 0; if (stage === 'search') O.lastN = O.lastN || { x: 0, z: 0, L: 1, t: this.S.t }; },
  warp(id, x, z, L) { const m = this.member(id) || this.cur(); m.x = x; m.z = z; m.L = L || 0; m.y = this.inStair(x, z) ? this.stairH(z) : m.L * 3; m.vx = m.vz = 0; m.ai.path = null; this.cp = null; this.cs = null; this.fp = null; return m; },
};
window.HHouse = HHouse;
