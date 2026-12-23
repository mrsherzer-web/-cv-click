/* Stage 7 "STREET RULES" (חוקי הרחוב): the chapter's shared lines and labels, Hebrew + English (src/heist/crewstory7t.js).
   The spoken lines of the scenes are the script's own; the short connecting lines are in the crew's voices.
   Loaded before crewstory7.js. Adds keys to I18N.he / I18N.en only; every scene file adds its own with C7_TEXT({ key: [he, en] }). */
(function () {
  'use strict';
  if (typeof I18N === 'undefined') return;
  window.C7_TEXT = function (Y) { const h = {}, e = {}; for (const k of Object.keys(Y)) { h[k] = Y[k][0]; e[k] = Y[k][1]; } Object.assign(I18N.he, h); Object.assign(I18N.en, e); };
  C7_TEXT({
    // menu, loading, cards
    ch7n: ['שלב 7 · חדש', 'STAGE 7 · NEW'], ch7: ['חוקי הרחוב', 'STREET RULES'], ch7s: ['מלחמת רחוב בלוס אנג׳לס · שבעה חברים', 'A street war in Los Angeles · seven friends'],
    ch7c: ['המשך: {s}', 'Continue: {s}'], ch7d: ['שלב 7 · הושלם', 'STAGE 7 · DONE'],
    c7_title: ['חוקי הרחוב', 'STREET RULES'], c7_sub: ['מלך הספה · שלב 7', 'King of the Couch · Stage 7'],
    c7_abd_ido: ['ריכוז מלא: הכול נראה לאט', 'Full focus: everything looks slow'],   // Ido is an ordinary man in this stage: his skill in a fight reads as concentration
    c7_tip1: ['בקרב אגרופים: חסימה ברגע האחרון פותחת מכת נגד.', 'In a fist fight: a block at the last moment opens a counter.'],
    c7_tip2: ['כל שדרוג במוסך משנה את הנהיגה: בלמים, מתלים, מנוע, טורבו.', 'Every upgrade in the garage changes the drive: brakes, suspension, engine, turbo.'],
    c7_tip3: ['Tab או 1–7 מחליפים דמות בקרב. לכל אחד יכולת משלו ב־X.', 'Tab or 1–7 switch characters in a fight. Each one has an ability on X.'], c7_tip3T: ['הקשה על תמונה של חבר מחליפה לוחם בקרב. לכל אחד יכולת משלו בכפתור X.', 'Tap a friend\'s picture to switch fighters. Each one has an ability on the X button.'],
    c7_n0: ['החיים באמריקה', 'LIFE IN AMERICA'], c7_p0: ['10:32 · המחסן', '10:32 · the warehouse'],
    c7_n1: ['אל תיגעו לנו בבית', 'DON\'T TOUCH OUR HOME'], c7_p1: ['דרום לוס אנג׳לס', 'South Los Angeles'],
    c7_n2: ['מלכי הכביש', 'KINGS OF THE ROAD'], c7_p2: ['18:40 · חוף וניס', '18:40 · Venice Beach'],
    c7_n3: ['כסף מלוכלך', 'DIRTY MONEY'], c7_p3: ['21:15 · הכביש המהיר', '21:15 · the freeway'],
    c7_n4: ['יום חופש', 'DAY OFF'], c7_p4: ['13:00 · סנטה מוניקה', '13:00 · Santa Monica'],
    c7_n5: ['כולם בשביל אחד', 'NO ONE LEFT BEHIND'], c7_p5: ['המפעל הנטוש', 'The abandoned plant'],
    c7_n6: ['מלחמה בדרום לוס אנג׳לס', 'WAR IN SOUTH L.A.'], c7_p6: ['23:30 · בסיס החבורה', '23:30 · the crew\'s base'],
    c7_n7: ['העיר שלנו', 'OUR CITY'], c7_p7: ['אחרי הזריחה', 'After sunrise'],
    c7_cp_open: ['החיים באמריקה', 'Life in America'], c7_cp_m1: ['המרדף אחרי המכוניות השחורות', 'After the black cars'], c7_cp_foot: ['המרדף בשוק', 'The market chase'], c7_cp_alley: ['הסמטה', 'The alley'],
    c7_cp_m2: ['המוסך של יואב', 'Yoav\'s garage'], c7_cp_race: ['המרוץ', 'The race'], c7_cp_tail: ['אחרי תיק הכסף', 'After the money bag'],
    c7_cp_m3: ['התוכנית', 'The plan'], c7_cp_heist: ['השוד בכביש המהיר', 'The freeway heist'], c7_cp_tunnel: ['המנהרה', 'The tunnel'], c7_cp_getaway: ['הבריחה עם הכסף', 'The getaway'],
    c7_cp_m4: ['יום חופש', 'Day off'], c7_cp_table: ['הארוחה', 'Lunch'], c7_cp_m5: ['איפה יואב', 'Where Yoav is'], c7_cp_factory: ['המפעל', 'The plant'], c7_cp_out: ['הבריחה מהמפעל', 'Out of the plant'],
    c7_cp_m6: ['סביב השולחן', 'Around the table'], c7_cp_street: ['קרב הרחוב', 'The street fight'], c7_cp_yard: ['מתחם המכוניות', 'Rico\'s car yard'], c7_cp_club: ['מועדון הלילה', 'The night club'], c7_cp_storm: ['התגבורת', 'Reinforcements'],
    c7_cp_hunt: ['המרדף אחרי ריקו', 'After Rico'], c7_cp_boss: ['גג החניון', 'The car park roof'], c7_cp_couch: ['הזריחה', 'Sunrise'],
    // shared UI
    c7_contQ: ['להמשיך מנקודת השמירה?', 'Continue from the save point?'], c7_cont: ['המשך', 'Continue'], c7_restart: ['מההתחלה', 'From the start'],
    c7_retry: ['ניסיון חוזר', 'Retry'], c7_f_sub: ['חוזרים לתחילת הקטע. ההתקדמות נשמרת.', 'Back to the start of this part. Your progress is kept.'],
    c7_skip: ['דלג', 'Skip'], c7_fin: ['חוקי הרחוב — המשימה הושלמה', 'STREET RULES — MISSION PASSED'], c7_pick: ['בחרו', 'Choose'],
    c7_p_scene: ['משימה', 'Mission'], c7_p_cp: ['נקודת שמירה', 'Save point'], c7_p_choice: ['ריקו', 'Rico'], c7_p_none: ['עוד לא הוחלט', 'not decided yet'], c7_p_retries: ['ניסיונות חוזרים', 'Retries'],
    c7_chA: ['חוסל', 'finished'], c7_chB: ['נשאר בחיים', 'left alive'],
    c7_n_erez: ['ארז', 'Erez'], c7_n_rico: ['ריקו', 'Rico'], c7_n_diablo: ['איש לוס דיאבלוס', 'Los Diablos'], c7_n_racer: ['מתחרה', 'Racer'], c7_n_host: ['מנהל המרוץ', 'The race boss'], c7_n_cook: ['הטבח', 'The cook'],
    c7_n_off: ['קול ברקע', 'A voice'], c7_n_pol: ['קשר משטרתי', 'Police radio'], c7_n_shop: ['המוכר', 'The shopkeeper'], c7_n_crown: ['איש הכתר', 'Crown soldier'], c7_n_caller: ['בטלפון', 'On the phone'], c7_n_all: ['כולם', 'Everyone'],
    c7_heat: ['מבוקשים', 'WANTED'], c7_f_wipe: ['כולם על הרצפה', 'Everybody is down'], c7_f_wipeS: ['מחסה, יכולות, החלפת דמות. מנסים שוב.', 'Cover, abilities, switching characters. Try again.'],
    gn_f_diablo: ['לוס דיאבלוס', 'Los Diablos'],
    gn_e_diablo_spot: ['הנה הם!', 'There they are!'], gn_e_diablo_reload: ['טוען!', 'Reloading!'], gn_e_diablo_nade: ['רימון!', 'Grenade!'], gn_e_diablo_flank: ['תקיפו אותם!', 'Go around them!'], gn_e_diablo_hurt: ['נפגעתי!', 'I\'m hit!'], gn_e_diablo_cover: ['תפסו מחסה!', 'Get to cover!'],
    // fist fights
    c7_b_punch: ['אגרוף', 'Punch'], c7_b_heavy: ['בעיטה', 'Kick'], c7_b_dodge: ['התחמקות', 'Dodge'], c7_b_block: ['חסימה', 'Block'],
    c7_h_brawl: ['WASD תנועה · J או לחיצה אגרוף, ברצף זה קומבו · K בעיטה שוברת חסימה · רווח התחמקות · L חסימה', 'WASD move · J or click punches, a string makes a combo · K kicks through a guard · Space dodges · L blocks'],
    c7_h_brawlT: ['מקל שמאל תנועה · אגרופים ברצף זה קומבו · בעיטה שוברת חסימה · כשמופיע ! התחמקו או חסמו', 'Left stick moves · a string of punches is a combo · a kick breaks a guard · on ! dodge or block'],
    c7_hp: ['בריאות', 'HEALTH'], c7_st: ['כוח', 'STAMINA'], c7_t_ctr: ['מכת נגד!', 'Counter!'], c7_t_ctrS: ['עכשיו!', 'Now!'], c7_t_gb: ['החסימה נשברה', 'Guard broken'],
    c7_f_brawl: ['הפילו אותך', 'They put you down'], c7_f_brawlS: ['אל תקבל את הכול: כשמופיע ! מתחמקים או חוסמים, ואז מחזירים.', 'Do not take it all: on ! dodge or block, then hit back.'],
    // driving and fighting help
    c7_h_drive: ['WASD נהיגה · רווח בלם יד · V מצלמה', 'WASD drive · Space handbrake · V camera'], c7_h_driveT: ['מקל שמאל נהיגה', 'Left stick drives'],
    c7_h_walk: ['WASD הליכה · חצים או גרירה מסתכלים', 'WASD walk · arrows or a drag look around'], c7_h_walkT: ['מקל שמאל הליכה · גרירה מימין מסתכלת', 'Left stick walks · a drag on the right looks around'],
    c7_car: ['הרכב', 'CAR'], c7_f_car: ['הרכב גמור', 'The car is done'], c7_f_carS: ['פחות קירות, פחות נגיחות. נוסעים חכם ומנסים שוב.', 'Fewer walls, fewer rams. Drive smart and try again.'],
    c7_f_caught: ['עצרו אתכם', 'You got stopped'], c7_f_caughtS: ['אל תעמדו במקום כשמישהו צמוד אליכם.', 'Do not stand still with somebody on your bumper.'],
    c7_f_lost: ['הם נעלמו', 'They got away'], c7_f_lostS: ['אל תיתן להם יותר מדי מרחק.', 'Do not let them get too far ahead.'],
    c7_b_go: ['להמשיך', 'Continue'], c7_b_use: ['להשתמש', 'Use'], c7_b_leave: ['לצאת', 'Leave']
  });
})();
