/* Chapter 6 "BLOOD IN HOLLYWOOD" (דם בהוליווד): every line and label of the chapter, Hebrew + English (src/heist/crewstory6t.js).
   The spoken lines of the scenes are the script's own; the short connecting lines are in the crew's voices.
   Loaded before crewstory6.js. Adds keys to I18N.he / I18N.en only. */
(function () {
  'use strict';
  if (typeof I18N === 'undefined') return;
  const X = {
    // menu, loading, cards
    ch6n: ['פרק 6 · חדש', 'CHAPTER 6 · NEW'], ch6: ['דם בהוליווד', 'BLOOD IN HOLLYWOOD'], ch6s: ['ארז פור · שבעה גיבורים · הבסיס הראשון', 'Erez Por · seven heroes · the first base'],
    ch6c: ['המשך: {s}', 'Continue: {s}'], ch6d: ['פרק 6 · הושלם', 'CHAPTER 6 · DONE'],
    c6_title: ['דם בהוליווד', 'BLOOD IN HOLLYWOOD'], c6_sub: ['מלך הספה · פרק 6', 'King of the Couch · Chapter 6'],
    c6_tip1: ['מחסה קודם, גיבורים אחר כך. C נצמד למחסה.', 'Cover first, heroics later. C sticks to cover.'],
    c6_tip2: ['Tab או 1–7 מחליפים דמות בקרב. לכל אחד יכולת משלו ב־X.', 'Tab or 1–7 switch characters in a fight. Each one has an ability on X.'],
    c6_tip3: ['חבית אדומה ליד קיר סדוק פותחת דרך חדשה.', 'A red barrel next to a cracked wall opens a new way.'],
    c6_n1: ['הבית תחת אש', 'THE HOUSE UNDER FIRE'], c6_p1: ['הוליווד הילס, 02:47', 'Hollywood Hills, 02:47'],
    c6_n2: ['אין דרך חזרה', 'NO WAY BACK'], c6_p2: ['הירידות של הוליווד הילס', 'Down the Hollywood Hills'],
    c6_n3: ['חברים מהילדות', 'CHILDHOOD FRIENDS'], c6_p3: ['אזור התעשייה', 'The industrial zone'],
    c6_n4: ['ארבעים מיליון סיבות למות', 'FORTY MILLION REASONS TO DIE'], c6_p4: ['06:15 · מוסך בדרום העיר', '06:15 · a garage in the south of town'],
    c6_n5: ['הטריטוריה הראשונה', 'THE FIRST TERRITORY'], c6_p5: ['מתחם הכתר השחור', 'The Black Crown compound'],
    c6_n6: ['התיקייה', 'THE FOLDER'], c6_p6: ['23:38 · המחסן', '23:38 · the warehouse'],
    c6_cp_pro: ['ישראל, יממה קודם', 'Israel, a day earlier'], c6_cp_villa: ['הבית תחת אש', 'The house under fire'], c6_cp_hills: ['המרדף בגבעות', 'The chase in the hills'],
    c6_cp_erez: ['ארז הגיע', 'Erez is here'], c6_cp_garage: ['המוסך של ארז', 'Erez\'s garage'], c6_cp_assault: ['ההשתלטות על המתחם', 'Taking the compound'],
    c6_cp_boss: ['העימות מול הבכיר', 'The showdown'], c6_cp_folder: ['23:38 · התיקייה', '23:38 · the folder'],
    // shared UI
    c6_contQ: ['להמשיך מנקודת החזרה?', 'Continue from the return point?'], c6_cont: ['המשך', 'Continue'], c6_restart: ['מההתחלה', 'From the start'],
    c6_retry: ['ניסיון חוזר', 'Retry'], c6_f_sub: ['חוזרים לתחילת הקטע. ההתקדמות נשמרת.', 'Back to the start of this part. Your progress is kept.'],
    c6_skip: ['דלג', 'Skip'], c6_fin: ['דם בהוליווד — המשימה הושלמה', 'BLOOD IN HOLLYWOOD — MISSION COMPLETE'], c6_pick: ['בחרו', 'Choose'],
    c6_p_scene: ['משימה', 'Mission'], c6_p_cp: ['נקודת חזרה', 'Return point'], c6_p_choice: ['הבחירה מפרק 5', 'The chapter 5 choice'], c6_p_none: ['לא שוחק', 'not played'],
    c6_p_retries: ['ניסיונות חוזרים', 'Retries'], c6_chA: ['״תקרין״', '"Roll it"'], c6_chB: ['״כבה את המקרנה״', '"Kill the projector"'],
    c6_n_titan: ['טיטאן', 'Titan'], c6_n_off: ['קול מחוץ לפריים', 'A voice off frame'], c6_n_news: ['חדשות', 'News'], c6_n_film: ['מהסרט', 'On the film'], c6_n_msg: ['הודעה', 'Message'],
    c6_n_erez: ['ארז', 'Erez'], c6_n_q: ['???', '???'], c6_n_crown: ['איש הכתר', 'Crown soldier'], c6_n_aide: ['עוזר', 'Aide'], c6_n_boss: ['ואלן', 'Valen'], c6_n_manager: ['מנהל המתחם', 'The manager'], c6_n_dark: ['האיש בחליפה', 'The man in the suit'],
    c6_heat: ['מבוקשים', 'WANTED'], c6_f_wipe: ['כולם על הרצפה', 'Everybody is down'], c6_f_wipeS: ['מחסה, יכולות, החלפת דמות. מנסים שוב.', 'Cover, abilities, switching characters. Try again.'],
    gn_f_crown: ['הכתר השחור', 'Black Crown'],
    gn_n_erez: ['ארז', 'Erez'], lk_n_erez: ['ארז', 'Erez'], gn_ab_erez: ['כניסה', 'BREACH'], gn_abd_erez: ['מי שקרוב מתנדנד, והנזק שלך עולה', 'Staggers whoever is close and raises your damage'],
    gn_b_ab_erez: ['זוזו לי מהדרך!', 'Out of my way!'],

    // ---- the prologue: Israel, a day earlier
    c6_pro_card: ['ישראל | יממה קודם', 'ISRAEL | A DAY EARLIER'], c6_pro_card2: ['לוס אנג׳לס | כעבור שש־עשרה שעות', 'LOS ANGELES | SIXTEEN HOURS LATER'],
    c6_pro_from: ['דולב', 'Dolev'], c6_pro_m1: ['אחי, גפן בצרות. הוא בחיים לא יבקש ממך לבוא', 'Bro, Gefen is in trouble. He will never ask you to come'],
    c6_pro_call: ['מחייג · גפן', 'Calling · Gefen'], c6_pro_noans: ['אין תשובה', 'No answer'],
    c6_pro_m2: ['שלח לי איפה אתם', 'Send me where you are'], c6_pro_me: ['ארז', 'Erez'],
    c6_pro_board: ['המראות · נתב״ג', 'DEPARTURES · TLV'], c6_pro_tk: ['כרטיס עלייה למטוס', 'BOARDING PASS'], c6_pro_one: ['כיוון אחד', 'ONE WAY'],
    c6_pro_m3: ['נקודת מפגש: מוסך תעשייתי, דרום העיר. המפתח מתחת לחבית.', 'Meeting point: an industrial garage, south of town. The key is under the drum.'],
    c6_pro_m4: ['בדרך. אל תגיד לו כלום.', 'On my way. Don\'t tell him anything.'],
    c6_pro_cap1: ['ארז מנסה לחייג לגפן', 'Erez tries to call Gefen'], c6_pro_cap2: ['תיק קטן. בלי לחשוב פעמיים.', 'A small bag. No second thoughts.'],
    c6_pro_cap3: ['נחיתה ב־LAX', 'Landing at LAX'], c6_pro_cap4: ['המסתור מוכן. עכשיו מחכים.', 'The hideout is ready. Now he waits.'],

    // ---- 02:47, the villa
    c6_v_card: ['02:47 | הוליווד הילס', '02:47 | HOLLYWOOD HILLS'],
    c6_v_newsA: ['הסרט שהוקרן אמש בבכורה ממשיך להסעיר את העיר. הבמאי לא אותר.', 'The film screened at last night\'s premiere is still shaking the city. The Director has not been found.'],
    c6_v_newsB: ['הבכורה הופסקה אמש כשהמקרנה כבתה. הבמאי נעלם, והסליל חסר.', 'Last night\'s premiere stopped when the projector went dark. The Director is gone, and the reel is missing.'],
    c6_v_nA: ['כל העיר ראתה את הפרצוף שלי על מסך ענק. לפחות יצאתי טוב.', 'The whole city saw my face on a giant screen. At least I looked good.'],
    c6_v_nB: ['לפחות אף אחד לא ראה את הסרט הזה. חבל, יצאתי בו טוב.', 'At least nobody saw that film. Shame, I looked good in it.'],
    c6_v_d1: ['שחור לפינה. תלמד.', 'Black, corner pocket. Watch and learn.'], c6_v_y1: ['מי נגע לי במשולש האחרון?', 'Who touched my last slice?'],
    c6_v_g1: ['אחי, מאז שחזרת מקציר אתה לא אותו בן אדם.', 'Bro, since you came back from Katzir you are not the same person.'],
    c6_v_i1: ['גפן, אתה מאמין שיש עוד גרסה שלך איפשהו בעולם?', 'Gefen, do you believe there is another version of you somewhere in the world?'],
    c6_v_g2: ['אחי, העולם בקושי מסתדר עם אחד כמוני.', 'Bro, the world can barely cope with one of me.'],
    c6_v_i2: ['גפן! למטה!', 'Gefen! Down!'], c6_v_n1: ['מה לעזאזל קורה פה?!', 'What the hell is going on here?!'],
    // mission 1
    c6_o1: ['הבית תחת אש', 'The house under fire'], c6_o1a: ['עידו: הדוף את הפורצים מהקומה העליונה', 'Ido: hold the attackers off from the upper floor'],
    c6_o1b: ['החשמל נפל. רד למטה וחלץ את דולב מהמטבח', 'The power is out. Go down and get Dolev out of the kitchen'], c6_o1c: ['חלץ את יואב מחדר המדיה', 'Get Yoav out of the media room'],
    c6_o1d: ['נקה את הסלון', 'Clear the living room'], c6_o1e: ['גפן: הגע אל נהוראי ליד הבריכה', 'Gefen: get to Nehorai by the pool'],
    c6_o1f: ['הרם את נהוראי', 'Pick Nehorai up'], c6_o1g: ['לווה את נהוראי לחניה. הדר מחפה מלמעלה', 'Walk Nehorai to the driveway. Hadar covers from above'], c6_o1h: ['החזק מעמד עד שיואב מגיע', 'Hold on until Yoav gets here'],
    c6_u_dolev: ['לחלץ את דולב', 'Free Dolev'], c6_u_yoav: ['לחלץ את יואב', 'Free Yoav'], c6_u_neh: ['להרים את נהוראי', 'Pick Nehorai up'], c6_u_door: ['לפרוץ את הדלת', 'Break the door'],
    c6_m_dolev: ['דולב', 'DOLEV'], c6_m_yoav: ['יואב', 'YOAV'], c6_m_neh: ['נהוראי', 'NEHORAI'], c6_m_drive: ['החניה', 'DRIVEWAY'],
    c6_1_i1: ['שלושה רכבים בשער! כולם מהחלונות!', 'Three cars through the gate! Everybody away from the windows!'], c6_1_h1: ['אני עולה לגג המרפסת. תחזיקו אותם למטה.', 'I am going up to the balcony roof. Keep them down there.'],
    c6_1_pw: ['הם חתכו את החשמל.', 'They cut the power.'], c6_1_d1: ['אני במטבח! שניים על הדלת!', 'I am in the kitchen! Two of them on the door!'], c6_1_d2: ['סוף סוף. חשבתי שאמות ליד המקרר.', 'Finally. I thought I would die next to the fridge.'],
    c6_1_y1: ['הדלת נתקעה! אני בחדר המדיה!', 'The door is jammed! I am in the media room!'], c6_1_y2: ['המפתחות של הטנדר אצלי. אני מביא אותו מהמוסך.', 'I have the pickup\'s keys. I am getting it from the carport.'],
    c6_1_n1: ['אני יוצא מהבריכה, תחפו עלי…', 'I am coming around the pool, cover me…'], c6_1_g1: ['נהוראי!!!', 'Nehorai!!!'],
    c6_1_h2: ['אני רואה אותו. הוא זז. רוץ, אני מורידה כל מי שמתקרב.', 'I see him. He is moving. Run, I drop anyone who gets close.'],
    c6_1_n2: ['אחי, רק אתמול קניתי את החולצה הזאת.', 'Bro, I only bought this shirt yesterday.'], c6_1_g2: ['סתום ת׳פה ותמשיך ללכת!', 'Shut up and keep walking!'],
    c6_1_d3: ['כולם לאוטו עכשיו!', 'Everybody in the car, now!'], c6_1_gas: ['הבלון של המנגל. תירה בו כשהם לידו.', 'The grill\'s gas tank. Shoot it when they are next to it.'],
    c6_neh: ['נהוראי', 'NEHORAI'], c6_f_neh: ['נהוראי לא שרד', 'Nehorai did not make it'], c6_f_nehS: ['אל תשאיר אותו חשוף. מי שמתקרב אליו יורד ראשון.', 'Do not leave him in the open. Whoever closes in on him goes down first.'],
    c6_t_power: ['החשמל נפל', 'The power is out'], c6_t_saved: ['{n} איתך', '{n} is with you'], c6_t_switch: ['השליטה עוברת לגפן', 'Control passes to Gefen'], c6_t_ctl: ['השליטה אצלך: {n}', 'You control: {n}'],
    c6_h_fight: ['WASD תנועה · עכבר כיוון · לחיצה ירי · C מחסה · X יכולת · Tab החלפה', 'WASD move · mouse aim · click fire · C cover · X ability · Tab switch'],
    c6_h_fightT: ['מקל שמאל תנועה · גרירה מימין כיוון · כפתור הירי יורה · הקישו על חבר להחלפה', 'Left stick moves · drag on the right aims · the fire button shoots · tap a friend to switch'],
  };
  const he = {}, en = {}; for (const k of Object.keys(X)) { he[k] = X[k][0]; en[k] = X[k][1]; }
  Object.assign(I18N.he, he); Object.assign(I18N.en, en);
  // later files add their own lines the same way
  window.C6_TEXT = function (Y) { const h = {}, e = {}; for (const k of Object.keys(Y)) { h[k] = Y[k][0]; e[k] = Y[k][1]; } Object.assign(I18N.he, h); Object.assign(I18N.en, e); };
})();
