/* HCrewStory8 texts (src/heist/crewstory8t.js) - chapter 8 "BACK HOME" (חוזרים הביתה), Hebrew + English.
   The spoken lines are the script's own, word for word (Hebrew); the English is their translation. A few short lines between them
   (marked "bridge") carry what the script tells as narration: Victor's invitation, what was stolen, the food argument on the plane.
   VICTOR BEN-DAVID, AVI CASTEL, the Black Crown, the club "Levana" and every business here are invented. Place and street names are real. */
(function () {
  'use strict';
  if (typeof C7_TEXT !== 'function') return;
  C7_TEXT({
    gn_f_kasman: ['אנשי קסטל', "Castel's men"],   // the name on the guards' barks
    // the title screen's card, the loading card
    ch8n: ['פרק 8 · חדש', 'CHAPTER 8 · NEW'], ch8: ['חוזרים הביתה', 'BACK HOME'], ch8s: ['מלוס אנג׳לס לקציר · מפת הארץ האמיתית', 'From Los Angeles to Katzir · the real map of Israel'],
    ch8c: ['המשך: {s}', 'Continue: {s}'], ch8d: ['פרק 8 · הושלם', 'CHAPTER 8 · DONE'], ch8w: ['עולם פתוח · ישראל', 'Free roam · Israel'],
    c8_title: ['חוזרים הביתה', 'BACK HOME'], c8_sub: ['מלך הספה · פרק 8', 'King of the Couch · Chapter 8'],
    c8_tip1: ['המפה היא מפת הארץ: מי שמכיר את הדרך לקציר יכול לנסוע בלי הקו הצהוב.', 'The map is the real one: if you know the way to Katzir, you can drive it without the yellow line.'],
    c8_tip2: ['M פותח את המפה. לחיצה על המפה מסמנת יעד ומסלול.', 'M opens the map. Click the map to set a destination and a route.'],
    c8_tip2T: ['כפתור המפה פותח את המפה. נגיעה במפה מסמנת יעד ומסלול.', 'The map button opens the map. Tap the map to set a destination and a route.'],
    c8_tip3: ['הכסף, הרכבים והנכסים נשמרים בשתי המדינות. טיסה לא מוחקת כלום.', 'Money, vehicles and assets are kept in both countries. A flight erases nothing.'],
    // scenes (the pause screen, the cards)
    c8_n0: ['ההצעה', 'THE OFFER'], c8_n1: ['עוד לילה אחד באמריקה', 'ONE MORE NIGHT IN AMERICA'], c8_n2: ['טיסה הביתה', 'THE FLIGHT HOME'], c8_n3: ['אין כמו בבית', 'NO PLACE LIKE HOME'], c8_n4: ['כמו פעם', 'LIKE OLD TIMES'],
    c8_n5: ['העולם התחתון הישראלי', 'THE ISRAELI UNDERWORLD'], c8_n6: ['תל אביב לא ישנה', "TEL AVIV DOESN'T SLEEP"], c8_n7: ['חזרנו הביתה?', 'BACK HOME?'], c8_n8: ['ישראל · עולם פתוח', 'ISRAEL · FREE ROAM'],
    c8_p1: ['בוורלי הילס · לילה', 'Beverly Hills · night'], c8_p2: ['נמל התעופה של לוס אנג׳לס · 06:45', 'Los Angeles airport · 06:45'], c8_p3: ['נתב״ג · אחר הצהריים, למחרת', 'Ben Gurion Airport · the next afternoon'], c8_p4: ['קציר · לפנות ערב', 'Katzir · before sunset'],
    c8_p5: ['אזור התעשייה, חדרה · 23:40', 'The industrial zone, Hadera · 23:40'], c8_p6: ['תל אביב · 01:30', 'Tel Aviv · 01:30'], c8_p7: ['ספוט ספה, קציר · 05:50', 'Spot Sapa, Katzir · 05:50'],
    // checkpoints
    c8_cp_open: ['ההצעה', 'The offer'], c8_cp_m1: ['אוספים את החבורה', 'Gathering the crew'], c8_cp_estate: ['האחוזה בבוורלי הילס', 'The estate in Beverly Hills'], c8_cp_night: ['מרדף לילי בבוורלי הילס', 'Night chase in Beverly Hills'],
    c8_cp_m2: ['נמל התעופה, 06:45', 'The airport, 06:45'], c8_cp_m3: ['נתב״ג', 'Ben Gurion Airport'], c8_cp_road: ['הדרך צפונה', 'The road north'], c8_cp_north: ['ואדי עארה והעלייה לקציר', 'Wadi Ara and the climb to Katzir'],
    c8_cp_m4: ['קציר', 'Katzir'], c8_cp_dor: ['מצפה דור', 'Mitzpe Dor'], c8_cp_m5: ['הדרך לחדרה', 'The road to Hadera'], c8_cp_deal: ['העסקה באזור התעשייה', 'The deal in the industrial zone'], c8_cp_garage: ['המוסך', 'The garage'],
    c8_cp_run: ['בורחים מחדרה', 'Out of Hadera'], c8_cp_case: ['המזוודה', 'The case'], c8_cp_m6: ['תל אביב', 'Tel Aviv'], c8_cp_club: ['המועדון של קסטל', "Castel's club"], c8_cp_prom: ['המרדף בטיילת', 'The promenade chase'], c8_cp_spot: ['ספוט ספה', 'Spot Sapa'],
    // who speaks
    c8_n_victor: ['ויקטור', 'Victor'], c8_n_castel: ['אבי קסטל', 'Avi Castel'], c8_n_thug: ['עבריין', 'Thug'], c8_n_guard: ['מאבטח', 'Guard'], c8_n_pilot: ['הטייס', 'The pilot'], c8_n_radio: ['קשר משטרתי', 'Police radio'],
    // the two countries
    c8_l_il: ['ישראל', 'ISRAEL'], c8_l_ilS: ['טוענים את מפת הארץ…', 'Loading the map of Israel…'], c8_l_la: ['לוס אנג׳לס', 'LOS ANGELES'], c8_l_laS: ['טוענים את העיר…', 'Loading the city…'],
    c8_l_keep: ['הכסף, הרכבים, הנכסים וההתקדמות נשמרים בשתי המדינות.', 'Money, vehicles, assets and progress are kept in both countries.'],
    // Sunny at the base
    c8_b_sunny: ['\u202B[E] — דבר עם סאני\u202C', '[E] — Talk to Sunny'], c8_b_sunnyT: ['דבר עם סאני', 'Talk to Sunny'],
    c8_s_q: ['להתחיל את פרק 8 — חוזרים הביתה?', 'Start Chapter 8 — Back Home?'], c8_s_t: ['סאני מחכה עם הפרטים על איש העסקים. אפשר לחזור אליה בכל רגע.', 'Sunny is waiting with the details about the businessman. You can come back to her at any time.'],
    c8_s_go: ['התחל משימה', 'Start mission'], c8_s_free: ['המשך בעולם הפתוח', 'Continue in the open world'], c8_s_part: ['יש התקדמות שמורה: {s}', 'Saved progress: {s}'], c8_s_cont: ['המשך משימה', 'Continue mission'],
    c8_s_flyQ: ['לטוס לישראל?', 'Fly to Israel?'], c8_s_flyT: ['סאני מסדרת טיסה מנמל התעופה. חוזרים ללוס אנג׳לס מנתב״ג.', 'Sunny books a flight from the airport. You return to Los Angeles from Ben Gurion.'], c8_s_fly: ['טוסו לישראל', 'Fly to Israel'], c8_s_stay: ['נשארים בלוס אנג׳לס', 'Stay in Los Angeles'],
    c8_s_only: ['סאני מחכה לגפן. Q מחליף דמות.', 'Sunny is waiting for Gefen. Q switches character.'], c8_s_onlyT: ['סאני מחכה לגפן. אפשר להחליף דמות.', 'Sunny is waiting for Gefen. Switch character first.'],
    c8_s_mark: ['סאני', 'Sunny'], c8_w_ob: ['סאני מחכה ליד ה־S הצהוב', 'Sunny is waiting by the yellow S'],
    // the cars of home (the script's names; the shapes are the game's own)
    c8_v_corolla: ['טויוטה קורולה 2011', 'Toyota Corolla 2011'], c8_v_niro: ['קיה נירו של יואב', "Yoav's Kia Niro"], c8_v_ford: ['טנדר פורד של עידו', "Ido's Ford pickup"], c8_v_mazda: ['מאזדה 3', 'Mazda 3'], c8_v_bike: ['אופנוע כביש', 'Road motorcycle'], c8_v_jeep: ['רכב שטח', 'Off-road 4x4'],
    // places
    c8_p_home: ['בית ההורים של גפן', "Gefen's parents' house"], c8_p_dor: ['מצפה דור', 'Mitzpe Dor'], c8_p_sapa: ['ספוט ספה', 'Spot Sapa'], c8_p_katzir: ['קציר', 'Katzir'], c8_p_ara: ['הפנייה לקציר', 'The Katzir turn-off'], c8_p_air: ['נתב״ג', 'Ben Gurion Airport'],
    c8_p_ind: ['אזור התעשייה, חדרה', 'The industrial zone, Hadera'], c8_p_hadera: ['חדרה', 'Hadera'], c8_p_club: ['המועדון של קסטל', "Castel's club"], c8_p_tlv: ['תל אביב', 'Tel Aviv'], c8_p_pardes: ['פרדס חנה', 'Pardes Hanna'], c8_p_magal: ['קיבוץ מגל', 'Kibbutz Magal'],

    /* ---- the offer */
    c8_o_g1: ['נו, מי המיליונר הזה שכל כך רוצה להיפגש איתנו?', "So, who's this millionaire who wants to meet us so badly?"],
    c8_o_v1: ['גפן אלמקייס. סוף סוף אנחנו מדברים.', 'Gefen Elmakayes. At last, we speak.'],
    c8_o_g2: ['וואלה, עברית? כבר התחלה טובה.', "Walla, Hebrew? That's a good start already."],
    c8_o_v2: ['שמעתי על מה שעשיתם לריקו. שבעה ילדים מישראל מגיעים ללוס אנג׳לס ומצליחים לעשות מה שאנשים שלי לא הצליחו במשך שנים.', "I heard what you did to Rico. Seven kids from Israel come to Los Angeles and pull off what my people couldn't manage for years."],
    c8_o_g3: ['אז מה העבודה?', "So what's the job?"],
    c8_o_v3: ['גנבו ממני משהו ששווה הרבה יותר מכסף. אני צריך שתחזירו אותו.', 'Something was stolen from me, worth far more than money. I need you to bring it back.'],
    c8_o_g4: ['ואיפה הוא נמצא?', 'And where is it?'],
    c8_o_v4: ['בישראל.', 'In Israel.'],
    c8_o_g5: ['וואלה… התגעגעתי הביתה.', "Walla… I've missed home."],
    c8_o_v5: ['בואו אליי הערב. בוורלי הילס. את השאר אומרים פנים אל פנים.', 'Come to me tonight. Beverly Hills. The rest is said face to face.'],   // bridge
    c8_o_call: ['שיחת וידאו · ויקטור בן־דוד', 'Video call · Victor Ben-David'],

    /* ---- mission 1: one more night in America */
    c8_1_g0: ['יש עבודה. ישראלי מבוורלי הילס, רוצה שנחזיר לו משהו. מהארץ.', "There's a job. An Israeli from Beverly Hills wants us to bring something back for him. From home."],   // bridge
    c8_1_d1: ['רגע, חוזרים לארץ ומקבלים על זה כסף?', 'Wait, we go back home and get paid for it?'],
    c8_1_n1: ['אחי, הייתי חוזר גם בחינם.', "Bro, I'd go back for free."],
    c8_1_y1: ['סוף סוף אפשר לאכול שווארמה נורמלית.', 'Finally, a proper shawarma.'],
    c8_1_e1: ['אני רק הגעתי לפה, יא בני זונות.', 'I only just got here, you sons of bitches.'],
    c8_1_v1: ['ברוכים הבאים. פה מדברים בלי טלפונים.', 'Welcome. Here we talk without phones.'],   // bridge (the estate)
    c8_1_v2: ['מזוודה. יהלומים, וכונן אחד קטן.', 'A suitcase. Diamonds, and one small drive.'],   // bridge
    c8_1_v3: ['על הכונן: כל מה שהכתר השחור עושה בישראל.', 'On the drive: everything the Black Crown does in Israel.'],   // bridge
    c8_1_v4: ['מי שמחזיק בה: אבי קסטל. ראש ארגון, אצלכם בבית.', 'The man holding it: Avi Castel. He runs an outfit back in your country.'],   // bridge
    c8_1_g1: ['קסטל. לא מכיר. נכיר.', "Castel. Don't know him. We will."],   // bridge
    c8_1_gd: ['פריצה בשער! כולם לעמדות!', 'Breach at the gate! Everyone to positions!'],   // bridge
    c8_1_v5: ['הכתר השחור. הם באו בשבילי.', 'The Black Crown. They came for me.'],   // bridge
    c8_1_g2: ['ויקטור, מאחוריי. יוצאים מפה.', "Victor, behind me. We're leaving."],   // bridge
    c8_1_v6: ['לרכב! לרכב!', 'To the car! To the car!'],   // bridge
    c8_1_v7: ['אל תעצור. הם לא יוותרו.', "Don't stop. They won't give up."],   // bridge (the chase)
    c8_1_i1: ['שניים מאחורינו, אחד מהצד.', 'Two behind us, one on the side.'],   // bridge
    c8_1_v8: ['מחר ב־06:45. המטוס שלי מחכה לכם.', 'Tomorrow at 06:45. My plane is waiting for you.'],   // bridge
    c8_1_e2: ['לילה אחד באמריקה, וכבר יורים עליי.', 'One night in America and I am already being shot at.'],   // bridge

    /* ---- mission 2: the flight home */
    c8_2_note: ['הטיסה לישראל תפתח אזור חדש בעולם המשחק. כל הכסף, הרכבים, הנכסים וההתקדמות בלוס אנג׳לס יישמרו.', 'The flight to Israel will open a new area of the game world. All money, vehicles, assets and progress in Los Angeles will be kept.'],
    c8_2_noteT: ['הטיסה לישראל', 'The flight to Israel'], c8_2_board: ['עולים למטוס', 'Board the plane'], c8_2_wait: ['עוד לא', 'Not yet'],
    c8_2_s1: ['רק תשתדלו לא להתחיל מלחמה גם במדינה שלכם.', 'Just try not to start a war in your own country too.'],
    c8_2_g1: ['אני לא מבטיח כלום.', "I'm not promising anything."],
    c8_2_n1: ['זה עוף?', 'Is this chicken?'],   // bridge (the food argument)
    c8_2_d1: ['זה דג. נראה לי. תביא, אני אוכל.', "It's fish. I think. Give it here, I'll eat it."],   // bridge
    c8_2_n2: ['אתה אכלת כבר שתיים!', "You've already had two!"],   // bridge
    c8_2_e1: ['פול האוס. שוב. עידו, אתה מפסיד לי בית.', 'Full house. Again. Ido, you owe me a house.'],   // bridge (the card game)
    c8_2_pl: ['כאן הקברניט. אנחנו מעל הים התיכון. נחיתה בעוד עשרים דקות.', 'This is your captain. We are over the Mediterranean. Landing in twenty minutes.'],   // bridge
    c8_2_ttl1: ['ISRAEL — ישראל', 'ISRAEL — ישראל'], c8_2_ttl2: ['ברוכים הבאים הביתה', 'Welcome home'],

    /* ---- mission 3: no place like home */
    c8_3_n1: ['איזה כיף לשמוע אנשים מקללים בעברית.', 'How good it is to hear people swearing in Hebrew.'],
    c8_3_d1: ['אחי, אני רעב.', "Bro, I'm hungry."],
    c8_3_h1: ['הרגע נחתנו!', 'We just landed!'],
    c8_3_d2: ['נו, אז מה?', 'So what?'],

    /* ---- mission 4: like old times */
    c8_4_g1: ['אתם קולטים שלפני כמה זמן היינו פה בלי שקל, ועכשיו יש לנו עסקים באמריקה?', 'Do you realise that not long ago we sat here without a shekel, and now we own businesses in America?'],
    c8_4_i1: ['ועדיין דולב שכח להביא סוכר.', 'And Dolev still forgot to bring sugar.'],
    c8_4_d1: ['אחי, הבאתי! תבדוק בתיק!', 'Bro, I brought it! Check the bag!'],
    c8_4_n1: ['זה מלח, יא מטומטם.', "That's salt, you idiot."],
    c8_4_msg: ['ברוכים הבאים הביתה. הגיע הזמן לעבוד.', 'Welcome home. Time to get to work.'],
    c8_4_msgT: ['ויקטור · הודעה חדשה', 'Victor · new message'], c8_4_msgL: ['עסקה · אזור התעשייה, חדרה · הלילה', 'A deal · the industrial zone, Hadera · tonight'],
    c8_4_g2: ['טוב, מי מסיים את הקפה?', "Right, who's finishing the coffee?"],

    /* ---- mission 5: the Israeli underworld */
    c8_5_t1: ['אתה זה שחזר מאמריקה וחושב שהוא בעל הבית פה?', "You're the one who came back from America thinking he owns the place?"],
    c8_5_g1: ['אחי, אני בסך הכול רוצה לסיים עבודה וללכת לישון.', 'Bro, all I want is to finish a job and go to sleep.'],
    c8_5_t2: ['אז חבל שבאת לפה.', "Then it's a shame you came here."],
    c8_5_note: ['גפן, אם אתה רוצה את מה שחסר לך, תגיע לתל אביב. אבי קסטל.', "Gefen, if you want what you're missing, come to Tel Aviv. Avi Castel."],
    c8_5_noteT: ['הפתק במזוודה', 'The note in the suitcase'],

    /* ---- mission 6: Tel Aviv doesn't sleep */
    c8_6_c1: ['שמעתי עליך הרבה, גפן.', "I've heard a lot about you, Gefen."],
    c8_6_g1: ['אז אתה בטח יודע שאין לי סבלנות. איפה הכונן?', "Then you surely know I've got no patience. Where's the drive?"],
    c8_6_c2: ['אתה בכלל יודע בשביל מי אתה עובד?', "Do you even know who you're working for?"],
    c8_6_g2: ['ויקטור. למה?', 'Victor. Why?'],
    c8_6_c3: ['ויקטור הוא אחד האנשים שהקימו את הכתר השחור.', 'Victor is one of the men who founded the Black Crown.'],
    c8_6_c4: ['אתה חושב שהוא משלם לך עשרים וחמישה מיליון דולר בשביל כמה יהלומים? הוא משלם לך כדי להעלים את הדבר היחיד שיכול להפיל אותו.', "You think he's paying you twenty-five million dollars for a few diamonds? He's paying you to make the one thing that can bring him down disappear."],

    /* ---- the ending: back home? */
    c8_7_v1: ['נו, גפן? העבודה הסתיימה?', 'Well, Gefen? Is the job done?'],
    c8_7_g1: ['כן. יש לי את היהלומים ויש לי את הכונן.', "Yes. I've got the diamonds and I've got the drive."],
    c8_7_v2: ['מצוין. הכסף בדרך אליך.', 'Excellent. The money is on its way to you.'],
    c8_7_g2: ['תגיד לי ויקטור, כמה זמן אתה כבר עובד עם הכתר השחור?', 'Tell me, Victor, how long have you been working with the Black Crown?'],
    c8_7_v3: ['גפן… תחשוב טוב לפני שאתה עושה משהו שתתחרט עליו.', "Gefen… think carefully before you do something you'll regret."],
    c8_7_g3: ['שמע, באמריקה עוד הייתי צריך ללמוד איך הדברים עובדים.', 'Listen, in America I still had to learn how things work.'],
    c8_7_g4: ['אבל פה? פה זה הבית שלי.', 'But here? This is my home.'],
    c8_7_e1: ['אז מה עכשיו?', 'So what now?'],
    c8_7_g5: ['עכשיו בואו נראה מה יש בכונן הזה.', "Now let's see what's on this drive."],
    c8_7_d1: ['אפשר קודם שווארמה?', 'Can we get shawarma first?'],
    c8_7_all: ['דולב!!!', 'DOLEV!!!'],
    c8_pass1: ['MISSION PASSED', 'MISSION PASSED'], c8_pass2: ['BACK HOME | חוזרים הביתה', 'BACK HOME | חוזרים הביתה']
  });
})();
